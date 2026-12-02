use crate::models::{
    ConnectionProbeResult, DiagnosticCheck, DiagnosticsReport, NetworkAdapterInfo, ServiceStatus,
};
use chrono::Local;
use std::fs;
use std::net::Ipv4Addr;
use std::path::{Path, PathBuf};
use std::process::Command;
use std::str::FromStr;
use std::time::{Duration, Instant};
use tauri::{AppHandle, Manager};

#[cfg(windows)]
use std::os::windows::process::CommandExt;

#[cfg(windows)]
pub const CREATE_NO_WINDOW: u32 = 0x08000000;

pub fn hidden_command(program: &str) -> Command {
    let mut cmd = Command::new(program);
    #[cfg(windows)]
    cmd.creation_flags(CREATE_NO_WINDOW);
    cmd
}

pub fn hidden_tokio_command(program: &str) -> tokio::process::Command {
    let mut cmd = tokio::process::Command::new(program);
    #[cfg(windows)]
    cmd.creation_flags(CREATE_NO_WINDOW);
    cmd
}

#[cfg(windows)]
pub fn is_admin() -> bool {
    use windows_sys::Win32::Foundation::{CloseHandle, HANDLE};
    use windows_sys::Win32::Security::{
        GetTokenInformation, TokenElevation, TOKEN_ELEVATION, TOKEN_QUERY,
    };
    use windows_sys::Win32::System::Threading::{GetCurrentProcess, OpenProcessToken};

    unsafe {
        let mut token: HANDLE = std::ptr::null_mut();
        if OpenProcessToken(GetCurrentProcess(), TOKEN_QUERY, &mut token) == 0 {
            return false;
        }
        let mut elevation = TOKEN_ELEVATION { TokenIsElevated: 0 };
        let mut returned_len: u32 = 0;
        let ok = GetTokenInformation(
            token,
            TokenElevation,
            &mut elevation as *mut _ as *mut _,
            std::mem::size_of::<TOKEN_ELEVATION>() as u32,
            &mut returned_len,
        );
        CloseHandle(token);
        ok != 0 && elevation.TokenIsElevated != 0
    }
}

#[cfg(not(windows))]
pub fn is_admin() -> bool {
    false
}

#[cfg(windows)]
pub fn relaunch_as_admin() -> Result<(), String> {
    use std::ffi::OsStr;
    use std::os::windows::ffi::OsStrExt;
    use windows_sys::Win32::UI::Shell::ShellExecuteW;
    use windows_sys::Win32::UI::WindowsAndMessaging::SW_SHOWNORMAL;

    let exe = std::env::current_exe().map_err(|e| format!("Uygulama yolu alınamadı: {e}"))?;
    let verb: Vec<u16> = OsStr::new("runas").encode_wide().chain(Some(0)).collect();
    let file: Vec<u16> = exe.as_os_str().encode_wide().chain(Some(0)).collect();

    let res = unsafe {
        ShellExecuteW(
            std::ptr::null_mut(),
            verb.as_ptr(),
            file.as_ptr(),
            std::ptr::null(),
            std::ptr::null(),
            SW_SHOWNORMAL,
        )
    };

    if (res as isize) <= 32 {
        return Err(format!(
            "Yönetici yetkisi alınamadı veya UAC penceresi iptal edildi (kod: {}).",
            res as isize
        ));
    }
    Ok(())
}

#[cfg(not(windows))]
pub fn relaunch_as_admin() -> Result<(), String> {
    Err("Yalnızca Windows desteklenir.".into())
}

pub fn detect_arch() -> &'static str {
    let proc_arch = std::env::var("PROCESSOR_ARCHITECTURE").unwrap_or_default();
    let wow64 = std::env::var("PROCESSOR_ARCHITEW6432").is_ok();
    if proc_arch.eq_ignore_ascii_case("AMD64") || wow64 || cfg!(target_arch = "x86_64") {
        "x86_64"
    } else {
        "x86"
    }
}

