import { FighterArchetype, SimEvent } from '../sim/types';

type WeaponAudioFamily =
  | 'blade'
  | 'axe'
  | 'chakram'
  | 'heavy'
  | 'staff'
  | 'bow'
  | 'flame'
  | 'cyber'
  | 'unarmed';

function getWeaponFamily(arch?: FighterArchetype): WeaponAudioFamily {
  switch (arch) {
    case 'stormblade':
    case 'shadow':
    case 'pivot_lance':
      return 'blade';
    case 'frost_axe':
      return 'axe';
    case 'wind_chakram':
      return 'chakram';
    case 'yellow':
    case 'ironbot':
    case 'boss_prime':
      return 'heavy';
    case 'sunmonk':
      return 'staff';
    case 'ink':
      return 'bow';
    case 'pyro_fist':
      return 'flame';
    case 'prism_striker':
    case 'optic_scout':
      return 'cyber';
    default:
      return 'unarmed';
  }
}

interface FoleySampleBank {
  punchLight: AudioBuffer;
  punchHeavy: AudioBuffer;
  kickSnap: AudioBuffer;
  steelSlash: AudioBuffer;
  steelClash: AudioBuffer;
  staffCrack: AudioBuffer;
  axeCleave: AudioBuffer;
  chakramZip: AudioBuffer;
  emberBurst: AudioBuffer;
  heavySlam: AudioBuffer;
  whooshLight: AudioBuffer;
  whooshHeavy: AudioBuffer;
  blockThud: AudioBuffer;
  shieldClang: AudioBuffer;
  jumpPad: AudioBuffer;
  koImpact: AudioBuffer;
  taikoDrum: AudioBuffer;
  uiTick: AudioBuffer;
  uiConfirm: AudioBuffer;
}

function softClip(x: number, drive = 1.75): number {
  return Math.tanh(x * drive) / Math.tanh(drive);
}

