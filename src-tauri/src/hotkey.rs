use std::sync::{mpsc, Mutex, OnceLock};

#[derive(Debug, Clone, Default)]
pub struct HotkeyRuntimeStatus {
    pub registered: bool,
    pub shortcut: String,
    pub error: Option<String>,
}

pub fn parse_shortcut(raw: &str) -> Result<(u32, u32, String), String> {
    let trimmed = raw.trim();
    if trimmed.is_empty() {
        return Err("Kısayol tuşu boş olamaz (ör. Ctrl+Alt+P).".into());
    }

    let mut has_ctrl = false;
    let mut has_alt = false;
    let mut has_shift = false;
    let mut main_key: Option<(u32, String)> = None;

    for token in trimmed.split('+').map(|s| s.trim()).filter(|s| !s.is_empty()) {
        let upper = token.to_ascii_uppercase();
        match upper.as_str() {
            "CTRL" | "CONTROL" => has_ctrl = true,
            "ALT" => has_alt = true,
            "SHIFT" => has_shift = true,
            "SPACE" => {
                if main_key.is_some() {
                    return Err("Kısayol yalnızca bir ana tuş içerebilir.".into());
                }
                main_key = Some((0x20, "Space".into()));
            }
            "INSERT" => {
                if main_key.is_some() {
                    return Err("Kısayol yalnızca bir ana tuş içerebilir.".into());
                }
                main_key = Some((0x2D, "Insert".into()));
            }
            "DELETE" | "DEL" => {
                if main_key.is_some() {
                    return Err("Kısayol yalnızca bir ana tuş içerebilir.".into());
                }
                main_key = Some((0x2E, "Delete".into()));
            }
            "HOME" => {
                if main_key.is_some() {
                    return Err("Kısayol yalnızca bir ana tuş içerebilir.".into());
                }
                main_key = Some((0x24, "Home".into()));
            }
            "END" => {
                if main_key.is_some() {
                    return Err("Kısayol yalnızca bir ana tuş içerebilir.".into());
                }
                main_key = Some((0x23, "End".into()));
            }
            "PAGEUP" | "PGUP" => {
                if main_key.is_some() {
                    return Err("Kısayol yalnızca bir ana tuş içerebilir.".into());
                }
                main_key = Some((0x21, "PageUp".into()));
            }
            "PAGEDOWN" | "PGDN" => {
                if main_key.is_some() {
                    return Err("Kısayol yalnızca bir ana tuş içerebilir.".into());
                }
                main_key = Some((0x22, "PageDown".into()));
            }
            other => {
                if main_key.is_some() {
                    return Err("Kısayol yalnızca bir ana tuş içerebilir.".into());
                }
                if other.len() == 1 {
                    let b = other.as_bytes()[0];
                    if b.is_ascii_uppercase() || b.is_ascii_digit() {
                        main_key = Some((b as u32, other.to_string()));
                        continue;
                    }
                }
                if let Some(num_str) = other.strip_prefix('F') {
                    if let Ok(n) = num_str.parse::<u32>() {
                        if (1..=12).contains(&n) {
                            main_key = Some((0x70 + (n - 1), format!("F{n}")));
                            continue;
                        }
                    }
                }
                return Err(format!(
                    "Desteklenmeyen tuş: '{token}'. Harf (A-Z), rakam (0-9), F1-F12 veya Space kullanın."
                ));
            }
        }
    }

    if !has_ctrl && !has_alt && !has_shift {
        return Err(
            "Global kısayol için en az bir yardımcı tuş (Ctrl, Alt veya Shift) gereklidir.".into(),
        );
    }

    let (vk, key_label) = main_key
        .ok_or_else(|| "Kısayol bir ana tuş içermelidir (ör. Ctrl+Alt+P).".to_string())?;

    // Win32 MOD_ALT=0x0001, MOD_CONTROL=0x0002, MOD_SHIFT=0x0004, MOD_NOREPEAT=0x4000
    let mut mods: u32 = 0x4000;
    let mut parts: Vec<String> = Vec::new();
    if has_ctrl {
        mods |= 0x0002;
        parts.push("Ctrl".into());
    }
    if has_alt {
        mods |= 0x0001;
        parts.push("Alt".into());
    }
    if has_shift {
        mods |= 0x0004;
        parts.push("Shift".into());
    }
    parts.push(key_label);

    Ok((mods, vk, parts.join("+")))
}