pub fn has_required_binaries(dir: &Path) -> bool {
    let exe = dir.join("goodbyedpi.exe");
    let dll = dir.join("WinDivert.dll");
    let sys64 = dir.join("WinDivert64.sys");
    let sys32 = dir.join("WinDivert32.sys");
    exe.is_file() && dll.is_file() && (sys64.is_file() || sys32.is_file())
}

pub fn resolve_binary_dir(app: &AppHandle, arch: &str) -> Option<PathBuf> {
    let mut candidates: Vec<PathBuf> = Vec::new();

    if let Ok(res_dir) = app.path().resource_dir() {
        candidates.push(res_dir.join("resources").join(arch));
        candidates.push(res_dir.join(arch));
    }

    if let Ok(exe) = std::env::current_exe() {
        if let Some(exe_dir) = exe.parent() {
            candidates.push(exe_dir.join("resources").join(arch));
            candidates.push(exe_dir.join(arch));
        }
    }

    if let Ok(cwd) = std::env::current_dir() {
        candidates.push(cwd.join("resources").join(arch));
        candidates.push(cwd.join("src-tauri").join("resources").join(arch));
        candidates.push(cwd.join(arch));
        if let Some(parent) = cwd.parent() {
            candidates.push(parent.join(arch));
        }
    }

    candidates.into_iter().find(|dir| has_required_binaries(dir))
}

pub fn stage_service_binaries(src_dir: &Path, arch: &str) -> PathBuf {
    let prog_data = std::env::var("PROGRAMDATA").unwrap_or_else(|_| "C:\\ProgramData".into());
    let dest_dir = PathBuf::from(prog_data).join("peepDPI").join(arch);

    if fs::create_dir_all(&dest_dir).is_err() {
        return src_dir.to_path_buf();
    }

    let files = [
        "goodbyedpi.exe",
        "WinDivert.dll",
        "WinDivert64.sys",
        "WinDivert32.sys",
    ];

    for file in files {
        let src = src_dir.join(file);
        if !src.is_file() {
            continue;
        }
        let dst = dest_dir.join(file);
        let needs_copy = match (fs::metadata(&src), fs::metadata(&dst)) {
            (Ok(s), Ok(d)) => s.len() != d.len(),
            (Ok(_), Err(_)) => true,
            _ => false,
        };
        if needs_copy {
            if let Err(_) = fs::copy(&src, &dst) {
                if !dst.is_file() {
                    return src_dir.to_path_buf();
                }
            }
        }
    }

    if has_required_binaries(&dest_dir) {
        dest_dir
    } else {
        src_dir.to_path_buf()
    }
}

fn parse_sc_state(stdout: &str) -> (bool, bool, String) {
    let upper = stdout.to_uppercase();
    if upper.contains("1060") || !upper.contains("STATE") {
        return (false, false, "Kurulu Değil".into());
    }
    for line in stdout.lines() {
        let trimmed = line.trim();
        let line_upper = trimmed.to_uppercase();
        if line_upper.starts_with("STATE") {
            if line_upper.contains(": 4") || line_upper.contains("RUNNING") {
                return (true, true, "Çalışıyor".into());
            } else if line_upper.contains(": 2") || line_upper.contains("START_PENDING") {
                return (true, true, "Başlatılıyor".into());
            } else if line_upper.contains(": 3") || line_upper.contains("STOP_PENDING") {
                return (true, false, "Durduruluyor".into());
            } else if line_upper.contains(": 1") || line_upper.contains("STOPPED") {
                return (true, false, "Durduruldu".into());
            } else {
                return (true, false, trimmed.to_string());
            }
        }
    }
    (false, false, "Bilinmiyor".into())
}

fn query_single_service_running(name: &str) -> (bool, bool, String) {
    match hidden_command("sc.exe").args(["query", name]).output() {
        Ok(out) => {
            let text = String::from_utf8_lossy(&out.stdout).to_string();
            if !out.status.success() {
                (false, false, "Kurulu Değil".into())
            } else {
                parse_sc_state(&text)
            }
        }
        Err(_) => (false, false, "Sorgulanamadı".into()),
    }
}

