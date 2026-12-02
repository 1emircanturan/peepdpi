import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Clock,
  FlaskConical,
  Loader2,
  Play,
  Square,
  Trophy,
  XCircle,
} from "lucide-react";
import type { ProfileTestResult } from "../types";

interface AutoTestViewProps {
  testing: boolean;
  isAdmin: boolean;
  defaultUrl: string;
  results: ProfileTestResult[];
  onStartTest: (url: string) => void;
  onCancelTest: () => void;
  onApplyProfileAndConnect: (profileId: string) => void;
}

const TARGET_PRESETS = [
  { label: "Discord", url: "https://discord.com" },
  { label: "Discord Gateway", url: "https://gateway.discord.gg" },
  { label: "Roblox", url: "https://roblox.com" },
  { label: "Pastebin", url: "https://pastebin.com" },
];

export function AutoTestView({
  testing,
  isAdmin,
  defaultUrl,
  results,
  onStartTest,
  onCancelTest,
  onApplyProfileAndConnect,
}: AutoTestViewProps) {
  const [targetUrl, setTargetUrl] = useState(
    defaultUrl || "https://discord.com"
  );

  useEffect(() => {
    setTargetUrl(defaultUrl || "https://discord.com");
  }, [defaultUrl]);

  const completedCount = useMemo(
    () =>
      results.filter(
        (r) =>
          r.status === "success" ||
          r.status === "failed" ||
          r.status === "cancelled"
      ).length,
    [results]
  );

  const bestWorking = useMemo(() => {
    const successes = results.filter(
      (r) => r.status === "success" && r.latencyMs !== null
    );
    if (successes.length === 0) return null;
    return [...successes].sort(
      (a, b) => (a.latencyMs ?? 99999) - (b.latencyMs ?? 99999)
    )[0];
  }, [results]);

  return (
    <div className="space-y-5 max-w-4xl mx-auto">
      {/* Header */}
      <div>
        <h2 className="text-lg font-semibold text-zinc-950 dark:text-white tracking-tight">
          Otomatik Profil Testi
        </h2>
        <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
          7 Türkiye / Superonline profilini sırayla başlatır, seçtiğiniz adrese
          gerçek HTTPS bağlantısı deneyerek ISS&apos;nizde çalışan en hızlı
          profili bulur.
        </p>
      </div>

      {/* Control Box */}
      <div className="rounded-2xl bg-white dark:bg-[#0f0f11] border border-zinc-200 dark:border-zinc-800 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={targetUrl}
            onChange={(e) => setTargetUrl(e.target.value)}
            disabled={testing}
            placeholder="https://discord.com"
            className="flex-1 bg-zinc-50 dark:bg-black border border-zinc-200 dark:border-zinc-800 rounded-xl px-3.5 py-2.5 text-xs font-mono text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-zinc-950 dark:focus:border-white disabled:opacity-60"
          />
          {testing ? (
            <button
              onClick={onCancelTest}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-900 dark:hover:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-white text-xs font-semibold transition-colors cursor-pointer shrink-0"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              Testi Durdur
            </button>
          ) : (
            <button
              onClick={() => onStartTest(targetUrl)}
              disabled={!isAdmin || !targetUrl.trim()}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white dark:bg-white dark:hover:bg-zinc-200 dark:text-black text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              7 Profili Test Et
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] text-zinc-500">Hızlı hedefler:</span>
          {TARGET_PRESETS.map((preset) => (
            <button
              key={preset.url}
              onClick={() => setTargetUrl(preset.url)}
              disabled={testing}
              className={`text-[11px] px-2.5 py-1 rounded-lg border transition-colors cursor-pointer disabled:opacity-50 ${
                targetUrl === preset.url
                  ? "bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-black dark:border-white"
                  : "bg-zinc-50 dark:bg-black border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>

        {!isAdmin && (
          <p className="text-[11px] text-zinc-600 dark:text-zinc-400 font-medium">
            Not: Otomatik profil testi her profili WinDivert ile başlattığı için
            Yönetici yetkisi gerektirir.
          </p>
        )}

        {/* Progress Bar */}
        {results.length > 0 && (
          <div className="space-y-1.5 pt-1">
            <div className="flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400">
              <span>
                {testing ? "Profiller test ediliyor..." : "Test tamamlandı"}
              </span>
              <span className="font-mono">
                {completedCount} / {results.length}
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
              <div
                className="h-full bg-zinc-950 dark:bg-white transition-all duration-300"
                style={{
                  width: `${
                    results.length > 0
                      ? (completedCount / results.length) * 100
                      : 0
                  }%`,
                }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Best Result Callout */}
      {!testing && bestWorking && (
        <div className="rounded-2xl bg-zinc-950 text-white dark:bg-white dark:text-black p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 dark:bg-black/10 flex items-center justify-center">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wide opacity-75">
                En Hızlı Çalışan Profil Bulundu
              </div>
              <div className="text-sm font-bold mt-0.5">
                {bestWorking.profileName}
              </div>
              <div className="text-[11px] opacity-80">{bestWorking.detail}</div>
            </div>
          </div>
          <button
            onClick={() => onApplyProfileAndConnect(bestWorking.profileId)}
            className="px-4 py-2 rounded-xl bg-white hover:bg-zinc-200 text-black dark:bg-black dark:hover:bg-zinc-800 dark:text-white font-semibold text-xs transition-colors cursor-pointer"
          >
            Bu Profili Seç ve Bağlan
          </button>
        </div>
      )}

      {/* Results List */}
      {results.length === 0 ? (
        <div className="rounded-2xl bg-white/70 dark:bg-[#0f0f11]/60 border border-dashed border-zinc-300 dark:border-zinc-800 p-10 text-center">
          <FlaskConical className="w-9 h-9 text-zinc-400 dark:text-zinc-600 mx-auto mb-3" />
          <h3 className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
            Henüz test başlatılmadı
          </h3>
          <p className="text-xs text-zinc-500 mt-1 max-w-md mx-auto">
            Yukarıdaki &quot;7 Profili Test Et&quot; butonuna bastığınızda her
            profil yaklaşık 5-6 saniye içinde denenir. Süreç boyunca mevcut
            peepDPI bağlantısı geçici olarak durdurulur.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl bg-white dark:bg-[#0f0f11] border border-zinc-200 dark:border-zinc-800 overflow-hidden divide-y divide-zinc-200 dark:divide-zinc-800/80">
          {results.map((r) => {
            const isBest = bestWorking?.profileId === r.profileId;
            return (
              <div
                key={r.profileId}
                className={`px-4 py-3.5 flex items-center justify-between gap-4 transition-colors ${
                  r.status === "testing"
                    ? "bg-zinc-100/80 dark:bg-zinc-900/70"
                    : isBest
                    ? "bg-zinc-50 dark:bg-zinc-900/40"
                    : ""
                }`}
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  {r.status === "testing" ? (
                    <Loader2 className="w-4 h-4 text-zinc-900 dark:text-white animate-spin shrink-0" />
                  ) : r.status === "success" ? (
                    <CheckCircle2 className="w-4 h-4 text-zinc-950 dark:text-white shrink-0" />
                  ) : r.status === "failed" ? (
                    <XCircle className="w-4 h-4 text-zinc-400 dark:text-zinc-500 shrink-0" />
                  ) : (
                    <Clock className="w-4 h-4 text-zinc-300 dark:text-zinc-700 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-zinc-950 dark:text-white truncate">
                        {r.profileName}
                      </span>
                      {isBest && (
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-zinc-950 text-white dark:bg-white dark:text-black">
                          En Hızlı
                        </span>
                      )}
                    </div>
                    <p
                      className={`text-[11px] truncate mt-0.5 ${
                        r.status === "success"
                          ? "text-zinc-800 dark:text-zinc-200 font-medium"
                          : "text-zinc-500 dark:text-zinc-400"
                      }`}
                    >
                      {r.detail}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  {r.latencyMs !== null && (
                    <span className="font-mono text-xs px-2 py-0.5 rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white">
                      {r.latencyMs} ms
                    </span>
                  )}
                  {r.status === "success" && !testing && (
                    <button
                      onClick={() => onApplyProfileAndConnect(r.profileId)}
                      className="px-3 py-1.5 rounded-lg bg-zinc-950 hover:bg-zinc-800 text-white dark:bg-white dark:hover:bg-zinc-200 dark:text-black text-[11px] font-semibold transition-colors cursor-pointer"
                    >
                      Kullan
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
