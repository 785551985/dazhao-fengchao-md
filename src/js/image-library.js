/**
 * 图片库管理系统
 * 管理医院自有素材、分类、标签和微信图床集成
 */

class ImageLibrary {
    constructor() {
        this.images = [];
        this.categories = [
            { id: 'hospital', name: '医院环境', icon: '' },
            { id: 'doctors', name: '医生团队', icon: '' },
            { id: 'equipment', name: '医疗设备', icon: '' },
            { id: 'patients', name: '患者案例', icon: '' },
            { id: 'infographics', name: '信息图表', icon: '' },
            { id: 'other', name: '其他', icon: '' }
        ];
        this.metadataLoaded = false;
    }

    getActiveProfileId() {
        return localStorage.getItem('active_hospital_profile_id') || 'default';
    }

    getStorageKey() {
        const activeId = this.getActiveProfileId();
        return `image_library_metadata_${activeId}`;
    }

    /**
     * 初始化图片库
     */
    async initialize() {
        try {
            await this.loadMetadata();
            return true;
        } catch (error) {
            console.error('图片库初始化失败:', error);
            return false;
        }
    }

    /**
     * 从本地存储/文件加载元数据
     */
    async loadMetadata() {
        try {
            const storageKey = this.getStorageKey();
            const TAURI = window.__TAURI__ || window.parent.__TAURI__;
            if (TAURI && TAURI.fs && TAURI.path) {
                try {
                    const dataDir = await TAURI.path.appConfigDir();
                    const metadataPath = await TAURI.path.join(dataDir, `${storageKey}.json`);

                    const exists = await TAURI.fs.exists(metadataPath);
                    if (exists) {
                        const content = await TAURI.fs.readTextFile(metadataPath);
                        this.images = JSON.parse(content);
                        this.metadataLoaded = true;
                        return;
                    }
                } catch (fsError) {
                    console.warn('文件系统加载元数据失败，回退到 localStorage:', fsError);
                }
            }

            // 回退到 localStorage（仅默认主体兼容旧全局键，其他机构严格隔离不串图库）
            const activeId = this.getActiveProfileId();
            let metadata = localStorage.getItem(storageKey);
            if (!metadata && activeId === 'default') {
                metadata = localStorage.getItem('image_library_metadata');
            }
            if (metadata) {
                this.images = JSON.parse(metadata);
                this.metadataLoaded = true;
            } else {
                this.images = [];
                this.metadataLoaded = true;
            }
        } catch (error) {
            console.error('加载图片库元数据失败:', error);
            this.images = [];
        }
    }

    /**
     * 保存元数据
     */
    async saveMetadata() {
        try {
            const storageKey = this.getStorageKey();
            const TAURI = window.__TAURI__ || window.parent.__TAURI__;
            if (TAURI && TAURI.fs && TAURI.path) {
                try {
                    const dataDir = await TAURI.path.appConfigDir();
                    // 确保目录存在
                    if (!(await TAURI.fs.exists(dataDir))) {
                        await TAURI.fs.mkdir(dataDir, { recursive: true });
                    }

                    const metadataPath = await TAURI.path.join(dataDir, `${storageKey}.json`);
                    await TAURI.fs.writeTextFile(metadataPath, JSON.stringify(this.images, null, 2));
                    console.log('💾 图片元数据已保存到文件系统');
                    // 同时同步到 localStorage 作为备份（如果数据量不大）
                    const activeId = this.getActiveProfileId();
                    if (JSON.stringify(this.images).length < 2 * 1024 * 1024) {
                        localStorage.setItem(storageKey, JSON.stringify(this.images));
                        if (activeId === 'default') {
                            localStorage.setItem('image_library_metadata', JSON.stringify(this.images));
                        }
                    }
                    return true;
                } catch (fsError) {
                    console.warn('文件系统保存元数据失败，回退到 localStorage:', fsError);
                }
            }

            const activeId = this.getActiveProfileId();
            localStorage.setItem(storageKey, JSON.stringify(this.images));
            if (activeId === 'default') {
                localStorage.setItem('image_library_metadata', JSON.stringify(this.images));
            }
            return true;
        } catch (error) {
            console.error('保存图片库元数据失败:', error);
            return false;
        }
    }

