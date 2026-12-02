mod models;
mod profiles;
mod state;
mod system;
mod updater;

use chrono::Utc;
use models::{
    AppSettings, AppStatus, ConnectionProbeResult, DiagnosticsReport, DnsPreset, GithubRelease,
    LogEntry, NetworkAdapterInfo, Profile, ProfileTestResult, UpdateCheckResult,
};
use profiles::{
    build_profile_args, find_profile, get_builtin_profiles, get_dns_presets, save_settings,
};
use state::AppState;
use std::process::Stdio;
use std::sync::atomic::Ordering;
use std::time::Duration;
use tauri::menu::{Menu, MenuItem, PredefinedMenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Emitter, Manager, RunEvent, State, WindowEvent};
use tokio::io::{AsyncBufReadExt, BufReader};

const TRAY_ID: &str = "peepdpi-tray";

async fn refresh_process_liveness(state: &AppState, app: &AppHandle) {
    let mut proc_guard = state.process.lock().await;
    if let Some(ref mut child) = proc_guard.child {
        if let Ok(Some(exit_status)) = child.try_wait() {
            let code_str = exit_status
                .code()
                .map(|c| c.to_string())
                .unwrap_or_else(|| "bilinmiyor".into());
            proc_guard.child = None;
            proc_guard.pid = None;
            proc_guard.active_profile_id = None;
            proc_guard.active_command = None;
            proc_guard.started_at = None;
            drop(proc_guard);
            state.push_log(
                app,
                "warn",
                "Motor",
                format!("goodbyedpi.exe süreci sonlandı (çıkış kodu: {code_str})."),
            );
            update_tray_tooltip(app, false, None);
        }
    }
}

async fn build_status(app: &AppHandle, state: &AppState) -> AppStatus {
    refresh_process_liveness(state, app).await;
    let proc_guard = state.process.lock().await;
    let instant_running = proc_guard.child.is_some();
    let instant_pid = proc_guard.pid;
    let active_profile_id = proc_guard.active_profile_id.clone();
    let active_command = proc_guard.active_command.clone();
    let started_at = proc_guard.started_at;
    drop(proc_guard);

    let service = tokio::task::spawn_blocking(system::query_service_status)
        .await
        .unwrap_or_default();
    let bin_dir = system::resolve_binary_dir(app, state.arch);
    let binaries_ok = bin_dir.is_some();

    AppStatus {
        is_admin: state.is_admin,
        arch: state.arch.to_string(),
        instant_running,
        instant_pid,
        active_profile_id,
        active_command,
        started_at,
        service,
        binary_dir: bin_dir.map(|p| p.display().to_string()),
        binaries_ok,
        testing: state.testing.load(Ordering::SeqCst),
    }
}

fn update_tray_tooltip(app: &AppHandle, active: bool, profile_label: Option<&str>) {
    if let Some(tray) = app.tray_by_id(TRAY_ID) {
        let tip = if active {
            format!(
                "peepDPI — Aktif ({})",
                profile_label.unwrap_or("Çalışıyor")
            )
        } else {
            "peepDPI — Durduruldu".to_string()
        };
        let _ = tray.set_tooltip(Some(&tip));
    }
}

async fn stop_instant_internal(app: &AppHandle, state: &AppState) -> Result<bool, String> {
    let mut proc_guard = state.process.lock().await;
    if let Some(mut child) = proc_guard.child.take() {
        let _ = child.kill().await;
        let _ = child.wait().await;
        proc_guard.pid = None;
        proc_guard.active_profile_id = None;
        proc_guard.active_command = None;
        proc_guard.started_at = None;
        drop(proc_guard);
        state.push_log(app, "info", "Motor", "Anlık GoodbyeDPI süreci durduruldu.");
        update_tray_tooltip(app, false, None);
        Ok(true)
    } else {
        Ok(false)
    }
}

