import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Bell,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileDown,
  FileUp,
  History,
  Keyboard,
  Loader2,
  Monitor,
  Moon,
  Palette,
  RefreshCw,
  RotateCcw,
  Server,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  Zap,
} from "lucide-react";
import peepLogo from "../assets/peeplogo.png";
import { APP_VERSION, GITHUB_REPO_URL } from "../changelog";
import type {
  AppSettings,
  AppStatus,
  TabId,
  ThemeMode,
  UpdateCheckResult,
  UpdateDownloadProgress,
} from "../types";

interface SettingsViewProps {
  settings: AppSettings;
  status: AppStatus | null;
  updateCheck: UpdateCheckResult | null;
  checkingUpdate: boolean;
  downloadingUpdate: boolean;
  downloadProgress: UpdateDownloadProgress | null;
  onUpdateSettings: (next: AppSettings) => void;
  onToggleAutostart: (enabled: boolean) => Promise<void>;
  onCheckUpdates: () => void;
  onInstallUpdate: (
    downloadUrl: string,
    assetName: string,
    checksumUrl?: string | null
  ) => void;
  onOpenExternal: (url: string) => void;
  onRelaunchAdmin: () => void;
  onNavigate: (tab: TabId) => void;
  onOpenOnboarding: () => void;
  onSendTestNotification: () => Promise<void>;
  onExportSettings: () => Promise<void>;
  onImportSettings: (jsonText: string) => Promise<void>;
  onResetSettings: () => Promise<void>;
}

type SettingsSubTab = "appearance" | "automation" | "general" | "updates";

const SETTINGS_TABS: Array<{
  id: SettingsSubTab;
  label: string;
  icon: typeof Palette;
}> = [
  { id: "appearance", label: "Görünüm", icon: Palette },
  { id: "automation", label: "Otomasyon & Kısayol", icon: Zap },
  { id: "general", label: "Genel & Test", icon: SlidersHorizontal },
  { id: "updates", label: "Güncelleme & Hakkında", icon: Download },
];

const HOTKEY_PRESETS = ["Ctrl+Alt+P", "Ctrl+Shift+D", "Alt+F10"];

function formatKeyEventToShortcut(e: KeyboardEvent): string | null {
  const mods: string[] = [];
  if (e.ctrlKey) mods.push("Ctrl");
  if (e.altKey) mods.push("Alt");
  if (e.shiftKey) mods.push("Shift");
  if (mods.length === 0) return null;

  const code = e.code;
  let key: string | null = null;
  if (/^Key[A-Z]$/.test(code)) {
    key = code.slice(3);
  } else if (/^Digit[0-9]$/.test(code)) {
    key = code.slice(5);
  } else if (/^F([1-9]|1[0-2])$/.test(code)) {
    key = code;
  } else if (code === "Space") {
    key = "Space";
  } else if (
    ["Home", "End", "Insert", "Delete", "PageUp", "PageDown"].includes(code)
  ) {
    key = code;
  }
  if (!key) return null;
  return [...mods, key].join("+");
}

const THEME_OPTIONS: Array<{
  id: ThemeMode;
  title: string;
  desc: string;
  icon: typeof Sun;
}> = [
  {
    id: "dark",
    title: "Koyu Mod",
    desc: "Derin siyah yüzeyler ve yüksek kontrastlı beyaz vurgu.",
    icon: Moon,
  },
  {
    id: "light",
    title: "Açık Mod",
    desc: "Saf beyaz yüzeyler ve keskin siyah tipografi.",
    icon: Sun,
  },
  {
    id: "system",
    title: "Sistem Teması",
    desc: "Windows açık/koyu tema ayarına otomatik uyum sağlar.",
    icon: Monitor,
  },
];

function ToggleSwitch({
  checked,
  disabled,
  onChange,
}: {
  checked: boolean;
  disabled?: boolean;
  onChange: (val: boolean) => void;
}) {
  return (
    <label
      className={`relative inline-flex items-center shrink-0 ${
        disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"
      }`}
    >
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="sr-only peer"
      />
      <div className="w-11 h-6 rounded-full bg-zinc-200 dark:bg-zinc-800 peer-checked:bg-zinc-950 dark:peer-checked:bg-white transition-colors after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:w-5 after:h-5 after:rounded-full after:bg-white dark:after:bg-black peer-checked:after:bg-white dark:peer-checked:after:bg-black after:shadow-sm after:transition-transform peer-checked:after:translate-x-5" />
    </label>
  );
}

