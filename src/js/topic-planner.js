/*
 * 机构专属选题池（极简版）
 * 按机构主体 (active_hospital_profile_id) 隔离存储，抽样机构知识库切片与季节锚点，生成不重样通用选题（一鱼多吃适配各平台）
 */

(function () {
    let currentPlannerFilter = 'all';
    let isPlannerGenerating = false;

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

    // 抽样当前机构的模板、知识库结构化数据与文档切片
    function buildOrgPlannerContext() {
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

        const parts = [];
        const orgName = getActiveOrgName();
        const industryType = info.industryType || t.industryType || '';
        const coreBusiness = info.coreBusiness || t.coreBusiness || '';
        const targetAudience = info.targetAudience || t.targetAudience || '';

        parts.push(`机构名称：${orgName}`);
        if (industryType) parts.push(`所属行业/机构类型：${industryType}`);
        if (coreBusiness) parts.push(`核心业务/主营项目：${coreBusiness}`);
        if (targetAudience) parts.push(`目标客群与核心优势：${targetAudience}`);
        if (t.hospitalSlogan || info.slogan) parts.push(`机构定位/口号：${t.hospitalSlogan || info.slogan}`);
        if (info.type || info.level) parts.push(`机构类型/等级：${[info.type, info.level].filter(Boolean).join(' / ')}`);
        if (Array.isArray(info.features) && info.features.length > 0) {
            parts.push(`核心特色：${info.features.join('、')}`);
        }
        if (t.hospitalAddress || info.address) parts.push(`地址：${t.hospitalAddress || info.address}`);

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

    function buildPlannerPrompt({ count, mode, focus, orgContext, existingTitles }) {
        const now = new Date();
        const year = now.getFullYear();
        const month = now.getMonth() + 1;
        const season = month >= 3 && month <= 5 ? '春季' : month >= 6 && month <= 8 ? '夏季' : month >= 9 && month <= 11 ? '秋季' : '冬季';
        const isEnterprise = mode === 'enterprise';

        const anglePool = isEnterprise
            ? '行业痛点拆解、产品/工艺揭秘、客户真实场景、选购避坑指南、行业趋势洞察、应季/节点营销'
            : '常见误区辟谣、症状自查清单、专家/诊室真实案例、术前术后避坑、季节高发提醒、检查/套餐性价比拆解';

        const avoidSection = existingTitles.length > 0
            ? `\n## 严禁重复清单\n以下选题已经存在，本次生成**必须完全避开**相同或高度雷同的题目：\n- ${existingTitles.slice(-40).join('\n- ')}\n`
            : '';

        const focusSection = focus
            ? `\n## 本次聚焦方向（最高优先级）\n请重点围绕「${focus}」展开策划，同时结合机构自身优势。\n`
            : '';

        return `你是一位资深的${isEnterprise ? '企业品牌内容总监' : '医疗健康新媒体运营总监'}。请严格结合以下【机构专属资料】，为该机构策划 ${count} 条不重样的全平台通用核心选题（一条选题后续可一鱼多吃，分别适配公众号长文、贴图号图文卡、知乎问答、头条资讯等不同平台）。

## 当前客观背景
- 当前时间：${year}年${month}月${now.getDate()}日（${season}）
- 创作模式：${isEnterprise ? '企业商业模式' : '医疗健康模式'}

## 机构专属资料
${orgContext}
${focusSection}${avoidSection}
## 选题策划要求（兼顾专业与传播话题度）
1. **强绑定机构业务**：每一条选题都必须自然贴合该机构的真实业务、科室/产品、专家或服务场景，不要写脱离机构的空泛鸡汤。
2. **话题度黄金配比（3 成话题破圈 + 7 成干货信任）**：整批选题按以下结构搭配：
   - **约 40% 反常识/误区反转**：推翻日常习惯误区（让人忍不住转发提醒身边人）；
   - **约 40% 纠结决策/避坑省钱**：针对真实两难抉择或花冤枉钱痛点（容易引发收藏与评论区讨论）；
   - **约 20% 应季热点/专家背书**：结合当前${season}节点或真实团队优势（建立专业信任与转化）。
3. **角度多样不撞车**：交替使用以下切入角度：[${anglePool}]，标题具体、有抓手、有场景感，既能支撑深度长文，也能拆解为图文卡要点。
4. **可执行写作要点**：每条给出 1~2 句具体的写作切入点（brief）和 2~3 个知识库检索关键词（keywords），方便后续一键直接成稿。

## 严格输出格式
只输出一个合法的 JSON 数组（不要任何 Markdown 解释、前缀或后缀），数组长度必须为 ${count}，每项格式如下：
[
  {
    "angle": "4字角度标签（如：科普避坑、专家案例、应季提醒、套餐种草）",
    "title": "极具吸引力的具体核心选题",
    "brief": "写作切入点与核心卖点（40-80字）",
    "keywords": ["关键词1", "关键词2"]
  }
]`;
    }

    function renderPlannerList() {
        const listEl = document.getElementById('planner-list');
        if (!listEl) return;

        const allPlans = loadTopicPlans();
        updatePlannerBadges(allPlans);

        if (isPlannerGenerating) return;

        const filtered = allPlans.filter((item) => {
            if (currentPlannerFilter === 'pending') return item.status !== 'done';
            if (currentPlannerFilter === 'done') return item.status === 'done';
            return true;
        });

        if (allPlans.length === 0) {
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
            listEl.innerHTML = `
                <div class="planner-empty">
                    <div class="planner-empty-icon">
                        <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#71717a" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>
                    </div>
                    <div class="planner-empty-title">「${escapeHtml(orgName)}」选题池为空</div>
                    <div class="planner-empty-desc">
                        系统会抽样当前机构的科室/产品、专家团队与知识库文档，结合当前季节生成不重样的通用选题，点击即可在任意平台一键开写。
                    </div>
                    <button type="button" class="planner-btn-primary" onclick="generateTopicPlan()">
                        立即生成一批选题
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
            return `
                <div class="planner-card ${isDone ? 'is-done' : ''}" data-plan-id="${escapeHtml(item.id)}">
                    <div class="planner-card-main">
                        <div class="planner-card-meta">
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

        const orgContext = buildOrgPlannerContext();
        const existingPlans = loadTopicPlans();
        const existingTitles = existingPlans.map((p) => p.title);

        isPlannerGenerating = true;
        if (genBtn) {
            genBtn.disabled = true;
            genBtn.textContent = '生成中...';
        }
        if (listEl) {
            listEl.innerHTML = `
                <div class="planner-loading">
                    <div class="spinning" style="display: inline-block; margin-bottom: 10px;">
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#18181b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>
                    </div>
                    <div style="font-weight: 600; color: #18181b; margin-bottom: 4px;">正在为「${escapeHtml(getActiveOrgName())}」生成 ${count} 条专属选题...</div>
                    <div style="font-size: 12px; color: #71717a;">正在抽样机构业务线与知识库文档，自动避重生成</div>
                </div>
            `;
        }

        try {
            if (typeof window.callAiTextProvider !== 'function') {
                throw new Error('AI 文本调用通道未就绪，请刷新后重试');
            }

            const profileIdAtStart = getActiveProfileId();
            const prompt = buildPlannerPrompt({
                count,
                mode,
                focus,
                orgContext,
                existingTitles
            });

            const raw = await window.callAiTextProvider(prompt, null);
            const items = extractJsonArrayFromAiText(raw);

            const newlyGenerated = items.map((item, idx) => ({
                id: `tp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}_${idx}`,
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

            // 新生成的排在最前面，方便直接选用
            const merged = [...newlyGenerated, ...existingPlans];
            saveTopicPlans(merged, profileIdAtStart);

            if (typeof showNotification === 'function') {
                showNotification(`已为「${getActiveOrgName()}」新增 ${newlyGenerated.length} 条选题！`, 'success');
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

    function applyPlanItemToComposer(item) {
        const topicInput = document.getElementById('ai-topic');
        const reqInput = document.getElementById('ai-requirements');

        if (topicInput) topicInput.value = item.title || '';
        if (reqInput) {
            const kwLine = Array.isArray(item.keywords) && item.keywords.length > 0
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

        applyPlanItemToComposer(item);
        window.switchAiWriterTab('content');

        if (typeof showNotification === 'function') {
            showNotification('已填入选题与写作要点，点击「开始创作」即可成稿', 'success');
        }
    };

    window.pickRandomPlannedTopic = function () {
        const plans = loadTopicPlans();
        const pending = plans.filter((p) => p.status !== 'done');

        if (pending.length === 0) {
            window.switchAiWriterTab('calendar');
            if (typeof showNotification === 'function') {
                showNotification('当前机构暂无待用选题，请先点击「生成选题」', 'info');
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
            showNotification(`已抽取「${picked.angle || '精选'}」选题：${picked.title}`, 'success');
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
        const plans = loadTopicPlans().filter((p) => p.status !== 'done');
        saveTopicPlans(plans);
        renderPlannerList();
    };

    window.clearAllPlannedTopics = function () {
        const plans = loadTopicPlans();
        if (plans.length === 0) return;
        saveTopicPlans([]);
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
