# Sorun Giderme ve Sık Sorulan Sorular (SSS)

## Antivirüs / Windows Defender Uyarısı Alıyorum
`WinDivert.dll` ve `WinDivert64.sys` çekirdek seviyesinde ağ paketlerini işlediği için bazı antivirüsler bunu yanlış pozitif (false positive) olarak işaretleyebilir.
- Dosyaların resmi olduğunu doğrulamak için [Releases](https://github.com/peepDPI/peepDPI-Turkey/releases/latest) sayfasındaki `SHA256SUMS.txt` ile hash karşılaştırması yapabilirsiniz.
- **Windows Defender Dışlama Yardımcısı:** **Tanı & Loglar** sekmesindeki **Windows Defender Dışlama Yardımcısı** kartı, `peepDPI` çekirdek klasörünün dışlama durumunu gösterir ve açık onayınızla tek tıkla dışlama ekleyip kaldırmanızı sağlar.
- Üçüncü parti antivirüs kullanıyorsanız `C:\Program Files\peepDPI` ve servis kullanıyorsanız `C:\ProgramData\peepDPI` klasörünü istisnalara ekleyebilirsiniz.

## İnternet Bağlantısı Bozuldu / Her Şeyi Sıfırlamak İstiyorum
**Tanı & Loglar** sekmesindeki **Tek Tıkla Acil Ağ Kurtarma** aracı onayınız sonrası şu 5 adımı sırayla çalıştırır:
1. Çalışan Anlık Mod (`goodbyedpi.exe`) sürecini durdurur.
2. `GoodbyeDPI`, `WinDivert` ve `WinDivert14` servislerini durdurup kaldırır.
3. Windows 11 Şifreli DNS (DoH) otomatik yükseltme kayıtlarını kapatır.
4. Tüm aktif ağ adaptörlerinin DNS ayarlarını Otomatik (DHCP) durumuna döndürür.
5. Windows DNS önbelleğini (`ipconfig /flushdns`) temizler.

## Kaspersky Kurulu ve Bağlantı Çalışmıyor
Kaspersky antivirüs yazılımı (devre dışı bırakılsa bile) WinDivert çekirdek sürücüsünü engelleyebilir. peepDPI içindeki **Tanı & Loglar** sekmesi bu çakışmayı otomatik algılar. Çözüm için Kaspersky ağ koruması dışlamalarını kontrol etmeniz veya alternatif güvenlik çözümleri değerlendirmeniz gerekebilir.

## Bazı Siteler Yavaş Açılıyor veya Açılmıyor
- `--set-ttl` kullanan profiller bazı ISS'lerde veya oyun/banka sitelerinde gecikmeye yol açabilir.
- **Çözüm 1:** TTL içermeyen **Alternatif 2** veya **Alternatif 4** profilini deneyin.
- **Çözüm 2:** **Profiller & DNS → Blacklist** sekmesinden yalnızca engelli alan adlarını (ör. Discord, Roblox) seçerek diğer tüm siteleri DPI atlatma dışında bırakın.

## Eski GoodbyeDPI / WinDivert Servisleri Çakışıyor
Daha önce farklı bir GoodbyeDPI kurulumu veya `.bat` servisi kullandıysanız **Tanı & Loglar** sekmesindeki **WinDivert / Servis Temizle** butonuna tıklayarak `GoodbyeDPI`, `WinDivert` ve `WinDivert14` servislerini tek tıkla temizleyebilirsiniz.

## Hata Nasıl Bildirilir?
Bu depoda hata bildirimleri **yalnızca peepDPI uygulaması içindeki "Hata Bildir" menüsünden** kabul edilir:
1. Sol menüden **Hata Bildir** sekmesini açın.
2. Uygulama mevcut sistem durumunu ve varsa son hata kayıtlarını analiz ederek başlık ve açıklamayı otomatik hazırlar.
3. İsterseniz **Sistem Tanı Özeti** ve **Hata Logları** eklerini açabilirsiniz (varsayılan kapalıdır, telemetri yoktur).
4. **GitHub'da Hata Raporunu Aç** butonuna tıkladığınızda rapor ön izlemeli olarak tarayıcınızda açılır; kontrol edip gönderebilirsiniz.
