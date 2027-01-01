import {
  ARENA_CEILING_Y,
  ARENA_FLOOR_Y,
  createInitialProps,
  findFloorSegmentAt,
  getArenaFloorSegments,
  getArenaHalfWidth,
  getArenaJumpPads,
  getArenaLadders,
  getArenaLayout,
  getArenaPlatforms,
  getPlatformVelocityAt,
} from './arena';
import { getStageConfig, pickNextRandomMap } from './campaign';
import {
  COYOTE_FRAMES,
  FIXED_DT,
  INPUT_BUFFER_FRAMES,
  MAX_ROUND_FRAMES,
  PARRY_WINDOW_FRAMES,
  getMoveData,
  isAttackState,
} from './frameData';
import {
  getFairEnemyShield,
  getShieldDef,
} from './arsenal';
import { createDefaultAiProfile, createEmptyHabits, updateAiProfileRound } from './progression';
import { FIGHTER_ROSTER, getFighterMeta, hasFighterAbility } from './roster';
import {
  AiLearningProfile,
  ArenaProp,
  BufferedCommand,
  CombatState,
  FighterArchetype,
  FighterLoadout,
  FighterState,
  GameMode,
  HudSnapshot,
  InputActions,
  Rect2D,
  SimEvent,
  SimState,
  StageConfig,
  StatModifiers,
} from './types';

const BASE_GRAVITY = -32;
const RUN_SPEED = 8.4;
const AIR_SPEED = 6.9;
const JUMP_VEL = 11.2;
const WALL_JUMP_VX = 9.8;
const WALL_JUMP_VY = 10.8;
const MAX_FLIGHT_Y = 4.8;
const SLIDE_SPEED = 13.0;
const DASH_SPEED = 15.8;
export const RING_OUT_Y = -5.4;
export const CHARACTER_VISUAL_SCALE = 0.85;

const DEFAULT_MODS: StatModifiers = {
  attackMult: 1,
  reachMult: 1,
  defenseMult: 1,
  speedMult: 1,
  meterMult: 1,
  parryBonus: 0,
};

export function createEmptyInput(): InputActions {
  return {
    left: false, right: false, up: false, down: false,
    jumpPressed: false, dashPressed: false, slidePressed: false,
    lightPressed: false, heavyPressed: false, specialPressed: false,
    grabPressed: false, finisherPressed: false, blockHeld: false,
  };
}

export function rectsOverlap(a: Rect2D, b: Rect2D): boolean {
  return Math.abs(a.x - b.x) * 2 < a.w + b.w && Math.abs(a.y - b.y) * 2 < a.h + b.h;
}

export function getHurtbox(f: FighterState): Rect2D {
  const meta = getFighterMeta(f.archetype);
  const isLow = f.state === 'knockdown';
  const isSlide = f.state === 'slide';
  // Scaled to match CHARACTER_VISUAL_SCALE (0.85) so hurtboxes align 1:1 with the sleeker character silhouettes!
  const hScale = 0.86;
  const wScale = 0.9;
  const height = (isLow ? 0.56 * meta.bodyScale : isSlide ? meta.hurtH * 0.52 : f.grounded ? meta.hurtH : meta.hurtH * 0.94) * hScale;
  const width = (isLow ? meta.hurtW * 1.32 : isSlide ? meta.hurtW * 1.12 : meta.hurtW) * wScale;
  return { x: f.x, y: f.y + height * 0.5, w: width, h: height };
}

export function getActiveHitbox(f: FighterState): Rect2D | null {
  const move = getMoveData(f.archetype, f.state);
  if (!move || move.hitboxW <= 0 || move.hitboxH <= 0) return null;
  if (f.stateFrame < move.startup || f.stateFrame >= move.startup + move.active) return null;
  const sc = getFighterMeta(f.archetype).bodyScale;
  const reach = f.weaponDropped ? 0.92 : (f.reachMult ?? 1);
  const lowOffset = (f.lowCounterFrames ?? 0) > 0 ? -0.34 * sc : 0;
  // Anchor inner edge to attacker body so reach upgrades extend outward without creating a point-blank blind spot!
  const baseInner = Math.min(0.34, move.hitboxOffsetX - move.hitboxW * 0.5);
  const effW = move.hitboxW * sc * reach;
  const effOffsetX = baseInner * sc + effW * 0.5;
  return {
    x: f.x + effOffsetX * f.facing,
    y: Math.max(f.y + 0.3 * sc, f.y + move.hitboxOffsetY * sc * 0.95 + lowOffset),
    w: effW,
    h: move.hitboxH * sc * 0.92,
  };
}

const DEFAULT_LOADOUT: FighterLoadout = {
  shield: 'none',
  skin: 'classic',
};

function createFighter(
  id: 0 | 1,
  archetype: FighterArchetype,
  x: number,
  facing: 1 | -1,
  maxHp: number,
  aiDifficulty: number,
  mods: StatModifiers,
  loadout: FighterLoadout = DEFAULT_LOADOUT,
  variant: StageConfig['variant'] = 'classic',
): FighterState {
  const meta = getFighterMeta(archetype);
  const shieldDef = getShieldDef(loadout.shield);
  const variantShieldBonus = variant === 'shield_brawl' ? 24 : 0;
  const maxShieldHp = shieldDef.maxShieldHp > 0 ? shieldDef.maxShieldHp + (variant === 'shield_brawl' ? 12 : 0) : variantShieldBonus;
  const effectiveShield = loadout.shield === 'none' && variant === 'shield_brawl' ? 'aegis' : loadout.shield;
  const turboSpeed = variant === 'turbo' ? 1.24 : 1;
  const turboMeter = variant === 'turbo' ? 1.4 : 1;
  const maxAirJumps = archetype === 'shadow' ? 2 : 1;

  return {
    id, archetype, x, y: ARENA_FLOOR_Y, vx: 0, vy: 0, facing,
    hp: maxHp, maxHp, ghostHp: maxHp, meter: 35,
    state: 'idle', stateFrame: 0, stunFrames: 0, grounded: true, onWall: 0,
    coyoteFrames: 0, airJumpsLeft: maxAirJumps, flightFuel: 100, isFlying: false, dropThroughFrames: 0, hasHitThisMove: false,
    slideHitDone: false,
    invulnFrames: 0, flashFrames: 0, squashX: 1, squashY: 1,
    ragdollAngle: 0, ragdollAngVel: 0, ragdollIntensity: 0,
    grabbedPropId: null, grabbedPropIds: [], trappedFrames: 0,
    slowedFrames: 0, frostImmuneFrames: 0, shockTicks: 0, shockTimer: 0, hasteFrames: 0,
    specialCooldown: 0, dashCooldown: 0, attackCooldown: 0,
    lastAttackState: null, repeatTimer: 0, repeatCount: 0,
    comboCount: 0, comboTimer: 0,
    walkDistance: 0, buffer: [], afterimageTimer: 0,
    mantleTargetX: x, mantleTargetY: ARENA_FLOOR_Y, dashDirX: facing, dashDirY: 0,
    aiDecisionTimer: 16, aiDifficulty, lastMoveLabel: 'Idle',
    attackMult: mods.attackMult,
    reachMult: mods.reachMult ?? 1,
    defenseMult: mods.defenseMult,
    speedMult: mods.speedMult * turboSpeed,
    meterMult: mods.meterMult * turboMeter,
    shield: effectiveShield,
    skin: 'classic',
    shieldHp: maxShieldHp,
    maxShieldHp,
    shieldUsesLeft: maxShieldHp > 0 ? 3 : 0,
    shieldMaxUses: maxShieldHp > 0 ? 3 : 0,
    shieldBlockEngaged: false,
    shieldBlockedHitThisGuard: false,
    shieldFlashFrames: 0,
    weaponDropped: false,
    droppedWeaponX: 0,
    droppedWeaponY: 0,
    awakened: false,
    awakeningFrames: 0,
    perfectDodgeCooldown: 0,
    jumpPadCooldown: 0,
    ladderCooldown: 0,
    lowCounterFrames: 0,
  };
}

const SPEEDRUN_ROSTER: FighterArchetype[] = [
  'brawler',
  'optic_scout',
  'kuro_flash',
  'pyro_fist',
  'crimson',
  'yellow',
  'wind_chakram',
  'ink',
  'pivot_lance',
  'pictogram',
  'frost_axe',
  'ironbot',
  'prism_striker',
  'shadow',
  'sunmonk',
  'stormblade',
  'kugel_bauch',
  'flitzer',
  'boxhandschuh',
  'schlaeger',
  'chrono_tick',
  'anchor_jack',
  'volt_whip',
  'grav_monk',
];

export function createSimState(
  mode: GameMode,
  p1Archetype: FighterArchetype = 'brawler',
  p2Archetype?: FighterArchetype,
  stage?: StageConfig,
  p1Mods?: StatModifiers,
  aiProfile?: AiLearningProfile,
  p1Loadout?: FighterLoadout,
  speedrunDurationSeconds?: number,
): SimState {
  const isSpeedrun = mode === 'speedrun';
  const durationSec = isSpeedrun && speedrunDurationSeconds && speedrunDurationSeconds > 0 ? speedrunDurationSeconds : 60;
  const totalFrames = Math.round(durationSec * 60);

  const baseStage = stage ?? (isSpeedrun ? {
    id: 0,
    chapter: 0,
    chapterName: 'Speedrun Rush',
    title: 'Speedrun Arena',
    enemyArchetype: p2Archetype ?? 'stormblade',
    theme: pickNextRandomMap().theme,
    gravityScale: 1.0,
    aiDifficulty: 0.48,
    enemyHp: 100,
    roundsToWin: 999,
    rewardXp: 150,
    rewardShards: 75,
    isBoss: false,
    description: 'Speedrun Mode',
  } : getStageConfig(1));
  const variant = baseStage.variant ?? 'classic';
  const activeStage: StageConfig = {
    ...baseStage,
    variant,
    gravityScale: variant === 'low_gravity' ? 0.58 : baseStage.gravityScale,
  };
  const secondArch = p2Archetype ?? activeStage.enemyArchetype;
  const mods = mode === 'training' || mode === 'versus' ? DEFAULT_MODS : (p1Mods ?? DEFAULT_MODS);
  const p1MaxHp = mode === 'training' ? 100 : getFighterMeta(p1Archetype).baseHp;
  const enemyMeta = getFighterMeta(secondArch);
  const enemyMaxHp =
    mode === 'training'
      ? 100
      : mode === 'versus'
        ? enemyMeta.baseHp
        : Math.round(activeStage.enemyHp * (enemyMeta.baseHp / 100));
  const { props, nextId } = createInitialProps(1, activeStage.theme);

  const playerLoad: FighterLoadout = mode === 'versus' ? { ...DEFAULT_LOADOUT } : p1Loadout ? { ...p1Loadout } : { ...DEFAULT_LOADOUT };
  const isCampaign = mode === 'campaign' || mode === 'endless' || mode === 'daily';
  const enemyLoad: FighterLoadout = {
    shield: mode === 'versus' ? 'none' : getFairEnemyShield(playerLoad.shield, isCampaign, activeStage.id),
    skin: 'classic',
  };

  return {
    mode,
    stage: activeStage,
    aiProfile: aiProfile ? { ...aiProfile } : createDefaultAiProfile(),
    playerHabits: createEmptyHabits(),
    roundHabits: createEmptyHabits(),
    frame: 0,
    hitstopFrames: 0,
    slowMoFrames: 0,
    slowMoCounter: 0,
    roundNumber: 1,
    roundTimerFrames: isSpeedrun ? totalFrames : MAX_ROUND_FRAMES,
    roundBannerFrames: isSpeedrun ? 90 : 150,
    roundBannerText: isSpeedrun
      ? 'SPEEDRUN START!'
      : mode === 'versus'
        ? '1v1 · ROUND 1/3'
        : activeStage.isBoss
          ? `BOSS · ROUND 1/3`
          : mode === 'quick'
            ? `ROUND 1/3`
            : `ROUND 1/3 · STAGE ${activeStage.id}`,
    roundsWon: [0, 0],
    fighters: [
      createFighter(0, p1Archetype, getArenaLayout(activeStage.theme).spawnX[0], 1, p1MaxHp, 1.0, mods, playerLoad, variant),
      createFighter(1, secondArch, getArenaLayout(activeStage.theme).spawnX[1], -1, enemyMaxHp, activeStage.aiDifficulty, DEFAULT_MODS, enemyLoad, variant),
    ],
    props,
    shards: [],
    traps: [],
    projectiles: [],
    afterimages: [],
    nextPropId: nextId,
    nextShardId: 1,
    nextTrapId: 1,
    nextProjId: 1,
    cameraTrauma: 0,
    cameraZoomPulse: 0,
    winnerId: null,
    matchOver: false,
    stats: {
      damageDealt: [0, 0],
      maxCombo: [0, 0],
      parries: [0, 0],
      clashes: 0,
      propsShattered: 0,
      ringOuts: [0, 0],
      elapsedSeconds: 0,
    },
    events: [{ type: 'roundStart', x: 0, y: 1.5 }],
    speedrunTotalFrames: isSpeedrun ? totalFrames : undefined,
    speedrunRemainingFrames: isSpeedrun ? totalFrames : undefined,
    speedrunKOCount: isSpeedrun ? 0 : undefined,
    speedrunStreak: isSpeedrun ? 0 : undefined,
    speedrunMapTimer: isSpeedrun ? 3600 : undefined,
  };
}

export function resetRound(sim: SimState): void {
  if (sim.mode !== 'training' && sim.mode !== 'versus') {
    sim.aiProfile = updateAiProfileRound(sim.aiProfile, sim.roundHabits);
  }
  sim.roundHabits = createEmptyHabits();

  // Roll a fresh random arena every round in Quick Play or 1v1 Versus when the map isn't locked!
  if ((sim.mode === 'quick' || sim.mode === 'versus') && !sim.stage.mapLocked) {
    const nextMap = pickNextRandomMap(sim.stage.theme);
    sim.stage = {
      ...sim.stage,
      theme: nextMap.theme,
      gravityScale: (sim.stage.variant ?? 'classic') === 'low_gravity' ? 0.58 : nextMap.gravityScale,
      title: nextMap.name,
      chapterName: nextMap.name,
      description: nextMap.name,
    };
  }

  const f0 = sim.fighters[0];
  const f1 = sim.fighters[1];
  const variant = sim.stage.variant ?? 'classic';
  const turboDiv = variant === 'turbo' ? 1.24 : 1;
  const turboMeterDiv = variant === 'turbo' ? 1.4 : 1;
  const [spawn0, spawn1] = getArenaLayout(sim.stage.theme).spawnX;
  const prevUses0 = f0.shieldUsesLeft;
  const prevUses1 = f1.shieldUsesLeft;
  sim.fighters[0] = createFighter(0, f0.archetype, spawn0, 1, f0.maxHp, 1.0, {
    attackMult: f0.attackMult,
    reachMult: f0.reachMult,
    defenseMult: f0.defenseMult,
    speedMult: f0.speedMult / turboDiv,
    meterMult: f0.meterMult / turboMeterDiv,
    parryBonus: 0,
  }, { shield: f0.shield, skin: 'classic' }, variant);
  sim.fighters[1] = createFighter(1, f1.archetype, spawn1, -1, f1.maxHp, f1.aiDifficulty, DEFAULT_MODS, { shield: f1.shield, skin: 'classic' }, variant);
  // Keep remaining match-wide 3-use shield charges across rounds!
  if (sim.fighters[0].shieldMaxUses > 0) {
    sim.fighters[0].shieldUsesLeft = Math.max(0, Math.min(sim.fighters[0].shieldMaxUses, prevUses0));
    sim.fighters[0].shieldHp = sim.fighters[0].shieldUsesLeft > 0 ? sim.fighters[0].maxShieldHp : 0;
  }
  if (sim.fighters[1].shieldMaxUses > 0) {
    sim.fighters[1].shieldUsesLeft = Math.max(0, Math.min(sim.fighters[1].shieldMaxUses, prevUses1));
    sim.fighters[1].shieldHp = sim.fighters[1].shieldUsesLeft > 0 ? sim.fighters[1].maxShieldHp : 0;
  }
  const { props, nextId } = createInitialProps(sim.nextPropId, sim.stage.theme);
  sim.props = props;
  sim.nextPropId = nextId;
  sim.shards = [];
  sim.traps = [];
  sim.projectiles = [];
  sim.afterimages = [];
  sim.hitstopFrames = 0;
  sim.slowMoFrames = 0;
  sim.roundTimerFrames = MAX_ROUND_FRAMES;
  sim.roundBannerFrames = 150;
  sim.roundBannerText = `ROUND ${sim.roundNumber}/3`;
  sim.events.push({ type: 'roundStart', x: 0, y: 1.5 });
}

export function respawnArenaProps(sim: SimState): void {
  const { props, nextId } = createInitialProps(sim.nextPropId, sim.stage.theme);
  sim.props = props;
  sim.nextPropId = nextId;
  sim.fighters[0].grabbedPropId = null;
  sim.fighters[0].grabbedPropIds = [];
  sim.fighters[1].grabbedPropId = null;
  sim.fighters[1].grabbedPropIds = [];
}

function pushEvent(sim: SimState, event: SimEvent): void {
  sim.events.push(event);
}

function addBuffer(f: FighterState, action: BufferedCommand['action']): void {
  const existing = f.buffer.find((b) => b.action === action);
  if (existing) existing.framesLeft = INPUT_BUFFER_FRAMES;
  else f.buffer.push({ action, framesLeft: INPUT_BUFFER_FRAMES });
}

function captureBufferedInputs(f: FighterState, input: InputActions): void {
  if (input.jumpPressed) addBuffer(f, 'jump');
  if (input.dashPressed) addBuffer(f, 'dash');
  if (input.slidePressed) addBuffer(f, 'slide');
  if (input.lightPressed) addBuffer(f, 'light');
  if (input.heavyPressed) addBuffer(f, 'heavy');
  if (input.specialPressed) addBuffer(f, 'special');
  if (input.grabPressed) addBuffer(f, 'grab');
  if (input.finisherPressed) addBuffer(f, 'finisher');
}

function consumeBuffer(f: FighterState, action: BufferedCommand['action']): boolean {
  const idx = f.buffer.findIndex((b) => b.action === action);
  if (idx === -1) return false;
  f.buffer.splice(idx, 1);
  return true;
}

function tickBuffer(f: FighterState): void {
  for (let i = f.buffer.length - 1; i >= 0; i--) {
    f.buffer[i].framesLeft -= 1;
    if (f.buffer[i].framesLeft <= 0) f.buffer.splice(i, 1);
  }
}

function enterState(f: FighterState, next: CombatState, label?: string): void {
  f.state = next;
  f.stateFrame = 0;
  f.hasHitThisMove = false;
  const move = getMoveData(f.archetype, next);
  if (move) {
    f.lastMoveLabel = move.name;
    if (move.meterCost > 0) f.meter = Math.max(0, f.meter - move.meterCost);
  } else if (label) {
    f.lastMoveLabel = label;
  } else {
    f.lastMoveLabel = next.charAt(0).toUpperCase() + next.slice(1);
  }
}

function spawnShards(sim: SimState, prop: ArenaProp, dirX: number, count: number): void {
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + (sim.frame % 7) * 0.3;
    const speed = 3 + ((i * 37 + sim.frame) % 6);
    sim.shards.push({
      id: sim.nextShardId++, kind: prop.kind,
      x: prop.x + Math.cos(angle) * prop.w * 0.25,
      y: prop.y + prop.h * 0.45 + Math.sin(angle) * prop.h * 0.25,
      z: ((i % 3) - 1) * 0.18,
      vx: dirX * 2.5 + Math.cos(angle) * speed,
      vy: 3.5 + Math.abs(Math.sin(angle)) * 6.5,
      vz: (((i * 13) % 5) - 2) * 1.4,
      angle, angVel: (i % 2 === 0 ? 1 : -1) * (5 + (i % 7)),
      size: prop.kind === 'glass' ? 0.14 + (i % 3) * 0.05 : 0.18 + (i % 2) * 0.07,
      life: 0, maxLife: 1.6 + (i % 4) * 0.25,
    });
  }
}

