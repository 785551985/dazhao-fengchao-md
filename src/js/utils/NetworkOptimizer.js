/*
 * 网络优化器
 * 优化网络请求，提供请求缓存、重试机制、并发控制等功能
 */

class NetworkOptimizer {
    constructor() {
        this.requestCache = new Map();
        this.pendingRequests = new Map();
        this.retryConfig = {
            maxRetries: 3,
            retryDelay: 1000,
            backoffMultiplier: 2
        };
        this.concurrencyLimit = 6; // 并发请求限制
        this.activeRequests = 0;
        this.requestQueue = [];
        this.networkStatus = 'online';
        this.init();
    }

    // 初始化网络优化器
    init() {
        this.setupNetworkStatusMonitoring();
        this.setupRequestInterception();
        console.log('🌐 网络优化器已启动');
    }

    // 监控网络状态
    setupNetworkStatusMonitoring() {
        const updateNetworkStatus = () => {
            this.networkStatus = navigator.onLine ? 'online' : 'offline';
            console.log(`📶 网络状态: ${this.networkStatus}`);

            if (this.networkStatus === 'online') {
                this.processQueuedRequests();
            }
        };

        window.addEventListener('online', updateNetworkStatus);
        window.addEventListener('offline', updateNetworkStatus);

        // 初始状态
        updateNetworkStatus();
    }

    // 设置请求拦截
    setupRequestInterception() {
        // 可以在这里添加全局请求拦截逻辑
        // 例如添加通用的错误处理、认证等
    }

    // 优化的fetch方法
    async optimizedFetch(url, options = {}) {
        const cacheKey = this.getCacheKey(url, options);

        // 检查缓存
        if (this.shouldUseCache(options) && this.requestCache.has(cacheKey)) {
            const cached = this.requestCache.get(cacheKey);
            if (!this.isCacheExpired(cached)) {
                console.log(`📦 使用缓存响应: ${url}`);
                return cached.response.clone();
            }
        }

        // 检查是否有相同的请求正在进行
        if (this.pendingRequests.has(cacheKey)) {
            console.log(`⏳ 等待进行中的请求: ${url}`);
            return this.pendingRequests.get(cacheKey);
        }

        // 网络离线时的处理
        if (this.networkStatus === 'offline') {
            return this.handleOfflineRequest(url, options);
        }

        // 并发控制
        if (this.activeRequests >= this.concurrencyLimit) {
            return this.queueRequest(url, options);
        }

        // 执行请求
        const requestPromise = this.executeRequest(url, options);
        this.pendingRequests.set(cacheKey, requestPromise);

        try {
            const response = await requestPromise;

            // 缓存成功的响应
            if (response.ok && this.shouldCache(url, options)) {
                this.cacheResponse(cacheKey, response.clone());
            }

            return response;
        } finally {
            this.pendingRequests.delete(cacheKey);
        }
    }

    // 执行请求
    async executeRequest(url, options) {
        this.activeRequests++;

        try {
            return await this.fetchWithRetry(url, options);
        } finally {
            this.activeRequests--;
            this.processQueuedRequests();
        }
    }