pub fn query_service_status() -> ServiceStatus {
    let (installed, running, state_text) = query_single_service_running("GoodbyeDPI");
    let (_, windivert_running, _) = query_single_service_running("WinDivert");
    let (_, windivert14_running, _) = query_single_service_running("WinDivert14");

    let binary_path = if installed {
        hidden_command("sc.exe")
            .args(["qc", "GoodbyeDPI"])
            .output()
            .ok()
            .and_then(|out| {
                let text = String::from_utf8_lossy(&out.stdout).to_string();
                text.lines()
                    .find(|l| l.to_uppercase().contains("BINARY_PATH_NAME"))
                    .and_then(|l| l.split_once(':'))
                    .map(|(_, rhs)| rhs.trim().to_string())
            })
    } else {
        None
    };

    ServiceStatus {
        installed,
        running,
        state_text,
        binary_path,
        windivert_running,
        windivert14_running,
    }
}

pub fn install_and_start_service(
    exe_path: &Path,
    args: &[String],
    profile_name: &str,
) -> Result<Vec<String>, String> {
    let mut notes = Vec::new();

    // Stop & remove existing GoodbyeDPI service cleanly
    let _ = hidden_command("sc.exe")
        .args(["stop", "GoodbyeDPI"])
        .output();
    let _ = hidden_command("sc.exe")
        .args(["delete", "GoodbyeDPI"])
        .output();
    std::thread::sleep(Duration::from_millis(450));

    let formatted_args: Vec<String> = args
        .iter()
        .map(|a| {
            if a.contains(' ') {
                format!("\"{a}\"")
            } else {
                a.clone()
            }
        })
        .collect();

    let bin_path = if formatted_args.is_empty() {
        format!("\"{}\"", exe_path.display())
    } else {
        format!("\"{}\" {}", exe_path.display(), formatted_args.join(" "))
    };

    let create_out = hidden_command("sc.exe")
        .arg("create")
        .arg("GoodbyeDPI")
        .arg("binPath=")
        .arg(&bin_path)
        .arg("start=")
        .arg("auto")
        .output()
        .map_err(|e| format!("sc create çalıştırılamadı: {e}"))?;

    if !create_out.status.success() {
        let msg = String::from_utf8_lossy(&create_out.stdout).trim().to_string();
        let err = String::from_utf8_lossy(&create_out.stderr).trim().to_string();
        return Err(format!(
            "Hizmet oluşturulamadı (Yönetici yetkisi gerekir): {} {}",
            msg, err
        ));
    }
    notes.push(format!("Windows servisi oluşturuldu: {}", bin_path));

    let desc = format!(
        "peepDPI — Turkiye icin DPI/DNS atlatma servisi ({})",
        profile_name.replace('"', "")
    );
    let _ = hidden_command("sc.exe")
        .args(["description", "GoodbyeDPI", &desc])
        .output();

    let start_out = hidden_command("sc.exe")
        .args(["start", "GoodbyeDPI"])
        .output()
        .map_err(|e| format!("sc start çalıştırılamadı: {e}"))?;

    if !start_out.status.success() {
        let msg = String::from_utf8_lossy(&start_out.stdout).trim().to_string();
        let err = String::from_utf8_lossy(&start_out.stderr).trim().to_string();
        return Err(format!("Hizmet başlatılamadı: {} {}", msg, err));
    }
    notes.push("GoodbyeDPI Windows servisi başlatıldı (otomatik başlangıç aktif).".into());

    Ok(notes)
}

pub fn start_existing_service() -> Result<String, String> {
    let out = hidden_command("sc.exe")
        .args(["start", "GoodbyeDPI"])
        .output()
        .map_err(|e| format!("sc start çalıştırılamadı: {e}"))?;

    if out.status.success() {
        Ok("GoodbyeDPI servisi başlatıldı.".into())
    } else {
        let text = String::from_utf8_lossy(&out.stdout).trim().to_string();
        Err(format!("Servis başlatılamadı: {text}"))
    }
}

