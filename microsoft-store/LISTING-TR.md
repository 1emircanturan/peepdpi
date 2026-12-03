# Microsoft Store Mağaza Listelemesi — Türkçe (Türkiye)

Partner Center → **Mağaza listelemeleri (Store listings) → Türkçe (Türkiye)** ekranına birebir kopyalayıp yapıştırabilirsiniz.

---

## Uygulama Adı (App Name)
`peepDPI`

## Kısa Açıklama (Short description — maks. 200 karakter)
`Windows için minimalist siyah-beyaz DPI, şifreli DNS (DoH) ve yerel ağ tanı yöneticisi. VPN değildir; hız kaybı ve ek ping oluşturmaz, sıfır telemetri ile çalışır.`

---

## Tam Açıklama (Description)
> **Politika 10.2.4 uyumu:** Aşağıdaki metnin ilk paragrafında sürücü ve yönetici yetkisi gereksinimi açıkça beyan edilmiştir — Microsoft Store incelemesinde silmeden olduğu gibi kullanın.

```text
peepDPI, Windows 10 ve Windows 11 (x64) sistemlerde yerel DNS, Windows 11 Şifreli DNS (DNS-over-HTTPS / DoH) ve açık kaynaklı GoodbyeDPI (Apache-2.0) / dijital imzalı WinDivert 2.2 (LGPL-3.0) motorunu komut satırı pencereleri olmadan tek bir modern siyah-beyaz masaüstü arayüzünden yönetmenizi sağlayan yerel bir ağ yardımcı aracıdır.

Önemli Gereksinim Bildirimi: Uygulama arayüzü standart kullanıcı olarak açılır. Çekirdek düzeyinde paket yönetimi (WinDivert 2.2 sürücüsü), Windows Adaptör DNS / Şifreli DNS (DoH) değişiklikleri ve isteğe bağlı Windows Servisi kurulumu yalnızca kullanıcı açıkça "Yönetici Başlat" seçeneğini onayladığında Yönetici (UAC) yetkisi kullanır.

peepDPI bir VPN değildir. Ağ trafiğinizi uzak bir sunucudan yönlendirmez; internet hızınızı düşürmez ve oyunlarda gecikme (ping) artışı oluşturmaz. Arka planda sıfır telemetri ile çalışır.

ÖNE ÇIKAN ÖZELLİKLER
• Minimalist Siyah & Beyaz Tasarım: Açık Mod, Koyu Mod ve Windows Sistem Temasıyla birebir uyumlu özel pencere çubuğu ve pencere boyutu/konumu hatırlama.
• 3 Adımlı İlk Kurulum Sihirbazı: Ortam kontrolü, çoklu hedef profil testi ve isteğe bağlı başlangıç/DoH tercihleriyle 1 dakikada hazır kurulum.
• 7 Hazır Profil + Özel Profil Oluşturucu: Hazır DPI/DNS yapılandırmalarının yanı sıra kendi özel parametrelerinizle profil oluşturup yönetebilirsiniz.
• Domain Listesi / Blacklist (--blacklist): Yalnızca seçtiğiniz alan adlarında filtreleme uygular; banka, e-Devlet ve diğer siteler etkilenmez.
• Çoklu Hedef & Özel Profil Destekli Akıllı Test: Hazır ve özel profilleri seçtiğiniz birden fazla hedef sitede paralel yoklayarak en yüksek skorlu ve en düşük gecikmeli profili bulur.
• Windows Adaptör DNS & Windows 11 Şifreli DNS (DoH): Wi-Fi veya Ethernet adaptörünüze tek tıkla standart DNS veya yerleşik Cloudflare, Google, AdGuard ve Quad9 DNS-over-HTTPS şifrelemesi uygulayın ya da DHCP'ye sıfırlayın.
• Anlık Mod, Dinamik Tepsi İkonu, Watchdog & Uyku/Ağ Yenileme: Sistem tepsisinde sessiz çalışır, bağlantı durumunu canlı rozetle gösterir; beklenmedik kapanmalarda Watchdog ile toparlar ve bilgisayar uykudan uyandığında veya Wi-Fi/Ethernet değiştiğinde bağlantıyı otomatik tazeler.
• Özelleştirilebilir Global Kısayol & İsteğe Bağlı Bildirimler: Varsayılan Ctrl+Alt+P kısayoluyla arka plandan tek hamlede bağlanıp kesebilir, isteğe bağlı Windows bildirimlerini açıp kapatabilirsiniz.
• Sistem Tanı, Defender Yardımcısı & Tek Tıkla Acil Ağ Kurtarma: Yönetici yetkisi, çekirdek dosyaları ve antivirüs uyumluluğu denetimi; onaylı 5 adımlı Acil Ağ Kurtarma aracıyla tüm servis, DoH ve DNS ayarlarını tertemiz sıfırlama.
• Ayarları Yedekle / Geri Yükle (JSON) & Fabrika Sıfırlama: Tüm özel profillerinizi, Blacklist listenizi ve tercihlerinizi tek JSON dosyasıyla yedekleyip geri yükleyebilirsiniz.
```

