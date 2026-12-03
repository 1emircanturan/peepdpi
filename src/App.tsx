import { useCallback, useEffect, useMemo, useState } from "react";
import { CheckCircle2, Download, Sparkles, X, XCircle } from "lucide-react";
import { api } from "./api";
import { AdapterDnsView } from "./components/AdapterDnsView";
import { AutoTestView } from "./components/AutoTestView";
import { BugReportView } from "./components/BugReportView";
import { ChangelogView } from "./components/ChangelogView";
import { DashboardView } from "./components/DashboardView";
import { DiagnosticsLogsView } from "./components/DiagnosticsLogsView";
import { OnboardingModal } from "./components/OnboardingModal";
import { ProfilesView } from "./components/ProfilesView";
import { SettingsView } from "./components/SettingsView";
import { Sidebar } from "./components/Sidebar";
import { Titlebar } from "./components/Titlebar";
import { IS_GLOBAL_EDITION } from "./changelog";
import { LanguageProvider, localizeProfile, resolveLanguage } from "./i18n";
import type {
  AppSettings,
  AppStatus,
  ConnectionProbeResult,
  CustomProfile,
  DefenderExclusionStatus,
  DiagnosticsReport,
  DnsBenchmarkEntry,
  DnsPreset,
  DohStatus,
  EmergencyRecoveryReport,
  GithubRelease,
  IspDetectionResult,
  LanguageMode,
  LogEntry,
  NetworkAdapterInfo,
  Profile,
  ProfileTestResult,
  TabId,
  ThemeMode,
  UpdateCheckResult,
  UpdateDownloadProgress,
} from "./types";

const DEFAULT_SETTINGS: AppSettings = {
  selectedProfileId: IS_GLOBAL_EDITION ? "global_default" : "turkey_default",
  dnsPresetId: IS_GLOBAL_EDITION ? "cloudflare" : "yandex",
  customDns: {
    ipv4: "77.88.8.8",
    ipv4Port: 1253,
    ipv6: "2a02:6b8::feed:0ff",
    ipv6Port: 1253,
  },
  forceDnsRedir: null,
  runMode: "instant",
  minimizeToTray: true,
  testUrl: "https://discord.com",
  theme: "dark",
  language: IS_GLOBAL_EDITION ? "en" : "system",
  autoCheckUpdates: true,
  blacklistEnabled: false,
  blacklistDomains: [],
  customProfiles: [],
  autoConnectOnLaunch: false,
  startMinimizedToTray: false,
  watchdogEnabled: true,
  autoRecoverNetwork: true,
  onboardingCompleted: true,
  hotkeyEnabled: true,
  hotkeyShortcut: "Ctrl+Alt+P",
  notificationsEnabled: true,
  notifyOnWatchdog: true,
  notifyOnDisconnect: true,
  notifyOnUpdate: true,
};

interface Toast {
  id: number;
  kind: "success" | "error";
  message: string;
}

