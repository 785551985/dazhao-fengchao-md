# 医疗SaaS - Week 1 实施指南

## ✅ Day 1-2 完成情况

### 已创建的文件结构

```
src/js/medical/
├── ai/
│   ├── config/
│   │   ├── DeepSeekConfig.js     ✅ DeepSeek配置
│   │   └── TongyiConfig.js       ✅ 通义万相配置
│   └── providers/
│       ├── DeepSeekProvider.js   ✅ DeepSeek API封装
│       └── TongyiImageProvider.js ✅ 通义万相API封装
├── knowledge-base/               📁 (准备创建)
└── compliance/                   📁 (准备创建)

test/
├── test-deepseek.js              ✅ DeepSeek测试脚本
└── test-tongyi.js                ✅ 通义万相测试脚本

.env.example                      ✅ 环境变量示例
```

---

## 🔧 配置步骤

### 1. 配置API密钥

#### 获取DeepSeek API Key

1. 访问 <https://platform.deepseek.com/api_keys>
2. 注册/登录账号
3. 创建新API密钥
4. 复制密钥

#### 获取通义万相API Key

1. 访问 <https://dashscope.console.aliyun.com/apiKey>
2. 登录阿里云账号
3. 创建API密钥
4. 复制密钥

### 2. 创建.env文件

```bash
# 复制示例文件
cp .env.example .env

# 编辑.env文件,填入真实密钥
```

`.env`文件内容：

```env
DEEPSEEK_API_KEY=sk-your-deepseek-key-here
TONGYI_API_KEY=sk-your-tongyi-key-here
```

### 3. 在设置页面配置（推荐）

由于Tauri应用无法直接读取.env，我们需要在应用设置中配置：

1. 打开应用设置页面
2. 找到"AI配置"部分
3. 输入API密钥
4. 保存（密钥会保存到LocalStorage）

---

## 🧪 测试API集成

### 测试DeepSeek

```bash
# 设置环境变量（Windows）
$env:DEEPSEEK_API_KEY="sk-your-key"

# 运行测试
npm run test:deepseek
```

**预期输出**：

```
🧪 DeepSeek API 测试

✅ API Key已配置

📝 测试1: 简单医疗问答
✅ 回答:
高血压是指血压持续高于正常值...

📝 测试2: 流式生成医疗文章
正在生成...
糖尿病预防科普...

✅ 流式输出完成

📊 使用统计:
  总Token数: 256
  总成本: ¥0.000256
  
✅ 所有测试完成!
```

### 测试通义万相

```bash
# 设置环境变量
$env:TONGYI_API_KEY="sk-your-key"

# 运行测试
npm run test:tongyi
```

**预期输出**：

```
🧪 通义万相 API 测试

✅ API Key已配置

🎨 测试: 生成医疗场景图片
⏳ 提交任务...

✅ 生成成功!
图片URL: https://dashscope-result...
任务ID: xxx-xxx-xxx
尺寸: 1024x1024

📊 使用统计:
  生成图片数: 1
  总成本: ¥0.12

✅ 测试完成!
```

---

## 📝 代码使用示例

### DeepSeek - 生成医疗文章

```javascript
import DeepSeekProvider from './src/js/medical/ai/providers/DeepSeekProvider.js';

const deepseek = new DeepSeekProvider();

// 生成文章
const article = await deepseek.chat([
    {
        role: 'system',
        content: '你是专业的医疗科普作家'
    },
    {
        role: 'user',
        content: '写一篇1000字的高血压预防科普文章'
    }
]);

console.log(article);

// 流式输出（实时显示）
await deepseek.chatStream(messages, (chunk) => {
    // 实时接收生成的内容
    document.getElementById('preview').textContent += chunk;
});
```

### 通义万相 - 生成配图

```javascript
import TongyiImageProvider from './src/js/medical/ai/providers/TongyiImageProvider.js';

const tongyi = new TongyiImageProvider();

// 生成单张图片
const image = await tongyi.generateImage(
    '中国医院护士为老人测血压,温馨场景,专业摄影',
    {
        style: '<auto>',
        size: '1024*1024'
    }
);

console.log('图片URL:', image.url);

// 批量生成
const prompts = [
    '医生查房场景',
    '医疗检查设备',
    '病房环境'
];

const images = await tongyi.generateImages(prompts);
```

---

## 💰 成本监控

### DeepSeek成本

```javascript
const stats = deepseek.getUsageStats();
console.log(`总Token: ${stats.totalTokens}`);
console.log(`总成本: ¥${stats.totalCost}`);
```

### 通义万相成本

```javascript
const stats = tongyi.getUsageStats();
console.log(`生成图片: ${stats.totalImages}张`);
console.log(`总成本: ¥${stats.totalCost}`);
```

---

## 🔍 故障排查

### DeepSeek常见问题

**Q: API Key无效**

```
Error: DeepSeek API错误 (401): Invalid API Key
```

**A**: 检查API Key是否正确，确保已在设置中保存

**Q: 达到速率限制**

```
Error: DeepSeek API错误 (429): Rate limit exceeded
```

**A**: 等待几分钟后重试，或升级API套餐

### 通义万相常见问题

**Q: 图片生成超时**

```
Error: 图片生成超时，请稍后重试
```

**A**: 网络问题或服务繁忙，重试即可

**Q: 提示词被拒绝**

```
Error: 通义万相错误: 内容违规
```

**A**: 修改提示词，避免敏感内容

---

## ✅ Day 1-2 验收

- [x] 创建medical模块目录结构
- [x] DeepSeek配置和Provider
- [x] 通义万相配置和Provider
- [x] 测试脚本
- [x] 文档

**下一步**: Day 3-5 知识库扩展
