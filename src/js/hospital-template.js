/*
 * 医院专用模板管理系统
 * 大招科技 - AI智能写作与多平台发布工具
 */

function getDefaultHospitalTemplate() {
    return {
        enabled: false,
        hospitalName: '',
        industryType: '',
        coreBusiness: '',
        targetAudience: '',
        hospitalLogo: '',
        hospitalSlogan: '',
        hospitalAddress: '',
        hospitalPhone: '',
        hospitalWebsite: '',
        workingHours: '',
        emergencyHours: '',
        transportation: '',
        headerContent: '',
        footerContent: '',
        headerBanner: '',
        autoApplyTemplate: true
    };
}

function getHospitalTemplateStorageKey() {
    const activeId = localStorage.getItem('active_hospital_profile_id') || 'default';
    return `hospital_template_${activeId}`;
}

// 医院模板配置
let hospitalTemplate = getDefaultHospitalTemplate();

// 加载医院模板配置（严格按当前激活机构主体隔离）
function loadHospitalTemplate() {
    const activeId = localStorage.getItem('active_hospital_profile_id') || 'default';
    const profileKey = getHospitalTemplateStorageKey();
    let saved = localStorage.getItem(profileKey);
    if (!saved && activeId === 'default') {
        saved = localStorage.getItem('hospital_template');
    }

    // 每次加载必须从干净对象开始，防止残留上一个机构的字段
    hospitalTemplate = getDefaultHospitalTemplate();
    if (saved) {
        try {
            hospitalTemplate = { ...hospitalTemplate, ...JSON.parse(saved) };
        } catch (e) { /* ignore */ }
    } else if (window.hospitalKnowledgeBase && typeof window.hospitalKnowledgeBase.getHospitalInfo === 'function') {
        // 若该机构尚未单独保存过模板，从其知识库 hospitalInfo 初始化基础字段
        const info = window.hospitalKnowledgeBase.getHospitalInfo() || {};
        const profileName = window.hospitalKnowledgeBase?.profiles?.[activeId]?.name || '';
        hospitalTemplate.hospitalName = info.name || (profileName !== '默认主体' ? profileName : '');
        hospitalTemplate.industryType = info.industryType || '';
        hospitalTemplate.coreBusiness = info.coreBusiness || '';
        hospitalTemplate.targetAudience = info.targetAudience || '';
        hospitalTemplate.hospitalSlogan = info.slogan || '';
        hospitalTemplate.hospitalAddress = info.address || '';
        hospitalTemplate.hospitalPhone = info.phone || '';
        hospitalTemplate.hospitalWebsite = info.website || '';
        hospitalTemplate.workingHours = info.workingHours || '';
        hospitalTemplate.emergencyHours = info.emergencyHours || '';
        hospitalTemplate.transportation = info.transportation || '';
        hospitalTemplate.headerContent = info.headerContent || '';
        hospitalTemplate.footerContent = info.footerContent || '';
    }

    window.hospitalTemplate = hospitalTemplate; // Sync to global

    // 填充表单
    const fields = [
        'hospitalName',
        'industryType',
        'coreBusiness',
        'targetAudience',
        'hospitalSlogan',
        'hospitalAddress',
        'hospitalPhone',
        'hospitalWebsite',
        'workingHours',
        'emergencyHours',
        'transportation',
        'headerContent',
        'footerContent'
    ];

    fields.forEach((field) => {
        const element = document.getElementById(field);
        if (element) {
            element.value = hospitalTemplate[field] || '';
        }
    });

    const autoApplyElement = document.getElementById('autoApplyTemplate');
    if (autoApplyElement) {
        autoApplyElement.checked = hospitalTemplate.autoApplyTemplate !== false;
    }

    // 设置开关状态
    const toggle = document.getElementById('hospitalTemplateToggle');
    if (toggle) {
        toggle.classList.toggle('active', !!hospitalTemplate.enabled);
    }
}

