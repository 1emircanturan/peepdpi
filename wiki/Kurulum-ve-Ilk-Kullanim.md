# Kurulum ve İlk Kullanım

## 1. İndirme Seçenekleri

Resmi kurulum dosyalarını **yalnızca** [GitHub Releases](https://github.com/peepDPI/peepDPI-Turkey/releases/latest) sayfasından indirin:

- **`peepDPI_x.x.x_x64-setup.exe` (Önerilen):** Türkçe kurulum sihirbazı ile `Program Files\peepDPI` altına kurar, Başlat Menüsü ve masaüstü kısayollarını oluşturur ve uygulama içi otomatik güncellemeyi destekler.
- **`peepDPI_x.x.x_x64_portable.zip`:** Kurulum gerektirmeden klasöre çıkarıp `peepdpi.exe` dosyasını çalıştırmanızı sağlar.
- **`SHA256SUMS.txt`:** İndirilen dosyaların bütünlüğünü doğrulamak için SHA-256 özetlerini içerir.

> **Yönetici Yetkisi (UAC):** WinDivert çekirdek sürücüsü, Windows Servisi ve Adaptör DNS yönetimi nedeniyle peepDPI Yönetici yetkisi ile çalışır.

---

## 2. İlk Kurulum Sihirbazı

Yeni bir kurulumda peepDPI'yı ilk kez açtığınızda **3 adımlı İlk Kurulum Sihirbazı** otomatik olarak karşılar:
1. **Ortam & Tema:** Yönetici yetkisi durumunu kontrol eder ve Koyu / Açık / Sistem temasını seçmenizi sağlar.
2. **Akıllı Profil Seçimi:** İsterseniz tek tıkla Discord, Roblox ve Pastebin üzerinde çoklu hedef testi çalıştırarak ISS'nizde en hızlı çalışan profili bulur, isterseniz listeden manuel seçim yapabilirsiniz.
3. **Başlangıç, Şifreli DNS & Bağlan:** İsteğe bağlı UAC'siz otomatik başlatma ve Windows 11'de Şifreli DNS (DoH) tercihiyle tek tıkla bağlantı kurar.

> Sihirbazı istediğiniz zaman **Ayarlar → Genel & Test → Sihirbazı Aç** butonundan tekrar başlatabilirsiniz.

---

## 3. İki Çalışma Modu ve Dinamik Tepsi İkonu

### Anlık Mod (Varsayılan)
- Arka planda gizli bir süreç olarak çalışır; siyah CMD penceresi açmaz.
- Pencereyi kapattığınızda uygulama **Sistem Tepsisi**ne küçülür; tepsi ikonu canlı olarak durum değiştirir:
  - **Bağlı (Aktif):** Yüksek kontrastlı logo + sağ altta parlak beyaz dolu nokta rozeti.
  - **Pasif (Bağlı Değil):** Sönükleştirilmiş monokrom logo + boş gri halka rozeti.
  - **Test Sürüyor:** Beyaz halka ve merkez nokta göstergesi.
- Sağ tık menüsünden anlık durumu görebilir, pencereyi açmadan profil değiştirebilirsiniz.
- **Watchdog & Uyku/Ağ Değişikliğinde Otomatik Yenileme:** Motor beklenmedik şekilde kapanırsa Watchdog otomatik olarak yeniden başlatır (en fazla 5 deneme). Ayrıca bilgisayar Uyku/Hazırda Beklet modundan uyandığında veya Wi-Fi/Ethernet ağı değiştiğinde peepDPI bunu otomatik algılayarak WinDivert bağlantısını sorunsuzca tazeler.
- **Özelleştirilebilir Global Kısayol Tuşu:** **Ayarlar → Otomasyon & Kısayol** altından varsayılan `Ctrl+Alt+P` veya kendi belirlediğiniz tuş kombinasyonuyla pencere arka planda ya da tepsideyken tek hamlede bağlanıp bağlantıyı kesebilirsiniz.
- **İsteğe Bağlı Masaüstü Bildirimleri:** Aynı sekmeden Watchdog/Ağ toparlama, bağlantı kopması/kısayol geçişi ve yeni sürüm bildirimlerini ayrı ayrı açıp kapatabilir ve test bildirimi gönderebilirsiniz.
- **UAC'siz Başlangıç & Pencere Konumu Hatırlama:** **Ayarlar → Otomasyon & Kısayol** altından Windows Görev Zamanlayıcı ile bilgisayar açıldığında UAC onayı istemeden tepside sessiz başlama etkinleştirilebilir. Pencere boyutu, ekran konumu ve tam ekran durumu otomatik hatırlanır (çıkarılan ikinci ekranlarda ana ekrana ortalanır).

### Windows Servisi Modu
- Çekirdek dosyaları kalıcı `%ProgramData%\peepDPI` dizinine yerleştirir ve otomatik başlayan `GoodbyeDPI` Windows servisi kurar.
- Uygulama penceresi kapalı olsa bile Windows açılışında devreye girer.
- **Kontrol Paneli** veya **Tanı & Loglar** ekranından tek tıkla `GoodbyeDPI`, `WinDivert` ve `WinDivert14` servislerini tamamen kaldırabilirsiniz.

---

## 4. Ayarları Yedekleme, Geri Yükleme ve Fabrika Sıfırlama

**Ayarlar → Genel & Test → Yedekleme & Fabrika Ayarlarına Sıfırlama** bölümünden:
- **Dışa Aktar (.json):** Seçili profil, özel profiller, Blacklist alan adları, dahili DNS, global kısayol ve tüm tercihlerinizi tek bir `.json` yedeğine kaydedebilirsiniz.
- **Yedekten Geri Yükle:** Format veya bilgisayar değişikliği sonrasında `.json` yedeğinizi seçerek tüm yapılandırmanızı güvenlik doğrulamasıyla tek tıkla geri yükleyebilirsiniz.
- **Fabrika Ayarlarına Sıfırla:** Onaylı tek tıkla tüm yerel ayarları, özel profilleri, Blacklist kurallarını ve pencere konumunu varsayılana döndürebilirsiniz.

---

## 5. Otomatik Güncelleme

- Yeni bir sürüm yayımlandığında peepDPI uygulama içinde bildirim gösterir.
- **Güncelle ve Yeniden Başlat** butonuna tıkladığınızda:
  1. Yeni kurulum paketi resmi GitHub Releases adresinden indirilir.
  2. `SHA256SUMS.txt` ile bütünlüğü doğrulanır.
  3. Tüm ayarlarınız, özel profilleriniz ve Blacklist listeniz korunarak sessizce güncellenir.
  4. Kurulum biter bitmez peepDPI otomatik olarak yeniden başlatılır (öncesinde Anlık Mod aktifse bağlantı otomatik olarak tekrar kurulur).