function mergeSettings(raw: Partial<AppSettings>): AppSettings {
  return {
    ...DEFAULT_SETTINGS,
    ...raw,
    theme: (raw.theme as ThemeMode) || "dark",
    language:
      raw.language === "tr" || raw.language === "en" || raw.language === "system"
        ? (raw.language as LanguageMode)
        : IS_GLOBAL_EDITION
        ? "en"
        : "system",
    autoCheckUpdates:
      typeof raw.autoCheckUpdates === "boolean" ? raw.autoCheckUpdates : true,
    blacklistEnabled: Boolean(raw.blacklistEnabled),
    blacklistDomains: Array.isArray(raw.blacklistDomains)
      ? raw.blacklistDomains
      : [],
    customProfiles: Array.isArray(raw.customProfiles) ? raw.customProfiles : [],
    autoConnectOnLaunch: Boolean(raw.autoConnectOnLaunch),
    startMinimizedToTray: Boolean(raw.startMinimizedToTray),
    watchdogEnabled:
      typeof raw.watchdogEnabled === "boolean" ? raw.watchdogEnabled : true,
    autoRecoverNetwork:
      typeof raw.autoRecoverNetwork === "boolean"
        ? raw.autoRecoverNetwork
        : true,
    onboardingCompleted:
      typeof raw.onboardingCompleted === "boolean"
        ? raw.onboardingCompleted
        : false,
    hotkeyEnabled:
      typeof raw.hotkeyEnabled === "boolean" ? raw.hotkeyEnabled : true,
    hotkeyShortcut:
      typeof raw.hotkeyShortcut === "string" && raw.hotkeyShortcut.trim()
        ? raw.hotkeyShortcut
        : "Ctrl+Alt+P",
    notificationsEnabled:
      typeof raw.notificationsEnabled === "boolean"
        ? raw.notificationsEnabled
        : true,
    notifyOnWatchdog:
      typeof raw.notifyOnWatchdog === "boolean" ? raw.notifyOnWatchdog : true,
    notifyOnDisconnect:
      typeof raw.notifyOnDisconnect === "boolean"
        ? raw.notifyOnDisconnect
        : true,
    notifyOnUpdate:
      typeof raw.notifyOnUpdate === "boolean" ? raw.notifyOnUpdate : true,
  };
}

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>("dashboard");
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [dnsPresets, setDnsPresets] = useState<DnsPreset[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [status, setStatus] = useState<AppStatus | null>(null);
  const [commandPreview, setCommandPreview] = useState("goodbyedpi.exe ...");
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [busy, setBusy] = useState(false);

  const [probeResult, setProbeResult] = useState<ConnectionProbeResult | null>(
    null
  );
  const [probing, setProbing] = useState(false);
  const [testResults, setTestResults] = useState<ProfileTestResult[]>([]);
  const [testing, setTesting] = useState(false);

  const [adapters, setAdapters] = useState<NetworkAdapterInfo[]>([]);
  const [adaptersLoading, setAdaptersLoading] = useState(false);
  const [dohStatus, setDohStatus] = useState<DohStatus | null>(null);
  const [dnsBenchResults, setDnsBenchResults] = useState<DnsBenchmarkEntry[]>(
    []
  );
  const [dnsBenchLoading, setDnsBenchLoading] = useState(false);
  const [ispResult, setIspResult] = useState<IspDetectionResult | null>(null);
  const [detectingIsp, setDetectingIsp] = useState(false);

  const [diagnostics, setDiagnostics] = useState<DiagnosticsReport | null>(
    null
  );
  const [diagLoading, setDiagLoading] = useState(false);
  const [defenderStatus, setDefenderStatus] =
    useState<DefenderExclusionStatus | null>(null);
  const [defenderBusy, setDefenderBusy] = useState(false);
  const [recoveryBusy, setRecoveryBusy] = useState(false);
  const [recoveryReport, setRecoveryReport] =
    useState<EmergencyRecoveryReport | null>(null);

  const [showOnboarding, setShowOnboarding] = useState(false);

  // GitHub Releases & Updater state
  const [releases, setReleases] = useState<GithubRelease[]>([]);
  const [releasesLoading, setReleasesLoading] = useState(false);
  const [releasesError, setReleasesError] = useState<string | null>(null);
  const [updateCheck, setUpdateCheck] = useState<UpdateCheckResult | null>(
    null
  );
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [downloadingUpdate, setDownloadingUpdate] = useState(false);
  const [downloadProgress, setDownloadProgress] =
    useState<UpdateDownloadProgress | null>(null);
  const [dismissedUpdateBanner, setDismissedUpdateBanner] = useState(false);

  const [toast, setToast] = useState<Toast | null>(null);
  const [systemPrefersDark, setSystemPrefersDark] = useState(() =>
    window.matchMedia("(prefers-color-scheme: dark)").matches
  );

  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  const resolvedTheme: "dark" | "light" =
    settings.theme === "system"
      ? systemPrefersDark
        ? "dark"
        : "light"
      : settings.theme;

  useEffect(() => {
    const root = document.documentElement;
    if (resolvedTheme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [resolvedTheme]);

  const showToast = useCallback(
    (kind: "success" | "error", message: string) => {
      const id = Date.now();
      setToast({ id, kind, message });
      setTimeout(() => {
        setToast((prev) => (prev?.id === id ? null : prev));
      }, 4200);
    },
    []
  );

  const refreshStatus = useCallback(async () => {
    try {
      const st = await api.getStatus();
      setStatus(st);
      setTesting(st.testing);
    } catch {
      // ignore transient refresh failure
    }
  }, []);

  const refreshProfiles = useCallback(async (selectedId?: string) => {
    try {
      const pList = await api.getProfiles();
      setProfiles(pList);
      if (selectedId) {
        const preview = await api.previewCommand(selectedId);
        setCommandPreview(preview);
      }
    } catch {
      // ignore
    }
  }, []);

  const refreshAdapters = useCallback(async () => {
    setAdaptersLoading(true);
    try {
      const [list, doh] = await Promise.all([
        api.getNetworkAdapters(),
        api.getDohStatus().catch(() => null),
      ]);
      setAdapters(list);
      if (doh) setDohStatus(doh);
    } catch (e) {
      showToast("error", String(e));
    } finally {
      setAdaptersLoading(false);
    }
  }, [showToast]);

  const refreshDiagnostics = useCallback(async () => {
    setDiagLoading(true);
    try {
      const [rep, def] = await Promise.all([
        api.getDiagnostics(),
        api.getDefenderExclusionStatus().catch(() => null),
      ]);
      setDiagnostics(rep);
      if (def) setDefenderStatus(def);
    } catch (e) {
      showToast("error", String(e));
    } finally {
      setDiagLoading(false);
    }
  }, [showToast]);

  const refreshReleases = useCallback(async () => {
    setReleasesLoading(true);
    setReleasesError(null);
    try {
      const list = await api.fetchGithubReleases();
      setReleases(list);
    } catch (e) {
      setReleasesError(String(e));
    } finally {
      setReleasesLoading(false);
    }
  }, []);

  const handleCheckUpdates = useCallback(
    async (silent = false) => {
      setCheckingUpdate(true);
      try {
        const res = await api.checkForUpdates();
        setUpdateCheck(res);
        if (res.updateAvailable) {
          setDismissedUpdateBanner(false);
          if (!silent) {
            showToast(
              "success",
              `Yeni sürüm bulundu: ${res.latestVersion}`
            );
          }
        } else if (!silent) {
          showToast("success", `peepDPI güncel (${res.currentVersion}).`);
        }
      } catch (e) {
        if (!silent) {
          showToast("error", String(e));
        }
      } finally {
        setCheckingUpdate(false);
      }
    },
    [showToast]
  );

  const handleInstallUpdate = useCallback(
    async (
      downloadUrl: string,
      assetName: string,
      checksumUrl?: string | null
    ) => {
      setDownloadingUpdate(true);
      setDownloadProgress({
        downloaded: 0,
        total: null,
        percent: 0,
        status: "Bağlanılıyor...",
      });
      try {
        await api.downloadAndInstallUpdate(
          downloadUrl,
          assetName,
          checksumUrl
        );
      } catch (e) {
        showToast("error", String(e));
        setDownloadingUpdate(false);
        setDownloadProgress(null);
      }
    },
    [showToast]
  );

  const handleOpenExternal = useCallback(
    async (url: string) => {
      try {
        await api.openExternalUrl(url);
      } catch (e) {
        showToast("error", String(e));
      }
    },
    [showToast]
  );

  // Initial load + event subscriptions
  useEffect(() => {
    let unlistenLog: (() => void) | undefined;
    let unlistenStatus: (() => void) | undefined;
    let unlistenSettings: (() => void) | undefined;
    let unlistenTest: (() => void) | undefined;
    let unlistenUpdate: (() => void) | undefined;

    (async () => {
      let autoCheck = true;
      let storeBuild = false;
      try {
        const [pList, dList, savedSettings, st, initialLogs] =
          await Promise.all([
            api.getProfiles(),
            api.getDnsPresets(),
            api.getSettings(),
            api.getStatus(),
            api.getLogs(),
          ]);
        setProfiles(pList);
        setDnsPresets(dList);
        const merged = mergeSettings(savedSettings);
        setSettings(merged);
        autoCheck = merged.autoCheckUpdates;
        storeBuild = Boolean(st.isStoreBuild);
        if (!merged.onboardingCompleted) {
          setShowOnboarding(true);
        }
        setStatus(st);
        setLogs(initialLogs);

        const preview = await api.previewCommand(merged.selectedProfileId);
        setCommandPreview(preview);
      } catch (e) {
        showToast("error", `Başlangıç verileri yüklenemedi: ${String(e)}`);
      }

      refreshDiagnostics();
      refreshAdapters();
      refreshReleases();
      if (autoCheck && !storeBuild) {
        handleCheckUpdates(true);
      }

      unlistenLog = await api.onLogEntry((entry) => {
        setLogs((prev) => [...prev.slice(-499), entry]);
      });
      unlistenStatus = await api.onStatusChanged((st) => {
        setStatus(st);
        setTesting(st.testing);
      });
      unlistenSettings = await api.onSettingsChanged((nextRaw) => {
        const merged = mergeSettings(nextRaw);
        setSettings(merged);
        refreshProfiles(merged.selectedProfileId);
      });
      unlistenTest = await api.onAutoTestProgress((res) => {
        setTestResults(res);
      });
      unlistenUpdate = await api.onUpdateDownloadProgress((prog) => {
        setDownloadProgress(prog);
      });
    })();

    const poll = setInterval(() => {
      refreshStatus();
    }, 3500);

    return () => {
      clearInterval(poll);
      unlistenLog?.();
      unlistenStatus?.();
      unlistenSettings?.();
      unlistenTest?.();
      unlistenUpdate?.();
    };
  }, [
    handleCheckUpdates,
    refreshAdapters,
    refreshDiagnostics,
    refreshProfiles,
    refreshReleases,
    refreshStatus,
    showToast,
  ]);

  const handleUpdateSettings = useCallback(
    async (next: AppSettings) => {
      setSettings(next);
      try {
        await api.updateSettings(next);
        const preview = await api.previewCommand(next.selectedProfileId);
        setCommandPreview(preview);
      } catch (e) {
        showToast("error", String(e));
      }
    },
    [showToast]
  );

  const handleSaveCustomProfile = useCallback(
    async (profile: CustomProfile) => {
      try {
        const next = await api.saveCustomProfile(profile);
        const merged = mergeSettings(next);
        setSettings(merged);
        await refreshProfiles(merged.selectedProfileId);
        showToast("success", `Özel profil kaydedildi: ${profile.name}`);
      } catch (e) {
        showToast("error", String(e));
        throw e;
      }
    },
    [refreshProfiles, showToast]
  );

  const handleDeleteCustomProfile = useCallback(
    async (profileId: string) => {
      try {
        const next = await api.deleteCustomProfile(profileId);
        const merged = mergeSettings(next);
        setSettings(merged);
        await refreshProfiles(merged.selectedProfileId);
        showToast("success", "Özel profil silindi.");
      } catch (e) {
        showToast("error", String(e));
      }
    },
    [refreshProfiles, showToast]
  );

  const handleToggleAutostart = useCallback(
    async (enabled: boolean) => {
      try {
        const st = await api.setAutostartEnabled(enabled);
        setStatus(st);
        showToast(
          "success",
          enabled
            ? "Windows başlangıcında otomatik başlatma etkinleştirildi."
            : "Windows başlangıcında otomatik başlatma kapatıldı."
        );
      } catch (e) {
        showToast("error", String(e));
      }
    },
    [showToast]
  );

  const handleToggleConnect = useCallback(async () => {
    setBusy(true);
    try {
      if (settings.runMode === "service") {
        if (status?.service.running) {
          const st = await api.stopService();
          setStatus(st);
          showToast("success", "peepDPI Windows servisi durduruldu.");
        } else if (status?.service.installed) {
          const st = await api.startService();
          setStatus(st);
          showToast("success", "peepDPI Windows servisi başlatıldı.");
        } else {
          const st = await api.installService(settings.selectedProfileId);
          setStatus(st);
          showToast(
            "success",
            "Windows servisi kuruldu ve otomatik başlangıç aktif edildi."
          );
        }
      } else {
        if (status?.instantRunning) {
          const st = await api.stopInstant();
          setStatus(st);
          showToast("success", "peepDPI durduruldu.");
        } else {
          const st = await api.startInstant(settings.selectedProfileId);
          setStatus(st);
          showToast("success", "peepDPI anlık modda başlatıldı.");
        }
      }
    } catch (e) {
      showToast("error", String(e));
    } finally {
      setBusy(false);
    }
  }, [settings, status, showToast]);

  const handleApplyAndConnect = useCallback(
    async (profileId: string) => {
      const next: AppSettings = { ...settings, selectedProfileId: profileId };
      await handleUpdateSettings(next);
      setBusy(true);
      try {
        const st =
          next.runMode === "service"
            ? await api.installService(profileId)
            : await api.startInstant(profileId);
        setStatus(st);
        setActiveTab("dashboard");
        showToast("success", "Profil uygulandı ve bağlantı başlatıldı.");
      } catch (e) {
        showToast("error", String(e));
      } finally {
        setBusy(false);
      }
    },
    [handleUpdateSettings, settings, showToast]
  );

  const handleInstallService = useCallback(async () => {
    setBusy(true);
    try {
      const st = await api.installService(settings.selectedProfileId);
      setStatus(st);
      showToast("success", "peepDPI Windows servisi kuruldu ve başlatıldı.");
    } catch (e) {
      showToast("error", String(e));
    } finally {
      setBusy(false);
    }
  }, [settings.selectedProfileId, showToast]);

  const handleStartService = useCallback(async () => {
    setBusy(true);
    try {
      const st = await api.startService();
      setStatus(st);
      showToast("success", "peepDPI Windows servisi başlatıldı.");
    } catch (e) {
      showToast("error", String(e));
    } finally {
      setBusy(false);
    }
  }, [showToast]);

  const handleStopService = useCallback(async () => {
    setBusy(true);
    try {
      const st = await api.stopService();
      setStatus(st);
      showToast("success", "peepDPI Windows servisi durduruldu.");
    } catch (e) {
      showToast("error", String(e));
    } finally {
      setBusy(false);
    }
  }, [showToast]);

  const handleRemoveService = useCallback(async () => {
    setBusy(true);
    try {
      const st = await api.removeService();
      setStatus(st);
      refreshDiagnostics();
      showToast(
        "success",
        "GoodbyeDPI ve WinDivert servisleri sistemden temizlendi."
      );
    } catch (e) {
      showToast("error", String(e));
    } finally {
      setBusy(false);
    }
  }, [refreshDiagnostics, showToast]);

  const handleRelaunchAdmin = useCallback(async () => {
    try {
      await api.relaunchAsAdmin();
    } catch (e) {
      showToast("error", String(e));
    }
  }, [showToast]);

  const handleProbeConnection = useCallback(
    async (url: string) => {
      setProbing(true);
      try {
        const res = await api.testConnection(url);
        setProbeResult(res);
      } catch (e) {
        showToast("error", String(e));
      } finally {
        setProbing(false);
      }
    },
    [showToast]
  );

  const handleStartAutoTest = useCallback(
    async (targetUrls: string[], includeCustomProfiles = true) => {
      setTesting(true);
      setTestResults([]);
      const primaryUrl = targetUrls[0];
      if (primaryUrl && primaryUrl !== settings.testUrl) {
        handleUpdateSettings({ ...settings, testUrl: primaryUrl });
      }
      try {
        const res = await api.runAutoProfileTest(
          targetUrls,
          includeCustomProfiles
        );
        setTestResults(res);
        const working = res.filter((r) => r.status === "success").length;
        showToast(
          working > 0 ? "success" : "error",
          working > 0
            ? `Test tamamlandı: ${working} çalışan profil bulundu.`
            : "Test tamamlandı: Hiçbir profil hedeflere ulaşamadı."
        );
      } catch (e) {
        showToast("error", String(e));
      } finally {
        setTesting(false);
        refreshStatus();
      }
    },
    [handleUpdateSettings, refreshStatus, settings, showToast]
  );

  const handleCancelAutoTest = useCallback(async () => {
    await api.cancelAutoProfileTest();
  }, []);

  const handleApplyAdapterDns = useCallback(
    async (adapterName: string, primary: string, secondary?: string) => {
      try {
        const msg = await api.applyAdapterDns(adapterName, primary, secondary);
        showToast("success", msg);
        await refreshAdapters();
      } catch (e) {
        showToast("error", String(e));
      }
    },
    [refreshAdapters, showToast]
  );

  const handleResetAdapterDns = useCallback(
    async (adapterName: string) => {
      try {
        const msg = await api.resetAdapterDns(adapterName);
        showToast("success", msg);
        await refreshAdapters();
      } catch (e) {
        showToast("error", String(e));
      }
    },
    [refreshAdapters, showToast]
  );

  const handleFlushDns = useCallback(async () => {
    try {
      const msg = await api.flushDns();
      showToast("success", msg);
    } catch (e) {
      showToast("error", String(e));
    }
  }, [showToast]);

  const handleApplyAdapterDoh = useCallback(
    async (
      adapterName: string,
      providerId: string,
      allowFallback: boolean
    ) => {
      try {
        const msg = await api.applyAdapterDnsDoh(
          adapterName,
          providerId,
          allowFallback
        );
        showToast("success", msg);
        await refreshAdapters();
      } catch (e) {
        showToast("error", String(e));
      }
    },
    [refreshAdapters, showToast]
  );

  const handleDisableAdapterDoh = useCallback(
    async (providerId?: string | null) => {
      try {
        const msg = await api.disableAdapterDoh(providerId);
        showToast("success", msg);
        await refreshAdapters();
      } catch (e) {
        showToast("error", String(e));
      }
    },
    [refreshAdapters, showToast]
  );

  const handleRunDnsBenchmark = useCallback(async () => {
    setDnsBenchLoading(true);
    try {
      const results = await api.runDnsBenchmark();
      setDnsBenchResults(results);
      const best = results.find((r) => r.reachable);
      if (best) {
        showToast(
          "success",
          `En hızlı DNS: ${best.name} (${best.latencyMs} ms)`
        );
      } else {
        showToast("error", "DNS hız testi yanıt alamadı.");
      }
    } catch (e) {
      showToast("error", String(e));
    } finally {
      setDnsBenchLoading(false);
    }
  }, [showToast]);

  const handleDetectIsp = useCallback(async () => {
    setDetectingIsp(true);
    try {
      const res = await api.detectIsp();
      setIspResult(res);
      showToast("success", `İSS: ${res.isp} → ${res.recommendedProfileName}`);
    } catch (e) {
      showToast("error", String(e));
    } finally {
      setDetectingIsp(false);
    }
  }, [showToast]);

  const handleToggleDefenderExclusion = useCallback(
    async (add: boolean) => {
      setDefenderBusy(true);
      try {
        const updated = await api.setDefenderExclusion(add);
        setDefenderStatus(updated);
        showToast(
          "success",
          add
            ? "peepDPI motor klasörü Windows Defender dışlama listesine eklendi."
            : "peepDPI motor klasörü Windows Defender dışlama listesinden kaldırıldı."
        );
      } catch (e) {
        showToast("error", String(e));
      } finally {
        setDefenderBusy(false);
      }
    },
    [showToast]
  );

  const handleRunEmergencyRecovery = useCallback(async () => {
    setRecoveryBusy(true);
    try {
      const report = await api.emergencyNetworkRecovery();
      setRecoveryReport(report);
      showToast(
        report.allOk ? "success" : "error",
        report.allOk
          ? "Acil Ağ Kurtarma tamamlandı: tüm servisler ve DNS ayarları sıfırlandı."
          : "Acil Ağ Kurtarma kısmen tamamlandı; adımları kontrol edin."
      );
      await Promise.all([
        refreshStatus(),
        refreshAdapters(),
        refreshDiagnostics(),
      ]);
    } catch (e) {
      showToast("error", String(e));
    } finally {
      setRecoveryBusy(false);
    }
  }, [refreshAdapters, refreshDiagnostics, refreshStatus, showToast]);

  const handleCompleteOnboarding = useCallback(
    async (options: {
      selectedProfileId: string;
      enableAutostart: boolean;
      autoConnectOnLaunch: boolean;
      dohProviderId: string | null;
      connectNow: boolean;
    }) => {
      const nextSettings: AppSettings = {
        ...settings,
        selectedProfileId: options.selectedProfileId,
        autoConnectOnLaunch: options.autoConnectOnLaunch,
        onboardingCompleted: true,
      };
      await handleUpdateSettings(nextSettings);

      if (status?.isAdmin) {
        if (options.enableAutostart !== status.autostartEnabled) {
          try {
            const st = await api.setAutostartEnabled(options.enableAutostart);
            setStatus(st);
          } catch (e) {
            showToast("error", String(e));
          }
        }
        if (options.dohProviderId && adapters[0]) {
          try {
            await api.applyAdapterDnsDoh(
              adapters[0].name,
              options.dohProviderId,
              true
            );
            await refreshAdapters();
          } catch (e) {
            showToast("error", String(e));
          }
        }
      }

      setShowOnboarding(false);

      if (options.connectNow && status?.isAdmin) {
        setBusy(true);
        try {
          const st = await api.startInstant(options.selectedProfileId);
          setStatus(st);
          setActiveTab("dashboard");
          showToast("success", "Kurulum tamamlandı ve peepDPI bağlandı!");
        } catch (e) {
          showToast("error", String(e));
        } finally {
          setBusy(false);
        }
      } else {
        showToast("success", "İlk kurulum tercihleri kaydedildi.");
      }
    },
    [adapters, handleUpdateSettings, refreshAdapters, settings, showToast, status]
  );

  const handleDismissOnboarding = useCallback(async () => {
    setShowOnboarding(false);
    if (!settings.onboardingCompleted) {
      await handleUpdateSettings({ ...settings, onboardingCompleted: true });
    }
  }, [handleUpdateSettings, settings]);

  const handleSendTestNotification = useCallback(async () => {
    try {
      const msg = await api.sendTestNotification();
      showToast("success", msg);
    } catch (e) {
      showToast("error", String(e));
    }
  }, [showToast]);

  const handleExportSettings = useCallback(async () => {
    try {
      const json = await api.exportSettingsJson();
      const blob = new Blob([json], { type: "application/json;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const stamp = new Date().toISOString().slice(0, 10);
      const a = document.createElement("a");
      a.href = url;
      a.download = `peepdpi-yedek-${stamp}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast(
        "success",
        `Ayarlar dışa aktarıldı (peepdpi-yedek-${stamp}.json).`
      );
    } catch (e) {
      showToast("error", String(e));
    }
  }, [showToast]);

  const handleImportSettings = useCallback(
    async (jsonText: string) => {
      try {
        const next = await api.importSettingsJson(jsonText);
        const merged = mergeSettings(next);
        setSettings(merged);
        await Promise.all([
          refreshProfiles(merged.selectedProfileId),
          refreshStatus(),
        ]);
        showToast("success", "Ayar yedeği doğrulandı ve başarıyla geri yüklendi.");
      } catch (e) {
        showToast("error", String(e));
      }
    },
    [refreshProfiles, refreshStatus, showToast]
  );

  const handleResetSettings = useCallback(async () => {
    try {
      const next = await api.resetSettingsToDefault();
      const merged = mergeSettings(next);
      setSettings(merged);
      await Promise.all([
        refreshProfiles(merged.selectedProfileId),
        refreshStatus(),
      ]);
      showToast("success", "Tüm yerel ayarlar fabrika varsayılanlarına sıfırlandı.");
    } catch (e) {
      showToast("error", String(e));
    }
  }, [refreshProfiles, refreshStatus, showToast]);

  const handleClearLogs = useCallback(async () => {
    await api.clearLogs();
    setLogs([]);
  }, []);

  const hasDiagWarning = useMemo(() => {
    if (!diagnostics) return false;
    return diagnostics.checks.some((c) => c.status !== "ok");
  }, [diagnostics]);

  const updateAvailable =
    !status?.isStoreBuild && Boolean(updateCheck?.updateAvailable);

  const resolvedLang = resolveLanguage(
    settings.language,
    status?.edition || (IS_GLOBAL_EDITION ? "global" : "turkey")
  );

  const activeProfileLabel = useMemo(() => {
    const id = status?.activeProfileId ?? settings.selectedProfileId;
    const found = profiles.find((p) => p.id === id);
    return found ? localizeProfile(found, resolvedLang).shortLabel : undefined;
  }, [profiles, resolvedLang, settings.selectedProfileId, status?.activeProfileId]);

  return (
    <LanguageProvider lang={resolvedLang}>
    <div className="h-screen w-screen flex flex-col bg-[#f6f6f7] dark:bg-[#050505] text-zinc-950 dark:text-zinc-100 overflow-hidden transition-colors border border-zinc-200 dark:border-zinc-800/80">
      <Titlebar
        status={status}
        activeProfileLabel={activeProfileLabel}
        onQuickToggleLanguage={(language) =>
          handleUpdateSettings({ ...settings, language })
        }
      />

      <div className="flex-1 flex min-h-0 overflow-hidden">
        <Sidebar
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          status={status}
          resolvedTheme={resolvedTheme}
          onQuickToggleTheme={(theme) =>
            handleUpdateSettings({ ...settings, theme })
          }
          onRelaunchAdmin={handleRelaunchAdmin}
          hasDiagWarning={hasDiagWarning}
          updateAvailable={updateAvailable}
        />

        <main className="flex-1 overflow-y-auto bg-grid-subtle p-6 relative">
          {/* Global New Update Notification Bar */}
          {updateAvailable &&
            updateCheck &&
            !dismissedUpdateBanner &&
            activeTab !== "changelog" && (
              <div className="max-w-4xl mx-auto mb-5 rounded-2xl bg-zinc-950 text-white dark:bg-white dark:text-black px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-sm">
                <div className="flex items-center gap-2.5 text-xs min-w-0">
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span className="font-semibold truncate">
                    peepDPI {updateCheck.latestVersion} yayınlandı!
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => setActiveTab("changelog")}
                    className="px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 dark:bg-black/10 dark:hover:bg-black/20 text-[11px] font-medium cursor-pointer"
                  >
                    Notları Gör
                  </button>
                  {updateCheck.downloadUrl && updateCheck.assetName && (
                    <button
                      onClick={() => {
                        setActiveTab("changelog");
                        handleInstallUpdate(
                          updateCheck.downloadUrl!,
                          updateCheck.assetName!,
                          updateCheck.checksumUrl
                        );
                      }}
                      disabled={downloadingUpdate}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white hover:bg-zinc-200 text-black dark:bg-black dark:hover:bg-zinc-800 dark:text-white text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                    >
                      <Download className="w-3 h-3" />
                      Güncelle ve Yeniden Başlat
                    </button>
                  )}
                  <button
                    onClick={() => setDismissedUpdateBanner(true)}
                    className="p-1 rounded-lg opacity-70 hover:opacity-100 cursor-pointer"
                    aria-label="Kapat"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

          {activeTab === "dashboard" && (
            <DashboardView
              status={status}
              settings={settings}
              profiles={profiles}
              commandPreview={commandPreview}
              busy={busy}
              probeResult={probeResult}
              probing={probing}
              ispResult={ispResult}
              detectingIsp={detectingIsp}
              onChangeMode={(runMode) =>
                handleUpdateSettings({ ...settings, runMode })
              }
              onSelectProfile={(selectedProfileId) =>
                handleUpdateSettings({ ...settings, selectedProfileId })
              }
              onApplyAndConnect={handleApplyAndConnect}
              onDetectIsp={handleDetectIsp}
              onToggleConnect={handleToggleConnect}
              onInstallService={handleInstallService}
              onStartService={handleStartService}
              onStopService={handleStopService}
              onRemoveService={handleRemoveService}
              onRelaunchAdmin={handleRelaunchAdmin}
              onProbeConnection={handleProbeConnection}
              onNavigate={setActiveTab}
            />
          )}

          {activeTab === "profiles" && (
            <ProfilesView
              profiles={profiles}
              dnsPresets={dnsPresets}
              settings={settings}
              status={status}
              commandPreview={commandPreview}
              busy={busy}
              onUpdateSettings={handleUpdateSettings}
              onSaveCustomProfile={handleSaveCustomProfile}
              onDeleteCustomProfile={handleDeleteCustomProfile}
              onApplyAndConnect={handleApplyAndConnect}
            />
          )}

          {activeTab === "autotest" && (
            <AutoTestView
              testing={testing}
              isAdmin={Boolean(status?.isAdmin)}
              defaultUrl={settings.testUrl}
              customProfileCount={settings.customProfiles.length}
              results={testResults}
              onStartTest={handleStartAutoTest}
              onCancelTest={handleCancelAutoTest}
              onApplyProfileAndConnect={handleApplyAndConnect}
            />
          )}

          {activeTab === "adapter-dns" && (
            <AdapterDnsView
              adapters={adapters}
              dohStatus={dohStatus}
              loading={adaptersLoading}
              isAdmin={Boolean(status?.isAdmin)}
              dnsBenchResults={dnsBenchResults}
              dnsBenchLoading={dnsBenchLoading}
              onRefresh={refreshAdapters}
              onRunDnsBenchmark={handleRunDnsBenchmark}
              onSelectBuiltinDnsPreset={(dnsPresetId) => {
                handleUpdateSettings({ ...settings, dnsPresetId });
                showToast(
                  "success",
                  resolvedLang === "en"
                    ? `Built-in DNS preset updated (${dnsPresetId}).`
                    : `Dahili DNS sunucusu güncellendi (${dnsPresetId}).`
                );
              }}
              onApplyDns={handleApplyAdapterDns}
              onResetDhcp={handleResetAdapterDns}
              onFlushDns={handleFlushDns}
              onApplyDoh={handleApplyAdapterDoh}
              onDisableDoh={handleDisableAdapterDoh}
            />
          )}

          {activeTab === "diagnostics" && (
            <DiagnosticsLogsView
              isAdmin={Boolean(status?.isAdmin)}
              diagnostics={diagnostics}
              diagLoading={diagLoading}
              defenderStatus={defenderStatus}
              defenderBusy={defenderBusy}
              recoveryBusy={recoveryBusy}
              recoveryReport={recoveryReport}
              logs={logs}
              onRunDiagnostics={refreshDiagnostics}
              onClearLogs={handleClearLogs}
              onRelaunchAdmin={handleRelaunchAdmin}
              onCleanWinDivert={handleRemoveService}
              onToggleDefenderExclusion={handleToggleDefenderExclusion}
              onRunEmergencyRecovery={handleRunEmergencyRecovery}
              onOpenBugReport={() => setActiveTab("bug-report")}
            />
          )}

          {activeTab === "changelog" && (
            <ChangelogView
              releases={releases}
              releasesLoading={releasesLoading}
              releasesError={releasesError}
              updateCheck={updateCheck}
              checkingUpdate={checkingUpdate}
              downloadingUpdate={downloadingUpdate}
              downloadProgress={downloadProgress}
              isStoreBuild={Boolean(status?.isStoreBuild)}
              onRefreshReleases={refreshReleases}
              onCheckUpdates={() => handleCheckUpdates(false)}
              onInstallUpdate={handleInstallUpdate}
              onOpenExternal={handleOpenExternal}
            />
          )}

          {activeTab === "bug-report" && (
            <BugReportView
              onOpenExternal={handleOpenExternal}
              onNotify={showToast}
            />
          )}

          {activeTab === "settings" && (
            <SettingsView
              settings={settings}
              status={status}
              updateCheck={updateCheck}
              checkingUpdate={checkingUpdate}
              downloadingUpdate={downloadingUpdate}
              downloadProgress={downloadProgress}
              onUpdateSettings={handleUpdateSettings}
              onToggleAutostart={handleToggleAutostart}
              onCheckUpdates={() => handleCheckUpdates(false)}
              onInstallUpdate={handleInstallUpdate}
              onOpenExternal={handleOpenExternal}
              onRelaunchAdmin={handleRelaunchAdmin}
              onNavigate={setActiveTab}
              onOpenOnboarding={() => setShowOnboarding(true)}
              onSendTestNotification={handleSendTestNotification}
              onExportSettings={handleExportSettings}
              onImportSettings={handleImportSettings}
              onResetSettings={handleResetSettings}
            />
          )}

          {/* First-Run Setup Wizard */}
          <OnboardingModal
            open={showOnboarding}
            settings={settings}
            status={status}
            profiles={profiles}
            adapters={adapters}
            dohStatus={dohStatus}
            testing={testing}
            testResults={testResults}
            onChangeTheme={(theme) =>
              handleUpdateSettings({ ...settings, theme })
            }
            onRelaunchAdmin={handleRelaunchAdmin}
            onStartQuickTest={(urls) => handleStartAutoTest(urls, true)}
            onCancelTest={handleCancelAutoTest}
            onComplete={handleCompleteOnboarding}
            onDismiss={handleDismissOnboarding}
          />

          {/* Floating Monochrome Toast */}
          {toast && (
            <div
              className={`fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-2xl border shadow-2xl text-xs font-medium max-w-md backdrop-blur-md transition-all ${
                toast.kind === "success"
                  ? "bg-zinc-950 text-white border-zinc-800 dark:bg-white dark:text-black dark:border-zinc-200"
                  : "bg-white text-zinc-950 border-zinc-900 dark:bg-zinc-950 dark:text-white dark:border-white"
              }`}
            >
              {toast.kind === "success" ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <XCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{toast.message}</span>
            </div>
          )}
        </main>
      </div>
    </div>
    </LanguageProvider>
  );
}
