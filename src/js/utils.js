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

// 兼容性处理：支持在Tauri应用内和浏览器测试环境中运行
var tauriFetch, readTextFile, writeFile, openShell, Database;

try {
    // Priority: use local window.__TAURI__ first to ensure Channel callbacks work in this frame
    const localTauri = window.__TAURI__;
    const parentTauri = window.parent && window.parent.__TAURI__;

    if (localTauri || parentTauri) {
        const TAURI = localTauri || parentTauri;

        // Manual polyfill for http.fetch using core.invoke
        // Based on @tauri-apps/plugin-http v2 logic
        tauriFetch = async function (input, init) {
            const invoke = TAURI.core.invoke;

            // Basic parameter handling
            const req = new Request(input, init);
            const buffer = await req.arrayBuffer();
            const data = buffer.byteLength !== 0 ? Array.from(new Uint8Array(buffer)) : null;

            // Header processing
            const headers = init?.headers ? new Headers(init.headers) : new Headers();
            for (const [key, value] of req.headers) {
                if (!headers.get(key)) headers.set(key, value);
            }
            const mappedHeaders = Array.from(headers.entries()).map(([name, val]) => [
                name,
                typeof val === 'string' ? val : val.toString()
            ]);

            // Step 1: Create request
            const rid = await invoke('plugin:http|fetch', {
                clientConfig: {
                    method: req.method,
                    url: req.url,
                    headers: mappedHeaders,
                    data,
                    maxRedirections: init?.maxRedirections,
                    connectTimeout: init?.connectTimeout,
                    proxy: init?.proxy
                }
            });

            // Step 2: Send request
            const {
                status,
                statusText,
                url,
                headers: responseHeaders,
                rid: responseRid
            } = await invoke('plugin:http|fetch_send', {
                rid
            });

            // Step 3: Read body using ReadableStream
            // Rust backend requires streamChannel for data capability
            const channel = new TAURI.core.Channel();
            let controller;

            const stream = new ReadableStream({
                start(c) {
                    controller = c;
                    channel.onmessage = (event) => {
                        console.log('Stream Channel Message:', event);
                        const chunk = event.data || event;
                        if (chunk && (chunk.byteLength > 0 || chunk.length > 0)) {
                            controller.enqueue(new Uint8Array(chunk));
                        }
                    };
                }
            });

            // Invoke read operation
            // Use the correct format required by Tauri V2
            const readPromise = invoke('plugin:http|fetch_read_body', {
                rid: responseRid,
                streamChannel: `__CHANNEL__:${channel.id}`
            });

            readPromise
                .then((bodyResult) => {
                    // If invoke returns an immediate body, queue it
                    // FIX: Commented out to prevent duplicate data if channel already sent it
                    /* if (bodyResult) {
                    if (bodyResult instanceof ArrayBuffer && bodyResult.byteLength > 0) {
                        controller.enqueue(new Uint8Array(bodyResult));
                    } else if (Array.isArray(bodyResult) && bodyResult.length > 0) {
                        controller.enqueue(new Uint8Array(bodyResult));
                    }
                } */
                    // Close controller when Rust side finishes (promise resolves)
                    controller.close();
                })
                .catch((err) => {
                    console.error('Stream read failed', err);
                    controller.error(err);
                });

            // Step 4: Construct response with stream
            const res = new Response(stream, {
                status,
                statusText
            });

            // Restore headers and url
            Object.defineProperty(res, 'url', { value: url });
            Object.defineProperty(res, 'headers', {
                value: new Headers(responseHeaders)
            });

            return res;
        };

        readTextFile = TAURI.fs.readTextFile;
        writeFile = TAURI.fs.writeFile;
        openShell = TAURI.shell.open;
        Database = TAURI.sql;
    } else {
        // 浏览器环境下的替代实现
        tauriFetch = fetch;
        readTextFile = async () => {
            throw new Error('文件操作在浏览器环境下不可用');
        };
        writeFile = async () => {
            throw new Error('文件操作在浏览器环境下不可用');
        };
        openShell = () => {
            throw new Error('Shell操作在浏览器环境下不可用');
        };
        Database = null;
    }
} catch (error) {
    // 浏览器环境下的默认实现
    tauriFetch = fetch;
    readTextFile = async () => {
        throw new Error('文件操作在浏览器环境下不可用');
    };
    writeFile = async () => {
        throw new Error('文件操作在浏览器环境下不可用');
    };
    openShell = () => {
        throw new Error('Shell操作在浏览器环境下不可用');
    };
    Database = null;
}

