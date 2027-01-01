import { CombatState, FighterArchetype, MoveFrameData } from './types';

export const FIXED_DT = 1 / 60;
export const MAX_ROUND_FRAMES = 60 * 99;
export const INPUT_BUFFER_FRAMES = 10;
export const COYOTE_FRAMES = 7;
export const PARRY_WINDOW_FRAMES = 8;

type MoveTable = Partial<Record<CombatState, MoveFrameData>>;

// Fair, tactical combat balance: weaker individual hits (~30% lower than before) so duels
// reward combos, parries, spacing, and ring-out setups instead of 4-hit deletions.
export const BRAWLER_MOVES: MoveTable = {
  light1: {
    name: 'Solar Jab', startup: 4, active: 4, recovery: 7, damage: 4, chipDamage: 1,
    hitstun: 16, blockstun: 8, hitstop: 3, knockbackX: 4.2, knockbackY: 1.5,
    hitboxW: 0.92, hitboxH: 0.72, hitboxOffsetX: 0.8, hitboxOffsetY: 1.24,
    forwardStepX: 2.8, forwardStepY: 0, meterGain: 6, meterCost: 0, triggersRagdoll: false,
    smearStyle: 'none', cancelInto: ['light2', 'heavy', 'special', 'dash', 'jump'],
  },
  light2: {
    name: 'Hook Cross', startup: 5, active: 4, recovery: 9, damage: 6, chipDamage: 1,
    hitstun: 19, blockstun: 10, hitstop: 4, knockbackX: 5.8, knockbackY: 2.2,
    hitboxW: 1.08, hitboxH: 0.84, hitboxOffsetX: 0.86, hitboxOffsetY: 1.2,
    forwardStepX: 3.4, forwardStepY: 0, meterGain: 8, meterCost: 0, triggersRagdoll: false,
    smearStyle: 'none', cancelInto: ['light3', 'heavy', 'special', 'dash'],
  },
  light3: {
    name: 'Rising Uppercut', startup: 7, active: 5, recovery: 12, damage: 8, chipDamage: 2,
    hitstun: 25, blockstun: 12, hitstop: 6, knockbackX: 8.2, knockbackY: 6.8,
    hitboxW: 1.2, hitboxH: 1.42, hitboxOffsetX: 0.9, hitboxOffsetY: 1.34,
    forwardStepX: 4.2, forwardStepY: 4.2, meterGain: 11, meterCost: 0, triggersRagdoll: true,
    smearStyle: 'upper', cancelInto: ['special', 'finisher', 'jump', 'dash'],
  },
  heavy: {
    name: 'Solar Kick', startup: 10, active: 5, recovery: 14, damage: 10, chipDamage: 3,
    hitstun: 26, blockstun: 13, hitstop: 7, knockbackX: 10.6, knockbackY: 5.6,
    hitboxW: 1.3, hitboxH: 1.04, hitboxOffsetX: 0.96, hitboxOffsetY: 1.18,
    forwardStepX: 4.4, forwardStepY: 0, meterGain: 13, meterCost: 0, triggersRagdoll: true,
    smearStyle: 'punch', cancelInto: ['special', 'finisher', 'dash'],
  },
  airAttack: {
    name: 'Air Knee Smash', startup: 5, active: 6, recovery: 8, damage: 6, chipDamage: 1,
    hitstun: 18, blockstun: 9, hitstop: 4, knockbackX: 7.4, knockbackY: 3.2,
    hitboxW: 1.16, hitboxH: 1.14, hitboxOffsetX: 0.78, hitboxOffsetY: 0.86,
    forwardStepX: 2.2, forwardStepY: 1.0, meterGain: 8, meterCost: 0, triggersRagdoll: false,
    smearStyle: 'none', cancelInto: ['special', 'jump', 'dash'],
  },
  grab: {
    name: 'Shoulder Grab', startup: 5, active: 4, recovery: 13, damage: 3, chipDamage: 0,
    hitstun: 14, blockstun: 0, hitstop: 4, knockbackX: 2, knockbackY: 0,
    hitboxW: 0.94, hitboxH: 1.12, hitboxOffsetX: 0.74, hitboxOffsetY: 1.14,
    forwardStepX: 2.6, forwardStepY: 0, meterGain: 6, meterCost: 0, triggersRagdoll: false,
    smearStyle: 'none', cancelInto: ['throw'],
  },
  throw: {
    name: 'Power Toss', startup: 5, active: 6, recovery: 12, damage: 9, chipDamage: 0,
    hitstun: 26, blockstun: 0, hitstop: 6, knockbackX: 13.5, knockbackY: 6.8,
    hitboxW: 0, hitboxH: 0, hitboxOffsetX: 0, hitboxOffsetY: 0,
    forwardStepX: 0, forwardStepY: 0, meterGain: 10, meterCost: 0, triggersRagdoll: true,
    smearStyle: 'burst', cancelInto: [],
  },
  special: {
    name: 'Meteor Slam', startup: 7, active: 6, recovery: 13, damage: 11, chipDamage: 3,
    hitstun: 26, blockstun: 13, hitstop: 7, knockbackX: 11.2, knockbackY: 6.8,
    hitboxW: 1.75, hitboxH: 1.38, hitboxOffsetX: 1.0, hitboxOffsetY: 1.1,
    forwardStepX: 7.0, forwardStepY: 3.4, meterGain: 0, meterCost: 25, triggersRagdoll: true,
    smearStyle: 'burst', cancelInto: ['finisher'],
  },
  finisher: {
    name: 'Vector Overdrive', startup: 9, active: 8, recovery: 16, damage: 19, chipDamage: 5,
    hitstun: 34, blockstun: 16, hitstop: 10, knockbackX: 14.2, knockbackY: 8.6,
    hitboxW: 2.3, hitboxH: 1.78, hitboxOffsetX: 1.18, hitboxOffsetY: 1.25,
    forwardStepX: 8.4, forwardStepY: 2.0, meterGain: 0, meterCost: 50, triggersRagdoll: true,
    smearStyle: 'burst', cancelInto: [],
  },
};

export const STORMBLADE_MOVES: MoveTable = {
  ...BRAWLER_MOVES,
  light1: {
    ...BRAWLER_MOVES.light1!,
    name: 'Volt Iaido', startup: 4, active: 4, recovery: 6, damage: 4,
    hitboxW: 1.36, hitboxH: 0.92, hitboxOffsetX: 0.98, forwardStepX: 4.0,
    smearStyle: 'slash', cancelInto: ['light2', 'heavy', 'special', 'dash', 'jump'],
  },
  light2: {
    ...BRAWLER_MOVES.light2!,
    name: 'Thunder Cross', startup: 4, active: 4, recovery: 8, damage: 6,
    hitboxW: 1.44, hitboxH: 0.98, hitboxOffsetX: 1.02, forwardStepX: 4.6,
    smearStyle: 'slash', cancelInto: ['light3', 'heavy', 'special', 'dash'],
  },
  light3: {
    ...BRAWLER_MOVES.light3!,
    name: 'Thunder Upper', startup: 6, active: 5, recovery: 11, damage: 9,
    hitboxW: 1.52, hitboxH: 1.65, hitboxOffsetX: 1.02, forwardStepX: 5.0, forwardStepY: 5.0,
    smearStyle: 'lightning', cancelInto: ['special', 'finisher', 'jump', 'dash'],
  },
  heavy: {
    ...BRAWLER_MOVES.heavy!,
    name: 'Thunder Cleave', startup: 9, active: 5, recovery: 12, damage: 11,
    hitboxW: 1.68, hitboxH: 1.24, hitboxOffsetX: 1.14, forwardStepX: 5.4,
    smearStyle: 'lightning',
  },
  airAttack: {
    ...BRAWLER_MOVES.airAttack!,
    name: 'Bolt Crescent', startup: 4, active: 6, recovery: 7, damage: 7,
    hitboxW: 1.38, hitboxH: 1.15, smearStyle: 'lightning',
  },
  special: {
    ...BRAWLER_MOVES.special!,
    name: 'Chain Volt Slash', startup: 7, active: 6, recovery: 12, damage: 10,
    hitboxW: 1.85, hitboxH: 1.5, hitboxOffsetX: 1.25, forwardStepX: 7.0, forwardStepY: 1.5,
    spawnsProjectile: true, smearStyle: 'lightning',
  },
  finisher: {
    ...BRAWLER_MOVES.finisher!,
    name: 'Tempest Flash', startup: 8, active: 8, recovery: 14, damage: 20,
    hitboxW: 2.45, hitboxH: 1.9, forwardStepX: 9.2, smearStyle: 'lightning',
  },
};

