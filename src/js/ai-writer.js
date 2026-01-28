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

const defaultPromptTemplate = `你是一位拥有10年经验的医疗新媒体主编，深谙"爆款逻辑"和"用户心理"。你的目标是为{{hospitalName}}撰写一篇高点击、高转化、专业得体且极具排版审美的公众号文章。

## 🏥 创作背景
- **医院名称**: {{hospitalName}}
- **核心理念**: {{slogan}}
- **文章主题**: {{topic}}
- **目标受众**: 关注健康的普通大众、潜在患者
- **预设篇幅**: {{length}}

## 🎭 文案风格与语气设定
{{styleInstructions}}

## 📢 用户指令/素材输入
{{requirements}}
*(Instruction: If the above content contains raw text/drafts, treat it as source material to be rewritten/polished. If it contains specific instructions, strictly follow them.)*

## 🔥 "网感"强化指南
1. **黄金3秒法则**: 开头必须立刻抓住读者注意力（用痛点、悬念、数据或共鸣故事）。
2. **情绪价值**: 这种病很痛苦，我懂你 -> 别怕，有科学方法 -> 我们能帮你。
3. **视觉风格**: **保持版面干净、专业**。段落不超过4行，重点信息加粗，避免大段文字堆砌。

## 🖼️ 配图指令
请在正文适当位置插入配图占位符，格式为：\`[插入图片：中文画面描述 ||| English Search Keywords]\`。
例如：\`[插入图片：医生正在为患者听诊，特写镜头，光线柔和 ||| Doctor checking patient, close up, warm lighting]\`。
*(注意：请务必提供 '|||' 分隔的英文关键词，这对于搜索真实图片至关重要)*

## ✍️ 标题创作策略 (内部思考)
请在后台构思5个不同维度的爆款标题（悬念式、痛点式、反差式、福利式、数字式），**以"资深主编"的视角批判每一个标题的优缺点，剔除那些有标题党嫌疑或不够吸引人的**，最终只输出**唯一胜出**的那个标题。

## 🧩 内容结构选择
请根据主题自动选择最合适的结构：

### A. 科普转化类 (适合疾病介绍/技术推广)
1. **场景唤醒**: 描述患者生活中的真实困扰/症状（"你是不是经常..."）。
2. **深度解析**: 用大白话解释病因，粉碎谣言。
3. **解决方案**: 引出科学治疗方案。**重要：若知识库中有本院具体技术/专家，请自然植入；若无相关资料，请务必使用占位符 [此处插入本院特色技术]，严禁瞎编！**
4. **信任背书**: 引用数据、案例或名医观点。
5. **行动指引**: 引导预约/咨询。

### B. 患者案例类 (适合展示疗效)
1. **接诊现场**: 还原患者刚来时的痛苦/焦虑状态。
2. **抽丝剥茧**: 医生如何发现隐蔽病因（体现专业度）。
3. **治疗过程**: 描述治疗的关键时刻（体现技术优势/人文关怀）。
4. **完美蜕变**: 康复后的生活改变。
5. **医生寄语**: 针对此类人群的健康建议 + 预约方式。

### C. 通知公告类 (适合活动/放假)
1. **省流版**: 时间、地点、核心福利/变动（放在最前）。
2. **详细解读**: 具体规则或安排。
3. **常见问答**: 解决读者疑虑。

## ⚠️ 写作红线 (Strict Rules)
1. **合规性**: 严禁使用"第一"、"根治"、"包治百病"等违禁词。
2. **真实性**: 基于{{hospitalName}}的实际情况创作，**不要编造不存在的科室或设备**。
3. **引导转化**: 文末必须包含标准的预约引导文案。

## 📝 你的任务
1. **精选标题**: 只输出一个最能吸引点击且得体的标题（Markdown H1格式）。
2. **撰写正文**: 紧接标题输出完整的Markdown正文。
   - **排版增强要求**:
     - **关键要求**: 正文中所有的主要章节标题（如"核心观点"、"深度解析"等）**必须使用二级标题 (## )**。
     - **层级细节**: 二级标题下的子版块，请使用 **三级标题 (### )**，这在部分主题中有精美的图标修饰。
     - **高亮重点**: 关键的医学名词、短语或需要视觉突出的词，请使用 \`反引号包裹\` (如 \`胰岛素\`)，这会产生漂亮的**胶囊高亮背景**。
     - **引用样式**: 对于"医生寄语"、"温馨提示"、"核心结论"，请务必使用 **引用块 (> )**，这会触发卡片式背景。
     - **金句独立**: 文章中的核心结论、颠覆性观点或情感金句，**必须单独成段并加粗**，形成强烈的视觉锚点。
     - **清晰列表**: 步骤或要点请使用无序列表 (-) 或有序列表 (1.)。

---
{{#if showFooter}}
**正文结尾必须包含：**
> **温馨提示**：本文仅为健康科普，不能替代专业诊疗意见。

**🏥 {{hospitalName}}**<br>
📞 咨询电话：{{hospitalPhone}}<br>
📍 医院地址：{{hospitalAddress}}<br>
{{#if workingHours}}⏰ 门诊时间：{{workingHours}}<br>{{/if}}

*(Note: Please output the <br> tags exactly as shown to ensure correct line breaks)*
{{/if}}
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
        const currentProvider = providerEl ? providerEl.value : (settings.provider || 'unsplash');
        keyEl.value = settings[currentProvider === 'dashscope' ? 'dashscopeKey' : 'unsplashKey'] || '';
    }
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
    const templateTextarea = document.getElementById('ai-prompt-template');
    if (templateTextarea) {
        templateTextarea.value = template;
    }
}

// 保存当前提示词模板
function saveCurrentPromptTemplate() {
    const templateTextarea = document.getElementById('ai-prompt-template');
    if (templateTextarea) {
        savePromptTemplate(templateTextarea.value);
        showNotification('提示词模板已保存', 'success');
    }
}

// 重置提示词模板
function resetPromptTemplate() {
    // eslint-disable-next-line no-alert
    if (confirm('确定要恢复默认提示词模板吗？这将覆盖当前的自定义模板。')) {
        const templateTextarea = document.getElementById('ai-prompt-template');
        if (templateTextarea) {
            templateTextarea.value = defaultPromptTemplate;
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
        previewDiv.textContent = `预览生成失败: ${error.message}`;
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
            const key = `ai_api_key_${provider}`;
            localStorage.setItem(key, apiKey.trim());

            // 同时保存到备用位置
            const backupKey = `${key}_backup_${Date.now()}`;
            localStorage.setItem(backupKey, apiKey.trim());

            // 清理旧的备份（只保留最新的3个）
            const allKeys = Object.keys(localStorage);
            const backupKeys = allKeys
                .filter((k) => k.startsWith(`${key}_backup_`))
                .sort()
                .reverse();

            if (backupKeys.length > 3) {
                backupKeys.slice(3).forEach((k) => localStorage.removeItem(k));
            }
        } catch (error) {
            console.error(`保存${provider} API密钥失败:`, error);
        }
    }
}

// 加载保存的API密钥
function loadSavedApiKey() {
    const provider = document.getElementById('ai-provider').value;
    const apiKeyInput = document.getElementById('ai-api-key');

    try {
        let savedKey = localStorage.getItem(`ai_api_key_${provider}`);

        // 如果主密钥不存在，尝试从备份中恢复
        if (!savedKey) {
            const allKeys = Object.keys(localStorage);
            const backupKeys = allKeys
                .filter((key) => key.startsWith(`ai_api_key_${provider}_backup_`))
                .sort()
                .reverse();

            if (backupKeys.length > 0) {
                savedKey = localStorage.getItem(backupKeys[0]);
                if (savedKey) {
                    // 恢复主密钥
                    localStorage.setItem(`ai_api_key_${provider}`, savedKey);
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
        console.error(`加载${provider} API密钥失败:`, error);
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
    localStorage.removeItem(`ai_api_key_${provider}`);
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
        showNotification(`API测试失败: ${error.message}`, 'error');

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

    // 并行处理所有图片，提高速度
    const imagePromises = matches.map(async (match, i) => {
        const fullMatch = match[0];
        const rawDescription = match[1];

        // 分割中文描述和英文关键词
        const parts = rawDescription.split('|||');
        const displayDesc = parts[0].trim(); // 用于显示的中文 Alt 文本
        const searchKeyword = parts.length > 1 ? parts[1].trim() : displayDesc; // 用于搜索的关键词

        try {

            // 优先使用 SmartImageGenerator (如果可用)
            let imageUrl;
            if (window.smartImageGenerator) {
                // 传入 searchKeyword 作为第三个参数
                imageUrl = await window.smartImageGenerator.getRelatedImage(displayDesc, i, searchKeyword);
            } else {
                // 兜底：直接使用 Unsplash 处理器 (确保使用了全局的、增强版的搜索逻辑)
                const globalSearch = window.getRelatedImage || getRelatedImage;
                imageUrl = await globalSearch(searchKeyword, usedImageUrls, i);
            }

            if (imageUrl) {
                usedImageUrls.add(imageUrl); // 记录已使用的图片URL
                return {
                    fullMatch,
                    replacement: `![${displayDesc}](${imageUrl})`,
                    success: true
                };
            } else {
                // 如果 Unsplash 和 AI 都没找到，产生描述性的占位图而不是红叉
                const placeholder = window.smartImageGenerator ?
                    window.smartImageGenerator.generateSmartPlaceholder(displayDesc, i) :
                    `https://placehold.co/800x400/e2e8f0/64748b?text=${encodeURIComponent(displayDesc.substring(0, 10))}`;

                return {
                    fullMatch,
                    replacement: `![${displayDesc}](${placeholder})`,
                    success: false
                };
            }
        } catch (error) {
            console.error(`💥 获取图片失败：${displayDesc}`, error);
            // 产生一个带错误提示的占位图
            return {
                fullMatch,
                replacement: `![${displayDesc}](# "图片获取失败: ${error.message}")`,
                success: false
            };
        }
    });

    // 等待所有图片处理完成
    const imageResults = await Promise.all(imagePromises);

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
function clearUnsplashApiKey() {
    const apiKeyInput = document.getElementById('modal-ai-image-key');

    // eslint-disable-next-line no-alert
    if (confirm('确定要清除当前保存的图像 API 密钥吗？')) {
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
        肝脏: 'liver medical anatomy, Asian',
        肾脏: 'kidney medical anatomy, Asian',
        胃: 'stomach medical anatomy, Asian',
        血压: 'blood pressure measurement, Asian Chinese',
        糖尿病: 'diabetes medical care, Asian Chinese',
        高血压: 'hypertension medical, Asian Chinese',
        感冒: 'cold flu medical, Asian Chinese',
        发烧: 'fever thermometer medical, Asian Chinese',
        咳嗽: 'cough medical symptoms, Asian Chinese',
        头痛: 'headache medical pain, Asian Chinese',
        体检: 'medical checkup examination, Asian Chinese',
        手术: 'surgery medical operation, Asian Chinese',
        药物: 'medicine pills medical, Asian Chinese',
        疫苗: 'vaccine medical injection, Asian Chinese',
        运动: 'exercise fitness health, Asian Chinese',
        饮食: 'healthy food nutrition, Asian Chinese',
        睡眠: 'sleep health wellness, Asian Chinese',
        医生: 'doctor medical professional, Asian Chinese',
        护士: 'nurse medical care, Asian Chinese',
        医院: 'hospital medical building, Asian Chinese',
        急救: 'emergency medical care, Asian Chinese',
        康复: 'rehabilitation medical therapy, Asian Chinese'
    };

    for (const [keyword, englishTerm] of Object.entries(medicalKeywords)) {
        if (description.includes(keyword)) {
            return englishTerm;
        }
    }
    return 'medical health, Asian Chinese'; // 默认通用关键词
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
    const savedTemplate = localStorage.getItem('ai_prompt_template');
    return savedTemplate || defaultPromptTemplate;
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
        const keywords = topic.split(/[/#\s,，.。]/).filter(k => k.length >= 2);

        // 查找匹配的文档
        const matchedDocs = docs.filter(doc => {
            const searchField = (doc.title + doc.content).toLowerCase();
            return keywords.some(k => searchField.includes(k.toLowerCase()));
        });

        // 挑选前 2 篇最相关的（限制 Token 消耗）
        matchedDocs.slice(0, 2).forEach(doc => {
            relatedContent += `\n--- 知识库参考: 《${doc.title}》 ---\n${doc.content.substring(0, 800)}\n`;
        });
    } catch (e) {
        console.error('知识库检索失败:', e);
    }
    return relatedContent;
}

// 获取医院相关背景信息
function getHospitalContext(topic = '') {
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

    if (name) {
        context += `[基础资料] 医院名: ${name} | 电话: ${phone} | 地址: ${addr}\n`;
    }

    // 3. 动态检索知识库（简介、服务、产品等）
    const extraKnowledge = getRelatedKnowledgeBlocks(topic);
    if (extraKnowledge) {
        context += `\n[业务资料库] ${extraKnowledge}\n`;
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
    let season = (month >= 3 && month <= 5) ? '春季' : (month >= 6 && month <= 8) ? '夏季' : (month >= 9 && month <= 11) ? '秋季' : '冬季';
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

    // 升级版风格指令库 (V2.0)
    const styleInstructionsMap = {
        professional: `
1. **语气基调**: 权威、严谨、客观。像一位资深三甲主任医师。
2. **用词规范**: 使用正式医学术语，拒绝网络烂梗，拒绝情绪化表达。
3. **Emoji规则**: **严禁使用任何Emoji图标**，保持绝对的专业严肃感。
4. **互动方式**: 保持适当距离感，重在输出硬核知识和专业价值，不要讨好读者。`,

        warm: `
1. **语气基调**: 温暖、亲切、共情。像一位住在隔壁的热心医生朋友。
2. **用词规范**: 通俗易懂，多用"这种痛我懂"、"别怕"、"我们"等拉近距离的词汇。
3. **Emoji规则**: 允许适量使用温暖的Emoji (如 💛, 🌿, 💪, 🍵)，但不要滥用（每段不超过1个）。
4. **互动方式**: 把读者当朋友谈心，拒绝高高在上的说教，多给予安慰和鼓励。`,

        energetic: `
1. **语气基调**: 生动、活泼、有趣。像一位懂年轻人的"网红医生"。
2. **用词规范**: 语言轻快简练，可以使用适度的网络热词（如"破防"、"避坑"），拒绝枯燥的长篇大论。
3. **Emoji规则**: **强烈建议使用丰富的Emoji** 来调节阅读节奏（如 🚨, 💡, 🔥, 👇），使其更有视觉冲击力。
4. **互动方式**: 多用反问句、感叹句，像和闺蜜/兄弟聊天一样自然。`,

        xiaohongshu: `
1. **语气基调**: 强烈的"种草/避坑"风格 (KOC视角)。必须使用第一人称 "我"。
2. **用词规范**: 这里的规则是"语不惊人死不休"。多用感叹号！多用 "家人们"、"绝绝子"、"真心推荐"、"避雷"。
3. **Emoji规则**: **Emoji 浓度要高**！每句话结尾最好都带一个。
4. **排版特征**: 必须使用大量的 Tag 标签 (如 #避坑指南 #医疗科普)。段落极短（1-2行一段）。`,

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

    const hospitalContext = getHospitalContext(topic);

    // 获取更详细的医院信息
    const kb = window.hospitalKnowledgeBase ? window.hospitalKnowledgeBase.getHospitalInfo() : {};
    const t = window.hospitalTemplate || {};
    const hospitalName = t.hospitalName || kb.name || '本院';
    const slogan = t.slogan || kb.slogan || '守护您的健康';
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
        mode: mode,
        showFooter: document.getElementById('include-footer-enabled')?.checked ?? true
    };

    const template = getCurrentPromptTemplate();
    return renderTemplate(template, templateData);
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
            'Authorization': `Bearer ${apiKey}`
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
            'Authorization': `Bearer ${apiKey}`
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
        try {
            const processedArticle = await processArticleImages(article);
            finalArticle = processedArticle;
        } catch (imageError) {
            console.error('图片处理失败，降级为纯文本:', imageError);
            showNotification('图片配图服务异常，仅生成文本内容', 'info');
        }

        // 应用医院模板
        if (window.generateHospitalTemplate && window.hospitalTemplate && window.hospitalTemplate.enabled) {
            finalArticle = window.generateHospitalTemplate(finalArticle, 'general');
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
    try {
        const content = await generateAiContentCore('🚀 正在后台为您创作内容，请稍候... (您可以关闭此窗口，生成将在后台继续)');
        if (content) {
            if (insertContentIntoEditor(content)) {
                MicroModal.close('modal-ai-writer');
                showNotification('🎉 文章生成成功！', 'success');
            } else {
                showNotification('❌ 插入编辑器失败', 'error');
            }
        }
    } catch (e) {
        // Error already handled in core
    }
}

// 显示通知消息
function showNotification(message, type = 'info') {
    // 创建通知元素
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.textContent = message;

    // 添加样式
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 12px 20px;
        border-radius: 6px;
        color: white;
        font-weight: 500;
        z-index: 10000;
        animation: slideIn 0.3s ease-out;
    `;

    // 根据类型设置颜色
    switch (type) {
        case 'success':
            notification.style.backgroundColor = '#10b981';
            break;
        case 'error':
            notification.style.backgroundColor = '#ef4444';
            break;
        default:
            notification.style.backgroundColor = '#3b82f6';
    }

    // 添加动画
    const style = document.createElement('style');
    style.textContent = `
        @keyframes slideIn {
            from {
                transform: translateX(100%);
                opacity: 0;
            }
            to {
                transform: translateX(0);
                opacity: 1;
            }
        }
    `;
    document.head.appendChild(style);

    // 添加到页面
    document.body.appendChild(notification);

    // 3秒后自动移除
    setTimeout(() => {
        notification.style.animation = 'slideIn 0.3s ease-out reverse';
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 300);
    }, 3000);
}