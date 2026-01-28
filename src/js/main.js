/* global getCodeblockSettings, getParagraphSettings, setLastArticle */
/* eslint-disable no-unused-vars */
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

// Tauri API 兼容性处理
let resolveResource, getCurrentWindow, save, open, message, writeHtml, writeText;

async function initializeTauriAPIs() {
    try {
        if (window.__TAURI__) {
            // 直接使用Tauri全局API（推荐方式）
            console.log('📦 初始化Tauri全局API...');

            resolveResource = window.__TAURI__.path?.resolveResource;
            getCurrentWindow = window.__TAURI__.window?.getCurrentWindow;
            save = window.__TAURI__.dialog?.save;
            open = window.__TAURI__.dialog?.open;
            message = window.__TAURI__.dialog?.message;
            writeHtml = window.__TAURI__.clipboardManager?.writeHtml;
            writeText = window.__TAURI__.clipboardManager?.writeText;
        } else {
            initializeBrowserFallbacks();
        }
    } catch (error) {
        console.warn('Tauri API 初始化失败，使用浏览器备用实现:', error);
        initializeBrowserFallbacks();
    }
}

function initializeBrowserFallbacks() {
    resolveResource = async () => {
        throw new Error('Tauri API不可用');
    };
    getCurrentWindow = () => ({ minimize: () => { }, toggleMaximize: () => { }, close: () => { } });
    save = async () => {
        throw new Error('文件保存功能在浏览器环境下不可用');
    };
    open = async () => {
        throw new Error('文件打开功能在浏览器环境下不可用');
    };
    message = async (msg) => {
        alert(msg);
    };

    // 浏览器环境下的剪贴板备用实现
    writeHtml = async (htmlContent) => {
        try {
            console.log('浏览器环境：尝试复制HTML内容...');

            if (navigator.clipboard && navigator.clipboard.write) {
                // 现代浏览器支持HTML复制
                console.log('使用现代剪贴板API复制HTML...');
                const clipboardItem = new ClipboardItem({
                    'text/html': new Blob([htmlContent], { type: 'text/html' }),
                    'text/plain': new Blob([htmlContent.replace(/<[^>]*>/g, '')], { type: 'text/plain' })
                });
                await navigator.clipboard.write([clipboardItem]);
                console.log('HTML内容已成功复制到剪贴板');
            } else if (navigator.clipboard && navigator.clipboard.writeText) {
                // 降级到纯文本复制
                console.log('降级到纯文本复制...');
                const textContent = htmlContent.replace(/<[^>]*>/g, '');
                await navigator.clipboard.writeText(textContent);
                console.log('内容已作为纯文本复制到剪贴板');
                throw new Error('浏览器不支持HTML复制，已降级为纯文本复制');
            } else {
                // 使用传统方法复制HTML
                console.log('使用传统方法复制HTML...');
                const tempDiv = document.createElement('div');
                tempDiv.innerHTML = htmlContent;
                tempDiv.style.position = 'fixed';
                tempDiv.style.opacity = '0';
                tempDiv.style.pointerEvents = 'none';
                document.body.appendChild(tempDiv);

                const selection = window.getSelection();
                const range = document.createRange();
                range.selectNodeContents(tempDiv);
                selection.removeAllRanges();
                selection.addRange(range);

                const success = document.execCommand('copy');
                document.body.removeChild(tempDiv);
                selection.removeAllRanges();

                if (success) {
                    console.log('HTML内容已通过execCommand复制到剪贴板');
                } else {
                    throw new Error('execCommand复制失败');
                }
            }
        } catch (error) {
            console.error('复制HTML内容失败:', error);
            throw new Error(`复制失败: ${error.message}`);
        }
    };

    writeText = async (textContent) => {
        try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                await navigator.clipboard.writeText(textContent);
                console.log('文本内容已复制到剪贴板');
            } else {
                // 使用传统的document.execCommand作为最后的备用方案
                const textArea = document.createElement('textarea');
                textArea.value = textContent;
                textArea.style.position = 'fixed';
                textArea.style.opacity = '0';
                document.body.appendChild(textArea);
                textArea.select();
                const success = document.execCommand('copy');
                document.body.removeChild(textArea);

                if (success) {
                    console.log('文本内容已通过execCommand复制到剪贴板');
                } else {
                    throw new Error('execCommand复制失败');
                }
            }
        } catch (error) {
            console.error('复制文本内容失败:', error);
            throw new Error(`复制失败: ${error.message}`);
        }
    };
}

