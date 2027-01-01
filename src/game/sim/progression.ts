import { getShieldDef, getSkinDef, SKIN_CATALOG } from './arsenal';
import { buildGauntletOpponents, TOTAL_CAMPAIGN_STAGES } from './campaign';
import { FIGHTER_ROSTER, getFighterMeta } from './roster';
import {
  AiHabits,
  AiLearningProfile,
  FighterArchetype,
  FighterLoadout,
  GauntletRunState,
  LanguageCode,
  PlayerProgress,
  ShieldKind,
  SkinKind,
  StatModifiers,
  UpgradeLevels,
} from './types';
export type { PlayerProgress } from './types';

const STORAGE_KEY = 'vector_clash_progress_v7';
const LEGACY_KEYS = ['vector_clash_progress_v6', 'vector_clash_progress_v5', 'vector_clash_progress_v4', 'vector_clash_progress_v3'];

export interface MilestoneDef {
  id: string;
  target: number;
  rewardCoins: number;
  labelDe: string;
  labelEn: string;
  statKey: 'totalWins' | 'highestStage' | 'bestStreak' | 'level';
}

export const MILESTONES: MilestoneDef[] = [
  { id: 'first_win', target: 1, rewardCoins: 75, labelDe: 'Erster Sieg', labelEn: 'First Victory', statKey: 'totalWins' },
  { id: 'five_wins', target: 5, rewardCoins: 150, labelDe: '5 Siege', labelEn: '5 Wins', statKey: 'totalWins' },
  { id: 'streak_3', target: 3, rewardCoins: 130, labelDe: '3er Siegesserie', labelEn: '3-Win Streak', statKey: 'bestStreak' },
  { id: 'gauntlet_mid', target: 7, rewardCoins: 180, labelDe: 'Turnier-Halbfinale', labelEn: 'Gauntlet Halfway', statKey: 'highestStage' },
  { id: 'gauntlet_boss', target: TOTAL_CAMPAIGN_STAGES + 1, rewardCoins: 400, labelDe: 'Omega Prime besiegt', labelEn: 'Defeated Omega Prime', statKey: 'highestStage' },
];

