/* global process */
/**
 * DashScope (阿里云魔塔) 图片生成 API 配置
 * 使用Z-Image-Turbo模型
 * 文档: https://help.aliyun.com/zh/dashscope/
 */

export const MODELSCOPE_CONFIG = {
    // DashScope API密钥
    apiKey: 'sk-e5af384f1e7a40029ac912ecc3f9bc56',

    // DashScope Z-Image-Turbo 端点 (Multimodal Generation)
    endpoint: 'https://dashscope.aliyuncs.com/api/v1/services/aigc/multimodal-generation/generation',
    statusEndpoint: '', // Z-Image-Turbo 是同步/异步需确认，脚本使用同步 requests.post

    // 模型配置 - Z-Image-Turbo
    model: 'z-image-turbo',

    // 默认参数
    defaultSize: '1024*1024',
    defaultStyle: '<auto>',

    // 轮询配置
    pollInterval: 2000,
    maxPollAttempts: 30,

    // 成本 (Z-Image-Turbo预估)
    costPerImage: 0.02
};

export default MODELSCOPE_CONFIG;