/**
 * 代理远程图片 URL，绕过防盗链和 Tracking Prevention 拦截
 * @param {string} url - 图片 URL
 * @returns {Promise<string>} 代理后的 Data URL 或原始 URL
 */
async function getProxiedImageUrl(url) {
    if (!url) return url;

    // 支持微信和阿里云 OSS 域名
    const isProxyable = url.includes('.qpic.cn') || url.includes('.aliyuncs.com') || url.includes('mmbiz.qpic.cn');
    if (!isProxyable) {
        return url;
    }

    try {
        const localTauri = window.__TAURI__;
        const parentTauri = window.parent && window.parent.__TAURI__;
        const TAURI = localTauri || parentTauri;

        if (!TAURI) {
            console.warn('Tauri 环境不可用，无法代理远程图片');
            return url;
        }

        // 调用 Rust 代理命令 (通用远程图片代理)
        const dataUrl = await TAURI.core.invoke('proxy_remote_image', { url });
        return dataUrl;
    } catch (error) {
        console.error('代理远程图片失败:', error);
        return url;
    }
}

// 导出到全局供其他脚本使用
window.getProxiedImageUrl = getProxiedImageUrl;

var imgType = ['image/bmp', 'image/png', 'image/jpeg', 'image/gif', 'video/mp4'];
var serif = "ui-serif, Georgia, Cambria, 'Noto Serif', 'Times New Roman', serif";
var sansSerif =
    "ui-sans-serif, system-ui, 'Apple Color Emoji', 'Segoe UI', 'Segoe UI Symbol', 'Noto Sans', 'Roboto', sans-serif";
var monospace =
    "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Roboto Mono', 'Courier New', 'Microsoft YaHei', monospace";
var dbInstance = null;
var loadingPromise = null;

var highlightThemes = [
    {
        id: 'atom-one-dark'
    },
    {
        id: 'atom-one-light'
    },
    {
        id: 'dracula'
    },
    {
        id: 'github-dark'
    },
    {
        id: 'github'
    },
    {
        id: 'monokai'
    },
    {
        id: 'solarized-dark'
    },
    {
        id: 'solarized-light'
    },
    {
        id: 'xcode'
    }
];

var gzhImageHost = {
    type: 'gzh',
    appId: '',
    appSecret: '',
    accessToken: '',
    expireTime: 0,
    isEnabled: true
};
var ossImageHost = {
    type: 'oss',
    region: '',
    bucket: '',
    accessKeyId: '',
    accessKeySecret: '',
    customDomain: '',
    isEnabled: false
};
var defaultImageHosts = [gzhImageHost];

var defaultCodeblockSettings = {
    isMacStyle: false,
    hightlightTheme: 'github',
    fontSize: '12px',
    fontFamily: null
};

var defaultParagraphSettings = {
    isEnabled: false,
    fontSize: '16px',
    fontType: 'sans', // serif, sans, mono
    fontWeight: '400',
    wordSpacing: '0.05em',
    lineSpacing: '1.75',
    paragraphSpacing: '1em'
};

var cache = {};

function setCache(key, value) {
    cache[key] = value;
}

function getCache(key) {
    return cache[key];
}

function deleteCache(key) {
    delete cache[key];
}

async function downloadImage(src) {
    const cached = getCache(src);
    if (cached) {
        console.log('downloadImage: 使用缓存', src.substring(0, 50));
        return cached;
    }

    console.log('downloadImage: 开始通过代理下载', src.substring(0, 50));

    const TAURI = window.__TAURI__ || (window.parent && window.parent.__TAURI__);
    if (!TAURI) return src; // 降级

    try {
        // 使用通用的远程图片代理，它返回 Data URL (base64)
        // 这个命令在后台处理，避免了前端 fetch 的跨域、Tracking Prevention 和 Channel 问题
        const dataUrl = await TAURI.core.invoke('proxy_remote_image', { url: src });

        if (dataUrl && dataUrl.startsWith('data:image')) {
            return dataUrl;
        }

        console.warn('downloadImage: 代理未返回有效的 Data URL');
        return src;
    } catch (error) {
        console.error('downloadImage: 代理下载失败', src.substring(0, 50), error);
        return src;
    }
}

