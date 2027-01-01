import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  buildHudSnapshot,
  computeAiInput,
  createEmptyInput,
  createSimState,
  getActiveHitbox,
  getHurtbox,
  resetRound,
  RING_OUT_Y,
  stepSim,
} from './engine';
import {
  createInitialProps,
  getArenaFloorSegments,
  getArenaHalfWidth,
  getArenaJumpPads,
  getArenaLadders,
  getArenaPlatforms,
} from './arena';
import { SKIN_CATALOG } from './arsenal';
import { getMoveData } from './frameData';
import { ALL_FIGHTER_ROSTER, BOSS_FIGHTER_META, computeFighterRadarProfile, FIGHTER_ROSTER, getFighterMeta } from './roster';
import { ALL_MAPS, buildGauntletOpponents, createQuickMatchStage, getGauntletStage, getStageConfig, TOTAL_CAMPAIGN_STAGES } from './campaign';
import {
  ANIMATION_CATALOG_COUNT,
  computeFighterPose,
  FighterPoseTarget,
  getMotionFamily,
  GROUPED_STATE_ANIMATIONS_COUNT,
  MOTION_FAMILY_COUNT,
} from '../three/fighterAnimations';
import { isRtlLanguage, LANGUAGE_LIST, LANGUAGE_NAMES, TRANSLATIONS } from '../i18n';
import {
  applyMatchRewards,
  buyOrEquipShield,
  claimDailyReward,
  claimMilestone,
  computePlayerStatModifiers,
  createDefaultAiProfile,
  createDefaultProgress,
  getPlayerLoadout,
  loadProgress,
  purchaseUpgrade,
  saveProgress,
  startGauntletRun,
  updateAiProfile,
  updateAiProfileRound,
} from './progression';

function clearBanner(sim: ReturnType<typeof createSimState>) {
  sim.roundBannerFrames = 0;
}

test('roster has 24 completely distinct playable characters (13 2D + 11 3D) plus unselectable Boss Omega Prime, zero halos', () => {
  const count3d = FIGHTER_ROSTER.filter((f) => f.dimension === '3d').length;
  const count2d = FIGHTER_ROSTER.filter((f) => f.dimension === '2d').length;
  assert.equal(FIGHTER_ROSTER.length, 24);
  assert.equal(count3d, 11);
  assert.equal(count2d, 13);
  assert.equal(BOSS_FIGHTER_META.id, 'boss_prime');
  assert.equal(BOSS_FIGHTER_META.playable, false);
  assert.ok(BOSS_FIGHTER_META.bodyScale > 1.15);
  assert.equal(ALL_FIGHTER_ROSTER.length, 25);

  const brawler = FIGHTER_ROSTER.find((f) => f.id === 'brawler')!;
  assert.equal(brawler.dimension, '2d');
  assert.equal(brawler.name, 'Boxer');
  assert.equal(brawler.color, 0xf97316);
  const sunmonk = FIGHTER_ROSTER.find((f) => f.id === 'sunmonk')!;
  assert.equal(sunmonk.dimension, '3d');
  const signMan = FIGHTER_ROSTER.find((f) => f.id === 'pictogram')!;
  assert.equal(signMan.name, 'Zeichenmann');
  assert.equal(signMan.frameStepFps, 5);
  assert.equal(signMan.rigStyle, 'sketch_frame');
  assert.equal(signMan.canSlide, false);
  assert.equal(signMan.canDash, false);
  const ink = FIGHTER_ROSTER.find((f) => f.id === 'ink')!;
  assert.equal(ink.rigStyle, 'thin_wire');
  const voxelRed = FIGHTER_ROSTER.find((f) => f.id === 'crimson')!;
  assert.equal(voxelRed.rigStyle, 'voxel_retro');
  assert.equal(voxelRed.color, 0xdc2626);
  for (const f of ALL_FIGHTER_ROSTER) {
    assert.ok(f.ability && f.rigStyle && f.lineThickness > 0, `${f.id} must define ability & rigStyle`);
    assert.ok(f.fightStyle && typeof f.canSlide === 'boolean' && typeof f.canDash === 'boolean', `${f.id} must define fightStyle, canSlide & canDash`);
    assert.ok(f.baseHp >= 110 && f.powerMult > 0 && f.kbScale > 0, `${f.id} must define fair individual HP/power/kb stats`);
    assert.ok(f.moveSpeedMult > 0 && f.jumpMult > 0 && f.hurtW > 0 && f.hurtH > 0, `${f.id} must define physical traits`);
    assert.equal('hasHalo' in f, false, `${f.id} must not have a halo`);
  }
});

test('non-sliding and non-dashing fighters respect movement restrictions', () => {
  const slideIn = createEmptyInput();
  slideIn.slidePressed = true;
  const dashIn = createEmptyInput();
  dashIn.dashPressed = true;

  const botSim = createSimState('quick', 'ironbot', 'brawler', createQuickMatchStage('ironbot', 0, 0.2));
  clearBanner(botSim);
  stepSim(botSim, slideIn, createEmptyInput());
  assert.notEqual(botSim.fighters[0].state, 'slide', 'ironbot must not be allowed to slide');
  stepSim(botSim, dashIn, createEmptyInput());
  assert.notEqual(botSim.fighters[0].state, 'dash', 'ironbot must not be allowed to dash');

  const signSim = createSimState('quick', 'pictogram', 'brawler', createQuickMatchStage('pictogram', 0, 0.2));
  clearBanner(signSim);
  stepSim(signSim, dashIn, createEmptyInput());
  assert.notEqual(signSim.fighters[0].state, 'dash', 'Zeichenmann must not be allowed to dash');

  const brawlerSim = createSimState('quick', 'brawler', 'ironbot', createQuickMatchStage('brawler', 0, 0.2));
  clearBanner(brawlerSim);
  stepSim(brawlerSim, slideIn, createEmptyInput());
  assert.equal(brawlerSim.fighters[0].state, 'slide', 'brawler must be able to slide');

  const shadowSim = createSimState('quick', 'shadow', 'ironbot', createQuickMatchStage('shadow', 0, 0.2));
  clearBanner(shadowSim);
  stepSim(shadowSim, dashIn, createEmptyInput());
  assert.equal(shadowSim.fighters[0].state, 'dash', 'shadow must be able to dash');
});

test('arena has no blocking glass barrier walls and knockback stays bounded', () => {
  for (const m of ALL_MAPS) {
    const { props } = createInitialProps(1, m.theme);
    assert.equal(props.some((p) => p.kind === 'glass'), false, `${m.theme} must not contain glass barrier walls`);
  }
  const brawlerHeavy = getMoveData('brawler', 'heavy')!;
  assert.ok(brawlerHeavy.knockbackX <= 12, 'heavy punch knockback must not launch across whole map');
});

test('round intro emits 3-2-1-FIGHT countdown sequence before combat unlocks', () => {
  const sim = createSimState('quick', 'brawler', 'crimson', createQuickMatchStage('brawler', 0, 0.2));
  assert.equal(buildHudSnapshot(sim, 'playing', false).countdownText, '3');
  sim.roundBannerFrames = 90;
  assert.equal(buildHudSnapshot(sim, 'playing', false).countdownText, '2');
  sim.roundBannerFrames = 50;
  assert.equal(buildHudSnapshot(sim, 'playing', false).countdownText, '1');
  sim.roundBannerFrames = 20;
  assert.equal(buildHudSnapshot(sim, 'playing', false).countdownText, 'FIGHT!');
  sim.roundBannerFrames = 0;
  assert.equal(buildHudSnapshot(sim, 'playing', false).countdownText, '');
});

test('unarmed fighters stay bare-handed on light punches while armed weapon masters and finishers arc cleanly', () => {
  const brawlerJab = getMoveData('brawler', 'light1')!;
  assert.equal(brawlerJab.smearStyle, 'none');
  const stormKatana = getMoveData('stormblade', 'light1')!;
  assert.equal(stormKatana.smearStyle, 'slash');
  const thunderUpper = getMoveData('stormblade', 'light3')!;
  assert.equal(thunderUpper.smearStyle, 'lightning');
  const lanceUpper = getMoveData('pivot_lance', 'light3')!;
  assert.equal(lanceUpper.smearStyle, 'upper');
});

test('Arabic RTL is available and names are respectful and secular across all languages', () => {
  assert.equal(LANGUAGE_LIST.includes('ar'), true);
  assert.equal(LANGUAGE_NAMES.ar, 'العربية');
  assert.equal(isRtlLanguage('ar'), true);
  assert.equal(isRtlLanguage('de'), false);
  const banned = ['Wolken-Dojo', 'Tempel', 'Temple', 'المعبد', 'Sun Wukong', 'Mönch', 'Monk'];
  for (const m of ALL_MAPS) {
    for (const word of banned) {
      assert.equal(m.name.includes(word), false, `map ${m.theme} contains ${word}`);
    }
  }
  for (const f of FIGHTER_ROSTER) {
    for (const word of banned) {
      assert.equal(f.name.includes(word), false, `fighter ${f.id} name contains ${word}`);
    }
  }
  for (const lang of LANGUAGE_LIST) {
    const t = TRANSLATIONS[lang];
    assert.ok(t.noSlide && t.noDash && t.canFly && t.grounded && t.fightGo && t.aiAdapting && t.slowedTag && t.mapNames.wolken_dojo, `${lang} missing new strings`);
    for (const val of [
      ...Object.values(t.mapNames),
      ...Object.values(t.styleLabels),
      ...Object.values(t.weaponLabels),
      ...Object.values(t.weaknessLabels),
    ]) {
      for (const word of banned) {
        assert.equal(val.includes(word), false, `${lang} string "${val}" contains ${word}`);
      }
    }
  }
});

test('double_carry fighters can hold two props simultaneously', () => {
  const sim = createSimState('quick', 'ironbot', 'brawler', createQuickMatchStage('ironbot', 0, 0.2, 'classic', 'wolken_dojo'));
  clearBanner(sim);
  // Position two crates right next to ironbot for deterministic double-carry check
  assert.ok(sim.props.length >= 2);
  sim.fighters[0].x = -2.0;
  sim.fighters[0].y = 0;
  sim.props[0].x = -1.6; sim.props[0].y = 0;
  sim.props[1].x = -2.4; sim.props[1].y = 0;
  const grabIn = createEmptyInput();
  grabIn.grabPressed = true;
  stepSim(sim, grabIn, createEmptyInput());
  stepSim(sim, grabIn, createEmptyInput());
  assert.equal(sim.fighters[0].grabbedPropIds.length, 2, 'ironbot must hold 2 props at once');
});

test('quick matches use 3 rounds (roundsToWin = 2) and distinct random maps', () => {
  const q1 = createQuickMatchStage('brawler', 0, 0.12);
  const q2 = createQuickMatchStage('brawler', 0, 0.61);
  assert.equal(q1.roundsToWin, 2);
  assert.equal(q2.roundsToWin, 2);
  assert.notEqual(q1.theme, q2.theme);
});

test('campaign Gauntlet fights all playable rivals (excluding starter) and ends with Boss Omega Prime on maps', () => {
  assert.equal(ALL_MAPS.length, 15);
  assert.equal(TOTAL_CAMPAIGN_STAGES, 24);
  const ladder = buildGauntletOpponents('crimson');
  assert.equal(ladder.length, 24);
  assert.equal(ladder.includes('crimson'), false, 'Gauntlet must exclude player starter');
  assert.equal(ladder[23], 'boss_prime', 'Stage 24 finale must be Omega Prime');
  assert.equal(getGauntletStage('crimson', 24).isBoss, true);
  assert.ok(getGauntletStage('crimson', 23).aiDifficulty > getGauntletStage('crimson', 1).aiDifficulty);
});

test('progression awards stars, shards, XP, gauntlets, and upgrades cleanly without rank bloat', () => {
  let start = createDefaultProgress();
  start = startGauntletRun(start, 'kuro_flash');
  assert.equal(start.gauntlet.starter, 'kuro_flash');
  const res = applyMatchRewards(start, {
    stageId: 1,
    isQuick: false,
    won: true,
    hpRatio: 0.9,
    maxCombo: 6,
    parries: 2,
    propsShattered: 1,
    ringOuts: 1,
    baseXp: 160,
    baseShards: 80,
    isDaily: false,
  });
  assert.equal(res.starsEarned, 3);
  assert.equal(res.next.highestStage, 2);
  assert.equal(res.next.gauntlet.clearedSteps, 1);
  assert.equal(res.next.gauntlet.currentStep, 2);
  assert.ok(res.next.level >= 2, 'Should level up on strong first reward');
  const upgraded = purchaseUpgrade(res.next, 'attack');
  assert.ok(upgraded !== null);
  assert.equal(upgraded!.upgrades.attack, 1);
});

test('adaptive AI profile learns gently across matches and round-by-round', () => {
  const base = createDefaultAiProfile();
  const next = updateAiProfile(base, {
    frames: 600, // 10 seconds
    jumps: 14,
    dashes: 6,
    slides: 4,
    attacks: 20,
    blocks: 30,
    specials: 7,
    grabs: 2,
  });
  assert.equal(next.matchesLearned, 1);
  assert.ok(next.jumpFreq > base.jumpFreq && next.jumpFreq < 1);
  assert.ok(next.projFreq > base.projFreq && next.projFreq < 1);
  assert.ok(next.slideFreq > base.slideFreq && next.slideFreq < 1);

  const afterRound = updateAiProfileRound(base, {
    frames: 180,
    jumps: 1,
    dashes: 1,
    slides: 8,
    attacks: 2,
    blocks: 0,
    specials: 0,
    grabs: 0,
  });
  assert.equal(afterRound.roundsLearned, 1);
  assert.equal(afterRound.lastFocus, 'anti_slide');

  const sim = createSimState('quick', 'brawler', 'crimson', createQuickMatchStage('brawler', 0, 0.02));
  clearBanner(sim);
  for (let i = 0; i < 100; i++) {
    const inp = createEmptyInput();
    if (i % 15 === 0) inp.jumpPressed = true;
    stepSim(sim, inp, createEmptyInput());
  }
  const beforeLearned = sim.aiProfile.roundsLearned;
  sim.roundNumber = 2;
  resetRound(sim);
  assert.equal(sim.aiProfile.roundsLearned, beforeLearned + 1);
});

test('quick match rolls random difficulty tiers and grows over matches', () => {
  const early = createQuickMatchStage('brawler', 0, 0.02);
  assert.equal(early.difficultyTier, 'easy');
  const hardRoll = createQuickMatchStage('brawler', 20, 0.95);
  assert.ok(hardRoll.aiDifficulty > early.aiDifficulty);
});

test('ring-out triggers KO when fighter falls off floating island', () => {
  const sim = createSimState('quick', 'brawler', 'crimson', createQuickMatchStage('brawler', 0, 0.2));
  clearBanner(sim);
  sim.fighters[1].x = 12.2; // past ARENA_HALF_WIDTH edge
  sim.fighters[1].y = RING_OUT_Y + 0.1;
  sim.fighters[1].vy = -12;
  const events = stepSim(sim, createEmptyInput(), createEmptyInput());
  assert.equal(events.some((e) => e.type === 'ringOut'), true);
  assert.equal(sim.roundsWon[0], 1);
  assert.equal(sim.stats.ringOuts[0], 1);
});

test('startup/active/recovery frame data and hitbox/hurtbox separation', () => {
  const sim = createSimState('campaign', 'brawler', 'stormblade', getStageConfig(1));
  clearBanner(sim);
  const move = getMoveData('brawler', 'light1')!;
  const p1In = createEmptyInput();
  p1In.lightPressed = true;
  stepSim(sim, p1In, createEmptyInput());
  assert.equal(getActiveHitbox(sim.fighters[0]), null);
  assert.ok(getHurtbox(sim.fighters[0]).w > 0);
  for (let i = 0; i < move.startup; i++) stepSim(sim, createEmptyInput(), createEmptyInput());
  assert.ok(getActiveHitbox(sim.fighters[0]) !== null);
});

test('stormblade, sunmonk, and ink specials spawn projectiles that damage opponent', () => {
  for (const arch of ['stormblade', 'sunmonk', 'ink'] as const) {
    const sim = createSimState('campaign', arch, 'crimson', getStageConfig(1));
    clearBanner(sim);
    sim.fighters[0].x = -2.0;
    sim.fighters[1].x = 2.5;
    sim.fighters[0].meter = 50;
    const p1 = createEmptyInput();
    p1.specialPressed = true;
    stepSim(sim, p1, createEmptyInput());
    let hit = false;
    for (let i = 0; i < 42; i++) {
      const events = stepSim(sim, createEmptyInput(), createEmptyInput());
      if (events.some((e) => e.type === 'heavyHit' || e.type === 'hit')) {
        hit = true;
        break;
      }
    }
    assert.equal(hit, true, `${arch} projectile must strike opponent`);
  }
});

test('clash system triggers on simultaneous active hitboxes', () => {
  const sim = createSimState('campaign', 'crimson', 'brawler', getStageConfig(1));
  clearBanner(sim);
  sim.fighters[0].x = -0.7;
  sim.fighters[1].x = 0.7;
  const p1 = createEmptyInput();
  p1.lightPressed = true;
  const p2 = createEmptyInput();
  p2.lightPressed = true;
  let clashed = false;
  for (let i = 0; i < 16; i++) {
    const ev = stepSim(sim, i === 0 ? p1 : createEmptyInput(), i === 0 ? p2 : createEmptyInput());
    if (ev.some((e) => e.type === 'clash')) {
      clashed = true;
      break;
    }
  }
  assert.equal(clashed, true);
});

test('resolveCombatInteractions handles interrupted second attacker without null move crash', () => {
  const sim = createSimState('campaign', 'stormblade', 'brawler', getStageConfig(1));
  clearBanner(sim);
  // Position fighters so both hitboxes reach the opponent's hurtbox without overlapping each other
  const m0 = getMoveData('stormblade', 'light1')!;
  const m1 = getMoveData('brawler', 'light1')!;
  sim.fighters[0].x = -0.35;
  sim.fighters[0].y = 0;
  sim.fighters[0].facing = 1;
  sim.fighters[0].state = 'light1';
  sim.fighters[0].stateFrame = m0.startup;
  sim.fighters[0].hasHitThisMove = false;

  sim.fighters[1].x = 0.35;
  sim.fighters[1].y = 0;
  sim.fighters[1].facing = -1;
  sim.fighters[1].state = 'light1';
  sim.fighters[1].stateFrame = m1.startup;
  sim.fighters[1].hasHitThisMove = false;

  // Directly simulate the cross-up frame where fighter 0 hits fighter 1 into hitstun while fighter 1 is still active
  assert.doesNotThrow(() => {
    stepSim(sim, createEmptyInput(), createEmptyInput());
  });
  // Verify exact non-clash case too: offset vertically so hitboxes miss each other but still touch hurtboxes
  const sim2 = createSimState('campaign', 'stormblade', 'brawler', getStageConfig(1));
  clearBanner(sim2);
  sim2.fighters[0].x = -0.15;
  sim2.fighters[0].y = 0.8;
  sim2.fighters[0].facing = 1;
  sim2.fighters[0].state = 'heavy';
  sim2.fighters[0].stateFrame = getMoveData('stormblade', 'heavy')!.startup;
  sim2.fighters[1].x = 0.15;
  sim2.fighters[1].y = 0.0;
  sim2.fighters[1].facing = -1;
  sim2.fighters[1].state = 'light1';
  sim2.fighters[1].stateFrame = m1.startup;

  assert.doesNotThrow(() => {
    stepSim(sim2, createEmptyInput(), createEmptyInput());
  });
  assert.equal(sim2.fighters[0].hp, sim2.fighters[0].maxHp, 'interrupted fighter must not land a stale ghost hit');
});

