教育系统智能体 - 启动脚本说明
====================================

一、文件清单
  start_all.bat   一键启动全部服务（自动清理旧进程 → 向量服务 → 主后端 → 管理后端 → 打开浏览器）
  stop_all.bat    一键停止全部服务
  README.txt      本说明

二、服务与端口
  5001  Python 向量+重排服务（bge-m3 向量化 / bge-reranker-v2-m3 重排）
  3000  主后端（同时托管前台页面，浏览器直接访问即可）
  3005  后台管理系统后端（API）
  5176  后台管理系统前端界面

三、常用账号
  前台测试账号：S2201001 / 123456（学生）

四、注意事项
  1. 脚本开头使用 chcp 65001（UTF-8），中文可正常显示；
     若用记事本编辑本脚本，请务必以 UTF-8（无 BOM）编码保存。
  2. 换电脑/换 Python 环境时，修改 start_all.bat 顶部「配置区」的 PYTHON_EXE。
  3. 本地模型位置：
       D:\ano\models\bge-m3            （向量化）
       D:\ano\models\bge-reranker-v2-m3 （重排）
     位置变化时改 backend/local_embedding_service.py 顶部的默认路径或用环境变量覆盖。
  4. 前端开发模式（改前端代码需要热更新时）：
       cd frontend && npm run dev   → 访问 http://localhost:5173
     普通使用无需启动，3000 端口已托管构建产物（改动后需 cd frontend && npm run build）。
  5. AI 对话依赖 backend/.env 中的 ZHIPU_API_KEY（缺失时自动降级，不影响检索）。
