/*
 * 性能优化工具类
 * 提供缓存、防抖、DOM优化等性能提升功能
 */

class PerformanceOptimizer {
    constructor() {
        this.cache = new Map();
        this.domCache = new Map();
        this.debounceTimers = new Map();
        this.themeCache = new Map();
        this.resourceCache = new Map();

        // 初始化性能监控
        this.initPerformanceMonitoring();
    }

    // 缓存DOM元素，避免重复查询
    getElement(id) {
        if (!this.domCache.has(id)) {
            const element = document.getElementById(id);
            if (element) {
                this.domCache.set(id, element);
            }
        }
        return this.domCache.get(id);
    }

    // 清理DOM缓存（当DOM结构变化时调用）
    clearDOMCache() {
        this.domCache.clear();
    }

    // 防抖处理，避免频繁调用
    debounce(key, fn, delay = 300) {
        if (this.debounceTimers.has(key)) {
            clearTimeout(this.debounceTimers.get(key));
        }

        const timer = setTimeout(() => {
            try {
                fn();
            } catch (error) {
                console.error(`防抖函数执行失败 [${key}]:`, error);
            } finally {
                this.debounceTimers.delete(key);
            }
        }, delay);

        this.debounceTimers.set(key, timer);
    }

    // 节流处理
    throttle(key, fn, delay = 100) {
        if (this.cache.has(`throttle_${key}`)) {
            return;
        }

        this.cache.set(`throttle_${key}`, true);

        try {
            fn();
        } catch (error) {
            console.error(`节流函数执行失败 [${key}]:`, error);
        }

        setTimeout(() => {
            this.cache.delete(`throttle_${key}`);
        }, delay);
    }

    // 缓存主题内容
    async getCachedTheme(themeId) {
        const cacheKey = `theme_${themeId}`;

        if (!this.themeCache.has(cacheKey)) {
            try {
                let content;

                if (themeId.startsWith('customTheme')) {
                    // 自定义主题从数据库获取
                    const id = themeId.replace('customTheme', '');
                    content = await this.getCustomThemeById(id);
                } else {
                    // 内置主题从文件获取
                    const response = await fetch(`assets/themes/${themeId}.css`);
                    if (!response.ok) {
                        throw new Error(`主题文件加载失败: ${response.status}`);
                    }
                    content = await response.text();
                }

                if (content) {
                    this.themeCache.set(cacheKey, content);
                    console.log(`✅ 主题缓存成功: ${themeId}`);
                }
            } catch (error) {
                console.error(`❌ 主题缓存失败 [${themeId}]:`, error);
                // 返回默认主题
                return this.getCachedTheme('gzh_default');
            }
        }

        return this.themeCache.get(cacheKey);
    }

    // 获取自定义主题（需要与现有的数据库查询函数集成）
    async getCustomThemeById(id) {
        try {
            // 这里需要调用现有的数据库查询函数
            if (typeof querySql === 'function') {
                const customTheme = await querySql('SELECT * FROM CustomTheme WHERE id = $1;', [id]);
                if (customTheme && customTheme.length > 0) {
                    return customTheme[0].content;
                }
            }
        } catch (error) {
            console.error(`获取自定义主题失败 [${id}]:`, error);
        }
        return null;
    }

    // 缓存高亮CSS
    async getCachedHighlightCSS(theme) {
        const cacheKey = `highlight_${theme}`;

        if (!this.resourceCache.has(cacheKey)) {
            try {
                const response = await fetch(`lib/highlight/styles/${theme}.min.css`);
                if (response.ok) {
                    const content = await response.text();
                    this.resourceCache.set(cacheKey, content);
                    console.log(`✅ 高亮CSS缓存成功: ${theme}`);
                } else {
                    console.warn(`⚠️ 高亮CSS加载失败: ${theme}`);
                    return '';
                }
            } catch (error) {
                console.error(`❌ 高亮CSS缓存失败 [${theme}]:`, error);
                return '';
            }
        }

        return this.resourceCache.get(cacheKey);
    }

    // 预加载资源
    async preloadResources() {
        const commonThemes = ['gzh_default', 'orangeheart', 'rainbow'];
        const commonHighlights = ['github', 'atom-one-dark', 'monokai'];

        console.log('🚀 开始预加载常用资源...');

        // 预加载常用主题
        const themePromises = commonThemes.map((theme) =>
            this.getCachedTheme(theme).catch((error) => console.warn(`预加载主题失败 [${theme}]:`, error))
        );

        // 预加载常用高亮样式
        const highlightPromises = commonHighlights.map((highlight) =>
            this.getCachedHighlightCSS(highlight).catch((error) => console.warn(`预加载高亮样式失败 [${highlight}]:`, error))
        );

        await Promise.allSettled([...themePromises, ...highlightPromises]);
        console.log('✅ 资源预加载完成');
    }

    // 清理缓存
    clearCache(type = 'all') {
        switch (type) {
            case 'theme':
                this.themeCache.clear();
                break;
            case 'resource':
                this.resourceCache.clear();
                break;
            case 'dom':
                this.domCache.clear();
                break;
            case 'all':
                this.cache.clear();
                this.themeCache.clear();
                this.resourceCache.clear();
                this.domCache.clear();
                break;
            default:
                break;
        }
        console.log(`🧹 缓存已清理: ${type}`);
    }

    // 获取缓存统计信息
    getCacheStats() {
        return {
            totalCache: this.cache.size,
            themeCache: this.themeCache.size,
            resourceCache: this.resourceCache.size,
            domCache: this.domCache.size,
            activeDebounceTimers: this.debounceTimers.size
        };
    }

    // 性能监控
    initPerformanceMonitoring() {
        // 监控内存使用
        if (performance.memory) {
            setInterval(() => {
                const memory = performance.memory;
                if (memory.usedJSHeapSize > memory.jsHeapSizeLimit * 0.9) {
                    console.warn('⚠️ 内存使用率过高，建议清理缓存');
                }
            }, 30000); // 每30秒检查一次
        }
    }

    // 批量DOM操作优化
    batchDOMUpdates(updates) {
        // 使用DocumentFragment减少重排重绘
        const fragment = document.createDocumentFragment();

        updates.forEach((update) => {
            try {
                update(fragment);
            } catch (error) {
                console.error('批量DOM更新失败:', error);
            }
        });

        return fragment;
    }

    // 图片懒加载
    setupImageLazyLoading() {
        if ('IntersectionObserver' in window) {
            const imageObserver = new IntersectionObserver((entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        const img = entry.target;
                        if (img.dataset.src) {
                            img.src = img.dataset.src;
                            img.removeAttribute('data-src');
                            imageObserver.unobserve(img);
                        }
                    }
                });
            });

            // 观察所有带有data-src属性的图片
            document.querySelectorAll('img[data-src]').forEach((img) => {
                imageObserver.observe(img);
            });
        }
    }
}

// 创建全局实例
window.performanceOptimizer = new PerformanceOptimizer();

// 导出类供模块使用
if (typeof module !== 'undefined' && module.exports) {
    module.exports = PerformanceOptimizer;
}
