import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { SoundSynth } from '../audio/synth';
import { getArenaHalfWidth } from '../sim/arena';
import { pickNextRandomMap } from '../sim/campaign';
import {
  buildHudSnapshot,
  computeAiInput,
  createEmptyInput,
  createSimState,
  getActiveHitbox,
  getHurtbox,
  respawnArenaProps,
  stepSim,
} from '../sim/engine';
import { FIXED_DT } from '../sim/frameData';
import { getFighterMeta } from '../sim/roster';
import {
  AiLearningProfile,
  ArenaTheme,
  FighterArchetype,
  FighterLoadout,
  GameMode,
  GamePhase,
  HudSnapshot,
  InputActions,
  PlayerHabitsSample,
  SimEvent,
  SimState,
  StageConfig,
  StatModifiers,
  VfxLevel,
} from '../sim/types';
import { buildArenaScene } from './arenaScene';
import { createStickmanRig, StickmanRig } from './stickmanRig';
import { createArenaTextures } from './textures';

export type TouchAction =
  | 'left'
  | 'right'
  | 'jump'
  | 'slide'
  | 'dash'
  | 'grab'
  | 'light'
  | 'heavy'
  | 'special'
  | 'block'
  | 'finisher';

export interface MatchEndPayload {
  stage: StageConfig;
  mode: GameMode;
  won: boolean;
  hpRatio: number;
  maxCombo: number;
  parries: number;
  propsShattered: number;
  ringOuts: number;
  playerHabits: PlayerHabitsSample;
  speedrunKOCount?: number;
  speedrunDurationSeconds?: number;
}

export interface GameViewportHandle {
  startMatch: (
    mode: GameMode,
    p1Arch: FighterArchetype,
    stage: StageConfig,
    mods: StatModifiers,
    aiProfile?: AiLearningProfile,
    p1Loadout?: FighterLoadout,
    speedrunDurationSeconds?: number,
  ) => void;
  restartMatch: () => void;
  previewFighter: (
    p1Arch: FighterArchetype,
    enemyArch: FighterArchetype,
    theme: ArenaTheme,
    p1Loadout?: FighterLoadout,
  ) => void;
  setPhase: (phase: GamePhase) => void;
  setMuted: (muted: boolean) => void;
  setMusicMuted: (muted: boolean) => void;
  setVfxLevel: (level: VfxLevel) => void;
  setShowHitboxes: (show: boolean) => void;
  respawnProps: () => void;
  setTouchHeld: (action: TouchAction, down: boolean) => void;
  setTouchAxis: (x: number, y: number) => void;
  triggerTouchPress: (action: TouchAction) => void;
  playShopBuy: () => void;
  playRewardClaim: () => void;
}

interface GameViewportProps {
  onSnapshot: (snap: HudSnapshot) => void;
  onPhaseChange: (phase: GamePhase) => void;
  onMatchEnd: (payload: MatchEndPayload) => void;
  onTogglePauseKey: () => void;
  onCallout?: (text: string, colorHex: string) => void;
  initialPhase: GamePhase;
  initialMode: GameMode;
  initialArchetype: FighterArchetype;
  initialStage: StageConfig;
  initialMusicMuted?: boolean;
  vfxLevel?: VfxLevel;
}

interface Particle {
  active: boolean; x: number; y: number; z: number;
  vx: number; vy: number; vz: number; life: number; maxLife: number; scale: number; color: THREE.Color;
}

interface Shockwave {
  mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; life: number; maxLife: number; maxScale: number;
}

interface ImpactCross {
  group: THREE.Group;
  coreMat: THREE.MeshBasicMaterial;
  accentMat: THREE.MeshBasicMaterial;
  life: number;
  maxLife: number;
  maxScale: number;
  baseRot: number;
}

const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _pos = new THREE.Vector3();
const _scale = new THREE.Vector3();
const _upVec = new THREE.Vector3(0, 1, 0);
const _velDir = new THREE.Vector3();
const _camTargetPos = new THREE.Vector3();
const _camTargetLook = new THREE.Vector3();
const _camLookCurrent = new THREE.Vector3(0, 1.8, 0);
const _tmpColor = new THREE.Color();

const MAX_PARTICLES = 320;
const MAX_SHARDS = 80;
const MAX_SHOCKWAVES = 14;
const MAX_IMPACT_CROSSES = 8;

