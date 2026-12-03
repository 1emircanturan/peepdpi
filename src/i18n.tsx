import { createContext, useContext, type ReactNode } from "react";
import type {
  DefenderExclusionStatus,
  DiagnosticsReport,
  DnsPreset,
  DohStatus,
  EmergencyRecoveryReport,
  LanguageMode,
  Profile,
} from "./types";

export type ResolvedLang = "tr" | "en";

interface I18nContextValue {
  lang: ResolvedLang;
  isEn: boolean;
  tr: (turkish: string, english: string) => string;
}

const I18nContext = createContext<I18nContextValue>({
  lang: "tr",
  isEn: false,
  tr: (turkish) => turkish,
});

export function resolveLanguage(
  mode: LanguageMode | string | undefined,
  edition: "turkey" | "global" = "turkey"
): ResolvedLang {
  if (mode === "tr") return "tr";
  if (mode === "en") return "en";
  if (edition === "global") return "en";
  try {
    const nav = (navigator.language || "").toLowerCase();
    return nav.startsWith("tr") ? "tr" : "en";
  } catch {
    return "tr";
  }
}

export function LanguageProvider({
  lang,
  children,
}: {
  lang: ResolvedLang;
  children: ReactNode;
}) {
  const isEn = lang === "en";
  const tr = (turkish: string, english: string) => (isEn ? english : turkish);
  return (
    <I18nContext.Provider value={{ lang, isEn, tr }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}

const TURKEY_PROFILE_EN: Record<
  string,
  { name: string; shortLabel: string; description: string; tags: string[] }
> = {
  turkey_default: {
    name: "Standard Turkey (Built-in DNS Redir)",
    shortLabel: "Standard TR",
    description:
      "Recommended default preset for most Turkish ISPs. Includes built-in DNS redirection (Yandex Port 1253), no manual Windows DNS change required.",
    tags: ["Recommended", "Built-in DNS", "TTL 5"],
  },
  superonline_alt1: {
    name: "Alternative 1 — Superonline (TTL 3)",
    shortLabel: "Alt. 1 (SO)",
    description:
      "First alternative using TTL 3 for Superonline Fiber. Does not redirect DNS internally; set custom DNS under Adapter DNS.",
    tags: ["Superonline", "Manual DNS", "TTL 3"],
  },
  superonline_alt2: {
    name: "Alternative 2 — Superonline (No TTL)",
    shortLabel: "Alt. 2 (SO)",
    description:
      "Recommended if TTL causes slowdowns on specific sites. Requires manual Windows DNS or Windows 11 DoH.",
    tags: ["Superonline", "Manual DNS", "No TTL"],
  },
  superonline_alt3: {
    name: "Alternative 3 — Superonline (TTL 3 + DNS)",
    shortLabel: "Alt. 3 (SO)",
    description:
      "Built-in DNS redirection edition of Alternative 1. No manual Windows DNS configuration needed.",
    tags: ["Superonline", "Built-in DNS", "TTL 3"],
  },
  superonline_alt4: {
    name: "Alternative 4 — Superonline (No TTL + DNS)",
    shortLabel: "Alt. 4 (SO)",
    description:
      "Avoids TTL-related site slowdowns while providing built-in DNS redirection. Balanced top pick for Superonline Fiber.",
    tags: ["Superonline", "Built-in DNS", "No TTL"],
  },
  superonline_alt5: {
    name: "Alternative 5 — Aggressive (-9 + DNS)",
    shortLabel: "Alt. 5 (-9)",
    description:
      "Combines aggressive DPI bypass (-9) with built-in DNS redirection. Try this if other profiles fail.",
    tags: ["Superonline", "Built-in DNS", "Aggressive -9"],
  },
  superonline_alt6: {
    name: "Alternative 6 — Aggressive (-9)",
    shortLabel: "Alt. 6 (-9)",
    description:
      "Aggressive DPI bypass (-9) without internal DNS redirection. Pair with Adapter DNS or Windows 11 DoH.",
    tags: ["Superonline", "Manual DNS", "Aggressive -9"],
  },
};

const GLOBAL_PROFILE_TR: Record<
  string,
  { name: string; shortLabel: string; description: string; tags: string[] }
> = {
  global_default: {
    name: "Global Standart (-9 + Dahili DNS)",
    shortLabel: "Global (-9)",
    description:
      "Dünya genelindeki çoğu İSS için önerilen evrensel DPI atlatma (-9) ve dahili DNS yönlendirme profili.",
    tags: ["Önerilen", "Dahili DNS", "Mod -9"],
  },
  global_nodns: {
    name: "Global Standart (-9, Sistem DNS)",
    shortLabel: "Global DNS'siz",
    description:
      "Dahili DNS yönlendirme olmadan evrensel -9 modu. Windows 11 Şifreli DNS (DoH) ile ideal uyum sağlar.",
    tags: ["Sistem DNS", "DoH Uyumlu", "Mod -9"],
  },
  global_balanced: {
    name: "Dengeli Mod (-5 + Dahili DNS)",
    shortLabel: "Dengeli (-5)",
    description:
      "Dengeli paket parçalama (-5) ve dahili DNS yönlendirmesi. -9 bazı sitelerde yavaşlık yaparsa deneyin.",
    tags: ["Dengeli", "Dahili DNS", "Mod -5"],
  },
  global_sni_frag: {
    name: "SNI Parçalama (-e 2 --native-frag + DNS)",
    shortLabel: "SNI Parçala",
    description:
      "Katı TLS/SNI incelemesi yapan İSS'ler için HTTPS ClientHello paketini 2. baytta yerel olarak böler.",
    tags: ["SNI Bölme", "Native Frag", "Dahili DNS"],
  },
  global_wrong_checksum: {
    name: "Sahte Paket / Yanlış Checksum (-9 --wrong-checksum)",
    shortLabel: "Checksum (-9)",
    description:
      "Standart parçalamayı aşan katı durumlu DPI cihazları için geçersiz TCP sağlama toplamlı sahte paketler gönderir.",
    tags: ["Agresif", "Wrong Checksum", "Dahili DNS"],
  },
  global_ttl5: {
    name: "TTL Sınırlandırma (-5 --set-ttl 5 + DNS)",
    shortLabel: "TTL 5 (-5)",
    description:
      "Sınırlı atlama sayılı sahte paket (TTL 5) ile -5 parçalamayı ve dahili DNS yönlendirmesini birleştirir.",
    tags: ["TTL 5", "Dahili DNS", "Mod -5"],
  },
  global_minimal: {
    name: "Güvenli Minimal (-1, Sistem DNS)",
    shortLabel: "Minimal (-1)",
    description:
      "Oyun ve banka sitelerine en az etki eden en hafif uyumluluk modu (-1).",
    tags: ["Minimal", "Sistem DNS", "Mod -1"],
  },
};

export function localizeProfile(profile: Profile, lang: ResolvedLang): Profile {
  if (profile.isCustom) {
    const tagMapEn: Record<string, string> = {
      "Özel Profil": "Custom Profile",
      "Dahili DNS": "Built-in DNS",
      "Manuel DNS": "Manual DNS",
    };
    const tagMapTr: Record<string, string> = {
      "Custom Profile": "Özel Profil",
      "Built-in DNS": "Dahili DNS",
      "Manual DNS": "Manuel DNS",
    };
    const map = lang === "en" ? tagMapEn : tagMapTr;
    return {
      ...profile,
      tags: profile.tags.map((t) => map[t] ?? t),
    };
  }
  if (lang === "en" && TURKEY_PROFILE_EN[profile.id]) {
    return { ...profile, ...TURKEY_PROFILE_EN[profile.id] };
  }
  if (lang === "tr" && GLOBAL_PROFILE_TR[profile.id]) {
    return { ...profile, ...GLOBAL_PROFILE_TR[profile.id] };
  }
  return profile;
}

const DNS_PRESET_EN: Record<string, { name: string; note: string }> = {
  yandex: {
    name: "Yandex DNS (Default)",
    note: "Uses alternate port 1253 to bypass ISP port-53 DNS interception.",
  },
  cloudflare: {
    name: "Cloudflare DNS",
    note: "Low-latency global public DNS (1.1.1.1).",
  },
  google: {
    name: "Google DNS",
    note: "Standard Google Public DNS (8.8.8.8).",
  },
  adguard: {
    name: "AdGuard DNS",
    note: "DNS resolver with built-in ad and tracker blocking.",
  },
  custom: {
    name: "Custom DNS",
    note: "Enter your own custom IPv4/IPv6 DNS server address and port.",
  },
};

const DNS_PRESET_TR: Record<string, { name: string; note: string }> = {
  yandex: {
    name: "Yandex DNS (Varsayılan)",
    note: "Port 1253 ile İSS DNS engellerini aşmak için varsayılan önerilen sunucu.",
  },
  cloudflare: {
    name: "Cloudflare DNS",
    note: "Düşük gecikmeli küresel DNS (1.1.1.1).",
  },
  google: {
    name: "Google DNS",
    note: "Standart Google DNS (8.8.8.8).",
  },
  adguard: {
    name: "AdGuard DNS",
    note: "Reklam ve izleyici engellemeli DNS.",
  },
  custom: {
    name: "Özel DNS",
    note: "Kendi IPv4/IPv6 sunucu ve port bilginizi girebilirsiniz.",
  },
};

export function localizeDnsPreset(
  preset: DnsPreset,
  lang: ResolvedLang
): DnsPreset {
  const dict = lang === "en" ? DNS_PRESET_EN : DNS_PRESET_TR;
  const hit = dict[preset.id];
  return hit ? { ...preset, ...hit } : preset;
}

export function localizeServiceState(
  stateText: string | undefined,
  lang: ResolvedLang
): string {
  if (!stateText) return lang === "en" ? "Unknown" : "Bilinmiyor";
  if (lang === "tr") return stateText;
  const lower = stateText.toLowerCase();
  if (lower.includes("kurulu değil") || lower.includes("not installed")) {
    return "Not Installed";
  }
  if (lower.includes("çalışıyor") || lower.includes("running")) {
    return "Running";
  }
  if (lower.includes("durduruldu") || lower.includes("stopped")) {
    return "Stopped";
  }
  if (lower.includes("başlatılıyor") || lower.includes("starting")) {
    return "Starting";
  }
  if (lower.includes("durduruluyor") || lower.includes("stopping")) {
    return "Stopping";
  }
  return stateText;
}

export function localizeDohStatus(
  doh: DohStatus | null,
  lang: ResolvedLang
): DohStatus | null {
  if (!doh || lang === "tr") return doh;
  const tagMap: Record<string, string> = {
    "En Hızlı": "Fastest",
    "Güvenilir": "Reliable",
    "Reklam Engelli": "Ad-Blocking",
    "Güvenlik": "Security",
  };
  const note = doh.supported
    ? `Windows 11 native Encrypted DNS (DoH) supported (Build ${doh.osBuild}).`
    : `Windows 11 (Build 22000+) is required for native DoH (current build: ${doh.osBuild}).`;
  return {
    ...doh,
    note,
    providers: doh.providers.map((p) => ({
      ...p,
      tag: tagMap[p.tag] ?? p.tag,
    })),
  };
}

export function localizeDefenderStatus(
  def: DefenderExclusionStatus | null,
  lang: ResolvedLang
): DefenderExclusionStatus | null {
  if (!def || lang === "tr") return def;
  let detail = def.detail;
  if (!def.available) {
    detail =
      "Windows Defender PowerShell management is unavailable (a third-party antivirus may be active).";
  } else if (def.isExcluded) {
    detail =
      "peepDPI engine folder is registered in the Windows Defender exclusion list.";
  } else {
    detail =
      "peepDPI engine folder is not in the Windows Defender exclusion list.";
  }
  return { ...def, detail };
}

export function localizeDiagnostics(
  diag: DiagnosticsReport | null,
  lang: ResolvedLang
): DiagnosticsReport | null {
  if (!diag || lang === "tr") return diag;
  return {
    ...diag,
    checks: diag.checks.map((c) => {
      switch (c.id) {
        case "admin":
          return c.status === "ok"
            ? {
                ...c,
                title: "Administrator Privileges",
                summary: "Active (Admin)",
                detail:
                  "Sufficient elevation for WinDivert driver, adapter DNS, and Windows Service management.",
                actionHint: null,
              }
            : {
                ...c,
                title: "Administrator Privileges",
                summary: "Missing (Standard User)",
                detail:
                  "WinDivert packet capture and DNS configuration require Administrator privileges.",
                actionHint: "Use 'Restart as Administrator' below.",
              };
        case "binaries":
          return c.status === "ok"
            ? {
                ...c,
                title: "Core Engine Binaries",
                summary: "Verified",
                detail:
                  "goodbyedpi.exe, WinDivert.dll, and WinDivert64.sys verified.",
                actionHint: null,
              }
            : {
                ...c,
                title: "Core Engine Binaries",
                summary: "Missing or Blocked",
                detail:
                  "Some required GoodbyeDPI or WinDivert files are missing or quarantined by antivirus.",
                actionHint:
                  "Add the engine folder to Defender exclusions and reinstall if needed.",
              };
        case "kaspersky":
        case "antivirus":
          return c.status === "ok"
            ? {
                ...c,
                title: "Antivirus Compatibility",
                summary: "No Conflicts",
                detail:
                  "No Kaspersky or known WinDivert-blocking security driver detected.",
                actionHint: null,
              }
            : {
                ...c,
                title: "Antivirus Compatibility",
                summary:
                  c.status === "error"
                    ? "Kaspersky Detected"
                    : "Third-Party Antivirus Detected",
                detail:
                  c.status === "error"
                    ? "Kaspersky can block WinDivert packet manipulation even when paused."
                    : "Ensure the peepDPI engine directory is excluded if connections fail.",
                actionHint:
                  c.status === "error"
                    ? "Uninstall Kaspersky or switch to Windows Defender."
                    : "Add the engine path to your antivirus exclusion list.",
              };
        case "service":
        case "windivert":
          return {
            ...c,
            title:
              c.id === "service"
                ? "Windows Service Status"
                : "WinDivert Kernel Driver",
            summary:
              c.status === "ok"
                ? "Healthy"
                : c.status === "warn"
                ? "Active / Attention"
                : "Conflict",
          };
        default:
          return c;
      }
    }),
  };
}

export function localizeRecoveryReport(
  report: EmergencyRecoveryReport | null,
  lang: ResolvedLang
): EmergencyRecoveryReport | null {
  if (!report || lang === "tr") return report;
  const titles: Record<string, string> = {
    instant: "Stop Instant Mode",
    service: "Remove GoodbyeDPI Service",
    windivert: "Unload WinDivert Drivers",
    doh: "Disable DoH Overrides",
    adapter_dns: "Reset Active Adapter DNS to DHCP",
    flush_dns: "Flush Windows DNS Cache",
  };
  return {
    ...report,
    steps: report.steps.map((s) => ({
      ...s,
      title: titles[s.id] ?? s.title,
      detail: s.ok
        ? s.id === "flush_dns"
          ? "Windows DNS resolver cache flushed."
          : "Completed cleanly."
        : s.detail,
    })),
  };
}

export function localizeDetailText(
  detail: string | null | undefined,
  lang: ResolvedLang
): string {
  if (!detail) return "";
  if (lang === "tr") return detail;
  return detail
    .replace(/Erişim başarılı/g, "Reachable")
    .replace(/hedef başarılı/g, "targets reachable")
    .replace(/hedefe ulaşıldı \(manuel DNS gerekli\)/g, "targets reached (manual DNS required)")
    .replace(/hedefe ulaşıldı/g, "targets reached")
    .replace(/Ort\./g, "Avg")
    .replace(/Zaman aşımı/g, "Timeout")
    .replace(/Bağlantı reddedildi/g, "Connection refused")
    .replace(/Bağlantı hatası/g, "Connection error")
    .replace(/İptal edildi/g, "Cancelled");
}

export function localizeBackendMessage(
  msg: string,
  lang: ResolvedLang
): string {
  if (lang === "tr") return msg;
  const lower = msg.toLowerCase();
  if (lower.includes("dns önbelleği temizlendi") || lower.includes("flushdns")) {
    return "Windows DNS cache flushed successfully.";
  }
  if (lower.includes("dhcp")) {
    return "Adapter DNS reset to Automatic (DHCP) cleanly.";
  }
  if (lower.includes("doh") && (lower.includes("kapatıldı") || lower.includes("kaldırıldı"))) {
    return "Windows 11 DoH encryption overrides disabled.";
  }
  if (lower.includes("doh")) {
    return "Windows 11 Encrypted DNS (DoH) applied successfully.";
  }
  if (lower.includes("dns") && (lower.includes("uygulandı") || lower.includes("ayarlandı"))) {
    return "Adapter DNS updated successfully.";
  }
  if (lower.includes("test bildirimi")) {
    return "Test notification sent to Windows Notification Center.";
  }
  return msg;
}