function spawnSelectionTrap(sim: SimState, owner: FighterState): void {
  sim.traps.push({
    id: sim.nextTrapId++, ownerId: owner.id,
    x: owner.x + owner.facing * 2.6, y: owner.y + 1.15,
    w: 2.1, h: 2.25, life: 0, maxLife: 1.9,
    active: true, triggered: false, vx: owner.facing * 5.6,
  });
  pushEvent(sim, { type: 'trapCast', x: owner.x + owner.facing * 1.5, y: owner.y + 1.2, dir: owner.facing, fighterId: owner.id, archetype: owner.archetype });
}

function spawnEnergyProjectile(sim: SimState, owner: FighterState): void {
  const meta = getFighterMeta(owner.archetype);
  const isBow = hasFighterAbility(meta, 'energy_bow');
  const isStorm = hasFighterAbility(meta, 'chain_lightning');
  const isShadow = hasFighterAbility(meta, 'shadow_blink');
  const isBot = hasFighterAbility(meta, 'titan_armor');
  const isMonk = hasFighterAbility(meta, 'cyclone_staff');
  const isPrism = hasFighterAbility(meta, 'prism_burst');
  const isChakram = hasFighterAbility(meta, 'boomerang_ring');
  const isPyro = hasFighterAbility(meta, 'ember_burst');
  const isOptic = hasFighterAbility(meta, 'box_vision');
  const isBoss = hasFighterAbility(meta, 'apex_overdrive');
  const isInk = owner.archetype === 'ink' || owner.archetype === 'yellow';
  const style = isBow
    ? 'arrow'
    : isChakram
      ? 'chakram'
      : isPyro
        ? 'flame'
        : isStorm || isBot || isOptic
          ? 'lightning'
          : isMonk || isBoss
            ? 'wave'
            : isInk
              ? 'ink'
              : isShadow || isPrism
                ? 'star'
                : 'star';
  const colorHex = isStorm
    ? 0x38f6ff
    : isChakram
      ? 0x10b981
      : isPyro
        ? 0xfb923c
        : isOptic
          ? 0xbef264
          : isBot
            ? 0xfacc15
            : isMonk
              ? 0xfbbf24
              : isPrism
                ? 0xe879f9
                : isBoss
                  ? 0xef4444
                  : owner.archetype === 'yellow'
                    ? 0xffcc00
                    : owner.archetype === 'ink'
                      ? 0x33ccff
                      : isShadow
                        ? 0x22d3ee
                        : 0xcc0000;
  if (isChakram) {
    // Returning Emerald Boomerang Chakram
    sim.projectiles.push({
      id: sim.nextProjId++,
      ownerId: owner.id,
      archetype: owner.archetype,
      x: owner.x + owner.facing * 1.15,
      y: owner.y + 1.24,
      vx: owner.facing * 13.0,
      w: 1.16,
      h: 1.12,
      damage: 8,
      colorHex,
      life: 0,
      maxLife: 1.42,
      style: 'chakram',
      boomerang: true,
      returned: false,
    });
  } else if (isBow) {
    // Staggered twin bow barrage (fair 6 + 4 = 10 max damage)
    sim.projectiles.push({
      id: sim.nextProjId++,
      ownerId: owner.id,
      archetype: owner.archetype,
      x: owner.x + owner.facing * 1.28,
      y: owner.y + 1.24,
      vx: owner.facing * 17.8,
      w: 1.48,
      h: 0.72,
      damage: 6,
      colorHex,
      life: 0,
      maxLife: 1.55,
      style: 'arrow',
    });
    sim.projectiles.push({
      id: sim.nextProjId++,
      ownerId: owner.id,
      archetype: owner.archetype,
      x: owner.x + owner.facing * 0.65,
      y: owner.y + 1.54,
      vx: owner.facing * 16.0,
      w: 1.32,
      h: 0.66,
      damage: 4,
      colorHex: 0x7dd3fc,
      life: 0,
      maxLife: 1.45,
      style: 'arrow',
    });
  } else if (isPrism) {
    // Dual crystal star scatter for Prism Crystal
    sim.projectiles.push({
      id: sim.nextProjId++,
      ownerId: owner.id,
      archetype: owner.archetype,
      x: owner.x + owner.facing * 1.18,
      y: owner.y + 1.22,
      vx: owner.facing * 13.4,
      w: 1.04,
      h: 1.02,
      damage: 6,
      colorHex: 0xe879f9,
      life: 0,
      maxLife: 1.65,
      style: 'star',
    });
    sim.projectiles.push({
      id: sim.nextProjId++,
      ownerId: owner.id,
      archetype: owner.archetype,
      x: owner.x + owner.facing * 0.68,
      y: owner.y + 1.56,
      vx: owner.facing * 11.2,
      w: 0.88,
      h: 0.88,
      damage: 4,
      colorHex: 0x38bdf8,
      life: 0,
      maxLife: 1.5,
      style: 'star',
    });
  } else {
    sim.projectiles.push({
      id: sim.nextProjId++,
      ownerId: owner.id,
      archetype: owner.archetype,
      x: owner.x + owner.facing * 1.15,
      y: owner.y + (isBoss ? 1.35 : 1.2),
      vx: owner.facing * (isStorm ? 15.2 : isOptic ? 16.4 : isPyro ? 13.2 : isBoss ? 14.2 : 11.6),
      w: isStorm || isBoss ? 1.48 : isPyro ? 1.35 : 0.98,
      h: isStorm || isBoss ? 1.72 : isPyro ? 1.28 : 0.95,
      damage: isBoss ? 11 : isStorm ? 10 : isOptic ? 8 : 9,
      colorHex,
      life: 0,
      maxLife: 1.65,
      style,
    });
  }
  if (isBow || isPrism || isBoss) {
    sim.afterimages.push({
      fighterId: owner.id,
      archetype: owner.archetype,
      x: owner.x,
      y: owner.y,
      facing: owner.facing,
      state: 'special',
      life: 0,
      maxLife: 0.24,
    });
  }
  pushEvent(sim, {
    type: 'projectileCast',
    x: owner.x + owner.facing * 1.1,
    y: owner.y + 1.2,
    dir: owner.facing,
    fighterId: owner.id,
    archetype: owner.archetype,
  });
}

function sanitizeHeldProps(sim: SimState, f: FighterState): void {
  if (f.grabbedPropIds.length === 0) {
    f.grabbedPropId = null;
    return;
  }
  const valid: number[] = [];
  for (const id of f.grabbedPropIds) {
    const p = sim.props.find((pr) => pr.id === id);
    if (p && !p.broken && p.heldBy === f.id) {
      valid.push(id);
    }
  }
  f.grabbedPropIds = valid;
  f.grabbedPropId = valid.length > 0 ? valid[valid.length - 1] : null;
}

function releaseHeldProps(sim: SimState, f: FighterState): void {
  for (const p of sim.props) {
    if (p.heldBy === f.id) {
      p.heldBy = null;
      p.thrownBy = null;
      p.vx = f.vx * 0.35;
      p.vy = Math.max(1.5, f.vy * 0.25);
      p.grounded = false;
    }
  }
  f.grabbedPropId = null;
  f.grabbedPropIds = [];
}

function resetFighterRespawnState(sim: SimState, f: FighterState, spawnX: number, invulnFrames: number, label: string): void {
  releaseHeldProps(sim, f);
  f.hp = f.maxHp;
  f.ghostHp = f.maxHp;
  f.meter = 0;
  f.weaponDropped = false;
  f.awakened = false;
  f.awakeningFrames = 0;
  f.trappedFrames = 0;
  f.slowedFrames = 0;
  f.frostImmuneFrames = 0;
  f.shockTicks = 0;
  f.shockTimer = 0;
  f.hasteFrames = 0;
  f.specialCooldown = 0;
  f.dashCooldown = 0;
  f.attackCooldown = 0;
  f.comboCount = 0;
  f.comboTimer = 0;
  f.ragdollAngle = 0;
  f.ragdollAngVel = 0;
  f.ragdollIntensity = 0;
  f.squashX = 1;
  f.squashY = 1;
  f.x = spawnX;
  f.y = 2.4;
  f.vx = 0;
  f.vy = 0;
  f.grounded = false;
  f.invulnFrames = invulnFrames;
  f.shieldHp = f.maxShieldHp;
  f.shieldUsesLeft = f.shieldMaxUses;
  f.shieldBlockEngaged = false;
  f.shieldBlockedHitThisGuard = false;
  f.buffer.length = 0;
  enterState(f, 'jump', label);
}

function findGrabbableProp(sim: SimState, f: FighterState): ArenaProp | null {
  const sc = getFighterMeta(f.archetype).bodyScale;
  const fCenterY = f.y + 0.95 * sc;
  let best: ArenaProp | null = null;
  let bestScore = Infinity;
  for (const p of sim.props) {
    if (p.broken || p.heldBy !== null || p.kind === 'glass') continue;
    const dx = Math.abs(p.x - f.x);
    const dy = Math.abs(p.y + p.h * 0.5 - fCenterY);
    if (dx <= 1.8 * sc + p.w * 0.5 && dy <= 1.35 * sc) {
      const score = Math.hypot(dx, dy * 0.7);
      if (score < bestScore) {
        bestScore = score;
        best = p;
      }
    }
  }
  return best;
}

function throwHeldProp(sim: SimState, f: FighterState): boolean {
  sanitizeHeldProps(sim, f);
  if (f.grabbedPropIds.length === 0) return false;
  const meta = getFighterMeta(f.archetype);
  const thrownId = f.grabbedPropIds.pop()!;
  f.grabbedPropId = f.grabbedPropIds.length > 0 ? f.grabbedPropIds[f.grabbedPropIds.length - 1] : null;
  const prop = sim.props.find((p) => p.id === thrownId);
  if (!prop || prop.broken) return false;

  const throwPower = hasFighterAbility(meta, 'double_carry') ? 20.5 : 17.5;
  let spawnX = f.x + f.facing * 0.72;
  const spawnY = f.y + 1.25;
  let vx = f.facing * throwPower;
  let vy = 4.6;

  // Prevent spawning a thrown prop inside a solid island body when throwing below deck level!
  const segs = getArenaFloorSegments(sim.stage.theme);
  for (const s of segs) {
    const sTop = s.y ?? ARENA_FLOOR_Y;
    if (spawnY < sTop - 0.04) {
      const segLeft = s.x - s.w * 0.5 - prop.w * 0.5 - 0.06;
      const segRight = s.x + s.w * 0.5 + prop.w * 0.5 + 0.06;
      if (spawnX > segLeft && spawnX < segRight) {
        const pushLeft = f.x <= s.x;
        spawnX = pushLeft ? segLeft : segRight;
        if ((pushLeft && vx > 0) || (!pushLeft && vx < 0)) {
          vx = (pushLeft ? -1 : 1) * throwPower * 0.45;
          vy = 2.4;
        }
      }
    }
  }

  prop.heldBy = null;
  prop.thrownBy = f.id;
  prop.x = spawnX;
  prop.y = spawnY;
  prop.vx = vx;
  prop.vy = vy;
  prop.angVel = -Math.sign(vx || f.facing) * 14;
  prop.grounded = false;
  enterState(f, 'throw', 'Prop Throw');
  pushEvent(sim, {
    type: 'throw',
    x: prop.x,
    y: prop.y,
    dir: Math.sign(vx || f.facing),
    fighterId: f.id,
    archetype: f.archetype,
    propKind: prop.kind,
  });
  return true;
}

export interface AwakeningProfile {
  label: string;
  speedMult: number;
  powerBonus: number;
  bonusMeter: number;
  shockPush?: boolean;
  chillEnemy?: boolean;
  restoreShield?: boolean;
}

export const AWAKENING_PROFILES: Record<FighterArchetype, AwakeningProfile> = {
  stormblade: { label: 'BLITZ-FAUST OVERDRIVE!', speedMult: 1.44, powerBonus: 1.2, bonusMeter: 25, shockPush: true },
  sunmonk: { label: 'STURM-FAUST ENTFLAMMT!', speedMult: 1.44, powerBonus: 1.2, bonusMeter: 25, shockPush: true },
  brawler: { label: 'BERSERKER-ZORN!', speedMult: 1.34, powerBonus: 1.22, bonusMeter: 25, shockPush: true },
  kuro_flash: { label: 'DRACHEN-FOKUS!', speedMult: 1.42, powerBonus: 1.18, bonusMeter: 30 },
  ink: { label: 'MEISTERWERK-RUSH!', speedMult: 1.36, powerBonus: 1.18, bonusMeter: 30 },
  pictogram: { label: 'STOPP-GEBOT!', speedMult: 1.32, powerBonus: 1.18, bonusMeter: 25, chillEnemy: true },
  yellow: { label: 'SCHMIEDE-GLUT!', speedMult: 1.32, powerBonus: 1.22, bonusMeter: 25, shockPush: true },
  pivot_lance: { label: 'LANZEN-STURM!', speedMult: 1.4, powerBonus: 1.18, bonusMeter: 25 },
  wind_chakram: { label: 'KLINGEN-ORKAN!', speedMult: 1.42, powerBonus: 1.16, bonusMeter: 30 },
  pyro_fist: { label: 'INFERNO-MODUS!', speedMult: 1.36, powerBonus: 1.22, bonusMeter: 25, shockPush: true },
  optic_scout: { label: 'VOLL-ANALYSE!', speedMult: 1.38, powerBonus: 1.18, bonusMeter: 35 },
  kugel_bauch: { label: 'SUMO-BEBEN!', speedMult: 1.3, powerBonus: 1.2, bonusMeter: 25, shockPush: true },
  flitzer: { label: 'ÜBERSCHALL!', speedMult: 1.46, powerBonus: 1.15, bonusMeter: 30 },
  crimson: { label: 'EIS-STURM!', speedMult: 1.38, powerBonus: 1.18, bonusMeter: 25, chillEnemy: true },
  shadow: { label: 'SCHATTEN-GEIST!', speedMult: 1.44, powerBonus: 1.18, bonusMeter: 30 },
  ironbot: { label: 'TITAN-ÜBERLAST!', speedMult: 1.28, powerBonus: 1.2, bonusMeter: 25, shockPush: true, restoreShield: true },
  prism_striker: { label: 'PRISMA-NOVA!', speedMult: 1.38, powerBonus: 1.18, bonusMeter: 30 },
  frost_axe: { label: 'GLETSCHER-ZORN!', speedMult: 1.32, powerBonus: 1.22, bonusMeter: 25, chillEnemy: true, shockPush: true },
  boxhandschuh: { label: 'K.O.-INSTINKT!', speedMult: 1.38, powerBonus: 1.22, bonusMeter: 25 },
  schlaeger: { label: 'GRAND-SLAM-MODUS!', speedMult: 1.38, powerBonus: 1.22, bonusMeter: 25, shockPush: true },
  chrono_tick: { label: 'ZEIT-OVERDRIVE!', speedMult: 1.42, powerBonus: 1.18, bonusMeter: 30, chillEnemy: true },
  anchor_jack: { label: 'KRAKEN-WUT!', speedMult: 1.32, powerBonus: 1.22, bonusMeter: 25, shockPush: true },
  volt_whip: { label: 'DONNER-PEITSCHE!', speedMult: 1.42, powerBonus: 1.18, bonusMeter: 30 },
  grav_monk: { label: 'SINGULARITÄT!', speedMult: 1.36, powerBonus: 1.18, bonusMeter: 30, shockPush: true },
  boss_prime: { label: 'OMEGA-ENTFESSELUNG!', speedMult: 1.36, powerBonus: 1.22, bonusMeter: 35, shockPush: true },
};

function maybeTriggerWeaponPlant(sim: SimState, f: FighterState): void {
  if (f.hp <= 0 || f.hp > f.maxHp * 0.2 || f.awakened) return;
  const meta = getFighterMeta(f.archetype);
  const profile = AWAKENING_PROFILES[f.archetype] ?? AWAKENING_PROFILES.brawler;
  const opp = sim.fighters[f.id === 0 ? 1 : 0];
  const halfW = getArenaHalfWidth(sim.stage.theme);
  const plantX = Math.max(-halfW + 0.45, Math.min(halfW - 0.45, f.x));
  const plantY = f.grounded && f.y >= 0 ? f.y : ARENA_FLOOR_Y;

  f.awakened = true;
  f.specialCooldown = 0;
  f.meter = Math.min(100, f.meter + profile.bonusMeter);
  f.invulnFrames = Math.max(f.invulnFrames, 24);
  f.squashX = 1.28;
  f.squashY = 0.78;

  // Apply unique fighter Awakening pulse (pushback, chrono/frost chill, or shield recharge)
  if (profile.shockPush && opp.state !== 'ko' && Math.abs(opp.x - f.x) < 3.4 && Math.abs(opp.y - f.y) < 1.8) {
    const pushDir = opp.x >= f.x ? 1 : -1;
    opp.vx = pushDir * 7.6;
    opp.vy = Math.max(opp.vy, 3.2);
    opp.grounded = false;
  }
  if (profile.chillEnemy && opp.state !== 'ko') {
    opp.slowedFrames = Math.max(opp.slowedFrames, 96);
  }
  if (profile.restoreShield && f.maxShieldHp > 0) {
    f.shieldUsesLeft = Math.min(Math.max(3, f.shieldMaxUses), f.shieldUsesLeft + 1);
    f.shieldHp = f.maxShieldHp;
    f.shieldFlashFrames = 14;
  }

  // Eligible sword/staff masters plunge their weapon into the deck for bare-fist hyper-speed surge!
  if (meta.canDropWeapon && !f.weaponDropped) {
    f.weaponDropped = true;
    f.droppedWeaponX = plantX;
    f.droppedWeaponY = plantY;
    enterState(f, 'weaponPlant', 'Waffe gerammt!');
    f.vx = 0;
    f.vy = Math.min(0, f.vy);
    f.stunFrames = 0;
    f.ragdollAngle = 0;
    f.ragdollIntensity = 0;
    f.hasteFrames = 420;
    f.awakeningFrames = 420;
    sim.hitstopFrames = Math.max(sim.hitstopFrames, 18);
    sim.slowMoFrames = Math.max(sim.slowMoFrames, 14);
    sim.cameraTrauma = Math.min(1, sim.cameraTrauma + 0.56);
    sim.cameraZoomPulse = Math.max(sim.cameraZoomPulse, 0.82);
    pushEvent(sim, {
      type: 'weaponPlant',
      x: plantX,
      y: plantY,
      dir: f.facing,
      fighterId: f.id,
      archetype: f.archetype,
      intensity: 1.2,
      label: profile.label,
    });
    return;
  }

  // All other fighters trigger their bespoke Last-20% Cinematic Clutch Awakening!
  f.hasteFrames = Math.max(f.hasteFrames, 360);
  f.awakeningFrames = 360;
  sim.hitstopFrames = Math.max(sim.hitstopFrames, 16);
  sim.slowMoFrames = Math.max(sim.slowMoFrames, 12);
  sim.cameraTrauma = Math.min(1, sim.cameraTrauma + 0.48);
  sim.cameraZoomPulse = Math.max(sim.cameraZoomPulse, 0.74);
  pushEvent(sim, {
    type: 'clutchAwaken',
    x: plantX,
    y: Math.max(0.2, plantY) + 1.0,
    dir: f.facing,
    fighterId: f.id,
    archetype: f.archetype,
    intensity: 1.15,
    label: profile.label,
  });
}

