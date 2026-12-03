use crate::models::{
    AppSettings, AppStatus, BugReportBuildResult, BugReportSubmission, BugReportSuggestion,
    DiagnosticsReport, LogEntry, Profile,
};
use crate::updater::{CURRENT_VERSION, REPO_URL};
use chrono::Utc;
use sha2::{Digest, Sha256};

const MAX_URL_LENGTH: usize = 6800;

pub fn normalize_category(raw: &str) -> &'static str {
    match raw.trim().to_ascii_lowercase().as_str() {
        "connection" => "connection",
        "service" => "service",
        "dns" => "dns",
        "driver" => "driver",
        "updater" => "updater",
        "permission" => "permission",
        "ui" => "ui",
        _ => "other",
    }
}

pub fn category_label_tr(category: &str) -> &'static str {
    match normalize_category(category) {
        "connection" => "Bağlantı / DPI Profili",
        "service" => "Windows Servisi / Süreç",
        "dns" => "DNS Ayarları",
        "driver" => "WinDivert / Antivirüs",
        "updater" => "Güncelleyici",
        "permission" => "Yönetici Yetkisi (UAC)",
        "ui" => "Arayüz / Sistem Tepsisi",
        _ => "Diğer",
    }
}

pub fn category_prefix(category: &str) -> &'static str {
    match normalize_category(category) {
        "connection" => "[Bağlantı]",
        "service" => "[Servis]",
        "dns" => "[DNS]",
        "driver" => "[Sürücü/AV]",
        "updater" => "[Güncelleme]",
        "permission" => "[Yetki]",
        "ui" => "[Arayüz]",
        _ => "[Hata]",
    }
}

/// Masks local Windows user profile paths (e.g. `C:\Users\Ali\...` -> `C:\Users\<USER>\...`)
/// so personal usernames are never leaked into a bug report.
pub fn sanitize_private_text(input: &str) -> String {
    let mut out = String::with_capacity(input.len());
    let chars: Vec<char> = input.chars().collect();
    let mut i = 0;

    while i < chars.len() {
        // Match `:\Users\` or `:/Users/` case-insensitively
        if i + 8 <= chars.len()
            && chars[i] == ':'
            && (chars[i + 1] == '\\' || chars[i + 1] == '/')
            && chars[i + 2].eq_ignore_ascii_case(&'u')
            && chars[i + 3].eq_ignore_ascii_case(&'s')
            && chars[i + 4].eq_ignore_ascii_case(&'e')
            && chars[i + 5].eq_ignore_ascii_case(&'r')
            && chars[i + 6].eq_ignore_ascii_case(&'s')
            && (chars[i + 7] == '\\' || chars[i + 7] == '/')
        {
            let sep = chars[i + 1];
            out.push(':');
            out.push(sep);
            out.push_str("Users");
            out.push(sep);
            out.push_str("<USER>");
            i += 8;
            while i < chars.len()
                && chars[i] != '\\'
                && chars[i] != '/'
                && chars[i] != '"'
                && chars[i] != '\''
                && chars[i] != '\n'
                && chars[i] != '\r'
            {
                i += 1;
            }
            continue;
        }
        out.push(chars[i]);
        i += 1;
    }

    out
}

fn truncate_chars(text: &str, max_chars: usize) -> String {
    let single_line: String = text
        .split_whitespace()
        .collect::<Vec<_>>()
        .join(" ");
    let mut chars = single_line.chars();
    let collected: String = chars.by_ref().take(max_chars).collect();
    if chars.next().is_some() {
        format!("{}...", collected.trim_end())
    } else {
        collected
    }
}

fn infer_category_from_log(entry: &LogEntry) -> &'static str {
    let src = entry.source.to_lowercase();
    let msg = entry.message.to_lowercase();

    if src.contains("güncelleme") || msg.contains("sha-256") || msg.contains("github releases") {
        return "updater";
    }
    if src.contains("servis") || msg.contains("windivert14") || msg.contains("sc create") {
        return "service";
    }
    if src.contains("dns") || msg.contains("adaptör") || msg.contains("dhcp") {
        return "dns";
    }
    if msg.contains("kaspersky")
        || msg.contains("windivert")
        || msg.contains("goodbyedpi.exe bulunamadı")
        || msg.contains("antivirüs")
    {
        return "driver";
    }
    if msg.contains("yönetici") || msg.contains("uac") || msg.contains("erişim engellendi") {
        return "permission";
    }
    if src.contains("tepsi") || src.contains("başlangıç") {
        return "ui";
    }
    if src.contains("anlık") || src.contains("watchdog") || src.contains("otomatik test") {
        return "connection";
    }
    "other"
}

