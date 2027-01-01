/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { QuickTutorial } from './components/QuickTutorial';
import type { ShopTab } from './components/ShopModal';
import { RewardSummary, StatusModal } from './components/StatusModal';
import { TitleOverlay } from './components/TitleOverlay';
import { TouchControls } from './components/TouchControls';

const CampaignModal = lazy(() =>
  import('./components/CampaignModal').then((m) => ({ default: m.CampaignModal })),
);
const CharacterSelectModal = lazy(() =>
  import('./components/CharacterSelectModal').then((m) => ({ default: m.CharacterSelectModal })),
);
const ShopModal = lazy(() =>
  import('./components/ShopModal').then((m) => ({ default: m.ShopModal })),
);
const SpeedrunModal = lazy(() =>
  import('./components/SpeedrunModal').then((m) => ({ default: m.SpeedrunModal })),
);
import { isRtlLanguage, LanguageCode, TRANSLATIONS } from './game/i18n';
import {
  createQuickMatchStage,
  getGauntletStage,
  pickNextRandomMap,
  TOTAL_CAMPAIGN_STAGES,
} from './game/sim/campaign';
import {
  applyMatchRewards,
  buyOrEquipShield,
  claimDailyReward,
  claimMilestone,
  computePlayerStatModifiers,
  countClaimableRewards,
  getPlayerLoadout,
  loadProgress,
  PlayerProgress,
  purchaseUpgrade,
  saveProgress,
  startGauntletRun,
} from './game/sim/progression';
import { getFighterMeta } from './game/sim/roster';
import {
  ArenaTheme,
  FighterArchetype,
  GameMode,
  GamePhase,
  HudSnapshot,
  ShieldKind,
  StageConfig,
  UpgradeLevels,
  VfxLevel,
} from './game/sim/types';
import { GameViewport, GameViewportHandle, MatchEndPayload } from './game/three/GameViewport';

const AUTOSTART =
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).get('autostart') === '1';

const TUTORIAL_DONE_KEY = 'vector_clash_tutorial_done';
const VFX_LEVEL_KEY = 'vector_clash_vfx_level';

function loadVfxLevel(): VfxLevel {
  try {
    const v = localStorage.getItem(VFX_LEVEL_KEY);
    if (v === 'high' || v === 'medium' || v === 'low') return v;
  } catch {
    // ignore storage errors
  }
  return 'high';
}

function detectCompactOrTouch(): boolean {
  if (typeof window === 'undefined') return false;
  if (new URLSearchParams(window.location.search).get('touch') === '1') return true;
  return (
    window.matchMedia('(pointer: coarse)').matches ||
    window.innerWidth <= 920 ||
    window.innerHeight <= 500
  );
}

