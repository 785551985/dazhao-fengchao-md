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
// 启动时检查激活状态
(async () => {
    // 🔥 防御性加固：确保激活检查只在顶级窗口运行，防止 iframe 递归
    if (window.self !== window.top) return;

    // 只有在非激活页面才检查
    if (!window.location.href.includes('activation.html')) {
        try {
            // 等待 subscriptionGuard 加载
            if (!window.subscriptionGuard) {
                console.warn('SubscriptionGuard not loaded');
                return;
            }

            const status = await window.subscriptionGuard.checkOnStartup();

            if (!status.ok) {
                console.log('应用未激活或需重新验证，跳转到激活页面');
                window.location.href = 'pages/activation.html';
            } else {
            }
        } catch (error) {
            console.error('激活检查失败:', error);
        }
    }
})();

const { resolveResource } = window.__TAURI__.path;
const { getCurrentWindow } = window.__TAURI__.window;
const { save, open, message } = window.__TAURI__.dialog;
const { writeHtml, writeText } = window.__TAURI__.clipboardManager;

// Window Controls (Move from inline script to ensure scope access)
if (window.__TAURI__) {
    const appWindow = getCurrentWindow();
    document.getElementById('titlebar-minimize')?.addEventListener('click', () => {
        console.log('Window: Minimize');
        appWindow.minimize();
    });
    document.getElementById('titlebar-maximize')?.addEventListener('click', () => {
        console.log('Window: Maximize');
        appWindow.toggleMaximize();
    });
    document.getElementById('titlebar-close')?.addEventListener('click', () => {
        console.log('Window: Close');
        appWindow.close();
    });

    // Listen for help events from secondary windows (e.g., About)
    const { listen: tauriListen } = window.__TAURI__.event;
    tauriListen('open-help', (event) => {
        console.log('Received open-help event:', event.payload);
        openHelp(event.payload.page || 'index');
    });

    tauriListen('manual-update-check', () => {
        if (window.updaterGuard) {
            window.updaterGuard.checkManualUpdate();
        }
    });
}

const builtinThemes = DazhaoStyles.getAllThemes();

let selectedTheme = 'gzh_dazhao-tech';
let codeblockSettings = getCodeblockSettings();
let paragraphSettings = getParagraphSettings();
let previewMode = 'style.css';
let content = '';
let isFootnotes = false;
let platform = 'gzh';
let leftReady = false;
let rightReady = false;
let customThemeContent = '';
let selectedCustomTheme = '';

window.addEventListener('message', async (event) => {
    if (event.data) {
        // 🔥 来源校验：仅处理来自顶级 iframe 的消息，阻断来自递归 iframe 的信号
        const leftFrame = document.getElementById('leftFrame');
        const rightFrame = document.getElementById('rightFrame');
        if (event.source !== leftFrame?.contentWindow && event.source !== rightFrame?.contentWindow) {
            return;
        }

        if (event.data.type === 'onReady') {
            leftReady = true;
            load();
        } else if (event.data.type === 'onRightReady') {
            rightReady = true;
            load();
        } else if (event.data.type === 'onChange') {
            const newValue = event.data.value;
            // 🔥 内容安全性加固：防止来自 iframe 的非预期 HTML 源码更新污染内容变量（套娃现象根源之一）
            if (newValue && (newValue.trim().startsWith('<!doctype') || newValue.trim().startsWith('<!DOCTYPE') || newValue.trim().startsWith('<html'))) {
                console.error('拦截到疑似源码污染的更新请求，已阻止写入。');
                return;
            }
            content = newValue;
            setLastArticle(content);
            onContentChange();
        } else if (event.data.type === 'leftScroll') {
            const iframe = document.getElementById('rightFrame');
            const iframeWindow = iframe.contentWindow;
            iframeWindow.scroll(event.data.value.y0);
        } else if (event.data.type === 'rightScroll') {
            const iframe = document.getElementById('leftFrame');
            const iframeWindow = iframe.contentWindow;
            iframeWindow.scroll(event.data.value.y0);
        } else if (event.data.clicked) {
            hideThemeOverlay();
            hideMenu();
        } else if (event.data.type === 'onReadyCss') {
            loadCustomTheme();
        } else if (event.data.type === 'onChangeCss') {
            customThemeContent = event.data.value;
            updateThemePreview();
        } else if (event.data.type === 'onError') {
            showNotification(event.data.value, 'info');
        } else if (event.data.type === 'onHighlightChange') {
            codeblockSettings = event.data.value;
            onUpdate();
        } else if (event.data.type === 'onParagraphSettingsChange') {
            paragraphSettings = event.data.value;
            onUpdate();
        } else if (event.data.type === 'OPEN_LINK') {
            // 使用 Tauri Shell API 打开外部浏览器
            if (window.__TAURI__?.opener?.open) {
                window.__TAURI__.opener.open(event.data.url);
            } else if (window.__TAURI__?.shell?.open) {
                window.__TAURI__.shell.open(event.data.url);
            }
        } else if (event.data.type === 'OPEN_HELP') {
            openHelp(event.data.page);
        }
    }
});

