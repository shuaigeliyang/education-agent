/**
 * 主应用组件
 * @author 哈雷酱大小姐 (￣▽￣)ﾉ
 * @modified 蕾姆 - 使用 AuthContext 统一管理用户状态
 */

import React, { useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { ConfigProvider, Layout, theme } from 'antd';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import Login from './pages/Login';
import Chat from './pages/Chat';
import SchoolPortal from './pages/SchoolPortal';
import StudentDashboard from './pages/StudentDashboard';
import TeacherDashboard from './pages/TeacherDashboard';
import AdminDashboard from './pages/AdminDashboard';

const { Content } = Layout;

// osu! 风格 Ant Design 主题配置 - 深色主题
const osuTheme = {
  algorithm: theme.darkAlgorithm,
  token: {
    colorPrimary: '#FF66AB',
    colorBgContainer: '#252538',
    colorBgElevated: '#2a2a40',
    colorBgLayout: '#1e1e2e',
    colorBgSpotlight: '#252538',
    colorText: '#ffffff',
    colorTextSecondary: '#b8b8d1',
    colorBorder: 'rgba(255, 255, 255, 0.1)',
    colorBorderSecondary: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Helvetica Neue", Helvetica, Arial, sans-serif',
  },
  components: {
    Button: {
      primaryShadow: '0 8px 24px rgba(255, 102, 171, 0.4)',
      defaultBg: '#252538',
      defaultBorderColor: 'rgba(255, 255, 255, 0.1)',
    },
    Input: {
      activeBorderColor: '#FF66AB',
      hoverBorderColor: '#FF66AB',
    },
    Card: {
      colorBgContainer: '#252538',
    },
    Modal: {
      contentBg: '#252538',
      headerBg: 'linear-gradient(135deg, #FF66AB 0%, #9B4DCA 100%)',
    },
    Menu: {
      darkItemBg: 'transparent',
      darkSubMenuItemBg: 'transparent',
      darkItemSelectedBg: 'rgba(255, 102, 171, 0.15)',
    },
  },
};

/**
 * AppContent 组件 - 使用 useAuth hook 的内部组件
 */
function AppContent() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="loading-container osu-glow">
        <div style={{ fontSize: '24px', fontWeight: 'bold', background: 'linear-gradient(135deg, #FF66AB 0%, #9B4DCA 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
          加载中...
        </div>
      </div>
    );
  }

  return (
    <ConfigProvider theme={osuTheme}>
      <Layout style={{ minHeight: '100vh' }}>
        <div className="osu-background" />
        <Content style={{ padding: '0', background: 'transparent' }}>
          <Routes>
            <Route
              path="/"
              element={<SchoolPortal />}
            />
            <Route
              path="/login"
              element={<Navigate to="/" replace />}
            />
            <Route
              path="/dashboard"
              element={user ? (
                user.type === 'student' ? (
                  <StudentDashboard />
                ) : user.type === 'teacher' ? (
                  <TeacherDashboard />
                ) : (
                  <AdminDashboard />
                )
              ) : (
                <Navigate to="/" replace />
              )}
            />
            <Route
              path="/chat"
              element={user ? <Chat /> : <Navigate to="/" replace />}
            />
            <Route
              path="*"
              element={<Navigate to="/" replace />}
            />
          </Routes>
        </Content>
      </Layout>
    </ConfigProvider>
  );
}

/**
 * App 组件 - 使用 AuthProvider 包裹整个应用
 */
function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
