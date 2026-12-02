import { useState } from "react";
import {
  Check,
  Copy,
  Flame,
  Globe2,
  Info,
  Play,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import type {
  AppSettings,
  AppStatus,
  CustomDnsConfig,
  DnsPreset,
  Profile,
} from "../types";

interface ProfilesViewProps {
  profiles: Profile[];
  dnsPresets: DnsPreset[];
  settings: AppSettings;
  status: AppStatus | null;
  commandPreview: string;
  busy: boolean;
  onUpdateSettings: (next: AppSettings) => void;
  onApplyAndConnect: (profileId: string) => void;
}

export function ProfilesView({
  profiles,
  dnsPresets,
  settings,
  status,
  commandPreview,
  busy,
  onUpdateSettings,
  onApplyAndConnect,
}: ProfilesViewProps) {
  const [copied, setCopied] = useState(false);

  const selectedProfile =
    profiles.find((p) => p.id === settings.selectedProfileId) ?? profiles[0];
  const selectedDnsPreset =
    dnsPresets.find((d) => d.id === settings.dnsPresetId) ?? dnsPresets[0];

  const handleCustomDnsChange = (field: keyof CustomDnsConfig, val: string) => {
    const nextCustom: CustomDnsConfig = {
      ...settings.customDns,
      [field]:
        field === "ipv4Port" || field === "ipv6Port"
          ? Math.max(0, Math.min(65535, Number(val) || 0))
          : val,
    };
    onUpdateSettings({
      ...settings,
      dnsPresetId: "custom",
      customDns: nextCustom,
    });
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(commandPreview);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-zinc-950 dark:text-white tracking-tight">
            Türkiye & Superonline Profilleri
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            Orijinal paketteki 7 hazır profilin tamamı. Seçtiğiniz profil hem
            Anlık Modda hem Windows Servisinde kullanılır.
          </p>
        </div>

        <button
          onClick={() => onApplyAndConnect(settings.selectedProfileId)}
          disabled={busy}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white dark:bg-white dark:hover:bg-zinc-200 dark:text-black font-semibold text-xs transition-colors cursor-pointer disabled:opacity-50"
        >
          <Play className="w-3.5 h-3.5 fill-current" />
          {status?.instantRunning
            ? "Yeni Profille Yeniden Başlat"
            : "Seçili Profille Bağlan"}
        </button>
      </div>

      {/* 7 Profiles Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {profiles.map((profile) => {
          const isSelected = settings.selectedProfileId === profile.id;
          const isRunningThis = status?.activeProfileId === profile.id;

          return (
            <button
              key={profile.id}
              onClick={() =>
                onUpdateSettings({
                  ...settings,
                  selectedProfileId: profile.id,
                })
              }
              className={`text-left rounded-2xl p-4 border transition-all duration-150 cursor-pointer relative ${
                isSelected
                  ? "bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-black dark:border-white shadow-sm"
                  : "bg-white dark:bg-[#0f0f11] border-zinc-200 dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-600"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  {profile.recommended ? (
                    <Sparkles className="w-4 h-4 shrink-0" />
                  ) : profile.isAggressive ? (
                    <Flame className="w-4 h-4 shrink-0" />
                  ) : (
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                  )}
                  <h3 className="text-[13px] font-semibold truncate">
                    {profile.name}
                  </h3>
                </div>
                <div
                  className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 mt-0.5 ${
                    isSelected
                      ? "bg-white border-white text-black dark:bg-black dark:border-black dark:text-white"
                      : "border-zinc-300 dark:border-zinc-700"
                  }`}
                >
                  {isSelected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                </div>
              </div>

              <p
                className={`text-[11px] mt-2 leading-relaxed ${
                  isSelected
                    ? "text-zinc-300 dark:text-zinc-600"
                    : "text-zinc-500 dark:text-zinc-400"
                }`}
              >
                {profile.description}
              </p>

              <div className="flex flex-wrap items-center gap-1.5 mt-3">
                {isRunningThis && (
                  <span
                    className={`text-[10px] font-semibold px-2 py-0.5 rounded-md ${
                      isSelected
                        ? "bg-white/20 text-white dark:bg-black/15 dark:text-black"
                        : "bg-zinc-950 text-white dark:bg-white dark:text-black"
                    }`}
                  >
                    Şu An Aktif
                  </span>
                )}
                {profile.tags.map((tag) => (
                  <span
                    key={tag}
                    className={`text-[10px] font-medium px-2 py-0.5 rounded-md ${
                      isSelected
                        ? "bg-white/15 text-zinc-100 dark:bg-black/10 dark:text-zinc-800"
                        : "bg-zinc-100 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-800"
                    }`}
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </button>
          );
        })}
      </div>

      {/* Built-in DNS Redirect Selector */}
      <div className="rounded-2xl bg-white dark:bg-[#0f0f11] border border-zinc-200 dark:border-zinc-800 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Globe2 className="w-4 h-4 text-zinc-900 dark:text-white" />
            <div>
              <h3 className="text-sm font-semibold text-zinc-950 dark:text-white">
                Dahili DNS Yönlendirme Seçici
              </h3>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                DNS yönlendirmesi kullanan profillerde (`--dns-addr`) hangi DNS
                sunucusunun kullanılacağını seçin.
              </p>
            </div>
          </div>

          <select
            value={
              settings.forceDnsRedir === null
                ? "auto"
                : settings.forceDnsRedir
                ? "on"
                : "off"
            }
            onChange={(e) => {
              const v = e.target.value;
              onUpdateSettings({
                ...settings,
                forceDnsRedir: v === "auto" ? null : v === "on",
              });
            }}
            className="bg-zinc-50 dark:bg-black border border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200 text-xs rounded-xl px-3 py-1.5 focus:outline-none focus:border-zinc-950 dark:focus:border-white cursor-pointer"
          >
            <option value="auto" className="bg-white dark:bg-zinc-950">
              Profil Varsayılanı (
              {selectedProfile?.usesDnsRedir ? "Açık" : "Kapalı"})
            </option>
            <option value="on" className="bg-white dark:bg-zinc-950">
              Tüm Profillerde Zorla Açık
            </option>
            <option value="off" className="bg-white dark:bg-zinc-950">
              Dahili DNS Kapalı
            </option>
          </select>
        </div>

        {/* DNS Preset Pills */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {dnsPresets.map((preset) => {
            const active = settings.dnsPresetId === preset.id;
            return (
              <button
                key={preset.id}
                onClick={() =>
                  onUpdateSettings({
                    ...settings,
                    dnsPresetId: preset.id,
                  })
                }
                className={`rounded-xl p-2.5 text-left border transition-all cursor-pointer ${
                  active
                    ? "bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-black dark:border-white"
                    : "bg-zinc-50 dark:bg-black border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:border-zinc-400 dark:hover:border-zinc-600"
                }`}
              >
                <div className="text-xs font-semibold truncate">
                  {preset.name.split(" (")[0]}
                </div>
                <div
                  className={`text-[10px] font-mono mt-0.5 truncate ${
                    active
                      ? "text-zinc-300 dark:text-zinc-600"
                      : "text-zinc-500 dark:text-zinc-400"
                  }`}
                >
                  {preset.id === "custom"
                    ? `${settings.customDns.ipv4}:${settings.customDns.ipv4Port}`
                    : `${preset.ipv4}:${preset.ipv4Port}`}
                </div>
              </button>
            );
          })}
        </div>

        {selectedDnsPreset && (
          <div className="flex items-start gap-2 text-[11px] text-zinc-600 dark:text-zinc-400 bg-zinc-50 dark:bg-black border border-zinc-200/70 dark:border-zinc-800/70 rounded-xl px-3 py-2">
            <Info className="w-3.5 h-3.5 text-zinc-800 dark:text-zinc-200 shrink-0 mt-0.5" />
            <span>{selectedDnsPreset.note}</span>
          </div>
        )}

        {/* Custom DNS Form */}
        {settings.dnsPresetId === "custom" && (
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-1">
            <div>
              <label className="block text-[11px] text-zinc-500 dark:text-zinc-400 mb-1">
                IPv4 Adresi
              </label>
              <input
                type="text"
                value={settings.customDns.ipv4}
                onChange={(e) => handleCustomDnsChange("ipv4", e.target.value)}
                placeholder="77.88.8.8"
                className="w-full bg-zinc-50 dark:bg-black border border-zinc-200 dark:border-zinc-800 rounded-xl px-3 py-2 text-xs font-mono text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-zinc-950 dark:focus:border-white"
              />
            </div>
            <div>
              <label className="block text-[11px] text-zinc-500 dark:text-zinc-400 mb-1">
                IPv4 Port
              </label>
              <input
                type="number"
                value={settings.customDns.ipv4Port}
                onChange={(e) =>
                  handleCustomDnsChange("ipv4Port", e.target.value)
                }
                placeholder="1253"
                className="w-full bg-zinc-50 dark:bg-black border border-zinc-200 dark:border-zinc-800 rounded-xl px-3 py-2 text-xs font-mono text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-zinc-950 dark:focus:border-white"
              />
            </div>
            <div>
              <label className="block text-[11px] text-zinc-500 dark:text-zinc-400 mb-1">
                IPv6 Adresi (Opsiyonel)
              </label>
              <input
                type="text"
                value={settings.customDns.ipv6}
                onChange={(e) => handleCustomDnsChange("ipv6", e.target.value)}
                placeholder="2a02:6b8::feed:0ff"
                className="w-full bg-zinc-50 dark:bg-black border border-zinc-200 dark:border-zinc-800 rounded-xl px-3 py-2 text-xs font-mono text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-zinc-950 dark:focus:border-white"
              />
            </div>
            <div>
              <label className="block text-[11px] text-zinc-500 dark:text-zinc-400 mb-1">
                IPv6 Port
              </label>
              <input
                type="number"
                value={settings.customDns.ipv6Port}
                onChange={(e) =>
                  handleCustomDnsChange("ipv6Port", e.target.value)
                }
                placeholder="1253"
                className="w-full bg-zinc-50 dark:bg-black border border-zinc-200 dark:border-zinc-800 rounded-xl px-3 py-2 text-xs font-mono text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-zinc-950 dark:focus:border-white"
              />
            </div>
          </div>
        )}

        {/* Live Command Preview */}
        <div className="pt-1">
          <div className="flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400 mb-1.5">
            <span>Canlı Komut Önizlemesi</span>
            <button
              onClick={handleCopy}
              className="inline-flex items-center gap-1 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5" /> Kopyalandı
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" /> Kopyala
                </>
              )}
            </button>
          </div>
          <div className="rounded-xl bg-zinc-50 dark:bg-black border border-zinc-200 dark:border-zinc-800 px-3.5 py-2.5 font-mono text-xs text-zinc-900 dark:text-zinc-200 break-all">
            {commandPreview}
          </div>
        </div>
      </div>
    </div>
  );
}
