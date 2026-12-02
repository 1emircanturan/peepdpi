use crate::models::{
    GithubRelease, ReleaseAsset, UpdateCheckResult, UpdateDownloadProgress,
};
use serde::Deserialize;
use sha2::{Digest, Sha256};
use std::path::PathBuf;
use std::time::{Duration, Instant};
use tauri::{AppHandle, Emitter};
use tokio::io::AsyncWriteExt;

pub const GITHUB_OWNER: &str = "1emircanturan";
pub const GITHUB_REPO: &str = "peepdpi";
pub const REPO_URL: &str = "https://github.com/1emircanturan/peepdpi";
pub const CURRENT_VERSION: &str = env!("CARGO_PKG_VERSION");

#[derive(Debug, Deserialize)]
struct RawGhAsset {
    name: String,
    browser_download_url: String,
    size: u64,
    #[serde(default)]
    download_count: u64,
}

#[derive(Debug, Deserialize)]
struct RawGhRelease {
    tag_name: String,
    name: Option<String>,
    body: Option<String>,
    published_at: Option<String>,
    html_url: String,
    #[serde(default)]
    prerelease: bool,
    #[serde(default)]
    draft: bool,
    #[serde(default)]
    assets: Vec<RawGhAsset>,
}

fn build_client(timeout_secs: u64) -> Result<reqwest::Client, String> {
    reqwest::Client::builder()
        .timeout(Duration::from_secs(timeout_secs))
        .connect_timeout(Duration::from_secs(12))
        .user_agent(format!("peepDPI/{CURRENT_VERSION} (+{REPO_URL})"))
        .build()
        .map_err(|e| format!("HTTP istemcisi başlatılamadı: {e}"))
}

fn parse_semver(ver: &str) -> (u64, u64, u64) {
    let cleaned = ver
        .trim()
        .trim_start_matches('v')
        .trim_start_matches('V');
    let base = cleaned.split('-').next().unwrap_or(cleaned);
    let mut parts = base.split('.').map(|s| s.parse::<u64>().unwrap_or(0));
    (
        parts.next().unwrap_or(0),
        parts.next().unwrap_or(0),
        parts.next().unwrap_or(0),
    )
}

pub fn is_newer_version(latest: &str, current: &str) -> bool {
    parse_semver(latest) > parse_semver(current)
}

pub async fn fetch_releases() -> Result<Vec<GithubRelease>, String> {
    let url = format!(
        "https://api.github.com/repos/{GITHUB_OWNER}/{GITHUB_REPO}/releases?per_page=20"
    );
    let client = build_client(15)?;
    let resp = client
        .get(&url)
        .header("Accept", "application/vnd.github+json")
        .header("X-GitHub-Api-Version", "2022-11-28")
        .send()
        .await
        .map_err(|e| format!("GitHub Releases bağlantısı başarısız: {e}"))?;

    if !resp.status().is_success() {
        let code = resp.status().as_u16();
        return Err(if code == 403 {
            "GitHub API istek limiti aşıldı, biraz sonra tekrar deneyin.".into()
        } else if code == 404 {
            "Henüz yayımlanmış bir GitHub Release bulunamadı.".into()
        } else {
            format!("GitHub API hata döndürdü (HTTP {code}).")
        });
    }

    let text = resp
        .text()
        .await
        .map_err(|e| format!("Release yanıtı okunamadı: {e}"))?;

    let raw: Vec<RawGhRelease> = serde_json::from_str(&text)
        .map_err(|e| format!("Release verisi ayrıştırılamadı: {e}"))?;

    let releases = raw
        .into_iter()
        .filter(|r| !r.draft)
        .map(|r| {
            let title = r
                .name
                .filter(|n| !n.trim().is_empty())
                .unwrap_or_else(|| r.tag_name.clone());
            GithubRelease {
                tag_name: r.tag_name,
                name: title,
                body: r.body.unwrap_or_default(),
                published_at: r.published_at.unwrap_or_default(),
                html_url: r.html_url,
                prerelease: r.prerelease,
                assets: r
                    .assets
                    .into_iter()
                    .map(|a| ReleaseAsset {
                        name: a.name,
                        download_url: a.browser_download_url,
                        size: a.size,
                        download_count: a.download_count,
                    })
                    .collect(),
            }
        })
        .collect();

    Ok(releases)
}