export function getTodayKey(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function createEmptyHabits(): AiHabits {
  return { frames: 0, jumps: 0, dashes: 0, slides: 0, attacks: 0, blocks: 0, specials: 0, grabs: 0 };
}

export function createDefaultAiProfile(): AiLearningProfile {
  return {
    matchesLearned: 0,
    roundsLearned: 0,
    jumpFreq: 0.12,
    dashFreq: 0.08,
    slideFreq: 0.08,
    attackFreq: 0.35,
    blockFreq: 0.12,
    projFreq: 0.1,
    propFreq: 0.06,
    lastFocus: 'neutral',
    skillRating: 0.14,
  };
}

export function createDefaultGauntlet(starter: FighterArchetype = 'brawler'): GauntletRunState {
  return {
    starter,
    currentStep: 1,
    clearedSteps: 0,
    completedRuns: 0,
    opponents: buildGauntletOpponents(starter),
  };
}

export function createDefaultProgress(): PlayerProgress {
  return {
    xp: 0,
    level: 1,
    shards: 120, // Starter Coins for Upgrades or Temporary Shields
    highestStage: 1,
    endlessBest: 0,
    speedrunBest: {},
    stageStars: {},
    unlockedArchetypes: FIGHTER_ROSTER.map((f) => f.id),
    selectedArchetype: 'brawler',
    upgrades: { attack: 0, reach: 0, defense: 0, speed: 0, meter: 0 },
    totalWins: 0,
    quickWins: 0,
    winStreak: 0,
    bestStreak: 0,
    rankPoints: 0,
    dailyCompletedDate: null,
    dailyClaimedDate: null,
    claimedMilestones: [],
    unlockedShields: ['none'],
    equippedShield: 'none',
    unlockedSkins: ['classic'],
    equippedSkin: 'classic',
    aiProfile: createDefaultAiProfile(),
    gauntlet: createDefaultGauntlet('brawler'),
    language: 'de',
  };
}

function isValidPlayableArchetype(id: unknown): id is FighterArchetype {
  return typeof id === 'string' && FIGHTER_ROSTER.some((f) => f.id === id && f.playable);
}

function isValidSkin(id: unknown): id is SkinKind {
  return typeof id === 'string' && SKIN_CATALOG.some((s) => s.id === id);
}

function sanitizeGauntlet(raw: unknown, fallbackStarter: FighterArchetype): GauntletRunState {
  const safeStarter: FighterArchetype = isValidPlayableArchetype(fallbackStarter) ? fallbackStarter : 'brawler';
  if (!raw || typeof raw !== 'object') return createDefaultGauntlet(safeStarter);
  const g = raw as Partial<GauntletRunState>;
  const starter: FighterArchetype = isValidPlayableArchetype(g.starter) ? g.starter : safeStarter;
  const expectedOpponents = buildGauntletOpponents(starter);
  const validOpponents =
    Array.isArray(g.opponents) &&
    g.opponents.length === expectedOpponents.length &&
    g.opponents[g.opponents.length - 1] === 'boss_prime' &&
    g.opponents.slice(0, -1).every((o) => isValidPlayableArchetype(o))
      ? g.opponents
      : expectedOpponents;
  return {
    starter,
    currentStep: Math.max(1, Math.min(expectedOpponents.length, Number(g.currentStep ?? 1))),
    clearedSteps: Math.max(0, Math.min(expectedOpponents.length, Number(g.clearedSteps ?? 0))),
    completedRuns: Math.max(0, Number(g.completedRuns ?? 0)),
    opponents: validOpponents,
  };
}

export function loadProgress(): PlayerProgress {
  try {
    const raw =
      localStorage.getItem(STORAGE_KEY) ??
      LEGACY_KEYS.map((k) => localStorage.getItem(k)).find(Boolean) ??
      null;
    if (!raw) return createDefaultProgress();
    const parsed = JSON.parse(raw) as Partial<PlayerProgress>;
    const def = createDefaultProgress();
    const unlockedSet = new Set<FighterArchetype>(FIGHTER_ROSTER.map((f) => f.id));
    const rawSel = parsed.selectedArchetype;
    const selectedArchetype: FighterArchetype =
      isValidPlayableArchetype(rawSel) && unlockedSet.has(rawSel) ? rawSel : 'brawler';

    const unlockedSkins: SkinKind[] = ['classic'];
    const equippedSkin: SkinKind = 'classic';

    return {
      xp: Number(parsed.xp ?? def.xp),
      level: Math.max(1, Number(parsed.level ?? def.level)),
      shards: Math.max(0, Number(parsed.shards ?? def.shards)),
      highestStage: Math.max(1, Number(parsed.highestStage ?? 1)),
      endlessBest: Math.max(0, Number(parsed.endlessBest ?? 0)),
      speedrunBest:
        parsed.speedrunBest && typeof parsed.speedrunBest === 'object'
          ? { ...parsed.speedrunBest }
          : {},
      stageStars: parsed.stageStars ?? {},
      unlockedArchetypes: Array.from(unlockedSet),
      selectedArchetype,
      upgrades: {
        attack: Math.min(MAX_UPGRADE_LEVEL, Math.max(0, Number(parsed.upgrades?.attack ?? 0))),
        reach: Math.min(MAX_UPGRADE_LEVEL, Math.max(0, Number(parsed.upgrades?.reach ?? 0))),
        defense: Math.min(MAX_UPGRADE_LEVEL, Math.max(0, Number(parsed.upgrades?.defense ?? 0))),
        speed: Math.min(MAX_UPGRADE_LEVEL, Math.max(0, Number(parsed.upgrades?.speed ?? 0))),
        meter: Math.min(MAX_UPGRADE_LEVEL, Math.max(0, Number(parsed.upgrades?.meter ?? 0))),
      },
      totalWins: Number(parsed.totalWins ?? 0),
      quickWins: Number(parsed.quickWins ?? 0),
      winStreak: Number(parsed.winStreak ?? 0),
      bestStreak: Number(parsed.bestStreak ?? 0),
      rankPoints: 0,
      dailyCompletedDate: parsed.dailyCompletedDate ?? null,
      dailyClaimedDate: parsed.dailyClaimedDate ?? null,
      claimedMilestones: Array.isArray(parsed.claimedMilestones) ? parsed.claimedMilestones : [],
      unlockedShields: Array.isArray(parsed.unlockedShields)
        ? Array.from(new Set<ShieldKind>(['none', ...parsed.unlockedShields]))
        : ['none'],
      equippedShield: parsed.equippedShield ?? 'none',
      unlockedSkins,
      equippedSkin,
      aiProfile: {
        ...createDefaultAiProfile(),
        ...(parsed.aiProfile ?? {}),
      },
      gauntlet: sanitizeGauntlet(parsed.gauntlet, selectedArchetype),
      language: (parsed.language as LanguageCode | undefined) ?? 'de',
    };
  } catch {
    return createDefaultProgress();
  }
}

export function saveProgress(p: PlayerProgress): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
  } catch {
    // ignore storage quota
  }
}