export default function App() {
  const viewportRef = useRef<GameViewportHandle | null>(null);
  const [progress, setProgress] = useState<PlayerProgress>(() => loadProgress());
  const [phase, setPhase] = useState<GamePhase>(AUTOSTART ? 'playing' : 'title');
  const [selectedArchetype, setSelectedArchetype] = useState<FighterArchetype>(() => loadProgress().selectedArchetype);
  const [selectedP2Archetype, setSelectedP2Archetype] = useState<FighterArchetype>('stormblade');
  const [versusSelect, setVersusSelect] = useState(false);
  const [selectedStage, setSelectedStage] = useState<StageConfig>(() => {
    const p = loadProgress();
    return getGauntletStage(p.gauntlet.starter ?? p.selectedArchetype, p.gauntlet.currentStep, p.gauntlet.opponents);
  });
  const [selectedQuickMap, setSelectedQuickMap] = useState<'random' | ArenaTheme>('random');
  const [pendingQuick, setPendingQuick] = useState<StageConfig>(() =>
    createQuickMatchStage(loadProgress().selectedArchetype, loadProgress().quickWins, Math.random(), 'classic'),
  );
  const [snap, setSnap] = useState<HudSnapshot | null>(null);
  const [muted, setMuted] = useState(false);
  const [exited, setExited] = useState(false);
  const [vfxLevel, setVfxLevel] = useState<VfxLevel>(() => loadVfxLevel());
  const [touchEnabled, setTouchEnabled] = useState<boolean>(() => detectCompactOrTouch());
  const [campaignOpen, setCampaignOpen] = useState(false);
  const [speedrunOpen, setSpeedrunOpen] = useState(false);
  const [speedrunDuration, setSpeedrunDuration] = useState<number>(60);
  const [selectOpen, setSelectOpen] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [shopTab, setShopTab] = useState<ShopTab>('upgrades');
  const [tutorialStep, setTutorialStep] = useState<number | null>(null);
  const [lastReward, setLastReward] = useState<RewardSummary | null>(null);
  const [callout, setCallout] = useState<{ text: string; colorHex: string; seq: number } | null>(null);
  const calloutTimerRef = useRef<number | null>(null);

  const loadout = getPlayerLoadout(progress);
  const rewardBadge = countClaimableRewards(progress);
  const lang: LanguageCode = progress.language ?? 'de';

  const handleCallout = useCallback((text: string, colorHex: string) => {
    setCallout((prev) => ({ text, colorHex, seq: (prev?.seq ?? 0) + 1 }));
    if (calloutTimerRef.current) window.clearTimeout(calloutTimerRef.current);
    calloutTimerRef.current = window.setTimeout(() => setCallout(null), 1150);
  }, []);

  const handleChangeVfxLevel = useCallback((next: VfxLevel) => {
    setVfxLevel(next);
    viewportRef.current?.setVfxLevel(next);
    try {
      localStorage.setItem(VFX_LEVEL_KEY, next);
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleCycleVfxLevel = useCallback(() => {
    const next: VfxLevel = vfxLevel === 'high' ? 'medium' : vfxLevel === 'medium' ? 'low' : 'high';
    handleChangeVfxLevel(next);
  }, [vfxLevel, handleChangeVfxLevel]);

  const t = TRANSLATIONS[lang] ?? TRANSLATIONS.de;
  const isRtl = isRtlLanguage(lang);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dataset.lang = lang;
  }, [lang]);

  const launchStage = useCallback(
    (stage: StageConfig, mode: GameMode = 'quick', arch = selectedArchetype, showTutorial = false) => {
      setSelectedStage(stage);
      setLastReward(null);
      setCampaignOpen(false);
      setSpeedrunOpen(false);
      setSelectOpen(false);
      // Tutorial overlay only shows inside dedicated Tutorial/Training mode, never in normal fights
      if (showTutorial && mode === 'training') setTutorialStep(0);
      else setTutorialStep(null);

      const mods =
        mode === 'training'
          ? { attackMult: 1, defenseMult: 1, speedMult: 1, meterMult: 1.5, parryBonus: 0, reachMult: 1 }
          : mode === 'versus'
            ? { attackMult: 1, defenseMult: 1, speedMult: 1, meterMult: 1, parryBonus: 0, reachMult: 1 }
            : computePlayerStatModifiers(progress);
      viewportRef.current?.startMatch(
        mode,
        arch,
        stage,
        mods,
        mode === 'versus' ? undefined : progress.aiProfile,
        mode === 'versus' ? { shield: 'none', skin: 'classic' } : getPlayerLoadout(progress),
      );
    },
    [progress, selectedArchetype],
  );

  useEffect(() => {
    if (phase === 'title') {
      viewportRef.current?.previewFighter(
        selectedArchetype,
        pendingQuick.enemyArchetype,
        pendingQuick.theme,
        loadout,
      );
    }
  }, [phase, selectedArchetype, pendingQuick, loadout]);

  useEffect(() => {
    if (!AUTOSTART) return;
    const timer = window.setTimeout(() => {
      viewportRef.current?.startMatch(
        'quick',
        selectedArchetype,
        pendingQuick,
        computePlayerStatModifiers(progress),
        progress.aiProfile,
        getPlayerLoadout(progress),
      );
    }, 60);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const syncTouch = () => {
      if (detectCompactOrTouch()) setTouchEnabled(true);
    };
    window.addEventListener('resize', syncTouch);
    return () => window.removeEventListener('resize', syncTouch);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        if (shopOpen) { e.preventDefault(); setShopOpen(false); return; }
        if (campaignOpen) { e.preventDefault(); setCampaignOpen(false); return; }
        if (speedrunOpen) { e.preventDefault(); setSpeedrunOpen(false); return; }
        if (selectOpen) { e.preventDefault(); setSelectOpen(false); return; }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [shopOpen, campaignOpen, speedrunOpen, selectOpen]);

  const handleChangeLanguage = useCallback((nextLang: LanguageCode) => {
    setProgress((prev) => {
      const next = { ...prev, language: nextLang };
      saveProgress(next);
      return next;
    });
  }, []);

  const handleFinishTutorial = useCallback(() => {
    setTutorialStep(null);
    try {
      localStorage.setItem(TUTORIAL_DONE_KEY, '1');
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleOpenPlaySelect = useCallback(() => {
    setVersusSelect(false);
    setPendingQuick(
      createQuickMatchStage(
        selectedArchetype,
        progress.quickWins,
        Math.random(),
        'classic',
        selectedQuickMap === 'random' ? undefined : selectedQuickMap,
      ),
    );
    setSelectOpen(true);
  }, [selectedArchetype, progress.quickWins, selectedQuickMap]);

  const handleOpenVersusSelect = useCallback(() => {
    setVersusSelect(true);
    const p2Pick = selectedP2Archetype === selectedArchetype
      ? (selectedArchetype === 'stormblade' ? 'crimson' : 'stormblade')
      : selectedP2Archetype;
    setSelectedP2Archetype(p2Pick);
    setPendingQuick(
      createQuickMatchStage(
        selectedArchetype,
        progress.quickWins,
        Math.random(),
        'classic',
        selectedQuickMap === 'random' ? undefined : selectedQuickMap,
        p2Pick,
      ),
    );
    setSelectOpen(true);
  }, [selectedArchetype, selectedP2Archetype, progress.quickWins, selectedQuickMap]);

  const handleStartSpeedrun = useCallback(
    (durationSeconds: number) => {
      setSpeedrunDuration(durationSeconds);
      setSpeedrunOpen(false);
      setLastReward(null);
      setCampaignOpen(false);
      setSelectOpen(false);
      setTutorialStep(null);

      const speedrunStage: StageConfig = {
        id: 0,
        chapter: 0,
        chapterName: 'Speedrun Arena',
        title: 'Speedrun Arena',
        enemyArchetype: 'stormblade',
        theme: pickNextRandomMap().theme,
        gravityScale: 1.0,
        aiDifficulty: 0.5,
        enemyHp: 100,
        roundsToWin: 999,
        rewardXp: 160,
        rewardShards: 80,
        isBoss: false,
        description: 'Speedrun Mode',
      };
      setSelectedStage(speedrunStage);
      viewportRef.current?.startMatch(
        'speedrun',
        selectedArchetype,
        speedrunStage,
        computePlayerStatModifiers(progress),
        progress.aiProfile,
        getPlayerLoadout(progress),
        durationSeconds,
      );
    },
    [progress, selectedArchetype],
  );

  const handleMatchEnd = useCallback((payload: MatchEndPayload) => {
    if (payload.mode === 'training' || payload.mode === 'versus') {
      setLastReward(null);
      return;
    }
    if (payload.mode === 'speedrun') {
      const koCount = payload.speedrunKOCount ?? 0;
      const duration = payload.speedrunDurationSeconds ?? 60;
      setProgress((prev) => {
        const curBest = prev.speedrunBest?.[duration] ?? 0;
        const isNewRecord = koCount > curBest;
        const newBest = Math.max(curBest, koCount);
        const xpEarned = 100 + koCount * 25;
        const shardsEarned = 50 + koCount * 15;
        const next: PlayerProgress = {
          ...prev,
          xp: prev.xp + xpEarned,
          shards: prev.shards + shardsEarned,
          speedrunBest: {
            ...(prev.speedrunBest ?? {}),
            [duration]: newBest,
          },
        };
        saveProgress(next);
        setLastReward({
          earnedXp: xpEarned,
          earnedShards: shardsEarned,
          starsEarned: koCount >= 10 ? 3 : koCount >= 5 ? 2 : 1,
          leveledUp: false,
          newlyUnlocked: [],
          speedrunBest: newBest,
          speedrunIsNewRecord: isNewRecord,
        });
        return next;
      });
      return;
    }
    setProgress((prev) => {
      const res = applyMatchRewards(prev, {
        stageId: payload.stage.id,
        isQuick: payload.mode === 'quick',
        won: payload.won,
        hpRatio: payload.hpRatio,
        maxCombo: payload.maxCombo,
        parries: payload.parries,
        propsShattered: payload.propsShattered,
        ringOuts: payload.ringOuts,
        baseXp: payload.stage.rewardXp,
        baseShards: payload.stage.rewardShards,
        isEndless: payload.mode === 'endless',
        isDaily: payload.mode === 'daily',
        habits: payload.playerHabits,
      });
      saveProgress(res.next);
      setLastReward({
        earnedXp: res.xpEarned,
        earnedShards: res.shardsEarned,
        streakBonus: res.streakBonus,
        perfectBonus: res.perfectBonus,
        starsEarned: res.starsEarned,
        leveledUp: res.leveledUp,
        newlyUnlocked: res.unlockedNewArchetype ? [res.unlockedNewArchetype] : [],
      });
      return res.next;
    });
  }, []);

  const handleTogglePauseKey = useCallback(() => {
    if (exited) return;
    if (shopOpen) { setShopOpen(false); return; }
    if (campaignOpen) { setCampaignOpen(false); return; }
    if (speedrunOpen) { setSpeedrunOpen(false); return; }
    if (selectOpen) { setSelectOpen(false); return; }
    if (phase === 'playing') viewportRef.current?.setPhase('paused');
    else if (phase === 'paused') viewportRef.current?.setPhase('playing');
  }, [exited, phase, shopOpen, campaignOpen, speedrunOpen, selectOpen]);

  const handleBuyUpgrade = useCallback((key: keyof UpgradeLevels) => {
    setProgress((prev) => {
      const next = purchaseUpgrade(prev, key);
      if (!next) return prev;
      saveProgress(next);
      viewportRef.current?.playShopBuy();
      return next;
    });
  }, []);

  const handleBuyEquipShield = useCallback((id: ShieldKind) => {
    setProgress((prev) => {
      const next = buyOrEquipShield(prev, id);
      if (!next) return prev;
      saveProgress(next);
      viewportRef.current?.playShopBuy();
      return next;
    });
  }, []);

  const handleClaimDaily = useCallback(() => {
    setProgress((prev) => {
      const res = claimDailyReward(prev);
      if (!res) return prev;
      saveProgress(res.next);
      viewportRef.current?.playRewardClaim();
      return res.next;
    });
  }, []);

  const handleClaimMilestone = useCallback((id: string) => {
    setProgress((prev) => {
      const res = claimMilestone(prev, id);
      if (!res) return prev;
      saveProgress(res.next);
      viewportRef.current?.playRewardClaim();
      return res.next;
    });
  }, []);

  const handleStartGauntlet = useCallback((starter: FighterArchetype) => {
    setSelectedArchetype(starter);
    setProgress((prev) => {
      const next = startGauntletRun(prev, starter);
      saveProgress(next);
      return next;
    });
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((m) => {
      viewportRef.current?.setMuted(!m);
      return !m;
    });
  }, []);

  const handleBackToMenu = useCallback(() => {
    setTutorialStep(null);
    setShopOpen(false);
    setCampaignOpen(false);
    setSpeedrunOpen(false);
    setSelectOpen(false);
    viewportRef.current?.setPhase('title');
  }, []);

  const handleExitGame = useCallback(() => {
    setTutorialStep(null);
    setShopOpen(false);
    setCampaignOpen(false);
    setSpeedrunOpen(false);
    setSelectOpen(false);
    viewportRef.current?.setPhase('paused');
    viewportRef.current?.setMuted(true);
    setExited(true);
    try {
      window.close();
    } catch {
      // Browsers may block programmatic tab close; exited overlay handles fallback cleanly
    }
  }, []);

  const handleNextStage = useCallback(() => {
    if (snap?.mode === 'endless') {
      const nextFloor = selectedStage.id + 1;
      const base = getGauntletStage(selectedArchetype, ((nextFloor - 1) % (TOTAL_CAMPAIGN_STAGES - 1)) + 1);
      const nextEndless: StageConfig = {
        ...base,
        id: nextFloor,
        chapterName: 'Endless Rift',
        title: `Floor ${nextFloor}`,
        aiDifficulty: Number(Math.min(1.38, 0.72 + (nextFloor - 1) * 0.05).toFixed(2)),
        rewardXp: 160 + nextFloor * 15,
        rewardShards: 85 + nextFloor * 10,
      };
      launchStage(nextEndless, 'endless', selectedArchetype);
      return;
    }

    const starter = progress.gauntlet.starter ?? selectedArchetype;
    const nextStep = Math.min(TOTAL_CAMPAIGN_STAGES, selectedStage.id + 1);
    const nextCfg = getGauntletStage(starter, nextStep, progress.gauntlet.opponents);
    launchStage(nextCfg, 'campaign', starter);
  }, [snap?.mode, selectedStage.id, selectedArchetype, progress.gauntlet, launchStage]);

  const hasNextCampaignStage =
    snap?.mode === 'endless' || (snap?.mode === 'campaign' && selectedStage.id < TOTAL_CAMPAIGN_STAGES);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#080d18] select-none">
      <GameViewport
        ref={viewportRef}
        onSnapshot={setSnap}
        onPhaseChange={setPhase}
        onMatchEnd={handleMatchEnd}
        onTogglePauseKey={handleTogglePauseKey}
        onCallout={handleCallout}
        initialPhase={phase}
        initialMode="quick"
        initialArchetype={selectedArchetype}
        initialStage={pendingQuick}
        vfxLevel={vfxLevel}
      />

      {exited && (
        <div
          data-testid="game-exited-screen"
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#060b16] p-6 text-center text-slate-100"
        >
          <div className="w-full max-w-sm rounded-2xl border border-slate-700 bg-[#0b1322] p-6 shadow-2xl">
            <h1 className="font-display text-3xl font-black uppercase tracking-wider text-amber-300">
              Spiel beendet
            </h1>
            <p className="mt-2 text-sm text-slate-300">
              Du kannst diesen Browser-Tab oder die App jetzt schließen.
            </p>
            <button
              type="button"
              onClick={() => {
                setExited(false);
                viewportRef.current?.setMuted(muted);
                viewportRef.current?.setPhase('title');
              }}
              className="mt-5 flex min-h-[50px] w-full items-center justify-center rounded-xl bg-amber-400 px-6 py-3 font-display text-base font-black uppercase tracking-wider text-slate-950 shadow-lg hover:bg-amber-300 cursor-pointer"
            >
              Spiel wieder öffnen
            </button>
          </div>
        </div>
      )}

      {!exited && phase === 'title' && (
        <TitleOverlay
          t={t}
          language={lang}
          progress={progress}
          rewardBadge={rewardBadge}
          onChangeLanguage={handleChangeLanguage}
          onPlay={handleOpenPlaySelect}
          onOpenVersus={handleOpenVersusSelect}
          onOpenShop={() => {
            setShopTab(rewardBadge > 0 ? 'rewards' : 'upgrades');
            setShopOpen(true);
          }}
          onOpenCampaign={() => setCampaignOpen(true)}
          onOpenSpeedrun={() => setSpeedrunOpen(true)}
          onStartTutorial={() =>
            launchStage(getGauntletStage(selectedArchetype, 1), 'training', selectedArchetype, true)
          }
          onExitGame={handleExitGame}
        />
      )}

      {!exited && (phase === 'playing' || phase === 'paused' || phase === 'gameover') && snap && (
        <GameHud
          snap={snap}
          t={t}
          language={lang}
          muted={muted}
          vfxLevel={vfxLevel}
          touchEnabled={touchEnabled}
          hideBanner={snap.mode === 'training' && tutorialStep !== null}
          speedrunBest={progress.speedrunBest?.[speedrunDuration] ?? 0}
          callout={callout}
          onToggleTouch={() => setTouchEnabled((v) => !v)}
          onToggleHitboxes={() => viewportRef.current?.setShowHitboxes(!(snap?.showHitboxes ?? false))}
          onCycleVfx={handleCycleVfxLevel}
          onToggleMute={handleToggleMute}
          onBackToMenu={handleBackToMenu}
          onPause={() => viewportRef.current?.setPhase('paused')}
        />
      )}

      {phase === 'playing' && snap?.mode === 'training' && tutorialStep !== null && (
        <QuickTutorial
          step={tutorialStep}
          t={t}
          isRtl={isRtl}
          onNext={() => {
            if (tutorialStep >= 3) handleFinishTutorial();
            else setTutorialStep((s) => (s ?? 0) + 1);
          }}
          onSkip={handleFinishTutorial}
        />
      )}

      {phase === 'playing' && touchEnabled && snap && (
        <TouchControls
          t={t}
          language={lang}
          meter={snap.p1Meter}
          canSlide={getFighterMeta(snap.p1Archetype).canSlide}
          canDash={getFighterMeta(snap.p1Archetype).canDash}
          specialCd={snap.p1SpecialCd}
          specialMaxCd={snap.p1SpecialMaxCd}
          holdingPropCount={snap.p1HoldingCount}
          nearProp={snap.p1NearProp}
          onHold={(a, d) => viewportRef.current?.setTouchHeld(a, d)}
          onPress={(a) => viewportRef.current?.triggerTouchPress(a)}
          onAxis={(x, y) => viewportRef.current?.setTouchAxis(x, y)}
        />
      )}

      {!exited && (phase === 'paused' || phase === 'gameover') && snap && (
        <StatusModal
          mode={phase}
          t={t}
          isRtl={isRtl}
          snap={snap}
          reward={lastReward}
          vfxLevel={vfxLevel}
          onChangeVfxLevel={handleChangeVfxLevel}
          hasNextCampaignStage={hasNextCampaignStage}
          onResume={() => viewportRef.current?.setPhase('playing')}
          onRestart={() => viewportRef.current?.restartMatch()}
          onNextStage={handleNextStage}
          onOpenShop={() => {
            setShopTab('upgrades');
            setShopOpen(true);
          }}
          onTitle={handleBackToMenu}
          onExitGame={handleExitGame}
        />
      )}

      <Suspense fallback={null}>
        {selectOpen && (
          <CharacterSelectModal
            open={selectOpen}
            t={t}
            language={lang}
            isRtl={isRtl}
            progress={progress}
            selectedArchetype={selectedArchetype}
            selectedP2Archetype={selectedP2Archetype}
            isVersus={versusSelect}
            selectedMap={selectedQuickMap}
            pendingOpponent={pendingQuick}
            onClose={() => setSelectOpen(false)}
            onSelectFighter={(arch) => {
              setSelectedArchetype(arch);
              setProgress((prev) => {
                const next = { ...prev, selectedArchetype: arch };
                saveProgress(next);
                return next;
              });
              if (!versusSelect) {
                setPendingQuick((prev) =>
                  prev.enemyArchetype === arch
                    ? createQuickMatchStage(
                        arch,
                        progress.quickWins,
                        Math.random(),
                        'classic',
                        selectedQuickMap === 'random' ? undefined : selectedQuickMap,
                      )
                    : prev,
                );
              }
            }}
            onSelectP2Fighter={(arch) => {
              setSelectedP2Archetype(arch);
              setPendingQuick((prev) => ({ ...prev, enemyArchetype: arch }));
            }}
            onSelectMap={(theme: 'random' | ArenaTheme) => {
              setSelectedQuickMap(theme);
              setPendingQuick((prev) =>
                createQuickMatchStage(
                  selectedArchetype,
                  progress.quickWins,
                  Math.random(),
                  'classic',
                  theme === 'random' ? undefined : theme,
                  versusSelect ? selectedP2Archetype : prev.enemyArchetype,
                ),
              );
            }}
            onOpenShop={() => {
              setShopTab('upgrades');
              setShopOpen(true);
            }}
            onRerollOpponent={() => {
              const rerolled = createQuickMatchStage(
                selectedArchetype,
                progress.quickWins,
                Math.random(),
                'classic',
                selectedQuickMap === 'random' ? undefined : selectedQuickMap,
              );
              setPendingQuick(rerolled);
              if (versusSelect) setSelectedP2Archetype(rerolled.enemyArchetype);
            }}
            onFight={() => {
              const enemyArch = versusSelect ? selectedP2Archetype : pendingQuick.enemyArchetype;
              const stageToPlay =
                selectedQuickMap === 'random'
                  ? createQuickMatchStage(
                      selectedArchetype,
                      progress.quickWins,
                      Math.random(),
                      'classic',
                      undefined,
                      enemyArch,
                    )
                  : { ...pendingQuick, enemyArchetype: enemyArch };
              setPendingQuick(stageToPlay);
              launchStage(stageToPlay, versusSelect ? 'versus' : 'quick', selectedArchetype);
            }}
          />
        )}

        {campaignOpen && (
          <CampaignModal
            open={campaignOpen}
            t={t}
            language={lang}
            isRtl={isRtl}
            progress={progress}
            selectedArchetype={selectedArchetype}
            onClose={() => setCampaignOpen(false)}
            onStartGauntlet={handleStartGauntlet}
            onLaunchStage={(st, mode, starterArch) =>
              launchStage(st, mode, starterArch ?? selectedArchetype)
            }
            onBuyUpgrade={handleBuyUpgrade}
            onOpenShop={() => {
              setShopTab('upgrades');
              setShopOpen(true);
            }}
          />
        )}

        {speedrunOpen && (
          <SpeedrunModal
            isOpen={speedrunOpen}
            onClose={() => setSpeedrunOpen(false)}
            onStartSpeedrun={handleStartSpeedrun}
            progress={progress}
          />
        )}

        {shopOpen && (
          <ShopModal
            open={shopOpen}
            language={lang}
            isRtl={isRtl}
            initialTab={shopTab}
            selectedArchetype={selectedArchetype}
            progress={progress}
            onClose={() => setShopOpen(false)}
            onBuyUpgrade={handleBuyUpgrade}
            onBuyEquipShield={handleBuyEquipShield}
            onClaimDaily={handleClaimDaily}
            onClaimMilestone={handleClaimMilestone}
          />
        )}
      </Suspense>
    </div>
  );
}
