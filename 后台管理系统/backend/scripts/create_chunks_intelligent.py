"""
智能分块脚本 - 根据文档内容动态调整分块策略
设计师：内师智能体系统 (￣▽￣)ﾉ
版本：v2.0 - 智能分析版本
"""
import json
import re
import sys
import os
from typing import Dict, List, Any

class IntelligentDocumentAnalyzer:
    """智能文档分析器"""

    def __init__(self):
        # 关键词特征库
        self.content_features = {
            'policy': {
                'keywords': ['政策', '规定', '办法', '条例', '实施细则', '管理办法', '暂行规定'],
                'structure_markers': ['第.*条', '第.*章', '第.*节', '（.*）', '【.*】'],
                'typical_chunk_size': 800,
                'typical_overlap': 150
            },
            'handbook': {
                'keywords': ['手册', '指南', '须知', '说明', '介绍', '概况'],
                'structure_markers': ['第.*章', '第.*节', '一、', '二、', '三、', '（一）', '（二）'],
                'typical_chunk_size': 1000,
                'typical_overlap': 200
            },
            'technical': {
                'keywords': ['技术', '规范', '标准', '操作', '流程', '配置'],
                'structure_markers': ['步骤', '程序', '代码', '命令', '参数'],
                'typical_chunk_size': 1200,
                'typical_overlap': 200
            },
            'general': {
                'keywords': [],
                'structure_markers': [],
                'typical_chunk_size': 1200,
                'typical_overlap': 200
            }
        }

    def analyze_document_structure(self, document: Dict) -> Dict[str, Any]:
        """分析文档结构"""
        pages = document.get('pages', [])
        total_pages = len(pages)

        # 统计信息
        total_chars = sum(len(p.get('text', '')) for p in pages)
        avg_page_length = total_chars / total_pages if total_pages > 0 else 0

        # 提取所有文本
        all_text = '\n'.join(p.get('text', '') for p in pages)

        # 检测结构标记
        structure_patterns = {}
        for content_type, features in self.content_features.items():
            if content_type == 'general':
                continue

            patterns_found = 0
            for pattern in features.get('structure_markers', []):
                matches = len(re.findall(pattern, all_text))
                if matches > 0:
                    patterns_found += matches

            structure_patterns[content_type] = patterns_found

        # 检测关键词
        keyword_scores = {}
        for content_type, features in self.content_features.items():
            if content_type == 'general':
                continue

            score = 0
            for keyword in features.get('keywords', []):
                score += all_text.count(keyword)

            keyword_scores[content_type] = score

        return {
            'total_pages': total_pages,
            'total_chars': total_chars,
            'avg_page_length': avg_page_length,
            'structure_patterns': structure_patterns,
            'keyword_scores': keyword_scores
        }

    def detect_content_type(self, analysis: Dict) -> str:
        """检测文档内容类型"""
        keyword_scores = analysis.get('keyword_scores', {})
        structure_patterns = analysis.get('structure_patterns', {})

        # 计算每种类型的得分
        scores = {}
        for content_type in ['policy', 'handbook', 'technical']:
            keyword_score = keyword_scores.get(content_type, 0)
            structure_score = structure_patterns.get(content_type, 0)

            # 综合得分：关键词权重60%，结构权重40%
            scores[content_type] = keyword_score * 0.6 + structure_score * 0.4

        # 找出得分最高的类型
        if not scores or max(scores.values()) == 0:
            return 'general'

        detected_type = max(scores, key=scores.get)

        # 如果得分太低，返回general
        if scores[detected_type] < 10:
            return 'general'

        return detected_type

    def determine_chunk_strategy(self, content_type: str, analysis: Dict) -> Dict[str, Any]:
        """确定分块策略"""
        base_strategy = self.content_features[content_type].copy()
        base_strategy['content_type'] = content_type

        # 根据文档特征动态调整
        avg_page_length = analysis.get('avg_page_length', 0)

        # 如果页面很长，减小块大小以保持精度
        if avg_page_length > 3000:
            base_strategy['typical_chunk_size'] = int(base_strategy['typical_chunk_size'] * 0.8)
            base_strategy['typical_overlap'] = int(base_strategy['typical_overlap'] * 0.8)
        # 如果页面很短，增大块大小以保持上下文
        elif avg_page_length < 1000:
            base_strategy['typical_chunk_size'] = int(base_strategy['typical_chunk_size'] * 1.2)
            base_strategy['typical_overlap'] = int(base_strategy['typical_overlap'] * 1.2)

        return base_strategy


