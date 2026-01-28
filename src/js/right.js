/* global csstree, getCodeblockSettings, getParagraphSettings, stringToMap, handleImages, revertImages, serif */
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

const { markedHighlight } = globalThis.markedHighlight;
let postprocessMarkdown = '';
let isScrollingFromScript = false;
let customCss = '';
let highlightCss = '';
let codeblockSettings = getCodeblockSettings();
let paragraphSettings = getParagraphSettings();
let lastAppliedTheme = ''; // 记录最后应用的主题CSS
let macStyle = false;
// 变量已在 utils.js 中定义，此处直接使用
// const sansSerif = ...
// const monospace = ...

// ------- marked.js默认配置开始 -------
// 处理frontMatter的函数
function preprocess(markdown) {
    const { attributes, body } = window.frontMatter(markdown);
    let head = '';
    if (attributes['title']) {
        head = '# ' + attributes['title'] + '\n\n';
    }
    if (attributes['description']) {
        head += '> ' + attributes['description'] + '\n\n';
    }
    postprocessMarkdown = head + body;
    return postprocessMarkdown;
}
marked.use({ hooks: { preprocess } }); // marked加载frontMatter函数
marked.use(
    markedHighlight({
        // marked加载highlight函数
        langPrefix: 'hljs language-',
        highlight: function (code, language) {
            language = hljs.getLanguage(language) ? language : 'plaintext';
            return hljs.highlight(code, { language: language }).value;
        }
    })
);

const attributeImageExtension = {
    name: 'attributeImage',
    level: 'inline',
    start(src) {
        return src.indexOf('![');
    },
    tokenizer(src) {
        const rule = /^!\[([^\]]*)\]\(([^)]+)\)\{(.*?)\}/; // 匹配 ![](){}
        const match = rule.exec(src);
        if (match) {
            return {
                type: 'attributeImage',
                raw: match[0],
                alt: match[1],
                href: match[2],
                attrs: match[3]
            };
        }
        return undefined;
    },
    renderer(token) {
        const attrs = stringToMap(token.attrs);
        const attrStr = Array.from(attrs)
            .map(([k, v]) => {
                const isNumber = /^\d+$/.test(v);
                return `${k}:${isNumber ? v + 'px' : v}`;
            })
            .join('; ');
        return `<img src="${token.href}" alt="${token.alt}" style="${attrStr}">`;
    }
};

marked.use({ extensions: [attributeImageExtension] });

// 自定义渲染器
const renderer = marked.Renderer;
const parser = marked.Parser;

// 重写渲染标题的方法（h1 ~ h6）
renderer.heading = function (heading) {
    const text = parser.parseInline(heading.tokens);
    const level = heading.depth;
    // 返回带有 span 包裹的自定义标题
    return `<h${level}><span>${text}</span></h${level}>\n`;
};
// 重写渲染paragraph的方法以更好的显示行间公式
renderer.paragraph = function (paragraph) {
    const text = paragraph.text;
    if (text.length > 4 && (/\$\$[\s\S]*?\$\$/g.test(text) || /\\\[[\s\S]*?\\\]/g.test(text))) {
        return `${text}\n`;
    } else {
        return `<p>${parser.parseInline(paragraph.tokens)}</p>\n`;
    }
};

renderer.image = function (img, title, text) {
    let href = img.href;

    // 拦截并替换 via.placeholder.com 图片，解决旧内容的加载问题
    if (href && href.includes('via.placeholder.com')) {
        try {
            // 解析原始URL参数
            // 典型URL: https://via.placeholder.com/800x400/f8fafc/64748b?text=...
            const urlObj = new URL(href);
            const pathParts = urlObj.pathname.split('/'); // ["", "800x400", "f8fafc", "64748b"]

            if (pathParts.length >= 4) {
                const bg = pathParts[2];
                const color = pathParts[3];
                const textContent = urlObj.searchParams.get('text');

                if (bg && color && textContent) {
                    const svg = `
                    <svg width="800" height="400" xmlns="http://www.w3.org/2000/svg">
                        <rect width="100%" height="100%" fill="#${bg}"/>
                        <text x="50%" y="50%" font-family="'Microsoft YaHei', sans-serif" font-size="32" fill="#${color}" text-anchor="middle" dy=".3em">${textContent}</text>
                    </svg>`;

                    href = `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(svg)))}`;
                    console.log('✅ 已将旧版占位图转换为本地SVG');
                }
            }
        } catch (e) {
            console.error('转换占位图失败', e);
        }
    }
    if (!text) {
        text = '';
    }
    return `<img src="${href}" alt="${text}" title="${title || text}">`;
};

