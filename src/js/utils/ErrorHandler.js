/*
 * 统一错误处理系统
 * 提供友好的错误提示和错误日志记录
 */

class ErrorHandler {
    constructor() {
        this.errorLog = [];
        this.maxLogSize = 100;
        this.notificationContainer = null;
        this.initNotificationContainer();
    }

    // 初始化通知容器
    initNotificationContainer() {
        if (!document.getElementById('error-notification-container')) {
            const container = document.createElement('div');
            container.id = 'error-notification-container';
            container.style.cssText = `
                position: fixed;
                top: 20px;
                right: 20px;
                z-index: 10000;
                pointer-events: none;
            `;
            document.body.appendChild(container);
            this.notificationContainer = container;
        }
    }

    // 主要错误处理方法
    static async handleError(error, context = '', options = {}) {
        const instance = window.errorHandler || new ErrorHandler();
        return await instance.processError(error, context, options);
    }

    // 处理错误的核心方法
    async processError(error, context = '', options = {}) {
        const errorInfo = {
            message: error.message || '未知错误',
            stack: error.stack,
            context,
            timestamp: new Date().toISOString(),
            userAgent: navigator.userAgent,
            url: window.location.href
        };

        // 记录错误日志
        this.logError(errorInfo);

        // 获取用户友好的错误信息
        const userMessage = this.getUserFriendlyMessage(error, context);

        // 显示用户通知
        if (!options.silent) {
            await this.showUserNotification(userMessage, 'error', options);
        }

        // 可选：发送错误报告
        if (options.report !== false) {
            this.reportError(errorInfo);
        }

        return errorInfo;
    }

    // 记录错误日志
    logError(errorInfo) {
        console.error(`[${errorInfo.context}] 错误:`, errorInfo);

        this.errorLog.push(errorInfo);

        // 限制日志大小
        if (this.errorLog.length > this.maxLogSize) {
            this.errorLog.shift();
        }

        // 保存到localStorage（可选）
        try {
            const recentErrors = this.errorLog.slice(-10);
            localStorage.setItem('app_error_log', JSON.stringify(recentErrors));
        } catch (e) {
            console.warn('无法保存错误日志到localStorage:', e);
        }
    }

    // 获取用户友好的错误信息
    getUserFriendlyMessage(error, context) {
        const errorMap = {
            // 网络相关错误
            network: '网络连接失败，请检查网络设置后重试',
            fetch: '网络请求失败，请检查网络连接',
            timeout: '请求超时，请稍后重试',

            // 文件操作错误
            file: '文件操作失败，请检查文件权限或重新选择文件',
            file_read: '文件读取失败，请确认文件格式正确',
            file_write: '文件保存失败，请检查磁盘空间和权限',

            // 主题相关错误
            theme: '主题加载失败，已自动切换到默认主题',
            theme_load: '主题文件损坏，请重新选择主题',
            theme_save: '主题保存失败，请重试',

            // 复制相关错误
            copy: '复制失败，请手动选择并复制内容',
            clipboard: '剪贴板访问失败，请检查浏览器权限设置',

            // AI相关错误
            ai: 'AI服务暂时不可用，请稍后重试',
            ai_api: 'AI API调用失败，请检查API密钥设置',
            ai_quota: 'AI服务配额不足，请检查账户余额',

            // 数据库错误
            database: '数据保存失败，请重试',
            db_connection: '数据库连接失败，请重启应用',

            // 编辑器错误
            editor: '编辑器加载失败，请刷新页面',
            preview: '预览更新失败，请检查内容格式',

            // 通用错误
            unknown: '操作失败，请重试或联系技术支持'
        };

        // 根据错误信息匹配具体类型
        const errorMessage = error.message?.toLowerCase() || '';

        if (errorMessage.includes('network') || errorMessage.includes('fetch')) {
            return errorMap.network;
        }
        if (errorMessage.includes('permission') || errorMessage.includes('access')) {
            return errorMap.file;
        }
        if (errorMessage.includes('quota') || errorMessage.includes('limit')) {
            return errorMap.ai_quota;
        }

        return errorMap[context] || errorMap.unknown;
    }