class SmartChunker:
    """智能分块器"""

    def __init__(self, strategy: Dict[str, Any]):
        self.chunk_size = strategy.get('typical_chunk_size', 1000)
        self.overlap = strategy.get('typical_overlap', 200)
        self.content_type = self._infer_content_type(strategy)

    def _infer_content_type(self, strategy: Dict) -> str:
        """推断内容类型"""
        # 优先用分析阶段已判定的类型。不应拿块大小反推类型——块大小会被动态调整，反推必然错位
        if strategy.get('content_type'):
            return strategy['content_type']
        if strategy.get('typical_chunk_size') == 800:
            return 'policy'
        elif strategy.get('typical_chunk_size') == 1000:
            return 'handbook'
        elif strategy.get('typical_chunk_size') == 1200:
            return 'technical'
        return 'general'

    # ---------------- 条款型文档（制度 / 办法 / 手册） ----------------
    ARTICLE_RE = re.compile(r'^第[一二三四五六七八九十百零两0-9]+条')
    CHAPTER_RE = re.compile(r'^第[一二三四五六七八九十百零两0-9]+章')
    SECTION_RE = re.compile(r'^第[一二三四五六七八九十百零两0-9]+节')

    @staticmethod
    def _clean_line(line: str) -> str:
        """清掉 PDF 提取留下的汉字间空格（"学 生 休 学" -> "学生休学"），保留行结构"""
        cjk = r'\u4e00-\u9fff'
        punct = r'，。、；：！？（）《》【】“”‘’…—·' + r",.;:!?()\[\]'\""   # 全角 + 半角
        line = re.sub(rf'(?<=[{cjk}])[ \t]+(?=[{cjk}])', '', line)
        line = re.sub(rf'(?<=[{cjk}])[ \t]+(?=[{punct}])', '', line)
        line = re.sub(rf'(?<=[{punct}])[ \t]+(?=[{cjk}])', '', line)
        return re.sub(r'[ \t]{2,}', ' ', line).strip()

    def _is_article_document(self, pages: List[Dict]) -> bool:
        """条款密度判断：条号出现次数达到页数的 2 倍以上，视为条款型文档"""
        text = '\n'.join(p.get('text', '') or '' for p in pages)
        n_articles = len(re.findall(r'第[一二三四五六七八九十百零两0-9]+条', text))
        return len(pages) > 0 and n_articles >= len(pages) * 2

    def _parse_article_units(self, pages: List[Dict]) -> List[Dict]:
        """按行解析成条款单元；跨页自然接续，条款不因页边界被截断"""
        units = []
        chapter, section, cur = '', '', None
        for page in pages:
            pn = page.get('page_num')
            for raw in (page.get('text') or '').split('\n'):
                line = self._clean_line(raw)
                if not line:
                    continue
                if self.CHAPTER_RE.match(line):
                    if cur:
                        units.append(cur)
                        cur = None
                    chapter, section = line[:32], ''
                    continue
                if self.SECTION_RE.match(line):
                    if cur:
                        units.append(cur)
                        cur = None
                    section = line[:32]
                    continue
                m = self.ARTICLE_RE.match(line)
                if m:
                    if cur:
                        units.append(cur)
                    cur = {'article': m.group(0), 'chapter': chapter, 'section': section,
                           'page': pn, 'text': line}
                elif cur:
                    cur['text'] += '\n' + line
        if cur:
            units.append(cur)
        return units

    def _split_long_article(self, text: str, max_len: int) -> List[str]:
        """单条超长：先按款切，款仍超长再按句切；切完必须重新打包到 max_len，不得逐句成块"""
        segs = re.split(r'(?=\([一二三四五六七八九十]+\)|（[一二三四五六七八九十]+）)', text)
        out, buf = [], ''
        for seg in segs:
            if not seg:
                continue
            if len(buf) + len(seg) <= max_len:
                buf += seg
                continue
            if buf:
                out.append(buf)
            if len(seg) > max_len:
                sbuf = ''
                for sent in re.split(r'(?<=[。；])', seg):
                    if not sent:
                        continue
                    if len(sbuf) + len(sent) <= max_len:
                        sbuf += sent
                    else:
                        if sbuf:
                            out.append(sbuf)
                        sbuf = sent
                if sbuf:
                    out.append(sbuf)
                buf = ''
            else:
                buf = seg
        if buf:
            out.append(buf)
        return out

    def chunk_articles(self, pages: List[Dict], target: int = None, hard_max: int = None) -> List[Dict]:
        """按「第X条」切分：跨页合并条款、不切断条款、块带【章｜节｜条号区间】前缀"""
        target = target or self.chunk_size
        hard_max = hard_max or int(target * 1.28)
        units = self._parse_article_units(pages)

        chunks, buf, meta, a_from, a_to = [], '', None, None, None

        def flush():
            nonlocal buf, meta, a_from, a_to
            if not buf.strip():
                return
            head = [x for x in (meta['chapter'], meta['section']) if x]
            head.append(a_from if a_from == a_to else f'{a_from}—{a_to}')
            text = f"【{'｜'.join(head)}】\n{buf.strip()}"
            chunks.append(self.create_chunk(text, 0, meta['page'], text, {
                'article_from': a_from, 'article_to': a_to,
                'chapter': meta['chapter'], 'section': meta['section'],
                'chunk_strategy': 'article_aware'
            }))
            buf, meta, a_from, a_to = '', None, None, None

        for u in units:
            piece = u['text']
            if len(piece) > hard_max:
                if buf:
                    flush()
                for i, seg in enumerate(self._split_long_article(piece, hard_max)):
                    t = seg.strip() if i == 0 else f"【{u['article']}（续）】\n{seg.strip()}"
                    chunks.append(self.create_chunk(t, 0, u['page'], t, {
                        'article_from': u['article'], 'article_to': u['article'],
                        'chapter': u['chapter'], 'section': u['section'],
                        'chunk_strategy': 'article_aware'
                    }))
                continue

            if buf and (len(buf) + len(piece) + 1 > hard_max or len(buf) >= target):
                flush()
            if not buf:
                meta, a_from = u, u['article']
            buf = (buf + '\n' + piece) if buf else piece
            a_to = u['article']

        flush()
        for i, c in enumerate(chunks, 1):
            c['chunk_id'] = i
        return chunks

    def split_paragraphs(self, text: str) -> List[str]:
        """智能分割段落"""
        if self.content_type == 'policy':
            # 政策文档：按条款分割
            paragraphs = re.split(r'\n(?=\d+\.|第[一二三四五六七八九十]+条)', text)
        elif self.content_type == 'handbook':
            # 手册文档：按章节分割
            paragraphs = re.split(r'\n(?=第[一二三四五六七八九十]+[章节节]|[一二三四五六七八九十]+、)', text)
        else:
            # 通用文档：按段落分割
            paragraphs = re.split(r'\n\s*\n', text)

        return [p.strip() for p in paragraphs if p.strip()]

    def split_sentences(self, paragraph: str) -> List[str]:
        """在句子边界分割"""
        sentences = re.split(r'([。！？；])', paragraph)

        result = []
        for i in range(0, len(sentences) - 1, 2):
            sentence = sentences[i] + (sentences[i + 1] if i + 1 < len(sentences) else '')
            if sentence.strip():
                result.append(sentence.strip())

        return result

    def create_chunk(self, text: str, chunk_id: int, page_num: int, full_context: str, metadata: Dict = None) -> Dict:
        """创建文档块"""
        return {
            'chunk_id': chunk_id,
            'page_num': page_num,
            'text': text,
            'char_count': len(text),
            'full_context': full_context,
            'content_type': self.content_type,
            'metadata': metadata or {}
        }

    def chunk_page(self, page_data: Dict, start_chunk_id: int) -> List[Dict]:
        """对单个页面进行分块"""
        chunks = []
        chunk_id = start_chunk_id

        paragraphs = self.split_paragraphs(page_data['text'])

        current_chunk = ''
        current_context = ''

        for para in paragraphs:
            # 如果段落本身超过目标大小，需要分割
            if len(para) > self.chunk_size:
                if current_chunk:
                    chunks.append(self.create_chunk(
                        current_chunk.strip(),
                        chunk_id,
                        page_data['page_num'],
                        current_context.strip()
                    ))
                    chunk_id += 1
                    current_chunk = ''
                    current_context = ''

                # 分割长段落
                sentences = self.split_sentences(para)
                for sent in sentences:
                    if len(current_chunk) + len(sent) <= self.chunk_size:
                        current_chunk += sent
                        current_context += sent
                    else:
                        if current_chunk:
                            chunks.append(self.create_chunk(
                                current_chunk.strip(),
                                chunk_id,
                                page_data['page_num'],
                                current_context.strip()
                            ))
                            chunk_id += 1

                        overlap_text = current_chunk[-self.overlap:] if len(current_chunk) > self.overlap else current_chunk
                        current_chunk = overlap_text + sent
                        current_context = overlap_text + sent
            else:
                # 检查是否需要开始新chunk
                if len(current_chunk) + len(para) > self.chunk_size:
                    if current_chunk:
                        chunks.append(self.create_chunk(
                            current_chunk.strip(),
                            chunk_id,
                            page_data['page_num'],
                            current_context.strip()
                        ))
                        chunk_id += 1

                    overlap_text = current_chunk[-self.overlap:] if len(current_chunk) > self.overlap else current_chunk
                    current_chunk = overlap_text + para
                    current_context = overlap_text + para
                else:
                    current_chunk += '\n\n' + para
                    current_context += '\n\n' + para

        # 保存最后一个chunk
        if current_chunk:
            chunks.append(self.create_chunk(
                current_chunk.strip(),
                chunk_id,
                page_data['page_num'],
                current_context.strip()
            ))

        return chunks

    def chunk_document(self, pages: List[Dict]) -> List[Dict]:
        """对整个文档进行分块"""
        # 条款型文档走 article_aware：跨页合并条款，不按页强制截断，块内带层级前缀
        if self._is_article_document(pages):
            return self.chunk_articles(pages)

        all_chunks = []
        chunk_id = 1

        for page_data in pages:
            chunks = self.chunk_page(page_data, chunk_id)
            all_chunks.extend(chunks)
            chunk_id += len(chunks)

        return all_chunks