function arrayBufferToBase64(buffer) {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    const len = bytes.byteLength;
    const chunkSize = 1024 * 8; // 每块 8KB 防止栈溢出
    for (let i = 0; i < len; i += chunkSize) {
        binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize));
    }
    return btoa(binary);
}

window.arrayBufferToBase64 = arrayBufferToBase64;

function getActiveProfileId() {
    return localStorage.getItem('active_hospital_profile_id') || 'default';
}

function createDefaultImageHosts() {
    return [
        {
            type: 'gzh',
            appId: '',
            appSecret: '',
            accessToken: '',
            expireTime: 0,
            isEnabled: true
        }
    ];
}

function isGzhImageHostShared() {
    return localStorage.getItem('gzh_image_host_shared') !== '0';
}

function findFirstConfiguredGzhImageHosts() {
    const tryParseValid = (raw) => {
        if (!raw) return null;
        try {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed) && parsed[0] && parsed[0].appId && parsed[0].appSecret) {
                return parsed;
            }
        } catch (e) { /* ignore */ }
        return null;
    };

    const fromDefault = tryParseValid(localStorage.getItem('customImageHosts_default')) || tryParseValid(localStorage.getItem('customImageHosts'));
    if (fromDefault) return fromDefault;

    for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith('customImageHosts_')) {
            const found = tryParseValid(localStorage.getItem(k));
            if (found) return found;
        }
    }
    return null;
}

function getCustomImageHosts(profileId, options) {
    const rawOnly = Boolean(options && options.raw);
    try {
        const targetId = profileId || getActiveProfileId();
        const key = `customImageHosts_${targetId}`;
        let imageHosts = localStorage.getItem(key);
        // 仅对默认主体向后兼容旧版全局键
        if (!imageHosts && targetId === 'default') {
            imageHosts = localStorage.getItem('customImageHosts');
        }
        if (imageHosts) {
            const parsed = JSON.parse(imageHosts);
            if (Array.isArray(parsed) && parsed.length > 0) {
                const hasOwnCred = Boolean(parsed[0] && parsed[0].appId && parsed[0].appSecret);
                if (rawOnly || hasOwnCred || !isGzhImageHostShared()) {
                    return parsed;
                }
                const shared = findFirstConfiguredGzhImageHosts();
                return shared || parsed;
            }
        }
        if (!rawOnly && isGzhImageHostShared()) {
            const shared = findFirstConfiguredGzhImageHosts();
            if (shared) return shared;
        }
        return createDefaultImageHosts();
    } catch (error) {
        console.error('加载图床设置失败:', error);
        return createDefaultImageHosts();
    }
}

function saveCustomImageHosts(imageHosts, profileId) {
    try {
        const targetId = profileId || getActiveProfileId();
        const key = `customImageHosts_${targetId}`;
        localStorage.setItem(key, JSON.stringify(imageHosts));
        if (targetId === 'default') {
            localStorage.setItem('customImageHosts', JSON.stringify(imageHosts));
        }
    } catch (error) {
        console.error('保存图床设置失败:', error);
    }
}

function getOSSSettings() {
    try {
        const activeId = getActiveProfileId();
        const key = `ossSettings_${activeId}`;
        let settings = localStorage.getItem(key);
        if (!settings && key !== 'ossSettings') {
            settings = localStorage.getItem('ossSettings');
        }
        if (settings) {
            return JSON.parse(settings);
        }
        return ossImageHost;
    } catch (error) {
        console.error('加载OSS设置失败:', error);
        return ossImageHost;
    }
}

function saveOSSSettings(settings) {
    try {
        const activeId = getActiveProfileId();
        const key = `ossSettings_${activeId}`;
        localStorage.setItem(key, JSON.stringify(settings));
        localStorage.setItem('ossSettings', JSON.stringify(settings));
    } catch (error) {
        console.error('保存OSS设置失败:', error);
    }
}

function getEnabledImageHost() {
    const imageHosts = getCustomImageHosts();
    if (imageHosts) {
        for (const e of imageHosts) {
            if (e && e.isEnabled) {
                return e;
            }
        }
    }
    return null;
}

async function readAsText(resourcePath) {
    return await readTextFile(resourcePath);
}