// 保存医院模板配置
function saveHospitalTemplate() {
    // 获取表单数据
    const fields = [
        'hospitalName',
        'industryType',
        'coreBusiness',
        'targetAudience',
        'hospitalSlogan',
        'hospitalAddress',
        'hospitalPhone',
        'hospitalWebsite',
        'workingHours',
        'emergencyHours',
        'transportation',
        'headerContent',
        'footerContent'
    ];

    fields.forEach((field) => {
        const element = document.getElementById(field);
        if (element) {
            hospitalTemplate[field] = element.value;
        }
    });

    const autoApplyElement = document.getElementById('autoApplyTemplate');
    if (autoApplyElement) {
        hospitalTemplate.autoApplyTemplate = autoApplyElement.checked;
    }

    const toggle = document.getElementById('hospitalTemplateToggle');
    if (toggle) {
        hospitalTemplate.enabled = toggle.classList.contains('active');
    }

    // 保存到本地存储（按当前机构主体隔离）
    const activeId = localStorage.getItem('active_hospital_profile_id') || 'default';
    localStorage.setItem(getHospitalTemplateStorageKey(), JSON.stringify(hospitalTemplate));
    if (activeId === 'default') {
        localStorage.setItem('hospital_template', JSON.stringify(hospitalTemplate));
    }
    window.hospitalTemplate = hospitalTemplate; // Sync to global

    // 🔥关键修复：同步更新 KnowledgeBase 中的医院信息，确保生成模板时使用最新数据
    if (window.hospitalKnowledgeBase && typeof window.hospitalKnowledgeBase.updateKnowledgeBase === 'function') {
        window.hospitalKnowledgeBase.updateKnowledgeBase('hospitalInfo', {
            name: hospitalTemplate.hospitalName,
            industryType: hospitalTemplate.industryType,
            coreBusiness: hospitalTemplate.coreBusiness,
            targetAudience: hospitalTemplate.targetAudience,
            slogan: hospitalTemplate.hospitalSlogan,
            address: hospitalTemplate.hospitalAddress,
            phone: hospitalTemplate.hospitalPhone,
            website: hospitalTemplate.hospitalWebsite,
            workingHours: hospitalTemplate.workingHours,
            emergencyHours: hospitalTemplate.emergencyHours,
            transportation: hospitalTemplate.transportation
        });
        console.log('✅ 已同步更新 HospitalKnowledgeBase');
    }

    // 显示成功消息
    showTemplateNotification('医院模板配置已保存！', 'success');
}

/**
 * 🔥 核心增强：更新模板图片的微信缓存链接
 * 当图片在推送流程中成功上传到微信后，将其回填到模板配置中，避免重复上传。
 * @param {string} type - 'logo' 或 'banner'
 * @param {string} wechatUrl - 微信官方 qpic.cn 链接
 */
function updateTemplateImageCache(type, wechatUrl) {
    if (!wechatUrl || !wechatUrl.includes('qpic.cn')) return;

    const activeId = localStorage.getItem('active_hospital_profile_id') || 'default';
    const profileKey = getHospitalTemplateStorageKey();
    const saved = localStorage.getItem(profileKey) || (activeId === 'default' ? localStorage.getItem('hospital_template') : null);
    if (!saved) return;

    let template = JSON.parse(saved);
    const key = type === 'logo' ? 'hospitalLogo' : 'headerBanner';

    // 如果已经是一样的，或者没变化，跳过
    if (template[key] === wechatUrl) return;

    console.log(`🔄 正在同步模板 ${type} 的微信官方链接...`);
    template[key] = wechatUrl;

    // 持久化保存
    localStorage.setItem(profileKey, JSON.stringify(template));
    if (activeId === 'default') {
        localStorage.setItem('hospital_template', JSON.stringify(template));
    }
    hospitalTemplate = template;
    window.hospitalTemplate = template;

    // 如果当前页面有对应的输入框，也同步更新视觉显示
    const element = document.getElementById(key);
    if (element) {
        element.value = wechatUrl;
    }
}