    // 显示用户通知
    async showUserNotification(message, type = 'error', options = {}) {
        const notification = this.createNotificationElement(message, type, options);

        if (this.notificationContainer) {
            this.notificationContainer.appendChild(notification);

            // 自动移除通知
            const duration = options.duration || (type === 'error' ? 5000 : 3000);
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.remove();
                }
            }, duration);
        } else {
            // 降级使用 console
            console.warn('通知系统不可用:', message);
        }

        // 如果有Tauri的message函数，由于我们要避免系统弹窗，这里不再调用原生 message
        // 除非明确需要阻塞性弹窗，否则使用 showDialog
        if (options.useSystemDialog) {
            try {
                await showDialog({ title: options.title || '系统提示', content: message, type: type });
            } catch (e) {
                console.warn('对话框显示失败:', e);
            }
        }
    }

    // 创建通知元素
    createNotificationElement(message, type, _options) {
        const notification = document.createElement('div');

        const typeStyles = {
            error: 'background: #fee; border-left: 4px solid #f56565; color: #742a2a;',
            warning: 'background: #fffbeb; border-left: 4px solid #f6ad55; color: #744210;',
            success: 'background: #f0fff4; border-left: 4px solid #48bb78; color: #22543d;',
            info: 'background: #ebf8ff; border-left: 4px solid #4299e1; color: #2a4365;'
        };

        notification.style.cssText = `
            ${typeStyles[type] || typeStyles.error}
            padding: 12px 16px;
            margin-bottom: 8px;
            border-radius: 4px;
            box-shadow: 0 2px 8px rgba(0,0,0,0.1);
            font-size: 14px;
            line-height: 1.4;
            max-width: 400px;
            pointer-events: auto;
            animation: slideInRight 0.3s ease-out;
            position: relative;
        `;

        // 添加关闭按钮
        const closeBtn = document.createElement('button');
        closeBtn.innerHTML = '×';
        closeBtn.style.cssText = `
            position: absolute;
            top: 8px;
            right: 8px;
            background: none;
            border: none;
            font-size: 18px;
            cursor: pointer;
            color: inherit;
            opacity: 0.7;
        `;
        closeBtn.onclick = () => notification.remove();

        notification.innerHTML = message;
        notification.appendChild(closeBtn);

        // 添加动画样式
        if (!document.getElementById('notification-styles')) {
            const style = document.createElement('style');
            style.id = 'notification-styles';
            style.textContent = `
                @keyframes slideInRight {
                    from { transform: translateX(100%); opacity: 0; }
                    to { transform: translateX(0); opacity: 1; }
                }
            `;
            document.head.appendChild(style);
        }

        return notification;
    }

    // 发送错误报告（可选）
    reportError(errorInfo) {
        // 这里可以实现错误报告功能
        // 例如发送到错误监控服务
        console.log('错误报告:', errorInfo);
    }

    // 获取错误日志
    getErrorLog() {
        return [...this.errorLog];
    }

    // 清理错误日志
    clearErrorLog() {
        this.errorLog = [];
        localStorage.removeItem('app_error_log');
    }

    // 静态方法：显示成功消息
    static success(message, options = {}) {
        const instance = window.errorHandler || new ErrorHandler();
        return instance.showUserNotification(message, 'success', options);
    }

    // 静态方法：显示警告消息
    static warning(message, options = {}) {
        const instance = window.errorHandler || new ErrorHandler();
        return instance.showUserNotification(message, 'warning', options);
    }

    // 静态方法：显示信息消息
    static info(message, options = {}) {
        const instance = window.errorHandler || new ErrorHandler();
        return instance.showUserNotification(message, 'info', options);
    }

    // 包装异步函数，自动处理错误
    static wrapAsync(fn, context = '') {
        return async (...args) => {
            try {
                return await fn(...args);
            } catch (error) {
                await ErrorHandler.handleError(error, context);
                throw error; // 重新抛出错误，让调用者决定如何处理
            }
        };
    }

    // 包装同步函数，自动处理错误
    static wrapSync(fn, context = '') {
        return (...args) => {
            try {
                return fn(...args);
            } catch (error) {
                ErrorHandler.handleError(error, context);
                throw error;
            }
        };
    }
}

// 创建全局实例
window.errorHandler = new ErrorHandler();

// 全局错误捕获
window.addEventListener('error', (event) => {
    ErrorHandler.handleError(event.error || new Error(event.message), 'global_error');
});

window.addEventListener('unhandledrejection', (event) => {
    ErrorHandler.handleError(event.reason, 'unhandled_promise');
});

// 导出类供模块使用
if (typeof module !== 'undefined' && module.exports) {
    module.exports = ErrorHandler;
}
