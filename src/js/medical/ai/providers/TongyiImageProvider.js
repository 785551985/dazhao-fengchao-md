/**
 * 通义万相图片生成提供者
 * 封装阿里云通义万相API调用
 */

import { TONGYI_CONFIG } from '../config/TongyiConfig.js';

class TongyiImageProvider {
    constructor(config = TONGYI_CONFIG) {
        this.config = config;
        this.apiKey = config.apiKey;
        this.totalImages = 0;
        this.totalCost = 0;
    }

    /**
     * 生成图片
     * @param {string} prompt - 图片描述提示词
     * @param {Object} options - 可选参数
     * @returns {Promise<Object>} - 包含url和metadata的对象
     */
    async generateImage(prompt, options = {}) {
        if (!this.apiKey) {
            throw new Error('通义万相 API Key未配置。请在设置中配置API Key。');
        }

        // 1. 提交生成任务
        const taskId = await this.submitTask(prompt, options);

        // 2. 轮询获取结果
        const result = await this.pollTaskResult(taskId);

        // 3. 统计成本
        this.totalImages++;
        this.totalCost += this.config.costPerImage;

        return result;
    }

    /**
     * 提交图片生成任务
     */
    async submitTask(prompt, options) {
        const requestBody = {
            model: this.config.model,
            input: {
                prompt: prompt,
                negative_prompt: options.negativePrompt || '模糊,低质量,变形,水印,文字'
            },
            parameters: {
                style: options.style || this.config.defaultStyle,
                size: options.size || this.config.defaultSize,
                n: options.count || 1,
                seed: options.seed
            }
        };

        try {
            const response = await fetch(this.config.endpoint, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${this.apiKey}`,
                    'Content-Type': 'application/json',
                    'X-DashScope-Async': 'enable'
                },
                body: JSON.stringify(requestBody)
            });

            const data = await response.json();

            if (data.code || !data.output) {
                throw new Error(`通义万相错误: ${data.message || '未知错误'}`);
            }

            return data.output.task_id;

        } catch (error) {
            console.error('通义万相任务提交失败:', error);
            throw error;
        }
    }

    /**
     * 轮询任务结果
     */
    async pollTaskResult(taskId, maxAttempts = this.config.maxPollAttempts) {
        for (let i = 0; i < maxAttempts; i++) {
            await this.sleep(this.config.pollInterval);

            try {
                const status = await this.checkTaskStatus(taskId);

                if (status.output.task_status === 'SUCCEEDED') {
                    return {
                        url: status.output.results[0].url,
                        taskId: taskId,
                        metadata: {
                            width: status.output.results[0].width,
                            height: status.output.results[0].height
                        }
                    };
                }

                if (status.output.task_status === 'FAILED') {
                    throw new Error(`图片生成失败: ${status.output.message || '未知原因'}`);
                }

                // PENDING 或 RUNNING，继续等待

            } catch (error) {
                console.error(`轮询任务状态失败 (尝试 ${i + 1}/${maxAttempts}):`, error);
                if (i === maxAttempts - 1) throw error;
            }
        }

        throw new Error('图片生成超时，请稍后重试');
    }

    /**
     * 检查任务状态
     */
    async checkTaskStatus(taskId) {
        const response = await fetch(`${this.config.statusEndpoint}${taskId}`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${this.apiKey}`
            }
        });

        if (!response.ok) {
            throw new Error(`状态查询失败: ${response.statusText}`);
        }

        return await response.json();
    }

    /**
     * 批量生成图片
     * @param {Array<string>} prompts - 提示词数组
     * @param {Object} options - 可选参数
     * @returns {Promise<Array>} - 图片结果数组
     */
    async generateImages(prompts, options = {}) {
        const results = [];

        // 并发控制：每次最多3个
        const concurrency = 3;
        for (let i = 0; i < prompts.length; i += concurrency) {
            const batch = prompts.slice(i, i + concurrency);
            const batchResults = await Promise.all(
                batch.map(prompt => this.generateImage(prompt, options))
            );
            results.push(...batchResults);
        }

        return results;
    }

    /**
     * 获取使用统计
     */
    getUsageStats() {
        return {
            totalImages: this.totalImages,
            totalCost: this.totalCost.toFixed(2),
            costPerImage: this.config.costPerImage
        };
    }

    /**
     * 重置统计
     */
    resetStats() {
        this.totalImages = 0;
        this.totalCost = 0;
    }

    /**
     * 延迟函数
     */
    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

export default TongyiImageProvider;