pub fn stop_existing_service() -> Result<String, String> {
    let out = hidden_command("sc.exe")
        .args(["stop", "GoodbyeDPI"])
        .output()
        .map_err(|e| format!("sc stop çalıştırılamadı: {e}"))?;

    if out.status.success() {
        Ok("GoodbyeDPI servisi durduruldu.".into())
    } else {
        let text = String::from_utf8_lossy(&out.stdout).trim().to_string();
        if text.contains("1062") {
            Ok("GoodbyeDPI servisi zaten durdurulmuş.".into())
        } else {
            Err(format!("Servis durdurulamadı: {text}"))
        }
    }
}

pub fn remove_all_services() -> Result<Vec<String>, String> {
    let mut results = Vec::new();
    for svc in ["GoodbyeDPI", "WinDivert", "WinDivert14"] {
        let stop = hidden_command("sc.exe").args(["stop", svc]).output();
        if let Ok(o) = stop {
            if o.status.success() {
                results.push(format!("{svc} servisi durduruldu."));
            }
        }
        let del = hidden_command("sc.exe").args(["delete", svc]).output();
        if let Ok(o) = del {
            if o.status.success() {
                results.push(format!("{svc} servisi kaldırıldı."));
            } else {
                let txt = String::from_utf8_lossy(&o.stdout);
                if txt.contains("1060") {
                    results.push(format!("{svc} servisi zaten kurulu değil."));
                } else if txt.contains("5") || txt.to_uppercase().contains("ACCESS") {
                    return Err(format!(
                        "{svc} kaldırılamadı: Yönetici yetkisi gerekli."
                    ));
                }
            }
        }
    }
    Ok(results)
}

pub fn list_network_adapters() -> Result<Vec<NetworkAdapterInfo>, String> {
    let script = r#"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$adapters = Get-NetAdapter | Where-Object { $_.Status -eq 'Up' } | Sort-Object -Property InterfaceMetric
$result = @()
foreach ($a in $adapters) {
    $dns = @()
    try {
        $d = Get-DnsClientServerAddress -InterfaceIndex $a.ifIndex -AddressFamily IPv4 -ErrorAction SilentlyContinue
        if ($d -and $d.ServerAddresses) { $dns = @($d.ServerAddresses) }
    } catch {}
    $isDhcp = $true
    try {
        $regPath = "HKLM:\SYSTEM\CurrentControlSet\Services\Tcpip\Parameters\Interfaces\$($a.InterfaceGuid)"
        $ns = (Get-ItemProperty -Path $regPath -Name NameServer -ErrorAction SilentlyContinue).NameServer
        if (-not [string]::IsNullOrWhiteSpace($ns)) { $isDhcp = $false }
    } catch {}
    $result += [PSCustomObject]@{
        name = [string]$a.Name
        interfaceDescription = [string]$a.InterfaceDescription
        status = [string]$a.Status
        dnsServers = $dns
        isDhcpDns = $isDhcp
    }
}
if ($result.Count -eq 0) { "[]" } else { $result | ConvertTo-Json -Compress -Depth 3 }
"#;

    let out = hidden_command("powershell.exe")
        .args(["-NoProfile", "-NonInteractive", "-Command", script])
        .output()
        .map_err(|e| format!("Ağ adaptörleri okunamadı: {e}"))?;

    if !out.status.success() {
        let err = String::from_utf8_lossy(&out.stderr).trim().to_string();
        return Err(format!("Adaptör listesi alınamadı: {err}"));
    }

    let raw = String::from_utf8_lossy(&out.stdout).trim().to_string();
    if raw.is_empty() || raw == "[]" {
        return Ok(Vec::new());
    }

    // PowerShell ConvertTo-Json returns an object instead of array when count == 1
    if raw.starts_with('{') {
        let single: NetworkAdapterInfo = serde_json::from_str(&raw)
            .map_err(|e| format!("Adaptör verisi ayrıştırılamadı: {e}"))?;
        Ok(vec![single])
    } else {
        serde_json::from_str::<Vec<NetworkAdapterInfo>>(&raw)
            .map_err(|e| format!("Adaptör listesi ayrıştırılamadı: {e}"))
    }
}

