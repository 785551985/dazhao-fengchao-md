/**
 * DeepSeek API 提供者
 * 封装DeepSeek聊天API调用
 */

import { DEEPSEEK_CONFIG } from '../config/DeepSeekConfig.js';

class DeepSeekProvider {
    constructor(config = DEEPSEEK_CONFIG) {
        this.config = config;
        this.apiKey = config.apiKey;
        this.endpoint = config.endpoint;
        this.totalTokens = 0;
        this.totalCost = 0;
    }

    /**
     * 聊天对话
     * @param {Array} messages - 消息数组 [{role: 'system'|'user'|'assistant', content: string}]
     * @param {Object} options - 可选参数
     * @returns {Promise<string>} - AI响应内容
     */
    async chat(messages, options = {}) {
        if (!this.apiKey) {
            throw new Error('DeepSeek API Key未配置。请在设置中配置API Key。');
        }

        const requestBody = {
            model: options.model || this.config.model,
            messages: messages,
            max_tokens: options.maxTokens || this.config.maxTokens,
            temperature: options.temperature || this.config.temperature,
            top_p: options.topP || this.config.topP,
            stream: options.stream || false
        };

        try {
            const response = await fetch(this.endpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.apiKey}`
                },
                body: JSON.stringify(requestBody)
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(`DeepSeek API错误 (${response.status}): ${errorData.error?.message || response.statusText}`);
            }

            const data = await response.json();

            // 统计token使用
            if (data.usage) {
                this.totalTokens += data.usage.total_tokens;
                this.totalCost += data.usage.total_tokens * this.config.costPerToken;
            }

            return data.choices[0].message.content;

        } catch (error) {
            console.error('DeepSeek API调用失败:', error);
            throw error;
        }
    }

    /**
     * 流式聊天对话（实时输出）
     * @param {Array} messages - 消息数组
     * @param {Function} onChunk - 接收每个chunk的回调函数
     * @param {Object} options - 可选参数
     */
    async chatStream(messages, onChunk, options = {}) {
        if (!this.apiKey) {
            throw new Error('DeepSeek API Key未配置');
        }

        const requestBody = {
            model: options.model || this.config.model,
            messages: messages,
            max_tokens: options.maxTokens || this.config.maxTokens,
            temperature: options.temperature || this.config.temperature,
            top_p: options.topP || this.config.topP,
            stream: true
        };

        try {
            const response = await fetch(this.endpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.apiKey}`
                },
                body: JSON.stringify(requestBody)
            });

            if (!response.ok) {
                throw new Error(`DeepSeek API错误: ${response.statusText}`);
            }

            const reader = response.body.getReader();
            const decoder = new TextDecoder();

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;

                const chunk = decoder.decode(value);
                const lines = chunk.split('\n').filter(line => line.trim());

                for (const line of lines) {
                    if (line.startsWith('data: ')) {
                        const data = line.slice(6);
                        if (data === '[DONE]') return;

                        try {
                            const parsed = JSON.parse(data);
                            const content = parsed.choices[0]?.delta?.content;
                            if (content) {
                                onChunk(content);
                            }
                        } catch (e) {
                            // 忽略JSON解析错误
                        }
                    }
                }
            }

        } catch (error) {
            console.error('DeepSeek流式API调用失败:', error);
            throw error;
        }
    }

    /**
     * 获取使用统计
     */
    getUsageStats() {
        return {
            totalTokens: this.totalTokens,
            totalCost: this.totalCost.toFixed(4),
            costPerToken: this.config.costPerToken
        };
    }

    /**
     * 重置统计
     */
    resetStats() {
        this.totalTokens = 0;
        this.totalCost = 0;
    }
}

export default DeepSeekProvider;