def main():
    if len(sys.argv) < 3:
        print("使用方法: python create_chunks_intelligent.py <输入json路径> <输出chunks路径>")
        sys.exit(1)

    input_path = sys.argv[1]
    output_path = sys.argv[2]

    # 加载文档
    print(f"正在加载文档: {input_path}")
    with open(input_path, 'r', encoding='utf-8') as f:
        doc_data = json.load(f)

    print(f"文档总页数: {doc_data['total_pages']}")

    # 分析文档
    print("\n正在分析文档结构...")
    analyzer = IntelligentDocumentAnalyzer()
    analysis = analyzer.analyze_document_structure(doc_data)

    print(f"分析结果:")
    print(f"  总字符数: {analysis['total_chars']:,}")
    print(f"  平均页长: {analysis['avg_page_length']:.0f}")
    print(f"  关键词得分: {analysis['keyword_scores']}")
    print(f"  结构特征: {analysis['structure_patterns']}")

    # 检测内容类型
    content_type = analyzer.detect_content_type(analysis)
    print(f"\n检测到的内容类型: {content_type}")

    # 确定策略
    strategy = analyzer.determine_chunk_strategy(content_type, analysis)
    print(f"选择的分块策略:")
    print(f"  目标块大小: {strategy['typical_chunk_size']} 字符")
    print(f"  重叠大小: {strategy['typical_overlap']} 字符")
    print(f"  内容类型: {content_type}")

    # 创建分块器
    chunker = SmartChunker(strategy)

    # 生成分块
    print("\n正在生成文档块...")
    chunks = chunker.chunk_document(doc_data['pages'])

    # 保存结果
    result = {
        'metadata': {
            'source_file': doc_data.get('source_file', ''),
            'total_pages': doc_data['total_pages'],
            'total_chunks': len(chunks),
            'content_type': content_type,
            'strategy': strategy,
            'analysis': analysis
        },
        'chunks': chunks
    }

    # 确保输出目录存在
    os.makedirs(os.path.dirname(output_path), exist_ok=True)

    with open(output_path, 'w', encoding='utf-8') as f:
        json.dump(result, f, ensure_ascii=False, indent=2)

    print(f"\n✓ 成功创建 {len(chunks)} 个文档块")
    print(f"✓ 平均块大小: {sum(c['char_count'] for c in chunks) / len(chunks):.0f} 字符")
    print(f"✓ 输出文件: {output_path}")

    # 统计信息
    sizes = [c['char_count'] for c in chunks]
    print(f"\n分块质量:")
    print(f"  最小块: {min(sizes)} 字符")
    print(f"  最大块: {max(sizes)} 字符")
    print(f"  平均块: {sum(sizes) / len(sizes):.0f} 字符")


if __name__ == '__main__':
    main()
