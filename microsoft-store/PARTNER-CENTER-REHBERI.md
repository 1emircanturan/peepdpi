# peepDPI — Microsoft Store (MSIX) Yayınlama Yol Haritası

Bu rehber, **Microsoft Partner Center** geliştirici hesabınız üzerinden **peepDPI**'yı ticari kod imzalama sertifikasına para ödemeden, **ücretsiz Microsoft Store imzalı MSIX paketi** olarak yayınlamanız için adım adım hazırlanmıştır.

---

## 0. Başlamadan Önce Bilmeniz Gereken Kritik Gerçekler (Şeffaf Özet)

Microsoft Store, klasik GitHub dağıtımına göre iki konuda çok katıdır — sürpriz yaşamamanız için bunları önden çözdük ve netleştiriyoruz:

1. **Politika 10.2.5 (Uygulama İçi Güncelleme Yasağı) — ✅ ÇÖZÜLDÜ:**
   - MSIX Store uygulamaları GitHub'dan `.exe` indirip kendi kendini güncelleyemez.
   - `peepDPI` için `--features store` derleme modu eklendi: Store derlemesinde uygulama içi `.exe` güncelleyici hem Rust hem arayüz tarafında tamamen kapatılır, güncellemeler Microsoft Store'dan gelir. (GitHub sürümü bundan etkilenmez.)
2. **Başlangıçta UAC Engeli (`requireAdministrator`) — ✅ ÇÖZÜLDÜ:**
   - Store sertifikasyon testleri uygulamayı standart kullanıcı olarak başlatır. Store sürümü `asInvoker` ile derlenir; uygulama UAC sormadan açılır ve kullanıcı **"Yönetici Başlat"** dediğinde yetki yükseltir.
3. **Politika 10.2.4 (`WinDivert64.sys` Çekirdek Sürücüsü & `allowElevation`) — ⚠️ MANUEL İNCELEME RİSKİ:**
   - Microsoft Store, Microsoft dışı çekirdek sürücülerini (`WinDivert64.sys`) ve `allowElevation` kısıtlı yetkisini otomatik onaylamaz; **insan incelemesine (manual review)** alır.
   - `CERTIFICATION-NOTES.md` dosyasında tüm teknik gerekçe, dijital imza ve lisans açıklamaları hazırlandı; mağaza açıklamalarının en başına da 10.2.4 uyumlu bildirim eklendi.
   - **Yine de gerçekçi beklenti:** Microsoft sertifikasyon ekibi `WinDivert` / DPI sürücüsü nedeniyle başvuruyu Politika 10.2.4 veya kısıtlı yetki gerekçesiyle reddedebilir. Bu durumda **B Planı** (aşağıda Faz 5) ile **Windows Paket Yöneticisi (`winget install`)** üzerinden tamamen ücretsiz ve resmi Microsoft ekosistemi içinde dağıtım yapabilirsiniz.

---

## Faz 1 — Partner Center'da Uygulama Adını Rezerve Etme (5 dk)

