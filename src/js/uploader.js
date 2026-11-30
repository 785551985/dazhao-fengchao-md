/* eslint-disable no-unused-vars, require-await */
/*
 * Copyright 2024 Lei Cao
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

/* global CryptoJS, getOSSSettings, getCustomImageHosts, saveCustomImageHosts, tauriFetch */

class Uploader {
    constructor() {
        this.ossConfig = typeof getOSSSettings === 'function' ? getOSSSettings() : null;
        this.wechatConfig = this.getWeChatConfig();
    }

    getWeChatConfig() {
        if (typeof getCustomImageHosts === 'function') {
            const hosts = getCustomImageHosts();
            // Assuming first host is WeChat as per legacy logic
            if (hosts && hosts[0] && hosts[0].type === 'gzh') {
                return hosts[0];
            }
        }
        return null;
    }

    async uploadImage(file) {
        // 动态刷新当前选中主体的 OSS 与微信图床配置
        this.ossConfig = typeof getOSSSettings === 'function' ? getOSSSettings() : null;
        this.wechatConfig = this.getWeChatConfig();

        // Priority 1: Cloud Storage (OSS)
        if (this.ossConfig && this.ossConfig.isEnabled) {
            console.log('Using Aliyun OSS for upload...');
            return await this.uploadToAliyunOSS(file);
        }

        // Priority 2: WeChat Official Account
        if (this.wechatConfig && this.wechatConfig.isEnabled) {
            console.log('Using WeChat for upload...');
            return await this.uploadToWeChat(file);
        }

        // Fallback: Logic handled by caller (e.g., local base64 compression)
        throw new Error('没有启用的图床服务。\n\n请在"设置"中配置并开启 [阿里云 OSS] 或 [公众号图床]。');
    }

    // --- WeChat Upload Logic ---

    async uploadToWeChat(file) {
        if (!this.wechatConfig.appId || !this.wechatConfig.appSecret) {
            throw new Error('公众号图床配置不完整 (AppID/AppSecret 缺失)');
        }

        // Ensure token is valid
        const accessToken = await this.ensureAccessToken();

        // Prepare FormData-like upload (multipart/form-data) manually for tauriFetch specific handling
        // Note: Generic multipart/form-data creation in JS without FormData API support in tauriFetch requires manual boundary construction

        const url = `https://api.weixin.qq.com/cgi-bin/material/add_material?access_token=${accessToken}&type=image`;

        // 简单实现：使用 HTML5 FormData API，但 tauriFetch 可能需要特殊处理
        // 如果是浏览器环境 fetch 可以直接用 FormData
        // 如果是 Tauri 环境，建议使用 binary body，但微信接口需要 multipart

        // Use reliable Rust backend upload
        try {
            const arrayBuffer = await file.arrayBuffer();
            const uint8Array = new Uint8Array(arrayBuffer);

            // Convert Uint8Array to regular Array for Tauri v1 compatibility if needed,
            // but Tauri v2 supports Uint8Array directly/better.
            // However, tauri invoke arguments need to be serializable.
            // Best to pass as array number[] if raw bytes issue persists, but v2 handles bytes.

            // Note: invoke comes from window.__TAURI__.core
            const TAURI = window.__TAURI__ || (window.parent && window.parent.__TAURI__);
            if (!TAURI) throw new Error('Tauri environment not found');

            const responseText = await TAURI.core.invoke('upload_wechat_image', {
                url: url,
                fileBytes: uint8Array, // 直接透传 Uint8Array，Tauri v2 会自动处理，性能提升万倍
                filename: file.name
            });

            const data = JSON.parse(responseText);

            if (data.errcode && data.errcode !== 0) {
                throw new Error(`微信API错误: [${data.errcode}] ${data.errmsg}`);
            }

            if (data.url) {
                return {
                    url: data.url,
                    mediaId: data.media_id
                };
            } else {
                throw new Error('微信API返回了无效数据 (缺少 URL)');
            }
        } catch (error) {
            console.error('WeChat Upload Error:', error);
            showNotification(`上传失败: ${error.message}`, 'error');

            if (error.message.includes('40001') || error.message.includes('42001')) {
                this.wechatConfig.accessToken = '';
                this.wechatConfig.expireTime = 0;
                this.saveWeChatConfig();
            }
            throw error;
        }
    }