// 页面加载时初始化API
document.addEventListener('DOMContentLoaded', async () => {
    try {
        await initializeTauriAPIs();

        // 初始化性能优化器
        if (window.performanceOptimizer) {
            await window.performanceOptimizer.preloadResources();
        }

        // 初始化懒加载器
        if (window.lazyLoader) {
            await window.lazyLoader.preloadCriticalModules();
        }

        // 初始化网络优化器
        if (window.networkOptimizer) {
            // 预加载常用资源
            const commonResources = [
                'assets/themes/gzh_default.css',
                'assets/themes/orangeheart.css',
                'lib/highlight/styles/github.css'
            ];
            await window.networkOptimizer.preloadResources(commonResources);
        }

        console.log('✅ 系统初始化完成');
    } catch (error) {
        console.error('❌ 系统初始化失败:', error);
        if (window.ErrorHandler) {
            await window.ErrorHandler.handleError(error, 'system_init');
        }
    }
});

const builtinThemes = [
    {
        id: 'gzh_default',
        name: '默认',
        author: ''
    },
    {
        id: 'orangeheart',
        name: '暖心橙',
        author: 'evgo2017'
    },
    {
        id: 'rainbow',
        name: '彩虹',
        author: 'thezbm'
    },
    {
        id: 'lapis',
        name: '青金石',
        author: 'YiNN'
    },
    {
        id: 'pie',
        name: '派',
        author: 'kevinzhao2233'
    },
    {
        id: 'maize',
        name: '玉米黄',
        author: 'BEATREE'
    },
    {
        id: 'purple',
        name: '紫罗兰',
        author: 'hliu202'
    },
    {
        id: 'phycat',
        name: '物理猫-薄荷',
        author: 'sumruler'
    }
];

// let greetInputEl;
// let greetMsgEl;
let selectedTheme = 'gzh_default';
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
        if (event.data.type === 'onReady') {
            console.log('Left iframe ready');
            leftReady = true;
            load();
        } else if (event.data.type === 'onRightReady') {
            console.log('Right iframe ready');
            rightReady = true;
            load();
        } else if (event.data.type === 'onChange') {
            content = event.data.value;
            setLastArticle(content);

            // 使用防抖优化内容变化处理
            if (window.performanceOptimizer) {
                window.performanceOptimizer.debounce('content_change', onContentChange, 300);
            } else {
                onContentChange();
            }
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
            await message(event.data.value);
        } else if (event.data.type === 'onHighlightChange') {
            codeblockSettings = event.data.value;
            onUpdate();
        } else if (event.data.type === 'onParagraphSettingsChange') {
            paragraphSettings = event.data.value;
            onUpdate();
        }
    }
});

