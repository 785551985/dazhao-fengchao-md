/*
 * 智能配图生成器 - 专用版 (Z-Image-Turbo)
 * 仅保留本地图片库和阿里 Z-Image-Turbo 模型
 */

class SmartImageGenerator {
    constructor() {
        this.usedImageUrls = new Set();
        this.searchHistory = [];
        this.lastErrorTime = 0;
        this.lastErrorCode = null;
        this.isQuotaExhausted = false; // 熔断标志位
    }

    // 获取配图配置
    getAiImageSettings() {
        try {
            const rawSaved = localStorage.getItem('ai_image_settings');

            // 实时探测 DOM 情况 (如果弹窗正打开)
            const providerEl = document.getElementById('modal-ai-image-provider');
            const keyEl = document.getElementById('modal-ai-image-key');

            let settings = rawSaved ? JSON.parse(rawSaved) : { provider: 'unsplash' };

            // 只有当 DOM 元素显示非空内容时，才使用 DOM 覆盖存储
            if (providerEl) settings.provider = providerEl.value;
            if (keyEl && keyEl.value.trim()) {
                const currentKey = keyEl.value.trim();
                // 仅根据当前 Select 选择的提供商来同步 Key
                if (settings.provider === 'dashscope') settings.dashscopeKey = currentKey;
                else settings.unsplashKey = currentKey;
            }

            if (!settings.provider) settings.provider = 'unsplash';

            // 🔥 注入：获取医院模板占用的图片，设为排除名单
            settings.excludedUrls = [];
            const hospitalSaved = localStorage.getItem('hospital_template');
            if (hospitalSaved) {
                const ht = JSON.parse(hospitalSaved);
                if (ht.hospitalLogo) settings.excludedUrls.push(ht.hospitalLogo);
                if (ht.headerBanner) settings.excludedUrls.push(ht.headerBanner);
            }

            return settings;
        } catch (e) {
            console.error('Failed to parse ai_image_settings', e);
            return { provider: 'unsplash' };
        }
    }