test('fighters cannot fly and fall under gravity', () => {
  const groundSim = createSimState('quick', 'sunmonk', 'brawler', createQuickMatchStage('sunmonk', 0, 0.2));
  clearBanner(groundSim);
  groundSim.fighters[0].y = 2.0;
  groundSim.fighters[0].vy = -2.0;
  groundSim.fighters[0].grounded = false;
  const holdUp = createEmptyInput();
  holdUp.up = true;
  for (let i = 0; i < 10; i++) {
    stepSim(groundSim, holdUp, createEmptyInput());
  }
  assert.equal(groundSim.fighters[0].isFlying, false, 'fighters must not fly');
  assert.ok(groundSim.fighters[0].y < 2.0, 'fighters must fall under gravity');
});

test('falling past island edge never snaps up through the deck and clears slab horizontally', () => {
  const sim = createSimState('quick', 'brawler', 'crimson', createQuickMatchStage('brawler', 0, 0.2, 'classic', 'wolken_dojo'));
  clearBanner(sim);
  const f = sim.fighters[0];
  const halfW = getArenaHalfWidth(sim.stage.theme);
  // Position just outside/overlapping the right slab edge below deck level while falling
  f.x = halfW + 0.1;
  f.y = -0.35;
  f.vy = -5.5;
  f.grounded = false;
  stepSim(sim, createEmptyInput(), createEmptyInput());
  assert.equal(f.grounded, false, 'fighter below deck must never snap onto floor');
  assert.ok(f.y < -0.35, 'falling fighter must continue descending');
  assert.ok(Math.abs(f.x) >= halfW + 0.42 - 1e-6, `falling fighter must clear slab side (>= ${halfW + 0.42}), got ${f.x}`);
});

test('holding down on an elevated platform drops fighter cleanly through it', () => {
  const stage = createQuickMatchStage('brawler', 0, 0.2, 'classic', 'wolken_dojo');
  const sim = createSimState('quick', 'brawler', 'crimson', stage);
  clearBanner(sim);
  const f = sim.fighters[0];
  const plat = getArenaPlatforms('wolken_dojo', 0)[0];
  f.x = plat.x;
  f.y = plat.y;
  f.grounded = true;
  const downIn = createEmptyInput();
  downIn.down = true;
  stepSim(sim, downIn, createEmptyInput());
  assert.ok(f.dropThroughFrames > 0, 'pressing down on elevated platform must activate dropThroughFrames');
  assert.equal(f.grounded, false, 'fighter must release platform footing on drop-through');
  assert.ok(f.vy < 0, 'drop-through must apply downward velocity');
});

test('early Round 1 easy AI stays gentle for onboarding', () => {
  const early = createQuickMatchStage('brawler', 0, 0.15);
  assert.equal(early.difficultyTier, 'easy');
  assert.ok(early.aiDifficulty <= 0.25, `expected gentle early AI <= 0.25, got ${early.aiDifficulty}`);
});

test('arenaScene has no restroom toilet sign plaques and no flat lavaPool strips', () => {
  const raw = readFileSync(resolve('src/game/three/arenaScene.ts'), 'utf8');
  const codeOnly = raw.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
  for (const forbidden of ['restroom', 'plaque', 'icoHead', 'lavaPool']) {
    assert.equal(codeOnly.includes(forbidden), false, `arenaScene.ts code must not contain "${forbidden}"`);
  }
});

test('spamming special on cooldown midair still applies gravity instead of hovering', () => {
  const sim = createSimState('quick', 'brawler', 'crimson', createQuickMatchStage('brawler', 0, 0.2));
  clearBanner(sim);
  const f = sim.fighters[0];
  f.y = 3.0;
  f.vy = -1.0;
  f.grounded = false;
  f.meter = 100;
  f.specialCooldown = 30;
  const inp = createEmptyInput();
  inp.specialPressed = true;
  stepSim(sim, inp, createEmptyInput());
  assert.ok(f.y < 3.0, 'fighter must keep falling under gravity when special is rejected by cooldown');
});

test('no second round win triggers if fighter falls off after opponent is already KO', () => {
  const sim = createSimState('quick', 'brawler', 'crimson', createQuickMatchStage('brawler', 0, 0.2));
  clearBanner(sim);
  sim.fighters[1].state = 'ko';
  sim.fighters[1].hp = 0;
  sim.roundsWon[0] = 1;
  sim.roundBannerFrames = 90;
  sim.roundBannerText = 'K.O.!';
  sim.fighters[0].x = 12.2;
  sim.fighters[0].y = RING_OUT_Y - 0.5;
  sim.fighters[0].vy = -12;
  stepSim(sim, createEmptyInput(), createEmptyInput());
  assert.equal(sim.roundsWon[0], 1);
  assert.equal(sim.roundsWon[1], 0, 'KO opponent must never win a ring-out in the same round');
  assert.equal(sim.roundBannerText, 'K.O.!');
});

test('attacking or grabbing a KO fighter grants zero meter and skips throw lock', () => {
  const sim = createSimState('quick', 'brawler', 'crimson', createQuickMatchStage('brawler', 0, 0.2));
  clearBanner(sim);
  const atk = sim.fighters[0];
  const def = sim.fighters[1];
  atk.x = 0; def.x = 0.6;
  atk.facing = 1;
  atk.meter = 20;
  atk.state = 'grab';
  atk.stateFrame = getMoveData('brawler', 'grab')!.startup;
  def.state = 'ko';
  def.hp = 0;
  stepSim(sim, createEmptyInput(), createEmptyInput());
  assert.ok(atk.meter < 20.1, `grabbing a KO fighter must not award move meter (got ${atk.meter})`);
  assert.notEqual(atk.state, 'throw', 'grabbing a KO fighter must not force throw state');
});

test('agile weapon masters receive shorter attackCooldown than standard fighters', () => {
  const storm = createSimState('quick', 'stormblade', 'crimson', createQuickMatchStage('stormblade', 0, 0.2));
  const brawler = createSimState('quick', 'brawler', 'crimson', createQuickMatchStage('brawler', 0, 0.2));
  clearBanner(storm);
  clearBanner(brawler);
  const punch = createEmptyInput();
  punch.lightPressed = true;
  stepSim(storm, punch, createEmptyInput());
  stepSim(brawler, punch, createEmptyInput());
  assert.ok(storm.fighters[0].attackCooldown < brawler.fighters[0].attackCooldown, 'stormblade must cool down faster');
});

test('blocking or parrying a selection-box trap prevents being frozen', () => {
  const sim = createSimState('quick', 'pictogram', 'brawler', createQuickMatchStage('pictogram', 0, 0.2));
  clearBanner(sim);
  const def = sim.fighters[1];
  def.x = 2.0; def.y = 0; def.facing = -1;
  def.state = 'block'; def.stateFrame = 2; // Inside parry window
  sim.traps.push({
    id: 99, ownerId: 0, x: 1.9, y: 1.0, w: 2.0, h: 2.0, life: 0, maxLife: 2, active: true, triggered: false, vx: 5,
  });
  const blockIn = createEmptyInput();
  blockIn.blockHeld = true;
  const events = stepSim(sim, createEmptyInput(), blockIn);
  assert.equal(events.some((e) => e.type === 'parry'), true, 'parry-window block should deflect trap');
  assert.notEqual(def.state, 'trapped', 'parried trap must not freeze defender');
});

test('roster enforces exact 12 armed / 12 unarmed split, 100% unique weapons, fair jump/stat balance, and 25 unique abilities', () => {
  const defLoad = getPlayerLoadout(createDefaultProgress());
  assert.deepEqual(Object.keys(defLoad).sort(), ['shield', 'skin'], 'shop loadout must only contain shield & skin');

  const armed = FIGHTER_ROSTER.filter((f) => f.weapon !== 'none');
  const unarmed = FIGHTER_ROSTER.filter((f) => f.weapon === 'none');
  assert.equal(armed.length, 12, 'exactly 12 playable fighters must carry signature weapons');
  assert.equal(unarmed.length, 12, 'exactly 12 playable fighters must fight unarmed');
  assert.equal(armed.filter((f) => f.dimension === '2d').length, 5);
  assert.equal(armed.filter((f) => f.dimension === '3d').length, 7);

  // 100% unique weapons across ALL 25 fighters (including Boss) — ZERO duplicates!
  const allArmedWeapons = ALL_FIGHTER_ROSTER.filter((f) => f.weapon !== 'none').map((f) => f.weapon);
  assert.equal(new Set(allArmedWeapons).size, allArmedWeapons.length, 'every armed fighter must own a strictly exclusive weapon');

  const uniqueAbilities = new Set(ALL_FIGHTER_ROSTER.map((f) => f.ability));
  assert.equal(uniqueAbilities.size, ALL_FIGHTER_ROSTER.length, 'every fighter and boss must have a unique ability');
  for (const f of ALL_FIGHTER_ROSTER) {
    assert.ok(f.weaknessKey, `${f.id} must declare an explicit balancing weaknessKey`);
  }

  // Fairplay stat & grounded jump-height bounds for compact floating islands
  for (const f of FIGHTER_ROSTER) {
    assert.ok(f.jumpMult >= 0.90 && f.jumpMult <= 1.03, `${f.id} jumpMult (${f.jumpMult}) must stay grounded for islands [0.90, 1.03]`);
    assert.ok(f.baseHp >= 112 && f.baseHp <= 132, `${f.id} baseHp (${f.baseHp}) must stay balanced [112, 132]`);
    assert.ok(f.powerMult >= 0.92 && f.powerMult <= 1.06, `${f.id} powerMult (${f.powerMult}) must stay fair [0.92, 1.06]`);
    // Verify single-jump apex stays comfortably grounded for island platforms
    const jSim = createSimState('quick', f.id, 'brawler', createQuickMatchStage(f.id, 0, 0.2, 'classic', 'wolken_dojo'));
    clearBanner(jSim);
    const jIn = createEmptyInput();
    jIn.jumpPressed = true;
    let peakY = 0;
    for (let k = 0; k < 45; k++) {
      stepSim(jSim, k === 0 ? jIn : createEmptyInput(), createEmptyInput());
      peakY = Math.max(peakY, jSim.fighters[0].y);
    }
    assert.ok(peakY >= 1.5 && peakY <= 3.0, `${f.id} single jump apex (${peakY.toFixed(2)}) must stay grounded for island framing`);
  }

  // energy_bow (ink) spawns style='arrow' projectile
  const bowSim = createSimState('quick', 'ink', 'brawler', createQuickMatchStage('ink', 0, 0.2));
  clearBanner(bowSim);
  bowSim.fighters[0].meter = 50;
  const bowIn = createEmptyInput();
  bowIn.specialPressed = true;
  let spawnedArrow = false;
  for (let i = 0; i < 16; i++) {
    stepSim(bowSim, i === 0 ? bowIn : createEmptyInput(), createEmptyInput());
    if (bowSim.projectiles.some((p) => p.style === 'arrow')) {
      spawnedArrow = true;
      break;
    }
  }
  assert.equal(spawnedArrow, true, 'ink energy_bow special must spawn an arrow projectile');

  // shadow_blink teleports behind opponent inside arena bounds
  const shadowSim = createSimState('quick', 'shadow', 'brawler', createQuickMatchStage('shadow', 0, 0.2));
  clearBanner(shadowSim);
  shadowSim.fighters[0].x = -2.0;
  shadowSim.fighters[1].x = 2.0;
  shadowSim.fighters[0].facing = 1;
  shadowSim.fighters[0].meter = 50;
  const specIn = createEmptyInput();
  specIn.specialPressed = true;
  let shadowTeleported = false;
  for (let i = 0; i < 16; i++) {
    const ev = stepSim(shadowSim, i === 0 ? specIn : createEmptyInput(), createEmptyInput());
    if (ev.some((e) => e.type === 'teleport')) {
      shadowTeleported = true;
      break;
    }
  }
  assert.equal(shadowTeleported, true, 'shadow special must emit teleport event');
  assert.ok(shadowSim.fighters[0].x > shadowSim.fighters[1].x, 'shadow_blink must teleport behind opponent');

  // berserker_rage (brawler) deals higher damage below 45% HP
  const calmSim = createSimState('quick', 'brawler', 'crimson', createQuickMatchStage('brawler', 0, 0.2));
  const rageSim = createSimState('quick', 'brawler', 'crimson', createQuickMatchStage('brawler', 0, 0.2));
  clearBanner(calmSim);
  clearBanner(rageSim);
  rageSim.fighters[0].hp = Math.round(rageSim.fighters[0].maxHp * 0.3);
  for (const simRef of [calmSim, rageSim]) {
    simRef.fighters[0].x = 0; simRef.fighters[1].x = 0.8; simRef.fighters[0].facing = 1;
    simRef.fighters[0].state = 'heavy';
    simRef.fighters[0].stateFrame = getMoveData('brawler', 'heavy')!.startup;
    stepSim(simRef, createEmptyInput(), createEmptyInput());
  }
  const calmDmg = calmSim.fighters[1].maxHp - calmSim.fighters[1].hp;
  const rageDmg = rageSim.fighters[1].maxHp - rageSim.fighters[1].hp;
  assert.ok(rageDmg > calmDmg, `berserker_rage must boost damage (${rageDmg} > ${calmDmg})`);

  // titan_armor (ironbot) restores shield on Volt Shockwave special + fast-fall slam
  const titanSim = createSimState('quick', 'ironbot', 'crimson', createQuickMatchStage('ironbot', 0, 0.2));
  clearBanner(titanSim);
  titanSim.fighters[0].meter = 50;
  titanSim.fighters[0].shieldHp = 0;
  for (let i = 0; i < 16; i++) {
    stepSim(titanSim, i === 0 ? specIn : createEmptyInput(), createEmptyInput());
  }
  assert.equal(titanSim.fighters[0].shieldHp, 14, 'titan_armor special must restore +14 shield HP');

  const slamSim = createSimState('quick', 'ironbot', 'crimson', createQuickMatchStage('ironbot', 0, 0.2));
  clearBanner(slamSim);
  slamSim.fighters[0].x = 0.2; slamSim.fighters[0].y = 0.12; slamSim.fighters[0].vy = -16.5; slamSim.fighters[0].grounded = false;
  slamSim.fighters[1].x = 1.4; slamSim.fighters[1].y = 0; slamSim.fighters[1].grounded = true;
  const oppBeforeSlam = slamSim.fighters[1].hp;
  const downIn = createEmptyInput();
  downIn.down = true;
  const slamEvents = stepSim(slamSim, downIn, createEmptyInput());
  assert.equal(slamEvents.some((e) => e.type === 'heavyHit'), true, 'titan_armor fast-fall must emit heavyHit shockwave');
  assert.ok(slamSim.fighters[1].hp < oppBeforeSlam, 'titan_armor fast-fall shockwave must damage nearby opponent');

  // frost_slide (crimson): slide freezes unblocked opponent and grants temporary frost immunity
  const frostSim = createSimState('quick', 'crimson', 'brawler', createQuickMatchStage('crimson', 0, 0.2));
  clearBanner(frostSim);
  frostSim.fighters[0].x = 0;
  frostSim.fighters[1].x = 0.85;
  frostSim.fighters[0].facing = 1;
  const slideIn = createEmptyInput();
  slideIn.slidePressed = true;
  let froze = false;
  for (let i = 0; i < 12; i++) {
    const ev = stepSim(frostSim, i === 0 ? slideIn : createEmptyInput(), createEmptyInput());
    if (ev.some((e) => e.type === 'frostFreeze')) {
      froze = true;
      break;
    }
  }
  assert.equal(froze, true, 'frost_slide must freeze unblocked opponent');
  assert.equal(frostSim.fighters[1].state, 'trapped');
  assert.ok(frostSim.fighters[1].frostImmuneFrames > 60, 'frost_slide target must gain frost immunity cooldown');

  // chain_lightning (stormblade): inflicts shockTicks + tick follow-up damage
  const boltSim = createSimState('quick', 'stormblade', 'brawler', createQuickMatchStage('stormblade', 0, 0.2));
  clearBanner(boltSim);
  boltSim.fighters[0].x = -1.2;
  boltSim.fighters[1].x = 1.6;
  boltSim.fighters[0].facing = 1;
  boltSim.fighters[0].meter = 50;
  let chainTickSeen = false;
  for (let i = 0; i < 45; i++) {
    const ev = stepSim(boltSim, i === 0 ? specIn : createEmptyInput(), createEmptyInput());
    if (ev.some((e) => e.type === 'chainLightning' && (e.damage ?? 0) > 0)) {
      chainTickSeen = true;
      break;
    }
  }
  assert.equal(chainTickSeen, true, 'chain_lightning must trigger delayed follow-up shock tick damage');

  // grab_freeze (pictogram): direct Grab freezes unblocked opponent in place
  const grabSim = createSimState('quick', 'pictogram', 'brawler', createQuickMatchStage('pictogram', 0, 0.2, 'classic', 'wolken_dojo'));
  clearBanner(grabSim);
  grabSim.props = [];
  grabSim.fighters[0].x = 0;
  grabSim.fighters[1].x = 0.72;
  grabSim.fighters[0].facing = 1;
  const grabAtkIn = createEmptyInput();
  grabAtkIn.grabPressed = true;
  let grabFroze = false;
  for (let i = 0; i < 12; i++) {
    const ev = stepSim(grabSim, i === 0 ? grabAtkIn : createEmptyInput(), createEmptyInput());
    if (ev.some((e) => e.type === 'frostFreeze')) {
      grabFroze = true;
      break;
    }
  }
  assert.equal(grabFroze, true, 'grab_freeze must freeze opponent on direct grab');
  assert.equal(grabSim.fighters[1].state, 'trapped');
});