async function load() {
    console.log('load() called, leftReady:', leftReady, 'rightReady:', rightReady);
    if (leftReady && rightReady) {
        try {
            let lastArticle = localStorage.getItem('lastArticle');
            if (!lastArticle) {
                try {
                    const resourcePath = await resolveResource('resources/example.md');
                    lastArticle = await readAsText(resourcePath);
                } catch (error) {
                    console.warn('Failed to load example.md, using default content:', error);
                    lastArticle = '# 欢迎使用大招科技\n\n请在左侧输入Markdown内容，右侧将实时预览。';
                }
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
            const gzhTheme = localStorage.getItem('gzhTheme');
            if (gzhTheme) {
                selectedTheme = gzhTheme;
                if (gzhTheme.startsWith('customTheme')) {
                    const id = gzhTheme.replace('customTheme', '');
                    customThemeContent = await getCustomThemeById(id);
                } else {
                    const themeResponse = await fetch(`assets/themes/${selectedTheme}.css`);
                    customThemeContent = await themeResponse.text();
                }
            } else {
                const themeResponse = await fetch(`assets/themes/${selectedTheme}.css`);
                customThemeContent = await themeResponse.text();
            }
            document.getElementById(selectedTheme).classList.add('selected');
            onUpdate();
        } catch (error) {
            console.error('Error reading file:', error);
            await message(`${error}`, 'Error reading file');
        }
    }
}

async function onUpdate() {
    console.log('执行onUpdate，当前主题:', selectedTheme);
    const iframe = document.getElementById('rightFrame');
    if (iframe && iframe.contentWindow) {
        try {
            const highlightResponse = await fetch(`lib/highlight/styles/${codeblockSettings.hightlightTheme}.min.css`);
            const highlightCss = await highlightResponse.text();

            // 确保主题内容存在
            if (!customThemeContent && selectedTheme) {
                console.log('主题内容为空，重新加载主题:', selectedTheme);
                if (selectedTheme.startsWith('customTheme')) {
                    const id = selectedTheme.replace('customTheme', '');
                    customThemeContent = await getCustomThemeById(id);
                } else {
                    const themeResponse = await fetch(`assets/themes/${selectedTheme}.css`);
                    if (themeResponse.ok) {
                        customThemeContent = await themeResponse.text();
                    }
                }
            }

            const message = {
                type: 'onUpdate',
                content: content,
                highlightCss: highlightCss,
                previewMode: previewMode,
                themeValue: customThemeContent,
                codeblockSettings: codeblockSettings,
                paragraphSettings: platform === 'gzh' ? paragraphSettings : null
            };

            console.log('onUpdate发送消息:');
            console.log('  - 内容长度:', message.content ? message.content.length : 0);
            console.log('  - 主题CSS长度:', message.themeValue ? message.themeValue.length : 0);
            console.log('  - 高亮CSS长度:', message.highlightCss ? message.highlightCss.length : 0);

            iframe.contentWindow.postMessage(message, '*');
        } catch (error) {
            console.error('onUpdate执行失败:', error);
        }
    } else {
        console.error('右侧iframe不可用');
    }
}

async function onContentChange() {
    console.log('=== onContentChange 开始 ===');
    console.log('当前selectedTheme:', selectedTheme);
    console.log('当前customThemeContent长度:', customThemeContent ? customThemeContent.length : 0);

    const iframe = document.getElementById('rightFrame');
    if (iframe && iframe.contentWindow) {
        try {
            // 强制确保主题内容存在
            let themeToUse = customThemeContent;

            if (!themeToUse && selectedTheme) {
                console.log('⚠️ 主题内容为空，强制重新加载主题:', selectedTheme);
                if (selectedTheme.startsWith('customTheme')) {
                    const id = selectedTheme.replace('customTheme', '');
                    themeToUse = await getCustomThemeById(id);
                    if (themeToUse) {
                        customThemeContent = themeToUse;
                        console.log('✅ 自定义主题重新加载成功，长度:', themeToUse.length);
                    }
                } else {
                    const themeResponse = await fetch(`assets/themes/${selectedTheme}.css`);
                    if (themeResponse.ok) {
                        themeToUse = await themeResponse.text();
                        customThemeContent = themeToUse;
                        console.log('✅ 内置主题重新加载成功，长度:', themeToUse.length);
                    } else {
                        console.error('❌ 主题文件加载失败:', themeResponse.status);
                    }
                }
            }

            // 如果还是没有主题，使用默认主题
            if (!themeToUse) {
                console.log('⚠️ 仍然没有主题，加载默认主题');
                try {
                    const defaultThemeResponse = await fetch('assets/themes/gzh_default.css');
                    if (defaultThemeResponse.ok) {
                        themeToUse = await defaultThemeResponse.text();
                        customThemeContent = themeToUse;
                        selectedTheme = 'gzh_default';
                        console.log('✅ 默认主题加载成功，长度:', themeToUse.length);
                    }
                } catch (defaultError) {
                    console.error('❌ 连默认主题都加载失败:', defaultError);
                }
            }

            // 发送完整的更新消息，包含主题信息
            let highlightCss = '';
            try {
                const highlightResponse = await fetch(`lib/highlight/styles/${codeblockSettings.hightlightTheme}.min.css`);
                if (highlightResponse.ok) {
                    highlightCss = await highlightResponse.text();
                } else {
                    console.warn('高亮CSS加载失败，使用空字符串');
                }
            } catch (highlightError) {
                console.warn('高亮CSS加载异常:', highlightError.message);
            }

            const message = {
                type: 'onUpdate', // 使用onUpdate而不是onContentChange，确保主题也被应用
                content: content,
                highlightCss: highlightCss,
                previewMode: previewMode,
                themeValue: themeToUse,
                codeblockSettings: codeblockSettings,
                paragraphSettings: platform === 'gzh' ? paragraphSettings : null
            };

            console.log('📤 发送完整更新消息:');
            console.log('  - 内容长度:', content ? content.length : 0);
            console.log('  - 主题CSS长度:', themeToUse ? themeToUse.length : 0);
            console.log('  - 高亮CSS长度:', highlightCss ? highlightCss.length : 0);

            iframe.contentWindow.postMessage(message, '*');
            console.log('✅ 消息发送成功');
        } catch (error) {
            console.error('❌ 内容更新失败:', error);
            // 降级处理：只发送内容更新
            const fallbackMessage = {
                type: 'onContentChange',
                content: content
            };
            iframe.contentWindow.postMessage(fallbackMessage, '*');
            console.log('📤 发送降级消息（仅内容）');
        }
    } else {
        console.error('❌ 右侧iframe不可用');
    }
    console.log('=== onContentChange 结束 ===');
}

async function onAppearanceChange(button) { }

async function onPeviewModeChange(button) {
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
            type: 'onPeviewModeChange',
            previewMode: previewMode
        };
        iframe.contentWindow.postMessage(message, '*');
    }
}

