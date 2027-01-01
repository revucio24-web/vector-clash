import { getFighterMeta, hasFighterAbility } from '../sim/roster';
import { FighterArchetype, FighterMeta, FighterState, MoveFrameData } from '../sim/types';

export interface FighterPoseTarget {
  pelvisX?: number;
  pelvisY: number;
  pelvisRotZ: number;
  pelvisRotY: number;
  torsoRotZ: number;
  torsoRotY: number;
  headRotZ: number;
  headX: number;
  headY: number;
  headScale: number;
  lShZ: number;
  lElZ: number;
  rShZ: number;
  rElZ: number;
  lWristZ: number;
  rWristZ: number;
  lHipZ: number;
  lKneeZ: number;
  lAnkleZ?: number;
  rHipZ: number;
  rKneeZ: number;
  rAnkleZ?: number;
  showBow: boolean;
  bowPull: number;
  showSmear: boolean;
  smearOpacity: number;
  smearRotZ: number;
  smearScale: number;
  smearX?: number;
  smearY?: number;
  weaponSpin?: number;
  blendSpeed: number;
}

export interface JointSet {
  torsoRotZ?: number;
  torsoRotY?: number;
  pelvisY?: number;
  pelvisRotZ?: number;
  pelvisRotY?: number;
  headRotZ?: number;
  headX?: number;
  headY?: number;
  lShZ?: number;
  lElZ?: number;
  rShZ?: number;
  rElZ?: number;
  lWristZ?: number;
  rWristZ?: number;
  lHipZ?: number;
  lKneeZ?: number;
  lAnkleZ?: number;
  rHipZ?: number;
  rKneeZ?: number;
  rAnkleZ?: number;
}

export interface AttackChoreography {
  windup: JointSet;
  active: JointSet;
  recovery: JointSet;
  swingArc?: 'punch' | 'kick' | 'upper' | 'sweep' | 'slam' | 'spin' | 'thrust' | 'bow';
}

// 25 fighters (24 distinct playable + 1 boss) x 11 bespoke categories = 275 unique animations
export const ANIMATION_CATALOG_COUNT = 275;

export type MotionFamily = 'agile' | 'boxer' | 'blademaster' | 'titan' | 'acrobat' | 'pictogram';

// 6 cohesive stickman motion families x 10 shared combat/movement states = 60 grouped state animations
export const MOTION_FAMILY_COUNT = 6;
export const GROUPED_STATE_ANIMATIONS_COUNT = 60;

const FIGHTER_MOTION_FAMILY: Record<FighterArchetype, MotionFamily> = {
  brawler: 'boxer',
  pyro_fist: 'boxer',
  boxhandschuh: 'boxer',
  prism_striker: 'boxer',
  shadow: 'agile',
  kuro_flash: 'agile',
  flitzer: 'agile',
  wind_chakram: 'agile',
  volt_whip: 'agile',
  stormblade: 'blademaster',
  pivot_lance: 'blademaster',
  schlaeger: 'blademaster',
  chrono_tick: 'blademaster',
  ironbot: 'titan',
  yellow: 'titan',
  frost_axe: 'titan',
  boss_prime: 'titan',
  kugel_bauch: 'titan',
  anchor_jack: 'titan',
  crimson: 'acrobat',
  sunmonk: 'acrobat',
  ink: 'acrobat',
  optic_scout: 'acrobat',
  grav_monk: 'acrobat',
  pictogram: 'pictogram',
};

export function getMotionFamily(arch: FighterArchetype): MotionFamily {
  return FIGHTER_MOTION_FAMILY[arch];
}

type AttackSlot = 'light1' | 'light2' | 'light3' | 'heavy' | 'airAttack' | 'grab' | 'throw' | 'special' | 'finisher';