export function startGauntletRun(p: PlayerProgress, starter: FighterArchetype): PlayerProgress {
  if (!getFighterMeta(starter).playable) return p;
  return {
    ...p,
    selectedArchetype: starter,
    gauntlet: createDefaultGauntlet(starter),
  };
}

export function xpNeededForLevel(level: number): number {
  return 100 + (level - 1) * 45;
}

export function getUpgradeCost(currentLevel: number): number {
  return 55 + currentLevel * 40;
}

export const MAX_UPGRADE_LEVEL = 5;

// Strictly fair & subtle stat scaling so fights stay skill-based and never turn into one-shots
export function computePlayerStatModifiers(p: PlayerProgress): StatModifiers {
  const veteranTiers = Math.floor(Math.max(0, p.totalWins ?? 0) / 100);
  const veteranBonus = veteranTiers * 0.05;
  return {
    attackMult: 1 + Math.min(MAX_UPGRADE_LEVEL, p.upgrades.attack) * 0.025 + veteranBonus,
    reachMult: 1 + Math.min(MAX_UPGRADE_LEVEL, p.upgrades.reach ?? 0) * 0.03,
    defenseMult: Math.max(0.86, 1 - Math.min(MAX_UPGRADE_LEVEL, p.upgrades.defense) * 0.025),
    speedMult: 1 + Math.min(MAX_UPGRADE_LEVEL, p.upgrades.speed) * 0.02,
    meterMult: 1 + Math.min(MAX_UPGRADE_LEVEL, p.upgrades.meter) * 0.05,
    parryBonus: Math.min(MAX_UPGRADE_LEVEL, p.upgrades.defense) * 0.03,
  };
}

export function getPlayerLoadout(p: PlayerProgress): FighterLoadout {
  return {
    shield: p.equippedShield,
    skin: 'classic',
  };
}

export function buyOrEquipShield(p: PlayerProgress, shield: ShieldKind): PlayerProgress | null {
  if (p.unlockedShields.includes(shield)) {
    return { ...p, equippedShield: shield };
  }
  const def = getShieldDef(shield);
  if (p.shards < def.cost) return null;
  return {
    ...p,
    shards: p.shards - def.cost,
    unlockedShields: [...p.unlockedShields, shield],
    equippedShield: shield,
  };
}

export function buyOrEquipSkin(p: PlayerProgress, _skin: SkinKind): PlayerProgress | null {
  return { ...p, unlockedSkins: ['classic'], equippedSkin: 'classic' };
}

export const UPGRADE_LABELS: Record<keyof UpgradeLevels, { name: string; desc: string; perTier: string }> = {
  attack: { name: 'Technik-Fokus', desc: 'Feinabstimmung für sauberere Treffer', perTier: '+2.5%' },
  reach: { name: 'Waffen-Reichweite', desc: 'Etwas größere Reichweite bei Schlägen & Waffen', perTier: '+3% Reichw.' },
  defense: { name: 'Parry-Kontrolle', desc: 'Leichter Schutz & besseres Parry-Timing', perTier: '-2.5% DMG' },
  speed: { name: 'Schritt-Tempo', desc: 'Etwas flüssigere Bewegung & Dash', perTier: '+2%' },
  meter: { name: 'Energie-Fluss', desc: 'Schnellerer Special-Aufbau', perTier: '+5%' },
};

