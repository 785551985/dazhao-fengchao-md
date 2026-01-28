/**
 * 图片本地化存储管理器
 * 负责从远程 URL 下载图片并保存到本地文件系统
 */

// 注意: 在浏览器环境下需要 Tauri API 或后端支持。此处兼顾后端/测试环境。
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

class ImageStorageManager {
    constructor(baseDir = 'src/assets/images/generated') {
        // 处理 ES Module 下的路径问题
        const __filename = fileURLToPath(import.meta.url);
        const __dirname = path.dirname(__filename);

        // 确保 baseDir 是相对于项目根目录的绝对路径
        this.baseDir = path.resolve(__dirname, '../../../', baseDir);
        this.ensureDirectoryExists();
    }

    ensureDirectoryExists() {
        if (!fs.existsSync(this.baseDir)) {
            fs.mkdirSync(this.baseDir, { recursive: true });
        }
    }

    /**
     * 下载并保存图片
     * @param {string} url 远程图片URL
     * @param {string} filename 想要保存的文件名 (不含扩展名)
     * @returns {Promise<string>} 返回本地相对路径
     */
    async saveRemoteImage(url, filename) {
        try {
            const response = await fetch(url);
            if (!response.ok) throw new Error(`下载失败: ${response.statusText}`);

            const arrayBuffer = await response.arrayBuffer();
            const buffer = Buffer.from(arrayBuffer);

            const filePath = path.join(this.baseDir, `${filename}.webp`);
            fs.writeFileSync(filePath, buffer);

            // 返回相对于项目根目录的路径,方便前端使用
            const relativePath = path.relative(path.resolve(this.baseDir, '../../../../'), filePath).replace(/\\/g, '/');
            console.log(`✅ 图片已保存至: ${filePath}`);

            return relativePath;
        } catch (error) {
            console.error('❌ 保存图片失败:', error);
            throw error;
        }
    }

    /**
     * 生成标准化的文件名
     * @param {string} prompt 提示词
     * @returns {string}
     */
    generateFileName(prompt) {
        const timestamp = Date.now();
        // 简单的哈希处理,提取关键词或长度限制
        const safePrompt = prompt.substring(0, 20).replace(/[^\w\u4e00-\u9fa5]/g, '_');
        return `zimg_${timestamp}_${safePrompt}`;
    }
}

export default ImageStorageManager;
