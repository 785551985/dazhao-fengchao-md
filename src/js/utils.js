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

function getCustomImageHosts() {
    try {
        let imageHosts = localStorage.getItem('customImageHosts');
        if (imageHosts) {
            imageHosts = JSON.parse(imageHosts);
        } else {
            imageHosts = defaultImageHosts;
        }
        return imageHosts;
    } catch (error) {
        console.error('加载图床设置失败:', error);
        return defaultImageHosts;
    }
}

function saveCustomImageHosts(imageHosts) {
    try {
        localStorage.setItem('customImageHosts', JSON.stringify(imageHosts));
        // console.log('图床设置已保存:', imageHosts);

        // 同时保存到备用位置（防止数据丢失）
        const backupKey = 'customImageHosts_backup_' + Date.now();
        localStorage.setItem(backupKey, JSON.stringify(imageHosts));

        // 清理旧的备份（只保留最新的5个）
        const allKeys = Object.keys(localStorage);
        const backupKeys = allKeys
            .filter((key) => key.startsWith('customImageHosts_backup_'))
            .sort()
            .reverse();

        if (backupKeys.length > 5) {
            backupKeys.slice(5).forEach((key) => localStorage.removeItem(key));
        }
    } catch (error) {
        console.error('保存图床设置失败:', error);
    }
}

function getOSSSettings() {
    try {
        let settings = localStorage.getItem('ossSettings');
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
        localStorage.setItem('ossSettings', JSON.stringify(settings));
        // console.log('OSS设置已保存:', settings);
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

    // 移除已有的相同位置通知，防止重叠
    const existingNotifications = document.querySelectorAll('.dazhao-notification');
    existingNotifications.forEach((el) => {
        el.style.opacity = '0';
        el.style.transform = 'translateX(20px)';
        setTimeout(() => el.remove(), 300);
    });

    const notification = document.createElement('div');
    notification.className = `dazhao-notification dazhao-notification-${type}`;

    // 设置图标
    let icon = 'ℹ️';
    if (type === 'success') icon = '✅';
    if (type === 'error') icon = '❌';
    if (type === 'warning') icon = '⚠️';

    // 🔥 防御性修复：如果消息体开头已包含该图标，则移除消息中的图标，避免双重显示
    if (message && typeof message === 'string' && message.trim().startsWith(icon)) {
        message = message.trim().substring(icon.length).trim();
    }

    notification.innerHTML = `
        <div class="notification-content">
            <span class="notification-icon">${icon}</span>
            <span class="notification-message">${message}</span>
        </div>
    `;

    // 核心样式
    notification.style.cssText = `
        position: fixed;
        top: 40px;
        right: 24px;
        padding: 12px 24px;
        border-radius: 12px;
        background: rgba(255, 255, 255, 0.9);
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
        box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05);
        border: 1px solid rgba(255, 255, 255, 0.5);
        color: #1e293b;
        font-weight: 500;
        font-size: 14px;
        z-index: 99999;
        transition: all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
        opacity: 0;
        transform: translateX(40px);
        display: flex;
        align-items: center;
        pointer-events: none;
    `;

    // 类型特定边框
    if (type === 'success') notification.style.borderLeft = '4px solid #10b981';
    else if (type === 'error') notification.style.borderLeft = '4px solid #ef4444';
    else if (type === 'warning') notification.style.borderLeft = '4px solid #f59e0b';
    else notification.style.borderLeft = '4px solid #3b82f6';

    document.body.appendChild(notification);

    // 强制重绘
    notification.offsetHeight;

    // 进场动画
    notification.style.opacity = '1';
    notification.style.transform = 'translateX(0)';

    // 定时移除
    setTimeout(() => {
        notification.style.opacity = '0';
        notification.style.transform = 'translateX(20px)';
        setTimeout(() => {
            if (notification.parentNode) notification.parentNode.removeChild(notification);
        }, 400);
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
        okText = '确定',
        cancelText = '取消',
        isConfirm = true,
        isPrompt = false,
        placeholder = '',
        defaultValue = ''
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

        // 设置图标
        let iconHtml = 'ℹ️';
        let accentColor = '#3b82f6';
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
            background: rgba(255, 255, 255, 0.95);
            border-radius: 20px;
            width: 420px;
            max-width: 90%;
            padding: 32px;
            box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
            border: 1px solid rgba(255, 255, 255, 0.6);
            transform: scale(0.9) translateY(20px);
            transition: all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
            text-align: center;
        `;

        modal.innerHTML = `
            <div style="font-size: 48px; margin-bottom: 20px; filter: drop-shadow(0 4px 6px rgba(0,0,0,0.1));">
                ${iconHtml}
            </div>
            <h3 style="margin: 0 0 16px; font-size: 20px; font-weight: 700; color: #0f172a;">${title}</h3>
            <div style="margin-bottom: 24px; font-size: 15px; color: #475569; line-height: 1.6; white-space: pre-wrap; text-align: center;">${content}</div>
            
            ${isPrompt
                ? `
                <div style="margin-bottom: 24px;">
                    <input type="text" id="dialog-input" value="${defaultValue}" placeholder="${placeholder}" 
                        style="width: 100%; padding: 12px 16px; border-radius: 10px; border: 1px solid #e2e8f0; font-size: 14px; outline: none; transition: border-color 0.2s;" />
                </div>
            `
                : ''
            }

            <div style="display: flex; gap: 12px; justify-content: center;">
                ${isConfirm || isPrompt ? `<button id="dialog-cancel" style="padding: 10px 24px; border-radius: 12px; border: 1px solid #e2e8f0; background: #fff; color: #64748b; font-weight: 600; cursor: pointer; transition: all 0.2s;">${cancelText}</button>` : ''}
                <button id="dialog-ok" style="padding: 10px 32px; border-radius: 12px; border: none; background: ${accentColor}; color: white; font-weight: 600; cursor: pointer; transition: all 0.2s; box-shadow: 0 4px 12px ${accentColor}40;">${okText}</button>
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