struct PendingConfig {
    enabled: bool,
    shortcut: String,
    reply: Option<mpsc::SyncSender<HotkeyRuntimeStatus>>,
}

struct HotkeyController {
    thread_id: u32,
    pending: Mutex<Option<PendingConfig>>,
    status: Mutex<HotkeyRuntimeStatus>,
}

static CONTROLLER: OnceLock<HotkeyController> = OnceLock::new();

#[cfg(windows)]
const HOTKEY_ID: i32 = 0x5044; // 'PD'
#[cfg(windows)]
const WM_APPLY_HOTKEY: u32 = 0x0400 + 42; // WM_USER + 42

#[cfg(windows)]
pub fn init_hotkey_listener<F>(enabled: bool, shortcut: String, on_trigger: F) -> HotkeyRuntimeStatus
where
    F: Fn() + Send + Sync + 'static,
{
    use windows_sys::Win32::Foundation::GetLastError;
    use windows_sys::Win32::System::Threading::GetCurrentThreadId;
    use windows_sys::Win32::UI::Input::KeyboardAndMouse::{RegisterHotKey, UnregisterHotKey};
    use windows_sys::Win32::UI::WindowsAndMessaging::{
        GetMessageW, PeekMessageW, MSG, PM_NOREMOVE, WM_HOTKEY, WM_QUIT,
    };

    if CONTROLLER.get().is_some() {
        return update_hotkey(enabled, shortcut);
    }

    let (ready_tx, ready_rx) = mpsc::sync_channel::<u32>(1);

    std::thread::Builder::new()
        .name("peepdpi-hotkey".into())
        .spawn(move || unsafe {
            let tid = GetCurrentThreadId();
            let mut msg: MSG = std::mem::zeroed();
            // Force Windows message queue creation before publishing thread ID
            PeekMessageW(&mut msg, std::ptr::null_mut(), 0, 0, PM_NOREMOVE);
            let _ = ready_tx.send(tid);

            let mut is_registered = false;

            while GetMessageW(&mut msg, std::ptr::null_mut(), 0, 0) > 0 {
                if msg.message == WM_HOTKEY && msg.wParam as i32 == HOTKEY_ID {
                    on_trigger();
                } else if msg.message == WM_APPLY_HOTKEY {
                    if let Some(ctrl) = CONTROLLER.get() {
                        let req = ctrl.pending.lock().unwrap().take();
                        if let Some(cfg) = req {
                            if is_registered {
                                UnregisterHotKey(std::ptr::null_mut(), HOTKEY_ID);
                                is_registered = false;
                            }

                            let next_status = if !cfg.enabled {
                                HotkeyRuntimeStatus {
                                    registered: false,
                                    shortcut: cfg.shortcut,
                                    error: None,
                                }
                            } else {
                                match parse_shortcut(&cfg.shortcut) {
                                    Ok((mods, vk, canonical)) => {
                                        let ok = RegisterHotKey(
                                            std::ptr::null_mut(),
                                            HOTKEY_ID,
                                            mods,
                                            vk,
                                        );
                                        if ok != 0 {
                                            is_registered = true;
                                            HotkeyRuntimeStatus {
                                                registered: true,
                                                shortcut: canonical,
                                                error: None,
                                            }
                                        } else {
                                            let err_code = GetLastError();
                                            let msg_text = if err_code == 1409 {
                                                format!(
                                                    "'{canonical}' başka bir uygulama tarafından kullanılıyor; farklı bir tuş seçin."
                                                )
                                            } else {
                                                format!(
                                                    "'{canonical}' kısayolu kaydedilemedi (Windows hata kodu: {err_code})."
                                                )
                                            };
                                            HotkeyRuntimeStatus {
                                                registered: false,
                                                shortcut: canonical,
                                                error: Some(msg_text),
                                            }
                                        }
                                    }
                                    Err(e) => HotkeyRuntimeStatus {
                                        registered: false,
                                        shortcut: cfg.shortcut,
                                        error: Some(e),
                                    },
                                }
                            };

                            *ctrl.status.lock().unwrap() = next_status.clone();
                            if let Some(reply) = cfg.reply {
                                let _ = reply.send(next_status);
                            }
                        }
                    }
                } else if msg.message == WM_QUIT {
                    break;
                }
            }

            if is_registered {
                UnregisterHotKey(std::ptr::null_mut(), HOTKEY_ID);
            }
        })
        .ok();

    let tid = ready_rx.recv().unwrap_or(0);
    let _ = CONTROLLER.set(HotkeyController {
        thread_id: tid,
        pending: Mutex::new(None),
        status: Mutex::new(HotkeyRuntimeStatus {
            registered: false,
            shortcut: shortcut.clone(),
            error: None,
        }),
    });

    update_hotkey(enabled, shortcut)
}

