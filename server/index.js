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

        // 处理扫码关注/扫码事件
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
            const welcomeText = '🎉 欢迎来到大招科技！\n\n我们将 AI 技术引入医疗增长，为您实现真正的维度跃迁：\n\n✅ 看清流量：追踪全网数据，告别投放盲区。\n✅ 内容超频：AI 1秒产出医疗合规爆款，单兵即团队。\n✅ 抢占入口：布局 AGI 时代搜索优化，让 AI 推荐你的品牌。\n\n💡 开启进化指令：\n1️⃣ 回复“下载”：安装大招编辑器最新版\n2️⃣ 回复“大招”：解锁增长军火库细则\n3️⃣ 回复“联系”：对接商业合作/创始人\n\n把琐事交给AI，让情怀回归自我。';
            res.type('application/xml').send(buildTextReply(FromUserName, ToUserName, welcomeText));
            return;
        }

        // 处理自定义菜单点击事件
        if (Event === 'CLICK') {
            if (EventKey === 'MENU_BIZ_COOPERATION') {
                const mediaId = 'Fwmg4hQ5XYdNn5GDuXIyb6f866aj577KDoruxNtGyOgk_JB7C5-9kSC5FHIyAy6w';
                res.type('application/xml').send(buildImageReply(FromUserName, ToUserName, mediaId));
                return;
            }
            if (EventKey === 'MENU_CASES') {
                const casesText = '📂 大招科技·实战案例展示：\n\n1️⃣ 【品牌官网】\n标准化、高权重医疗营销官网\n🔗 <a href="http://www.lejoy.cloud/">点击查看演示</a>\n\n2️⃣ 【H5 招聘】\nAI驱动的高转化裂变系统\n🔗 <a href="https://job.ylglxt.cn/">点击查看演示</a>\n\n3️⃣ 【小程序】\n私域增长闭环定制开发\n🔗 #小程序://永嘉同安医院-官方/iUx55XhMwN1Cvdm\n\n（公众号对话框内发送：案例，随时查看展示）\n想要获取更多行业方案，请回复“联系”。';
                res.type('application/xml').send(buildTextReply(FromUserName, ToUserName, casesText));
                return;
            }
        }

        // 处理文本消息（自动回复逻辑）
        if (xmlData.MsgType === 'text') {
            const content = xmlData.Content.trim();
            let replyContent = '';

            console.log(`💬 收到用户消息: ${content}`);

            // 关键词匹配逻辑
            if (content === '体系' || content === '大招') {
                replyContent = '🚀 大招·增长军火库细则：\n\n👁️ Q-鹰眼：数据显微镜。解决“钱花哪了、人从哪流失”的千古难题。\n⚖️ W-天秤：ROI 审判官。跳过咨询假象，直接锁定成交额最高的渠道。\n🐝 E-蜂巢：内容母体。让您的编辑拥有“AI外挂”，产出效率提升100倍。\n🗼 R-灯塔：流量出口。在 AGI 时代，抢占品牌数字主权。\n\n详情请回复具体产品名（如：灯塔）或回复“联系”。';
            } else if (content === '理念') {
                replyContent = '💡 维度跃迁：医疗营销不存在“流量红利消失”，只存在“维度跃迁”。\n\n大招科技不解决旧维度的内卷，只提供 4.0 AGI 时代的武器。谁掌握了 AI 的答案，谁就拥有了数字主权。';
            } else if (content === '下载') {
                replyContent = '🌐 【大招编辑器下载】\n\n下载页面已上线！目前支持 Windows 和 macOS 系统。\n\n🔗 <a href="http://www.ylglxt.cn/editor">点击进入下载页面</a>\n\n即刻开启您的 AI 提效之旅！';
            } else if (content === '鹰眼') {
                replyContent = '👁️ Q-鹰眼 · 全域显微镜\n\n一句话定位：全渠道数据追踪与私有化数据中台。\n\n解决痛点：打通竞价、信息流、地推数据，让源头清晰可见，精准定位流失节点。';
            } else if (content === '天秤') {
                replyContent = '⚖️ W-天秤 · ROI 智能归因\n\n一句话定位：基于真实成交的智能归因决策系统。\n\n解决痛点：锁定真正带来现金流的投放渠道，透视客服黑盒，倒逼话术升级。';
            } else if (content === '蜂巢') {
                replyContent = '🐝 E-蜂巢 · AIGC 内容工厂\n\n一句话定位：全模态内容量产与分发矩阵。\n\n解决痛点：医疗合规文案量产，全网一键分发，让单兵拥有团队级战斗能力。';
            } else if (content === '灯塔') {
                replyContent = '🗼 R-灯塔 · GEO 品牌主权\n\n一句话定位：针对生成式 AI 的搜索优化与数字员工。\n\n解决痛点：抢占 AGI 时代对话入口，24/7 自动交付与接待。';
            } else if (content === '创始人' || content === '陈昭林') {
                replyContent = '👤 创始人：陈昭林\n\n不做追逐技术的盲从者，做掌控结果的实战派。\n\n拥有 10 年+ 医疗操盘经验与 AGI 架构实战背景，为了解决具体的商业痛点编写每一行代码。';
            } else if (content === '联系' || content === '地址') {
                replyContent = '📍 杭州市上城区九堡客运中心站场大楼\n📞 电话: 176-7996-6550\n📧 邮箱: chenzhaolin8888@gmail.com\n\n回复“商务合作”获取专属联络人二维码。';
            } else if (content === '案例') {
                replyContent = '📂 大招科技·实战案例展示：\n\n1️⃣ 【品牌官网】\n标准化、高权重医疗营销官网\n🔗 <a href="http://www.lejoy.cloud/">点击查看演示</a>\n\n2️⃣ 【H5 招聘】\nAI驱动的高转化裂变系统\n🔗 <a href="https://job.ylglxt.cn/">点击查看演示</a>\n\n3️⃣ 【小程序】\n私域增长闭环定制开发\n🔗 #小程序://永嘉同安医院-官方/iUx55XhMwN1Cvdm\n\n（公众号对话框内发送：案例，随时查看展示）\n想要获取更多行业方案，请回复“联系”。';
            } else if (content === '商务合作') {
                const mediaId = 'Fwmg4hQ5XYdNn5GDuXIyb6f866aj577KDoruxNtGyOgk_JB7C5-9kSC5FHIyAy6w';
                // 已经在回复中直接弹出图片，这里在后台日志记录一下
                console.log('📤 发送商务合作二维码图片');
                res.type('application/xml').send(buildImageReply(FromUserName, ToUserName, mediaId));
                return;
            } else if (content === '激活') {
                replyContent = '🔑 您已成功关注并激活大招编辑器。';
            }

            if (replyContent) {
                res.type('application/xml').send(buildTextReply(FromUserName, ToUserName, replyContent));
                return;
            }

            // 收到非关键词消息的默认回复
            const defaultReply = '收到您的消息！如果需要了解产品，请回复“大招”；若需联系我们，请回复“联系”。';
            res.type('application/xml').send(buildTextReply(FromUserName, ToUserName, defaultReply));
            return;
        }

        // 处理取消关注事件
        if (Event === 'unsubscribe') {
            console.log(`📤 用户取消关注: ${FromUserName}`);
        }

        res.send('success');
    } catch (error) {
        console.error('❌ 处理微信事件失败:', error);
        res.send('success');
    }
});

/**
 * 构建文本回复 XML
 */
function buildTextReply(toUser, fromUser, content) {
    return `
        <xml>
            <ToUserName><![CDATA[${toUser}]]></ToUserName>
            <FromUserName><![CDATA[${fromUser}]]></FromUserName>
            <CreateTime>${Math.floor(Date.now() / 1000)}</CreateTime>
            <MsgType><![CDATA[text]]></MsgType>
            <Content><![CDATA[${content}]]></Content>
        </xml>
    `;
}

/**
 * 构建图片回复 XML
 * @param {string} mediaId 微信素材库中的图片 ID
 */
function buildImageReply(toUser, fromUser, mediaId) {
    return `
        <xml>
            <ToUserName><![CDATA[${toUser}]]></ToUserName>
            <FromUserName><![CDATA[${fromUser}]]></FromUserName>
            <CreateTime>${Math.floor(Date.now() / 1000)}</CreateTime>
            <MsgType><![CDATA[image]]></MsgType>
            <Image>
                <MediaId><![CDATA[${mediaId}]]></MediaId>
            </Image>
        </xml>
    `;
}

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
