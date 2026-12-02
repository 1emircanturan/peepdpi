use crate::models::{AppSettings, CustomDnsConfig, DnsPreset, Profile};
use std::fs;
use std::path::PathBuf;

pub fn get_builtin_profiles() -> Vec<Profile> {
    vec![
        Profile {
            id: "turkey_default".into(),
            name: "Standart Türkiye (DNS Yönlendirmeli)".into(),
            short_label: "Standart TR".into(),
            description: "Çoğu Türkiye ISS'si için önerilen varsayılan yöntem. Dahili DNS yönlendirme içerir, Windows DNS ayarı gerektirmez.".into(),
            base_args: vec!["-5".into(), "--set-ttl".into(), "5".into()],
            uses_dns_redir: true,
            has_ttl: true,
            is_aggressive: false,
            recommended: true,
            tags: vec!["Önerilen".into(), "Dahili DNS".into(), "TTL 5".into()],
            note: "Orijinal dosya: turkey_dnsredir.cmd".into(),
        },
        Profile {
            id: "superonline_alt1".into(),
            name: "Alternatif 1 — Superonline (TTL 3)".into(),
            short_label: "Alt. 1 (SO)".into(),
            description: "Superonline Fiber için TTL 3 kullanan ilk alternatif. Dahili DNS içermez, Adaptör DNS sekmesinden DNS tanımlamanız önerilir.".into(),
            base_args: vec!["--set-ttl".into(), "3".into()],
            uses_dns_redir: false,
            has_ttl: true,
            is_aggressive: false,
            recommended: false,
            tags: vec!["Superonline".into(), "Manuel DNS".into(), "TTL 3".into()],
            note: "Orijinal dosya: turkey_dnsredir_alternative_superonline.cmd".into(),
        },
        Profile {
            id: "superonline_alt2".into(),
            name: "Alternatif 2 — Superonline (TTL Yok)".into(),
            short_label: "Alt. 2 (SO)".into(),
            description: "TTL ayarı yüzünden bazı siteler yavaş açılıyorsa veya açılmıyorsa önerilir. Manuel Windows DNS gerektirir.".into(),
            base_args: vec!["-5".into()],
            uses_dns_redir: false,
            has_ttl: false,
            is_aggressive: false,
            recommended: false,
            tags: vec!["Superonline".into(), "Manuel DNS".into(), "TTL Yok".into()],
            note: "Orijinal dosya: turkey_dnsredir_alternative2_superonline.cmd".into(),
        },
        Profile {
            id: "superonline_alt3".into(),
            name: "Alternatif 3 — Superonline (TTL 3 + DNS)".into(),
            short_label: "Alt. 3 (SO)".into(),
            description: "Alternatif 1'in dahili DNS yönlendirmeli sürümü. Windows ayarlarından ayrıca DNS değiştirmenize gerek yoktur.".into(),
            base_args: vec!["--set-ttl".into(), "3".into()],
            uses_dns_redir: true,
            has_ttl: true,
            is_aggressive: false,
            recommended: false,
            tags: vec!["Superonline".into(), "Dahili DNS".into(), "TTL 3".into()],
            note: "Orijinal dosya: turkey_dnsredir_alternative3_superonline.cmd".into(),
        },
        Profile {
            id: "superonline_alt4".into(),
            name: "Alternatif 4 — Superonline (TTL Yok + DNS)".into(),
            short_label: "Alt. 4 (SO)".into(),
            description: "TTL kaynaklı site yavaşlıklarını önler ve dahili DNS yönlendirmesi sunar. Çoğu Superonline kullanıcısı için dengeli seçenektir.".into(),
            base_args: vec!["-5".into()],
            uses_dns_redir: true,
            has_ttl: false,
            is_aggressive: false,
            recommended: false,
            tags: vec!["Superonline".into(), "Dahili DNS".into(), "TTL Yok".into()],
            note: "Orijinal dosya: turkey_dnsredir_alternative4_superonline.cmd".into(),
        },
        Profile {
            id: "superonline_alt5".into(),
            name: "Alternatif 5 — Agresif Mod (-9 + DNS)".into(),
            short_label: "Alt. 5 (-9)".into(),
            description: "Daha agresif DPI atlatma (-9) ile dahili DNS yönlendirmesini birleştirir. Diğer yöntemler sonuç vermezse deneyin.".into(),
            base_args: vec!["-9".into()],
            uses_dns_redir: true,
            has_ttl: false,
            is_aggressive: true,
            recommended: false,
            tags: vec!["Superonline".into(), "Dahili DNS".into(), "Agresif -9".into()],
            note: "Orijinal dosya: turkey_dnsredir_alternative5_superonline.cmd".into(),
        },
        Profile {
            id: "superonline_alt6".into(),
            name: "Alternatif 6 — Agresif Mod (-9)".into(),
            short_label: "Alt. 6 (-9)".into(),
            description: "Agresif DPI atlatma (-9) uygular, dahili DNS yönlendirme içermez. Adaptör DNS sekmesinden sistem DNS'inizi ayarlamanız önerilir.".into(),
            base_args: vec!["-9".into()],
            uses_dns_redir: false,
            has_ttl: false,
            is_aggressive: true,
            recommended: false,
            tags: vec!["Superonline".into(), "Manuel DNS".into(), "Agresif -9".into()],
            note: "Orijinal dosya: turkey_dnsredir_alternative6_superonline.cmd".into(),
        },
    ]
}

