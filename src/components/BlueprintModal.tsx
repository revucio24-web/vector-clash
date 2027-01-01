import { useState } from 'react';
import { Check, Copy, X } from 'lucide-react';
import { GODOT_BLUEPRINTS } from '../data/godotBlueprints';
import { UNREAL_BLUEPRINTS } from '../data/unrealBlueprints';

type EngineId = 'godot' | 'unreal';

interface BlueprintModalProps {
  open: boolean;
  onClose: () => void;
}

export function BlueprintModal({ open, onClose }: BlueprintModalProps) {
  const [engine, setEngine] = useState<EngineId>('unreal');
  const [activeId, setActiveId] = useState<string>(UNREAL_BLUEPRINTS[0].id);
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const list = engine === 'unreal' ? UNREAL_BLUEPRINTS : GODOT_BLUEPRINTS;
  const active = list.find((s) => s.id === activeId) ?? list[0];

  const handleEngineSwitch = (next: EngineId) => {
    setEngine(next);
    setActiveId(next === 'unreal' ? UNREAL_BLUEPRINTS[0].id : GODOT_BLUEPRINTS[0].id);
    setCopied(false);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(active.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Engine Spezifikationen"
    >
      <div className="flex max-h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-slate-700 bg-[#0b1322] text-slate-100 shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-6 py-4">
          <div className="flex flex-wrap items-center gap-4">
            <h2 className="font-display text-lg font-bold tracking-wide text-white">
              Engine-Blueprints
            </h2>
            <div className="flex rounded-lg border border-slate-700 bg-slate-900 p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => handleEngineSwitch('unreal')}
                className={`rounded-md px-3 py-1.5 transition cursor-pointer ${
                  engine === 'unreal'
                    ? 'bg-cyan-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Unreal Engine 5
              </button>
              <button
                type="button"
                onClick={() => handleEngineSwitch('godot')}
                className={`rounded-md px-3 py-1.5 transition cursor-pointer ${
                  engine === 'godot'
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Godot 4 &amp; Blender
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Schließen"
            className="rounded-lg border border-slate-700 bg-slate-900 p-2 text-slate-300 hover:border-slate-500 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Section Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-slate-800 bg-slate-900/60 px-6 py-3">
          {list.map((sec) => {
            const isActive = sec.id === active.id;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => {
                  setActiveId(sec.id);
                  setCopied(false);
                }}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  isActive
                    ? 'bg-slate-200 text-slate-950'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white'
                }`}
              >
                {sec.label}
              </button>
            );
          })}
        </div>

        {/* Active Meta */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 px-6 py-3 text-xs">
          <div>
            <div className="font-mono font-semibold text-cyan-300">{active.filename}</div>
            <div className="mt-0.5 text-slate-300">{active.summary}</div>
          </div>
          <button
            type="button"
            onClick={handleCopy}
            className="flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 font-semibold text-slate-200 hover:border-slate-500 cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                Kopiert
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Kopieren
              </>
            )}
          </button>
        </div>

        {/* Code */}
        <div className="flex-1 overflow-auto bg-[#060b14] p-6">
          <pre className="font-mono text-xs leading-relaxed text-slate-200 whitespace-pre">
            {active.code}
          </pre>
        </div>
      </div>
    </div>
  );
}