export const GameViewport = forwardRef<GameViewportHandle, GameViewportProps>(
  function GameViewport(
    {
      onSnapshot,
      onPhaseChange,
      onMatchEnd,
      onTogglePauseKey,
      onCallout,
      initialPhase,
      initialMode,
      initialArchetype,
      initialStage,
      initialMusicMuted = false,
      vfxLevel = 'high',
    },
    ref,
  ) {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const callbacksRef = useRef({ onSnapshot, onPhaseChange, onMatchEnd, onTogglePauseKey, onCallout });
    callbacksRef.current = { onSnapshot, onPhaseChange, onMatchEnd, onTogglePauseKey, onCallout };

    const stateRef = useRef<{
      phase: GamePhase;
      mode: GameMode;
      p1Arch: FighterArchetype;
      lastStage: StageConfig;
      lastMods: StatModifiers;
      lastAiProfile?: AiLearningProfile;
      lastLoadout?: FighterLoadout;
      speedrunDurationSeconds?: number;
      sim: SimState;
      showHitboxes: boolean;
      vfxLevel: VfxLevel;
      impactFlash: number;
      reportedEnd: boolean;
      synth: SoundSynth;
      held: Set<string>;
      justPressed: Set<string>;
      touchHeld: Set<TouchAction>;
      touchPressed: Set<TouchAction>;
      touchAxisX: number;
      touchAxisY: number;
      padPrevButtons: [boolean[], boolean[]];
      rebuildRigs: (() => void) | null;
      applyThemeFn: ((t: ArenaTheme) => void) | null;
      resetCamera: (() => void) | null;
      renderNow: (() => void) | null;
    }>({
      phase: initialPhase,
      mode: initialMode,
      p1Arch: initialArchetype,
      lastStage: initialStage,
      lastMods: { attackMult: 1, defenseMult: 1, speedMult: 1, meterMult: 1, parryBonus: 0, reachMult: 1 },
      sim: createSimState(initialMode, initialArchetype, initialStage.enemyArchetype, initialStage),
      showHitboxes: false,
      vfxLevel,
      impactFlash: 0,
      reportedEnd: false,
      synth: new SoundSynth(),
      held: new Set(),
      justPressed: new Set(),
      touchHeld: new Set(),
      touchPressed: new Set(),
      touchAxisX: 0,
      touchAxisY: 0,
      padPrevButtons: [[], []],
      rebuildRigs: null,
      applyThemeFn: null,
      resetCamera: null,
      renderNow: null,
    });

    useImperativeHandle(ref, () => ({
      startMatch: (mode, p1Arch, stage, mods, aiProfile, p1Loadout, speedrunDurationSeconds) => {
        const st = stateRef.current;
        st.mode = mode; st.p1Arch = p1Arch; st.lastStage = stage; st.lastMods = mods; st.lastAiProfile = aiProfile; st.lastLoadout = p1Loadout;
        st.speedrunDurationSeconds = speedrunDurationSeconds;
        if (!getFighterMeta(p1Arch).canSeeHitboxes) st.showHitboxes = false;
        st.sim = createSimState(mode, p1Arch, stage.enemyArchetype, stage, mods, aiProfile, p1Loadout, speedrunDurationSeconds);
        st.phase = 'playing'; st.reportedEnd = false; st.impactFlash = 0;
        st.held.clear(); st.justPressed.clear(); st.touchHeld.clear(); st.touchPressed.clear();
        st.touchAxisX = 0; st.touchAxisY = 0;
        document.body.dataset.state = 'playing';
        st.rebuildRigs?.();
        st.applyThemeFn?.(stage.theme);
        st.resetCamera?.();
        st.renderNow?.();
        st.synth.unlock();
        st.synth.startBattleMusic(stage.theme, false);
        callbacksRef.current.onPhaseChange('playing');
        callbacksRef.current.onSnapshot(buildHudSnapshot(st.sim, 'playing', st.showHitboxes, 0));
      },
      restartMatch: () => {
        const st = stateRef.current;
        let nextStage = st.lastStage;
        if (st.mode === 'quick' && !st.lastStage.mapLocked) {
          const picked = pickNextRandomMap(st.lastStage.theme);
          nextStage = {
            ...st.lastStage,
            theme: picked.theme,
            gravityScale: st.lastStage.variant === 'low_gravity' ? 0.58 : picked.gravityScale,
          };
          st.lastStage = nextStage;
        }
        if (!getFighterMeta(st.p1Arch).canSeeHitboxes) st.showHitboxes = false;
        st.sim = createSimState(st.mode, st.p1Arch, nextStage.enemyArchetype, nextStage, st.lastMods, st.lastAiProfile, st.lastLoadout, st.speedrunDurationSeconds);
        st.phase = 'playing'; st.reportedEnd = false; st.impactFlash = 0;
        st.held.clear(); st.justPressed.clear(); st.touchHeld.clear(); st.touchPressed.clear();
        st.touchAxisX = 0; st.touchAxisY = 0;
        document.body.dataset.state = 'playing';
        st.rebuildRigs?.();
        st.applyThemeFn?.(nextStage.theme);
        st.resetCamera?.();
        st.renderNow?.();
        st.synth.unlock();
        st.synth.startBattleMusic(nextStage.theme, false);
        callbacksRef.current.onPhaseChange('playing');
        callbacksRef.current.onSnapshot(buildHudSnapshot(st.sim, 'playing', st.showHitboxes, 0));
      },
      previewFighter: (p1Arch, enemyArch, theme, p1Loadout) => {
        const st = stateRef.current;
        if (st.phase !== 'title') return;
        st.p1Arch = p1Arch;
        st.lastLoadout = p1Loadout;
        const demoStage: StageConfig = {
          ...st.lastStage,
          theme,
          enemyArchetype: enemyArch,
          aiDifficulty: 0.56,
        };
        st.sim = createSimState('quick', p1Arch, enemyArch, demoStage, st.lastMods, undefined, p1Loadout);
        st.sim.roundBannerFrames = 0;
        st.sim.roundNumber = 2;
        st.sim.fighters[0].aiDifficulty = 0.56;
        st.sim.fighters[1].aiDifficulty = 0.56;
        st.rebuildRigs?.();
        st.applyThemeFn?.(theme);
        st.renderNow?.();
      },
      setPhase: (phase) => {
        const st = stateRef.current;
        st.phase = phase;
        st.held.clear(); st.justPressed.clear(); st.touchHeld.clear(); st.touchPressed.clear();
        st.touchAxisX = 0; st.touchAxisY = 0;
        if (phase === 'title') {
          st.sim.matchOver = false;
          st.sim.roundBannerFrames = 0;
          st.sim.roundNumber = 2;
          st.sim.roundsWon = [0, 0];
          for (const f of st.sim.fighters) {
            f.hp = f.maxHp;
            f.x = f.id === 0 ? -3.0 : 3.0;
            f.y = 0;
            f.vx = 0;
            f.vy = 0;
            f.state = 'idle';
            f.stateFrame = 0;
            f.aiDifficulty = 0.56;
          }
        }
        document.body.dataset.state = phase;
        if (phase === 'playing') {
          st.synth.unlock();
          st.synth.startBattleMusic(st.sim.stage.theme, false);
        } else {
          st.synth.stopBattleMusic();
        }
        callbacksRef.current.onPhaseChange(phase);
        callbacksRef.current.onSnapshot(buildHudSnapshot(st.sim, phase, st.showHitboxes, 0));
      },
      setMuted: (m) => stateRef.current.synth.setMuted(m),
      setMusicMuted: (m) => stateRef.current.synth.setMusicMuted(m),
      setVfxLevel: (level) => {
        stateRef.current.vfxLevel = level;
      },
      setShowHitboxes: (show) => {
        const st = stateRef.current;
        const allowed = Boolean(getFighterMeta(st.sim.fighters[0].archetype).canSeeHitboxes);
        st.showHitboxes = allowed ? show : false;
        st.renderNow?.();
        callbacksRef.current.onSnapshot(buildHudSnapshot(st.sim, st.phase, st.showHitboxes, 0));
      },
      respawnProps: () => respawnArenaProps(stateRef.current.sim),
      setTouchHeld: (action, down) => {
        const st = stateRef.current;
        st.synth.unlock();
        if (down) st.touchHeld.add(action);
        else st.touchHeld.delete(action);
      },
      setTouchAxis: (x, y) => {
        const st = stateRef.current;
        st.synth.unlock();
        st.touchAxisX = Math.max(-1, Math.min(1, x));
        st.touchAxisY = Math.max(-1, Math.min(1, y));
      },
      triggerTouchPress: (action) => {
        const st = stateRef.current;
        st.synth.unlock();
        st.touchPressed.add(action);
      },
      playShopBuy: () => stateRef.current.synth.playShopBuy(),
      playRewardClaim: () => stateRef.current.synth.playRewardClaim(),
    }));

    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;
      stateRef.current.synth.setMusicMuted(initialMusicMuted);

      const isSoftwareGl = (() => {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const gpu = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      })();

      const renderer = new THREE.WebGLRenderer({ antialias: !isSoftwareGl, powerPreference: 'high-performance' });
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 0.94;
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = envTex;
      pmremGenerator.dispose();

      const camera = new THREE.PerspectiveCamera(
        42,
        (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight),
        0.65,
        160,
      );
      camera.position.set(0, 3.2, 13.8);

      const hemi = new THREE.HemisphereLight(0xbae6fd, 0x334155, 0.72);
      scene.add(hemi);
      const keyLight = new THREE.DirectionalLight(0xffe4b5, 1.82);
      keyLight.position.set(-7, 14, 10);
      keyLight.castShadow = !isSoftwareGl;
      keyLight.shadow.mapSize.set(isSoftwareGl ? 1024 : 2048, isSoftwareGl ? 1024 : 2048);
      keyLight.shadow.camera.left = -13; keyLight.shadow.camera.right = 13;
      keyLight.shadow.camera.top = 12; keyLight.shadow.camera.bottom = -4;
      keyLight.shadow.bias = -0.0006; keyLight.shadow.normalBias = 0.045;
      scene.add(keyLight);
      const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.15);
      rimLight.position.set(8, 8, -10);
      scene.add(rimLight);
      const deckBounceLight = new THREE.DirectionalLight(0xfde68a, 0.28);
      deckBounceLight.position.set(0, -6, 6);
      scene.add(deckBounceLight);

      // Restrained dynamic combat impact point light (subtle bounce onto fighters & deck without blinding glare)
      const impactLight = new THREE.PointLight(0xffb347, 0, 12, 1.7);
      impactLight.position.set(0, 1.8, 1.55);
      scene.add(impactLight);
      let impactLightIntensity = 0;
      // Spam-throttling heat: prevents overlapping attack spam from blinding the viewport
      let vfxSpamHeat = 0;

      // Ultra-selective UnrealBloomPass on hardware GPUs (high 0.97 threshold so matte sails/decks/cloth NEVER glow)
      let composer: EffectComposer | null = null;
      let bloomPass: UnrealBloomPass | null = null;
      if (!isSoftwareGl) {
        const initW = container.clientWidth || window.innerWidth;
        const initH = Math.max(1, container.clientHeight || window.innerHeight);
        composer = new EffectComposer(renderer);
        composer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        composer.setSize(initW, initH);
        composer.addPass(new RenderPass(scene, camera));
        bloomPass = new UnrealBloomPass(new THREE.Vector2(initW, initH), 0.14, 0.24, 0.97);
        composer.addPass(bloomPass);
        composer.addPass(new OutputPass());
      }
      const renderFrame = () => {
        if (composer) composer.render();
        else renderer.render(scene, camera);
      };

      const textures = createArenaTextures(renderer.capabilities.getMaxAnisotropy());
      const arena = buildArenaScene(textures, isSoftwareGl);
      scene.add(arena.group);

      let lastAppliedTheme: ArenaTheme = stateRef.current.sim.stage.theme;
      const applyThemeFn = (t: ArenaTheme) => {
        lastAppliedTheme = t;
        arena.applyTheme(t, scene, keyLight, rimLight);
      };
      stateRef.current.applyThemeFn = applyThemeFn;
      applyThemeFn(stateRef.current.sim.stage.theme);

      const rigKey = (f: SimState['fighters'][0]) => `${f.archetype}|${f.shield}|${f.skin}`;
      let rig0Key = rigKey(stateRef.current.sim.fighters[0]);
      let rig1Key = rigKey(stateRef.current.sim.fighters[1]);
      let rig0: StickmanRig = createStickmanRig(
        stateRef.current.sim.fighters[0].archetype,
        textures.contactShadow,
        {
          shield: stateRef.current.sim.fighters[0].shield,
          skin: stateRef.current.sim.fighters[0].skin,
        },
      );
      let rig1: StickmanRig = createStickmanRig(
        stateRef.current.sim.fighters[1].archetype,
        textures.contactShadow,
        {
          shield: stateRef.current.sim.fighters[1].shield,
          skin: stateRef.current.sim.fighters[1].skin,
        },
      );
      scene.add(rig0.root); scene.add(rig1.root);

      const ensureRigsMatch = () => {
        const f0 = stateRef.current.sim.fighters[0];
        const f1 = stateRef.current.sim.fighters[1];
        const k0 = rigKey(f0);
        const k1 = rigKey(f1);
        if (k0 !== rig0Key) {
          scene.remove(rig0.root); rig0.dispose();
          rig0Key = k0;
          rig0 = createStickmanRig(f0.archetype, textures.contactShadow, {
            shield: f0.shield, skin: f0.skin,
          });
          scene.add(rig0.root);
        }
        if (k1 !== rig1Key) {
          scene.remove(rig1.root); rig1.dispose();
          rig1Key = k1;
          rig1 = createStickmanRig(f1.archetype, textures.contactShadow, {
            shield: f1.shield, skin: f1.skin,
          });
          scene.add(rig1.root);
        }
      };

      stateRef.current.rebuildRigs = () => {
        ensureRigsMatch();
      };
      stateRef.current.resetCamera = () => {
        const pBoost = camera.aspect < 1.15
          ? THREE.MathUtils.clamp(1.22 / Math.max(0.42, camera.aspect), 1, 2.55)
          : 1;
        camera.position.set(0, 2.8 + (pBoost - 1) * 0.75, 13.0 * pBoost);
        _camLookCurrent.set(0, 1.65 - (pBoost - 1) * 0.32, 0);
        camera.lookAt(_camLookCurrent);
      };
      stateRef.current.resetCamera();

      // Velocity-Aligned Kinetic Anime Spark Streaks (crisp, non-blinding)
      const partGeo = new THREE.OctahedronGeometry(0.068, 0);
      const partMesh = new THREE.InstancedMesh(
        partGeo,
        new THREE.MeshBasicMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 0.76,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
        MAX_PARTICLES,
      );
      partMesh.frustumCulled = false; scene.add(partMesh);
      const particles: Particle[] = Array.from({ length: MAX_PARTICLES }, () => ({ active: false, x: 0, y: -100, z: 0, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.4, scale: 1, color: new THREE.Color(0xffffff) }));
      let partCursor = 0;

      // Pooled Shards
      const shardGeo = new THREE.BoxGeometry(1, 0.7, 0.25);
      const shardMesh = new THREE.InstancedMesh(shardGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25, metalness: 0.4 }), MAX_SHARDS);
      shardMesh.frustumCulled = false; scene.add(shardMesh);

      // Pooled Shockwaves
      const ringGeo = new THREE.RingGeometry(0.62, 0.94, 32);
      const shockwaves: Shockwave[] = Array.from({ length: MAX_SHOCKWAVES }, () => {
        const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
        const mesh = new THREE.Mesh(ringGeo, mat); mesh.visible = false; scene.add(mesh);
        return { mesh, mat, life: 1, maxLife: 0.35, maxScale: 3 };
      });
      let shockCursor = 0;

      // Pooled Viral Anime Impact Cross-Slashes (razor-sharp glowing X-flash at contact points!)
      const slashBladeGeo = new THREE.BufferGeometry();
      slashBladeGeo.setAttribute(
        'position',
        new THREE.Float32BufferAttribute(
          [
            0, 1.0, 0,
            0.09, 0.0, 0,
            0, -1.0, 0,
            -0.09, 0.0, 0,
          ],
          3,
        ),
      );
      slashBladeGeo.setIndex([0, 1, 2, 0, 2, 3]);
      const impactCrossPool: ImpactCross[] = Array.from({ length: MAX_IMPACT_CROSSES }, () => {
        const group = new THREE.Group();
        const accentMat = new THREE.MeshBasicMaterial({
          color: 0xffb347,
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
        });
        const coreMat = new THREE.MeshBasicMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
        });
        const primarySlash = new THREE.Mesh(slashBladeGeo, accentMat);
        primarySlash.scale.set(1.35, 1.65, 1);
        const crossSlash = new THREE.Mesh(slashBladeGeo, accentMat);
        crossSlash.rotation.z = Math.PI * 0.5;
        crossSlash.scale.set(1.05, 1.05, 1);
        const whiteCoreA = new THREE.Mesh(slashBladeGeo, coreMat);
        whiteCoreA.scale.set(0.55, 1.45, 1);
        whiteCoreA.position.z = 0.01;
        const whiteCoreB = new THREE.Mesh(slashBladeGeo, coreMat);
        whiteCoreB.rotation.z = Math.PI * 0.5;
        whiteCoreB.scale.set(0.45, 0.92, 1);
        whiteCoreB.position.z = 0.01;
        group.add(primarySlash, crossSlash, whiteCoreA, whiteCoreB);
        group.visible = false;
        scene.add(group);
        return { group, coreMat, accentMat, life: 1, maxLife: 0.18, maxScale: 1.5, baseRot: 0 };
      });
      let crossCursor = 0;

      // Sleek Stickman Speed-Echo Afterimage Pool (head + leaning body + speed wake)
      const ghostHeadGeo = new THREE.RingGeometry(0.11, 0.17, 16);
      const ghostBodyGeo = new THREE.PlaneGeometry(0.13, 0.88);
      const ghostWakeGeo = new THREE.PlaneGeometry(0.62, 0.24);
      const ghostPool = Array.from({ length: 14 }, () => {
        const g = new THREE.Group();
        const mat = new THREE.MeshBasicMaterial({
          color: 0x00e5ff,
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
        });
        const headRing = new THREE.Mesh(ghostHeadGeo, mat);
        headRing.position.set(0, 0.58, 0);
        const torsoBar = new THREE.Mesh(ghostBodyGeo, mat);
        torsoBar.position.set(0, 0.02, 0);
        const wakeBar = new THREE.Mesh(ghostWakeGeo, mat);
        wakeBar.position.set(-0.24, 0.16, -0.02);
        g.add(headRing, torsoBar, wakeBar);
        g.userData.mat = mat;
        g.visible = false;
        scene.add(g);
        return g;
      });

      // Selection-Box trap pool
      const trapPool = Array.from({ length: 4 }, () => {
        const tg = new THREE.Group();
        tg.add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })));
        tg.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 0.12)), new THREE.LineBasicMaterial({ color: 0x00f7ff })));
        const hGeo = new THREE.BoxGeometry(0.08, 0.08, 0.16); const hMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
        for (const [cx, cy] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) {
          const h = new THREE.Mesh(hGeo, hMat); h.position.set(cx, cy, 0.02); tg.add(h);
        }
        tg.visible = false; scene.add(tg); return tg;
      });

      // Energy Projectile Pool (arrows, lightning crystals, ink rings, wave orbs)
      const projGeo = new THREE.TorusGeometry(0.45, 0.14, 10, 20);
      const arrowShaftGeo = new THREE.CylinderGeometry(0.032, 0.032, 1.05, 8);
      arrowShaftGeo.rotateZ(Math.PI * 0.5);
      const arrowTipGeo = new THREE.ConeGeometry(0.11, 0.28, 6);
      arrowTipGeo.rotateZ(-Math.PI * 0.5);
      const arrowFletchGeo = new THREE.PlaneGeometry(0.24, 0.16);
      const boltGeo = new THREE.OctahedronGeometry(0.36, 0);
      const coreGeo = new THREE.SphereGeometry(0.25, 12, 12);

      const projPool = Array.from({ length: 8 }, () => {
        const root = new THREE.Group();
        const orbMat = new THREE.MeshBasicMaterial({ color: 0x38f6ff, transparent: true, opacity: 0.92 });
        const orb = new THREE.Mesh(projGeo, orbMat);
        const core = new THREE.Mesh(coreGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }));
        orb.add(core);
        root.add(orb);

        const arrowGrp = new THREE.Group();
        const arrowColorMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.96 });
        const shaft = new THREE.Mesh(arrowShaftGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }));
        const tip = new THREE.Mesh(arrowTipGeo, arrowColorMat);
        tip.position.x = 0.6;
        const fletchA = new THREE.Mesh(arrowFletchGeo, arrowColorMat);
        fletchA.position.set(-0.46, 0.06, 0);
        fletchA.rotation.z = 0.28;
        const fletchB = new THREE.Mesh(arrowFletchGeo, arrowColorMat);
        fletchB.position.set(-0.46, -0.06, 0);
        fletchB.rotation.z = -0.28;
        arrowGrp.add(shaft, tip, fletchA, fletchB);
        arrowGrp.visible = false;
        root.add(arrowGrp);

        const boltGrp = new THREE.Group();
        const boltMat = new THREE.MeshBasicMaterial({ color: 0x38f6ff, transparent: true, opacity: 0.95 });
        const crystal = new THREE.Mesh(boltGeo, boltMat);
        crystal.scale.set(1.5, 0.72, 0.72);
        const halo = new THREE.Mesh(projGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 }));
        boltGrp.add(crystal, halo);
        boltGrp.visible = false;
        root.add(boltGrp);

        const chakramGrp = new THREE.Group();
        const chakramMat = new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.95 });
        const cRing = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.08, 8, 22), chakramMat);
        const cInner = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.56, 20), new THREE.MeshBasicMaterial({ color: 0xa7f3d0, transparent: true, opacity: 0.8, side: THREE.DoubleSide }));
        chakramGrp.add(cRing, cInner);
        chakramGrp.visible = false;
        root.add(chakramGrp);

        const flameGrp = new THREE.Group();
        const flameMat = new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.92 });
        const fOuter = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), flameMat);
        const fCore = new THREE.Mesh(coreGeo, new THREE.MeshBasicMaterial({ color: 0xfef08a }));
        flameGrp.add(fOuter, fCore);
        flameGrp.visible = false;
        root.add(flameGrp);

        root.visible = false;
        scene.add(root);
        return { root, orb, orbMat, arrowGrp, arrowColorMat, boltGrp, boltMat, chakramGrp, chakramMat, flameGrp, flameMat };
      });

      // Exclusive Box Vision (Hitbox/Hurtbox) meshes for Vector Optic
      const makeBox = (color: number, order: number) => {
        const fillMat = new THREE.MeshBasicMaterial({
          color,
          transparent: true,
          opacity: 0.32,
          depthWrite: false,
          depthTest: false,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        });
        const edgeMat = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 1.0, depthTest: false });
        const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 0.4), fillMat);
        m.renderOrder = order;
        const edges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 0.42)), edgeMat);
        edges.renderOrder = order + 1;
        m.add(edges);
        m.userData.fillMat = fillMat;
        m.userData.edgeMat = edgeMat;
        m.visible = false;
        scene.add(m);
        return m;
      };
      const hurtMesh0 = makeBox(0x22c55e, 12);
      const hurtMesh1 = makeBox(0x22c55e, 12);
      const hitMesh0 = makeBox(0xef4444, 15);
      const hitMesh1 = makeBox(0xef4444, 15);
      const projHitBoxPool = Array.from({ length: 12 }, () => makeBox(0xf59e0b, 14));

      const getVfxScale = () => {
        const lvl = stateRef.current.vfxLevel;
        return lvl === 'low' ? 0.3 : lvl === 'medium' ? 0.65 : 1.0;
      };

      const spawnBurst = (x: number, y: number, count: number, hex: number, sMin: number, sMax: number, sb: number) => {
        const vScale = getVfxScale();
        const spamDamp = 1 / (1 + vfxSpamHeat * 0.55);
        const effCount = Math.max(1, Math.round(count * 0.62 * spamDamp * vScale));
        const effScale = sb * 0.68 * (0.72 + 0.28 * spamDamp) * (0.65 + 0.35 * vScale);
        for (let i = 0; i < effCount; i++) {
          const p = particles[partCursor]; partCursor = (partCursor + 1) % MAX_PARTICLES;
          const a = Math.random() * Math.PI * 2; const sp = sMin + Math.random() * (sMax - sMin);
          p.active = true; p.x = x; p.y = y; p.z = (Math.random() - 0.5) * 0.5;
          p.vx = Math.cos(a) * sp; p.vy = Math.sin(a) * sp + 1.2; p.vz = (Math.random() - 0.5) * sp * 0.45;
          p.life = 0; p.maxLife = 0.16 + Math.random() * 0.18; p.scale = effScale * (0.68 + Math.random() * 0.65); p.color.setHex(hex);
        }
      };

      const spawnDirectionalBurst = (
        x: number,
        y: number,
        dir: number,
        count: number,
        hex: number,
        sMin: number,
        sMax: number,
        sb: number,
      ) => {
        const vScale = getVfxScale();
        const spamDamp = 1 / (1 + vfxSpamHeat * 0.55);
        const effCount = Math.max(1, Math.round(count * 0.62 * spamDamp * vScale));
        const effScale = sb * 0.66 * (0.72 + 0.28 * spamDamp) * (0.65 + 0.35 * vScale);
        const baseAngle = dir >= 0 ? 0.14 : Math.PI - 0.14;
        for (let i = 0; i < effCount; i++) {
          const p = particles[partCursor]; partCursor = (partCursor + 1) % MAX_PARTICLES;
          const a = baseAngle + (Math.random() - 0.5) * 0.85;
          const sp = sMin + Math.random() * (sMax - sMin);
          p.active = true; p.x = x; p.y = y; p.z = (Math.random() - 0.5) * 0.35;
          p.vx = Math.cos(a) * sp; p.vy = Math.sin(a) * sp + 0.9; p.vz = (Math.random() - 0.5) * sp * 0.28;
          p.life = 0; p.maxLife = 0.14 + Math.random() * 0.16; p.scale = effScale * (0.65 + Math.random() * 0.6); p.color.setHex(hex);
        }
      };

      const spawnWave = (x: number, y: number, hex: number, maxS: number, dur = 0.24) => {
        const vScale = getVfxScale();
        if (vScale <= 0.32 && maxS < 2.2) return;
        const spamDamp = 1 / (1 + vfxSpamHeat * 0.45);
        const slot = shockCursor;
        const sw = shockwaves[slot]; shockCursor = (shockCursor + 1) % MAX_SHOCKWAVES;
        sw.mesh.position.set(x, y, 0.34 + slot * 0.012); sw.mesh.visible = true; sw.mesh.scale.setScalar(0.24);
        sw.mat.color.setHex(hex); sw.mat.opacity = 0.56 * spamDamp * (0.5 + 0.5 * vScale); sw.life = 0; sw.maxLife = dur * 0.85; sw.maxScale = maxS * 0.68 * (0.65 + 0.35 * vScale);
      };

      const spawnImpactCross = (x: number, y: number, hex: number, maxS: number, dur = 0.14, rotBias?: number) => {
        const vScale = getVfxScale();
        if (vScale <= 0.32 && maxS < 1.6) return;
        if (vfxSpamHeat > 2.2 && maxS < 1.3) return;
        const spamDamp = 1 / (1 + vfxSpamHeat * 0.4);
        const slot = crossCursor;
        const ic = impactCrossPool[slot];
        crossCursor = (crossCursor + 1) % MAX_IMPACT_CROSSES;
        ic.group.position.set(x, y, 0.44 + slot * 0.01);
        ic.group.visible = true;
        ic.baseRot = rotBias ?? ((Math.random() - 0.5) * 1.15 + 0.42);
        ic.group.rotation.z = ic.baseRot;
        ic.group.scale.setScalar(0.22);
        ic.accentMat.color.setHex(hex);
        ic.accentMat.opacity = 0.72 * spamDamp * (0.55 + 0.45 * vScale);
        ic.coreMat.opacity = 0.82 * spamDamp * (0.55 + 0.45 * vScale);
        ic.life = 0;
        ic.maxLife = dur * 0.85;
        ic.maxScale = maxS * 0.62 * (0.7 + 0.3 * vScale);
      };

      const triggerImpactLight = (x: number, y: number, hex: number, intensity: number) => {
        const vScale = getVfxScale();
        const spamDamp = 1 / (1 + vfxSpamHeat * 0.45);
        impactLight.position.set(x, Math.max(0.6, y), 1.6);
        impactLight.color.setHex(hex);
        const capped = Math.min(6.8, intensity * 0.34 * spamDamp * vScale);
        impactLightIntensity = Math.max(impactLightIntensity, capped);
        impactLight.intensity = impactLightIntensity;
      };

      const archBurstHex = (arch?: FighterArchetype, fallback = 0xffb347): number => {
        switch (arch) {
          case 'stormblade': return 0x38f6ff;
          case 'crimson': return 0xcc0000;
          case 'brawler': return 0xff6600;
          case 'ink': return 0x33ccff;
          case 'yellow': return 0xffcc00;
          case 'kuro_flash': return 0xfacc15;
          case 'pivot_lance': return 0x14b8a6;
          case 'prism_striker': return 0xe879f9;
          case 'wind_chakram': return 0x10b981;
          case 'pyro_fist': return 0xfb923c;
          case 'frost_axe': return 0x7dd3fc;
          case 'optic_scout': return 0xbef264;
          case 'chrono_tick': return 0xf59e0b;
          case 'anchor_jack': return 0x38bdf8;
          case 'volt_whip': return 0xa855f7;
          case 'grav_monk': return 0x818cf8;
          case 'boss_prime': return 0xef4444;
          default: return fallback;
        }
      };

      const handleSimEvents = (events: SimEvent[], silentDemo = false) => {
        for (const ev of events) {
          if (!silentDemo) stateRef.current.synth.playEvent(ev);
          const emitCallout = (label: string, color: string) => {
            if (!silentDemo) callbacksRef.current.onCallout?.(label, color);
          };
          const setFlash = (val: number) => {
            if (!silentDemo) {
              const damp = 1 / (1 + vfxSpamHeat * 0.45);
              stateRef.current.impactFlash = Math.max(stateRef.current.impactFlash, val * damp);
            }
          };
          switch (ev.type) {
            case 'hit': {
              const col = archBurstHex(ev.archetype, 0xffb347);
              vfxSpamHeat = Math.min(3.5, vfxSpamHeat + 0.36);
              spawnBurst(ev.x, ev.y, 8, col, 3.5, 9, 0.85);
              spawnDirectionalBurst(ev.x, ev.y, ev.dir ?? 1, 6, 0xfff8e7, 6, 12, 0.8);
              spawnImpactCross(ev.x, ev.y, col, 0.95, 0.12);
              triggerImpactLight(ev.x, ev.y, col, 5.5);
              break;
            }
            case 'heavyHit': {
              const col = archBurstHex(ev.archetype, 0xff7a1a);
              vfxSpamHeat = Math.min(3.5, vfxSpamHeat + 0.55);
              spawnBurst(ev.x, ev.y, 14, col, 5, 13, 1.0);
              spawnDirectionalBurst(ev.x, ev.y, ev.dir ?? 1, 10, 0xfef08a, 7.5, 15, 0.92);
              spawnWave(ev.x, ev.y, col, 2.2, 0.2);
              spawnImpactCross(ev.x, ev.y, col, 1.45, 0.16, (ev.dir ?? 1) * 0.45);
              triggerImpactLight(ev.x, ev.y, col, 9.0);
              setFlash(0.11);
              break;
            }
            case 'clash':
              vfxSpamHeat = Math.min(3.5, vfxSpamHeat + 0.7);
              spawnBurst(ev.x, ev.y, 18, 0xfff3a1, 6, 15, 1.1);
              spawnDirectionalBurst(ev.x, ev.y, 1, 7, 0x38bdf8, 7, 14, 0.85);
              spawnDirectionalBurst(ev.x, ev.y, -1, 7, 0xfbbf24, 7, 14, 0.85);
              spawnWave(ev.x, ev.y, 0xfff3a1, 3.2, 0.28);
              spawnImpactCross(ev.x, ev.y, 0xfff3a1, 1.85, 0.2, 0.78);
              triggerImpactLight(ev.x, ev.y, 0xfef08a, 12.0);
              setFlash(0.24);
              emitCallout('CLASH!', '#fde047');
              break;
            case 'parry':
              vfxSpamHeat = Math.min(3.5, vfxSpamHeat + 0.5);
              spawnBurst(ev.x, ev.y, 14, 0xffe066, 5, 13, 1.05);
              spawnDirectionalBurst(ev.x, ev.y, ev.dir ?? 1, 8, 0xffffff, 6, 13, 0.85);
              spawnWave(ev.x, ev.y, 0xffe066, 2.5, 0.22);
              spawnImpactCross(ev.x, ev.y, 0x67e8f9, 1.45, 0.17, 0.0);
              triggerImpactLight(ev.x, ev.y, 0x67e8f9, 10.0);
              emitCallout('PARRY!', '#67e8f9');
              break;
            case 'shieldHit':
              vfxSpamHeat = Math.min(3.5, vfxSpamHeat + 0.35);
              spawnBurst(ev.x, ev.y, 9, 0x22d3ee, 3.5, 8.5, 0.88);
              spawnWave(ev.x, ev.y, 0x22d3ee, 1.6, 0.17);
              triggerImpactLight(ev.x, ev.y, 0x22d3ee, 5.5);
              break;
            case 'shieldBreak':
              vfxSpamHeat = Math.min(3.5, vfxSpamHeat + 0.7);
              spawnBurst(ev.x, ev.y, 20, 0x22d3ee, 5, 14, 1.12);
              spawnWave(ev.x, ev.y, 0x67e8f9, 3.2, 0.28);
              spawnImpactCross(ev.x, ev.y, 0x22d3ee, 1.75, 0.2);
              triggerImpactLight(ev.x, ev.y, 0x22d3ee, 12.0);
              setFlash(0.24);
              emitCallout('SCHILDBRUCH!', '#22d3ee');
              break;
            case 'weaponPlant': {
              const col = archBurstHex(ev.archetype, 0xfef08a);
              spawnBurst(ev.x, ev.y + 0.35, 22, col, 4.0, 13, 1.05);
              spawnWave(ev.x, ev.y + 0.25, 0xfef08a, 3.6, 0.32);
              spawnImpactCross(ev.x, ev.y + 0.4, 0xfef08a, 2.0, 0.24, 0);
              triggerImpactLight(ev.x, ev.y + 0.45, 0xfef08a, 12.5);
              setFlash(0.28);
              emitCallout(ev.label ?? 'FAUST-MODUS!', '#fef08a');
              break;
            }
            case 'clutchAwaken': {
              const col = archBurstHex(ev.archetype, 0xfde047);
              const hexStr = `#${(col & 0xffffff).toString(16).padStart(6, '0')}`;
              spawnBurst(ev.x, ev.y, 20, col, 3.8, 12.5, 1.0);
              spawnWave(ev.x, ev.y, col, 3.4, 0.32);
              spawnImpactCross(ev.x, ev.y, col, 1.9, 0.22, 0.35);
              triggerImpactLight(ev.x, ev.y, col, 11.5);
              setFlash(0.26);
              emitCallout(ev.label ?? 'OVERDRIVE!', hexStr);
              break;
            }
            case 'perfectDodge': {
              spawnBurst(ev.x, ev.y, 12, 0x38bdf8, 3.0, 9.5, 0.9);
              spawnWave(ev.x, ev.y, 0x67e8f9, 2.4, 0.24);
              spawnImpactCross(ev.x, ev.y, 0x67e8f9, 1.4, 0.16, 0.78);
              triggerImpactLight(ev.x, ev.y, 0x67e8f9, 8.5);
              setFlash(0.16);
              emitCallout(ev.label ?? 'PERFEKT AUSGEWICHEN!', '#67e8f9');
              break;
            }
            case 'finisher':
            case 'ko':
            case 'ringOut': {
              const col = ev.type === 'ringOut' ? 0x38bdf8 : archBurstHex(ev.archetype, 0xff7a1a);
              spawnBurst(ev.x, ev.y, ev.type === 'ringOut' ? 26 : 22, col, 5, 16, 1.15);
              if (ev.type === 'finisher') spawnDirectionalBurst(ev.x, ev.y, ev.dir ?? 1, 12, 0xffffff, 8, 17, 0.95);
              spawnWave(ev.x, ev.y, col, ev.type === 'ringOut' ? 4.4 : 3.8, 0.36);
              spawnImpactCross(ev.x, ev.y, col, 2.1, 0.22, 0.52);
              triggerImpactLight(ev.x, ev.y, col, 14.0);
              setFlash(ev.type === 'ringOut' ? 0.34 : 0.32);
              if (ev.type === 'ko' && (ev.intensity ?? 1) > 1.1) {
                emitCallout('PERFEKT!', '#fde047');
              } else if (ev.type === 'ko') {
                emitCallout('K.O.!', '#fb923c');
              } else if (ev.type === 'ringOut') {
                emitCallout('RING-OUT!', '#38bdf8');
              }
              break;
            }
            case 'propBreak': spawnBurst(ev.x, ev.y, 12, ev.propKind === 'glass' ? 0xa5f3fc : 0xd97706, 3.5, 10, 0.95); break;
            case 'trapCast':
            case 'trapHit': vfxSpamHeat = Math.min(3.5, vfxSpamHeat + 0.35); spawnBurst(ev.x, ev.y, 9, 0x00f0ff, 2.5, 8.5, 0.88); spawnWave(ev.x, ev.y, 0x00f0ff, 1.8, 0.2); triggerImpactLight(ev.x, ev.y, 0x00f0ff, 6.5); break;
            case 'frostFreeze':
              vfxSpamHeat = Math.min(3.5, vfxSpamHeat + 0.45);
              spawnBurst(ev.x, ev.y, 13, 0x7dd3fc, 3.5, 10, 0.96);
              spawnWave(ev.x, ev.y, 0x38bdf8, 2.2, 0.22);
              triggerImpactLight(ev.x, ev.y, 0x7dd3fc, 7.5);
              emitCallout('FROST!', '#7dd3fc');
              break;
            case 'timeSlow':
              vfxSpamHeat = Math.min(3.5, vfxSpamHeat + 0.45);
              spawnBurst(ev.x, ev.y, 12, 0xf59e0b, 3, 9.5, 0.92);
              spawnWave(ev.x, ev.y, 0xf59e0b, 2.6, 0.28);
              triggerImpactLight(ev.x, ev.y, 0xf59e0b, 8.0);
              emitCallout('ZEIT-SPRUNG!', '#fbbf24');
              break;
            case 'chainLightning':
              vfxSpamHeat = Math.min(3.5, vfxSpamHeat + 0.45);
              spawnBurst(ev.x, ev.y, 10, 0x38f6ff, 4, 12, 0.88);
              spawnWave(ev.x, ev.y, 0x38f6ff, 1.9, 0.17);
              spawnImpactCross(ev.x, ev.y, 0x38f6ff, 1.15, 0.14);
              triggerImpactLight(ev.x, ev.y, 0x38f6ff, 8.0);
              if ((ev.intensity ?? 0) >= 0.95) {
                emitCallout('KETTEN-BLITZ!', '#38f6ff');
              }
              break;
            case 'projectileCast': {
              const col = archBurstHex(ev.archetype, 0x93c5fd);
              vfxSpamHeat = Math.min(3.5, vfxSpamHeat + 0.35);
              spawnBurst(ev.x, ev.y, 7, col, 2.2, 7, 0.78);
              spawnWave(ev.x, ev.y, col, 1.3, 0.16);
              triggerImpactLight(ev.x, ev.y, col, 5.0);
              break;
            }
            case 'teleport': {
              const col = ev.archetype === 'shadow' ? 0x60a5fa : ev.archetype === 'chrono_tick' ? 0xf59e0b : 0x00e5ff;
              vfxSpamHeat = Math.min(3.5, vfxSpamHeat + 0.4);
              spawnBurst(ev.x, ev.y, 11, col, 2.8, 9.5, 0.86);
              spawnWave(ev.x, ev.y, col, 1.9, 0.19);
              triggerImpactLight(ev.x, ev.y, col, 6.5);
              break;
            }
            case 'dash': {
              const col = archBurstHex(ev.archetype, 0x38bdf8);
              spawnBurst(ev.x, ev.y, 6, col, 2.4, 7.5, 0.72);
              spawnWave(ev.x, ev.y, col, 1.15, 0.15);
              break;
            }
            case 'slide':
              spawnBurst(ev.x, ev.y, ev.archetype === 'crimson' ? 7 : 4, ev.archetype === 'crimson' ? 0x7dd3fc : 0xe2e8f0, 2, 5.5, 0.65);
              break;
            case 'wallJump': case 'jump': spawnBurst(ev.x, ev.y, 4, 0xe2e8f0, 1.5, 4.0, 0.6); break;
            case 'jumpPad':
              spawnBurst(ev.x, ev.y, 10, 0x38bdf8, 3.0, 9.0, 0.78);
              spawnWave(ev.x, ev.y + 0.2, 0xfde047, 1.85, 0.2);
              triggerImpactLight(ev.x, ev.y + 0.4, 0x38bdf8, 6.0);
              break;
          }
        }
      };

      const onKeyDown = (e: KeyboardEvent) => {
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
        stateRef.current.synth.unlock();
        if (e.code === 'Escape' || e.code === 'KeyP') {
          if (stateRef.current.phase === 'playing' || stateRef.current.phase === 'paused') callbacksRef.current.onTogglePauseKey();
          return;
        }
        if (e.code === 'KeyH' && (stateRef.current.phase === 'playing' || stateRef.current.phase === 'paused')) {
          const allowed = Boolean(getFighterMeta(stateRef.current.sim.fighters[0].archetype).canSeeHitboxes);
          if (!allowed) return;
          stateRef.current.showHitboxes = !stateRef.current.showHitboxes;
          callbacksRef.current.onSnapshot(buildHudSnapshot(stateRef.current.sim, stateRef.current.phase, stateRef.current.showHitboxes, stateRef.current.impactFlash));
          return;
        }
        if (!e.repeat && !stateRef.current.held.has(e.code)) stateRef.current.justPressed.add(e.code);
        stateRef.current.held.add(e.code);
      };
      const onKeyUp = (e: KeyboardEvent) => stateRef.current.held.delete(e.code);
      const clearKeys = () => {
        stateRef.current.held.clear(); stateRef.current.justPressed.clear();
        stateRef.current.touchHeld.clear(); stateRef.current.touchPressed.clear();
        stateRef.current.touchAxisX = 0; stateRef.current.touchAxisY = 0;
      };
      const onVis = () => {
        if (document.hidden) {
          clearKeys();
          stateRef.current.synth.stopBattleMusic();
        } else if (stateRef.current.phase === 'playing') {
          stateRef.current.synth.startBattleMusic(stateRef.current.sim.stage.theme, false);
        }
      };
      window.addEventListener('keydown', onKeyDown, { passive: false });
      window.addEventListener('keyup', onKeyUp);
      window.addEventListener('blur', clearKeys);
      document.addEventListener('visibilitychange', onVis);

      const consumeEdge = (codes: string[]) => {
        let hit = false;
        for (const c of codes) if (stateRef.current.justPressed.delete(c)) hit = true;
        return hit;
      };

      const mergeGamepadIntoInput = (padIndex: 0 | 1, out: InputActions): boolean => {
        if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') return false;
        const pads = navigator.getGamepads();
        const connected: Gamepad[] = [];
        for (let i = 0; i < pads.length; i++) {
          const gp = pads[i];
          if (gp && gp.connected) connected.push(gp);
        }
        const pad = connected[padIndex];
        const prev = stateRef.current.padPrevButtons[padIndex];
        if (!pad) {
          prev.length = 0;
          return false;
        }
        const isDown = (idx: number) => Boolean(pad.buttons[idx]?.pressed || (pad.buttons[idx]?.value ?? 0) > 0.45);
        const justDown = (idx: number) => isDown(idx) && !prev[idx];

        const ax0 = pad.axes[0] ?? 0;
        const ay0 = pad.axes[1] ?? 0;
        if (ax0 < -0.28 || isDown(14)) out.left = true;
        if (ax0 > 0.28 || isDown(15)) out.right = true;
        if (ay0 < -0.42 || isDown(12) || isDown(0)) out.up = true;
        if (ay0 > 0.48 || isDown(13)) out.down = true;
        if (justDown(0) || justDown(12)) out.jumpPressed = true;
        if (justDown(2)) out.lightPressed = true;
        if (justDown(3)) out.heavyPressed = true;
        if (justDown(1)) out.grabPressed = true;
        if (isDown(4)) out.blockHeld = true;
        if (justDown(5)) {
          if (out.down) out.slidePressed = true;
          else out.dashPressed = true;
        }
        if (justDown(6)) out.specialPressed = true;
        if (justDown(7)) out.finisherPressed = true;
        const startPressed = padIndex === 0 && justDown(9);

        for (let i = 0; i < pad.buttons.length; i++) {
          prev[i] = isDown(i);
        }
        if (pad.buttons.some((b) => b.pressed)) {
          stateRef.current.synth.unlock();
        }
        return startPressed;
      };

      const gatherInputs = (): [InputActions, InputActions] => {
        const h = stateRef.current.held;
        const th = stateRef.current.touchHeld;
        const tp = stateRef.current.touchPressed;
        const consumeTouch = (a: TouchAction) => tp.delete(a);
        const ax = stateRef.current.touchAxisX;
        const ay = stateRef.current.touchAxisY;
        const isVersus = stateRef.current.sim.mode === 'versus';

        const p1 = createEmptyInput();
        if (isVersus) {
          p1.left = h.has('KeyA') || th.has('left') || ax < -0.22;
          p1.right = h.has('KeyD') || th.has('right') || ax > 0.22;
          p1.up = h.has('KeyW') || th.has('jump') || ay < -0.4;
          p1.down = h.has('KeyS') || ay > 0.52;
          p1.jumpPressed = consumeEdge(['KeyW']) || consumeTouch('jump');
          p1.dashPressed = consumeEdge(['Space']) || consumeTouch('dash');
          p1.slidePressed = consumeEdge(['ShiftLeft']) || consumeTouch('slide');
          p1.lightPressed = consumeEdge(['KeyF']) || consumeTouch('light');
          p1.heavyPressed = consumeEdge(['KeyG']) || consumeTouch('heavy');
          p1.specialPressed = consumeEdge(['KeyR']) || consumeTouch('special');
          p1.grabPressed = consumeEdge(['KeyE']) || consumeTouch('grab');
          p1.finisherPressed = consumeEdge(['KeyT']) || consumeTouch('finisher');
          p1.blockHeld = h.has('KeyQ') || th.has('block');
          if (mergeGamepadIntoInput(0, p1)) {
            callbacksRef.current.onTogglePauseKey();
          }

          const p2 = createEmptyInput();
          p2.left = h.has('ArrowLeft');
          p2.right = h.has('ArrowRight');
          p2.up = h.has('ArrowUp');
          p2.down = h.has('ArrowDown');
          p2.jumpPressed = consumeEdge(['ArrowUp']);
          p2.dashPressed = consumeEdge(['Enter', 'Numpad0']);
          p2.slidePressed = consumeEdge(['ShiftRight', 'ControlRight']);
          p2.lightPressed = consumeEdge(['KeyJ', 'Numpad1']);
          p2.heavyPressed = consumeEdge(['KeyK', 'Numpad2']);
          p2.specialPressed = consumeEdge(['KeyU', 'Numpad4']);
          p2.grabPressed = consumeEdge(['KeyO', 'Numpad3']);
          p2.finisherPressed = consumeEdge(['KeyI', 'Numpad5']);
          p2.blockHeld = h.has('KeyL') || h.has('Numpad6');
          mergeGamepadIntoInput(1, p2);

          stateRef.current.justPressed.clear();
          stateRef.current.touchPressed.clear();
          return [p1, p2];
        }

        p1.left = h.has('KeyA') || h.has('ArrowLeft') || th.has('left') || ax < -0.22;
        p1.right = h.has('KeyD') || h.has('ArrowRight') || th.has('right') || ax > 0.22;
        p1.up = h.has('KeyW') || h.has('ArrowUp') || th.has('jump') || ay < -0.4;
        p1.down = h.has('KeyS') || h.has('ArrowDown') || ay > 0.52;
        p1.jumpPressed = consumeEdge(['KeyW', 'ArrowUp']) || consumeTouch('jump');
        p1.dashPressed = consumeEdge(['Space']) || consumeTouch('dash');
        p1.slidePressed = consumeEdge(['ShiftLeft', 'ShiftRight']) || consumeTouch('slide');
        p1.lightPressed = consumeEdge(['KeyF', 'KeyJ']) || consumeTouch('light');
        p1.heavyPressed = consumeEdge(['KeyG', 'KeyK']) || consumeTouch('heavy');
        p1.specialPressed = consumeEdge(['KeyR', 'KeyU']) || consumeTouch('special');
        p1.grabPressed = consumeEdge(['KeyE']) || consumeTouch('grab');
        p1.finisherPressed = consumeEdge(['KeyT', 'KeyI']) || consumeTouch('finisher');
        p1.blockHeld = h.has('KeyQ') || h.has('KeyL') || th.has('block');
        if (mergeGamepadIntoInput(0, p1)) {
          callbacksRef.current.onTogglePauseKey();
        }
        stateRef.current.justPressed.clear();
        stateRef.current.touchPressed.clear();
        const p2 = computeAiInput(stateRef.current.sim, stateRef.current.sim.fighters[1], stateRef.current.sim.fighters[0]);
        return [p1, p2];
      };

      const onResize = () => {
        const w = container.clientWidth || window.innerWidth;
        const h = Math.max(1, container.clientHeight || window.innerHeight);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        if (composer) composer.setSize(w, h);
        if (bloomPass) bloomPass.resolution.set(w, h);
        renderFrame();
      };
      const ro = new ResizeObserver(onResize); ro.observe(container); window.addEventListener('resize', onResize);
      if (!isSoftwareGl) renderer.compile(scene, camera);

      let frameId = 0; let disposed = false; let acc = 0; let lastTime = performance.now(); let hudTimer = 0; let totalTime = 0;
      let camRoll = 0;
      const wasGrounded: [boolean, boolean] = [true, true];
      const lastStrideStep: [number, number] = [0, 0];

      const afterDraw = (cb: () => void) => {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush();
        const poll = () => {
          if (disposed) { if (sync) gl.deleteSync(sync); return; }
          if (sync && gl.getSyncParameter(sync, gl.SYNC_STATUS) === gl.UNSIGNALED) frameId = window.setTimeout(poll, 5);
          else { if (sync) gl.deleteSync(sync); frameId = window.setTimeout(cb, 80); }
        };
        frameId = window.setTimeout(poll, 5);
      };

      const updateVisuals = (dt: number) => {
        ensureRigsMatch();
        const sim = stateRef.current.sim;
        if (sim.stage.theme !== lastAppliedTheme) {
          applyThemeFn(sim.stage.theme);
          if (stateRef.current.phase === 'playing') {
            const intense =
              Boolean(sim.fighters[0].awakened) ||
              Boolean(sim.fighters[1].awakened) ||
              (sim.roundsWon[0] >= sim.stage.roundsToWin - 1 && sim.roundsWon[1] >= sim.stage.roundsToWin - 1);
            stateRef.current.synth.startBattleMusic(sim.stage.theme, intense);
          }
        }
        const f0 = sim.fighters[0]; const f1 = sim.fighters[1];
        const halfW = getArenaHalfWidth(sim.stage.theme);
        rig0.update(f0, totalTime, dt, textures.contactShadow, halfW);
        rig1.update(f1, totalTime, dt, textures.contactShadow, halfW);
        arena.syncProps(sim.props);
        arena.syncPlatforms(sim.stage.theme, sim.frame * FIXED_DT);
        arena.updateAmbient(totalTime);

        for (let idx = 0; idx < 2; idx++) {
          const fighter = idx === 0 ? f0 : f1;
          const isHeavyActor =
            fighter.archetype === 'ironbot' || fighter.archetype === 'boss_prime' || fighter.archetype === 'yellow';
          if (!wasGrounded[idx] && fighter.grounded) {
            spawnDirectionalBurst(fighter.x - 0.16, fighter.y + 0.08, -1, 4, 0xe2e8f0, 2.2, 4.8, 0.72);
            spawnDirectionalBurst(fighter.x + 0.16, fighter.y + 0.08, 1, 4, 0xe2e8f0, 2.2, 4.8, 0.72);
            if (stateRef.current.phase === 'playing') stateRef.current.synth.playLand(isHeavyActor);
          }
          wasGrounded[idx] = fighter.grounded;

          if (fighter.state === 'run' && fighter.grounded) {
            const stridePhase = Math.floor((fighter.walkDistance * 1.95) / Math.PI);
            if (stridePhase !== lastStrideStep[idx]) {
              lastStrideStep[idx] = stridePhase;
              spawnDirectionalBurst(fighter.x - fighter.facing * 0.18, fighter.y + 0.08, -fighter.facing, 3, 0xe2e8f0, 1.8, 4.2, 0.62);
              if (stateRef.current.phase === 'playing') {
                stateRef.current.synth.playFootstep(isHeavyActor);
              }
            }
          }

          if (fighter.isFlying && Math.random() < 0.45) {
            spawnBurst(fighter.x, fighter.y + 0.1, 1, fighter.id === 0 ? 0x38bdf8 : 0x00f2ff, 0.4, 1.5, 0.65);
          }
          if (fighter.trappedFrames > 0 && Math.random() < 0.24) {
            spawnBurst(fighter.x + (Math.random() - 0.5) * 0.6, fighter.y + 0.9, 1, 0x7dd3fc, 0.3, 1.4, 0.6);
          }
          if (fighter.slowedFrames > 0 && Math.random() < 0.22) {
            spawnBurst(fighter.x + (Math.random() - 0.5) * 0.5, fighter.y + 1.0, 1, 0x00f7ff, 0.2, 1.2, 0.52);
          }
          if (fighter.shockTicks > 0 && Math.random() < 0.32) {
            spawnBurst(fighter.x + (Math.random() - 0.5) * 0.5, fighter.y + 1.05, 1, 0x38f6ff, 1.2, 3.6, 0.62);
          }
          if ((fighter.hasteFrames > 0 || fighter.weaponDropped) && fighter.state !== 'ko' && Math.random() < 0.2) {
            spawnBurst(fighter.x, fighter.y + 0.45, 1, 0xfef08a, 0.5, 2.0, 0.54);
          }
        }

        stateRef.current.impactFlash = Math.max(0, stateRef.current.impactFlash - dt * 3.8);
        if (vfxSpamHeat > 0.005) {
          vfxSpamHeat *= Math.exp(-3.6 * dt);
          if (vfxSpamHeat < 0.01) vfxSpamHeat = 0;
        }
        if (impactLightIntensity > 0.01) {
          impactLightIntensity *= Math.exp(-13.0 * dt);
          impactLight.intensity = impactLightIntensity < 0.05 ? 0 : impactLightIntensity;
        }

        // Shards
        let si = 0;
        for (; si < Math.min(sim.shards.length, MAX_SHARDS); si++) {
          const s = sim.shards[si]; const fade = Math.max(0.01, 1 - s.life / s.maxLife);
          _pos.set(s.x, s.y, s.z); _euler.set(s.angle * 0.6, s.angle * 0.4, s.angle); _quat.setFromEuler(_euler);
          _scale.setScalar(s.size * fade); _mat4.compose(_pos, _quat, _scale); shardMesh.setMatrixAt(si, _mat4);
          _tmpColor.setHex(s.kind === 'glass' ? 0xb9f2ff : s.kind === 'crate' ? 0xb87e48 : s.kind === 'pipe' ? 0x94a3b8 : 0x38bdf8);
          shardMesh.setColorAt(si, _tmpColor);
        }
        for (; si < MAX_SHARDS; si++) { _mat4.makeScale(0, 0, 0); shardMesh.setMatrixAt(si, _mat4); }
        shardMesh.instanceMatrix.needsUpdate = true;
        if (shardMesh.instanceColor) shardMesh.instanceColor.needsUpdate = true;

        // Velocity-Aligned Kinetic Anime Spark Streaks
        for (let i = 0; i < MAX_PARTICLES; i++) {
          const p = particles[i];
          if (!p.active) { _mat4.makeScale(0, 0, 0); partMesh.setMatrixAt(i, _mat4); continue; }
          p.life += dt;
          if (p.life >= p.maxLife) { p.active = false; _mat4.makeScale(0, 0, 0); partMesh.setMatrixAt(i, _mat4); continue; }
          p.vy -= 14 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
          const lifeFade = 1 - p.life / p.maxLife;
          const spd = Math.hypot(p.vx, p.vy, p.vz);
          if (spd > 0.15) {
            _velDir.set(p.vx / spd, p.vy / spd, p.vz / spd);
            _quat.setFromUnitVectors(_upVec, _velDir);
          } else {
            _quat.identity();
          }
          const baseS = p.scale * lifeFade;
          const streakY = baseS * (1.25 + Math.min(3.8, spd * 0.24));
          _pos.set(p.x, p.y, p.z);
          _scale.set(baseS * 0.62, streakY, baseS * 0.62);
          _mat4.compose(_pos, _quat, _scale); partMesh.setMatrixAt(i, _mat4); partMesh.setColorAt(i, p.color);
        }
        partMesh.instanceMatrix.needsUpdate = true;
        if (partMesh.instanceColor) partMesh.instanceColor.needsUpdate = true;

        // Shockwaves
        for (const sw of shockwaves) {
          if (!sw.mesh.visible) continue;
          sw.life += dt;
          if (sw.life >= sw.maxLife) { sw.mesh.visible = false; continue; }
          const t = sw.life / sw.maxLife;
          sw.mesh.scale.setScalar(0.35 + t * sw.maxScale); sw.mat.opacity = (1 - t) * 0.9;
        }

        // Viral Anime Impact Cross-Slashes
        for (const ic of impactCrossPool) {
          if (!ic.group.visible) continue;
          ic.life += dt;
          if (ic.life >= ic.maxLife) { ic.group.visible = false; continue; }
          const t = ic.life / ic.maxLife;
          const pop = 1 - Math.pow(1 - Math.min(1, t * 2.4), 3);
          const thin = Math.max(0.08, 1 - t * 0.85);
          const sc = 0.28 + pop * ic.maxScale;
          ic.group.scale.set(sc * thin, sc * (1.1 + t * 0.35), 1);
          ic.group.rotation.z = ic.baseRot + t * 0.14;
          ic.accentMat.opacity = (1 - t) * 0.96;
          ic.coreMat.opacity = Math.max(0, 1 - t * 1.15);
        }

        // Sleek Stickman Speed-Echo Afterimages
        for (let i = 0; i < ghostPool.length; i++) {
          const g = ghostPool[i];
          if (i < sim.afterimages.length) {
            const a = sim.afterimages[i];
            g.visible = true;
            g.position.set(a.x, a.y + (a.state === 'slide' ? 0.45 : 0.95), -0.05);
            g.rotation.z = -a.facing * (a.state === 'dash' ? 0.56 : a.state === 'slide' ? 1.05 : 0.22);
            g.scale.set(a.facing * (a.state === 'slide' ? 1.18 : 1.0), a.state === 'slide' ? 0.64 : 1.02, 1.0);
            const gm = g.userData.mat as THREE.MeshBasicMaterial;
            gm.color.setHex(
              a.archetype === 'crimson'
                ? (a.state === 'slide' ? 0x7dd3fc : 0xcc0000)
                : a.archetype === 'brawler'
                  ? 0xff6600
                  : a.archetype === 'ink'
                    ? 0x33ccff
                    : a.archetype === 'yellow'
                      ? 0xffcc00
                      : a.archetype === 'kuro_flash'
                        ? 0xfacc15
                        : a.archetype === 'pivot_lance'
                          ? 0x14b8a6
                          : a.archetype === 'prism_striker'
                            ? 0xe879f9
                            : a.archetype === 'wind_chakram'
                              ? 0x10b981
                              : a.archetype === 'pyro_fist'
                                ? 0xfb923c
                                : a.archetype === 'frost_axe'
                                  ? 0x7dd3fc
                                  : a.archetype === 'optic_scout'
                                    ? 0xbef264
                                    : a.archetype === 'boss_prime'
                                      ? 0xef4444
                                      : 0x00f0ff,
            );
            gm.opacity = (1 - a.life / a.maxLife) * 0.58;
          } else g.visible = false;
        }

        // Traps
        for (let i = 0; i < trapPool.length; i++) {
          const tg = trapPool[i];
          if (i < sim.traps.length) { const tr = sim.traps[i]; tg.visible = true; tg.position.set(tr.x, tr.y, 0.1); tg.scale.set(tr.w, tr.h, 1); }
          else tg.visible = false;
        }

        // Energy Projectiles (Arrows, Lightning Crystals, Chakrams, Flames, Waves, Ink)
        for (let i = 0; i < projPool.length; i++) {
          const pm = projPool[i];
          if (i < sim.projectiles.length) {
            const pr = sim.projectiles[i];
            pm.root.visible = true;
            pm.root.position.set(pr.x, pr.y, 0.22);
            pm.orb.visible = false;
            pm.arrowGrp.visible = false;
            pm.boltGrp.visible = false;
            pm.chakramGrp.visible = false;
            pm.flameGrp.visible = false;
            if (pr.style === 'arrow') {
              pm.arrowGrp.visible = true;
              pm.root.rotation.z = 0;
              pm.root.scale.set(pr.vx >= 0 ? 1.15 : -1.15, 1.12, 1.0);
              pm.arrowColorMat.color.setHex(pr.colorHex);
            } else if (pr.style === 'lightning') {
              pm.boltGrp.visible = true;
              pm.root.rotation.z = totalTime * 14;
              pm.root.scale.set(pr.w * 0.95, pr.h * 0.85, 1);
              pm.boltMat.color.setHex(pr.colorHex);
            } else if (pr.style === 'chakram') {
              pm.chakramGrp.visible = true;
              pm.root.rotation.z = totalTime * 22;
              pm.root.scale.set(pr.w * 1.05, pr.h * 1.05, 1);
              pm.chakramMat.color.setHex(pr.colorHex);
            } else if (pr.style === 'flame') {
              pm.flameGrp.visible = true;
              pm.root.rotation.z = totalTime * 12;
              pm.root.scale.set(pr.w * 1.08, pr.h * 0.96, 1);
              pm.flameMat.color.setHex(pr.colorHex);
            } else {
              pm.orb.visible = true;
              pm.root.rotation.z = totalTime * 10;
              pm.root.scale.set(pr.w, pr.h * 0.85, 1);
              pm.orbMat.color.setHex(pr.colorHex);
            }
          } else {
            pm.root.visible = false;
          }
        }

        // Exclusive Box Vision (only active for Vector Optic!)
        const p1AllowsBoxes = Boolean(getFighterMeta(f0.archetype).canSeeHitboxes);
        const dbg =
          p1AllowsBoxes &&
          stateRef.current.showHitboxes &&
          (stateRef.current.phase === 'playing' || stateRef.current.phase === 'paused');
        const syncBox = (
          m: THREE.Mesh,
          r: { x: number; y: number; w: number; h: number } | null,
          colorHex?: number,
        ) => {
          if (!dbg || !r) {
            m.visible = false;
            return;
          }
          m.visible = true;
          m.position.set(r.x, r.y, 0.25);
          m.scale.set(r.w, r.h, 1);
          if (colorHex !== undefined) {
            (m.userData.fillMat as THREE.MeshBasicMaterial).color.setHex(colorHex);
            (m.userData.edgeMat as THREE.LineBasicMaterial).color.setHex(colorHex);
          }
        };
        const hurtColor = (f: typeof f0) =>
          f.invulnFrames > 0 ? 0xe2e8f0 : f.state === 'block' ? 0x38bdf8 : 0x22c55e;
        syncBox(hurtMesh0, getHurtbox(f0), hurtColor(f0));
        syncBox(hurtMesh1, getHurtbox(f1), hurtColor(f1));
        syncBox(hitMesh0, getActiveHitbox(f0));
        syncBox(hitMesh1, getActiveHitbox(f1));

        let pBoxIdx = 0;
        if (dbg) {
          for (let i = 0; i < sim.projectiles.length && pBoxIdx < projHitBoxPool.length; i++) {
            const pr = sim.projectiles[i];
            syncBox(projHitBoxPool[pBoxIdx++], { x: pr.x, y: pr.y, w: pr.w, h: pr.h }, 0xf59e0b);
          }
          for (let i = 0; i < sim.traps.length && pBoxIdx < projHitBoxPool.length; i++) {
            const tr = sim.traps[i];
            syncBox(projHitBoxPool[pBoxIdx++], { x: tr.x, y: tr.y, w: tr.w, h: tr.h }, 0x38bdf8);
          }
          for (let i = 0; i < sim.props.length && pBoxIdx < projHitBoxPool.length; i++) {
            const pr = sim.props[i];
            if (!pr.broken && pr.heldBy === null && pr.thrownBy !== null && Math.hypot(pr.vx, pr.vy) > 5.5) {
              syncBox(projHitBoxPool[pBoxIdx++], { x: pr.x, y: pr.y + pr.h * 0.5, w: pr.w, h: pr.h }, 0xf97316);
            }
          }
        }
        for (; pBoxIdx < projHitBoxPool.length; pBoxIdx++) {
          projHitBoxPool[pBoxIdx].visible = false;
        }

        // Dynamic cinematic anime camera framing + momentum Dutch tilt + FOV punch + portrait mobile framing
        let targetFov = 42;
        let targetRoll = 0;
        const portraitBoost = camera.aspect < 1.15
          ? THREE.MathUtils.clamp(1.22 / Math.max(0.42, camera.aspect), 1, 2.55)
          : 1;
        if (stateRef.current.phase === 'title') {
          const demoMidX = THREE.MathUtils.clamp((f0.x + f1.x) * 0.36, -2.6, 2.6);
          const demoMidY = THREE.MathUtils.clamp((f0.y + f1.y) * 0.25 + 1.62, 1.45, 2.8);
          _camTargetPos.set(demoMidX + Math.sin(totalTime * 0.28) * 1.4, demoMidY + 0.65, 12.2 * portraitBoost);
          _camTargetLook.set(demoMidX, demoMidY - 0.1, 0);
          targetRoll = THREE.MathUtils.clamp((f0.vx + f1.vx) * 0.0014, -0.025, 0.025);
        } else {
          const isSlowMo = sim.slowMoFrames > 0;
          const stageHalfW = getArenaHalfWidth(sim.stage.theme);
          const maxCamX = Math.min(6.4, Math.max(4.5, stageHalfW * 0.48));
          const midX = THREE.MathUtils.clamp((f0.x + f1.x) * 0.5, -maxCamX, maxCamX);
          const midY = THREE.MathUtils.clamp((f0.y + f1.y) * 0.5 + 1.35, 1.3, 4.6);
          const slowZoom = isSlowMo ? 2.65 : 0;
          const baseZ = THREE.MathUtils.clamp(9.0 + Math.abs(f0.x - f1.x) * 0.58 - sim.cameraZoomPulse * 3.4 - slowZoom, 6.4, 18.0);
          const desiredZ = baseZ * portraitBoost;
          _camTargetPos.set(midX, midY + (isSlowMo ? 0.8 : 1.12) + (portraitBoost - 1) * 0.8, desiredZ);
          _camTargetLook.set(midX, midY + (isSlowMo ? -0.12 : 0) - (portraitBoost - 1) * 0.35, 0);
          targetFov = THREE.MathUtils.clamp(42 - sim.cameraZoomPulse * 6.4 - (isSlowMo ? 4.2 : 0), 32, 42);
          const momentumTilt = THREE.MathUtils.clamp((f0.vx + f1.vx) * 0.0022, -0.042, 0.042);
          const dramaTilt = isSlowMo ? (f0.x <= f1.x ? 0.048 : -0.048) : 0;
          targetRoll = momentumTilt + dramaTilt;
        }
        const damp = 1 - Math.exp(-9.2 * dt);
        camera.position.lerp(_camTargetPos, damp);
        _camLookCurrent.lerp(_camTargetLook, damp);
        camRoll = THREE.MathUtils.lerp(camRoll, targetRoll, 1 - Math.exp(-7.5 * dt));
        if (Math.abs(camera.fov - targetFov) > 0.05) {
          camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, damp);
          camera.updateProjectionMatrix();
        }
        if (bloomPass) {
          bloomPass.strength =
            stateRef.current.vfxLevel === 'low' ? 0.0 : stateRef.current.vfxLevel === 'medium' ? 0.08 : 0.14;
        }
        const shakeScale = stateRef.current.vfxLevel === 'low' ? 0.22 : stateRef.current.vfxLevel === 'medium' ? 0.58 : 1.0;
        const shake = sim.cameraTrauma * sim.cameraTrauma * shakeScale;
        if (shake > 0.001 && stateRef.current.phase === 'playing') {
          camera.position.x += (Math.random() * 2 - 1) * shake * 0.56;
          camera.position.y += (Math.random() * 2 - 1) * shake * 0.44;
        }
        camera.lookAt(_camLookCurrent);
        if (Math.abs(camRoll) > 0.0005) {
          camera.rotateZ(camRoll);
        }
      };
      stateRef.current.renderNow = () => {
        if (disposed) return;
        updateVisuals(0.001);
        renderFrame();
      };

      // Initialize title screen live demo state cleanly
      if (stateRef.current.phase === 'title') {
        stateRef.current.sim.roundBannerFrames = 0;
        stateRef.current.sim.roundNumber = 2;
        stateRef.current.sim.fighters[0].aiDifficulty = 0.56;
        stateRef.current.sim.fighters[1].aiDifficulty = 0.56;
      }

      const tick = () => {
        if (disposed) return;
        const now = performance.now();
        const dt = Math.min(Math.max((now - lastTime) / 1000, 0), 0.05);
        lastTime = now;

        const st = stateRef.current;

        // Completely freeze ALL animations (fighters, clouds, platforms, particles, shockwaves) on gameover or pause!
        if (st.phase === 'gameover' || st.phase === 'paused') {
          renderFrame();
          if (isSoftwareGl) afterDraw(tick); else frameId = requestAnimationFrame(tick);
          return;
        }

        totalTime += dt;

        if (st.phase === 'title') {
          // Live looping silent AI-vs-AI demo duel on Title Screen
          st.sim.roundBannerFrames = 0;
          st.sim.roundNumber = 2;
          st.sim.matchOver = false;
          st.sim.roundsWon = [0, 0];
          st.sim.fighters[0].aiDifficulty = 0.58;
          st.sim.fighters[1].aiDifficulty = 0.58;
          acc += dt;
          let steps = 0;
          while (acc >= FIXED_DT && steps < 4) {
            const d0 = computeAiInput(st.sim, st.sim.fighters[0], st.sim.fighters[1]);
            const d1 = computeAiInput(st.sim, st.sim.fighters[1], st.sim.fighters[0]);
            handleSimEvents(stepSim(st.sim, d0, d1), true);
            // Keep both demo fighters healthy and on-stage so the showcase duel loops seamlessly forever
            for (const f of st.sim.fighters) {
              if (f.hp < f.maxHp * 0.36) f.hp = f.maxHp;
              if (f.meter < 38) f.meter = Math.min(100, f.meter + 0.14);
              if (f.state === 'ko' || f.y < -1.5) {
                f.hp = f.maxHp;
                f.x = f.id === 0 ? -2.8 : 2.8;
                f.y = 0.6;
                f.vx = 0;
                f.vy = 0;
                f.state = 'idle';
                f.stateFrame = 0;
                f.weaponDropped = false;
              }
            }
            st.sim.matchOver = false;
            st.sim.roundsWon = [0, 0];
            acc -= FIXED_DT; steps++;
          }
          updateVisuals(dt);
          renderFrame();
        } else if (st.phase === 'playing') {
          acc += dt;
          let steps = 0;
          while (acc >= FIXED_DT && steps < 4) {
            const [p1In, p2In] = gatherInputs();
            handleSimEvents(stepSim(st.sim, p1In, p2In), false);
            acc -= FIXED_DT; steps++;
          }
          updateVisuals(dt);
          renderFrame();

          const intenseMusic =
            Boolean(st.sim.fighters[0].awakened) ||
            Boolean(st.sim.fighters[1].awakened) ||
            (st.sim.mode !== 'speedrun' &&
              st.sim.roundsWon[0] >= st.sim.stage.roundsToWin - 1 &&
              st.sim.roundsWon[1] >= st.sim.stage.roundsToWin - 1);
          st.synth.setMusicIntensity(intenseMusic);

          if (st.sim.matchOver && !st.reportedEnd) {
            st.reportedEnd = true;
            st.phase = 'gameover';
            st.synth.stopBattleMusic();
            document.body.dataset.state = 'gameover';
            callbacksRef.current.onMatchEnd({
              stage: st.sim.stage,
              mode: st.sim.mode,
              won: st.sim.winnerId === 0,
              hpRatio: st.sim.fighters[0].hp / Math.max(1, st.sim.fighters[0].maxHp),
              maxCombo: st.sim.stats.maxCombo[0],
              parries: st.sim.stats.parries[0],
              propsShattered: st.sim.stats.propsShattered,
              ringOuts: st.sim.stats.ringOuts[0],
              playerHabits: { ...st.sim.playerHabits },
              speedrunKOCount: st.sim.speedrunKOCount,
              speedrunDurationSeconds: st.speedrunDurationSeconds,
            });
            callbacksRef.current.onPhaseChange('gameover');
            callbacksRef.current.onSnapshot(buildHudSnapshot(st.sim, 'gameover', st.showHitboxes, st.impactFlash));
          }

          hudTimer += dt;
          if (hudTimer >= 0.08 && st.phase === 'playing') {
            hudTimer = 0;
            callbacksRef.current.onSnapshot(buildHudSnapshot(st.sim, st.phase, st.showHitboxes, st.impactFlash));
          }
        }

        if (isSoftwareGl) afterDraw(tick); else frameId = requestAnimationFrame(tick);
      };

      document.body.dataset.state = stateRef.current.phase;
      callbacksRef.current.onSnapshot(buildHudSnapshot(stateRef.current.sim, stateRef.current.phase, stateRef.current.showHitboxes, 0));
      if (isSoftwareGl) { updateVisuals(0.016); renderFrame(); afterDraw(tick); }
      else frameId = requestAnimationFrame(tick);

      return () => {
        disposed = true; cancelAnimationFrame(frameId); window.clearTimeout(frameId);
        stateRef.current.synth.dispose();
        ro.disconnect(); window.removeEventListener('resize', onResize);
        window.removeEventListener('keydown', onKeyDown); window.removeEventListener('keyup', onKeyUp);
        window.removeEventListener('blur', clearKeys); document.removeEventListener('visibilitychange', onVis);
        rig0.dispose(); rig1.dispose(); arena.dispose(); textures.dispose(); envTex.dispose();
        partGeo.dispose(); (partMesh.material as THREE.Material).dispose();
        shardGeo.dispose(); (shardMesh.material as THREE.Material).dispose();
        ringGeo.dispose(); shockwaves.forEach((sw) => sw.mat.dispose());
        slashBladeGeo.dispose(); impactCrossPool.forEach((ic) => { ic.accentMat.dispose(); ic.coreMat.dispose(); });
        ghostHeadGeo.dispose(); ghostBodyGeo.dispose(); ghostWakeGeo.dispose();
        ghostPool.forEach((g) => (g.userData.mat as THREE.Material).dispose());
        projGeo.dispose(); arrowShaftGeo.dispose(); arrowTipGeo.dispose(); arrowFletchGeo.dispose(); boltGeo.dispose(); coreGeo.dispose();
        projPool.forEach((p) => { p.root.traverse((c) => { if (c instanceof THREE.Mesh) (c.material as THREE.Material).dispose(); }); });
        trapPool.forEach((tg) => tg.traverse((c) => { if (c instanceof THREE.Mesh || c instanceof THREE.LineSegments) { c.geometry.dispose(); (c.material as THREE.Material).dispose(); } }));
        [hurtMesh0, hurtMesh1, hitMesh0, hitMesh1, ...projHitBoxPool].forEach((m) => m.traverse((c) => { if (c instanceof THREE.Mesh || c instanceof THREE.LineSegments) { c.geometry.dispose(); (c.material as THREE.Material).dispose(); } }));
        composer?.dispose();
        renderer.dispose();
      };
    }, []);

    return <div ref={mountRef} data-testid="game-viewport" className="fixed inset-0 w-full h-full bg-[#080d18]" />;
  },
);
