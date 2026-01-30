/**
 * 图片库管理器界面逻辑
 */

let currentFilter = 'all';
let currentImageId = null;

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', async () => {
    await initializePage();
    setupEventListeners();
});

/**
 * 初始化页面
 */
async function initializePage() {
    await window.imageLibrary.initialize();
    renderCategories();
    renderGallery();
    updateStatistics();
}

/**
 * 设置事件监听
 */
function setupEventListeners() {
    // 搜索
    document.getElementById('searchInput').addEventListener('input', (e) => {
        renderGallery(e.target.value);
    });

    // 文件上传
    const fileInput = document.getElementById('fileInput');
    fileInput.addEventListener('change', handleFileSelect);

    // 🎯 统一绑定删除按钮事件
    const delBtn = document.getElementById('delImgBtn');
    if (delBtn) {
        delBtn.addEventListener('click', deleteImage);
    }

    // 拖拽上传
    const uploadArea = document.getElementById('uploadArea');
    uploadArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        uploadArea.classList.add('dragover');
    });

    uploadArea.addEventListener('dragleave', () => {
        uploadArea.classList.remove('dragover');
    });

    uploadArea.addEventListener('drop', (e) => {
        e.preventDefault();
        uploadArea.classList.remove('dragover');
        const files = e.dataTransfer.files;
        handleFiles(files);
    });
}

/**
 * 渲染分类
 */
function renderCategories() {
    const container = document.getElementById('categoriesContainer');
    const categories = window.imageLibrary.getCategories();

    const allChip = `
        <div class="category-chip ${currentFilter === 'all' ? 'active' : ''}" 
             onclick="filterByCategory('all')">
            📂 全部
        </div>
    `;

    const categoryChips = categories
        .map(
            (cat) => `
        <div class="category-chip ${currentFilter === cat.id ? 'active' : ''}" 
             onclick="filterByCategory('${cat.id}')">
            ${cat.icon} ${cat.name}
        </div>
    `
        )
        .join('');

    container.innerHTML = allChip + categoryChips;
}

/**
 * 按分类筛选
 */
function filterByCategory(categoryId) {
    currentFilter = categoryId;
    renderCategories();
    renderGallery();
}

/**
 * 渲染图片库
 */
async function renderGallery(searchQuery = '') {
    const gallery = document.getElementById('gallery');
    const emptyState = document.getElementById('emptyState');

    let images;
    if (searchQuery) {
        images = window.imageLibrary.searchImages(searchQuery);
    } else if (currentFilter === 'all') {
        images = window.imageLibrary.images;
    } else {
        images = window.imageLibrary.getImagesByCategory(currentFilter);
    }

    if (images.length === 0) {
        gallery.style.display = 'none';
        emptyState.style.display = 'block';
        return;
    }

    gallery.style.display = 'grid';
    emptyState.style.display = 'none';

    // 清空现有画廊以避免重复渲染
    gallery.innerHTML = '';

    for (const image of images) {
        const card = document.createElement('div');
        card.className = 'image-card';
        card.onclick = () => showImageDetail(image.id);

        // 🎯 动态获取预览图
        let displayUrl = image.wechatUrl || image.thumbnail;
        if (image.localPath) {
            const localUrl = await window.imageLibrary.getLocalImageUrl(image.localPath);
            if (localUrl) displayUrl = localUrl;
        }

        card.innerHTML = `
            <img src="${displayUrl}" 
                 class="image-preview" 
                 alt="${image.filename}"
                 onerror="this.src='data:image/svg+xml,%3Csvg xmlns=\\'http://www.w3.org/2000/svg\\' width=\\'240\\' height=\\'200\\'%3E%3Crect fill=\\'%23f3f4f6\\' width=\\'240\\' height=\\'200\\'/%3E%3Ctext x=\\'50%25\\' y=\\'50%25\\' text-anchor=\\'middle\\' fill=\\'%239ca3af\\' font-family=\\'sans-serif\\'%3E无图片%3C/text%3E%3C/svg%3E'">
            <div class="image-info">
                <h4>${image.filename}</h4>
                <div class="image-tags">
                    ${image.tags
                        .slice(0, 3)
                        .map((tag) => `<span class="tag">${tag}</span>`)
                        .join('')}
                </div>
                <div class="image-meta">
                    <span>${image.wechatUrl ? '✅ 已同步微信' : '⏳ 待同步'}</span>
                    <span>使用 ${image.usageCount} 次</span>
                </div>
            </div>
        `;
        gallery.appendChild(card);
    }
}

/**
 * 更新统计信息
 */
function updateStatistics() {
    const stats = window.imageLibrary.getStatistics();
    document.getElementById('totalCount').textContent = stats.total;
    document.getElementById('wechatCount').textContent = stats.withWechatUrl;

    // 计算本月新增
    const thisMonth = new Date().toISOString().slice(0, 7);
    const monthlyCount = window.imageLibrary.images.filter((img) => img.uploadDate.startsWith(thisMonth)).length;
    document.getElementById('monthlyCount').textContent = monthlyCount;
}

/**
 * 处理文件选择
 */
function handleFileSelect(e) {
    const files = e.target.files;
    handleFiles(files);
}

/**
 * 处理文件上传
 */
