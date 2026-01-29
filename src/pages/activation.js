/*
 * 激活页面逻辑
 * 处理微信扫码激活和状态管理
 */

document.addEventListener('DOMContentLoaded', async () => {
    // 状态面板
    const qrcodeState = document.getElementById('qrcode-state');
    const successState = document.getElementById('success-state');
    const resubscribeState = document.getElementById('resubscribe-state');

    // 按钮
    const refreshBtn = document.getElementById('refresh-qrcode');
    const startBtn = document.getElementById('start-btn');
    const resubscribeBtn = document.getElementById('resubscribe-btn');

    // 二维码容器
    const qrcodeContainer = document.getElementById('qrcode-container');
    const countdownEl = document.getElementById('countdown');

    let countdownTimer = null;
    let currentSceneStr = null;

    // 初始化
    init();

    async function init() {
        // 检查是否已激活
        const status = await window.subscriptionGuard.checkOnStartup();

        if (status.ok) {
            // 已激活，显示成功状态
            showSuccess(status.nickname);
        } else if (status.needResubscribe) {
            // 需要重新关注
            showResubscribe();
        } else {
            // 需要激活，显示二维码
            await showQRCode();
        }
    }

    // 显示二维码
    async function showQRCode() {
        showState('qrcode');

        try {
            qrcodeContainer.innerHTML = `
                <div class="qrcode-loading">
                    <div class="spinner"></div>
                    <span>正在获取二维码...</span>
                </div>
            `;

            const qrData = await window.subscriptionGuard.getQRCode();
            currentSceneStr = qrData.scene_str;

            // 显示二维码图片
            qrcodeContainer.innerHTML = `<img src="${qrData.url}" alt="扫码关注公众号">`;

            // 开始倒计时
            startCountdown(qrData.expire_seconds);

            // 开始轮询激活状态
            window.subscriptionGuard.pollActivation(
                currentSceneStr,
                onActivationSuccess,
                onQRCodeExpired,
                qrData.expire_seconds
            );

        } catch (error) {
            console.error('获取二维码失败:', error);
            const msg = error.message || String(error) || '未知错误';
            qrcodeContainer.innerHTML = `
                <div class="qrcode-loading">
                    <span style="color: #EF4444;">获取二维码失败</span>
                    <span style="font-size:12px;">${msg}</span>
                </div>
            `;
        }
    }

    // 激活成功回调
    function onActivationSuccess(data) {
        stopCountdown();
        showSuccess(data.nickname);
    }

    // 二维码过期回调
    function onQRCodeExpired() {
        stopCountdown();
        // 添加点击刷新功能和图标
        qrcodeContainer.innerHTML = `
            <div class="qrcode-loading" style="cursor: pointer;" onclick="document.getElementById('refresh-qrcode').click()" title="点击刷新">
                <svg style="width: 32px; height: 32px; color: #F59E0B; margin-bottom: 8px;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                <span style="color: #F59E0B; font-weight: bold;">二维码已过期</span>
                <span style="font-size:12px; color: #999;">点击此处刷新</span>
            </div>
        `;
    }

    // 显示成功状态
    function showSuccess(nickname) {
        showState('success');
        const userNickname = document.getElementById('user-nickname');
        if (nickname) {
            userNickname.textContent = `欢迎你，${nickname}`;
        } else {
            userNickname.textContent = '';
        }
    }

    // 显示需要重新关注状态
    function showResubscribe() {
        showState('resubscribe');
    }

    // 切换状态面板
    function showState(state) {
        qrcodeState.classList.remove('active');
        successState.classList.remove('active');
        resubscribeState.classList.remove('active');

        switch (state) {
            case 'qrcode':
                qrcodeState.classList.add('active');
                break;
            case 'success':
                successState.classList.add('active');
                break;
            case 'resubscribe':
                resubscribeState.classList.add('active');
                break;
        }
    }

    // 倒计时
    function startCountdown(seconds) {
        let remaining = seconds;
        countdownEl.textContent = remaining;

        countdownTimer = setInterval(() => {
            remaining--;
            countdownEl.textContent = remaining;

            if (remaining <= 0) {
                stopCountdown();
            }
        }, 1000);
    }

    function stopCountdown() {
        if (countdownTimer) {
            clearInterval(countdownTimer);
            countdownTimer = null;
        }
    }

    // 事件绑定
    refreshBtn.addEventListener('click', async () => {
        window.subscriptionGuard.stopPolling();
        stopCountdown();
        await showQRCode();
    });

    startBtn.addEventListener('click', () => {
        // 跳转到主应用
        window.location.href = '../index.html';
    });

    resubscribeBtn.addEventListener('click', async () => {
        window.subscriptionGuard.clearActivation();
        await showQRCode();
    });

    // Debug Logic (Simulate Scan)
    const debugBtn = document.getElementById('debug-simulate-scan');
    if (debugBtn) {
        debugBtn.addEventListener('click', async () => {
            if (!currentSceneStr) {
                window.showNotification('二维码尚未生成，请稍候...', 'warning');
                return;
            }

            const confirmed = await window.showDialog({
                title: '测试确认',
                content: '确定要模拟微信扫码成功吗？\n(仅用于本地开发测试)',
                type: 'info',
                okText: '确定模拟',
                cancelText: '取消'
            });

            if (confirmed) {
                try {
                    const xml = `<xml><ToUserName><![CDATA[gh_debug]]></ToUserName><FromUserName><![CDATA[o_debug_${Date.now()}]]></FromUserName><CreateTime>${Math.floor(Date.now() / 1000)}</CreateTime><MsgType><![CDATA[event]]></MsgType><Event><![CDATA[SCAN]]></Event><EventKey><![CDATA[${currentSceneStr}]]></EventKey></xml>`;

                    await fetch('http://localhost:3002/wechat/callback', {
                        method: 'POST',
                        headers: { 'Content-Type': 'text/xml' },
                        body: xml
                    });

                    console.log('模拟回调发送成功');
                } catch (e) {
                    window.showNotification('发送模拟请求失败: ' + e.message, 'error');
                }
            }
        });
    }
});

// Window Control Logic
document.addEventListener('DOMContentLoaded', () => {
    if (window.__TAURI__) {
        // Access Tauri Window API
        // In some configs it might be window.__TAURI__.window or window.__TAURI__.tauri.window
        // We accept that it is globally available as configured
        const tauriWindow = window.__TAURI__.window;

        if (tauriWindow) {
            const appWindow = tauriWindow.getCurrentWindow();

            const minBtn = document.getElementById('win-minimize');
            const closeBtn = document.getElementById('win-close');

            if (minBtn) {
                minBtn.addEventListener('click', () => appWindow.minimize());
            }

            if (closeBtn) {
                closeBtn.addEventListener('click', () => appWindow.close());
            }
        }
    }
});
