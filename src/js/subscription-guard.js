/*
 * 微信关注验证守卫
 * 用于 Tauri 应用端的订阅验证功能
 * 
 * Copyright 2024 Lei Cao
 */

/* global tauriFetch */

/**
 * 订阅验证守卫类
 * 负责管理用户的激活状态和定期验证
 */
class SubscriptionGuard {
    constructor(options = {}) {
        // 配置
        // Production API URL
        this.apiBase = options.apiBase || 'https://dzfc.ylglxt.cn';
        this.verifyIntervalDays = options.verifyIntervalDays || 7;
        this.storageKey = 'wechat_activation';
        this.deviceIdKey = 'device_id';

        // 状态
        this.isVerifying = false;
        this.pollTimer = null;
    }

    // ==================== 主要接口 ====================

    /**
     * 应用启动时检查激活状态
     * @returns {Promise<{ok?: boolean, needActivation?: boolean, needResubscribe?: boolean, error?: string}>}
     */
    async checkOnStartup() {
        try {
            const activation = this.getLocalActivation();

            // 未激活
            if (!activation || !activation.openid) {
                return { needActivation: true };
            }

            // 检查是否需要定期验证
            const daysSinceVerify = this.daysSince(activation.lastVerified);

            if (daysSinceVerify >= this.verifyIntervalDays) {
                console.log(`📋 距上次验证已过 ${Math.floor(daysSinceVerify)} 天，开始验证...`);

                try {
                    const result = await this.verifySubscription(activation.openid);

                    if (!result.subscribed) {
                        console.log('❌ 用户已取消关注');
                        return { needResubscribe: true };
                    }

                    // 更新验证时间
                    this.updateLastVerified();
                    console.log('✅ 关注状态验证通过');
                } catch (error) {
                    // 网络错误时，如果距上次验证不超过30天，允许离线使用
                    if (daysSinceVerify < 30) {
                        console.log('⚠️ 验证失败但在宽限期内，允许使用');
                    } else {
                        return { error: '验证失败，请检查网络连接' };
                    }
                }
            }

            return { ok: true, nickname: activation.nickname };
        } catch (error) {
            console.error('检查激活状态失败:', error);
            return { error: error.message };
        }
    }

    /**
     * 获取激活二维码
     * @returns {Promise<{scene_str: string, url: string, expire_seconds: number}>}
     */
    async getQRCode() {
        const deviceId = await this.getDeviceId();
        const data = await this.fetchJson(`${this.apiBase}/api/auth/qrcode?device_id=${deviceId}`);
        return data;
    }

    /**
     * 轮询检查激活状态
     * @param {string} sceneStr - 二维码场景值
     * @param {Function} onSuccess - 激活成功回调
     * @param {Function} onExpired - 二维码过期回调
     * @param {number} maxSeconds - 最大等待时间（秒）
     */
    async pollActivation(sceneStr, onSuccess, onExpired, maxSeconds = 300) {
        const startTime = Date.now();
        const maxMs = maxSeconds * 1000;

        const check = async () => {
            // 检查是否超时
            if (Date.now() - startTime > maxMs) {
                this.stopPolling();
                if (onExpired) onExpired();
                return;
            }

            try {
                const data = await this.fetchJson(`${this.apiBase}/api/auth/check?scene=${sceneStr}`);

                if (data.expired) {
                    this.stopPolling();
                    if (onExpired) onExpired();
                    return;
                }

                if (data.activated) {
                    this.stopPolling();

                    // 保存激活信息
                    this.saveActivation({
                        openid: data.openid,
                        deviceId: data.device_id
                    });

                    if (onSuccess) onSuccess(data);
                    return;
                }
            } catch (error) {
                console.error('检查激活状态失败:', error);
            }
        };

        // 立即检查一次
        await check();

        // 每2秒轮询
        this.pollTimer = setInterval(check, 2000);
    }

    /**
     * 停止轮询
     */
    stopPolling() {
        if (this.pollTimer) {
            clearInterval(this.pollTimer);
            this.pollTimer = null;
        }
    }

