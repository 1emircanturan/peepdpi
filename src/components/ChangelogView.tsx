import type { ReactNode } from "react";
import {
  Calendar,
  CheckCircle2,
  Download,
  ExternalLink,
  History,
  Loader2,
  Package,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  WifiOff,
} from "lucide-react";
import {
  APP_VERSION,
  FALLBACK_RELEASES,
  GITHUB_RELEASES_URL,
  GITHUB_REPO_SLUG,
} from "../changelog";
import type {
  GithubRelease,
  UpdateCheckResult,
  UpdateDownloadProgress,
} from "../types";

interface ChangelogViewProps {
  releases: GithubRelease[];
  releasesLoading: boolean;
  releasesError: string | null;
  updateCheck: UpdateCheckResult | null;
  checkingUpdate: boolean;
  downloadingUpdate: boolean;
  downloadProgress: UpdateDownloadProgress | null;
  onRefreshReleases: () => void;
  onCheckUpdates: () => void;
  onInstallUpdate: (
    downloadUrl: string,
    assetName: string,
    checksumUrl?: string | null
  ) => void;
  onOpenExternal: (url: string) => void;
}

function formatDate(iso: string): string {
  if (!iso) return "";
  try {
    const d = new Date(iso);
    return new Intl.DateTimeFormat("tr-TR", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(d);
  } catch {
    return iso.slice(0, 10);
  }
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function renderInlineMarkdown(text: string): ReactNode[] {
  // Safely render **bold** and `code` spans
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong
          key={i}
          className="font-semibold text-zinc-950 dark:text-white"
        >
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code
          key={i}
          className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-200"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={i}>{part}</span>;
  });
}

function ReleaseBody({ body }: { body: string }) {
  const lines = body
    .split(/\r?\n/)
    .map((l) => l.trimEnd())
    .filter((l, idx, arr) => !(l.trim() === "" && arr[idx - 1]?.trim() === ""));

  if (lines.length === 0) {
    return (
      <p className="text-xs text-zinc-500 dark:text-zinc-400">
        Bu sürüm için açıklama girilmemiş.
      </p>
    );
  }

  return (
    <div className="space-y-2">
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={i} className="h-1" />;

        if (trimmed.startsWith("### ")) {
          return (
            <h4
              key={i}
              className="text-xs font-bold uppercase tracking-wider text-zinc-950 dark:text-white pt-2 first:pt-0"
            >
              {trimmed.slice(4)}
            </h4>
          );
        }
        if (trimmed.startsWith("## ")) {
          return (
            <h3
              key={i}
              className="text-sm font-bold text-zinc-950 dark:text-white pt-2 first:pt-0"
            >
              {trimmed.slice(3)}
            </h3>
          );
        }
        if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
          return (
            <div
              key={i}
              className="flex items-start gap-2.5 text-xs leading-relaxed text-zinc-700 dark:text-zinc-300"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-zinc-900 dark:bg-white shrink-0 mt-1.5" />
              <span>{renderInlineMarkdown(trimmed.slice(2))}</span>
            </div>
          );
        }

        return (
          <p
            key={i}
            className="text-xs leading-relaxed text-zinc-700 dark:text-zinc-300"
          >
            {renderInlineMarkdown(trimmed)}
          </p>
        );
      })}
    </div>
  );
}