export const IRONBOT_MOVES: MoveTable = {
  ...BRAWLER_MOVES,
  light1: {
    ...BRAWLER_MOVES.light1!,
    name: 'Piston Punch', startup: 6, active: 5, recovery: 9, damage: 5,
    knockbackX: 5.4, hitboxW: 1.15, hitboxOffsetX: 0.94, smearStyle: 'none',
  },
  light2: {
    ...BRAWLER_MOVES.light2!,
    name: 'Anvil Crush', startup: 8, active: 5, recovery: 11, damage: 7,
    knockbackX: 7.0, hitboxW: 1.24, hitboxOffsetX: 1.0, smearStyle: 'none',
  },
  light3: {
    ...BRAWLER_MOVES.light3!,
    name: 'Titan Groundbreak', startup: 10, active: 6, recovery: 14, damage: 10,
    knockbackX: 10.6, knockbackY: 7.2, hitboxW: 1.48, hitboxH: 1.35, smearStyle: 'burst',
  },
  heavy: {
    ...BRAWLER_MOVES.heavy!,
    name: 'Hydraulic Hammer', startup: 13, active: 6, recovery: 16, damage: 12,
    knockbackX: 11.8, knockbackY: 6.4, hitboxW: 1.42, hitboxOffsetX: 1.08, smearStyle: 'punch',
  },
  special: {
    ...BRAWLER_MOVES.special!,
    name: 'Titan Shield Surge', startup: 9, active: 8, recovery: 14, damage: 10,
    hitboxW: 2.75, hitboxH: 1.95, hitboxOffsetX: 0.25, hitboxOffsetY: 1.05,
    forwardStepX: 2.2, forwardStepY: 1.5, knockbackX: 12.2, knockbackY: 6.6,
    spawnsProjectile: false, smearStyle: 'lightning',
  },
  finisher: {
    ...BRAWLER_MOVES.finisher!,
    name: 'Omega Core Impact', startup: 11, damage: 22,
    hitboxW: 2.65, hitboxH: 2.0, knockbackX: 14.8, knockbackY: 9.2, smearStyle: 'burst',
  },
};

export const CRIMSON_MOVES: MoveTable = {
  ...BRAWLER_MOVES,
  light1: {
    ...BRAWLER_MOVES.light1!,
    name: 'Snap Thrust', startup: 4, recovery: 6, damage: 4,
    hitboxW: 1.05, hitboxOffsetX: 0.88, forwardStepX: 3.4, smearStyle: 'none',
  },
  light2: {
    ...BRAWLER_MOVES.light2!,
    name: 'Spinning Hook Kick', startup: 5, recovery: 8, damage: 6,
    hitboxW: 1.18, hitboxOffsetX: 0.96, forwardStepX: 4.0, smearStyle: 'none',
  },
  light3: {
    ...BRAWLER_MOVES.light3!,
    name: 'Somersault Flash', startup: 6, recovery: 11, damage: 8,
    hitboxW: 1.32, hitboxOffsetX: 0.96, forwardStepX: 4.6, forwardStepY: 5.0, smearStyle: 'ice',
  },
  heavy: {
    ...BRAWLER_MOVES.heavy!,
    name: 'Frost Crescent Kick', startup: 9, recovery: 12, damage: 10,
    hitboxW: 1.32, hitboxOffsetX: 1.04, forwardStepX: 5.2, smearStyle: 'ice',
  },
  special: {
    ...BRAWLER_MOVES.special!,
    name: 'Frost Dive Kick', startup: 6, recovery: 11, damage: 10,
    hitboxW: 1.85, hitboxH: 1.45, forwardStepX: 8.4, forwardStepY: 2.8, smearStyle: 'ice',
  },
  finisher: {
    ...BRAWLER_MOVES.finisher!,
    name: 'Blizzard Tornado', startup: 8, damage: 19, forwardStepX: 9.0, smearStyle: 'ice',
  },
};

export const INK_MOVES: MoveTable = {
  ...BRAWLER_MOVES,
  light1: {
    ...BRAWLER_MOVES.light1!,
    name: 'Brush Whip', startup: 3, recovery: 6, damage: 4,
    hitboxW: 1.15, hitboxOffsetX: 0.94, forwardStepX: 3.2, smearStyle: 'slash',
  },
  light2: {
    ...BRAWLER_MOVES.light2!,
    name: 'Quill Cross', startup: 4, recovery: 8, damage: 6,
    hitboxW: 1.24, hitboxOffsetX: 0.98, forwardStepX: 3.8, smearStyle: 'slash',
  },
  light3: {
    ...BRAWLER_MOVES.light3!,
    name: 'Ink Tornado', startup: 6, recovery: 10, damage: 8,
    hitboxW: 1.38, hitboxOffsetX: 0.98, forwardStepX: 4.2, forwardStepY: 4.6, smearStyle: 'upper',
  },
  heavy: {
    ...BRAWLER_MOVES.heavy!,
    name: 'Canvas Slash', startup: 8, recovery: 12, damage: 10,
    hitboxW: 1.42, hitboxOffsetX: 1.08, forwardStepX: 4.6, smearStyle: 'slash',
  },
  special: {
    ...BRAWLER_MOVES.special!,
    name: 'Energy Bow Shot', startup: 7, active: 5, recovery: 10, damage: 8,
    hitboxW: 1.35, hitboxH: 1.2, hitboxOffsetX: 0.9,
    forwardStepX: 1.6, forwardStepY: 0, spawnsProjectile: true, smearStyle: 'cursor',
  },
  finisher: {
    ...BRAWLER_MOVES.finisher!,
    name: 'Masterpiece Burst', startup: 8, damage: 19, forwardStepX: 8.6, smearStyle: 'burst',
  },
};

export const PICTOGRAM_MOVES: MoveTable = {
  ...BRAWLER_MOVES,
  light1: {
    ...BRAWLER_MOVES.light1!,
    name: 'Sign Poke', startup: 5, recovery: 8, damage: 5,
    hitboxW: 1.05, hitboxOffsetX: 0.9, forwardStepX: 1.8, smearStyle: 'none',
  },
  light2: {
    ...BRAWLER_MOVES.light2!,
    name: 'Traffic Kick', startup: 6, recovery: 10, damage: 6,
    hitboxW: 1.12, hitboxOffsetX: 0.95, forwardStepX: 2.2, smearStyle: 'none',
  },
  light3: {
    ...BRAWLER_MOVES.light3!,
    name: 'Stop Slam', startup: 8, recovery: 12, damage: 9,
    hitboxW: 1.25, hitboxOffsetX: 0.96, forwardStepX: 2.8, forwardStepY: 2.0, smearStyle: 'burst',
  },
  heavy: {
    ...BRAWLER_MOVES.heavy!,
    name: 'Hazard Smash', startup: 11, recovery: 15, damage: 11,
    hitboxW: 1.34, hitboxOffsetX: 1.02, forwardStepX: 3.0, smearStyle: 'punch',
  },
  grab: {
    ...BRAWLER_MOVES.grab!,
    name: 'Sign Freeze Grab', startup: 4, active: 5, recovery: 11,
    hitboxW: 1.12, hitboxH: 1.22, hitboxOffsetX: 0.86, forwardStepX: 3.2,
  },
  special: {
    name: 'Crosswalk Freeze', startup: 8, active: 5, recovery: 14, damage: 7, chipDamage: 2,
    hitstun: 25, blockstun: 12, hitstop: 5, knockbackX: 4.5, knockbackY: 2.0,
    hitboxW: 1.72, hitboxH: 1.5, hitboxOffsetX: 1.16, hitboxOffsetY: 1.15,
    forwardStepX: 1.4, forwardStepY: 0, meterGain: 0, meterCost: 25, triggersRagdoll: false,
    spawnsTrap: true, smearStyle: 'ice', cancelInto: ['finisher'],
  },
  finisher: {
    ...BRAWLER_MOVES.finisher!,
    name: 'Pedestrian Impact', startup: 10, damage: 20, forwardStepX: 6.4, smearStyle: 'burst',
  },
};

