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
  const specialCdPct = specialCooling ? Math.min(100, Math.round((specialCd / Math.max(1, specialMaxCd)) * 100)) : 0;

  const holdingProp = holdingPropCount > 0;
  const throwLabel = THROW_LABELS[language] ?? 'Throw';

  return (
    <div
      data-testid="touch-controls"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex items-end justify-between px-2.5 pb-2.5 sm:px-6 sm:pb-5"
      style={{
        paddingBottom: 'max(0.65rem, env(safe-area-inset-bottom))',
        paddingLeft: 'max(0.65rem, env(safe-area-inset-left))',
        paddingRight: 'max(0.65rem, env(safe-area-inset-right))',
      }}
    >
      {/* Left Thumb Zone: Analog Joystick + Dedicated Carry/Throw + Dedicated Slide Button */}
      <div className="pointer-events-auto relative flex items-end gap-2.5">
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
          className={`relative flex h-[108px] w-[108px] touch-none select-none items-center justify-center rounded-full border-2 shadow-[inset_0_2px_8px_rgba(255,255,255,0.2),0_6px_20px_rgba(0,0,0,0.48)] transition-colors sm:h-[128px] sm:w-[128px] [@media(max-height:460px)]:h-[98px] [@media(max-height:460px)]:w-[98px] ${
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
            className={`pointer-events-none h-11 w-11 rounded-full border-2 shadow-[inset_0_1px_4px_rgba(255,255,255,0.5),0_3px_10px_rgba(0,0,0,0.45)] transition-transform duration-75 sm:h-12 sm:w-12 ${
              stickActive
                ? 'border-white bg-white/60'
                : 'border-white/75 bg-white/36'
            }`}
            style={{
              transform: `translate3d(${knob.x}px, ${knob.y}px, 0)`,
            }}
          />
        </div>

        {/* Dedicated Carry/Throw Button — always accessible above joystick, glows brightly when near/holding a prop */}
        <button
          type="button"
          data-testid="touch-grab"
          {...pressProps('grab')}
          className={`touch-none select-none absolute left-0 bottom-[118px] flex min-h-[44px] items-center gap-1.5 rounded-full border-2 px-3.5 py-1.5 font-display text-xs font-black uppercase tracking-wide shadow-xl transition-transform duration-75 active:scale-90 sm:bottom-[138px] sm:min-h-[48px] sm:px-4 sm:text-sm [@media(max-height:460px)]:bottom-[106px] ${
            holdingProp
              ? 'border-amber-200 bg-amber-400 text-slate-950 shadow-[0_0_22px_rgba(251,191,36,0.75)]'
              : nearProp
                ? 'border-cyan-200 bg-cyan-400 text-slate-950 shadow-[0_0_20px_rgba(34,211,238,0.68)]'
                : 'border-white/45 bg-slate-950/65 text-slate-100'
          }`}
        >
          {holdingProp ? <Send className="h-4 w-4 shrink-0" /> : <Hand className="h-4 w-4 shrink-0" />}
          <span>{holdingProp ? `${throwLabel} (${holdingPropCount}×)` : t.grab}</span>
        </button>

        {/* Dedicated Slide Button: positioned cleanly diagonally above/beside joystick so 360px phones never overlap Block */}
        {canSlide && (
          <button
            type="button"
            data-testid="touch-slide"
            {...pressProps('slide')}
            className={`${roundBtn} absolute left-[106px] bottom-[92px] h-[54px] w-[54px] sm:static sm:h-[64px] sm:w-[64px] [@media(max-height:460px)]:bottom-[82px] ${smokyGlass}`}
          >
            <Footprints className="h-4 w-4 sm:h-5 sm:w-5" />
            <span className={`mt-0.5 text-[11px] font-extrabold leading-none sm:text-xs ${labelShadow}`}>
              {t.slide}
            </span>
          </button>
        )}
      </div>

      {/* Right Thumb Zone: Every Combat Move Has Its Own Distinct, Readable Button */}
      <div className="pointer-events-auto relative h-[204px] w-[228px] sm:h-[240px] sm:w-[276px] [@media(max-height:460px)]:h-[186px] [@media(max-height:460px)]:w-[224px]">
        {/* Dedicated Dash Button (Space) */}
        {canDash && (
          <button
            type="button"
            data-testid="touch-dash"
            {...pressProps('dash')}
            className={`${roundBtn} absolute right-[168px] bottom-[72px] h-[56px] w-[56px] sm:right-[202px] sm:bottom-[88px] sm:h-[64px] sm:w-[64px] ${smokyGlass}`}
          >
            <Zap className="h-4 w-4 sm:h-5 sm:w-5" />
            <span className={`mt-0.5 text-[11px] font-extrabold leading-none sm:text-xs ${labelShadow}`}>
              {t.dash}
            </span>
          </button>
        )}

        {/* Dedicated Block / Parry Button (Q) */}
        <button
          type="button"
          data-testid="touch-block"
          {...blockHoldProps}
          className={`${roundBtn} absolute right-[168px] bottom-[4px] h-[58px] w-[58px] sm:right-[204px] sm:bottom-[6px] sm:h-[66px] sm:w-[66px] ${
            blockPressed
              ? 'border-2 border-cyan-200 bg-cyan-500/65 text-cyan-50 shadow-[0_0_20px_rgba(56,189,248,0.7)] scale-95'
              : smokyGlass
          }`}
        >
          <Shield className="h-4 w-4 sm:h-5 sm:w-5" />
          <span className={`mt-0.5 text-[11px] font-extrabold leading-none sm:text-xs ${labelShadow}`}>{t.block}</span>
        </button>

        {/* Dedicated Super / Finisher Button (T) — glows gold when 50%+ Meter */}
        <button
          type="button"
          data-testid="touch-finisher"
          disabled={!finisherReady}
          onPointerDown={(e) => {
            e.preventDefault();
            if (finisherReady) onPress('finisher');
          }}
          className={`${roundBtn} absolute right-[88px] bottom-[148px] h-[54px] w-[54px] sm:right-[108px] sm:bottom-[172px] sm:h-[64px] sm:w-[64px] border-2 [@media(max-height:460px)]:bottom-[134px] ${
            finisherReady
              ? 'border-amber-200 bg-amber-500/75 text-amber-50 shadow-[0_0_22px_rgba(251,191,36,0.75)] animate-pulse'
              : 'border-white/28 bg-slate-950/55 text-slate-300/65 cursor-not-allowed'
          }`}
        >
          <Crown className="h-4 w-4 sm:h-5 sm:w-5" />
          <span className={`mt-0.5 text-[10.5px] font-extrabold leading-none sm:text-xs ${labelShadow}`}>
            {t.finisher}
          </span>
        </button>

        {/* Dedicated Special / Uppercut Button (R) — always playable! Special at 25%+, Rising Uppercut below 25% */}
        <button
          type="button"
          data-testid="touch-special"
          onPointerDown={(e) => {
            e.preventDefault();
            onPress('special');
          }}
          className={`${roundBtn} overflow-hidden absolute right-[88px] bottom-[78px] h-[64px] w-[64px] sm:right-[106px] sm:bottom-[92px] sm:h-[74px] sm:w-[74px] border-2 ${
            specialReady
              ? 'border-cyan-200 bg-cyan-500/55 text-cyan-50 shadow-[inset_0_1.5px_6px_rgba(165,243,252,0.4),0_4px_18px_rgba(34,211,238,0.48)]'
              : smokyGlass
          }`}
        >
          {specialCooling && (
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 bg-slate-950/70"
              style={{ height: `${specialCdPct}%` }}
            />
          )}
          <Sparkles className="relative z-10 h-5 w-5" />
          <span className={`relative z-10 mt-0.5 text-[11px] font-extrabold leading-none sm:text-xs ${labelShadow}`}>
            {specialCooling ? `${(specialCd / 60).toFixed(1)}s` : t.special}
          </span>
        </button>

        {/* Dedicated Jump Button (W) */}
        <button
          type="button"
          data-testid="touch-jump"
          {...jumpHoldProps}
          className={`${roundBtn} absolute right-[4px] bottom-[96px] h-[64px] w-[64px] sm:right-[6px] sm:bottom-[112px] sm:h-[72px] sm:w-[72px] ${smokyGlass}`}
        >
          <ArrowUp className="h-5 w-5 sm:h-6 sm:w-6" />
          <span className={`mt-0.5 text-xs font-extrabold leading-none sm:text-[13px] ${labelShadow}`}>{t.jump}</span>
        </button>

        {/* Dedicated Kick Button (G) */}
        <button
          type="button"
          data-testid="touch-heavy"
          {...pressProps('heavy')}
          className={`${roundBtn} absolute right-[92px] bottom-[4px] h-[66px] w-[66px] sm:right-[112px] sm:bottom-[6px] sm:h-[74px] sm:w-[74px] ${smokyGlass}`}
        >
          <Flame className="h-5 w-5 sm:h-6 sm:w-6" />
          <span className={`mt-0.5 text-xs font-extrabold leading-none sm:text-[13px] ${labelShadow}`}>{t.kick}</span>
        </button>

        {/* Dedicated Punch / Attack Button (F) */}
        <button
          type="button"
          data-testid="touch-attack"
          {...pressProps('light')}
          className={`${roundBtn} absolute right-0 bottom-0 h-[84px] w-[84px] sm:h-[96px] sm:w-[96px] border-[2.5px] border-amber-200 bg-slate-950/78 text-white shadow-[inset_0_2px_7px_rgba(255,255,255,0.32),0_8px_24px_rgba(0,0,0,0.6)] active:bg-amber-400/40 active:border-amber-200`}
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
