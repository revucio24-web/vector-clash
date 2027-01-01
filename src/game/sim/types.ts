export type GameMode = 'campaign' | 'quick' | 'training' | 'endless' | 'daily' | 'speedrun' | 'versus';

export type FighterArchetype =
  | 'brawler'
  | 'stormblade'
  | 'ironbot'
  | 'crimson'
  | 'ink'
  | 'pictogram'
  | 'yellow'
  | 'shadow'
  | 'sunmonk'
  | 'kuro_flash'
  | 'pivot_lance'
  | 'prism_striker'
  | 'wind_chakram'
  | 'pyro_fist'
  | 'frost_axe'
  | 'optic_scout'
  | 'boss_prime'
  | 'kugel_bauch'
  | 'flitzer'
  | 'boxhandschuh'
  | 'schlaeger'
  | 'chrono_tick'
  | 'anchor_jack'
  | 'volt_whip'
  | 'grav_monk';

export type FighterDimension = '2d' | '3d';

export type RigStyle =
  | 'classic_2d'
  | 'sketch_frame'
  | 'thin_wire'
  | 'hero_thin'
  | 'armored_mech'
  | 'neon_glow'
  | 'ninja_scarf'
  | 'staff_robe'
  | 'voxel_retro'
  | 'boss_titan'
  | 'chubby_round'
  | 'glove_fighter'
  | 'clock_head'
  | 'pirate_captain'
  | 'whip_hunter'
  | 'gravity_halo';

export type AbilityKind =
  | 'energy_bow'
  | 'double_carry'
  | 'shadow_blink'
  | 'chain_lightning'
  | 'cyclone_staff'
  | 'berserker_rage'
  | 'frost_slide'
  | 'grab_freeze'
  | 'titan_armor'
  | 'counter_palm'
  | 'lance_vault'
  | 'prism_burst'
  | 'boomerang_ring'
  | 'ember_burst'
  | 'glacial_slam'
  | 'box_vision'
  | 'apex_overdrive'
  | 'belly_bounce'
  | 'turbo_dash'
  | 'haymaker_rush'
  | 'homerun_swing'
  | 'chrono_rewind'
  | 'anchor_hook'
  | 'whip_snare'
  | 'gravity_pull';

export type FightStyle =
  | 'street_boxer'
  | 'katana_iaido'
  | 'heavy_mech'
  | 'acrobat_kick'
  | 'sketch_flurry'
  | 'pictogram_mime'
  | 'brawler_heavy'
  | 'staff_monk'
  | 'ninja_dash'
  | 'kungfu_flash'
  | 'spear_lancer'
  | 'prism_brawler'
  | 'chakram_dancer'
  | 'flame_brawler'
  | 'frost_cleaver'
  | 'optic_tactician'
  | 'boss_overlord'
  | 'belly_sumo'
  | 'sprint_kick'
  | 'pro_boxer'
  | 'slugger_bat'
  | 'clock_fencer'
  | 'anchor_bruiser'
  | 'whip_lasher'
  | 'gravity_weaver';

export type WeaponKind =
  | 'none'
  | 'brush_bow'
  | 'wire_mallet'
  | 'shadow_kunai'
  | 'volt_katana'
  | 'cloud_staff'
  | 'pivot_spear'
  | 'wind_chakram'
  | 'frost_axe'
  | 'baseball_bat'
  | 'clock_rapier'
  | 'ship_anchor'
  | 'chain_whip'
  | 'boss_greatsword';

export type WeaknessKey =
  | 'weak_glass_cannon'
  | 'weak_no_escape'
  | 'weak_fragile_weight'
  | 'weak_windup_hp'
  | 'weak_low_ground_dmg'
  | 'weak_slow_no_slide'
  | 'weak_short_reach'
  | 'weak_low_base_dmg'
  | 'weak_slowest_no_dash'
  | 'weak_light_dmg'
  | 'weak_no_slide_low_kb'
  | 'weak_slowest_big_box'
  | 'weak_boss_telegraph';

export type ShieldKind = 'none' | 'buckler' | 'aegis' | 'titan' | 'prism_barrier' | 'storm_buckler';