async function onFootnoteChange(button) {
    isFootnotes = !isFootnotes;
    const useElement = button.querySelector('use');

    if (isFootnotes) {
        useElement.setAttribute('href', '#footnoteIcon');
        const iframe = document.getElementById('rightFrame');
        if (iframe && iframe.contentWindow) {
            const message = {
                type: 'onFootnoteChange'
            };
            iframe.contentWindow.postMessage(message, '*');
        } else {
            console.error('右侧iframe不可用');
        }
    } else {
        useElement.setAttribute('href', '#footnoteIcon');
        // 重新渲染内容以移除脚注
        const iframe = document.getElementById('rightFrame');
        if (iframe && iframe.contentWindow) {
            onContentChange();
        }
    }
}

async function changePlatform(selectedPlatform) {
    hideMenu();
    hideThemeOverlay();

    // 所有平台都支持主题切换和长图导出
    const themeButton = document.getElementById('gzhThemeButton');
    const exportButton = document.getElementById('exportImageButton');

    // 平台名称映射
    const platformNames = {
        gzh: '公众号',
        zhihu: '知乎',
        juejin: '掘金',
        toutiao: '头条',
        medium: 'Medium'
    };

    if (themeButton) {
        themeButton.style.display = '';
        themeButton.title = `切换${platformNames[selectedPlatform] || ''}主题`;
    }

    if (exportButton) {
        exportButton.style.display = '';
        exportButton.title = `导出${platformNames[selectedPlatform] || ''}长图`;
    }

    platform = selectedPlatform;
    let selectedTheme = platform + '_default';

    // 为每个平台保存独立的主题偏好
    const savedTheme = localStorage.getItem(`${platform}Theme`);
    if (savedTheme) {
        selectedTheme = savedTheme;
    }

    changeTheme(selectedTheme);
}

async function onCopy(button) {
    console.log('开始复制操作...');

    // 显示加载状态
    const loaderId = window.LoadingManager ? window.LoadingManager.show('正在复制内容...', { size: 'small' }) : null;

    try {
        const iframe = document.getElementById('rightFrame');
        if (!iframe) {
            throw new Error('未找到内容框架');
        }

        const iframeWindow = iframe.contentWindow;
        if (!iframeWindow) {
            throw new Error('无法访问内容框架');
        }

        let htmlValue = '';
        console.log(`当前平台: ${platform}`);

        // 根据平台获取内容
        if (platform === 'gzh') {
            htmlValue = await iframeWindow.getContentForGzh();
        } else if (platform === 'zhihu') {
            htmlValue = iframeWindow.getContentWithMathImg();
        } else if (platform === 'juejin') {
            htmlValue = iframeWindow.getPostprocessMarkdown();
        } else if (platform === 'medium') {
            htmlValue = iframeWindow.getContentForMedium();
        } else {
            htmlValue = iframeWindow.getContent();
        }

        if (!htmlValue) {
            throw new Error('获取的内容为空');
        }

        console.log(`获取到内容，长度: ${htmlValue.length}`);
        console.log('内容预览:', htmlValue.substring(0, 500) + '...');

        // 根据平台选择复制方式
        if (platform === 'juejin') {
            console.log('使用文本模式复制...');
            await writeText(htmlValue);
        } else {
            console.log('使用HTML模式复制...');
            console.log('复制的HTML内容包含样式:', htmlValue.includes('style='));
            await writeHtml(htmlValue);
        }

        console.log('复制操作成功完成');

        // 更新按钮状态
        const useElement = button.querySelector('use');
        if (useElement) {
            useElement.setAttribute('href', '#checkIcon');
            setTimeout(() => {
                useElement.setAttribute('href', '#clipboardIcon');
            }, 2000);
        }

        // 显示成功提示
        if (window.ErrorHandler) {
            window.ErrorHandler.success('内容已成功复制到剪贴板！');
        } else if (message) {
            await message('内容已成功复制到剪贴板！');
        }
    } catch (error) {
        // 使用统一错误处理
        if (window.ErrorHandler) {
            await window.ErrorHandler.handleError(error, 'copy');
        } else {
            console.error('复制操作失败:', error);
            const errorMsg = `复制失败: ${error.message}`;
            if (message) {
                await message(errorMsg);
            } else {
                alert(errorMsg);
            }
        }

        // 重置按钮状态
        const useElement = button.querySelector('use');
        if (useElement) {
            useElement.setAttribute('href', '#clipboardIcon');
        }
    } finally {
        // 隐藏加载状态
        if (loaderId && window.LoadingManager) {
            window.LoadingManager.hide(loaderId);
        }
    }
}