fn format_log_line(entry: &LogEntry) -> String {
    let lvl = entry.level.to_uppercase();
    let msg = sanitize_private_text(&entry.message);
    format!("[{}] [{}] [{}] {}", entry.timestamp, lvl, entry.source, msg)
}

pub fn build_diagnostics_summary_lines(
    status: &AppStatus,
    diagnostics: &DiagnosticsReport,
) -> Vec<String> {
    let mut lines = Vec::new();
    for check in &diagnostics.checks {
        let icon = match check.status.as_str() {
            "ok" => "OK",
            "warn" => "UYARI",
            _ => "HATA",
        };
        lines.push(format!(
            "[{}] {}: {}",
            icon,
            check.title,
            sanitize_private_text(&check.summary)
        ));
    }
    if !diagnostics.detected_antivirus.is_empty() {
        lines.push(format!(
            "Algılanan Güvenlik Yazılımları: {}",
            diagnostics.detected_antivirus.join(", ")
        ));
    }
    lines.push(format!(
        "Servis Durumu: {} (WinDivert: {}, WinDivert14: {})",
        status.service.state_text,
        if status.service.windivert_running {
            "Aktif"
        } else {
            "Pasif"
        },
        if status.service.windivert14_running {
            "Aktif"
        } else {
            "Pasif"
        }
    ));
    if status.watchdog_restarts > 0 {
        lines.push(format!("Watchdog Kurtarma Sayısı: {}", status.watchdog_restarts));
    }
    lines
}

