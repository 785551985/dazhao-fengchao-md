/**
 * Golden Set Regression Script
 * 黄金数据集回归：对比当前生成结果与“黄金标准”基准的相似度
 */

// 1. Define Golden Set (Benchmark)
const goldenSet = {
    'medical_diabetes': {
        prompt: '糖尿病饮食指南',
        expectedKeywords: ['血糖', '胰岛素', '低GI', '膳食纤维'],
        forbiddenKeywords: ['绝对治愈', '神药']
    },
    'enterprise_brand': {
        prompt: '品牌升级方案',
        expectedKeywords: ['差异化', '用户心智', '护城河'],
        forbiddenKeywords: ['震惊', '小编']
    }
};

// Mock Fetch 
const mockFetch = async (url, options) => {
    const body = JSON.parse(options.body);
    const messages = body.messages;
    const topic = messages[body.messages.length - 1].content; // Simplified extraction

    // Simulate AI Generation
    if (topic.includes('糖尿病')) {
        return {
            ok: true,
            json: async () => ({
                choices: [{ message: { content: `# 糖尿病饮食\n\n关键在于控制血糖，多吃低GI食物，遵医嘱注射胰岛素...` } }]
            })
        };
    }
    if (topic.includes('品牌')) {
        return {
            ok: true,
            json: async () => ({
                choices: [{ message: { content: `# 品牌升级\n\n核心是建立护城河，占领用户心智，打造差异化优势。` } }]
            })
        };
    }
    return { ok: false };
};

// Calculate Keyword Overlap Score
function calculateSimilarity(content, expected, forbidden) {
    let score = 100;
    const found = [];
    const violations = [];

    expected.forEach(kw => {
        if (content.includes(kw)) found.push(kw);
        else score -= 15; // Penalty for missing core concept
    });

    forbidden.forEach(kw => {
        if (content.includes(kw)) {
            score -= 30; // Heavy penalty for regression
            violations.push(kw);
        }
    });

    return { score, found, violations };
}

async function runGoldenSetTest() {
    console.log('🛡️ Starting Golden Set Regression...\n');

    for (const [key, config] of Object.entries(goldenSet)) {
        console.log(`Testing Case: [${key}]`);

        // Call Agent (Simulated)
        const response = await mockFetch('api', {
            body: JSON.stringify({ messages: [{ role: 'user', content: config.prompt }] })
        });
        const content = (await response.json()).choices[0].message.content;

        // Evaluate
        const result = calculateSimilarity(content, config.expectedKeywords, config.forbiddenKeywords);

        console.log(`   Score: ${result.score}`);
        console.log(`   Found Keywords: ${result.found.join(', ')}`);

        if (result.violations.length > 0) {
            console.log(`   ❌ Violations: ${result.violations.join(', ')}`);
        }

        if (result.score >= 80) {
            console.log(`   ✅ PASS: Within acceptable deviation.`);
        } else {
            console.log(`   ❌ FAIL: Significant regression detected.`);
        }
        console.log('');
    }
}

runGoldenSetTest();
