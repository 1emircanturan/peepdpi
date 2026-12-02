import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Bug,
  Check,
  CheckCircle2,
  Copy,
  RefreshCw,
  Search,
  ShieldAlert,
  Terminal,
  Trash2,
  Wrench,
  XCircle,
} from "lucide-react";
import type { DiagnosticsReport, LogEntry } from "../types";

interface DiagnosticsLogsViewProps {
  diagnostics: DiagnosticsReport | null;
  diagLoading: boolean;
  logs: LogEntry[];
  onRunDiagnostics: () => void;
  onClearLogs: () => void;
  onRelaunchAdmin: () => void;
  onCleanWinDivert: () => void;
  onOpenBugReport: () => void;
}

const LEVEL_STYLES: Record<LogEntry["level"], string> = {
  info: "text-zinc-700 dark:text-zinc-300",
  success: "text-zinc-950 dark:text-white font-medium",
  warn: "text-zinc-800 dark:text-zinc-200 underline decoration-dotted underline-offset-2",
  error: "text-zinc-950 dark:text-white font-semibold",
  proc: "text-zinc-600 dark:text-zinc-400",
};

const LEVEL_BADGE: Record<LogEntry["level"], string> = {
  info: "bg-zinc-200/80 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
  success: "bg-zinc-950 text-white dark:bg-white dark:text-black",
  warn: "bg-zinc-300 text-zinc-900 dark:bg-zinc-700 dark:text-white",
  error: "bg-zinc-950 text-white dark:bg-white dark:text-black",
  proc: "bg-zinc-100 text-zinc-600 border border-zinc-300 dark:bg-zinc-900 dark:text-zinc-300 dark:border-zinc-700",
};

