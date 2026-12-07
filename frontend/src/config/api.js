// API配置文件
// 统一使用相对路径：
// - 生产环境：前端构建产物由主后端(3000)托管，页面与API同源，'/api/...' 直达
// - 开发环境：Vite dev server(5173) 已在 vite.config.js 中配置 /api 代理到 3000
// 历史教训：此处曾写死占位符 http://your-production-server.com，
// 导致生产构建后登录请求全部发往不存在的域名（CSP拦截/Network Error）。
export const API_BASE_URL = '';