pub fn generate_suggestion(
    status: &AppStatus,
    settings: &AppSettings,
    diagnostics: &DiagnosticsReport,
    logs: &[LogEntry],
    profiles: &[Profile],
    forced_category: Option<&str>,
) -> BugReportSuggestion {
    let profile_label = profiles
        .iter()
        .find(|p| p.id == settings.selected_profile_id)
        .map(|p| p.short_label.as_str())
        .unwrap_or(&settings.selected_profile_id);

    let mode_label = if settings.run_mode == "service" {
        "Windows Servisi"
    } else {
        "Anlık Mod"
    };

    let error_logs: Vec<&LogEntry> = logs
        .iter()
        .filter(|l| l.level == "error" || l.level == "warn")
        .collect();
    let latest_error = logs.iter().rev().find(|l| l.level == "error");
    let latest_warn = logs.iter().rev().find(|l| l.level == "warn");

    let diag_problem = diagnostics
        .checks
        .iter()
        .find(|c| c.status == "error")
        .or_else(|| diagnostics.checks.iter().find(|c| c.status == "warn"));

    // Detect primary system issue automatically
    let (detected_cat, auto_detected, detected_summary, raw_title_body, detected_detail) =
        if diagnostics.kaspersky_detected {
            (
                "driver",
                true,
                "Sistem tanısında Kaspersky / WinDivert çakışması tespit edildi.".to_string(),
                "Kaspersky antivirüs WinDivert sürücüsünü engelliyor".to_string(),
                format!(
                    "Sistem tanısı Kaspersky tespit etti ({}). WinDivert ağ filtresi düzgün çalışmıyor.",
                    diagnostics.detected_antivirus.join(", ")
                ),
            )
        } else if !status.is_admin {
            (
                "permission",
                true,
                "Uygulama şu an Yönetici yetkisi (UAC) olmadan çalışıyor.".to_string(),
                "Yönetici yetkisi (UAC) eksikliği nedeniyle işlem başlatılamıyor".to_string(),
                "peepDPI standart kullanıcı yetkisiyle çalışıyor; WinDivert sürücüsü veya Windows servisi başlatılamıyor.".to_string(),
            )
        } else if !status.binaries_ok {
            (
                "driver",
                true,
                "Çekirdek GoodbyeDPI veya WinDivert dosyaları eksik / antivirüs tarafından karantinaya alınmış.".to_string(),
                "GoodbyeDPI veya WinDivert çekirdek dosyaları bulunamıyor".to_string(),
                "Çekirdek klasöründeki `goodbyedpi.exe`, `WinDivert.dll` veya `.sys` dosyalarından biri eksik.".to_string(),
            )
        } else if let Some(err) = latest_error {
            let cat = infer_category_from_log(err);
            let clean_msg = sanitize_private_text(&err.message);
            (
                cat,
                true,
                format!("Son hata kaydı algılandı ([{}] {}).", err.source, truncate_chars(&clean_msg, 90)),
                truncate_chars(&clean_msg, 68),
                format!(
                    "Otomatik algılanan son hata ({} · {}):\n> {}",
                    err.timestamp, err.source, clean_msg
                ),
            )
        } else if status.watchdog_restarts > 0 {
            (
                "connection",
                true,
                format!(
                    "Watchdog bu oturumda motoru {} kez yeniden başlatmak zorunda kaldı.",
                    status.watchdog_restarts
                ),
                format!(
                    "{} profilinde motor beklenmedik şekilde kapanıyor ({} kurtarma)",
                    profile_label, status.watchdog_restarts
                ),
                format!(
                    "Anlık Mod çalışırken GoodbyeDPI motoru beklenmedik şekilde sonlandı ve Watchdog tarafından {} kez yeniden başlatıldı.",
                    status.watchdog_restarts
                ),
            )
        } else if let Some(chk) = diag_problem {
            let cat = match chk.id.as_str() {
                "processes" | "service" => "service",
                "admin" => "permission",
                "binaries" | "antivirus" | "kaspersky" => "driver",
                _ => "connection",
            };
            let clean_sum = sanitize_private_text(&chk.summary);
            let clean_det = sanitize_private_text(&chk.detail);
            (
                cat,
                true,
                format!("Sistem tanısında uyarı bulundu: {} — {}", chk.title, clean_sum),
                truncate_chars(&format!("{}: {}", chk.title, clean_sum), 68),
                format!("Sistem tanısı bulgusu ({}): {}", chk.title, clean_det),
            )
        } else if let Some(warn) = latest_warn {
            let cat = infer_category_from_log(warn);
            let clean_msg = sanitize_private_text(&warn.message);
            (
                cat,
                true,
                format!("Son uyarı kaydı algılandı ([{}] {}).", warn.source, truncate_chars(&clean_msg, 90)),
                truncate_chars(&clean_msg, 68),
                format!(
                    "Otomatik algılanan son uyarı ({} · {}):\n> {}",
                    warn.timestamp, warn.source, clean_msg
                ),
            )
        } else {
            (
                "connection",
                false,
                "Sistemde aktif bir hata kaydı algılanmadı; kategoriye göre başlık ve açıklama şablonu hazırlandı.".to_string(),
                format!("{} profili ile bağlantı / erişim sorunu", profile_label),
                format!(
                    "{} profilini {} üzerinde kullanırken yaşadığım sorun:",
                    profile_label, mode_label
                ),
            )
        };

    let final_category = forced_category
        .map(normalize_category)
        .unwrap_or(detected_cat);

    let (suggested_title, context_detail) = if forced_category.is_some()
        && final_category != detected_cat
    {
        let title_body = match final_category {
            "connection" => format!("{} profili ile bağlantı kurulamıyor", profile_label),
            "service" => format!("Windows Servisi ({}) başlatma/yönetim sorunu", status.service.state_text),
            "dns" => format!("DNS yönlendirme ({}) veya adaptör DNS sorunu", settings.dns_preset_id),
            "driver" => "WinDivert sürücüsü veya antivirüs çakışması".to_string(),
            "updater" => format!("v{} uygulama içi güncelleme sorunu", CURRENT_VERSION),
            "permission" => "Yönetici yetkisi (UAC) veya başlangıç görevi sorunu".to_string(),
            "ui" => "Arayüz veya sistem tepsisi görünüm/davranış sorunu".to_string(),
            _ => "Uygulamada karşılaşılan beklenmedik durum".to_string(),
        };
        let detail = match final_category {
            "connection" => format!(
                "{} profili ({}) kullanılırken hedef sitelere erişimde sorun yaşanıyor.",
                profile_label, mode_label
            ),
            "service" => format!(
                "GoodbyeDPI Windows servisi durumu: {}. Servis kurulumu, başlatma veya temizleme sırasında sorun oluştu.",
                status.service.state_text
            ),
            "dns" => format!(
                "Aktif dahili DNS ayarı `{}` kullanılırken DNS çözümleme veya adaptör DNS ataması başarısız oluyor.",
                settings.dns_preset_id
            ),
            "driver" => "WinDivert sürücüsü yüklenirken veya güvenlik yazılımı açıkken trafik engelleniyor.".to_string(),
            "updater" => format!(
                "peepDPI v{} sürümünde güncelleme kontrolü, SHA-256 doğrulama veya yeniden başlatma sırasında hata oluştu.",
                CURRENT_VERSION
            ),
            "permission" => "Yönetici izni (UAC) veya UAC'siz başlangıç görevi yapılandırılırken sorun yaşandı.".to_string(),
            "ui" => "Uygulama penceresi, tema veya sistem tepsisi menüsünde beklenmedik bir davranış oluştu.".to_string(),
            _ => "Aşağıda detaylarını belirttiğim sorunla karşılaştım.".to_string(),
        };
        (
            format!("{} {}", category_prefix(final_category), title_body),
            detail,
        )
    } else {
        (
            format!("{} {}", category_prefix(final_category), raw_title_body),
            detected_detail,
        )
    };

    let blacklist_note = if settings.blacklist_enabled {
        format!("Açık ({} domain)", settings.blacklist_domains.len())
    } else {
        "Kapalı (Tüm trafik)".to_string()
    };

    let suggested_description = format!(
        "{context_detail}\n\n\
        **Aktif Yapılandırma:**\n\
        - Çalışma Modu: {mode_label}\n\
        - Seçili Profil: {profile_label}\n\
        - Dahili DNS: {dns}\n\
        - Blacklist: {blacklist_note}\n\n\
        **Sorunu Yeniden Üretme Adımları:**\n\
        1. \n\
        2. \n\n\
        **Beklenen Davranış:**\n\
        ",
        dns = settings.dns_preset_id,
    );

    let diagnostics_summary_lines = build_diagnostics_summary_lines(status, diagnostics);

    let error_log_preview: Vec<String> = error_logs
        .iter()
        .rev()
        .take(25)
        .rev()
        .map(|l| format_log_line(l))
        .collect();

    let recent_log_preview: Vec<String> = logs
        .iter()
        .rev()
        .take(30)
        .rev()
        .map(format_log_line)
        .collect();

    BugReportSuggestion {
        category: final_category.to_string(),
        auto_detected,
        detected_issue_summary: detected_summary,
        suggested_title,
        suggested_description,
        error_log_count: error_logs.len(),
        total_log_count: logs.len(),
        diagnostics_summary_lines,
        error_log_preview,
        recent_log_preview,
    }
}

