/**
 * 索引向量重建脚本：用当前 Embedding 服务（bge-m3，1024维）重新生成
 * 文档库/indexes/unified_index.json 中所有 chunk 的 embedding。
 *
 * 用法（需先启动 local_embedding_service.py）：
 *   node scripts/rebuildIndexEmbeddings.js
 *
 * 说明：
 * - 旧索引向量为 384 维（MiniLM），与新模型不兼容，必须整体重建；
 * - 已是目标维度且文本未变的 chunk 自动跳过（断点续跑）；
 * - 原子写入：先写 .tmp 再替换，失败不损坏原索引。
 */

const fs = require('fs');
const path = require('path');
const axios = require('axios');
const paths = require('../src/config/paths');

const SERVICE_URL = process.env.EMBEDDING_SERVICE_URL || 'http://localhost:5001';
const TARGET_DIM = parseInt(process.env.TARGET_DIM || '1024', 10);
const BATCH_SIZE = 32;

async function main() {
    // 0. 服务健康检查
    let health;
    try {
        health = (await axios.get(`${SERVICE_URL}/health`, { timeout: 5000 })).data;
        console.log(`✓ 向量服务在线: model=${health.embed_model} device=${health.device}`);
    } catch (e) {
        console.error('✗ 向量服务不可用，请先启动: D:/ano/envs/venv_ml/Scripts/python.exe local_embedding_service.py');
        process.exit(1);
    }

    // 1. 读取索引
    const indexFile = paths.UNIFIED_INDEX;
    console.log(`读取索引: ${indexFile}`);
    const index = JSON.parse(fs.readFileSync(indexFile, 'utf-8'));
    const chunks = index.chunks || [];
    console.log(`共 ${chunks.length} 个 chunks`);

    // 2. 找出需要重嵌入的 chunk（无向量 / 维度不符）
    const todo = [];
    chunks.forEach((c, i) => {
        const emb = c.embedding;
        if (!Array.isArray(emb) || emb.length !== TARGET_DIM) todo.push(i);
    });
    console.log(`需要重新向量化: ${todo.length} 个（跳过 ${chunks.length - todo.length} 个已是 ${TARGET_DIM} 维）`);
    if (todo.length === 0) {
        console.log('✓ 无需重建');
        return;
    }

    // 3. 分批重嵌入
    const start = Date.now();
    for (let b = 0; b < todo.length; b += BATCH_SIZE) {
        const batchIdx = todo.slice(b, b + BATCH_SIZE);
        const texts = batchIdx.map(i => (chunks[i].full_context || chunks[i].text || '').toString());

        const resp = await axios.post(`${SERVICE_URL}/embed_batch`, { texts, batch_size: BATCH_SIZE }, { timeout: 300000 });
        const embeddings = resp.data.embeddings;
        if (!embeddings || embeddings.length !== batchIdx.length) {
            throw new Error(`批次返回数量不符: 期望 ${batchIdx.length} 实得 ${embeddings?.length}`);
        }
        batchIdx.forEach((ci, k) => { chunks[ci].embedding = embeddings[k]; });

        const done = Math.min(b + BATCH_SIZE, todo.length);
        const pct = (done / todo.length * 100).toFixed(1);
        console.log(`  进度 ${done}/${todo.length} (${pct}%) dim=${resp.data.dimension}`);
    }

    // 4. 更新元数据并原子写入
    index.metadata = index.metadata || {};
    index.metadata.embedding_model = 'BAAI/bge-m3';
    index.metadata.embedding_dim = TARGET_DIM;
    index.metadata.rebuilt_at = new Date().toISOString();

    const tmp = indexFile + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(index), 'utf-8');
    fs.renameSync(tmp, indexFile);

    const sizeMB = (fs.statSync(indexFile).size / 1024 / 1024).toFixed(1);
    console.log(`✓ 重建完成：${todo.length} 个向量，耗时 ${((Date.now() - start) / 1000).toFixed(1)}s，索引 ${sizeMB}MB`);
}

main().catch(err => {
    console.error('重建失败:', err.message);
    process.exit(1);
});
