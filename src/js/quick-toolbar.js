
//=== Quick Toolbar: Document Insert Function ===//

/**
 * 插入文档内容到参考资料文本框
 * 支持.txt和.md文件
 */
function insertDocument() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.txt,.md,.markdown,.doc,.docx';

    input.onchange = (e) => {
        const file = e.target.files[0];
        if (!file) return;

        // 显示loading提示
        const textarea = document.getElementById('ai-requirements');
        if (!textarea) {
            console.error('未找到参考资料文本框');
            return;
        }

        const originalPlaceholder = textarea.placeholder;
        textarea.placeholder = `正在读取文档 ${file.name}...`;

        const reader = new FileReader();
        reader.onload = (event) => {
            const content = event.target.result;
            const formattedContent = `\n--- 📄 文档: ${file.name} ---\n${content}\n--- 文档结束 ---\n`;
            insertAtCursor(textarea, formattedContent);
            textarea.placeholder = originalPlaceholder;
        };

        reader.onerror = () => {
            textarea.placeholder = originalPlaceholder;
            alert('文档读取失败,请确保文件格式正确(.txt, .md)');
        };

        reader.readAsText(file, 'UTF-8');
    };

    input.click();
}

/**
 * 辅助函数: 在光标位置插入文本
 * @param {HTMLTextAreaElement} textarea - 目标文本框
 * @param {string} text - 要插入的文本
 */
function insertAtCursor(textarea, text) {
    if (!textarea) return;

    const startPos = textarea.selectionStart;
    const endPos = textarea.selectionEnd;
    const value = textarea.value;

    // 在光标位置插入文本
    textarea.value = value.substring(0, startPos) + text + value.substring(endPos);

    // 设置光标到插入文本的末尾
    const newCursorPos = startPos + text.length;
    textarea.selectionStart = textarea.selectionEnd = newCursorPos;

    // 聚焦文本框
    textarea.focus();

    // 触发input事件,以便其他监听器能响应
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
}

/**
 * 绑定Quick Toolbar按钮事件
 * 简化版:只保留文档插入功能
 */
function initQuickToolbar() {
    const toolBtns = document.querySelectorAll('.quick-toolbar .tool-btn');

    if (toolBtns.length >= 1) {
        // 只有一个按钮: 插入文档
        toolBtns[0].addEventListener('click', (e) => {
            e.preventDefault();
            insertDocument();
        });

        console.log('✅ Quick Toolbar已初始化(仅文档插入)');
    } else {
        console.warn('⚠️ 未找到Quick Toolbar按钮');
    }
}

// 在DOM加载完成后初始化Quick Toolbar
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initQuickToolbar);
} else {
    // DOM已加载,直接初始化
    initQuickToolbar();
}

// 导出到全局作用域(用于调试)
window.insertDocument = insertDocument;
