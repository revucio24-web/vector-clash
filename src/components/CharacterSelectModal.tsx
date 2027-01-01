import { useState } from 'react';
import { Coins, Dices, Eye, MapPin, Shield, ShoppingBag, Shuffle, Sparkles, Swords, Users, X } from 'lucide-react';
import {
  getAbilityLabel,
  getFightStyleLabel,
  getMapName,
  getWeaponLabel,
  getWeaknessLabel,
  LanguageCode,
  Translations,
} from '../game/i18n';
import { getShieldDef, getShieldLabel } from '../game/sim/arsenal';
import { ALL_MAPS } from '../game/sim/campaign';
import { getPlayerLoadout, PlayerProgress } from '../game/sim/progression';
import { computeFighterRadarProfile, FIGHTER_ROSTER, FighterRadarProfile, getFighterMeta } from '../game/sim/roster';
import { ArenaTheme, FighterArchetype, StageConfig } from '../game/sim/types';
import { PreviewPoseMode, ShopPreview3D } from './ShopPreview3D';

function hexCss(n: number): string {
  return `#${(n & 0xffffff).toString(16).padStart(6, '0')}`;
}

interface RadarAxisSpec {
  key: keyof FighterRadarProfile;
  label: string;
  angleDeg: number;
  labelOffsetX: number;
  labelOffsetY: number;
  anchor: 'middle' | 'start' | 'end';
}

const RADAR_AXES: RadarAxisSpec[] = [
  { key: 'power', label: 'Kraft', angleDeg: -90, labelOffsetX: 0, labelOffsetY: -10, anchor: 'middle' },
  { key: 'speed', label: 'Tempo', angleDeg: -18, labelOffsetX: 8, labelOffsetY: 3, anchor: 'start' },
  { key: 'jump', label: 'Sprung', angleDeg: 54, labelOffsetX: 6, labelOffsetY: 11, anchor: 'start' },
  { key: 'reach', label: 'Reichweite', angleDeg: 126, labelOffsetX: -6, labelOffsetY: 11, anchor: 'end' },
  { key: 'endurance', label: 'Ausdauer', angleDeg: 198, labelOffsetX: -8, labelOffsetY: 3, anchor: 'end' },
];

function FighterStatRadar({ profile, accentHex }: { profile: FighterRadarProfile; accentHex: string }) {
  const cx = 110;
  const cy = 76;
  const maxR = 48;
  const rings = [0.33, 0.66, 1.0];

  const getPoint = (angleDeg: number, ratio: number) => {
    const rad = (angleDeg * Math.PI) / 180;
    return {
      x: cx + Math.cos(rad) * maxR * ratio,
      y: cy + Math.sin(rad) * maxR * ratio,
    };
  };

  const dataPoints = RADAR_AXES.map((axis) => getPoint(axis.angleDeg, profile[axis.key]));
  const polygonStr = dataPoints.map((pt) => `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`).join(' ');

  return (
    <div data-testid="fighter-stat-radar" className="mt-1.5 flex items-center justify-center">
      <svg
        viewBox="0 0 220 152"
        className="h-[136px] w-full max-w-[228px] overflow-visible select-none"
        aria-label="Kämpfer-Profil Radar"
      >
        {/* Classic Pokémon-style circular outer dial & concentric rings */}
        {rings.map((r, idx) => (
          <circle
            key={r}
            cx={cx}
            cy={cy}
            r={maxR * r}
            fill={idx === 2 ? '#081020' : 'none'}
            fillOpacity={idx === 2 ? 0.85 : 0}
            stroke={idx === 2 ? '#334155' : '#1e293b'}
            strokeWidth={idx === 2 ? 1.3 : 1}
          />
        ))}

        {/* Pentagonal guide ring */}
        <polygon
          points={RADAR_AXES.map((a) => {
            const p = getPoint(a.angleDeg, 1.0);
            return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
          }).join(' ')}
          fill="none"
          stroke="#27364f"
          strokeWidth={1}
          strokeDasharray="2 2"
        />

        {/* Axis spokes */}
        {RADAR_AXES.map((axis) => {
          const end = getPoint(axis.angleDeg, 1.0);
          return (
            <line
              key={axis.key}
              x1={cx}
              y1={cy}
              x2={end.x}
              y2={end.y}
              stroke="#24324a"
              strokeWidth={1}
            />
          );
        })}

        {/* Dynamic expanding fighter stat polygon */}
        <polygon
          points={polygonStr}
          fill={accentHex}
          fillOpacity={0.34}
          stroke={accentHex}
          strokeWidth={2.2}
          strokeLinejoin="round"
        />

        {/* Vertex dots */}
        {dataPoints.map((pt, i) => (
          <circle
            key={RADAR_AXES[i].key}
            cx={pt.x}
            cy={pt.y}
            r={3.1}
            fill="#f8fafc"
            stroke={accentHex}
            strokeWidth={1.6}
          />
        ))}

        {/* Axis labels (zero numeric % clutter) */}
        {RADAR_AXES.map((axis) => {
          const edge = getPoint(axis.angleDeg, 1.0);
          return (
            <text
              key={axis.key}
              x={edge.x + axis.labelOffsetX}
              y={edge.y + axis.labelOffsetY}
              textAnchor={axis.anchor}
              fill="#cbd5e1"
              fontSize="11"
              fontWeight="700"
              fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
            >
              {axis.label}
            </text>
          );
        })}
      </svg>
    </div>
  );
}