async fn start_instant_internal(
    app: &AppHandle,
    state: &AppState,
    profile_id: &str,
) -> Result<AppStatus, String> {
    if !state.is_admin {
        let msg = "Anlık modu başlatmak için Yönetici yetkisi gereklidir.";
        state.push_log(app, "error", "Yetki", msg);
        return Err(msg.into());
    }

    let profile =
        find_profile(profile_id).ok_or_else(|| format!("Geçersiz profil ID: {profile_id}"))?;
    let bin_dir = system::resolve_binary_dir(app, state.arch).ok_or_else(|| {
        "goodbyedpi.exe veya WinDivert dosyaları bulunamadı. Antivirüs karantinasını kontrol edin."
            .to_string()
    })?;

    // Avoid WinDivert conflict if Windows service is running
    let svc_status = tokio::task::spawn_blocking(system::query_service_status)
        .await
        .unwrap_or_default();
    if svc_status.running {
        state.push_log(
            app,
            "warn",
            "Servis",
            "Çalışan GoodbyeDPI Windows servisi tespit edildi; çakışmayı önlemek için geçici olarak durduruluyor...",
        );
        let _ = tokio::task::spawn_blocking(system::stop_existing_service).await;
        tokio::time::sleep(Duration::from_millis(350)).await;
    }

    // Stop any previous instant process
    let _ = stop_instant_internal(app, state).await;

    let settings = state.settings.lock().unwrap().clone();
    let args = build_profile_args(
        &profile,
        &settings.dns_preset_id,
        &settings.custom_dns,
        settings.force_dns_redir,
    );

    let exe_path = bin_dir.join("goodbyedpi.exe");
    let cmd_preview = format!("goodbyedpi.exe {}", args.join(" "));

    state.push_log(
        app,
        "info",
        "Motor",
        format!("Başlatılıyor [{}]: {}", profile.short_label, cmd_preview),
    );

    let mut cmd = system::hidden_tokio_command(&exe_path.to_string_lossy());
    cmd.current_dir(&bin_dir)
        .args(&args)
        .stdout(Stdio::piped())
        .stderr(Stdio::piped());

    let mut child = cmd
        .spawn()
        .map_err(|e| format!("goodbyedpi.exe başlatılamadı: {e}"))?;

    let pid = child.id();

    // Stream stdout
    if let Some(stdout) = child.stdout.take() {
        let app_clone = app.clone();
        tauri::async_runtime::spawn(async move {
            let mut lines = BufReader::new(stdout).lines();
            while let Ok(Some(line)) = lines.next_line().await {
                let clean = line.trim();
                if !clean.is_empty() {
                    if let Some(st) = app_clone.try_state::<AppState>() {
                        st.push_log(&app_clone, "proc", "GoodbyeDPI", clean.to_string());
                    }
                }
            }
        });
    }

    // Stream stderr
    if let Some(stderr) = child.stderr.take() {
        let app_clone = app.clone();
        tauri::async_runtime::spawn(async move {
            let mut lines = BufReader::new(stderr).lines();
            while let Ok(Some(line)) = lines.next_line().await {
                let clean = line.trim();
                if !clean.is_empty() {
                    if let Some(st) = app_clone.try_state::<AppState>() {
                        st.push_log(&app_clone, "warn", "GoodbyeDPI", clean.to_string());
                    }
                }
            }
        });
    }

    // Wait briefly to catch immediate WinDivert startup failure
    tokio::time::sleep(Duration::from_millis(450)).await;
    if let Ok(Some(exit_status)) = child.try_wait() {
        let code = exit_status
            .code()
            .map(|c| c.to_string())
            .unwrap_or_else(|| "bilinmiyor".into());
        let msg = format!(
            "goodbyedpi.exe hemen kapandı (kod: {code}). WinDivert çakışması veya antivirüs engeli olabilir."
        );
        state.push_log(app, "error", "Motor", &msg);
        return Err(msg);
    }

    {
        let mut proc_guard = state.process.lock().await;
        proc_guard.child = Some(child);
        proc_guard.pid = pid;
        proc_guard.active_profile_id = Some(profile.id.clone());
        proc_guard.active_command = Some(cmd_preview);
        proc_guard.started_at = Some(Utc::now().timestamp_millis());
    }

    state.push_log(
        app,
        "success",
        "Motor",
        format!(
            "Bağlantı aktif — {} (PID: {})",
            profile.name,
            pid.map(|p| p.to_string()).unwrap_or_else(|| "-".into())
        ),
    );
    update_tray_tooltip(app, true, Some(&profile.short_label));

    let status = build_status(app, state).await;
    let _ = app.emit("status-changed", &status);
    Ok(status)
}