test('275 unique choreography animations (25x11 categories including grab & throw), open-stride athletic run cycle, and zero headScale bloat', () => {
  assert.equal(ANIMATION_CATALOG_COUNT, 275, `expected 275 animations, got ${ANIMATION_CATALOG_COUNT}`);
  const mkPose = (): FighterPoseTarget => ({
    pelvisY: 0.9, pelvisRotZ: 0, pelvisRotY: 0, torsoRotZ: 0, torsoRotY: 0,
    headRotZ: 0, headX: 0, headY: 0.62, headScale: 1,
    lShZ: 0, lElZ: 0, lWristZ: 0, rShZ: 0, rElZ: 0, rWristZ: 0, lHipZ: 0, lKneeZ: 0, rHipZ: 0, rKneeZ: 0,
    weaponSpin: 0,
    showBow: false, bowPull: 0, showSmear: false, smearOpacity: 0, smearRotZ: 0, smearScale: 1, blendSpeed: 18,
  });

  const sigOf = (o: FighterPoseTarget): string =>
    `${o.pelvisY.toFixed(2)}|${o.pelvisRotZ.toFixed(2)}|${o.torsoRotZ.toFixed(2)}|${o.lShZ.toFixed(2)}|${o.lElZ.toFixed(2)}|${o.rShZ.toFixed(2)}|${o.rElZ.toFixed(2)}|${o.lHipZ.toFixed(2)}|${o.rHipZ.toFixed(2)}|${o.rKneeZ.toFixed(2)}`;

  const categories = ['idle', 'run', 'light1', 'light2', 'light3', 'heavy', 'airAttack', 'grab', 'throw', 'special', 'finisher'] as const;
  const sets: Record<typeof categories[number], Set<string>> = {
    idle: new Set(),
    run: new Set(),
    light1: new Set(),
    light2: new Set(),
    light3: new Set(),
    heavy: new Set(),
    airAttack: new Set(),
    grab: new Set(),
    throw: new Set(),
    special: new Set(),
    finisher: new Set(),
  };

  for (const f of ALL_FIGHTER_ROSTER) {
    const sim = createSimState('quick', f.id, 'brawler', createQuickMatchStage('brawler', 0, 0.2));
    const fighter = sim.fighters[0];
    const meta = getFighterMeta(f.id);
    const out = mkPose();

    fighter.state = 'idle';
    fighter.vx = 0;
    computeFighterPose(out, fighter, meta, null, 0.5, 0);
    sets.idle.add(sigOf(out));

    fighter.state = 'run';
    fighter.vx = 6.2;
    fighter.walkDistance = 0.25;
    computeFighterPose(out, fighter, meta, null, 1.2, 0.35);
    const runSigA = sigOf(out);
    sets.run.add(runSigA);
    if (f.id !== 'pictogram') {
      assert.notEqual(out.lKneeZ.toFixed(2), out.rKneeZ.toFixed(2), `${f.id} run must articulate swing vs plant knee`);
      let sawOpenStrideApex = false;
      let sawPassingKneeTuck = false;
      let maxPelvisY = 0;
      for (let k = 0; k < 32; k++) {
        const wd = k * 0.1;
        computeFighterPose(out, fighter, meta, null, 1.2, wd);
        maxPelvisY = Math.max(maxPelvisY, out.pelvisY);
        // At full open /\ stride apex, BOTH legs extend cleanly (zero crouched toilet-waddle!)
        const hipSpread = Math.abs(out.lHipZ - out.rHipZ);
        if (hipSpread > 1.1 && out.lKneeZ > -0.26 && out.rKneeZ > -0.26) {
          sawOpenStrideApex = true;
        }
        // At passing phase, ONLY the passing recovery leg tucks cleanly
        if ((out.lKneeZ < -0.58 && out.rKneeZ > -0.35) || (out.rKneeZ < -0.58 && out.lKneeZ > -0.35)) {
          sawPassingKneeTuck = true;
        }
      }
      assert.equal(sawOpenStrideApex, true, `${f.id} run cycle must open into a clean extended /\\ athletic stride without crouching both knees`);
      assert.equal(sawPassingKneeTuck, true, `${f.id} run cycle must bend ONLY the passing recovery leg cleanly`);
      assert.ok(maxPelvisY >= 0.92, `${f.id} run cycle must lift pelvis cleanly above 0.92 at open stride apex (got ${maxPelvisY})`);
    }

    for (const slot of ['light1', 'light2', 'light3', 'heavy', 'airAttack', 'grab', 'throw', 'special', 'finisher'] as const) {
      const mv = getMoveData(f.id, slot)!;
      fighter.state = slot;
      fighter.stateFrame = mv.startup;
      computeFighterPose(out, fighter, meta, mv, 1.2, 2.4);
      sets[slot].add(sigOf(out));
      assert.equal(out.headScale, 1, `${f.id} ${slot} must not bloat headScale`);
    }
  }

  for (const cat of categories) {
    assert.equal(sets[cat].size, ALL_FIGHTER_ROSTER.length, `${cat} must have ${ALL_FIGHTER_ROSTER.length}/${ALL_FIGHTER_ROSTER.length} distinct animations (got ${sets[cat].size})`);
  }

  // Verify Energy Bow draw pulls bowstring back during windup!
  const bowSim = createSimState('quick', 'ink', 'brawler', createQuickMatchStage('ink', 0, 0.2));
  const bowMeta = getFighterMeta('ink');
  const sp = getMoveData('ink', 'special')!;
  bowSim.fighters[0].state = 'special';
  bowSim.fighters[0].stateFrame = sp.startup - 2;
  const bowPose = mkPose();
  computeFighterPose(bowPose, bowSim.fighters[0], bowMeta, sp, 1.0, 0);
  assert.equal(bowPose.showBow, true, 'Energy Bow must show during special windup');
  assert.ok(bowPose.bowPull > 0.5, 'Energy Bow string must pull back during windup');
});

test('authentic Alan Becker stickman anatomy (articulated feet/ankles) and dynamic whiplash hit recoil', () => {
  const mkPose = (): FighterPoseTarget => ({
    pelvisY: 0.9, pelvisRotZ: 0, pelvisRotY: 0, torsoRotZ: 0, torsoRotY: 0,
    headRotZ: 0, headX: 0, headY: 0.62, headScale: 1,
    lShZ: 0, lElZ: 0, lWristZ: 0, rShZ: 0, rElZ: 0, rWristZ: 0, lHipZ: 0, lKneeZ: 0, rHipZ: 0, rKneeZ: 0,
    weaponSpin: 0,
    showBow: false, bowPull: 0, showSmear: false, smearOpacity: 0, smearRotZ: 0, smearScale: 1, blendSpeed: 18,
  });

  const sim = createSimState('quick', 'brawler', 'shadow', createQuickMatchStage('brawler', 0, 0.2));
  const f = sim.fighters[0];
  const meta = getFighterMeta('brawler');
  const pose = mkPose();

  // 1. Idle stance must calculate level feet counter-balancing hip and knee
  f.state = 'idle';
  f.vx = 0;
  computeFighterPose(pose, f, meta, null, 1.0, 0);
  assert.ok(pose.lAnkleZ !== undefined, 'lAnkleZ must be defined in idle stance');
  assert.ok(pose.rAnkleZ !== undefined, 'rAnkleZ must be defined in idle stance');
  // Sole of foot counters hip + knee tilt to plant level on deck
  const expectedAnkleL = -pose.lHipZ - pose.lKneeZ;
  assert.ok(Math.abs((pose.lAnkleZ ?? 0) - expectedAnkleL) < 0.25, 'idle foot ankle must orient sole level to ground');

  // 2. Running stride rolls foot push-off vs heel-strike
  f.state = 'run';
  f.vx = 6.0;
  f.walkDistance = 0.5;
  computeFighterPose(pose, f, meta, null, 1.0, 0.5);
  assert.ok(pose.lAnkleZ !== undefined && pose.rAnkleZ !== undefined, 'run gait must compute rolling ankle angles');
  assert.notEqual(pose.lAnkleZ, pose.rAnkleZ, 'opposite running legs must have distinct rolling foot contact angles');

  // 3. Dynamic Alan Becker whiplash hitstun recoil:
  // Frame 0: violent whiplash buckle (torso recoils back, head jerks back, front knee buckles, arms flail)
  f.state = 'hitstun';
  f.stateFrame = 0;
  computeFighterPose(pose, f, meta, null, 1.0, 0);
  assert.ok(pose.torsoRotZ > 0.55, `hitstun frame 0 must snap torso back dramatically (got ${pose.torsoRotZ})`);
  assert.ok(pose.headRotZ > 0.55, `hitstun frame 0 must snap head back violently (got ${pose.headRotZ})`);
  assert.ok(pose.headX < -0.05, `hitstun frame 0 must jerk head backward in shock (got ${pose.headX})`);
  assert.ok(pose.lShZ < -1.1, `hitstun frame 0 must flail arms backward (got ${pose.lShZ})`);
  assert.ok(pose.lKneeZ < -0.7, `hitstun frame 0 must buckle front knee (got ${pose.lKneeZ})`);
  assert.ok(pose.pelvisY < 0.85, `hitstun frame 0 must buckle pelvis downward (got ${pose.pelvisY})`);

  // Frame 11: elastic rebound recovery into combat stance
  f.stateFrame = 11;
  computeFighterPose(pose, f, meta, null, 1.0, 0);
  assert.ok(pose.torsoRotZ < 0.20, `hitstun frame 11 must elastically recover torso (got ${pose.torsoRotZ})`);
  assert.ok(pose.headRotZ < 0.15, `hitstun frame 11 must return head toward upright (got ${pose.headRotZ})`);
  assert.ok(pose.lShZ > -0.5, `hitstun frame 11 must pull arms back toward guard (got ${pose.lShZ})`);
  assert.ok(pose.pelvisY >= 0.80, `hitstun frame 11 must restore pelvis height (got ${pose.pelvisY})`);
});

test('selective weapon-in-ground speed mode activates with brief pause + temporary bare-fist surge only for 2 eligible armed fighters at <=10% HP', () => {
  const canDropFighters = FIGHTER_ROSTER.filter((f) => f.canDropWeapon);
  const unarmedDroppers = FIGHTER_ROSTER.filter((f) => f.weapon === 'none' && f.canDropWeapon);
  assert.equal(canDropFighters.length, 2, 'ONLY 2 armed playable fighters (stormblade, sunmonk) may unlock weapon-plant bare-fist mode');
  assert.equal(unarmedDroppers.length, 0, 'unarmed fighters must never drop a weapon');

  // Eligible fighter (stormblade) drops katana into ground when hit to <=10% HP with dramatic hitstop + temporary hasteFrames
  const sim = createSimState('quick', 'brawler', 'stormblade', createQuickMatchStage('brawler', 0, 0.2));
  clearBanner(sim);
  const atk = sim.fighters[0];
  const def = sim.fighters[1];
  def.hp = 13; // >10% of 116, single light punch drops below 11.6 HP without KO
  atk.x = 0; def.x = 0.85; atk.facing = 1;
  atk.state = 'light1';
  atk.stateFrame = getMoveData('brawler', 'light1')!.startup;
  const events = stepSim(sim, createEmptyInput(), createEmptyInput());
  assert.equal(def.hp > 0 && def.hp <= def.maxHp * 0.1, true, `expected stormblade HP in (0, 10%], got ${def.hp}/${def.maxHp}`);
  assert.equal(def.weaponDropped, true, 'stormblade must enter bare-fist mode at <=10% HP');
  assert.equal(def.state, 'weaponPlant', 'stormblade must trigger weaponPlant ground-plunge animation');
  assert.ok(sim.hitstopFrames >= 12, `weaponPlant must pause the fight briefly (hitstop=${sim.hitstopFrames})`);
  assert.ok(def.hasteFrames >= 360, `weaponPlant must grant temporary power/speed surge (hasteFrames=${def.hasteFrames})`);
  assert.equal(events.some((e) => e.type === 'weaponPlant'), true, 'weaponPlant event must emit on ground plant');
  assert.ok(Math.abs(def.droppedWeaponX) <= 10.0 && def.droppedWeaponY >= 0, 'planted weapon coordinates must stay bounded on deck');

  // Weapon smear is suppressed on melee strikes once weapon is planted
  const katanaMove = getMoveData('stormblade', 'light1')!;
  def.state = 'light1';
  def.stateFrame = katanaMove.startup;
  const barePose: FighterPoseTarget = {
    pelvisY: 0.9, pelvisRotZ: 0, pelvisRotY: 0, torsoRotZ: 0, torsoRotY: 0,
    headRotZ: 0, headX: 0, headY: 0.62, headScale: 1,
    lShZ: 0, lElZ: 0, lWristZ: 0, rShZ: 0, rElZ: 0, rWristZ: 0, lHipZ: 0, lKneeZ: 0, rHipZ: 0, rKneeZ: 0,
    weaponSpin: 0,
    showBow: false, bowPull: 0, showSmear: false, smearOpacity: 0, smearRotZ: 0, smearScale: 1, blendSpeed: 18,
  };
  computeFighterPose(barePose, def, getFighterMeta('stormblade'), katanaMove, 1.0, 0);
  assert.equal(barePose.showSmear, false, 'bare-fist strikes must suppress katana slash smear');

  // Bare-fist surge mode moves faster than normal stormblade run while hasteFrames > 0
  const baseSim = createSimState('quick', 'stormblade', 'brawler', createQuickMatchStage('stormblade', 0, 0.2));
  const turboSim = createSimState('quick', 'stormblade', 'brawler', createQuickMatchStage('stormblade', 0, 0.2));
  clearBanner(baseSim);
  clearBanner(turboSim);
  turboSim.fighters[0].weaponDropped = true;
  turboSim.fighters[0].hasteFrames = 420;
  const runRight = createEmptyInput();
  runRight.right = true;
  for (let i = 0; i < 12; i++) {
    stepSim(baseSim, runRight, createEmptyInput());
    stepSim(turboSim, runRight, createEmptyInput());
  }
  assert.ok(turboSim.fighters[0].vx > baseSim.fighters[0].vx * 1.18, 'weaponDropped surge mode must run noticeably faster');

  // Resetting round restores weapon to hand
  resetRound(sim);
  assert.equal(sim.fighters[1].weaponDropped, false, 'resetRound must restore planted weapon back to hand');

  // Non-eligible armed fighter (yellow) keeps weapon below 10% HP
  const nonDropSim = createSimState('quick', 'brawler', 'yellow', createQuickMatchStage('brawler', 0, 0.2));
  clearBanner(nonDropSim);
  nonDropSim.fighters[1].hp = 14;
  nonDropSim.fighters[0].x = 0; nonDropSim.fighters[1].x = 0.85; nonDropSim.fighters[0].facing = 1;
  nonDropSim.fighters[0].state = 'light1';
  nonDropSim.fighters[0].stateFrame = getMoveData('brawler', 'light1')!.startup;
  const nonDropEvents = stepSim(nonDropSim, createEmptyInput(), createEmptyInput());
  assert.equal(nonDropSim.fighters[1].weaponDropped, false, 'non-eligible armed fighter must not plant weapon');
  assert.equal(nonDropEvents.some((e) => e.type === 'weaponPlant'), false);
});

test('match variants (turbo, low_gravity, shield_brawl) meaningfully change gameplay rules', () => {
  const turboStage = createQuickMatchStage('brawler', 0, 0.2, 'turbo');
  const turboSim = createSimState('quick', 'brawler', 'crimson', turboStage);
  assert.equal(turboSim.stage.variant, 'turbo');
  assert.ok(turboSim.fighters[0].speedMult >= 1.24, 'turbo variant must boost movement speed');
  assert.ok(turboSim.fighters[0].meterMult >= 1.4, 'turbo variant must boost meter gain');

  const lowGStage = createQuickMatchStage('brawler', 0, 0.2, 'low_gravity');
  const lowGSim = createSimState('quick', 'brawler', 'crimson', lowGStage);
  assert.equal(lowGSim.stage.variant, 'low_gravity');
  assert.equal(lowGSim.stage.gravityScale, 0.58, 'low_gravity variant must lower gravityScale');

  const shieldStage = createQuickMatchStage('brawler', 0, 0.2, 'shield_brawl');
  const shieldSim = createSimState('quick', 'brawler', 'crimson', shieldStage, undefined, undefined, { shield: 'none', skin: 'classic' });
  assert.equal(shieldSim.stage.variant, 'shield_brawl');
  assert.ok(shieldSim.fighters[0].maxShieldHp >= 24 && shieldSim.fighters[1].maxShieldHp >= 24, 'shield_brawl must grant shields to both fighters');
});

test('manual block-only 3-use shield never triggers passively, absorbs cleanly when blocking, and preserves 3 uses across rounds', () => {
  const sim = createSimState(
    'quick',
    'brawler',
    'crimson',
    createQuickMatchStage('brawler', 0, 0.2),
    undefined,
    undefined,
    { shield: 'titan', skin: 'classic' },
  );
  clearBanner(sim);
  const atk = sim.fighters[0];
  const def = sim.fighters[1];
  assert.equal(def.shieldMaxUses, 3);
  assert.equal(def.shieldUsesLeft, 3);

  // 1. Unblocked hit NEVER activates or drains the shield
  const startShield = def.shieldHp;
  const startHp = def.hp;
  atk.x = 0; def.x = 0.85; atk.facing = 1; def.facing = -1;
  atk.state = 'heavy'; atk.stateFrame = getMoveData('brawler', 'heavy')!.startup;
  stepSim(sim, createEmptyInput(), createEmptyInput());
  assert.equal(def.shieldHp, startShield, 'unblocked hit must NEVER consume shield HP');
  assert.equal(def.shieldUsesLeft, 3, 'unblocked hit must NEVER consume a shield use');
  assert.ok(def.hp < startHp, 'unblocked hit must damage HP directly');

  // 2. Holding Block engages shield barrier, absorbs damage with 0 chip HP loss, and consumes 1 use on release
  sim.hitstopFrames = 0;
  atk.x = 0; atk.y = 0; atk.vx = 0; atk.vy = 0; atk.grounded = true;
  def.x = 0.85; def.y = 0; def.vx = 0; def.vy = 0; def.grounded = true;
  const hpBeforeBlock = def.hp;
  const blockIn = createEmptyInput();
  blockIn.blockHeld = true;
  def.state = 'block';
  def.stateFrame = 10; // past parry window
  def.shieldBlockEngaged = true;
  atk.state = 'heavy'; atk.stateFrame = getMoveData('brawler', 'heavy')!.startup; atk.hasHitThisMove = false;
  const ev = stepSim(sim, createEmptyInput(), blockIn);
  assert.equal(ev.some((e) => e.type === 'shieldHit'), true, 'blocked hit with shield must emit shieldHit');
  assert.ok(def.shieldHp < startShield, 'blocked hit must drain active shield HP');
  assert.ok(def.hp < hpBeforeBlock && def.hp >= hpBeforeBlock - 12, 'active manual shield block must absorb most damage with fair minimal chip damage');

  // Releasing block after absorbing a hit spends 1 of 3 match charges
  sim.hitstopFrames = 0;
  stepSim(sim, createEmptyInput(), createEmptyInput());
  assert.equal(def.shieldUsesLeft, 2, 'finishing a shielded block must consume 1 of 3 match uses');

  // 3. New round preserves remaining uses (2/3) while refreshing durability for the next use
  resetRound(sim);
  assert.equal(sim.fighters[1].shieldUsesLeft, 2, 'remaining shield uses must persist across rounds in the same match');
  assert.equal(sim.fighters[1].shieldHp, sim.fighters[1].maxShieldHp, 'shield HP must refresh for remaining uses');
});

test('shop offers affordable starter shield (20 Coins) and reach upgrades while rejecting unaffordable buys', () => {
  let p = createDefaultProgress();
  p.shards = 200;
  p = buyOrEquipShield(p, 'buckler')!;
  assert.equal(p.equippedShield, 'buckler');
  assert.equal(p.shards, 180, 'starter shield buckler must cost 20 Coins');
  p.shards = 100;
  const noShield = buyOrEquipShield(p, 'titan');
  assert.equal(noShield, null, 'must reject unaffordable shield');

  p.shards = 500;
  p = buyOrEquipShield(p, 'prism_barrier')!;
  assert.equal(p.equippedShield, 'prism_barrier');
  const upgradedReach = purchaseUpgrade(p, 'reach')!;
  assert.ok(upgradedReach !== null, 'shop must support purchasing reach upgrade');
  assert.equal(upgradedReach.upgrades.reach, 1);
  assert.ok(computePlayerStatModifiers(upgradedReach).reachMult > 1.0, 'reach upgrade must increase reachMult');
});

test('daily reward, win streak bonus, and milestones pay coins once each', () => {
  let p = createDefaultProgress();
  const d1 = claimDailyReward(p, '2026-12-31');
  assert.ok(d1 && d1.coins >= 60);
  p = d1!.next;
  assert.equal(claimDailyReward(p, '2026-12-31'), null, 'daily reward must not claim twice same day');

  const m1 = applyMatchRewards(p, {
    stageId: 1, isQuick: true, won: true, hpRatio: 0.9, maxCombo: 4, parries: 3, propsShattered: 2, ringOuts: 1, baseXp: 50, baseShards: 30, isDaily: false,
  });
  p = m1.next;
  assert.equal(p.winStreak, 1);
  const m2 = applyMatchRewards(p, {
    stageId: 1, isQuick: true, won: true, hpRatio: 0.9, maxCombo: 2, parries: 0, propsShattered: 0, ringOuts: 0, baseXp: 50, baseShards: 30, isDaily: false,
  });
  assert.ok(m2.streakBonus > 0, 'second consecutive win must grant streak bonus');
  p = m2.next;

  const ms = claimMilestone(p, 'first_win');
  assert.ok(ms && ms.coins === 75);
  assert.equal(claimMilestone(ms!.next, 'first_win'), null, 'milestone must only claim once');
});

