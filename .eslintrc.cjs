module.exports = {
    env: {
        browser: true,
        es2021: true,
        node: true
    },
    extends: [
        'eslint:recommended'
    ],
    parserOptions: {
        ecmaVersion: 'latest',
        sourceType: 'module'
    },
    globals: {
        // Tauri globals
        '__TAURI__': 'readonly',
        
        // Application globals
        'performanceOptimizer': 'readonly',
        'errorHandler': 'readonly',
        'loadingManager': 'readonly',
        
        // Third-party libraries
        'marked': 'readonly',
        'hljs': 'readonly',
        'MathJax': 'readonly',
        'html2canvas': 'readonly',
        'MicroModal': 'readonly',
        'CodeMirror': 'readonly',
        
        // Application functions
        'initializeTauriAPIs': 'readonly',
        'resolveResource': 'readonly',
        'getCurrentWindow': 'readonly',
        'save': 'readonly',
        'open': 'readonly',
        'message': 'readonly',
        'writeHtml': 'readonly',
        'writeText': 'readonly',
        'readAsText': 'readonly',
        'writeAsBinary': 'readonly',
        'querySql': 'readonly',
        'executeSql': 'readonly',
        'showNotification': 'readonly',
        'showDialog': 'readonly',
        'getProxiedImageUrl': 'readonly',
        'Uploader': 'readonly',
        'serif': 'readonly',
        'sansSerif': 'readonly',
        'monospace': 'readonly',
        
        // Application variables
        'selectedTheme': 'writable',
        'content': 'writable',
        'leftReady': 'writable',
        'rightReady': 'writable',
        'customThemeContent': 'writable',
        'platform': 'writable',
        'codeblockSettings': 'writable',
        'paragraphSettings': 'writable',
        'previewMode': 'writable'
    },
    rules: {
        // 错误级别规则
        'no-console': 'off', // 允许console，因为这是桌面应用
        'no-unused-vars': ['warn', { 
            'argsIgnorePattern': '^_',
            'varsIgnorePattern': '^_'
        }],
        'no-undef': 'error',
        'no-redeclare': 'error',
        'no-unreachable': 'error',
        
        // 警告级别规则
        'prefer-const': 'warn',
        'no-var': 'warn',
        'eqeqeq': 'warn',
        'curly': 'warn',
        
        // 代码风格规则
        'indent': ['warn', 4, { 'SwitchCase': 1 }],
        'quotes': ['warn', 'single', { 'allowTemplateLiterals': true }],
        'semi': ['warn', 'always'],
        'comma-dangle': ['warn', 'never'],
        'object-curly-spacing': ['warn', 'always'],
        'array-bracket-spacing': ['warn', 'never'],
        'space-before-function-paren': ['warn', {
            'anonymous': 'never',
            'named': 'never',
            'asyncArrow': 'always'
        }],
        'keyword-spacing': 'warn',
        'space-infix-ops': 'warn',
        'no-trailing-spaces': 'warn',
        'eol-last': 'warn',
        
        // 最佳实践
        'no-eval': 'error',
        'no-implied-eval': 'error',
        'no-new-func': 'error',
        'no-script-url': 'error',
        'no-alert': 'warn',
        'no-confirm': 'off', // 允许confirm，桌面应用中有用
        'no-debugger': 'warn',
        
        // 异步处理
        'require-await': 'warn',
        'no-async-promise-executor': 'error',
        'no-await-in-loop': 'warn',
        
        // 函数相关
        'no-empty-function': 'warn',
        'consistent-return': 'warn',
        'default-case': 'warn',
        
        // 变量相关
        'no-shadow': 'warn',
        'no-use-before-define': ['error', { 
            'functions': false,
            'classes': true,
            'variables': true
        }]
    },
    overrides: [
        {
            // HTML文件中的script标签
            files: ['*.html'],
            rules: {
                'no-undef': 'off'
            }
        },
        {
            // 工具类文件
            files: ['src/utils/*.js'],
            rules: {
                'no-unused-vars': 'off' // 工具类可能有未使用的导出
            }
        },
        {
            // 配置文件
            files: ['*.config.js', '*.conf.js'],
            env: {
                node: true
            },
            rules: {
                'no-undef': 'off'
            }
        }
    ]
};