// 生成标准化医院模板HTML
function generateHospitalTemplate(content = '', templateType = 'general') {
    // 每次生成前重新加载最新的配置，确保获取到最新的修改
    loadHospitalTemplate();

    const template = hospitalTemplate;
    const knowledgeBase = window.hospitalKnowledgeBase;

    if (!knowledgeBase) {
        console.warn('医院知识库未初始化，使用基础模板');
        return generateBasicTemplate(content, template);
    }

    const hospitalInfo = knowledgeBase.getHospitalInfo();
    let html = '';

    // 分离标题和正文
    const { title, body } = separateTitleAndBody(content);

    // === 1. 文章标题 ===
    if (title) {
        html += title + '\n\n';
    }

    // === 2. 医院模板头部区域（Logo、医院信息等）===
    html += generateTemplateHeader(template, hospitalInfo);

    // === 3. 文章正文内容 ===
    if (body) {
        html += body + '\n\n';
    }

    // === 4. 固定底部区域 ===
    html += generateTemplateFooter(template, hospitalInfo, templateType);

    return html;
}

// 分离标题和正文
function separateTitleAndBody(content) {
    if (!content || !content.trim()) {
        return { title: '', body: '' };
    }

    // 匹配第一个标题（# 或 ##）
    const lines = content.split('\n');
    let titleIndex = -1;
    let title = '';

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        if (line.startsWith('#')) {
            title = lines[i]; // 保留原始格式（包括空格）
            titleIndex = i;
            break;
        }
    }

    if (titleIndex === -1) {
        // 没有找到标题，全部作为正文
        return { title: '', body: content };
    }

    // 分离正文（标题后的所有内容）
    const bodyLines = lines.slice(titleIndex + 1);
    const body = bodyLines.join('\n').trim();

    return { title, body };
}

// 生成模板头部
function generateTemplateHeader(template, hospitalInfo) {
    let headerHtml = '';

    // 头部横幅图片
    if (template.headerBanner) {
        headerHtml += `![医院横幅](${template.headerBanner})\n\n`;
    }

    // 头部自定义内容（支持文字、图片等）
    if (template.headerContent) {
        headerHtml += template.headerContent + '\n\n';
    } else {
        // 默认头部内容
        // 仅当只有 Logo 或 名称 存在时才生成容器
        if (template.hospitalLogo || template.hospitalName || template.hospitalSlogan) {
            headerHtml += `<div style="text-align: center; padding: 20px 0; margin-bottom: 30px;">\n`;

            if (template.hospitalLogo) {
                // 如果有名称，用名称做 alt，否则由 Logo 自己决定
                headerHtml += `![${template.hospitalName || 'Logo'}](${template.hospitalLogo})\n\n`;
            }

            if (template.hospitalName) {
                headerHtml += `# ${template.hospitalName}\n`;
            }

            if (template.hospitalSlogan) {
                headerHtml += `*${template.hospitalSlogan}*\n\n`;
            }

            headerHtml += `</div>\n\n`;
        }
    }

    return headerHtml;
}

// 生成内容区域
function generateContentArea(content) {
    if (content) {
        return content + '\n\n';
    } else {
        // 默认内容
        return `## 文章标题\n\n在此处编写您的文章内容...\n\n`;
    }
}

// 注：知识库相关信息已简化，通用模板不再包含科室特定信息

// 生成顶部横幅图 Markdown（仅在开启自动模板且配置了 headerBanner 时返回）
function buildHeaderBannerMarkdown() {
    if (typeof loadHospitalTemplate === 'function') {
        loadHospitalTemplate();
    }
    const t = hospitalTemplate || {};
    if (t.autoApplyTemplate === false) return '';
    const banner = (t.headerBanner || '').trim();
    if (!banner) return '';
    const alt = (t.hospitalName || '机构横幅').trim();
    return `![${alt}](${banner})\n\n`;
}