export function getTotalStars(p: PlayerProgress): number {
  return Object.values(p.stageStars).reduce((acc, s) => acc + s, 0);
}

export function getDailyRewardAmount(winStreak: number): number {
  return 75 + Math.min(50, winStreak * 10);
}

export function canClaimDailyReward(p: PlayerProgress, todayKey = getTodayKey()): boolean {
  return p.dailyClaimedDate !== todayKey;
}

export function isMilestoneComplete(p: PlayerProgress, m: MilestoneDef): boolean {
  return p[m.statKey] >= m.target;
}

export function countClaimableRewards(p: PlayerProgress, todayKey = getTodayKey()): number {
  let count = canClaimDailyReward(p, todayKey) ? 1 : 0;
  for (const m of MILESTONES) {
    if (!p.claimedMilestones.includes(m.id) && isMilestoneComplete(p, m)) {
      count += 1;
    }
  }
  return count;
}

export function claimDailyReward(p: PlayerProgress, todayKey = getTodayKey()): { next: PlayerProgress; coins: number } | null {
  if (p.dailyClaimedDate === todayKey) return null;
  const coins = getDailyRewardAmount(p.winStreak);
  return {
    coins,
    next: {
      ...p,
      shards: p.shards + coins,
      dailyClaimedDate: todayKey,
    },
  };
}

export function claimMilestone(p: PlayerProgress, id: string): { next: PlayerProgress; coins: number } | null {
  if (p.claimedMilestones.includes(id)) return null;
  const def = MILESTONES.find((m) => m.id === id);
  if (!def) return null;
  const current = p[def.statKey];
  if (current < def.target) return null;
  return {
    coins: def.rewardCoins,
    next: {
      ...p,
      shards: p.shards + def.rewardCoins,
      claimedMilestones: [...p.claimedMilestones, id],
    },
  };
}

export function purchaseUpgrade(p: PlayerProgress, key: keyof UpgradeLevels): PlayerProgress | null {
  const cur = p.upgrades[key];
  if (cur >= MAX_UPGRADE_LEVEL) return null;
  const cost = getUpgradeCost(cur);
  if (p.shards < cost) return null;
  return {
    ...p,
    shards: p.shards - cost,
    upgrades: {
      ...p.upgrades,
      [key]: cur + 1,
    },
  };
}

export function unlockFighter(p: PlayerProgress, archetype: FighterArchetype): PlayerProgress | null {
  if (p.unlockedArchetypes.includes(archetype)) {
    return { ...p, selectedArchetype: archetype };
  }
  const meta = getFighterMeta(archetype);
  if (!meta.playable || p.shards < meta.unlockCost) return null;
  return {
    ...p,
    shards: p.shards - meta.unlockCost,
    unlockedArchetypes: [...p.unlockedArchetypes, archetype],
    selectedArchetype: archetype,
  };
}