async function load() {
    if (leftReady && rightReady) {
        try {
            let lastArticle = localStorage.getItem('lastArticle');

            // 🔥 内容安全性防御：如果检测到内容被 HTML 源码污染（套娃时残留），自动强制恢复
            if (lastArticle && (lastArticle.trim().startsWith('<!doctype') || lastArticle.trim().startsWith('<!DOCTYPE') || lastArticle.trim().startsWith('<html'))) {
                console.warn('检测到编辑器内容被非预期的 HTML 源码污染，已自动恢复默认文档。');
                lastArticle = null;
                localStorage.removeItem('lastArticle');
            }

            if (!lastArticle) {
                const resourcePath = await resolveResource('resources/example.md');
                lastArticle = await readAsText(resourcePath);
            }
            content = lastArticle;
            const iframe = document.getElementById('leftFrame');
            if (iframe) {
                const message = {
                    type: 'onUpdate',
                    value: content
                };
                iframe.contentWindow.postMessage(message, '*');
            }
            let gzhTheme = localStorage.getItem('gzhTheme');
            if (platform === 'gzh') {
                selectedTheme = gzhTheme || 'gzh_dazhao-tech';
                if (selectedTheme.startsWith('customTheme')) {
                    const id = selectedTheme.replace('customTheme', '');
                    customThemeContent = await getCustomThemeById(id);
                } else {
                    const theme = DazhaoStyles.themes[selectedTheme.replace('gzh_', '')];
                    if (theme) {
                        customThemeContent = await theme.getCss();
                    } else {
                        // 回退到默认
                        const defaultTheme = DazhaoStyles.themes['dazhao-tech'];
                        customThemeContent = await defaultTheme.getCss();
                    }
                }
            } else {
                const theme = DazhaoStyles.otherThemes[selectedTheme];
                if (theme) {
                    customThemeContent = await theme.getCss();
                } else {
                    // 如果其他平台选的主题不存在，也可以回退
                    customThemeContent = '';
                }
            }

            const themeElement = document.getElementById(selectedTheme);
            if (themeElement) {
                themeElement.classList.add('selected');
            }
            onUpdate();
        } catch (error) {
            console.error('Error reading file:', error);
            showDialog({ title: 'Error reading file', content: `${error}`, type: 'error' });
        }
    }
}

async function onUpdate() {
    const iframe = document.getElementById('rightFrame');
    if (iframe) {
        const message = {
            type: 'onUpdate',
            highlightCss: codeblockSettings.hightlightTheme,
            previewMode: previewMode,
            themeValue: customThemeContent,
            codeblockSettings: codeblockSettings,
            paragraphSettings: platform === 'gzh' ? paragraphSettings : null
        };
        iframe.contentWindow.postMessage(message, '*');
    }
}

async function onContentChange() {
    const iframe = document.getElementById('rightFrame');
    if (iframe) {
        const message = {
            type: 'onContentChange',
            content: content
        };
        iframe.contentWindow.postMessage(message, '*');
    }
}

async function onPreviewModeChange(button) {
    const useElement = button.querySelector('use');
    if (previewMode === 'style.css') {
        previewMode = 'desktop_style.css';
        useElement.setAttribute('href', '#mobileIcon');
    } else {
        previewMode = 'style.css';
        useElement.setAttribute('href', '#desktopIcon');
    }
    const iframe = document.getElementById('rightFrame');

    if (iframe) {
        const message = {
            type: 'onPreviewModeChange',
            previewMode: previewMode
        };
        iframe.contentWindow.postMessage(message, '*');
    }
}
window.onPreviewModeChange = onPreviewModeChange;

async function onFootnoteChange(button) {
    isFootnotes = !isFootnotes;
    // 注：由于目前只有一种脚注图标，这里暂时保持一致，但修正逻辑
    if (isFootnotes) {
        const iframe = document.getElementById('rightFrame');
        if (iframe) {
            const message = {
                type: 'onFootnoteChange'
            };
            iframe.contentWindow.postMessage(message, '*');
        }
    } else {
        onContentChange();
    }
}

async function changePlatform(selectedPlatform) {
    hideMenu();
    hideThemeOverlay();

    const isGzh = selectedPlatform === 'gzh';
    document.getElementById('gzhThemeButton').style.display = isGzh ? '' : 'none';
    document.getElementById('exportImageButton').style.display = isGzh ? '' : 'none';
    document.getElementById('pushDraftButton').style.display = isGzh ? '' : 'none';

    platform = selectedPlatform;
    let themeToSet = platform + '_dazhao-tech'; // 默认回退到大招科技
    if (platform === 'gzh') {
        let gzhTheme = localStorage.getItem('gzhTheme');
        if (gzhTheme) {
            themeToSet = gzhTheme;
        } else {
            themeToSet = 'gzh_dazhao-tech';
        }
    }
    changeTheme(themeToSet);
}

