var DazhaoStyles = (function (e) {
    'use strict';
    const i = `#dazhao pre::before {
    display: block;
    content: "";
    background: url('data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" version="1.1" width="45" height="12" viewBox="0 0 450 130"><ellipse cx="65" cy="65" rx="50" ry="52" stroke="rgb(220,60,54)" stroke-width="2" fill="rgb(237,108,96)"/><ellipse cx="225" cy="65" rx="50" ry="52"  stroke="rgb(218,151,33)" stroke-width="2" fill="rgb(247,193,81)"/><ellipse cx="385" cy="65" rx="50" ry="52" stroke="rgb(27,161,37)" stroke-width="2" fill="rgb(100,200,86)"/></svg>');
    background-repeat: no-repeat;
    width: 100%;
    height: 16px;
}`,
        s = [
            {
                id: 'gallery-mono',
                name: 'GalleryMono',
                description: '极简画廊：瑞士期刊黑白灰美学、深黑下划线重点与超大浅灰章节编号',
                appName: '极简画廊',
                author: 'Editorial'
            },
            {
                id: 'default',
                name: 'Default',
                description: '经典极简长文排版',
                appName: '经典极简',
                author: ''
            },
            {
                id: 'medical-pro',
                name: 'MedicalPro',
                description: '三甲医典：清爽医疗深蓝与要点提示卡，适配综合医院与专业科普',
                appName: '三甲医典',
                author: 'Editorial'
            },
            {
                id: 'editorial',
                name: 'Editorial',
                description: '杂志编辑部：深炭黑与墨青细线点缀，适配深度专栏与品牌文章',
                appName: '杂志编辑部',
                author: 'Editorial'
            },
            {
                id: 'warm-care',
                name: 'WarmCare',
                description: '暖阳关怀：柔和奶油杏与圆润标题，适配产科、儿科与心理健康',
                appName: '暖阳关怀',
                author: 'Editorial'
            },
            {
                id: 'bamboo-zen',
                name: 'BambooZen',
                description: '青竹雅韵：黛青竹绿与舒朗留白，适配康养、茶道与健康管理',
                appName: '青竹雅韵',
                author: 'Editorial'
            },
            {
                id: 'dazhao-tech',
                name: 'CleanCyan',
                description: '商务清蓝：现代通透青蓝风格',
                appName: '商务清蓝',
                author: 'Editorial'
            },
            {
                id: 'gynecology',
                name: 'Gynecology',
                description: '馨海妇科：柔和玫瑰胭脂粉与樱花暖粉排版',
                appName: '馨海妇科',
                author: 'Editorial'
            },
            {
                id: 'tcm',
                name: 'TCM',
                description: '岐黄中医：朱砂印章与宣纸新中式排版',
                appName: '岐黄中医',
                author: 'Editorial'
            },
            {
                id: 'luxury-gold',
                name: 'LuxuryGold',
                description: '黑金高定：深炭黑香槟金卡片与 CHAPTER 眉标，高端品牌画报风',
                appName: '黑金高定',
                author: 'Editorial'
            },
            {
                id: 'neo-brutal',
                name: 'NeoBrutal',
                description: '硬核贴纸：新粗野主义黑框硬阴影与明黄徽章，年轻酷炫风',
                appName: '硬核贴纸',
                author: 'Editorial'
            },
            {
                id: 'aurora-glass',
                name: 'AuroraGlass',
                description: '弥散极光：蓝紫极光渐变胶囊与轻盈玻璃质感，前沿科技风',
                appName: '弥散极光',
                author: 'Editorial'
            }
        ],
        r = Object.assign({
            './themes/default.css': () =>
                Promise.resolve()
                    .then(() => b)
                    .then((n) => n.default),
            './themes/juejin_default.css': () =>
                Promise.resolve()
                    .then(() => w)
                    .then((n) => n.default),
            './themes/lapis.css': () =>
                Promise.resolve()
                    .then(() => f)
                    .then((n) => n.default),
            './themes/maize.css': () =>
                Promise.resolve()
                    .then(() => y)
                    .then((n) => n.default),
            './themes/medium_default.css': () =>
                Promise.resolve()
                    .then(() => u)
                    .then((n) => n.default),
            './themes/orangeheart.css': () =>
                Promise.resolve()
                    .then(() => x)
                    .then((n) => n.default),
            './themes/phycat.css': () =>
                Promise.resolve()
                    .then(() => j)
                    .then((n) => n.default),
            './themes/pie.css': () =>
                Promise.resolve()
                    .then(() => k)
                    .then((n) => n.default),
            './themes/purple.css': () =>
                Promise.resolve()
                    .then(() => v)
                    .then((n) => n.default),
            './themes/rainbow.css': () =>
                Promise.resolve()
                    .then(() => z)
                    .then((n) => n.default),
            './themes/toutiao_default.css': () =>
                Promise.resolve()
                    .then(() => _)
                    .then((n) => n.default),
            './themes/zhihu_default.css': () =>
                Promise.resolve()
                    .then(() => M)
                    .then((n) => n.default),
            './themes/xhs_default.css': () =>
                Promise.resolve()
                    .then(() => xhsStyle)
                    .then((n) => n.default),
            './themes/xiaolvshu_default.css': () =>
                Promise.resolve()
                    .then(() => xhsStyle)
                    .then((n) => n.default),
            './themes/douyin_default.css': () =>
                Promise.resolve()
                    .then(() => xhsStyle)
                    .then((n) => n.default),
            './themes/dazhao-tech.css': () =>
                Promise.resolve()
                    .then(() => dazhaoTechStyle)
                    .then((n) => n.default),
            './themes/tcm.css': () =>
                Promise.resolve()
                    .then(() => tcmStyle)
                    .then((n) => n.default),
            './themes/gynecology.css': () =>
                Promise.resolve()
                    .then(() => gynecologyStyle)
                    .then((n) => n.default),
            './themes/medical-pro.css': () =>
                Promise.resolve()
                    .then(() => medicalProStyle)
                    .then((n) => n.default),
            './themes/editorial.css': () =>
                Promise.resolve()
                    .then(() => editorialStyle)
                    .then((n) => n.default),
            './themes/warm-care.css': () =>
                Promise.resolve()
                    .then(() => warmCareStyle)
                    .then((n) => n.default),
            './themes/bamboo-zen.css': () =>
                Promise.resolve()
                    .then(() => bambooZenStyle)
                    .then((n) => n.default),
            './themes/gallery-mono.css': () =>
                Promise.resolve()
                    .then(() => galleryMonoStyle)
                    .then((n) => n.default),
            './themes/luxury-gold.css': () =>
                Promise.resolve()
                    .then(() => luxuryGoldStyle)
                    .then((n) => n.default),
            './themes/neo-brutal.css': () =>
                Promise.resolve()
                    .then(() => neoBrutalStyle)
                    .then((n) => n.default),
            './themes/aurora-glass.css': () =>
                Promise.resolve()
                    .then(() => auroraGlassStyle)
                    .then((n) => n.default)
        });
    function d(n) {
        const l = `./themes/${n.id}.css`,
            o = r[l];
        return o ? { ...n, getCss: o } : (console.warn(`[Themes] CSS file not found for theme: ${n.id}`), null);
    }
    const t = Object.fromEntries(
        s
            .map((n) => d(n))
            .filter((n) => n !== null)
            .map((n) => [n.id, n])
    );
    function h() {
        return Object.values(t);
    }
    const c = Object.fromEntries(
        ['juejin_default', 'medium_default', 'toutiao_default', 'zhihu_default', 'xhs_default', 'xiaolvshu_default', 'douyin_default'].map((n) => [
            n,
            { id: n, name: '', description: '', appName: '', author: '', getCss: r[`./themes/${n}.css`] }
        ])
    ),
        p = [
            { id: 'atom-one-dark' },
            { id: 'atom-one-light' },
            { id: 'dracula' },
            { id: 'github-dark' },
            { id: 'github' },
            { id: 'monokai' },
            { id: 'solarized-dark' },
            { id: 'solarized-light' },
            { id: 'xcode' }
        ],
        m = Object.assign({
            './highlight/styles/atom-one-dark.min.css': () =>
                Promise.resolve()
                    .then(() => T)
                    .then((n) => n.default),
            './highlight/styles/atom-one-light.min.css': () =>
                Promise.resolve()
                    .then(() => O)
                    .then((n) => n.default),
            './highlight/styles/dracula.min.css': () =>
                Promise.resolve()
                    .then(() => S)
                    .then((n) => n.default),
            './highlight/styles/github-dark.min.css': () =>
                Promise.resolve()
                    .then(() => I)
                    .then((n) => n.default),
            './highlight/styles/github.min.css': () =>
                Promise.resolve()
                    .then(() => P)
                    .then((n) => n.default),
            './highlight/styles/monokai.min.css': () =>
                Promise.resolve()
                    .then(() => D)
                    .then((n) => n.default),
            './highlight/styles/solarized-dark.min.css': () =>
                Promise.resolve()
                    .then(() => N)
                    .then((n) => n.default),
            './highlight/styles/solarized-light.min.css': () =>
                Promise.resolve()
                    .then(() => A)
                    .then((n) => n.default),
            './highlight/styles/xcode.min.css': () =>
                Promise.resolve()
                    .then(() => L)
                    .then((n) => n.default)
        }),
        a = {};
    for (const n of p) {
        const l = `./highlight/styles/${n.id}.min.css`,
            o = m[l];
        o ? (a[n.id] = { ...n, getCss: o }) : console.warn(`[Highlight Themes] CSS file not found for theme: ${n.id}`);
    }
    function g() {
        return Object.values(a);
    }
    (function (n) {
        ((n.macStyleCss = i), (n.themes = t), (n.hlThemes = a));
    })(typeof window < 'u' ? window : void 0);
    const luxuryGoldStyle = Object.freeze(
        Object.defineProperty(
            {
                __proto__: null,
                default: `/* 黑金高定 · 深炭黑与香槟金画报风 */
#dazhao {
    font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Noto Sans SC", "Microsoft YaHei", sans-serif;
    font-size: 15px;
    line-height: 1.92;
    letter-spacing: 0.05em;
    color: #2c2a29;
    background-color: #ffffff;
}
#dazhao h1 {
    font-size: 21px;
    font-weight: 700;
    color: #18181b;
    text-align: center;
    line-height: 1.5;
    margin: 24px 0 22px;
    padding: 18px 12px;
    border-top: 1.5px solid #c9a66b;
    border-bottom: 1.5px solid #c9a66b;
}
#dazhao h2 {
    font-size: 18px;
    font-weight: 700;
    color: #18181b;
    text-align: center;
    margin: 34px 0 18px;
}
#dazhao h3 {
    font-size: 15.5px;
    font-weight: 700;
    color: #926c15;
    margin: 22px 0 10px;
}
#dazhao h4 {
    font-size: 14.5px;
    font-weight: 600;
    color: #52525b;
    margin: 16px 0 8px;
}
#dazhao p {
    margin: 0 0 16px;
    text-align: justify;
    color: #3a3735;
}
#dazhao strong {
    color: #8c6514;
    font-weight: 700;
}
#dazhao em {
    color: #926c15;
    font-style: italic;
}
/* 标志性设计：深炭黑香槟金高定引用卡 */
#dazhao blockquote {
    margin: 22px 0;
    padding: 18px 20px;
    background: #18181b;
    border: 1px solid #c9a66b;
    border-left: 4px solid #d4af37;
    border-radius: 10px;
    color: #f5f0e6;
    font-size: 14px;
    line-height: 1.85;
}
#dazhao blockquote p {
    margin: 0;
    color: #f5f0e6;
}
#dazhao blockquote strong {
    color: #e6c67c;
}
#dazhao ul, #dazhao ol {
    padding-left: 22px;
    margin: 12px 0 16px;
    color: #3a3735;
}
#dazhao li {
    margin-bottom: 8px;
    line-height: 1.85;
}
#dazhao img {
    display: block;
    max-width: 100%;
    height: auto;
    margin: 20px auto;
    border-radius: 10px;
    border: 1px solid #ece3d2;
}
#dazhao hr {
    border: none;
    border-top: 1px solid #e5d8bf;
    margin: 28px auto;
    width: 50%;
}
#dazhao table {
    width: 100%;
    border-collapse: collapse;
    margin: 18px 0;
    font-size: 13.5px;
}
#dazhao th {
    background: #18181b;
    color: #e6c67c;
    font-weight: 600;
    padding: 10px 12px;
    border: 1px solid #27272a;
    text-align: left;
}
#dazhao td {
    padding: 9px 12px;
    border: 1px solid #ebe4d6;
    color: #3a3735;
}
#dazhao a {
    color: #926c15;
    text-decoration: none;
    border-bottom: 1px solid #d4af37;
}
#dazhao code {
    background: #f8f4ec;
    color: #8c6514;
    padding: 2px 6px;
    border-radius: 4px;
    font-size: 13.5px;
}
#dazhao pre {
    background: #18181b;
    border: 1px solid #3f3f46;
    border-radius: 10px;
    padding: 14px 16px;
    overflow-x: auto;
    margin: 18px 0;
}
#dazhao pre code {
    background: transparent;
    padding: 0;
    color: #f5f0e6;
}
#dazhao .footnote {
    color: #926c15;
}
#dazhao #footnotes p {
    display: flex;
    margin: 4px 0;
    font-size: 12.5px;
    color: #71717a;
}
#dazhao .footnote-num {
    width: 10%;
}
#dazhao .footnote-txt {
    width: 90%;
    word-break: break-all;
}`
            },
            Symbol.toStringTag,
            { value: 'Module' }
        )
    );

    const neoBrutalStyle = Object.freeze(
        Object.defineProperty(
            {
                __proto__: null,
                default: `/* 硬核贴纸 · 新粗野主义黑框硬阴影风 */
#dazhao {
    font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Noto Sans SC", "Microsoft YaHei", sans-serif;
    font-size: 15px;
    line-height: 1.85;
    letter-spacing: 0.03em;
    color: #18181b;
    background-color: #ffffff;
}
#dazhao h1 {
    font-size: 20px;
    font-weight: 800;
    color: #18181b;
    text-align: left;
    line-height: 1.45;
    margin: 20px 0 22px;
    padding: 14px 16px;
    background: #fef08a;
    border: 2px solid #18181b;
    border-radius: 10px;
    box-shadow: 4px 4px 0 #18181b;
}
#dazhao h2 {
    font-size: 17px;
    font-weight: 800;
    color: #18181b;
    margin: 30px 0 16px;
}
#dazhao h3 {
    font-size: 15.5px;
    font-weight: 700;
    color: #18181b;
    margin: 20px 0 10px;
}
#dazhao h4 {
    font-size: 14.5px;
    font-weight: 700;
    color: #3f3f46;
    margin: 16px 0 8px;
}
#dazhao p {
    margin: 0 0 15px;
    text-align: justify;
    color: #27272a;
}
#dazhao strong {
    color: #18181b;
    font-weight: 800;
    background: #fef08a;
    padding: 1px 4px;
    border-radius: 3px;
}
#dazhao em {
    color: #18181b;
    font-style: italic;
}
#dazhao blockquote {
    margin: 20px 0;
    padding: 14px 16px;
    background: #f4f4f5;
    border: 1.5px solid #18181b;
    border-radius: 8px;
    box-shadow: 3px 3px 0 #18181b;
    color: #18181b;
    font-size: 14px;
    line-height: 1.78;
}
#dazhao blockquote p {
    margin: 0;
    color: #18181b;
}
#dazhao ul, #dazhao ol {
    padding-left: 22px;
    margin: 12px 0 16px;
    color: #27272a;
}
#dazhao li {
    margin-bottom: 8px;
}
#dazhao img {
    display: block;
    max-width: 100%;
    height: auto;
    margin: 20px auto;
    border-radius: 10px;
    border: 1.5px solid #18181b;
    box-shadow: 4px 4px 0 #18181b;
}
#dazhao hr {
    border: none;
    border-top: 2px dashed #18181b;
    margin: 26px 0;
}
#dazhao table {
    width: 100%;
    border-collapse: collapse;
    margin: 18px 0;
    font-size: 13.5px;
    border: 1.5px solid #18181b;
}
#dazhao th {
    background: #fef08a;
    color: #18181b;
    font-weight: 800;
    padding: 9px 10px;
    border: 1.5px solid #18181b;
    text-align: left;
}
#dazhao td {
    padding: 8px 10px;
    border: 1px solid #18181b;
    color: #27272a;
}
#dazhao a {
    color: #18181b;
    font-weight: 700;
    text-decoration: none;
    border-bottom: 2px solid #eab308;
}
#dazhao code {
    background: #e0f2fe;
    color: #18181b;
    border: 1px solid #18181b;
    padding: 1px 5px;
    border-radius: 4px;
    font-size: 13px;
}
#dazhao pre {
    background: #18181b;
    color: #f4f4f5;
    border-radius: 8px;
    padding: 14px;
    overflow-x: auto;
    margin: 16px 0;
}
#dazhao pre code {
    background: transparent;
    border: none;
    padding: 0;
    color: #f4f4f5;
}
#dazhao .footnote {
    color: #18181b;
    font-weight: 700;
}
#dazhao #footnotes p {
    display: flex;
    margin: 4px 0;
    font-size: 12.5px;
    color: #52525b;
}
#dazhao .footnote-num {
    width: 10%;
}
#dazhao .footnote-txt {
    width: 90%;
    word-break: break-all;
}`
            },
            Symbol.toStringTag,
            { value: 'Module' }
        )
    );

    const auroraGlassStyle = Object.freeze(
        Object.defineProperty(
            {
                __proto__: null,
                default: `/* 弥散极光 · 蓝紫极光渐变科技风 */
#dazhao {
    font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Noto Sans SC", "Microsoft YaHei", sans-serif;
    font-size: 15px;
    line-height: 1.88;
    letter-spacing: 0.04em;
    color: #334155;
    background-color: #ffffff;
}
#dazhao h1 {
    font-size: 21px;
    font-weight: 700;
    color: #312e81;
    text-align: center;
    line-height: 1.48;
    margin: 22px 0 20px;
    padding-bottom: 14px;
    border-bottom: 2px solid #e0e7ff;
}
#dazhao h2 {
    font-size: 17px;
    font-weight: 700;
    color: #312e81;
    margin: 32px 0 16px;
}
#dazhao h3 {
    font-size: 15.5px;
    font-weight: 700;
    color: #4f46e5;
    margin: 20px 0 10px;
}
#dazhao h4 {
    font-size: 14.5px;
    font-weight: 600;
    color: #6366f1;
    margin: 16px 0 8px;
}
#dazhao p {
    margin: 0 0 15px;
    text-align: justify;
    color: #334155;
}
#dazhao strong {
    color: #4f46e5;
    font-weight: 700;
}
#dazhao em {
    color: #7c3aed;
    font-style: italic;
}
#dazhao blockquote {
    margin: 18px 0;
    padding: 15px 18px;
    background: linear-gradient(135deg, #eef2ff 0%, #faf5ff 100%);
    border-left: 3.5px solid #6366f1;
    border-radius: 10px;
    color: #4338ca;
    font-size: 14px;
    line-height: 1.8;
}
#dazhao blockquote p {
    margin: 0;
    color: #4338ca;
}
#dazhao ul, #dazhao ol {
    padding-left: 22px;
    margin: 12px 0 16px;
    color: #334155;
}
#dazhao li {
    margin-bottom: 8px;
    line-height: 1.8;
}
#dazhao img {
    display: block;
    max-width: 100%;
    height: auto;
    margin: 20px auto;
    border-radius: 12px;
    box-shadow: 0 8px 24px rgba(99, 102, 241, 0.12);
}
#dazhao hr {
    border: none;
    height: 2px;
    background: linear-gradient(to right, transparent, #a5b4fc, #d8b4fe, transparent);
    margin: 28px 0;
}
#dazhao table {
    width: 100%;
    border-collapse: collapse;
    margin: 18px 0;
    font-size: 13.5px;
}
#dazhao th {
    background: #eef2ff;
    color: #312e81;
    font-weight: 700;
    padding: 9px 10px;
    border: 1px solid #c7d2fe;
    text-align: left;
}
#dazhao td {
    padding: 8px 10px;
    border: 1px solid #e0e7ff;
    color: #334155;
}
#dazhao a {
    color: #4f46e5;
    text-decoration: none;
    border-bottom: 1px solid #a5b4fc;
}
#dazhao code {
    background: #eef2ff;
    color: #4f46e5;
    padding: 2px 6px;
    border-radius: 5px;
    font-size: 13.5px;
}
#dazhao pre {
    background: #1e1b4b;
    color: #e0e7ff;
    border-radius: 10px;
    padding: 14px 16px;
    overflow-x: auto;
    margin: 18px 0;
}
#dazhao pre code {
    background: transparent;
    padding: 0;
    color: #e0e7ff;
}
#dazhao .footnote {
    color: #6366f1;
}
#dazhao #footnotes p {
    display: flex;
    margin: 4px 0;
    font-size: 12.5px;
    color: #64748b;
}
#dazhao .footnote-num {
    width: 10%;
}
#dazhao .footnote-txt {
    width: 90%;
    word-break: break-all;
}`
            },
            Symbol.toStringTag,
            { value: 'Module' }
        )
    );

    const galleryMonoStyle = Object.freeze(
        Object.defineProperty(
            {
                __proto__: null,
                default: `/* 极简画廊 · 瑞士期刊黑白灰质感主题 */
#dazhao {
    font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Noto Sans SC", "Microsoft YaHei", sans-serif;
    font-size: 15px;
    line-height: 1.92;
    letter-spacing: 0.04em;
    color: #3f3f46;
    background-color: #ffffff;
    counter-reset: section-num;
}
#dazhao h1 {
    font-size: 22px;
    font-weight: 700;
    color: #111111;
    text-align: left;
    line-height: 1.45;
    margin: 20px 0 22px;
    padding: 18px 0 16px;
    border-top: 1px solid #e4e4e7;
    border-bottom: 1px solid #f0f0f2;
    letter-spacing: -0.01em;
}
#dazhao h2 {
    font-size: 18px;
    font-weight: 700;
    color: #111111;
    text-align: left;
    line-height: 1.45;
    margin: 36px 0 16px;
    padding: 4px 0 12px;
    border-bottom: 1px solid #e4e4e7;
}
#dazhao h3 {
    font-size: 15.5px;
    font-weight: 700;
    color: #18181b;
    margin: 22px 0 10px;
}
#dazhao h4 {
    font-size: 14.5px;
    font-weight: 600;
    color: #52525b;
    margin: 16px 0 8px;
}
#dazhao p {
    margin: 0 0 18px;
    text-align: justify;
    color: #3f3f46;
}
/* 标志性设计：深黑粗体 + 利落黑底细下划线 */
#dazhao strong {
    color: #111111;
    font-weight: 700;
    border-bottom: 1.5px solid #18181b;
    padding-bottom: 2px;
}
#dazhao em {
    color: #52525b;
    font-style: italic;
}
#dazhao blockquote {
    margin: 22px 0;
    padding: 14px 18px;
    background: #fafafa;
    border-left: 2px solid #18181b;
    color: #52525b;
    font-size: 14px;
    line-height: 1.85;
}
#dazhao blockquote p {
    margin: 0;
    color: #52525b;
}
#dazhao ul, #dazhao ol {
    padding-left: 20px;
    margin: 12px 0 18px;
    color: #3f3f46;
}
#dazhao li {
    margin-bottom: 8px;
    line-height: 1.85;
}
#dazhao img {
    display: block;
    max-width: 100%;
    height: auto;
    margin: 22px auto;
    border-radius: 12px;
    box-shadow: 0 6px 20px rgba(0, 0, 0, 0.06);
}
#dazhao hr {
    border: none;
    border-top: 1px solid #e4e4e7;
    margin: 30px 0;
}
#dazhao table {
    width: 100%;
    border-collapse: collapse;
    margin: 20px 0;
    font-size: 13.5px;
}
#dazhao th {
    background: #fafafa;
    color: #111111;
    font-weight: 700;
    padding: 10px 12px;
    border-top: 1.5px solid #18181b;
    border-bottom: 1px solid #d4d4d8;
    text-align: left;
}
#dazhao td {
    padding: 9px 12px;
    border-bottom: 1px solid #ececee;
    color: #3f3f46;
}
#dazhao a {
    color: #111111;
    text-decoration: none;
    border-bottom: 1px solid #a1a1aa;
}
#dazhao code {
    background: #f4f4f5;
    color: #18181b;
    padding: 2px 6px;
    border-radius: 4px;
    font-size: 13.5px;
}
#dazhao pre {
    background: #fafafa;
    border: 1px solid #e4e4e7;
    border-radius: 10px;
    padding: 14px 16px;
    overflow-x: auto;
    margin: 18px 0;
}
#dazhao pre code {
    background: transparent;
    padding: 0;
    color: #27272a;
}
#dazhao .footnote {
    color: #52525b;
}
#dazhao #footnotes p {
    display: flex;
    margin: 4px 0;
    font-size: 12.5px;
    color: #71717a;
}
#dazhao .footnote-num {
    width: 10%;
}
#dazhao .footnote-txt {
    width: 90%;
    word-break: break-all;
}`
            },
            Symbol.toStringTag,
            { value: 'Module' }
        )
    );

    const medicalProStyle = Object.freeze(
        Object.defineProperty(
            {
                __proto__: null,
                default: `/* 三甲医典 · 权威医疗科普风 */
#dazhao {
    font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
    font-size: 15px;
    line-height: 1.85;
    letter-spacing: 0.04em;
    color: #27272a;
    background-color: #ffffff;
}
#dazhao h1 {
    font-size: 20px;
    font-weight: 700;
    color: #1e3a8a;
    text-align: center;
    line-height: 1.45;
    margin: 22px 0 18px;
    padding-bottom: 12px;
    border-bottom: 2px solid #dbeafe;
}
#dazhao h2 {
    font-size: 17px;
    font-weight: 700;
    color: #1d4ed8;
    margin: 28px 0 14px;
    padding: 6px 12px;
    background: #eff6ff;
    border-left: 4px solid #1d4ed8;
    border-radius: 0 6px 6px 0;
    line-height: 1.45;
}
#dazhao h3 {
    font-size: 15.5px;
    font-weight: 700;
    color: #1e40af;
    margin: 20px 0 10px;
}
#dazhao p {
    margin: 0 0 14px;
    text-align: justify;
    color: #334155;
}
#dazhao strong {
    color: #1d4ed8;
    font-weight: 700;
}
#dazhao blockquote {
    margin: 18px 0;
    padding: 14px 16px;
    background: #f8fafc;
    border-left: 3.5px solid #2563eb;
    border-radius: 6px;
    color: #475569;
    font-size: 14px;
    line-height: 1.75;
}
#dazhao blockquote p {
    margin: 0;
    color: #475569;
}
#dazhao ul, #dazhao ol {
    padding-left: 22px;
    margin: 12px 0 16px;
    color: #334155;
}
#dazhao li {
    margin-bottom: 8px;
    line-height: 1.75;
}
#dazhao img {
    display: block;
    max-width: 100%;
    height: auto;
    margin: 18px auto;
    border-radius: 8px;
}
#dazhao hr {
    border: none;
    border-top: 1px solid #e2e8f0;
    margin: 26px auto;
    width: 60%;
}
#dazhao table {
    width: 100%;
    border-collapse: collapse;
    margin: 18px 0;
    font-size: 13.5px;
}
#dazhao th {
    background: #eff6ff;
    color: #1e3a8a;
    font-weight: 700;
    padding: 9px 10px;
    border: 1px solid #dbeafe;
    text-align: left;
}
#dazhao td {
    padding: 8px 10px;
    border: 1px solid #e2e8f0;
    color: #334155;
}
#dazhao a {
    color: #1d4ed8;
    text-decoration: none;
    border-bottom: 1px solid #93c5fd;
}
#dazhao h4 {
    font-size: 14.5px;
    font-weight: 700;
    color: #1e3a8a;
    margin: 16px 0 8px;
}
#dazhao em {
    color: #2563eb;
    font-style: italic;
}
#dazhao code {
    background: #eff6ff;
    color: #1d4ed8;
    padding: 2px 6px;
    border-radius: 4px;
    font-size: 13.5px;
}
#dazhao pre {
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 8px;
    padding: 12px 14px;
    overflow-x: auto;
    margin: 16px 0;
}
#dazhao pre code {
    background: transparent;
    padding: 0;
    color: #1e293b;
}
#dazhao .footnote {
    color: #1d4ed8;
}
#dazhao #footnotes p {
    display: flex;
    margin: 4px 0;
    font-size: 12.5px;
    color: #64748b;
}
#dazhao .footnote-num {
    width: 10%;
}
#dazhao .footnote-txt {
    width: 90%;
    word-break: break-all;
}`
            },
            Symbol.toStringTag,
            { value: 'Module' }
        )
    );

    const editorialStyle = Object.freeze(
        Object.defineProperty(
            {
                __proto__: null,
                default: `/* 杂志编辑部 · 深炭黑与墨青细线 */
#dazhao {
    font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Noto Sans SC", "Microsoft YaHei", sans-serif;
    font-size: 15px;
    line-height: 1.9;
    letter-spacing: 0.05em;
    color: #27272a;
    background-color: #ffffff;
}
#dazhao h1 {
    font-size: 21px;
    font-weight: 700;
    color: #18181b;
    text-align: left;
    line-height: 1.45;
    margin: 24px 0 18px;
    padding-bottom: 14px;
    border-bottom: 1px solid #e4e4e7;
}
#dazhao h2 {
    font-size: 17px;
    font-weight: 700;
    color: #18181b;
    margin: 30px 0 14px;
    padding-bottom: 8px;
    border-bottom: 2px solid #0f766e;
    display: inline-block;
    line-height: 1.4;
}
#dazhao h3 {
    font-size: 15.5px;
    font-weight: 700;
    color: #0f766e;
    margin: 22px 0 10px;
}
#dazhao p {
    margin: 0 0 16px;
    text-align: justify;
    color: #3f3f46;
}
#dazhao strong {
    color: #18181b;
    font-weight: 700;
    background: linear-gradient(to top, rgba(15, 118, 110, 0.14) 38%, transparent 38%);
    padding: 0 2px;
}
#dazhao blockquote {
    margin: 20px 0;
    padding: 14px 18px;
    background: #fafaf9;
    border-left: 3px solid #18181b;
    color: #52525b;
    font-size: 14px;
    line-height: 1.8;
}
#dazhao blockquote p {
    margin: 0;
    color: #52525b;
}
#dazhao ul, #dazhao ol {
    padding-left: 22px;
    margin: 12px 0 16px;
    color: #3f3f46;
}
#dazhao li {
    margin-bottom: 8px;
    line-height: 1.8;
}
#dazhao img {
    display: block;
    max-width: 100%;
    height: auto;
    margin: 20px auto;
    border-radius: 6px;
}
#dazhao hr {
    border: none;
    border-top: 1px solid #e4e4e7;
    margin: 28px auto;
    width: 48%;
}
#dazhao table {
    width: 100%;
    border-collapse: collapse;
    margin: 18px 0;
    font-size: 13.5px;
}
#dazhao th {
    background: #fafaf9;
    color: #18181b;
    font-weight: 700;
    padding: 9px 10px;
    border-bottom: 2px solid #18181b;
    text-align: left;
}
#dazhao td {
    padding: 9px 10px;
    border-bottom: 1px solid #e4e4e7;
    color: #3f3f46;
}
#dazhao a {
    color: #0f766e;
    text-decoration: none;
    border-bottom: 1px solid #99f6e4;
}
#dazhao h4 {
    font-size: 14.5px;
    font-weight: 700;
    color: #18181b;
    margin: 16px 0 8px;
}
#dazhao em {
    color: #0f766e;
    font-style: italic;
}
#dazhao code {
    background: #f4f4f2;
    color: #18181b;
    padding: 2px 6px;
    border-radius: 4px;
    font-size: 13.5px;
}
#dazhao pre {
    background: #fafaf9;
    border: 1px solid #e4e4e7;
    border-radius: 8px;
    padding: 12px 14px;
    overflow-x: auto;
    margin: 16px 0;
}
#dazhao pre code {
    background: transparent;
    padding: 0;
    color: #27272a;
}
#dazhao .footnote {
    color: #0f766e;
}
#dazhao #footnotes p {
    display: flex;
    margin: 4px 0;
    font-size: 12.5px;
    color: #71717a;
}
#dazhao .footnote-num {
    width: 10%;
}
#dazhao .footnote-txt {
    width: 90%;
    word-break: break-all;
}`
            },
            Symbol.toStringTag,
            { value: 'Module' }
        )
    );

    const warmCareStyle = Object.freeze(
        Object.defineProperty(
            {
                __proto__: null,
                default: `/* 暖阳关怀 · 奶油暖杏与温柔排版 */
#dazhao {
    font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
    font-size: 15px;
    line-height: 1.88;
    letter-spacing: 0.04em;
    color: #3f3630;
    background-color: #ffffff;
}
#dazhao h1 {
    font-size: 20px;
    font-weight: 700;
    color: #9a3412;
    text-align: center;
    line-height: 1.45;
    margin: 22px 0 18px;
}
#dazhao h2 {
    font-size: 17px;
    font-weight: 700;
    color: #9a3412;
    background: #fffbf5;
    background-image: none;
    display: block;
    padding: 11px 16px;
    border-radius: 12px;
    border: 1px solid #fde6c8;
    margin: 30px 0 16px;
    line-height: 1.45;
    box-shadow: none;
}
#dazhao h3 {
    font-size: 15.5px;
    font-weight: 700;
    color: #b45309;
    margin: 20px 0 10px;
}
#dazhao p {
    margin: 0 0 15px;
    text-align: justify;
    color: #44403c;
}
#dazhao strong {
    color: #c2410c;
    font-weight: 700;
}
#dazhao blockquote {
    margin: 18px 0;
    padding: 14px 16px;
    background: #fffbeb;
    border-left: 3.5px solid #f59e0b;
    border-radius: 8px;
    color: #78350f;
    font-size: 14px;
    line-height: 1.8;
}
#dazhao blockquote p {
    margin: 0;
    color: #78350f;
}
#dazhao ul, #dazhao ol {
    padding-left: 22px;
    margin: 12px 0 16px;
    color: #44403c;
}
#dazhao li {
    margin-bottom: 8px;
}
#dazhao img {
    display: block;
    max-width: 100%;
    height: auto;
    margin: 18px auto;
    border-radius: 12px;
}
#dazhao hr {
    border: none;
    border-top: 1px dashed #fed7aa;
    margin: 24px auto;
    width: 65%;
}
#dazhao table {
    width: 100%;
    border-collapse: collapse;
    margin: 18px 0;
    font-size: 13.5px;
}
#dazhao th {
    background: #fff7ed;
    color: #9a3412;
    font-weight: 700;
    padding: 9px 10px;
    border: 1px solid #fed7aa;
}
#dazhao td {
    padding: 8px 10px;
    border: 1px solid #ffedd5;
    color: #44403c;
}
#dazhao a {
    color: #c2410c;
    text-decoration: none;
    border-bottom: 1px solid #fdba74;
}
#dazhao h4 {
    font-size: 14.5px;
    font-weight: 700;
    color: #9a3412;
    margin: 16px 0 8px;
}
#dazhao em {
    color: #b45309;
    font-style: italic;
}
#dazhao code {
    background: #fff7ed;
    color: #c2410c;
    padding: 2px 6px;
    border-radius: 4px;
    font-size: 13.5px;
}
#dazhao pre {
    background: #fffbeb;
    border: 1px solid #fed7aa;
    border-radius: 8px;
    padding: 12px 14px;
    overflow-x: auto;
    margin: 16px 0;
}
#dazhao pre code {
    background: transparent;
    padding: 0;
    color: #78350f;
}
#dazhao .footnote {
    color: #c2410c;
}
#dazhao #footnotes p {
    display: flex;
    margin: 4px 0;
    font-size: 12.5px;
    color: #78716c;
}
#dazhao .footnote-num {
    width: 10%;
}
#dazhao .footnote-txt {
    width: 90%;
    word-break: break-all;
}`
            },
            Symbol.toStringTag,
            { value: 'Module' }
        )
    );

    const bambooZenStyle = Object.freeze(
        Object.defineProperty(
            {
                __proto__: null,
                default: `/* 青竹雅韵 · 黛青竹绿与舒朗留白 */
#dazhao {
    font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
    font-size: 15px;
    line-height: 1.9;
    letter-spacing: 0.05em;
    color: #2c3531;
    background-color: #ffffff;
}
#dazhao h1 {
    font-size: 20px;
    font-weight: 700;
    color: #1b4332;
    text-align: center;
    line-height: 1.5;
    margin: 24px 0 18px;
    padding-bottom: 12px;
    border-bottom: 1px solid #d8f3dc;
}
#dazhao h2 {
    font-size: 16.5px;
    font-weight: 700;
    color: #1b4332;
    margin: 28px 0 14px;
    padding-left: 12px;
    border-left: 3.5px solid #2d6a4f;
    line-height: 1.45;
}
#dazhao h3 {
    font-size: 15.5px;
    font-weight: 700;
    color: #2d6a4f;
    margin: 20px 0 10px;
}
#dazhao p {
    margin: 0 0 15px;
    text-align: justify;
    color: #374151;
}
#dazhao strong {
    color: #1b4332;
    font-weight: 700;
}
#dazhao blockquote {
    margin: 18px 0;
    padding: 14px 16px;
    background: #f4faf6;
    border-left: 3px solid #40916c;
    border-radius: 6px;
    color: #2d6a4f;
    font-size: 14px;
    line-height: 1.8;
}
#dazhao blockquote p {
    margin: 0;
    color: #2d6a4f;
}
#dazhao ul, #dazhao ol {
    padding-left: 22px;
    margin: 12px 0 16px;
    color: #374151;
}
#dazhao li {
    margin-bottom: 8px;
}
#dazhao img {
    display: block;
    max-width: 100%;
    height: auto;
    margin: 18px auto;
    border-radius: 8px;
}
#dazhao hr {
    border: none;
    border-top: 1px solid #d8f3dc;
    margin: 26px auto;
    width: 55%;
}
#dazhao table {
    width: 100%;
    border-collapse: collapse;
    margin: 18px 0;
    font-size: 13.5px;
}
#dazhao th {
    background: #f4faf6;
    color: #1b4332;
    font-weight: 700;
    padding: 9px 10px;
    border: 1px solid #d8f3dc;
}
#dazhao td {
    padding: 8px 10px;
    border: 1px solid #e5e7eb;
    color: #374151;
}
#dazhao a {
    color: #2d6a4f;
    text-decoration: none;
    border-bottom: 1px solid #95d5b2;
}
#dazhao h4 {
    font-size: 14.5px;
    font-weight: 700;
    color: #1b4332;
    margin: 16px 0 8px;
}
#dazhao em {
    color: #2d6a4f;
    font-style: italic;
}
#dazhao code {
    background: #f4faf6;
    color: #1b4332;
    padding: 2px 6px;
    border-radius: 4px;
    font-size: 13.5px;
}
#dazhao pre {
    background: #f4faf6;
    border: 1px solid #d8f3dc;
    border-radius: 8px;
    padding: 12px 14px;
    overflow-x: auto;
    margin: 16px 0;
}
#dazhao pre code {
    background: transparent;
    padding: 0;
    color: #1b4332;
}
#dazhao .footnote {
    color: #2d6a4f;
}
#dazhao #footnotes p {
    display: flex;
    margin: 4px 0;
    font-size: 12.5px;
    color: #6b7280;
}
#dazhao .footnote-num {
    width: 10%;
}
#dazhao .footnote-txt {
    width: 90%;
    word-break: break-all;
}`
            },
            Symbol.toStringTag,
            { value: 'Module' }
        )
    );

    const xhsStyle = Object.freeze(
        Object.defineProperty(
            {
                __proto__: null,
                default: `/* XHS Theme */
#dazhao {
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
    line-height: 1.6;
    color: #333;
    font-size: 16px;
    background-color: #fff;
}
#dazhao h1 {
    font-size: 20px;
    font-weight: 600;
    margin: 16px 0 12px;
    line-height: 1.4;
    text-align: left;
}
#dazhao h2 {
    font-size: 18px;
    font-weight: 600;
    margin: 14px 0 10px;
    padding-left: 10px;
    border-left: 4px solid #ff2442;
    line-height: 1.4;
}
#dazhao h3 {
    font-size: 16px;
    font-weight: 600;
    margin: 12px 0 8px;
    color: #444;
}
#dazhao p {
    margin: 0 0 12px;
    letter-spacing: 0.5px;
    text-align: justify;
}
#dazhao img {
    border-radius: 8px;
    margin: 12px auto;
    box-shadow: 0 2px 8px rgba(0,0,0,0.05);
    max-width: 100%;
}
#dazhao blockquote {
    background: #f8f8f8;
    border-left: 3px solid #ff2442;
    padding: 10px;
    margin: 12px 0;
    color: #666;
    font-size: 14px;
    border-radius: 4px;
}
#dazhao strong {
    color: #333;
    font-weight: 700;
}
#dazhao ul, #dazhao ol {
    padding-left: 20px;
    margin: 10px 0;
}
#dazhao li {
    margin-bottom: 5px;
}
#dazhao table {
    width: 100%;
    margin: 16px 0;
    border-collapse: collapse;
    border: 1px solid #f0f0f0;
    font-size: 14px;
    border-radius: 8px;
    overflow: hidden;
}
#dazhao thead tr {
    background-color: rgba(255, 36, 66, 0.05);
}
#dazhao th {
    padding: 10px;
    font-weight: 600;
    color: #ff2442;
    text-align: left;
    border-bottom: 1px solid #f0f0f0;
}
#dazhao td {
    padding: 10px;
    color: #444;
    border-bottom: 1px solid #f0f0f0;
    background-color: #fff;
}
#dazhao tr:last-child td {
    border-bottom: none;
}
#dazhao a {
    color: #ff2442;
    text-decoration: none;
    border-bottom: 1px solid rgba(255, 36, 66, 0.3);
}
#dazhao hr {
    border: none;
    border-top: 1px solid #eee;
    margin: 20px 0;
}
#dazhao pre {
    background: #f6f6f6;
    padding: 12px;
    border-radius: 8px;
    margin: 12px 0;
    overflow-x: auto;
}
#dazhao code {
    font-family: Consolas, Monaco, monospace;
    font-size: 0.9em;
    background: #f6f6f6;
    padding: 2px 4px;
    border-radius: 4px;
    color: #444;
}
#dazhao pre code {
    padding: 0;
    background: transparent;
}
`
            },
            Symbol.toStringTag,
            { value: 'Module' }
        )
    );
    const dazhaoTechStyle = Object.freeze(
        Object.defineProperty(
            {
                __proto__: null,
                default: `/* 
 * Dazhao Technology Custom Theme
 * 大招科技 - 科技蓝主题
 */

:root {
    --dazhao-primary: #0891b2;
    /* 科技蓝/青 */
    --dazhao-secondary: #0e7490;
    /* 深青 */
    --dazhao-accent: #f59e0b;
    /* 活力橙 (强调) */
    --dazhao-bg-light: #f0f9ff;
    /* 浅蓝背景 */
    --dazhao-text: #334155;
    /* 深灰文字 */
    --dazhao-radius: 6px;
}

#dazhao {
    font-family: "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", -apple-system, sans-serif;
    color: var(--dazhao-text);
    line-height: 1.8;
    font-size: 16px;
    background-color: #fff;
}

/* 基础段落 */
#dazhao p {
    margin: 1.5em 0;
    text-align: justify;
    line-height: 1.8;
    color: #334155;
    letter-spacing: 0.5px;
    /* 增加字间距提升阅读感 */
}

/* 强调 */
#dazhao strong {
    color: var(--dazhao-primary);
    font-weight: 700;
}

#dazhao em {
    color: var(--dazhao-secondary);
    font-style: italic;
    padding: 0 4px;
}

/* H1 - 居中，底部装饰 */
#dazhao h1 {
    font-size: 24px;
    font-weight: bold;
    color: var(--dazhao-primary);
    text-align: center;
    margin: 40px 0 24px;
    padding-bottom: 12px;
    border-bottom: 2px solid var(--dazhao-bg-light);
    position: relative;
}

#dazhao h1::after {
    content: "";
    display: block;
    width: 60px;
    height: 4px;
    background: var(--dazhao-primary);
    margin: 0 auto;
    position: absolute;
    bottom: -3px;
    left: 50%;
    transform: translateX(-50%);
    border-radius: 2px;
}

/* H2 - 清透科技下划线标题（与章节结构增强保持一致，避免深蓝渐变底与黑字冲突） */
#dazhao h2 {
    font-size: 17px;
    font-weight: 700;
    color: #0f172a;
    background: transparent;
    background-image: none;
    padding: 0 0 10px 0;
    margin: 30px 0 14px;
    border-radius: 0;
    border-bottom: 1.5px solid #cffafe;
    display: block;
    box-shadow: none;
}

/* H3 - 底部线条 */
#dazhao h3 {
    font-size: 16px;
    font-weight: bold;
    color: var(--dazhao-secondary);
    margin: 24px 0 12px;
    padding-left: 10px;
    border-left: 4px solid var(--dazhao-accent);
    line-height: 1.4;
}

/* 列表 */
/* 列表容器 */
#dazhao ul,
#dazhao ol {
    margin: 16px 0;
    padding-left: 20px;
}

#dazhao li {
    margin: 8px 0;
    line-height: 1.8;
    color: var(--dazhao-text);
}

/* 无序列表 - 科技方块 */
#dazhao ul {
    list-style-type: none;
    /* 移除默认圆点 */
    padding-left: 10px;
}

#dazhao ul li {
    position: relative;
    padding-left: 20px;
}

#dazhao ul li::before {
    content: "";
    position: absolute;
    left: 0;
    top: 10px;
    width: 6px;
    height: 6px;
    background: var(--dazhao-primary);
    transform: rotate(45deg);
    /* 菱形/方块科技感 */
    border-radius: 1px;
}

/* 有序列表 - 序号装饰 */
#dazhao ol {
    list-style-type: none;
    counter-reset: dazhao-counter;
    padding-left: 0;
}

#dazhao ol li {
    position: relative;
    padding-left: 36px;
    counter-increment: dazhao-counter;
}

#dazhao ol li::before {
    content: counter(dazhao-counter, decimal-leading-zero);
    /* 01, 02 格式 */
    position: absolute;
    left: 0;
    top: 2px;
    font-family: "JetBrains Mono", Consolas, monospace;
    font-weight: bold;
    color: var(--dazhao-primary);
    background: rgba(8, 145, 178, 0.1);
    padding: 0 4px;
    border-radius: 4px;
    font-size: 14px;
    line-height: 1.5;
    min-width: 24px;
    text-align: center;
}

/* 引用块 - 科技感 */
#dazhao blockquote {
    background: var(--dazhao-bg-light);
    border-left: 5px solid var(--dazhao-primary);
    margin: 20px 0;
    padding: 16px 20px;
    color: var(--dazhao-secondary);
    border-radius: 0 var(--dazhao-radius) var(--dazhao-radius) 0;
    font-size: 15px;
}

/* 图片 - 圆角阴影 */
#dazhao img {
    display: block;
    max-width: 100%;
    height: auto;
    margin: 24px auto;
    border-radius: 8px;
    box-shadow: 0 4px 15px rgba(0, 0, 0, 0.08);
    border: 1px solid #e5e7eb;
}

#dazhao h4 {
    font-size: 14.5px;
    font-weight: 700;
    color: var(--dazhao-secondary);
    margin: 16px 0 8px;
}

/* 链接 */
#dazhao a {
    color: var(--dazhao-primary);
    text-decoration: none;
    border-bottom: 1px dashed var(--dazhao-primary);
    transition: opacity 0.2s;
}

#dazhao a:hover {
    opacity: 0.8;
}

/* 代码块 */
#dazhao pre {
    background: #1e293b;
    color: #e2e8f0;
    padding: 16px;
    margin: 16px 0;
    border-radius: 8px;
    font-family: Consolas, Monaco, "Andale Mono", monospace;
    font-size: 13px;
    line-height: 1.6;
    overflow-x: auto;
}

#dazhao code {
    background: rgba(8, 145, 178, 0.1);
    color: var(--dazhao-primary);
    padding: 2px 5px;
    border-radius: 4px;
    font-family: Consolas, monospace;
    font-size: 0.9em;
}

#dazhao pre code {
    background: transparent;
    color: inherit;
    padding: 0;
    border-radius: 0;
}

/* 水平线 */
#dazhao hr {
    border: none;
    height: 1px;
    background: linear-gradient(90deg, transparent, var(--dazhao-primary), transparent);
    margin: 40px 0;
    opacity: 0.3;
}

/* =========================================
   高级元素补全 (Tables, Tasks, Footnotes)
   ========================================= */

/* 表格 - 科技面板风格 */
#dazhao table {
    width: 100%;
    margin: 20px 0;
    border-collapse: separate;
    border-spacing: 0;
    border-radius: 8px;
    overflow: hidden;
    box-shadow: 0 0 0 1px #e2e8f0;
    /* 细边框 */
    font-size: 14px;
}

#dazhao thead tr {
    background-color: #f1f5f9;
}

#dazhao th {
    padding: 12px 16px;
    font-weight: 600;
    color: var(--dazhao-secondary);
    border-bottom: 2px solid #e2e8f0;
    text-align: left;
}

#dazhao td {
    padding: 12px 16px;
    color: #475569;
    background-color: #fff;
    border-bottom: 1px solid #f1f5f9;
}

/* 斑马纹 */
#dazhao tr:nth-child(even) td {
    background-color: #f8fafc;
}

#dazhao tr:last-child td {
    border-bottom: none;
}

/* 任务列表 (Task List) */
#dazhao li.task-list-item {
    list-style: none;
    margin-left: -20px;
    display: flex;
    align-items: center;
}

#dazhao input[type="checkbox"] {
    appearance: none;
    -webkit-appearance: none;
    width: 16px;
    height: 16px;
    border: 1.5px solid var(--dazhao-text);
    border-radius: 4px;
    margin-right: 8px;
    position: relative;
    cursor: pointer;
    margin-top: -2px;
}

#dazhao input[type="checkbox"]:checked {
    background-color: var(--dazhao-primary);
    border-color: var(--dazhao-primary);
}

#dazhao input[type="checkbox"]:checked::after {
    content: "✓";
    position: absolute;
    color: white;
    font-size: 12px;
    top: -1px;
    left: 2px;
}

/* 脚注 (Footnote) */
#dazhao .footnote-ref {
    color: var(--dazhao-primary);
    text-decoration: none;
    font-size: 0.8em;
    vertical-align: super;
    margin: 0 2px;
}

#dazhao .footnotes {
    margin-top: 40px;
    padding-top: 20px;
    border-top: 1px dashed #e2e8f0;
    font-size: 13px;
    color: #64748b;
}

#dazhao .footnotes ol {
    padding-left: 20px;
}

#dazhao .footnotes li {
    margin: 4px 0;
}

/* 高亮 (Mark) */
#dazhao mark {
    background: rgba(245, 158, 11, 0.2);
    /* 橙色半透明 */
    color: #b45309;
    padding: 2px 4px;
    border-radius: 2px;
}

/* 键盘按键 (Kbd) */
#dazhao kbd {
    background-color: #f1f5f9;
    border: 1px solid #cbd5e1;
    border-radius: 4px;
    box-shadow: 0 2px 0 #cbd5e1;
    color: #334155;
    font-family: Consolas, monospace;
    font-size: 0.85em;
    padding: 2px 6px;
    margin: 0 2px;
}

/* 折叠块 (Details) */
#dazhao details {
    border: 1px solid #e2e8f0;
    border-radius: 8px;
    padding: 12px;
    margin: 16px 0;
    background: #fff;
}

#dazhao summary {
    font-weight: 600;
    color: var(--dazhao-secondary);
    cursor: pointer;
    list-style: none;
    /* 隐藏默认三角 */
    display: flex;
    align-items: center;
}

#dazhao summary::before {
    content: "▶";
    font-size: 10px;
    margin-right: 8px;
    transition: transform 0.2s;
    color: var(--dazhao-primary);
}

#dazhao details[open] summary::before {
    transform: rotate(90deg);
}

#dazhao details[open] {
    box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);
}
`
            },
            Symbol.toStringTag,
            { value: 'Module' }
        )
    );
    const tcmStyle = Object.freeze(
        Object.defineProperty(
            {
                __proto__: null,
                default: `/* 岐黄中医 · 现代新中式国医美学（沉香赭红 + 宣纸米 + 焦茶墨） */
#dazhao {
    font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
    font-size: 15px;
    line-height: 1.9;
    letter-spacing: 0.05em;
    color: #332e2a;
    background-color: #ffffff;
}
#dazhao h1 {
    font-size: 20px;
    font-weight: 700;
    text-align: center;
    color: #7c2d12;
    line-height: 1.5;
    margin: 22px 0 18px;
    padding-bottom: 12px;
    border-bottom: 1px solid #e7dfd5;
}
#dazhao h2 {
    font-size: 16.5px;
    font-weight: 700;
    color: #7c2d12;
    margin: 28px 0 14px;
    padding: 5px 12px;
    background: #faf6f0;
    border-left: 3px solid #9a3412;
    border-radius: 0 6px 6px 0;
    line-height: 1.5;
}
#dazhao h3 {
    font-size: 15.5px;
    font-weight: 700;
    color: #4d6b53;
    margin: 20px 0 10px;
}
#dazhao p {
    margin: 0 0 15px;
    text-align: justify;
    color: #3a342f;
}
#dazhao strong {
    color: #7c2d12;
    font-weight: 700;
}
#dazhao em {
    color: #4d6b53;
    font-style: normal;
    font-weight: 600;
}
#dazhao blockquote {
    margin: 18px 0;
    padding: 14px 16px;
    background: #faf6f0;
    border-left: 3px solid #b45309;
    border-radius: 6px;
    color: #574e46;
    font-size: 14px;
    line-height: 1.8;
}
#dazhao blockquote p {
    margin: 0;
    color: #574e46;
}
#dazhao ul, #dazhao ol {
    padding-left: 22px;
    margin: 12px 0 16px;
    color: #3a342f;
}
#dazhao li {
    margin-bottom: 8px;
    line-height: 1.8;
}
#dazhao img {
    display: block;
    max-width: 100%;
    height: auto;
    margin: 18px auto;
    border-radius: 8px;
}
#dazhao hr {
    border: none;
    border-top: 1px solid #e7dfd5;
    margin: 26px auto;
    width: 55%;
}
#dazhao table {
    width: 100%;
    border-collapse: collapse;
    margin: 18px 0;
    font-size: 13.5px;
}
#dazhao table th {
    background: #faf6f0;
    color: #7c2d12;
    font-weight: 700;
    padding: 9px 10px;
    border: 1px solid #e7dfd5;
    text-align: left;
}
#dazhao table td {
    padding: 8px 10px;
    border: 1px solid #efe9e1;
    color: #3a342f;
}
#dazhao a {
    color: #9a3412;
    text-decoration: none;
    border-bottom: 1px solid #fed7aa;
}
#dazhao h4 {
    font-size: 14.5px;
    font-weight: 700;
    color: #7c2d12;
    margin: 16px 0 8px;
}
#dazhao code {
    background: #faf6f0;
    color: #7c2d12;
    padding: 2px 6px;
    border-radius: 4px;
    font-size: 13.5px;
}
#dazhao pre {
    background: #faf6f0;
    border: 1px solid #e7dfd5;
    border-radius: 8px;
    padding: 12px 14px;
    overflow-x: auto;
    margin: 16px 0;
}
#dazhao pre code {
    background: transparent;
    padding: 0;
    color: #3a342f;
}
#dazhao .footnote {
    color: #9a3412;
}
#dazhao #footnotes p {
    display: flex;
    margin: 4px 0;
    font-size: 12.5px;
    color: #78716c;
}
#dazhao .footnote-num {
    width: 10%;
}
#dazhao .footnote-txt {
    width: 90%;
    word-break: break-all;
}`
            },
            Symbol.toStringTag,
            { value: 'Module' }
        )
    );
    const gynecologyStyle = Object.freeze(
        Object.defineProperty(
            {
                __proto__: null,
                default: `/* 
 * 馨海妇科 / 玫瑰粉黛典雅医疗主题 CSS
 * 玫瑰胭脂粉 (#b85b74) + 樱花暖粉 (#e8a7b8) + 珍珠柔白 (#fdfbfb)
 */

:root {
    --gyn-primary: #b85b74;      /* 玫瑰胭脂粉 */
    --gyn-secondary: #e8a7b8;    /* 樱花暖粉 */
    --gyn-accent: #9b4b60;       /* 熟莓红 */
    --gyn-bg-paper: #fff8f9;     /* 柔粉珍珠白背景 */
    --gyn-text: #33282b;         /* 深焦茶色文字 */
    --gyn-border: #f2d6de;       /* 典雅玫瑰线 */
}

#dazhao {
    font-family: "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Serif SC", serif;
    color: var(--gyn-text);
    line-height: 1.85;
    font-size: 16px;
    background-color: #ffffff;
    padding: 10px;
    word-wrap: break-word;
}

#dazhao * {
    box-sizing: border-box;
}

/* 一级标题：温馨玫瑰卡片 */
#dazhao h1 {
    font-size: 20px;
    font-weight: bold;
    color: var(--gyn-primary);
    text-align: center;
    margin: 35px auto 25px auto;
    padding: 12px 20px;
    background: var(--gyn-bg-paper);
    border: 1px solid var(--gyn-border);
    border-radius: 12px;
    box-shadow: 0 4px 12px rgba(184, 91, 116, 0.08);
}

/* 二级标题：左侧玫瑰粗边框 + 下划线 */
#dazhao h2 {
    font-size: 18px;
    font-weight: bold;
    color: var(--gyn-primary);
    margin: 30px 0 18px 0;
    padding: 6px 12px;
    border-left: 4px solid var(--gyn-primary);
    border-bottom: 1px dashed var(--gyn-border);
    background: linear-gradient(90deg, rgba(232, 167, 184, 0.12) 0%, rgba(255, 255, 255, 0) 100%);
}

/* 三级标题 */
#dazhao h3 {
    font-size: 16px;
    font-weight: bold;
    color: var(--gyn-accent);
    margin: 22px 0 12px 0;
    padding-left: 8px;
    border-left: 3px solid var(--gyn-secondary);
}

/* 段落 */
#dazhao p {
    margin-top: 0;
    margin-bottom: 1.3em;
    letter-spacing: 0.5px;
    color: var(--gyn-text);
    text-align: justify;
}

/* 引用块：温馨粉红卡片 */
#dazhao blockquote {
    margin: 20px 0;
    padding: 16px 20px;
    background-color: var(--gyn-bg-paper);
    border-left: 4px solid var(--gyn-primary);
    border-radius: 0 10px 10px 0;
    color: #5c444a;
    font-size: 15px;
}

#dazhao blockquote p {
    margin: 0;
    line-height: 1.75;
}

/* 强调字体 */
#dazhao strong {
    color: var(--gyn-primary);
    font-weight: bold;
    padding: 0 2px;
}

#dazhao em {
    color: var(--gyn-accent);
    font-style: italic;
}

/* 链接 */
#dazhao a {
    color: var(--gyn-primary);
    text-decoration: none;
    border-bottom: 1.5px solid var(--gyn-secondary);
}

/* 列表 */
#dazhao ul, #dazhao ol {
    padding-left: 20px;
    margin-bottom: 1.3em;
}

#dazhao li {
    margin-bottom: 0.5em;
    color: var(--gyn-text);
}

#dazhao ul li::marker {
    color: var(--gyn-primary);
}

/* 表格：典雅玫瑰色表头 */
#dazhao table {
    width: 100%;
    border-collapse: collapse;
    margin: 20px 0;
    font-size: 14.5px;
    border-radius: 8px;
    overflow: hidden;
}

#dazhao th {
    background-color: var(--gyn-primary);
    color: #ffffff;
    font-weight: bold;
    padding: 10px 14px;
    text-align: left;
}

#dazhao td {
    padding: 10px 14px;
    border-bottom: 1px solid var(--gyn-border);
    background-color: #ffffff;
}

#dazhao tr:nth-child(even) td {
    background-color: var(--gyn-bg-paper);
}

/* 图片：自适应宽度、圆角柔粉边框 */
#dazhao img {
    max-width: 100%;
    height: auto;
    border-radius: 10px;
    box-shadow: 0 4px 14px rgba(184, 91, 116, 0.1);
    border: 1px solid var(--gyn-border);
    margin: 1.4em auto;
    display: block;
}

#dazhao figcaption {
    text-align: center;
    font-size: 13px;
    color: #9b7a83;
    margin-top: -0.8em;
    margin-bottom: 1.4em;
}

/* 代码块与分割线 */
#dazhao hr {
    border: none;
    border-top: 1px solid var(--gyn-border);
    margin: 30px 0;
}
#dazhao h4 {
    font-size: 14.5px;
    font-weight: 700;
    color: var(--gyn-primary);
    margin: 16px 0 8px;
}
#dazhao code {
    background: var(--gyn-bg-soft);
    color: var(--gyn-primary);
    padding: 2px 6px;
    border-radius: 4px;
    font-size: 13.5px;
}
#dazhao pre {
    background: var(--gyn-bg-soft);
    border: 1px solid var(--gyn-border);
    border-radius: 8px;
    padding: 12px 14px;
    overflow-x: auto;
    margin: 16px 0;
}
#dazhao pre code {
    background: transparent;
    padding: 0;
    color: var(--gyn-text);
}
#dazhao .footnote {
    color: var(--gyn-primary);
}
#dazhao #footnotes p {
    display: flex;
    margin: 4px 0;
    font-size: 12.5px;
    color: #8c6a73;
}
#dazhao .footnote-num {
    width: 10%;
}
#dazhao .footnote-txt {
    width: 90%;
    word-break: break-all;
}
`
            },
            Symbol.toStringTag,
            { value: 'Module' }
        )
    );
    const b = Object.freeze(
        Object.defineProperty(
            {
                __proto__: null,
                default: `/**
 * 欢迎使用自定义主题功能，使用教程：
 * https://babyno.top/posts/2024/11/wenyan-supports-customized-themes/
 */
/* 全局属性 */
#dazhao {
    font-family: var(--sans-serif-font);
    line-height: 1.75;
    font-size: 16px;
    word-wrap: break-word;
}
#dazhao * {
    box-sizing: border-box;
}
/* 全局子元素属性 */
/* 支持分组 */
#dazhao h1,
#dazhao h2,
#dazhao h3,
#dazhao h4,
#dazhao h5,
#dazhao h6,
#dazhao p,
#dazhao pre {
    margin: 1em 0;
}
/* 段落 */
#dazhao p {
}
/* 加粗 */
#dazhao p strong {
}
/* 斜体 */
#dazhao p em {
}
/* 一级标题 */
#dazhao h1 {
    text-align: center;
    text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.1);
    font-size: 1.5em;
}
/* 标题文字 */
#dazhao h1 span {
}
/* 标题前缀，h1-h6都支持前缀 */
#dazhao h1::before {
}
/* 标题后缀，h1-h6都支持后缀 */
#dazhao h1::after {
}
/* 二级标题 */
#dazhao h2 {
    text-align: center;
    font-size: 1.2em;
    border-bottom: 1px solid #f7f7f7;
    font-weight: bold;
}
/* 三-六级标题 */
#dazhao h3,
#dazhao h4,
#dazhao h5,
#dazhao h6 {
    font-size: 1em;
    font-weight: bold;
}
/* 列表 */
#dazhao ul,
#dazhao ol {
    padding-left: 32px;
}
/* 列表元素 */
#dazhao li {
    margin-left: 0;
    margin-bottom: 0.5em;
    list-style-type: disc;
}
#dazhao ol li {
    list-style-type: decimal;
}
/* 图片 */
#dazhao img {
    max-width: 100%;
    height: auto;
    margin: 0 auto;
    display: block;
}
/* 表格 */
#dazhao table {
    border-collapse: collapse;
    margin: 1.4em auto;
    max-width: 100%;
    table-layout: fixed;
    text-align: left;
    overflow: auto;
    display: table;
    word-wrap: break-word;
    word-break: break-all;
}
/* 表格单元格 */
#dazhao table td,
#dazhao table th {
    font-size: 0.75em;
    padding: 9px 12px;
    line-height: 22px;
    color: #222;
    border: 1px solid #d8d8d8;
    vertical-align: top;
}
/* 表格表头 */
#dazhao table th {
    font-weight: bold;
    background-color: #f0f0f0;
}
/* 表格斑马条纹效果 */
#dazhao table tr:nth-child(2n) {
    background-color: #f8f8f8;
}
/* 引用块 */
#dazhao blockquote {
    background: #afb8c133;
    border-left: 0.5em solid #ccc;
    margin: 1.5em 0;
    padding: 0.5em 10px;
    font-style: italic;
    font-size: 0.9em;
}
/* 引用块前缀 */
#dazhao blockquote::before {
}
/* 引用块后缀 */
#dazhao blockquote::after {
}
/* 行内代码 */
#dazhao p code {
    font-family: var(--monospace-font);
    color: #ff502c;
    padding: 4px 6px;
    font-size: 0.78em;
}
/* 代码块外围 */
#dazhao pre {
    border-radius: 5px;
    line-height: 2;
    margin: 1em 0.5em;
    padding: .5em;
    box-shadow: rgba(0, 0, 0, 0.55) 0px 1px 5px;
}
/* 代码块 */
#dazhao pre code {
    font-family: var(--monospace-font);
    display: block;
    overflow-x: auto;
    margin: .5em;
    padding: 0;
}
/* 分割线 */
#dazhao hr {
    border: none;
    border-top: 1px solid #ddd;
    margin-top: 2em;
    margin-bottom: 2em;
}
/* 链接 */
#dazhao a {
    word-wrap: break-word;
    color: #0069c2;
}
#dazhao strong {
    font-weight: 700;
    color: #18181b;
}
#dazhao em {
    font-style: italic;
    color: #52525b;
}
/* 原始链接旁脚注上标 */
#dazhao .footnote {
    color: #0069c2;
}
/* 脚注行 */
#dazhao #footnotes p {
    display: flex;
    margin: 0;
    font-size: 0.9em;
}
/* 脚注行内编号 */
#dazhao .footnote-num {
    display: inline;
    width: 10%;
}
/* 脚注行内文字 */
#dazhao .footnote-txt {
    display: inline;
    width: 90%;
    word-wrap: break-word;
    word-break: break-all;
}
`
            },
            Symbol.toStringTag,
            { value: 'Module' }
        )
    ),
        w = Object.freeze(
            Object.defineProperty(
                {
                    __proto__: null,
                    default: `#dazhao {
    font-family: var(--sans-serif-font);
    line-height: 1.75;
}
#dazhao * {
    box-sizing: border-box;
}
#dazhao h1,
#dazhao h2,
#dazhao h3,
#dazhao h4,
#dazhao h5,
#dazhao h6,
#dazhao p,
#dazhao pre {
    margin: 1em 0;
}
#dazhao h1,
#dazhao h2,
#dazhao h3,
#dazhao h4,
#dazhao h5,
#dazhao h6 {
    line-height: 1.5;
    margin-top: 35px;
    margin-bottom: 10px;
    padding-bottom: 5px;
}
#dazhao h1 {
    font-size: 24px;
    line-height: 38px;
    margin-bottom: 5px;
}
#dazhao h2 {
    font-size: 22px;
    line-height: 34px;
    padding-bottom: 12px;
    border-bottom: 1px solid #ececec;
}
#dazhao h3 {
    font-size: 20px;
    line-height: 28px;
}
#dazhao ul,
#dazhao ol {
    padding-left: 32px;
}
#dazhao li {
    margin-left: 0;
}
#dazhao img {
    max-width: 100%;
    height: auto;
    margin: 0 auto;
    display: block;
}
#dazhao table {
    display: inline-block !important;
    font-size: 12px;
    width: auto;
    max-width: 100%;
    overflow: auto;
    border: 1px solid #f6f6f6;
}
#dazhao thead {
    background: #f6f6f6;
    color: #000;
    text-align: left;
}
#dazhao table td,
#dazhao table th {
    padding: 12px 7px;
    line-height: 24px;
}
#dazhao blockquote {
    color: #666;
    padding: 1px 23px;
    margin: 22px 0;
    border-left: 4px solid #cbcbcb;
    background-color: #f8f8f8;
    font-size: 0.95em;
}
#dazhao p code {
    font-family: var(--monospace-font);
    background: #fff5f5;
    color: #ff502c;
    padding: 4px 6px;
    font-size: 0.78em;
}
#dazhao pre {
    line-height: 2;
    margin: 1em 0.5em;
    padding: .5em;
    color: #333;
    background: #f8f8f8;
}
#dazhao pre code {
    font-family: var(--monospace-font);
    display: block;
    overflow-x: auto;
    margin: .5em;
    padding: 0;
    background: #f8f8f8;
}
#dazhao hr {
    border: none;
    border-top: 1px solid #ddd;
    margin-top: 32px;
    margin-bottom: 32px;
}
/* 链接 */
#dazhao a {
    word-wrap: break-word;
    color: #0069c2;
}
#dazhao strong {
    font-weight: 700;
    color: #18181b;
}
#dazhao em {
    font-style: italic;
    color: #52525b;
}
/* 脚注 */
#dazhao #footnotes ul {
    font-size: 0.9em;
    margin: 0;
    padding-left: 1.2em;
}
#dazhao #footnotes li {
    margin: 0 0 0 1.2em;
    overflow-wrap: break-word;
    word-wrap: break-word;
    word-break: break-all;
}
#dazhao .footnote {
    color: #0069c2;
}
`
                },
                Symbol.toStringTag,
                { value: 'Module' }
            )
        ),
        f = Object.freeze(
            Object.defineProperty(
                {
                    __proto__: null,
                    default: `/*
 *     Typora Theme - Lapis    /    Author - YiNN
 *     https://github.com/YiNNx/typora-theme-lapis
 */

:root {
    --text-color: #40464f;
    --primary-color: #4870ac;
    --bg-color: #ffffff;
    --marker-color: #a2b6d4;
    --source-color: #a8a8a9;
    --header-span-color: var(--primary-color);
    --block-bg-color: #f6f8fa;
}
#dazhao {
    color: var(--text-color);
    font-family: var(--sans-serif-font);
    line-height: 1.75;
    font-size: 16px;
}
#dazhao p,
#dazhao pre {
    margin: 1em 0;
}
#dazhao strong {
    color: var(--primary-color);
}
#dazhao a {
    word-wrap: break-word;
    color: var(--primary-color);
}
#dazhao p {
    color: var(--text-color);
}
#dazhao h4,
#dazhao h5,
#dazhao h6 {
    font-weight: normal;
}
#dazhao h1,
#dazhao h2,
#dazhao h3,
#dazhao h4,
#dazhao h5,
#dazhao h6 {
    padding: 0px;
    color: var(--primary-color);
    margin: 1.2em 0 1em;
}
#dazhao h1 {
    text-align: center;
}
#dazhao h2 {
    padding: 1px 12.5px;
    border-radius: 4px;
    display: inline-block;
}
#dazhao h2,
#dazhao h2 code {
    background-color: var(--header-span-color);
}
#dazhao h2,
#dazhao h2 a,
#dazhao h2 code,
#dazhao h2 strong {
    color: var(--bg-color);
}
#dazhao h1 {
    font-size: 1.5em;
}
#dazhao h2 {
    font-size: 1.3em;
}
#dazhao h3 {
    font-size: 1.3em;
}
#dazhao h4 {
    font-size: 1.2em;
}
#dazhao h5 {
    font-size: 1.2em;
}
#dazhao h6 {
    font-size: 1.2em;
}
#dazhao ul {
    list-style-type: disc;
    padding-left: 32px;
}
#dazhao em {
    padding: 0 3px 0 0;
}
#dazhao ul ul {
    list-style-type: square;
}
#dazhao ol {
    list-style-type: decimal;
}
#dazhao blockquote {
    display: block;
    font-size: 0.9em;
    border-left: 3px solid var(--primary-color);
    padding: 0.5em 1em;
    margin: 0;
    background: var(--block-bg-color);
}
#dazhao p code {
    color: var(--primary-color);
    font-size: 0.9em;
    font-weight: normal;
    word-wrap: break-word;
    padding: 2px 4px 2px;
    border-radius: 3px;
    margin: 2px;
    background-color: var(--block-bg-color);
    font-family: var(--monospace-font);
    word-break: break-all;
}
#dazhao img {
    max-width: 100%;
    max-width: 100%;
    height: auto;
    margin: 0 auto;
    display: block;
}
#dazhao table {
    display: table;
    text-align: justify;
    overflow-x: auto;
    border-collapse: collapse;
    margin: 1.4em auto;
    max-width: 100%;
    table-layout: fixed;
    text-align: left;
    overflow: auto;
    word-wrap: break-word;
    word-break: break-all;
}
#dazhao table th,
#dazhao table td {
    border: 1px solid #d9dfe4;
    padding: 9px 12px;
    font-size: 0.75em;
    line-height: 22px;
    vertical-align: top;
}
#dazhao table th {
    text-align: center;
    font-weight: bold;
    color: var(--primary-color);
    background: #f7f7f7;
}
#dazhao hr {
    margin-top: 20px;
    margin-bottom: 20px;
    border: 0;
    border-top: 2px solid #eef2f5;
    border-radius: 2px;
}
#dazhao pre {
    border-radius: 5px;
    line-height: 2;
    margin: 1em 0.5em;
    padding: .5em;
    box-shadow: rgba(0, 0, 0, 0.55) 0px 1px 5px;
}
#dazhao pre code {
    display: block;
    overflow-x: auto;
    margin: .5em;
    padding: 0;
    font-family: var(--monospace-font);
}
#dazhao .footnote {
    color: var(--primary-color);
}
#dazhao #footnotes p {
    display: flex;
    margin: 0;
    font-size: 0.9em;
}
#dazhao .footnote-num {
    display: inline;
    width: 10%;
}
#dazhao .footnote-txt {
    display: inline;
    width: 90%;
    word-wrap: break-word;
    word-break: break-all;
}
`
                },
                Symbol.toStringTag,
                { value: 'Module' }
            )
        ),
        y = Object.freeze(
            Object.defineProperty(
                {
                    __proto__: null,
                    default: `/*
 *     Typora Theme - Maize    /    Author - BEATREE
 *     https://github.com/BEATREE/typora-maize-theme
 */

:root {
    --bg-color: #fafafa;
    --text-color: #333333;
    --primary-color: #428bca;
}
#dazhao {
    font-family: var(--sans-serif-font);
    line-height: 1.75;
    font-size: 16px;
}
#dazhao p,
#dazhao pre {
    margin: 1em 0;
}
#dazhao h1,
#dazhao h2,
#dazhao h3,
#dazhao h4,
#dazhao h5,
#dazhao h6 {
    margin: 1.2em 0 1em;
    padding: 0px;
    font-weight: bold;
}
#dazhao h1 {
    font-size: 1.5em;
}
#dazhao h2::before {
    content: "";
    width: 20px;
    height: 30px;
    background-image: url(data:image/svg+xml;base64,PHN2ZyB2aWV3Qm94PSIwIDAgMTAwIDEwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIiB4bWxuczp4bGluaz0iaHR0cDovL3d3dy53My5vcmcvMTk5OS94bGluayIgdmVyc2lvbj0iMS4xIj4KICAgIDxnPgogICAgICAgIDxwYXRoIGQ9Im0zMy40NTIgNjIuMTQyUzY2LjA2MyAxNC45MzcgOTAuNDU2IDEwLjI4M2wxLjQyOSAxLjcxNFM3Mi41MzIgMjkuNTgyIDU4LjEzMyA0OC41ODNDNDMuMDg0IDY4LjQ0MiAzNi4wNTggODkuOTQ3IDMxLjg4IDg5LjcxNWMtNS42ODEtLjQxLTEyLjQyOS0zNy43MTYtMjMuMjg3LTMzLjI4Ny0yLjI4Ni0uNTcxIDMuOTEyLTkuNjE0IDEyLjU3Mi03LjU3MiA1LjQzIDEuMjgxIDEyLjI4NyAxMy4yODYgMTIuMjg3IDEzLjI4NnoiIGZpbGw9IiNmZmIxMWIiIC8+CiAgICA8L2c+Cjwvc3ZnPg==);
    background-repeat: no-repeat;
    background-size: 20px 20px;
    margin-right: 4px;
    background-position-y: 10px;
}
#dazhao h2 {
    font-size: 1.3em;
    display: flex;
    align-items: top;
}
#dazhao h2 span {
    font-weight: bold;
    color: #333;
    padding: 3px 10px 1px;
}
#dazhao h3 {
    font-size: 1.3em;
}
#dazhao h4 {
    font-size: 1.2em;
}
#dazhao h5 {
    font-size: 1.2em;
}
#dazhao h6 {
    font-size: 1.2em;
}
#dazhao ul,
#dazhao ol {
    margin-top: 8px;
    margin-bottom: 8px;
    padding-left: 32px;
    color: black;
}
#dazhao ul {
    list-style-type: disc;
}
#dazhao ul ul {
    list-style-type: square;
}
#dazhao ol {
    list-style-type: decimal;
}
#dazhao strong {
    color: #e49123;
    font-weight: bold;
}
#dazhao blockquote {
    margin: 0;
    padding: 10px 10px 10px 20px;
    font-size: 0.9em;
    background: #fff9f9;
    border-left: 3px solid #ffb11b;
    color: #6a737d;
    overflow: auto;
}
#dazhao a {
    word-wrap: break-word;
    text-decoration: none;
    font-weight: bold;
    color: #e49123;
    border-bottom: 1px solid #e49123;
}
#dazhao hr {
    height: 1px;
    padding: 0;
    border: none;
    text-align: center;
    background-image: linear-gradient(to right, rgba(231, 93, 109, 0.3), rgba(255, 159, 150, 0.75), rgba(255, 216, 181, 0.3));
}
#dazhao p code,
#dazhao span code,
#dazhao li code {
    font-family: var(--monospace-font);
    word-wrap: break-word;
    padding: 2px 4px;
    border-radius: 4px;
    margin: 0 2px;
    word-break: break-all;
    color: rgb(235, 76, 55);
    background-color: #f0f0f0;
    font-size: .8em;
}
#dazhao img {
    max-width: 100%;
    display: block;
    margin: 0 auto;
    width: 85%;
    border-radius: 5px;
    box-shadow: 0px 4px 12px #84a1a8;
    border: 0px;
}
#dazhao table {
    border-collapse: collapse;
    margin: 1.4em auto;
    max-width: 100%;
    table-layout: fixed;
    text-align: left;
    overflow: auto;
    display: table;
    word-wrap: break-word;
    word-break: break-all;
}
#dazhao table td,
#dazhao table th {
    font-size: 0.75em;
    padding: 9px 12px;
    line-height: 22px;
    color: #222;
    border: 1px solid rgb(255, 216, 181);
    vertical-align: top;
}
#dazhao table th {
    font-weight: bold;
    color: #ffb11b;
    background: #fff9f9;
}
#dazhao table tr:nth-child(2n) {
    background: #fff9f9;
}
#dazhao pre {
    border-radius: 5px;
    line-height: 2;
    margin: 1em 0.5em;
    padding: .5em;
    box-shadow: rgba(0, 0, 0, 0.55) 0px 1px 5px;
}
#dazhao pre code {
    display: block;
    overflow-x: auto;
    margin: .5em;
    padding: 0;
    font-family: var(--monospace-font);
}
#dazhao .footnote {
    font-weight: bold;
    color: #e49123;
}
#dazhao #footnotes p {
    display: flex;
    margin: 0;
    font-size: 0.9em;
}
#dazhao .footnote-num {
    display: inline;
    width: 10%;
}
#dazhao .footnote-txt {
    display: inline;
    width: 90%;
    word-wrap: break-word;
    word-break: break-all;
}
`
                },
                Symbol.toStringTag,
                { value: 'Module' }
            )
        ),
        u = Object.freeze(
            Object.defineProperty(
                {
                    __proto__: null,
                    default: `:root {
    --sans-serif-font: source-serif-pro, Georgia, Cambria, "Times New Roman", Times, serif;
    --monospace-font: Menlo, Monaco, Consolas, "liberation mono", "courier new", monospace;
}
#dazhao {
    font-family: var(--sans-serif-font);
    line-height: 1.75;
    font-size: 16px;
}
#dazhao * {
    box-sizing: border-box;
}
#dazhao h1,
#dazhao h2,
#dazhao h3,
#dazhao h4,
#dazhao h5,
#dazhao h6 {
    font-family: sohne, "Helvetica Neue", Helvetica, Arial, sans-serif;
    margin: 1em 0;
}
#dazhao h1 {
    font-size: 2em;
    font-weight: 700;
}
#dazhao h2,
#dazhao h3 {
    font-size: 1.3em;
    font-weight: 700;
}
#dazhao h4,
#dazhao h5,
#dazhao h6 {
    font-size: 1.2em;
    font-weight: 700;
}
#dazhao p {
    letter-spacing: -0.003em;
    margin: 1em 0;
}
#dazhao ul,
#dazhao ol {
    padding-left: 32px;
}
#dazhao li {
    margin-left: 0;
}
#dazhao img {
    max-width: 100%;
    height: auto;
    margin: 0 auto;
    display: block;
}
#dazhao table {
    border-collapse: collapse;
    font-size: 15px;
    margin: 1.4em auto;
    max-width: 100%;
    table-layout: fixed;
    text-align: left;
    width: 100%;
    word-wrap: break-word;
    word-break: break-all;
}
#dazhao table th {
    background: #ebeced;
    color: #191b1f;
    font-weight: 500;
}
#dazhao table td,
#dazhao table th {
    border: 1px solid #c4c7ce;
    height: 24px;
    line-height: 24px;
    padding: 3px 12px;
}
#dazhao blockquote {
    letter-spacing: -0.003em;
    border-left: 3px solid rgba(0, 0, 0, 0.84);
    padding-left: 20px;
    margin: 0 0 20px 0;
}
#dazhao p code {
    padding: 4px 6px;
    font-size: 0.78em;
    border-radius: 3px;
    font-family: var(--monospace-font);
    background-color: #f2f2f2;
}
#dazhao pre {
    line-height: 2;
    margin: 1em 0.5em;
    padding: 1em;
    background: #f9f9f9;
    border-radius: 4px;
    border: 1px solid #e5e5e5;
}
#dazhao pre code {
    display: block;
    overflow-x: auto;
    margin: .5em;
    padding: 0;
    font-family: var(--monospace-font);
    background: #f9f9f9;
}
#dazhao hr {
    border: none;
    border-top: 1px solid #c4c7ce;
    margin: 2em auto;
    max-width: 100%;
    width: 240px;
}
/* 链接 */
#dazhao a {
    word-wrap: break-word;
    color: #000000;
}
/* 脚注 */
#dazhao #footnotes ul {
    font-size: 0.9em;
    margin: 0;
    padding-left: 1.2em;
}
#dazhao #footnotes li {
    margin: 0 0 0 1.2em;
    word-wrap: break-word;
    word-break: break-all;
}
#dazhao .footnote {
    color: #000000;
}
`
                },
                Symbol.toStringTag,
                { value: 'Module' }
            )
        ),
        x = Object.freeze(
            Object.defineProperty(
                {
                    __proto__: null,
                    default: `/*
 *     Typora Theme - Orange Heart    /    Author - evgo2017
 *     https://github.com/evgo2017/typora-theme-orange-heart
 */

#dazhao {
    font-family: var(--sans-serif-font);
    line-height: 1.75;
    font-size: 16px;
}
#dazhao p,
#dazhao pre {
    margin: 1em 0;
}
#dazhao h1,
#dazhao h2,
#dazhao h3,
#dazhao h4,
#dazhao h5,
#dazhao h6 {
    margin: 1.2em 0 1em;
    padding: 0px;
    font-weight: bold;
}
#dazhao h1 {
    font-size: 1.5em;
}
#dazhao h2 {
    font-size: 1.3em;
    border-bottom: 2px solid rgb(239, 112, 96);
    display: flex;
}
#dazhao h2 span {
    display: inline-block;
    font-weight: bold;
    background: rgb(239, 112, 96);
    color: #ffffff;
    padding: 3px 10px 1px;
    border-top-right-radius: 3px;
    border-top-left-radius: 3px;
    margin-right: 3px;
}
#dazhao h2::after {
    content: "";
    border-bottom: 36px solid #efebe9;
    border-right: 20px solid transparent;
    align-self: flex-end;
    height: 0;
}
#dazhao h3 {
    font-size: 1.3em;
}
#dazhao h4 {
    font-size: 1.2em;
}
#dazhao h5 {
    font-size: 1.1em;
}
#dazhao h6 {
    font-size: 1em;
}
#dazhao ul,
#dazhao ol {
    margin-top: 8px;
    margin-bottom: 8px;
    padding-left: 25px;
    color: black;
}
#dazhao ul {
    list-style-type: disc;
}
#dazhao ul ul {
    list-style-type: square;
}
#dazhao ol {
    list-style-type: decimal;
}
#dazhao blockquote {
    margin: 0;
    display: block;
    font-size: 0.9em;
    overflow: auto;
    border-left: 3px solid rgb(239, 112, 96);
    color: #6a737d;
    padding: 10px 10px 10px 20px;
    margin-bottom: 20px;
    margin-top: 20px;
    background: #fff9f9;
}
#dazhao a {
    text-decoration: none;
    word-wrap: break-word;
    font-weight: bold;
    color: rgb(239, 112, 96);
    border-bottom: 1px solid rgb(239, 112, 96);
}
#dazhao p code,
#dazhao li code {
    font-size: 0.9em;
    word-wrap: break-word;
    padding: 2px 4px;
    border-radius: 4px;
    margin: 0 2px;
    color: rgb(239, 112, 96);
    background-color: rgba(27, 31, 35, 0.05);
    font-family: var(--monospace-font);
    word-break: break-all;
}
#dazhao img {
    max-width: 100%;
    height: auto;
    margin: 0 auto;
    display: block;
}
#dazhao span img {
    max-width: 100%;
    display: inline-block;
    border-right: 0px;
    border-left: 0px;
}
#dazhao table {
    border-collapse: collapse;
    margin: 1.4em auto;
    max-width: 100%;
    table-layout: fixed;
    text-align: left;
    overflow: auto;
    display: table;
    word-wrap: break-word;
    word-break: break-all;
}
#dazhao table td,
#dazhao table th {
    font-size: 0.75em;
    padding: 9px 12px;
    line-height: 22px;
    color: #222;
    border: 1px solid rgb(239, 112, 96);
    vertical-align: top;
}
#dazhao table th {
    font-weight: bold;
    background-color: #fff9f9;
    color: rgb(239, 112, 96);
}
#dazhao span code,
#dazhao li code {
    color: rgb(239, 112, 96);
}
#dazhao pre {
    border-radius: 5px;
    line-height: 2;
    margin: 1em 0.5em;
    padding: .5em;
    box-shadow: rgba(0, 0, 0, 0.55) 0px 1px 5px;
}
#dazhao pre code {
    display: block;
    margin: .5em;
    padding: 0;
    font-family: var(--monospace-font);
}
#dazhao .footnote {
    color: rgb(239, 112, 96);
}
#dazhao #footnotes p {
    display: flex;
    margin: 0;
    font-size: 0.9em;
}
#dazhao .footnote-num {
    display: inline;
    width: 10%;
}
#dazhao .footnote-txt {
    display: inline;
    width: 90%;
    word-wrap: break-word;
    word-break: break-all;
}
`
                },
                Symbol.toStringTag,
                { value: 'Module' }
            )
        ),
        j = Object.freeze(
            Object.defineProperty(
                {
                    __proto__: null,
                    default: `/*
 *     Typora Theme - Phycat    /    Author - sumruler
 *     https://github.com/sumruler/typora-theme-phycat
 */

:root {
    /* 标题后小图标，借鉴自思源笔记主题——Savor */
    --h3-r-graphic: url("data:image/svg+xml;utf8,<svg fill='rgba(74, 200, 141, 0.5)' height='28' viewBox='0 0 32 32' width='24' xmlns='http://www.w3.org/2000/svg'><path d='M4.571 25.143c-1.257 0-2.286 1.029-2.286 2.286s1.029 2.286 2.286 2.286 2.286-1.029 2.286-2.286-1.029-2.286-2.286-2.286zM4.571 18.286c-1.257 0-2.286 1.029-2.286 2.286s1.029 2.286 2.286 2.286 2.286-1.029 2.286-2.286-1.029-2.286-2.286-2.286zM11.429 25.143c-1.257 0-2.286 1.029-2.286 2.286s1.029 2.286 2.286 2.286 2.286-1.029 2.286-2.286-1.029-2.286-2.286-2.286z'/></svg>")
        no-repeat center;
    --h4-r-graphic: url("data:image/svg+xml;utf8,<svg fill='rgba(74, 200, 141, 0.5)' height='24' viewBox='0 0 32 32' width='24' xmlns='http://www.w3.org/2000/svg'><path d='M4.571 25.143c-1.257 0-2.286 1.029-2.286 2.286s1.029 2.286 2.286 2.286 2.286-1.029 2.286-2.286-1.029-2.286-2.286-2.286zM4.571 18.286c-1.257 0-2.286 1.029-2.286 2.286s1.029 2.286 2.286 2.286 2.286-1.029 2.286-2.286-1.029-2.286-2.286-2.286zM11.429 25.143c-1.257 0-2.286 1.029-2.286 2.286s1.029 2.286 2.286 2.286 2.286-1.029 2.286-2.286-1.029-2.286-2.286-2.286zM11.429 22.857c1.257 0 2.286-1.029 2.286-2.286s-1.029-2.286-2.286-2.286-2.286 1.029-2.286 2.286 1.029 2.286 2.286 2.286z'/></svg>")
        no-repeat center;
    --h5-r-graphic: url("data:image/svg+xml;utf8,<svg fill='rgba(74, 200, 141, 0.5)' height='24' viewBox='0 0 32 32' width='24' xmlns='http://www.w3.org/2000/svg'><path d='M4.571 18.286c-1.257 0-2.286 1.029-2.286 2.286s1.029 2.286 2.286 2.286 2.286-1.029 2.286-2.286-1.029-2.286-2.286-2.286zM11.429 22.857c1.257 0 2.286-1.029 2.286-2.286s-1.029-2.286-2.286-2.286-2.286 1.029-2.286 2.286 1.029 2.286 2.286 2.286zM4.571 25.143c-1.257 0-2.286 1.029-2.286 2.286s1.029 2.286 2.286 2.286 2.286-1.029 2.286-2.286-1.029-2.286-2.286-2.286zM11.429 25.143c-1.257 0-2.286 1.029-2.286 2.286s1.029 2.286 2.286 2.286 2.286-1.029 2.286-2.286-1.029-2.286-2.286-2.286zM4.571 11.429c-1.257 0-2.286 1.029-2.286 2.286s1.029 2.286 2.286 2.286 2.286-1.029 2.286-2.286-1.029-2.286-2.286-2.286z'/></svg>")
        no-repeat center;
    --h6-r-graphic: url("data:image/svg+xml;utf8,<svg fill='rgba(74, 200, 141, 0.5)' height='24' viewBox='0 0 32 32' width='24' xmlns='http://www.w3.org/2000/svg'><path d='M4.571 25.143c-1.257 0-2.286 1.029-2.286 2.286s1.029 2.286 2.286 2.286 2.286-1.029 2.286-2.286-1.029-2.286-2.286-2.286zM4.571 18.286c-1.257 0-2.286 1.029-2.286 2.286s1.029 2.286 2.286 2.286 2.286-1.029 2.286-2.286-1.029-2.286-2.286-2.286zM4.571 11.429c-1.257 0-2.286 1.029-2.286 2.286s1.029 2.286 2.286 2.286 2.286-1.029 2.286-2.286-1.029-2.286-2.286-2.286zM11.429 18.286c-1.257 0-2.286 1.029-2.286 2.286s1.029 2.286 2.286 2.286 2.286-1.029 2.286-2.286-1.029-2.286-2.286-2.286zM11.429 25.143c-1.257 0-2.286 1.029-2.286 2.286s1.029 2.286 2.286 2.286 2.286-1.029 2.286-2.286-1.029-2.286-2.286-2.286zM11.429 16c1.257 0 2.286-1.029 2.286-2.286s-1.029-2.286-2.286-2.286-2.286 1.029-2.286 2.286 1.029 2.286 2.286 2.286z'/></svg>")
        no-repeat center;

    /* 是否开启网格背景？1 是；0 否 */
    --bg-grid: 0;

    /* 主题颜色 */

    --head-title-color: #3db8bf;
    /* 标题主色 */
    --head-title-h2-color: #fff;
    --head-title-h2-background: linear-gradient(to right, #3db8d3, #80f7c4);
    /* 二级标题主色，因为二级标题是背景色的，所以单独设置 */

    --element-color: #3db8bf;
    /* 元素主色 */
    --element-color-deep: #089ba3;
    /* 元素深色 */
    --element-color-shallow: #7aeaf0;
    /* 元素浅色 */
    --element-color-so-shallow: #7aeaf077;
    /* 元素很浅色 */
    --element-color-soo-shallow: #7aeaf018;
    /* 元素非常浅色 */

    --element-color-linecode: #089ba3;
    /* 行内代码文字色 */
    --element-color-linecode-background: #7aeaf018;
    /* 行内代码背景色 */
}
#dazhao {
    font-size: 14px;
    font-family: var(--sans-serif-font);
    margin: 0 auto;
    padding: 15px;
    line-height: 1.75;
    color: #000;
    letter-spacing: 1.1px;
    word-break: break-word;
    word-wrap: break-word;
    text-align: left;
    background-image: linear-gradient(
            90deg,
            rgba(50, 0, 0, 0.05) calc(3% * var(--bg-grid)),
            rgba(0, 0, 0, 0) calc(3% * var(--bg-grid))
        ),
        linear-gradient(
            360deg,
            rgba(50, 0, 0, 0.05) calc(3% * var(--bg-grid)),
            rgba(0, 0, 0, 0) calc(3% * var(--bg-grid))
        );
    background-size: 20px 20px;
    background-position: center center;
}
#dazhao p {
    text-align: justify;
    color: #333;
    margin: 10px 10px;
    word-spacing: 2px;
}
#dazhao h3::after,
#dazhao h4::after,
#dazhao h5::after,
#dazhao h6::after {
    content: "";
    margin-left: 0.2em;
    height: 2em;
    width: 1.2em;
}
#dazhao h3::after {
    background: var(--h3-r-graphic);
    background-position-y: -2px;
}
#dazhao h4::after {
    background: var(--h4-r-graphic);
    background-position-y: -2px;
}
#dazhao h5::after {
    background: var(--h5-r-graphic);
    background-position-y: -1px;
}
#dazhao h6::after {
    background: var(--h6-r-graphic);
    background-position-y: -1px;
}
#dazhao h1 {
    text-align: center;
    font-weight: bold;
    font-size: 1.4em;
}
#dazhao h2 {
    color: var(--head-title-h2-color);
    font-size: 1.4em;
    line-height: 1.6;
    width: fit-content;
    font-weight: bold;
    margin: 20px 0 5px;
    padding: 1px 12.5px;
    border-radius: 4px;
    background: var(--head-title-h2-background);
    background-size: 200% 100%;
    background-position: 0% 0%;
    display: inline-block;
}
#dazhao h3,
h4,
h5,
h6 {
    font-weight: bold;
    display: flex;
    align-items: top;
}
#dazhao h3 {
    width: fit-content;
    margin: 20px 0 5px;
    font-size: 1.3em;
    padding-left: 10px;
    border-left: 5px solid var(--head-title-color);
}
#dazhao h3 span {
    border-bottom: 2px hidden var(--head-title-color);
}
#dazhao h4 {
    margin: 20px 0 5px;
    font-size: 1.15em;
}
#dazhao h4::before {
    content: "";
    margin-right: 7px;
    margin-top: 8px;
    background-color: var(--head-title-color);
    width: 10px;
    height: 10px;
    border-radius: 100%;
    border: var(--head-title-color) 1px solid;
}
#dazhao h5 {
    margin: 20px 0 5px;
    font-size: 1.1em;
}
#dazhao h5::before {
    content: "";
    margin-right: 7px;
    margin-top: 8px;
    display: inline-block;
    background-color: #ffffff;
    width: 10px;
    height: 10px;
    border-radius: 100%;
    border: var(--head-title-color) 2px solid;
}
#dazhao h6 {
    margin: 20px 0 5px;
    font-size: 1.1em;
}
#dazhao h6::before {
    content: "⁘";
    color: var(--head-title-color);
    margin-right: 7px;
}

#dazhao ol {
    margin-left: 2px;
    padding-left: 12px;
    margin-bottom: 0px;
    margin-top: 0px;
}

#dazhao ul {
    list-style-type: disc;
    margin-bottom: 0px;
    margin-top: 0px;
}

#dazhao ul ul {
    list-style-type: circle;
}

#dazhao ul ul ul {
    list-style-type: square;
}

#dazhao ol {
    padding-left: 27px;
    list-style-type: decimal;
}
#dazhao ol ol {
    list-style-type: lower-alpha;
}
#dazhao ol ol ol {
    list-style-type: lower-roman;
}

#dazhao li {
    color: #333;
    margin: 0px 6px;
    word-spacing: 2px;
    line-height: 2.5;
}

#dazhao li {
    position: relative;
}
#dazhao li > p {
    margin: 0;
}
#dazhao blockquote {
    font-size: 12px;
    margin-left: 12px;
    text-align: justify;
    padding: 12px;
    background: var(--element-color-soo-shallow);
    border: 0px solid var(--element-color);
    border-left-color: var(--element-color);
    border-left-width: 4px;
    border-radius: 4px;
    line-height: 26px;
}
#dazhao blockquote p {
    color: #000;
}
#dazhao a {
    color: #000;
    font-weight: bolder;
    text-decoration: none;
    border-bottom: 1px solid #3db8bf;
}

#dazhao strong {
    color: #000;
    font-weight: bold;
}
#dazhao em {
    font-style: italic;
    color: #000;
}
#dazhao del {
    text-decoration-color: var(--element-color-deep);
}
#dazhao hr {
    height: 1px;
    padding: 0;
    border: none;
    border-top: 2px solid var(--head-title-color);
}
#dazhao img {
    max-width: 90%;
    display: block;
    border-radius: 6px;
    margin: 10px auto;
    object-fit: contain;
}
#dazhao p code {
    padding: 3px 3px 1px;
    color: var(--element-color-linecode);
    background: var(--element-color-linecode-background);
    border-radius: 3px;
    font-family: var(--monospace-font);
    letter-spacing: 0.5px;
}
#dazhao li code {
    color: var(--element-color-linecode);
}
#dazhao pre {
    border-radius: 5px;
    line-height: 2;
    margin: 1em 0.5em;
    padding: 0.5em;
    box-shadow: rgba(0, 0, 0, 0.55) 0px 1px 5px;
}
#dazhao pre code {
    font-family: var(--monospace-font);
    display: block;
    overflow-x: auto;
    margin: 0.5em;
    padding: 0;
}
#dazhao table {
    border-collapse: collapse;
    margin: 1.4em auto;
    max-width: 100%;
    table-layout: fixed;
    text-align: left;
    overflow: auto;
    display: table;
    word-wrap: break-word;
    word-break: break-all;
}
#dazhao table td,
#dazhao table th {
    font-size: 10px;
    padding: 9px 12px;
    line-height: 22px;
    color: #222;
    border: 1px solid var(--element-color-deep);
    vertical-align: top;
}
#dazhao table th {
    font-weight: bold;
    background-color: var(--element-color-soo-shallow);
    color: var(--element-color-deep);
}

#dazhao .footnote {
    color: var(--primary-color);
}
#dazhao #footnotes p {
    display: flex;
    margin: 0;
    font-size: 0.9em;
}
#dazhao .footnote-num {
    display: inline;
    width: 10%;
}
#dazhao .footnote-txt {
    display: inline;
    width: 90%;
    word-wrap: break-word;
    word-break: break-all;
}
`
                },
                Symbol.toStringTag,
                { value: 'Module' }
            )
        ),
        k = Object.freeze(
            Object.defineProperty(
                {
                    __proto__: null,
                    default: `/*
 *     Typora Theme - Pie    /    Author - kevinzhao2233
 *     https://github.com/kevinzhao2233/typora-theme-pie
 */

:root {
    --mid-1: #ffffff;
    --mid-7: #8c8c8c;
    --mid-9: #434343;
    --mid-10: #262626;
    --main-1: #fff2f0;
    --main-4: #f27f79;
    --main-5: #e6514e;
    --main-6: #da282a;
}
#dazhao {
    font-family: var(--sans-serif-font);
    line-height: 1.75;
    color: var(--mid-10);
    letter-spacing: 0;
    font-size: 16px;
}
#dazhao p,
#dazhao pre {
    margin: 1em 0;
}
#dazhao p {
    word-spacing: 0.05rem;
    text-align: justify;
}
#dazhao a {
    word-wrap: break-word;
    color: var(--main-6);
    text-decoration: none;
    border-bottom: 1px solid var(--main-6);
    transition: border-bottom 0.2s;
    padding: 0 2px;
    font-weight: 500;
    text-decoration: none;
}
#dazhao h1,
#dazhao h2,
#dazhao h3,
#dazhao h4,
#dazhao h5,
#dazhao h6 {
    position: relative;
    margin: 1.2em 0 1em;
    padding: 0px;
    font-weight: bold;
    cursor: text;
}
#dazhao h2 a,
#dazhao h3 a {
    color: var(--mid-9);
}
#dazhao h1 {
    font-size: 1.5em;
    text-align: center;
}
#dazhao h1::after {
    display: block;
    width: 100px;
    height: 2px;
    margin: 0.2em auto 0;
    content: "";
    border-bottom: 2px dashed var(--main-6);
}
#dazhao h2 {
    padding-left: 6px;
    margin: 2em auto 1.4em;
    font-size: 1.3em;
    border-left: 6px solid var(--main-6);
}
#dazhao h3 {
    font-size: 1.2em;
}
#dazhao h3::before {
    display: inline-block;
    width: 6px;
    height: 6px;
    margin-right: 6px;
    margin-bottom: 0.18em;
    line-height: 1.43;
    vertical-align: middle;
    content: "";
    background-color: var(--main-5);
    border-radius: 50%;
}
#dazhao h4 {
    font-size: 1.2em;
}
#dazhao h4::before {
    display: inline-block;
    width: 6px;
    height: 2px;
    margin-right: 8px;
    margin-bottom: 0.18em;
    vertical-align: middle;
    content: "";
    background-color: var(--main-4);
}
#dazhao h5 {
    font-size: 1.2em;
}
#dazhao h6 {
    font-size: 1.2em;
    color: var(--mid-7);
}
#dazhao li > ol,
#dazhao li > ul {
    margin: 0;
}
#dazhao hr {
    box-sizing: content-box;
    width: 100%;
    height: 1px;
    padding: 0;
    margin: 46px auto 64px;
    overflow: hidden;
    background-color: var(--main-4);
    border: 0;
}
#dazhao blockquote {
    position: relative;
    padding: 24px 16px 12px;
    margin: 24px 0 36px;
    font-size: 1em;
    font-style: normal;
    line-height: 1.6;
    color: var(--mid-7);
    text-indent: 0;
    border: none;
    border-left: 2px solid var(--main-6);
}
#dazhao blockquote blockquote {
    padding-right: 0;
}
#dazhao blockquote a {
    color: var(--mid-7);
}
#dazhao blockquote::before {
    position: absolute;
    top: 0;
    left: 12px;
    font-family: Arial, serif;
    font-size: 2em;
    font-weight: 700;
    line-height: 1em;
    color: var(--main-6);
    content: "“";
}
#dazhao table {
    border-collapse: collapse;
    margin: 1.4em auto;
    max-width: 100%;
    table-layout: fixed;
    text-align: left;
    overflow: auto;
    display: table;
    word-wrap: break-word;
    word-break: break-all;
}
#dazhao table td,
#dazhao table th {
    font-size: 0.75em;
    padding: 9px 12px;
    line-height: 22px;
    vertical-align: top;
    border: 1px solid var(--main-4);
}
#dazhao table th {
    font-weight: bold;
    color: var(--main-6);
    background-color: var(--main-1);
}
#dazhao strong {
    padding: 0 1px;
}
#dazhao em {
    padding: 0 5px 0 2px;
}
#dazhao p code {
    padding: 2px 4px 1px;
    margin: 0 2px;
    font-family: var(--monospace-font);
    font-size: 0.92rem;
    color: var(--main-5);
    background-color: var(--main-1);
    border-radius: 3px;
}
#dazhao p code {
    vertical-align: 0.5px;
}
#dazhao .footnote {
    color: var(--main-5);
    background-color: var(--main-1);
}
#dazhao img {
    max-width: 100%;
    display: block;
    margin: 0 auto;
    border-radius: 4px;
}
#dazhao pre {
    border-radius: 5px;
    line-height: 2;
    margin: 1em 0.5em;
    padding: .5em;
    box-shadow: rgba(0, 0, 0, 0.55) 0px 1px 5px;
}
#dazhao pre code {
    display: block;
    overflow-x: auto;
    margin: .5em;
    padding: 0;
    font-family: var(--monospace-font);
}
#dazhao .footnote {
    color: rgb(239, 112, 96);
}
#dazhao #footnotes p {
    display: flex;
    margin: 0;
    font-size: 0.9em;
}
#dazhao .footnote-num {
    display: inline;
    width: 10%;
}
#dazhao .footnote-txt {
    display: inline;
    width: 90%;
    word-wrap: break-word;
    word-break: break-all;
}
`
                },
                Symbol.toStringTag,
                { value: 'Module' }
            )
        ),
        v = Object.freeze(
            Object.defineProperty(
                {
                    __proto__: null,
                    default: `/*
 *     Typora Theme - Purple    /    Author - hliu202
 *     https://github.com/hliu202/typora-purple-theme
 */

:root {
    --title-color: #8064a9;
    --text-color: #444444;
    --link-color: #2aa899;
    --code-color: #745fb5;
    --shadow-color: #eee;
    --border-quote: rgba(116, 95, 181, 0.2);
    --border: #e7e7e7;
    --link-bottom: #bbb;
    --shadow: 3px 3px 10px var(--shadow-color);
    --inline-code-bg: #f4f2f9;
    --header-weight: normal;
}
#dazhao {
    font-family: var(--sans-serif-font);
    color: var(--text-color);
    line-height: 1.75;
    font-size: 16px;
}
#dazhao a {
    word-wrap: break-word;
    border-bottom: 1px solid var(--link-bottom);
    color: var(--link-color);
    text-decoration: none;
}
#dazhao h1,
#dazhao h2,
#dazhao h3,
#dazhao h4,
#dazhao h5,
#dazhao h6 {
    margin: 1.2em 0 1em;
    padding: 0px;
    font-weight: var(--header-weight);
    color: var(--title-color);
    font-family: var(--sans-serif-font);
}
#dazhao h1 {
    text-align: center;
}
#dazhao h1::after {
    content: "";
    display: block;
    margin: 0.2em auto 0;
    width: 6em;
    height: 2px;
    border-bottom: 2px solid var(--title-color);
}
#dazhao h2 {
    padding-left: 0.4em;
    border-left: 0.4em solid var(--title-color);
    border-bottom: 1px solid var(--title-color);
}
#dazhao h1 {
    font-size: 1.5em;
}
#dazhao h2 {
    font-size: 1.3em;
}
#dazhao h3 {
    font-size: 1.2em;
}
#dazhao h4 {
    font-size: 1.2em;
}
#dazhao h5 {
    font-size: 1.2em;
}
#dazhao h6 {
    font-size: 1.2em;
}
#dazhao p,
#dazhao ul,
#dazhao ol {
    margin: 1em 0.8em;
}
#dazhao hr {
    margin: 1.5em auto;
    border-top: 1px solid var(--border);
}
#dazhao li > ol,
#dazhao li > ul {
    margin: 0 0;
}
#dazhao ul,
#dazhao ol {
    padding-left: 2em;
}
#dazhao ol li,
#dazhao ul li {
    padding-left: 0.1em;
}
#dazhao blockquote {
    margin: 0;
    border-left: 0.3em solid var(--border-quote);
    padding-left: 1em;
}
#dazhao table {
    border-collapse: collapse;
    margin: 1.4em auto;
    max-width: 100%;
    table-layout: fixed;
    text-align: left;
    overflow: auto;
    display: table;
    word-wrap: break-word;
    word-break: break-all;
}
#dazhao table td,
#dazhao table th {
    font-size: 0.75em;
    padding: 9px 12px;
    line-height: 22px;
    color: #222;
    border: 1px solid var(--border-quote);
    vertical-align: top;
}
#dazhao table th {
    font-weight: bold;
    color: var(--title-color);
    background-color: var(--inline-code-bg);
}
#dazhao strong {
    padding: 0 2px;
    font-weight: bold;
}
#dazhao p code {
    padding: 2px 4px;
    border-radius: 0.3em;
    font-family: var(--monospace-font);
    font-size: 0.9em;
    color: var(--code-color);
    background-color: var(--inline-code-bg);
    margin: 0 2px;
}
#dazhao img {
    max-width: 100%;
    height: auto;
    margin: 0 auto;
    display: block;
}
#dazhao pre {
    border-radius: 5px;
    line-height: 2;
    margin: 1em 0.5em;
    padding: .5em;
    box-shadow: rgba(0, 0, 0, 0.55) 0px 1px 5px;
}
#dazhao pre code {
    display: block;
    overflow-x: auto;
    margin: .5em;
    padding: 0;
    font-family: var(--monospace-font);
}
#dazhao .footnote {
    color: var(--code-color);
    background-color: var(--inline-code-bg);
}
#dazhao #footnotes p {
    display: flex;
    margin: 0;
    font-size: 0.9em;
}
#dazhao .footnote-num {
    display: inline;
    width: 10%;
}
#dazhao .footnote-txt {
    display: inline;
    width: 90%;
    word-wrap: break-word;
    word-break: break-all;
}
`
                },
                Symbol.toStringTag,
                { value: 'Module' }
            )
        ),
        z = Object.freeze(
            Object.defineProperty(
                {
                    __proto__: null,
                    default: `/*
 *     Typora Theme - Rainbow    /    Author - thezbm
 *     https://github.com/thezbm/typora-theme-rainbow
 */

:root {
    --h-border-color: rgb(255, 191, 191);
    --h-bg-color: rgb(255, 232, 232);
    --table-border-color: rgb(255, 235, 211);
    --th-bg-color: rgb(255, 243, 228);
    --tr-bg-color: rgb(255, 249, 242);
    --code-bg-color: rgb(247, 247, 247);
    --block-shadow: 0.15em 0.15em 0.5em rgb(150, 150, 150);
}
#dazhao {
    font-family: var(--sans-serif-font);
    line-height: 1.75;
    font-size: 16px;
}
#dazhao p,
#dazhao pre {
    margin: 1em 0;
}
#dazhao h1,
#dazhao h2,
#dazhao h3,
#dazhao h4,
#dazhao h5,
#dazhao h6 {
    margin: 1.2em 0 1em;
    padding: 0px;
    font-weight: bold;
}
#dazhao h1 {
    font-size: 1.5em;
    text-align: center;
    text-shadow: 0.15em 0.15em 0.3em rgb(187, 187, 187);
}
#dazhao h2 {
    font-size: 1.3em;
    background-color: var(--h-bg-color);
    padding-left: 1em;
    padding-right: 1em;
    border-left: 0.5em solid var(--h-border-color);
    border-radius: 0.4em;
    display: inline-block;
}
#dazhao h3 {
    font-size: 1.3em;
    text-decoration: underline double var(--h-border-color);
    -webkit-text-decoration: underline double var(--h-border-color);
    text-decoration-thickness: 0.15em;
}
#dazhao h4 {
    font-size: 1.2em;
    text-decoration: underline dotted var(--h-border-color);
    -webkit-text-decoration: underline dotted var(--h-border-color);
    text-decoration-thickness: 0.2em;
}
#dazhao table {
    border-collapse: collapse;
    border: 0.25em solid var(--table-border-color);
    margin: 1.4em auto;
    max-width: 100%;
    table-layout: fixed;
    text-align: left;
    overflow: auto;
    display: table;
    word-wrap: break-word;
    word-break: break-all;
}
#dazhao table th {
    background-color: var(--th-bg-color);
}
#dazhao table th,
#dazhao table td {
    font-size: 0.75em;
    text-align: center;
    border: 0.13em dashed var(--table-border-color);
    padding: 0.5em;
    padding: 9px 12px;
    line-height: 22px;
    vertical-align: top;
}
#dazhao table tr:nth-child(even) {
    background-color: var(--tr-bg-color);
}
#dazhao blockquote {
    font-size: 0.9em;
    margin: 0 1em;
    color: rgb(102, 102, 102);
    border-left: 0.25em solid rgb(169, 202, 255);
    padding: 0.5em 1em 0.6em 1em;
}
#dazhao blockquote::before {
    display: block;
    height: 2em;
    width: 1.5em;
    content: "🌈";
    font-size: 1.2em;
}
#dazhao blockquote p {
    margin: 0;
}
#dazhao hr {
    margin-top: 2em;
    margin-bottom: 2em;
    background-color: rgb(226, 226, 226);
    height: 0.13em;
    border: 0;
}
#dazhao pre {
    line-height: 2;
    padding: .5em;
    border-radius: 0.4em;
    box-shadow: var(--block-shadow);
}
#dazhao pre code {
    display: block;
    overflow-x: auto;
    margin: .5em;
    padding: 0;
    font-family: var(--monospace-font);
}
#dazhao p code {
    font-family: var(--monospace-font);
    margin-left: 0.25em;
    margin-right: 0.25em;
    padding: 0.05em 0.3em;
    background-color: var(--code-bg-color);
    border-radius: 0.4em;
    box-shadow: 0.13em 0.13em 0.26em rgb(197, 197, 197);
    font-size: 0.9em;
}
#dazhao a {
    word-wrap: break-word;
    color: rgb(31, 117, 255);
}
#dazhao img {
    max-width: 100%;
    height: auto;
    margin: 0 auto;
    display: block;
    border-radius: 5px;
    box-shadow: var(--block-shadow);
}
#dazhao .footnote {
    color: rgb(31, 117, 255);
}
#dazhao #footnotes p {
    display: flex;
    margin: 0;
    font-size: 0.9em;
}
#dazhao .footnote-num {
    display: inline;
    width: 10%;
}
#dazhao .footnote-txt {
    display: inline;
    width: 90%;
    word-wrap: break-word;
    word-break: break-all;
}
`
                },
                Symbol.toStringTag,
                { value: 'Module' }
            )
        ),
        _ = Object.freeze(
            Object.defineProperty(
                {
                    __proto__: null,
                    default: `#dazhao {
    font-family: var(--sans-serif-font);
    line-height: 1.75;
}
#dazhao * {
    box-sizing: border-box;
}
#dazhao h1,
#dazhao h2,
#dazhao h3,
#dazhao h4,
#dazhao h5,
#dazhao h6,
#dazhao p,
#dazhao pre {
    margin: 1em 0;
}
#dazhao h1,
#dazhao h2,
#dazhao h3,
#dazhao h4,
#dazhao h5,
#dazhao h6 {
    font-size: 17px;
    line-height: 30px;
    margin-top: 20px;
    margin-bottom: 12px;
    position: relative;
}
#dazhao h1:before,
#dazhao h2:before,
#dazhao h3:before,
#dazhao h4:before,
#dazhao h5:before,
#dazhao h6:before {
    content: "";
    display: inline-block;
    vertical-align: 1px;
    width: 10px;
    height: 26px;
    margin-right: 6px;
    background-image: url(data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxMCIgaGVpZ2h0PSIyNiIgdmlld0JveD0iMCAwIDEwIDI2IiBmaWxsPSJub25lIj4KICA8cGF0aCBkPSJNOS41IDYuNTY2NTlMNC40OTk5NCAxOS40MzI2TDAgMTkuNDMyNkw1LjAwMDA2IDYuNTY2NTlMOS41IDYuNTY2NTlaIiBmaWxsPSIjRkY0MDNBIi8+Cjwvc3ZnPgo=);
    background-repeat: no-repeat;
    background-size: cover;
    background-position-y: 8px;
}
#dazhao ul,
#dazhao ol {
    padding-left: 1.2em;
}
#dazhao li {
    margin-left: 1.2em;
}
#dazhao img {
    max-width: 100%;
    height: auto;
    margin: 0 auto;
    display: block;
}
#dazhao table {
    margin-left: auto;
    margin-right: auto;
    border-collapse: collapse;
    table-layout: fixed;
    overflow: auto;
    border-spacing: 0;
    font-size: 1em;
    word-wrap: break-word;
    word-break: break-all;
}
#dazhao table td,
#dazhao table th {
    height: 40px;
    padding: 9px 12px;
    line-height: 22px;
    color: #222;
    min-width: 88px;
    border: 1px solid #d8d8d8;
    vertical-align: top;
}
#dazhao blockquote {
    margin: 0;
    margin-bottom: 20px;
    padding: 0 16px;
    position: relative;
    color: #999;
    text-align: justify;
}
#dazhao blockquote:before {
    content: " ";
    left: 0;
    position: absolute;
    width: 2px;
    height: 100%;
    background: #f2f2f2;
}
#dazhao p code {
    font-family: var(--monospace-font);
    color: #1e6bb8;
}
/* 代码块 */
#dazhao pre {
    border-radius: 3px;
    border: 1px solid #e8e8e8;
    line-height: 2;
    margin: 1em 0.5em;
    padding: .5em;
}
#dazhao pre code {
    font-family: var(--monospace-font);
    display: block;
    overflow-x: auto;
    margin: .5em;
    padding: 0;
}
#dazhao hr {
    width: 100%;
    height: 1px;
    background-color: #e8e8e8;
    border: none;
    margin: 20px 0;
}
/* 链接 */
#dazhao a {
    word-wrap: break-word;
    color: #0069c2;
}
#dazhao strong {
    font-weight: 700;
    color: #18181b;
}
#dazhao em {
    font-style: italic;
    color: #52525b;
}
/* 脚注 */
#dazhao #footnotes ul {
    font-size: 0.9em;
    margin: 0;
    padding-left: 1.2em;
}
#dazhao #footnotes li {
    margin: 0 0 0 1.2em;
    word-wrap: break-word;
    word-break: break-all;
}
#dazhao .footnote {
    color: #0069c2;
}
`
                },
                Symbol.toStringTag,
                { value: 'Module' }
            )
        ),
        M = Object.freeze(
            Object.defineProperty(
                {
                    __proto__: null,
                    default: `#dazhao {
    font-family: var(--sans-serif-font);
    line-height: 1.75;
    font-size: 16px;
}
#dazhao * {
    box-sizing: border-box;
}
#dazhao h1,
#dazhao h2,
#dazhao h3,
#dazhao h4,
#dazhao h5,
#dazhao h6,
#dazhao p,
#dazhao pre {
    margin: 1em 0;
}
#dazhao h1,
#dazhao h2 {
    clear: left;
    font-size: 1.2em;
    font-weight: 600;
    line-height: 1.5;
    margin-bottom: 1.16667em;
    margin-top: 2.33333em;
}
#dazhao h3,
#dazhao h4,
#dazhao h5,
#dazhao h6 {
    clear: left;
    font-size: 1.1em;
    font-weight: 600;
    line-height: 1.5;
    margin-bottom: 1.27273em;
    margin-top: 1.90909em;
}
#dazhao ul,
#dazhao ol {
    padding-left: 1.2em;
}
#dazhao li {
    margin-left: 1.2em;
}
#dazhao img {
    max-width: 100%;
    height: auto;
    margin: 0 auto;
    display: block;
}
#dazhao table {
    border-collapse: collapse;
    font-size: 15px;
    margin: 1.4em auto;
    max-width: 100%;
    table-layout: fixed;
    text-align: left;
    width: 100%;
    word-wrap: break-word;
    word-break: break-all;
}
#dazhao table th {
    background: #ebeced;
    color: #191b1f;
    font-weight: 500;
}
#dazhao table td,
#dazhao table th {
    border: 1px solid #c4c7ce;
    height: 24px;
    line-height: 24px;
    padding: 3px 12px;
}
#dazhao blockquote {
    border-left: 3px solid #c4c7ce;
    margin: 1.5em 0;
    padding: 0 0 1em 1em;
    color: #535861;
}
#dazhao code {
    margin: 0px 2px;
    padding: 3px 4px;
    border-radius: 3px;
    font-family: var(--monospace-font);
    background-color: rgb(246, 246, 246);
}
#dazhao pre {
    word-wrap: normal;
    background: #f8f8fa;
    border-radius: 4px;
    line-height: 2;
    margin: 1em 0.5em;
    padding: .5em;
    white-space: pre;
    word-break: normal;
}
#dazhao pre code {
    display: block;
    overflow-x: auto;
    margin: .5em;
    padding: 0;
}
#dazhao hr {
    border: none;
    border-top: 1px solid #c4c7ce;
    margin: 2em auto;
    max-width: 100%;
    width: 240px;
}
/* 链接 */
#dazhao a {
    word-wrap: break-word;
    color: #0069c2;
}
#dazhao strong {
    font-weight: 700;
    color: #18181b;
}
#dazhao em {
    font-style: italic;
    color: #52525b;
}
/* 脚注 */
#dazhao #footnotes ul {
    font-size: 0.9em;
    margin: 0;
    padding-left: 1.2em;
}
#dazhao #footnotes li {
    margin: 0 0 0 1.2em;
    word-wrap: break-word;
    word-break: break-all;
}
#dazhao .footnote {
    color: #0069c2;
}
`
                },
                Symbol.toStringTag,
                { value: 'Module' }
            )
        ),
        T = Object.freeze(
            Object.defineProperty(
                {
                    __proto__: null,
                    default:
                        'pre{background:#282c34}pre code.hljs{display:block;overflow-x:auto;padding:1em}code.hljs{padding:3px 5px}.hljs{color:#abb2bf;background:#282c34}.hljs-comment,.hljs-quote{color:#5c6370;font-style:italic}.hljs-doctag,.hljs-formula,.hljs-keyword{color:#c678dd}.hljs-deletion,.hljs-name,.hljs-section,.hljs-selector-tag,.hljs-subst{color:#e06c75}.hljs-literal{color:#56b6c2}.hljs-addition,.hljs-attribute,.hljs-meta .hljs-string,.hljs-regexp,.hljs-string{color:#98c379}.hljs-attr,.hljs-number,.hljs-selector-attr,.hljs-selector-class,.hljs-selector-pseudo,.hljs-template-variable,.hljs-type,.hljs-variable{color:#d19a66}.hljs-bullet,.hljs-link,.hljs-meta,.hljs-selector-id,.hljs-symbol,.hljs-title{color:#61aeee}.hljs-built_in,.hljs-class .hljs-title,.hljs-title.class_{color:#e6c07b}.hljs-emphasis{font-style:italic}.hljs-strong{font-weight:700}.hljs-link{text-decoration:underline}'
                },
                Symbol.toStringTag,
                { value: 'Module' }
            )
        ),
        O = Object.freeze(
            Object.defineProperty(
                {
                    __proto__: null,
                    default:
                        'pre{background:#fafafa}pre code.hljs{display:block;overflow-x:auto;padding:1em}code.hljs{padding:3px 5px}.hljs{color:#383a42;background:#fafafa}.hljs-comment,.hljs-quote{color:#a0a1a7;font-style:italic}.hljs-doctag,.hljs-formula,.hljs-keyword{color:#a626a4}.hljs-deletion,.hljs-name,.hljs-section,.hljs-selector-tag,.hljs-subst{color:#e45649}.hljs-literal{color:#0184bb}.hljs-addition,.hljs-attribute,.hljs-meta .hljs-string,.hljs-regexp,.hljs-string{color:#50a14f}.hljs-attr,.hljs-number,.hljs-selector-attr,.hljs-selector-class,.hljs-selector-pseudo,.hljs-template-variable,.hljs-type,.hljs-variable{color:#986801}.hljs-bullet,.hljs-link,.hljs-meta,.hljs-selector-id,.hljs-symbol,.hljs-title{color:#4078f2}.hljs-built_in,.hljs-class .hljs-title,.hljs-title.class_{color:#c18401}.hljs-emphasis{font-style:italic}.hljs-strong{font-weight:700}.hljs-link{text-decoration:underline}'
                },
                Symbol.toStringTag,
                { value: 'Module' }
            )
        ),
        S = Object.freeze(
            Object.defineProperty(
                {
                    __proto__: null,
                    default: `pre{background:#282936}
/*!
  Theme: Dracula
  Author: Mike Barkmin (http://github.com/mikebarkmin) based on Dracula Theme (http://github.com/dracula)
  License: ~ MIT (or more permissive) [via base16-schemes-source]
  Maintainer: @highlightjs/core-team
  Version: 2021.09.0
*/pre code.hljs{display:block;overflow-x:auto;padding:1em}code.hljs{padding:3px 5px}.hljs{color:#e9e9f4;background:#282936}.hljs ::selection,.hljs::selection{background-color:#4d4f68;color:#e9e9f4}.hljs-comment{color:#626483}.hljs-tag{color:#62d6e8}.hljs-operator,.hljs-punctuation,.hljs-subst{color:#e9e9f4}.hljs-operator{opacity:.7}.hljs-bullet,.hljs-deletion,.hljs-name,.hljs-selector-tag,.hljs-template-variable,.hljs-variable{color:#ea51b2}.hljs-attr,.hljs-link,.hljs-literal,.hljs-number,.hljs-symbol,.hljs-variable.constant_{color:#b45bcf}.hljs-class .hljs-title,.hljs-title,.hljs-title.class_{color:#00f769}.hljs-strong{font-weight:700;color:#00f769}.hljs-addition,.hljs-code,.hljs-string,.hljs-title.class_.inherited__{color:#ebff87}.hljs-built_in,.hljs-doctag,.hljs-keyword.hljs-atrule,.hljs-quote,.hljs-regexp{color:#a1efe4}.hljs-attribute,.hljs-function .hljs-title,.hljs-section,.hljs-title.function_,.ruby .hljs-property{color:#62d6e8}.diff .hljs-meta,.hljs-keyword,.hljs-template-tag,.hljs-type{color:#b45bcf}.hljs-emphasis{color:#b45bcf;font-style:italic}.hljs-meta,.hljs-meta .hljs-keyword,.hljs-meta .hljs-string{color:#00f769}.hljs-meta .hljs-keyword,.hljs-meta-keyword{font-weight:700}`
                },
                Symbol.toStringTag,
                { value: 'Module' }
            )
        ),
        I = Object.freeze(
            Object.defineProperty(
                {
                    __proto__: null,
                    default: `pre{background:#0d1117}pre code.hljs{display:block;overflow-x:auto;padding:1em}code.hljs{padding:3px 5px}/*!
  Theme: GitHub Dark
  Description: Dark theme as seen on github.com
  Author: github.com
  Maintainer: @Hirse
  Updated: 2021-05-15

  Outdated base version: https://github.com/primer/github-syntax-dark
  Current colors taken from GitHub's CSS
*/.hljs{color:#c9d1d9;background:#0d1117}.hljs-doctag,.hljs-keyword,.hljs-meta .hljs-keyword,.hljs-template-tag,.hljs-template-variable,.hljs-type,.hljs-variable.language_{color:#ff7b72}.hljs-title,.hljs-title.class_,.hljs-title.class_.inherited__,.hljs-title.function_{color:#d2a8ff}.hljs-attr,.hljs-attribute,.hljs-literal,.hljs-meta,.hljs-number,.hljs-operator,.hljs-selector-attr,.hljs-selector-class,.hljs-selector-id,.hljs-variable{color:#79c0ff}.hljs-meta .hljs-string,.hljs-regexp,.hljs-string{color:#a5d6ff}.hljs-built_in,.hljs-symbol{color:#ffa657}.hljs-code,.hljs-comment,.hljs-formula{color:#8b949e}.hljs-name,.hljs-quote,.hljs-selector-pseudo,.hljs-selector-tag{color:#7ee787}.hljs-subst{color:#c9d1d9}.hljs-section{color:#1f6feb;font-weight:700}.hljs-bullet{color:#f2cc60}.hljs-emphasis{color:#c9d1d9;font-style:italic}.hljs-strong{color:#c9d1d9;font-weight:700}.hljs-addition{color:#aff5b4;background-color:#033a16}.hljs-deletion{color:#ffdcd7;background-color:#67060c}`
                },
                Symbol.toStringTag,
                { value: 'Module' }
            )
        ),
        P = Object.freeze(
            Object.defineProperty(
                {
                    __proto__: null,
                    default: `pre{background:#fff}pre code.hljs{display:block;overflow-x:auto;padding:1em}code.hljs{padding:3px 5px}/*!
  Theme: GitHub
  Description: Light theme as seen on github.com
  Author: github.com
  Maintainer: @Hirse
  Updated: 2021-05-15

  Outdated base version: https://github.com/primer/github-syntax-light
  Current colors taken from GitHub's CSS
*/.hljs{color:#24292e;background:#fff}.hljs-doctag,.hljs-keyword,.hljs-meta .hljs-keyword,.hljs-template-tag,.hljs-template-variable,.hljs-type,.hljs-variable.language_{color:#d73a49}.hljs-title,.hljs-title.class_,.hljs-title.class_.inherited__,.hljs-title.function_{color:#6f42c1}.hljs-attr,.hljs-attribute,.hljs-literal,.hljs-meta,.hljs-number,.hljs-operator,.hljs-selector-attr,.hljs-selector-class,.hljs-selector-id,.hljs-variable{color:#005cc5}.hljs-meta .hljs-string,.hljs-regexp,.hljs-string{color:#032f62}.hljs-built_in,.hljs-symbol{color:#e36209}.hljs-code,.hljs-comment,.hljs-formula{color:#6a737d}.hljs-name,.hljs-quote,.hljs-selector-pseudo,.hljs-selector-tag{color:#22863a}.hljs-subst{color:#24292e}.hljs-section{color:#005cc5;font-weight:700}.hljs-bullet{color:#735c0f}.hljs-emphasis{color:#24292e;font-style:italic}.hljs-strong{color:#24292e;font-weight:700}.hljs-addition{color:#22863a;background-color:#f0fff4}.hljs-deletion{color:#b31d28;background-color:#ffeef0}
`
                },
                Symbol.toStringTag,
                { value: 'Module' }
            )
        ),
        D = Object.freeze(
            Object.defineProperty(
                {
                    __proto__: null,
                    default:
                        'pre{background:#272822}pre code.hljs{display:block;overflow-x:auto;padding:1em}code.hljs{padding:3px 5px}.hljs{background:#272822;color:#ddd}.hljs-keyword,.hljs-literal,.hljs-name,.hljs-number,.hljs-selector-tag,.hljs-strong,.hljs-tag{color:#f92672}.hljs-code{color:#66d9ef}.hljs-attr,.hljs-attribute,.hljs-link,.hljs-regexp,.hljs-symbol{color:#bf79db}.hljs-addition,.hljs-built_in,.hljs-bullet,.hljs-emphasis,.hljs-section,.hljs-selector-attr,.hljs-selector-pseudo,.hljs-string,.hljs-subst,.hljs-template-tag,.hljs-template-variable,.hljs-title,.hljs-type,.hljs-variable{color:#a6e22e}.hljs-class .hljs-title,.hljs-title.class_{color:#fff}.hljs-comment,.hljs-deletion,.hljs-meta,.hljs-quote{color:#75715e}.hljs-doctag,.hljs-keyword,.hljs-literal,.hljs-section,.hljs-selector-id,.hljs-selector-tag,.hljs-title,.hljs-type{font-weight:700}'
                },
                Symbol.toStringTag,
                { value: 'Module' }
            )
        ),
        N = Object.freeze(
            Object.defineProperty(
                {
                    __proto__: null,
                    default: `pre{background:#002b36}
/*!
  Theme: Solarized Dark
  Author: Ethan Schoonover (modified by aramisgithub)
  License: ~ MIT (or more permissive) [via base16-schemes-source]
  Maintainer: @highlightjs/core-team
  Version: 2021.09.0
*/pre code.hljs{display:block;overflow-x:auto;padding:1em}code.hljs{padding:3px 5px}.hljs{color:#93a1a1;background:#002b36}.hljs ::selection,.hljs::selection{background-color:#586e75;color:#93a1a1}.hljs-comment{color:#657b83}.hljs-tag{color:#839496}.hljs-operator,.hljs-punctuation,.hljs-subst{color:#93a1a1}.hljs-operator{opacity:.7}.hljs-bullet,.hljs-deletion,.hljs-name,.hljs-selector-tag,.hljs-template-variable,.hljs-variable{color:#dc322f}.hljs-attr,.hljs-link,.hljs-literal,.hljs-number,.hljs-symbol,.hljs-variable.constant_{color:#cb4b16}.hljs-class .hljs-title,.hljs-title,.hljs-title.class_{color:#b58900}.hljs-strong{font-weight:700;color:#b58900}.hljs-addition,.hljs-code,.hljs-string,.hljs-title.class_.inherited__{color:#859900}.hljs-built_in,.hljs-doctag,.hljs-keyword.hljs-atrule,.hljs-quote,.hljs-regexp{color:#2aa198}.hljs-attribute,.hljs-function .hljs-title,.hljs-section,.hljs-title.function_,.ruby .hljs-property{color:#268bd2}.diff .hljs-meta,.hljs-keyword,.hljs-template-tag,.hljs-type{color:#6c71c4}.hljs-emphasis{color:#6c71c4;font-style:italic}.hljs-meta,.hljs-meta .hljs-keyword,.hljs-meta .hljs-string{color:#d33682}.hljs-meta .hljs-keyword,.hljs-meta-keyword{font-weight:700}`
                },
                Symbol.toStringTag,
                { value: 'Module' }
            )
        ),
        A = Object.freeze(
            Object.defineProperty(
                {
                    __proto__: null,
                    default: `pre{background:#fdf6e3}
/*!
  Theme: Solarized Light
  Author: Ethan Schoonover (modified by aramisgithub)
  License: ~ MIT (or more permissive) [via base16-schemes-source]
  Maintainer: @highlightjs/core-team
  Version: 2021.09.0
*/pre code.hljs{display:block;overflow-x:auto;padding:1em}code.hljs{padding:3px 5px}.hljs{color:#586e75;background:#fdf6e3}.hljs ::selection,.hljs::selection{background-color:#93a1a1;color:#586e75}.hljs-comment{color:#839496}.hljs-tag{color:#657b83}.hljs-operator,.hljs-punctuation,.hljs-subst{color:#586e75}.hljs-operator{opacity:.7}.hljs-bullet,.hljs-deletion,.hljs-name,.hljs-selector-tag,.hljs-template-variable,.hljs-variable{color:#dc322f}.hljs-attr,.hljs-link,.hljs-literal,.hljs-number,.hljs-symbol,.hljs-variable.constant_{color:#cb4b16}.hljs-class .hljs-title,.hljs-title,.hljs-title.class_{color:#b58900}.hljs-strong{font-weight:700;color:#b58900}.hljs-addition,.hljs-code,.hljs-string,.hljs-title.class_.inherited__{color:#859900}.hljs-built_in,.hljs-doctag,.hljs-keyword.hljs-atrule,.hljs-quote,.hljs-regexp{color:#2aa198}.hljs-attribute,.hljs-function .hljs-title,.hljs-section,.hljs-title.function_,.ruby .hljs-property{color:#268bd2}.diff .hljs-meta,.hljs-keyword,.hljs-template-tag,.hljs-type{color:#6c71c4}.hljs-emphasis{color:#6c71c4;font-style:italic}.hljs-meta,.hljs-meta .hljs-keyword,.hljs-meta .hljs-string{color:#d33682}.hljs-meta .hljs-keyword,.hljs-meta-keyword{font-weight:700}`
                },
                Symbol.toStringTag,
                { value: 'Module' }
            )
        ),
        L = Object.freeze(
            Object.defineProperty(
                {
                    __proto__: null,
                    default:
                        'pre{background:#fff}pre code.hljs{display:block;overflow-x:auto;padding:1em}code.hljs{padding:3px 5px}.hljs{background:#fff;color:#000}.xml .hljs-meta{color:silver}.hljs-comment,.hljs-quote{color:#007400}.hljs-attribute,.hljs-keyword,.hljs-literal,.hljs-name,.hljs-selector-tag,.hljs-tag{color:#aa0d91}.hljs-template-variable,.hljs-variable{color:#3f6e74}.hljs-code,.hljs-meta .hljs-string,.hljs-string{color:#c41a16}.hljs-link,.hljs-regexp{color:#0e0eff}.hljs-bullet,.hljs-number,.hljs-symbol,.hljs-title{color:#1c00cf}.hljs-meta,.hljs-section{color:#643820}.hljs-built_in,.hljs-class .hljs-title,.hljs-params,.hljs-title.class_,.hljs-type{color:#5c2699}.hljs-attr{color:#836c28}.hljs-subst{color:#000}.hljs-formula{background-color:#eee;font-style:italic}.hljs-addition{background-color:#baeeba}.hljs-deletion{background-color:#ffc8bd}.hljs-selector-class,.hljs-selector-id{color:#9b703f}.hljs-doctag,.hljs-strong{font-weight:700}.hljs-emphasis{font-style:italic}'
                },
                Symbol.toStringTag,
                { value: 'Module' }
            )
        );

    return (
        (e.getAllHlThemes = g),
        (e.getAllThemes = h),
        (e.hlThemes = a),
        (e.otherThemes = c),
        (e.themes = t),
        Object.defineProperty(e, Symbol.toStringTag, { value: 'Module' }),
        e
    );
})({});
