# 🚀 DeepSeek + 通义万相 - 技术实施方案

## 🎯 模型选择确认

✅ **文本生成**: DeepSeek  
✅ **AI生图**: 通义万相

**成本优势**:

- DeepSeek: ¥0.001/1k tokens (业界最低!)
- 通义万相: ¥0.12/张
- **月成本**: 约¥70 (测试1000篇+500张)
- **相比GPT-4节省**: 97%! 🎉

---

## 📋 Week 1 实施计划

### Day 1: DeepSeek API集成

#### 1.1 API配置

```javascript
// src/js/medical/ai/config/DeepSeekConfig.js
export const DEEPSEEK_CONFIG = {
  apiKey: process.env.DEEPSEEK_API_KEY || '',
  endpoint: 'https://api.deepseek.com/v1/chat/completions',
  model: 'deepseek-chat', // 或 'deepseek-coder'
  maxTokens: 4000,
  temperature: 0.7,
  topP: 0.9
};
```

#### 1.2 SDK封装

```javascript
// src/js/medical/ai/providers/DeepSeekProvider.js
class DeepSeekProvider {
  constructor(config) {
    this.config = config;
    this.apiKey = config.apiKey;
    this.endpoint = config.endpoint;
  }
  
  async chat(messages, options = {}) {
    const response = await fetch(this.endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.apiKey}`
      },
      body: JSON.stringify({
        model: this.config.model,
        messages: messages,
        max_tokens: options.maxTokens || this.config.maxTokens,
        temperature: options.temperature || this.config.temperature,
        top_p: options.topP || this.config.topP,
        stream: options.stream || false
      })
    });
    
    if (!response.ok) {
      throw new Error(`DeepSeek API Error: ${response.statusText}`);
    }
    
    const data = await response.json();
    return data.choices[0].message.content;
  }
  
  // 流式输出支持
  async chatStream(messages, onChunk) {
    const response = await fetch(this.endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.apiKey}`
      },
      body: JSON.stringify({
        model: this.config.model,
        messages: messages,
        stream: true
      })
    });
    
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    
    while (true) {
      const {done, value} = await reader.read();
      if (done) break;
      
      const chunk = decoder.decode(value);
      const lines = chunk.split('\n').filter(line => line.trim());
      
      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const data = line.slice(6);
          if (data === '[DONE]') return;
          
          const parsed = JSON.parse(data);
          const content = parsed.choices[0].delta.content;
          if (content) {
            onChunk(content);
          }
        }
      }
    }
  }
}

export default DeepSeekProvider;
```

#### 1.3 测试代码

```javascript
// test/deepseek.test.js
import DeepSeekProvider from '../src/js/medical/ai/providers/DeepSeekProvider.js';
import { DEEPSEEK_CONFIG } from '../src/js/medical/ai/config/DeepSeekConfig.js';

async function testDeepSeek() {
  const provider = new DeepSeekProvider(DEEPSEEK_CONFIG);
  
  // 测试1: 简单对话
  console.log('测试1: 简单医疗问答');
  const response1 = await provider.chat([
    {role: 'system', content: '你是一位专业的医疗科普作家'},
    {role: 'user', content: '用100字介绍什么是高血压'}
  ]);
  console.log('回答:', response1);
  
  // 测试2: 流式输出
  console.log('\n测试2: 流式生成文章');
  await provider.chatStream([
    {role: 'system', content: '你是医疗科普专家'},
    {role: 'user', content: '写一篇200字的糖尿病预防科普'}
  ], (chunk) => {
    process.stdout.write(chunk);
  });
  
  console.log('\n\n✅ DeepSeek测试通过!');
}

testDeepSeek();
```

---

### Day 2: 通义万相集成

#### 2.1 API配置

```javascript
// src/js/medical/ai/config/TongyiConfig.js
export const TONGYI_CONFIG = {
  apiKey: process.env.TONGYI_API_KEY || '',
  endpoint: 'https://dashscope.aliyuncs.com/api/v1/services/aigc/text2image/image-synthesis',
  statusEndpoint: 'https://dashscope.aliyuncs.com/api/v1/tasks/',
  model: 'wanx-v1',
  defaultSize: '1024*1024',
  defaultStyle: '<auto>'
};
```

#### 2.2 SDK封装

```javascript
// src/js/medical/ai/providers/TongyiImageProvider.js
class TongyiImageProvider {
  constructor(config) {
    this.config = config;
    this.apiKey = config.apiKey;
  }
  
  async generateImage(prompt, options = {}) {
    // 1. 提交生成任务
    const taskId = await this.submitTask(prompt, options);
    
    // 2. 轮询获取结果
    const result = await this.pollTaskResult(taskId);
    
    return result;
  }
  
  async submitTask(prompt, options) {
    const response = await fetch(this.config.endpoint, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
        'X-DashScope-Async': 'enable'
      },
      body: JSON.stringify({
        model: this.config.model,
        input: {
          prompt: prompt,
          negative_prompt: options.negativePrompt || '模糊,低质量,变形,水印'
        },
        parameters: {
          style: options.style || this.config.defaultStyle,
          size: options.size || this.config.defaultSize,
          n: options.count || 1,
          seed: options.seed
        }
      })
    });
    
    const data = await response.json();
    
    if (data.code) {
      throw new Error(`通义万相错误: ${data.message}`);
    }
    
    return data.output.task_id;
  }
  
  async pollTaskResult(taskId, maxAttempts = 30) {
    for (let i = 0; i < maxAttempts; i++) {
      await this.sleep(2000); // 等待2秒
      
      const status = await this.checkTaskStatus(taskId);
      
      if (status.output.task_status === 'SUCCEEDED') {
        return {
          url: status.output.results[0].url,
          taskId: taskId,
          metadata: status.output.results[0]
        };
      }
      
      if (status.output.task_status === 'FAILED') {
        throw new Error(`图片生成失败: ${status.output.message}`);
      }
    }
    
    throw new Error('图片生成超时');
  }
  
  async checkTaskStatus(taskId) {
    const response = await fetch(`${this.config.statusEndpoint}${taskId}`, {
      headers: {
        'Authorization': `Bearer ${this.apiKey}`
      }
    });
    
    return await response.json();
  }
  
  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

export default TongyiImageProvider;
```

#### 2.3 测试代码

```javascript
// test/tongyi.test.js
import TongyiImageProvider from '../src/js/medical/ai/providers/TongyiImageProvider.js';
import { TONGYI_CONFIG } from '../src/js/medical/ai/config/TongyiConfig.js';

async function testTongyi() {
  const provider = new TongyiImageProvider(TONGYI_CONFIG);
  
  console.log('测试通义万相图片生成...');
  
  const result = await provider.generateImage(
    '中国医生在现代化医院为患者测血压,温馨专业的氛围,自然光,高清摄影',
    {
      style: '<auto>',
      size: '1024*1024'
    }
  );
  
  console.log('✅ 生成成功!');
  console.log('图片URL:', result.url);
  console.log('任务ID:', result.taskId);
}

testTongyi();
```

---

### Day 3-4: 医疗内容生成器集成

#### 3.1 核心生成器

```javascript
// src/js/medical/ai/MedicalContentGenerator.js
import DeepSeekProvider from './providers/DeepSeekProvider.js';
import { DEEPSEEK_CONFIG } from './config/DeepSeekConfig.js';
import PromptBuilder from './PromptBuilder.js';

class MedicalContentGenerator {
  constructor() {
    this.deepseek = new DeepSeekProvider(DEEPSEEK_CONFIG);
    this.promptBuilder = new PromptBuilder();
  }
  
  // 生成医疗科普文章
  async generateArticle(options) {
    const {disease, department, style, platform, hospitalInfo} = options;
    
    // 1. 构建提示词
    const prompt = this.promptBuilder.buildArticlePrompt({
      disease,
      department,
      style,
      platform,
      hospitalInfo
    });
    
    // 2. 调用DeepSeek生成
    const messages = [
      {
        role: 'system',
        content: '你是一位经验丰富的医疗科普作家,擅长将专业医学知识转化为通俗易懂的科普文章。'
      },
      {
        role: 'user',
        content: prompt
      }
    ];
    
    const content = await this.deepseek.chat(messages, {
      temperature: 0.7,
      maxTokens: 3000
    });
    
    return {
      content,
      metadata: {
        model: 'deepseek',
        disease: disease.name,
        department: department.name,
        generatedAt: new Date().toISOString()
      }
    };
  }
  
  // 流式生成（实时显示）
  async generateArticleStream(options, onChunk) {
    const prompt = this.promptBuilder.buildArticlePrompt(options);
    
    const messages = [
      {role: 'system', content: '你是专业的医疗科普作家'},
      {role: 'user', content: prompt}
    ];
    
    await this.deepseek.chatStream(messages, onChunk);
  }
  
  // 生成文章大纲
  async generateOutline(topic, requirements) {
    const prompt = `
请为以下医疗主题生成文章大纲:

主题: ${topic}
要求: ${requirements}

请以JSON格式返回大纲,格式如下:
{
  "title": "文章标题",
  "sections": [
    {"heading": "章节标题", "points": ["要点1", "要点2"]},
    ...
  ]
}
`;
    
    const response = await this.deepseek.chat([
      {role: 'user', content: prompt}
    ], {temperature: 0.5});
    
    return JSON.parse(response);
  }
}

export default MedicalContentGenerator;
```

#### 3.2 提示词构建器

```javascript
// src/js/medical/ai/PromptBuilder.js
class PromptBuilder {
  buildArticlePrompt(options) {
    const {disease, department, style, platform, hospitalInfo} = options;
    
    return `
请创作一篇医疗科普文章:

【疾病信息】
疾病名称: ${disease.name}
所属科室: ${department.name}
疾病概述: ${disease.definition}
主要症状: ${disease.symptoms.join('、')}

【内容要求】
1. 写作风格: ${this.getStyleDescription(style)}
2. 目标平台: ${platform}
3. 字数要求: 1200-1500字
4. 文章结构:
   - 引言: 用生活化场景引入话题
   - 正文:
     * 什么是${disease.name}?
     * 有哪些症状表现?
     * 如何科学预防?
     * 治疗方法有哪些?
   - 结尾:
     * 强调${hospitalInfo.name}${department.name}的专业性
     * 引导读者咨询预约

【医院信息】
医院名称: ${hospitalInfo.name}
科室特色: ${hospitalInfo.advantages || '专业诊疗团队'}
联系方式: ${hospitalInfo.phone || '010-12345678'}

【合规要求】
- 严禁使用"包治"、"根治"等绝对化用语
- 避免夸大宣传,如"最好"、"第一"
- 内容需科学准确,有温度感

请开始创作:
`;
  }
  
  getStyleDescription(style) {
    const styles = {
      'science': '轻松科普 - 用通俗语言讲解医学,适合大众阅读',
      'professional': '专业严谨 - 医学术语准确,适合医护人员',
      'warm': '温馨关怀 - 情感丰富,体现人文关怀',
      'simple': '简明扼要 - 重点突出,快速阅读'
    };
    
    return styles[style] || styles.science;
  }
}

export default PromptBuilder;
```

---

### Day 5: 医疗配图生成器

```javascript
// src/js/medical/ai/MedicalImageGenerator.js
import TongyiImageProvider from './providers/TongyiImageProvider.js';
import { TONGYI_CONFIG } from './config/TongyiConfig.js';

class MedicalImageGenerator {
  constructor() {
    this.tongyi = new TongyiImageProvider(TONGYI_CONFIG);
    this.usageTracker = new Map(); // 去重追踪
  }
  
  // 为文章生成配图
  async generateImagesForArticle(article, count = 5) {
    const images = [];
    
    // 1. 生成封面图
    images.push(await this.generateCoverImage(article));
    
    // 2. 生成内容配图
    const contentImages = await this.generateContentImages(article, count - 1);
    images.push(...contentImages);
    
    // 3. 去重检查
    return this.filterDuplicates(images);
  }
  
  // 生成封面图
  async generateCoverImage(article) {
    const prompt = `
专业医疗科普封面图,
主题: ${article.topic},
中国现代化医院环境,
温馨明亮,专业氛围,
16:9横版构图,
高清摄影风格
`;
    
    const result = await this.tongyi.generateImage(prompt, {
      size: '1792*1024',  // 16:9
      style: '<photography>'
    });
    
    return {
      type: 'cover',
      url: result.url,
      prompt: prompt
    };
  }
  
  // 生成内容配图
  async generateContentImages(article, count) {
    const prompts = this.analyzeAndBuildPrompts(article, count);
    
    const images = await Promise.all(
      prompts.map(p => this.tongyi.generateImage(p, {
        size: '1024*1024',
        style: '<auto>'
      }))
    );
    
    return images.map((img, i) => ({
      type: 'content',
      url: img.url,
      prompt: prompts[i]
    }));
  }
  
  // 分析文章生成提示词
  analyzeAndBuildPrompts(article, count) {
    // 简化版：基于关键词生成
    const keywords = this.extractKeywords(article.content);
    const prompts = [];
    
    for (let i = 0; i < count; i++) {
      const kw = keywords[i] || keywords[0];
      prompts.push(`
中国医疗场景,${kw},
现代化医院环境,
医生或护士,患者,
专业温馨氛围,
自然光线,高清摄影
      `.trim());
    }
    
    return prompts;
  }
  
  extractKeywords(content) {
    // 简单关键词提取（后续可用AI优化）
    const medicalTerms = ['检查', '诊断', '治疗', '预防', '护理'];
    return medicalTerms;
  }
  
  // 去重逻辑
  filterDuplicates(images) {
    // 基于URL hash去重
    const seen = new Set();
    return images.filter(img => {
      const hash = this.hashString(img.url);
      if (seen.has(hash)) return false;
      seen.add(hash);
      return true;
    });
  }
  
  hashString(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = ((hash << 5) - hash) + str.charCodeAt(i);
      hash = hash & hash;
    }
    return hash.toString();
  }
}

export default MedicalImageGenerator;
```

---

## 🔧 环境配置

### 安装依赖

```bash
# 创建环境变量文件
cp .env.example .env

# 编辑.env文件
DEEPSEEK_API_KEY=your_deepseek_key_here
TONGYI_API_KEY=your_tongyi_key_here
```

### .env.example

```env
# DeepSeek API
DEEPSEEK_API_KEY=sk-xxxxxxxxxxxx
DEEPSEEK_MODEL=deepseek-chat

# 通义万相 API
TONGYI_API_KEY=sk-xxxxxxxxxxxx
TONGYI_MODEL=wanx-v1
```

---

## 📊 Week 1 验收标准

### Day 1-2  ✅

- [ ] DeepSeek API连接成功
- [ ] 通义万相API连接成功
- [ ] 测试脚本运行通过

### Day 3-4 ✅

- [ ] 能生成1200字医疗文章
- [ ] 内容质量评分 > 4.0/5.0
- [ ] 合规检查通过率 > 90%

### Day 5 ✅

- [ ] 能生成5张配图
- [ ] 图片相关度 > 4.0/5.0
- [ ] 去重功能正常

---

## 💰 实际成本估算

**测试阶段** (每月):

- DeepSeek文本: ¥0.001/1k × 1500k (100篇×15k) = ¥1.5
- 通义万相图片: ¥0.12 × 500张 = ¥60
- **总计**: **¥62/月**

**正式运行** (每月,100家客户):

- 每家生成50篇 = 5000篇
- DeepSeek: ¥0.001 × 75,000k = ¥75
- 通义万相: ¥0.12 × 25,000张 = ¥3000
- **总计**: **¥3075/月**

**毛利润**: 100家 × ¥350/月 - ¥3075 = **¥31,925/月** 🎉

---

准备好开始了吗? 接下来我会:

1. 创建项目结构
2. 实现DeepSeek集成
3. 实现通义万相集成
4. 创建测试用例

要开始吗? 🚀