fn pick_installer_asset(assets: &[ReleaseAsset]) -> Option<&ReleaseAsset> {
    assets
        .iter()
        .find(|a| {
            let lower = a.name.to_lowercase();
            lower.ends_with("-setup.exe") || lower.ends_with("_setup.exe")
        })
        .or_else(|| {
            assets
                .iter()
                .find(|a| a.name.to_lowercase().ends_with(".exe"))
        })
}

fn pick_checksum_asset(assets: &[ReleaseAsset]) -> Option<&ReleaseAsset> {
    assets
        .iter()
        .find(|a| a.name.eq_ignore_ascii_case("SHA256SUMS.txt"))
}

pub async fn check_for_updates() -> Result<UpdateCheckResult, String> {
    let releases = fetch_releases().await?;
    let latest = releases
        .iter()
        .find(|r| !r.prerelease)
        .or_else(|| releases.first())
        .ok_or_else(|| "Henüz yayımlanmış sürüm bulunamadı.".to_string())?;

    let update_available = is_newer_version(&latest.tag_name, CURRENT_VERSION);
    let asset = pick_installer_asset(&latest.assets);
    let checksum = pick_checksum_asset(&latest.assets);

    Ok(UpdateCheckResult {
        current_version: format!("v{CURRENT_VERSION}"),
        latest_version: latest.tag_name.clone(),
        update_available,
        release_name: latest.name.clone(),
        release_notes: latest.body.clone(),
        published_at: latest.published_at.clone(),
        download_url: asset.map(|a| a.download_url.clone()),
        asset_name: asset.map(|a| a.name.clone()),
        asset_size: asset.map(|a| a.size),
        checksum_url: checksum.map(|c| c.download_url.clone()),
        html_url: latest.html_url.clone(),
    })
}

fn parse_expected_sha256(sums_text: &str, asset_name: &str) -> Option<String> {
    for line in sums_text.lines() {
        let trimmed = line.trim();
        if trimmed.is_empty() || trimmed.starts_with('#') {
            continue;
        }
        let mut parts = trimmed.split_whitespace();
        let hash = parts.next()?;
        let file = parts.next()?.trim_start_matches('*');
        if file.eq_ignore_ascii_case(asset_name) && hash.len() == 64 {
            return Some(hash.to_lowercase());
        }
    }
    None
}

