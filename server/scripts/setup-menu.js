/**
 * 微信自定义菜单设置脚本
 * 运行方式: node server/scripts/setup-menu.js
 */

const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const config = {
    appId: process.env.WECHAT_APP_ID,
    appSecret: process.env.WECHAT_APP_SECRET
};

async function getAccessToken() {
    const url = `https://api.weixin.qq.com/cgi-bin/stable_token`;
    console.log(`🔑 正在获取 Access Token... AppID: ${config.appId}`);

    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                grant_type: 'client_credential',
                appid: config.appId,
                secret: config.appSecret
            })
        });

        const data = await response.json();
        if (data.access_token) {
            return data.access_token;
        } else {
            throw new Error(data.errmsg || '获取 Access Token 失败');
        }
    } catch (error) {
        console.error('❌ 获取 Access Token 异常:', error);
        throw error;
    }
}

async function setupMenu() {
    try {
        if (!config.appId || !config.appSecret) {
            throw new Error('请先在 server/.env 中配置 WECHAT_APP_ID 和 WECHAT_APP_SECRET');
        }

        const token = await getAccessToken();
        const menuConfigPath = path.join(__dirname, '../menu-config.json');

        if (!fs.existsSync(menuConfigPath)) {
            throw new Error('未找到 menu-config.json 配置文件');
        }

        const menuData = JSON.parse(fs.readFileSync(menuConfigPath, 'utf-8'));

        console.log('🚀 正在发布自定义菜单...');

        const response = await fetch(
            `https://api.weixin.qq.com/cgi-bin/menu/create?access_token=${token}`,
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(menuData)
            }
        );

        const result = await response.json();

        if (result.errcode === 0) {
            console.log('✅ 自定义菜单发布成功！');
            console.log('💡 注意：由于微信缓存，新菜单可能需要几小时才能在手机上显示，建议先取消关注再重新关注查看。');
        } else {
            console.error('❌ 发布失败:', result);
        }
    } catch (error) {
        console.error('❌ 执行失败:', error.message);
    }
}

setupMenu();
