use crate::models::{AppSettings, LogEntry};
use crate::profiles::load_settings;
use chrono::Local;
use std::collections::VecDeque;
use std::sync::atomic::AtomicBool;
use std::sync::{Arc, Mutex};
use tauri::{AppHandle, Emitter};
use tokio::process::Child;

const MAX_LOGS: usize = 500;

pub struct InstantProcessState {
    pub child: Option<Child>,
    pub pid: Option<u32>,
    pub active_profile_id: Option<String>,
    pub active_command: Option<String>,
    pub started_at: Option<i64>,
    pub desired_running: bool,
    pub desired_profile_id: Option<String>,
    pub watchdog_restarts: u32,
}

impl Default for InstantProcessState {
    fn default() -> Self {
        Self {
            child: None,
            pid: None,
            active_profile_id: None,
            active_command: None,
            started_at: None,
            desired_running: false,
            desired_profile_id: None,
            watchdog_restarts: 0,
        }
    }
}

pub struct AppState {
    pub process: tokio::sync::Mutex<InstantProcessState>,
    pub settings: Mutex<AppSettings>,
    pub logs: Mutex<VecDeque<LogEntry>>,
    pub next_log_id: Mutex<u64>,
    pub testing: Arc<AtomicBool>,
    pub cancel_test: Arc<AtomicBool>,
    pub is_admin: bool,
    pub arch: &'static str,
}

impl AppState {
    pub fn new(is_admin: bool, arch: &'static str) -> Self {
        Self {
            process: tokio::sync::Mutex::new(InstantProcessState::default()),
            settings: Mutex::new(load_settings()),
            logs: Mutex::new(VecDeque::with_capacity(MAX_LOGS)),
            next_log_id: Mutex::new(1),
            testing: Arc::new(AtomicBool::new(false)),
            cancel_test: Arc::new(AtomicBool::new(false)),
            is_admin,
            arch,
        }
    }

    pub fn push_log(&self, app: &AppHandle, level: &str, source: &str, message: impl Into<String>) {
        let id = {
            let mut guard = self.next_log_id.lock().unwrap();
            let current = *guard;
            *guard += 1;
            current
        };

        let entry = LogEntry {
            id,
            timestamp: Local::now().format("%H:%M:%S").to_string(),
            level: level.to_string(),
            source: source.to_string(),
            message: message.into(),
        };

        {
            let mut logs = self.logs.lock().unwrap();
            if logs.len() >= MAX_LOGS {
                logs.pop_front();
            }
            logs.push_back(entry.clone());
        }

        let _ = app.emit("log-entry", &entry);
    }

    pub fn snapshot_logs(&self) -> Vec<LogEntry> {
        self.logs.lock().unwrap().iter().cloned().collect()
    }

    pub fn clear_logs(&self) {
        self.logs.lock().unwrap().clear();
    }
}