pub async fn download_installer(
    app: &AppHandle,
    download_url: &str,
    asset_name: &str,
    checksum_url: Option<&str>,
) -> Result<(PathBuf, Option<String>, bool), String> {
    let allowed_prefix = format!(
        "https://github.com/{GITHUB_OWNER}/{GITHUB_REPO}/releases/download/"
    );
    if !download_url.starts_with(&allowed_prefix) {
        return Err("Yalnızca resmi peepDPI GitHub Releases bağlantıları indirilebilir.".into());
    }
    if let Some(cs_url) = checksum_url {
        if !cs_url.starts_with(&allowed_prefix) {
            return Err("Geçersiz SHA256SUMS.txt bağlantı kaynağı.".into());
        }
    }

    let safe_name: String = asset_name
        .chars()
        .filter(|c| c.is_ascii_alphanumeric() || matches!(c, '.' | '-' | '_' | ' '))
        .collect();
    if !safe_name.to_lowercase().ends_with(".exe") {
        return Err("Güncelleme dosyası geçerli bir .exe kurulum paketi değil.".into());
    }

    let update_dir = std::env::temp_dir().join("peepDPI-update");
    tokio::fs::create_dir_all(&update_dir)
        .await
        .map_err(|e| format!("Geçici güncelleme klasörü oluşturulamadı: {e}"))?;
    let dest_path = update_dir.join(&safe_name);

    let _ = app.emit(
        "update-download-progress",
        UpdateDownloadProgress {
            downloaded: 0,
            total: None,
            percent: 0.0,
            status: "Güncelleme indiriliyor...".into(),
        },
    );

    let client = build_client(300)?;
    let mut resp = client
        .get(download_url)
        .send()
        .await
        .map_err(|e| format!("İndirme başlatılamadı: {e}"))?;

    if !resp.status().is_success() {
        return Err(format!(
            "İndirme başarısız oldu (HTTP {}).",
            resp.status().as_u16()
        ));
    }

    let total = resp.content_length();
    let mut file = tokio::fs::File::create(&dest_path)
        .await
        .map_err(|e| format!("Kurulum dosyası oluşturulamadı: {e}"))?;

    let mut hasher = Sha256::new();
    let mut downloaded: u64 = 0;
    let mut last_emit = Instant::now();

    while let Some(chunk) = resp
        .chunk()
        .await
        .map_err(|e| format!("İndirme sırasında bağlantı kesildi: {e}"))?
    {
        hasher.update(&chunk);
        file.write_all(&chunk)
            .await
            .map_err(|e| format!("Dosyaya yazılamadı: {e}"))?;
        downloaded += chunk.len() as u64;

        if last_emit.elapsed() >= Duration::from_millis(80) {
            let percent = total
                .map(|t| {
                    if t > 0 {
                        (downloaded as f64 / t as f64) * 100.0
                    } else {
                        0.0
                    }
                })
                .unwrap_or(0.0);
            let _ = app.emit(
                "update-download-progress",
                UpdateDownloadProgress {
                    downloaded,
                    total,
                    percent,
                    status: "İndiriliyor...".into(),
                },
            );
            last_emit = Instant::now();
        }
    }

    file.flush()
        .await
        .map_err(|e| format!("Dosya tamamlanamadı: {e}"))?;
    drop(file);

    let digest = hasher.finalize();
    let actual_hash: String = digest.iter().map(|b| format!("{b:02x}")).collect();
    let mut verified = false;

    if let Some(cs_url) = checksum_url {
        let _ = app.emit(
            "update-download-progress",
            UpdateDownloadProgress {
                downloaded,
                total: total.or(Some(downloaded)),
                percent: 100.0,
                status: "SHA-256 bütünlüğü doğrulanıyor...".into(),
            },
        );

        let cs_resp = client
            .get(cs_url)
            .send()
            .await
            .map_err(|e| format!("SHA256SUMS.txt indirilemedi: {e}"))?;

        if cs_resp.status().is_success() {
            let sums_text = cs_resp
                .text()
                .await
                .map_err(|e| format!("SHA256SUMS.txt okunamadı: {e}"))?;
            if let Some(expected_hash) = parse_expected_sha256(&sums_text, asset_name) {
                if expected_hash != actual_hash {
                    let _ = tokio::fs::remove_file(&dest_path).await;
                    return Err(format!(
                        "SHA-256 doğrulaması başarısız! Dosya bozulmuş veya değiştirilmiş olabilir. Beklenen: {}, Hesaplanan: {}. Kurulum güvenlik nedeniyle iptal edildi.",
                        &expected_hash[..12],
                        &actual_hash[..12]
                    ));
                }
                verified = true;
            }
        }
    }

    let _ = app.emit(
        "update-download-progress",
        UpdateDownloadProgress {
            downloaded,
            total: total.or(Some(downloaded)),
            percent: 100.0,
            status: if verified {
                "SHA-256 doğrulandı — kurulum başlatılıyor...".into()
            } else {
                "Kurulum başlatılıyor...".into()
            },
        },
    );

    Ok((dest_path, Some(actual_hash), verified))
}

#[cfg(windows)]
pub fn open_repo_url(url: &str) -> Result<(), String> {
    use std::ffi::OsStr;
    use std::os::windows::ffi::OsStrExt;
    use windows_sys::Win32::UI::Shell::ShellExecuteW;
    use windows_sys::Win32::UI::WindowsAndMessaging::SW_SHOWNORMAL;

    if !url.starts_with(REPO_URL) {
        return Err("Yalnızca resmi peepDPI GitHub bağlantıları açılabilir.".into());
    }

    let verb: Vec<u16> = OsStr::new("open").encode_wide().chain(Some(0)).collect();
    let target: Vec<u16> = OsStr::new(url).encode_wide().chain(Some(0)).collect();

    let res = unsafe {
        ShellExecuteW(
            std::ptr::null_mut(),
            verb.as_ptr(),
            target.as_ptr(),
            std::ptr::null(),
            std::ptr::null(),
            SW_SHOWNORMAL,
        )
    };
    if (res as isize) <= 32 {
        return Err("Tarayıcı açılamadı.".into());
    }
    Ok(())
}

#[cfg(not(windows))]
pub fn open_repo_url(_url: &str) -> Result<(), String> {
    Err("Yalnızca Windows desteklenir.".into())
}
