import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Eraser,
  Globe,
  Info,
  Loader2,
  Lock,
  Network,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Unlock,
} from "lucide-react";
import type { DohStatus, NetworkAdapterInfo } from "../types";

interface AdapterDnsViewProps {
  adapters: NetworkAdapterInfo[];
  dohStatus: DohStatus | null;
  loading: boolean;
  isAdmin: boolean;
  onRefresh: () => void;
  onApplyDns: (
    adapterName: string,
    primary: string,
    secondary?: string
  ) => Promise<void>;
  onResetDhcp: (adapterName: string) => Promise<void>;
  onFlushDns: () => Promise<void>;
  onApplyDoh: (
    adapterName: string,
    providerId: string,
    allowFallback: boolean
  ) => Promise<void>;
  onDisableDoh: (providerId?: string | null) => Promise<void>;
}

const ADAPTER_DNS_PRESETS = [
  {
    id: "cloudflare",
    name: "Cloudflare DNS",
    primary: "1.1.1.1",
    secondary: "1.0.0.1",
    tag: "En Hızlı",
  },
  {
    id: "yandex",
    name: "Yandex DNS",
    primary: "77.88.8.8",
    secondary: "77.88.8.1",
    tag: "TR Önerilen",
  },
  {
    id: "google",
    name: "Google DNS",
    primary: "8.8.8.8",
    secondary: "8.8.4.4",
    tag: "Standart",
  },
  {
    id: "adguard",
    name: "AdGuard DNS",
    primary: "94.140.14.14",
    secondary: "94.140.15.15",
    tag: "Reklam Engelli",
  },
];