export type SkinKind =
  | 'classic'
  | 'solar_flare'
  | 'neon'
  | 'sakura_ink'
  | 'jade_ronin'
  | 'crimson_ink'
  | 'shadow_ice'
  | 'cyber_pulse'
  | 'obsidian'
  | 'gold';

export type MatchVariant = 'classic' | 'turbo' | 'low_gravity' | 'shield_brawl';

export interface FighterLoadout {
  shield: ShieldKind;
  skin: SkinKind;
}

export interface FighterMeta {
  id: FighterArchetype;
  name: string;
  title: string;
  dimension: FighterDimension;
  rigStyle: RigStyle;
  fightStyle: FightStyle;
  ability: AbilityKind;
  weapon: WeaponKind;
  weaknessKey: WeaknessKey;
  color: number;
  accentColor: number;
  eyeColor: number;
  lineThickness: number;
  frameStepFps: number;
  baseHp: number;
  powerMult: number;
  kbScale: number;
  moveSpeedMult: number;
  jumpMult: number;
  hurtW: number;
  hurtH: number;
  bodyScale: number;
  playable: boolean;
  canSlide: boolean;
  canDash: boolean;
  canFly: boolean;
  canDropWeapon: boolean;
  canWallHang?: boolean;
  unlockedByDefault: boolean;
  unlockCost: number;
  hasBandana: boolean;
  hasScarf: boolean;
  hasVisor: boolean;
  hasCrown?: boolean;
  hasBlade?: boolean;
  canSeeHitboxes?: boolean;
}

export type ArenaTheme =
  | 'wolken_dojo'
  | 'skizzen_plateau'
  | 'bade_halle'
  | 'neon_klippe'
  | 'sturm_zitadelle'
  | 'welt_gipfel'
  | 'himmel_bruecke'
  | 'kristall_grotte'
  | 'wuesten_ruine'
  | 'mond_station'
  | 'bambus_garten'
  | 'pruegel_weg'
  | 'eis_gipfel'
  | 'piraten_schiff'
  | 'kirsch_garten';

export type CombatState =
  | 'idle'
  | 'run'
  | 'jump'
  | 'climb'
  | 'wallSlide'
  | 'wallJump'
  | 'slide'
  | 'mantle'
  | 'dash'
  | 'block'
  | 'parry'
  | 'light1'
  | 'light2'
  | 'light3'
  | 'heavy'
  | 'airAttack'
  | 'grab'
  | 'throw'
  | 'special'
  | 'finisher'
  | 'hitstun'
  | 'knockback'
  | 'knockdown'
  | 'getup'
  | 'clash'
  | 'trapped'
  | 'weaponPlant'
  | 'ko';

export interface MoveFrameData {
  name: string;
  startup: number;
  active: number;
  recovery: number;
  damage: number;
  chipDamage: number;
  hitstun: number;
  blockstun: number;
  hitstop: number;
  knockbackX: number;
  knockbackY: number;
  hitboxW: number;
  hitboxH: number;
  hitboxOffsetX: number;
  hitboxOffsetY: number;
  forwardStepX: number;
  forwardStepY: number;
  meterGain: number;
  meterCost: number;
  triggersRagdoll: boolean;
  spawnsTrap?: boolean;
  spawnsProjectile?: boolean;
  smearStyle: 'none' | 'punch' | 'slash' | 'upper' | 'sweep' | 'burst' | 'cursor' | 'lightning' | 'ice';
  cancelInto: CombatState[];
}