#[tauri::command]
fn get_profiles() -> Vec<Profile> {
    get_builtin_profiles()
}

#[tauri::command]
fn get_dns_presets_cmd() -> Vec<DnsPreset> {
    get_dns_presets()
}

#[tauri::command]
fn get_settings(state: State<'_, AppState>) -> AppSettings {
    state.settings.lock().unwrap().clone()
}

#[tauri::command]
fn update_settings(
    app: AppHandle,
    state: State<'_, AppState>,
    settings: AppSettings,
) -> Result<AppSettings, String> {
    save_settings(&settings)?;
    *state.settings.lock().unwrap() = settings.clone();
    state.push_log(&app, "info", "Ayarlar", "Uygulama ayarları kaydedildi.");
    Ok(settings)
}

#[tauri::command]
fn preview_command(state: State<'_, AppState>, profile_id: String) -> Result<String, String> {
    let profile = find_profile(&profile_id).ok_or("Profil bulunamadı.")?;
    let settings = state.settings.lock().unwrap().clone();
    let args = build_profile_args(
        &profile,
        &settings.dns_preset_id,
        &settings.custom_dns,
        settings.force_dns_redir,
    );
    Ok(format!("goodbyedpi.exe {}", args.join(" ")))
}

#[tauri::command]
async fn get_status(app: AppHandle, state: State<'_, AppState>) -> Result<AppStatus, String> {
    Ok(build_status(&app, &state).await)
}

#[tauri::command]
async fn start_instant(
    app: AppHandle,
    state: State<'_, AppState>,
    profile_id: Option<String>,
) -> Result<AppStatus, String> {
    let pid = profile_id.unwrap_or_else(|| state.settings.lock().unwrap().selected_profile_id.clone());
    start_instant_internal(&app, &state, &pid).await
}

#[tauri::command]
async fn stop_instant(app: AppHandle, state: State<'_, AppState>) -> Result<AppStatus, String> {
    let _ = stop_instant_internal(&app, &state).await?;
    let status = build_status(&app, &state).await;
    let _ = app.emit("status-changed", &status);
    Ok(status)
}

#[tauri::command]
async fn install_service(
    app: AppHandle,
    state: State<'_, AppState>,
    profile_id: Option<String>,
) -> Result<AppStatus, String> {
    if !state.is_admin {
        let msg = "Windows servisi kurmak için Yönetici yetkisi gereklidir.";
        state.push_log(&app, "error", "Servis", msg);
        return Err(msg.into());
    }

    let pid = profile_id.unwrap_or_else(|| state.settings.lock().unwrap().selected_profile_id.clone());
    let profile = find_profile(&pid).ok_or("Seçilen profil bulunamadı.")?;
    let src_dir = system::resolve_binary_dir(&app, state.arch)
        .ok_or("goodbyedpi.exe ve WinDivert dosyaları bulunamadı.")?;

    // Stop instant mode before installing Windows service
    let _ = stop_instant_internal(&app, &state).await;

    let settings = state.settings.lock().unwrap().clone();
    let args = build_profile_args(
        &profile,
        &settings.dns_preset_id,
        &settings.custom_dns,
        settings.force_dns_redir,
    );

    let arch = state.arch;
    let profile_name = profile.short_label.clone();
    let notes = tokio::task::spawn_blocking(move || {
        // Stop old service before copying binaries to avoid locked WinDivert files
        let _ = system::stop_existing_service();
        let staged_dir = system::stage_service_binaries(&src_dir, arch);
        let exe_path = staged_dir.join("goodbyedpi.exe");
        system::install_and_start_service(&exe_path, &args, &profile_name)
    })
    .await
    .map_err(|e| format!("Görev hatası: {e}"))??;

    for note in notes {
        state.push_log(&app, "success", "Servis", note);
    }

    let status = build_status(&app, &state).await;
    update_tray_tooltip(&app, status.service.running, Some("Windows Servisi"));
    let _ = app.emit("status-changed", &status);
    Ok(status)
}

