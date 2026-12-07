/**
 * Axios 配置
 * @author 内师智能体系统 (￣▽￣)ﾉ
 */

import axios from 'axios';
import { API_BASE_URL } from './api';

// 创建 axios 实例
const axiosInstance = axios.create({
  baseURL: API_BASE_URL,
  // RAG全链路（向量→检索→重排→LLM生成总结）正常需要30~90秒，超时须留足
  timeout: 120000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// 请求拦截器 - 自动添加 token
axiosInstance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// 响应拦截器 - 处理错误
axiosInstance.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    if (error.response?.status === 401) {
      // 未授权，清除登录信息
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      // 可以在这里触发跳转到登录页
      window.location.href = '/';
    }
    return Promise.reject(error);
  }
);

export default axiosInstance;