1. [Microsoft Partner Center](https://partner.microsoft.com/dashboard) adresine geliştirici hesabınızla giriş yapın.
2. Sol menüden **Apps and games (Uygulamalar ve oyunlar)** → **New product (Yeni ürün)** → **MSIX or PWA app** seçeneğine tıklayın.
3. Uygulama adı olarak **`peepDPI`** yazıp **Check availability (Uygunluğu denetle)** → **Reserve product name (Ürün adını rezerve et)** butonuna tıklayın.
4. Ürün sayfası açıldığında sol menüden **Product management (Ürün yönetimi) → Product Identity (Ürün kimliği)** sekmesine gidin ve şu 3 değeri kopyalayın:
   - **Package/Identity/Name** *(ör. `12345EmirCan.peepDPI`)*
   - **Package/Identity/Publisher** *(ör. `CN=XXXXXXXX-XXXX-XXXX-XXXX-XXXXXXXXXXXX`)*
   - **Package/Properties/PublisherDisplayName** *(ör. `Emir Can`)*

---

## Faz 2 — Gerçek Kimlikle Nihai `.msix` Paketini Üretme (3 dk)

1. `microsoft-store/msix/store-identity.json` dosyasını açıp Faz 1'de kopyaladığınız 3 değeri yapıştırın:
   ```json
   {
     "identityName": "BURAYA_IDENTITY_NAME",
     "publisher": "CN=BURAYA_PUBLISHER_GUID",
     "publisherDisplayName": "Emir Can",
     "displayName": "peepDPI",
     "versionOverride": null
   }
   ```
2. PowerShell'de proje kök klasöründe şu tek komutu çalıştırın:
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\microsoft-store\build-msix.ps1
   ```
3. İşlem bittiğinde Partner Center'a yüklemeye hazır **imzasız** paket şurada oluşur:
   - `release-dist\peepDPI_1.0.7_x64_store.msix`
   - *(Önemli: Partner Center'a **imzasız** `.msix` yükleyin — Microsoft Store sertifikasyon sırasında paketi kendi güvenilir sertifikasıyla **ücretsiz** imzalar!)*

---

## Faz 3 — Yüklemeden Önce Yerel Kurulum & WACK Testi (İsteğe Bağlı, Önerilir)

Gönderimden önce paketin Windows 11'de temiz kurulup açıldığını ve **Windows App Certification Kit (WACK)** testlerinden geçtiğini görmek isterseniz:

1. Yalnızca yerel test için geçici test sertifikalı paket üretin:
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\microsoft-store\build-msix.ps1 -SkipBuild -SelfSign
   ```
2. Oluşan test sertifikasını yerel makine güvenilir deposuna ekleyip `.msix` dosyasına çift tıklayarak kurulumu deneyin (işiniz bitince test sertifikasını silebilirsiniz).
3. Başlat Menüsünden **Windows App Cert Kit**'i açın → **Validate Store App** → kurulu `peepDPI` uygulamasını seçip testi çalıştırın.
4. Partner Center'a yükleyeceğiniz zaman `-SelfSign` OLMADAN (`.\microsoft-store\build-msix.ps1 -SkipBuild`) temiz paketi oluşturup onu yükleyin!

---

## Faz 4 — Partner Center Başvurusunu Doldurma ve Gönderme (15 dk)

Partner Center'da ürün sayfanızda **Start your submission (Gönderiminizi başlatın)** butonuna tıklayın ve sırayla şu 6 bölümü doldurun:

### 1. Pricing and availability (Fiyatlandırma ve kullanılabilirlik)
- **Markets:** Tüm pazarlar (veya öncelikle Türkiye + Global)
- **Pricing:** Free (Ücretsiz)
- **Discoverability:** Make this product available and discoverable in the Store

### 2. Properties (Özellikler)
- **Category:** `Utilities & tools` (Yardımcı Programlar ve Araçlar)
- **Privacy policy URL:** `https://peepdpi.com/gizlilik-politikasi`
- **Support info / Website:** `https://peepdpi.com/iletisim` · `https://peepdpi.com`
- **System requirements (Minimum):** Windows 10 sürüm 2004 (19041) veya Windows 11, x64 (64-bit)

### 3. Age ratings (Yaş derecelendirmesi — IARC)
- Kısa IARC anketini doldurun: **Utility / Software tool** seçin, şiddet / kumar / kullanıcı içeriği sorularına **Hayır** yanıtı verin → otomatik **3+ / Everyone (IARC)** derecesi oluşur.

### 4. Packages (Paketler)
- `release-dist\peepDPI_1.0.6_x64_store.msix` dosyasını sürükleyip bırakın.
- Yükleme sonrası `x64` mimarisi, `1.0.6.0` sürümü ve `Windows.Desktop` hedefi otomatik tanınacaktır.

### 5. Store listings (Mağaza listelemeleri)
- **Türkçe (Türkiye)** ekleyin → `microsoft-store/LISTING-TR.md` içindeki başlık, açıklamalar, yenilikler, özellikler ve arama terimlerini yapıştırın.
- **English (United States)** ekleyin → `microsoft-store/LISTING-EN.md` içeriğini yapıştırın (inceleme ekibi için çok faydalıdır).
- **Görseller (`microsoft-store/listing-assets/`):**
  - **Screenshots (Desktop):** `screenshots/01-dashboard-dark.png` … `08-backup-settings.png` (2120×1440 PNG — Store ölçülerine birebir uyumlu)
  - **Store Logos / Promotional Art:**
    - `app-icon-300x300.png` (1:1 Logo)
    - `box-art-1080x1080.png` (1:1 Box Art)
    - `poster-art-720x1080.png` (2:3 Poster Art)
    - `super-hero-art-1920x1080.png` (16:9 Banner)

### 6. Submission options (Gönderim seçenekleri — EN ÖNEMLİ KISIM!)
- **Restricted capabilities justification** alanına `microsoft-store/CERTIFICATION-NOTES.md` Bölüm 1 metnini yapıştırın.
- **Notes for certification** alanına `microsoft-store/CERTIFICATION-NOTES.md` Bölüm 2 metnini yapıştırın.
- **Submit to the Store** butonuna tıklayın! (Manuel inceleme genellikle 1–3 iş günü sürer.)

---

## Faz 5 — Olası İnceleme Senaryoları ve B Planı

### Senaryo A — Onaylandı
- Uygulama Microsoft Store'da `https://apps.microsoft.com/detail/<ProductID>` adresinde yayınlanır!
- Yeni sürüm çıktığında (`v1.0.7` vb.) tek yapmanız gereken `.\microsoft-store\build-msix.ps1` çalıştırıp yeni `.msix` dosyasını Partner Center'da **Update** olarak yüklemektir.

### Senaryo B — "10.2.4 Driver" veya "allowElevation" Gerekçesiyle Red Gelirse
1. **İtiraz / Açıklama:** Partner Center'daki red bildiriminden **Reply / Appeal** diyerek `WinDivert64.sys` sürücüsünün geçerli dijital imzalı (`WinDivert 2.2`) açık kaynak ağ bileşeni olduğunu ve uygulamanın `asInvoker` olarak başladığını yineleyin.
2. **En Güçlü Ücretsiz B Planı — Microsoft WinGet (`winget install peepDPI.peepDPI-Turkey`):**
   - Microsoft'un resmi **Windows Package Manager (`microsoft/winget-pkgs`)** deposuna tamamen ücretsiz PR açabilirsiniz!
   - WinGet **ticari Code Signing sertifikası istemez**, mevcut GitHub Releases `peepDPI_1.0.7_x64-setup.exe` (`/S` sessiz kurulum) + `SHA256SUMS.txt` ile çalışır ve tüm Windows 10/11 bilgisayarlarda tek komutla kurulum sağlar.
   - Hazır manifest dosyaları `winget/manifests/p/peepDPI/peepDPI-Turkey/1.0.7/` altında yer alır.
