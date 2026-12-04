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
let previewMode = 'desktop_style.css';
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
        const settingsFrame = document.getElementById('settingsFrame');
        const cssLeftFrame = document.getElementById('cssLeftFrame');
        if (
            event.source !== leftFrame?.contentWindow &&
            event.source !== rightFrame?.contentWindow &&
            event.source !== settingsFrame?.contentWindow &&
            event.source !== cssLeftFrame?.contentWindow
        ) {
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
        } else if (event.data.type === 'regenerateSingleImage') {
            handleRegenerateSingleImage(event.data.src, event.data.alt);
        } else if (event.data.type === 'removeSingleImage') {
            handleRemoveSingleImage(event.data.src, event.data.alt);
        } else if (event.data.type === 'inlineAiRewrite') {
            if (typeof window.handleInlineAiRewrite === 'function') {
                window.handleInlineAiRewrite(event.data);
            }
        }
    }
});

function syncMarkdownToLeftAndRight(newMarkdown) {
    content = newMarkdown;
    setLastArticle(content);
    const leftFrame = document.getElementById('leftFrame');
    if (leftFrame && leftFrame.contentWindow) {
        leftFrame.contentWindow.postMessage({ type: 'setContent', value: content }, '*');
    }
    onContentChange();
}
window.syncMarkdownToLeftAndRight = syncMarkdownToLeftAndRight;
window.getEditorMarkdownContent = () => content;
window.getCurrentPlatform = () => platform;
window.changePlatform = changePlatform;
window.getSelectedThemeId = () => selectedTheme;
window.triggerPreviewUpdate = () => onUpdate();

