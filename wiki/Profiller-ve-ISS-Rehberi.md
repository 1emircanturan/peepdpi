# Profiller ve ISS Rehberi

peepDPI, Türkiye'deki internet servis sağlayıcıları için optimize edilmiş **7 hazır profil**, isteğe bağlı **İSS Algılama & Akıllı Profil Önerisi** ve sınırsız **Özel Profil** desteği sunar.

> **İSS Algılama (Sıfır Telemetri):** Kontrol Paneli altındaki **İSS'mi Algıla** butonuna tıkladığınızda peepDPI yalnızca o anki isteğinizle İSS bilginizi (Türk Telekom, Superonline, TurkNet, Vodafone, Kablonet vb.) algılar ve hattınız için en uyumlu profili tek tıkla seçip bağlamanızı sağlar.

---

## Hazır Türkiye & Superonline Profilleri

| Profil | Temel Parametreler | Dahili DNS | Kimler İçin Önerilir? |
| --- | --- | :---: | --- |
| **Standart Türkiye (Önerilen)** | `-5 --set-ttl 5` | Açık | Türk Telekom, TurkNet, Kablonet ve çoğu ISS için ilk tercih |
| **Alternatif 1** | `-5` | Kapalı | Standart çalışmazsa veya sistemde kendi DNS'inizi kullanıyorsanız |
| **Alternatif 2 (TTL'siz)** | `-9` | Kapalı | TTL yüzünden bazı sitelerde yavaşlama yaşanıyorsa |
| **Alternatif 3 (Superonline)** | `-5 --set-ttl 5 --wrong-checksum` | Açık | Superonline için ilk denenmesi gereken profil |
| **Alternatif 4 (Superonline)** | `-9 --wrong-checksum` | Açık | Superonline'da TTL olmadan kararlı bağlantı arayanlar için |
| **Alternatif 5 (Superonline Agresif)** | `-5 --set-ttl 3 --wrong-checksum --fake-gen 5` | Açık | Sıkı DPI uygulayan Superonline hatları için |
| **Alternatif 6 (Superonline DNS'siz)** | `-5 --set-ttl 3 --wrong-checksum` | Kapalı | Superonline'da Adaptör DNS (1.1.1.1) ile birlikte kullanım için |

> **İpucu (Akıllı Çoklu Hedef Testi):** Hangi profilin hattınızda en iyi çalıştığını tek tıkla bulmak için sol menüdeki **Otomatik Test** sekmesini kullanın. Birden fazla siteyi (Discord, Roblox, Pastebin, YouTube, GitHub veya kendi adreslerinizi) aynı anda seçip özel profillerinizi de teste dahil edebilir; her profilin geçen hedef sayısını ve ortalama gecikmesini (ms) anlık görebilirsiniz.

---

## Özel Profiller & Parametreler

**Profiller & DNS → Özel Parametreler** sekmesinden:
- Kendi GoodbyeDPI bayraklarınızla (`-5`, `-9`, `--set-ttl 5`, `--wrong-checksum`, `--fake-gen 5`, `--native-frag`, `-e 2` vb.) yeni profiller oluşturabilirsiniz.
- Her özel profil için dahili DNS yönlendirmesinin (`--dns-addr`) açık ya da kapalı olmasını seçebilirsiniz.
- Oluşturduğunuz özel profiller otomatik olarak **Sistem Tepsisi** hızlı geçiş menüsünde de görünür.
- Alttaki **Canlı Komut Önizlemesi** alanı çalışacak tam `goodbyedpi.exe` komutunu anlık gösterir.
