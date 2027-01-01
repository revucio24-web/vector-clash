import { ArrowRight, Eye, X } from 'lucide-react';
import { Translations } from '../game/i18n';

interface QuickTutorialProps {
  step: number;
  t: Translations;
  isRtl?: boolean;
  onNext: () => void;
  onSkip: () => void;
}

export function QuickTutorial({ step, t, isRtl = false, onNext, onSkip }: QuickTutorialProps) {
  const steps = [
    { title: t.tutMoveTitle, desc: t.tutMoveDesc },
    { title: t.tutJumpTitle, desc: t.tutJumpDesc },
    { title: t.tutSlideTitle, desc: t.tutSlideDesc },
    { title: t.tutAttackTitle, desc: t.tutAttackDesc },
  ];
  const current = steps[Math.min(step, steps.length - 1)];
  const isLast = step >= steps.length - 1;

  return (
    <div className="pointer-events-none fixed inset-x-0 top-28 z-30 flex justify-center px-3 md:top-32">
      <div dir={isRtl ? 'rtl' : 'ltr'} className="pointer-events-auto flex w-full max-w-lg items-center justify-between gap-3 rounded-xl border border-amber-300/60 bg-[#0b1322]/95 px-4 py-3.5 text-slate-100 shadow-2xl">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-display text-base font-bold text-amber-300">
              {current.title}
            </span>
            <span className="font-mono text-xs text-slate-300">
              {step + 1}/{steps.length}
            </span>
          </div>
          <div className="mt-1 text-sm text-slate-100">{current.desc}</div>
          {isLast && (
            <div className="mt-1.5 flex items-center gap-1.5 font-mono text-xs font-semibold text-emerald-300">
              <Eye className="h-3.5 w-3.5 shrink-0" />
              <span>{t.universalBoxVision}</span>
            </div>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onSkip}
            aria-label={t.skip}
            className="rounded-lg border border-slate-700 bg-slate-900 p-2.5 text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onNext}
            className="flex min-h-[40px] items-center gap-1 rounded-lg bg-amber-400 px-4 py-2 font-display text-xs font-extrabold uppercase text-slate-950 hover:bg-amber-300 cursor-pointer"
          >
            {isLast ? t.tutDone : t.next}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