test('shield depletion while manually blocking emits shieldBreak event and decrements shield uses', () => {
  const sim = createSimState(
    'quick',
    'brawler',
    'crimson',
    createQuickMatchStage('brawler', 0, 0.02),
    undefined,
    undefined,
    { shield: 'titan', skin: 'classic' },
  );
  clearBanner(sim);
  const atk = sim.fighters[0];
  const def = sim.fighters[1];
  def.shieldHp = 1;
  def.state = 'block';
  def.stateFrame = 10;
  def.shieldBlockEngaged = true;
  atk.x = 0; def.x = 0.85; atk.facing = 1; def.facing = -1;
  atk.state = 'heavy'; atk.stateFrame = getMoveData('brawler', 'heavy')!.startup;
  const blockIn = createEmptyInput();
  blockIn.blockHeld = true;
  const events = stepSim(sim, createEmptyInput(), blockIn);
  const sb = events.find((e) => e.type === 'shieldBreak');
  assert.ok(sb, 'depleting shield HP to 0 during manual block must emit shieldBreak event');
  assert.equal(sb?.archetype, 'brawler', 'shieldBreak event must carry attacker archetype');
  assert.equal(def.shieldUsesLeft, 2, 'breaking shield must spend 1 shield use');
});

test('winning at full HP awards 40 coin perfectBonus', () => {
  const p = createDefaultProgress();
  const perfect = applyMatchRewards(p, {
    stageId: 1, isQuick: true, won: true, hpRatio: 1.0, maxCombo: 3, parries: 1, propsShattered: 0, ringOuts: 0, baseXp: 50, baseShards: 30, isDaily: false,
  });
  assert.equal(perfect.perfectBonus, 40, 'undefeated HP victory must grant +40 perfectBonus');
  const normal = applyMatchRewards(p, {
    stageId: 1, isQuick: true, won: true, hpRatio: 0.72, maxCombo: 3, parries: 1, propsShattered: 0, ringOuts: 0, baseXp: 50, baseShards: 30, isDaily: false,
  });
  assert.equal(normal.perfectBonus, 0, 'damaged victory must not grant perfectBonus');
});

test('AI stays forgiving in Round 1 and escalates blocks and attacks from Round 2+', () => {
  const sampleStats = (roundNumber: number, playerState: 'light1' | 'idle') => {
    const sim = createSimState('quick', 'brawler', 'crimson', createQuickMatchStage('brawler', 6, 0.5));
    clearBanner(sim);
    sim.roundNumber = roundNumber;
    sim.fighters[0].x = 0;
    sim.fighters[1].x = 1.4;
    sim.fighters[1].aiDifficulty = 0.65;
    sim.fighters[0].state = playerState;
    let blocks = 0;
    let attacks = 0;
    for (let f = 1; f <= 240; f++) {
      sim.frame = f;
      sim.fighters[1].aiDecisionTimer = 0;
      const inp = computeAiInput(sim, sim.fighters[1], sim.fighters[0]);
      if (inp.blockHeld) blocks++;
      if (inp.lightPressed || inp.heavyPressed) attacks++;
    }
    return { blocks, attacks };
  };

  const r1Blk = sampleStats(1, 'light1');
  const r2Blk = sampleStats(2, 'light1');
  assert.equal(r1Blk.blocks, 0, 'Round 1 AI must not reflex-block close attacks');
  assert.ok(r2Blk.blocks > 0, 'Round 2+ AI must engage reactive blocking');

  const r1Atk = sampleStats(1, 'idle');
  const r2Atk = sampleStats(2, 'idle');
  assert.ok(r2Atk.attacks > r1Atk.attacks, `Round 2+ AI must attack more often (${r2Atk.attacks} > ${r1Atk.attacks})`);
});

test('UI components do not render round/arena/AI-learning hint banners', () => {
  const files = [
    'src/components/TitleOverlay.tsx',
    'src/components/CharacterSelectModal.tsx',
    'src/components/GameHud.tsx',
    'src/components/QuickTutorial.tsx',
  ];
  for (const path of files) {
    const src = readFileSync(resolve(path), 'utf8');
    assert.equal(src.includes('tutRingOutHint'), false, `${path} must not render tutRingOutHint`);
    assert.equal(src.includes('aiNote'), false, `${path} must not render aiNote`);
    assert.equal(src.includes('aiAdapting'), false, `${path} must not render aiAdapting`);
  }
});

test('upgraded energy_bow twin arrows, prism_burst dual crystals, and frost_slide trails trigger cleanly', () => {
  const bowSim = createSimState('quick', 'ink', 'brawler', createQuickMatchStage('ink', 0, 0.2));
  clearBanner(bowSim);
  bowSim.fighters[0].meter = 50;
  const specIn = createEmptyInput();
  specIn.specialPressed = true;
  for (let i = 0; i < 16; i++) {
    stepSim(bowSim, i === 0 ? specIn : createEmptyInput(), createEmptyInput());
    if (bowSim.projectiles.length >= 2) break;
  }
  assert.equal(bowSim.projectiles.filter((p) => p.style === 'arrow').length, 2, 'energy_bow must fire twin staggered arrows');

  const prismSim = createSimState('quick', 'prism_striker', 'brawler', createQuickMatchStage('prism_striker', 0, 0.2, 'classic', 'wolken_dojo'));
  clearBanner(prismSim);
  prismSim.props = [];
  prismSim.fighters[0].meter = 50;
  for (let i = 0; i < 18; i++) {
    stepSim(prismSim, i === 0 ? specIn : createEmptyInput(), createEmptyInput());
    if (prismSim.projectiles.length >= 2) break;
  }
  assert.equal(prismSim.projectiles.filter((p) => p.style === 'star').length, 2, 'prism_burst must fire dual crystal stars');

  const frostSim = createSimState('quick', 'crimson', 'brawler', createQuickMatchStage('crimson', 0, 0.2));
  clearBanner(frostSim);
  const slideIn = createEmptyInput();
  slideIn.slidePressed = true;
  for (let i = 0; i < 10; i++) {
    stepSim(frostSim, i === 0 ? slideIn : createEmptyInput(), createEmptyInput());
  }
  assert.equal(frostSim.afterimages.some((a) => a.state === 'slide' && a.archetype === 'crimson'), true, 'frost_slide must leave slide afterimages');
});

test('hitbox box-vision is exclusive to optic_scout and forced off for all other fighters', () => {
  for (const lang of LANGUAGE_LIST) {
    const tr = TRANSLATIONS[lang];
    assert.ok(tr.showBoxes.length > 0, `${lang} must define showBoxes`);
    assert.ok(tr.boxHurtLabel.length > 0 && tr.boxHitLabel.length > 0, `${lang} must define box legend labels`);
  }
  assert.ok((TRANSLATIONS.de.opticBoxVision ?? '').length > 0, 'de must define opticBoxVision');
  assert.ok((TRANSLATIONS.en.opticBoxVision ?? '').length > 0, 'en must define opticBoxVision');
  const boxSeers = ALL_FIGHTER_ROSTER.filter((f) => f.canSeeHitboxes);
  assert.equal(boxSeers.length, 1, 'ONLY one fighter may have canSeeHitboxes=true');
  assert.equal(boxSeers[0].id, 'optic_scout');

  const normalSim = createSimState('quick', 'brawler', 'shadow', createQuickMatchStage('brawler', 0, 0.2));
  assert.equal(buildHudSnapshot(normalSim, 'playing', true, 0).p1CanSeeHitboxes, false);
  assert.equal(buildHudSnapshot(normalSim, 'playing', true, 0).showHitboxes, false, 'non-optic fighter must never display hitboxes');

  const opticSim = createSimState('quick', 'optic_scout', 'shadow', createQuickMatchStage('optic_scout', 0, 0.2));
  assert.equal(buildHudSnapshot(opticSim, 'playing', true, 0).p1CanSeeHitboxes, true);
  assert.equal(buildHudSnapshot(opticSim, 'playing', true, 0).showHitboxes, true, 'optic_scout must be able to toggle hitboxes on');
  assert.equal(buildHudSnapshot(opticSim, 'playing', false, 0).showHitboxes, false);
});

test('all non-pictogram run cycles are smooth, cramp-free, and genuinely distinct across fighters', () => {
  const step = 0.06;
  const runSignatures = new Set<string>();
  const sampleOut: FighterPoseTarget = {
    pelvisY: 0.9, pelvisRotZ: 0, pelvisRotY: 0, torsoRotZ: 0, torsoRotY: 0,
    headRotZ: 0, headX: 0, headY: 0.62, headScale: 1,
    lShZ: 0, lElZ: 0, lWristZ: 0, rShZ: 0, rElZ: 0, rWristZ: 0,
    lHipZ: 0, lKneeZ: 0, rHipZ: 0, rKneeZ: 0,
    showBow: false, bowPull: 0, showSmear: false, smearOpacity: 0, smearRotZ: 0, smearScale: 1, blendSpeed: 18,
  };

  for (const meta of ALL_FIGHTER_ROSTER) {
    const sim = createSimState('quick', meta.id, 'brawler', createQuickMatchStage(meta.id, 0, 0.2));
    const f = sim.fighters[0];
    f.state = 'run';
    f.vx = 5.4;

    if (meta.id !== 'pictogram') {
      let prevLHip = 0;
      let prevLKnee = 0;
      for (let i = 0; i < 40; i++) {
        const wd = i * step;
        computeFighterPose(sampleOut, f, meta, null, i * 0.02, wd);
        assert.ok(sampleOut.lKneeZ >= -1.28 && sampleOut.rKneeZ >= -1.28, `${meta.id} knee bend too extreme: ${sampleOut.lKneeZ}`);
        assert.ok(sampleOut.lKneeZ <= 0 && sampleOut.rKneeZ <= 0, `${meta.id} knee hyper-extended positive`);
        if (i > 0) {
          assert.ok(Math.abs(sampleOut.lHipZ - prevLHip) < 0.22, `${meta.id} jerky hip delta`);
          assert.ok(Math.abs(sampleOut.lKneeZ - prevLKnee) < 0.22, `${meta.id} jerky knee delta`);
        }
        prevLHip = sampleOut.lHipZ;
        prevLKnee = sampleOut.lKneeZ;
      }
    }

    computeFighterPose(sampleOut, f, meta, null, 0.25, 0.55);
    runSignatures.add(
      `${sampleOut.torsoRotZ.toFixed(2)}|${sampleOut.lShZ.toFixed(2)}|${sampleOut.rShZ.toFixed(2)}|${sampleOut.lElZ.toFixed(2)}|${sampleOut.rElZ.toFixed(2)}|${sampleOut.lHipZ.toFixed(2)}`,
    );
  }
  assert.equal(runSignatures.size, ALL_FIGHTER_ROSTER.length, 'Every fighter must have a distinct run silhouette');
});

test('character preview stays stationary without auto-spin and procedural synth degrades safely headless', async () => {
  const previewSrc = readFileSync(resolve('src/components/ShopPreview3D.tsx'), 'utf8');
  assert.equal(previewSrc.includes('st.rotY += dt'), false, 'ShopPreview3D must not auto-rotate');

  const { SoundSynth } = await import('../audio/synth');
  const s = new SoundSynth();
  s.setMuted(true);
  assert.equal(s.muted, true);
  assert.doesNotThrow(() => {
    s.playFootstep(false);
    s.playLand(true);
    s.playUiClick(true);
    s.playEvent({ type: 'heavyHit', x: 0, y: 1, intensity: 1, archetype: 'stormblade' });
    s.playEvent({ type: 'jumpPad', x: 0, y: 0, intensity: 1, archetype: 'brawler' });
  });
});

test('all 16 playable fighters unlocked with fixed signature colors, no color shop skins, balanced damages, and zero third-party copyright names', () => {
  const def = createDefaultProgress();
  assert.equal(def.unlockedArchetypes.length, FIGHTER_ROSTER.length, 'all playable fighters must be unlocked initially');
  assert.equal(SKIN_CATALOG.length, 1, 'color skins shop must be removed (only classic fixed character colors)');
  assert.equal(SKIN_CATALOG[0].id, 'classic');

  for (const f of FIGHTER_ROSTER) {
    assert.equal(f.unlockedByDefault, true, `${f.id} must be unlocked by default`);
    assert.equal(f.unlockCost, 0, `${f.id} must have unlockCost=0`);
    assert.ok(getMoveData(f.id, 'light1')!.damage <= 6, `${f.id} light1 damage must stay balanced <= 6`);
    assert.ok(getMoveData(f.id, 'heavy')!.damage <= 13, `${f.id} heavy damage must stay balanced <= 13`);
    assert.ok(getMoveData(f.id, 'finisher')!.damage <= 24, `${f.id} finisher damage must stay balanced <= 24`);
  }

  // Zero copyright / third-party YouTuber names in roster
  const forbiddenNames = ['Alan', 'Becker', 'Orange Hollow', 'Xiao', 'Pivot'];
  for (const f of ALL_FIGHTER_ROSTER) {
    for (const bad of forbiddenNames) {
      assert.equal(f.name.toLowerCase().includes(bad.toLowerCase()), false, `${f.name} must be 100% original`);
    }
  }
});

test('varied multi-layout arenas support real open chasms, climbable ladders, moving platforms, and jump pads', () => {
  // 1. Real open chasm on skizzen_plateau causes falling below deck level when standing over center gap
  const segs = getArenaFloorSegments('skizzen_plateau');
  assert.ok(segs.length >= 2, 'skizzen_plateau must have split island segments with an open chasm');
  const chasmSim = createSimState('quick', 'brawler', 'crimson', createQuickMatchStage('brawler', 0, 0.2, 'classic', 'skizzen_plateau'));
  clearBanner(chasmSim);
  chasmSim.fighters[0].x = 0; // Right inside the center chasm gap
  chasmSim.fighters[0].y = 0.05;
  chasmSim.fighters[0].vy = -1;
  chasmSim.fighters[0].grounded = false;
  for (let i = 0; i < 18; i++) stepSim(chasmSim, createEmptyInput(), createEmptyInput());
  assert.ok(chasmSim.fighters[0].y < -0.5, `fighter over open chasm must fall cleanly (y=${chasmSim.fighters[0].y})`);

  // 2. Climbable ladders enter 'climb' state and raise fighter vertically when holding up
  const ladders = getArenaLadders('wolken_dojo');
  assert.ok(ladders.length >= 1, 'wolken_dojo must have climbable ladders');
  const lad = ladders[0];
  const climbSim = createSimState('quick', 'brawler', 'crimson', createQuickMatchStage('brawler', 0, 0.2, 'classic', 'wolken_dojo'));
  clearBanner(climbSim);
  climbSim.fighters[0].x = lad.x;
  climbSim.fighters[0].y = lad.yBottom + 0.1;
  climbSim.fighters[0].grounded = true;
  const upIn = createEmptyInput();
  upIn.up = true;
  for (let i = 0; i < 12; i++) stepSim(climbSim, upIn, createEmptyInput());
  assert.equal(climbSim.fighters[0].state, 'climb', 'holding up at a ladder must enter climb state');
  assert.ok(climbSim.fighters[0].y > lad.yBottom + 0.45, 'climbing a ladder must move fighter upward');

  // 3. Moving platforms oscillate smoothly over time
  const p0 = getArenaPlatforms('skizzen_plateau', 0);
  const p1 = getArenaPlatforms('skizzen_plateau', 1.4);
  const moved = p0.some((pl, i) => Math.abs(pl.x - p1[i].x) > 0.2 || Math.abs(pl.y - p1[i].y) > 0.1);
  assert.equal(moved, true, 'skizzen_plateau must include animated moving floating platforms');

  // 4. Jump pads bounce fighter upward and emit jumpPad event
  const pads = getArenaJumpPads('neon_klippe');
  assert.ok(pads.length >= 1, 'neon_klippe must have jump pads');
  const padSim = createSimState('quick', 'brawler', 'crimson', createQuickMatchStage('brawler', 0, 0.2, 'classic', 'neon_klippe'));
  clearBanner(padSim);
  padSim.fighters[0].x = pads[0].x;
  padSim.fighters[0].y = pads[0].y;
  padSim.fighters[0].vy = 0;
  padSim.fighters[0].grounded = true;
  let launched = false;
  for (let i = 0; i < 4; i++) {
    const padEvents = stepSim(padSim, createEmptyInput(), createEmptyInput());
    if (padEvents.some((e) => e.type === 'jumpPad')) {
      launched = true;
      break;
    }
  }
  assert.equal(launched, true, 'stepping on jump pad must emit jumpPad event');
  assert.ok(padSim.fighters[0].vy >= 10, `jump pad must launch fighter upward (vy=${padSim.fighters[0].vy})`);

  // 5. Proper sword wrist articulation in computeFighterPose
  const swordSim = createSimState('quick', 'stormblade', 'brawler', createQuickMatchStage('stormblade', 0, 0.2));
  const sf = swordSim.fighters[0];
  const sm = getFighterMeta('stormblade');
  const poseIdle: FighterPoseTarget = {
    pelvisY: 0.9, pelvisRotZ: 0, pelvisRotY: 0, torsoRotZ: 0, torsoRotY: 0,
    headRotZ: 0, headX: 0, headY: 0.62, headScale: 1,
    lShZ: 0, lElZ: 0, lWristZ: 0, rShZ: 0, rElZ: 0, rWristZ: 0, lHipZ: 0, lKneeZ: 0, rHipZ: 0, rKneeZ: 0,
    showBow: false, bowPull: 0, showSmear: false, smearOpacity: 0, smearRotZ: 0, smearScale: 1, blendSpeed: 18,
  };
  sf.state = 'idle';
  computeFighterPose(poseIdle, sf, sm, null, 0.5, 0);
  const idleWrist = poseIdle.rWristZ;
  const mv = getMoveData('stormblade', 'heavy')!;
  sf.state = 'heavy';
  sf.stateFrame = mv.startup;
  computeFighterPose(poseIdle, sf, sm, mv, 0.5, 0);
  assert.notEqual(poseIdle.rWristZ, idleWrist, 'sword fighter must articulate wrist grip angle during slashes');
});