export function ChangelogView({
  releases,
  releasesLoading,
  releasesError,
  updateCheck,
  checkingUpdate,
  downloadingUpdate,
  downloadProgress,
  onRefreshReleases,
  onCheckUpdates,
  onInstallUpdate,
  onOpenExternal,
}: ChangelogViewProps) {
  const displayList =
    releases.length > 0 ? releases : FALLBACK_RELEASES;
  const usingFallback = releases.length === 0 && Boolean(releasesError);

  return (
    <div className="space-y-5 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-semibold text-zinc-950 dark:text-white tracking-tight">
              Güncelleme Notları
            </h2>
            <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded-md bg-zinc-950 text-white dark:bg-white dark:text-black">
              v{APP_VERSION}
            </span>
          </div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            Sürüm notları doğrudan{" "}
            <span className="font-mono text-zinc-700 dark:text-zinc-300">
              github.com/{GITHUB_REPO_SLUG}/releases
            </span>{" "}
            üzerinden canlı çekilir.
          </p>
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
            Güncellemeleri Denetle
          </button>
          <button
            onClick={onRefreshReleases}
            disabled={releasesLoading}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-zinc-100 dark:bg-[#0f0f11] dark:hover:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200 text-xs font-medium transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${releasesLoading ? "animate-spin" : ""}`}
            />
            Yenile
          </button>
          <button
            onClick={() => onOpenExternal(GITHUB_RELEASES_URL)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-zinc-100 dark:bg-[#0f0f11] dark:hover:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200 text-xs font-medium transition-colors cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            GitHub
          </button>
        </div>
      </div>

      {/* Live Update Banner */}
      {updateCheck && (
        <div
          className={`rounded-2xl p-4 border ${
            updateCheck.updateAvailable
              ? "bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-black dark:border-white"
              : "bg-white dark:bg-[#0f0f11] border-zinc-200 dark:border-zinc-800"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              {updateCheck.updateAvailable ? (
                <Sparkles className="w-5 h-5 shrink-0" />
              ) : (
                <CheckCircle2 className="w-5 h-5 text-zinc-900 dark:text-white shrink-0" />
              )}
              <div className="min-w-0">
                <div className="text-xs font-bold">
                  {updateCheck.updateAvailable
                    ? `Yeni sürüm mevcut: ${updateCheck.latestVersion}`
                    : `peepDPI güncel (${updateCheck.currentVersion})`}
                </div>
                <p
                  className={`text-[11px] mt-0.5 ${
                    updateCheck.updateAvailable
                      ? "opacity-80"
                      : "text-zinc-500 dark:text-zinc-400"
                  }`}
                >
                  {updateCheck.updateAvailable
                    ? `${updateCheck.releaseName}${
                        updateCheck.assetSize
                          ? ` · ${formatBytes(updateCheck.assetSize)}`
                          : ""
                      }`
                    : `Son kontrol edilen GitHub sürümü: ${updateCheck.latestVersion}`}
                </p>
              </div>
            </div>

            {updateCheck.updateAvailable && (
              <div className="flex items-center gap-2 shrink-0">
                {updateCheck.checksumUrl && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-1 rounded-lg bg-white/15 dark:bg-black/15">
                    <ShieldCheck className="w-3 h-3" />
                    SHA-256 Doğrulamalı
                  </span>
                )}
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
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white hover:bg-zinc-200 text-black dark:bg-black dark:hover:bg-zinc-800 dark:text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {downloadingUpdate ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Download className="w-3.5 h-3.5" />
                    )}
                    {downloadingUpdate
                      ? "Güncelleniyor..."
                      : "Güncelle ve Yeniden Başlat"}
                  </button>
                ) : (
                  <button
                    onClick={() => onOpenExternal(updateCheck.htmlUrl)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white hover:bg-zinc-200 text-black dark:bg-black dark:hover:bg-zinc-800 dark:text-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    GitHub&apos;dan İndir
                  </button>
                )}
              </div>
            )}
          </div>

          {downloadingUpdate && downloadProgress && (
            <div className="mt-3.5 pt-3 border-t border-white/15 dark:border-black/15 space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-mono">
                <span>{downloadProgress.status}</span>
                <span>
                  {formatBytes(downloadProgress.downloaded)}
                  {downloadProgress.total
                    ? ` / ${formatBytes(downloadProgress.total)} (${Math.round(
                        downloadProgress.percent
                      )}%)`
                    : ""}
                </span>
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

      {/* Offline Fallback Notice */}
      {usingFallback && (
        <div className="rounded-2xl bg-white dark:bg-[#0f0f11] border border-zinc-200 dark:border-zinc-800 px-4 py-3 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5 text-zinc-600 dark:text-zinc-400">
            <WifiOff className="w-4 h-4 shrink-0" />
            <span>
              GitHub Releases&apos;a ulaşılamadı ({releasesError}). Yerleşik
              sürüm notları gösteriliyor.
            </span>
          </div>
          <button
            onClick={onRefreshReleases}
            className="text-xs font-semibold text-zinc-950 dark:text-white hover:underline shrink-0 cursor-pointer"
          >
            Tekrar Dene
          </button>
        </div>
      )}

      {/* Releases Timeline */}
      {releasesLoading && releases.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#0f0f11] border border-zinc-200 dark:border-zinc-800 p-10 flex items-center justify-center gap-2.5 text-xs text-zinc-500">
          <Loader2 className="w-4 h-4 animate-spin text-zinc-900 dark:text-white" />
          GitHub Releases üzerinden sürüm notları yükleniyor...
        </div>
      ) : (
        <div className="relative space-y-5 before:content-[''] before:absolute before:left-5 before:top-4 before:bottom-4 before:w-px before:bg-zinc-200 dark:before:bg-zinc-800">
          {displayList.map((release, idx) => {
            const isLatest = idx === 0;
            const isCurrent =
              release.tagName.replace(/^v/i, "") === APP_VERSION;
            const setupAsset = release.assets.find((a) =>
              a.name.toLowerCase().endsWith(".exe")
            );
            const checksumAsset = release.assets.find(
              (a) => a.name.toLowerCase() === "sha256sums.txt"
            );

            return (
              <article key={release.tagName} className="relative pl-12">
                <div
                  className={`absolute left-3 top-5 w-4 h-4 rounded-full border-2 ${
                    isLatest
                      ? "bg-zinc-950 border-zinc-950 dark:bg-white dark:border-white"
                      : "bg-white border-zinc-400 dark:bg-[#050505] dark:border-zinc-600"
                  }`}
                />

                <div className="rounded-2xl bg-white dark:bg-[#0f0f11] border border-zinc-200 dark:border-zinc-800 p-5 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-bold text-zinc-950 dark:text-white">
                          {release.tagName}
                        </span>
                        {isLatest && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-md bg-zinc-950 text-white dark:bg-white dark:text-black">
                            <Sparkles className="w-2.5 h-2.5" />
                            En Yeni
                          </span>
                        )}
                        {isCurrent && (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300">
                            Yüklü Sürüm
                          </span>
                        )}
                        {release.prerelease && (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400">
                            Ön Sürüm
                          </span>
                        )}
                      </div>
                      <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mt-1.5">
                        {release.name}
                      </h3>
                    </div>

                    <div className="flex items-center gap-3">
                      {release.publishedAt && (
                        <span className="inline-flex items-center gap-1.5 text-[11px] text-zinc-500 dark:text-zinc-400 font-mono">
                          <Calendar className="w-3.5 h-3.5" />
                          {formatDate(release.publishedAt)}
                        </span>
                      )}
                      <button
                        onClick={() => onOpenExternal(release.htmlUrl)}
                        title="GitHub Release Sayfasını Aç"
                        className="p-1.5 rounded-lg bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-900 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white transition-colors cursor-pointer"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800/80">
                    <ReleaseBody body={release.body} />
                  </div>

                  {release.assets.length > 0 && (
                    <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800/80 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Package className="w-3.5 h-3.5 text-zinc-400 mr-0.5" />
                        {release.assets.map((asset) => (
                          <span
                            key={asset.name}
                            className="font-mono text-[10.5px] px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-black border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300"
                          >
                            {asset.name} ({formatBytes(asset.size)})
                          </span>
                        ))}
                      </div>

                      {!isCurrent && setupAsset && (
                        <button
                          onClick={() =>
                            onInstallUpdate(
                              setupAsset.downloadUrl,
                              setupAsset.name,
                              checksumAsset?.downloadUrl
                            )
                          }
                          disabled={downloadingUpdate}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-950 hover:bg-zinc-800 text-white dark:bg-white dark:hover:bg-zinc-200 dark:text-black text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-50"
                        >
                          <Download className="w-3 h-3" />
                          Kur ve Yeniden Başlat
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Footer note */}
      <div className="flex items-center justify-between text-[11px] text-zinc-500 pt-1">
        <span className="inline-flex items-center gap-1.5">
          <History className="w-3.5 h-3.5" />
          Kaynak: GitHub Releases ({GITHUB_REPO_SLUG})
        </span>
        <span>Toplam {displayList.length} sürüm listelendi</span>
      </div>
    </div>
  );
}