const ATTACK_CHOREOGRAPHY: Record<FighterArchetype, Record<AttackSlot, AttackChoreography>> = {
  brawler: {
    light1: {
      windup: { pelvisY: 0.84, torsoRotZ: 0.16, torsoRotY: -0.34, rShZ: -0.45, rElZ: 1.58, lShZ: 1.18, lElZ: 1.44 },
      active: { pelvisY: 0.85, torsoRotZ: -0.28, torsoRotY: 0.44, rShZ: 1.68, rElZ: 0.04, lShZ: 0.86, lElZ: 1.52, rHipZ: 0.34 },
      recovery: { pelvisY: 0.87, torsoRotZ: -0.1, rShZ: 0.92, rElZ: 1.18, lShZ: 0.95, lElZ: 1.4 },
      swingArc: 'punch',
    },
    light2: {
      windup: { pelvisY: 0.83, torsoRotZ: 0.22, torsoRotY: 0.38, lShZ: -0.42, lElZ: 1.36, rShZ: 0.72, rElZ: 1.44 },
      active: { pelvisY: 0.84, torsoRotZ: -0.36, torsoRotY: -0.5, lShZ: 1.76, lElZ: 0.22, rShZ: -0.46, rElZ: 1.28, lHipZ: 0.38 },
      recovery: { pelvisY: 0.86, torsoRotZ: -0.12, lShZ: 1.05, lElZ: 1.35, rShZ: 0.65, rElZ: 1.38 },
      swingArc: 'punch',
    },
    light3: {
      windup: { pelvisY: 0.72, torsoRotZ: 0.36, rShZ: -0.84, rElZ: 1.45, lShZ: 0.54, lElZ: 1.28, lHipZ: -0.38, lKneeZ: -0.44, rHipZ: 0.42, rKneeZ: -0.36 },
      active: { pelvisY: 1.04, torsoRotZ: 0.28, torsoRotY: 0.38, rShZ: 2.62, rElZ: 0.26, lShZ: -0.62, lElZ: 0.94, rHipZ: 0.48, rKneeZ: -0.26 },
      recovery: { pelvisY: 0.89, torsoRotZ: -0.05, rShZ: 1.35, rElZ: 0.85 },
      swingArc: 'upper',
    },
    heavy: {
      // Solar High Roundhouse Kick — unmistakable heavy leg kick!
      windup: { pelvisY: 0.84, pelvisRotZ: -0.22, torsoRotZ: 0.34, torsoRotY: -0.52, rHipZ: -0.56, rKneeZ: -1.32, lShZ: 1.24, rShZ: -0.64 },
      active: { pelvisY: 0.94, pelvisRotZ: 0.36, torsoRotZ: 0.24, torsoRotY: 0.56, rHipZ: 1.72, rKneeZ: -0.02, lHipZ: -0.46, rShZ: -0.96, lShZ: 1.38 },
      recovery: { pelvisY: 0.87, pelvisRotZ: 0.04, torsoRotZ: -0.08, rHipZ: 0.36, rKneeZ: -0.42 },
      swingArc: 'kick',
    },
    airAttack: {
      windup: { pelvisY: 0.91, torsoRotZ: 0.26, rShZ: -0.68, rElZ: 1.22, rHipZ: 0.92, rKneeZ: -1.38 },
      active: { pelvisY: 0.94, torsoRotZ: -0.44, rShZ: 1.74, rElZ: 0.08, rHipZ: 1.16, rKneeZ: -1.28, lHipZ: -0.48, lKneeZ: -0.68 },
      recovery: { pelvisY: 0.9, torsoRotZ: -0.1, rShZ: 0.85, rElZ: 0.7 },
      swingArc: 'punch',
    },
    grab: {
      windup: { pelvisY: 0.81, torsoRotZ: 0.14, lShZ: 0.42, lElZ: 1.18, rShZ: 0.28, rElZ: 1.24, rHipZ: 0.24 },
      active: { pelvisY: 0.83, torsoRotZ: -0.31, lShZ: 1.58, lElZ: 0.48, rShZ: 1.52, rElZ: 0.52, rHipZ: 0.48, lHipZ: -0.36 },
      recovery: { pelvisY: 0.85, torsoRotZ: -0.1, lShZ: 0.95, rShZ: 0.85 },
      swingArc: 'punch',
    },
    throw: {
      windup: { pelvisY: 0.75, torsoRotZ: 0.44, lShZ: 2.08, rShZ: 1.98, lElZ: 0.55, rElZ: 0.55, lHipZ: -0.4, rHipZ: 0.44 },
      active: { pelvisY: 0.92, torsoRotZ: -0.62, lShZ: 1.48, rShZ: 1.38, lElZ: 0.08, rElZ: 0.08, rHipZ: 0.66, lHipZ: -0.54 },
      recovery: { pelvisY: 0.86, torsoRotZ: -0.16, lShZ: 0.88, rShZ: 0.76 },
      swingArc: 'slam',
    },
    special: {
      windup: { pelvisY: 0.74, torsoRotZ: 0.34, lShZ: 2.38, rShZ: 2.28, lElZ: 0.32, rElZ: 0.32, lHipZ: -0.5, rHipZ: 0.5 },
      active: { pelvisY: 0.95, torsoRotZ: -0.68, lShZ: 1.08, rShZ: 1.08, lElZ: 0.14, rElZ: 0.14, lHipZ: -0.54, rHipZ: 0.64 },
      recovery: { pelvisY: 0.82, torsoRotZ: -0.25, lShZ: 0.7, rShZ: 0.7 },
      swingArc: 'slam',
    },
    finisher: {
      windup: { pelvisY: 0.71, torsoRotZ: 0.5, torsoRotY: -0.78, rShZ: -1.48, rElZ: 0.96, lShZ: 1.38, lElZ: 0.72 },
      active: { pelvisY: 0.96, torsoRotZ: -0.6, torsoRotY: 0.82, rShZ: 2.08, rElZ: 0.05, lShZ: -0.96, rHipZ: 0.78, rKneeZ: -0.42 },
      recovery: { pelvisY: 0.86, torsoRotZ: -0.18, rShZ: 1.15, rElZ: 0.55 },
      swingArc: 'slam',
    },
  },

  crimson: {
    light1: {
      windup: { pelvisY: 0.9, torsoRotZ: 0.24, rHipZ: -0.34, rKneeZ: -0.98, lShZ: 0.82, rShZ: -0.38 },
      active: { pelvisY: 0.93, pelvisRotZ: 0.18, torsoRotZ: 0.2, rHipZ: 1.5, rKneeZ: -0.04, lHipZ: -0.36, rShZ: -0.68, lShZ: 1.18 },
      recovery: { pelvisY: 0.9, torsoRotZ: 0.04, rHipZ: 0.45, rKneeZ: -0.45 },
      swingArc: 'kick',
    },
    light2: {
      windup: { pelvisY: 0.92, torsoRotZ: 0.28, torsoRotY: 0.58, lHipZ: -0.42, lKneeZ: -1.14 },
      active: { pelvisY: 0.97, pelvisRotZ: 0.36, torsoRotZ: 0.3, torsoRotY: -0.68, lHipZ: 1.74, lKneeZ: -0.02, rHipZ: -0.4, lShZ: -0.58, rShZ: 1.24 },
      recovery: { pelvisY: 0.9, torsoRotZ: 0.05, lHipZ: 0.3, lKneeZ: -0.3 },
      swingArc: 'spin',
    },
    light3: {
      windup: { pelvisY: 0.8, torsoRotZ: -0.18, lHipZ: 0.52, lKneeZ: -1.12, rHipZ: -0.42, rKneeZ: -0.92 },
      active: { pelvisY: 1.09, pelvisRotZ: 0.9, torsoRotZ: 0.16, rHipZ: 1.66, rKneeZ: -0.02, lHipZ: -0.96, lKneeZ: -0.08, lShZ: 1.92, rShZ: -1.12 },
      recovery: { pelvisY: 0.9, pelvisRotZ: 0.12, rHipZ: 0.25 },
      swingArc: 'spin',
    },
    heavy: {
      windup: { pelvisY: 1.03, pelvisRotZ: -0.26, torsoRotZ: -0.36, rHipZ: 1.66, rKneeZ: -0.66, lShZ: 2.02, rShZ: 2.12 },
      active: { pelvisY: 0.84, pelvisRotZ: 0.44, torsoRotZ: -0.54, rHipZ: 1.18, rKneeZ: -0.03, lHipZ: -0.52, rShZ: -0.88, lShZ: -0.48 },
      recovery: { pelvisY: 0.86, torsoRotZ: -0.16, rHipZ: 0.38 },
      swingArc: 'sweep',
    },
    airAttack: {
      windup: { pelvisY: 0.96, torsoRotZ: 0.38, rHipZ: 0.56, rKneeZ: -1.26 },
      active: { pelvisY: 0.9, pelvisRotZ: 0.5, torsoRotZ: 0.26, rHipZ: 1.4, rKneeZ: -0.04, lHipZ: -0.5, lKneeZ: -0.92, lShZ: -0.72, rShZ: 1.18 },
      recovery: { pelvisY: 0.9, torsoRotZ: 0.05, rHipZ: 0.4, rKneeZ: -0.6 },
      swingArc: 'kick',
    },
    grab: {
      windup: { pelvisY: 0.82, torsoRotZ: -0.26, lShZ: 0.62, rShZ: 0.54, lElZ: 0.8, rElZ: 0.85, rHipZ: 0.48, rKneeZ: -0.82 },
      active: { pelvisY: 0.87, pelvisRotZ: 0.14, torsoRotZ: -0.42, lShZ: 1.42, rShZ: 1.36, lElZ: 0.26, rElZ: 0.26, rHipZ: 0.88, rKneeZ: -0.56 },
      recovery: { pelvisY: 0.9, torsoRotZ: -0.08 },
      swingArc: 'thrust',
    },
    throw: {
      windup: { pelvisY: 0.9, pelvisRotZ: -0.32, torsoRotZ: 0.28, lShZ: 1.92, rShZ: -0.58, rHipZ: -0.34, rKneeZ: -1.1 },
      active: { pelvisY: 1.04, pelvisRotZ: 0.72, torsoRotZ: 0.24, rHipZ: 1.62, rKneeZ: -0.03, lHipZ: -0.76, lShZ: 1.68, rShZ: -0.94 },
      recovery: { pelvisY: 0.9, pelvisRotZ: 0.08, rHipZ: 0.24 },
      swingArc: 'spin',
    },
    special: {
      windup: { pelvisY: 0.82, torsoRotZ: -0.28, rHipZ: -0.46, rKneeZ: -1.22, lShZ: -0.72, rShZ: 0.72 },
      active: { pelvisY: 1.03, pelvisRotZ: 0.76, torsoRotZ: 0.14, rHipZ: 1.66, rKneeZ: -0.02, lHipZ: -0.64, lKneeZ: -0.96, lShZ: 1.88, rShZ: -1.12 },
      recovery: { pelvisY: 0.9, pelvisRotZ: 0.18, torsoRotZ: -0.1 },
      swingArc: 'kick',
    },
    finisher: {
      windup: { pelvisY: 0.74, torsoRotZ: -0.42, lShZ: -0.96, rShZ: -0.96, lHipZ: 0.52, lKneeZ: -1.12, rHipZ: -0.42, rKneeZ: -1.02 },
      active: { pelvisY: 1.11, pelvisRotZ: 1.06, torsoRotZ: 0.22, rHipZ: 1.84, rKneeZ: -0.02, lHipZ: -1.16, lShZ: 2.38, rShZ: -1.22 },
      recovery: { pelvisY: 0.9, pelvisRotZ: 0.1, torsoRotZ: -0.1 },
      swingArc: 'spin',
    },
  },

  ink: {
    light1: {
      windup: { pelvisY: 0.86, torsoRotZ: 0.14, rShZ: -0.44, rElZ: 1.18, lShZ: 0.98, lElZ: 0.96 },
      active: { pelvisY: 0.88, torsoRotZ: -0.38, rShZ: 1.82, rElZ: 0.02, lShZ: 1.48, lElZ: 0.14, rHipZ: 0.28 },
      recovery: { pelvisY: 0.88, torsoRotZ: -0.12, rShZ: 0.85, rElZ: 0.85 },
      swingArc: 'thrust',
    },
    light2: {
      windup: { pelvisY: 0.84, torsoRotZ: 0.24, lShZ: -0.68, rShZ: 1.38 },
      active: { pelvisY: 0.86, torsoRotZ: -0.29, lShZ: 1.88, lElZ: 0.06, rShZ: 1.18, rElZ: 0.96, lHipZ: 0.25 },
      recovery: { pelvisY: 0.88, torsoRotZ: -0.08, lShZ: 0.75, lElZ: 0.85 },
      swingArc: 'punch',
    },
    light3: {
      windup: { pelvisY: 0.8, torsoRotZ: 0.3, lShZ: 2.04, rShZ: -1.14 },
      active: { pelvisY: 0.95, pelvisRotZ: 0.3, torsoRotZ: -0.2, lShZ: 1.54, rShZ: -1.54, lElZ: 0.1, rElZ: 0.1, rHipZ: 0.94, rKneeZ: -0.32 },
      recovery: { pelvisY: 0.88, torsoRotZ: -0.05 },
      swingArc: 'spin',
    },
    heavy: {
      windup: { pelvisY: 0.8, torsoRotZ: 0.44, rShZ: 2.48, lShZ: 2.28, rElZ: 0.2, lElZ: 0.2 },
      active: { pelvisY: 0.83, torsoRotZ: -0.6, rShZ: 1.26, lShZ: 1.06, rElZ: 0.05, lElZ: 0.08, lHipZ: -0.46, rHipZ: 0.56 },
      recovery: { pelvisY: 0.86, torsoRotZ: -0.2, rShZ: 0.75, lShZ: 0.65 },
      swingArc: 'sweep',
    },
    airAttack: {
      windup: { pelvisY: 0.94, torsoRotZ: 0.22, rShZ: 2.24, lShZ: -0.92 },
      active: { pelvisY: 0.95, pelvisRotZ: 0.54, torsoRotZ: -0.36, rShZ: 1.66, lShZ: -1.46, rHipZ: 0.96, lHipZ: -0.66 },
      recovery: { pelvisY: 0.9, torsoRotZ: -0.1 },
      swingArc: 'spin',
    },
    grab: {
      windup: { pelvisY: 0.85, torsoRotZ: 0.18, rShZ: -0.35, rElZ: 0.95, lShZ: 0.92, lElZ: 0.78 },
      active: { pelvisY: 0.86, torsoRotZ: -0.24, lShZ: 1.64, lElZ: 0.12, rShZ: 1.24, rElZ: 0.88, rHipZ: 0.36 },
      recovery: { pelvisY: 0.88, torsoRotZ: -0.08, lShZ: 0.72 },
      swingArc: 'thrust',
    },
    throw: {
      windup: { pelvisY: 0.82, torsoRotZ: 0.36, lShZ: 1.94, rShZ: -0.82, lElZ: 0.38, rElZ: 0.92 },
      active: { pelvisY: 0.96, pelvisRotZ: 0.22, torsoRotZ: -0.44, lShZ: 1.98, rShZ: -1.16, lElZ: 0.08, rHipZ: 0.58 },
      recovery: { pelvisY: 0.88, torsoRotZ: -0.06, lShZ: 0.8 },
      swingArc: 'sweep',
    },
    special: {
      windup: { pelvisY: 0.82, torsoRotZ: -0.14, lShZ: 1.58, lElZ: 0.04, rShZ: -1.42, rElZ: 2.75, lHipZ: -0.38, lKneeZ: -0.22, rHipZ: 0.42, rKneeZ: -0.16 },
      active: { pelvisY: 0.84, torsoRotZ: 0.08, lShZ: 1.64, lElZ: 0.04, rShZ: -1.85, rElZ: 1.95, lHipZ: -0.35, rHipZ: 0.4 },
      recovery: { pelvisY: 0.86, torsoRotZ: -0.06, lShZ: 1.2, lElZ: 0.35, rShZ: -0.5, rElZ: 1.1 },
      swingArc: 'bow',
    },
    finisher: {
      windup: { pelvisY: 0.78, torsoRotZ: 0.32, lShZ: 2.42, rShZ: 2.42 },
      active: { pelvisY: 0.99, pelvisRotZ: 0.44, torsoRotZ: -0.26, lShZ: 1.72, rShZ: -1.72, lHipZ: -0.82, rHipZ: 0.86 },
      recovery: { pelvisY: 0.88, torsoRotZ: 0 },
      swingArc: 'spin',
    },
  },

  pictogram: {
    light1: {
      windup: { pelvisY: 0.94, torsoRotZ: 0.14, rShZ: -0.45, rElZ: 0, lShZ: 0.25, lElZ: 0 },
      active: { pelvisY: 0.94, torsoRotZ: -0.22, rShZ: 1.62, rElZ: 0, lShZ: -0.35, lElZ: 0, rHipZ: 0.18 },
      recovery: { pelvisY: 0.94, torsoRotZ: -0.04, rShZ: 0.55, rElZ: 0 },
      swingArc: 'thrust',
    },
    light2: {
      windup: { pelvisY: 0.93, torsoRotZ: -0.1, rHipZ: -0.4, rKneeZ: 0, lShZ: 0.4, rShZ: 0.4 },
      active: { pelvisY: 0.95, torsoRotZ: 0.18, rHipZ: 1.38, rKneeZ: 0, lHipZ: -0.25, rShZ: -0.4, lShZ: 0.9 },
      recovery: { pelvisY: 0.94, torsoRotZ: 0, rHipZ: 0.2, rKneeZ: 0 },
      swingArc: 'kick',
    },
    light3: {
      windup: { pelvisY: 0.93, torsoRotZ: 0.2, lShZ: 2.5, rShZ: 2.5, lElZ: 0, rElZ: 0 },
      active: { pelvisY: 0.92, torsoRotZ: -0.58, lShZ: 1.25, rShZ: 1.25, lElZ: 0, rElZ: 0, rHipZ: 0.34 },
      recovery: { pelvisY: 0.94, torsoRotZ: -0.15, lShZ: 0.4, rShZ: 0.4 },
      swingArc: 'slam',
    },
    heavy: {
      // Stiff Signpost Front-Snap Kick!
      windup: { pelvisY: 0.93, torsoRotZ: 0.22, rHipZ: -0.52, rKneeZ: 0, lShZ: 1.2, rShZ: -0.6, lElZ: 0, rElZ: 0 },
      active: { pelvisY: 0.96, pelvisRotZ: 0.28, torsoRotZ: 0.18, rHipZ: 1.62, rKneeZ: 0, lHipZ: -0.34, lShZ: 1.45, rShZ: -0.85, lElZ: 0, rElZ: 0 },
      recovery: { pelvisY: 0.94, pelvisRotZ: 0, torsoRotZ: 0, rHipZ: 0.22, rKneeZ: 0 },
      swingArc: 'kick',
    },
    airAttack: {
      windup: { pelvisY: 0.94, torsoRotZ: 0.1, lShZ: 1.5, rShZ: -1.5, lElZ: 0, rElZ: 0 },
      active: { pelvisY: 0.93, pelvisRotZ: 0.28, lHipZ: 0.85, rHipZ: 0.85, lKneeZ: 0, rKneeZ: 0, lShZ: 1.4, rShZ: 1.4 },
      recovery: { pelvisY: 0.94, pelvisRotZ: 0, lHipZ: 0, rHipZ: 0 },
      swingArc: 'kick',
    },
    grab: {
      windup: { pelvisY: 0.94, torsoRotZ: 0.04, lShZ: 0.8, rShZ: 0.8, lElZ: 0, rElZ: 0 },
      active: { pelvisY: 0.94, torsoRotZ: -0.14, lShZ: 1.58, rShZ: 1.58, lElZ: 0, rElZ: 0, rHipZ: 0.26 },
      recovery: { pelvisY: 0.94, torsoRotZ: 0, lShZ: 0.3, rShZ: 0.3 },
      swingArc: 'thrust',
    },
    throw: {
      windup: { pelvisY: 0.93, torsoRotZ: 0.24, lShZ: 2.35, rShZ: 2.35, lElZ: 0, rElZ: 0 },
      active: { pelvisY: 0.95, torsoRotZ: -0.46, lShZ: 1.84, rShZ: 1.84, lElZ: 0, rElZ: 0, rHipZ: 0.44 },
      recovery: { pelvisY: 0.94, torsoRotZ: 0, lShZ: 0.4, rShZ: 0.4 },
      swingArc: 'upper',
    },
    special: {
      windup: { pelvisY: 0.94, torsoRotZ: 0.06, lShZ: 1.55, rShZ: 1.55, lElZ: 0, rElZ: 0 },
      active: { pelvisY: 0.96, torsoRotZ: -0.18, lShZ: 1.65, rShZ: 1.45, lElZ: 0, rElZ: 0, lHipZ: -0.2, rHipZ: 0.28 },
      recovery: { pelvisY: 0.94, torsoRotZ: 0, lShZ: 0.6, rShZ: 0.6 },
      swingArc: 'thrust',
    },
    finisher: {
      windup: { pelvisY: 0.92, torsoRotZ: 0.22, lShZ: 2.8, rShZ: 2.8, lElZ: 0, rElZ: 0 },
      active: { pelvisY: 0.97, torsoRotZ: -0.72, lShZ: 1.2, rShZ: 1.2, lElZ: 0, rElZ: 0, lHipZ: -0.4, rHipZ: 0.5 },
      recovery: { pelvisY: 0.94, torsoRotZ: 0, lShZ: 0.2, rShZ: 0.2 },
      swingArc: 'slam',
    },
  },

  yellow: {
    // Forge Hammer: EVERY single strike swings, sweeps, upper-golfs, or slams the warhammer!
    light1: {
      windup: { pelvisY: 0.86, torsoRotZ: 0.28, torsoRotY: -0.45, rShZ: 2.04, rElZ: 0.45, lShZ: 1.56, lElZ: 0.72, rWristZ: 0.58 },
      active: { pelvisY: 0.87, torsoRotZ: -0.38, torsoRotY: 0.46, rShZ: 1.18, rElZ: 0.12, lShZ: 0.96, lElZ: 0.34, rWristZ: -0.18, rHipZ: 0.28 },
      recovery: { pelvisY: 0.89, torsoRotZ: -0.12, rShZ: 0.92, rElZ: 0.75 },
      swingArc: 'sweep',
    },
    light2: {
      windup: { pelvisY: 0.78, torsoRotZ: 0.22, torsoRotY: 0.42, rShZ: -0.78, rElZ: 0.42, lShZ: -0.44, lElZ: 0.68, rWristZ: -0.25 },
      active: { pelvisY: 0.96, torsoRotZ: 0.24, torsoRotY: -0.44, rShZ: 2.48, rElZ: 0.08, lShZ: 1.88, lElZ: 0.22, rWristZ: 0.35, rHipZ: 0.34 },
      recovery: { pelvisY: 0.89, torsoRotZ: -0.04, rShZ: 1.35, rElZ: 0.82 },
      swingArc: 'upper',
    },
    light3: {
      windup: { pelvisY: 0.79, torsoRotZ: 0.42, lShZ: 2.46, rShZ: 2.54, lElZ: 0.32, rElZ: 0.32, rWristZ: 0.66 },
      active: { pelvisY: 0.82, torsoRotZ: -0.66, lShZ: 1.02, rShZ: 1.04, lElZ: 0.12, rElZ: 0.12, rWristZ: -0.24, rHipZ: 0.48 },
      recovery: { pelvisY: 0.87, torsoRotZ: -0.22, lShZ: 0.65, rShZ: 0.65 },
      swingArc: 'slam',
    },
    heavy: {
      windup: { pelvisY: 0.78, torsoRotZ: 0.54, rShZ: 2.72, lShZ: 2.62, rElZ: 0.24, lElZ: 0.24, rWristZ: 0.72 },
      active: { pelvisY: 0.76, torsoRotZ: -0.78, rShZ: 0.92, lShZ: 0.94, rElZ: 0.08, lElZ: 0.08, rWristZ: -0.32, lHipZ: -0.46, rHipZ: 0.62 },
      recovery: { pelvisY: 0.86, torsoRotZ: -0.28 },
      swingArc: 'slam',
    },
    airAttack: {
      windup: { pelvisY: 0.96, torsoRotZ: 0.32, lShZ: 2.54, rShZ: 2.64, lElZ: 0.24, rElZ: 0.24, rWristZ: 0.62 },
      active: { pelvisY: 0.89, torsoRotZ: -0.68, lShZ: 0.98, rShZ: 0.98, lElZ: 0.08, rElZ: 0.08, rWristZ: -0.28, lHipZ: -0.36, rHipZ: 0.58 },
      recovery: { pelvisY: 0.9, torsoRotZ: -0.14 },
      swingArc: 'slam',
    },
    grab: {
      windup: { pelvisY: 0.85, torsoRotZ: 0.18, lShZ: 0.35, rShZ: 0.95, lElZ: 0.95, rElZ: 1.15 },
      active: { pelvisY: 0.86, torsoRotZ: -0.27, lShZ: 1.5, rShZ: 1.38, lElZ: 0.38, rElZ: 0.65, rHipZ: 0.34 },
      recovery: { pelvisY: 0.88, torsoRotZ: -0.08 },
      swingArc: 'punch',
    },
    throw: {
      windup: { pelvisY: 0.82, torsoRotZ: 0.46, torsoRotY: -0.68, lShZ: -0.65, rShZ: -0.92, lElZ: 0.4, rElZ: 0.45 },
      active: { pelvisY: 0.89, torsoRotZ: -0.52, torsoRotY: 0.72, lShZ: 1.64, rShZ: 1.56, lElZ: 0.1, rElZ: 0.12, rHipZ: 0.62 },
      recovery: { pelvisY: 0.88, torsoRotZ: -0.14 },
      swingArc: 'sweep',
    },
    special: {
      // Seismic Forge Hammer Earthshaker Slam (two-hand overhead smash launching shockwave!)
      windup: { pelvisY: 0.76, torsoRotZ: 0.52, lShZ: 2.66, rShZ: 2.74, lElZ: 0.24, rElZ: 0.24, rWristZ: 0.76, lHipZ: -0.42, rHipZ: 0.42 },
      active: { pelvisY: 0.74, torsoRotZ: -0.82, lShZ: 0.88, rShZ: 0.88, lElZ: 0.08, rElZ: 0.08, rWristZ: -0.35, lHipZ: -0.52, rHipZ: 0.66 },
      recovery: { pelvisY: 0.86, torsoRotZ: -0.26, lShZ: 0.72, rShZ: 0.72 },
      swingArc: 'slam',
    },
    finisher: {
      windup: { pelvisY: 0.76, torsoRotZ: 0.52, lShZ: 2.68, rShZ: 2.68, rWristZ: 0.74 },
      active: { pelvisY: 0.9, torsoRotZ: -0.78, lShZ: 1.06, rShZ: 1.06, rWristZ: -0.32, rHipZ: 0.68, rKneeZ: -0.22 },
      recovery: { pelvisY: 0.87, torsoRotZ: -0.18 },
      swingArc: 'slam',
    },
  },

  shadow: {
    // Kage Shinobi: EVERY move slashes/thrusts/X-cuts with Twin Kunai!
    light1: {
      windup: { pelvisY: 0.8, torsoRotZ: -0.12, rShZ: -0.58, rElZ: 1.28, lShZ: -0.68, lElZ: 0.52, rWristZ: 0.24 },
      active: { pelvisY: 0.82, torsoRotZ: -0.5, rShZ: 1.74, rElZ: 0.04, lShZ: -0.98, lElZ: 0.36, rWristZ: 0.08, rHipZ: 0.46 },
      recovery: { pelvisY: 0.83, torsoRotZ: -0.25, rShZ: 0.85, rElZ: 0.85 },
      swingArc: 'thrust',
    },
    light2: {
      windup: { pelvisY: 0.82, torsoRotZ: 0.16, torsoRotY: 0.48, rShZ: 0.82, lShZ: -0.92, lWristZ: 0.28 },
      active: { pelvisY: 0.84, torsoRotZ: -0.42, torsoRotY: -0.54, rShZ: -0.88, lShZ: 1.78, lElZ: 0.08, lWristZ: 0.05, rHipZ: 0.54 },
      recovery: { pelvisY: 0.83, torsoRotZ: -0.2 },
      swingArc: 'sweep',
    },
    light3: {
      // Twin-Kunai Rising Cross-Slash Uppercut!
      windup: { pelvisY: 0.72, torsoRotZ: -0.34, lShZ: -0.78, rShZ: -0.88, lElZ: 0.94, rElZ: 0.94, lHipZ: -0.44, rHipZ: 0.48 },
      active: { pelvisY: 1.04, torsoRotZ: 0.24, lShZ: 2.48, rShZ: 2.62, lElZ: 0.08, rElZ: 0.08, lWristZ: 0.18, rWristZ: 0.18, rHipZ: 0.76, rKneeZ: -0.78 },
      recovery: { pelvisY: 0.86, torsoRotZ: -0.08 },
      swingArc: 'upper',
    },
    heavy: {
      // Twin-Kunai Scissor X-Cleave!
      windup: { pelvisY: 0.76, torsoRotZ: 0.28, torsoRotY: -0.56, lShZ: 2.18, rShZ: 2.28, lElZ: 0.34, rElZ: 0.34, rWristZ: 0.42, lWristZ: 0.42 },
      active: { pelvisY: 0.84, torsoRotZ: -0.64, torsoRotY: 0.58, lShZ: 1.18, rShZ: 1.24, lElZ: 0.04, rElZ: 0.04, rWristZ: -0.18, lWristZ: -0.18, rHipZ: 0.68, lHipZ: -0.52 },
      recovery: { pelvisY: 0.84, torsoRotZ: -0.2 },
      swingArc: 'slam',
    },
    airAttack: {
      windup: { pelvisY: 0.96, torsoRotZ: 0.16, rShZ: 2.14, lShZ: 1.94, rWristZ: 0.32 },
      active: { pelvisY: 0.87, torsoRotZ: -0.74, rShZ: 1.38, rElZ: 0.04, lShZ: 1.22, lElZ: 0.06, rWristZ: -0.14, lHipZ: -0.56, rHipZ: 0.78, rKneeZ: -0.72 },
      recovery: { pelvisY: 0.89, torsoRotZ: -0.2 },
      swingArc: 'thrust',
    },
    grab: {
      windup: { pelvisY: 0.72, torsoRotZ: -0.34, lShZ: -0.58, rShZ: 0.42, lHipZ: -0.48, rHipZ: 0.56, rKneeZ: -0.52 },
      active: { pelvisY: 0.75, torsoRotZ: -0.52, lShZ: 1.32, rShZ: 1.14, lElZ: 0.34, rElZ: 0.42, rHipZ: 0.78, lHipZ: -0.58 },
      recovery: { pelvisY: 0.8, torsoRotZ: -0.24 },
      swingArc: 'thrust',
    },
    throw: {
      windup: { pelvisY: 0.76, pelvisRotZ: -0.24, torsoRotZ: -0.38, lShZ: 1.72, rShZ: -0.78, lHipZ: -0.42, rHipZ: 0.54 },
      active: { pelvisY: 0.98, pelvisRotZ: 0.52, torsoRotZ: 0.28, lShZ: 2.18, rShZ: -1.26, rHipZ: 1.18, rKneeZ: -0.62, lHipZ: -0.78 },
      recovery: { pelvisY: 0.84, torsoRotZ: -0.18 },
      swingArc: 'spin',
    },
    special: {
      windup: { pelvisY: 0.71, torsoRotZ: -0.44, lShZ: 0.96, rShZ: 1.12, lElZ: 1.82, rElZ: 1.82, lHipZ: -0.52, rHipZ: 0.52 },
      active: { pelvisY: 0.89, torsoRotZ: -0.58, rShZ: 1.88, rElZ: 0.04, lShZ: -1.18, rWristZ: 0.08, rHipZ: 0.66 },
      recovery: { pelvisY: 0.84, torsoRotZ: -0.24 },
      swingArc: 'spin',
    },
    finisher: {
      windup: { pelvisY: 0.73, torsoRotZ: -0.46, lShZ: -1.12, rShZ: 1.18 },
      active: { pelvisY: 1.09, torsoRotZ: 0.3, rShZ: 2.58, rElZ: 0.06, lShZ: 2.26, lElZ: 0.08, rHipZ: 1.12, rKneeZ: -0.82 },
      recovery: { pelvisY: 0.89, torsoRotZ: -0.05 },
      swingArc: 'upper',
    },
  },

  stormblade: {
    // Volt Samurai: 100% pure Kenjutsu / Iaido Katana choreography!
    light1: {
      windup: { pelvisY: 0.84, torsoRotZ: 0.18, torsoRotY: -0.48, rShZ: -0.66, rElZ: 1.26, rWristZ: 0.52 },
      active: { pelvisY: 0.86, torsoRotZ: -0.43, torsoRotY: 0.56, rShZ: 1.73, rElZ: 0.04, lShZ: -0.76, rWristZ: 0.08, rHipZ: 0.45 },
      recovery: { pelvisY: 0.86, torsoRotZ: -0.16, rShZ: 0.92, rElZ: 0.85 },
      swingArc: 'thrust',
    },
    light2: {
      // Crisp Iaido reverse horizontal katana sweep (no stray kick!)
      windup: { pelvisY: 0.83, torsoRotZ: 0.22, torsoRotY: 0.58, rShZ: 2.18, rElZ: 0.34, lShZ: 1.42, lElZ: 0.62, rWristZ: 0.62 },
      active: { pelvisY: 0.87, torsoRotZ: -0.34, torsoRotY: -0.64, rShZ: 1.28, rElZ: 0.04, lShZ: -0.68, lElZ: 0.42, rWristZ: -0.12, rHipZ: 0.48 },
      recovery: { pelvisY: 0.86, torsoRotZ: -0.12, rShZ: 0.84, rElZ: 0.72 },
      swingArc: 'sweep',
    },
    light3: {
      windup: { pelvisY: 0.76, torsoRotZ: 0.35, torsoRotY: -0.52, rShZ: -0.96, rElZ: 1.12, rWristZ: -0.22 },
      active: { pelvisY: 1.07, torsoRotZ: 0.23, torsoRotY: 0.46, rShZ: 2.54, rElZ: 0.08, lShZ: -0.66, rWristZ: 0.24, rHipZ: 0.74, rKneeZ: -0.86 },
      recovery: { pelvisY: 0.9, torsoRotZ: -0.05 },
      swingArc: 'upper',
    },
    heavy: {
      windup: { pelvisY: 0.78, torsoRotZ: 0.45, torsoRotY: -0.74, rShZ: -1.46, rElZ: 0.46, lShZ: 1.12, rWristZ: 0.58 },
      active: { pelvisY: 0.85, torsoRotZ: -0.59, torsoRotY: 0.78, rShZ: 1.65, rElZ: 0.03, lShZ: -0.92, rWristZ: -0.14, rHipZ: 0.64, lHipZ: -0.52 },
      recovery: { pelvisY: 0.86, torsoRotZ: -0.2 },
      swingArc: 'sweep',
    },
    airAttack: {
      windup: { pelvisY: 0.94, torsoRotZ: 0.31, rShZ: 2.36, lShZ: 2.12, rWristZ: 0.64 },
      active: { pelvisY: 0.9, torsoRotZ: -0.56, rShZ: 1.16, lShZ: 0.96, rElZ: 0.05, lElZ: 0.05, rWristZ: -0.22, lHipZ: -0.42, rHipZ: 0.62 },
      recovery: { pelvisY: 0.9, torsoRotZ: -0.15 },
      swingArc: 'slam',
    },
    grab: {
      windup: { pelvisY: 0.83, torsoRotZ: 0.12, torsoRotY: -0.34, lShZ: 0.25, rShZ: 0.42, lElZ: 0.95, rElZ: 0.95 },
      active: { pelvisY: 0.86, torsoRotZ: -0.32, torsoRotY: 0.36, lShZ: 1.62, rShZ: 1.12, lElZ: 0.14, rElZ: 0.62, rHipZ: 0.46 },
      recovery: { pelvisY: 0.86, torsoRotZ: -0.12 },
      swingArc: 'thrust',
    },
    throw: {
      windup: { pelvisY: 0.8, torsoRotZ: 0.32, torsoRotY: -0.56, lShZ: 1.62, rShZ: -0.96, lElZ: 0.28, rElZ: 0.72 },
      active: { pelvisY: 0.91, torsoRotZ: -0.54, torsoRotY: 0.68, lShZ: 1.94, rShZ: 1.44, lElZ: 0.08, rElZ: 0.08, rHipZ: 0.62 },
      recovery: { pelvisY: 0.87, torsoRotZ: -0.12 },
      swingArc: 'upper',
    },
    special: {
      windup: { pelvisY: 0.8, torsoRotZ: 0.29, torsoRotY: -0.44, rShZ: -0.96, rElZ: 1.26, lShZ: 1.36, lElZ: 0.26 },
      active: { pelvisY: 0.88, torsoRotZ: -0.47, torsoRotY: 0.44, rShZ: 1.63, rElZ: 0.04, lShZ: 1.49, lElZ: 0.06, rHipZ: 0.46 },
      recovery: { pelvisY: 0.86, torsoRotZ: -0.14, rShZ: 1.0, lShZ: 0.7 },
      swingArc: 'thrust',
    },
    finisher: {
      windup: { pelvisY: 0.72, torsoRotZ: 0.39, lShZ: 2.42, rShZ: -1.12 },
      active: { pelvisY: 1.1, torsoRotZ: 0.21, torsoRotY: 0.62, rShZ: 2.66, rElZ: 0.04, lShZ: 2.22, lElZ: 0.2, rHipZ: 0.86, rKneeZ: -0.82 },
      recovery: { pelvisY: 0.9, torsoRotZ: -0.1 },
      swingArc: 'upper',
    },
  },

  ironbot: {
    light1: {
      windup: { pelvisY: 0.84, torsoRotZ: 0.23, torsoRotY: -0.34, rShZ: -0.56, rElZ: 0.96 },
      active: { pelvisY: 0.86, torsoRotZ: -0.31, torsoRotY: 0.4, rShZ: 1.64, rElZ: 0.02, lShZ: 0.46, lElZ: 0.96, rHipZ: 0.26 },
      recovery: { pelvisY: 0.87, torsoRotZ: -0.08, rShZ: 0.6, rElZ: 0.7 },
      swingArc: 'punch',
    },
    light2: {
      windup: { pelvisY: 0.82, torsoRotZ: 0.25, lShZ: 1.82, rShZ: 1.82, lElZ: 0.52, rElZ: 0.52 },
      active: { pelvisY: 0.84, torsoRotZ: -0.37, lShZ: 1.49, rShZ: 1.49, lElZ: 0.1, rElZ: 0.1, rHipZ: 0.3 },
      recovery: { pelvisY: 0.87, torsoRotZ: -0.1 },
      swingArc: 'slam',
    },
    light3: {
      windup: { pelvisY: 0.78, torsoRotZ: 0.37, lShZ: -0.72, rShZ: -0.72 },
      active: { pelvisY: 0.86, torsoRotZ: -0.59, lShZ: 1.16, rShZ: 1.16, lElZ: 0.25, rElZ: 0.25, lHipZ: -0.46, rHipZ: 0.6 },
      recovery: { pelvisY: 0.87, torsoRotZ: -0.16 },
      swingArc: 'slam',
    },
    heavy: {
      windup: { pelvisY: 0.78, torsoRotZ: 0.43, lShZ: 2.36, rShZ: 2.36, lElZ: 0.3, rElZ: 0.3 },
      active: { pelvisY: 0.75, torsoRotZ: -0.65, lShZ: 0.92, rShZ: 0.92, lElZ: 0.08, rElZ: 0.08, rHipZ: 0.56 },
      recovery: { pelvisY: 0.86, torsoRotZ: -0.2 },
      swingArc: 'slam',
    },
    airAttack: {
      windup: { pelvisY: 0.92, torsoRotZ: 0.16, lShZ: 0.22, rShZ: 0.22, lHipZ: 0.72, rHipZ: 0.72, lKneeZ: -1.12, rKneeZ: -1.12 },
      active: { pelvisY: 0.86, torsoRotZ: -0.37, lShZ: 1.26, rShZ: 1.26, lHipZ: 0.56, rHipZ: 0.56, lKneeZ: -0.82, rKneeZ: -0.82 },
      recovery: { pelvisY: 0.88, torsoRotZ: 0 },
      swingArc: 'slam',
    },
    grab: {
      windup: { pelvisY: 0.84, torsoRotZ: 0.1, lShZ: 0.45, rShZ: 0.45, lElZ: 0.9, rElZ: 0.9 },
      active: { pelvisY: 0.85, torsoRotZ: -0.2, lShZ: 1.66, rShZ: 1.66, lElZ: 0.34, rElZ: 0.34, lHipZ: -0.38, rHipZ: 0.38 },
      recovery: { pelvisY: 0.87, torsoRotZ: -0.04 },
      swingArc: 'slam',
    },
    throw: {
      windup: { pelvisY: 0.8, torsoRotZ: 0.38, lShZ: 2.38, rShZ: 2.38, lElZ: 0.42, rElZ: 0.42 },
      active: { pelvisY: 0.9, torsoRotZ: -0.58, lShZ: 2.18, rShZ: 2.18, lElZ: 0.04, rElZ: 0.04, rHipZ: 0.52 },
      recovery: { pelvisY: 0.87, torsoRotZ: -0.1 },
      swingArc: 'slam',
    },
    special: {
      windup: { pelvisY: 0.76, torsoRotZ: 0.17, lShZ: 2.42, rShZ: 2.42, lElZ: 0.4, rElZ: 0.4, lHipZ: -0.38, rHipZ: 0.38 },
      active: { pelvisY: 0.92, torsoRotZ: 0.01, lShZ: -1.46, rShZ: 1.46, lElZ: 0.04, rElZ: 0.04, lHipZ: -0.44, rHipZ: 0.44 },
      recovery: { pelvisY: 0.87, torsoRotZ: 0, lShZ: 0.5, rShZ: 0.5 },
      swingArc: 'spin',
    },
    finisher: {
      windup: { pelvisY: 0.74, torsoRotZ: 0.33, lShZ: 2.52, rShZ: 2.52 },
      active: { pelvisY: 0.94, torsoRotZ: -0.53, lShZ: 1.36, rShZ: -1.36, lElZ: 0.05, rElZ: 0.05, rHipZ: 0.66 },
      recovery: { pelvisY: 0.87, torsoRotZ: -0.1 },
      swingArc: 'slam',
    },
  },

  sunmonk: {
    // Cloud Sage: 100% authentic Bo-Staff martial arts — thrusts, spinning sweeps, pole-vault lifts & staff cyclone!
    light1: {
      // Crisp two-hand Bo-Staff linear jab thrust
      windup: { pelvisY: 0.81, torsoRotZ: 0.2, torsoRotY: -0.36, rShZ: -0.54, rElZ: 1.24, lShZ: 1.12, lElZ: 0.88, rWristZ: 0.14 },
      active: { pelvisY: 0.85, torsoRotZ: -0.42, torsoRotY: 0.44, rShZ: 1.68, rElZ: 0.04, lShZ: 1.38, lElZ: 0.24, rWristZ: 0.04, rHipZ: 0.48 },
      recovery: { pelvisY: 0.84, torsoRotZ: -0.14, rShZ: 0.85, lShZ: 0.8 },
      swingArc: 'thrust',
    },
    light2: {
      // Whirling horizontal Bo-Staff helicopter sweep!
      windup: { pelvisY: 0.82, torsoRotZ: 0.24, torsoRotY: 0.56, rShZ: 1.98, rElZ: 0.36, lShZ: 1.54, lElZ: 0.62, rWristZ: 0.42 },
      active: { pelvisY: 0.86, torsoRotZ: -0.32, torsoRotY: -0.62, rShZ: 1.46, rElZ: 0.08, lShZ: 1.06, lElZ: 0.34, rWristZ: -0.18, rHipZ: 0.46 },
      recovery: { pelvisY: 0.86, torsoRotZ: -0.1, rShZ: 0.88, lShZ: 0.78 },
      swingArc: 'spin',
    },
    light3: {
      // Rising Bo-Staff upward dragon-pole lift!
      windup: { pelvisY: 0.75, torsoRotZ: -0.28, rShZ: -0.78, rElZ: 0.78, lShZ: 0.42, lElZ: 0.96, rWristZ: -0.28, lHipZ: -0.42, rHipZ: 0.44 },
      active: { pelvisY: 1.05, torsoRotZ: 0.24, rShZ: 2.58, rElZ: 0.06, lShZ: 2.08, lElZ: 0.16, rWristZ: 0.22, rHipZ: 0.68, rKneeZ: -0.68 },
      recovery: { pelvisY: 0.89, torsoRotZ: -0.05 },
      swingArc: 'upper',
    },
    heavy: {
      // Crushing two-hand overhead Bo-Staff pole slam!
      windup: { pelvisY: 0.82, torsoRotZ: 0.44, lShZ: 2.52, rShZ: 2.56, lElZ: 0.24, rElZ: 0.24, rWristZ: 0.62 },
      active: { pelvisY: 0.83, torsoRotZ: -0.62, lShZ: 1.24, rShZ: 1.26, lElZ: 0.05, rElZ: 0.05, rWristZ: -0.26, lHipZ: -0.46, rHipZ: 0.59 },
      recovery: { pelvisY: 0.86, torsoRotZ: -0.16 },
      swingArc: 'slam',
    },
    airAttack: {
      // Airborne spinning Bo-Staff downward vault-cleave!
      windup: { pelvisY: 0.96, torsoRotZ: 0.28, lShZ: 2.34, rShZ: 2.42, lElZ: 0.28, rElZ: 0.28, rWristZ: 0.52 },
      active: { pelvisY: 0.91, torsoRotZ: -0.58, lShZ: 1.22, rShZ: 1.32, lElZ: 0.08, rElZ: 0.08, rWristZ: -0.22, rHipZ: 0.66, lHipZ: -0.48 },
      recovery: { pelvisY: 0.9, torsoRotZ: -0.1 },
      swingArc: 'spin',
    },
    grab: {
      windup: { pelvisY: 0.8, torsoRotZ: -0.18, lShZ: 0.65, rShZ: -0.32, lHipZ: -0.42, rHipZ: 0.48 },
      active: { pelvisY: 0.84, torsoRotZ: -0.36, lShZ: 1.56, rShZ: 1.28, lElZ: 0.24, rElZ: 0.58, rHipZ: 0.66 },
      recovery: { pelvisY: 0.86, torsoRotZ: -0.12 },
      swingArc: 'thrust',
    },
    throw: {
      windup: { pelvisY: 0.82, pelvisRotZ: -0.22, torsoRotZ: 0.28, lShZ: 1.98, rShZ: -0.88 },
      active: { pelvisY: 1.07, pelvisRotZ: 0.64, torsoRotZ: -0.22, lShZ: 2.12, rShZ: -1.42, lHipZ: 1.18, rHipZ: -0.78 },
      recovery: { pelvisY: 0.9, pelvisRotZ: 0.06 },
      swingArc: 'spin',
    },
    special: {
      // Cyclone Bo-Staff Whirlwind — rapid staff spin unleashing golden wind wave!
      windup: { pelvisY: 0.84, torsoRotZ: 0.24, torsoRotY: -0.48, lShZ: 1.44, rShZ: 1.38, lElZ: 0.52, rElZ: 0.48, rWristZ: 0.35, lHipZ: -0.38, rHipZ: 0.44 },
      active: { pelvisY: 0.98, torsoRotZ: -0.22, torsoRotY: 0.56, lShZ: 1.62, rShZ: 1.58, lElZ: 0.12, rElZ: 0.12, rWristZ: 0.12, lHipZ: -0.44, rHipZ: 0.58 },
      recovery: { pelvisY: 0.88, torsoRotZ: -0.1, lShZ: 1.12, rShZ: 0.84 },
      swingArc: 'spin',
    },
    finisher: {
      windup: { pelvisY: 0.81, torsoRotZ: 0.32, lShZ: 2.48, rShZ: 2.52, rWristZ: 0.62 },
      active: { pelvisY: 1.08, torsoRotZ: -0.48, lShZ: 1.48, rShZ: 1.54, lElZ: 0.06, rElZ: 0.06, rWristZ: 0.12, lHipZ: -0.58, rHipZ: 0.74 },
      recovery: { pelvisY: 0.9, torsoRotZ: -0.1 },
      swingArc: 'spin',
    },
  },

  kuro_flash: {
    light1: {
      windup: { pelvisY: 0.86, torsoRotZ: 0.18, rShZ: -0.58, rElZ: 1.48, lShZ: 1.32, lElZ: 1.12 },
      active: { pelvisY: 0.88, torsoRotZ: -0.44, rShZ: 1.72, rElZ: 0.02, lShZ: -0.68, lElZ: 0.86, rHipZ: 0.42 },
      recovery: { pelvisY: 0.87, torsoRotZ: -0.14, rShZ: 0.84, rElZ: 0.96 },
      swingArc: 'thrust',
    },
    light2: {
      windup: { pelvisY: 0.88, torsoRotZ: 0.22, rHipZ: -0.36, rKneeZ: -1.16, lShZ: 1.05, rShZ: -0.54 },
      active: { pelvisY: 0.96, pelvisRotZ: 0.24, torsoRotZ: 0.12, rHipZ: 1.62, rKneeZ: -0.02, lHipZ: -0.42, lShZ: 1.38 },
      recovery: { pelvisY: 0.89, pelvisRotZ: 0.04, rHipZ: 0.34 },
      swingArc: 'kick',
    },
    light3: {
      windup: { pelvisY: 0.72, torsoRotZ: 0.34, rShZ: -0.96, rElZ: 1.56, lShZ: 1.18, lElZ: 1.24, lHipZ: -0.46, rHipZ: 0.48 },
      active: { pelvisY: 0.92, torsoRotZ: -0.52, rShZ: 1.62, rElZ: 0.02, lShZ: 1.48, lElZ: 0.06, rHipZ: 0.62, rKneeZ: -0.22 },
      recovery: { pelvisY: 0.87, torsoRotZ: -0.18, rShZ: 0.95 },
      swingArc: 'punch',
    },
    heavy: {
      windup: { pelvisY: 0.92, torsoRotZ: -0.28, lHipZ: 0.56, lKneeZ: -1.18, rHipZ: -0.44, rKneeZ: -1.04 },
      active: { pelvisY: 1.06, pelvisRotZ: 0.72, torsoRotZ: 0.22, rHipZ: 1.74, rKneeZ: -0.02, lHipZ: -0.82, lShZ: 1.84, rShZ: -1.04 },
      recovery: { pelvisY: 0.88, pelvisRotZ: 0.12, torsoRotZ: -0.12 },
      swingArc: 'spin',
    },
    airAttack: {
      windup: { pelvisY: 0.95, torsoRotZ: 0.24, lHipZ: -0.42, rHipZ: 0.64, lKneeZ: -1.2, rKneeZ: -1.2 },
      active: { pelvisY: 0.92, pelvisRotZ: 0.34, torsoRotZ: -0.26, rHipZ: 1.54, lHipZ: -0.56, rKneeZ: -0.03, lKneeZ: -1.05, rShZ: -0.68 },
      recovery: { pelvisY: 0.9, torsoRotZ: -0.1 },
      swingArc: 'kick',
    },
    grab: {
      windup: { pelvisY: 0.8, torsoRotZ: -0.2, lShZ: 0.52, rShZ: 0.78, lElZ: 1.18, rElZ: 0.92 },
      active: { pelvisY: 0.83, torsoRotZ: -0.46, lShZ: 1.66, rShZ: 1.44, lElZ: 0.18, rElZ: 0.24, rHipZ: 0.54 },
      recovery: { pelvisY: 0.86, torsoRotZ: -0.14 },
      swingArc: 'thrust',
    },
    throw: {
      windup: { pelvisY: 0.76, torsoRotZ: 0.42, lShZ: 1.82, rShZ: -0.64, rHipZ: -0.38, rKneeZ: -1.1 },
      active: { pelvisY: 0.96, pelvisRotZ: 0.28, torsoRotZ: -0.54, lShZ: 1.72, rShZ: 1.32, rHipZ: 1.42, rKneeZ: -0.04 },
      recovery: { pelvisY: 0.88, torsoRotZ: -0.12 },
      swingArc: 'upper',
    },
    special: {
      windup: { pelvisY: 0.72, torsoRotZ: -0.48, rShZ: -1.12, rElZ: 1.34, lShZ: 1.12, lHipZ: -0.52, rHipZ: 0.54 },
      active: { pelvisY: 0.88, torsoRotZ: -0.64, rShZ: 1.78, rElZ: 0.02, lShZ: -1.14, rHipZ: 0.72, lHipZ: -0.64 },
      recovery: { pelvisY: 0.86, torsoRotZ: -0.2 },
      swingArc: 'thrust',
    },
    finisher: {
      windup: { pelvisY: 0.7, torsoRotZ: 0.48, lShZ: -1.24, rShZ: -1.16, rElZ: 1.24 },
      active: { pelvisY: 0.98, torsoRotZ: -0.66, rShZ: 1.94, lShZ: 1.74, rElZ: 0.04, lElZ: 0.08, rHipZ: 0.84, rKneeZ: -0.32 },
      recovery: { pelvisY: 0.88, torsoRotZ: -0.14 },
      swingArc: 'spin',
    },
  },

  pivot_lance: {
    light1: {
      windup: { pelvisY: 0.87, torsoRotZ: 0.16, rShZ: -0.62, rElZ: 1.28, lShZ: 1.12, lElZ: 0.82 },
      active: { pelvisY: 0.88, torsoRotZ: -0.38, rShZ: 1.62, rElZ: 0.02, lShZ: 1.44, lElZ: 0.18, rHipZ: 0.36 },
      recovery: { pelvisY: 0.88, torsoRotZ: -0.1, rShZ: 0.82, rElZ: 0.78 },
      swingArc: 'thrust',
    },
    light2: {
      windup: { pelvisY: 0.85, torsoRotZ: 0.32, rShZ: 2.08, lShZ: 1.88, rElZ: 0.32, lElZ: 0.38 },
      active: { pelvisY: 0.86, torsoRotZ: -0.52, rShZ: 1.12, lShZ: 1.04, rElZ: 0.06, lElZ: 0.14, rHipZ: 0.44 },
      recovery: { pelvisY: 0.88, torsoRotZ: -0.14 },
      swingArc: 'sweep',
    },
    light3: {
      windup: { pelvisY: 0.76, torsoRotZ: 0.38, rShZ: -1.04, lShZ: 1.38, lHipZ: -0.44, rHipZ: 0.46 },
      active: { pelvisY: 1.08, torsoRotZ: 0.24, rShZ: 2.66, lShZ: 2.18, rElZ: 0.04, rHipZ: 0.84, rKneeZ: -0.82 },
      recovery: { pelvisY: 0.9, torsoRotZ: -0.06 },
      swingArc: 'upper',
    },
    heavy: {
      windup: { pelvisY: 0.8, torsoRotZ: 0.46, rShZ: -1.32, rElZ: 0.84, lShZ: 1.42, lElZ: 0.56 },
      active: { pelvisY: 0.84, torsoRotZ: -0.6, rShZ: 1.68, rElZ: 0.02, lShZ: 1.52, lElZ: 0.06, rHipZ: 0.64, lHipZ: -0.56 },
      recovery: { pelvisY: 0.87, torsoRotZ: -0.2 },
      swingArc: 'thrust',
    },
    airAttack: {
      windup: { pelvisY: 0.96, torsoRotZ: 0.22, rShZ: 2.38, lShZ: 2.14 },
      active: { pelvisY: 0.88, torsoRotZ: -0.78, rShZ: 1.32, lShZ: 1.18, rElZ: 0.04, lElZ: 0.08, rHipZ: 0.68, lHipZ: -0.62 },
      recovery: { pelvisY: 0.9, torsoRotZ: -0.15 },
      swingArc: 'slam',
    },
    grab: {
      windup: { pelvisY: 0.85, torsoRotZ: 0.14, lShZ: 0.44, rShZ: 0.32, lElZ: 1.02, rElZ: 1.08 },
      active: { pelvisY: 0.86, torsoRotZ: -0.32, lShZ: 1.56, rShZ: 1.48, lElZ: 0.18, rElZ: 0.22, rHipZ: 0.42 },
      recovery: { pelvisY: 0.88, torsoRotZ: -0.08 },
      swingArc: 'thrust',
    },
    throw: {
      windup: { pelvisY: 0.8, torsoRotZ: 0.36, rShZ: 2.12, lShZ: 1.94, rElZ: 0.36 },
      active: { pelvisY: 0.98, torsoRotZ: -0.48, rShZ: 2.46, lShZ: 2.18, rElZ: 0.05, rHipZ: 0.62 },
      recovery: { pelvisY: 0.89, torsoRotZ: -0.08 },
      swingArc: 'upper',
    },
    special: {
      windup: { pelvisY: 0.74, torsoRotZ: 0.4, rShZ: -1.22, rElZ: 1.18, lShZ: 1.34, lHipZ: -0.48, rHipZ: 0.52 },
      active: { pelvisY: 0.92, torsoRotZ: -0.66, rShZ: 1.72, rElZ: 0.02, lShZ: 1.58, lElZ: 0.04, rHipZ: 0.68, lHipZ: -0.6 },
      recovery: { pelvisY: 0.88, torsoRotZ: -0.18 },
      swingArc: 'thrust',
    },
    finisher: {
      windup: { pelvisY: 0.74, torsoRotZ: 0.48, rShZ: -1.42, rElZ: 0.88, lShZ: 1.46 },
      active: { pelvisY: 0.96, torsoRotZ: -0.7, rShZ: 1.76, lShZ: 1.66, rElZ: 0.02, lElZ: 0.02, rHipZ: 0.82, lHipZ: -0.72 },
      recovery: { pelvisY: 0.89, torsoRotZ: -0.14 },
      swingArc: 'thrust',
    },
  },

  prism_striker: {
    light1: {
      windup: { pelvisY: 0.88, torsoRotZ: 0.18, torsoRotY: -0.36, rShZ: -0.48, rElZ: 1.48 },
      active: { pelvisY: 0.9, torsoRotZ: -0.3, torsoRotY: 0.46, rShZ: 1.68, rElZ: 0.04, lShZ: 0.92, rHipZ: 0.36 },
      recovery: { pelvisY: 0.89, torsoRotZ: -0.08, rShZ: 0.9 },
      swingArc: 'punch',
    },
    light2: {
      windup: { pelvisY: 0.87, torsoRotZ: 0.24, torsoRotY: 0.52, lShZ: -0.58, lElZ: 1.24 },
      active: { pelvisY: 0.9, torsoRotZ: -0.32, torsoRotY: -0.58, lShZ: 1.82, lElZ: 0.06, rShZ: -0.48, lHipZ: 0.42 },
      recovery: { pelvisY: 0.89, torsoRotZ: -0.08 },
      swingArc: 'punch',
    },
    light3: {
      windup: { pelvisY: 0.74, torsoRotZ: 0.38, lShZ: 2.18, rShZ: -0.96, rElZ: 1.38 },
      active: { pelvisY: 1.09, torsoRotZ: 0.26, torsoRotY: 0.44, rShZ: 2.68, rElZ: 0.08, lShZ: -0.84, rHipZ: 0.76, rKneeZ: -0.62 },
      recovery: { pelvisY: 0.9, torsoRotZ: -0.04 },
      swingArc: 'upper',
    },
    heavy: {
      windup: { pelvisY: 0.79, torsoRotZ: 0.46, torsoRotY: -0.66, rShZ: -1.42, rElZ: 0.62, lShZ: 1.22 },
      active: { pelvisY: 0.84, torsoRotZ: -0.58, torsoRotY: 0.72, rShZ: 1.6, rElZ: 0.04, lShZ: -0.94, rHipZ: 0.66 },
      recovery: { pelvisY: 0.88, torsoRotZ: -0.18 },
      swingArc: 'punch',
    },
    airAttack: {
      windup: { pelvisY: 0.96, torsoRotZ: 0.24, lShZ: 2.26, rShZ: 2.26 },
      active: { pelvisY: 0.91, torsoRotZ: -0.52, lShZ: 1.18, rShZ: 1.18, lElZ: 0.06, rElZ: 0.06, rHipZ: 0.76, lHipZ: -0.44 },
      recovery: { pelvisY: 0.9, torsoRotZ: -0.1 },
      swingArc: 'slam',
    },
    grab: {
      windup: { pelvisY: 0.85, torsoRotZ: 0.12, lShZ: 0.56, rShZ: 0.56, lElZ: 1.04, rElZ: 1.04 },
      active: { pelvisY: 0.88, torsoRotZ: -0.28, lShZ: 1.62, rShZ: 1.62, lElZ: 0.24, rElZ: 0.24, rHipZ: 0.46 },
      recovery: { pelvisY: 0.89, torsoRotZ: -0.06 },
      swingArc: 'punch',
    },
    throw: {
      windup: { pelvisY: 0.8, torsoRotZ: 0.36, lShZ: 2.24, rShZ: 2.24 },
      active: { pelvisY: 0.98, torsoRotZ: -0.5, lShZ: 2.04, rShZ: 2.04, lElZ: 0.04, rElZ: 0.04, rHipZ: 0.66 },
      recovery: { pelvisY: 0.89, torsoRotZ: -0.1 },
      swingArc: 'upper',
    },
    special: {
      windup: { pelvisY: 0.72, torsoRotZ: 0.26, lShZ: 0.78, rShZ: 0.78, lElZ: 1.68, rElZ: 1.68 },
      active: { pelvisY: 1.0, torsoRotZ: -0.16, lShZ: -1.48, rShZ: 1.56, lElZ: 0.04, rElZ: 0.04, lHipZ: -0.52, rHipZ: 0.52 },
      recovery: { pelvisY: 0.89, torsoRotZ: -0.04 },
      swingArc: 'spin',
    },
    finisher: {
      windup: { pelvisY: 0.72, torsoRotZ: 0.44, lShZ: 2.54, rShZ: 2.54 },
      active: { pelvisY: 1.02, torsoRotZ: -0.64, lShZ: 1.24, rShZ: 1.24, lElZ: 0.04, rElZ: 0.04, rHipZ: 0.76 },
      recovery: { pelvisY: 0.89, torsoRotZ: -0.12 },
      swingArc: 'slam',
    },
  },

  wind_chakram: {
    light1: {
      windup: { pelvisY: 0.86, torsoRotZ: 0.2, rShZ: -0.78, rElZ: 0.88, lShZ: 0.94, rWristZ: 0.38 },
      active: { pelvisY: 0.89, torsoRotZ: -0.36, rShZ: 1.72, rElZ: 0.06, lShZ: -0.72, rWristZ: -0.14, rHipZ: 0.42 },
      recovery: { pelvisY: 0.88, torsoRotZ: -0.1, rShZ: 0.92 },
      swingArc: 'spin',
    },
    light2: {
      windup: { pelvisY: 0.84, torsoRotZ: 0.26, rShZ: 2.24, rElZ: 0.26, lShZ: -0.58 },
      active: { pelvisY: 0.92, pelvisRotZ: 0.24, torsoRotZ: -0.42, rShZ: 1.18, rElZ: 0.05, lShZ: 1.42, rHipZ: 0.54 },
      recovery: { pelvisY: 0.89, pelvisRotZ: 0.04 },
      swingArc: 'sweep',
    },
    light3: {
      windup: { pelvisY: 0.76, torsoRotZ: 0.32, rShZ: -1.04, rElZ: 0.74, lHipZ: -0.42, rHipZ: 0.48 },
      active: { pelvisY: 1.08, torsoRotZ: 0.26, rShZ: 2.66, rElZ: 0.06, lShZ: -0.94, rHipZ: 0.84, rKneeZ: -0.76 },
      recovery: { pelvisY: 0.9, torsoRotZ: -0.06 },
      swingArc: 'upper',
    },
    heavy: {
      windup: { pelvisY: 0.8, torsoRotZ: 0.48, rShZ: 2.48, lShZ: -0.82, rElZ: 0.32 },
      active: { pelvisY: 0.86, torsoRotZ: -0.62, rShZ: 1.54, rElZ: 0.04, lShZ: -1.04, rHipZ: 0.66, lHipZ: -0.54 },
      recovery: { pelvisY: 0.88, torsoRotZ: -0.18 },
      swingArc: 'spin',
    },
    airAttack: {
      windup: { pelvisY: 0.96, torsoRotZ: 0.24, rShZ: 2.34, lShZ: -0.86 },
      active: { pelvisY: 0.92, pelvisRotZ: 0.42, torsoRotZ: -0.44, rShZ: 1.48, rElZ: 0.06, rHipZ: 0.88, lHipZ: -0.62 },
      recovery: { pelvisY: 0.9, pelvisRotZ: 0.06 },
      swingArc: 'spin',
    },
    grab: {
      windup: { pelvisY: 0.84, torsoRotZ: 0.14, lShZ: 0.56, rShZ: 0.44, lElZ: 0.92, rElZ: 0.98 },
      active: { pelvisY: 0.87, torsoRotZ: -0.34, lShZ: 1.62, rShZ: 1.44, lElZ: 0.18, rElZ: 0.24, rHipZ: 0.48 },
      recovery: { pelvisY: 0.88, torsoRotZ: -0.08 },
      swingArc: 'thrust',
    },
    throw: {
      windup: { pelvisY: 0.8, torsoRotZ: 0.38, rShZ: -0.96, lShZ: 1.38 },
      active: { pelvisY: 0.96, torsoRotZ: -0.54, rShZ: 1.88, lShZ: -1.04, rElZ: 0.04, rHipZ: 0.62 },
      recovery: { pelvisY: 0.89, torsoRotZ: -0.1 },
      swingArc: 'spin',
    },
    special: {
      // Discus Boomerang Throw!
      windup: { pelvisY: 0.8, torsoRotZ: 0.36, rShZ: -1.42, rElZ: 0.46, lShZ: 1.32, lElZ: 0.26, lHipZ: -0.46, rHipZ: 0.48 },
      active: { pelvisY: 0.9, torsoRotZ: -0.52, rShZ: 1.76, rElZ: 0.03, lShZ: -1.06, rHipZ: 0.66, lHipZ: -0.52 },
      recovery: { pelvisY: 0.88, torsoRotZ: -0.14, rShZ: 1.05 },
      swingArc: 'spin',
    },
    finisher: {
      windup: { pelvisY: 0.74, torsoRotZ: 0.46, rShZ: -1.36, lShZ: 1.56 },
      active: { pelvisY: 1.06, pelvisRotZ: 0.56, torsoRotZ: -0.34, rShZ: 1.86, lShZ: -1.32, rHipZ: 0.94, lHipZ: -0.74 },
      recovery: { pelvisY: 0.9, pelvisRotZ: 0.08 },
      swingArc: 'spin',
    },
  },

  pyro_fist: {
    light1: {
      windup: { pelvisY: 0.82, torsoRotZ: 0.2, rShZ: -0.58, rElZ: 1.62, lShZ: 1.12, lElZ: 1.44 },
      active: { pelvisY: 0.85, torsoRotZ: -0.34, rShZ: 1.76, rElZ: 0.03, lShZ: -0.52, lElZ: 1.24, rHipZ: 0.42 },
      recovery: { pelvisY: 0.86, torsoRotZ: -0.12, rShZ: 0.92, rElZ: 1.22 },
      swingArc: 'punch',
    },
    light2: {
      windup: { pelvisY: 0.8, torsoRotZ: 0.28, lShZ: -0.64, lElZ: 1.48, rShZ: 0.64, rElZ: 1.46 },
      active: { pelvisY: 0.84, torsoRotZ: -0.44, lShZ: 1.82, lElZ: 0.16, rShZ: -0.68, lHipZ: 0.48 },
      recovery: { pelvisY: 0.86, torsoRotZ: -0.14 },
      swingArc: 'punch',
    },
    light3: {
      // Shoryuken-style Blaze Dragon Rising Uppercut!
      windup: { pelvisY: 0.68, torsoRotZ: 0.42, rShZ: -1.04, rElZ: 1.56, lShZ: 0.62, lHipZ: -0.48, lKneeZ: -0.62, rHipZ: 0.52, rKneeZ: -0.56 },
      active: { pelvisY: 1.12, torsoRotZ: 0.34, rShZ: 2.82, rElZ: 0.12, lShZ: -0.84, rHipZ: 1.08, rKneeZ: -1.24, lHipZ: -0.42, lKneeZ: -0.12 },
      recovery: { pelvisY: 0.9, torsoRotZ: -0.06, rShZ: 1.4 },
      swingArc: 'upper',
    },
    heavy: {
      // Blazing Spinning Heel Kick!
      windup: { pelvisY: 0.82, pelvisRotZ: -0.24, torsoRotZ: 0.32, torsoRotY: 0.64, lHipZ: -0.52, lKneeZ: -1.34, rShZ: 1.28, lShZ: -0.78 },
      active: { pelvisY: 0.98, pelvisRotZ: 0.42, torsoRotZ: 0.22, torsoRotY: -0.68, lHipZ: 1.78, lKneeZ: -0.02, rHipZ: -0.48, lShZ: -1.04, rShZ: 1.42 },
      recovery: { pelvisY: 0.87, pelvisRotZ: 0.04, torsoRotZ: -0.1, lHipZ: 0.32 },
      swingArc: 'kick',
    },
    airAttack: {
      windup: { pelvisY: 0.96, torsoRotZ: 0.24, rShZ: 2.42, lShZ: 2.24 },
      active: { pelvisY: 0.86, torsoRotZ: -0.68, rShZ: 1.24, lShZ: 1.12, rElZ: 0.04, rHipZ: 0.82, lHipZ: -0.58 },
      recovery: { pelvisY: 0.9, torsoRotZ: -0.14 },
      swingArc: 'slam',
    },
    grab: {
      windup: { pelvisY: 0.8, torsoRotZ: 0.16, lShZ: 0.46, rShZ: 0.46, lElZ: 1.16, rElZ: 1.16 },
      active: { pelvisY: 0.84, torsoRotZ: -0.34, lShZ: 1.62, rShZ: 1.56, lElZ: 0.36, rElZ: 0.36, rHipZ: 0.52 },
      recovery: { pelvisY: 0.86, torsoRotZ: -0.1 },
      swingArc: 'punch',
    },
    throw: {
      windup: { pelvisY: 0.74, torsoRotZ: 0.46, lShZ: 2.18, rShZ: 2.18 },
      active: { pelvisY: 0.94, torsoRotZ: -0.6, lShZ: 1.52, rShZ: 1.52, lElZ: 0.06, rElZ: 0.06, rHipZ: 0.68 },
      recovery: { pelvisY: 0.86, torsoRotZ: -0.16 },
      swingArc: 'slam',
    },
    special: {
      // Double-Palm Ember Wave Burst!
      windup: { pelvisY: 0.74, torsoRotZ: 0.36, lShZ: -0.78, rShZ: -0.78, lElZ: 1.68, rElZ: 1.68, lHipZ: -0.46, rHipZ: 0.48 },
      active: { pelvisY: 0.86, torsoRotZ: -0.48, lShZ: 1.64, rShZ: 1.56, lElZ: 0.04, rElZ: 0.04, rHipZ: 0.62, lHipZ: -0.52 },
      recovery: { pelvisY: 0.86, torsoRotZ: -0.14 },
      swingArc: 'thrust',
    },
    finisher: {
      windup: { pelvisY: 0.68, torsoRotZ: 0.52, lShZ: -1.32, rShZ: -1.32, lElZ: 1.44, rElZ: 1.44 },
      active: { pelvisY: 1.04, torsoRotZ: -0.56, lShZ: 2.18, rShZ: 2.18, lElZ: 0.04, rElZ: 0.04, rHipZ: 0.86 },
      recovery: { pelvisY: 0.88, torsoRotZ: -0.14 },
      swingArc: 'slam',
    },
  },

  frost_axe: {
    // Glacier Cleaver: 100% heavy Frost Battle-Axe cleaves, halberd sweeps & glacial overhead slams!
    light1: {
      windup: { pelvisY: 0.86, torsoRotZ: 0.3, torsoRotY: -0.52, rShZ: 2.24, lShZ: 1.72, rElZ: 0.34, rWristZ: 0.62 },
      active: { pelvisY: 0.87, torsoRotZ: -0.44, torsoRotY: 0.56, rShZ: 1.26, lShZ: 1.06, rElZ: 0.05, rWristZ: -0.2, rHipZ: 0.42 },
      recovery: { pelvisY: 0.88, torsoRotZ: -0.14, rShZ: 0.88 },
      swingArc: 'sweep',
    },
    light2: {
      windup: { pelvisY: 0.84, torsoRotZ: -0.18, torsoRotY: 0.54, rShZ: -0.88, lShZ: 0.84, rElZ: 0.58, rWristZ: -0.22 },
      active: { pelvisY: 0.88, torsoRotZ: -0.42, torsoRotY: -0.62, rShZ: 1.62, lShZ: 1.18, rElZ: 0.06, rWristZ: 0.14, rHipZ: 0.5 },
      recovery: { pelvisY: 0.88, torsoRotZ: -0.12 },
      swingArc: 'sweep',
    },
    light3: {
      windup: { pelvisY: 0.78, torsoRotZ: 0.46, torsoRotY: -0.44, rShZ: 2.66, lShZ: 2.48, rElZ: 0.24, rWristZ: 0.72 },
      active: { pelvisY: 0.81, torsoRotZ: -0.68, torsoRotY: 0.48, rShZ: 0.96, lShZ: 0.92, rElZ: 0.06, rWristZ: -0.32, rHipZ: 0.62, lHipZ: -0.52 },
      recovery: { pelvisY: 0.87, torsoRotZ: -0.22 },
      swingArc: 'slam',
    },
    heavy: {
      windup: { pelvisY: 0.76, torsoRotZ: 0.58, torsoRotY: -0.74, rShZ: 2.78, lShZ: 2.64, rElZ: 0.2, lElZ: 0.22, rWristZ: 0.78 },
      active: { pelvisY: 0.75, torsoRotZ: -0.82, torsoRotY: 0.72, rShZ: 0.88, lShZ: 0.88, rElZ: 0.06, lElZ: 0.06, rWristZ: -0.36, rHipZ: 0.7, lHipZ: -0.6 },
      recovery: { pelvisY: 0.86, torsoRotZ: -0.26 },
      swingArc: 'slam',
    },
    airAttack: {
      windup: { pelvisY: 0.96, torsoRotZ: 0.36, rShZ: 2.62, lShZ: 2.44, rWristZ: 0.68 },
      active: { pelvisY: 0.88, torsoRotZ: -0.72, rShZ: 1.04, lShZ: 0.98, rElZ: 0.06, rWristZ: -0.28, rHipZ: 0.68, lHipZ: -0.54 },
      recovery: { pelvisY: 0.9, torsoRotZ: -0.16 },
      swingArc: 'slam',
    },
    grab: {
      windup: { pelvisY: 0.84, torsoRotZ: 0.14, lShZ: 0.64, rShZ: 0.44, lElZ: 0.92, rElZ: 0.96 },
      active: { pelvisY: 0.87, torsoRotZ: -0.32, lShZ: 1.62, rShZ: 1.44, lElZ: 0.18, rElZ: 0.24, rHipZ: 0.5 },
      recovery: { pelvisY: 0.88, torsoRotZ: -0.08 },
      swingArc: 'thrust',
    },
    throw: {
      windup: { pelvisY: 0.78, torsoRotZ: 0.44, lShZ: 2.34, rShZ: 2.24 },
      active: { pelvisY: 0.96, torsoRotZ: -0.6, lShZ: 1.94, rShZ: 1.84, lElZ: 0.05, rElZ: 0.05, rHipZ: 0.68 },
      recovery: { pelvisY: 0.88, torsoRotZ: -0.14 },
      swingArc: 'slam',
    },
    special: {
      // Glacial Shatter Axe Slam!
      windup: { pelvisY: 0.74, torsoRotZ: 0.52, rShZ: 2.74, lShZ: 2.6, rElZ: 0.24, lElZ: 0.24, rWristZ: 0.76 },
      active: { pelvisY: 0.76, torsoRotZ: -0.84, rShZ: 0.92, lShZ: 0.88, rElZ: 0.05, lElZ: 0.05, rWristZ: -0.38, rHipZ: 0.74, lHipZ: -0.58 },
      recovery: { pelvisY: 0.87, torsoRotZ: -0.24 },
      swingArc: 'slam',
    },
    finisher: {
      windup: { pelvisY: 0.72, torsoRotZ: 0.6, rShZ: 2.82, lShZ: 2.72, rWristZ: 0.78 },
      active: { pelvisY: 0.96, torsoRotZ: -0.84, rShZ: 1.02, lShZ: 0.98, rElZ: 0.04, lElZ: 0.04, rWristZ: -0.36, rHipZ: 0.86, lHipZ: -0.68 },
      recovery: { pelvisY: 0.89, torsoRotZ: -0.18 },
      swingArc: 'slam',
    },
  },

  optic_scout: {
    // Vector Optic: razor-sharp calibrated tactical strikes & visor pulse beam!
    light1: {
      windup: { pelvisY: 0.87, torsoRotZ: 0.12, rShZ: -0.44, rElZ: 1.38, lShZ: 1.18, lElZ: 0.96 },
      active: { pelvisY: 0.88, torsoRotZ: -0.32, rShZ: 1.72, rElZ: 0.02, lShZ: 0.64, lElZ: 1.24, rHipZ: 0.36 },
      recovery: { pelvisY: 0.88, torsoRotZ: -0.08, rShZ: 0.96 },
      swingArc: 'thrust',
    },
    light2: {
      windup: { pelvisY: 0.86, torsoRotZ: 0.18, lShZ: -0.54, lElZ: 1.28, rShZ: 0.84 },
      active: { pelvisY: 0.88, torsoRotZ: -0.38, lShZ: 1.84, lElZ: 0.04, rShZ: -0.48, lHipZ: 0.42 },
      recovery: { pelvisY: 0.88, torsoRotZ: -0.1 },
      swingArc: 'punch',
    },
    light3: {
      windup: { pelvisY: 0.84, torsoRotZ: 0.18, rHipZ: -0.38, rKneeZ: -1.16, lShZ: 1.14, rShZ: -0.46 },
      active: { pelvisY: 0.98, pelvisRotZ: 0.28, torsoRotZ: 0.16, rHipZ: 1.66, rKneeZ: -0.02, lHipZ: -0.42, lShZ: 1.38 },
      recovery: { pelvisY: 0.89, pelvisRotZ: 0.04 },
      swingArc: 'kick',
    },
    heavy: {
      // Tactical Precision Side-Thrust Kick!
      windup: { pelvisY: 0.86, pelvisRotZ: -0.18, torsoRotZ: 0.26, rHipZ: -0.48, rKneeZ: -1.38, lShZ: 1.18, rShZ: -0.52 },
      active: { pelvisY: 0.95, pelvisRotZ: 0.38, torsoRotZ: 0.28, rHipZ: 1.68, rKneeZ: -0.02, lHipZ: -0.44, lShZ: 1.44, rShZ: -0.92 },
      recovery: { pelvisY: 0.88, pelvisRotZ: 0.04, torsoRotZ: -0.06, rHipZ: 0.34 },
      swingArc: 'kick',
    },
    airAttack: {
      windup: { pelvisY: 0.95, torsoRotZ: 0.22, rHipZ: 0.56, rKneeZ: -1.22 },
      active: { pelvisY: 0.92, pelvisRotZ: 0.36, torsoRotZ: -0.22, rHipZ: 1.54, rKneeZ: -0.03, lHipZ: -0.54, lShZ: 1.24, rShZ: -0.76 },
      recovery: { pelvisY: 0.9, pelvisRotZ: 0.04 },
      swingArc: 'kick',
    },
    grab: {
      windup: { pelvisY: 0.84, torsoRotZ: 0.12, lShZ: 0.52, rShZ: 0.52, lElZ: 1.04, rElZ: 1.04 },
      active: { pelvisY: 0.87, torsoRotZ: -0.28, lShZ: 1.64, rShZ: 1.58, lElZ: 0.16, rElZ: 0.16, rHipZ: 0.44 },
      recovery: { pelvisY: 0.88, torsoRotZ: -0.06 },
      swingArc: 'thrust',
    },
    throw: {
      windup: { pelvisY: 0.82, torsoRotZ: 0.32, lShZ: 1.98, rShZ: 1.88 },
      active: { pelvisY: 0.94, torsoRotZ: -0.48, lShZ: 1.72, rShZ: 1.62, lElZ: 0.05, rElZ: 0.05, rHipZ: 0.58 },
      recovery: { pelvisY: 0.88, torsoRotZ: -0.1 },
      swingArc: 'upper',
    },
    special: {
      // Tactical Visor Lock-On Pulse Shot!
      windup: { pelvisY: 0.84, torsoRotZ: 0.06, lShZ: 1.56, lElZ: 0.06, rShZ: 1.12, rElZ: 1.48, lHipZ: -0.34, rHipZ: 0.38 },
      active: { pelvisY: 0.86, torsoRotZ: -0.24, lShZ: 1.68, lElZ: 0.03, rShZ: 1.62, rElZ: 0.03, rHipZ: 0.48, lHipZ: -0.4 },
      recovery: { pelvisY: 0.88, torsoRotZ: -0.08 },
      swingArc: 'thrust',
    },
    finisher: {
      windup: { pelvisY: 0.78, torsoRotZ: 0.38, lShZ: -0.96, rShZ: -0.96, lElZ: 1.42, rElZ: 1.42 },
      active: { pelvisY: 0.96, torsoRotZ: -0.58, lShZ: 1.82, rShZ: 1.78, lElZ: 0.02, rElZ: 0.02, rHipZ: 0.78 },
      recovery: { pelvisY: 0.89, torsoRotZ: -0.12 },
      swingArc: 'thrust',
    },
  },

  boss_prime: {
    light1: {
      windup: { pelvisY: 0.86, torsoRotZ: 0.28, torsoRotY: -0.54, rShZ: 2.28, lShZ: 1.72, rElZ: 0.28, rWristZ: 0.64 },
      active: { pelvisY: 0.88, torsoRotZ: -0.42, torsoRotY: 0.62, rShZ: 1.22, lShZ: 1.04, rElZ: 0.04, rWristZ: -0.22, rHipZ: 0.44 },
      recovery: { pelvisY: 0.89, torsoRotZ: -0.12, rWristZ: 0.38 },
      swingArc: 'sweep',
    },
    light2: {
      windup: { pelvisY: 0.84, torsoRotZ: -0.22, torsoRotY: 0.58, rShZ: -1.04, lShZ: 0.92, rElZ: 0.64, rWristZ: -0.28 },
      active: { pelvisY: 0.9, torsoRotZ: -0.46, torsoRotY: -0.66, rShZ: 1.66, lShZ: -0.78, rElZ: 0.04, rWristZ: 0.16, rHipZ: 0.52 },
      recovery: { pelvisY: 0.89, torsoRotZ: -0.12, rWristZ: 0.36 },
      swingArc: 'sweep',
    },
    light3: {
      windup: { pelvisY: 0.76, torsoRotZ: 0.44, torsoRotY: -0.48, rShZ: -1.16, lShZ: 1.38, rWristZ: -0.32 },
      active: { pelvisY: 1.08, torsoRotZ: 0.28, torsoRotY: 0.44, rShZ: 2.68, lShZ: 2.12, rElZ: 0.04, rWristZ: 0.28, rHipZ: 0.76, rKneeZ: -0.68 },
      recovery: { pelvisY: 0.91, torsoRotZ: -0.05, rWristZ: 0.44 },
      swingArc: 'upper',
    },
    heavy: {
      windup: { pelvisY: 0.8, torsoRotZ: 0.54, torsoRotY: -0.72, rShZ: 2.74, lShZ: 2.58, rElZ: 0.2, lElZ: 0.24, rWristZ: 0.76 },
      active: { pelvisY: 0.78, torsoRotZ: -0.74, torsoRotY: 0.68, rShZ: 0.98, lShZ: 0.92, rElZ: 0.06, lElZ: 0.06, rWristZ: -0.34, rHipZ: 0.68, lHipZ: -0.58 },
      recovery: { pelvisY: 0.86, torsoRotZ: -0.24, rWristZ: 0.32 },
      swingArc: 'slam',
    },
    airAttack: {
      windup: { pelvisY: 0.96, torsoRotZ: 0.34, rShZ: 2.56, lShZ: 2.34, rWristZ: 0.68 },
      active: { pelvisY: 0.88, torsoRotZ: -0.68, rShZ: 1.12, lShZ: 1.04, rElZ: 0.05, lElZ: 0.05, rWristZ: -0.30, rHipZ: 0.68, lHipZ: -0.52 },
      recovery: { pelvisY: 0.9, torsoRotZ: -0.15, rWristZ: 0.34 },
      swingArc: 'slam',
    },
    grab: {
      windup: { pelvisY: 0.84, torsoRotZ: 0.14, lShZ: 0.64, rShZ: 0.34, lElZ: 0.94, rElZ: 0.98, rWristZ: 0.52 },
      active: { pelvisY: 0.88, torsoRotZ: -0.34, lShZ: 1.66, rShZ: 1.24, lElZ: 0.16, rElZ: 0.38, rWristZ: 0.36, rHipZ: 0.52 },
      recovery: { pelvisY: 0.89, torsoRotZ: -0.08 },
      swingArc: 'thrust',
    },
    throw: {
      windup: { pelvisY: 0.78, torsoRotZ: 0.44, lShZ: 2.36, rShZ: 2.28, rWristZ: 0.70 },
      active: { pelvisY: 0.98, torsoRotZ: -0.62, lShZ: 1.98, rShZ: 1.88, lElZ: 0.04, rElZ: 0.04, rWristZ: -0.28, rHipZ: 0.72 },
      recovery: { pelvisY: 0.89, torsoRotZ: -0.12 },
      swingArc: 'slam',
    },
    special: {
      windup: { pelvisY: 0.74, torsoRotZ: 0.42, rShZ: 2.56, lShZ: 2.42, rElZ: 0.26, lElZ: 0.26, rWristZ: 0.74 },
      active: { pelvisY: 0.92, torsoRotZ: -0.62, rShZ: 1.24, lShZ: 1.18, rElZ: 0.04, lElZ: 0.04, rWristZ: -0.32, rHipZ: 0.68 },
      recovery: { pelvisY: 0.88, torsoRotZ: -0.18 },
      swingArc: 'slam',
    },
    finisher: {
      windup: { pelvisY: 0.72, torsoRotZ: 0.56, rShZ: 2.78, lShZ: 2.68, lHipZ: -0.5, rHipZ: 0.5, rWristZ: 0.82 },
      active: { pelvisY: 0.98, torsoRotZ: -0.78, rShZ: 1.12, lShZ: 1.06, rElZ: 0.04, lElZ: 0.04, rWristZ: -0.36, rHipZ: 0.88, lHipZ: -0.72 },
      recovery: { pelvisY: 0.89, torsoRotZ: -0.16 },
      swingArc: 'slam',
    },
  },

  kugel_bauch: {
    light1: {
      windup: { pelvisY: 0.82, torsoRotZ: 0.22, rShZ: -0.44, rElZ: 1.32, lShZ: 0.92, lElZ: 1.18, rWristZ: 0.35 },
      active: { pelvisY: 0.86, torsoRotZ: -0.35, rShZ: 1.54, rElZ: 0.06, lShZ: 0.42, lElZ: 1.12, rWristZ: -0.42, rHipZ: 0.42 },
      recovery: { pelvisY: 0.87, torsoRotZ: -0.1, rShZ: 0.76, rElZ: 1.05 },
      swingArc: 'thrust',
    },
    light2: {
      windup: { pelvisY: 0.80, torsoRotZ: 0.28, lShZ: -0.48, lElZ: 1.24, rShZ: 0.68, lWristZ: 0.35 },
      active: { pelvisY: 0.87, torsoRotZ: -0.42, lShZ: 1.62, lElZ: 0.08, rShZ: -0.38, lWristZ: -0.42, lHipZ: 0.46 },
      recovery: { pelvisY: 0.86, torsoRotZ: -0.12, lShZ: 0.72 },
      swingArc: 'thrust',
    },
    light3: {
      windup: { pelvisY: 0.72, torsoRotZ: 0.38, rShZ: -0.78, lShZ: 0.48 },
      active: { pelvisY: 1.05, torsoRotZ: 0.28, rShZ: 2.52, rElZ: 0.24, lShZ: -0.55, rHipZ: 0.55 },
      recovery: { pelvisY: 0.88, torsoRotZ: -0.05 },
      swingArc: 'upper',
    },
    heavy: {
      // Sumo High-Leg Shiko Stomp Kick!
      windup: { pelvisY: 0.84, pelvisRotZ: -0.22, torsoRotZ: 0.32, rHipZ: 1.42, rKneeZ: -1.12, lShZ: 1.56, rShZ: -0.74 },
      active: { pelvisY: 0.92, pelvisRotZ: 0.34, torsoRotZ: 0.2, rHipZ: 1.64, rKneeZ: -0.04, lHipZ: -0.42, lShZ: 1.48, rShZ: -0.96 },
      recovery: { pelvisY: 0.85, pelvisRotZ: 0.04, torsoRotZ: -0.12, rHipZ: 0.38 },
      swingArc: 'kick',
    },
    airAttack: {
      windup: { pelvisY: 0.92, torsoRotZ: 0.28, rShZ: 1.85, lShZ: 1.85 },
      active: { pelvisY: 0.88, torsoRotZ: -0.48, rShZ: 1.15, lShZ: 1.15, rHipZ: 0.82, lHipZ: -0.55 },
      recovery: { pelvisY: 0.89, torsoRotZ: -0.12 },
      swingArc: 'slam',
    },
    grab: {
      windup: { pelvisY: 0.80, torsoRotZ: 0.16, lShZ: 0.48, rShZ: 0.48 },
      active: { pelvisY: 0.84, torsoRotZ: -0.32, lShZ: 1.52, rShZ: 1.48, rHipZ: 0.46 },
      recovery: { pelvisY: 0.85, torsoRotZ: -0.1 },
      swingArc: 'punch',
    },
    throw: {
      windup: { pelvisY: 0.74, torsoRotZ: 0.42, lShZ: 2.15, rShZ: 2.15 },
      active: { pelvisY: 0.94, torsoRotZ: -0.64, lShZ: 1.42, rShZ: 1.42, rHipZ: 0.68 },
      recovery: { pelvisY: 0.86, torsoRotZ: -0.15 },
      swingArc: 'slam',
    },
    special: {
      // Leaping Belly-Bounce Sumo Shockwave (rebounds projectiles + armored hop)!
      windup: { pelvisY: 0.64, torsoRotZ: 0.48, lShZ: -0.78, rShZ: -0.78, lElZ: 0.42, rElZ: 0.42, lHipZ: -0.52, lKneeZ: -0.68, rHipZ: 0.52, rKneeZ: -0.64 },
      active: { pelvisY: 1.14, pelvisRotZ: -0.14, torsoRotZ: 0.34, lShZ: -1.32, rShZ: 1.44, lElZ: 0.14, rElZ: 0.14, rHipZ: 0.84, rKneeZ: -0.22, lHipZ: -0.58 },
      recovery: { pelvisY: 0.82, torsoRotZ: -0.16, lShZ: 0.42, rShZ: 0.42 },
      swingArc: 'slam',
    },
    finisher: {
      windup: { pelvisY: 0.66, torsoRotZ: 0.58, rShZ: -1.42, lShZ: 1.32, lKneeZ: -0.72, rKneeZ: -0.68 },
      active: { pelvisY: 1.02, torsoRotZ: -0.76, rShZ: 2.04, rElZ: 0.04, lShZ: -0.92, rHipZ: 0.86, lHipZ: -0.56 },
      recovery: { pelvisY: 0.87, torsoRotZ: -0.18 },
      swingArc: 'slam',
    },
  },

  flitzer: {
    light1: {
      windup: { pelvisY: 0.86, torsoRotZ: 0.14, rShZ: -0.48, rElZ: 1.38, lShZ: 0.95 },
      active: { pelvisY: 0.88, torsoRotZ: -0.34, rShZ: 1.78, rElZ: 0.04, lShZ: -0.52, rHipZ: 0.46 },
      recovery: { pelvisY: 0.88, torsoRotZ: -0.08 },
      swingArc: 'punch',
    },
    light2: {
      windup: { pelvisY: 0.88, torsoRotZ: 0.24, rHipZ: -0.36, rKneeZ: -1.12, lShZ: 0.85 },
      active: { pelvisY: 0.92, torsoRotZ: 0.18, rHipZ: 1.54, rKneeZ: -0.04, lHipZ: -0.46, rShZ: -0.72 },
      recovery: { pelvisY: 0.89, torsoRotZ: 0.04 },
      swingArc: 'kick',
    },
    light3: {
      windup: { pelvisY: 0.76, torsoRotZ: 0.34, rHipZ: -0.46, lHipZ: 0.52, lKneeZ: -0.85 },
      active: { pelvisY: 1.12, torsoRotZ: 0.32, rHipZ: 1.76, rKneeZ: -0.04, lHipZ: -0.88, rShZ: 2.68, lShZ: -0.74 },
      recovery: { pelvisY: 0.90, torsoRotZ: -0.05 },
      swingArc: 'upper',
    },
    heavy: {
      windup: { pelvisY: 0.82, torsoRotZ: 0.38, rHipZ: 1.35, lShZ: 1.85 },
      active: { pelvisY: 0.76, torsoRotZ: -0.65, rHipZ: 1.25, rKneeZ: -0.05, lHipZ: -0.62, rShZ: -0.85 },
      recovery: { pelvisY: 0.85, torsoRotZ: -0.16 },
      swingArc: 'sweep',
    },
    airAttack: {
      windup: { pelvisY: 0.94, torsoRotZ: 0.32, rHipZ: 0.62 },
      active: { pelvisY: 0.88, torsoRotZ: 0.24, rHipZ: 1.42, rKneeZ: -0.06, lHipZ: -0.55, rShZ: 1.25 },
      recovery: { pelvisY: 0.89, torsoRotZ: 0.05 },
      swingArc: 'kick',
    },
    grab: {
      windup: { pelvisY: 0.82, torsoRotZ: 0.12, lShZ: 0.45, rShZ: 0.42 },
      active: { pelvisY: 0.85, torsoRotZ: -0.28, lShZ: 1.55, rShZ: 1.52, rHipZ: 0.45 },
      recovery: { pelvisY: 0.86, torsoRotZ: -0.08 },
      swingArc: 'punch',
    },
    throw: {
      windup: { pelvisY: 0.76, torsoRotZ: 0.38, lShZ: 2.12, rShZ: 2.08 },
      active: { pelvisY: 0.95, torsoRotZ: -0.60, lShZ: 1.45, rShZ: 1.42, rHipZ: 0.68 },
      recovery: { pelvisY: 0.87, torsoRotZ: -0.14 },
      swingArc: 'spin',
    },
    special: {
      // Turbo-Dash Sonic Blitz Launch!
      windup: { pelvisY: 0.66, torsoRotZ: -0.62, rShZ: -1.48, lShZ: -1.38, rElZ: 0.28, lElZ: 0.34, rHipZ: 0.68, rKneeZ: -1.16, lHipZ: -0.58 },
      active: { pelvisY: 0.78, pelvisRotZ: -0.18, torsoRotZ: -0.94, rShZ: 2.08, rElZ: 0.02, lShZ: -1.36, lElZ: 0.14, rHipZ: 0.92, lHipZ: -0.86 },
      recovery: { pelvisY: 0.86, torsoRotZ: -0.22, rShZ: 0.94 },
      swingArc: 'thrust',
    },
    finisher: {
      windup: { pelvisY: 0.70, torsoRotZ: 0.54, rShZ: -1.52, lShZ: 1.42, lKneeZ: -0.64 },
      active: { pelvisY: 1.02, torsoRotZ: -0.86, rShZ: 2.22, rElZ: 0.03, lShZ: -1.04, rHipZ: 0.88, lHipZ: -0.72 },
      recovery: { pelvisY: 0.88, torsoRotZ: -0.16 },
      swingArc: 'punch',
    },
  },

  boxhandschuh: {
    light1: {
      windup: { pelvisY: 0.84, torsoRotZ: 0.15, torsoRotY: -0.36, rShZ: -0.44, rElZ: 1.55, lShZ: 1.24, lElZ: 1.48 },
      active: { pelvisY: 0.86, torsoRotZ: -0.26, torsoRotY: 0.48, rShZ: 1.68, rElZ: 0.04, lShZ: 1.02, lElZ: 1.54, rHipZ: 0.35 },
      recovery: { pelvisY: 0.87, torsoRotZ: -0.1, torsoRotY: 0.08, rShZ: 0.94, rElZ: 1.34 },
      swingArc: 'punch',
    },
    light2: {
      windup: { pelvisY: 0.83, torsoRotZ: 0.20, torsoRotY: 0.44, lShZ: -0.48, lElZ: 1.42, rShZ: 0.86, rElZ: 1.52 },
      active: { pelvisY: 0.85, torsoRotZ: -0.34, torsoRotY: -0.56, lShZ: 1.78, lElZ: 0.08, rShZ: -0.45, lHipZ: 0.38 },
      recovery: { pelvisY: 0.86, torsoRotZ: -0.12, torsoRotY: -0.06, lShZ: 1.12, lElZ: 1.46 },
      swingArc: 'punch',
    },
    light3: {
      windup: { pelvisY: 0.74, torsoRotZ: 0.34, torsoRotY: -0.44, rShZ: -0.82, rElZ: 1.42, lShZ: 0.65, lElZ: 1.42 },
      active: { pelvisY: 1.05, torsoRotZ: 0.28, torsoRotY: 0.52, rShZ: 2.62, rElZ: 0.14, lShZ: -0.60, rHipZ: 0.50 },
      recovery: { pelvisY: 0.88, torsoRotZ: -0.05, rShZ: 1.24 },
      swingArc: 'upper',
    },
    heavy: {
      windup: { pelvisY: 0.77, torsoRotZ: 0.46, torsoRotY: -0.72, rShZ: -1.35, rElZ: 0.55, lShZ: 1.25, lElZ: 1.38 },
      active: { pelvisY: 0.82, torsoRotZ: -0.55, torsoRotY: 0.78, rShZ: 1.62, rElZ: 0.05, lShZ: -0.82, rHipZ: 0.64 },
      recovery: { pelvisY: 0.85, torsoRotZ: -0.20, rShZ: 1.04 },
      swingArc: 'punch',
    },
    airAttack: {
      windup: { pelvisY: 0.92, torsoRotZ: 0.24, torsoRotY: -0.32, rShZ: -0.65, rElZ: 1.20 },
      active: { pelvisY: 0.94, torsoRotZ: -0.42, torsoRotY: 0.42, rShZ: 1.70, rElZ: 0.10, rHipZ: 1.12, lHipZ: -0.45 },
      recovery: { pelvisY: 0.90, torsoRotZ: -0.10 },
      swingArc: 'punch',
    },
    grab: {
      windup: { pelvisY: 0.82, torsoRotZ: 0.14, lShZ: 0.45, rShZ: 0.32 },
      active: { pelvisY: 0.84, torsoRotZ: -0.30, lShZ: 1.55, rShZ: 1.50, rHipZ: 0.46 },
      recovery: { pelvisY: 0.85, torsoRotZ: -0.10 },
      swingArc: 'punch',
    },
    throw: {
      windup: { pelvisY: 0.75, torsoRotZ: 0.42, torsoRotY: -0.46, lShZ: 2.05, rShZ: 1.95 },
      active: { pelvisY: 0.92, torsoRotZ: -0.60, torsoRotY: 0.56, lShZ: 1.45, rShZ: 1.35, rHipZ: 0.65 },
      recovery: { pelvisY: 0.86, torsoRotZ: -0.15 },
      swingArc: 'slam',
    },
    special: {
      // Haymaker Rush Guard-Crusher: deep slip-bob coil -> roaring twin-glove sledgehammer cross!
      windup: { pelvisY: 0.69, torsoRotZ: 0.42, torsoRotY: -0.74, lShZ: 1.38, lElZ: 1.48, rShZ: -1.26, rElZ: 1.18, rKneeZ: -0.58, lKneeZ: -0.52 },
      active: { pelvisY: 0.88, torsoRotZ: -0.56, torsoRotY: 0.82, lShZ: 1.62, rShZ: 2.04, rElZ: 0.03, lElZ: 0.16, rHipZ: 0.68, lHipZ: -0.54 },
      recovery: { pelvisY: 0.86, torsoRotZ: -0.15, torsoRotY: 0.12 },
      swingArc: 'punch',
    },
    finisher: {
      windup: { pelvisY: 0.70, torsoRotZ: 0.52, torsoRotY: -0.84, rShZ: -1.52, rElZ: 0.88, lShZ: 1.38 },
      active: { pelvisY: 0.98, torsoRotZ: -0.68, torsoRotY: 0.88, rShZ: 2.18, rElZ: 0.02, lShZ: -0.96, rHipZ: 0.82 },
      recovery: { pelvisY: 0.87, torsoRotZ: -0.16 },
      swingArc: 'punch',
    },
  },

  schlaeger: {
    // Slugger Batter: crisp baseball bat swings, backhand line drives, uppercut homers & two-hand slams!
    light1: {
      windup: { pelvisY: 0.84, torsoRotZ: 0.22, rShZ: 1.96, rElZ: 0.62, lShZ: 1.58, lElZ: 0.84, rWristZ: 0.68 },
      active: { pelvisY: 0.86, torsoRotZ: -0.36, rShZ: 1.24, rElZ: 0.08, lShZ: 1.04, lElZ: 0.26, rWristZ: -0.24, rHipZ: 0.38 },
      recovery: { pelvisY: 0.87, torsoRotZ: -0.10, rShZ: 0.88, rWristZ: 0.42 },
      swingArc: 'sweep',
    },
    light2: {
      windup: { pelvisY: 0.83, torsoRotZ: -0.16, rShZ: -0.74, rElZ: 0.54, lShZ: -0.38, lElZ: 0.78, rWristZ: -0.32 },
      active: { pelvisY: 0.86, torsoRotZ: -0.44, rShZ: 1.62, rElZ: 0.06, lShZ: 1.26, lElZ: 0.24, rWristZ: 0.38, rHipZ: 0.46 },
      recovery: { pelvisY: 0.86, torsoRotZ: -0.12, rShZ: 0.94, rWristZ: 0.48 },
      swingArc: 'sweep',
    },
    light3: {
      windup: { pelvisY: 0.74, torsoRotZ: 0.38, rShZ: -0.88, rElZ: 0.76, lShZ: -0.52, lElZ: 0.94, rWristZ: -0.38 },
      active: { pelvisY: 1.06, torsoRotZ: 0.30, rShZ: 2.58, rElZ: 0.08, lShZ: 2.12, lElZ: 0.22, rWristZ: 0.34, rHipZ: 0.55 },
      recovery: { pelvisY: 0.88, torsoRotZ: -0.05, rWristZ: 0.52 },
      swingArc: 'upper',
    },
    heavy: {
      windup: { pelvisY: 0.76, torsoRotZ: 0.52, rShZ: 2.52, rElZ: 0.36, lShZ: 2.34, lElZ: 0.42, rWristZ: 0.78 },
      active: { pelvisY: 0.82, torsoRotZ: -0.65, rShZ: 1.12, rElZ: 0.04, lShZ: 0.98, lElZ: 0.14, rWristZ: -0.36, rHipZ: 0.68 },
      recovery: { pelvisY: 0.85, torsoRotZ: -0.20, rWristZ: 0.42 },
      swingArc: 'sweep',
    },
    airAttack: {
      windup: { pelvisY: 0.93, torsoRotZ: 0.26, rShZ: 2.38, lShZ: 2.14, rWristZ: 0.68 },
      active: { pelvisY: 0.90, torsoRotZ: -0.54, rShZ: 1.08, lShZ: 0.96, rElZ: 0.06, rWristZ: -0.32, rHipZ: 0.85, lHipZ: -0.52 },
      recovery: { pelvisY: 0.90, torsoRotZ: -0.10 },
      swingArc: 'slam',
    },
    grab: {
      windup: { pelvisY: 0.82, torsoRotZ: 0.15, lShZ: 0.48, rShZ: -0.28, rWristZ: 0.48 },
      active: { pelvisY: 0.84, torsoRotZ: -0.32, lShZ: 1.56, rShZ: 1.18, rElZ: 0.44, rWristZ: 0.32, rHipZ: 0.45 },
      recovery: { pelvisY: 0.85, torsoRotZ: -0.10 },
      swingArc: 'punch',
    },
    throw: {
      windup: { pelvisY: 0.76, torsoRotZ: 0.42, lShZ: 2.28, rShZ: 2.36, rWristZ: 0.72 },
      active: { pelvisY: 0.94, torsoRotZ: -0.62, lShZ: 1.24, rShZ: 1.28, rElZ: 0.06, rWristZ: -0.30, rHipZ: 0.68 },
      recovery: { pelvisY: 0.86, torsoRotZ: -0.15 },
      swingArc: 'slam',
    },
    special: {
      // Full-Coil Grand Slam Bat Swing (also bats enemy projectiles straight back!)
      windup: { pelvisY: 0.70, torsoRotZ: 0.58, torsoRotY: -0.76, rShZ: 2.72, lShZ: 2.52, rElZ: 0.24, lElZ: 0.28, rWristZ: 0.88, lHipZ: -0.48, rHipZ: 0.38 },
      active: { pelvisY: 0.92, torsoRotZ: -0.72, torsoRotY: 0.86, rShZ: 1.54, rElZ: 0.03, lShZ: 1.32, lElZ: 0.10, rWristZ: -0.42, rHipZ: 0.78, lHipZ: -0.58 },
      recovery: { pelvisY: 0.86, torsoRotZ: -0.18, torsoRotY: 0.24, rWristZ: 0.52 },
      swingArc: 'sweep',
    },
    finisher: {
      windup: { pelvisY: 0.66, torsoRotZ: 0.64, torsoRotY: -0.82, rShZ: -1.24, lShZ: -0.88, rElZ: 0.64, rWristZ: -0.48 },
      active: { pelvisY: 1.04, torsoRotZ: -0.82, torsoRotY: 0.88, rShZ: 2.58, rElZ: 0.02, lShZ: 2.24, rWristZ: 0.40, rHipZ: 0.90 },
      recovery: { pelvisY: 0.88, torsoRotZ: -0.16 },
      swingArc: 'upper',
    },
  },

  chrono_tick: {
    // Pocket-Watch Fencer: razor-crisp fencing en-garde lunges, clock-hand parries & 12-o'clock thrusts!
    light1: {
      windup: { pelvisY: 0.85, torsoRotZ: 0.14, torsoRotY: -0.32, rShZ: 0.62, rElZ: 1.48, lShZ: -0.94, lElZ: 0.78, rWristZ: 0.18 },
      active: { pelvisY: 0.83, torsoRotZ: -0.34, torsoRotY: 0.42, rShZ: 1.64, rElZ: 0.04, lShZ: -1.32, lElZ: 0.24, rWristZ: 0.02, rHipZ: 0.56, lHipZ: -0.52 },
      recovery: { pelvisY: 0.88, torsoRotZ: -0.06, rShZ: 0.96, rElZ: 0.92, lShZ: -0.78 },
      swingArc: 'thrust',
    },
    light2: {
      windup: { pelvisY: 0.84, torsoRotZ: 0.20, torsoRotY: 0.26, rShZ: 1.42, rElZ: 0.94, lShZ: -0.72, lElZ: 1.04, rWristZ: 0.44 },
      active: { pelvisY: 0.86, torsoRotZ: -0.26, torsoRotY: -0.44, rShZ: 1.12, rElZ: 0.08, lShZ: -1.08, lElZ: 0.46, rWristZ: -0.22, rHipZ: 0.48, lHipZ: -0.38 },
      recovery: { pelvisY: 0.89, torsoRotZ: -0.05, rShZ: 0.88, rWristZ: 0.26 },
      swingArc: 'sweep',
    },
    light3: {
      windup: { pelvisY: 0.75, torsoRotZ: 0.34, torsoRotY: -0.48, rShZ: -0.48, rElZ: 1.24, lShZ: -0.84, lElZ: 0.96, rWristZ: -0.26 },
      active: { pelvisY: 1.03, torsoRotZ: 0.22, torsoRotY: 0.38, rShZ: 2.48, rElZ: 0.05, lShZ: -1.24, lElZ: 0.34, rWristZ: 0.14, rHipZ: 0.62, rKneeZ: -0.28 },
      recovery: { pelvisY: 0.90, torsoRotZ: -0.04, rShZ: 1.18, rWristZ: 0.22 },
      swingArc: 'upper',
    },
    heavy: {
      windup: { pelvisY: 0.72, torsoRotZ: 0.38, torsoRotY: -0.64, rShZ: -0.34, rElZ: 1.66, lShZ: -1.16, lElZ: 0.88, lHipZ: -0.58, rHipZ: 0.34, rKneeZ: -0.42 },
      active: { pelvisY: 0.79, torsoRotZ: -0.54, torsoRotY: 0.68, rShZ: 1.62, rElZ: 0.02, lShZ: -1.52, lElZ: 0.16, rWristZ: 0.0, rHipZ: 0.84, lHipZ: -0.74, rKneeZ: -0.44 },
      recovery: { pelvisY: 0.86, torsoRotZ: -0.14, rShZ: 1.02, rElZ: 0.84 },
      swingArc: 'thrust',
    },
    airAttack: {
      windup: { pelvisY: 0.95, torsoRotZ: 0.24, rShZ: 1.98, rElZ: 0.68, lShZ: -0.96, rWristZ: 0.48 },
      active: { pelvisY: 0.89, torsoRotZ: -0.46, rShZ: 1.04, rElZ: 0.05, lShZ: -1.28, rWristZ: -0.18, rHipZ: 0.76, lHipZ: -0.58, rKneeZ: -0.24 },
      recovery: { pelvisY: 0.92, torsoRotZ: -0.08, rShZ: 0.96 },
      swingArc: 'thrust',
    },
    grab: {
      windup: { pelvisY: 0.84, torsoRotZ: 0.12, lShZ: 0.36, lElZ: 1.24, rShZ: -0.42, rElZ: 0.96 },
      active: { pelvisY: 0.83, torsoRotZ: -0.28, lShZ: 1.64, lElZ: 0.18, rShZ: 0.64, rElZ: 0.92, rHipZ: 0.44, lHipZ: -0.34 },
      recovery: { pelvisY: 0.87, torsoRotZ: -0.08 },
      swingArc: 'punch',
    },
    throw: {
      windup: { pelvisY: 0.78, torsoRotZ: 0.36, lShZ: 1.48, rShZ: 1.88, rElZ: 0.62, rWristZ: 0.56 },
      active: { pelvisY: 0.95, torsoRotZ: -0.52, lShZ: -0.84, rShZ: 1.52, rElZ: 0.06, rWristZ: -0.14, rHipZ: 0.72, lHipZ: -0.54 },
      recovery: { pelvisY: 0.88, torsoRotZ: -0.10 },
      swingArc: 'thrust',
    },
    special: {
      // Chrono-Rewind Snap: raised clock-hand rapier salute triggering time-dilation pulse!
      windup: { pelvisY: 0.82, torsoRotZ: 0.28, torsoRotY: -0.54, rShZ: 2.34, rElZ: 0.38, lShZ: 0.92, lElZ: 1.32, rWristZ: 0.68 },
      active: { pelvisY: 0.94, torsoRotZ: -0.42, torsoRotY: 0.62, rShZ: 1.56, rElZ: 0.03, lShZ: -1.36, lElZ: 0.28, rWristZ: 0.04, rHipZ: 0.68, lHipZ: -0.62 },
      recovery: { pelvisY: 0.89, torsoRotZ: -0.08, rShZ: 1.18, rElZ: 0.72 },
      swingArc: 'thrust',
    },
    finisher: {
      windup: { pelvisY: 0.70, torsoRotZ: 0.44, torsoRotY: -0.78, rShZ: -0.68, rElZ: 1.56, lShZ: -1.24, rWristZ: 0.14 },
      active: { pelvisY: 0.96, torsoRotZ: -0.68, torsoRotY: 0.84, rShZ: 1.72, rElZ: 0.02, lShZ: -1.58, rWristZ: 0.0, rHipZ: 0.94, lHipZ: -0.78, rKneeZ: -0.48 },
      recovery: { pelvisY: 0.88, torsoRotZ: -0.12 },
      swingArc: 'thrust',
    },
  },

  anchor_jack: {
    // Corsair Captain: titanic cast-iron ship-anchor swings, keel-haul sweeps & anchor-chain reel-in!
    light1: {
      windup: { pelvisY: 0.83, torsoRotZ: 0.26, torsoRotY: -0.42, rShZ: 1.84, rElZ: 0.72, lShZ: 1.18, lElZ: 0.94, rWristZ: 0.74 },
      active: { pelvisY: 0.81, torsoRotZ: -0.42, torsoRotY: 0.48, rShZ: 0.78, rElZ: 0.16, lShZ: -0.64, lElZ: 0.62, rWristZ: -0.34, rHipZ: 0.50, lHipZ: -0.44 },
      recovery: { pelvisY: 0.86, torsoRotZ: -0.12, rShZ: 0.96, rWristZ: 0.42 },
      swingArc: 'slam',
    },
    light2: {
      windup: { pelvisY: 0.80, torsoRotZ: -0.18, torsoRotY: 0.44, rShZ: -0.82, rElZ: 0.64, lShZ: 0.56, lElZ: 1.12, rWristZ: -0.36 },
      active: { pelvisY: 0.85, torsoRotZ: -0.38, torsoRotY: -0.56, rShZ: 1.56, rElZ: 0.10, lShZ: -0.42, lElZ: 0.84, rWristZ: 0.46, rHipZ: 0.54, lHipZ: -0.40 },
      recovery: { pelvisY: 0.86, torsoRotZ: -0.10, rShZ: 1.04, rWristZ: 0.52 },
      swingArc: 'sweep',
    },
    light3: {
      windup: { pelvisY: 0.71, torsoRotZ: 0.44, torsoRotY: -0.34, rShZ: -0.96, rElZ: 0.58, lShZ: -0.56, lElZ: 0.86, rWristZ: -0.42 },
      active: { pelvisY: 1.05, torsoRotZ: 0.26, torsoRotY: 0.34, rShZ: 2.54, rElZ: 0.12, lShZ: 1.76, lElZ: 0.44, rWristZ: 0.38, rHipZ: 0.58, rKneeZ: -0.22 },
      recovery: { pelvisY: 0.88, torsoRotZ: -0.06, rWristZ: 0.54 },
      swingArc: 'upper',
    },
    heavy: {
      windup: { pelvisY: 0.76, torsoRotZ: 0.58, torsoRotY: -0.52, rShZ: 2.74, rElZ: 0.36, lShZ: 2.48, lElZ: 0.44, rWristZ: 0.92, lHipZ: -0.54, rHipZ: 0.42 },
      active: { pelvisY: 0.74, torsoRotZ: -0.74, torsoRotY: 0.44, rShZ: 0.36, rElZ: 0.10, lShZ: 0.28, lElZ: 0.22, rWristZ: -0.56, rHipZ: 0.76, lHipZ: -0.62, rKneeZ: -0.48 },
      recovery: { pelvisY: 0.83, torsoRotZ: -0.24, rShZ: 0.68, rWristZ: 0.38 },
      swingArc: 'slam',
    },
    airAttack: {
      windup: { pelvisY: 0.92, torsoRotZ: 0.34, rShZ: 2.56, lShZ: 2.24, rWristZ: 0.84 },
      active: { pelvisY: 0.86, torsoRotZ: -0.64, rShZ: 0.44, lShZ: 0.32, rElZ: 0.10, rWristZ: -0.48, rHipZ: 0.72, lHipZ: -0.58, rKneeZ: -0.34 },
      recovery: { pelvisY: 0.88, torsoRotZ: -0.14 },
      swingArc: 'slam',
    },
    grab: {
      windup: { pelvisY: 0.80, torsoRotZ: 0.18, lShZ: 0.44, lElZ: 1.32, rShZ: 0.84, rElZ: 1.18 },
      active: { pelvisY: 0.82, torsoRotZ: -0.36, lShZ: 1.62, lElZ: 0.28, rShZ: 1.34, rElZ: 0.56, rHipZ: 0.52, lHipZ: -0.44 },
      recovery: { pelvisY: 0.85, torsoRotZ: -0.12 },
      swingArc: 'punch',
    },
    throw: {
      windup: { pelvisY: 0.74, torsoRotZ: 0.46, lShZ: 2.38, rShZ: 2.46, rWristZ: 0.78 },
      active: { pelvisY: 0.92, torsoRotZ: -0.66, lShZ: 0.92, rShZ: 0.98, rElZ: 0.12, rWristZ: -0.40, rHipZ: 0.74, lHipZ: -0.58 },
      recovery: { pelvisY: 0.86, torsoRotZ: -0.16 },
      swingArc: 'slam',
    },
    special: {
      // Anchor Cast & Reel-In: wide sea-hook fling pulling the rival straight into Corsair's strike zone!
      windup: { pelvisY: 0.74, torsoRotZ: 0.48, torsoRotY: -0.68, rShZ: -1.14, rElZ: 0.68, lShZ: 1.34, lElZ: 0.88, rWristZ: -0.34 },
      active: { pelvisY: 0.84, torsoRotZ: -0.46, torsoRotY: 0.74, rShZ: 1.68, rElZ: 0.06, lShZ: -0.96, lElZ: 0.48, rWristZ: 0.22, rHipZ: 0.72, lHipZ: -0.64 },
      recovery: { pelvisY: 0.86, torsoRotZ: 0.18, torsoRotY: -0.34, rShZ: 0.52, rElZ: 1.24, rWristZ: 0.58 },
      swingArc: 'sweep',
    },
    finisher: {
      windup: { pelvisY: 0.68, torsoRotZ: 0.66, torsoRotY: -0.64, rShZ: 2.86, lShZ: 2.66, rElZ: 0.24, rWristZ: 0.98 },
      active: { pelvisY: 0.76, torsoRotZ: -0.84, torsoRotY: 0.54, rShZ: 0.22, rElZ: 0.06, lShZ: 0.18, rWristZ: -0.64, rHipZ: 0.92, lHipZ: -0.74, rKneeZ: -0.56 },
      recovery: { pelvisY: 0.84, torsoRotZ: -0.22 },
      swingArc: 'slam',
    },
  },

  volt_whip: {
    // Chain-Whip Hunter: long-range crackling whip cracks, diagonal flicks & upward snare pops!
    light1: {
      windup: { pelvisY: 0.84, torsoRotZ: 0.22, torsoRotY: -0.44, rShZ: 1.68, rElZ: 0.94, lShZ: 0.64, lElZ: 1.18, rWristZ: 0.56 },
      active: { pelvisY: 0.85, torsoRotZ: -0.34, torsoRotY: 0.56, rShZ: 1.38, rElZ: 0.05, lShZ: -0.88, lElZ: 0.54, rWristZ: -0.28, rHipZ: 0.46, lHipZ: -0.42 },
      recovery: { pelvisY: 0.87, torsoRotZ: -0.10, rShZ: 0.94, rWristZ: 0.34 },
      swingArc: 'sweep',
    },
    light2: {
      windup: { pelvisY: 0.82, torsoRotZ: -0.14, torsoRotY: 0.42, rShZ: -0.66, rElZ: 0.82, lShZ: 1.02, lElZ: 0.92, rWristZ: -0.24 },
      active: { pelvisY: 0.86, torsoRotZ: -0.38, torsoRotY: -0.52, rShZ: 1.72, rElZ: 0.04, lShZ: -0.74, lElZ: 0.62, rWristZ: 0.36, rHipZ: 0.52, lHipZ: -0.44 },
      recovery: { pelvisY: 0.87, torsoRotZ: -0.09, rShZ: 1.02, rWristZ: 0.28 },
      swingArc: 'sweep',
    },
    light3: {
      windup: { pelvisY: 0.76, torsoRotZ: 0.36, torsoRotY: -0.42, rShZ: -0.92, rElZ: 0.66, lShZ: 0.48, lElZ: 1.14, rWristZ: -0.36 },
      active: { pelvisY: 1.02, torsoRotZ: 0.24, torsoRotY: 0.42, rShZ: 2.52, rElZ: 0.06, lShZ: -0.98, lElZ: 0.58, rWristZ: 0.34, rHipZ: 0.56, rKneeZ: -0.30 },
      recovery: { pelvisY: 0.88, torsoRotZ: -0.06, rWristZ: 0.40 },
      swingArc: 'upper',
    },
    heavy: {
      windup: { pelvisY: 0.75, torsoRotZ: 0.46, torsoRotY: -0.66, rShZ: 2.42, rElZ: 0.54, lShZ: 1.16, lElZ: 0.84, rWristZ: 0.76, lHipZ: -0.48, rHipZ: 0.36 },
      active: { pelvisY: 0.82, torsoRotZ: -0.58, torsoRotY: 0.74, rShZ: 1.24, rElZ: 0.03, lShZ: -1.12, lElZ: 0.42, rWristZ: -0.42, rHipZ: 0.70, lHipZ: -0.62, rKneeZ: -0.38 },
      recovery: { pelvisY: 0.86, torsoRotZ: -0.14, rShZ: 0.92 },
      swingArc: 'sweep',
    },
    airAttack: {
      windup: { pelvisY: 0.94, torsoRotZ: 0.28, rShZ: 2.28, rElZ: 0.62, lShZ: -0.78, rWristZ: 0.62 },
      active: { pelvisY: 0.88, torsoRotZ: -0.50, rShZ: 0.92, rElZ: 0.05, lShZ: -1.04, rWristZ: -0.34, rHipZ: 0.74, lHipZ: -0.56, rKneeZ: -0.32 },
      recovery: { pelvisY: 0.90, torsoRotZ: -0.10 },
      swingArc: 'sweep',
    },
    grab: {
      windup: { pelvisY: 0.82, torsoRotZ: 0.16, lShZ: 0.52, lElZ: 1.22, rShZ: -0.46, rElZ: 0.98 },
      active: { pelvisY: 0.84, torsoRotZ: -0.34, lShZ: 1.66, lElZ: 0.20, rShZ: 1.08, rElZ: 0.52, rHipZ: 0.48, lHipZ: -0.38 },
      recovery: { pelvisY: 0.86, torsoRotZ: -0.10 },
      swingArc: 'punch',
    },
    throw: {
      windup: { pelvisY: 0.77, torsoRotZ: 0.40, lShZ: 1.64, rShZ: 2.18, rWristZ: 0.64 },
      active: { pelvisY: 0.93, torsoRotZ: -0.56, lShZ: -0.78, rShZ: 1.44, rElZ: 0.06, rWristZ: -0.32, rHipZ: 0.70, lHipZ: -0.52 },
      recovery: { pelvisY: 0.86, torsoRotZ: -0.12 },
      swingArc: 'sweep',
    },
    special: {
      // Whip-Snare Lash: sweeping low-to-high chain snare that pops enemies cleanly into juggle height!
      windup: { pelvisY: 0.72, torsoRotZ: 0.44, torsoRotY: -0.72, rShZ: -1.22, rElZ: 0.52, lShZ: 1.18, lElZ: 0.96, rWristZ: -0.44 },
      active: { pelvisY: 0.96, torsoRotZ: -0.36, torsoRotY: 0.78, rShZ: 2.24, rElZ: 0.04, lShZ: -1.16, lElZ: 0.44, rWristZ: 0.42, rHipZ: 0.66, lHipZ: -0.58 },
      recovery: { pelvisY: 0.87, torsoRotZ: -0.10, rShZ: 1.26, rWristZ: 0.34 },
      swingArc: 'upper',
    },
    finisher: {
      windup: { pelvisY: 0.68, torsoRotZ: 0.56, torsoRotY: -0.82, rShZ: 2.66, rElZ: 0.34, lShZ: 1.38, rWristZ: 0.86 },
      active: { pelvisY: 0.98, torsoRotZ: -0.70, torsoRotY: 0.86, rShZ: 1.46, rElZ: 0.02, lShZ: -1.34, rWristZ: -0.46, rHipZ: 0.88, lHipZ: -0.72, rKneeZ: -0.42 },
      recovery: { pelvisY: 0.88, torsoRotZ: -0.14 },
      swingArc: 'spin',
    },
  },

  grav_monk: {
    // 2D Orbit-Control Striker: serene open-palm kinetic thrusts, orbital spin kicks & gravity-well pulls!
    light1: {
      windup: { pelvisY: 0.88, torsoRotZ: 0.14, rShZ: 0.34, rElZ: 1.56, lShZ: 1.24, lElZ: 0.98 },
      active: { pelvisY: 0.89, torsoRotZ: -0.22, rShZ: 1.62, rElZ: 0.04, lShZ: -0.46, lElZ: 1.24, rHipZ: 0.36, lHipZ: -0.32 },
      recovery: { pelvisY: 0.91, torsoRotZ: -0.05, rShZ: 0.94, lShZ: 0.82 },
      swingArc: 'punch',
    },
    light2: {
      windup: { pelvisY: 0.87, torsoRotZ: 0.18, lShZ: 0.28, lElZ: 1.48, rShZ: -0.32, rElZ: 1.18 },
      active: { pelvisY: 0.90, torsoRotZ: -0.28, lShZ: 1.74, lElZ: 0.06, rShZ: 0.72, rElZ: 1.32, lHipZ: 0.42, rHipZ: -0.30 },
      recovery: { pelvisY: 0.91, torsoRotZ: -0.06, lShZ: 1.06, rShZ: 0.68 },
      swingArc: 'punch',
    },
    light3: {
      windup: { pelvisY: 0.82, torsoRotZ: 0.26, rHipZ: -0.38, rKneeZ: -1.16, lShZ: 1.32, rShZ: -0.58 },
      active: { pelvisY: 1.02, torsoRotZ: -0.34, rHipZ: 1.64, rKneeZ: -0.06, lHipZ: -0.42, lShZ: -0.92, rShZ: 1.38 },
      recovery: { pelvisY: 0.92, torsoRotZ: -0.06, rHipZ: 0.28 },
      swingArc: 'kick',
    },
    heavy: {
      // Orbital Crescent Spin-Kick!
      windup: { pelvisY: 0.92, pelvisRotZ: -0.2, torsoRotZ: 0.24, torsoRotY: -0.58, rHipZ: -0.46, rKneeZ: -1.26, lShZ: 1.38, rShZ: -0.72 },
      active: { pelvisY: 1.0, pelvisRotZ: 0.44, torsoRotZ: 0.22, torsoRotY: 0.62, rHipZ: 1.76, rKneeZ: -0.02, lHipZ: -0.48, lShZ: 1.62, rShZ: -1.04 },
      recovery: { pelvisY: 0.90, pelvisRotZ: 0.04, torsoRotZ: -0.06, rHipZ: 0.34 },
      swingArc: 'kick',
    },
    airAttack: {
      windup: { pelvisY: 0.98, torsoRotZ: 0.22, lShZ: 2.08, rShZ: 2.08, lElZ: 0.48, rElZ: 0.48 },
      active: { pelvisY: 0.94, torsoRotZ: -0.36, lShZ: 1.32, rShZ: 1.32, lElZ: 0.08, rElZ: 0.08, rHipZ: 1.18, rKneeZ: -0.22, lHipZ: -0.54 },
      recovery: { pelvisY: 0.94, torsoRotZ: -0.08 },
      swingArc: 'kick',
    },
    grab: {
      windup: { pelvisY: 0.86, torsoRotZ: 0.14, lShZ: 0.64, rShZ: 0.56, lElZ: 1.28, rElZ: 1.28 },
      active: { pelvisY: 0.88, torsoRotZ: -0.24, lShZ: 1.54, rShZ: 1.54, lElZ: 0.22, rElZ: 0.22, rHipZ: 0.40, lHipZ: -0.36 },
      recovery: { pelvisY: 0.90, torsoRotZ: -0.06 },
      swingArc: 'punch',
    },
    throw: {
      windup: { pelvisY: 0.82, torsoRotZ: 0.30, lShZ: 1.92, rShZ: 1.92, lElZ: 0.42, rElZ: 0.42 },
      active: { pelvisY: 1.00, torsoRotZ: -0.44, lShZ: 2.48, rShZ: 2.48, lElZ: 0.06, rElZ: 0.06, rHipZ: 0.56, lHipZ: -0.48 },
      recovery: { pelvisY: 0.92, torsoRotZ: -0.08 },
      swingArc: 'upper',
    },
    special: {
      // Gravity-Well Pull: floating twin-palm orbital convergence pulling foes & rebounding projectiles!
      windup: { pelvisY: 0.96, torsoRotZ: 0.18, lShZ: 2.24, rShZ: -0.64, lElZ: 0.54, rElZ: 0.54, lHipZ: -0.26, rHipZ: 0.34, rKneeZ: -0.42 },
      active: { pelvisY: 1.04, torsoRotZ: -0.24, lShZ: 1.52, rShZ: 1.52, lElZ: 0.08, rElZ: 0.08, lHipZ: -0.34, rHipZ: 0.48, rKneeZ: -0.52 },
      recovery: { pelvisY: 0.94, torsoRotZ: -0.06, lShZ: 1.08, rShZ: 1.08 },
      swingArc: 'spin',
    },
    finisher: {
      windup: { pelvisY: 0.98, torsoRotZ: 0.28, lShZ: 2.58, rShZ: 2.58, lElZ: 0.24, rElZ: 0.24, lHipZ: -0.36, rHipZ: 0.44 },
      active: { pelvisY: 1.08, torsoRotZ: -0.52, lShZ: 1.72, rShZ: 1.72, lElZ: 0.02, rElZ: 0.02, rHipZ: 0.82, lHipZ: -0.64, rKneeZ: -0.24 },
      recovery: { pelvisY: 0.94, torsoRotZ: -0.10 },
      swingArc: 'spin',
    },
  },
};