test('new mechanics: reach upgrade widens hitbox, returning chakram reverses, per-round random arena rotates, weapon clash sets isWeaponClash, and UI obeys cleanup rules', () => {
  // 1. Reach upgrade widens active weapon hitbox
  const baseSim = createSimState('quick', 'stormblade', 'brawler', createQuickMatchStage('stormblade', 0, 0.2));
  const reachSim = createSimState('quick', 'stormblade', 'brawler', createQuickMatchStage('stormblade', 0, 0.2), {
    attackMult: 1, defenseMult: 1, speedMult: 1, meterMult: 1, parryBonus: 0, reachMult: 1.15,
  });
  const mv = getMoveData('stormblade', 'heavy')!;
  baseSim.fighters[0].state = 'heavy'; baseSim.fighters[0].stateFrame = mv.startup;
  reachSim.fighters[0].state = 'heavy'; reachSim.fighters[0].stateFrame = mv.startup;
  const hbBase = getActiveHitbox(baseSim.fighters[0])!;
  const hbReach = getActiveHitbox(reachSim.fighters[0])!;
  assert.ok(hbReach.w > hbBase.w * 1.1, `reachMult must widen hitbox (${hbReach.w} > ${hbBase.w})`);

  // 2. Boomerang chakram reverses direction mid-flight
  const chakSim = createSimState('quick', 'wind_chakram', 'brawler', createQuickMatchStage('wind_chakram', 0, 0.2, 'classic', 'wolken_dojo'));
  clearBanner(chakSim);
  chakSim.props = [];
  chakSim.fighters[0].x = -3.5;
  chakSim.fighters[1].x = 6.5;
  chakSim.fighters[1].y = 3.5;
  chakSim.fighters[0].facing = 1;
  chakSim.fighters[0].meter = 60;
  const spIn = createEmptyInput();
  spIn.specialPressed = true;
  let initialVx = 0;
  let reversed = false;
  for (let i = 0; i < 65; i++) {
    stepSim(chakSim, i === 0 ? spIn : createEmptyInput(), createEmptyInput());
    const c = chakSim.projectiles.find((p) => p.style === 'chakram');
    if (c) {
      if (initialVx === 0) initialVx = c.vx;
      if (initialVx > 0 && c.vx < 0) {
        reversed = true;
        break;
      }
    }
  }
  assert.equal(reversed, true, 'wind_chakram projectile must reverse direction like a boomerang');

  // 3. Per-round random arena rotation in Quick Play when mapLocked=false
  const randStage = createQuickMatchStage('brawler', 0, 0.2);
  assert.equal(randStage.mapLocked, false);
  const randSim = createSimState('quick', 'brawler', 'crimson', randStage);
  const initialTheme = randSim.stage.theme;
  randSim.roundNumber = 2;
  resetRound(randSim);
  assert.notEqual(randSim.stage.theme, initialTheme, 'Quick Play round 2 must roll a fresh random arena when mapLocked=false');

  // 4. Armed vs armed clash emits isWeaponClash=true
  const clashSim = createSimState('quick', 'stormblade', 'frost_axe', createQuickMatchStage('stormblade', 0, 0.2));
  clearBanner(clashSim);
  clashSim.fighters[0].x = -0.8; clashSim.fighters[0].facing = 1;
  clashSim.fighters[1].x = 0.8; clashSim.fighters[1].facing = -1;
  clashSim.fighters[0].state = 'light1'; clashSim.fighters[0].stateFrame = getMoveData('stormblade', 'light1')!.startup;
  clashSim.fighters[1].state = 'light1'; clashSim.fighters[1].stateFrame = getMoveData('frost_axe', 'light1')!.startup;
  const clashEv = stepSim(clashSim, createEmptyInput(), createEmptyInput());
  const steelClashed = clashEv.some((e) => e.type === 'clash' && e.isWeaponClash === true);
  assert.equal(steelClashed, true, 'two armed fighters clashing must emit isWeaponClash=true');

  // 5. Special cooldown prevents consecutive-frame spam
  const cdSim = createSimState('quick', 'pyro_fist', 'brawler', createQuickMatchStage('pyro_fist', 0, 0.2));
  clearBanner(cdSim);
  cdSim.fighters[0].meter = 100;
  stepSim(cdSim, spIn, createEmptyInput());
  assert.ok(cdSim.fighters[0].specialCooldown >= 50, 'special must apply a noticeable cooldown');

  // 6. UI cleanup verification: no BlueprintModal/UE5 button, no "Fliegen" label on touch jump, Aufheben button present
  const titleSrc = readFileSync(resolve('src/components/TitleOverlay.tsx'), 'utf8');
  const statusSrc = readFileSync(resolve('src/components/StatusModal.tsx'), 'utf8');
  const touchSrc = readFileSync(resolve('src/components/TouchControls.tsx'), 'utf8');
  assert.equal(titleSrc.includes('UE5'), false, 'TitleOverlay must not render UE5 & Godot button');
  assert.equal(statusSrc.includes('UE5'), false, 'StatusModal must not render UE5 & Godot button');
  assert.equal(touchSrc.includes('t.canFly'), false, 'TouchControls jump button must never render canFly/Fliegen');
  assert.equal(touchSrc.includes('{t.jump}'), true, 'TouchControls jump button must always render t.jump (Sprung)');
  assert.equal(touchSrc.includes('touch-grab'), true, 'TouchControls must include dedicated grab/Aufheben button');
});

test('selective exclusive abilities: wall-hang ONLY on 2 nimble fighters, pass-through slide ducks high strikes, and crouched low-counter catches slow slides', () => {
  const wallHangers = FIGHTER_ROSTER.filter((f) => f.canWallHang);
  assert.equal(wallHangers.length, 2, 'ONLY 2 nimble fighters (kuro_flash, shadow) may have canWallHang=true');
  assert.deepEqual(wallHangers.map((f) => f.id).sort(), ['kuro_flash', 'shadow']);

  // Slide lowers hurtbox significantly & passes cleanly through opponent without body-blocking
  const sim = createSimState('quick', 'brawler', 'ironbot', createQuickMatchStage('brawler', 0, 0.2, 'classic', 'wolken_dojo'));
  clearBanner(sim);
  const slider = sim.fighters[0];
  const opp = sim.fighters[1];
  const standHurtH = getHurtbox(slider).h;
  slider.x = -0.7;
  opp.x = 0.1;
  slider.facing = 1;
  opp.facing = -1;
  const slideIn = createEmptyInput();
  slideIn.slidePressed = true;
  stepSim(sim, slideIn, createEmptyInput());
  assert.equal(slider.state, 'slide');
  const slideHurtH = getHurtbox(slider).h;
  assert.ok(slideHurtH <= standHurtH * 0.56, `sliding hurtbox (${slideHurtH}) must drop to <=56% of standing (${standHurtH})`);

  for (let i = 0; i < 12; i++) {
    stepSim(sim, createEmptyInput(), createEmptyInput());
  }
  assert.ok(slider.x > opp.x, `pass-through slide must cross cleanly past opponent (${slider.x} > ${opp.x})`);

  // Nearby attacker swinging at a sliding fighter enters crouched lowCounterFrames pose
  const cSim = createSimState('quick', 'brawler', 'sunmonk', createQuickMatchStage('brawler', 0, 0.2, 'classic', 'wolken_dojo'));
  clearBanner(cSim);
  cSim.fighters[0].x = -0.8; cSim.fighters[0].facing = 1;
  cSim.fighters[1].x = 0.6; cSim.fighters[1].facing = -1;
  cSim.fighters[1].state = 'slide';
  cSim.fighters[1].stateFrame = 8;
  const atkIn = createEmptyInput();
  atkIn.lightPressed = true;
  stepSim(cSim, atkIn, createEmptyInput());
  assert.ok((cSim.fighters[0].lowCounterFrames ?? 0) > 0, 'swinging at a nearby sliding opponent must trigger lowCounterFrames');

  const mv = getMoveData('brawler', 'light1')!;
  cSim.fighters[0].state = 'light1';
  cSim.fighters[0].stateFrame = mv.startup;
  const normalPose: FighterPoseTarget = {
    pelvisY: 0.9, pelvisRotZ: 0, pelvisRotY: 0, torsoRotZ: 0, torsoRotY: 0,
    headRotZ: 0, headX: 0, headY: 0.62, headScale: 1,
    lShZ: 0, lElZ: 0, lWristZ: 0, rShZ: 0, rElZ: 0, rWristZ: 0, lHipZ: 0, lKneeZ: 0, rHipZ: 0, rKneeZ: 0,
    showBow: false, bowPull: 0, showSmear: false, smearOpacity: 0, smearRotZ: 0, smearScale: 1, blendSpeed: 18,
  };
  const crouchPose: FighterPoseTarget = { ...normalPose };
  cSim.fighters[0].lowCounterFrames = 0;
  computeFighterPose(normalPose, cSim.fighters[0], getFighterMeta('brawler'), mv, 1.0, 0);
  cSim.fighters[0].lowCounterFrames = 18;
  computeFighterPose(crouchPose, cSim.fighters[0], getFighterMeta('brawler'), mv, 1.0, 0);
  assert.ok(crouchPose.pelvisY < normalPose.pelvisY - 0.15, 'lowCounterFrames must crouch fighter lower toward the ground');
  assert.ok(crouchPose.torsoRotZ < normalPose.torsoRotZ - 0.4, 'lowCounterFrames must bend torso sharply downward');
});

test('smart adaptive AI calibrates gradually, imitates player prop throws, and uses platforms/ladders', () => {
  const base = createDefaultAiProfile();
  assert.ok((base.skillRating ?? 0) <= 0.2, 'AI must start gentle/forgiving initially');
  const afterWin = updateAiProfile(base, { frames: 600, jumps: 4, dashes: 2, slides: 2, attacks: 12, blocks: 10, specials: 3, grabs: 1 }, true);
  const deltaWin = (afterWin.skillRating ?? 0) - (base.skillRating ?? 0);
  assert.ok(deltaWin > 0 && deltaWin <= 0.04, `AI skill growth must be tiny and gradual (got +${deltaWin})`);
  const afterLoss = updateAiProfile(afterWin, { frames: 600, jumps: 2, dashes: 1, slides: 1, attacks: 8, blocks: 5, specials: 1, grabs: 0 }, false);
  assert.ok((afterLoss.skillRating ?? 0) < (afterWin.skillRating ?? 0), 'AI must soften gently after player loses');

  // In-round prop throw imitation
  const sim = createSimState('quick', 'brawler', 'crimson', createQuickMatchStage('brawler', 4, 0.5, 'classic', 'wolken_dojo'));
  clearBanner(sim);
  sim.roundHabits.grabs = 4;
  sim.fighters[1].x = 2.0; sim.fighters[1].y = 0;
  sim.fighters[0].x = -3.0; sim.fighters[0].y = 0;
  if (sim.props.length > 0) {
    sim.props[0].x = 2.3; sim.props[0].y = 0.2; sim.props[0].broken = false; sim.props[0].heldBy = null;
  }
  let grabbed = false;
  for (let f = 1; f <= 30; f++) {
    sim.frame = f;
    sim.fighters[1].aiDecisionTimer = 0;
    const inp = computeAiInput(sim, sim.fighters[1], sim.fighters[0]);
    if (inp.grabPressed) { grabbed = true; break; }
  }
  assert.equal(grabbed, true, 'AI must imitate player prop-throwing habit when standing near a crate');
});

test('visual & audio polish checks: zero floating background motes, clean Zeichenmann (no green/cape), thin multi-ribbon slash streaks, no squeaky bell audio, and gameover freeze + title demo', () => {
  const arenaSrc = readFileSync(resolve('src/game/three/arenaScene.ts'), 'utf8');
  assert.equal(arenaSrc.includes('showMotes: true'), false, 'arenaScene.ts must not enable floating background rectangles/motes');

  const rigSrc = readFileSync(resolve('src/game/three/stickmanRig.ts'), 'utf8');
  const signMeta = getFighterMeta('pictogram');
  assert.equal(signMeta.accentColor, 0x0f172a, 'Zeichenmann accentColor must be clean black (no green)');
  assert.equal(rigSrc.includes('0x22c55e'), false, 'stickmanRig.ts must not apply green 0x22c55e outline to Zeichenmann');
  assert.equal(rigSrc.includes('smearOuter') && rigSrc.includes('smearTrail'), true, 'stickmanRig.ts must render thin multi-ribbon slash streaks');

  const synthSrc = readFileSync(resolve('src/game/audio/synth.ts'), 'utf8');
  assert.equal(synthSrc.includes('playBellHarmonic'), false, 'synth.ts must not contain squeaky high-pitched bell harmonic helper');

  const vpSrc = readFileSync(resolve('src/game/three/GameViewport.tsx'), 'utf8');
  assert.equal(vpSrc.includes("st.phase === 'gameover' || st.phase === 'paused'"), true, 'GameViewport must freeze completely on gameover/paused');
  assert.equal(vpSrc.includes("st.phase === 'title'"), true, 'GameViewport must run live AI-vs-AI demo duel on title screen');
});

test('speedrun mode: seamless instant respawn, continuous fighting without match stop, streak tracking, and timer completion', () => {
  const sim = createSimState('speedrun', 'brawler', 'stormblade', {
    id: 0, chapter: 0, chapterName: 'Speedrun', title: 'Speedrun', enemyArchetype: 'stormblade',
    theme: 'wolken_dojo', gravityScale: 1.0, aiDifficulty: 0.5, enemyHp: 100, roundsToWin: 999, rewardXp: 100, rewardShards: 50, isBoss: false, description: 'Speedrun'
  }, undefined, undefined, undefined, 60);
  assert.equal(sim.mode, 'speedrun');
  assert.equal(sim.speedrunTotalFrames, 3600);
  assert.equal(sim.speedrunRemainingFrames, 3600);
  assert.equal(sim.speedrunKOCount, 0);
  assert.equal(sim.speedrunStreak, 0);
  assert.equal(sim.matchOver, false);

  clearBanner(sim);

  // 1. Defeating enemy seamlessly increments KOs and streak, heals player, and respawns next challenger immediately
  sim.fighters[0].hp = 50; // Damaged player
  sim.fighters[1].hp = 5;
  sim.fighters[0].x = 0;
  sim.fighters[1].x = 0.6;
  sim.fighters[0].facing = 1;
  sim.fighters[1].facing = -1;
  sim.fighters[0].state = 'heavy';
  sim.fighters[0].stateFrame = getMoveData('brawler', 'heavy')!.startup;
  sim.fighters[0].hasHitThisMove = false;
  stepSim(sim, createEmptyInput(), createEmptyInput());

  assert.equal(sim.speedrunKOCount, 1, 'Defeating enemy must increment speedrunKOCount');
  assert.equal(sim.speedrunStreak, 1, 'Defeating enemy must increment speedrunStreak');
  assert.equal(sim.matchOver, false, 'Speedrun match must NOT end on enemy KO');
  assert.ok(sim.fighters[0].hp > 50, 'Player should be healed upon defeating enemy in Speedrun');
  assert.ok(sim.fighters[1].hp > 0, 'New challenger should be spawned with full HP');
  assert.equal(sim.fighters[1].state, 'jump', 'New challenger enters arena in jump/spawn state');

  // 2. Ring out seamless respawn
  sim.hitstopFrames = 0;
  sim.fighters[1].y = -5.8;
  sim.fighters[1].vy = -2.0;
  sim.fighters[1].grounded = false;
  stepSim(sim, createEmptyInput(), createEmptyInput());

  assert.equal(sim.speedrunKOCount, 2, 'Ring-out on enemy must also increment speedrunKOCount');
  assert.equal(sim.speedrunStreak, 2, 'Ring-out on enemy must increment streak');
  assert.ok(sim.fighters[1].y > 0, 'Enemy must respawn above floor');

  // Player ring-out resets streak
  sim.hitstopFrames = 0;
  sim.fighters[0].y = RING_OUT_Y - 1;
  sim.fighters[0].state = 'idle';
  stepSim(sim, createEmptyInput(), createEmptyInput());

  assert.equal(sim.speedrunStreak, 0, 'Player falling off must reset streak to 0');
  assert.ok(sim.fighters[0].y > 0, 'Player must respawn on platform');

  // 3. Speedrun timer countdown and expiration
  sim.speedrunRemainingFrames = 1;
  stepSim(sim, createEmptyInput(), createEmptyInput());
  assert.equal(sim.matchOver, true, 'Match must finish when speedrun timer reaches 0');
  assert.equal(sim.roundBannerText, 'ZEIT ABGELAUFEN!');
});

test('mobile controller button cleanup and rebalanced knockback invariants', () => {
  const hudSrc = readFileSync(resolve('src/components/GameHud.tsx'), 'utf8');
  assert.equal(hudSrc.includes('!isTouchDevice'), true, 'GameHud must hide Gamepad2 toggle button on touch/mobile devices');
  assert.equal(hudSrc.includes('Math.max(0, Math.ceil(snap.p1Hp))'), true, 'GameHud must clamp HP to 0 so no negative numbers appear');
  assert.equal(hudSrc.includes('SPECIAL READY'), true, 'GameHud must indicate when special attack is ready');

  const titleSrc = readFileSync(resolve('src/components/TitleOverlay.tsx'), 'utf8');
  assert.equal(titleSrc.includes('Speedrun'), true, 'TitleOverlay must feature Speedrun mode button');

  // Rebalanced knockback: grounded hits don't unnecessarily launch fighters into air
  const sim = createSimState('quick', 'brawler', 'stormblade');
  clearBanner(sim);
  sim.fighters[0].x = -1.2;
  sim.fighters[1].x = 0;
  sim.fighters[0].grounded = true;
  sim.fighters[1].grounded = true;

  const inp = createEmptyInput();
  inp.lightPressed = true;
  stepSim(sim, inp, createEmptyInput());

  for (let i = 0; i < 12; i++) {
    stepSim(sim, createEmptyInput(), createEmptyInput());
  }

  // Under rebalanced knockback, light hit keeps defender grounded
  assert.equal(sim.fighters[1].grounded, true, 'Light hit must not violently launch grounded defender into the air');
});

test('grouped motion families provide 60 distinct animations across jump/wallSlide/slide/dash/block/parry/hitstun/clash/knockdown/getup plus lightweight shaders and 12 enriched map backgrounds', () => {
  assert.equal(MOTION_FAMILY_COUNT, 6);
  assert.equal(GROUPED_STATE_ANIMATIONS_COUNT, 60);

  // Verify every fighter in ALL_FIGHTER_ROSTER belongs to a valid motion family
  const seenFamilies = new Set<string>();
  for (const f of ALL_FIGHTER_ROSTER) {
    seenFamilies.add(getMotionFamily(f.id));
  }
  assert.equal(seenFamilies.size, 6, 'All 6 MotionFamily groups must be populated across the 21-fighter roster');

  const mkPose = (): FighterPoseTarget => ({
    pelvisY: 0.9, pelvisRotZ: 0, pelvisRotY: 0, torsoRotZ: 0, torsoRotY: 0,
    headRotZ: 0, headX: 0, headY: 0.62, headScale: 1,
    lShZ: 0, lElZ: 0, lWristZ: 0, rShZ: 0, rElZ: 0, rWristZ: 0, lHipZ: 0, lKneeZ: 0, rHipZ: 0, rKneeZ: 0,
    weaponSpin: 0,
    showBow: false, bowPull: 0, showSmear: false, smearOpacity: 0, smearRotZ: 0, smearScale: 1, blendSpeed: 18,
  });

  const sigOf = (o: FighterPoseTarget): string =>
    `${o.pelvisY.toFixed(2)}|${o.pelvisRotZ.toFixed(2)}|${o.torsoRotZ.toFixed(2)}|${o.lShZ.toFixed(2)}|${o.lElZ.toFixed(2)}|${o.rShZ.toFixed(2)}|${o.rElZ.toFixed(2)}|${o.lHipZ.toFixed(2)}|${o.rHipZ.toFixed(2)}|${o.rKneeZ.toFixed(2)}`;

  // 1 representative fighter per motion family
  const familyReps = ['shadow', 'brawler', 'stormblade', 'ironbot', 'crimson', 'pictogram'] as const;
  const statesToCheck = [
    { state: 'jump', vy: 9.0, stateFrame: 2 },
    { state: 'wallSlide', vy: -1.5, stateFrame: 4 },
    { state: 'slide', vy: 0, stateFrame: 4 },
    { state: 'dash', vy: 0, stateFrame: 3 },
    { state: 'block', vy: 0, stateFrame: 5 },
    { state: 'parry', vy: 0, stateFrame: 3 },
    { state: 'hitstun', vy: 0, stateFrame: 1 },
    { state: 'clash', vy: 0, stateFrame: 2 },
    { state: 'knockdown', vy: 0, stateFrame: 3 },
    { state: 'getup', vy: 0, stateFrame: 6 },
  ] as const;

  for (const sc of statesToCheck) {
    const sigs = new Set<string>();
    for (const arch of familyReps) {
      const sim = createSimState('quick', arch, 'brawler', createQuickMatchStage(arch, 0, 0.2));
      const f = sim.fighters[0];
      f.state = sc.state;
      f.vy = sc.vy;
      f.stateFrame = sc.stateFrame;
      f.isFlying = false;
      const out = mkPose();
      computeFighterPose(out, f, getFighterMeta(arch), null, 1.2, 0.8);
      sigs.add(sigOf(out));
    }
    assert.equal(sigs.size, 6, `${sc.state} must produce 6 distinct motion-family animations (got ${sigs.size})`);
  }

  // Lightweight shader & 12-map background enrichment verification
  const arenaSrc = readFileSync(resolve('src/game/three/arenaScene.ts'), 'utf8');
  assert.equal(arenaSrc.includes('showMotes: true'), false);
  assert.equal(arenaSrc.includes('float fbm('), false, 'Magma shader must use lightweight trig wave without 4-octave FBM loop');
  assert.equal(arenaSrc.includes('uStarMix'), true, 'Sky shader must drive uStarMix');
  assert.equal(arenaSrc.includes('uAuroraMix'), true, 'Sky shader must support uAuroraMix');
  assert.equal(arenaSrc.includes('spinningRotorsZ') && arenaSrc.includes('glidingProps'), true, 'Map backgrounds must animate rotors and gliding props');

  const rigSrc = readFileSync(resolve('src/game/three/stickmanRig.ts'), 'utf8');
  assert.equal(rigSrc.includes('stickman_rim_fast_'), true, 'Stickman rim shader must use fast cubic Fresnel curve');
});