function applyDamageAndKnockback(
  sim: SimState,
  attacker: FighterState,
  defender: FighterState,
  damage: number,
  chipDamage: number,
  hitstun: number,
  blockstun: number,
  hitstop: number,
  kbX: number,
  kbY: number,
  triggersRagdoll: boolean,
  hitDir: 1 | -1,
  isFinisher: boolean,
): void {
  if (defender.invulnFrames > 0 || defender.state === 'ko') return;

  const isBlocking = defender.state === 'block' && defender.facing !== hitDir;
  const defMetaEarly = getFighterMeta(defender.archetype);
  const parryWindow = hasFighterAbility(defMetaEarly, 'counter_palm')
    ? PARRY_WINDOW_FRAMES + 3
    : PARRY_WINDOW_FRAMES;

  if (isBlocking && defender.stateFrame <= parryWindow) {
    const defShield = getShieldDef(defender.shield);
    const defMeta = defMetaEarly;
    const isCounterPalm = hasFighterAbility(defMeta, 'counter_palm');
    enterState(defender, 'parry', 'Parry!');
    defender.invulnFrames = isCounterPalm ? 18 : 16;
    defender.shieldFlashFrames = 14;
    if (isCounterPalm) defender.hasteFrames = 180;
    defender.meter = Math.min(100, defender.meter + (25 + defShield.parryBonusMeter) * defender.meterMult);
    defender.squashX = 1.18; defender.squashY = 0.85;
    attacker.stunFrames = isCounterPalm ? 26 : 22;
    attacker.vx = -hitDir * (isCounterPalm ? 8.2 : 6.8);
    enterState(attacker, 'hitstun', 'Parried');
    sim.hitstopFrames = Math.max(sim.hitstopFrames, 7);
    sim.cameraTrauma = Math.min(1, sim.cameraTrauma + 0.58);
    sim.cameraZoomPulse = Math.max(sim.cameraZoomPulse, 0.42);
    sim.stats.parries[defender.id] += 1;
    pushEvent(sim, { type: 'parry', x: (attacker.x + defender.x) * 0.5, y: defender.y + 1.25, dir: hitDir, fighterId: defender.id, archetype: defender.archetype, intensity: 1 });
    return;
  }

  if (isBlocking) {
    // Shield ONLY activates when player manually presses Block AND has remaining shield uses (max 3 per match)!
    const shieldReady = defender.shieldBlockEngaged && defender.shieldUsesLeft > 0 && defender.shieldHp > 0;
    const atkMetaGuard = getFighterMeta(attacker.archetype);
    const isGuardCrusher =
      hasFighterAbility(atkMetaGuard, 'haymaker_rush') &&
      (attacker.state === 'heavy' || attacker.state === 'special' || isFinisher);
    // Fair chip damage: shield absorbs most damage (taking small fair chip damage), bare hands block with 35% mitigation (65% chip)
    const scaledChip = shieldReady
      ? Math.max(1, Math.round(damage * (isGuardCrusher ? 0.28 : 0.18) * attacker.attackMult * defender.defenseMult))
      : Math.max(1, Math.round(damage * (isGuardCrusher ? 0.78 : 0.65) * attacker.attackMult * defender.defenseMult));
    let brokeNow = false;
    if (shieldReady) {
      const shieldDrain = Math.max(4, Math.round(damage * (isGuardCrusher ? 1.05 : 0.65)));
      defender.shieldHp = Math.max(0, defender.shieldHp - shieldDrain);
      defender.shieldBlockedHitThisGuard = true;
      defender.shieldFlashFrames = 11;
      brokeNow = defender.shieldHp === 0;
      if (brokeNow) {
        defender.shieldUsesLeft = Math.max(0, defender.shieldUsesLeft - 1);
        defender.shieldBlockEngaged = false;
        defender.shieldBlockedHitThisGuard = false;
        defender.shieldHp = defender.shieldUsesLeft > 0 ? defender.maxShieldHp : 0;
      }
    }
    defender.hp = sim.mode === 'training' ? Math.max(10, defender.hp - scaledChip) : Math.max(0, defender.hp - scaledChip);
    defender.stunFrames = brokeNow ? blockstun + 8 : blockstun;
    defender.vx = hitDir * Math.max(2.6, Math.min(6.0, kbX * 0.48));
    defender.flashFrames = 3;
    defender.meter = Math.min(100, defender.meter + (shieldReady ? 7 : 5) * defender.meterMult);
    sim.hitstopFrames = Math.max(sim.hitstopFrames, brokeNow ? 6 : Math.max(2, hitstop - 1));
    sim.cameraTrauma = Math.min(1, sim.cameraTrauma + (brokeNow ? 0.5 : 0.22));
    pushEvent(sim, {
      type: brokeNow ? 'shieldBreak' : shieldReady ? 'shieldHit' : 'block',
      x: defender.x - hitDir * 0.35,
      y: defender.y + 1.2,
      dir: hitDir,
      fighterId: defender.id,
      archetype: attacker.archetype,
      intensity: brokeNow ? 1.0 : 0.75,
    });
    maybeTriggerWeaponPlant(sim, defender);
    return;
  }

  defender.trappedFrames = 0;
  defender.grabbedPropId = null;
  defender.grabbedPropIds = [];
  for (const p of sim.props) {
    if (p.heldBy === defender.id) { p.heldBy = null; p.vx = hitDir * 4; p.vy = 4; }
  }

  const metaAtk = getFighterMeta(attacker.archetype);
  const metaDef = getFighterMeta(defender.archetype);
  const isSpammer = attacker.archetype === 'ink';
  const rageActive = hasFighterAbility(metaAtk, 'berserker_rage') && attacker.hp <= attacker.maxHp * 0.45;
  const rageMult = rageActive ? 1.24 : 1.0;
  const awakenProfile = AWAKENING_PROFILES[attacker.archetype];
  const bareFistBoost =
    attacker.hasteFrames > 0 && (attacker.weaponDropped || (attacker.awakeningFrames ?? 0) > 0)
      ? (awakenProfile?.powerBonus ?? 1.18)
      : 1.0;
  const spamPenalty = !isSpammer && attacker.repeatCount >= 3 ? Math.max(0.55, 1 - (attacker.repeatCount - 2) * 0.14) : 1;
  const comboScale = attacker.archetype === 'shadow' ? 1.0 : Math.max(0.5, 1 - attacker.comboCount * 0.08);
  const rawDamage = Math.max(1, Math.round(damage * comboScale * spamPenalty * metaAtk.powerMult * rageMult * bareFistBoost * attacker.attackMult * defender.defenseMult));
  // Unblocked hits NEVER trigger the shield automatically — shield only protects when actively blocking!
  const actualDamage = rawDamage;

  if (sim.mode === 'training' && defender.id === 1) {
    defender.hp = Math.max(20, defender.hp - actualDamage);
  } else {
    defender.hp = Math.max(0, defender.hp - actualDamage);
  }

  // Chain Lightning (Volt Samurai): arcs shock jolts on heavy, light3, special, or finisher hits!
  if (
    hasFighterAbility(metaAtk, 'chain_lightning') &&
    actualDamage > 0 &&
    defender.hp > 0 &&
    (isFinisher || attacker.state === 'special' || attacker.state === 'heavy' || attacker.state === 'light3')
  ) {
    defender.shockTicks = isFinisher || attacker.state === 'special' ? 2 : 1;
    defender.shockTimer = 10;
    pushEvent(sim, {
      type: 'chainLightning',
      x: defender.x,
      y: defender.y + 1.15,
      dir: hitDir,
      fighterId: attacker.id,
      archetype: attacker.archetype,
      intensity: isFinisher ? 1.15 : 0.85,
    });
  }

  // Glacial Slam (Glacier Cleaver): heavy / special / finisher frost-axe strikes briefly chill opponent!
  if (
    hasFighterAbility(metaAtk, 'glacial_slam') &&
    actualDamage > 0 &&
    defender.hp > 0 &&
    (isFinisher || attacker.state === 'special' || attacker.state === 'heavy')
  ) {
    defender.slowedFrames = Math.max(defender.slowedFrames, isFinisher ? 120 : 88);
    pushEvent(sim, {
      type: 'frostFreeze',
      x: defender.x,
      y: defender.y + 1.1,
      dir: hitDir,
      fighterId: attacker.id,
      archetype: attacker.archetype,
      intensity: 0.85,
    });
  }

  sim.stats.damageDealt[attacker.id] += actualDamage;
  attacker.comboCount += 1;
  attacker.comboTimer = 78;
  if (attacker.comboCount > sim.stats.maxCombo[attacker.id]) {
    sim.stats.maxCombo[attacker.id] = attacker.comboCount;
  }

  const weightResist = 100 / Math.max(78, metaDef.baseHp);
  const armorResist = hasFighterAbility(metaDef, 'titan_armor')
    ? 0.78
    : hasFighterAbility(metaDef, 'grab_freeze') || hasFighterAbility(metaDef, 'belly_bounce') || hasFighterAbility(metaDef, 'anchor_hook')
      ? 0.85
      : 1.0;
  const rageKbBoost = rageActive ? 1.12 : 1.0;
  const staleKbScale = !isSpammer && attacker.repeatCount >= 3 ? 0.86 : 1.0;

  // Rebalanced, tactile knockback:
  // - Smooth HP curve (0.82x at full HP -> 1.10x at critical HP)
  // - Guaranteed crisp minimum horizontal pushback on every attack (no weak/zero-knockback hits!)
  // - Fair ceiling (<= 9.8 horizontal, <= 6.4 vertical) so heavy/finisher hits feel dramatic without cheap teleport launches
  const damageTakenRatio = Math.max(0, Math.min(1, 1 - defender.hp / Math.max(1, defender.maxHp)));
  const healthDamageFactor = 0.82 + damageTakenRatio * 0.28;
  const isHeavyLaunch = triggersRagdoll || isFinisher || kbY >= 4.0;
  const rawKbX = kbX * metaAtk.kbScale * healthDamageFactor * rageKbBoost * weightResist * armorResist * staleKbScale * (isHeavyLaunch ? 0.78 : 0.84);
  const minKbX = isHeavyLaunch ? 5.6 : 3.6;
  const maxKbX = isFinisher ? 9.8 : isHeavyLaunch ? 9.2 : 7.0;
  const scaledKbX = Math.max(minKbX, Math.min(maxKbX, rawKbX));
  const rawKbY = triggersRagdoll || isFinisher || kbY >= 4.0 || !defender.grounded ? kbY : 0;
  const scaledKbY = rawKbY > 0
    ? Math.max(3.0, Math.min(6.4, rawKbY * (0.72 + 0.2 * metaAtk.kbScale) * (0.84 + 0.16 * weightResist) * (0.88 + 0.12 * armorResist) * 0.8))
    : 0;

  defender.flashFrames = 5;
  defender.meter = Math.min(100, defender.meter + actualDamage * 0.65 * defender.meterMult);
  // Signature pull / snare knockback overrides on special hits:
  if (attacker.state === 'special' && hasFighterAbility(metaAtk, 'anchor_hook') && defender.hp > 0) {
    // Anchor Hook (Korsar): reels the opponent cleanly inward toward Korsar for a brutal follow-up!
    defender.vx = -hitDir * 8.2;
    defender.vy = 2.8;
    defender.grounded = false;
  } else if (attacker.state === 'special' && hasFighterAbility(metaAtk, 'whip_snare') && defender.hp > 0) {
    // Whip Snare (Peitschen-Jäger): cracks whip to snare & pop target into juggle range!
    defender.vx = -hitDir * 3.8;
    defender.vy = 6.0;
    defender.grounded = false;
    hitstun += 6;
  } else {
    defender.vx = hitDir * scaledKbX;
    defender.vy = scaledKbY;
    defender.grounded = scaledKbY <= 0.1 ? defender.grounded : false;
  }
  defender.squashX = triggersRagdoll ? 1.32 : 1.2;
  defender.squashY = triggersRagdoll ? 0.72 : 0.82;

  sim.hitstopFrames = Math.max(sim.hitstopFrames, hitstop);
  const heavy = triggersRagdoll || actualDamage >= 12 || isFinisher;
  sim.cameraTrauma = Math.min(1, sim.cameraTrauma + (isFinisher ? 0.95 : heavy ? 0.6 : 0.28));
  if (isFinisher || heavy) sim.cameraZoomPulse = Math.max(sim.cameraZoomPulse, isFinisher ? 0.65 : 0.26);

  if (defender.hp <= 0 && sim.mode === 'speedrun') {
    if (defender.id === 1) {
      sim.speedrunKOCount = (sim.speedrunKOCount ?? 0) + 1;
      sim.speedrunStreak = (sim.speedrunStreak ?? 0) + 1;
      sim.roundsWon[attacker.id] += 1;
      attacker.hp = Math.min(attacker.maxHp, attacker.hp + attacker.maxHp * 0.35);
      attacker.ghostHp = Math.max(attacker.ghostHp, attacker.hp);

      pushEvent(sim, {
        type: 'ko',
        x: defender.x,
        y: defender.y + 1.1,
        dir: hitDir,
        fighterId: defender.id,
        archetype: attacker.archetype,
        damage: actualDamage,
        intensity: 1.2,
      });

      const layout = getArenaLayout(sim.stage.theme);
      const nextArch = SPEEDRUN_ROSTER[Math.floor(Math.random() * SPEEDRUN_ROSTER.length)];
      const nextMeta = getFighterMeta(nextArch);
      defender.archetype = nextArch;
      defender.maxHp = nextMeta.baseHp;
      resetFighterRespawnState(sim, defender, layout.spawnX[1], 40, 'New Challenger');

      sim.hitstopFrames = 8;
      sim.cameraZoomPulse = 0.55;
      sim.cameraTrauma = 0.45;
      sim.roundBannerFrames = 60;
      sim.roundBannerText = `KO #${sim.speedrunKOCount}!`;
      return;
    } else {
      const layout = getArenaLayout(sim.stage.theme);
      sim.speedrunStreak = 0;
      resetFighterRespawnState(sim, defender, layout.spawnX[0], 60, 'Respawn');

      sim.hitstopFrames = 8;
      sim.cameraZoomPulse = 0.5;
      sim.cameraTrauma = 0.35;
      sim.roundBannerFrames = 45;
      sim.roundBannerText = 'RESPAWN';
      return;
    }
  }

  if (defender.hp <= 0 && sim.mode !== 'training') {
    releaseHeldProps(sim, defender);
    enterState(defender, 'ko', 'K.O.');
    defender.ragdollIntensity = 1;
    defender.ragdollAngVel = -hitDir * 12;
    defender.vy = Math.max(defender.vy, 8.2);
    defender.vx = hitDir * Math.max(Math.abs(defender.vx), 10.2);
    sim.slowMoFrames = 54;
    sim.hitstopFrames = 9;
    sim.cameraZoomPulse = Math.max(sim.cameraZoomPulse, 0.85);
    sim.roundsWon[attacker.id] += 1;
    sim.roundBannerFrames = 110;
    const isPerfect = attacker.hp >= attacker.maxHp;
    sim.roundBannerText = isPerfect ? 'PERFECT!' : 'K.O.!';
    pushEvent(sim, { type: 'ko', x: defender.x, y: defender.y + 1.1, dir: hitDir, fighterId: defender.id, archetype: attacker.archetype, damage: actualDamage, intensity: isPerfect ? 1.2 : 1 });
    return;
  }

  if (triggersRagdoll || (defender.y > ARENA_FLOOR_Y + 0.6 && kbY >= 4.2)) {
    enterState(defender, 'knockback', 'Launched');
    defender.stunFrames = hitstun;
    defender.ragdollIntensity = 1;
    defender.ragdollAngVel = -hitDir * (7 + kbX * 0.35);
  } else {
    enterState(defender, 'hitstun', 'Hitstun');
    defender.stunFrames = hitstun;
    defender.ragdollIntensity = 0.22;
    defender.ragdollAngVel = -hitDir * 2.8;
  }

  pushEvent(sim, {
    type: isFinisher ? 'finisher' : heavy ? 'heavyHit' : 'hit',
    x: (attacker.x + defender.x) * 0.5, y: defender.y + 1.2,
    dir: hitDir, fighterId: attacker.id, archetype: attacker.archetype,
    damage: actualDamage, intensity: isFinisher ? 1 : heavy ? 0.82 : 0.48,
  });
  maybeTriggerWeaponPlant(sim, defender);
}

function tryTriggerMove(sim: SimState, f: FighterState, target: CombatState): boolean {
  const move = getMoveData(f.archetype, target);
  const meta = getFighterMeta(f.archetype);
  const isSpammer = f.archetype === 'ink';
  const maxCarry = hasFighterAbility(meta, 'double_carry') || hasFighterAbility(meta, 'titan_armor') ? 2 : 1;

  sanitizeHeldProps(sim, f);

  // Throw held prop(s) cleanly before attackCooldown checks!
  // - Heavy always throws a held prop (grounded OR airborne).
  // - Grab picks up a 2nd prop if maxCarry > 1 AND another prop is within reach; otherwise immediately throws!
  if (f.grabbedPropIds.length > 0 && target === 'heavy') {
    if (throwHeldProp(sim, f)) return true;
  }

  if (target === 'grab') {
    if (f.grabbedPropIds.length < maxCarry) {
      const prop = findGrabbableProp(sim, f);
      if (prop) {
        prop.heldBy = f.id;
        prop.thrownBy = null;
        prop.vx = 0;
        prop.vy = 0;
        prop.angle = 0;
        prop.grounded = false;
        f.grabbedPropIds.push(prop.id);
        f.grabbedPropId = prop.id;
        f.squashX = 1.15;
        f.squashY = 0.88;
        pushEvent(sim, { type: 'grab', x: prop.x, y: prop.y + prop.h * 0.5, fighterId: f.id, archetype: f.archetype, propKind: prop.kind });
        return true;
      }
    }
    if (f.grabbedPropIds.length > 0 && throwHeldProp(sim, f)) {
      return true;
    }
    // Pressing Carry/Aufheben MUST NEVER trigger a random lunge/attack when no prop is nearby or held!
    // Exception: Zeichenmann's signature close-range Sign Freeze Grab when directly beside a live opponent.
    const oppForFreeze = sim.fighters[f.id === 0 ? 1 : 0];
    const canSignFreeze =
      hasFighterAbility(meta, 'grab_freeze') &&
      oppForFreeze.state !== 'ko' &&
      Math.abs(oppForFreeze.x - f.x) <= 1.35 &&
      Math.abs(oppForFreeze.y - f.y) <= 1.2;
    if (!canSignFreeze) {
      return false;
    }
  }

  if (target === 'special' && f.specialCooldown > 0) return false;
  if ((target === 'light1' || target === 'heavy' || target === 'airAttack') && f.attackCooldown > 0) return false;
  if (move && f.meter < move.meterCost) return false;

  // Rhythmic per-attack cooldowns (crisp short cooldown on normal attacks, larger cooldown on Special)
  if (target === 'light1' || target === 'light2' || target === 'light3' || target === 'heavy' || target === 'airAttack' || target === 'special') {
    if (f.lastAttackState === target && f.repeatTimer > 0) f.repeatCount += 1;
    else f.repeatCount = 1;
    f.lastAttackState = target;
    f.repeatTimer = 55;
    if (target === 'special') {
      f.specialCooldown = isSpammer ? 34 : 64;
    } else if (target === 'heavy') {
      f.attackCooldown = f.weaponDropped && f.hasteFrames > 0 ? 6 : 12;
    } else if (target === 'airAttack') {
      f.attackCooldown = 8;
    } else if (target === 'light1') {
      f.attackCooldown =
        f.weaponDropped && f.hasteFrames > 0
          ? 4
          : isSpammer
            ? 5
            : hasFighterAbility(meta, 'shadow_blink') || hasFighterAbility(meta, 'chain_lightning') || hasFighterAbility(meta, 'boomerang_ring')
              ? 6
              : hasFighterAbility(meta, 'titan_armor') || hasFighterAbility(meta, 'glacial_slam')
                ? 11
                : 8;
    }
  }

  enterState(f, target);
  // Trigger crouched downward-bend counter-strike when swinging at a sliding opponent!
  const opp = sim.fighters[f.id === 0 ? 1 : 0];
  if (
    (target === 'light1' || target === 'light2' || target === 'heavy') &&
    opp.state === 'slide' &&
    Math.abs(opp.x - f.x) < 3.6 &&
    Math.abs(opp.y - f.y) < 1.15
  ) {
    f.lowCounterFrames = 22;
  } else {
    f.lowCounterFrames = 0;
  }
  if (move) {
    const bareFistStepMult = f.weaponDropped && f.hasteFrames > 0 ? 1.24 : 1.0;
    const hasteMult = f.hasteFrames > 0 && !f.weaponDropped ? 1.16 : 1.0;
    f.vx = f.facing * move.forwardStepX * f.speedMult * bareFistStepMult * hasteMult;
    if (move.forwardStepY !== 0) { f.vy = move.forwardStepY; f.grounded = false; }
    f.squashX = target === 'heavy' || target === 'finisher' ? 1.22 : 1.12;
    f.squashY = target === 'heavy' || target === 'finisher' ? 0.84 : 0.92;
    pushEvent(sim, {
      type: target === 'finisher' ? 'finisher' : 'swing',
      x: f.x + f.facing * 0.6, y: f.y + 1.2, dir: f.facing, fighterId: f.id,
      archetype: f.archetype, intensity: target === 'heavy' ? 0.8 : target === 'finisher' ? 1 : 0.45,
    });
  }
  return true;
}

