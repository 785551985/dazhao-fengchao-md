/* global process */
/**
 * 通义万相 API 配置
 * 文档: https://help.aliyun.com/zh/dashscope/
 */

export const TONGYI_CONFIG = {
    // API密钥
    apiKey: typeof process !== 'undefined' ? process.env.TONGYI_API_KEY :
        (localStorage.getItem('tongyi_api_key') || ''),

    // API端点
    endpoint: 'https://dashscope.aliyuncs.com/api/v1/services/aigc/text2image/image-synthesis',
    statusEndpoint: 'https://dashscope.aliyuncs.com/api/v1/tasks/',

    // 模型配置
    model: 'wanx-v1',

    // 默认参数
    defaultSize: '1024*1024',
    defaultStyle: '<auto>', // 可选: <auto>, <3d cartoon>, <anime>, <oil painting>, <watercolor>, <sketch>, <chinese painting>, <flat illustration>

    // 轮询配置
    pollInterval: 2000,    // 2秒检查一次
    maxPollAttempts: 30,   // 最多等待60秒

    // 成本追踪
    costPerImage: 0.12 // ¥0.12 per image
};

export default TONGYI_CONFIG;
