import { getFighterMeta } from '../sim/roster';
import { ArenaTheme, FighterArchetype, SimEvent, WeaponKind } from '../sim/types';

export type WeaponSoundId =
  | 'volt_katana'
  | 'shadow_kunai'
  | 'pivot_spear'
  | 'frost_axe'
  | 'wind_chakram'
  | 'wire_mallet'
  | 'cloud_staff'
  | 'brush_bow'
  | 'baseball_bat'
  | 'clock_rapier'
  | 'ship_anchor'
  | 'chain_whip'
  | 'boss_greatsword'
  | 'unarmed_boxer'
  | 'unarmed_glove'
  | 'unarmed_karate'
  | 'unarmed_flame'
  | 'unarmed_mech'
  | 'unarmed_prism'
  | 'unarmed_optic'
  | 'unarmed_sumo'
  | 'unarmed_sprint'
  | 'unarmed_frost'
  | 'unarmed_gravity'
  | 'unarmed_sign';

export interface WeaponSoundProfile {
  id: WeaponSoundId;
  weapon: WeaponKind;
  swingRate: number;
  hitRate: number;
  heavyRate: number;
  reverb: number;
  metallic: boolean;
}

const WEAPON_PROFILES: Record<WeaponSoundId, WeaponSoundProfile> = {
  volt_katana: { id: 'volt_katana', weapon: 'volt_katana', swingRate: 1.04, hitRate: 1.02, heavyRate: 0.9, reverb: 0.22, metallic: true },
  shadow_kunai: { id: 'shadow_kunai', weapon: 'shadow_kunai', swingRate: 1.32, hitRate: 1.28, heavyRate: 1.14, reverb: 0.16, metallic: true },
  pivot_spear: { id: 'pivot_spear', weapon: 'pivot_spear', swingRate: 1.08, hitRate: 1.0, heavyRate: 0.88, reverb: 0.2, metallic: true },
  frost_axe: { id: 'frost_axe', weapon: 'frost_axe', swingRate: 0.84, hitRate: 0.94, heavyRate: 0.82, reverb: 0.24, metallic: true },
  wind_chakram: { id: 'wind_chakram', weapon: 'wind_chakram', swingRate: 1.12, hitRate: 1.08, heavyRate: 0.96, reverb: 0.2, metallic: true },
  wire_mallet: { id: 'wire_mallet', weapon: 'wire_mallet', swingRate: 0.78, hitRate: 0.88, heavyRate: 0.76, reverb: 0.24, metallic: true },
  cloud_staff: { id: 'cloud_staff', weapon: 'cloud_staff', swingRate: 1.06, hitRate: 1.02, heavyRate: 0.9, reverb: 0.18, metallic: false },
  brush_bow: { id: 'brush_bow', weapon: 'brush_bow', swingRate: 1.18, hitRate: 1.12, heavyRate: 0.98, reverb: 0.18, metallic: false },
  baseball_bat: { id: 'baseball_bat', weapon: 'baseball_bat', swingRate: 0.96, hitRate: 1.04, heavyRate: 0.92, reverb: 0.2, metallic: false },
  clock_rapier: { id: 'clock_rapier', weapon: 'clock_rapier', swingRate: 1.22, hitRate: 1.16, heavyRate: 1.02, reverb: 0.24, metallic: true },
  ship_anchor: { id: 'ship_anchor', weapon: 'ship_anchor', swingRate: 0.72, hitRate: 0.82, heavyRate: 0.7, reverb: 0.28, metallic: true },
  chain_whip: { id: 'chain_whip', weapon: 'chain_whip', swingRate: 1.16, hitRate: 1.1, heavyRate: 0.96, reverb: 0.22, metallic: true },
  boss_greatsword: { id: 'boss_greatsword', weapon: 'boss_greatsword', swingRate: 0.68, hitRate: 0.78, heavyRate: 0.66, reverb: 0.32, metallic: true },
  unarmed_boxer: { id: 'unarmed_boxer', weapon: 'none', swingRate: 1.0, hitRate: 1.0, heavyRate: 0.94, reverb: 0.14, metallic: false },
  unarmed_glove: { id: 'unarmed_glove', weapon: 'none', swingRate: 0.92, hitRate: 0.86, heavyRate: 0.8, reverb: 0.15, metallic: false },
  unarmed_karate: { id: 'unarmed_karate', weapon: 'none', swingRate: 1.18, hitRate: 1.16, heavyRate: 1.06, reverb: 0.13, metallic: false },
  unarmed_flame: { id: 'unarmed_flame', weapon: 'none', swingRate: 1.08, hitRate: 1.04, heavyRate: 0.9, reverb: 0.2, metallic: false },
  unarmed_mech: { id: 'unarmed_mech', weapon: 'none', swingRate: 0.78, hitRate: 0.84, heavyRate: 0.74, reverb: 0.22, metallic: true },
  unarmed_prism: { id: 'unarmed_prism', weapon: 'none', swingRate: 1.14, hitRate: 1.12, heavyRate: 1.0, reverb: 0.2, metallic: false },
  unarmed_optic: { id: 'unarmed_optic', weapon: 'none', swingRate: 1.2, hitRate: 1.18, heavyRate: 1.04, reverb: 0.16, metallic: false },
  unarmed_sumo: { id: 'unarmed_sumo', weapon: 'none', swingRate: 0.82, hitRate: 0.8, heavyRate: 0.72, reverb: 0.18, metallic: false },
  unarmed_sprint: { id: 'unarmed_sprint', weapon: 'none', swingRate: 1.26, hitRate: 1.22, heavyRate: 1.08, reverb: 0.12, metallic: false },
  unarmed_frost: { id: 'unarmed_frost', weapon: 'none', swingRate: 1.1, hitRate: 1.06, heavyRate: 0.95, reverb: 0.18, metallic: false },
  unarmed_gravity: { id: 'unarmed_gravity', weapon: 'none', swingRate: 0.9, hitRate: 0.92, heavyRate: 0.82, reverb: 0.26, metallic: false },
  unarmed_sign: { id: 'unarmed_sign', weapon: 'none', swingRate: 0.94, hitRate: 1.02, heavyRate: 0.9, reverb: 0.14, metallic: false },
};

export function getWeaponSoundProfile(arch?: FighterArchetype): WeaponSoundProfile {
  if (!arch) return WEAPON_PROFILES.unarmed_boxer;
  const meta = getFighterMeta(arch);
  if (meta.weapon !== 'none' && meta.weapon in WEAPON_PROFILES) {
    return WEAPON_PROFILES[meta.weapon as WeaponSoundId];
  }
  switch (arch) {
    case 'boxhandschuh':
      return WEAPON_PROFILES.unarmed_glove;
    case 'kuro_flash':
      return WEAPON_PROFILES.unarmed_karate;
    case 'pyro_fist':
      return WEAPON_PROFILES.unarmed_flame;
    case 'ironbot':
      return WEAPON_PROFILES.unarmed_mech;
    case 'prism_striker':
      return WEAPON_PROFILES.unarmed_prism;
    case 'optic_scout':
      return WEAPON_PROFILES.unarmed_optic;
    case 'kugel_bauch':
      return WEAPON_PROFILES.unarmed_sumo;
    case 'flitzer':
      return WEAPON_PROFILES.unarmed_sprint;
    case 'crimson':
      return WEAPON_PROFILES.unarmed_frost;
    case 'grav_monk':
      return WEAPON_PROFILES.unarmed_gravity;
    case 'pictogram':
      return WEAPON_PROFILES.unarmed_sign;
    default:
      return WEAPON_PROFILES.unarmed_boxer;
  }
}

interface FoleySampleBank {
  punchLight: AudioBuffer;
  punchHeavy: AudioBuffer;
  kickSnap: AudioBuffer;
  steelSlash: AudioBuffer;
  kunaiFlick: AudioBuffer;
  spearThrust: AudioBuffer;
  steelClash: AudioBuffer;
  staffCrack: AudioBuffer;
  batCrack: AudioBuffer;
  bowTwang: AudioBuffer;
  rapierChime: AudioBuffer;
  anchorChain: AudioBuffer;
  whipCrack: AudioBuffer;
  malletClang: AudioBuffer;
  greatswordCleave: AudioBuffer;
  axeCleave: AudioBuffer;
  chakramZip: AudioBuffer;
  emberBurst: AudioBuffer;
  heavySlam: AudioBuffer;
  pipeClang: AudioBuffer;
  whooshLight: AudioBuffer;
  whooshHeavy: AudioBuffer;
  blockThud: AudioBuffer;
  shieldClang: AudioBuffer;
  jumpPad: AudioBuffer;
  koImpact: AudioBuffer;
  taikoDrum: AudioBuffer;
  awakeningBraam: AudioBuffer;
  perfectDodgeSwoosh: AudioBuffer;
  uiTick: AudioBuffer;
  uiConfirm: AudioBuffer;
}

function softClip(x: number, drive = 1.75): number {
  return Math.tanh(x * drive) / Math.tanh(drive);
}

/**
 * Procedural Studio Martial-Arts Foley Synthesizer
 * Every weapon and fighting style receives its own bespoke, grounded foley buffer & tonal color.
 */
