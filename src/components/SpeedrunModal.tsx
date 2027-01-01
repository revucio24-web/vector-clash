import { useState } from 'react';
import { Award, Flame, Play, Timer, X } from 'lucide-react';
import { PlayerProgress } from '../game/sim/progression';

interface SpeedrunModalProps {
  isOpen: boolean;
  onClose: () => void;
  onStartSpeedrun: (durationSeconds: number) => void;
  progress: PlayerProgress;
}

const PRESET_OPTIONS = [
  { label: '30 Sek', minutes: 0.5, seconds: 30 },
  { label: '1 Min', minutes: 1, seconds: 60 },
  { label: '2 Min', minutes: 2, seconds: 120 },
  { label: '3 Min', minutes: 3, seconds: 180 },
  { label: '5 Min', minutes: 5, seconds: 300 },
];

export function SpeedrunModal({ isOpen, onClose, onStartSpeedrun, progress }: SpeedrunModalProps) {
  const [selectedSeconds, setSelectedSeconds] = useState<number>(60);
  const [customMinutesInput, setCustomMinutesInput] = useState<string>('1.5');
  const [isCustom, setIsCustom] = useState<boolean>(false);

  if (!isOpen) return null;

  const currentSeconds = isCustom
    ? Math.max(15, Math.min(600, Math.round((parseFloat(customMinutesInput) || 1) * 60)))
    : selectedSeconds;

  const handleCustomChange = (val: string) => {
    // Sanitize input: allow digits and at most one decimal dot/comma, max 4 characters
    const clean = val.replace(',', '.').replace(/[^0-9.]/g, '');
    const parts = clean.split('.');
    let formatted = parts[0].slice(0, 2);
    if (parts.length > 1) {
      formatted += '.' + parts[1].slice(0, 2);
    }
    setCustomMinutesInput(formatted);
    setIsCustom(true);
  };

  const handleSelectPreset = (sec: number) => {
    setSelectedSeconds(sec);
    setIsCustom(false);
  };

  const bestScore = progress.speedrunBest?.[currentSeconds] ?? 0;
  const allBestValues = Object.values(progress.speedrunBest ?? {}).filter((v) => typeof v === 'number' && v > 0);
  const overallBest = allBestValues.length > 0 ? Math.max(...allBestValues) : 0;

  const handleLaunch = () => {
    onStartSpeedrun(currentSeconds);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
      <div className="relative w-full max-w-md rounded-2xl border border-amber-400/40 bg-[#0d1627] p-6 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-400/10 text-amber-400">
              <Timer className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold tracking-wide text-white">SPEEDRUN MODUS</h2>
              <p className="text-xs text-slate-400">Punktejagd gegen die ablaufende Zeit</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="mt-5 space-y-4">
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Rundendauer wählen
            </label>
            <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-5">
              {PRESET_OPTIONS.map((opt) => {
                const active = !isCustom && selectedSeconds === opt.seconds;
                const presetBest = progress.speedrunBest?.[opt.seconds] ?? 0;
                return (
                  <button
                    key={opt.seconds}
                    type="button"
                    onClick={() => handleSelectPreset(opt.seconds)}
                    className={`flex min-h-[54px] flex-col items-center justify-center rounded-xl py-2.5 font-display text-sm font-bold transition cursor-pointer ${
                      active
                        ? 'border-2 border-amber-400 bg-amber-400/20 text-amber-300 shadow-sm'
                        : 'border border-slate-700/70 bg-slate-900/75 text-slate-100 hover:border-slate-500 hover:bg-slate-800'
                    }`}
                  >
                    <span>{opt.label}</span>
                    <span className={`mt-0.5 font-mono text-xs ${presetBest > 0 ? 'text-amber-300' : 'text-slate-400'}`}>
                      {presetBest > 0 ? `★ ${presetBest}` : '–'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Custom Time */}
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <span className="block text-xs font-medium text-slate-300">Eigene Zeit (Minuten)</span>
                <span className="text-[11px] text-slate-500">Z.B. 0.5, 1.5 oder 4</span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  inputMode="decimal"
                  value={customMinutesInput}
                  onChange={(e) => handleCustomChange(e.target.value)}
                  onFocus={() => setIsCustom(true)}
                  className={`w-20 rounded-lg border px-2.5 py-1.5 text-center font-mono text-sm font-bold text-white transition focus:outline-none ${
                    isCustom
                      ? 'border-amber-400 bg-amber-400/10'
                      : 'border-slate-700 bg-slate-900'
                  }`}
                  placeholder="1.0"
                />
                <span className="text-xs font-semibold text-slate-400">Min</span>
              </div>
            </div>
          </div>

          {/* Info Banner */}
          <div className="rounded-xl border border-cyan-500/20 bg-cyan-950/20 p-3 text-xs text-cyan-200/90 leading-relaxed">
            <div className="flex items-center gap-1.5 font-semibold text-cyan-300 mb-1">
              <Flame className="h-4 w-4" /> Nahtloser Non-Stop Kampf
            </div>
            Gegner respawnen direkt nach einem K.O. oder Ring-Out auf der Plattform. Schaffe eine möglichst lange K.O.-Serie, bevor der Timer abläuft!
          </div>

          {/* High Score Record Display */}
          <div className="rounded-xl border border-amber-400/30 bg-amber-950/25 px-4 py-2.5 text-xs text-amber-200 space-y-1">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Award className="h-4 w-4 text-amber-400" />
                <span>Dein Rekord ({Math.round(currentSeconds)}s):</span>
              </div>
              <span className="font-mono text-sm font-bold text-amber-300">
                {bestScore} KOs
              </span>
            </div>
            {overallBest > 0 && (
              <div className="flex items-center justify-between border-t border-amber-400/15 pt-1 text-[11px] text-amber-200/75">
                <span>Bester Speedrun insgesamt:</span>
                <span className="font-mono font-bold text-amber-200">{overallBest} KOs</span>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="mt-6 flex items-center justify-end gap-3 border-t border-slate-800 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[46px] rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-300 transition hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            Abbrechen
          </button>
            <button
              type="button"
              onClick={handleLaunch}
              className="flex min-h-[52px] items-center gap-2 rounded-xl bg-amber-400 px-6 py-3 font-display text-base font-black uppercase tracking-wider text-slate-950 shadow-[0_4px_20px_rgba(251,191,36,0.35)] transition hover:bg-amber-300 cursor-pointer"
            >
              <Play className="h-5 w-5 fill-slate-950" />
              Starten ({Math.round(currentSeconds)}s)
            </button>
        </div>
      </div>
    </div>
  );
}
