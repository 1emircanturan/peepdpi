# Blacklist ve DNS Ayarları

## 1. Domain Listesi / Blacklist (`--blacklist`)

Varsayılan durumda DPI atlatma tüm HTTP/HTTPS trafiğine uygulanır. Banka siteleri, e-Devlet veya yerel servislerin etkilenmesini istemiyorsanız **Profiller & DNS → Blacklist** sekmesini kullanabilirsiniz:

- **Blacklist anahtarını** açtığınızda DPI atlatma yalnızca listedeki alan adları için çalışır.
- **Hazır Paketler** ile tek tıkla **Discord**, **Roblox** ve **Pastebin & Medya** alan adlarını ekleyip çıkarabilirsiniz.
- Alt kısımdaki alandan virgül veya boşlukla ayırarak kendi özel domainlerinizi ekleyebilirsiniz (ör. `example.com`).

---

## 2. Dahili DNS Yönlendirme (`--dns-addr`)

**Profiller & DNS → Dahili DNS** sekmesinden GoodbyeDPI motorunun kendi içinden yönlendireceği DNS sunucusunu seçebilirsiniz:

- **Yandex DNS (`77.88.8.8:1253` — Varsayılan):** Türkiye'de standart 53 portu engelli olan ISS'lerde 1253 portu üzerinden kararlı çalışır.
- **Cloudflare, Google, AdGuard veya Özel IPv4/IPv6 + Port** seçenekleri desteklenir.
- Üstteki seçici ile **Profil Varsayılanı**, **Tüm Profillerde Zorla Açık** veya **Dahili DNS Kapalı** modları arasında geçiş yapabilirsiniz.

---

## 3. Windows Adaptör DNS & Şifreli DNS (DoH) Değiştirici

**Alternatif 1, 2 ve 6** gibi dahili DNS içermeyen profilleri kullanırken veya DNS sorgularınızı şifrelemek için sol menüdeki **Adaptör DNS** sekmesini kullanın:

1. Aktif Wi-Fi veya Ethernet adaptörünüzü seçin.
2. **Windows 11 Şifreli DNS (DNS-over-HTTPS / DoH):** Windows 11 (Derleme 22000+) üzerinde tek tıkla **Cloudflare (`1.1.1.1`)**, **Google (`8.8.8.8`)**, **AdGuard (`94.140.14.14`)** veya **Quad9 (`9.9.9.9`)** için yerleşik DoH şifrelemesini etkinleştirebilir, aktif adaptör kartındaki **DoH** rozetinden durumu takip edebilir ve istediğinizde tek tıkla kapatabilirsiniz.
3. **Standart Hızlı DNS:** Tek tıkla **Cloudflare (1.1.1.1)**, **Yandex (77.88.8.8)**, **Google (8.8.8.8)**, **AdGuard** veya özel IPv4 DNS uygulayın.
4. İstediğiniz zaman **Otomatiğe Sıfırla (DHCP)** ve **DNS Önbelleği Temizle** butonlarıyla eski ayarlarınıza dönün.