function buildFoleyBank(ctx: AudioContext): FoleySampleBank {
  const sr = ctx.sampleRate;

  const makeBuf = (sec: number, fn: (t: number, i: number, len: number) => number): AudioBuffer => {
    const len = Math.max(64, Math.floor(sr * sec));
    const buf = ctx.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.max(-1, Math.min(1, fn(i / sr, i, len)));
    }
    return buf;
  };

  const rand = (seed: number): number => {
    const s = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
    return (s - Math.floor(s)) * 2 - 1;
  };

  // 1. Aggressive Martial-Arts Light Punch
  let lpA = 0;
  let lpB = 0;
  const punchLight = makeBuf(0.15, (t, i) => {
    const n = rand(i + 11);
    lpA += (n - lpA) * 0.24;
    lpB += (lpA - lpB) * 0.06;
    const leatherSlap = (lpA - lpB) * Math.exp(-t * 82) * 2.1;
    const subPhase = 2 * Math.PI * (42 * t + (96 / 34) * (1 - Math.exp(-t * 34)));
    const chestThump = Math.sin(subPhase) * Math.exp(-t * 24) * 1.05;
    const knuckleSnap = lpA * Math.exp(-t * 340) * 1.15;
    return softClip(leatherSlap + chestThump + knuckleSnap, 1.8) * 0.95;
  });

  // 2. Heavy Martial-Arts Body Smash
  let hpA = 0;
  let hpB = 0;
  const punchHeavy = makeBuf(0.3, (t, i) => {
    const n = rand(i + 97);
    hpA += (n - hpA) * 0.22;
    hpB += (hpA - hpB) * 0.045;
    const crunch = (hpA - hpB) * Math.exp(-t * 36) * 2.25;
    const subPhase = 2 * Math.PI * (28 * t + (98 / 20) * (1 - Math.exp(-t * 20)));
    const sub = Math.sin(subPhase) * Math.exp(-t * 11.5) * 1.3;
    const midPhase = 2 * Math.PI * (64 * t + (112 / 32) * (1 - Math.exp(-t * 32)));
    const mid = Math.sin(midPhase) * Math.exp(-t * 20) * 0.72;
    const crack = hpA * Math.exp(-t * 220) * 1.15;
    return softClip(crunch + sub + mid + crack, 2.05) * 0.96;
  });

  // 3. Visceral Whip-Kick Impact
  let kpA = 0;
  let kpB = 0;
  const kickSnap = makeBuf(0.22, (t, i) => {
    const n = rand(i + 211);
    kpA += (n - kpA) * 0.3;
    kpB += (kpA - kpB) * 0.07;
    const whip = (kpA - kpB) * Math.exp(-t * 50) * 1.95;
    const thumpPhase = 2 * Math.PI * (46 * t + (118 / 28) * (1 - Math.exp(-t * 28)));
    const thump = Math.sin(thumpPhase) * Math.exp(-t * 18) * 1.1;
    const bootCrack = kpA * Math.exp(-t * 260) * 0.9;
    return softClip(whip + thump + bootCrack, 1.85) * 0.94;
  });

  // 4. Volt Katana — Forged Steel Slash + subtle electric crackle edge
  let ssA = 0;
  let ssB = 0;
  const steelSlash = makeBuf(0.23, (t, i) => {
    const n = rand(i + 307);
    const alpha = Math.min(0.42, 0.07 + 0.34 * Math.exp(-t * 12));
    ssA += (n - ssA) * alpha;
    ssB += (ssA - ssB) * 0.11;
    const env = Math.sin(Math.min(1, t / 0.025) * Math.PI * 0.5) * Math.exp(-t * 15);
    const airCut = (ssA - ssB) * env * 1.95;
    const darkSteel =
      (Math.sin(2 * Math.PI * 760 * t) * 0.18 +
        Math.sin(2 * Math.PI * 1340 * t) * 0.14 +
        Math.sin(2 * Math.PI * 1980 * t) * 0.08) *
      Math.exp(-t * 28);
    const voltSpark = Math.abs(n) > 0.9 ? n * Math.exp(-t * 42) * 0.28 : 0;
    return softClip(airCut + darkSteel + voltSpark, 1.5) * 0.88;
  });

  // 4b. Shadow Kunai — Ultra-fast razor stealth dagger flick (tight, brisk, whisper-sharp)
  let kuA = 0;
  let kuB = 0;
  const kunaiFlick = makeBuf(0.14, (t, i) => {
    const n = rand(i + 331);
    kuA += (n - kuA) * 0.44;
    kuB += (kuA - kuB) * 0.16;
    const zip = (kuA - kuB) * Math.sin(Math.min(1, t / 0.014) * Math.PI * 0.5) * Math.exp(-t * 26) * 2.1;
    const needle =
      (Math.sin(2 * Math.PI * 1120 * t) * 0.22 + Math.sin(2 * Math.PI * 1790 * t) * 0.15) * Math.exp(-t * 42);
    return softClip(zip + needle, 1.45) * 0.88;
  });

  // 4c. Pivot Spear — Long piercing lance thrust whoosh + taut steel shaft ring
  let spA = 0;
  let spB = 0;
  const spearThrust = makeBuf(0.24, (t, i) => {
    const n = rand(i + 359);
    const norm = Math.min(1, t / 0.24);
    spA += (n - spA) * (0.09 + 0.3 * Math.exp(-t * 9));
    spB += (spA - spB) * 0.09;
    const thrustAir = (spA - spB) * Math.sin(norm * Math.PI) * 2.05;
    const shaftRing =
      (Math.sin(2 * Math.PI * 480 * t) * 0.28 +
        Math.sin(2 * Math.PI * 965 * t) * 0.18 +
        Math.sin(2 * Math.PI * 1490 * t) * 0.1) *
      Math.exp(-t * 20);
    const pierce = Math.sin(2 * Math.PI * (140 * Math.exp(-t * 22) + 52) * t) * Math.exp(-t * 24) * 0.45;
    return softClip(thrustAir + shaftRing + pierce, 1.55) * 0.9;
  });

  // 5. Forged Iron-on-Iron Blade Clash
  let scA = 0;
  let scB = 0;
  const steelClash = makeBuf(0.46, (t, i) => {
    const n = rand(i + 419);
    scA += (n - scA) * 0.34;
    scB += (scA - scB) * 0.09;
    const spark = (scA - scB) * Math.exp(-t * 78) * 1.65;
    const freqs = [410, 685, 1045, 1520, 2090];
    const amps = [0.44, 0.38, 0.3, 0.2, 0.12];
    const decays = [7.5, 9.5, 13.0, 17.5, 23.0];
    let metal = 0;
    for (let k = 0; k < freqs.length; k++) {
      const fm = Math.sin(2 * Math.PI * (freqs[k] * 0.54) * t) * Math.exp(-t * 22) * 1.35;
      metal += Math.sin(2 * Math.PI * freqs[k] * t + fm) * amps[k] * Math.exp(-t * decays[k]);
    }
    const subHit = Math.sin(2 * Math.PI * (58 * t + 1.8 * (1 - Math.exp(-t * 32)))) * Math.exp(-t * 18) * 0.55;
    return softClip(spark + metal + subHit, 1.65) * 0.94;
  });

  // 5b. Cloud Staff — Hardwood Bo-Staff Whack
  let stA = 0;
  const staffCrack = makeBuf(0.22, (t, i) => {
    const n = rand(i + 463);
    stA += (n - stA) * 0.28;
    const snap = stA * Math.exp(-t * 110) * 1.7;
    const wood =
      (Math.sin(2 * Math.PI * 315 * t) * 0.45 +
        Math.sin(2 * Math.PI * 545 * t) * 0.32 +
        Math.sin(2 * Math.PI * 865 * t) * 0.16) *
      Math.exp(-t * 28);
    const thump = Math.sin(2 * Math.PI * (78 * t + 1.3 * (1 - Math.exp(-t * 38)))) * Math.exp(-t * 22) * 0.72;
    return softClip(snap + wood + thump, 1.65) * 0.92;
  });

  // 5c. Baseball Bat — Iconic Ash-Wood "CRACK!" (hollow woody resonance + crisp barrel pop)
  let batA = 0;
  const batCrack = makeBuf(0.24, (t, i) => {
    const n = rand(i + 479);
    batA += (n - batA) * 0.36;
    const sweetSpotCrack = batA * Math.exp(-t * 165) * 2.1;
    const ashResonance =
      (Math.sin(2 * Math.PI * 425 * t) * 0.48 +
        Math.sin(2 * Math.PI * 760 * t) * 0.34 +
        Math.sin(2 * Math.PI * 1190 * t) * 0.2) *
      Math.exp(-t * 24);
    const barrelThump = Math.sin(2 * Math.PI * (115 * Math.exp(-t * 24) + 52) * t) * Math.exp(-t * 19) * 0.85;
    return softClip(sweetSpotCrack + ashResonance + barrelThump, 1.75) * 0.94;
  });

  // 5d. Brush Bow — Elastic Bowstring Twang + taut release snap
  let bwA = 0;
  const bowTwang = makeBuf(0.22, (t, i) => {
    const n = rand(i + 487);
    bwA += (n - bwA) * 0.32;
    const fletch = bwA * Math.sin(Math.min(1, t / 0.018) * Math.PI * 0.5) * Math.exp(-t * 26) * 1.45;
    const stringFreq = 165 + 75 * Math.exp(-t * 28);
    const twang =
      (Math.sin(2 * Math.PI * stringFreq * t) * 0.55 +
        Math.sin(2 * Math.PI * stringFreq * 2.02 * t) * 0.28 +
        Math.sin(2 * Math.PI * stringFreq * 3.05 * t) * 0.14) *
      Math.exp(-t * 15);
    return softClip(fletch + twang, 1.45) * 0.9;
  });

  // 5e. Clock Rapier — Swift fencing foil swish + subtle brass clockwork escapement ring
  let rpA = 0;
  let rpB = 0;
  const rapierChime = makeBuf(0.22, (t, i) => {
    const n = rand(i + 491);
    rpA += (n - rpA) * 0.38;
    rpB += (rpA - rpB) * 0.14;
    const foilSwish = (rpA - rpB) * Math.sin(Math.min(1, t / 0.018) * Math.PI * 0.5) * Math.exp(-t * 22) * 1.85;
    const brassTick =
      (Math.sin(2 * Math.PI * 880 * t) * 0.26 +
        Math.sin(2 * Math.PI * 1320 * t) * 0.2 +
        Math.sin(2 * Math.PI * 1760 * t) * 0.12) *
      Math.exp(-t * 26);
    const secondTick = t >= 0.055 ? Math.sin(2 * Math.PI * 1120 * (t - 0.055)) * Math.exp(-(t - 0.055) * 65) * 0.22 : 0;
    return softClip(foilSwish + brassTick + secondTick, 1.45) * 0.9;
  });

  // 5f. Ship Anchor — Massive cast-iron anchor thump + rattling iron chain clanks
  let anA = 0;
  const anchorChain = makeBuf(0.38, (t, i) => {
    const n = rand(i + 503);
    anA += (n - anA) * 0.24;
    const ironSub = Math.sin(2 * Math.PI * (26 * t + (78 / 15) * (1 - Math.exp(-t * 15)))) * Math.exp(-t * 9) * 1.15;
    const rattlePulse =
      (Math.exp(-Math.pow((t - 0.015) / 0.018, 2)) +
        0.8 * Math.exp(-Math.pow((t - 0.075) / 0.02, 2)) +
        0.55 * Math.exp(-Math.pow((t - 0.145) / 0.024, 2)));
    const chainLinks =
      (Math.sin(2 * Math.PI * 365 * t) * 0.34 +
        Math.sin(2 * Math.PI * 620 * t) * 0.28 +
        Math.sin(2 * Math.PI * 985 * t) * 0.18 +
        anA * 0.65) *
      rattlePulse;
    return softClip(ironSub + chainLinks * 0.85, 1.8) * 0.94;
  });

  // 5g. Chain Whip — Supersonic whip CRACK + metallic link snap
  let wpA = 0;
  let wpB = 0;
  const whipCrack = makeBuf(0.24, (t, i) => {
    const n = rand(i + 509);
    wpA += (n - wpA) * 0.42;
    wpB += (wpA - wpB) * 0.14;
    // Build-up air lash followed by explosive supersonic crack at t=0.055s
    const lash = (wpA - wpB) * Math.exp(-Math.pow((t - 0.03) / 0.022, 2)) * 1.3;
    const crack = t >= 0.048 ? wpA * Math.exp(-(t - 0.048) * 135) * 2.45 : 0;
    const chainSnap =
      t >= 0.048
        ? (Math.sin(2 * Math.PI * 1050 * (t - 0.048)) * 0.28 +
            Math.sin(2 * Math.PI * 1640 * (t - 0.048)) * 0.2) *
          Math.exp(-(t - 0.048) * 38)
        : 0;
    return softClip(lash + crack + chainSnap, 1.85) * 0.94;
  });

  // 5h. Wire Mallet — Forged sledgehammer anvil thud + deep resonant steel hum
  let mlA = 0;
  const malletClang = makeBuf(0.34, (t, i) => {
    const n = rand(i + 517);
    mlA += (n - mlA) * 0.18;
    const hammerSub = Math.sin(2 * Math.PI * (34 * t + (94 / 16) * (1 - Math.exp(-t * 16)))) * Math.exp(-t * 9.5) * 1.25;
    const anvil =
      (Math.sin(2 * Math.PI * 295 * t) * 0.4 +
        Math.sin(2 * Math.PI * 510 * t) * 0.3 +
        Math.sin(2 * Math.PI * 790 * t) * 0.18) *
      Math.exp(-t * 14);
    const grit = mlA * Math.exp(-t * 42) * 1.45;
    return softClip(hammerSub + anvil + grit, 1.85) * 0.95;
  });

  // 5i. Boss Greatsword — Colossal dark-iron cleave + obsidian bass resonance
  let gsA = 0;
  let gsB = 0;
  const greatswordCleave = makeBuf(0.42, (t, i) => {
    const n = rand(i + 523);
    gsA += (n - gsA) * 0.18;
    gsB += (gsA - gsB) * 0.06;
    const windTear = (gsA - gsB) * Math.sin(Math.min(1, t / 0.04) * Math.PI * 0.5) * Math.exp(-t * 9.5) * 2.1;
    const obsidianSub = Math.sin(2 * Math.PI * (24 * t + (82 / 12) * (1 - Math.exp(-t * 12)))) * Math.exp(-t * 7.5) * 1.2;
    const darkBlade =
      (Math.sin(2 * Math.PI * 240 * t) * 0.32 +
        Math.sin(2 * Math.PI * 420 * t) * 0.24 +
        Math.sin(2 * Math.PI * 695 * t) * 0.16) *
      Math.exp(-t * 12);
    return softClip(windTear + obsidianSub + darkBlade, 1.9) * 0.96;
  });

  // 5j. Frost Battle-Axe Cleave (brutal iron chop + icy frost crunch)
  let axA = 0;
  const axeCleave = makeBuf(0.32, (t, i) => {
    const n = rand(i + 499);
    axA += (n - axA) * 0.2;
    const chop = axA * Math.exp(-t * 20) * 1.85;
    const subPhase = 2 * Math.PI * (30 * t + (92 / 18) * (1 - Math.exp(-t * 18)));
    const weight = Math.sin(subPhase) * Math.exp(-t * 11) * 1.2;
    const iron =
      (Math.sin(2 * Math.PI * 640 * t) * 0.22 + Math.sin(2 * Math.PI * 1180 * t) * 0.14) * Math.exp(-t * 22);
    const frostSnap = Math.abs(n) > 0.87 ? n * Math.exp(-t * 24) * 0.42 : 0;
    return softClip(chop + weight + iron + frostSnap, 1.85) * 0.95;
  });

  // 5k. Spinning Wind Chakram Slice
  let ckA = 0;
  let ckB = 0;
  const chakramZip = makeBuf(0.24, (t, i) => {
    const n = rand(i + 521);
    const norm = Math.min(1, t / 0.24);
    ckA += (n - ckA) * (0.16 + 0.26 * Math.sin(norm * Math.PI));
    ckB += (ckA - ckB) * 0.12;
    const spinLfo = 0.6 + 0.4 * Math.sin(2 * Math.PI * 42 * t);
    const slice = (ckA - ckB) * Math.sin(norm * Math.PI) * spinLfo * 2.1;
    const darkEdge = Math.sin(2 * Math.PI * (780 + 260 * Math.sin(norm * Math.PI)) * t) * Math.exp(-t * 18) * 0.14;
    return softClip(slice + darkEdge, 1.45) * 0.9;
  });

  // 5l. Blaze Ember Burst
  let emA = 0;
  const emberBurst = makeBuf(0.27, (t, i) => {
    const n = rand(i + 533);
    emA += (n - emA) * 0.15;
    const flame = emA * Math.sin(Math.min(1, t / 0.035) * Math.PI * 0.5) * Math.exp(-t * 12) * 1.9;
    const crackle = Math.abs(n) > 0.88 ? n * Math.exp(-t * 20) * 0.55 : 0;
    const pop = Math.sin(2 * Math.PI * (48 * t + 2.2 * (1 - Math.exp(-t * 26)))) * Math.exp(-t * 14) * 0.95;
    return softClip(flame + crackle + pop, 1.75) * 0.94;
  });

  // 6. Heavy Hammer / Titan Slam
  let hsA = 0;
  const heavySlam = makeBuf(0.38, (t, i) => {
    const n = rand(i + 541);
    hsA += (n - hsA) * 0.14;
    const crunch = hsA * Math.exp(-t * 14) * 2.0;
    const subPhase = 2 * Math.PI * (24 * t + (88 / 13) * (1 - Math.exp(-t * 13)));
    const quake = Math.sin(subPhase) * Math.exp(-t * 8.0) * 1.3;
    const crack = hsA * Math.exp(-t * 140) * 0.95;
    return softClip(crunch + quake + crack, 2.0) * 0.96;
  });

  // 6b. Hollow Metal Pipe Clang (for thrown/hit steel pipes)
  let ppA = 0;
  const pipeClang = makeBuf(0.28, (t, i) => {
    const n = rand(i + 577);
    ppA += (n - ppA) * 0.3;
    const strike = ppA * Math.exp(-t * 95) * 1.4;
    const tube =
      (Math.sin(2 * Math.PI * 520 * t) * 0.42 +
        Math.sin(2 * Math.PI * 845 * t) * 0.3 +
        Math.sin(2 * Math.PI * 1360 * t) * 0.18) *
      Math.exp(-t * 15);
    return softClip(strike + tube, 1.6) * 0.9;
  });

  // 7. Fast Martial-Arts Air Whoosh
  let wlA = 0;
  let wlB = 0;
  const whooshLight = makeBuf(0.14, (t, i) => {
    const n = rand(i + 643);
    const sweep = 0.07 + 0.24 * Math.sin(Math.min(1, t / 0.14) * Math.PI);
    wlA += (n - wlA) * sweep;
    wlB += (wlA - wlB) * (sweep * 0.34);
    const env = Math.sin(Math.min(1, t / 0.14) * Math.PI);
    return softClip((wlA - wlB) * env * 2.0, 1.3);
  });

  // 8. Heavy Weapon / Roundhouse Air Whoosh
  let whA = 0;
  let whB = 0;
  const whooshHeavy = makeBuf(0.24, (t, i) => {
    const n = rand(i + 757);
    const norm = Math.min(1, t / 0.24);
    const sweep = 0.045 + 0.19 * Math.sin(norm * Math.PI);
    whA += (n - whA) * sweep;
    whB += (whA - whB) * (sweep * 0.28);
    const env = Math.pow(Math.sin(norm * Math.PI), 0.82);
    const lowAir = Math.sin(2 * Math.PI * (96 - 42 * norm) * t) * env * 0.22;
    return softClip((whA - whB) * env * 2.1 + lowAir, 1.4);
  });

  // 9. Solid Guard / Block Thud
  let btA = 0;
  const blockThud = makeBuf(0.15, (t, i) => {
    const n = rand(i + 881);
    btA += (n - btA) * 0.18;
    const thud = Math.sin(2 * Math.PI * (128 * Math.exp(-t * 18) + 54) * t) * Math.exp(-t * 24) * 0.92;
    const scrape = btA * Math.exp(-t * 48) * 1.15;
    return softClip(thud + scrape, 1.55) * 0.9;
  });

  // 9b. Solid Buckler / Aegis Shield Absorb Clang
  let shA = 0;
  const shieldClang = makeBuf(0.24, (t, i) => {
    const n = rand(i + 911);
    shA += (n - shA) * 0.22;
    const impact = Math.sin(2 * Math.PI * (105 * Math.exp(-t * 15) + 46) * t) * Math.exp(-t * 16) * 0.95;
    const plate =
      (Math.sin(2 * Math.PI * 320 * t) * 0.34 +
        Math.sin(2 * Math.PI * 525 * t) * 0.24 +
        Math.sin(2 * Math.PI * 810 * t) * 0.14) *
      Math.exp(-t * 19);
    const grit = shA * Math.exp(-t * 62) * 1.1;
    return softClip(impact + plate + grit, 1.65) * 0.92;
  });

  // 10. Pneumatic Arena Jump-Pad Launch
  let jpA = 0;
  let jpB = 0;
  const jumpPad = makeBuf(0.26, (t, i) => {
    const n = rand(i + 997);
    const norm = Math.min(1, t / 0.26);
    jpA += (n - jpA) * (0.1 + 0.25 * (1 - norm));
    jpB += (jpA - jpB) * 0.08;
    const piston = Math.sin(2 * Math.PI * (65 + 95 * Math.exp(-t * 14)) * t) * Math.exp(-t * 14) * 0.9;
    const airBurst = (jpA - jpB) * Math.sin(Math.min(1, norm * 2.5) * Math.PI * 0.5) * Math.exp(-t * 11) * 1.9;
    return softClip(piston + airBurst, 1.55) * 0.92;
  });

  // 11. Cinematic KO Impact Boom
  let koA = 0;
  const koImpact = makeBuf(0.76, (t, i) => {
    const n = rand(i + 1109);
    koA += (n - koA) * 0.12;
    const subPhase = 2 * Math.PI * (22 * t + (108 / 9.5) * (1 - Math.exp(-t * 9.5)));
    const sub = Math.sin(subPhase) * Math.exp(-t * 4.2) * 1.35;
    const boom = koA * Math.exp(-t * 6.0) * 1.65;
    const darkGong =
      (Math.sin(2 * Math.PI * 195 * t) * 0.24 + Math.sin(2 * Math.PI * 308 * t) * 0.16) * Math.exp(-t * 5.8);
    return softClip(sub + boom + darkGong, 1.9) * 0.96;
  });

  // 12. Warm Martial Taiko Drum Strike
  let tkA = 0;
  const taikoDrum = makeBuf(0.42, (t, i) => {
    const n = rand(i + 1171);
    tkA += (n - tkA) * 0.16;
    const stickHit = tkA * Math.exp(-t * 75) * 1.1;
    const skinPhase = 2 * Math.PI * (76 * t + (84 / 18) * (1 - Math.exp(-t * 18)));
    const skin = Math.sin(skinPhase) * Math.exp(-t * 7.2) * 1.1;
    const shell = Math.sin(2 * Math.PI * 168 * t) * Math.exp(-t * 14) * 0.35;
    return softClip(stickHit + skin + shell, 1.5) * 0.92;
  });

  // 12b. Hollywood Cinema Awakening Braam (deep low brass/sub rumble + double heartbeat + air intake)
  let abA = 0;
  const awakeningBraam = makeBuf(0.92, (t, i) => {
    const n = rand(i + 1193);
    abA += (n - abA) * 0.14;
    const heartbeat =
      Math.sin(2 * Math.PI * 52 * t) * Math.exp(-t * 14) * 0.95 +
      (t >= 0.16 ? Math.sin(2 * Math.PI * 46 * (t - 0.16)) * Math.exp(-(t - 0.16) * 11) * 1.15 : 0);
    const braamEnv = Math.sin(Math.min(1, t / 0.08) * Math.PI * 0.5) * Math.exp(-t * 2.5);
    const brass =
      (Math.sin(2 * Math.PI * 55 * t) * 0.58 +
        Math.sin(2 * Math.PI * 110.4 * t) * 0.34 +
        Math.sin(2 * Math.PI * 164.8 * t) * 0.2 +
        Math.sin(2 * Math.PI * 221.2 * t) * 0.11) *
      braamEnv;
    const airRush = abA * Math.sin(Math.min(1, t / 0.12) * Math.PI * 0.5) * Math.exp(-t * 4.2) * 0.72;
    return softClip(heartbeat + brass + airRush, 1.85) * 0.95;
  });

  // 12c. Cinema Perfect-Dodge Air Slip (silky slow-mo whoosh + deep sub drop)
  let pdA = 0;
  let pdB = 0;
  const perfectDodgeSwoosh = makeBuf(0.36, (t, i) => {
    const n = rand(i + 1207);
    const norm = Math.min(1, t / 0.36);
    pdA += (n - pdA) * (0.28 * (1 - norm * 0.75) + 0.04);
    pdB += (pdA - pdB) * 0.09;
    const slip = (pdA - pdB) * Math.sin(norm * Math.PI) * 2.15;
    const subDrop = Math.sin(2 * Math.PI * (145 * Math.exp(-t * 9) + 34) * t) * Math.exp(-t * 7.5) * 0.85;
    return softClip(slip + subDrop, 1.55) * 0.92;
  });

  // 13. Subtle Mechanical Wood/Stone UI Click
  let utA = 0;
  const uiTick = makeBuf(0.038, (t, i) => {
    const n = rand(i + 1223);
    utA += (n - utA) * 0.28;
    const tap = Math.sin(2 * Math.PI * 340 * t) * Math.exp(-t * 165) * 0.52;
    const click = utA * Math.exp(-t * 320) * 0.55;
    return (tap + click) * 0.72;
  });

  // 14. Clean Mechanical Wood/Bronze UI Confirm
  let ucA = 0;
  const uiConfirm = makeBuf(0.11, (t, i) => {
    const n = rand(i + 1301);
    ucA += (n - ucA) * 0.26;
    const first = Math.sin(2 * Math.PI * 290 * t) * Math.exp(-t * 58) * 0.5;
    const second =
      t >= 0.028
        ? Math.sin(2 * Math.PI * 435 * (t - 0.028)) * Math.exp(-(t - 0.028) * 32) * 0.45
        : 0;
    const snap = ucA * Math.exp(-t * 260) * 0.36;
    return (first + second + snap) * 0.8;
  });

  return {
    punchLight,
    punchHeavy,
    kickSnap,
    steelSlash,
    kunaiFlick,
    spearThrust,
    steelClash,
    staffCrack,
    batCrack,
    bowTwang,
    rapierChime,
    anchorChain,
    whipCrack,
    malletClang,
    greatswordCleave,
    axeCleave,
    chakramZip,
    emberBurst,
    heavySlam,
    pipeClang,
    whooshLight,
    whooshHeavy,
    blockThud,
    shieldClang,
    jumpPad,
    koImpact,
    taikoDrum,
    awakeningBraam,
    perfectDodgeSwoosh,
    uiTick,
    uiConfirm,
  };
}

