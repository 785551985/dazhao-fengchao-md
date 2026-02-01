/*
 * 微信关注验证后端服务
 * 用于处理微信扫码关注、验证关注状态等功能
 * v1.2
 */

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
const xml2js = require('xml2js');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.text({ type: 'text/xml' }));

// 配置
const config = {
    appId: process.env.WECHAT_APP_ID,
    appSecret: process.env.WECHAT_APP_SECRET,
    token: process.env.WECHAT_TOKEN || 'dazhao_verify_token',
    port: process.env.PORT || 3002
};

// 内存存储（生产环境应使用 Redis 或数据库）
const store = {
    accessToken: null,
    tokenExpireAt: 0,
    pendingScans: new Map(),      // 待扫码确认的二维码
    activatedUsers: new Map()      // 已激活用户
};

// ==================== 工具函数 ====================

/**
 * 获取微信 Access Token（带缓存，使用 Stable Token 接口）
 */
async function getAccessToken(forceRefresh = false) {
    const now = Date.now();
    if (!forceRefresh && store.accessToken && now < store.tokenExpireAt) {
        return store.accessToken;
    }

    // 使用 Stable Token 接口，更稳定，防止被其他服务顶掉
    const url = `https://api.weixin.qq.com/cgi-bin/stable_token`;

    console.log(`🔑 正在获取 Access Token (Stable)... AppID: ${config.appId}`);

    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                grant_type: 'client_credential',
                appid: config.appId,
                secret: config.appSecret,
                force_refresh: forceRefresh
            })
        });

        const data = await response.json();

        console.log('📡 微信 AccessToken 响应:', JSON.stringify(data));

        if (data.access_token) {
            store.accessToken = data.access_token;
            // expires_in 通常是 7200 秒
            store.tokenExpireAt = now + (data.expires_in - 300) * 1000;
            console.log('✅ Access Token 获取成功');
            return store.accessToken;
        } else {
            console.error('❌ 获取 Access Token 失败:', data);
            throw new Error(data.errmsg || JSON.stringify(data) || '获取 Access Token 失败');
        }
    } catch (error) {
        console.error('❌ 获取 Access Token 异常:', error);
        throw error;
    }
}

/**
 * 验证微信签名
 */
function verifySignature(signature, timestamp, nonce) {
    const arr = [config.token, timestamp, nonce].sort();
    const str = arr.join('');
    const hash = crypto.createHash('sha1').update(str).digest('hex');
    return hash === signature;
}

/**
 * 解析 XML
 */
async function parseXml(xml) {
    return new Promise((resolve, reject) => {
        xml2js.parseString(xml, { explicitArray: false }, (err, result) => {
            if (err) reject(err);
            else resolve(result.xml);
        });
    });
}

// ==================== API 接口 ====================

/**
 * 健康检查
 */
app.get('/health', (req, res) => {
    res.json({ status: 'ok', time: new Date().toISOString() });
});

/**
 * 微信服务器验证（GET 请求）
 */
app.get('/wechat/callback', (req, res) => {
    const { signature, timestamp, nonce, echostr } = req.query;

    if (verifySignature(signature, timestamp, nonce)) {
        console.log('✅ 微信服务器验证成功');
        res.send(echostr);
    } else {
        console.log('❌ 微信签名验证失败');
        res.status(403).send('Invalid signature');
    }
});

/**
 * 微信事件推送（POST 请求）
 */
app.post('/wechat/callback', async (req, res) => {
    try {
        const xmlData = await parseXml(req.body);
        console.log('📨 收到微信事件:', xmlData.Event, xmlData.EventKey);

        const { Event, EventKey, FromUserName, ToUserName } = xmlData;

        // 处理关注事件
        if (Event === 'subscribe' || Event === 'SCAN') {
            const sceneStr = EventKey ? EventKey.replace('qrscene_', '') : '';

            if (sceneStr && store.pendingScans.has(sceneStr)) {
                const pending = store.pendingScans.get(sceneStr);
                pending.status = 'activated';
                pending.openid = FromUserName;
                pending.activatedAt = new Date().toISOString();

                // 保存到已激活用户
                store.activatedUsers.set(pending.deviceId, {
                    openid: FromUserName,
                    deviceId: pending.deviceId,
                    activatedAt: pending.activatedAt,
                    lastVerified: pending.activatedAt
                });

                console.log(`✅ 用户激活成功: ${FromUserName}, 设备: ${pending.deviceId}`);
            }

            // 回复欢迎消息
            const replyXml = `
                <xml>
                    <ToUserName><![CDATA[${FromUserName}]]></ToUserName>
                    <FromUserName><![CDATA[${ToUserName}]]></FromUserName>
                    <CreateTime>${Math.floor(Date.now() / 1000)}</CreateTime>
                    <MsgType><![CDATA[text]]></MsgType>
                    <Content><![CDATA[🎉 感谢关注！您的应用已成功激活。]]></Content>
                </xml>
            `;
            res.type('application/xml').send(replyXml);
            return;
        }

        // 处理取消关注事件
        if (Event === 'unsubscribe') {
            console.log(`📤 用户取消关注: ${FromUserName}`);
            // 可以在这里标记用户为未关注状态
        }

        res.send('success');
    } catch (error) {
        console.error('❌ 处理微信事件失败:', error);
        res.send('success');
    }
});