async function writeAsBinary(filePath, arrayBuffer) {
    await writeFile(filePath, arrayBuffer);
}

async function setLastArticle(content) {
    localStorage.setItem('lastArticle', content);
}

async function handleImages(container) {
    container.querySelectorAll('img').forEach(async (element) => {
        const dataSrc = element.getAttribute('src');
        if (dataSrc && dataSrc.startsWith('https://mmbiz.qpic.cn')) {
            element.setAttribute('data-src', dataSrc);
            element.src = await downloadImage(dataSrc);
        }
    });
}

function revertImages(container) {
    container.querySelectorAll('img').forEach(async (element) => {
        const dataSrc = element.getAttribute('data-src');
        if (dataSrc && dataSrc.startsWith('https://mmbiz.qpic.cn')) {
            element.src = dataSrc;
        }
    });
}

document.querySelectorAll('.external-link').forEach((link) => {
    link.addEventListener('click', async (event) => {
        const href = link.getAttribute('href');
        if (href && href.startsWith('http')) {
            event.preventDefault();
            await openShell(href);
        }
    });
});

function stringToMap(str) {
    const map = new Map();
    if (str) {
        const keyValuePairs = str.trim().split(' ');
        for (const pair of keyValuePairs) {
            const [key, value] = pair.split('=');
            if (key && value) {
                map.set(key, value);
            }
        }
    }
    return map;
}

function getCodeblockSettings() {
    try {
        let codeblockSettings = localStorage.getItem('codeblockSettings');
        if (codeblockSettings) {
            codeblockSettings = JSON.parse(codeblockSettings);
        } else {
            codeblockSettings = defaultCodeblockSettings;
        }
        return codeblockSettings;
    } catch (error) {
        console.error('加载代码块设置失败:', error);
        return defaultCodeblockSettings;
    }
}

function saveCodeblockSettings(codeblockSettings) {
    try {
        localStorage.setItem('codeblockSettings', JSON.stringify(codeblockSettings));
        // console.log('代码块设置已保存:', codeblockSettings);
    } catch (error) {
        console.error('保存代码块设置失败:', error);
    }
}

function getFileExtension(filename) {
    if (!filename || typeof filename !== 'string') {
        return '';
    }
    const lastDotIndex = filename.lastIndexOf('.');
    if (lastDotIndex === -1 || lastDotIndex === 0) {
        return '';
    }
    return filename.slice(lastDotIndex + 1);
}

async function getDb() {
    if (dbInstance) {
        return dbInstance;
    }
    if (!loadingPromise) {
        loadingPromise = (async () => {
            dbInstance = await Database.load('sqlite:data.db');
            return dbInstance;
        })();
    }
    return loadingPromise;
}

async function executeSql(sql, params) {
    try {
        const db = await getDb();
        await db.execute(sql, params);
    } catch (error) {
        console.error('Error executing SQL:', error);
    }
}

async function querySql(sql, params) {
    try {
        const db = await getDb();
        return await db.select(sql, params);
    } catch (error) {
        console.error('Error executing SQL:', error);
        return undefined;
    }
}

function getParagraphSettings() {
    try {
        let paragraphSettings = localStorage.getItem('paragraphSettings');
        if (paragraphSettings) {
            paragraphSettings = JSON.parse(paragraphSettings);
        } else {
            paragraphSettings = defaultParagraphSettings;
        }
        return paragraphSettings;
    } catch (error) {
        console.error('加载段落设置失败:', error);
        return defaultParagraphSettings;
    }
}

function saveParagraphSettings(paragraphSettings) {
    try {
        localStorage.setItem('paragraphSettings', JSON.stringify(paragraphSettings));
        // console.log('段落设置已保存:', paragraphSettings);
    } catch (error) {
        console.error('保存段落设置失败:', error);
    }
}

/**
 * 显示美观的通知提示
 * @param {string} message - 提示消息
 * @param {string} type - 类型: 'success', 'error', 'info', 'warning'
 * @param {number} duration - 显示时长(ms)
 */