async function onCopy(button) {
    const iframe = document.getElementById('rightFrame');
    const iframeWindow = iframe.contentWindow;
    let htmlValue = '';
    if (platform === 'gzh') {
        htmlValue = await iframeWindow.getContentForGzh();
    } else if (platform === 'zhihu') {
        htmlValue = iframeWindow.getContentWithMathImg();
    } else if (platform === 'juejin') {
        htmlValue = iframeWindow.getPostprocessMarkdown();
    } else if (platform === 'medium') {
        htmlValue = iframeWindow.getContentForMedium();
    } else if (platform === 'xhs') {
        htmlValue = await getContentForXhs(iframeWindow);
    } else {
        htmlValue = iframeWindow.getContent();
    }
    // console.log(htmlValue);
    if (platform === 'juejin' || platform === 'xhs') {
        await writeText(htmlValue);
    } else {
        await writeHtml(htmlValue);
    }
    const useElement = button.querySelector('use');
    useElement.setAttribute('href', '#checkIcon');
    setTimeout(() => {
        useElement.setAttribute('href', '#clipboardIcon');
    }, 1000);
}

/**
 * 将当前编辑器内容推送到微信草稿箱
 */
async function pushCurrentToWeChat(button) {
    if (platform !== 'gzh') {
        if (window.showDialog) {
            window.showDialog({
                title: '系统提示',
                content: '推送功能目前仅支持公众号平台。',
                type: 'info',
                isConfirm: false
            });
        } else {
            showNotification('推送功能目前仅支持公众号平台。', 'warning');
        }
        return;
    }

    const originalHtml = button.innerHTML;
    button.disabled = true;

    try {
        const iframe = document.getElementById('rightFrame');
        const iframeWindow = iframe.contentWindow;
        let iframeDocument = iframe.contentDocument || iframeWindow.document;

        // 1. 获取带有样式的 HTML (克隆一份用于处理，不影响原预览)
        const htmlSource = await iframeWindow.getContentForGzh();
        const parser = new DOMParser();
        const doc = parser.parseFromString(htmlSource, 'text/html');
        // getContentForGzh 返回的是排版引擎处理后的外层 HTML 字符串，我们需要操作其内部 DOM
        const root = doc.body;

        // 2. 提取标题并从正文中移除第一个显式标题 (避免重复展示)
        let title = '';
        const firstHeader = root.querySelector('h1, h2');
        if (firstHeader) {
            title = firstHeader.innerText.trim();
            // 如果这个标题在文档的最开始部分，则将其移除
            // 注意：不要盲目移除所有标题，只移除作为“文章头”的那个
            if (
                root.firstElementChild === firstHeader ||
                (root.firstElementChild && root.firstElementChild.contains(firstHeader))
            ) {
                firstHeader.remove();
            }
        } else {
            // 从纯文本内容中提取标题（跳过图片等非文本内容）
            const lines = content.split('\n').filter((l) => l.trim() !== '');
            let foundTitle = '';

            for (const line of lines) {
                const cleaned = line.replace(/[#*`]/g, '').trim();
                // 跳过：空行、图片代码、HTML标签等
                if (
                    cleaned &&
                    !cleaned.startsWith('![') && // 不是 Markdown 图片
                    !cleaned.startsWith('<img') && // 不是 HTML 图片
                    !cleaned.startsWith('<div') && // 不是 div 标签
                    cleaned.length < 100
                ) {
                    // 标题不应该太长
                    foundTitle = cleaned;
                    break;
                }
            }

            title = foundTitle || '未命名文章';
        }

        // 3. 全量处理图片 (包含封面图、正文图、模板图、背景图)
        const uploader = new Uploader();

        // --- 处理 <img> 标签 ---
        const imgs = Array.from(root.querySelectorAll('img'));
        let thumbMediaId = '';

        // 辅助函数：为 Promise 增加硬限时
        const withTimeout = (promise, ms, desc) => {
            const timeout = new Promise((_, reject) =>
                setTimeout(() => reject(new Error(`${desc}处理超时(${ms / 1000}秒)`)), ms)
            );
            return Promise.race([promise, timeout]);
        };

        // 记录已处理的图片 URL 映射，确保重复图片获得完全一致的处理（避免碎图）
        const urlMap = new Map();

        for (let i = 0; i < imgs.length; i++) {
            const img = imgs[i];
            const src = img.getAttribute('data-original-src') || img.getAttribute('data-src') || img.src;

            if (!src || src.startsWith('about:')) continue;

            // ✅ 核心重构：如果这张图之前处理过，直接复用映射结果，不要跳过（解决碎图关键）
            if (urlMap.has(src)) {
                const cached = urlMap.get(src);
                img.src = cached.url;
                if (cached.mediaId) img.setAttribute('data-media-id', cached.mediaId);
                console.log(`🔗 已为重复图片应用映射: ${src.substring(0, 40)}... -> ${cached.url.substring(0, 40)}...`);
                continue;
            }

            let currentMediaId = img.getAttribute('data-media-id');
            const isWechatUrl = /qpic\.cn|mp\.weixin\.qq\.com|wechat\.com/.test(src);

            // 处理已有的微信链接
            if (isWechatUrl) {
                const safeWechatUrl = src.replace(/^http:/, 'https:');
                img.src = safeWechatUrl;

                // 存入映射表以便后续相同 URL 复用
                urlMap.set(src, { url: safeWechatUrl, mediaId: currentMediaId });

                if (i === 0) {
                    if (currentMediaId) {
                        thumbMediaId = currentMediaId;
                        continue;
                    }
                } else {
                    continue;
                }
            }

            // 更新状态
            button.innerHTML = `<svg width="20" height="20" fill="none" class="spinning"><use href="#loadingIcon"></use></svg>`;
            button.title = `正在处理图片 ${i + 1}/${imgs.length}...`;

            try {
                // 下载并上传
                const uploadResult = await withTimeout(
                    (async () => {
                        const file = await downloadAndPrepareFile(src);
                        return await uploader.uploadToWeChat(file);
                    })(),
                    20000,
                    `图片[${i + 1}]`
                );

                // 更新 DOM
                img.src = uploadResult.url;
                img.setAttribute('data-media-id', uploadResult.mediaId);

                // 存入映射表！！（这是解决问题的关键）
                urlMap.set(src, { url: uploadResult.url, mediaId: uploadResult.mediaId });

                if (i === 0) thumbMediaId = uploadResult.mediaId;

                // 🔥 反向同步模板图片缓存
                if (window.hospitalTemplate && window.updateTemplateImageCache) {
                    const ht = window.hospitalTemplate;
                    if (src === ht.hospitalLogo) {
                        window.updateTemplateImageCache('logo', uploadResult.url);
                    } else if (src === ht.headerBanner) {
                        window.updateTemplateImageCache('banner', uploadResult.url);
                    }
                }
            } catch (imgError) {
                console.error(`Failed handle image ${i + 1}:`, imgError, src);
                if (i === 0) throw new Error(`封面图处理失败: ${imgError.message}`);
                continue;
            }
        }

        // --- 处理背景图 (Inline Styles) ---
        // 扫描所有带 style 的元素，处理 background-image: url(...)
        const styledElements = Array.from(root.querySelectorAll('[style*="background-image"]'));
        for (const el of styledElements) {
            const style = el.getAttribute('style');
            const urlMatch = style.match(/url\(["']?(.*?)["']?\)/);
            if (urlMatch && urlMatch[1]) {
                const bgSrc = urlMatch[1];
                if (!bgSrc.includes('mmbiz.qpic.cn')) {
                    try {
                        const file = await downloadAndPrepareFile(bgSrc);
                        const uploadResult = await uploader.uploadToWeChat(file);
                        el.style.backgroundImage = `url("${uploadResult.url}")`;
                    } catch (bgError) {
                        console.warn('Failed background image:', bgError);
                    }
                }
            }
        }

        // 验证必填项
        if (!thumbMediaId) {
            throw new Error('未能准备好封面图的 MediaID，微信拒绝发布。');
        }

        // 4. 执行推送草稿
        button.innerHTML = `<svg width="20" height="20" fill="none" class="spinning"><use href="#loadingIcon"></use></svg>`;
        button.title = '正在推送文章到微信草稿箱...';

        // 微信 HTML 压缩（与 dazhao-handler.js 中的 minifyHtmlForWeChat 逻辑相同）
        // 由于 index.js 在主窗口运行，dazhao-handler.js 在 iframe 中运行，
        // DOMParser 处理图片后会重新引入换行，所以需要在这里再次压缩
        let finalHtml = root.innerHTML
            .replace(/\r?\n/g, '') // 移除所有换行
            .replace(/>\s+</g, '><') // 移除标签之间空白
            .replace(/\s{2,}/g, ' ') // 压缩多个空格
            .trim();

        const mediaId = await uploader.pushToWeChatDraft(finalHtml, title, thumbMediaId);

        showDialog({
            title: '🎉 推送成功！',
            content: '文章已存入微信草稿箱。\n您可以登录公众平台进行最终查阅和发布。',
            type: 'info'
        });

        // 恢复按钮
        button.innerHTML = `
            <svg width="20" height="20" fill="none">
                <use href="#pushIcon"></use>
            </svg>
        `;
        button.disabled = false;
        button.title = '推送';

        // 成功反馈
        const useElement = button.querySelector('use');
        useElement.setAttribute('href', '#checkIcon');
        setTimeout(() => {
            useElement.setAttribute('href', '#pushIcon');
        }, 3000);
    } catch (error) {
        console.error('Push to WeChat Error:', error);
        showNotification(`推送失败: ${error.message}`, 'error');
        button.disabled = false;
        button.innerHTML = `
            <svg width="20" height="20" fill="none">
                <use href="#pushIcon"></use>
            </svg>
        `;
        button.title = '重试推送';
    }
}

/**
 * 辅助函数：将任意图片资源转换为可上传的 File 对象
 */
async function downloadAndPrepareFile(imgSrc) {
    let blob;
    const isWindowsPath = /^[a-zA-Z]:\\/.test(imgSrc) || imgSrc.startsWith('\\\\');

    if (imgSrc.startsWith('data:')) {
        const parts = imgSrc.split(',');
        const mime = parts[0].match(/:(.*?);/)[1];
        const bstr = atob(parts[1]);
        let n = bstr.length;
        const u8arr = new Uint8Array(n);
        while (n--) {
            u8arr[n] = bstr.charCodeAt(n);
        }
        blob = new Blob([u8arr], { type: mime });
    } else {
        const { convertFileSrc } = window.__TAURI__.core || window.__TAURI__.tauri;
        let finalUrl = imgSrc;

        // 🔥 核心优化：针对所有远程图片链接，优先使用 Rust 后端代理下载
        // 这样可以绕过 Webview 的 CORS 限制、Referer 检查以及部分图片的空响应问题
        if (finalUrl.startsWith('http')) {
            try {
                const { invoke } = window.__TAURI__.core || window.__TAURI__.tauri;
                console.log(`[ImageDownload] 使用 Rust 代理下载远程资源: ${finalUrl}`);
                const base64Data = await invoke('proxy_remote_image', { url: finalUrl });

                // base64Data 是 "data:image/png;base64,..." 格式
                const parts = base64Data.split(',');
                const mime = parts[0].match(/:(.*?);/)[1];
                const bstr = atob(parts[1]);
                let n = bstr.length;
                const u8arr = new Uint8Array(n);
                while (n--) {
                    u8arr[n] = bstr.charCodeAt(n);
                }
                blob = new Blob([u8arr], { type: mime });
            } catch (proxyError) {
                console.error(`[ImageDownload] Rust 代理下载失败: ${proxyError}`, finalUrl);
                throw new Error(`代理下载失败: ${proxyError}`);
            }
        } else {
            // 非微信图片，或者代理失败（如果不抛出），走普通下载逻辑
            // 使用 Promise.race 实现超时
            const timeoutPromise = new Promise((_, reject) => {
                setTimeout(() => reject(new Error('下载超时')), 15000); // 延长超时到 15s
            });

            const fetchPromise = (async () => {
                const { fetch: tauriFetch } = window.__TAURI__.http;
                console.log(`[ImageDownload] 开始下载: ${finalUrl}`);

                const response = await tauriFetch(finalUrl, {
                    method: 'GET',
                    responseType: 2, // 2 = Binary
                    headers: {
                        'User-Agent':
                            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                        Referer: 'https://mp.weixin.qq.com/'
                    }
                });

                console.log(`[ImageDownload] 响应状态: ${response.status}`);

                if (!response.ok) {
                    throw new Error(`HTTP Error: ${response.status}`);
                }

                if (!response.data) {
                    throw new Error(`响应数据为空 (Status: ${response.status})`);
                }

                // response.data 已经是 Uint8Array (Tauri HTTP ResponseType.Binary)
                const mimeType = response.headers['content-type'] || 'image/jpeg';
                return new Blob([response.data], { type: mimeType });
            })();

            try {
                blob = await Promise.race([fetchPromise, timeoutPromise]);
            } catch (e) {
                console.error(`[ImageDownload] 下载失败: ${e.message}`, finalUrl);
                throw new Error(`下载失败: ${e.message}`);
            }
        }
    }
    // 使用更准确的文件名
    const ext = blob.type.split('/')[1] || 'jpg';
    return new File([blob], `image_${Date.now()}.${ext}`, { type: blob.type });
}

function displayThemeOverlay() {
    const themeOverlay = document.getElementById('themeOverlay');
    themeOverlay.style.display = 'block';
}

function hideThemeOverlay() {
    const themeOverlay = document.getElementById('themeOverlay');
    themeOverlay.style.display = 'none';
}

function hideMenu() {
    const themeOverlay = document.getElementById('dropdown');
    themeOverlay.style.display = 'none';
    const mainMenu = document.getElementById('mainMenu');
    mainMenu.style.display = 'none';
}

async function changeTheme(theme) {
    selectedTheme = theme;
    if (selectedTheme.startsWith('customTheme')) {
        const id = selectedTheme.replace('customTheme', '');
        customThemeContent = await getCustomThemeById(id);
    } else {
        const theme =
            platform === 'gzh'
                ? DazhaoStyles.themes[selectedTheme.replace('gzh_', '')]
                : DazhaoStyles.otherThemes[selectedTheme];
        if (theme) {
            customThemeContent = await theme.getCss();
        } else {
            console.error('主题未找到:', selectedTheme);
            customThemeContent = '';
        }
    }
    const iframe = document.getElementById('rightFrame');
    if (iframe) {
        const highlightTheme = platform === 'gzh' ? codeblockSettings.hightlightTheme : 'github';
        const message = {
            type: 'onUpdate',
            highlightCss: highlightTheme,
            themeValue: customThemeContent,
            codeblockSettings: platform === 'gzh' ? codeblockSettings : defaultCodeblockSettings,
            paragraphSettings: platform === 'gzh' ? paragraphSettings : null
        };
        iframe.contentWindow.postMessage(message, '*');
    }
    if (platform === 'gzh') {
        localStorage.setItem('gzhTheme', selectedTheme);
    }
}

function showMoreMenu() {
    const dropdown = document.getElementById('dropdown');
    dropdown.style.display = dropdown.style.display === 'block' ? 'none' : 'block';
    hideThemeOverlay();
}

function showMainMenu() {
    const dropdown = document.getElementById('mainMenu');
    dropdown.style.display = dropdown.style.display === 'block' ? 'none' : 'block';
}

async function openAbout() {
    getCurrentWindow().emit('open-about');
}

async function openSettings() {
    // 强制关闭互斥弹窗
    const aiModal = document.getElementById('modal-ai-writer');
    if (aiModal && aiModal.classList.contains('is-open')) {
        MicroModal.close('modal-ai-writer');
    }

    MicroModal.show('modal-settings');
    hideMenu();
}

async function exportLongImage() {
    const iframe = document.getElementById('rightFrame');
    const iframeDocument = iframe.contentDocument || iframe.contentWindow.document;
    const clonedDazhao = iframeDocument.getElementById('dazhao').cloneNode(true);
    // 移除手动图片下载，直接让 html2canvas 处理，防止下载阻塞
    const promises = [];
    let elements = clonedDazhao.querySelectorAll('mjx-container');
    elements.forEach((element) => {
        const svg = element.querySelector('svg');
        if (svg) {
            svg.style.width = svg.getAttribute('width');
            svg.style.height = svg.getAttribute('height');
            svg.removeAttribute('width');
            svg.removeAttribute('height');
            const parent = element.parentElement;
            element.remove();
            parent.appendChild(svg);
            if (parent.classList.contains('block-equation')) {
                parent.setAttribute('style', 'text-align: center; margin-bottom: 1rem;');
            }
        }
    });
    Promise.all(promises)
        .then(() => {
            clonedDazhao.classList.add('invisible');
            // console.log(clonedDazhao.outerHTML);
            iframeDocument.body.appendChild(clonedDazhao);
            html2canvas(clonedDazhao, {
                logging: false,
                useCORS: true // 尝试启用 CORS 支持，以防 downloadImage 失败返回原 URL
            })
                .then((canvas) => {
                    // 将 Canvas 转换为 JPEG 图像数据
                    canvas.toBlob(
                        async (blob) => {
                            const filePath = await save({
                                filters: [
                                    {
                                        name: 'Image',
                                        extensions: ['jpeg']
                                    }
                                ]
                            });
                            if (filePath) {
                                blob.arrayBuffer().then(async (arrayBuffer) => {
                                    // console.log(arrayBuffer); // ArrayBuffer 内容
                                    await writeAsBinary(filePath, arrayBuffer);
                                });
                            }
                        },
                        'image/jpeg',
                        0.9
                    ); // 0.9 表示 JPEG 压缩系数
                    iframeDocument.body.removeChild(clonedDazhao);
                })
                .catch((error) => {
                    console.error('Error capturing with html2canvas:', error);
                    iframeDocument.body.removeChild(clonedDazhao);
                    showDialog({ title: 'Error capturing with image', content: `${error}`, type: 'error' });
                });
        })
        .catch((error) => {
            console.error('An error occurred during the image processing:', error);
            showDialog({ title: 'Error capturing with image', content: `${error}`, type: 'error' });
        });
}

async function showCssEditor(customTheme) {
    const element = document.getElementById('btnDeleteTheme');
    if (element) {
        element.remove();
    }
    selectedCustomTheme = customTheme ? customTheme : '';
    const iframe = document.getElementById('cssLeftFrame');
    iframe.src = 'pages/css_editor.html';

    const themeNameInput = document.getElementById('themeNameInput');
    if (selectedCustomTheme) {
        const customThemes = await querySql('SELECT * FROM CustomTheme WHERE id = $1', [selectedCustomTheme]);
        if (customThemes && customThemes.length > 0) {
            themeNameInput.value = customThemes[0].name;
        }
    } else {
        themeNameInput.value = '自定义主题';
    }

    if (selectedCustomTheme) {
        const footer = document.getElementById('footerButtonContainer');
        const btn = document.createElement('button');
        btn.setAttribute('id', 'btnDeleteTheme');
        btn.classList.add('modal__btn', 'modal__btn-delete');
        btn.addEventListener('click', () => deleteCustomTheme());
        btn.innerHTML = '删除';
        footer.insertBefore(btn, footer.firstChild);
    }
    MicroModal.show('modal-css-editor');
    hideThemeOverlay();
}

async function loadCustomThemes() {
    const ul = document.getElementById('gzhThemeSelector');
    if (ul) {
        ul.innerHTML = '';
        builtinThemes.forEach((i) => {
            const li = document.createElement('li');
            li.setAttribute('id', 'gzh_' + i.id);
            if (i.author) {
                li.setAttribute('title', `作者: ${i.author}`);
            }
            const span1 = document.createElement('span');
            span1.innerHTML = i.appName; // Use appName which contains the Chinese name
            li.appendChild(span1);
            // Removed direct author display
            ul.appendChild(li);
        });
        await executeSql(`CREATE TABLE IF NOT EXISTS CustomTheme (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                content TEXT NOT NULL,
                createdAt TEXT NOT NULL
            );
        `);
        const customThemes = await querySql('SELECT * FROM CustomTheme');
        // console.log(customThemes);
        if (customThemes && customThemes.length > 0) {
            customThemes.forEach((i, index) => {
                const li = document.createElement('li');
                li.setAttribute('id', `customTheme${i.id}`);
                const span1 = document.createElement('span');
                span1.innerHTML = `${i.name}`;
                const span2 = document.createElement('span');
                span2.innerHTML = `<svg width="12" height="16" fill="none" xmlns="http://www.w3.org/2000/svg"><use href="#editIcon"></use></svg>`;
                span2.addEventListener('click', () => showCssEditor(`${i.id}`));
                li.appendChild(span1);
                li.appendChild(span2);
                if (index === 0) {
                    li.classList.add('border-li');
                }
                ul.appendChild(li);
            });
            const height = calcHeight(customThemes.length);
            document.getElementById('themeOverlay').setAttribute('style', `height: ${height}px;`);
        } else {
            document.getElementById('themeOverlay').removeAttribute('style');
        }
        const listItems = ul.querySelectorAll('li');
        listItems.forEach((item) => {
            item.addEventListener('click', function () {
                listItems.forEach((li) => li.classList.remove('selected'));
                this.classList.add('selected');
                changeTheme(item.id);
            });
        });
        if (customThemes && customThemes.length < 20) {
            const li = document.createElement('li');
            li.setAttribute('id', 'create-theme');
            li.classList.add('border-li');
            const span1 = document.createElement('span');
            span1.innerHTML = '创建新主题';
            const span2 = document.createElement('span');
            span2.innerHTML = `<svg width="14" height="14" fill="none" xmlns="http://www.w3.org/2000/svg"><use href="#plusIcon"></use></svg>`;
            li.onclick = () => showCssEditor();
            li.style.cursor = 'pointer';
            // 让子元素不阻挡点击事件
            span1.style.pointerEvents = 'none';
            span2.style.pointerEvents = 'none';
            li.appendChild(span1);
            li.appendChild(span2);
            ul.appendChild(li);
        }
    }
}

async function saveCustomTheme() {
    const themeNameInput = document.getElementById('themeNameInput');
    const name = themeNameInput.value || '自定义主题';

    if (selectedCustomTheme) {
        await executeSql('UPDATE CustomTheme SET name = $1, content = $2, createdAt = $3 WHERE id = $4;', [
            name,
            customThemeContent,
            new Date().toISOString(),
            selectedCustomTheme
        ]);
    } else {
        await executeSql('INSERT INTO CustomTheme (name, content, createdAt) VALUES ($1, $2, $3);', [
            name,
            customThemeContent,
            new Date().toISOString()
        ]);
    }
    MicroModal.close('modal-css-editor');
    await loadCustomThemes();
    document.getElementById(selectedTheme).classList.add('selected');
    changeTheme(selectedTheme);
}

async function deleteCustomTheme() {
    if (selectedCustomTheme) {
        await executeSql('DELETE FROM CustomTheme WHERE id = $1;', [selectedCustomTheme]);
    }
    MicroModal.close('modal-css-editor');
    await loadCustomThemes();
    selectedTheme = 'gzh_default';
    document.getElementById(selectedTheme).classList.add('selected');
    changeTheme(selectedTheme);
}

async function loadCustomTheme() {
    if (!selectedCustomTheme) {
        if (selectedTheme) {
            if (selectedTheme.startsWith('customTheme')) {
                const id = selectedTheme.replace('customTheme', '');
                customThemeContent = await getCustomThemeById(id);
            } else {
                const theme = DazhaoStyles.themes[selectedTheme.replace('gzh_', '')];
                customThemeContent = await theme.getCss();
            }
        } else {
            const theme = DazhaoStyles.themes['default'];
            customThemeContent = await theme.getCss();
        }
    }

    const iframe = document.getElementById('cssLeftFrame');
    const iframeWindow = iframe.contentWindow;
    iframeWindow.setContent(customThemeContent);
}

async function getCustomThemeById(id) {
    const customTheme = await querySql('SELECT * FROM CustomTheme WHERE id = $1;', [id]);
    if (customTheme && customTheme.length > 0) {
        return customTheme[0].content;
    }
    return null;
}

async function updateThemePreview() {
    const iframe = document.getElementById('cssRightFrame');
    const iframeWindow = iframe.contentWindow;
    iframeWindow.setCss(customThemeContent);
}

async function openMarkdownFile() {
    const selected = await open({
        multiple: false,
        filters: [
            {
                name: 'Markdown',
                extensions: ['md', 'markdown']
            }
        ]
    });

    if (selected) {
        try {
            const fileContent = await readAsText(selected);
            const iframe = document.getElementById('leftFrame');
            const iframeWindow = iframe.contentWindow;
            iframeWindow.setContent(fileContent);
        } catch (error) {
            console.error('Error reading file:', error);
            showNotification('文件读取失败: ' + error, 'error');
        }
    }
}

async function openCssFile() {
    const selected = await open({
        multiple: false,
        filters: [
            {
                name: 'Stylesheet',
                extensions: ['css']
            }
        ]
    });

    if (selected) {
        try {
            const fileContent = await readAsText(selected);
            const iframe = document.getElementById('cssLeftFrame');
            const iframeWindow = iframe.contentWindow;
            iframeWindow.loadCss(fileContent);
        } catch (error) {
            console.error('Error reading file:', error);
            showNotification('文件读取失败: ' + error, 'error');
        }
    }
}

function calcHeight(customThemeCount) {
    return 240 + Math.min(customThemeCount, 20) * 25;
}

async function saveSettings() {
    const iframe = document.getElementById('settingsFrame');
    await iframe.contentWindow.saveSettings();
    showNotification('保存成功', 'success');
}

function setLastArticle(content) {
    localStorage.setItem('lastArticle', content);
}

// 打开帮助文档
async function openHelp(page = 'index') {
    // 关闭菜单
    hideMenu();

    // 关闭其他可能冲突的弹窗
    const settingsModal = document.getElementById('modal-settings');
    if (settingsModal && settingsModal.classList.contains('is-open')) {
        MicroModal.close('modal-settings');
    }

    const helpModal = document.getElementById('modal-help');
    if (helpModal) {
        MicroModal.show('modal-help', {
            onShow: () => {
                const frame = document.getElementById('helpFrame');
                if (!frame.src.includes('help.html')) {
                    frame.src = 'pages/help.html';
                }

                // 等待 iframe 加载完成后发送页面指令
                const loadHandler = () => {
                    frame.contentWindow.postMessage(
                        {
                            type: 'LOAD_HELP_PAGE',
                            page: page
                        },
                        '*'
                    );
                };

                frame.addEventListener('load', loadHandler, { once: true });

                // 如果已经加载了，直接发送
                if (frame.contentWindow && frame.src.includes('help.html')) {
                    frame.contentWindow.postMessage(
                        {
                            type: 'LOAD_HELP_PAGE',
                            page: page
                        },
                        '*'
                    );
                }
            }
        });
    }
}

// 导出到全局
window.openHelp = openHelp;

async function exportLongImage() {
    // 检查html2canvas是否可用
    if (typeof html2canvas === 'undefined') {
        showNotification('图片导出功能不可用：html2canvas库未加载', 'warning');
        return;
    }

    const iframe = document.getElementById('rightFrame');
    if (!iframe) {
        showNotification('找不到预览内容，无法导出图片', 'warning');
        return;
    }

    const iframeDocument = iframe.contentDocument || iframe.contentWindow.document;
    if (!iframeDocument) {
        showNotification('无法访问预览内容，请检查页面是否完全加载', 'warning');
        return;
    }

    const dazhaoElement = iframeDocument.getElementById('dazhao');
    if (!dazhaoElement) {
        showNotification('找不到预览内容元素，请确保有内容可以导出', 'warning');
        return;
    }

    const clonedDazhao = dazhaoElement.cloneNode(true);
    const images = clonedDazhao.querySelectorAll('img');

    // 简化图片处理：直接使用原图片
    const promises = Array.from(images).map(async (img, index) => {
        try {
            // 跳过图片下载步骤，直接使用原图片
            return Promise.resolve();
        } catch (error) {
            return Promise.resolve(); // 继续处理其他图片
        }
    });
    const elements = clonedDazhao.querySelectorAll('mjx-container');
    elements.forEach((element) => {
        const svg = element.querySelector('svg');
        if (svg) {
            svg.style.width = svg.getAttribute('width');
            svg.style.height = svg.getAttribute('height');
            svg.removeAttribute('width');
            svg.removeAttribute('height');
            const parent = element.parentElement;
            element.remove();
            parent.appendChild(svg);
            if (parent.classList.contains('block-equation')) {
                parent.setAttribute('style', 'text-align: center; margin-bottom: 1rem;');
            }
        }
    });
    Promise.all(promises)
        .then(() => {
            clonedDazhao.classList.add('invisible');
            iframeDocument.body.appendChild(clonedDazhao);

            html2canvas(clonedDazhao, {
                logging: false,
                useCORS: true,
                allowTaint: true
            })
                .then((canvas) => {
                    // 将 Canvas 转换为 JPEG 图像数据
                    canvas.toBlob(
                        async (blob) => {
                            try {
                                const filePath = await save({
                                    filters: [
                                        {
                                            name: 'Image',
                                            extensions: ['jpeg']
                                        }
                                    ]
                                });

                                if (filePath) {
                                    const arrayBuffer = await blob.arrayBuffer();
                                    await writeAsBinary(filePath, arrayBuffer);
                                    showNotification('图片导出成功！', 'success');
                                }
                            } catch (error) {
                                showNotification('保存图片失败: ' + error.message, 'error');
                            }
                        },
                        'image/jpeg',
                        0.9
                    ); // 0.9 表示 JPEG 压缩系数
                    iframeDocument.body.removeChild(clonedDazhao);
                })
                .catch((error) => {
                    iframeDocument.body.removeChild(clonedDazhao);
                    showDialog({ title: 'Error capturing with image', content: `${error}`, type: 'error' });
                });
        })
        .catch((error) => {
            console.error('An error occurred during the image processing:', error);
            showDialog({
                title: 'Error during the image processing',
                content: `${error}`,
                type: 'error'
            });
        });
}

window.exportLongImage = exportLongImage;

async function getContentForXhs(iframeWindow) {
    const content = iframeWindow.getContent();
    const temp = document.createElement('div');
    temp.innerHTML = content;
    const images = temp.querySelectorAll('img');
    images.forEach((img) => img.remove());
    let text = temp.innerText || temp.textContent;
    text = '✨ ' + text.trim();
    text += '\n\n#小红书 #爆款文案 #日常分享 #创作灵感';
    return text;
}

// Ensure DOM is ready before attaching listener
document.addEventListener('DOMContentLoaded', () => {
    const xhsButton = document.getElementById('xhs-button');
    if (xhsButton) {
        xhsButton.addEventListener('click', () => changePlatform('xhs'));
    }
});
