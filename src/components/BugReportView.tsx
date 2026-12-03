import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  Bug,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Globe2,
  Loader2,
  Lock,
  Monitor,
  RefreshCw,
  Server,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Wifi,
} from "lucide-react";
import { api } from "../api";
import { GITHUB_REPO_URL } from "../changelog";
import { useI18n } from "../i18n";
import type {
  BugReportCategory,
  BugReportSubmission,
  BugReportSuggestion,
} from "../types";

interface BugReportViewProps {
  onOpenExternal: (url: string) => void;
  onNotify: (kind: "success" | "error", message: string) => void;
}

const CATEGORIES: Array<{
  id: BugReportCategory;
  labelTr: string;
  labelEn: string;
  icon: typeof Bug;
}> = [
  { id: "connection", labelTr: "Bağlantı / DPI", labelEn: "Connection / DPI", icon: Wifi },
  { id: "service", labelTr: "Windows Servisi", labelEn: "Windows Service", icon: Server },
  { id: "dns", labelTr: "DNS Ayarları", labelEn: "DNS Settings", icon: Globe2 },
  { id: "driver", labelTr: "WinDivert / AV", labelEn: "WinDivert / AV", icon: ShieldAlert },
  { id: "updater", labelTr: "Güncelleyici", labelEn: "Updater", icon: Download },
  { id: "permission", labelTr: "Yetki / UAC", labelEn: "Privileges / UAC", icon: Lock },
  { id: "ui", labelTr: "Arayüz / Tepsi", labelEn: "UI / System Tray", icon: Monitor },
  { id: "other", labelTr: "Diğer", labelEn: "Other", icon: Bug },
];

function ToggleSwitch({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (val: boolean) => void;
}) {
  return (
    <label className="relative inline-flex items-center cursor-pointer shrink-0">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="sr-only peer"
      />
      <div className="w-11 h-6 rounded-full bg-zinc-200 dark:bg-zinc-800 peer-checked:bg-zinc-950 dark:peer-checked:bg-white transition-colors after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:w-5 after:h-5 after:rounded-full after:bg-white dark:after:bg-black peer-checked:after:bg-white dark:peer-checked:after:bg-black after:shadow-sm after:transition-transform peer-checked:after:translate-x-5" />
    </label>
  );
}

