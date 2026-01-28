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

let postprocessMarkdown = "";
let isScrollingFromScript = false;
let codeblockSettings = getCodeblockSettings();
let paragraphSettings = getParagraphSettings();

function getScrollFrame() {
    const height = document.body.scrollHeight;
    const width = document.getElementById("dazhao").offsetWidth;
    const fullWidth = document.body.scrollWidth;
    return { width, height, fullWidth }
}

function setStylesheet(id, href) {
    const style = document.createElement("link");
    style.setAttribute("id", id);
    style.setAttribute("rel", "stylesheet");
    style.setAttribute("href", href);
    document.head.appendChild(style);
}

async function setContent(content) {
    let container = document.getElementById("dazhao");
    if (!container) {
        container = document.createElement("section");
        container.setAttribute("id", "dazhao");
        container.setAttribute("class", "preview");
        document.body.appendChild(container);
    }
    // 强制在这个元素上添加 class="preview"
    container.classList.add("preview");

    const preHandlerContent = await DazhaoCore.handleFrontMatter(content);
    let body = preHandlerContent.body;
    if (preHandlerContent.title) {
        body = `# ${preHandlerContent.title}\n\n${body}`;
    }
    postprocessMarkdown = body;
    container.innerHTML = await DazhaoCore.renderMarkdown(body);
    handleImages(container);
    // 修复预览时的列表格式问题
    cleanListItems(container);
}

function setPreviewMode(mode) {
    // 根据模式切换类名 (不再切换 CSS 文件)
    const container = document.getElementById("dazhao");
    if (container) {
        if (mode && mode.includes('desktop')) {
            container.classList.add('desktop-mode');
        } else {
            container.classList.remove('desktop-mode');
        }
    }
}

