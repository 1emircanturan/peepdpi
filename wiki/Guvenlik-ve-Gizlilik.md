# Güvenlik ve Gizlilik

## Sıfır Telemetri Politikası
peepDPI kullanıcı gizliliğini temel ilke kabul eder:
- Arka planda **hiçbir analitik, kullanım istatistiği, IP adresi, cihaz kimliği veya otomatik çökme raporu** toplanmaz ve gönderilmez.
- Uygulamanın internete bağlandığı tek durumlar şunlardır:
  1. Kullanıcının isteği veya ayarı ile GitHub Releases üzerinden yeni sürüm kontrolü ve kurulum indirimi (`api.github.com` / `github.com/peepDPI/peepDPI-Turkey`).
  2. Kullanıcının başlattığı bağlantı testi / Otomatik Profil Testi (kullanıcının belirlediği test adresine HTTP HEAD/GET isteği).

## İsteğe Bağlı ve Şeffaf Hata Bildirimi
- **Hata Bildir** menüsü arka planda hiçbir sunucuya veri yollamaz.
- Hata logları ve sistem tanı özeti **varsayılan olarak kapalıdır (opt-in)**; yalnızca siz açarsanız rapora eklenir.
- Log ekleri dahil edilmeden önce `C:\Users\<KullanıcıAdı>` gibi yerel kullanıcı yolu bilgileri otomatik olarak `C:\Users\<USER>` şeklinde maskelenir.
- Gönderim öncesi tüm metin tarayıcınızda GitHub Issue formunda tam şeffaflıkla görüntülenir.

## Güncelleme Güvenliği (SHA-256)
- Uygulama içi güncelleyici yalnızca `https://github.com/peepDPI/peepDPI-Turkey/releases/download/` adresinden indirme yapar.
- İndirilen kurulum dosyası çalıştırılmadan önce `SHA256SUMS.txt` dosyasındaki 256-bit özet ile otomatik doğrulanır; uyuşmazlık tespit edilirse dosya anında silinir ve kurulum iptal edilir.

## Onaylı Sistem Değişiklikleri
- **Windows Defender Dışlama Yardımcısı** yalnızca doğrulanmış `goodbyedpi.exe` / `WinDivert` çekirdek klasörünü işler ve hiçbir zaman kullanıcı onayı olmadan değişiklik yapmaz.
- **Şifreli DNS (DoH)** ve **Acil Ağ Kurtarma** araçları yalnızca kullanıcı tarafından açıkça tetiklendiğinde çalışır.

## Güvenlik Açığı Bildirme
Bir güvenlik açığı bulursanız lütfen herkese açık Issue açmak yerine **[Özel Güvenlik Bildirimi](https://github.com/peepDPI/peepDPI-Turkey/security/advisories/new)** kanalını kullanın. Ayrıntılar için [SECURITY.md](https://github.com/peepDPI/peepDPI-Turkey/blob/main/SECURITY.md) dosyasına bakın.