    /**
     * 添加图片
     */
    async addImage(imageData) {
        const image = {
            id: this.generateId(),
            filename: imageData.filename,
            category: imageData.category || 'other',
            tags: imageData.tags || [],
            localPath: imageData.localPath || '',
            wechatUrl: imageData.wechatUrl || '',
            uploadDate: new Date().toISOString(),
            usageCount: 0,
            lastUsed: null,
            description: imageData.description || '',
            thumbnail: imageData.thumbnail || imageData.wechatUrl || ''
        };

        this.images.push(image);
        await this.saveMetadata();

        console.log('✅ 图片已添加到图片库:', image.filename);
        return image;
    }

    /**
     * 将 AI 生成并已上传云端图床的优质配图自动沉淀到本地图库（仅存云端 URL 与轻量元数据）
     */
    async saveGeneratedImageRecord({ url, description = '', model = 'ai' } = {}) {
        try {
            if (!url || typeof url !== 'string' || !/^https?:\/\//i.test(url)) {
                return false;
            }
            if (!this.metadataLoaded) {
                await this.loadMetadata();
            }
            const cleanUrl = url.trim();
            if (this.images.some((img) => img.wechatUrl === cleanUrl || img.thumbnail === cleanUrl)) {
                return false;
            }
            const cleanDesc = String(description || '').trim();
            const rawTags = cleanDesc
                .split(/[\s,，.。、；;！!？?：:()（）【】]+/)
                .map((t) => t.trim())
                .filter((t) => t.length >= 2 && t.length <= 12);
            const tags = Array.from(new Set(['AI沉淀', ...rawTags])).slice(0, 8);
            const record = {
                id: `ai_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
                filename: `${(cleanDesc || 'AI配图').slice(0, 18)}.jpg`,
                wechatUrl: cleanUrl,
                thumbnail: cleanUrl,
                description: cleanDesc,
                tags,
                category: 'other',
                source: 'ai-generated',
                model,
                usageCount: 1,
                uploadDate: new Date().toISOString(),
                lastUsed: new Date().toISOString()
            };
            this.images.unshift(record);
            if (this.images.length > 300) {
                this.images = this.images.slice(0, 300);
            }
            await this.saveMetadata();
            console.log(`📚 已将 AI 配图自动沉淀至本地图库: ${record.filename}`);
            return true;
        } catch (err) {
            console.warn('⚠️ 自动沉淀 AI 配图失败:', err);
            return false;
        }
    }

    /**
     * 更新图片信息
     */
    async updateImage(imageId, updates) {
        const index = this.images.findIndex((img) => img.id === imageId);
        if (index !== -1) {
            this.images[index] = { ...this.images[index], ...updates };
            await this.saveMetadata();
            return this.images[index];
        }
        return null;
    }

    /**
     * 删除图片
     */
    async deleteImage(imageId) {
        const index = this.images.findIndex((img) => img.id === imageId);
        if (index !== -1) {
            this.images.splice(index, 1);
            await this.saveMetadata();
            return true;
        }
        return false;
    }

    /**
     * 搜索图片
     */
    searchImages(query) {
        if (!query || query.trim() === '') {
            return this.images;
        }

        const lowerQuery = query.toLowerCase();
        return this.images.filter((image) => {
            return (
                image.filename.toLowerCase().includes(lowerQuery) ||
                image.description.toLowerCase().includes(lowerQuery) ||
                image.tags.some((tag) => tag.toLowerCase().includes(lowerQuery))
            );
        });
    }

    /**
     * 按分类获取图片
     */
    getImagesByCategory(categoryId) {
        return this.images.filter((img) => img.category === categoryId);
    }

    /**
     * 按标签获取图片
     */
    getImagesByTags(tags) {
        if (!tags || tags.length === 0) {
            return this.images;
        }

        return this.images.filter((image) => {
            return tags.some((tag) => image.tags.some((imgTag) => imgTag.toLowerCase().includes(tag.toLowerCase())));
        });
    }

    /**
     * 智能匹配图片
     * 根据关键词和上下文匹配最合适的图片
     */
    findMatchingImages(description, count = 3) {
        const keywords = this.extractKeywords(description);
        const now = new Date();

        const scoredImages = this.images.map((image) => {
            let score = 0;

            // 1. 标签匹配（权重最高）
            keywords.forEach((keyword) => {
                const matches = image.tags.filter((tag) => tag.toLowerCase().includes(keyword.toLowerCase()));
                score += matches.length * 15; // 提高基础权重
            });

            // 2. 描述匹配
            keywords.forEach((keyword) => {
                if (image.description && image.description.toLowerCase().includes(keyword.toLowerCase())) {
                    score += 8;
                }
            });

            // 3. 文件名匹配
            keywords.forEach((keyword) => {
                if (image.filename.toLowerCase().includes(keyword.toLowerCase())) {
                    score += 5;
                }
            });

            // 4. 多样性衰减（防止同一张图连续出现）
            if (image.lastUsed) {
                const lastUsedDate = new Date(image.lastUsed);
                const diffMinutes = (now - lastUsedDate) / (1000 * 60);

                if (diffMinutes < 60) {
                    // 1小时内使用过
                    score -= 20; // 显著扣分，鼓励多样性
                } else if (diffMinutes < 1440) {
                    // 24小时内使用过
                    score -= 5;
                }
            }

            // 5. 热度奖励（但不宜过高）
            score += Math.min(image.usageCount, 10) * 0.5;

            return { image, score };
        });

        // 按得分排序并返回前 N 个
        return scoredImages
            .filter((item) => item.score > 0)
            .sort((a, b) => b.score - a.score)
            .slice(0, count)
            .map((item) => item.image);
    }

    /**
     * 提取关键词
     */
    extractKeywords(text) {
        // 简单的关键词提取，移除常用词
        const stopWords = ['的', '是', '在', '和', '与', '或', '等', '了', '着', '过'];
        const words = text.split(/[\s,，、。！？]+/);
        return words.filter((word) => word.length > 1 && !stopWords.includes(word));
    }

    /**
     * 记录图片使用
     */
    async recordUsage(imageId) {
        const image = this.images.find((img) => img.id === imageId);
        if (image) {
            image.usageCount++;
            image.lastUsed = new Date().toISOString();
            await this.saveMetadata();
        }
    }

    /**
     * 获取统计信息
     */
    getStatistics() {
        const stats = {
            total: this.images.length,
            byCategory: {},
            mostUsed: [...this.images].sort((a, b) => b.usageCount - a.usageCount).slice(0, 5),
            recentlyAdded: [...this.images].sort((a, b) => new Date(b.uploadDate) - new Date(a.uploadDate)).slice(0, 5),
            withWechatUrl: this.images.filter((img) => img.wechatUrl).length
        };

        this.categories.forEach((cat) => {
            stats.byCategory[cat.id] = this.getImagesByCategory(cat.id).length;
        });

        return stats;
    }

    /**
     * 生成唯一 ID
     */
    generateId() {
        return 'img_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }

    /**
     * 获取分类信息
     */
    getCategories() {
        return this.categories;
    }

    /**
     * 获取所有标签
     */
    getAllTags() {
        const tags = new Set();
        this.images.forEach((image) => {
            image.tags.forEach((tag) => tags.add(tag));
        });
        return Array.from(tags).sort();
    }
    /**
     * 保存图片文件到本地磁盘
     */
    async saveImageFile(file, category) {
        const TAURI = window.__TAURI__ || window.parent.__TAURI__;
        if (!TAURI || !TAURI.fs || !TAURI.path) return null;

        try {
            const dataDir = await TAURI.path.appConfigDir();
            const libraryDir = await TAURI.path.join(dataDir, 'library', category || 'other');

            // 确保目录存在
            if (!(await TAURI.fs.exists(libraryDir))) {
                await TAURI.fs.mkdir(libraryDir, { recursive: true });
            }

            const ext = file.name.split('.').pop();
            const filename = `${Date.now()}_${Math.random().toString(36).substr(2, 5)}.${ext}`;
            const targetPath = await TAURI.path.join(libraryDir, filename);

            // 读取文件为 ArrayBuffer
            const buffer = await file.arrayBuffer();
            const uint8Array = new Uint8Array(buffer);

            // 写入文件
            await TAURI.fs.writeFile(targetPath, uint8Array);

            console.log('🖼️ 图片已保存到本地:', targetPath);
            return targetPath;
        } catch (error) {
            console.error('保存图片文件失败:', error);
            return null;
        }
    }

    /**
     * 获取本地图片 URL (转换路径为 tauri 协议或 base64)
     */
    async getLocalImageUrl(localPath) {
        const TAURI = window.__TAURI__ || window.parent.__TAURI__;
        if (!TAURI || !TAURI.fs || !localPath) return null;

        try {
            // Tauri v2 的 asset 协议可能未显式启用，改为使用已认证的 fs 读取二进制
            // 这对预览 1-5MB 的素材性能足够，且无需额外配置 Rust 插件
            const uint8Array = await TAURI.fs.readFile(localPath);
            const blob = new Blob([uint8Array]);
            return URL.createObjectURL(blob);
        } catch (error) {
            console.error('加载本地图片失败:', error);
            return null;
        }
    }

    /**
     * 使用 AI 分析图片并获取建议的标签和描述
     * 使用 DashScope 的视觉模型 (qwen-vl-plus)
     */
    async analyzeImageWithAI(imageId) {
        const image = this.images.find((img) => img.id === imageId);
        if (!image) throw new Error('未找到指定的图片素材');

        const aiSettings = JSON.parse(localStorage.getItem('ai_image_settings') || '{}');
        const writerSettings = JSON.parse(localStorage.getItem('ai_writer_settings') || '{}');
        const teamKey = (aiSettings.customImageKey || (writerSettings.provider === 'custom' ? writerSettings.apiKey : '') || '').trim();
        const teamBaseUrl = (aiSettings.customImageBaseUrl || writerSettings.baseUrl || 'https://mlc.ylglxt.cn/api/llm/v1')
            .trim()
            .replace(/\/+$/, '');
        const useTeamGateway = Boolean(teamKey);
        const apiKey = useTeamGateway ? teamKey : aiSettings.dashscopeKey;
        if (!apiKey) {
            throw new Error('未配置可用的 AI 密钥，请前往“设置 -> AI 架构配置”填写团队密钥或 DashScope 密钥');
        }

        try {
            console.log('🤖 正在调用 AI 分析图片:', image.filename, image);

            // 获取 Base64 格式的图片数据
            const TAURI = window.__TAURI__ || window.parent.__TAURI__;
            let base64Data = '';

            // 1. 优先尝试本地路径
            if (image.localPath) {
                try {
                    const uint8Array = await TAURI.fs.readFile(image.localPath);
                    if (uint8Array && uint8Array.length > 0) {
                        console.log(`📑 读取本地图片成功: ${image.localPath} (${uint8Array.length} 字节)`);
                        base64Data = window.arrayBufferToBase64 ? window.arrayBufferToBase64(uint8Array.buffer) : null;
                    }
                } catch (readError) {
                    console.warn('读取本地图片文件出错:', readError);
                }
            }

            // 2. 如果没有本地数据，尝试从缩略图(Data URL)获取
            if (!base64Data && image.thumbnail && image.thumbnail.startsWith('data:image')) {
                base64Data = image.thumbnail.split(',')[1];
                console.log('🖼️ 使用缩略图 Base64 数据');
            }

            // 3. 最后尝试从所有可能的 URL 下载
            if (!base64Data) {
                const possibleUrls = [image.wechatUrl, image.thumbnail, image.localPath].filter(
                    (u) => u && u.startsWith('http')
                );
                if (possibleUrls.length > 0) {
                    const remoteUrl = possibleUrls[0];
                    console.log('🌐 尝试通过远程 URL 下载:', remoteUrl);
                    try {
                        const dataUrl = await window.downloadImage(remoteUrl);
                        if (dataUrl && dataUrl.startsWith('data:image')) {
                            base64Data = dataUrl.split(',')[1];
                            console.log('✅ 远程下载并编码成功');
                        } else {
                            console.warn('downloadImage 返回了非 Data URL:', dataUrl ? dataUrl.substring(0, 50) : 'null');
                        }
                    } catch (downloadError) {
                        console.error('下载过程出错:', downloadError);
                    }
                }
            }

            if (!base64Data) {
                let errorMsg = '无法获取预览数据';
                if (!image.localPath && !image.wechatUrl) errorMsg += ' (记录中无文件路径或云端链接)';
                else if (image.localPath) errorMsg += ` (本地文件不可读: ${image.localPath})`;
                throw new Error(errorMsg + '。请尝试右键重新上传此图片。');
            }

            const promptText =
                '请分析这张图片，识别其中的主要对象和场景，如果是医疗相关请标注。请以 JSON 格式输出结果：{"tags": ["标签1", "标签2", ...], "description": "一段话描述", "category": "建议分类(hospital/doctors/equipment/patients/infographics)"}';

            let url = 'https://dashscope.aliyuncs.com/api/v1/services/aigc/multimodal-generation/generation';
            let body = {
                model: 'qwen-vl-plus',
                input: {
                    messages: [
                        {
                            role: 'user',
                            content: [{ image: `data:image/jpeg;base64,${base64Data}` }, { text: promptText }]
                        }
                    ]
                }
            };

            if (useTeamGateway) {
                url = /\/v\d+(?:alpha|beta)?$/i.test(teamBaseUrl) ? `${teamBaseUrl}/chat/completions` : `${teamBaseUrl}/v1/chat/completions`;
                body = {
                    model: 'gemini-3-flash',
                    messages: [
                        {
                            role: 'user',
                            content: [
                                { type: 'text', text: promptText },
                                { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${base64Data}` } }
                            ]
                        }
                    ],
                    max_tokens: 400
                };
            }

            const responseText = await TAURI.core.invoke('proxy_dashscope_request', {
                url,
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${apiKey}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(body)
            });

            let data;
            try {
                data = JSON.parse(responseText);
            } catch (e) {
                console.error('API 响应解析失败:', responseText);
                throw new Error('AI 服务响应格式异常');
            }

            if (data.code) {
                throw new Error(`AI 服务报错: [${data.code}] ${data.message}`);
            }
            if (data.error) {
                throw new Error(`AI 服务报错: ${data.error.message || JSON.stringify(data.error)}`);
            }

            const aiContent = useTeamGateway ? data.choices?.[0]?.message?.content : data.output?.choices?.[0]?.message?.content;
            let textResult = '';

            if (Array.isArray(aiContent)) {
                textResult = aiContent.find((c) => c.text)?.text || '';
            } else if (typeof aiContent === 'string') {
                textResult = aiContent;
            }

            if (textResult) {
                // 尝试解析 JSON
                const jsonMatch = textResult.match(/\{.*\}/s);
                if (jsonMatch) {
                    const result = JSON.parse(jsonMatch[0]);
                    console.log('✅ AI 识别成功:', result);

                    // 合并标签并去重
                    const newTags = Array.from(new Set([...image.tags, ...(result.tags || [])]));

                    // 优化分类匹配：如果 AI 返回了 hospital/patients 这种格式，取第一个有效的
                    let targetCategory = image.category;
                    if (result.category) {
                        const suggested = result.category.split(/[/-]/)[0].toLowerCase();
                        if (this.categories.some((c) => c.id === suggested)) {
                            targetCategory = suggested;
                        }
                    }

                    await this.updateImage(imageId, {
                        tags: newTags,
                        description: result.description || image.description,
                        category: targetCategory
                    });

                    return result;
                }
            }

            throw new Error('AI 未能识别出有效内容，请重试或手动编辑');
        } catch (error) {
            console.error('AI 图片识别失败:', error);
            throw error; // 抛出错误让 UI 处理
        }
    }
    async openLibraryFolder() {
        const TAURI = window.__TAURI__ || window.parent.__TAURI__;
        if (!TAURI || !TAURI.shell || !TAURI.path) return;

        try {
            const dataDir = await TAURI.path.appConfigDir();
            const libraryDir = await TAURI.path.join(dataDir, 'library');

            // Ensure dir exists before opening
            if (!(await TAURI.fs.exists(libraryDir))) {
                await TAURI.fs.mkdir(libraryDir, { recursive: true });
            }

            // Use custom Rust command to bypass shell scope restrictions
            await TAURI.core.invoke('open_folder', { path: libraryDir });
        } catch (error) {
            console.error('打开图片库文件夹失败:', error);
            alert('无法打开文件夹: ' + error.message);
        }
    }
}

// 创建全局实例
window.imageLibrary = new ImageLibrary();

// 自动初始化
(async () => {
    await window.imageLibrary.initialize();
})();
