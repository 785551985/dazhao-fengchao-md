/**
 * DeepSeek API 测试脚本
 * 运行: node test/test-deepseek.js
 */

import DeepSeekProvider from '../src/js/medical/ai/providers/DeepSeekProvider.js';

async function testDeepSeek() {
    console.log('🧪 DeepSeek API 测试\n');

    const provider = new DeepSeekProvider();

    // 检查API Key
    if (!provider.apiKey) {
        console.error('❌ 错误: DeepSeek API Key未配置');
        console.log('请设置环境变量: DEEPSEEK_API_KEY=your_key_here');
        return;
    }

    console.log('✅ API Key已配置\n');

    // 测试1: 简单医疗问答
    console.log('📝 测试1: 简单医疗问答');
    console.log('问题: 用100字介绍什么是高血压\n');

    try {
        const response1 = await provider.chat([
            {
                role: 'system',
                content: '你是一位专业的医疗科普作家，擅长用通俗语言解释医学知识。'
            },
            {
                role: 'user',
                content: '请用100字左右简单介绍什么是高血压，语言要通俗易懂。'
            }
        ]);

        console.log('✅ 回答:\n', response1);
        console.log('\n');

    } catch (error) {
        console.error('❌ 测试1失败:', error.message);
    }

    // 测试2: 流式输出
    console.log('📝 测试2: 流式生成医疗文章');
    console.log('正在生成...\n');

    try {
        let fullContent = '';
        await provider.chatStream([
            {
                role: 'system',
                content: '你是医疗科普专家'
            },
            {
                role: 'user',
                content: '写一篇150字的糖尿病预防科普，包含3个预防要点。'
            }
        ], (chunk) => {
            process.stdout.write(chunk);
            fullContent += chunk;
        });

        console.log('\n\n✅ 流式输出完成');

    } catch (error) {
        console.error('❌ 测试2失败:', error.message);
    }

    // 显示使用统计
    console.log('\n📊 使用统计:');
    const stats = provider.getUsageStats();
    console.log(`  总Token数: ${stats.totalTokens}`);
    console.log(`  总成本: ¥${stats.totalCost}`);
    console.log(`  单价: ¥${stats.costPerToken} per token`);

    console.log('\n✅ 所有测试完成!');
}

// 运行测试
testDeepSeek().catch(console.error);