function showNotification(message, type = 'info', duration = 3000) {
    // 如果是在 iframe 中且父窗口有 showNotification，则调用父窗口的显示通知
    if (window.parent && window.parent !== window && window.parent.showNotification) {
        window.parent.showNotification(message, type, duration);
        return;
    }

    // 移除已有的通知，保持界面克制不堆叠
    const existingNotifications = document.querySelectorAll('.dazhao-notification');
    existingNotifications.forEach((el) => {
        el.style.opacity = '0';
        el.style.transform = 'translate(-50%, -8px)';
        setTimeout(() => el.remove(), 220);
    });

    const notification = document.createElement('div');
    notification.className = `dazhao-notification dazhao-notification-${type}`;

    // 精致线性矢量 SVG 图标（彻底替代系统复古 Emoji 方块）
    const svgIcons = {
        success: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#34d399" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9.5" stroke="rgba(52,211,153,0.35)" stroke-width="1.8"/><path d="M8.5 12.3l2.3 2.3 4.8-5"/></svg>`,
        error: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#f87171" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9.5" stroke="rgba(248,113,113,0.35)" stroke-width="1.8"/><path d="M15 9l-6 6M9 9l6 6"/></svg>`,
        warning: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#fbbf24" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9.5" stroke="rgba(251,191,36,0.35)" stroke-width="1.8"/><path d="M12 8v4.5M12 16h.01"/></svg>`,
        info: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9.5" stroke="rgba(161,161,170,0.4)" stroke-width="1.6"/><circle cx="12" cy="12" r="3.5" fill="#e4e4e7"/></svg>`
    };
    const iconSvg = svgIcons[type] || svgIcons.info;

    // 清理消息开头可能自带的系统 Emoji，避免双重图标
    let cleanMsg = typeof message === 'string' ? message.trim() : String(message || '');
    cleanMsg = cleanMsg.replace(/^(?:ℹ️|✅|❌|⚠️|🎉|💡|🚀)\s*/, '');

    const escHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    notification.innerHTML = `
        <div class="notification-content" style="display:flex;align-items:center;gap:8px;line-height:1.45;">
            <span class="notification-icon" style="display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;">${iconSvg}</span>
            <span class="notification-message">${escHtml(cleanMsg)}</span>
        </div>
    `;

    // 极简暗墨磨砂胶囊（与整站 Craft / Linear 黑灰白杂志风 100% 统一）
    notification.style.cssText = `
        position: fixed;
        top: 46px;
        left: 50%;
        max-width: min(520px, calc(100vw - 48px));
        padding: 9px 16px;
        border-radius: 10px;
        background: rgba(24, 24, 27, 0.92);
        backdrop-filter: blur(12px);
        -webkit-backdrop-filter: blur(12px);
        box-shadow: 0 12px 30px -6px rgba(9, 9, 11, 0.28), 0 0 0 1px rgba(255, 255, 255, 0.08) inset;
        color: #f4f4f5;
        font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif;
        font-weight: 500;
        font-size: 12.5px;
        letter-spacing: 0.01em;
        z-index: 999999;
        transition: opacity 0.22s ease, transform 0.24s cubic-bezier(0.16, 1, 0.3, 1);
        opacity: 0;
        transform: translate(-50%, -8px);
        display: flex;
        align-items: center;
        pointer-events: none;
    `;

    document.body.appendChild(notification);

    // 强制重绘
    notification.offsetHeight;

    // 进场动画
    notification.style.opacity = '1';
    notification.style.transform = 'translate(-50%, 0)';

    // 定时移除
    setTimeout(() => {
        notification.style.opacity = '0';
        notification.style.transform = 'translate(-50%, -6px)';
        setTimeout(() => {
            if (notification.parentNode) notification.parentNode.removeChild(notification);
        }, 240);
    }, duration);
}

// 导出到全局
window.showNotification = showNotification;

/**
 * 显示交互式对话框 (Premium Modal)
 * @param {Object} options - 配置项
 * @returns {Promise<boolean>} 用户点击确定返回 true，取消返回 false
 */
