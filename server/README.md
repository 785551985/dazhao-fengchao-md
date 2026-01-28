# WeChat Subscription Verification Server

微信关注验证后端服务

## 安装

```bash
cd server
npm install
```

## 配置

复制 `.env.example` 为 `.env` 并填写微信配置：

```bash
cp .env.example .env
```

## 运行

```bash
# 开发模式（自动重启）
npm run dev

# 生产模式
npm start
```

## 本地测试

使用 ngrok 暴露本地服务：

```bash
ngrok http 3001
```

将 ngrok 生成的 HTTPS 地址配置到微信公众号后台的服务器配置中。
