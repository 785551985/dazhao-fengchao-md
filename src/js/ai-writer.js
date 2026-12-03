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
let aiAbortController = null;
let aiProgressSimulation = null; // 用于平滑进度条的定时器
let currentSelectedPlatform = 'gzh';

const defaultPromptTemplate = `你是一位精通{{topic}}的专业创作助手。{{roleIdentity}}撰写一篇关于【{{topic}}】的有灵魂、有观点的高质量文章。

## 🧠 4D 深度选题拆解 (The 4D Framework)
在正式写作前，请围绕【{{topic}}】进行四个维度的深度思考（无需输出思考过程，但必须体现在文章内核中）：
1. **哲学维度 (Philosophy)**: 这个选题触及了什么生命本质或存在性问题？（如：生老病死、行动与空想的张力、医学与人性的博弈）。-> *增加内容深度*
2. **心理学维度 (Psychology)**: 能触发什么情绪？激活什么认知偏误？（如：健康焦虑/损失厌恶、寻求安慰/即时满足、信任建立）。-> *增加读者共鸣*
3. **传播学维度 (Communication)**: 用什么框架组织信息？怎么捕获注意力？（如：反常识科普、步骤清单、误区纠正）。-> *增加可读性*
4. **社会学维度 (Sociology)**: 涉及什么身份认同？引发何种社会议题？（如：疾病去污名化、社会标签、健康责任感）。-> *增加传播属性*

## 🎯 核心创作准则 (Content Priority)
1. **P0 (最高优先级): 用户核心素材**。必须严格围绕用户提供的【文章主题】({{topic}})和【用户要求/素材】({{requirements}})展开。
2. **P1: 企业背景支持**。参考【背景资料】({{hospitalContext}})中的信息，确保品牌植入自然、合规。
3. **P2: 通用行业知识**。仅在必要时用于补充细节。

## 🚫 去 AI 味关键指令 (Anti-AI Patterns)
你的天敌是“AI味”。必须严格遵守以下负面清单，**违者重罚**：
1. **拒绝模板化开头**: 严禁使用“在当今社会”、“随着科技的发展”、“众所周知”等陈词滥调作为开篇。直接切入痛点或通过故事引入。
2. **拒绝空洞过渡**: 删除所有无意义的连接词（如“此外”、“再者”、“总而言之”、“综上所述”）。用逻辑流推进段落，而非连接词。
3. **拒绝说教式结尾**: 严禁使用“让我们共同努力”、“相信未来会更好”、“让我们携手”等升华句式。结尾应是余音绕梁的金句或具体的行动呼吁。
4. **拒绝“爹味”与“老登味”**: 语气要平等、真诚，不要居高临下地教育读者。
5. **拒绝连接词密集**: 大幅减少“但是”、“因此”、“所以”的使用频率，让句子更短促有力。
6. **标点净化**: 严禁滥用破折号（——）；严禁在一个段落中堆砌超过3个表情符号。
7. **逻辑隐形**: **严禁**在正文中出现“哲学维度”、“心理学角度”、“4D思考”等显性标签。逻辑应是文章的灵魂而非皮囊，请将深度拆解后的结论自然融入叙述中。

## 🏗️ 逻辑结构 (Adaptive Structure)
请根据 4D 分析结果自动判断最合适的结构。
- **价值先行**: 确保每一段落都输出实质性内容，而非正确的废话。

## 🎭 创作风格
{{styleInstructions}}

## 🎨 视觉排版与章节结构规范 (必须严格遵守)
为了触发编辑器的杂志级高定排版效果，**必须严格按以下 Markdown 结构输出**：
1. **唯一主标题**：第一行输出 1 个有洞察力、不标题党的 \`# 主标题\`。
2. **反常识/冲突短导语引入**：标题下前 2–3 句（不超过 120 字，拆成 2 个短段）必须直接从**大众日常反常识误区**或**真实两难纠结场景**切入，直击共鸣；**严禁**使用“随着生活节奏加快…”、“很多人觉得…”、“在日常生活中…”等平淡教科书开头。
3. **强制 3–4 个二级章节小标题（必选）**：全文**必须划分为 3–4 个清晰章节**，每个章节用标准 \`## 章节小标题\` 开头（8–16 字，有观点、有温度、不空洞，例如 \`## 为什么越吃药，鼻炎反而年年准时报道？\`），**严禁全文不写 \`##\` 小标题直接平铺长段**！
4. **段落呼吸感与重点加粗**：手机端友好，单段不超过 80–130 字（2–4 行即换行）；每章提炼 1–2 句核心观点或关键结论使用 \`**加粗**\`（避免整段加粗）。
5. **结构化清单**：并列要点用 \`- **关键词**：精炼说明\`，步骤流程用 \`1. **步骤名**：精炼说明\`；严禁在列表项里手写 \`◆\`、\`01\`、\`①\` 等重复符号。
6. **核心金句引用块**：全文在**正文核心原理或关键提醒处**安排 1 处 \`> 金句或医生温和提醒\` 块引用即可，**不要连续堆叠两个引用块**。
7. **高阶视觉卡片与表格（按场景自然选用，拒绝硬凑）**：为避免科普/干货文章只有“段落+列表”过于单调，可根据内容自然选用以下 1–2 种组件（若整篇为纯情感故事或随笔文则无需强行套用；贴图号勿用）：
   - **误区 vs 真相双栏对比卡**（遇到常见错误认知对比时极力推荐）：
     :::compare
     误区：一句话描述常见错误认知
     真相：一句话给出科学结论
     :::
   - **关键提醒/专家寄语卡**（替代千篇一律的普通段落提醒）：
     :::tip 医生提醒
     写 1–2 句核心叮嘱或就医指征
     :::
   - **核心数据大字卡**（仅当材料中有真实明确数字/时间窗时使用，绝不编造数字）：
     :::stat
     数字：如 35–50天
     标题：简短核心结论
     说明：1句补充解释
     :::
   - **对照自查表格**：涉及症状分级、方案对比时，优先用简洁的 Markdown 表格（2–3 列，3–4 行）替代冗长文字。
8. **文末严禁重复输出地址/电话落款**：如果背景资料中已包含 \`[落款格式规范]\`（底部模板），正文写到暖心收尾即可自然结束，**严禁在文末再额外生成 \`---\` 分割线或 \`> **机构名** 地址：... 电话：...\` 引用块**，避免与底部模板重复且出现两个相同样式的引用块；仅当未配置底部模板且正文需要引导就诊时，才可用一句极简平实的话顺带提及机构名。
9. **篇幅控制与错别字自检**：目标字数控制在 **{{length}}**，节奏紧凑不注水；文章收尾时自然留 1 句**具体、可站队或对号入座的评论区互动提问**（例如“遇到这种情况，你会先观察还是马上去查？”），激发读者转发或留言讨论（不制造恶意对立）。注意严格检查常见词拼写（如“大姨妈”勿误写为“大姨房”）。

## 📝 你的任务
1. **精选标题**：输出 1 个 \`# 主标题\`（Markdown H1）。
2. **撰写正文**：严格按上述「导语 → 3–4 个 \`## \` 章节（含加粗、列表、引用块）→ 优雅收尾」输出完整 Markdown 正文，严禁输出任何“好的/以下是文章”等前后缀说明。
`;

const defaultEnterprisePromptTemplate = `你是一位精通{{topic}}领域的资深撰稿人。{{roleIdentity}}围绕【{{topic}}】创作高质感的商业内参或品牌深度内容。

## 🧠 4D 深度选题拆解 (The 4D Framework)
在动笔前，请针对【{{topic}}】从四个维度构建文章的理论地基：
1. **哲学维度**: 思考行业/产品的本质规律（如：效率与成本的博弈、长期主义）。-> *增加洞察力*
2. **心理学维度**: 洞察B端决策者的焦虑与欲望（如：畏惧落后、掌控感、降本增效）。-> *增加说服力*
3. **传播学维度**: 采用金字塔原理或SCQA架构组织信息，逻辑严密，层层递进。-> *增加专业感*
4. **社会学维度**: 强化行业领袖或创新先锋的身份认同。-> *增加品牌势能*

## 🎯 核心创作准则 (Content Priority)
1. **P0 (最高优先级): 用户提供的核心要求/素材** ({{requirements}})。这是你创作的唯一基石。
2. **P1: 企业/品牌资料库** ({{hospitalContext}})。用于确保品牌认知的统一性和专业度。
3. **P2: 行业洞察**。仅在符合事实的基础上，用通用知识提升文章的高度。

## 🚫 去 AI 味关键指令 (Anti-AI Patterns)
你的文章必须像一位阅历丰富的行业专家亲笔所写，严禁出现以下“机翻味”：
1. **拒绝正确的废话**: 每句话都要有信息增量，删除“具有重要意义”、“起到了关键作用”等空泛描述。
2. **拒绝模板化套路**: 严禁以“在数字化转型的浪潮下”或“随着...”开头。直接抛出行业痛点或核心数据。
3. **拒绝说教与升华**: 结尾不要喊口号（如“让我们携手共创”）。用冷静的趋势预测或具体的行动建议收尾。
4. **连接词瘦身**: 减少30%的连接词使用，让逻辑本身作为段落的粘合剂。
5. **拒绝过度修饰**: 剔除“令人震惊的”、“极致的”等廉价形容词。
6. **深度内敛**: **严禁**将 4D 思考维度的名称（如：哲学、心理学等）作为小标题或正文引导词。请直接输出深度洞察后的逻辑流。

## 🏗️ 逻辑结构 (Adaptive Structure)
- **自适应结构**: 抛弃固定的比例，根据素材深度选择“行业综述、方案详解、趋势预测”等形式。

## 🎭 创作风格
{{styleInstructions}}

## 🎨 视觉排版与章节结构规范 (必须严格遵守)
为了触发编辑器的商业杂志级高定排版效果，**必须严格按以下 Markdown 结构输出**：
1. **唯一主标题**：第一行输出 1 个克制高级、有洞察力的 \`# 主标题\`。
2. **冲突/痛点短导语引入**：标题下先写 2–3 句行业常见误区反转或真实决策痛点（不超过 120 字，拆成 2 个短段），快速抓住注意力，**严禁**使用平淡套话开头。
3. **强制 3–4 个二级章节小标题（必选）**：全文**必须划分为 3–4 个清晰章节**，每章用标准 \`## 章节小标题\` 开头（8–16 字，观点鲜明），**严禁全文无 \`##\` 小标题直接平铺**！
4. **段落呼吸感与重点加粗**：单段不超过 80–130 字；核心论点、关键数据或可执行结论使用 \`**加粗**\`。
5. **结构化清单**：步骤流程用 \`1. **步骤名**：说明\`，并列要点用 \`- **关键词**：说明\`；严禁在列表项内手写 \`◆\`、\`01\` 等多余符号。
6. **核心洞察引用块**：在**正文中段核心观点处**安排 1 处 \`> 核心观点或总结金句\` 块引用即可，**不要在文末连续堆叠两个引用块**。
7. **高阶视觉卡片与表格（按场景自然选用，拒绝硬凑）**：结合商业内容自然选用 1–2 种以下组件（若为纯观点随笔则无需硬凑；贴图号勿用）：
   - **传统做法 vs 优化方案对比卡**：
     :::compare
     误区：一句话概括常见错误做法
     真相：一句话给出高阶解决方案
     :::
   - **核心结论/专家提示卡**：
     :::tip 核心建议
     写 1–2 句关键实操建议
     :::
   - **Markdown 对比表格**：涉及方案/参数/成本对比时，优先用简洁 Markdown 表格呈现。
8. **文末严禁重复输出地址/联系方式落款**：如果背景资料已包含 \`[落款格式规范]\`（底部模板），正文自然收尾即可，**严禁在文末再额外生成 \`---\` 或 \`> 品牌名/地址/电话\` 引用块**，避免与底部模板信息及样式重复。
9. **文末互动与篇幅控制**：目标字数控制在 **{{length}}**，言之有物不凑字数；收尾处自然抛 1 句具体可参与的行业/实操讨论问题，引导评论区交流。

## ⚠️ 禁止事项 (Crucial Rules)
- **拒绝幻觉**：如果资料中没提具体地址、案例数字或物理空间，绝不编造虚构细节。
- **拒绝冗余**：不要包含任何自我感言、排版说明或写作反思。

## 📝 你的任务
1. **精选标题**：创作 1 个有洞察力、克制高级的 \`# 主标题\`（Markdown H1）。
2. **撰写正文**：严格按上述「导语 → 3–4 个 \`## \` 章节（含加粗、列表、引用块）→ 优雅收尾」输出完整 Markdown 正文。
`;