function showDialog(options = {}) {
    const {
        title = '提示',
        content = '',
        type = 'info', // info, warning, error, success
        showIcon = false, // 默认隐藏顶部图标
        okText = '确定',
        cancelText = '取消',
        isConfirm = true,
        isPrompt = false,
        placeholder = '',
        defaultValue = '',
        value = ''
    } = options;

    return new Promise((resolve) => {
        // 创建容器
        const overlay = document.createElement('div');
        overlay.id = 'dazhao-dialog-overlay';
        overlay.style.cssText = `
            position: fixed;
            top: 0; left: 0; width: 100vw; height: 100vh;
            background: rgba(0, 0, 0, 0.4);
            backdrop-filter: blur(8px);
            -webkit-backdrop-filter: blur(8px);
            z-index: 100000;
            display: flex;
            align-items: center;
            justify-content: center;
            opacity: 0;
            transition: opacity 0.3s ease;
        `;

        // 设置图标与强调色
        let iconHtml = '';
        let accentColor = '#0284c7';
        if (type === 'warning') {
            iconHtml = '⚠️';
            accentColor = '#f59e0b';
        } else if (type === 'error') {
            iconHtml = '🚫';
            accentColor = '#ef4444';
        } else if (type === 'success') {
            iconHtml = '✅';
            accentColor = '#10b981';
        }

        const modal = document.createElement('div');
        modal.className = 'dazhao-dialog-modal';
        modal.style.cssText = `
            background: rgba(255, 255, 255, 0.98);
            border-radius: 16px;
            width: 400px;
            max-width: 90%;
            padding: 28px 24px;
            box-shadow: 0 20px 40px -10px rgba(0, 0, 0, 0.2);
            border: 1px solid rgba(226, 232, 240, 0.8);
            transform: scale(0.9) translateY(20px);
            transition: all 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275);
            text-align: center;
        `;

        const activeValue = defaultValue || value || '';
        modal.innerHTML = `
            ${showIcon && iconHtml ? `
            <div style="font-size: 36px; margin-bottom: 12px;">
                ${iconHtml}
            </div>` : ''}
            <h3 style="margin: 0 0 12px; font-size: 18px; font-weight: 700; color: #0f172a;">${title}</h3>
            ${content ? `<div style="margin-bottom: 20px; font-size: 14px; color: #475569; line-height: 1.5; white-space: pre-wrap; text-align: center;">${content}</div>` : ''}
            
            ${isPrompt
                ? `
                <div style="margin-bottom: 20px;">
                    <input type="text" id="dialog-input" value="${activeValue}" placeholder="${placeholder}" 
                        style="width: 100%; padding: 10px 14px; border-radius: 8px; border: 1px solid #cbd5e1; font-size: 14px; outline: none; transition: border-color 0.2s;" />
                </div>
            `
                : ''
            }

            <div style="display: flex; gap: 10px; justify-content: center;">
                ${isConfirm || isPrompt ? `<button id="dialog-cancel" style="padding: 8px 20px; border-radius: 8px; border: 1px solid #cbd5e1; background: #fff; color: #64748b; font-weight: 500; cursor: pointer; transition: all 0.2s; font-size: 13px;">${cancelText}</button>` : ''}
                <button id="dialog-ok" style="padding: 8px 24px; border-radius: 8px; border: none; background: ${accentColor}; color: white; font-weight: 600; cursor: pointer; transition: all 0.2s; font-size: 13px; box-shadow: 0 4px 12px ${accentColor}40;">${okText}</button>
            </div>
        `;

        overlay.appendChild(modal);
        document.body.appendChild(overlay);

        const close = (result) => {
            overlay.style.opacity = '0';
            modal.style.transform = 'scale(0.9) translateY(10px)';
            setTimeout(() => {
                overlay.remove();
                resolve(result);
            }, 300);
        };

        const input = modal.querySelector('#dialog-input');
        if (input) {
            input.onfocus = () => (input.style.borderColor = accentColor);
            input.onblur = () => (input.style.borderColor = '#e2e8f0');
            setTimeout(() => input.focus(), 100);

            // 回车提交
            input.onkeydown = (e) => {
                if (e.key === 'Enter') close(isPrompt ? input.value : true);
            };
        }

        // 进场动画
        requestAnimationFrame(() => {
            overlay.style.opacity = '1';
            modal.style.transform = 'scale(1) translateY(0)';
        });

        modal.querySelector('#dialog-ok').onclick = () => {
            if (isPrompt) {
                close(input.value);
            } else {
                close(true);
            }
        };

        if (isConfirm || isPrompt) {
            modal.querySelector('#dialog-cancel').onclick = () => close(null);
        }

        // 按钮悬停效果
        const btns = modal.querySelectorAll('button');
        btns.forEach((btn) => {
            btn.onmouseover = () => (btn.style.transform = 'translateY(-1px)');
            btn.onmouseout = () => (btn.style.transform = 'translateY(0)');
        });
    });
}

window.showDialog = showDialog;