/**
 * Procedural Studio Martial-Arts Foley Synthesizer
 * Builds visceral, grounded, aggressive fighting-game impacts, wind whooshes,
 * forged iron/steel slashes, and dry wood/stone footsteps — zero squeaky beeps.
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

  // 1. Aggressive Martial-Arts Light Punch (tight leather-flesh crack + deep chest punch)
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

  // 2. Heavy Martial-Arts Body Smash (bone crunch + deep sub chest impact + heavy slap)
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

  // 3. Visceral Whip-Kick Impact (heavy shin/boot smack + taut low punch)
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

  // 4. Gritty Forged Steel Slash (sharp air tear + dark iron edge rasp, zero shrill squeak)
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
    return softClip(airCut + darkSteel, 1.5) * 0.88;
  });

  // 5. Forged Iron-on-Iron Blade Clash (weighty metallic clang + gritty spark burst, no piercing squeal)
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

  // 5b. Hardwood Bo-Staff Whack (dry oak resonance + sharp wooden crack)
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

  // 5c. Heavy Battle-Axe Cleave (brutal iron chop + deep chest weight)
  let axA = 0;
  const axeCleave = makeBuf(0.32, (t, i) => {
    const n = rand(i + 499);
    axA += (n - axA) * 0.2;
    const chop = axA * Math.exp(-t * 20) * 1.85;
    const subPhase = 2 * Math.PI * (30 * t + (92 / 18) * (1 - Math.exp(-t * 18)));
    const weight = Math.sin(subPhase) * Math.exp(-t * 11) * 1.2;
    const iron =
      (Math.sin(2 * Math.PI * 640 * t) * 0.22 + Math.sin(2 * Math.PI * 1180 * t) * 0.14) * Math.exp(-t * 22);
    return softClip(chop + weight + iron, 1.85) * 0.95;
  });

  // 5d. Spinning Wind Chakram Slice (fast rushing blade flutter, mid-range dark steel)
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

  // 5e. Blaze Ember Burst (deep punchy fire whoosh + dry crackle)
  let emA = 0;
  const emberBurst = makeBuf(0.27, (t, i) => {
    const n = rand(i + 533);
    emA += (n - emA) * 0.15;
    const flame = emA * Math.sin(Math.min(1, t / 0.035) * Math.PI * 0.5) * Math.exp(-t * 12) * 1.9;
    const crackle = Math.abs(n) > 0.88 ? n * Math.exp(-t * 20) * 0.55 : 0;
    const pop = Math.sin(2 * Math.PI * (48 * t + 2.2 * (1 - Math.exp(-t * 26)))) * Math.exp(-t * 14) * 0.95;
    return softClip(flame + crackle + pop, 1.75) * 0.94;
  });

  // 6. Heavy Hammer / Titan Slam (earthquake sub impact + stone gravel crunch)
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

  // 7. Fast Martial-Arts Air Whoosh (clean cloth & fist air cut)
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

  // 8. Heavy Weapon / Roundhouse Air Whoosh (deep swirling air rush)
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

  // 9. Solid Guard / Block Thud (heavy damped forearm & body brace)
  let btA = 0;
  const blockThud = makeBuf(0.15, (t, i) => {
    const n = rand(i + 881);
    btA += (n - btA) * 0.18;
    const thud = Math.sin(2 * Math.PI * (128 * Math.exp(-t * 18) + 54) * t) * Math.exp(-t * 24) * 0.92;
    const scrape = btA * Math.exp(-t * 48) * 1.15;
    return softClip(thud + scrape, 1.55) * 0.9;
  });

  // 9b. Solid Buckler / Aegis Shield Absorb Clang (deep iron shield impact, zero high chime)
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

  // 10. Pneumatic Arena Jump-Pad Launch (punchy deep air piston + wind burst, zero cartoon spring chirp!)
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

  // 11. Cinematic KO Impact Boom (deep shockwave + low bronze shudder)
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

  // 12. Warm Martial Taiko Drum Strike (for round start / end / reward — zero electronic beep!)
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

  // 13. Subtle Mechanical Wood/Stone UI Click (zero high beep)
  let utA = 0;
  const uiTick = makeBuf(0.038, (t, i) => {
    const n = rand(i + 1223);
    utA += (n - utA) * 0.28;
    const tap = Math.sin(2 * Math.PI * 340 * t) * Math.exp(-t * 165) * 0.52;
    const click = utA * Math.exp(-t * 320) * 0.55;
    return (tap + click) * 0.72;
  });

  // 14. Clean Mechanical Wood/Bronze UI Confirm (warm grounded dual tap)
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
    steelClash,
    staffCrack,
    axeCleave,
    chakramZip,
    emberBurst,
    heavySlam,
    whooshLight,
    whooshHeavy,
    blockThud,
    shieldClang,
    jumpPad,
    koImpact,
    taikoDrum,
    uiTick,
    uiConfirm,
  };
}

export class SoundSynth {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private dryBus: GainNode | null = null;
  private wetBus: GainNode | null = null;
  private whiteNoise: AudioBuffer | null = null;
  private pinkNoise: AudioBuffer | null = null;
  private gritNoise: AudioBuffer | null = null;
  private bank: FoleySampleBank | null = null;
  public muted = false;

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
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.92, this.ctx.currentTime, 0.02);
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

    const dry = ctx.createGain();
    dry.gain.setValueAtTime(1.0, ctx.currentTime);

    // Tight dry martial-arts dojo room impulse (short, crisp, grounded)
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

  private route(node: AudioNode, reverbSend = 0.14): void {
    if (!this.dryBus || !this.wetBus || !this.ctx) return;
    node.connect(this.dryBus);
    if (reverbSend > 0.01) {
      const send = this.ctx.createGain();
      send.gain.setValueAtTime(reverbSend, this.ctx.currentTime);
      node.connect(send);
      send.connect(this.wetBus);
    }
  }

  private playBuffer(
    buf: AudioBuffer,
    volume: number,
    rate = 1.0,
    reverb = 0.14,
    delay = 0,
  ): void {
    if (!this.ready || !this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.setValueAtTime(Math.max(0.45, Math.min(2.2, rate)), now);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    src.connect(gain);
    this.route(gain, reverb);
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

  // Strictly reserved for rare frost ice crystal / glass shatter foley only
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

  private playBodyImpact(heavy: boolean, jitter: number, family: WeaponAudioFamily): void {
    if (!this.bank) return;
    if (family === 'blade') {
      this.playBuffer(this.bank.steelSlash, heavy ? 0.58 : 0.44, (heavy ? 0.86 : 1.04) * jitter, 0.2);
      this.playBuffer(heavy ? this.bank.punchHeavy : this.bank.punchLight, heavy ? 0.5 : 0.36, jitter, 0.14);
      if (heavy) {
        this.playBuffer(this.bank.steelClash, 0.3, 1.05 * jitter, 0.24, 0.006);
      }
    } else if (family === 'axe') {
      this.playBuffer(this.bank.axeCleave, heavy ? 0.68 : 0.5, (heavy ? 0.88 : 1.04) * jitter, 0.22);
      if (heavy) this.playBuffer(this.bank.punchHeavy, 0.38, 0.86 * jitter, 0.16, 0.005);
    } else if (family === 'chakram') {
      this.playBuffer(this.bank.chakramZip, heavy ? 0.54 : 0.4, (heavy ? 0.92 : 1.08) * jitter, 0.18);
      this.playBuffer(heavy ? this.bank.punchHeavy : this.bank.punchLight, heavy ? 0.4 : 0.3, jitter, 0.14);
    } else if (family === 'heavy') {
      this.playBuffer(this.bank.heavySlam, heavy ? 0.66 : 0.46, (heavy ? 0.9 : 1.08) * jitter, 0.22);
      this.playBuffer(this.bank.punchHeavy, heavy ? 0.44 : 0.28, 0.86 * jitter, 0.14);
    } else if (family === 'staff') {
      this.playBuffer(this.bank.staffCrack, heavy ? 0.66 : 0.5, (heavy ? 0.88 : 1.06) * jitter, 0.18);
      if (heavy) this.playBuffer(this.bank.punchHeavy, 0.38, 0.92 * jitter, 0.14);
    } else if (family === 'flame') {
      this.playBuffer(this.bank.emberBurst, heavy ? 0.64 : 0.48, (heavy ? 0.88 : 1.06) * jitter, 0.2);
      this.playBuffer(heavy ? this.bank.punchHeavy : this.bank.punchLight, heavy ? 0.44 : 0.32, jitter, 0.14);
    } else if (family === 'cyber') {
      this.playBuffer(heavy ? this.bank.punchHeavy : this.bank.kickSnap, heavy ? 0.58 : 0.44, 0.98 * jitter, 0.16);
      this.playNoiseSweep(0.07, 1900 * jitter, 520, heavy ? 0.16 : 0.1, 'bandpass', 1.8, 'grit', 0, 0.16, 0.002);
    } else {
      // Aggressive, meaty martial-arts fist & kick impacts
      this.playBuffer(
        heavy ? this.bank.punchHeavy : Math.random() > 0.42 ? this.bank.punchLight : this.bank.kickSnap,
        heavy ? 0.66 : 0.54,
        jitter,
        heavy ? 0.18 : 0.12,
      );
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
    const family = getWeaponFamily(ev.archetype);

    switch (ev.type) {
      case 'swing': {
        const heavySwing = (ev.intensity ?? 0.5) > 0.7;
        if (family === 'blade') {
          this.playBuffer(this.bank.steelSlash, heavySwing ? 0.42 : 0.28, (heavySwing ? 0.86 : 1.06) * jitter, 0.18);
        } else if (family === 'axe') {
          this.playBuffer(this.bank.whooshHeavy, heavySwing ? 0.46 : 0.34, 0.78 * jitter, 0.18);
          this.playBuffer(this.bank.steelSlash, 0.22, 0.82 * jitter, 0.14);
        } else if (family === 'chakram') {
          this.playBuffer(this.bank.chakramZip, heavySwing ? 0.42 : 0.32, (heavySwing ? 0.9 : 1.08) * jitter, 0.16);
        } else if (family === 'staff') {
          this.playBuffer(heavySwing ? this.bank.whooshHeavy : this.bank.whooshLight, 0.36, 1.02 * jitter, 0.14);
        } else if (family === 'flame') {
          this.playBuffer(this.bank.emberBurst, heavySwing ? 0.36 : 0.24, 1.12 * jitter, 0.16);
        } else if (family === 'heavy') {
          this.playBuffer(this.bank.whooshHeavy, 0.42, 0.82 * jitter, 0.16);
        } else {
          this.playBuffer(
            heavySwing ? this.bank.whooshHeavy : this.bank.whooshLight,
            heavySwing ? 0.38 : 0.28,
            jitter,
            0.12,
          );
        }
        break;
      }
      case 'hit':
        this.playBodyImpact(false, jitter, family);
        break;
      case 'heavyHit':
        this.playBodyImpact(true, jitter, family);
        break;
      case 'block':
        this.playBuffer(this.bank.blockThud, 0.42, jitter, 0.14);
        if (family === 'blade' || family === 'axe' || family === 'chakram') {
          this.playBuffer(this.bank.steelClash, 0.24, 1.12 * jitter, 0.2);
        } else if (family === 'staff') {
          this.playBuffer(this.bank.staffCrack, 0.26, 1.1 * jitter, 0.14);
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
        // Pure athletic cloth-whoosh + subtle foot push-off — zero pitch beep!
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
        this.playTone(260, 36, 0.42, 'sine', 0.22, 0, 0.36, 0.008);
        this.playNoiseSweep(0.28, 1100, 140, 0.12, 'lowpass', 1.3, 'pink', 0, 0.28, 0.01);
        break;
      case 'chainLightning':
        this.playNoiseSweep(0.065, 2900 * jitter, 720, 0.18, 'bandpass', 1.8, 'grit', 0, 0.22, 0.002);
        this.playNoiseSweep(0.075, 3400 * jitter, 980, 0.14, 'bandpass', 1.6, 'grit', 0.04, 0.22, 0.002);
        this.playBuffer(this.bank.punchHeavy, 0.34, 1.12 * jitter, 0.18);
        break;
      case 'projectileCast':
        if (family === 'bow') {
          this.playTone(195 * jitter, 92, 0.13, 'triangle', 0.14, 0, 0.16, 0.002);
          this.playBuffer(this.bank.whooshLight, 0.3, 1.35 * jitter, 0.14, 0.01);
        } else if (family === 'chakram') {
          this.playBuffer(this.bank.chakramZip, 0.48, 1.04 * jitter, 0.2);
        } else if (family === 'flame') {
          this.playBuffer(this.bank.emberBurst, 0.48, 1.0 * jitter, 0.2);
        } else {
          this.playBuffer(this.bank.whooshHeavy, 0.34, 1.2 * jitter, 0.18);
          this.playBuffer(this.bank.blockThud, 0.2, 1.05 * jitter, 0.14);
        }
        break;
      case 'grab':
        this.playBuffer(this.bank.blockThud, 0.36, 0.9 * jitter, 0.1);
        break;
      case 'throw':
        this.playBuffer(this.bank.whooshHeavy, 0.46, 0.92 * jitter, 0.16);
        break;
      case 'propHit':
        this.playBuffer(this.bank.blockThud, 0.32, (ev.propKind === 'glass' ? 1.32 : 0.84) * jitter, 0.14);
        break;
      case 'propBreak':
        if (ev.propKind === 'glass') {
          for (let i = 0; i < 3; i++) {
            this.playCrystalShatter(1550 + Math.random() * 900, 0.13, 0.055, i * 0.022);
          }
          this.playNoiseSweep(0.22, 3600, 1100, 0.16, 'bandpass', 1.2, 'grit', 0, 0.26, 0.002);
        } else {
          this.playBuffer(this.bank.heavySlam, 0.48, 1.12 * jitter, 0.2);
        }
        break;
      case 'weaponPlant':
        // Grounded forged-steel ground plunge + heavy earth slam
        this.playBuffer(this.bank.steelClash, 0.54, 0.82 * jitter, 0.32);
        this.playBuffer(this.bank.heavySlam, 0.62, 0.9 * jitter, 0.26, 0.008);
        this.playBuffer(this.bank.taikoDrum, 0.44, 0.86 * jitter, 0.28, 0.02);
        break;
      case 'finisher':
        this.playBuffer(this.bank.koImpact, 0.66, 1.06 * jitter, 0.32);
        this.playBuffer(this.bank.steelClash, 0.38, 0.84 * jitter, 0.34, 0.014);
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
        // Deep martial-arts dojo taiko drum double-strike (zero chime beep)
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