function lerpNum(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function easeOutQuad(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - (1 - c) * (1 - c);
}

function easeOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 3);
}

function easeOutBack(t: number, overshoot = 1.25): number {
  const c = Math.max(0, Math.min(1, t));
  const s = overshoot;
  return 1 + (s + 1) * Math.pow(c - 1, 3) + s * Math.pow(c - 1, 2);
}

function blendJointOverrides(out: FighterPoseTarget, src: JointSet, weight: number, is2D: boolean): void {
  const w = Math.max(0, Math.min(1, weight));
  if (src.pelvisY !== undefined) out.pelvisY = lerpNum(out.pelvisY, src.pelvisY, w);
  if (src.pelvisRotZ !== undefined) out.pelvisRotZ = lerpNum(out.pelvisRotZ, src.pelvisRotZ, w);
  if (src.pelvisRotY !== undefined && !is2D) out.pelvisRotY = lerpNum(out.pelvisRotY, src.pelvisRotY, w);
  if (src.torsoRotZ !== undefined) out.torsoRotZ = lerpNum(out.torsoRotZ, src.torsoRotZ, w);
  if (src.torsoRotY !== undefined && !is2D) out.torsoRotY = lerpNum(out.torsoRotY, src.torsoRotY, w);
  if (src.headRotZ !== undefined) out.headRotZ = lerpNum(out.headRotZ, src.headRotZ, w);
  if (src.headX !== undefined) out.headX = lerpNum(out.headX, src.headX, w);
  if (src.headY !== undefined) out.headY = lerpNum(out.headY, src.headY, w);
  if (src.lShZ !== undefined) out.lShZ = lerpNum(out.lShZ, src.lShZ, w);
  if (src.lElZ !== undefined) out.lElZ = lerpNum(out.lElZ, src.lElZ, w);
  if (src.rShZ !== undefined) out.rShZ = lerpNum(out.rShZ, src.rShZ, w);
  if (src.rElZ !== undefined) out.rElZ = lerpNum(out.rElZ, src.rElZ, w);
  if (src.lWristZ !== undefined) out.lWristZ = lerpNum(out.lWristZ, src.lWristZ, w);
  if (src.rWristZ !== undefined) out.rWristZ = lerpNum(out.rWristZ, src.rWristZ, w);
  if (src.lHipZ !== undefined) out.lHipZ = lerpNum(out.lHipZ, src.lHipZ, w);
  if (src.lKneeZ !== undefined) out.lKneeZ = lerpNum(out.lKneeZ, src.lKneeZ, w);
  if (src.lAnkleZ !== undefined) out.lAnkleZ = lerpNum(out.lAnkleZ ?? (-out.lHipZ - out.lKneeZ), src.lAnkleZ, w);
  if (src.rHipZ !== undefined) out.rHipZ = lerpNum(out.rHipZ, src.rHipZ, w);
  if (src.rKneeZ !== undefined) out.rKneeZ = lerpNum(out.rKneeZ, src.rKneeZ, w);
  if (src.rAnkleZ !== undefined) out.rAnkleZ = lerpNum(out.rAnkleZ ?? (-out.rHipZ - out.rKneeZ), src.rAnkleZ, w);
}