export interface Rect2D {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface FloorSegment {
  x: number; // center X
  w: number; // total width
  y?: number; // top surface Y (defaults to 0)
}

export interface ArenaLadder {
  x: number;
  yBottom: number;
  yTop: number;
}

export interface ArenaJumpPad {
  x: number;
  y: number;
  w: number;
  launchVy: number;
  launchVx?: number;
}

export interface Platform {
  x: number;
  y: number;
  w: number;
  h: number;
  mantleable: boolean;
  moveAmpX?: number;
  moveAmpY?: number;
  moveSpeed?: number;
  movePhase?: number;
}

export interface ArenaLayout {
  theme: ArenaTheme;
  halfWidth: number;
  floorSegments: FloorSegment[];
  platforms: Platform[];
  ladders: ArenaLadder[];
  jumpPads: ArenaJumpPad[];
  spawnX: [number, number];
  layoutTag: string;
  noRingOut?: boolean;
}

export type PropKind = 'crate' | 'pipe' | 'glass' | 'desk';

export interface ArenaProp {
  id: number;
  kind: PropKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  angle: number;
  angVel: number;
  hp: number;
  maxHp: number;
  mass: number;
  broken: boolean;
  heldBy: 0 | 1 | null;
  thrownBy: 0 | 1 | null;
  flashFrames: number;
  grounded: boolean;
}

export interface ShatterShard {
  id: number;
  kind: PropKind;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  angle: number;
  angVel: number;
  size: number;
  life: number;
  maxLife: number;
}

export interface SelectionTrap {
  id: number;
  ownerId: 0 | 1;
  x: number;
  y: number;
  w: number;
  h: number;
  life: number;
  maxLife: number;
  active: boolean;
  triggered: boolean;
  vx: number;
}

export interface EnergyProjectile {
  id: number;
  ownerId: 0 | 1;
  archetype: FighterArchetype;
  x: number;
  y: number;
  vx: number;
  w: number;
  h: number;
  damage: number;
  colorHex: number;
  life: number;
  maxLife: number;
  style: 'wave' | 'star' | 'lightning' | 'ink' | 'arrow' | 'chakram' | 'flame';
  boomerang?: boolean;
  returned?: boolean;
}

export interface AfterimageSnapshot {
  fighterId: 0 | 1;
  archetype: FighterArchetype;
  x: number;
  y: number;
  facing: 1 | -1;
  state: CombatState;
  life: number;
  maxLife: number;
}

export interface BufferedCommand {
  action: 'jump' | 'dash' | 'slide' | 'light' | 'heavy' | 'special' | 'grab' | 'finisher';
  framesLeft: number;
}

export interface InputActions {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  jumpPressed: boolean;
  dashPressed: boolean;
  slidePressed: boolean;
  lightPressed: boolean;
  heavyPressed: boolean;
  specialPressed: boolean;
  grabPressed: boolean;
  finisherPressed: boolean;
  blockHeld: boolean;
}

export interface FighterState {
  id: 0 | 1;
  archetype: FighterArchetype;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  ghostHp: number;
  meter: number;
  state: CombatState;
  stateFrame: number;
  stunFrames: number;
  grounded: boolean;
  onWall: -1 | 0 | 1;
  coyoteFrames: number;
  airJumpsLeft: number;
  flightFuel: number;
  isFlying: boolean;
  dropThroughFrames: number;
  hasHitThisMove: boolean;
  slideHitDone: boolean;
  invulnFrames: number;
  flashFrames: number;
  squashX: number;
  squashY: number;
  ragdollAngle: number;
  ragdollAngVel: number;
  ragdollIntensity: number;
  grabbedPropId: number | null;
  grabbedPropIds: number[];
  trappedFrames: number;
  slowedFrames: number;
  frostImmuneFrames: number;
  shockTicks: number;
  shockTimer: number;
  hasteFrames: number;
  specialCooldown: number;
  dashCooldown: number;
  attackCooldown: number;
  lastAttackState: CombatState | null;
  repeatTimer: number;
  repeatCount: number;
  comboCount: number;
  comboTimer: number;
  walkDistance: number;
  buffer: BufferedCommand[];
  afterimageTimer: number;
  mantleTargetX: number;
  mantleTargetY: number;
  dashDirX: number;
  dashDirY: number;
  aiDecisionTimer: number;
  aiDifficulty: number;
  lastMoveLabel: string;
  attackMult: number;
  defenseMult: number;
  speedMult: number;
  meterMult: number;
  reachMult: number;
  shield: ShieldKind;
  skin: SkinKind;
  shieldHp: number;
  maxShieldHp: number;
  shieldUsesLeft: number;
  shieldMaxUses: number;
  shieldBlockEngaged: boolean;
  shieldBlockedHitThisGuard?: boolean;
  shieldFlashFrames: number;
  weaponDropped: boolean;
  droppedWeaponX: number;
  droppedWeaponY: number;
  awakened?: boolean;
  awakeningFrames?: number;
  perfectDodgeCooldown?: number;
  jumpPadCooldown?: number;
  ladderCooldown?: number;
  lowCounterFrames?: number;
}

export interface StageConfig {
  id: number;
  chapter: number;
  chapterName: string;
  title: string;
  enemyArchetype: FighterArchetype;
  theme: ArenaTheme;
  gravityScale: number;
  aiDifficulty: number;
  enemyHp: number;
  roundsToWin: number;
  rewardXp: number;
  rewardShards: number;
  isBoss: boolean;
  difficultyTier?: 'easy' | 'strong' | 'very_strong' | 'boss';
  variant?: MatchVariant;
  mapLocked?: boolean;
  description: string;
}

export interface MatchStats {
  damageDealt: [number, number];
  maxCombo: [number, number];
  parries: [number, number];
  clashes: number;
  propsShattered: number;
  ringOuts: [number, number];
  elapsedSeconds: number;
}

export interface SimEvent {
  type:
    | 'hit'
    | 'heavyHit'
    | 'block'
    | 'parry'
    | 'clash'
    | 'swing'
    | 'dash'
    | 'slide'
    | 'jump'
    | 'jumpPad'
    | 'wallJump'
    | 'mantle'
    | 'grab'
    | 'throw'
    | 'propHit'
    | 'propBreak'
    | 'trapCast'
    | 'trapHit'
    | 'frostFreeze'
    | 'timeSlow'
    | 'chainLightning'
    | 'projectileCast'
    | 'teleport'
    | 'finisher'
    | 'shieldHit'
    | 'shieldBreak'
    | 'weaponPlant'
    | 'clutchAwaken'
    | 'perfectDodge'
    | 'ko'
    | 'ringOut'
    | 'roundStart'
    | 'roundEnd';
  x: number;
  y: number;
  dir?: number;
  fighterId?: 0 | 1;
  archetype?: FighterArchetype;
  propKind?: PropKind;
  damage?: number;
  intensity?: number;
  isWeaponClash?: boolean;
  label?: string;
}

export interface AiHabits {
  frames: number;
  jumps: number;
  dashes: number;
  slides: number;
  attacks: number;
  blocks: number;
  specials: number;
  grabs: number;
}

export interface AiLearningProfile {
  matchesLearned: number;
  roundsLearned: number;
  jumpFreq: number;
  dashFreq: number;
  slideFreq: number;
  attackFreq: number;
  blockFreq: number;
  projFreq: number;
  propFreq: number;
  lastFocus: string;
  skillRating?: number;
}

export interface SimState {
  mode: GameMode;
  stage: StageConfig;
  aiProfile: AiLearningProfile;
  playerHabits: AiHabits;
  roundHabits: AiHabits;
  frame: number;
  hitstopFrames: number;
  slowMoFrames: number;
  slowMoCounter: number;
  roundNumber: number;
  roundTimerFrames: number;
  roundBannerFrames: number;
  roundBannerText: string;
  roundsWon: [number, number];
  fighters: [FighterState, FighterState];
  props: ArenaProp[];
  shards: ShatterShard[];
  traps: SelectionTrap[];
  projectiles: EnergyProjectile[];
  afterimages: AfterimageSnapshot[];
  nextPropId: number;
  nextShardId: number;
  nextTrapId: number;
  nextProjId: number;
  cameraTrauma: number;
  cameraZoomPulse: number;
  winnerId: 0 | 1 | null;
  matchOver: boolean;
  stats: MatchStats;
  events: SimEvent[];
  speedrunTotalFrames?: number;
  speedrunRemainingFrames?: number;
  speedrunKOCount?: number;
  speedrunStreak?: number;
  speedrunMapTimer?: number;
}

export type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';
export type PlayerHabitsSample = AiHabits;

export interface HudSnapshot {
  phase: 'title' | 'playing' | 'paused' | 'gameover' | 'victory' | 'defeat';
  mode: GameMode;
  stageId: number;
  stageTitle: string;
  chapterName: string;
  theme: ArenaTheme;
  variant: MatchVariant;
  isBoss: boolean;
  difficultyTier?: 'easy' | 'strong' | 'very_strong' | 'boss';
  roundsToWin: number;
  p1Hp: number;
  p1MaxHp: number;
  p1GhostHp: number;
  p1Meter: number;
  p1Combo: number;
  p1Archetype: FighterArchetype;
  p1Dimension: FighterDimension;
  p1State: CombatState;
  p1StateFrame: number;
  p1LastMove: string;
  p1HoldingProp: boolean;
  p1HoldingCount: number;
  p1NearProp: boolean;
  p1CanFly: boolean;
  p1FlightFuel: number;
  p1Slowed: boolean;
  p1WeaponDropped: boolean;
  p1Awakened?: boolean;
  p1CanSeeHitboxes: boolean;
  p1SpecialCd: number;
  p1SpecialMaxCd: number;
  p1Shield: ShieldKind;
  p1ShieldHp: number;
  p1MaxShieldHp: number;
  p1ShieldUsesLeft: number;
  p1ShieldMaxUses: number;
  p1ShieldActive: boolean;
  p2Hp: number;
  p2MaxHp: number;
  p2GhostHp: number;
  p2Meter: number;
  p2Combo: number;
  p2Archetype: FighterArchetype;
  p2Dimension: FighterDimension;
  p2State: CombatState;
  p2StateFrame: number;
  p2LastMove: string;
  p2HoldingProp: boolean;
  p2HoldingCount: number;
  p2CanFly: boolean;
  p2FlightFuel: number;
  p2Slowed: boolean;
  p2WeaponDropped: boolean;
  p2Awakened?: boolean;
  p2Shield: ShieldKind;
  p2ShieldHp: number;
  p2MaxShieldHp: number;
  p2ShieldUsesLeft: number;
  p2ShieldMaxUses: number;
  p2ShieldActive: boolean;
  roundsWon: [number, number];
  roundNumber: number;
  timerSeconds: number;
  bannerText: string;
  countdownText: string;
  winnerId: 0 | 1 | null;
  stats: MatchStats;
  hitstopActive: boolean;
  showHitboxes: boolean;
  impactFlash: number;
  aiAdaptedFocus: string;
  aiRoundsLearned: number;
  speedrunRemainingSeconds?: number;
  speedrunKOCount?: number;
  speedrunStreak?: number;
}

export interface UpgradeLevels {
  attack: number;
  reach: number;
  defense: number;
  speed: number;
  meter: number;
}

export interface GauntletRunState {
  starter: FighterArchetype | null;
  currentStep: number;
  clearedSteps: number;
  completedRuns: number;
  opponents: FighterArchetype[];
}

export interface PlayerProgress {
  xp: number;
  level: number;
  shards: number;
  highestStage: number;
  endlessBest: number;
  speedrunBest?: Record<number, number>;
  stageStars: Record<number, number>;
  unlockedArchetypes: FighterArchetype[];
  selectedArchetype: FighterArchetype;
  upgrades: UpgradeLevels;
  totalWins: number;
  quickWins: number;
  winStreak: number;
  bestStreak: number;
  rankPoints: number;
  dailyCompletedDate: string | null;
  dailyClaimedDate: string | null;
  claimedMilestones: string[];
  unlockedShields: ShieldKind[];
  equippedShield: ShieldKind;
  unlockedSkins: SkinKind[];
  equippedSkin: SkinKind;
  aiProfile: AiLearningProfile;
  gauntlet: GauntletRunState;
  language?: LanguageCode;
}

export interface StatModifiers {
  attackMult: number;
  reachMult: number;
  defenseMult: number;
  speedMult: number;
  meterMult: number;
  parryBonus: number;
}

export type LanguageCode = 'de' | 'en' | 'ar' | 'es' | 'fr' | 'it' | 'pt' | 'tr' | 'ru';

export type VfxLevel = 'high' | 'medium' | 'low';

export interface GraphicsSettings {
  touchControls: boolean;
  reducedParticles: boolean;
  vfxLevel?: VfxLevel;
  language: LanguageCode;
}
