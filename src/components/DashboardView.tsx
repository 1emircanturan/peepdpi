import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  Power,
  Radio,
  Server,
  ShieldAlert,
  Trash2,
  Wifi,
  XCircle,
  Zap,
} from "lucide-react";
import type {
  AppSettings,
  AppStatus,
  ConnectionProbeResult,
  Profile,
  TabId,
} from "../types";

interface DashboardViewProps {
  status: AppStatus | null;
  settings: AppSettings;
  profiles: Profile[];
  commandPreview: string;
  busy: boolean;
  probeResult: ConnectionProbeResult | null;
  probing: boolean;
  onChangeMode: (mode: "instant" | "service") => void;
  onSelectProfile: (profileId: string) => void;
  onToggleConnect: () => void;
  onInstallService: () => void;
  onStartService: () => void;
  onStopService: () => void;
  onRemoveService: () => void;
  onRelaunchAdmin: () => void;
  onProbeConnection: (url: string) => void;
  onNavigate: (tab: TabId) => void;
}

function formatDuration(startedAt: number | null): string {
  if (!startedAt) return "00:00:00";
  const diffSec = Math.max(0, Math.floor((Date.now() - startedAt) / 1000));
  const hrs = String(Math.floor(diffSec / 3600)).padStart(2, "0");
  const mins = String(Math.floor((diffSec % 3600) / 60)).padStart(2, "0");
  const secs = String(diffSec % 60).padStart(2, "0");
  return `${hrs}:${mins}:${secs}`;
}

