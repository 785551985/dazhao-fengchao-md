/**
 * Z-Image-Turbo 直接调用测试
 * 测试不同的model参数格式
 */

const API_KEY = 'sk-e5af384f1e7a40029ac912ecc3f9bc56';
const ENDPOINT = 'https://dashscope.aliyuncs.com/api/v1/services/aigc/text2image/image-synthesis';

// 测试不同的model参数
const MODEL_VARIANTS = [
    'z-image-turbo',
    'alibaba/z-image-turbo',
    'ZhipuAI/Z-Image-Turbo',
    'z-image'
];

async function testModelVariant(modelName) {
    console.log(`\n📝 测试模型名称: "${modelName}"`);
    console.log('='.repeat(50));

    const requestBody = {
        model: modelName,
        input: {
            prompt: '中国医院医生为患者检查,现代医疗设备,专业温馨,自然光,高清',
            negative_prompt: '模糊,低质量,变形'
        },
        parameters: {
            size: '1024*1024',
            n: 1
        }
    };

    try {
        const response = await fetch(ENDPOINT, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${API_KEY}`,
                'Content-Type': 'application/json',
                'X-DashScope-Async': 'enable'
            },
            body: JSON.stringify(requestBody)
        });

        const data = await response.json();

        if (response.ok && data.output) {
            console.log('✅ 成功!');
            console.log('任务ID:', data.output.task_id);
            return { success: true, model: modelName, taskId: data.output.task_id };
        } else {
            console.log('❌ 失败:', data.code || response.status);
            console.log('消息:', data.message || JSON.stringify(data));
            return { success: false, model: modelName, error: data.message || data.code };
        }

    } catch (error) {
        console.log('❌ 请求错误:', error.message);
        return { success: false, model: modelName, error: error.message };
    }
}

async function findWorkingModel() {
    console.log('🔍 寻找可用的Z-Image-Turbo模型参数...\n');

    const results = [];

    for (const modelName of MODEL_VARIANTS) {
        const result = await testModelVariant(modelName);
        results.push(result);
        await new Promise(resolve => setTimeout(resolve, 1000));
    }

    console.log('\n\n📊 测试总结');
    console.log('='.repeat(60));

    const working = results.filter(r => r.success);
    const failed = results.filter(r => !r.success);

    if (working.length > 0) {
        console.log('\n✅ 可用的模型参数:');
        working.forEach(r => {
            console.log(`  - "${r.model}"`);
        });

        console.log('\n🎯 推荐使用:', working[0].model);
    }

    if (failed.length > 0) {
        console.log('\n❌ 不可用的模型参数:');
        failed.forEach(r => {
            console.log(`  - "${r.model}": ${r.error}`);
        });
    }

    return results;
}

findWorkingModel().catch(console.error);