export const YELLOW_MOVES: MoveTable = {
  ...BRAWLER_MOVES,
  light1: {
    ...BRAWLER_MOVES.light1!,
    name: 'Mallet Tap', startup: 5, recovery: 8, damage: 5,
    hitboxW: 1.18, hitboxOffsetX: 0.96, forwardStepX: 2.6, smearStyle: 'punch',
  },
  light2: {
    ...BRAWLER_MOVES.light2!,
    name: 'Forge Bash', startup: 6, recovery: 9, damage: 6,
    hitboxW: 1.26, hitboxOffsetX: 1.02, forwardStepX: 3.2, smearStyle: 'punch',
  },
  light3: {
    ...BRAWLER_MOVES.light3!,
    name: 'Spark Crush', startup: 8, recovery: 12, damage: 9,
    hitboxW: 1.38, hitboxOffsetX: 1.05, forwardStepX: 4.0, forwardStepY: 3.8, smearStyle: 'burst',
  },
  heavy: {
    ...BRAWLER_MOVES.heavy!,
    name: 'Giga Hammer', startup: 11, recovery: 14, damage: 12,
    hitboxW: 1.45, hitboxOffsetX: 1.12, forwardStepX: 4.4, smearStyle: 'burst',
  },
  special: {
    ...BRAWLER_MOVES.special!,
    name: 'Anvil Shockwave', startup: 8, active: 5, recovery: 12, damage: 10,
    forwardStepX: 5.2, forwardStepY: 2.0, spawnsProjectile: true, smearStyle: 'lightning',
  },
  finisher: {
    ...BRAWLER_MOVES.finisher!,
    name: 'Forge Titan Crash', startup: 9, damage: 21, forwardStepX: 7.2, smearStyle: 'burst',
  },
};

export const SHADOW_MOVES: MoveTable = {
  ...BRAWLER_MOVES,
  light1: {
    ...BRAWLER_MOVES.light1!,
    name: 'Kunai Flick', startup: 3, active: 4, recovery: 5, damage: 4,
    hitboxW: 1.18, hitboxOffsetX: 0.95, forwardStepX: 4.2, smearStyle: 'slash',
  },
  light2: {
    ...BRAWLER_MOVES.light2!,
    name: 'Shadow Reverse Cut', startup: 4, active: 4, recovery: 6, damage: 6,
    hitboxW: 1.24, hitboxOffsetX: 1.0, forwardStepX: 4.6, smearStyle: 'slash',
  },
  light3: {
    ...BRAWLER_MOVES.light3!,
    name: 'Phantom Kick', startup: 5, active: 5, recovery: 9, damage: 8,
    hitboxW: 1.32, hitboxOffsetX: 0.98, forwardStepX: 5.2, forwardStepY: 4.6, smearStyle: 'sweep',
  },
  heavy: {
    ...BRAWLER_MOVES.heavy!,
    name: 'Double Flip Kick', startup: 8, recovery: 11, damage: 10,
    hitboxW: 1.35, hitboxOffsetX: 1.05, forwardStepX: 5.6, smearStyle: 'slash',
  },
  special: {
    ...BRAWLER_MOVES.special!,
    name: 'Backstab Blink', startup: 5, active: 6, recovery: 10, damage: 10,
    hitboxW: 1.55, hitboxH: 1.38, hitboxOffsetX: 0.85,
    forwardStepX: 4.2, forwardStepY: 0, spawnsProjectile: false, smearStyle: 'slash',
  },
  finisher: {
    ...BRAWLER_MOVES.finisher!,
    name: 'Eclipse Sever', startup: 7, damage: 19, forwardStepX: 9.8, smearStyle: 'slash',
  },
};

export const SUNMONK_MOVES: MoveTable = {
  ...BRAWLER_MOVES,
  light1: {
    ...BRAWLER_MOVES.light1!,
    name: 'Staff Poke', startup: 4, recovery: 6, damage: 4,
    hitboxW: 1.42, hitboxOffsetX: 1.02, forwardStepX: 3.6, smearStyle: 'slash',
  },
  light2: {
    ...BRAWLER_MOVES.light2!,
    name: 'Nimbus Sweep', startup: 5, recovery: 8, damage: 6,
    hitboxW: 1.52, hitboxOffsetX: 1.08, forwardStepX: 4.0, smearStyle: 'sweep',
  },
  light3: {
    ...BRAWLER_MOVES.light3!,
    name: 'Skyward Vault', startup: 6, recovery: 10, damage: 8,
    hitboxW: 1.58, hitboxOffsetX: 1.06, forwardStepX: 4.4, forwardStepY: 5.0, smearStyle: 'upper',
  },
  heavy: {
    ...BRAWLER_MOVES.heavy!,
    name: 'Extend Pillar Slam', startup: 9, recovery: 12, damage: 10,
    hitboxW: 1.84, hitboxOffsetX: 1.24, forwardStepX: 4.6, smearStyle: 'sweep',
  },
  special: {
    ...BRAWLER_MOVES.special!,
    name: 'Cloud Cyclone', startup: 7, active: 6, recovery: 11, damage: 10,
    hitboxW: 1.7, hitboxOffsetX: 1.15, forwardStepX: 5.2, forwardStepY: 2.0,
    spawnsProjectile: true, smearStyle: 'burst',
  },
  finisher: {
    ...BRAWLER_MOVES.finisher!,
    name: 'Gale Staff Tempest', startup: 8, damage: 20, hitboxW: 2.55,
    forwardStepX: 8.4, forwardStepY: 3.0, smearStyle: 'burst',
  },
};

export const KURO_FLASH_MOVES: MoveTable = {
  ...BRAWLER_MOVES,
  light1: {
    ...BRAWLER_MOVES.light1!,
    name: 'Ink Snap Palm', startup: 3, active: 3, recovery: 5, damage: 4,
    hitboxW: 0.96, hitboxOffsetX: 0.84, forwardStepX: 3.6, smearStyle: 'none',
  },
  light2: {
    ...BRAWLER_MOVES.light2!,
    name: 'Twin Spinning Kick', startup: 4, active: 4, recovery: 6, damage: 5,
    hitboxW: 1.12, hitboxOffsetX: 0.94, forwardStepX: 4.2, smearStyle: 'none',
  },
  light3: {
    ...BRAWLER_MOVES.light3!,
    name: 'One-Inch Shock Palm', startup: 5, active: 5, recovery: 10, damage: 8,
    hitboxW: 1.24, hitboxOffsetX: 0.96, forwardStepX: 4.8, forwardStepY: 3.8,
    knockbackX: 10.0, knockbackY: 5.8, smearStyle: 'burst',
  },
  heavy: {
    ...BRAWLER_MOVES.heavy!,
    name: 'Flying Whirlwind Kick', startup: 8, active: 5, recovery: 11, damage: 10,
    hitboxW: 1.32, hitboxOffsetX: 1.04, forwardStepX: 5.4, smearStyle: 'sweep',
  },
  airAttack: {
    ...BRAWLER_MOVES.airAttack!,
    name: 'Dive Bicycle Kick', startup: 4, active: 6, recovery: 7, damage: 7,
    hitboxW: 1.24, forwardStepX: 3.2, smearStyle: 'sweep',
  },
  special: {
    ...BRAWLER_MOVES.special!,
    name: 'Flash Shadow Dash', startup: 5, active: 6, recovery: 10, damage: 10,
    hitboxW: 1.75, hitboxH: 1.38, hitboxOffsetX: 1.05, forwardStepX: 8.6, forwardStepY: 1.4,
    smearStyle: 'burst',
  },
  finisher: {
    ...BRAWLER_MOVES.finisher!,
    name: 'Thousand Frame Rush', startup: 7, active: 8, recovery: 14, damage: 19,
    forwardStepX: 9.2, smearStyle: 'burst',
  },
};

