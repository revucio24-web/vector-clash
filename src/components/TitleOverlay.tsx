import { useState } from 'react';
import { ChevronDown, Globe, HelpCircle, Map, Play, ShoppingBag, Timer, Trophy } from 'lucide-react';
import {
  isRtlLanguage,
  LANGUAGE_LABELS,
  LANGUAGE_LIST,
  LANGUAGE_NAMES,
  LanguageCode,
  Translations,
} from '../game/i18n';
import { PlayerProgress } from '../game/sim/progression';
import { InstallPwaButton } from './InstallPwaButton';

interface TitleOverlayProps {
  t: Translations;
  language: LanguageCode;
  progress: PlayerProgress;
  rewardBadge?: number;
  onChangeLanguage: (lang: LanguageCode) => void;
  onPlay: () => void;
  onOpenCampaign: () => void;
  onOpenSpeedrun: () => void;
  onOpenShop: () => void;
  onStartTutorial: () => void;
}

export function TitleOverlay({
  t,
  language,
  progress,
  rewardBadge = 0,
  onChangeLanguage,
  onPlay,
  onOpenCampaign,
  onOpenSpeedrun,
  onOpenShop,
  onStartTutorial,
}: TitleOverlayProps) {
  const [langOpen, setLangOpen] = useState(false);
  const isRtl = isRtlLanguage(language);

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-4 md:p-6">
      {/* Top Bar: Normal-Mode Wins + 9-Language Dropdown */}
      <div dir={isRtl ? 'rtl' : 'ltr'} className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 rounded-lg bg-[#0b1322]/75 px-3 py-1.5 text-xs font-mono text-white">
          <Trophy className="h-3.5 w-3.5 text-amber-300" />
          <span className="font-bold">
            {progress.quickWins} {t.wins}
          </span>
        </div>

        <div className="pointer-events-auto relative flex items-center gap-1.5">
          <InstallPwaButton language={language} />
          <div className="relative">
            <button
              type="button"
              onClick={() => setLangOpen((o) => !o)}
              aria-label="Language"
              className="flex items-center gap-1.5 rounded-lg border border-white/25 bg-[#0b1322]/90 px-2.5 py-1.5 font-mono text-[11px] font-bold text-white hover:border-amber-400 cursor-pointer"
            >
              <Globe className="h-3.5 w-3.5 text-amber-300" />
              {LANGUAGE_LABELS[language]}
              <ChevronDown className="h-3 w-3 text-slate-300" />
            </button>
            {langOpen && (
              <div
                className={`absolute ${isRtl ? 'left-0' : 'right-0'} mt-1.5 grid w-44 grid-cols-1 gap-0.5 rounded-xl border border-slate-700 bg-[#0b1322] p-1.5 shadow-2xl`}
              >
                {LANGUAGE_LIST.map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => {
                      onChangeLanguage(code);
                      setLangOpen(false);
                    }}
                    className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                      language === code
                        ? 'bg-amber-400 text-slate-950'
                        : 'text-slate-200 hover:bg-slate-800'
                    }`}
                  >
                    <span>{LANGUAGE_NAMES[code]}</span>
                    <span className="font-mono text-[10px] opacity-75">{LANGUAGE_LABELS[code]}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Upper calm negative-space lockup */}
      <div className="absolute inset-x-0 top-12 flex flex-col items-center px-4 text-center md:top-14">
        <svg
          viewBox="0 0 640 108"
          className="w-[285px] sm:w-[410px] md:w-[480px] drop-shadow-[0_6px_22px_rgba(0,0,0,0.45)]"
          aria-label="Vector Clash"
        >
          <defs>
            <linearGradient id="vcOrange" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#fff3c4" />
              <stop offset="55%" stopColor="#ff9f2e" />
              <stop offset="100%" stopColor="#f24e00" />
            </linearGradient>
            <linearGradient id="vcCyan" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#e0f2fe" />
              <stop offset="50%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#00e5ff" />
            </linearGradient>
          </defs>
          <path d="M84 18 L556 18 L538 24 L66 24 Z" fill="url(#vcOrange)" opacity="0.94" />
          <text
            x="320"
            y="74"
            textAnchor="middle"
            fontFamily="Oxanium, sans-serif"
            fontWeight="800"
            fontSize="58"
            letterSpacing="4"
            fill="#0b1322"
            stroke="#0b1322"
            strokeWidth="12"
            strokeLinejoin="round"
          >
            VECTOR CLASH
          </text>
          <text
            x="320"
            y="74"
            textAnchor="middle"
            fontFamily="Oxanium, sans-serif"
            fontWeight="800"
            fontSize="58"
            letterSpacing="4"
          >
            <tspan fill="url(#vcOrange)">VECTOR</tspan>
            <tspan fill="url(#vcCyan)"> CLASH</tspan>
          </text>
          <path d="M108 88 L570 88 L556 93 L94 93 Z" fill="url(#vcCyan)" opacity="0.9" />
        </svg>

        <div className="pointer-events-auto mt-4 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            data-start="true"
            onClick={onPlay}
            className="flex items-center gap-2 rounded-xl bg-amber-400 px-7 py-3 font-display text-base font-extrabold uppercase tracking-wider text-slate-950 shadow-[0_8px_28px_rgba(251,191,36,0.48)] transition hover:bg-amber-300 cursor-pointer"
          >
            <Play className="h-5 w-5 fill-slate-950" />
            {t.play}
          </button>

          <button
            type="button"
            onClick={onOpenShop}
            className="relative flex items-center gap-1.5 rounded-xl border border-amber-400/60 bg-[#0b1322]/90 px-4 py-3 font-display text-xs font-bold uppercase tracking-wider text-amber-200 transition hover:border-amber-300 hover:text-white cursor-pointer"
          >
            <ShoppingBag className="h-4 w-4 text-amber-300" />
            Shop
            {rewardBadge > 0 && (
              <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-rose-500 px-1 font-mono text-[10px] font-bold text-white shadow">
                {rewardBadge}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenCampaign}
            className="flex items-center gap-1.5 rounded-xl border border-cyan-400/60 bg-[#0b1322]/90 px-4 py-3 font-display text-xs font-bold uppercase tracking-wider text-cyan-200 transition hover:border-cyan-300 hover:text-white cursor-pointer"
          >
            <Map className="h-4 w-4 text-cyan-300" />
            {t.campaign}
          </button>

          <button
            type="button"
            onClick={onOpenSpeedrun}
            className="flex items-center gap-1.5 rounded-xl border border-amber-400/60 bg-[#0b1322]/90 px-4 py-3 font-display text-xs font-bold uppercase tracking-wider text-amber-200 transition hover:border-amber-300 hover:text-white cursor-pointer"
          >
            <Timer className="h-4 w-4 text-amber-300" />
            Speedrun
          </button>

          <button
            type="button"
            onClick={onStartTutorial}
            className="flex items-center gap-1.5 rounded-xl border border-white/25 bg-[#0b1322]/85 px-4 py-3 font-display text-xs font-bold uppercase tracking-wider text-slate-200 transition hover:border-white/60 cursor-pointer"
          >
            <HelpCircle className="h-4 w-4 text-amber-300" />
            {t.tutorial}
          </button>
        </div>
      </div>
    </div>
  );
}