// 生成紧凑固定 4 项机构信息底卡（机构名称、营业/门诊时间、联系方式、地点）
function buildCompactOrgFooterMarkdown(mode = 'medical') {
    if (typeof loadHospitalTemplate === 'function') {
        loadHospitalTemplate();
    }
    const kbInfo = (window.hospitalKnowledgeBase && window.hospitalKnowledgeBase.data && window.hospitalKnowledgeBase.data.basicInfo) || {};
    const t = hospitalTemplate || {};

    const customFooter = (t.footerContent || kbInfo.footerContent || '').trim();
    if (customFooter) {
        return `\n\n---\n\n${customFooter}\n`;
    }

    const name = (t.hospitalName || kbInfo.name || '').trim();
    const hours = (t.workingHours || kbInfo.workingHours || '').trim();
    const phone = (t.hospitalPhone || kbInfo.phone || '').trim();
    const address = (t.hospitalAddress || kbInfo.address || '').trim();

    // 至少有一项实质联系/时间/地点信息才输出底卡，避免只有空机构名
    if (!hours && !phone && !address) {
        return '';
    }

    const isEnterprise =
        mode === 'enterprise' ||
        (name && !name.includes('院') && !name.includes('医') && !name.includes('诊所'));

    const lines = [];
    if (name) lines.push(`名称：${name}`);
    if (hours) lines.push(`${isEnterprise ? '营业时间' : '门诊时间'}：${hours}`);
    if (phone) lines.push(`联系方式：${phone}`);
    if (address) lines.push(`地点：${address}`);

    return `\n\n:::orgcard\n${lines.join('\n')}\n:::\n`;
}

// 生成模板底部
function generateTemplateFooter(template, hospitalInfo, templateType) {
    const kbInfo = hospitalInfo || (window.hospitalKnowledgeBase && window.hospitalKnowledgeBase.data && window.hospitalKnowledgeBase.data.basicInfo) || {};
    const customFooter = (template.footerContent || '').trim();

    if (customFooter) {
        return `---\n\n${customFooter}\n\n`;
    }

    const name = (template.hospitalName || kbInfo.name || '').trim();
    const hours = (template.workingHours || kbInfo.workingHours || '').trim();
    const phone = (template.hospitalPhone || kbInfo.phone || '').trim();
    const address = (template.hospitalAddress || kbInfo.address || '').trim();

    if (!hours && !phone && !address) {
        return '';
    }

    const isEnterprise =
        templateType === 'enterprise' ||
        (name && !name.includes('院') && !name.includes('医') && !name.includes('诊所'));

    const lines = [];
    if (name) lines.push(`名称：${name}`);
    if (hours) lines.push(`${isEnterprise ? '营业时间' : '门诊时间'}：${hours}`);
    if (phone) lines.push(`联系方式：${phone}`);
    if (address) lines.push(`地点：${address}`);

    return `:::orgcard\n${lines.join('\n')}\n:::\n\n`;
}

// 应用医院模板到编辑器
function applyHospitalTemplate(content = '') {
    if (!hospitalTemplate.enabled) {
        return content;
    }

    const templateContent = generateHospitalTemplate(content);

    // 插入到编辑器
    const leftFrame = document.getElementById('leftFrame');
    if (leftFrame && leftFrame.contentWindow && leftFrame.contentWindow.setContent) {
        leftFrame.contentWindow.setContent(templateContent);
    }

    return templateContent;
}