export function DiagnosticsLogsView({
  diagnostics,
  diagLoading,
  logs,
  onRunDiagnostics,
  onClearLogs,
  onRelaunchAdmin,
  onCleanWinDivert,
  onOpenBugReport,
}: DiagnosticsLogsViewProps) {
  const [filterLevel, setFilterLevel] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [copiedLogs, setCopiedLogs] = useState(false);
  const [copiedDir, setCopiedDir] = useState(false);
  const logEndRef = useRef<HTMLDivElement | null>(null);

  const filteredLogs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return logs.filter((entry) => {
      if (filterLevel !== "all" && entry.level !== filterLevel) return false;
      if (
        q &&
        !entry.message.toLowerCase().includes(q) &&
        !entry.source.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [logs, filterLevel, query]);

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [filteredLogs.length]);

  const handleCopyLogs = async () => {
    const text = filteredLogs
      .map(
        (l) =>
          `[${l.timestamp}] [${l.level.toUpperCase()}] [${l.source}] ${l.message}`
      )
      .join("\n");
    await navigator.clipboard.writeText(text);
    setCopiedLogs(true);
    setTimeout(() => setCopiedLogs(false), 1800);
  };

  const handleCopyBinaryDir = async () => {
    if (!diagnostics?.binaryDir) return;
    await navigator.clipboard.writeText(diagnostics.binaryDir);
    setCopiedDir(true);
    setTimeout(() => setCopiedDir(false), 1800);
  };

  return (
    <div className="space-y-5 max-w-4xl mx-auto">
      {/* Diagnostics Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-zinc-950 dark:text-white tracking-tight">
            Sistem Tanı & Canlı Loglar
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            WinDivert sürücü çakışması, Kaspersky/antivirüs uyumluluğu, dosya
            bütünlüğü ve gerçek zamanlı motor çıktıları.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={onOpenBugReport}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-zinc-100 dark:bg-[#0f0f11] dark:hover:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-white text-xs font-medium transition-colors cursor-pointer"
          >
            <Bug className="w-3.5 h-3.5" />
            Hata Bildir
          </button>
          <button
            onClick={onCleanWinDivert}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-zinc-100 dark:bg-[#0f0f11] dark:hover:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-white text-xs font-medium transition-colors cursor-pointer"
          >
            <Wrench className="w-3.5 h-3.5" />
            WinDivert Temizle
          </button>
          <button
            onClick={onRunDiagnostics}
            disabled={diagLoading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white dark:bg-white dark:hover:bg-zinc-200 dark:text-black text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${diagLoading ? "animate-spin" : ""}`}
            />
            Yeniden Tara
          </button>
        </div>
      </div>

      {/* Kaspersky Critical Alert */}
      {diagnostics?.kasperskyDetected && (
        <div className="rounded-2xl bg-zinc-950 text-white dark:bg-white dark:text-black p-4 flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
          <div className="text-xs leading-relaxed">
            <h3 className="font-bold">Kaspersky Antivirüs Tespit Edildi!</h3>
            <p className="opacity-80 mt-1">
              GoodbyeDPI Türkiye belgelerine göre Kaspersky, devre dışı
              bırakılsa veya dışlamalara eklense dahi WinDivert paket
              değişikliğini engelleyebilmektedir. Bağlantı çalışmazsa
              Kaspersky&apos;yi tamamen kaldırıp Windows Defender kullanmanız
              önerilir.
            </p>
          </div>
        </div>
      )}

      {/* Diagnostic Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {(diagnostics?.checks ?? []).map((chk) => (
          <div
            key={chk.id}
            className={`rounded-2xl p-4 border ${
              chk.status === "ok"
                ? "bg-white dark:bg-[#0f0f11] border-zinc-200 dark:border-zinc-800"
                : "bg-zinc-100/80 dark:bg-zinc-900/70 border-zinc-900/30 dark:border-white/30"
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                {chk.status === "ok" ? (
                  <CheckCircle2 className="w-4 h-4 text-zinc-950 dark:text-white shrink-0" />
                ) : chk.status === "warn" ? (
                  <AlertTriangle className="w-4 h-4 text-zinc-900 dark:text-white shrink-0" />
                ) : (
                  <XCircle className="w-4 h-4 text-zinc-950 dark:text-white shrink-0" />
                )}
                <h3 className="text-xs font-semibold text-zinc-950 dark:text-white">
                  {chk.title}
                </h3>
              </div>
              <span
                className={`text-[10px] font-semibold px-2 py-0.5 rounded-md ${
                  chk.status === "ok"
                    ? "bg-zinc-100 text-zinc-700 border border-zinc-200 dark:bg-zinc-900 dark:text-zinc-300 dark:border-zinc-800"
                    : "bg-zinc-950 text-white dark:bg-white dark:text-black"
                }`}
              >
                {chk.status === "ok"
                  ? "Sağlıklı"
                  : chk.status === "warn"
                  ? "Uyarı"
                  : "Sorun"}
              </span>
            </div>
            <p className="text-xs font-medium text-zinc-900 dark:text-zinc-100 mt-2">
              {chk.summary}
            </p>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1 leading-relaxed break-words">
              {chk.detail}
            </p>

            {chk.actionHint === "relaunch_admin" && (
              <button
                onClick={onRelaunchAdmin}
                className="mt-3 px-3 py-1.5 rounded-lg bg-zinc-950 hover:bg-zinc-800 text-white dark:bg-white dark:hover:bg-zinc-200 dark:text-black font-semibold text-[11px] cursor-pointer"
              >
                Yönetici Olarak Yeniden Başlat
              </button>
            )}
            {chk.actionHint === "clean_windivert" && (
              <button
                onClick={onCleanWinDivert}
                className="mt-3 px-3 py-1.5 rounded-lg bg-zinc-950 hover:bg-zinc-800 text-white dark:bg-white dark:hover:bg-zinc-200 dark:text-black font-semibold text-[11px] cursor-pointer"
              >
                Servisleri & WinDivert&apos;i Temizle
              </button>
            )}
            {chk.id === "binaries" && diagnostics?.binaryDir && (
              <button
                onClick={handleCopyBinaryDir}
                className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-medium text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white cursor-pointer"
              >
                {copiedDir ? (
                  <>
                    <Check className="w-3 h-3" /> Yol Kopyalandı (Defender
                    Dışlaması için)
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" /> Motor Klasör Yolunu Kopyala
                  </>
                )}
              </button>
            )}
          </div>
        ))}
      </div>

      {/* Live Log Console */}
      <div className="rounded-2xl bg-white dark:bg-[#0f0f11] border border-zinc-200 dark:border-zinc-800 overflow-hidden flex flex-col">
        {/* Console Toolbar */}
        <div className="px-4 py-3 border-b border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2">
            <Terminal className="w-4 h-4 text-zinc-900 dark:text-white" />
            <span className="text-xs font-semibold text-zinc-950 dark:text-white">
              Canlı Log Konsolu
            </span>
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400">
              {filteredLogs.length} kayıt
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Loglarda ara..."
                className="bg-zinc-50 dark:bg-black border border-zinc-200 dark:border-zinc-800 rounded-lg pl-8 pr-2.5 py-1 text-[11px] text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-zinc-950 dark:focus:border-white w-40"
              />
            </div>

            <select
              value={filterLevel}
              onChange={(e) => setFilterLevel(e.target.value)}
              className="bg-zinc-50 dark:bg-black border border-zinc-200 dark:border-zinc-800 rounded-lg px-2.5 py-1 text-[11px] text-zinc-800 dark:text-zinc-200 focus:outline-none cursor-pointer"
            >
              <option value="all">Tüm Seviyeler</option>
              <option value="proc">Motor Çıktısı</option>
              <option value="success">Başarılı</option>
              <option value="info">Bilgi</option>
              <option value="warn">Uyarı</option>
              <option value="error">Hata</option>
            </select>

            <button
              onClick={handleCopyLogs}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-900 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 text-[11px] cursor-pointer"
            >
              {copiedLogs ? (
                <>
                  <Check className="w-3 h-3" /> Kopyalandı
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" /> Kopyala
                </>
              )}
            </button>

            <button
              onClick={onClearLogs}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-900 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 text-[11px] cursor-pointer"
            >
              <Trash2 className="w-3 h-3" /> Temizle
            </button>
          </div>
        </div>

        {/* Log Lines */}
        <div className="h-64 overflow-y-auto p-3.5 font-mono text-[11px] space-y-1.5 bg-zinc-50 dark:bg-black">
          {filteredLogs.length === 0 ? (
            <div className="h-full flex items-center justify-center text-zinc-400 dark:text-zinc-600">
              Gösterilecek log kaydı yok.
            </div>
          ) : (
            filteredLogs.map((entry) => (
              <div
                key={entry.id}
                className="flex items-start gap-2 leading-relaxed hover:bg-black/[0.03] dark:hover:bg-white/[0.03] px-1.5 py-0.5 rounded"
              >
                <span className="text-zinc-400 dark:text-zinc-600 shrink-0">
                  {entry.timestamp}
                </span>
                <span
                  className={`text-[10px] font-semibold px-1.5 py-0 rounded shrink-0 uppercase ${
                    LEVEL_BADGE[entry.level]
                  }`}
                >
                  {entry.source}
                </span>
                <span
                  className={`${LEVEL_STYLES[entry.level]} break-words flex-1`}
                >
                  {entry.message}
                </span>
              </div>
            ))
          )}
          <div ref={logEndRef} />
        </div>
      </div>
    </div>
  );
}