interface CharacterSelectModalProps {
  open: boolean;
  t: Translations;
  language: LanguageCode;
  isRtl?: boolean;
  progress: PlayerProgress;
  selectedArchetype: FighterArchetype;
  selectedP2Archetype?: FighterArchetype;
  isVersus?: boolean;
  selectedMap: 'random' | ArenaTheme;
  pendingOpponent: StageConfig;
  onClose: () => void;
  onSelectFighter: (arch: FighterArchetype) => void;
  onSelectP2Fighter?: (arch: FighterArchetype) => void;
  onSelectMap: (theme: 'random' | ArenaTheme) => void;
  onOpenShop: () => void;
  onRerollOpponent: () => void;
  onFight: () => void;
}

export function CharacterSelectModal({
  open,
  t,
  language,
  isRtl = false,
  progress,
  selectedArchetype,
  selectedP2Archetype = 'stormblade',
  isVersus = false,
  selectedMap,
  pendingOpponent,
  onClose,
  onSelectFighter,
  onSelectP2Fighter,
  onSelectMap,
  onOpenShop,
  onRerollOpponent,
  onFight,
}: CharacterSelectModalProps) {
  const [poseMode, setPoseMode] = useState<PreviewPoseMode>('idle');
  const [pickingSlot, setPickingSlot] = useState<0 | 1>(0);

  if (!open) return null;

  const activeSlot: 0 | 1 = isVersus ? pickingSlot : 0;
  const previewArch = activeSlot === 1 ? selectedP2Archetype : selectedArchetype;
  const loadout = getPlayerLoadout(progress);
  const activeFighter = getFighterMeta(previewArch);
  const p1Fighter = getFighterMeta(selectedArchetype);
  const activeProfile = computeFighterRadarProfile(previewArch);
  const activeShield = getShieldDef(loadout.shield);
  const enemy = getFighterMeta(isVersus ? selectedP2Archetype : pendingOpponent.enemyArchetype);

  const activeAccentHex = hexCss(activeFighter.accentColor);
  const activeColorHex = hexCss(activeFighter.color);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/88 p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t.selectFighter}
    >
      <div
        dir={isRtl ? 'rtl' : 'ltr'}
        className="flex max-h-[95vh] w-full max-w-6xl flex-col overflow-hidden rounded-xl border border-slate-700 bg-[#0b1322] text-slate-100 shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-3.5 py-3 sm:px-4">
          <div className="flex items-center gap-2.5 sm:gap-3">
            <h2 className="font-display text-lg font-bold tracking-wide text-white sm:text-xl">
              {isVersus ? '1v1 Lokal · Kämpfer wählen' : t.selectFighter}
            </h2>
            <span className="rounded-md border border-slate-700 bg-slate-900 px-2 py-0.5 font-mono text-xs font-bold text-cyan-300">
              {FIGHTER_ROSTER.length} / {FIGHTER_ROSTER.length}
            </span>
            {isVersus ? (
              <span className="flex items-center gap-1 rounded-md border border-emerald-400/45 bg-emerald-950/45 px-2 py-0.5 font-mono text-xs font-bold text-emerald-300">
                <Users className="h-3.5 w-3.5" />
                FAIR 1v1
              </span>
            ) : (
              <span className="flex items-center gap-1 rounded-md border border-amber-400/35 bg-amber-950/35 px-2 py-0.5 font-mono text-xs font-bold text-amber-300">
                <Coins className="h-3.5 w-3.5" />
                {progress.shards}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.back}
            className="rounded-lg border border-slate-700 bg-slate-900 p-2.5 text-slate-200 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* 2-Column Body: Scrollable stack on mobile | Side-by-side on desktop */}
        <div className="flex flex-1 flex-col overflow-y-auto md:flex-row md:overflow-hidden">
          <div className="px-3.5 py-3 sm:px-4 md:flex-1 md:overflow-y-auto">
            {isVersus && (
              <div className="mb-3 grid grid-cols-2 gap-2 rounded-xl border border-slate-800 bg-[#080f1d] p-2">
                <button
                  type="button"
                  data-testid="versus-slot-p1"
                  onClick={() => setPickingSlot(0)}
                  className={`flex min-h-[48px] flex-col items-start justify-center gap-0.5 rounded-lg border px-3 py-2 font-mono text-xs font-bold transition sm:flex-row sm:items-center sm:justify-between cursor-pointer ${
                    activeSlot === 0
                      ? 'border-amber-400 bg-amber-400/20 text-amber-200 shadow-[0_0_12px_rgba(251,191,36,0.28)]'
                      : 'border-slate-700 bg-slate-900/80 text-slate-300 hover:border-slate-500'
                  }`}
                >
                  <span>SPIELER 1</span>
                  <span className="truncate font-display text-sm text-white">{p1Fighter.name}</span>
                </button>
                <button
                  type="button"
                  data-testid="versus-slot-p2"
                  onClick={() => setPickingSlot(1)}
                  className={`flex min-h-[48px] flex-col items-start justify-center gap-0.5 rounded-lg border px-3 py-2 font-mono text-xs font-bold transition sm:flex-row sm:items-center sm:justify-between cursor-pointer ${
                    activeSlot === 1
                      ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200 shadow-[0_0_12px_rgba(34,211,238,0.28)]'
                      : 'border-slate-700 bg-slate-900/80 text-slate-300 hover:border-slate-500'
                  }`}
                >
                  <span>SPIELER 2</span>
                  <span className="truncate font-display text-sm text-white">{enemy.name}</span>
                </button>
              </div>
            )}
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
              {FIGHTER_ROSTER.map((f) => {
                const isP1Pick = selectedArchetype === f.id;
                const isP2Pick = isVersus && selectedP2Archetype === f.id;
                const active = activeSlot === 1 ? isP2Pick : isP1Pick;
                const isHollow = f.rigStyle === 'thin_wire';
                const hasWeapon = f.weapon !== 'none';
                const accentHex = hexCss(f.accentColor);

                return (
                  <button
                    key={f.id}
                    type="button"
                    data-testid={`fighter-card-${f.id}`}
                    onClick={() => {
                      if (activeSlot === 1 && onSelectP2Fighter) onSelectP2Fighter(f.id);
                      else onSelectFighter(f.id);
                    }}
                    style={active ? { borderColor: accentHex, boxShadow: `0 0 18px ${accentHex}33` } : undefined}
                    className={`relative flex flex-col justify-between gap-1.5 overflow-hidden rounded-xl border px-3 py-2.5 text-left transition cursor-pointer ${
                      active
                        ? 'bg-[#16243d]'
                        : 'border-slate-700/80 bg-[#0d172a] hover:border-slate-500 hover:bg-[#132038]'
                    }`}
                  >
                    <div
                      className="pointer-events-none absolute inset-x-0 top-0 h-[2px]"
                      style={{ backgroundColor: active ? accentHex : `${accentHex}55` }}
                    />
                    <div className="w-full">
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className={`h-4 w-4 shrink-0 rounded-full border-2 ${
                            isHollow ? 'bg-transparent' : 'border-white/75'
                          }`}
                          style={{
                            borderColor: isHollow ? hexCss(f.color) : undefined,
                            backgroundColor: isHollow ? 'transparent' : f.id === 'pictogram' ? '#0f172a' : accentHex,
                          }}
                        />
                        <div className="flex items-center gap-1 font-mono text-[11px] font-bold uppercase">
                          {isVersus && isP1Pick && (
                            <span className="rounded bg-amber-400 px-1.5 text-slate-950">P1</span>
                          )}
                          {isVersus && isP2Pick && (
                            <span className="rounded bg-cyan-400 px-1.5 text-slate-950">P2</span>
                          )}
                          {f.canSeeHitboxes && (
                            <span className="rounded bg-lime-950/90 px-1.5 text-lime-300 border border-lime-400/50">
                              BOX
                            </span>
                          )}
                          <span className={f.dimension === '3d' ? 'text-cyan-300' : 'text-amber-300'}>
                            {f.dimension}
                          </span>
                        </div>
                      </div>
                      <div className="mt-1.5 truncate font-display text-[15px] font-bold leading-tight text-white">
                        {f.name}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-1 font-mono text-xs font-semibold">
                        <span
                          className={`rounded px-1.5 py-0.5 border ${
                            hasWeapon
                              ? 'bg-amber-950/70 text-amber-200 border-amber-400/40'
                              : 'bg-slate-800/80 text-slate-200 border-slate-600/50'
                          }`}
                        >
                          {getWeaponLabel(t, f.weapon)}
                        </span>
                        {f.canDropWeapon && (
                          <span className="rounded bg-emerald-950/80 px-1.5 py-0.5 text-emerald-300 border border-emerald-400/40">
                            {t.weaponDropHint}
                          </span>
                        )}
                      </div>
                      <div className="mt-1 truncate font-mono text-xs font-semibold text-cyan-300">
                        {getAbilityLabel(t, f.ability)}
                      </div>
                    </div>

                    <div
                      className={`mt-1.5 w-full rounded-md py-1.5 text-center font-mono text-xs font-extrabold uppercase ${
                        active ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-100'
                      }`}
                    >
                      {active ? t.selected : t.select}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Arena / Map Picker */}
            <div className="mt-3.5 rounded-xl border border-slate-800 bg-[#080f1d] p-3">
              <div className="mb-2 flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider text-cyan-300">
                <MapPin className="h-3.5 w-3.5" />
                Arena ({ALL_MAPS.length})
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  data-testid="map-random"
                  onClick={() => onSelectMap('random')}
                  className={`flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-xs font-bold transition cursor-pointer ${
                    selectedMap === 'random'
                      ? 'border-amber-400 bg-amber-400 text-slate-950'
                      : 'border-slate-700/80 bg-slate-900 text-amber-200 hover:border-amber-400'
                  }`}
                >
                  <Dices className="h-4 w-4" />
                  {t.randomArena}
                </button>
                {ALL_MAPS.map((m) => {
                  const activeMap = selectedMap === m.theme;
                  return (
                    <button
                      key={m.theme}
                      type="button"
                      data-testid={`map-btn-${m.theme}`}
                      onClick={() => onSelectMap(m.theme)}
                      className={`min-h-[38px] rounded-lg border px-3 py-1.5 font-mono text-xs font-semibold transition cursor-pointer ${
                        activeMap
                          ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                          : 'border-slate-700/80 bg-slate-900 text-slate-100 hover:border-slate-500'
                      }`}
                    >
                      {getMapName(t, m.theme)}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right: Live In-Game Preview + Fighter Name Underneath + Pokémon Stat Radar */}
          <aside className="flex shrink-0 flex-col justify-between border-t border-slate-800 bg-[#070e1b] p-3.5 md:w-[348px] md:overflow-y-auto md:border-l md:border-t-0">
            <div>
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold uppercase tracking-wider text-amber-300">
                  Live-Vorschau
                </span>
                <span className="font-mono text-[11px] uppercase tracking-wider text-slate-300">
                  {activeFighter.dimension === '2d' ? '2D Stil' : '3D Stil'} · {getFightStyleLabel(t, activeFighter.fightStyle)}
                </span>
              </div>

              <div
                className="relative mt-1.5 overflow-hidden rounded-xl border bg-[#091224]"
                style={{
                  borderColor: `${activeAccentHex}55`,
                  backgroundImage: `radial-gradient(circle at 50% 42%, ${activeAccentHex}24 0%, #091224 68%)`,
                }}
              >
                <ShopPreview3D
                  archetype={previewArch}
                  loadout={isVersus ? { shield: 'none', skin: 'classic' } : loadout}
                  poseMode={poseMode}
                  className="h-44 w-full sm:h-48"
                />
              </div>

              {/* Selected Fighter Name Cleanly Beneath Preview */}
              <div
                data-testid="selected-fighter-name"
                className="mt-2 flex items-center justify-center gap-2 rounded-lg border border-slate-800 bg-[#0d172a] px-3 py-2"
              >
                <span
                  className="h-3.5 w-3.5 shrink-0 rounded-full border border-white/60"
                  style={{ backgroundColor: activeColorHex, boxShadow: `0 0 8px ${activeAccentHex}` }}
                />
                <span className="font-display text-lg font-extrabold tracking-wide text-white">
                  {activeFighter.name}
                </span>
                <span className="font-mono text-xs uppercase text-slate-300">
                  · {getWeaponLabel(t, activeFighter.weapon)}
                </span>
              </div>

              {/* Interactive Animation Switcher */}
              <div className="mt-2 grid grid-cols-5 gap-1">
                {([
                  ['idle', 'Idle'],
                  ['run', 'Lauf'],
                  ['light1', 'Schlag'],
                  ['heavy', 'Schwer'],
                  ['special', 'Special'],
                ] as const).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setPoseMode(mode)}
                    className={`min-h-[38px] rounded-md border py-1.5 font-mono text-xs font-bold transition cursor-pointer ${
                      poseMode === mode
                        ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                        : 'border-slate-700/80 bg-slate-900 text-slate-200 hover:border-slate-500 hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* Fighter Ability + Weakness + Classic Pokémon-style Circular Stat Radar */}
              <div className="mt-2 rounded-lg border border-slate-800 bg-[#0d172a] px-3 py-2.5">
                <div className="font-mono text-xs font-semibold text-cyan-300">
                  <Sparkles className="mr-1 inline h-3.5 w-3.5" />
                  {getAbilityLabel(t, activeFighter.ability)}
                </div>
                <div className="mt-1 font-mono text-xs text-rose-300">
                  {getWeaknessLabel(t, activeFighter.weaknessKey)}
                </div>
                {activeFighter.canSeeHitboxes && (
                  <div className="mt-1.5 flex items-center gap-1.5 rounded border border-lime-400/40 bg-lime-950/40 px-2 py-1 font-mono text-[11px] font-bold text-lime-300">
                    <Eye className="h-3.5 w-3.5 shrink-0" />
                    <span>{t.opticBoxVision}</span>
                  </div>
                )}

                <FighterStatRadar profile={activeProfile} accentHex={activeAccentHex} />
              </div>
            </div>

            {/* Active Temporary Shield & Store Link */}
            <div className="mt-2.5 flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-[#0d172a] px-3 py-2.5">
              <div className="min-w-0 font-mono text-xs text-slate-200">
                <div className="flex items-center gap-1.5 truncate">
                  <Shield className="h-4 w-4 shrink-0" style={{ color: hexCss(activeShield.rimColor) }} />
                  <span className="font-bold text-white">{getShieldLabel(loadout.shield, language)}</span>
                </div>
                <div className="mt-0.5 text-[11px] text-slate-400">
                  {activeShield.maxShieldHp > 0
                    ? `Temp. Schild · ${activeShield.maxShieldHp} HP / Runde`
                    : 'Upgrades & Schilde im Shop'}
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenShop}
                className="flex shrink-0 items-center gap-1.5 rounded-lg border border-amber-400/60 bg-amber-950/40 px-3 py-2 font-mono text-xs font-bold uppercase text-amber-200 hover:bg-amber-900/50 cursor-pointer"
              >
                <ShoppingBag className="h-3.5 w-3.5" />
                Shop
              </button>
            </div>
          </aside>
        </div>

        {/* Footer: Selected Fighter + Opponent (NO tier strength labels) + Fight CTA */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-800 bg-slate-950/80 px-3.5 py-3 sm:px-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex min-w-0 items-center gap-2">
              <span
                className="h-3.5 w-3.5 shrink-0 rounded-full border border-white/50"
                style={{ backgroundColor: hexCss(enemy.accentColor) }}
              />
              <div className="min-w-0">
                <div className="truncate text-xs font-mono uppercase text-slate-300">
                  {t.map}: {selectedMap === 'random' ? t.randomArena : getMapName(t, pendingOpponent.theme)}
                </div>
                <div className="flex flex-wrap items-center gap-1.5 font-display text-sm font-bold text-white sm:text-base">
                  <span>{p1Fighter.name}</span>
                  <span className="font-mono text-xs font-bold text-slate-400">VS</span>
                  <span>{enemy.name}</span>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onRerollOpponent}
              title={t.randomEnemy}
              className="flex min-h-[46px] min-w-[46px] shrink-0 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-slate-100 hover:border-cyan-400 hover:text-white cursor-pointer"
            >
              <Shuffle className="h-5 w-5" />
            </button>
          </div>

          <button
            type="button"
            data-start="true"
            onClick={onFight}
            className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-7 py-3 font-display text-lg font-black uppercase tracking-wider text-slate-950 shadow-lg hover:bg-amber-300 sm:min-h-[48px] sm:w-auto sm:text-base cursor-pointer"
          >
            <Swords className="h-5 w-5" />
            {isVersus ? '1v1 STARTEN' : t.fight}
          </button>
        </div>
      </div>
    </div>
  );
}
