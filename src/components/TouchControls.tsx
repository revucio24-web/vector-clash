import { useEffect, useRef, useState } from 'react';
import {
  ArrowUp,
  Crown,
  Flame,
  Footprints,
  Hand,
  Shield,
  Sparkles,
  Swords,
  Zap,
} from 'lucide-react';
import { Translations } from '../game/i18n';
import { TouchAction } from '../game/three/GameViewport';

interface TouchControlsProps {
  t: Translations;
  meter: number;
  canSlide: boolean;
  canDash: boolean;
  specialCd?: number;
  specialMaxCd?: number;
  onHold: (action: TouchAction, down: boolean) => void;
  onPress: (action: TouchAction) => void;
  onAxis: (x: number, y: number) => void;
}

const STICK_RADIUS = 44;

export function TouchControls({
  t,
  meter,
  canSlide,
  canDash,
  specialCd = 0,
  specialMaxCd = 64,
  onHold,
  onPress,
  onAxis,
}: TouchControlsProps) {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knob, setKnob] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [stickActive, setStickActive] = useState(false);

  const updateStick = (clientX: number, clientY: number) => {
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
    setKnob({ x: dx, y: dy });
    onAxis(dx / STICK_RADIUS, dy / STICK_RADIUS);
  };

  const resetStick = () => {
    pointerIdRef.current = null;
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

  const holdProps = (action: TouchAction) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      onHold(action, true);
    },
    onPointerUp: (e: React.PointerEvent) => {
      e.preventDefault();
      onHold(action, false);
    },
    onPointerCancel: () => onHold(action, false),
    onLostPointerCapture: () => onHold(action, false),
  });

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

  // PUBG Mobile-inspired smoky translucent circular buttons (no backdrop-blur over WebGL)
  const roundBtn =
    'touch-none select-none flex flex-col items-center justify-center rounded-full font-display font-bold uppercase tracking-wide transition-transform duration-75 active:scale-90';
  const smokyGlass =
    'border-2 border-white/40 bg-slate-900/40 text-white/95 shadow-[inset_0_1.5px_4px_rgba(255,255,255,0.22),0_4px_14px_rgba(0,0,0,0.38)] active:bg-white/28 active:border-white/80';
  const disabledGlass =
    'border-2 border-white/15 bg-slate-950/28 text-white/35 cursor-not-allowed';

  const specialCooling = specialCd > 0;
  const specialReady = meter >= 25 && !specialCooling;
  const specialCdPct = specialCooling ? Math.min(100, Math.round((specialCd / Math.max(1, specialMaxCd)) * 100)) : 0;
  const finisherReady = meter >= 50;

  return (
    <div
      data-testid="touch-controls"
      className="pointer-events-none fixed inset-x-0 bottom-3 z-30 flex items-end justify-between px-3 sm:bottom-6 sm:px-7"
    >
      {/* Left Side: Translucent PUBG Virtual Joystick + Round Slide Button */}
      <div className="pointer-events-auto relative flex items-end gap-2.5 sm:gap-3.5">
        <div
          ref={baseRef}
          data-testid="virtual-joystick"
          onPointerDown={(e) => {
            e.preventDefault();
            pointerIdRef.current = e.pointerId;
            e.currentTarget.setPointerCapture(e.pointerId);
            setStickActive(true);
            updateStick(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (pointerIdRef.current !== e.pointerId) return;
            e.preventDefault();
            updateStick(e.clientX, e.clientY);
          }}
          onPointerUp={(e) => {
            if (pointerIdRef.current !== e.pointerId) return;
            e.preventDefault();
            resetStick();
          }}
          onPointerCancel={resetStick}
          onLostPointerCapture={resetStick}
          className={`relative flex h-[108px] w-[108px] touch-none select-none items-center justify-center rounded-full border-2 shadow-[inset_0_2px_8px_rgba(255,255,255,0.16),0_6px_18px_rgba(0,0,0,0.34)] transition-colors sm:h-[132px] sm:w-[132px] ${
            stickActive
              ? 'border-white/65 bg-slate-900/46'
              : 'border-white/30 bg-slate-900/30'
          }`}
        >
          {/* Inner reticle ring */}
          <div className="pointer-events-none absolute inset-3.5 rounded-full border border-white/15 sm:inset-4" />
          <span className="pointer-events-none absolute top-1.5 text-[8px] font-bold text-white/45 sm:top-2">▲</span>
          <span className="pointer-events-none absolute bottom-1.5 text-[8px] font-bold text-white/45 sm:bottom-2">▼</span>
          <span className="pointer-events-none absolute left-1.5 text-[8px] font-bold text-white/45 sm:left-2">◀</span>
          <span className="pointer-events-none absolute right-1.5 text-[8px] font-bold text-white/45 sm:right-2">▶</span>

          {/* Translucent smoky-white thumb disc */}
          <div
            className={`pointer-events-none h-11 w-11 rounded-full border-2 shadow-[inset_0_1px_4px_rgba(255,255,255,0.45),0_3px_10px_rgba(0,0,0,0.35)] transition-transform duration-75 sm:h-12 sm:w-12 ${
              stickActive
                ? 'border-white/90 bg-white/45'
                : 'border-white/55 bg-white/25'
            }`}
            style={{
              transform: `translate3d(${knob.x}px, ${knob.y}px, 0)`,
            }}
          />
        </div>

        {/* Slide + Grab (Aufheben) tucked cleanly above joystick on portrait mobile with zero overlap */}
        <button
          type="button"
          data-testid="touch-slide"
          disabled={!canSlide}
          {...(canSlide ? pressProps('slide') : {})}
          className={`${roundBtn} absolute left-0 bottom-[118px] h-[52px] w-[52px] sm:static sm:h-[58px] sm:w-[58px] ${
            canSlide ? smokyGlass : disabledGlass
          }`}
        >
          <Footprints className="h-3.5 w-3.5 sm:h-[18px] sm:w-[18px]" />
          <span className="mt-0.5 text-[7px] tracking-tight leading-none sm:text-[8.5px]">{t.slide}</span>
        </button>

        <button
          type="button"
          data-testid="touch-grab"
          {...pressProps('grab')}
          className={`${roundBtn} absolute left-[58px] bottom-[118px] h-[52px] w-[52px] sm:static sm:h-[58px] sm:w-[58px] border-2 border-cyan-300/60 bg-slate-900/42 text-cyan-100 shadow-[inset_0_1.5px_4px_rgba(165,243,252,0.24),0_4px_14px_rgba(0,0,0,0.38)] active:bg-cyan-400/30 active:border-cyan-200`}
        >
          <Hand className="h-3.5 w-3.5 sm:h-[18px] sm:w-[18px]" />
          <span className="mt-0.5 text-[7px] tracking-tight leading-none sm:text-[8.5px]">{t.grab}</span>
        </button>
      </div>

      {/* Right Side: Ergonomic PUBG Mobile Circular Combat Cluster */}
      <div className="pointer-events-auto relative h-[206px] w-[222px] sm:h-[238px] sm:w-[274px]">
        {/* Super / Finisher: Radiant translucent golden orb (top arc when meter >= 50) */}
        {finisherReady && (
          <button
            type="button"
            data-testid="touch-finisher"
            {...pressProps('finisher')}
            className={`${roundBtn} absolute right-[76px] bottom-[152px] h-[52px] w-[52px] sm:right-[92px] sm:bottom-[176px] sm:h-[62px] sm:w-[62px] border-2 border-amber-200/90 bg-amber-400/36 text-amber-50 shadow-[inset_0_1.5px_6px_rgba(255,251,235,0.45),0_0_20px_rgba(251,191,36,0.45)] active:bg-amber-300/60 animate-pulse`}
          >
            <Crown className="h-4 w-4 sm:h-5 sm:w-5" />
            <span className="mt-0.5 text-[8px] leading-none sm:text-[8.5px]">{t.finisher}</span>
          </button>
        )}

        {/* Dash: Outer upper-left translucent circle */}
        <button
          type="button"
          data-testid="touch-dash"
          disabled={!canDash}
          {...(canDash ? pressProps('dash') : {})}
          className={`${roundBtn} absolute right-[144px] bottom-[78px] h-[48px] w-[48px] sm:right-[178px] sm:bottom-[90px] sm:h-[58px] sm:w-[58px] ${
            canDash ? smokyGlass : disabledGlass
          }`}
        >
          <Zap className="h-3.5 w-3.5 sm:h-[18px] sm:w-[18px]" />
          <span className="mt-0.5 text-[8px] leading-none sm:text-[8.5px]">{t.dash}</span>
        </button>

        {/* Block / Shield: Outer lower-left translucent circle */}
        <button
          type="button"
          data-testid="touch-block"
          {...holdProps('block')}
          className={`${roundBtn} absolute right-[158px] bottom-[10px] h-[48px] w-[48px] sm:right-[196px] sm:bottom-[14px] sm:h-[58px] sm:w-[58px] ${smokyGlass}`}
        >
          <Shield className="h-3.5 w-3.5 sm:h-[18px] sm:w-[18px]" />
          <span className="mt-0.5 text-[8px] leading-none sm:text-[8.5px]">{t.block}</span>
        </button>

        {/* Special: Soft golden yet clearly translucent PUBG glass orb with cooldown sweep */}
        <button
          type="button"
          data-testid="touch-special"
          {...pressProps('special')}
          className={`${roundBtn} overflow-hidden absolute right-[76px] bottom-[78px] h-[58px] w-[58px] sm:right-[94px] sm:bottom-[94px] sm:h-[70px] sm:w-[70px] border-2 ${
            specialReady
              ? 'border-amber-300/80 bg-amber-400/26 text-amber-100 shadow-[inset_0_1.5px_6px_rgba(254,240,138,0.34),0_4px_18px_rgba(245,158,11,0.28)] active:bg-amber-300/48'
              : 'border-amber-200/35 bg-amber-500/14 text-amber-100/65 shadow-[inset_0_1px_3px_rgba(254,240,138,0.16),0_4px_12px_rgba(0,0,0,0.3)] active:bg-amber-400/28'
          }`}
        >
          {specialCooling && (
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 bg-slate-950/60"
              style={{ height: `${specialCdPct}%` }}
            />
          )}
          <Sparkles className="relative z-10 h-4 w-4 sm:h-[22px] sm:w-[22px]" />
          <span className="relative z-10 mt-0.5 text-[8.5px] leading-none sm:text-[9px]">
            {specialCooling ? `${(specialCd / 60).toFixed(1)}s` : t.special}
          </span>
        </button>

        {/* Jump: Always clearly labeled "Sprung" (never "Fliegen") */}
        <button
          type="button"
          data-testid="touch-jump"
          {...jumpHoldProps}
          className={`${roundBtn} absolute right-[6px] bottom-[96px] h-[56px] w-[56px] sm:right-[8px] sm:bottom-[114px] sm:h-[66px] sm:w-[66px] ${smokyGlass}`}
        >
          <ArrowUp className="h-4 w-4 sm:h-[22px] sm:w-[22px]" />
          <span className="mt-0.5 text-[8px] leading-none sm:text-[8.5px]">{t.jump}</span>
        </button>

        {/* Heavy / Kick: Directly left of the big Attack button */}
        <button
          type="button"
          data-testid="touch-heavy"
          {...pressProps('heavy')}
          className={`${roundBtn} absolute right-[92px] bottom-[6px] h-[56px] w-[56px] sm:right-[112px] sm:bottom-[10px] sm:h-[68px] sm:w-[68px] ${smokyGlass}`}
        >
          <Flame className="h-4 w-4 sm:h-[22px] sm:w-[22px]" />
          <span className="mt-0.5 text-[8.5px] leading-none sm:text-[9px]">{t.kick}</span>
        </button>

        {/* Primary Attack (HUGE chunky PUBG Fire/Attack button for fast thumb taps!) */}
        <button
          type="button"
          data-testid="touch-attack"
          {...pressProps('light')}
          className={`${roundBtn} absolute right-0 bottom-0 h-[80px] w-[80px] sm:h-[96px] sm:w-[96px] border-[2.5px] border-white/60 bg-slate-900/48 text-white shadow-[inset_0_2px_7px_rgba(255,255,255,0.28),0_8px_24px_rgba(0,0,0,0.44)] active:bg-white/32 active:border-white`}
        >
          <div className="pointer-events-none absolute inset-1.5 rounded-full border border-white/20" />
          <Swords className="h-6 w-6 sm:h-8 sm:w-8 drop-shadow" />
          <span className="mt-0.5 text-[9.5px] font-extrabold leading-none tracking-wider sm:text-[10px]">
            {t.punch}
          </span>
        </button>
      </div>
    </div>
  );
}
