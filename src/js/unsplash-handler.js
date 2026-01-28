/**
 * Unsplash 图片搜索处理器
 * 替代旧的/未找到的 getRelatedImage 实现，提供更精准的搜索和去重功能
 */

// 获取配置
function getUnsplashSettings() {
    try {
        const rawSaved = localStorage.getItem('ai_image_settings');
        if (rawSaved) {
            return JSON.parse(rawSaved);
        }
    } catch (e) {
        console.error('Failed to parse ai_image_settings', e);
    }
    return {};
}

// 医疗/健康领域中文关键词到英文的映射 (用于增强搜索成功率)
const MEDICAL_KEYWORD_MAP = {
    '心脏': 'heart medical anatomy Asian',
    '肺部': 'lungs respiratory medical Asian',
    '血液': 'blood medical test Asian',
    '大脑': 'brain neurology medical Asian',
    '脊柱': 'spine chiropractic medical Asian',
    '体检': 'medical checkup examination Asian',
    '医生': 'doctor medical professional Asian',
    '护士': 'nurse care hospital Asian',
    '医院': 'hospital building clinic Asian',
    '手术': 'surgery operation room medical',
    '药物': 'medicine pills pharmacy Asian',
    '疫苗': 'vaccine injection medical',
    '流感': 'flu virus medical cold',
    '过敏': 'allergy medical symptoms',
    '牙科': 'dentistry dental care doctor Asian',
    '眼科': 'ophthalmology eye exam doctor Asian',
    '康复': 'rehabilitation physical therapy Asian',
    '老年': 'elderly care medical Asian',
    '儿童': 'pediatrician child health Asian',
    '中医': 'traditional chinese medicine acupuncture',
    '健康': 'healthy lifestyle wellness Asian',
    '饮食': 'healthy food nutrition',
    '运动': 'fitness exercise health Asian'
};

/**
 * 从 Unsplash 搜索相关图片
 * @param {string} query - 搜索关键词
 * @param {Set} usedUrls - 已使用的图片 URL 集合
 * @param {number} index - 图片索引
 * @returns {Promise<string|null>} 图片 URL
 */
async function getRelatedImage(query, usedUrls, index = 0) {
    if (!query) return null;

    const settings = getUnsplashSettings();
    const accessKey = settings.unsplashKey;

    if (!accessKey) {
        console.warn('⚠️ [Unsplash Handler] No API Key found.');
        return null;
    }

    // 内部执行搜索的闭包
    const performSearch = async (searchTerm) => {
        try {
            const page = Math.floor(Math.random() * 2) + 1; // 随机取前2页
            const endpoint = `https://api.unsplash.com/search/photos?page=${page}&per_page=15&query=${encodeURIComponent(searchTerm)}&orientation=landscape`;

            const response = await fetch(endpoint, {
                headers: { 'Authorization': `Client-ID ${accessKey}` }
            });

            if (!response.ok) return null;
            const data = await response.json();

            if (data && data.results && data.results.length > 0) {
                // 过滤掉已使用的
                const available = data.results.filter(img =>
                    !usedUrls.has(img.urls.regular) && !usedUrls.has(img.urls.small)
                );

                if (available.length > 0) {
                    return available[Math.floor(Math.random() * available.length)].urls.regular;
                }
                return data.results[0].urls.regular; // 兜底返回第一个
            }
            return null;
        } catch (e) {
            console.error('Search error:', e);
            return null;
        }
    };

    try {
        let result = await performSearch(query);

        if (!result) {
            for (const [zh, en] of Object.entries(MEDICAL_KEYWORD_MAP)) {
                if (query.includes(zh)) {
                    result = await performSearch(en);
                    break;
                }
            }
        }

        if (!result && query.length > 30 && !/[\u4e00-\u9fa5]/.test(query)) {
            const simplified = query.split(/\s+/).slice(0, 4).join(' ');
            result = await performSearch(simplified);
        }

        if (result) {
            console.log('✅ [Unsplash] Image Found');
            return result;
        }

        return null;

    } catch (error) {
        console.error('❌ [Unsplash] Error:', error);
        return null;
    }
}

// 导出到全局
window.getRelatedImage = getRelatedImage;