function interpolateJointSets(out: FighterPoseTarget, a: JointSet, b: JointSet, t: number, is2D: boolean): void {
  const k = Math.max(0, Math.min(1, t));
  out.pelvisY = lerpNum(a.pelvisY ?? out.pelvisY, b.pelvisY ?? out.pelvisY, k);
  out.pelvisRotZ = lerpNum(a.pelvisRotZ ?? out.pelvisRotZ, b.pelvisRotZ ?? out.pelvisRotZ, k);
  if (!is2D) out.pelvisRotY = lerpNum(a.pelvisRotY ?? out.pelvisRotY, b.pelvisRotY ?? out.pelvisRotY, k);
  out.torsoRotZ = lerpNum(a.torsoRotZ ?? out.torsoRotZ, b.torsoRotZ ?? out.torsoRotZ, k);
  if (!is2D) out.torsoRotY = lerpNum(a.torsoRotY ?? out.torsoRotY, b.torsoRotY ?? out.torsoRotY, k);
  out.headRotZ = lerpNum(a.headRotZ ?? out.headRotZ, b.headRotZ ?? out.headRotZ, k);
  out.headX = lerpNum(a.headX ?? out.headX, b.headX ?? out.headX, k);
  out.headY = lerpNum(a.headY ?? out.headY, b.headY ?? out.headY, k);
  out.lShZ = lerpNum(a.lShZ ?? out.lShZ, b.lShZ ?? out.lShZ, k);
  out.lElZ = lerpNum(a.lElZ ?? out.lElZ, b.lElZ ?? out.lElZ, k);
  out.rShZ = lerpNum(a.rShZ ?? out.rShZ, b.rShZ ?? out.rShZ, k);
  out.rElZ = lerpNum(a.rElZ ?? out.rElZ, b.rElZ ?? out.rElZ, k);
  out.lWristZ = lerpNum(a.lWristZ ?? out.lWristZ, b.lWristZ ?? out.lWristZ, k);
  out.rWristZ = lerpNum(a.rWristZ ?? out.rWristZ, b.rWristZ ?? out.rWristZ, k);
  out.lHipZ = lerpNum(a.lHipZ ?? out.lHipZ, b.lHipZ ?? out.lHipZ, k);
  out.lKneeZ = lerpNum(a.lKneeZ ?? out.lKneeZ, b.lKneeZ ?? out.lKneeZ, k);
  if (a.lAnkleZ !== undefined || b.lAnkleZ !== undefined) {
    out.lAnkleZ = lerpNum(a.lAnkleZ ?? (out.lAnkleZ ?? (-out.lHipZ - out.lKneeZ)), b.lAnkleZ ?? (out.lAnkleZ ?? (-out.lHipZ - out.lKneeZ)), k);
  }
  out.rHipZ = lerpNum(a.rHipZ ?? out.rHipZ, b.rHipZ ?? out.rHipZ, k);
  out.rKneeZ = lerpNum(a.rKneeZ ?? out.rKneeZ, b.rKneeZ ?? out.rKneeZ, k);
  if (a.rAnkleZ !== undefined || b.rAnkleZ !== undefined) {
    out.rAnkleZ = lerpNum(a.rAnkleZ ?? (out.rAnkleZ ?? (-out.rHipZ - out.rKneeZ)), b.rAnkleZ ?? (out.rAnkleZ ?? (-out.rHipZ - out.rKneeZ)), k);
  }
}