test('title menu hides LVL and coins, Speedrun records persist across reloads, and 3 new arenas are fully wired', () => {
  const titleSrc = readFileSync(resolve('src/components/TitleOverlay.tsx'), 'utf8');
  assert.equal(titleSrc.includes('LVL '), false, 'TitleOverlay must not show LVL badge');
  assert.equal(titleSrc.includes('progress.shards'), false, 'TitleOverlay must not show coins/shards badge');
  assert.equal(titleSrc.includes('progress.quickWins'), true, 'TitleOverlay must display normal-game wins');

  // Speedrun personal best record persistence via localStorage round-trip
  const memStore = new Map<string, string>();
  const origLocalStorage = (globalThis as Record<string, unknown>).localStorage;
  (globalThis as Record<string, unknown>).localStorage = {
    getItem: (k: string) => memStore.get(k) ?? null,
    setItem: (k: string, v: string) => { memStore.set(k, v); },
    removeItem: (k: string) => { memStore.delete(k); },
  };
  try {
    const base = createDefaultProgress();
    base.speedrunBest = { 60: 9, 120: 17 };
    saveProgress(base);
    const loaded = loadProgress();
    assert.deepEqual(loaded.speedrunBest, { 60: 9, 120: 17 }, 'speedrunBest records must survive reload');
  } finally {
    if (origLocalStorage === undefined) {
      delete (globalThis as Record<string, unknown>).localStorage;
    } else {
      (globalThis as Record<string, unknown>).localStorage = origLocalStorage;
    }
  }

  // Verify the 3 brand-new arenas across ALL_MAPS, arena layouts, and all 9 i18n languages
  const newThemes = ['eis_gipfel', 'piraten_schiff', 'kirsch_garten'] as const;
  for (const theme of newThemes) {
    assert.ok(ALL_MAPS.some((m) => m.theme === theme), `${theme} must be in ALL_MAPS`);
    assert.ok(getArenaFloorSegments(theme).length >= 1, `${theme} must define floor segments`);
    assert.ok(getArenaPlatforms(theme, 0).length >= 2, `${theme} must define elevated platforms`);
    assert.ok(getArenaHalfWidth(theme) >= 10, `${theme} must define wide playable halfWidth`);
    for (const lang of LANGUAGE_LIST) {
      assert.ok(
        Boolean(TRANSLATIONS[lang].mapNames[theme]),
        `${theme} must have a localized map name in language "${lang}"`,
      );
    }
  }
  assert.ok(getArenaJumpPads('eis_gipfel').length >= 2, 'eis_gipfel must have jump pads');
  assert.ok(getArenaLadders('piraten_schiff').length >= 2, 'piraten_schiff must have rope ladders');
});

test('hitboxes have zero point-blank blind spots even with reach upgrades, grabs break block, and signature techniques work', () => {
  // 1. Point-blank hitbox check across all 21 fighters with reachMult = 1.0 and 1.15
  for (const meta of ALL_FIGHTER_ROSTER) {
    const sim = createSimState('quick', meta.id, 'brawler', createQuickMatchStage(meta.id, 0, 0.2));
    clearBanner(sim);
    const f = sim.fighters[0];
    f.x = 0;
    f.y = 0;
    f.facing = 1;
    for (const slot of ['light1', 'light2', 'light3', 'heavy', 'grab'] as const) {
      const m = getMoveData(meta.id, slot)!;
      f.state = slot;
      f.stateFrame = m.startup;
      for (const reach of [1.0, 1.15]) {
        f.reachMult = reach;
        const hb = getActiveHitbox(f);
        assert.ok(hb !== null, `${meta.id}.${slot} must produce active hitbox`);
        const innerEdge = hb!.x - hb!.w * 0.5;
        assert.ok(
          innerEdge <= 0.37 * meta.bodyScale,
          `${meta.id}.${slot} (reach=${reach}) inner edge ${innerEdge.toFixed(2)} must cover point-blank range`,
        );
      }
    }
  }

  // 2. Grab breaks passive standing guard
  const grabBlockSim = createSimState('quick', 'brawler', 'crimson', createQuickMatchStage('brawler', 0, 0.2));
  clearBanner(grabBlockSim);
  grabBlockSim.fighters[0].x = 0;
  grabBlockSim.fighters[0].facing = 1;
  grabBlockSim.fighters[1].x = 0.72;
  grabBlockSim.fighters[1].facing = -1;
  grabBlockSim.fighters[1].state = 'block';
  grabBlockSim.fighters[1].stateFrame = 12; // Past parry window
  grabBlockSim.fighters[0].state = 'grab';
  grabBlockSim.fighters[0].stateFrame = getMoveData('brawler', 'grab')!.startup;
  const blkIn = createEmptyInput();
  blkIn.blockHeld = true;
  stepSim(grabBlockSim, createEmptyInput(), blkIn);
  assert.equal(grabBlockSim.fighters[0].state, 'throw', 'grab must break passive standing block and transition to throw');

  // 3. turbo_dash (flitzer) grants hasteFrames on special
  const flitzSim = createSimState('quick', 'flitzer', 'brawler', createQuickMatchStage('flitzer', 0, 0.2));
  clearBanner(flitzSim);
  flitzSim.fighters[0].meter = 50;
  const spIn = createEmptyInput();
  spIn.specialPressed = true;
  for (let i = 0; i < 12; i++) {
    stepSim(flitzSim, i === 0 ? spIn : createEmptyInput(), createEmptyInput());
  }
  assert.ok((flitzSim.fighters[0].hasteFrames ?? 0) > 80, 'flitzer turbo_dash must activate speed surge hasteFrames');

  // 4. lance_vault (pivot_lance) launches upward & forward on special
  const lanceSim = createSimState('quick', 'pivot_lance', 'brawler', createQuickMatchStage('pivot_lance', 0, 0.2));
  clearBanner(lanceSim);
  lanceSim.fighters[0].x = -2.0;
  lanceSim.fighters[0].facing = 1;
  lanceSim.fighters[0].meter = 50;
  let vaulted = false;
  for (let i = 0; i < 14; i++) {
    stepSim(lanceSim, i === 0 ? spIn : createEmptyInput(), createEmptyInput());
    if (lanceSim.fighters[0].y > 0.2 && lanceSim.fighters[0].x > -1.4) {
      vaulted = true;
      break;
    }
  }
  assert.equal(vaulted, true, 'pivot_lance lance_vault must propel fighter upward and forward');

  // 5. belly_bounce (kugel_bauch) rebounds enemy projectiles during special
  const sumoSim = createSimState('quick', 'kugel_bauch', 'stormblade', createQuickMatchStage('kugel_bauch', 0, 0.2));
  clearBanner(sumoSim);
  sumoSim.fighters[0].x = 0;
  sumoSim.fighters[0].facing = 1;
  sumoSim.fighters[0].state = 'special';
  sumoSim.fighters[0].stateFrame = getMoveData('kugel_bauch', 'special')!.startup;
  sumoSim.projectiles.push({
    id: 777, ownerId: 1, archetype: 'stormblade', x: 0.7, y: 1.0, vx: -10, w: 0.85, h: 0.65,
    damage: 12, colorHex: 0x38bdf8, life: 0, maxLife: 2, style: 'lightning',
  });
  stepSim(sumoSim, createEmptyInput(), createEmptyInput());
  assert.equal(sumoSim.projectiles[0].ownerId, 0, 'belly_bounce must reflect enemy projectile back to owner 0');
  assert.ok(sumoSim.projectiles[0].vx > 0, 'belly_bounce reflected projectile must reverse direction');

  // 6. homerun_swing (schlaeger) bats back enemy projectiles at 1.45x speed
  const batSim = createSimState('quick', 'schlaeger', 'ink', createQuickMatchStage('schlaeger', 0, 0.2));
  clearBanner(batSim);
  batSim.fighters[0].x = 0;
  batSim.fighters[0].facing = 1;
  batSim.fighters[0].state = 'special';
  batSim.fighters[0].stateFrame = getMoveData('schlaeger', 'special')!.startup;
  batSim.projectiles.push({
    id: 778, ownerId: 1, archetype: 'ink', x: 1.0, y: 1.0, vx: -10, w: 0.85, h: 0.55,
    damage: 10, colorHex: 0x22c55e, life: 0, maxLife: 2, style: 'arrow',
  });
  stepSim(batSim, createEmptyInput(), createEmptyInput());
  assert.equal(batSim.projectiles[0].ownerId, 0, 'homerun_swing must bat enemy projectile back');
  assert.ok(batSim.projectiles[0].vx > 12, 'homerun_swing batted projectile must fly back faster');

  // 7. haymaker_rush (boxhandschuh) drains extra shield HP on blocked heavy
  const boxerSim = createSimState('quick', 'boxhandschuh', 'crimson', createQuickMatchStage('boxhandschuh', 0, 0.2));
  const normalSim = createSimState('quick', 'brawler', 'crimson', createQuickMatchStage('brawler', 0, 0.2));
  for (const sRef of [boxerSim, normalSim]) {
    clearBanner(sRef);
    sRef.fighters[0].x = 0;
    sRef.fighters[0].facing = 1;
    sRef.fighters[1].x = 0.85;
    sRef.fighters[1].facing = -1;
    sRef.fighters[1].shieldHp = 40;
    sRef.fighters[1].maxShieldHp = 40;
    sRef.fighters[1].shieldUsesLeft = 3;
    sRef.fighters[1].state = 'block';
    sRef.fighters[1].stateFrame = 12;
    sRef.fighters[0].state = 'heavy';
    sRef.fighters[0].stateFrame = getMoveData(sRef.fighters[0].archetype, 'heavy')!.startup;
    stepSim(sRef, createEmptyInput(), blkIn);
  }
  assert.ok(
    boxerSim.fighters[1].shieldHp < normalSim.fighters[1].shieldHp,
    `haymaker_rush must drain more shield HP (${boxerSim.fighters[1].shieldHp} < ${normalSim.fighters[1].shieldHp})`,
  );

  // 8. Opposing projectiles clash and cancel in mid-air
  const clashProjSim = createSimState('quick', 'ink', 'stormblade', createQuickMatchStage('ink', 0, 0.2));
  clearBanner(clashProjSim);
  clashProjSim.projectiles.push(
    { id: 801, ownerId: 0, archetype: 'ink', x: -0.1, y: 1.1, vx: 12, w: 0.85, h: 0.65, damage: 10, colorHex: 0x38bdf8, life: 0, maxLife: 2, style: 'arrow' },
    { id: 802, ownerId: 1, archetype: 'stormblade', x: 0.1, y: 1.1, vx: -12, w: 0.85, h: 0.65, damage: 10, colorHex: 0xf97316, life: 0, maxLife: 2, style: 'lightning' },
  );
  const clashEvs = stepSim(clashProjSim, createEmptyInput(), createEmptyInput());
  assert.equal(clashEvs.some((e) => e.type === 'clash'), true, 'opposing projectiles must emit clash event');
  assert.equal(clashProjSim.projectiles.length, 0, 'clashing opposing projectiles must cancel each other');
});

test('viral combat choreography (pelvisX recoil/lunge), live weapon trails, bloom, impact lighting, and anime camera are wired', () => {
  const sim = createSimState('quick', 'stormblade', 'brawler', createQuickMatchStage('stormblade', 0, 0.2));
  const f = sim.fighters[0];
  const meta = getFighterMeta(f.archetype);
  const heavyMove = getMoveData(f.archetype, 'heavy')!;
  const out: FighterPoseTarget = {
    pelvisX: 0, pelvisY: 0.9, pelvisRotZ: 0, pelvisRotY: 0, torsoRotZ: 0, torsoRotY: 0,
    headRotZ: 0, headX: 0, headY: 0.62, headScale: 1,
    lShZ: 0, lElZ: 0, lWristZ: 0, rShZ: 0, rElZ: 0, rWristZ: 0,
    lHipZ: 0, lKneeZ: 0, rHipZ: 0, rKneeZ: 0,
    showBow: false, bowPull: 0, showSmear: false, smearOpacity: 0, smearRotZ: 0, smearScale: 1, blendSpeed: 18,
  };

  // Windup must visibly recoil backward (pelvisX < 0)
  f.state = 'heavy';
  f.stateFrame = Math.max(1, Math.floor(heavyMove.startup * 0.7));
  computeFighterPose(out, f, meta, heavyMove, 1.0, 0);
  assert.ok((out.pelvisX ?? 0) < -0.05, `heavy windup must recoil backward (got ${out.pelvisX})`);

  // Active strike must lunge explosively forward (pelvisX > 0)
  f.stateFrame = heavyMove.startup + 1;
  computeFighterPose(out, f, meta, heavyMove, 1.0, 0);
  assert.ok((out.pelvisX ?? 0) > 0.15, `heavy active strike must lunge forward (got ${out.pelvisX})`);

  // Hitstun must snap backward on impact
  f.state = 'hitstun';
  f.stateFrame = 1;
  computeFighterPose(out, f, meta, null, 1.0, 0);
  assert.ok((out.pelvisX ?? 0) < -0.08, `hitstun must recoil backward (got ${out.pelvisX})`);

  // Verify 10/10 rendering & VFX pipeline hooks in source modules
  const vpSrc = readFileSync(resolve('src/game/three/GameViewport.tsx'), 'utf8');
  assert.ok(vpSrc.includes('UnrealBloomPass'), 'GameViewport must include selective UnrealBloomPass for hardware GPUs');
  assert.ok(vpSrc.includes('impactLight'), 'GameViewport must drive dynamic combat impact PointLight');
  assert.ok(vpSrc.includes('impactCrossPool'), 'GameViewport must pool viral anime impact cross-slashes');
  assert.ok(vpSrc.includes('setFromUnitVectors'), 'GameViewport must orient spark streaks along velocity');
  assert.ok(vpSrc.includes('camRoll'), 'GameViewport must apply smooth cinematic camera roll');

  const rigSrc = readFileSync(resolve('src/game/three/stickmanRig.ts'), 'utf8');
  assert.ok(rigSrc.includes('weaponTrailMesh'), 'stickmanRig must render live continuous weapon/fist motion trail ribbon');
  assert.ok(rigSrc.includes('pose.pelvisX'), 'stickmanRig must apply pose.pelvisX lunge/recoil');

  const arenaSrc = readFileSync(resolve('src/game/three/arenaScene.ts'), 'utf8');
  assert.ok(arenaSrc.includes('lightShaftsGroup'), 'arenaScene must include atmospheric depth light shafts');
  assert.ok(arenaSrc.includes('roughnessMap: textures.floorRoughness'), 'arenaScene decks must use floorRoughness for specular combat reflections');
});

test('restrained non-blinding shaders, matte pirate sails, spam-VFX damper, animated pocket-watch head, and 4 new abilities work cleanly', () => {
  // 1. Matte sails, restrained bloom, and VFX spam damper
  const arenaSrc = readFileSync(resolve('src/game/three/arenaScene.ts'), 'utf8');
  assert.ok(
    /sailCanvasMat[\s\S]{0,240}roughness:\s*0\.9[5-9]/.test(arenaSrc),
    'pirate ship sailCanvasMat must stay strictly matte cloth (roughness >= 0.95)',
  );
  const vpSrc = readFileSync(resolve('src/game/three/GameViewport.tsx'), 'utf8');
  assert.ok(vpSrc.includes('vfxSpamHeat'), 'GameViewport must include vfxSpamHeat anti-spam VFX damper');
  assert.ok(
    /new UnrealBloomPass\([\s\S]{0,80}0\.1[0-8],\s*0\.2[0-9],\s*0\.9[5-9]\)/.test(vpSrc),
    'UnrealBloomPass must use restrained strength and high threshold (>= 0.95) so matte surfaces never glow',
  );

  // 2. Pocket-watch head stickman (Uhrwerk) has moving hour, minute, and second clock hands
  const chronoMeta = getFighterMeta('chrono_tick');
  assert.equal(chronoMeta.name, 'Uhrwerk');
  assert.equal(chronoMeta.rigStyle, 'clock_head');
  assert.equal(chronoMeta.ability, 'chrono_rewind');
  const rigSrc = readFileSync(resolve('src/game/three/stickmanRig.ts'), 'utf8');
  assert.ok(
    rigSrc.includes('clockHourHands') && rigSrc.includes('clockMinuteHands') && rigSrc.includes('clockSecondHands'),
    'stickmanRig must animate hour, minute, and second hands on the pocket-watch head',
  );

  // 3. chrono_rewind (chrono_tick) slows opponent & grants Uhrwerk hasteFrames
  const spIn = createEmptyInput();
  spIn.specialPressed = true;
  const chronoSim = createSimState('quick', 'chrono_tick', 'brawler', createQuickMatchStage('chrono_tick', 0, 0.2));
  clearBanner(chronoSim);
  chronoSim.fighters[0].meter = 60;
  let timeSlowSeen = false;
  for (let i = 0; i < 16; i++) {
    const evs = stepSim(chronoSim, i === 0 ? spIn : createEmptyInput(), createEmptyInput());
    if (evs.some((e) => e.type === 'timeSlow')) timeSlowSeen = true;
  }
  assert.equal(timeSlowSeen, true, 'chrono_rewind must emit timeSlow event');
  assert.ok(chronoSim.fighters[1].slowedFrames > 40, 'chrono_rewind must slow opponent');
  assert.ok((chronoSim.fighters[0].hasteFrames ?? 0) > 40, 'chrono_rewind must grant Uhrwerk haste');

  // 4. anchor_hook (anchor_jack) reels hit opponent cleanly inward toward Korsar
  const anchorSim = createSimState('quick', 'anchor_jack', 'brawler', createQuickMatchStage('anchor_jack', 0, 0.2));
  clearBanner(anchorSim);
  anchorSim.fighters[0].x = -1.0;
  anchorSim.fighters[0].facing = 1;
  anchorSim.fighters[1].x = 0.8;
  anchorSim.fighters[1].facing = -1;
  anchorSim.fighters[0].state = 'special';
  anchorSim.fighters[0].stateFrame = getMoveData('anchor_jack', 'special')!.startup;
  stepSim(anchorSim, createEmptyInput(), createEmptyInput());
  assert.ok(anchorSim.fighters[1].vx < -3.0, `anchor_hook must reel opponent inward toward attacker (got vx=${anchorSim.fighters[1].vx})`);

  // 5. whip_snare (volt_whip) pops hit opponent upward into juggle range
  const whipSim = createSimState('quick', 'volt_whip', 'brawler', createQuickMatchStage('volt_whip', 0, 0.2));
  clearBanner(whipSim);
  whipSim.fighters[0].x = -1.2;
  whipSim.fighters[0].facing = 1;
  whipSim.fighters[1].x = 0.9;
  whipSim.fighters[1].facing = -1;
  whipSim.fighters[0].state = 'special';
  whipSim.fighters[0].stateFrame = getMoveData('volt_whip', 'special')!.startup;
  stepSim(whipSim, createEmptyInput(), createEmptyInput());
  assert.ok(whipSim.fighters[1].vy >= 4.5, `whip_snare must pop opponent upward for juggles (got vy=${whipSim.fighters[1].vy})`);

  // 6. gravity_pull (grav_monk) pulls opponent inward AND reflects enemy projectiles
  const gravSim = createSimState('quick', 'grav_monk', 'stormblade', createQuickMatchStage('grav_monk', 0, 0.2));
  clearBanner(gravSim);
  gravSim.fighters[0].x = -1.0;
  gravSim.fighters[0].facing = 1;
  gravSim.fighters[1].x = 2.4;
  gravSim.fighters[1].facing = -1;
  gravSim.fighters[0].state = 'special';
  gravSim.fighters[0].stateFrame = getMoveData('grav_monk', 'special')!.startup - 1;
  gravSim.projectiles.push({
    id: 909, ownerId: 1, archetype: 'stormblade', x: 0.4, y: 1.0, vx: -10, w: 0.85, h: 0.65,
    damage: 12, colorHex: 0x38bdf8, life: 0, maxLife: 2, style: 'lightning',
  });
  stepSim(gravSim, createEmptyInput(), createEmptyInput());
  assert.ok(gravSim.fighters[1].vx < -3.0, `gravity_pull must pull nearby opponent inward (got vx=${gravSim.fighters[1].vx})`);
  assert.equal(gravSim.projectiles[0].ownerId, 0, 'gravity_pull must reflect incoming enemy projectile');
  assert.ok(gravSim.projectiles[0].vx > 0, 'gravity_pull reflected projectile must fly back toward rival');

  // 7. airAttack land-cancel cleanly recovers fighter when landing mid-active
  const landSim = createSimState('quick', 'chrono_tick', 'brawler', createQuickMatchStage('chrono_tick', 0, 0.2));
  clearBanner(landSim);
  const f0 = landSim.fighters[0];
  const airMv = getMoveData('chrono_tick', 'airAttack')!;
  f0.x = 0;
  f0.y = 0.08;
  f0.vy = -6.0;
  f0.grounded = false;
  f0.state = 'airAttack';
  f0.stateFrame = airMv.startup + 2;
  stepSim(landSim, createEmptyInput(), createEmptyInput());
  assert.equal(f0.grounded, true, 'fighter must land on floor');
  assert.equal(f0.state, 'idle', 'airAttack must land-cancel cleanly into idle upon touching ground');
});

