import { Eye, Gamepad2, Pause, Shield, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { getAbilityLabel, getMapName, getVariantLabel, LanguageCode, Translations } from '../game/i18n';
import { getShieldDef } from '../game/sim/arsenal';
import { getFighterMeta } from '../game/sim/roster';
import { HudSnapshot } from '../game/sim/types';

interface GameHudProps {
  snap: HudSnapshot;
  t: Translations;
  language?: LanguageCode;
  muted: boolean;
  touchEnabled: boolean;
  hideBanner?: boolean;
  speedrunBest?: number;
  callout?: { text: string; colorHex: string; seq: number } | null;
  onToggleTouch: () => void;
  onToggleHitboxes?: () => void;
  onToggleMute: () => void;
  onPause: () => void;
}

function hexCss(n: number): string {
  return `#${(n & 0xffffff).toString(16).padStart(6, '0')}`;
}

export function GameHud({
  snap,
  t,
  language = 'de',
  muted,
  touchEnabled,
  hideBanner = false,
  speedrunBest = 0,
  callout = null,
  onToggleTouch,
  onToggleHitboxes,
  onToggleMute,
  onPause,
}: GameHudProps) {
  const p1 = getFighterMeta(snap.p1Archetype);
  const p2 = getFighterMeta(snap.p2Archetype);
  const p1Accent = hexCss(p1.accentColor);
  const p2Accent = hexCss(p2.accentColor);
  const p1Shd = getShieldDef(snap.p1Shield);
  const p2Shd = getShieldDef(snap.p2Shield);
  const p1ShdHex = hexCss(p1Shd.rimColor);
  const p2ShdHex = hexCss(p2Shd.rimColor);
  const p1HpPct = Math.max(0, Math.min(100, (Math.max(0, snap.p1Hp) / Math.max(1, snap.p1MaxHp)) * 100));
  const p1GhostPct = Math.max(p1HpPct, Math.min(100, (Math.max(0, snap.p1GhostHp) / Math.max(1, snap.p1MaxHp)) * 100));
  const p1ShdPct = snap.p1MaxShieldHp > 0 ? Math.max(0, Math.min(100, (Math.max(0, snap.p1ShieldHp) / snap.p1MaxShieldHp) * 100)) : 0;
  const p2HpPct = Math.max(0, Math.min(100, (Math.max(0, snap.p2Hp) / Math.max(1, snap.p2MaxHp)) * 100));
  const p2GhostPct = Math.max(p2HpPct, Math.min(100, (Math.max(0, snap.p2GhostHp) / Math.max(1, snap.p2MaxHp)) * 100));
  const p2ShdPct = snap.p2MaxShieldHp > 0 ? Math.max(0, Math.min(100, (Math.max(0, snap.p2ShieldHp) / snap.p2MaxShieldHp) * 100)) : 0;

  const isLightMap = snap.theme === 'skizzen_plateau' || snap.theme === 'bade_halle';
  const nameCls = isLightMap
    ? 'text-slate-900 bg-white/80 rounded px-1.5 py-0.5'
    : 'text-white bg-slate-950/45 rounded px-1.5 py-0.5 drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]';

  const isTouchDevice =
    typeof window !== 'undefined' &&
    ('ontouchstart' in window || navigator.maxTouchPoints > 0 || window.matchMedia('(pointer: coarse)').matches);

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 md:p-4">
      {snap.impactFlash > 0.02 && (
        <div
          className="pointer-events-none fixed inset-0 z-10"
          style={{
            opacity: Math.min(0.42, snap.impactFlash * 0.9),
            boxShadow:
              snap.impactFlash > 0.22
                ? 'inset 0 0 110px rgba(15, 23, 42, 0.55), inset 0 0 42px rgba(251, 191, 36, 0.35)'
                : 'inset 0 0 55px rgba(251, 191, 36, 0.24)',
            backgroundImage:
              snap.impactFlash > 0.24
                ? 'repeating-conic-gradient(from 0deg at 50% 50%, rgba(255,255,255,0.08) 0deg 2deg, transparent 2deg 16deg)'
                : undefined,
            maskImage:
              snap.impactFlash > 0.24
                ? 'radial-gradient(circle at 50% 50%, transparent 56%, black 92%)'
                : undefined,
          }}
        />
      )}

      {/* Subtle Cinematic Letterbox Bars ONLY on Clash / Shieldbreak / Finisher / KO */}
      {snap.impactFlash > 0.22 && (
        <>
          <div
            className="pointer-events-none fixed inset-x-0 top-0 z-10 bg-black transition-all duration-150"
            style={{ height: `${Math.min(5.5, snap.impactFlash * 13)}vh`, opacity: Math.min(0.84, snap.impactFlash * 1.9) }}
          />
          <div
            className="pointer-events-none fixed inset-x-0 bottom-0 z-10 bg-black transition-all duration-150"
            style={{ height: `${Math.min(5.5, snap.impactFlash * 13)}vh`, opacity: Math.min(0.84, snap.impactFlash * 1.9) }}
          />
        </>
      )}

      {/* Top Clean Street-Fighter Gauge Bar (kept LTR so P1 stays left / P2 stays right) */}
      <div dir="ltr" className="relative z-20 mx-auto flex w-full max-w-5xl items-start gap-2 md:gap-4">
        {/* P1 */}
        <div className="min-w-0 flex-1">
          <div className={`mb-1 flex items-center justify-between gap-2 text-xs font-display font-bold ${nameCls}`}>
            <div className="flex items-center gap-1.5 truncate">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full border border-slate-900/50"
                style={{ backgroundColor: p1Accent }}
              />
              <span className="truncate">{p1.name}</span>
              <span className="hidden items-center gap-1 font-mono text-[9px] font-semibold opacity-85 sm:inline-flex">
                <Sparkles className="h-2.5 w-2.5" style={{ color: p1Accent }} />
                {getAbilityLabel(t, p1.ability)}
              </span>
              {snap.p1WeaponDropped && (
                <span className="rounded bg-emerald-500/30 border border-emerald-300/70 px-1 font-mono text-[8.5px] font-bold text-emerald-200">
                  {t.bareFistModeTag}
                </span>
              )}
              {snap.p1Slowed && (
                <span className="rounded bg-cyan-500/30 border border-cyan-300/60 px-1 font-mono text-[8.5px] font-bold text-cyan-200">
                  {t.slowedTag}
                </span>
              )}
              {snap.p1HoldingCount > 0 && (
                <span className="rounded bg-amber-400 px-1 font-mono text-[9px] font-bold text-slate-950">
                  {snap.p1HoldingCount}×
                </span>
              )}
            </div>
            <span className="font-mono text-[11px]">{Math.max(0, Math.ceil(snap.p1Hp))}</span>
          </div>

          <div className="relative h-3.5 overflow-hidden border border-slate-900/50 bg-slate-950/90 -skew-x-12 sm:h-4">
            <div className="absolute inset-y-0 right-0 bg-amber-200/75 transition-all duration-150" style={{ width: `${p1GhostPct}%` }} />
            <div
              className="absolute inset-y-0 right-0 transition-all duration-75"
              style={{
                width: `${p1HpPct}%`,
                background: `linear-gradient(90deg, ${p1Accent}, #fde047)`,
              }}
            />
          </div>
          {snap.p1MaxShieldHp > 0 && (
            <div data-testid="p1-shield-hud" className="mt-0.5 flex items-center gap-1">
              <Shield
                className={`h-3 w-3 shrink-0 transition-transform ${snap.p1ShieldActive ? 'scale-125 drop-shadow-[0_0_6px_rgba(56,189,248,0.95)]' : 'opacity-80'}`}
                style={{ color: snap.p1ShieldUsesLeft > 0 ? p1ShdHex : '#64748b' }}
              />
              <div
                className={`h-2 flex-1 overflow-hidden border bg-slate-950/90 -skew-x-12 transition ${
                  snap.p1ShieldActive ? 'border-cyan-200 shadow-[0_0_10px_rgba(56,189,248,0.75)]' : 'border-cyan-400/40'
                }`}
              >
                <div
                  className="ml-auto h-full transition-all duration-100"
                  style={{
                    width: `${snap.p1ShieldUsesLeft > 0 ? p1ShdPct : 0}%`,
                    backgroundColor: snap.p1ShieldActive ? '#7dd3fc' : p1ShdHex,
                    opacity: snap.p1ShieldActive ? 1 : 0.72,
                  }}
                />
              </div>
              <div className="flex items-center gap-0.5" title="Schild-Ladungen (Blocken)">
                {Array.from({ length: Math.max(1, snap.p1ShieldMaxUses || 3) }, (_, i) => (
                  <span
                    key={i}
                    className={`h-1.5 w-2 -skew-x-12 border ${
                      i < snap.p1ShieldUsesLeft
                        ? 'border-cyan-200/80 bg-cyan-300'
                        : 'border-slate-700 bg-slate-900/80'
                    }`}
                  />
                ))}
              </div>
              <span className={`font-mono text-[8.5px] font-bold ${isLightMap ? 'text-slate-700' : 'text-cyan-200'}`}>
                {snap.p1ShieldUsesLeft}/{snap.p1ShieldMaxUses || 3}
              </span>
            </div>
          )}

          <div className="mt-1 flex items-center justify-between gap-2">
            <div className="flex gap-1">
              {Array.from({ length: snap.roundsToWin }, (_, i) => (
                <span
                  key={i}
                  className={`h-2 w-3.5 -skew-x-12 border border-slate-900/60 ${
                    i < snap.roundsWon[0] ? 'bg-amber-400' : 'bg-slate-900/80'
                  }`}
                />
              ))}
            </div>
            <div className="flex flex-col items-end">
              <div className="flex w-28 items-center gap-0.5 -skew-x-12 sm:w-36">
                {[0, 1, 2, 3].map((seg) => {
                  const fill = Math.max(0, Math.min(1, (snap.p1Meter - seg * 25) / 25));
                  return (
                    <div key={seg} className="relative h-1.5 flex-1 overflow-hidden border border-cyan-400/40 bg-slate-950/90">
                      <div
                        className={`h-full ${snap.p1Meter >= 100 ? 'bg-amber-300 shadow-[0_0_8px_#fde047]' : snap.p1Meter >= 50 ? 'bg-amber-400' : 'bg-cyan-400'}`}
                        style={{ width: `${fill * 100}%` }}
                      />
                    </div>
                  );
                })}
              </div>
              {snap.p1SpecialCd > 0 ? (
                <span className="font-mono text-[7.5px] font-bold text-slate-400">CD {Math.ceil(snap.p1SpecialCd / 6)}</span>
              ) : snap.p1Meter >= 100 ? (
                <span className="font-mono text-[7.5px] font-extrabold text-amber-300 animate-pulse tracking-wide">FINISHER READY</span>
              ) : snap.p1Meter >= 50 ? (
                <span className="font-mono text-[7.5px] font-bold text-cyan-300 tracking-wide">SPECIAL READY</span>
              ) : null}
            </div>
          </div>

          {snap.p1CanFly && (
            <div className="mt-1 flex items-center gap-1.5">
              <span className={`font-mono text-[8.5px] font-bold uppercase ${isLightMap ? 'text-sky-700' : 'text-sky-300'}`}>
                {t.canFly}
              </span>
              <div className="h-1 w-24 overflow-hidden rounded-full bg-slate-950/80 border border-sky-400/35">
                <div className="h-full bg-sky-400 transition-all duration-75" style={{ width: `${snap.p1FlightFuel}%` }} />
              </div>
            </div>
          )}

          {snap.p1Combo >= 2 && (
            <div className="mt-1.5 font-display text-xl font-black italic text-amber-400 drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)] sm:text-2xl">
              {snap.p1Combo} HIT!
            </div>
          )}
        </div>

        {/* Center Timer + Round Counter + Compact Icons */}
        <div className="flex shrink-0 flex-col items-center rounded-lg bg-[#0b1322]/85 px-2.5 py-1 text-center sm:px-4">
          <div className="font-mono text-[9px] font-bold uppercase tracking-wider text-amber-300">
            {snap.mode === 'speedrun' ? (
              <span className="text-amber-300 font-extrabold animate-pulse">
                ⚡ SPEEDRUN
              </span>
            ) : (
              `${t.round} ${Math.min(3, snap.roundNumber)}/3`
            )}
          </div>
          <div className="font-display text-2xl font-black leading-none text-white tabular-nums sm:text-3xl">
            {snap.mode === 'training'
              ? '∞'
              : snap.mode === 'speedrun'
                ? `${Math.floor(snap.timerSeconds / 60)}:${String(snap.timerSeconds % 60).padStart(2, '0')}`
                : String(snap.timerSeconds).padStart(2, '0')}
          </div>
          {snap.mode === 'speedrun' ? (
            <div className="mt-0.5 flex flex-col items-center gap-0.5">
              <div className="rounded bg-amber-400/25 px-1.5 py-0.2 font-mono text-[9px] font-extrabold text-amber-200 border border-amber-400/40">
                {snap.speedrunKOCount ?? 0} KOs · SERIE: {snap.speedrunStreak ?? 0}
              </div>
              <div
                className={`font-mono text-[8.5px] font-bold ${
                  (snap.speedrunKOCount ?? 0) > speedrunBest
                    ? 'text-emerald-300'
                    : 'text-amber-300/85'
                }`}
              >
                {(snap.speedrunKOCount ?? 0) > speedrunBest
                  ? `★ NEUER REKORD: ${snap.speedrunKOCount ?? 0}`
                  : `REKORD: ${Math.max(speedrunBest, snap.speedrunKOCount ?? 0)}`}
              </div>
            </div>
          ) : (
            <div className="mt-0.5 max-w-[98px] truncate font-mono text-[8.5px] font-semibold text-slate-300">
              {getMapName(t, snap.theme)}
            </div>
          )}
          {snap.variant !== 'classic' && (
            <div className="mt-0.5 rounded bg-amber-400/20 px-1.5 py-0.2 font-mono text-[8px] font-bold uppercase text-amber-300 border border-amber-400/40">
              {getVariantLabel(language, snap.variant)}
            </div>
          )}
          <div className="pointer-events-auto mt-1 flex items-center gap-1">
            {snap.p1CanSeeHitboxes && (
              <button
                type="button"
                data-testid="hud-hitboxes"
                onClick={onToggleHitboxes}
                title={`${t.showBoxes} [H]`}
                aria-label={t.showBoxes}
                aria-pressed={snap.showHitboxes}
                className={`rounded border p-1 transition cursor-pointer ${
                  snap.showHitboxes
                    ? 'border-emerald-400 bg-emerald-500/30 text-emerald-200'
                    : 'border-white/25 bg-slate-900 text-slate-300 hover:text-white'
                }`}
              >
                <Eye className="h-3.5 w-3.5" />
              </button>
            )}
            {!isTouchDevice && (
              <button
                type="button"
                onClick={onToggleTouch}
                title={t.touchControls}
                className={`rounded border p-1 transition cursor-pointer ${
                  touchEnabled
                    ? 'border-cyan-400 bg-cyan-500/30 text-cyan-200'
                    : 'border-white/25 bg-slate-900 text-slate-300 hover:text-white'
                }`}
              >
                <Gamepad2 className="h-3.5 w-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={onToggleMute}
              aria-label="Mute"
              className="rounded border border-white/25 bg-slate-900 p-1 text-slate-200 hover:border-white/60 cursor-pointer"
            >
              {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              onClick={onPause}
              aria-label={t.paused}
              className="rounded border border-white/25 bg-slate-900 p-1 text-slate-200 hover:border-amber-400 cursor-pointer"
            >
              <Pause className="h-3.5 w-3.5" />
            </button>
          </div>
          {snap.p1CanSeeHitboxes && snap.showHitboxes && (
            <div className="mt-1 flex items-center gap-2 font-mono text-[8.5px] font-bold">
              <span className="flex items-center gap-1 text-emerald-300">
                <span className="h-2 w-2 border border-emerald-400 bg-emerald-500/40" />
                {t.boxHurtLabel}
              </span>
              <span className="flex items-center gap-1 text-rose-300">
                <span className="h-2 w-2 border border-rose-400 bg-rose-500/40" />
                {t.boxHitLabel}
              </span>
            </div>
          )}
        </div>

        {/* P2 */}
        <div className="min-w-0 flex-1">
          <div className={`mb-1 flex items-center justify-between gap-2 text-xs font-display font-bold ${nameCls}`}>
            <span className="font-mono text-[11px]">{Math.max(0, Math.ceil(snap.p2Hp))}</span>
            <div className="flex items-center gap-1.5 truncate">
              {snap.p2HoldingCount > 0 && (
                <span className="rounded bg-cyan-400 px-1 font-mono text-[9px] font-bold text-slate-950">
                  {snap.p2HoldingCount}×
                </span>
              )}
              {snap.p2Slowed && (
                <span className="rounded bg-cyan-500/30 border border-cyan-300/60 px-1 font-mono text-[8.5px] font-bold text-cyan-200">
                  {t.slowedTag}
                </span>
              )}
              {snap.p2WeaponDropped && (
                <span className="rounded bg-emerald-500/30 border border-emerald-300/70 px-1 font-mono text-[8.5px] font-bold text-emerald-200">
                  {t.bareFistModeTag}
                </span>
              )}
              <span className="hidden items-center gap-1 font-mono text-[9px] font-semibold opacity-85 sm:inline-flex">
                {getAbilityLabel(t, p2.ability)}
                <Sparkles className="h-2.5 w-2.5" style={{ color: p2Accent }} />
              </span>
              {snap.isBoss && (
                <span className="rounded bg-rose-500/30 border border-rose-400/70 px-1 font-mono text-[8.5px] font-bold text-rose-200">
                  BOSS
                </span>
              )}
              <span className="truncate">{p2.name}</span>
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full border border-slate-900/50"
                style={{ backgroundColor: p2Accent }}
              />
            </div>
          </div>

          <div className="relative h-3.5 overflow-hidden border border-slate-900/50 bg-slate-950/90 skew-x-12 sm:h-4">
            <div className="absolute inset-y-0 left-0 bg-amber-200/75 transition-all duration-150" style={{ width: `${p2GhostPct}%` }} />
            <div
              className="absolute inset-y-0 left-0 transition-all duration-75"
              style={{
                width: `${p2HpPct}%`,
                background: `linear-gradient(270deg, ${p2Accent}, #fde047)`,
              }}
            />
          </div>
          {snap.p2MaxShieldHp > 0 && (
            <div className="mt-0.5 flex items-center gap-1">
              <span className={`font-mono text-[8.5px] font-bold ${isLightMap ? 'text-slate-700' : 'text-cyan-200'}`}>
                {snap.p2ShieldUsesLeft}/{snap.p2ShieldMaxUses || 3}
              </span>
              <div className="flex items-center gap-0.5">
                {Array.from({ length: Math.max(1, snap.p2ShieldMaxUses || 3) }, (_, i) => (
                  <span
                    key={i}
                    className={`h-1.5 w-2 skew-x-12 border ${
                      i < snap.p2ShieldUsesLeft
                        ? 'border-cyan-200/80 bg-cyan-300'
                        : 'border-slate-700 bg-slate-900/80'
                    }`}
                  />
                ))}
              </div>
              <div
                className={`h-2 flex-1 overflow-hidden border bg-slate-950/90 skew-x-12 transition ${
                  snap.p2ShieldActive ? 'border-cyan-200 shadow-[0_0_10px_rgba(56,189,248,0.75)]' : 'border-cyan-400/40'
                }`}
              >
                <div
                  className="h-full transition-all duration-100"
                  style={{
                    width: `${snap.p2ShieldUsesLeft > 0 ? p2ShdPct : 0}%`,
                    backgroundColor: snap.p2ShieldActive ? '#7dd3fc' : p2ShdHex,
                    opacity: snap.p2ShieldActive ? 1 : 0.72,
                  }}
                />
              </div>
              <Shield
                className={`h-3 w-3 shrink-0 transition-transform ${snap.p2ShieldActive ? 'scale-125' : 'opacity-80'}`}
                style={{ color: snap.p2ShieldUsesLeft > 0 ? p2ShdHex : '#64748b' }}
              />
            </div>
          )}

          <div className="mt-1 flex items-center justify-between gap-2">
            <div className="flex flex-col items-start">
              <div className="flex w-28 items-center gap-0.5 skew-x-12 sm:w-36">
                {[0, 1, 2, 3].map((seg) => {
                  const fill = Math.max(0, Math.min(1, (snap.p2Meter - seg * 25) / 25));
                  return (
                    <div key={seg} className="relative h-1.5 flex-1 overflow-hidden border border-cyan-400/40 bg-slate-950/90">
                      <div
                        className={`h-full ml-auto ${snap.p2Meter >= 100 ? 'bg-amber-300 shadow-[0_0_8px_#fde047]' : snap.p2Meter >= 50 ? 'bg-amber-400' : 'bg-cyan-400'}`}
                        style={{ width: `${fill * 100}%` }}
                      />
                    </div>
                  );
                })}
              </div>
              {snap.p2Meter >= 100 ? (
                <span className="font-mono text-[7.5px] font-extrabold text-amber-300 animate-pulse tracking-wide">FINISHER READY</span>
              ) : snap.p2Meter >= 50 ? (
                <span className="font-mono text-[7.5px] font-bold text-cyan-300 tracking-wide">SPECIAL READY</span>
              ) : null}
            </div>
            <div className="flex gap-1">
              {Array.from({ length: snap.roundsToWin }, (_, i) => (
                <span
                  key={i}
                  className={`h-2 w-3.5 skew-x-12 border border-slate-900/60 ${
                    i < snap.roundsWon[1] ? 'bg-amber-400' : 'bg-slate-900/80'
                  }`}
                />
              ))}
            </div>
          </div>

          {snap.p2CanFly && (
            <div className="mt-1 flex items-center justify-end gap-1.5">
              <div className="h-1 w-24 overflow-hidden rounded-full bg-slate-950/80 border border-sky-400/35">
                <div className="h-full ml-auto bg-sky-400 transition-all duration-75" style={{ width: `${snap.p2FlightFuel}%` }} />
              </div>
              <span className={`font-mono text-[8.5px] font-bold uppercase ${isLightMap ? 'text-sky-700' : 'text-sky-300'}`}>
                {t.canFly}
              </span>
            </div>
          )}

          {snap.p2Combo >= 2 && (
            <div className="mt-1 text-right font-display text-xl font-black italic text-cyan-400 drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)] sm:text-2xl">
              {snap.p2Combo} HIT!
            </div>
          )}
        </div>
      </div>

      {/* Round Countdown (3-2-1-FIGHT!) / Ring-Out / KO Banner */}
      {!hideBanner && snap.countdownText ? (
        <div className="pointer-events-none fixed inset-x-0 top-28 z-20 flex flex-col items-center gap-1 md:top-32">
          <div className="rounded-md bg-[#0b1322]/85 px-3 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-amber-300 border border-amber-300/35">
            {t.round} {Math.min(3, snap.roundNumber)}/3
          </div>
          <div
            className={`font-display font-black italic uppercase tracking-wider drop-shadow-[0_6px_18px_rgba(0,0,0,0.85)] ${
              snap.countdownText === 'FIGHT!'
                ? 'text-4xl text-emerald-300 md:text-6xl'
                : 'text-6xl text-amber-300 md:text-8xl'
            }`}
          >
            {snap.countdownText === 'FIGHT!' ? t.fightGo : snap.countdownText}
          </div>
        </div>
      ) : !hideBanner && snap.bannerText ? (
        <div className="pointer-events-none fixed inset-x-0 top-28 z-20 flex justify-center md:top-32">
          <div className="rounded-lg border border-amber-300/40 bg-[#0b1322]/90 px-5 py-1 font-display text-2xl font-black italic uppercase tracking-[0.14em] text-amber-300 shadow-xl md:text-4xl">
            {snap.bannerText === 'RING OUT!'
              ? t.ringOut
              : snap.bannerText.replace('ROUND', t.round.toUpperCase())}
          </div>
        </div>
      ) : null}

      {/* Crisp floating action callout (PARRY! / CLASH! / SCHILDBRUCH! / PERFEKT!) */}
      {callout && !hideBanner && (
        <div
          key={callout.seq}
          className="pointer-events-none fixed inset-x-0 top-44 z-30 flex justify-center md:top-48"
        >
          <div
            className="rounded-lg border border-white/30 bg-[#0b1322]/90 px-4 py-1 font-display text-2xl font-black italic uppercase tracking-[0.14em] shadow-2xl md:text-3xl"
            style={{
              color: callout.colorHex,
              textShadow: `0 0 18px ${callout.colorHex}88`,
            }}
          >
            {callout.text}
          </div>
        </div>
      )}

      <div className="h-1" />
    </div>
  );
}
