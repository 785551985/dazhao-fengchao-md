/**
 * 通义万相 API 测试脚本
 * 运行: node test/test-tongyi.js
 */

import TongyiImageProvider from '../src/js/medical/ai/providers/TongyiImageProvider.js';

async function testTongyi() {
    console.log('🧪 通义万相 API 测试\n');

    const provider = new TongyiImageProvider();

    // 检查API Key
    if (!provider.apiKey) {
        console.error('❌ 错误: 通义万相 API Key未配置');
        console.log('请设置环境变量: TONGYI_API_KEY=your_key_here');
        return;
    }

    console.log('✅ API Key已配置\n');

    // 测试: 生成医疗场景图片
    console.log('🎨 测试: 生成医疗场景图片');
    console.log('提示词: 中国医生在现代化医院为患者测血压,温馨专业的氛围,自然光,高清摄影\n');

    try {
        console.log('⏳ 提交任务...');

        const result = await provider.generateImage(
            '中国医生在现代化医院为患者测血压,温馨专业的氛围,自然光,高清摄影',
            {
                style: '<auto>',
                size: '1024*1024'
            }
        );

        console.log('\n✅ 生成成功!');
        console.log('图片URL:', result.url);
        console.log('任务ID:', result.taskId);
        console.log('尺寸:', `${result.metadata.width}x${result.metadata.height}`);

        // 显示使用统计
        console.log('\n📊 使用统计:');
        const stats = provider.getUsageStats();
        console.log(`  生成图片数: ${stats.totalImages}`);
        console.log(`  总成本: ¥${stats.totalCost}`);
        console.log(`  单价: ¥${stats.costPerImage} per image`);

        console.log('\n✅ 测试完成!');
        console.log('\n💡 提示: 在浏览器中打开URL查看生成的图片');

    } catch (error) {
        console.error('\n❌ 测试失败:', error.message);
    }
}

// 运行测试
testTongyi().catch(console.error);