function stepFighter(sim: SimState, f: FighterState, opponent: FighterState, input: InputActions): void {
  const meta = getFighterMeta(f.archetype);

  // Record player habits for both match-level and round-by-round AI learning
  if (f.id === 0 && sim.mode !== 'training') {
    const hMatch = sim.playerHabits;
    const hRound = sim.roundHabits;
    hMatch.frames += 1;
    hRound.frames += 1;
    if (input.jumpPressed) { hMatch.jumps += 1; hRound.jumps += 1; }
    if (input.dashPressed && meta.canDash) { hMatch.dashes += 1; hRound.dashes += 1; }
    if (input.slidePressed && meta.canSlide) { hMatch.slides += 1; hRound.slides += 1; }
    if (input.lightPressed || input.heavyPressed) { hMatch.attacks += 1; hRound.attacks += 1; }
    if (input.blockHeld) { hMatch.blocks += 1; hRound.blocks += 1; }
    if (input.specialPressed) { hMatch.specials += 1; hRound.specials += 1; }
    if (input.grabPressed) { hMatch.grabs += 1; hRound.grabs += 1; }
  }

  captureBufferedInputs(f, input);

  const slowSkipFrame = f.slowedFrames > 0 && isAttackState(f.state) && sim.frame % 2 === 1;
  if (!slowSkipFrame) {
    f.stateFrame += 1;
    const isHyperAwakened = (f.weaponDropped || (f.awakeningFrames ?? 0) > 0) && f.hasteFrames > 0;
    if (isHyperAwakened && isAttackState(f.state) && sim.frame % 3 === 0) {
      const turboMove = getMoveData(f.archetype, f.state);
      if (
        turboMove &&
        f.stateFrame !== turboMove.startup - 1 &&
        f.stateFrame !== turboMove.startup &&
        f.stateFrame < turboMove.startup + turboMove.active + turboMove.recovery
      ) {
        f.stateFrame += 1;
      }
    }
  }
  if (f.invulnFrames > 0) f.invulnFrames -= 1;
  if (f.flashFrames > 0) f.flashFrames -= 1;
  if (f.shieldFlashFrames > 0) f.shieldFlashFrames -= 1;
  if (f.coyoteFrames > 0) f.coyoteFrames -= 1;
  if (f.dropThroughFrames > 0) f.dropThroughFrames -= 1;
  if (f.specialCooldown > 0) f.specialCooldown -= 1;
  if (f.dashCooldown > 0) f.dashCooldown -= 1;
  if (f.attackCooldown > 0) f.attackCooldown -= 1;
  if (f.slowedFrames > 0) f.slowedFrames -= 1;
  if (f.frostImmuneFrames > 0) f.frostImmuneFrames -= 1;
  if (f.hasteFrames > 0) f.hasteFrames -= 1;
  if (f.awakeningFrames && f.awakeningFrames > 0) f.awakeningFrames -= 1;
  if (f.perfectDodgeCooldown && f.perfectDodgeCooldown > 0) f.perfectDodgeCooldown -= 1;
  if (f.jumpPadCooldown && f.jumpPadCooldown > 0) f.jumpPadCooldown -= 1;
  if (f.ladderCooldown && f.ladderCooldown > 0) f.ladderCooldown -= 1;
  if (f.lowCounterFrames && f.lowCounterFrames > 0) f.lowCounterFrames -= 1;
  if (f.state !== 'block') f.shieldBlockEngaged = false;
  if (f.shockTicks > 0 && f.state !== 'ko') {
    f.shockTimer -= 1;
    if (f.shockTimer <= 0) {
      const shockDmg = 2;
      f.hp = sim.mode === 'training' ? Math.max(20, f.hp - shockDmg) : Math.max(1, f.hp - shockDmg);
      f.flashFrames = 4;
      f.squashX = 1.14;
      f.squashY = 0.88;
      f.shockTicks -= 1;
      f.shockTimer = 12;
      pushEvent(sim, { type: 'chainLightning', x: f.x, y: f.y + 1.15, fighterId: f.id, archetype: 'stormblade', damage: shockDmg, intensity: 0.72 });
      maybeTriggerWeaponPlant(sim, f);
    }
  }
  if (f.repeatTimer > 0) { f.repeatTimer -= 1; if (f.repeatTimer === 0) f.repeatCount = 0; }
  if (f.comboTimer > 0) { f.comboTimer -= 1; if (f.comboTimer === 0) f.comboCount = 0; }

  f.ghostHp = f.ghostHp > f.hp ? Math.max(f.hp, f.ghostHp - 0.58) : f.hp;
  if (f.state !== 'ko' && sim.roundBannerFrames < 30) {
    f.meter = Math.min(100, f.meter + 0.05 * f.meterMult);
  }
  f.squashX += (1 - f.squashX) * 0.24;
  f.squashY += (1 - f.squashY) * 0.24;

  const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (f.state === 'idle' || f.state === 'run' || f.state === 'block') {
    if (Math.abs(opponent.x - f.x) > 0.25) f.facing = opponent.x >= f.x ? 1 : -1;
  }

  f.isFlying = false;
  if (f.state === 'ko') {
    f.ragdollAngle += f.ragdollAngVel * FIXED_DT;
    f.ragdollAngVel *= 0.94; f.ragdollIntensity = 1;
    applyPhysicsAndCollisions(sim, f, true); tickBuffer(f); return;
  }
  if (f.state === 'trapped') {
    f.trappedFrames -= 1; f.vx *= 0.72; f.vy *= 0.72; f.ragdollIntensity = 0.35;
    if (f.trappedFrames <= 0) { enterState(f, 'idle'); f.ragdollIntensity = 0; }
    tickBuffer(f); return;
  }
  if (f.state === 'hitstun') {
    f.stunFrames -= 1; f.vx *= 0.86;
    f.ragdollAngle = (f.ragdollAngle + f.ragdollAngVel * FIXED_DT) * 0.84;
    if (f.stunFrames <= 0) { f.ragdollIntensity = 0; f.ragdollAngle = 0; enterState(f, f.grounded ? 'idle' : 'jump'); }
    applyPhysicsAndCollisions(sim, f, false); tickBuffer(f); return;
  }
  if (f.state === 'knockback') {
    f.stunFrames -= 1;
    // Directional Influence (DI) and counter-play push so players can actively fight against knockback with movement input
    if (moveDir !== 0) {
      const counterBrake = Math.sign(f.vx) !== moveDir ? 0.55 : 0.28;
      f.vx += moveDir * counterBrake;
    }
    f.ragdollAngle += f.ragdollAngVel * FIXED_DT; f.ragdollAngVel *= 0.985; f.ragdollIntensity = 1;
    applyPhysicsAndCollisions(sim, f, true);
    if (f.grounded && Math.abs(f.vy) < 2.2 && f.stateFrame > 10) {
      enterState(f, 'knockdown', 'Down');
      f.vx *= 0.45;
      f.ragdollAngle = -f.facing * (Math.PI * 0.48);
      f.ragdollAngVel = 0;
      f.invulnFrames = 14;
      f.squashX = 1.28;
      f.squashY = 0.72;
      sim.cameraTrauma = Math.min(1, sim.cameraTrauma + 0.16);
      pushEvent(sim, { type: 'slide', x: f.x, y: f.y + 0.12, dir: f.facing, fighterId: f.id, archetype: f.archetype, intensity: 0.75 });
    }
    tickBuffer(f); return;
  }
  if (f.state === 'knockdown') {
    f.vx *= 0.8;
    if (f.stateFrame >= 24) { enterState(f, 'getup', 'Recover'); f.invulnFrames = 18; f.squashX = 0.85; f.squashY = 1.18; }
    applyPhysicsAndCollisions(sim, f, false); tickBuffer(f); return;
  }
  if (f.state === 'getup') {
    f.ragdollAngle += (0 - f.ragdollAngle) * 0.3; f.ragdollIntensity = Math.max(0, 1 - f.stateFrame / 14);
    if (f.stateFrame >= 14) { f.ragdollAngle = 0; f.ragdollIntensity = 0; enterState(f, 'idle'); }
    applyPhysicsAndCollisions(sim, f, false); tickBuffer(f); return;
  }
  if (f.state === 'weaponPlant') {
    f.vx *= 0.55;
    f.ragdollAngle = 0;
    f.ragdollIntensity = 0;
    if (f.stateFrame >= 16) enterState(f, f.grounded ? 'idle' : 'jump');
    applyPhysicsAndCollisions(sim, f, false); tickBuffer(f); return;
  }
  if (f.state === 'clash' || f.state === 'parry') {
    f.vx *= 0.85; f.ragdollAngle *= 0.8;
    if (f.stateFrame >= (f.state === 'clash' ? 14 : 12)) enterState(f, 'idle');
    applyPhysicsAndCollisions(sim, f, false); tickBuffer(f); return;
  }
  if (f.state === 'mantle') {
    const t = Math.min(1, f.stateFrame / 12);
    f.x += (f.mantleTargetX - f.x) * (0.28 + t * 0.3);
    f.y += (f.mantleTargetY - f.y) * (0.32 + t * 0.3);
    f.vx = 0; f.vy = 0;
    if (f.stateFrame >= 12) { f.x = f.mantleTargetX; f.y = f.mantleTargetY; f.grounded = true; enterState(f, 'idle'); }
    tickBuffer(f); return;
  }

  // Climbable Ladder State: climb up/down smoothly, step off onto top/bottom, or jump/attack off!
  if (f.state === 'climb') {
    const ladders = getArenaLadders(sim.stage.theme);
    const activeLadder = ladders.find(
      (l) => Math.abs(f.x - l.x) < 0.78 && f.y >= l.yBottom - 0.25 && f.y <= l.yTop + 0.25,
    );
    if (!activeLadder) {
      enterState(f, f.grounded ? 'idle' : 'jump');
    } else {
      f.x += (activeLadder.x - f.x) * 0.35;
      f.vx = 0;
      const climbSpeed = 5.0 * meta.moveSpeedMult * f.speedMult;
      const climbDir = (input.up ? 1 : 0) - (input.down ? 1 : 0);
      f.vy = climbDir * climbSpeed;
      f.y += f.vy * FIXED_DT;
      f.walkDistance += Math.abs(f.vy) * FIXED_DT * 1.4;
      f.grounded = false;
      f.airJumpsLeft = f.archetype === 'shadow' ? 2 : 1;
      if (consumeBuffer(f, 'light')) {
        tryTriggerMove(sim, f, 'airAttack');
        tickBuffer(f); return;
      }
      if (consumeBuffer(f, 'heavy')) {
        tryTriggerMove(sim, f, 'airAttack');
        tickBuffer(f); return;
      }
      if (consumeBuffer(f, 'jump') && moveDir !== 0) {
        f.vx = moveDir * RUN_SPEED * 0.85;
        f.vy = JUMP_VEL * meta.jumpMult * 0.88;
        enterState(f, 'jump', 'Ladder Hop');
        pushEvent(sim, { type: 'jump', x: f.x, y: f.y, fighterId: f.id });
        tickBuffer(f); return;
      }
      if (f.y >= activeLadder.yTop) {
        f.y = activeLadder.yTop;
        f.vy = 0;
        f.grounded = true;
        f.ladderCooldown = 20;
        enterState(f, 'idle');
      } else if (f.y <= activeLadder.yBottom && input.down) {
        f.y = activeLadder.yBottom;
        f.vy = 0;
        f.grounded = true;
        f.ladderCooldown = 20;
        enterState(f, 'idle');
      } else if (moveDir !== 0 && !input.up && !input.down) {
        f.vx = moveDir * RUN_SPEED * 0.6;
        f.ladderCooldown = 20;
        enterState(f, 'jump');
      }
      tickBuffer(f); return;
    }
  }
  const slowFactor = f.slowedFrames > 0 ? 0.56 : 1.0;
  const awakenCfg = AWAKENING_PROFILES[f.archetype];
  const bareFistSpeedMult = f.weaponDropped && f.hasteFrames > 0 ? (awakenCfg?.speedMult ?? 1.44) : 1.0;
  const hasteFactor =
    f.hasteFrames > 0 && !f.weaponDropped
      ? (f.awakeningFrames && f.awakeningFrames > 0 ? (awakenCfg?.speedMult ?? 1.36) : 1.18)
      : 1.0;

  if (f.state === 'dash') {
    const isBlink = f.archetype === 'stormblade' || f.archetype === 'shadow';
    if (f.stateFrame === 1) {
      f.dashDirX = moveDir !== 0 ? moveDir : f.facing;
      f.facing = f.dashDirX >= 0 ? 1 : -1;
      f.invulnFrames = isBlink ? 10 : 7;
      f.dashCooldown = 15;
      f.squashX = 1.32; f.squashY = 0.78;
      pushEvent(sim, { type: isBlink ? 'teleport' : 'dash', x: f.x, y: f.y + 1.0, dir: f.dashDirX, fighterId: f.id, archetype: f.archetype });
    }
    if (f.stateFrame % 2 === 1) {
      sim.afterimages.push({ fighterId: f.id, archetype: f.archetype, x: f.x, y: f.y, facing: f.facing, state: 'dash', life: 0, maxLife: 0.28 });
    }
    f.vx = f.dashDirX * DASH_SPEED * (isBlink ? 1.15 : 1) * f.speedMult * bareFistSpeedMult * hasteFactor * slowFactor;
    f.vy = 0;
    if (f.stateFrame >= 4) {
      if (consumeBuffer(f, 'light')) {
        const dashCarry = f.vx * 0.68;
        tryTriggerMove(sim, f, f.grounded ? 'light1' : 'airAttack');
        f.vx += dashCarry * 0.45;
        tickBuffer(f);
        return;
      }
      if (consumeBuffer(f, 'heavy')) {
        const dashCarry = f.vx * 0.65;
        tryTriggerMove(sim, f, 'heavy');
        f.vx += dashCarry * 0.4;
        tickBuffer(f);
        return;
      }
      if (f.grabbedPropIds.length > 0 && consumeBuffer(f, 'grab')) {
        tryTriggerMove(sim, f, 'grab');
        tickBuffer(f);
        return;
      }
    }
    if (f.stateFrame >= 10) { f.vx *= 0.45; enterState(f, f.grounded ? 'idle' : 'jump'); }
    applyPhysicsAndCollisions(sim, f, false); tickBuffer(f); return;
  }
  if (f.state === 'slide') {
    const isFrostSlide = hasFighterAbility(meta, 'frost_slide');
    if (f.stateFrame === 1) {
      f.slideHitDone = false;
      f.dashDirX = moveDir !== 0 ? moveDir : f.facing;
      f.facing = f.dashDirX >= 0 ? 1 : -1;
      f.squashX = 1.35; f.squashY = 0.68;
      pushEvent(sim, { type: 'slide', x: f.x, y: f.y + 0.15, dir: f.dashDirX, fighterId: f.id, archetype: f.archetype });
    }
    if (isFrostSlide && (f.stateFrame === 3 || f.stateFrame === 7 || f.stateFrame === 11)) {
      sim.afterimages.push({ fighterId: f.id, archetype: f.archetype, x: f.x, y: f.y, facing: f.facing, state: 'slide', life: 0, maxLife: 0.24 });
    }
    // Frost Slide (Crimson Vector): slide emits a frost trail that briefly freezes unblocked enemies!
    if (isFrostSlide && !f.slideHitDone && f.stateFrame >= 2 && f.stateFrame <= 16) {
      const frostRect: Rect2D = { x: f.x + f.facing * 0.45, y: f.y + 0.55, w: 1.45, h: 1.05 };
      if (opponent.state !== 'ko' && opponent.invulnFrames === 0 && rectsOverlap(frostRect, getHurtbox(opponent))) {
        f.slideHitDone = true;
        const isBlocking = opponent.state === 'block' && opponent.facing !== f.facing;
        if (isBlocking) {
          opponent.vx = f.facing * 4.5;
          opponent.stunFrames = 8;
          pushEvent(sim, { type: 'block', x: opponent.x, y: opponent.y + 1.0, dir: f.facing, fighterId: opponent.id, intensity: 0.6 });
        } else if (opponent.frostImmuneFrames <= 0) {
          const frostDmg = 5;
          opponent.hp = sim.mode === 'training' ? Math.max(20, opponent.hp - frostDmg) : Math.max(1, opponent.hp - frostDmg);
          opponent.flashFrames = 6;
          opponent.vx = 0;
          opponent.vy = 0;
          opponent.trappedFrames = 48;
          opponent.frostImmuneFrames = 115;
          enterState(opponent, 'trapped', 'Frost!');
          sim.cameraTrauma = Math.min(1, sim.cameraTrauma + 0.28);
          pushEvent(sim, {
            type: 'frostFreeze',
            x: opponent.x,
            y: opponent.y + 1.05,
            dir: f.facing,
            fighterId: f.id,
            archetype: f.archetype,
            damage: frostDmg,
            intensity: 0.9,
          });
          maybeTriggerWeaponPlant(sim, opponent);
        }
      }
    }
    f.vx = f.dashDirX * SLIDE_SPEED * meta.moveSpeedMult * (isFrostSlide ? 1.18 : 1) * f.speedMult * bareFistSpeedMult * slowFactor * Math.max(0.35, 1 - f.stateFrame / (isFrostSlide ? 23 : 20));
    if (consumeBuffer(f, 'jump') && f.grounded) {
      f.vy = JUMP_VEL * meta.jumpMult * 1.05; f.grounded = false; enterState(f, 'jump');
      pushEvent(sim, { type: 'jump', x: f.x, y: f.y, fighterId: f.id });
    } else if (consumeBuffer(f, 'light')) tryTriggerMove(sim, f, 'light1');
    else if (consumeBuffer(f, 'heavy')) tryTriggerMove(sim, f, 'heavy');
    else if (f.grabbedPropIds.length > 0 && consumeBuffer(f, 'grab')) tryTriggerMove(sim, f, 'grab');
    else if (f.stateFrame >= (isFrostSlide ? 21 : 18)) enterState(f, 'idle');
    applyPhysicsAndCollisions(sim, f, false); tickBuffer(f); return;
  }

  if (isAttackState(f.state)) {
    const move = getMoveData(f.archetype, f.state);
    if (!move) { enterState(f, 'idle'); return; }

    if (!slowSkipFrame && f.state === 'special' && f.stateFrame === move.startup) {
      if (f.archetype === 'pictogram') {
        spawnSelectionTrap(sim, f);
      } else if (f.archetype === 'shadow') {
        // Shadow Blink: teleport cleanly behind opponent and reverse facing!
        const halfW = getArenaHalfWidth(sim.stage.theme);
        sim.afterimages.push({ fighterId: f.id, archetype: f.archetype, x: f.x, y: f.y, facing: f.facing, state: 'special', life: 0, maxLife: 0.34 });
        const targetX = Math.max(-halfW + 0.55, Math.min(halfW - 0.55, opponent.x - opponent.facing * 1.15));
        f.x = targetX;
        f.y = Math.max(ARENA_FLOOR_Y, opponent.y);
        f.facing = opponent.x >= f.x ? 1 : -1;
        f.invulnFrames = 8;
        pushEvent(sim, { type: 'teleport', x: f.x, y: f.y + 1.0, dir: f.facing, fighterId: f.id, archetype: f.archetype });
      } else if (f.archetype === 'ironbot') {
        // Titan Armor: Volt Shockwave restores +1 shield charge (up to 3) & shield HP!
        const nextMax = Math.max(f.maxShieldHp, 20);
        f.maxShieldHp = nextMax;
        f.shieldMaxUses = Math.max(f.shieldMaxUses, 3);
        f.shieldUsesLeft = Math.min(f.shieldMaxUses, f.shieldUsesLeft + 1);
        f.shieldHp = Math.min(nextMax, f.shieldHp + 14);
        f.shieldFlashFrames = 14;
        pushEvent(sim, { type: 'shieldHit', x: f.x, y: f.y + 1.2, fighterId: f.id, archetype: f.archetype, intensity: 0.9 });
      } else if (hasFighterAbility(meta, 'belly_bounce')) {
        // Belly Bounce (Kugel-Bauch): resilient sumo hop with brief startup armor!
        f.invulnFrames = Math.max(f.invulnFrames, 6);
        f.vy = Math.max(f.vy, 3.2);
        f.grounded = false;
        f.squashX = 1.32; f.squashY = 0.76;
      } else if (hasFighterAbility(meta, 'turbo_dash')) {
        // Turbo Dash (Flitzer): lightning blitz surge granting temporary haste + brief phase frames!
        f.hasteFrames = Math.max(f.hasteFrames, 150);
        f.invulnFrames = Math.max(f.invulnFrames, 6);
        f.vx = f.facing * Math.max(Math.abs(f.vx), 10.6);
        sim.afterimages.push({ fighterId: f.id, archetype: f.archetype, x: f.x, y: f.y, facing: f.facing, state: 'special', life: 0, maxLife: 0.28 });
        pushEvent(sim, { type: 'dash', x: f.x, y: f.y + 0.9, dir: f.facing, fighterId: f.id, archetype: f.archetype, intensity: 1.0 });
      } else if (hasFighterAbility(meta, 'haymaker_rush')) {
        // Haymaker Rush (Boxhandschuh): iron-jaw guard-crushing lunge with brief startup poise!
        f.invulnFrames = Math.max(f.invulnFrames, 5);
        f.vx = f.facing * 8.4;
        f.squashX = 1.24; f.squashY = 0.84;
      } else if (hasFighterAbility(meta, 'lance_vault')) {
        // Lance Vault (Vektor-Lanze): pole-vault leap forward with aerial spear thrust!
        f.vy = Math.max(f.vy, 5.2);
        f.vx = f.facing * 8.6;
        f.grounded = false;
        pushEvent(sim, { type: 'jump', x: f.x, y: f.y, dir: f.facing, fighterId: f.id, archetype: f.archetype });
      } else if (hasFighterAbility(meta, 'counter_palm')) {
        // Counter Palm (Karateka): brief martial poise + explosive burst forward!
        f.invulnFrames = Math.max(f.invulnFrames, 6);
        f.vx = f.facing * 9.2;
        sim.afterimages.push({ fighterId: f.id, archetype: f.archetype, x: f.x, y: f.y, facing: f.facing, state: 'special', life: 0, maxLife: 0.24 });
        pushEvent(sim, { type: 'dash', x: f.x, y: f.y + 1.0, dir: f.facing, fighterId: f.id, archetype: f.archetype, intensity: 0.95 });
      } else if (hasFighterAbility(meta, 'chrono_rewind')) {
        // Chrono Rewind (Uhrwerk): slows opponent's clock & grants Uhrwerk temporary haste + blink poise!
        opponent.slowedFrames = Math.max(opponent.slowedFrames, 96);
        f.hasteFrames = Math.max(f.hasteFrames, 84);
        f.invulnFrames = Math.max(f.invulnFrames, 6);
        sim.afterimages.push({ fighterId: f.id, archetype: f.archetype, x: f.x, y: f.y, facing: f.facing, state: 'special', life: 0, maxLife: 0.30 });
        pushEvent(sim, { type: 'timeSlow', x: opponent.x, y: opponent.y + 1.1, dir: f.facing, fighterId: f.id, archetype: f.archetype, intensity: 1.0 });
      } else if (hasFighterAbility(meta, 'anchor_hook')) {
        // Anchor Hook (Korsar): poised heavy nautical anchor cast that reels targets on contact!
        f.invulnFrames = Math.max(f.invulnFrames, 5);
        f.squashX = 1.2; f.squashY = 0.86;
      } else if (hasFighterAbility(meta, 'whip_snare')) {
        // Whip Snare (Peitschen-Jäger): crackling long-reach chain lash!
        f.vx = f.facing * 5.2;
        sim.afterimages.push({ fighterId: f.id, archetype: f.archetype, x: f.x, y: f.y, facing: f.facing, state: 'special', life: 0, maxLife: 0.22 });
      } else if (hasFighterAbility(meta, 'gravity_pull')) {
        // Gravity Pull (Gravitas): gravitational singularity pulse pulls nearby opponent cleanly inward!
        const dxG = f.x - opponent.x;
        const distG = Math.hypot(dxG, f.y - opponent.y);
        if (opponent.state !== 'ko' && opponent.invulnFrames === 0 && distG > 0.7 && distG < 5.4) {
          const pullDir = Math.sign(dxG) || -f.facing;
          opponent.vx = pullDir * 7.8;
          opponent.vy = Math.max(opponent.vy, 2.8);
          opponent.grounded = false;
          if (opponent.state === 'idle' || opponent.state === 'run') {
            opponent.state = 'jump';
            opponent.stateFrame = 0;
          }
        }
        pushEvent(sim, { type: 'teleport', x: f.x, y: f.y + 1.15, dir: f.facing, fighterId: f.id, archetype: f.archetype, intensity: 0.9 });
      } else if (move.spawnsProjectile) {
        spawnEnergyProjectile(sim, f);
      }
    }

    // Belly Bounce (Kugel-Bauch) & Gravity Pull (Gravitas): rebound incoming enemy projectiles during active special!
    if (
      !slowSkipFrame &&
      f.state === 'special' &&
      (hasFighterAbility(meta, 'belly_bounce') || hasFighterAbility(meta, 'gravity_pull')) &&
      f.stateFrame >= move.startup &&
      f.stateFrame < move.startup + move.active
    ) {
      for (const pr of sim.projectiles) {
        if (pr.ownerId !== f.id && Math.hypot(pr.x - f.x, pr.y - (f.y + 1.1)) < 2.7) {
          pr.ownerId = f.id;
          pr.vx = f.facing * Math.max(12.5, Math.abs(pr.vx) * 1.25);
          pr.damage += 3;
          pr.life = 0;
          pushEvent(sim, { type: 'parry', x: pr.x, y: pr.y, dir: f.facing, fighterId: f.id, archetype: f.archetype, intensity: 0.95 });
        }
      }
    }

    // Homerun Swing (Schlaeger): bats back incoming enemy projectiles during active swing frames!
    if (
      !slowSkipFrame &&
      f.state === 'special' &&
      hasFighterAbility(meta, 'homerun_swing') &&
      f.stateFrame >= move.startup &&
      f.stateFrame < move.startup + move.active
    ) {
      for (const pr of sim.projectiles) {
        const dxProj = (pr.x - f.x) * f.facing;
        if (pr.ownerId !== f.id && dxProj > -0.3 && dxProj < 2.6 && Math.abs(pr.y - (f.y + 1.15)) < 1.35) {
          pr.ownerId = f.id;
          pr.vx = f.facing * Math.max(15.5, Math.abs(pr.vx) * 1.45);
          pr.damage += 5;
          pr.life = 0;
          sim.hitstopFrames = Math.max(sim.hitstopFrames, 5);
          sim.cameraTrauma = Math.min(1, sim.cameraTrauma + 0.35);
          pushEvent(sim, { type: 'parry', x: pr.x, y: pr.y, dir: f.facing, fighterId: f.id, archetype: f.archetype, intensity: 1.1 });
        }
      }
    }

    if (
      !slowSkipFrame &&
      (f.state === 'special' || f.state === 'finisher') &&
      f.stateFrame >= move.startup &&
      f.stateFrame < move.startup + move.active &&
      f.stateFrame % 3 === 0
    ) {
      sim.afterimages.push({ fighterId: f.id, archetype: f.archetype, x: f.x, y: f.y, facing: f.facing, state: f.state, life: 0, maxLife: 0.22 });
    }

    f.vx *= 0.84;
    const inCancelWindow = f.hasHitThisMove || f.stateFrame >= move.startup + move.active;
    if (inCancelWindow) {
      if (move.cancelInto.includes('finisher') && f.meter >= 50 && consumeBuffer(f, 'finisher') && tryTriggerMove(sim, f, 'finisher')) { tickBuffer(f); return; }
      if (move.cancelInto.includes('special') && f.meter >= 25 && f.specialCooldown <= 0 && consumeBuffer(f, 'special') && tryTriggerMove(sim, f, 'special')) { tickBuffer(f); return; }
      if (f.grounded && f.meter < 25 && f.state !== 'light3' && consumeBuffer(f, 'special') && tryTriggerMove(sim, f, 'light3')) { tickBuffer(f); return; }
      if (move.cancelInto.includes('heavy') && consumeBuffer(f, 'heavy') && tryTriggerMove(sim, f, 'heavy')) { tickBuffer(f); return; }
      if ((f.state === 'light1' && move.cancelInto.includes('light2')) || (f.state === 'light2' && move.cancelInto.includes('light3'))) {
        if (consumeBuffer(f, 'light')) {
          if (f.state === 'light1' && tryTriggerMove(sim, f, 'light2')) { tickBuffer(f); return; }
          if (f.state === 'light2' && tryTriggerMove(sim, f, 'light3')) { tickBuffer(f); return; }
        }
      }
      if (meta.canDash && f.dashCooldown <= 0 && move.cancelInto.includes('dash') && consumeBuffer(f, 'dash')) { enterState(f, 'dash'); tickBuffer(f); return; }
      if (move.cancelInto.includes('jump') && f.grounded && consumeBuffer(f, 'jump')) { f.vy = JUMP_VEL; f.grounded = false; enterState(f, 'jump'); tickBuffer(f); return; }
    }
    if (f.stateFrame >= move.startup + move.active + move.recovery) enterState(f, f.grounded ? 'idle' : 'jump');
    applyPhysicsAndCollisions(sim, f, false);
    // Crisp 10/10 fighting-game airAttack land-cancel: touching the floor after active frames recovers immediately!
    if (f.state === 'airAttack' && f.grounded && f.stateFrame >= move.startup + Math.floor(move.active * 0.5)) {
      f.squashX = 1.16; f.squashY = 0.86;
      enterState(f, 'idle');
    }
    tickBuffer(f); return;
  }

  if (input.blockHeld && f.grounded) {
    if (f.state !== 'block') {
      enterState(f, 'block', 'Block');
      if (f.maxShieldHp > 0 && f.shieldUsesLeft > 0) {
        if (f.shieldHp <= 0) f.shieldHp = f.maxShieldHp;
        f.shieldBlockEngaged = true;
        f.shieldBlockedHitThisGuard = false;
      } else {
        f.shieldBlockEngaged = false;
      }
    } else if (f.maxShieldHp > 0 && f.shieldUsesLeft > 0 && f.shieldHp > 0) {
      f.shieldBlockEngaged = true;
    } else {
      f.shieldBlockEngaged = false;
    }
    f.vx *= 0.72; applyPhysicsAndCollisions(sim, f, false); tickBuffer(f); return;
  } else if (f.state === 'block') {
    if (f.shieldBlockEngaged && f.shieldBlockedHitThisGuard) {
      f.shieldUsesLeft = Math.max(0, f.shieldUsesLeft - 1);
      f.shieldHp = f.shieldUsesLeft > 0 ? f.maxShieldHp : 0;
    }
    f.shieldBlockEngaged = false;
    f.shieldBlockedHitThisGuard = false;
    enterState(f, 'idle');
  }

  if (consumeBuffer(f, 'finisher') && f.meter >= 50 && tryTriggerMove(sim, f, 'finisher')) { tickBuffer(f); return; }
  if (consumeBuffer(f, 'special')) {
    if (f.meter >= 25 && tryTriggerMove(sim, f, 'special')) { tickBuffer(f); return; }
    // When under 25% meter on the ground, R executes the fighter's distinct Rising Uppercut / Spin technique so R always feels alive!
    if (f.grounded && f.meter < 25 && tryTriggerMove(sim, f, 'light3')) { tickBuffer(f); return; }
  }
  if (consumeBuffer(f, 'grab') && tryTriggerMove(sim, f, 'grab')) { tickBuffer(f); return; }
  if (consumeBuffer(f, 'heavy') && tryTriggerMove(sim, f, (f.grounded || f.grabbedPropIds.length > 0) ? 'heavy' : 'airAttack')) { tickBuffer(f); return; }
  if (consumeBuffer(f, 'light')) {
    // Fluid 3-hit combo progression even on rhythmic taps so F alternates Punch -> Cross -> Uppercut instead of repeating one stiff pose
    let nextLight: CombatState = 'airAttack';
    if (f.grounded) {
      if (f.repeatTimer > 0 && f.lastAttackState === 'light1') nextLight = 'light2';
      else if (f.repeatTimer > 0 && f.lastAttackState === 'light2') nextLight = 'light3';
      else nextLight = 'light1';
    }
    if (tryTriggerMove(sim, f, nextLight)) { tickBuffer(f); return; }
  }
  if (consumeBuffer(f, 'dash') && meta.canDash && f.dashCooldown <= 0) { enterState(f, 'dash'); tickBuffer(f); return; }
  if (consumeBuffer(f, 'slide') && f.grounded && meta.canSlide) { enterState(f, 'slide'); tickBuffer(f); return; }

  // Grab Ladder: pressing Up or Down near a climbable ladder attaches cleanly!
  const laddersNow = getArenaLadders(sim.stage.theme);
  if (laddersNow.length > 0 && (f.ladderCooldown ?? 0) <= 0 && (input.up || input.down) && !input.blockHeld) {
    const nearLadder = laddersNow.find((l) => {
      if (Math.abs(f.x - l.x) > 0.68) return false;
      if (input.up && f.y >= l.yBottom - 0.15 && f.y < l.yTop - 0.15) return true;
      if (input.down && f.y > l.yBottom + 0.15 && f.y <= l.yTop + 0.25) return true;
      return false;
    });
    if (nearLadder) {
      f.x = nearLadder.x;
      if (input.down && f.y >= nearLadder.yTop - 0.1) f.y = nearLadder.yTop - 0.15;
      f.vx = 0;
      f.vy = 0;
      f.grounded = false;
      consumeBuffer(f, 'jump');
      enterState(f, 'climb', 'Climb');
      tickBuffer(f);
      return;
    }
  }

  // Platform Drop-Through: pressing down while standing on an elevated platform drops cleanly through!
  if (f.grounded && f.y > ARENA_FLOOR_Y + 0.15 && input.down && !input.blockHeld) {
    f.dropThroughFrames = 12;
    f.y -= 0.08;
    f.vy = -2.8;
    f.grounded = false;
    enterState(f, 'jump', 'Drop');
    applyPhysicsAndCollisions(sim, f, false);
    tickBuffer(f);
    return;
  }

  if (consumeBuffer(f, 'jump')) {
    if (f.grounded || f.coyoteFrames > 0) {
      f.vy = JUMP_VEL * meta.jumpMult; f.grounded = false; f.coyoteFrames = 0; f.squashX = 0.84; f.squashY = 1.2; enterState(f, 'jump');
      pushEvent(sim, { type: 'jump', x: f.x, y: f.y, fighterId: f.id });
    } else if (f.onWall !== 0 && meta.canWallHang) {
      f.vx = -f.onWall * WALL_JUMP_VX * meta.moveSpeedMult; f.vy = WALL_JUMP_VY * meta.jumpMult; f.facing = f.onWall === -1 ? 1 : -1;
      enterState(f, 'wallJump', 'Wall Jump');
      pushEvent(sim, { type: 'wallJump', x: f.x, y: f.y + 0.9, dir: -f.onWall, fighterId: f.id });
    } else if (f.airJumpsLeft > 0) {
      f.airJumpsLeft -= 1; f.vy = JUMP_VEL * meta.jumpMult * 0.84; enterState(f, 'jump', 'Double Jump');
      pushEvent(sim, { type: 'jump', x: f.x, y: f.y, fighterId: f.id });
    }
  }

  const speed = (f.grounded ? RUN_SPEED * meta.moveSpeedMult : AIR_SPEED * meta.moveSpeedMult) * f.speedMult * bareFistSpeedMult * hasteFactor * slowFactor * (f.archetype === 'shadow' ? 1 + Math.min(0.14, f.comboCount * 0.035) : 1);
  if (moveDir !== 0) {
    f.vx += (moveDir * speed - f.vx) * (f.grounded ? 0.36 : 0.19);
    if (f.grounded) { if (f.state !== 'run') enterState(f, 'run'); f.walkDistance += Math.abs(f.vx) * FIXED_DT; }
  } else {
    f.vx *= f.grounded ? 0.72 : 0.93;
    if (f.grounded && Math.abs(f.vx) < 0.35 && f.state === 'run') enterState(f, 'idle');
  }

  // Midair downward fast fall (flight mechanics removed entirely)
  f.isFlying = false;
  if (!f.grounded && input.down) {
    const hasSlam = hasFighterAbility(meta, 'titan_armor');
    const maxFall = hasSlam ? -19.5 : -14;
    if (f.vy > maxFall) f.vy = Math.max(maxFall, f.vy - (hasSlam ? 1.45 : 0.75));
  }

  if (meta.canWallHang && !f.grounded && f.onWall !== 0 && f.vy < 0 && moveDir === f.onWall) {
    enterState(f, 'wallSlide', 'Wall Slide'); f.vy = Math.max(f.vy, -3.4);
  } else if (f.state === 'wallSlide' && (!meta.canWallHang || f.grounded || f.onWall === 0 || moveDir !== f.onWall)) {
    enterState(f, f.grounded ? 'idle' : 'jump');
  }

  if (!f.grounded && f.vy > -6 && f.vy < 5) {
    const simTime = sim.frame * FIXED_DT;
    for (const plat of getArenaPlatforms(sim.stage.theme, simTime)) {
      if (!plat.mantleable) continue;
      const leftEdge = plat.x - plat.w * 0.5; const rightEdge = plat.x + plat.w * 0.5;
      const nearLeft = Math.abs(f.x - (leftEdge - 0.38)) < 0.48 && moveDir === 1;
      const nearRight = Math.abs(f.x - (rightEdge + 0.38)) < 0.48 && moveDir === -1;
      if ((nearLeft || nearRight) && f.y >= plat.y - 1.55 && f.y <= plat.y - 0.35) {
        f.mantleTargetX = nearLeft ? leftEdge + 0.55 : rightEdge - 0.55; f.mantleTargetY = plat.y;
        enterState(f, 'mantle', 'Mantle'); pushEvent(sim, { type: 'mantle', x: f.x, y: plat.y, fighterId: f.id });
        tickBuffer(f); return;
      }
    }
  }

  applyPhysicsAndCollisions(sim, f, false);
  if (f.grounded && (f.state === 'jump' || f.state === 'wallJump' || f.state === 'wallSlide')) {
    f.squashX = 1.24; f.squashY = 0.78;
    pushEvent(sim, { type: 'jump', x: f.x, y: f.y, fighterId: f.id, archetype: f.archetype });
    enterState(f, Math.abs(moveDir) > 0 ? 'run' : 'idle');
  }
  tickBuffer(f);
}

