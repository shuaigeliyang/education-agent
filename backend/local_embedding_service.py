"""
本地向量化与重排服务（Python版 · 2026-10 翻新）
模型：BAAI/bge-m3（向量化，1024维） + BAAI/bge-reranker-v2-m3（重排）

端点：
  GET  /health                     健康检查（含模型/设备/缓存状态）
  POST /embed                      {"text": "..."}                       -> {embedding:[1024], ...}
  POST /embed_batch                {"texts": ["..."], "batch_size": 32}  -> {embeddings:[[1024]...], count, dimension}
  POST /rerank                     {"query": "...", "documents": ["..."], "top_k": 8}
                                                                          -> {results: [{index, score, text}...]}
  GET  /cache/stats | POST /cache/clear

运行环境：D:\\ano\\envs\\venv_ml（torch 2.7 + CUDA + sentence-transformers 6.x）
设备策略：默认 cuda（不可用自动回退 cpu），可用环境变量 EMBED_DEVICE 强制指定。
缓存说明：缓存文件按模型命名，维度变更后不会与旧缓存混用。

启动：D:/ano/envs/venv_ml/Scripts/python.exe local_embedding_service.py
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
from sentence_transformers import SentenceTransformer, CrossEncoder
import numpy as np
import hashlib
import json
import os
import threading
import logging
from datetime import datetime

logging.basicConfig(level=logging.INFO, format='%(asctime)s [%(levelname)s] %(message)s')
logger = logging.getLogger(__name__)

app = Flask(__name__)
CORS(app)

# ---------------- 配置 ----------------
# 本地模型目录优先（与 bge-reranker 同仓库存放），不存在时回退 HF 名称（走缓存/下载）
_LOCAL_EMBED_MODEL = r'D:\ano\models\bge-m3'
EMBED_MODEL_NAME = os.environ.get(
    'EMBED_MODEL_NAME',
    _LOCAL_EMBED_MODEL if os.path.isdir(_LOCAL_EMBED_MODEL) else 'BAAI/bge-m3',
)
EMBED_MODEL_TAG = EMBED_MODEL_NAME.replace('\\', '/').split('/')[-1]
# 本地重排模型目录（2.2GB，已就位）
RERANK_MODEL_PATH = os.environ.get('RERANK_MODEL_PATH', r'D:\ano\models\bge-reranker-v2-m3')
CACHE_FILE = f"python_embedding_cache_{EMBED_MODEL_TAG}.json"
CACHE_SAVE_EVERY = 50          # 每新增N条向量落盘一次
MAX_SEQ_LEN = 1024             # chunks 最长约1000字符，1024 token 足够
# GPU 同时驻留 bge-m3(~2.3G) + reranker(~2.2G) 时，批次减半以防 8GB 显存溢出
DEFAULT_BATCH_SIZE = 16
PORT = int(os.environ.get('EMBED_SERVICE_PORT', '5001'))

# ---------------- 运行时状态 ----------------
embed_model = None
rerank_model = None
device = None
cache = {}
new_since_save = 0
# torch 模型前向不是并发安全的：串行化推理
infer_lock = threading.Lock()


def pick_device():
    prefer = os.environ.get('EMBED_DEVICE')
    if prefer:
        return prefer
    try:
        import torch
        if torch.cuda.is_available():
            return 'cuda'
    except Exception:
        pass
    return 'cpu'


def load_embed_model():
    global embed_model, device
    if embed_model is not None:
        return
    device = pick_device()
    logger.info(f"加载向量化模型 {EMBED_MODEL_NAME}（device={device}）...")
    embed_model = SentenceTransformer(EMBED_MODEL_NAME, device=device)
    embed_model.max_seq_length = MAX_SEQ_LEN
    dim = embed_model.get_sentence_embedding_dimension()
    logger.info(f"向量化模型就绪：维度={dim}")


def load_rerank_model():
    global rerank_model
    if rerank_model is not None:
        return
    # 设备策略：默认跟随整体设备（cuda优先）；显存不足时可用 RERANK_DEVICE=cpu 强制回退
    d = os.environ.get('RERANK_DEVICE') or pick_device()
    logger.info(f"加载重排模型 {RERANK_MODEL_PATH}（device={d}）...")
    rerank_model = CrossEncoder(RERANK_MODEL_PATH, device=d, max_length=MAX_SEQ_LEN)
    logger.info("重排模型就绪")


def load_cache():
    global cache
    if os.path.exists(CACHE_FILE):
        try:
            with open(CACHE_FILE, 'r', encoding='utf-8') as f:
                cache = json.load(f)
            logger.info(f"已加载向量缓存：{len(cache)} 条")
        except Exception as e:
            logger.warning(f"缓存文件读取失败，忽略：{e}")
            cache = {}


def save_cache():
    global new_since_save
    try:
        tmp = CACHE_FILE + '.tmp'
        with open(tmp, 'w', encoding='utf-8') as f:
            json.dump(cache, f, ensure_ascii=False)
        os.replace(tmp, CACHE_FILE)
        new_since_save = 0
    except Exception as e:
        logger.error(f"缓存落盘失败：{e}")


def cache_key(text):
    return hashlib.md5(text.encode('utf-8')).hexdigest()


def encode_uncached(texts, batch_size=32):
    """串行执行模型推理（线程安全），返回 list[list[float]]"""
    with infer_lock:
        load_embed_model()
        vecs = embed_model.encode(texts, normalize_embeddings=True,
                                  batch_size=batch_size, show_progress_bar=False)
        return vecs.tolist()


# ---------------- API ----------------
@app.route('/health', methods=['GET'])
def health():
    return jsonify({
        'status': 'ok',
        'service': 'Local Embedding & Rerank Service',
        'embed_model': EMBED_MODEL_NAME,
        'rerank_model': 'bge-reranker-v2-m3',
        'device': device or 'not_loaded',
        'cache_size': len(cache),
        'timestamp': datetime.now().isoformat(),
    })


@app.route('/embed', methods=['POST'])
def embed():
    try:
        data = request.get_json() or {}
        text = data.get('text')
        if not text:
            return jsonify({'error': '请提供text参数'}), 400

        key = cache_key(text)
        if key in cache:
            return jsonify({'embedding': cache[key], 'cached': True})

        vec = encode_uncached([text])[0]
        global new_since_save
        cache[key] = vec
        new_since_save += 1
        if new_since_save >= CACHE_SAVE_EVERY:
            save_cache()

        return jsonify({'embedding': vec, 'cached': False, 'dimension': len(vec)})
    except Exception as e:
        logger.error(f"embedding失败：{e}")
        return jsonify({'error': str(e)}), 500


@app.route('/embed_batch', methods=['POST'])
def embed_batch():
    try:
        data = request.get_json() or {}
        texts = data.get('texts', [])
        batch_size = int(data.get('batch_size', DEFAULT_BATCH_SIZE))
        if not texts:
            return jsonify({'error': '请提供texts参数'}), 400

        start = datetime.now()
        result = [None] * len(texts)
        missing = []
        missing_idx = []
        for i, t in enumerate(texts):
            hit = cache.get(cache_key(t))
            if hit is not None:
                result[i] = hit
            else:
                missing.append(t)
                missing_idx.append(i)

        if missing:
            vecs = encode_uncached(missing, batch_size=batch_size)
            global new_since_save
            for i, v in zip(missing_idx, vecs):
                result[i] = v
                cache[cache_key(texts[i])] = v
            new_since_save += len(missing)
            if new_since_save >= CACHE_SAVE_EVERY:
                save_cache()

        duration = (datetime.now() - start).total_seconds() * 1000
        logger.info(f"批量向量化 {len(texts)} 条（缓存命中 {len(texts)-len(missing)}）耗时 {duration:.0f}ms")
        return jsonify({
            'embeddings': result,
            'count': len(texts),
            'dimension': len(result[0]) if result else 0,
        })
    except Exception as e:
        logger.error(f"批量embedding失败：{e}")
        return jsonify({'error': str(e)}), 500


@app.route('/rerank', methods=['POST'])
def rerank():
    """对候选文档按与query的相关性重排，返回降序结果"""
    try:
        data = request.get_json() or {}
        query = data.get('query')
        documents = data.get('documents', [])
        top_k = data.get('top_k')
        if not query or not documents:
            return jsonify({'error': '请提供query和documents参数'}), 400

        with infer_lock:
            load_rerank_model()
            pairs = [(query, doc) for doc in documents]
            scores = rerank_model.predict(pairs, show_progress_bar=False)

        ranked = sorted(
            [{'index': i, 'score': float(s), 'text': documents[i]} for i, s in enumerate(scores)],
            key=lambda x: x['score'], reverse=True,
        )
        if top_k:
            ranked = ranked[:int(top_k)]
        return jsonify({'results': ranked, 'count': len(ranked)})
    except Exception as e:
        logger.error(f"rerank失败：{e}")
        return jsonify({'error': str(e)}), 500


@app.route('/cache/stats', methods=['GET'])
def cache_stats():
    return jsonify({'size': len(cache), 'file': CACHE_FILE})


@app.route('/cache/clear', methods=['POST'])
def cache_clear():
    global cache
    cache = {}
    save_cache()
    return jsonify({'message': '缓存已清空'})


if __name__ == '__main__':
    print("=" * 64)
    print("  本地向量化与重排服务：bge-m3 + bge-reranker-v2-m3")
    print(f"  设备：{'自动（cuda优先）' if not os.environ.get('EMBED_DEVICE') else os.environ['EMBED_DEVICE']}")
    print("  端点：/health /embed /embed_batch /rerank /cache/*")
    print("=" * 64)
    load_cache()
    load_embed_model()   # 预热；rerank 模型懒加载
    app.run(host='0.0.0.0', port=PORT, debug=False, threaded=True)
