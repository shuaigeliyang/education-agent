# 教育系统智能体（客户高校）

面向高校场景的智能问答与业务系统：多文档 RAG 政策问答、AI 对话、智能 SQL 查询、
真实 Word 表单下载，以及学生 / 教师 / 管理员三端界面。

> 2026-10 完成一轮整体翻新：目录结构清理、后端源码树统一、数据路径集中管理、
> 凭据治理与若干隐藏缺陷修复。历史报告与一次性脚本归档于 `docs/archive/`。

## 目录结构

```
教育系统智能体/
├── backend/                  # 主后端（Node.js + Express，全部源码在 src/）
│   ├── src/
│   │   ├── app.js            # 入口：中间件、路由挂载、生产环境静态托管
│   │   ├── config/           # database.js（连接池）、paths.js（数据路径，唯一来源）
│   │   ├── routes/           # 16 组 API 路由（auth/chat/rag-v2/forms/...）
│   │   ├── services/         # 业务服务 + RAG 服务（multiDocumentRag 等）
│   │   ├── middlewares/ validators/ utils/
│   ├── scripts/              # 数据库初始化脚本（initDatabase / initChatHistory）
│   ├── local_embedding_service.py   # Python 向量服务（端口 5001）
│   ├── requirements-embedding.txt
│   └── .env                  # 本地配置（不入库；模板见 .env.example）
├── frontend/                 # 前台（React 18 + Vite + AntD）
├── 后台管理系统/              # 管理端（TypeScript 后端 + 独立前端，端口 3005/5174）
├── database/                 # 建库/初始化 SQL 与示例数据
├── 文档库/                    # RAG 文档库：索引、注册表、学生手册数据
├── 文档提取/                  # 管理端处理后生成的文档 JSON
├── 相关文档/                  # 管理端上传的原始文档
├── 客户高校相关信息附件/    # 真实表单模板（.docx）
├── docs/archive/             # 历史报告与遗留脚本归档（只读参考）
├── docker-compose.yml        # 部署编排（MySQL/Embedding/前后台/Nginx）
└── Dockerfile.frontend / Dockerfile.embedding
```

## 快速开始（本地开发）

前置要求：Node.js ≥ 16、`D:\ano\envs\venv_ml`（Python 环境，含 CUDA torch + sentence-transformers）、本地模型 `D:\ano\models\bge-m3` 与 `D:\ano\models\bge-reranker-v2-m3`、MySQL 8。

1. **配置环境**：`cp backend/.env.example backend/.env`，按需修改：
   - `DB_PASSWORD`：本机 MySQL 的 root 密码（**必须改**）
   - `ZHIPU_API_KEY`：智谱 BigModel 平台申请；留空时 AI 概括自动降级为
     「返回检索原文片段」（`mode: retrieval_only`），不影响检索质量与其余功能
2. **初始化数据库**：导入 `database/init.sql`（或 `education_system_complete.sql`），
   然后可选执行 `cd backend && npm run init-db`
3. **安装依赖**：`cd backend && npm install`；`cd frontend && npm install`
4. **启动向量与重排服务**（RAG 依赖，端口 5001）：
   `cd backend && D:/ano/envs/venv_ml/Scripts/python.exe local_embedding_service.py`
   - 向量化：bge-m3（1024 维，GPU）；重排：bge-reranker-v2-m3（CPU，显存有限时够用）
   - 端点：`/embed` `/embed_batch` `/rerank` `/health`
5. **启动后端**：`cd backend && npm run dev`（端口 3000）
6. **启动前台**：`cd frontend && npm run dev`（端口 5173，已代理 /api 到 3000）
7. **后台管理系统**：见 `后台管理系统/README.md`

健康检查：`GET http://localhost:3000/health`、`GET /api/rag-v2/health`、`GET http://localhost:5001/health`

## 架构要点

- **数据路径唯一来源**：所有中文数据目录（文档库/文档提取/相关文档/表单模板）
  统一经 `backend/src/config/paths.js` 解析，本地默认仓库根目录，
  Docker 通过 `DATA_ROOT=/app` 注入——修复了旧代码相对路径回溯在容器内全部失效的问题。
- **RAG 检索链（2026-10 重做）**：bge-m3 向量检索 + BM25（中文 bigram 分词）双路召回
  → 融合 → bge-reranker-v2-m3 精排 → TopK 进入答案生成。
  索引向量为 1024 维；更换 embedding 模型后必须执行
  `node scripts/rebuildIndexEmbeddings.js` 重建。
- **数据库优雅降级**：MySQL 不可用时服务不再自杀退出，无 DB 依赖的
  RAG / 手册接口照常工作（`database.js` 暴露 `isDbReady()`）。
- **AI 凭据只走环境变量**：`ZHIPU_API_KEY` 仅存于 `.env`；示例文件一律占位符。
- **AI 失效降级链**：智谱 API 不可用 → 普通对话走本地规则引擎（`aiChatService.js`），
  RAG 问答返回 rerank 后的原文片段并标注 `mode: retrieval_only`。

## 主要 API（节选）

| 方法 | 路径 | 说明 | 认证 |
| --- | --- | --- | --- |
| GET | /health | 存活检查 | 无 |
| GET | /api/rag-v2/health | RAG 服务状态 | 无 |
| POST | /api/rag-v2/answer | 多文档 RAG 问答 | JWT |
| GET | /api/handbook/search?keyword= | 学生手册检索 | 无 |
| POST | /api/auth/login | 登录 | 无 |
| POST | /api/chat | AI 对话（含意图识别） | JWT |
| GET | /api/forms | 表单列表/下载 | JWT |

## 已知事项

- 旧智谱 API Key 已失效（2026-10 验证：身份验证失败），新 Key 填入 `.env` 即恢复。
- 前台构建产物单 chunk 约 1.3MB，如需优化可做路由级代码分割（非必须）。
- Docker 部署配置已随翻新修正路径与挂载，但本轮未做容器内实测。