function applyPhysicsAndCollisions(sim: SimState, f: FighterState, allowBounce: boolean): void {
  const prevX = f.x;
  const prevY = f.y;
  const wasGrounded = f.grounded;
  f.vy += BASE_GRAVITY * sim.stage.gravityScale * FIXED_DT;
  f.x += f.vx * FIXED_DT;
  f.y += f.vy * FIXED_DT;
  f.grounded = false; f.onWall = 0;

  const simTime = sim.frame * FIXED_DT;
  const layout = getArenaLayout(sim.stage.theme);
  const halfW = layout.halfWidth;
  const segs = layout.floorSegments;
  const plats = getArenaPlatforms(sim.stage.theme, simTime);
  const metaPhys = getFighterMeta(f.archetype);
  const maxAirJumps = f.archetype === 'shadow' ? 2 : 1;

  const preImpactVy = f.vy;
  let landedGroundSlam = false;

  // Multi-island Floor Segments (supports real outer ledges AND center chasms!)
  const activeSeg = findFloorSegmentAt(f.x, sim.stage.theme, 0.14);
  const segTop = activeSeg?.y ?? ARENA_FLOOR_Y;
  if (activeSeg && f.y <= segTop && prevY >= segTop - 0.14 && f.vy <= 0) {
    f.y = segTop;
    if (allowBounce && f.vy < -5.5) {
      f.vy = -f.vy * 0.44; f.vx *= 0.8; f.ragdollAngVel *= -0.7; sim.cameraTrauma = Math.min(1, sim.cameraTrauma + 0.25);
      f.squashX = 1.3; f.squashY = 0.7;
      pushEvent(sim, { type: 'slide', x: f.x, y: f.y + 0.12, dir: f.facing, fighterId: f.id, archetype: f.archetype, intensity: 0.85 });
    } else {
      f.vy = 0; f.grounded = true; f.airJumpsLeft = maxAirJumps; f.flightFuel = 100;
      landedGroundSlam = preImpactVy <= -14.0 && hasFighterAbility(metaPhys, 'titan_armor');
    }
  } else {
    // Solid island side-wall exclusion: never allow falling fighters to clip inside any island slab below deck level!
    const bodyHalfW = Math.max(0.42, metaPhys.hurtW * 0.52);
    for (const s of segs) {
      const sTop = s.y ?? ARENA_FLOOR_Y;
      if (f.y < sTop - 0.14) {
        const segLeft = s.x - s.w * 0.5 - bodyHalfW;
        const segRight = s.x + s.w * 0.5 + bodyHalfW;
        if (f.x > segLeft && f.x < segRight) {
          const pushLeft =
            prevX <= segLeft + 0.12
              ? true
              : prevX >= segRight - 0.12
                ? false
                : Math.abs(f.x - segLeft) <= Math.abs(f.x - segRight);
          f.x = pushLeft ? segLeft : segRight;
          if (pushLeft && f.vx > -1.0) f.vx = -1.0;
          if (!pushLeft && f.vx < 1.0) f.vx = 1.0;
        }
      }
    }
  }

  // Friendly ledge-grab recovery on any floor segment lip when descending close to edge
  if (!f.grounded && f.state !== 'ko' && f.state !== 'knockback' && f.state !== 'knockdown' && f.y >= -1.25 && f.y <= 0.04 && f.vy < 1.8 && f.vy > -12.5) {
    for (const s of segs) {
      const leftRim = s.x - s.w * 0.5;
      const rightRim = s.x + s.w * 0.5;
      const nearLeftLedge = f.x < leftRim - 0.04 && f.x > leftRim - 0.85 && f.vx >= -1.8;
      const nearRightLedge = f.x > rightRim + 0.04 && f.x < rightRim + 0.85 && f.vx <= 1.8;
      if (nearLeftLedge || nearRightLedge) {
        f.mantleTargetX = nearLeftLedge ? leftRim + 0.68 : rightRim - 0.68;
        f.mantleTargetY = s.y ?? ARENA_FLOOR_Y;
        f.airJumpsLeft = maxAirJumps;
        f.flightFuel = Math.max(f.flightFuel, 65);
        enterState(f, 'mantle', 'Ledge Save');
        pushEvent(sim, { type: 'mantle', x: f.x, y: f.mantleTargetY, fighterId: f.id });
        break;
      }
    }
  }

  // Elevated & Moving Platforms (carries grounded fighter cleanly!)
  if (f.vy <= 0.8 && f.dropThroughFrames <= 0) {
    for (const plat of plats) {
      const vel = getPlatformVelocityAt(plat, simTime);
      const tol = Math.abs(vel.vy) * FIXED_DT + 0.16;
      if (Math.abs(f.x - plat.x) <= plat.w * 0.5 + 0.22 && prevY >= plat.y - tol && f.y <= plat.y + Math.max(0, vel.vy * FIXED_DT)) {
        if (allowBounce && f.vy < -5.5) { f.y = plat.y; f.vy = -f.vy * 0.42; f.vx *= 0.82; }
        else {
          f.y = plat.y;
          f.x += vel.vx * FIXED_DT;
          f.vy = 0; f.grounded = true; f.airJumpsLeft = maxAirJumps; f.flightFuel = 100;
          landedGroundSlam = preImpactVy <= -14.0 && hasFighterAbility(metaPhys, 'titan_armor');
        }
        break;
      }
    }
  }

  // Spring / Energy Jump Pads
  if (f.grounded && (!f.jumpPadCooldown || f.jumpPadCooldown <= 0) && f.state !== 'ko' && f.state !== 'knockdown') {
    for (const pad of layout.jumpPads) {
      if (Math.abs(f.x - pad.x) <= pad.w * 0.55 && Math.abs(f.y - pad.y) <= 0.22) {
        f.vy = pad.launchVy;
        if (pad.launchVx) f.vx = pad.launchVx;
        f.grounded = false;
        f.jumpPadCooldown = 18;
        f.squashX = 0.78;
        f.squashY = 1.28;
        enterState(f, 'jump', 'Boost Pad');
        pushEvent(sim, { type: 'jumpPad', x: pad.x, y: pad.y + 0.15, dir: pad.launchVx ? Math.sign(pad.launchVx) : 0, fighterId: f.id });
        break;
      }
    }
  }

  if (landedGroundSlam && !wasGrounded) {
    f.squashX = 1.32; f.squashY = 0.72;
    sim.cameraTrauma = Math.min(1, sim.cameraTrauma + 0.58);
    pushEvent(sim, { type: 'heavyHit', x: f.x, y: f.y + 0.25, dir: f.facing, fighterId: f.id, archetype: f.archetype, intensity: 0.9 });
    const opp = sim.fighters[f.id === 0 ? 1 : 0];
    if (opp.state !== 'ko' && opp.invulnFrames === 0 && Math.abs(opp.x - f.x) <= 2.4 && Math.abs(opp.y - f.y) <= 1.3) {
      const slamDir: 1 | -1 = opp.x >= f.x ? 1 : -1;
      applyDamageAndKnockback(sim, f, opp, 5, 1, 18, 10, 4, 8.2, 5.8, false, slamDir, false);
    }
  }
  if (wasGrounded && !f.grounded && f.vy <= 0) f.coyoteFrames = COYOTE_FRAMES;
  if (f.y + metaPhys.hurtH > ARENA_CEILING_Y) { f.y = ARENA_CEILING_Y - metaPhys.hurtH; f.vy = Math.min(0, -f.vy * 0.4); }

  if (layout.noRingOut) {
    const wallBound = halfW - 0.55;
    if (f.x < -wallBound) {
      f.x = -wallBound;
      if (f.vx < 0) f.vx = -f.vx * 0.25;
    } else if (f.x > wallBound) {
      f.x = wallBound;
      if (f.vx > 0) f.vx = -f.vx * 0.25;
    }
    if (f.y < ARENA_FLOOR_Y) {
      f.y = ARENA_FLOOR_Y;
      f.vy = 0;
      f.grounded = true;
      f.airJumpsLeft = maxAirJumps;
    }
  }

  const blastX = halfW + 5.8;
  if (f.x < -blastX) f.x = -blastX;
  else if (f.x > blastX) f.x = blastX;

  if (f.y < RING_OUT_Y && f.state !== 'ko') {
    if (sim.mode === 'training') {
      f.x = layout.spawnX[f.id];
      f.y = 2.8;
      f.vx = 0;
      f.vy = 0;
      enterState(f, 'jump', 'Respawn');
      return;
    }
    if (sim.mode === 'speedrun') {
      const winnerId: 0 | 1 = f.id === 0 ? 1 : 0;
      sim.stats.ringOuts[winnerId] += 1;
      pushEvent(sim, {
        type: 'ringOut',
        x: Math.max(-halfW, Math.min(halfW, f.x)),
        y: -1.5,
        fighterId: f.id,
        archetype: sim.fighters[winnerId].archetype,
        intensity: 1,
      });

      if (f.id === 1) {
        sim.speedrunKOCount = (sim.speedrunKOCount ?? 0) + 1;
        sim.speedrunStreak = (sim.speedrunStreak ?? 0) + 1;
        sim.roundsWon[0] += 1;
        sim.fighters[0].hp = Math.min(sim.fighters[0].maxHp, sim.fighters[0].hp + sim.fighters[0].maxHp * 0.25);
        sim.fighters[0].ghostHp = Math.max(sim.fighters[0].ghostHp, sim.fighters[0].hp);

        const nextArch = SPEEDRUN_ROSTER[Math.floor(Math.random() * SPEEDRUN_ROSTER.length)];
        const nextMeta = getFighterMeta(nextArch);
        f.archetype = nextArch;
        f.maxHp = nextMeta.baseHp;
        resetFighterRespawnState(sim, f, layout.spawnX[1], 40, 'New Challenger');

        sim.cameraZoomPulse = 0.5;
        sim.cameraTrauma = 0.4;
        sim.roundBannerFrames = 50;
        sim.roundBannerText = `RING OUT #${sim.speedrunKOCount}!`;
      } else {
        sim.speedrunStreak = 0;
        resetFighterRespawnState(sim, f, layout.spawnX[0], 60, 'Respawn');

        sim.roundBannerFrames = 45;
        sim.roundBannerText = 'RESPAWN';
      }
      return;
    }
    if (sim.fighters[0].state === 'ko' || sim.fighters[1].state === 'ko') return;
    const winnerId: 0 | 1 = f.id === 0 ? 1 : 0;
    releaseHeldProps(sim, f);
    f.hp = 0;
    enterState(f, 'ko', 'RING OUT!');
    sim.slowMoFrames = 54;
    sim.hitstopFrames = 9;
    sim.cameraTrauma = 1.0;
    sim.cameraZoomPulse = 0.82;
    sim.roundsWon[winnerId] += 1;
    sim.stats.ringOuts[winnerId] += 1;
    sim.roundBannerFrames = 105;
    sim.roundBannerText = 'RING OUT!';
    pushEvent(sim, {
      type: 'ringOut',
      x: Math.max(-halfW, Math.min(halfW, f.x)),
      y: -1.5,
      fighterId: f.id,
      archetype: sim.fighters[winnerId].archetype,
      intensity: 1,
    });
  }
}