pub fn set_adapter_dns(
    adapter_name: &str,
    primary: &str,
    secondary: Option<&str>,
) -> Result<String, String> {
    let primary = primary.trim();
    Ipv4Addr::from_str(primary).map_err(|_| format!("Geçersiz birincil IPv4 adresi: {primary}"))?;

    let mut addrs = vec![primary.to_string()];
    if let Some(sec) = secondary {
        let sec = sec.trim();
        if !sec.is_empty() {
            Ipv4Addr::from_str(sec)
                .map_err(|_| format!("Geçersiz ikincil IPv4 adresi: {sec}"))?;
            addrs.push(sec.to_string());
        }
    }

    let addrs_joined = addrs.join(",");
    let script = r#"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$iface = $env:GDPI_IFACE
$servers = $env:GDPI_DNS -split ','
Set-DnsClientServerAddress -InterfaceAlias $iface -ServerAddresses $servers -ErrorAction Stop
"#;

    let out = hidden_command("powershell.exe")
        .env("GDPI_IFACE", adapter_name)
        .env("GDPI_DNS", &addrs_joined)
        .args(["-NoProfile", "-NonInteractive", "-Command", script])
        .output()
        .map_err(|e| format!("DNS ayarlanamadı: {e}"))?;

    if !out.status.success() {
        let err = String::from_utf8_lossy(&out.stderr).trim().to_string();
        return Err(format!(
            "DNS değiştirilemedi (Yönetici yetkisi gerekir): {err}"
        ));
    }

    let _ = flush_dns_cache();
    Ok(format!(
        "'{adapter_name}' adaptörü için DNS ({}) ayarlandı ve önbellek temizlendi.",
        addrs.join(" / ")
    ))
}

pub fn reset_adapter_dns_dhcp(adapter_name: &str) -> Result<String, String> {
    let script = r#"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
Set-DnsClientServerAddress -InterfaceAlias $env:GDPI_IFACE -ResetServerAddresses -ErrorAction Stop
"#;

    let out = hidden_command("powershell.exe")
        .env("GDPI_IFACE", adapter_name)
        .args(["-NoProfile", "-NonInteractive", "-Command", script])
        .output()
        .map_err(|e| format!("DNS sıfırlanamadı: {e}"))?;

    if !out.status.success() {
        let err = String::from_utf8_lossy(&out.stderr).trim().to_string();
        return Err(format!(
            "DNS otomatiğe alınamadı (Yönetici yetkisi gerekir): {err}"
        ));
    }

    let _ = flush_dns_cache();
    Ok(format!(
        "'{adapter_name}' adaptörünün DNS ayarı Otomatik (DHCP) olarak sıfırlandı."
    ))
}

pub fn flush_dns_cache() -> Result<String, String> {
    let out = hidden_command("ipconfig.exe")
        .arg("/flushdns")
        .output()
        .map_err(|e| format!("ipconfig /flushdns çalıştırılamadı: {e}"))?;

    if out.status.success() {
        Ok("Windows DNS önbelleği temizlendi.".into())
    } else {
        Err("DNS önbelleği temizlenemedi.".into())
    }
}

const AUTOSTART_TASK_NAME: &str = "peepDPI_AutoStart";

pub fn is_autostart_enabled() -> bool {
    hidden_command("schtasks.exe")
        .args(["/Query", "/TN", AUTOSTART_TASK_NAME])
        .output()
        .map(|o| o.status.success())
        .unwrap_or(false)
}

