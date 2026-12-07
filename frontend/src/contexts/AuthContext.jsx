/**
 * 认证上下文 - 统一管理用户登录状态
 * @author 蕾姆 (￣▽￣)ﾉ
 *
 * 功能：
 * - 统一管理用户登录状态
 * - 提供 login/logout 方法
 * - 自动从 localStorage 恢复登录状态
 * - 避免 App.jsx 和 SchoolPortal.jsx 状态不同步问题
 */

import React, { createContext, useState, useContext, useEffect, useCallback } from 'react';
import { message } from 'antd';

const AuthContext = createContext(null);

/**
 * AuthProvider 组件 - 提供全局认证状态
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState(null);

  /**
   * 初始化：从 localStorage 恢复登录状态
   */
  useEffect(() => {
    const initializeAuth = () => {
      try {
        const userInfo = localStorage.getItem('user');
        const tokenStr = localStorage.getItem('token');

        if (userInfo && tokenStr) {
          const parsedUser = JSON.parse(userInfo);
          console.log('🔄 恢复用户登录状态:', {
            id: parsedUser.id,
            name: parsedUser.name,
            type: parsedUser.type
          });

          setUser(parsedUser);
          setToken(tokenStr);
        } else {
          console.log('📝 未找到登录信息，用户未登录');
        }
      } catch (error) {
        console.error('❌ 恢复登录状态失败:', error);
        // 清除损坏的数据
        localStorage.removeItem('user');
        localStorage.removeItem('token');
      } finally {
        setLoading(false);
      }
    };

    initializeAuth();
  }, []);

  /**
   * 登录方法
   * @param {Object} userData - 登录成功返回的数据 { token, user }
   */
  const login = useCallback((userData) => {
    console.log('✅ 用户登录:', {
      id: userData.user?.id,
      name: userData.user?.name,
      type: userData.user?.type
    });

    // 更新状态
    setUser(userData.user);
    setToken(userData.token);

    // 保存到 localStorage
    localStorage.setItem('user', JSON.stringify(userData.user));
    localStorage.setItem('token', userData.token);
  }, []);

  /**
   * 登出方法
   */
  const logout = useCallback(() => {
    console.log('👋 用户登出');

    // 清除状态
    setUser(null);
    setToken(null);

    // 清除 localStorage
    localStorage.removeItem('user');
    localStorage.removeItem('token');

    message.success('已退出登录');
  }, []);

  /**
   * 更新用户信息
   * @param {Object} updates - 要更新的用户信息
   */
  const updateUser = useCallback((updates) => {
    setUser(prevUser => {
      const updatedUser = { ...prevUser, ...updates };
      localStorage.setItem('user', JSON.stringify(updatedUser));
      return updatedUser;
    });
  }, []);

  /**
   * 检查用户是否有指定角色
   * @param {string|string[]} roles - 角色或角色数组
   */
  const hasRole = useCallback((roles) => {
    if (!user) return false;

    const roleArray = Array.isArray(roles) ? roles : [roles];
    return roleArray.includes(user.type);
  }, [user]);

  /**
   * 上下文值
   */
  const value = {
    user,
    token,
    loading,
    isAuthenticated: !!user,
    login,
    logout,
    updateUser,
    hasRole
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

/**
 * useAuth Hook - 方便组件使用认证上下文
 * @returns {Object} 认证上下文值
 */
export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth 必须在 AuthProvider 内部使用');
  }

  return context;
}

export default AuthContext;
