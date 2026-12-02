use crate::system::hidden_command;
use std::fs;
use std::path::PathBuf;
use std::sync::OnceLock;

const APP_USER_MODEL_ID: &str = "com.peepdpi.desktop";
static ICON_CACHE_PATH: OnceLock<Option<PathBuf>> = OnceLock::new();
static AUMID_REGISTERED: OnceLock<()> = OnceLock::new();

pub fn escape_xml(input: &str) -> String {
    let mut out = String::with_capacity(input.len() + 16);
    for ch in input.chars() {
        match ch {
            '&' => out.push_str("&amp;"),
            '<' => out.push_str("&lt;"),
            '>' => out.push_str("&gt;"),
            '"' => out.push_str("&quot;"),
            '\'' => out.push_str("&apos;"),
            c if c.is_control() && c != '\n' && c != '\t' => {}
            c => out.push(c),
        }
    }
    out
}

fn ensure_icon_file() -> Option<PathBuf> {
    ICON_CACHE_PATH
        .get_or_init(|| {
            let base = std::env::var("LOCALAPPDATA")
                .map(PathBuf::from)
                .unwrap_or_else(|_| std::env::temp_dir());
            let dir = base.join("peepDPI");
            let _ = fs::create_dir_all(&dir);
            let icon_path = dir.join("notify-icon.png");
            if !icon_path.exists() {
                let bytes = include_bytes!("../icons/128x128.png");
                if fs::write(&icon_path, bytes).is_err() {
                    return None;
                }
            }
            Some(icon_path)
        })
        .clone()
}

fn ensure_aumid_registered(icon_path: Option<&PathBuf>) {
    AUMID_REGISTERED.get_or_init(|| {
        let icon_str = icon_path
            .map(|p| p.display().to_string())
            .unwrap_or_default();
        let script = r#"
$path = 'HKCU:\Software\Classes\AppUserModelId\com.peepdpi.desktop'
if (-not (Test-Path $path)) { New-Item -Path $path -Force | Out-Null }
Set-ItemProperty -Path $path -Name 'DisplayName' -Value 'peepDPI' -Force
Set-ItemProperty -Path $path -Name 'IconBackgroundColor' -Value 'FF09090B' -Force
if (-not [string]::IsNullOrWhiteSpace($env:PEEP_ICON)) {
    Set-ItemProperty -Path $path -Name 'IconUri' -Value $env:PEEP_ICON -Force
}
"#;
        let _ = hidden_command("powershell.exe")
            .env("PEEP_ICON", icon_str)
            .args(["-NoProfile", "-NonInteractive", "-Command", script])
            .output();
    });
}

pub fn send_windows_toast(title: &str, body: &str) -> Result<(), String> {
    let icon_path = ensure_icon_file();
    ensure_aumid_registered(icon_path.as_ref());

    let safe_title = escape_xml(title);
    let safe_body = escape_xml(body);
    let icon_xml = icon_path
        .as_ref()
        .map(|p| {
            format!(
                "<image placement=\"appLogoOverride\" hint-crop=\"none\" src=\"file:///{}\"/>",
                escape_xml(&p.display().to_string().replace('\\', "/"))
            )
        })
        .unwrap_or_default();

    let toast_xml = format!(
        "<toast><visual><binding template=\"ToastGeneric\">{icon_xml}<text>{safe_title}</text><text>{safe_body}</text></binding></visual></toast>"
    );

    let script = r#"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$ErrorActionPreference = 'Stop'
[Windows.UI.Notifications.ToastNotificationManager, Windows.UI.Notifications, ContentType = WindowsRuntime] | Out-Null
[Windows.Data.Xml.Dom.XmlDocument, Windows.Data.Xml.Dom.XmlDocument, ContentType = WindowsRuntime] | Out-Null
$xml = New-Object Windows.Data.Xml.Dom.XmlDocument
$xml.LoadXml($env:PEEP_TOAST_XML)
$toast = New-Object Windows.UI.Notifications.ToastNotification $xml
$notifier = [Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier($env:PEEP_AUMID)
$notifier.Show($toast)
"#;

    let out = hidden_command("powershell.exe")
        .env("PEEP_TOAST_XML", toast_xml)
        .env("PEEP_AUMID", APP_USER_MODEL_ID)
        .args(["-NoProfile", "-NonInteractive", "-Command", script])
        .output()
        .map_err(|e| format!("Bildirim gönderilemedi: {e}"))?;

    if out.status.success() {
        Ok(())
    } else {
        let err = String::from_utf8_lossy(&out.stderr).trim().to_string();
        Err(format!("Windows bildirimi gösterilemedi: {err}"))
    }
}

pub fn notify_async(title: impl Into<String>, body: impl Into<String>) {
    let t = title.into();
    let b = body.into();
    tauri::async_runtime::spawn_blocking(move || {
        let _ = send_windows_toast(&t, &b);
    });
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_xml_escape_handles_special_chars() {
        let res = escape_xml("peepDPI <v1.0.5> & \"Şifreli\" 'Test'");
        assert_eq!(
            res,
            "peepDPI &lt;v1.0.5&gt; &amp; &quot;Şifreli&quot; &apos;Test&apos;"
        );
    }
}
