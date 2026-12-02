# Üçüncü Parti Lisanslar / Third-Party Licenses

`peepDPI`'ın kendi kaynak kodu, arayüzü, logosu ve varlıkları [LICENSE](./LICENSE) altında **Tüm Hakları Saklıdır (Source-Available / All Rights Reserved)** olarak korunmaktadır.

Bununla birlikte `peepDPI`, ağ katmanında çalışabilmek için aşağıdaki açık kaynaklı üçüncü parti bileşenleri değiştirilmemiş şekilde paketler. Bu bileşenler **kendi orijinal lisanslarına** tabidir ve tam lisans metinleri `src-tauri/resources/licenses/` dizininde yer alır:

| Bileşen | Yazar / Proje | Lisans | Lisans Dosyası |
|---|---|---|---|
| **GoodbyeDPI** | ValdikSS (`ValdikSS/GoodbyeDPI`) | Apache License 2.0 | [LICENSE-goodbyedpi.txt](./src-tauri/resources/licenses/LICENSE-goodbyedpi.txt) |
| **GoodbyeDPI-Turkey** | cagritaskn (`cagritaskn/GoodbyeDPI-Turkey`) | Apache License 2.0 | [LICENSE-goodbyedpi.txt](./src-tauri/resources/licenses/LICENSE-goodbyedpi.txt) |
| **WinDivert** | basil00 (`basil00/Divert`) | GNU LGPL v3 / GPL v2 (Dual) | [LICENSE-windivert.txt](./src-tauri/resources/licenses/LICENSE-windivert.txt) |
| **uthash** | Troy D. Hanson | Revised BSD License | [LICENSE-uthash.txt](./src-tauri/resources/licenses/LICENSE-uthash.txt) |
| **getline** | The NetBSD Foundation / Christos Zoulas | 2-Clause BSD License | [LICENSE-getline.txt](./src-tauri/resources/licenses/LICENSE-getline.txt) |

### WinDivert (LGPL v3) Bildirimi
`WinDivert.dll`, `WinDivert64.sys` ve `WinDivert32.sys` bileşenleri değiştirilmemiş olarak GNU Lesser General Public License v3 (LGPL-3.0) kapsamında dinamik olarak kullanılmaktadır. WinDivert'in orijinal kaynak kodlarına resmi deposundan ulaşabilirsiniz: https://github.com/basil00/Divert

### Arayüz & Çatı Kütüphaneleri
`peepDPI` ayrıca aşağıdaki açık kaynaklı geliştirme kütüphanelerini (MIT / Apache-2.0) kullanır:
- **Tauri v2** (MIT / Apache-2.0)
- **React & React DOM** (MIT)
- **Tailwind CSS** (MIT)
- **Lucide React** (ISC)
- **Tokio, Reqwest, Serde, Chrono, windows-sys** (MIT / Apache-2.0)