// Natural athletic open-stride running biomechanics:
// - Lead contact leg (a = +PI/2) reaches boldly forward ALMOST STRAIGHT (knee ~ -0.06..-0.12)
// - Rear push-off leg (a = -PI/2) drives powerfully backward STRAIGHT (knee ~ -0.05..-0.09)
// - ONLY the single passing recovery leg (a = 0, cos(a) = +1) folds smoothly underneath to clear the floor
// - Subtle stance weight cushion ONLY at mid-stance (a = PI, -cos(a) = +1), ZERO pinched double-bent knees!
// - Pelvis lifts cleanly at open /\ push-off/reach apex (-cos(2a) = +1) and dips smoothly on mid-stance!
function applySmoothRunGait(
  out: FighterPoseTarget,
  phase: number,
  hipBias: number,
  hipAmp: number,
  kneeMin: number,
  kneeSwingMax: number,
  kneeStanceCushion: number,
  pelvisBase: number,
  pelvisBob: number,
  pelvisTilt = 0.025,
  kneePhaseShift = 0.14,
): void {
  const evalLeg = (a: number): [number, number, number, number] => {
    // Bold athletic thigh swing with crisp open /\ extension at contact & push-off
    const hip = hipBias + hipAmp * Math.sin(a);
    // Single-leg passing recovery fold: peaks cleanly when thigh swings forward through vertical (cos(a) ~ +1),
    // and smoothly straightens to ~0 BEFORE contact (+PI/2) and stays straight during push-off (-PI/2)!
    const passRaw = Math.max(0, Math.cos(a - kneePhaseShift));
    const passTuck = Math.pow(passRaw, 1.55);
    // Gentle support-leg shock absorption strictly at mid-stance (-cos(a) ~ +1), ZERO at stride apex!
    const stanceRaw = Math.max(0, -Math.cos(a));
    const stanceFlex = Math.pow(stanceRaw, 2.2);
    const knee = -(kneeMin + passTuck * (kneeSwingMax - kneeMin) + stanceFlex * kneeStanceCushion);
    return [hip, knee, passTuck, stanceFlex];
  };

  const [lHip, lKnee, lPass, lStance] = evalLeg(phase);
  const [rHip, rKnee, rPass, rStance] = evalLeg(phase + Math.PI);
  out.lHipZ = lHip;
  out.lKneeZ = lKnee;
  out.rHipZ = rHip;
  out.rKneeZ = rKnee;

  // Natural rolling foot push-off & contact with passing-phase ground clearance:
  // Forward reach flexes up for heel strike; passing knee lift keeps toe clear; push-off points smoothly backward.
  const footRollL = Math.sin(phase) * 0.20 + lPass * 0.13 - lStance * 0.06;
  const footRollR = Math.sin(phase + Math.PI) * 0.20 + rPass * 0.13 - rStance * 0.06;
  out.lAnkleZ = -(out.lHipZ + out.lKneeZ) + footRollL;
  out.rAnkleZ = -(out.rHipZ + out.rKneeZ) + footRollR;

  // Correct vertical run bounce: LOWEST at Down/Mid-stance (cos(2p) = +1), HIGHEST at open /\ Push-Off/Reach (-cos(2p) = +1)
  out.pelvisY = pelvisBase - Math.cos(phase * 2) * pelvisBob;
  out.pelvisRotZ = Math.sin(phase) * pelvisTilt;
}

// Smooth opposing arm swing synchronized cleanly with leg phase
function applySmoothArmSwing(
  out: FighterPoseTarget,
  phase: number,
  shBase: number,
  shAmp: number,
  elBack: number,
  elFront: number,
): void {
  const evalArm = (a: number): [number, number] => {
    // Opposes same-side leg: when leg swings forward (sin(a) > 0), arm swings back (-sin(a))
    const drive = -Math.sin(a);
    const frontFactor = 0.5 * (1 + drive);
    const elbow = elBack + (elFront - elBack) * frontFactor;
    return [shBase + drive * shAmp, elbow];
  };

  const [lSh, lEl] = evalArm(phase);
  const [rSh, rEl] = evalArm(phase + Math.PI);
  out.lShZ = lSh;
  out.lElZ = lEl;
  out.rShZ = rSh;
  out.rElZ = rEl;
}

function computeIdlePose(out: FighterPoseTarget, arch: FighterArchetype, t: number, fighterId: number): void {
  const breathe = Math.sin(t * 2.9 + fighterId * 1.5);
  const pulse = Math.cos(t * 2.9 + fighterId * 1.5);
  const micro = Math.sin(t * 1.55 + fighterId * 0.9);
  const sway = Math.sin(t * 1.35 + fighterId * 2.1);
  const bounce = Math.sin(t * 5.8 + fighterId * 1.7);
  switch (arch) {
    case 'brawler': {
      // Elastic boxer rhythm bob with high peek-a-boo fists & springy knee bounce
      out.pelvisY = 0.85 + breathe * 0.02 + bounce * 0.008;
      out.torsoRotZ = -0.15 + breathe * 0.03;
      out.torsoRotY = sway * 0.08;
      out.headRotZ = -0.05 - breathe * 0.025;
      out.lShZ = 1.12 + breathe * 0.045 + pulse * 0.02; out.lElZ = 1.52 + pulse * 0.04;
      out.rShZ = 0.72 - breathe * 0.035; out.rElZ = 1.56 - pulse * 0.04;
      out.lHipZ = -0.3 + breathe * 0.02; out.lKneeZ = -0.2 - breathe * 0.04;
      out.rHipZ = 0.32 - breathe * 0.02; out.rKneeZ = -0.18 - breathe * 0.04;
      break;
    }
    case 'crimson': {
      // Coiled arcade martial crane stance with snappy rhythm poise
      out.pelvisY = 0.92 + breathe * 0.018;
      out.torsoRotZ = -0.05 + breathe * 0.02;
      out.headRotZ = 0.06 - micro * 0.02;
      out.lShZ = 0.84 + breathe * 0.04; out.lElZ = 1.18 + pulse * 0.03;
      out.rShZ = -0.36 + micro * 0.04; out.rElZ = 1.08 - breathe * 0.03;
      out.lHipZ = -0.28 + sway * 0.015; out.lKneeZ = -0.14 - breathe * 0.03;
      out.rHipZ = 0.38 - sway * 0.015; out.rKneeZ = -0.26 - breathe * 0.035;
      break;
    }
    case 'ink': {
      // Calligrapher brush poise — brush floats gently in figure-8 anticipation
      out.pelvisY = 0.87 + breathe * 0.018;
      out.torsoRotZ = -0.1 + micro * 0.028;
      out.torsoRotY = sway * 0.07;
      out.headRotZ = 0.04 - micro * 0.02;
      out.lShZ = 0.66 + breathe * 0.04; out.lElZ = 1.06 + micro * 0.04;
      out.rShZ = 0.44 - breathe * 0.035; out.rElZ = 1.08 + pulse * 0.05;
      out.rWristZ = 0.56 + breathe * 0.09 + sway * 0.04;
      out.lHipZ = -0.22; out.lKneeZ = -0.14 - breathe * 0.03;
      out.rHipZ = 0.24; out.rKneeZ = -0.12 - breathe * 0.03;
      break;
    }
    case 'pictogram': {
      // Crisp 5-FPS graphic stick-sign neutral poise
      out.pelvisY = 0.94;
      out.torsoRotZ = 0.0;
      out.headRotZ = 0.0;
      out.headY = 0.635;
      out.lShZ = 0.0; out.lElZ = 0.0; out.rShZ = 0.0; out.rElZ = 0.0;
      out.lHipZ = 0.0; out.lKneeZ = 0.0; out.rHipZ = 0.0; out.rKneeZ = 0.0;
      break;
    }
    case 'yellow': {
      // Warhammer rested confidently over lead shoulder with weighty breath sway
      out.pelvisY = 0.88 + breathe * 0.015;
      out.torsoRotZ = -0.04 + sway * 0.02;
      out.headRotZ = 0.03 - sway * 0.015;
      out.lShZ = 0.56 + micro * 0.03; out.lElZ = 0.94 + breathe * 0.03;
      out.rShZ = 1.18 + breathe * 0.035; out.rElZ = 1.48 - breathe * 0.02;
      out.rWristZ = 0.68 + micro * 0.05;
      out.lHipZ = -0.26; out.lKneeZ = -0.14 - breathe * 0.025;
      out.rHipZ = 0.26; out.rKneeZ = -0.14 - breathe * 0.025;
      break;
    }
    case 'shadow': {
      // Deep crouched twin-kunai stealth stance — blades gripped sharp & coiled
      out.pelvisY = 0.78 + breathe * 0.014;
      out.torsoRotZ = -0.3 + breathe * 0.02;
      out.headRotZ = 0.24 - breathe * 0.02;
      out.lShZ = -0.68 + micro * 0.04; out.lElZ = 0.36 + pulse * 0.03;
      out.rShZ = 0.92 + breathe * 0.035; out.rElZ = 1.14 - pulse * 0.03;
      out.rWristZ = 0.32 + sway * 0.05; out.lWristZ = -0.28 - sway * 0.04;
      out.lHipZ = -0.44; out.lKneeZ = -0.28 - breathe * 0.03;
      out.rHipZ = 0.4; out.rKneeZ = -0.2 - breathe * 0.03;
      break;
    }
    case 'stormblade': {
      // Iconic Kenjutsu middle-guard (Chudan-no-Kamae): razor-steady blade tip breath
      out.pelvisY = 0.86 + breathe * 0.015;
      out.torsoRotZ = -0.14 + breathe * 0.018;
      out.torsoRotY = -0.22 + sway * 0.04;
      out.headRotZ = 0.05 - breathe * 0.015;
      out.lShZ = 0.62 + breathe * 0.025; out.lElZ = 0.94 + pulse * 0.02;
      out.rShZ = 0.54 + breathe * 0.028; out.rElZ = 1.02 - pulse * 0.02;
      out.rWristZ = 0.76 + breathe * 0.055;
      out.lHipZ = -0.36; out.lKneeZ = -0.22 - breathe * 0.025;
      out.rHipZ = 0.4; out.rKneeZ = -0.18 - breathe * 0.025;
      break;
    }
    case 'ironbot': {
      // Wide hydraulic mech titan brace with rhythmic piston vent pulse
      const piston = Math.sin(t * 2.2 + fighterId) * 0.014;
      out.pelvisY = 0.87 + piston;
      out.torsoRotZ = 0.02 + piston * 0.6;
      out.headRotZ = 0.0 + micro * 0.025;
      out.lShZ = 0.24 + piston * 1.4; out.lElZ = 0.68 - piston * 1.1;
      out.rShZ = 0.16 + piston * 1.4; out.rElZ = 0.74 - piston * 1.1;
      out.lHipZ = -0.36; out.lKneeZ = -0.06 - Math.max(0, piston) * 1.2;
      out.rHipZ = 0.36; out.rKneeZ = -0.06 - Math.max(0, piston) * 1.2;
      break;
    }
    case 'sunmonk': {
      // Low cloud-staff horse stance — gilded bo twirls subtly with breath
      out.pelvisY = 0.81 + breathe * 0.018;
      out.torsoRotZ = -0.17 + micro * 0.02;
      out.torsoRotY = sway * 0.06;
      out.headRotZ = 0.12 - micro * 0.02;
      out.lShZ = 0.94 + breathe * 0.03; out.lElZ = 1.04 + pulse * 0.03;
      out.rShZ = 0.18 + breathe * 0.035; out.rElZ = 1.12 - pulse * 0.03;
      out.rWristZ = 0.64 + sway * 0.09;
      out.lHipZ = -0.44; out.lKneeZ = -0.36 - breathe * 0.035;
      out.rHipZ = 0.44; out.rKneeZ = -0.26 - breathe * 0.035;
      break;
    }
    case 'kuro_flash': {
      // Coiled Wing-Chun counter-palm crane stance with calm bamboo-hat poise
      out.pelvisY = 0.86 + breathe * 0.016;
      out.torsoRotZ = -0.12 + breathe * 0.018;
      out.torsoRotY = sway * 0.05;
      out.headRotZ = 0.08 - breathe * 0.018;
      out.lShZ = 1.38 + breathe * 0.035; out.lElZ = 0.86 + pulse * 0.03;
      out.rShZ = -0.26 - micro * 0.03; out.rElZ = 1.48 - pulse * 0.03;
      out.lHipZ = -0.34; out.lKneeZ = -0.22 - breathe * 0.03;
      out.rHipZ = 0.36; out.rKneeZ = -0.2 - breathe * 0.03;
      break;
    }
    case 'pivot_lance': {
      // Spear poised diagonally ahead in sentinel guard with taut point readiness
      out.pelvisY = 0.88 + breathe * 0.015;
      out.torsoRotZ = -0.14 + breathe * 0.018;
      out.headRotZ = 0.1 - breathe * 0.015;
      out.lShZ = 0.84 + micro * 0.03; out.lElZ = 0.92 + breathe * 0.025;
      out.rShZ = 0.28 + breathe * 0.03; out.rElZ = 1.16 - breathe * 0.025;
      out.rWristZ = 0.28 + sway * 0.05;
      out.lHipZ = -0.34; out.lKneeZ = -0.18 - breathe * 0.025;
      out.rHipZ = 0.34; out.rKneeZ = -0.18 - breathe * 0.025;
      break;
    }
    case 'prism_striker': {
      // Upright crystalline kinetic bounce stance with crisp skater weight shift
      out.pelvisY = 0.91 + breathe * 0.02 + bounce * 0.006;
      out.torsoRotZ = -0.08 + breathe * 0.02;
      out.torsoRotY = 0.22 + sway * 0.09;
      out.headRotZ = 0.04 - sway * 0.02;
      out.lShZ = 1.06 + breathe * 0.04; out.lElZ = 1.38 + pulse * 0.04;
      out.rShZ = 0.62 - breathe * 0.03; out.rElZ = 1.46 - pulse * 0.04;
      out.lHipZ = -0.26 + sway * 0.02; out.lKneeZ = -0.14 - breathe * 0.03;
      out.rHipZ = 0.3 - sway * 0.02; out.rKneeZ = -0.16 - breathe * 0.03;
      break;
    }
    case 'wind_chakram': {
      // Poised emerald dancer stance with gently idling spinning wind ring!
      out.pelvisY = 0.89 + breathe * 0.019;
      out.torsoRotZ = -0.1 + micro * 0.028;
      out.torsoRotY = sway * 0.08;
      out.headRotZ = 0.06 - micro * 0.02;
      out.lShZ = 1.08 + breathe * 0.04; out.lElZ = 0.76 + pulse * 0.04;
      out.rShZ = -0.42 + sway * 0.04; out.rElZ = 0.84 - pulse * 0.04;
      out.rWristZ = 0.34 + micro * 0.06;
      out.weaponSpin = t * 2.4;
      out.lHipZ = -0.28; out.lKneeZ = -0.16 - breathe * 0.03;
      out.rHipZ = 0.32; out.rKneeZ = -0.16 - breathe * 0.03;
      break;
    }
    case 'pyro_fist': {
      // Blazing Muay-Thai / flame-brawler rhythm bounce with fiery fists raised
      out.pelvisY = 0.84 + breathe * 0.022 + bounce * 0.01;
      out.torsoRotZ = -0.18 + breathe * 0.032;
      out.torsoRotY = sway * 0.09;
      out.headRotZ = 0.1 - breathe * 0.025;
      out.lShZ = 1.24 + breathe * 0.05; out.lElZ = 1.46 + pulse * 0.05;
      out.rShZ = 0.58 - breathe * 0.04; out.rElZ = 1.54 - pulse * 0.05;
      out.lHipZ = -0.34; out.lKneeZ = -0.22 - breathe * 0.045;
      out.rHipZ = 0.36; out.rKneeZ = -0.24 - breathe * 0.045;
      break;
    }
    case 'frost_axe': {
      // Heavy glacial halberd vanguard stance — frost battle-axe held menacingly steady
      out.pelvisY = 0.87 + breathe * 0.014;
      out.torsoRotZ = -0.07 + breathe * 0.016;
      out.torsoRotY = -0.22 + sway * 0.04;
      out.headRotZ = 0.05 - breathe * 0.015;
      out.lShZ = 0.52 + micro * 0.03; out.lElZ = 0.88 + breathe * 0.025;
      out.rShZ = 0.92 + breathe * 0.03; out.rElZ = 1.24 - breathe * 0.02;
      out.rWristZ = 0.72 + micro * 0.04;
      out.lHipZ = -0.36; out.lKneeZ = -0.16 - breathe * 0.025;
      out.rHipZ = 0.34; out.rKneeZ = -0.14 - breathe * 0.025;
      break;
    }
    case 'optic_scout': {
      // Sleek calibrated scanner stance — subtle visor tracking tilt & sharp balance
      out.pelvisY = 0.88 + breathe * 0.013;
      out.torsoRotZ = -0.12 + breathe * 0.015;
      out.headRotZ = 0.04 + sway * 0.035;
      out.lShZ = 1.32 + breathe * 0.025; out.lElZ = 1.06 + pulse * 0.025;
      out.rShZ = 0.38 + breathe * 0.028; out.rElZ = 1.38 - pulse * 0.025;
      out.lHipZ = -0.26; out.lKneeZ = -0.14 - breathe * 0.025;
      out.rHipZ = 0.28; out.rKneeZ = -0.14 - breathe * 0.025;
      break;
    }
    case 'boss_prime': {
      // Commanding Overlord greatsword guard — giant rune blade hovering with regal weight
      out.pelvisY = 0.89 + breathe * 0.014;
      out.torsoRotZ = -0.06 + breathe * 0.015;
      out.torsoRotY = -0.26 + sway * 0.045;
      out.headRotZ = 0.04 - breathe * 0.015;
      out.lShZ = 0.42 + micro * 0.03; out.lElZ = 0.82 + breathe * 0.025;
      out.rShZ = 0.72 + breathe * 0.028; out.rElZ = 0.94 - breathe * 0.02;
      out.rWristZ = 0.82 + breathe * 0.045;
      out.lHipZ = -0.36; out.lKneeZ = -0.12 - breathe * 0.022;
      out.rHipZ = 0.38; out.rKneeZ = -0.12 - breathe * 0.022;
      break;
    }
    case 'kugel_bauch': {
      // Wide jolly sumo bounce with rhythmic hip-sway & proud belly-out swagger
      out.pelvisY = 0.86 + breathe * 0.024 + bounce * 0.008;
      out.torsoRotZ = -0.06 + sway * 0.035;
      out.torsoRotY = sway * 0.1;
      out.headRotZ = 0.02 - sway * 0.03;
      out.lShZ = 0.52 + breathe * 0.045; out.lElZ = 1.25 + pulse * 0.05;
      out.rShZ = 0.52 + breathe * 0.045; out.rElZ = 1.25 - pulse * 0.05;
      out.lHipZ = -0.34 - sway * 0.02; out.lKneeZ = -0.16 - breathe * 0.045;
      out.rHipZ = 0.34 - sway * 0.02; out.rKneeZ = -0.16 - breathe * 0.045;
      break;
    }
    case 'flitzer': {
      // Sprinter coiled track stance, vibrating with restless kinetic energy!
      out.pelvisY = 0.84 + breathe * 0.018 + bounce * 0.012;
      out.torsoRotZ = -0.22 + micro * 0.028 + bounce * 0.015;
      out.headRotZ = 0.12 - bounce * 0.015;
      out.lShZ = 0.95 + breathe * 0.05 + bounce * 0.03; out.lElZ = 1.35 + pulse * 0.05;
      out.rShZ = -0.35 - breathe * 0.04; out.rElZ = 1.15 - pulse * 0.04;
      out.lHipZ = -0.38; out.lKneeZ = -0.25 - bounce * 0.04;
      out.rHipZ = 0.42; out.rKneeZ = -0.22 - bounce * 0.04;
      break;
    }
    case 'boxhandschuh': {
      // Classic peek-a-boo boxing bob-and-weave with big red gloves guarding chin!
      out.pelvisY = 0.85 + breathe * 0.02 + bounce * 0.012;
      out.torsoRotZ = -0.14 + breathe * 0.03;
      out.torsoRotY = sway * 0.14;
      out.headRotZ = -0.04 - sway * 0.04;
      out.lShZ = 1.22 + breathe * 0.045 + pulse * 0.025; out.lElZ = 1.62 + pulse * 0.04;
      out.rShZ = 0.82 - breathe * 0.035; out.rElZ = 1.65 - pulse * 0.04;
      out.lHipZ = -0.32 + sway * 0.02; out.lKneeZ = -0.18 - breathe * 0.04;
      out.rHipZ = 0.32 - sway * 0.02; out.rKneeZ = -0.18 - breathe * 0.04;
      break;
    }
    case 'schlaeger': {
      // Classic baseball batter stance — live bat waggle behind rear shoulder ready to crush!
      out.pelvisY = 0.86 + breathe * 0.016;
      out.torsoRotZ = -0.12 + sway * 0.025;
      out.torsoRotY = -0.16 + sway * 0.07;
      out.headRotZ = 0.08 - sway * 0.02;
      out.lShZ = 0.65 + breathe * 0.035; out.lElZ = 1.12 + pulse * 0.04;
      out.rShZ = 0.95 + breathe * 0.04 + bounce * 0.025; out.rElZ = 1.45 - pulse * 0.03;
      out.rWristZ = 0.65 + bounce * 0.09 + sway * 0.06;
      out.lHipZ = -0.36; out.lKneeZ = -0.18 - breathe * 0.03;
      out.rHipZ = 0.36; out.rKneeZ = -0.18 - breathe * 0.03;
      break;
    }
    case 'chrono_tick': {
      // Refined Pocket-Watch Fencer En-Garde: rear hand curled aloft for balance, rapier aimed cleanly ahead!
      out.pelvisY = 0.89 + breathe * 0.014;
      out.torsoRotZ = -0.08 + breathe * 0.015;
      out.torsoRotY = -0.32 + sway * 0.05;
      out.headRotZ = 0.04 + Math.sin(t * 6.0) * 0.018;
      out.lShZ = -0.92 + sway * 0.04; out.lElZ = 1.08 + pulse * 0.04;
      out.rShZ = 0.96 + breathe * 0.03; out.rElZ = 0.74 - breathe * 0.025;
      out.rWristZ = 0.22 + micro * 0.04;
      out.lHipZ = -0.38; out.lKneeZ = -0.22 - breathe * 0.025;
      out.rHipZ = 0.44; out.rKneeZ = -0.18 - breathe * 0.025;
      break;
    }
    case 'anchor_jack': {
      // Wide sea-legs Corsair Captain stance — heavy cast-iron ship anchor slung over right shoulder!
      out.pelvisY = 0.85 + breathe * 0.018;
      out.torsoRotZ = -0.06 + sway * 0.032;
      out.torsoRotY = -0.18 + sway * 0.08;
      out.headRotZ = 0.05 - sway * 0.025;
      out.lShZ = 0.38 + micro * 0.04; out.lElZ = 1.18 + pulse * 0.04;
      out.rShZ = 1.48 + breathe * 0.03; out.rElZ = 1.32 - breathe * 0.02;
      out.rWristZ = 0.82 + sway * 0.05;
      out.lHipZ = -0.40; out.lKneeZ = -0.20 - breathe * 0.03;
      out.rHipZ = 0.40; out.rKneeZ = -0.20 - breathe * 0.03;
      break;
    }
    case 'volt_whip': {
      // Taut crouched Whip-Hunter stance — chain-whip poised low behind right hip ready to snap!
      out.pelvisY = 0.83 + breathe * 0.016;
      out.torsoRotZ = -0.20 + breathe * 0.022;
      out.torsoRotY = 0.16 + sway * 0.06;
      out.headRotZ = 0.14 - breathe * 0.02;
      out.lShZ = 1.16 + breathe * 0.04; out.lElZ = 0.96 + pulse * 0.03;
      out.rShZ = -0.54 + micro * 0.04; out.rElZ = 0.64 - pulse * 0.03;
      out.rWristZ = -0.18 + sway * 0.07;
      out.lHipZ = -0.36; out.lKneeZ = -0.24 - breathe * 0.03;
      out.rHipZ = 0.38; out.rKneeZ = -0.22 - breathe * 0.03;
      break;
    }
    case 'grav_monk': {
      // Serene floating-step 2D Gravity Weaver stance — twin open palms hovering with orbital lift!
      const levitate = Math.sin(t * 2.4 + fighterId) * 0.032;
      out.pelvisY = 0.95 + levitate;
      out.torsoRotZ = -0.04 + micro * 0.02;
      out.headRotZ = 0.02 - micro * 0.018;
      out.lShZ = 1.32 + breathe * 0.05; out.lElZ = 0.64 + pulse * 0.04;
      out.rShZ = 0.86 - breathe * 0.05; out.rElZ = 0.72 - pulse * 0.04;
      out.lHipZ = -0.22; out.lKneeZ = -0.16 - levitate * 1.4;
      out.rHipZ = 0.30; out.rKneeZ = -0.26 - levitate * 1.4;
      break;
    }
  }
}

