import { useState } from 'react';
import {
  CheckCircle2,
  Coins,
  Crown,
  Flame,
  Lock,
  Play,
  RotateCcw,
  Shield,
  ShoppingBag,
  Sparkles,
  Swords,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import { getAbilityLabel, getMapName, LanguageCode, Translations } from '../game/i18n';
import {
  buildGauntletOpponents,
  createDailyChallengeStage,
  getGauntletStage,
  TOTAL_CAMPAIGN_STAGES,
} from '../game/sim/campaign';
import {
  getPlayerLoadout,
  getUpgradeCost,
  MAX_UPGRADE_LEVEL,
  PlayerProgress,
  UPGRADE_LABELS,
  xpNeededForLevel,
} from '../game/sim/progression';
import { BOSS_FIGHTER_META, FIGHTER_ROSTER, getFighterMeta } from '../game/sim/roster';
import { FighterArchetype, GameMode, StageConfig, UpgradeLevels } from '../game/sim/types';
import { ShopPreview3D } from './ShopPreview3D';

type Tab = 'gauntlet' | 'upgrades';
type UpgradeKey = keyof UpgradeLevels;

const UPGRADE_ORDER: UpgradeKey[] = ['attack', 'reach', 'defense', 'speed', 'meter'];

function hexCss(n: number): string {
  return `#${(n & 0xffffff).toString(16).padStart(6, '0')}`;
}

interface CampaignModalProps {
  open: boolean;
  t?: Translations;
  language?: LanguageCode;
  isRtl?: boolean;
  progress: PlayerProgress;
  selectedArchetype: FighterArchetype;
  onClose: () => void;
  onStartGauntlet: (starter: FighterArchetype) => void;
  onLaunchStage: (stage: StageConfig, mode: GameMode, starterArch?: FighterArchetype) => void;
  onBuyUpgrade: (key: UpgradeKey) => void;
  onOpenShop: () => void;
}

export function CampaignModal({
  open,
  t,
  isRtl = false,
  progress,
  selectedArchetype,
  onClose,
  onStartGauntlet,
  onLaunchStage,
  onBuyUpgrade,
  onOpenShop,
}: CampaignModalProps) {
  const [tab, setTab] = useState<Tab>('gauntlet');
  const [pickedStarter, setPickedStarter] = useState<FighterArchetype>(() =>
    progress.gauntlet.starter ?? selectedArchetype,
  );

  if (!open) return null;

  const loadout = getPlayerLoadout(progress);
  const neededXp = xpNeededForLevel(progress.level);
  const xpPct = Math.min(100, Math.round((progress.xp / Math.max(1, neededXp)) * 100));

  const todayStr = new Date().toISOString().slice(0, 10);
  const dailyDone = progress.dailyCompletedDate === todayStr;
  const dailyStage = createDailyChallengeStage(todayStr, pickedStarter);

  const activeStarter = progress.gauntlet.starter ?? pickedStarter;
  const isSameStarterRun = activeStarter === pickedStarter;
  const gauntletOpponents = isSameStarterRun
    ? progress.gauntlet.opponents
    : buildGauntletOpponents(pickedStarter);
  const clearedSteps = isSameStarterRun ? progress.gauntlet.clearedSteps : 0;
  const currentStep = isSameStarterRun
    ? Math.max(1, Math.min(TOTAL_CAMPAIGN_STAGES, progress.gauntlet.currentStep))
    : 1;
  const endlessStage = getGauntletStage(pickedStarter, Math.min(TOTAL_CAMPAIGN_STAGES, 10 + (progress.endlessBest % 6)));
  const endlessConfig: StageConfig = {
    ...endlessStage,
    id: progress.endlessBest + 1,
    chapterName: 'Endless Rift',
    title: `Floor ${progress.endlessBest + 1}`,
    aiDifficulty: Number(Math.min(1.38, 0.72 + progress.endlessBest * 0.05).toFixed(2)),
    rewardXp: 160 + progress.endlessBest * 15,
    rewardShards: 85 + progress.endlessBest * 10,
  };

  const starterMeta = getFighterMeta(pickedStarter);
  const nextStageCfg = getGauntletStage(pickedStarter, currentStep, gauntletOpponents);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/88 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Herausforderer-Modus und Upgrades"
    >
      <div
        dir={isRtl ? 'rtl' : 'ltr'}
        className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-slate-700 bg-[#0b1322] text-slate-100 shadow-2xl"
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-5 py-3.5">
          <div className="flex items-center gap-3">
            <h2 className="font-display text-lg font-bold tracking-wide text-white">
              {t?.campaign ?? 'Kampagne'} · Challenger Gauntlet
            </h2>
            <span className="hidden items-center gap-1 rounded-md border border-amber-400/40 bg-amber-950/35 px-2 py-0.5 font-mono text-xs font-bold text-amber-300 sm:inline-flex">
              <Coins className="h-3.5 w-3.5" />
              {progress.shards}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex rounded-lg border border-slate-700 bg-slate-900 p-0.5 text-xs font-semibold">
              {([
                ['gauntlet', `Turnier (${TOTAL_CAMPAIGN_STAGES})`],
                ['upgrades', 'Upgrades'],
              ] as [Tab, string][]).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className={`rounded-md px-3 py-1.5 transition cursor-pointer ${
                    tab === id
                      ? 'bg-amber-400 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={onOpenShop}
              className="hidden items-center gap-1 rounded-lg border border-amber-400/50 bg-slate-900 px-2.5 py-1.5 text-xs font-bold text-amber-200 hover:border-amber-300 sm:flex cursor-pointer"
            >
              <ShoppingBag className="h-3.5 w-3.5 text-amber-300" />
              Shop
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Schließen"
              className="rounded-lg border border-slate-700 bg-slate-900 p-2 text-slate-300 hover:border-slate-500 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {tab === 'gauntlet' && (
            <div className="space-y-4">
              {/* Starter Selector + Skin Picker + Live Preview + Run CTA */}
              <div className="grid gap-4 rounded-xl border border-slate-800 bg-[#080f1d] p-4 md:grid-cols-[220px_1fr]">
                <div className="flex flex-col items-center">
                  <div className="w-full overflow-hidden rounded-lg border border-slate-800 bg-[#0b1528]">
                    <ShopPreview3D
                      archetype={pickedStarter}
                      loadout={loadout}
                      poseMode="idle"
                      className="h-44 w-full"
                    />
                  </div>
                  <div className="mt-2 text-center">
                    <div className="font-display text-sm font-bold text-white">{starterMeta.name}</div>
                    {t && (
                      <div className="font-mono text-[10px] text-cyan-300">
                        {getAbilityLabel(t, starterMeta.ability)}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex flex-col justify-between gap-3">
                  <div>
                    <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-amber-300">
                      Kämpfer wählen ({FIGHTER_ROSTER.length}) → Alle {FIGHTER_ROSTER.length - 1} Gegner + End-Boss {BOSS_FIGHTER_META.name}
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {FIGHTER_ROSTER.map((f) => {
                        const selected = pickedStarter === f.id;
                        return (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => setPickedStarter(f.id)}
                            className={`flex items-center gap-1.5 rounded-md border px-2 py-1 font-mono text-[10px] font-bold transition cursor-pointer ${
                              selected
                                ? 'border-amber-400 bg-amber-400 text-slate-950'
                                : 'border-slate-700 bg-slate-900 text-slate-200 hover:border-cyan-400'
                            }`}
                          >
                            <span
                              className="h-2.5 w-2.5 shrink-0 rounded-full border border-white/50"
                              style={{ backgroundColor: hexCss(f.accentColor) }}
                            />
                            <span>{f.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-3">
                    <div className="font-mono text-xs text-slate-300">
                      Fortschritt:{' '}
                      <span className="font-bold text-amber-300">
                        {clearedSteps} / {TOTAL_CAMPAIGN_STAGES}
                      </span>
                      {progress.gauntlet.completedRuns > 0 && (
                        <span className="ml-2 text-emerald-300">
                          · {progress.gauntlet.completedRuns}× Clear
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {isSameStarterRun && clearedSteps > 0 && (
                        <button
                          type="button"
                          onClick={() => onStartGauntlet(pickedStarter)}
                          className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 font-mono text-xs font-bold text-slate-200 hover:border-slate-500 cursor-pointer"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Neu
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          if (!isSameStarterRun) onStartGauntlet(pickedStarter);
                          onLaunchStage(nextStageCfg, 'campaign', pickedStarter);
                          onClose();
                        }}
                        className="flex items-center gap-2 rounded-lg bg-amber-400 px-5 py-2 font-display text-xs font-extrabold uppercase tracking-wider text-slate-950 hover:bg-amber-300 cursor-pointer"
                      >
                        <Play className="h-4 w-4 fill-slate-950" />
                        {isSameStarterRun && clearedSteps > 0
                          ? `Weiter · Stufe ${currentStep}`
                          : 'Turnier starten'}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* 16-Step Challenger Ladder (15 Playable + Stage 16 Omega Prime Boss) */}
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {gauntletOpponents.map((enemyId, idx) => {
                  const step = idx + 1;
                  const cfg = getGauntletStage(pickedStarter, step, gauntletOpponents);
                  const enemyMeta = getFighterMeta(enemyId);
                  const unlocked = isSameStarterRun ? step <= clearedSteps + 1 : step === 1;
                  const beaten = isSameStarterRun && step <= clearedSteps;
                  const isBoss = cfg.isBoss;

                  return (
                    <button
                      key={`${enemyId}-${step}`}
                      type="button"
                      disabled={!unlocked}
                      onClick={() => {
                        if (!isSameStarterRun) onStartGauntlet(pickedStarter);
                        onLaunchStage(cfg, 'campaign', pickedStarter);
                        onClose();
                      }}
                      className={`relative flex flex-col justify-between rounded-lg border p-2.5 text-left transition ${
                        !unlocked
                          ? 'border-slate-800 bg-slate-900/40 opacity-50 cursor-not-allowed'
                          : isBoss
                            ? 'border-rose-500/75 bg-gradient-to-br from-[#2a1019] to-[#130c18] hover:border-rose-400 cursor-pointer'
                            : beaten
                              ? 'border-emerald-500/45 bg-[#0f2222] hover:border-emerald-400 cursor-pointer'
                              : 'border-amber-400/60 bg-[#142038] hover:border-amber-300 cursor-pointer'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-mono text-[11px] font-bold text-slate-300">
                          {isBoss ? 'FINALE' : `Stufe ${step}`}
                        </span>
                        {!unlocked ? (
                          <Lock className="h-3.5 w-3.5 text-slate-500" />
                        ) : beaten ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                        ) : isBoss ? (
                          <span className="flex items-center gap-0.5 rounded bg-rose-500/25 px-1 font-mono text-[9px] font-bold text-rose-300">
                            <Crown className="h-2.5 w-2.5" /> BOSS
                          </span>
                        ) : (
                          <span className="font-mono text-[9px] uppercase text-cyan-300">
                            {cfg.chapterName}
                          </span>
                        )}
                      </div>

                      <div className="mt-1.5 flex items-center gap-1.5">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full border border-white/40"
                          style={{ backgroundColor: hexCss(enemyMeta.accentColor) }}
                        />
                        <span className="truncate font-display text-xs font-bold text-white">
                          {enemyMeta.name}
                        </span>
                      </div>

                      <div className="mt-1 flex items-center justify-between font-mono text-[9.5px] text-slate-400">
                        <span className="truncate">{t ? getMapName(t, cfg.theme) : cfg.description}</span>
                        <span className="shrink-0 text-amber-300">+{cfg.rewardShards}</span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Side Trials: Daily + Endless */}
              <div className="grid gap-3 md:grid-cols-2">
                <button
                  type="button"
                  onClick={() => {
                    onLaunchStage(dailyStage, 'daily', pickedStarter);
                    onClose();
                  }}
                  className="flex items-center justify-between rounded-lg border border-cyan-500/40 bg-[#0e1c30] px-4 py-3 text-left transition hover:border-cyan-400 cursor-pointer"
                >
                  <div>
                    <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-cyan-300">
                      <Zap className="h-3.5 w-3.5" />
                      Daily Clash {dailyDone ? '· Erledigt' : '· Bonus aktiv'}
                    </div>
                    <div className="mt-0.5 font-display text-sm font-bold text-white">
                      {dailyStage.title}
                    </div>
                    <div className="text-xs text-slate-400">
                      +{dailyStage.rewardXp} XP · +{dailyStage.rewardShards} Coins · {getFighterMeta(dailyStage.enemyArchetype).name}
                    </div>
                  </div>
                  <Play className="h-5 w-5 shrink-0 text-cyan-400" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onLaunchStage(endlessConfig, 'endless', pickedStarter);
                    onClose();
                  }}
                  className="flex items-center justify-between rounded-lg border border-rose-500/40 bg-[#1c1324] px-4 py-3 text-left transition hover:border-rose-400 cursor-pointer"
                >
                  <div>
                    <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-rose-300">
                      <Flame className="h-3.5 w-3.5" />
                      Endless Rift · Rekord: Floor {progress.endlessBest}
                    </div>
                    <div className="mt-0.5 font-display text-sm font-bold text-white">
                      {endlessConfig.title}
                    </div>
                    <div className="text-xs text-slate-400">
                      Endlose Kämpfe · +{endlessConfig.rewardShards} Coins
                    </div>
                  </div>
                  <Play className="h-5 w-5 shrink-0 text-rose-400" />
                </button>
              </div>
            </div>
          )}

          {tab === 'upgrades' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-slate-800 bg-slate-900/70 p-4">
                <div className="min-w-[220px] flex-1">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="font-bold text-amber-400">
                      SPIELER LEVEL {progress.level}
                    </span>
                    <span className="text-slate-400">
                      {progress.xp} / {neededXp} XP
                    </span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full bg-amber-400 transition-all"
                      style={{ width: `${xpPct}%` }}
                    />
                  </div>
                </div>
                <div className="flex items-center gap-4 text-sm font-mono">
                  <span className="flex items-center gap-1.5 text-cyan-300 font-bold">
                    <Sparkles className="h-4 w-4" />
                    {progress.shards} Coins
                  </span>
                  <span className="flex items-center gap-1.5 text-slate-300">
                    <Trophy className="h-4 w-4 text-amber-400" />
                    {progress.totalWins} Siege
                  </span>
                </div>
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                {UPGRADE_ORDER.map((key) => {
                  const info = UPGRADE_LABELS[key];
                  const tier = progress.upgrades[key];
                  const maxed = tier >= MAX_UPGRADE_LEVEL;
                  const cost = getUpgradeCost(tier);
                  const canBuy = !maxed && progress.shards >= cost;

                  return (
                    <div
                      key={key}
                      className="flex flex-col justify-between gap-3 rounded-lg border border-slate-800 bg-[#0f1a2e] p-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2 font-display text-sm font-bold text-white">
                            {key === 'defense' ? (
                              <Shield className="h-4 w-4 text-cyan-400" />
                            ) : (
                              <Swords className="h-4 w-4 text-amber-400" />
                            )}
                            {info.name}
                          </div>
                          <div className="mt-0.5 text-xs text-slate-400">
                            {info.desc} ({info.perTier} pro Stufe)
                          </div>
                        </div>
                        <span className="font-mono text-xs font-bold text-amber-300">
                          {tier} / {MAX_UPGRADE_LEVEL}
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
                        className={`rounded-md py-2 text-xs font-bold uppercase tracking-wider transition ${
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
        </div>
      </div>
    </div>
  );
}