function escapeRegExpStr(str) {
    return String(str || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function getArticleRegenFingerprint(md) {
    const clean = String(md || '').replace(/!\[[^\]]*\]\([^)]+\)/g, '').replace(/\s+/g, '').slice(0, 140);
    let h = 2166136261;
    for (let i = 0; i < clean.length; i++) {
        h ^= clean.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    return 'regen_' + (h >>> 0).toString(36);
}

async function handleRegenerateSingleImage(oldSrc, altText) {
    if (!oldSrc || !window.smartImageGenerator) {
        showNotification('当前环境暂不支持重画图片', 'warning');
        return;
    }
    const fp = getArticleRegenFingerprint(content);
    let regenMap = {};
    try {
        regenMap = JSON.parse(localStorage.getItem('dazhao_article_regen_img_v1') || '{}');
    } catch (e) { regenMap = {}; }
    if (Number(regenMap[fp] || 0) >= 1) {
        showNotification('本篇文章的 AI 重画配图额度已用完（每篇限 1 次），请优先从本地图库替换', 'warning');
        return;
    }

    showNotification('正在重新生成该配图（本篇限 1 次），请稍候...', 'info');
    try {
        const mode = document.getElementById('ai-mode') ? document.getElementById('ai-mode').value : 'medical';
        const isXhs = platform === 'xhs';
        const aspectRatio = isXhs ? '3:4' : '16:9';
        const desc = (altText || '现代干净的公众号配图').trim();
        const newUrl = await window.smartImageGenerator.getRelatedImage(
            desc,
            Math.floor(Math.random() * 4),
            desc,
            mode,
            ['dashscope'],
            '',
            null,
            aspectRatio
        );
        if (!newUrl || newUrl.startsWith('data:image/svg+xml')) {
            showNotification('重画失败，请检查 AI 配图密钥或网络状态', 'error');
            return;
        }
        const safeNewUrl = newUrl.trim().replace(/^http:\/\//, 'https://');
        const httpAlt = oldSrc.replace(/^https:\/\//, 'http://');
        const httpsAlt = oldSrc.replace(/^http:\/\//, 'https://');
        let updated = content;
        if (updated.includes(oldSrc)) {
            updated = updated.replace(oldSrc, safeNewUrl);
        } else if (updated.includes(httpsAlt)) {
            updated = updated.replace(httpsAlt, safeNewUrl);
        } else if (updated.includes(httpAlt)) {
            updated = updated.replace(httpAlt, safeNewUrl);
        }
        if (updated !== content) {
            regenMap[fp] = (Number(regenMap[fp]) || 0) + 1;
            const ks = Object.keys(regenMap);
            if (ks.length > 80) delete regenMap[ks[0]];
            try { localStorage.setItem('dazhao_article_regen_img_v1', JSON.stringify(regenMap)); } catch (e) { /* ignore */ }
            syncMarkdownToLeftAndRight(updated);
            showNotification('已为您替换为全新生成的配图（本篇重画次数 1/1 已用完）', 'success');
        } else {
            showNotification('未在正文中定位到原图链接，无法自动替换', 'warning');
        }
    } catch (err) {
        showNotification('重画图片失败: ' + err.message, 'error');
    }
}

function handleRemoveSingleImage(oldSrc) {
    if (!oldSrc || !content) return;
    const candidates = [oldSrc, oldSrc.replace(/^https:\/\//, 'http://'), oldSrc.replace(/^http:\/\//, 'https://')];
    let updated = content;
    for (const url of candidates) {
        const re = new RegExp(`!\\[[^\\]]*\\]\\(${escapeRegExpStr(url)}\\)[ \\t]*\\r?\\n?`, 'g');
        if (re.test(updated)) {
            updated = updated.replace(re, '');
            break;
        }
    }
    if (updated !== content) {
        syncMarkdownToLeftAndRight(updated);
        showNotification('已移除该配图', 'info');
    }
}

function getLastArticleStorageKey(profileId) {
    const activeId = profileId || localStorage.getItem('active_hospital_profile_id') || 'default';
    return `lastArticle_${activeId}`;
}

function getScopedLastArticle(profileId) {
    const activeId = profileId || localStorage.getItem('active_hospital_profile_id') || 'default';
    let saved = localStorage.getItem(getLastArticleStorageKey(activeId));
    if (saved === null && activeId === 'default') {
        saved = localStorage.getItem('lastArticle');
    }
    return saved;
}

let currentEditorProfileId = localStorage.getItem('active_hospital_profile_id') || 'default';

async function load() {
    if (leftReady && rightReady) {
        try {
            currentEditorProfileId = localStorage.getItem('active_hospital_profile_id') || 'default';
            let lastArticle = getScopedLastArticle(currentEditorProfileId);

            // 🔥 内容安全性防御：如果检测到内容被 HTML 源码污染（套娃时残留），自动强制恢复
            if (lastArticle && (lastArticle.trim().startsWith('<!doctype') || lastArticle.trim().startsWith('<!DOCTYPE') || lastArticle.trim().startsWith('<html'))) {
                console.warn('检测到编辑器内容被非预期的 HTML 源码污染，已自动恢复默认文档。');
                lastArticle = null;
                localStorage.removeItem(getLastArticleStorageKey(currentEditorProfileId));
                if (currentEditorProfileId === 'default') {
                    localStorage.removeItem('lastArticle');
                }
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

            // 🎯 初始化配图优先级卡片交互
            const priorityCards = document.querySelectorAll('.priority-card');
            if (priorityCards.length > 0) {
                let selectedOrder = [];

                // 从localStorage恢复已保存的优先级
                const savedPriority = localStorage.getItem('image_priority_order');
                if (savedPriority) {
                    try {
                        selectedOrder = JSON.parse(savedPriority);
                        // 恢复UI状态
                        selectedOrder.forEach((source, index) => {
                            const card = document.querySelector(`.priority-card[data-source="${source}"]`);
                            if (card) {
                                card.style.borderColor = '#18181b';
                                card.style.background = '#f4f4f2';
                                card.style.color = '#18181b';
                                const badge = card.querySelector('.card-badge');
                                badge.textContent = index + 1;
                                badge.style.display = 'block';
                            }
                        });
                    } catch (e) {
                        console.error('❌ 恢复配图优先级失败', e);
                    }
                } else {
                    // 默认选中本地、Unsplash、AI
                    selectedOrder = ['local', 'unsplash', 'dashscope'];
                    localStorage.setItem('image_priority_order', JSON.stringify(selectedOrder));
                    selectedOrder.forEach((source, index) => {
                        const card = document.querySelector(`.priority-card[data-source="${source}"]`);
                        if (card) {
                            card.style.borderColor = '#18181b';
                            card.style.background = '#f4f4f2';
                            card.style.color = '#18181b';
                            const badge = card.querySelector('.card-badge');
                            badge.textContent = index + 1;
                            badge.style.display = 'block';
                        }
                    });
                }

                // 绑定点击事件
                priorityCards.forEach(card => {
                    card.addEventListener('click', () => {
                        const source = card.dataset.source;
                        const badge = card.querySelector('.card-badge');
                        const currentIndex = selectedOrder.indexOf(source);

                        if (currentIndex > -1) {
                            // 已选中 -> 取消选中
                            selectedOrder.splice(currentIndex, 1);
                            card.style.borderColor = 'rgba(24, 24, 27, 0.1)';
                            card.style.background = '#ffffff';
                            card.style.color = '#52525b';
                            badge.style.display = 'none';
                        } else {
                            // 未选中 -> 选中
                            selectedOrder.push(source);
                            card.style.borderColor = '#18181b';
                            card.style.background = '#f4f4f2';
                            card.style.color = '#18181b';
                            badge.textContent = selectedOrder.length;
                            badge.style.display = 'block';
                        }

                        // 更新所有已选卡片的序号
                        selectedOrder.forEach((s, idx) => {
                            const c = document.querySelector(`.priority-card[data-source="${s}"]`);
                            if (c) {
                                const b = c.querySelector('.card-badge');
                                b.textContent = idx + 1;
                            }
                        });

                        // 保存到localStorage
                        localStorage.setItem('image_priority_order', JSON.stringify(selectedOrder));
                        console.log('📌 [配图优先级] 已更新为:', selectedOrder);
                    });
                });

                // 🎯 智能配图开关联动
                const autoImageToggle = document.getElementById('auto-image-enabled');
                if (autoImageToggle) {
                    const updateCardsState = (enabled) => {
                        priorityCards.forEach(card => {
                            if (!enabled) {
                                card.style.opacity = '0.4';
                                card.style.pointerEvents = 'none';
                            } else {
                                card.style.opacity = '1';
                                card.style.pointerEvents = 'auto';
                            }
                        });
                    };
                    updateCardsState(autoImageToggle.checked);
                    autoImageToggle.addEventListener('change', (e) => {
                        updateCardsState(e.target.checked);
                    });
                }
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
        const accentColor = typeof window.getThemeAccentColor === 'function'
            ? window.getThemeAccentColor(selectedTheme)
            : '';
        const message = {
            type: 'onUpdate',
            highlightCss: codeblockSettings.hightlightTheme,
            previewMode: previewMode,
            themeValue: customThemeContent,
            accentColor: accentColor,
            codeblockSettings: codeblockSettings,
            paragraphSettings: platform === 'gzh' ? paragraphSettings : null
        };
        iframe.contentWindow.postMessage(message, '*');
    }
    if (typeof window.syncThemeAccentPaletteUI === 'function') {
        window.syncThemeAccentPaletteUI();
    }
}

function updateEditorStatusBar() {
    try {
        const text = typeof content === 'string' ? content : '';
        const pureText = text
            .replace(/!\[[^\]]*\]\([^)]+\)/g, '')
            .replace(/```[\s\S]*?```/g, '')
            .replace(/[#>*`~\-\[\]()_]/g, '')
            .replace(/\s+/g, '');
        const wordCount = pureText.length;
        const imgMatches = text.match(/!\[[^\]]*\]\([^)]+\)/g);
        const imgCount = imgMatches ? imgMatches.length : 0;
        const readMins = Math.max(1, Math.ceil(wordCount / 400));

        const wcEl = document.getElementById('status-word-count');
        const icEl = document.getElementById('status-img-count');
        const rtEl = document.getElementById('status-read-time');
        const tnEl = document.getElementById('status-theme-name');
        const aiEl = document.getElementById('status-ai-engine');

        if (wcEl) wcEl.textContent = `字数 ${wordCount}`;
        if (icEl) icEl.textContent = `配图 ${imgCount} 张`;
        if (rtEl) rtEl.textContent = `约 ${readMins} 分钟阅读`;

        if (tnEl) {
            const curPlatform = typeof window.getCurrentPlatform === 'function'
                ? window.getCurrentPlatform()
                : (typeof platform === 'string' ? platform : 'gzh');
            if (['xhs', 'xiaolvshu', 'douyin'].includes(curPlatform)) {
                let skinLabel = typeof window.getCurrentCardFeedSkinLabel === 'function'
                    ? window.getCurrentCardFeedSkinLabel()
                    : '';
                if (!skinLabel) {
                    const activePill = document.querySelector('#cf-skin-pills .cf-pill.active');
                    skinLabel = activePill ? activePill.textContent.trim() : '备忘录';
                }
                tnEl.textContent = `贴图风格：${skinLabel}`;
            } else {
                let label = '';
                const curTheme = typeof selectedTheme === 'string' ? selectedTheme : '';
                if (curTheme) {
                    if (curTheme.startsWith('customTheme')) {
                        const selectedLi = document.querySelector('#gzhThemeSelector li.selected');
                        if (selectedLi) {
                            label = selectedLi.textContent.replace(/✕/g, '').trim();
                        } else {
                            try {
                                const cid = curTheme.replace('customTheme', '');
                                const list = JSON.parse(localStorage.getItem('customThemes') || '[]');
                                const hit = Array.isArray(list) ? list.find((t) => String(t.id) === String(cid)) : null;
                                if (hit && hit.name) label = hit.name;
                            } catch (e) { /* ignore */ }
                        }
                    } else if (typeof DazhaoStyles !== 'undefined') {
                        const prefix = (typeof platform === 'string' ? platform : 'gzh') + '_';
                        const baseId = curTheme.startsWith(prefix) ? curTheme.slice(prefix.length) : curTheme.replace(/^(?:gzh|zhihu|toutiao|xhs|medium|juejin)_/, '');
                        const themeObj = DazhaoStyles.themes?.[baseId] || DazhaoStyles.otherThemes?.[curTheme];
                        if (themeObj) {
                            label = themeObj.appName || themeObj.name || '';
                        }
                    }
                }
                if (!label) {
                    const selectedLi = document.querySelector('#gzhThemeSelector li.selected');
                    label = selectedLi ? selectedLi.textContent.replace(/✕/g, '').trim() : '';
                }
                tnEl.textContent = label ? `主题：${label}` : '主题：默认';
            }
        }

        if (aiEl) {
            const savedAi = JSON.parse(localStorage.getItem('ai_writer_settings') || '{}');
            const nameMap = {
                custom: 'GPT / Gemini',
                deepseek: 'DeepSeek',
                tongyi: '通义千问',
                zhipu: '智谱清言'
            };
            const pName = nameMap[savedAi.provider] || '未配置 AI';
            if (!savedAi.apiKey) {
                aiEl.innerHTML = `<span class="status-dot"></span>AI：未配置密钥`;
            } else if (savedAi.provider === 'custom') {
                const st = window._molaHostOnlineState;
                if (st === true) {
                    aiEl.innerHTML = `<span class="status-dot online"></span>AI：${pName}（在线）`;
                } else if (st === false) {
                    aiEl.innerHTML = `<span class="status-dot offline"></span>AI 主机离线（点击重测）`;
                } else {
                    aiEl.innerHTML = `<span class="status-dot"></span>AI：${pName}（检测中…）`;
                }
            } else {
                aiEl.innerHTML = `<span class="status-dot online"></span>AI：${pName}`;
            }
            aiEl.title = '点击重新检测模型网关在线状态';
            aiEl.onclick = () => checkAiGatewayHealth(true);
        }
    } catch (e) {
        // 忽略状态栏统计异常
    }
}

async function checkAiGatewayHealth(showToast = false) {
    try {
        const savedAi = JSON.parse(localStorage.getItem('ai_writer_settings') || '{}');
        if (savedAi.provider !== 'custom' || !savedAi.apiKey) {
            window._molaHostOnlineState = null;
            updateEditorStatusBar();
            return;
        }
        const base = (savedAi.baseUrl || 'https://mlc.ylglxt.cn/api/llm/v1').trim().replace(/\/+$/, '');
        const modelsUrl = /\/v\d+(?:alpha|beta)?$/i.test(base) ? `${base}/models` : `${base}/v1/models`;
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 5000);
        try {
            const res = await fetch(modelsUrl, {
                method: 'GET',
                headers: { Authorization: `Bearer ${savedAi.apiKey.trim()}` },
                signal: controller.signal
            });
            clearTimeout(timer);
            window._molaHostOnlineState = res.ok;
            if (showToast) {
                showNotification(
                    res.ok ? '模型网关在线，连接正常' : '模型网关鉴权异常，请检查团队密钥',
                    res.ok ? 'success' : 'error'
                );
            }
        } catch (err) {
            clearTimeout(timer);
            window._molaHostOnlineState = false;
            if (showToast) {
                showNotification('模型主机暂未开启或网络不通，请联系管理员', 'warning');
            }
        }
        updateEditorStatusBar();
    } catch (e) {
        // 忽略探测异常
    }
}

setTimeout(() => {
    updateEditorStatusBar();
    checkAiGatewayHealth(false);
}, 1200);

async function onContentChange() {
    updateEditorStatusBar();
    if (typeof window.onMarkdownContentUpdatedForPlatform === 'function') {
        window.onMarkdownContentUpdatedForPlatform(content);
    }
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

async function changePlatform(selectedPlatform, options = {}) {
    hideMenu();
    hideThemeOverlay();

    const prevPlatform = platform;

    // 同步顶栏平台胶囊高亮状态
    document.querySelectorAll('.platform-selector .platform-btn').forEach((btn) => {
        btn.classList.toggle('active', btn.id === `${selectedPlatform}-button`);
    });

    const isGzh = selectedPlatform === 'gzh';
    const isCardPlatform = ['xhs', 'xiaolvshu', 'douyin'].includes(selectedPlatform);
    // 贴图号平台无富文本主题且右侧已自带图文分离发稿台，隐藏重复的侧栏按钮；切回公众号/知乎/头条自动恢复
    const themeBtn = document.getElementById('gzhThemeButton');
    const previewBtn = document.getElementById('previewModeButton');
    const footnoteBtn = document.getElementById('footnoteButton');
    const publishKitBtn = document.getElementById('publishKitButton');
    if (themeBtn) themeBtn.style.display = isCardPlatform ? 'none' : '';
    if (previewBtn) previewBtn.style.display = isCardPlatform ? 'none' : '';
    if (footnoteBtn) footnoteBtn.style.display = isCardPlatform ? 'none' : '';
    if (publishKitBtn) publishKitBtn.style.display = isCardPlatform ? 'none' : '';
    document.getElementById('exportImageButton').style.display = isGzh ? '' : 'none';
    document.getElementById('pushDraftButton').style.display = isGzh ? '' : 'none';

    platform = selectedPlatform;

    // 多平台独立稿件切换：保存旧平台内容，切入新平台专属稿（若未单独改写则通用展示主稿）
    if (typeof window.handlePlatformSwitchDraft === 'function') {
        window.handlePlatformSwitchDraft(prevPlatform, selectedPlatform);
    }

    // 贴图号平台自动切换右侧为「上图下文分离工作台」，其余平台恢复富文本主题预览
    if (typeof window.syncRightPaneForPlatform === 'function') {
        window.syncRightPaneForPlatform(selectedPlatform);
    }

    // 仅在富文本平台下自动调整手机/宽屏视口
    if (!isCardPlatform && previewMode !== 'desktop_style.css') {
        previewMode = 'desktop_style.css';
        if (previewBtn) {
            const useEl = previewBtn.querySelector('use');
            if (useEl) useEl.setAttribute('href', '#mobileIcon');
        }
    }

    // 同步 AI 创作弹窗中的选中平台
    const aiPlatItem = document.querySelector(`#modal-ai-writer .platform-item[data-platform="${selectedPlatform}"]`);
    if (aiPlatItem && typeof window.selectPlatform === 'function') {
        window.selectPlatform(selectedPlatform, aiPlatItem);
    }

    const platformToastMap = {
        gzh: '已切换至「微信公众号」：12 套富文本主题 + 2.35:1 封面 + 草稿箱推送',
        toutiao: '已切换至「今日头条」：16:9 封面与头条排版复制（独立版本互不影响）',
        zhihu: '已切换至「知乎」：防盗链全样式复制与 16:9 专栏头图（独立版本互不影响）',
        xhs: '已切换至「贴图号（小红书 / 微信小绿书 / 抖音图文通用）」：图文分离发稿，独立保存不影响公众号原稿',
        xiaolvshu: '已切换至「微信小绿书」：右侧已切为「图文分离发稿台」，独立保存不影响公众号原稿',
        douyin: '已切换至「抖音图文」：右侧已切为「图文分离发稿台」，独立保存不影响公众号原稿'
    };
    if (!options.silent && typeof showNotification === 'function' && platformToastMap[selectedPlatform]) {
        showNotification(platformToastMap[selectedPlatform], 'info');
    }

    // 重新加载主题列表以适配新平台的前缀 (如 zhihu_dazhao-tech)
    await loadCustomThemes();
    let themeToSet = platform === 'gzh' ? 'gzh_dazhao-tech' : platform + '_default'; // 智能回退策略
    if (platform === 'gzh') {
        let gzhTheme = localStorage.getItem('gzhTheme');
        if (gzhTheme) {
            themeToSet = gzhTheme;
        } else {
            themeToSet = 'gzh_dazhao-tech';
        }
    } else {
        // 尝试读取该平台的最后使用主题，如果存在则优先使用
        const lastTheme = localStorage.getItem(platform + 'Theme');
        if (lastTheme) {
            themeToSet = lastTheme;
        }
    }
    changeTheme(themeToSet);
}
window.changePlatform = changePlatform;

async function onCopy(button) {
    // 贴图号平台直接复制纯净无图纯文案（不含 HTML 富文本与图片链接）
    if (['xhs', 'xiaolvshu', 'douyin'].includes(platform) && typeof window.copyCardFeedFullPlainText === 'function') {
        await window.copyCardFeedFullPlainText();
        return;
    }
    const iframe = document.getElementById('rightFrame');
    const iframeWindow = iframe.contentWindow;
    let htmlValue = '';
    if (platform === 'gzh') {
        htmlValue = await iframeWindow.getContentForGzh();
    } else if (platform === 'zhihu') {
        // HIVE 2.0: 知乎全样式复制
        htmlValue = await iframeWindow.getContentWithMathImg(true);
    } else if (platform === 'juejin') {
        htmlValue = iframeWindow.getPostprocessMarkdown();
    } else if (platform === 'medium') {
        htmlValue = iframeWindow.getContentForMedium();
    } else if (platform === 'xhs' || platform === 'xiaolvshu' || platform === 'douyin') {
        htmlValue = await getContentForXhs(iframeWindow);
    } else {
        // 其他平台 (如头条) 也尝试带样式复制，增强兼容性
        htmlValue = await iframeWindow.getContentForGzh();
    }
    // === Auto Anti-Hotlinking (防盗链自动代理) ===
    // 如果不是公众号平台，且内容包含微信图床链接，则自动包裹防盗链代理
    if (platform !== 'gzh' && htmlValue) {
        // 目标格式: https://read.html5.qq.com/image?src=forum&q=5&r=0&imgflag=7&imageUrl=[URL]
        const proxyBase = 'https://read.html5.qq.com/image?src=forum&q=5&r=0&imgflag=7&imageUrl=';

        // 1. 处理 HTML 中的 src (针对 img 标签)
        // 使用正则全局替换，比 DOM 解析更通用（同时覆盖 HTML 和 Markdown 中的 URL）
        // 匹配 mmbiz.qpic.cn 的链接，注意不要重复包裹
        htmlValue = htmlValue.replace(/https?:\/\/mmbiz\.qpic\.cn\/[^\s"'<>\)]+/g, (match) => {
            // 如果已经被包裹，则跳过
            if (htmlValue.includes(proxyBase + match) || htmlValue.includes(encodeURIComponent(match))) {
                return match;
            }
            return proxyBase + match;
        });

        console.log(`🛡️ 已启用防盗链代理，目标平台: ${platform}`);
    }

    // console.log(htmlValue);
    if (platform === 'juejin' || platform === 'xhs' || platform === 'xiaolvshu' || platform === 'douyin') {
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

async function displayThemeOverlay(e) {
    if (e && typeof e.stopPropagation === 'function') {
        e.stopPropagation();
    }
    const themeOverlay = document.getElementById('themeOverlay');
    if (!themeOverlay) return;

    const ul = document.getElementById('gzhThemeSelector');
    if (ul && ul.children.length === 0) {
        await loadCustomThemes();
    }

    const isVisible = themeOverlay.style.display === 'block' || themeOverlay.style.display === 'flex' || themeOverlay.classList.contains('active');
    if (isVisible) {
        themeOverlay.style.display = 'none';
        themeOverlay.classList.remove('active');
    } else {
        themeOverlay.style.display = 'flex';
        themeOverlay.classList.add('active');
    }
}

function hideThemeOverlay() {
    const themeOverlay = document.getElementById('themeOverlay');
    if (themeOverlay) {
        themeOverlay.style.display = 'none';
        themeOverlay.classList.remove('active');
    }
}

function hideMenu() {
    const themeOverlay = document.getElementById('dropdown');
    if (themeOverlay) themeOverlay.style.display = 'none';
    const mainMenu = document.getElementById('mainMenu');
    if (mainMenu) mainMenu.style.display = 'none';
    const topbarProfileDropdown = document.getElementById('topbar-profile-dropdown');
    if (topbarProfileDropdown) topbarProfileDropdown.style.display = 'none';
}

async function changeTheme(theme) {
    selectedTheme = theme;
    if (selectedTheme.startsWith('customTheme')) {
        const id = selectedTheme.replace('customTheme', '');
        customThemeContent = await getCustomThemeById(id);
    } else {
        // HIVE 2.0: 增强型主题识别逻辑
        const prefix = platform + '_';
        const baseId = selectedTheme.startsWith(prefix) ? selectedTheme.replace(prefix, '') : selectedTheme;

        // 1. 优先尝试从平台专有主题库中寻找 (otherThemes)
        let themeObj = platform === 'gzh' ? null : DazhaoStyles.otherThemes[selectedTheme];

        // 2. 如果没找到，尝试在通用主题库中寻找 (themes)
        if (!themeObj) {
            themeObj = DazhaoStyles.themes[baseId];
        }

        // 3. 针对非 GZH 平台，如果还是没找到，回退到平台默认版
        if (!themeObj && platform !== 'gzh') {
            themeObj = DazhaoStyles.otherThemes[platform + '_default'];
        }

        if (themeObj) {
            customThemeContent = await themeObj.getCss();
        } else {
            // 最终保底：大招科技通用版
            console.warn('主题完全不匹配，回退到通用科技蓝:', selectedTheme);
            const defaultTheme = DazhaoStyles.themes['dazhao-tech'];
            customThemeContent = await defaultTheme.getCss();
        }
    }
    const iframe = document.getElementById('rightFrame');
    if (iframe) {
        const highlightTheme = platform === 'gzh' ? codeblockSettings.hightlightTheme : 'github';
        const accentColor = typeof window.getThemeAccentColor === 'function'
            ? window.getThemeAccentColor(selectedTheme)
            : '';
        const message = {
            type: 'onUpdate',
            content: content,
            highlightCss: highlightTheme,
            themeValue: customThemeContent,
            accentColor: accentColor,
            codeblockSettings: platform === 'gzh' ? codeblockSettings : defaultCodeblockSettings,
            paragraphSettings: platform === 'gzh' ? paragraphSettings : null
        };
        iframe.contentWindow.postMessage(message, '*');
    }
    if (typeof window.syncThemeAccentPaletteUI === 'function') {
        window.syncThemeAccentPaletteUI();
    }
    if (platform === 'gzh') {
        localStorage.setItem('gzhTheme', selectedTheme);
    }
    updateEditorStatusBar();
}

function showMoreMenu(e) {
    const evt = e || window.event;
    if (evt && typeof evt.stopPropagation === 'function') evt.stopPropagation();
    const dropdown = document.getElementById('dropdown');
    if (!dropdown) return;
    const willOpen = dropdown.style.display !== 'block';
    hideMenu();
    hideThemeOverlay();
    if (willOpen) {
        dropdown.style.display = 'block';
    }
}

function showMainMenu(e) {
    const evt = e || window.event;
    if (evt && typeof evt.stopPropagation === 'function') evt.stopPropagation();
    const dropdown = document.getElementById('mainMenu');
    if (!dropdown) return;
    const willOpen = dropdown.style.display !== 'block';
    hideMenu();
    hideThemeOverlay();
    if (willOpen) {
        dropdown.style.display = 'block';
    }
}

// 点击页面任意空白处、点击编辑/预览 iframe 内部、或按 Esc 时，自动折叠顶栏下拉菜单
(function initAutoCloseMenus() {
    const isMenuOpen = () => {
        const d1 = document.getElementById('dropdown');
        const d2 = document.getElementById('mainMenu');
        const d3 = document.getElementById('topbar-profile-dropdown');
        return (
            (d1 && d1.style.display === 'block') ||
            (d2 && d2.style.display === 'block') ||
            (d3 && d3.style.display === 'block')
        );
    };

    document.addEventListener('mousedown', (e) => {
        if (!isMenuOpen()) return;
        const target = e.target;
        const insideMore = target.closest && (target.closest('#dropdown') || target.closest('#more-button'));
        const insideMain = target.closest && target.closest('#mainMenu');
        const insideProfile = target.closest && (target.closest('#topbar-profile-dropdown') || target.closest('#topbar-profile-btn'));
        if (!insideMore && !insideMain && !insideProfile) {
            hideMenu();
        }
    });

    // 点选下拉菜单内的任意项后自动收起
    ['dropdown', 'mainMenu'].forEach((id) => {
        const el = document.getElementById(id);
        if (el) {
            el.addEventListener('click', (e) => {
                if (e.target && e.target.closest && e.target.closest('a, button')) {
                    setTimeout(hideMenu, 0);
                }
            });
        }
    });

    // 点击同源 iframe（左侧编辑区 / 右侧预览区）或窗口失焦时自动收起
    window.addEventListener('blur', () => {
        if (isMenuOpen()) hideMenu();
    });
    const bindIframeClose = (frameId) => {
        const frame = document.getElementById(frameId);
        if (!frame) return;
        const attach = () => {
            try {
                const doc = frame.contentDocument || frame.contentWindow?.document;
                if (doc && !doc.__dazhaoMenuCloseBound) {
                    doc.__dazhaoMenuCloseBound = true;
                    doc.addEventListener('mousedown', () => {
                        if (isMenuOpen()) hideMenu();
                    });
                }
            } catch (_) { /* ignore cross-origin */ }
        };
        frame.addEventListener('load', attach);
        attach();
    };
    window.addEventListener('DOMContentLoaded', () => {
        bindIframeClose('leftFrame');
        bindIframeClose('rightFrame');
    });
    bindIframeClose('leftFrame');
    bindIframeClose('rightFrame');

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && isMenuOpen()) {
            hideMenu();
        }
    });
})();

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

function getHiddenThemes() {
    try {
        return JSON.parse(localStorage.getItem('dazhao_hidden_themes') || '[]');
    } catch {
        return [];
    }
}

function saveHiddenThemes(hiddenArr) {
    localStorage.setItem('dazhao_hidden_themes', JSON.stringify(hiddenArr));
}

function hideBuiltinTheme(themeId, e) {
    if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
    const hidden = getHiddenThemes();
    if (!hidden.includes(themeId)) {
        hidden.push(themeId);
        saveHiddenThemes(hidden);
    }
    loadCustomThemes();
}

function resetHiddenThemes(e) {
    if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
    saveHiddenThemes([]);
    loadCustomThemes();
}

async function showBuiltinThemeEditor(themeId, e) {
    if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
    const themeObj = DazhaoStyles.themes[themeId];
    if (themeObj) {
        customThemeContent = await themeObj.getCss();
    }
    showCssEditor();
    const themeNameInput = document.getElementById('themeNameInput');
    if (themeNameInput && themeObj) {
        themeNameInput.value = `${themeObj.appName || themeObj.name || '主题'} (副本)`;
    }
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
    if (!ul) return;

    ul.innerHTML = '';

    const themesToRender = (typeof DazhaoStyles !== 'undefined' && typeof DazhaoStyles.getAllThemes === 'function')
        ? DazhaoStyles.getAllThemes()
        : builtinThemes;

    // 系统主题全部常驻，不可删除
    const visibleBuiltin = themesToRender;

    const themeSwatchMap = {
        'gallery-mono': 'linear-gradient(135deg, #111111 50%, #f4f4f5 50%)',
        default: 'linear-gradient(135deg, #334155 50%, #f1f5f9 50%)',
        'medical-pro': 'linear-gradient(135deg, #1d4ed8 50%, #eff6ff 50%)',
        editorial: 'linear-gradient(135deg, #18181b 50%, #0f766e 50%)',
        'warm-care': 'linear-gradient(135deg, #d97706 50%, #fffbeb 50%)',
        'bamboo-zen': 'linear-gradient(135deg, #2d6a4f 50%, #f4faf6 50%)',
        'dazhao-tech': 'linear-gradient(135deg, #0891b2 50%, #ecfeff 50%)',
        tcm: 'linear-gradient(135deg, #8c2420 50%, #fcf8f2 50%)',
        gynecology: 'linear-gradient(135deg, #b85b74 50%, #fff8f9 50%)',
        'luxury-gold': 'linear-gradient(135deg, #18181b 50%, #d4af37 50%)',
        'neo-brutal': 'linear-gradient(135deg, #18181b 50%, #fef08a 50%)',
        'aurora-glass': 'linear-gradient(135deg, #6366f1 50%, #c084fc 50%)'
    };

    // === 层级 1：系统预设主题（默认常驻，不可删除） ===
    const recommendedThemeIds = new Set(['medical-pro', 'gallery-mono', 'editorial', 'gynecology', 'tcm']);
    const sysHeader = document.createElement('li');
    sysHeader.className = 'theme-group-header';
    sysHeader.innerHTML = `<span>系统预设（${visibleBuiltin.length}）</span><span class="theme-group-arrow">▾</span>`;
    ul.appendChild(sysHeader);

    const sysItems = [];
    visibleBuiltin.forEach((i) => {
        const li = document.createElement('li');
        li.className = 'theme-group-item theme-group-sys';
        li.setAttribute('id', platform + '_' + i.id);

        if (i.description) {
            li.setAttribute('title', i.description);
        }

        const span1 = document.createElement('span');
        span1.className = 'theme-label-wrap';
        const dot = document.createElement('span');
        dot.className = 'theme-color-dot';
        dot.style.background = themeSwatchMap[i.id] || 'linear-gradient(135deg, #18181b 50%, #f4f4f2 50%)';
        const textNode = document.createElement('span');
        textNode.textContent = i.appName;
        span1.appendChild(dot);
        span1.appendChild(textNode);
        if (recommendedThemeIds.has(i.id)) {
            const recBadge = document.createElement('span');
            recBadge.className = 'theme-rec-badge';
            recBadge.textContent = '推荐';
            span1.appendChild(recBadge);
        }
        li.appendChild(span1);

        // 系统主题不可删除，仅保留「基于此副本编辑」入口
        const actionsDiv = document.createElement('div');
        actionsDiv.className = 'theme-actions';
        const editBtn = document.createElement('span');
        editBtn.innerHTML = `<svg width="12" height="14" fill="none" xmlns="http://www.w3.org/2000/svg"><use href="#editIcon"></use></svg>`;
        editBtn.title = '基于此主题复制为自定义主题';
        editBtn.style.cursor = 'pointer';
        editBtn.onclick = (e) => showBuiltinThemeEditor(i.id, e);
        actionsDiv.appendChild(editBtn);

        li.appendChild(actionsDiv);
        ul.appendChild(li);
        sysItems.push(li);
    });

    sysHeader.addEventListener('click', (e) => {
        e.stopPropagation();
        const collapsed = sysHeader.classList.toggle('collapsed');
        const arrow = sysHeader.querySelector('.theme-group-arrow');
        if (arrow) arrow.textContent = collapsed ? '▸' : '▾';
        sysItems.forEach((el) => {
            el.style.display = collapsed ? 'none' : '';
        });
    });

    await executeSql(`CREATE TABLE IF NOT EXISTS CustomTheme (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            content TEXT NOT NULL,
            createdAt TEXT NOT NULL
        );
    `);

    // 自动清理之前遗留的空白/模板占位记录
    await executeSql(`DELETE FROM CustomTheme WHERE content IS NULL OR content = '' OR (name = '自定义主题' AND content LIKE '%欢迎使用%');`);
    const customThemes = (await querySql('SELECT * FROM CustomTheme')) || [];

    // === 层级 2：我的自定义主题 ===
    const customHeader = document.createElement('li');
    customHeader.className = 'theme-group-header theme-group-header-custom';
    customHeader.innerHTML = `<span>我的主题（${customThemes.length}）</span><span class="theme-group-arrow">▾</span>`;
    ul.appendChild(customHeader);

    const customItems = [];
    if (customThemes.length > 0) {
        customThemes.forEach((i) => {
            const li = document.createElement('li');
            li.className = 'theme-group-item theme-group-custom';
            li.setAttribute('id', `customTheme${i.id}`);

            const span1 = document.createElement('span');
            span1.className = 'theme-label-wrap';
            const dot = document.createElement('span');
            dot.className = 'theme-color-dot';
            dot.style.background = 'linear-gradient(135deg, #18181b 50%, #e4e4e7 50%)';
            const textNode = document.createElement('span');
            textNode.textContent = i.name;
            span1.appendChild(dot);
            span1.appendChild(textNode);

            const span2Div = document.createElement('div');
            span2Div.className = 'theme-actions';
            const span2 = document.createElement('span');
            span2.innerHTML = `<svg width="12" height="16" fill="none" xmlns="http://www.w3.org/2000/svg"><use href="#editIcon"></use></svg>`;
            span2.title = '编辑自定义主题';
            span2.addEventListener('click', (e) => {
                if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
                showCssEditor(`${i.id}`);
            });
            span2Div.appendChild(span2);

            li.appendChild(span1);
            li.appendChild(span2Div);
            ul.appendChild(li);
            customItems.push(li);
        });
    }

    document.getElementById('themeOverlay').style.height = '';

    // 绑定选定主题事件
    const listItems = ul.querySelectorAll('li.theme-group-item');
    listItems.forEach((item) => {
        item.addEventListener('click', function () {
            listItems.forEach((li) => li.classList.remove('selected'));
            this.classList.add('selected');
            changeTheme(item.id);
            hideThemeOverlay();
        });
    });

    // 新建自定义主题按钮放在「我的主题」层级底部
    if (customThemes.length < 10) {
        const li = document.createElement('li');
        li.setAttribute('id', 'create-theme');
        li.className = 'theme-create-item';

        const span1 = document.createElement('span');
        span1.innerHTML = '+ 新建自定义主题';
        span1.style.color = '#18181b';
        span1.style.fontWeight = '600';

        li.onclick = (e) => {
            if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
            showCssEditor();
        };
        li.style.cursor = 'pointer';
        span1.style.pointerEvents = 'none';
        li.appendChild(span1);
        ul.appendChild(li);
        customItems.push(li);
    }

    customHeader.addEventListener('click', (e) => {
        e.stopPropagation();
        const collapsed = customHeader.classList.toggle('collapsed');
        const arrow = customHeader.querySelector('.theme-group-arrow');
        if (arrow) arrow.textContent = collapsed ? '▸' : '▾';
        customItems.forEach((el) => {
            el.style.display = collapsed ? 'none' : '';
        });
    });

    // 兼容清理：不再显示隐藏主题还原按钮
    if (false) {
        const resetLi = document.createElement('li');
        resetLi.setAttribute('id', 'reset-theme');
        resetLi.style.paddingTop = '4px';

        const spanReset = document.createElement('span');
        spanReset.innerHTML = '恢复全部内置主题';
        spanReset.style.color = '#64748b';
        spanReset.style.fontSize = '12px';

        resetLi.onclick = (e) => resetHiddenThemes(e);
        resetLi.style.cursor = 'pointer';
        spanReset.style.pointerEvents = 'none';
        resetLi.appendChild(spanReset);
        ul.appendChild(resetLi);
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
        // 增加数量上限检查
        const customThemes = await querySql('SELECT * FROM CustomTheme');
        if (customThemes && customThemes.length >= 5) {
            showNotification('自定义主题已达上限（最多 5 个），请删除部分主题后再创建。', 'warning');
            return;
        }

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
    if (selectedCustomTheme) {
        const id = selectedCustomTheme.replace('customTheme', '');
        const content = await getCustomThemeById(id);
        if (content) customThemeContent = content;
    } else if (!customThemeContent) {
        if (selectedTheme) {
            const baseId = selectedTheme.replace(/^(gzh_|zhihu_|toutiao_|juejin_|medium_|xhs_)/, '');
            const theme = DazhaoStyles.themes[baseId] || DazhaoStyles.themes['dazhao-tech'];
            if (theme && typeof theme.getCss === 'function') {
                customThemeContent = await theme.getCss();
            }
        } else {
            const theme = DazhaoStyles.themes['dazhao-tech'];
            if (theme && typeof theme.getCss === 'function') {
                customThemeContent = await theme.getCss();
            }
        }
    }

    const iframe = document.getElementById('cssLeftFrame');
    if (iframe && iframe.contentWindow && typeof iframe.contentWindow.setContent === 'function') {
        iframe.contentWindow.setContent(customThemeContent);
    }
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
    return 240 + Math.min(customThemeCount, 5) * 25;
}

async function saveSettings() {
    const iframe = document.getElementById('settingsFrame');
    const success = await iframe.contentWindow.saveSettings();
    if (success) {
        showNotification('保存成功', 'success');
        updateEditorStatusBar();
        setTimeout(() => {
            const modal = document.getElementById('modal-settings');
            if (modal && modal.classList.contains('is-open')) {
                MicroModal.close('modal-settings');
            }
        }, 350);
    }
}

function setLastArticle(articleContent, profileId) {
    const activeId = profileId || currentEditorProfileId || localStorage.getItem('active_hospital_profile_id') || 'default';
    localStorage.setItem(getLastArticleStorageKey(activeId), articleContent);
    if (activeId === 'default') {
        localStorage.setItem('lastArticle', articleContent);
    }
}

window.addEventListener('hospital_profile_changed', async (e) => {
    const nextProfileId = e?.detail?.profileId || localStorage.getItem('active_hospital_profile_id') || 'default';
    if (!nextProfileId || nextProfileId === currentEditorProfileId) return;

    // 1. 切走前先把当前机构正在编辑的文章存回旧机构名下
    if (typeof content === 'string') {
        setLastArticle(content, currentEditorProfileId);
    }

    currentEditorProfileId = nextProfileId;

    // 2. 清空跨平台分身草稿缓存，防止旧机构衍生稿串台
    if (typeof window.resetEditorialPlatformDrafts === 'function') {
        window.resetEditorialPlatformDrafts();
    }

    // 3. 加载新机构专属的最后编辑文章（若新机构尚无内容，则加载示例文档）
    let nextArticle = getScopedLastArticle(nextProfileId);
    if (nextArticle && (nextArticle.trim().startsWith('<!doctype') || nextArticle.trim().startsWith('<!DOCTYPE') || nextArticle.trim().startsWith('<html'))) {
        nextArticle = null;
    }
    if (!nextArticle) {
        try {
            const resourcePath = await resolveResource('resources/example.md');
            nextArticle = await readAsText(resourcePath);
        } catch (err) {
            nextArticle = '';
        }
    }

    if (typeof syncMarkdownToLeftAndRight === 'function') {
        syncMarkdownToLeftAndRight(nextArticle || '');
    }
});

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

// HIVE 2.0: 智能微调逻辑 (主编辑器集成)
let refineScopeTimer = null;

function refreshRefineScope() {
    const scopeBadge = document.getElementById('refine-scope-badge');
    if (!scopeBadge) return;

    const iframe = document.getElementById('leftFrame');
    const selection = (iframe && iframe.contentWindow && iframe.contentWindow.getSelection) ? iframe.contentWindow.getSelection() : '';
    const hasSelection = selection && selection.trim().length > 0;

    if (hasSelection) {
        if (scopeBadge.textContent !== '针对选定内容精修') {
            scopeBadge.textContent = '针对选定内容精修';
            scopeBadge.classList.add('selection');
        }
    } else {
        if (scopeBadge.textContent !== '优化全文内容') {
            scopeBadge.textContent = '优化全文内容';
            scopeBadge.classList.remove('selection');
        }
    }
}

function applyRefineSuggestion(text) {
    const input = document.getElementById('main-refine-input');
    if (input) {
        input.value = text;
        input.focus();
    }
}

function toggleRefinePopover() {
    const popover = document.getElementById('aiRefinePopover');
    if (popover) {
        popover.classList.toggle('active');
        const isActive = popover.classList.contains('active');

        if (isActive) {
            const input = document.getElementById('main-refine-input');
            refreshRefineScope();
            if (input) input.focus();

            // 开启实时监测，确保“打开后再选择”也能即时刷新状态
            if (!refineScopeTimer) {
                refineScopeTimer = setInterval(refreshRefineScope, 500);
            }
        } else {
            // 关闭时停止监测
            if (refineScopeTimer) {
                clearInterval(refineScopeTimer);
                refineScopeTimer = null;
            }
        }
    }
}

async function refineMainContent() {
    const input = document.getElementById('main-refine-input');
    const instruction = input ? input.value : '';

    if (!instruction.trim()) {
        showNotification('请输入微调要求', 'warning');
        return;
    }

    if (!window.generateAiContentCore) {
        showNotification('AI 引擎未就绪', 'error');
        return;
    }

    const iframe = document.getElementById('leftFrame');
    if (!iframe || !iframe.contentWindow) {
        showNotification('无法访问编辑器', 'error');
        return;
    }

    // 获取全文作为背景上下文
    const fullContent = iframe.contentWindow.getContent();

    // 获取选中文本 (Selection-Aware)
    const selection = iframe.contentWindow.getSelection ? iframe.contentWindow.getSelection() : '';
    const hasSelection = selection && selection.trim().length > 0;

    const btn = document.getElementById('refineSubmitButton');
    let originalText = '';

    if (btn) {
        // 保存原始状态并设置 Loading UI
        originalText = btn.innerHTML;
        btn.innerHTML = '⚡ 正在执行...';
        btn.style.pointerEvents = 'none';
        btn.style.opacity = '0.7';
        btn.style.cursor = 'wait';
    }

    showNotification(hasSelection ? '✨ 正在结合上下文精准优化选段...' : '✨ 正在针对全文进行深度优化...', 'info');

    try {
        // ... (execution logic) ...
        // --- 核心升级：全局上下文感知 (Global Context Awareness) ---
        if (hasSelection) {
            // 如果有选区，我们把全文和选区都传给引擎，但重点说明只修改选区
            // 辅助：清洗上下文，防止 Context Overflow
            const sanitizeContext = (text) => {
                if (!text) return '';
                // 1. 移除 Base64 图片数据
                let cleanText = text.replace(/!\[.*?\]\(data:image\/.*?;base64,.*?\)/g, '[图片数据已省略]');
                // 2. 截断过长文本 (DeepSeek 128k context, 但为了稳妥，限制背景在 20k chars 左右)
                if (cleanText.length > 20000) {
                    cleanText = cleanText.substring(0, 10000) + '\n\n... (中间内容已省略) ...\n\n' + cleanText.substring(cleanText.length - 10000);
                }
                return cleanText;
            };

            const safeFullContent = sanitizeContext(fullContent);

            window._currentRefinementContext = {
                fullContent: fullContent, // 保留原始引用用于逻辑判断（虽然目前主要用 safeFullContent）
                selection: selection
            };

            // 此时传递给 generateAiContentCore 的 refinementInstruction 会包含特殊格式
            const refinedContent = await window.generateAiContentCore('🚀 正在智慧重构...', `【全文背景】\n${safeFullContent}\n\n【需精修的选段】\n${selection}\n\n【修改要求】\n${instruction}\n\n请仅针对“选段”内容进行优化，确保其逻辑、语气能完美融入全文背景并保持连贯。`);

            if (refinedContent) {
                iframe.contentWindow.replaceSelection(refinedContent);
                showNotification('✅ 局部优化已完成 (已自动衔接上下文)', 'success');
            }
        } else {
            // 全文优化模式
            window._currentGeneratedRawContent = fullContent;
            const refinedContent = await window.generateAiContentCore('🚀 正在智慧重构...', instruction);

            if (refinedContent) {
                if (window.insertContentIntoEditor) {
                    window.insertContentIntoEditor(refinedContent);
                } else {
                    iframe.contentWindow.postMessage({ type: 'onUpdate', value: refinedContent }, '*');
                }
                showNotification('✅ 全文重构已完成', 'success');
            }
        }

        if (input) input.value = '';
        toggleRefinePopover();
    } catch (e) {
        console.error('Refinement failed:', e);
        showNotification('微调失败: ' + e.message, 'error');
    } finally {
        if (btn) {
            // 恢复按钮原始状态
            btn.innerHTML = originalText || '执行智能重构';
            btn.style.pointerEvents = 'auto';
            btn.style.opacity = '1';
            btn.style.cursor = 'pointer';
        }
    }
}

window.toggleRefinePopover = toggleRefinePopover;
window.refineMainContent = refineMainContent;
window.applyRefineSuggestion = applyRefineSuggestion;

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
// HIVE 2.0: 审美同步引擎
function selectAestheticThemeByPlatform(platformId) {
    console.log(`🎨 审美同步触发: [${platformId}]`);

    // 自动切换平台
    if (typeof changePlatform === 'function') {
        changePlatform(platformId);
    }

    // 如果是贴图号平台（小红书 / 微信小绿书 / 抖音图文），强制进入手机预览模式
    if (platformId === 'xhs' || platformId === 'xiaolvshu' || platformId === 'douyin') {
        previewMode = 'style.css';
        const previewBtn = document.getElementById('previewModeButton');
        if (previewBtn) {
            const useElement = previewBtn.querySelector('use');
            if (useElement) useElement.setAttribute('href', '#desktopIcon');
        }
    } else {
        // 其他平台默认使用电脑预览以获得更好视野
        previewMode = 'desktop_style.css';
        const previewBtn = document.getElementById('previewModeButton');
        if (previewBtn) {
            const useElement = previewBtn.querySelector('use');
            if (useElement) useElement.setAttribute('href', '#mobileIcon');
        }
    }

    onUpdate();
}

window.selectAestheticThemeByPlatform = selectAestheticThemeByPlatform;