function computeRunPose(
  out: FighterPoseTarget,
  arch: FighterArchetype,
  animTime: number,
  animWalk: number,
  vx: number,
  weaponDropped = false,
): void {
  // Natural athletic stride cadence (replaces frantic cramp-like 2.55 cadence)
  const ph = animWalk * 1.85;
  const sw = Math.sin(ph);
  const cw = Math.cos(ph);
  const bobLean = Math.cos(ph * 2) * 0.024;
  const speedBlend = Math.min(1, Math.abs(vx) / 5.4);

  switch (arch) {
    case 'brawler': {
      // 1. Solar Striker Heroic Sprinter: bold open /\ stride + clean pumping arms
      out.torsoRotZ = -0.26 * speedBlend - 0.05 + bobLean;
      out.headRotZ = 0.18; out.headX = 0.028;
      applySmoothRunGait(out, ph, 0.04, 0.74, 0.06, 0.98, 0.18, 0.91, 0.048, 0.024);
      applySmoothArmSwing(out, ph, 0.14, 0.78, 0.45, 1.32);
      break;
    }
    case 'crimson': {
      // 2. 8-Bit Voxel Red Arcade Dash: snappy upright retro sprint with crisp pumping pixel arms!
      out.torsoRotZ = -0.22 * speedBlend - 0.04 + bobLean;
      out.headRotZ = 0.14; out.headX = 0.024;
      applySmoothRunGait(out, ph * 1.06, 0.06, 0.76, 0.05, 1.04, 0.16, 0.915, 0.054, 0.028);
      applySmoothArmSwing(out, ph * 1.06, 0.18, 0.84, 0.56, 1.38);
      break;
    }
    case 'kuro_flash': {
      // 3. Bamboo-Hat Ronin Glide: wide-brimmed hat kept eerily level, wide martial stride, palm forward
      out.torsoRotZ = -0.34 * speedBlend - 0.05 + bobLean * 0.4;
      out.headRotZ = 0.30; out.headX = 0.036;
      applySmoothRunGait(out, ph * 1.08, 0.05, 0.72, 0.07, 0.96, 0.18, 0.905, 0.038, 0.018);
      out.lShZ = 1.24 - sw * 0.16; out.lElZ = 0.58;
      out.rShZ = -0.68 + sw * 0.18; out.rElZ = 0.94;
      break;
    }
    case 'pictogram': {
      // 4. Crisp 5-FPS Emergency-Exit ISO-7001 Signage Stride (iconic open-leg exit sign!)
      const stepSign = Math.sin(animTime * Math.PI * 2.2) >= 0 ? 1 : -1;
      out.pelvisY = 0.935;
      out.torsoRotZ = -0.10;
      out.headRotZ = 0;
      out.headY = 0.635;
      out.lHipZ = stepSign * 0.62; out.lKneeZ = stepSign > 0 ? -0.14 : -0.34;
      out.rHipZ = -stepSign * 0.62; out.rKneeZ = stepSign < 0 ? -0.14 : -0.34;
      out.lAnkleZ = -(out.lHipZ + out.lKneeZ);
      out.rAnkleZ = -(out.rHipZ + out.rKneeZ);
      out.lShZ = -stepSign * 0.56; out.lElZ = 0.14;
      out.rShZ = stepSign * 0.56; out.rElZ = 0.14;
      break;
    }
    case 'ink': {
      // 5. Sumi Archer Skip-Sprint: buoyant long stride, calligraphy brush swept cleanly ahead
      out.torsoRotZ = -0.25 * speedBlend - 0.04 + bobLean;
      out.headRotZ = 0.17; out.headX = 0.028;
      applySmoothRunGait(out, ph * 1.04, 0.06, 0.74, 0.06, 0.98, 0.16, 0.915, 0.052, 0.026);
      out.lShZ = -0.26 - sw * 0.64; out.lElZ = 0.56 + Math.max(0, -sw) * 0.36;
      out.rShZ = 0.78 + cw * 0.24; out.rElZ = 0.78 - sw * 0.16;
      out.rWristZ = 0.35;
      break;
    }
    case 'yellow': {
      // 6. Forge Hammer Power-Jog: confident open stride, heavy warhammer hoisted over shoulder
      out.torsoRotZ = -0.16 * speedBlend - 0.03 + bobLean * 0.6;
      out.headRotZ = 0.11; out.headX = 0.018;
      applySmoothRunGait(out, ph * 0.90, 0.03, 0.64, 0.07, 0.90, 0.18, 0.905, 0.042, 0.018);
      out.lShZ = 0.12 - sw * 0.62; out.lElZ = 0.68 + Math.max(0, -sw) * 0.30;
      out.rShZ = 1.66 + cw * 0.10; out.rElZ = 1.16;
      out.rWristZ = 0.55;
      break;
    }
    case 'shadow': {
      // 7. Classic Low Ninja Sprint: sleek forward lean, twin kunai trailing cleanly backward!
      out.torsoRotZ = (weaponDropped ? -0.56 : -0.50) * speedBlend - 0.08 + bobLean * 0.4;
      out.headRotZ = weaponDropped ? 0.42 : 0.38; out.headX = 0.05;
      const p = weaponDropped ? ph * 1.16 : ph * 1.10;
      applySmoothRunGait(out, p, 0.04, weaponDropped ? 0.78 : 0.74, 0.06, 1.04, 0.16, 0.90, 0.046, 0.020);
      if (weaponDropped) {
        applySmoothArmSwing(out, p, 0.28, 0.80, 0.56, 1.38);
      } else {
        out.lShZ = -1.26 + sw * 0.08; out.lElZ = 0.16; out.lWristZ = -0.22;
        out.rShZ = -1.08 - sw * 0.08; out.rElZ = 0.14; out.rWristZ = -0.22;
      }
      break;
    }
    case 'pivot_lance': {
      // 8. Vector Lancer Cavalry Charge: glowing spear couched horizontally straight forward!
      out.torsoRotZ = -0.30 * speedBlend - 0.05 + bobLean * 0.6;
      out.headRotZ = 0.21; out.headX = 0.032;
      applySmoothRunGait(out, ph * 1.0, 0.05, 0.74, 0.06, 0.96, 0.16, 0.91, 0.046, 0.022);
      out.lShZ = 1.06 - sw * 0.32; out.lElZ = 0.54;
      out.rShZ = 0.42 + sw * 0.12; out.rElZ = 0.92;
      out.rWristZ = 0.22;
      break;
    }
    case 'ironbot': {
      // 9. Heavy Hydraulic Mech Power-March: deliberate upright bipedal war-mech stride
      const p = ph * 0.80;
      const msw = Math.sin(p);
      out.torsoRotZ = -0.09 + Math.cos(p * 2) * 0.015;
      out.headRotZ = 0.05;
      applySmoothRunGait(out, p, 0.04, 0.62, 0.05, 0.88, 0.14, 0.905, 0.040, 0.012);
      out.lShZ = 0.14 - msw * 0.52; out.lElZ = 0.86;
      out.rShZ = 0.14 + msw * 0.52; out.rElZ = 0.86;
      break;
    }
    case 'prism_striker': {
      // 10. Crystal Speed-Skater Glide: sweeping rhythmic skater carve
      const p = ph * 0.92;
      const ssw = Math.sin(p);
      out.torsoRotZ = -0.32 * speedBlend - 0.04 + bobLean * 0.5;
      out.torsoRotY = ssw * 0.30;
      out.headRotZ = 0.22; out.headX = 0.03;
      applySmoothRunGait(out, p, 0.04, 0.72, 0.06, 0.96, 0.16, 0.915, 0.044, 0.020);
      out.lShZ = -0.84 + ssw * 0.14; out.lElZ = 0.72;
      out.rShZ = 0.26 + ssw * 0.72; out.rElZ = 0.82 + Math.max(0, ssw) * 0.42;
      break;
    }
    case 'stormblade': {
      // 11. Volt Samurai Iaido Low-Katana Sprint: katana swept sleekly backward & low behind runner!
      const p = weaponDropped ? ph * 1.14 : ph * 1.04;
      const ssw = Math.sin(p);
      out.torsoRotZ = (weaponDropped ? -0.44 : -0.36) * speedBlend - 0.05 + bobLean * 0.6;
      out.torsoRotY = weaponDropped ? ssw * 0.20 : -0.36 + ssw * 0.10;
      out.headRotZ = weaponDropped ? 0.30 : 0.26; out.headX = 0.038;
      applySmoothRunGait(out, p, 0.04, weaponDropped ? 0.78 : 0.72, 0.06, 0.98, 0.16, 0.91, 0.048, 0.022);
      if (weaponDropped) {
        applySmoothArmSwing(out, p, 0.32, 0.78, 0.56, 1.38);
      } else {
        out.lShZ = 0.62 - ssw * 0.48; out.lElZ = 0.68 + Math.max(0, -ssw) * 0.28;
        out.rShZ = -0.84 + ssw * 0.12; out.rElZ = 0.26;
        out.rWristZ = -0.32;
      }
      break;
    }
    case 'sunmonk': {
      // 12. Cloud Sage Acrobat Vault-Run: playful buoyant leaps, Cloud Bo carried diagonally
      const p = weaponDropped ? ph * 1.14 : ph * 1.02;
      const ssw = Math.sin(p);
      out.torsoRotZ = (weaponDropped ? -0.36 : -0.22) * speedBlend - 0.03 + bobLean;
      out.torsoRotY = ssw * 0.24;
      out.headRotZ = weaponDropped ? 0.24 : 0.16; out.headX = 0.028;
      applySmoothRunGait(out, p, 0.06, weaponDropped ? 0.76 : 0.72, 0.06, 1.02, 0.16, 0.915, 0.056, 0.028);
      if (weaponDropped) {
        applySmoothArmSwing(out, p, 0.32, 0.78, 0.56, 1.38);
      } else {
        out.lShZ = 1.28 - ssw * 0.26; out.lElZ = 0.74;
        out.rShZ = -0.52 + ssw * 0.24; out.rElZ = 1.08;
        out.rWristZ = 0.42;
      }
      break;
    }
    case 'wind_chakram': {
      // 13. Kaze Ring Whirl-Dash: agile low-wind lean, chakram arm swept wide behind!
      const p = ph * 1.12;
      const wsw = Math.sin(p);
      out.torsoRotZ = -0.38 * speedBlend - 0.06 + bobLean * 0.5;
      out.headRotZ = 0.28; out.headX = 0.038;
      applySmoothRunGait(out, p, 0.06, 0.76, 0.06, 1.02, 0.16, 0.91, 0.048, 0.024);
      out.lShZ = 0.96 - wsw * 0.46; out.lElZ = 0.62;
      out.rShZ = -0.92 + wsw * 0.16; out.rElZ = 0.36;
      out.weaponSpin = animTime * 6.5;
      break;
    }
    case 'pyro_fist': {
      // 14. Blaze Striker Aggressive Dash-Boxer: driving low-head charge, fiery fists pumping tight!
      const p = ph * 1.08;
      out.torsoRotZ = -0.32 * speedBlend - 0.06 + bobLean;
      out.headRotZ = 0.24; out.headX = 0.034;
      applySmoothRunGait(out, p, 0.04, 0.76, 0.06, 1.02, 0.18, 0.90, 0.052, 0.026);
      applySmoothArmSwing(out, p, 0.36, 0.68, 0.88, 1.48);
      break;
    }
    case 'frost_axe': {
      // 15. Glacier Cleaver Vanguard Charge: heavy measured stride, Frost Battle-Axe gripped across body!
      const p = weaponDropped ? ph * 1.12 : ph * 0.86;
      const fsw = Math.sin(p);
      out.torsoRotZ = (weaponDropped ? -0.36 : -0.18) * speedBlend - 0.04 + bobLean * 0.5;
      out.torsoRotY = weaponDropped ? fsw * 0.18 : -0.22 + fsw * 0.08;
      out.headRotZ = 0.14; out.headX = 0.022;
      applySmoothRunGait(out, p, 0.03, 0.66, 0.06, 0.90, 0.16, 0.905, 0.040, 0.016);
      if (weaponDropped) {
        applySmoothArmSwing(out, p, 0.26, 0.78, 0.52, 1.36);
      } else {
        out.lShZ = 0.54 - fsw * 0.32; out.lElZ = 0.78;
        out.rShZ = -0.62 + fsw * 0.14; out.rElZ = 0.34;
        out.rWristZ = -0.24;
      }
      break;
    }
    case 'optic_scout': {
      // 16. Vector Optic Tactical Sprint: ultra-level head for optical tracking, sleek piston stride!
      const p = ph * 1.08;
      out.torsoRotZ = -0.28 * speedBlend - 0.04 + bobLean * 0.25;
      out.headRotZ = 0.26; out.headX = 0.032;
      applySmoothRunGait(out, p, 0.05, 0.74, 0.06, 0.98, 0.14, 0.912, 0.032, 0.014);
      applySmoothArmSwing(out, p, 0.22, 0.72, 0.62, 1.36);
      break;
    }
    case 'boss_prime': {
      // 17. Omega Prime Overlord War-March: massive Rune Greatsword trailed menacingly behind!
      const p = ph * 0.80;
      const bsw = Math.sin(p);
      out.torsoRotZ = -0.16 * speedBlend - 0.03 + Math.cos(p * 2) * 0.018;
      out.torsoRotY = -0.24 + bsw * 0.10;
      out.headRotZ = 0.10; out.headX = 0.024;
      applySmoothRunGait(out, p, 0.03, 0.66, 0.06, 0.90, 0.16, 0.908, 0.042, 0.014);
      out.lShZ = 0.38 - bsw * 0.42; out.lElZ = 0.62;
      out.rShZ = -0.68 + bsw * 0.12; out.rElZ = 0.22;
      out.rWristZ = -0.36;
      break;
    }
    case 'kugel_bauch': {
      // 18. Kugel-Bauch Jolly Sumo Jog: rhythmic belly bounce & swaggering shoulder roll
      const p = ph * 0.92;
      const ksw = Math.sin(p);
      out.torsoRotZ = -0.18 * speedBlend - 0.04 + bobLean * 0.65;
      out.torsoRotY = ksw * 0.22;
      out.headRotZ = 0.12 - bobLean * 0.4; out.headX = 0.022;
      applySmoothRunGait(out, p, 0.04, 0.68, 0.08, 0.88, 0.22, 0.90, 0.056, 0.026);
      applySmoothArmSwing(out, p, 0.18, 0.78, 0.54, 1.28);
      break;
    }
    case 'flitzer': {
      // 19. Flitzer Aerodynamic Low Sprint: ultra-fast razor-pumping track stride
      const p = ph * 1.18;
      const fsw = Math.sin(p);
      out.torsoRotZ = -0.40 * speedBlend - 0.06 + bobLean * 0.35;
      out.torsoRotY = fsw * 0.16;
      out.headRotZ = 0.26; out.headX = 0.044;
      applySmoothRunGait(out, p, 0.06, 0.82, 0.05, 1.10, 0.12, 0.915, 0.048, 0.022);
      applySmoothArmSwing(out, p, 0.26, 0.92, 0.66, 1.46);
      break;
    }
    case 'boxhandschuh': {
      // 20. Profi-Boxer Athletic Roadwork Guard: compact tight boxing fists up near chin with bob-weave
      const p = ph * 1.02;
      const gsw = Math.sin(p);
      out.torsoRotZ = -0.22 * speedBlend - 0.04 + bobLean;
      out.torsoRotY = gsw * 0.22;
      out.headRotZ = 0.12 - gsw * 0.04; out.headX = 0.024;
      applySmoothRunGait(out, p, 0.04, 0.74, 0.06, 0.98, 0.16, 0.912, 0.048, 0.022);
      applySmoothArmSwing(out, p, 0.58, 0.44, 1.22, 1.64);
      break;
    }
    case 'schlaeger': {
      // 21. Baseballer Base-Runner Sprint: bat carried diagonally back over shoulder with bouncy wrist rhythm
      const p = ph * 1.04;
      const bsw = Math.sin(p);
      const bcw = Math.cos(p);
      out.torsoRotZ = -0.25 * speedBlend - 0.04 + bobLean;
      out.torsoRotY = -0.14 + bsw * 0.12;
      out.headRotZ = 0.18; out.headX = 0.028;
      applySmoothRunGait(out, p, 0.04, 0.74, 0.06, 0.96, 0.16, 0.91, 0.048, 0.024);
      out.lShZ = 0.42 - bsw * 0.48; out.lElZ = 0.75 + Math.max(0, -bsw) * 0.24;
      out.rShZ = -0.48 + bsw * 0.16; out.rElZ = 0.48;
      out.rWristZ = -0.24 + bcw * 0.12;
      break;
    }
    case 'chrono_tick': {
      // 22. Uhrwerk Precision Fencer Stride: upright clockwork posture, rapier held level & steady ahead!
      const p = ph * 1.06;
      const csw = Math.sin(p);
      out.torsoRotZ = -0.19 * speedBlend - 0.03 + bobLean * 0.35;
      out.torsoRotY = -0.28 + csw * 0.10;
      out.headRotZ = 0.14; out.headX = 0.026;
      applySmoothRunGait(out, p, 0.05, 0.74, 0.06, 0.98, 0.15, 0.916, 0.044, 0.018);
      out.lShZ = -0.96 + csw * 0.16; out.lElZ = 0.88;
      out.rShZ = 0.84 - csw * 0.12; out.rElZ = 0.64;
      out.rWristZ = 0.12;
      break;
    }
    case 'anchor_jack': {
      // 23. Korsar Heavy Deck Charge: rolling sea-legs power stride, ship anchor hoisted over rear shoulder!
      const p = ph * 0.88;
      const asw = Math.sin(p);
      out.torsoRotZ = -0.15 * speedBlend - 0.04 + bobLean * 0.7;
      out.torsoRotY = -0.18 + asw * 0.16;
      out.headRotZ = 0.10; out.headX = 0.020;
      applySmoothRunGait(out, p, 0.03, 0.66, 0.07, 0.92, 0.18, 0.904, 0.044, 0.020);
      out.lShZ = 0.28 - asw * 0.58; out.lElZ = 0.78 + Math.max(0, -asw) * 0.26;
      out.rShZ = 1.54 + Math.cos(p) * 0.12; out.rElZ = 1.24;
      out.rWristZ = 0.72;
      break;
    }
    case 'volt_whip': {
      // 24. Peitschen-Jäger Stalker Dash: agile predator lean, whip hand swept cleanly back ready to lash!
      const p = ph * 1.12;
      const vsw = Math.sin(p);
      out.torsoRotZ = -0.35 * speedBlend - 0.05 + bobLean * 0.45;
      out.torsoRotY = 0.14 + vsw * 0.14;
      out.headRotZ = 0.25; out.headX = 0.036;
      applySmoothRunGait(out, p, 0.05, 0.76, 0.06, 1.04, 0.16, 0.91, 0.048, 0.022);
      out.lShZ = 1.12 - vsw * 0.42; out.lElZ = 0.72;
      out.rShZ = -0.78 + vsw * 0.18; out.rElZ = 0.44;
      out.rWristZ = -0.22;
      break;
    }
    case 'grav_monk': {
      // 25. Gravitas Low-Gravity Stride: buoyant high-apex orbital run with serene trailing open palms!
      const p = ph * 0.98;
      const msw = Math.sin(p);
      out.torsoRotZ = -0.21 * speedBlend - 0.03 + bobLean * 0.4;
      out.headRotZ = 0.15; out.headX = 0.024;
      applySmoothRunGait(out, p, 0.06, 0.72, 0.05, 0.96, 0.14, 0.924, 0.058, 0.024);
      out.lShZ = 0.88 - msw * 0.34; out.lElZ = 0.42;
      out.rShZ = -0.58 + msw * 0.34; out.rElZ = 0.48;
      break;
    }
  }
}