#[cfg(not(windows))]
pub fn init_hotkey_listener<F>(_enabled: bool, shortcut: String, _on_trigger: F) -> HotkeyRuntimeStatus
where
    F: Fn() + Send + Sync + 'static,
{
    HotkeyRuntimeStatus {
        registered: false,
        shortcut,
        error: Some("Global kısayol yalnızca Windows'ta desteklenir.".into()),
    }
}

#[cfg(windows)]
pub fn update_hotkey(enabled: bool, shortcut: String) -> HotkeyRuntimeStatus {
    use windows_sys::Win32::UI::WindowsAndMessaging::PostThreadMessageW;

    let Some(ctrl) = CONTROLLER.get() else {
        return HotkeyRuntimeStatus {
            registered: false,
            shortcut,
            error: None,
        };
    };
    if ctrl.thread_id == 0 {
        return HotkeyRuntimeStatus {
            registered: false,
            shortcut,
            error: Some("Kısayol dinleyicisi başlatılamadı.".into()),
        };
    }

    let (tx, rx) = mpsc::sync_channel(1);
    {
        let mut guard = ctrl.pending.lock().unwrap();
        *guard = Some(PendingConfig {
            enabled,
            shortcut: shortcut.clone(),
            reply: Some(tx),
        });
    }

    unsafe {
        PostThreadMessageW(ctrl.thread_id, WM_APPLY_HOTKEY, 0, 0);
    }

    rx.recv_timeout(std::time::Duration::from_millis(1200))
        .unwrap_or_else(|_| ctrl.status.lock().unwrap().clone())
}

#[cfg(not(windows))]
pub fn update_hotkey(_enabled: bool, shortcut: String) -> HotkeyRuntimeStatus {
    HotkeyRuntimeStatus {
        registered: false,
        shortcut,
        error: None,
    }
}

pub fn current_status() -> HotkeyRuntimeStatus {
    CONTROLLER
        .get()
        .map(|c| c.status.lock().unwrap().clone())
        .unwrap_or_else(|| HotkeyRuntimeStatus {
            registered: false,
            shortcut: "Ctrl+Alt+P".into(),
            error: None,
        })
}

#[cfg(windows)]
pub fn shutdown_hotkey_listener() {
    use windows_sys::Win32::UI::WindowsAndMessaging::{PostThreadMessageW, WM_QUIT};

    if let Some(ctrl) = CONTROLLER.get() {
        if ctrl.thread_id != 0 {
            unsafe {
                PostThreadMessageW(ctrl.thread_id, WM_QUIT, 0, 0);
            }
        }
    }
}

#[cfg(not(windows))]
pub fn shutdown_hotkey_listener() {}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_parse_valid_shortcuts() {
        let (mods, vk, label) = parse_shortcut("ctrl+alt+p").unwrap();
        assert_eq!(mods, 0x4000 | 0x0002 | 0x0001);
        assert_eq!(vk, b'P' as u32);
        assert_eq!(label, "Ctrl+Alt+P");

        let (mods2, vk2, label2) = parse_shortcut("shift + ctrl + f10").unwrap();
        assert_eq!(mods2, 0x4000 | 0x0002 | 0x0004);
        assert_eq!(vk2, 0x79);
        assert_eq!(label2, "Ctrl+Shift+F10");

        let (_, vk3, label3) = parse_shortcut("Alt+Space").unwrap();
        assert_eq!(vk3, 0x20);
        assert_eq!(label3, "Alt+Space");
    }

    #[test]
    fn test_parse_rejects_missing_modifier_or_key() {
        assert!(parse_shortcut("P").is_err());
        assert!(parse_shortcut("F5").is_err());
        assert!(parse_shortcut("Ctrl+Alt").is_err());
        assert!(parse_shortcut("Ctrl+InvalidKey").is_err());
        assert!(parse_shortcut("").is_err());
    }
}
