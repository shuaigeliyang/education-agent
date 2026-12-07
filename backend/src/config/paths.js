/**
 * 统一数据路径配置
 *
 * 所有跨模块的数据目录（文档库、提取结果、表单模板等）必须从这里取路径，
 * 禁止在业务代码里写 `path.join(__dirname, '../../..')` 这类相对回溯。
 *
 * DATA_ROOT 说明：
 * - 本地开发：默认为仓库根目录（backend/src/config 向上三级）
 * - Docker：  docker-compose 通过环境变量 DATA_ROOT=/app 注入
 *   （compose 将 ./文档库、./文档提取 等挂载到 /app 下同名目录）
 */

const path = require('path');

const DATA_ROOT = process.env.DATA_ROOT || path.resolve(__dirname, '..', '..', '..');

module.exports = {
  DATA_ROOT,
  // 文档库：RAG 索引与文档注册表
  DOC_LIBRARY_DIR: path.join(DATA_ROOT, '文档库'),
  UNIFIED_INDEX: path.join(DATA_ROOT, '文档库', 'indexes', 'unified_index.json'),
  DOC_REGISTRY: path.join(DATA_ROOT, '文档库', 'registry.json'),
  // 提取后的文档 JSON
  EXTRACTED_DOCS_DIR: path.join(DATA_ROOT, '文档提取'),
  // 管理端上传的原始文档
  UPLOADED_DOCS_DIR: path.join(DATA_ROOT, '相关文档'),
  // 学生手册全量数据
  STUDENT_HANDBOOK: path.join(DATA_ROOT, '文档库', 'student_handbook_full.json'),
  // 真实表单模板（docx）
  FORM_TEMPLATES_DIR: path.join(DATA_ROOT, '客户高校相关信息附件'),
};