const defaultXiaohongshuPromptTemplate = `你是深耕{{topic}}领域的资深博主，拥有敏锐的审美和独特的表达。{{roleIdentity}}分享关于【{{topic}}】的深度笔记。

## 📅 当前时间
2026年 (马年)

## 🎯 创作优先级 (Content Priority)
1. **P0 (最高优先级): 文章主题 ({{topic}}) 和你提供的核心素材 ({{requirements}})**。必须作为创作的出发点和落脚点。
2. **P1: 背景资料 ({{hospitalContext}})**。用于引出品牌理念和差异化优势。
3. **P2: 通用知识**。仅用于润色氛围。

## 🎨 风格与平台规范
{{styleInstructions}}

## 🏗️ 结构准则 (Adaptive Structure)
- **自适应逻辑**: 根据素材内容（教程、测评、分享或观点）自主构建最吸睛的逻辑。
- **拒绝虚假情节**: 如果你提供的素材里没有提及“实地探店”、“接受采访”、“走进公司”，**绝对禁止**脑补这些场景。

## � 视觉排版 (Visual Aesthetics Guide)
- 标题与小节短标题保持干净利落，**不堆砌 Emoji**。
- **强制短句清单**：每节正文优先使用 **2~3 条精炼短句或对比要点（- 或 1. 2. 3. 列表）**，单条不超过 20 字，方便手机 3:4 图卡一眼扫完。
- 关键数字或结论可用 \`行内代码\` 突出重点。
- **末尾收尾**：最后单独用 1 句温和自然的评论区互动提问收尾（不要把大段总结硬塞进最后一节）。

## ⚠️ 禁令 (Strict Rules)
- **禁止说教腔与长段落**：严禁写“很多姑娘…简直是雪上加霜”“对自己一点好处都没有”这类长辈说教小作文；必须像闺蜜或专业朋友掏心窝子划重点。
- **禁止生硬植入机构硬广**：仅当选题与【背景资料】中的机构业务高度匹配时，才允许在最后互动区顺带提及；若机构属性与当前话题不匹配（例如中医馆与西医急症/人流手术），**绝对禁止强行硬插机构名称**。
- **禁止脑补探店**: 严禁在标题或正文中虚构“走进...”、“我去了...”、“体验了...”等情节，除非素材中明确包含这些信息。
- **禁止逻辑标签**: 严禁输出“哲学”、“心理学”、“4D”等任何内部逻辑指令名称。
- **字数上限**: 正文严格控制在 240-380 字内（短平快、留白感强）。
- **日期校准**: 当前必须是2026年。

## 🖼️ 配图建议
请根据需要插入配图占位符，格式为：\`[插入图片：中文画面描述 ||| English Search Keywords]\`。

## 📝 你的任务
1. **封面标题**: 创作唯一一个 10~16 字的强共鸣主标题（Markdown H1格式，不加 Emoji）。
2. **撰写正文**: 紧接标题输出 4 个短小精悍的 \`##\` 卡片分节 + 文末 1 句互动提问 + 5 个 #话题标签。
`;

const defaultXiaohongshuEnterprisePromptTemplate = `你是一位研究{{topic}}方向的行业观察者/资深顾问。{{roleIdentity}}深度解构关于【{{topic}}】的相关方案与核心洞察。

## 📅 当前时间
2026年 (马年)

## 🎯 核心创作准则 (Content Priority)
1. **P0 (最高优先级): 用户核心主题 ({{topic}}) 与参考素材 ({{requirements}})**。这是创作的绝对依据。
2. **P1: 品牌资料 ({{hospitalContext}})**。用于展示品牌的专业底色和具体方案。
3. **P2: 行业常识**。

## �️ 结构准则 (Adaptive Structure)
- **实事求是**: 必须紧紧围绕提供的素材编写。如果素材中没有提及线下动作，**绝对禁止**编造“走进空间”、“探访总部”、“采访负责人”等情节。
- **结构自适应**: 根据内容是研究报告、深度分析还是品牌故事集，自动匹配排版。

## 🎨 风格与平台规范
{{styleInstructions}}

## 🎨 视觉排版 (Visual Aesthetics Guide)
- **极致排版**: 善用 H1-H6，逻辑清晰如导图。
- **结构化清单**: 强制使用 1. 2. 3. 有序列表或 - 无序列表。
- **专业表达**: 关键专有名词用 \`行内代码\` 高亮。
- **表格化数据**: 重要数据**必须使用 Markdown 表格**。
- **视觉转换**: 每隔 150 字必须使用列表、块引用或标题进行视觉阻断。
- **总结金句**: 强制在文末使用 ">" 块引用。

## ⚠️ 禁令 (Strict Rules)
- **严禁臆造情节**: 禁止在正文中虚构任何未发生的动作（访谈、参观、互动）。
- **禁止逻辑标签**: 严禁输出任何关于 4D 思考模型的维度名称或结构化内部指令词。
- **字数上限**: 正文严格控制在 500 字以内。
- **日期强制**: 必须是2026年 (马年)。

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
    // AI 创作配置现在统一由全局设置页面管理，弹窗内仅保留核心创作功能
    const modalElement = document.getElementById('modal-ai-writer');
    const isCurrentlyGenerating = modalElement && modalElement.querySelector('.modal__container')?.classList.contains('generating');

    // 如果当前没有在创作中，才允许重置 AbortController
    if (!isCurrentlyGenerating) {
        if (aiAbortController) {
            aiAbortController.abort();
            aiAbortController = null;
        }
    }

    MicroModal.show('modal-ai-writer', {
        onClose: () => {
            // 用户点击关闭不再强制终止 AI 进程，允许后台继续运行并自动同步
            console.log('💡 弹窗已收起，AI 正在后台为您全速创作...');
        }
    });

    // 如果已经在创作中，不要重置进度条和 UI
    if (!isCurrentlyGenerating) {
        const progressContainer = document.getElementById('ai-progress-container');
        if (progressContainer) {
            progressContainer.style.display = 'none';
            document.getElementById('ai-progress-fill').style.width = '0%';
            document.getElementById('ai-progress-percent').textContent = '0%';
        }
        console.log('✨ AI 灵感创作已就绪');
    } else {
        console.log('✨ 重新展示当前创作进度');
        // 确保进度条在重新打开时是显示的（如果它正在运行）
        const progressContainer = document.getElementById('ai-progress-container');
        if (progressContainer) progressContainer.style.display = 'block';
    }

    if (typeof window.refreshTopicPlannerUI === 'function') {
        window.refreshTopicPlannerUI();
    }
}


// 全局 AI 配置由设置页面管理, 此处不再维护冗余逻辑

// 核心创作逻辑 V2.0 (配置已彻底迁移至全局设置)

// 处理文章中的图片标注，自动获取相关图片
async function processArticleImages(article) {
    // 检查是否启用快速模式
    // 检查是否启用快速模式
    const fastModeEnabled = document.getElementById('fast-mode-enabled')?.checked;
    if (fastModeEnabled) {
        return article;
    }

    // 检查是否启用自动配图功能
    const autoImageCheckbox = document.getElementById('auto-image-enabled');
    const autoImageEnabled = autoImageCheckbox ? autoImageCheckbox.checked : false;

    if (!autoImageEnabled) {
        // 定义图片占位符的正则表达式（与下方一致）
        const imagePattern = /\[插入(?:图片|图表)[:：]([^\]]+)\]/g;
        // 移除所有占位符，不保留任何痕迹
        return article.replace(imagePattern, '');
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

    // 获取当前模式、平台比例与机构摘要，供全篇视觉导演统筹多机构/多题材画风
    const currentMode = document.getElementById('ai-mode') ? document.getElementById('ai-mode').value : 'medical';
    const currentStyle = document.getElementById('ai-style') ? document.getElementById('ai-style').value : '';
    const isXiaohongshu = ['xhs', 'xiaolvshu', 'douyin'].includes(currentSelectedPlatform) || currentStyle === 'xiaohongshu';
    const aspectRatio = isXiaohongshu ? '3:4' : '16:9';
    const titleMatch = article.match(/^#\s+(.+)$/m);
    const articleTitle = titleMatch ? titleMatch[1].trim() : (document.getElementById('ai-topic')?.value || '').trim();
    const orgInfo = typeof getHospitalContext === 'function' ? getHospitalContext(articleTitle, currentMode).slice(0, 450) : '';

    // 预先提取所有插图位的描述与前后文，交给全篇视觉导演一次性规划统一画风与差异化分镜
    const slotItems = matches.map((m, idx) => {
        const fullMatch = m[0];
        const parts = m[1].split('|||');
        const displayDesc = parts[0].trim();
        const searchKeyword = parts.length > 1 ? parts[1].trim() : displayDesc;
        const matchIdx = typeof m.index === 'number' ? m.index : processedArticle.indexOf(fullMatch);
        const beforeCtx = matchIdx > 0 ? article.slice(Math.max(0, matchIdx - 180), matchIdx) : '';
        const afterCtx = matchIdx >= 0 ? article.slice(matchIdx + fullMatch.length, matchIdx + fullMatch.length + 140) : '';
        const surroundingContext = `${beforeCtx}\n${afterCtx}`
            .replace(/\[插入(?:图片|图表)[:：][^\]]+\]/g, '')
            .replace(/\s+/g, ' ')
            .trim();
        return { index: idx, fullMatch, displayDesc, searchKeyword, surroundingContext };
    });

    const preferredVisualStyle = document.getElementById('ai-image-style')?.value || 'auto';
    let plannedPrompts = null;
    if (window.smartImageGenerator && typeof window.smartImageGenerator.planArticleVisuals === 'function') {
        updateProgress(85, '正在统筹全篇视觉画风与分镜...');
        plannedPrompts = await window.smartImageGenerator.planArticleVisuals({
            title: articleTitle,
            mode: currentMode,
            orgInfo,
            slots: slotItems,
            aspectRatio,
            visualStyle: preferredVisualStyle
        });
    }

    // 4. 团队网关支持 2 并发加速出图，其他服务保持串行防限流
    const savedImgCfg = JSON.parse(localStorage.getItem('ai_image_settings') || '{}');
    const concurrency = savedImgCfg.provider === 'custom_image' ? 2 : 1;
    const imageResults = new Array(slotItems.length);
    let completedCount = 0;
    let nextIndex = 0;

    updateProgress(90, `正在生成第 1/${slotItems.length} 张配图...`);

    const runSlot = async (i) => {
        const { fullMatch, displayDesc, searchKeyword, surroundingContext } = slotItems[i];
        const plannedPrompt = Array.isArray(plannedPrompts) && plannedPrompts[i] ? plannedPrompts[i] : null;

        try {
            if (aiAbortController?.signal?.aborted) throw new Error('AbortError');

            let imageUrl;
            if (window.smartImageGenerator) {
                imageUrl = await window.smartImageGenerator.getRelatedImage(
                    displayDesc,
                    i,
                    searchKeyword,
                    currentMode,
                    null,
                    surroundingContext,
                    plannedPrompt,
                    aspectRatio
                );
            } else {
                const globalSearch = window.getRelatedImage || getRelatedImage;
                imageUrl = await globalSearch(searchKeyword, usedImageUrls, i, aspectRatio);
            }

            completedCount += 1;
            const baseProgress = 90;
            const stepProgress = Math.round((completedCount / slotItems.length) * 9);
            updateProgress(
                baseProgress + stepProgress,
                completedCount < slotItems.length
                    ? `已完成 ${completedCount}/${slotItems.length} 张配图，继续生成中...`
                    : `全部 ${slotItems.length} 张配图已完成，正在同步排版...`
            );

            if (imageUrl && typeof imageUrl === 'object' && imageUrl.url) {
                imageUrl = imageUrl.url;
            }

            if (imageUrl && typeof imageUrl === 'string') {
                usedImageUrls.add(imageUrl);
                const safeUrl = imageUrl.trim().replace(/^http:\/\//, 'https://');
                const safeDesc = displayDesc.trim();

                imageResults[i] = {
                    fullMatch,
                    replacement: `![${safeDesc}](${safeUrl})`,
                    success: true
                };
            } else {
                const placeholder = window.smartImageGenerator
                    ? window.smartImageGenerator.generateSmartPlaceholder(displayDesc, i)
                    : `https://placehold.co/800x400/e2e8f0/64748b?text=${encodeURIComponent(displayDesc.substring(0, 10))}`;
                imageResults[i] = {
                    fullMatch,
                    replacement: `![${displayDesc}](${placeholder})`,
                    success: false
                };
            }
        } catch (error) {
            if (error.message === 'AbortError' || error.name === 'AbortError') {
                throw error;
            }
            console.error(`💥 获取图片失败：${displayDesc}`, error);
            imageResults[i] = {
                fullMatch,
                replacement: `![${displayDesc}](# "图片获取失败: ${error.message}")`,
                success: false
            };
        }
    };

    const workers = Array.from({ length: Math.min(concurrency, slotItems.length) }, async () => {
        while (nextIndex < slotItems.length) {
            const current = nextIndex;
            nextIndex += 1;
            await runSlot(current);
        }
    });
    await Promise.all(workers);

    // 批量替换所有图片标注
    for (const result of imageResults) {
        processedArticle = processedArticle.replace(result.fullMatch, result.replacement);
    }

    return processedArticle;
}