// 配置 marked.js 使用自定义的 Renderer
marked.use({
    renderer: renderer
});
// ------- marked.js默认配置完毕 -------
function getScrollFrame() {
    const height = document.body.scrollHeight;
    const width = document.getElementById('dazhao').offsetWidth;
    const fullWidth = document.body.scrollWidth;
    return { width, height, fullWidth };
}
function setStylesheet(id, href) {
    const style = document.createElement('link');
    style.setAttribute('id', id);
    style.setAttribute('rel', 'stylesheet');
    style.setAttribute('href', href);
    document.head.appendChild(style);
}
function setContent(content) {
    document.getElementById('dazhao')?.remove();
    const container = document.createElement('section');
    container.innerHTML = marked.parse(content);
    container.setAttribute('id', 'dazhao');
    container.setAttribute('class', 'preview');
    document.body.appendChild(container);
    MathJax.typeset();
    handleImages(container);
}
function setPreviewMode(mode) {
    document.getElementById('style')?.remove();
    setStylesheet('style', mode);
}
function setCustomTheme(css) {
    console.log('🎨 setCustomTheme 开始，CSS长度:', css ? css.length : 0);

    // 如果CSS和上次应用的相同，跳过
    if (css === lastAppliedTheme) {
        console.log('⏭️ 主题CSS未变化，跳过应用');
        return;
    }

    // 移除旧的主题样式
    const oldTheme = document.getElementById('theme');
    if (oldTheme) {
        oldTheme.remove();
        console.log('🗑️ 已移除旧主题样式');
    }

    if (!css) {
        console.log('⚠️ CSS为空，清空主题');
        lastAppliedTheme = '';
        return;
    }

    // 确保dazhao元素存在，如果不存在则等待
    const elementToReflow = document.getElementById('dazhao');
    if (!elementToReflow) {
        console.log('⏳ dazhao元素不存在，延迟100ms重试');
        // 延迟执行，等待内容加载
        setTimeout(() => setCustomTheme(css), 100);
        return;
    }

    console.log('✅ dazhao元素存在，开始应用主题');
    const style = document.createElement('style');
    style.setAttribute('id', 'theme');

    try {
        customCss = replaceCSSVariables(css);
        console.log('🔄 CSS变量替换完成，长度:', customCss.length);

        // 只有在代码块设置存在时才修改CSS
        if (codeblockSettings && codeblockSettings.fontFamily) {
            customCss = modifyCss(customCss, {
                '#dazhao pre code': [
                    {
                        property: 'font-family',
                        value: codeblockSettings.fontFamily,
                        append: true
                    }
                ],
                '#dazhao pre': [
                    {
                        property: 'font-size',
                        value: codeblockSettings.fontSize || '12px',
                        append: true
                    }
                ]
            });
            console.log('🔧 代码块样式已应用');
        }
    } catch (error) {
        console.error('❌ CSS处理失败:', error);
        customCss = css; // 使用原始CSS作为备用
    }

    // 应用段落设置
    if (paragraphSettings && paragraphSettings.isEnabled) {
        const classes = [];
        let fontFamilyClass = {};
        if (paragraphSettings.fontSize) {
            classes.push({ property: 'font-size', value: paragraphSettings.fontSize, append: true });
        }
        if (paragraphSettings.fontType) {
            if (paragraphSettings.fontType === 'serif') {
                fontFamilyClass = { property: 'font-family', value: serif, append: true };
                classes.push(fontFamilyClass);
            } else if (paragraphSettings.fontType === 'sans') {
                fontFamilyClass = { property: 'font-family', value: sansSerif, append: true };
                classes.push(fontFamilyClass);
            } else if (paragraphSettings.fontType === 'mono') {
                fontFamilyClass = { property: 'font-family', value: monospace, append: true };
                classes.push(fontFamilyClass);
            }
        }
        if (paragraphSettings.fontWeight) {
            classes.push({ property: 'font-weight', value: paragraphSettings.fontWeight, append: true });
        }
        if (paragraphSettings.wordSpacing) {
            classes.push({ property: 'letter-spacing', value: paragraphSettings.wordSpacing, append: true });
        }
        if (paragraphSettings.lineSpacing) {
            classes.push({ property: 'line-height', value: paragraphSettings.lineSpacing, append: true });
        }
        if (paragraphSettings.paragraphSpacing) {
            classes.push({ property: 'margin', value: `${paragraphSettings.paragraphSpacing} 0`, append: true });
        }
        customCss = modifyCss(customCss, {
            '#dazhao p': classes,
            '#dazhao ul': classes,
            '#dazhao h1': [fontFamilyClass],
            '#dazhao h2': [fontFamilyClass],
            '#dazhao h3': [fontFamilyClass],
            '#dazhao h4': [fontFamilyClass],
            '#dazhao h5': [fontFamilyClass],
            '#dazhao h6': [fontFamilyClass]
        });
    }

    try {
        style.textContent = customCss;
        document.head.appendChild(style);
        console.log('📝 主题样式已添加到页面');

        // 强制重新渲染样式
        const dazhaoElement = document.getElementById('dazhao');
        if (dazhaoElement) {
            // 触发重新计算样式
            dazhaoElement.style.display = 'none';
            dazhaoElement.offsetHeight; // 强制重排
            dazhaoElement.style.display = '';
            console.log('🔄 强制重新渲染完成');
        }

        // 记录成功应用的主题
        lastAppliedTheme = css;
        console.log('✅ 主题应用成功，已记录');

        // 验证样式是否真正应用
        const appliedStyle = document.getElementById('theme');
        if (appliedStyle && appliedStyle.textContent) {
            console.log('✅ 主题样式验证成功，内容长度:', appliedStyle.textContent.length);

            // 简化的验证日志
            if (dazhaoElement) {
                const computedStyle = window.getComputedStyle(dazhaoElement);
                console.log(
                    '🎨 当前样式 - 颜色:',
                    computedStyle.color,
                    '字体:',
                    computedStyle.fontFamily.substring(0, 30) + '...'
                );
            }
        } else {
            console.error('❌ 主题样式验证失败');
            lastAppliedTheme = ''; // 重置记录
        }
    } catch (error) {
        console.error('❌ 应用主题样式失败:', error);
        lastAppliedTheme = ''; // 重置记录
    }
}
function setHighlight(css) {
    document.getElementById('hljs')?.remove();
    if (css) {
        const style = document.createElement('style');
        style.setAttribute('id', 'hljs');
        highlightCss = css;
        style.textContent = css;
        document.head.appendChild(style);
    } else {
        highlightCss = '';
    }
}
function getContent() {
    const dazhao = document.getElementById('dazhao');
    const clonedDazhao = dazhao.cloneNode(true);
    const elements = clonedDazhao.querySelectorAll('mjx-container');
    elements.forEach((element) => {
        const svg = element.firstChild;
        const parent = element.parentElement;
        element.remove();
        const img = document.createElement('img');
        const encodedSVG = encodeURIComponent(svg.outerHTML);
        const dataURL = `data:image/svg+xml,${encodedSVG}`;
        img.setAttribute('src', dataURL);
        parent.appendChild(img);
    });
    revertImages(clonedDazhao);
    return clonedDazhao.outerHTML;
}
function getContentWithMathImg() {
    const dazhao = document.getElementById('dazhao');
    const clonedDazhao = dazhao.cloneNode(true);
    const elements = clonedDazhao.querySelectorAll('mjx-container');
    elements.forEach((element) => {
        const math = element.getAttribute('math');
        const parent = element.parentElement;
        element.remove();
        const img = document.createElement('img');
        img.setAttribute('alt', math);
        img.setAttribute('data-eeimg', 'true');
        img.setAttribute('style', 'margin: 0 auto; width: auto; max-width: 100%;');
        parent.appendChild(img);
    });
    revertImages(clonedDazhao);
    return clonedDazhao.outerHTML;
}
async function getContentForGzh() {
    const ast = csstree.parse(customCss, {
        context: 'stylesheet',
        positions: false,
        parseAtrulePrelude: false,
        parseCustomProperty: false,
        parseValue: false
    });

    const ast1 = csstree.parse(highlightCss, {
        context: 'stylesheet',
        positions: false,
        parseAtrulePrelude: false,
        parseCustomProperty: false,
        parseValue: false
    });

    ast.children.appendList(ast1.children);

    if (macStyle) {
        const macStyleResponse = await fetch('mac_style.css');
        const macStyleCss = await macStyleResponse.text();

        const ast2 = csstree.parse(macStyleCss, {
            context: 'stylesheet',
            positions: false,
            parseAtrulePrelude: false,
            parseCustomProperty: false,
            parseValue: false
        });
        ast.children.appendList(ast2.children);
    }

    const dazhao = document.getElementById('dazhao');
    const clonedDazhao = dazhao.cloneNode(true);

    csstree.walk(ast, {
        visit: 'Rule',
        enter(node, item, list) {
            const selectorList = node.prelude.children;
            if (selectorList) {
                selectorList.forEach((selectorNode) => {
                    const selector = csstree.generate(selectorNode);
                    // console.log(selector);

                    const declarations = node.block.children.toArray();
                    if (selector === '#dazhao') {
                        declarations.forEach((decl) => {
                            const value = csstree.generate(decl.value);
                            clonedDazhao.style[decl.property] = value;
                        });
                    } else {
                        const elements = clonedDazhao.querySelectorAll(selector);
                        elements.forEach((element) => {
                            declarations.forEach((decl) => {
                                const value = csstree.generate(decl.value);
                                element.style[decl.property] = value;
                            });
                        });
                    }
                });
            }
        }
    });

    // 处理公式
    let elements = clonedDazhao.querySelectorAll('mjx-container');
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
    // 处理代码块
    elements = clonedDazhao.querySelectorAll('pre code');
    elements.forEach((element) => {
        element.innerHTML = element.innerHTML
            .replace(/\n/g, '<br>')
            .replace(/(>[^<]+)|(^[^<]+)/g, (str) => str.replace(/\s/g, '&nbsp;'));
    });
    // 公众号不支持css伪元素，将伪元素样式提取出来拼接成一个span
    elements = clonedDazhao.querySelectorAll('h1, h2, h3, h4, h5, h6, blockquote, pre');
    elements.forEach((element) => {
        const afterResults = new Map();
        const beforeResults = new Map();
        csstree.walk(ast, {
            visit: 'Rule',
            enter(node) {
                const selector = csstree.generate(node.prelude); // 生成选择器字符串
                const tagName = element.tagName.toLowerCase();

                // 检查是否匹配 ::after 或 ::before
                if (selector.includes(`${tagName}::after`)) {
                    extractDeclarations(node, afterResults);
                } else if (selector.includes(`${tagName}::before`)) {
                    extractDeclarations(node, beforeResults);
                }
            }
        });
        if (afterResults.size > 0) {
            element.appendChild(buildPseudoSpan(afterResults));
        }
        if (beforeResults.size > 0) {
            element.insertBefore(buildPseudoSpan(beforeResults), element.firstChild);
        }
    });
    // 修复微信列表格式问题 (同步自 dazhao-handler.js)
    const lis = clonedDazhao.querySelectorAll('li');
    lis.forEach((li) => {
        // 1. 移除 li 内部空的 p 标签
        li.querySelectorAll('p').forEach((p) => {
            if (!p.textContent.trim() && !p.querySelector('img') && !p.querySelector('iframe')) {
                p.remove();
            }
        });

        // 2. 将 p 标签的内容解包到 li 直接子级 (微信不喜 li > p)
        const ps = li.querySelectorAll(':scope > p');
        if (ps.length > 0) {
            const fragment = document.createDocumentFragment();
            ps.forEach((p, index) => {
                while (p.firstChild) {
                    fragment.appendChild(p.firstChild);
                }
                // 如果不是最后一个P标签，且后面还有内容，添加换行以保持视觉分隔
                if (index < ps.length - 1) {
                    fragment.appendChild(document.createElement('br'));
                }
            });
            li.innerHTML = ''; // 清空 li
            li.appendChild(fragment);
        }

        // 3. 最后检查 li 是否为空 (使用增强的正则检查)
        const cleanText = li.textContent.replace(/[\s\u200B-\u200D\uFEFF\xA0]/g, '');
        const hasMedia = li.querySelector('img') || li.querySelector('iframe') || li.querySelector('video');

        if (cleanText.length === 0 && !hasMedia) {
            li.remove();
        }
    });

    revertImages(clonedDazhao);
    clonedDazhao.setAttribute('data-provider', 'Dazhao');
    return `${clonedDazhao.outerHTML.replace(/class="mjx-solid"/g, 'fill="none" stroke-width="70"')}`;
}
function extractDeclarations(ruleNode, resultMap) {
    csstree.walk(ruleNode.block, {
        visit: 'Declaration',
        enter(declNode) {
            const property = declNode.property;
            const value = csstree.generate(declNode.value);
            resultMap.set(property, value);
        }
    });
}
function getContentForMedium() {
    const dazhao = document.getElementById('dazhao');
    const clonedDazhao = dazhao.cloneNode(true);
    // 处理blockquote，移除<p>标签
    clonedDazhao.querySelectorAll('blockquote p').forEach((p) => {
        const span = document.createElement('span');
        span.innerText = p.innerText + '\n\n';
        p.replaceWith(span);
    });
    // 处理代码块
    clonedDazhao.querySelectorAll('pre').forEach((p) => {
        const code = p.querySelector('code');
        p.setAttribute('data-code-block-lang', 'none');
        if (code) {
            // 获取 class 属性
            const classAttribute = code.getAttribute('class');
            // 提取语言
            if (classAttribute) {
                const language = classAttribute
                    .split(' ')
                    .find((cls) => cls.startsWith('language-'))
                    .replace('language-', '');
                if (language) {
                    p.setAttribute('data-code-block-lang', language);
                }
            }
            // 获取所有子 span 元素
            const spans = code.querySelectorAll('span');

            // 遍历每个 span 元素，将它们替换为它们的文本内容
            spans.forEach((span) => {
                span.replaceWith(...span.childNodes); // 只替换标签，保留内容
            });
            // 如果不删除多余的换行符，编辑器会把代码块分割，暂时未找到好的解决方法
            code.innerHTML = code.innerHTML.replace(/\n+/g, '\n');
        }
        p.setAttribute('data-code-block-mode', '2');
    });
    // 处理table，转成ascii格式
    clonedDazhao.querySelectorAll('table').forEach((t) => {
        const pre = document.createElement('pre');
        const code = document.createElement('code');
        code.innerText = tableToAsciiArt(t);
        pre.appendChild(code);
        pre.setAttribute('data-code-block-lang', 'none');
        pre.setAttribute('data-code-block-mode', '2');
        t.replaceWith(pre);
    });
    // 处理嵌套ul li
    clonedDazhao.querySelectorAll('ul ul').forEach((ul) => {
        transformUl(ul); // 处理每个 <ul>
    });
    // 原样输出公式
    clonedDazhao.querySelectorAll('mjx-container').forEach((element) => {
        const math = element.getAttribute('math');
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
    requestAnimationFrame(() => (isScrollingFromScript = false));
}
function addFootnotes(listStyle) {
    const footnotes = [];
    let footnoteIndex = 0;
    const links = document.querySelectorAll('a[href]'); // 获取所有带有 href 的 a 元素
    links.forEach((linkElement) => {
        const title = linkElement.textContent || linkElement.innerText;
        const href = linkElement.getAttribute('href');

        // 添加脚注并获取脚注编号
        footnotes.push([++footnoteIndex, title, href]);

        // 在链接后插入脚注标记
        const footnoteMarker = document.createElement('sup');
        footnoteMarker.setAttribute('class', 'footnote');
        footnoteMarker.innerHTML = `[${footnoteIndex}]`;
        linkElement.after(footnoteMarker);
    });
    if (footnoteIndex > 0) {
        if (!listStyle) {
            const footnoteArray = footnotes.map((x) => {
                if (x[1] === x[2]) {
                    return `<p><span class="footnote-num">[${x[0]}]</span><span class="footnote-txt"><i>${x[1]}</i></span></p>`;
                }
                return `<p><span class="footnote-num">[${x[0]}]</span><span class="footnote-txt">${x[1]}: <i>${x[2]}</i></span></p>`;
            });
            const footnotesHtml = `<h3>引用链接</h3><section id="footnotes">${footnoteArray.join('')}</section>`;
            document.getElementById('dazhao').innerHTML += footnotesHtml;
        } else {
            const footnoteArray = footnotes.map((x) => {
                if (x[1] === x[2]) {
                    return `<li id="#footnote-${x[0]}">[${x[0]}]: <i>${x[1]}</i></li>`;
                }
                return `<li id="#footnote-${x[0]}">[${x[0]}] ${x[1]}: <i>${x[2]}</i></li>`;
            });
            const footnotesHtml = `<h3>引用链接</h3><div id="footnotes"><ul>${footnoteArray.join('')}</ul></div>`;
            document.getElementById('dazhao').innerHTML += footnotesHtml;
        }
    }
}
function tableToAsciiArt(table) {
    const rows = Array.from(table.querySelectorAll('tr')).map((tr) =>
        Array.from(tr.querySelectorAll('th, td')).map((td) => td.innerText.trim())
    );

    if (rows.length === 0) {
        return '';
    }

    // 获取每列的最大宽度
    const columnWidths = rows[0].map((_, i) => Math.max(...rows.map((row) => row[i].length)));

    const horizontalLine = '+' + columnWidths.map((width) => '-'.repeat(width + 2)).join('+') + '+\n';

    // 格式化行数据
    const formattedRows = rows.map((row) => '| ' + row.map((cell, i) => cell.padEnd(columnWidths[i])).join(' | ') + ' |\n');

    // 构建最终的表格
    let asciiTable = horizontalLine;
    asciiTable += formattedRows[0]; // 表头
    asciiTable += horizontalLine;
    asciiTable += formattedRows.slice(1).join(''); // 表内容
    asciiTable += horizontalLine;

    return asciiTable;
}
// 递归处理所有嵌套的 <ul>，将其转换为 Medium 风格
function transformUl(ulElement) {
    // 先递归处理子 <ul>
    ulElement.querySelectorAll('ul').forEach((nestedUl) => {
        transformUl(nestedUl); // 递归调用处理嵌套 <ul>
    });

    // 把 <li> 转换成 Medium-friendly 格式
    let replaceString = Array.from(ulElement.children)
        .map((item) => item.outerHTML)
        .join(' ');

    // 将 <li> 标签替换为 Medium 风格列表
    replaceString = replaceString.replace(/<li>/g, '<br>\n- ').replace(/<\/li>/g, '');

    // 将原来的 <ul> 替换为转换后的字符串
    ulElement.outerHTML = replaceString;
}

function replaceCSSVariables(css) {
    // 正则表达式用于匹配变量定义，例如 --sans-serif-font: ...
    const variablePattern = /--([a-zA-Z0-9-]+):\s*([^;()]*\((?:[^()]*|\([^()]*\))*\)[^;()]*|[^;]+);/g;
    // 正则表达式用于匹配使用 var() 的地方
    const varPattern = /var\(--([a-zA-Z0-9-]+)\)/g;

    const cssVariables = {};

    // 1. 提取变量定义并存入字典
    let match;
    const originalCss = css;
    variablePattern.lastIndex = 0; // 重置正则表达式索引

    while ((match = variablePattern.exec(originalCss)) !== null) {
        const variableName = match[1];
        const variableValue = match[2].trim().replace(/\n/g, '');

        // 将变量存入字典
        cssVariables[variableName] = variableValue;
    }

    // 确保默认字体变量存在
    if (!cssVariables['sans-serif-font']) {
        cssVariables['sans-serif-font'] = sansSerif;
    }

    if (!cssVariables['monospace-font']) {
        cssVariables['monospace-font'] = monospace;
    }

    // 2. 递归解析 var() 引用为字典中对应的值
    function resolveVariable(value, variables, resolved = new Set()) {
        // 如果已经解析过这个值，则返回原始值以避免死循环
        if (resolved.has(value)) {
            return value;
        }

        resolved.add(value);
        let resolvedValue = value;

        // 重置正则表达式索引
        const localVarPattern = /var\(--([a-zA-Z0-9-]+)\)/g;
        let varMatch;

        while ((varMatch = localVarPattern.exec(resolvedValue)) !== null) {
            const varName = varMatch[1];

            // 查找对应的变量值，如果变量引用另一个变量，递归解析
            if (variables[varName]) {
                const resolvedVar = resolveVariable(variables[varName], variables, resolved);
                resolvedValue = resolvedValue.replace(varMatch[0], resolvedVar);
                // 重置索引以重新开始匹配
                localVarPattern.lastIndex = 0;
            }
        }
        return resolvedValue;
    }

    // 3. 替换所有变量引用
    for (const key in cssVariables) {
        const resolvedValue = resolveVariable(cssVariables[key], cssVariables);
        cssVariables[key] = resolvedValue;
    }

    // 4. 替换 CSS 中的 var() 引用
    let modifiedCSS = css;
    varPattern.lastIndex = 0; // 重置正则表达式索引

    // 使用全局替换而不是循环匹配
    modifiedCSS = modifiedCSS.replace(/var\(--([a-zA-Z0-9-]+)\)/g, (matchStr, varName) => {
        if (cssVariables[varName]) {
            return cssVariables[varName];
        }
        return matchStr; // 如果找不到变量定义，保持原样
    });

    // 移除 :root 规则
    const finalCSS = modifiedCSS.replace(/:root\s*\{[^}]*\}/g, '');

    return finalCSS;
}

function buildPseudoSpan(beforeRresults) {
    // 创建一个新的 <span> 元素
    const span = document.createElement('section');
    // 将伪类的内容和样式应用到 <span> 标签
    if (beforeRresults.get('content')) {
        span.textContent = beforeRresults.get('content').replace(/['"]/g, '');
        beforeRresults.delete('content');
    }
    for (const [k, v] of beforeRresults) {
        if (v.includes('url(')) {
            const svgMatch = v.match(/data:image\/svg\+xml;utf8,(.*<\/svg>)/);
            const base64SvgMatch = v.match(/data:image\/svg\+xml;base64,([^"')]*)[("']?\)/);
            const httpMatch = v.match(/(?:"|')?(https?[^"')]*)(?:"|')?\)/);
            if (svgMatch) {
                const svgCode = decodeURIComponent(svgMatch[1]);
                span.innerHTML = svgCode;
            } else if (base64SvgMatch) {
                const decodedString = atob(base64SvgMatch[1]);
                span.innerHTML = decodedString;
            } else if (httpMatch) {
                const img = document.createElement('img');
                img.src = httpMatch[1];
                img.setAttribute('style', 'vertical-align: top;');
                span.appendChild(img);
            }
            beforeRresults.delete(k);
        }
    }
    const entries = Array.from(beforeRresults.entries());
    const cssString = entries.map(([key, value]) => `${key}: ${value}`).join('; ');
    span.style.cssText = cssString;
    return span;
}
function removeComments(input) {
    // 正则表达式：匹配单行和多行注释
    const pattern = /\/\*[\s\S]*?\*\//gm;

    // 使用正则表达式替换匹配的注释部分为空字符串
    const output = input.replace(pattern, '');

    // 返回去除了注释的字符串
    return output;
}

function modifyCss(cssContent, updates) {
    const ast = csstree.parse(cssContent, {
        context: 'stylesheet',
        positions: false,
        parseAtrulePrelude: false,
        parseCustomProperty: false,
        parseValue: false
    });

    csstree.walk(ast, {
        visit: 'Rule',
        leave: (node, item, list) => {
            if (node.prelude.type !== 'SelectorList') {
                return;
            }

            const selectors = node.prelude.children.toArray().map((sel) => csstree.generate(sel));
            if (selectors) {
                const selector = selectors[0];
                const update = updates[selector];
                if (!update) {
                    return;
                }

                for (const { property, value, append } of update) {
                    if (value) {
                        let found = false;
                        csstree.walk(node.block, (decl) => {
                            if (decl.type === 'Declaration' && decl.property === property) {
                                decl.value = csstree.parse(value, { context: 'value' });
                                found = true;
                            }
                        });
                        if (!found && append) {
                            node.block.children.prepend(
                                list.createItem({
                                    type: 'Declaration',
                                    property,
                                    value: csstree.parse(value, { context: 'value' })
                                })
                            );
                        }
                    }
                }
            }
        }
    });

    return csstree.generate(ast);
}

//// 非通用方法
window.addEventListener('message', (event) => {
    if (event.data) {
        console.log('📨 收到消息:', event.data.type);

        if (event.data.type === 'onUpdate') {
            console.log('🔄 处理onUpdate消息');

            // 先设置内容
            if (event.data.content) {
                console.log('📄 设置内容，长度:', event.data.content.length);
                setContent(event.data.content);
            }

            // 设置高亮样式
            if (event.data.highlightCss) {
                console.log('🌈 设置高亮CSS');
                setHighlight(event.data.highlightCss);
            }

            // 设置预览模式
            if (event.data.previewMode) {
                console.log('📱 设置预览模式:', event.data.previewMode);
                setPreviewMode(event.data.previewMode);
            }

            // 更新代码块设置
            if (event.data.codeblockSettings) {
                console.log('⚙️ 更新代码块设置');
                codeblockSettings = event.data.codeblockSettings;
                macStyle = codeblockSettings.isMacStyle;
                if (macStyle) {
                    setStylesheet('macStyle', 'mac_style.css');
                } else {
                    document.getElementById('macStyle')?.remove();
                }
            }

            // 更新段落设置
            if (event.data.paragraphSettings) {
                console.log('📝 更新段落设置');
                paragraphSettings = event.data.paragraphSettings;
            }

            // 最后设置主题（确保内容已经加载）
            if (event.data.themeValue) {
                console.log('🎨 准备应用主题，CSS长度:', event.data.themeValue.length);
                // 延迟一点时间确保内容已经渲染
                setTimeout(() => {
                    setCustomTheme(event.data.themeValue);
                }, 50);
            } else {
                console.log('⚠️ onUpdate消息中没有themeValue');
                // 如果没有主题但有之前的主题，重新应用
                if (lastAppliedTheme) {
                    console.log('🔄 重新应用上次的主题');
                    setTimeout(() => {
                        setCustomTheme(lastAppliedTheme);
                    }, 50);
                }
            }
        } else if (event.data.type === 'onContentChange') {
            console.log('📄 处理onContentChange消息');
            setContent(event.data.content);
            // 内容更新后，如果有当前主题，重新应用
            if (lastAppliedTheme) {
                console.log('🔄 内容更新后重新应用主题');
                setTimeout(() => {
                    setCustomTheme(lastAppliedTheme);
                }, 50);
            }
        } else if (event.data.type === 'onPeviewModeChange') {
            console.log('📱 处理预览模式变更');
            setPreviewMode(event.data.previewMode);
        } else if (event.data.type === 'onFootnoteChange') {
            console.log('📚 处理脚注变更');
            addFootnotes();
        } else if (event.data.type === 'inspectTheme') {
            console.log('🔍 处理主题检查请求');
            inspectCurrentTheme();
        }
    }
});

// 主题检查函数
function inspectCurrentTheme() {
    const themeElement = document.getElementById('theme');
    const dazhaoElement = document.getElementById('dazhao');
    const allStylesheets = document.querySelectorAll('style, link[rel="stylesheet"]');

    let computedStyle = null;
    if (dazhaoElement) {
        computedStyle = {
            color: window.getComputedStyle(dazhaoElement).color,
            fontFamily: window.getComputedStyle(dazhaoElement).fontFamily,
            fontSize: window.getComputedStyle(dazhaoElement).fontSize,
            backgroundColor: window.getComputedStyle(dazhaoElement).backgroundColor
        };
    }

    const inspectionResult = {
        type: 'themeInspection',
        themeId: themeElement ? themeElement.id : null,
        cssLength: themeElement ? themeElement.textContent.length : 0,
        dazhaoExists: !!dazhaoElement,
        stylesheetCount: allStylesheets.length,
        computedStyle: computedStyle,
        lastAppliedTheme: lastAppliedTheme ? lastAppliedTheme.length : 0,
        customCss: customCss ? customCss.length : 0
    };

    console.log('🔍 主题检查结果:', inspectionResult);

    // 发送检查结果到父窗口
    window.parent.postMessage(inspectionResult, '*');
}
window.onscroll = function () {
    if (!isScrollingFromScript) {
        const message = {
            type: 'rightScroll',
            value: { y0: window.scrollY / document.body.scrollHeight }
        };
        window.parent.postMessage(message, '*');
    }
};
window.addEventListener('click', function (_event) {
    // 发送点击事件的消息到父页面
    window.parent.postMessage({ clicked: true }, '*');
});
window.addEventListener('load', (_event) => {
    const message = {
        type: 'onRightReady'
    };
    window.parent.postMessage(message, '*');
});