function displayThemeOverlay(button) {
    const themeOverlay = document.getElementById('themeOverlay');
    if (themeOverlay) {
        // 确保主题列表已加载
        const themeSelector = document.getElementById('gzhThemeSelector');
        if (!themeSelector || themeSelector.children.length === 0) {
            loadCustomThemes()
                .then(() => {
                    themeOverlay.style.display = 'block';
                })
                .catch((error) => {
                    console.error('重新加载主题失败:', error);
                    alert('主题加载失败，请刷新页面重试');
                });
        } else {
            themeOverlay.style.display = 'block';
        }
    } else {
        console.error('未找到主题选择器元素');
        alert('主题选择器不可用，请刷新页面重试');
    }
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
    console.log('开始切换主题:', theme);

    // 显示加载状态
    const loaderId = window.LoadingManager ? window.LoadingManager.show('正在切换主题...', { size: 'small' }) : null;

    try {
        selectedTheme = theme;

        // 使用性能优化器的缓存功能加载主题
        if (window.performanceOptimizer) {
            customThemeContent = await window.performanceOptimizer.getCachedTheme(selectedTheme);
        } else {
            // 降级处理：直接加载
            if (selectedTheme.startsWith('customTheme')) {
                console.log('加载自定义主题...');
                const id = selectedTheme.replace('customTheme', '');
                customThemeContent = await getCustomThemeById(id);
                if (!customThemeContent) {
                    throw new Error(`自定义主题 ${id} 不存在`);
                }
            } else {
                console.log('加载内置主题:', selectedTheme);
                // 使用网络优化器加载主题
                const themeResponse = window.networkOptimizer
                    ? await window.networkOptimizer.optimizedFetch(`assets/themes/${selectedTheme}.css`)
                    : await fetch(`assets/themes/${selectedTheme}.css`);
                if (!themeResponse.ok) {
                    throw new Error(`主题文件 ${selectedTheme}.css 加载失败: ${themeResponse.status}`);
                }
                customThemeContent = await themeResponse.text();
            }
        }

        console.log('主题内容加载成功，长度:', customThemeContent.length);

        // 更新预览
        const iframe = window.performanceOptimizer
            ? window.performanceOptimizer.getElement('rightFrame')
            : document.getElementById('rightFrame');

        if (iframe && iframe.contentWindow) {
            try {
                const highlightTheme = platform === 'gzh' ? codeblockSettings.hightlightTheme : 'github';

                // 使用缓存获取高亮CSS
                const highlightCss = window.performanceOptimizer
                    ? await window.performanceOptimizer.getCachedHighlightCSS(highlightTheme)
                    : await this.fetchHighlightCSS(highlightTheme);

                const message = {
                    type: 'onUpdate',
                    content: content, // 确保内容存在
                    highlightCss: highlightCss,
                    themeValue: customThemeContent,
                    previewMode: previewMode, // 添加预览模式
                    codeblockSettings: platform === 'gzh' ? codeblockSettings : getCodeblockSettings(),
                    paragraphSettings: platform === 'gzh' ? paragraphSettings : null
                };

                console.log('发送主题更新消息到预览窗口:');
                console.log('  - 消息类型:', message.type);
                console.log('  - 内容长度:', message.content ? message.content.length : 0);
                console.log('  - 主题CSS长度:', message.themeValue ? message.themeValue.length : 0);
                console.log('  - 高亮CSS长度:', message.highlightCss ? message.highlightCss.length : 0);
                console.log('  - 预览模式:', message.previewMode);

                iframe.contentWindow.postMessage(message, '*');

                // 等待一下确保消息被处理
                await new Promise((resolve) => setTimeout(resolve, 100));
            } catch (iframeError) {
                console.error('更新预览窗口失败:', iframeError);
                throw iframeError;
            }
        } else {
            console.error('右侧iframe不可用');
            throw new Error('右侧预览窗口不可用');
        }

        // 保存主题选择（支持所有平台）
        try {
            localStorage.setItem(`${platform}Theme`, selectedTheme);
            console.log(`${platform}主题选择已保存:`, selectedTheme);
        } catch (storageError) {
            console.warn('保存主题选择失败:', storageError);
        }

        // 隐藏主题选择器
        hideThemeOverlay();

        console.log('主题切换完成:', selectedTheme);

        // 显示成功提示
        if (window.ErrorHandler) {
            window.ErrorHandler.success('主题切换成功');
        }
    } catch (error) {
        // 使用统一错误处理
        if (window.ErrorHandler) {
            await window.ErrorHandler.handleError(error, 'theme', {
                userMessage: '主题切换失败，已自动切换到默认主题'
            });
        } else {
            console.error('主题切换失败:', error);
            if (typeof message === 'function') {
                await message(`主题切换失败: ${error.message}`);
            } else {
                alert(`主题切换失败: ${error.message}`);
            }
        }

        // 回退到默认主题
        if (selectedTheme !== 'gzh_default') {
            console.log('回退到默认主题');
            changeTheme('gzh_default');
        }
    } finally {
        // 隐藏加载状态
        if (loaderId && window.LoadingManager) {
            window.LoadingManager.hide(loaderId);
        }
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
    MicroModal.show('modal-settings');
    hideMenu();
}

async function exportLongImage() {
    // 检查html2canvas是否可用
    if (typeof html2canvas === 'undefined') {
        alert('图片导出功能不可用：html2canvas库未加载');
        return;
    }

    const iframe = document.getElementById('rightFrame');
    if (!iframe) {
        alert('找不到预览内容，无法导出图片');
        return;
    }

    const iframeDocument = iframe.contentDocument || iframe.contentWindow.document;
    if (!iframeDocument) {
        alert('无法访问预览内容，请检查页面是否完全加载');
        return;
    }

    const dazhaoElement = iframeDocument.getElementById('dazhao');
    if (!dazhaoElement) {
        alert('找不到预览内容元素，请确保有内容可以导出');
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
                                    await message('图片导出成功！');
                                }
                            } catch (error) {
                                await message('保存图片失败: ' + error.message);
                            }
                        },
                        'image/jpeg',
                        0.9
                    ); // 0.9 表示 JPEG 压缩系数
                    iframeDocument.body.removeChild(clonedDazhao);
                })
                .catch((error) => {
                    iframeDocument.body.removeChild(clonedDazhao);
                    message(`${error}`, 'Error capturing with image');
                });
        })
        .catch((error) => {
            console.error('An error occurred during the image processing:', error);
            message(`${error}`, 'Error during the image processing');
        });
}

