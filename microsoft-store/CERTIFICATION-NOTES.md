# Partner Center — Notes for Certification & Restricted Capability Justification

Partner Center başvurusunda iki önemli alan vardır:
1. **Submission options → Restricted capabilities justification** (Kısıtlı yetki gerekçesi)
2. **Submission options → Notes for certification** (Sertifikasyon ekibine notlar)

Aşağıdaki İngilizce metinleri doğrudan ilgili kutulara kopyalayıp yapıştırabilirsiniz.

---

## 1. Restricted Capabilities Justification (`runFullTrust` & `allowElevation`)

```text
peepDPI is a desktop network utility built with Rust and Tauri v2 that provides local Windows Adapter DNS management, Windows 11 native DNS-over-HTTPS (DoH) configuration, network diagnostics, and a graphical controller for the open-source GoodbyeDPI (Apache-2.0) / digitally signed WinDivert 2.2 (LGPL-3.0) network filtering utility.

1. runFullTrust: Required because peepDPI is a classic Win32 desktop executable (Rust + WebView2) that queries Windows network adapter state via standard Windows APIs/PowerShell DnsClient cmdlets, manages local user-initiated background processes, registers an optional user-configured Win32 global hotkey (RegisterHotKey), and displays a standard Windows system tray icon.

2. allowElevation: The main application manifest explicitly uses executionLevel="asInvoker" so peepDPI ALWAYS launches cleanly under a standard user account with NO automatic UAC prompt on startup. Elevation via ShellExecuteW("runas") occurs strictly on-demand when the user explicitly clicks the "Yönetici Başlat" (Run as Administrator) button to perform administrative network operations (changing system adapter DNS/DoH via Windows DnsClient cmdlets, managing the WinDivert 2.2 driver / GoodbyeDPI service, or running the 5-step Emergency Network Recovery tool).
```

---

## 2. Notes for Certification (Sertifikasyon Ekibi İçin Test & Politika Beyanı)

```text
Thank you for reviewing peepDPI (Microsoft Store Edition v1.0.6).

=== ARCHITECTURE & STORE POLICY COMPLIANCE ===

1. Zero Telemetry & Source Transparency:
   - peepDPI collects zero analytics, zero telemetry, and makes no background calls to proprietary servers.
   - Complete source code is publicly available for security review at: https://github.com/peepDPI/peepDPI-Turkey
   - Privacy Policy: https://peepdpi.com/gizlilik-politikasi

2. Policy 10.2.5 Compliance (No Self-Updater in Store Build):
   - This MSIX package is compiled with `--features store`.
   - In the Store build, all external installer download, update-check, and self-update execution paths are completely disabled at compile time in both Rust backend and React frontend. All updates are delivered exclusively through the Microsoft Store.

3. Policy 10.2.4 Disclosure (Bundled Open-Source Components & Driver):
   - Bundled binaries in `resources\x86_64` and `resources\x86`:
     * `goodbyedpi.exe` — GoodbyeDPI 0.2.3rc3-turkey (Apache-2.0 License, included in `resources\licenses\LICENSE-goodbyedpi.txt`).
     * `WinDivert.dll` / `WinDivert64.sys` / `WinDivert32.sys` — WinDivert 2.2 (LGPL-3.0 License, included in `resources\licenses\LICENSE-windivert.txt`). `WinDivert64.sys` carries a valid Authenticode EV digital signature with a valid Sectigo RFC 3161 timestamp.
   - All bundled third-party licenses are included inside the package (`THIRD_PARTY_LICENSES.txt` and `resources\licenses\`).
   - This dependency and the optional Administrator elevation requirement are explicitly disclosed at the top of both the Turkish and English Store descriptions.
   - No kernel driver or Windows service is installed automatically on launch or installation; the user explicitly chooses whether to start Instant Mode or install/remove the optional Windows service, and a 5-step "Emergency Network Recovery" tool cleanly removes all services and restores DHCP DNS in one click.

=== REVIEWER TEST STEPS ===

1. Standard User Launch (No UAC Prompt):
   - Install and launch peepDPI from Start Menu.
   - Verify the app opens cleanly as a standard user with zero UAC prompt.
   - Note: The primary UI language is Turkish (Türkiye); navigation tabs on the left are:
     * Kontrol Paneli (Dashboard)
     * Profiller & DNS (Profiles, Custom Profiles, Blacklist & Built-in DNS)
     * Otomatik Test (Multi-Target Profile Benchmark)
     * Adaptör DNS (Windows Adapter DNS & Windows 11 DoH)
     * Tanı & Loglar (System Diagnostics, Defender Helper, 5-Step Emergency Recovery & Live Log Console)
     * Güncelleme Notları (Release History — Store edition shows read-only release notes, no external download buttons)
     * Hata Bildir (Zero-telemetry manual GitHub Issue builder)
     * Ayarlar (Appearance/Theme, Automation & Global Hotkey, JSON Backup/Restore/Factory Reset, About)
   - If the 3-step First-Run Onboarding Wizard modal opens on fresh install, you can step through or close it via the top-right "X" or "Daha Sonra" button.

2. Verify Store Update Policy (Policy 10.2.5):
   - Open "Ayarlar" -> "Güncelleme & Hakkında". Verify it displays "Microsoft Store Sürümü" with no external update download button.
   - Open "Güncelleme Notları". Verify no `.exe` or `.zip` installer download buttons are shown.

3. Optional Elevated Feature Test:
   - Click "Yönetici Başlat" in the sidebar (or Settings -> About) to elevate via UAC.
   - Once elevated, you can test Instant Mode start/stop, Adapter DNS / Windows 11 DoH management, or the 5-step Emergency Network Recovery tool under "Tanı & Loglar".
   - Closing the app cleanly terminates any running child process (if minimized to tray, right-click the tray icon -> "Çıkış" to exit completely).

Contact for certification questions: info@peepdpi.com
```