    // 全篇视觉导演：一次调用统筹机构属性 + 文章题材 + 全部插图位，输出统一画风且彼此不撞车的英文生图提示词数组
    async planArticleVisuals({ title = '', mode = 'medical', orgInfo = '', slots = [], aspectRatio = '16:9', visualStyle = 'auto' } = {}) {
        const fastModeEnabled = document.getElementById('fast-mode-enabled')?.checked;
        if (fastModeEnabled || !Array.isArray(slots) || slots.length === 0) {
            return null;
        }

        try {
            let saved = {};
            try {
                saved = JSON.parse(localStorage.getItem('ai_writer_settings') || '{}');
            } catch (e) {
                return null;
            }

            const provider = saved.provider || 'deepseek';
            const apiKey = (saved.apiKey || '').trim();
            if (!apiKey) {
                return null;
            }

            let chatEndpoint = '';
            let modelToUse = saved.model || '';
            if (provider === 'custom' && saved.baseUrl) {
                const cleanBase = saved.baseUrl
                    .trim()
                    .replace(/\/+$/, '')
                    .replace(/\/chat\/completions$/i, '')
                    .replace(/\/models$/i, '');
                chatEndpoint = /\/v\d+(?:alpha|beta)?$/i.test(cleanBase) ? `${cleanBase}/chat/completions` : `${cleanBase}/v1/chat/completions`;
                modelToUse = modelToUse || 'gemini-3-flash';
            } else if (provider === 'deepseek') {
                chatEndpoint = 'https://api.deepseek.com/v1/chat/completions';
                modelToUse = saved.deepseekModel || modelToUse || 'deepseek-chat';
            } else if (provider === 'tongyi') {
                chatEndpoint = 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions';
                modelToUse = modelToUse || 'qwen-plus';
            } else if (provider === 'zhipu') {
                chatEndpoint = 'https://open.bigmodel.cn/api/paas/v4/chat/completions';
                modelToUse = modelToUse || 'glm-4';
            } else {
                return null;
            }

            const slotsText = slots
                .map(
                    (s, i) =>
                        `[图${i + 1}]\n原始描述: ${s.displayDesc}\n所在段落上下文: ${(s.surroundingContext || '').slice(0, 260)}`
                )
                .join('\n\n');

            const ratioLabel = aspectRatio === '3:4' ? '3:4 竖版小红书图文' : '16:9 宽屏公众号插图';
            const styleDirective =
                visualStyle === 'photography'
                    ? '用户已明确指定全篇统一使用【自然光杂志摄影风】(Natural light editorial lifestyle photography, clean modern aesthetic)，所有图片必须均为摄影风格，严禁出现插画。若段落涉及隐私健康、妇科或医学检查，请优先使用阳光窗台、温茶/笔记本静物、柔和背影或干净明亮的现代空间空镜构图，避免写实医疗检查或身体部位特写触发安全审查。'
                    : visualStyle === 'illustration'
                      ? '用户已明确指定全篇统一使用【现代编辑部温暖插画风】(Modern warm editorial illustration, soft gouache and clean line art)，所有图片必须均为插画风格，严禁出现照片。'
                      : '根据机构真实行业属性与文章内容，从以下两种媒介中**二选一**作为全篇唯一画风：\n   - A. 现代编辑部插画风（Modern warm editorial illustration, soft gouache and clean line art）——适合隐私科普、抽象原理、轻松阅读；\n   - B. 自然光杂志摄影风（Natural light editorial lifestyle photography, clean modern aesthetic）——适合品牌故事、真实服务、实景展示。';
            const directorSystemPrompt = `你是一位顶级新媒体视觉总监，服务于不同行业与机构（医疗各科室、企业科技、教育、消费、生活服务等）。
你需要通读【机构背景】【文章标题】与【所有插图段落】，为整篇文章制定一套**画风高度统一、紧扣各自段落语义、且各张图绝不雷同**的 ${ratioLabel} 英文生图分镜。

规划原则：
1. **机构与题材自适应 + 绝对统一画风**：${styleDirective}
   **严禁同一篇文章内摄影与插画混搭！**你必须输出一条统一的英文画风锚点 style_anchor_en，且 prompts 数组里的每一张图都必须严格遵循同一种媒介与色板。
2. **本土化人物铁律**：凡是画面中出现人物，必须在英文提示词中明确写明 contemporary Chinese / East Asian（中国/东亚面孔、自然得体的现代穿着），绝不能出现欧美面孔违和感。
3. **严禁场景雷同与行业刻板印象**：${slots.length} 张图必须在主体、场景、景别（特写静物 / 中景氛围 / 人物动作 / 空间光影）上明显错开，按阅读节奏起承转合，绝不能多张重复同类人物对坐或办公/诊室画面。
4. **深度贴合段落**：每张图必须准确表达对应段落的核心情绪或核心知识点，而不是泛泛画行业标签。
5. **绝对无文字铁律**：每条英文提示词都必须确保背景干净或柔和虚化，严禁出现任何中英文文字、海报字、公告栏、名牌、流程图、屏幕文字或水印。

严格输出纯 JSON（不要 markdown 代码块、不要任何解释）：
{"visual_style":"简短中文说明选定的统一画风与色板","style_anchor_en":"20-35词的英文画风与色板锚点（必须明确媒介为 illustration 或 photography，以及统一色调与光线）","prompts":["第1张英文画面内容描述(60-90词，需包含主体/动作/环境/景别，人物须注明Chinese/East Asian)","第2张英文画面内容描述",...]}`;

            const userMessage = `【写作模式】：${mode === 'enterprise' ? '企业/品牌/商业内容' : '健康/医疗/机构科普内容'}
【机构背景】：${orgInfo || '未指定（请仅根据文章主题自行判断行业调性）'}
【文章标题】：${title || '未命名文章'}

【全篇共 ${slots.length} 个插图位】：
${slotsText}`;

            const headers = {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${apiKey}`
            };
            const payload = {
                model: modelToUse,
                messages: [
                    { role: 'system', content: directorSystemPrompt },
                    { role: 'user', content: userMessage }
                ],
                temperature: 0.65,
                max_tokens: 1400,
                stream: false
            };

            let rawText = '';
            try {
                const resp = await fetch(chatEndpoint, {
                    method: 'POST',
                    headers,
                    body: JSON.stringify(payload)
                });
                if (!resp.ok) {
                    return null;
                }
                rawText = await resp.text();
            } catch (fetchErr) {
                const TAURI = window.__TAURI__ || (window.parent && window.parent.__TAURI__);
                if (TAURI && TAURI.core && TAURI.core.invoke) {
                    rawText = await TAURI.core.invoke('proxy_dashscope_request', {
                        url: chatEndpoint,
                        method: 'POST',
                        headers,
                        body: JSON.stringify(payload)
                    });
                } else {
                    return null;
                }
            }

            const data = JSON.parse(rawText);
            const content = data?.choices?.[0]?.message?.content || '';
            const jsonMatch = content.match(/\{[\s\S]*\}/);
            if (!jsonMatch) {
                return null;
            }
            const parsed = JSON.parse(jsonMatch[0]);
            if (Array.isArray(parsed.prompts) && parsed.prompts.length >= slots.length) {
                const styleAnchor = String(parsed.style_anchor_en || '').trim();
                console.log('🎬 [全篇视觉导演] 统一画风:', parsed.visual_style || '自动匹配', styleAnchor ? `| 锚点: ${styleAnchor}` : '');
                return parsed.prompts.slice(0, slots.length).map((p) => {
                    const body = String(p || '').trim();
                    return styleAnchor ? `${styleAnchor}. ${body}` : body;
                });
            }
            return null;
        } catch (err) {
            console.warn('⚠️ 全篇视觉导演规划失败，将回退到单图优化:', err.message);
            return null;
        }
    }

    async getRelatedImage(description, imageIndex = 0, searchKeyword = null, mode = 'medical', priorityOrder = null, articleContext = '', plannedPrompt = null, aspectRatio = '16:9') {
        console.log(`🚀 [智能配图] "${description.substring(0, 20)}..." (Mode: ${mode})`);

        const aiSettings = this.getAiImageSettings();

        // 🎯 读取用户自定义优先级（若未传入则从 localStorage 读取）
        if (!priorityOrder) {
            const savedPriority = localStorage.getItem('image_priority_order');
            if (savedPriority) {
                try {
                    priorityOrder = JSON.parse(savedPriority);
                } catch (e) {
                    console.error('❌ 配图优先级解析失败，使用默认顺序', e);
                }
            }
        }
        // 默认优先级：本地 → Unsplash → AI
        if (!priorityOrder || !Array.isArray(priorityOrder)) {
            priorityOrder = ['local', 'unsplash', 'dashscope'];
        }
        console.log(`📌 [配图优先级]`, priorityOrder);

        // 🎯 [P1] 本地图库尝试函数
        const tryLocal = async () => {
            if (!window.imageLibrary || !window.imageLibrary.metadataLoaded) {
                return null;
            }

            const excludedUrls = aiSettings.excludedUrls || [];
            let libraryImages = window.imageLibrary.findMatchingImages(description, 10);
            if ((!libraryImages || libraryImages.length === 0) && searchKeyword) {
                libraryImages = window.imageLibrary.findMatchingImages(searchKeyword, 10);
            }

            if (libraryImages && libraryImages.length > 0) {
                const availableImages = libraryImages.filter(img => {
                    const url = img.wechatUrl || img.thumbnail || img.localPath;
                    return !excludedUrls.includes(url);
                });

                if (availableImages.length > 0) {
                    const selected = availableImages[imageIndex % availableImages.length];
                    await window.imageLibrary.recordUsage(selected.id);
                    this.recordSearchHistory(description, 'image-library', true);
                    console.log('✅ 本地图库匹配成功');
                    return selected.wechatUrl || selected.thumbnail;
                }
            }
            return null;
        };

        // 定义 Unsplash 尝试流程
        const tryUnsplash = async () => {
            const unsplashKey = aiSettings.unsplashKey;
            if (unsplashKey && unsplashKey.trim().length > 5) {
                if (typeof window.getRelatedImage === 'function') {
                    const image = await window.getRelatedImage(
                        searchKeyword || description,
                        this.usedImageUrls,
                        imageIndex,
                        aspectRatio
                    );
                    if (image && !image.startsWith('data:image/svg+xml')) {
                        console.log('✅ Unsplash Image Found, uploading to WeChat...');
                        const wechatUrl = await this.downloadAndUploadToWechat(image);
                        if (wechatUrl) {
                            this.usedImageUrls.add(wechatUrl);
                            this.recordSearchHistory(description, 'unsplash', true);
                            return wechatUrl;
                        }
                        this.usedImageUrls.add(image);
                        return image;
                    }
                }
            }
            return null;
        };

        // 定义 DashScope 尝试流程
        const tryDashScope = async () => {
            // 🔌 熔断检查：如果额度已耗尽，跳过
            if (this.isQuotaExhausted) {
                console.log('🔌 AI 配额已耗尽，跳过 DashScope');
                return null;
            }

            const dashscopeKey = aiSettings.dashscopeKey;
            if (dashscopeKey && dashscopeKey.trim().length > 5) {
                let optimizedDescription = plannedPrompt || description;
                if (!plannedPrompt) {
                    try {
                        const deepseekPrompt = await this.optimizePromptWithDeepSeek(description, mode, articleContext, imageIndex);
                        if (deepseekPrompt) optimizedDescription = deepseekPrompt;
                    } catch (error) {
                        /* Ignore */
                    }
                }

                const image = await this.searchDashScopeImages(optimizedDescription, dashscopeKey, aspectRatio);
                if (image) {
                    this.usedImageUrls.add(image);
                    this.recordSearchHistory(description, 'z-image-turbo', true);
                    console.log('✅ DashScope AI 生图成功');
                    return image;
                }
            }
            return null;
        };

        // 定义 GPT / Gemini 网关生图尝试流程
        const tryCustomImage = async () => {
            if (this.isQuotaExhausted) {
                console.log('🔌 AI 配额已耗尽，跳过自定义生图');
                return null;
            }
            const customImgKey = (aiSettings.customImageKey || '').trim();
            if (customImgKey.length > 5) {
                let optimizedDescription = plannedPrompt || description;
                if (!plannedPrompt) {
                    try {
                        const refined = await this.optimizePromptWithDeepSeek(description, mode, articleContext, imageIndex);
                        if (refined) {
                            optimizedDescription = refined;
                        }
                    } catch (error) {
                        /* Ignore */
                    }
                }
                const baseUrl = aiSettings.customImageBaseUrl || 'https://mlc.ylglxt.cn/api/llm/v1';
                const model = aiSettings.customImageModel || 'gemini-3.1-flash-image';
                const image = await this.generateCustomGatewayImage(optimizedDescription, customImgKey, baseUrl, model, !!plannedPrompt, aspectRatio);
                if (image) {
                    this.usedImageUrls.add(image);
                    this.recordSearchHistory(description, model, true);
                    console.log(`✅ ${model} AI 生图成功`);
                    if (window.imageLibrary && typeof window.imageLibrary.saveGeneratedImageRecord === 'function') {
                        window.imageLibrary.saveGeneratedImageRecord({ url: image, description, model }).catch(() => {});
                    }
                    return image;
                }
            }
            return null;
        };

        // 🎯 严格尊重用户在创作弹窗中选择的「配图来源优先级」
        // 其中 UI 上的 'dashscope'（AI生成）自动路由到用户在设置中选定的 AI 生图引擎（GPT/Gemini 或 Z-Image）
        for (const source of priorityOrder) {
            let result = null;
            if (source === 'local') {
                result = await tryLocal();
            } else if (source === 'unsplash') {
                result = await tryUnsplash();
            } else if (source === 'custom_image') {
                result = await tryCustomImage();
            } else if (source === 'dashscope') {
                if (aiSettings.provider === 'custom_image') {
                    result = await tryCustomImage();
                    if (!result && aiSettings.dashscopeKey) {
                        result = await tryDashScope();
                    }
                } else {
                    result = await tryDashScope();
                    if (!result && aiSettings.customImageKey) {
                        result = await tryCustomImage();
                    }
                }
            }

            if (result) {
                return result;
            }
        }

        // 🎯 [Last Resort] 兜底占位图
        const placeholder = this.generateSmartPlaceholder(description, imageIndex);
        this.recordSearchHistory(description, 'placeholder', false);
        return placeholder;
    }

    // 使用文本模型结合文章上下文优化生图 Prompt（杂志编辑部质感、干净无乱码、场景多样）
    async optimizePromptWithDeepSeek(description, mode = 'medical', articleContext = '', imageIndex = 0) {
        const fastModeEnabled = document.getElementById('fast-mode-enabled')?.checked;
        if (fastModeEnabled) return null; // ⚡ 快速模式下跳过优化

        try {
            // 优先检查是否配置了自定义 API 网关
            let savedWriterSettings = {};
            try {
                savedWriterSettings = JSON.parse(localStorage.getItem('ai_writer_settings') || '{}');
            } catch (e) {
                savedWriterSettings = {};
            }

            const isCustomProvider = savedWriterSettings.provider === 'custom' && savedWriterSettings.baseUrl && savedWriterSettings.apiKey;

            // 🔥 增强 Key 获取逻辑：尝试读取所有可能存储 DeepSeek Key 的位置
            let deepseekKey = isCustomProvider
                ? savedWriterSettings.apiKey.trim()
                : savedWriterSettings.keys?.deepseek ||
                  (savedWriterSettings.provider === 'deepseek' ? savedWriterSettings.apiKey : '') ||
                  localStorage.getItem('ai_api_key_deepseek') ||
                  localStorage.getItem('ai_api_key_deepseek ') ||
                  localStorage.getItem('ai_writer_api_key');

            // 如果还没找到，尝试从 DOM 中获取（如果当前正选中的是 DeepSeek）
            if (!deepseekKey) {
                const aiProviderEl = document.getElementById('ai-provider');
                const apiKeyEl = document.getElementById('ai-api-key');
                if (aiProviderEl && aiProviderEl.value === 'deepseek' && apiKeyEl && apiKeyEl.value.trim()) {
                    deepseekKey = apiKeyEl.value.trim();
                }
            }

            if (!deepseekKey) {
                console.log('ℹ️ 未找到可用的文本模型 API Key，跳过 Prompt 优化');
                return null;
            }

            const shotStyles = [
                '温暖自然光下的中景生活化编辑部摄影，柔和浅景深',
                '精致克制的特写/局部构图（如温暖手势、光影细节或现代洁净静物），背景干净虚化',
                '明亮通透的现代生活/居家或阳光窗边氛围镜头，画面留白舒适',
                '治愈松弛的日常场景或柔和逆光人像/背影，传递安心与希望感'
            ];
            const preferredShot = shotStyles[imageIndex % shotStyles.length];

            const systemPrompt = `你是一位资深微信公众号视觉总监与杂志级摄影指导（如《丁香医生》《三联生活周刊》的高级配图风格）。
请根据【文章段落上下文】和【配图描述】，提炼出一张**真正贴合段落语义与情绪、画面干净高级、绝不杂乱**的英文生图提示词。

核心原则：
1. **读懂段落，精准视觉表达**：不要机械堆砌医院诊室对话；优先用最贴合该段情绪与主题的现代生活、温暖细节、明亮医疗空间或治愈隐喻来表达。
2. **构图与景别多样化**：本张图建议风格方向——「${preferredShot}」。
3. **高级审美与光影**：${mode === 'enterprise' ? '现代简洁的商业/城市/办公或高品质生活场景，色调高级干净，自然窗光。' : '现代明亮、干净整洁、温暖有安全感的健康与医疗科普视觉（如温暖阳光的现代诊室、洁净的居家环境、自然舒适的亚洲人物神态），拒绝昏暗、脏乱、老旧压抑的房间。'}
4. **绝对无文字铁律**：画面背景必须干净或柔和虚化（clean minimalist wall / soft bokeh），**严禁出现任何文字、中文/英文标语、墙面海报、公告栏、医生名牌、化验单表格文字或水印**。
5. **人物状态自然得体**：如有人物，应神态自然、衣着整洁现代、气色健康真实，避免凌乱头发、疲惫油腻或过度夸张的皮肤瑕疵。
6. 只输出一段精炼的英文生图提示词（80-120词），以 16:9 宽屏公众号插图构图来描述，不要任何中文解释或前缀。`;

            const userInput = articleContext
                ? `【所在文章段落上下文】：\n${articleContext}\n\n【本图配图描述】：\n${description}`
                : `【本图配图描述】：\n${description}`;

            const modelToUse = isCustomProvider
                ? savedWriterSettings.model || 'gemini-3-flash'
                : savedWriterSettings.deepseekModel || savedWriterSettings.model || localStorage.getItem('ai_deepseek_model') || 'deepseek-chat';

            let chatEndpoint = 'https://api.deepseek.com/chat/completions';
            if (isCustomProvider) {
                const cleanBase = savedWriterSettings.baseUrl
                    .trim()
                    .replace(/\/+$/, '')
                    .replace(/\/chat\/completions$/i, '')
                    .replace(/\/models$/i, '');
                chatEndpoint = /\/v\d+(?:alpha|beta)?$/i.test(cleanBase) ? `${cleanBase}/chat/completions` : `${cleanBase}/v1/chat/completions`;
            }

            let response = await fetch(chatEndpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${deepseekKey}`
                },
                body: JSON.stringify({
                    model: modelToUse,
                    messages: [
                        { role: 'system', content: systemPrompt },
                        { role: 'user', content: userInput }
                    ],
                    temperature: 0.7,
                    max_tokens: 220,
                    stream: false
                })
            });