export class SoundSynth {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private dryBus: GainNode | null = null;
  private wetBus: GainNode | null = null;
  private whiteNoise: AudioBuffer | null = null;
  private pinkNoise: AudioBuffer | null = null;
  private gritNoise: AudioBuffer | null = null;
  private bank: FoleySampleBank | null = null;
  private musicTimer: number | null = null;
  private musicActive = false;
  private musicTheme: ArenaTheme = 'wolken_dojo';
  private musicIntense = false;
  private musicStep = 0;
  private ambienceNodes: AudioNode[] = [];
  public muted = false;
  public musicMuted = false;

  public unlock(): void {
    if (this.muted) return;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.setupMasterChain();
        this.createNoiseBuffers();
        this.bank = buildFoleyBank(this.ctx);
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.musicActive && !this.musicTimer && this.ctx && !this.musicMuted) {
      this.beginMusicLoop();
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.92, this.ctx.currentTime, 0.02);
    }
    if (!muted && this.musicActive && !this.musicMuted && this.ctx && !this.musicTimer) {
      this.beginMusicLoop();
    }
  }

  public setMusicMuted(muted: boolean): void {
    this.musicMuted = muted;
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(muted ? 0 : 0.24, this.ctx.currentTime, 0.04);
    }
    if (muted) {
      this.teardownMusicNodes();
    } else if (this.musicActive && !this.muted && this.ctx && !this.musicTimer) {
      this.beginMusicLoop();
    }
  }

  public startBattleMusic(theme: ArenaTheme, intense = false): void {
    const themeChanged = this.musicTheme !== theme;
    this.musicTheme = theme;
    this.musicIntense = intense;
    this.musicActive = true;
    if (typeof window === 'undefined') return;
    if (this.muted || this.musicMuted || !this.ctx || !this.musicGain) return;
    if (!this.musicTimer || themeChanged) {
      this.teardownMusicNodes();
      this.beginMusicLoop();
    }
  }

  public setMusicIntensity(intense: boolean): void {
    if (this.musicIntense === intense) return;
    this.musicIntense = intense;
    if (this.musicActive && this.musicTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.musicTimer);
      const stepMs = this.musicIntense ? 105 : 122;
      this.musicTimer = window.setInterval(() => this.tickBattleMusicStep(), stepMs);
    }
  }

  public stopBattleMusic(): void {
    this.musicActive = false;
    this.teardownMusicNodes();
  }

  public dispose(): void {
    this.stopBattleMusic();
    if (this.ctx && typeof this.ctx.close === 'function') {
      this.ctx.close().catch(() => {});
    }
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.dryBus = null;
    this.wetBus = null;
    this.bank = null;
  }

  private teardownMusicNodes(): void {
    if (this.musicTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    for (const node of this.ambienceNodes) {
      try {
        if ('stop' in node && typeof (node as AudioBufferSourceNode).stop === 'function') {
          (node as AudioBufferSourceNode).stop();
        }
        node.disconnect();
      } catch {
        // already stopped
      }
    }
    this.ambienceNodes = [];
  }

  private getThemeMusicProfile(theme: ArenaTheme): {
    bassScale: number[];
    ambienceFreq: number;
    ambienceType: BiquadFilterType;
    ambienceGain: number;
    taikoRate: number;
  } {
    switch (theme) {
      case 'sturm_zitadelle':
      case 'welt_gipfel':
      case 'wuesten_ruine':
        return { bassScale: [65.41, 69.3, 82.41, 98.0, 73.42], ambienceFreq: 165, ambienceType: 'lowpass', ambienceGain: 0.075, taikoRate: 0.86 };
      case 'piraten_schiff':
      case 'bade_halle':
      case 'eis_gipfel':
        return { bassScale: [73.42, 87.31, 98.0, 110.0, 130.81], ambienceFreq: 340, ambienceType: 'bandpass', ambienceGain: 0.07, taikoRate: 0.94 };
      case 'neon_klippe':
      case 'mond_station':
      case 'kristall_grotte':
        return { bassScale: [82.41, 98.0, 110.0, 123.47, 146.83], ambienceFreq: 250, ambienceType: 'bandpass', ambienceGain: 0.055, taikoRate: 1.04 };
      default:
        return { bassScale: [73.42, 82.41, 98.0, 110.0, 130.81], ambienceFreq: 420, ambienceType: 'bandpass', ambienceGain: 0.05, taikoRate: 0.96 };
    }
  }

  private beginMusicLoop(): void {
    if (typeof window === 'undefined' || !this.ctx || !this.musicGain || !this.pinkNoise) return;
    if (this.muted || this.musicMuted) return;

    const profile = this.getThemeMusicProfile(this.musicTheme);
    // Subtle looping arena ambience bed
    const ambSrc = this.ctx.createBufferSource();
    ambSrc.buffer = this.pinkNoise;
    ambSrc.loop = true;
    const ambFilter = this.ctx.createBiquadFilter();
    ambFilter.type = profile.ambienceType;
    ambFilter.frequency.setValueAtTime(profile.ambienceFreq, this.ctx.currentTime);
    ambFilter.Q.setValueAtTime(0.75, this.ctx.currentTime);
    const ambGain = this.ctx.createGain();
    ambGain.gain.setValueAtTime(0.001, this.ctx.currentTime);
    ambGain.gain.linearRampToValueAtTime(profile.ambienceGain, this.ctx.currentTime + 0.6);

    ambSrc.connect(ambFilter);
    ambFilter.connect(ambGain);
    ambGain.connect(this.musicGain);
    ambSrc.start();
    this.ambienceNodes.push(ambSrc, ambFilter, ambGain);

    this.musicStep = 0;
    const stepMs = this.musicIntense ? 105 : 122;
    this.musicTimer = window.setInterval(() => this.tickBattleMusicStep(), stepMs);
  }

  private tickBattleMusicStep(): void {
    if (!this.musicActive || this.muted || this.musicMuted || !this.ctx || !this.musicGain || !this.bank) return;
    if (this.ctx.state !== 'running') return;

    const step = this.musicStep % 16;
    const bar = Math.floor(this.musicStep / 16) % 4;
    this.musicStep++;

    const now = this.ctx.currentTime;
    const profile = this.getThemeMusicProfile(this.musicTheme);
    const intense = this.musicIntense;

    // 1. Martial Cinema Taiko Groove
    const hitStrong = step === 0 || step === 8 || (intense && (step === 6 || step === 14));
    const hitGhost = step === 3 || step === 11 || (intense && (step === 4 || step === 10 || step === 12));
    if (hitStrong || hitGhost) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.bank.taikoDrum;
      const rate = profile.taikoRate * (hitStrong ? (step === 0 ? 0.86 : 0.98) : 1.18);
      src.playbackRate.setValueAtTime(rate, now);
      const g = this.ctx.createGain();
      const vol = hitStrong ? (intense ? 0.34 : 0.25) : intense ? 0.16 : 0.11;
      g.gain.setValueAtTime(vol, now);
      src.connect(g);
      g.connect(this.musicGain);
      src.start(now);
    }

    // 2. Crisp rhythmic percussive pulse during intense climax
    if (intense && (step % 2 === 1)) {
      const tick = this.ctx.createBufferSource();
      tick.buffer = this.bank.uiTick;
      tick.playbackRate.setValueAtTime(step === 7 || step === 15 ? 1.32 : 1.05, now);
      const tg = this.ctx.createGain();
      tg.gain.setValueAtTime(step === 7 || step === 15 ? 0.12 : 0.06, now);
      tick.connect(tg);
      tg.connect(this.musicGain);
      tick.start(now);
    }

    // 3. Warm Cinema Sub-Bass Pulse (follows bar progression)
    const bassPattern = [0, -1, 0, -1, 2, -1, 1, -1, 0, -1, 3, -1, 2, -1, 4, -1];
    const deg = bassPattern[step];
    if (deg >= 0 && (intense || step % 4 === 0 || step === 6 || step === 14)) {
      const rootIdx = (deg + (bar === 2 ? 1 : bar === 3 ? 2 : 0)) % profile.bassScale.length;
      const freq = profile.bassScale[rootIdx];
      const osc = this.ctx.createOscillator();
      const filt = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc.type = intense ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(intense ? 340 : 210, now);
      filt.frequency.exponentialRampToValueAtTime(95, now + 0.19);
      const vol = intense ? 0.16 : 0.12;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(vol, now + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.21);
      osc.connect(filt);
      filt.connect(g);
      g.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 0.23);
    }

    // 4. Subtle pentatonic cinematic lead shimmer on climax bars
    if (intense && (step === 0 || step === 6 || step === 10 || step === 12)) {
      const leadIdx = (step + bar) % profile.bassScale.length;
      const freq = profile.bassScale[leadIdx] * 4;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.045, now + 0.018);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
      osc.connect(g);
      g.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 0.3);
    }
  }

  private setupMasterChain(): void {
    if (!this.ctx) return;
    const ctx = this.ctx;

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-12, ctx.currentTime);
    compressor.knee.setValueAtTime(14, ctx.currentTime);
    compressor.ratio.setValueAtTime(4.8, ctx.currentTime);
    compressor.attack.setValueAtTime(0.002, ctx.currentTime);
    compressor.release.setValueAtTime(0.13, ctx.currentTime);

    const shaper = ctx.createWaveShaper();
    const samples = 512;
    const curve = new Float32Array(samples);
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / samples - 1;
      curve[i] = Math.tanh(x * 1.25);
    }
    shaper.curve = curve;
    shaper.oversample = '2x';

    const master = ctx.createGain();
    master.gain.setValueAtTime(this.muted ? 0 : 0.92, ctx.currentTime);

    const musicBus = ctx.createGain();
    musicBus.gain.setValueAtTime(this.musicMuted ? 0 : 0.24, ctx.currentTime);
    musicBus.connect(master);

    const dry = ctx.createGain();
    dry.gain.setValueAtTime(1.0, ctx.currentTime);

    const wet = ctx.createGain();
    wet.gain.setValueAtTime(0.18, ctx.currentTime);
    const convolver = ctx.createConvolver();
    const irLen = Math.floor(ctx.sampleRate * 0.22);
    const irBuf = ctx.createBuffer(2, irLen, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = irBuf.getChannelData(ch);
      for (let i = 0; i < irLen; i++) {
        const t = i / irLen;
        const env = Math.pow(1 - t, 3.8);
        const earlyTap = i === 340 || i === 980 || i === 1960 ? 0.38 : 0;
        d[i] = ((Math.random() * 2 - 1) * 0.36 + earlyTap) * env;
      }
    }
    convolver.buffer = irBuf;

    dry.connect(shaper);
    wet.connect(convolver);
    convolver.connect(shaper);
    shaper.connect(compressor);
    compressor.connect(master);
    master.connect(ctx.destination);

    this.dryBus = dry;
    this.wetBus = wet;
    this.masterGain = master;
    this.musicGain = musicBus;
  }

  private createNoiseBuffers(): void {
    if (!this.ctx) return;
    const sr = this.ctx.sampleRate;
    const len = Math.floor(sr * 0.8);

    const white = this.ctx.createBuffer(1, len, sr);
    const wd = white.getChannelData(0);
    for (let i = 0; i < len; i++) wd[i] = Math.random() * 2 - 1;
    this.whiteNoise = white;

    const pink = this.ctx.createBuffer(1, len, sr);
    const pd = pink.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + w * 0.0555179;
      b1 = 0.99332 * b1 + w * 0.0750759;
      b2 = 0.96900 * b2 + w * 0.1538520;
      b3 = 0.86650 * b3 + w * 0.3104856;
      b4 = 0.55000 * b4 + w * 0.5329522;
      b5 = -0.7616 * b5 - w * 0.0168980;
      pd[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.14));
      b6 = w * 0.115926;
    }
    this.pinkNoise = pink;

    const grit = this.ctx.createBuffer(1, len, sr);
    const gd = grit.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const r = Math.random() * 2 - 1;
      gd[i] = Math.abs(r) > 0.78 ? Math.sign(r) : r * 0.18;
    }
    this.gritNoise = grit;
  }

  private get ready(): boolean {
    return !this.muted && !!this.ctx && this.ctx.state === 'running' && !!this.dryBus && !!this.bank;
  }

  private route(node: AudioNode, reverbSend = 0.14, pan = 0): void {
    if (!this.dryBus || !this.wetBus || !this.ctx) return;
    let out: AudioNode = node;
    if (Math.abs(pan) > 0.02 && typeof this.ctx.createStereoPanner === 'function') {
      const panner = this.ctx.createStereoPanner();
      panner.pan.setValueAtTime(Math.max(-0.78, Math.min(0.78, pan)), this.ctx.currentTime);
      node.connect(panner);
      out = panner;
    }
    out.connect(this.dryBus);
    if (reverbSend > 0.01) {
      const send = this.ctx.createGain();
      send.gain.setValueAtTime(reverbSend, this.ctx.currentTime);
      out.connect(send);
      send.connect(this.wetBus);
    }
  }

  private playBuffer(
    buf: AudioBuffer,
    volume: number,
    rate = 1.0,
    reverb = 0.14,
    delay = 0,
    pan = 0,
  ): void {
    if (!this.ready || !this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.setValueAtTime(Math.max(0.45, Math.min(2.2, rate)), now);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    src.connect(gain);
    this.route(gain, reverb, pan);
    src.start(now);
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay = 0,
    reverb = 0.14,
    attack = 0.004,
  ): void {
    if (!this.ready || !this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(24, freqStart), now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    this.route(gain, reverb);
    osc.start(now);
    osc.stop(now + duration + 0.025);
  }

  private playNoiseSweep(
    duration: number,
    freqStart: number,
    freqEnd: number,
    volume: number,
    filterType: BiquadFilterType = 'bandpass',
    q = 1.6,
    color: 'white' | 'pink' | 'grit' = 'pink',
    delay = 0,
    reverb = 0.12,
    attack = 0.005,
  ): void {
    if (!this.ready || !this.ctx) return;
    const buf = color === 'white' ? this.whiteNoise : color === 'grit' ? this.gritNoise : this.pinkNoise;
    if (!buf) return;
    const now = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const maxOffset = Math.max(0.01, buf.duration - duration - 0.02);
    const startOffset = Math.random() * maxOffset;

    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(Math.max(40, freqStart), now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    filter.Q.setValueAtTime(q, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    this.route(gain, reverb);
    src.start(now, startOffset, duration + 0.02);
  }

  private playCrystalShatter(baseFreq: number, duration: number, volume: number, delay = 0): void {
    if (!this.ready || !this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(volume, now + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(g);
    this.route(g, 0.24);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private currentPan = 0;

  private playWeaponSwing(profile: WeaponSoundProfile, heavySwing: boolean, jitter: number): void {
    if (!this.bank) return;
    const r = profile.swingRate * (heavySwing ? 0.9 : 1.04) * jitter;
    const p = this.currentPan;
    switch (profile.id) {
      case 'volt_katana':
        this.playBuffer(this.bank.steelSlash, heavySwing ? 0.44 : 0.3, r, profile.reverb, 0, p);
        if (heavySwing) this.playNoiseSweep(0.06, 2600 * jitter, 850, 0.12, 'bandpass', 2.0, 'grit', 0.01, 0.16, 0.002);
        break;
      case 'shadow_kunai':
        this.playBuffer(this.bank.kunaiFlick, heavySwing ? 0.38 : 0.28, r, profile.reverb, 0, p);
        break;
      case 'pivot_spear':
        this.playBuffer(this.bank.spearThrust, heavySwing ? 0.44 : 0.32, r, profile.reverb, 0, p);
        break;
      case 'frost_axe':
        this.playBuffer(this.bank.whooshHeavy, heavySwing ? 0.46 : 0.34, r, profile.reverb, 0, p);
        this.playBuffer(this.bank.axeCleave, 0.2, r * 1.1, 0.16, 0, p);
        break;
      case 'wind_chakram':
        this.playBuffer(this.bank.chakramZip, heavySwing ? 0.44 : 0.34, r, profile.reverb, 0, p);
        break;
      case 'wire_mallet':
        this.playBuffer(this.bank.whooshHeavy, heavySwing ? 0.48 : 0.36, r, profile.reverb, 0, p);
        break;
      case 'cloud_staff':
        this.playBuffer(heavySwing ? this.bank.whooshHeavy : this.bank.whooshLight, 0.36, r, profile.reverb, 0, p);
        this.playBuffer(this.bank.staffCrack, 0.14, r * 1.18, 0.12, 0, p);
        break;
      case 'brush_bow':
        this.playBuffer(this.bank.whooshLight, 0.28, r, profile.reverb, 0, p);
        this.playBuffer(this.bank.bowTwang, heavySwing ? 0.26 : 0.18, r, 0.16, 0, p);
        break;
      case 'baseball_bat':
        this.playBuffer(heavySwing ? this.bank.whooshHeavy : this.bank.whooshLight, heavySwing ? 0.44 : 0.34, r, profile.reverb, 0, p);
        break;
      case 'clock_rapier':
        this.playBuffer(this.bank.rapierChime, heavySwing ? 0.42 : 0.3, r, profile.reverb, 0, p);
        break;
      case 'ship_anchor':
        this.playBuffer(this.bank.whooshHeavy, heavySwing ? 0.46 : 0.36, r, profile.reverb, 0, p);
        this.playBuffer(this.bank.anchorChain, heavySwing ? 0.3 : 0.2, r * 1.15, profile.reverb, 0, p);
        break;
      case 'chain_whip':
        this.playBuffer(this.bank.whipCrack, heavySwing ? 0.44 : 0.34, r, profile.reverb, 0, p);
        break;
      case 'boss_greatsword':
        this.playBuffer(this.bank.greatswordCleave, heavySwing ? 0.52 : 0.38, r, profile.reverb, 0, p);
        break;
      case 'unarmed_flame':
        this.playBuffer(this.bank.emberBurst, heavySwing ? 0.36 : 0.24, r, profile.reverb, 0, p);
        break;
      case 'unarmed_mech':
        this.playBuffer(this.bank.whooshHeavy, 0.4, r, profile.reverb, 0, p);
        this.playTone(130 * jitter, 65, 0.08, 'triangle', 0.08, 0, 0.1, 0.004);
        break;
      case 'unarmed_gravity':
        this.playBuffer(this.bank.whooshHeavy, 0.34, r, profile.reverb, 0, p);
        this.playTone(180 * jitter, 72, 0.12, 'sine', 0.09, 0, 0.22, 0.006);
        break;
      default:
        this.playBuffer(
          heavySwing ? this.bank.whooshHeavy : this.bank.whooshLight,
          heavySwing ? 0.38 : 0.28,
          r,
          profile.reverb,
          0,
          p,
        );
        break;
    }
  }

  private playBodyImpact(heavy: boolean, jitter: number, profile: WeaponSoundProfile): void {
    if (!this.bank) return;
    const rate = (heavy ? profile.heavyRate : profile.hitRate) * jitter;
    switch (profile.id) {
      case 'volt_katana':
        this.playBuffer(this.bank.steelSlash, heavy ? 0.58 : 0.44, rate, profile.reverb);
        this.playBuffer(heavy ? this.bank.punchHeavy : this.bank.punchLight, heavy ? 0.48 : 0.34, jitter, 0.14);
        if (heavy) this.playBuffer(this.bank.steelClash, 0.32, 1.06 * jitter, 0.24, 0.006);
        break;
      case 'shadow_kunai':
        this.playBuffer(this.bank.kunaiFlick, heavy ? 0.56 : 0.44, rate, profile.reverb);
        this.playBuffer(this.bank.punchLight, heavy ? 0.48 : 0.34, 1.12 * jitter, 0.12);
        break;
      case 'pivot_spear':
        this.playBuffer(this.bank.spearThrust, heavy ? 0.62 : 0.48, rate, profile.reverb);
        this.playBuffer(heavy ? this.bank.punchHeavy : this.bank.kickSnap, heavy ? 0.44 : 0.32, jitter, 0.14);
        break;
      case 'frost_axe':
        this.playBuffer(this.bank.axeCleave, heavy ? 0.68 : 0.52, rate, profile.reverb);
        if (heavy) this.playCrystalShatter(1420 * jitter, 0.14, 0.06, 0.008);
        break;
      case 'wind_chakram':
        this.playBuffer(this.bank.chakramZip, heavy ? 0.54 : 0.42, rate, profile.reverb);
        this.playBuffer(heavy ? this.bank.punchHeavy : this.bank.punchLight, heavy ? 0.4 : 0.3, jitter, 0.14);
        break;
      case 'wire_mallet':
        this.playBuffer(this.bank.malletClang, heavy ? 0.7 : 0.54, rate, profile.reverb);
        if (heavy) this.playBuffer(this.bank.heavySlam, 0.42, 0.9 * jitter, 0.18, 0.006);
        break;
      case 'cloud_staff':
        this.playBuffer(this.bank.staffCrack, heavy ? 0.68 : 0.52, rate, profile.reverb);
        if (heavy) this.playBuffer(this.bank.punchHeavy, 0.36, 0.92 * jitter, 0.14);
        break;
      case 'brush_bow':
        this.playBuffer(this.bank.bowTwang, heavy ? 0.56 : 0.42, rate, profile.reverb);
        this.playBuffer(heavy ? this.bank.kickSnap : this.bank.punchLight, heavy ? 0.42 : 0.32, 1.05 * jitter, 0.14);
        break;
      case 'baseball_bat':
        this.playBuffer(this.bank.batCrack, heavy ? 0.72 : 0.56, rate, profile.reverb);
        if (heavy) this.playBuffer(this.bank.punchHeavy, 0.4, 0.95 * jitter, 0.16, 0.004);
        break;
      case 'clock_rapier':
        this.playBuffer(this.bank.rapierChime, heavy ? 0.6 : 0.48, rate, profile.reverb);
        this.playBuffer(heavy ? this.bank.kickSnap : this.bank.punchLight, heavy ? 0.42 : 0.32, 1.08 * jitter, 0.14);
        break;
      case 'ship_anchor':
        this.playBuffer(this.bank.anchorChain, heavy ? 0.72 : 0.56, rate, profile.reverb);
        this.playBuffer(this.bank.heavySlam, heavy ? 0.48 : 0.32, 0.84 * jitter, 0.22, 0.006);
        break;
      case 'chain_whip':
        this.playBuffer(this.bank.whipCrack, heavy ? 0.68 : 0.54, rate, profile.reverb);
        this.playBuffer(heavy ? this.bank.kickSnap : this.bank.punchLight, heavy ? 0.36 : 0.26, 1.04 * jitter, 0.14, 0.025);
        break;
      case 'boss_greatsword':
        this.playBuffer(this.bank.greatswordCleave, heavy ? 0.74 : 0.58, rate, profile.reverb);
        this.playBuffer(this.bank.steelClash, heavy ? 0.38 : 0.24, 0.76 * jitter, 0.28, 0.008);
        break;
      case 'unarmed_flame':
        this.playBuffer(this.bank.emberBurst, heavy ? 0.64 : 0.48, rate, profile.reverb);
        this.playBuffer(heavy ? this.bank.punchHeavy : this.bank.punchLight, heavy ? 0.44 : 0.32, jitter, 0.14);
        break;
      case 'unarmed_mech':
        this.playBuffer(this.bank.heavySlam, heavy ? 0.64 : 0.46, rate, profile.reverb);
        this.playBuffer(this.bank.shieldClang, heavy ? 0.34 : 0.22, 0.88 * jitter, 0.18, 0.005);
        break;
      case 'unarmed_glove':
        this.playBuffer(heavy ? this.bank.punchHeavy : this.bank.punchLight, heavy ? 0.72 : 0.58, rate, profile.reverb);
        this.playBuffer(this.bank.blockThud, heavy ? 0.36 : 0.24, 0.82 * jitter, 0.12);
        break;
      case 'unarmed_sumo':
        this.playBuffer(this.bank.heavySlam, heavy ? 0.6 : 0.42, rate, profile.reverb);
        this.playBuffer(this.bank.punchHeavy, heavy ? 0.48 : 0.38, 0.84 * jitter, 0.14);
        break;
      case 'unarmed_prism':
        this.playBuffer(heavy ? this.bank.punchHeavy : this.bank.kickSnap, heavy ? 0.56 : 0.44, rate, profile.reverb);
        this.playCrystalShatter(1650 * jitter, 0.1, 0.05, 0);
        break;
      case 'unarmed_optic':
        this.playBuffer(heavy ? this.bank.punchHeavy : this.bank.kickSnap, heavy ? 0.56 : 0.44, rate, profile.reverb);
        this.playNoiseSweep(0.065, 2100 * jitter, 580, heavy ? 0.15 : 0.09, 'bandpass', 1.8, 'grit', 0, 0.14, 0.002);
        break;
      case 'unarmed_gravity':
        this.playBuffer(heavy ? this.bank.punchHeavy : this.bank.kickSnap, heavy ? 0.58 : 0.44, rate, profile.reverb);
        this.playTone(160 * jitter, 46, 0.16, 'sine', heavy ? 0.18 : 0.12, 0, 0.24, 0.004);
        break;
      case 'unarmed_karate':
      case 'unarmed_sprint':
        this.playBuffer(heavy ? this.bank.kickSnap : this.bank.punchLight, heavy ? 0.64 : 0.52, rate, profile.reverb);
        break;
      case 'unarmed_frost':
        this.playBuffer(heavy ? this.bank.kickSnap : this.bank.punchLight, heavy ? 0.62 : 0.5, rate, profile.reverb);
        if (heavy) this.playNoiseSweep(0.08, 2800 * jitter, 900, 0.11, 'bandpass', 1.4, 'grit', 0, 0.16, 0.002);
        break;
      default:
        this.playBuffer(
          heavy ? this.bank.punchHeavy : Math.random() > 0.42 ? this.bank.punchLight : this.bank.kickSnap,
          heavy ? 0.66 : 0.54,
          rate,
          heavy ? 0.18 : 0.12,
        );
        break;
    }
  }

  public playFootstep(heavy = false): void {
    if (!this.ready) return;
    const jitter = 0.88 + Math.random() * 0.24;
    if (heavy) {
      this.playTone(76 * jitter, 30, 0.075, 'sine', 0.11, 0, 0.06, 0.003);
      this.playNoiseSweep(0.055, 360 * jitter, 110, 0.075, 'lowpass', 0.9, 'pink', 0, 0.06, 0.003);
    } else {
      this.playNoiseSweep(0.036, 520 * jitter, 160, 0.048, 'bandpass', 1.1, 'pink', 0, 0.05, 0.002);
      this.playTone(108 * jitter, 52, 0.03, 'sine', 0.036, 0, 0.04, 0.002);
    }
  }

  public playLand(heavy = false): void {
    if (!this.ready || !this.bank) return;
    const jitter = 0.9 + Math.random() * 0.2;
    this.playBuffer(this.bank.blockThud, heavy ? 0.34 : 0.2, (heavy ? 0.7 : 0.9) * jitter, 0.1);
    this.playNoiseSweep(heavy ? 0.1 : 0.06, 420 * jitter, 110, heavy ? 0.14 : 0.08, 'lowpass', 1.0, 'pink', 0, 0.07, 0.003);
  }

  public playUiClick(confirm = false): void {
    this.unlock();
    if (!this.ready || !this.bank) return;
    this.playBuffer(confirm ? this.bank.uiConfirm : this.bank.uiTick, confirm ? 0.24 : 0.2, 0.97 + Math.random() * 0.06, 0.08);
  }

  public playEvent(ev: SimEvent): void {
    if (!this.ready || !this.bank) return;
    const jitter = 0.92 + Math.random() * 0.16;
    const profile = getWeaponSoundProfile(ev.archetype);
    this.currentPan = Math.max(-0.72, Math.min(0.72, (ev.x ?? 0) / 10.5));

    switch (ev.type) {
      case 'swing':
        this.playWeaponSwing(profile, (ev.intensity ?? 0.5) > 0.7, jitter);
        break;
      case 'hit':
        this.playBodyImpact(false, jitter, profile);
        break;
      case 'heavyHit':
        this.playBodyImpact(true, jitter, profile);
        break;
      case 'block':
        this.playBuffer(this.bank.blockThud, 0.42, jitter, 0.14);
        if (profile.id === 'baseball_bat' || profile.id === 'cloud_staff') {
          this.playBuffer(profile.id === 'baseball_bat' ? this.bank.batCrack : this.bank.staffCrack, 0.28, 1.08 * jitter, 0.16);
        } else if (profile.id === 'ship_anchor') {
          this.playBuffer(this.bank.anchorChain, 0.3, 0.92 * jitter, 0.22);
        } else if (profile.id === 'chain_whip') {
          this.playBuffer(this.bank.whipCrack, 0.26, 1.05 * jitter, 0.18);
        } else if (profile.metallic) {
          this.playBuffer(this.bank.steelClash, 0.24, profile.hitRate * jitter, 0.2);
        }
        break;
      case 'parry':
        this.playBuffer(this.bank.steelClash, 0.62, 0.96 * jitter, 0.34);
        this.playBuffer(this.bank.punchHeavy, 0.32, 1.08 * jitter, 0.14);
        break;
      case 'shieldHit':
        this.playBuffer(this.bank.shieldClang, 0.48, jitter, 0.2);
        this.playBuffer(this.bank.blockThud, 0.28, 0.95 * jitter, 0.12);
        break;
      case 'shieldBreak':
        this.playBuffer(this.bank.heavySlam, 0.54, 0.88 * jitter, 0.26);
        this.playBuffer(this.bank.shieldClang, 0.42, 0.76 * jitter, 0.28, 0.008);
        this.playNoiseSweep(0.24, 2400, 620, 0.2, 'bandpass', 1.2, 'grit', 0, 0.26, 0.002);
        break;
      case 'clash':
        if (ev.isWeaponClash) {
          this.playBuffer(this.bank.steelClash, 0.76, 0.88 * jitter, 0.42);
          this.playBuffer(this.bank.steelClash, 0.48, 1.12 * jitter, 0.36, 0.015);
          this.playBuffer(this.bank.heavySlam, 0.3, 1.04 * jitter, 0.2, 0.004);
        } else {
          this.playBuffer(this.bank.steelClash, 0.54, 0.9 * jitter, 0.34);
          this.playBuffer(this.bank.heavySlam, 0.44, 0.88 * jitter, 0.24);
        }
        break;
      case 'jump':
        this.playBuffer(this.bank.whooshLight, 0.2, 1.18 * jitter, 0.08);
        this.playNoiseSweep(0.045, 460 * jitter, 170, 0.06, 'bandpass', 1.0, 'pink', 0, 0.05, 0.003);
        break;
      case 'jumpPad':
        this.playBuffer(this.bank.jumpPad, 0.54, jitter, 0.2);
        break;
      case 'wallJump':
        this.playBuffer(this.bank.blockThud, 0.28, 1.15 * jitter, 0.1);
        this.playBuffer(this.bank.whooshLight, 0.22, 1.24 * jitter, 0.1, 0.01);
        break;
      case 'slide':
        this.playNoiseSweep(0.22, 1180 * jitter, 280, 0.14, 'bandpass', 1.1, 'pink', 0, 0.1, 0.008);
        break;
      case 'mantle':
        this.playBuffer(this.bank.blockThud, 0.22, 1.02 * jitter, 0.08);
        break;
      case 'dash':
        this.playBuffer(this.bank.whooshHeavy, 0.38, 1.16 * jitter, 0.14);
        break;
      case 'teleport':
        this.playBuffer(this.bank.whooshHeavy, 0.34, 1.38 * jitter, 0.22);
        this.playTone(150 * jitter, 52, 0.14, 'sine', 0.14, 0, 0.18, 0.003);
        break;
      case 'trapCast':
        this.playBuffer(this.bank.whooshLight, 0.26, 1.05 * jitter, 0.16);
        this.playBuffer(this.bank.blockThud, 0.2, 1.15 * jitter, 0.12);
        break;
      case 'trapHit':
        this.playBuffer(this.bank.steelClash, 0.32, 0.86 * jitter, 0.2);
        this.playBuffer(this.bank.punchLight, 0.4, 0.94 * jitter, 0.14);
        break;
      case 'frostFreeze':
        this.playCrystalShatter(1480 * jitter, 0.2, 0.08, 0);
        this.playCrystalShatter(1960 * jitter, 0.16, 0.06, 0.028);
        this.playNoiseSweep(0.18, 3200, 950, 0.12, 'bandpass', 1.4, 'grit', 0, 0.24, 0.003);
        break;
      case 'timeSlow':
        this.playBuffer(this.bank.rapierChime, 0.34, 0.78 * jitter, 0.32);
        this.playTone(260, 36, 0.42, 'sine', 0.22, 0, 0.36, 0.008);
        this.playNoiseSweep(0.28, 1100, 140, 0.12, 'lowpass', 1.3, 'pink', 0, 0.28, 0.01);
        break;
      case 'chainLightning':
        this.playNoiseSweep(0.065, 2900 * jitter, 720, 0.18, 'bandpass', 1.8, 'grit', 0, 0.22, 0.002);
        this.playNoiseSweep(0.075, 3400 * jitter, 980, 0.14, 'bandpass', 1.6, 'grit', 0.04, 0.22, 0.002);
        this.playBuffer(this.bank.punchHeavy, 0.34, 1.12 * jitter, 0.18);
        break;
      case 'projectileCast':
        if (profile.id === 'brush_bow') {
          this.playBuffer(this.bank.bowTwang, 0.5, 1.05 * jitter, 0.18);
          this.playBuffer(this.bank.whooshLight, 0.28, 1.35 * jitter, 0.14, 0.01);
        } else if (profile.id === 'wind_chakram') {
          this.playBuffer(this.bank.chakramZip, 0.5, 1.04 * jitter, 0.2);
        } else if (profile.id === 'unarmed_flame') {
          this.playBuffer(this.bank.emberBurst, 0.5, 1.0 * jitter, 0.2);
        } else if (profile.id === 'volt_katana') {
          this.playBuffer(this.bank.steelSlash, 0.46, 0.96 * jitter, 0.22);
          this.playNoiseSweep(0.09, 2800 * jitter, 750, 0.15, 'bandpass', 1.8, 'grit', 0, 0.2, 0.002);
        } else if (profile.id === 'cloud_staff') {
          this.playBuffer(this.bank.staffCrack, 0.42, 0.95 * jitter, 0.2);
          this.playBuffer(this.bank.whooshHeavy, 0.34, 1.15 * jitter, 0.2);
        } else if (profile.id === 'boss_greatsword') {
          this.playBuffer(this.bank.greatswordCleave, 0.52, 0.85 * jitter, 0.28);
        } else {
          this.playBuffer(this.bank.whooshHeavy, 0.34, 1.2 * jitter, 0.18);
          this.playBuffer(this.bank.blockThud, 0.2, 1.05 * jitter, 0.14);
        }
        break;
      case 'grab':
        if (ev.propKind === 'pipe') {
          this.playBuffer(this.bank.pipeClang, 0.32, 1.2 * jitter, 0.12);
        } else {
          this.playBuffer(this.bank.blockThud, 0.36, 0.9 * jitter, 0.1);
        }
        break;
      case 'throw':
        this.playBuffer(this.bank.whooshHeavy, 0.46, (ev.propKind === 'pipe' ? 1.15 : 0.92) * jitter, 0.16);
        break;
      case 'propHit':
        if (ev.propKind === 'pipe') {
          this.playBuffer(this.bank.pipeClang, 0.42, jitter, 0.18);
        } else if (ev.propKind === 'crate' || ev.propKind === 'desk') {
          this.playBuffer(this.bank.staffCrack, 0.36, (ev.propKind === 'desk' ? 0.78 : 0.94) * jitter, 0.14);
        } else {
          this.playBuffer(this.bank.blockThud, 0.32, (ev.propKind === 'glass' ? 1.32 : 0.84) * jitter, 0.14);
        }
        break;
      case 'propBreak':
        if (ev.propKind === 'glass') {
          for (let i = 0; i < 3; i++) {
            this.playCrystalShatter(1550 + Math.random() * 900, 0.13, 0.055, i * 0.022);
          }
          this.playNoiseSweep(0.22, 3600, 1100, 0.16, 'bandpass', 1.2, 'grit', 0, 0.26, 0.002);
        } else if (ev.propKind === 'pipe') {
          this.playBuffer(this.bank.pipeClang, 0.56, 0.88 * jitter, 0.24);
          this.playBuffer(this.bank.heavySlam, 0.34, 1.05 * jitter, 0.18);
        } else {
          this.playBuffer(this.bank.staffCrack, 0.48, 0.82 * jitter, 0.18);
          this.playBuffer(this.bank.heavySlam, 0.44, 1.1 * jitter, 0.2);
        }
        break;
      case 'weaponPlant':
        // Cinema sword/staff ground plunge + Hollywood sub-bass braam + heavy earth slam
        this.playBuffer(this.bank.awakeningBraam, 0.62, 0.98 * jitter, 0.34, 0, this.currentPan * 0.5);
        this.playBuffer(this.bank.steelClash, 0.54, 0.82 * jitter, 0.32, 0, this.currentPan);
        this.playBuffer(this.bank.heavySlam, 0.62, 0.9 * jitter, 0.26, 0.008, this.currentPan);
        break;
      case 'clutchAwaken':
        // Cinema Last-20% Awakening braam + character weapon flourish!
        this.playBuffer(this.bank.awakeningBraam, 0.66, 1.0 * jitter, 0.36, 0, this.currentPan * 0.5);
        this.playWeaponSwing(profile, true, jitter);
        break;
      case 'perfectDodge':
        // Silky slow-mo cinema air-slip
        this.playBuffer(this.bank.perfectDodgeSwoosh, 0.58, jitter, 0.26, 0, this.currentPan);
        break;
      case 'finisher':
        this.playBodyImpact(true, jitter, profile);
        this.playBuffer(this.bank.koImpact, 0.64, 1.06 * jitter, 0.32);
        break;
      case 'ko':
        this.playBuffer(this.bank.koImpact, 0.82, 0.96, 0.38);
        this.playBuffer(this.bank.steelClash, 0.26, 0.78, 0.34, 0.012);
        break;
      case 'ringOut':
        this.playBuffer(this.bank.whooshHeavy, 0.5, 0.62, 0.3);
        this.playBuffer(this.bank.koImpact, 0.68, 0.84, 0.36, 0.12);
        break;
      case 'roundStart':
        this.playBuffer(this.bank.taikoDrum, 0.48, 0.94, 0.24, 0);
        this.playBuffer(this.bank.taikoDrum, 0.56, 1.12, 0.28, 0.13);
        break;
      case 'roundEnd':
        this.playBuffer(this.bank.taikoDrum, 0.52, 0.88, 0.26, 0);
        this.playBuffer(this.bank.taikoDrum, 0.46, 1.08, 0.28, 0.12);
        this.playBuffer(this.bank.taikoDrum, 0.58, 1.24, 0.32, 0.24);
        break;
    }
  }

  public playShopBuy(): void {
    this.unlock();
    if (!this.ready || !this.bank) return;
    this.playBuffer(this.bank.uiConfirm, 0.3, 1.02, 0.14);
    this.playBuffer(this.bank.taikoDrum, 0.24, 1.28, 0.16, 0.04);
  }

  public playRewardClaim(): void {
    this.unlock();
    if (!this.ready || !this.bank) return;
    this.playBuffer(this.bank.taikoDrum, 0.32, 1.0, 0.2, 0);
    this.playBuffer(this.bank.taikoDrum, 0.36, 1.22, 0.24, 0.09);
    this.playBuffer(this.bank.uiConfirm, 0.3, 1.1, 0.2, 0.16);
  }
}
