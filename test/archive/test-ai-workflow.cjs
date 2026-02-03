/**
 * AI Writer 工作流程测试脚本
 * 用于验证AI创作功能的核心逻辑
 */

const fs = require('fs');
const path = require('path');

// 测试配置
const TEST_CONFIG = {
    // API配置(从.env或环境变量读取)
    apiKey: process.env.DEEPSEEK_API_KEY || 'sk-8239c3d96f314f68b070bc1a2ce60e07',
    apiProvider: 'deepseek', // deepseek, openai, claude

    // 测试用例
    testCase: {
        mode: 'medical', // medical 或 business
        platform: 'gzh', // gzh, xiaohongshu, zhihu
        topic: '春季过敏性鼻炎防治指南',
        requirements: `
参考资料:
1. 春季花粉是过敏性鼻炎的主要诱因
2. 症状包括打喷嚏、流鼻涕、鼻塞
3. 预防措施:戴口罩、室内空气净化、及时就医
`,
        fastMode: false,
        autoImage: false
    }
};

/**
 * 模拟生成提示词的核心逻辑
 * (从ai-writer.js提取简化版本)
 */
function generatePrompt(testCase) {
    const { mode, topic, requirements } = testCase;

    // 简化的模板(实际代码更复杂)
    const medicalTemplate = `你是深耕{{topic}}领域的资深医疗内容创作者。

## 📅 当前时间
2026年

## 🎯 创作优先级
1. **P1: 用户提供的素材**。这是核心依据,必须优先基于素材展开。
2. **P2: 通用医学知识**。仅在必要时用于补充背景。

## 📝 你的任务
创作主题: {{topic}}

用户要求:
{{requirements}}

请创作一篇高质量的医疗科普文章。`;

    const businessTemplate = `你是企业内容营销专家。

创作主题: {{topic}}
要求: {{requirements}}

请创作一篇专业的企业内容。`;

    let template = mode === 'medical' ? medicalTemplate : businessTemplate;

    // 简单的模板替换
    template = template.replace(/\{\{topic\}\}/g, topic);
    template = template.replace(/\{\{requirements\}\}/g, requirements);

    return template;
}

/**
 * 调用DeepSeek API
 */
async function callDeepSeek(prompt, apiKey) {
    const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
            model: 'deepseek-chat',
            messages: [
                {
                    role: 'user',
                    content: prompt
                }
            ],
            stream: false,
            temperature: 0.7,
            max_tokens: 4000
        })
    });

    if (!response.ok) {
        const error = await response.text();
        throw new Error(`API调用失败: ${response.status} - ${error}`);
    }

    const data = await response.json();
    return data.choices[0].message.content;
}

/**
 * 调用OpenAI API
 */
async function callOpenAI(prompt, apiKey) {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
            model: 'gpt-4',
            messages: [{ role: 'user', content: prompt }],
            temperature: 0.7,
            max_tokens: 4000
        })
    });

    if (!response.ok) {
        throw new Error(`OpenAI API调用失败: ${response.status}`);
    }

    const data = await response.json();
    return data.choices[0].message.content;
}

/**
 * 验证生成内容的质量
 */
function validateContent(content, testCase) {
    const checks = {
        notEmpty: content && content.length > 100,
        hasTitle: content.includes('#'),
        containsTopic: content.includes(testCase.topic.substring(0, 5)),
        isMarkdown: content.includes('#') || content.includes('**') || content.includes('-'),
        noErrors: !content.includes('error') && !content.includes('Error'),
        hasStructure: content.split('\n').length > 10
    };

    const passed = Object.values(checks).filter(Boolean).length;
    const total = Object.keys(checks).length;

    return {
        checks,
        score: (passed / total * 100).toFixed(1),
        passed: passed === total
    };
}

/**
 * 主测试函数
 */
async function runTest() {
    console.log('🚀 开始AI Writer工作流程测试...\n');
    console.log('测试配置:', TEST_CONFIG.testCase);
    console.log('API提供商:', TEST_CONFIG.apiProvider);
    console.log('---\n');

    try {
        // Step 1: 生成提示词
        console.log('📝 Step 1: 生成提示词...');
        const prompt = generatePrompt(TEST_CONFIG.testCase);
        console.log('✅ 提示词生成成功');
        console.log(`📊 提示词长度: ${prompt.length} 字符\n`);

        // Step 2: 调用API
        console.log('🤖 Step 2: 调用AI API...');
        const startTime = Date.now();

        let content;
        if (TEST_CONFIG.apiProvider === 'deepseek') {
            content = await callDeepSeek(prompt, TEST_CONFIG.apiKey);
        } else if (TEST_CONFIG.apiProvider === 'openai') {
            content = await callOpenAI(prompt, TEST_CONFIG.apiKey);
        } else {
            throw new Error('不支持的API提供商');
        }

        const duration = ((Date.now() - startTime) / 1000).toFixed(2);
        console.log(`✅ API调用成功 (耗时: ${duration}s)`);
        console.log(`📊 生成内容长度: ${content.length} 字符\n`);

        // Step 3: 验证内容质量
        console.log('✅ Step 3: 验证内容质量...');
        const validation = validateContent(content, TEST_CONFIG.testCase);

        console.log('质量检查结果:');
        console.log('  - 非空内容:', validation.checks.notEmpty ? '✅' : '❌');
        console.log('  - 包含标题:', validation.checks.hasTitle ? '✅' : '❌');
        console.log('  - 包含主题:', validation.checks.containsTopic ? '✅' : '❌');
        console.log('  - Markdown格式:', validation.checks.isMarkdown ? '✅' : '❌');
        console.log('  - 无错误信息:', validation.checks.noErrors ? '✅' : '❌');
        console.log('  - 有结构层次:', validation.checks.hasStructure ? '✅' : '❌');
        console.log(`\n📊 总体评分: ${validation.score}%`);
        console.log(`🎯 测试结果: ${validation.passed ? '通过 ✅' : '失败 ❌'}\n`);

        // Step 4: 保存结果
        const outputPath = path.join(__dirname, 'test-output.md');
        fs.writeFileSync(outputPath, content, 'utf-8');
        console.log(`💾 生成内容已保存到: ${outputPath}\n`);

        // 显示内容预览
        console.log('📄 内容预览 (前500字符):');
        console.log('---');
        console.log(content.substring(0, 500));
        console.log('...\n---\n');

        // 测试总结
        if (validation.passed) {
            console.log('✅ 测试通过!AI创作工作流程正常运行');
        } else {
            console.log('⚠️ 测试未完全通过,请检查上述失败项');
        }

    } catch (error) {
        console.error('❌ 测试失败:', error.message);
        console.error(error.stack);
        process.exit(1);
    }
}

// 执行测试
runTest();