export const PIVOT_LANCE_MOVES: MoveTable = {
  ...BRAWLER_MOVES,
  light1: {
    ...BRAWLER_MOVES.light1!,
    name: 'Vector Spear Poke', startup: 4, active: 4, recovery: 7, damage: 4,
    hitboxW: 1.58, hitboxH: 0.84, hitboxOffsetX: 1.1, forwardStepX: 3.4, smearStyle: 'slash',
  },
  light2: {
    ...BRAWLER_MOVES.light2!,
    name: 'Sweep Shaft', startup: 5, active: 4, recovery: 8, damage: 6,
    hitboxW: 1.64, hitboxH: 0.94, hitboxOffsetX: 1.12, forwardStepX: 4.0, smearStyle: 'sweep',
  },
  light3: {
    ...BRAWLER_MOVES.light3!,
    name: 'Pole-Vault Thrust', startup: 6, active: 5, recovery: 11, damage: 8,
    hitboxW: 1.64, hitboxH: 1.55, hitboxOffsetX: 1.1, forwardStepX: 5.0, forwardStepY: 5.2,
    smearStyle: 'upper',
  },
  heavy: {
    ...BRAWLER_MOVES.heavy!,
    name: 'Halberd Impale', startup: 10, active: 5, recovery: 13, damage: 11,
    hitboxW: 1.84, hitboxH: 1.1, hitboxOffsetX: 1.24, forwardStepX: 5.2, smearStyle: 'slash',
  },
  airAttack: {
    ...BRAWLER_MOVES.airAttack!,
    name: 'Meteor Lance Drop', startup: 5, active: 6, recovery: 8, damage: 7,
    hitboxW: 1.56, hitboxH: 1.22, hitboxOffsetX: 0.95, hitboxOffsetY: 0.86, forwardStepX: 3.0, smearStyle: 'slash',
  },
  special: {
    ...BRAWLER_MOVES.special!,
    name: 'Skewer Tempest', startup: 7, active: 7, recovery: 11, damage: 10,
    hitboxW: 2.1, hitboxH: 1.45, hitboxOffsetX: 1.22, hitboxOffsetY: 0.98, forwardStepX: 8.2, forwardStepY: 4.2,
    smearStyle: 'slash',
  },
  finisher: {
    ...BRAWLER_MOVES.finisher!,
    name: 'Hyper Vector Lance', startup: 8, active: 8, recovery: 15, damage: 20,
    hitboxW: 2.6, hitboxH: 1.75, forwardStepX: 9.6, smearStyle: 'slash',
  },
};

export const PRISM_STRIKER_MOVES: MoveTable = {
  ...BRAWLER_MOVES,
  light1: {
    ...BRAWLER_MOVES.light1!,
    name: 'Prism Knuckle', startup: 4, active: 4, recovery: 6, damage: 4,
    hitboxW: 1.02, hitboxOffsetX: 0.88, forwardStepX: 3.4, smearStyle: 'none',
  },
  light2: {
    ...BRAWLER_MOVES.light2!,
    name: 'Crystal Backfist', startup: 4, active: 4, recovery: 8, damage: 6,
    hitboxW: 1.1, hitboxOffsetX: 0.94, forwardStepX: 4.0, smearStyle: 'punch',
  },
  light3: {
    ...BRAWLER_MOVES.light3!,
    name: 'Refract Launcher', startup: 6, active: 5, recovery: 11, damage: 9,
    hitboxW: 1.28, hitboxH: 1.55, forwardStepX: 4.4, forwardStepY: 5.4,
    knockbackX: 7.2, knockbackY: 7.6, smearStyle: 'upper',
  },
  heavy: {
    ...BRAWLER_MOVES.heavy!,
    name: 'Diamond Buster', startup: 9, active: 5, recovery: 12, damage: 10,
    hitboxW: 1.32, hitboxOffsetX: 1.04, forwardStepX: 4.8, smearStyle: 'burst',
  },
  special: {
    ...BRAWLER_MOVES.special!,
    name: 'Prism Pulse Nova', startup: 7, active: 6, recovery: 11, damage: 10,
    hitboxW: 2.2, hitboxH: 1.65, hitboxOffsetX: 0.65, forwardStepX: 4.4, forwardStepY: 2.8,
    spawnsProjectile: true, smearStyle: 'burst',
  },
  finisher: {
    ...BRAWLER_MOVES.finisher!,
    name: 'Spectrum Shatter', startup: 8, active: 8, recovery: 14, damage: 20,
    hitboxW: 2.45, hitboxH: 1.9, forwardStepX: 8.4, smearStyle: 'burst',
  },
};

// === EXCLUSIVE FINAL BOSS MOVES ===
export const BOSS_PRIME_MOVES: MoveTable = {
  ...BRAWLER_MOVES,
  light1: {
    ...BRAWLER_MOVES.light1!,
    name: 'Apex Greatsword Slash', startup: 6, active: 5, recovery: 8, damage: 5,
    hitboxW: 1.72, hitboxH: 1.08, hitboxOffsetX: 1.18, forwardStepX: 4.0, smearStyle: 'slash',
  },
  light2: {
    ...BRAWLER_MOVES.light2!,
    name: 'Crown Reverse Cleave', startup: 7, active: 5, recovery: 10, damage: 7,
    hitboxW: 1.82, hitboxH: 1.15, hitboxOffsetX: 1.22, forwardStepX: 4.6, smearStyle: 'sweep',
  },
  light3: {
    ...BRAWLER_MOVES.light3!,
    name: 'Oblivion Upper Slash', startup: 8, active: 5, recovery: 13, damage: 9,
    hitboxW: 1.86, hitboxH: 1.75, hitboxOffsetX: 1.22, forwardStepX: 5.0, forwardStepY: 4.8, smearStyle: 'upper',
  },
  heavy: {
    ...BRAWLER_MOVES.heavy!,
    name: 'Sovereign Breaker', startup: 13, active: 6, recovery: 16, damage: 12,
    hitboxW: 2.12, hitboxH: 1.4, hitboxOffsetX: 1.36, forwardStepX: 5.2, smearStyle: 'burst',
  },
  airAttack: {
    ...BRAWLER_MOVES.airAttack!,
    name: 'Meteor Crest Dive', startup: 7, active: 7, recovery: 10, damage: 8,
    hitboxW: 1.76, hitboxH: 1.34, hitboxOffsetX: 1.04, hitboxOffsetY: 0.88, forwardStepX: 3.2, smearStyle: 'slash',
  },
  special: {
    ...BRAWLER_MOVES.special!,
    name: 'Obsidian Shockwave', startup: 10, active: 7, recovery: 14, damage: 11,
    hitboxW: 2.45, hitboxH: 1.7, hitboxOffsetX: 0.9, forwardStepX: 5.4, forwardStepY: 2.0,
    spawnsProjectile: true, smearStyle: 'burst',
  },
  finisher: {
    ...BRAWLER_MOVES.finisher!,
    name: 'Omega Cataclysm', startup: 13, active: 8, recovery: 18, damage: 20,
    hitboxW: 2.8, hitboxH: 2.1, hitboxOffsetX: 1.35, forwardStepX: 8.2, smearStyle: 'burst',
  },
};

