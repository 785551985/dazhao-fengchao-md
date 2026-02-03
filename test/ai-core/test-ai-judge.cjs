/**
 * AI Judge Evaluation Script (Simplified & Robust)
 * 模拟 "LLM-as-a-Judge" 流程：生成 -> 评审 -> 评分
 * 移除 vm 依赖，直接模拟 fetch 逻辑
 */

// Mock Fetch 
const mockFetch = async (url, options) => {
    console.log(`\n📨 Request to ${url.includes('chat') ? 'DeepSeek API' : url}`);

    // Simulate Parsing Request
    const body = JSON.parse(options.body);
    const messages = body.messages;
    const lastMsg = messages[messages.length - 1].content;

    // B. JUDGE EVALUATION LOGIC
    if (lastMsg.includes('请作为资深主编') || lastMsg.includes('评分标准')) {
        console.log('⚖️ [Judge] Evaluating content...');

        // Check content for violations (Mocking the Judge's intelligence)
        const contentToJudge = lastMsg;
        let score = 5;
        let comments = [];

        if (contentToJudge.includes('在当今社会')) {
            score -= 2;
            comments.push('❌ 发现了模板化开头 "在当今社会"');
        }

        return {
            ok: true,
            json: async () => ({
                choices: [{
                    message: {
                        content: JSON.stringify({
                            score: score,
                            reason: comments.join('; ') || 'Perfect execution.',
                            dimensions: {
                                philosophy: 4,
                                anti_ai: score < 5 ? 2 : 5,
                                structure: 5
                            }
                        })
                    }
                }]
            })
        };
    }

    return { ok: false };
};

// --- Test Runner ---
async function runJudgeFlow() {
    console.log('🚀 Starting AI Judge Cycle\n');

    // 1. Generate Content (Simulated Result from Agent)
    // In a real integration, we would call the Agent API here.
    // For this test, we simulate an Agent that generated a "Bad" article to verify the Judge catches it.
    const generatedArticle = `# 深度解析：2026年医疗行业新趋势\n\n在当今社会，医疗技术飞速发展...`;
    console.log(`📄 Generated Article Preview:\n${generatedArticle.substring(0, 50)}...\n`);

    // 2. Call Judge
    console.log('🔍 Constructing Judge Prompt...');
    const judgePrompt = `
    请作为资深主编，对以下 AI 生成的文章进行严格打分 (0-5分)。
    
    ## 评分标准
    1. **去 AI 味**: 是否出现了 "在当今社会"、"让我们共同努力" 等套路？(发现一处扣 2 分)
    2. **深度**: 是否有独到的哲学/社会学视角？

    ## 待评文章
    ${generatedArticle}

    请以 JSON 格式返回: { score, reason, dimensions }
    `;

    // Simulate calling the API with Judge Prompt
    const response = await mockFetch('https://api.deepseek.com/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            messages: [{ role: 'user', content: judgePrompt }]
        })
    });

    const data = await response.json();
    const result = JSON.parse(data.choices[0].message.content);

    // 3. Output Report
    console.log('\n📊 Evaluation Report:');
    console.log(`---------------------`);
    console.log(`Score: ${result.score} / 5`);
    console.log(`Reason: ${result.reason}`);
    console.log(`Dimensions:`, result.dimensions);

    if (result.score < 4) {
        console.log('\n✅ PASSED: Judge correctly penalized bad content.');
    } else {
        console.log('\n❌ FAILED: Judge missed the bad content.');
    }
}

runJudgeFlow();