export function computeFighterPose(
  out: FighterPoseTarget,
  s: FighterState,
  meta: FighterMeta,
  move: MoveFrameData | null,
  animTime: number,
  animWalk: number,
): void {
  const is2D = meta.dimension === '2d';
  const isSketchFrame = meta.rigStyle === 'sketch_frame';
  const isSteppedTime = meta.frameStepFps > 0;

  out.pelvisX = 0;
  out.pelvisY = 0.9;
  out.pelvisRotZ = 0;
  out.pelvisRotY = 0;
  out.torsoRotZ = -0.05;
  out.torsoRotY = 0;
  out.headRotZ = 0.04;
  out.headX = 0;
  out.headY = isSketchFrame ? 0.635 : 0.62;
  out.headScale = 1;
  out.lShZ = -0.25;
  out.lElZ = 0.45;
  out.rShZ = 0.25;
  out.rElZ = 0.5;
  out.lWristZ = 0.0;
  out.rWristZ = 0.35;
  out.lHipZ = -0.16;
  out.lKneeZ = -0.14;
  out.lAnkleZ = 0.30;
  out.rHipZ = 0.2;
  out.rKneeZ = -0.12;
  out.rAnkleZ = -0.08;
  out.showBow = false;
  out.bowPull = 0;
  out.showSmear = false;
  out.smearOpacity = 0;
  out.smearRotZ = 0;
  out.smearScale = 1;
  out.smearX = undefined;
  out.smearY = undefined;
  out.weaponSpin = 0;
  // Crisp damping for smooth fighters, semi-stepped damping for wire sketches, pure flipbook snap ONLY for Pictogram
  out.blendSpeed = isSketchFrame ? 0 : isSteppedTime ? 26 : 18;

  switch (s.state) {
    case 'idle': {
      out.blendSpeed = isSketchFrame ? 0 : 14;
      computeIdlePose(out, s.archetype, animTime, s.id);
      break;
    }
    case 'run': {
      const isHyperRun = s.weaponDropped || (s.awakeningFrames ?? 0) > 0;
      out.blendSpeed = isSketchFrame ? 0 : isHyperRun ? 30 : 22;
      computeRunPose(out, s.archetype, animTime, animWalk, s.vx, isHyperRun);
      if (isHyperRun && !isSketchFrame) {
        out.torsoRotZ -= 0.14;
        out.headRotZ += 0.1;
        out.pelvisY -= 0.03;
      }
      break;
    }
    case 'jump':
    case 'wallJump': {
      out.blendSpeed = isSketchFrame ? 0 : 18;
      const fam = getMotionFamily(s.archetype);
      computeJumpPose(out, s, meta, fam, animTime, is2D);
      break;
    }
    case 'wallSlide':
      out.blendSpeed = isSketchFrame ? 0 : 20;
      computeWallSlidePose(out, getMotionFamily(s.archetype), animTime, is2D);
      break;
    case 'slide':
      out.blendSpeed = isSketchFrame ? 0 : 32;
      computeSlidePose(out, getMotionFamily(s.archetype));
      break;
    case 'climb': {
      // Natural hand-over-hand & knee-over-knee ladder climbing driven by vertical y progress!
      out.blendSpeed = isSketchFrame ? 0 : 24;
      const climbPhase = s.y * 5.6;
      const sw = Math.sin(climbPhase);
      out.pelvisY = 0.88 + Math.abs(sw) * 0.04;
      out.torsoRotZ = -0.12;
      out.headRotZ = 0.18;
      out.lShZ = 1.95 + sw * 0.68; out.lElZ = 0.62 - sw * 0.32;
      out.rShZ = 1.95 - sw * 0.68; out.rElZ = 0.62 + sw * 0.32;
      out.rWristZ = 0.2; out.lWristZ = 0.2;
      out.lHipZ = 0.52 - sw * 0.56; out.lKneeZ = -0.78 + sw * 0.42;
      out.rHipZ = 0.52 + sw * 0.56; out.rKneeZ = -0.78 - sw * 0.42;
      break;
    }
    case 'mantle':
      out.blendSpeed = isSketchFrame ? 0 : 22;
      out.pelvisY = 0.95; out.torsoRotZ = -0.54; out.headRotZ = 0.28;
      out.lShZ = 2.24; out.rShZ = 2.08; out.lHipZ = 0.72; out.lKneeZ = -1.18;
      break;
    case 'dash':
      out.blendSpeed = isSketchFrame ? 0 : 38;
      computeDashPose(out, getMotionFamily(s.archetype), is2D, animTime);
      break;
    case 'block':
      out.blendSpeed = isSketchFrame ? 0 : 28;
      computeBlockPose(out, getMotionFamily(s.archetype), animTime, is2D);
      break;
    case 'parry': {
      out.blendSpeed = isSketchFrame ? 0 : 34;
      computeParryPose(out, s, getMotionFamily(s.archetype), is2D);
      break;
    }
    case 'light1':
    case 'light2':
    case 'light3':
    case 'heavy':
    case 'airAttack':
    case 'special':
    case 'finisher':
    case 'grab':
    case 'throw': {
      out.blendSpeed = isSketchFrame ? 0 : 48;
      if (move) {
        const isWindup = s.stateFrame < move.startup;
        const isActive = s.stateFrame >= move.startup && s.stateFrame < move.startup + move.active;
        const w = move.startup > 0 ? Math.min(1, s.stateFrame / move.startup) : 1;
        const p = isActive ? (s.stateFrame - move.startup) / Math.max(1, move.active) : 0;
        const recovProg =
          move.recovery > 0
            ? Math.min(1, Math.max(0, s.stateFrame - move.startup - move.active) / move.recovery)
            : 1;

        // Start from fighter's own idle stance so windups coil organically from stance!
        computeIdlePose(out, s.archetype, animTime, s.id);

        // When an armed fighter has planted their weapon into the ground (<=10% HP surge),
        // switch their combat moves cleanly to ferocious bare-fist brawling choreography!
        const useBareFistChoreo =
          s.weaponDropped &&
          (s.state === 'light1' || s.state === 'light2' || s.state === 'light3' || s.state === 'heavy' || s.state === 'airAttack');
        const choreo = useBareFistChoreo
          ? ATTACK_CHOREOGRAPHY.brawler[s.state as AttackSlot]
          : ATTACK_CHOREOGRAPHY[s.archetype][s.state as AttackSlot];
        const isBowSpecial = s.state === 'special' && hasFighterAbility(meta, 'energy_bow');
        const isHeavyOrSuper = s.state === 'heavy' || s.state === 'special' || s.state === 'finisher' || s.state === 'light3';
        const lungeReach =
          s.state === 'finisher'
            ? 0.36
            : s.state === 'heavy' || s.state === 'special'
              ? 0.28
              : s.state === 'light3' || s.state === 'throw'
                ? 0.24
                : 0.17;
        const recoilPull =
          s.state === 'finisher'
            ? -0.22
            : s.state === 'heavy' || s.state === 'special'
              ? -0.18
              : -0.12;
        const spinWeaponActive =
          !s.weaponDropped &&
          ((s.archetype === 'sunmonk' && (s.state === 'light2' || s.state === 'airAttack' || s.state === 'special' || s.state === 'finisher')) ||
            (s.archetype === 'wind_chakram' && (s.state === 'light1' || s.state === 'light2' || s.state === 'heavy' || s.state === 'airAttack' || s.state === 'special' || s.state === 'finisher')));

        if (isWindup) {
          // Viral fight-animation anticipation: deep taut recoil coil + explosive tension hold before snap
          const kw = w < 0.65 ? easeOutCubic(w / 0.65) : 1.0 + Math.sin(((w - 0.65) / 0.35) * Math.PI) * 0.11;
          const coilDip = Math.sin(Math.min(1, w) * Math.PI) * (isHeavyOrSuper ? 0.095 : 0.065);
          out.pelvisX = recoilPull * easeOutQuad(Math.min(1, w * 1.15));
          out.headRotZ = lerpNum(out.headRotZ, -0.28, Math.min(1, kw));
          out.headX = lerpNum(out.headX, -0.058, Math.min(1, kw));
          blendJointOverrides(out, choreo.windup, kw, is2D);
          if (!isSketchFrame) {
            out.pelvisY -= coilDip;
            if (choreo.windup.lKneeZ === undefined) out.lKneeZ = Math.max(-1.28, out.lKneeZ - coilDip * 2.6);
            if (choreo.windup.rKneeZ === undefined) out.rKneeZ = Math.max(-1.28, out.rKneeZ - coilDip * 2.3);
          }
          const windupWrist =
            choreo.swingArc === 'slam'
              ? 0.72
              : choreo.swingArc === 'thrust'
                ? 0.10
                : choreo.swingArc === 'upper'
                  ? -0.38
                  : 0.62;
          out.rWristZ = lerpNum(out.rWristZ, choreo.windup.rWristZ ?? windupWrist, Math.min(1, kw));
          if (spinWeaponActive) out.weaponSpin = w * Math.PI * 1.9;
          if (isBowSpecial) {
            const drawProg = Math.min(1, s.stateFrame / Math.max(1, move.startup - 1));
            out.showBow = true;
            out.bowPull = drawProg;
            out.pelvisX = -0.16 * drawProg;
            out.rShZ = 1.56 - drawProg * 3.0;
            out.rElZ = 0.04 + drawProg * 2.75;
            out.headRotZ = 0.04;
          }
        } else if (isActive) {
          // Explosive 2-frame viral anime snap + body lunge + dynamic multi-beat flurry / corkscrew whip!
          const snapBase = easeOutQuad(Math.min(1, p * 3.4 + 0.56));
          const overshoot = Math.sin(Math.min(1, p * 1.45) * Math.PI) * (isHeavyOrSuper ? 0.30 : 0.23);
          const flurryWave =
            (s.state === 'special' || s.state === 'finisher') && !isBowSpecial
              ? Math.sin(p * Math.PI * 4.0) * 0.26
              : 0;
          out.pelvisX = lerpNum(recoilPull * 0.35, lungeReach + overshoot * 0.22, snapBase);
          interpolateJointSets(out, choreo.windup, choreo.active, snapBase, is2D);
          const sweepAmt = (p - 0.32) * 0.40;
          const activeWrist =
            choreo.swingArc === 'thrust'
              ? 0.04
              : choreo.swingArc === 'upper'
                ? 0.24 + sweepAmt * 0.64
                : choreo.swingArc === 'slam'
                  ? -0.26 - sweepAmt * 0.72
                  : choreo.swingArc === 'sweep'
                    ? 0.32 - sweepAmt * 0.88
                    : 0.14;
          out.rWristZ = choreo.active.rWristZ ?? activeWrist;
          out.lWristZ = choreo.active.lWristZ ?? (choreo.swingArc === 'thrust' ? 0.08 : -0.18);
          if (spinWeaponActive) out.weaponSpin = Math.PI * 1.9 + p * Math.PI * 5.6;

          if (choreo.swingArc === 'upper') {
            out.rShZ += sweepAmt * 1.68 + overshoot * 1.18 + flurryWave;
            out.lShZ -= overshoot * 0.44 + flurryWave * 0.7;
            out.pelvisY += overshoot * 0.15;
            out.torsoRotZ += overshoot * 0.26;
            out.smearX = 0.38;
            out.smearY = 1.48;
          } else if (choreo.swingArc === 'kick') {
            out.rHipZ += sweepAmt * 1.56 + overshoot * 1.12;
            out.lHipZ -= overshoot * 0.34;
            out.torsoRotZ -= overshoot * 0.48;
            out.pelvisRotZ += overshoot * 0.24;
            out.smearX = 0.44;
            out.smearY = 1.06;
          } else if (choreo.swingArc === 'sweep') {
            out.rShZ += sweepAmt * 1.42 + overshoot * 0.96 + flurryWave;
            out.torsoRotZ -= overshoot * 0.50;
            if (!is2D) out.torsoRotY += sweepAmt * 1.15;
            out.smearX = 0.46;
            out.smearY = 0.92;
          } else if (choreo.swingArc === 'slam') {
            out.torsoRotZ -= sweepAmt * 1.44 + overshoot * 1.02;
            out.rShZ -= sweepAmt * 0.55;
            out.pelvisY -= overshoot * 0.10;
            out.smearX = 0.50;
            out.smearY = 0.90;
          } else if (choreo.swingArc === 'thrust') {
            out.rShZ += sweepAmt * 0.96 + overshoot * 0.82 + flurryWave;
            out.lShZ -= overshoot * 0.42 - flurryWave * 0.8;
            out.torsoRotZ -= overshoot * 0.56;
            out.pelvisX += 0.08 * snapBase;
            out.smearX = 0.56;
            out.smearY = 1.18;
          } else if (choreo.swingArc === 'spin') {
            // Acrobatic full-whip spin twist during active frames!
            const spinWhip = Math.sin(p * Math.PI) * 0.55;
            out.rShZ += overshoot * 0.88 + flurryWave;
            out.lShZ -= overshoot * 0.62 - flurryWave;
            out.torsoRotZ -= overshoot * 0.46;
            if (!is2D) out.pelvisRotY += p * Math.PI * 1.6;
            else out.pelvisRotZ += spinWhip * 0.48;
            out.smearX = 0.16;
            out.smearY = 1.16;
          } else {
            out.rShZ += overshoot * 0.82 + flurryWave;
            out.lShZ -= flurryWave * 0.85;
            out.torsoRotZ -= overshoot * 0.46;
            out.smearX = 0.44;
            out.smearY = 1.24;
          }
          out.headRotZ = lerpNum(out.headRotZ, 0.32, snapBase);
          out.headX = lerpNum(out.headX, 0.072 + overshoot * 0.056, snapBase);

          if (isBowSpecial) {
            out.showBow = true;
            out.bowPull = 0;
            out.pelvisX = -0.10 * (1 - p);
            out.headRotZ = 0.06;
          }
          const suppressWeaponSmear =
            s.weaponDropped &&
            (s.state === 'light1' || s.state === 'light2' || s.state === 'light3' || s.state === 'heavy' || s.state === 'airAttack');
          if (move.smearStyle !== 'none' && !suppressWeaponSmear) {
            out.showSmear = true;
            out.smearOpacity = 0.98 * (1 - p * 0.28);
            out.smearRotZ =
              choreo.swingArc === 'upper' || move.smearStyle === 'upper'
                ? 1.02 + p * 0.34
                : choreo.swingArc === 'sweep' || move.smearStyle === 'sweep'
                  ? -0.42 + p * 0.36
                  : choreo.swingArc === 'spin' || move.smearStyle === 'burst'
                    ? p * 2.8
                    : choreo.swingArc === 'slam'
                      ? -0.96 - p * 0.28
                      : 0.16;
            out.smearScale = move.smearStyle === 'burst' || s.state === 'finisher' ? 1.72 + p * 0.48 : 1.38 + overshoot * 0.72;
          }
        } else {
          // Seamless deceleration & follow-through settle back from lunge to idle guard!
          const kr = easeOutBack(recovProg, 0.85);
          out.pelvisX = lungeReach * (1 - easeOutCubic(recovProg));
          interpolateJointSets(out, choreo.active, choreo.recovery, Math.min(1.05, kr), is2D);
          out.rWristZ = lerpNum(out.rWristZ, choreo.recovery.rWristZ ?? 0.48, Math.min(1, recovProg));
          if (recovProg > 0.58 && !isSketchFrame) {
            const settleK = easeOutQuad((recovProg - 0.58) / 0.42) * 0.58;
            const stanceSnap: FighterPoseTarget = { ...out };
            computeIdlePose(stanceSnap, s.archetype, animTime, s.id);
            out.pelvisY = lerpNum(out.pelvisY, stanceSnap.pelvisY, settleK);
            out.torsoRotZ = lerpNum(out.torsoRotZ, stanceSnap.torsoRotZ, settleK);
            if (!is2D) out.torsoRotY = lerpNum(out.torsoRotY, stanceSnap.torsoRotY, settleK);
            out.headRotZ = lerpNum(out.headRotZ, stanceSnap.headRotZ, settleK);
            out.lShZ = lerpNum(out.lShZ, stanceSnap.lShZ, settleK);
            out.lElZ = lerpNum(out.lElZ, stanceSnap.lElZ, settleK);
            out.rShZ = lerpNum(out.rShZ, stanceSnap.rShZ, settleK);
            out.rElZ = lerpNum(out.rElZ, stanceSnap.rElZ, settleK);
            out.lHipZ = lerpNum(out.lHipZ, stanceSnap.lHipZ, settleK);
            out.lKneeZ = lerpNum(out.lKneeZ, stanceSnap.lKneeZ, settleK);
            out.rHipZ = lerpNum(out.rHipZ, stanceSnap.rHipZ, settleK);
            out.rKneeZ = lerpNum(out.rKneeZ, stanceSnap.rKneeZ, settleK);
          }
          if (spinWeaponActive) {
            out.weaponSpin = Math.PI * 7.5 + easeOutCubic(recovProg) * Math.PI * 0.9;
          }
          if (isBowSpecial && s.stateFrame <= move.startup + move.active + 5) {
            out.showBow = true;
            out.bowPull = 0;
          }
        }
        // Low crouch-bend downward counter-strike pose when swinging at a sliding opponent!
        if (
          (s.lowCounterFrames ?? 0) > 0 &&
          (s.state === 'light1' || s.state === 'light2' || s.state === 'heavy')
        ) {
          out.pelvisY = Math.max(0.56, out.pelvisY - 0.24);
          out.torsoRotZ -= 0.56;
          out.headRotZ += 0.28;
          out.rShZ -= 0.56;
          out.lShZ -= 0.26;
          out.lHipZ -= 0.26;
          out.lKneeZ = Math.max(-1.42, out.lKneeZ - 0.48);
          out.rHipZ += 0.32;
          out.rKneeZ = Math.max(-1.38, out.rKneeZ - 0.42);
          if (out.showSmear) {
            out.smearY = 0.62;
            out.smearRotZ = -0.48;
          }
        }
      }
      break;
    }
    case 'hitstun':
    case 'trapped': {
      out.blendSpeed = isSketchFrame ? 0 : 34;
      if (s.state === 'trapped') {
        out.pelvisY = 0.9 + Math.sin(animTime * 10) * 0.015;
        out.torsoRotZ = 0.38; out.headRotZ = 0.22;
        out.lShZ = -0.68; out.rShZ = -0.52; out.lHipZ = 0.18; out.rHipZ = -0.22;
        out.lAnkleZ = 0.04; out.rAnkleZ = 0.12;
      } else {
        computeHitstunPose(out, s, getMotionFamily(s.archetype), is2D);
      }
      break;
    }
    case 'weaponPlant': {
      // Dramatic <=10% HP cinematic: plunge weapon straight into the ground, then raise bare fists!
      out.blendSpeed = isSketchFrame ? 0 : 32;
      const prog = Math.min(1, s.stateFrame / 16);
      if (prog < 0.6) {
        const k = easeOutCubic(prog / 0.6);
        out.pelvisY = lerpNum(0.86, 0.58, k);
        out.torsoRotZ = lerpNum(-0.1, -0.58, k);
        out.headRotZ = lerpNum(0.05, 0.28, k);
        out.rShZ = lerpNum(1.4, -0.22, k);
        out.rElZ = lerpNum(0.45, 0.22, k);
        out.lShZ = lerpNum(1.2, -0.18, k);
        out.lElZ = lerpNum(0.5, 0.25, k);
        out.rWristZ = -1.35;
        out.lHipZ = -0.55; out.lKneeZ = -0.78;
        out.rHipZ = 0.62; out.rKneeZ = -0.64;
      } else {
        const k = easeOutBack((prog - 0.6) / 0.4, 1.1);
        out.pelvisY = lerpNum(0.58, 0.85, Math.min(1, k));
        out.torsoRotZ = lerpNum(-0.58, -0.18, Math.min(1, k));
        out.headRotZ = 0.06;
        out.rShZ = lerpNum(-0.22, 1.18, Math.min(1, k));
        out.rElZ = 1.56;
        out.lShZ = lerpNum(-0.18, 1.32, Math.min(1, k));
        out.lElZ = 1.48;
        out.lHipZ = -0.34; out.lKneeZ = -0.22;
        out.rHipZ = 0.38; out.rKneeZ = -0.2;
      }
      break;
    }
    case 'clash':
      out.blendSpeed = isSketchFrame ? 0 : 30;
      computeClashPose(out, getMotionFamily(s.archetype), animTime, is2D);
      break;
    case 'knockback':
    case 'knockdown':
    case 'ko': {
      out.blendSpeed = isSketchFrame ? 0 : 22;
      if (s.state === 'knockdown') {
        computeKnockdownPose(out, s, getMotionFamily(s.archetype));
      } else {
        // Aerodynamic arched flight knockback
        const tumble = Math.sin(animTime * 10 + s.id * 2) * s.ragdollIntensity * 0.52;
        out.pelvisRotZ = (is2D ? s.ragdollAngle * s.facing : s.ragdollAngle) - 0.22;
        out.pelvisY = 0.86;
        out.torsoRotZ = 0.58 + tumble * 0.28;
        out.headRotZ = 0.42 - tumble * 0.24;
        out.lShZ = -1.32 + tumble; out.lElZ = 0.26;
        out.rShZ = 1.18 - tumble; out.rElZ = 0.32;
        out.lHipZ = 0.78 + tumble * 0.5; out.lKneeZ = -0.42;
        out.rHipZ = -0.56 - tumble * 0.5; out.rKneeZ = -1.18;
        out.lAnkleZ = -0.36; out.rAnkleZ = 0.24;
      }
      break;
    }
    case 'getup': {
      out.blendSpeed = isSketchFrame ? 0 : 26;
      computeGetupPose(out, s, getMotionFamily(s.archetype), is2D);
      break;
    }
  }

  if (s.grabbedPropIds.length > 0 && s.state !== 'knockback' && s.state !== 'ko' && s.state !== 'knockdown') {
    out.lShZ = 2.65; out.rShZ = 2.65; out.lElZ = 0.22; out.rElZ = 0.22;
  }

  // Guarantee natural deck-level feet whenever unconstrained
  if (out.lAnkleZ === undefined) out.lAnkleZ = -(out.lHipZ + out.lKneeZ);
  if (out.rAnkleZ === undefined) out.rAnkleZ = -(out.rHipZ + out.rKneeZ);
}

// =============================================================================
// 6 SHARED COHESIVE MOTION FAMILIES x 10 MOVEMENT & REACTION STATES
// =============================================================================

function computeJumpPose(
  out: FighterPoseTarget,
  s: FighterState,
  meta: FighterMeta,
  family: MotionFamily,
  animTime: number,
  is2D: boolean,
): void {
  if (s.isFlying) {
    const hover = Math.sin(animTime * 8) * 0.045;
    out.pelvisY = 0.96 + hover * 0.4; out.torsoRotZ = -0.32; out.headRotZ = 0.24; out.headX = 0.03;
    out.lShZ = -0.86 + hover; out.lElZ = 0.34; out.rShZ = -0.58 - hover; out.rElZ = 0.42;
    out.lHipZ = -0.26; out.lKneeZ = -0.32; out.rHipZ = 0.24; out.rKneeZ = -0.88;
    return;
  }
  if (s.vy <= -12.5 && hasFighterAbility(meta, 'titan_armor')) {
    out.pelvisY = 0.84; out.torsoRotZ = -0.48; out.headRotZ = 0.3;
    out.lShZ = 0.58; out.lElZ = 1.48; out.rShZ = 0.58; out.rElZ = 1.48;
    out.lHipZ = 0.66; out.lKneeZ = -1.2; out.rHipZ = 0.38; out.rKneeZ = -0.98;
    return;
  }
  const drift = Math.sin(animTime * 5 + s.id) * 0.04;
  const takeoff = s.vy > 7.2;
  const apex = !takeoff && s.vy >= -2.4;
  const braceFall = s.vy < -6.8 ? Math.min(1, (-s.vy - 6.8) / 5.0) : 0;

  switch (family) {
    case 'agile': {
      if (takeoff) {
        out.pelvisY = 0.94; out.torsoRotZ = -0.36; out.headRotZ = 0.24; out.headX = 0.036;
        out.lHipZ = 0.96; out.lKneeZ = -1.42; out.rHipZ = -0.58; out.rKneeZ = -0.28;
        out.lShZ = -1.16; out.lElZ = 0.26; out.rShZ = -0.92; out.rElZ = 0.32;
      } else if (apex) {
        // Coiled shinobi somersault tuck
        out.pelvisY = 0.88; out.pelvisRotZ = 0.18; out.torsoRotZ = -0.42; out.headRotZ = 0.22;
        out.lHipZ = 1.14; out.lKneeZ = -1.56; out.rHipZ = 0.92; out.rKneeZ = -1.48;
        out.lShZ = 0.42; out.lElZ = 1.38; out.rShZ = -0.78; out.rElZ = 0.42;
      } else {
        out.pelvisY = 0.87; out.torsoRotZ = -0.26; out.headRotZ = 0.18;
        out.lHipZ = 0.62; out.lKneeZ = -1.16; out.rHipZ = -0.38; out.rKneeZ = -0.56;
        out.lShZ = 1.18 + drift; out.lElZ = 0.62; out.rShZ = -0.82 - drift; out.rElZ = 0.56;
      }
      break;
    }
    case 'boxer': {
      if (takeoff) {
        out.pelvisY = 0.96; out.torsoRotZ = -0.20; out.headRotZ = 0.06; out.headX = 0.02;
        out.lHipZ = 0.72; out.lKneeZ = -1.12; out.rHipZ = -0.36; out.rKneeZ = -0.22;
        out.lShZ = 1.24; out.lElZ = 1.54; out.rShZ = 0.94; out.rElZ = 1.58;
      } else if (apex) {
        out.pelvisY = 0.92; out.torsoRotZ = -0.14; out.headRotZ = 0.02;
        out.lHipZ = 0.68; out.lKneeZ = -1.18; out.rHipZ = 0.28; out.rKneeZ = -0.96;
        out.lShZ = 1.28; out.lElZ = 1.56; out.rShZ = 0.98; out.rElZ = 1.60;
      } else {
        out.pelvisY = 0.88; out.torsoRotZ = -0.16; out.headRotZ = 0.04;
        out.lHipZ = 0.44; out.lKneeZ = -0.82; out.rHipZ = -0.22; out.rKneeZ = -0.54;
        out.lShZ = 1.18 + drift * 0.5; out.lElZ = 1.48; out.rShZ = 0.86 - drift * 0.5; out.rElZ = 1.52;
      }
      break;
    }
    case 'blademaster': {
      if (takeoff) {
        out.pelvisY = 0.97; out.torsoRotZ = -0.22; out.torsoRotY = is2D ? 0 : -0.24; out.headRotZ = 0.16;
        out.lHipZ = 0.76; out.lKneeZ = -1.18; out.rHipZ = -0.44; out.rKneeZ = -0.16;
        out.lShZ = 1.12; out.lElZ = 0.76; out.rShZ = -0.68; out.rElZ = 0.52; out.rWristZ = -0.24;
      } else if (apex) {
        out.pelvisY = 0.94; out.torsoRotZ = -0.14; out.torsoRotY = is2D ? 0 : -0.18; out.headRotZ = 0.12;
        out.lHipZ = 0.58; out.lKneeZ = -1.06; out.rHipZ = -0.06; out.rKneeZ = -0.78;
        out.lShZ = 1.24; out.lElZ = 0.84; out.rShZ = 0.54; out.rElZ = 1.26; out.rWristZ = 0.46;
      } else {
        out.pelvisY = 0.90; out.torsoRotZ = -0.12; out.headRotZ = 0.10;
        out.lHipZ = 0.48; out.lKneeZ = -0.74; out.rHipZ = -0.32; out.rKneeZ = -0.44;
        out.lShZ = 0.92 + drift; out.lElZ = 0.74; out.rShZ = -0.42; out.rElZ = 0.88; out.rWristZ = 0.24;
      }
      break;
    }
    case 'titan': {
      if (takeoff) {
        out.pelvisY = 0.96; out.torsoRotZ = -0.08; out.headRotZ = 0.08;
        out.lHipZ = 0.44; out.lKneeZ = -0.82; out.rHipZ = -0.32; out.rKneeZ = -0.18;
        out.lShZ = 0.86; out.lElZ = 0.92; out.rShZ = 0.72; out.rElZ = 0.98;
      } else if (apex) {
        out.pelvisY = 0.94; out.torsoRotZ = -0.04; out.headRotZ = 0.06;
        out.lHipZ = 0.38; out.lKneeZ = -0.72; out.rHipZ = -0.14; out.rKneeZ = -0.56;
        out.lShZ = 0.74; out.lElZ = 1.02; out.rShZ = 0.64; out.rElZ = 1.06;
      } else {
        out.pelvisY = 0.87; out.torsoRotZ = -0.16; out.headRotZ = 0.12;
        out.lHipZ = 0.36; out.lKneeZ = -0.68; out.rHipZ = -0.32; out.rKneeZ = -0.52;
        out.lShZ = 0.62; out.lElZ = 1.12; out.rShZ = -0.34; out.rElZ = 1.04;
      }
      break;
    }
    case 'acrobat': {
      if (takeoff) {
        out.pelvisY = 0.99; out.torsoRotZ = -0.26; out.torsoRotY = is2D ? 0 : 0.28; out.headRotZ = 0.18;
        out.lHipZ = 0.88; out.lKneeZ = -1.26; out.rHipZ = -0.52; out.rKneeZ = -0.12;
        out.lShZ = 1.62; out.lElZ = 0.34; out.rShZ = -0.76; out.rElZ = 0.54;
      } else if (apex) {
        // Dramatic martial crane / flying split poise
        out.pelvisY = 0.95; out.torsoRotZ = -0.12; out.torsoRotY = is2D ? 0 : 0.34; out.headRotZ = 0.10;
        out.lHipZ = 0.82; out.lKneeZ = -1.32; out.rHipZ = -0.36; out.rKneeZ = -0.68;
        out.lShZ = 1.78; out.lElZ = 0.42; out.rShZ = -0.64; out.rElZ = 0.72;
      } else {
        out.pelvisY = 0.90; out.torsoRotZ = -0.14; out.torsoRotY = is2D ? 0 : 0.14; out.headRotZ = 0.10;
        out.lHipZ = 0.54; out.lKneeZ = -0.92; out.rHipZ = -0.28; out.rKneeZ = -0.46;
        out.lShZ = 1.12 + drift; out.lElZ = 0.58; out.rShZ = -0.54 - drift; out.rElZ = 0.68;
      }
      break;
    }
    case 'pictogram': {
      out.pelvisY = 0.95; out.torsoRotZ = -0.12; out.headRotZ = 0; out.headY = 0.635;
      out.lHipZ = takeoff ? 0.62 : 0.48; out.lKneeZ = -0.82;
      out.rHipZ = -0.42; out.rKneeZ = apex ? -0.68 : -0.32;
      out.lShZ = 1.24; out.lElZ = 0.22; out.rShZ = -0.58; out.rElZ = 0.26;
      break;
    }
  }
  // Subtle landing-anticipation brace when descending rapidly
  if (braceFall > 0 && family !== 'pictogram') {
    out.lHipZ = lerpNum(out.lHipZ, 0.52, braceFall * 0.38);
    out.rHipZ = lerpNum(out.rHipZ, -0.26, braceFall * 0.38);
    out.lKneeZ = lerpNum(out.lKneeZ, -0.94, braceFall * 0.35);
    out.rKneeZ = lerpNum(out.rKneeZ, -0.66, braceFall * 0.35);
    out.torsoRotZ = lerpNum(out.torsoRotZ, -0.24, braceFall * 0.3);
  }
}

function computeWallSlidePose(out: FighterPoseTarget, family: MotionFamily, animTime: number, is2D: boolean): void {
  const breathe = Math.sin(animTime * 4) * 0.02;
  switch (family) {
    case 'agile':
      out.pelvisY = 0.80; out.torsoRotZ = 0.34; out.headRotZ = -0.16;
      out.rShZ = 2.48; out.rElZ = 0.18; out.lShZ = -0.78; out.lElZ = 0.46;
      out.lHipZ = 0.72; out.lKneeZ = -1.24; out.rHipZ = -0.26; out.rKneeZ = -0.68;
      break;
    case 'boxer':
      out.pelvisY = 0.86; out.torsoRotZ = 0.18; out.headRotZ = -0.06;
      out.rShZ = 2.12; out.rElZ = 0.56; out.lShZ = 1.12; out.lElZ = 1.48;
      out.lHipZ = 0.42; out.lKneeZ = -0.84; out.rHipZ = -0.18; out.rKneeZ = -0.48;
      break;
    case 'blademaster':
      out.pelvisY = 0.86; out.torsoRotZ = 0.24; out.torsoRotY = is2D ? 0 : 0.22; out.headRotZ = -0.10;
      out.lShZ = 2.34; out.lElZ = 0.28; out.rShZ = -0.48 + breathe; out.rElZ = 0.82; out.rWristZ = 0.32;
      out.lHipZ = 0.54; out.lKneeZ = -0.96; out.rHipZ = -0.22; out.rKneeZ = -0.52;
      break;
    case 'titan':
      out.pelvisY = 0.84; out.torsoRotZ = 0.14; out.headRotZ = -0.05;
      out.rShZ = 2.02; out.rElZ = 0.62; out.lShZ = 1.88; out.lElZ = 0.74;
      out.lHipZ = 0.46; out.lKneeZ = -0.78; out.rHipZ = -0.28; out.rKneeZ = -0.56;
      break;
    case 'acrobat':
      out.pelvisY = 0.88; out.torsoRotZ = 0.28; out.torsoRotY = is2D ? 0 : -0.26; out.headRotZ = -0.14;
      out.rShZ = 2.42; out.rElZ = 0.18; out.lShZ = -0.64 + breathe; out.lElZ = 0.52;
      out.lHipZ = 0.66; out.lKneeZ = -1.16; out.rHipZ = -0.34; out.rKneeZ = -0.42;
      break;
    case 'pictogram':
      out.pelvisY = 0.88; out.torsoRotZ = 0.20; out.headRotZ = -0.08; out.headY = 0.635;
      out.rShZ = 2.28; out.rElZ = 0.14; out.lShZ = -0.45; out.lElZ = 0.22;
      out.lHipZ = 0.48; out.lKneeZ = -0.84; out.rHipZ = -0.18; out.rKneeZ = -0.42;
      break;
  }
}