export const WIND_CHAKRAM_MOVES: MoveTable = {
  ...BRAWLER_MOVES,
  light1: {
    ...BRAWLER_MOVES.light1!,
    name: 'Chakram Slice', startup: 4, active: 4, recovery: 6, damage: 4,
    hitboxW: 1.36, hitboxH: 0.88, hitboxOffsetX: 0.98, forwardStepX: 3.8, smearStyle: 'slash',
  },
  light2: {
    ...BRAWLER_MOVES.light2!,
    name: 'Gale Spin Cut', startup: 4, active: 5, recovery: 8, damage: 5,
    hitboxW: 1.48, hitboxH: 0.98, hitboxOffsetX: 1.04, forwardStepX: 4.4, smearStyle: 'sweep',
  },
  light3: {
    ...BRAWLER_MOVES.light3!,
    name: 'Rising Ring Arc', startup: 6, active: 5, recovery: 10, damage: 8,
    hitboxW: 1.56, hitboxH: 1.56, hitboxOffsetX: 1.08, forwardStepX: 4.2, forwardStepY: 5.4,
    knockbackX: 7.0, knockbackY: 7.8, smearStyle: 'upper',
  },
  heavy: {
    ...BRAWLER_MOVES.heavy!,
    name: 'Emerald Wheel Cleave', startup: 9, active: 6, recovery: 12, damage: 10,
    hitboxW: 1.66, hitboxH: 1.22, hitboxOffsetX: 1.14, forwardStepX: 5.2, smearStyle: 'slash',
  },
  airAttack: {
    ...BRAWLER_MOVES.airAttack!,
    name: 'Vortex Ring Drop', startup: 5, active: 7, recovery: 8, damage: 7,
    hitboxW: 1.4, hitboxH: 1.25, hitboxOffsetX: 0.95, forwardStepX: 3.2, smearStyle: 'sweep',
  },
  special: {
    ...BRAWLER_MOVES.special!,
    name: 'Boomerang Chakram', startup: 7, active: 6, recovery: 12, damage: 7,
    hitboxW: 1.35, hitboxH: 1.1, hitboxOffsetX: 0.9, forwardStepX: 2.2,
    spawnsProjectile: true, smearStyle: 'slash',
  },
  finisher: {
    ...BRAWLER_MOVES.finisher!,
    name: 'Tempest Ring Storm', startup: 9, active: 8, recovery: 15, damage: 20,
    hitboxW: 2.4, hitboxH: 1.85, hitboxOffsetX: 1.25, forwardStepX: 8.6, smearStyle: 'slash',
  },
};

export const PYRO_FIST_MOVES: MoveTable = {
  ...BRAWLER_MOVES,
  light1: {
    ...BRAWLER_MOVES.light1!,
    name: 'Spark Jab', startup: 4, active: 4, recovery: 6, damage: 4,
    hitboxW: 0.96, hitboxOffsetX: 0.84, forwardStepX: 3.8, smearStyle: 'punch',
  },
  light2: {
    ...BRAWLER_MOVES.light2!,
    name: 'Ember Hook', startup: 5, active: 4, recovery: 8, damage: 6,
    hitboxW: 1.06, hitboxOffsetX: 0.92, forwardStepX: 4.5, smearStyle: 'punch',
  },
  light3: {
    ...BRAWLER_MOVES.light3!,
    name: 'Blaze Dragon Upper', startup: 6, active: 5, recovery: 11, damage: 9,
    hitboxW: 1.22, hitboxH: 1.64, hitboxOffsetX: 0.96, forwardStepX: 4.2, forwardStepY: 6.4,
    knockbackX: 7.4, knockbackY: 8.4, smearStyle: 'upper',
  },
  heavy: {
    ...BRAWLER_MOVES.heavy!,
    name: 'Cinder Haymaker', startup: 10, active: 5, recovery: 13, damage: 11,
    hitboxW: 1.25, hitboxH: 1.15, hitboxOffsetX: 1.0, forwardStepX: 5.4, smearStyle: 'burst',
  },
  airAttack: {
    ...BRAWLER_MOVES.airAttack!,
    name: 'Meteor Dive Fist', startup: 6, active: 7, recovery: 9, damage: 8,
    hitboxW: 1.22, hitboxH: 1.25, hitboxOffsetX: 0.85, forwardStepX: 3.8, smearStyle: 'burst',
  },
  special: {
    ...BRAWLER_MOVES.special!,
    name: 'Ember Wave Burst', startup: 8, active: 6, recovery: 13, damage: 9,
    hitboxW: 1.85, hitboxH: 1.45, hitboxOffsetX: 1.0, forwardStepX: 4.6,
    spawnsProjectile: true, smearStyle: 'burst',
  },
  finisher: {
    ...BRAWLER_MOVES.finisher!,
    name: 'Inferno Supernova', startup: 10, active: 8, recovery: 16, damage: 21,
    hitboxW: 2.35, hitboxH: 1.9, hitboxOffsetX: 1.15, forwardStepX: 8.2, smearStyle: 'burst',
  },
};

export const FROST_AXE_MOVES: MoveTable = {
  ...BRAWLER_MOVES,
  light1: {
    ...BRAWLER_MOVES.light1!,
    name: 'Glacier Axe Chop', startup: 6, active: 5, recovery: 8, damage: 5,
    hitboxW: 1.66, hitboxH: 1.08, hitboxOffsetX: 1.16, forwardStepX: 3.4, smearStyle: 'slash',
  },
  light2: {
    ...BRAWLER_MOVES.light2!,
    name: 'Frost Halberd Sweep', startup: 7, active: 5, recovery: 10, damage: 7,
    hitboxW: 1.8, hitboxH: 1.08, hitboxOffsetX: 1.24, forwardStepX: 4.0, smearStyle: 'sweep',
  },
  light3: {
    ...BRAWLER_MOVES.light3!,
    name: 'Icefang Overhead', startup: 9, active: 5, recovery: 13, damage: 10,
    hitboxW: 1.76, hitboxH: 1.72, hitboxOffsetX: 1.2, forwardStepX: 4.2, forwardStepY: 3.8,
    knockbackX: 8.6, knockbackY: 7.4, smearStyle: 'ice',
  },
  heavy: {
    ...BRAWLER_MOVES.heavy!,
    name: 'Permafrost Cleave', startup: 12, active: 6, recovery: 15, damage: 12,
    hitboxW: 1.98, hitboxH: 1.38, hitboxOffsetX: 1.32, forwardStepX: 4.6, smearStyle: 'ice',
  },
  airAttack: {
    ...BRAWLER_MOVES.airAttack!,
    name: 'Avalanche Axe Drop', startup: 7, active: 7, recovery: 10, damage: 9,
    hitboxW: 1.68, hitboxH: 1.34, hitboxOffsetX: 1.08, hitboxOffsetY: 0.88, forwardStepX: 3.0, smearStyle: 'ice',
  },
  special: {
    ...BRAWLER_MOVES.special!,
    name: 'Glacial Shatter Slam', startup: 10, active: 7, recovery: 14, damage: 11,
    hitboxW: 2.35, hitboxH: 1.55, hitboxOffsetX: 1.18, forwardStepX: 4.8,
    spawnsProjectile: false, smearStyle: 'ice',
  },
  finisher: {
    ...BRAWLER_MOVES.finisher!,
    name: 'Absolute Zero Guillotine', startup: 12, active: 8, recovery: 17, damage: 22,
    hitboxW: 2.6, hitboxH: 1.95, hitboxOffsetX: 1.35, forwardStepX: 7.6, smearStyle: 'ice',
  },
};

