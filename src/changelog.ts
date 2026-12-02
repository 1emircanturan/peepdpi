import type { GithubRelease } from "./types";

export const APP_VERSION = "1.0.0";
export const GITHUB_REPO_SLUG = "1emircanturan/peepdpi";
export const GITHUB_REPO_URL = `https://github.com/${GITHUB_REPO_SLUG}`;
export const GITHUB_RELEASES_URL = `${GITHUB_REPO_URL}/releases`;

export const FALLBACK_RELEASES: GithubRelease[] = [
  {
    tagName: "v1.0.0",
    name: "peepDPI v1.0.0 — İlk Kararlı Sürüm",
    body: [
      "### Öne Çıkan Özellikler",
      "- **Siyah & Beyaz Monokrom Tasarım:** Açık Mod, Koyu Mod ve Windows Sistem Teması desteği.",
      "- **7 Hazır Türkiye & Superonline Profili:** Standart Türkiye + Alternatif 1–6 profilleri ve hızlı DNS seçici (Yandex Port 1253, Cloudflare, Google, AdGuard, Özel).",
      "- **Anlık Mod + Sistem Tepsisi:** Siyah CMD penceresi olmadan arka planda sessiz çalışma.",
      "- **Windows Servisi Yönetimi:** `%ProgramData%\\peepDPI` kalıcı konumuyla kurma, başlatma, durdurma ve WinDivert temizleme.",
      "- **Otomatik Profil Testi:** 7 profili sırayla deneyerek çalışan en hızlı profili tek tıkla bulur.",
      "- **Adaptör DNS Değiştirici & Sistem Tanı:** Wi-Fi/Ethernet DNS yönetimi, Kaspersky/antivirüs ve WinDivert çakışma tarayıcısı.",
      "- **Canlı GitHub Releases & Uygulama İçi Güncelleme:** Güncelleme notları doğrudan GitHub Releases üzerinden çekilir ve yeni sürümler uygulama içinden indirilip kurulabilir.",
    ].join("\n"),
    publishedAt: "2026-12-02T00:00:00Z",
    htmlUrl: `${GITHUB_RELEASES_URL}/tag/v1.0.0`,
    prerelease: false,
    assets: [],
  },
];
