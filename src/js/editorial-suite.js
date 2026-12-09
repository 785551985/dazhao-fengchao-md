/**
 * 大招编辑器 · 专业编辑套件 (Editorial Suite)
 * 1. 左右分栏拖拽调宽 + 专注模式（仅编辑 / 分屏 / 纯预览）
 * 2. 全局快捷键（AI创作 / 发稿三件套 / 合规体检 / 智能微调 / 专注模式 / 视口切换）
 * 3. 编辑器选中文本「局部 AI 改写」
 * 4. 发稿前「标题 + 摘要 + 2.35:1 封面图」三件套一键生成
 * 5. 医疗科普「合规词一键体检」与合规替换 / AI 深度润色
 */
(function () {
    'use strict';

    // =========================================================================
    // 1. 左右分栏拖拽调宽 + 专注模式
    // =========================================================================
    const SPLIT_STORAGE_KEY = 'dazhao_split_ratio';
    let currentLayoutMode = 'split'; // 'editor' | 'split' | 'preview'

    function applySplitRatio(percent) {
        const leftFrame = document.getElementById('leftFrame');
        const rightFrame = document.getElementById('rightFrame');
        const cardPane = document.getElementById('cardFeedPreviewPane');
        if (!leftFrame || !rightFrame) return;
        const clamped = Math.max(22, Math.min(78, Number(percent) || 50));
        leftFrame.style.flex = `0 0 ${clamped}%`;
        rightFrame.style.flex = '1 1 0%';
        if (cardPane) cardPane.style.flex = '1 1 0%';
        localStorage.setItem(SPLIT_STORAGE_KEY, String(clamped));
    }

    function setEditorLayoutMode(mode) {
        const container = document.getElementById('mainContainer');
        if (!container) return;
        currentLayoutMode = mode;
        container.classList.remove('mode-editor', 'mode-preview');
        if (mode === 'editor') {
            container.classList.add('mode-editor');
        } else if (mode === 'preview') {
            container.classList.add('mode-preview');
        } else {
            const saved = parseFloat(localStorage.getItem(SPLIT_STORAGE_KEY) || '50');
            applySplitRatio(saved);
        }

        document.querySelectorAll('#layoutModeSwitcher .layout-mode-btn').forEach((btn) => {
            btn.classList.toggle('active', btn.dataset.mode === mode);
        });
    }
    window.setEditorLayoutMode = setEditorLayoutMode;

    function initSplitResizer() {
        const resizer = document.getElementById('splitResizer');
        const container = document.getElementById('mainContainer');
        const leftFrame = document.getElementById('leftFrame');
        if (!resizer || !container || !leftFrame) return;

        const saved = parseFloat(localStorage.getItem(SPLIT_STORAGE_KEY) || '50');
        if (!isNaN(saved) && saved >= 22 && saved <= 78) {
            applySplitRatio(saved);
        }

        resizer.addEventListener('dblclick', () => {
            applySplitRatio(50);
            if (typeof showNotification === 'function') {
                showNotification('已恢复 50 / 50 对半分屏', 'info');
            }
        });

        resizer.addEventListener('mousedown', (e) => {
            if (e.button !== 0 || currentLayoutMode !== 'split') return;
            e.preventDefault();
            resizer.classList.add('dragging');

            const mask = document.createElement('div');
            mask.className = 'split-drag-mask';
            document.body.appendChild(mask);

            const sidebar = container.querySelector('.right-sidebar');
            const sidebarW = sidebar ? sidebar.offsetWidth : 50;
            const rect = container.getBoundingClientRect();
            const usableW = Math.max(200, rect.width - sidebarW);

            const onMove = (moveEvt) => {
                const offsetX = moveEvt.clientX - rect.left;
                const pct = (offsetX / usableW) * 100;
                applySplitRatio(pct);
            };

            const onUp = () => {
                resizer.classList.remove('dragging');
                mask.remove();
                window.removeEventListener('mousemove', onMove);
                window.removeEventListener('mouseup', onUp);
            };

            window.addEventListener('mousemove', onMove);
            window.addEventListener('mouseup', onUp);
        });
    }

    // =========================================================================
    // 2. 全局快捷键绑定
    // =========================================================================
    function initGlobalShortcuts() {
        document.addEventListener('keydown', (e) => {
            const isMod = e.ctrlKey || e.metaKey;
            if (!isMod) return;

            const key = e.key.toLowerCase();
            if (e.shiftKey && key === 'a') {
                e.preventDefault();
                if (typeof openAiWriter === 'function') openAiWriter();
            } else if (e.shiftKey && key === 'p') {
                e.preventDefault();
                openPublishKitModal();
            } else if (e.shiftKey && key === 'c') {
                e.preventDefault();
                openComplianceCheckModal();
            } else if (e.shiftKey && key === 'v') {
                e.preventDefault();
                const btn = document.getElementById('previewModeButton');
                if (btn && typeof onPreviewModeChange === 'function') onPreviewModeChange(btn);
            } else if (!e.shiftKey && key === '\\') {
                e.preventDefault();
                setEditorLayoutMode(currentLayoutMode === 'editor' ? 'split' : 'editor');
            }
        });
    }

    // =========================================================================
    // 3. 编辑器选中文本「局部 AI 改写」
    // =========================================================================
    const INLINE_ACTION_PROMPTS = {
        accessible: '把这段文字改写得更通俗易懂、有温度、贴近普通读者口吻，避免生硬说教，保持原意不变。',
        professional: '把这段文字改写得更专业严谨、条理清晰、更具权威科普质感，保持原意不变。',
        expand: '在不偏离原意的前提下，适度扩写细节、补充生活化解释或关键注意事项，使段落更丰满。',
        concise: '精简冗余字词，保留核心信息与关键观点，压缩至原字数的 60%~75%，节奏更干脆。'
    };

    async function handleInlineAiRewrite(payload) {
        const leftFrame = document.getElementById('leftFrame');
        const finishBar = () => {
            if (leftFrame && leftFrame.contentWindow) {
                leftFrame.contentWindow.postMessage({ type: 'inlineAiRewriteDone' }, '*');
            }
        };

        try {
            if (!window.callQuickAiText) {
                throw new Error('AI 文本通道未就绪');
            }
            const action = payload.action || 'accessible';
            const selection = (payload.selection || '').trim();
            if (!selection) {
                finishBar();
                return;
            }
            const rule =
                action === 'custom' && payload.customInstruction
                    ? String(payload.customInstruction).trim()
                    : (INLINE_ACTION_PROMPTS[action] || INLINE_ACTION_PROMPTS.accessible);
            const contextSnippet = String(payload.fullContent || '')
                .replace(/!\[[^\]]*\]\([^)]+\)/g, '')
                .slice(0, 1200);

            const prompt = `你是一位资深公众号编辑。请严格按以下要求局部改写用户选中的段落：

【改写指令】
${rule}

【上下文参考（仅供语气衔接，严禁输出上下文）】
${contextSnippet}

【需要改写的原段落】
${selection}

【严格输出要求】
1. 只输出改写后的这一段文字本身，保持原有的 Markdown 语法层级（如列表/加粗）。
2. 严禁输出任何解释、开场白、引号包裹或多余前后缀。`;

            const rewritten = await window.callQuickAiText(prompt);
            if (!rewritten) {
                throw new Error('模型未返回有效内容');
            }
            if (leftFrame && leftFrame.contentWindow) {
                leftFrame.contentWindow.postMessage({
                    type: 'replaceSelection',
                    value: rewritten
                }, '*');
            }
            if (typeof showNotification === 'function') {
                showNotification('选段已原地改写完成', 'success');
            }
        } catch (err) {
            finishBar();
            if (typeof showNotification === 'function') {
                showNotification('局部改写失败: ' + err.message, 'error');
            }
        }
    }
    window.handleInlineAiRewrite = handleInlineAiRewrite;

    // =========================================================================
    // 4. 发稿前「多平台自适应三件套」（标题 + 摘要/标签 + 标准比例封面图）
    // =========================================================================
    const PLATFORM_PUBLISH_SPECS = {
        gzh: {
            name: '微信公众号',
            subDesc: '基于微信公众号规范，生成 3 套备选标题、50~80 字分享摘要与 2.35:1 头图',
            titleRule: '16~28字，克制高级、有阅读共鸣，不标题党，无违规绝对化词',
            summaryHeading: '公众号摘要（50~80字）',
            summaryRule: '50~78 字的公众号分享摘要，有阅读钩子，不堆砌感叹号',
            coverHeading: '公众号封面图（2.35:1 · 900×383）',
            coverW: 900,
            coverH: 383,
            genRatio: '16:9',
            stageClass: '',
            promptRatioHint: 'ultra wide cinematic 21:9 horizontal banner composition, clean breathing space',
            filePrefix: 'gzh-cover-900x383'
        },
        xhs: {
            name: '小红书',
            subDesc: '基于小红书笔记规范，生成 3 套短平快吸睛标题、精准话题标签与 3:4 竖版首图',
            titleRule: '严格不超过 20 字，直击痛点或干货清单感，贴近小红书真实分享语气',
            summaryHeading: '小红书正文结尾互动语 + 话题标签（#标签）',
            summaryRule: '1 句亲切引导收藏/评论的结尾语，换行附带 6~8 个高搜索量小红书 #话题标签',
            coverHeading: '小红书竖版封面图（3:4 · 900×1200）',
            coverW: 900,
            coverH: 1200,
            genRatio: '3:4',
            stageClass: 'ratio-3-4',
            promptRatioHint: 'vertical 3:4 portrait aesthetic lifestyle photography, clean composition',
            filePrefix: 'xhs-cover-900x1200'
        },
        toutiao: {
            name: '今日头条',
            subDesc: '基于今日头条信息流规范，生成 3 套高点击信息流标题、导语摘要与 16:9 横版封面',
            titleRule: '18~30字，信息量明确、口语化有悬念，符合今日头条信息流阅读习惯',
            summaryHeading: '头条导语摘要（60~90字）',
            summaryRule: '60~90 字的信息流导语，一句话点明核心结论与读者获益',
            coverHeading: '今日头条封面图（16:9 · 1280×720）',
            coverW: 1280,
            coverH: 720,
            genRatio: '16:9',
            stageClass: 'ratio-16-9',
            promptRatioHint: 'wide 16:9 editorial documentary horizontal photography',
            filePrefix: 'toutiao-cover-1280x720'
        },
        zhihu: {
            name: '知乎',
            subDesc: '基于知乎专栏规范，生成 3 套专业深度标题、核心导读与 16:9 专栏头图',
            titleRule: '理性客观、问题意识强或方法论明确，贴合知乎理性深度读者',
            summaryHeading: '知乎专栏导读（60~100字）',
            summaryRule: '60~100 字的理性核心摘要，清晰概括文章论点与专业价值',
            coverHeading: '知乎专栏头图（16:9 · 1280×720）',
            coverW: 1280,
            coverH: 720,
            genRatio: '16:9',
            stageClass: 'ratio-16-9',
            promptRatioHint: 'clean minimalist 16:9 magazine header illustration or photography',
            filePrefix: 'zhihu-cover-1280x720'
        },
        xiaolvshu: {
            name: '微信小绿书',
            subDesc: '公众号图片消息贴图号：自动生成全套 3:4 竖版卡片与精选短文案',
            titleRule: '严格不超过 20 字，直击痛点或干货清单感，适合微信看一看公域推荐',
            summaryHeading: '小绿书正文短文案 + 话题标签（#标签）',
            summaryRule: '120 字以内的亲切短文案总结要点 + 1 句互动引导，换行附带 5~6 个 #话题标签',
            coverHeading: '小绿书封面首图（3:4 · 900×1200）',
            coverW: 900,
            coverH: 1200,
            genRatio: '3:4',
            stageClass: 'ratio-3-4',
            promptRatioHint: 'vertical 3:4 portrait aesthetic lifestyle photography, clean composition',
            filePrefix: 'xiaolvshu-cover-900x1200'
        },
        douyin: {
            name: '抖音图文',
            subDesc: '抖音贴图号：自动生成全套 3:4 高清大字卡片与热门话题',
            titleRule: '严格不超过 18 字，强情绪钩子或实用干货感，适合抖音信息流滑动停顿',
            summaryHeading: '抖音图文配文 + 热门话题（#话题）',
            summaryRule: '80 字以内节奏干脆的短配文 + 1 句评论区互动提问，换行附带 5 个抖音 #热门话题',
            coverHeading: '抖音图文封面首图（3:4 · 900×1200）',
            coverW: 900,
            coverH: 1200,
            genRatio: '3:4',
            stageClass: 'ratio-3-4',
            promptRatioHint: 'vertical 3:4 bold editorial visual photography, high impact',
            filePrefix: 'douyin-cover-900x1200'
        }
    };

    function getActivePublishSpec() {
        const pid = typeof window.getCurrentPlatform === 'function' ? window.getCurrentPlatform() : 'gzh';
        return { id: pid, ...(PLATFORM_PUBLISH_SPECS[pid] || PLATFORM_PUBLISH_SPECS.gzh) };
    }

    function syncPublishKitPlatformUI() {
        const spec = getActivePublishSpec();
        const badge = document.getElementById('kit-platform-badge');
        const sub = document.getElementById('kit-modal-sub');
        const sumHead = document.getElementById('kit-summary-heading');
        const covHead = document.getElementById('kit-cover-heading');
        const stage = document.getElementById('kit-cover-stage');
        const dlBtn = document.getElementById('kitDownloadCoverBtn');
        const ph = document.getElementById('kit-cover-placeholder');

        if (badge) badge.textContent = spec.name;
        if (sub) sub.textContent = spec.subDesc;
        if (sumHead) sumHead.textContent = spec.summaryHeading;
        if (covHead) covHead.textContent = spec.coverHeading;
        if (dlBtn) dlBtn.textContent = `下载 ${spec.coverW}×${spec.coverH} 封面`;
        if (ph && !currentPublishKit.coverCroppedDataUrl) {
            ph.textContent = `封面图将按 ${spec.name} 标准（${spec.coverW}×${spec.coverH}）生成并裁切`;
        }
        if (stage) {
            stage.classList.remove('ratio-3-4', 'ratio-16-9');
            if (spec.stageClass) stage.classList.add(spec.stageClass);
        }
    }

    let currentPublishKit = {
        platformId: 'gzh',
        titles: [],
        selectedTitleIndex: 0,
        summary: '',
        coverPrompt: '',
        coverLayout: 'magazine', // 'magazine' | 'cinematic' | 'clean'
        coverArtStyle: 'illustration', // 'illustration' | 'photography'
        coverRawUrl: '',
        coverImageObj: null,
        coverCroppedDataUrl: ''
    };

    function getCurrentOrgBadgeText() {
        const nameEl = document.getElementById('topbar-profile-name');
        const org = nameEl ? nameEl.textContent.trim() : '';
        if (org && org !== '加载中...' && org !== '默认机构') {
            return `${org} · 专栏科普`;
        }
        return '大招编辑部 · 深度阅读';
    }

    function getCurrentMarkdown() {
        if (typeof window.getEditorMarkdownContent === 'function') {
            return window.getEditorMarkdownContent() || '';
        }
        const activeId = localStorage.getItem('active_hospital_profile_id') || 'default';
        const scoped = localStorage.getItem(`lastArticle_${activeId}`);
        if (scoped !== null) return scoped;
        return activeId === 'default' ? (localStorage.getItem('lastArticle') || '') : '';
    }

    function extractArticleImages(md) {
        const urls = [];
        const seen = new Set();
        const addUrl = (u) => {
            const clean = String(u || '').trim();
            if (!clean || clean.startsWith('data:image/svg+xml') || seen.has(clean)) return;
            seen.add(clean);
            urls.push(clean);
        };
        const mdRe = /!\[[^\]]*\]\(([^)\s]+)\)/g;
        let m;
        while ((m = mdRe.exec(md)) !== null) {
            addUrl(m[1]);
        }
        const htmlRe = /<img[^>]+src=["']([^"']+)["']/gi;
        while ((m = htmlRe.exec(md)) !== null) {
            addUrl(m[1]);
        }
        return urls;
    }

    async function selectArticleImageAsCover(url, thumbIdx = -1) {
        if (!url) return;
        const placeholder = document.getElementById('kit-cover-placeholder');
        const previewImg = document.getElementById('kit-cover-preview');
        const dlBtn = document.getElementById('kitDownloadCoverBtn');
        const copyBtn = document.getElementById('kitCopyCoverBtn');
        const insertBtn = document.getElementById('kitInsertCoverBtn');

        document.querySelectorAll('#kit-article-thumbs .kit-thumb-item').forEach((el, idx) => {
            el.classList.toggle('active', idx === thumbIdx);
        });

        if (placeholder) {
            placeholder.style.display = 'block';
            placeholder.textContent = '正在加载配图并实时排版...';
        }
        if (previewImg) previewImg.style.display = 'none';

        currentPublishKit.coverRawUrl = url;
        const loadedImg = await loadImageForCanvas(url);
        currentPublishKit.coverImageObj = loadedImg;

        if (loadedImg) {
            rerenderPublishCoverCanvas();
        } else {
            currentPublishKit.coverCroppedDataUrl = url;
            if (previewImg) {
                previewImg.src = url;
                previewImg.style.display = 'block';
            }
            if (placeholder) placeholder.style.display = 'none';
        }
        if (dlBtn) dlBtn.disabled = false;
        if (copyBtn) copyBtn.disabled = false;
        if (insertBtn) insertBtn.disabled = false;
    }
    window.selectArticleImageAsCover = selectArticleImageAsCover;

    function renderArticleImageThumbs() {
        const container = document.getElementById('kit-article-thumbs');
        if (!container) return [];
        const imgs = extractArticleImages(getCurrentMarkdown());
        if (!imgs.length) {
            container.innerHTML = '<div class="kit-thumbs-empty">当前文章暂无配图，请先在正文中插入配图</div>';
            return [];
        }
        container.innerHTML = imgs
            .map((url, idx) => {
                const safeUrl = url.replace(/"/g, '&quot;');
                return `
                    <div class="kit-thumb-item ${idx === 0 ? 'active' : ''}" data-url="${safeUrl}" onclick="selectArticleImageAsCover(this.dataset.url, ${idx})" title="点击选用文章第 ${idx + 1} 张配图">
                        <img src="${safeUrl}" alt="配图 ${idx + 1}" />
                        <span class="kit-thumb-badge">图${idx + 1}</span>
                    </div>
                `;
            })
            .join('');
        // 触发微信图床代理以确保缩略图正常显示
        if (typeof window.proxyImage === 'function') {
            container.querySelectorAll('img').forEach((imgEl) => window.proxyImage(imgEl));
        }
        return imgs;
    }

    function handleLocalCoverUpload(input) {
        const file = input && input.files && input.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = async (e) => {
            const dataUrl = e.target.result;
            if (dataUrl) {
                await selectArticleImageAsCover(dataUrl, -1);
                if (typeof showNotification === 'function') {
                    showNotification('已使用本地图片作为封面底图', 'success');
                }
            }
        };
        reader.readAsDataURL(file);
        input.value = '';
    }
    window.handleLocalCoverUpload = handleLocalCoverUpload;

    function extractDefaultSummary(md) {
        const cleaned = String(md || '')
            .replace(/^#+\s+.+$/gm, '')
            .replace(/!\[[^\]]*\]\([^)]+\)/g, '')
            .replace(/<[^>]+>/g, '')
            .replace(/[*_`>~]/g, '')
            .split(/\r?\n/)
            .map((l) => l.trim())
            .filter((l) => l.length >= 12)
            .join(' ');
        return cleaned.length > 72 ? cleaned.slice(0, 72) + '…' : cleaned;
    }

    function updateWechatOverlayPreview() {
        const spec = getActivePublishSpec();
        const overlay = document.getElementById('kit-wechat-title-overlay');
        const textEl = document.getElementById('kit-wechat-title-text');
        const noteEl = document.getElementById('kit-cover-note');
        const titleInput = document.getElementById('kit-cover-title-input');
        const title = titleInput ? titleInput.value.trim() : '';

        const isGzhClean = spec.id === 'gzh' && currentPublishKit.coverLayout === 'clean' && !!currentPublishKit.coverImageObj;
        if (overlay) {
            overlay.style.display = isGzhClean && title ? 'block' : 'none';
        }
        if (textEl) {
            textEl.textContent = title;
        }
        if (noteEl) {
            if (spec.id === 'gzh') {
                noteEl.textContent =
                    currentPublishKit.coverLayout === 'clean'
                        ? '微信订阅号会在封面底部自动叠加文章标题（上方已模拟真实效果），点击「下载封面」导出的是干净无字 900×383 封面图，不会重复叠字。'
                        : '当前为海报叠字版式，将直接把文字印入导出图片中；如发公众号头条建议切回「纯净无字」避免与微信标题重复。';
            } else if (spec.id === 'xhs') {
                noteEl.textContent = '小红书 3:4 竖版首图推荐「杂志分栏」或「叠字海报」，点击率更高。';
            } else {
                noteEl.textContent = `当前按 ${spec.name} 标准 ${spec.coverW}×${spec.coverH} 比例裁切导出。`;
            }
        }
    }

    function onKitTitleInputChange() {
        updateWechatOverlayPreview();
        rerenderPublishCoverCanvas();
    }
    window.onKitTitleInputChange = onKitTitleInputChange;

    function copyCurrentKitTitle() {
        const input = document.getElementById('kit-cover-title-input');
        const val = input ? input.value.trim() : '';
        if (!val) return;
        copyPlainText(val, '文章标题已复制');
    }
    window.copyCurrentKitTitle = copyCurrentKitTitle;

    const ARTICLE_COVER_GEN_KEY = 'dazhao_article_cover_ai_gen_v1';

    function getArticleFingerprint(md) {
        const clean = String(md || '')
            .replace(/!\[[^\]]*\]\([^)]+\)/g, '')
            .replace(/\s+/g, '')
            .slice(0, 140);
        let h = 2166136261;
        for (let i = 0; i < clean.length; i++) {
            h ^= clean.charCodeAt(i);
            h = Math.imul(h, 16777619);
        }
        return 'art_' + (h >>> 0).toString(36);
    }

    function getArticleCoverGenCount(md) {
        try {
            const map = JSON.parse(localStorage.getItem(ARTICLE_COVER_GEN_KEY) || '{}');
            return Number(map[getArticleFingerprint(md)] || 0);
        } catch (e) {
            return 0;
        }
    }

    function markArticleCoverGenUsed(md) {
        try {
            const map = JSON.parse(localStorage.getItem(ARTICLE_COVER_GEN_KEY) || '{}');
            const fp = getArticleFingerprint(md);
            map[fp] = (Number(map[fp]) || 0) + 1;
            const keys = Object.keys(map);
            if (keys.length > 80) {
                delete map[keys[0]];
            }
            localStorage.setItem(ARTICLE_COVER_GEN_KEY, JSON.stringify(map));
        } catch (e) { /* ignore */ }
    }

    function syncCoverAiLimitButton() {
        const btn = document.getElementById('kitRegenCoverBtn');
        if (!btn) return;
        const used = getArticleCoverGenCount(getCurrentMarkdown());
        if (used >= 1) {
            btn.disabled = true;
            btn.textContent = '本篇已生成 (1/1)';
            btn.title = '每篇文章最多 AI 另画 1 张封面底图，请优先选用正文配图或上传本地图';
        } else {
            btn.disabled = false;
            btn.textContent = 'AI 另画底图 (限1次)';
            btn.title = '正文无合适图片时可按需 AI 另画 1 张封面底图';
        }
    }

    function openPublishKitModal() {
        const spec = getActivePublishSpec();
        const isCardPlatform = ['xhs', 'xiaolvshu', 'douyin'].includes(spec.id);
        // 按平台自动设定默认版式：小红书/小绿书/抖音图文默认杂志分栏大字，公众号及其他平台默认纯净无字
        const defaultLayout = isCardPlatform ? 'magazine' : 'clean';
        currentPublishKit.coverLayout = defaultLayout;
        document.querySelectorAll('#kit-layout-pills .kit-pill').forEach((p) => {
            p.classList.toggle('active', p.dataset.layout === defaultLayout);
        });

        const carouselSec = document.getElementById('kit-carousel-section');
        if (carouselSec) {
            carouselSec.style.display = isCardPlatform ? 'flex' : 'none';
        }

        syncPublishKitPlatformUI();
        syncCoverAiLimitButton();
        const md = getCurrentMarkdown();
        const titleInput = document.getElementById('kit-cover-title-input');
        const h1 = md.match(/^#\s+(.+)$/m);
        if (titleInput && h1 && h1[1]) {
            titleInput.value = h1[1].trim();
        }
        const summaryInput = document.getElementById('kit-summary-input');
        if (summaryInput && !summaryInput.value.trim()) {
            summaryInput.value = extractDefaultSummary(md);
        }
        const titlesList = document.getElementById('kit-titles-list');
        if (titlesList && !currentPublishKit.titles.length) {
            titlesList.style.display = 'none';
        }

        const imgs = renderArticleImageThumbs();
        if (imgs.length > 0 && (!currentPublishKit.coverRawUrl || !imgs.includes(currentPublishKit.coverRawUrl))) {
            selectArticleImageAsCover(imgs[0], 0);
        } else if (currentPublishKit.coverImageObj) {
            rerenderPublishCoverCanvas();
        }
        if (isCardPlatform) {
            renderCarouselCardDeck();
        }
        updateWechatOverlayPreview();
        if (typeof MicroModal !== 'undefined') {
            MicroModal.show('modal-publish-kit');
        }
    }
    window.openPublishKitModal = openPublishKitModal;

    function setPublishCoverLayout(layout, btn) {
        currentPublishKit.coverLayout = layout;
        document.querySelectorAll('#kit-layout-pills .kit-pill').forEach((p) => p.classList.remove('active'));
        if (btn) btn.classList.add('active');
        rerenderPublishCoverCanvas();
        updateWechatOverlayPreview();
    }
    window.setPublishCoverLayout = setPublishCoverLayout;

    function setPublishCoverArtStyle(artStyle, btn) {
        currentPublishKit.coverArtStyle = artStyle;
        document.querySelectorAll('#kit-artstyle-pills .kit-pill').forEach((p) => p.classList.remove('active'));
        if (btn) btn.classList.add('active');
    }
    window.setPublishCoverArtStyle = setPublishCoverArtStyle;

    function renderPublishKitTitles(titles) {
        const list = document.getElementById('kit-titles-list');
        if (!list) return;
        if (!titles || !titles.length) {
            list.innerHTML = '<div class="kit-empty">暂无备选标题</div>';
            return;
        }
        list.innerHTML = titles
            .map((item, idx) => {
                const styleTag = item.style || `方案 ${idx + 1}`;
                const titleText = String(item.title || '').replace(/</g, '&lt;').replace(/>/g, '&gt;');
                const isSelected = idx === currentPublishKit.selectedTitleIndex;
                return `
                    <div class="kit-title-card ${isSelected ? 'active-cover-title' : ''}" onclick="selectPublishTitleForCover(${idx})" style="cursor:pointer;">
                        <div class="kit-title-meta">
                            <span class="kit-title-tag">${styleTag}${isSelected ? ' · 当前封面标题' : ''}</span>
                            <span class="kit-title-text">${titleText}</span>
                        </div>
                        <div class="kit-title-actions" onclick="event.stopPropagation();">
                            <button type="button" class="kit-mini-btn" onclick="copyPublishTitle(${idx})">复制</button>
                            <button type="button" class="kit-mini-btn kit-mini-btn-dark" onclick="applyPublishTitleToArticle(${idx})">设为正文标题</button>
                        </div>
                    </div>
                `;
            })
            .join('');
    }

    window.selectPublishTitleForCover = (idx) => {
        const item = currentPublishKit.titles[idx];
        if (!item || !item.title) return;
        currentPublishKit.selectedTitleIndex = idx;
        const input = document.getElementById('kit-cover-title-input');
        if (input) input.value = item.title;
        renderPublishKitTitles(currentPublishKit.titles);
        rerenderPublishCoverCanvas();
    };

    async function copyPlainText(text, successMsg) {
        try {
            if (window.__TAURI__?.clipboardManager?.writeText) {
                await window.__TAURI__.clipboardManager.writeText(text);
            } else if (navigator.clipboard) {
                await navigator.clipboard.writeText(text);
            }
            if (typeof showNotification === 'function') {
                showNotification(successMsg || '已复制到剪贴板', 'success');
            }
        } catch (err) {
            if (typeof showNotification === 'function') {
                showNotification('复制失败: ' + err.message, 'error');
            }
        }
    }

    window.copyPublishTitle = (idx) => {
        const item = currentPublishKit.titles[idx];
        if (item && item.title) copyPlainText(item.title, '标题已复制');
    };

    window.applyPublishTitleToArticle = (idx) => {
        const item = currentPublishKit.titles[idx];
        if (!item || !item.title) return;
        const md = getCurrentMarkdown();
        let nextMd = md;
        if (/^#\s+.+$/m.test(md)) {
            nextMd = md.replace(/^#\s+.+$/m, `# ${item.title}`);
        } else {
            nextMd = `# ${item.title}\n\n${md}`;
        }
        if (typeof window.syncMarkdownToLeftAndRight === 'function') {
            window.syncMarkdownToLeftAndRight(nextMd);
        }
        if (typeof showNotification === 'function') {
            showNotification('已替换正文 H1 主标题', 'success');
        }
    };

    window.copyPublishSummary = () => {
        const el = document.getElementById('kit-summary-input');
        const val = el ? el.value.trim() : currentPublishKit.summary;
        if (!val) return;
        copyPlainText(val, '已复制到剪贴板');
    };

    // 加载可安全绘制到 Canvas 的图片对象（自动走本地代理转 Base64，彻底避免微信/OSS图床跨域污染）
    async function loadImageForCanvas(imgUrl) {
        let usableSrc = imgUrl;
        if (imgUrl && !imgUrl.startsWith('data:') && !imgUrl.startsWith('blob:')) {
            if (typeof window.getProxiedImageUrl === 'function' && (/\.qpic\.cn|aliyuncs\.com/i.test(imgUrl))) {
                try {
                    const proxied = await window.getProxiedImageUrl(imgUrl);
                    if (proxied && proxied.startsWith('data:image')) {
                        usableSrc = proxied;
                    }
                } catch (e) {
                    // 回退 fetch
                }
            }
            if (usableSrc === imgUrl) {
                try {
                    const resp = await fetch(imgUrl, { mode: 'cors' });
                    if (resp.ok) {
                        const blob = await resp.blob();
                        usableSrc = URL.createObjectURL(blob);
                    }
                } catch (e) {
                    // 回退直接加载
                }
            }
        }
        return new Promise((resolve) => {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            img.onload = () => resolve(img);
            img.onerror = () => resolve(null);
            img.src = usableSrc;
        });
    }

    function drawImageCover(ctx, img, dx, dy, dw, dh) {
        if (!img) return;
        const srcW = img.naturalWidth || img.width;
        const srcH = img.naturalHeight || img.height;
        if (!srcW || !srcH) return;
        const targetRatio = dw / dh;
        const srcRatio = srcW / srcH;
        let sx = 0, sy = 0, sw = srcW, sh = srcH;
        if (srcRatio > targetRatio) {
            sw = srcH * targetRatio;
            sx = (srcW - sw) / 2;
        } else {
            sh = srcW / targetRatio;
            sy = (srcH - sh) / 2;
        }
        ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
    }

    function wrapCanvasText(ctx, text, maxWidth, maxLines) {
        const clean = String(text || '').trim().replace(/\s+/g, ' ');
        if (!clean) return [];
        const lines = [];
        let current = '';
        const noLineStartPunc = /^[，。！？；：、,.!?;:）)】》」』”’]/;
        for (const ch of clean) {
            const next = current + ch;
            if (ctx.measureText(next).width > maxWidth && current.length > 0) {
                // 中文行首避头标点：标点符号尽量留在当前行末尾，不单独掉到下一行行首
                if (noLineStartPunc.test(ch)) {
                    lines.push(next);
                    current = '';
                } else {
                    lines.push(current);
                    current = ch;
                }
                if (lines.length >= maxLines) break;
            } else {
                current = next;
            }
        }
        if (current && lines.length < maxLines) {
            lines.push(current);
        }
        // 防止最后一行过短（仅1-2字）时从上一行借一个字过来
        if (lines.length >= 2 && lines[lines.length - 1].length <= 2 && lines[lines.length - 2].length > 5) {
            const prev = lines[lines.length - 2];
            lines[lines.length - 2] = prev.slice(0, -2);
            lines[lines.length - 1] = prev.slice(-2) + lines[lines.length - 1];
        }
        return lines;
    }

    function drawRoundedRect(ctx, x, y, w, h, r) {
        const radius = Math.max(0, Math.min(r || 0, Math.abs(w) / 2, Math.abs(h) / 2));
        ctx.beginPath();
        ctx.moveTo(x + radius, y);
        ctx.arcTo(x + w, y, x + w, y + h, radius);
        ctx.arcTo(x + w, y + h, x, y + h, radius);
        ctx.arcTo(x, y + h, x, y, radius);
        ctx.arcTo(x, y, x + w, y, radius);
        ctx.closePath();
    }

    // 美工级成品封面实时合成引擎
    function renderCompositeCoverCanvas(img, spec) {
        const W = spec.coverW;
        const H = spec.coverH;
        const isVertical = H > W;
        const layout = currentPublishKit.coverLayout || 'magazine';
        const titleInput = document.getElementById('kit-cover-title-input');
        const coverTitle = (titleInput && titleInput.value.trim()) || (currentPublishKit.titles[0]?.title) || '';
        const showOrg = document.getElementById('kit-show-org-badge')?.checked !== false;
        const orgText = showOrg ? getCurrentOrgBadgeText() : '';

        const canvas = document.createElement('canvas');
        canvas.width = W;
        canvas.height = H;
        const ctx = canvas.getContext('2d');
        const fontFamily = '"HarmonyOS Sans SC", "PingFang SC", "Noto Sans SC", "Microsoft YaHei UI", "Microsoft YaHei", sans-serif';

        // 1. 纯净无字模式（公众号默认：仅导出纯画面，可选左上角小角标，不重复印标题）
        if (layout === 'clean' || !coverTitle) {
            ctx.fillStyle = '#f4f4f1';
            ctx.fillRect(0, 0, W, H);
            drawImageCover(ctx, img, 0, 0, W, H);
            if (orgText) {
                const fs = isVertical ? 22 : Math.round(H * 0.038);
                ctx.font = `600 ${fs}px ${fontFamily}`;
                const tw = ctx.measureText(orgText).width;
                const pillH = Math.round(fs * 1.9);
                const pad = isVertical ? 36 : Math.round(W * 0.025);
                drawRoundedRect(ctx, pad, pad, tw + 22, pillH, pillH / 2);
                ctx.fillStyle = 'rgba(24, 24, 27, 0.52)';
                ctx.fill();
                ctx.fillStyle = '#ffffff';
                ctx.textBaseline = 'middle';
                ctx.fillText(orgText, pad + 11, pad + pillH / 2 + 1);
            }
            return canvas.toDataURL('image/jpeg', 0.93);
        }

        // 2. 杂志分栏海报模式（横版：左纸张文字 + 右羽化画面；竖版：上纸张标题 + 下卡片画面）
        if (layout === 'magazine') {
            ctx.fillStyle = '#faf9f5';
            ctx.fillRect(0, 0, W, H);

            if (!isVertical) {
                const imgStartX = Math.round(W * 0.42);
                drawImageCover(ctx, img, imgStartX, 0, W - imgStartX, H);

                // 左侧暖白纸张向右侧画面柔和羽化过渡
                const grad = ctx.createLinearGradient(imgStartX - 10, 0, imgStartX + Math.round(W * 0.17), 0);
                grad.addColorStop(0, 'rgba(250, 249, 245, 1)');
                grad.addColorStop(0.55, 'rgba(250, 249, 245, 0.88)');
                grad.addColorStop(1, 'rgba(250, 249, 245, 0)');
                ctx.fillStyle = grad;
                ctx.fillRect(imgStartX - 12, 0, Math.round(W * 0.2), H);

                const padX = Math.round(W * 0.055);
                const textMaxW = Math.round(W * 0.46);

                // 机构角标胶囊
                if (orgText) {
                    ctx.font = `600 ${Math.round(H * 0.042)}px ${fontFamily}`;
                    const tw = ctx.measureText(orgText).width;
                    const pillH = Math.round(H * 0.082);
                    const pillW = tw + 24;
                    const pillY = Math.round(H * 0.14);
                    drawRoundedRect(ctx, padX, pillY, pillW, pillH, pillH / 2);
                    ctx.fillStyle = 'rgba(15, 118, 110, 0.1)';
                    ctx.fill();
                    ctx.fillStyle = '#0f766e';
                    ctx.textBaseline = 'middle';
                    ctx.fillText(orgText, padX + 12, pillY + pillH / 2 + 1);
                }

                // 主标题（自动字号适配）
                const baseSize = coverTitle.length <= 14 ? Math.round(H * 0.125) : coverTitle.length <= 22 ? Math.round(H * 0.105) : Math.round(H * 0.09);
                ctx.font = `700 ${baseSize}px ${fontFamily}`;
                const lines = wrapCanvasText(ctx, coverTitle, textMaxW, 3);
                const lineH = Math.round(baseSize * 1.38);
                const blockH = lines.length * lineH;
                const startY = Math.round(H * 0.54 - blockH / 2 + baseSize * 0.42);

                ctx.fillStyle = '#18181b';
                ctx.textBaseline = 'middle';
                lines.forEach((line, i) => {
                    ctx.fillText(line, padX, startY + i * lineH);
                });

                // 底部精致墨青短线
                const barY = Math.min(H - Math.round(H * 0.13), startY + lines.length * lineH + 10);
                ctx.fillStyle = '#0f766e';
                drawRoundedRect(ctx, padX, barY, 44, 4, 2);
                ctx.fill();
            } else {
                // 小红书 3:4 竖版高点击封面：顶部暖白大字标题 + 底部圆角精致画面
                const padX = 56;
                const topH = Math.round(H * 0.36);
                if (orgText) {
                    ctx.font = `600 24px ${fontFamily}`;
                    const tw = ctx.measureText(orgText).width;
                    drawRoundedRect(ctx, padX, 54, tw + 32, 44, 22);
                    ctx.fillStyle = 'rgba(15, 118, 110, 0.11)';
                    ctx.fill();
                    ctx.fillStyle = '#0f766e';
                    ctx.textBaseline = 'middle';
                    ctx.fillText(orgText, padX + 16, 77);
                }

                const baseSize = coverTitle.length <= 12 ? 64 : 54;
                ctx.font = `800 ${baseSize}px ${fontFamily}`;
                const lines = wrapCanvasText(ctx, coverTitle, W - padX * 2, 3);
                const lineH = Math.round(baseSize * 1.34);
                ctx.fillStyle = '#18181b';
                ctx.textBaseline = 'top';
                lines.forEach((line, i) => {
                    ctx.fillText(line, padX, 128 + i * lineH);
                });

                // 下方圆角内嵌画幅
                const imgY = Math.max(topH, 128 + lines.length * lineH + 34);
                const imgH = H - imgY - 48;
                ctx.save();
                drawRoundedRect(ctx, 42, imgY, W - 84, imgH, 28);
                ctx.clip();
                drawImageCover(ctx, img, 42, imgY, W - 84, imgH);
                ctx.restore();
            }
            return canvas.toDataURL('image/jpeg', 0.93);
        }

        // 3. 电影叠字模式（全幅画面 + 柔和暗角渐变 + 纯白醒目大字）
        drawImageCover(ctx, img, 0, 0, W, H);
        if (!isVertical) {
            const grad = ctx.createLinearGradient(0, 0, Math.round(W * 0.72), 0);
            grad.addColorStop(0, 'rgba(15, 18, 24, 0.84)');
            grad.addColorStop(0.55, 'rgba(15, 18, 24, 0.56)');
            grad.addColorStop(1, 'rgba(15, 18, 24, 0.04)');
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, W, H);

            const padX = Math.round(W * 0.06);
            const textMaxW = Math.round(W * 0.56);

            if (orgText) {
                ctx.font = `600 ${Math.round(H * 0.042)}px ${fontFamily}`;
                const tw = ctx.measureText(orgText).width;
                const pillH = Math.round(H * 0.082);
                const pillY = Math.round(H * 0.16);
                drawRoundedRect(ctx, padX, pillY, tw + 24, pillH, pillH / 2);
                ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
                ctx.fill();
                ctx.fillStyle = '#f4f4f5';
                ctx.textBaseline = 'middle';
                ctx.fillText(orgText, padX + 12, pillY + pillH / 2 + 1);
            }

            const baseSize = coverTitle.length <= 14 ? Math.round(H * 0.128) : coverTitle.length <= 22 ? Math.round(H * 0.108) : Math.round(H * 0.092);
            ctx.font = `700 ${baseSize}px ${fontFamily}`;
            const lines = wrapCanvasText(ctx, coverTitle, textMaxW, 3);
            const lineH = Math.round(baseSize * 1.36);
            const startY = Math.round(H * 0.56 - (lines.length * lineH) / 2 + baseSize * 0.4);

            ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
            ctx.shadowBlur = 12;
            ctx.fillStyle = '#ffffff';
            ctx.textBaseline = 'middle';
            lines.forEach((line, i) => {
                ctx.fillText(line, padX, startY + i * lineH);
            });
            ctx.shadowBlur = 0;
        } else {
            const grad = ctx.createLinearGradient(0, Math.round(H * 0.42), 0, H);
            grad.addColorStop(0, 'rgba(15, 18, 24, 0)');
            grad.addColorStop(0.55, 'rgba(15, 18, 24, 0.62)');
            grad.addColorStop(1, 'rgba(15, 18, 24, 0.9)');
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, W, H);

            const padX = 56;
            const baseSize = coverTitle.length <= 12 ? 66 : 56;
            ctx.font = `800 ${baseSize}px ${fontFamily}`;
            const lines = wrapCanvasText(ctx, coverTitle, W - padX * 2, 3);
            const lineH = Math.round(baseSize * 1.32);
            const bottomStartY = H - 84 - lines.length * lineH;

            if (orgText) {
                ctx.font = `600 24px ${fontFamily}`;
                const tw = ctx.measureText(orgText).width;
                drawRoundedRect(ctx, padX, bottomStartY - 62, tw + 30, 42, 21);
                ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
                ctx.fill();
                ctx.fillStyle = '#ffffff';
                ctx.textBaseline = 'middle';
                ctx.fillText(orgText, padX + 15, bottomStartY - 40);
            }

            ctx.font = `800 ${baseSize}px ${fontFamily}`;
            ctx.fillStyle = '#ffffff';
            ctx.textBaseline = 'top';
            ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
            ctx.shadowBlur = 12;
            lines.forEach((line, i) => {
                ctx.fillText(line, padX, bottomStartY + i * lineH);
            });
            ctx.shadowBlur = 0;
        }

        return canvas.toDataURL('image/jpeg', 0.93);
    }

    function rerenderPublishCoverCanvas() {
        if (!currentPublishKit.coverImageObj) return;
        const spec = getActivePublishSpec();
        const previewImg = document.getElementById('kit-cover-preview');
        const placeholder = document.getElementById('kit-cover-placeholder');
        try {
            const dataUrl = renderCompositeCoverCanvas(currentPublishKit.coverImageObj, spec);
            currentPublishKit.coverCroppedDataUrl = dataUrl;
            if (previewImg) {
                previewImg.src = dataUrl;
                previewImg.style.display = 'block';
            }
            if (placeholder) placeholder.style.display = 'none';
            updateWechatOverlayPreview();
            if (['xhs', 'xiaolvshu', 'douyin'].includes(spec.id) && typeof renderCarouselCardDeck === 'function') {
                renderCarouselCardDeck();
            }
        } catch (err) {
            console.warn('封面实时排版失败，回退原图:', err);
        }
    }
    window.rerenderPublishCoverCanvas = rerenderPublishCoverCanvas;

    // 按需 AI 换 3 个备选标题（不点不消耗额度）
    async function generateAiAlternativeTitles() {
        const md = getCurrentMarkdown().trim();
        if (md.length < 30) {
            if (typeof showNotification === 'function') showNotification('正文内容过短', 'warning');
            return;
        }
        const spec = getActivePublishSpec();
        const btn = document.getElementById('kitAiTitleBtn');
        const listEl = document.getElementById('kit-titles-list');
        if (btn) {
            btn.disabled = true;
            btn.textContent = '构思中...';
        }
        if (listEl) {
            listEl.style.display = 'flex';
            listEl.innerHTML = '<div class="kit-empty">正在构思 3 个备选标题...</div>';
        }
        try {
            const cleanText = md.replace(/!\[[^\]]*\]\([^)]+\)/g, '').slice(0, 2800);
            const prompt = `你是资深「${spec.name}」编辑。请为下面文章提供 3 个不同风格的备选标题（要求：${spec.titleRule}），严格输出 JSON：
{"titles":[{"style":"痛点共鸣型","title":"..."},{"style":"专业干货型","title":"..."},{"style":"温暖故事型","title":"..."}]}

【正文】
${cleanText}`;
            const raw = await window.callQuickAiText(prompt);
            const m = raw.match(/\{[\s\S]*\}/);
            if (!m) throw new Error('返回格式异常');
            const parsed = JSON.parse(m[0]);
            currentPublishKit.titles = Array.isArray(parsed.titles) ? parsed.titles.slice(0, 3) : [];
            currentPublishKit.selectedTitleIndex = -1;
            renderPublishKitTitles(currentPublishKit.titles);
        } catch (err) {
            if (listEl) listEl.innerHTML = `<div class="kit-empty">生成失败：${err.message}</div>`;
        } finally {
            if (btn) {
                btn.disabled = false;
                btn.textContent = 'AI 换 3 个备选';
            }
        }
    }
    window.generateAiAlternativeTitles = generateAiAlternativeTitles;

    // 按需 AI 提炼分享摘要 / 小红书话题标签（不点不消耗额度）
    async function generateAiPublishSummary() {
        const md = getCurrentMarkdown().trim();
        if (md.length < 30) {
            if (typeof showNotification === 'function') showNotification('正文内容过短', 'warning');
            return;
        }
        const spec = getActivePublishSpec();
        const btn = document.getElementById('kitAiSummaryBtn');
        const input = document.getElementById('kit-summary-input');
        if (btn) {
            btn.disabled = true;
            btn.textContent = '提炼中...';
        }
        try {
            const cleanText = md.replace(/!\[[^\]]*\]\([^)]+\)/g, '').slice(0, 2800);
            const prompt = `你是资深「${spec.name}」编辑。请根据下面正文，直接输出一份高质量的分享文案：${spec.summaryRule}。严禁输出任何解释或前缀。

【正文】
${cleanText}`;
            const res = await window.callQuickAiText(prompt);
            if (res && input) {
                input.value = res.trim();
                currentPublishKit.summary = res.trim();
            }
        } catch (err) {
            if (typeof showNotification === 'function') showNotification('提炼失败: ' + err.message, 'error');
        } finally {
            if (btn) {
                btn.disabled = false;
                btn.textContent = 'AI 提炼优化';
            }
        }
    }
    window.generateAiPublishSummary = generateAiPublishSummary;

    let coverVariationSeed = 0;
    const COVER_ILLUSTRATION_PALETTES = [
        'warm apricot, terracotta and ivory cream editorial gouache illustration, tactile paper grain, bold minimalist composition',
        'misty slate blue, deep teal and soft pearl modern conceptual editorial illustration, clean geometric shapes and calm atmosphere',
        'soft coral blush, dusty rose and warm sand contemporary watercolor and ink editorial art, delicate organic botanical mood',
        'fresh sage green, sunlit lemon and off-white Scandinavian flat-textured magazine illustration, airy modern negative space',
        'warm amber gold, muted plum and cream poetic editorial illustration, rich depth and artistic storytelling'
    ];
    const COVER_PHOTO_STYLES = [
        'cinematic golden-hour warm sunlight, dreamy shallow depth of field, Kodak Portra film aesthetic, poetic quiet moment',
        'crisp Scandinavian morning daylight, cool airy minimalist studio aesthetic, high-key clean shadows and glass reflections',
        'soft overcast window light, intimate documentary close-up detail, muted earthy tones and refined magazine texture',
        'artistic silhouette and dramatic architectural light beams, serene contemporary lifestyle atmosphere, rich contrast',
        'gentle pastel spring natural light, macro botanical and daily-life aesthetic detail, calm healing visual rhythm'
    ];

    async function generatePublishCoverOnly() {
        const spec = getActivePublishSpec();
        syncPublishKitPlatformUI();

        const statusEl = document.getElementById('publish-kit-status');
        const placeholder = document.getElementById('kit-cover-placeholder');
        const previewImg = document.getElementById('kit-cover-preview');
        const regenBtn = document.getElementById('kitRegenCoverBtn');
        const dlBtn = document.getElementById('kitDownloadCoverBtn');
        const copyBtn = document.getElementById('kitCopyCoverBtn');
        const insertBtn = document.getElementById('kitInsertCoverBtn');
        const promptInput = document.getElementById('kit-cover-prompt-input');

        if (!window.smartImageGenerator) {
            if (typeof showNotification === 'function') showNotification('生图引擎未就绪', 'error');
            return;
        }

        const currentMd = getCurrentMarkdown();
        if (getArticleCoverGenCount(currentMd) >= 1) {
            syncCoverAiLimitButton();
            if (typeof showNotification === 'function') {
                showNotification('本篇文章已使用过 AI 另画封面（每篇限 1 次），请从文章配图直选或上传本地图', 'warning');
            }
            return;
        }

        if (regenBtn) {
            regenBtn.disabled = true;
            regenBtn.textContent = '生图中...';
        }
        if (placeholder) {
            placeholder.style.display = 'block';
            placeholder.textContent = `正在绘制 ${spec.name} 封面底图并排版（${spec.coverW}×${spec.coverH}），请稍候...`;
        }
        if (previewImg) previewImg.style.display = 'none';
        if (statusEl) statusEl.textContent = `正在生成 ${spec.name} 封面底图...`;

        try {
            const artStyle = currentPublishKit.coverArtStyle || 'illustration';
            const variantIdx = coverVariationSeed % 5;
            coverVariationSeed += 1;

            const styleDirective =
                artStyle === 'illustration'
                    ? `${COVER_ILLUSTRATION_PALETTES[variantIdx]}, creative visual metaphor with subject framed on the right side and clean negative space on the left, strictly NO generic stock doctor-patient sitting across desk, strictly NO text, NO letters, NO watermark`
                    : `${COVER_PHOTO_STYLES[variantIdx]}, magazine editorial composition with subject on the right third and clean breathing negative space on the left, strictly NO cliché doctor-patient consultation across desk, strictly NO text, NO letters, NO watermark`;

            const userCustomConcept = promptInput ? promptInput.value.trim() : '';
            const baseConcept =
                userCustomConcept ||
                currentPublishKit.coverPrompt ||
                'Warm gentle health care visual metaphor, blooming botanical flower in morning sunlight beside a ceramic cup';

            const finalPrompt = `${baseConcept}. Style direction: ${styleDirective}. ${spec.promptRatioHint}`;
            const mode = document.getElementById('ai-mode') ? document.getElementById('ai-mode').value : 'medical';
            const rawUrl = await window.smartImageGenerator.getRelatedImage(
                baseConcept,
                variantIdx,
                baseConcept,
                mode,
                ['dashscope'],
                '',
                finalPrompt,
                spec.genRatio
            );
            if (!rawUrl || rawUrl.startsWith('data:image/svg+xml')) {
                throw new Error('封面图生成失败，请检查配图密钥或网络');
            }
            currentPublishKit.platformId = spec.id;
            currentPublishKit.coverRawUrl = rawUrl;
            const loadedImg = await loadImageForCanvas(rawUrl);
            currentPublishKit.coverImageObj = loadedImg;

            if (loadedImg) {
                rerenderPublishCoverCanvas();
            } else {
                currentPublishKit.coverCroppedDataUrl = rawUrl;
                if (previewImg) {
                    previewImg.src = rawUrl;
                    previewImg.style.display = 'block';
                }
                if (placeholder) placeholder.style.display = 'none';
            }

            if (dlBtn) dlBtn.disabled = false;
            if (copyBtn) copyBtn.disabled = false;
            if (insertBtn) insertBtn.disabled = false;
            markArticleCoverGenUsed(currentMd);
            syncCoverAiLimitButton();
            if (statusEl) statusEl.textContent = `${spec.name} 成品封面已就绪（本篇 AI 另画次数已用完）`;
        } catch (err) {
            if (placeholder) {
                placeholder.style.display = 'block';
                placeholder.textContent = '封面图生成失败：' + err.message;
            }
            syncCoverAiLimitButton();
            if (statusEl) statusEl.textContent = '封面图生成失败，请优先选用文章已有配图';
        }
    }
    window.generatePublishCoverOnly = generatePublishCoverOnly;

    async function runPublishKitGeneration() {
        const spec = getActivePublishSpec();
        syncPublishKitPlatformUI();

        const md = getCurrentMarkdown().trim();
        if (md.length < 30) {
            if (typeof showNotification === 'function') {
                showNotification('当前正文内容过短，请先输入或生成文章', 'warning');
            }
            return;
        }
        const genBtn = document.getElementById('kitGenerateBtn');
        const statusEl = document.getElementById('publish-kit-status');
        const summaryInput = document.getElementById('kit-summary-input');
        const listEl = document.getElementById('kit-titles-list');

        if (genBtn) {
            genBtn.disabled = true;
            genBtn.textContent = '生成中...';
        }
        if (statusEl) statusEl.textContent = `正在按「${spec.name}」规格构思标题、摘要与创意封面...`;
        if (listEl) listEl.innerHTML = `<div class="kit-empty">正在提炼 3 套适配「${spec.name}」的备选标题...</div>`;

        try {
            const cleanText = md.replace(/!\[[^\]]*\]\([^)]+\)/g, '').slice(0, 3500);
            const prompt = `你是资深「${spec.name}」内容主编兼视觉创意总监。请根据以下文章正文，一次性输出 JSON 格式的发稿三件套：
1. titles：3 个不同风格的备选标题数组，每项包含 style（如“痛点共鸣型”“专业干货型”“温暖故事型”）和 title（要求：${spec.titleRule}）。
2. summary：${spec.summaryRule}。
3. cover_prompt_cn：一句 25~45 字的中文视觉画面描述，用于绘制高级杂志封面底图。要求：必须紧扣这篇文章独有的核心主题，给出具体的画面主体与意象（严禁出现“医生和患者坐在桌子前面对面谈话”这种枯燥摆拍，也不要每次都画窗边喝茶），画面干净有呼吸感，不包含任何文字。

【文章正文】
${cleanText}

只返回合法 JSON，不要任何 Markdown 代码块包裹或额外说明：
{"titles":[{"style":"...","title":"..."}],"summary":"...","cover_prompt_cn":"..."}`;

            const raw = await window.callQuickAiText(prompt);
            const jsonMatch = raw.match(/\{[\s\S]*\}/);
            if (!jsonMatch) throw new Error('模型返回格式异常，请重试');
            const parsed = JSON.parse(jsonMatch[0]);

            currentPublishKit.platformId = spec.id;
            currentPublishKit.titles = Array.isArray(parsed.titles) ? parsed.titles.slice(0, 3) : [];
            currentPublishKit.selectedTitleIndex = 0;
            currentPublishKit.summary = String(parsed.summary || '').trim();
            currentPublishKit.coverPrompt = String(parsed.cover_prompt_cn || parsed.cover_prompt_en || '').trim();

            const titleInput = document.getElementById('kit-cover-title-input');
            if (titleInput && currentPublishKit.titles[0]?.title) {
                titleInput.value = currentPublishKit.titles[0].title;
            }
            const promptInput = document.getElementById('kit-cover-prompt-input');
            if (promptInput) {
                promptInput.value = currentPublishKit.coverPrompt;
            }

            renderPublishKitTitles(currentPublishKit.titles);
            if (summaryInput) summaryInput.value = currentPublishKit.summary;

            // 默认零消耗：优先直接复用正文已选配图进行实时排版，不自动烧 AI 生图额度
            if (currentPublishKit.coverImageObj) {
                rerenderPublishCoverCanvas();
                if (statusEl) statusEl.textContent = `${spec.name} 标题、摘要与成品封面已就绪`;
            } else {
                const imgs = renderArticleImageThumbs();
                if (imgs.length > 0) {
                    await selectArticleImageAsCover(imgs[0], 0);
                    if (statusEl) statusEl.textContent = `${spec.name} 标题、摘要与成品封面已就绪`;
                } else {
                    if (statusEl) statusEl.textContent = `标题与摘要已生成；正文暂无配图，可上传本地图或点击「AI 另画底图」`;
                }
            }
        } catch (err) {
            if (statusEl) statusEl.textContent = '生成失败：' + err.message;
            if (typeof showNotification === 'function') {
                showNotification('发稿三件套生成失败: ' + err.message, 'error');
            }
        } finally {
            if (genBtn) {
                genBtn.disabled = false;
                genBtn.textContent = '重新生成标题与摘要';
            }
        }
    }
    window.runPublishKitGeneration = runPublishKitGeneration;

    async function copyPublishCoverImage() {
        const dataUrl = currentPublishKit.coverCroppedDataUrl;
        if (!dataUrl) return;
        const btn = document.getElementById('kitCopyCoverBtn');
        const origText = btn ? btn.textContent : '复制图片';
        if (btn) {
            btn.disabled = true;
            btn.textContent = '复制中...';
        }
        try {
            // 将封面统一转为标准 PNG Blob（ClipboardItem 要求 image/png）
            const img = await loadImageForCanvas(dataUrl);
            if (!img) throw new Error('图片尚未加载完成');
            const c = document.createElement('canvas');
            c.width = img.naturalWidth || img.width;
            c.height = img.naturalHeight || img.height;
            c.getContext('2d').drawImage(img, 0, 0);
            const pngBlob = await new Promise((resolve, reject) => {
                c.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG 编码失败'))), 'image/png');
            });

            let copied = false;
            if (navigator.clipboard && typeof window.ClipboardItem !== 'undefined') {
                try {
                    await navigator.clipboard.write([new window.ClipboardItem({ 'image/png': pngBlob })]);
                    copied = true;
                } catch (e) {
                    // 回退 Tauri Clipboard API
                }
            }
            if (!copied && window.__TAURI__?.clipboardManager?.writeImage) {
                const bytes = new Uint8Array(await pngBlob.arrayBuffer());
                await window.__TAURI__.clipboardManager.writeImage(bytes);
                copied = true;
            }
            if (!copied) {
                throw new Error('当前系统剪贴板不支持直接写入图片，请点击「下载封面」');
            }
            if (typeof showNotification === 'function') {
                showNotification('封面图片已复制到剪贴板，可直接 Ctrl+V 粘贴', 'success');
            }
        } catch (err) {
            if (typeof showNotification === 'function') {
                showNotification('复制图片失败: ' + err.message, 'error');
            }
        } finally {
            if (btn) {
                btn.disabled = false;
                btn.textContent = origText;
            }
        }
    }
    window.copyPublishCoverImage = copyPublishCoverImage;

    async function downloadPublishCoverImage() {
        const dataUrl = currentPublishKit.coverCroppedDataUrl;
        if (!dataUrl) return;
        const spec = getActivePublishSpec();
        const defaultFile = `${spec.filePrefix}.jpg`;
        try {
            if (window.__TAURI__?.dialog?.save && typeof writeAsBinary === 'function' && dataUrl.startsWith('data:')) {
                const filePath = await window.__TAURI__.dialog.save({
                    defaultPath: defaultFile,
                    filters: [{ name: 'JPEG 图片', extensions: ['jpg', 'jpeg'] }]
                });
                if (!filePath) return;
                const res = await fetch(dataUrl);
                const buf = await res.arrayBuffer();
                await writeAsBinary(filePath, buf);
                if (typeof showNotification === 'function') {
                    showNotification(`${spec.coverW}×${spec.coverH} 封面图已保存`, 'success');
                }
            } else {
                const a = document.createElement('a');
                a.href = dataUrl;
                a.download = defaultFile;
                a.click();
            }
        } catch (err) {
            if (typeof showNotification === 'function') {
                showNotification('保存封面图失败: ' + err.message, 'error');
            }
        }
    }
    window.downloadPublishCoverImage = downloadPublishCoverImage;

    function insertPublishCoverToArticle() {
        const url = currentPublishKit.coverRawUrl;
        if (!url) return;
        const md = getCurrentMarkdown();
        const coverLine = `![公众号封面图](${url})\n\n`;
        let nextMd = md;
        if (/^#\s+.+\r?\n/m.test(md)) {
            nextMd = md.replace(/^(#\s+.+\r?\n)/m, `$1\n${coverLine}`);
        } else {
            nextMd = coverLine + md;
        }
        if (typeof window.syncMarkdownToLeftAndRight === 'function') {
            window.syncMarkdownToLeftAndRight(nextMd);
        }
        if (typeof showNotification === 'function') {
            showNotification('已将封面图插入正文开头', 'success');
        }
    }
    window.insertPublishCoverToArticle = insertPublishCoverToArticle;

    // =========================================================================
    // 5. 医疗科普「合规词一键体检」
    // =========================================================================
    const COMPLIANCE_RULES = [
        // 高危：广告法/医疗广告绝对化与包治承诺
        { word: '根治', suggest: '规范治疗与长期管理', level: 'high', reason: '医疗广告法禁用绝对疗效承诺词' },
        { word: '包治', suggest: '针对性诊疗', level: 'high', reason: '禁用保证治愈类用语' },
        { word: '彻底治愈', suggest: '临床缓解与规范康复', level: 'high', reason: '禁用绝对化治愈表述' },
        { word: '永不复发', suggest: '有效降低复发风险', level: 'high', reason: '禁用绝对化疗效保证' },
        { word: '百分百', suggest: '较高比例', level: 'high', reason: '禁用绝对化数据承诺' },
        { word: '100%', suggest: '较高比例', level: 'high', reason: '禁用绝对化数据承诺' },
        { word: '零风险', suggest: '风险相对可控', level: 'high', reason: '医疗行为不存在绝对零风险' },
        { word: '无任何副作用', suggest: '总体耐受性较好', level: 'high', reason: '禁用绝对无副作用宣传' },
        { word: '没有副作用', suggest: '不良反应发生率较低', level: 'high', reason: '禁用绝对无副作用宣传' },
        { word: '特效', suggest: '针对性', level: 'high', reason: '医疗科普慎用“特效”字样' },
        { word: '神效', suggest: '明显改善', level: 'high', reason: '禁用夸大疗效词汇' },
        { word: '药到病除', suggest: '有助于缓解症状', level: 'high', reason: '禁用夸大疗效成语' },
        { word: '立竿见影', suggest: '较快看到改善', level: 'high', reason: '禁用夸大起效速度表述' },
        { word: '最好', suggest: '更适合自身情况', level: 'high', reason: '广告法禁用最高级用语' },
        { word: '最佳', suggest: '较优', level: 'high', reason: '广告法禁用最高级用语' },
        { word: '第一名', suggest: '领先水平', level: 'high', reason: '广告法禁用绝对排名词' },
        { word: '全网第一', suggest: '广受关注', level: 'high', reason: '广告法禁用绝对排名词' },
        { word: '行业第一', suggest: '行业领先', level: 'high', reason: '广告法禁用绝对排名词' },
        { word: '全国第一', suggest: '国内领先', level: 'high', reason: '广告法禁用绝对排名词' },
        { word: '第一品牌', suggest: '知名品牌', level: 'high', reason: '广告法禁用绝对排名词' },
        { word: '唯一', suggest: '重要选择之一', level: 'high', reason: '广告法禁用排他绝对词' },
        { word: '顶级', suggest: '高标准', level: 'high', reason: '广告法禁用极致修饰词' },
        { word: '国家级', suggest: '规范化', level: 'high', reason: '禁止擅用国家级等权威背书词' },
        { word: '祖传', suggest: '传统经验结合现代医学', level: 'high', reason: '医疗规范限制非循证背书词' },

        // 中危：夸大/恐吓/诱导词汇
        { word: '保证治愈', suggest: '科学规范干预', level: 'med', reason: '医疗内容不得作疗效保证' },
        { word: '一针见效', suggest: '按疗程评估效果', level: 'med', reason: '涉嫌夸大治疗效果' },
        { word: '当天见效', suggest: '逐步改善症状', level: 'med', reason: '涉嫌夸大起效时间' },
        { word: '绝对安全', suggest: '安全性经临床评估较高', level: 'med', reason: '医疗操作避免使用“绝对”' },
        { word: '绝对有效', suggest: '临床研究显示具有一定获益', level: 'med', reason: '医疗操作避免使用“绝对”' },
        { word: '最安全', suggest: '安全性相对较高', level: 'med', reason: '避免使用最高级表述' },
        { word: '最有效', suggest: '临床常用且证据充分', level: 'med', reason: '避免使用最高级表述' },
        { word: '权威认证', suggest: '经相关专业机构评估', level: 'med', reason: '需有明确出处，避免泛化权威词' },
        { word: '速效', suggest: '起效相对较快', level: 'med', reason: '避免夸大起效速度' },
        { word: '奇效', suggest: '积极作用', level: 'med', reason: '避免夸大疗效' },
        { word: '救命', suggest: '关键时刻的重要应对', level: 'med', reason: '微信医疗科普易触发标题党/恐吓风控' },

        // 提示类：平台风控常见提醒
        { word: '必看', suggest: '建议收藏了解', level: 'low', reason: '易触发公众号低质诱导提示' },
        { word: '转发给家人', suggest: '欢迎分享给身边的朋友', level: 'low', reason: '避免触发微信诱导分享规则' },
        { word: '不转不是', suggest: '值得了解的健康常识', level: 'low', reason: '违反微信诱导分享规范' }
    ];

    let lastComplianceFindings = [];

    function escapeHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');
    }

    function openComplianceCheckModal() {
        if (typeof MicroModal !== 'undefined') {
            MicroModal.show('modal-compliance-check');
        }
        runComplianceScan();
    }
    window.openComplianceCheckModal = openComplianceCheckModal;

    function runComplianceScan(isManual = false) {
        const rescanBtn = document.getElementById('compRescanBtn');
        if (isManual && rescanBtn) {
            rescanBtn.disabled = true;
            rescanBtn.textContent = '扫描中...';
            setTimeout(() => {
                _doComplianceScan(true);
                rescanBtn.disabled = false;
                rescanBtn.textContent = '重新扫描';
            }, 180);
            return;
        }
        _doComplianceScan(false);
    }

    function _doComplianceScan(showToast) {
        const md = getCurrentMarkdown();
        const findings = [];
        // 排除图片链接 URL，避免误报
        const sanitizedForPos = md.replace(/!\[[^\]]*\]\([^)]+\)/g, (m) => ' '.repeat(m.length));

        COMPLIANCE_RULES.forEach((rule) => {
            let startIdx = 0;
            while (true) {
                const idx = sanitizedForPos.indexOf(rule.word, startIdx);
                if (idx === -1) break;
                const snippetStart = Math.max(0, idx - 18);
                const snippetEnd = Math.min(md.length, idx + rule.word.length + 22);
                const before = md.slice(snippetStart, idx);
                const hit = md.slice(idx, idx + rule.word.length);
                const after = md.slice(idx + rule.word.length, snippetEnd);
                findings.push({
                    ...rule,
                    index: idx,
                    snippetHtml: `${snippetStart > 0 ? '…' : ''}${escapeHtml(before)}<mark>${escapeHtml(hit)}</mark>${escapeHtml(after)}${snippetEnd < md.length ? '…' : ''}`
                });
                startIdx = idx + rule.word.length;
            }
        });

        const order = { high: 0, med: 1, low: 2 };
        findings.sort((a, b) => order[a.level] - order[b.level] || a.index - b.index);
        lastComplianceFindings = findings;

        const highCount = findings.filter((f) => f.level === 'high').length;
        const medCount = findings.filter((f) => f.level === 'med').length;
        const lowCount = findings.filter((f) => f.level === 'low').length;

        const elHigh = document.getElementById('comp-count-high');
        const elMed = document.getElementById('comp-count-med');
        const elLow = document.getElementById('comp-count-low');
        const replaceAllBtn = document.getElementById('compReplaceAllBtn');
        const listEl = document.getElementById('compliance-list');

        if (elHigh) elHigh.textContent = `高危 ${highCount}`;
        if (elMed) elMed.textContent = `中危 ${medCount}`;
        if (elLow) elLow.textContent = `提示 ${lowCount}`;
        if (replaceAllBtn) replaceAllBtn.disabled = findings.length === 0;

        const nowTime = new Date().toTimeString().slice(0, 8);
        const pureLen = md.replace(/!\[[^\]]*\]\([^)]+\)/g, '').replace(/\s+/g, '').length;

        if (showToast && typeof showNotification === 'function') {
            showNotification(
                findings.length === 0
                    ? `已完成扫描（${pureLen} 字），未发现风险词`
                    : `扫描完成：共发现 ${findings.length} 处风险表述`,
                findings.length === 0 ? 'success' : 'warning'
            );
        }

        if (!listEl) return;
        if (findings.length === 0) {
            listEl.innerHTML =
                `<div class="comp-pass-banner">未检测到常见医疗违禁词或绝对化风险表述，当前文章合规度良好。<div style="margin-top:6px;font-size:11.5px;font-weight:400;opacity:0.78;">已扫描 ${pureLen} 字 · 检测时间 ${nowTime}</div></div>`;
            return;
        }

        const levelLabel = { high: '高危', med: '中危', low: '提示' };
        const levelClass = { high: 'comp-high', med: 'comp-med', low: 'comp-low' };

        listEl.innerHTML = findings
            .map((item, idx) => `
                <div class="comp-item">
                    <div class="comp-item-main">
                        <div class="comp-item-top">
                            <span class="comp-stat ${levelClass[item.level]}">${levelLabel[item.level]}</span>
                            <span class="comp-word">${escapeHtml(item.word)}</span>
                            <span class="comp-arrow">→</span>
                            <span class="comp-suggest">${escapeHtml(item.suggest)}</span>
                            <span class="comp-reason">${escapeHtml(item.reason)}</span>
                        </div>
                        <div class="comp-snippet">${item.snippetHtml}</div>
                    </div>
                    <button type="button" class="kit-mini-btn kit-mini-btn-dark" onclick="replaceSingleComplianceIssue(${idx})">替换</button>
                </div>
            `)
            .join('');
    }
    window.runComplianceScan = runComplianceScan;

    function replaceSingleComplianceIssue(idx) {
        const item = lastComplianceFindings[idx];
        if (!item) return;
        const md = getCurrentMarkdown();
        const nextMd = md.replace(item.word, item.suggest);
        if (nextMd !== md && typeof window.syncMarkdownToLeftAndRight === 'function') {
            window.syncMarkdownToLeftAndRight(nextMd);
            if (typeof showNotification === 'function') {
                showNotification(`已将「${item.word}」替换为「${item.suggest}」`, 'success');
            }
            runComplianceScan();
        }
    }
    window.replaceSingleComplianceIssue = replaceSingleComplianceIssue;

    function replaceAllComplianceIssues() {
        if (!lastComplianceFindings.length) return;
        let md = getCurrentMarkdown();
        const uniqueRules = new Map();
        lastComplianceFindings.forEach((f) => uniqueRules.set(f.word, f.suggest));
        let count = 0;
        uniqueRules.forEach((suggest, word) => {
            const parts = md.split(word);
            if (parts.length > 1) {
                count += parts.length - 1;
                md = parts.join(suggest);
            }
        });
        if (count > 0 && typeof window.syncMarkdownToLeftAndRight === 'function') {
            window.syncMarkdownToLeftAndRight(md);
            if (typeof showNotification === 'function') {
                showNotification(`已完成 ${count} 处合规词一键替换`, 'success');
            }
            runComplianceScan();
        }
    }
    window.replaceAllComplianceIssues = replaceAllComplianceIssues;

    async function runComplianceAiPolish() {
        const md = getCurrentMarkdown().trim();
        if (!md) return;
        const btn = document.getElementById('compAiPolishBtn');
        if (!window.callQuickAiText) {
            if (typeof showNotification === 'function') showNotification('AI 通道未就绪', 'error');
            return;
        }
        if (btn) {
            btn.disabled = true;
            btn.textContent = 'AI 润色中...';
        }
        try {
            const prompt = `你是资深医疗健康内容合规审核编辑。请在不改变原文结构、Markdown 排版和所有图片链接的前提下，温和改写全文中所有可能违反《广告法》或微信公众号医疗健康规范的绝对化、夸大疗效、诱导分享词汇，使其更加客观、严谨、专业且有温度。

【严格要求】
1. 完整保留所有 Markdown 标题、加粗、列表与 ![...](...) 图片链接，绝对不能删除或修改任何图片 URL。
2. 只输出润色后的完整 Markdown 正文，不要附加任何说明。

【原文】
${md}`;
            const polished = await window.callQuickAiText(prompt, { timeoutMs: 120000 });
            if (polished && typeof window.syncMarkdownToLeftAndRight === 'function') {
                window.syncMarkdownToLeftAndRight(polished);
                runComplianceScan();
                if (typeof showNotification === 'function') {
                    showNotification('AI 深度合规润色已完成并同步正文', 'success');
                }
            }
        } catch (err) {
            if (typeof showNotification === 'function') {
                showNotification('AI 合规润色失败: ' + err.message, 'error');
            }
        } finally {
            if (btn) {
                btn.disabled = false;
                btn.textContent = 'AI 深度合规润色';
            }
        }
    }
    window.runComplianceAiPolish = runComplianceAiPolish;

    // =========================================================================
    // 6. 自定义主题 · 一键复制 AI 主题生成提示词
    // =========================================================================
    const AI_THEME_CSS_PROMPT = `你是一位顶级的微信公众号与瑞士平面期刊视觉设计师。请帮我设计一套高辨识度、克制高级、适合手机阅读的 Markdown 排版 CSS 主题。

【风格要求】（请替换为你想要的风格，例如：高端医美香槟金、口腔医院清新蓝白、瑞士黑白灰画廊、国风茶道宣纸感、母婴温柔奶油杏等）
风格描述：高级杂志感 / 医疗健康科普风

【高级审美设计原则（告别廉价模板感与对比度灾难）】
1. 配色克制与高对比度：主色不超过 1 种，辅色用极低饱和度浅底（如暖白/浅灰/极淡主题色），正文一律用舒适深灰（如 #27272a 或 #334155），严禁纯黑 #000000 和刺眼荧光色；所有文字与背景色必须保持高对比度（禁止深色底配深色字或浅色字配浅底）。
2. 标题（h2）克制规范：#dazhao h2 字号建议控制在 16px~17px（避免过大字号在手机屏折行掉孤字），优先采用底部分割线、左侧细竖线或极浅底色卡片，**严禁给 #dazhao h2 使用深色实底、渐变背景（linear-gradient）、box-shadow 或 display: table 胶囊**，避免在微信内联后出现怪异色块或折行错位。
3. 强辨识度细节：在重点加粗（strong，如利落细下划线或轻底光）、引用块（blockquote 轻卡片）、表格表头做出统一且有记忆点的杂志级排版层次，避免千篇一律的厚重花哨边框。
4. 呼吸感排版：正文字号 15px，行高 1.85~1.92，字间距 0.04em~0.05em，段间距与标题上下留白充足。

【必须完整覆盖的 16 项选择器（不得遗漏任何一项，全部以 #dazhao 开头）】
1. 容器与正文：#dazhao、#dazhao p
2. 四级标题：#dazhao h1、#dazhao h2、#dazhao h3、#dazhao h4
3. 强调与链接：#dazhao strong、#dazhao em、#dazhao a
4. 引用块：#dazhao blockquote、#dazhao blockquote p
5. 列表与分割线：#dazhao ul、#dazhao ol、#dazhao li、#dazhao hr（列表须使用标准 list-style-type 与 padding-left: 1.4em，禁止用 ::before 伪元素绘制圆点以免发布后出现双符号）
6. 图片自适应：必须包含 #dazhao img { display: block; max-width: 100%; height: auto; margin: 18px auto; border-radius: 8px; }
7. 表格：#dazhao table、#dazhao th、#dazhao td
8. 代码/术语标签：#dazhao code、#dazhao pre、#dazhao pre code
9. 外链脚注：#dazhao .footnote、#dazhao #footnotes p、#dazhao .footnote-num、#dazhao .footnote-txt

【微信公众号兼容性铁律】
1. 严禁使用 @import、@font-face、position: fixed/sticky、animation、:hover 伪类、::before/::after 伪元素文字、linear-gradient 渐变文字/标题块或复杂 CSS 变量嵌套（微信后台粘贴或内联时极易错乱或被过滤）。
2. 只输出纯 CSS 代码本身，不要任何解释文字或 Markdown 代码块之外的说明，方便我直接复制粘贴进主题编辑器。`;

    async function copyAiThemePrompt() {
        await copyPlainText(
            AI_THEME_CSS_PROMPT,
            '已复制 AI 主题提示词！发给任意 AI 后，将生成的 CSS 粘贴到左侧即可实时预览并保存'
        );
    }
    window.copyAiThemePrompt = copyAiThemePrompt;

    // =========================================================================
    // 7. 底部状态栏 · 一键插入文内高阶排版卡片
    // =========================================================================
    const EDITORIAL_CARD_TEMPLATES = {
        compare: `\n:::compare\n误区：很多人以为没有不舒服，就不需要做定期检查。\n真相：许多早期变化并无明显症状，规范体检才能把主动权握在自己手里。\n:::\n`,
        stat: `\n:::stat\n数字：80%\n标题：早筛查、早干预可显著降低健康风险\n说明：建议每年保持一次规范的专科健康检查。\n:::\n`,
        tip: `\n:::tip 医生提醒\n如出现持续不适或指标异常，请及时前往正规医疗机构由专科医生评估，切勿自行用药延误时机。\n:::\n`,
        orgcard: `\n:::orgcard\n名称：机构或品牌名称\n营业时间：08:00 - 17:30\n联系方式：请填写咨询电话或微信号\n地点：请填写详细地址（线上/上门业务可删除此行）\n:::\n`
    };

    function toggleCardInsertMenu(e) {
        if (e) e.stopPropagation();
        const menu = document.getElementById('cardInsertMenu');
        if (menu) menu.classList.toggle('open');
    }
    window.toggleCardInsertMenu = toggleCardInsertMenu;

    function insertEditorialCard(kind) {
        let tpl = EDITORIAL_CARD_TEMPLATES[kind];
        if (kind === 'orgcard' && typeof window.buildCompactOrgFooterMarkdown === 'function') {
            const modeVal = document.getElementById('ai-mode')?.value || 'medical';
            const dynamicOrg = window.buildCompactOrgFooterMarkdown(modeVal);
            if (dynamicOrg && dynamicOrg.trim()) {
                tpl = dynamicOrg;
            }
        }
        const menu = document.getElementById('cardInsertMenu');
        if (menu) menu.classList.remove('open');
        if (!tpl) return;
        const leftFrame = document.getElementById('leftFrame');
        if (leftFrame && leftFrame.contentWindow) {
            leftFrame.contentWindow.postMessage({ type: 'insertAtCursor', value: tpl }, '*');
            if (typeof showNotification === 'function') {
                showNotification(
                    kind === 'orgcard' ? '已插入当前机构信息底卡，可直接修改或保留' : '已插入排版卡片，直接修改文字即可实时预览',
                    'success'
                );
            }
        }
    }
    window.insertEditorialCard = insertEditorialCard;

    document.addEventListener('click', (e) => {
        const wrap = document.getElementById('cardInsertWrap');
        const menu = document.getElementById('cardInsertMenu');
        if (menu && menu.classList.contains('open') && wrap && !wrap.contains(e.target)) {
            menu.classList.remove('open');
        }
    });

    // =========================================================================
    // 8. 排版主题 · 一键换品牌色（按主题独立记忆，保留版式结构秒换全套色系）
    // =========================================================================
    const THEME_ACCENT_KEY = 'dazhao_theme_accent_map_v1';

    function loadAccentMap() {
        try {
            return JSON.parse(localStorage.getItem(THEME_ACCENT_KEY) || '{}');
        } catch (e) {
            return {};
        }
    }

    function getThemeAccentColor(themeId) {
        const id = themeId || (typeof window.getSelectedThemeId === 'function' ? window.getSelectedThemeId() : 'default');
        const map = loadAccentMap();
        return map[id] || '';
    }
    window.getThemeAccentColor = getThemeAccentColor;

    function syncThemeAccentPaletteUI() {
        const activeColor = getThemeAccentColor();
        const resetBtn = document.getElementById('themeAccentResetBtn');
        if (resetBtn) {
            resetBtn.classList.toggle('active', !!activeColor);
        }
        document.querySelectorAll('#themeAccentSwatches .accent-dot').forEach((dot) => {
            const c = (dot.dataset.color || '').toLowerCase();
            dot.classList.toggle('selected', !!activeColor && c === activeColor.toLowerCase());
        });
        const picker = document.getElementById('themeAccentCustomPicker');
        if (picker && /^#[0-9a-f]{6}$/i.test(activeColor)) {
            picker.value = activeColor;
        }
    }
    window.syncThemeAccentPaletteUI = syncThemeAccentPaletteUI;

    function setThemeAccentColor(hexColor) {
        if (!/^#[0-9a-f]{6}$/i.test(String(hexColor || ''))) return;
        const id = typeof window.getSelectedThemeId === 'function' ? window.getSelectedThemeId() : 'default';
        const map = loadAccentMap();
        map[id] = hexColor;
        try {
            localStorage.setItem(THEME_ACCENT_KEY, JSON.stringify(map));
        } catch (e) { /* ignore */ }
        syncThemeAccentPaletteUI();
        if (typeof window.triggerPreviewUpdate === 'function') {
            window.triggerPreviewUpdate();
        }
    }
    window.setThemeAccentColor = setThemeAccentColor;

    function resetThemeAccentColor() {
        const id = typeof window.getSelectedThemeId === 'function' ? window.getSelectedThemeId() : 'default';
        const map = loadAccentMap();
        delete map[id];
        try {
            localStorage.setItem(THEME_ACCENT_KEY, JSON.stringify(map));
        } catch (e) { /* ignore */ }
        syncThemeAccentPaletteUI();
        if (typeof window.triggerPreviewUpdate === 'function') {
            window.triggerPreviewUpdate();
        }
        if (typeof showNotification === 'function') {
            showNotification('已还原当前主题原始配色', 'info');
        }
    }
    window.resetThemeAccentColor = resetThemeAccentColor;

    // =========================================================================
    // 9. 贴图号（小绿书 / 抖音图文 / 小红书）· 6 套高定图片主题 + 主题封面首图引擎
    // =========================================================================
    let currentCarouselSkin = 'apple-memo'; // 'apple-memo' | 'paper' | 'medical' | 'editorial' | 'brutal' | 'dark'
    let renderedCarouselCards = []; // [{ label, dataUrl }]

    const CAROUSEL_SKINS = {
        'apple-memo': {
            name: '备忘录',
            bg: '#f2f2f7',
            cardBg: '#ffffff',
            border: 'rgba(24,24,27,0.08)',
            numColor: '#f59e0b',
            accent: '#eab308',
            highlightBg: '#fef08a',
            titleColor: '#1c1c1e',
            bodyColor: '#3a3a3c',
            mutedColor: '#8e8e93',
            texture: 'memo'
        },
        paper: {
            name: '暖白手账',
            bg: '#faf6ef',
            cardBg: '#fffdf9',
            border: '#f0e2cc',
            numColor: '#f5d0a9',
            accent: '#d97706',
            highlightBg: '#ffedd5',
            titleColor: '#7c2d12',
            bodyColor: '#44403c',
            mutedColor: '#a8a29e',
            texture: 'dots'
        },
        medical: {
            name: '三甲医典',
            bg: '#eef5ff',
            cardBg: '#ffffff',
            border: '#cfe0fc',
            numColor: '#dbeafe',
            accent: '#1d4ed8',
            highlightBg: '#dbeafe',
            titleColor: '#0f295c',
            bodyColor: '#334155',
            mutedColor: '#64748b',
            texture: 'medical'
        },
        editorial: {
            name: '杂志画报',
            bg: '#f4f4f2',
            cardBg: '#ffffff',
            border: '#18181b',
            numColor: '#e4e4e7',
            accent: '#0f766e',
            highlightBg: '#ccfbf1',
            titleColor: '#111111',
            bodyColor: '#3f3f46',
            mutedColor: '#71717a',
            texture: 'editorial'
        },
        brutal: {
            name: '多巴胺贴纸',
            bg: '#fef08a',
            cardBg: '#ffffff',
            border: '#18181b',
            numColor: '#18181b',
            accent: '#f97316',
            highlightBg: '#bef264',
            titleColor: '#111111',
            bodyColor: '#27272a',
            mutedColor: '#52525b',
            texture: 'grid'
        },
        dark: {
            name: '黑金杂志',
            bg: '#111114',
            cardBg: '#1b1b20',
            border: 'rgba(230,198,124,0.34)',
            numColor: 'rgba(230,198,124,0.22)',
            accent: '#e6c67c',
            highlightBg: 'rgba(230,198,124,0.18)',
            titleColor: '#f8f2e4',
            bodyColor: '#d4d4d8',
            mutedColor: '#8c8c96',
            texture: 'dark-gold'
        }
    };

    // 第 7 套「自定义图片主题」状态（按机构主体自动持久化：品牌主色 + 版式骨架 + 装饰样式 + 可选画面元素 + 上传底图）
    let _customCardBgImageObj = null;
    let _customCardBgLoadedDataUrl = '';

    function getCustomCardThemeStorageKey() {
        const profileId = localStorage.getItem('active_hospital_profile_id') || 'default';
        return `dazhao_cf_custom_theme_${profileId}`;
    }

    const DEFAULT_ELEMENT_BOXES = {
        stampBox: { x: 732, y: 972, scale: 1 },
        interactBox: { x: 262, y: 1022, scale: 1 },
        stickersBox: { x: 145, y: 962, scale: 1 }
    };

    function sanitizeElementBox(raw, fallback) {
        if (!raw || typeof raw !== 'object') return { ...fallback };
        return {
            x: typeof raw.x === 'number' ? Math.max(80, Math.min(820, raw.x)) : fallback.x,
            y: typeof raw.y === 'number' ? Math.max(100, Math.min(1100, raw.y)) : fallback.y,
            scale: typeof raw.scale === 'number' ? Math.max(0.5, Math.min(2.0, raw.scale)) : fallback.scale
        };
    }

    function getCustomCardThemeConfig() {
        try {
            const raw = localStorage.getItem(getCustomCardThemeStorageKey());
            if (raw) {
                const parsed = JSON.parse(raw);
                const validLayouts = ['dopamine', 'dome', 'aurora', 'magazine', 'sticker'];
                const validDecors = ['none', 'tape', 'binder', 'window', 'stamp'];
                const els = parsed.elements && typeof parsed.elements === 'object' ? parsed.elements : {};
                return {
                    accent: /^#[0-9a-f]{6}$/i.test(parsed.accent || '') ? parsed.accent : '#ff4d8d',
                    layout: validLayouts.includes(parsed.layout) ? parsed.layout : 'dopamine',
                    decor: validDecors.includes(parsed.decor) ? parsed.decor : 'none',
                    elements: {
                        stamp: els.stamp !== false,
                        wave: els.wave !== false,
                        interact: els.interact !== false,
                        stickers: els.stickers === true,
                        stampBox: sanitizeElementBox(els.stampBox, DEFAULT_ELEMENT_BOXES.stampBox),
                        interactBox: sanitizeElementBox(els.interactBox, DEFAULT_ELEMENT_BOXES.interactBox),
                        stickersBox: sanitizeElementBox(els.stickersBox, DEFAULT_ELEMENT_BOXES.stickersBox)
                    },
                    footer: typeof parsed.footer === 'string' ? parsed.footer : '',
                    bgDataUrl: typeof parsed.bgDataUrl === 'string' ? parsed.bgDataUrl : '',
                    bgOpacity: typeof parsed.bgOpacity === 'number' ? Math.max(10, Math.min(80, parsed.bgOpacity)) : 25
                };
            }
        } catch (e) {}
        return {
            accent: '#ff4d8d',
            layout: 'dopamine',
            decor: 'none',
            elements: {
                stamp: true,
                wave: true,
                interact: true,
                stickers: false,
                stampBox: { ...DEFAULT_ELEMENT_BOXES.stampBox },
                interactBox: { ...DEFAULT_ELEMENT_BOXES.interactBox },
                stickersBox: { ...DEFAULT_ELEMENT_BOXES.stickersBox }
            },
            footer: '',
            bgDataUrl: '',
            bgOpacity: 25
        };
    }

    function saveCustomCardThemeConfig(patch) {
        const cur = getCustomCardThemeConfig();
        const next = { ...cur, ...patch };
        try {
            localStorage.setItem(getCustomCardThemeStorageKey(), JSON.stringify(next));
        } catch (e) {
            if (typeof showNotification === 'function') {
                showNotification('底图体积过大，保存失败，请换一张小一点的图片', 'warning');
            }
        }
        return next;
    }

    function hexToRgbTuple(hex) {
        const clean = (hex || '#0f766e').replace('#', '');
        return [
            parseInt(clean.slice(0, 2), 16) || 15,
            parseInt(clean.slice(2, 4), 16) || 118,
            parseInt(clean.slice(4, 6), 16) || 110
        ];
    }

    function deriveCustomCardSkin(hex) {
        const [r, g, b] = hexToRgbTuple(hex);
        const mix = (ratio) => {
            const toH = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
            return `#${toH(r + (255 - r) * ratio)}${toH(g + (255 - g) * ratio)}${toH(b + (255 - b) * ratio)}`;
        };
        const dark = (ratio) => {
            const toH = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
            return `#${toH(r * (1 - ratio))}${toH(g * (1 - ratio))}${toH(b * (1 - ratio))}`;
        };
        // 在色相环旋转 +55° 自动算出高饱和多巴胺撞色（无论选什么主色都活力高级）
        const rn = r / 255, gn = g / 255, bn = b / 255;
        const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn);
        let h = 0;
        if (max !== min) {
            const d = max - min;
            if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) * 60;
            else if (max === gn) h = ((bn - rn) / d + 2) * 60;
            else h = ((rn - gn) / d + 4) * 60;
        }
        const clashH = (h + 52) % 360;
        const clash2H = (h + 150) % 360;
        const presetClashMap = {
            '#ff4d8d': { clashColor: '#fbbf24', clashPop: '#6ee7b7' },
            '#10b981': { clashColor: '#38bdf8', clashPop: '#fde047' },
            '#ff6b35': { clashColor: '#facc15', clashPop: '#f9a8d4' },
            '#8b5cf6': { clashColor: '#f472b6', clashPop: '#7dd3fc' },
            '#3b82f6': { clashColor: '#2dd4bf', clashPop: '#fef08a' },
            '#0f766e': { clashColor: '#38bdf8', clashPop: '#a7f3d0' }
        };
        const preset = presetClashMap[(hex || '').toLowerCase()];
        return {
            name: '品牌定制',
            bg: mix(0.92),
            cardBg: '#ffffff',
            border: mix(0.74),
            numColor: mix(0.76),
            accent: hex,
            clashColor: preset ? preset.clashColor : `hsl(${Math.round(clashH)}, 95%, 64%)`,
            clashSoft: `hsl(${Math.round(clashH)}, 95%, 84%)`,
            clashPop: preset ? preset.clashPop : `hsl(${Math.round(clash2H)}, 88%, 74%)`,
            accentRgba: (a) => `rgba(${r},${g},${b},${a})`,
            highlightBg: mix(0.82),
            titleColor: dark(0.35),
            bodyColor: '#334155',
            mutedColor: '#64748b',
            texture: 'custom'
        };
    }

    function resolveActiveCarouselSkin() {
        if (currentCarouselSkin === 'custom') {
            const cfg = getCustomCardThemeConfig();
            return { skinId: 'custom', skin: deriveCustomCardSkin(cfg.accent), customCfg: cfg };
        }
        const skinId = CAROUSEL_SKINS[currentCarouselSkin] ? currentCarouselSkin : 'apple-memo';
        return { skinId, skin: CAROUSEL_SKINS[skinId], customCfg: null };
    }

    function getCurrentCardFeedSkinLabel() {
        if (currentCarouselSkin === 'custom') {
            const cfg = getCustomCardThemeConfig();
            return cfg?.name ? `自定义(${cfg.name})` : '自定义';
        }
        const activePill = document.querySelector('#cf-skin-pills .cf-pill.active');
        if (activePill) return activePill.textContent.trim();
        const skinId = CAROUSEL_SKINS[currentCarouselSkin] ? currentCarouselSkin : 'apple-memo';
        return CAROUSEL_SKINS[skinId]?.name || '备忘录';
    }
    window.getCurrentCardFeedSkinLabel = getCurrentCardFeedSkinLabel;

    async function ensureCustomCardBgLoaded() {
        const cfg = getCustomCardThemeConfig();
        if (!cfg.bgDataUrl) {
            _customCardBgImageObj = null;
            _customCardBgLoadedDataUrl = '';
            return null;
        }
        if (_customCardBgLoadedDataUrl === cfg.bgDataUrl && _customCardBgImageObj) {
            return _customCardBgImageObj;
        }
        const img = await loadImageForCanvas(cfg.bgDataUrl);
        _customCardBgImageObj = img || null;
        _customCardBgLoadedDataUrl = img ? cfg.bgDataUrl : '';
        return _customCardBgImageObj;
    }

    function syncCustomCardThemePanelUI() {
        const panel = document.getElementById('cf-custom-theme-panel');
        if (panel) panel.style.display = currentCarouselSkin === 'custom' ? 'block' : 'none';
        const cfg = getCustomCardThemeConfig();
        const colorEl = document.getElementById('cf-custom-color');
        const footerEl = document.getElementById('cf-custom-footer');
        const clearBtn = document.getElementById('cf-clear-bg-btn');
        const statusEl = document.getElementById('cf-custom-bg-status');
        const opWrap = document.getElementById('cf-bg-opacity-wrap');
        const opInput = document.getElementById('cf-bg-opacity');
        const opVal = document.getElementById('cf-bg-opacity-val');
        if (colorEl) colorEl.value = cfg.accent;
        if (footerEl && document.activeElement !== footerEl) footerEl.value = cfg.footer || '';
        if (clearBtn) clearBtn.style.display = cfg.bgDataUrl ? 'inline-block' : 'none';
        if (opWrap) opWrap.style.display = cfg.bgDataUrl ? 'inline-flex' : 'none';
        if (opInput) opInput.value = String(cfg.bgOpacity || 25);
        if (opVal) opVal.textContent = `${cfg.bgOpacity || 25}%`;
        if (statusEl) statusEl.textContent = '';
        document.querySelectorAll('#cf-custom-layout-pills .cf-pill').forEach((btn) => {
            btn.classList.toggle('active', btn.dataset.layout === cfg.layout);
        });
        document.querySelectorAll('#cf-custom-decor-pills .cf-pill').forEach((btn) => {
            btn.classList.toggle('active', btn.dataset.decor === cfg.decor);
        });
        const els = cfg.elements || {};
        const elStamp = document.getElementById('cf-el-stamp');
        const elWave = document.getElementById('cf-el-wave');
        const elInteract = document.getElementById('cf-el-interact');
        const elStickers = document.getElementById('cf-el-stickers');
        if (elStamp) elStamp.checked = els.stamp !== false;
        if (elWave) elWave.checked = els.wave !== false;
        if (elInteract) elInteract.checked = els.interact !== false;
        if (elStickers) elStickers.checked = els.stickers === true;
    }

    function onCardCustomElementsChange() {
        const cur = getCustomCardThemeConfig().elements || {};
        const nextEls = {
            ...cur,
            stamp: document.getElementById('cf-el-stamp')?.checked !== false,
            wave: document.getElementById('cf-el-wave')?.checked !== false,
            interact: document.getElementById('cf-el-interact')?.checked !== false,
            stickers: document.getElementById('cf-el-stickers')?.checked === true
        };
        saveCustomCardThemeConfig({ elements: nextEls });
        syncCustomCardThemePanelUI();
        scheduleCardFeedWorkspaceRender();
    }
    window.onCardCustomElementsChange = onCardCustomElementsChange;

    function setCardCustomLayout(layout, btn) {
        saveCustomCardThemeConfig({ layout });
        document.querySelectorAll('#cf-custom-layout-pills .cf-pill').forEach((p) => p.classList.remove('active'));
        if (btn) btn.classList.add('active');
        scheduleCardFeedWorkspaceRender();
    }
    window.setCardCustomLayout = setCardCustomLayout;

    function setCardCustomDecor(decor, btn) {
        saveCustomCardThemeConfig({ decor });
        document.querySelectorAll('#cf-custom-decor-pills .cf-pill').forEach((p) => p.classList.remove('active'));
        if (btn) btn.classList.add('active');
        scheduleCardFeedWorkspaceRender();
    }
    window.setCardCustomDecor = setCardCustomDecor;

    function onCardCustomBgOpacityChange(val) {
        const num = Math.max(10, Math.min(80, Number(val) || 25));
        saveCustomCardThemeConfig({ bgOpacity: num });
        const valEl = document.getElementById('cf-bg-opacity-val');
        if (valEl) valEl.textContent = `${num}%`;
        scheduleCardFeedWorkspaceRender();
    }
    window.onCardCustomBgOpacityChange = onCardCustomBgOpacityChange;

    function setCardCustomColor(hex) {
        if (!/^#[0-9a-f]{6}$/i.test(hex || '')) return;
        saveCustomCardThemeConfig({ accent: hex });
        const colorEl = document.getElementById('cf-custom-color');
        if (colorEl) colorEl.value = hex;
        scheduleCardFeedWorkspaceRender();
    }
    window.setCardCustomColor = setCardCustomColor;

    function onCardCustomFooterChange(val) {
        saveCustomCardThemeConfig({ footer: String(val || '') });
        scheduleCardFeedWorkspaceRender();
    }
    window.onCardCustomFooterChange = onCardCustomFooterChange;

    function handleCardCustomBgUpload(evt) {
        const file = evt?.target?.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
            const img = new Image();
            img.onload = () => {
                // 压缩至 900×1200 以内保证清晰度同时避免超出 localStorage 容量
                const c = document.createElement('canvas');
                c.width = 900;
                c.height = 1200;
                const ctx = c.getContext('2d');
                drawImageCover(ctx, img, 0, 0, 900, 1200);
                const dataUrl = c.toDataURL('image/jpeg', 0.86);
                saveCustomCardThemeConfig({ bgDataUrl: dataUrl });
                _customCardBgImageObj = null;
                _customCardBgLoadedDataUrl = '';
                syncCustomCardThemePanelUI();
                renderCardFeedWorkspace();
                if (typeof showNotification === 'function') {
                    showNotification('已保存本机构专属 3:4 品牌底图', 'success');
                }
            };
            img.src = reader.result;
        };
        reader.readAsDataURL(file);
        evt.target.value = '';
    }
    window.handleCardCustomBgUpload = handleCardCustomBgUpload;

    function clearCardCustomBg() {
        saveCustomCardThemeConfig({ bgDataUrl: '' });
        _customCardBgImageObj = null;
        _customCardBgLoadedDataUrl = '';
        syncCustomCardThemePanelUI();
        renderCardFeedWorkspace();
        if (typeof showNotification === 'function') {
            showNotification('已清除品牌底图，恢复纯色主题', 'info');
        }
    }
    window.clearCardCustomBg = clearCardCustomBg;

    function drawRadialGlow(ctx, x, y, r, colorStart, colorEnd) {
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, colorStart);
        g.addColorStop(1, colorEnd);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 900, 1200);
    }

    function drawFourPointStar(ctx, cx, cy, outerR, innerR, fill) {
        ctx.save();
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
            const r = i % 2 === 0 ? outerR : innerR;
            const angle = (i * Math.PI) / 4;
            const px = cx + Math.cos(angle) * r;
            const py = cy + Math.sin(angle) * r;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.restore();
    }

    function drawCustomCardDecoration(ctx, W, H, skin, decorId, pad) {
        if (!decorId || decorId === 'none') return;
        const accentSoft = typeof skin.accentRgba === 'function' ? skin.accentRgba(0.24) : 'rgba(255,77,141,0.24)';
        const accentMid = typeof skin.accentRgba === 'function' ? skin.accentRgba(0.55) : skin.accent;

        if (decorId === 'tape') {
            // 顶部居中微倾半透明仿真和纸胶带
            ctx.save();
            ctx.translate(W / 2, pad);
            ctx.rotate(-0.03);
            drawRoundedRect(ctx, -104, -18, 208, 36, 4);
            ctx.fillStyle = typeof skin.accentRgba === 'function' ? skin.accentRgba(0.36) : 'rgba(251,146,60,0.36)';
            ctx.fill();
            ctx.restore();
        } else if (decorId === 'binder') {
            // 顶部仿真金属活页笔记本装订孔与圆环
            const count = 9;
            const startX = 128;
            const step = (W - startX * 2) / (count - 1);
            for (let i = 0; i < count; i++) {
                const bx = startX + i * step;
                ctx.fillStyle = skin.bg || '#e4e4e7';
                ctx.beginPath();
                ctx.arc(bx, pad + 26, 9, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = 'rgba(24,24,27,0.18)';
                ctx.lineWidth = 1.5;
                ctx.stroke();
                ctx.strokeStyle = '#52525b';
                ctx.lineWidth = 4;
                ctx.beginPath();
                ctx.moveTo(bx, pad - 12);
                ctx.lineTo(bx, pad + 24);
                ctx.stroke();
            }
        } else if (decorId === 'window') {
            // 仿真 macOS 弹窗三色圆点顶栏
            const dotY = pad + 26;
            const dots = [
                { x: pad + 34, c: '#ff5f56' },
                { x: pad + 58, c: '#ffbd2e' },
                { x: pad + 82, c: '#27c93f' }
            ];
            dots.forEach((d) => {
                ctx.fillStyle = d.c;
                ctx.beginPath();
                ctx.arc(d.x, dotY, 7.5, 0, Math.PI * 2);
                ctx.fill();
            });
            ctx.strokeStyle = 'rgba(24,24,27,0.08)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(pad + 16, pad + 50);
            ctx.lineTo(W - pad - 16, pad + 50);
            ctx.stroke();
        } else if (decorId === 'stamp') {
            // 画报四角 L 型取景角线
            const m = pad + 22;
            const len = 28;
            ctx.strokeStyle = accentMid;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(m, m + len); ctx.lineTo(m, m); ctx.lineTo(m + len, m);
            ctx.moveTo(W - m - len, m); ctx.lineTo(W - m, m); ctx.lineTo(W - m, m + len);
            ctx.moveTo(m, H - m - len); ctx.lineTo(m, H - m); ctx.lineTo(m + len, H - m);
            ctx.moveTo(W - m - len, H - m); ctx.lineTo(W - m, H - m); ctx.lineTo(W - m, H - m - len);
            ctx.stroke();
        }
    }

    // 精绘 4 款小红书/手账爆款「画面元素」：干货印章、互动图标条、治愈贴纸（读取自由拖拽坐标与独立缩放）
    function drawCustomCardElements(ctx, W, H, skin, elements = {}) {
        const fontFamily = '"PingFang SC", "Microsoft YaHei UI", sans-serif';
        const accentSoft = typeof skin.accentRgba === 'function' ? skin.accentRgba(0.18) : 'rgba(255,77,141,0.18)';
        const accentMid = typeof skin.accentRgba === 'function' ? skin.accentRgba(0.72) : skin.accent;

        // 1. 干货印章（自由中心坐标 + 独立缩放）
        if (elements.stamp !== false) {
            const box = sanitizeElementBox(elements.stampBox, DEFAULT_ELEMENT_BOXES.stampBox);
            ctx.save();
            ctx.translate(box.x, box.y);
            ctx.scale(box.scale, box.scale);
            ctx.rotate(-0.2);

            // 外虚线圈
            ctx.strokeStyle = accentMid;
            ctx.lineWidth = 2.5;
            ctx.setLineDash([6, 5]);
            ctx.beginPath();
            ctx.arc(0, 0, 74, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);

            // 内实线环 + 淡底填充
            ctx.fillStyle = typeof skin.accentRgba === 'function' ? skin.accentRgba(0.06) : 'rgba(255,77,141,0.06)';
            ctx.beginPath();
            ctx.arc(0, 0, 64, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = accentMid;
            ctx.lineWidth = 2;
            ctx.stroke();

            // 居中印章大字 + 上下星标
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.font = `700 13px Arial, sans-serif`;
            ctx.fillStyle = accentMid;
            ctx.fillText('★  干货认证  ★', 0, -28);
            ctx.font = `900 24px ${fontFamily}`;
            ctx.fillStyle = skin.accent;
            ctx.fillText('建议收藏', 0, 2);
            ctx.font = `700 12px Arial, sans-serif`;
            ctx.fillStyle = accentMid;
            ctx.fillText('MUST READ', 0, 30);
            ctx.restore();
            ctx.textAlign = 'left';
            ctx.textBaseline = 'top';
        }

        // 2. 底部互动图标胶囊条（自由中心坐标 + 独立缩放）
        if (elements.interact !== false) {
            const box = sanitizeElementBox(elements.interactBox, DEFAULT_ELEMENT_BOXES.interactBox);
            const barW = 356;
            const barH = 44;
            ctx.save();
            ctx.translate(box.x, box.y);
            ctx.scale(box.scale, box.scale);
            drawRoundedRect(ctx, -barW / 2, -barH / 2, barW, barH, 22);
            ctx.fillStyle = typeof skin.accentRgba === 'function' ? skin.accentRgba(0.08) : '#f4f4f5';
            ctx.fill();
            ctx.strokeStyle = accentSoft;
            ctx.lineWidth = 1.5;
            ctx.stroke();

            ctx.font = `600 20px ${fontFamily}`;
            ctx.fillStyle = skin.titleColor;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('♡ 点赞     ☆ 收藏     ↗ 转发', 0, 1);
            ctx.restore();
            ctx.textAlign = 'left';
            ctx.textBaseline = 'top';
        }

        // 3. 治愈手绘小贴纸（自由中心坐标 + 独立缩放）
        if (elements.stickers === true) {
            const box = sanitizeElementBox(elements.stickersBox, DEFAULT_ELEMENT_BOXES.stickersBox);
            ctx.save();
            ctx.translate(box.x, box.y);
            ctx.scale(box.scale, box.scale);
            ctx.save();
            ctx.translate(-22, 6);
            ctx.rotate(-0.18);
            ctx.beginPath();
            ctx.moveTo(0, 14);
            ctx.bezierCurveTo(-24, -4, -24, -26, 0, -10);
            ctx.bezierCurveTo(24, -26, 24, -4, 0, 14);
            ctx.closePath();
            ctx.fillStyle = typeof skin.accentRgba === 'function' ? skin.accentRgba(0.28) : 'rgba(255,77,141,0.28)';
            ctx.fill();
            ctx.strokeStyle = skin.accent;
            ctx.lineWidth = 2.2;
            ctx.stroke();
            ctx.restore();

            drawFourPointStar(ctx, 22, -12, 14, 4.4, skin.accent);
            drawFourPointStar(ctx, 42, 14, 9, 3, skin.clashColor || accentMid);
            ctx.restore();
        }
    }

    function drawHandDrawnWaveLine(ctx, x, y, width, color) {
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = 5.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        const seg = 22;
        ctx.moveTo(x, y);
        for (let cx = 0; cx < width; cx += seg) {
            const nextX = Math.min(x + width, x + cx + seg);
            const midX = (x + cx + nextX) / 2;
            const dir = Math.floor(cx / seg) % 2 === 0 ? -5.5 : 5.5;
            ctx.quadraticCurveTo(midX, y + dir, nextX, y);
        }
        ctx.stroke();
        ctx.restore();
    }

    function drawCardThemeBackdrop(ctx, W, H, skin, skinId, watermarkText = '') {
        // 1. 底层高级渐变 + 弥散光晕氛围
        if (skinId === 'paper') {
            const g = ctx.createLinearGradient(0, 0, W, H);
            g.addColorStop(0, '#fdf7ee');
            g.addColorStop(1, '#f8ecdc');
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, W, H);
            drawRadialGlow(ctx, 140, 120, 420, 'rgba(251, 146, 60, 0.16)', 'rgba(251, 146, 60, 0)');
            drawRadialGlow(ctx, 780, 1060, 460, 'rgba(244, 114, 182, 0.12)', 'rgba(244, 114, 182, 0)');
            // 细腻点阵底纹
            ctx.fillStyle = 'rgba(180, 83, 9, 0.08)';
            for (let x = 28; x < W; x += 34) {
                for (let y = 28; y < H; y += 34) {
                    ctx.beginPath();
                    ctx.arc(x, y, 1.8, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
        } else if (skinId === 'medical') {
            const g = ctx.createLinearGradient(0, 0, 0, H);
            g.addColorStop(0, '#e6f0ff');
            g.addColorStop(1, '#f4f8ff');
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, W, H);
            // 顶部深海医蓝穹顶背景
            const topG = ctx.createLinearGradient(0, 0, W, 280);
            topG.addColorStop(0, '#1e3a8a');
            topG.addColorStop(0.55, '#1d4ed8');
            topG.addColorStop(1, '#0284c7');
            ctx.fillStyle = topG;
            ctx.fillRect(0, 0, W, 290);
            // 穹顶几何光晕圆环
            ctx.save();
            ctx.beginPath();
            ctx.arc(W - 80, 70, 170, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(255,255,255,0.07)';
            ctx.fill();
            ctx.beginPath();
            ctx.arc(W - 190, 210, 95, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(255,255,255,0.05)';
            ctx.fill();
            ctx.restore();
        } else if (skinId === 'dark') {
            const g = ctx.createLinearGradient(0, 0, W, H);
            g.addColorStop(0, '#0c0c0f');
            g.addColorStop(0.5, '#141419');
            g.addColorStop(1, '#0f0f14');
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, W, H);
            drawRadialGlow(ctx, 760, 160, 440, 'rgba(230, 198, 124, 0.16)', 'rgba(230, 198, 124, 0)');
            drawRadialGlow(ctx, 160, 1040, 420, 'rgba(180, 130, 60, 0.11)', 'rgba(180, 130, 60, 0)');
        } else if (skinId === 'brutal') {
            const g = ctx.createLinearGradient(0, 0, W, H);
            g.addColorStop(0, '#fef08a');
            g.addColorStop(1, '#fde047');
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, W, H);
            ctx.strokeStyle = 'rgba(24, 24, 27, 0.09)';
            ctx.lineWidth = 1.5;
            for (let x = 0; x <= W; x += 45) {
                ctx.beginPath();
                ctx.moveTo(x, 0);
                ctx.lineTo(x, H);
                ctx.stroke();
            }
            for (let y = 0; y <= H; y += 45) {
                ctx.beginPath();
                ctx.moveTo(0, y);
                ctx.lineTo(W, y);
                ctx.stroke();
            }
        } else if (skinId === 'editorial') {
            ctx.fillStyle = '#f2f1ed';
            ctx.fillRect(0, 0, W, H);
        } else if (skinId === 'custom') {
            // 外层始终完整保留所选版式骨架背景（上传的底图只作为内层贴纸卡片的柔和蒙版展示）
            const customLayout = getCustomCardThemeConfig().layout || 'dopamine';
            if (customLayout === 'dopamine') {
                // 多巴胺糖果撞色高饱和渐变 + 柔光通透感（不再写死圆圈，底纹全由「卡片底纹」统一控制）
                const g = ctx.createLinearGradient(0, 0, W, H);
                g.addColorStop(0, skin.accent);
                g.addColorStop(0.55, skin.clashColor || '#fde047');
                g.addColorStop(1, skin.clashPop || '#6ee7b7');
                ctx.fillStyle = g;
                ctx.fillRect(0, 0, W, H);
                drawRadialGlow(ctx, 160, 140, 320, 'rgba(255,255,255,0.4)', 'rgba(255,255,255,0)');
                drawRadialGlow(ctx, 780, 1020, 380, 'rgba(255,255,255,0.34)', 'rgba(255,255,255,0)');
            } else if (customLayout === 'dome') {
                const g = ctx.createLinearGradient(0, 0, 0, H);
                g.addColorStop(0, skin.bg);
                g.addColorStop(1, '#ffffff');
                ctx.fillStyle = g;
                ctx.fillRect(0, 0, W, H);
                const topG = ctx.createLinearGradient(0, 0, W, 280);
                topG.addColorStop(0, skin.titleColor);
                topG.addColorStop(1, skin.accent);
                ctx.fillStyle = topG;
                ctx.fillRect(0, 0, W, 285);
                ctx.beginPath();
                ctx.arc(W - 85, 72, 165, 0, Math.PI * 2);
                ctx.fillStyle = 'rgba(255,255,255,0.09)';
                ctx.fill();
                ctx.beginPath();
                ctx.arc(W - 195, 208, 90, 0, Math.PI * 2);
                ctx.fillStyle = 'rgba(255,255,255,0.06)';
                ctx.fill();
            } else if (customLayout === 'sticker') {
                ctx.fillStyle = skin.highlightBg;
                ctx.fillRect(0, 0, W, H);
                ctx.strokeStyle = typeof skin.accentRgba === 'function' ? skin.accentRgba(0.14) : 'rgba(24,24,27,0.08)';
                ctx.lineWidth = 1.5;
                for (let x = 0; x <= W; x += 45) {
                    ctx.beginPath();
                    ctx.moveTo(x, 0);
                    ctx.lineTo(x, H);
                    ctx.stroke();
                }
                for (let y = 0; y <= H; y += 45) {
                    ctx.beginPath();
                    ctx.moveTo(0, y);
                    ctx.lineTo(W, y);
                    ctx.stroke();
                }
            } else if (customLayout === 'magazine') {
                ctx.fillStyle = skin.bg;
                ctx.fillRect(0, 0, W, H);
            } else {
                // aurora 弥散极光
                const g = ctx.createLinearGradient(0, 0, W, H);
                g.addColorStop(0, skin.bg);
                g.addColorStop(1, '#ffffff');
                ctx.fillStyle = g;
                ctx.fillRect(0, 0, W, H);
                if (typeof skin.accentRgba === 'function') {
                    drawRadialGlow(ctx, 130, 120, 440, skin.accentRgba(0.2), skin.accentRgba(0));
                    drawRadialGlow(ctx, 770, 1080, 460, skin.accentRgba(0.15), skin.accentRgba(0));
                    ctx.fillStyle = skin.accentRgba(0.1);
                    for (let x = 28; x < W; x += 34) {
                        for (let y = 28; y < H; y += 34) {
                            ctx.beginPath();
                            ctx.arc(x, y, 1.8, 0, Math.PI * 2);
                            ctx.fill();
                        }
                    }
                }
            }
        } else {
            // apple-memo
            ctx.fillStyle = '#f2f2f7';
            ctx.fillRect(0, 0, W, H);
        }

        // 2. 主内容卡片容器（各主题完全不同的结构语言）
        const pad = skinId === 'editorial' ? 36 : 42;
        const radius = skinId === 'editorial' ? 4 : skinId === 'brutal' ? 20 : 30;

        if (skinId === 'brutal') {
            drawRoundedRect(ctx, pad + 16, pad + 16, W - pad * 2, H - pad * 2, radius);
            ctx.fillStyle = '#18181b';
            ctx.fill();
            drawRoundedRect(ctx, pad, pad, W - pad * 2, H - pad * 2, radius);
            ctx.fillStyle = '#ffffff';
            ctx.fill();
            ctx.strokeStyle = '#18181b';
            ctx.lineWidth = 5;
            ctx.stroke();
        } else if (skinId === 'editorial') {
            ctx.save();
            ctx.shadowColor = 'rgba(24,24,27,0.06)';
            ctx.shadowBlur = 24;
            ctx.shadowOffsetY = 8;
            drawRoundedRect(ctx, pad, pad, W - pad * 2, H - pad * 2, radius);
            ctx.fillStyle = '#ffffff';
            ctx.fill();
            ctx.restore();
            drawRoundedRect(ctx, pad, pad, W - pad * 2, H - pad * 2, radius);
            ctx.strokeStyle = '#18181b';
            ctx.lineWidth = 2.5;
            ctx.stroke();
            drawRoundedRect(ctx, pad + 12, pad + 12, W - (pad + 12) * 2, H - (pad + 12) * 2, 2);
            ctx.strokeStyle = 'rgba(24,24,27,0.16)';
            ctx.lineWidth = 1;
            ctx.stroke();
        } else if (skinId === 'medical') {
            // 三甲医典：悬浮白卡置于深蓝穹顶之下
            ctx.save();
            ctx.shadowColor = 'rgba(15, 41, 92, 0.14)';
            ctx.shadowBlur = 32;
            ctx.shadowOffsetY = 12;
            drawRoundedRect(ctx, pad, 178, W - pad * 2, H - 178 - pad, 28);
            ctx.fillStyle = '#ffffff';
            ctx.fill();
            ctx.restore();
        } else if (skinId === 'dark') {
            ctx.save();
            ctx.shadowColor = 'rgba(0,0,0,0.55)';
            ctx.shadowBlur = 36;
            ctx.shadowOffsetY = 14;
            drawRoundedRect(ctx, pad, pad, W - pad * 2, H - pad * 2, radius);
            ctx.fillStyle = 'rgba(24, 24, 30, 0.92)';
            ctx.fill();
            ctx.restore();
            const goldStroke = ctx.createLinearGradient(pad, pad, W - pad, H - pad);
            goldStroke.addColorStop(0, 'rgba(230,198,124,0.55)');
            goldStroke.addColorStop(0.5, 'rgba(230,198,124,0.18)');
            goldStroke.addColorStop(1, 'rgba(230,198,124,0.5)');
            drawRoundedRect(ctx, pad, pad, W - pad * 2, H - pad * 2, radius);
            ctx.strokeStyle = goldStroke;
            ctx.lineWidth = 2;
            ctx.stroke();
        } else if (skinId === 'custom') {
            const customCfgNow = getCustomCardThemeConfig();
            const customLayout = customCfgNow.layout || 'dopamine';
            const bgAlpha = Math.max(0.1, Math.min(0.8, (customCfgNow.bgOpacity || 25) / 100));
            const paintInnerCardMask = (cx, cy, cw, ch, cr) => {
                if (!_customCardBgImageObj) return;
                ctx.save();
                drawRoundedRect(ctx, cx, cy, cw, ch, cr);
                ctx.clip();
                ctx.globalAlpha = bgAlpha;
                drawImageCover(ctx, _customCardBgImageObj, cx, cy, cw, ch);
                ctx.restore();
            };

            if (customLayout === 'dopamine') {
                // 多巴胺活力撞色硬阴影 + 粗圆角白卡（底纹全权交给「卡片底纹」选择器控制）
                drawRoundedRect(ctx, pad + 12, pad + 12, W - pad * 2, H - pad * 2, 30);
                ctx.fillStyle = 'rgba(24, 24, 27, 0.88)';
                ctx.fill();
                drawRoundedRect(ctx, pad, pad, W - pad * 2, H - pad * 2, 30);
                ctx.fillStyle = '#ffffff';
                ctx.fill();
                paintInnerCardMask(pad, pad, W - pad * 2, H - pad * 2, 30);
                ctx.strokeStyle = '#18181b';
                ctx.lineWidth = 4;
                drawRoundedRect(ctx, pad, pad, W - pad * 2, H - pad * 2, 30);
                ctx.stroke();
            } else if (customLayout === 'dome') {
                ctx.save();
                ctx.shadowColor = typeof skin.accentRgba === 'function' ? skin.accentRgba(0.18) : 'rgba(15,23,42,0.12)';
                ctx.shadowBlur = 32;
                ctx.shadowOffsetY = 12;
                drawRoundedRect(ctx, pad, 178, W - pad * 2, H - 178 - pad, 28);
                ctx.fillStyle = '#ffffff';
                ctx.fill();
                ctx.restore();
                paintInnerCardMask(pad, 178, W - pad * 2, H - 178 - pad, 28);
            } else if (customLayout === 'sticker') {
                drawRoundedRect(ctx, pad + 14, pad + 14, W - pad * 2, H - pad * 2, 20);
                ctx.fillStyle = skin.titleColor;
                ctx.fill();
                drawRoundedRect(ctx, pad, pad, W - pad * 2, H - pad * 2, 20);
                ctx.fillStyle = '#ffffff';
                ctx.fill();
                paintInnerCardMask(pad, pad, W - pad * 2, H - pad * 2, 20);
                drawRoundedRect(ctx, pad, pad, W - pad * 2, H - pad * 2, 20);
                ctx.strokeStyle = skin.titleColor;
                ctx.lineWidth = 4.5;
                ctx.stroke();
            } else if (customLayout === 'magazine') {
                drawRoundedRect(ctx, pad, pad, W - pad * 2, H - pad * 2, 4);
                ctx.fillStyle = '#ffffff';
                ctx.fill();
                paintInnerCardMask(pad, pad, W - pad * 2, H - pad * 2, 4);
                drawRoundedRect(ctx, pad, pad, W - pad * 2, H - pad * 2, 4);
                ctx.strokeStyle = skin.accent;
                ctx.lineWidth = 2.5;
                ctx.stroke();
                drawRoundedRect(ctx, pad + 12, pad + 12, W - (pad + 12) * 2, H - (pad + 12) * 2, 2);
                ctx.strokeStyle = skin.border;
                ctx.lineWidth = 1.2;
                ctx.stroke();
                ctx.font = `900 180px Georgia, serif`;
                ctx.fillStyle = typeof skin.accentRgba === 'function' ? skin.accentRgba(0.08) : 'rgba(24,24,27,0.06)';
                ctx.textBaseline = 'top';
                ctx.fillText('“', 74, 118);
            } else {
                ctx.save();
                ctx.shadowColor = 'rgba(24,24,27,0.08)';
                ctx.shadowBlur = 30;
                ctx.shadowOffsetY = 10;
                drawRoundedRect(ctx, pad, pad, W - pad * 2, H - pad * 2, radius);
                ctx.fillStyle = '#ffffff';
                ctx.fill();
                ctx.restore();
                paintInnerCardMask(pad, pad, W - pad * 2, H - pad * 2, radius);
                drawRoundedRect(ctx, pad, pad, W - pad * 2, H - pad * 2, radius);
                ctx.strokeStyle = skin.border;
                ctx.lineWidth = 1.5;
                ctx.stroke();
            }
        } else {
            ctx.save();
            ctx.shadowColor = 'rgba(24,24,27,0.08)';
            ctx.shadowBlur = 30;
            ctx.shadowOffsetY = 10;
            drawRoundedRect(ctx, pad, pad, W - pad * 2, H - pad * 2, radius);
            ctx.fillStyle = skin.cardBg;
            ctx.fill();
            ctx.restore();
            drawRoundedRect(ctx, pad, pad, W - pad * 2, H - pad * 2, radius);
            ctx.strokeStyle = skin.border;
            ctx.lineWidth = 1.5;
            ctx.stroke();
        }

        // 3. 主题专属高定装饰元素 + 自定义画面元素（印章 / 治愈贴纸 / 互动条）
        if (skinId === 'custom') {
            const customCfgNow = getCustomCardThemeConfig();
            drawCustomCardDecoration(ctx, W, H, skin, customCfgNow.decor || 'none', pad);
            drawCustomCardElements(ctx, W, H, skin, customCfgNow.elements || {});
        }
        const fontFamily = '"PingFang SC", "Microsoft YaHei UI", sans-serif';
        if (skinId === 'paper') {
            // 顶部居中微倾仿真和纸胶带 (Washi Tape)
            ctx.save();
            ctx.translate(W / 2, 42);
            ctx.rotate(-0.03);
            drawRoundedRect(ctx, -92, -16, 184, 34, 4);
            ctx.fillStyle = 'rgba(251, 146, 60, 0.32)';
            ctx.fill();
            ctx.restore();
        } else if (skinId === 'apple-memo') {
            // 仿真 iOS 备忘录顶部导航栏 + 日期时间
            ctx.font = `600 25px ${fontFamily}`;
            ctx.fillStyle = '#e09f1f';
            ctx.textBaseline = 'top';
            ctx.fillText('‹ 备忘录', 82, 76);
            // 右上角圆圈三点 + 完成（精确居中）
            ctx.strokeStyle = '#e09f1f';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.arc(W - 186, 89, 15, 0, Math.PI * 2);
            ctx.stroke();
            ctx.fillStyle = '#e09f1f';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('···', W - 186, 90);
            ctx.textAlign = 'left';
            ctx.textBaseline = 'top';
            ctx.fillText('完成', W - 134, 76);

            ctx.strokeStyle = '#f0f0f3';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(74, 126);
            ctx.lineTo(W - 74, 126);
            ctx.stroke();

            const now = new Date();
            const dateStr = `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日  干货备忘`;
            ctx.font = `500 21px ${fontFamily}`;
            ctx.fillStyle = '#9ca3af';
            const dw = ctx.measureText(dateStr).width;
            ctx.fillText(dateStr, (W - dw) / 2, 142);
        } else if (skinId === 'editorial') {
            // 杂志画报巨幅淡灰引号水印
            ctx.font = `900 180px Georgia, serif`;
            ctx.fillStyle = 'rgba(24, 24, 27, 0.055)';
            ctx.textBaseline = 'top';
            ctx.fillText('“', 74, 118);
        } else if (skinId === 'brutal') {
            // 右上角倾斜撞色贴纸
            ctx.save();
            ctx.translate(W - 150, 92);
            ctx.rotate(0.08);
            drawRoundedRect(ctx, -64, -22, 128, 44, 10);
            ctx.fillStyle = '#fb923c';
            ctx.fill();
            ctx.strokeStyle = '#18181b';
            ctx.lineWidth = 3.5;
            ctx.stroke();
            ctx.font = `900 20px Arial, sans-serif`;
            ctx.fillStyle = '#111111';
            ctx.textBaseline = 'middle';
            ctx.fillText('HOT 必看', -46, 1);
            ctx.restore();
        }
    }

    // 读取可编辑的顶部角标、品牌署名与底部引导语（全主题通用，支持独立开关显示/隐藏 + 按机构主体自动持久化保存）
    function getCardFeedMetaStorageKeys() {
        const profileId = localStorage.getItem('active_hospital_profile_id') || 'default';
        return {
            badgeKey: `dazhao_cf_custom_badge_${profileId}`,
            orgKey: `dazhao_cf_custom_org_${profileId}`,
            footerKey: `dazhao_cf_custom_footer_${profileId}`,
            showBadgeKey: `dazhao_cf_show_badge_${profileId}`,
            showOrgKey: `dazhao_cf_show_org_${profileId}`,
            showFooterKey: `dazhao_cf_show_footer_${profileId}`
        };
    }
    let _cfLoadedProfileId = null;

    function ensureCardFeedMetaInputs(defaultBadge) {
        const badgeInput = document.getElementById('cf-badge-input');
        const orgInput = document.getElementById('cf-org-input');
        const footerInput = document.getElementById('cf-footer-input');
        const showBadgeEl = document.getElementById('cf-show-badge');
        const showOrgEl = document.getElementById('cf-show-org');
        const showFooterEl = document.getElementById('cf-show-footer');
        const profileId = localStorage.getItem('active_hospital_profile_id') || 'default';
        if (_cfLoadedProfileId !== profileId) {
            _cfLoadedProfileId = profileId;
            const { badgeKey, orgKey, footerKey, showBadgeKey, showOrgKey, showFooterKey } = getCardFeedMetaStorageKeys();
            if (badgeInput) {
                const savedBadge = localStorage.getItem(badgeKey);
                badgeInput.value = savedBadge !== null ? savedBadge : (defaultBadge || '健康科普');
            }
            if (orgInput) {
                const savedOrg = localStorage.getItem(orgKey);
                orgInput.value = savedOrg !== null ? savedOrg : getCurrentOrgBadgeText();
            }
            if (footerInput) {
                const savedFooter = localStorage.getItem(footerKey);
                footerInput.value = savedFooter !== null ? savedFooter : '左滑查看下一页 →';
            }
            if (showBadgeEl) {
                const savedShow = localStorage.getItem(showBadgeKey);
                showBadgeEl.checked = savedShow !== '0';
                if (badgeInput) badgeInput.disabled = !showBadgeEl.checked;
            }
            if (showOrgEl) {
                const savedShow = localStorage.getItem(showOrgKey);
                showOrgEl.checked = savedShow !== '0';
                if (orgInput) orgInput.disabled = !showOrgEl.checked;
            }
            if (showFooterEl) {
                const savedShow = localStorage.getItem(showFooterKey);
                showFooterEl.checked = savedShow !== '0';
                if (footerInput) footerInput.disabled = !showFooterEl.checked;
            }
        }
    }

    function getEditableCardBadge(fallback = '') {
        const showEl = document.getElementById('cf-show-badge');
        const { badgeKey, showBadgeKey } = getCardFeedMetaStorageKeys();
        const isShown = showEl ? showEl.checked : localStorage.getItem(showBadgeKey) !== '0';
        if (!isShown) return '';
        const el = document.getElementById('cf-badge-input');
        if (el) return el.value.trim();
        const saved = localStorage.getItem(badgeKey);
        return saved !== null ? saved.trim() : fallback;
    }

    function getEditableCardOrg() {
        const showEl = document.getElementById('cf-show-org');
        const { orgKey, showOrgKey } = getCardFeedMetaStorageKeys();
        const isShown = showEl ? showEl.checked : localStorage.getItem(showOrgKey) !== '0';
        if (!isShown) return '';
        const el = document.getElementById('cf-org-input');
        if (el) return el.value.trim();
        const saved = localStorage.getItem(orgKey);
        return saved !== null ? saved.trim() : getCurrentOrgBadgeText();
    }

    function getEditableCardFooter(fallback = '左滑查看下一页 →', isLastPage = false) {
        const showEl = document.getElementById('cf-show-footer');
        const { footerKey, showFooterKey } = getCardFeedMetaStorageKeys();
        const isShown = showEl ? showEl.checked : localStorage.getItem(showFooterKey) !== '0';
        if (!isShown) return '';
        const el = document.getElementById('cf-footer-input');
        let text = el ? el.value.trim() : (localStorage.getItem(footerKey) !== null ? localStorage.getItem(footerKey).trim() : fallback);
        // 最后一页自动避开「左滑 / 下一页 / →」等翻页引导词，切为收尾互动语（用户自定义的品牌口号则保留）
        if (isLastPage && text && /左滑|下一页|下页|翻页|→/.test(text)) {
            text = '点赞收藏 · 转发给需要的人';
        }
        return text;
    }

    function onCardFeedMetaChange() {
        const badgeEl = document.getElementById('cf-badge-input');
        const orgEl = document.getElementById('cf-org-input');
        const footerEl = document.getElementById('cf-footer-input');
        const showBadgeEl = document.getElementById('cf-show-badge');
        const showOrgEl = document.getElementById('cf-show-org');
        const showFooterEl = document.getElementById('cf-show-footer');
        const { badgeKey, orgKey, footerKey, showBadgeKey, showOrgKey, showFooterKey } = getCardFeedMetaStorageKeys();
        if (badgeEl) localStorage.setItem(badgeKey, badgeEl.value);
        if (orgEl) localStorage.setItem(orgKey, orgEl.value);
        if (footerEl) localStorage.setItem(footerKey, footerEl.value);
        if (showBadgeEl) {
            localStorage.setItem(showBadgeKey, showBadgeEl.checked ? '1' : '0');
            if (badgeEl) badgeEl.disabled = !showBadgeEl.checked;
        }
        if (showOrgEl) {
            localStorage.setItem(showOrgKey, showOrgEl.checked ? '1' : '0');
            if (orgEl) orgEl.disabled = !showOrgEl.checked;
        }
        if (showFooterEl) {
            localStorage.setItem(showFooterKey, showFooterEl.checked ? '1' : '0');
            if (footerEl) footerEl.disabled = !showFooterEl.checked;
        }
        scheduleCardFeedWorkspaceRender();
    }
    window.onCardFeedMetaChange = onCardFeedMetaChange;

    window.addEventListener('hospital_profile_changed', () => {
        _cfLoadedProfileId = null;
        const pid = typeof window.getCurrentPlatform === 'function' ? window.getCurrentPlatform() : 'gzh';
        if (CARD_FEED_PLATFORMS.includes(pid)) {
            renderCardFeedWorkspace();
        }
    });

    // 彻底剥离系统 Emoji（避免 Windows Canvas 渲染出黑粗描边土味方块图标，同时纯文本发稿区不受影响）
    function stripCanvasEmojis(str) {
        return String(str || '')
            .replace(/[0-9#*]\uFE0F?\u20E3/g, '')
            .replace(/[\u{1F000}-\u{1FAFF}\u{2300}-\u{23FF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, '')
            .replace(/\s{2,}/g, ' ')
            .trim();
    }

    // 专属「01 主题封面首图」渲染器（1800×2400 2K 视网膜超清无损 PNG 渲染）
    function renderThemeCoverCardCanvas(title, subtitleLines = [], coverImg = null, platformLabel = '精选图文') {
        const W = 900;
        const H = 1200;
        const DPR = 2; // 2x 超清渲染：输出真实 1800×2400 像素，文字边缘刀锋锐利
        const { skinId, skin, customCfg } = resolveActiveCarouselSkin();
        const canvas = document.createElement('canvas');
        canvas.width = W * DPR;
        canvas.height = H * DPR;
        const ctx = canvas.getContext('2d');
        ctx.scale(DPR, DPR);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        const fontFamily = '"HarmonyOS Sans SC", "PingFang SC", "Noto Sans SC", "Microsoft YaHei UI", "Microsoft YaHei", sans-serif';

        const org = getEditableCardOrg();
        const customBadge = getEditableCardBadge(platformLabel);
        const cleanTitle = stripCanvasEmojis(title) || '精选实用干货指南';
        const customFooter = getEditableCardFooter('左滑看完整干货 →');
        ctx.textBaseline = 'top';

        // === 模式 A：有配图时（非备忘录/多巴胺/自定义底图主题）采用杂志全幅高清视觉大片 + 底部渐隐高级大字排印 ===
        if (coverImg && skinId !== 'apple-memo' && skinId !== 'brutal' && !(skinId === 'custom' && _customCardBgImageObj)) {
            drawImageCover(ctx, coverImg, 0, 0, W, H);

            // 顶部极轻暗角保证角标清晰
            const topShade = ctx.createLinearGradient(0, 0, 0, 200);
            topShade.addColorStop(0, 'rgba(9, 9, 11, 0.42)');
            topShade.addColorStop(1, 'rgba(9, 9, 11, 0)');
            ctx.fillStyle = topShade;
            ctx.fillRect(0, 0, W, 200);

            // 底部丝滑深色渐隐幕布（黑金/医典/杂志/手账各自色调）
            const bottomShade = ctx.createLinearGradient(0, H * 0.44, 0, H);
            if (skinId === 'medical') {
                bottomShade.addColorStop(0, 'rgba(15, 41, 92, 0)');
                bottomShade.addColorStop(0.45, 'rgba(15, 41, 92, 0.72)');
                bottomShade.addColorStop(1, 'rgba(12, 28, 66, 0.94)');
            } else if (skinId === 'paper') {
                bottomShade.addColorStop(0, 'rgba(67, 20, 7, 0)');
                bottomShade.addColorStop(0.5, 'rgba(67, 20, 7, 0.68)');
                bottomShade.addColorStop(1, 'rgba(45, 16, 8, 0.92)');
            } else {
                bottomShade.addColorStop(0, 'rgba(9, 9, 11, 0)');
                bottomShade.addColorStop(0.45, 'rgba(9, 9, 11, 0.72)');
                bottomShade.addColorStop(1, 'rgba(9, 9, 11, 0.95)');
            }
            ctx.fillStyle = bottomShade;
            ctx.fillRect(0, H * 0.44, W, H * 0.56);

            // 杂志/黑金专属外框线
            if (skinId === 'editorial' || skinId === 'dark') {
                drawRoundedRect(ctx, 32, 32, W - 64, H - 64, 16);
                ctx.strokeStyle = skinId === 'dark' ? 'rgba(230, 198, 124, 0.55)' : 'rgba(255, 255, 255, 0.35)';
                ctx.lineWidth = 2;
                ctx.stroke();
            }

            // 顶部角标与署名
            if (customBadge) {
                ctx.font = `700 22px ${fontFamily}`;
                const tw = ctx.measureText(customBadge).width;
                drawRoundedRect(ctx, 64, 64, tw + 36, 46, 99);
                ctx.fillStyle = skinId === 'dark' ? 'rgba(230, 198, 124, 0.92)' : 'rgba(255, 255, 255, 0.92)';
                ctx.fill();
                ctx.fillStyle = '#111111';
                ctx.fillText(customBadge, 82, 75);
            }
            if (org) {
                ctx.font = `600 22px ${fontFamily}`;
                ctx.fillStyle = 'rgba(255,255,255,0.9)';
                const ow = ctx.measureText(org).width;
                ctx.fillText(org, W - 64 - ow, 76);
            }

            // 底部巨幅大字主标题（68px）
            ctx.font = `900 66px ${fontFamily}`;
            const tLines = wrapCanvasText(ctx, cleanTitle, W - 128, 3);
            const blockH = tLines.length * 86;
            let ty = H - 150 - blockH;

            // 高亮短色条
            ctx.fillStyle = skinId === 'dark' ? '#e6c67c' : skinId === 'paper' ? '#fb923c' : '#38bdf8';
            drawRoundedRect(ctx, 64, ty - 26, 72, 8, 4);
            ctx.fill();

            ctx.fillStyle = skinId === 'dark' ? '#faf0d7' : '#ffffff';
            tLines.forEach((line) => {
                ctx.fillText(line, 64, ty);
                ty += 86;
            });

            // 底部引导行
            ctx.strokeStyle = 'rgba(255,255,255,0.22)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(64, H - 108);
            ctx.lineTo(W - 64, H - 108);
            ctx.stroke();

            if (org) {
                ctx.font = `500 22px ${fontFamily}`;
                ctx.fillStyle = 'rgba(255,255,255,0.75)';
                ctx.fillText(org, 64, H - 84);
            }
            if (customFooter) {
                ctx.font = `700 23px ${fontFamily}`;
                ctx.fillStyle = skinId === 'dark' ? '#e6c67c' : '#ffffff';
                ctx.fillText(customFooter, W - 64 - ctx.measureText(customFooter).width, H - 84);
            }
            return canvas.toDataURL('image/png');
        }

        // === 模式 B：高定大字海报 / 备忘录 / 多巴胺贴纸首图 ===
        drawCardThemeBackdrop(ctx, W, H, skin, skinId, '01');

        const isDomeStyle = skinId === 'medical' || (skinId === 'custom' && customCfg?.layout === 'dome');
        let cursorY = skinId === 'apple-memo' ? 196 : isDomeStyle ? 58 : 96;

        // 顶部角标与署名
        if (isDomeStyle) {
            if (customBadge) {
                ctx.font = `700 22px ${fontFamily}`;
                const tw = ctx.measureText(customBadge).width;
                drawRoundedRect(ctx, 64, cursorY, tw + 36, 44, 99);
                ctx.fillStyle = 'rgba(255,255,255,0.18)';
                ctx.fill();
                ctx.fillStyle = '#ffffff';
                ctx.fillText(customBadge, 82, cursorY + 10);
            }
            if (org) {
                ctx.font = `600 22px ${fontFamily}`;
                ctx.fillStyle = 'rgba(255,255,255,0.88)';
                const ow = ctx.measureText(org).width;
                ctx.fillText(org, W - 64 - ow, cursorY + 11);
            }
            // 三甲医典穹顶副标
            ctx.font = `700 26px ${fontFamily}`;
            ctx.fillStyle = 'rgba(255,255,255,0.92)';
            ctx.fillText('权威科普指南 · 建议收藏转发', 64, 122);
            cursorY = 224;
        } else if (skinId !== 'apple-memo' && (customBadge || org)) {
            if (customBadge) {
                ctx.font = `700 22px ${fontFamily}`;
                const tw = ctx.measureText(customBadge).width;
                drawRoundedRect(ctx, 84, cursorY, tw + 36, 44, 99);
                ctx.fillStyle = skinId === 'brutal' ? '#bef264' : skin.highlightBg;
                ctx.fill();
                if (skinId === 'brutal') {
                    ctx.strokeStyle = '#18181b';
                    ctx.lineWidth = 3;
                    ctx.stroke();
                }
                ctx.fillStyle = skinId === 'dark' ? skin.accent : skinId === 'brutal' ? '#111111' : skin.accent;
                ctx.fillText(customBadge, 102, cursorY + 10);
            }
            if (org && skinId !== 'brutal') {
                ctx.font = `600 21px ${fontFamily}`;
                ctx.fillStyle = skin.mutedColor;
                ctx.fillText(org, W - 84 - ctx.measureText(org).width, cursorY + 11);
            }
            cursorY += 80;
        }

        if (coverImg) {
            // 有配图时：上半大标题 + 下半大画幅圆角配图
            ctx.font = `900 62px ${fontFamily}`;
            const titleLines = wrapCanvasText(ctx, cleanTitle, W - 168, 3);
            titleLines.forEach((line, i) => {
                const lw = ctx.measureText(line).width;
                if (skinId === 'apple-memo' || skinId === 'brutal' || (skinId === 'paper' && i === titleLines.length - 1)) {
                    drawRoundedRect(ctx, 80, cursorY + 36, Math.min(lw + 20, W - 160), 28, 8);
                    ctx.fillStyle = skin.highlightBg;
                    ctx.fill();
                }
                if (skinId === 'dark') {
                    const goldTxt = ctx.createLinearGradient(84, cursorY, 84 + lw, cursorY + 62);
                    goldTxt.addColorStop(0, '#fdf6e3');
                    goldTxt.addColorStop(1, '#e6c67c');
                    ctx.fillStyle = goldTxt;
                } else {
                    ctx.fillStyle = skin.titleColor;
                }
                ctx.fillText(line, 84, cursorY);
                cursorY += 80;
            });

            if (skinId === 'custom' && customCfg?.elements?.wave !== false) {
                drawHandDrawnWaveLine(ctx, 84, cursorY + 14, 132, skin.accent);
            } else {
                ctx.fillStyle = skin.accent;
                drawRoundedRect(ctx, 84, cursorY + 10, skinId === 'editorial' ? 132 : 76, 8, 4);
                ctx.fill();
            }
            cursorY += 46;

            const imgX = 84;
            const imgW = W - 168;
            const imgH = Math.max(360, H - cursorY - 146);
            ctx.save();
            drawRoundedRect(ctx, imgX, cursorY, imgW, imgH, 22);
            ctx.clip();
            drawImageCover(ctx, coverImg, imgX, cursorY, imgW, imgH);
            ctx.restore();
            if (skinId === 'brutal') {
                drawRoundedRect(ctx, imgX, cursorY, imgW, imgH, 22);
                ctx.strokeStyle = '#18181b';
                ctx.lineWidth = 4.5;
                ctx.stroke();
            }
        } else {
            // 无配图：纯粹大字主题封面海报（居中留白 + 超大主标题 + 极简短线，拒绝多余营销胶囊）
            let heroFs = 82;
            let heroLines = [];
            for (const fs of [82, 74, 66, 58]) {
                ctx.font = `900 ${fs}px ${fontFamily}`;
                const testLines = wrapCanvasText(ctx, cleanTitle, W - 180, 4);
                heroFs = fs;
                heroLines = testLines.slice(0, 3);
                if (testLines.length <= 3) break;
            }
            const heroLh = Math.round(heroFs * 1.38);
            const titleBlockH = heroLines.length * heroLh;

            // 整体块在可用空间中黄金居中（略偏上 44% 更符合海报视觉重心）
            const safeTop = cursorY + 24;
            const safeBottom = H - 154;
            const totalHeroH = titleBlockH + 28;
            let heroY = safeTop + Math.max(20, Math.round((safeBottom - safeTop - totalHeroH) * 0.44));

            // 大号装饰引号（极低透明度增加杂志氛围感）
            if (skinId !== 'apple-memo') {
                ctx.font = `900 130px Georgia, serif`;
                ctx.fillStyle = skinId === 'dark' ? 'rgba(230,198,124,0.16)' : (typeof skin.accentRgba === 'function' ? skin.accentRgba(0.14) : 'rgba(24,24,27,0.08)');
                ctx.fillText('“', 74, heroY - 94);
            }

            ctx.font = `800 ${heroFs}px ${fontFamily}`;
            heroLines.forEach((line, i) => {
                const lw = ctx.measureText(line).width;
                if (skinId === 'apple-memo' || skinId === 'brutal' || (skinId === 'paper' && i === heroLines.length - 1)) {
                    drawRoundedRect(ctx, 86, heroY + Math.round(heroFs * 0.68), Math.min(lw + 22, W - 172), Math.round(heroFs * 0.30), 8);
                    ctx.fillStyle = skin.highlightBg;
                    ctx.fill();
                }
                if (skinId === 'dark') {
                    const goldTxt = ctx.createLinearGradient(90, heroY, 90 + lw, heroY + heroFs);
                    goldTxt.addColorStop(0, '#fdf6e3');
                    goldTxt.addColorStop(1, '#e6c67c');
                    ctx.fillStyle = goldTxt;
                } else {
                    ctx.fillStyle = skin.titleColor;
                }
                ctx.fillText(line, 90, heroY);
                heroY += heroLh;
            });

            // 精致装饰分隔线 / 波浪线
            if (skinId === 'custom' && customCfg?.elements?.wave !== false) {
                drawHandDrawnWaveLine(ctx, 90, heroY + 16, 148, skin.accent);
            } else {
                ctx.fillStyle = skin.accent;
                drawRoundedRect(ctx, 90, heroY + 14, skinId === 'editorial' ? 140 : 88, 9, 4.5);
                ctx.fill();
            }
        }

        // 底部统一品牌与左滑引导
        ctx.strokeStyle = skinId === 'brutal' ? '#18181b' : skin.border;
        ctx.lineWidth = skinId === 'brutal' ? 2.5 : 1.5;
        ctx.beginPath();
        ctx.moveTo(84, H - 116);
        ctx.lineTo(W - 84, H - 116);
        ctx.stroke();

        if (org) {
            ctx.font = `600 22px ${fontFamily}`;
            ctx.fillStyle = skin.mutedColor;
            ctx.fillText(org, 84, H - 92);
        }
        if (customFooter) {
            ctx.font = `700 23px ${fontFamily}`;
            ctx.fillStyle = skin.accent;
            ctx.fillText(customFooter, W - 84 - ctx.measureText(customFooter).width, H - 92);
        }

        return canvas.toDataURL('image/png');
    }

    function parseArticleToCarouselSlides(md) {
        const cleaned = String(md || '')
            .replace(/^\s*【评论区置顶】.*$/gm, '')
            .replace(/:::orgcard[\s\S]*?:::/g, '')
            .replace(/!\[[^\]]*\]\([^)]+\)/g, '')
            .replace(/<[^>]+>/g, '')
            .replace(/:::(?:compare|stat|tip)[^\n]*\n([\s\S]*?)\n:::/g, '$1')
            .trim();

        const lines = cleaned.split(/\r?\n/);
        const slides = [];
        let curTitle = '';
        let curLines = [];

        const stripInlineTags = (s) => {
            let out = String(s || '')
                .replace(/(?:^|\s)#[^\s#]{1,24}(?=\s|$)/g, '')
                .replace(/\*\*([^*\r\n]+?)\*\*/g, '\uE001$1\uE002')
                .replace(/[*_`>#]/g, '')
                .replace(/\uE001/g, '**')
                .replace(/\uE002/g, '**')
                .trim();
            // 避免 "- 1. xxx" 变成 "• 1. xxx" 的双重列表符号
            if (/^[-*+]\s+\d+[.、．]/.test(out)) {
                out = out.replace(/^[-*+]\s+/, '');
            } else {
                out = out.replace(/^[-*+]\s+/, '• ');
            }
            return stripCanvasEmojis(out);
        };

        const splitLongHeadingToTitleAndBody = (rawTitle, existingBody) => {
            const titleText = String(rawTitle || '').trim();
            let bodyText = String(existingBody || '').trim();

            // 场景1：标题含冒号（如 "避坑要点：别总把鼻炎当感冒..."）且整体偏长，直接拆分标题与正文
            if (titleText.length > 20) {
                const colonMatch = titleText.match(/^([^：:]{4,18})[：:]\s*(.+)$/);
                if (colonMatch) {
                    const nextTitle = colonMatch[1].trim();
                    const rest = colonMatch[2].trim();
                    bodyText = bodyText ? `${rest}\n${bodyText}` : rest;
                    return { title: nextTitle, body: bodyText };
                }
            }

            // 场景2：把一整段正文误写进了 ## 标题行导致正文为空/极短 → 智能提取短标题 + 完整正文落入正文卡片区
            if (titleText.length > 22 && bodyText.length < 12) {
                let shortTitle = '';
                let bodyContent = titleText;

                const sentMatch = titleText.match(/^(.{6,20}?)[。！？；](.+)$/);
                if (sentMatch) {
                    shortTitle = sentMatch[1].trim();
                    bodyContent = sentMatch[2].trim();
                } else {
                    const commaMatch = titleText.match(/^(.{6,18}?)[，,、](.+)$/);
                    if (commaMatch) {
                        shortTitle = commaMatch[1].trim();
                        // 保留完整语境到正文，避免读者漏掉前半句核心信息
                        bodyContent = titleText;
                    } else {
                        shortTitle = titleText.slice(0, 14).trim();
                        bodyContent = titleText;
                    }
                }

                // 若正文是一大段无换行的长句，按句号自然拆成 2~3 个呼吸感短段
                if (!bodyContent.includes('\n') && bodyContent.length > 55) {
                    const sents = bodyContent.split(/(?<=[。！？])/).map((s) => s.trim()).filter(Boolean);
                    if (sents.length >= 2) {
                        const grouped = [];
                        for (let i = 0; i < sents.length; i++) {
                            if (grouped.length && (grouped[grouped.length - 1].length + sents[i].length) <= 48) {
                                grouped[grouped.length - 1] += sents[i];
                            } else {
                                grouped.push(sents[i]);
                            }
                        }
                        bodyContent = grouped.slice(0, 3).join('\n');
                    }
                }

                return {
                    title: shortTitle,
                    body: existingBody ? `${bodyContent}\n${existingBody}` : bodyContent
                };
            }

            return { title: titleText, body: bodyText };
        };

        const pushChunkedSlides = (title, body) => {
            const safeTitle = title || '核心要点';
            const cleanBody = String(body || '').trim();
            // 正常篇幅（<= 210 字）：单卡完整呈现，字号舒适大气
            if (cleanBody.length <= 210) {
                slides.push({ title: safeTitle, body: cleanBody });
                return;
            }
            // 超长单节（> 210 字）：按段落与完整句号自动分页，绝不拦腰截断半句话、也不缩成蚂蚁字
            const units = [];
            cleanBody.split(/\r?\n/).filter(Boolean).forEach((para) => {
                if (para.length <= 160) {
                    units.push(para);
                } else {
                    const sents = para.split(/(?<=[。！？；])/).map((s) => s.trim()).filter(Boolean);
                    units.push(...(sents.length ? sents : [para]));
                }
            });
            const pages = [];
            let curPage = [];
            let curLen = 0;
            for (const u of units) {
                if (curPage.length && curLen + u.length > 200) {
                    pages.push(curPage.join('\n'));
                    curPage = [u];
                    curLen = u.length;
                } else {
                    curPage.push(u);
                    curLen += u.length;
                }
            }
            if (curPage.length) pages.push(curPage.join('\n'));
            pages.forEach((pageBody, pIdx) => {
                slides.push({
                    title: pIdx === 0 ? safeTitle : `${safeTitle}（续）`,
                    body: pageBody
                });
            });
        };

        const flushSlide = () => {
            const text = curLines.map(stripInlineTags).filter(Boolean).join('\n');
            const cleanT = stripCanvasEmojis(curTitle).replace(/^[①②③④⑤⑥⑦⑧⑨⑩\d]+[、.．\s]+/, '').trim();
            if (cleanT || text.length >= 16) {
                const normalized = splitLongHeadingToTitleAndBody(cleanT || '核心要点', text);
                pushChunkedSlides(normalized.title || '核心要点', normalized.body);
            }
            curLines = [];
        };

        // 匹配 Emoji 序号/数字要点行，如 "1️⃣ 科学认知 妇科炎症..." 或 "1. 科学认知：..."
        const emojiPointRegex = /^((?:[0-9]\uFE0F?\u20E3)|[①②③④⑤⑥⑦⑧⑨⑩]|(?:[0-9]{1,2}[、.．])|(?:[✅⚠️💡📌👉🔹🔸✨]))\s*([^\s：:，,。.]{2,18})(?:[：:\s]+(.+))?$/;

        let hasExplicitHeadings = lines.some((l) => /^#{2,3}\s+/.test(l.trim()));

        for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed || /^#\s+/.test(trimmed)) continue;
            // 跳过文末 #话题标签行、纯表情符号行及评论区互动提问行（留给纯文本区）
            if (/^(?:#[^\s#]{1,24}\s*){2,}$/.test(trimmed) || /^#[^\s#]{2,20}$/.test(trimmed)) continue;
            if (/^[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\s]+$/u.test(trimmed)) continue;
            if (/^💬|评论区|留言交流|欢迎.*留言/.test(trimmed)) continue;

            const headingMatch = trimmed.match(/^#{2,3}\s+(.+)$/);
            if (headingMatch) {
                if (curTitle || curLines.length) flushSlide();
                curTitle = stripCanvasEmojis(headingMatch[1].replace(/\|.*$/, '').replace(/\*\*/g, '')).trim();
                continue;
            }

            // 当文章没有 ## 小标题时，智能识别 "1️⃣ 科学认知 正文..." 形式的要点段落并自动拆卡
            if (!hasExplicitHeadings) {
                const ptMatch = trimmed.match(emojiPointRegex);
                if (ptMatch) {
                    if (curTitle || curLines.length) flushSlide();
                    curTitle = stripCanvasEmojis(ptMatch[2]).replace(/\*\*/g, '').trim();
                    if (ptMatch[3] && ptMatch[3].trim()) {
                        curLines.push(ptMatch[3].trim());
                    }
                    continue;
                }
            }

            curLines.push(trimmed);
        }
        if (curTitle || curLines.length) flushSlide();

        // 如果首段导语和后面的要点一起出现且导语很短，保留或合并；如果全文无任何分节，按段落自然分页
        if (slides.length <= 1 && cleaned.length > 160) {
            const paras = lines
                .map((l) => l.trim())
                .filter((l) => l && !/^#\s+/.test(l) && !/^(?:#[^\s#]{1,24}\s*){2,}$/.test(l) && !/^(?:💬|👇)?\s*评论区/.test(l) && !/^[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\s]+$/u.test(l))
                .map(stripInlineTags)
                .filter((p) => p.length >= 12);
            if (paras.length >= 2) {
                slides.length = 0;
                paras.slice(0, 6).forEach((p, idx) => {
                    slides.push({ title: `要点 0${idx + 1}`, body: p.slice(0, 240) });
                });
            }
        }

        // 过滤掉首段纯导语（如果后面已有 >= 3 个明确编号要点卡，把纯导语合并略去或保留为首图看点）
        if (slides.length >= 4 && slides[0].title === '核心要点') {
            slides.shift();
        }

        return slides.slice(0, 8);
    }

    function renderSingleInfoCardCanvas(slide, idx, total, embeddedImg = null) {
        const W = 900;
        const H = 1200;
        const DPR = 2; // 2x 超清渲染：输出真实 1800×2400 像素无损 PNG
        const { skinId, skin, customCfg } = resolveActiveCarouselSkin();
        const isLastCard = idx + 1 >= total;
        const customFooter = getEditableCardFooter(isLastCard ? '点赞收藏 · 转发给需要的人' : '左滑查看下一页 →', isLastCard);
        const canvas = document.createElement('canvas');
        canvas.width = W * DPR;
        canvas.height = H * DPR;
        const ctx = canvas.getContext('2d');
        ctx.scale(DPR, DPR);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        const fontFamily = '"HarmonyOS Sans SC", "PingFang SC", "Noto Sans SC", "Microsoft YaHei UI", "Microsoft YaHei", sans-serif';

        const numStr = String(idx).padStart(2, '0');
        const pageText = `${String(idx + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;
        const org = getEditableCardOrg();
        const customBadge = getEditableCardBadge('');

        // 统一使用 6 套高定主题背景、光影与艺术水印
        drawCardThemeBackdrop(ctx, W, H, skin, skinId, numStr);
        ctx.textBaseline = 'top';

        // 顶栏信息
        const isDomeStyle = skinId === 'medical' || (skinId === 'custom' && customCfg?.layout === 'dome');
        let cursorY = skinId === 'apple-memo' ? 196 : 146;
        if (isDomeStyle) {
            // 三甲医典：穹顶内大字序号 + 页码 + 机构名
            if (org) {
                ctx.font = `600 22px ${fontFamily}`;
                ctx.fillStyle = 'rgba(255,255,255,0.88)';
                ctx.fillText(org, 64, 58);
            }
            ctx.font = `700 22px Arial, sans-serif`;
            ctx.fillStyle = 'rgba(255,255,255,0.85)';
            ctx.fillText(pageText, W - 64 - ctx.measureText(pageText).width, 58);

            ctx.font = `900 44px ${fontFamily}`;
            ctx.fillStyle = '#ffffff';
            ctx.fillText(`PART ${numStr}${customBadge ? ` · ${customBadge}` : ''}`, 64, 106);
            cursorY = 224;
        } else if (skinId !== 'apple-memo') {
            ctx.font = `600 22px ${fontFamily}`;
            ctx.fillStyle = skin.mutedColor;
            if (org) ctx.fillText(org, 84, 82);
            if (skinId !== 'brutal') {
                ctx.fillText(pageText, W - 84 - ctx.measureText(pageText).width, 82);
            }
        }

        if (embeddedImg) {
            // === 图文交替卡片：上半幅高清圆角视觉图 + 下半幅大字要点 ===
            const imgX = 84;
            const imgY = cursorY;
            const imgW = W - 168;
            const imgH = skinId === 'medical' ? 370 : 410;
            ctx.save();
            drawRoundedRect(ctx, imgX, imgY, imgW, imgH, skinId === 'editorial' ? 6 : 22);
            ctx.clip();
            drawImageCover(ctx, embeddedImg, imgX, imgY, imgW, imgH);
            ctx.restore();
            if (skinId === 'brutal') {
                drawRoundedRect(ctx, imgX, imgY, imgW, imgH, 22);
                ctx.strokeStyle = '#18181b';
                ctx.lineWidth = 4;
                ctx.stroke();
            }

            const badgeY = imgY + imgH + 28;
            drawRoundedRect(ctx, 84, badgeY, 126, 38, 99);
            ctx.fillStyle = skinId === 'brutal' ? '#bef264' : skin.highlightBg;
            ctx.fill();
            ctx.font = `800 19px Arial, sans-serif`;
            ctx.fillStyle = skinId === 'dark' ? skin.accent : skinId === 'brutal' ? '#111111' : skin.accent;
            ctx.fillText(`PART ${numStr}`, 104, badgeY + 9);

            // 图文卡标题自适应字号（44px -> 38px -> 34px），完整显示不截断
            let imgTitleFs = 44;
            let titleLines = [];
            for (const fs of [44, 38, 34]) {
                ctx.font = `900 ${fs}px ${fontFamily}`;
                const testLines = wrapCanvasText(ctx, slide.title, W - 168, 4);
                imgTitleFs = fs;
                titleLines = testLines.slice(0, 2);
                if (testLines.length <= 2) break;
            }
            ctx.font = `900 ${imgTitleFs}px ${fontFamily}`;
            ctx.fillStyle = skin.titleColor;
            cursorY = badgeY + 52;
            const imgTitleLh = Math.round(imgTitleFs * 1.32);
            titleLines.forEach((line) => {
                ctx.fillText(line, 84, cursorY);
                cursorY += imgTitleLh;
            });

            ctx.fillStyle = skin.accent;
            drawRoundedRect(ctx, 84, cursorY + 6, 56, 6, 3);
            ctx.fill();
            cursorY += 32;

            // 图文卡下半区正文自适应字号（30px -> 27px -> 24px -> 21px），清理 ** 标记确保绝不裸露星号
            const paras = String(slide.body || '')
                .replace(/\*\*([^*\r\n]+?)\*\*/g, '$1')
                .split(/\r?\n/)
                .filter(Boolean);
            const maxY = H - 144;
            const availImgBodyH = Math.max(120, maxY - cursorY);
            const imgBodyPresets = [
                { fs: 30, lh: 46, gap: 12 },
                { fs: 27, lh: 41, gap: 10 },
                { fs: 24, lh: 36, gap: 8 },
                { fs: 21, lh: 31, gap: 6 }
            ];
            let chosenImgBody = imgBodyPresets[imgBodyPresets.length - 1];
            let chosenImgParas = [];
            for (const preset of imgBodyPresets) {
                ctx.font = `500 ${preset.fs}px ${fontFamily}`;
                const list = [];
                let totalH = 0;
                for (let pi = 0; pi < paras.length; pi++) {
                    const wrapped = wrapCanvasText(ctx, paras[pi], W - 168, 12);
                    if (!wrapped.length) continue;
                    list.push(wrapped);
                    totalH += wrapped.length * preset.lh + (pi > 0 ? preset.gap : 0);
                }
                chosenImgBody = preset;
                chosenImgParas = list;
                if (totalH <= availImgBodyH) break;
            }
            ctx.font = `500 ${chosenImgBody.fs}px ${fontFamily}`;
            ctx.fillStyle = skin.bodyColor;
            for (const wrapped of chosenImgParas) {
                for (const wl of wrapped) {
                    if (cursorY + chosenImgBody.fs * 0.85 > maxY) break;
                    ctx.fillText(wl, 84, cursorY);
                    cursorY += chosenImgBody.lh;
                }
                cursorY += chosenImgBody.gap;
                if (cursorY > maxY) break;
            }
        } else {
            // === 高定大字要点卡：精致眉标 + 短标题 + 支持 **重点高亮** 的清爽正文 ===
            if (skinId === 'brutal') {
                drawRoundedRect(ctx, 84, cursorY, 64, 52, 12);
                ctx.fillStyle = '#bef264';
                ctx.fill();
                ctx.strokeStyle = '#18181b';
                ctx.lineWidth = 3.5;
                ctx.stroke();
                ctx.font = `900 28px Arial, sans-serif`;
                ctx.fillStyle = '#111111';
                ctx.fillText(numStr, 100, cursorY + 12);
                cursorY += 76;
            } else if (skinId !== 'medical') {
                // 精致杂志眉标（收束巨无霸序号，把视觉主角还给标题与带荧光重点的正文）
                const badgeText = skinId === 'editorial' || skinId === 'dark' ? `PART ${numStr}` : `NOTE ${numStr}`;
                ctx.font = `800 20px Arial, sans-serif`;
                const bw = ctx.measureText(badgeText).width + 26;
                drawRoundedRect(ctx, 84, cursorY, bw, 36, 99);
                ctx.fillStyle = skinId === 'dark' ? 'rgba(230,198,124,0.16)' : skin.highlightBg;
                ctx.fill();
                ctx.fillStyle = skinId === 'dark' ? '#e6c67c' : skin.accent;
                ctx.fillText(badgeText, 97, cursorY + 8);
                cursorY += 56;
            }

            // 大字标题自适应字号（50px -> 44px -> 38px）+ 主题荧光底纹，保证完整显示绝不截断
            let cardTitleFs = 50;
            let titleLines = [];
            for (const fs of [50, 44, 38]) {
                ctx.font = `900 ${fs}px ${fontFamily}`;
                const testLines = wrapCanvasText(ctx, slide.title, W - 168, 4);
                cardTitleFs = fs;
                titleLines = testLines.slice(0, 2);
                if (testLines.length <= 2) break;
            }
            ctx.font = `900 ${cardTitleFs}px ${fontFamily}`;
            const cardTitleLh = Math.round(cardTitleFs * 1.36);
            titleLines.forEach((line) => {
                if (skinId === 'apple-memo' || skinId === 'paper' || skinId === 'brutal') {
                    const lw = ctx.measureText(line).width;
                    drawRoundedRect(ctx, 80, cursorY + Math.round(cardTitleFs * 0.64), Math.min(lw + 18, W - 160), Math.round(cardTitleFs * 0.42), 7);
                    ctx.fillStyle = skin.highlightBg;
                    ctx.fill();
                }
                ctx.fillStyle = skin.titleColor;
                ctx.fillText(line, 84, cursorY);
                cursorY += cardTitleLh;
            });

            if (skinId === 'custom' && customCfg?.elements?.wave !== false) {
                drawHandDrawnWaveLine(ctx, 84, cursorY + 12, 118, skin.accent);
            } else {
                ctx.fillStyle = skin.accent;
                drawRoundedRect(ctx, 84, cursorY + 8, skinId === 'editorial' ? 96 : 56, 6, 3);
                ctx.fill();
            }
            cursorY += 44;

            // 富文本行内 **重点高亮** 解析、换行与绘制引擎
            const parseRichChars = (str) => {
                const chars = [];
                const parts = String(str || '').split(/(\*\*[^*\r\n]+?\*\*)/g);
                for (const part of parts) {
                    if (!part) continue;
                    const isBold = part.startsWith('**') && part.endsWith('**') && part.length > 4;
                    const clean = isBold ? part.slice(2, -2) : part.replace(/\*\*/g, '');
                    for (const ch of Array.from(clean)) {
                        chars.push({ ch, bold: isBold });
                    }
                }
                return chars;
            };
            const wrapRichLines = (str, maxW, fs, maxLines = 14) => {
                const chars = parseRichChars(str);
                const noStartPunct = /^[，。！？、；：）》」』”’,.!?;:\])]/;
                const lines = [];
                let curChars = [];
                let curW = 0;
                for (let ci = 0; ci < chars.length; ci++) {
                    const token = chars[ci];
                    ctx.font = `${token.bold ? 700 : 400} ${fs}px ${fontFamily}`;
                    const cw = ctx.measureText(token.ch).width;
                    if (curW + cw > maxW && curChars.length > 0) {
                        if (noStartPunct.test(token.ch) && curChars.length > 1) {
                            const moved = curChars.pop();
                            lines.push(curChars);
                            curChars = [moved, token];
                            ctx.font = `${moved.bold ? 700 : 400} ${fs}px ${fontFamily}`;
                            const mw = ctx.measureText(moved.ch).width;
                            curW = mw + cw;
                        } else {
                            lines.push(curChars);
                            curChars = [token];
                            curW = cw;
                        }
                        if (lines.length >= maxLines) break;
                    } else {
                        curChars.push(token);
                        curW += cw;
                    }
                }
                if (curChars.length > 0 && lines.length < maxLines) {
                    lines.push(curChars);
                }
                return lines.map((lineChars) => {
                    const segs = [];
                    for (const t of lineChars) {
                        if (segs.length > 0 && segs[segs.length - 1].bold === t.bold) {
                            segs[segs.length - 1].text += t.ch;
                        } else {
                            segs.push({ text: t.ch, bold: t.bold });
                        }
                    }
                    return segs;
                });
            };
            const drawRichLine = (segs, startX, y, fs) => {
                let x = startX;
                for (const seg of segs) {
                    ctx.font = `${seg.bold ? 700 : 400} ${fs}px ${fontFamily}`;
                    const sw = ctx.measureText(seg.text).width;
                    if (seg.bold) {
                        drawRoundedRect(ctx, x - 3, y + Math.round(fs * 0.56), sw + 6, Math.round(fs * 0.48), 5);
                        ctx.fillStyle = skin.highlightBg;
                        ctx.fill();
                        ctx.fillStyle = skinId === 'dark' ? '#fdf6e3' : skinId === 'brutal' ? '#111111' : skin.titleColor;
                    } else {
                        ctx.fillStyle = skin.bodyColor;
                    }
                    ctx.fillText(seg.text, x, y);
                    x += sw;
                }
            };

            // 自适应黄金字号引擎：支持 **重点高亮** 与智能重心微调
            const rawParas = String(slide.body || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
            const parsedParas = rawParas.map((line) => {
                const numMatch = line.match(/^(\d+[.、])\s*(.+)$/);
                if (numMatch) return { kind: 'num', marker: numMatch[1], text: numMatch[2] };
                const bulletMatch = line.match(/^[-*•·▸✅❌⚠️💡]\s*(.+)$/);
                if (bulletMatch) return { kind: 'bullet', marker: line[0] === '❌' || line[0] === '✅' || line[0] === '⚠️' ? line[0] : '•', text: bulletMatch[1] };
                return { kind: 'text', marker: '', text: line };
            });

            const reserveInteract = skinId === 'custom' && customCfg?.elements?.interact !== false;
            const maxY = reserveInteract ? H - 202 : H - 134;
            const availableH = Math.max(180, maxY - cursorY);
            const hasArtBackdrop = skinId === 'custom' && Boolean(_customCardBgImageObj);
            const useBoxedCard = skinId === 'brutal' || hasArtBackdrop;
            const textStartX = useBoxedCard ? 114 : 84;
            const maxTextW = useBoxedCard ? W - 228 : W - 168;
            const totalChars = rawParas.reduce((sum, l) => sum + l.replace(/\*\*/g, '').length, 0);
            const isShortCard = rawParas.length <= 4 && totalChars <= 115;

            const presets = [
                ...(isShortCard
                    ? [
                          { fs: 42, lh: 70, padY: useBoxedCard ? 30 : 12, gap: 32 },
                          { fs: 39, lh: 64, padY: useBoxedCard ? 28 : 10, gap: 28 }
                      ]
                    : []),
                { fs: 36, lh: 59, padY: useBoxedCard ? 28 : 8, gap: 24 },
                { fs: 33, lh: 54, padY: useBoxedCard ? 24 : 6, gap: 20 },
                { fs: 30, lh: 49, padY: useBoxedCard ? 20 : 4, gap: 18 },
                { fs: 27, lh: 44, padY: useBoxedCard ? 18 : 4, gap: 15 },
                { fs: 24, lh: 38, padY: useBoxedCard ? 14 : 2, gap: 12 },
                { fs: 22, lh: 34, padY: useBoxedCard ? 12 : 2, gap: 10 }
            ];

            let chosen = presets[presets.length - 1];
            let chosenLines = [];
            let chosenBoxH = 0;
            for (const preset of presets) {
                const items = [];
                let innerH = 0;
                for (let pi = 0; pi < parsedParas.length; pi++) {
                    const p = parsedParas[pi];
                    const indent = p.kind === 'text' ? 0 : 42;
                    const wrapped = wrapRichLines(p.text, maxTextW - indent, preset.fs, 14);
                    if (!wrapped.length) continue;
                    const itemH = wrapped.length * preset.lh - (preset.lh - preset.fs);
                    items.push({ ...p, indent, wrapped, itemH });
                    innerH += itemH + (items.length > 1 ? preset.gap : 0);
                }
                const boxH = innerH + preset.padY * 2;
                chosen = preset;
                chosenLines = items;
                chosenBoxH = boxH;
                if (boxH <= availableH) break;
            }

            if (chosenLines.length > 0) {
                const actualH = Math.min(chosenBoxH, availableH);
                const verticalNudge = actualH < availableH ? Math.min(148, Math.floor((availableH - actualH) * 0.34)) : 0;
                const cardTop = cursorY + verticalNudge;

                if (useBoxedCard) {
                    drawRoundedRect(ctx, 84, cardTop, W - 168, actualH, 16);
                    ctx.fillStyle = hasArtBackdrop ? 'rgba(255,255,255,0.82)' : '#f4f4f5';
                    ctx.fill();
                    if (skinId === 'brutal') {
                        ctx.strokeStyle = '#18181b';
                        ctx.lineWidth = 3;
                        ctx.stroke();
                    }
                }

                let lineY = cardTop + chosen.padY;
                for (const item of chosenLines) {
                    if (lineY + chosen.fs * 0.85 > cardTop + actualH) break;

                    // 列表项绘制主题色圆点或序号标记
                    if (item.kind === 'bullet') {
                        if (item.marker === '•') {
                            ctx.fillStyle = skin.accent;
                            ctx.beginPath();
                            ctx.arc(textStartX + 10, lineY + Math.round(chosen.fs * 0.48), 5.5, 0, Math.PI * 2);
                            ctx.fill();
                        } else {
                            ctx.font = `700 ${Math.max(20, chosen.fs - 4)}px ${fontFamily}`;
                            ctx.fillStyle = skin.accent;
                            ctx.fillText(item.marker, textStartX, lineY + 2);
                        }
                    } else if (item.kind === 'num') {
                        ctx.font = `700 ${chosen.fs}px ${fontFamily}`;
                        ctx.fillStyle = skin.accent;
                        ctx.fillText(item.marker, textStartX, lineY);
                    }

                    for (const segs of item.wrapped) {
                        if (lineY + chosen.fs * 0.85 > cardTop + actualH) break;
                        drawRichLine(segs, textStartX + item.indent, lineY, chosen.fs);
                        lineY += chosen.lh;
                    }
                    lineY += chosen.gap - (chosen.lh - chosen.fs);
                }
            }
        }

        // 底部统一提示栏
        ctx.strokeStyle = skinId === 'brutal' ? '#18181b' : skin.border;
        ctx.lineWidth = skinId === 'brutal' ? 2.5 : 1.5;
        ctx.beginPath();
        ctx.moveTo(84, H - 116);
        ctx.lineTo(W - 84, H - 116);
        ctx.stroke();

        ctx.font = `600 21px ${fontFamily}`;
        ctx.fillStyle = skin.mutedColor;
        const leftFoot = skinId === 'apple-memo' ? pageText : org || pageText;
        ctx.fillText(leftFoot, 84, H - 92);

        if (customFooter) {
            ctx.font = `700 22px ${fontFamily}`;
            ctx.fillStyle = skin.accent;
            ctx.fillText(customFooter, W - 84 - ctx.measureText(customFooter).width, H - 92);
        }

        return canvas.toDataURL('image/png');
    }

    function setCarouselCardSkin(skin, btn) {
        currentCarouselSkin = skin;
        document.querySelectorAll('#kit-cardskin-pills .kit-pill').forEach((p) => p.classList.remove('active'));
        if (btn) btn.classList.add('active');
        renderCarouselCardDeck();
    }
    window.setCarouselCardSkin = setCarouselCardSkin;

    async function renderCarouselCardDeck() {
        const grid = document.getElementById('kit-carousel-grid');
        if (!grid) return;
        const md = getCurrentMarkdown();
        const slides = parseArticleToCarouselSlides(md);
        const total = slides.length + 1;
        const cards = [];

        // 预加载正文第 2~4 张配图用于交替穿插进要点卡（0 额外生图消耗）
        const articleUrls = extractArticleImages(md);
        const extraUrls = articleUrls.filter((u) => u !== currentPublishKit.coverRawUrl).slice(0, 4);
        const extraImgs = await Promise.all(extraUrls.map((u) => loadImageForCanvas(u)));
        const validExtraImgs = extraImgs.filter(Boolean);

        // 第 1 张直接复用当前 3:4 封面卡（若有）
        if (currentPublishKit.coverCroppedDataUrl) {
            cards.push({ label: '01 封面卡', dataUrl: currentPublishKit.coverCroppedDataUrl });
        }
        let imgCursor = 0;
        slides.forEach((s, i) => {
            const cardIdx = cards.length;
            // 交替穿插：偶数张（第2、4、6张等）若有可用正文配图则做成图文卡片，否则做成大字金句卡
            const useImg = (i % 2 === 0 && imgCursor < validExtraImgs.length) ? validExtraImgs[imgCursor++] : null;
            cards.push({
                label: `${String(cardIdx + 1).padStart(2, '0')} ${useImg ? '图文卡' : '要点卡'}`,
                dataUrl: renderSingleInfoCardCanvas(s, i + 1, total, useImg)
            });
        });

        renderedCarouselCards = cards;
        if (!cards.length) {
            grid.innerHTML = '<div class="kit-empty">正文内容过短，暂无法拆分贴图卡片</div>';
            return;
        }
        grid.innerHTML = cards
            .map((c, idx) => `
                <div class="kit-carousel-card">
                    <img src="${c.dataUrl}" alt="${c.label}" title="点击放大查看" onclick="openImageLightbox('kit', ${idx})" />
                    <div class="kit-carousel-card-foot">
                        <span class="kit-carousel-card-label">${c.label}</span>
                        <div style="display:flex;gap:4px;">
                            <button type="button" class="kit-mini-btn" style="height:22px;padding:0 7px;font-size:11px;" onclick="copyCarouselCard(${idx})">复制</button>
                            <button type="button" class="kit-mini-btn kit-mini-btn-dark" style="height:22px;padding:0 7px;font-size:11px;" onclick="downloadCarouselCard(${idx})">保存</button>
                        </div>
                    </div>
                </div>
            `)
            .join('');
    }
    window.renderCarouselCardDeck = renderCarouselCardDeck;

    async function copyCarouselCard(idx) {
        const card = renderedCarouselCards[idx];
        if (!card || !card.dataUrl) return;
        const prev = currentPublishKit.coverCroppedDataUrl;
        currentPublishKit.coverCroppedDataUrl = card.dataUrl;
        try {
            await copyPublishCoverImage();
        } finally {
            currentPublishKit.coverCroppedDataUrl = prev;
        }
    }
    window.copyCarouselCard = copyCarouselCard;

    // 通用 Tauri 原生图片保存辅助函数（解决 WebView2 中 <a download> 无法保存 dataURL 的问题）
    async function saveDataUrlAsImageFile(dataUrl, defaultFileName) {
        if (!dataUrl) return false;
        try {
            if (window.__TAURI__?.dialog?.save && typeof writeAsBinary === 'function' && dataUrl.startsWith('data:')) {
                const filePath = await window.__TAURI__.dialog.save({
                    defaultPath: defaultFileName,
                    filters: [{ name: 'PNG 超清图片', extensions: ['png', 'jpg', 'jpeg'] }]
                });
                if (!filePath) return false;
                const res = await fetch(dataUrl);
                const buf = await res.arrayBuffer();
                await writeAsBinary(filePath, buf);
                if (typeof showNotification === 'function') {
                    showNotification(`图片已保存：${filePath.split(/[\\/]/).pop()}`, 'success');
                }
                return true;
            }
            const a = document.createElement('a');
            a.href = dataUrl;
            a.download = defaultFileName;
            document.body.appendChild(a);
            a.click();
            a.remove();
            return true;
        } catch (err) {
            if (typeof showNotification === 'function') {
                showNotification('保存图片失败: ' + err.message, 'error');
            }
            return false;
        }
    }

    async function saveAllDataUrlsAsImageFiles(items, filePrefix) {
        if (!items || !items.length) return;
        try {
            if (window.__TAURI__?.dialog?.open && typeof writeAsBinary === 'function') {
                const dirPath = await window.__TAURI__.dialog.open({
                    directory: true,
                    multiple: false,
                    title: '选择保存全套 3:4 贴图的文件夹'
                });
                if (!dirPath || typeof dirPath !== 'string') return;
                const sep = dirPath.includes('\\') ? '\\' : '/';
                const cleanDir = dirPath.replace(/[\\/]+$/, '');
                let savedCount = 0;
                for (let idx = 0; idx < items.length; idx++) {
                    const item = items[idx];
                    if (!item || !item.dataUrl) continue;
                    const filePath = `${cleanDir}${sep}${filePrefix}-${String(idx + 1).padStart(2, '0')}.png`;
                    const res = await fetch(item.dataUrl);
                    const buf = await res.arrayBuffer();
                    await writeAsBinary(filePath, buf);
                    savedCount += 1;
                }
                if (typeof showNotification === 'function') {
                    showNotification(`已将全部 ${savedCount} 张 3:4 贴图保存到所选文件夹`, 'success');
                }
                return;
            }
            // 浏览器环境兜底
            items.forEach((item, idx) => {
                setTimeout(() => {
                    const a = document.createElement('a');
                    a.href = item.dataUrl;
                    a.download = `${filePrefix}-${String(idx + 1).padStart(2, '0')}.jpg`;
                    document.body.appendChild(a);
                    a.click();
                    a.remove();
                }, idx * 180);
            });
            if (typeof showNotification === 'function') {
                showNotification(`已开始批量导出全部 ${items.length} 张 3:4 贴图卡片`, 'success');
            }
        } catch (err) {
            if (typeof showNotification === 'function') {
                showNotification('批量保存图片失败: ' + err.message, 'error');
            }
        }
    }

    async function downloadCarouselCard(idx) {
        const card = renderedCarouselCards[idx];
        if (!card || !card.dataUrl) return;
        const spec = getActivePublishSpec();
        await saveDataUrlAsImageFile(card.dataUrl, `${spec.id}-card-${String(idx + 1).padStart(2, '0')}.jpg`);
    }
    window.downloadCarouselCard = downloadCarouselCard;

    async function downloadAllCarouselCards() {
        if (!renderedCarouselCards.length) return;
        const spec = getActivePublishSpec();
        await saveAllDataUrlsAsImageFiles(renderedCarouselCards, `${spec.id}-card`);
    }
    window.downloadAllCarouselCards = downloadAllCarouselCards;

    // =========================================================================
    // 10. 多平台独立稿件槽位（互不覆盖）+ 贴图号图文分离发稿工作台 + 一键平台适配
    // =========================================================================
    const CARD_FEED_PLATFORMS = ['xhs', 'xiaolvshu', 'douyin'];
    const PLATFORM_ADAPT_RULES = {
        gzh: {
            name: '微信公众号',
            titleMax: 64,
            rule: '改写为舒朗、有温度、结构完整的微信公众号深度阅读体（800~1400字），段落自然有呼吸感，保留清晰小标题与原有配图链接。'
        },
        xhs: {
            name: '贴图号（小红书 / 小绿书 / 抖音通用）',
            titleMax: 20,
            rule: '浓缩改写为适用于小红书、微信小绿书、抖音图文三平台通发的高质感贴图笔记（260~450字）：1个12~16字（严禁超过20字）吸睛痛点或清单主标题（# 标题）+ 4个精炼 ## 短标题分节（每节55~90字，段落短小干脆），口吻真实克制、严禁使用“家人们/绝绝子”等浮夸词，文末加1句自然互动提问和5个精准 #话题标签。不要在正文段落中间插入图片链接。'
        },
        xiaolvshu: {
            name: '微信小绿书',
            titleMax: 20,
            rule: '浓缩改写为微信小绿书（公众号图片消息贴图号）结构（260~450字）：1个12~16字（严禁超过20字）痛点或清单主标题（# 标题）+ 4个精炼 ## 短标题分节（每节50~90字），克制真实、严禁使用“家人们/绝绝子”，文末加1句柔和互动与5个 #话题标签。不要在正文段落中间插入图片链接。'
        },
        douyin: {
            name: '抖音图文',
            titleMax: 20,
            rule: '浓缩改写为抖音图文（贴图号）强节奏干货体（200~360字）：1个12~16字（严禁超过20字）强钩子主标题（# 标题）+ 4个短平快 ## 金句要点小节（每节45~80字，手机满屏大字易读），文末加1句评论区提问与5个 #热门话题。不要在正文段落中间插入图片链接。'
        },
        zhihu: {
            name: '知乎',
            titleMax: 50,
            rule: '重构为知乎理性高赞专栏/回答体：开头先抛明确结论与核心视角，正文逻辑严密、分点论证、克制客观不煽情，保留原图链接。'
        },
        toutiao: {
            name: '今日头条',
            titleMax: 30,
            rule: '重构为今日头条信息流科普文：开篇直击大众关心痛点、语言通俗口语化、段落短小（每段2~3行），小标题信息量明确，保留原图链接。'
        }
    };

    // 各平台独立稿件槽位：gzh 始终作为默认主稿，其余平台按需拥有独立分身，互不覆盖
    const platformDrafts = {
        gzh: null,
        xhs: null,
        xiaolvshu: null,
        douyin: null,
        zhihu: null,
        toutiao: null
    };
    // 标记哪些独立槽位是由当前公众号主稿「AI 适配此平台」衍生的（仅此类才允许复用主稿配图；直接 AI 原创贴图号绝不串用公众号旧图）
    const platformDraftDerivedFromGzh = {
        xhs: false,
        xiaolvshu: false,
        douyin: false
    };
    window.markCardFeedDraftStandalone = function (pid, content) {
        const key = pid || 'xhs';
        if (CARD_FEED_PLATFORMS.includes(key)) {
            platformDraftDerivedFromGzh[key] = false;
            if (typeof content === 'string') {
                platformDrafts[key] = content;
                updateTopbarDraftIndicators();
            }
        }
    };
    window.resetEditorialPlatformDrafts = function () {
        Object.keys(platformDrafts).forEach((k) => {
            platformDrafts[k] = null;
        });
        Object.keys(platformDraftDerivedFromGzh).forEach((k) => {
            platformDraftDerivedFromGzh[k] = false;
        });
        _preAdaptBackup = '';
        updateTopbarDraftIndicators();
    };
    let _isSwitchingPlatformDraft = false;
    let _cardFeedRenderTimer = null;
    let _cardFeedRenderedItems = [];

    function getBaseMasterMarkdown() {
        return platformDrafts.gzh !== null ? platformDrafts.gzh : getCurrentMarkdown();
    }

    function updateTopbarDraftIndicators() {
        Object.keys(platformDrafts).forEach((pid) => {
            const btn = document.getElementById(`${pid}-button`);
            if (!btn) return;
            // 除公众号主稿外，只要该平台拥有独立专属版本就点亮绿色小圆点
            const hasDedicated = pid !== 'gzh' && platformDrafts[pid] !== null;
            btn.classList.toggle('has-draft', hasDedicated);
        });
    }

    function handlePlatformSwitchDraft(prevPlatform, nextPlatform) {
        const curMd = getCurrentMarkdown();
        // 1. 离开旧平台前，妥善保存旧平台内容（绝不误覆盖公众号主稿）
        if (prevPlatform === 'gzh') {
            platformDrafts.gzh = curMd;
        } else if (prevPlatform && Object.prototype.hasOwnProperty.call(platformDrafts, prevPlatform)) {
            if (platformDrafts[prevPlatform] !== null || curMd !== getBaseMasterMarkdown()) {
                platformDrafts[prevPlatform] = curMd;
            }
        }
        // 首次切离公众号时，确保主稿已锁定
        if (platformDrafts.gzh === null) {
            platformDrafts.gzh = curMd;
        }

        // 2. 切入新平台：若有独立版本则展示独立版，否则通用展示公众号主稿
        const targetMd = platformDrafts[nextPlatform] !== null ? platformDrafts[nextPlatform] : getBaseMasterMarkdown();
        if (targetMd !== curMd && typeof window.syncMarkdownToLeftAndRight === 'function') {
            _isSwitchingPlatformDraft = true;
            try {
                window.syncMarkdownToLeftAndRight(targetMd);
            } finally {
                _isSwitchingPlatformDraft = false;
            }
        }
        updateTopbarDraftIndicators();
    }
    window.handlePlatformSwitchDraft = handlePlatformSwitchDraft;

    function onMarkdownContentUpdatedForPlatform(newMd) {
        if (_isSwitchingPlatformDraft) return;
        const pid = typeof window.getCurrentPlatform === 'function' ? window.getCurrentPlatform() : 'gzh';
        if (pid === 'gzh') {
            platformDrafts.gzh = newMd;
        } else if (Object.prototype.hasOwnProperty.call(platformDrafts, pid)) {
            // 如果用户在非公众号平台主动修改了内容（与主稿不同），自动为其建立独立槽位，不影响公众号原稿
            if (platformDrafts[pid] !== null || (platformDrafts.gzh !== null && newMd !== platformDrafts.gzh)) {
                platformDrafts[pid] = newMd;
            }
        }
        updateTopbarDraftIndicators();
        if (CARD_FEED_PLATFORMS.includes(pid)) {
            scheduleCardFeedWorkspaceRender();
        }
    }
    window.onMarkdownContentUpdatedForPlatform = onMarkdownContentUpdatedForPlatform;

    function syncCurrentPlatformFromBase() {
        const pid = typeof window.getCurrentPlatform === 'function' ? window.getCurrentPlatform() : 'gzh';
        if (pid === 'gzh') return;
        const baseMd = getBaseMasterMarkdown();
        platformDrafts[pid] = null;
        if (typeof window.syncMarkdownToLeftAndRight === 'function') {
            _isSwitchingPlatformDraft = true;
            try {
                window.syncMarkdownToLeftAndRight(baseMd);
            } finally {
                _isSwitchingPlatformDraft = false;
            }
        }
        updateTopbarDraftIndicators();
        if (CARD_FEED_PLATFORMS.includes(pid)) {
            renderCardFeedWorkspace();
        }
        if (typeof showNotification === 'function') {
            showNotification('已同步公众号主稿内容到当前平台', 'info');
        }
    }
    window.syncCurrentPlatformFromBase = syncCurrentPlatformFromBase;

    // 剥离所有图片链接与 Markdown 富文本标记，提取贴图号可直接发布的纯净标题与正文
    function extractPureCardFeedText(md) {
        let raw = String(md || '');
        // 提取独立的「【评论区置顶】」引导语并从发帖正文中剥离
        let pinnedComment = '';
        const pinnedMatch = raw.match(/^\s*【评论区置顶】[：:\s]*(.+)$/m);
        if (pinnedMatch) {
            pinnedComment = pinnedMatch[1].replace(/\*\*/g, '').replace(/`/g, '').trim();
            raw = raw.replace(pinnedMatch[0], '');
        }

        // 移除 HTML 注释、机构底卡和自定义排版卡片语法外壳
        raw = raw.replace(/<!--[\s\S]*?-->/g, '');
        raw = raw.replace(/:::orgcard[\s\S]*?:::/g, '');
        raw = raw.replace(/:::[a-zA-Z0-9_-]+[^\n]*\r?\n?/g, '');
        raw = raw.replace(/^:::\s*$/gm, '');
        // 彻底剥离 Markdown 图片与 HTML img 标签
        raw = raw.replace(/!\[[^\]]*\]\([^)]+\)/g, '');
        raw = raw.replace(/<img[^>]*>/gi, '');

        // 提取主标题（优先第一行 # 标题）
        let title = '';
        const h1Match = raw.match(/^\s*#\s+(.+)$/m);
        if (h1Match) {
            title = h1Match[1].replace(/\*\*/g, '').replace(/`/g, '').trim();
            raw = raw.replace(h1Match[0], '');
        } else {
            const firstLine = raw.split(/\r?\n/).map((l) => l.trim()).find(Boolean) || '';
            title = firstLine.replace(/^#+\s*/, '').replace(/\*\*/g, '').slice(0, 32);
        }

        // 净化正文为平台后台可直接粘贴的纯文本（保留自然克制的 Emoji、清爽小节分段与 #话题标签）
        const cleanUnnaturalEmojiClusters = (s) => {
            return String(s || '')
                // 清理连续堆砌的 2 个及以上 Emoji（如 🔥💡👉、❌🙅‍♀️），只保留第 1 个保持清爽自然
                .replace(/([\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]\uFE0F?(?:\u200D[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]\uFE0F?)*)(?:\s*[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]\uFE0F?(?:\u200D[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]\uFE0F?)*)+/gu, '$1')
                // 清理过强微商感/浮夸表情脸
                .replace(/[😜🤯🚀🎉🙌👏💥🔥💯😱😭😂🤣]+/gu, '');
        };

        const lines = raw.split(/\r?\n/).map((line) => {
            let l = line.trimEnd();
            // ## / ### 小标题转为干净的视觉分段行（清爽克制，不再硬塞红图钉）
            if (/^\s*#{2,6}\s+/.test(l)) {
                const headingText = cleanUnnaturalEmojiClusters(l.replace(/^\s*#{2,6}\s+/, '').replace(/\|.*$/, '')).trim();
                const startsWithEmoji = /^[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}0-9️⃣▸•]/u.test(headingText);
                l = startsWithEmoji ? headingText : `▸ ${headingText}`;
            }
            // 去除引用符、分割线、加粗/斜体/行内代码/链接语法
            if (/^\s*([-*_]){3,}\s*$/.test(l)) return '';
            l = l.replace(/^\s*>\s?/, '');
            l = l.replace(/\*\*(.+?)\*\*/g, '$1');
            l = l.replace(/__(.+?)__/g, '$1');
            l = l.replace(/`([^`]+)`/g, '$1');
            l = l.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
            return cleanUnnaturalEmojiClusters(l).replace(/\s{2,}/g, ' ').trimEnd();
        });

        const body = lines
            .join('\n')
            .replace(/\n{3,}/g, '\n\n')
            .trim();

        if (!pinnedComment && title) {
            pinnedComment = '如果手头有看不懂的细节，或者拿不准自己属于哪种情况，可以直接在评论区打出来，看到都会抽空回~';
        }

        return { title, body, pinnedComment };
    }

    function syncRightPaneForPlatform(pid) {
        const rightFrame = document.getElementById('rightFrame');
        const cardPane = document.getElementById('cardFeedPreviewPane');
        const adaptBtn = document.getElementById('adaptPlatformBtn');
        const restoreBtn = document.getElementById('restoreOriginalBtn');

        const isCard = CARD_FEED_PLATFORMS.includes(pid);
        // 顶栏「适配此平台」仅在知乎 / 今日头条按需出现；公众号和三大贴图号（工作台内置）隐藏
        if (adaptBtn) {
            if (pid === 'zhihu' || pid === 'toutiao') {
                adaptBtn.style.display = 'inline-block';
                adaptBtn.textContent = pid === 'zhihu' ? '适配知乎' : '适配头条';
            } else {
                adaptBtn.style.display = 'none';
            }
        }
        if (restoreBtn) {
            restoreBtn.style.display = (pid === 'zhihu' || pid === 'toutiao') && platformDrafts[pid] !== null ? 'inline-block' : 'none';
        }

        if (!rightFrame || !cardPane) return;
        if (isCard) {
            rightFrame.style.display = 'none';
            cardPane.style.display = 'block';
            renderCardFeedWorkspace();
        } else {
            cardPane.style.display = 'none';
            rightFrame.style.display = '';
        }
        if (typeof updateEditorStatusBar === 'function') {
            updateEditorStatusBar();
        }
    }
    window.syncRightPaneForPlatform = syncRightPaneForPlatform;

    function scheduleCardFeedWorkspaceRender() {
        clearTimeout(_cardFeedRenderTimer);
        _cardFeedRenderTimer = setTimeout(() => {
            renderCardFeedWorkspace();
        }, 260);
    }

    function setCardFeedSkin(skin, btn) {
        currentCarouselSkin = skin;
        document.querySelectorAll('#cf-skin-pills .cf-pill').forEach((p) => p.classList.remove('active'));
        if (btn) btn.classList.add('active');
        syncCustomCardThemePanelUI();
        renderCardFeedWorkspace();
        if (typeof updateEditorStatusBar === 'function') {
            updateEditorStatusBar();
        }
    }
    window.setCardFeedSkin = setCardFeedSkin;

    async function renderCardFeedWorkspace() {
        const cardPane = document.getElementById('cardFeedPreviewPane');
        if (!cardPane || cardPane.style.display === 'none') return;

        const pid = typeof window.getCurrentPlatform === 'function' ? window.getCurrentPlatform() : 'xhs';
        if (!CARD_FEED_PLATFORMS.includes(pid)) return;

        const cfg = PLATFORM_ADAPT_RULES[pid] || PLATFORM_ADAPT_RULES.xhs;
        ensureCardFeedMetaInputs('健康科普');
        syncCustomCardThemePanelUI();
        if (currentCarouselSkin === 'custom') {
            await ensureCustomCardBgLoaded();
        }
        const md = getCurrentMarkdown();
        const isDedicated = platformDrafts[pid] !== null;

        // 1. 顶部平台名与独立状态指示
        const nameEl = document.getElementById('cf-platform-name');
        const statusEl = document.getElementById('cf-draft-status');
        const syncBtn = document.getElementById('cf-sync-base-btn');
        if (nameEl) nameEl.textContent = cfg.name;
        if (statusEl) {
            statusEl.textContent = isDedicated
                ? '独立专属版本 · 已与公众号原稿完全隔离'
                : '通用展示主稿 · 点右侧「AI 适配此平台」生成独立版（不影响公众号）';
            statusEl.classList.toggle('is-dedicated', isDedicated);
        }
        if (syncBtn) syncBtn.style.display = isDedicated ? 'inline-block' : 'none';

        // 2. 下半区：纯文本标题、正文与评论区置顶引导语（0 图片、0 Markdown 标记）
        const { title, body, pinnedComment } = extractPureCardFeedText(md);
        const titleEl = document.getElementById('cf-pure-title');
        const bodyEl = document.getElementById('cf-pure-body');
        const pinnedEl = document.getElementById('cf-pinned-comment');
        const titleCountEl = document.getElementById('cf-title-count');
        const bodyCountEl = document.getElementById('cf-body-count');
        if (titleEl) titleEl.textContent = title || '（暂无标题，请在左侧输入 # 主标题）';
        if (bodyEl) bodyEl.textContent = body || '（暂无正文内容）';
        if (pinnedEl) pinnedEl.textContent = pinnedComment || '（暂无评论区置顶引导语）';
        if (titleCountEl) {
            const len = title.length;
            const max = cfg.titleMax || 20;
            titleCountEl.textContent = `${len} / ${max} 字`;
            titleCountEl.classList.toggle('is-over', len > max);
        }
        if (bodyCountEl) {
            bodyCountEl.textContent = `${body.replace(/\s+/g, '').length} 字`;
        }

        // 3. 上半区：独立配图组（自动复用当前稿与主稿的配图池，0 额外生图消耗）
        const gallery = document.getElementById('cf-gallery');
        const countEl = document.getElementById('cf-img-count');
        if (!gallery) return;

        const ownUrls = extractArticleImages(md);
        // 仅当未单独创作（通用展示主稿）或明确通过「AI 适配此平台」从主稿衍生时，才复用公众号主稿配图；
        // 直接在贴图号下 AI 原创且关闭「智能配图」时，绝不串用公众号上一篇文章的旧配图
        const shouldReuseMasterImgs = !isDedicated || Boolean(platformDraftDerivedFromGzh[pid]);
        const baseUrls = shouldReuseMasterImgs ? extractArticleImages(getBaseMasterMarkdown()) : [];
        const mergedUrls = Array.from(new Set([...ownUrls, ...baseUrls])).slice(0, 6);
        const loadedImgs = (await Promise.all(mergedUrls.map((u) => loadImageForCanvas(u)))).filter(Boolean);

        const slides = parseArticleToCarouselSlides(md);
        const total = slides.length + 1;
        const items = [];

        // 第 1 张永远必出「01 主题封面首图」（有配图则主题图文封面，无配图则极简大字主题海报）
        const coverBullets = slides.map((s) => s.title).filter(Boolean);
        const coverImgObj = loadedImgs.length > 0 ? loadedImgs[0] : null;
        const themeCoverData = renderThemeCoverCardCanvas(title || '精选图文笔记', coverBullets, coverImgObj, cfg.name);
        items.push({ label: '01 主题首图', dataUrl: themeCoverData });

        // 后续要点卡：交替穿插剩余配图（偶数张「上半幅配图 + 下半幅要点」图文卡，奇数张主题要点卡）
        let imgCursor = coverImgObj ? 1 : 0;
        slides.forEach((s, i) => {
            const useImg = i % 2 === 0 && imgCursor < loadedImgs.length ? loadedImgs[imgCursor++] : null;
            const cardNum = items.length + 1;
            items.push({
                label: `${String(cardNum).padStart(2, '0')} ${useImg ? '图文卡' : '要点卡'}`,
                dataUrl: renderSingleInfoCardCanvas(s, i + 1, total, useImg)
            });
        });

        // 若还有未被要点卡用完的原生配图，直接作为 1800×2400 超清 3:4 氛围图附在画廊末尾
        while (imgCursor < loadedImgs.length && items.length < 9) {
            const rawCanvas = document.createElement('canvas');
            rawCanvas.width = 1800;
            rawCanvas.height = 2400;
            const rctx = rawCanvas.getContext('2d');
            rctx.imageSmoothingEnabled = true;
            rctx.imageSmoothingQuality = 'high';
            drawImageCover(rctx, loadedImgs[imgCursor++], 0, 0, 1800, 2400);
            const cardNum = items.length + 1;
            items.push({
                label: `${String(cardNum).padStart(2, '0')} 纯净配图`,
                dataUrl: rawCanvas.toDataURL('image/png')
            });
        }

        _cardFeedRenderedItems = items;
        if (countEl) countEl.textContent = `${items.length} 张`;
        if (!items.length) {
            gallery.innerHTML = '<div class="cf-empty">暂无配图或正文要点，输入内容后将自动生成 3:4 贴图卡片组</div>';
            return;
        }

        gallery.innerHTML = items
            .map(
                (item, idx) => `
                <div class="cf-img-item">
                    <img src="${item.dataUrl}" alt="${item.label}" title="点击放大查看" onclick="openImageLightbox('cardfeed', ${idx})" />
                    <div class="cf-img-foot">
                        <span class="cf-img-label">${item.label}</span>
                        <div style="display:flex;gap:4px;">
                            <button type="button" class="cf-mini-btn" onclick="copyCardFeedImage(${idx})">复制</button>
                            <button type="button" class="cf-mini-btn cf-mini-btn-dark" onclick="downloadCardFeedImage(${idx})">保存</button>
                        </div>
                    </div>
                </div>
            `
            )
            .join('');
    }
    window.renderCardFeedWorkspace = renderCardFeedWorkspace;

    async function copyCardFeedImage(idx) {
        const item = _cardFeedRenderedItems[idx];
        if (!item || !item.dataUrl) return;
        const prev = currentPublishKit.coverCroppedDataUrl;
        currentPublishKit.coverCroppedDataUrl = item.dataUrl;
        try {
            await copyPublishCoverImage();
        } finally {
            currentPublishKit.coverCroppedDataUrl = prev;
        }
    }
    window.copyCardFeedImage = copyCardFeedImage;

    async function downloadCardFeedImage(idx) {
        const item = _cardFeedRenderedItems[idx];
        if (!item || !item.dataUrl) return;
        const pid = typeof window.getCurrentPlatform === 'function' ? window.getCurrentPlatform() : 'xhs';
        await saveDataUrlAsImageFile(item.dataUrl, `${pid}-post-${String(idx + 1).padStart(2, '0')}.png`);
    }
    window.downloadCardFeedImage = downloadCardFeedImage;

    async function downloadAllCardFeedImages() {
        if (!_cardFeedRenderedItems.length) {
            if (typeof showNotification === 'function') showNotification('当前没有可导出的贴图卡片', 'warning');
            return;
        }
        const pid = typeof window.getCurrentPlatform === 'function' ? window.getCurrentPlatform() : 'xhs';
        await saveAllDataUrlsAsImageFiles(_cardFeedRenderedItems, `${pid}-post`);
    }
    window.downloadAllCardFeedImages = downloadAllCardFeedImages;

    async function writePlainTextClipboard(text, okMsg) {
        if (!text) return;
        try {
            await navigator.clipboard.writeText(text);
            if (typeof showNotification === 'function') showNotification(okMsg, 'success');
        } catch (err) {
            const ta = document.createElement('textarea');
            ta.value = text;
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            ta.remove();
            if (typeof showNotification === 'function') showNotification(okMsg, 'success');
        }
    }

    async function copyCardFeedTitle() {
        const { title } = extractPureCardFeedText(getCurrentMarkdown());
        await writePlainTextClipboard(title, '已复制纯文本标题');
    }
    window.copyCardFeedTitle = copyCardFeedTitle;

    async function copyCardFeedPureBody() {
        const { body } = extractPureCardFeedText(getCurrentMarkdown());
        await writePlainTextClipboard(body, '已复制纯净无图正文（含 #话题标签），可直接粘贴发布');
    }
    window.copyCardFeedPureBody = copyCardFeedPureBody;

    async function copyCardFeedFullPlainText() {
        const { title, body } = extractPureCardFeedText(getCurrentMarkdown());
        const full = title ? `${title}\n\n${body}` : body;
        await writePlainTextClipboard(full, '已复制纯文本标题与正文（无图片标签、无 HTML 格式）');
    }
    window.copyCardFeedFullPlainText = copyCardFeedFullPlainText;

    async function copyCardFeedPinnedComment() {
        const { pinnedComment } = extractPureCardFeedText(getCurrentMarkdown());
        if (!pinnedComment) {
            if (typeof showNotification === 'function') showNotification('当前暂无评论区置顶引导语', 'info');
            return;
        }
        await writePlainTextClipboard(pinnedComment, '已复制评论区置顶引导语，发帖后可直接自评置顶');
    }
    window.copyCardFeedPinnedComment = copyCardFeedPinnedComment;

    let _preAdaptBackup = '';

    async function adaptArticleToCurrentPlatform() {
        const pid = typeof window.getCurrentPlatform === 'function' ? window.getCurrentPlatform() : 'gzh';
        const cfg = PLATFORM_ADAPT_RULES[pid] || PLATFORM_ADAPT_RULES.gzh;
        // 优先基于公众号主稿进行平台改写，确保源素材最完整且绝不覆盖公众号原稿
        const sourceMd = (pid !== 'gzh' ? getBaseMasterMarkdown() : getCurrentMarkdown()).trim();
        if (sourceMd.length < 30) {
            if (typeof showNotification === 'function') showNotification('当前正文内容过短，无法改写', 'warning');
            return;
        }
        if (!window.callQuickAiText) {
            if (typeof showNotification === 'function') showNotification('AI 文本通道未就绪', 'error');
            return;
        }

        const btn = document.getElementById('adaptPlatformBtn');
        const restoreBtn = document.getElementById('restoreOriginalBtn');

        if (btn) {
            btn.disabled = true;
            btn.textContent = `适配${cfg.name}中...`;
        }
        if (typeof showNotification === 'function') {
            showNotification(`正在生成「${cfg.name}」独立专属版本（公众号原稿不受影响）...`, 'info');
        }

        try {
            // 锁定公众号主稿，绝不丢失
            if (platformDrafts.gzh === null) {
                platformDrafts.gzh = sourceMd;
            }
            if (!_preAdaptBackup) {
                _preAdaptBackup = sourceMd;
            }
            const isCard = CARD_FEED_PLATFORMS.includes(pid);
            const selectedAngle = document.getElementById('cf-adapt-angle')?.value || 'auto';
            const angleRuleMap = {
                auto: '采用「随原稿语境自然展开」体裁：尊重原稿本身的叙事气质（观察、共情、认知或实用指南），用“共鸣定调 → 核心判断 → 温和落脚”的起承转合改写，绝不硬套红黑榜或清单。',
                avoid: '采用「误区辨析/认知纠偏」体裁：温和拆解大众最容易产生的认知偏差，说清原因与科学替代思路，克制客观、不喊口号。',
                empathy: '采用「深度共情/情绪切片」体裁：捕捉读者面对特定处境时不好意思说出口的焦虑与纠结，用温柔清醒的语言安抚情绪并给出支撑。',
                checklist: '采用「自测对照/细节参考」体裁：提炼 3~4 个具体的日常观察维度供对照参考，分清正常波动与需要留意的信号，不制造恐慌。',
                story: '采用「一线见闻/真实场景观察」体裁：从贴近日常的普遍困惑与细节场景切入，真诚平实带出专业分寸感，绝不硬广。',
                guide: '采用「极简实用攻略」体裁：理清实际操作顺序与关键时间窗，干脆利落方便收藏备用。'
            };
            const targetRule = isCard
                ? `${angleRuleMap[selectedAngle] || angleRuleMap.auto}\n结构与口吻铁律（必须严格遵守）：\n- **活人手机打字大白话**：绝对禁止中学生散文诗（严禁微凉、身影、微风、底气、气息、推开玻璃门等文艺腔）、严禁居高临下说教，也严禁硬塞医院地址/商圈地标/“路过顺路去医院”式硬广；\n- 1个 8~15 字口语抓人的封面主标题（\`# 标题\`，不加 Emoji）；\n- 4个递进式内容卡（\`## 6~11字短标题\` 单独成行，不加 Emoji、不写顺口溜），每节正文严格控制在 **40~65 字（2~3 句短句）**，必须输出实在的信息差或可照做的细节；\n- **视觉重点高亮**：每节正文里必须用 \`**核心半句或关键词**\` 标出 1 处（6~16 字）最抓人的重点供卡片荧光高亮；\n- 结尾另起一行写 1 句自然评论区互动提问 + 5 个 2~5 字大众真实搜索短 #话题标签（严禁 8 字以上长标签），最后另起一行以 \`【评论区置顶】\` 开头写 1 句 25~55 字自然真诚的评论区自评引导语（不带违规导流词）。`
                : cfg.rule;
            const imgRule = isCard
                ? '2. 该平台为图文分离模式，**不要在正文段落中间保留图片语法**，专注于像真人手机打字一样鲜活的大白话与 #话题标签。'
                : '2. 尽可能保留原稿中的 Markdown 图片语法 ![...](...)，不要篡改任何图片 URL。';

            const prompt = `你是资深全平台新媒体主编。请将下方原稿改写为最适合「${cfg.name}」发布的 Markdown 文章。

【改写目标】
${targetRule}

【严格要求】
1. 保留原稿核心事实与专业准确度，严禁编造医疗/数据承诺，避免广告法违禁词。
${imgRule}
3. 直接输出改写后的完整 Markdown 正文，严禁输出任何开场白、解释或代码块包裹。

【原稿内容】
${sourceMd}`;

            const adapted = await window.callQuickAiText(prompt, { timeoutMs: 120000 });
            if (!adapted) throw new Error('模型未返回有效内容');

            // 仅写入当前目标平台的独立槽位，公众号和其他平台原封不动
            platformDrafts[pid] = adapted;
            if (isCard) {
                platformDraftDerivedFromGzh[pid] = true;
            }
            if (typeof window.syncMarkdownToLeftAndRight === 'function') {
                _isSwitchingPlatformDraft = true;
                try {
                    window.syncMarkdownToLeftAndRight(adapted);
                } finally {
                    _isSwitchingPlatformDraft = false;
                }
            }
            updateTopbarDraftIndicators();
            if (isCard) {
                renderCardFeedWorkspace();
            }
            if (restoreBtn && (pid === 'zhihu' || pid === 'toutiao')) restoreBtn.style.display = 'inline-block';
            if (typeof showNotification === 'function') {
                showNotification(`已生成「${cfg.name}」独立版本！切回公众号即可随时查看原稿`, 'success');
            }
        } catch (err) {
            if (typeof showNotification === 'function') {
                showNotification('平台文风适配失败: ' + err.message, 'error');
            }
        } finally {
            if (btn) {
                btn.disabled = false;
                btn.textContent = pid === 'zhihu' ? '适配知乎' : pid === 'toutiao' ? '适配头条' : '适配此平台';
            }
        }
    }
    window.adaptArticleToCurrentPlatform = adaptArticleToCurrentPlatform;

    // =========================================================================
    // 11. 高清图片灯箱放大查看器（支持左右切换、键盘 Esc/←/→、直接复制与保存）
    // =========================================================================
    let _lightboxSource = 'cardfeed'; // 'cardfeed' | 'kit'
    let _lightboxIndex = 0;

    function getLightboxItems() {
        return _lightboxSource === 'kit' ? renderedCarouselCards : _cardFeedRenderedItems;
    }

    const LIGHTBOX_DRAG_SPECS = [
        { key: 'stamp', boxKey: 'stampBox', label: '干货印章', baseW: 162, baseH: 162 },
        { key: 'interact', boxKey: 'interactBox', label: '互动图标', baseW: 368, baseH: 54 },
        { key: 'stickers', boxKey: 'stickersBox', label: '治愈贴纸', baseW: 120, baseH: 88 }
    ];

    function renderLightboxInteractiveOverlay() {
        const overlay = document.getElementById('dzLbOverlay');
        const resetBtn = document.getElementById('dzLbResetPosBtn');
        const imgEl = document.getElementById('dzLbImg');
        if (!overlay || !imgEl) return;

        const isEditable = _lightboxSource === 'cardfeed' && currentCarouselSkin === 'custom';
        overlay.style.display = isEditable ? 'block' : 'none';
        if (resetBtn) resetBtn.style.display = isEditable ? 'inline-block' : 'none';
        if (!isEditable) {
            overlay.innerHTML = '';
            return;
        }

        const cfg = getCustomCardThemeConfig();
        const els = cfg.elements || {};
        overlay.innerHTML = '';

        LIGHTBOX_DRAG_SPECS.forEach((spec) => {
            const isEnabled = spec.key === 'stickers' ? els.stickers === true : els[spec.key] !== false;
            if (!isEnabled) return;
            const box = sanitizeElementBox(els[spec.boxKey], DEFAULT_ELEMENT_BOXES[spec.boxKey]);

            const handle = document.createElement('div');
            handle.className = 'dz-el-handle';
            handle.title = `拖动移动「${spec.label}」，拖右下角圆点调大小`;

            const updateHandleRect = (b) => {
                const wPct = ((spec.baseW * b.scale) / 900) * 100;
                const hPct = ((spec.baseH * b.scale) / 1200) * 100;
                const lPct = ((b.x - (spec.baseW * b.scale) / 2) / 900) * 100;
                const tPct = ((b.y - (spec.baseH * b.scale) / 2) / 1200) * 100;
                handle.style.left = `${lPct}%`;
                handle.style.top = `${tPct}%`;
                handle.style.width = `${wPct}%`;
                handle.style.height = `${hPct}%`;
            };
            updateHandleRect(box);

            const tag = document.createElement('span');
            tag.className = 'dz-el-tag';
            tag.textContent = `${spec.label} ${Math.round(box.scale * 100)}%`;
            handle.appendChild(tag);

            const resizer = document.createElement('span');
            resizer.className = 'dz-el-resize';
            resizer.title = '拖拽缩放大小';
            handle.appendChild(resizer);

            // 拖拽移动位置
            handle.addEventListener('mousedown', (evt) => {
                if (evt.target === resizer) return;
                evt.preventDefault();
                evt.stopPropagation();
                const rect = imgEl.getBoundingClientRect();
                if (!rect.width || !rect.height) return;
                const startX = evt.clientX;
                const startY = evt.clientY;
                const curBox = { ...box };
                let latestBox = { ...curBox };
                handle.classList.add('is-dragging');

                const onMove = (me) => {
                    const dx = ((me.clientX - startX) / rect.width) * 900;
                    const dy = ((me.clientY - startY) / rect.height) * 1200;
                    latestBox = sanitizeElementBox({ x: curBox.x + dx, y: curBox.y + dy, scale: curBox.scale }, DEFAULT_ELEMENT_BOXES[spec.boxKey]);
                    updateHandleRect(latestBox);
                };
                const onUp = async () => {
                    handle.classList.remove('is-dragging');
                    window.removeEventListener('mousemove', onMove);
                    window.removeEventListener('mouseup', onUp);
                    const latestCfg = getCustomCardThemeConfig();
                    saveCustomCardThemeConfig({
                        elements: { ...latestCfg.elements, [spec.boxKey]: latestBox }
                    });
                    await renderCardFeedWorkspace();
                    renderLightboxFrame();
                };
                window.addEventListener('mousemove', onMove);
                window.addEventListener('mouseup', onUp);
            });

            // 拖拽右下角圆点缩放大小
            resizer.addEventListener('mousedown', (evt) => {
                evt.preventDefault();
                evt.stopPropagation();
                const rect = imgEl.getBoundingClientRect();
                if (!rect.width || !rect.height) return;
                const startX = evt.clientX;
                const startY = evt.clientY;
                const curBox = { ...box };
                let latestBox = { ...curBox };
                handle.classList.add('is-dragging');

                const onMove = (me) => {
                    const deltaPx = (me.clientX - startX + (me.clientY - startY)) * 0.5;
                    const deltaScale = deltaPx / Math.max(80, rect.width * 0.25);
                    latestBox = sanitizeElementBox(
                        { x: curBox.x, y: curBox.y, scale: curBox.scale + deltaScale },
                        DEFAULT_ELEMENT_BOXES[spec.boxKey]
                    );
                    updateHandleRect(latestBox);
                    tag.textContent = `${spec.label} ${Math.round(latestBox.scale * 100)}%`;
                };
                const onUp = async () => {
                    handle.classList.remove('is-dragging');
                    window.removeEventListener('mousemove', onMove);
                    window.removeEventListener('mouseup', onUp);
                    const latestCfg = getCustomCardThemeConfig();
                    saveCustomCardThemeConfig({
                        elements: { ...latestCfg.elements, [spec.boxKey]: latestBox }
                    });
                    await renderCardFeedWorkspace();
                    renderLightboxFrame();
                };
                window.addEventListener('mousemove', onMove);
                window.addEventListener('mouseup', onUp);
            });

            overlay.appendChild(handle);
        });
    }

    async function resetCardElementPositions() {
        const cur = getCustomCardThemeConfig().elements || {};
        saveCustomCardThemeConfig({
            elements: {
                ...cur,
                stampBox: { ...DEFAULT_ELEMENT_BOXES.stampBox },
                interactBox: { ...DEFAULT_ELEMENT_BOXES.interactBox },
                stickersBox: { ...DEFAULT_ELEMENT_BOXES.stickersBox }
            }
        });
        await renderCardFeedWorkspace();
        renderLightboxFrame();
        if (typeof showNotification === 'function') {
            showNotification('已恢复画面元素默认位置与大小', 'info');
        }
    }
    window.resetCardElementPositions = resetCardElementPositions;

    function renderLightboxFrame() {
        const box = document.getElementById('dazhaoImageLightbox');
        const imgEl = document.getElementById('dzLbImg');
        const capEl = document.getElementById('dzLbCaption');
        const prevBtn = document.getElementById('dzLbPrev');
        const nextBtn = document.getElementById('dzLbNext');
        const items = getLightboxItems();
        if (!box || !imgEl || !items.length) return;

        _lightboxIndex = (_lightboxIndex + items.length) % items.length;
        const cur = items[_lightboxIndex];
        imgEl.src = cur.dataUrl;
        const isEditable = _lightboxSource === 'cardfeed' && currentCarouselSkin === 'custom';
        if (capEl) {
            capEl.textContent = isEditable
                ? `${cur.label} (${_lightboxIndex + 1}/${items.length}) · 可直接拖拽印章/贴纸调位置与大小`
                : `${cur.label}  (${_lightboxIndex + 1} / ${items.length})`;
        }
        const showNav = items.length > 1;
        if (prevBtn) prevBtn.style.display = showNav ? 'flex' : 'none';
        if (nextBtn) nextBtn.style.display = showNav ? 'flex' : 'none';
        renderLightboxInteractiveOverlay();
    }

    function openImageLightbox(source, idx) {
        _lightboxSource = source === 'kit' ? 'kit' : 'cardfeed';
        _lightboxIndex = Number(idx) || 0;
        const items = getLightboxItems();
        if (!items.length) return;
        const box = document.getElementById('dazhaoImageLightbox');
        if (!box) return;
        renderLightboxFrame();
        box.style.display = 'flex';
    }
    window.openImageLightbox = openImageLightbox;

    function stepImageLightbox(delta) {
        _lightboxIndex += delta;
        renderLightboxFrame();
    }
    window.stepImageLightbox = stepImageLightbox;

    function closeImageLightbox() {
        const box = document.getElementById('dazhaoImageLightbox');
        if (box) box.style.display = 'none';
    }
    window.closeImageLightbox = closeImageLightbox;

    async function copyLightboxImage() {
        if (_lightboxSource === 'kit') {
            await copyCarouselCard(_lightboxIndex);
        } else {
            await copyCardFeedImage(_lightboxIndex);
        }
    }
    window.copyLightboxImage = copyLightboxImage;

    function downloadLightboxImage() {
        if (_lightboxSource === 'kit') {
            downloadCarouselCard(_lightboxIndex);
        } else {
            downloadCardFeedImage(_lightboxIndex);
        }
    }
    window.downloadLightboxImage = downloadLightboxImage;

    document.addEventListener('keydown', (e) => {
        const box = document.getElementById('dazhaoImageLightbox');
        if (!box || box.style.display === 'none') return;
        if (e.key === 'Escape') {
            e.preventDefault();
            closeImageLightbox();
        } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            stepImageLightbox(-1);
        } else if (e.key === 'ArrowRight') {
            e.preventDefault();
            stepImageLightbox(1);
        }
    });

    function restorePreAdaptMarkdown() {
        const pid = typeof window.getCurrentPlatform === 'function' ? window.getCurrentPlatform() : 'gzh';
        const target = _preAdaptBackup || platformDrafts.gzh;
        if (!target) return;
        platformDrafts[pid] = pid === 'gzh' ? target : null;
        if (typeof window.syncMarkdownToLeftAndRight === 'function') {
            _isSwitchingPlatformDraft = true;
            try {
                window.syncMarkdownToLeftAndRight(target);
            } finally {
                _isSwitchingPlatformDraft = false;
            }
        }
        _preAdaptBackup = '';
        updateTopbarDraftIndicators();
        const restoreBtn = document.getElementById('restoreOriginalBtn');
        if (restoreBtn) restoreBtn.style.display = 'none';
        if (typeof showNotification === 'function') {
            showNotification('已还原原始文稿', 'success');
        }
    }
    window.restorePreAdaptMarkdown = restorePreAdaptMarkdown;

    // 初始化
    document.addEventListener('DOMContentLoaded', () => {
        initSplitResizer();
        initGlobalShortcuts();
    });
})();

