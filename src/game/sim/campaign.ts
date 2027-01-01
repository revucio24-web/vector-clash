import { FIGHTER_ROSTER } from './roster';
import { ArenaTheme, FighterArchetype, MatchVariant, StageConfig } from './types';

export interface MapDescriptor {
  theme: ArenaTheme;
  name: string;
  gravityScale: number;
  skyTag: string;
}

export const ALL_MAPS: MapDescriptor[] = [
  { theme: 'wolken_dojo', name: 'Holz-Dach', gravityScale: 0.92, skyTag: 'Steildach' },
  { theme: 'skizzen_plateau', name: 'Notizblock', gravityScale: 1.0, skyTag: 'Papier' },
  { theme: 'bade_halle', name: 'Weißes Studio', gravityScale: 1.0, skyTag: 'Halle' },
  { theme: 'neon_klippe', name: 'Neon-Sektor', gravityScale: 1.0, skyTag: 'Cyber' },
  { theme: 'sturm_zitadelle', name: 'Stahlwerk', gravityScale: 1.02, skyTag: 'Industrie' },
  { theme: 'welt_gipfel', name: 'Magma-Kamm', gravityScale: 0.98, skyTag: 'Vulkan' },
  { theme: 'himmel_bruecke', name: 'Hochbrücke', gravityScale: 0.96, skyTag: 'Brücke' },
  { theme: 'kristall_grotte', name: 'Kristall-Höhle', gravityScale: 0.98, skyTag: 'Kristall' },
  { theme: 'wuesten_ruine', name: 'Sand-Ruine', gravityScale: 1.0, skyTag: 'Wüste' },
  { theme: 'mond_station', name: 'Mond-Basis', gravityScale: 0.72, skyTag: 'Lunar' },
  { theme: 'bambus_garten', name: 'Bambus-Brücke', gravityScale: 0.96, skyTag: 'Bambus' },
  { theme: 'pruegel_weg', name: 'Prügel-Weg', gravityScale: 1.0, skyTag: 'Pfad' },
  { theme: 'eis_gipfel', name: 'Eis-Gipfel', gravityScale: 0.96, skyTag: 'Gletscher' },
  { theme: 'piraten_schiff', name: 'Piraten-Deck', gravityScale: 0.98, skyTag: 'Ozean' },
  { theme: 'kirsch_garten', name: 'Kirsch-Hof', gravityScale: 0.97, skyTag: 'Blüte' },
];

// Skill-ordered opponent ladder (24 distinct stickman archetypes -> exclusive Boss Omega Prime)
const CHALLENGER_LADDER_ORDER: FighterArchetype[] = [
  'brawler',
  'optic_scout',
  'kuro_flash',
  'pyro_fist',
  'crimson',
  'grav_monk',
  'yellow',
  'kugel_bauch',
  'wind_chakram',
  'ink',
  'flitzer',
  'volt_whip',
  'pivot_lance',
  'pictogram',
  'boxhandschuh',
  'anchor_jack',
  'frost_axe',
  'ironbot',
  'schlaeger',
  'prism_striker',
  'chrono_tick',
  'shadow',
  'sunmonk',
  'stormblade',
];

// Total Gauntlet steps = (24 - 1) playable opponents + 1 exclusive Final Boss = 24 stages
export const TOTAL_CAMPAIGN_STAGES = FIGHTER_ROSTER.length;

export function pickNextRandomMap(excludeTheme?: ArenaTheme, roll = Math.random()): MapDescriptor {
  const pool = excludeTheme ? ALL_MAPS.filter((m) => m.theme !== excludeTheme) : ALL_MAPS;
  const idx = Math.min(pool.length - 1, Math.floor(Math.abs(roll) * pool.length));
  return pool[idx] ?? ALL_MAPS[0];
}

export function buildGauntletOpponents(playerArchetype: FighterArchetype): FighterArchetype[] {
  const rosterIds = new Set(FIGHTER_ROSTER.map((f) => f.id));
  const ordered = CHALLENGER_LADDER_ORDER.filter((id) => id !== playerArchetype && rosterIds.has(id));
  for (const f of FIGHTER_ROSTER) {
    if (f.id !== playerArchetype && !ordered.includes(f.id)) {
      ordered.push(f.id);
    }
  }
  ordered.push('boss_prime');
  return ordered;
}