function resolveCombatInteractions(sim: SimState): void {
  const f0 = sim.fighters[0]; const f1 = sim.fighters[1];
  const hb0 = getActiveHitbox(f0); const hb1 = getActiveHitbox(f1);
  const hurt0 = getHurtbox(f0); const hurt1 = getHurtbox(f1);

  if (hb0 && hb1 && !f0.hasHitThisMove && !f1.hasHitThisMove && rectsOverlap(hb0, hb1)) {
    f0.hasHitThisMove = true; f1.hasHitThisMove = true;
    enterState(f0, 'clash', 'Clash!'); enterState(f1, 'clash', 'Clash!');
    const pushDir = f0.x <= f1.x ? -1 : 1;
    f0.vx = pushDir * 10.5; f1.vx = -pushDir * 10.5; f0.vy = 2.8; f1.vy = 2.8;
    f0.grounded = false; f1.grounded = false;
    sim.hitstopFrames = 7; sim.cameraTrauma = Math.min(1, sim.cameraTrauma + 0.72); sim.cameraZoomPulse = Math.max(sim.cameraZoomPulse, 0.45);
    sim.stats.clashes += 1;
    const w0 = !f0.weaponDropped && getFighterMeta(f0.archetype).weapon !== 'none';
    const w1 = !f1.weaponDropped && getFighterMeta(f1.archetype).weapon !== 'none';
    pushEvent(sim, {
      type: 'clash',
      x: (hb0.x + hb1.x) * 0.5,
      y: (hb0.y + hb1.y) * 0.5,
      archetype: w0 ? f0.archetype : f1.archetype,
      isWeaponClash: w0 || w1,
      intensity: w0 && w1 ? 1.25 : 1,
    });
    return;
  }

  for (const [atk, def] of [[f0, f1], [f1, f0]] as const) {
    if (atk.hasHitThisMove || def.state === 'ko') continue;
    const liveHb = getActiveHitbox(atk);
    const liveHurt = getHurtbox(def);
    if (!liveHb || !rectsOverlap(liveHb, liveHurt)) continue;
    const move = getMoveData(atk.archetype, atk.state);
    if (!move) continue;
    // Cinema Perfect Dodge: dashing with i-frames or sliding cleanly beneath a live strike grants slow-mo + meter + counter-speed!
    const isDashEvade = def.state === 'dash' && def.invulnFrames > 0;
    const isSlideEvade =
      def.state === 'slide' &&
      def.stateFrame < ((atk.lowCounterFrames ?? 0) > 0 || move.smearStyle === 'sweep' ? 6 : 11);
    if (isDashEvade || isSlideEvade) {
      if ((def.perfectDodgeCooldown ?? 0) <= 0) {
        def.perfectDodgeCooldown = 48;
        def.meter = Math.min(100, def.meter + 15 * def.meterMult);
        def.hasteFrames = Math.max(def.hasteFrames, 95);
        sim.slowMoFrames = Math.max(sim.slowMoFrames, 14);
        sim.cameraZoomPulse = Math.max(sim.cameraZoomPulse, 0.36);
        sim.afterimages.push({
          fighterId: def.id,
          archetype: def.archetype,
          x: def.x,
          y: def.y,
          facing: def.facing,
          state: def.state,
          life: 0,
          maxLife: 0.36,
        });
        pushEvent(sim, {
          type: 'perfectDodge',
          x: def.x,
          y: def.y + 1.0,
          dir: def.facing,
          fighterId: def.id,
          archetype: def.archetype,
          intensity: 0.95,
          label: 'PERFEKT AUSGEWICHEN!',
        });
      }
      continue;
    }
    if (def.invulnFrames > 0) continue;
    atk.hasHitThisMove = true;
    const hitDir: 1 | -1 = Math.abs(def.x - atk.x) < 0.15 ? atk.facing : def.x >= atk.x ? 1 : -1;
    if (atk.state === 'grab') {
      atk.meter = Math.min(100, atk.meter + move.meterGain * atk.meterMult);
      const atkMeta = getFighterMeta(atk.archetype);
      // Grabs cleanly break passive standing guard!
      if (def.state === 'block') {
        def.shieldBlockEngaged = false;
        def.shieldBlockedHitThisGuard = false;
        enterState(def, 'hitstun', 'Guard Broken');
      }
      if (hasFighterAbility(atkMeta, 'grab_freeze')) {
        const freezeDmg = 7;
        def.hp = sim.mode === 'training' ? Math.max(20, def.hp - freezeDmg) : Math.max(1, def.hp - freezeDmg);
        def.flashFrames = 6;
        def.vx = 0;
        def.vy = 0;
        def.trappedFrames = 56;
        enterState(atk, 'throw', 'Sign Freeze!');
        enterState(def, 'trapped', 'Grab Freeze!');
        sim.hitstopFrames = Math.max(sim.hitstopFrames, 5);
        sim.cameraTrauma = Math.min(1, sim.cameraTrauma + 0.34);
        pushEvent(sim, {
          type: 'frostFreeze',
          x: def.x,
          y: def.y + 1.1,
          dir: hitDir,
          fighterId: atk.id,
          archetype: atk.archetype,
          damage: freezeDmg,
          intensity: 0.95,
        });
        maybeTriggerWeaponPlant(sim, def);
      } else {
        const throwMove = getMoveData(atk.archetype, 'throw');
        enterState(atk, 'throw', 'Throw!');
        applyDamageAndKnockback(
          sim,
          atk,
          def,
          throwMove?.damage ?? 9,
          0,
          throwMove?.hitstun ?? 26,
          0,
          throwMove?.hitstop ?? 6,
          throwMove?.knockbackX ?? 12.8,
          throwMove?.knockbackY ?? 6.5,
          true,
          hitDir,
          false,
        );
      }
    } else {
      const meterAntiSpam = atk.archetype !== 'ink' && atk.repeatCount >= 3 ? 0.55 : 1.0;
      atk.meter = Math.min(100, atk.meter + move.meterGain * atk.meterMult * meterAntiSpam);
      applyDamageAndKnockback(sim, atk, def, move.damage, move.chipDamage, move.hitstun, move.blockstun, move.hitstop, move.knockbackX, move.knockbackY, move.triggersRagdoll, hitDir, atk.state === 'finisher');
    }
  }

  // Allow sliding fighters to pass cleanly THROUGH the opponent without body-blocking!
  if (
    f0.state !== 'ko' &&
    f1.state !== 'ko' &&
    f0.state !== 'mantle' &&
    f1.state !== 'mantle' &&
    f0.state !== 'slide' &&
    f1.state !== 'slide'
  ) {
    const dx = f1.x - f0.x;
    if (Math.abs(f1.y - f0.y) < 1.5 && Math.abs(dx) < 0.72) {
      const sep = (0.72 - Math.abs(dx)) * 0.5;
      const dir = dx >= 0 ? 1 : -1;
      const halfW = getArenaHalfWidth(sim.stage.theme);
      f0.x -= dir * sep;
      f1.x += dir * sep;
      if (f0.grounded && f0.state !== 'run') f0.x = Math.max(-halfW + 0.08, Math.min(halfW - 0.08, f0.x));
      if (f1.grounded && f1.state !== 'run') f1.x = Math.max(-halfW + 0.08, Math.min(halfW - 0.08, f1.x));
    }
  }
}

