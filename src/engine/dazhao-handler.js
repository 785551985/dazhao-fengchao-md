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

let postprocessMarkdown = '';
let isScrollingFromScript = false;
let codeblockSettings = getCodeblockSettings();
let paragraphSettings = getParagraphSettings();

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

// 修复 CommonMark/marked 解析中文标点紧贴 **加粗** 失败的问题（跳过代码块与行内代码）
function fixChineseBoldMarkdown(md) {
    if (!md || typeof md !== 'string') return md;
    const segments = md.split(/(```[\s\S]*?```|`[^`\n]+`)/g);
    const edgePunct = /[“”‘’「」『』（）()【】\[\]《》〈〉。，、！？!?:：；;…—~·]/;
    return segments
        .map((seg, idx) => {
            if (idx % 2 === 1) return seg; // 保护代码块和行内代码
            return seg.replace(/\*\*([^*\n]+?)\*\*/g, (full, inner) => {
                const trimmed = inner.trim();
                if (!trimmed) return full;
                const firstChar = trimmed[0];
                const lastChar = trimmed[trimmed.length - 1];
                if (edgePunct.test(firstChar) || edgePunct.test(lastChar)) {
                    return `<strong>${inner}</strong>`;
                }
                return full;
            });
        })
        .join('');
}

function getActiveCardThemePalette() {
    const pal = typeof deriveAccentPalette === 'function' ? deriveAccentPalette(_activeAccentColor) : null;
    if (pal) {
        return { sig: _activeThemeSignature, ...pal, badgeText: '#ffffff' };
    }
    const presets = {
        'medical-pro': { main: '#1d4ed8', dark: '#1e3a8a', soft: '#eff6ff', tint: '#dbeafe', border: '#bfdbfe', badgeText: '#ffffff' },
        'dazhao-tech': { main: '#0891b2', dark: '#0e7490', soft: '#f0fdfa', tint: '#ccfbf1', border: '#a5f3fc', badgeText: '#ffffff' },
        'gynecology': { main: '#be185d', dark: '#9d174d', soft: '#fdf2f8', tint: '#fce7f3', border: '#fbcfe8', badgeText: '#ffffff' },
        'tcm': { main: '#8c2420', dark: '#7c2d12', soft: '#faf6f0', tint: '#f3e8d8', border: '#e7dfd5', badgeText: '#faf6f0' },
        'warm-care': { main: '#d97706', dark: '#9a3412', soft: '#fffbf5', tint: '#fef3c7', border: '#fde6c8', badgeText: '#ffffff' },
        'bamboo-zen': { main: '#2d6a4f', dark: '#1b4332', soft: '#f4fbf7', tint: '#d8f3dc', border: '#b7e4c7', badgeText: '#ffffff' },
        'editorial': { main: '#0f766e', dark: '#134e4a', soft: '#f0fdfa', tint: '#ccfbf1', border: '#99f6e4', badgeText: '#ffffff' },
        'aurora-glass': { main: '#6366f1', dark: '#312e81', soft: '#eef2ff', tint: '#e0e7ff', border: '#c7d2fe', badgeText: '#ffffff' },
        'luxury-gold': { main: '#b48a48', dark: '#18181b', soft: '#fbf9f5', tint: '#f5ecd9', border: '#e5d4b3', badgeText: '#ffffff' },
        'neo-brutal': { main: '#18181b', dark: '#18181b', soft: '#ffffff', tint: '#fef08a', border: '#18181b', badgeText: '#18181b' },
        'gallery-mono': { main: '#18181b', dark: '#18181b', soft: '#fafafa', tint: '#f4f4f5', border: '#e4e4e7', badgeText: '#ffffff' }
    };
    const chosen = presets[_activeThemeSignature] || { main: '#0891b2', dark: '#0f172a', soft: '#f8fafc', tint: '#e0f2fe', border: '#bae6fd', badgeText: '#ffffff' };
    return { sig: _activeThemeSignature, ...chosen };
}

// 文内高阶排版卡片预处理：将 :::compare / :::stat / :::tip 转为 100% 微信兼容行内 HTML 卡片
function renderEditorialCards(md) {
    if (!md || typeof md !== 'string') return md;
    const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const escRich = (s) => esc(s).replace(/\*\*([^*\n]+?)\*\*/g, '<strong>$1</strong>');
    const p = getActiveCardThemePalette();
    const isBrutal = p.sig === 'neo-brutal';
    const cardShadow = isBrutal ? 'box-shadow:3px 3px 0 #18181b;' : '';

    // 1. 误区 vs 真相 上下双层对照卡（手机竖屏舒展不拥挤，且真相栏跟随当前主题色系）
    let out = md.replace(/:::compare\s*\r?\n([\s\S]*?)\r?\n:::/g, (_, body) => {
        const lines = body.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
        let leftTitle = '常见误区';
        let leftText = '';
        let rightTitle = '科学真相';
        let rightText = '';
        lines.forEach((line) => {
            if (/^(误区|错|错误|旧观念)[:：]/.test(line)) {
                const m = line.match(/^([^:：]+)[:：](.*)$/);
                if (m) { leftTitle = m[1].trim(); leftText = m[2].trim(); }
            } else if (/^(真相|对|正确|建议|新观念)[:：]/.test(line)) {
                const m = line.match(/^([^:：]+)[:：](.*)$/);
                if (m) { rightTitle = m[1].trim(); rightText = m[2].trim(); }
            } else if (!leftText) {
                leftText = line;
            } else {
                rightText = (rightText ? rightText + ' ' : '') + line;
            }
        });
        const outerBorder = isBrutal ? '1.5px solid #18181b' : `1px solid ${p.border}`;
        return `\n<section data-ed-card="compare" style="margin:22px 0;border:${outerBorder};border-radius:10px;overflow:hidden;${cardShadow}">
<section data-ed-role="compare-wrong" style="background:#fafafa;padding:13px 16px;border-bottom:1px solid #e4e4e7;">
<span data-ed-role="compare-wrong-badge" style="display:inline-block;font-size:11.5px;font-weight:700;color:#71717a;background:#f4f4f5;padding:2px 9px;border-radius:99px;margin-bottom:7px;">✕ ${esc(leftTitle)}</span>
<p data-ed-role="compare-wrong-text" style="margin:0;font-size:14px;line-height:1.75;color:#52525b;">${escRich(leftText)}</p>
</section>
<section data-ed-role="compare-right" style="background:${p.soft};padding:13px 16px;">
<span data-ed-role="compare-right-badge" style="display:inline-block;font-size:11.5px;font-weight:700;color:${p.badgeText};background:${p.main};padding:2px 9px;border-radius:99px;margin-bottom:7px;">✓ ${esc(rightTitle)}</span>
<p data-ed-role="compare-right-text" style="margin:0;font-size:14px;line-height:1.75;color:${p.dark};font-weight:500;">${escRich(rightText)}</p>
</section>
</section>\n`;
    });

    // 2. 核心数据大字卡（颜色跟随当前主题）
    out = out.replace(/:::stat\s*\r?\n([\s\S]*?)\r?\n:::/g, (_, body) => {
        const lines = body.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
        let num = '80%';
        let title = '';
        let desc = '';
        lines.forEach((line) => {
            if (/^(数字|数据)[:：]/.test(line)) num = line.replace(/^[^:：]+[:：]/, '').trim();
            else if (/^(标题|结论)[:：]/.test(line)) title = line.replace(/^[^:：]+[:：]/, '').trim();
            else if (/^(说明|补充)[:：]/.test(line)) desc = line.replace(/^[^:：]+[:：]/, '').trim();
            else if (!title) title = line;
            else desc = (desc ? desc + ' ' : '') + line;
        });
        const boxBorder = isBrutal ? '1.5px solid #18181b' : `1px solid ${p.border}`;
        return `\n<section data-ed-card="stat" style="margin:22px 0;padding:20px 18px;background:${p.soft};border:${boxBorder};border-radius:12px;text-align:center;${cardShadow}">
<span data-ed-role="stat-num" style="display:block;font-size:36px;font-weight:800;color:${p.main};line-height:1.15;letter-spacing:-0.02em;font-family:-apple-system,BlinkMacSystemFont,Arial,sans-serif;margin-bottom:6px;">${esc(num)}</span>
${title ? `<span data-ed-role="stat-title" style="display:block;font-size:15px;font-weight:700;color:${p.dark};margin-bottom:4px;">${esc(title)}</span>` : ''}
${desc ? `<span data-ed-role="stat-desc" style="display:block;font-size:13px;color:#64748b;line-height:1.65;">${esc(desc)}</span>` : ''}
</section>\n`;
    });

    // 3. 专家寄语 / 温馨提示卡（徽章、左竖线与底色跟随当前主题）
    out = out.replace(/:::tip(?:[ \t]+([^\r\n]+))?\s*\r?\n([\s\S]*?)\r?\n:::/g, (_, rawTitle, body) => {
        const badge = (rawTitle || '医生提醒').trim();
        const contentHtml = escRich(body.trim()).replace(/\r?\n/g, '<br/>');
        const boxBorder = isBrutal ? '1.5px solid #18181b' : `1px solid ${p.border}`;
        const badgeBg = isBrutal ? p.tint : p.main;
        const badgeColor = isBrutal ? '#18181b' : p.badgeText;
        const badgeBorder = isBrutal ? 'border:1px solid #18181b;' : '';
        return `\n<section data-ed-card="tip" style="margin:20px 0;padding:14px 16px;background:${p.soft};border:${boxBorder};border-left:3.5px solid ${p.main};border-radius:10px;${cardShadow}">
<span data-ed-role="tip-badge" style="display:inline-block;font-size:11.5px;font-weight:700;color:${badgeColor};background:${badgeBg};${badgeBorder}padding:2px 9px;border-radius:5px;margin-bottom:8px;letter-spacing:0.04em;">${esc(badge)}</span>
<p data-ed-role="tip-text" style="margin:0;font-size:14px;line-height:1.8;color:${p.dark};">${contentHtml}</p>
</section>\n`;
    });

    // 4. 固定机构信息底卡（紧凑 4 项：机构名称、营业/门诊时间、联系方式、地点）
    out = out.replace(/:::orgcard\s*\r?\n([\s\S]*?)\r?\n:::/g, (_, body) => {
        let orgName = '';
        const rows = [];
        body.split(/\r?\n/).forEach((line) => {
            const trimmed = line.trim();
            if (!trimmed) return;
            const m = trimmed.match(/^([^：:]{2,8})[：:]\s*(.+)$/);
            if (!m) return;
            const label = m[1].trim();
            const val = m[2].trim();
            if (!val) return;
            if (/^(?:名称|机构|机构名称|医院|品牌)$/.test(label)) {
                orgName = val;
            } else {
                rows.push({ label, val });
            }
        });
        if (!orgName && rows.length === 0) return '';
        const boxBorder = isBrutal ? '1.5px solid #18181b' : `1px solid ${p.border}`;
        const rowsHtml = rows
            .map(
                (r) =>
                    `<p style="margin:4px 0 0;font-size:13px;line-height:1.65;color:#52525b;"><span data-ed-role="org-label" style="color:${p.dark};font-weight:600;margin-right:6px;">${esc(r.label)}</span>${esc(r.val)}</p>`
            )
            .join('');
        return `\n<section data-ed-card="orgcard" style="margin:24px 0 10px;padding:14px 16px;background:${p.soft};border:${boxBorder};border-radius:10px;text-align:left;${cardShadow}">
${orgName ? `<p data-ed-role="org-name" style="margin:0 0 ${rows.length ? '8px' : '0'};padding-bottom:${rows.length ? '7px' : '0'};border-bottom:${rows.length ? `1px solid ${p.border}` : 'none'};font-size:14.5px;font-weight:700;color:${p.dark};line-height:1.45;"><span data-ed-role="org-dot" style="display:inline-block;width:6px;height:6px;border-radius:50%;background:${p.main};vertical-align:middle;margin-right:8px;margin-top:-2px;"></span>${esc(orgName)}</p>` : ''}
${rowsHtml}
</section>\n`;
    });

    return out;
}

// 过滤公众号/富文本排版中的系统 Emoji 图标，保持杂志级纯净高级感（不影响贴图号纯文本区）
function stripEditorialEmojis(md) {
    return String(md || '')
        .replace(/[0-9#*]\uFE0F?\u20E3\s*/g, '')
        .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, '')
        .replace(/^(#{1,6})\s+/gm, '$1 ')
        .replace(/[ \t]{2,}/g, ' ');
}

async function setContent(content) {
    let container = document.getElementById('dazhao');
    if (!container) {
        container = document.createElement('section');
        container.setAttribute('id', 'dazhao');
        container.setAttribute('class', 'preview');
        document.body.appendChild(container);
    }
    // 强制在这个元素上添加 class="preview"
    container.classList.add('preview');

    const preHandlerContent = await DazhaoCore.handleFrontMatter(content);
    let body = preHandlerContent.body;
    if (preHandlerContent.title) {
        body = `# ${preHandlerContent.title}\n\n${body}`;
    }
    postprocessMarkdown = body;
    if (typeof window.__ensureMathEngine === 'function' && /\$\$|\$[^$\n]+\$|\\\(|\\\[/.test(body)) {
        await window.__ensureMathEngine();
    }
    container.innerHTML = await DazhaoCore.renderMarkdown(fixChineseBoldMarkdown(renderEditorialCards(stripEditorialEmojis(body))));
    handleImages(container);
    // 修复预览时的列表格式问题
    cleanListItems(container);
    syncThemeSectionHeaders();
    initImageHoverToolbar();
}

// 全主题结构美学引擎：为每套主题注入独一无二且 100% 微信白名单兼容的真实 DOM 章节头结构
let _activeThemeSignature = 'default';
let _activeAccentColor = '';

// 根据单一品牌主色自动衍生同色系高级浅底/柔边框/深标题色（全部输出标准十六进制，微信 100% 兼容）
function deriveAccentPalette(hex) {
    if (!hex || !/^#[0-9a-f]{6}$/i.test(hex)) return null;
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    const toHex = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
    const mixWhite = (ratio) =>
        `#${toHex(r + (255 - r) * ratio)}${toHex(g + (255 - g) * ratio)}${toHex(b + (255 - b) * ratio)}`;
    const darken = (ratio) =>
        `#${toHex(r * (1 - ratio))}${toHex(g * (1 - ratio))}${toHex(b * (1 - ratio))}`;
    return {
        main: hex,
        dark: darken(0.18),
        soft: mixWhite(0.93),
        tint: mixWhite(0.84),
        border: mixWhite(0.72)
    };
}

function detectThemeSignature(css) {
    if (typeof css !== 'string') return 'default';
    if (css.includes('/* 极简画廊')) return 'gallery-mono';
    if (css.includes('/* 三甲医典')) return 'medical-pro';
    if (css.includes('/* 杂志编辑部')) return 'editorial';
    if (css.includes('/* 暖阳关怀')) return 'warm-care';
    if (css.includes('/* 青竹雅韵')) return 'bamboo-zen';
    if (css.includes('/* 岐黄中医')) return 'tcm';
    if (css.includes('/* 黑金高定')) return 'luxury-gold';
    if (css.includes('/* 硬核贴纸')) return 'neo-brutal';
    if (css.includes('/* 弥散极光')) return 'aurora-glass';
    if (css.includes('馨海妇科') || css.includes('--gyn-primary')) return 'gynecology';
    if (css.includes('--dazhao-primary')) return 'dazhao-tech';
    return 'default';
}

const CN_CHAPTER_NUMS = ['壹', '贰', '叁', '肆', '伍', '陆', '柒', '捌', '玖', '拾', '拾壹', '拾贰'];

function syncThemeSectionHeaders() {
    const container = document.getElementById('dazhao');
    if (!container) return;
    const sig = _activeThemeSignature;

    const allHeadings = container.querySelectorAll('h2, h3');
    allHeadings.forEach((el) => {
        if (!el.dataset.rawHeading) {
            el.dataset.rawHeading = el.textContent || '';
        }
        if (el.dataset.themeEnhanced) {
            el.textContent = el.dataset.rawHeading.trim();
            el.removeAttribute('style');
            delete el.dataset.themeEnhanced;
        }
    });

    const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    if (sig === 'default') {
        decorateEndingQuestion(container, esc);
        syncEditorialCardThemes(container);
        return;
    }

    const h2List = container.querySelectorAll('h2');
    const rawTargetList = Array.from(h2List.length > 0 ? h2List : container.querySelectorAll('h3'));
    // 兜底：若最后一个 ##/### 是文末孤立的长互动问句（后面无正文段落，遇到 <hr> 底部模板分隔线即止），自动降级为普通收尾段落
    if (rawTargetList.length >= 2) {
        const lastEl = rawTargetList[rawTargetList.length - 1];
        const lastText = (lastEl.dataset.rawHeading || lastEl.textContent || '').trim();
        let hasBodyAfter = false;
        let sib = lastEl.nextElementSibling;
        while (sib) {
            if (sib.tagName === 'HR' || sib.classList?.contains('dazhao-footer') || sib.getAttribute?.('data-ed-card') === 'orgcard') break;
            if ((sib.textContent || '').trim()) {
                hasBodyAfter = true;
                break;
            }
            sib = sib.nextElementSibling;
        }
        if (!hasBodyAfter && /[？?]\s*$/.test(lastText) && lastText.length >= 12) {
            const p = document.createElement('p');
            p.textContent = lastText;
            p.setAttribute('style', 'margin: 22px 0 8px; line-height: 1.8; color: inherit;');
            lastEl.replaceWith(p);
            rawTargetList.pop();
        }
    }
    const targetList = rawTargetList;
    const pal = deriveAccentPalette(_activeAccentColor);

    targetList.forEach((el, idx) => {
        const raw = (el.dataset.rawHeading || el.textContent || '').trim();
        const numStr = String(idx + 1).padStart(2, '0');
        let mainTitle = raw;
        let subTitle = '';
        if (raw.includes('|')) {
            const parts = raw.split('|');
            mainTitle = parts[0].trim();
            subTitle = parts.slice(1).join('|').trim();
        }

        const titleFs = mainTitle.length > 16 ? '14px' : mainTitle.length > 12 ? '15px' : '16.5px';
        if (sig === 'gallery-mono') {
            const numColor = pal ? pal.border : '#e4e4e7';
            const titleColor = pal ? pal.dark : '#111111';
            const lineColor = pal ? pal.border : '#e4e4e7';
            const numSpan = `<span style="display:block;font-size:32px;font-weight:700;line-height:1.02;color:${numColor};letter-spacing:-0.02em;font-family:-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif;margin-bottom:${subTitle ? '2px' : '6px'};">${numStr}</span>`;
            const subSpan = subTitle
                ? `<span style="display:block;font-size:10.5px;font-weight:500;letter-spacing:0.16em;color:${pal ? pal.main : '#a1a1aa'};text-transform:uppercase;line-height:1.4;margin-bottom:6px;">${esc(subTitle)}</span>`
                : '';
            const titleSpan = `<span style="display:block;font-size:${titleFs};font-weight:700;color:${titleColor};line-height:1.45;">${esc(mainTitle)}</span>`;
            el.innerHTML = numSpan + subSpan + titleSpan;
            el.setAttribute('style', `margin:34px 0 16px;padding:4px 0 12px;border-bottom:1px solid ${lineColor};text-align:left;background:transparent;background-image:none;box-shadow:none;border-left:none;border-radius:0;display:block;`);
        } else if (sig === 'medical-pro') {
            const cMain = pal ? pal.main : '#1d4ed8';
            const cDark = pal ? pal.dark : '#1e3a8a';
            const cBorder = pal ? pal.border : '#dbeafe';
            el.innerHTML = `<span style="display:inline-block;vertical-align:middle;min-width:22px;height:22px;line-height:22px;text-align:center;background:${cMain};color:#ffffff;font-size:11.5px;font-weight:700;border-radius:6px;margin-right:9px;font-family:Arial,sans-serif;">${numStr}</span><span style="vertical-align:middle;font-size:${titleFs};font-weight:700;color:${cDark};line-height:1.45;">${esc(mainTitle)}</span>`;
            el.setAttribute('style', `margin:30px 0 14px;padding:0 0 10px 0;border-bottom:1.5px solid ${cBorder};background:transparent;background-image:none;box-shadow:none;border-left:none;border-radius:0;text-align:left;display:block;`);
        } else if (sig === 'editorial') {
            const cMain = pal ? pal.main : '#0f766e';
            const eyebrow = subTitle ? `${esc(subTitle)}` : `PART ${numStr}`;
            el.innerHTML = `<span style="display:block;font-size:10.5px;font-weight:700;letter-spacing:0.18em;color:${cMain};text-transform:uppercase;margin-bottom:5px;font-family:Arial,sans-serif;">${eyebrow}</span><span style="display:block;font-size:${titleFs};font-weight:700;color:#18181b;line-height:1.45;margin-bottom:10px;">${esc(mainTitle)}</span><span style="display:block;width:28px;height:2.5px;background:${cMain};border-radius:2px;"></span>`;
            el.setAttribute('style', 'margin:34px 0 16px;padding:0;border:none;background:transparent;background-image:none;box-shadow:none;text-align:left;display:block;');
        } else if (sig === 'warm-care') {
            const cMain = pal ? pal.main : '#d97706';
            const cDark = pal ? pal.dark : '#9a3412';
            const cSoft = pal ? pal.soft : '#fffbf5';
            const cTint = pal ? pal.tint : '#fef3c7';
            const cBorder = pal ? pal.border : '#fde6c8';
            const warmFs = mainTitle.length > 16 ? '13.5px' : mainTitle.length > 12 ? '14.5px' : '16px';
            el.innerHTML = `<span style="display:inline-block;flex-shrink:0;margin-top:2px;padding:1.5px 7px;background:${cTint};color:${cMain};font-size:11.5px;font-weight:700;border-radius:99px;line-height:1.4;font-family:Arial,sans-serif;">${numStr}</span><span style="font-size:${warmFs};font-weight:700;color:${cDark};line-height:1.45;flex:1;min-width:0;">${esc(mainTitle)}</span>`;
            el.setAttribute('style', `margin:28px 0 16px;padding:10px 12px;background:${cSoft};background-image:none;box-shadow:none;border-radius:12px;border:1px solid ${cBorder};text-align:left;display:flex;align-items:flex-start;gap:8px;`);
        } else if (sig === 'bamboo-zen') {
            const cMain = pal ? pal.main : '#2d6a4f';
            const cDark = pal ? pal.dark : '#1b4332';
            const cBorder = pal ? pal.border : '#d8f3dc';
            el.innerHTML = `<span style="display:inline-block;vertical-align:middle;padding:1px 6px;border:1px solid ${cMain};color:${cMain};font-size:11.5px;font-weight:600;border-radius:3px;margin-right:10px;line-height:1.4;font-family:Arial,sans-serif;">${numStr}</span><span style="vertical-align:middle;font-size:${titleFs};font-weight:700;color:${cDark};line-height:1.45;">${esc(mainTitle)}</span>`;
            el.setAttribute('style', `margin:30px 0 14px;padding:0 0 10px 0;border-bottom:1px solid ${cBorder};background:transparent;background-image:none;box-shadow:none;border-left:none;border-radius:0;text-align:left;display:block;`);
        } else if (sig === 'gynecology') {
            const cMain = pal ? pal.main : '#be185d';
            const cDark = pal ? pal.dark : '#9d174d';
            const cTint = pal ? pal.tint : '#fce7f3';
            const cBorder = pal ? pal.border : '#fbcfe8';
            el.innerHTML = `<span style="display:inline-block;vertical-align:middle;padding:2px 9px;background:${cTint};color:${cMain};font-size:11.5px;font-weight:700;border-radius:99px;margin-right:9px;line-height:1.4;font-family:Arial,sans-serif;">${numStr}</span><span style="vertical-align:middle;font-size:${titleFs};font-weight:700;color:${cDark};line-height:1.45;">${esc(mainTitle)}</span>`;
            el.setAttribute('style', `margin:30px 0 14px;padding:0 0 10px 0;border-bottom:1px solid ${cBorder};background:transparent;background-image:none;box-shadow:none;border-left:none;border-radius:0;text-align:left;display:block;`);
        } else if (sig === 'tcm') {
            const cMain = pal ? pal.main : '#8c2420';
            const cDark = pal ? pal.dark : '#7c2d12';
            const cBorder = pal ? pal.border : '#e7dfd5';
            const cnNum = CN_CHAPTER_NUMS[idx] || numStr;
            el.innerHTML = `<span style="display:inline-block;vertical-align:middle;min-width:24px;height:24px;line-height:24px;text-align:center;padding:0 4px;background:${cMain};color:#faf6f0;font-size:12px;font-weight:700;border-radius:3px;margin-right:10px;">${cnNum}</span><span style="vertical-align:middle;font-size:${titleFs};font-weight:700;color:${cDark};line-height:1.45;">${esc(mainTitle)}</span>`;
            el.setAttribute('style', `margin:30px 0 14px;padding:0 0 10px 0;border-bottom:1px solid ${cBorder};background:transparent;background-image:none;box-shadow:none;border-left:none;border-radius:0;text-align:left;display:block;`);
        } else if (sig === 'dazhao-tech') {
            const cMain = pal ? pal.main : '#0891b2';
            const cTint = pal ? pal.tint : '#ecfeff';
            const cBorder = pal ? pal.border : '#cffafe';
            el.innerHTML = `<span style="display:inline-block;vertical-align:middle;min-width:22px;height:22px;line-height:22px;text-align:center;padding:0 6px;background:${cTint};color:${cMain};font-size:11.5px;font-weight:700;border-radius:5px;margin-right:9px;font-family:Arial,sans-serif;">${numStr}</span><span style="vertical-align:middle;font-size:${titleFs};font-weight:700;color:#0f172a;line-height:1.45;">${esc(mainTitle)}</span>`;
            el.setAttribute('style', `margin:30px 0 14px;padding:0 0 10px 0;border-bottom:1.5px solid ${cBorder};background:transparent;background-image:none;box-shadow:none;border-left:none;border-radius:0;text-align:left;display:block;`);
        } else if (sig === 'luxury-gold') {
            const cAccent = pal ? pal.main : '#c9a66b';
            const badge = subTitle ? esc(subTitle) : `CHAPTER ${numStr}`;
            el.innerHTML = `<span style="display:inline-block;padding:2px 12px;background:#18181b;color:${pal ? pal.tint : '#e6c67c'};font-size:10.5px;font-weight:700;letter-spacing:0.18em;border-radius:99px;margin-bottom:10px;font-family:Arial,sans-serif;">${badge}</span><span style="display:block;font-size:${titleFs};font-weight:700;color:#18181b;line-height:1.45;margin-bottom:10px;">${esc(mainTitle)}</span><span style="display:block;width:36px;height:2px;background:${cAccent};margin:0 auto;"></span>`;
            el.setAttribute('style', 'margin:36px 0 18px;padding:0;border:none;background:transparent;background-image:none;box-shadow:none;text-align:center;display:block;');
        } else if (sig === 'neo-brutal') {
            const cTint = pal ? pal.tint : '#fef08a';
            el.innerHTML = `<span style="display:inline-block;vertical-align:middle;padding:2px 8px;background:${cTint};color:#18181b;border:1.5px solid #18181b;border-radius:5px;font-size:12px;font-weight:800;margin-right:10px;font-family:Arial,sans-serif;">${numStr}</span><span style="vertical-align:middle;font-size:${titleFs};font-weight:800;color:#18181b;line-height:1.45;">${esc(mainTitle)}</span>`;
            el.setAttribute('style', 'margin:30px 0 16px;padding:10px 14px;background:#ffffff;border:1.5px solid #18181b;border-radius:8px;box-shadow:3px 3px 0 #18181b;text-align:left;display:block;');
        } else if (sig === 'aurora-glass') {
            const cBg = pal ? `linear-gradient(135deg,${pal.main},${pal.dark})` : 'linear-gradient(135deg,#6366f1,#a855f7)';
            const cDark = pal ? pal.dark : '#312e81';
            const cBorder = pal ? pal.border : '#e0e7ff';
            el.innerHTML = `<span style="display:inline-block;vertical-align:middle;padding:2px 10px;background:${cBg};color:#ffffff;font-size:11.5px;font-weight:700;border-radius:99px;margin-right:10px;font-family:Arial,sans-serif;">${numStr}</span><span style="vertical-align:middle;font-size:${titleFs};font-weight:700;color:${cDark};line-height:1.45;">${esc(mainTitle)}</span>`;
            el.setAttribute('style', `margin:32px 0 16px;padding:0 0 11px 0;border-bottom:1.5px solid ${cBorder};background:transparent;background-image:none;box-shadow:none;border-left:none;border-radius:0;text-align:left;display:block;`);
        }

        el.dataset.themeEnhanced = sig;
    });
    decorateEndingQuestion(container, esc);
    syncEditorialCardThemes(container);
}

function decorateEndingQuestion(container, esc) {
    if (!container) return;
    const children = Array.from(container.children);
    // 若文末存在底部落款模板（通常以 <hr> 分隔且位于末尾 6 个元素内），仅扫描 <hr> 之前的正文末尾
    let searchEnd = children.length - 1;
    for (let i = children.length - 1; i >= Math.max(0, children.length - 7); i--) {
        if (children[i] && children[i].tagName === 'HR') {
            searchEnd = i - 1;
            break;
        }
    }
    let lastContentEl = null;
    for (let i = searchEnd; i >= 0; i--) {
        const node = children[i];
        if (!node || node.tagName === 'HR' || node.classList?.contains('dazhao-footer') || node.getAttribute?.('data-ed-card') === 'orgcard') continue;
        if ((node.textContent || '').trim()) {
            lastContentEl = node;
            break;
        }
    }
    if (!lastContentEl || lastContentEl.tagName !== 'P') return;
    if (lastContentEl.dataset.edCard === 'interact' || lastContentEl.closest('[data-ed-card]')) return;

    const rawText = (lastContentEl.textContent || '').trim();
    const hasQuestionMark = /[？?]/.test(rawText);
    const endsWithQuestion = /[？?]["”’'）)\s]*$/.test(rawText);
    const hasInteractCue = /(?:评论区|留言|聊聊|说说|分享|讨论)/.test(rawText);
    if (rawText.length < 10 || rawText.length > 130 || !hasQuestionMark || (!endsWithQuestion && !hasInteractCue)) return;

    const safeEsc = typeof esc === 'function'
        ? esc
        : (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

    const box = document.createElement('section');
    box.setAttribute('data-ed-card', 'interact');
    box.setAttribute('style', 'margin:28px 0 10px;padding:15px 18px;border-radius:10px;border:1px solid #e4e4e7;background:#fafafa;text-align:left;display:block;');
    box.innerHTML = `<div data-ed-role="interact-badge" style="font-size:11px;font-weight:700;letter-spacing:0.1em;color:#0f766e;margin-bottom:6px;line-height:1.4;">评论区聊聊</div><p data-ed-role="interact-text" style="margin:0;font-size:14.5px;line-height:1.75;color:#27272a;font-weight:500;">${safeEsc(rawText)}</p>`;
    lastContentEl.replaceWith(box);
}

function syncEditorialCardThemes(container) {
    if (!container) return;
    const p = getActiveCardThemePalette();
    const isBrutal = p.sig === 'neo-brutal';

    container.querySelectorAll('[data-ed-card="compare"]').forEach((card) => {
        card.style.border = isBrutal ? '1.5px solid #18181b' : `1px solid ${p.border}`;
        card.style.boxShadow = isBrutal ? '3px 3px 0 #18181b' : 'none';
        const rightSec = card.querySelector('[data-ed-role="compare-right"]');
        const rightBadge = card.querySelector('[data-ed-role="compare-right-badge"]');
        const rightText = card.querySelector('[data-ed-role="compare-right-text"]');
        if (rightSec) rightSec.style.background = p.soft;
        if (rightBadge) {
            rightBadge.style.background = isBrutal ? p.tint : p.main;
            rightBadge.style.color = isBrutal ? '#18181b' : p.badgeText;
            rightBadge.style.border = isBrutal ? '1px solid #18181b' : 'none';
        }
        if (rightText) rightText.style.color = p.dark;
    });

    container.querySelectorAll('[data-ed-card="stat"]').forEach((card) => {
        card.style.background = p.soft;
        card.style.border = isBrutal ? '1.5px solid #18181b' : `1px solid ${p.border}`;
        card.style.boxShadow = isBrutal ? '3px 3px 0 #18181b' : 'none';
        const numEl = card.querySelector('[data-ed-role="stat-num"]');
        const titleEl = card.querySelector('[data-ed-role="stat-title"]');
        if (numEl) numEl.style.color = p.main;
        if (titleEl) titleEl.style.color = p.dark;
    });

    container.querySelectorAll('[data-ed-card="tip"]').forEach((card) => {
        card.style.background = p.soft;
        card.style.border = isBrutal ? '1.5px solid #18181b' : `1px solid ${p.border}`;
        card.style.borderLeft = `3.5px solid ${p.main}`;
        card.style.boxShadow = isBrutal ? '3px 3px 0 #18181b' : 'none';
        const badgeEl = card.querySelector('[data-ed-role="tip-badge"]');
        const textEl = card.querySelector('[data-ed-role="tip-text"]');
        if (badgeEl) {
            badgeEl.style.background = isBrutal ? p.tint : p.main;
            badgeEl.style.color = isBrutal ? '#18181b' : p.badgeText;
            badgeEl.style.border = isBrutal ? '1px solid #18181b' : 'none';
        }
        if (textEl) textEl.style.color = p.dark;
    });

    container.querySelectorAll('[data-ed-card="interact"]').forEach((card) => {
        card.style.background = p.soft;
        card.style.border = isBrutal ? '1.5px solid #18181b' : `1px solid ${p.border}`;
        card.style.boxShadow = isBrutal ? '3px 3px 0 #18181b' : 'none';
        const badgeEl = card.querySelector('[data-ed-role="interact-badge"]');
        const textEl = card.querySelector('[data-ed-role="interact-text"]');
        if (badgeEl) badgeEl.style.color = p.main;
        if (textEl) textEl.style.color = p.dark;
    });

    container.querySelectorAll('[data-ed-card="orgcard"]').forEach((card) => {
        card.style.background = p.soft;
        card.style.border = isBrutal ? '1.5px solid #18181b' : `1px solid ${p.border}`;
        card.style.boxShadow = isBrutal ? '3px 3px 0 #18181b' : 'none';
        const nameEl = card.querySelector('[data-ed-role="org-name"]');
        const dotEl = card.querySelector('[data-ed-role="org-dot"]');
        if (nameEl) {
            nameEl.style.color = p.dark;
            if (nameEl.style.borderBottom && nameEl.style.borderBottom !== 'none') {
                nameEl.style.borderBottomColor = p.border;
            }
        }
        if (dotEl) dotEl.style.background = p.main;
        card.querySelectorAll('[data-ed-role="org-label"]').forEach((lbl) => {
            lbl.style.color = p.dark;
        });
    });
}

// 预览区单张配图悬浮操作条（挂在 body 外层，完全不污染 #dazhao 正文 DOM 与公众号复制）
let _imgHoverBarInited = false;
function initImageHoverToolbar() {
    if (_imgHoverBarInited) return;
    _imgHoverBarInited = true;

    const bar = document.createElement('div');
    bar.id = 'dazhao-img-hover-bar';
    bar.style.cssText =
        'position:fixed;display:none;z-index:9999;gap:6px;padding:4px 8px;border-radius:999px;background:rgba(15,23,42,0.82);backdrop-filter:blur(8px);box-shadow:0 6px 18px rgba(0,0,0,0.2);align-items:center;';

    const regenBtn = document.createElement('button');
    regenBtn.type = 'button';
    regenBtn.textContent = '重画此图';
    regenBtn.style.cssText =
        'border:none;background:transparent;color:#fff;font-size:12px;font-weight:500;cursor:pointer;padding:2px 6px;border-radius:6px;';

    const sep = document.createElement('span');
    sep.textContent = '|';
    sep.style.cssText = 'color:rgba(255,255,255,0.28);font-size:11px;';

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.textContent = '移除';
    delBtn.style.cssText =
        'border:none;background:transparent;color:#fca5a5;font-size:12px;font-weight:500;cursor:pointer;padding:2px 6px;border-radius:6px;';

    bar.appendChild(regenBtn);
    bar.appendChild(sep);
    bar.appendChild(delBtn);
    document.body.appendChild(bar);

    let activeImg = null;
    let hideTimer = null;

    const positionBar = (img) => {
        const rect = img.getBoundingClientRect();
        if (rect.width < 60 || rect.height < 40) return;
        bar.style.display = 'flex';
        const barW = bar.offsetWidth || 150;
        bar.style.top = `${Math.max(8, rect.top + 8)}px`;
        bar.style.left = `${Math.max(8, rect.right - barW - 8)}px`;
    };

    const scheduleHide = () => {
        clearTimeout(hideTimer);
        hideTimer = setTimeout(() => {
            bar.style.display = 'none';
            activeImg = null;
        }, 220);
    };

    document.addEventListener('mouseover', (e) => {
        const img = e.target && e.target.closest ? e.target.closest('#dazhao img') : null;
        if (img && img.src && !img.src.startsWith('data:image/svg+xml')) {
            clearTimeout(hideTimer);
            activeImg = img;
            positionBar(img);
        }
    });

    document.addEventListener('mouseout', (e) => {
        const img = e.target && e.target.closest ? e.target.closest('#dazhao img') : null;
        if (img && !bar.contains(e.relatedTarget)) {
            scheduleHide();
        }
    });

    bar.addEventListener('mouseenter', () => clearTimeout(hideTimer));
    bar.addEventListener('mouseleave', () => scheduleHide());
    window.addEventListener('scroll', () => {
        if (activeImg && bar.style.display === 'flex') positionBar(activeImg);
    }, true);

    regenBtn.addEventListener('click', () => {
        if (!activeImg) return;
        const origSrc = activeImg.getAttribute('data-original-src') || activeImg.getAttribute('src') || '';
        const alt = activeImg.getAttribute('alt') || '';
        bar.style.display = 'none';
        window.parent.postMessage({ type: 'regenerateSingleImage', src: origSrc, alt }, '*');
    });

    delBtn.addEventListener('click', () => {
        if (!activeImg) return;
        const origSrc = activeImg.getAttribute('data-original-src') || activeImg.getAttribute('src') || '';
        const alt = activeImg.getAttribute('alt') || '';
        bar.style.display = 'none';
        window.parent.postMessage({ type: 'removeSingleImage', src: origSrc, alt }, '*');
    });
}

function setPreviewMode(mode) {
    // 根据模式切换类名 (不再切换 CSS 文件)
    const container = document.getElementById('dazhao');
    if (container) {
        if (mode && mode.includes('desktop')) {
            container.classList.add('desktop-mode');
        } else {
            container.classList.remove('desktop-mode');
        }
    }
}

function setCustomTheme(css, accentColor = '') {
    _activeThemeSignature = detectThemeSignature(css);
    _activeAccentColor = typeof accentColor === 'string' ? accentColor.trim() : '';
    document.getElementById('theme')?.remove();
    const style = document.createElement('style');
    style.setAttribute('id', 'theme');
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

    // 3. 一键换品牌色全套同色系联动覆盖
    const pal = deriveAccentPalette(_activeAccentColor);
    if (pal) {
        overrides += `\n/* Theme Accent Color Override (${pal.main}) */\n`;
        overrides += `:root, #dazhao { --dazhao-primary: ${pal.main} !important; --dazhao-secondary: ${pal.dark} !important; --dazhao-accent: ${pal.main} !important; --dazhao-bg-light: ${pal.border} !important; --main-6: ${pal.main} !important; --main-5: ${pal.main} !important; --main-4: ${pal.border} !important; --title-color: ${pal.dark} !important; }\n`;
        overrides += `#dazhao h1 { color: ${pal.dark} !important; border-color: ${pal.border} !important; }\n`;
        if (_activeThemeSignature === 'dazhao-tech') {
            overrides += `#dazhao h1::after { background: ${pal.main} !important; }\n`;
        }
        if (_activeThemeSignature === 'neo-brutal') {
            overrides += `#dazhao h1 { background: ${pal.tint} !important; color: #18181b !important; border-color: #18181b !important; }\n`;
            overrides += `#dazhao strong { background: ${pal.tint} !important; color: #18181b !important; }\n`;
        } else if (_activeThemeSignature === 'gallery-mono' || _activeThemeSignature === 'editorial') {
            overrides += `#dazhao strong { color: ${pal.dark} !important; border-bottom-color: ${pal.main} !important; background: transparent !important; background-image: none !important; }\n`;
        } else if (_activeThemeSignature === 'luxury-gold') {
            overrides += `#dazhao strong { color: ${pal.main} !important; }\n`;
            overrides += `#dazhao blockquote { border-color: ${pal.main} !important; border-left-color: ${pal.main} !important; }\n`;
            overrides += `#dazhao th { color: ${pal.tint} !important; }\n`;
        } else {
            overrides += `#dazhao strong { color: ${pal.main} !important; }\n`;
            overrides += `#dazhao blockquote { background: ${pal.soft} !important; border-left-color: ${pal.main} !important; color: ${pal.dark} !important; }\n`;
            overrides += `#dazhao blockquote p { color: ${pal.dark} !important; }\n`;
            overrides += `#dazhao th { background: ${pal.soft} !important; color: ${pal.dark} !important; border-color: ${pal.border} !important; }\n`;
        }
        overrides += `#dazhao h3, #dazhao h4 { color: ${pal.dark} !important; border-left-color: ${pal.main} !important; border-bottom-color: ${pal.border} !important; }\n`;
        overrides += `#dazhao h3::before, #dazhao h4::before { background-color: ${pal.main} !important; }\n`;
        overrides += `#dazhao ul li::before { background: ${pal.main} !important; color: ${pal.main} !important; }\n`;
        overrides += `#dazhao ol li::before { color: ${pal.main} !important; background: ${pal.tint} !important; }\n`;
        overrides += `#dazhao ul li::marker, #dazhao ol li::marker { color: ${pal.main} !important; }\n`;
        overrides += `#dazhao blockquote::before, #dazhao blockquote::after { color: ${pal.main} !important; }\n`;
        overrides += `#dazhao em { color: ${pal.main} !important; }\n`;
        overrides += `#dazhao hr { border-top-color: ${pal.border} !important; }\n`;
        overrides += `#dazhao a, #dazhao .footnote { color: ${pal.main} !important; border-bottom-color: ${pal.border} !important; }\n`;
        overrides += `#dazhao code { background: ${pal.soft} !important; color: ${pal.dark} !important; }\n`;
        overrides += `#dazhao pre code { background: transparent !important; }\n`;
    }

    style.textContent = customCss + overrides;
    document.head.appendChild(style);
    syncThemeSectionHeaders();
}

async function setHighlight(hlThemeId) {
    document.getElementById('hljs')?.remove();
    if (hlThemeId) {
        const style = document.createElement('style');
        style.setAttribute('id', 'hljs');
        const hlTheme = DazhaoStyles.hlThemes[hlThemeId];
        style.textContent = await hlTheme.getCss();
        document.head.appendChild(style);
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
        let img = document.createElement('img');
        const encodedSVG = encodeURIComponent(svg.outerHTML);
        const dataURL = `data:image/svg+xml,${encodedSVG}`;
        img.setAttribute('src', dataURL);
        parent.appendChild(img);
    });
    revertImages(clonedDazhao);
    return clonedDazhao.outerHTML;
}

async function getContentWithMathImg(inlineStyles = false) {
    const dazhao = document.getElementById('dazhao');
    const clonedDazhao = dazhao.cloneNode(true);
    const elements = clonedDazhao.querySelectorAll('mjx-container');
    elements.forEach((element) => {
        const math = element.getAttribute('math');
        const parent = element.parentElement;
        element.remove();
        let img = document.createElement('img');
        img.setAttribute('alt', math);
        img.setAttribute('data-eeimg', 'true');
        img.setAttribute('style', 'margin: 0 auto; width: auto; max-width: 100%;');
        parent.appendChild(img);
    });
    revertImages(clonedDazhao);

    // HIVE 2.0: 跨平台样式注入
    // 如果请求了内联样式（通常用于知乎/头条等支持富文本的平台），则调用核心渲染器注入 CSS
    if (inlineStyles) {
        const customCss = document.getElementById('theme')?.textContent || '';
        const highlightCss = document.getElementById('hljs')?.textContent || '';
        const isMacStyle = document.getElementById('macStyle') ? true : false;

        // 复用公众号的样式内联逻辑，但不进行微信特有的兼容性阉割
        return await DazhaoCore.getContentForGzhCustomCss(clonedDazhao, customCss, highlightCss, isMacStyle, false);
    }

    return clonedDazhao.outerHTML;
}

async function getContentForGzh() {
    const dazhao = document.getElementById('dazhao');
    const clonedDazhao = dazhao.cloneNode(true);
    revertImages(clonedDazhao);

    const customCss = document.getElementById('theme')?.textContent || '';
    const highlightCss = document.getElementById('hljs')?.textContent || '';
    const isMacStyle = document.getElementById('macStyle') ? true : false;

    // 先应用 CSS 获取带样式的 HTML
    let htmlResult = await DazhaoCore.getContentForGzhCustomCss(clonedDazhao, customCss, highlightCss, isMacStyle, false);

    // 在最终 HTML 上进行微信兼容性清理
    const parser = new DOMParser();
    const doc = parser.parseFromString(htmlResult, 'text/html');
    const root = doc.body.firstElementChild || doc.body;

    // 🔥 核心增强：微信高级排版兼容性转换
    applyWeChatCompatibility(root);

    // 清理列表格式
    cleanListItems(root);

    // 压缩 HTML 以符合微信要求
    return minifyHtmlForWeChat(root.outerHTML);
}

/**
 * 微信高级排版兼容性转换器
 * 将微信不支持的标签和 CSS 伪元素转换为实体标签和内联样式
 */
function applyWeChatCompatibility(root) {
    const doc = root.ownerDocument;

    // 1. 处理折叠块 (details -> section)
    root.querySelectorAll('details').forEach((details) => {
        const summary = details.querySelector('summary');
        const summaryText = summary ? summary.textContent.trim() : '点击查看详情';

        const wrapper = doc.createElement('section');
        wrapper.setAttribute('style', 'border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px; margin: 16px 0; background: #fafafa;');

        // 标题部分
        const titleSec = doc.createElement('section');
        titleSec.setAttribute('style', 'font-weight: bold; color: #0e7490; margin-bottom: 10px; display: flex; align-items: center;');
        titleSec.innerHTML = `<span style="color: #0891b2; margin-right: 8px;">▼</span> ${summaryText}`;
        wrapper.appendChild(titleSec);

        // 内容部分
        const contentSec = doc.createElement('section');
        contentSec.setAttribute('style', 'color: #334155; font-size: 15px; line-height: 1.6;');

        // 将 details 中除去 summary 之外的所有内容移入 contentSec
        Array.from(details.childNodes).forEach(node => {
            if (node !== summary) {
                contentSec.appendChild(node.cloneNode(true));
            }
        });
        wrapper.appendChild(contentSec);

        details.replaceWith(wrapper);
    });

    // 2. 保持无序/有序列表与编辑器预览一致（不再强行改写为 ◆ 或 01 方块，实现所见即所得）

    // 4. 处理任务列表 (Checkbox -> Emoji)
    root.querySelectorAll('input[type="checkbox"]').forEach((cb) => {
        const symbol = doc.createElement('span');
        symbol.setAttribute('style', 'margin-right: 8px; font-size: 16px; vertical-align: middle;');
        symbol.textContent = cb.checked ? '☑️' : '◻️';
        cb.replaceWith(symbol);
    });
}

/**
 * 压缩 HTML 以符合微信公众号要求
 * 微信富文本编辑器会将换行和多余空格显示出来，所以需要压缩
 * @param {string} html - 要压缩的 HTML 字符串
 * @returns {string} 压缩后的 HTML
 */
function minifyHtmlForWeChat(html) {
    return html
        .replace(/\r?\n/g, '') // 移除所有换行符
        .replace(/>\s+</g, '><') // 移除标签之间的空白
        .replace(/\s{2,}/g, ' ') // 将多个连续空格压缩为单个
        .trim(); // 移除首尾空白
}

// 提取通用的列表清理逻辑 - 针对微信兼容性优化
function cleanListItems(rootElement) {
    if (!rootElement) return;
    const doc = rootElement.ownerDocument || document;

    // 处理 li 元素
    rootElement.querySelectorAll('li').forEach((li) => {
        // 如果 applyWeChatCompatibility 已经处理过且标记了 data-modified，则跳过
        if (li.getAttribute('data-modified') === 'true') {
            li.removeAttribute('data-modified');
            return;
        }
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
    rootElement.querySelectorAll('ul, ol').forEach((list) => {
        if (list.children.length === 0) {
            list.remove();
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
                // 1. 分割类名并使用 find() 查找以 'language-' 开头的类
                const languageClass = classAttribute.split(' ').find((cls) => cls.startsWith('language-'));

                // 2. 关键：检查 find() 的返回值是否有效（即不是 undefined）
                if (languageClass) {
                    // 3. 只有在找到匹配项时，才执行 replace() 来提取语言名
                    const language = languageClass.replace('language-', '');

                    if (language) {
                        p.setAttribute('data-code-block-lang', language);
                    }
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

function tableToAsciiArt(table) {
    const rows = Array.from(table.querySelectorAll('tr')).map((tr) =>
        Array.from(tr.querySelectorAll('th, td')).map((td) => td.innerText.trim())
    );

    if (rows.length === 0) return '';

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
                    const style = document.createElement('style');
                    style.id = 'macStyle';
                    style.textContent = macStyleCss;
                    document.head.appendChild(style);
                } else {
                    document.getElementById('macStyle')?.remove();
                }
            }
            paragraphSettings = event.data.paragraphSettings;
            if (event.data.themeValue) {
                setCustomTheme(`${event.data.themeValue}`, event.data.accentColor || '');
            }
        } else if (event.data.type === 'onContentChange') {
            setContent(event.data.content);
        } else if (event.data.type === 'onPreviewModeChange') {
            setPreviewMode(event.data.previewMode);
        } else if (event.data.type === 'onFootnoteChange') {
            DazhaoCore.addFootnotes(false, document.getElementById('dazhao'));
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
    // 🔥 智能点击转发：既防止 iframe 重定向（套娃），又恢复跳转功能
    const link = event.target.closest('a');
    if (link) {
        event.preventDefault();
        event.stopPropagation();

        const href = link.getAttribute('href');
        if (href) {
            if (href.startsWith('#')) {
                // 1. 内部锚点跳转（如脚注跳转）
                const targetId = href.substring(1);
                const targetEl = document.getElementById(targetId);
                if (targetEl) {
                    targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
            } else if (href.startsWith('http')) {
                // 2. 外部链接转发至主体，由系统浏览器打开
                window.parent.postMessage({ type: 'OPEN_LINK', url: href }, '*');
            }
        }
    }
    // 发送点击事件的消息到父页面（用于关闭主菜单等交互）
    window.parent.postMessage({ clicked: true }, '*');
}, true); // 使用捕获模式确保优先拦截

window.addEventListener('load', (event) => {
    const message = {
        type: 'onRightReady'
    };
    window.parent.postMessage(message, '*');
});