function setCustomTheme(css) {
    document.getElementById("theme")?.remove();
    const style = document.createElement("style");
    style.setAttribute("id", "theme");
    // 兼容 #wenyan 选择器，将其替换为 #dazhao
    let compatibleCss = css.replace(/#wenyan/g, '#dazhao');
    // 变量替换是安全的，也是必须的
    let customCss = DazhaoCore.replaceCSSVariables(compatibleCss);

    // 构建 overrides CSS 字符串
    let overrides = '\n/* Settings Overrides */\n';

    // 1. 代码块设置
    if (codeblockSettings) {
        if (codeblockSettings.fontFamily) {
            overrides += `#dazhao pre code { font-family: ${codeblockSettings.fontFamily} !important; }\n`;
        }
        if (codeblockSettings.fontSize) {
            overrides += `#dazhao pre { font-size: ${codeblockSettings.fontSize} !important; }\n`;
        }
    }

    // 2. 段落设置 (只有启用了微调才覆盖)
    if (paragraphSettings && paragraphSettings.isEnabled) {
        let fontVal = '';
        if (paragraphSettings.fontType === 'serif') fontVal = window.serif || 'serif';
        else if (paragraphSettings.fontType === 'sans') fontVal = window.sansSerif || 'sans-serif';
        else if (paragraphSettings.fontType === 'mono') fontVal = window.monospace || 'monospace';

        // 构造属性块
        let pStyles = '';
        if (paragraphSettings.fontSize) pStyles += `font-size: ${paragraphSettings.fontSize} !important; `;
        if (fontVal) pStyles += `font-family: ${fontVal} !important; `;
        if (paragraphSettings.fontWeight) pStyles += `font-weight: ${paragraphSettings.fontWeight} !important; `;
        if (paragraphSettings.wordSpacing) pStyles += `letter-spacing: ${paragraphSettings.wordSpacing} !important; `;
        if (paragraphSettings.lineSpacing) pStyles += `line-height: ${paragraphSettings.lineSpacing} !important; `;
        if (paragraphSettings.paragraphSpacing) pStyles += `margin: ${paragraphSettings.paragraphSpacing} 0 !important; `;

        let headerFont = '';
        if (fontVal) headerFont = `font-family: ${fontVal} !important;`;

        if (pStyles) {
            overrides += `#dazhao p, #dazhao ul { ${pStyles} }\n`;
        }
        if (headerFont) {
            overrides += `#dazhao h1, #dazhao h2, #dazhao h3, #dazhao h4, #dazhao h5, #dazhao h6 { ${headerFont} }\n`;
        }
    }

    style.textContent = customCss + overrides;
    document.head.appendChild(style);
}

async function setHighlight(hlThemeId) {
    document.getElementById("hljs")?.remove();
    if (hlThemeId) {
        const style = document.createElement("style");
        style.setAttribute("id", "hljs");
        const hlTheme = DazhaoStyles.hlThemes[hlThemeId];
        style.textContent = await hlTheme.getCss();
        document.head.appendChild(style);
    }
}

function getContent() {
    const dazhao = document.getElementById("dazhao");
    const clonedDazhao = dazhao.cloneNode(true);
    const elements = clonedDazhao.querySelectorAll("mjx-container");
    elements.forEach(element => {
        const svg = element.firstChild;
        const parent = element.parentElement;
        element.remove();
        let img = document.createElement("img");
        const encodedSVG = encodeURIComponent(svg.outerHTML);
        const dataURL = `data:image/svg+xml,${encodedSVG}`;
        img.setAttribute("src", dataURL);
        parent.appendChild(img);
    });
    revertImages(clonedDazhao);
    return clonedDazhao.outerHTML;
}

function getContentWithMathImg() {
    const dazhao = document.getElementById("dazhao");
    const clonedDazhao = dazhao.cloneNode(true);
    const elements = clonedDazhao.querySelectorAll("mjx-container");
    elements.forEach(element => {
        const math = element.getAttribute("math");
        const parent = element.parentElement;
        element.remove();
        let img = document.createElement("img");
        img.setAttribute("alt", math);
        img.setAttribute("data-eeimg", "true");
        img.setAttribute("style", "margin: 0 auto; width: auto; max-width: 100%;");
        parent.appendChild(img);
    });
    revertImages(clonedDazhao);
    return clonedDazhao.outerHTML;
}

async function getContentForGzh() {
    const dazhao = document.getElementById("dazhao");
    const clonedDazhao = dazhao.cloneNode(true);
    revertImages(clonedDazhao);

    const customCss = document.getElementById("theme")?.textContent || "";
    const highlightCss = document.getElementById("hljs")?.textContent || "";
    const isMacStyle = document.getElementById("macStyle") ? true : false;

    // 先应用 CSS 获取带样式的 HTML
    let htmlResult = await DazhaoCore.getContentForGzhCustomCss(clonedDazhao, customCss, highlightCss, isMacStyle, false);

    // 在最终 HTML 上进行微信兼容性清理
    const parser = new DOMParser();
    const doc = parser.parseFromString(htmlResult, 'text/html');
    const root = doc.body.firstElementChild || doc.body;

    // 清理列表格式
    cleanListItems(root);

    // 压缩 HTML 以符合微信要求
    return minifyHtmlForWeChat(root.outerHTML);
}

/**
 * 压缩 HTML 以符合微信公众号要求
 * 微信富文本编辑器会将换行和多余空格显示出来，所以需要压缩
 * @param {string} html - 要压缩的 HTML 字符串
 * @returns {string} 压缩后的 HTML
 */
function minifyHtmlForWeChat(html) {
    return html
        .replace(/\r?\n/g, '')       // 移除所有换行符
        .replace(/>\s+</g, '><')     // 移除标签之间的空白
        .replace(/\s{2,}/g, ' ')     // 将多个连续空格压缩为单个
        .trim();                      // 移除首尾空白
}

// 提取通用的列表清理逻辑 - 针对微信兼容性优化
function cleanListItems(rootElement) {
    if (!rootElement) return;
    const doc = rootElement.ownerDocument || document;

    // 处理 li 元素
    rootElement.querySelectorAll('li').forEach(li => {
        // 检查并移除空的 li
        const cleanText = li.textContent.replace(/[\s\u200B-\u200D\uFEFF\xA0]/g, '');
        const hasMedia = li.querySelector('img, iframe, video, svg');

        if (cleanText.length === 0 && !hasMedia) {
            li.remove();
            return;
        }

        // 关键修复：将 li 的所有内容包裹在一个 section 中
        // 微信会把 li 中的不同内容分割成多个 section
        // 我们先用一个 section 包裹全部内容，这样微信就不会再拆分
        const wrapper = doc.createElement('section');
        wrapper.style.display = 'inline';

        // 移动所有子节点到 wrapper 中
        while (li.firstChild) {
            wrapper.appendChild(li.firstChild);
        }
        li.appendChild(wrapper);
    });

    // 移除空的 ul/ol 元素
    rootElement.querySelectorAll('ul, ol').forEach(list => {
        if (list.children.length === 0) {
            list.remove();
        }
    });
}

function getContentForMedium() {
    const dazhao = document.getElementById("dazhao");
    const clonedDazhao = dazhao.cloneNode(true);
    // 处理blockquote，移除<p>标签
    clonedDazhao.querySelectorAll('blockquote p').forEach(p => {
        const span = document.createElement('span');
        span.innerText = p.innerText + "\n\n";
        p.replaceWith(span);
    });
    // 处理代码块
    clonedDazhao.querySelectorAll('pre').forEach(p => {
        const code = p.querySelector('code');
        p.setAttribute("data-code-block-lang", "none");
        if (code) {
            // 获取 class 属性
            const classAttribute = code.getAttribute('class');
            // 提取语言
            if (classAttribute) {
                // 1. 分割类名并使用 find() 查找以 'language-' 开头的类
                const languageClass = classAttribute.split(' ').find(cls => cls.startsWith('language-'));

                // 2. 关键：检查 find() 的返回值是否有效（即不是 undefined）
                if (languageClass) {
                    // 3. 只有在找到匹配项时，才执行 replace() 来提取语言名
                    const language = languageClass.replace('language-', '');

                    if (language) {
                        p.setAttribute("data-code-block-lang", language);
                    }
                }
            }
            // 获取所有子 span 元素
            const spans = code.querySelectorAll('span');

            // 遍历每个 span 元素，将它们替换为它们的文本内容
            spans.forEach(span => {
                span.replaceWith(...span.childNodes); // 只替换标签，保留内容
            });
            // 如果不删除多余的换行符，编辑器会把代码块分割，暂时未找到好的解决方法
            code.innerHTML = code.innerHTML.replace(/\n+/g, '\n');
        }
        p.setAttribute("data-code-block-mode", "2");
    });
    // 处理table，转成ascii格式
    clonedDazhao.querySelectorAll('table').forEach(t => {
        const pre = document.createElement('pre');
        const code = document.createElement('code');
        code.innerText = tableToAsciiArt(t);
        pre.appendChild(code);
        pre.setAttribute("data-code-block-lang", "none");
        pre.setAttribute("data-code-block-mode", "2");
        t.replaceWith(pre);
    });
    // 处理嵌套ul li
    clonedDazhao.querySelectorAll('ul ul').forEach(ul => {
        transformUl(ul);  // 处理每个 <ul>
    });
    // 原样输出公式
    clonedDazhao.querySelectorAll("mjx-container").forEach(element => {
        const math = element.getAttribute("math");
        const parent = element.parentElement;
        element.remove();
        parent.innerHTML = math;
    });
    revertImages(clonedDazhao);
    return clonedDazhao.outerHTML;
}

function getPostprocessMarkdown() {
    return postprocessMarkdown;
}

function scroll(scrollFactor) {
    isScrollingFromScript = true;
    window.scrollTo(0, document.body.scrollHeight * scrollFactor);
    requestAnimationFrame(() => isScrollingFromScript = false);
}

function tableToAsciiArt(table) {
    const rows = Array.from(table.querySelectorAll('tr')).map(tr =>
        Array.from(tr.querySelectorAll('th, td')).map(td => td.innerText.trim())
    );

    if (rows.length === 0) return '';

    // 获取每列的最大宽度
    const columnWidths = rows[0].map((_, i) =>
        Math.max(...rows.map(row => row[i].length))
    );

    const horizontalLine = '+' + columnWidths.map(width => '-'.repeat(width + 2)).join('+') + '+\n';

    // 格式化行数据
    const formattedRows = rows.map(row =>
        '| ' + row.map((cell, i) => cell.padEnd(columnWidths[i])).join(' | ') + ' |\n'
    );

    // 构建最终的表格
    let asciiTable = horizontalLine;
    asciiTable += formattedRows[0];  // 表头
    asciiTable += horizontalLine;
    asciiTable += formattedRows.slice(1).join('');  // 表内容
    asciiTable += horizontalLine;

    return asciiTable;
}
// 递归处理所有嵌套的 <ul>，将其转换为 Medium 风格
function transformUl(ulElement) {
    // 先递归处理子 <ul>
    ulElement.querySelectorAll('ul').forEach(nestedUl => {
        transformUl(nestedUl);  // 递归调用处理嵌套 <ul>
    });

    // 把 <li> 转换成 Medium-friendly 格式
    let replaceString = Array.from(ulElement.children).map(item => item.outerHTML).join(' ');

    // 将 <li> 标签替换为 Medium 风格列表
    replaceString = replaceString.replace(/<li>/g, '<br>\n- ').replace(/<\/li>/g, '');

    // 将原来的 <ul> 替换为转换后的字符串
    ulElement.outerHTML = replaceString;
}

//// 非通用方法
window.addEventListener('message', (event) => {
    if (event.data) {

        if (event.data.type === 'onUpdate') {
            if (event.data.content) {
                setContent(event.data.content);
            }
            if (event.data.highlightCss) {
                setHighlight(event.data.highlightCss);
            }
            if (event.data.previewMode) {
                setPreviewMode(event.data.previewMode);
            }
            codeblockSettings = event.data.codeblockSettings;
            if (codeblockSettings) {
                macStyle = codeblockSettings.isMacStyle;
                if (macStyle) {
                    const style = document.createElement("style");
                    style.id = "macStyle";
                    style.textContent = macStyleCss;
                    document.head.appendChild(style);
                } else {
                    document.getElementById("macStyle")?.remove();
                }
            }
            paragraphSettings = event.data.paragraphSettings;
            if (event.data.themeValue) {
                setCustomTheme(`${event.data.themeValue}`);
            }
        } else if (event.data.type === 'onContentChange') {
            setContent(event.data.content);
        } else if (event.data.type === 'onPreviewModeChange') {

            setPreviewMode(event.data.previewMode);
        } else if (event.data.type === 'onFootnoteChange') {
            DazhaoCore.addFootnotes(false, document.getElementById("dazhao"));
        }
    }
});

window.onscroll = function () {
    if (!isScrollingFromScript) {
        const message = {
            type: 'rightScroll',
            value: { y0: window.scrollY / document.body.scrollHeight }
        };
        window.parent.postMessage(message, '*');
    }
};

window.addEventListener('click', function (event) {
    // 发送点击事件的消息到父页面
    window.parent.postMessage({ clicked: true }, '*');
});

window.addEventListener("load", (event) => {
    const message = {
        type: 'onRightReady'
    };
    window.parent.postMessage(message, '*');
});