export function updateAiProfile(profile: AiLearningProfile, habits: AiHabits, playerWon?: boolean): AiLearningProfile {
  const secs = Math.max(2, habits.frames / 60);
  const jumpRate = Math.min(1, habits.jumps / (secs * 1.4));
  const dashRate = Math.min(1, habits.dashes / (secs * 1.2));
  const slideRate = Math.min(1, habits.slides / (secs * 1.1));
  const attackRate = Math.min(1, habits.attacks / (secs * 2.2));
  const blockRate = Math.min(1, habits.blocks / Math.max(1, habits.frames * 0.45));
  const projRate = Math.min(1, habits.specials / (secs * 0.9));
  const propRate = Math.min(1, habits.grabs / (secs * 0.65));

  const alpha = 0.36;
  const blend = (prev: number, cur: number) => Number((prev * (1 - alpha) + cur * alpha).toFixed(3));
  const curSkill = profile.skillRating ?? 0.14;
  // Tiny gradual adjustments so AI stays slightly below, at, or slightly above the player's level
  const skillDelta = playerWon === true ? 0.025 : playerWon === false ? -0.02 : 0.01;
  const nextSkill = Number(Math.max(0.1, Math.min(0.72, curSkill + skillDelta)).toFixed(3));

  const next: AiLearningProfile = {
    matchesLearned: profile.matchesLearned + 1,
    roundsLearned: profile.roundsLearned + 1,
    jumpFreq: blend(profile.jumpFreq, jumpRate),
    dashFreq: blend(profile.dashFreq, dashRate),
    slideFreq: blend(profile.slideFreq, slideRate),
    attackFreq: blend(profile.attackFreq, attackRate),
    blockFreq: blend(profile.blockFreq, blockRate),
    projFreq: blend(profile.projFreq, projRate),
    propFreq: blend(profile.propFreq, propRate),
    lastFocus: 'neutral',
    skillRating: nextSkill,
  };

  if (next.propFreq > 0.16 && next.propFreq >= next.slideFreq) next.lastFocus = 'imitate_throw';
  else if (next.slideFreq >= next.jumpFreq && next.slideFreq > 0.22) next.lastFocus = 'anti_slide';
  else if (next.jumpFreq >= next.projFreq && next.jumpFreq > 0.24) next.lastFocus = 'anti_air';
  else if (next.projFreq > 0.2) next.lastFocus = 'anti_special';
  else if (next.attackFreq > 0.45) next.lastFocus = 'parry_guard';

  return next;
}

export function updateAiProfileRound(profile: AiLearningProfile, habits: AiHabits): AiLearningProfile {
  if (habits.frames < 90) return profile;
  const secs = Math.max(1.5, habits.frames / 60);
  const jumpRate = Math.min(1, habits.jumps / (secs * 1.25));
  const dashRate = Math.min(1, habits.dashes / (secs * 1.1));
  const slideRate = Math.min(1, habits.slides / (secs * 0.95));
  const attackRate = Math.min(1, habits.attacks / (secs * 2.0));
  const blockRate = Math.min(1, habits.blocks / Math.max(1, habits.frames * 0.4));
  const projRate = Math.min(1, habits.specials / (secs * 0.8));
  const propRate = Math.min(1, habits.grabs / (secs * 0.55));

  const alpha = 0.58;
  const blend = (prev: number, cur: number) => Number((prev * (1 - alpha) + cur * alpha).toFixed(3));
  const curSkill = profile.skillRating ?? 0.14;

  const next: AiLearningProfile = {
    matchesLearned: profile.matchesLearned,
    roundsLearned: profile.roundsLearned + 1,
    jumpFreq: blend(profile.jumpFreq, jumpRate),
    dashFreq: blend(profile.dashFreq, dashRate),
    slideFreq: blend(profile.slideFreq, slideRate),
    attackFreq: blend(profile.attackFreq, attackRate),
    blockFreq: blend(profile.blockFreq, blockRate),
    projFreq: blend(profile.projFreq, projRate),
    propFreq: blend(profile.propFreq, propRate),
    lastFocus: 'neutral',
    skillRating: Number(Math.min(0.72, curSkill + 0.008).toFixed(3)),
  };

  if (next.propFreq > 0.16 && next.propFreq >= next.slideFreq) next.lastFocus = 'imitate_throw';
  else if (next.slideFreq >= next.jumpFreq && next.slideFreq > 0.22) next.lastFocus = 'anti_slide';
  else if (next.jumpFreq >= next.projFreq && next.jumpFreq > 0.22) next.lastFocus = 'anti_air';
  else if (next.projFreq > 0.18) next.lastFocus = 'anti_special';
  else if (next.attackFreq > 0.42) next.lastFocus = 'parry_guard';

  return next;
}

export interface RewardBreakdown {
  next: PlayerProgress;
  xpEarned: number;
  shardsEarned: number;
  streakBonus: number;
  perfectBonus: number;
  starsEarned: number;
  leveledUp: boolean;
  unlockedNewArchetype: FighterArchetype | null;
}