    /**
     * 验证关注状态
     * @param {string} openid - 用户 OpenID
     * @returns {Promise<{subscribed: boolean, nickname?: string}>}
     */
    async verifySubscription(openid) {
        if (this.isVerifying) {
            throw new Error('正在验证中，请稍候');
        }

        this.isVerifying = true;

        try {
            const deviceId = await this.getDeviceId();

            const data = await this.fetchJson(`${this.apiBase}/api/auth/verify`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ openid, device_id: deviceId })
            });

            // 如果返回了用户信息，更新本地存储
            if (data.nickname) {
                const activation = this.getLocalActivation();
                if (activation) {
                    activation.nickname = data.nickname;
                    activation.headimgurl = data.headimgurl;
                    this.setLocalActivation(activation);
                }
            }

            return data;
        } finally {
            this.isVerifying = false;
        }
    }

    /**
     * Robust JSON Fetcher
     */
    async fetchJson(url, options = {}) {
        const response = await this.fetch(url, options);
        let text = await response.text();

        // Clean up text
        text = text.trim();

        let data;
        try {
            data = JSON.parse(text);
        } catch (e) {
            console.warn('JSON Parse Warning:', e.message, 'Trying to recover...');

            // Try duplicate JSON recovery
            const splitIdx = text.indexOf('}{');
            if (splitIdx !== -1) {
                text = text.substring(0, splitIdx + 1);
            } else {
                const lastBrace = text.lastIndexOf('}');
                if (lastBrace !== -1 && lastBrace < text.length - 1) {
                    text = text.substring(0, lastBrace + 1);
                }
            }

            try {
                data = JSON.parse(text);
                console.log('Recovered JSON successfully');
            } catch (e2) {
                console.error('Fatal JSON Parse Error. Raw:', text);
                throw new Error('Server response format error: ' + e2.message);
            }
        }

        if (!response.ok) {
            throw new Error(data.error || 'Request failed');
        }

        return data;
    }

    /**
     * 清除激活状态（用于测试或注销）
     */
    clearActivation() {
        localStorage.removeItem(this.storageKey);
        console.log('🗑️ 已清除激活状态');
    }

    // ==================== 本地存储 ====================

    getLocalActivation() {
        const data = localStorage.getItem(this.storageKey);
        return data ? JSON.parse(data) : null;
    }

    setLocalActivation(data) {
        localStorage.setItem(this.storageKey, JSON.stringify(data));
    }

    saveActivation(data) {
        const now = new Date().toISOString();
        this.setLocalActivation({
            openid: data.openid,
            nickname: data.nickname || '',
            headimgurl: data.headimgurl || '',
            deviceId: data.deviceId,
            activatedAt: now,
            lastVerified: now
        });
        console.log('✅ 激活信息已保存');
    }

    updateLastVerified() {
        const data = this.getLocalActivation();
        if (data) {
            data.lastVerified = new Date().toISOString();
            this.setLocalActivation(data);
        }
    }

    // ==================== 工具方法 ====================

    daysSince(dateStr) {
        if (!dateStr) return Infinity;
        return (Date.now() - new Date(dateStr).getTime()) / (1000 * 60 * 60 * 24);
    }

    async getDeviceId() {
        let deviceId = localStorage.getItem(this.deviceIdKey);
        if (!deviceId) {
            // 生成唯一设备 ID
            deviceId = 'dev_' + crypto.randomUUID();
            localStorage.setItem(this.deviceIdKey, deviceId);
        }
        return deviceId;
    }

    /**
     * 封装 fetch，支持 Tauri 和浏览器环境
     */
    async fetch(url, options = {}) {
        if (typeof tauriFetch !== 'undefined') {
            return tauriFetch(url, options);
        }
        return fetch(url, options);
    }
}

// 创建全局实例
window.subscriptionGuard = new SubscriptionGuard();

// 导出类供模块化使用
if (typeof module !== 'undefined' && module.exports) {
    module.exports = SubscriptionGuard;
}