export function SettingsView({
  settings,
  status,
  updateCheck,
  checkingUpdate,
  downloadingUpdate,
  downloadProgress,
  onUpdateSettings,
  onToggleAutostart,
  onCheckUpdates,
  onInstallUpdate,
  onOpenExternal,
  onRelaunchAdmin,
  onNavigate,
  onOpenOnboarding,
  onSendTestNotification,
  onExportSettings,
  onImportSettings,
  onResetSettings,
}: SettingsViewProps) {
  const [subTab, setSubTab] = useState<SettingsSubTab>("appearance");
  const [testUrlDraft, setTestUrlDraft] = useState(
    settings.testUrl || "https://discord.com"
  );
  const [savedUrl, setSavedUrl] = useState(false);
  const [copiedPath, setCopiedPath] = useState(false);
  const [autostartBusy, setAutostartBusy] = useState(false);
  const [recordingHotkey, setRecordingHotkey] = useState(false);
  const [notifTestBusy, setNotifTestBusy] = useState(false);
  const [backupBusy, setBackupBusy] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetBusy, setResetBusy] = useState(false);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setTestUrlDraft(settings.testUrl || "https://discord.com");
  }, [settings.testUrl]);

  useEffect(() => {
    if (!recordingHotkey) return;
    const onKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.key === "Escape") {
        setRecordingHotkey(false);
        return;
      }
      const combo = formatKeyEventToShortcut(e);
      if (combo) {
        setRecordingHotkey(false);
        onUpdateSettings({
          ...settings,
          hotkeyEnabled: true,
          hotkeyShortcut: combo,
        });
      }
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [recordingHotkey, onUpdateSettings, settings]);

  const handleTestNotification = async () => {
    setNotifTestBusy(true);
    try {
      await onSendTestNotification();
    } finally {
      setNotifTestBusy(false);
    }
  };

  const handleSaveTestUrl = () => {
    const cleaned = testUrlDraft.trim() || "https://discord.com";
    onUpdateSettings({ ...settings, testUrl: cleaned });
    setSavedUrl(true);
    setTimeout(() => setSavedUrl(false), 1600);
  };

  const handleCopyBinaryDir = async () => {
    if (!status?.binaryDir) return;
    await navigator.clipboard.writeText(status.binaryDir);
    setCopiedPath(true);
    setTimeout(() => setCopiedPath(false), 1800);
  };

  const handleAutostart = async (val: boolean) => {
    setAutostartBusy(true);
    try {
      await onToggleAutostart(val);
    } finally {
      setAutostartBusy(false);
    }
  };

  const handleExport = async () => {
    setBackupBusy(true);
    try {
      await onExportSettings();
    } finally {
      setBackupBusy(false);
    }
  };

  const handleImportFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBackupBusy(true);
    try {
      const text = await file.text();
      await onImportSettings(text);
    } finally {
      setBackupBusy(false);
    }
  };

  const handleConfirmReset = async () => {
    setResetBusy(true);
    try {
      await onResetSettings();
      setConfirmReset(false);
    } finally {
      setResetBusy(false);
    }
  };

  return (
    <div className="space-y-5 max-w-4xl mx-auto">
      {/* Header */}
      <div>
        <h2 className="text-lg font-semibold text-zinc-950 dark:text-white tracking-tight">
          Ayarlar
        </h2>
        <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
          Görünüm, başlangıç otomasyonu, çalışma tercihleri ve kesintisiz
          güncelleme ayarlarını yönetin.
        </p>
      </div>

      {/* Internal Sub-Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1.5 rounded-2xl bg-white dark:bg-[#0f0f11] border border-zinc-200 dark:border-zinc-800">
        {SETTINGS_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          const showUpdateBadge =
            tab.id === "updates" && Boolean(updateCheck?.updateAvailable);

          return (
            <button
              key={tab.id}
              onClick={() => setSubTab(tab.id)}
              className={`flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-medium transition-all cursor-pointer ${
                active
                  ? "bg-zinc-950 text-white dark:bg-white dark:text-black shadow-sm"
                  : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-900"
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{tab.label}</span>
              {showUpdateBadge && (
                <span
                  className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-md shrink-0 ${
                    active
                      ? "bg-white/20 text-white dark:bg-black/15 dark:text-black"
                      : "bg-zinc-950 text-white dark:bg-white dark:text-black"
                  }`}
                >
                  Yeni
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: Appearance & Window Behavior */}
      {subTab === "appearance" && (
        <div className="space-y-4">
          <section className="rounded-2xl bg-white dark:bg-[#0f0f11] border border-zinc-200 dark:border-zinc-800 p-5 space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-zinc-950 dark:text-white">
                Görünüm ve Tema
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                Monokrom siyah-beyaz arayüz ve özel başlık çubuğu için görünüm
                seçin.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {THEME_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = settings.theme === opt.id;
                return (
                  <button
                    key={opt.id}
                    onClick={() =>
                      onUpdateSettings({ ...settings, theme: opt.id })
                    }
                    className={`text-left rounded-2xl p-4 border transition-all cursor-pointer ${
                      active
                        ? "bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-black dark:border-white shadow-sm"
                        : "bg-zinc-50 dark:bg-black border-zinc-200 dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-600"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div
                        className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                          active
                            ? "bg-white/15 text-white dark:bg-black/10 dark:text-black"
                            : "bg-zinc-200/80 dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200"
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <div
                        className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                          active
                            ? "bg-white border-white text-black dark:bg-black dark:border-black dark:text-white"
                            : "border-zinc-300 dark:border-zinc-700"
                        }`}
                      >
                        {active && (
                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                        )}
                      </div>
                    </div>
                    <div className="text-xs font-semibold mt-3">
                      {opt.title}
                    </div>
                    <p
                      className={`text-[11px] mt-1 leading-relaxed ${
                        active
                          ? "text-zinc-300 dark:text-zinc-600"
                          : "text-zinc-500 dark:text-zinc-400"
                      }`}
                    >
                      {opt.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="rounded-2xl bg-white dark:bg-[#0f0f11] border border-zinc-200 dark:border-zinc-800 divide-y divide-zinc-200 dark:divide-zinc-800">
            <div className="px-5 py-3.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                Pencere & Sistem Tepsisi
              </h3>
            </div>

            <div className="p-5 flex items-center justify-between gap-4">
              <div>
                <h4 className="text-sm font-semibold text-zinc-950 dark:text-white">
                  Kapatınca Sistem Tepsisine Küçült
                </h4>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                  Pencere kapatıldığında peepDPI kapanmaz, sağ altta sistem
                  tepsisinde çalışmaya devam eder.
                </p>
              </div>
              <ToggleSwitch
                checked={settings.minimizeToTray}
                onChange={(minimizeToTray) =>
                  onUpdateSettings({ ...settings, minimizeToTray })
                }
              />
            </div>

            <div className="p-5 flex items-center justify-between gap-4">
              <div>
                <h4 className="text-sm font-semibold text-zinc-950 dark:text-white">
                  Sistem Tepsisinde Küçültülmüş Başla
                </h4>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                  Uygulama açıldığında pencereyi göstermeden doğrudan sistem
                  tepsisine yerleşir.
                </p>
              </div>
              <ToggleSwitch
                checked={settings.startMinimizedToTray}
                onChange={(startMinimizedToTray) =>
                  onUpdateSettings({ ...settings, startMinimizedToTray })
                }
              />
            </div>

            <div className="px-5 py-3 bg-zinc-50/70 dark:bg-black/40 text-[11px] text-zinc-500 dark:text-zinc-400 rounded-b-2xl">
              Pencere boyutu, konumu ve tam ekran durumu her değiştiğinde otomatik
              hatırlanır; ikinci ekran çıkarılırsa pencere güvenle ana ekrana ortalanır.
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: Startup, Watchdog, Global Hotkey & Desktop Notifications */}
      {subTab === "automation" && (
        <div className="space-y-4">
          <section className="rounded-2xl bg-white dark:bg-[#0f0f11] border border-zinc-200 dark:border-zinc-800 divide-y divide-zinc-200 dark:divide-zinc-800">
            <div className="px-5 py-3.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                Başlangıç &amp; Otomasyon (Anlık Mod)
              </h3>
            </div>

            {/* Windows Autostart via Task Scheduler (UAC-free) */}
            <div className="p-5 flex items-center justify-between gap-4">
              <div>
                <h4 className="text-sm font-semibold text-zinc-950 dark:text-white">
                  Windows Başlangıcında Tepside Otomatik Başlat (UAC&apos;siz)
                </h4>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                  Windows Görev Zamanlayıcı ile oturum açıldığında UAC onayı
                  istemeden sistem tepsisinde sessizce başlar ve bağlanır.
                </p>
              </div>
              <ToggleSwitch
                checked={Boolean(status?.autostartEnabled)}
                disabled={autostartBusy || !status?.isAdmin}
                onChange={handleAutostart}
              />
            </div>

            {/* Auto-connect on launch */}
            <div className="p-5 flex items-center justify-between gap-4">
              <div>
                <h4 className="text-sm font-semibold text-zinc-950 dark:text-white">
                  Uygulama Açılışında Otomatik Bağlan
                </h4>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                  peepDPI her açıldığında seçili profili otomatik olarak Anlık
                  Modda başlatır.
                </p>
              </div>
              <ToggleSwitch
                checked={settings.autoConnectOnLaunch}
                onChange={(autoConnectOnLaunch) =>
                  onUpdateSettings({ ...settings, autoConnectOnLaunch })
                }
              />
            </div>

            {/* Watchdog */}
            <div className="p-5 flex items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-semibold text-zinc-950 dark:text-white">
                    Otomatik Yeniden Başlatma (Watchdog)
                  </h4>
                  {status && status.watchdogRestarts > 0 && (
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400">
                      {status.watchdogRestarts} kurtarma
                    </span>
                  )}
                </div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                  Anlık Mod çalışırken motor beklenmedik şekilde kapanırsa
                  otomatik olarak yeniden başlatır (en fazla 5 deneme).
                </p>
              </div>
              <ToggleSwitch
                checked={settings.watchdogEnabled}
                onChange={(watchdogEnabled) =>
                  onUpdateSettings({ ...settings, watchdogEnabled })
                }
              />
            </div>

            {/* Sleep / Network Change Auto-Recover */}
            <div className="p-5 flex items-center justify-between gap-4">
              <div>
                <h4 className="text-sm font-semibold text-zinc-950 dark:text-white">
                  Uyku Modu &amp; Ağ Değişikliğinde Otomatik Yenileme
                </h4>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                  Bilgisayar uykudan uyandığında veya Wi-Fi / Ethernet ağı
                  değiştiğinde WinDivert ve GoodbyeDPI bağlantısını otomatik
                  tazeleyerek kopmaları önler.
                </p>
              </div>
              <ToggleSwitch
                checked={settings.autoRecoverNetwork}
                onChange={(autoRecoverNetwork) =>
                  onUpdateSettings({ ...settings, autoRecoverNetwork })
                }
              />
            </div>
          </section>

          {/* Global Hotkey Card */}
          <section className="rounded-2xl bg-white dark:bg-[#0f0f11] border border-zinc-200 dark:border-zinc-800 divide-y divide-zinc-200 dark:divide-zinc-800">
            <div className="px-5 py-3.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Keyboard className="w-3.5 h-3.5 text-zinc-700 dark:text-zinc-300" />
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  Global Kısayol Tuşu (Arka Plandan Bağlan / Kes)
                </h3>
              </div>
              <span
                className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded-md ${
                  settings.hotkeyEnabled && status?.hotkeyRegistered
                    ? "bg-zinc-950 text-white dark:bg-white dark:text-black"
                    : "bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400"
                }`}
              >
                {!settings.hotkeyEnabled
                  ? "Kapalı"
                  : status?.hotkeyRegistered
                  ? `Aktif · ${status.hotkeyShortcut}`
                  : status?.hotkeyError
                  ? "Çakışma"
                  : settings.hotkeyShortcut}
              </span>
            </div>

            <div className="p-5 flex items-center justify-between gap-4">
              <div>
                <h4 className="text-sm font-semibold text-zinc-950 dark:text-white">
                  Global Bağlan / Kes Kısayolunu Etkinleştir
                </h4>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                  peepDPI sistem tepsisindeyken veya başka bir uygulama
                  açıkken tek tuş kombinasyonuyla bağlantıyı açıp kapatır.
                </p>
              </div>
              <ToggleSwitch
                checked={settings.hotkeyEnabled}
                onChange={(hotkeyEnabled) =>
                  onUpdateSettings({ ...settings, hotkeyEnabled })
                }
              />
            </div>

            <div className="p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="text-xs text-zinc-500 dark:text-zinc-400">
                    Kayıtlı Kısayol:
                  </span>
                  <kbd className="font-mono text-xs font-bold px-3 py-1.5 rounded-xl bg-zinc-100 dark:bg-black border border-zinc-300 dark:border-zinc-700 text-zinc-950 dark:text-white">
                    {recordingHotkey
                      ? "Tuş kombinasyonuna basın... (ESC: İptal)"
                      : settings.hotkeyShortcut || "Ctrl+Alt+P"}
                  </kbd>
                </div>

                <button
                  type="button"
                  onClick={() => setRecordingHotkey((v) => !v)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                    recordingHotkey
                      ? "bg-zinc-950 text-white dark:bg-white dark:text-black"
                      : "bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-900 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-800 text-zinc-950 dark:text-white"
                  }`}
                >
                  {recordingHotkey ? "Dinleniyor..." : "Kısayolu Değiştir"}
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] text-zinc-500">Hızlı seçim:</span>
                {HOTKEY_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setRecordingHotkey(false);
                      onUpdateSettings({
                        ...settings,
                        hotkeyEnabled: true,
                        hotkeyShortcut: preset,
                      });
                    }}
                    className={`font-mono text-[11px] px-2.5 py-1 rounded-lg border transition-colors cursor-pointer ${
                      settings.hotkeyShortcut === preset &&
                      settings.hotkeyEnabled
                        ? "bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-black dark:border-white"
                        : "bg-zinc-50 dark:bg-black border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>

              {settings.hotkeyEnabled && status?.hotkeyError && (
                <p className="text-[11px] font-medium text-zinc-900 dark:text-zinc-200 bg-zinc-100 dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-xl px-3 py-2">
                  {status.hotkeyError}
                </p>
              )}
            </div>
          </section>

          {/* Desktop Notifications Card */}
          <section className="rounded-2xl bg-white dark:bg-[#0f0f11] border border-zinc-200 dark:border-zinc-800 divide-y divide-zinc-200 dark:divide-zinc-800">
            <div className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Bell className="w-3.5 h-3.5 text-zinc-700 dark:text-zinc-300" />
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  İsteğe Bağlı Masaüstü Bildirimleri (Windows)
                </h3>
              </div>
              <button
                type="button"
                onClick={handleTestNotification}
                disabled={notifTestBusy || !settings.notificationsEnabled}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-900 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200 text-[11px] font-medium cursor-pointer disabled:opacity-40"
              >
                {notifTestBusy ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <Bell className="w-3 h-3" />
                )}
                Test Bildirimi Gönder
              </button>
            </div>

            <div className="p-5 flex items-center justify-between gap-4">
              <div>
                <h4 className="text-sm font-semibold text-zinc-950 dark:text-white">
                  Windows Masaüstü Bildirimleri
                </h4>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                  Watchdog toparlama, bağlantı kopması/kısayol geçişi ve yeni
                  sürüm uyarılarını Windows bildirim merkezinde gösterir.
                </p>
              </div>
              <ToggleSwitch
                checked={settings.notificationsEnabled}
                onChange={(notificationsEnabled) =>
                  onUpdateSettings({ ...settings, notificationsEnabled })
                }
              />
            </div>

            {settings.notificationsEnabled && (
              <div className="p-5 space-y-3 bg-zinc-50/50 dark:bg-black/30">
                <label className="flex items-center justify-between gap-3 cursor-pointer">
                  <div>
                    <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                      Watchdog &amp; Ağ Toparlama Bildirimleri
                    </div>
                    <div className="text-[11px] text-zinc-500">
                      Motor otomatik yeniden başlatıldığında, uyku sonrası
                      tazeleme yapıldığında veya deneme limiti dolduğunda bildirir.
                    </div>
                  </div>
                  <ToggleSwitch
                    checked={settings.notifyOnWatchdog}
                    onChange={(notifyOnWatchdog) =>
                      onUpdateSettings({ ...settings, notifyOnWatchdog })
                    }
                  />
                </label>

                <label className="flex items-center justify-between gap-3 cursor-pointer pt-2 border-t border-zinc-200/70 dark:border-zinc-800/80">
                  <div>
                    <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                      Bağlantı Kopması &amp; Global Kısayol Bildirimleri
                    </div>
                    <div className="text-[11px] text-zinc-500">
                      Motor beklenmedik kapanırsa veya global kısayolla
                      bağlanıp/kesildiğinde bildirir.
                    </div>
                  </div>
                  <ToggleSwitch
                    checked={settings.notifyOnDisconnect}
                    onChange={(notifyOnDisconnect) =>
                      onUpdateSettings({ ...settings, notifyOnDisconnect })
                    }
                  />
                </label>

                <label className="flex items-center justify-between gap-3 cursor-pointer pt-2 border-t border-zinc-200/70 dark:border-zinc-800/80">
                  <div>
                    <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                      Yeni Güncelleme Bildirimleri
                    </div>
                    <div className="text-[11px] text-zinc-500">
                      GitHub Releases üzerinde yeni bir peepDPI sürümü
                      bulunduğunda bildirir.
                    </div>
                  </div>
                  <ToggleSwitch
                    checked={settings.notifyOnUpdate}
                    onChange={(notifyOnUpdate) =>
                      onUpdateSettings({ ...settings, notifyOnUpdate })
                    }
                  />
                </label>
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 3: General & Test Preferences */}
      {subTab === "general" && (
        <div className="space-y-4">
        <section className="rounded-2xl bg-white dark:bg-[#0f0f11] border border-zinc-200 dark:border-zinc-800 divide-y divide-zinc-200 dark:divide-zinc-800">
          <div className="px-5 py-3.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Çalışma Modu, Test & Sistem Yolu
            </h3>
          </div>

          {/* Default Run Mode */}
          <div className="p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h4 className="text-sm font-semibold text-zinc-950 dark:text-white">
                Varsayılan Çalışma Modu
              </h4>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                Kontrol Paneli açıldığında seçili olacak çalışma yöntemi.
              </p>
            </div>
            <div className="inline-flex p-1 rounded-xl bg-zinc-100 dark:bg-black border border-zinc-200 dark:border-zinc-800">
              <button
                onClick={() =>
                  onUpdateSettings({ ...settings, runMode: "instant" })
                }
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                  settings.runMode === "instant"
                    ? "bg-zinc-950 text-white dark:bg-white dark:text-black"
                    : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
                }`}
              >
                <Zap className="w-3.5 h-3.5" />
                Anlık Mod
              </button>
              <button
                onClick={() =>
                  onUpdateSettings({ ...settings, runMode: "service" })
                }
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                  settings.runMode === "service"
                    ? "bg-zinc-950 text-white dark:bg-white dark:text-black"
                    : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
                }`}
              >
                <Server className="w-3.5 h-3.5" />
                Windows Servisi
              </button>
            </div>
          </div>

          {/* Default Test Target */}
          <div className="p-5 space-y-2.5">
            <div>
              <h4 className="text-sm font-semibold text-zinc-950 dark:text-white">
                Varsayılan Bağlantı Test Hedefi
              </h4>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                Hızlı erişim kontrolü ve Otomatik Profil Testi için başlangıç
                URL adresi.
              </p>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={testUrlDraft}
                onChange={(e) => setTestUrlDraft(e.target.value)}
                placeholder="https://discord.com"
                className="flex-1 bg-zinc-50 dark:bg-black border border-zinc-200 dark:border-zinc-800 rounded-xl px-3.5 py-2 text-xs font-mono text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-zinc-900 dark:focus:border-white"
              />
              <button
                onClick={handleSaveTestUrl}
                className="px-4 py-2 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white dark:bg-white dark:hover:bg-zinc-200 dark:text-black text-xs font-semibold transition-colors cursor-pointer shrink-0"
              >
                {savedUrl ? "Kaydedildi" : "Kaydet"}
              </button>
            </div>
          </div>

          {/* Onboarding Wizard Re-open */}
          <div className="p-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="text-sm font-semibold text-zinc-950 dark:text-white">
                İlk Kurulum Sihirbazı
              </h4>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                3 adımlı rehberle ISS&apos;nize en uygun profili yeniden test
                edip başlangıç ve DoH tercihlerinizi yapılandırabilirsiniz.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenOnboarding}
              className="px-3.5 py-2 rounded-xl bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-900 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-800 text-zinc-950 dark:text-white text-xs font-semibold transition-colors cursor-pointer shrink-0"
            >
              Sihirbazı Aç
            </button>
          </div>

          {/* Binary Directory */}
          {status?.binaryDir && (
            <div className="p-5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="min-w-0">
                <span className="text-zinc-500 dark:text-zinc-400">
                  Çekirdek Klasörü:{" "}
                </span>
                <span className="font-mono text-zinc-800 dark:text-zinc-200 break-all">
                  {status.binaryDir}
                </span>
              </div>
              <button
                onClick={handleCopyBinaryDir}
                className="inline-flex items-center gap-1 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white cursor-pointer shrink-0"
              >
                {copiedPath ? (
                  <>
                    <Check className="w-3.5 h-3.5" /> Kopyalandı
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" /> Yolu Kopyala
                  </>
                )}
              </button>
            </div>
          )}
        </section>

        {/* Backup, Restore & Factory Reset Card */}
        <section className="rounded-2xl bg-white dark:bg-[#0f0f11] border border-zinc-200 dark:border-zinc-800 divide-y divide-zinc-200 dark:divide-zinc-800">
          <div className="px-5 py-3.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Yedekleme &amp; Fabrika Ayarlarına Sıfırlama
            </h3>
          </div>

          <div className="p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="max-w-lg">
              <h4 className="text-sm font-semibold text-zinc-950 dark:text-white">
                Ayarları Yedekle / Geri Yükle (JSON)
              </h4>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                Seçili profil, özel profiller, Blacklist alan adları, kısayol ve
                tüm tercihlerinizi JSON dosyası olarak dışa aktarın veya
                format sonrası tek tıkla geri yükleyin.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <input
                ref={importInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleImportFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={handleExport}
                disabled={backupBusy}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white dark:bg-white dark:hover:bg-zinc-200 dark:text-black text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
              >
                {backupBusy ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <FileDown className="w-3.5 h-3.5" />
                )}
                Dışa Aktar (.json)
              </button>
              <button
                type="button"
                onClick={() => importInputRef.current?.click()}
                disabled={backupBusy}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-900 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-800 text-zinc-950 dark:text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
              >
                <FileUp className="w-3.5 h-3.5" />
                Yedekten Geri Yükle
              </button>
            </div>
          </div>

          <div className="p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="max-w-lg">
                <h4 className="text-sm font-semibold text-zinc-950 dark:text-white">
                  Fabrika Ayarlarına Sıfırla
                </h4>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                  Tüm ayarları, özel profilleri, Blacklist kurallarını ve
                  pencere konumunu ilk kurulum varsayılanlarına döndürür.
                </p>
              </div>
              {!confirmReset && (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  disabled={resetBusy}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-900 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-800 text-zinc-950 dark:text-white text-xs font-semibold transition-colors cursor-pointer shrink-0 disabled:opacity-50"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Ayarları Sıfırla
                </button>
              )}
            </div>

            {confirmReset && (
              <div className="rounded-xl bg-zinc-100 dark:bg-black border border-zinc-300 dark:border-zinc-700 p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-start gap-2 text-xs text-zinc-800 dark:text-zinc-200">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    Özel profiller ve Blacklist dahil tüm yerel peepDPI
                    ayarlarınız varsayılana sıfırlanacak. Devam edilsin mi?
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    disabled={resetBusy}
                    className="px-3 py-1.5 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white cursor-pointer"
                  >
                    Vazgeç
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmReset}
                    disabled={resetBusy}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-950 hover:bg-zinc-800 text-white dark:bg-white dark:hover:bg-zinc-200 dark:text-black text-xs font-semibold cursor-pointer disabled:opacity-50"
                  >
                    {resetBusy && <Loader2 className="w-3 h-3 animate-spin" />}
                    Evet, Sıfırla
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
        </div>
      )}

      {/* TAB 4: Updates & About */}
      {subTab === "updates" && (
        <div className="space-y-4">
          {/* Auto-update preference + seamless update note */}
          <section className="rounded-2xl bg-white dark:bg-[#0f0f11] border border-zinc-200 dark:border-zinc-800 divide-y divide-zinc-200 dark:divide-zinc-800">
            <div className="p-5 flex items-center justify-between gap-4">
              <div>
                <h4 className="text-sm font-semibold text-zinc-950 dark:text-white">
                  Açılışta Otomatik Güncelleme Kontrolü
                </h4>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                  peepDPI açıldığında GitHub Releases üzerinden yeni sürüm olup
                  olmadığını arka planda denetler.
                </p>
              </div>
              <ToggleSwitch
                checked={settings.autoCheckUpdates}
                onChange={(autoCheckUpdates) =>
                  onUpdateSettings({ ...settings, autoCheckUpdates })
                }
              />
            </div>

            <div className="px-5 py-3.5 bg-zinc-50/70 dark:bg-black/50 flex items-start gap-2.5 text-xs text-zinc-600 dark:text-zinc-400 rounded-b-2xl">
              <RefreshCw className="w-4 h-4 text-zinc-900 dark:text-white shrink-0 mt-0.5" />
              <span>
                <strong className="text-zinc-950 dark:text-white">
                  Otomatik Güncelleme:
                </strong>{" "}
                Yeni sürüm kurulduğunda tüm profil ve ayarlarınız korunarak
                sessizce güncellenir ve uygulama otomatik olarak yeniden
                başlatılır.
              </span>
            </div>
          </section>

          {/* About & Live Update Action Card */}
          <section className="rounded-2xl bg-white dark:bg-[#0f0f11] border border-zinc-200 dark:border-zinc-800 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl overflow-hidden border border-zinc-200 dark:border-zinc-700 bg-black shrink-0">
                  <img
                    src={peepLogo}
                    alt="peepDPI"
                    className="w-full h-full object-cover"
                    draggable={false}
                  />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-zinc-950 dark:text-white">
                      peepDPI
                    </h3>
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300">
                      v{APP_VERSION}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                    © 2026 Emir Can (1emircanturan) · Tüm Hakları Saklıdır ·
                    SHA-256 Doğrulamalı Güncelleyici
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={onCheckUpdates}
                  disabled={checkingUpdate || downloadingUpdate}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white dark:bg-white dark:hover:bg-zinc-200 dark:text-black text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                >
                  {checkingUpdate ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Download className="w-3.5 h-3.5" />
                  )}
                  Güncelleme Denetle
                </button>
                <button
                  onClick={() => onNavigate("changelog")}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-900 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white text-xs font-medium transition-colors cursor-pointer"
                >
                  <History className="w-3.5 h-3.5" />
                  Sürüm Notları
                </button>
                <button
                  onClick={() => onOpenExternal(GITHUB_REPO_URL)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-900 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white text-xs font-medium transition-colors cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  GitHub
                </button>
                {status && !status.isAdmin && (
                  <button
                    onClick={onRelaunchAdmin}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white dark:bg-white dark:hover:bg-zinc-200 dark:text-black text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Yönetici Başlat
                  </button>
                )}
              </div>
            </div>

            {/* Inline Update Callout */}
            {updateCheck?.updateAvailable && (
              <div className="rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-semibold">
                    <span>
                      Yeni sürüm hazır: {updateCheck.latestVersion}
                    </span>
                    {updateCheck.checksumUrl && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-medium px-1.5 py-0.5 rounded bg-white/15 dark:bg-black/15">
                        <ShieldCheck className="w-3 h-3" /> SHA-256
                      </span>
                    )}
                  </div>
                  {updateCheck.downloadUrl && updateCheck.assetName ? (
                    <button
                      onClick={() =>
                        onInstallUpdate(
                          updateCheck.downloadUrl!,
                          updateCheck.assetName!,
                          updateCheck.checksumUrl
                        )
                      }
                      disabled={downloadingUpdate}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-zinc-200 text-black dark:bg-black dark:hover:bg-zinc-800 dark:text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                    >
                      <Download className="w-3.5 h-3.5" />
                      {downloadingUpdate
                        ? "Güncelleniyor..."
                        : "Güncelle ve Yeniden Başlat"}
                    </button>
                  ) : (
                    <button
                      onClick={() => onOpenExternal(updateCheck.htmlUrl)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-zinc-200 text-black dark:bg-black dark:hover:bg-zinc-800 dark:text-white text-xs font-semibold cursor-pointer"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      GitHub&apos;da Aç
                    </button>
                  )}
                </div>
                {downloadingUpdate && downloadProgress && (
                  <div className="space-y-1">
                    <div className="text-[10px] font-mono opacity-80">
                      {downloadProgress.status}
                    </div>
                    <div className="h-1.5 rounded-full bg-white/20 dark:bg-black/20 overflow-hidden">
                      <div
                        className="h-full bg-white dark:bg-black transition-all duration-150"
                        style={{
                          width: `${Math.min(100, Math.max(4, downloadProgress.percent))}%`,
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