    // 带重试的fetch
    async fetchWithRetry(url, options, retryCount = 0) {
        try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), options.timeout || 10000);

            const response = await fetch(url, {
                ...options,
                signal: controller.signal
            });

            clearTimeout(timeoutId);

            if (!response.ok && this.shouldRetry(response.status) && retryCount < this.retryConfig.maxRetries) {
                const delay = this.retryConfig.retryDelay * Math.pow(this.retryConfig.backoffMultiplier, retryCount);
                console.log(`🔄 请求失败，${delay}ms后重试 (${retryCount + 1}/${this.retryConfig.maxRetries}): ${url}`);

                await this.delay(delay);
                return this.fetchWithRetry(url, options, retryCount + 1);
            }

            return response;
        } catch (error) {
            if (error.name === 'AbortError') {
                throw new Error(`请求超时: ${url}`);
            }

            if (retryCount < this.retryConfig.maxRetries) {
                const delay = this.retryConfig.retryDelay * Math.pow(this.retryConfig.backoffMultiplier, retryCount);
                console.log(
                    `🔄 请求错误，${delay}ms后重试 (${retryCount + 1}/${this.retryConfig.maxRetries}): ${error.message}`
                );

                await this.delay(delay);
                return this.fetchWithRetry(url, options, retryCount + 1);
            }

            throw error;
        }
    }

    // 队列请求
    queueRequest(url, options) {
        return new Promise((resolve, reject) => {
            this.requestQueue.push({
                url,
                options,
                resolve,
                reject
            });
            console.log(`📋 请求已加入队列: ${url} (队列长度: ${this.requestQueue.length})`);
        });
    }

    // 处理队列中的请求
    processQueuedRequests() {
        while (this.requestQueue.length > 0 && this.activeRequests < this.concurrencyLimit) {
            const { url, options, resolve, reject } = this.requestQueue.shift();

            this.optimizedFetch(url, options).then(resolve).catch(reject);
        }
    }

    // 处理离线请求
    handleOfflineRequest(url, options) {
        // 检查缓存
        const cacheKey = this.getCacheKey(url, options);
        if (this.requestCache.has(cacheKey)) {
            const cached = this.requestCache.get(cacheKey);
            console.log(`📱 离线模式，使用缓存: ${url}`);
            return cached.response.clone();
        }

        throw new Error('网络离线且无缓存数据');
    }

    // 缓存响应
    cacheResponse(cacheKey, response) {
        this.requestCache.set(cacheKey, {
            response: response,
            timestamp: Date.now(),
            ttl: 300000 // 5分钟TTL
        });

        // 限制缓存大小
        if (this.requestCache.size > 100) {
            const oldestKey = this.requestCache.keys().next().value;
            this.requestCache.delete(oldestKey);
        }
    }

    // 生成缓存键
    getCacheKey(url, options) {
        const method = options.method || 'GET';
        const body = options.body ? JSON.stringify(options.body) : '';
        return `${method}:${url}:${body}`;
    }

    // 判断是否应该使用缓存
    shouldUseCache(options) {
        return (options.method || 'GET') === 'GET' && !options.cache === 'no-cache';
    }

    // 判断是否应该缓存
    shouldCache(url, options) {
        return (options.method || 'GET') === 'GET' && !url.includes('api.unsplash.com');
    }

    // 判断缓存是否过期
    isCacheExpired(cached) {
        return Date.now() - cached.timestamp > cached.ttl;
    }

    // 判断是否应该重试
    shouldRetry(status) {
        return status >= 500 || status === 429 || status === 408;
    }

    // 延迟函数
    delay(ms) {
        return new Promise((resolve) => setTimeout(resolve, ms));
    }

    // 预加载资源
    async preloadResources(urls) {
        console.log(`🚀 开始预加载 ${urls.length} 个资源...`);

        const promises = urls.map((url) =>
            this.optimizedFetch(url, { priority: 'low' }).catch((error) => console.warn(`预加载失败: ${url}`, error))
        );

        await Promise.allSettled(promises);
        console.log('✅ 资源预加载完成');
    }

    // 批量请求
    async batchRequests(requests, batchSize = 3) {
        /* eslint-disable no-await-in-loop */
        const results = [];

        for (let i = 0; i < requests.length; i += batchSize) {
            const batch = requests.slice(i, i + batchSize);
            const batchPromises = batch.map((req) => this.optimizedFetch(req.url, req.options));

            const batchResults = await Promise.allSettled(batchPromises);
            results.push(...batchResults);

            // 批次间的小延迟
            if (i + batchSize < requests.length) {
                await this.delay(100);
            }
        }

        return results;
    }

    // 清理缓存
    clearCache() {
        const size = this.requestCache.size;
        this.requestCache.clear();
        console.log(`🗑️ 清理了 ${size} 个网络请求缓存`);
    }

    // 清理过期缓存
    clearExpiredCache() {
        let cleanedCount = 0;

        this.requestCache.forEach((cached, key) => {
            if (this.isCacheExpired(cached)) {
                this.requestCache.delete(key);
                cleanedCount++;
            }
        });

        if (cleanedCount > 0) {
            console.log(`🗑️ 清理了 ${cleanedCount} 个过期缓存`);
        }
    }

    // 获取网络状态
    getNetworkStatus() {
        return {
            status: this.networkStatus,
            activeRequests: this.activeRequests,
            queuedRequests: this.requestQueue.length,
            cacheSize: this.requestCache.size,
            concurrencyLimit: this.concurrencyLimit
        };
    }

    // 设置并发限制
    setConcurrencyLimit(limit) {
        this.concurrencyLimit = limit;
        console.log(`🔧 并发限制设置为: ${limit}`);
    }
}

// 创建全局实例
window.networkOptimizer = new NetworkOptimizer();

// 导出类供模块使用
if (typeof module !== 'undefined' && module.exports) {
    module.exports = NetworkOptimizer;
}
