/**
 * 浮窗聊天组件 - 支持拖动
 * @author 内师智能体系统 (￣▽￣)ﾉ
 * @modified 蕾姆 - 使用 useAuth hook
 *
 * 根据user属性自动切换：
 * - user为null/undefined：访客模式
 * - user有值：完整功能模式
 */

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Button, Modal } from 'antd';
import {
  CloseOutlined,
  FullscreenOutlined,
  FullscreenExitOutlined,
  LoginOutlined
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import GuestChat from '../pages/GuestChat';
import Chat from '../pages/Chat';
import './FloatChat.css';

function FloatChat({ visible, onClose, isFullscreen, onFullscreenToggle, onLoginRequest, selectedHistory, onHistoryOpen }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [isDragging, setIsDragging] = useState(false);
  const isDraggingRef = useRef(false); // 使用ref来同步更新拖动状态
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const dragStartPos = useRef({ x: 0, y: 0 });
  const dragStartPosition = useRef({ x: 0, y: 0 });

  // 判断是否为访客模式
  const isGuestMode = !user;

  const handleLogin = () => {
    if (onClose) {
      onClose();
    }
    setTimeout(() => {
      if (onLoginRequest) {
        onLoginRequest();
      }
    }, 300);
  };

  const handleClose = () => {
    if (onClose) {
      onClose();
    }
  };

  const handleFullscreenToggle = () => {
    if (onFullscreenToggle) {
      onFullscreenToggle();
    }
  };

  // 重置位置
  const resetPosition = () => {
    setPosition({ x: 0, y: 0 });
  };

  // 当Modal打开或全屏状态改变时重置位置
  useEffect(() => {
    if (visible && !isFullscreen) {
      resetPosition();
    }
  }, [visible, isFullscreen]);

  // 直接操作DOM来更新位置
  useEffect(() => {
    // 获取 .ant-modal 元素（className直接应用在ant-modal上）
    const modalElement = document.querySelector('.float-chat-modal.ant-modal');
    if (!modalElement) return;

    if (isFullscreen) {
      // 全屏模式：清除 transform
      modalElement.style.setProperty('transform', '', 'important');
      modalElement.style.setProperty('transition', '', 'important');
    } else {
      // 非全屏模式：应用 transform
      const transformValue = `translate(${position.x}px, ${position.y}px)`;
      modalElement.style.setProperty('transform', transformValue, 'important');
      const transitionValue = isDragging ? 'none' : 'transform 0.2s ease-out';
      modalElement.style.setProperty('transition', transitionValue, 'important');
    }
  }, [position, isDragging, isFullscreen]);

  // 拖动中（使用 ref 而不是 state）
  const handleMouseMove = useCallback((e) => {
    // 使用 ref 来检查拖动状态，ref 是同步更新的
    if (!isDraggingRef.current) return;

    const deltaX = e.clientX - dragStartPos.current.x;
    const deltaY = e.clientY - dragStartPos.current.y;

    setPosition({
      x: dragStartPosition.current.x + deltaX,
      y: dragStartPosition.current.y + deltaY
    });
  }, []);

  // 拖动结束
  const handleMouseUp = useCallback(() => {
    isDraggingRef.current = false;
    setIsDragging(false);

    document.removeEventListener('mousemove', handleMouseMove);
    document.removeEventListener('mouseup', handleMouseUp);
  }, [handleMouseMove]);

  // 拖动开始
  const handleMouseDown = (e) => {
    // 只在非全屏模式下允许拖动
    if (isFullscreen) return;

    // 避免点击按钮时触发拖动
    if (e.target.closest('button') || e.target.closest('.ant-btn')) return;

    e.preventDefault();
    e.stopPropagation();

    // 同时更新 state 和 ref
    isDraggingRef.current = true;
    setIsDragging(true);

    dragStartPos.current = {
      x: e.clientX,
      y: e.clientY
    };
    dragStartPosition.current = {
      x: position.x,
      y: position.y
    };

    // 添加全局事件监听
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  };

  // 计算Modal样式
  const getModalStyle = () => {
    return {}; // 样式通过ref直接操作DOM
  };

  return (
    <Modal
      open={visible}
      onCancel={handleClose}
      footer={null}
      closable={false}
      width={isFullscreen ? '94vw' : 475}
      style={getModalStyle()}
      styles={{
        body: {
          height: isFullscreen ? '94vh' : 725,
          padding: 0,
          borderRadius: isFullscreen ? '4px' : 10,
          overflow: 'hidden'
        },
        mask: {
          backgroundColor: 'rgba(0, 0, 0, 0.5)'
        }
      }}
      className={`float-chat-modal ${isDragging ? 'dragging' : ''}`}
      centered={false}
      maskClosable={true}
      wrapClassName="float-chat-wrapper"
    >
      <div className="float-chat-container">
        {/* 可拖动头部 */}
        <div
          className="float-chat-header"
          onMouseDown={handleMouseDown}
        >
          <div className="header-left">
            <div className="chat-avatar">🎓</div>
            <div className="chat-title">
              <h3>小智百通</h3>
              <p>客户高校智能助手</p>
            </div>
          </div>
          <div className="header-right">
            <Button
              type="text"
              icon={<FullscreenOutlined />}
              onClick={handleFullscreenToggle}
              className="header-btn"
              title={isFullscreen ? "退出全屏" : "全屏"}
            />
            <Button
              type="text"
              icon={<CloseOutlined />}
              onClick={handleClose}
              className="header-btn close-btn"
              title="关闭"
            />
          </div>
        </div>

        {/* 聊天内容区 */}
        <div className="float-chat-content">
          {isGuestMode ? (
            <GuestChat
              onLoginRequest={handleLogin}
              isFullscreen={isFullscreen}
              onFullscreenToggle={onFullscreenToggle}
            />
          ) : (
            <Chat
              user={user}
              isFullscreen={isFullscreen}
              onFullscreenToggle={onFullscreenToggle}
              selectedHistory={selectedHistory}
              onHistoryOpen={onHistoryOpen}
            />
          )}
        </div>

        {/* 访客模式提示 */}
        {isGuestMode && (
          <div className="guest-mode-tip">
            <span className="tip-icon">💡</span>
            <span className="tip-text">
              访客模式仅支持基本问答，登录后可使用完整功能
            </span>
          </div>
        )}
      </div>
    </Modal>
  );
}

export default FloatChat;