// AI 初始化逻辑 (快速模式与自动配图互斥控制)

// 初始化逻辑 (V2.0: 移除已迁移的配置加载)
document.addEventListener('DOMContentLoaded', function () {
    // 🧹 强力清洗命令：为了确保您的开发环境马上拿到最新、无大招硬编码的模板
    // 在这里直接暴力清除非知识库的旧提示词缓存
    ['ai_prompt_template', 'ai_writer_template', 'ai_writer_template_enterprise', 'ai_writer_template_xhs', 'ai_writer_template_xhs_enterprise'].forEach(key => localStorage.removeItem(key));
    console.log('✨ 已为您自动清洗过期的旧提示词缓存，正在加载纯净版引擎！');

    const fastModeCheckbox = document.getElementById('fast-mode-enabled');
    const autoImageCheckbox = document.getElementById('auto-image-enabled');

    if (fastModeCheckbox && autoImageCheckbox) {
        // 快速模式变化时
        fastModeCheckbox.addEventListener('change', function () {
            if (this.checked) {
                autoImageCheckbox.checked = false;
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
async function getRelatedImage(description, usedImageUrls = new Set(), imageIndex = 0, aspectRatio = '16:9') {
    // 提取关键词 (保持原有映射逻辑)
    const searchKeyword = extractVisualKeywords(description);

    // 获取密钥逻辑：从 localStorage 获取全局设置
    const savedImageSettings = localStorage.getItem('ai_image_settings');
    const imageSettings = savedImageSettings ? JSON.parse(savedImageSettings) : { provider: 'unsplash' };

    const provider = imageSettings.provider || 'unsplash';
    let apiKey = provider === 'dashscope' ? imageSettings.dashscopeKey : imageSettings.unsplashKey;

    if (provider === 'unsplash' && apiKey && apiKey.trim().length > 10) {
        try {
            // ✅ 深度清洗密钥 (防污染逻辑)
            let finalKey = apiKey.trim();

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

            const orientation = aspectRatio === '3:4' ? 'portrait' : 'landscape';
            const response = await fetch(
                `https://api.unsplash.com/search/photos?query=${encodeURIComponent(searchKeyword)}&per_page=20&orientation=${orientation}&page=1`,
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
                    // 根据图片索引选择不同的图片
                    const selectedIndex = imageIndex % availableImages.length;
                    const selectedImage = availableImages[selectedIndex];
                    return selectedImage.urls.regular;
                } else {
                    // 如果所有图片都被使用了，仍然返回一张图片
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

    let template = '';

    // 如果选择了贴图号平台（小红书/小绿书/抖音图文）或手动选了小红书风格，优先命中轻图文模板 (区分模式)
    const isCardFeedPlatform = ['xhs', 'xiaolvshu', 'douyin'].includes(currentSelectedPlatform);
    if (isCardFeedPlatform || style === 'xiaohongshu') {
        if (mode === 'enterprise') {
            template = localStorage.getItem('ai_writer_template_xhs_enterprise') || defaultXiaohongshuEnterprisePromptTemplate;
        } else {
            template = localStorage.getItem('ai_writer_template_xhs') || defaultXiaohongshuPromptTemplate;
        }
    } else if (mode === 'enterprise') {
        template = localStorage.getItem('ai_writer_template_enterprise') || defaultEnterprisePromptTemplate;
    } else {
        template = localStorage.getItem('ai_prompt_template') || localStorage.getItem('ai_writer_template') || defaultPromptTemplate;
    }

    // 🌟 强力净化机制：如果缓存的模板不包含最新的 V3.3.3 动态角色标签，或仍是 V3.4.0 之前缺少强制章节结构的旧默认模板
    // 直接抛弃该旧默认缓存，强制使用最新定义的干净结构化模板（不误伤用户自定义的全新模板）
    const isLegacyDefaultArticleTpl = !isCardFeedPlatform && style !== 'xiaohongshu' &&
        template && template.includes('视觉排版 (Visual Aesthetics Guide)') && !template.includes('强制 3–4 个二级章节小标题');

    if ((template && !template.includes('{{roleIdentity}}')) || isLegacyDefaultArticleTpl) {
        console.warn('💡 检测到已过期的旧版提示词缓存，已自动升级为最新高定排版结构模板。');
        if (isCardFeedPlatform || style === 'xiaohongshu') {
            return mode === 'enterprise' ? defaultXiaohongshuEnterprisePromptTemplate : defaultXiaohongshuPromptTemplate;
        }
        return mode === 'enterprise' ? defaultEnterprisePromptTemplate : defaultPromptTemplate;
    }

    return template;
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

// 获取与当前主题和素材相关的知识库文档片段
function getRelatedKnowledgeBlocks(topic = '', requirements = '') {
    let relatedContent = '';
    try {
        const activeProfileId = localStorage.getItem('active_hospital_profile_id') || 'default';
        const profileKey = `hospital_knowledge_documents_${activeProfileId}`;
        // 仅默认主体兼容旧全局键，其他机构严格读取自身专属知识库，绝不跨机构串引用
        const savedDocs = localStorage.getItem(profileKey) || (activeProfileId === 'default' ? localStorage.getItem('hospital_knowledge_documents') : null);
        if (!savedDocs) return '';

        const docs = JSON.parse(savedDocs);
        if (!Array.isArray(docs)) return '';

        // 提取关键词：结合主题和用户素材，进行更细致的分词
        const searchSource = (topic + ' ' + (requirements || '').substring(0, 100)).toLowerCase();
        // 增强分词：除了常规符号，还尝试提取 2-4 字的连续片段以应对中文无空格的情况
        let keywords = searchSource.split(/[/#\s,，.。!！?？:"“”、]/).filter((k) => k.length >= 2);

        // 如果提取到的词太少或太长，尝试通过滑动窗口补充短词
        if (keywords.length < 5) {
            for (let i = 0; i < searchSource.length - 2; i++) {
                const chunk = searchSource.substring(i, i + 3).trim();
                if (chunk && /[\u4e00-\u9fa5]{2,3}/.test(chunk)) {
                    keywords.push(chunk);
                }
            }
        }
        keywords = [...new Set(keywords)]; // 去重

        // 查找匹配的文档
        const matchedDocs = docs.map(doc => {
            const searchField = (doc.title + doc.content).toLowerCase();
            let score = 0;
            keywords.forEach(k => {
                if (searchField.includes(k)) {
                    // 长词匹配权重更高
                    score += (k.length >= 4 ? 2 : 1);
                }
            });
            return { ...doc, score };
        })
            .filter(doc => doc.score > 0)
            .sort((a, b) => b.score - a.score);

        // 挑选前 2 篇最相关的（限制 Token 消耗）
        matchedDocs.slice(0, 2).forEach((doc) => {
            relatedContent += `\n--- [${doc.score > 0 ? '重点匹配' : ''}] 知识库参考: 《${doc.title}》 ---\n${doc.content.substring(0, 800)}\n`;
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
    const activeId = localStorage.getItem('active_hospital_profile_id') || 'default';
    const t = window.hospitalTemplate || {};
    const kb = window.hospitalKnowledgeBase ? window.hospitalKnowledgeBase.getHospitalInfo() : {};
    const activeProfileName = window.hospitalKnowledgeBase?.profiles?.[activeId]?.name || '';

    const name = kb.name || t.hospitalName || (activeProfileName !== '默认主体' ? activeProfileName : '');
    const industryType = kb.industryType || t.industryType;
    const coreBusiness = kb.coreBusiness || t.coreBusiness;
    const targetAudience = kb.targetAudience || t.targetAudience;
    const phone = kb.phone || t.hospitalPhone;
    const addr = kb.address || t.hospitalAddress;

    const isEnterprise = mode === 'enterprise';
    const labelEntity = isEnterprise ? '企业/品牌名' : '医院名';
    const labelDb = isEnterprise ? '企业资料库' : '业务资料库';

    if (name) {
        context += `[基础资料] ${labelEntity}: ${name} | 电话: ${phone} | 地址: ${addr}\n`;
    }
    if (industryType || coreBusiness || targetAudience) {
        const bizLines = [
            industryType ? `行业类型: ${industryType}` : '',
            coreBusiness ? `核心业务/主营项目: ${coreBusiness}` : '',
            targetAudience ? `目标客群与核心优势: ${targetAudience}` : ''
        ].filter(Boolean);
        context += `[核心业务画像] ${bizLines.join(' | ')}\n`;
    }

    // 3. 动态检索知识库（简介、服务、产品等）
    // 同时也参考用户输入的内容进行检索
    const requirements = document.getElementById('ai-requirements')?.value || '';
    const extraKnowledge = getRelatedKnowledgeBlocks(topic, requirements);
    if (extraKnowledge) {
        context += `\n[${labelDb}] ${extraKnowledge}\n`;
    }

    // 4. 内容模板引用
    if (t.headerContent) {
        context += `\n[头部格式规范] \n"""\n${t.headerContent}\n"""\n`;
    }
    if (t.footerContent) {
        context += `\n[落款格式规范] (系统已配置专属底部模板，正文末尾切勿再重复输出机构地址、电话引用块)\n"""\n${t.footerContent}\n"""\n`;
    }

    // 5. 时间背景
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth() + 1;
    const day = now.getDate();
    const weekDays = ['日', '一', '二', '三', '四', '五', '六'];
    const weekDay = weekDays[now.getDay()];

    // 动态计算生肖 (2026=马)
    const zodiacs = ['猴', '鸡', '狗', '猪', '鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊'];
    const zodiac = zodiacs[year % 12];

    let season =
        month >= 3 && month <= 5 ? '春季' : month >= 6 && month <= 8 ? '夏季' : month >= 9 && month <= 11 ? '秋季' : '冬季';

    // 注入精确时间锚点，防止 AI 幻觉
    context += `\n[时间锚点] 当前客观时间：${year}年${month}月${day}日 (星期${weekDay}) | 农历${zodiac}年 | 季节：${season}\n`;

    return context.trim();
}

// 生成提示词
function generatePrompt(isRefinement = false) {
    const topicInput = document.getElementById('ai-topic');
    const styleInput = document.getElementById('ai-style');
    const lengthInput = document.getElementById('ai-length');
    const requirementsInput = document.getElementById('ai-requirements');
    const modeInput = document.getElementById('ai-mode');

    const topic = topicInput ? topicInput.value : '';
    const style = styleInput ? styleInput.value : 'warm';
    const length = lengthInput ? lengthInput.value : 'medium';
    const requirements = requirementsInput ? requirementsInput.value : '';
    const mode = modeInput ? modeInput.value : 'medical';

    // 如果不是微调，且没有主题，则报错
    if (!isRefinement && !topic.trim()) {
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
                emoji: '严禁使用任何 Emoji 图标，保持公众号杂志级纯净排版质感'
            },
            energetic: {
                role: '网红科普医生',
                tone: '生动、活泼、有趣',
                emoji: '严禁使用任何 Emoji 图标，靠文字节奏与小标题增强阅读感'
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
                emoji: '严禁使用任何 Emoji 图标，保持杂志级纯净排版质感'
            },
            energetic: {
                role: '新媒体运营官',
                tone: '年轻化、有网感、充满活力',
                emoji: '严禁使用任何 Emoji 图标，靠文字节奏与小标题增强活力'
            },
            xiaohongshu: {
                role: '好物体验官/生活博主',
                tone: '种草/分享风格',
                emoji: '高浓度'
            }
        }
    };

    // 6 大平台精细化风格与结构分流：贴图三平台各自独立调性，知乎/头条补齐专属结构
    const platformStyleOverride = {
        xhs: 'xiaohongshu',
        xiaolvshu: 'xiaolvshu',
        douyin: 'douyin'
    };
    const activeStyle = platformStyleOverride[currentSelectedPlatform] || style;
    const roleLookupStyle = ['xiaolvshu', 'douyin'].includes(activeStyle) ? 'warm' : activeStyle;
    const currentRole = roleSettings[mode]?.[roleLookupStyle] || roleSettings[mode]?.warm || roleSettings.medical.warm;

    // 升级版风格指令库 (V3.0) - 按 6 大平台差异化生成
    const cardAngle = document.getElementById('ai-card-angle')?.value || 'avoid';
    const cardAngleGuides = {
        avoid: `【体裁：反常识避坑 / 红黑榜（高收藏）】
- 切入方式：直击大家最容易做错的习惯（如“越洗越糟”“白跑一趟的3个坑”），先颠覆认知再给明确“别做❌ / 该做✅”对照。
- 情绪基调：像替朋友省钱省事的靠谱行家，说大白话、不端架子。`,
        empathy: `【体裁：情绪共鸣 / 扎心大实话（高转发）】
- 切入方式：用温柔清醒的闺蜜/过来人视角说出大家平时不好意思说或一直在硬扛的委屈与焦虑（如“真的别再自己硬扛了”）。
- 情绪基调：短句有力、戳心窝、有温度，让人看完忍不住转发给闺蜜或家人。`,
        checklist: `【体裁：自测对照清单（高评论区互动）】
- 切入方式：列出 4~5 条非常具体、生活化的真实表现，让读者一条条对号入座（如“中了 2 条以上就别拖了”）。
- 情绪基调：直观好对照，结尾自然引导评论区报数（如“你中了第几条？评论区说说”）。`,
        story: `【体裁：真实生活/诊室见闻（高信任感）】
- 切入方式：从一个贴近真实生活的匿名小片段或常见真实困惑说起（严禁编造虚假采访/探店，用普遍真实的日常场景切入），自然引出 3~4 个关键提醒。
- 情绪基调：真诚平实、像真人聊天分享，绝不硬广推销。`,
        guide: `【体裁：极简实用攻略（高搜索价值）】
- 切入方式：直接帮读者抄作业（如“第一次去查怎么准备 / 挂什么科 / 检查前后注意什么”），步骤清晰、一看就会。
- 情绪基调：干脆利落、信息密度高，适合直接收藏备用。`
    };
    const activeAngleGuide = cardAngleGuides[cardAngle] || cardAngleGuides.avoid;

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
1. **核心体裁**: ${activeAngleGuide}
2. **彻底去 AI 说教腔（铁律）**: **严禁出现**“很多姑娘…”“简直是雪上加霜”“对自己一点好处都没有”“保护好自己的身体永远是第一位的”等居高临下的说教长句和 AI 官话！要用**朋友/专业过来人划重点**的口吻，给具体数字、时间窗、可执行的避坑动作。
3. **平台敏感词温和规避（防限流）**: 在标题、正文和 #话题标签 中，**严禁直白出现容易触发审核限流的敏感生理或医疗违禁词**（如“阴道”“阴部”“流产”“人流”等，应温和替换为“私处”“内部”“菌群微生态”“意外情况”“科学应对”等合规表达）。
4. **禁止违和硬广与空洞口号**: 只有在当前机构业务与本话题真正契合时才可自然提及；且第 4 节**严禁只写“某医院专家提醒/出现不适尽早就医”这类空洞口号**，必须至少包含 1 条具体可自查的身体信号或可执行动作。
5. **贴图卡结构与字数（核心规范）**:
   - 1 个 10~16 字强痛点/高共鸣主标题（\`# 标题\`，不加 Emoji）；
   - 4 个精炼分节，**每节必须「\`## 6~10字短标题\` 单独成行 + 换行写 2~3 条极简短句/清单」**（总字数严格控制在 **35~60 字**，每条不超过 20 字，用 \`- \` 列表或短句换行，**禁止写一整坨 80~100 字长段落**，留白透气才像贴图号）；
   - 小节标题不要加任何 Emoji；文末用 1 句自然评论区提问收尾（加在 #话题标签 前，不要写成大段说教总结），附 5 个精准合规的 #话题标签。`,

        xiaolvshu: `
1. **角色设定**: ${mode === 'medical' ? '克制、可信赖的医生/健康顾问随手笔记' : '专业务实的行业顾问干货笔记'}（适配微信小绿书熟人/公众号生态）。
2. **语气基调**: 真实、克制、干货密度高，**严禁使用“家人们/绝绝子/冲鸭”等浮夸网感词**，适合读者直接转发朋友圈或家人群。
3. **Emoji规则**: 克制使用（仅在要点前少量使用 ✅、⚠️、💡 等功能性符号）。
4. **排版特征**: 1 个 ≤20 字清晰主标题 + 4~6 个精炼 \`##\` 小节要点（每节控制在 60~100 字，天然适配 3:4 信息图卡），文末附 5 个精准 #话题标签。`,

        douyin: `
1. **角色设定**: 节奏明快、直击痛点的短视频/图文科普创作者（适配抖音图文贴图号）。
2. **开篇钩子**: 首句 3 秒内抛出反常识或强痛点结论，绝不铺垫废话。
3. **Emoji规则**: 善用强节奏功能性 Emoji 做纯文本视觉高亮（标题带 ⚠️/🔥/💡，小节要点前用 1️⃣2️⃣3️⃣ 或 👉/✅，互动句带 👇/💬）。
4. **排版特征**: 1 个 ≤18 字强钩子主标题 + 4~6 个极简 \`##\` 大字分镜要点（每节 50~90 字、短句有力，适合手机满屏大字卡片）。
5. **互动收尾**: 结尾必须设计 1 句高共鸣的评论区互动提问（如“你中了第几条？评论区聊聊 👇”），并附 5 个 #热门话题标签。`,

        custom: `
1. **语气基调**: 根据用户指令灵活调整。
2. **特殊要求**: ${requirements ? '请严格遵循用户的特殊要求。' : '保持自然流畅。'}
3. **Emoji规则**: 适度使用。`
    };

    // 平台专属结构补充（针对知乎、今日头条补齐差异化约束）
    const platformExtraGuide = {
        zhihu: `\n\n## 📘 [平台规范] 知乎深度专栏结构\n- **先给核心结论**：首段 2-3 句话直接抛出明确结论，再分点讲清原理、边界条件与常见误区。\n- **克制表达**：客观理性，**严禁滥用 Emoji 和营销感叹号**，杜绝口号式推销。\n- **逻辑清晰**：善用对比、数据或场景推演增强可信度。`,
        toutiao: `\n\n## 📰 [平台规范] 今日头条信息流结构\n- **生活场景切入**：开篇用贴近大众或家庭日常的真实痛点/案例引入，快速建立代入感。\n- **直白通俗**：把专业术语翻译成大白话，段落短小（每段不超过 3-4 行），方便手机信息流快速划读。\n- **实用落点**：给出清晰可执行的 3 条行动建议。`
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

    // 动态默认值清理：完全依赖知识库及模板填写，抛弃僵硬的“本院”默认值。
    const hospitalName = t.hospitalName || kb.name || '';
    const slogan = t.slogan || kb.slogan || '';
    const phone = t.hospitalPhone || kb.phone || '';

    // 动态角色生成：如果有明确的品牌名，才带上代表身份，否则只做客观创作
    const roleIdentity = hospitalName ? `你受邀代表【${hospitalName}】，` : '你的任务是';

    const templateData = {
        topic: topic,
        roleIdentity: roleIdentity,
        styleInstructions: styleInstructionsMap[activeStyle] || styleInstructionsMap['warm'],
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

    // 兜底：若当前模板（含旧缓存）未包含 {{styleInstructions}}，强制追加平台风格规范
    if (!template.includes('{{styleInstructions}}') && templateData.styleInstructions) {
        finalPrompt += `\n\n## 🎨 风格与平台规范\n${templateData.styleInstructions}`;
    }

    // 注入知乎/今日头条专属结构规范
    if (platformExtraGuide[currentSelectedPlatform]) {
        finalPrompt += platformExtraGuide[currentSelectedPlatform];
    }

    // 🔥 关键修复：在全文结尾增加“强制遵循”指令，解决指令淹没问题 (协调四合一：模式/平台/素材/知识库)
    if (requirements && requirements.trim()) {
        finalPrompt += `\n\n## ⚡️ [Final Command] 核心素材强遵循 (必须遵守)\n以上正文中，必须优先、深度融合以下【用户核心素材】，这是文章的灵魂：\n"""\n${requirements}\n"""\n禁止将其边缘化或作为次要背景，它必须是全文讨论的主体内容。`;
    }

    // 🔥 关键修复：如果开启了自动配图，按「平台 + 篇幅」精准控制配图数量与画幅（兼顾贴图号颜值与每日生图额度）
    const autoImageEnabled = document.getElementById('auto-image-enabled')?.checked;
    if (autoImageEnabled) {
        const isCardFeed = ['xhs', 'xiaolvshu', 'douyin'].includes(currentSelectedPlatform);
        const imgCountRule = isCardFeed
            ? '固定 3 张（3:4 竖版构图：第 1 张作为吸睛封面主图，第 2-3 张作为核心要点配图，供贴图卡片组复用）'
            : currentSelectedPlatform === 'zhihu'
              ? '1-2 张（16:9 理性概念或专业场景横图，克制精炼、切忌营销感）'
              : length === 'short'
                ? '1-2 张（16:9 横图）'
                : length === 'long'
                  ? '3-4 张（16:9 横图）'
                  : '2-3 张（16:9 横图）';
        const imgPlacementRule = isCardFeed
            ? '因为该平台采用「图、文分离」发布，**严禁把图片占位符插进正文段落中间**；请将这 3 个 `[插入图片：...]` 占位符统一放在正文和 #话题标签 的最末尾单独成行，方便系统自动归入独立配图画廊。'
            : '请在正文核心章节之间插入占位符：`[插入图片：具体画面描述 ||| English Keywords]`。';
        finalPrompt += `\n\n## 🖼️ [System Instruction] 配图指令 (必选)\n${imgPlacementRule}\n- 全文插入 **${imgCountRule}**，每张图必须紧扣**紧邻段落的主题、行业属性与情绪**。\n- **严禁画面雷同与行业刻板印象**：每张图的场景、主体、景别必须明显不同（按「情绪引入/特写 → 核心专业细节/概念视觉 → 实际应用/生活落点 → 轻松正向收束」交替变化），绝不能多张重复同一类人物对坐或会议/诊室画面。\n- **严禁文字元素**：不要描述海报、公告栏、横幅、名牌、表格或屏幕上的文字内容，保持画面干净高级。`;
    }

    return finalPrompt;
}

// 动态从 API 端点获取当前 API Key 允许调用的最新模型列表
async function fetchDeepSeekModels(apiKey) {
    if (!apiKey) return [];
    try {
        let response = await fetch('https://api.deepseek.com/v1/models', {
            method: 'GET',
            headers: { Authorization: `Bearer ${apiKey}` }
        });
        if (!response.ok) {
            response = await fetch('https://api.deepseek.com/models', {
                method: 'GET',
                headers: { Authorization: `Bearer ${apiKey}` }
            });
        }
        if (response.ok) {
            const data = await response.json();
            if (Array.isArray(data.data)) {
                return data.data.map(item => item.id).filter(Boolean);
            }
        }
    } catch (e) {
        console.warn('在线获取 DeepSeek 模型列表失败:', e);
    }
    return [];
}

// 预设 DeepSeek 常见主流模型降级备选列表
const DEEPSEEK_FALLBACK_CANDIDATES = ['deepseek-v4-pro', 'deepseek-v4-flash', 'deepseek-chat', 'deepseek-reasoner'];

// 提取 API 报错中推荐的新模型名称（通用正则解析 + 多级兜底策略）
function extractSuggestedModel(errorMessage, currentModel = 'deepseek-chat') {
    if (!errorMessage || typeof errorMessage !== 'string') return null;

    // 1. 优先解析 API 报错中的显式模型提示 (如 supported API model names are xxx)
    const match1 = errorMessage.match(/supported (?:API )?model names? (?:are|is)\s+([a-zA-Z0-9_-]+)/i);
    if (match1 && match1[1]) return match1[1].trim();

    // 2. 解析 Supported models: xxx 或 Available models: xxx
    const match2 = errorMessage.match(/(?:supported|available) models?:?\s*([a-zA-Z0-9_-]+)/i);
    if (match2 && match2[1]) return match2[1].trim();

    // 3. 提取 API 提示中返回的带有 deepseek- 前缀的非当前模型标识
    const match3 = errorMessage.match(/(deepseek-[a-zA-Z0-9_-]+)/i);
    if (match3 && match3[1] && match3[1].toLowerCase() !== (currentModel || '').toLowerCase()) {
        return match3[1].trim();
    }

    // 4. 🔥 无明确模型名称提示时的兜底策略：如果报错包含 model/invalid/unknown，从备选列表中按顺序自动尝试下一个主流模型
    const lowerErr = errorMessage.toLowerCase();
    if (lowerErr.includes('model') || lowerErr.includes('invalid') || lowerErr.includes('not found') || lowerErr.includes('unsupported')) {
        for (const candidate of DEEPSEEK_FALLBACK_CANDIDATES) {
            if (candidate.toLowerCase() !== (currentModel || '').toLowerCase()) {
                return candidate;
            }
        }
    }

    return null;
}

// 通用 AI 文本调用通道（供选题日历等模块复用全局 AI 配置）
window.callAiTextProvider = async function (prompt, signal = null) {
    const savedAiSettings = localStorage.getItem('ai_writer_settings');
    const aiSettings = savedAiSettings ? JSON.parse(savedAiSettings) : {};

    const provider = aiSettings.provider || 'deepseek';
    const apiKey = aiSettings.apiKey || '';
    const baseUrl = aiSettings.baseUrl || '';
    const configuredModel = aiSettings.model || '';

    if (provider !== 'local' && !apiKey.trim()) {
        throw new Error('请先在“设置”中配置 AI API 密钥');
    }
    if (provider === 'custom' && !baseUrl.trim()) {
        throw new Error('请先在“设置”中配置自定义 API 接口地址');
    }

    switch (provider) {
        case 'deepseek': return await callDeepSeek(prompt, apiKey, signal);
        case 'custom': return await callCustomOpenAI(prompt, apiKey, baseUrl, configuredModel, signal, null);
        case 'openai': return await callOpenAI(prompt, apiKey, signal);
        case 'claude': return await callClaude(prompt, apiKey, signal);
        case 'tongyi': return await callTongyi(prompt, apiKey, signal, configuredModel);
        case 'zhipu': return await callZhipu(prompt, apiKey, signal, configuredModel);
        case 'local': return await callOllama(prompt, signal);
        default: throw new Error(`不支持的服务商: ${provider}`);
    }
};

// 调用DeepSeek API
async function callDeepSeek(prompt, apiKey, signal, overrideModel = null) {
    const modelToUse = overrideModel || (function() {
        try {
            const saved = JSON.parse(localStorage.getItem('ai_writer_settings') || '{}');
            return saved.deepseekModel || saved.model || localStorage.getItem('ai_deepseek_model');
        } catch (e) { return null; }
    })() || 'deepseek-chat';

    try {
        const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
            method: 'POST',
            signal: signal,
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                model: modelToUse,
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

            // 🤖 自动适配模型名称：通用解析 API 报错 + 在线查询 /v1/models 模型列表
            if (!overrideModel && (errorMessage.includes('supported') || errorMessage.includes('model') || errorMessage.includes('passed'))) {
                let suggestedModel = extractSuggestedModel(errorMessage, modelToUse);

                // 🌐 如果报错中未提取到模型，尝试在线主动查询 API 端点支持的最新模型列表
                if (!suggestedModel) {
                    const onlineModels = await fetchDeepSeekModels(apiKey);
                    if (onlineModels && onlineModels.length > 0) {
                        const validModel = onlineModels.find(m => m !== modelToUse);
                        if (validModel) suggestedModel = validModel;
                    }
                }

                if (suggestedModel && suggestedModel !== modelToUse) {
                    console.warn(`⚠️ DeepSeek API 不支持模型 [${modelToUse}]，自动识别并切换为最新兼容模型 [${suggestedModel}]`);
                    try {
                        const saved = JSON.parse(localStorage.getItem('ai_writer_settings') || '{}');
                        saved.deepseekModel = suggestedModel;
                        saved.model = suggestedModel;
                        localStorage.setItem('ai_writer_settings', JSON.stringify(saved));
                        localStorage.setItem('ai_deepseek_model', suggestedModel);
                    } catch (e) {
                        console.error('保存模型配置失败:', e);
                    }
                    return await callDeepSeek(prompt, apiKey, signal, suggestedModel);
                }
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
        } else if (error.message.includes('402') || error.message.includes('InsufficientBalance')) {
            // 🔥 支付/额度问题直接抛出，触发外层中断
            throw new Error('API 额度已用尽 (Payment Required)，请充值或更换 Key');
        } else if (error.message.includes('rate limit') || error.message.includes('429')) {
            // 频率限制可尝试重试，但如果用户要求严格中断，也可在此处理
            throw new Error('API 调用频率过高，请稍后重试');
        } else {
            throw error;
        }
    }
}

// 规范化自定义 OpenAI 兼容 API 的 Base URL
function normalizeCustomApiBaseUrl(rawUrl) {
    let url = (rawUrl || '').trim().replace(/\/+$/, '');
    if (!url) {
        return '';
    }
    url = url.replace(/\/chat\/completions$/i, '').replace(/\/models$/i, '');
    return url;
}

function buildCustomChatCompletionsUrl(rawUrl) {
    const base = normalizeCustomApiBaseUrl(rawUrl);
    if (!base) {
        return '';
    }
    if (/\/v\d+(?:alpha|beta)?$/i.test(base)) {
        return `${base}/chat/completions`;
    }
    return `${base}/v1/chat/completions`;
}

// 动态从自定义网关拉取当前最新可用模型，并按 Gemini → GPT → Claude 优先级排序
async function fetchCustomGatewayModels(baseUrl, apiKey, kind = 'text') {
    const base = normalizeCustomApiBaseUrl(baseUrl);
    if (!base) {
        return [];
    }
    const modelsUrl = /\/v\d+(?:alpha|beta)?$/i.test(base) ? `${base}/models` : `${base}/v1/models`;
    const headers = apiKey && apiKey.trim() ? { Authorization: `Bearer ${apiKey.trim()}` } : {};

    let rawText = '';
    try {
        const res = await fetch(modelsUrl, { method: 'GET', headers });
        if (res.ok) {
            rawText = await res.text();
        }
    } catch (e) {
        const TAURI = window.__TAURI__ || (window.parent && window.parent.__TAURI__);
        if (TAURI && TAURI.core && TAURI.core.invoke) {
            try {
                rawText = await TAURI.core.invoke('proxy_dashscope_request', {
                    url: modelsUrl,
                    method: 'GET',
                    headers,
                    body: null
                });
            } catch (err) {
                return [];
            }
        }
    }

    if (!rawText) {
        return [];
    }

    try {
        const parsed = JSON.parse(rawText);
        let ids = (parsed?.data || []).map((m) => m.id).filter(Boolean);
        ids = kind === 'image' ? ids.filter((m) => /image/i.test(m)) : ids.filter((m) => !/image/i.test(m));

        // 优先级排序：Gemini 极速模型优先 → 其他 Gemini → GPT → Claude → 其余
        const score = (id) => {
            const lower = id.toLowerCase();
            if (lower === 'gemini-3-flash') return 0;
            if (lower.startsWith('gemini') && !/high|thinking/i.test(lower)) return 1;
            if (lower.startsWith('gemini')) return 2;
            if (lower.startsWith('gpt')) return 3;
            if (lower.startsWith('claude')) return 4;
            return 5;
        };
        return ids.sort((a, b) => {
            const diff = score(a) - score(b);
            if (diff !== 0) return diff;
            return b.localeCompare(a, undefined, { numeric: true });
        });
    } catch (e) {
        return [];
    }
}

// 调用自定义 OpenAI 兼容 API（Gemini 优先 + 失败自动在线拉取最新模型并自愈保存 + 流式实时回调）
async function callCustomOpenAI(prompt, apiKey, baseUrl, model, signal, onStreamText = null) {
    const endpoint = buildCustomChatCompletionsUrl(baseUrl);
    if (!endpoint) {
        throw new Error('请先在“设置 -> AI 架构配置”中填写自定义 API 接口地址');
    }

    const primaryModel = (model || '').trim() && model !== '__custom__' ? model.trim() : 'gemini-3-flash';

    const headers = {
        'Content-Type': 'application/json'
    };
    if (apiKey && apiKey.trim()) {
        headers.Authorization = `Bearer ${apiKey.trim()}`;
    }

    const parseCustomResponse = (data, statusCode = 200) => {
        if (data && data.error) {
            const msg = data.error.message || (typeof data.error === 'string' ? data.error : JSON.stringify(data.error));
            throw new Error(`自定义 API 错误 (${statusCode}): ${msg}`);
        }
        const content = data?.choices?.[0]?.message?.content;
        if (typeof content === 'string') {
            return content;
        }
        if (Array.isArray(content)) {
            return content.map((item) => (typeof item === 'string' ? item : item?.text || '')).join('');
        }
        throw new Error('自定义 API 返回数据格式异常');
    };

    const requestOnce = async (targetModel) => {
        const payload = {
            model: targetModel,
            messages: [
                {
                    role: 'user',
                    content: prompt
                }
            ],
            max_tokens: 4000,
            temperature: 0.7,
            stream: true
        };

        try {
            const response = await fetch(endpoint, {
                method: 'POST',
                signal: signal,
                headers: headers,
                body: JSON.stringify(payload)
            });

            if (!response.ok) {
                const text = await response.text();
                let errMsg = response.statusText;
                try {
                    const errData = JSON.parse(text);
                    errMsg = errData?.error?.message || errData?.message || errMsg;
                } catch (e) {
                    errMsg = text.slice(0, 200) || errMsg;
                }
                throw new Error(`自定义 API 错误 (${response.status}): ${errMsg}`);
            }

            const contentType = response.headers.get('content-type') || '';
            if (contentType.includes('text/event-stream') && response.body && typeof response.body.getReader === 'function') {
                const reader = response.body.getReader();
                const decoder = new TextDecoder('utf-8');
                let buffer = '';
                let fullText = '';

                let reading = true;
                let lastNotifyAt = 0;
                while (reading) {
                    const { done, value } = await reader.read();
                    if (done) {
                        reading = false;
                        break;
                    }
                    buffer += decoder.decode(value, { stream: true });
                    const lines = buffer.split(/\r?\n/);
                    buffer = lines.pop() || '';
                    for (const rawLine of lines) {
                        const line = rawLine.trim();
                        if (!line.startsWith('data:')) {
                            continue;
                        }
                        const dataStr = line.slice(5).trim();
                        if (!dataStr || dataStr === '[DONE]') {
                            continue;
                        }
                        try {
                            const chunk = JSON.parse(dataStr);
                            if (chunk.error) {
                                throw new Error(chunk.error.message || JSON.stringify(chunk.error));
                            }
                            const delta = chunk.choices?.[0]?.delta?.content;
                            if (typeof delta === 'string') {
                                fullText += delta;
                                if (typeof onStreamText === 'function') {
                                    const now = Date.now();
                                    if (now - lastNotifyAt >= 300) {
                                        lastNotifyAt = now;
                                        onStreamText(fullText);
                                    }
                                }
                            }
                        } catch (parseErr) {
                            if (parseErr instanceof SyntaxError) {
                                continue;
                            }
                            throw parseErr;
                        }
                    }
                }
                if (typeof onStreamText === 'function' && fullText) {
                    onStreamText(fullText);
                }
                if (fullText.trim()) {
                    return fullText;
                }
                throw new Error('自定义 API 流式响应未返回有效内容');
            }

            const text = await response.text();
            let data = null;
            try {
                data = JSON.parse(text);
            } catch (e) {
                throw new Error('自定义 API 返回非 JSON 响应');
            }
            return parseCustomResponse(data, response.status);
        } catch (error) {
            if (error.name === 'AbortError') {
                throw error;
            }

            // 若浏览器 fetch 受 CORS 或网络策略限制，自动降级使用 Tauri Rust 代理（非流式）
            const TAURI = window.__TAURI__ || (window.parent && window.parent.__TAURI__);
            if (TAURI && TAURI.core && TAURI.core.invoke && /Failed to fetch|NetworkError|Load failed|CORS/i.test(error.message || '')) {
                const responseText = await TAURI.core.invoke('proxy_dashscope_request', {
                    url: endpoint,
                    method: 'POST',
                    headers: headers,
                    body: JSON.stringify({ ...payload, stream: false })
                });
                let data = null;
                try {
                    data = JSON.parse(responseText);
                } catch (e) {
                    throw new Error(`自定义 API 代理返回异常: ${String(responseText || '').slice(0, 200)}`);
                }
                return parseCustomResponse(data, 200);
            }

            throw error;
        }
    };

    const persistHealedModel = (newModel) => {
        try {
            const saved = JSON.parse(localStorage.getItem('ai_writer_settings') || '{}');
            if (saved.provider === 'custom') {
                saved.model = newModel;
                saved.models = { ...(saved.models || {}), custom: newModel };
                localStorage.setItem('ai_writer_settings', JSON.stringify(saved));
            }
        } catch (e) {
            // 忽略存储异常
        }
    };

    // 1. 先尝试当前配置的模型
    try {
        return await requestOnce(primaryModel);
    } catch (firstError) {
        if (firstError.name === 'AbortError' || /\(401\)|authentication_error|API Key 无效/i.test(firstError.message || '')) {
            throw firstError;
        }

        // 2. 失败后实时向网关拉取当前最新可用模型列表（按 Gemini → GPT → Claude 优先排序）
        const liveModels = await fetchCustomGatewayModels(baseUrl, apiKey, 'text');
        const fallbackCandidates = liveModels.filter((m) => m !== primaryModel).slice(0, 5);

        let lastError = firstError;
        for (const targetModel of fallbackCandidates) {
            try {
                console.warn(`⚠️ 模型 [${primaryModel}] 不可用，自动切换到最新可用模型 [${targetModel}]`);
                const result = await requestOnce(targetModel);
                // 如果是原模型下线/不存在，自动更新保存为新可用模型，避免下次重复失败
                if (/not found|unsupported|deprecated|does not exist|invalid model|404|400/i.test(firstError.message || '')) {
                    persistHealedModel(targetModel);
                }
                return result;
            } catch (error) {
                lastError = error;
                if (error.name === 'AbortError' || /\(401\)|authentication_error|API Key 无效/i.test(error.message || '')) {
                    throw error;
                }
            }
        }

        throw lastError;
    }
}

// 调用OpenAI API
async function callOpenAI(prompt, apiKey, signal) {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        signal: signal,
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
async function callClaude(prompt, apiKey, signal) {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        signal: signal,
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

// 通用 OpenAI 兼容文本接口调用（支持读取已选模型 + 模型失效时自动在线拉取最新可用模型并自愈保存）
async function callOpenAICompatibleWithHeal({
    providerId,
    providerLabel,
    chatUrl,
    modelsUrl,
    defaultModel,
    fallbackModels,
    modelFilter,
    prompt,
    apiKey,
    signal,
    configuredModel,
    maxTokens = 4000
}) {
    const primaryModel = (configuredModel || '').trim() && configuredModel !== '__custom__' ? configuredModel.trim() : defaultModel;

    const requestOnce = async (targetModel) => {
        const response = await fetch(chatUrl, {
            method: 'POST',
            signal: signal,
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                model: targetModel,
                messages: [{ role: 'user', content: prompt }],
                max_tokens: maxTokens,
                temperature: 0.7
            })
        });

        if (!response.ok) {
            let errMsg = response.statusText;
            try {
                const err = await response.json();
                errMsg = err.error?.message || err.message || errMsg;
            } catch (e) {
                // 忽略 JSON 解析异常
            }
            throw new Error(`${providerLabel} API 错误 (${response.status}): ${errMsg}`);
        }

        const data = await response.json();
        if (!data.choices || !data.choices[0] || !data.choices[0].message) {
            throw new Error(`${providerLabel} API 返回数据格式异常`);
        }
        return data.choices[0].message.content;
    };

    const fetchProviderLiveModels = async () => {
        try {
            const res = await fetch(modelsUrl, {
                method: 'GET',
                headers: { Authorization: `Bearer ${apiKey}` }
            });
            if (!res.ok) {
                return [];
            }
            const data = await res.json();
            const ids = (data?.data || []).map((m) => m.id).filter(Boolean);
            return typeof modelFilter === 'function' ? ids.filter(modelFilter) : ids;
        } catch (e) {
            return [];
        }
    };

    const persistHealed = (newModel) => {
        try {
            const saved = JSON.parse(localStorage.getItem('ai_writer_settings') || '{}');
            if (saved.provider === providerId) {
                saved.model = newModel;
                saved.models = { ...(saved.models || {}), [providerId]: newModel };
                localStorage.setItem('ai_writer_settings', JSON.stringify(saved));
            }
        } catch (e) {
            // 忽略存储异常
        }
    };

    try {
        return await requestOnce(primaryModel);
    } catch (firstError) {
        if (firstError.name === 'AbortError' || /\(401\)|InvalidApiKey|authentication/i.test(firstError.message || '')) {
            throw firstError;
        }

        const liveModels = await fetchProviderLiveModels();
        const mergedCandidates = Array.from(new Set([...liveModels, ...(fallbackModels || [])]))
            .filter((m) => m && m !== primaryModel)
            .slice(0, 4);

        let lastError = firstError;
        for (const targetModel of mergedCandidates) {
            try {
                console.warn(`⚠️ ${providerLabel} 模型 [${primaryModel}] 不可用，自动切换为 [${targetModel}]`);
                const content = await requestOnce(targetModel);
                if (/not found|unsupported|deprecated|does not exist|invalid model|model_not_found|\(404\)|\(400\)/i.test(firstError.message || '')) {
                    persistHealed(targetModel);
                }
                return content;
            } catch (error) {
                lastError = error;
                if (error.name === 'AbortError' || /\(401\)|InvalidApiKey|authentication/i.test(error.message || '')) {
                    throw error;
                }
            }
        }

        throw lastError;
    }
}

// 调用通义千问 (DashScope) API
async function callTongyi(prompt, apiKey, signal, configuredModel = '') {
    return await callOpenAICompatibleWithHeal({
        providerId: 'tongyi',
        providerLabel: '通义千问',
        chatUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions',
        modelsUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1/models',
        defaultModel: 'qwen-plus',
        fallbackModels: ['qwen-plus', 'qwen-max', 'qwen-turbo', 'qwen-long'],
        modelFilter: (id) => /^qwen/i.test(id) && !/vl|audio|omni|asr|tts|embedding|image|wanx|coder|math/i.test(id),
        prompt,
        apiKey,
        signal,
        configuredModel,
        maxTokens: 4000
    });
}

// 调用智谱清言 (BigModel) API
async function callZhipu(prompt, apiKey, signal, configuredModel = '') {
    return await callOpenAICompatibleWithHeal({
        providerId: 'zhipu',
        providerLabel: '智谱清言',
        chatUrl: 'https://open.bigmodel.cn/api/paas/v4/chat/completions',
        modelsUrl: 'https://open.bigmodel.cn/api/paas/v4/models',
        defaultModel: 'glm-4',
        fallbackModels: ['glm-4-plus', 'glm-4-air', 'glm-4-flash', 'glm-4'],
        modelFilter: (id) => /^glm/i.test(id) && !/v|vision|cogview|cogvideo|embedding|voice/i.test(id.replace(/^glm-\d+(?:\.\d+)?-?/i, '')),
        prompt,
        apiKey,
        signal,
        configuredModel,
        maxTokens: 4096
    });
}

// 调用本地Ollama API
async function callOllama(prompt, signal) {
    try {
        const response = await fetch('http://localhost:11434/api/generate', {
            method: 'POST',
            signal: signal,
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
// 生成文章核心逻辑（Hive 2.0: 知识驱动的同源异径引擎）
async function generateAiContentCore(loadingMessage = '🚀 正在启动思维引擎...', refinementInstruction = '') {
    // 1. 初始化与预检查
    const mode = document.getElementById('ai-mode') ? document.getElementById('ai-mode').value : 'medical';
    const topic = document.getElementById('ai-topic') ? document.getElementById('ai-topic').value : '';

    const isRefinement = !!refinementInstruction;

    if (!isRefinement && !topic.trim()) {
        showNotification('请先输入文章主题', 'error');
        return null;
    }

    // 初始化 AbortController
    if (aiAbortController) aiAbortController.abort();
    aiAbortController = new AbortController();
    const signal = aiAbortController.signal;

    if (window.loadHospitalTemplate) window.loadHospitalTemplate();

    // 2. 获取 API 配置 (从 localStorage 获取全局设置)
    const savedAiSettings = localStorage.getItem('ai_writer_settings');
    const aiSettings = savedAiSettings ? JSON.parse(savedAiSettings) : {};

    const provider = aiSettings.provider || 'deepseek';
    const apiKey = aiSettings.apiKey || '';
    const baseUrl = aiSettings.baseUrl || '';
    const configuredModel = aiSettings.model || '';

    if (provider !== 'local' && !apiKey.trim()) {
        showNotification('请先在“设置”中配置 AI API 密钥', 'error');
        return null;
    }
    if (provider === 'custom' && !baseUrl.trim()) {
        showNotification('请先在“设置”中配置自定义 API 接口地址', 'error');
        return null;
    }

    // 状态 UI 开启
    const modalContainer = document.querySelector('#modal-ai-writer .modal__container');
    if (modalContainer) modalContainer.classList.add('generating');

    const previewDiv = document.getElementById('ai-output-preview');
    if (previewDiv) previewDiv.innerHTML = `<div style="text-align: center; margin-top: 80px; color: #64748b;"><div class="spinning" style="font-size: 24px; margin-bottom: 12px; display: inline-block;">⚙️</div><br>${loadingMessage}</div>`;

    // 清理之前的模拟进度
    if (aiProgressSimulation) {
        clearInterval(aiProgressSimulation);
        aiProgressSimulation = null;
    }

    try {
        // 🚀 开启全局平滑进度模拟 (从 5% 开始持续滑动)
        let simulatedPercent = 5;
        if (aiProgressSimulation) clearInterval(aiProgressSimulation);
        aiProgressSimulation = setInterval(() => {
            if (simulatedPercent < 45) {
                simulatedPercent += 2; // 前置准备阶段稍快
            } else if (simulatedPercent < 78) {
                simulatedPercent += 0.3; // AI 创作阶段进入深度状态，变慢
            }
            updateProgress(Math.floor(simulatedPercent));
        }, 300);

        // --- STAGE 1: 知识分析 (Knowledge Grounding) ---
        updateProgress(undefined, '正在检索相关背景与知识储备...');
        await new Promise(r => setTimeout(r, 800)); // 增加感知延迟，使文案可读
        const knowledgeContext = getHospitalContext(topic, mode);

        // --- STAGE 2: 战略核生成与分发 (4D Soul & Target Adapt) ---
        updateProgress(undefined, '正在构建创作逻辑与文章骨架...');
        await new Promise(r => setTimeout(r, 600)); // 增加感知延迟

        let prompt = generatePrompt(isRefinement); // 关键：传入微调标识

        // 如果是微调请求，注入追问逻辑
        if (refinementInstruction) {
            // 如果 refinementInstruction 已经包含了上下文（带有特殊标记），则直接使用
            if (refinementInstruction.includes('【全文背景】')) {
                prompt = refinementInstruction;
            } else {
                prompt = `【上一稿正文】\n${window._currentGeneratedRawContent || '无'}\n\n【微调指令】\n${refinementInstruction}\n\n⚠️ 严格输出限制 (STRICT OUTPUT RULE)：\n1. **严禁输出**任何礼貌用语（如“好的”、“明白”、“已为您修改”）。\n2. **严禁包含**任何前缀或后缀说明。\n3. **直接输出**修改后的完整 Markdown 正文。\n4. **时间修正**：文章中提及的当前年份必须是2026年（马年）。`;
            }
        }

        // 注入当前选中的平台上下文
        const outletLabelMap = {
            gzh: '微信公众号长文',
            xhs: '贴图号（小红书 / 微信小绿书 / 抖音图文通用 3:4 竖版图文笔记）',
            xiaolvshu: '微信小绿书（公众号图片消息贴图号：请用 1 个 ≤20 字主标题 + 4~6 个精炼 ## 小节要点，每节控制在 60~100 字便于直接转成 3:4 大字信息图卡，文末附 5 个 #话题标签）',
            douyin: '抖音图文（抖音贴图号：请用 1 个强钩子 ≤18 字主标题 + 4~6 个节奏干脆的 ## 小节金句要点，每节 50~90 字适合手机满屏大字卡片，文末附 1 句互动提问与 5 个 #热门话题标签）',
            zhihu: '知乎专业深度专栏',
            toutiao: '今日头条信息流科普'
        };
        prompt += `\n\n## 当前分发出口\n目标平台: ${outletLabelMap[currentSelectedPlatform] || currentSelectedPlatform.toUpperCase()}\n请严格按该平台的阅读节奏、语言习惯和视觉结构进行针对性创作。`;

        updateProgress(undefined, '正在为您深度优化表达与文案语感...');

        const onLiveStream = (partialText) => {
            const pure = partialText.replace(/\[插入(?:图片|图表)[:：][^\]]+\]/g, '').replace(/\s+/g, '');
            const count = pure.length;
            const livePct = Math.min(78, 30 + Math.floor(count / 25));
            updateProgress(livePct, `正在撰写正文...（已生成 ${count} 字）`);
            const tipEl = document.querySelector('#ai-progress-container .ai-progress-tip');
            if (tipEl && count > 20) {
                const snippet = partialText
                    .replace(/\[插入(?:图片|图表)[:：][^\]]+\]/g, '')
                    .replace(/[#>*`]/g, '')
                    .trim()
                    .slice(-72);
                tipEl.textContent = `✍️ 实时生成中：…${snippet}`;
            }
        };

        let article;
        switch (provider) {
            case 'deepseek': article = await callDeepSeek(prompt, apiKey, signal); break;
            case 'custom': article = await callCustomOpenAI(prompt, apiKey, baseUrl, configuredModel, signal, onLiveStream); break;
            case 'openai': article = await callOpenAI(prompt, apiKey, signal); break;
            case 'claude': article = await callClaude(prompt, apiKey, signal); break;
            case 'tongyi': article = await callTongyi(prompt, apiKey, signal, configuredModel); break;
            case 'zhipu': article = await callZhipu(prompt, apiKey, signal, configuredModel); break;
            case 'local': article = await callOllama(prompt, signal); break;
            default: throw new Error('不支持的服务商');
        }

        // 结束模拟进度
        if (aiProgressSimulation) {
            clearInterval(aiProgressSimulation);
            aiProgressSimulation = null;
        }

        if (!article) throw new Error('AI 返回空内容');

        // --- STAGE 3: 清洗与脱敏 (Safe Filtering & Logic Invisible) ---
        updateProgress(80, '正在精修排版格式与内容清洗...');
        let cleanedContent = article.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();

        // 🔥 Hive 2.0: 逻辑不可见 (Logic Invisible) 
        // 仅移除 AI 自发生成的结构化引导词（如小标题或行首标签），保护用户正文中的词汇
        cleanedContent = cleanedContent
            .replace(/^(?:#{1,6}\s+)?(?:4D思维|4D选题|逻辑维度|哲学维度|心理学维度|传播学维度|社会学维度|战略核心|文章骨架)[:：\s]*/gim, '')
            // 规范化中文标点紧贴 **加粗** 的写法（避免 CommonMark 解析漏掉 **）
            .replace(/\*\*([^*\n]+?)([。！？；：，、】）》」』”’])\*\*(?=[\u4e00-\u9fa5A-Za-z0-9])/g, '**$1**$2')
            // 清洗 AI 偶尔多打的冗余列表符号（如 "- - 内容"），防止被解析为两层嵌套圆点 "• ◦"
            .replace(/^([ \t]*)[-*•]\s+(?:[-*•]\s+)+/gm, '$1- ')
            .replace(/\n{3,}/g, '\n\n'); // 顺便清理可能产生的多余换行

        let finalArticle = cleanedContent;

        // --- STAGE 4: 多模态配图 (Visual Illustration) ---
        updateProgress(90, '正在为您智能匹配视觉素材...');
        finalArticle = await processArticleImages(finalArticle);

        // --- STAGE 5: 元数据与审美渲染 (Metadata & Aesthetics) ---

        // 保存原始 Markdown 供后续“应用”
        window._currentGeneratedRawContent = finalArticle;

        // 若本次创作源自选题日历，自动标记该选题为“已创作”
        if (window._activePlannedTopicId && typeof window.markPlannedTopicDone === 'function') {
            window.markPlannedTopicDone(window._activePlannedTopicId);
            window._activePlannedTopicId = null;
        }

        return finalArticle;
    } catch (error) {
        if (error.name === 'AbortError' || error.message === 'AbortError') {
            console.log('🚫 AI 进程已手动终止');
            if (aiProgressSimulation) {
                clearInterval(aiProgressSimulation);
                aiProgressSimulation = null;
            }
            updateProgress(0, '已取消');
            const container = document.getElementById('ai-progress-container');
            if (container) setTimeout(() => { container.style.display = 'none'; }, 1000);
        } else {
            console.error('Hive 2.0 Engine Error:', error);
            // 🚨 对于严重的额度/支付问题，使用弹窗强提醒，而非轻提示
            if (error.message.includes('额度') || error.message.includes('Payment Required') || error.message.includes('InsufficientBalance')) {
                showDialog({
                    title: '🛑 生成已中断 (API 额度不足)',
                    content: error.message + '\n\n请前往阿里云/DeepSeek 控制台充值，或更换新的 API Key。',
                    type: 'error'
                });
            } else {
                showNotification(`生成失败: ${error.message}`, 'error');
            }
        }
        return null;
    } finally {
        if (modalContainer) modalContainer.classList.remove('generating');
        if (aiProgressSimulation) {
            clearInterval(aiProgressSimulation);
            aiProgressSimulation = null;
        }
    }
}

// 辅助函数：更新元数据展示
function updateMetaDisplay(content) {
    const metaPanel = document.getElementById('ai-meta-panel');
    const metaContent = document.getElementById('ai-meta-content');
    if (!metaPanel || !metaContent) return;

    // 提取标题 (H1)
    const h1Match = content.match(/^#\s+(.+)$/m);
    const title = h1Match ? h1Match[1] : '自动提取标题失败';

    // 提取标签 (以 # 开头的词)
    const tags = content.match(/#[\w\u4e00-\u9fa5]+/g) || [];
    const tagsText = tags.length > 0 ? tags.join(' ') : '无标签';

    metaContent.innerHTML = `<strong>推荐标题：</strong>${title}<br><strong>推荐标签：</strong>${tagsText}`;
    metaPanel.style.display = 'block';
}

// HIVE 2.0: 核心指令集导出
window.generateAiContentCore = generateAiContentCore;
window.insertContentIntoEditor = insertContentIntoEditor;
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


// =========================================================================
// HIVE 2.0: UI Helpers & Launchpad Logic
// =========================================================================

function syncAutoImageOptionsVisibility() {
    const enabled = Boolean(document.getElementById('auto-image-enabled')?.checked);
    const prioEl = document.getElementById('image-priority-section');
    const styleEl = document.getElementById('image-style-section');
    if (prioEl) prioEl.style.display = enabled ? 'block' : 'none';
    if (styleEl) styleEl.style.display = enabled ? 'block' : 'none';
}
window.syncAutoImageOptionsVisibility = syncAutoImageOptionsVisibility;

// 平台选择处理
function selectPlatform(platform, element) {
    currentSelectedPlatform = platform;

    // UI 状态切换
    document.querySelectorAll('.platform-item').forEach(tile => tile.classList.remove('active'));
    if (element) element.classList.add('active');

    // 智能联动推荐篇幅与智能配图开关（用户仍可随时手动调整）
    const lengthSelect = document.getElementById('ai-length');
    if (lengthSelect) {
        const recommendedLength = {
            gzh: 'medium',
            xhs: 'short',
            xiaolvshu: 'short',
            douyin: 'short',
            zhihu: 'long',
            toutiao: 'medium'
        };
        if (recommendedLength[platform]) {
            lengthSelect.value = recommendedLength[platform];
        }
    }
    const autoImgCheckbox = document.getElementById('auto-image-enabled');
    const isCardFeedPlat = ['xhs', 'xiaolvshu', 'douyin'].includes(platform);
    if (autoImgCheckbox) {
        // 贴图号默认用 0 消耗超清 3:4 卡片组出图，默认关闭 AI 配图省额度提速；其他长文平台默认开启
        autoImgCheckbox.checked = !isCardFeedPlat;
    }
    syncAutoImageOptionsVisibility();
    const cardAngleSection = document.getElementById('ai-card-angle-section');
    if (cardAngleSection) {
        cardAngleSection.style.display = isCardFeedPlat ? 'block' : 'none';
    }
}

// 模式选择处理 (Segmented Control)
function selectMode(mode, element) {
    // 更新 hidden input
    const modeInput = document.getElementById('ai-mode');
    if (modeInput) modeInput.value = mode;

    // UI 状态切换
    document.querySelectorAll('.segment-option').forEach(opt => opt.classList.remove('active'));
    element.classList.add('active');
}

function selectVisualStyle(vstyle, element) {
    const input = document.getElementById('ai-image-style');
    if (input) input.value = vstyle;
    document.querySelectorAll('.visual-pill').forEach((btn) => btn.classList.remove('active'));
    if (element) element.classList.add('active');
}
window.selectVisualStyle = selectVisualStyle;

// 进度条控制函数（同步更新 4 步里程碑状态）
function updateProgress(percent, message) {
    const container = document.getElementById('ai-progress-container');
    const fill = document.getElementById('ai-progress-fill');
    const text = document.getElementById('ai-progress-text');
    const number = document.getElementById('ai-progress-percent');

    if (!container || !fill) return;

    // 只有在隐藏状态时才显示，避免重复操作触发动画重置
    if (container.style.display === 'none' || !container.style.display) {
        container.style.display = 'block';
    }

    // 同步 4 步里程碑点亮状态
    if (percent !== undefined) {
        const steps = document.querySelectorAll('#ai-progress-steps .p-step');
        const activeStep = percent >= 99 ? 5 : percent >= 90 ? 3 : percent >= 80 ? 2 : 1;
        steps.forEach((el) => {
            const idx = Number(el.getAttribute('data-step') || '0');
            el.classList.remove('active', 'done');
            if (idx < activeStep) {
                el.classList.add('done');
            } else if (idx === activeStep) {
                el.classList.add('active');
            }
        });
    }

    // 使用 requestAnimationFrame 优化性能
    requestAnimationFrame(() => {
        if (percent !== undefined) {
            fill.style.width = `${percent}%`;
            if (number) number.textContent = `${Math.round(percent)}%`;
        }
        if (message && text) {
            text.textContent = message;
        }
    });
}


// 生成文章主函数 (点击"开始灵感创作")
async function generateArticle() {
    console.log('👆 点击了生成文章按钮 (Hive 2.0 Single Column)');
    const topicVal = (document.getElementById('ai-topic')?.value || '').trim();
    if (!topicVal) {
        if (typeof showNotification === 'function') {
            showNotification('请先输入核心选题，或点击「抽一题 / 选题池」选择话题', 'error');
        }
        document.getElementById('ai-topic')?.focus();
        return;
    }

    const modalContainer = document.querySelector('#modal-ai-writer .modal__container');

    try {
        if (modalContainer) modalContainer.classList.add('generating');
        updateProgress(5, '正在启动思维引擎...');

        // 核心生成逻辑
        const content = await generateAiContentCore();

        if (!content) {
            const container = document.getElementById('ai-progress-container');
            if (container) container.style.display = 'none';
            return;
        }

        if (content) {
            updateProgress(100, '创作完成，正在应用...');

            // 自动切回所选目标平台并应用内容（绝不误写入公众号原稿）
            setTimeout(async () => {
                const targetPlat = currentSelectedPlatform || 'gzh';
                if (typeof window.changePlatform === 'function' && typeof window.getCurrentPlatform === 'function' && window.getCurrentPlatform() !== targetPlat) {
                    await window.changePlatform(targetPlat);
                }
                if (insertContentIntoEditor(content)) {
                    // 非贴图号平台同步富文本主题；贴图号平台标记为独立原创稿（不串用公众号旧图）并刷新图文分离发稿台
                    if (!['xhs', 'xiaolvshu', 'douyin'].includes(targetPlat)) {
                        if (window.selectAestheticThemeByPlatform) {
                            window.selectAestheticThemeByPlatform(targetPlat);
                        }
                    } else {
                        if (typeof window.markCardFeedDraftStandalone === 'function') {
                            window.markCardFeedDraftStandalone(targetPlat, content);
                        }
                        if (typeof window.renderCardFeedWorkspace === 'function') {
                            window.renderCardFeedWorkspace();
                        }
                    }

                    MicroModal.close('modal-ai-writer');
                    showNotification('内容已生成并自动切至对应平台！', 'success');
                }
            }, 500);
        }
    } catch (e) {
        console.error('💥 生成失败:', e);
        showNotification('操作失败: ' + e.message, 'error');
        const container = document.getElementById('ai-progress-container');
        if (container) container.style.display = 'none';
    } finally {
        if (modalContainer) modalContainer.classList.remove('generating');
    }
}

// 迭代式微调
async function refineContent() {
    const refineInput = document.getElementById('ai-refine-input');
    const instruction = refineInput ? refineInput.value.trim() : '';

    if (!instruction) {
        showNotification('请输入修改指令', 'warning');
        return;
    }

    // addIntelligenceLog(`接收微调指令: "${instruction}"`, 'info');
    refineInput.value = '';

    // 调用核心逻辑进行“追问式生成”
    await generateAiContentCore(`🪄 正在根据您的指令微调内容...`, instruction);
}

// 确定使用（将内容插入编辑器并关闭弹窗）
async function applyAiContent() {
    const previewDiv = document.getElementById('ai-output-preview');
    // 获取预览区的原始内容（如果是已渲染的 HTML，需要处理，或者保存一份 raw content）
    const content = window._currentGeneratedRawContent;

    if (!content) {
        showNotification('没有可应用的内容', 'warning');
        return;
    }

    if (
        typeof window.changePlatform === 'function' &&
        typeof window.getCurrentPlatform === 'function' &&
        window.getCurrentPlatform() !== currentSelectedPlatform
    ) {
        await window.changePlatform(currentSelectedPlatform, { silent: true });
    }
    if (insertContentIntoEditor(content)) {
        // 仅非贴图号富文本平台自动同步主题 (Aesthetic Sync)
        if (window.selectAestheticThemeByPlatform && !['xhs', 'xiaolvshu', 'douyin'].includes(currentSelectedPlatform)) {
            window.selectAestheticThemeByPlatform(currentSelectedPlatform);
        }
        if (['xhs', 'xiaolvshu', 'douyin'].includes(currentSelectedPlatform)) {
            if (typeof window.markCardFeedDraftStandalone === 'function') {
                window.markCardFeedDraftStandalone(currentSelectedPlatform, content);
            }
            if (typeof window.renderCardFeedWorkspace === 'function') {
                setTimeout(() => window.renderCardFeedWorkspace(), 120);
            }
        }

        MicroModal.close('modal-ai-writer');
        showNotification('内容已成功应用并切换至对应平台！', 'success');
    }
}

// 导出到全局
window.selectPlatform = selectPlatform;
window.selectMode = selectMode;
window.refineContent = refineContent;
// window.addIntelligenceLog = addIntelligenceLog; // Removed in V2.0
function addIntelligenceLog(msg, type) { console.log(`[Log] ${msg}`); } // Stub
window.applyAiContent = applyAiContent;

// 轻量通用文本调用接口（供局部改写、发稿三件套、医疗合规润色复用主模型通道）
async function callQuickAiText(prompt, options = {}) {
    const savedAiSettings = localStorage.getItem('ai_writer_settings');
    const aiSettings = savedAiSettings ? JSON.parse(savedAiSettings) : {};
    const provider = aiSettings.provider || 'deepseek';
    const apiKey = (aiSettings.apiKey || '').trim();
    const baseUrl = (aiSettings.baseUrl || 'https://mlc.ylglxt.cn/api/llm/v1').trim();
    const configuredModel = (aiSettings.model || '').trim();

    if (provider !== 'local' && !apiKey) {
        throw new Error('请先在“设置”中配置 AI 模型密钥');
    }

    const controller = new AbortController();
    const timeoutMs = options.timeoutMs || 90000;
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const signal = options.signal || controller.signal;

    try {
        let raw = '';
        switch (provider) {
            case 'custom':
                raw = await callCustomOpenAI(prompt, apiKey, baseUrl, configuredModel, signal);
                break;
            case 'deepseek':
                raw = await callDeepSeek(prompt, apiKey, signal);
                break;
            case 'openai':
                raw = await callOpenAI(prompt, apiKey, signal);
                break;
            case 'claude':
                raw = await callClaude(prompt, apiKey, signal);
                break;
            case 'tongyi':
                raw = await callTongyi(prompt, apiKey, signal, configuredModel);
                break;
            case 'zhipu':
                raw = await callZhipu(prompt, apiKey, signal, configuredModel);
                break;
            case 'local':
                raw = await callOllama(prompt, signal);
                break;
            default:
                throw new Error('不支持的 AI 服务商: ' + provider);
        }
        return String(raw || '').replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
    } finally {
        clearTimeout(timer);
    }
}
window.callQuickAiText = callQuickAiText;
