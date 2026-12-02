import type { GithubRelease } from "./types";

export const APP_VERSION = "1.0.6";
export const GITHUB_REPO_SLUG = "1emircanturan/peepdpi";
export const GITHUB_REPO_URL = `https://github.com/${GITHUB_REPO_SLUG}`;
export const GITHUB_RELEASES_URL = `${GITHUB_REPO_URL}/releases`;

export const FALLBACK_RELEASES: GithubRelease[] = [
  {
    tagName: "v1.0.6",
    name: "peepDPI v1.0.6 — Uyku/Ağ Otomatik Yenileme, Ayar Yedekleme & Pencere Konumu Hatırlama",
    body: [
      "### Yenilikler",
      "- **Uyku Modu & Ağ Değişikliğinde Otomatik Yenileme:** Bilgisayar uykudan uyandığında veya Wi-Fi/Ethernet ağı değiştiğinde donabilen WinDivert motorunu ek işlem veya paket harcamadan otomatik algılayıp tazeler.",
      "- **Ayarları Yedekle / Geri Yükle (JSON) & Fabrika Sıfırlama:** Tüm özel profilleri, Blacklist listenizi, DNS ve global kısayol tercihlerinizi tek `.json` dosyasıyla dışa/içe aktarabilir ve tek tıkla varsayılana sıfırlayabilirsiniz.",
      "- **Pencere Boyutu & Konumunu Hatırlama:** peepDPI son pencere boyutunuzu, ekran konumunuzu ve tam ekran durumunu kalıcı olarak hatırlar; çıkarılan ikinci monitörlerde otomatik ortalar.",
      "- **Güncel Arayüz Ekran Görüntüleri:** README ve dokümantasyon yeni DoH, Çoklu Hedef Test, İlk Kurulum Sihirbazı, Sürüm Notları ve Otomasyon/Kısayol ekran görüntüleriyle yenilendi.",
    ].join("\n"),
    publishedAt: "2026-12-02T19:30:00Z",
    htmlUrl: `${GITHUB_RELEASES_URL}/tag/v1.0.6`,
    prerelease: false,
    assets: [],
  },
  {
    tagName: "v1.0.5",
    name: "peepDPI v1.0.5 — Global Kısayol Tuşu, Masaüstü Bildirimleri & Yeni Sürüm Notları",
    body: [
      "### Yenilikler",
      "- **Özelleştirilebilir Global Kısayol Tuşu:** Varsayılan `Ctrl+Alt+P` veya Ayarlar'dan tanımladığınız herhangi bir tuş kombinasyonuyla pencere arka planda ya da sistem tepsisindeyken tek hamlede bağlanıp bağlantıyı kesebilirsiniz.",
      "- **İsteğe Bağlı Yerel Windows Bildirimleri:** Watchdog otomatik toparlama, bağlantı kopması/kısayol geçişi ve yeni sürüm bulunduğunda ayrı ayrı açılıp kapatılabilen Windows masaüstü bildirimleri + tek tıkla test bildirimi eklendi.",
      "- **Temiz ve Katlanabilir Sürüm Notları Görüntüleyicisi:** Uygulama içi Güncelleme Notları ekranı gereksiz ham markdown ve hash bloklarını ayıklayarak en güncel sürümü öne çıkaran, geçmiş sürümleri katlanabilir kartlarla sunan düzenli bir görünüme kavuştu.",
      "- **Kesintiye Dayanıklı Güncelleme Denetimi:** Güncelleyici `/releases/latest` ve `/releases` uçlarını paralel birleştirerek GitHub indeks gecikmelerinden etkilenmez.",
    ].join("\n"),
    publishedAt: "2026-12-02T18:30:00Z",
    htmlUrl: `${GITHUB_RELEASES_URL}/tag/v1.0.5`,
    prerelease: false,
    assets: [],
  },
  {
    tagName: "v1.0.4",
    name: "peepDPI v1.0.4 — Şifreli DNS (DoH), İlk Kurulum Sihirbazı, Acil Kurtarma & Dinamik Tepsi İkonu",
    body: [
      "### Yenilikler",
      "- **Windows 11 Şifreli DNS (DNS-over-HTTPS) Desteği:** Adaptör DNS sayfasında Cloudflare, Google, AdGuard ve Quad9 için tek tıkla yerleşik Windows DoH şifrelemesi ve aktif DoH durum rozeti eklendi.",
      "- **Çoklu Hedef & Özel Profil Destekli Akıllı Test:** Otomatik Profil Testi artık birden fazla siteyi (Discord, Roblox, Pastebin, YouTube, GitHub veya özel adresler) paralel yoklayıp özel profillerinizi de dahil ederek en yüksek skorlu profili bulur.",
      "- **3 Adımlı İlk Kurulum Sihirbazı:** Yeni kurulumlarda ortam kontrolü, çoklu hedef profil testi ve isteğe bağlı başlangıç/DoH ayarlarıyla 1 dakikada bağlantı rehberi (Ayarlar'dan istenildiği zaman tekrar açılabilir).",
      "- **Windows Defender Dışlama Yardımcısı & Tek Tıkla Acil Ağ Kurtarma:** Tanı ekranına kullanıcı onaylı Defender klasör dışlama yönetimi ve Anlık Mod + Servis + WinDivert + DoH + Adaptör DNS + Önbelleği sıfırlayan 5 adımlı kurtarma aracı eklendi.",
      "- **Dinamik Sistem Tepsisi İkonu:** Sistem tepsisi ikonu bağlı, pasif ve test durumlarına göre monokrom durum rozetiyle canlı olarak değişir.",
    ].join("\n"),
    publishedAt: "2026-12-02T17:15:00Z",
    htmlUrl: `${GITHUB_RELEASES_URL}/tag/v1.0.4`,
    prerelease: false,
    assets: [],
  },
  {
    tagName: "v1.0.3",
    name: "peepDPI v1.0.3 — Telemetrisiz Hata Bildir Menüsü, Güvenlik Politikası & Wiki",
    body: [
      "### Yenilikler",
      "- **Telemetrisiz Uygulama İçi Hata Bildir Menüsü:** Sıfır telemetri ilkesiyle çalışır; sistemdeki güncel hata ve tanı bulgularına göre kategori, başlık ve açıklamayı otomatik doldurur.",
      "- **İsteğe Bağlı Maskelenmiş Log & Tanı Ekleri:** Sistem tanı özeti ve hata logları varsayılan olarak kapalıdır; yalnızca siz isterseniz eklenir ve yerel kullanıcı yolları (`C:\\Users\\<USER>`) otomatik gizlenir.",
      "- **İmzalı GitHub Issues Koruması:** GitHub Issues artık yalnızca peepDPI içindeki **Hata Bildir** menüsünden gelen doğrulanmış raporları kabul eder.",
      "- **Güvenlik Politikası ve Wiki Rehberi:** Depoya Türkçe `SECURITY.md`, Özel Güvenlik Bildirimi ve kapsamlı Wiki belgeleri eklendi.",
    ].join("\n"),
    publishedAt: "2026-12-02T17:40:00Z",
    htmlUrl: `${GITHUB_RELEASES_URL}/tag/v1.0.3`,
    prerelease: false,
    assets: [],
  },
  {
    tagName: "v1.0.2",
    name: "peepDPI v1.0.2 — Sekmeli Arayüz, Logolu Kurulum & Otomatik Güncelleme",
    body: [
      "### Yenilikler",
      "- **Sekmeli Ayarlar & Profiller Arayüzü:** `Ayarlar` (Görünüm, Başlangıç & Watchdog, Genel & Test, Güncelleme & Hakkında) ve `Profiller, Özel Parametreler & DNS` (Hazır Profiller, Özel Parametreler, Blacklist, Dahili DNS) sayfaları kendi içinde düzenli alt sekmelere bölündü.",
      "- **Logolu Kurulum Sihirbazı (NSIS):** Kurulum ve kaldırma dosyası ikonu, yan banner (`sidebar.bmp`) ve üst başlık (`header.bmp`) monokrom peepDPI logosuyla güncellendi.",
      "- **Otomatik Güncelleme & Yeniden Başlatma:** Uygulama içi güncellemeler artık ayarlarınızı ve profillerinizi koruyarak sessizce kurulur ve kurulum biter bitmez peepDPI'yı otomatik olarak yeniden başlatır.",
    ].join("\n"),
    publishedAt: "2026-12-02T17:15:00Z",
    htmlUrl: `${GITHUB_RELEASES_URL}/tag/v1.0.2`,
    prerelease: false,
    assets: [],
  },
  {
    tagName: "v1.0.1",
    name: "peepDPI v1.0.1 — Blacklist, Özel Profiller, Watchdog & Özel Başlık Çubuğu",
    body: [
      "### Yeni Özellikler",
      "- **Domain Listesi / Blacklist (`--blacklist`):** Yalnızca seçili sitelerde DPI atlatma desteği; hazır Discord, Roblox ve Pastebin & Medya paketleri + özel domain ekleme.",
      "- **Özel Profil Oluşturucu:** 7 hazır profile ek olarak kendi parametrelerinizle özel profiller oluşturup düzenleyebilir ve silebilirsiniz.",
      "- **Windows Başlangıcında UAC'siz Otomatik Başlatma & Watchdog:** Görev Zamanlayıcı ile tepside sessiz başlangıç, açılışta otomatik bağlanma ve motor beklenmedik kapanırsa otomatik toparlama (Watchdog).",
      "- **Özel Siyah-Beyaz Başlık Çubuğu (Custom Titlebar):** Açık ve Koyu temayla baştan sona uyumlu çerçevesiz pencere çubuğu.",
      "- **Gelişmiş Sistem Tepsisi Menüsü:** Sağ tık menüsünden anlık durum takibi ve pencereyi açmadan hızlı profil değiştirme.",
      "- **SHA-256 Doğrulamalı Güncelleme:** İndirilen güncelleme kurulumları artık `SHA256SUMS.txt` ile otomatik bütünlük doğrulamasından geçer.",
    ].join("\n"),
    publishedAt: "2026-12-02T16:30:00Z",
    htmlUrl: `${GITHUB_RELEASES_URL}/tag/v1.0.1`,
    prerelease: false,
    assets: [],
  },
  {
    tagName: "v1.0.0",
    name: "peepDPI v1.0.0 — İlk Kararlı Sürüm",
    body: [
      "### Öne Çıkan Özellikler",
      "- **Siyah & Beyaz Monokrom Tasarım:** Açık Mod, Koyu Mod ve Windows Sistem Teması desteği.",
      "- **7 Hazır Türkiye & Superonline Profili** ve hızlı DNS yönlendirme seçicisi.",
      "- **Anlık Mod + Sistem Tepsisi** ve kalıcı Windows Servisi yönetimi.",
      "- **Otomatik Profil Testi**, Adaptör DNS Değiştirici, Sistem Tanı ve Canlı GitHub Releases Güncelleyici.",
    ].join("\n"),
    publishedAt: "2026-12-02T13:20:00Z",
    htmlUrl: `${GITHUB_RELEASES_URL}/tag/v1.0.0`,
    prerelease: false,
    assets: [],
  },
];