    async ensureAccessToken() {
        if (!this.wechatConfig.appId || !this.wechatConfig.appSecret) {
            throw new Error('未配置 AppID 或 AppSecret');
        }

        const now = Date.now();
        // Check if token exists and is valid (buffer time 5 minutes)
        if (this.wechatConfig.accessToken && this.wechatConfig.expireTime > now + 300000) {
            return this.wechatConfig.accessToken;
        }

        console.log('Refreshing WeChat Access Token...');

        // Use native Rust command for reliable token fetching
        const TAURI = window.__TAURI__ || (window.parent && window.parent.__TAURI__);
        if (!TAURI) throw new Error('Tauri environment not found');

        const responseText = await TAURI.core.invoke('fetch_wechat_token', {
            appId: this.wechatConfig.appId,
            appSecret: this.wechatConfig.appSecret
        });

        const data = JSON.parse(responseText);
        if (data.errcode) {
            throw new Error(`获取Token失败: [${data.errcode}] ${data.errmsg}`);
        }

        this.wechatConfig.accessToken = data.access_token;
        this.wechatConfig.expireTime = now + data.expires_in * 1000; // expires_in is seconds

        this.saveWeChatConfig();
        return this.wechatConfig.accessToken;
    }

    saveWeChatConfig() {
        if (typeof getCustomImageHosts === 'function' && typeof saveCustomImageHosts === 'function') {
            const hosts = getCustomImageHosts();
            if (hosts && hosts[0]) {
                hosts[0] = this.wechatConfig; // Update first item
                saveCustomImageHosts(hosts);
            }
        }
    }

    // --- Aliyun OSS Upload Logic ---

    async uploadToAliyunOSS(file) {
        if (
            !this.ossConfig.accessKeyId ||
            !this.ossConfig.accessKeySecret ||
            !this.ossConfig.bucket ||
            !this.ossConfig.region
        ) {
            throw new Error('阿里云 OSS 配置不完整，请检查设置');
        }

        const date = new Date().toUTCString();
        // Generate a random filename with date prefix
        const suffix = file.name.split('.').pop() || 'png';
        const filename = `uploads/${this.formatDate(new Date())}/${Date.now()}_${Math.random().toString(36).substr(2, 6)}.${suffix}`;

        const host = `https://${this.ossConfig.bucket}.${this.ossConfig.region}.aliyuncs.com`;
        const url = `${host}/${filename}`;

        // 构造 PUT 请求签名
        const canonicalizedResource = `/${this.ossConfig.bucket}/${filename}`;
        const contentType = file.type || 'application/octet-stream';

        // 使用 x-oss-date 替代 Date 头，防止浏览器/客户端自动修改 Date 导致签名失效
        const canonicalizedOSSHeaders = `x-oss-date:${date}\n`;
        const stringToSign = `PUT\n\n${contentType}\n${date}\n${canonicalizedOSSHeaders}${canonicalizedResource}`;

        const signature = this.computeSignature(this.ossConfig.accessKeySecret, stringToSign);
        const authorization = `OSS ${this.ossConfig.accessKeyId}:${signature}`;

        // 读取文件内容
        const arrayBuffer = await file.arrayBuffer();

        try {
            const response = await tauriFetch(url, {
                method: 'PUT',
                headers: {
                    'Content-Type': contentType,
                    Date: date,
                    'x-oss-date': date, // 关键修复
                    Authorization: authorization
                },
                body: new Uint8Array(arrayBuffer)
            });

            if (response.ok || response.status === 200) {
                // 如果配置了自定义域名
                if (this.ossConfig.customDomain) {
                    // 确保自定义域名不带结尾 slash
                    const domain = this.ossConfig.customDomain.replace(/\/$/, '');
                    return `${domain}/${filename}`;
                }
                return url;
            } else {
                const errorText = await response.text();
                // Try to extract Error Code from XML
                let errorCode = response.status + ' ' + response.statusText;
                const codeMatch = errorText.match(/<Code>(.*?)<\/Code>/);
                const messageMatch = errorText.match(/<Message>(.*?)<\/Message>/);

                if (codeMatch && codeMatch[1]) {
                    errorCode = codeMatch[1];
                }
                if (messageMatch && messageMatch[1]) {
                    errorCode += ': ' + messageMatch[1];
                }

                // Log full details for debugging
                console.error('OSS Error Details:', errorText);
                throw new Error(`OSS上传失败: ${errorCode}`);
            }
        } catch (error) {
            console.error('OSS Upload Error:', error);
            throw new Error('OSS上传出现网络错误: ' + error.message);
        }
    }