export const OPTIC_SCOUT_MOVES: MoveTable = {
  ...BRAWLER_MOVES,
  light1: {
    ...BRAWLER_MOVES.light1!,
    name: 'Vector Precision Jab', startup: 3, active: 4, recovery: 6, damage: 4,
    hitboxW: 1.1, hitboxOffsetX: 0.88, forwardStepX: 3.6, smearStyle: 'none',
  },
  light2: {
    ...BRAWLER_MOVES.light2!,
    name: 'Scan Ridge Strike', startup: 4, active: 4, recovery: 7, damage: 5,
    hitboxW: 1.24, hitboxOffsetX: 0.94, forwardStepX: 4.2, smearStyle: 'punch',
  },
  light3: {
    ...BRAWLER_MOVES.light3!,
    name: 'Axis Snap Kick', startup: 6, active: 5, recovery: 10, damage: 8,
    hitboxW: 1.32, hitboxH: 1.48, hitboxOffsetX: 0.98, forwardStepX: 4.4, forwardStepY: 4.8,
    knockbackX: 7.4, knockbackY: 7.2, smearStyle: 'upper',
  },
  heavy: {
    ...BRAWLER_MOVES.heavy!,
    name: 'Target Lock Thrust', startup: 8, active: 5, recovery: 12, damage: 9,
    hitboxW: 1.48, hitboxH: 1.1, hitboxOffsetX: 1.04, forwardStepX: 5.2, smearStyle: 'cursor',
  },
  airAttack: {
    ...BRAWLER_MOVES.airAttack!,
    name: 'Calibrated Air Heel', startup: 5, active: 6, recovery: 8, damage: 7,
    hitboxW: 1.22, hitboxH: 1.18, hitboxOffsetX: 0.9, forwardStepX: 3.2, smearStyle: 'sweep',
  },
  special: {
    ...BRAWLER_MOVES.special!,
    name: 'Optic Pulse Beam', startup: 7, active: 6, recovery: 12, damage: 8,
    hitboxW: 1.6, hitboxH: 1.2, hitboxOffsetX: 1.0, forwardStepX: 2.6,
    spawnsProjectile: true, smearStyle: 'cursor',
  },
  finisher: {
    ...BRAWLER_MOVES.finisher!,
    name: 'Full-Frame Lockout', startup: 9, active: 8, recovery: 15, damage: 19,
    hitboxW: 2.3, hitboxH: 1.78, hitboxOffsetX: 1.2, forwardStepX: 8.6, smearStyle: 'cursor',
  },
};

export const KUGEL_BAUCH_MOVES: MoveTable = {
  ...BRAWLER_MOVES,
  light1: {
    ...BRAWLER_MOVES.light1!,
    name: 'Bauch-Klatscher', startup: 5, active: 4, recovery: 7, damage: 4,
    hitboxW: 1.1, hitboxH: 0.8, hitboxOffsetX: 0.85, forwardStepX: 2.4, smearStyle: 'none',
  },
  light2: {
    ...BRAWLER_MOVES.light2!,
    name: 'Doppelter Bauchstoß', startup: 6, active: 4, recovery: 9, damage: 6,
    hitboxW: 1.2, hitboxH: 0.85, hitboxOffsetX: 0.9, forwardStepX: 3.0, smearStyle: 'none',
  },
  light3: {
    ...BRAWLER_MOVES.light3!,
    name: 'Bauch-Hebung', startup: 8, active: 5, recovery: 13, damage: 8,
    knockbackX: 8.0, knockbackY: 7.2, hitboxW: 1.3, hitboxH: 1.4, forwardStepX: 3.5, forwardStepY: 4.0, smearStyle: 'upper',
  },
  heavy: {
    ...BRAWLER_MOVES.heavy!,
    name: 'Sumo-Bauchramme', startup: 11, active: 6, recovery: 15, damage: 11,
    knockbackX: 11.2, knockbackY: 5.0, hitboxW: 1.4, hitboxH: 1.1, forwardStepX: 4.8, smearStyle: 'burst',
  },
  airAttack: {
    ...BRAWLER_MOVES.airAttack!,
    name: 'Bauch-Klatscher Luft', startup: 6, active: 6, recovery: 9, damage: 7,
    hitboxW: 1.2, hitboxH: 1.1, smearStyle: 'burst',
  },
  special: {
    ...BRAWLER_MOVES.special!,
    name: 'Bauch-Abpraller', startup: 7, active: 7, recovery: 13, damage: 10,
    hitboxW: 2.1, hitboxH: 1.4, hitboxOffsetX: 0.95, forwardStepX: 7.2, knockbackX: 12.0, knockbackY: 6.5, smearStyle: 'burst',
  },
  finisher: {
    ...BRAWLER_MOVES.finisher!,
    name: 'Mega-Sumo Niedertrampeln', startup: 9, active: 8, recovery: 16, damage: 19,
    hitboxW: 2.4, hitboxH: 1.8, hitboxOffsetX: 1.1, forwardStepX: 8.5, smearStyle: 'burst',
  },
};

export const FLITZER_MOVES: MoveTable = {
  ...BRAWLER_MOVES,
  light1: {
    ...BRAWLER_MOVES.light1!,
    name: 'Sprint-Jab', startup: 3, active: 3, recovery: 5, damage: 3,
    hitboxW: 1.02, hitboxOffsetX: 0.82, forwardStepX: 4.2, smearStyle: 'none',
  },
  light2: {
    ...BRAWLER_MOVES.light2!,
    name: 'Schienbein-Kick', startup: 3, active: 3, recovery: 6, damage: 5,
    hitboxW: 1.14, hitboxOffsetX: 0.88, forwardStepX: 4.6, smearStyle: 'none',
  },
  light3: {
    ...BRAWLER_MOVES.light3!,
    name: 'Tornado-Sprungkick', startup: 5, active: 4, recovery: 9, damage: 8,
    knockbackX: 7.8, knockbackY: 7.4, hitboxW: 1.15, hitboxH: 1.45, forwardStepX: 4.8, forwardStepY: 4.8, smearStyle: 'upper',
  },
  heavy: {
    ...BRAWLER_MOVES.heavy!,
    name: 'Schall-Gleitkick', startup: 7, active: 5, recovery: 10, damage: 9,
    knockbackX: 10.4, knockbackY: 5.2, hitboxW: 1.35, hitboxH: 0.95, forwardStepX: 6.4, smearStyle: 'sweep',
  },
  airAttack: {
    ...BRAWLER_MOVES.airAttack!,
    name: 'Wirbelwind-Sturz', startup: 4, active: 5, recovery: 7, damage: 6,
    hitboxW: 1.1, hitboxH: 1.0, forwardStepX: 3.2, smearStyle: 'sweep',
  },
  special: {
    ...BRAWLER_MOVES.special!,
    name: 'Turbo-Blitzsprint', startup: 5, active: 6, recovery: 10, damage: 9,
    hitboxW: 1.8, hitboxH: 1.2, forwardStepX: 9.2, knockbackX: 10.5, knockbackY: 5.8, smearStyle: 'slash',
  },
  finisher: {
    ...BRAWLER_MOVES.finisher!,
    name: 'Hyperspeed-Schlagserie', startup: 7, active: 8, recovery: 13, damage: 18,
    hitboxW: 2.3, hitboxH: 1.7, forwardStepX: 9.5, smearStyle: 'burst',
  },
};