#[tauri::command]
async fn start_service(app: AppHandle, state: State<'_, AppState>) -> Result<AppStatus, String> {
    if !state.is_admin {
        return Err("Servisi başlatmak için Yönetici yetkisi gereklidir.".into());
    }
    let _ = stop_instant_internal(&app, &state).await;
    let msg = tokio::task::spawn_blocking(system::start_existing_service)
        .await
        .map_err(|e| format!("Görev hatası: {e}"))??;
    state.push_log(&app, "success", "Servis", msg);
    let status = build_status(&app, &state).await;
    update_tray_tooltip(&app, status.service.running, Some("Windows Servisi"));
    let _ = app.emit("status-changed", &status);
    Ok(status)
}

#[tauri::command]
async fn stop_service(app: AppHandle, state: State<'_, AppState>) -> Result<AppStatus, String> {
    if !state.is_admin {
        return Err("Servisi durdurmak için Yönetici yetkisi gereklidir.".into());
    }
    let msg = tokio::task::spawn_blocking(system::stop_existing_service)
        .await
        .map_err(|e| format!("Görev hatası: {e}"))??;
    state.push_log(&app, "info", "Servis", msg);
    let status = build_status(&app, &state).await;
    update_tray_tooltip(&app, status.instant_running, None);
    let _ = app.emit("status-changed", &status);
    Ok(status)
}

#[tauri::command]
async fn remove_service(app: AppHandle, state: State<'_, AppState>) -> Result<AppStatus, String> {
    if !state.is_admin {
        return Err("Servisleri kaldırmak için Yönetici yetkisi gereklidir.".into());
    }
    let _ = stop_instant_internal(&app, &state).await;
    let notes = tokio::task::spawn_blocking(system::remove_all_services)
        .await
        .map_err(|e| format!("Görev hatası: {e}"))??;
    for note in notes {
        state.push_log(&app, "info", "Servis", note);
    }
    let status = build_status(&app, &state).await;
    update_tray_tooltip(&app, false, None);
    let _ = app.emit("status-changed", &status);
    Ok(status)
}

#[tauri::command]
fn get_logs(state: State<'_, AppState>) -> Vec<LogEntry> {
    state.snapshot_logs()
}

#[tauri::command]
fn clear_logs(state: State<'_, AppState>) {
    state.clear_logs();
}

#[tauri::command]
fn relaunch_as_admin(app: AppHandle) -> Result<(), String> {
    system::relaunch_as_admin()?;
    app.exit(0);
    Ok(())
}

#[tauri::command]
async fn test_connection(
    app: AppHandle,
    state: State<'_, AppState>,
    url: String,
) -> Result<ConnectionProbeResult, String> {
    state.push_log(
        &app,
        "info",
        "Bağlantı Testi",
        format!("Hedef test ediliyor: {url}"),
    );
    let res = system::probe_url(&url, 5500).await;
    state.push_log(
        &app,
        if res.ok { "success" } else { "warn" },
        "Bağlantı Testi",
        format!("{} -> {}", res.url, res.detail),
    );
    Ok(res)
}

