/* global getProxiedImageUrl */
/**
 * 自动代理页面中所有微信图片（包括 iframe 内的图片）
 * 在页面加载完成后调用或通过 MutationObserver 监听 DOM 变化
 */

// 代理单个图片元素
async function proxyImage(imgElement) {
    const originalSrc = imgElement.src || imgElement.getAttribute('src');

    if (!originalSrc) return;

    if (originalSrc.includes('aliyuncs.com')) {
        // 避免重复代理
        if (imgElement.dataset.proxied === 'true') return;

        try {
            imgElement.dataset.proxied = 'processing';

            // 使用通用的 getProxiedImageUrl，它现在支持 aliyuncs.com
            const proxiedUrl = await getProxiedImageUrl(originalSrc);

            if (proxiedUrl && proxiedUrl.startsWith('data:image')) {
                imgElement.src = proxiedUrl;
                imgElement.dataset.proxied = 'true';
                imgElement.dataset.originalSrc = originalSrc;
            } else {
                imgElement.dataset.proxied = 'failed';
            }
        } catch (error) {
            console.error('代理阿里云图片失败:', error);
            imgElement.dataset.proxied = 'failed';
        }
        return;
    }

    // 策略 B: 微信图片 (防盗链代理)
    if (!originalSrc.includes('.qpic.cn')) {
        return; // 不是目标图片，跳过
    }

    // 避免重复代理
    if (imgElement.dataset.proxied === 'true') {
        return;
    }

    try {
        // 标记为正在代理
        imgElement.dataset.proxied = 'processing';

        // 调用代理函数
        const proxiedUrl = await getProxiedImageUrl(originalSrc);

        if (proxiedUrl !== originalSrc) {
            // 代理成功，更新 src
            imgElement.src = proxiedUrl;
            imgElement.dataset.proxied = 'true';
            imgElement.dataset.originalSrc = originalSrc; // 保存原始 URL
        } else {
            imgElement.dataset.proxied = 'failed';
        }
    } catch (error) {
        imgElement.dataset.proxied = 'failed';
    }
}

// 代理指定文档中的所有微信图片
async function proxyImagesInDocument(doc) {
    const images = doc.querySelectorAll('img[src*=".qpic.cn"], img[src*="aliyuncs.com"]');

    for (const img of images) {
        await proxyImage(img);
    }
}

// 代理页面中所有微信图片（包括所有 iframe）
async function proxyAllWeChatImages() {
    // 代理主文档中的图片
    await proxyImagesInDocument(document);

    // 代理所有 iframe 中的图片
    const iframes = document.querySelectorAll('iframe');
    for (const iframe of iframes) {
        try {
            await proxyImagesInDocument(iframe.contentDocument);
        } catch (e) {
            // 跨域 iframe 无法访问，跳过
            console.debug('无法访问 iframe:', e.message);
        }
    }
}

// 在指定文档中启动监听器
function startObserverInDocument(doc) {
    const observer = new MutationObserver((mutations) => {
        mutations.forEach((mutation) => {
            mutation.addedNodes.forEach((node) => {
                if (node.nodeName === 'IMG') {
                    proxyImage(node);
                } else if (node.querySelectorAll) {
                    const images = node.querySelectorAll('img[src*=".qpic.cn"], img[src*="aliyuncs.com"]');
                    images.forEach(img => proxyImage(img));
                }
            });

            // 检查属性变化（如 src 属性改变）
            if (mutation.type === 'attributes' && mutation.target.nodeName === 'IMG') {
                if (mutation.attributeName === 'src') {
                    proxyImage(mutation.target);
                }
            }
        });
    });

    observer.observe(doc.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['src']
    });

    return observer;
}

// 启动主文档和所有 iframe 的监听器
function startImageProxyObserver() {
    // 监听主文档
    startObserverInDocument(document);

    // 为单个 iframe 初始化代理
    function initIframeProxy(iframe, index) {
        try {
            // 检查 iframe 是否已加载
            if (iframe.contentDocument && iframe.contentDocument.body) {
                startObserverInDocument(iframe.contentDocument);
                proxyImagesInDocument(iframe.contentDocument);
            } else {
                // iframe 还未加载完成，等待 load 事件
                iframe.addEventListener('load', () => {
                    try {
                        startObserverInDocument(iframe.contentDocument);
                        proxyImagesInDocument(iframe.contentDocument);
                    } catch (e) {
                        console.debug(`无法监听 iframe ${index}:`, e.message);
                    }
                });
            }
        } catch (e) {
            console.debug(`无法监听 iframe ${index}:`, e.message);
        }
    }

    // 初始化所有现有 iframe
    document.querySelectorAll('iframe').forEach((iframe, index) => {
        initIframeProxy(iframe, index);
    });

    // 多次快速检查，确保及时代理（100ms, 300ms, 600ms, 1000ms）
    const checkDelays = [100, 300, 600, 1000];
    checkDelays.forEach(delay => {
        setTimeout(() => {
            document.querySelectorAll('iframe').forEach((iframe, index) => {
                try {
                    if (iframe.contentDocument && iframe.contentDocument.body) {
                        const imgs = iframe.contentDocument.querySelectorAll('img[src*=".qpic.cn"], img[src*="aliyuncs.com"]');
                        if (imgs.length > 0) {
                            // 检查是否有未代理的图片
                            let needsProxy = false;
                            imgs.forEach(img => {
                                if (img.dataset.proxied !== 'true') {
                                    needsProxy = true;
                                }
                            });

                            if (needsProxy) {
                                proxyImagesInDocument(iframe.contentDocument);
                            }
                        }
                    }
                } catch (e) {
                    // 跨域或其他错误，忽略
                }
            });
        }, delay);
    });

    // 监听新添加的 iframe
    const iframeObserver = new MutationObserver((mutations) => {
        mutations.forEach((mutation) => {
            mutation.addedNodes.forEach((node) => {
                if (node.nodeName === 'IFRAME') {
                    const index = Array.from(document.querySelectorAll('iframe')).indexOf(node);
                    initIframeProxy(node, index);
                }
            });
        });
    });

    iframeObserver.observe(document.body, {
        childList: true,
        subtree: true
    });
}

// 页面加载完成后初始化
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        proxyAllWeChatImages();
        startImageProxyObserver();
    });
} else {
    proxyAllWeChatImages();
    startImageProxyObserver();
}

// 导出函数供外部使用
window.proxyImage = proxyImage;
window.proxyAllWeChatImages = proxyAllWeChatImages;