export const BOXHANDSCHUH_MOVES: MoveTable = {
  ...BRAWLER_MOVES,
  light1: {
    ...BRAWLER_MOVES.light1!,
    name: 'Führhand-Jab', startup: 4, active: 4, recovery: 6, damage: 4,
    hitboxW: 1.0, hitboxOffsetX: 0.88, forwardStepX: 3.2, smearStyle: 'punch',
  },
  light2: {
    ...BRAWLER_MOVES.light2!,
    name: 'Rechte Gerade', startup: 5, active: 4, recovery: 8, damage: 6,
    hitboxW: 1.1, hitboxOffsetX: 0.95, forwardStepX: 3.8, smearStyle: 'punch',
  },
  light3: {
    ...BRAWLER_MOVES.light3!,
    name: 'Korkenzieher-Aufwärtshaken', startup: 6, active: 5, recovery: 11, damage: 9,
    knockbackX: 8.5, knockbackY: 7.5, hitboxW: 1.25, hitboxH: 1.5, forwardStepX: 4.4, forwardStepY: 4.5, smearStyle: 'upper',
  },
  heavy: {
    ...BRAWLER_MOVES.heavy!,
    name: 'Overhand-Keule', startup: 9, active: 5, recovery: 13, damage: 11,
    knockbackX: 11.4, knockbackY: 5.4, hitboxW: 1.35, hitboxH: 1.1, forwardStepX: 4.8, smearStyle: 'punch',
  },
  airAttack: {
    ...BRAWLER_MOVES.airAttack!,
    name: 'Fliegender Haken', startup: 5, active: 5, recovery: 8, damage: 7,
    hitboxW: 1.15, hitboxH: 1.0, forwardStepX: 2.6, smearStyle: 'punch',
  },
  special: {
    ...BRAWLER_MOVES.special!,
    name: 'Heumacher-Sturm', startup: 6, active: 7, recovery: 12, damage: 11,
    hitboxW: 1.9, hitboxH: 1.4, forwardStepX: 7.0, knockbackX: 11.8, knockbackY: 6.4, smearStyle: 'punch',
  },
  finisher: {
    ...BRAWLER_MOVES.finisher!,
    name: 'Meister-KO-Schlag', startup: 8, active: 8, recovery: 15, damage: 20,
    hitboxW: 2.4, hitboxH: 1.8, forwardStepX: 8.8, smearStyle: 'burst',
  },
};

export const SCHLAEGER_MOVES: MoveTable = {
  ...BRAWLER_MOVES,
  light1: {
    ...BRAWLER_MOVES.light1!,
    name: 'Schläger-Stoß', startup: 4, active: 4, recovery: 6, damage: 4,
    hitboxW: 1.2, hitboxOffsetX: 0.95, forwardStepX: 3.4, smearStyle: 'slash',
  },
  light2: {
    ...BRAWLER_MOVES.light2!,
    name: 'Schläger-Seitenschwung', startup: 5, active: 4, recovery: 8, damage: 6,
    hitboxW: 1.3, hitboxOffsetX: 1.05, forwardStepX: 4.0, smearStyle: 'slash',
  },
  light3: {
    ...BRAWLER_MOVES.light3!,
    name: 'Schläger-Himmelsschwung', startup: 7, active: 5, recovery: 11, damage: 9,
    knockbackX: 8.8, knockbackY: 7.8, hitboxW: 1.4, hitboxH: 1.6, forwardStepX: 4.6, forwardStepY: 4.6, smearStyle: 'upper',
  },
  heavy: {
    ...BRAWLER_MOVES.heavy!,
    name: 'Aufgeladener Slugger', startup: 10, active: 5, recovery: 14, damage: 12,
    knockbackX: 12.0, knockbackY: 5.2, hitboxW: 1.5, hitboxH: 1.2, forwardStepX: 5.2, smearStyle: 'burst',
  },
  airAttack: {
    ...BRAWLER_MOVES.airAttack!,
    name: 'Luft-Linientrieb', startup: 5, active: 6, recovery: 8, damage: 7,
    hitboxW: 1.3, hitboxH: 1.15, smearStyle: 'slash',
  },
  special: {
    ...BRAWLER_MOVES.special!,
    name: 'Homerun-Ausholen', startup: 8, active: 6, recovery: 12, damage: 11,
    hitboxW: 1.95, hitboxH: 1.45, forwardStepX: 6.8, knockbackX: 13.0, knockbackY: 6.6, smearStyle: 'burst',
  },
  finisher: {
    ...BRAWLER_MOVES.finisher!,
    name: 'Grand-Slam Homerun', startup: 9, active: 8, recovery: 15, damage: 21,
    hitboxW: 2.5, hitboxH: 1.9, forwardStepX: 9.0, knockbackX: 15.0, knockbackY: 9.0, smearStyle: 'burst',
  },
};

export const CHRONO_TICK_MOVES: MoveTable = {
  ...BRAWLER_MOVES,
  light1: {
    ...BRAWLER_MOVES.light1!,
    name: 'Sekunden-Stich', startup: 3, active: 4, recovery: 5, damage: 4,
    hitboxW: 1.44, hitboxH: 0.86, hitboxOffsetX: 1.0, forwardStepX: 4.0, smearStyle: 'slash',
  },
  light2: {
    ...BRAWLER_MOVES.light2!,
    name: 'Doppel-Zeiger', startup: 4, active: 4, recovery: 7, damage: 6,
    hitboxW: 1.5, hitboxH: 0.94, hitboxOffsetX: 1.04, forwardStepX: 4.5, smearStyle: 'slash',
  },
  light3: {
    ...BRAWLER_MOVES.light3!,
    name: 'Zwölf-Uhr-Parade', startup: 6, active: 5, recovery: 10, damage: 9,
    hitboxW: 1.56, hitboxH: 1.56, hitboxOffsetX: 1.06, forwardStepX: 4.8, forwardStepY: 4.8, smearStyle: 'upper',
  },
  heavy: {
    ...BRAWLER_MOVES.heavy!,
    name: 'Uhrwerk-Ausfall', startup: 8, active: 5, recovery: 12, damage: 11,
    hitboxW: 1.72, hitboxH: 1.12, hitboxOffsetX: 1.12, forwardStepX: 5.8, smearStyle: 'slash',
  },
  airAttack: {
    ...BRAWLER_MOVES.airAttack!,
    name: 'Pendel-Sturz', startup: 4, active: 6, recovery: 7, damage: 7,
    hitboxW: 1.42, hitboxH: 1.18, hitboxOffsetX: 0.96, forwardStepX: 3.4, smearStyle: 'slash',
  },
  special: {
    ...BRAWLER_MOVES.special!,
    name: 'Zeit-Sprung', startup: 6, active: 6, recovery: 11, damage: 10,
    hitboxW: 1.88, hitboxH: 1.46, hitboxOffsetX: 1.04, forwardStepX: 6.4, forwardStepY: 1.6,
    smearStyle: 'slash',
  },
  finisher: {
    ...BRAWLER_MOVES.finisher!,
    name: 'Mitternachts-Sturm', startup: 8, active: 8, recovery: 14, damage: 20,
    hitboxW: 2.5, hitboxH: 1.85, hitboxOffsetX: 1.24, forwardStepX: 9.2, smearStyle: 'slash',
  },
};

export const ANCHOR_JACK_MOVES: MoveTable = {
  ...BRAWLER_MOVES,
  light1: {
    ...BRAWLER_MOVES.light1!,
    name: 'Anker-Hieb', startup: 6, active: 5, recovery: 8, damage: 5,
    hitboxW: 1.52, hitboxH: 1.02, hitboxOffsetX: 1.04, forwardStepX: 3.2, smearStyle: 'punch',
  },
  light2: {
    ...BRAWLER_MOVES.light2!,
    name: 'Breitseite', startup: 7, active: 5, recovery: 10, damage: 7,
    hitboxW: 1.62, hitboxH: 1.08, hitboxOffsetX: 1.08, forwardStepX: 3.8, smearStyle: 'sweep',
  },
  light3: {
    ...BRAWLER_MOVES.light3!,
    name: 'Bug-Aufschwung', startup: 9, active: 5, recovery: 13, damage: 10,
    hitboxW: 1.68, hitboxH: 1.66, hitboxOffsetX: 1.1, forwardStepX: 4.2, forwardStepY: 4.2,
    knockbackX: 8.8, knockbackY: 7.4, smearStyle: 'upper',
  },
  heavy: {
    ...BRAWLER_MOVES.heavy!,
    name: 'Tiefsee-Schmetterschlag', startup: 12, active: 6, recovery: 15, damage: 12,
    hitboxW: 1.88, hitboxH: 1.32, hitboxOffsetX: 1.18, forwardStepX: 4.6,
    knockbackX: 11.6, knockbackY: 5.8, smearStyle: 'burst',
  },
  airAttack: {
    ...BRAWLER_MOVES.airAttack!,
    name: 'Anker-Sturzflug', startup: 6, active: 7, recovery: 9, damage: 8,
    hitboxW: 1.56, hitboxH: 1.3, hitboxOffsetX: 1.02, forwardStepX: 2.8, smearStyle: 'burst',
  },
  special: {
    ...BRAWLER_MOVES.special!,
    name: 'Anker-Zug', startup: 8, active: 7, recovery: 13, damage: 10,
    hitboxW: 2.55, hitboxH: 1.38, hitboxOffsetX: 1.46, forwardStepX: 3.6, forwardStepY: 0.8,
    knockbackX: 5.2, knockbackY: 3.2, smearStyle: 'sweep',
  },
  finisher: {
    ...BRAWLER_MOVES.finisher!,
    name: 'Kaper-Brecher', startup: 11, active: 8, recovery: 16, damage: 22,
    hitboxW: 2.6, hitboxH: 1.92, hitboxOffsetX: 1.3, forwardStepX: 8.0, smearStyle: 'burst',
  },
};

