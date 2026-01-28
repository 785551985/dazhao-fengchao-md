/*
 * 加载状态管理器
 * 提供统一的加载状态显示和管理
 */

class LoadingManager {
    constructor() {
        this.activeLoaders = new Map();
        this.loadingContainer = null;
        this.initLoadingContainer();
    }

    // 初始化加载容器
    initLoadingContainer() {
        if (!document.getElementById('loading-container')) {
            const container = document.createElement('div');
            container.id = 'loading-container';
            container.style.cssText = `
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background: rgba(255, 255, 255, 0.9);
                display: none;
                justify-content: center;
                align-items: center;
                z-index: 9999;
                backdrop-filter: blur(2px);
            `;
            document.body.appendChild(container);
            this.loadingContainer = container;
        }
    }

    // 显示全屏加载
    show(message = '加载中...', options = {}) {
        return this.showLoading(message, options);
    }

    // 隐藏全屏加载
    hide(loaderId) {
        this.hideLoading(loaderId);
    }

    // 静态方法保持向后兼容
    static show(message = '加载中...', options = {}) {
        const instance = window.LoadingManager || new LoadingManager();
        return instance.showLoading(message, options);
    }

    static hide(loaderId = 'default') {
        const instance = window.LoadingManager || new LoadingManager();
        return instance.hideLoading(loaderId);
    }

    // 显示加载状态
    showLoading(message = '加载中...', options = {}) {
        const loaderId = options.id || 'default';
        const type = options.type || 'spinner'; // spinner, progress, skeleton

        // 如果已经有相同ID的加载器，先移除
        if (this.activeLoaders.has(loaderId)) {
            this.hideLoading(loaderId);
        }

        const loader = this.createLoader(message, type, options);
        this.activeLoaders.set(loaderId, loader);

        if (options.target) {
            // 局部加载
            const target = typeof options.target === 'string' ? document.getElementById(options.target) : options.target;
            if (target) {
                target.style.position = 'relative';
                target.appendChild(loader);
            }
        } else {
            // 全屏加载
            if (this.loadingContainer) {
                this.loadingContainer.appendChild(loader);
                this.loadingContainer.style.display = 'flex';
            }
        }

        return loaderId;
    }

    // 隐藏加载状态
    hideLoading(loaderId = 'default') {
        if (this.activeLoaders.has(loaderId)) {
            const loader = this.activeLoaders.get(loaderId);
            if (loader.parentNode) {
                loader.parentNode.removeChild(loader);
            }
            this.activeLoaders.delete(loaderId);
        }

        // 如果没有活跃的加载器，隐藏容器
        if (this.activeLoaders.size === 0 && this.loadingContainer) {
            this.loadingContainer.style.display = 'none';
        }
    }

    // 创建加载器元素
    createLoader(message, type, options) {
        const loader = document.createElement('div');
        loader.className = `loading-${type}`;

        switch (type) {
            case 'spinner':
                loader.innerHTML = this.createSpinnerHTML(message, options);
                break;
            case 'progress':
                loader.innerHTML = this.createProgressHTML(message, options);
                break;
            case 'skeleton':
                loader.innerHTML = this.createSkeletonHTML(options);
                break;
            default:
                loader.innerHTML = this.createSpinnerHTML(message, options);
        }

        // 添加样式
        this.addLoaderStyles();

        return loader;
    }

    // 创建旋转加载器HTML
    createSpinnerHTML(message, options) {
        const size = options.size || 'medium';
        const sizeMap = {
            small: '24px',
            medium: '40px',
            large: '60px'
        };

        return `
            <div class="spinner-container">
                <div class="spinner" style="width: ${sizeMap[size]}; height: ${sizeMap[size]};"></div>
                <div class="spinner-message">${message}</div>
            </div>
        `;
    }

    // 创建进度条HTML
    createProgressHTML(message, options) {
        const progress = options.progress || 0;

        return `
            <div class="progress-container">
                <div class="progress-message">${message}</div>
                <div class="progress-bar">
                    <div class="progress-fill" style="width: ${progress}%"></div>
                </div>
                <div class="progress-text">${progress}%</div>
            </div>
        `;
    }

    // 创建骨架屏HTML
    createSkeletonHTML(options) {
        const lines = options.lines || 3;
        let skeletonHTML = '<div class="skeleton-container">';

        for (let i = 0; i < lines; i++) {
            const width = i === lines - 1 ? '60%' : '100%';
            skeletonHTML += `<div class="skeleton-line" style="width: ${width}"></div>`;
        }

        skeletonHTML += '</div>';
        return skeletonHTML;
    }