function stepPropsAndShards(sim: SimState): void {
  const f0 = sim.fighters[0]; const f1 = sim.fighters[1];
  sanitizeHeldProps(sim, f0);
  sanitizeHeldProps(sim, f1);
  const hb0 = getActiveHitbox(f0); const hb1 = getActiveHitbox(f1);
  const simTime = sim.frame * FIXED_DT;
  const layout = getArenaLayout(sim.stage.theme);
  const segs = layout.floorSegments;
  const plats = getArenaPlatforms(sim.stage.theme, simTime);
  const halfW = layout.halfWidth;

  for (const prop of sim.props) {
    if (prop.broken) continue;
    if (prop.flashFrames > 0) prop.flashFrames -= 1;
    if (prop.heldBy !== null) {
      const holder = sim.fighters[prop.heldBy];
      const slot = Math.max(0, holder.grabbedPropIds.indexOf(prop.id));
      prop.x = holder.x;
      prop.y = holder.y + 1.62 + slot * 0.82; // Sit snugly in the scaled stickman's raised hands!
      prop.vx = 0; prop.vy = 0; prop.angle = 0; prop.grounded = false; continue;
    }
    const propRect: Rect2D = { x: prop.x, y: prop.y + prop.h * 0.5, w: prop.w, h: prop.h };

    for (const [attacker, hb] of [[f0, hb0], [f1, hb1]] as const) {
      if (hb && rectsOverlap(hb, propRect) && prop.flashFrames === 0) {
        const move = getMoveData(attacker.archetype, attacker.state);
        const dmg = move ? move.damage : 10;
        prop.hp -= dmg; prop.flashFrames = 8; prop.vx = attacker.facing * (7 + dmg * 0.35); prop.vy = 4.2; prop.angVel = -attacker.facing * 9; prop.grounded = false; prop.thrownBy = attacker.id;
        sim.cameraTrauma = Math.min(1, sim.cameraTrauma + 0.18);
        if (prop.hp <= 0) {
          prop.broken = true; sim.stats.propsShattered += 1;
          spawnShards(sim, prop, attacker.facing, prop.kind === 'glass' ? 14 : 9);
          pushEvent(sim, { type: 'propBreak', x: prop.x, y: prop.y + prop.h * 0.5, dir: attacker.facing, propKind: prop.kind, intensity: 0.8 });
        } else {
          pushEvent(sim, { type: 'propHit', x: prop.x, y: prop.y + prop.h * 0.5, dir: attacker.facing, propKind: prop.kind });
        }
      }
    }
    if (prop.broken) continue;

    for (const f of sim.fighters) {
      if ((f.state === 'knockback' || f.state === 'ko') && rectsOverlap(getHurtbox(f), propRect)) {
        const spd = Math.hypot(f.vx, f.vy);
        if (spd > 6.5 && prop.flashFrames === 0) {
          prop.hp -= spd * 1.4; prop.flashFrames = 8;
          if (prop.hp <= 0) {
            prop.broken = true; sim.stats.propsShattered += 1;
            spawnShards(sim, prop, f.vx >= 0 ? 1 : -1, prop.kind === 'glass' ? 16 : 9);
            sim.cameraTrauma = Math.min(1, sim.cameraTrauma + 0.35);
            pushEvent(sim, { type: 'propBreak', x: prop.x, y: prop.y + prop.h * 0.5, dir: f.vx >= 0 ? 1 : -1, propKind: prop.kind, intensity: 1 });
          } else { prop.vx = f.vx * 0.85; prop.vy = 4; prop.grounded = false; }
        }
      }
    }
    if (prop.broken) continue;

    const prevX = prop.x;
    const prevY = prop.y;
    prop.vy += BASE_GRAVITY * sim.stage.gravityScale * 0.85 * FIXED_DT;
    prop.x += prop.vx * FIXED_DT;
    prop.y += prop.vy * FIXED_DT;
    prop.angle += prop.angVel * FIXED_DT;
    prop.grounded = false;

    // Swept thrown-prop hit check against live, vulnerable opponent (prevents fast-throw tunneling & ghost hits on KO/invuln)
    if (prop.thrownBy !== null && prop.flashFrames < 8 && Math.hypot(prop.vx, prop.vy) > 5.5) {
      const target = sim.fighters[prop.thrownBy === 0 ? 1 : 0];
      if (target.state !== 'ko' && target.invulnFrames === 0) {
        const targetHurt = getHurtbox(target);
        const curRect: Rect2D = { x: prop.x, y: prop.y + prop.h * 0.5, w: prop.w, h: prop.h };
        const midRect: Rect2D = { x: (prevX + prop.x) * 0.5, y: (prevY + prop.y) * 0.5 + prop.h * 0.5, w: prop.w, h: prop.h };
        if (rectsOverlap(curRect, targetHurt) || rectsOverlap(midRect, targetHurt)) {
          const attacker = sim.fighters[prop.thrownBy];
          const hitDir: 1 | -1 = prop.vx >= 0 ? 1 : -1;
          const carryMult = hasFighterAbility(getFighterMeta(attacker.archetype), 'double_carry') ? 1.25 : 1.0;
          applyDamageAndKnockback(sim, attacker, target, Math.round((prop.kind === 'pipe' ? 15 : 12) * carryMult), 2, 22, 10, 5, 9.0 * carryMult, 4.5, true, hitDir, false);
          prop.hp = 0; prop.broken = true; sim.stats.propsShattered += 1;
          spawnShards(sim, prop, hitDir, prop.kind === 'glass' ? 14 : 10);
          pushEvent(sim, { type: 'propBreak', x: prop.x, y: prop.y + prop.h * 0.5, dir: hitDir, propKind: prop.kind, intensity: 0.9 });
          continue;
        }
      }
    }

    // 1. Floor landing ONLY when descending onto a floor segment from above (never snap upward through an island!)
    const propSeg = findFloorSegmentAt(prop.x, sim.stage.theme, 0.12);
    const propFloorY = propSeg?.y ?? ARENA_FLOOR_Y;
    if (propSeg && prop.vy <= 0 && prevY >= propFloorY - 0.16 && prop.y <= propFloorY) {
      prop.y = propFloorY;
      if (prop.vy < -4.5) {
        prop.vy = -prop.vy * 0.35; prop.vx *= 0.78; prop.angVel *= 0.6;
        if (prop.thrownBy !== null && prop.kind === 'glass') {
          prop.broken = true; sim.stats.propsShattered += 1; spawnShards(sim, prop, 0, 12);
          pushEvent(sim, { type: 'propBreak', x: prop.x, y: prop.y + prop.h * 0.5, propKind: prop.kind });
        }
      } else {
        prop.vy = 0; prop.vx *= 0.84; prop.angVel *= 0.75; prop.angle *= 0.85; prop.grounded = true;
        if (Math.abs(prop.vx) < 0.8) prop.thrownBy = null;
      }
    } else if (prop.vy <= 0.6) {
      // 2. Elevated / moving platform landing
      for (const plat of plats) {
        const vel = getPlatformVelocityAt(plat, simTime);
        const tol = Math.abs(vel.vy) * FIXED_DT + 0.16;
        if (
          Math.abs(prop.x - plat.x) <= plat.w * 0.5 + prop.w * 0.3 &&
          prevY >= plat.y - tol &&
          prop.y <= plat.y + Math.max(0, vel.vy * FIXED_DT)
        ) {
          prop.y = plat.y;
          prop.x += vel.vx * FIXED_DT;
          prop.vy = 0; prop.vx *= 0.84; prop.angVel *= 0.75; prop.angle *= 0.85; prop.grounded = true;
          if (Math.abs(prop.vx) < 0.8) prop.thrownBy = null;
          break;
        }
      }
    }

    // 3. Solid island side-wall exclusion: props below deck level NEVER enter or glitch inside any island slab!
    for (const s of segs) {
      const sTop = s.y ?? ARENA_FLOOR_Y;
      if (prop.y < sTop - 0.04) {
        const segLeft = s.x - s.w * 0.5 - prop.w * 0.5;
        const segRight = s.x + s.w * 0.5 + prop.w * 0.5;
        if (prop.x > segLeft && prop.x < segRight) {
          const pushLeft =
            prevX <= segLeft + 0.1
              ? true
              : prevX >= segRight - 0.1
                ? false
                : Math.abs(prop.x - segLeft) <= Math.abs(prop.x - segRight);
          prop.x = pushLeft ? segLeft : segRight;
          prop.vx = (pushLeft ? -1 : 1) * Math.max(1.6, Math.abs(prop.vx) * 0.45);
          prop.angVel *= -0.55;
          prop.grounded = false;
        }
      }
    }

    // 4. Outer boundary: only bounce inside walls on noRingOut arenas; on floating islands let off-edge props fall cleanly!
    if (layout.noRingOut) {
      const limit = halfW - prop.w * 0.5;
      if (prop.x < -limit) { prop.x = -limit; prop.vx = Math.abs(prop.vx) * 0.55; }
      else if (prop.x > limit) { prop.x = limit; prop.vx = -Math.abs(prop.vx) * 0.55; }
      if (prop.y < ARENA_FLOOR_Y) {
        prop.y = ARENA_FLOOR_Y;
        prop.vy = 0;
        prop.grounded = true;
      }
    } else if (prop.y < RING_OUT_Y || Math.abs(prop.x) > halfW + 6.5) {
      prop.broken = true;
    }
  }

  for (let i = sim.shards.length - 1; i >= 0; i--) {
    const s = sim.shards[i]; s.life += FIXED_DT;
    if (s.life >= s.maxLife || s.y < RING_OUT_Y) { sim.shards.splice(i, 1); continue; }
    const prevSY = s.y;
    s.vy += BASE_GRAVITY * 0.75 * FIXED_DT; s.x += s.vx * FIXED_DT; s.y += s.vy * FIXED_DT; s.z += s.vz * FIXED_DT; s.angle += s.angVel * FIXED_DT;
    const shardSeg = findFloorSegmentAt(s.x, sim.stage.theme, 0.08);
    const shardTop = shardSeg?.y ?? ARENA_FLOOR_Y;
    if (shardSeg && s.vy <= 0 && prevSY >= shardTop - 0.12 && s.y <= shardTop + 0.05) {
      s.y = shardTop + 0.05; s.vy = -s.vy * 0.35; s.vx *= 0.75; s.vz *= 0.75; s.angVel *= 0.65;
    }
  }
}

function stepTrapsProjectilesAndAfterimages(sim: SimState): void {
  for (let i = sim.traps.length - 1; i >= 0; i--) {
    const t = sim.traps[i]; t.life += FIXED_DT;
    if (t.life >= t.maxLife) { sim.traps.splice(i, 1); continue; }
    if (!t.triggered) {
      t.x += t.vx * FIXED_DT;
      const target = sim.fighters[t.ownerId === 0 ? 1 : 0];
      if (rectsOverlap({ x: t.x, y: t.y, w: t.w, h: t.h }, getHurtbox(target)) && target.invulnFrames === 0 && target.state !== 'ko') {
        const hitDir: 1 | -1 = t.vx >= 0 ? 1 : -1;
        const isBlocking = target.state === 'block' && target.facing !== hitDir;
        if (isBlocking && target.stateFrame <= PARRY_WINDOW_FRAMES) {
          t.triggered = true; t.vx = 0; t.life = t.maxLife;
          enterState(target, 'parry', 'Parry!');
          target.invulnFrames = 14;
          target.meter = Math.min(100, target.meter + 20 * target.meterMult);
          sim.stats.parries[target.id] += 1;
          sim.cameraTrauma = Math.min(1, sim.cameraTrauma + 0.4);
          pushEvent(sim, { type: 'parry', x: target.x, y: target.y + 1.2, dir: hitDir, fighterId: target.id, archetype: target.archetype, intensity: 0.9 });
          continue;
        }
        if (isBlocking) {
          t.triggered = true; t.vx = 0; t.life = t.maxLife;
          target.stunFrames = 12;
          target.vx = hitDir * 4.5;
          target.flashFrames = 3;
          target.meter = Math.min(100, target.meter + 6 * target.meterMult);
          pushEvent(sim, { type: 'block', x: target.x, y: target.y + 1.2, dir: hitDir, fighterId: target.id, intensity: 0.5 });
          continue;
        }
        t.triggered = true; t.vx = 0; t.x = target.x; t.y = target.y + 1.05; t.maxLife = Math.min(t.maxLife, t.life + 1.05);
        const trapOwner = sim.fighters[t.ownerId];
        enterState(target, 'trapped', 'Frozen!');
        target.trappedFrames = 84;
        target.vx = 0; target.vy = 0;
        const prevHp = target.hp;
        target.hp = sim.mode === 'training' ? Math.max(20, target.hp - 8) : Math.max(1, target.hp - 8);
        target.flashFrames = 5; sim.cameraTrauma = Math.min(1, sim.cameraTrauma + 0.35);
        pushEvent(sim, {
          type: 'trapHit',
          x: t.x,
          y: t.y,
          fighterId: t.ownerId,
          archetype: trapOwner.archetype,
          damage: Math.max(0, prevHp - target.hp),
        });
        maybeTriggerWeaponPlant(sim, target);
      }
    }
  }

  const halfWProj = getArenaHalfWidth(sim.stage.theme);
  for (let i = sim.projectiles.length - 1; i >= 0; i--) {
    const pr = sim.projectiles[i]; pr.life += FIXED_DT;
    if (pr.boomerang && !pr.returned && pr.life >= pr.maxLife * 0.36) {
      pr.returned = true;
      pr.vx = -pr.vx * 1.08;
      pushEvent(sim, { type: 'swing', x: pr.x, y: pr.y, dir: Math.sign(pr.vx), fighterId: pr.ownerId, archetype: pr.archetype, intensity: 0.7 });
    }
    pr.x += pr.vx * FIXED_DT;
    if (pr.life >= pr.maxLife || Math.abs(pr.x) > halfWProj + 1) {
      sim.projectiles.splice(i, 1); continue;
    }
    const target = sim.fighters[pr.ownerId === 0 ? 1 : 0];
    const prRect: Rect2D = { x: pr.x, y: pr.y, w: pr.w, h: pr.h };
    // Opposing projectiles clash cleanly mid-air!
    let clashedProj = false;
    for (let j = i - 1; j >= 0; j--) {
      const other = sim.projectiles[j];
      if (other.ownerId === pr.ownerId) continue;
      if (rectsOverlap(prRect, { x: other.x, y: other.y, w: other.w, h: other.h })) {
        pushEvent(sim, { type: 'clash', x: (pr.x + other.x) * 0.5, y: (pr.y + other.y) * 0.5, archetype: pr.archetype, intensity: 0.8 });
        sim.projectiles.splice(i, 1);
        sim.projectiles.splice(j, 1);
        i = Math.min(i, sim.projectiles.length);
        clashedProj = true;
        break;
      }
    }
    if (clashedProj) continue;
    if (target.state !== 'ko' && target.invulnFrames === 0 && rectsOverlap(prRect, getHurtbox(target))) {
      const atk = sim.fighters[pr.ownerId];
      const atkMeta = getFighterMeta(atk.archetype);
      const hitDir: 1 | -1 = pr.vx >= 0 ? 1 : -1;
      const isBlockingProj = target.state === 'block' && target.facing !== hitDir;
      if (isBlockingProj && target.stateFrame <= PARRY_WINDOW_FRAMES) {
        pr.ownerId = target.id;
        pr.vx = -pr.vx * 1.2;
        pr.life = 0;
        pr.damage += 3;
        pr.x = target.x + target.facing * 0.55;
        target.shieldFlashFrames = 12;
        target.meter = Math.min(100, target.meter + 12 * target.meterMult);
        sim.hitstopFrames = Math.max(sim.hitstopFrames, 5);
        sim.cameraTrauma = Math.min(1, sim.cameraTrauma + 0.38);
        sim.stats.parries[target.id] += 1;
        pushEvent(sim, { type: 'parry', x: target.x + target.facing * 0.45, y: pr.y, dir: target.facing, fighterId: target.id, archetype: target.archetype, intensity: 1.0 });
        continue;
      }
      const isChainBolt = hasFighterAbility(atkMeta, 'chain_lightning');
      const isCyclone = hasFighterAbility(atkMeta, 'cyclone_staff');
      const isArrow = pr.style === 'arrow';
      if (isChainBolt) atk.meter = Math.min(100, atk.meter + 8);
      applyDamageAndKnockback(
        sim, atk, target, pr.damage, isArrow ? 4 : 3,
        isChainBolt ? 24 : isArrow ? 22 : 20, 11, 5,
        isCyclone ? 9.4 : isArrow ? 11.2 : 10.5,
        isCyclone ? 6.8 : 4.2,
        true, hitDir, false,
      );
      if (isChainBolt && !isBlockingProj && target.hp > 0) {
        target.shockTicks = 2;
        target.shockTimer = 10;
        pushEvent(sim, { type: 'chainLightning', x: target.x, y: target.y + 1.15, dir: hitDir, fighterId: atk.id, archetype: atk.archetype, intensity: 1.0 });
      }
      sim.projectiles.splice(i, 1);
      continue;
    }
    for (const prop of sim.props) {
      if (prop.broken || prop.heldBy !== null) continue;
      if (rectsOverlap(prRect, { x: prop.x, y: prop.y + prop.h * 0.5, w: prop.w, h: prop.h })) {
        prop.hp -= pr.damage;
        prop.flashFrames = 8;
        if (prop.hp <= 0) {
          prop.broken = true; sim.stats.propsShattered += 1;
          spawnShards(sim, prop, pr.vx >= 0 ? 1 : -1, prop.kind === 'glass' ? 14 : 8);
          pushEvent(sim, { type: 'propBreak', x: prop.x, y: prop.y + prop.h * 0.5, propKind: prop.kind });
        } else {
          pushEvent(sim, { type: 'propHit', x: prop.x, y: prop.y + prop.h * 0.5, dir: pr.vx >= 0 ? 1 : -1, propKind: prop.kind });
        }
        sim.projectiles.splice(i, 1); break;
      }
    }
  }

  for (let i = sim.afterimages.length - 1; i >= 0; i--) {
    const a = sim.afterimages[i]; a.life += FIXED_DT;
    if (a.life >= a.maxLife) sim.afterimages.splice(i, 1);
  }
}