#[tauri::command]
async fn run_auto_profile_test(
    app: AppHandle,
    state: State<'_, AppState>,
    target_url: String,
) -> Result<Vec<ProfileTestResult>, String> {
    if !state.is_admin {
        return Err("Otomatik profil testi için Yönetici yetkisi gereklidir.".into());
    }
    if state.testing.swap(true, Ordering::SeqCst) {
        return Err("Zaten devam eden bir profil testi var.".into());
    }
    state.cancel_test.store(false, Ordering::SeqCst);

    let all_profiles = get_builtin_profiles();
    let bin_dir = match system::resolve_binary_dir(&app, state.arch) {
        Some(dir) => dir,
        None => {
            state.testing.store(false, Ordering::SeqCst);
            return Err("goodbyedpi.exe ve WinDivert dosyaları bulunamadı.".into());
        }
    };

    // Stop any running instant or service process before cycling profiles
    let _ = stop_instant_internal(&app, &state).await;
    let svc = tokio::task::spawn_blocking(system::query_service_status)
        .await
        .unwrap_or_default();
    if svc.running {
        state.push_log(
            &app,
            "warn",
            "Otomatik Test",
            "Test doğruluğu için aktif GoodbyeDPI servisi geçici olarak durduruluyor...",
        );
        let _ = tokio::task::spawn_blocking(system::stop_existing_service).await;
        tokio::time::sleep(Duration::from_millis(450)).await;
    }

    state.push_log(
        &app,
        "info",
        "Otomatik Test",
        format!(
            "7 profil '{}' hedefi üzerinden sırayla test ediliyor...",
            target_url
        ),
    );

    let settings = state.settings.lock().unwrap().clone();
    let mut results: Vec<ProfileTestResult> = all_profiles
        .iter()
        .map(|p| ProfileTestResult {
            profile_id: p.id.clone(),
            profile_name: p.name.clone(),
            status: "pending".into(),
            latency_ms: None,
            http_status: None,
            detail: "Sırada bekliyor".into(),
        })
        .collect();

    let _ = app.emit("auto-test-progress", &results);

    for (idx, profile) in all_profiles.iter().enumerate() {
        if state.cancel_test.load(Ordering::SeqCst) {
            for r in results.iter_mut().skip(idx) {
                r.status = "cancelled".into();
                r.detail = "Kullanıcı tarafından iptal edildi".into();
            }
            let _ = app.emit("auto-test-progress", &results);
            break;
        }

        results[idx].status = "testing".into();
        results[idx].detail = "Profil başlatılıyor ve hedefe bağlanılıyor...".into();
        let _ = app.emit("auto-test-progress", &results);

        let args = build_profile_args(
            profile,
            &settings.dns_preset_id,
            &settings.custom_dns,
            settings.force_dns_redir,
        );
        let exe_path = bin_dir.join("goodbyedpi.exe");

        let spawn_res = system::hidden_tokio_command(&exe_path.to_string_lossy())
            .current_dir(&bin_dir)
            .args(&args)
            .stdout(Stdio::null())
            .stderr(Stdio::null())
            .spawn();

        match spawn_res {
            Ok(mut child) => {
                // Allow WinDivert filter to settle
                tokio::time::sleep(Duration::from_millis(1200)).await;

                if let Ok(Some(exited)) = child.try_wait() {
                    results[idx].status = "failed".into();
                    results[idx].detail = format!(
                        "Motor hemen kapandı (kod: {:?})",
                        exited.code().unwrap_or(-1)
                    );
                } else {
                    let probe = system::probe_url(&target_url, 5000).await;
                    results[idx].status = if probe.ok { "success" } else { "failed" }.into();
                    results[idx].latency_ms = probe.latency_ms;
                    results[idx].http_status = probe.http_status;
                    results[idx].detail = probe.detail.clone();

                    state.push_log(
                        &app,
                        if probe.ok { "success" } else { "warn" },
                        "Otomatik Test",
                        format!("[{}] {}", profile.short_label, probe.detail),
                    );
                }

                let _ = child.kill().await;
                let _ = child.wait().await;
                tokio::time::sleep(Duration::from_millis(450)).await;
            }
            Err(e) => {
                results[idx].status = "failed".into();
                results[idx].detail = format!("Başlatılamadı: {e}");
            }
        }

        let _ = app.emit("auto-test-progress", &results);
    }

    state.testing.store(false, Ordering::SeqCst);
    let status = build_status(&app, &state).await;
    let _ = app.emit("status-changed", &status);
    state.push_log(&app, "info", "Otomatik Test", "Otomatik profil testi tamamlandı.");
    Ok(results)
}

#[tauri::command]
fn cancel_auto_profile_test(app: AppHandle, state: State<'_, AppState>) {
    state.cancel_test.store(true, Ordering::SeqCst);
    state.push_log(
        &app,
        "warn",
        "Otomatik Test",
        "Test iptal ediliyor, mevcut adımın bitmesi bekleniyor...",
    );
}

#[tauri::command]
async fn get_network_adapters() -> Result<Vec<NetworkAdapterInfo>, String> {
    tokio::task::spawn_blocking(system::list_network_adapters)
        .await
        .map_err(|e| format!("Görev hatası: {e}"))?
}

#[tauri::command]
async fn apply_adapter_dns(
    app: AppHandle,
    state: State<'_, AppState>,
    adapter_name: String,
    primary: String,
    secondary: Option<String>,
) -> Result<String, String> {
    if !state.is_admin {
        return Err("Adaptör DNS ayarı değiştirmek için Yönetici yetkisi gereklidir.".into());
    }
    let msg = tokio::task::spawn_blocking(move || {
        system::set_adapter_dns(&adapter_name, &primary, secondary.as_deref())
    })
    .await
    .map_err(|e| format!("Görev hatası: {e}"))??;
    state.push_log(&app, "success", "Adaptör DNS", &msg);
    Ok(msg)
}