    // 添加加载器样式
    addLoaderStyles() {
        if (!document.getElementById('loading-styles')) {
            const style = document.createElement('style');
            style.id = 'loading-styles';
            style.textContent = `
                .loading-spinner, .loading-progress, .loading-skeleton {
                    position: absolute;
                    top: 50%;
                    left: 50%;
                    transform: translate(-50%, -50%);
                    text-align: center;
                    z-index: 1000;
                }

                .spinner-container {
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    gap: 12px;
                }

                .spinner {
                    border: 3px solid #f3f3f3;
                    border-top: 3px solid #007bff;
                    border-radius: 50%;
                    animation: spin 1s linear infinite;
                }

                .spinner-message {
                    color: #666;
                    font-size: 14px;
                    font-weight: 500;
                }

                .progress-container {
                    min-width: 200px;
                    display: flex;
                    flex-direction: column;
                    gap: 8px;
                }

                .progress-message {
                    color: #666;
                    font-size: 14px;
                    font-weight: 500;
                }

                .progress-bar {
                    width: 100%;
                    height: 8px;
                    background: #f0f0f0;
                    border-radius: 4px;
                    overflow: hidden;
                }

                .progress-fill {
                    height: 100%;
                    background: linear-gradient(90deg, #007bff, #0056b3);
                    border-radius: 4px;
                    transition: width 0.3s ease;
                }

                .progress-text {
                    color: #666;
                    font-size: 12px;
                    text-align: center;
                }

                .skeleton-container {
                    display: flex;
                    flex-direction: column;
                    gap: 8px;
                    min-width: 200px;
                }

                .skeleton-line {
                    height: 16px;
                    background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
                    background-size: 200% 100%;
                    border-radius: 4px;
                    animation: skeleton-loading 1.5s infinite;
                }

                @keyframes spin {
                    0% { transform: rotate(0deg); }
                    100% { transform: rotate(360deg); }
                }

                @keyframes skeleton-loading {
                    0% { background-position: 200% 0; }
                    100% { background-position: -200% 0; }
                }

                /* 局部加载覆盖层 */
                .loading-overlay {
                    position: absolute;
                    top: 0;
                    left: 0;
                    width: 100%;
                    height: 100%;
                    background: rgba(255, 255, 255, 0.8);
                    display: flex;
                    justify-content: center;
                    align-items: center;
                    z-index: 999;
                }
            `;
            document.head.appendChild(style);
        }
    }

    // 更新进度
    updateProgress(loaderId, progress, message) {
        if (this.activeLoaders.has(loaderId)) {
            const loader = this.activeLoaders.get(loaderId);
            const progressFill = loader.querySelector('.progress-fill');
            const progressText = loader.querySelector('.progress-text');
            const progressMessage = loader.querySelector('.progress-message');

            if (progressFill) {
                progressFill.style.width = `${progress}%`;
            }
            if (progressText) {
                progressText.textContent = `${progress}%`;
            }
            if (progressMessage && message) {
                progressMessage.textContent = message;
            }
        }
    }

    // 显示局部加载
    static showInElement(element, message = '加载中...', options = {}) {
        const instance = window.loadingManager || new LoadingManager();
        const target = typeof element === 'string' ? document.getElementById(element) : element;

        if (target) {
            options.target = target;
            return instance.showLoading(message, options);
        }

        return null;
    }

    // 包装异步函数，自动显示加载状态
    static wrapAsync(fn, message = '处理中...', options = {}) {
        return async (...args) => {
            const loaderId = LoadingManager.show(message, options);
            try {
                const result = await fn(...args);
                return result;
            } finally {
                LoadingManager.hide(loaderId);
            }
        };
    }

    // 清理所有加载器
    clearAll() {
        this.activeLoaders.forEach((loader, id) => {
            this.hideLoading(id);
        });
    }

    // 获取活跃加载器数量
    getActiveCount() {
        return this.activeLoaders.size;
    }
}

// 创建全局实例
window.loadingManager = new LoadingManager();

// 创建全局实例
window.LoadingManager = new LoadingManager();

// 导出类供模块使用
if (typeof module !== 'undefined' && module.exports) {
    module.exports = LoadingManager;
}