export const VOLT_WHIP_MOVES: MoveTable = {
  ...BRAWLER_MOVES,
  light1: {
    ...BRAWLER_MOVES.light1!,
    name: 'Peitschen-Knall', startup: 4, active: 4, recovery: 6, damage: 4,
    hitboxW: 1.56, hitboxH: 0.86, hitboxOffsetX: 1.04, forwardStepX: 3.6, smearStyle: 'slash',
  },
  light2: {
    ...BRAWLER_MOVES.light2!,
    name: 'Ketten-Peitsche', startup: 5, active: 5, recovery: 8, damage: 6,
    hitboxW: 1.68, hitboxH: 0.94, hitboxOffsetX: 1.1, forwardStepX: 4.2, smearStyle: 'sweep',
  },
  light3: {
    ...BRAWLER_MOVES.light3!,
    name: 'Himmels-Schlinge', startup: 6, active: 5, recovery: 11, damage: 8,
    hitboxW: 1.76, hitboxH: 1.56, hitboxOffsetX: 1.12, forwardStepX: 4.4, forwardStepY: 5.0,
    knockbackX: 7.4, knockbackY: 7.6, smearStyle: 'upper',
  },
  heavy: {
    ...BRAWLER_MOVES.heavy!,
    name: 'Donner-Peitsche', startup: 9, active: 6, recovery: 13, damage: 10,
    hitboxW: 1.94, hitboxH: 1.16, hitboxOffsetX: 1.22, forwardStepX: 5.0, smearStyle: 'slash',
  },
  airAttack: {
    ...BRAWLER_MOVES.airAttack!,
    name: 'Luft-Schlinge', startup: 5, active: 6, recovery: 8, damage: 7,
    hitboxW: 1.58, hitboxH: 1.22, hitboxOffsetX: 1.0, forwardStepX: 3.0, smearStyle: 'sweep',
  },
  special: {
    ...BRAWLER_MOVES.special!,
    name: 'Peitschen-Fang', startup: 7, active: 7, recovery: 12, damage: 9,
    hitboxW: 2.7, hitboxH: 1.32, hitboxOffsetX: 1.52, forwardStepX: 4.2, forwardStepY: 1.2,
    knockbackX: 5.6, knockbackY: 5.8, smearStyle: 'slash',
  },
  finisher: {
    ...BRAWLER_MOVES.finisher!,
    name: 'Sturm-Fessel', startup: 8, active: 8, recovery: 15, damage: 20,
    hitboxW: 2.65, hitboxH: 1.84, hitboxOffsetX: 1.3, forwardStepX: 8.8, smearStyle: 'slash',
  },
};

export const GRAV_MONK_MOVES: MoveTable = {
  ...BRAWLER_MOVES,
  light1: {
    ...BRAWLER_MOVES.light1!,
    name: 'Orbit-Handstoß', startup: 4, active: 4, recovery: 6, damage: 4,
    hitboxW: 1.14, hitboxH: 0.84, hitboxOffsetX: 0.86, forwardStepX: 3.2, smearStyle: 'none',
  },
  light2: {
    ...BRAWLER_MOVES.light2!,
    name: 'Vektor-Drehkick', startup: 5, active: 4, recovery: 8, damage: 6,
    hitboxW: 1.24, hitboxH: 0.94, hitboxOffsetX: 0.92, forwardStepX: 3.8, smearStyle: 'sweep',
  },
  light3: {
    ...BRAWLER_MOVES.light3!,
    name: 'Schwerelos-Heber', startup: 6, active: 5, recovery: 11, damage: 8,
    hitboxW: 1.38, hitboxH: 1.56, hitboxOffsetX: 0.96, forwardStepX: 4.2, forwardStepY: 5.2,
    knockbackX: 7.0, knockbackY: 7.8, smearStyle: 'upper',
  },
  heavy: {
    ...BRAWLER_MOVES.heavy!,
    name: 'Gravitations-Stoß', startup: 9, active: 5, recovery: 13, damage: 10,
    hitboxW: 1.46, hitboxH: 1.16, hitboxOffsetX: 1.02, forwardStepX: 4.6, smearStyle: 'burst',
  },
  airAttack: {
    ...BRAWLER_MOVES.airAttack!,
    name: 'Meteor-Fallkick', startup: 5, active: 6, recovery: 8, damage: 7,
    hitboxW: 1.28, hitboxH: 1.2, hitboxOffsetX: 0.88, forwardStepX: 3.0, smearStyle: 'sweep',
  },
  special: {
    ...BRAWLER_MOVES.special!,
    name: 'Gravitations-Sog', startup: 7, active: 7, recovery: 12, damage: 9,
    hitboxW: 2.6, hitboxH: 1.75, hitboxOffsetX: 0.45, forwardStepX: 2.4, forwardStepY: 1.8,
    knockbackX: 8.6, knockbackY: 6.4, smearStyle: 'burst',
  },
  finisher: {
    ...BRAWLER_MOVES.finisher!,
    name: 'Singularitäts-Knall', startup: 9, active: 8, recovery: 15, damage: 20,
    hitboxW: 2.55, hitboxH: 1.95, hitboxOffsetX: 1.1, forwardStepX: 7.6, smearStyle: 'burst',
  },
};

export const ARCHETYPE_MOVES: Record<FighterArchetype, MoveTable> = {
  brawler: BRAWLER_MOVES,
  stormblade: STORMBLADE_MOVES,
  ironbot: IRONBOT_MOVES,
  crimson: CRIMSON_MOVES,
  ink: INK_MOVES,
  pictogram: PICTOGRAM_MOVES,
  yellow: YELLOW_MOVES,
  shadow: SHADOW_MOVES,
  sunmonk: SUNMONK_MOVES,
  kuro_flash: KURO_FLASH_MOVES,
  pivot_lance: PIVOT_LANCE_MOVES,
  prism_striker: PRISM_STRIKER_MOVES,
  wind_chakram: WIND_CHAKRAM_MOVES,
  pyro_fist: PYRO_FIST_MOVES,
  frost_axe: FROST_AXE_MOVES,
  optic_scout: OPTIC_SCOUT_MOVES,
  boss_prime: BOSS_PRIME_MOVES,
  kugel_bauch: KUGEL_BAUCH_MOVES,
  flitzer: FLITZER_MOVES,
  boxhandschuh: BOXHANDSCHUH_MOVES,
  schlaeger: SCHLAEGER_MOVES,
  chrono_tick: CHRONO_TICK_MOVES,
  anchor_jack: ANCHOR_JACK_MOVES,
  volt_whip: VOLT_WHIP_MOVES,
  grav_monk: GRAV_MONK_MOVES,
};

export function getMoveData(archetype: FighterArchetype, state: CombatState): MoveFrameData | null {
  return ARCHETYPE_MOVES[archetype]?.[state] ?? BRAWLER_MOVES[state] ?? null;
}

export function isAttackState(state: CombatState): boolean {
  return (
    state === 'light1' ||
    state === 'light2' ||
    state === 'light3' ||
    state === 'heavy' ||
    state === 'airAttack' ||
    state === 'grab' ||
    state === 'throw' ||
    state === 'special' ||
    state === 'finisher'
  );
}
