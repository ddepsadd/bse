use base64::engine::general_purpose::STANDARD as B64;
use base64::Engine;
use std::fs;
use std::path::Path;

#[tauri::command]
fn read_save(path: String) -> Result<String, String> {
    let meta = fs::metadata(&path).map_err(|e| e.to_string())?;
    if !meta.is_file() {
        return Err("not a file".into());
    }
    if meta.len() > 256 * 1024 * 1024 {
        return Err("file too large".into());
    }
    fs::read(&path)
        .map(|b| B64.encode(b))
        .map_err(|e| e.to_string())
}

#[tauri::command]
fn write_save_with_backup(path: String, data_b64: String) -> Result<String, String> {
    let data = B64.decode(data_b64.as_bytes()).map_err(|e| e.to_string())?;
    if data.is_empty() {
        return Err("refusing to write empty file".into());
    }
    let target = Path::new(&path);
    let mut bak = String::new();
    if target.exists() {
        bak = format!("{path}.bak");
        fs::copy(&path, &bak).map_err(|e| format!("backup failed: {e}"))?;
    }
    let tmp = format!("{path}.tmp");
    fs::write(&tmp, &data).map_err(|e| e.to_string())?;
    if fs::rename(&tmp, &path).is_err() {
        fs::remove_file(&path).map_err(|e| e.to_string())?;
        fs::rename(&tmp, &path).map_err(|e| e.to_string())?;
    }
    Ok(bak)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![read_save, write_save_with_backup])
        .run(tauri::generate_context!())
        .expect("error while running bse");
}
