import { invoke } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import type {
  AppSettings,
  AppStatus,
  BugReportBuildResult,
  BugReportCategory,
  BugReportSubmission,
  BugReportSuggestion,
  ConnectionProbeResult,
  CustomProfile,
  DiagnosticsReport,
  DnsPreset,
  GithubRelease,
  LogEntry,
  NetworkAdapterInfo,
  Profile,
  ProfileTestResult,
  UpdateCheckResult,
  UpdateDownloadProgress,
} from "./types";

export const api = {
  getProfiles: () => invoke<Profile[]>("get_profiles"),
  getDnsPresets: () => invoke<DnsPreset[]>("get_dns_presets_cmd"),
  getSettings: () => invoke<AppSettings>("get_settings"),
  updateSettings: (settings: AppSettings) =>
    invoke<AppSettings>("update_settings", { settings }),
  saveCustomProfile: (profile: CustomProfile) =>
    invoke<AppSettings>("save_custom_profile", { profile }),
  deleteCustomProfile: (profileId: string) =>
    invoke<AppSettings>("delete_custom_profile", { profileId }),
  previewCommand: (profileId: string) =>
    invoke<string>("preview_command", { profileId }),
  getStatus: () => invoke<AppStatus>("get_status"),

  startInstant: (profileId?: string) =>
    invoke<AppStatus>("start_instant", { profileId: profileId ?? null }),
  stopInstant: () => invoke<AppStatus>("stop_instant"),

  installService: (profileId?: string) =>
    invoke<AppStatus>("install_service", { profileId: profileId ?? null }),
  startService: () => invoke<AppStatus>("start_service"),
  stopService: () => invoke<AppStatus>("stop_service"),
  removeService: () => invoke<AppStatus>("remove_service"),
  setAutostartEnabled: (enabled: boolean) =>
    invoke<AppStatus>("set_autostart_enabled", { enabled }),

  getLogs: () => invoke<LogEntry[]>("get_logs"),
  clearLogs: () => invoke<void>("clear_logs"),
  relaunchAsAdmin: () => invoke<void>("relaunch_as_admin"),

  testConnection: (url: string) =>
    invoke<ConnectionProbeResult>("test_connection", { url }),
  runAutoProfileTest: (targetUrl: string) =>
    invoke<ProfileTestResult[]>("run_auto_profile_test", { targetUrl }),
  cancelAutoProfileTest: () => invoke<void>("cancel_auto_profile_test"),

  getNetworkAdapters: () =>
    invoke<NetworkAdapterInfo[]>("get_network_adapters"),
  applyAdapterDns: (adapterName: string, primary: string, secondary?: string) =>
    invoke<string>("apply_adapter_dns", {
      adapterName,
      primary,
      secondary: secondary || null,
    }),
  resetAdapterDns: (adapterName: string) =>
    invoke<string>("reset_adapter_dns", { adapterName }),
  flushDns: () => invoke<string>("flush_dns"),

  getDiagnostics: () => invoke<DiagnosticsReport>("get_diagnostics"),

  fetchGithubReleases: () => invoke<GithubRelease[]>("fetch_github_releases"),
  checkForUpdates: () => invoke<UpdateCheckResult>("check_for_updates"),
  downloadAndInstallUpdate: (
    downloadUrl: string,
    assetName: string,
    checksumUrl?: string | null
  ) =>
    invoke<void>("download_and_install_update", {
      downloadUrl,
      assetName,
      checksumUrl: checksumUrl ?? null,
    }),
  openExternalUrl: (url: string) => invoke<void>("open_external_url", { url }),

  getBugReportSuggestion: (category?: BugReportCategory) =>
    invoke<BugReportSuggestion>("get_bug_report_suggestion", {
      category: category ?? null,
    }),
  prepareBugReport: (submission: BugReportSubmission) =>
    invoke<BugReportBuildResult>("prepare_bug_report", { submission }),
  openBugReportIssue: (submission: BugReportSubmission) =>
    invoke<BugReportBuildResult>("open_bug_report_issue", { submission }),

  onLogEntry: (cb: (entry: LogEntry) => void): Promise<UnlistenFn> =>
    listen<LogEntry>("log-entry", (e) => cb(e.payload)),
  onStatusChanged: (cb: (status: AppStatus) => void): Promise<UnlistenFn> =>
    listen<AppStatus>("status-changed", (e) => cb(e.payload)),
  onSettingsChanged: (
    cb: (settings: AppSettings) => void
  ): Promise<UnlistenFn> =>
    listen<AppSettings>("settings-changed", (e) => cb(e.payload)),
  onAutoTestProgress: (
    cb: (results: ProfileTestResult[]) => void
  ): Promise<UnlistenFn> =>
    listen<ProfileTestResult[]>("auto-test-progress", (e) => cb(e.payload)),
  onUpdateDownloadProgress: (
    cb: (progress: UpdateDownloadProgress) => void
  ): Promise<UnlistenFn> =>
    listen<UpdateDownloadProgress>("update-download-progress", (e) =>
      cb(e.payload)
    ),
};
