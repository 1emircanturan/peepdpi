import { useEffect, useState } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { Copy, Minus, Square, X } from "lucide-react";
import peepLogo from "../assets/peeplogo.png";
import { APP_VERSION } from "../changelog";
import type { AppStatus } from "../types";

interface TitlebarProps {
  status: AppStatus | null;
  activeProfileLabel?: string;
}

export function Titlebar({ status, activeProfileLabel }: TitlebarProps) {
  const [maximized, setMaximized] = useState(false);

  const isConnected =
    Boolean(status?.instantRunning) || Boolean(status?.service.running);

  useEffect(() => {
    const win = getCurrentWindow();
    let mounted = true;
    win
      .isMaximized()
      .then((m) => {
        if (mounted) setMaximized(m);
      })
      .catch(() => {});

    const unlistenPromise = win.onResized(async () => {
      try {
        const m = await win.isMaximized();
        if (mounted) setMaximized(m);
      } catch {
        // ignore
      }
    });

    return () => {
      mounted = false;
      unlistenPromise.then((fn) => fn()).catch(() => {});
    };
  }, []);

  const handleMinimize = () => {
    getCurrentWindow().minimize().catch(() => {});
  };

  const handleToggleMaximize = async () => {
    const win = getCurrentWindow();
    try {
      await win.toggleMaximize();
      setMaximized(await win.isMaximized());
    } catch {
      // ignore
    }
  };

  const handleClose = () => {
    getCurrentWindow().close().catch(() => {});
  };

  return (
    <header
      data-tauri-drag-region
      onDoubleClick={handleToggleMaximize}
      className="h-9 shrink-0 flex items-center justify-between pl-3.5 pr-1 border-b border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#0a0a0b] select-none transition-colors"
    >
      {/* Left: Brand & Live Pill */}
      <div
        data-tauri-drag-region
        className="flex items-center gap-2.5 min-w-0 pointer-events-none"
      >
        <img
          src={peepLogo}
          alt="peepDPI"
          className="w-4 h-4 rounded-[4px] object-cover border border-zinc-300 dark:border-zinc-700 bg-black"
          draggable={false}
        />
        <span className="text-xs font-bold tracking-tight text-zinc-950 dark:text-white">
          peepDPI
        </span>
        <span className="text-[10px] font-mono text-zinc-500 dark:text-zinc-500">
          v{APP_VERSION}
        </span>

        <span className="h-3 w-px bg-zinc-200 dark:bg-zinc-800 mx-0.5" />

        <span className="inline-flex items-center gap-1.5 text-[11px] text-zinc-600 dark:text-zinc-400 truncate">
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              isConnected
                ? "bg-zinc-950 dark:bg-white shadow-[0_0_6px_rgba(0,0,0,0.4)] dark:shadow-[0_0_6px_rgba(255,255,255,0.8)]"
                : "bg-zinc-300 dark:bg-zinc-700"
            }`}
          />
          <span className="truncate">
            {isConnected
              ? `Aktif · ${activeProfileLabel || "Bağlı"}`
              : "Pasif"}
          </span>
        </span>
      </div>

      {/* Right: Window Controls */}
      <div className="flex items-center gap-0.5">
        <button
          onClick={handleMinimize}
          title="Küçült"
          className="w-9 h-7 rounded-md flex items-center justify-center text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/80 hover:text-zinc-950 dark:hover:text-white transition-colors cursor-pointer"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={handleToggleMaximize}
          title={maximized ? "Önceki Boyut" : "Büyüt"}
          className="w-9 h-7 rounded-md flex items-center justify-center text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/80 hover:text-zinc-950 dark:hover:text-white transition-colors cursor-pointer"
        >
          {maximized ? (
            <Copy className="w-3 h-3 rotate-90" />
          ) : (
            <Square className="w-3 h-3" />
          )}
        </button>
        <button
          onClick={handleClose}
          title="Kapat"
          className="w-9 h-7 rounded-md flex items-center justify-center text-zinc-500 dark:text-zinc-400 hover:bg-zinc-950 hover:text-white dark:hover:bg-white dark:hover:text-black transition-colors cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </header>
  );
}