export function DashboardView({
  status,
  settings,
  profiles,
  commandPreview,
  busy,
  probeResult,
  probing,
  onChangeMode,
  onSelectProfile,
  onToggleConnect,
  onInstallService,
  onStartService,
  onStopService,
  onRemoveService,
  onRelaunchAdmin,
  onProbeConnection,
  onNavigate,
}: DashboardViewProps) {
  const [uptime, setUptime] = useState("00:00:00");
  const [copied, setCopied] = useState(false);
  const [quickUrl, setQuickUrl] = useState(
    settings.testUrl || "https://discord.com"
  );

  useEffect(() => {
    setQuickUrl(settings.testUrl || "https://discord.com");
  }, [settings.testUrl]);

  const selectedProfile =
    profiles.find((p) => p.id === settings.selectedProfileId) ?? profiles[0];

  const isServiceMode = settings.runMode === "service";
  const isInstantRunning = Boolean(status?.instantRunning);
  const isServiceRunning = Boolean(status?.service.running);
  const isActive = isServiceMode ? isServiceRunning : isInstantRunning;
  const anyActive = isInstantRunning || isServiceRunning;

  useEffect(() => {
    if (!isInstantRunning || !status?.startedAt) {
      setUptime("00:00:00");
      return;
    }
    setUptime(formatDuration(status.startedAt));
    const timer = setInterval(() => {
      setUptime(formatDuration(status.startedAt));
    }, 1000);
    return () => clearInterval(timer);
  }, [isInstantRunning, status?.startedAt]);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(commandPreview);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const needsManualDns =
    selectedProfile &&
    (settings.forceDnsRedir === false ||
      (settings.forceDnsRedir === null && !selectedProfile.usesDnsRedir));

  return (
    <div className="space-y-5 max-w-4xl mx-auto">
      {/* Admin Warning Banner */}
      {status && !status.isAdmin && (
        <div className="rounded-2xl bg-white dark:bg-[#0f0f11] border border-zinc-900/25 dark:border-white/25 px-4 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <ShieldAlert className="w-5 h-5 text-zinc-950 dark:text-white shrink-0" />
            <div className="text-xs leading-relaxed">
              <p className="font-semibold text-zinc-950 dark:text-white">
                Yönetici yetkisi gerekiyor
              </p>
              <p className="text-zinc-600 dark:text-zinc-400">
                WinDivert sürücüsünü ve Windows servislerini çalıştırmak için
                peepDPI&apos;ı Yönetici olarak başlatmalısınız.
              </p>
            </div>
          </div>
          <button
            onClick={onRelaunchAdmin}
            className="shrink-0 px-3.5 py-2 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white dark:bg-white dark:hover:bg-zinc-200 dark:text-black font-semibold text-xs transition-colors cursor-pointer"
          >
            Yönetici Başlat
          </button>
        </div>
      )}

      {/* Missing Binaries Banner */}
      {status && !status.binariesOk && (
        <div className="rounded-2xl bg-zinc-950 text-white dark:bg-white dark:text-black px-4 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 shrink-0" />
            <div className="text-xs">
              <p className="font-semibold">
                goodbyedpi.exe veya WinDivert dosyaları eksik
              </p>
              <p className="opacity-75">
                Antivirüs karantinasını kontrol edin veya Tanı sekmesini açın.
              </p>
            </div>
          </div>
          <button
            onClick={() => onNavigate("diagnostics")}
            className="shrink-0 px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 dark:bg-black/15 dark:hover:bg-black/25 text-xs font-semibold cursor-pointer"
          >
            Tanıyı Aç
          </button>
        </div>
      )}

      {/* Mode Switcher & Quick Profile */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex p-1 rounded-2xl bg-white dark:bg-[#0f0f11] border border-zinc-200 dark:border-zinc-800">
          <button
            onClick={() => onChangeMode("instant")}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-medium transition-all cursor-pointer ${
              !isServiceMode
                ? "bg-zinc-950 text-white dark:bg-white dark:text-black shadow-sm"
                : "text-zinc-500 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            Anlık Mod (Tepsi)
          </button>
          <button
            onClick={() => onChangeMode("service")}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-medium transition-all cursor-pointer ${
              isServiceMode
                ? "bg-zinc-950 text-white dark:bg-white dark:text-black shadow-sm"
                : "text-zinc-500 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
            }`}
          >
            <Server className="w-3.5 h-3.5" />
            Windows Servisi (Otomatik Başlat)
          </button>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-zinc-500 dark:text-zinc-400">
            Profil:
          </span>
          <select
            value={settings.selectedProfileId}
            onChange={(e) => onSelectProfile(e.target.value)}
            disabled={busy}
            className="bg-white dark:bg-[#0f0f11] border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-zinc-950 dark:focus:border-white cursor-pointer"
          >
            {profiles.map((p) => (
              <option
                key={p.id}
                value={p.id}
                className="bg-white dark:bg-zinc-950"
              >
                {p.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Centerpiece Monochrome Power Panel */}
      <div className="relative overflow-hidden rounded-3xl bg-white dark:bg-[#0d0d0f] border border-zinc-200 dark:border-zinc-800 p-8 shadow-sm dark:shadow-none">
        {/* Subtle monochrome ambient glow */}
        <div
          className={`pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[460px] h-[260px] rounded-full blur-3xl transition-opacity duration-700 ${
            anyActive
              ? "bg-zinc-900/[0.06] dark:bg-white/[0.09] opacity-100"
              : "bg-zinc-500/[0.04] dark:bg-white/[0.03] opacity-60"
          }`}
        />

        <div className="relative flex flex-col items-center text-center">
          {/* Status Pill */}
          <div
            className={`inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-xs font-medium border mb-7 transition-colors ${
              anyActive
                ? "bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-black dark:border-white"
                : "bg-zinc-100 text-zinc-600 border-zinc-200 dark:bg-zinc-900 dark:text-zinc-400 dark:border-zinc-800"
            }`}
          >
            <Radio
              className={`w-3.5 h-3.5 ${anyActive ? "animate-pulse" : ""}`}
            />
            {isInstantRunning
              ? `Anlık Mod Çalışıyor · PID ${status?.instantPid ?? "-"}`
              : isServiceRunning
              ? "Windows Servisi Arka Planda Aktif"
              : isServiceMode
              ? `Servis Durumu: ${status?.service.stateText ?? "Kurulu Değil"}`
              : "DPI Atlatma Pasif"}
          </div>

          {/* Big Tactile Monochrome Power Button */}
          <div className="relative flex items-center justify-center mb-7">
            {isActive && (
              <>
                <span className="absolute w-36 h-36 rounded-full border border-zinc-950/35 dark:border-white/40 animate-radar pointer-events-none" />
                <span className="absolute w-36 h-36 rounded-full border border-zinc-950/20 dark:border-white/25 animate-radar-delayed pointer-events-none" />
              </>
            )}

            <button
              onClick={onToggleConnect}
              disabled={busy || Boolean(status?.testing)}
              className={`relative w-36 h-36 rounded-full flex flex-col items-center justify-center transition-all duration-300 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                isActive
                  ? "bg-zinc-950 text-white dark:bg-white dark:text-black shadow-[0_14px_45px_rgba(0,0,0,0.3)] dark:shadow-[0_0_55px_rgba(255,255,255,0.28)] hover:scale-[1.03] active:scale-[0.98]"
                  : "bg-zinc-50 dark:bg-black text-zinc-900 dark:text-zinc-100 border-2 border-zinc-300 dark:border-zinc-700 hover:border-zinc-950 dark:hover:border-white shadow-sm dark:shadow-[0_12px_40px_rgba(0,0,0,0.65)] hover:scale-[1.03] active:scale-[0.98]"
              }`}
            >
              {busy ? (
                <Loader2 className="w-11 h-11 animate-spin" />
              ) : (
                <Power className="w-11 h-11 stroke-[2.2]" />
              )}
              <span className="text-[11px] font-bold uppercase tracking-wider mt-2">
                {busy
                  ? "İşleniyor"
                  : isActive
                  ? "Durdur"
                  : isServiceMode
                  ? status?.service.installed
                    ? "Başlat"
                    : "Kur & Başlat"
                  : "Bağlan"}
              </span>
            </button>
          </div>

          <h2 className="text-xl font-semibold text-zinc-950 dark:text-white tracking-tight">
            {isActive
              ? "peepDPI Aktif"
              : isServiceMode
              ? "Windows Servis Modu"
              : "Bağlanmaya Hazır"}
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1.5 max-w-md">
            {isInstantRunning ? (
              <>
                Çalışma süresi:{" "}
                <span className="font-mono text-zinc-950 dark:text-white font-semibold">
                  {uptime}
                </span>{" "}
                · Pencereyi kapatsanız bile sistem tepsisinde çalışmaya devam
                eder.
              </>
            ) : isServiceRunning ? (
              "Servis Windows açılışında otomatik başlar; uygulamayı kapatsanız bile arka planda çalışmayı sürdürür."
            ) : isServiceMode ? (
              "Seçili profili kalıcı Windows servisi olarak kurar. Bilgisayar her açıldığında elle açmanız gerekmez."
            ) : (
              "Tek tıkla siyah CMD penceresi olmadan arka planda çalıştırın. VPN değildir, oyun pingini etkilemez."
            )}
          </p>

          {/* Service Action Bar */}
          {isServiceMode && (
            <div className="flex flex-wrap items-center justify-center gap-2.5 mt-6">
              <button
                onClick={onInstallService}
                disabled={busy}
                className="px-4 py-2 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white dark:bg-white dark:hover:bg-zinc-200 dark:text-black text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
              >
                {status?.service.installed
                  ? "Seçili Profille Yeniden Kur"
                  : "Servisi Kur ve Başlat"}
              </button>
              {status?.service.installed && !status.service.running && (
                <button
                  onClick={onStartService}
                  disabled={busy}
                  className="px-4 py-2 rounded-xl bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-900 dark:hover:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-white text-xs font-medium transition-colors cursor-pointer disabled:opacity-50"
                >
                  Mevcut Servisi Başlat
                </button>
              )}
              {status?.service.running && (
                <button
                  onClick={onStopService}
                  disabled={busy}
                  className="px-4 py-2 rounded-xl bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-900 dark:hover:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-white text-xs font-medium transition-colors cursor-pointer disabled:opacity-50"
                >
                  Servisi Durdur
                </button>
              )}
              <button
                onClick={onRemoveService}
                disabled={busy}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-transparent hover:bg-zinc-100 dark:hover:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 text-xs font-medium transition-colors cursor-pointer disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Servis & WinDivert Kaldır
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Two Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Quick Connection Check */}
        <div className="rounded-2xl bg-white dark:bg-[#0f0f11] border border-zinc-200 dark:border-zinc-800 p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Wifi className="w-4 h-4 text-zinc-900 dark:text-white" />
                <h3 className="text-sm font-semibold text-zinc-950 dark:text-white">
                  Hızlı Erişim Kontrolü
                </h3>
              </div>
              <button
                onClick={() => onNavigate("autotest")}
                className="text-[11px] font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white inline-flex items-center gap-1 cursor-pointer"
              >
                7 Profili Test Et <ArrowRight className="w-3 h-3" />
              </button>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={quickUrl}
                onChange={(e) => setQuickUrl(e.target.value)}
                placeholder="https://discord.com"
                className="flex-1 bg-zinc-50 dark:bg-black border border-zinc-200 dark:border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-zinc-950 dark:focus:border-white font-mono"
              />
              <button
                onClick={() => onProbeConnection(quickUrl)}
                disabled={probing}
                className="px-3.5 py-2 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white dark:bg-white dark:hover:bg-zinc-200 dark:text-black text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 shrink-0"
              >
                {probing ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  "Test Et"
                )}
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5 mt-2.5">
              {[
                "https://discord.com",
                "https://gateway.discord.gg",
                "https://roblox.com",
              ].map((u) => (
                <button
                  key={u}
                  onClick={() => {
                    setQuickUrl(u);
                    onProbeConnection(u);
                  }}
                  className="text-[10px] px-2 py-1 rounded-lg bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-900 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white transition-colors cursor-pointer"
                >
                  {u.replace("https://", "")}
                </button>
              ))}
            </div>
          </div>

          {probeResult && (
            <div
              className={`mt-4 rounded-xl px-3.5 py-2.5 border text-xs flex items-center gap-2.5 ${
                probeResult.ok
                  ? "bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-black dark:border-white"
                  : "bg-zinc-100 text-zinc-700 border-zinc-300 dark:bg-zinc-900 dark:text-zinc-300 dark:border-zinc-700"
              }`}
            >
              {probeResult.ok ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <XCircle className="w-4 h-4 shrink-0" />
              )}
              <span className="truncate font-medium">{probeResult.detail}</span>
            </div>
          )}
        </div>

        {/* Active Profile & Command Summary */}
        <div className="rounded-2xl bg-white dark:bg-[#0f0f11] border border-zinc-200 dark:border-zinc-800 p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-semibold text-zinc-950 dark:text-white">
                Seçili Profil Özeti
              </h3>
              <button
                onClick={() => onNavigate("profiles")}
                className="text-[11px] font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white inline-flex items-center gap-1 cursor-pointer"
              >
                Özelleştir <ArrowRight className="w-3 h-3" />
              </button>
            </div>

            {selectedProfile && (
              <>
                <p className="text-xs font-medium text-zinc-800 dark:text-zinc-200">
                  {selectedProfile.name}
                </p>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {selectedProfile.tags.map((tag) => (
                    <span
                      key={tag}
                      className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </>
            )}

            {needsManualDns && (
              <div className="mt-3 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 px-3 py-2 flex items-center justify-between gap-2">
                <span className="text-[11px] text-zinc-700 dark:text-zinc-300">
                  Bu profil dahili DNS içermez; sistem DNS&apos;i önerilir.
                </span>
                <button
                  onClick={() => onNavigate("adapter-dns")}
                  className="text-[11px] font-semibold text-zinc-950 dark:text-white hover:underline shrink-0 cursor-pointer"
                >
                  DNS Ayarla
                </button>
              </div>
            )}
          </div>

          <div className="mt-3">
            <div className="flex items-center justify-between text-[10px] text-zinc-500 mb-1">
              <span>Çalıştırılacak Komut</span>
              <button
                onClick={handleCopy}
                className="inline-flex items-center gap-1 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-3 h-3" /> Kopyalandı
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" /> Kopyala
                  </>
                )}
              </button>
            </div>
            <div className="rounded-xl bg-zinc-50 dark:bg-black border border-zinc-200 dark:border-zinc-800 px-3 py-2 font-mono text-[11px] text-zinc-800 dark:text-zinc-300 break-all leading-relaxed">
              {commandPreview}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
