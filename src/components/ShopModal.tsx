import { useEffect, useState } from 'react';
import {
  Check,
  Coins,
  Gift,
  Lock,
  MoveHorizontal,
  RotateCw,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import {
  canClaimDailyReward,
  countClaimableRewards,
  getDailyRewardAmount,
  getUpgradeCost,
  isMilestoneComplete,
  MAX_UPGRADE_LEVEL,
  MILESTONES,
  PlayerProgress,
  UPGRADE_LABELS,
} from '../game/sim/progression';
import { getShieldDef, getShieldLabel, SHIELD_CATALOG } from '../game/sim/arsenal';
import { getFighterMeta } from '../game/sim/roster';
import { FighterArchetype, FighterLoadout, LanguageCode, ShieldKind, UpgradeLevels } from '../game/sim/types';
import { PreviewPoseMode, ShopPreview3D } from './ShopPreview3D';

export type ShopTab = 'upgrades' | 'shields' | 'rewards';
type UpgradeKey = keyof UpgradeLevels;

const UPGRADE_ORDER: UpgradeKey[] = ['attack', 'reach', 'defense', 'speed', 'meter'];

function hexCss(n: number): string {
  return `#${(n & 0xffffff).toString(16).padStart(6, '0')}`;
}

interface ShopModalProps {
  open: boolean;
  language?: LanguageCode;
  isRtl?: boolean;
  initialTab?: ShopTab;
  selectedArchetype: FighterArchetype;
  progress: PlayerProgress;
  onClose: () => void;
  onBuyUpgrade: (key: UpgradeKey) => void;
  onBuyEquipShield: (id: ShieldKind) => void;
  onClaimDaily: () => void;
  onClaimMilestone: (id: string) => void;
}

export function ShopModal({
  open,
  language = 'de',
  isRtl = false,
  initialTab = 'upgrades',
  selectedArchetype,
  progress,
  onClose,
  onBuyUpgrade,
  onBuyEquipShield,
  onClaimDaily,
  onClaimMilestone,
}: ShopModalProps) {
  const [tab, setTab] = useState<ShopTab>(initialTab);
  const [hoverShield, setHoverShield] = useState<ShieldKind | null>(null);
  const [poseMode, setPoseMode] = useState<PreviewPoseMode>('idle');

  useEffect(() => {
    if (open) {
      setTab(initialTab);
      setHoverShield(null);
      setPoseMode('idle');
    }
  }, [open, initialTab]);

  if (!open) return null;

  const dailyReady = canClaimDailyReward(progress);
  const dailyCoins = getDailyRewardAmount(progress.winStreak);
  const rewardBadge = countClaimableRewards(progress);

  const previewLoadout: FighterLoadout = {
    shield: hoverShield ?? progress.equippedShield,
    skin: 'classic',
  };
  const fighterMeta = getFighterMeta(selectedArchetype);
  const pShd = getShieldDef(previewLoadout.shield);
  const pShdHex = hexCss(pShd.rimColor);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Shop und Upgrades"
    >
      <div
        dir={isRtl ? 'rtl' : 'ltr'}
        className="flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-slate-700 bg-[#0b1322] text-slate-100 shadow-2xl"
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-5 py-3">
          <div className="flex items-center gap-3">
            <h2 className="font-display text-lg font-bold tracking-wide text-white">
              Shop &amp; Upgrades
            </h2>
            <span className="flex items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-950/40 px-2.5 py-1 font-mono text-xs font-bold text-amber-300">
              <Coins className="h-3.5 w-3.5" />
              {progress.shards} Coins
            </span>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex rounded-lg border border-slate-700 bg-slate-900 p-0.5 text-xs font-bold">
              {([
                ['upgrades', 'Upgrades', `Upgrades (${UPGRADE_ORDER.length})`, Swords],
                ['shields', 'Schilde', `Schilde (${SHIELD_CATALOG.length})`, Shield],
                ['rewards', 'Bonus', 'Belohnung', Gift],
              ] as const).map(([id, shortLabel, fullLabel, Icon]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className={`relative flex items-center gap-1.5 rounded-md px-2.5 py-2 transition cursor-pointer ${
                    tab === id
                      ? 'bg-amber-400 text-slate-950'
                      : 'text-slate-200 hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="sm:hidden">{shortLabel}</span>
                  <span className="hidden sm:inline">{fullLabel}</span>
                  {id === 'rewards' && rewardBadge > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4.5 min-w-[18px] items-center justify-center rounded-full bg-rose-500 px-1 font-mono text-[10px] text-white">
                      {rewardBadge}
                    </span>
                  )}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Schließen"
              className="rounded-lg border border-slate-700 bg-slate-900 p-2.5 text-slate-200 hover:text-white cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body: Scrollable on mobile | Live 3D Turntable Preview + Tab Content side-by-side on desktop */}
        <div className="flex flex-1 flex-col overflow-y-auto md:flex-row md:overflow-hidden">
          {tab !== 'rewards' && (
            <div className="flex shrink-0 flex-col justify-between border-b border-slate-800 bg-[#080f1d] p-3.5 md:w-72 md:overflow-y-auto md:border-b-0 md:border-r">
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold uppercase tracking-wider text-cyan-300">
                    Live-Vorschau
                  </span>
                  <span className="flex items-center gap-1 font-mono text-[11px] text-slate-300">
                    <RotateCw className="h-3 w-3" /> Ziehen
                  </span>
                </div>
                <div className="mt-1.5 overflow-hidden rounded-xl border border-slate-800 bg-[#0b1528]">
                  <ShopPreview3D
                    archetype={selectedArchetype}
                    loadout={previewLoadout}
                    poseMode={poseMode}
                    className="h-40 w-full sm:h-52"
                  />
                </div>
                <div className="mt-2 grid grid-cols-4 gap-1">
                  {([
                    ['idle', 'Idle'],
                    ['run', 'Lauf'],
                    ['heavy', 'Angriff'],
                    ['special', 'Special'],
                  ] as const).map(([mode, label]) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setPoseMode(mode)}
                      className={`rounded-md border py-1.5 font-mono text-[11px] font-bold transition cursor-pointer ${
                        poseMode === mode
                          ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                          : 'border-slate-700 bg-slate-900 text-slate-300 hover:text-white'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="mt-2.5 text-center">
                  <div className="font-display text-base font-bold text-white">{fighterMeta.name}</div>
                  <div className="mt-0.5 font-mono text-xs" style={{ color: pShdHex }}>
                    {getShieldLabel(previewLoadout.shield, language)}
                  </div>
                </div>
              </div>

              <div className="mt-3 hidden space-y-1.5 border-t border-slate-800/90 pt-3 font-mono text-xs md:block">
                <div>
                  <div className="flex justify-between text-slate-400">
                    <span>Schild-HP (Temp.)</span>
                    <span className="text-emerald-300">{pShd.maxShieldHp}</span>
                  </div>
                  <div className="mt-0.5 h-1.5 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full bg-emerald-400 transition-all duration-150"
                      style={{ width: `${Math.min(100, (pShd.maxShieldHp / 45) * 100)}%` }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-slate-400">
                    <span>Reichweite-Bonus</span>
                    <span className="text-cyan-300">+{progress.upgrades.reach * 3}%</span>
                  </div>
                  <div className="mt-0.5 h-1.5 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full bg-cyan-400 transition-all duration-150"
                      style={{ width: `${Math.min(100, (progress.upgrades.reach / MAX_UPGRADE_LEVEL) * 100)}%` }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-slate-400">
                    <span>Angriffs-Bonus</span>
                    <span className="text-amber-300">+{progress.upgrades.attack * 5}%</span>
                  </div>
                  <div className="mt-0.5 h-1.5 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full bg-amber-400 transition-all duration-150"
                      style={{ width: `${Math.min(100, (progress.upgrades.attack / MAX_UPGRADE_LEVEL) * 100)}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Main Grid / Rewards */}
          <div className="p-4 sm:p-5 md:flex-1 md:overflow-y-auto">
            {tab === 'upgrades' && (
              <div className="space-y-3">
                <p className="text-xs text-slate-400">
                  Jeder Charakter behält seine feste Original-Farbe — investiere deine Coins in faire Kampf-Upgrades wie größere Waffen-Reichweite, Schlagkraft und Ausdauer.
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  {UPGRADE_ORDER.map((key) => {
                    const info = UPGRADE_LABELS[key];
                    const tier = progress.upgrades[key];
                    const maxed = tier >= MAX_UPGRADE_LEVEL;
                    const cost = getUpgradeCost(tier);
                    const canBuy = !maxed && progress.shards >= cost;
                    const Icon =
                      key === 'reach'
                        ? MoveHorizontal
                        : key === 'defense'
                          ? Shield
                          : key === 'speed'
                            ? Zap
                            : key === 'meter'
                              ? Sparkles
                              : Swords;

                    return (
                      <div
                        key={key}
                        data-testid={`shop-upgrade-${key}`}
                        className="flex flex-col justify-between gap-2.5 rounded-lg border border-slate-800 bg-[#0f1a2e] p-3.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2 font-display text-sm font-bold text-white">
                              <Icon className="h-4 w-4 text-amber-400" />
                              {info.name}
                            </div>
                            <div className="mt-0.5 text-xs text-slate-400">
                              {info.desc} · <span className="text-cyan-300 font-semibold">{info.perTier}</span> / Stufe
                            </div>
                          </div>
                          <span className="font-mono text-xs font-bold text-amber-300">
                            {tier}/{MAX_UPGRADE_LEVEL}
                          </span>
                        </div>

                        <div className="flex gap-1">
                          {Array.from({ length: MAX_UPGRADE_LEVEL }, (_, i) => (
                            <div
                              key={i}
                              className={`h-1.5 flex-1 rounded-xs ${
                                i < tier ? 'bg-amber-400' : 'bg-slate-800'
                              }`}
                            />
                          ))}
                        </div>

                        <button
                          type="button"
                          disabled={!canBuy}
                          onClick={() => onBuyUpgrade(key)}
                          className={`rounded-md py-1.5 font-mono text-[11px] font-bold uppercase transition ${
                            maxed
                              ? 'bg-slate-800 text-slate-400 cursor-default'
                              : canBuy
                                ? 'bg-cyan-500 text-slate-950 hover:bg-cyan-400 cursor-pointer'
                                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          {maxed ? 'Max Stufe' : `Upgrade · ${cost} Coins`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {tab === 'shields' && (
              <div className="space-y-3">
                <p className="text-xs text-slate-400">
                  {language === 'de'
                    ? 'Schilde aktivieren sich NUR beim manuellen Blocken (max. 3× pro Kampf), blocken Schaden komplett ab und werden oben neben deiner Lebensleiste angezeigt.'
                    : 'Shields activate ONLY when manually blocking (max 3 uses per match), absorb incoming hits cleanly, and appear next to your HP bar.'}
                </p>
                <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-3">
                  {SHIELD_CATALOG.map((s) => {
                    const owned = progress.unlockedShields.includes(s.id);
                    const equipped = progress.equippedShield === s.id;
                    const canBuy = !owned && progress.shards >= s.cost;
                    const rimCss = hexCss(s.rimColor);
                    const desc = language === 'de' ? s.descDe : s.descEn;

                    return (
                      <div
                        key={s.id}
                        onMouseEnter={() => setHoverShield(s.id)}
                        onMouseLeave={() => setHoverShield(null)}
                        className={`flex flex-col justify-between gap-2.5 rounded-lg border p-3 transition ${
                          equipped
                            ? 'border-amber-400 bg-[#17253e] shadow-lg'
                            : owned
                              ? 'border-slate-700 bg-[#0f1a2e] hover:border-cyan-400/70'
                              : 'border-slate-800 bg-slate-900/60 hover:border-slate-600'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between">
                            <span
                              className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/25"
                              style={{ backgroundColor: `${rimCss}26`, color: rimCss }}
                            >
                              <Shield className="h-4 w-4" />
                            </span>
                            <span className="font-mono text-[10px] font-bold uppercase text-slate-400">
                              {s.maxShieldHp > 0 ? `${s.maxShieldHp} HP` : 'Basis'}
                            </span>
                          </div>
                          <div className="mt-2 font-display text-sm font-bold text-white sm:text-base">
                            {getShieldLabel(s.id, language)}
                          </div>
                          <div className="mt-1 font-mono text-xs font-semibold text-cyan-300">
                            {desc}
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={!owned && !canBuy}
                          onClick={() => onBuyEquipShield(s.id)}
                          className={`flex w-full items-center justify-center gap-1 rounded-lg py-2 font-mono text-xs font-bold uppercase transition ${
                            equipped
                              ? 'bg-amber-400 text-slate-950 cursor-default'
                              : owned
                                ? 'bg-slate-800 text-slate-200 hover:bg-slate-700 cursor-pointer'
                                : canBuy
                                  ? 'bg-cyan-500 text-slate-950 hover:bg-cyan-400 cursor-pointer'
                                  : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          {equipped ? (
                            <>
                              <Check className="h-3.5 w-3.5" /> Aktiv
                            </>
                          ) : owned ? (
                            'Ausrüsten'
                          ) : (
                            <>
                              <Lock className="h-3 w-3" /> {s.cost}
                            </>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {tab === 'rewards' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-400/50 bg-[#172033] p-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-400/20 text-amber-300">
                      <Gift className="h-6 w-6" />
                    </div>
                    <div>
                      <div className="font-display text-base font-bold text-white">
                        Täglicher Coins-Bonus
                      </div>
                      <div className="font-mono text-xs text-slate-300">
                        Siegesserie: <span className="text-amber-300">{progress.winStreak}</span> (Best: {progress.bestStreak}) · Bonus +{dailyCoins} Coins
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!dailyReady}
                    onClick={onClaimDaily}
                    className={`rounded-lg px-4 py-2 font-mono text-xs font-bold uppercase transition ${
                      dailyReady
                        ? 'bg-amber-400 text-slate-950 hover:bg-amber-300 cursor-pointer'
                        : 'bg-slate-800 text-slate-500 cursor-default'
                    }`}
                  >
                    {dailyReady ? `Abholen +${dailyCoins}` : 'Heute abgeholt'}
                  </button>
                </div>

                <div className="grid gap-2.5 sm:grid-cols-2">
                  {MILESTONES.map((m) => {
                    const claimed = progress.claimedMilestones.includes(m.id);
                    const current = progress[m.statKey] ?? 0;
                    const done = isMilestoneComplete(progress, m);
                    const pct = Math.min(100, Math.round((current / m.target) * 100));
                    return (
                      <div
                        key={m.id}
                        className={`flex items-center justify-between gap-3 rounded-lg border p-3 ${
                          done && !claimed
                            ? 'border-cyan-400/70 bg-[#10253a]'
                            : 'border-slate-800 bg-[#0f1a2e]'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 font-display text-sm font-bold text-white">
                            <Trophy className={`h-3.5 w-3.5 ${done ? 'text-amber-400' : 'text-slate-500'}`} />
                            <span className="truncate">{language === 'de' ? m.labelDe : m.labelEn}</span>
                          </div>
                          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-800">
                            <div
                              className={`h-full ${done ? 'bg-cyan-400' : 'bg-amber-400/80'}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <div className="mt-1 font-mono text-xs text-slate-300">
                            {Math.min(current, m.target)} / {m.target} · +{m.rewardCoins} Coins
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={!done || claimed}
                          onClick={() => onClaimMilestone(m.id)}
                          className={`shrink-0 rounded-lg px-3.5 py-2 font-mono text-xs font-bold uppercase ${
                            claimed
                              ? 'bg-slate-800 text-slate-500'
                              : done
                                ? 'bg-cyan-500 text-slate-950 hover:bg-cyan-400 cursor-pointer'
                                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          {claimed ? 'Erhalten' : done ? 'Abholen' : `${pct}%`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