async function handleFiles(files) {
    if (!files || files.length === 0) return;

    for (let file of files) {
        if (!file.type.startsWith('image/')) {
            showNotification(`${file.name} 不是图片文件`, 'warning');
            continue;
        }

        try {
            // 🎯 1. 保存到本地文件系统
            const localPath = await window.imageLibrary.saveImageFile(file, 'other');

            // 🎯 2. 生成预览 (如果是本地文件，则使用转换后的 URL)
            let previewUrl = '';
            if (localPath) {
                previewUrl = await window.imageLibrary.getLocalImageUrl(localPath);
            } else {
                previewUrl = await readFileAsDataURL(file);
            }

            // 🎯 3. 上传到微信图床
            console.log('📤 正在上传到微信图床:', file.name);
            const wechatUrl = await uploadToWechat(file);

            // 🎯 4. 添加到图片库
            const newImage = await window.imageLibrary.addImage({
                filename: file.name,
                category: 'other',
                tags: [],
                localPath: localPath || '',
                wechatUrl: wechatUrl || '',
                thumbnail: previewUrl,
                description: ''
            });

            // 🎯 5. 自动进行 AI 识别 (异步)
            window.imageLibrary.analyzeImageWithAI(newImage.id).then(() => {
                console.log('🤖 AI 自动打标完成:', file.name);
                renderGallery(); // 识别后刷新一次界面以更新标签
            });

            console.log('✅ 图片已添加:', file.name);
        } catch (error) {
            console.error('上传失败:', file.name, error);
            showNotification(`上传失败: ${file.name}`, 'error');
        }
    }

    // 刷新显示
    renderGallery();
    updateStatistics();

    // 清空文件输入
    document.getElementById('fileInput').value = '';
}

/**
 * 读取文件为 Data URL
 */
function readFileAsDataURL(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

/**
 * 上传到微信图床
 */
async function uploadToWechat(file) {
    try {
        // 使用现有的 Uploader 类
        if (typeof window.parent.uploader !== 'undefined') {
            const result = await window.parent.uploader.uploadToWeChat(file);
            return result.url;
        } else {
            console.warn('Uploader 未找到，跳过微信上传');
            return '';
        }
    } catch (error) {
        console.error('微信上传失败:', error);
        return '';
    }
}

/**
 * 显示图片详情
 */
async function showImageDetail(imageId) {
    currentImageId = imageId;
    const image = window.imageLibrary.images.find((img) => img.id === imageId);
    if (!image) return;

    // 🎯 动态获取预览图
    let displayUrl = image.wechatUrl || image.thumbnail;
    if (image.localPath) {
        const localUrl = await window.imageLibrary.getLocalImageUrl(image.localPath);
        if (localUrl) displayUrl = localUrl;
    }

    document.getElementById('detailPreview').src = displayUrl;
    document.getElementById('detailFilename').value = image.filename;
    document.getElementById('detailTags').value = image.tags.join(', ');
    document.getElementById('detailDescription').value = image.description;
    document.getElementById('detailUsage').value = `${image.usageCount} 次`;

    // 填充分类选项
    const categorySelect = document.getElementById('detailCategory');
    const categories = window.imageLibrary.getCategories();
    categorySelect.innerHTML = categories
        .map((cat) => `<option value="${cat.id}" ${cat.id === image.category ? 'selected' : ''}>${cat.name}</option>`)
        .join('');

    document.getElementById('imageDetailModal').classList.add('active');
}

/**
 * 手动运行 AI 识别
 */
async function runAIRecognition() {
    if (!currentImageId) return;

    const btn = document.querySelector('.btn-ai-recognize');
    const originalText = btn.innerHTML;
    btn.innerHTML = '🤖 识别中...';
    btn.disabled = true;

    try {
        const result = await window.imageLibrary.analyzeImageWithAI(currentImageId);
        if (result) {
            // 刷新详情页显示
            const image = window.imageLibrary.images.find((img) => img.id === currentImageId);
            document.getElementById('detailTags').value = image.tags.join(', ');
            document.getElementById('detailDescription').value = image.description;
            document.getElementById('detailCategory').value = image.category;
            showNotification('AI 识别完成并更新了标签和描述！', 'success');
        } else {
            showNotification('AI 识别未能返回有效结果，请检查 API 配置。', 'warning');
        }
    } catch (error) {
        showNotification('识别出错: ' + error.message, 'error');
    } finally {
        btn.innerHTML = originalText;
        btn.disabled = false;
    }
}

/**
 * 关闭图片详情
 */
function closeImageDetail() {
    document.getElementById('imageDetailModal').classList.remove('active');
    currentImageId = null;
}

/**
 * 保存图片详情
 */
async function saveImageDetail() {
    if (!currentImageId) return;

    const tags = document
        .getElementById('detailTags')
        .value.split(',')
        .map((t) => t.trim())
        .filter((t) => t);

    const updates = {
        category: document.getElementById('detailCategory').value,
        tags: tags,
        description: document.getElementById('detailDescription').value
    };

    await window.imageLibrary.updateImage(currentImageId, updates);

    closeImageDetail();
    renderGallery();
}

/**
 * 删除图片
 */
async function deleteImage(event) {
    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }

    if (!currentImageId) return;

    const confirmed = await showDialog({
        title: '删除确认',
        content: '确定要删除这张图片吗？此操作不可撤销。',
        type: 'warning',
        okText: '确定删除',
        cancelText: '取消'
    });

    if (confirmed !== true) return;

    const btn = document.getElementById('delImgBtn');
    if (btn) btn.disabled = true;

    try {
        await window.imageLibrary.deleteImage(currentImageId);
        closeImageDetail();
        renderGallery();
        updateStatistics();
        if (typeof showNotification === 'function') {
            showNotification('图片已删除', 'success');
        }
    } catch (error) {
        console.error('删除出错:', error);
    } finally {
        if (btn) btn.disabled = false;
    }
}

/**
 * 打开上传模态框（保留用于扩展）
 */
function openUploadModal() {
    document.getElementById('fileInput').click();
}

// 点击模态框外部关闭
document.getElementById('imageDetailModal').addEventListener('click', (e) => {
    if (e.target.id === 'imageDetailModal') {
        closeImageDetail();
    }
});
