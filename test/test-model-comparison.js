/**
 * DashScope 多模型对比测试
 * 测试不同模型生成同一场景的效果
 */

import { MODELSCOPE_CONFIG } from '../src/js/medical/ai/config/ZImageConfig.js';

// 测试的模型列表
const MODELS_TO_TEST = [
    {
        name: 'wanx-v1',
        displayName: '通义万相 V1',
        endpoint: 'https://dashscope.aliyuncs.com/api/v1/services/aigc/text2image/image-synthesis',
        async: true
    },
    {
        name: 'flux-schnell',
        displayName: 'FLUX-Schnell',
        endpoint: 'https://dashscope.aliyuncs.com/api/v1/services/aigc/text2image/image-synthesis',
        async: true
    }
];

const prompt = '中国医院护士为老年患者测量血压,温馨专业的医疗环境,自然光线,高清摄影';

async function testModel(model) {
    console.log(`\n🎨 测试模型: ${model.displayName}`);
    console.log('='.repeat(50));

    const requestBody = {
        model: model.name,
        input: {
            prompt: prompt,
            negative_prompt: '模糊,低质量,变形,水印'
        },
        parameters: {
            size: '1024*1024',
            n: 1
        }
    };

    try {
        console.log('⏳ 提交任务...');

        const response = await fetch(model.endpoint, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${MODELSCOPE_CONFIG.apiKey}`,
                'Content-Type': 'application/json',
                'X-DashScope-Async': 'enable'
            },
            body: JSON.stringify(requestBody)
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`HTTP ${response.status}: ${errorText}`);
        }

        const data = await response.json();

        if (data.code || !data.output) {
            throw new Error(`任务提交失败: ${data.message || JSON.stringify(data)}`);
        }

        const taskId = data.output.task_id;
        console.log(`✅ 任务ID: ${taskId}`);

        // 轮询结果
        console.log('⏳ 等待生成...');
        const result = await pollTask(taskId);

        console.log(`✅ 生成成功!`);
        console.log(`📸 图片URL: ${result.url}`);

        return {
            model: model.displayName,
            url: result.url,
            taskId: taskId
        };

    } catch (error) {
        console.error(`❌ ${model.displayName} 失败:`, error.message);
        return {
            model: model.displayName,
            error: error.message
        };
    }
}

async function pollTask(taskId, maxAttempts = 30) {
    const statusEndpoint = `https://dashscope.aliyuncs.com/api/v1/tasks/${taskId}`;

    for (let i = 0; i < maxAttempts; i++) {
        await sleep(2000);

        try {
            const response = await fetch(statusEndpoint, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${MODELSCOPE_CONFIG.apiKey}`
                }
            });

            const data = await response.json();

            if (data.output.task_status === 'SUCCEEDED') {
                return {
                    url: data.output.results[0].url,
                    status: 'SUCCESS'
                };
            }

            if (data.output.task_status === 'FAILED') {
                throw new Error(data.output.message || '生成失败');
            }

            process.stdout.write('.');

        } catch (error) {
            if (i === maxAttempts - 1) throw error;
        }
    }

    throw new Error('生成超时');
}

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

async function runComparison() {
    console.log('🧪 DashScope 多模型对比测试');
    console.log('提示词:', prompt);
    console.log('\n开始测试...\n');

    const results = [];

    for (const model of MODELS_TO_TEST) {
        const result = await testModel(model);
        results.push(result);
        await sleep(1000); // 间隔1秒
    }

    console.log('\n\n📊 测试结果汇总');
    console.log('='.repeat(60));

    results.forEach((result, index) => {
        console.log(`\n${index + 1}. ${result.model}`);
        if (result.error) {
            console.log(`   ❌ 错误: ${result.error}`);
        } else {
            console.log(`   ✅ 成功`);
            console.log(`   📸 URL: ${result.url}`);
        }
    });

    console.log('\n\n💡 提示: 将URL复制到浏览器查看生成的图片');
}

runComparison().catch(console.error);
