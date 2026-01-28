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
let tauriFetch, readTextFile, writeFile, openShell, Database;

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
            const { status, statusText, url, headers: responseHeaders, rid: responseRid } = await invoke('plugin:http|fetch_send', {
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

            readPromise.then((bodyResult) => {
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
            }).catch(err => {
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

const imgType = ['image/bmp', 'image/png', 'image/jpeg', 'image/gif', 'video/mp4'];
const serif = "ui-serif, Georgia, Cambria, 'Noto Serif', 'Times New Roman', serif";
const sansSerif =
    "ui-sans-serif, system-ui, 'Apple Color Emoji', 'Segoe UI', 'Segoe UI Symbol', 'Noto Sans', 'Roboto', sans-serif";
const monospace =
    "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Roboto Mono', 'Courier New', 'Microsoft YaHei', monospace";
let dbInstance = null;
let loadingPromise = null;

const highlightThemes = [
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

const gzhImageHost = {
    type: 'gzh',
    appId: '',
    appSecret: '',
    accessToken: '',
    expireTime: 0,
    isEnabled: false
};
const ossImageHost = {
    type: 'oss',
    region: '',
    bucket: '',
    accessKeyId: '',
    accessKeySecret: '',
    customDomain: '',
    isEnabled: false
};
const defaultImageHosts = [gzhImageHost];

const defaultCodeblockSettings = {
    isMacStyle: false,
    hightlightTheme: 'github',
    fontSize: '12px',
    fontFamily: null
};

const defaultParagraphSettings = {
    isEnabled: false,
    fontSize: '16px',
    fontType: 'sans', // serif, sans, mono
    fontWeight: '400',
    wordSpacing: '0.05em',
    lineSpacing: '1.75',
    paragraphSpacing: '1em'
};

const cache = {};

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
        event.preventDefault();
        await openShell(link.href);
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