#[tauri::command]
async fn reset_adapter_dns(
    app: AppHandle,
    state: State<'_, AppState>,
    adapter_name: String,
) -> Result<String, String> {
    if !state.is_admin {
        return Err("Adaptör DNS ayarı sıfırlamak için Yönetici yetkisi gereklidir.".into());
    }
    let msg = tokio::task::spawn_blocking(move || system::reset_adapter_dns_dhcp(&adapter_name))
        .await
        .map_err(|e| format!("Görev hatası: {e}"))??;
    state.push_log(&app, "info", "Adaptör DNS", &msg);
    Ok(msg)
}

#[tauri::command]
async fn flush_dns(app: AppHandle, state: State<'_, AppState>) -> Result<String, String> {
    let msg = tokio::task::spawn_blocking(system::flush_dns_cache)
        .await
        .map_err(|e| format!("Görev hatası: {e}"))??;
    state.push_log(&app, "info", "DNS", &msg);
    Ok(msg)
}

#[tauri::command]
async fn get_diagnostics(
    app: AppHandle,
    state: State<'_, AppState>,
) -> Result<DiagnosticsReport, String> {
    let app_clone = app.clone();
    let admin = state.is_admin;
    let arch = state.arch;
    tokio::task::spawn_blocking(move || system::run_diagnostics(&app_clone, admin, arch))
        .await
        .map_err(|e| format!("Tanı çalıştırılamadı: {e}"))
}

#[tauri::command]
async fn fetch_github_releases() -> Result<Vec<GithubRelease>, String> {
    updater::fetch_releases().await
}

#[tauri::command]
async fn check_for_updates(
    app: AppHandle,
    state: State<'_, AppState>,
) -> Result<UpdateCheckResult, String> {
    let result = updater::check_for_updates().await?;
    if result.update_available {
        state.push_log(
            &app,
            "success",
            "Güncelleme",
            format!(
                "Yeni sürüm bulundu: {} (mevcut: {})",
                result.latest_version, result.current_version
            ),
        );
    } else {
        state.push_log(
            &app,
            "info",
            "Güncelleme",
            format!("peepDPI güncel ({}).", result.current_version),
        );
    }
    Ok(result)
}

#[tauri::command]
async fn download_and_install_update(
    app: AppHandle,
    state: State<'_, AppState>,
    download_url: String,
    asset_name: String,
) -> Result<(), String> {
    state.push_log(
        &app,
        "info",
        "Güncelleme",
        format!("Güncelleme indiriliyor: {asset_name}"),
    );

    let installer_path = updater::download_installer(&app, &download_url, &asset_name).await?;

    state.push_log(
        &app,
        "success",
        "Güncelleme",
        format!(
            "İndirme tamamlandı, kurulum başlatılıyor: {}",
            installer_path.display()
        ),
    );

    // Release WinDivert / goodbyedpi process before upgrading
    let _ = stop_instant_internal(&app, &state).await;

    std::process::Command::new(&installer_path)
        .spawn()
        .map_err(|e| format!("Kurulum dosyası çalıştırılamadı: {e}"))?;

    app.exit(0);
    Ok(())
}

#[tauri::command]
fn open_external_url(url: String) -> Result<(), String> {
    updater::open_repo_url(&url)
}