export function getGauntletStage(
  playerArchetype: FighterArchetype,
  step: number,
  opponentsList?: FighterArchetype[],
): StageConfig {
  const opponents = opponentsList && opponentsList.length >= TOTAL_CAMPAIGN_STAGES
    ? opponentsList
    : buildGauntletOpponents(playerArchetype);
  const clampedStep = Math.max(1, Math.min(opponents.length, step));
  const enemy = opponents[clampedStep - 1];
  const isBoss = enemy === 'boss_prime' || clampedStep === opponents.length;

  if (isBoss) {
    return {
      id: clampedStep,
      chapter: 4,
      chapterName: 'Finale',
      title: 'Finale: Omega Prime',
      enemyArchetype: 'boss_prime',
      theme: 'welt_gipfel',
      gravityScale: 0.98,
      aiDifficulty: 1.32,
      enemyHp: 100, // multiplied by BOSS_FIGHTER_META.baseHp (165) in createSimState
      roundsToWin: 2,
      rewardXp: 420,
      rewardShards: 260,
      isBoss: true,
      difficultyTier: 'boss',
      variant: 'classic',
      description: 'Der exklusive End-Boss: größer, schlagkräftig & taktisch extrem stark.',
    };
  }

  const totalRegular = opponents.length - 1;
  const progress = (clampedStep - 1) / Math.max(1, totalRegular - 1);
  // Starts noticeably forgiving (0.18) and grows in gentle, fair increments up to 0.86
  const aiDifficulty = Number((0.18 + progress * 0.68).toFixed(2));
  const difficultyTier: StageConfig['difficultyTier'] =
    clampedStep <= 5 ? 'easy' : clampedStep <= 10 ? 'strong' : 'very_strong';
  const chapter = clampedStep <= 5 ? 1 : clampedStep <= 10 ? 2 : 3;
  const chapterName =
    chapter === 1 ? 'Vorrunde' : chapter === 2 ? 'K.O.-Runde' : 'Meister-Runde';
  const map = ALL_MAPS[(clampedStep - 1) % ALL_MAPS.length];

  return {
    id: clampedStep,
    chapter,
    chapterName,
    title: `${clampedStep}/${opponents.length} · ${map.name}`,
    enemyArchetype: enemy,
    theme: map.theme,
    gravityScale: map.gravityScale,
    aiDifficulty,
    enemyHp: 100,
    roundsToWin: 2,
    rewardXp: 110 + clampedStep * 16,
    rewardShards: 55 + clampedStep * 8,
    isBoss: false,
    difficultyTier,
    variant: 'classic',
    description: map.name,
  };
}

export function getStageConfig(stageId: number, playerArchetype: FighterArchetype = 'brawler'): StageConfig {
  return getGauntletStage(playerArchetype, stageId);
}

export function createQuickMatchStage(
  playerArchetype: FighterArchetype,
  winsCount = 0,
  randomRoll = Math.random(),
  variant: MatchVariant = 'classic',
  forcedMap?: ArenaTheme,
  forcedEnemy?: FighterArchetype,
): StageConfig {
  const mapIdx = Math.min(ALL_MAPS.length - 1, Math.floor(randomRoll * ALL_MAPS.length));
  const map = (forcedMap ? ALL_MAPS.find((m) => m.theme === forcedMap) : undefined) ?? ALL_MAPS[mapIdx];
  const enemyPool = FIGHTER_ROSTER.filter((f) => f.id !== playerArchetype);
  const enemyIdx = Math.min(
    enemyPool.length - 1,
    Math.floor(((randomRoll * 7.31) % 1) * enemyPool.length),
  );
  const enemy =
    (forcedEnemy && forcedEnemy !== playerArchetype && FIGHTER_ROSTER.some((f) => f.id === forcedEnemy)
      ? forcedEnemy
      : enemyPool[enemyIdx]?.id) ?? 'crimson';

  const tierRoll = (randomRoll * 13.7) % 1;
  // Very gradual per-win growth so AI starts easy/goofy and stays around player skill (never unfair spikes)
  const baseSkill = Math.min(0.66, 0.16 + winsCount * 0.022);
  let difficultyTier: StageConfig['difficultyTier'];
  let aiDifficulty: number;
  if (tierRoll < 0.34) {
    difficultyTier = 'easy';
    aiDifficulty = Number(Math.max(0.14, baseSkill - 0.05).toFixed(2));
  } else if (tierRoll < 0.72) {
    difficultyTier = 'strong';
    aiDifficulty = Number(Math.min(0.76, baseSkill + 0.06).toFixed(2));
  } else {
    difficultyTier = 'very_strong';
    aiDifficulty = Number(Math.min(0.86, baseSkill + 0.14).toFixed(2));
  }

  const gravityScale = variant === 'low_gravity' ? 0.58 : map.gravityScale;

  return {
    id: 0,
    chapter: 0,
    chapterName: map.name,
    title: map.name,
    enemyArchetype: enemy,
    theme: map.theme,
    gravityScale,
    aiDifficulty,
    enemyHp: 100,
    roundsToWin: 2,
    rewardXp: difficultyTier === 'very_strong' ? 160 : difficultyTier === 'strong' ? 120 : 90,
    rewardShards: difficultyTier === 'very_strong' ? 85 : difficultyTier === 'strong' ? 65 : 50,
    isBoss: false,
    difficultyTier,
    variant,
    mapLocked: Boolean(forcedMap),
    description: map.name,
  };
}

export function createDailyChallengeStage(dateKey: string, playerArchetype: FighterArchetype): StageConfig {
  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) hash = (hash * 31 + dateKey.charCodeAt(i)) | 0;
  const map = ALL_MAPS[Math.abs(hash) % ALL_MAPS.length];
  const pool = FIGHTER_ROSTER.filter((f) => f.id !== playerArchetype);
  const enemy = pool[Math.abs(hash >> 3) % pool.length]?.id ?? 'stormblade';
  const variants: MatchVariant[] = ['turbo', 'low_gravity', 'shield_brawl', 'classic'];
  const variant = variants[Math.abs(hash >> 5) % variants.length];
  return {
    id: 999,
    chapter: 9,
    chapterName: 'Daily Clash',
    title: `${map.name} · Daily`,
    enemyArchetype: enemy,
    theme: map.theme,
    gravityScale: variant === 'low_gravity' ? 0.58 : map.gravityScale,
    aiDifficulty: 0.96,
    enemyHp: 100,
    roundsToWin: 2,
    rewardXp: 240,
    rewardShards: 130,
    isBoss: false,
    difficultyTier: 'strong',
    variant,
    description: map.name,
  };
}