/**
 * 生成登录二维码
 */
app.get('/api/auth/qrcode', async (req, res) => {
    try {
        const { device_id } = req.query;

        if (!device_id) {
            return res.status(400).json({ error: '缺少 device_id 参数' });
        }

        const sceneStr = `${device_id}_${Date.now()}`;

        // 封装创建二维码的请求
        const createQRCode = async (token) => {
            const qrResponse = await fetch(
                `https://api.weixin.qq.com/cgi-bin/qrcode/create?access_token=${token}`,
                {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        expire_seconds: 300,
                        action_name: 'QR_STR_SCENE',
                        action_info: { scene: { scene_str: sceneStr } }
                    })
                }
            );
            return await qrResponse.json();
        };

        // 第一次尝试
        let token = await getAccessToken();
        let qrData = await createQRCode(token);

        // 如果 Token 无效 (40001) 或过期 (42001)，强制刷新后重试
        if (qrData.errcode === 40001 || qrData.errcode === 42001) {
            console.log('⚠️ Access Token 可能已过期或无效，强制刷新重试...');
            token = await getAccessToken(true); // 强制刷新
            qrData = await createQRCode(token);
        }

        if (qrData.errcode) {
            console.error('❌ 创建二维码失败:', qrData);
            return res.status(500).json({ error: qrData.errmsg });
        }

        // 保存待扫码状态
        store.pendingScans.set(sceneStr, {
            deviceId: device_id,
            status: 'pending',
            createdAt: new Date().toISOString()
        });

        // 5分钟后清理
        setTimeout(() => store.pendingScans.delete(sceneStr), 300000);

        console.log(`📱 生成二维码: ${sceneStr}`);

        res.json({
            scene_str: sceneStr,
            ticket: qrData.ticket,
            url: `https://mp.weixin.qq.com/cgi-bin/showqrcode?ticket=${encodeURIComponent(qrData.ticket)}`,
            expire_seconds: 300
        });
    } catch (error) {
        console.error('❌ 生成二维码失败:', error);
        res.status(500).json({ error: error.message });
    }
});

/**
 * 检查激活状态（轮询接口）
 */
app.get('/api/auth/check', (req, res) => {
    const { scene } = req.query;

    if (!scene) {
        return res.status(400).json({ error: '缺少 scene 参数' });
    }

    const pending = store.pendingScans.get(scene);

    if (!pending) {
        return res.json({ activated: false, expired: true });
    }

    if (pending.status === 'activated') {
        res.json({
            activated: true,
            openid: pending.openid,
            device_id: pending.deviceId
        });
    } else {
        res.json({ activated: false });
    }
});

/**
 * 验证关注状态（定期验证接口）
 */
app.post('/api/auth/verify', async (req, res) => {
    try {
        const { openid, device_id } = req.body;

        if (!openid) {
            return res.status(400).json({ error: '缺少 openid 参数' });
        }

        const token = await getAccessToken();

        // 查询用户信息
        const userResponse = await fetch(
            `https://api.weixin.qq.com/cgi-bin/user/info?access_token=${token}&openid=${openid}&lang=zh_CN`
        );
        const userData = await userResponse.json();

        if (userData.errcode) {
            console.error('❌ 查询用户信息失败:', userData);
            return res.status(500).json({ error: userData.errmsg });
        }

        const isSubscribed = userData.subscribe === 1;

        // 更新验证时间
        if (device_id && store.activatedUsers.has(device_id)) {
            const user = store.activatedUsers.get(device_id);
            user.lastVerified = new Date().toISOString();
            user.isSubscribed = isSubscribed;
        }

        console.log(`🔍 验证用户关注状态: ${openid} -> ${isSubscribed ? '已关注' : '未关注'}`);

        res.json({
            subscribed: isSubscribed,
            need_reauth: !isSubscribed,
            nickname: userData.nickname || '',
            headimgurl: userData.headimgurl || ''
        });
    } catch (error) {
        console.error('❌ 验证关注状态失败:', error);
        res.status(500).json({ error: error.message });
    }
});

// ==================== 启动服务 ====================

app.listen(config.port, () => {
    console.log('');
    console.log('🚀 微信关注验证服务已启动');
    console.log(`   地址: http://localhost:${config.port}`);
    console.log(`   健康检查: http://localhost:${config.port}/health`);
    console.log('');
    console.log('📝 请确保已配置 .env 文件中的微信参数');
    console.log('');
});