test('10/10 visual clarity (far fog & restrained glows), Pokémon stat radar without % or tier clutter, 2D outlines, and hitstop input buffering', () => {
  // 1. Fog starts far (>= 65) and ends far (>= 150); no high-opacity (>= 0.35) glow sprites remain in arenaScene.ts
  const arenaSrc = readFileSync(resolve('src/game/three/arenaScene.ts'), 'utf8');
  const fogMatch = arenaSrc.match(/new THREE\.Fog\(pal\.fog,\s*(\d+),\s*(\d+)\)/);
  assert.ok(fogMatch, 'arenaScene must configure THREE.Fog');
  assert.ok(Number(fogMatch[1]) >= 65, `Fog near plane must be >= 65 for clear visibility (got ${fogMatch[1]})`);
  assert.ok(Number(fogMatch[2]) >= 150, `Fog far plane must be >= 150 (got ${fogMatch[2]})`);
  const highGlowOps = [...arenaSrc.matchAll(/glowSprite[\s\S]{0,140}?opacity:\s*([0-9.]+)/g)].map((m) => Number(m[1]));
  assert.ok(highGlowOps.length > 0, 'expected glowSprite definitions in arenaScene');
  for (const op of highGlowOps) {
    assert.ok(op <= 0.28, `glowSprite opacity must be restrained <= 0.28 to avoid glare (found ${op})`);
  }
  assert.ok(arenaSrc.includes('lightShaftsGroup.visible = !isDaylightTheme'), 'daylight maps must disable light shafts');

  // 2. Classic Pokémon-style radar profiles across all 24 playable fighters
  const signatures = new Set<string>();
  for (const f of FIGHTER_ROSTER) {
    const p = computeFighterRadarProfile(f.id);
    for (const [k, v] of Object.entries(p)) {
      assert.ok(v >= 0.28 && v <= 1.0, `${f.id}.${k} must stay within [0.28, 1.0] (got ${v})`);
    }
    signatures.add(`${p.power}-${p.speed}-${p.jump}-${p.reach}-${p.endurance}`);
  }
  assert.ok(signatures.size >= 16, `fighters must have varied radar profiles (got ${signatures.size} unique shapes)`);
  // Heavy tank (ironbot / Eisen-Titan) must exceed speedster (flitzer) in endurance, while flitzer exceeds ironbot in speed
  const titanRadar = computeFighterRadarProfile('ironbot');
  const flitzerRadar = computeFighterRadarProfile('flitzer');
  assert.ok(titanRadar.endurance > flitzerRadar.endurance, 'Eisen-Titan must out-endure Flitzer on radar');
  assert.ok(flitzerRadar.speed > titanRadar.speed, 'Flitzer must out-speed Eisen-Titan on radar');

  // 3. CharacterSelectModal shows Pokémon radar + fighter name beneath preview, with ZERO % bars and ZERO tier labels
  const modalSrc = readFileSync(resolve('src/components/CharacterSelectModal.tsx'), 'utf8');
  assert.ok(modalSrc.includes('data-testid="fighter-stat-radar"'), 'CharacterSelectModal must render Pokémon stat radar');
  assert.ok(modalSrc.includes('data-testid="selected-fighter-name"'), 'CharacterSelectModal must render selected fighter name below preview');
  assert.equal(modalSrc.includes('tierLabel'), false, 'CharacterSelectModal must NOT show strength tier labels');
  assert.equal(modalSrc.includes('t.veryStrong'), false, 'CharacterSelectModal must NOT show "Sehr stark" tier badge');
  assert.equal(modalSrc.includes('powerMult * 100'), false, 'CharacterSelectModal must NOT show % stat readouts');
  assert.equal(modalSrc.includes('moveSpeedMult * 100'), false, 'CharacterSelectModal must NOT show % speed readouts');

  // 4. All 2D stickmen receive crisp dark outer silhouette contrast outlines
  const rigSrc = readFileSync(resolve('src/game/three/stickmanRig.ts'), 'utf8');
  assert.ok(rigSrc.includes('const edgeMat2D = is2D'), 'all 2D stickmen must receive an edgeMat2D silhouette outline');

  // 5. Street Fighter-grade hitstop input buffering: pressing light during hitstop executes combo cancel immediately after freeze ends
  const sim = createSimState('quick', 'brawler', 'crimson', createQuickMatchStage('brawler', 0, 0.2));
  clearBanner(sim);
  const p1 = sim.fighters[0];
  const p2 = sim.fighters[1];
  p1.x = 0; p1.y = 0; p1.facing = 1;
  p2.x = 0.85; p2.y = 0; p2.facing = -1;
  p1.state = 'light1';
  p1.stateFrame = getMoveData('brawler', 'light1')!.startup;
  // Trigger hit + hitstop
  stepSim(sim, createEmptyInput(), createEmptyInput());
  assert.ok(sim.hitstopFrames > 0, 'clean light1 hit must trigger hitstop frames');
  assert.equal(p1.hasHitThisMove, true, 'light1 must register hit');
  // Press light ONCE during hitstop freeze frame
  const lightIn = createEmptyInput();
  lightIn.lightPressed = true;
  stepSim(sim, lightIn, createEmptyInput());
  // Step remaining hitstop + 2 normal frames with empty input — buffered light must cancel straight into light2!
  const remaining = sim.hitstopFrames;
  for (let i = 0; i < remaining + 2; i++) {
    stepSim(sim, createEmptyInput(), createEmptyInput());
  }
  assert.equal(p1.state, 'light2', `buffered light pressed during hitstop must cancel into light2 (got ${p1.state})`);
});

test('all 24 playable characters can grab and throw props (grounded, airborne, single-hold on double_carry, and during cooldown)', () => {
  for (const meta of FIGHTER_ROSTER) {
    // 1. Grab + throw with grabPressed (even for double_carry / titan_armor holding only 1 prop!)
    const sim = createSimState('training', meta.id, 'brawler', createQuickMatchStage(meta.id, 0, 0.1, 'classic', 'wolken_dojo'));
    clearBanner(sim);
    const p1 = sim.fighters[0];
    const p2 = sim.fighters[1];
    p1.x = -3; p1.y = 0; p1.facing = 1;
    p2.x = 6; p2.y = 0; p2.facing = -1;
    // Keep only 1 prop right next to p1 so double_carry tests throwing 1 prop when no 2nd prop is nearby
    sim.props = [sim.props[0]];
    const prop = sim.props[0];
    prop.x = -2.3; prop.y = 0; prop.vx = 0; prop.vy = 0; prop.broken = false; prop.heldBy = null;

    const grabIn = createEmptyInput();
    grabIn.grabPressed = true;
    stepSim(sim, grabIn, createEmptyInput());
    assert.equal(p1.grabbedPropIds.length, 1, `${meta.id} must pick up nearby prop on grabPressed`);

    // Throwing with grabPressed must work immediately even with attackCooldown > 0
    p1.attackCooldown = 10;
    const throwIn = createEmptyInput();
    throwIn.grabPressed = true;
    const evs = stepSim(sim, throwIn, createEmptyInput());
    assert.equal(p1.grabbedPropIds.length, 0, `${meta.id} must throw held prop on grabPressed`);
    assert.equal(prop.heldBy, null, `${meta.id} thrown prop must no longer be held`);
    assert.equal(prop.thrownBy, 0, `${meta.id} thrown prop must record thrownBy=0`);
    assert.ok(Math.abs(prop.vx) >= 15, `${meta.id} thrown prop must launch with high velocity (got ${prop.vx})`);
    assert.ok(evs.some((e) => e.type === 'throw'), `${meta.id} must emit throw event`);

    // 2. Airborne throw with heavyPressed
    const simAir = createSimState('training', meta.id, 'brawler', createQuickMatchStage(meta.id, 0, 0.1, 'classic', 'wolken_dojo'));
    clearBanner(simAir);
    const fAir = simAir.fighters[0];
    fAir.x = 0; fAir.y = 2.5; fAir.grounded = false; fAir.facing = 1; fAir.attackCooldown = 8;
    const pAir = simAir.props[0];
    pAir.heldBy = 0;
    fAir.grabbedPropId = pAir.id;
    fAir.grabbedPropIds = [pAir.id];
    const heavyIn = createEmptyInput();
    heavyIn.heavyPressed = true;
    stepSim(simAir, heavyIn, createEmptyInput());
    assert.equal(fAir.grabbedPropIds.length, 0, `${meta.id} must throw held prop while airborne on heavyPressed`);
    assert.equal(pAir.thrownBy, 0, `${meta.id} airborne heavy throw must launch prop`);
  }
});

test('props and fighters thrown below or beside islands never clip or glitch inside solid island slabs', () => {
  const testThemes = ['wolken_dojo', 'skizzen_plateau', 'neon_klippe'] as const;
  for (const theme of testThemes) {
    const sim = createSimState('quick', 'brawler', 'crimson', createQuickMatchStage('brawler', 0, 0.2, 'classic', theme));
    clearBanner(sim);
    const segs = getArenaFloorSegments(theme);
    const leftSeg = segs[0];
    const leftRim = leftSeg.x - leftSeg.w * 0.5;
    const p1 = sim.fighters[0];
    const prop = sim.props[0];

    // Place fighter hanging below and outside left island rim, facing INWARD toward the island
    p1.x = leftRim - 1.0;
    p1.y = -1.8;
    p1.vx = 0;
    p1.vy = -1.0;
    p1.grounded = false;
    p1.facing = 1;
    prop.heldBy = 0;
    p1.grabbedPropId = prop.id;
    p1.grabbedPropIds = [prop.id];

    // Throw the prop straight toward the underside/side of the island!
    const throwIn = createEmptyInput();
    throwIn.heavyPressed = true;
    stepSim(sim, throwIn, createEmptyInput());
    assert.equal(prop.heldBy, null, `${theme}: prop must be released on throw`);

    // Simulate 150 frames and assert prop NEVER enters any solid island body or snaps upward onto deck
    for (let f = 0; f < 150; f++) {
      if (prop.broken) break;
      stepSim(sim, createEmptyInput(), createEmptyInput());
      if (prop.broken) break;
      assert.ok(prop.y < -0.05, `${theme}: prop thrown below island must never snap up onto deck (y=${prop.y})`);
      for (const s of segs) {
        const segLeft = s.x - s.w * 0.5 - prop.w * 0.5 + 0.02;
        const segRight = s.x + s.w * 0.5 + prop.w * 0.5 - 0.02;
        const sTop = s.y ?? 0;
        const insideSolid = prop.y < sTop - 0.04 && prop.x > segLeft && prop.x < segRight;
        assert.equal(
          insideSolid,
          false,
          `${theme}: prop glitched inside island slab at frame ${f} (x=${prop.x.toFixed(2)}, y=${prop.y.toFixed(2)})`,
        );
      }
    }
    assert.equal(prop.broken, true, `${theme}: prop thrown below island must fall cleanly to RING_OUT_Y and break instead of bouncing forever`);
  }
});

test('all 25 fighters have valid active hitboxes with zero blind spots and thrown props respect invulnerability', () => {
  const states = ['light1', 'light2', 'light3', 'heavy', 'airAttack', 'grab', 'special', 'finisher'] as const;
  for (const meta of ALL_FIGHTER_ROSTER) {
    const sim = createSimState('training', meta.id, 'brawler', createQuickMatchStage('brawler', 0, 0.1));
    clearBanner(sim);
    const f = sim.fighters[0];
    const opp = sim.fighters[1];
    f.x = 0; f.y = 0; f.facing = 1;
    opp.x = 0.85; opp.y = 0; opp.facing = -1;

    for (const st of states) {
      const move = getMoveData(meta.id, st);
      assert.ok(move, `${meta.id} must define move data for ${st}`);
      f.state = st;
      f.stateFrame = move.startup;
      const hb = getActiveHitbox(f);
      assert.ok(hb && hb.w > 0 && hb.h > 0, `${meta.id}.${st} must produce positive active hitbox`);
      assert.ok(Number.isFinite(hb.x) && Number.isFinite(hb.y), `${meta.id}.${st} hitbox coords must be finite`);
      // Verify active hitbox overlaps close-range standing opponent hurtbox
      const hurt = getHurtbox(opp);
      const overlapsX = Math.abs(hb.x - hurt.x) * 2 < hb.w + hurt.w;
      const overlapsY = Math.abs(hb.y - hurt.y) * 2 < hb.h + hurt.h;
      assert.ok(overlapsX && overlapsY, `${meta.id}.${st} must connect at close range (0.85m) with no blind spot`);
    }
  }

  // Thrown prop must not shatter pointlessly on an invulnerable fighter
  const simInv = createSimState('training', 'brawler', 'crimson', createQuickMatchStage('brawler', 0, 0.1));
  clearBanner(simInv);
  const target = simInv.fighters[1];
  target.x = 2.0; target.y = 0; target.invulnFrames = 15;
  const crate = simInv.props[0];
  crate.x = 1.6; crate.y = 0.8; crate.vx = 18; crate.vy = 0; crate.heldBy = null; crate.thrownBy = 0; crate.broken = false;
  stepSim(simInv, createEmptyInput(), createEmptyInput());
  assert.equal(crate.broken, false, 'thrown prop must pass cleanly through invulnerable opponent without breaking');
});

test('every armed fighter weapon has its own unique synthesized sound profile', async () => {
  const { getWeaponSoundProfile } = await import('../audio/synth');
  const armed = ALL_FIGHTER_ROSTER.filter((f) => f.weapon !== 'none');
  const seenIds = new Set<string>();
  for (const f of armed) {
    const profile = getWeaponSoundProfile(f.id);
    assert.equal(profile.weapon, f.weapon, `${f.id} sound profile must match weapon ${f.weapon}`);
    assert.equal(seenIds.has(profile.id), false, `weapon ${f.weapon} (${f.id}) must have a unique sound profile id`);
    seenIds.add(profile.id);
  }
  assert.equal(seenIds.size, armed.length, 'all 13 armed fighters must have 13 distinct weapon sound profiles');
});

test('pressing Carry/Aufheben (grabPressed) without a nearby or held prop never triggers an unwanted attack', () => {
  for (const arch of ['brawler', 'stormblade', 'yellow', 'ironbot', 'schlaeger', 'anchor_jack', 'volt_whip'] as const) {
    const sim = createSimState('training', arch, 'crimson', createQuickMatchStage(arch, 0, 0.1));
    clearBanner(sim);
    sim.props = [];
    const p1 = sim.fighters[0];
    const p2 = sim.fighters[1];
    p1.x = 0; p1.y = 0; p1.facing = 1;
    p2.x = 0.85; p2.y = 0; p2.facing = -1;

    const snapNoProp = buildHudSnapshot(sim, 'playing', false);
    assert.equal(snapNoProp.p1NearProp, false, `${arch}: p1NearProp must be false when no props exist`);

    const grabIn = createEmptyInput();
    grabIn.grabPressed = true;
    stepSim(sim, grabIn, createEmptyInput());
    assert.equal(p1.state, 'idle', `${arch}: pressing Carry/Grab without a prop must stay idle and NEVER attack (got ${p1.state})`);
    assert.equal(p2.hp, p2.maxHp, `${arch}: pressing Carry/Grab without a prop must deal zero damage`);
  }

  // Verify p1NearProp turns true when standing next to a grabbable prop
  const simProp = createSimState('training', 'brawler', 'crimson', createQuickMatchStage('brawler', 0, 0.1));
  clearBanner(simProp);
  simProp.fighters[0].x = -3.0;
  simProp.props[0].x = -2.4;
  simProp.props[0].y = 0;
  assert.equal(buildHudSnapshot(simProp, 'playing', false).p1NearProp, true, 'p1NearProp must be true beside a crate');
});

