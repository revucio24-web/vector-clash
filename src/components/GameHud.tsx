import { Eye, Gamepad2, Music, Pause, Shield, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { getAbilityLabel, getMapName, getVariantLabel, LanguageCode, Translations } from '../game/i18n';
import { getShieldDef } from '../game/sim/arsenal';
import { getFighterMeta } from '../game/sim/roster';
import { HudSnapshot, VfxLevel } from '../game/sim/types';

interface GameHudProps {
  snap: HudSnapshot;
  t: Translations;
  language?: LanguageCode;
  muted: boolean;
  musicMuted?: boolean;
  vfxLevel?: VfxLevel;
  touchEnabled: boolean;
  hideBanner?: boolean;
  speedrunBest?: number;
  callout?: { text: string; colorHex: string; seq: number } | null;
  onToggleTouch: () => void;
  onToggleHitboxes?: () => void;
  onCycleVfx?: () => void;
  onToggleMute: () => void;
  onToggleMusic?: () => void;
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
  musicMuted = false,
  vfxLevel = 'high',
  touchEnabled,
  hideBanner = false,
  speedrunBest = 0,
  callout = null,
  onToggleTouch,
  onToggleHitboxes,
  onCycleVfx,
  onToggleMute,
  onToggleMusic,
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
    ? 'text-slate-900 bg-white/88 rounded-md px-2 py-0.5 shadow-sm'
    : 'text-white bg-slate-950/65 rounded-md px-2 py-0.5 drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]';

  const isTouchDevice =
    typeof window !== 'undefined' &&
    ('ontouchstart' in window || navigator.maxTouchPoints > 0 || window.matchMedia('(pointer: coarse)').matches);

  return (
    <div
      className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-2.5 sm:p-3 md:p-4 [@media(max-height:460px)]:p-1.5"
      style={{
        paddingTop: 'max(0.5rem, env(safe-area-inset-top))',
        paddingLeft: 'max(0.5rem, env(safe-area-inset-left))',
        paddingRight: 'max(0.5rem, env(safe-area-inset-right))',
      }}
    >
      {vfxLevel !== 'low' && snap.impactFlash > 0.02 && (
        <div
          className="pointer-events-none fixed inset-0 z-10"
          style={{
            opacity: Math.min(vfxLevel === 'medium' ? 0.24 : 0.42, snap.impactFlash * (vfxLevel === 'medium' ? 0.55 : 0.9)),
            boxShadow:
              snap.impactFlash > 0.22
                ? 'inset 0 0 110px rgba(15, 23, 42, 0.55), inset 0 0 42px rgba(251, 191, 36, 0.35)'
                : 'inset 0 0 55px rgba(251, 191, 36, 0.24)',
            backgroundImage:
              vfxLevel === 'high' && snap.impactFlash > 0.22
                ? 'repeating-conic-gradient(from 0deg at 50% 50%, rgba(255,255,255,0.09) 0deg 2deg, transparent 2deg 15deg)'
                : undefined,
            maskImage:
              vfxLevel === 'high' && snap.impactFlash > 0.22
                ? 'radial-gradient(circle at 50% 50%, transparent 56%, black 92%)'
                : undefined,
          }}
        />
      )}

      {/* Subtle Cinematic Letterbox Bars ONLY on Clash / Shieldbreak / Awakening / Finisher / KO */}
      {vfxLevel !== 'low' && snap.impactFlash > 0.2 && (
        <>
          <div
            className="pointer-events-none fixed inset-x-0 top-0 z-10 bg-black transition-all duration-150"
            style={{
              height: `${Math.min(vfxLevel === 'medium' ? 3.5 : 6.0, snap.impactFlash * 14)}vh`,
              opacity: Math.min(vfxLevel === 'medium' ? 0.55 : 0.86, snap.impactFlash * 2.0),
            }}
          />
          <div
            className="pointer-events-none fixed inset-x-0 bottom-0 z-10 bg-black transition-all duration-150"
            style={{
              height: `${Math.min(vfxLevel === 'medium' ? 3.5 : 6.0, snap.impactFlash * 14)}vh`,
              opacity: Math.min(vfxLevel === 'medium' ? 0.55 : 0.86, snap.impactFlash * 2.0),
            }}
          />
        </>
      )}

      {/* Top Bold Street-Fighter Gauge Bar — slim center on phones so life bars & names stay wide and readable */}
      <div dir="ltr" className="relative z-20 mx-auto flex w-full max-w-5xl items-start gap-1.5 sm:gap-3 md:gap-4">
        {/* P1 */}
        <div className="min-w-0 flex-1">
          <div className={`mb-1 flex items-center justify-between gap-1.5 text-sm font-display font-extrabold sm:text-base ${nameCls}`}>
            <div className="flex items-center gap-1.5 truncate">
              <span
                className="h-3.5 w-3.5 shrink-0 rounded-full border border-slate-900/50"
                style={{ backgroundColor: p1Accent }}
              />
              <span className="truncate">{p1.name}</span>
              <span className="hidden items-center gap-1 font-mono text-xs font-semibold opacity-90 sm:inline-flex">
                <Sparkles className="h-3 w-3" style={{ color: p1Accent }} />
                {getAbilityLabel(t, p1.ability)}
              </span>
              {snap.p1WeaponDropped && (
                <span className="rounded bg-emerald-500/30 border border-emerald-300/70 px-1.5 font-mono text-[11px] font-bold text-emerald-200">
                  {t.bareFistModeTag}
                </span>
              )}
              {snap.p1Awakened && !snap.p1WeaponDropped && (
                <span className="rounded bg-amber-500/35 border border-amber-300/80 px-1.5 font-mono text-[11px] font-extrabold text-amber-200 animate-pulse">
                  OVERDRIVE
                </span>
              )}
              {snap.p1Slowed && (
                <span className="rounded bg-cyan-500/30 border border-cyan-300/60 px-1.5 font-mono text-[11px] font-bold text-cyan-200">
                  {t.slowedTag}
                </span>
              )}
              {snap.p1HoldingCount > 0 && (
                <span className="rounded bg-amber-400 px-1.5 font-mono text-xs font-bold text-slate-950">
                  {snap.p1HoldingCount}×
                </span>
              )}
            </div>
            <span className="font-mono text-sm font-black tabular-nums sm:text-base">{Math.max(0, Math.ceil(snap.p1Hp))}</span>
          </div>

          <div className="relative h-5 overflow-hidden border-2 border-slate-950/85 bg-slate-950/92 -skew-x-12 shadow-md sm:h-6 [@media(max-height:460px)]:h-4">
            <div className="absolute inset-y-0 right-0 bg-amber-200/80 transition-all duration-150" style={{ width: `${p1GhostPct}%` }} />
            <div
              className="absolute inset-y-0 right-0 transition-all duration-75"
              style={{
                width: `${p1HpPct}%`,
                background: `linear-gradient(90deg, ${p1Accent}, #fde047)`,
              }}
            />
            <div className="pointer-events-none absolute inset-x-0 top-0 h-[38%] bg-white/22" />
          </div>
          {snap.p1MaxShieldHp > 0 && (
            <div data-testid="p1-shield-hud" className="mt-1 flex items-center gap-1.5">
              <Shield
                className={`h-4 w-4 shrink-0 transition-transform ${snap.p1ShieldActive ? 'scale-125 drop-shadow-[0_0_6px_rgba(56,189,248,0.95)]' : 'opacity-90'}`}
                style={{ color: snap.p1ShieldUsesLeft > 0 ? p1ShdHex : '#64748b' }}
              />
              <div
                className={`h-3 flex-1 overflow-hidden border bg-slate-950/90 -skew-x-12 transition ${
                  snap.p1ShieldActive ? 'border-cyan-200 shadow-[0_0_10px_rgba(56,189,248,0.75)]' : 'border-cyan-400/50'
                }`}
              >
                <div
                  className="ml-auto h-full transition-all duration-100"
                  style={{
                    width: `${snap.p1ShieldUsesLeft > 0 ? p1ShdPct : 0}%`,
                    backgroundColor: snap.p1ShieldActive ? '#7dd3fc' : p1ShdHex,
                    opacity: snap.p1ShieldActive ? 1 : 0.82,
                  }}
                />
              </div>
              <div className="flex items-center gap-1" title="Schild-Ladungen (Blocken)">
                {Array.from({ length: Math.max(1, snap.p1ShieldMaxUses || 3) }, (_, i) => (
                  <span
                    key={i}
                    className={`h-2.5 w-3 -skew-x-12 border ${
                      i < snap.p1ShieldUsesLeft
                        ? 'border-cyan-200/90 bg-cyan-300'
                        : 'border-slate-700 bg-slate-900/80'
                    }`}
                  />
                ))}
              </div>
              <span className={`font-mono text-xs font-extrabold ${isLightMap ? 'text-slate-900' : 'text-cyan-200'}`}>
                {snap.p1ShieldUsesLeft}/{snap.p1ShieldMaxUses || 3}
              </span>
            </div>
          )}

          <div className="mt-1.5 flex items-center justify-between gap-2">
            <div className="flex gap-1.5" aria-label="P1 Rounds Won">
              {Array.from({ length: snap.roundsToWin }, (_, i) => (
                <span
                  key={i}
                  className={`h-3.5 w-6 -skew-x-12 border-2 shadow-sm sm:h-4 sm:w-7 ${
                    i < snap.roundsWon[0]
                      ? 'border-amber-200 bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.7)]'
                      : 'border-slate-700 bg-slate-900/85'
                  }`}
                />
              ))}
            </div>
            <div className="flex flex-col items-end">
              <div className="flex w-28 items-center gap-0.5 -skew-x-12 sm:w-40">
                {[0, 1, 2, 3].map((seg) => {
                  const fill = Math.max(0, Math.min(1, (snap.p1Meter - seg * 25) / 25));
                  return (
                    <div key={seg} className="relative h-2.5 flex-1 overflow-hidden border border-cyan-400/50 bg-slate-950/90 sm:h-3">
                      <div
                        className={`h-full ${snap.p1Meter >= 50 ? 'bg-amber-400 shadow-[0_0_8px_#fde047]' : snap.p1Meter >= 25 ? 'bg-cyan-400' : 'bg-sky-500/75'}`}
                        style={{ width: `${fill * 100}%` }}
                      />
                    </div>
                  );
                })}
              </div>
              {snap.p1SpecialCd > 0 ? (
                <span className="mt-0.5 rounded bg-slate-950/85 px-1.5 font-mono text-xs font-bold text-slate-200">CD {Math.ceil(snap.p1SpecialCd / 6)}</span>
              ) : snap.p1Meter >= 50 ? (
                <span className="mt-0.5 rounded bg-slate-950/85 px-1.5 font-mono text-xs font-extrabold text-amber-300 animate-pulse tracking-wide">FINISHER READY</span>
              ) : snap.p1Meter >= 25 ? (
                <span className="mt-0.5 rounded bg-slate-950/85 px-1.5 font-mono text-xs font-bold text-cyan-300 tracking-wide">SPECIAL READY</span>
              ) : null}
            </div>
          </div>

          {snap.p1CanFly && (
            <div className="mt-1 flex items-center gap-1.5">
              <span className={`font-mono text-[11px] font-bold uppercase ${isLightMap ? 'text-sky-700' : 'text-sky-300'}`}>
                {t.canFly}
              </span>
              <div className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-950/80 border border-sky-400/35">
                <div className="h-full bg-sky-400 transition-all duration-75" style={{ width: `${snap.p1FlightFuel}%` }} />
              </div>
            </div>
          )}

          {snap.p1Combo >= 2 && (
            <div className="mt-1.5 font-display text-2xl font-black italic text-amber-400 drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)] sm:text-3xl">
              {snap.p1Combo} HIT!
            </div>
          )}
        </div>

        {/* Center Timer + Bold Round Counter + Slim Mobile Action Bar (VFX/Music also inside Pause menu on small screens) */}
        <div className="flex shrink-0 flex-col items-center rounded-xl border border-white/20 bg-[#0b1322]/94 px-2 py-1.5 text-center shadow-xl sm:px-4 sm:py-2 [@media(max-height:460px)]:px-2 [@media(max-height:460px)]:py-1">
          <div className="font-mono text-xs font-extrabold uppercase tracking-wider text-amber-300 sm:text-sm">
            {snap.mode === 'speedrun' ? (
              <span className="text-amber-300 font-extrabold animate-pulse">
                ⚡ SPEEDRUN
              </span>
            ) : snap.mode === 'versus' ? (
              `1v1 · ${Math.min(3, snap.roundNumber)}/3`
            ) : (
              `${t.round} ${Math.min(3, snap.roundNumber)}/3`
            )}
          </div>
          <div className="font-display text-2xl font-black leading-tight text-white tabular-nums sm:text-4xl [@media(max-height:460px)]:text-2xl">
            {snap.mode === 'training'
              ? '∞'
              : snap.mode === 'speedrun'
                ? `${Math.floor(snap.timerSeconds / 60)}:${String(snap.timerSeconds % 60).padStart(2, '0')}`
                : String(snap.timerSeconds).padStart(2, '0')}
          </div>
          {snap.mode === 'speedrun' ? (
            <div className="mt-0.5 flex flex-col items-center gap-0.5">
              <div className="rounded bg-amber-400/25 px-1.5 py-0.5 font-mono text-xs font-extrabold text-amber-200 border border-amber-400/45">
                {snap.speedrunKOCount ?? 0} KOs · {snap.speedrunStreak ?? 0}×
              </div>
              <div
                className={`font-mono text-[11px] font-bold ${
                  (snap.speedrunKOCount ?? 0) > speedrunBest
                    ? 'text-emerald-300'
                    : 'text-amber-300/90'
                }`}
              >
                {(snap.speedrunKOCount ?? 0) > speedrunBest
                  ? `★ REKORD: ${snap.speedrunKOCount ?? 0}`
                  : `BEST: ${Math.max(speedrunBest, snap.speedrunKOCount ?? 0)}`}
              </div>
            </div>
          ) : (
            <div className="mt-0.5 hidden max-w-[140px] truncate font-mono text-xs font-semibold text-slate-200 sm:block">
              {getMapName(t, snap.theme)}
            </div>
          )}
          {snap.variant !== 'classic' && (
            <div className="mt-0.5 rounded bg-amber-400/25 px-1.5 py-0.5 font-mono text-[11px] font-bold uppercase text-amber-200 border border-amber-400/45">
              {getVariantLabel(language, snap.variant)}
            </div>
          )}
          <div className="pointer-events-auto mt-1 flex items-center gap-1 sm:mt-1.5 sm:gap-1.5">
            {snap.p1CanSeeHitboxes && (
              <button
                type="button"
                data-testid="hud-hitboxes"
                onClick={onToggleHitboxes}
                title={`${t.showBoxes} [H]`}
                aria-label={t.showBoxes}
                aria-pressed={snap.showHitboxes}
                className={`rounded-lg border p-2 transition cursor-pointer ${
                  snap.showHitboxes
                    ? 'border-emerald-400 bg-emerald-500/30 text-emerald-200'
                    : 'border-white/25 bg-slate-900 text-slate-200 hover:text-white'
                }`}
              >
                <Eye className="h-4 w-4" />
              </button>
            )}
            {!isTouchDevice && (
              <button
                type="button"
                onClick={onToggleTouch}
                title={t.touchControls}
                className={`hidden rounded-lg border p-2 transition sm:inline-flex cursor-pointer ${
                  touchEnabled
                    ? 'border-cyan-400 bg-cyan-500/30 text-cyan-200'
                    : 'border-white/25 bg-slate-900 text-slate-200 hover:text-white'
                }`}
              >
                <Gamepad2 className="h-4 w-4" />
              </button>
            )}
            {onCycleVfx && (
              <button
                type="button"
                data-testid="hud-vfx-level"
                onClick={onCycleVfx}
                title={`Effekte: ${vfxLevel === 'high' ? 'Kino' : vfxLevel === 'medium' ? 'Mittel' : 'Kompakt'}`}
                aria-label="Effekte skalieren"
                className={`hidden rounded-lg border p-2 transition sm:inline-flex cursor-pointer ${
                  vfxLevel === 'high'
                    ? 'border-amber-400/70 bg-amber-500/20 text-amber-200'
                    : vfxLevel === 'medium'
                      ? 'border-cyan-400/60 bg-cyan-500/20 text-cyan-200'
                      : 'border-white/25 bg-slate-900 text-slate-400 hover:text-white'
                }`}
              >
                <Sparkles className="h-4 w-4" />
              </button>
            )}
            {onToggleMusic && (
              <button
                type="button"
                data-testid="hud-music-toggle"
                onClick={onToggleMusic}
                title={musicMuted ? 'Musik einschalten' : 'Musik ausschalten'}
                aria-label="Musik umschalten"
                className={`hidden rounded-lg border p-2 transition sm:inline-flex cursor-pointer ${
                  !musicMuted
                    ? 'border-cyan-400/60 bg-cyan-500/20 text-cyan-200'
                    : 'border-white/25 bg-slate-900 text-slate-400 hover:text-white'
                }`}
              >
                <Music className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onToggleMute}
              aria-label="Mute"
              className="rounded-lg border border-white/25 bg-slate-900 p-2 text-slate-100 hover:border-white/60 cursor-pointer"
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={onPause}
              aria-label={t.paused}
              className="rounded-lg border border-amber-400/50 bg-slate-900 p-2 text-amber-200 hover:border-amber-400 cursor-pointer"
            >
              <Pause className="h-4 w-4" />
            </button>
          </div>
          {snap.p1CanSeeHitboxes && snap.showHitboxes && (
            <div className="mt-1 flex items-center gap-2 font-mono text-[10px] font-bold">
              <span className="flex items-center gap-1 text-emerald-300">
                <span className="h-2.5 w-2.5 border border-emerald-400 bg-emerald-500/40" />
                {t.boxHurtLabel}
              </span>
              <span className="flex items-center gap-1 text-rose-300">
                <span className="h-2.5 w-2.5 border border-rose-400 bg-rose-500/40" />
                {t.boxHitLabel}
              </span>
            </div>
          )}
        </div>

        {/* P2 */}
        <div className="min-w-0 flex-1">
          <div className={`mb-1 flex items-center justify-between gap-1.5 text-sm font-display font-extrabold sm:text-base ${nameCls}`}>
            <span className="font-mono text-sm font-black tabular-nums sm:text-base">{Math.max(0, Math.ceil(snap.p2Hp))}</span>
            <div className="flex items-center gap-1.5 truncate">
              {snap.p2HoldingCount > 0 && (
                <span className="rounded bg-cyan-400 px-1.5 font-mono text-xs font-bold text-slate-950">
                  {snap.p2HoldingCount}×
                </span>
              )}
              {snap.p2Slowed && (
                <span className="rounded bg-cyan-500/30 border border-cyan-300/60 px-1.5 font-mono text-[11px] font-bold text-cyan-200">
                  {t.slowedTag}
                </span>
              )}
              {snap.p2WeaponDropped && (
                <span className="rounded bg-emerald-500/30 border border-emerald-300/70 px-1.5 font-mono text-[11px] font-bold text-emerald-200">
                  {t.bareFistModeTag}
                </span>
              )}
              {snap.p2Awakened && !snap.p2WeaponDropped && (
                <span className="rounded bg-amber-500/35 border border-amber-300/80 px-1.5 font-mono text-[11px] font-extrabold text-amber-200 animate-pulse">
                  OVERDRIVE
                </span>
              )}
              <span className="hidden items-center gap-1 font-mono text-xs font-semibold opacity-90 sm:inline-flex">
                {getAbilityLabel(t, p2.ability)}
                <Sparkles className="h-3 w-3" style={{ color: p2Accent }} />
              </span>
              {snap.isBoss && (
                <span className="rounded bg-rose-500/30 border border-rose-400/70 px-1.5 font-mono text-[11px] font-bold text-rose-200">
                  BOSS
                </span>
              )}
              <span className="truncate">{p2.name}</span>
              <span
                className="h-3.5 w-3.5 shrink-0 rounded-full border border-slate-900/50"
                style={{ backgroundColor: p2Accent }}
              />
            </div>
          </div>

          <div className="relative h-5 overflow-hidden border-2 border-slate-950/85 bg-slate-950/92 skew-x-12 shadow-md sm:h-6 [@media(max-height:460px)]:h-4">
            <div className="absolute inset-y-0 left-0 bg-amber-200/80 transition-all duration-150" style={{ width: `${p2GhostPct}%` }} />
            <div
              className="absolute inset-y-0 left-0 transition-all duration-75"
              style={{
                width: `${p2HpPct}%`,
                background: `linear-gradient(270deg, ${p2Accent}, #fde047)`,
              }}
            />
            <div className="pointer-events-none absolute inset-x-0 top-0 h-[38%] bg-white/22" />
          </div>
          {snap.p2MaxShieldHp > 0 && (
            <div className="mt-1 flex items-center gap-1.5">
              <span className={`font-mono text-xs font-extrabold ${isLightMap ? 'text-slate-900' : 'text-cyan-200'}`}>
                {snap.p2ShieldUsesLeft}/{snap.p2ShieldMaxUses || 3}
              </span>
              <div className="flex items-center gap-1">
                {Array.from({ length: Math.max(1, snap.p2ShieldMaxUses || 3) }, (_, i) => (
                  <span
                    key={i}
                    className={`h-2.5 w-3 skew-x-12 border ${
                      i < snap.p2ShieldUsesLeft
                        ? 'border-cyan-200/90 bg-cyan-300'
                        : 'border-slate-700 bg-slate-900/80'
                    }`}
                  />
                ))}
              </div>
              <div
                className={`h-3 flex-1 overflow-hidden border bg-slate-950/90 skew-x-12 transition ${
                  snap.p2ShieldActive ? 'border-cyan-200 shadow-[0_0_10px_rgba(56,189,248,0.75)]' : 'border-cyan-400/50'
                }`}
              >
                <div
                  className="h-full transition-all duration-100"
                  style={{
                    width: `${snap.p2ShieldUsesLeft > 0 ? p2ShdPct : 0}%`,
                    backgroundColor: snap.p2ShieldActive ? '#7dd3fc' : p2ShdHex,
                    opacity: snap.p2ShieldActive ? 1 : 0.82,
                  }}
                />
              </div>
              <Shield
                className={`h-4 w-4 shrink-0 transition-transform ${snap.p2ShieldActive ? 'scale-125' : 'opacity-90'}`}
                style={{ color: snap.p2ShieldUsesLeft > 0 ? p2ShdHex : '#64748b' }}
              />
            </div>
          )}

          <div className="mt-1.5 flex items-center justify-between gap-2">
            <div className="flex flex-col items-start">
              <div className="flex w-28 items-center gap-0.5 skew-x-12 sm:w-40">
                {[0, 1, 2, 3].map((seg) => {
                  const fill = Math.max(0, Math.min(1, (snap.p2Meter - seg * 25) / 25));
                  return (
                    <div key={seg} className="relative h-2.5 flex-1 overflow-hidden border border-cyan-400/50 bg-slate-950/90 sm:h-3">
                      <div
                        className={`h-full ml-auto ${snap.p2Meter >= 50 ? 'bg-amber-400 shadow-[0_0_8px_#fde047]' : snap.p2Meter >= 25 ? 'bg-cyan-400' : 'bg-sky-500/75'}`}
                        style={{ width: `${fill * 100}%` }}
                      />
                    </div>
                  );
                })}
              </div>
              {snap.p2Meter >= 50 ? (
                <span className="mt-0.5 rounded bg-slate-950/85 px-1.5 font-mono text-xs font-extrabold text-amber-300 animate-pulse tracking-wide">FINISHER READY</span>
              ) : snap.p2Meter >= 25 ? (
                <span className="mt-0.5 rounded bg-slate-950/85 px-1.5 font-mono text-xs font-bold text-cyan-300 tracking-wide">SPECIAL READY</span>
              ) : null}
            </div>
            <div className="flex gap-1.5" aria-label="P2 Rounds Won">
              {Array.from({ length: snap.roundsToWin }, (_, i) => (
                <span
                  key={i}
                  className={`h-3.5 w-6 skew-x-12 border-2 shadow-sm sm:h-4 sm:w-7 ${
                    i < snap.roundsWon[1]
                      ? 'border-amber-200 bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.7)]'
                      : 'border-slate-700 bg-slate-900/85'
                  }`}
                />
              ))}
            </div>
          </div>

          {snap.p2CanFly && (
            <div className="mt-1 flex items-center justify-end gap-1.5">
              <div className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-950/80 border border-sky-400/35">
                <div className="h-full ml-auto bg-sky-400 transition-all duration-75" style={{ width: `${snap.p2FlightFuel}%` }} />
              </div>
              <span className={`font-mono text-[11px] font-bold uppercase ${isLightMap ? 'text-sky-700' : 'text-sky-300'}`}>
                {t.canFly}
              </span>
            </div>
          )}

          {snap.p2Combo >= 2 && (
            <div className="mt-1.5 text-right font-display text-2xl font-black italic text-cyan-400 drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)] sm:text-3xl">
              {snap.p2Combo} HIT!
            </div>
          )}
        </div>
      </div>

      {/* Round Countdown (3-2-1-FIGHT!) / Ring-Out / KO Banner */}
      {!hideBanner && snap.countdownText ? (
        <div className="pointer-events-none fixed inset-x-0 top-28 z-20 flex flex-col items-center gap-1 md:top-32 [@media(max-height:460px)]:top-20">
          <div className="rounded-md bg-[#0b1322]/90 px-3.5 py-1 font-mono text-xs font-bold uppercase tracking-[0.2em] text-amber-300 border border-amber-300/40">
            {t.round} {Math.min(3, snap.roundNumber)}/3
          </div>
          <div
            className={`font-display font-black italic uppercase tracking-wider drop-shadow-[0_6px_18px_rgba(0,0,0,0.85)] ${
              snap.countdownText === 'FIGHT!'
                ? 'text-5xl text-emerald-300 md:text-6xl'
                : 'text-6xl text-amber-300 md:text-8xl'
            }`}
          >
            {snap.countdownText === 'FIGHT!' ? t.fightGo : snap.countdownText}
          </div>
        </div>
      ) : !hideBanner && snap.bannerText ? (
        <div className="pointer-events-none fixed inset-x-0 top-28 z-20 flex justify-center md:top-32 [@media(max-height:460px)]:top-20">
          <div className="rounded-lg border border-amber-300/40 bg-[#0b1322]/92 px-5 py-1.5 font-display text-2xl font-black italic uppercase tracking-[0.14em] text-amber-300 shadow-xl md:text-4xl">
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
          className="pointer-events-none fixed inset-x-0 top-44 z-30 flex justify-center md:top-48 [@media(max-height:460px)]:top-32"
        >
          <div
            className="rounded-lg border border-white/30 bg-[#0b1322]/92 px-4 py-1.5 font-display text-2xl font-black italic uppercase tracking-[0.14em] shadow-2xl md:text-3xl"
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
