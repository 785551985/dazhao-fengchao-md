/* global tauri */
// 负责应用启动时的版本检查与强制更新逻辑
// 依赖 @tauri-apps/plugin-updater, @tauri-apps/plugin-process

class UpdaterGuard {
    constructor() {
        this.checkOnStartup();
    }

    async checkOnStartup() {
        if (!window.__TAURI__) {
            console.log('非 Tauri 环境，跳过更新检查');
            return;
        }

        // 🔥 本地开发调试环境 (npm run dev / Vite 端口 1420)，自动跳过更新拦截弹窗，防止影响开发体验
        const isDevMode = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' || window.location.port === '1420' || window.location.port === '5173';
        if (isDevMode) {
            console.log('🚧 当前处于本地开发环境 (Dev Mode)，自动屏蔽更新弹窗');
            return;
        }

        try {
            console.log('🔍 开始检查更新...');
            const { check } = window.__TAURI__.updater;
            const update = await check();

            if (update) {
                console.log(`发现新版本: ${update.version}`);

                // 检查是否为强制更新 (Critical Update)
                // 约定：在 update.json 的 extra 字段或者 notes 中包含 [CRITICAL] 标记
                // 或者根据版本号差异策略 (e.g., 主版本号变化)

                // 此处我们假定 update 对象在未来会包含 .critical 字段，
                // 或者简单解析 notes
                // 强制更新策略：只要发现新版本，必须强制更新
                // 不再区分 notify 或 modal，统一使用 BlockingModal
                console.log('强制更新策略生效: Blocking usage');
                this.showBlockingModal(update);
            } else {
                console.log('当前已是最新版本');
            }
        } catch (error) {
            // 忽略未发布新版本时的 404 错误
            if (error.toString().includes('Could not fetch a valid release JSON')) {
                console.log('ℹ️ 未检测到新版本配置 (正常，若未发布新版)');
                return;
            }
            console.error('检查更新失败:', error);
        }
    }

    showBlockingModal(update) {
        // 创建一个霸屏的 Modal
        const modal = document.createElement('div');
        modal.id = 'critical-update-modal';
        modal.style.cssText = `
            position: fixed;
            top: 0; left: 0; width: 100vw; height: 100vh;
            background: rgba(0, 0, 0, 0.85);
            z-index: 99999;
            display: flex;
            align-items: center;
            justify-content: center;
            backdrop-filter: blur(5px);
        `;

        modal.innerHTML = `
            <div style="background: white; padding: 30px; border-radius: 12px; width: 400px; text-align: center; box-shadow: 0 10px 25px rgba(0,0,0,0.5);">
                <div style="font-size: 48px; margin-bottom: 20px;">✨</div>
                <h2 style="margin: 0 0 10px; color: #1e293b;">发现精彩新版本</h2>
                <p style="color: #64748b; margin-bottom: 20px;">为了让您体验更稳定的服务与新功能，需要升级到 <strong>v${update.version}</strong> 才能继续使用。</p>
                <div style="background: #f1f5f9; padding: 15px; border-radius: 6px; text-align: left; margin-bottom: 25px; font-size: 13px; color: #475569; max-height: 100px; overflow-y: auto;">
                    ${update.body || '包含多项安全修复与性能提升。'}
                </div>
                <button id="btn-force-update" style="background: #ef4444; color: white; border: none; padding: 12px 30px; border-radius: 6px; font-weight: 600; cursor: pointer; transition: all 0.2s; width: 100%;">
                    立即更新并重启
                </button>
                <p id="update-status" style="margin-top: 15px; font-size: 12px; color: #94a3b8; display: none;">正在下载更新包...</p>
            </div>
        `;

        document.body.appendChild(modal);

        // 绑定更新事件
        const btn = document.getElementById('btn-force-update');
        const status = document.getElementById('update-status');

        btn.onclick = async () => {
            try {
                btn.disabled = true;
                btn.style.opacity = '0.7';
                btn.textContent = '正在下载...';
                status.style.display = 'block';

                let downloaded = 0;
                let contentLength = 0;

                await update.downloadAndInstall((event) => {
                    switch (event.event) {
                        case 'Started':
                            contentLength = event.data.contentLength;
                            console.log(`开始下载，大小: ${contentLength}`);
                            break;
                        case 'Progress': {
                            downloaded += event.data.chunkLength;
                            const percent = contentLength > 0 ? Math.floor((downloaded / contentLength) * 100) : 0;
                            status.textContent = `正在下载更新包... ${percent}%`;
                            break;
                        }
                        case 'Finished':
                            status.textContent = '下载完成，正在安装...';
                            break;
                    }
                });

                // 重启应用
                const { relaunch } = window.__TAURI__.process;
                await relaunch();
            } catch (e) {
                console.error('更新失败:', e);
                status.textContent = '更新失败: ' + e.message;
                status.style.color = '#ef4444';
                btn.disabled = false;
                btn.textContent = '重试';
                btn.style.opacity = '1';
            }
        };
    }

    async checkManualUpdate() {
        if (!window.__TAURI__) {
            console.warn('非 Tauri 环境，无法检查更新');
            return;
        }

        try {
            console.log('🔍 手动检查更新...');
            const { check } = window.__TAURI__.updater;
            const update = await check();

            if (update) {
                console.log(`发现新版本: ${update.version}`);
                this.showBlockingModal(update);
            } else {
                console.log('当前已是最新版本');
                const version = await window.__TAURI__.app.getVersion();
                if (window.showNotification) {
                    window.showNotification(`✨ 当前已是最新版本 (v${version})`, 'success');
                } else {
                    alert(`当前已是最新版本 (v${version})`);
                }
            }
        } catch (error) {
            const errorMsg = error?.message || error?.toString() || '未知错误';

            // 如果是常规的 404 或解析失败（通常意味着没有发布新版本），视为“已是最新版”
            if (errorMsg.includes('Could not fetch a valid release JSON') || errorMsg.includes('404')) {
                const version = await window.__TAURI__.app.getVersion();
                if (window.showNotification) {
                    window.showNotification(`✨ 当前已是最新版本 (v${version})`, 'success');
                } else {
                    alert(`当前已是最新版本 (v${version})`);
                }
                return;
            }

            console.error('手动检查更新失败:', error);
            if (window.showNotification) {
                window.showNotification('检查更新失败: ' + errorMsg, 'error');
            } else {
                showNotification('检查更新失败，请稍后再试: ' + errorMsg, 'error');
            }
        }
    }
}

// 启动守卫
window.updaterGuard = new UpdaterGuard();