test('Last-20% Cinematic Awakening triggers brief pause + hyper-speed surge for ALL 25 fighters, Perfect Dodge awards slow-mo & meter, and knockback stays balanced', () => {
  // 1. Every playable fighter has a unique Last-20% Awakening that pauses briefly & grants hyper-speed!
  const seenLabels = new Set<string>();
  for (const meta of ALL_FIGHTER_ROSTER) {
    const sim = createSimState('quick', 'brawler', meta.id, createQuickMatchStage('brawler', 0, 0.2));
    clearBanner(sim);
    const atk = sim.fighters[0];
    const def = sim.fighters[1];
    def.hp = Math.floor(def.maxHp * 0.21) + 2; // Drop cleanly into (0, 20%] on single light hit
    atk.x = 0; def.x = 0.85; atk.facing = 1;
    atk.state = 'light1';
    atk.stateFrame = getMoveData('brawler', 'light1')!.startup;
    const evs = stepSim(sim, createEmptyInput(), createEmptyInput());
    assert.equal(def.awakened, true, `${meta.id} must awaken at <=20% HP (hp=${def.hp}/${def.maxHp})`);
    assert.ok(sim.hitstopFrames >= 14, `${meta.id} Awakening must briefly pause game (hitstop=${sim.hitstopFrames})`);
    assert.ok(def.hasteFrames >= 360, `${meta.id} Awakening must grant hyper-speed surge`);
    const awakenEv = evs.find((e) => e.type === 'weaponPlant' || e.type === 'clutchAwaken');
    assert.ok(awakenEv && awakenEv.label, `${meta.id} must emit labeled Awakening event`);
    seenLabels.add(awakenEv!.label!);
  }
  assert.equal(seenLabels.size, ALL_FIGHTER_ROSTER.length, 'every fighter must have their own unique Awakening callout label');

  // 2. Perfect Dodge: dashing with i-frames through an active enemy hitbox grants slow-mo + meter + perfectDodge event
  const dodgeSim = createSimState('quick', 'brawler', 'crimson', createQuickMatchStage('brawler', 0, 0.2));
  clearBanner(dodgeSim);
  const attacker = dodgeSim.fighters[1];
  const dodger = dodgeSim.fighters[0];
  attacker.x = 0; attacker.y = 0; attacker.facing = -1;
  dodger.x = -0.8; dodger.y = 0; dodger.facing = 1;
  dodger.meter = 10;
  dodger.state = 'dash';
  dodger.stateFrame = 2;
  dodger.invulnFrames = 8;
  attacker.state = 'light1';
  attacker.stateFrame = getMoveData('crimson', 'light1')!.startup;
  const dodgeEvs = stepSim(dodgeSim, createEmptyInput(), createEmptyInput());
  assert.equal(dodgeEvs.some((e) => e.type === 'perfectDodge'), true, 'evading active strike during dash i-frames must trigger perfectDodge');
  assert.ok(dodger.meter >= 24, `perfectDodge must award +15 meter (got ${dodger.meter})`);
  assert.ok(dodgeSim.slowMoFrames >= 10, 'perfectDodge must trigger cinematic slow-mo');
  assert.equal(dodger.hp, dodger.maxHp, 'perfectDodge must take zero damage');

  // 3. Rebalanced knockback: every light hit has crisp minimum pushback (>=3.4) and heavy/finisher stays capped (<=10.0)
  const kbSim = createSimState('quick', 'brawler', 'ironbot', createQuickMatchStage('brawler', 0, 0.2));
  clearBanner(kbSim);
  kbSim.props = [];
  kbSim.fighters[0].x = 0; kbSim.fighters[1].x = 0.85; kbSim.fighters[0].facing = 1;
  kbSim.fighters[0].state = 'light1';
  kbSim.fighters[0].stateFrame = getMoveData('brawler', 'light1')!.startup;
  stepSim(kbSim, createEmptyInput(), createEmptyInput());
  assert.ok(Math.abs(kbSim.fighters[1].vx) >= 3.4 && Math.abs(kbSim.fighters[1].vx) <= 7.2, `light1 pushback must feel crisp and balanced (got vx=${kbSim.fighters[1].vx})`);

  const finSim = createSimState('quick', 'schlaeger', 'flitzer', createQuickMatchStage('schlaeger', 0, 0.2));
  clearBanner(finSim);
  finSim.props = [];
  finSim.fighters[0].x = 0; finSim.fighters[1].x = 0.9; finSim.fighters[0].facing = 1;
  finSim.fighters[1].hp = 40;
  finSim.fighters[0].state = 'finisher';
  finSim.fighters[0].stateFrame = getMoveData('schlaeger', 'finisher')!.startup;
  stepSim(finSim, createEmptyInput(), createEmptyInput());
  assert.ok(Math.abs(finSim.fighters[1].vx) >= 5.5 && Math.abs(finSim.fighters[1].vx) <= 10.0, `finisher knockback must be dramatic yet bounded (got vx=${finSim.fighters[1].vx})`);
});

test('hidden long-term mastery silently grants +5% attack power every 100 wins without UI mention', async () => {
  const { createDefaultProgress, computePlayerStatModifiers } = await import('./progression');
  const p0 = createDefaultProgress();
  p0.totalWins = 99;
  const m99 = computePlayerStatModifiers(p0);
  assert.equal(m99.attackMult, 1.0, 'below 100 wins must grant zero veteran bonus');

  const p100 = { ...p0, totalWins: 100 };
  const m100 = computePlayerStatModifiers(p100);
  assert.ok(Math.abs(m100.attackMult - 1.05) < 1e-6, `100 wins must silently grant +5% attackMult (got ${m100.attackMult})`);

  const p200 = { ...p0, totalWins: 250 };
  const m250 = computePlayerStatModifiers(p200);
  assert.ok(Math.abs(m250.attackMult - 1.10) < 1e-6, `250 wins must silently grant +10% attackMult (got ${m250.attackMult})`);
});

test('local 1v1 versus mode runs fair P1 vs P2 human duels and lets P2 win cleanly', () => {
  const stage = createQuickMatchStage('brawler', 0, 0.2, 'classic', 'wolken_dojo', 'stormblade');
  const sim = createSimState('versus', 'brawler', 'stormblade', stage, {
    attackMult: 2.0,
    defenseMult: 2.0,
    speedMult: 2.0,
    meterMult: 2.0,
    parryBonus: 6,
    reachMult: 1.5,
  });
  assert.equal(sim.mode, 'versus');
  assert.equal(sim.fighters[0].attackMult, 1.0, 'versus mode must ignore asymmetric shop attack upgrades for fairness');
  assert.equal(sim.fighters[1].attackMult, 1.0, 'versus mode must keep both fighters on equal footing');
  assert.equal(sim.fighters[0].maxHp, getFighterMeta('brawler').baseHp, 'versus mode uses clean base fighter HP for P1');
  assert.equal(sim.fighters[1].maxHp, getFighterMeta('stormblade').baseHp, 'versus mode uses clean base fighter HP for P2');
  assert.equal(sim.fighters[0].maxShieldHp, 0, 'versus mode starts without asymmetric shop shields');
  assert.equal(sim.fighters[1].maxShieldHp, 0, 'versus mode keeps P2 shield symmetric');
  clearBanner(sim);

  // Move both P1 and P2 independently via human inputs
  const p1Start = sim.fighters[0].x;
  const p2Start = sim.fighters[1].x;
  const p1In = createEmptyInput();
  p1In.right = true;
  const p2In = createEmptyInput();
  p2In.left = true;
  for (let i = 0; i < 12; i++) stepSim(sim, p1In, p2In);
  assert.ok(sim.fighters[0].x > p1Start + 0.5, 'P1 must move right on human input in versus mode');
  assert.ok(sim.fighters[1].x < p2Start - 0.5, 'P2 must move left on human input in versus mode');

  // Verify P2 can KO P1 and win the match (winnerId === 1)
  sim.roundsWon = [0, sim.stage.roundsToWin - 1];
  sim.fighters[0].x = 0;
  sim.fighters[0].y = 0;
  sim.fighters[0].hp = 5;
  sim.fighters[1].x = 0.85;
  sim.fighters[1].y = 0;
  sim.fighters[1].facing = -1;
  sim.fighters[1].state = 'heavy';
  sim.fighters[1].stateFrame = getMoveData('stormblade', 'heavy')!.startup;
  stepSim(sim, createEmptyInput(), createEmptyInput());
  assert.equal(sim.fighters[0].state, 'ko', 'P2 strike must KO P1');
  for (let i = 0; i < 260 && !sim.matchOver; i++) {
    stepSim(sim, createEmptyInput(), createEmptyInput());
  }
  assert.equal(sim.matchOver, true, 'versus match must finish once P2 reaches roundsToWin');
  assert.equal(sim.winnerId, 1, 'P2 must be declared winner when P2 wins decisive round');
});

test('speedrun mid-match arena swap keeps fighters on solid floor segments and respawns props cleanly', () => {
  const stage = createQuickMatchStage('brawler', 0, 0.2, 'classic', 'wolken_dojo', 'crimson');
  const sim = createSimState('speedrun', 'brawler', 'crimson', stage, undefined, undefined, undefined, 120);
  clearBanner(sim);
  const oldTheme = sim.stage.theme;
  // Place P1 over a potential chasm / below deck right before the 60s arena swap triggers
  sim.fighters[0].x = 0.0;
  sim.fighters[0].y = -0.8;
  sim.fighters[0].grounded = false;
  sim.speedrunMapTimer = 1;

  stepSim(sim, createEmptyInput(), createEmptyInput());
  assert.notEqual(sim.stage.theme, oldTheme, 'speedrunMapTimer reaching 0 must rotate to a new arena theme');
  const segs = getArenaFloorSegments(sim.stage.theme);
  const p1 = sim.fighters[0];
  const overSolid = segs.some((s) => p1.x >= s.x - s.w * 0.5 && p1.x <= s.x + s.w * 0.5);
  assert.equal(overSolid, true, `fighter must be safely relocated over a solid floor segment after arena swap (theme=${sim.stage.theme}, x=${p1.x})`);
  assert.ok(p1.y >= 0, `fighter must never remain below deck after arena swap (y=${p1.y})`);
  assert.ok(sim.props.length > 0, 'arena swap must freshly respawn valid arena props');
});

test('background music is removed, F/G/R trigger distinct moves, and dedicated action + Back/Exit buttons exist', async () => {
  // 1. Background music loop completely removed
  const synthSrc = readFileSync(resolve('src/game/audio/synth.ts'), 'utf8');
  assert.equal(synthSrc.includes('startBattleMusic'), false, 'SoundSynth must not include background battle music');
  const vpSrc = readFileSync(resolve('src/game/three/GameViewport.tsx'), 'utf8');
  assert.equal(vpSrc.includes('startBattleMusic'), false, 'GameViewport must not start background battle music');

  // 2. F (light) cycles light1 -> light2 -> light3 on rhythmic taps instead of repeating one stiff pose
  const sim = createSimState('training', 'brawler', 'crimson', createQuickMatchStage('brawler', 0, 0.1, 'classic', 'wolken_dojo'));
  clearBanner(sim);
  const f = sim.fighters[0];
  f.x = -2; f.y = 0; sim.fighters[1].x = 4;
  const fIn = createEmptyInput();
  fIn.lightPressed = true;
  stepSim(sim, fIn, createEmptyInput());
  assert.equal(f.state, 'light1', 'first F tap triggers light1 (Jab)');
  for (let i = 0; i < 20; i++) stepSim(sim, createEmptyInput(), createEmptyInput());
  stepSim(sim, fIn, createEmptyInput());
  assert.equal(f.state, 'light2', 'second F tap advances cleanly to light2 (Hook Cross)');
  for (let i = 0; i < 24; i++) stepSim(sim, createEmptyInput(), createEmptyInput());
  stepSim(sim, fIn, createEmptyInput());
  assert.equal(f.state, 'light3', 'third F tap advances cleanly to light3 (Rising Uppercut)');

  // 3. G (heavy) is a distinct leg kick and R (special) triggers Special at >=25 meter OR Rising Uppercut below 25 meter
  const gSim = createSimState('training', 'brawler', 'crimson', createQuickMatchStage('brawler', 0, 0.1));
  clearBanner(gSim);
  const gIn = createEmptyInput();
  gIn.heavyPressed = true;
  stepSim(gSim, gIn, createEmptyInput());
  assert.equal(gSim.fighters[0].state, 'heavy', 'G triggers distinct heavy kick');
  const animSrc = readFileSync(resolve('src/game/three/fighterAnimations.ts'), 'utf8');
  assert.ok(/Solar High Roundhouse Kick[\s\S]{0,600}swingArc:\s*'kick'/.test(animSrc), 'brawler heavy G move must animate as a real leg kick');

  const rSim = createSimState('training', 'brawler', 'crimson', createQuickMatchStage('brawler', 0, 0.1));
  clearBanner(rSim);
  rSim.fighters[0].meter = 10;
  const rIn = createEmptyInput();
  rIn.specialPressed = true;
  stepSim(rSim, rIn, createEmptyInput());
  assert.equal(rSim.fighters[0].state, 'light3', 'R below 25 meter grounded performs distinct Rising Uppercut instead of doing nothing');

  // 4. Every action has its own dedicated Touch button and Back/Exit controls exist across UI
  const touchSrc = readFileSync(resolve('src/components/TouchControls.tsx'), 'utf8');
  for (const id of ['touch-attack', 'touch-heavy', 'touch-special', 'touch-finisher', 'touch-jump', 'touch-block', 'touch-dash', 'touch-slide', 'touch-grab']) {
    assert.equal(touchSrc.includes(id), true, `TouchControls must render dedicated button ${id}`);
  }
  const hudSrc = readFileSync(resolve('src/components/GameHud.tsx'), 'utf8');
  const statusSrc = readFileSync(resolve('src/components/StatusModal.tsx'), 'utf8');
  const titleSrc = readFileSync(resolve('src/components/TitleOverlay.tsx'), 'utf8');
  assert.equal(hudSrc.includes('hud-back-btn'), true, 'GameHud must provide a direct Back button');
  assert.equal(statusSrc.includes('status-back-menu'), true, 'StatusModal must provide a Back button');
  assert.equal(statusSrc.includes('status-exit-game'), true, 'StatusModal must provide an Exit Game button');
  assert.equal(titleSrc.includes('title-exit-game'), true, 'TitleOverlay must provide an Exit Game button');
});

test('dynamic camera zooms in on close mobile fights, zooms out on distance, and follows fighters to arena edges', async () => {
  const { computeDynamicCameraFraming } = await import('../three/cameraFraming');
  const visibleHalfWidth = (posZ: number, fov: number, aspect: number) =>
    posZ * Math.tan(((fov * Math.PI) / 180) * 0.5) * aspect;

  // 1. Portrait smartphone (390x844, aspect ~0.46): close fight zooms in sharply so fighters are big & readable
  const phonePortraitClose = computeDynamicCameraFraming({
    f0x: -0.7, f0y: 0, f0vx: 0,
    f1x: 0.7, f1y: 0, f1vx: 0,
    aspect: 0.46, stageHalfW: 13.0, isSlowMo: false, cameraZoomPulse: 0,
  });
  const phonePortraitFar = computeDynamicCameraFraming({
    f0x: -4.8, f0y: 0, f0vx: 0,
    f1x: 4.8, f1y: 0, f1vx: 0,
    aspect: 0.46, stageHalfW: 13.0, isSlowMo: false, cameraZoomPulse: 0,
  });
  assert.ok(phonePortraitClose.posZ <= 14.0, `portrait close fight must zoom in closely (got z=${phonePortraitClose.posZ.toFixed(2)})`);
  assert.ok(
    phonePortraitFar.posZ > phonePortraitClose.posZ + 8.0,
    `portrait distant fight must zoom out smoothly (${phonePortraitFar.posZ.toFixed(2)} > ${phonePortraitClose.posZ.toFixed(2)})`,
  );
  const farVisHalfW = visibleHalfWidth(phonePortraitFar.posZ, phonePortraitFar.fov, 0.46);
  assert.ok(farVisHalfW > 5.4, `both distant fighters at +-4.8m must stay inside portrait frustum (halfW=${farVisHalfW.toFixed(2)})`);

  // 2. Landscape smartphone (844x390, aspect ~2.16): close fight zooms in tightly, far fight zooms out
  const phoneLandscapeClose = computeDynamicCameraFraming({
    f0x: -0.8, f0y: 0, f0vx: 0,
    f1x: 0.8, f1y: 0, f1vx: 0,
    aspect: 2.16, stageHalfW: 13.0, isSlowMo: false, cameraZoomPulse: 0,
  });
  const phoneLandscapeFar = computeDynamicCameraFraming({
    f0x: -7.5, f0y: 0, f0vx: 0,
    f1x: 7.5, f1y: 0, f1vx: 0,
    aspect: 2.16, stageHalfW: 13.0, isSlowMo: false, cameraZoomPulse: 0,
  });
  assert.ok(phoneLandscapeClose.posZ <= 7.2, `landscape close fight must zoom in tightly (got z=${phoneLandscapeClose.posZ.toFixed(2)})`);
  assert.ok(phoneLandscapeFar.posZ > phoneLandscapeClose.posZ + 3.0, 'landscape distant fight must zoom out');

  // 3. Edge tracking: fighting near the far right/left arena rim (+11.2m / +12.6m) follows fighters cleanly!
  const edgeRight = computeDynamicCameraFraming({
    f0x: 11.2, f0y: 0, f0vx: 0,
    f1x: 12.6, f1y: 0, f1vx: 0,
    aspect: 0.46, stageHalfW: 13.0, isSlowMo: false, cameraZoomPulse: 0,
  });
  assert.ok(edgeRight.lookX >= 11.5, `camera must follow fighters to the right arena edge instead of stalling at 6.4 (got lookX=${edgeRight.lookX.toFixed(2)})`);
  const edgeHalfW = visibleHalfWidth(edgeRight.posZ, edgeRight.fov, 0.46);
  assert.ok(
    Math.abs(12.6 - edgeRight.lookX) < edgeHalfW - 0.5 && Math.abs(11.2 - edgeRight.lookX) < edgeHalfW - 0.5,
    'both edge fighters must remain clearly inside visible viewport on portrait phone',
  );
  const edgeLeft = computeDynamicCameraFraming({
    f0x: -12.4, f0y: 0, f0vx: 0,
    f1x: -11.0, f1y: 0, f1vx: 0,
    aspect: 0.46, stageHalfW: 13.0, isSlowMo: false, cameraZoomPulse: 0,
  });
  assert.ok(edgeLeft.lookX <= -11.4, `camera must follow fighters to the left arena edge (got lookX=${edgeLeft.lookX.toFixed(2)})`);
});

test('bugfix regressions: speedrun respawn avoids center chasms, releases held props on KO/ring-out, and resets status cleanly', () => {
  // 1. Speedrun P1 ring-out on center-chasm map (himmel_bruecke) must respawn on solid floor segment, NOT at x=0 chasm!
  const chasmTheme = 'himmel_bruecke' as const;
  const sim = createSimState('speedrun', 'brawler', 'crimson', createQuickMatchStage('brawler', 0, 0.2, 'classic', chasmTheme), undefined, undefined, undefined, 60);
  clearBanner(sim);
  const p1 = sim.fighters[0];
  const prop = sim.props[0];
  prop.heldBy = 0;
  p1.grabbedPropId = prop.id;
  p1.grabbedPropIds = [prop.id];
  p1.slowedFrames = 40;
  p1.shockTicks = 2;
  p1.ragdollAngle = 1.2;
  p1.awakened = true;
  p1.x = 0;
  p1.y = -8.5; // below RING_OUT_Y
  p1.vy = -5;
  stepSim(sim, createEmptyInput(), createEmptyInput());

  const segs = getArenaFloorSegments(chasmTheme);
  const overSolid = segs.some((s) => p1.x >= s.x - s.w * 0.5 && p1.x <= s.x + s.w * 0.5);
  assert.equal(overSolid, true, `speedrun P1 respawn on chasm map must land over solid deck (got x=${p1.x})`);
  assert.equal(prop.heldBy, null, 'speedrun ring-out respawn must cleanly release held props');
  assert.equal(p1.slowedFrames, 0, 'speedrun respawn must clear slowedFrames');
  assert.equal(p1.shockTicks, 0, 'speedrun respawn must clear shockTicks');
  assert.equal(p1.ragdollAngle, 0, 'speedrun respawn must reset ragdollAngle');
  assert.equal(p1.awakened, false, 'speedrun respawn must reset awakened flag');

  // 2. Normal match KO releases any held prop so it does not stay stuck floating on the KO ragdoll
  const koSim = createSimState('quick', 'brawler', 'crimson', createQuickMatchStage('brawler', 0, 0.2, 'classic', 'wolken_dojo'));
  clearBanner(koSim);
  const atk = koSim.fighters[0];
  const def = koSim.fighters[1];
  const defProp = koSim.props[0];
  defProp.heldBy = 1;
  def.grabbedPropId = defProp.id;
  def.grabbedPropIds = [defProp.id];
  atk.x = 0; atk.y = 0; atk.facing = 1;
  def.x = 0.85; def.y = 0; def.facing = -1; def.hp = 4;
  atk.state = 'heavy';
  atk.stateFrame = getMoveData('brawler', 'heavy')!.startup;
  stepSim(koSim, createEmptyInput(), createEmptyInput());
  assert.equal(def.state, 'ko', 'heavy hit must KO low-HP defender');
  assert.equal(defProp.heldBy, null, 'KO must immediately release held prop from defeated fighter');
  assert.equal(def.grabbedPropIds.length, 0, 'KO fighter grabbedPropIds must be emptied');
});
