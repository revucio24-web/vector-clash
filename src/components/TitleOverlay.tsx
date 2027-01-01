import { useState } from 'react';
import { ChevronDown, Globe, HelpCircle, LogOut, Map, Play, ShoppingBag, Timer, Trophy, Users } from 'lucide-react';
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
  onOpenVersus: () => void;
  onOpenCampaign: () => void;
  onOpenSpeedrun: () => void;
  onOpenShop: () => void;
  onStartTutorial: () => void;
  onExitGame: () => void;
}

export function TitleOverlay({
  t,
  language,
  progress,
  rewardBadge = 0,
  onChangeLanguage,
  onPlay,
  onOpenVersus,
  onOpenCampaign,
  onOpenSpeedrun,
  onOpenShop,
  onStartTutorial,
  onExitGame,
}: TitleOverlayProps) {
  const [langOpen, setLangOpen] = useState(false);
  const isRtl = isRtlLanguage(language);

  return (
    <div
      className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-5 md:p-6"
      style={{
        paddingTop: 'max(0.75rem, env(safe-area-inset-top))',
        paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))',
        paddingLeft: 'max(0.75rem, env(safe-area-inset-left))',
        paddingRight: 'max(0.75rem, env(safe-area-inset-right))',
      }}
    >
      {/* Top Bar: Normal-Mode Wins + PWA Install + 9-Language Dropdown */}
      <div dir={isRtl ? 'rtl' : 'ltr'} className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-h-[44px] items-center gap-2 rounded-xl border border-white/20 bg-[#0b1322]/90 px-4 py-2 text-sm font-mono text-white shadow-lg sm:text-base">
          <Trophy className="h-4 w-4 text-amber-300 sm:h-5 sm:w-5" />
          <span className="font-bold">
            {progress.quickWins} {t.wins}
          </span>
        </div>

        <div className="pointer-events-auto relative flex items-center gap-2">
          <InstallPwaButton language={language} />
          <div className="relative">
            <button
              type="button"
              onClick={() => setLangOpen((o) => !o)}
              aria-label="Language"
              className="flex min-h-[44px] items-center gap-1.5 rounded-xl border border-white/25 bg-[#0b1322]/92 px-3.5 py-2 font-mono text-sm font-bold text-white shadow-lg hover:border-amber-400 cursor-pointer"
            >
              <Globe className="h-4 w-4 text-amber-300" />
              {LANGUAGE_LABELS[language]}
              <ChevronDown className="h-4 w-4 text-slate-300" />
            </button>
            {langOpen && (
              <div
                className={`absolute ${isRtl ? 'left-0' : 'right-0'} z-40 mt-2 grid w-56 grid-cols-1 gap-1 rounded-xl border border-slate-700 bg-[#0b1322] p-2 shadow-2xl`}
              >
                {LANGUAGE_LIST.map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => {
                      onChangeLanguage(code);
                      setLangOpen(false);
                    }}
                    className={`flex min-h-[44px] items-center justify-between rounded-lg px-3.5 py-2 text-sm font-semibold transition cursor-pointer ${
                      language === code
                        ? 'bg-amber-400 text-slate-950'
                        : 'text-slate-100 hover:bg-slate-800'
                    }`}
                  >
                    <span>{LANGUAGE_NAMES[code]}</span>
                    <span className="font-mono text-xs opacity-85">{LANGUAGE_LABELS[code]}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <button
            type="button"
            data-testid="title-exit-game"
            onClick={onExitGame}
            title="Spiel beenden"
            aria-label="Spiel beenden"
            className="flex min-h-[44px] items-center gap-1.5 rounded-xl border border-rose-500/60 bg-rose-950/80 px-3.5 py-2 font-display text-sm font-bold text-rose-100 shadow-lg transition hover:border-rose-400 hover:bg-rose-900/90 cursor-pointer"
          >
            <LogOut className="h-4 w-4 text-rose-300" />
            <span className="hidden sm:inline">Beenden</span>
          </button>
        </div>
      </div>

      {/* Upper Title Lockup + Clear Hierarchical Mobile Action Menu */}
      <div className="pointer-events-none flex flex-1 flex-col items-center justify-start pt-3 text-center sm:pt-6 [@media(max-height:500px)]:pt-1">
        <svg
          viewBox="0 0 640 108"
          className="w-[min(92vw,370px)] sm:w-[440px] md:w-[500px] [@media(max-height:500px)]:w-[240px] drop-shadow-[0_6px_22px_rgba(0,0,0,0.55)]"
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

        <div className="pointer-events-auto mt-4 flex w-full max-w-[390px] flex-col items-center gap-3 px-1 sm:mt-5 sm:w-auto sm:max-w-none sm:flex-row sm:flex-wrap sm:justify-center [@media(max-height:500px)]:mt-2 [@media(max-height:500px)]:w-auto [@media(max-height:500px)]:max-w-none [@media(max-height:500px)]:flex-row [@media(max-height:500px)]:flex-wrap [@media(max-height:500px)]:justify-center">
          {/* Primary Hero CTA: Bold & Prominent */}
          <button
            type="button"
            data-start="true"
            onClick={onPlay}
            className="flex min-h-[58px] w-full items-center justify-center gap-2.5 rounded-2xl bg-amber-400 px-8 py-3.5 font-display text-xl font-black uppercase tracking-wider text-slate-950 shadow-[0_8px_28px_rgba(251,191,36,0.52)] transition hover:bg-amber-300 active:scale-[0.98] sm:min-h-[52px] sm:w-auto sm:text-lg [@media(max-height:500px)]:min-h-[46px] [@media(max-height:500px)]:w-auto [@media(max-height:500px)]:px-6 [@media(max-height:500px)]:py-2.5 [@media(max-height:500px)]:text-base cursor-pointer"
          >
            <Play className="h-6 w-6 fill-slate-950 sm:h-5 sm:w-5" />
            {t.play}
          </button>

          {/* Secondary Modes: Clean 2x2 Grid on Mobile with Clear 15px Labels */}
          <div className="grid w-full grid-cols-2 gap-2.5 sm:flex sm:w-auto sm:flex-wrap sm:justify-center [@media(max-height:500px)]:flex [@media(max-height:500px)]:w-auto [@media(max-height:500px)]:flex-wrap [@media(max-height:500px)]:justify-center">
            <button
              type="button"
              onClick={onOpenCampaign}
              className="flex min-h-[52px] items-center justify-center gap-2 rounded-xl border border-cyan-400/70 bg-[#0b1322]/94 px-4 py-3 font-display text-[15px] font-bold uppercase tracking-wide text-cyan-100 shadow-lg transition hover:border-cyan-300 hover:text-white active:scale-[0.98] [@media(max-height:500px)]:min-h-[44px] [@media(max-height:500px)]:px-3.5 [@media(max-height:500px)]:py-2 [@media(max-height:500px)]:text-sm cursor-pointer"
            >
              <Map className="h-4 w-4 shrink-0 text-cyan-300" />
              <span>{t.campaign}</span>
            </button>

            <button
              type="button"
              data-testid="open-versus-btn"
              onClick={onOpenVersus}
              className="flex min-h-[52px] items-center justify-center gap-2 rounded-xl border border-emerald-400/70 bg-[#0b1322]/94 px-4 py-3 font-display text-[15px] font-bold uppercase tracking-wide text-emerald-100 shadow-lg transition hover:border-emerald-300 hover:text-white active:scale-[0.98] [@media(max-height:500px)]:min-h-[44px] [@media(max-height:500px)]:px-3.5 [@media(max-height:500px)]:py-2 [@media(max-height:500px)]:text-sm cursor-pointer"
            >
              <Users className="h-4 w-4 shrink-0 text-emerald-300" />
              <span>1v1 Lokal</span>
            </button>

            <button
              type="button"
              onClick={onOpenSpeedrun}
              className="flex min-h-[52px] items-center justify-center gap-2 rounded-xl border border-amber-400/70 bg-[#0b1322]/94 px-4 py-3 font-display text-[15px] font-bold uppercase tracking-wide text-amber-100 shadow-lg transition hover:border-amber-300 hover:text-white active:scale-[0.98] [@media(max-height:500px)]:min-h-[44px] [@media(max-height:500px)]:px-3.5 [@media(max-height:500px)]:py-2 [@media(max-height:500px)]:text-sm cursor-pointer"
            >
              <Timer className="h-4 w-4 shrink-0 text-amber-300" />
              <span>Speedrun</span>
            </button>

            <button
              type="button"
              onClick={onOpenShop}
              className="relative flex min-h-[52px] items-center justify-center gap-2 rounded-xl border border-amber-400/70 bg-[#0b1322]/94 px-4 py-3 font-display text-[15px] font-bold uppercase tracking-wide text-amber-100 shadow-lg transition hover:border-amber-300 hover:text-white active:scale-[0.98] [@media(max-height:500px)]:min-h-[44px] [@media(max-height:500px)]:px-3.5 [@media(max-height:500px)]:py-2 [@media(max-height:500px)]:text-sm cursor-pointer"
            >
              <ShoppingBag className="h-4 w-4 shrink-0 text-amber-300" />
              <span>Shop</span>
              {rewardBadge > 0 && (
                <span className="absolute -right-1.5 -top-1.5 flex h-6 min-w-[24px] items-center justify-center rounded-full bg-rose-500 px-1.5 font-mono text-xs font-extrabold text-white shadow">
                  {rewardBadge}
                </span>
              )}
            </button>

            {/* Compact Tertiary Utility Pill: Tutorial */}
            <button
              type="button"
              onClick={onStartTutorial}
              className="col-span-2 mx-auto flex min-h-[42px] w-auto min-w-[164px] items-center justify-center gap-2 rounded-full border border-white/30 bg-[#0b1322]/88 px-5 py-2 font-display text-sm font-bold uppercase tracking-wider text-slate-100 shadow-md transition hover:border-white/60 active:scale-[0.98] sm:col-span-1 sm:mx-0 sm:min-h-[52px] sm:min-w-0 sm:rounded-xl sm:px-4 sm:text-[15px] [@media(max-height:500px)]:col-span-1 [@media(max-height:500px)]:mx-0 [@media(max-height:500px)]:min-h-[44px] [@media(max-height:500px)]:min-w-0 [@media(max-height:500px)]:rounded-xl [@media(max-height:500px)]:px-3.5 [@media(max-height:500px)]:text-sm cursor-pointer"
            >
              <HelpCircle className="h-4 w-4 shrink-0 text-amber-300" />
              <span>{t.tutorial}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
