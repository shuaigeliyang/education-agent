import axios from 'axios'

// 使用相对路径，会走 Vite 代理
const API_BASE_URL = '/api'

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

// 请求拦截器：添加Token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('admin_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// 响应拦截器：处理错误
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('admin_token')
      localStorage.removeItem('admin_user')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

export interface AdminUser {
  id: number
  username: string
  role: 'admin' | 'superadmin'
  created_at: string
}

export interface LoginRequest {
  username: string
  password: string
}

export interface LoginResponse {
  success: boolean
  data?: {
    token: string
    user: AdminUser
  }
  error?: string
  message?: string
}

export interface ApiResponse<T = unknown> {
  success: boolean
  data?: T
  error?: string
  message?: string
}

export interface PaginatedResponse<T = unknown> extends ApiResponse<T[]> {
  total: number
  page: number
  pageSize: number
}

// 认证API
export const authApi = {
  login: (data: LoginRequest) => api.post<LoginResponse>('/auth/login', data),
  register: (data: LoginRequest & { role?: string }) => api.post<ApiResponse>('/auth/register', data),
  getProfile: () => api.get<ApiResponse<AdminUser>>('/auth/profile'),
}

// 数据API
export const dataApi = {
  getStats: () => api.get<ApiResponse<object>>('/stats'),
  getStudents: (params: { page?: number; pageSize?: number; search?: string }) =>
    api.get<PaginatedResponse<any>>('/students', { params }),
  getTeachers: (params: { page?: number; pageSize?: number; search?: string }) =>
    api.get<PaginatedResponse<any>>('/teachers', { params }),
  getCourses: (params: { page?: number; pageSize?: number; search?: string }) =>
    api.get<PaginatedResponse<any>>('/courses', { params }),
  getColleges: (params: { page?: number; pageSize?: number; search?: string }) =>
    api.get<PaginatedResponse<any>>('/colleges', { params }),
  getMajors: (params: { page?: number; pageSize?: number; search?: string }) =>
    api.get<PaginatedResponse<any>>('/majors', { params }),
  getClasses: (params: { page?: number; pageSize?: number; search?: string }) =>
    api.get<PaginatedResponse<any>>('/classes', { params }),
  getDocuments: (params?: { page?: number; pageSize?: number }) =>
    api.get<PaginatedResponse<any>>('/documents', { params }),
  getDocument: (id: number) => api.get<ApiResponse<any>>(`/documents/${id}`),
  getDocumentStatus: (id: number) => api.get<ApiResponse<any>>(`/documents/${id}/status`),
  deleteDocument: (id: number) => api.delete<ApiResponse<void>>(`/documents/${id}`),
  processDocument: (id: number) => api.post<ApiResponse<void>>(`/documents/${id}/process`),
}

export default api
