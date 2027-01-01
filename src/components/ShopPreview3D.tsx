import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { createStickmanRig, StickmanRig } from '../game/three/stickmanRig';
import { getShieldDef, getSkinDef } from '../game/sim/arsenal';
import { CHARACTER_VISUAL_SCALE } from '../game/sim/engine';
import { getMoveData } from '../game/sim/frameData';
import { getFighterMeta } from '../game/sim/roster';
import { CombatState, FighterArchetype, FighterLoadout, FighterState } from '../game/sim/types';

export type PreviewPoseMode = 'idle' | 'run' | 'light1' | 'heavy' | 'special';

function hexCss(n: number): string {
  return `#${(n & 0xffffff).toString(16).padStart(6, '0')}`;
}

function getDefaultPreviewRotY(archetype: FighterArchetype): number {
  return getFighterMeta(archetype).dimension === '2d' ? 0 : -0.18;
}

function makeLocalShadowTex(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
    g.addColorStop(0, 'rgba(0,0,0,0.58)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  }
  return new THREE.CanvasTexture(c);
}

interface ShopPreview3DProps {
  archetype: FighterArchetype;
  loadout: FighterLoadout;
  poseMode?: PreviewPoseMode;
  className?: string;
}

function makePreviewFighterState(archetype: FighterArchetype, loadout: FighterLoadout): FighterState {
  const shd = getShieldDef(loadout.shield);
  const meta = getFighterMeta(archetype);
  return {
    id: 0,
    archetype,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    facing: 1,
    hp: meta.baseHp,
    maxHp: meta.baseHp,
    ghostHp: meta.baseHp,
    meter: 100,
    state: 'idle',
    stateFrame: 0,
    stunFrames: 0,
    grounded: true,
    onWall: 0,
    coyoteFrames: 0,
    airJumpsLeft: 1,
    flightFuel: 100,
    isFlying: false,
    dropThroughFrames: 0,
    hasHitThisMove: false,
    slideHitDone: false,
    invulnFrames: 0,
    flashFrames: 0,
    squashX: 1,
    squashY: 1,
    ragdollAngle: 0,
    ragdollAngVel: 0,
    ragdollIntensity: 0,
    grabbedPropId: null,
    grabbedPropIds: [],
    trappedFrames: 0,
    slowedFrames: 0,
    frostImmuneFrames: 0,
    shockTicks: 0,
    shockTimer: 0,
    hasteFrames: 0,
    specialCooldown: 0,
    dashCooldown: 0,
    attackCooldown: 0,
    lastAttackState: null,
    repeatTimer: 0,
    repeatCount: 0,
    comboCount: 0,
    comboTimer: 0,
    walkDistance: 0,
    buffer: [],
    afterimageTimer: 0,
    mantleTargetX: 0,
    mantleTargetY: 0,
    dashDirX: 0,
    dashDirY: 0,
    aiDecisionTimer: 0,
    aiDifficulty: 0,
    lastMoveLabel: '',
    attackMult: 1,
    reachMult: 1,
    defenseMult: 1,
    speedMult: 1,
    meterMult: 1,
    shield: loadout.shield,
    skin: loadout.skin,
    shieldHp: shd.maxShieldHp,
    maxShieldHp: shd.maxShieldHp,
    shieldUsesLeft: shd.maxShieldHp > 0 ? 3 : 0,
    shieldMaxUses: shd.maxShieldHp > 0 ? 3 : 0,
    shieldBlockEngaged: shd.maxShieldHp > 0,
    shieldBlockedHitThisGuard: false,
    shieldFlashFrames: 0,
    weaponDropped: false,
    droppedWeaponX: 0,
    droppedWeaponY: 0,
    lowCounterFrames: 0,
  };
}

export function ShopPreview3D({
  archetype,
  loadout,
  poseMode = 'idle',
  className = 'h-44 w-full sm:h-56',
}: ShopPreview3DProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [webglFailed, setWebglFailed] = useState(false);
  const stateRef = useRef<{
    rig: StickmanRig | null;
    pedestalRing: THREE.Mesh | null;
    scene: THREE.Scene | null;
    camera: THREE.PerspectiveCamera | null;
    shadowTex: THREE.Texture | null;
    rotY: number;
    dragging: boolean;
    lastX: number;
    rigKey: string;
    fState: FighterState;
    poseMode: PreviewPoseMode;
    poseFrameAcc: number;
  }>({
    rig: null,
    pedestalRing: null,
    scene: null,
    camera: null,
    shadowTex: null,
    rotY: getDefaultPreviewRotY(archetype),
    dragging: false,
    lastX: 0,
    rigKey: '',
    fState: makePreviewFighterState(archetype, loadout),
    poseMode,
    poseFrameAcc: 0,
  });

  useEffect(() => {
    const st = stateRef.current;
    st.poseMode = poseMode;
    st.poseFrameAcc = 0;

    const nextState = makePreviewFighterState(archetype, loadout);
    if (nextState.maxShieldHp > 0) {
      nextState.shieldFlashFrames = 8;
    }
    st.fState = nextState;

    const key = `${archetype}|${loadout.shield}|${loadout.skin}`;
    if (st.scene && st.shadowTex && st.rigKey !== key) {
      if (st.rig) {
        st.scene.remove(st.rig.root);
        st.rig.dispose();
      }
      st.rig = createStickmanRig(archetype, st.shadowTex, loadout);
      st.rig.root.position.set(0, 0, 0);
      st.rotY = getDefaultPreviewRotY(archetype);
      st.rig.root.rotation.y = st.rotY;
      st.scene.add(st.rig.root);
      st.rigKey = key;
    }
    const meta = getFighterMeta(archetype);
    if (st.camera) {
      const s = (meta.bodyScale || 1) * CHARACTER_VISUAL_SCALE;
      st.camera.position.set(0, 1.52 * (0.9 + s * 0.12), 4.75 * (0.85 + s * 0.18));
      st.camera.lookAt(0, 1.12 * s, 0);
    }
    if (st.pedestalRing) {
      const skin = getSkinDef(loadout.skin);
      const colHex = skin.id === 'classic' ? meta.accentColor : (skin.accentHex ?? skin.tintHex ?? meta.accentColor);
      (st.pedestalRing.material as THREE.MeshBasicMaterial).color.setHex(colHex);
    }
  }, [archetype, loadout, poseMode]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
    } catch {
      setWebglFailed(true);
      return;
    }

    const gl = renderer.getContext();
    const glRendererStr = String(gl.getParameter(gl.RENDERER) || '');
    const isSoftwareGl = /SwiftShader|llvmpipe|Software|Mesa/i.test(glRendererStr);

    const w = Math.max(180, host.clientWidth || 220);
    const h = Math.max(190, host.clientHeight || 240);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.8));
    renderer.setSize(w, h);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    host.innerHTML = '';
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.65;

    const meta = getFighterMeta(archetype);
    const bScale = meta.bodyScale || 1;
    const previewScale = bScale * CHARACTER_VISUAL_SCALE;
    const camera = new THREE.PerspectiveCamera(36, w / h, 0.35, 40);
    camera.position.set(0, 1.52 * (0.9 + previewScale * 0.12), 4.75 * (0.85 + previewScale * 0.18));
    camera.lookAt(0, 1.12 * previewScale, 0);

    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x0f172a, 1.25);
    scene.add(hemi);
    const keyLight = new THREE.DirectionalLight(0xfff1d6, 2.0);
    keyLight.position.set(3, 5, 4);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.7);
    rimLight.position.set(-4, 3, -3);
    scene.add(rimLight);

    const baseGeo = new THREE.CylinderGeometry(1.06, 1.22, 0.12, 32);
    const baseMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.34, metalness: 0.75 });
    const base = new THREE.Mesh(baseGeo, baseMat);
    base.position.y = -0.06;
    scene.add(base);

    const initialSkin = getSkinDef(loadout.skin);
    const initialRingHex =
      initialSkin.id === 'classic'
        ? meta.accentColor
        : (initialSkin.accentHex ?? initialSkin.tintHex ?? meta.accentColor);
    const ringGeo = new THREE.TorusGeometry(1.03, 0.028, 10, 48);
    const ringMat = new THREE.MeshBasicMaterial({ color: initialRingHex });
    const pedestalRing = new THREE.Mesh(ringGeo, ringMat);
    pedestalRing.rotation.x = Math.PI * 0.5;
    pedestalRing.position.y = 0.008;
    scene.add(pedestalRing);

    const shadowTex = makeLocalShadowTex();
    const rig = createStickmanRig(archetype, shadowTex, loadout);
    scene.add(rig.root);

    const st = stateRef.current;
    st.scene = scene;
    st.camera = camera;
    st.shadowTex = shadowTex;
    st.rig = rig;
    st.pedestalRing = pedestalRing;
    st.rotY = getDefaultPreviewRotY(archetype);
    rig.root.rotation.y = st.rotY;
    st.rigKey = `${archetype}|${loadout.shield}|${loadout.skin}`;

    let raf = 0;
    let timerId = 0;
    let contextLost = false;
    let last = performance.now();
    let t = 0;
    let disposed = false;

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
    };
    const handleContextRestored = () => {
      contextLost = false;
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const resize = () => {
      const nw = Math.max(180, host.clientWidth || 220);
      const nh = Math.max(190, host.clientHeight || 240);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(host);
    window.addEventListener('resize', resize);

    const afterDraw = isSoftwareGl
      ? (fn: () => void) => {
          timerId = window.setTimeout(() => {
            if (!disposed) raf = requestAnimationFrame(fn);
          }, 48);
        }
      : (fn: () => void) => {
          raf = requestAnimationFrame(fn);
        };

    const animate = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      t += dt;

      const f = st.fState;
      const curMode = st.poseMode;
      st.poseFrameAcc += dt * 60;

      if (curMode === 'run') {
        f.state = 'run';
        f.vx = 5.4;
        f.walkDistance += dt * 4.8;
        f.stateFrame = Math.floor(st.poseFrameAcc);
      } else if (curMode === 'light1' || curMode === 'heavy' || curMode === 'special') {
        const mv = getMoveData(f.archetype, curMode as CombatState);
        const total = mv ? mv.startup + mv.active + mv.recovery + 16 : 36;
        const cycleFrame = Math.floor(st.poseFrameAcc) % Math.max(16, total);
        if (cycleFrame < (mv ? mv.startup + mv.active + mv.recovery : 28)) {
          f.state = curMode;
          f.stateFrame = cycleFrame;
        } else {
          f.state = 'idle';
          f.stateFrame = 0;
        }
        f.vx = 0;
      } else {
        f.state = 'idle';
        f.vx = 0;
        f.stateFrame = Math.floor(st.poseFrameAcc);
      }

      if (st.rig && st.shadowTex) {
        if (f.maxShieldHp > 0) {
          f.shieldFlashFrames = 4 + Math.round(Math.sin(t * 3.2) * 3);
        }
        st.rig.update(f, t, dt, st.shadowTex, 99);
        // Stationary profile angle — never auto-spins!
        st.rig.root.rotation.y = st.rotY;
      }

      if (!contextLost) {
        renderer.render(scene, camera);
      }
      afterDraw(animate);
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      clearTimeout(timerId);
      ro.disconnect();
      window.removeEventListener('resize', resize);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      st.rig?.dispose();
      baseGeo.dispose();
      baseMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      shadowTex.dispose();
      envRT.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) host.removeChild(renderer.domElement);
      st.scene = null;
      st.camera = null;
      st.rig = null;
      st.pedestalRing = null;
    };
    // Initial mount only — live updates handled by the effect above
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (webglFailed) {
    const fighter = getFighterMeta(archetype);
    const skin = getSkinDef(loadout.skin);
    const swatch = skin.id === 'classic' ? hexCss(fighter.accentColor) : hexCss(skin.accentHex ?? skin.tintHex ?? fighter.accentColor);
    return (
      <div className={`flex items-center justify-center rounded-xl border border-slate-700 bg-slate-900/90 text-center ${className}`}>
        <div>
          <div
            className="mx-auto h-14 w-14 rounded-full border-2 border-white/60"
            style={{ backgroundColor: swatch, boxShadow: `0 0 24px ${swatch}66` }}
          />
          <div className="mt-2 font-mono text-xs font-bold text-slate-200">{fighter.name}</div>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={hostRef}
      onPointerDown={(e) => {
        stateRef.current.dragging = true;
        stateRef.current.lastX = e.clientX;
      }}
      onPointerMove={(e) => {
        if (!stateRef.current.dragging) return;
        const dx = e.clientX - stateRef.current.lastX;
        stateRef.current.lastX = e.clientX;
        stateRef.current.rotY += dx * 0.014;
      }}
      onPointerUp={() => { stateRef.current.dragging = false; }}
      onPointerLeave={() => { stateRef.current.dragging = false; }}
      onDoubleClick={() => {
        stateRef.current.rotY = getDefaultPreviewRotY(archetype);
      }}
      className={`cursor-grab active:cursor-grabbing ${className}`}
    />
  );
}