---

## Bu Sürümdeki Yenilikler (What's new in this version — v1.0.7)
```text
• DNS Hız Testi (DNS Benchmark): Cloudflare, Yandex (1253 & 53), Google, AdGuard ve Quad9 sunucularını eşzamanlı UDP sorgularıyla ölçün; en hızlı sunucuyu tek tıkla Windows 11 DoH, Adaptör DNS veya Dahili DNS olarak uygulayın.
• İSS Algılama & Akıllı Profil Önerisi: Tamamen isteğe bağlı çalışan (sıfır arka plan telemetrisi) İSS/ASN algılayıcı ile hattınıza en uygun başlangıç profilini tek tıkla öğrenip seçin.
• Tam Türkçe & İngilizce Dil Desteği: Windows sistem diline göre otomatik açılır; üst çubuktan veya Ayarlar → Görünüm & Dil ekranından anında TR / EN değiştirilebilir.
• Microsoft Store Sürümü: Güncellemeler doğrudan Microsoft Store üzerinden yönetilir.
```

---

## Ürün Özellikleri (Product features — Partner Center'da her satır ayrı kutuya)
1. `Minimalist siyah-beyaz arayüz (Açık, Koyu ve Sistem Teması) ve pencere konumu hatırlama`
2. `7 hazır profil, Özel Profil Oluşturucu ve alan adı bazlı Domain Listesi (Blacklist)`
3. `Çoklu hedef ve özel profil destekli otomatik bağlantı testi`
4. `Windows 11 yerleşik Şifreli DNS (DoH: Cloudflare, Google, AdGuard, Quad9) yönetimi`
5. `Uyku modu ve ağ değişikliğinde otomatik yenileme ile Watchdog toparlama`
6. `Özelleştirilebilir global kısayol (Ctrl+Alt+P), dinamik tepsi ikonu ve Windows bildirimleri`
7. `5 adımlı Tek Tıkla Acil Ağ Kurtarma, Sistem Tanı ve canlı log konsolu`
8. `JSON ayar yedekleme/geri yükleme, fabrika sıfırlama ve %0 telemetri`

---

## Arama Terimleri (Search terms — en fazla 7 adet, her biri ≤ 30 karakter)
1. `DPI`
2. `DNS`
3. `DoH`
4. `DNS over HTTPS`
5. `GoodbyeDPI`
6. `Ağ Yöneticisi`
7. `DNS Değiştirici`

---

## Mağaza Bağlantıları ve Meta Veriler
- **Kategori:** `Utilities & tools` (Yardımcı Programlar ve Araçlar)
- **Web Sitesi:** `https://peepdpi.com`
- **Gizlilik Politikası URL:** `https://peepdpi.com/gizlilik-politikasi`
- **Destek İletişim Bilgisi:** `https://peepdpi.com/iletisim` (E-posta: `info@peepdpi.com`)
- **Telif Hakkı:** `© 2026 Emir Can (1emircanturan). Tüm Hakları Saklıdır.`
- **Lisans Koşulları URL:** `https://peepdpi.com/kullanim-sartlari`
- **Yüklenilecek Görseller:** `microsoft-store/listing-assets/` klasöründeki PNG dosyaları:
  - **Store Logo (1:1):** `app-icon-300x300.png` (`300×300`)
  - **Box Art (1:1):** `box-art-1080x1080.png` (`1080×1080`)
  - **Poster Art (2:3):** `poster-art-720x1080.png` (`720×1080`)
  - **Super Hero Art (16:9):** `super-hero-art-1920x1080.png` (`1920×1080`)
  - **Masaüstü Ekran Görüntüleri (`2120×1440` PNG):** `screenshots/01-*.png` – `08-*.png`
