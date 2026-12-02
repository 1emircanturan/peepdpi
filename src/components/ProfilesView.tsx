import { useState } from "react";
import {
  Check,
  Copy,
  Filter,
  Flame,
  Globe2,
  Info,
  Pencil,
  Play,
  Plus,
  ShieldCheck,
  Sliders,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import type {
  AppSettings,
  AppStatus,
  CustomDnsConfig,
  CustomProfile,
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
  onSaveCustomProfile: (profile: CustomProfile) => Promise<void>;
  onDeleteCustomProfile: (profileId: string) => Promise<void>;
  onApplyAndConnect: (profileId: string) => void;
}

const DOMAIN_PACKS: Array<{
  id: string;
  label: string;
  domains: string[];
}> = [
  {
    id: "discord",
    label: "Discord",
    domains: [
      "discord.com",
      "discord.gg",
      "discordapp.com",
      "discordapp.net",
      "discord.media",
      "cdn.discordapp.com",
      "gateway.discord.gg",
      "discord.co",
      "discordstatus.com",
      "dis.gd",
    ],
  },
  {
    id: "roblox",
    label: "Roblox",
    domains: [
      "roblox.com",
      "rbxcdn.com",
      "robloxlabs.com",
      "rbx.com",
      "roblox.qq.com",
    ],
  },
  {
    id: "media",
    label: "Pastebin & Medya",
    domains: [
      "pastebin.com",
      "imgur.com",
      "i.imgur.com",
      "wattpad.com",
      "w.tt",
    ],
  },
];

const FLAG_CHIPS = [
  "-5",
  "-9",
  "--set-ttl 5",
  "--set-ttl 3",
  "--wrong-checksum",
  "--fake-gen 5",
  "--native-frag",
  "-e 2",
];

function cleanDomainInput(raw: string): string | null {
  let s = raw.trim().toLowerCase();
  s = s.replace(/^https?:\/\//, "");
  s = s.split("/")[0].split(":")[0].replace(/^\.+|\.+$/g, "");
  if (s.length < 3 || !s.includes(".")) return null;
  if (!/^[a-z0-9.-]+$/.test(s)) return null;
  return s;
}

export function ProfilesView({
  profiles,
  dnsPresets,
  settings,
  status,
  commandPreview,
  busy,
  onUpdateSettings,
  onSaveCustomProfile,
  onDeleteCustomProfile,
  onApplyAndConnect,
}: ProfilesViewProps) {
  const [copied, setCopied] = useState(false);

  // Custom Profile Form State
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string>("");
  const [cpName, setCpName] = useState("");
  const [cpShort, setCpShort] = useState("");
  const [cpDesc, setCpDesc] = useState("");
  const [cpArgs, setCpArgs] = useState("-5 --set-ttl 5");
  const [cpDnsRedir, setCpDnsRedir] = useState(true);
  const [savingCp, setSavingCp] = useState(false);

  // Blacklist Domain Input
  const [domainInput, setDomainInput] = useState("");
  const [domainError, setDomainError] = useState<string | null>(null);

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

  const openNewProfileForm = () => {
    setEditingId("");
    setCpName("");
    setCpShort("");
    setCpDesc("");
    setCpArgs("-5 --set-ttl 5");
    setCpDnsRedir(true);
    setEditorOpen(true);
  };

  const openEditProfileForm = (profile: Profile) => {
    const raw = settings.customProfiles.find((c) => c.id === profile.id);
    setEditingId(profile.id);
    setCpName(raw?.name ?? profile.name);
    setCpShort(raw?.shortLabel ?? profile.shortLabel);
    setCpDesc(raw?.description ?? profile.description);
    setCpArgs(raw?.args ?? profile.baseArgs.join(" "));
    setCpDnsRedir(raw?.usesDnsRedir ?? profile.usesDnsRedir);
    setEditorOpen(true);
  };

  const handleSaveCustom = async () => {
    setSavingCp(true);
    try {
      await onSaveCustomProfile({
        id: editingId,
        name: cpName,
        shortLabel: cpShort,
        description: cpDesc,
        args: cpArgs,
        usesDnsRedir: cpDnsRedir,
      });
      setEditorOpen(false);
    } finally {
      setSavingCp(false);
    }
  };

  const appendFlagChip = (flag: string) => {
    const trimmed = cpArgs.trim();
    if (trimmed.split(/\s+/).includes(flag)) return;
    setCpArgs(trimmed ? `${trimmed} ${flag}` : flag);
  };

  const handleAddDomain = () => {
    const entries = domainInput
      .split(/[\s,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (entries.length === 0) return;

    const valid: string[] = [];
    for (const entry of entries) {
      const cleaned = cleanDomainInput(entry);
      if (!cleaned) {
        setDomainError(`Geçersiz domain biçimi: "${entry}" (ör. discord.com)`);
        return;
      }
      valid.push(cleaned);
    }
    setDomainError(null);
    const merged = Array.from(
      new Set([...settings.blacklistDomains, ...valid])
    ).sort();
    onUpdateSettings({
      ...settings,
      blacklistEnabled: true,
      blacklistDomains: merged,
    });
    setDomainInput("");
  };

  const handleTogglePack = (packDomains: string[]) => {
    const currentSet = new Set(settings.blacklistDomains);
    const allPresent = packDomains.every((d) => currentSet.has(d));
    let next: string[];
    if (allPresent) {
      next = settings.blacklistDomains.filter((d) => !packDomains.includes(d));
    } else {
      next = Array.from(
        new Set([...settings.blacklistDomains, ...packDomains])
      ).sort();
    }
    onUpdateSettings({
      ...settings,
      blacklistEnabled: next.length > 0 ? true : settings.blacklistEnabled,
      blacklistDomains: next,
    });
  };

  const handleRemoveDomain = (domain: string) => {
    const next = settings.blacklistDomains.filter((d) => d !== domain);
    onUpdateSettings({
      ...settings,
      blacklistDomains: next,
    });
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-zinc-950 dark:text-white tracking-tight">
            Profiller, Özel Parametreler & DNS
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            7 hazır Türkiye profili, kendi özel profilleriniz, dahili DNS ve
            domain bazlı Blacklist yönetimi.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={openNewProfileForm}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-zinc-100 dark:bg-[#0f0f11] dark:hover:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-white text-xs font-medium transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Özel Profil Oluştur
          </button>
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
      </div>

      {/* Custom Profile Editor Drawer */}
      {editorOpen && (
        <div className="rounded-2xl bg-white dark:bg-[#0f0f11] border-2 border-zinc-950 dark:border-white p-5 space-y-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-zinc-950 dark:text-white" />
              <h3 className="text-sm font-semibold text-zinc-950 dark:text-white">
                {editingId ? "Özel Profili Düzenle" : "Yeni Özel Profil Oluştur"}
              </h3>
            </div>
            <button
              onClick={() => setEditorOpen(false)}
              className="p-1 rounded-lg text-zinc-500 hover:text-zinc-950 dark:hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                Profil Adı
              </label>
              <input
                type="text"
                value={cpName}
                onChange={(e) => setCpName(e.target.value)}
                placeholder="Örn: TurkNet Özel Ayarım"
                className="w-full bg-zinc-50 dark:bg-black border border-zinc-200 dark:border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-zinc-950 dark:focus:border-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                Kısa Etiket (Tepsi menüsü için)
              </label>
              <input
                type="text"
                value={cpShort}
                onChange={(e) => setCpShort(e.target.value)}
                placeholder="Örn: TurkNet Özel"
                className="w-full bg-zinc-50 dark:bg-black border border-zinc-200 dark:border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-zinc-950 dark:focus:border-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-zinc-600 dark:text-zinc-400 mb-1">
              Açıklama (Opsiyonel)
            </label>
            <input
              type="text"
              value={cpDesc}
              onChange={(e) => setCpDesc(e.target.value)}
              placeholder="Bu profilin hangi ağda iyi çalıştığını not edebilirsiniz"
              className="w-full bg-zinc-50 dark:bg-black border border-zinc-200 dark:border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-zinc-950 dark:focus:border-white"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-zinc-600 dark:text-zinc-400 mb-1">
              GoodbyeDPI Parametreleri
            </label>
            <input
              type="text"
              value={cpArgs}
              onChange={(e) => setCpArgs(e.target.value)}
              placeholder="-5 --set-ttl 5 --wrong-checksum"
              className="w-full bg-zinc-50 dark:bg-black border border-zinc-200 dark:border-zinc-800 rounded-xl px-3 py-2 text-xs font-mono text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-zinc-950 dark:focus:border-white"
            />
            <div className="flex flex-wrap items-center gap-1.5 mt-2">
              <span className="text-[10px] text-zinc-500">Hızlı bayrak ekle:</span>
              {FLAG_CHIPS.map((flag) => (
                <button
                  key={flag}
                  type="button"
                  onClick={() => appendFlagChip(flag)}
                  className="font-mono text-[10px] px-2 py-0.5 rounded-md bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-900 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 cursor-pointer"
                >
                  + {flag}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <label className="inline-flex items-center gap-2 text-xs text-zinc-700 dark:text-zinc-300 cursor-pointer">
              <input
                type="checkbox"
                checked={cpDnsRedir}
                onChange={(e) => setCpDnsRedir(e.target.checked)}
                className="accent-zinc-950 dark:accent-white w-4 h-4 rounded"
              />
              Dahili DNS Yönlendirme (`--dns-addr`) uygula
            </label>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setEditorOpen(false)}
                className="px-3.5 py-2 rounded-xl bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-900 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 text-xs font-medium cursor-pointer"
              >
                İptal
              </button>
              <button
                onClick={handleSaveCustom}
                disabled={savingCp || !cpName.trim() || !cpArgs.trim()}
                className="px-4 py-2 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white dark:bg-white dark:hover:bg-zinc-200 dark:text-black text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
              >
                {savingCp ? "Kaydediliyor..." : "Profili Kaydet"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Profiles Grid (Built-in + Custom) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {profiles.map((profile) => {
          const isSelected = settings.selectedProfileId === profile.id;
          const isRunningThis = status?.activeProfileId === profile.id;

          return (
            <div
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
                  {profile.isCustom ? (
                    <Sliders className="w-4 h-4 shrink-0" />
                  ) : profile.recommended ? (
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

                <div className="flex items-center gap-1.5 shrink-0">
                  {profile.isCustom && (
                    <>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          openEditProfileForm(profile);
                        }}
                        title="Düzenle"
                        className={`p-1 rounded-md transition-colors cursor-pointer ${
                          isSelected
                            ? "hover:bg-white/20 dark:hover:bg-black/15"
                            : "hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500"
                        }`}
                      >
                        <Pencil className="w-3 h-3" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteCustomProfile(profile.id);
                        }}
                        title="Sil"
                        className={`p-1 rounded-md transition-colors cursor-pointer ${
                          isSelected
                            ? "hover:bg-white/20 dark:hover:bg-black/15"
                            : "hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500"
                        }`}
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </>
                  )}
                  <div
                    className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                      isSelected
                        ? "bg-white border-white text-black dark:bg-black dark:border-black dark:text-white"
                        : "border-zinc-300 dark:border-zinc-700"
                    }`}
                  >
                    {isSelected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                  </div>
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
            </div>
          );
        })}
      </div>

      {/* Domain List / Blacklist Section */}
      <div className="rounded-2xl bg-white dark:bg-[#0f0f11] border border-zinc-200 dark:border-zinc-800 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Filter className="w-4 h-4 text-zinc-900 dark:text-white" />
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-zinc-950 dark:text-white">
                  Domain Listesi / Blacklist (`--blacklist`)
                </h3>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400">
                  {settings.blacklistDomains.length} domain
                </span>
              </div>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                Etkinleştirildiğinde DPI atlatma yalnızca aşağıdaki alan
                adlarına uygulanır; banka, e-Devlet ve diğer siteler
                etkilenmez.
              </p>
            </div>
          </div>

          <label className="relative inline-flex items-center cursor-pointer shrink-0">
            <input
              type="checkbox"
              checked={settings.blacklistEnabled}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  blacklistEnabled: e.target.checked,
                })
              }
              className="sr-only peer"
            />
            <div className="w-11 h-6 rounded-full bg-zinc-200 dark:bg-zinc-800 peer-checked:bg-zinc-950 dark:peer-checked:bg-white transition-colors after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:w-5 after:h-5 after:rounded-full after:bg-white dark:after:bg-black peer-checked:after:bg-white dark:peer-checked:after:bg-black after:shadow-sm after:transition-transform peer-checked:after:translate-x-5" />
          </label>
        </div>

        {/* Ready-made Packs */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] text-zinc-500">Hazır Paketler:</span>
          {DOMAIN_PACKS.map((pack) => {
            const active = pack.domains.every((d) =>
              settings.blacklistDomains.includes(d)
            );
            return (
              <button
                key={pack.id}
                onClick={() => handleTogglePack(pack.domains)}
                className={`inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1 rounded-lg border transition-colors cursor-pointer ${
                  active
                    ? "bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-black dark:border-white"
                    : "bg-zinc-50 dark:bg-black border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:border-zinc-400 dark:hover:border-zinc-600"
                }`}
              >
                {active ? (
                  <Check className="w-3 h-3" />
                ) : (
                  <Plus className="w-3 h-3" />
                )}
                {pack.label} ({pack.domains.length})
              </button>
            );
          })}
          {settings.blacklistDomains.length > 0 && (
            <button
              onClick={() =>
                onUpdateSettings({ ...settings, blacklistDomains: [] })
              }
              className="ml-auto text-[11px] text-zinc-500 hover:text-zinc-950 dark:hover:text-white cursor-pointer"
            >
              Listeyi Temizle
            </button>
          )}
        </div>

        {/* Add Custom Domain */}
        <div className="flex gap-2">
          <input
            type="text"
            value={domainInput}
            onChange={(e) => {
              setDomainInput(e.target.value);
              if (domainError) setDomainError(null);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleAddDomain();
              }
            }}
            placeholder="Domain ekle (ör. discord.com, roblox.com)"
            className="flex-1 bg-zinc-50 dark:bg-black border border-zinc-200 dark:border-zinc-800 rounded-xl px-3 py-2 text-xs font-mono text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-zinc-950 dark:focus:border-white"
          />
          <button
            onClick={handleAddDomain}
            disabled={!domainInput.trim()}
            className="px-4 py-2 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white dark:bg-white dark:hover:bg-zinc-200 dark:text-black text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 shrink-0"
          >
            Ekle
          </button>
        </div>

        {domainError && (
          <p className="text-[11px] text-zinc-700 dark:text-zinc-300 font-medium">
            {domainError}
          </p>
        )}

        {/* Domain Chips */}
        {settings.blacklistDomains.length > 0 ? (
          <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto pt-1">
            {settings.blacklistDomains.map((d) => (
              <span
                key={d}
                className="inline-flex items-center gap-1.5 font-mono text-[11px] px-2.5 py-1 rounded-lg bg-zinc-100 dark:bg-black border border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200"
              >
                {d}
                <button
                  onClick={() => handleRemoveDomain(d)}
                  className="text-zinc-400 hover:text-zinc-950 dark:hover:text-white cursor-pointer"
                  aria-label={`${d} kaldır`}
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        ) : (
          <p className="text-[11px] text-zinc-500">
            Henüz domain eklenmedi. Yukarıdaki hazır paketlere tıklayarak hızlıca
            ekleyebilirsiniz.
          </p>
        )}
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