// 从设置页面应用医院模板
function applyHospitalTemplateFromSettings() {
    // 先保存当前配置
    saveHospitalTemplate();

    // 尝试获取主窗口的编辑器内容
    let currentContent = '';
    let success = false;

    try {
        // 方法1: 尝试访问父窗口或opener窗口
        const parentWindow = window.opener || window.parent;
        if (parentWindow && parentWindow !== window && parentWindow.document) {
            const leftFrame = parentWindow.document.getElementById('leftFrame');
            if (leftFrame && leftFrame.contentWindow) {
                // 获取当前内容
                if (leftFrame.contentWindow.getContent) {
                    currentContent = leftFrame.contentWindow.getContent();
                }

                // 应用模板
                const templateContent = generateHospitalTemplate(currentContent, 'general');
                if (leftFrame.contentWindow.setContent) {
                    leftFrame.contentWindow.setContent(templateContent);
                    showTemplateNotification('医院模板已成功应用到主编辑器！', 'success');
                    success = true;
                }
            }
        }

        // 方法2: 尝试通过localStorage通信
        if (!success) {
            const templateContent = generateHospitalTemplate(
                currentContent || '## 文章标题\n\n请在此处编写您的文章内容...',
                'general'
            );

            // 将模板内容保存到localStorage，供主窗口读取
            localStorage.setItem('hospital_template_content', templateContent);
            localStorage.setItem('hospital_template_apply_time', Date.now().toString());

            // 尝试触发主窗口的事件
            if (window.opener) {
                window.opener.postMessage(
                    {
                        type: 'APPLY_HOSPITAL_TEMPLATE',
                        content: templateContent
                    },
                    '*'
                );
            }

            showTemplateNotification('模板已准备就绪！请在主编辑器中刷新或重新打开文档', 'success');
            success = true;
        }
    } catch (error) {
        console.warn('模板应用过程中出现错误:', error);
    }

    // 如果所有方法都失败，提供手动复制选项
    if (!success) {
        const templateContent = generateHospitalTemplate('## 文章标题\n\n请在此处编写您的文章内容...', 'general');

        // 显示复制对话框
        showTemplateCopyDialog(templateContent);
    }
}

/**
 * 代理内容中的微信图片 URL
 * @param {string} content - 包含图片的 Markdown 内容
 * @returns {Promise<string>} 代理后的内容
 */
async function proxyWeChatImagesInContent(content) {
    // 匹配 Markdown 图片语法: ![alt](url)
    const imageRegex = /!\[([^\]]*)\]\(([^)]+)\)/g;
    const matches = [];
    let match;

    // 收集所有图片 URL
    while ((match = imageRegex.exec(content)) !== null) {
        matches.push({
            full: match[0],
            alt: match[1],
            url: match[2]
        });
    }

    // 代理所有微信图片
    for (const imageMatch of matches) {
        if (imageMatch.url.includes('.qpic.cn')) {
            try {
                // 使用 utils.js 中的代理函数
                const proxiedUrl = await getProxiedImageUrl(imageMatch.url);
                const newImageTag = `![${imageMatch.alt}](${proxiedUrl})`;
                content = content.replace(imageMatch.full, newImageTag);
            } catch (error) {
                console.error('代理图片失败:', imageMatch.url, error);
            }
        }
    }

    return content;
}