pub fn get_dns_presets() -> Vec<DnsPreset> {
    vec![
        DnsPreset {
            id: "yandex".into(),
            name: "Yandex DNS (Port 1253)".into(),
            ipv4: "77.88.8.8".into(),
            ipv4_port: 1253,
            ipv6: "2a02:6b8::feed:0ff".into(),
            ipv6_port: 1253,
            note: "Türkiye ISS'lerinin 53. port DNS zorlamasını aşmak için orijinal varsayılan (Port 1253).".into(),
        },
        DnsPreset {
            id: "cloudflare".into(),
            name: "Cloudflare DNS".into(),
            ipv4: "1.1.1.1".into(),
            ipv4_port: 53,
            ipv6: "2606:4700:4700::1111".into(),
            ipv6_port: 53,
            note: "Yüksek hız ve gizlilik odaklı DNS (Port 53).".into(),
        },
        DnsPreset {
            id: "google".into(),
            name: "Google Public DNS".into(),
            ipv4: "8.8.8.8".into(),
            ipv4_port: 53,
            ipv6: "2001:4860:4860::8888".into(),
            ipv6_port: 53,
            note: "Google genel DNS sunucuları (Port 53).".into(),
        },
        DnsPreset {
            id: "adguard".into(),
            name: "AdGuard DNS".into(),
            ipv4: "94.140.14.14".into(),
            ipv4_port: 53,
            ipv6: "2a10:50c0::ad1:ff".into(),
            ipv6_port: 53,
            note: "Reklam ve izleyici engelleme destekli DNS (Port 53).".into(),
        },
        DnsPreset {
            id: "custom".into(),
            name: "Özel DNS".into(),
            ipv4: "77.88.8.8".into(),
            ipv4_port: 1253,
            ipv6: "".into(),
            ipv6_port: 1253,
            note: "Kendi IPv4/IPv6 adresinizi ve portunuzu belirleyin.".into(),
        },
    ]
}

pub fn find_profile(profile_id: &str) -> Option<Profile> {
    get_builtin_profiles()
        .into_iter()
        .find(|p| p.id == profile_id)
}

pub fn resolve_dns_config(dns_preset_id: &str, custom: &CustomDnsConfig) -> CustomDnsConfig {
    if dns_preset_id == "custom" {
        return custom.clone();
    }
    if let Some(preset) = get_dns_presets().into_iter().find(|d| d.id == dns_preset_id) {
        CustomDnsConfig {
            ipv4: preset.ipv4,
            ipv4_port: preset.ipv4_port,
            ipv6: preset.ipv6,
            ipv6_port: preset.ipv6_port,
        }
    } else {
        CustomDnsConfig::default()
    }
}

pub fn build_profile_args(
    profile: &Profile,
    dns_preset_id: &str,
    custom_dns: &CustomDnsConfig,
    force_dns_redir: Option<bool>,
) -> Vec<String> {
    let mut args = profile.base_args.clone();
    let should_use_dns = force_dns_redir.unwrap_or(profile.uses_dns_redir);

    if should_use_dns {
        let dns = resolve_dns_config(dns_preset_id, custom_dns);
        let ipv4 = dns.ipv4.trim();
        if !ipv4.is_empty() {
            args.push("--dns-addr".into());
            args.push(ipv4.to_string());
            if dns.ipv4_port > 0 {
                args.push("--dns-port".into());
                args.push(dns.ipv4_port.to_string());
            }
        }
        let ipv6 = dns.ipv6.trim();
        if !ipv6.is_empty() {
            args.push("--dnsv6-addr".into());
            args.push(ipv6.to_string());
            if dns.ipv6_port > 0 {
                args.push("--dnsv6-port".into());
                args.push(dns.ipv6_port.to_string());
            }
        }
    }

    args
}

pub fn settings_file_path() -> PathBuf {
    let base = std::env::var("APPDATA")
        .map(PathBuf::from)
        .unwrap_or_else(|_| std::env::temp_dir());
    base.join("peepDPI").join("settings.json")
}

pub fn load_settings() -> AppSettings {
    let path = settings_file_path();
    if let Ok(content) = fs::read_to_string(&path) {
        if let Ok(parsed) = serde_json::from_str::<AppSettings>(&content) {
            return parsed;
        }
    }
    AppSettings::default()
}

pub fn save_settings(settings: &AppSettings) -> Result<(), String> {
    let path = settings_file_path();
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|e| format!("Ayar klasörü oluşturulamadı: {e}"))?;
    }
    let json = serde_json::to_string_pretty(settings)
        .map_err(|e| format!("Ayarlar serileştirilemedi: {e}"))?;
    fs::write(&path, json).map_err(|e| format!("Ayarlar kaydedilemedi: {e}"))?;
    Ok(())
}
