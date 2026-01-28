/**
 * DashScope Z-Image-Turbo 提供者
 * 基于 Multimodal Generation API
 */

import { MODELSCOPE_CONFIG } from '../config/ZImageConfig.js';
import ImageStorageManager from '../../../utils/ImageStorageManager.js';

class ZImageTurboProvider {
    constructor(config = MODELSCOPE_CONFIG) {
        this.config = config;
        this.apiKey = config.apiKey;
        this.totalImages = 0;
        this.totalCost = 0;
        this.storageManager = new ImageStorageManager();
    }

    /**
     * 生成图片
     */
    async generateImage(prompt, options = {}) {
        if (!this.apiKey) {
            throw new Error('API Key未配置');
        }

        // Z-Image-Turbo 建议使用 1024*1024 格式
        const size = (options.size || this.config.defaultSize).replace('x', '*');

        const requestBody = {
            model: "z-image-turbo",
            input: {
                messages: [
                    {
                        role: "user",
                        content: [
                            {
                                text: prompt
                            }
                        ]
                    }
                ]
            },
            parameters: {
                size: size,
                n: 1,
                prompt_extend: false // 关闭智能扩展以提高速度和遵循度
            }
        };

        try {
            console.log('🎨 Generating with Z-Image-Turbo...');
            const response = await fetch(this.config.endpoint, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${this.apiKey}`,
                    'Content-Type': 'application/json'
                    // 注意：Python脚本没有使用 X-DashScope-Async，它是同步调用的
                },
                body: JSON.stringify(requestBody)
            });

            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(`DashScope API错误 (${response.status}): ${errorText}`);
            }

            const data = await response.json();

            // 解析 Multimodal Generation 响应格式
            // {"output": {"choices": [{"message": {"content": [{"image": "url..."}]}}]}}
            let imageUrl = null;

            if (data.output && data.output.choices && data.output.choices.length > 0) {
                const content = data.output.choices[0].message.content;
                for (const item of content) {
                    if (item.image) {
                        imageUrl = item.image;
                        break;
                    }
                }
            }

            // 兼容旧格式尝试
            if (!imageUrl && data.output && data.output.results) {
                imageUrl = data.output.results[0].url;
            }

            if (!imageUrl) {
                throw new Error('未在响应中找到图片URL: ' + JSON.stringify(data));
            }

            // 自动保存到本地
            let localPath = null;
            try {
                const fileName = this.storageManager.generateFileName(prompt);
                localPath = await this.storageManager.saveRemoteImage(imageUrl, fileName);
            } catch (err) {
                console.warn('⚠️ 图片本地保存失败(但这不影响生成):', err.message);
            }

            // 统计成本
            this.totalImages++;
            this.totalCost += this.config.costPerImage;

            return {
                url: imageUrl,
                localPath: localPath,
                taskId: data.request_id,
                metadata: {
                    model: "z-image-turbo",
                    width: 1024,
                    height: 1024
                }
            };

        } catch (error) {
            console.error('Z-Image-Turbo 生成失败:', error);
            throw error;
        }
    }

    /**
     * 批量生成 (串行调用，因为是同步API)
     */
    async generateImages(prompts, options = {}) {
        const results = [];
        for (const prompt of prompts) {
            try {
                const result = await this.generateImage(prompt, options);
                results.push(result);
            } catch (e) {
                console.error(`Prompt "${prompt}" failed:`, e);
                results.push({ error: e.message });
            }
        }
        return results;
    }

    getUsageStats() {
        return {
            totalImages: this.totalImages,
            totalCost: this.totalCost.toFixed(2),
            costPerImage: this.config.costPerImage
        };
    }

    resetStats() {
        this.totalImages = 0;
        this.totalCost = 0;
    }
}

export default ZImageTurboProvider;
