import { useEffect, useRef, useState } from 'react';
import {
  ArrowUp,
  Crown,
  Flame,
  Footprints,
  Hand,
  Send,
  Shield,
  Sparkles,
  Swords,
  Zap,
} from 'lucide-react';
import { LanguageCode, Translations } from '../game/i18n';
import { TouchAction } from '../game/three/GameViewport';

const THROW_LABELS: Partial<Record<LanguageCode, string>> = {
  de: 'Werfen',
  en: 'Throw',
  ar: 'رمي',
  es: 'Lanzar',
  fr: 'Lancer',
  it: 'Lancia',
  pt: 'Lançar',
  tr: 'Fırlat',
  ru: 'Бросок',
};

interface TouchControlsProps {
  t: Translations;
  language?: LanguageCode;
  meter: number;
  canSlide: boolean;
  canDash: boolean;
  specialCd?: number;
  specialMaxCd?: number;
  holdingPropCount?: number;
  nearProp?: boolean;
  onHold: (action: TouchAction, down: boolean) => void;
  onPress: (action: TouchAction) => void;
  onAxis: (x: number, y: number) => void;
}

const STICK_RADIUS = 46;

export function TouchControls({
  t,
  language = 'de',
  meter,
  canSlide,
  canDash,
  specialCd = 0,
  specialMaxCd = 64,
  holdingPropCount = 0,
  nearProp = false,
  onHold,
  onPress,
  onAxis,
}: TouchControlsProps) {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const stickYRef = useRef(0);
  const lastTapDirRef = useRef<{ dir: -1 | 0 | 1; time: number }>({ dir: 0, time: 0 });
  const [knob, setKnob] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [stickActive, setStickActive] = useState(false);
  const [stickDown, setStickDown] = useState(false);
  const [blockPressed, setBlockPressed] = useState(false);

  const updateStick = (clientX: number, clientY: number, isDownEvent = false) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > STICK_RADIUS) {
      dx = (dx / dist) * STICK_RADIUS;
      dy = (dy / dist) * STICK_RADIUS;
    }
    const nx = dx / STICK_RADIUS;
    const ny = dy / STICK_RADIUS;
    stickYRef.current = ny;
    setStickDown(ny > 0.42);
    setKnob({ x: dx, y: dy });
    onAxis(nx, ny);

    // Intuitive double-tap left/right gesture on joystick triggers Dash cleanly
    if (isDownEvent && canDash && Math.abs(nx) > 0.45) {
      const dir: -1 | 1 = nx > 0 ? 1 : -1;
      const now = performance.now();
      if (lastTapDirRef.current.dir === dir && now - lastTapDirRef.current.time < 260) {
        onPress('dash');
        lastTapDirRef.current = { dir: 0, time: 0 };
      } else {
        lastTapDirRef.current = { dir, time: now };
      }
    }
  };

  const resetStick = () => {
    pointerIdRef.current = null;
    stickYRef.current = 0;
    setStickActive(false);
    setStickDown(false);
    setKnob({ x: 0, y: 0 });
    onAxis(0, 0);
  };

  useEffect(() => {
    return () => {
      onAxis(0, 0);
      onHold('jump', false);
      onHold('block', false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const blockHoldProps = {
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      setBlockPressed(true);
      onHold('block', true);
    },
    onPointerUp: (e: React.PointerEvent) => {
      e.preventDefault();
      setBlockPressed(false);
      onHold('block', false);
    },
    onPointerCancel: () => {
      setBlockPressed(false);
      onHold('block', false);
    },
    onLostPointerCapture: () => {
      setBlockPressed(false);
      onHold('block', false);
    },
  };

  const jumpHoldProps = {
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      onPress('jump');
      onHold('jump', true);
    },
    onPointerUp: (e: React.PointerEvent) => {
      e.preventDefault();
      onHold('jump', false);
    },
    onPointerCancel: () => onHold('jump', false),
    onLostPointerCapture: () => onHold('jump', false),
  };

  const pressProps = (action: TouchAction) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      onPress(action);
    },
  });

  // Streamlined, high-contrast circular controls — fewer buttons, bigger touch zones, zero clutter!
  const roundBtn =
    'touch-none select-none flex flex-col items-center justify-center rounded-full font-display font-bold uppercase tracking-tight transition-transform duration-75 active:scale-90';
  const smokyGlass =
    'border-2 border-white/60 bg-slate-950/64 text-white shadow-[inset_0_1.5px_4px_rgba(255,255,255,0.22),0_5px_16px_rgba(0,0,0,0.5)] active:bg-white/30 active:border-white';
  const labelShadow = 'drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]';

  const specialCooling = specialCd > 0;
  const finisherReady = meter >= 50;
  const specialReady = meter >= 25 && !specialCooling;
  const powerOrbActive = finisherReady || specialReady;
  const specialCdPct = specialCooling ? Math.min(100, Math.round((specialCd / Math.max(1, specialMaxCd)) * 100)) : 0;

  const holdingProp = holdingPropCount > 0;
  const showPropButton = holdingProp || nearProp;
  const throwLabel = THROW_LABELS[language] ?? 'Throw';

  // Smart single Dodge button: Slide when holding stick down (or if fighter only slides), Dash otherwise!
  const showDodgeButton = canDash || canSlide;
  const dodgeIsSlide = canSlide && (stickDown || !canDash);

  return (
    <div
      data-testid="touch-controls"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex items-end justify-between px-3 pb-3 sm:px-7 sm:pb-6"
      style={{
        paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))',
        paddingLeft: 'max(0.75rem, env(safe-area-inset-left))',
        paddingRight: 'max(0.75rem, env(safe-area-inset-right))',
      }}
    >
      {/* Left Thumb Zone: Compact Analog Joystick + High-Contrast Contextual Carry/Throw Pill */}
      <div className="pointer-events-auto relative flex items-end gap-3">
        <div
          ref={baseRef}
          data-testid="virtual-joystick"
          onPointerDown={(e) => {
            e.preventDefault();
            pointerIdRef.current = e.pointerId;
            e.currentTarget.setPointerCapture(e.pointerId);
            setStickActive(true);
            updateStick(e.clientX, e.clientY, true);
          }}
          onPointerMove={(e) => {
            if (pointerIdRef.current !== e.pointerId) return;
            e.preventDefault();
            updateStick(e.clientX, e.clientY, false);
          }}
          onPointerUp={(e) => {
            if (pointerIdRef.current !== e.pointerId) return;
            e.preventDefault();
            resetStick();
          }}
          onPointerCancel={resetStick}
          onLostPointerCapture={resetStick}
          className={`relative flex h-[112px] w-[112px] touch-none select-none items-center justify-center rounded-full border-2 shadow-[inset_0_2px_8px_rgba(255,255,255,0.2),0_6px_20px_rgba(0,0,0,0.48)] transition-colors sm:h-[132px] sm:w-[132px] [@media(max-height:460px)]:h-[104px] [@media(max-height:460px)]:w-[104px] ${
            stickActive
              ? 'border-white/85 bg-slate-950/72'
              : 'border-white/50 bg-slate-950/55'
          }`}
        >
          <div className="pointer-events-none absolute inset-3.5 rounded-full border border-white/25 sm:inset-4" />
          <span className="pointer-events-none absolute top-1.5 text-xs font-bold text-white/75 sm:top-2">▲</span>
          <span className="pointer-events-none absolute bottom-1.5 text-xs font-bold text-white/75 sm:bottom-2">▼</span>
          <span className="pointer-events-none absolute left-1.5 text-xs font-bold text-white/75 sm:left-2">◀</span>
          <span className="pointer-events-none absolute right-1.5 text-xs font-bold text-white/75 sm:right-2">▶</span>

          <div
            className={`pointer-events-none h-11 w-11 rounded-full border-2 shadow-[inset_0_1px_4px_rgba(255,255,255,0.5),0_3px_10px_rgba(0,0,0,0.45)] transition-transform duration-75 sm:h-13 sm:w-13 ${
              stickActive
                ? 'border-white bg-white/60'
                : 'border-white/75 bg-white/36'
            }`}
            style={{
              transform: `translate3d(${knob.x}px, ${knob.y}px, 0)`,
            }}
          />
        </div>

        {/* Contextual Carry/Throw Button — crisp readable 14px pill shown ONLY when near or holding an item */}
        {showPropButton && (
          <button
            type="button"
            data-testid="touch-grab"
            {...pressProps('grab')}
            className={`touch-none select-none absolute left-0 bottom-[122px] flex min-h-[50px] items-center gap-2 rounded-full border-2 px-4 py-2 font-display text-sm font-black uppercase tracking-wide shadow-xl transition-transform duration-75 active:scale-90 sm:static sm:min-h-[54px] sm:px-5 [@media(max-height:460px)]:bottom-[112px] ${
              holdingProp
                ? 'border-amber-200 bg-amber-400 text-slate-950 shadow-[0_0_22px_rgba(251,191,36,0.72)]'
                : 'border-cyan-200 bg-cyan-400 text-slate-950 shadow-[0_0_20px_rgba(34,211,238,0.65)]'
            }`}
          >
            {holdingProp ? <Send className="h-4 w-4 shrink-0" /> : <Hand className="h-4 w-4 shrink-0" />}
            <span>{holdingProp ? `${throwLabel} (${holdingPropCount}×)` : t.grab}</span>
          </button>
        )}
      </div>

      {/* Right Thumb Zone: Hierarchical Pro-Fighter Layout (Big Primary Attack, Medium Core Moves, Compact-Readable Utilities — NO blurry shrink scaling!) */}
      <div className="pointer-events-auto relative h-[182px] w-[228px] sm:h-[222px] sm:w-[274px] [@media(max-height:460px)]:h-[168px] [@media(max-height:460px)]:w-[224px]">
        {/* Compact Utility: Smart Dodge (Dash / Slide when Joystick Down) */}
        {showDodgeButton && (
          <button
            type="button"
            data-testid="touch-dodge"
            onPointerDown={(e) => {
              e.preventDefault();
              onPress(dodgeIsSlide ? 'slide' : 'dash');
            }}
            className={`${roundBtn} absolute right-[168px] bottom-[72px] h-[56px] w-[56px] sm:right-[202px] sm:bottom-[90px] sm:h-[64px] sm:w-[64px] ${smokyGlass}`}
          >
            {dodgeIsSlide ? (
              <Footprints className="h-4 w-4 sm:h-5 sm:w-5" />
            ) : (
              <Zap className="h-4 w-4 sm:h-5 sm:w-5" />
            )}
            <span className={`mt-0.5 text-[11px] font-extrabold leading-none sm:text-xs ${labelShadow}`}>
              {dodgeIsSlide ? t.slide : t.dash}
            </span>
          </button>
        )}

        {/* Compact Utility: Block / Shield */}
        <button
          type="button"
          data-testid="touch-block"
          {...blockHoldProps}
          className={`${roundBtn} absolute right-[168px] bottom-[4px] h-[58px] w-[58px] sm:right-[204px] sm:bottom-[8px] sm:h-[66px] sm:w-[66px] ${
            blockPressed
              ? 'border-2 border-cyan-200 bg-cyan-500/65 text-cyan-50 shadow-[0_0_20px_rgba(56,189,248,0.7)] scale-95'
              : smokyGlass
          }`}
        >
          <Shield className="h-4 w-4 sm:h-5 sm:w-5" />
          <span className={`mt-0.5 text-[11px] font-extrabold leading-none sm:text-xs ${labelShadow}`}>{t.block}</span>
        </button>

        {/* Medium-Large Power Orb: Special (25%+) / Super Finisher (50%+) */}
        <button
          type="button"
          data-testid="touch-special"
          disabled={!powerOrbActive && !specialCooling}
          onPointerDown={(e) => {
            e.preventDefault();
            if (finisherReady) onPress('finisher');
            else if (specialReady) onPress('special');
          }}
          className={`${roundBtn} overflow-hidden absolute right-[86px] bottom-[88px] h-[68px] w-[68px] sm:right-[104px] sm:bottom-[104px] sm:h-[78px] sm:w-[78px] border-2 ${
            finisherReady
              ? 'border-amber-200 bg-amber-500/70 text-amber-50 shadow-[inset_0_1.5px_6px_rgba(255,251,235,0.5),0_0_24px_rgba(251,191,36,0.72)] animate-pulse'
              : specialReady
                ? 'border-cyan-200 bg-cyan-500/50 text-cyan-50 shadow-[inset_0_1.5px_6px_rgba(165,243,252,0.4),0_4px_18px_rgba(34,211,238,0.45)]'
                : 'border-white/30 bg-slate-950/60 text-slate-300/75 cursor-not-allowed'
          }`}
        >
          {specialCooling && !finisherReady && (
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 bg-slate-950/75"
              style={{ height: `${specialCdPct}%` }}
            />
          )}
          {finisherReady ? (
            <Crown className="relative z-10 h-5 w-5 sm:h-6 sm:w-6" />
          ) : (
            <Sparkles className="relative z-10 h-5 w-5 sm:h-5 sm:w-5" />
          )}
          <span className={`relative z-10 mt-0.5 text-[11px] font-extrabold leading-none sm:text-xs ${labelShadow}`}>
            {finisherReady ? t.finisher : specialCooling ? `${(specialCd / 60).toFixed(1)}s` : t.special}
          </span>
        </button>

        {/* Medium Core Action: Jump */}
        <button
          type="button"
          data-testid="touch-jump"
          {...jumpHoldProps}
          className={`${roundBtn} absolute right-[4px] bottom-[98px] h-[66px] w-[66px] sm:right-[6px] sm:bottom-[116px] sm:h-[74px] sm:w-[74px] ${smokyGlass}`}
        >
          <ArrowUp className="h-5 w-5 sm:h-6 sm:w-6" />
          <span className={`mt-0.5 text-xs font-extrabold leading-none sm:text-[13px] ${labelShadow}`}>{t.jump}</span>
        </button>

        {/* Medium Core Action: Heavy / Kick */}
        <button
          type="button"
          data-testid="touch-heavy"
          {...pressProps('heavy')}
          className={`${roundBtn} absolute right-[94px] bottom-[4px] h-[68px] w-[68px] sm:right-[114px] sm:bottom-[8px] sm:h-[76px] sm:w-[76px] ${smokyGlass}`}
        >
          <Flame className="h-5 w-5 sm:h-6 sm:w-6" />
          <span className={`mt-0.5 text-xs font-extrabold leading-none sm:text-[13px] ${labelShadow}`}>{t.kick}</span>
        </button>

        {/* Hero Primary Anchor: Big Bottom-Right Attack Button */}
        <button
          type="button"
          data-testid="touch-attack"
          {...pressProps('light')}
          className={`${roundBtn} absolute right-0 bottom-0 h-[86px] w-[86px] sm:h-[98px] sm:w-[98px] border-[2.5px] border-amber-200 bg-slate-950/78 text-white shadow-[inset_0_2px_7px_rgba(255,255,255,0.32),0_8px_24px_rgba(0,0,0,0.6)] active:bg-amber-400/40 active:border-amber-200`}
        >
          <div className="pointer-events-none absolute inset-1.5 rounded-full border border-white/30" />
          <Swords className="h-7 w-7 sm:h-8 sm:w-8 drop-shadow" />
          <span className={`mt-0.5 text-xs font-black leading-none tracking-wide sm:text-sm ${labelShadow}`}>
            {t.punch}
          </span>
        </button>
      </div>
    </div>
  );
}