async function showCssEditor(customTheme) {
    const element = document.getElementById('btnDeleteTheme');
    if (element) {
        element.remove();
    }
    selectedCustomTheme = customTheme ? customTheme : '';
    const iframe = document.getElementById('cssLeftFrame');
    iframe.src = '/css_editor.html';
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
    if (!ul) {
        console.error('未找到主题选择器元素');
        return;
    }

    try {
        ul.innerHTML = '';

        // 加载内置主题
        builtinThemes.forEach((i) => {
            const li = document.createElement('li');
            li.setAttribute('id', i.id);
            if (i.author) {
                li.setAttribute('title', `作者: ${i.author}`);
            }
            const span1 = document.createElement('span');
            span1.innerHTML = i.name;
            // Removed direct author display to clean up UI
            li.appendChild(span1);
            ul.appendChild(li);
        });

        // 尝试初始化数据库和加载自定义主题
        try {
            await executeSql(`CREATE TABLE IF NOT EXISTS CustomTheme (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    name TEXT NOT NULL,
                    content TEXT NOT NULL,
                    createdAt TEXT NOT NULL
                );
            `);

            const customThemes = await querySql('SELECT * FROM CustomTheme');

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

            // 添加创建新主题选项
            if (!customThemes || customThemes.length < 3) {
                const li = document.createElement('li');
                li.setAttribute('id', 'create-theme');
                li.classList.add('border-li');
                const span1 = document.createElement('span');
                span1.innerHTML = '创建新主题';
                const span2 = document.createElement('span');
                span2.innerHTML = `<svg width="14" height="14" fill="none" xmlns="http://www.w3.org/2000/svg"><use href="#plusIcon"></use></svg>`;
                span2.addEventListener('click', () => showCssEditor());
                li.appendChild(span1);
                li.appendChild(span2);
                ul.appendChild(li);
            }
        } catch (dbError) {
            console.error('数据库操作失败，跳过自定义主题加载:', dbError);
        }

        // 为所有主题项添加点击事件
        const listItems = ul.querySelectorAll('li');
        listItems.forEach((item) => {
            if (item.id !== 'create-theme') {
                item.addEventListener('click', function () {
                    listItems.forEach((li) => li.classList.remove('selected'));
                    this.classList.add('selected');
                    changeTheme(item.id);
                });
            }
        });

        // 设置当前选中的主题
        const currentTheme = selectedTheme || 'gzh_default';
        const currentThemeElement = document.getElementById(currentTheme);
        if (currentThemeElement) {
            currentThemeElement.classList.add('selected');
        }
    } catch (error) {
        console.error('加载主题失败:', error);
        ul.innerHTML = '<li style="color: red; padding: 10px;">主题加载失败，请刷新页面重试</li>';
    }
}