fn setup_tray(app: &AppHandle) -> tauri::Result<()> {
    let show_item = MenuItem::with_id(app, "show", "Pencereyi Göster", true, None::<&str>)?;
    let toggle_item =
        MenuItem::with_id(app, "toggle", "Anlık Mod: Başlat / Durdur", true, None::<&str>)?;
    let sep = PredefinedMenuItem::separator(app)?;
    let quit_item = MenuItem::with_id(app, "quit", "Durdur ve Çıkış", true, None::<&str>)?;

    let menu = Menu::with_items(app, &[&show_item, &toggle_item, &sep, &quit_item])?;

    let mut builder = TrayIconBuilder::with_id(TRAY_ID)
        .menu(&menu)
        .tooltip("peepDPI — Durduruldu")
        .show_menu_on_left_click(false)
        .on_menu_event(|app, event| match event.id.as_ref() {
            "show" => {
                if let Some(win) = app.get_webview_window("main") {
                    let _ = win.show();
                    let _ = win.unminimize();
                    let _ = win.set_focus();
                }
            }
            "toggle" => {
                let app_handle = app.clone();
                tauri::async_runtime::spawn(async move {
                    if let Some(st) = app_handle.try_state::<AppState>() {
                        let running = st.process.lock().await.child.is_some();
                        if running {
                            let _ = stop_instant_internal(&app_handle, &st).await;
                            let status = build_status(&app_handle, &st).await;
                            let _ = app_handle.emit("status-changed", &status);
                        } else {
                            let profile_id =
                                st.settings.lock().unwrap().selected_profile_id.clone();
                            let _ = start_instant_internal(&app_handle, &st, &profile_id).await;
                        }
                    }
                });
            }
            "quit" => {
                let app_handle = app.clone();
                tauri::async_runtime::spawn(async move {
                    if let Some(st) = app_handle.try_state::<AppState>() {
                        let _ = stop_instant_internal(&app_handle, &st).await;
                    }
                    app_handle.exit(0);
                });
            }
            _ => {}
        })
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                ..
            } = event
            {
                let app = tray.app_handle();
                if let Some(win) = app.get_webview_window("main") {
                    let _ = win.show();
                    let _ = win.unminimize();
                    let _ = win.set_focus();
                }
            }
        });

    if let Some(icon) = app.default_window_icon() {
        builder = builder.icon(icon.clone());
    }

    builder.build(app)?;
    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let admin = system::is_admin();
    let arch = system::detect_arch();
    let app_state = AppState::new(admin, arch);

    let app = tauri::Builder::default()
        .manage(app_state)
        .setup(|app| {
            setup_tray(app.handle())?;
            if let Some(st) = app.try_state::<AppState>() {
                st.push_log(
                    app.handle(),
                    "info",
                    "Sistem",
                    format!(
                        "peepDPI v{} başlatıldı (Mimari: {}, Yetki: {}).",
                        updater::CURRENT_VERSION,
                        st.arch,
                        if st.is_admin { "Yönetici" } else { "Standart Kullanıcı" }
                    ),
                );
            }
            Ok(())
        })
        .on_window_event(|window, event| {
            if let WindowEvent::CloseRequested { api, .. } = event {
                let minimize_to_tray = window
                    .app_handle()
                    .try_state::<AppState>()
                    .map(|s| s.settings.lock().unwrap().minimize_to_tray)
                    .unwrap_or(true);

                if minimize_to_tray {
                    api.prevent_close();
                    let _ = window.hide();
                    if let Some(st) = window.app_handle().try_state::<AppState>() {
                        st.push_log(
                            window.app_handle(),
                            "info",
                            "Tepsi",
                            "Uygulama sistem tepsisine küçültüldü. Tamamen kapatmak için sağ tık > Durdur ve Çıkış.",
                        );
                    }
                }
            }
        })
        .invoke_handler(tauri::generate_handler![
            get_profiles,
            get_dns_presets_cmd,
            get_settings,
            update_settings,
            preview_command,
            get_status,
            start_instant,
            stop_instant,
            install_service,
            start_service,
            stop_service,
            remove_service,
            get_logs,
            clear_logs,
            relaunch_as_admin,
            test_connection,
            run_auto_profile_test,
            cancel_auto_profile_test,
            get_network_adapters,
            apply_adapter_dns,
            reset_adapter_dns,
            flush_dns,
            get_diagnostics,
            fetch_github_releases,
            check_for_updates,
            download_and_install_update,
            open_external_url,
        ])
        .build(tauri::generate_context!())
        .expect("Tauri uygulaması başlatılamadı");

    app.run(|app_handle, event| {
        if let RunEvent::Exit = event {
            if let Some(st) = app_handle.try_state::<AppState>() {
                tauri::async_runtime::block_on(async {
                    let _ = stop_instant_internal(app_handle, &st).await;
                });
            }
        }
    });
}
