
import fs from 'fs';
import path from 'path';

// 读取版本号
const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const version = packageJson.version;

// 配置 OSS 路径
const OSS_BASE_URL = 'https://oss.ylglxt.cn/releases'; // 替换为真实的 OSS 访问域名

// 接收命令行参数: [node, script, win-sig-path, mac-sig-path]
// 或者我们约定在当前目录下寻找签名文件
// 为了适应 GitHub Actions，我们假设签名文件已经被下载到了特定目录，或者通过参数传入内容

// 简单的做法：读取环境变量或特定文件
// 在 CI 中，我们通常会把签名内容存到文件中

const updateData = {
    version: `v${version}`,
    notes: `Upgraded to v${version}`,
    pub_date: new Date().toISOString(),
    platforms: {
        "windows-x86_64": {
            "signature": "",
            "url": ""
        },
        "darwin-x86_64": {
            "signature": "",
            "url": ""
        },
        "darwin-aarch64": {
            "signature": "",
            "url": ""
        }
    }
};

// 辅助函数：读取签名文件
function readSignature(filePath) {
    if (fs.existsSync(filePath)) {
        return fs.readFileSync(filePath, 'utf8').trim();
    }
    return null;
}

// 假设我们在 CI 步骤中会将签名文件重命名为标准格式并放在 ./sigs/ 目录下
// win.sig -> Windows 签名
// mac.sig -> macOS (Universal) 签名，或者分开

// 在 GitHub Actions 中，我们可以这样传递路径
const winSigPath = process.env.WIN_SIG_PATH || './sigs/win.sig';
const macSigPath = process.env.MAC_SIG_PATH || './sigs/mac.sig';

// Windows
const winSig = readSignature(winSigPath);
if (winSig) {
    updateData.platforms['windows-x86_64'].signature = winSig;
    updateData.platforms['windows-x86_64'].url = `${OSS_BASE_URL}/大招编辑器_${version}_x64-setup.exe`;
} else {
    delete updateData.platforms['windows-x86_64'];
}

// macOS
// 假设 macOS 是 Universal 构建，或者我们只发布 Universal
// 如果是 Universal，通常签名是一样的吗？不，Tauri v2 的 Universal 包是一个 .dmg
// 但是 updater 需要 .tar.gz 吗？Tauri v2 支持 .dmg
// 如果是大招编辑器_3.2.7_universal.dmg
const macSig = readSignature(macSigPath);

if (macSig) {
    // Universal cover both archs
    const macUrl = `${OSS_BASE_URL}/大招编辑器_${version}_universal.app.tar.gz`;

    updateData.platforms['darwin-x86_64'].signature = macSig;
    updateData.platforms['darwin-x86_64'].url = macUrl;

    updateData.platforms['darwin-aarch64'].signature = macSig;
    updateData.platforms['darwin-aarch64'].url = macUrl;
} else {
    delete updateData.platforms['darwin-x86_64'];
    delete updateData.platforms['darwin-aarch64'];
}

console.log(JSON.stringify(updateData, null, 2));

// 保存为 update.json
fs.writeFileSync('update.json', JSON.stringify(updateData, null, 2));
console.log('Generated update.json');
