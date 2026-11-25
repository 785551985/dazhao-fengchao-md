// Prevents additional console window on Windows in release, DO NOT REMOVE!!
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use tauri::{Listener, Manager, WebviewUrl};
use log::{info, error};

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_sql::Builder::default().build())
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_http::init())
        .plugin(tauri_plugin_clipboard_manager::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_os::init())
        .setup(|app| {
            if let Some(main_window) = app.get_webview_window("main") {
                // 获取线程安全的 AppHandle
                let app_handle = app.handle().clone();
                main_window.listen("open-about", move |_| {
                    handle_open_about(&app_handle);
                });
            } else {
                error!("Failed to get main window");
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            upload_wechat_image, 
            fetch_wechat_token, 
            proxy_remote_image,
            proxy_dashscope_request,
            send_wechat_request,
            fetch_url_content,
            download_image_to_bytes,
            open_folder
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

#[tauri::command]
async fn open_folder(path: String) -> Result<(), String> {
    info!("Opening folder: {}", path);
    #[cfg(target_os = "windows")]
    {
        std::process::Command::new("explorer")
            .arg(&path)
            .spawn()
            .map_err(|e| format!("Failed to open folder: {}", e))?;
    }
    #[cfg(target_os = "macos")]
    {
        std::process::Command::new("open")
            .arg(&path)
            .spawn()
            .map_err(|e| format!("Failed to open folder: {}", e))?;
    }
    #[cfg(target_os = "linux")]
    {
        std::process::Command::new("xdg-open")
            .arg(&path)
            .spawn()
            .map_err(|e| format!("Failed to open folder: {}", e))?;
    }
    Ok(())
}

fn handle_open_about(app_handle: &tauri::AppHandle) {
    if let Some(about_window) = app_handle.get_webview_window("about") {
        if let Err(e) = about_window.set_focus() {
            error!("Failed to set focus to about window: {}", e);
        }
    } else {
        match create_about_window(app_handle) {
            Ok(_) => info!("About window created successfully"),
            Err(e) => error!("Failed to create about window: {}", e),
        }
    }
}

fn create_about_window(app_handle: &tauri::AppHandle) -> Result<(), Box<dyn std::error::Error>> {
    tauri::WebviewWindowBuilder::new(
        app_handle,
        "about",
        WebviewUrl::App("pages/about.html".into()),
    )
    .title("关于")
    .inner_size(400.0, 300.0)
    .resizable(false) // 禁用窗口大小调整
    .minimizable(false) // 禁用最小化按钮
    .maximizable(false) // 禁用最大化按钮
    .center() // 将窗口居中显示
    .build()?;
    Ok(())
}

#[tauri::command]
async fn upload_wechat_image(url: String, file_bytes: Vec<u8>, filename: String) -> Result<String, String> {
    info!("Starting WeChat upload to: {}", url);
    
    // Create multipart form data
    let part = reqwest::multipart::Part::bytes(file_bytes)
        .file_name(filename)
        .mime_str("application/octet-stream")
        .map_err(|e| e.to_string())?;

    let form = reqwest::multipart::Form::new()
        .part("media", part);

    // Create client
    let client = reqwest::Client::new();
    
    // Send request
    let response = client.post(&url)
        .multipart(form)
        .send()
        .await
        .map_err(|e| format!("Request failed: {}", e))?;

    info!("WeChat Response Status: {}", response.status());

    if !response.status().is_success() {
        return Err(format!("Upload failed with status: {}", response.status()));
    }

    // Parse JSON
    let text = response.text().await.map_err(|e| format!("Failed to read text: {}", e))?;
    info!("WeChat Response Body: {}", text);
    
    // We return the raw body for the frontend to parse processing logic (error codes etc)
    Ok(text)
}

#[tauri::command]
async fn fetch_wechat_token(app_id: String, app_secret: String) -> Result<String, String> {
    info!("Fetching WeChat access token for appId: {}", app_id);
    
    let url = format!(
        "https://api.weixin.qq.com/cgi-bin/token?grant_type=client_credential&appid={}&secret={}",
        app_id, app_secret
    );
    
    let client = reqwest::Client::new();
    let response = client.get(&url)
        .send()
        .await
        .map_err(|e| format!("Token request failed: {}", e))?;
    
    if !response.status().is_success() {
        return Err(format!("Token request failed with status: {}", response.status()));
    }
    
    let text = response.text().await.map_err(|e| format!("Failed to read token response: {}", e))?;
    info!("Token response: {}", text);
    
    Ok(text)
}

#[tauri::command]
async fn fetch_url_content(url: String) -> Result<String, String> {
    info!("Fetching URL content: {}", url);
    let client = reqwest::Client::builder()
        .user_agent("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36")
        .build()
        .map_err(|e| format!("Failed to build client: {}", e))?;

    let response = client.get(&url)
        .send()
        .await
        .map_err(|e| format!("Request failed: {}", e))?;

    let text = response.text().await.map_err(|e| format!("Failed to read response: {}", e))?;
    Ok(text)
}

#[tauri::command]
async fn proxy_remote_image(url: String) -> Result<String, String> {
    info!("Proxying remote image: {}", url);
    
    // Allow WeChat and Alibaba OSS domains
    let is_allowed = url.contains(".qpic.cn") || url.contains(".aliyuncs.com") || url.contains("mmbiz.qpic.cn");
    
    if !is_allowed {
        return Err("URL domain not allowed for proxying".to_string());
    }
    
    let client = reqwest::Client::new();
    let mut request = client.get(&url)
        .header("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36");

    // WeChat specific header
    if url.contains(".qpic.cn") {
        request = request.header("Referer", "https://mp.weixin.qq.com/");
    }
    
    let response = request.send()
        .await
        .map_err(|e| format!("Failed to fetch image: {}", e))?;
    
    if !response.status().is_success() {
        return Err(format!("Image request failed with status: {}", response.status()));
    }
    
    let content_type = response
        .headers()
        .get("content-type")
        .and_then(|v| v.to_str().ok())
        .unwrap_or("image/jpeg")
        .to_string();
    
    let bytes = response.bytes().await.map_err(|e| format!("Failed to read image: {}", e))?;
    let base64_str = base64_encode(&bytes);
    
    Ok(format!("data:{};base64,{}", content_type, base64_str))
}

// Helper function for base64 encoding
fn base64_encode(data: &[u8]) -> String {
    use base64::{Engine as _, engine::general_purpose};
    general_purpose::STANDARD.encode(data)
}

#[tauri::command]
async fn proxy_dashscope_request(
    url: String,
    method: String,
    headers: std::collections::HashMap<String, String>,
    body: Option<String>,
) -> Result<String, String> {
    info!("Proxying API request: {} {}", method, url);

    // 域名白名单校验，防止开放代理滥用
    let parsed = reqwest::Url::parse(&url).map_err(|e| format!("Invalid URL: {}", e))?;
    let host = parsed.host_str().unwrap_or("").to_lowercase();
    let allowed_hosts = [
        "mlc.ylglxt.cn",
        "dzfc.ylglxt.cn",
        "oss.ylglxt.cn",
        "dashscope.aliyuncs.com",
        "api.deepseek.com",
        "open.bigmodel.cn",
        "api.openai.com",
        "api.anthropic.com",
        "api.unsplash.com",
        "127.0.0.1",
        "localhost",
    ];
    let is_allowed = allowed_hosts
        .iter()
        .any(|allowed| host == *allowed || host.ends_with(&format!(".{}", allowed)));
    if !is_allowed {
        return Err(format!("Blocked proxy target host: {}", host));
    }

    let client = reqwest::Client::new();
    
    // 构建请求
    let mut request = match method.to_uppercase().as_str() {
        "GET" => client.get(&url),
        "POST" => client.post(&url),
        "PUT" => client.put(&url),
        "DELETE" => client.delete(&url),
        _ => return Err(format!("Unsupported HTTP method: {}", method)),
    };
    
    // 添加自定义 headers
    for (key, value) in headers {
        request = request.header(&key, &value);
    }
    
    // 添加请求体（如果有）
    if let Some(body_content) = body {
        request = request.body(body_content);
    }
    
    // 发送请求
    let response = request
        .send()
        .await
        .map_err(|e| format!("Request failed: {}", e))?;
    
    info!("DashScope Response Status: {}", response.status());
    
    // 获取响应文本
    let text = response.text().await.map_err(|e| format!("Failed to read response: {}", e))?;
    
    Ok(text)
}

#[tauri::command]
async fn send_wechat_request(url: String, method: String, body: Option<String>) -> Result<String, String> {
    info!("Sending WeChat request: {} {}", method, url);
    
    let client = reqwest::Client::new();
    
    let mut request = match method.to_uppercase().as_str() {
        "GET" => client.get(&url),
        "POST" => client.post(&url),
        _ => return Err(format!("Unsupported method: {}", method)),
    };
    
    if let Some(b) = body {
        request = request.body(b).header("Content-Type", "application/json");
    }
    
    let response = request.send().await.map_err(|e| format!("Request failed: {}", e))?;
    let text = response.text().await.map_err(|e| format!("Read text failed: {}", e))?;
    
    Ok(text)
}

#[tauri::command]
async fn download_image_to_bytes(url: String) -> Result<Vec<u8>, String> {
    info!("Rust proxy: Downloading image to bytes from: {}", url);
    
    let client = reqwest::Client::builder()
        .user_agent("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36")
        .build()
        .map_err(|e| format!("Failed to build client: {}", e))?;

    let response = client.get(&url)
        .send()
        .await
        .map_err(|e| format!("Request failed: {}", e))?;

    if !response.status().is_success() {
        return Err(format!("Download failed with status: {}", response.status()));
    }

    let bytes = response.bytes().await.map_err(|e| format!("Failed to read bytes: {}", e))?;
    Ok(bytes.to_vec())
}