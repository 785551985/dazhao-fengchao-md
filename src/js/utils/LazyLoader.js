/*
 * 懒加载优化器
 * 提供模块懒加载、图片懒加载、代码分割等功能
 */

class LazyLoader {
    constructor() {
        this.loadedModules = new Set();
        this.imageObserver = null;
        this.moduleCache = new Map();
        this.loadingPromises = new Map();
        this.init();
    }

    // 初始化懒加载系统
    init() {
        this.setupImageLazyLoading();
        this.setupIntersectionObserver();
        console.log('🔄 懒加载系统已初始化');
    }

    // 设置图片懒加载
    setupImageLazyLoading() {
        if ('IntersectionObserver' in window) {
            this.imageObserver = new IntersectionObserver(
                (entries) => {
                    entries.forEach((entry) => {
                        if (entry.isIntersecting) {
                            this.loadImage(entry.target);
                        }
                    });
                },
                {
                    rootMargin: '50px 0px', // 提前50px开始加载
                    threshold: 0.1
                }
            );

            // 观察现有的懒加载图片
            this.observeImages();
        }
    }

    // 观察图片元素
    observeImages() {
        document.querySelectorAll('img[data-src]').forEach((img) => {
            this.imageObserver.observe(img);
        });
    }

    // 加载图片
    loadImage(img) {
        if (img.dataset.src && !img.src) {
            // 显示加载状态
            img.style.opacity = '0.5';
            img.style.transition = 'opacity 0.3s ease';

            const tempImg = new Image();
            tempImg.onload = () => {
                img.src = tempImg.src;
                img.style.opacity = '1';
                img.removeAttribute('data-src');
                this.imageObserver.unobserve(img);
            };
            tempImg.onerror = () => {
                img.style.opacity = '1';
                img.alt = '图片加载失败';
                this.imageObserver.unobserve(img);
            };
            tempImg.src = img.dataset.src;
        }
    }

    // 设置交叉观察器（用于其他懒加载需求）
    setupIntersectionObserver() {
        if ('IntersectionObserver' in window) {
            const lazyObserver = new IntersectionObserver((entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        const element = entry.target;
                        const lazyAction = element.dataset.lazyAction;

                        if (lazyAction) {
                            this.executeLazyAction(element, lazyAction);
                            lazyObserver.unobserve(element);
                        }
                    }
                });
            });

            // 观察带有懒加载动作的元素
            document.querySelectorAll('[data-lazy-action]').forEach((el) => {
                lazyObserver.observe(el);
            });
        }
    }

    // 执行懒加载动作
    executeLazyAction(element, action) {
        try {
            switch (action) {
                case 'load-codemirror':
                    this.loadCodeMirror();
                    break;
                case 'load-mathjax':
                    this.loadMathJax();
                    break;
                case 'load-chart':
                    this.loadChartLibrary();
                    break;
                default:
                    console.warn('未知的懒加载动作:', action);
            }
        } catch (error) {
            console.error('懒加载动作执行失败:', error);
        }
    }

    // 懒加载模块
    async loadModule(moduleName, moduleUrl) {
        // 避免重复加载
        if (this.loadedModules.has(moduleName)) {
            return this.moduleCache.get(moduleName);
        }

        // 如果正在加载，返回现有的Promise
        if (this.loadingPromises.has(moduleName)) {
            return this.loadingPromises.get(moduleName);
        }

        const loadPromise = this.doLoadModule(moduleName, moduleUrl);
        this.loadingPromises.set(moduleName, loadPromise);

        try {
            const module = await loadPromise;
            this.loadedModules.add(moduleName);
            this.moduleCache.set(moduleName, module);
            this.loadingPromises.delete(moduleName);
            return module;
        } catch (error) {
            this.loadingPromises.delete(moduleName);
            throw error;
        }
    }

    // 实际加载模块
    doLoadModule(moduleName, moduleUrl) {
        return new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = moduleUrl;
            script.async = true;

            script.onload = () => {
                console.log(`✅ 模块加载成功: ${moduleName}`);
                resolve(window[moduleName] || true);
            };

            script.onerror = () => {
                console.error(`❌ 模块加载失败: ${moduleName}`);
                reject(new Error(`Failed to load module: ${moduleName}`));
            };

            document.head.appendChild(script);
        });
    }

    // 懒加载CodeMirror
    async loadCodeMirror() {
        if (!this.loadedModules.has('codemirror')) {
            console.log('🔄 开始懒加载CodeMirror...');
            try {
                await this.loadModule('CodeMirror', 'lib/codemirror/lib/codemirror.js');
                // 加载CSS
                const link = document.createElement('link');
                link.rel = 'stylesheet';
                link.href = 'lib/codemirror/lib/codemirror.css';
                document.head.appendChild(link);
                console.log('✅ CodeMirror懒加载完成');
            } catch (error) {
                console.error('❌ CodeMirror懒加载失败:', error);
            }
        }
    }

    // 懒加载MathJax
    async loadMathJax() {
        if (!this.loadedModules.has('mathjax')) {
            console.log('🔄 开始懒加载MathJax...');
            try {
                await this.loadModule('MathJax', 'lib/mathjax/tex-svg-full.min.js');
                console.log('✅ MathJax懒加载完成');
            } catch (error) {
                console.error('❌ MathJax懒加载失败:', error);
            }
        }
    }

    // 懒加载图表库
    async loadChartLibrary() {
        if (!this.loadedModules.has('chart')) {
            console.log('🔄 开始懒加载图表库...');
            try {
                await this.loadModule('Chart', 'https://cdn.jsdelivr.net/npm/chart.js');
                console.log('✅ 图表库懒加载完成');
            } catch (error) {
                console.error('❌ 图表库懒加载失败:', error);
            }
        }
    }

    // 预加载关键模块
    async preloadCriticalModules() {
        const criticalModules = [
            { name: 'marked', url: 'lib/marked/marked.min.js' },
            { name: 'highlight', url: 'lib/highlight/highlight.min.js' }
        ];

        console.log('🚀 开始预加载关键模块...');

        const promises = criticalModules.map((module) =>
            this.loadModule(module.name, module.url).catch((error) => console.warn(`预加载模块失败 [${module.name}]:`, error))
        );

        await Promise.allSettled(promises);
        console.log('✅ 关键模块预加载完成');
    }

    // 动态添加图片到懒加载
    addImageToLazyLoad(img) {
        if (this.imageObserver && img.dataset.src) {
            this.imageObserver.observe(img);
        }
    }

    // 清理资源
    cleanup() {
        if (this.imageObserver) {
            this.imageObserver.disconnect();
        }
        this.loadedModules.clear();
        this.moduleCache.clear();
        this.loadingPromises.clear();
    }

    // 获取加载状态
    getLoadingStatus() {
        return {
            loadedModules: Array.from(this.loadedModules),
            loadingModules: Array.from(this.loadingPromises.keys()),
            cacheSize: this.moduleCache.size
        };
    }
}

// 创建全局实例
window.lazyLoader = new LazyLoader();

// 导出类供模块使用
if (typeof module !== 'undefined' && module.exports) {
    module.exports = LazyLoader;
}
