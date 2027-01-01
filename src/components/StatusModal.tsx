import { ArrowRight, Coins, Play, RotateCcw, ShoppingBag, Star } from 'lucide-react';
import { Translations } from '../game/i18n';
import { getFighterMeta } from '../game/sim/roster';
import { FighterArchetype, HudSnapshot, VfxLevel } from '../game/sim/types';

export interface RewardSummary {
  earnedXp: number;
  earnedShards: number;
  streakBonus?: number;
  perfectBonus?: number;
  starsEarned: number;
  leveledUp: boolean;
  newlyUnlocked: FighterArchetype[];
  speedrunBest?: number;
  speedrunIsNewRecord?: boolean;
}

interface StatusModalProps {
  mode: 'paused' | 'gameover';
  t: Translations;
  isRtl?: boolean;
  snap: HudSnapshot;
  reward: RewardSummary | null;
  vfxLevel?: VfxLevel;
  onChangeVfxLevel?: (level: VfxLevel) => void;
  hasNextCampaignStage?: boolean;
  onResume: () => void;
  onRestart: () => void;
  onNextStage: () => void;
  onOpenShop: () => void;
  onTitle: () => void;
}

export function StatusModal({
  mode,
  t,
  isRtl = false,
  snap,
  reward,
  vfxLevel = 'high',
  onChangeVfxLevel,
  hasNextCampaignStage = true,
  onResume,
  onRestart,
  onNextStage,
  onOpenShop,
  onTitle,
}: StatusModalProps) {
  const isPause = mode === 'paused';
  const won = snap.winnerId === 0;
  const p1 = getFighterMeta(snap.p1Archetype);
  const p2 = getFighterMeta(snap.p2Archetype);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/80 p-4">
      <div dir={isRtl ? 'rtl' : 'ltr'} className="w-full max-w-md rounded-xl border border-slate-700 bg-[#0b1322] p-6 text-slate-100 shadow-2xl">
        <div className="text-center">
          <div className="font-mono text-xs uppercase tracking-[0.16em] text-slate-300">
            {snap.mode === 'speedrun'
              ? `SPEEDRUN · ${Math.round(snap.stats.elapsedSeconds)}s GEKÄMPFT`
              : `${p1.name} vs ${p2.name}`}
          </div>
          <h2
            className={`mt-1 font-display text-4xl font-black italic uppercase tracking-wide ${
              isPause
                ? 'text-white'
                : snap.mode === 'speedrun'
                  ? 'text-amber-300'
                  : won
                    ? 'text-amber-300'
                    : 'text-rose-400'
            }`}
          >
            {isPause
              ? t.paused
              : snap.mode === 'speedrun'
                ? 'SPEEDRUN FERTIG!'
                : won
                  ? t.victory
                  : t.defeat}
          </h2>
          {snap.mode === 'speedrun' && !isPause && (
            <div className="mt-2 flex flex-col items-center gap-1">
              <div className="flex items-center justify-center gap-3 text-sm font-bold text-amber-200">
                <span className="font-mono text-base text-amber-400">{snap.speedrunKOCount ?? 0} K.O.s</span>
                <span className="text-slate-600">·</span>
                <span className="font-mono text-slate-300">Serie: {snap.speedrunStreak ?? 0}</span>
              </div>
              {reward?.speedrunBest !== undefined && (
                <div className="flex items-center gap-2 font-mono text-xs">
                  <span className="text-slate-300">Rekord: {reward.speedrunBest} K.O.s</span>
                  {reward.speedrunIsNewRecord && (
                    <span className="rounded bg-emerald-500/25 border border-emerald-400/60 px-1.5 py-0.5 text-[10px] font-extrabold text-emerald-300">
                      NEUER REKORD!
                    </span>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {isPause && onChangeVfxLevel && (
          <div className="mt-4 rounded-lg border border-slate-800 bg-slate-900/75 p-3">
            <div className="mb-2 text-center font-mono text-[11px] font-bold uppercase tracking-wider text-amber-300">
              Effekte &amp; Grafik
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {([
                ['high', 'Kino'],
                ['medium', 'Mittel'],
                ['low', 'Kompakt'],
              ] as const).map(([lvl, label]) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => onChangeVfxLevel(lvl)}
                  className={`min-h-[38px] rounded-lg border py-1.5 font-mono text-xs font-bold uppercase transition cursor-pointer ${
                    vfxLevel === lvl
                      ? 'border-amber-400 bg-amber-400 text-slate-950'
                      : 'border-slate-700 bg-slate-950/70 text-slate-200 hover:border-slate-500'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}

        {isPause && (
          <div className="mt-3 hidden rounded-lg border border-slate-800 bg-slate-900/75 p-3 sm:block">
            <div className="mb-2 text-center font-mono text-[11px] font-bold uppercase tracking-wider text-cyan-300">
              Steuerung
            </div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 font-mono text-xs text-slate-200">
              <div className="flex justify-between"><span className="text-slate-400">Laufen</span><span className="font-bold text-white">A / D</span></div>
              <div className="flex justify-between"><span className="text-slate-400">{t.jump}</span><span className="font-bold text-white">W / ↑</span></div>
              <div className="flex justify-between"><span className="text-slate-400">{t.punch}</span><span className="font-bold text-amber-300">F / J</span></div>
              <div className="flex justify-between"><span className="text-slate-400">{t.kick}</span><span className="font-bold text-amber-300">G / K</span></div>
              <div className="flex justify-between"><span className="text-slate-400">{t.special}</span><span className="font-bold text-cyan-300">R / U</span></div>
              <div className="flex justify-between"><span className="text-slate-400">{t.finisher}</span><span className="font-bold text-amber-300">T / I</span></div>
              <div className="flex justify-between"><span className="text-slate-400">{t.block}</span><span className="font-bold text-white">Q / L</span></div>
              <div className="flex justify-between"><span className="text-slate-400">{t.dash} / {t.slide}</span><span className="font-bold text-white">Space / Shift</span></div>
              <div className="col-span-2 flex justify-between border-t border-slate-800 pt-1"><span className="text-slate-400">Aufheben / Werfen</span><span className="font-bold text-cyan-300">E</span></div>
            </div>
          </div>
        )}

        {!isPause && reward && (
          <div className="mt-4 rounded-lg border border-slate-800 bg-slate-900/75 p-4">
            {won && (
              <div className="mb-3 flex items-center justify-center gap-1.5">
                {[1, 2, 3].map((s) => (
                  <Star
                    key={s}
                    className={`h-6 w-6 ${
                      s <= reward.starsEarned
                        ? 'fill-amber-400 text-amber-400'
                        : 'text-slate-700'
                    }`}
                  />
                ))}
              </div>
            )}
            <div className="grid grid-cols-2 gap-3 text-center font-mono text-sm">
              <div className="rounded-lg bg-slate-950/70 py-2.5">
                <div className="text-xs uppercase text-slate-300">
                  {snap.mode === 'speedrun' ? 'Best-Rekord' : 'Max Combo'}
                </div>
                <div className="mt-0.5 text-base font-bold text-cyan-300">
                  {snap.mode === 'speedrun'
                    ? `${reward.speedrunBest ?? snap.speedrunKOCount ?? 0} KOs`
                    : `${snap.stats.maxCombo[0]} HIT`}
                </div>
              </div>
              <div className="rounded-lg bg-slate-950/70 py-2.5">
                <div className="text-xs uppercase text-slate-300">Coins</div>
                <div className="mt-0.5 flex items-center justify-center gap-1 text-base font-bold text-amber-300">
                  <Coins className="h-4 w-4" />+{reward.earnedShards}
                </div>
              </div>
            </div>
            {(reward.streakBonus ?? 0) > 0 && (
              <div className="mt-2 text-center font-mono text-[11px] font-bold text-emerald-300">
                Siegesserien-Bonus: +{reward.streakBonus} Coins
              </div>
            )}
            {(reward.perfectBonus ?? 0) > 0 && (
              <div className="mt-1 text-center font-mono text-[11px] font-bold text-amber-300">
                Perfekt-Bonus: +{reward.perfectBonus} Coins
              </div>
            )}
            {reward.newlyUnlocked.length > 0 && (
              <div className="mt-1.5 text-center font-mono text-xs text-cyan-200">
                + {reward.newlyUnlocked.map((id) => getFighterMeta(id).name).join(', ')}
              </div>
            )}
          </div>
        )}

        <div className="mt-5 flex flex-col gap-2">
          {isPause ? (
            <button
              type="button"
              onClick={onResume}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-amber-400 py-2.5 font-display text-sm font-extrabold uppercase tracking-wider text-slate-950 hover:bg-amber-300 cursor-pointer"
            >
              <Play className="h-4 w-4 fill-slate-950" />
              {t.resume}
            </button>
          ) : won && (snap.mode === 'campaign' || snap.mode === 'endless') && hasNextCampaignStage ? (
            <button
              type="button"
              data-start="true"
              onClick={onNextStage}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-amber-400 py-2.5 font-display text-sm font-extrabold uppercase tracking-wider text-slate-950 hover:bg-amber-300 cursor-pointer"
            >
              {t.nextStage}
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              data-start="true"
              onClick={onRestart}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-amber-400 py-2.5 font-display text-sm font-extrabold uppercase tracking-wider text-slate-950 hover:bg-amber-300 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              {t.rematch}
            </button>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onOpenShop}
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-amber-400/50 bg-slate-900 py-2.5 text-sm font-bold text-amber-200 hover:border-amber-300 cursor-pointer"
            >
              <ShoppingBag className="h-4 w-4 text-amber-300" />
              Shop
            </button>
            <button
              type="button"
              onClick={onTitle}
              className="min-h-[44px] rounded-lg border border-slate-700 bg-slate-900 py-2.5 text-sm font-semibold text-slate-100 hover:border-slate-500 cursor-pointer"
            >
              {t.menu}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