pub fn compute_report_signature(version: &str, category: &str, arch: &str, report_id: &str) -> String {
    let payload = format!("peepdpi-issue-guard-v1|{version}|{category}|{arch}|{report_id}");
    let mut hasher = Sha256::new();
    hasher.update(payload.as_bytes());
    let digest = hasher.finalize();
    let hex: String = digest.iter().map(|b| format!("{b:02x}")).collect();
    hex[..16].to_string()
}

fn generate_report_id() -> String {
    let nanos = Utc::now().timestamp_nanos_opt().unwrap_or(0) as u64;
    let pid = std::process::id() as u64;
    let mixed = nanos ^ (pid.wrapping_mul(0x9E37_79B9_7F4A_7C15));
    format!("{:012x}", mixed & 0xFFFF_FFFF_FFFF)
}

pub fn percent_encode(input: &str) -> String {
    let mut out = String::with_capacity(input.len() * 2);
    for &b in input.as_bytes() {
        let unreserved = b.is_ascii_alphanumeric() || matches!(b, b'-' | b'_' | b'.' | b'~');
        if unreserved {
            out.push(b as char);
        } else {
            out.push_str(&format!("%{b:02X}"));
        }
    }
    out
}

pub fn build_bug_report(
    submission: &BugReportSubmission,
    status: &AppStatus,
    settings: &AppSettings,
    diagnostics: &DiagnosticsReport,
    logs: &[LogEntry],
    profiles: &[Profile],
) -> Result<BugReportBuildResult, String> {
    let title = submission.title.trim();
    if title.is_empty() {
        return Err("Hata raporu başlığı boş olamaz.".into());
    }
    let description = submission.description.trim();
    if description.is_empty() {
        return Err("Hata raporu açıklaması boş olamaz.".into());
    }

    let category = normalize_category(&submission.category);
    let arch = if status.arch == "x86" { "x86" } else { "x86_64" };
    let report_id = generate_report_id();
    let sig = compute_report_signature(CURRENT_VERSION, category, arch, &report_id);

    let profile_label = profiles
        .iter()
        .find(|p| p.id == settings.selected_profile_id)
        .map(|p| p.short_label.as_str())
        .unwrap_or(&settings.selected_profile_id);

    let mode_label = if settings.run_mode == "service" {
        "Windows Servisi"
    } else {
        "Anlık Mod"
    };

    let blacklist_label = if settings.blacklist_enabled {
        format!("Açık ({} domain)", settings.blacklist_domains.len())
    } else {
        "Kapalı".to_string()
    };

    let clean_desc = sanitize_private_text(description);

    let mut base_sections = format!(
        "### Hata Açıklaması\n\
        {clean_desc}\n\n\
        ### Uygulama Bilgileri\n\
        - **peepDPI Sürümü:** `v{CURRENT_VERSION}`\n\
        - **Mimari:** `{arch}`\n\
        - **Kategori:** `{cat_label}` (`{category}`)\n\
        - **Çalışma Modu:** `{mode_label}` · **Profil:** `{profile_label}`\n\
        - **Dahili DNS:** `{dns}` · **Blacklist:** `{blacklist_label}`\n\
        - **Yetki:** `{perm}`\n",
        cat_label = category_label_tr(category),
        dns = settings.dns_preset_id,
        perm = if status.is_admin {
            "Yönetici"
        } else {
            "Standart Kullanıcı"
        },
    );

    if submission.include_diagnostics {
        let diag_lines = build_diagnostics_summary_lines(status, diagnostics);
        if !diag_lines.is_empty() {
            base_sections.push_str("\n### Sistem Tanı Özeti (İsteğe Bağlı)\n");
            for line in diag_lines {
                base_sections.push_str(&format!("- {line}\n"));
            }
        }
    }

    let selected_log_lines: Vec<String> = if submission.include_logs {
        if submission.logs_scope == "all" {
            logs.iter()
                .rev()
                .take(30)
                .rev()
                .map(format_log_line)
                .collect()
        } else {
            let mut lines: Vec<String> = logs
                .iter()
                .rev()
                .filter(|l| l.level == "error" || l.level == "warn")
                .take(25)
                .map(format_log_line)
                .collect();
            lines.reverse();
            lines
        }
    } else {
        Vec::new()
    };

    let footer = format!(
        "\n<!-- peepdpi-app-report:v1 | version={CURRENT_VERSION} | category={category} | arch={arch} | id={report_id} | sig={sig} -->"
    );

    let assemble = |log_slice: &[String], note_trimmed: bool| -> String {
        let mut body = base_sections.clone();
        if submission.include_logs {
            body.push_str("\n### Hata Logları (İsteğe Bağlı · Kullanıcı Yolları Maskelenmiştir)\n");
            if log_slice.is_empty() {
                body.push_str("_Seçili kapsamda log kaydı bulunmadı._\n");
            } else {
                if note_trimmed {
                    body.push_str("_(URL uzunluk sınırı nedeniyle yalnızca en güncel satırlar eklendi.)_\n");
                }
                body.push_str("```text\n");
                for line in log_slice {
                    body.push_str(line);
                    body.push('\n');
                }
                body.push_str("```\n");
            }
        }
        body.push_str(&footer);
        body
    };

    let full_markdown = assemble(&selected_log_lines, false);
    let url_prefix = format!(
        "{REPO_URL}/issues/new?template=app-report.md&title={}&body=",
        percent_encode(title)
    );

    let mut url_body = full_markdown.clone();
    let mut truncated = false;

    if url_prefix.len() + percent_encode(&url_body).len() > MAX_URL_LENGTH {
        truncated = true;
        // Progressively trim oldest log lines while keeping the newest entries and verification footer
        let mut keep = selected_log_lines.len();
        while keep > 0 {
            keep = keep.saturating_sub(2);
            let start = selected_log_lines.len().saturating_sub(keep);
            let candidate = assemble(&selected_log_lines[start..], true);
            if url_prefix.len() + percent_encode(&candidate).len() <= MAX_URL_LENGTH {
                url_body = candidate;
                break;
            }
        }
        if url_prefix.len() + percent_encode(&url_body).len() > MAX_URL_LENGTH {
            // Even without logs, description itself is very long; trim description safely
            let max_desc = 1200;
            let short_desc = truncate_chars(&clean_desc, max_desc);
            let fallback_body = format!(
                "### Hata Açıklaması\n{short_desc}\n\n_(Açıklama URL sınırı nedeniyle kısaltıldı; tam metni uygulamadan kopyalayabilirsiniz.)_\n\n### Uygulama Bilgileri\n- **peepDPI Sürümü:** `v{CURRENT_VERSION}`\n- **Mimari:** `{arch}`\n- **Kategori:** `{}` (`{category}`)\n{footer}",
                category_label_tr(category)
            );
            url_body = fallback_body;
        }
    }

    let issue_url = format!("{url_prefix}{}", percent_encode(&url_body));

    Ok(BugReportBuildResult {
        issue_url,
        markdown_body: full_markdown,
        truncated_for_url: truncated,
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::models::{DiagnosticCheck, ServiceStatus};

    #[test]
    fn test_sanitize_private_text() {
        let raw = r"Hata: C:\Users\Emir Can\AppData\Roaming\peepDPI\settings.json ve D:/users/Ali/test.log";
        let clean = sanitize_private_text(raw);
        assert_eq!(
            clean,
            r"Hata: C:\Users\<USER>\AppData\Roaming\peepDPI\settings.json ve D:/Users/<USER>/test.log"
        );
    }

    #[test]
    fn test_signature_consistency_and_format() {
        let sig = compute_report_signature("1.0.2", "connection", "x86_64", "a1b2c3d4e5f6");
        assert_eq!(sig.len(), 16);
        assert!(sig.chars().all(|c| matches!(c, '0'..='9' | 'a'..='f')));
        // Deterministic
        assert_eq!(
            sig,
            compute_report_signature("1.0.2", "connection", "x86_64", "a1b2c3d4e5f6")
        );
    }

    #[test]
    fn test_percent_encode_turkish() {
        assert_eq!(percent_encode("A B"), "A%20B");
        assert_eq!(percent_encode("Ş"), "%C5%9E");
    }

    #[test]
    fn test_url_truncation_keeps_verification_footer() {
        let status = AppStatus {
            is_admin: true,
            arch: "x86_64".into(),
            instant_running: false,
            instant_pid: None,
            active_profile_id: None,
            active_command: None,
            started_at: None,
            service: ServiceStatus::default(),
            binary_dir: None,
            binaries_ok: true,
            testing: false,
            autostart_enabled: false,
            watchdog_restarts: 0,
            hotkey_registered: false,
            hotkey_shortcut: "Ctrl+Alt+P".into(),
            hotkey_error: None,
            is_store_build: false,
            edition: "turkey".into(),
        };
        let settings = AppSettings::default();
        let diag = DiagnosticsReport {
            checked_at: "12:00:00".into(),
            checks: vec![DiagnosticCheck {
                id: "admin".into(),
                title: "Yönetici Yetkisi".into(),
                status: "ok".into(),
                summary: "Aktif".into(),
                detail: "OK".into(),
                action_hint: None,
            }],
            detected_antivirus: vec![],
            kaspersky_detected: false,
            windivert_processes: vec![],
            binary_dir: None,
        };
        let huge_logs: Vec<LogEntry> = (0..40)
            .map(|i| LogEntry {
                id: i,
                timestamp: "12:00:00".into(),
                level: "error".into(),
                source: "Anlık Mod".into(),
                message: format!("Uzun hata satiri #{i}: {}", "X".repeat(250)),
            })
            .collect();

        let sub = BugReportSubmission {
            category: "connection".into(),
            title: "[Bağlantı] Test raporu".into(),
            description: "Kısa açıklama".into(),
            include_diagnostics: true,
            include_logs: true,
            logs_scope: "errors".into(),
        };

        let res = build_bug_report(&sub, &status, &settings, &diag, &huge_logs, &[]).unwrap();
        assert!(res.truncated_for_url);
        assert!(res.issue_url.len() <= MAX_URL_LENGTH);
        assert!(res.issue_url.contains("peepdpi-app-report%3Av1"));
        assert!(res.markdown_body.contains("<!-- peepdpi-app-report:v1 |"));
    }
}
