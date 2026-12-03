# Microsoft Store Listing — English (United States)

Adding an English listing alongside Turkish helps Microsoft Store reviewers inspect the product smoothly and enables international discovery.

---

## App Name
`peepDPI`

## Short Description (max 200 chars)
`Minimalist monochrome Windows desktop utility for local DPI/DNS profile management, Windows 11 DNS-over-HTTPS (DoH), and network diagnostics. Not a VPN; zero telemetry.`

---

## Description
```text
peepDPI is a lightweight, minimalist monochrome desktop utility for Windows 10 and Windows 11 (x64) built with Rust and Tauri v2. It provides a clean graphical interface for configuring Windows Adapter DNS, Windows 11 native DNS-over-HTTPS (DoH), network diagnostics, and managing open-source GoodbyeDPI (Apache-2.0) profiles powered by the digitally signed WinDivert 2.2 driver (LGPL-3.0) without console windows.

Important System Requirements Notice: peepDPI launches cleanly under a standard user account. Optional kernel-level packet management (WinDivert 2.2), Windows network adapter DNS/DoH configuration, and Windows Service installation require Administrator (UAC) elevation only when explicitly requested by the user via the in-app elevation control.

peepDPI is NOT a VPN. It does not route your internet traffic through third-party remote servers, does not reduce bandwidth, adds zero VPN latency, and collects zero telemetry.

KEY FEATURES
• Minimalist Monochrome UI & Window Memory: Crisp Dark, Light, and Windows System themes with a custom titlebar and automatic window size/position restoration (with multi-monitor safety).
• 3-Step First-Run Setup Wizard: Guided environment check, multi-target profile test, and optional Windows 11 DoH configuration.
• 7 Built-in Profiles + Custom Profile Builder: Manage preset configurations or author custom CLI flag profiles with built-in input validation.
• Domain Allowlist / Blacklist (--blacklist): Restrict packet processing strictly to user-selected domains so banking and local services remain untouched.
• Multi-Target Smart Profile Testing: Benchmark built-in and custom profiles concurrently across multiple HTTPS targets to identify the fastest reliable configuration.
• Windows Adapter DNS & Windows 11 DoH Manager: Apply standard DNS or native Windows 11 DNS-over-HTTPS (Cloudflare, Google, AdGuard, Quad9) to active Wi-Fi/Ethernet adapters, reset to DHCP, or flush DNS cache in one click.
• Instant Mode, Dynamic Tray Icon, Watchdog & Sleep/Network Recovery: Minimizes silently to the system tray with live monochrome status badges, recovers automatically from unexpected engine exits, and refreshes connections after Windows Sleep/Hibernate or network switches.
• Customizable Global Hotkey & Optional Windows Notifications: Toggle connectivity from the background with a customizable shortcut (default Ctrl+Alt+P) and granular Windows toast notifications.
• Diagnostics, Defender Helper & 5-Step Emergency Network Recovery: Built-in environment checks plus a one-click confirmed recovery tool that cleanly stops services, disables DoH overrides, resets adapter DNS to DHCP, and flushes DNS cache.
• JSON Settings Backup / Restore & Factory Reset: Export and import all settings, custom profiles, and domain lists in validated JSON format, or reset cleanly to factory defaults.
```

---

## What's New in This Version (v1.0.7)
```text
• DNS Speed Benchmark: Concurrently measure UDP latency across Cloudflare, Yandex (port 1253 & 53), Google, AdGuard, and Quad9, and apply the fastest server to Windows 11 DoH, Adapter DNS, or Built-in DNS in one click.
• On-Demand ISP Detection & Smart Profile Advisor: Zero-telemetry, strictly user-triggered ISP/ASN lookup that recommends the ideal starting profile for your connection.
• Full Turkish & English Localization: Auto-detects Windows language with an instant TR/EN toggle in the titlebar and Settings → Appearance & Language.
• Microsoft Store Edition: Updates are managed seamlessly through the Microsoft Store.
```

---

## Product Features (1 per slot)
1. `Minimalist Dark, Light & System themes with custom titlebar and window bounds memory`
2. `7 built-in DPI/DNS profiles, Custom Profile Builder, and domain-based Blacklist filtering`
3. `Multi-target concurrent profile benchmarking with latency scoring`
4. `One-click Windows 11 native DNS-over-HTTPS (Cloudflare, Google, AdGuard, Quad9)`
5. `Automatic Sleep/Network change recovery and Watchdog process resilience`
6. `Customizable global hotkey (Ctrl+Alt+P), dynamic system tray badge, and Windows toasts`
7. `System diagnostics, live log console, and 5-step Emergency Network Recovery`
8. `JSON backup/restore, factory reset, and 100% zero-telemetry architecture`

---

## Search Terms (max 7)
1. `DPI`
2. `DNS`
3. `DNS over HTTPS`
4. `DoH`
5. `Network Diagnostics`
6. `DNS Switcher`
7. `GoodbyeDPI`

---

## Links & Metadata
- **Category:** `Utilities & tools`
- **Website:** `https://peepdpi.com`
- **Privacy Policy URL:** `https://peepdpi.com/gizlilik-politikasi`
- **Support URL:** `https://peepdpi.com/iletisim` (`info@peepdpi.com`)
- **Copyright:** `© 2026 Emir Can (1emircanturan). All Rights Reserved.`