    computeSignature(accessKeySecret, stringToSign) {
        if (typeof CryptoJS === 'undefined') {
            throw new Error('CryptoJS is required for OSS signature but not found.');
        }
        const hash = CryptoJS.HmacSHA1(stringToSign, accessKeySecret);
        return CryptoJS.enc.Base64.stringify(hash);
    }

    formatDate(date) {
        const y = date.getFullYear();
        const m = String(date.getMonth() + 1).padStart(2, '0');
        const d = String(date.getDate()).padStart(2, '0');
        return `${y}${m}${d}`;
    }

    // --- WeChat Draft Logic ---

    /**
     * 将 HTML 内容推送到微信草稿箱
     * @param {string} htmlContent 已转换好的微信风格 HTML
     * @param {string} title 文章标题 (微信必填)
     * @param {string} thumbMediaId 封面图 MediaId (微信必填)
     */
    async pushToWeChatDraft(htmlContent, title = '未命名文章', thumbMediaId = '') {
        // 每次推送前实时刷新当前激活机构对应的公众号配置，确保切换机构后绝不串号
        this.wechatConfig = this.getWeChatConfig();
        if (!this.wechatConfig || !this.wechatConfig.isEnabled) {
            throw new Error('当前机构未启用或未配置公众号，请先在「设置 → 公众号图床」中为该机构填写 AppID / AppSecret');
        }

        const accessToken = await this.ensureAccessToken();
        const url = `https://api.weixin.qq.com/cgi-bin/draft/add?access_token=${accessToken}`;

        // 如果没有封面图 MediaId，尝试获取一个（这里可能需要额外的逻辑，目前先抛错或使用占位符）
        if (!thumbMediaId) {
            throw new Error('推送失败：缺失封面图。请确保文章包含至少一张已上传到微信的图片，或在后台手动指定封面。');
        }

        const article = {
            title: title || '新文章',
            content: htmlContent,
            thumb_media_id: thumbMediaId,
            author: this.wechatConfig.author || '',
            digest: '', // 自动摘要
            show_cover_pic: 1,
            need_open_comment: 0,
            only_fans_can_comment: 0
        };

        const postData = {
            articles: [article]
        };

        console.log('Pushing to WeChat Draft...', title);

        try {
            const TAURI = window.__TAURI__ || (window.parent && window.parent.__TAURI__);
            if (!TAURI) throw new Error('Tauri environment not found');

            const responseText = await TAURI.core.invoke('send_wechat_request', {
                url: url,
                method: 'POST',
                body: JSON.stringify(postData)
            });

            const data = JSON.parse(responseText);

            if (data.errcode && data.errcode !== 0) {
                throw new Error(`微信API错误: [${data.errcode}] ${data.errmsg}`);
            }

            return data.media_id; // 返回草稿的 media_id
        } catch (error) {
            console.error('Push Draft Error:', error);
            throw error;
        }
    }
}