// 预览医院模板
async function previewHospitalTemplate() {
    // 先保存当前配置
    saveHospitalTemplate();

    // 生成预览内容
    let previewContent = generateHospitalTemplate(`## 示例文章标题

这是一个示例文章内容，展示医院模板的效果。

### 主要内容

- 专业的医疗服务
- 先进的医疗设备  
- 经验丰富的医疗团队
- 温馨的就诊环境

### 服务特色

我们致力于为每一位患者提供最优质的医疗服务，采用国际先进的诊疗技术和设备，确保诊断的准确性和治疗的有效性。

**温馨提示：** 如需预约挂号或咨询，请通过以下方式联系我们。`);

    // 代理微信图片 URL
    previewContent = await proxyWeChatImagesInContent(previewContent);

    // 在新窗口中显示预览
    const previewWindow = window.open('', '_blank', 'width=800,height=600,scrollbars=yes');
    previewWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <title>医院模板预览</title>
            <style>
                body { 
                    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                    max-width: 800px; 
                    margin: 0 auto; 
                    padding: 20px; 
                    line-height: 1.6;
                }
                h1, h2, h3 { color: #1f2937; }
                .hospital-header img { border-radius: 8px; }
                .hospital-footer { border: 1px solid #e5e7eb; }
                a { color: #3b82f6; }
            </style>
        </head>
        <body>
            <div style="text-align: right; margin-bottom: 20px;">
                <button onclick="window.close()" style="padding: 8px 16px; background: #6b7280; color: white; border: none; border-radius: 4px; cursor: pointer;">关闭预览</button>
            </div>
            ${previewContent
            .replace(/\n/g, '<br>')
            .replace(/## (.*?)<br>/g, '<h2>$1</h2>')
            .replace(/### (.*?)<br>/g, '<h3>$1</h3>')}
        </body>
        </html>
    `);
    previewWindow.document.close();
}

// 上传医院Logo
async function uploadHospitalLogo() {
    try {
        // 这里可以集成现有的图片上传功能
        const file = await selectImageFile();
        if (file) {
            const url = await uploadImage(file);
            document.getElementById('hospitalLogo').value = url;
            showTemplateNotification('Logo上传成功！', 'success');
        }
    } catch (error) {
        showTemplateNotification('Logo上传失败：' + error.message, 'error');
    }
}

// 上传头部横幅
async function uploadHeaderBanner() {
    try {
        const file = await selectImageFile();
        if (file) {
            const url = await uploadImage(file);
            document.getElementById('headerBanner').value = url;
            showTemplateNotification('横幅上传成功！', 'success');
        }
    } catch (error) {
        showTemplateNotification('横幅上传失败：' + error.message, 'error');
    }
}

// 选择图片文件
function selectImageFile() {
    return new Promise((resolve, reject) => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'image/*';
        input.onchange = (e) => {
            const file = e.target.files[0];
            if (file) {
                resolve(file);
            } else {
                reject(new Error('未选择文件'));
            }
        };
        input.click();
    });
}

// 上传图片（使用现有的上传功能）
async function uploadImage(file) {
    // 这里集成现有的图片上传逻辑
    const uploader = new Uploader();
    const result = await uploader.uploadImage(file);
    // 适配对象返回格式 {url, mediaId} 或 字符串返回格式 url
    return typeof result === 'object' && result.url ? result.url : result;
}

// 显示模板通知
function showTemplateNotification(message, type = 'info') {
    // 复用现有的通知系统
    if (typeof showNotification === 'function') {
        showNotification(message, type);
    } else {
        // eslint-disable-next-line no-alert
        showNotification(message, 'info');
    }
}

// 初始化医院模板
function initHospitalTemplate() {
    // 加载配置
    loadHospitalTemplate();

    // 设置开关事件
    const toggle = document.getElementById('hospitalTemplateToggle');
    if (toggle) {
        toggle.addEventListener('click', function () {
            this.classList.toggle('active');
            hospitalTemplate.enabled = this.classList.contains('active');
        });
    }
}

// 注：已移除科室特定的知识库区域生成函数，简化为通用模板

// 生成基础模板（当知识库不可用时）
function generateBasicTemplate(content, template = {}) {
    let html = '';

    // 基础头部
    if (template.headerContent) {
        html += template.headerContent + '\n\n';
    } else {
        html += `# ${template.hospitalName || '医院名称'}\n`;
        if (template.hospitalSlogan) {
            html += `*${template.hospitalSlogan}*\n\n`;
        }
    }

    // 内容
    html += content || '## 文章标题\n\n您的文章内容将显示在这里...\n\n';

    // 基础底部
    html += '---\n\n';
    if (template.footerContent) {
        html += template.footerContent + '\n\n';
    } else {
        html += '### 联系我们\n\n';
        if (template.hospitalAddress) {
            html += `**地址：** ${template.hospitalAddress}\n\n`;
        }
        if (template.hospitalPhone) {
            html += `**电话：** ${template.hospitalPhone}\n\n`;
        }
    }

    return html;
}

// 智能模板选择（简化版，只返回通用模板）
function selectTemplateByContent(content) {
    return 'general';
}

// 页面加载完成后初始化
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initHospitalTemplate);
} else {
    initHospitalTemplate();
}

// 显示模板复制对话框 (Refactored to use MicroModal)
function showTemplateCopyDialog(templateContent) {
    const modalId = 'modal-template-copy';
    const textareaId = 'template-copy-textarea';
    const copyBtnId = 'btn-copy-template';

    // check if MicroModal is available
    if (typeof MicroModal === 'undefined' || !document.getElementById(modalId)) {
        console.warn('MicroModal or modal element not found, falling back to alert');
        // Fallback for environments without the modal structure
        const modal = document.createElement('div');
        modal.style.cssText = `position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.5); display: flex; justify-content: center; align-items: center; z-index: 10000;`;
        modal.innerHTML = `<div style="background: white; padding: 20px; border-radius: 8px; width: 80%; max-width: 600px; display: flex; flex-direction: column; gap: 10px;">
            <h3>模板已生成</h3>
            <textarea style="width: 100%; height: 200px; padding: 10px;">${templateContent}</textarea>
            <div style="text-align: right; gap: 10px; display: flex; justify-content: flex-end;">
                <button onclick="this.closest('div').parentElement.parentElement.remove()" style="padding: 5px 15px;">关闭</button>
            </div>
        </div>`;
        document.body.appendChild(modal);
        return;
    }

    // Populate content
    const textarea = document.getElementById(textareaId);
    if (textarea) textarea.value = templateContent;

    // Setup copy button
    const copyBtn = document.getElementById(copyBtnId);
    if (copyBtn) {
        // Prevent multiple listeners
        const newBtn = copyBtn.cloneNode(true);
        copyBtn.parentNode.replaceChild(newBtn, copyBtn);
        newBtn.addEventListener('click', () => {
            copyTemplateContent(templateContent);
            // Optionally close modal after copy? Let's keep it open for manual review.
        });
    }

    // Show modal
    try {
        MicroModal.show(modalId);
    } catch (e) {
        console.error('Failed to show modal:', e);
    }
}

// 复制模板内容
function copyTemplateContent(content) {
    if (!content) {
        const textarea = document.getElementById('template-copy-textarea');
        if (textarea) content = textarea.value;
    }

    navigator.clipboard
        .writeText(content)
        .then(() => {
            showTemplateNotification('✅ 模板内容已复制到剪贴板！', 'success');
        })
        .catch(() => {
            // 备用方案
            const textArea = document.createElement('textarea');
            textArea.value = content;
            document.body.appendChild(textArea);
            textArea.select();
            document.execCommand('copy');
            document.body.removeChild(textArea);
            showTemplateNotification('✅ 模板内容已复制到剪贴板！', 'success');
        });
}

// 关闭模板复制对话框
function closeTemplateCopyDialog() {
    if (typeof MicroModal !== 'undefined') {
        MicroModal.close('modal-template-copy');
    }
}

// 导出函数供其他模块使用
window.generateHospitalTemplate = generateHospitalTemplate;
window.applyHospitalTemplate = applyHospitalTemplate;
window.buildCompactOrgFooterMarkdown = buildCompactOrgFooterMarkdown;
window.buildHeaderBannerMarkdown = buildHeaderBannerMarkdown;
window.selectTemplateByContent = selectTemplateByContent;
window.showTemplateCopyDialog = showTemplateCopyDialog;
window.copyTemplateContent = copyTemplateContent;
window.copyTemplateContent = copyTemplateContent;
window.closeTemplateCopyDialog = closeTemplateCopyDialog;
window.loadHospitalTemplate = loadHospitalTemplate;
window.updateTemplateImageCache = updateTemplateImageCache;
window.hospitalTemplate = hospitalTemplate; // Initial export

if (typeof window !== 'undefined') {
    window.addEventListener('hospital_profile_changed', () => {
        loadHospitalTemplate();
    });
}