pub fn set_autostart_enabled(enabled: bool) -> Result<String, String> {
    if enabled {
        let exe = std::env::current_exe()
            .map_err(|e| format!("Uygulama yolu alınamadı: {e}"))?;
        let action = format!("\"{}\" --minimized --autoconnect", exe.display());
        let out = hidden_command("schtasks.exe")
            .args([
                "/Create",
                "/TN",
                AUTOSTART_TASK_NAME,
                "/TR",
                &action,
                "/SC",
                "ONLOGON",
                "/RL",
                "HIGHEST",
                "/F",
            ])
            .output()
            .map_err(|e| format!("Görev Zamanlayıcı çalıştırılamadı: {e}"))?;

        if out.status.success() {
            Ok("Windows başlangıcında tepside otomatik başlatma (UAC'siz) etkinleştirildi.".into())
        } else {
            let err = String::from_utf8_lossy(&out.stderr).trim().to_string();
            let msg = String::from_utf8_lossy(&out.stdout).trim().to_string();
            Err(format!(
                "Otomatik başlangıç görevi oluşturulamadı (Yönetici yetkisi gerekir): {msg} {err}"
            ))
        }
    } else {
        let out = hidden_command("schtasks.exe")
            .args(["/Delete", "/TN", AUTOSTART_TASK_NAME, "/F"])
            .output()
            .map_err(|e| format!("Görev Zamanlayıcı çalıştırılamadı: {e}"))?;

        if out.status.success() || !is_autostart_enabled() {
            Ok("Windows başlangıcında otomatik başlatma kapatıldı.".into())
        } else {
            let err = String::from_utf8_lossy(&out.stderr).trim().to_string();
            Err(format!("Otomatik başlangıç görevi silinemedi: {err}"))
        }
    }
}

pub async fn probe_url(raw_url: &str, timeout_ms: u64) -> ConnectionProbeResult {
    let url = if raw_url.starts_with("http://") || raw_url.starts_with("https://") {
        raw_url.trim().to_string()
    } else {
        format!("https://{}", raw_url.trim())
    };

    let client = match reqwest::Client::builder()
        .timeout(Duration::from_millis(timeout_ms))
        .connect_timeout(Duration::from_millis(timeout_ms))
        .redirect(reqwest::redirect::Policy::limited(3))
        .pool_max_idle_per_host(0)
        .user_agent(format!(
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) peepDPI/{}",
            env!("CARGO_PKG_VERSION")
        ))
        .build()
    {
        Ok(c) => c,
        Err(e) => {
            return ConnectionProbeResult {
                url,
                ok: false,
                latency_ms: None,
                http_status: None,
                detail: format!("HTTP istemcisi oluşturulamadı: {e}"),
            };
        }
    };

    let start = Instant::now();
    let res = client.head(&url).send().await;
    let res = match res {
        Ok(resp) if resp.status().as_u16() == 405 => client.get(&url).send().await,
        other => other,
    };

    match res {
        Ok(resp) => {
            let ms = start.elapsed().as_millis() as u64;
            let code = resp.status().as_u16();
            ConnectionProbeResult {
                url,
                ok: true,
                latency_ms: Some(ms),
                http_status: Some(code),
                detail: format!("Erişim başarılı — HTTP {code} ({ms} ms)"),
            }
        }
        Err(e) => {
            let detail = if e.is_timeout() {
                "Zaman aşımı (DPI engeli veya yanıt yok)".into()
            } else if e.is_connect() {
                "Bağlantı reddedildi / TLS el sıkışması engellendi".into()
            } else {
                format!("Bağlantı hatası: {e}")
            };
            ConnectionProbeResult {
                url,
                ok: false,
                latency_ms: None,
                http_status: None,
                detail,
            }
        }
    }
}