export function computeAiInput(sim: SimState, ai: FighterState, player: FighterState): InputActions {
  const input = createEmptyInput();
  if (sim.mode === 'training' || sim.roundBannerFrames > 20 || ai.state === 'ko') return input;

  const aiMeta = getFighterMeta(ai.archetype);
  const halfW = getArenaHalfWidth(sim.stage.theme);
  const segs = getArenaFloorSegments(sim.stage.theme);
  const overSolidFloor = findFloorSegmentAt(ai.x, sim.stage.theme, 0.25) !== null;
  // Priority 1: Recover back onto the nearest solid island segment if over a chasm or past the outer ledge!
  if (!ai.grounded && (!overSolidFloor || Math.abs(ai.x) > halfW - 0.65)) {
    let bestSegX = 0;
    let bestDist = Infinity;
    for (const s of segs) {
      const d = Math.abs(ai.x - s.x);
      if (d < bestDist) { bestDist = d; bestSegX = s.x; }
    }
    if (ai.x > bestSegX) input.left = true; else input.right = true;
    if (aiMeta.canFly && ai.y < 1.2 && ai.flightFuel > 5) input.up = true;
    else if (ai.y < 0.4 && ai.vy < 1.8 && ai.airJumpsLeft > 0) input.jumpPressed = true;
    return input;
  }

  // Gradual, fair skill curve: starts genuinely forgiving/dumb early on, improves in tiny increments
  // toward medium-skilled, staying slightly below, at, or just slightly above the player's actual skill.
  const isRoundOne = sim.roundNumber <= 1;
  const isBoss = sim.stage.isBoss || ai.archetype === 'boss_prime';
  const prof = sim.aiProfile;
  const calibratedSkill = prof.skillRating ?? 0.14;
  const baseSkill = isBoss ? Math.max(0.76, ai.aiDifficulty) : ai.aiDifficulty * 0.55 + calibratedSkill * 0.45;
  const tinyRoundGrowth = isRoundOne ? 0 : Math.min(0.14, (sim.roundNumber - 1) * 0.065);
  const tinyLearnedGrowth = Math.min(0.12, prof.matchesLearned * 0.008 + prof.roundsLearned * 0.012);
  const aggro = isBoss
    ? Math.min(1.18, Math.max(0.54, baseSkill + tinyRoundGrowth))
    : Math.min(0.92, Math.max(0.15, baseSkill + tinyRoundGrowth + tinyLearnedGrowth));

  const dx = player.x - ai.x;
  const dist = Math.abs(dx);
  const dy = player.y - ai.y;
  const towardRight = dx > 0;
  ai.aiDecisionTimer -= 1;

  // Live in-round study & imitation (activates after observing player in Round 1 or from Round 2+)
  const studyReady = !isRoundOne || sim.roundHabits.frames >= 240;
  const playerThrowsOften = studyReady && (sim.roundHabits.grabs >= 2 || prof.propFreq >= 0.16);
  const playerJumpsOften = studyReady && (sim.roundHabits.jumps >= 5 || prof.jumpFreq >= 0.24);
  const playerSlidesOften = studyReady && (sim.roundHabits.slides >= 3 || prof.slideFreq >= 0.2);
  const playerSpecialsOften = studyReady && (sim.roundHabits.specials >= 2 || prof.projFreq >= 0.2);

  // Smart platform drop-through when opponent is directly below AI on the deck
  if (ai.grounded && ai.y > ARENA_FLOOR_Y + 0.5 && dy < -1.1 && dist < 3.6 && (sim.frame % 22 === 0)) {
    input.down = true;
    return input;
  }

  // If currently climbing a ladder, keep climbing toward opponent's elevation!
  if (ai.state === 'climb') {
    if (dy > 0.25) input.up = true;
    else if (dy < -0.5) input.down = true;
    else if (towardRight) input.right = true; else input.left = true;
    return input;
  }

  // Adapt to incoming projectiles (block or jump over)
  const incomingProj = sim.projectiles.some((pr) => pr.ownerId !== ai.id && Math.abs(pr.x - ai.x) < 4.6);
  if (incomingProj && aggro > 0.36 && (prof.projFreq > 0.14 || (sim.frame % 4 === 0))) {
    if (aggro > 0.62 && sim.frame % 2 === 0) { input.jumpPressed = true; return input; }
    input.blockHeld = true; return input;
  }

  // Counter player slides (crouch-bend downward strike when close, or jump over)
  if (player.state === 'slide' && dist < 3.4 && aggro > 0.38) {
    if (dist < 2.2 && sim.frame % 3 === 0) { input.lightPressed = true; return input; }
    if (ai.grounded && sim.frame % 2 === 0) { input.jumpPressed = true; return input; }
  }

  // IMITATION: If player likes grabbing/throwing props, AI actively hunts props and throws them back!
  if (playerThrowsOften && ai.grabbedPropIds.length === 0 && dist > 1.8) {
    let bestProp: ArenaProp | null = null;
    let bestPropDist = 6.2;
    for (const p of sim.props) {
      if (p.broken || p.heldBy !== null || p.kind === 'glass') continue;
      const pd = Math.hypot(p.x - ai.x, p.y - ai.y);
      if (pd < bestPropDist) { bestPropDist = pd; bestProp = p; }
    }
    if (bestProp) {
      if (bestPropDist < 1.65) {
        input.grabPressed = true;
        return input;
      }
      if (bestProp.x > ai.x) input.right = true; else input.left = true;
      return input;
    }
  }
  if (ai.grabbedPropIds.length > 0 && dist > 2.0 && dist < 8.5) {
    input.heavyPressed = true;
    return input;
  }

  // Edge safety: smart AI avoids walking blindly off the cliff
  if (Math.abs(ai.x) > halfW - 1.0 && aggro > 0.34) {
    if (ai.x > 0) input.left = true; else input.right = true;
    return input;
  }

  if (ai.aiDecisionTimer <= 0) {
    ai.aiDecisionTimer = Math.max(11, Math.round(36 - aggro * 22)) + (sim.frame % 14);
    const finisherMod = Math.max(3, Math.round(8 - aggro * 4.5));
    if (ai.meter >= 50 && dist < 3.6 && (sim.frame % finisherMod === 0)) {
      input.finisherPressed = true; return input;
    }
    const specMod = playerSpecialsOften ? 3 : Math.max(3, Math.round(8 - aggro * 4.2));
    if (ai.meter >= 25 && dist > 2.2 && dist < 7.4 && (sim.frame % specMod === 0)) {
      input.specialPressed = true; return input;
    }
    if (ai.grabbedPropId === null && findGrabbableProp(sim, ai) && (sim.frame % (playerThrowsOften ? 4 : 13) === 0)) {
      input.grabPressed = true; return input;
    }
  }

  // Reactive guard & manual block timing (scaled cleanly by gradual aggro so early AI rarely blocks!)
  const guardBoost = prof.attackFreq > 0.42 ? 0.1 : 0;
  const effGuard = Math.max(0.2, aggro + guardBoost);
  const blockPeriod = Math.max(3, Math.round(7.5 / effGuard));
  if (isAttackState(player.state) && dist < 2.8 && (sim.roundNumber >= 2 || isBoss) && aggro > 0.32 && (sim.frame % blockPeriod === 0)) {
    input.blockHeld = true; return input;
  }

  // Smart Platform / Jump-Pad / Ladder Vertical Play!
  const wantsHighGround = dy > 1.05 || (ai.grounded && aggro > 0.28 && sim.frame % 220 < 28 && dist > 2.8);
  if (wantsHighGround) {
    const ladders = getArenaLadders(sim.stage.theme);
    const bestLadder = ladders.find((l) => Math.abs(l.x - ai.x) < 3.6 && ai.y < l.yTop - 0.3);
    if (bestLadder) {
      if (Math.abs(ai.x - bestLadder.x) < 0.62) {
        input.up = true;
        return input;
      }
      if (bestLadder.x > ai.x) input.right = true; else input.left = true;
      return input;
    }
    const pads = getArenaJumpPads(sim.stage.theme);
    const nearPad = pads.find((pad) => Math.abs(pad.x - ai.x) < 4.2 && Math.abs(pad.y - ai.y) < 0.5);
    if (nearPad && Math.abs(nearPad.x - ai.x) > 0.35) {
      if (nearPad.x > ai.x) input.right = true; else input.left = true;
      return input;
    }
    const plats = getArenaPlatforms(sim.stage.theme, sim.frame * FIXED_DT);
    const reachablePlat = plats.find(
      (pl) => pl.y > ai.y + 0.6 && pl.y - ai.y <= 3.1 && Math.abs(pl.x - ai.x) < pl.w * 0.5 + 2.4,
    );
    if (reachablePlat) {
      if (Math.abs(reachablePlat.x - ai.x) > reachablePlat.w * 0.35) {
        if (reachablePlat.x > ai.x) input.right = true; else input.left = true;
      }
      if (ai.grounded && sim.frame % 16 === 0) {
        input.jumpPressed = true;
      }
      return input;
    }
  }

  // IMITATION: Jump-attacks when player jumps often
  if (playerJumpsOften && ai.grounded && dist > 1.8 && dist < 4.4 && sim.frame % 36 === 0) {
    if (towardRight) input.right = true; else input.left = true;
    input.jumpPressed = true;
    return input;
  }

  // Midair attack when jumping near opponent
  if (!ai.grounded && dist < 2.6 && Math.abs(dy) < 1.6 && sim.frame % 10 === 0) {
    input.lightPressed = true;
    return input;
  }

  const strikeReach = isBoss ? 2.6 : 2.22;
  if (dist < strikeReach) {
    if ((ai.state === 'light1' || ai.state === 'light2') && ai.hasHitThisMove && aggro > 0.42) {
      if (ai.state === 'light2' && (sim.frame % 4 === 0) && aggro > 0.62) input.heavyPressed = true;
      else input.lightPressed = true;
    } else if (sim.frame % Math.max(11, Math.round(46 - aggro * 32)) === 0) {
      if ((sim.frame % 38) < 11) input.heavyPressed = true;
      else input.lightPressed = true;
    }
    if (aiMeta.canDash && dist < 1.1 && aggro > 0.45 && (sim.frame % Math.max(34, Math.round(78 / Math.max(0.35, aggro))) === 0)) {
      input.dashPressed = true;
    }
    return input;
  }

  if (towardRight) input.right = true; else input.left = true;
  // Smart chasm jump: if walking toward a center gap between islands, jump cleanly across!
  if (ai.grounded && ai.y <= ARENA_FLOOR_Y + 0.15) {
    const probeX = ai.x + (towardRight ? 1.15 : -1.15);
    if (!findFloorSegmentAt(probeX, sim.stage.theme, 0.08)) {
      input.jumpPressed = true;
    }
  }
  // IMITATION: Slide approach when player slides frequently (or on medium+ AI)
  if (aiMeta.canSlide && dist > 3.2 && dist < 6.2 && (playerSlidesOften ? sim.frame % 34 === 0 : aggro > 0.46 && sim.frame % 72 === 0)) {
    input.slidePressed = true;
  }
  return input;
}

export function stepSim(sim: SimState, p1Input: InputActions, p2Input: InputActions): SimEvent[] {
  sim.events.length = 0;
  if (sim.matchOver) return sim.events;

  sim.cameraTrauma = Math.max(0, sim.cameraTrauma - 0.032);
  sim.cameraZoomPulse = Math.max(0, sim.cameraZoomPulse - 0.045);

  if (sim.hitstopFrames > 0) {
    // Street Fighter-grade hitstop input buffering: capture button presses during freeze frames so combo cancels never drop
    captureBufferedInputs(sim.fighters[0], p1Input);
    captureBufferedInputs(sim.fighters[1], p2Input);
    sim.hitstopFrames -= 1;
    return sim.events;
  }

  if (sim.slowMoFrames > 0) {
    sim.slowMoFrames -= 1;
    sim.slowMoCounter = (sim.slowMoCounter + 1) % 3;
    if (sim.slowMoCounter !== 0) return sim.events;
  }

  sim.frame += 1;
  sim.stats.elapsedSeconds += FIXED_DT;

  if (sim.roundBannerFrames > 0) {
    sim.roundBannerFrames -= 1;
    if (sim.roundBannerFrames === 0 && (sim.fighters[0].state === 'ko' || sim.fighters[1].state === 'ko')) {
      const target = sim.stage.roundsToWin;
      if (sim.roundsWon[0] >= target || sim.roundsWon[1] >= target) {
        sim.matchOver = true; sim.winnerId = sim.roundsWon[0] >= target ? 0 : 1;
        pushEvent(sim, { type: 'roundEnd', x: 0, y: 1.5, fighterId: sim.winnerId });
        return sim.events;
      }
      sim.roundNumber += 1; resetRound(sim); return sim.events;
    }
  }

  if (sim.mode === 'speedrun') {
    if (sim.speedrunRemainingFrames !== undefined && sim.speedrunRemainingFrames > 0) {
      sim.speedrunRemainingFrames -= 1;
      if (sim.speedrunRemainingFrames <= 0) {
        sim.matchOver = true;
        sim.winnerId = 0;
        sim.roundBannerFrames = 120;
        sim.roundBannerText = 'ZEIT ABGELAUFEN!';
        pushEvent(sim, { type: 'roundEnd', x: 0, y: 1.5, fighterId: 0 });
        return sim.events;
      }
    }
    if (sim.speedrunMapTimer !== undefined) {
      sim.speedrunMapTimer -= 1;
      if (sim.speedrunMapTimer <= 0) {
        sim.speedrunMapTimer = 3600;
        const nextMap = pickNextRandomMap(sim.stage.theme);
        sim.stage.theme = nextMap.theme;
        sim.stage.gravityScale = nextMap.gravityScale;
        const nextLayout = getArenaLayout(nextMap.theme);
        // Safely relocate fighters if their X is over a new chasm and respawn props on solid segments!
        for (let idx = 0; idx < 2; idx++) {
          const fighter = sim.fighters[idx];
          if (!findFloorSegmentAt(fighter.x, nextMap.theme, 0.2) || fighter.y < 0) {
            fighter.x = nextLayout.spawnX[idx];
            fighter.y = Math.max(1.8, fighter.y);
            fighter.vx = 0;
            fighter.vy = 0;
            fighter.grounded = false;
          }
        }
        respawnArenaProps(sim);
        sim.roundBannerFrames = 60;
        sim.roundBannerText = 'ARENA WECHSEL!';
      }
    }
  }

  const frozenByIntro =
    sim.mode !== 'speedrun' &&
    sim.roundBannerFrames > 30 &&
    (sim.roundBannerText.startsWith('ROUND') ||
      sim.roundBannerText.startsWith('STAGE') ||
      sim.roundBannerText.startsWith('BOSS') ||
      sim.roundBannerText.startsWith('1v1'));
  const e1 = frozenByIntro ? createEmptyInput() : p1Input;
  const e2 = frozenByIntro ? createEmptyInput() : p2Input;

  if (!frozenByIntro && sim.mode !== 'training' && sim.mode !== 'speedrun' && sim.fighters[0].state !== 'ko' && sim.fighters[1].state !== 'ko') {
    if (sim.roundTimerFrames > 0) sim.roundTimerFrames -= 1;
    else {
      const winId: 0 | 1 = sim.fighters[0].hp / sim.fighters[0].maxHp >= sim.fighters[1].hp / sim.fighters[1].maxHp ? 0 : 1;
      sim.roundsWon[winId] += 1;
      if (sim.roundsWon[winId] >= sim.stage.roundsToWin) {
        sim.matchOver = true; sim.winnerId = winId;
        pushEvent(sim, { type: 'roundEnd', x: 0, y: 1.5, fighterId: winId });
      } else { sim.roundNumber += 1; resetRound(sim); }
      return sim.events;
    }
  }

  stepFighter(sim, sim.fighters[0], sim.fighters[1], e1);
  stepFighter(sim, sim.fighters[1], sim.fighters[0], e2);
  resolveCombatInteractions(sim);
  stepPropsAndShards(sim);
  stepTrapsProjectilesAndAfterimages(sim);

  return sim.events;
}

export function buildHudSnapshot(sim: SimState, phase: HudSnapshot['phase'], showHitboxes: boolean, impactFlash = 0): HudSnapshot {
  const f0 = sim.fighters[0]; const f1 = sim.fighters[1];
  const isIntroBanner =
    sim.roundBannerText.startsWith('ROUND') ||
    sim.roundBannerText.startsWith('STAGE') ||
    sim.roundBannerText.startsWith('BOSS') ||
    sim.roundBannerText.startsWith('1v1');
  let countdownText = '';
  if (isIntroBanner && sim.roundBannerFrames > 0) {
    if (sim.roundBannerFrames > 110) countdownText = '3';
    else if (sim.roundBannerFrames > 70) countdownText = '2';
    else if (sim.roundBannerFrames > 30) countdownText = '1';
    else countdownText = 'FIGHT!';
  }
  const p1Meta = getFighterMeta(f0.archetype);
  const p1MaxCarry = hasFighterAbility(p1Meta, 'double_carry') || hasFighterAbility(p1Meta, 'titan_armor') ? 2 : 1;
  const p1NearProp = f0.grabbedPropIds.length < p1MaxCarry && findGrabbableProp(sim, f0) !== null;
  return {
    phase, mode: sim.mode,
    stageId: sim.stage.id, stageTitle: sim.stage.title, chapterName: sim.stage.chapterName,
    theme: sim.stage.theme, variant: sim.stage.variant ?? 'classic', isBoss: sim.stage.isBoss, difficultyTier: sim.stage.difficultyTier,
    roundsToWin: sim.stage.roundsToWin,
    p1Hp: Math.round(f0.hp), p1MaxHp: f0.maxHp, p1GhostHp: f0.ghostHp, p1Meter: Math.round(f0.meter),
    p1Combo: f0.comboCount, p1Archetype: f0.archetype, p1Dimension: p1Meta.dimension,
    p1State: f0.state, p1StateFrame: f0.stateFrame, p1LastMove: f0.lastMoveLabel,
    p1HoldingProp: f0.grabbedPropIds.length > 0, p1HoldingCount: f0.grabbedPropIds.length,
    p1NearProp,
    p1CanFly: getFighterMeta(f0.archetype).canFly, p1FlightFuel: Math.round(f0.flightFuel),
    p1Slowed: f0.slowedFrames > 0,
    p1WeaponDropped: f0.weaponDropped,
    p1Awakened: Boolean(f0.awakened && (f0.awakeningFrames ?? 0) > 0),
    p1CanSeeHitboxes: Boolean(getFighterMeta(f0.archetype).canSeeHitboxes),
    p1SpecialCd: f0.specialCooldown,
    p1SpecialMaxCd: f0.archetype === 'ink' ? 34 : 64,
    p1Shield: f0.shield, p1ShieldHp: Math.round(f0.shieldHp), p1MaxShieldHp: f0.maxShieldHp,
    p1ShieldUsesLeft: f0.shieldUsesLeft, p1ShieldMaxUses: f0.shieldMaxUses, p1ShieldActive: f0.shieldBlockEngaged,
    p2Hp: Math.round(f1.hp), p2MaxHp: f1.maxHp, p2GhostHp: f1.ghostHp, p2Meter: Math.round(f1.meter),
    p2Combo: f1.comboCount, p2Archetype: f1.archetype, p2Dimension: getFighterMeta(f1.archetype).dimension,
    p2State: f1.state, p2StateFrame: f1.stateFrame, p2LastMove: f1.lastMoveLabel,
    p2HoldingProp: f1.grabbedPropIds.length > 0, p2HoldingCount: f1.grabbedPropIds.length,
    p2CanFly: getFighterMeta(f1.archetype).canFly, p2FlightFuel: Math.round(f1.flightFuel),
    p2Slowed: f1.slowedFrames > 0,
    p2WeaponDropped: f1.weaponDropped,
    p2Awakened: Boolean(f1.awakened && (f1.awakeningFrames ?? 0) > 0),
    p2Shield: f1.shield, p2ShieldHp: Math.round(f1.shieldHp), p2MaxShieldHp: f1.maxShieldHp,
    p2ShieldUsesLeft: f1.shieldUsesLeft, p2ShieldMaxUses: f1.shieldMaxUses, p2ShieldActive: f1.shieldBlockEngaged,
    roundsWon: [sim.roundsWon[0], sim.roundsWon[1]], roundNumber: sim.roundNumber,
    timerSeconds: sim.mode === 'speedrun' ? Math.ceil((sim.speedrunRemainingFrames ?? 0) / 60) : Math.ceil(sim.roundTimerFrames / 60),
    bannerText: sim.roundBannerFrames > 0 ? sim.roundBannerText : '',
    countdownText,
    winnerId: sim.winnerId,
    stats: {
      damageDealt: [sim.stats.damageDealt[0], sim.stats.damageDealt[1]],
      maxCombo: [sim.stats.maxCombo[0], sim.stats.maxCombo[1]],
      parries: [sim.stats.parries[0], sim.stats.parries[1]],
      clashes: sim.stats.clashes, propsShattered: sim.stats.propsShattered,
      ringOuts: [sim.stats.ringOuts[0], sim.stats.ringOuts[1]],
      elapsedSeconds: sim.stats.elapsedSeconds,
    },
    hitstopActive: sim.hitstopFrames > 0,
    showHitboxes: Boolean(getFighterMeta(f0.archetype).canSeeHitboxes) && showHitboxes,
    impactFlash,
    aiAdaptedFocus: sim.aiProfile.lastFocus,
    aiRoundsLearned: sim.aiProfile.roundsLearned,
    speedrunRemainingSeconds: sim.mode === 'speedrun' ? Math.ceil((sim.speedrunRemainingFrames ?? 0) / 60) : undefined,
    speedrunKOCount: sim.speedrunKOCount,
    speedrunStreak: sim.speedrunStreak,
  };
}