async function saveCustomTheme() {
    if (selectedCustomTheme) {
        await executeSql('UPDATE CustomTheme SET content = $1, createdAt = $2 WHERE id = $3;', [
            customThemeContent,
            new Date().toISOString(),
            selectedCustomTheme
        ]);
    } else {
        await executeSql('INSERT INTO CustomTheme (name, content, createdAt) VALUES ($1, $2, $3);', [
            '自定义主题',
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
                const themeResponse = await fetch(`assets/themes/${selectedTheme}.css`);
                customThemeContent = await themeResponse.text();
            }
        } else {
            const theme = 'gzh_default';
            const themeResponse = await fetch(`assets/themes/${theme}.css`);
            customThemeContent = await themeResponse.text();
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
            await message(`${error}`, '文件读取失败');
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
            await message(`${error}`, '文件读取失败');
        }
    }
}

const helpButton = document.getElementById('helpButton');
const bubbleBox = document.getElementById('bubbleBox');
let hideTimeout;
helpButton.addEventListener('mouseenter', () => {
    clearTimeout(hideTimeout);
    bubbleBox.style.display = 'block';
});

helpButton.addEventListener('mouseleave', () => {
    hideTimeout = setTimeout(() => {
        bubbleBox.style.display = 'none';
    }, 200);
});

bubbleBox.addEventListener('mouseenter', () => {
    clearTimeout(hideTimeout);
});

bubbleBox.addEventListener('mouseleave', () => {
    bubbleBox.style.display = 'none';
});

function calcHeight(customThemeCount) {
    return 240 + Math.min(customThemeCount, 2) * 25;
}

async function saveSettings() {
    const iframe = document.getElementById('settingsFrame');
    await iframe.contentWindow.saveSettings();
    await message('保存成功');
}

// 辅助函数：获取高亮CSS（降级处理）
async function fetchHighlightCSS(theme) {
    try {
        const response = await fetch(`lib/highlight/styles/${theme}.min.css`);
        return response.ok ? await response.text() : '';
    } catch (error) {
        console.warn(`获取高亮CSS失败 [${theme}]:`, error);
        return '';
    }
}

// 确保函数在全局作用域中可用
window.onFootnoteChange = onFootnoteChange;
window.exportLongImage = exportLongImage;
window.fetchHighlightCSS = fetchHighlightCSS;

/**
 * 打开图片库管理界面
 */
async function openImageLibrary() {
    MicroModal.show('modal-image-library');
    hideMenu();
}

window.openImageLibrary = openImageLibrary;