export function AdapterDnsView({
  adapters,
  dohStatus,
  loading,
  isAdmin,
  onRefresh,
  onApplyDns,
  onResetDhcp,
  onFlushDns,
  onApplyDoh,
  onDisableDoh,
}: AdapterDnsViewProps) {
  const [selectedAdapter, setSelectedAdapter] = useState<string>("");
  const [customPrimary, setCustomPrimary] = useState("1.1.1.1");
  const [customSecondary, setCustomSecondary] = useState("1.0.0.1");
  const [allowFallback, setAllowFallback] = useState(true);
  const [busyAction, setBusyAction] = useState(false);

  useEffect(() => {
    if (adapters.length > 0) {
      const stillExists = adapters.some((a) => a.name === selectedAdapter);
      if (!stillExists) {
        setSelectedAdapter(adapters[0].name);
      }
    }
  }, [adapters, selectedAdapter]);

  const activeAdapter = adapters.find((a) => a.name === selectedAdapter);

  const activeDohIps = useMemo(() => {
    const set = new Set<string>();
    for (const s of dohStatus?.configuredServers ?? []) {
      if (s.autoUpgrade) {
        set.add(s.serverAddress.trim());
      }
    }
    return set;
  }, [dohStatus]);

  const adapterHasDoh = (adapter: NetworkAdapterInfo) =>
    !adapter.isDhcpDns &&
    adapter.dnsServers.some((ip) => activeDohIps.has(ip.trim()));

  const runAction = async (fn: () => Promise<void>) => {
    setBusyAction(true);
    try {
      await fn();
    } finally {
      setBusyAction(false);
    }
  };

  return (
    <div className="space-y-5 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-zinc-950 dark:text-white tracking-tight">
            Windows Adaptör DNS &amp; Şifreli DNS (DoH)
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            Aktif Wi-Fi veya Ethernet adaptörünüzün Windows DNS ayarını
            değiştirin, Windows 11&apos;de DNS-over-HTTPS (DoH) şifrelemesini
            açın veya Otomatik (DHCP) ayarına döndürün.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => runAction(onFlushDns)}
            disabled={busyAction}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-zinc-100 dark:bg-[#0f0f11] dark:hover:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200 text-xs font-medium transition-colors cursor-pointer disabled:opacity-50"
          >
            <Eraser className="w-3.5 h-3.5" />
            DNS Önbelleği Temizle
          </button>
          <button
            onClick={onRefresh}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-zinc-100 dark:bg-[#0f0f11] dark:hover:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200 text-xs font-medium transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`}
            />
            Yenile
          </button>
        </div>
      </div>

      {/* Info Box */}
      <div className="rounded-2xl bg-white dark:bg-[#0f0f11] border border-zinc-200 dark:border-zinc-800 px-4 py-3 flex items-start gap-3">
        <Info className="w-4 h-4 text-zinc-900 dark:text-white shrink-0 mt-0.5" />
        <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
          <strong className="text-zinc-950 dark:text-white">
            Alternatif 1, 2 ve 6
          </strong>{" "}
          profilleri dahili DNS yönlendirmesi içermediği için bu ekrandan{" "}
          <strong className="text-zinc-950 dark:text-white">
            Cloudflare (1.1.1.1)
          </strong>{" "}
          veya{" "}
          <strong className="text-zinc-950 dark:text-white">
            Yandex (77.88.8.8)
          </strong>{" "}
          DNS tanımlamanız önerilir. Windows 11 kullanıcıları aşağıdan{" "}
          <strong className="text-zinc-950 dark:text-white">
            Şifreli DNS (DoH)
          </strong>{" "}
          ile DNS sorgularını HTTPS üzerinden koruyabilir.
        </p>
      </div>

      {/* Adapter List */}
      <div className="space-y-2.5">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
          Aktif Ağ Adaptörleri
        </h3>
        {loading && adapters.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-[#0f0f11] border border-zinc-200 dark:border-zinc-800 p-8 flex items-center justify-center gap-2 text-xs text-zinc-500">
            <Loader2 className="w-4 h-4 animate-spin text-zinc-900 dark:text-white" />
            Ağ adaptörleri taranıyor...
          </div>
        ) : adapters.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-[#0f0f11] border border-zinc-200 dark:border-zinc-800 p-6 text-center text-xs text-zinc-500">
            Aktif (bağlı) ağ adaptörü bulunamadı.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {adapters.map((adapter) => {
              const selected = adapter.name === selectedAdapter;
              const isDohEncrypted = adapterHasDoh(adapter);
              return (
                <button
                  key={adapter.name}
                  onClick={() => setSelectedAdapter(adapter.name)}
                  className={`text-left rounded-2xl p-4 border transition-all cursor-pointer ${
                    selected
                      ? "bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-black dark:border-white"
                      : "bg-white dark:bg-[#0f0f11] border-zinc-200 dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-600"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Network className="w-4 h-4 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-sm font-semibold truncate">
                          {adapter.name}
                        </div>
                        <div
                          className={`text-[11px] truncate ${
                            selected
                              ? "text-zinc-300 dark:text-zinc-600"
                              : "text-zinc-500 dark:text-zinc-400"
                          }`}
                        >
                          {adapter.interfaceDescription}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {isDohEncrypted && (
                        <span
                          className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-md ${
                            selected
                              ? "bg-white text-black dark:bg-black dark:text-white"
                              : "bg-zinc-950 text-white dark:bg-white dark:text-black"
                          }`}
                        >
                          <Lock className="w-2.5 h-2.5" />
                          DoH
                        </span>
                      )}
                      <span
                        className={`text-[10px] font-medium px-2 py-0.5 rounded-md ${
                          selected
                            ? "bg-white/15 text-white dark:bg-black/10 dark:text-black"
                            : "bg-zinc-100 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-800"
                        }`}
                      >
                        {adapter.isDhcpDns ? "Otomatik (DHCP)" : "Özel DNS"}
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    <span
                      className={`text-[10px] ${
                        selected
                          ? "text-zinc-300 dark:text-zinc-600"
                          : "text-zinc-500"
                      }`}
                    >
                      Mevcut DNS:
                    </span>
                    {adapter.dnsServers.length > 0 ? (
                      adapter.dnsServers.map((ip) => (
                        <span
                          key={ip}
                          className={`font-mono text-[11px] px-2 py-0.5 rounded ${
                            selected
                              ? "bg-white/15 text-white dark:bg-black/10 dark:text-black"
                              : "bg-zinc-100 dark:bg-black border border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200"
                          }`}
                        >
                          {ip}
                        </span>
                      ))
                    ) : (
                      <span className="text-[11px] opacity-60">
                        Belirtilmemiş
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Windows 11 Encrypted DNS (DoH) Section */}
      {activeAdapter && (
        <div className="rounded-2xl bg-white dark:bg-[#0f0f11] border border-zinc-200 dark:border-zinc-800 p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black flex items-center justify-center shrink-0">
                <Lock className="w-4 h-4" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-semibold text-zinc-950 dark:text-white">
                    Windows Şifreli DNS (DNS-over-HTTPS)
                  </h3>
                  <span
                    className={`text-[10px] font-semibold px-2 py-0.5 rounded-md ${
                      dohStatus?.supported
                        ? "bg-zinc-950 text-white dark:bg-white dark:text-black"
                        : "bg-zinc-100 text-zinc-600 dark:bg-zinc-900 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-800"
                    }`}
                  >
                    {dohStatus?.supported
                      ? `Windows 11 · Derleme ${dohStatus.osBuild}`
                      : "Windows 11 Gerekli"}
                  </span>
                </div>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5 leading-relaxed">
                  {dohStatus?.note ||
                    "Windows DNS-over-HTTPS durumu denetleniyor..."}
                </p>
              </div>
            </div>

            {dohStatus?.supported && activeDohIps.size > 0 && (
              <button
                onClick={() => runAction(() => onDisableDoh(null))}
                disabled={!isAdmin || busyAction}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-900 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200 text-xs font-medium transition-colors cursor-pointer disabled:opacity-50 shrink-0"
              >
                <Unlock className="w-3.5 h-3.5" />
                DoH Şifrelemesini Kapat
              </button>
            )}
          </div>

          {dohStatus?.supported && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                {dohStatus.providers.map((provider) => {
                  const isCurrentAdapter =
                    !activeAdapter.isDhcpDns &&
                    activeAdapter.dnsServers[0] === provider.primary;
                  const isDohActive =
                    isCurrentAdapter && activeDohIps.has(provider.primary);

                  return (
                    <button
                      key={provider.id}
                      onClick={() =>
                        runAction(() =>
                          onApplyDoh(
                            activeAdapter.name,
                            provider.id,
                            allowFallback
                          )
                        )
                      }
                      disabled={!isAdmin || busyAction}
                      className={`rounded-xl p-3.5 text-left border transition-all cursor-pointer disabled:opacity-50 ${
                        isDohActive
                          ? "bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-black dark:border-white"
                          : "bg-zinc-50 dark:bg-black border-zinc-200 dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-600"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-semibold truncate">
                          {provider.name}
                        </span>
                        {isDohActive ? (
                          <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <Lock className="w-3 h-3 opacity-50 shrink-0" />
                        )}
                      </div>
                      <div className="font-mono text-[11px] mt-1.5">
                        {provider.primary} · {provider.secondary}
                      </div>
                      <div
                        className={`font-mono text-[10px] truncate mt-1 ${
                          isDohActive
                            ? "text-zinc-300 dark:text-zinc-600"
                            : "text-zinc-500"
                        }`}
                        title={provider.dohTemplate}
                      >
                        {provider.dohTemplate.replace(/^https:\/\//, "")}
                      </div>
                      <span
                        className={`inline-block mt-2 text-[10px] px-1.5 py-0.5 rounded font-medium ${
                          isDohActive
                            ? "bg-white/15 text-white dark:bg-black/10 dark:text-black"
                            : "bg-zinc-200/70 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400"
                        }`}
                      >
                        {isDohActive ? "DoH Aktif" : provider.tag}
                      </span>
                    </button>
                  );
                })}
              </div>

              <label className="flex items-center gap-2 text-[11px] text-zinc-600 dark:text-zinc-400 cursor-pointer select-none pt-1">
                <input
                  type="checkbox"
                  checked={allowFallback}
                  onChange={(e) => setAllowFallback(e.target.checked)}
                  className="rounded border-zinc-300 dark:border-zinc-700 accent-zinc-950 dark:accent-white"
                />
                <span>
                  DoH sunucusu geçici olarak yanıt vermezse standart UDP DNS
                  yedeklemesine izin ver (bağlantı kesilmesini önler)
                </span>
              </label>
            </>
          )}
        </div>
      )}

      {/* Standard IPv4 DNS Actions for Selected Adapter */}
      {activeAdapter && (
        <div className="rounded-2xl bg-white dark:bg-[#0f0f11] border border-zinc-200 dark:border-zinc-800 p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Globe className="w-4 h-4 text-zinc-900 dark:text-white" />
              <h3 className="text-sm font-semibold text-zinc-950 dark:text-white">
                &quot;{activeAdapter.name}&quot; için Standart Hızlı DNS
              </h3>
            </div>
            <button
              onClick={() => runAction(() => onResetDhcp(activeAdapter.name))}
              disabled={!isAdmin || busyAction}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-900 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200 text-xs font-medium transition-colors cursor-pointer disabled:opacity-50"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Otomatiğe Sıfırla (DHCP)
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
            {ADAPTER_DNS_PRESETS.map((preset) => {
              const isCurrent =
                !activeAdapter.isDhcpDns &&
                activeAdapter.dnsServers[0] === preset.primary;

              return (
                <button
                  key={preset.id}
                  onClick={() =>
                    runAction(() =>
                      onApplyDns(
                        activeAdapter.name,
                        preset.primary,
                        preset.secondary
                      )
                    )
                  }
                  disabled={!isAdmin || busyAction}
                  className={`rounded-xl p-3.5 text-left border transition-all cursor-pointer disabled:opacity-50 ${
                    isCurrent
                      ? "bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-black dark:border-white"
                      : "bg-zinc-50 dark:bg-black border-zinc-200 dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-600"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold">{preset.name}</span>
                    {isCurrent && <CheckCircle2 className="w-3.5 h-3.5" />}
                  </div>
                  <div className="font-mono text-[11px] mt-2">
                    {preset.primary}
                  </div>
                  <div
                    className={`font-mono text-[11px] ${
                      isCurrent
                        ? "text-zinc-300 dark:text-zinc-600"
                        : "text-zinc-500"
                    }`}
                  >
                    {preset.secondary}
                  </div>
                  <span
                    className={`inline-block mt-2 text-[10px] px-1.5 py-0.5 rounded ${
                      isCurrent
                        ? "bg-white/15 text-white dark:bg-black/10 dark:text-black"
                        : "bg-zinc-200/70 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400"
                    }`}
                  >
                    {preset.tag}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Custom IPv4 Form */}
          <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800">
            <div className="text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-2.5">
              Özel IPv4 DNS Adresi
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                value={customPrimary}
                onChange={(e) => setCustomPrimary(e.target.value)}
                placeholder="Birincil DNS (ör. 1.1.1.1)"
                className="flex-1 bg-zinc-50 dark:bg-black border border-zinc-200 dark:border-zinc-800 rounded-xl px-3 py-2 text-xs font-mono text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-zinc-950 dark:focus:border-white"
              />
              <input
                type="text"
                value={customSecondary}
                onChange={(e) => setCustomSecondary(e.target.value)}
                placeholder="İkincil DNS (opsiyonel)"
                className="flex-1 bg-zinc-50 dark:bg-black border border-zinc-200 dark:border-zinc-800 rounded-xl px-3 py-2 text-xs font-mono text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-zinc-950 dark:focus:border-white"
              />
              <button
                onClick={() =>
                  runAction(() =>
                    onApplyDns(
                      activeAdapter.name,
                      customPrimary,
                      customSecondary
                    )
                  )
                }
                disabled={!isAdmin || busyAction || !customPrimary.trim()}
                className="px-4 py-2 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white dark:bg-white dark:hover:bg-zinc-200 dark:text-black font-semibold text-xs transition-colors cursor-pointer disabled:opacity-50 shrink-0"
              >
                {busyAction ? "Uygulanıyor..." : "Özel DNS Uygula"}
              </button>
            </div>
            {!isAdmin && (
              <p className="text-[11px] text-zinc-500 mt-2">
                Adaptör DNS veya DoH değiştirmek için Yönetici yetkisi
                gereklidir.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
