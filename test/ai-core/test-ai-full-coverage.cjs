/**
 * AI Writer 全面测试套件 (Debug版)
 * 
 * 运行方式: node test-ai-full-coverage.cjs
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');

// --- 1. Mock Browser Environment ---
const localStorageData = {};
const mockWindow = {
    localStorage: {
        getItem: (key) => localStorageData[key] || null,
        setItem: (key, val) => { localStorageData[key] = val; },
        removeItem: (key) => { delete localStorageData[key]; }
    },
    console: console,
    location: { href: '' },
    MicroModal: { show: () => { }, close: () => { } },
    smartImageGenerator: {
        getRelatedImage: async (desc) => {
            return `https://mock-image.com/${encodeURIComponent(desc)}.jpg`;
        },
        generateSmartPlaceholder: (desc) => `[Placeholder: ${desc}]`
    },
    // Mock parent for iframe access
    parent: { onUpdate: () => { } }
};

// Mock Element Generator
function createMockElement(id) {
    return {
        id: id,
        _value: '',
        get value() { return this._value; },
        set value(v) { this._value = v; },

        _checked: false,
        get checked() { return this._checked; },
        set checked(v) { this._checked = v; },

        textContent: '',
        style: { display: '', width: '' },
        classList: {
            add: (c) => { },
            remove: (c) => { },
            contains: (c) => false
        },
        addEventListener: () => { },
        offsetHeight: 100 // Mock layout property
    };
}

const mockDocument = {
    getElementById: (id) => {
        if (!mockElements[id]) {
            mockElements[id] = createMockElement(id);
        }
        return mockElements[id];
    },
    querySelectorAll: (selector) => {
        // Return dummy list for .platform-item etc
        return [{ classList: { remove: () => { } } }];
    },
    querySelector: (selector) => {
        return createMockElement('query_selector_mock');
    },
    addEventListener: () => { }
};

let mockElements = {};

// Prepare Global Context
const context = {
    window: mockWindow,
    document: mockDocument,
    localStorage: mockWindow.localStorage,
    console: console,
    fetch: async (url, options) => {
        // console.log(`[MockFetch] ${url}`);
        if (url.includes('chat/completions') || url.includes('api/generate')) {
            const body = JSON.parse(options.body);
            // Simulate AI response
            return {
                ok: true,
                json: async () => ({
                    choices: [{
                        message: {
                            content: `# AI Generated Title\n\nGenerated content for: ${body.messages[0].content.substring(0, 30)}...\n\n## Key Features\n\n- Feature 1: Smart\n- Feature 2: Fast\n\n[插入图片：Test Image ||| test]\n\nEnd.`
                        }
                    }]
                })
            };
        }
        if (url.includes('unsplash')) {
            return {
                ok: true,
                json: async () => ({ results: [{ urls: { regular: 'https://mock-unsplash.com/img.jpg', small: 'https://mock-unsplash.com/img_s.jpg', thumb: 'https://mock-unsplash.com/img_t.jpg' } }] })
            };
        }
        return { ok: false, status: 404 };
    },
    setTimeout: (fn, ms) => { fn(); }, // Run immediately
    clearTimeout: () => { },
    AbortController: AbortController,
    Date: Date,
    btoa: (str) => Buffer.from(str).toString('base64'),
    unescape: (str) => str,
    encodeURIComponent: encodeURIComponent,
    showNotification: (msg, type) => console.log(`[Notification] ${type}: ${msg}`)
};

vm.createContext(context);

// --- 2. Load Source Code ---
function loadSourceFile(filePath) {
    const code = fs.readFileSync(filePath, 'utf8');
    try {
        vm.runInContext(code, context);
        // console.log(`✅ Loaded ${path.basename(filePath)}`);
    } catch (e) {
        console.error(`❌ Failed to load ${path.basename(filePath)}:`, e);
    }
}

const PROJECT_ROOT = path.resolve(__dirname, '../../');
loadSourceFile(path.join(PROJECT_ROOT, 'src/js/hospital-knowledge-base.js'));
loadSourceFile(path.join(PROJECT_ROOT, 'src/js/hospital-template.js'));
loadSourceFile(path.join(PROJECT_ROOT, 'src/js/ai-writer.js'));

// Pre-fill keys
context.localStorage.setItem('ai_writer_settings', JSON.stringify({ provider: 'deepseek', apiKey: 'mock-key' }));

// --- 3. Test Helpers ---
function validateContentQuality(content) {
    const checks = {
        hasTitle: /^#\s/.test(content),
        hasSubtitle: /##\s/.test(content),
        hasList: /[-*]\s/.test(content) || /\d+\.\s/.test(content),
        hasImagePlaceholder: /!\[.*\]\(.*\)/.test(content) || /\[插入图片.*\]/.test(content),
        meaningfulLength: content.length > 50
    };

    const failures = Object.entries(checks)
        .filter(([key, passed]) => !passed)
        .map(([key]) => key);

    return { passed: failures.length === 0, failures };
}

function resetMock() {
    mockElements = {};
    context.currentSelectedPlatform = 'gzh';
    // Reset global state if possible
    if (context.window.hospitalKnowledgeBase) {
        context.window.hospitalKnowledgeBase.hospitalInfo = {};
        context.window.hospitalKnowledgeBase.services = {};
    }
}

function setInputs(inputs) {
    for (const [key, value] of Object.entries(inputs)) {
        const el = mockDocument.getElementById(key);
        if (typeof value === 'boolean') {
            el.checked = value;
        } else {
            el.value = value;
        }
    }
}

// --- 4. Test Runner ---
const testResults = { passed: 0, failed: 0, details: [] };

function assert(condition, message, debugData = null) {
    if (condition) {
        process.stdout.write('.');
        testResults.passed++;
    } else {
        process.stdout.write('F');
        testResults.failed++;
        testResults.details.push(`❌ FAIL: ${message}`);
        if (debugData) {
            testResults.details.push(`   Debug: ${debugData.substring(0, 500)}...`);
        }
    }
}

async function runTests() {
    console.log('🚀 Running Tests...');

    try {
        // Group 1
        console.log('\n[Prompt Logic]');
        resetMock();
        setInputs({ 'ai-topic': 'B1', 'ai-mode': 'medical', 'ai-style': 'warm' });
        context.selectPlatform('gzh', { classList: { add: () => { } } });
        let prompt = context.generatePrompt();
        assert(prompt && prompt.includes('热心医生朋友'), 'Medical/Warm role check', prompt);

        // Check Visual Aesthetics Guide
        assert(prompt && prompt.includes('## 🎨 视觉排版'), 'Visual Aesthetics Guide Header Check', prompt ? prompt.substring(prompt.indexOf('## 🎨'), prompt.indexOf('## 🎨') + 50) : 'No Prompt');
        assert(prompt && prompt.includes('结构化清单 (触发特效)'), 'Structured List Trigger Check');

        if (prompt) {
            console.log('\n[Visual Guide Snapshot]:');
            const visualGuide = prompt.match(/## 🎨 视觉排版[\s\S]*?(?=##)/);
            if (visualGuide) console.log(visualGuide[0].trim().substring(0, 200) + '...');
        }

        // Check 4D Thinking Model & Anti-AI Instructions
        assert(prompt && prompt.includes('4D 深度选题拆解'), '4D Model: Header Check');
        assert(prompt && prompt.includes('哲学维度'), '4D Model: Philosophy Check');
        assert(prompt && prompt.includes('心理学维度'), '4D Model: Psychology Check');
        assert(prompt && prompt.includes('去 AI 味关键指令'), 'Anti-AI: Header Check');
        assert(prompt && prompt.includes('拒绝模板化开头'), 'Anti-AI: Ban Template Intro Check');
        assert(prompt && prompt.includes('拒绝说教与升华') || prompt.includes('拒绝说教式结尾'), 'Anti-AI: Ban Preach Check');

        resetMock();
        setInputs({ 'ai-topic': 'B2', 'ai-mode': 'enterprise', 'ai-style': 'energetic' });
        context.selectPlatform('xhs', { classList: { add: () => { } } });
        prompt = context.generatePrompt();
        // Check map logic: Enterprise + XHS Platform -> should use Xiaohongshu Enterprise Template
        assert(prompt && (prompt.includes('博主') || prompt.includes('体验官') || prompt.includes('Emoji')), 'Enterprise/XHS style override', prompt);

        // KB Check
        resetMock();
        // Fix: Inject via localStorage because getHospitalContext calls loadKnowledgeBase() which reads from storage
        const mockKBData = {
            hospitalInfo: { name: 'KB_HOSPITAL_NAME', phone: '999', address: 'Test Addr' },
            services: { specialties: ['MockService'] }
        };
        context.localStorage.setItem('hospital_knowledge_base', JSON.stringify(mockKBData));

        setInputs({ 'ai-topic': 'B3', 'ai-mode': 'medical' });
        prompt = context.generatePrompt();
        assert(prompt && prompt.includes('KB_HOSPITAL_NAME'), 'KB Name Injection', prompt);

        // Group 2
        console.log('\n[Feature Toggles]');
        resetMock();
        setInputs({ 'ai-topic': 'F1', 'auto-image-enabled': true });
        prompt = context.generatePrompt();
        assert(prompt && prompt.includes('配图指令'), 'Auto Image Instruction Injection', prompt);

        assert(prompt && prompt.includes('配图指令'), 'Auto Image Instruction Injection', prompt);

        // Group 3: Deep Topic & Knowledge Context Testing
        console.log('\n[Scenario: Topic Adaptation]');

        // Setup Knowledge Docs
        const mockDocs = [
            { title: '糖尿病防治指南', content: '关键在于控制血糖，注射胰岛素(Insulin)...' },
            { title: '通过SEO提升流量', content: '核心策略是关键词优化(SEO Strategy)...' }
        ];
        context.localStorage.setItem('hospital_knowledge_documents', JSON.stringify(mockDocs));

        // Case 3.1: Medical Topic -> Should retrieve Medical Doc
        resetMock();
        // Re-inject base KB info (needed for getHospitalContext)
        context.localStorage.setItem('hospital_knowledge_base', JSON.stringify({ hospitalInfo: { name: 'H', phone: '1' } }));

        setInputs({ 'ai-topic': '糖尿病 治疗', 'ai-mode': 'medical' });
        prompt = context.generatePrompt();
        assert(prompt && prompt.includes('Insulin'), 'Topic "Diabetes" -> Retrieves "Insulin" context',
            prompt ? `Prompt Context Snippet: ${prompt.match(/知识库参考.*/) || 'None'}` : 'No Prompt');

        // Case 3.2: Business Topic -> Should retrieve Business Doc
        resetMock();
        context.localStorage.setItem('hospital_knowledge_base', JSON.stringify({ hospitalInfo: { name: 'H', phone: '1' } }));

        setInputs({ 'ai-topic': 'SEO 优化', 'ai-mode': 'enterprise' });
        prompt = context.generatePrompt();
        assert(prompt && prompt.includes('SEO Strategy'), 'Topic "SEO" -> Retrieves "SEO Strategy" context',
            prompt ? `Prompt Context Snippet: ${prompt.match(/知识库参考.*/) || 'None'}` : 'No Prompt');

        // Group 4
        console.log('\n[Generation Flow]');
        resetMock();
        setInputs({ 'ai-topic': 'G1', 'ai-mode': 'medical' });
        const result = await context.generateAiContentCore();
        assert(result && result.includes('Generated content'), 'Content Generation', result);
        assert(!result.includes('<think>'), 'Think tag filtering', result);

        // Quality Check
        const quality = validateContentQuality(result);
        assert(quality.passed, 'Content Quality Check', quality.failures.join(', '));

        // Summary
        console.log('\n\n---------------------------------');
        console.log(`Passed: ${testResults.passed}, Failed: ${testResults.failed}`);
        testResults.details.forEach(d => console.log(d));

        if (testResults.failed === 0) console.log('✅ ALL TESTS PASSED');
        else console.log('❌ SOME TESTS FAILED');

    } catch (e) {
        console.error('\n💥 TEST CRASHED:', e);
    }
}

runTests();