pub fn run_diagnostics(app: &AppHandle, admin: bool, arch: &str) -> DiagnosticsReport {
    let mut checks = Vec::new();

    // 1. Admin check
    checks.push(if admin {
        DiagnosticCheck {
            id: "admin".into(),
            title: "Yönetici Yetkisi (UAC)".into(),
            status: "ok".into(),
            summary: "Uygulama Yönetici olarak çalışıyor".into(),
            detail: "WinDivert sürücüsü, Windows servis yönetimi ve adaptör DNS değişiklikleri için gereken tüm yetkiler aktif.".into(),
            action_hint: None,
        }
    } else {
        DiagnosticCheck {
            id: "admin".into(),
            title: "Yönetici Yetkisi (UAC)".into(),
            status: "error".into(),
            summary: "Yönetici yetkisi yok".into(),
            detail: "GoodbyeDPI ve WinDivert çekirdek sürücüsü yalnızca Yönetici yetkisiyle çalışabilir.".into(),
            action_hint: Some("relaunch_admin".into()),
        }
    });

    // 2. Binary integrity check
    let bin_dir = resolve_binary_dir(app, arch);
    checks.push(if let Some(ref dir) = bin_dir {
        DiagnosticCheck {
            id: "binaries".into(),
            title: format!("Çekirdek Dosyalar ({arch})"),
            status: "ok".into(),
            summary: "goodbyedpi.exe ve WinDivert sürücüleri eksiksiz".into(),
            detail: format!("Konum: {}", dir.display()),
            action_hint: None,
        }
    } else {
        DiagnosticCheck {
            id: "binaries".into(),
            title: format!("Çekirdek Dosyalar ({arch})"),
            status: "error".into(),
            summary: "goodbyedpi.exe veya WinDivert dosyaları bulunamadı".into(),
            detail: "Antivirüs yazılımı (ör. Windows Defender) WinDivert.dll veya WinDivert64.sys dosyasını karantinaya almış olabilir. Uygulama klasörünü dışlamalara ekleyin.".into(),
            action_hint: None,
        }
    });

    // 3. Antivirus & Kaspersky check + competing WinDivert processes
    let ps_diag = r#"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$avList = @()
try {
    $avs = Get-CimInstance -Namespace root/SecurityCenter2 -ClassName AntiVirusProduct -ErrorAction SilentlyContinue
    if ($avs) { $avList = @($avs | ForEach-Object { $_.displayName } | Select-Object -Unique) }
} catch {}

$kasperskyProc = @(Get-Process -ErrorAction SilentlyContinue | Where-Object { $_.ProcessName -match '^(avp|avpui|kavfs|ksde|klnagent)' } | ForEach-Object { $_.ProcessName })
$kasperskySvc = @(Get-Service -ErrorAction SilentlyContinue | Where-Object { $_.Name -match '^(AVP|KAVFS|KSDE)' -or $_.DisplayName -match 'Kaspersky' } | ForEach-Object { $_.Name })
$wdProcs = @(Get-Process -ErrorAction SilentlyContinue | Where-Object { $_.ProcessName -match '^(goodbyedpi|winws|ciadpi|byedpi|spoofdpi)' } | ForEach-Object { "$($_.ProcessName) (PID $($_.Id))" })

[PSCustomObject]@{
    antivirus = $avList
    kasperskyFound = (($avList -join ' ') -match 'Kaspersky') -or ($kasperskyProc.Count -gt 0) -or ($kasperskySvc.Count -gt 0)
    windivertProcs = $wdProcs
} | ConvertTo-Json -Compress -Depth 3
"#;

    let mut detected_av: Vec<String> = Vec::new();
    let mut kaspersky_detected = false;
    let mut windivert_processes: Vec<String> = Vec::new();

    if let Ok(out) = hidden_command("powershell.exe")
        .args(["-NoProfile", "-NonInteractive", "-Command", ps_diag])
        .output()
    {
        let raw = String::from_utf8_lossy(&out.stdout).trim().to_string();
        if let Ok(val) = serde_json::from_str::<serde_json::Value>(&raw) {
            if let Some(arr) = val.get("antivirus").and_then(|v| v.as_array()) {
                detected_av = arr
                    .iter()
                    .filter_map(|x| x.as_str().map(String::from))
                    .collect();
            } else if let Some(s) = val.get("antivirus").and_then(|v| v.as_str()) {
                detected_av.push(s.to_string());
            }
            kaspersky_detected = val
                .get("kasperskyFound")
                .and_then(|v| v.as_bool())
                .unwrap_or(false);

            if let Some(arr) = val.get("windivertProcs").and_then(|v| v.as_array()) {
                windivert_processes = arr
                    .iter()
                    .filter_map(|x| x.as_str().map(String::from))
                    .collect();
            } else if let Some(s) = val.get("windivertProcs").and_then(|v| v.as_str()) {
                windivert_processes.push(s.to_string());
            }
        }
    }

    checks.push(if kaspersky_detected {
        DiagnosticCheck {
            id: "antivirus".into(),
            title: "Antivirüs & Kaspersky Uyumluluğu".into(),
            status: "error".into(),
            summary: "Kaspersky tespit edildi — GoodbyeDPI'ı engelleyebilir!".into(),
            detail: "GoodbyeDPI Türkiye rehberine göre Kaspersky (devre dışı bırakılsa veya istisnalara eklense bile) WinDivert trafiğini engelleyerek GoodbyeDPI'ın çalışmasını bozabilmektedir. Çalışma sorunu yaşarsanız Kaspersky'yi kaldırmanız gerekebilir.".into(),
            action_hint: None,
        }
    } else {
        let av_text = if detected_av.is_empty() {
            "Kayıtlı üçüncü parti antivirüs tespit edilmedi".into()
        } else {
            format!("Tespit edilen güvenlik yazılımları: {}", detected_av.join(", "))
        };
        DiagnosticCheck {
            id: "antivirus".into(),
            title: "Antivirüs & Kaspersky Uyumluluğu".into(),
            status: "ok".into(),
            summary: "Kaspersky çakışması bulunmadı".into(),
            detail: format!("{av_text}. Windows Defender false-positive uyarısı verirse uygulama klasörünü dışlamalara ekleyebilirsiniz."),
            action_hint: None,
        }
    });

    // 4. WinDivert & service conflict check
    let svc = query_service_status();
    let multi_proc = windivert_processes.len() > 1;
    checks.push(if multi_proc {
        DiagnosticCheck {
            id: "windivert".into(),
            title: "WinDivert & Süreç Çakışması".into(),
            status: "warn".into(),
            summary: format!("Birden fazla DPI süreci aktif ({})", windivert_processes.len()),
            detail: format!(
                "Çalışan süreçler: {}. Aynı anda birden fazla WinDivert uygulaması çalışması Discord ve tarayıcı bağlantılarını bozabilir.",
                windivert_processes.join(", ")
            ),
            action_hint: Some("clean_windivert".into()),
        }
    } else if svc.installed && svc.running {
        DiagnosticCheck {
            id: "windivert".into(),
            title: "WinDivert & Servis Durumu".into(),
            status: "ok".into(),
            summary: "GoodbyeDPI Windows servisi aktif".into(),
            detail: format!(
                "Servis yolu: {}. WinDivert sürücüsü: {}.",
                svc.binary_path.as_deref().unwrap_or("Bilinmiyor"),
                if svc.windivert_running { "Aktif" } else { "Beklemede" }
            ),
            action_hint: None,
        }
    } else if svc.windivert_running || svc.windivert14_running {
        DiagnosticCheck {
            id: "windivert".into(),
            title: "WinDivert Sürücü Durumu".into(),
            status: "warn".into(),
            summary: "WinDivert sürücüsü bellekte yüklü".into(),
            detail: "Anlık mod çalışıyorsa bu normaldir. Eğer GoodbyeDPI kapalıyken sürücü takılı kaldıysa WinDivert servislerini temizleyebilirsiniz.".into(),
            action_hint: Some("clean_windivert".into()),
        }
    } else {
        DiagnosticCheck {
            id: "windivert".into(),
            title: "WinDivert & Servis Durumu".into(),
            status: "ok".into(),
            summary: "Çakışan WinDivert sürücüsü yok".into(),
            detail: "Sistem temiz; anlık mod veya Windows servisi sorunsuz başlatılabilir.".into(),
            action_hint: None,
        }
    });

    DiagnosticsReport {
        checked_at: Local::now().format("%H:%M:%S").to_string(),
        checks,
        detected_antivirus: detected_av,
        kaspersky_detected,
        windivert_processes,
        binary_dir: bin_dir.map(|p| p.display().to_string()),
    }
}