function computeSlidePose(out: FighterPoseTarget, family: MotionFamily): void {
  switch (family) {
    case 'agile':
      // Ultra-sleek shinobi floor skim
      out.pelvisY = 0.27; out.pelvisRotZ = 1.30; out.torsoRotZ = -0.22; out.headRotZ = -0.56;
      out.rHipZ = 0.28; out.rKneeZ = -0.04; out.lHipZ = 1.04; out.lKneeZ = -1.56;
      out.lShZ = -1.18; out.lElZ = 0.18; out.rShZ = -1.36; out.rElZ = 0.16;
      break;
    case 'boxer':
      // Tight guard baseball hook slide
      out.pelvisY = 0.31; out.pelvisRotZ = 1.18; out.torsoRotZ = -0.12; out.headRotZ = -0.48;
      out.rHipZ = 0.38; out.rKneeZ = -0.08; out.lHipZ = 0.88; out.lKneeZ = -1.42;
      out.lShZ = 0.56; out.lElZ = 1.48; out.rShZ = -0.82; out.rElZ = 0.86;
      break;
    case 'blademaster':
      // Baseball slide with weapon arm raised safely above deck
      out.pelvisY = 0.30; out.pelvisRotZ = 1.22; out.torsoRotZ = -0.14; out.headRotZ = -0.50;
      out.rHipZ = 0.34; out.rKneeZ = -0.05; out.lHipZ = 0.94; out.lKneeZ = -1.48;
      out.lShZ = -0.92; out.lElZ = 0.32; out.rShZ = 0.28; out.rElZ = 0.96; out.rWristZ = 0.48;
      break;
    case 'titan':
      // Heavy seated bulldozer skid
      out.pelvisY = 0.35; out.pelvisRotZ = 1.04; out.torsoRotZ = -0.08; out.headRotZ = -0.38;
      out.rHipZ = 0.46; out.rKneeZ = -0.14; out.lHipZ = 0.78; out.lKneeZ = -1.22;
      out.lShZ = -0.68; out.lElZ = 0.54; out.rShZ = -0.78; out.rElZ = 0.58;
      break;
    case 'acrobat':
      // Extended martial split-leg sweep slide
      out.pelvisY = 0.29; out.pelvisRotZ = 1.26; out.torsoRotZ = -0.20; out.headRotZ = -0.54;
      out.rHipZ = 0.48; out.rKneeZ = -0.04; out.lHipZ = 0.98; out.lKneeZ = -1.52;
      out.lShZ = -1.04; out.lElZ = 0.24; out.rShZ = 0.64; out.rElZ = 0.42;
      break;
    case 'pictogram':
      out.pelvisY = 0.32; out.pelvisRotZ = 1.18; out.torsoRotZ = -0.14; out.headRotZ = -0.45; out.headY = 0.635;
      out.rHipZ = 0.34; out.rKneeZ = -0.05; out.lHipZ = 0.86; out.lKneeZ = -1.36;
      out.lShZ = -0.92; out.lElZ = 0.14; out.rShZ = -1.16; out.rElZ = 0.14;
      break;
  }
}

function computeDashPose(out: FighterPoseTarget, family: MotionFamily, is2D: boolean, animTime: number): void {
  switch (family) {
    case 'agile':
      // Horizontal ninja flash-step
      out.pelvisY = 0.74; out.pelvisRotZ = -0.18; out.torsoRotZ = -0.84; out.headRotZ = 0.52; out.headX = 0.072;
      out.lShZ = -1.44; out.lElZ = 0.14; out.rShZ = -1.18; out.rElZ = 0.18;
      out.rWristZ = -0.42; out.lWristZ = -0.38;
      out.rHipZ = 1.04; out.rKneeZ = -1.36; out.lHipZ = -1.14; out.lKneeZ = -0.06;
      break;
    case 'boxer':
      // Low weaving Dempsey bob-rush
      out.pelvisY = 0.79; out.pelvisRotZ = -0.10; out.torsoRotZ = -0.58; out.headRotZ = 0.28; out.headX = 0.048;
      out.lShZ = 1.24; out.lElZ = 1.62; out.rShZ = 0.92; out.rElZ = 1.66;
      out.rHipZ = 0.84; out.rKneeZ = -1.18; out.lHipZ = -0.92; out.lKneeZ = -0.14;
      break;
    case 'blademaster':
      // Coiled Iaido hilt-lunge forward
      out.pelvisY = 0.78; out.pelvisRotZ = -0.12; out.torsoRotZ = -0.68; out.torsoRotY = is2D ? 0 : -0.32;
      out.headRotZ = 0.42; out.headX = 0.058;
      out.lShZ = 0.88; out.lElZ = 0.82; out.rShZ = -0.86; out.rElZ = 0.46; out.rWristZ = -0.32;
      out.rHipZ = 0.92; out.rKneeZ = -1.24; out.lHipZ = -0.98; out.lKneeZ = -0.10;
      break;
    case 'titan':
      // Heavy armored shoulder ram charge
      out.pelvisY = 0.82; out.pelvisRotZ = -0.08; out.torsoRotZ = -0.46; out.headRotZ = 0.26; out.headX = 0.042;
      out.lShZ = 0.72; out.lElZ = 1.48; out.rShZ = -0.84; out.rElZ = 0.78;
      out.rHipZ = 0.76; out.rKneeZ = -1.04; out.lHipZ = -0.82; out.lKneeZ = -0.18;
      break;
    case 'acrobat': {
      // Sweeping skate/jet glide with slight carving torso twist
      const glide = Math.sin(animTime * 14) * 0.06;
      out.pelvisY = 0.80; out.pelvisRotZ = -0.14; out.torsoRotZ = -0.72; out.torsoRotY = is2D ? 0 : 0.30;
      out.headRotZ = 0.46; out.headX = 0.06;
      out.lShZ = -1.22 + glide; out.lElZ = 0.34; out.rShZ = 0.82 - glide; out.rElZ = 0.46;
      out.rHipZ = 0.94; out.rKneeZ = -1.26; out.lHipZ = -1.02; out.lKneeZ = -0.12;
      break;
    }
    case 'pictogram':
      out.pelvisY = 0.82; out.pelvisRotZ = -0.10; out.torsoRotZ = -0.62; out.headRotZ = 0.32; out.headY = 0.635;
      out.lShZ = -1.16; out.lElZ = 0.10; out.rShZ = 1.12; out.rElZ = 0.10;
      out.rHipZ = 0.88; out.rKneeZ = -1.10; out.lHipZ = -0.92; out.lKneeZ = -0.08;
      break;
  }
}

function computeBlockPose(out: FighterPoseTarget, family: MotionFamily, animTime: number, is2D: boolean): void {
  const bob = Math.sin(animTime * 9) * 0.018;
  switch (family) {
    case 'agile':
      // Compact low cross-wrist ninja X-guard
      out.pelvisY = 0.78; out.torsoRotZ = -0.12; out.headRotZ = 0.06;
      out.lShZ = 1.46; out.lElZ = 1.24; out.rShZ = 1.04; out.rElZ = 1.32;
      out.rWristZ = 0.64; out.lWristZ = 0.58;
      out.lHipZ = -0.44; out.lKneeZ = -0.34; out.rHipZ = 0.48; out.rKneeZ = -0.38;
      break;
    case 'boxer':
      // Classic peekaboo double-glove fortress with tight chin tuck & rhythmic guard bob
      out.pelvisY = 0.83 + bob; out.torsoRotZ = -0.08; out.headRotZ = -0.12;
      out.lShZ = 1.34; out.lElZ = 1.68; out.rShZ = 1.16; out.rElZ = 1.72;
      out.rWristZ = 0.72; out.lWristZ = 0.62;
      out.lHipZ = -0.34; out.lKneeZ = -0.22; out.rHipZ = 0.36; out.rKneeZ = -0.24;
      break;
    case 'blademaster':
      // High angled sword/weapon parry wall braced across front shoulder
      out.pelvisY = 0.84; out.torsoRotZ = 0.12; out.torsoRotY = is2D ? 0 : -0.22; out.headRotZ = -0.04;
      out.lShZ = 1.28; out.lElZ = 0.96; out.rShZ = 1.56; out.rElZ = 0.98;
      out.rWristZ = 1.12; out.lWristZ = 0.42;
      out.lHipZ = -0.36; out.lKneeZ = -0.20; out.rHipZ = 0.38; out.rKneeZ = -0.26;
      break;
    case 'titan':
      // Wide unyielding fortress stance — planted boots & overlapping armored forearms
      out.pelvisY = 0.81; out.torsoRotZ = 0.08; out.headRotZ = -0.06;
      out.lShZ = 1.18; out.lElZ = 1.34; out.rShZ = 1.08; out.rElZ = 1.38;
      out.rWristZ = 0.48; out.lWristZ = 0.48;
      out.lHipZ = -0.46; out.lKneeZ = -0.28; out.rHipZ = 0.48; out.rKneeZ = -0.30;
      break;
    case 'acrobat':
      // High crane wing guard with off-hand poised for instant counter
      out.pelvisY = 0.85 + bob * 0.6; out.torsoRotZ = 0.10; out.torsoRotY = is2D ? 0 : 0.20; out.headRotZ = -0.02;
      out.lShZ = 1.66; out.lElZ = 0.92; out.rShZ = 0.84; out.rElZ = 1.44;
      out.rWristZ = 0.78; out.lWristZ = 0.36;
      out.lHipZ = -0.30; out.rHipZ = 0.34; out.rKneeZ = -0.24;
      break;
    case 'pictogram':
      out.pelvisY = 0.86; out.torsoRotZ = 0.06; out.headRotZ = 0; out.headY = 0.635;
      out.lShZ = 1.36; out.lElZ = 1.14; out.rShZ = 1.24; out.rElZ = 1.14;
      out.lHipZ = -0.30; out.rHipZ = 0.30; out.rKneeZ = -0.18;
      break;
  }
}

function computeParryPose(out: FighterPoseTarget, s: FighterState, family: MotionFamily, is2D: boolean): void {
  const parrySnap = easeOutBack(Math.min(1, s.stateFrame / 6), 1.3);
  switch (family) {
    case 'agile':
      out.pelvisY = 0.88; out.torsoRotZ = -0.26 * parrySnap; out.headRotZ = 0.16; out.headX = 0.036;
      out.lShZ = 2.18 * parrySnap; out.lElZ = 0.14; out.rShZ = -0.68 * parrySnap; out.rElZ = 0.42;
      out.lHipZ = -0.48; out.rHipZ = 0.54; out.rKneeZ = -0.28;
      break;
    case 'boxer':
      out.pelvisY = 0.86; out.torsoRotZ = -0.16 * parrySnap; out.torsoRotY = is2D ? 0 : 0.32 * parrySnap;
      out.headRotZ = 0.12; out.headX = 0.028;
      out.lShZ = 1.88 * parrySnap; out.lElZ = 0.42; out.rShZ = 1.32 * parrySnap; out.rElZ = 1.22;
      out.lHipZ = -0.42; out.rHipZ = 0.46; out.rKneeZ = -0.24;
      break;
    case 'blademaster':
      out.pelvisY = 0.87; out.torsoRotZ = 0.18 * parrySnap; out.torsoRotY = is2D ? 0 : -0.36 * parrySnap;
      out.headRotZ = 0.10; out.headX = 0.02;
      out.rShZ = 2.46 * parrySnap; out.rElZ = 0.18; out.rWristZ = 1.08;
      out.lShZ = 0.92 * parrySnap; out.lElZ = 0.78;
      out.lHipZ = -0.46; out.rHipZ = 0.48; out.rKneeZ = -0.26;
      break;
    case 'titan':
      out.pelvisY = 0.85; out.torsoRotZ = -0.14 * parrySnap; out.headRotZ = 0.10;
      out.lShZ = 1.64 * parrySnap; out.lElZ = 0.48; out.rShZ = 1.64 * parrySnap; out.rElZ = 0.48;
      out.lHipZ = -0.52; out.rHipZ = 0.52; out.lKneeZ = -0.28; out.rKneeZ = -0.28;
      break;
    case 'acrobat':
      out.pelvisY = 0.89; out.torsoRotZ = -0.22 * parrySnap; out.torsoRotY = is2D ? 0 : 0.38 * parrySnap;
      out.headRotZ = 0.16; out.headX = 0.032;
      out.lShZ = 2.04 * parrySnap; out.lElZ = 0.16; out.rShZ = 1.48 * parrySnap; out.rElZ = 0.36;
      out.lHipZ = -0.44; out.rHipZ = 0.48; out.rKneeZ = -0.22;
      break;
    case 'pictogram':
      out.pelvisY = 0.88; out.torsoRotZ = -0.16 * parrySnap; out.headRotZ = 0.08; out.headY = 0.635;
      out.lShZ = 1.92 * parrySnap; out.lElZ = 0.12; out.rShZ = 1.44 * parrySnap; out.rElZ = 0.24;
      out.lHipZ = -0.38; out.rHipZ = 0.42; out.rKneeZ = -0.18;
      break;
  }
}

function computeHitstunPose(out: FighterPoseTarget, s: FighterState, family: MotionFamily, is2D: boolean): void {
  const whipRatio = Math.max(0, 1 - s.stateFrame / 11);
  const whipCurve = Math.pow(whipRatio, 1.45);
  const snapBounce = Math.sin(whipRatio * Math.PI) * 0.22;
  out.pelvisX = -0.18 * whipCurve;

  switch (family) {
    case 'boxer': {
      // Preserves dynamic whiplash recoil curve cleanly
      out.pelvisY = 0.82 - whipCurve * 0.08 + snapBounce * 0.04;
      out.torsoRotZ = 0.12 + whipCurve * 0.52;
      out.headRotZ = 0.08 + whipCurve * 0.56;
      out.headX = -0.065 * whipCurve;
      out.lShZ = -0.32 - whipCurve * 0.95;
      out.lElZ = 0.42 + whipCurve * 0.55;
      out.rShZ = -0.25 - whipCurve * 0.88;
      out.rElZ = 0.48 + whipCurve * 0.58;
      out.lHipZ = -0.12 + whipCurve * 0.58;
      out.lKneeZ = -0.18 - whipCurve * 0.72;
      out.rHipZ = 0.16 - whipCurve * 0.54;
      out.rKneeZ = -0.14 - whipCurve * 0.24;
      out.lAnkleZ = -(out.lHipZ + out.lKneeZ) + whipCurve * 0.32;
      out.rAnkleZ = -(out.rHipZ + out.rKneeZ) - whipCurve * 0.28;
      break;
    }
    case 'agile': {
      // Sharp acrobatic back-bend buckle with nimble spring-back
      out.pelvisY = 0.80 - whipCurve * 0.10 + snapBounce * 0.06;
      out.torsoRotZ = 0.10 + whipCurve * 0.64;
      out.headRotZ = 0.06 + whipCurve * 0.62;
      out.headX = -0.072 * whipCurve;
      out.lShZ = -0.44 - whipCurve * 1.12;
      out.lElZ = 0.28 + whipCurve * 0.42;
      out.rShZ = -0.36 - whipCurve * 1.04;
      out.rElZ = 0.32 + whipCurve * 0.46;
      out.lHipZ = -0.18 + whipCurve * 0.68;
      out.lKneeZ = -0.24 - whipCurve * 0.86;
      out.rHipZ = 0.22 - whipCurve * 0.58;
      out.rKneeZ = -0.18 - whipCurve * 0.32;
      out.lAnkleZ = -(out.lHipZ + out.lKneeZ) + whipCurve * 0.36;
      out.rAnkleZ = -(out.rHipZ + out.rKneeZ) - whipCurve * 0.30;
      break;
    }
    case 'blademaster': {
      // Guarded sword-shoulder stagger keeping weapon raised while stumbling back
      out.pelvisY = 0.83 - whipCurve * 0.06 + snapBounce * 0.03;
      out.torsoRotZ = 0.08 + whipCurve * 0.44;
      out.torsoRotY = is2D ? 0 : -0.26 * whipCurve;
      out.headRotZ = 0.06 + whipCurve * 0.48;
      out.headX = -0.052 * whipCurve;
      out.lShZ = 0.48 - whipCurve * 0.92;
      out.lElZ = 0.64 + whipCurve * 0.48;
      out.rShZ = 0.72 - whipCurve * 0.64;
      out.rElZ = 0.92 + whipCurve * 0.32;
      out.rWristZ = 0.42;
      out.lHipZ = -0.20 + whipCurve * 0.48;
      out.lKneeZ = -0.16 - whipCurve * 0.58;
      out.rHipZ = 0.22 - whipCurve * 0.46;
      out.rKneeZ = -0.18 - whipCurve * 0.24;
      break;
    }
    case 'titan': {
      // Heavy grounded shock-absorption brace — stubborn spine, wider stance
      out.pelvisY = 0.84 - whipCurve * 0.05 + snapBounce * 0.02;
      out.torsoRotZ = 0.06 + whipCurve * 0.34;
      out.headRotZ = 0.04 + whipCurve * 0.36;
      out.headX = -0.038 * whipCurve;
      out.lShZ = -0.14 - whipCurve * 0.68;
      out.lElZ = 0.68 + whipCurve * 0.44;
      out.rShZ = -0.10 - whipCurve * 0.62;
      out.rElZ = 0.74 + whipCurve * 0.44;
      out.lHipZ = -0.24 + whipCurve * 0.36;
      out.lKneeZ = -0.18 - whipCurve * 0.42;
      out.rHipZ = 0.26 - whipCurve * 0.36;
      out.rKneeZ = -0.16 - whipCurve * 0.22;
      break;
    }
    case 'acrobat': {
      // Twisting elastic recoil with flailing high arm
      out.pelvisY = 0.83 - whipCurve * 0.08 + snapBounce * 0.05;
      out.torsoRotZ = 0.10 + whipCurve * 0.50;
      out.torsoRotY = is2D ? 0 : 0.34 * whipCurve;
      out.headRotZ = 0.08 + whipCurve * 0.52;
      out.headX = -0.058 * whipCurve;
      out.lShZ = 0.32 - whipCurve * 1.18;
      out.lElZ = 0.36 + whipCurve * 0.48;
      out.rShZ = -0.22 - whipCurve * 0.84;
      out.rElZ = 0.44 + whipCurve * 0.52;
      out.lHipZ = -0.14 + whipCurve * 0.54;
      out.lKneeZ = -0.16 - whipCurve * 0.68;
      out.rHipZ = 0.18 - whipCurve * 0.48;
      out.rKneeZ = -0.14 - whipCurve * 0.26;
      break;
    }
    case 'pictogram': {
      // Crisp signage tilt-back snap
      out.pelvisY = 0.86 - whipCurve * 0.06;
      out.torsoRotZ = 0.08 + whipCurve * 0.46;
      out.headRotZ = 0.04 + whipCurve * 0.42;
      out.headY = 0.635;
      out.headX = -0.045 * whipCurve;
      out.lShZ = -0.28 - whipCurve * 0.82; out.lElZ = 0.22;
      out.rShZ = -0.22 - whipCurve * 0.78; out.rElZ = 0.22;
      out.lHipZ = -0.16 + whipCurve * 0.42; out.lKneeZ = -0.12 - whipCurve * 0.46;
      out.rHipZ = 0.16 - whipCurve * 0.38; out.rKneeZ = -0.12;
      break;
    }
  }
}

function computeClashPose(out: FighterPoseTarget, family: MotionFamily, animTime: number, is2D: boolean): void {
  const tremor = Math.sin(animTime * 42) * 0.03;
  switch (family) {
    case 'agile':
      out.pelvisY = 0.80; out.torsoRotZ = 0.56 + tremor; out.headRotZ = 0.32;
      out.rShZ = 1.66; out.rElZ = 0.34; out.lShZ = -1.24; out.lElZ = 0.28;
      out.lHipZ = -0.54; out.lKneeZ = -0.44; out.rHipZ = 0.52; out.rKneeZ = -0.32;
      break;
    case 'boxer':
      out.pelvisY = 0.83; out.torsoRotZ = 0.44 + tremor; out.headRotZ = 0.20;
      out.rShZ = 1.48; out.rElZ = 1.12; out.lShZ = 1.14; out.lElZ = 1.46;
      out.lHipZ = -0.42; out.lKneeZ = -0.26; out.rHipZ = 0.42; out.rKneeZ = -0.22;
      break;
    case 'blademaster':
      out.pelvisY = 0.84; out.torsoRotZ = 0.38 + tremor; out.torsoRotY = is2D ? 0 : -0.28; out.headRotZ = 0.22;
      out.rShZ = 1.78; out.rElZ = 0.64; out.rWristZ = 0.68; out.lShZ = 1.24; out.lElZ = 0.84;
      out.lHipZ = -0.48; out.lKneeZ = -0.28; out.rHipZ = 0.44; out.rKneeZ = -0.24;
      break;
    case 'titan':
      out.pelvisY = 0.85; out.torsoRotZ = 0.28 + tremor * 0.6; out.headRotZ = 0.14;
      out.rShZ = 1.36; out.rElZ = 0.72; out.lShZ = 1.28; out.lElZ = 0.78;
      out.lHipZ = -0.52; out.lKneeZ = -0.32; out.rHipZ = 0.48; out.rKneeZ = -0.28;
      break;
    case 'acrobat':
      out.pelvisY = 0.84; out.torsoRotZ = 0.52 + tremor; out.torsoRotY = is2D ? 0 : 0.30; out.headRotZ = 0.28;
      out.rShZ = 1.54; out.rElZ = 0.38; out.lShZ = -1.12; out.lElZ = 0.34;
      out.lHipZ = -0.46; out.rHipZ = 0.44; out.rKneeZ = -0.28;
      break;
    case 'pictogram':
      out.pelvisY = 0.86; out.torsoRotZ = 0.44; out.headRotZ = 0.22; out.headY = 0.635;
      out.rShZ = 1.52; out.lShZ = -1.04; out.lHipZ = -0.44; out.rHipZ = 0.42;
      break;
  }
}

function computeKnockdownPose(out: FighterPoseTarget, s: FighterState, family: MotionFamily): void {
  const bounceLift = s.stateFrame < 6 ? Math.sin((s.stateFrame / 6) * Math.PI) * 0.12 : 0;
  switch (family) {
    case 'titan':
      // Heavy grounded thud, minimal bounce, wide arms
      out.pelvisY = 0.18 + bounceLift * 0.45;
      out.pelvisRotZ = -Math.PI * 0.48 + bounceLift * 0.2;
      out.torsoRotZ = 0.02; out.headRotZ = 0.06;
      out.lShZ = 0.42; out.lElZ = 0.36; out.rShZ = -0.44; out.rElZ = 0.34;
      out.lHipZ = 0.12; out.lKneeZ = -0.14; out.rHipZ = -0.10; out.rKneeZ = -0.12;
      out.lAnkleZ = 1.44; out.rAnkleZ = 1.44;
      break;
    case 'agile':
      // Rolled shinobi breakfall
      out.pelvisY = 0.19 + bounceLift * 0.9;
      out.pelvisRotZ = -Math.PI * 0.46 + bounceLift * 0.55;
      out.torsoRotZ = 0.18; out.headRotZ = 0.24;
      out.lShZ = -0.34; out.lElZ = 0.92; out.rShZ = 0.46; out.rElZ = 0.78;
      out.lHipZ = 0.38; out.lKneeZ = -0.78; out.rHipZ = 0.12; out.rKneeZ = -0.34;
      out.lAnkleZ = 1.24; out.rAnkleZ = 1.38;
      break;
    case 'blademaster':
      // Sprawled side-drop keeping weapon arm clear
      out.pelvisY = 0.16 + bounceLift;
      out.pelvisRotZ = -Math.PI * 0.49 + bounceLift * 0.42;
      out.torsoRotZ = 0.06; out.headRotZ = 0.12;
      out.lShZ = 0.24; out.lElZ = 0.42; out.rShZ = -0.48; out.rElZ = 0.36; out.rWristZ = 0.28;
      out.lHipZ = 0.14; out.lKneeZ = -0.22; out.rHipZ = -0.10; out.rKneeZ = -0.10;
      out.lAnkleZ = 1.48; out.rAnkleZ = 1.48;
      break;
    case 'boxer':
      out.pelvisY = 0.17 + bounceLift * 0.85;
      out.pelvisRotZ = -Math.PI * 0.48 + bounceLift * 0.45;
      out.torsoRotZ = 0.08; out.headRotZ = 0.14;
      out.lShZ = 0.58; out.lElZ = 1.12; out.rShZ = 0.26; out.rElZ = 1.04;
      out.lHipZ = 0.16; out.lKneeZ = -0.34; out.rHipZ = -0.08; out.rKneeZ = -0.12;
      out.lAnkleZ = 1.42; out.rAnkleZ = 1.46;
      break;
    case 'acrobat':
      out.pelvisY = 0.16 + bounceLift * 1.15;
      out.pelvisRotZ = -Math.PI * 0.49 + bounceLift * 0.48;
      out.torsoRotZ = 0.04; out.headRotZ = 0.10;
      out.lShZ = 0.22; out.lElZ = 0.28; out.rShZ = -0.26; out.rElZ = 0.22;
      out.lHipZ = 0.08; out.lKneeZ = -0.10; out.rHipZ = -0.08; out.rKneeZ = -0.08;
      out.lAnkleZ = 1.48; out.rAnkleZ = 1.48;
      break;
    case 'pictogram':
      out.pelvisY = 0.16; out.pelvisRotZ = -Math.PI * 0.5; out.headY = 0.635;
      out.torsoRotZ = 0; out.headRotZ = 0;
      out.lShZ = 0.12; out.lElZ = 0.08; out.rShZ = -0.12; out.rElZ = 0.08;
      out.lHipZ = 0.06; out.lKneeZ = -0.06; out.rHipZ = -0.06; out.rKneeZ = -0.06;
      out.lAnkleZ = 1.5; out.rAnkleZ = 1.5;
      break;
  }
}

function computeGetupPose(out: FighterPoseTarget, s: FighterState, family: MotionFamily, is2D: boolean): void {
  const k = easeOutCubic(Math.min(1, s.stateFrame / 14));
  const tuck = Math.sin(k * Math.PI);

  switch (family) {
    case 'acrobat':
      // Classic athletic martial-arts kip-up handspring recovery
      out.pelvisRotZ = -Math.PI * 0.49 * (1 - k);
      out.pelvisY = 0.18 + k * 0.72 + tuck * 0.14;
      out.torsoRotZ = -0.46 * (1 - k) - tuck * 0.22;
      out.headRotZ = tuck * 0.28;
      out.lHipZ = tuck * 0.94 + (1 - k) * 0.08; out.lKneeZ = -tuck * 1.35;
      out.rHipZ = -tuck * 0.38 - (1 - k) * 0.08; out.rKneeZ = -tuck * 0.68;
      out.lShZ = tuck * 1.25; out.lElZ = tuck * 0.85;
      out.rShZ = -tuck * 0.72; out.rElZ = tuck * 0.75;
      out.lAnkleZ = tuck * 0.45; out.rAnkleZ = tuck * 0.45;
      break;
    case 'agile':
      // Snap back-spring directly into crouched ninja guard
      out.pelvisRotZ = -Math.PI * 0.48 * (1 - Math.min(1, k * 1.15));
      out.pelvisY = 0.20 + k * 0.62 + tuck * 0.18;
      out.torsoRotZ = -0.34 * k - tuck * 0.24;
      out.headRotZ = 0.22 * k + tuck * 0.16;
      out.lHipZ = tuck * 1.06 + (1 - k) * 0.22; out.lKneeZ = -tuck * 1.48 - k * 0.28;
      out.rHipZ = -tuck * 0.44 + k * 0.36; out.rKneeZ = -tuck * 0.82 - k * 0.24;
      out.lShZ = -tuck * 0.88 + k * 0.84; out.lElZ = 0.62;
      out.rShZ = tuck * 1.12 - k * 0.68; out.rElZ = 0.56;
      break;
    case 'blademaster':
      // Tactical one-knee brace rising cleanly with sword/weapon aloft
      out.pelvisRotZ = -Math.PI * 0.48 * (1 - k);
      out.pelvisY = 0.20 + k * 0.66 + tuck * 0.04;
      out.torsoRotZ = -0.28 * (1 - k) - tuck * 0.14;
      out.torsoRotY = is2D ? 0 : -0.24 * tuck;
      out.headRotZ = 0.12 * k;
      out.lHipZ = tuck * 0.86; out.lKneeZ = -tuck * 1.24 - (1 - k) * 0.2;
      out.rHipZ = -tuck * 0.46; out.rKneeZ = -tuck * 0.62;
      out.lShZ = tuck * 1.18 + k * 0.64; out.lElZ = 0.68;
      out.rShZ = -0.32 * (1 - k) + k * 0.58; out.rElZ = 0.88; out.rWristZ = 0.42;
      break;
    case 'titan':
      // Heavy two-hand bulldozer push-up into wide stance
      out.pelvisRotZ = -Math.PI * 0.48 * (1 - k);
      out.pelvisY = 0.20 + k * 0.66;
      out.torsoRotZ = -0.38 * tuck - 0.08 * k;
      out.headRotZ = 0.10 * k;
      out.lHipZ = tuck * 0.56 - k * 0.34; out.lKneeZ = -tuck * 0.88 - k * 0.22;
      out.rHipZ = -tuck * 0.42 + k * 0.36; out.rKneeZ = -tuck * 0.54 - k * 0.22;
      out.lShZ = tuck * 1.48 + k * 0.42; out.lElZ = 0.72;
      out.rShZ = tuck * 1.38 + k * 0.48; out.rElZ = 0.78;
      break;
    case 'boxer':
      // Smooth bob-and-weave roll-up rising with tight chin-guard fists
      out.pelvisRotZ = -Math.PI * 0.48 * (1 - k);
      out.pelvisY = 0.18 + k * 0.68 + tuck * 0.09;
      out.torsoRotZ = -0.34 * (1 - k) - tuck * 0.18;
      out.headRotZ = -0.06 * k;
      out.lHipZ = tuck * 0.84; out.lKneeZ = -tuck * 1.18;
      out.rHipZ = -tuck * 0.34; out.rKneeZ = -tuck * 0.62;
      out.lShZ = tuck * 0.92 + k * 1.18; out.lElZ = 1.46;
      out.rShZ = tuck * 0.64 + k * 0.86; out.rElZ = 1.52;
      break;
    case 'pictogram':
      // Crisp signage stepped standup
      out.pelvisRotZ = -Math.PI * 0.5 * (1 - k);
      out.pelvisY = 0.18 + k * 0.72;
      out.headY = 0.635;
      out.torsoRotZ = -0.18 * tuck; out.headRotZ = 0.08 * tuck;
      out.lHipZ = tuck * 0.62; out.lKneeZ = -tuck * 0.88;
      out.rHipZ = -tuck * 0.28; out.rKneeZ = -tuck * 0.42;
      out.lShZ = tuck * 0.88; out.lElZ = 0.22;
      out.rShZ = -tuck * 0.44; out.rElZ = 0.22;
      break;
  }
}
