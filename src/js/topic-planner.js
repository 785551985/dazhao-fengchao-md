/*
 * 机构专属选题池（极简版）
 * 按机构主体 (active_hospital_profile_id) 隔离存储，抽样机构知识库切片与季节锚点，生成不重样通用选题（一鱼多吃适配各平台）
 */

(function () {
    let currentPlannerFilter = 'all';
    let currentPlannerChannel = 'article'; // 'article' (长文选题) | 'card' (贴图轻选题)
    let isPlannerGenerating = false;

    function getCurrentComposerChannel() {
        const activeTile = document.querySelector('#modal-ai-writer .platform-item.active');
        const plat = activeTile?.getAttribute('data-platform') || 'gzh';
        return ['xhs', 'xiaolvshu', 'douyin'].includes(plat) ? 'card' : 'article';
    }

    function normalizePlanChannel(item) {
        return item && item.channel === 'card' ? 'card' : 'article';
    }

    function getActiveProfileId() {
        return localStorage.getItem('active_hospital_profile_id') || 'default';
    }

    function getPlanStorageKey(profileId) {
        return `ai_topic_plans_${profileId || getActiveProfileId()}`;
    }

    function getActiveOrgName() {
        if (window.loadHospitalTemplate) {
            try { window.loadHospitalTemplate(); } catch (e) { /* ignore */ }
        }
        if (window.hospitalKnowledgeBase && typeof window.hospitalKnowledgeBase.loadKnowledgeBase === 'function') {
            try { window.hospitalKnowledgeBase.loadKnowledgeBase(); } catch (e) { /* ignore */ }
        }
        const t = window.hospitalTemplate || {};
        const kb = window.hospitalKnowledgeBase ? window.hospitalKnowledgeBase.getHospitalInfo() : {};
        const activeId = getActiveProfileId();
        const profileName = window.hospitalKnowledgeBase?.profiles?.[activeId]?.name;
        return (t.hospitalName || kb?.name || profileName || '默认主体').trim();
    }

    function loadTopicPlans(profileId) {
        try {
            const raw = localStorage.getItem(getPlanStorageKey(profileId));
            const list = raw ? JSON.parse(raw) : [];
            return Array.isArray(list) ? list : [];
        } catch (e) {
            console.error('读取机构选题池失败:', e);
            return [];
        }
    }

    function saveTopicPlans(plans, profileId) {
        try {
            localStorage.setItem(getPlanStorageKey(profileId), JSON.stringify(plans || []));
        } catch (e) {
            console.error('保存机构选题池失败:', e);
        }
        updatePlannerBadges(plans);
    }

    function updatePlannerBadges(plans) {
        const list = plans || loadTopicPlans();
        const pendingCount = list.filter((item) => item.status !== 'done').length;
        const doneCount = list.length - pendingCount;

        const badgeEl = document.getElementById('planner-pending-badge');
        if (badgeEl) {
            if (pendingCount > 0) {
                badgeEl.textContent = String(pendingCount);
                badgeEl.style.display = 'inline-flex';
            } else {
                badgeEl.style.display = 'none';
            }
        }

        const statsEl = document.getElementById('planner-stats-text');
        if (statsEl) {
            statsEl.textContent = list.length > 0
                ? `共 ${list.length} 条 · 待使用 ${pendingCount} · 已使用 ${doneCount}`
                : '暂无选题';
        }

        const orgNameEl = document.getElementById('planner-org-name');
        if (orgNameEl) {
            orgNameEl.textContent = getActiveOrgName();
        }
    }

    function shuffleArray(arr) {
        const copy = arr.slice();
        for (let i = copy.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [copy[i], copy[j]] = [copy[j], copy[i]];
        }
        return copy;
    }

    function escapeHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    // 抽样当前机构的模板、知识库结构化数据与文档切片（贴图轻选题轨自动净化地址/口号/机构全称）
    function buildOrgPlannerContext(channel = 'article') {
        const activeId = getActiveProfileId();
        if (window.loadHospitalTemplate) window.loadHospitalTemplate();
        if (window.hospitalKnowledgeBase && typeof window.hospitalKnowledgeBase.loadKnowledgeBase === 'function') {
            window.hospitalKnowledgeBase.loadKnowledgeBase();
        }

        const t = window.hospitalTemplate || {};
        const kbInstance = window.hospitalKnowledgeBase;
        const info = kbInstance ? (kbInstance.getHospitalInfo() || {}) : {};
        const departments = kbInstance?.departments || {};
        const doctors = kbInstance?.doctors || {};
        const services = kbInstance?.services || {};
        const policies = kbInstance?.policies || {};

        const isCard = channel === 'card';
        const parts = [];
        const orgName = getActiveOrgName();
        const industryType = info.industryType || t.industryType || '';
        const coreBusiness = info.coreBusiness || t.coreBusiness || '';
        const targetAudience = info.targetAudience || t.targetAudience || '';

        if (!isCard) {
            parts.push(`机构名称：${orgName}`);
        }
        if (industryType) parts.push(`所属行业/机构类型：${industryType}`);
        if (coreBusiness) parts.push(`核心业务/主营项目：${coreBusiness}`);
        if (targetAudience) parts.push(`目标客群与核心优势：${targetAudience}`);
        if (!isCard) {
            if (t.hospitalSlogan || info.slogan) parts.push(`机构定位/口号：${t.hospitalSlogan || info.slogan}`);
            if (info.type || info.level) parts.push(`机构类型/等级：${[info.type, info.level].filter(Boolean).join(' / ')}`);
            if (Array.isArray(info.features) && info.features.length > 0) {
                parts.push(`核心特色：${info.features.join('、')}`);
            }
            if (t.hospitalAddress || info.address) parts.push(`地址：${t.hospitalAddress || info.address}`);
        }

        const deptEntries = Object.entries(departments);
        if (deptEntries.length > 0) {
            const sampledDepts = shuffleArray(deptEntries).slice(0, 8).map(([key, val]) => {
                if (typeof val === 'string') return `${key}(${val})`;
                const name = val?.name || key;
                const desc = val?.description || val?.intro || '';
                return desc ? `${name}：${String(desc).slice(0, 80)}` : name;
            });
            parts.push(`重点科室/业务线：\n- ${sampledDepts.join('\n- ')}`);
        }

        const docEntries = Object.entries(doctors);
        if (docEntries.length > 0) {
            const sampledDocs = shuffleArray(docEntries).slice(0, 6).map(([key, val]) => {
                if (typeof val === 'string') return `${key}(${val})`;
                const name = val?.name || key;
                const title = val?.title || '';
                const spec = val?.specialty || val?.expertise || '';
                return [name, title, spec].filter(Boolean).join(' · ');
            });
            parts.push(`专家/核心团队：\n- ${sampledDocs.join('\n- ')}`);
        }

        if (Array.isArray(services.specialties) && services.specialties.length > 0) {
            parts.push(`特色项目：${shuffleArray(services.specialties).slice(0, 10).join('、')}`);
        }
        if (services.checkupPackages && typeof services.checkupPackages === 'object') {
            const pkgList = [];
            Object.entries(services.checkupPackages).forEach(([cat, items]) => {
                if (Array.isArray(items) && items.length > 0) {
                    pkgList.push(`${cat}: ${items.slice(0, 4).map((x) => (typeof x === 'string' ? x : x?.name || '')).filter(Boolean).join('、')}`);
                }
            });
            if (pkgList.length > 0) parts.push(`服务套餐：${pkgList.join('；')}`);
        }

        const policyItems = [policies.discount, policies.appointment, policies.insurance].filter(Boolean);
        if (policyItems.length > 0) {
            parts.push(`服务与优惠政策：${policyItems.join(' | ').slice(0, 200)}`);
        }

        try {
            const profileKey = `hospital_knowledge_documents_${activeId}`;
            const rawDocs = localStorage.getItem(profileKey) || (activeId === 'default' ? localStorage.getItem('hospital_knowledge_documents') : null);
            if (rawDocs) {
                const docs = JSON.parse(rawDocs);
                if (Array.isArray(docs) && docs.length > 0) {
                    const sampled = shuffleArray(docs).slice(0, 8);
                    const docLines = sampled.map((d) => `《${d.title || '未命名资料'}》：${String(d.content || '').replace(/\s+/g, ' ').slice(0, 220)}`);
                    parts.push(`机构知识库资料切片（随机抽样）：\n${docLines.join('\n')}`);
                }
            }
        } catch (e) {
            console.warn('读取机构文档切片失败:', e);
        }

        return parts.join('\n\n');
    }

    function extractJsonArrayFromAiText(rawText) {
        if (!rawText) return [];
        const cleaned = String(rawText)
            .replace(/<think>[\s\S]*?<\/think>/gi, '')
            .replace(/```json/gi, '')
            .replace(/```/g, '')
            .trim();

        const startIdx = cleaned.indexOf('[');
        const endIdx = cleaned.lastIndexOf(']');
        if (startIdx === -1 || endIdx === -1 || endIdx <= startIdx) {
            throw new Error('AI 未返回有效的选题 JSON 数组');
        }
        const parsed = JSON.parse(cleaned.slice(startIdx, endIdx + 1));
        if (!Array.isArray(parsed)) {
            throw new Error('选题结果格式不是数组');
        }
        return parsed;
    }

    function buildPlannerPrompt({ count, mode, focus, orgContext, existingTitles, channel = 'article' }) {
        const now = new Date();
        const year = now.getFullYear();
        const month = now.getMonth() + 1;
        const season = month >= 3 && month <= 5 ? '春季' : month >= 6 && month <= 8 ? '夏季' : month >= 9 && month <= 11 ? '秋季' : '冬季';
        const isEnterprise = mode === 'enterprise';
        const isCard = channel === 'card';

        const avoidSection = existingTitles.length > 0
            ? `\n## 严禁重复清单\n以下选题已经存在，本次生成**必须完全避开**相同或高度雷同的题目：\n- ${existingTitles.slice(-40).join('\n- ')}\n`
            : '';

        const focusSection = focus
            ? `\n## 本次聚焦方向（最高优先级）\n请重点围绕「${focus}」展开策划，同时贴合目标受众的真实需求。\n`
            : '';

        if (isCard) {
            const cardAnglePool = isEnterprise
                ? '大实话、挑选门道、避雷细节、一看就懂、实用准备、过来人经验'
                : '真实答疑、实用准备、指标速查、常见误解、过来人经验、一图看懂';

            return `你是一位精通小红书/抖音图文（3:4 手机竖版贴图号）的资深爆款内容策划。请结合以下【行业与业务画像】，策划 ${count} 条高收藏、高转发的**贴图号原生轻选题**（严禁写成公众号散文题或企业宣传题）。

## 当前客观背景
- 当前时间：${year}年${month}月${now.getDate()}日（${season}）
- 创作模式：${isEnterprise ? '企业商业模式' : '医疗健康模式'}

## 行业与业务画像（仅作专业范围参考，严禁把机构名称或地址硬塞进标题）
${orgContext}
${focusSection}${avoidSection}
## 贴图号原生选题铁律
1. **切口极小、立刻有用**：用户刷小红书只停留 2 秒！每条选题只抓 **1 个极具体的日常困惑、检查/准备动作或反直觉真相**，绝不写宏大叙事或空泛鸡汤。
2. **标题规范（8~15 字，活人手机口语）**：
   - **字数严格控制在 8~15 个字**，一眼扫完，口语直白、像真人在微信/小红书发帖；
   - **绝对禁止文艺散文腔**：严禁“初冬、微凉、大衣、身影、门后、轻声、微风、底气、平衡感、暖护、优雅”等散文/公文词；
   - **绝对禁止老旧营销套路与机构硬广**：严禁出现机构全称、地标商圈、“听听专家怎么说”“必须马上……吗”“避坑必看”等词；
   - 同批选题的切入角度与句式必须明显错开（可选角度：${cardAnglePool}）。
3. **实用信息差 Brief（40~70 字）**：明确写清 4 张卡片要交付的具体信息差（解决什么真实顾虑 + 给出哪 2~3 个可照做的细节或判断标准），**严禁**写“展现医院温暖陪伴/私密空间特色”这类软文话术。
4. **合规红线**：${isEnterprise
    ? '严禁使用“最、第一、绝对、100%”等极限词。'
    : '严禁直白出现“人流、流产、阴道、阴部、肿瘤、癌症、性病、根治、100%有效”等平台限流敏感词，改用温和自然的日常表达（如早孕确认、私密不适、常规检查、结节随访等）。'}

## 严格输出格式
只输出一个合法的 JSON 数组（不要任何 Markdown 解释、前缀或后缀），数组长度必须为 ${count}，每项格式如下：
[
  {
    "angle": "4字角度标签（如：${isEnterprise ? '挑选门道、避雷细节、一看就懂、实用准备' : '真实答疑、实用准备、指标速查、常见误解'}）",
    "title": "8~15字活人口语轻标题",
    "brief": "4张卡片要讲清的具体实用信息差（40-70字）",
    "keywords": ["2-5字真实短标签1", "2-5字真实短标签2"]
  }
]`;
        }

        const anglePool = isEnterprise
            ? '一线观察、观念拆解、细节解读、真实决策、行业切片、应季随笔'
            : '诊室观察、观念拆解、指标解读、温和安抚、生活分寸、应季随笔';

        return `你是一位具有杂志专栏审美与深厚洞察力的${isEnterprise ? '企业品牌内容总监' : '医疗健康新媒体内容总监'}。请严格结合以下【机构专属资料】，为该机构策划 ${count} 条不重样的**公众号/知乎/头条长文深度选题**。

## 当前客观背景
- 当前时间：${year}年${month}月${now.getDate()}日（${season}）
- 创作模式：${isEnterprise ? '企业商业模式' : '医疗健康模式'}

## 机构专属资料
${orgContext}
${focusSection}${avoidSection}
## 选题策划要求（有深度、有洞察、去流水线营销感）
1. **强绑定机构业务**：每一条选题都必须自然贴合该机构的真实业务、科室/产品、专家或服务场景，不要写脱离机构的空泛鸡汤。
2. **专栏内容配比（兼具人文共情与专业厚度）**：整批选题从以下角度自然分布（可使用参考维度：${anglePool}）：
   - **约 40% 心理共鸣与真实处境**：捕捉普通人在面对某个具体场景、报告单或选择时的真实纠结与情绪，让人觉得“被说中了”；
   - **约 40% 专业观念与底层认知**：不喊“避坑”口号，而是讲清现象背后的真实规律、专业分寸感或被忽视的常识细节；
   - **约 20% 一线观察与时令随笔**：结合当前${season}节点或一线真实服务切片，克制温暖地传递品牌信任感。
3. **有深度的现代标题规范（14~22字，具体切口 + 克制表达）**：
   - **字数严格控制在 14~22 个字**，手机两行内读完，干净克制；
   - **严禁流水线营销/反问说教套路**：禁止使用“……吗？听听专家怎么说”“必须马上……吗”“XX医生提醒：”“别慌”“避坑”“交学费”“正在悄悄破坏”“天然屏障”“别让…还添焦虑”“小常识别忽视”等陈旧、说教或制造廉价恐慌的句式；
   - **严禁“端着写抽象大词”**：深度感来自具体切口，**绝不堆砌**“底气、生态、平衡感、暖护、成熟选择、生活主动权、赋能”等宏观空词或公文腔；每条标题必须锚定一个**具体物件、检查单细节、日常习惯或真实对话瞬间**；
   - **多用洞察陈述、生活隐喻或克制留白**：采用“具体物件/日常细节 + 克制专业判断”的专栏表达，同批选题的句式与切入角度必须明显错开，绝不反复套用同一种标题模板。
4. **可执行写作要点**：每条给出 1~2 句具体的写作切入点（brief）和 2~3 个知识库检索关键词（keywords），方便后续一键直接成稿。
5. **平台合规与品牌调性（严防限流与低端营销感）**：${isEnterprise
    ? '严禁在标题中使用“最、第一、绝对、100%”等广告法违禁极限词或低俗噱头词，保持专业、克制、可信赖的品牌调性。'
    : '严禁在标题中直接使用“人流、无痛人流、流产价格、低价手术、肿瘤、癌症、性病、包治、根治、100%有效”等高危限流词或引发恐慌/拉低医院调性的直白医疗营销词；涉及早孕、妇科、男科或肿物筛查等敏感专科项目时，必须改从“早孕检查确认、结节/息肉随访、体检指标解读、规范评估与科学护理”等温和专业的科普视角切入（以高频安全科普和诊疗透明化为主力）。'}

## 严格输出格式
只输出一个合法的 JSON 数组（不要任何 Markdown 解释、前缀或后缀），数组长度必须为 ${count}，每项格式如下：
[
  {
    "angle": "4字专栏角度标签（如：${isEnterprise ? '一线观察、观念拆解、细节解读、真实决策' : '诊室观察、观念拆解、指标解读、生活分寸'}）",
    "title": "有洞察力、克制耐看的标题",
    "brief": "写作切入点与核心观点（40-80字）",
    "keywords": ["关键词1", "关键词2"]
  }
]`;
    }

    function renderPlannerList() {
        const listEl = document.getElementById('planner-list');
        if (!listEl) return;

        const allPlans = loadTopicPlans();
        const channelPlans = allPlans.filter((item) => normalizePlanChannel(item) === currentPlannerChannel);
        updatePlannerBadges(allPlans);

        const statsEl = document.getElementById('planner-stats-text');
        if (statsEl) {
            const chLabel = currentPlannerChannel === 'card' ? '贴图轻选题' : '长文选题';
            const chPending = channelPlans.filter((i) => i.status !== 'done').length;
            const chDone = channelPlans.length - chPending;
            statsEl.textContent = channelPlans.length > 0
                ? `${chLabel} ${channelPlans.length} 条 · 待使用 ${chPending} · 已使用 ${chDone}`
                : `当前暂无${chLabel}`;
        }

        if (isPlannerGenerating) return;

        const filtered = channelPlans.filter((item) => {
            if (currentPlannerFilter === 'pending') return item.status !== 'done';
            if (currentPlannerFilter === 'done') return item.status === 'done';
            return true;
        });

        if (channelPlans.length === 0) {
            const orgName = getActiveOrgName();
            const readiness = checkOrgProfileReadiness();
            if (!readiness.ready) {
                listEl.innerHTML = `
                    <div class="planner-empty">
                        <div class="planner-empty-icon">
                            <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#d97706" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                        </div>
                        <div class="planner-empty-title">「${escapeHtml(orgName)}」还缺少核心业务资料</div>
                        <div class="planner-empty-desc">${escapeHtml(readiness.reason)}</div>
                        <button type="button" class="planner-btn-primary" onclick="openOrgProfileSettings()">
                            前往配置机构资料
                        </button>
                    </div>
                `;
                return;
            }
            const emptyChannelTitle = currentPlannerChannel === 'card' ? '贴图轻选题池为空' : '长文选题池为空';
            const emptyChannelDesc = currentPlannerChannel === 'card'
                ? '专为小红书/抖音图文策划 8~15 字活人口语轻选题，切口极小、实用高收藏，不带硬广腔。'
                : '结合当前机构的业务线与知识库，策划 14~22 字适合公众号/知乎/头条的深度专栏选题。';
            listEl.innerHTML = `
                <div class="planner-empty">
                    <div class="planner-empty-icon">
                        <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#71717a" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>
                    </div>
                    <div class="planner-empty-title">「${escapeHtml(orgName)}」${emptyChannelTitle}</div>
                    <div class="planner-empty-desc">${emptyChannelDesc}</div>
                    <button type="button" class="planner-btn-primary" onclick="generateTopicPlan()">
                        立即生成一批${currentPlannerChannel === 'card' ? '贴图轻选题' : '长文选题'}
                    </button>
                </div>
            `;
            return;
        }

        if (filtered.length === 0) {
            listEl.innerHTML = `
                <div class="planner-empty">
                    <div class="planner-empty-title">当前筛选条件下暂无选题</div>
                    <div class="planner-empty-desc">可以切换筛选标签，或点击上方「生成选题」追加新选题。</div>
                </div>
            `;
            return;
        }

        listEl.innerHTML = filtered.map((item) => {
            const isDone = item.status === 'done';
            const isCardItem = normalizePlanChannel(item) === 'card';
            return `
                <div class="planner-card ${isDone ? 'is-done' : ''}" data-plan-id="${escapeHtml(item.id)}">
                    <div class="planner-card-main">
                        <div class="planner-card-meta">
                            <span style="display:inline-flex;align-items:center;padding:2px 7px;border-radius:5px;font-size:11px;font-weight:600;background:${isCardItem ? '#ecfdf5' : '#f4f4f5'};color:${isCardItem ? '#047857' : '#52525b'};">${isCardItem ? '贴图' : '长文'}</span>
                            <span class="planner-angle-tag">${escapeHtml(item.angle || '精选')}</span>
                            <span class="planner-status-tag ${isDone ? 'done' : 'pending'}">${isDone ? '已使用' : '待使用'}</span>
                        </div>
                        <div class="planner-card-title">${escapeHtml(item.title)}</div>
                        ${item.brief ? `<div class="planner-card-brief">${escapeHtml(item.brief)}</div>` : ''}
                    </div>
                    <div class="planner-card-actions planner-card-actions-row">
                        <button type="button" class="planner-use-btn" onclick="usePlannedTopic('${escapeHtml(item.id)}')">
                            用这题写
                        </button>
                        <button type="button" class="planner-icon-del" onclick="deletePlannedTopic('${escapeHtml(item.id)}')" title="删除此选题" aria-label="删除">
                            ×
                        </button>
                    </div>
                </div>
            `;
        }).join('');
    }

    window.setPlannerChannel = function (channel) {
        currentPlannerChannel = channel === 'card' ? 'card' : 'article';
        const sel = document.getElementById('planner-channel');
        if (sel && sel.value !== currentPlannerChannel) {
            sel.value = currentPlannerChannel;
        }
        renderPlannerList();
    };

    window.switchAiWriterTab = function (tabName) {
        const tabs = document.querySelectorAll('#modal-ai-writer .ai-writer-tab');
        tabs.forEach((btn) => {
            btn.classList.toggle('active', btn.getAttribute('data-ai-tab') === tabName);
        });

        const contentTab = document.getElementById('ai-tab-content');
        const calendarTab = document.getElementById('ai-tab-calendar');
        if (contentTab) contentTab.classList.toggle('active', tabName === 'content');
        if (calendarTab) calendarTab.classList.toggle('active', tabName === 'calendar');

        if (tabName === 'calendar') {
            currentPlannerChannel = getCurrentComposerChannel();
            const sel = document.getElementById('planner-channel');
            if (sel) sel.value = currentPlannerChannel;
            renderPlannerList();
        }
    };

    window.setPlannerFilter = function (filter) {
        currentPlannerFilter = filter || 'all';
        document.querySelectorAll('#planner-filters .planner-filter-pill').forEach((el) => {
            el.classList.toggle('active', el.getAttribute('data-filter') === currentPlannerFilter);
        });
        renderPlannerList();
    };

    window.refreshTopicPlannerUI = function () {
        updatePlannerBadges();
        const calendarTab = document.getElementById('ai-tab-calendar');
        if (calendarTab && calendarTab.classList.contains('active')) {
            renderPlannerList();
        }
    };

    function checkOrgProfileReadiness() {
        const activeId = getActiveProfileId();
        if (window.loadHospitalTemplate) window.loadHospitalTemplate();
        if (window.hospitalKnowledgeBase && typeof window.hospitalKnowledgeBase.loadKnowledgeBase === 'function') {
            window.hospitalKnowledgeBase.loadKnowledgeBase();
        }
        const t = window.hospitalTemplate || {};
        const info = window.hospitalKnowledgeBase ? (window.hospitalKnowledgeBase.getHospitalInfo() || {}) : {};
        const name = (info.name || t.hospitalName || '').trim();
        const industryType = (info.industryType || t.industryType || '').trim();
        const coreBusiness = (info.coreBusiness || t.coreBusiness || '').trim();

        let hasDocs = false;
        try {
            const profileKey = `hospital_knowledge_documents_${activeId}`;
            const rawDocs = localStorage.getItem(profileKey) || (activeId === 'default' ? localStorage.getItem('hospital_knowledge_documents') : null);
            if (rawDocs) {
                const docs = JSON.parse(rawDocs);
                hasDocs = Array.isArray(docs) && docs.length > 0;
            }
        } catch (e) { /* ignore */ }

        if (!name || name === '默认主体') {
            return { ready: false, reason: '请先在「机构设置」中填写机构名称、所属行业与核心业务' };
        }
        if (!coreBusiness && !industryType && !hasDocs) {
            return { ready: false, reason: `「${name}」尚未填写所属行业或核心业务，也未导入知识库文档，请先补充后再生成专属选题` };
        }
        return { ready: true };
    }

    window.openOrgProfileSettings = function () {
        const aiModal = document.getElementById('modal-ai-writer');
        if (aiModal && aiModal.classList.contains('is-open') && typeof MicroModal !== 'undefined') {
            MicroModal.close('modal-ai-writer');
        }
        setTimeout(() => {
            if (typeof window.openHospitalTemplateManagerFromTopbar === 'function') {
                window.openHospitalTemplateManagerFromTopbar();
            } else if (typeof MicroModal !== 'undefined') {
                MicroModal.show('modal-hospital-manager');
            }
            const frame = document.getElementById('hospitalManagerFrame');
            if (frame && frame.contentWindow && typeof frame.contentWindow.syncProfileDataToUI === 'function') {
                frame.contentWindow.syncProfileDataToUI();
            }
        }, 120);
    };

    window.generateTopicPlan = async function () {
        if (isPlannerGenerating) return;

        const readiness = checkOrgProfileReadiness();
        if (!readiness.ready) {
            renderPlannerList();
            if (typeof showNotification === 'function') {
                showNotification(readiness.reason, 'error');
            }
            return;
        }

        const countSelect = document.getElementById('planner-count');
        const focusInput = document.getElementById('planner-focus');
        const genBtn = document.getElementById('planner-generate-btn');
        const listEl = document.getElementById('planner-list');

        const count = Math.min(20, Math.max(1, parseInt(countSelect?.value || '5', 10)));
        const focus = (focusInput?.value || '').trim();
        const mode = document.getElementById('ai-mode')?.value || 'medical';
        const channel = document.getElementById('planner-channel')?.value === 'card' ? 'card' : currentPlannerChannel;
        currentPlannerChannel = channel;

        const orgContext = buildOrgPlannerContext(channel);
        const existingPlans = loadTopicPlans();

        isPlannerGenerating = true;
        if (genBtn) {
            genBtn.disabled = true;
            genBtn.textContent = '生成中...';
        }
        if (listEl) {
            const chLabel = channel === 'card' ? '贴图轻选题' : '长文选题';
            listEl.innerHTML = `
                <div class="planner-loading">
                    <div class="spinning" style="display: inline-block; margin-bottom: 10px;">
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#18181b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>
                    </div>
                    <div style="font-weight: 600; color: #18181b; margin-bottom: 4px;">正在为「${escapeHtml(getActiveOrgName())}」生成 ${count} 条${chLabel}...</div>
                    <div style="font-size: 12px; color: #71717a;">${channel === 'card' ? '正在按小红书/抖音图文口语与实用信息差标准策划' : '正在抽样机构业务线与知识库文档，自动避重生成'}</div>
                </div>
            `;
        }

        try {
            const newlyGenerated = await requestGeneratedTopics({
                count,
                mode,
                focus,
                channel,
                orgContext,
                existingPlans
            });
            if (typeof showNotification === 'function') {
                showNotification(`已为「${getActiveOrgName()}」新增 ${newlyGenerated.length} 条${channel === 'card' ? '贴图轻选题' : '长文选题'}！`, 'success');
            }
        } catch (err) {
            console.error('生成选题失败:', err);
            if (typeof showNotification === 'function') {
                showNotification(`选题生成失败: ${err.message}`, 'error');
            }
        } finally {
            isPlannerGenerating = false;
            if (genBtn) {
                genBtn.disabled = false;
                genBtn.textContent = '生成选题';
            }
            renderPlannerList();
        }
    };

    async function requestGeneratedTopics({ count, mode, focus = '', channel = 'article', orgContext, existingPlans }) {
        if (typeof window.callAiTextProvider !== 'function') {
            throw new Error('AI 文本调用通道未就绪，请刷新后重试');
        }
        const profileIdAtStart = getActiveProfileId();
        const existingTitles = (existingPlans || []).map((p) => p.title);
        const prompt = buildPlannerPrompt({
            count,
            mode,
            focus,
            channel,
            orgContext: orgContext || buildOrgPlannerContext(channel),
            existingTitles
        });

        const raw = await window.callAiTextProvider(prompt, null);
        const items = extractJsonArrayFromAiText(raw);

        const newlyGenerated = items.map((item, idx) => ({
            id: `tp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}_${idx}`,
            channel: channel === 'card' ? 'card' : 'article',
            angle: String(item.angle || '机构精选').slice(0, 12),
            title: String(item.title || '').trim(),
            brief: String(item.brief || '').trim(),
            keywords: Array.isArray(item.keywords) ? item.keywords.map((k) => String(k).trim()).filter(Boolean) : [],
            status: 'pending',
            createdAt: Date.now()
        })).filter((x) => x.title);

        if (newlyGenerated.length === 0) {
            throw new Error('未能生成有效选题，请重试');
        }

        const merged = [...newlyGenerated, ...(existingPlans || [])];
        saveTopicPlans(merged, profileIdAtStart);
        return newlyGenerated;
    }

    function applyPlanItemToComposer(item) {
        const topicInput = document.getElementById('ai-topic');
        const reqInput = document.getElementById('ai-requirements');
        const isCardItem = normalizePlanChannel(item) === 'card';

        if (topicInput) topicInput.value = item.title || '';
        if (reqInput) {
            // 贴图轻选题不把冗余关键词串拼进写作要求，保持干净实用要点
            const kwLine = !isCardItem && Array.isArray(item.keywords) && item.keywords.length > 0
                ? `\n关联关键词：${item.keywords.join('、')}`
                : '';
            const angleLine = item.angle ? `【选题角度：${item.angle}】\n` : '';
            reqInput.value = `${angleLine}${item.brief || ''}${kwLine}`.trim();
        }

        window._activePlannedTopicId = item.id;
    }

    window.usePlannedTopic = function (planId) {
        const plans = loadTopicPlans();
        const item = plans.find((p) => p.id === planId);
        if (!item) return;

        // 自动联动单篇创作的发布平台，避免贴图轻选题误用公众号或长文选题误用贴图号
        const targetChannel = normalizePlanChannel(item);
        const curChannel = getCurrentComposerChannel();
        if (targetChannel !== curChannel && typeof window.selectPlatform === 'function') {
            const targetPlat = targetChannel === 'card' ? 'xhs' : 'gzh';
            const tile = document.querySelector(`#modal-ai-writer .platform-item[data-platform="${targetPlat}"]`);
            if (tile) window.selectPlatform(targetPlat, tile);
        }

        applyPlanItemToComposer(item);
        window.switchAiWriterTab('content');

        if (typeof showNotification === 'function') {
            showNotification(
                `已填入${targetChannel === 'card' ? '贴图轻选题' : '长文选题'}与要点，点击「开始创作」即可成稿`,
                'success'
            );
        }
    };

    window.pickRandomPlannedTopic = async function () {
        if (isPlannerGenerating) return;
        const plans = loadTopicPlans();
        const targetChannel = getCurrentComposerChannel();
        const pending = plans.filter((p) => p.status !== 'done' && normalizePlanChannel(p) === targetChannel);

        if (pending.length === 0) {
            const readiness = checkOrgProfileReadiness();
            if (!readiness.ready) {
                if (typeof showNotification === 'function') {
                    showNotification(readiness.reason, 'error');
                }
                return;
            }
            const pickBtn = document.getElementById('ai-pick-random-btn');
            const prevHtml = pickBtn ? pickBtn.innerHTML : '';
            isPlannerGenerating = true;
            if (pickBtn) {
                pickBtn.disabled = true;
                pickBtn.textContent = '出题中...';
            }
            try {
                const mode = document.getElementById('ai-mode')?.value || 'medical';
                const focus = (document.getElementById('ai-topic')?.value || '').trim();
                const newlyGenerated = await requestGeneratedTopics({
                    count: 1,
                    mode,
                    focus,
                    channel: targetChannel,
                    orgContext: buildOrgPlannerContext(targetChannel),
                    existingPlans: plans
                });
                const picked = newlyGenerated[0];
                applyPlanItemToComposer(picked);
                renderPlannerList();
                if (typeof showNotification === 'function') {
                    showNotification(`已现想${targetChannel === 'card' ? '贴图' : '长文'}选题：${picked.title}`, 'success');
                }
            } catch (err) {
                console.error('单条出题失败:', err);
                if (typeof showNotification === 'function') {
                    showNotification(`出题失败: ${err.message}`, 'error');
                }
            } finally {
                isPlannerGenerating = false;
                if (pickBtn) {
                    pickBtn.disabled = false;
                    pickBtn.innerHTML = prevHtml;
                }
            }
            return;
        }

        const currentTitle = (document.getElementById('ai-topic')?.value || '').trim();
        const candidates = pending.length > 1
            ? pending.filter((p) => p.title !== currentTitle)
            : pending;
        const picked = candidates[Math.floor(Math.random() * candidates.length)];

        applyPlanItemToComposer(picked);
        if (typeof showNotification === 'function') {
            showNotification(`已抽取${targetChannel === 'card' ? '贴图' : '长文'}选题：${picked.title}`, 'success');
        }
    };

    window.markPlannedTopicDone = function (planId) {
        if (!planId) return;
        const plans = loadTopicPlans();
        const idx = plans.findIndex((p) => p.id === planId);
        if (idx === -1) return;

        plans[idx].status = 'done';
        plans[idx].completedAt = Date.now();
        saveTopicPlans(plans);
        renderPlannerList();
    };

    window.deletePlannedTopic = function (planId) {
        const plans = loadTopicPlans().filter((p) => p.id !== planId);
        saveTopicPlans(plans);
        renderPlannerList();
    };

    window.clearDonePlannedTopics = function () {
        const plans = loadTopicPlans().filter((p) => !(normalizePlanChannel(p) === currentPlannerChannel && p.status === 'done'));
        saveTopicPlans(plans);
        renderPlannerList();
    };

    window.clearAllPlannedTopics = function () {
        const plans = loadTopicPlans();
        const remaining = plans.filter((p) => normalizePlanChannel(p) !== currentPlannerChannel);
        if (remaining.length === plans.length) return;
        saveTopicPlans(remaining);
        renderPlannerList();
    };

    window.addEventListener('hospital_profile_changed', () => {
        window._activePlannedTopicId = null;
        window.refreshTopicPlannerUI();
    });

    document.addEventListener('DOMContentLoaded', () => {
        updatePlannerBadges();
    });
})();