            if (!response.ok && !isCustomProvider) {
                const errJson = await response.json().catch(() => null);
                const errMsg = errJson?.error?.message || errJson?.message || response.statusText;
                if (errMsg && (errMsg.includes('supported API model names') || errMsg.includes('supported model') || errMsg.includes('passed deepseek-chat'))) {
                    let altModel = errMsg.includes('deepseek-v4-pro') ? 'deepseek-v4-pro' : (errMsg.includes('deepseek-v4-flash') ? 'deepseek-v4-flash' : 'deepseek-v4-pro');
                    try {
                        const saved = JSON.parse(localStorage.getItem('ai_writer_settings') || '{}');
                        saved.deepseekModel = altModel;
                        saved.model = altModel;
                        localStorage.setItem('ai_writer_settings', JSON.stringify(saved));
                        localStorage.setItem('ai_deepseek_model', altModel);
                    } catch (e) {
                        console.error('保存模型配置失败:', e);
                    }
                    response = await fetch('https://api.deepseek.com/chat/completions', {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            Authorization: `Bearer ${deepseekKey}`
                        },
                        body: JSON.stringify({
                            model: altModel,
                            messages: [
                                { role: 'system', content: systemPrompt },
                                { role: 'user', content: description }
                            ],
                            temperature: 0.7,
                            max_tokens: 150,
                            stream: false
                        })
                    });
                }
            }

            if (!response.ok) throw new Error(`DeepSeek API 错误: ${response.status}`);

            const data = await response.json();
            return data.choices?.[0]?.message?.content?.trim() || null;
        } catch (error) {
            console.error('❌ DeepSeek Prompt 优化失败:', error);
            return null;
        }
    }

    // 调用 GPT / Gemini 网关生成图片（Gemini 优先，失败自动降级切换 GPT 生图模型）
    async generateCustomGatewayImage(
        description,
        apiKey,
        baseUrl = 'https://mlc.ylglxt.cn/api/llm/v1',
        model = 'gemini-3.1-flash-image',
        isDirectorPlanned = false,
        aspectRatio = '16:9'
    ) {
        const cleanBase = baseUrl
            .trim()
            .replace(/\/+$/, '')
            .replace(/\/chat\/completions$/i, '')
            .replace(/\/images\/generations$/i, '')
            .replace(/\/models$/i, '');
        const apiBase = /\/v\d+(?:alpha|beta)?$/i.test(cleanBase) ? cleanBase : `${cleanBase}/v1`;
        const isPortrait = aspectRatio === '3:4';
        const compositionPhrase = isPortrait ? '3:4 vertical portrait composition (suitable for Xiaohongshu mobile feed)' : '16:9 widescreen horizontal composition';
        const gptSize = isPortrait ? '1024x1536' : '1536x1024';
        const noTextGuardrail = `${compositionPhrase}. Strictly NO text, NO Chinese or English letters, NO wall posters, NO notices, NO nameplates, NO charts, NO watermarks anywhere in the image.`;
        const finalPrompt = isDirectorPlanned
            ? `${description}. ${noTextGuardrail}`
            : `Editorial visual, ${description}. Clean modern bright aesthetic, soft natural light, shallow depth of field. ${noTextGuardrail}`;
        const headers = {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey.trim()}`
        };

        const primaryModel = (model || '').trim() || 'gemini-3.1-flash-image';

        const fetchLiveImageModels = async () => {
            const modelsUrl = `${apiBase}/models`;
            let rawText = '';
            try {
                const res = await fetch(modelsUrl, { method: 'GET', headers: { Authorization: headers.Authorization } });
                if (res.ok) {
                    rawText = await res.text();
                }
            } catch (e) {
                const TAURI = window.__TAURI__ || (window.parent && window.parent.__TAURI__);
                if (TAURI && TAURI.core && TAURI.core.invoke) {
                    try {
                        rawText = await TAURI.core.invoke('proxy_dashscope_request', {
                            url: modelsUrl,
                            method: 'GET',
                            headers: { Authorization: headers.Authorization },
                            body: null
                        });
                    } catch (err) {
                        return [];
                    }
                }
            }
            if (!rawText) {
                return [];
            }
            try {
                const parsed = JSON.parse(rawText);
                const imgIds = (parsed?.data || [])
                    .map((m) => m.id)
                    .filter((id) => id && /image/i.test(id));
                const score = (id) => (/^gemini/i.test(id) ? 1 : /^gpt/i.test(id) ? 2 : 3);
                return imgIds.sort((a, b) => {
                    const diff = score(a) - score(b);
                    if (diff !== 0) {
                        return diff;
                    }
                    return b.localeCompare(a, undefined, { numeric: true });
                });
            } catch (e) {
                return [];
            }
        };

        const persistHealedImageModel = (newModel) => {
            try {
                const saved = JSON.parse(localStorage.getItem('ai_image_settings') || '{}');
                if (saved.provider === 'custom_image') {
                    saved.customImageModel = newModel;
                    localStorage.setItem('ai_image_settings', JSON.stringify(saved));
                }
            } catch (e) {
                // 忽略存储异常
            }
        };

        const requestSingleImage = async (targetModel) => {
            const isGemini = /^gemini/i.test(targetModel);
            const url = isGemini ? `${apiBase}/chat/completions` : `${apiBase}/images/generations`;
            const body = isGemini
                ? { model: targetModel, messages: [{ role: 'user', content: finalPrompt }] }
                : { model: targetModel, prompt: finalPrompt, size: gptSize, n: 1 };

            let responseText = '';
            try {
                const resp = await fetch(url, {
                    method: 'POST',
                    headers,
                    body: JSON.stringify(body)
                });
                responseText = await resp.text();
                if (!resp.ok) {
                    throw new Error(`HTTP ${resp.status}: ${responseText.slice(0, 200)}`);
                }
            } catch (fetchErr) {
                const TAURI = window.__TAURI__ || (window.parent && window.parent.__TAURI__);
                if (TAURI && TAURI.core && TAURI.core.invoke && /Failed to fetch|NetworkError|Load failed|CORS/i.test(fetchErr.message || '')) {
                    responseText = await TAURI.core.invoke('proxy_dashscope_request', {
                        url,
                        method: 'POST',
                        headers,
                        body: JSON.stringify(body)
                    });
                } else {
                    throw fetchErr;
                }
            }

            const data = JSON.parse(responseText);
            if (data.error) {
                const msg = data.error.message || JSON.stringify(data.error);
                throw new Error(msg);
            }

            let imageSource = null;
            if (isGemini) {
                const msgObj = data.choices?.[0]?.message || {};
                const images = msgObj.images || [];
                imageSource = images[0]?.image_url?.url || null;
                if (!imageSource && typeof msgObj.content === 'string') {
                    const dataUriMatch = msgObj.content.match(/data:image\/[a-zA-Z0-9.+-]+;base64,[A-Za-z0-9+/=]+/);
                    if (dataUriMatch) {
                        imageSource = dataUriMatch[0];
                    }
                }
            } else {
                const item = data.data?.[0] || {};
                if (item.b64_json) {
                    imageSource = `data:image/png;base64,${item.b64_json}`;
                } else if (item.url) {
                    imageSource = item.url;
                }
            }

            if (!imageSource) {
                throw new Error('生图接口未返回有效图片数据');
            }

            return await this.downloadAndUploadToWechat(imageSource);
        };

        // 1. 先用当前配置的生图模型
        try {
            return await requestSingleImage(primaryModel);
        } catch (firstError) {
            if (/daily_image_quota_exceeded|今日 AI 生图额度已用完/i.test(firstError.message || '')) {
                this.isQuotaExhausted = true;
                let friendlyMsg = '今日 AI 生图额度已用完，请优先使用本地图库或文章已有配图';
                try {
                    const m = (firstError.message || '').match(/\{[\s\S]*\}/);
                    if (m) {
                        const errObj = JSON.parse(m[0]);
                        if (errObj?.error?.message) friendlyMsg = errObj.error.message;
                    }
                } catch (e) { /* ignore */ }
                if (typeof showNotification === 'function') {
                    showNotification(friendlyMsg, 'warning');
                }
                return null;
            }
            if (/HTTP 401|authentication_error|API Key 无效/i.test(firstError.message || '')) {
                console.error('❌ 生图鉴权失败:', firstError);
                if (typeof showNotification === 'function') {
                    showNotification(`AI 生图鉴权失败: ${firstError.message}`, 'error');
                }
                return null;
            }

            // 2. 失败后实时向网关拉取当前最新可用生图模型列表（Gemini 优先 → GPT 备选）
            const liveImageModels = await fetchLiveImageModels();
            const fallbackCandidates = liveImageModels.filter((m) => m !== primaryModel).slice(0, 4);

            let lastError = firstError;
            for (const targetModel of fallbackCandidates) {
                try {
                    console.warn(`⚠️ 生图模型 [${primaryModel}] 不可用，自动切换最新模型 [${targetModel}]`);
                    const result = await requestSingleImage(targetModel);
                    if (/not found|unsupported|deprecated|does not exist|invalid model|HTTP 404|HTTP 400/i.test(firstError.message || '')) {
                        persistHealedImageModel(targetModel);
                    }
                    return result;
                } catch (error) {
                    lastError = error;
                    if (/HTTP 401|authentication_error|API Key 无效/i.test(error.message || '')) {
                        break;
                    }
                }
            }

            console.error('❌ 所有生图模型均失败:', lastError);
            if (typeof showNotification === 'function') {
                showNotification(`AI 生图失败: ${lastError ? lastError.message : '未知错误'}`, 'error');
            }
            return null;
        }
    }

    // 调用 Z-Image-Turbo 生成图片 (同步 Multimodal API)
    async searchDashScopeImages(description, apiKey, aspectRatio = '16:9') {
        try {
            console.log(`🎨 调用 Z-Image-Turbo 生成图片: ${description}`);

            // 官方 Multimodal Generation API (同步)
            const url = 'https://dashscope.aliyuncs.com/api/v1/services/aigc/multimodal-generation/generation';

            // 构建 Prompt
            // 用户示例显示 prompt_extend=false，我们遵循此设定
            // 负面提示词需自然融入 text，因为 multimodal api 暂无 negative_prompt 参数
            // 构建强化版真实感 Prompt
            const finalPrompt = `[Realism Photo]: ${description}. Shot on 35mm lens, f/2.8, natural grain, candid lifestyle, authentic Chinese environment, cinematic lighting but natural. 
            
            (Negative Prompt: glossy, plastic, overly smooth skin, doll-like, clinical, CG rendering, 3D, digital art, highly saturated, stock photo style, perfect symmetry, unnatural eyes, sharp focus everywhere, hyper-realistic, unreal engine, blender, vray)`;

            const body = {
                model: 'z-image-turbo',
                input: {
                    messages: [
                        {
                            role: 'user',
                            content: [
                                {
                                    text: finalPrompt
                                }
                            ]
                        }
                    ]
                },
                parameters: {
                    prompt_extend: false, // 关闭智能改写，提高响应速度
                    size: aspectRatio === '3:4' ? '768*1024' : '1280*720'
                }
            };

            const TAURI = window.__TAURI__ || window.parent.__TAURI__;
            console.log('⏳ 正在请求 Z-Image-Turbo (同步调用)...');

            // 使用 Tauri 代理发送请求
            const responseText = await TAURI.core.invoke('proxy_dashscope_request', {
                url,
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${apiKey}`,
                    'Content-Type': 'application/json'
                    // 同步调用不需要 X-DashScope-Async 头部
                },
                body: JSON.stringify(body)
            });

            const data = JSON.parse(responseText);

            // 错误处理
            if (data.code) {
                console.error(`🚫 DashScope 请求失败: [${data.code}] ${data.message}`);

                let friendlyMessage = `AI 配图失败: ${data.message}`;

                // 针对特定错误码进行翻译和引导
                if (data.code === 'AllocationQuota.FreeTierOnly') {
                    friendlyMessage = 'AI 配图失败：您的阿里通义免费额度已用完，请前往阿里云控制台开启付费或更换密钥，或者暂时切换至 Unsplash 模式。';
                    // 🔌 熔断机制 (Circuit Breaker)
                    // 一旦检测到额度耗尽，本次会话不再尝试请求，避免连续报错和无效等待
                    this.isQuotaExhausted = true;
                    console.warn('🔌 API 额度已耗尽，已触发熔断，后续请求将自动跳过。');
                } else if (data.code === 'InvalidApiKey') {
                    friendlyMessage = 'AI 配图失败：密钥无效，请检查您的 DashScope API Key。';
                }

                // 🛑 频率限制：不仅根据错误码，还加上时间限制（1分钟内不重复弹窗相同错误）
                const now = Date.now();
                if (typeof showNotification === 'function') {
                    if (this.lastErrorCode !== data.code || (now - this.lastErrorTime > 60000)) {
                        showNotification(friendlyMessage, 'error');
                        this.lastErrorCode = data.code;
                        this.lastErrorTime = now;
                    }
                }
                return null;
            }

            // 解析同步响应结构
            // 路径: output.choices[0].message.content[0].image
            const choice = data.output?.choices?.[0];
            if (choice && choice.finish_reason === 'stop') {
                const content = choice.message?.content;
                if (content && content.length > 0) {
                    // 查找 image 类型的内容
                    const imageItem = content.find((item) => item.image);
                    if (imageItem && imageItem.image) {
                        const imageUrl = imageItem.image;
                        console.log('✅ Z-Image-Turbo 生成成功 (同步):', imageUrl);
                        // 直接进入下载上传流程
                        return await this.downloadAndUploadToWechat(imageUrl);
                    }
                }
            }

            console.error('❌ 未在响应中找到图片 URL', data);
            if (typeof showNotification === 'function') {
                showNotification(`AI 配图异常: 未返回图片链接`, 'error');
            }
            return null;
        } catch (error) {
            console.error('❌ Z-Image-Turbo 异常:', error);
            if (typeof showNotification === 'function') {
                showNotification(`AI 配图系统错误: ${error.message}`, 'error');
            }
            return null;
        }
    }

    // 轮询方法已移除，Turbo 接口为同步返回

    // 独立下载与上传逻辑
    async downloadAndUploadToWechat(imageUrl) {
        try {
            console.log('📤 启动自动上传流程...');
            let imageData;

            // 0. 如果已经是 Base64 Data URL，直接解码为字节数组，无需网络下载
            if (typeof imageUrl === 'string' && imageUrl.startsWith('data:image/')) {
                const commaIdx = imageUrl.indexOf(',');
                if (commaIdx > 0) {
                    const b64 = imageUrl.slice(commaIdx + 1);
                    const binStr = atob(b64);
                    const bytes = new Uint8Array(binStr.length);
                    for (let i = 0; i < binStr.length; i++) {
                        bytes[i] = binStr.charCodeAt(i);
                    }
                    imageData = bytes;
                    console.log('✅ Base64 图片解码成功');
                }
            }

            // 1. 尝试原生 fetch (添加防追踪配置)
            // 特殊处理: 阿里云 OSS 链接在 WebView 中极易触发 Tracking Prevention，
            // 如果是在 Tauri 环境下，直接跳过原生 fetch，强制走 Rust 代理
            const isAliyunOSS = imageUrl.includes('aliyuncs.com');
            const isTauri = !!(window.__TAURI__ || window.parent.__TAURI__);

            if (!imageData && (!isAliyunOSS || !isTauri)) {
                try {
                    const controller = new AbortController();
                    const timeoutId = setTimeout(() => controller.abort(), 15000);
                    const nativeResp = await fetch(imageUrl, {
                        signal: controller.signal,
                        credentials: 'omit', // 不发送 Cookies，避开追踪保护
                        referrerPolicy: 'no-referrer', // 隐藏引荐来源
                        mode: 'cors'
                    });
                    clearTimeout(timeoutId);

                    if (nativeResp.ok) {
                        const buffer = await nativeResp.arrayBuffer();
                        imageData = new Uint8Array(buffer);
                        console.log('✅ 原生下载成功');
                    }
                } catch (e) {
                    console.warn('⚠️ 原生下载失败/被拦截，切至代理...');
                }
            } else {
                console.log('🛡️ 检测到阿里云链接 & Tauri环境，主动跳过原生Fetch，使用后端代理');
            }

            // 2. 尝试 Tauri Rust 代理 (最可靠，绕过所有浏览器拦截)
            if (!imageData && isTauri) {
                try {
                    const TAURI = window.__TAURI__ || window.parent.__TAURI__;
                    console.log('🦀 尝试使用 Rust 后端代理下载...');
                    const bytes = await TAURI.core.invoke('download_image_to_bytes', { url: imageUrl });
                    if (bytes && bytes.length > 0) {
                        imageData = new Uint8Array(bytes);
                        console.log('✅ Rust 代理下载成功');
                    }
                } catch (rustErr) {
                    console.warn('⚠️ Rust 代理下载失败:', rustErr);
                }
            }

            // 3. 尝试 Tauri 插件代理 (HTTP 插件)
            if (!imageData && isTauri) {
                try {
                    const TAURI = window.__TAURI__ || window.parent.__TAURI__;
                    const imgResponse = await TAURI.http.fetch(imageUrl, { method: 'GET', responseType: 3 });
                    if (imgResponse.ok && imgResponse.data) {
                        imageData = new Uint8Array(imgResponse.data);
                        console.log('✅ Tauri Plugin 代理下载成功');
                    }
                } catch (pluginErr) {
                    console.warn('⚠️ Tauri Plugin 下载失败:', pluginErr);
                }
            }

            if (!imageData) throw new Error('图片下载失败');

            // 尝试转为 Base64 以备兜底 (避免再次请求原始链接触发追踪错误)
            let base64Fallback = '';
            try {
                const binary = String.fromCharCode.apply(null, imageData);
                base64Fallback = `data:image/png;base64,${btoa(binary)}`;
            } catch (e) {
                /* Ignore */
            }

            try {
                const uploader = new Uploader();
                const blob = new Blob([imageData], { type: 'image/png' });
                const file = new File([blob], `z_image_${Date.now()}.png`, { type: 'image/png' });

                const uploadResult = await uploader.uploadImage(file);
                if (uploadResult && uploadResult.url) {
                    console.log('✅ 已成功桥接至微信图床:', uploadResult.url);
                    return uploadResult.url;
                }
            } catch (uploadError) {
                console.warn('⚠️ 微信图床上传失败，准备兜底策略:', uploadError);
            }

            // 策略调整：只要原始链接存在，优先使用原始链接 (避免 Base64 导致文档过大)
            // 仅在非常极端的情况下（如原始链失效但我们内存里有 buffer）才使用 Base64
            if (imageUrl && imageUrl.startsWith('http')) {
                console.log('↩️ 回退使用原始图片链接');
                return imageUrl;
            }

            // 如果连原始链接都没有，才使用 Base64
            if (base64Fallback) return base64Fallback;

            return imageUrl;
        } catch (error) {
            console.error('❌ 自动上传失败，回退原生链接:', error);
            return imageUrl;
        }
    }

    // 兜底占位图
    generateSmartPlaceholder(description, imageIndex) {
        const colors = [
            { bg: 'eff6ff', text: '2563eb' },
            { bg: 'f0fdf4', text: '16a34a' },
            { bg: 'fcf2f8', text: 'ec4899' }
        ];
        const scheme = colors[imageIndex % colors.length];
        const text = encodeURIComponent(description.substring(0, 10));
        const svg = `<svg width="800" height="400" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#${scheme.bg}"/><text x="50%" y="50%" font-family="sans-serif" font-size="24" fill="#${scheme.text}" text-anchor="middle">${decodeURIComponent(text)}</text></svg>`;
        return `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(svg)))}`;
    }

    recordSearchHistory(description, keyword, success) {
        this.searchHistory.push({ timestamp: new Date(), description, keyword, success });
        if (this.searchHistory.length > 50) this.searchHistory.shift();
    }
}

window.smartImageGenerator = new SmartImageGenerator();
if (typeof module !== 'undefined' && module.exports) module.exports = SmartImageGenerator;
