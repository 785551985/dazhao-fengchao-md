/**
 * Z-Image-Turbo API 测试脚本
 * 运行: npm run test:zimage
 */

import ModelScopeImageProvider from '../src/js/medical/ai/providers/ZImageProvider.js';

async function testZImageTurbo() {
    console.log('🚀 Z-Image-Turbo API 测试\n');
    console.log('模型: Z-Image-Turbo (6B参数,亚秒级推理)\n');

    const provider = new ModelScopeImageProvider();

    console.log('✅ API Key已配置:', provider.apiKey.substring(0, 15) + '...\n');

    // 测试: 生成医疗场景图片
    console.log('📝 测试提示词:');
    console.log('中国医院医生为患者检查身体,现代化医疗设备,温馨专业氛围,自然光,高清摄影\n');

    try {
        console.log('⏳ 正在生成...\n');

        const result = await provider.generateImage(
            '中国医院医生为患者检查身体,现代化医疗设备,温馨专业氛围,自然光,高清摄影',
            {
                size: '1024*1024'
            }
        );

        console.log('\n✅ 生成成功!');
        console.log('='.repeat(60));
        console.log('📸 图片URL:', result.url);
        console.log('🆔 任务ID:', result.taskId);
        console.log('🎨 模型:', result.metadata.model);
        console.log('📐 尺寸:', `${result.metadata.width}x${result.metadata.height}`);

        // 显示使用统计
        console.log('\n📊 使用统计:');
        const stats = provider.getUsageStats();
        console.log(`  生成图片数: ${stats.totalImages}`);
        console.log(`  总成本: ¥${stats.totalCost}`);
        console.log(`  单张成本: ¥${stats.costPerImage}`);

        console.log('\n🎉 Z-Image-Turbo 测试完成!');
        console.log('\n💡 提示: 在浏览器中打开URL查看生成的图片');
        console.log('='.repeat(60));

    } catch (error) {
        console.error('\n❌ 测试失败:', error.message);
        console.error('\n调试信息:');
        console.error('  错误类型:', error.name);
        console.error('  完整错误:', error);
    }
}

// 运行测试
testZImageTurbo().catch(console.error);