export function applyMatchRewards(
  p: PlayerProgress,
  params: {
    stageId: number;
    isQuick: boolean;
    won: boolean;
    hpRatio: number;
    maxCombo: number;
    parries: number;
    propsShattered: number;
    ringOuts: number;
    baseXp: number;
    baseShards: number;
    isEndless?: boolean;
    isDaily?: boolean;
    todayKey?: string;
    habits?: AiHabits;
  },
): RewardBreakdown {
  const {
    stageId,
    isQuick,
    won,
    hpRatio,
    maxCombo,
    parries,
    propsShattered,
    ringOuts,
    baseXp,
    baseShards,
    isEndless = false,
    isDaily = false,
    todayKey = getTodayKey(),
    habits,
  } = params;

  const starsEarned = !won ? 0 : hpRatio >= 0.72 && maxCombo >= 4 ? 3 : hpRatio >= 0.42 ? 2 : 1;
  const newStreak = won ? p.winStreak + 1 : 0;
  const streakBonus = won && newStreak >= 2 ? Math.min(50, (newStreak - 1) * 14) : 0;
  const perfectBonus = won && hpRatio >= 0.999 ? 40 : 0;

  const styleBonus = maxCombo * 5 + parries * 8 + propsShattered * 4 + ringOuts * 10;
  const winFactor = won ? 1 : 0.4;
  const xpEarned = Math.max(20, Math.round((baseXp + styleBonus * 2) * winFactor));
  const shardsEarned = Math.max(
    20,
    Math.round((baseShards + styleBonus + (won ? 28 : 10)) * winFactor) + streakBonus + perfectBonus,
  );

  let xp = p.xp + xpEarned;
  let level = p.level;
  let leveledUp = false;
  while (xp >= xpNeededForLevel(level)) {
    xp -= xpNeededForLevel(level);
    level += 1;
    leveledUp = true;
  }

  const prevStars = p.stageStars[stageId] ?? 0;
  const stageStars =
    !isQuick && !isEndless && !isDaily && won
      ? { ...p.stageStars, [stageId]: Math.max(prevStars, starsEarned) }
      : p.stageStars;

  const totalGauntletSteps = p.gauntlet.opponents.length || TOTAL_CAMPAIGN_STAGES;
  const nextHighest = !isQuick && !isEndless && !isDaily && won ? Math.max(p.highestStage, stageId + 1) : p.highestStage;
  const nextAiProfile = habits ? updateAiProfile(p.aiProfile, habits, won) : p.aiProfile;

  let nextGauntlet = p.gauntlet;
  if (!isQuick && !isEndless && !isDaily && won) {
    const newCleared = Math.max(p.gauntlet.clearedSteps, stageId);
    const beatBoss = stageId >= totalGauntletSteps;
    nextGauntlet = {
      ...p.gauntlet,
      clearedSteps: newCleared,
      currentStep: beatBoss ? totalGauntletSteps : Math.min(totalGauntletSteps, stageId + 1),
      completedRuns: beatBoss ? p.gauntlet.completedRuns + 1 : p.gauntlet.completedRuns,
    };
  }

  const next: PlayerProgress = {
    ...p,
    xp,
    level,
    shards: p.shards + shardsEarned,
    highestStage: nextHighest,
    endlessBest: isEndless && won ? Math.max(p.endlessBest, stageId) : p.endlessBest,
    stageStars,
    unlockedArchetypes: [...p.unlockedArchetypes],
    totalWins: won ? p.totalWins + 1 : p.totalWins,
    quickWins: won && isQuick ? p.quickWins + 1 : p.quickWins,
    winStreak: newStreak,
    bestStreak: Math.max(p.bestStreak, newStreak),
    rankPoints: 0,
    dailyCompletedDate: isDaily && won ? todayKey : p.dailyCompletedDate,
    aiProfile: nextAiProfile,
    gauntlet: nextGauntlet,
  };

  return {
    next,
    xpEarned,
    shardsEarned,
    streakBonus,
    perfectBonus,
    starsEarned,
    leveledUp,
    unlockedNewArchetype: null,
  };
}
