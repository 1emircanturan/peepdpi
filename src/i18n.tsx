import { createContext, useContext, type ReactNode } from "react";
import type { LanguageMode, Profile } from "./types";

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
  if (profile.isCustom) return profile;
  if (lang === "en" && TURKEY_PROFILE_EN[profile.id]) {
    return { ...profile, ...TURKEY_PROFILE_EN[profile.id] };
  }
  if (lang === "tr" && GLOBAL_PROFILE_TR[profile.id]) {
    return { ...profile, ...GLOBAL_PROFILE_TR[profile.id] };
  }
  return profile;
}