export function BugReportView({
  onOpenExternal,
  onNotify,
}: BugReportViewProps) {
  const { isEn, tr } = useI18n();
  const [loading, setLoading] = useState(true);
  const [suggestion, setSuggestion] = useState<BugReportSuggestion | null>(
    null
  );
  const [category, setCategory] = useState<BugReportCategory>("connection");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [userEdited, setUserEdited] = useState(false);

  // Strictly opt-in (default OFF) — Zero Telemetry
  const [includeDiagnostics, setIncludeDiagnostics] = useState(false);
  const [includeLogs, setIncludeLogs] = useState(false);
  const [logsScope, setLogsScope] = useState<"errors" | "all">("errors");

  const [showDiagPreview, setShowDiagPreview] = useState(false);
  const [showLogPreview, setShowLogPreview] = useState(false);
  const [previewMarkdown, setPreviewMarkdown] = useState<string | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [copiedReport, setCopiedReport] = useState(false);

  const loadSuggestion = useCallback(
    async (forcedCategory?: BugReportCategory, overwriteFields = true) => {
      setLoading(true);
      try {
        const res = await api.getBugReportSuggestion(forcedCategory);
        setSuggestion(res);
        setCategory(res.category);
        if (overwriteFields) {
          if (isEn && !res.autoDetected) {
            const catMeta = CATEGORIES.find((c) => c.id === res.category);
            setTitle(`[${catMeta?.labelEn ?? "Issue"}] Brief summary of the issue`);
            setDescription(
              "Describe the issue you experienced:\n\n**Steps to Reproduce:**\n1. \n2. \n\n**Expected Behavior:**\n"
            );
          } else {
            setTitle(res.suggestedTitle);
            setDescription(res.suggestedDescription);
          }
          setUserEdited(false);
          setPreviewMarkdown(null);
        }
      } catch (e) {
        onNotify(
          "error",
          tr(
            `Sistem hata analizi yapılamadı: ${String(e)}`,
            `Failed to analyze system diagnostics: ${String(e)}`
          )
        );
      } finally {
        setLoading(false);
      }
    },
    [isEn, onNotify, tr]
  );

  useEffect(() => {
    loadSuggestion(undefined, true);
  }, [loadSuggestion]);

  const handleSelectCategory = (nextCat: BugReportCategory) => {
    setCategory(nextCat);
    setPreviewMarkdown(null);
    if (!userEdited) {
      loadSuggestion(nextCat, true);
    }
  };

  const buildSubmission = (): BugReportSubmission => ({
    category,
    title: title.trim(),
    description: description.trim(),
    includeDiagnostics,
    includeLogs,
    logsScope,
  });

  const handlePreview = async () => {
    if (previewMarkdown) {
      setPreviewMarkdown(null);
      return;
    }
    setPreviewLoading(true);
    try {
      const built = await api.prepareBugReport(buildSubmission());
      setPreviewMarkdown(built.markdownBody);
    } catch (e) {
      onNotify("error", String(e));
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleCopyReport = async () => {
    try {
      const built = await api.prepareBugReport(buildSubmission());
      await navigator.clipboard.writeText(built.markdownBody);
      setCopiedReport(true);
      setTimeout(() => setCopiedReport(false), 1800);
      onNotify(
        "success",
        tr("Hata raporu panoya kopyalandı.", "Bug report copied to clipboard.")
      );
    } catch (e) {
      onNotify("error", String(e));
    }
  };

  const handleOpenGithubIssue = async () => {
    setSubmitting(true);
    try {
      const built = await api.openBugReportIssue(buildSubmission());
      onNotify(
        "success",
        built.truncatedForUrl
          ? tr(
              "Hata raporu GitHub'da açıldı (uzun loglar URL sınırına göre kırpıldı; tam metni kopyalayabilirsiniz).",
              "Bug report opened on GitHub (long logs truncated for URL limit; you can copy the full text)."
            )
          : tr(
              "Hata raporu ön izleme için GitHub'da açıldı. İnceleyip gönderebilirsiniz.",
              "Bug report opened on GitHub for preview. Review and submit when ready."
            )
      );
    } catch (e) {
      onNotify("error", String(e));
    } finally {
      setSubmitting(false);
    }
  };

  const activeLogLines =
    logsScope === "all"
      ? suggestion?.recentLogPreview ?? []
      : suggestion?.errorLogPreview ?? [];

  return (
    <div className="space-y-5 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-semibold text-zinc-950 dark:text-white tracking-tight">
              {tr("Hata Bildir", "Report a Bug")}
            </h2>
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-md bg-zinc-950 text-white dark:bg-white dark:text-black">
              <ShieldCheck className="w-3 h-3" />
              {tr("Sıfır Telemetri", "Zero Telemetry")}
            </span>
          </div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            {tr(
              "Sistem hatasına göre başlık ve açıklama otomatik hazırlanır; loglar yalnızca siz isterseniz eklenir.",
              "Drafts title and description from local diagnostics; logs are strictly opt-in and locally masked."
            )}
          </p>
        </div>

        <button
          onClick={() => loadSuggestion(undefined, true)}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-zinc-100 dark:bg-[#0f0f11] dark:hover:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200 text-xs font-medium transition-colors cursor-pointer disabled:opacity-50"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`}
          />
          {tr("Sisteme Göre Otomatik Doldur", "Auto-Fill From System")}
        </button>
      </div>

      {/* Zero Telemetry Privacy Guarantee */}
      <div className="rounded-2xl bg-zinc-950 text-white dark:bg-white dark:text-black p-4 flex items-start gap-3 shadow-sm">
        <ShieldCheck className="w-5 h-5 shrink-0 mt-0.5" />
        <div className="text-xs leading-relaxed space-y-1">
          <div className="font-semibold">
            {tr(
              "Telemetri Yok · Otomatik Veri Gönderimi Yok",
              "Zero Telemetry · No Automatic Data Transmission"
            )}
          </div>
          <p className="opacity-85 text-[11.5px]">
            {tr(
              "peepDPI arka planda hiçbir veri, istatistik veya hata kaydı göndermez. Aşağıdaki butona tıkladığınızda raporunuz yalnızca ön izleme için tarayıcınızda GitHub üzerinde açılır; göndermeden önce her satırı kontrol edip düzenleyebilirsiniz. GitHub Issues yalnızca bu uygulama içi menüden gelen imzalı raporları kabul eder.",
              "peepDPI never sends analytics, statistics, or crash logs in the background. Clicking below opens your draft on GitHub in your browser for review only—you can inspect and edit every line before submitting. GitHub Issues only accepts verified reports signed by this in-app menu."
            )}
          </p>
        </div>
      </div>

      {/* Auto-Detection Banner */}
      {suggestion && (
        <div className="rounded-2xl bg-white dark:bg-[#0f0f11] border border-zinc-200 dark:border-zinc-800 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2.5 min-w-0">
            {suggestion.autoDetected ? (
              <Sparkles className="w-4 h-4 text-zinc-950 dark:text-white shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-zinc-500 shrink-0" />
            )}
            <span className="text-zinc-700 dark:text-zinc-300">
              {suggestion.autoDetected
                ? suggestion.detectedIssueSummary
                : tr(
                    "Sistemde aktif bir hata kaydı algılanmadı; kategoriye göre başlık ve açıklama şablonu hazırlandı.",
                    "No active error logs detected; prepared a clean template based on the selected category."
                  )}
            </span>
          </div>
          {suggestion.autoDetected && (
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200 shrink-0">
              {tr("Otomatik Algılandı", "Auto-Detected")}
            </span>
          )}
        </div>
      )}

      {/* Category Picker */}
      <section className="rounded-2xl bg-white dark:bg-[#0f0f11] border border-zinc-200 dark:border-zinc-800 p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-zinc-950 dark:text-white">
              {tr("Hata Kategorisi", "Issue Category")}
            </h3>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              {tr(
                "Sistem hatasına göre otomatik seçilir; farklı bir kategori seçtiğinizde başlık ve açıklama ona göre uyarlanır.",
                "Auto-selected from local diagnostics; choosing another category adjusts the draft template."
              )}
            </p>
          </div>
          {userEdited && (
            <button
              onClick={() => loadSuggestion(category, true)}
              className="text-[11px] font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white underline cursor-pointer shrink-0"
            >
              {tr("Şablonu Sıfırla", "Reset Template")}
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => handleSelectCategory(cat.id)}
                className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-medium transition-all cursor-pointer ${
                  active
                    ? "bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-black dark:border-white shadow-sm"
                    : "bg-zinc-50 dark:bg-black border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:border-zinc-400 dark:hover:border-zinc-600"
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{tr(cat.labelTr, cat.labelEn)}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Auto-filled Title & Description */}
      <section className="rounded-2xl bg-white dark:bg-[#0f0f11] border border-zinc-200 dark:border-zinc-800 p-5 space-y-4">
        <div>
          <label className="block text-xs font-semibold text-zinc-950 dark:text-white mb-1.5">
            {tr("Başlık", "Title")}
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              setUserEdited(true);
              setPreviewMarkdown(null);
            }}
            placeholder={tr("[Bağlantı] Kısa hata özeti", "[Connection] Brief issue summary")}
            className="w-full bg-zinc-50 dark:bg-black border border-zinc-200 dark:border-zinc-800 rounded-xl px-3.5 py-2.5 text-xs text-zinc-950 dark:text-zinc-100 focus:outline-none focus:border-zinc-950 dark:focus:border-white"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-zinc-950 dark:text-white mb-1.5">
            {tr("Açıklama & Yeniden Üretme Adımları", "Description & Steps to Reproduce")}
          </label>
          <textarea
            rows={8}
            value={description}
            onChange={(e) => {
              setDescription(e.target.value);
              setUserEdited(true);
              setPreviewMarkdown(null);
            }}
            placeholder={tr(
              "Yaşadığınız sorunu ve adımları kısaca açıklayın...",
              "Briefly describe the issue and steps to reproduce..."
            )}
            className="w-full bg-zinc-50 dark:bg-black border border-zinc-200 dark:border-zinc-800 rounded-xl px-3.5 py-2.5 text-xs font-mono leading-relaxed text-zinc-950 dark:text-zinc-100 focus:outline-none focus:border-zinc-950 dark:focus:border-white resize-y"
          />
        </div>
      </section>

      {/* Opt-In Attachments (Logs & Diagnostics) */}
      <section className="rounded-2xl bg-white dark:bg-[#0f0f11] border border-zinc-200 dark:border-zinc-800 divide-y divide-zinc-200 dark:divide-zinc-800">
        <div className="px-5 py-3.5 flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
            {tr("İsteğe Bağlı Ekler (Varsayılan Kapalı)", "Optional Attachments (Off by Default)")}
          </h3>
          <span className="text-[11px] text-zinc-500">
            {tr(
              "Kullanıcı yolları (`C:\\Users\\<USER>`) otomatik maskelenir",
              "User paths (`C:\\Users\\<USER>`) are masked automatically"
            )}
          </span>
        </div>

        {/* Optional Diagnostics Summary */}
        <div className="p-5 space-y-3">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h4 className="text-sm font-semibold text-zinc-950 dark:text-white">
                {tr("Sistem Tanı Özetini Rapora Ekle", "Attach System Diagnostics Summary")}
              </h4>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                {tr(
                  "Yetki, WinDivert sürücüsü, servis durumu ve algılanan antivirüs bilgisini anonim olarak ekler.",
                  "Anonymously attaches privilege level, WinDivert driver, service state, and detected antivirus info."
                )}
              </p>
            </div>
            <ToggleSwitch
              checked={includeDiagnostics}
              onChange={(val) => {
                setIncludeDiagnostics(val);
                setPreviewMarkdown(null);
              }}
            />
          </div>

          {suggestion && suggestion.diagnosticsSummaryLines.length > 0 && (
            <div>
              <button
                onClick={() => setShowDiagPreview((v) => !v)}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white cursor-pointer"
              >
                {showDiagPreview ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
                {tr("Eklenecek tanı satırlarını gör", "Preview diagnostics lines")} (
                {suggestion.diagnosticsSummaryLines.length})
              </button>
              {showDiagPreview && (
                <div className="mt-2 rounded-xl bg-zinc-50 dark:bg-black border border-zinc-200 dark:border-zinc-800 p-3 font-mono text-[11px] text-zinc-700 dark:text-zinc-300 space-y-1">
                  {suggestion.diagnosticsSummaryLines.map((line, i) => (
                    <div key={i}>{line}</div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Optional Error Logs */}
        <div className="p-5 space-y-3">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <h4 className="text-sm font-semibold text-zinc-950 dark:text-white">
                  {tr("Hata Loglarını Rapora Ekle", "Attach Session Logs")}
                </h4>
                {suggestion && (
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400">
                    {suggestion.errorLogCount} {tr("hata/uyarı", "errors/warns")} ·{" "}
                    {suggestion.totalLogCount} {tr("toplam", "total")}
                  </span>
                )}
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                {tr(
                  "Sorunun daha hızlı çözülmesi için isterseniz oturum loglarını rapora dahil edebilirsiniz.",
                  "Optionally include sanitized session logs to help diagnose the problem faster."
                )}
              </p>
            </div>
            <ToggleSwitch
              checked={includeLogs}
              onChange={(val) => {
                setIncludeLogs(val);
                setPreviewMarkdown(null);
              }}
            />
          </div>

          {includeLogs && (
            <div className="space-y-2.5 pt-1">
              <div className="inline-flex p-1 rounded-xl bg-zinc-100 dark:bg-black border border-zinc-200 dark:border-zinc-800">
                <button
                  onClick={() => {
                    setLogsScope("errors");
                    setPreviewMarkdown(null);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                    logsScope === "errors"
                      ? "bg-zinc-950 text-white dark:bg-white dark:text-black"
                      : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
                  }`}
                >
                  {tr("Yalnızca Hata & Uyarılar", "Errors & Warnings Only")} ({suggestion?.errorLogCount ?? 0})
                </button>
                <button
                  onClick={() => {
                    setLogsScope("all");
                    setPreviewMarkdown(null);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                    logsScope === "all"
                      ? "bg-zinc-950 text-white dark:bg-white dark:text-black"
                      : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
                  }`}
                >
                  {tr("Son 30 Log Kaydı", "Last 30 Log Entries")} (
                  {Math.min(30, suggestion?.totalLogCount ?? 0)})
                </button>
              </div>

              <div>
                <button
                  onClick={() => setShowLogPreview((v) => !v)}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white cursor-pointer"
                >
                  {showLogPreview ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                  {tr("Eklenecek maskelenmiş logları incele", "Inspect masked log lines")} ({activeLogLines.length}{" "}
                  {tr("satır", "lines")})
                </button>

                {showLogPreview && (
                  <div className="mt-2 rounded-xl bg-zinc-50 dark:bg-black border border-zinc-200 dark:border-zinc-800 p-3 font-mono text-[11px] text-zinc-700 dark:text-zinc-300 max-h-48 overflow-y-auto space-y-1">
                    {activeLogLines.length > 0 ? (
                      activeLogLines.map((line, i) => (
                        <div key={i} className="break-all">
                          {line}
                        </div>
                      ))
                    ) : (
                      <div className="text-zinc-500">
                        {tr(
                          "Seçili kapsamda log kaydı bulunmuyor.",
                          "No log entries in the selected scope."
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Optional Full Markdown Preview */}
      {previewMarkdown && (
        <section className="rounded-2xl bg-white dark:bg-[#0f0f11] border border-zinc-200 dark:border-zinc-800 p-4 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-zinc-950 dark:text-white">
              <FileText className="w-3.5 h-3.5" />
              {tr("GitHub'da Açılacak Rapor Önizlemesi", "GitHub Report Preview")}
            </span>
            <button
              onClick={() => setPreviewMarkdown(null)}
              className="text-[11px] text-zinc-500 hover:text-zinc-950 dark:hover:text-white cursor-pointer"
            >
              {tr("Gizle", "Hide")}
            </button>
          </div>
          <pre className="rounded-xl bg-zinc-50 dark:bg-black border border-zinc-200 dark:border-zinc-800 p-3 font-mono text-[11px] text-zinc-800 dark:text-zinc-200 whitespace-pre-wrap break-words max-h-72 overflow-y-auto">
            {previewMarkdown}
          </pre>
        </section>
      )}

      {/* Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handlePreview}
            disabled={previewLoading || !title.trim() || !description.trim()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white hover:bg-zinc-100 dark:bg-[#0f0f11] dark:hover:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200 text-xs font-medium transition-colors cursor-pointer disabled:opacity-50"
          >
            {previewLoading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Eye className="w-3.5 h-3.5" />
            )}
            {previewMarkdown
              ? tr("Önizlemeyi Gizle", "Hide Preview")
              : tr("Tam Raporu Önizle", "Preview Full Report")}
          </button>

          <button
            onClick={handleCopyReport}
            disabled={!title.trim() || !description.trim()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white hover:bg-zinc-100 dark:bg-[#0f0f11] dark:hover:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200 text-xs font-medium transition-colors cursor-pointer disabled:opacity-50"
          >
            {copiedReport ? (
              <>
                <Check className="w-3.5 h-3.5" /> {tr("Kopyalandı", "Copied")}
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" /> {tr("Panoya Kopyala", "Copy to Clipboard")}
              </>
            )}
          </button>
        </div>

        <button
          onClick={handleOpenGithubIssue}
          disabled={submitting || !title.trim() || !description.trim()}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white dark:bg-white dark:hover:bg-zinc-200 dark:text-black text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
        >
          {submitting ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <ExternalLink className="w-3.5 h-3.5" />
          )}
          {tr("GitHub'da Hata Raporunu Aç", "Open Bug Report on GitHub")}
        </button>
      </div>

      {/* Security Advisory Notice */}
      <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800/80 flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-500">
        <span>
          {tr(
            "Güvenlik açığı bildiriyorsanız herkese açık Issue yerine özel güvenlik kanalını kullanın.",
            "If reporting a security vulnerability, please use the private disclosure channel instead of public issues."
          )}
        </span>
        <button
          onClick={() =>
            onOpenExternal(`${GITHUB_REPO_URL}/security/advisories/new`)
          }
          className="inline-flex items-center gap-1 font-semibold text-zinc-800 dark:text-zinc-200 hover:underline cursor-pointer"
        >
          {tr("Özel Güvenlik Bildirimi", "Private Security Advisory")}
          <ExternalLink className="w-3 h-3" />
        </button>
      </div>
    </div>
  );
}
