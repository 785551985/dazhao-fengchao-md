/* global process */
/**
 * DeepSeek API 配置
 * 文档: https://platform.deepseek.com/docs
 */

export const DEEPSEEK_CONFIG = {
    // API密钥 - 从环境变量或LocalStorage获取
    apiKey: typeof process !== 'undefined' ? process.env.DEEPSEEK_API_KEY :
        (localStorage.getItem('deepseek_api_key') || ''),

    // API端点
    endpoint: 'https://api.deepseek.com/v1/chat/completions',

    // 模型选择
    model: 'deepseek-chat', // 或 'deepseek-coder' 用于代码生成

    // 默认参数
    maxTokens: 4000,
    temperature: 0.7,  // 0-2, 越高越随机
    topP: 0.9,        // 0-1, 核采样

    // 重试配置
    maxRetries: 3,
    retryDelay: 1000, // ms

    // 成本追踪
    costPerToken: 0.001 / 1000 // ¥0.001 per 1k tokens
};

export default DEEPSEEK_CONFIG;
