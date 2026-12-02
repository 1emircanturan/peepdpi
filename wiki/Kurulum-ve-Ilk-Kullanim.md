# Kurulum ve İlk Kullanım

## 1. İndirme Seçenekleri

Resmi kurulum dosyalarını **yalnızca** [GitHub Releases](https://github.com/1emircanturan/peepdpi/releases/latest) sayfasından indirin:

- **`peepDPI_x.x.x_x64-setup.exe` (Önerilen):** Türkçe kurulum sihirbazı ile `Program Files\peepDPI` altına kurar, Başlat Menüsü ve masaüstü kısayollarını oluşturur ve uygulama içi otomatik yerinde güncellemeyi destekler.
- **`peepDPI_x.x.x_x64_portable.zip`:** Kurulum gerektirmeden klasöre çıkarıp `peepdpi.exe` dosyasını çalıştırmanızı sağlar.
- **`SHA256SUMS.txt`:** İndirilen dosyaların bütünlüğünü doğrulamak için SHA-256 özetlerini içerir.

> **Yönetici Yetkisi (UAC):** WinDivert çekirdek sürücüsü, Windows Servisi ve Adaptör DNS yönetimi nedeniyle peepDPI Yönetici yetkisi ile çalışır.

---

## 2. İki Çalışma Modu

### Anlık Mod (Varsayılan)
- Arka planda gizli bir süreç olarak çalışır; siyah CMD penceresi açmaz.
- Pencereyi kapattığınızda uygulama **Sistem Tepsisi**ne küçülür; sağ tık menüsünden anlık durumu görebilir, pencereyi açmadan profil değiştirebilirsiniz.
- **Watchdog:** Motor beklenmedik şekilde kapanırsa otomatik olarak yeniden başlatır (en fazla 5 deneme).
- **UAC'siz Başlangıç:** **Ayarlar → Başlangıç & Watchdog** altından Windows Görev Zamanlayıcı ile bilgisayar açıldığında UAC onayı istemeden tepside sessiz başlama ve otomatik bağlanma etkinleştirilebilir.

### Windows Servisi Modu
- Çekirdek dosyaları kalıcı `%ProgramData%\peepDPI` dizinine yerleştirir ve otomatik başlayan `GoodbyeDPI` Windows servisi kurar.
- Uygulama penceresi kapalı olsa bile Windows açılışında devreye girer.
- **Kontrol Paneli** veya **Tanı & Loglar** ekranından tek tıkla `GoodbyeDPI`, `WinDivert` ve `WinDivert14` servislerini tamamen kaldırabilirsiniz.

---

## 3. Silmeden Yerinde Güncelleme

- Yeni bir sürüm yayımlandığında peepDPI uygulama içinde bildirim gösterir.
- **Güncelle ve Yeniden Başlat** butonuna tıkladığınızda:
  1. Yeni kurulum paketi resmi GitHub Releases adresinden indirilir.
  2. `SHA256SUMS.txt` ile bütünlüğü doğrulanır.
  3. Eski sürüm kaldırılmadan sessizce (`/S /UPDATE`) üzerine kurulur; tüm ayarlarınız, özel profilleriniz ve Blacklist listeniz korunur.
  4. Kurulum biter bitmez peepDPI otomatik olarak yeniden başlatılır (öncesinde Anlık Mod aktifse bağlantı otomatik olarak tekrar kurulur).
