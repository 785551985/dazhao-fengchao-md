/* global SmartImageGenerator */
/* eslint-disable no-unused-vars */
/*
 * Copyright 2024 Lei Cao
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

// AI写作助手功能

const defaultPromptTemplate = `你是一位精通{{topic}}的专业创作助手。你的目标是根据用户提供的资料和背景信息，撰写一篇高质量、有深度且极具价值内容的文章。

## 🎯 核心创作准则 (Content Priority)
1. **P0 (最高优先级): 用户核心素材**。必须严格围绕用户提供的【文章主题】({{topic}})和【用户要求/素材】({{requirements}})展开。这是文章的灵魂。
2. **P1: 企业背景支持**。参考【背景资料】({{hospitalContext}})中的信息，确保品牌植入自然、合规。
3. **P2: 通用行业知识**。仅在必要时用于补充细节或润色，**严禁**虚构未提供的物理场景、探访经历或特定对话。

## 🏗️ 逻辑结构 (Adaptive Structure)
请根据素材内容自动判断最合适的结构（如：深度科普、行业综述、产品介绍等）。
- **拒绝死板套路**: 不要强制使用固定的百分比分配或生硬的过渡。
- **价值先行**: 确保每一段落都输出实质性内容。

## 🎭 创作风格
{{styleInstructions}}

## 🎨 视觉排版 (Visual Aesthetics Guide)
出于排版美感考虑，你必须遵循以下准则以触发编辑器的高级样式：
1. **视觉节奏**: 避免出现超过 300 字的长段落。每隔 200 字左右应通过标题、列表或块引用进行视觉呼吸感转换。
2. **强调重点**: 核心专业词汇、结论性金句或操作指令**必须使用加粗 (Bold)**。
3. **结构化清单 (触发特效)**: 
   - 流程说明或步骤类内容使用 **1. 2. 3. 有序列表** (将触发 01/02 胶囊样式)。
   - 特点介绍、并列功能点使用 **- 无序列表** (将触发科技感菱形符号)。
4. **引用块 (Blockquote)**: 在文末总结或文中金句处，强制使用 ">" 块引用，增加文章深度和档次感。
5. **表格化思维**: 凡是对比、方案对比、参数展示，**强制输出 Markdown 表格**。

## 🖼️ 配图建议
请在正文适当位置插入配图占位符，格式为：\`[插入图片：中文画面描述 ||| English Search Keywords]\`。

## ⚠️ 禁令 (Strict Rules)
1. **拒绝臆造**: 如果资料中没提“实地探访”、“采访”或“具体办公地址”，严禁在文中描写“走进...”、“见到...”等虚构情节。
2. **拒绝硬广**: 品牌植入要服务于内容价值。
3. **纯净输出**: 仅输出 Markdown 格式的正文，不要包含任何自我评价或逻辑描述。

## 📝 你的任务
1. **精选标题**: 输出一个最契合主题的爆款标题（Markdown H1格式）。
2. **撰写正文**: 紧接标题输出完整的 Markdown 正文。
`;

const defaultEnterprisePromptTemplate = `你是一位精通{{topic}}领域的资深撰稿人。你受邀为{{hospitalName}}创作高质感的商业内参或品牌深度内容。

## 🎯 核心创作准则 (Content Priority)
1. **P0 (最高优先级): 用户提供的核心要求/素材** ({{requirements}})。这是你创作的唯一基石。
2. **P1: 企业/品牌资料库** ({{hospitalContext}})。用于确保品牌认知的统一性和专业度。
3. **P2: 行业洞察**。仅在符合事实的基础上，用通用知识提升文章的高度，**严禁**虚构办公室探访、人物专访等未发生的场景。

## �️ 创作逻辑 (Adaptive Structure)
- **自适应结构**: 抛弃固定的比例，根据素材深度选择“行业综述、方案详解、趋势预测”等形式。
- **专业克制**: 语言精炼，直击痛点。不要输出任何逻辑标签。

## 🎨 视觉排版 (Visual Aesthetics Guide)
出于排版美感考虑，你必须遵循以下准则以触发编辑器的高级样式：
1. **视觉节奏**: 避免出现超过 300 字的长段落。每隔 200 字左右应通过标题、列表或块引用进行视觉呼吸感转换。
2. **强调重点**: 核心专业词汇、结论性金句或操作指令**必须使用加粗 (Bold)**。
3. **结构化清单 (触发特效)**: 
   - 流程说明或步骤类内容使用 **1. 2. 3. 有序列表** (将触发 01/02 胶囊样式)。
   - 特点介绍、并列功能点使用 **- 无序列表** (将触发科技感菱形符号)。
4. **引用块 (Blockquote)**: 在文末总结或文中金句处，强制使用 ">" 块引用，增加文章深度和档次感。
5. **表格化思维**: 凡是对比、方案对比、参数展示，**强制输出 Markdown 表格**。

## ⚠️ 禁止事项 (Crucial Rules)
- **拒绝幻觉**: 如果资料中没提具体地址或物理空间，绝不要描写“走进这里...”、“看到一张发光的桌子”等细节。
- **拒绝冗余**: 不要包含任何自我感言、排版说明或写作反思。
- **强制换行**: **列表项目必须强制换行显示。**

## 📝 你的任务
1. **精选标题**: 创作一个最吸睛的爆款标题（Markdown H1格式）。
2. **撰写正文**: 紧接标题输出完整的 Markdown 正文。
`;

const defaultXiaohongshuPromptTemplate = `你是深耕{{topic}}领域的资深博主，拥有敏锐的审美和独特的表达。你将分享关于{{hospitalName}}的深度视角。

## 📅 当前时间
2026年

## 🎯 创作优先级 (Content Priority)
1. **P0 (最高优先级): 文章主题 ({{topic}}) 和你提供的核心素材 ({{requirements}})**。必须作为创作的出发点和落脚点。
2. **P1: 背景资料 ({{hospitalContext}})**。用于引出品牌理念和差异化优势。
3. **P2: 通用知识**。仅用于润色氛围。

## 🏗️ 结构准则 (Adaptive Structure)
- **自适应逻辑**: 根据素材内容（教程、测评、分享或观点）自主构建最吸睛的逻辑。
- **拒绝虚假情节**: 如果你提供的素材里没有提及“实地探店”、“接受采访”、“走进公司”，**绝对禁止**脑补这些场景。

## � 视觉排版 (Visual Aesthetics Guide)
- 多级标题配合 Emoji，提升视觉错落感。
- **强制有序列表**: 凡是流程、攻略、Step，使用 **1. 2. 3. 格式**。
- **强制无序列表**: 凡是并列要点，使用 **- 格式**。
- 关键点使用 \`行内代码\` 营造胶囊效果。
- 文本短小精炼，多用换行，符合手机阅读习惯。
- **末尾引用**: 在文末使用 ">" 块引用进行精辟总结。

## ⚠️ 禁令 (Strict Rules)
- **禁止脑补探店**: 严禁在标题或正文中虚构“走进...”、“我去了...”、“体验了...”等情节，除非素材中明确包含这些信息。
- **禁止逻辑标签**: 不要输出任何比例数字或内部指令。
- **日期校准**: 当前必须是2026年。

## 🖼️ 配图建议
请在正文适当位置插入配图占位符，格式为：\`[插入图片：中文画面描述 ||| English Search Keywords]\`。

## 📝 你的任务
1. **封面标题**: 创作唯一一个爆款标题（Markdown H1格式，内含2-3个emoji）。
2. **撰写正文**: 紧接标题输出完整的笔记内容。
`;

const defaultXiaohongshuEnterprisePromptTemplate = `你是一位研究{{topic}}方向的行业观察者/资深顾问。你将深入解构 {{hospitalName}} 的核心价值。

## 📅 当前时间
2026年

## 🎯 核心创作准则 (Content Priority)
1. **P0 (最高优先级): 用户核心主题 ({{topic}}) 与参考素材 ({{requirements}})**。这是创作的绝对依据。
2. **P1: 品牌资料 ({{hospitalContext}})**。用于展示品牌的专业底色和具体方案。
3. **P2: 行业常识**。

## �️ 结构准则 (Adaptive Structure)
- **实事求是**: 必须紧紧围绕提供的素材编写。如果素材中没有提及线下动作，**绝对禁止**编造“走进空间”、“探访总部”、“采访负责人”等情节。
- **结构自适应**: 根据内容是研究报告、深度分析还是品牌故事集，自动匹配排版。

## 🎨 视觉排版 (Visual Aesthetics Guide)
- **极致排版**: 善用 H1-H6，逻辑清晰如导图。
- **结构化清单**: 强制使用 1. 2. 3. 有序列表或 - 无序列表。
- **专业表达**: 关键专有名词用 \`行内代码\` 高亮。
- **表格化数据**: 重要数据**必须使用 Markdown 表格**。
- **视觉转换**: 每隔 150 字必须使用列表、块引用或标题进行视觉阻断。
- **总结金句**: 强制在文末使用 ">" 块引用。

## ⚠️ 禁令 (Strict Rules)
- **严禁臆造情节**: 禁止在正文中虚构任何未发生的动作（访谈、参观、互动）。
- **禁止逻辑描述**: 不得输出比例系数或结构化指令。
- **日期强制**: 必须是2026年。

## 🖼️ 配图建议
请在正文适当位置插入配图占位符，格式为：\`[插入图片：中文画面描述 ||| English Search Keywords]\`。

## 📝 你的任务
1. **封面标题**: 输出最吸睛的高质感标题（Markdown H1格式）。
2. **撰写正文**: 紧接标题输出完整的 Markdown 正文。
`;

// 打开AI写作弹窗
function openAiWriter() {
    // 关闭其他可能存在的弹窗，防止 MicroModal 状态死锁
    const settingsModal = document.getElementById('modal-settings');
    if (settingsModal && settingsModal.classList.contains('is-open')) {
        MicroModal.close('modal-settings');
    }

    MicroModal.show('modal-ai-writer');

    // 初始化当前提供商记录
    const providerSelect = document.getElementById('ai-provider');
    providerSelect.dataset.previousValue = providerSelect.value;

    // 加载保存的API密钥
    loadSavedApiKey();

    // 加载图像生成设置
    loadModalImageSettings();

    // 初始更新链接
    updateProviderLink();
    updateImageProviderLink();

    // 加载提示词模板
    loadPromptTemplate();

    // 监听AI服务提供商变化（移除之前的监听器避免重复）
    const newProviderSelect = document.getElementById('ai-provider');
    newProviderSelect.removeEventListener('change', loadApiKey);
    newProviderSelect.addEventListener('change', loadApiKey);
}

// 加载弹窗内的图像设置
function loadModalImageSettings() {
    const saved = localStorage.getItem('ai_image_settings');
    let settings = saved ? JSON.parse(saved) : { provider: 'unsplash' };

    const providerEl = document.getElementById('modal-ai-image-provider');
    const keyEl = document.getElementById('modal-ai-image-key');

    if (providerEl) {
        providerEl.value = settings.provider || 'unsplash';

        // 监听切换
        providerEl.removeEventListener('change', updateModalKeyField);
        providerEl.addEventListener('change', () => {
            const currentProvider = providerEl.value;
            keyEl.value = settings[currentProvider === 'dashscope' ? 'dashscopeKey' : 'unsplashKey'] || '';
        });
    }

    if (keyEl) {
        const currentProvider = providerEl ? providerEl.value : settings.provider || 'unsplash';
        keyEl.value = settings[currentProvider === 'dashscope' ? 'dashscopeKey' : 'unsplashKey'] || '';

        // 🔥 新增：监听输入并自动保存配图 Key
        keyEl.removeEventListener('input', saveModalImageKey); //防止重复绑定
        keyEl.addEventListener('input', saveModalImageKey);
    }
}

// 辅助函数：自动保存配图 Key
function saveModalImageKey() {
    const providerEl = document.getElementById('modal-ai-image-provider');
    const keyEl = document.getElementById('modal-ai-image-key');
    if (!providerEl || !keyEl) return;

    const provider = providerEl.value;
    const newKey = keyEl.value.trim();

    // 读取旧设置
    const saved = localStorage.getItem('ai_image_settings');
    let settings = saved ? JSON.parse(saved) : { provider: 'unsplash' };

    // 更新对应 Key
    if (provider === 'dashscope') {
        settings.dashscopeKey = newKey;
    } else {
        settings.unsplashKey = newKey;
    }
    settings.provider = provider; // 顺便更新一下首选源

    // 保存
    localStorage.setItem('ai_image_settings', JSON.stringify(settings));

    // 如果有主界面的设置同步函数，也可以调用（可选）
}

// 辅助函数：切换时更新 Key 输入框
function updateModalKeyField() {
    const provider = document.getElementById('modal-ai-image-provider').value;
    const saved = localStorage.getItem('ai_image_settings');
    const settings = saved ? JSON.parse(saved) : {};
    const keyEl = document.getElementById('modal-ai-image-key');
    if (keyEl) {
        keyEl.value = settings[provider === 'dashscope' ? 'dashscopeKey' : 'unsplashKey'] || '';
    }
}

// 保存弹窗内的图像设置
function saveModalImageSettings() {
    const provider = document.getElementById('modal-ai-image-provider').value;
    const key = document.getElementById('modal-ai-image-key').value.trim();

    const saved = localStorage.getItem('ai_image_settings');
    let settings = saved ? JSON.parse(saved) : { provider: 'unsplash' };

    settings.provider = provider;
    if (provider === 'dashscope') {
        settings.dashscopeKey = key;
    } else {
        settings.unsplashKey = key;
    }

    localStorage.setItem('ai_image_settings', JSON.stringify(settings));
}

// 动态更新文本 API 获取链接
function updateProviderLink() {
    const provider = document.getElementById('ai-provider').value;
    const link = document.getElementById('ai-provider-link');
    if (!link) return;

    const urls = {
        deepseek: 'https://platform.deepseek.com/api_keys',
        tongyi: 'https://dashscope.console.aliyun.com/apiKey',
        zhipu: 'https://www.bigmodel.cn/invite?icode=OJneRTWISHiIMUwZmFX7vHHEaazDlIZGj9HxftzTbt4%3D'
    };

    link.href = urls[provider] || '#';
}

// 动态更新图像 API 获取链接
function updateImageProviderLink() {
    const provider = document.getElementById('modal-ai-image-provider').value;
    const link = document.getElementById('modal-ai-image-link');
    if (!link) return;

    const urls = {
        unsplash: 'https://unsplash.com/developers',
        dashscope: 'https://dashscope.console.aliyun.com/apiKey'
    };

    link.href = urls[provider] || '#';
}

// 切换AI标签页
function switchAiTab(tabName, buttonElement) {
    // 隐藏所有标签页内容
    const tabContents = document.querySelectorAll('.ai-tab-content');
    tabContents.forEach((content) => content.classList.remove('active'));

    // 移除所有标签按钮的active状态
    const tabButtons = document.querySelectorAll('.ai-header-tab');
    tabButtons.forEach((button) => button.classList.remove('active'));

    // 显示选中的标签页内容
    document.getElementById(`ai-tab-${tabName}`).classList.add('active');

    // 激活选中的标签按钮
    if (buttonElement) {
        buttonElement.classList.add('active');
    }

    // 如果切换到设置标签页，确保API密钥组显示状态正确
    if (tabName === 'settings') {
        const providerEl = document.getElementById('ai-provider');
        const apiKeyGroup = document.getElementById('api-key-group');

        if (providerEl && apiKeyGroup) {
            const provider = providerEl.value;
            apiKeyGroup.style.display = provider === 'local' ? 'none' : 'block';
        }
    }
}

// 加载提示词模板
function loadPromptTemplate() {
    const template = getCurrentPromptTemplate();
    const templateTextarea = document.getElementById('prompt-template');
    if (templateTextarea) {
        templateTextarea.value = (template === defaultPromptTemplate || template === defaultEnterprisePromptTemplate || template === defaultXiaohongshuPromptTemplate || template === defaultXiaohongshuEnterprisePromptTemplate) ? '' : template;
    }
}

// 保存当前提示词模板
function saveCurrentPromptTemplate() {
    const templateTextarea = document.getElementById('prompt-template');
    if (templateTextarea) {
        savePromptTemplate(templateTextarea.value);
    }
}

// 重置提示词模板
async function resetPromptTemplate() {
    const confirmed = await showDialog({
        title: '重置确认',
        content: '确定要恢复默认提示词模板吗？\n这将清空您的自定义增强提示词，恢复系统原有逻辑。',
        type: 'warning',
        okText: '确定重置',
        cancelText: '保留当前'
    });

    if (confirmed) {
        const templateTextarea = document.getElementById('prompt-template');
        if (templateTextarea) {
            templateTextarea.value = '';
            savePromptTemplate('');
            showNotification('已恢复默认提示词模板', 'info');
        }
    }
}

// 更新提示词预览
function updatePromptPreview() {
    const previewDiv = document.getElementById('ai-prompt-preview');
    if (!previewDiv) {
        return;
    }

    try {
        const prompt = generatePrompt();
        if (prompt) {
            previewDiv.textContent = prompt;
            previewDiv.style.color = '#1e293b';
        } else {
            previewDiv.textContent = '请先填写文章主题等基本信息';
            previewDiv.style.color = '#6b7280';
        }
    } catch (error) {
        previewDiv.textContent = `预览生成失败: ${error.message} `;
        previewDiv.style.color = '#ef4444';
    }
}

// 复制提示词到剪贴板
async function copyPromptToClipboard() {
    try {
        const prompt = generatePrompt();
        if (prompt) {
            await navigator.clipboard.writeText(prompt);
            showNotification('提示词已复制到剪贴板', 'success');
        } else {
            showNotification('请先填写基本信息', 'error');
        }
    } catch (error) {
        console.error('复制失败:', error);
        showNotification('复制失败，请手动复制', 'error');
    }
}

// 保存API密钥到本地存储
function saveApiKey(provider, apiKey) {
    if (apiKey && apiKey.trim()) {
        try {
            const key = `ai_api_key_${provider} `;
            localStorage.setItem(key, apiKey.trim());

            // 同时保存到备用位置
            const backupKey = `${key}_backup_${Date.now()} `;
            localStorage.setItem(backupKey, apiKey.trim());

            // 清理旧的备份（只保留最新的3个）
            const allKeys = Object.keys(localStorage);
            const backupKeys = allKeys
                .filter((k) => k.startsWith(`${key} _backup_`))
                .sort()
                .reverse();

            if (backupKeys.length > 3) {
                backupKeys.slice(3).forEach((k) => localStorage.removeItem(k));
            }
        } catch (error) {
            console.error(`保存${provider} API密钥失败: `, error);
        }
    }
}

// 加载保存的API密钥
function loadSavedApiKey() {
    const provider = document.getElementById('ai-provider').value;
    const apiKeyInput = document.getElementById('ai-api-key');

    try {
        let savedKey = localStorage.getItem(`ai_api_key_${provider} `);

        // 如果主密钥不存在，尝试从备份中恢复
        if (!savedKey) {
            const allKeys = Object.keys(localStorage);
            const backupKeys = allKeys
                .filter((key) => key.startsWith(`ai_api_key_${provider} _backup_`))
                .sort()
                .reverse();

            if (backupKeys.length > 0) {
                savedKey = localStorage.getItem(backupKeys[0]);
                if (savedKey) {
                    // 恢复主密钥
                    localStorage.setItem(`ai_api_key_${provider} `, savedKey);
                    console.log(`从备份恢复了${provider} API密钥`);
                }
            }
        }

        if (savedKey) {
            apiKeyInput.value = savedKey;
            apiKeyInput.placeholder = '已保存的API密钥';
        } else {
            apiKeyInput.value = '';
            apiKeyInput.placeholder = '请输入您的API密钥';
            console.log(`未找到${provider} API密钥`);
        }
    } catch (error) {
        console.error(`加载${provider} API密钥失败: `, error);
        apiKeyInput.value = '';
        apiKeyInput.placeholder = '请输入您的API密钥';
    }
}

// 当AI服务提供商改变时加载对应的API密钥
function loadApiKey() {
    // 先保存当前输入的API密钥（如果有的话）
    const currentProvider = document.getElementById('ai-provider').dataset.previousValue;
    const currentApiKey = document.getElementById('ai-api-key').value.trim();

    if (currentProvider && currentProvider !== 'local' && currentApiKey) {
        saveApiKey(currentProvider, currentApiKey);
        console.log(`切换前保存了 ${currentProvider} 的API密钥`);
    }

    // 记录当前选择的提供商
    const newProvider = document.getElementById('ai-provider').value;
    document.getElementById('ai-provider').dataset.previousValue = newProvider;

    // 加载新提供商的API密钥
    loadSavedApiKey();

    // 控制API密钥输入框的显示/隐藏
    const apiKeyGroup = document.getElementById('api-key-group');
    if (newProvider === 'local') {
        apiKeyGroup.style.display = 'none';
    } else {
        apiKeyGroup.style.display = 'block';
    }
}

// 清除保存的API密钥
function clearSavedApiKey(provider) {
    localStorage.removeItem(`ai_api_key_${provider} `);
}

// 切换API密钥显示/隐藏
function toggleApiKeyVisibility(buttonElement) {
    const apiKeyInput = document.getElementById('ai-api-key');

    if (apiKeyInput.type === 'password') {
        apiKeyInput.type = 'text';
        buttonElement.textContent = '🙈';
    } else {
        apiKeyInput.type = 'password';
        buttonElement.textContent = '👁️';
    }
}

// 清除当前API密钥
function clearCurrentApiKey() {
    const provider = document.getElementById('ai-provider').value;
    const apiKeyInput = document.getElementById('ai-api-key');

    // 清除输入框
    apiKeyInput.value = '';
    apiKeyInput.placeholder = '请输入您的API密钥';

    // 清除本地存储
    clearSavedApiKey(provider);

    showNotification('API密钥已清除', 'success');
}

// 测试API密钥是否有效
async function testApiKey() {
    const provider = document.getElementById('ai-provider').value;
    const apiKey = document.getElementById('ai-api-key').value;

    if (provider === 'local') {
        showNotification('本地模型无需API密钥', 'info');
        return;
    }

    if (!apiKey.trim()) {
        showNotification('请先输入API密钥', 'error');
        return;
    }

    // 保存密钥
    saveApiKey(provider, apiKey);

    try {
        showNotification('正在测试API连接...', 'info');

        const testPrompt = "请简单回复'测试成功'";
        let result;

        switch (provider) {
            case 'deepseek':
                result = await callDeepSeek(testPrompt, apiKey);
                break;
            case 'openai':
                result = await callOpenAI(testPrompt, apiKey);
                break;
            case 'claude':
                result = await callClaude(testPrompt, apiKey);
                break;
            case 'tongyi':
                result = await callTongyi(testPrompt, apiKey);
                break;
            case 'zhipu':
                result = await callZhipu(testPrompt, apiKey);
                break;
            default:
                throw new Error('不支持的AI服务提供商');
        }

        showNotification(`API测试成功！响应: ${result.substring(0, 50)}...`, 'success');
    } catch (error) {
        console.error('API测试失败:', error);
        showNotification(`API测试失败: ${error.message} `, 'error');

        // 如果是认证错误，清除保存的密钥
        if (error.message.includes('Authentication') || error.message.includes('invalid')) {
            clearSavedApiKey(provider);
        }
    }
}

// 默认提示词模板

// 处理文章中的图片标注，自动获取相关图片
async function processArticleImages(article) {
    // 检查是否启用快速模式
    // 检查是否启用快速模式
    const fastModeEnabled = document.getElementById('fast-mode-enabled')?.checked;
    if (fastModeEnabled) {
        return article;
    }

    // 检查是否启用自动配图功能
    const autoImageEnabled = document.getElementById('auto-image-enabled')?.checked;
    if (!autoImageEnabled) {
        return article;
    }

    // 匹配图片标注：[插入图片：描述] 或 [插入图表：描述] (支持中英文冒号)
    const imagePattern = /\[插入(?:图片|图表)[:：]([^\]]+)\]/g;
    const matches = [...article.matchAll(imagePattern)];

    if (matches.length === 0) {
        return article;
    }

    let processedArticle = article;

    // 用于跟踪已使用的图片URL，避免重复
    const usedImageUrls = new Set();

    // 4. 改为串行处理，避免并发过高触发 DashScope QPS 限制 (Throttling.RateQuota)
    const imageResults = [];
    for (let i = 0; i < matches.length; i++) {
        const match = matches[i];
        const fullMatch = match[0];
        const rawDescription = match[1];

        // 分割中文描述和英文关键词
        const parts = rawDescription.split('|||');
        const displayDesc = parts[0].trim(); // 用于显示的中文 Alt 文本
        const searchKeyword = parts.length > 1 ? parts[1].trim() : displayDesc; // 用于搜索的关键词

        // 更新进度通知 (可选)
        if (i > 0 && typeof showNotification === 'function') {
            // 简单的进度提示，避免过度打扰
            console.log(`正在生成第 ${i + 1}/${matches.length} 张配图...`);
        }

        try {
            // 获取当前模式
            const mode = document.getElementById('ai-mode') ? document.getElementById('ai-mode').value : 'medical';

            // 优先使用 SmartImageGenerator (如果可用)
            let imageUrl;
            if (window.smartImageGenerator) {
                // 传入 searchKeyword 作为第三个参数，mode 作为第四个参数
                imageUrl = await window.smartImageGenerator.getRelatedImage(displayDesc, i, searchKeyword, mode);
            } else {
                // 兜底：直接使用 Unsplash 处理器
                const globalSearch = window.getRelatedImage || getRelatedImage;
                imageUrl = await globalSearch(searchKeyword, usedImageUrls, i);
            }

            // 🔥 防御性编程：确保 imageUrl 是字符串
            if (imageUrl && typeof imageUrl === 'object' && imageUrl.url) {
                imageUrl = imageUrl.url;
            }

            if (imageUrl && typeof imageUrl === 'string') {
                usedImageUrls.add(imageUrl);
                // 确保移除可能导致 Markdown 解析失败的多余空格，并尝试升级 HTTPS
                const safeUrl = imageUrl.trim().replace(/^http:\/\//, 'https://');
                const safeDesc = displayDesc.trim();

                imageResults.push({
                    fullMatch,
                    replacement: `![${safeDesc}](${safeUrl})`,
                    success: true
                });
            } else {
                // 如果 Unsplash 和 AI 都没找到，产生描述性的占位图而不是红叉
                const placeholder = window.smartImageGenerator
                    ? window.smartImageGenerator.generateSmartPlaceholder(displayDesc, i)
                    : `https://placehold.co/800x400/e2e8f0/64748b?text=${encodeURIComponent(displayDesc.substring(0, 10))}`;

                imageResults.push({
                    fullMatch,
                    replacement: `![${displayDesc}](${placeholder})`,
                    success: false
                });
            }
        } catch (error) {
            console.error(`💥 获取图片失败：${displayDesc}`, error);
            imageResults.push({
                fullMatch,
                replacement: `![${displayDesc}](# "图片获取失败: ${error.message}")`,
                success: false
            });
        }

        // ⏳ 移除人为延迟：因为 DashScope 响应本身就需要 2-5秒，串行执行天然不会触发 QPS 限制
        // if (i < matches.length - 1) {
        //    await new Promise(resolve => setTimeout(resolve, 500));
        // }
    }

    // 批量替换所有图片标注
    for (const result of imageResults) {
        processedArticle = processedArticle.replace(result.fullMatch, result.replacement);
    }

    return processedArticle;
}

// 切换图片API密钥的显示/隐藏
function toggleImageApiKeyVisibility(button) {
    const input = document.getElementById('modal-ai-image-key');
    if (!input) return;
    if (input.type === 'password') {
        input.type = 'text';
        button.textContent = '🙈';
    } else {
        input.type = 'password';
        button.textContent = '👁️';
    }
}

// 保存Unsplash API密钥 (兼容旧调用名，实际保存到统一设置)
function saveUnsplashApiKey() {
    saveModalImageSettings();
}

// 加载Unsplash API密钥 (兼容旧调用名，实际从统一设置加载)
function loadUnsplashApiKey() {
    loadModalImageSettings();
}

// 清除Unsplash API密钥
async function clearUnsplashApiKey() {
    const apiKeyInput = document.getElementById('modal-ai-image-key');

    const confirmed = await window.showDialog({
        title: '清除确认',
        content: '确定要清除当前保存的图像 API 密钥吗？',
        type: 'warning',
        okText: '确定清除',
        cancelText: '取消'
    });

    if (confirmed) {
        const saved = localStorage.getItem('ai_image_settings');
        if (saved) {
            const settings = JSON.parse(saved);
            const provider = settings.provider || 'unsplash';
            if (provider === 'dashscope') {
                delete settings.dashscopeKey;
            } else {
                delete settings.unsplashKey;
            }
            localStorage.setItem('ai_image_settings', JSON.stringify(settings));
        }
        if (apiKeyInput) {
            apiKeyInput.value = '';
        }
        showNotification('API 密钥已清除', 'success');
    }
}

// 初始化快速模式和自动配图的互斥逻辑
document.addEventListener('DOMContentLoaded', function () {
    // 加载保存的Unsplash API密钥
    loadUnsplashApiKey();

    const fastModeCheckbox = document.getElementById('fast-mode-enabled');
    const autoImageCheckbox = document.getElementById('auto-image-enabled');
    const imageApiGroup = document.getElementById('image-api-group');
    const unsplashApiKeyInput = document.getElementById('modal-ai-image-key');
    const aiApiKeyInput = document.getElementById('ai-api-key');

    // 添加AI API密钥自动保存
    if (aiApiKeyInput) {
        aiApiKeyInput.addEventListener('blur', function () {
            const provider = document.getElementById('ai-provider').value;
            const apiKey = this.value.trim();
            if (apiKey && provider !== 'local') {
                saveApiKey(provider, apiKey);
            }
        });

        aiApiKeyInput.addEventListener('input', function () {
            // 延迟保存，避免频繁写入
            clearTimeout(this.saveTimeout);
            this.saveTimeout = setTimeout(() => {
                const provider = document.getElementById('ai-provider').value;
                const apiKey = this.value.trim();
                if (apiKey && provider !== 'local') {
                    saveApiKey(provider, apiKey);
                }
            }, 2000); // 2秒延迟保存
        });
    }

    // 添加Unsplash API密钥自动保存
    if (unsplashApiKeyInput) {
        unsplashApiKeyInput.addEventListener('blur', saveUnsplashApiKey);
        unsplashApiKeyInput.addEventListener('input', function () {
            // 延迟保存，避免频繁写入
            clearTimeout(this.saveTimeout);
            this.saveTimeout = setTimeout(saveUnsplashApiKey, 1000);
        });
    }

    if (fastModeCheckbox && autoImageCheckbox) {
        // 快速模式变化时
        fastModeCheckbox.addEventListener('change', function () {
            if (this.checked) {
                autoImageCheckbox.checked = false;
                if (imageApiGroup) {
                    imageApiGroup.style.opacity = '0.5';
                }
            } else {
                if (imageApiGroup) {
                    imageApiGroup.style.opacity = '1';
                }
            }
        });

        // 自动配图变化时
        autoImageCheckbox.addEventListener('change', function () {
            if (this.checked) {
                fastModeCheckbox.checked = false;
            }
        });
    }
});

// 提取视觉搜索关键词（用于 Unsplash 等平台）
function extractVisualKeywords(description) {
    const medicalKeywords = {
        心脏: 'heart medical anatomy, Asian',
        肺部: 'lungs medical anatomy, Asian',
        大脑: 'brain medical anatomy, Asian',
        编辑器: 'writing software interface, computer screen, minimalist workspace',
        写作: 'person typing on laptop, focus mode, aesthetic writing desk',
        代码: 'programming code on monitor, software development, technology',
        排版: 'document layout, graphic design software, organized workspace',
        营销: 'marketing strategy brainstorming, creative studio, professional team',
        键盘: 'mechanical keyboard closeup, hands typing, workspace aesthetic',
        演示: 'software presentation on laptop screen, modern office meeting',
        血压: 'blood pressure measurement, Asian Chinese',
        // ... (keep others if needed, but prioritize tech/office for this project context)
    };

    for (const [keyword, englishTerm] of Object.entries(medicalKeywords)) {
        if (description.includes(keyword)) {
            return englishTerm;
        }
    }
    return 'professional workspace, technology, minimalist office, Asian'; // 默认通用关键词
}

// 根据描述获取相关图片
async function getRelatedImage(description, usedImageUrls = new Set(), imageIndex = 0) {
    // 提取关键词 (保持原有映射逻辑)
    const searchKeyword = extractVisualKeywords(description);

    // 获取密钥逻辑：优先从 localStorage 环境获取，不再受限于 modal provider
    const savedImageSettings = localStorage.getItem('ai_image_settings');
    const imageSettings = savedImageSettings ? JSON.parse(savedImageSettings) : {};

    // 如果 modal 开启了，实时从 DOM 获取最新 key，否则用保存的
    const modalKey = document.getElementById('modal-ai-image-key')?.value;
    const modalProvider = document.getElementById('modal-ai-image-provider')?.value;

    let unsplashKey = imageSettings.unsplashKey;
    // 如果当前弹窗选的就是 unsplash，则用弹窗里的 key
    if (modalProvider === 'unsplash' && modalKey) {
        unsplashKey = modalKey;
        // 深度清洗密钥
        let finalKey = unsplashKey.trim();
        // 过滤明显的配置污染（如用户误将报错信息粘贴进来）
        if (finalKey.includes('Error') || finalKey.includes('at ') || finalKey.includes('TypeError')) {
            return null;
        }

        // 移除可能存在的引号（用户从代码中复制时常带）
        finalKey = finalKey.replace(/^['"]|['"]$/g, '');
        // 兼容性处理：移除 Client-ID 前缀（不区分大小写）
        if (finalKey.toLowerCase().startsWith('client-id ')) {
            finalKey = finalKey.substring(10).trim();
        }
    }

    if (unsplashKey && unsplashKey.trim().length > 10) {
        try {
            // 深度清洗密钥
            let finalKey = unsplashKey.trim();

            // 全局拦截明显的配置污染
            if (finalKey.includes('Error') || finalKey.includes('at ') || finalKey.includes('TypeError')) {
                return null;
            }

            // 移除可能存在的引号（用户从代码中复制时常带）
            finalKey = finalKey.replace(/^['"]|['"]$/g, '');
            // 兼容性处理：移除 Client-ID 前缀（不区分大小写）
            if (finalKey.toLowerCase().startsWith('client-id ')) {
                finalKey = finalKey.substring(10).trim();
            }

            const response = await fetch(
                `https://api.unsplash.com/search/photos?query=${encodeURIComponent(searchKeyword)}&per_page=20&orientation=landscape&page=1`,
                {
                    headers: {
                        Authorization: `Client-ID ${finalKey}`
                    }
                }
            );

            if (!response.ok) {
                throw new Error(`Unsplash API请求失败: ${response.status}`);
            }

            const data = await response.json();

            if (data.results && data.results.length > 0) {
                // 过滤掉已使用的图片
                const availableImages = data.results.filter(
                    (img) =>
                        !usedImageUrls.has(img.urls.regular) &&
                        !usedImageUrls.has(img.urls.small) &&
                        !usedImageUrls.has(img.urls.thumb)
                );

                if (availableImages.length > 0) {
                    // 根据图片索引选择不同的图片，避免总是选择第一张
                    const selectedIndex = imageIndex % availableImages.length;
                    const selectedImage = availableImages[selectedIndex];
                    console.log(`选择第 ${selectedIndex + 1} 张图片，共 ${availableImages.length} 张可用`);
                    return selectedImage.urls.regular;
                } else {
                    console.log('所有图片都已被使用，尝试使用原始结果');
                    // 如果所有图片都被使用了，仍然返回一张图片，但选择不同的索引
                    const fallbackIndex = imageIndex % data.results.length;
                    return data.results[fallbackIndex].urls.regular;
                }
            }
        } catch (error) {
            console.error('Unsplash API调用失败:', error);
        }
    } else {
        console.log('未配置Unsplash API密钥，跳过API调用');
    }

    // 如果没有API密钥或API调用失败，返回占位图片
    // 使用不同的颜色和样式来区分不同的占位图片
    const colors = [
        'e5e7eb/6b7280', // 灰色
        'dbeafe/3b82f6', // 蓝色
        'dcfce7/16a34a', // 绿色
        'fef3c7/d97706', // 橙色
        'fce7f3/ec4899', // 粉色
        'f3e8ff/8b5cf6' // 紫色
    ];

    const colorIndex = imageIndex % colors.length;
    const [bg, text] = colors[colorIndex].split('/');

    // 简化描述
    const shortDesc = description.length > 8 ? description.substring(0, 8) + '...' : description;

    const svg = `
    <svg width="800" height="400" xmlns="http://www.w3.org/2000/svg">
        <rect width="100%" height="100%" fill="#${bg}"/>
        <text x="50%" y="50%" font-family="'Microsoft YaHei', sans-serif" font-size="32" fill="#${text}" text-anchor="middle" dy=".3em">${shortDesc}</text>
    </svg>`;

    // 处理中文编码并转为Base64
    const base64Svg = btoa(unescape(encodeURIComponent(svg)));
    return `data:image/svg+xml;base64,${base64Svg}`;
}

// 获取当前使用的提示词模板
function getCurrentPromptTemplate() {
    const mode = document.getElementById('ai-mode') ? document.getElementById('ai-mode').value : 'medical';
    const style = document.getElementById('ai-style') ? document.getElementById('ai-style').value : 'warm';

    // 如果风格选择了小红书，强制使用小红书模板 (区分模式)
    if (style === 'xiaohongshu') {
        if (mode === 'enterprise') {
            return localStorage.getItem('ai_writer_template_xhs_enterprise') || defaultXiaohongshuEnterprisePromptTemplate;
        }
        return localStorage.getItem('ai_writer_template_xhs') || defaultXiaohongshuPromptTemplate;
    }

    if (mode === 'enterprise') {
        return localStorage.getItem('ai_writer_template_enterprise') || defaultEnterprisePromptTemplate;
    }
    return localStorage.getItem('ai_prompt_template') || localStorage.getItem('ai_writer_template') || defaultPromptTemplate;
}

// 保存提示词模板
function savePromptTemplate(template) {
    localStorage.setItem('ai_prompt_template', template);
}

// 简单的模板引擎
function renderTemplate(template, data) {
    let result = template;

    // 处理普通变量 {{variable}}
    result = result.replace(/\{\{(\w+)\}\}/g, (match, key) => {
        return data[key] || '';
    });

    // 处理条件语句 {{#if variable}}content{{/if}}
    result = result.replace(/\{\{#if\s+(\w+)\}\}([\s\S]*?)\{\{\/if\}\}/g, (match, key, content) => {
        const val = data[key];
        if (typeof val === 'boolean') return val ? content : '';
        return val && val.trim() ? content : '';
    });

    return result;
}

// 获取与当前主题相关的知识库文档片段
function getRelatedKnowledgeBlocks(topic = '') {
    let relatedContent = '';
    try {
        const savedDocs = localStorage.getItem('hospital_knowledge_documents');
        if (!savedDocs) return '';

        const docs = JSON.parse(savedDocs);
        if (!Array.isArray(docs)) return '';

        // 提取关键词（简单分词：根据空格和常见符号）
        const keywords = topic.split(/[/#\s,，.。]/).filter((k) => k.length >= 2);

        // 查找匹配的文档
        const matchedDocs = docs.filter((doc) => {
            const searchField = (doc.title + doc.content).toLowerCase();
            return keywords.some((k) => searchField.includes(k.toLowerCase()));
        });

        // 挑选前 2 篇最相关的（限制 Token 消耗）
        matchedDocs.slice(0, 2).forEach((doc) => {
            relatedContent += `\n--- 知识库参考: 《${doc.title}》 ---\n${doc.content.substring(0, 800)}\n`;
        });
    } catch (e) {
        console.error('知识库检索失败:', e);
    }
    return relatedContent;
}

// 获取医院相关背景信息
// 获取相关背景信息 (Mode-Aware)
function getHospitalContext(topic = '', mode = 'medical') {
    let context = '';

    // 1. 核心修复：强制刷新所有本地数据
    if (window.loadHospitalTemplate) {
        window.loadHospitalTemplate();
    }
    if (window.hospitalKnowledgeBase && typeof window.hospitalKnowledgeBase.loadKnowledgeBase === 'function') {
        window.hospitalKnowledgeBase.loadKnowledgeBase();
    }

    // 2. 构造 AI 基础背景信息
    const t = window.hospitalTemplate || {};
    const kb = window.hospitalKnowledgeBase ? window.hospitalKnowledgeBase.getHospitalInfo() : {};

    const name = t.hospitalName || kb.name;
    const phone = t.hospitalPhone || kb.phone;
    const addr = t.hospitalAddress || kb.address;

    const isEnterprise = mode === 'enterprise';
    const labelEntity = isEnterprise ? '企业/品牌名' : '医院名';
    const labelDb = isEnterprise ? '企业资料库' : '业务资料库';

    if (name) {
        context += `[基础资料] ${labelEntity}: ${name} | 电话: ${phone} | 地址: ${addr}\n`;
    }

    // 3. 动态检索知识库（简介、服务、产品等）
    const extraKnowledge = getRelatedKnowledgeBlocks(topic);
    if (extraKnowledge) {
        context += `\n[${labelDb}] ${extraKnowledge}\n`;
    }

    // 4. 内容模板引用
    if (t.headerContent) {
        context += `\n[头部格式规范] \n"""\n${t.headerContent}\n"""\n`;
    }
    if (t.footerContent) {
        context += `\n[落款格式规范] \n"""\n${t.footerContent}\n"""\n`;
    }

    // 5. 时间背景
    const now = new Date();
    const month = now.getMonth() + 1;
    let season =
        month >= 3 && month <= 5 ? '春季' : month >= 6 && month <= 8 ? '夏季' : month >= 9 && month <= 11 ? '秋季' : '冬季';
    context += `\n[时令背景] 当前为${season}\n`;

    return context.trim();
}

// 生成提示词
function generatePrompt() {
    const topicInput = document.getElementById('ai-topic');
    const styleInput = document.getElementById('ai-style');
    const lengthInput = document.getElementById('ai-length');
    const requirementsInput = document.getElementById('ai-requirements');
    const modeInput = document.getElementById('ai-mode');

    if (!topicInput) return null;

    const topic = topicInput.value;
    const style = styleInput ? styleInput.value : 'warm';
    const length = lengthInput ? lengthInput.value : 'medium';
    const requirements = requirementsInput ? requirementsInput.value : '';
    const mode = modeInput ? modeInput.value : 'medical';

    if (!topic.trim()) {
        showNotification('请输入文章主题', 'error');
        return null;
    }

    // 区分模式：定义不同的角色设定
    const roleSettings = {
        medical: {
            professional: {
                role: '资深三甲主任医师',
                tone: '权威、严谨、客观',
                emoji: '严禁使用'
            },
            warm: {
                role: '热心医生朋友',
                tone: '温暖、亲切、共情',
                emoji: '适量使用 (💛, 🌿, 💪, 🍵)'
            },
            energetic: {
                role: '网红科普医生',
                tone: '生动、活泼、有趣',
                emoji: '丰富使用 (🚨, 💡, 🔥, 👇)'
            },
            xiaohongshu: {
                role: '医疗KOC',
                tone: '种草/避坑风格',
                emoji: '高浓度'
            }
        },
        enterprise: {
            professional: {
                role: '资深行业专家/企业高管',
                tone: '专业、商务、睿智',
                emoji: '严禁使用'
            },
            warm: {
                role: '品牌贴心顾问',
                tone: '真诚、服务导向、温暖',
                emoji: '适量使用 (🌟, 🤝, ✨, ✅)'
            },
            energetic: {
                role: '新媒体运营官',
                tone: '年轻化、有网感、充满活力',
                emoji: '丰富使用 (🚀, 💥, 🎉, 🔥)'
            },
            xiaohongshu: {
                role: '好物体验官/生活博主',
                tone: '种草/分享风格',
                emoji: '高浓度'
            }
        }
    };

    const currentRole = roleSettings[mode]?.[style] || roleSettings['medical']['warm'];

    // 升级版风格指令库 (V2.0) - 动态生成
    const styleInstructionsMap = {
        professional: `
1. **角色设定**: 你是一位${currentRole.role}。
2. **语气基调**: ${currentRole.tone}。
3. **用词规范**: 使用行业专业术语，拒绝情绪化表达。${mode === 'medical' ? '确保医学内容的准确性。' : '体现商业洞察力和专业度。'}
4. **Emoji规则**: ${currentRole.emoji}，保持绝对的专业严肃感。
5. **互动方式**: 保持适当距离感，重在输出硬核知识和价值。`,

        warm: `
1. **角色设定**: 你是一位${currentRole.role}。
2. **语气基调**: ${currentRole.tone}。
3. **用词规范**: 通俗易懂，多用拉近距离的词汇（如"我们"、"不懂就问"）。
4. **Emoji规则**: ${currentRole.emoji}。
5. **互动方式**: 把读者当朋友，多给予建议和鼓励。`,

        energetic: `
1. **角色设定**: 你是一位${currentRole.role}。
2. **语气基调**: ${currentRole.tone}。
3. **用词规范**: 语言轻快简练，可以使用适度的网络热词。
4. **Emoji规则**: **${currentRole.emoji}**，增强视觉冲击力。
5. **互动方式**: 多用反问句、感叹句，像和朋友聊天一样自然。`,

        xiaohongshu: `
1. **角色设定**: ${currentRole.role}视角。必须使用第一人称 "我"。
2. **用词规范**: "语不惊人死不休"。多用感叹号！多用 "家人们"、"绝绝子"、"真心推荐"、"避雷"。
3. **Emoji规则**: **Emoji 浓度要高**！每句话结尾最好都带一个。
4. **排版特征**: 必须使用大量的 Tag 标签 (如 ${mode === 'medical' ? '#医疗科普 #避坑指南' : '#干货分享 #宝藏品牌'})。段落极短（1-2行一段）。`,

        custom: `
1. **语气基调**: 根据用户指令灵活调整。
2. **特殊要求**: ${requirements ? '请严格遵循用户的特殊要求。' : '保持自然流畅。'}
3. **Emoji规则**: 适度使用。`
    };

    const lengthMap = {
        short: '400-600字（轻量阅读，适合种草文、快讯）',
        medium: '600-1200字（黄金篇幅，适合常规科普、深度测评）',
        long: '1200-2500字（硬核深度，适合学术盘点、专访周刊）'
    };

    const hospitalContext = getHospitalContext(topic, mode);

    // 获取更详细的医院信息
    const kb = window.hospitalKnowledgeBase ? window.hospitalKnowledgeBase.getHospitalInfo() : {};
    const t = window.hospitalTemplate || {};

    // 动态默认值逻辑
    const isEnterprise = mode === 'enterprise';
    const defaultName = isEnterprise ? '本品牌' : '本院';
    const defaultSlogan = isEnterprise ? '为您创造价值' : '守护您的健康';

    const hospitalName = t.hospitalName || kb.name || defaultName;
    const slogan = t.slogan || kb.slogan || defaultSlogan;
    const phone = t.hospitalPhone || kb.phone || '请查看官方公告';

    const templateData = {
        topic: topic,
        styleInstructions: styleInstructionsMap[style] || styleInstructionsMap['warm'],
        length: lengthMap[length] || '300-800字',
        requirements: requirements,
        hospitalContext: hospitalContext,
        hospitalName: hospitalName,
        slogan: slogan,
        hospitalPhone: phone,
        hospitalAddress: t.hospitalAddress || kb.address || '请查看下方地图定位',
        workingHours: t.workingHours || kb.workingHours || '',
        mode: mode
    };

    const template = getCurrentPromptTemplate();
    let finalPrompt = renderTemplate(template, templateData);

    // 🔥 关键修复：如果开启了自动配图，强制追加配图指令（防止用户误删模板中的指令）
    const autoImageEnabled = document.getElementById('auto-image-enabled')?.checked;
    if (autoImageEnabled) {
        finalPrompt += `\n\n## 🖼️ [System Instruction] 配图指令 (必选)\n请务必在正文的每个关键章节或转折处插入配图占位符。占位符格式严格为：\`[插入图片：中文画面描述 ||| English Search Keywords]\`。\n- 描述要具体（包含场景、光线、人物动作）。\n- 必须包含 "|||" 分隔符和英文关键词。\n- 全文至少插入 3-5 张图片。`;
    }

    return finalPrompt;
}

// 调用DeepSeek API
async function callDeepSeek(prompt, apiKey) {
    try {
        const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                model: 'deepseek-chat',
                messages: [
                    {
                        role: 'user',
                        content: prompt
                    }
                ],
                max_tokens: 4000,
                temperature: 0.7,
                stream: false
            })
        });

        if (!response.ok) {
            let errorMessage = `HTTP ${response.status}`;
            try {
                const error = await response.json();
                errorMessage = error.error?.message || error.message || errorMessage;
            } catch (e) {
                console.log('无法解析错误响应');
            }
            throw new Error(`DeepSeek API错误: ${errorMessage}`);
        }

        const data = await response.json();
        console.log('DeepSeek API调用成功');

        if (!data.choices || !data.choices[0] || !data.choices[0].message) {
            throw new Error('DeepSeek API返回数据格式异常');
        }

        return data.choices[0].message.content;
    } catch (error) {
        console.error('DeepSeek API调用详细错误:', error);

        // 提供更友好的错误信息
        if (error.message.includes('Failed to fetch')) {
            throw new Error('网络连接失败，请检查网络连接或尝试切换到本地模型');
        } else if (error.message.includes('SSL_PROTOCOL_ERROR')) {
            throw new Error('SSL连接错误，建议切换到本地Ollama模型');
        } else if (error.message.includes('401')) {
            throw new Error('API密钥无效，请检查DeepSeek API密钥是否正确');
        } else if (error.message.includes('429')) {
            throw new Error('API调用频率过高，请稍后重试');
        } else {
            throw error;
        }
    }
}

// 调用OpenAI API
async function callOpenAI(prompt, apiKey) {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`
        },
        body: JSON.stringify({
            model: 'gpt-3.5-turbo',
            messages: [
                {
                    role: 'user',
                    content: prompt
                }
            ],
            max_tokens: 4000,
            temperature: 0.7
        })
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(`OpenAI API错误: ${error.error?.message || '未知错误'}`);
    }

    const data = await response.json();
    return data.choices[0].message.content;
}

// 调用Claude API
async function callClaude(prompt, apiKey) {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'x-api-key': apiKey,
            'anthropic-version': '2023-06-01'
        },
        body: JSON.stringify({
            model: 'claude-3-sonnet-20240229',
            max_tokens: 4000,
            messages: [
                {
                    role: 'user',
                    content: prompt
                }
            ]
        })
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(`Claude API错误: ${error.error?.message || '未知错误'}`);
    }

    const data = await response.json();
    return data.content[0].text;
}

// 调用通义千问 (DashScope) API
async function callTongyi(prompt, apiKey) {
    const response = await fetch('https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`
        },
        body: JSON.stringify({
            model: 'qwen-plus',
            messages: [
                {
                    role: 'user',
                    content: prompt
                }
            ],
            max_tokens: 1500,
            temperature: 0.7
        })
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(`通义千问 API 错误: ${error.error?.message || response.statusText}`);
    }

    const data = await response.json();
    if (!data.choices || !data.choices[0] || !data.choices[0].message) {
        throw new Error('通义千问 API 返回数据格式异常');
    }
    return data.choices[0].message.content;
}

// 调用智谱清言 (BigModel) API
async function callZhipu(prompt, apiKey) {
    const response = await fetch('https://open.bigmodel.cn/api/paas/v4/chat/completions', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`
        },
        body: JSON.stringify({
            model: 'glm-4',
            messages: [
                {
                    role: 'user',
                    content: prompt
                }
            ],
            max_tokens: 4096,
            temperature: 0.7
        })
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(`智谱清言 API 错误: ${error.error?.message || response.statusText}`);
    }

    const data = await response.json();
    if (!data.choices || !data.choices[0] || !data.choices[0].message) {
        throw new Error('智谱清言 API 返回数据格式异常');
    }
    return data.choices[0].message.content;
}

// 调用本地Ollama API
async function callOllama(prompt) {
    try {
        const response = await fetch('http://localhost:11434/api/generate', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: 'llama2', // 可以根据需要更改模型
                prompt: prompt,
                stream: false
            })
        });

        if (!response.ok) {
            throw new Error('Ollama服务不可用，请确保Ollama已启动');
        }

        const data = await response.json();
        return data.response;
    } catch (error) {
        throw new Error(`本地模型调用失败: ${error.message}`);
    }
}

// 生成文章主函数
// 生成文章核心逻辑（不论是直接生成、预览还是复制都共用此逻辑）
async function generateAiContentCore(loadingMessage = '🚀 正在后台为您创作内容...') {
    // 1. 企业模式下的强制资料检查
    const mode = document.getElementById('ai-mode') ? document.getElementById('ai-mode').value : 'medical';
    // 检查模式：企业模式 或 医疗模式
    // 🔥 关键修复：生成前强制刷新配置，防止用户刚修改完配置但 window 对象未更新
    if (window.loadHospitalTemplate) {
        window.loadHospitalTemplate();
    }

    if (mode === 'enterprise' || mode === 'medical') {
        const t = window.hospitalTemplate || {};
        const kb = window.hospitalKnowledgeBase ? window.hospitalKnowledgeBase.getHospitalInfo() : {};
        const name = t.hospitalName || kb.name;

        // 如果名称为空，或者使用了默认占位符
        if (!name || name === '本院') {
            let confirmed = false;

            // 动态构建提示文案
            const isEnterprise = mode === 'enterprise';
            const modeName = isEnterprise ? '企业通用模式' : '医疗专业模式';
            const fieldName = isEnterprise ? '企业/品牌名称' : '医院名称';
            const targetName = isEnterprise ? '医院模板/企业资料管理器' : '医院模板管理器';

            const message = `检测到您正在使用"${modeName}"，但尚未配置"${fieldName}"。\n\n生成的文章将使用默认代称（"本院"），这可能不符合您的预期。\n\n点击【确定】继续生成（使用默认值）。\n点击【取消】去"${targetName}"中配置资料。`;

            confirmed = await showDialog({
                title: '大招 Markdown 编辑助手',
                content: message,
                type: 'warning',
                okText: '确定',
                cancelText: '取消'
            });

            if (!confirmed) {
                // 用户取消，关闭当前AI窗口
                if (typeof MicroModal !== 'undefined') {
                    MicroModal.close('modal-ai-writer');

                    // 延迟一点点再打开新窗口，体验更好
                    setTimeout(() => {
                        MicroModal.show('modal-hospital-manager');
                    }, 100);
                }
                return null;
            }
        }
    }

    const prompt = generatePrompt();
    if (!prompt) {
        return null;
    }

    const provider = document.getElementById('ai-provider').value;
    const apiKey = document.getElementById('ai-api-key').value;

    // 验证API密钥
    if (provider !== 'local' && !apiKey.trim()) {
        showNotification('请输入API密钥', 'error');
        return null;
    }

    // 保存API密钥
    if (provider !== 'local' && apiKey.trim()) {
        saveApiKey(provider, apiKey);
    }

    // 保存图像配置
    saveModalImageSettings();

    // 显示加载状态
    const modalContainer = document.querySelector('#modal-ai-writer .modal__container');
    if (modalContainer) {
        modalContainer.classList.add('generating');
    }

    // 显示通知
    showNotification(loadingMessage, 'info');

    try {
        let article;
        // ... API calls ...
        switch (provider) {
            case 'deepseek':
                article = await callDeepSeek(prompt, apiKey);
                break;
            case 'openai':
                article = await callOpenAI(prompt, apiKey);
                break;
            case 'claude':
                article = await callClaude(prompt, apiKey);
                break;
            case 'tongyi':
                article = await callTongyi(prompt, apiKey);
                break;
            case 'zhipu':
                article = await callZhipu(prompt, apiKey);
                break;
            case 'local':
                article = await callOllama(prompt);
                break;
            default:
                throw new Error('不支持的AI服务提供商: ' + provider);
        }

        if (!article || article.trim().length === 0) {
            throw new Error('AI返回了空内容，请重试');
        }

        // 处理文章中的图片标注
        let finalArticle = article;
        // 1. 去除 <think> 标签及其内容 (针对 DeepSeek R1 等推理模型)
        finalArticle = finalArticle.replace(/<think>[\s\S]*?<\/think>/gi, '');
        // 2. 去除可能的 "内部思考" 文本块 (如果模型不听话)
        finalArticle = finalArticle.replace(/✍️ 标题创作策略（内部思考）[\s\S]*?最终胜出标题：/gi, '');

        try {
            // 3. 处理图片
            const processedArticle = await processArticleImages(finalArticle);
            finalArticle = processedArticle;

            // 4. 应用模板 (传入当前模式) - 必须在 Markdown 转 HTML 之前，否则标题提取会失效
            if (window.generateHospitalTemplate && window.hospitalTemplate && window.hospitalTemplate.enabled) {
                const mode = document.getElementById('ai-mode') ? document.getElementById('ai-mode').value : 'medical';
                finalArticle = window.generateHospitalTemplate(finalArticle, mode);
            }

            // 5. Markdown 转 HTML
            if (typeof marked !== 'undefined') {
                finalArticle = marked.parse(finalArticle);
            }
        } catch (error) {
            console.error('内容处理失败:', error);
            showNotification('处理内容时出现异常，保留原始文本', 'info');
        }

        return finalArticle;
    } catch (error) {
        console.error('生成核心流程失败:', error);
        let errorMessage = error.message;
        if (errorMessage.includes('fetch')) {
            errorMessage = '网络连接失败，请检查网络连接后重试';
        } else if (errorMessage.includes('API')) {
            errorMessage = 'API调用失败：' + errorMessage;
        } else if (errorMessage.includes('401') || errorMessage.includes('Authentication')) {
            errorMessage = 'API密钥无效，请检查密钥是否正确';
        } else if (errorMessage.includes('429')) {
            errorMessage = 'API调用频率过高，请稍后重试';
        }
        showNotification(`❌ 生成失败: ${errorMessage}`, 'error');
        throw error; // Re-throw to let caller handle if needed
    } finally {
        // 隐藏加载状态
        if (modalContainer) {
            modalContainer.classList.remove('generating');
        }
    }
}

// 确保按钮处理函数全局可用
window.generateArticle = generateArticle;

// 插入内容到编辑器 helper
function insertContentIntoEditor(content) {
    const leftFrame = document.getElementById('leftFrame');
    if (leftFrame && leftFrame.contentWindow && leftFrame.contentWindow.setContent) {
        leftFrame.contentWindow.setContent(content);

        // 延迟一点时间后强制重新应用主题
        setTimeout(() => {
            if (window.onUpdate) {
                window.onUpdate();
            } else if (window.parent && window.parent.onUpdate) {
                window.parent.onUpdate();
            }
        }, 100);
        return true;
    } else {
        console.error('无法访问左侧编辑器');
        return false;
    }
}

// 生成文章主函数 (点击"开始灵感创作")
async function generateArticle() {
    console.log('👆 点击了生成文章按钮');
    try {
        // 保存当前提示词模板
        saveCurrentPromptTemplate();

        const content = await generateAiContentCore('🚀 正在后台为您创作内容，请稍候... (您可以关闭此窗口，生成将在后台继续)');
        if (content) {
            if (insertContentIntoEditor(content)) {
                MicroModal.close('modal-ai-writer');
                showNotification('🎉 文章生成成功！', 'success');
            } else {
                showNotification('❌ 插入编辑器失败', 'error');
            }
        } else {
            // Content generation returned null (likely due to validation or cancellation), handled inside generateAiContentCore
            console.log('⚠️ 生成内容为空或被取消');
        }
    } catch (e) {
        console.error('💥 生成按钮点击处理失败:', e);
        showNotification('操作失败: ' + e.message, 'error');
    }
}
