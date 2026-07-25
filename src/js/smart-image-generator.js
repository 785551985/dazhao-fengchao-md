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

    async getRelatedImage(description, imageIndex = 0, searchKeyword = null, mode = 'medical', priorityOrder = null) {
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
                        imageIndex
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
                let optimizedDescription = description;
                try {
                    const deepseekPrompt = await this.optimizePromptWithDeepSeek(description, mode);
                    if (deepseekPrompt) optimizedDescription = deepseekPrompt;
                } catch (error) {
                    /* Ignore */
                }

                const image = await this.searchDashScopeImages(optimizedDescription, dashscopeKey);
                if (image) {
                    this.usedImageUrls.add(image);
                    this.recordSearchHistory(description, 'z-image-turbo', true);
                    console.log('✅ DashScope AI 生图成功');
                    return image;
                }
            }
            return null;
        };

        // 🎯 根据用户自定义优先级依次尝试
        for (const provider of priorityOrder) {
            let result = null;
            if (provider === 'local') {
                result = await tryLocal();
            } else if (provider === 'unsplash') {
                result = await tryUnsplash();
            } else if (provider === 'dashscope') {
                result = await tryDashScope();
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

    // 使用 DeepSeek 优化文生图 Prompt
    async optimizePromptWithDeepSeek(description, mode = 'medical') {
        const fastModeEnabled = document.getElementById('fast-mode-enabled')?.checked;
        if (fastModeEnabled) return null; // ⚡ 快速模式下跳过优化

        try {
            // 🔥 增强 Key 获取逻辑：尝试读取所有可能存储 DeepSeek Key 的位置
            // 有时候 Key 存储时带了空格（因为 ai-writer.js 中的 saveApiKey 逻辑有个 bug 带了空格）
            let deepseekKey =
                localStorage.getItem('ai_api_key_deepseek') ||
                localStorage.getItem('ai_api_key_deepseek ') || // 尝试带空格的版本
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
                console.log('ℹ️ 未找到 DeepSeek API Key，跳过 Prompt 优化');
                return null;
            }

            const systemPrompt = `你是一个顶级的纪实摄影 Prompt 工程师，擅长通过文本指令消除 AI 生成图的"塑料感"和"虚假感"。
你的任务将用户描述转化为"生活抓拍/新闻纪实摄影"风格。

要求：
1. **画面风格**：追求"非完美"的真实感。使用诸如"生活化抓拍"、"手持相机拍摄"、"微微的动态模糊"、"自然的室内采光"、"胶片颗粒感"等词汇。
2. **拒绝完美主义**：严禁出现"高度详细"、"8k"、"大师作"、"摄影棚布光"等诱发 AI 塑料感的过度修饰词。追求"原始、未修饰"的质感。
3. **真实肉感**：强调人物真实的皮肤纹理（如细微毛孔、自然的肤色不均、非完美磨皮）、自然的乱发、符合国情的褶皱衣物。
4. **环境背景**：${mode === 'enterprise' ? '环境应符合现代商业、办公室、城市生活或行业实景，追求真实的公司/社会氛围。' : '环境必须是实景感极强的国内医院。要有生活气息，背景可以有轻微的杂乱感（如贴在墙上的告示、角落的医用推车），避开过于空旷或过于科幻的实验室感。'}
5. **色彩影调**：采用自然中性的色彩，避免高饱和度或过度的滤镜美感。
6. 输出为一段短小精悍、富有视觉张力的英文描述（约 100 词内），不要任何前缀。`;

            let modelToUse = (function() {
                try {
                    const saved = JSON.parse(localStorage.getItem('ai_writer_settings') || '{}');
                    return saved.deepseekModel || saved.model || localStorage.getItem('ai_deepseek_model');
                } catch(e) { return null; }
            })() || 'deepseek-chat';

            let response = await fetch('https://api.deepseek.com/chat/completions', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${deepseekKey}`
                },
                body: JSON.stringify({
                    model: modelToUse,
                    messages: [
                        { role: 'system', content: systemPrompt },
                        { role: 'user', content: description }
                    ],
                    temperature: 0.7,
                    max_tokens: 150, // ⚡ 缩减 Token 上限，我们只需要简短的描述
                    stream: false
                })
            });

            if (!response.ok) {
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

    // 调用 Z-Image-Turbo 生成图片 (同步 Multimodal API)
    async searchDashScopeImages(description, apiKey) {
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
                    size: '1024*1024'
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

            // 1. 尝试原生 fetch (添加防追踪配置)
            // 特殊处理: 阿里云 OSS 链接在 WebView 中极易触发 Tracking Prevention，
            // 如果是在 Tauri 环境下，直接跳过原生 fetch，强制走 Rust 代理
            const isAliyunOSS = imageUrl.includes('aliyuncs.com');
            const isTauri = !!(window.__TAURI__ || window.parent.__TAURI__);

            if (!isAliyunOSS || !isTauri) {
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
