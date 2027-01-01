import * as THREE from 'three';
import { getShieldDef, getSkinDef } from '../sim/arsenal';
import { CHARACTER_VISUAL_SCALE } from '../sim/engine';
import { getMoveData } from '../sim/frameData';
import { getFighterMeta, hasFighterAbility } from '../sim/roster';
import { FighterArchetype, FighterLoadout, FighterState } from '../sim/types';
import { computeFighterPose, FighterPoseTarget } from './fighterAnimations';

export interface StickmanRig {
  root: THREE.Group;
  bodyScaleGroup: THREE.Group;
  update: (state: FighterState, time: number, dt: number, shadowDiscTex: THREE.Texture, halfW: number) => void;
  dispose: () => void;
}

function damp(current: number, target: number, lambda: number, dt: number): number {
  if (lambda <= 0 || dt <= 0) return target;
  return current + (target - current) * (1 - Math.exp(-lambda * dt));
}

function createSmearShader(colorHex: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: 0.0 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        // Cinema anime razor-crescent blade streak with crisp white-hot leading edge
        float arcFade = smoothstep(0.0, 0.18, vUv.x) * (1.0 - smoothstep(0.68, 1.0, vUv.x));
        float radialFade = smoothstep(0.0, 0.28, vUv.y) * smoothstep(1.0, 0.7, vUv.y);
        float leadingEdge = smoothstep(0.54, 0.94, vUv.x) * smoothstep(0.25, 0.72, vUv.y);
        vec3 col = mix(uColor * 1.06, vec3(1.0, 0.98, 0.92), leadingEdge * 0.74);
        float alpha = pow(arcFade, 1.08) * radialFade * uOpacity;
        if (alpha < 0.025) discard;
        gl_FragColor = vec4(col * 0.96, alpha * 0.86);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
}

function applyStickmanRimShader(mat: THREE.MeshStandardMaterial, rimHex: number, rimStrength = 0.5): { setAwaken: (v: number) => void } {
  const rimColor = new THREE.Color(rimHex);
  const awakenUniform = { value: 0.0 };
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uRimColor = { value: rimColor };
    shader.uniforms.uRimStrength = { value: rimStrength };
    shader.uniforms.uAwakenBoost = awakenUniform;
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform vec3 uRimColor;
uniform float uRimStrength;
uniform float uAwakenBoost;`,
      )
      .replace(
        '#include <dithering_fragment>',
        `vec3 rimViewDir = normalize(vViewPosition);
vec3 nNorm = normalize(normal);
float rim = 1.0 - clamp(abs(dot(nNorm, rimViewDir)), 0.0, 1.0);
float rimFactor = rim * rim * (0.45 + 0.55 * rim);
// Subtle top-left cinema key highlight wrap for sculpted animated-film depth
float keyWrap = smoothstep(0.1, 0.85, dot(nNorm, normalize(vec3(-0.45, 0.78, 0.42)))) * 0.08;
vec3 awakenTint = mix(uRimColor, vec3(1.0, 0.84, 0.35), 0.45);
gl_FragColor.rgb += uRimColor * rimFactor * uRimStrength + vec3(keyWrap) + awakenTint * rimFactor * uAwakenBoost * 0.58;
#include <dithering_fragment>`,
      );
  };
  mat.customProgramCacheKey = () => `stickman_rim_fast_cinema_${rimHex}_${rimStrength.toFixed(2)}`;
  return {
    setAwaken: (v: number) => {
      awakenUniform.value = v;
    },
  };
}

function createSeamless3DStroke(
  length: number,
  radius: number,
  coreMat: THREE.Material,
  glowMat: THREE.Material | null,
  downward = true,
): THREE.Group {
  const g = new THREE.Group();
  const dir = downward ? -1 : 1;

  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 0.94, length, 10), coreMat);
  cyl.position.y = dir * (length * 0.5);
  cyl.castShadow = true;
  g.add(cyl);

  const cap0 = new THREE.Mesh(new THREE.SphereGeometry(radius, 10, 10), coreMat);
  g.add(cap0);
  const cap1 = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.94, 10, 10), coreMat);
  cap1.position.y = dir * length;
  g.add(cap1);

  if (glowMat) {
    const gr = radius * 1.48;
    const gCyl = new THREE.Mesh(new THREE.CylinderGeometry(gr, gr, length + 0.008, 10), glowMat);
    gCyl.position.y = dir * (length * 0.5);
    g.add(gCyl);
    const gCap0 = new THREE.Mesh(new THREE.SphereGeometry(gr, 10, 10), glowMat);
    g.add(gCap0);
    const gCap1 = new THREE.Mesh(new THREE.SphereGeometry(gr, 10, 10), glowMat);
    gCap1.position.y = dir * length;
    g.add(gCap1);
  }
  return g;
}

function createVoxel3DStroke(
  length: number,
  width: number,
  coreMat: THREE.Material,
  accentMat: THREE.Material,
  downward = true,
): THREE.Group {
  const g = new THREE.Group();
  const dir = downward ? -1 : 1;
  const steps = 4;
  const segH = length / steps;
  for (let i = 0; i < steps; i++) {
    const s = i === 0 || i === steps - 1 ? width * 1.12 : width;
    const block = new THREE.Mesh(
      new THREE.BoxGeometry(s, segH * 0.96, s),
      i === 1 ? accentMat : coreMat,
    );
    block.position.y = dir * (i + 0.5) * segH;
    block.castShadow = true;
    g.add(block);
  }
  const jointCube = new THREE.Mesh(new THREE.BoxGeometry(width * 1.24, width * 1.24, width * 1.24), coreMat);
  g.add(jointCube);
  return g;
}

function createCapsuleShape2D(length: number, radius: number, downward: boolean): THREE.ShapeGeometry {
  const shape = new THREE.Shape();
  if (downward) {
    shape.absarc(0, 0, radius, 0, Math.PI, false);
    shape.lineTo(-radius, -length);
    shape.absarc(0, -length, radius, Math.PI, Math.PI * 2, false);
  } else {
    shape.absarc(0, length, radius, 0, Math.PI, false);
    shape.lineTo(-radius, 0);
    shape.absarc(0, 0, radius, Math.PI, Math.PI * 2, false);
  }
  shape.closePath();
  return new THREE.ShapeGeometry(shape, 14);
}

function createSeamless2DStroke(
  length: number,
  width: number,
  fillMat: THREE.Material,
  edgeMat: THREE.Material | null,
  downward = true,
  edgeScale = 1.38,
): THREE.Group {
  const g = new THREE.Group();
  const r = width * 0.5;

  if (edgeMat) {
    const eMesh = new THREE.Mesh(createCapsuleShape2D(length, r * edgeScale, downward), edgeMat);
    eMesh.position.z = -0.0012;
    g.add(eMesh);
  }

  const fillMesh = new THREE.Mesh(createCapsuleShape2D(length, r, downward), fillMat);
  g.add(fillMesh);
  return g;
}

function createStickmanFoot2D(
  fillMat: THREE.Material,
  edgeMat: THREE.Material | null,
  toeLen = 0.128,
  heelLen = 0.026,
  width = 0.046,
  edgeScale = 1.35,
): THREE.Group {
  const g = new THREE.Group();
  const r = width * 0.5;
  const makeFootShape = (rad: number) => {
    const s = new THREE.Shape();
    const soleY = -rad * 1.12;
    const toeArcR = rad * 0.68;
    const toeCenterX = Math.max(rad * 1.2, toeLen - toeArcR);
    const heelCenterX = -Math.max(0.004, heelLen - rad * 0.45);
    // Top ankle semicircle centered at (0, 0) seamlessly matching lower-leg capsule radius
    s.absarc(0, 0, rad, 0, Math.PI, false);
    // Smooth curve into compact heel and flat ground sole
    s.quadraticCurveTo(-rad * 1.05, -rad * 0.45, heelCenterX, soleY);
    s.lineTo(toeCenterX, soleY);
    // Smooth rounded toe tip
    s.absarc(toeCenterX, soleY + toeArcR, toeArcR, -Math.PI * 0.5, Math.PI * 0.5, false);
    // Smooth instep slope directly back to ankle perimeter (zero kink or notch)
    s.quadraticCurveTo(toeCenterX * 0.46, rad * 0.34, rad, 0);
    s.closePath();
    return new THREE.ShapeGeometry(s, 14);
  };

  if (edgeMat) {
    const eMesh = new THREE.Mesh(makeFootShape(r * edgeScale), edgeMat);
    eMesh.position.z = -0.0012;
    g.add(eMesh);
  }
  const fillMesh = new THREE.Mesh(makeFootShape(r), fillMat);
  g.add(fillMesh);
  return g;
}

function createStickmanFoot3D(
  coreMat: THREE.Material,
  glowMat: THREE.Material | null,
  toeLen = 0.13,
  heelLen = 0.038,
  rad = 0.024,
): THREE.Group {
  const g = new THREE.Group();
  const len = toeLen + heelLen;
  const shoe = new THREE.Mesh(new THREE.BoxGeometry(len, rad * 2, rad * 1.8), coreMat);
  shoe.position.set((toeLen - heelLen) * 0.5, -rad * 0.35, 0);
  shoe.castShadow = true;
  g.add(shoe);

  const heel = new THREE.Mesh(new THREE.SphereGeometry(rad, 8, 8), coreMat);
  heel.position.set(-heelLen, -rad * 0.35, 0);
  const toe = new THREE.Mesh(new THREE.SphereGeometry(rad * 0.85, 8, 8), coreMat);
  toe.position.set(toeLen - rad * 0.85, -rad * 0.35, 0);
  g.add(heel, toe);

  if (glowMat) {
    const gShoe = new THREE.Mesh(new THREE.BoxGeometry(len * 1.18, rad * 2.6, rad * 2.4), glowMat);
    gShoe.position.set((toeLen - heelLen) * 0.5, -rad * 0.35, 0);
    g.add(gShoe);
  }
  return g;
}

function createVoxelFoot3D(
  coreMat: THREE.Material,
  accentMat: THREE.Material,
  toeLen = 0.14,
  heelLen = 0.04,
  width = 0.052,
): THREE.Group {
  const g = new THREE.Group();
  const boot = new THREE.Mesh(new THREE.BoxGeometry(toeLen + heelLen, width * 1.05, width * 1.05), coreMat);
  boot.position.set((toeLen - heelLen) * 0.5, -width * 0.35, 0);
  const tip = new THREE.Mesh(new THREE.BoxGeometry(width * 0.85, width * 0.85, width * 0.85), accentMat);
  tip.position.set(toeLen - width * 0.35, -width * 0.35, 0);
  g.add(boot, tip);
  return g;
}

function createStickmanHand2D(
  fillMat: THREE.Material,
  edgeMat: THREE.Material | null,
  radius = 0.046,
  edgeScale = 1.35,
): THREE.Group {
  const g = new THREE.Group();
  if (edgeMat) {
    const e = new THREE.Mesh(new THREE.CircleGeometry(radius * edgeScale, 14), edgeMat);
    e.position.z = -0.0012;
    g.add(e);
  }
  const f = new THREE.Mesh(new THREE.CircleGeometry(radius, 14), fillMat);
  g.add(f);
  return g;
}

function createStickmanHand3D(
  coreMat: THREE.Material,
  glowMat: THREE.Material | null,
  radius = 0.034,
): THREE.Group {
  const g = new THREE.Group();
  const f = new THREE.Mesh(new THREE.SphereGeometry(radius, 10, 10), coreMat);
  f.castShadow = true;
  g.add(f);
  if (glowMat) {
    const gf = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.45, 10, 10), glowMat);
    g.add(gf);
  }
  return g;
}

function createVoxelHand3D(
  coreMat: THREE.Material,
  accentMat: THREE.Material,
  size = 0.064,
): THREE.Group {
  const g = new THREE.Group();
  const c = new THREE.Mesh(new THREE.BoxGeometry(size, size, size), coreMat);
  const band = new THREE.Mesh(new THREE.BoxGeometry(size * 1.05, size * 0.32, size * 1.05), accentMat);
  g.add(c, band);
  return g;
}

function createAuraLightning(): THREE.LineSegments {
  const verts: number[] = [];
  for (let i = 0; i < 6; i++) verts.push(0, 0.6 + i * 0.18, 0.1, 0.4, 0.72 + i * 0.18, 0.1);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  return new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0x38f6ff }));
}

interface RibbonChain {
  root: THREE.Group;
  seg0: THREE.Group;
  seg1: THREE.Group;
  seg2: THREE.Group;
  ang0: number;
  ang1: number;
  ang2: number;
  vel0: number;
  vel1: number;
  vel2: number;
  baseTilt: number;
  spreadBias: number;
  phaseOffset: number;
  waveFreq: number;
}

interface ArticulatedRibbonSystem {
  group: THREE.Group;
  chains: RibbonChain[];
  attachedToHead: boolean;
  prevParentAngle: number;
}

function createArticulatedRibbonSystem(
  specs: Array<{
    length: number;
    width: number;
    colorHex: number;
    baseTilt: number;
    spreadBias: number;
    offsetY?: number;
    offsetZ?: number;
    depth?: number;
    waveFreq?: number;
  }>,
  is2D: boolean,
  attachedToHead: boolean,
  knotColorHex?: number,
): ArticulatedRibbonSystem {
  const group = new THREE.Group();
  if (knotColorHex !== undefined) {
    const knotMat = new THREE.MeshBasicMaterial({
      color: knotColorHex,
      side: THREE.DoubleSide,
      polygonOffset: !is2D,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    });
    const knotGeo = is2D
      ? new THREE.CircleGeometry(0.036, 12)
      : new THREE.SphereGeometry(0.038, 10, 10);
    const knot = new THREE.Mesh(knotGeo, knotMat);
    knot.position.set(0, 0, is2D ? 0.002 : 0);
    group.add(knot);
  }

  const chains: RibbonChain[] = specs.map((sp, idx) => {
    const chainRoot = new THREE.Group();
    chainRoot.position.set(0, sp.offsetY ?? 0, is2D ? (sp.offsetZ ?? 0) * 0.12 : (sp.offsetZ ?? 0));

    const segLengths = [sp.length * 0.36, sp.length * 0.34, sp.length * 0.30];
    const segWidths = [sp.width, sp.width * 0.84, sp.width * 0.62];
    const segGroups: THREE.Group[] = [];
    const mat = new THREE.MeshBasicMaterial({
      color: sp.colorHex,
      side: THREE.DoubleSide,
      polygonOffset: !is2D,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });

    for (let i = 0; i < 3; i++) {
      const seg = new THREE.Group();
      if (i > 0) {
        seg.position.set(-segLengths[i - 1] * 0.92, 0, 0);
        segGroups[i - 1].add(seg);
      } else {
        chainRoot.add(seg);
      }

      const len = segLengths[i];
      const w = segWidths[i];
      let mesh: THREE.Mesh;
      if (is2D) {
        const shape = new THREE.Shape();
        const wTip = i === 2 ? w * 0.35 : w * 0.86;
        shape.moveTo(0, w * 0.5);
        shape.lineTo(-len, wTip * 0.5);
        shape.lineTo(-len, -wTip * 0.5);
        shape.lineTo(0, -w * 0.5);
        shape.closePath();
        mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape), mat);
      } else {
        const d = sp.depth ?? 0.022;
        mesh = new THREE.Mesh(new THREE.BoxGeometry(len, w, d * (1 - i * 0.16)), mat);
        mesh.position.set(-len * 0.5, 0, 0);
      }
      seg.add(mesh);
      segGroups.push(seg);
    }

    group.add(chainRoot);
    return {
      root: chainRoot,
      seg0: segGroups[0],
      seg1: segGroups[1],
      seg2: segGroups[2],
      ang0: sp.baseTilt,
      ang1: sp.spreadBias * 0.3,
      ang2: sp.spreadBias * 0.4,
      vel0: 0,
      vel1: 0,
      vel2: 0,
      baseTilt: sp.baseTilt,
      spreadBias: sp.spreadBias,
      phaseOffset: idx * 1.35,
      waveFreq: sp.waveFreq ?? 5.8,
    };
  });

  return { group, chains, attachedToHead, prevParentAngle: 0 };
}

export function createStickmanRig(
  archetype: FighterArchetype,
  shadowDiscTex: THREE.Texture,
  loadout: FighterLoadout = { shield: 'none', skin: 'classic' },
): StickmanRig {
  const meta = getFighterMeta(archetype);
  const shieldDef = getShieldDef(loadout.shield);
  const skinDef = getSkinDef(loadout.skin);
  const style = meta.rigStyle;
  const is2D = meta.dimension === '2d';
  const isThinWire = style === 'thin_wire';
  const isSketchFrame = style === 'sketch_frame';
  const isClassic2D = style === 'classic_2d' || style === 'chubby_round' || style === 'gravity_halo';
  const isVoxel = style === 'voxel_retro';
  const isNinja = style === 'ninja_scarf';
  const isNeonGlow = style === 'neon_glow';
  const isBot = style === 'armored_mech';
  const isBoss = style === 'boss_titan';
  const isClockHead = style === 'clock_head';
  const isPirate = style === 'pirate_captain';
  const isWhipHunter = style === 'whip_hunter';
  const isGravHalo = style === 'gravity_halo';
  const isStorm = archetype === 'stormblade';
  const isSun = archetype === 'sunmonk';
  const isPrism = archetype === 'prism_striker';
  const isKuro = archetype === 'kuro_flash';
  const isLancer = archetype === 'pivot_lance';
  const isWind = archetype === 'wind_chakram';
  const isPyro = archetype === 'pyro_fist';
  const isFrostAxe = archetype === 'frost_axe';
  const isOptic = archetype === 'optic_scout';
  const thick = meta.lineThickness;
  const bodyScale = (meta.bodyScale || 1.0) * CHARACTER_VISUAL_SCALE;
  const hasSkin = skinDef.id !== 'classic';

  const baseHex = hasSkin && skinDef.tintHex !== null ? skinDef.tintHex : meta.color;
  const accentHex = hasSkin && skinDef.accentHex !== null ? skinDef.accentHex : meta.accentColor;
  const baseColor = new THREE.Color(baseHex);
  const outlineColor = new THREE.Color(accentHex);
  const eyeColor = new THREE.Color(hasSkin ? accentHex : meta.eyeColor);
  const emissiveHex = hasSkin
    ? baseHex
    : isBoss
      ? 0x3b0808
      : isNeonGlow
        ? 0x1a0830
        : isFrostAxe
          ? 0x172554
          : isVoxel
            ? 0x450a0a
            : isClockHead || isPirate || isWhipHunter
              ? 0x0b1120
              : isBot
                ? 0x172030
                : 0x0b1120;

  const coreMat3D = new THREE.MeshStandardMaterial({
    color: baseColor,
    emissive: emissiveHex,
    emissiveIntensity: hasSkin
      ? skinDef.emissiveBoost * 0.65
      : isBoss
        ? 0.22
        : isNeonGlow
          ? 0.18
          : isFrostAxe
            ? 0.14
            : isVoxel
              ? 0.12
              : isClockHead || isPirate || isWhipHunter
                ? 0.08
                : isBot
                  ? 0.11
                  : 0.08,
    roughness: isPirate
      ? 0.72
      : isClockHead || isWhipHunter
        ? 0.44
        : isVoxel
          ? 0.46
          : isBot
            ? 0.34
            : hasSkin || isNeonGlow || isBoss || isFrostAxe
              ? 0.30
              : 0.50,
    metalness: isPirate
      ? 0.12
      : isClockHead
        ? 0.38
        : isWhipHunter
          ? 0.26
          : isVoxel
            ? 0.14
            : isBot
              ? 0.58
              : hasSkin || isNeonGlow || isBoss || isFrostAxe
                ? 0.36
                : 0.16,
    envMapIntensity: hasSkin || isNeonGlow || isBoss || isBot ? 0.52 : 0.28,
  });
  const rimCtrl = applyStickmanRimShader(
    coreMat3D,
    accentHex,
    isBoss ? 0.42 : isNeonGlow || isFrostAxe ? 0.38 : isClockHead || isWhipHunter ? 0.32 : isPirate ? 0.24 : isBot ? 0.34 : 0.3,
  );

  const voxelTrimMat = isVoxel
    ? new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0x450a0a, emissiveIntensity: 0.12, roughness: 0.44, metalness: 0.12 })
    : coreMat3D;
  if (isVoxel) applyStickmanRimShader(voxelTrimMat, 0x38bdf8, 0.30);

  const glowMat3D = isNeonGlow || hasSkin || isBoss
    ? new THREE.MeshBasicMaterial({ color: outlineColor, side: THREE.BackSide, transparent: true, opacity: 0.22 })
    : null;

  const flatMat2D = new THREE.MeshBasicMaterial({
    color: baseColor,
    side: THREE.DoubleSide,
  });
  const isCustomOutline2D = isThinWire || isSketchFrame || hasSkin || archetype === 'shadow' || isKuro;
  const edgeMat2D = is2D
    ? new THREE.MeshBasicMaterial({
        color: isSketchFrame ? 0x0f172a : isCustomOutline2D ? outlineColor : 0x0b1120,
        side: THREE.DoubleSide,
      })
    : null;
  const classicEdgeScale = isCustomOutline2D ? 1.34 : 1.22;
  const eyeBasic = new THREE.MeshBasicMaterial({
    color: eyeColor,
    side: THREE.DoubleSide,
  });

  const root = new THREE.Group();
  const bodyScaleGroup = new THREE.Group();
  root.add(bodyScaleGroup);

  const pelvis = new THREE.Group();
  pelvis.position.set(0, 0.9, 0);
  bodyScaleGroup.add(pelvis);

  const torso = new THREE.Group();
  pelvis.add(torso);

  const head = new THREE.Group();
  head.position.set(0, 0.62, is2D ? 0.004 : 0);
  torso.add(head);

  let ribbonSystem: ArticulatedRibbonSystem | null = null;
  let hackerOrbit: THREE.Group | null = null;
  let gravityHaloGroup: THREE.Group | null = null;
  const clockHourHands: THREE.Group[] = [];
  const clockMinuteHands: THREE.Group[] = [];
  const clockSecondHands: THREE.Group[] = [];
  let clockDialAngle = 0;
  let whipFlexSegs: THREE.Group[] = [];

  const TORSO_LEN = 0.62;
  const ARM_UP = 0.34;
  const ARM_LOW = 0.34;
  const LEG_UP = 0.46;
  const LEG_LOW = 0.46;

  const flatAccent2D = new THREE.MeshBasicMaterial({
    color: accentHex,
    side: THREE.DoubleSide,
  });

  if (isThinWire) {
    const strokeW = 0.05 * thick;
    torso.add(createSeamless2DStroke(TORSO_LEN, strokeW, flatMat2D, edgeMat2D, false));
    const headR = 0.205;
    const hBg = new THREE.Mesh(
      new THREE.CircleGeometry(headR - strokeW * 0.72, 26),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: archetype === 'yellow' ? 0.22 : 0.92, side: THREE.DoubleSide }),
    );
    hBg.position.set(0, 0.20, 0.0005); head.add(hBg);
    if (edgeMat2D) {
      const hOuter = new THREE.Mesh(new THREE.RingGeometry(headR - strokeW * 0.9, headR + strokeW * 0.32, 30), edgeMat2D);
      hOuter.position.set(0, 0.20, 0.0008);
      head.add(hOuter);
    }
    const hRing = new THREE.Mesh(new THREE.RingGeometry(headR - strokeW * 0.85, headR + strokeW * 0.15, 30), flatMat2D);
    hRing.position.set(0, 0.20, 0.0016); head.add(hRing);

    if (archetype === 'ink') {
      // Sky-Blue Sketch Archer: true flat 2D rolled parchment scroll + crisp short cyan scarf
      const scrollGroup = new THREE.Group();
      scrollGroup.position.set(-0.08, 0.34, -0.0035);
      scrollGroup.rotation.z = 0.56;
      const scrollBody = new THREE.Mesh(
        new THREE.PlaneGeometry(0.11, 0.54),
        new THREE.MeshBasicMaterial({ color: 0xfef3c7, side: THREE.DoubleSide }),
      );
      const capMat = new THREE.MeshBasicMaterial({ color: 0x0284c7, side: THREE.DoubleSide });
      const capTop = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.055), capMat);
      capTop.position.set(0, 0.28, 0.0008);
      const capBot = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.055), capMat);
      capBot.position.set(0, -0.28, 0.0008);
      const strap = new THREE.Mesh(new THREE.PlaneGeometry(0.135, 0.045), new THREE.MeshBasicMaterial({ color: 0x0f172a, side: THREE.DoubleSide }));
      strap.position.z = 0.0014;
      scrollGroup.add(scrollBody, capTop, capBot, strap);
      torso.add(scrollGroup);

      const scarfBand = new THREE.Mesh(new THREE.PlaneGeometry(0.19, 0.064), flatAccent2D);
      scarfBand.position.set(0, 0.54, 0.0022);
      torso.add(scarfBand);
      ribbonSystem = createArticulatedRibbonSystem(
        [
          { length: 0.38, width: 0.052, colorHex: 0x33ccff, baseTilt: -0.18, spreadBias: 0.12, offsetZ: 0.015, waveFreq: 6.4 },
          { length: 0.28, width: 0.04, colorHex: 0x0284c7, baseTilt: 0.18, spreadBias: -0.14, offsetY: -0.02, offsetZ: -0.01, waveFreq: 7.2 },
        ],
        true,
        false,
        0x33ccff,
      );
      ribbonSystem.group.position.set(-0.08, 0.54, 0.0026);
      torso.add(ribbonSystem.group);
    } else if (isLancer) {
      // Vector Lancer: flat 2D crested helm fin + short teal tassel
      const crestShape = new THREE.Shape();
      crestShape.moveTo(-0.18, 0.18);
      crestShape.quadraticCurveTo(-0.04, 0.38, 0.16, 0.28);
      crestShape.quadraticCurveTo(0.02, 0.26, -0.14, 0.12);
      crestShape.closePath();
      const crest = new THREE.Mesh(new THREE.ShapeGeometry(crestShape, 14), flatAccent2D);
      crest.position.set(-0.02, 0.18, 0.0024);
      head.add(crest);

      ribbonSystem = createArticulatedRibbonSystem(
        [
          { length: 0.34, width: 0.046, colorHex: 0x14b8a6, baseTilt: -0.26, spreadBias: 0.14, offsetZ: 0.014, waveFreq: 6.6 },
          { length: 0.24, width: 0.034, colorHex: 0x99f6e4, baseTilt: 0.12, spreadBias: -0.12, offsetY: -0.02, offsetZ: -0.008, waveFreq: 7.4 },
        ],
        true,
        true,
        0x14b8a6,
      );
      ribbonSystem.group.position.set(-headR * 0.92, 0.34, 0.0022);
      head.add(ribbonSystem.group);
    } else if (isWind) {
      // Gale Chakram: flat 2D emerald wind diamond + collar + gale sash
      const windGem = new THREE.Mesh(new THREE.CircleGeometry(0.044, 4), new THREE.MeshBasicMaterial({ color: 0x6ee7b7, side: THREE.DoubleSide }));
      windGem.position.set(0.14, 0.28, 0.0026);
      head.add(windGem);
      const collar = new THREE.Mesh(new THREE.PlaneGeometry(0.19, 0.062), new THREE.MeshBasicMaterial({ color: 0x059669, side: THREE.DoubleSide }));
      collar.position.set(0, 0.54, 0.0022);
      torso.add(collar);
      ribbonSystem = createArticulatedRibbonSystem(
        [
          { length: 0.34, width: 0.046, colorHex: 0x10b981, baseTilt: -0.22, spreadBias: 0.14, offsetZ: 0.014, waveFreq: 7.0 },
          { length: 0.24, width: 0.036, colorHex: 0x6ee7b7, baseTilt: 0.14, spreadBias: -0.12, offsetY: -0.018, offsetZ: -0.008, waveFreq: 7.8 },
        ],
        true,
        false,
        0x34d399,
      );
      ribbonSystem.group.position.set(-0.08, 0.54, 0.0026);
      torso.add(ribbonSystem.group);
    } else if (archetype === 'flitzer') {
      // Flitzer: crisp flat 2D aerodynamic speed-goggles + swept ear fins + lightning chest chevron + speed headband
      const goggleFrame = new THREE.Mesh(new THREE.PlaneGeometry(headR * 1.98, 0.084), new THREE.MeshBasicMaterial({ color: 0x0f172a, side: THREE.DoubleSide }));
      goggleFrame.position.set(0.03, 0.235, 0.0022);
      const goggleLens = new THREE.Mesh(new THREE.PlaneGeometry(headR * 1.48, 0.044), new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide }));
      goggleLens.position.set(0.08, 0.235, 0.0028);
      const finShape = new THREE.Shape();
      finShape.moveTo(-0.15, 0.26);
      finShape.lineTo(-0.36, 0.39);
      finShape.lineTo(-0.22, 0.21);
      finShape.closePath();
      const speedFin = new THREE.Mesh(new THREE.ShapeGeometry(finShape), new THREE.MeshBasicMaterial({ color: 0xc084fc, side: THREE.DoubleSide }));
      speedFin.position.z = 0.0024;
      head.add(goggleFrame, goggleLens, speedFin);

      ribbonSystem = createArticulatedRibbonSystem(
        [
          { length: 0.34, width: 0.042, colorHex: 0xa855f7, baseTilt: -0.18, spreadBias: 0.14, offsetY: 0.01, offsetZ: 0.012, waveFreq: 8.2 },
          { length: 0.24, width: 0.032, colorHex: 0xe9d5ff, baseTilt: 0.16, spreadBias: -0.12, offsetY: -0.016, offsetZ: -0.008, waveFreq: 9.0 },
        ],
        true,
        true,
        0xc084fc,
      );
      ribbonSystem.group.position.set(-headR * 0.92, 0.24, 0.0026);
      head.add(ribbonSystem.group);

      const chevron = new THREE.Shape();
      chevron.moveTo(-0.07, 0.36);
      chevron.lineTo(0.06, 0.44);
      chevron.lineTo(0.01, 0.35);
      chevron.lineTo(0.08, 0.26);
      chevron.lineTo(-0.06, 0.33);
      chevron.closePath();
      const chestBolt = new THREE.Mesh(new THREE.ShapeGeometry(chevron), new THREE.MeshBasicMaterial({ color: 0xe0f2fe, side: THREE.DoubleSide }));
      chestBolt.position.z = 0.0024;
      torso.add(chestBolt);
    }
  } else if (isSketchFrame) {
    // Zeichenmann: crisp flat 2D white pictogram torso + thin dark outline only (zero green, zero cape)
    const torsoShape = new THREE.Shape();
    torsoShape.moveTo(-0.125, -0.01);
    torsoShape.lineTo(0.125, -0.01);
    torsoShape.lineTo(0.145, 0.44);
    torsoShape.absarc(0.065, 0.44, 0.08, 0, Math.PI * 0.5, false);
    torsoShape.lineTo(-0.065, 0.52);
    torsoShape.absarc(-0.065, 0.44, 0.08, Math.PI * 0.5, Math.PI, false);
    torsoShape.closePath();

    const blackOutlineMat = new THREE.MeshBasicMaterial({ color: 0x0f172a, side: THREE.DoubleSide });
    const torsoOutline = new THREE.Mesh(new THREE.ShapeGeometry(torsoShape, 18), blackOutlineMat);
    torsoOutline.scale.set(1.06, 1.035, 1);
    torsoOutline.position.set(0, -0.008, -0.0014);
    torso.add(torsoOutline, new THREE.Mesh(new THREE.ShapeGeometry(torsoShape, 18), flatMat2D));

    const hFill = new THREE.Mesh(new THREE.CircleGeometry(0.168, 28), flatMat2D);
    hFill.position.set(0, 0.235, 0.0005);
    head.add(hFill);
    const frameOutline = new THREE.Mesh(new THREE.RingGeometry(0.168, 0.188, 28), blackOutlineMat);
    frameOutline.position.set(0, 0.235, 0.0012);
    head.add(frameOutline);
  } else if (isClassic2D) {
    const bodyW = archetype === 'brawler' ? 0.106 * thick : archetype === 'yellow' ? 0.132 * thick : 0.118 * thick;
    torso.add(createSeamless2DStroke(TORSO_LEN, bodyW, flatMat2D, edgeMat2D, false, classicEdgeScale));
    const headR = archetype === 'brawler' ? 0.228 : 0.214;
    const headOutlinePad = isCustomOutline2D ? 0.026 : 0.017;

    if (archetype === 'brawler') {
      // Solar Striker: true flat 2D martial-arts silhouette + headband + crest + dual flowing ribbons
      if (edgeMat2D) {
        const ho = new THREE.Mesh(new THREE.CircleGeometry(headR + headOutlinePad, 24), edgeMat2D);
        ho.position.set(0, 0.2, -0.0012); head.add(ho);
      }
      const hc = new THREE.Mesh(new THREE.CircleGeometry(headR, 28), flatMat2D);
      hc.position.set(0, 0.2, 0.0005); head.add(hc);
      const band = new THREE.Mesh(new THREE.PlaneGeometry(headR * 2.04, 0.068), new THREE.MeshBasicMaterial({ color: 0x18181b, side: THREE.DoubleSide }));
      band.position.set(0, 0.275, 0.0016); head.add(band);
      const bandTrim = new THREE.Mesh(new THREE.PlaneGeometry(headR * 1.98, 0.02), new THREE.MeshBasicMaterial({ color: 0xfef08a, side: THREE.DoubleSide }));
      bandTrim.position.set(0, 0.275, 0.0022); head.add(bandTrim);
      const crest = new THREE.Mesh(new THREE.CircleGeometry(0.036, 4), new THREE.MeshBasicMaterial({ color: 0xfef08a, side: THREE.DoubleSide }));
      crest.position.set(0.11, 0.275, 0.0028); head.add(crest);
      ribbonSystem = createArticulatedRibbonSystem(
        [
          { length: 0.34, width: 0.048, colorHex: 0x18181b, baseTilt: -0.16, spreadBias: 0.12, offsetY: 0.01, offsetZ: 0.012, waveFreq: 6.4 },
          { length: 0.25, width: 0.038, colorHex: 0xfacc15, baseTilt: 0.14, spreadBias: -0.1, offsetY: -0.018, offsetZ: -0.008, waveFreq: 7.1 },
        ],
        true,
        true,
        0xfacc15,
      );
      ribbonSystem.group.position.set(-headR * 0.94, 0.275, 0.0024);
      head.add(ribbonSystem.group);
    } else {
      if (edgeMat2D) {
        const ho = new THREE.Mesh(new THREE.CircleGeometry(headR + headOutlinePad, 24), edgeMat2D);
        ho.position.set(0, 0.2, -0.0012); head.add(ho);
      }
      const hc = new THREE.Mesh(new THREE.CircleGeometry(headR, 24), flatMat2D);
      hc.position.set(0, 0.2, 0.0005); head.add(hc);
    }

    if (archetype === 'yellow') {
      // Amber Forge: true flat 2D hard-hat dome + brim + utility belt
      const hatMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide });
      const hatOutline = new THREE.MeshBasicMaterial({ color: 0x18181b, side: THREE.DoubleSide });
      const domeShape = new THREE.Shape();
      domeShape.absarc(0, 0, headR * 1.08, 0, Math.PI, false);
      domeShape.closePath();
      const domeOutline = new THREE.Mesh(new THREE.ShapeGeometry(domeShape, 20), hatOutline);
      domeOutline.position.set(0, 0.24, 0.0012);
      domeOutline.scale.set(1.07, 1.07, 1);
      const dome = new THREE.Mesh(new THREE.ShapeGeometry(domeShape, 20), hatMat);
      dome.position.set(0, 0.24, 0.0018);
      const brim = new THREE.Mesh(new THREE.PlaneGeometry(headR * 2.54, 0.05), hatMat);
      brim.position.set(0.055, 0.248, 0.0024);
      const stripe = new THREE.Mesh(new THREE.PlaneGeometry(0.068, 0.16), new THREE.MeshBasicMaterial({ color: 0xfef08a, side: THREE.DoubleSide }));
      stripe.position.set(0.04, 0.34, 0.0028);
      head.add(domeOutline, dome, brim, stripe);

      const belt = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.072), new THREE.MeshBasicMaterial({ color: 0x18181b, side: THREE.DoubleSide }));
      belt.position.set(0, 0.08, 0.0015);
      const buckle = new THREE.Mesh(new THREE.PlaneGeometry(0.082, 0.064), new THREE.MeshBasicMaterial({ color: 0xfef08a, side: THREE.DoubleSide }));
      buckle.position.set(0.052, 0.08, 0.0022);
      torso.add(belt, buckle);
    } else if (isKuro) {
      // Kuro Duelist: flat 2D wide conical bamboo hat + crisp gold rim + waist sash & tail
      const kasaShape = new THREE.Shape();
      kasaShape.moveTo(-0.46, 0.26);
      kasaShape.quadraticCurveTo(0, 0.55, 0.46, 0.26);
      kasaShape.lineTo(0.38, 0.22);
      kasaShape.quadraticCurveTo(0, 0.35, -0.38, 0.22);
      kasaShape.closePath();
      const kasaRim = new THREE.Mesh(
        new THREE.ShapeGeometry(kasaShape, 18),
        new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide }),
      );
      kasaRim.position.set(0, 0.04, 0.0015);
      const kasaInner = new THREE.Mesh(
        new THREE.ShapeGeometry(kasaShape, 18),
        new THREE.MeshBasicMaterial({ color: 0x1e1b18, side: THREE.DoubleSide }),
      );
      kasaInner.scale.set(0.92, 0.88, 1);
      kasaInner.position.set(0, 0.055, 0.0022);
      const kasaFinial = new THREE.Mesh(
        new THREE.CircleGeometry(0.045, 12),
        new THREE.MeshBasicMaterial({ color: 0xfef08a, side: THREE.DoubleSide }),
      );
      kasaFinial.position.set(0, 0.47, 0.0028);
      head.add(kasaRim, kasaInner, kasaFinial);

      const sashBelt = new THREE.Mesh(
        new THREE.PlaneGeometry(0.20, 0.072),
        new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide }),
      );
      sashBelt.position.set(0, 0.08, 0.0018);
      const sashTrim = new THREE.Mesh(
        new THREE.PlaneGeometry(0.18, 0.022),
        new THREE.MeshBasicMaterial({ color: 0x18181b, side: THREE.DoubleSide }),
      );
      sashTrim.position.set(0, 0.08, 0.0024);
      torso.add(sashBelt, sashTrim);
      ribbonSystem = createArticulatedRibbonSystem(
        [
          { length: 0.36, width: 0.048, colorHex: 0xfef08a, baseTilt: 0.24, spreadBias: 0.14, offsetY: 0.012, offsetZ: 0.008, waveFreq: 6.4 },
          { length: 0.26, width: 0.038, colorHex: 0xeab308, baseTilt: 0.42, spreadBias: -0.14, offsetY: -0.02, offsetZ: -0.008, waveFreq: 7.2 },
        ],
        true,
        false,
        0xfacc15,
      );
      ribbonSystem.group.position.set(-0.08, 0.08, 0.0024);
      torso.add(ribbonSystem.group);
    } else if (isPyro) {
      // Blaze Striker: flat 2D fiery spiky crest + charred athletic sash
      const flameShape = new THREE.Shape();
      flameShape.moveTo(-0.16, 0.34);
      flameShape.lineTo(-0.22, 0.50);
      flameShape.lineTo(-0.06, 0.44);
      flameShape.lineTo(0.03, 0.58);
      flameShape.lineTo(0.11, 0.44);
      flameShape.lineTo(0.21, 0.49);
      flameShape.lineTo(0.15, 0.34);
      flameShape.closePath();
      const flameOuter = new THREE.Mesh(
        new THREE.ShapeGeometry(flameShape),
        new THREE.MeshBasicMaterial({ color: 0xfb923c, side: THREE.DoubleSide }),
      );
      flameOuter.position.set(-0.02, -0.01, 0.0018);
      const flameCore = new THREE.Mesh(
        new THREE.ShapeGeometry(flameShape),
        new THREE.MeshBasicMaterial({ color: 0xfef08a, side: THREE.DoubleSide }),
      );
      flameCore.scale.set(0.64, 0.64, 1);
      flameCore.position.set(-0.01, 0.14, 0.0025);
      head.add(flameOuter, flameCore);
      const emberBelt = new THREE.Mesh(new THREE.PlaneGeometry(0.20, 0.064), new THREE.MeshBasicMaterial({ color: 0x18181b, side: THREE.DoubleSide }));
      emberBelt.position.set(0, 0.12, 0.0018);
      const emberCore = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.024), new THREE.MeshBasicMaterial({ color: 0xfde047, side: THREE.DoubleSide }));
      emberCore.position.set(0, 0.12, 0.0025);
      torso.add(emberBelt, emberCore);
    } else if (isOptic) {
      // Vector Optic: true flat 2D tactical lime scanner visor + reticle + chest node
      const visor = new THREE.Mesh(new THREE.PlaneGeometry(headR * 2.02, 0.088), new THREE.MeshBasicMaterial({ color: 0x0f172a, side: THREE.DoubleSide }));
      visor.position.set(0.02, 0.23, 0.0016);
      const scanLens = new THREE.Mesh(new THREE.PlaneGeometry(headR * 1.46, 0.044), new THREE.MeshBasicMaterial({ color: 0xbef264, side: THREE.DoubleSide }));
      scanLens.position.set(0.08, 0.23, 0.0022);
      const reticleRing = new THREE.Mesh(new THREE.RingGeometry(0.042, 0.056, 16), new THREE.MeshBasicMaterial({ color: 0xd9f99d, side: THREE.DoubleSide }));
      reticleRing.position.set(0.13, 0.23, 0.0028);
      const earAntenna = new THREE.Mesh(new THREE.PlaneGeometry(0.03, 0.16), new THREE.MeshBasicMaterial({ color: 0xbef264, side: THREE.DoubleSide }));
      earAntenna.position.set(-0.14, 0.36, 0.0014);
      earAntenna.rotation.z = 0.24;
      head.add(visor, scanLens, reticleRing, earAntenna);

      const chestNode = new THREE.Mesh(new THREE.RingGeometry(0.034, 0.056, 4), new THREE.MeshBasicMaterial({ color: 0xd9f99d, side: THREE.DoubleSide }));
      chestNode.position.set(0, 0.38, 0.002);
      torso.add(chestNode);
    } else if (archetype === 'flitzer') {
      // Flitzer: true flat 2D aerodynamic speed-goggles + swept ear fins + lightning chest chevron
      const goggleFrame = new THREE.Mesh(new THREE.PlaneGeometry(headR * 1.92, 0.082), new THREE.MeshBasicMaterial({ color: 0x0f172a, side: THREE.DoubleSide }));
      goggleFrame.position.set(0.03, 0.235, 0.0016);
      const goggleLens = new THREE.Mesh(new THREE.PlaneGeometry(headR * 1.44, 0.042), new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide }));
      goggleLens.position.set(0.08, 0.235, 0.0022);
      const finShape = new THREE.Shape();
      finShape.moveTo(-0.16, 0.26);
      finShape.lineTo(-0.34, 0.37);
      finShape.lineTo(-0.22, 0.21);
      finShape.closePath();
      const speedFin = new THREE.Mesh(new THREE.ShapeGeometry(finShape), new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide }));
      speedFin.position.z = 0.0018;
      head.add(goggleFrame, goggleLens, speedFin);

      const chevron = new THREE.Shape();
      chevron.moveTo(-0.07, 0.36);
      chevron.lineTo(0.06, 0.44);
      chevron.lineTo(0.01, 0.35);
      chevron.lineTo(0.08, 0.26);
      chevron.lineTo(-0.06, 0.33);
      chevron.closePath();
      const chestBolt = new THREE.Mesh(new THREE.ShapeGeometry(chevron), new THREE.MeshBasicMaterial({ color: 0xe0f2fe, side: THREE.DoubleSide }));
      chestBolt.position.z = 0.0022;
      torso.add(chestBolt);
    } else if (archetype === 'schlaeger') {
      // Schlaeger: true flat 2D baseball batting cap + brim + jersey chest stripe
      const capMat = new THREE.MeshBasicMaterial({ color: 0x92400e, side: THREE.DoubleSide });
      const brimMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, side: THREE.DoubleSide });
      const capShape = new THREE.Shape();
      capShape.absarc(0, 0, headR * 1.05, 0, Math.PI, false);
      capShape.closePath();
      const capDome = new THREE.Mesh(new THREE.ShapeGeometry(capShape, 18), capMat);
      capDome.position.set(0, 0.24, 0.0016);
      const capBrim = new THREE.Mesh(new THREE.PlaneGeometry(headR * 1.4, 0.044), brimMat);
      capBrim.position.set(0.16, 0.245, 0.0022);
      const capStripe = new THREE.Mesh(new THREE.PlaneGeometry(0.058, 0.14), brimMat);
      capStripe.position.set(0.05, 0.34, 0.0024);
      head.add(capDome, capBrim, capStripe);

      const jerseyBand = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.056), brimMat);
      jerseyBand.position.set(0, 0.35, 0.0018);
      torso.add(jerseyBand);
    } else if (archetype === 'kugel_bauch') {
      // Kugel-Bauch: true flat 2D cartoon stickman with round belly + mawashi sash trim
      const bellyBorder = new THREE.Mesh(new THREE.CircleGeometry(0.25, 24), new THREE.MeshBasicMaterial({ color: 0x042f2e, side: THREE.DoubleSide }));
      bellyBorder.position.set(0.04, 0.27, 0.0014);
      const bellyCore = new THREE.Mesh(new THREE.CircleGeometry(0.23, 24), new THREE.MeshBasicMaterial({ color: 0x14b8a6, side: THREE.DoubleSide }));
      bellyCore.position.set(0.04, 0.27, 0.0022);
      const bellyShine = new THREE.Mesh(new THREE.CircleGeometry(0.06, 12), new THREE.MeshBasicMaterial({ color: 0x5eead4, side: THREE.DoubleSide }));
      bellyShine.position.set(0.12, 0.34, 0.0028);
      const bellySash = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.058), new THREE.MeshBasicMaterial({ color: 0x0f172a, side: THREE.DoubleSide }));
      bellySash.position.set(0.04, 0.12, 0.0034);
      const sashKnot = new THREE.Mesh(new THREE.CircleGeometry(0.042, 10), new THREE.MeshBasicMaterial({ color: 0x5eead4, side: THREE.DoubleSide }));
      sashKnot.position.set(0.14, 0.12, 0.0039);
      torso.add(bellyBorder, bellyCore, bellyShine, bellySash, sashKnot);
    } else if (isGravHalo) {
      // Gravitas: sleek 2D indigo stickman with twin rotating silver-indigo orbital rings + sash
      const sash = new THREE.Mesh(new THREE.PlaneGeometry(0.19, 0.066), new THREE.MeshBasicMaterial({ color: 0x818cf8, side: THREE.DoubleSide }));
      sash.position.set(0, 0.11, 0.0018);
      const sashCore = new THREE.Mesh(new THREE.CircleGeometry(0.036, 12), new THREE.MeshBasicMaterial({ color: 0xc7d2fe, side: THREE.DoubleSide }));
      sashCore.position.set(0.04, 0.11, 0.0024);
      torso.add(sash, sashCore);

      const thirdEye = new THREE.Mesh(new THREE.CircleGeometry(0.034, 4), new THREE.MeshBasicMaterial({ color: 0xc7d2fe, side: THREE.DoubleSide }));
      thirdEye.position.set(0.10, 0.25, 0.0022);
      head.add(thirdEye);

      gravityHaloGroup = new THREE.Group();
      gravityHaloGroup.position.set(0, 0.22, -0.0015);
      const orbitRingA = new THREE.Mesh(
        new THREE.RingGeometry(0.30, 0.335, 32),
        new THREE.MeshBasicMaterial({ color: 0x818cf8, side: THREE.DoubleSide, transparent: true, opacity: 0.85 }),
      );
      orbitRingA.scale.set(1.08, 0.42, 1);
      orbitRingA.rotation.z = 0.34;
      const orbitRingB = new THREE.Mesh(
        new THREE.RingGeometry(0.27, 0.30, 28),
        new THREE.MeshBasicMaterial({ color: 0xc7d2fe, side: THREE.DoubleSide, transparent: true, opacity: 0.72 }),
      );
      orbitRingB.scale.set(1.04, 0.38, 1);
      orbitRingB.rotation.z = -0.38;
      for (let oi = 0; oi < 2; oi++) {
        const sat = new THREE.Mesh(new THREE.CircleGeometry(0.038, 12), new THREE.MeshBasicMaterial({ color: oi === 0 ? 0xe0e7ff : 0x6366f1, side: THREE.DoubleSide }));
        sat.position.set(oi === 0 ? 0.33 : -0.33, oi === 0 ? 0.11 : -0.11, 0.002);
        gravityHaloGroup.add(sat);
      }
      gravityHaloGroup.add(orbitRingA, orbitRingB);
      head.add(gravityHaloGroup);
    }
  } else if (isVoxel) {
    // Voxel Red (Original 8-Bit Arcade Stickman): crisp sleek voxel proportions + short frost-cyan scarf
    torso.add(createVoxel3DStroke(TORSO_LEN, 0.092, coreMat3D, voxelTrimMat, false));
    const headCube = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.30, 0.30), coreMat3D);
    headCube.position.y = 0.19; headCube.castShadow = true; head.add(headCube);
    const headCrest = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.075, 0.24), voxelTrimMat);
    headCrest.position.set(-0.02, 0.37, 0); head.add(headCrest);
    const visorBand = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.085, 0.32), new THREE.MeshBasicMaterial({ color: 0x0f172a }));
    visorBand.position.set(0.135, 0.20, 0); head.add(visorBand);
    const pixelEye = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.048, 0.21), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
    pixelEye.position.set(0.165, 0.20, 0); head.add(pixelEye);
    const pixelScarf = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.082, 0.19), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    pixelScarf.position.set(0, 0.56, 0); torso.add(pixelScarf);
    ribbonSystem = createArticulatedRibbonSystem(
      [
        { length: 0.34, width: 0.056, colorHex: 0x38bdf8, baseTilt: -0.14, spreadBias: 0.12, offsetY: 0.01, offsetZ: 0.02, depth: 0.04, waveFreq: 6.2 },
        { length: 0.24, width: 0.044, colorHex: 0x7dd3fc, baseTilt: 0.22, spreadBias: -0.14, offsetY: -0.02, offsetZ: -0.02, depth: 0.035, waveFreq: 7.0 },
      ],
      false,
      false,
      0x38bdf8,
    );
    ribbonSystem.group.position.set(-0.09, 0.56, 0);
    torso.add(ribbonSystem.group);
  } else {
    // 3D Stickmen — sleek athletic silhouettes + crisp custom Fresnel rim lighting
    const tRad = isBoss ? 0.062 : isBot ? 0.056 : isFrostAxe ? 0.048 : isNeonGlow ? 0.042 : 0.041 * thick;
    torso.add(createSeamless3DStroke(TORSO_LEN, tRad, coreMat3D, glowMat3D, false));

    const headR = isBoss ? 0.215 : isBot ? 0.185 : isFrostAxe ? 0.19 : 0.185;

    if (isBot) {
      // Iron Titan: sleek athletic cyber-mech stickman with beveled visor helm, tapered chest armor & shoulder fins
      const headBox = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.27, 0.28), coreMat3D);
      headBox.position.y = 0.19; headBox.castShadow = true; head.add(headBox);
      const headTrim = new THREE.Mesh(
        new THREE.BoxGeometry(0.31, 0.048, 0.29),
        new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.24, metalness: 0.82 }),
      );
      headTrim.position.y = 0.31; head.add(headTrim);
      const visorGlass = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.11, 0.24), new THREE.MeshBasicMaterial({ color: 0x0f172a }));
      visorGlass.position.set(0.132, 0.19, 0); head.add(visorGlass);
      for (const ez of [-0.062, 0.062]) {
        const glow = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.05, 0.068), eyeBasic);
        glow.position.set(0.166, 0.19, ez); head.add(glow);
      }
      const coreBadge = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.016, 8, 16), new THREE.MeshBasicMaterial({ color: 0x38f6ff }));
      coreBadge.position.set(0.078, 0.38, 0); coreBadge.rotation.y = Math.PI * 0.5; torso.add(coreBadge);
      const chestPlate = new THREE.Mesh(
        new THREE.BoxGeometry(0.13, 0.21, 0.19),
        new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.26, metalness: 0.8 }),
      );
      chestPlate.position.set(-0.004, 0.38, 0); torso.add(chestPlate);
      for (const pz of [-0.135, 0.135]) {
        const pad = new THREE.Mesh(
          new THREE.BoxGeometry(0.13, 0.10, 0.11),
          new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.22, metalness: 0.82 }),
        );
        pad.position.set(0, 0.54, pz); pad.rotation.x = pz > 0 ? 0.24 : -0.24; torso.add(pad);
      }
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.15, 8), new THREE.MeshBasicMaterial({ color: 0x1d4ed8 }));
      ant.position.set(-0.04, 0.40, 0); head.add(ant);
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), new THREE.MeshBasicMaterial({ color: 0x38f6ff }));
      tip.position.set(-0.04, 0.48, 0); head.add(tip);
    } else if (isPrism) {
      // Prism Striker: sleek faceted crystal head + shoulder shards + orbiting prism nodes
      const crystalHead = new THREE.Mesh(new THREE.OctahedronGeometry(headR * 1.08, 0), coreMat3D);
      crystalHead.scale.set(0.94, 1.14, 0.94);
      crystalHead.position.y = 0.20; crystalHead.castShadow = true; head.add(crystalHead);
      if (glowMat3D) {
        const cGlow = new THREE.Mesh(new THREE.OctahedronGeometry(headR * 1.2, 0), glowMat3D);
        cGlow.scale.set(0.94, 1.14, 0.94);
        cGlow.position.y = 0.20; head.add(cGlow);
      }
      const visorSlit = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.044, 0.21), new THREE.MeshBasicMaterial({ color: 0xf5d0fe }));
      visorSlit.position.set(0.142, 0.20, 0); head.add(visorSlit);
      const chestDiamond = new THREE.Mesh(new THREE.OctahedronGeometry(0.072, 0), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
      chestDiamond.position.set(0.056, 0.39, 0); torso.add(chestDiamond);
      for (const pz of [-0.145, 0.145]) {
        const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.068, 0), new THREE.MeshBasicMaterial({ color: 0xe879f9 }));
        shard.scale.set(0.62, 1.32, 0.62);
        shard.position.set(-0.02, 0.56, pz);
        shard.rotation.x = pz > 0 ? 0.35 : -0.35;
        torso.add(shard);
      }
      hackerOrbit = new THREE.Group();
      hackerOrbit.position.set(-0.20, 0.48, 0);
      for (let i = 0; i < 3; i++) {
        const node = new THREE.Mesh(new THREE.OctahedronGeometry(0.046, 0), new THREE.MeshBasicMaterial({ color: 0xe879f9 }));
        const a = (i / 3) * Math.PI * 2;
        node.position.set(Math.cos(a) * 0.21, Math.sin(a) * 0.21, 0);
        hackerOrbit.add(node);
      }
      torso.add(hackerOrbit);
    } else if (isNinja) {
      // Kage Shinobi (3D Hooded Ninja): pointed hood cowl + glowing cyan eye slit + crossed chest strap + short headband tails
      const headCore = new THREE.Mesh(new THREE.SphereGeometry(headR, 20, 20), coreMat3D);
      headCore.position.y = 0.19; headCore.castShadow = true; head.add(headCore);
      const cowlCone = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.22, 6), coreMat3D);
      cowlCone.position.set(-0.13, 0.25, 0); cowlCone.rotation.z = 0.92; head.add(cowlCone);
      const maskBand = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.068, 0.24), new THREE.MeshBasicMaterial({ color: 0x020617 }));
      maskBand.position.set(0.13, 0.205, 0); head.add(maskBand);
      for (const ez of [-0.056, 0.056]) {
        const slit = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.03, 0.066), new THREE.MeshBasicMaterial({ color: 0x22d3ee }));
        slit.position.set(0.19, 0.207, ez); slit.rotation.x = ez > 0 ? -0.18 : 0.18; head.add(slit);
      }
      const headBand = new THREE.Mesh(new THREE.TorusGeometry(headR + 0.008, 0.018, 8, 20), new THREE.MeshBasicMaterial({ color: 0x22d3ee }));
      headBand.rotation.x = Math.PI * 0.5; headBand.position.y = 0.275; head.add(headBand);
      const chestStrap = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.48, 0.078), new THREE.MeshBasicMaterial({ color: 0x18181b }));
      chestStrap.position.set(0, 0.30, 0); chestStrap.rotation.z = -0.28; torso.add(chestStrap);
      ribbonSystem = createArticulatedRibbonSystem(
        [
          { length: 0.40, width: 0.044, colorHex: 0x22d3ee, baseTilt: -0.2, spreadBias: 0.14, offsetY: 0.012, offsetZ: 0.022, depth: 0.025, waveFreq: 6.5 },
          { length: 0.30, width: 0.036, colorHex: 0x0284c7, baseTilt: 0.18, spreadBias: -0.14, offsetY: -0.018, offsetZ: -0.022, depth: 0.025, waveFreq: 7.3 },
        ],
        false,
        true,
        0x22d3ee,
      );
      ribbonSystem.group.position.set(-headR * 0.94, 0.275, 0);
      head.add(ribbonSystem.group);
    } else if (isFrostAxe) {
      // Glacial Cleaver: sleek 3D indigo-ice warrior with angular glacial crown crest, glowing ice visor & frosted pauldrons
      const headCore = new THREE.Mesh(new THREE.SphereGeometry(headR, 20, 20), coreMat3D);
      headCore.position.y = 0.19; headCore.castShadow = true; head.add(headCore);
      const helmRim = new THREE.Mesh(
        new THREE.TorusGeometry(headR + 0.01, 0.02, 8, 20),
        new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.22, metalness: 0.8 }),
      );
      helmRim.rotation.x = Math.PI * 0.5; helmRim.position.y = 0.265; head.add(helmRim);
      for (const side of [-1, 1]) {
        const iceSpike = new THREE.Mesh(
          new THREE.ConeGeometry(0.036, 0.22, 4),
          new THREE.MeshBasicMaterial({ color: 0x7dd3fc }),
        );
        iceSpike.position.set(-0.04, 0.34, side * 0.12);
        iceSpike.rotation.z = 0.42;
        iceSpike.rotation.x = side * 0.38;
        head.add(iceSpike);
      }
      const frostVisor = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.046, 0.24), new THREE.MeshBasicMaterial({ color: 0xe0f2fe }));
      frostVisor.position.set(0.145, 0.20, 0); head.add(frostVisor);
      for (const pz of [-0.12, 0.12]) {
        const shardPad = new THREE.Mesh(
          new THREE.ConeGeometry(0.075, 0.16, 4),
          new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.4, roughness: 0.2, metalness: 0.6 }),
        );
        shardPad.position.set(0, 0.56, pz);
        shardPad.rotation.x = pz > 0 ? -0.52 : 0.52;
        torso.add(shardPad);
      }
    } else {
      // Standard smooth 3D head core + bespoke headgear per fighter
      const headCore = new THREE.Mesh(new THREE.SphereGeometry(headR, 22, 22), coreMat3D);
      headCore.position.y = 0.19; headCore.castShadow = true; head.add(headCore);
      if (glowMat3D) {
        const headGlow = new THREE.Mesh(new THREE.SphereGeometry(headR * 1.15, 18, 18), glowMat3D);
        headGlow.position.y = 0.19; head.add(headGlow);
      }

      if (isBoss) {
        // Omega Prime Titan Boss: Golden horned crown, glowing visor slit, sleek pauldrons, core reactor, war cloak
        const crownRing = new THREE.Mesh(new THREE.TorusGeometry(headR + 0.016, 0.024, 8, 20), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
        crownRing.rotation.x = Math.PI * 0.5; crownRing.position.y = 0.29; head.add(crownRing);
        for (const hz of [-0.13, 0.13]) {
          const horn = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.24, 6), new THREE.MeshBasicMaterial({ color: 0xfbbf24 }));
          horn.position.set(0.03, 0.40, hz); horn.rotation.z = -0.35; horn.rotation.x = hz > 0 ? 0.32 : -0.32; head.add(horn);
        }
        const visorSlit = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.052, 0.28), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
        visorSlit.position.set(0.155, 0.20, 0); head.add(visorSlit);

        const coreBadge = new THREE.Mesh(new THREE.OctahedronGeometry(0.082, 0), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
        coreBadge.position.set(0.065, 0.38, 0); torso.add(coreBadge);
        for (const pz of [-0.15, 0.15]) {
          const pauldron = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.21, 5), new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.24, metalness: 0.86 }));
          pauldron.position.set(0, 0.56, pz); pauldron.rotation.x = pz > 0 ? -0.45 : 0.45; torso.add(pauldron);
        }
        ribbonSystem = createArticulatedRibbonSystem(
          [
            { length: 0.62, width: 0.056, colorHex: 0x991b1b, baseTilt: 0.42, spreadBias: 0.12, offsetZ: -0.068, depth: 0.095, waveFreq: 4.8 },
            { length: 0.62, width: 0.056, colorHex: 0xdc2626, baseTilt: 0.36, spreadBias: -0.1, offsetZ: 0.068, depth: 0.095, waveFreq: 5.2 },
          ],
          false,
          false,
          0xfacc15,
        );
        ribbonSystem.group.position.set(-0.08, 0.54, 0);
        torso.add(ribbonSystem.group);
      } else if (isStorm) {
        // Volt Samurai: Cyber-Samurai Kabuto crescent helmet crest (Kuwagata) + electric scarf collar & crisp tails
        const kabutoBand = new THREE.Mesh(
          new THREE.TorusGeometry(headR + 0.012, 0.019, 8, 22),
          new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.25, metalness: 0.84 }),
        );
        kabutoBand.rotation.x = Math.PI * 0.5; kabutoBand.position.y = 0.265; head.add(kabutoBand);
        for (const side of [-1, 1]) {
          const horn = new THREE.Mesh(
            new THREE.ConeGeometry(0.028, 0.23, 4),
            new THREE.MeshBasicMaterial({ color: 0xfacc15 }),
          );
          horn.position.set(0.13, 0.35, side * 0.085);
          horn.rotation.z = -0.45;
          horn.rotation.x = side * 0.55;
          head.add(horn);
        }
        const crestGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.04, 0), new THREE.MeshBasicMaterial({ color: 0x38f6ff }));
        crestGem.position.set(0.17, 0.28, 0); head.add(crestGem);

        const sparkCollar = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.02, 6, 16), new THREE.MeshBasicMaterial({ color: 0x38f6ff }));
        sparkCollar.rotation.x = Math.PI * 0.44; sparkCollar.position.set(0, 0.56, 0); torso.add(sparkCollar);
        ribbonSystem = createArticulatedRibbonSystem(
          [
            { length: 0.42, width: 0.046, colorHex: 0x38f6ff, baseTilt: -0.18, spreadBias: 0.14, offsetY: 0.012, offsetZ: 0.024, depth: 0.04, waveFreq: 6.4 },
            { length: 0.32, width: 0.036, colorHex: 0x0ea5e9, baseTilt: 0.2, spreadBias: -0.14, offsetY: -0.016, offsetZ: -0.024, depth: 0.036, waveFreq: 7.2 },
          ],
          false,
          false,
          0x38f6ff,
        );
        ribbonSystem.group.position.set(-0.085, 0.55, 0);
        torso.add(ribbonSystem.group);
      } else if (isSun) {
        // Cloud Sage: Golden circlet + twin phoenix-feather plumes + floating amber prayer-bead necklace
        const circlet = new THREE.Mesh(new THREE.TorusGeometry(headR + 0.008, 0.02, 8, 24), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
        circlet.rotation.x = Math.PI * 0.5; circlet.position.y = 0.27; head.add(circlet);

        const beadMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
        for (let bi = 0; bi < 8; bi++) {
          const a = (bi / 8) * Math.PI * 2;
          const bead = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), beadMat);
          bead.position.set(Math.cos(a) * 0.11, 0.50 - Math.cos(a) * 0.028, Math.sin(a) * 0.11);
          torso.add(bead);
        }

        ribbonSystem = createArticulatedRibbonSystem(
          [
            { length: 0.44, width: 0.034, colorHex: 0xef4444, baseTilt: -0.46, spreadBias: 0.14, offsetY: 0.04, offsetZ: -0.04, depth: 0.016, waveFreq: 5.5 },
            { length: 0.40, width: 0.034, colorHex: 0xf97316, baseTilt: -0.34, spreadBias: -0.12, offsetY: 0.03, offsetZ: 0.04, depth: 0.016, waveFreq: 6.1 },
          ],
          false,
          true,
          0xfef08a,
        );
        ribbonSystem.group.position.set(-0.13, 0.30, 0);
        head.add(ribbonSystem.group);
      } else if (archetype === 'boxhandschuh') {
        // Boxmeister: boxing headband + championship waist sash
        const boxBand = new THREE.Mesh(new THREE.TorusGeometry(headR + 0.008, 0.018, 8, 22), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
        boxBand.rotation.x = Math.PI * 0.5;
        boxBand.position.y = 0.27;
        head.add(boxBand);
        const champBelt = new THREE.Mesh(
          new THREE.CylinderGeometry(0.068, 0.068, 0.09, 12),
          new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.35, metalness: 0.35 }),
        );
        champBelt.position.y = 0.07;
        const beltBuckle = new THREE.Mesh(
          new THREE.BoxGeometry(0.05, 0.075, 0.09),
          new THREE.MeshBasicMaterial({ color: 0xfacc15 }),
        );
        beltBuckle.position.set(0.055, 0.07, 0);
        torso.add(champBelt, beltBuckle);
        // Subtle boxing shorts trim & chest tape detail
        const shortStripe = new THREE.Mesh(
          new THREE.CylinderGeometry(0.072, 0.072, 0.025, 12),
          new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.6, metalness: 0.1 }),
        );
        shortStripe.position.y = 0.02;
        torso.add(shortStripe);
      } else if (isClockHead) {
        // Uhrwerk: Antique Brass 3D Pocket-Watch Head with moving Hour, Minute & Second hands!
        // Remove the default sphere headCore so the Pocket Watch IS the head cleanly
        head.clear();
        const brassMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.34, metalness: 0.78, envMapIntensity: 0.45 });
        const goldRimMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.30, metalness: 0.82, envMapIntensity: 0.5 });
        const ivoryDialMat = new THREE.MeshStandardMaterial({ color: 0xf5efe0, roughness: 0.88, metalness: 0.0, envMapIntensity: 0.14 });
        const inkHandMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55, metalness: 0.25 });
        const secHandMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.48, metalness: 0.2 });

        const watchR = 0.225;
        const caseMesh = new THREE.Mesh(new THREE.CylinderGeometry(watchR, watchR, 0.095, 28), brassMat);
        caseMesh.rotation.x = Math.PI * 0.5;
        caseMesh.position.y = 0.21;
        caseMesh.castShadow = true;
        head.add(caseMesh);

        // Top winding stem, fluted crown & pocket-watch chain bow ring
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.032, 0.075, 12), goldRimMat);
        stem.position.set(0, 0.21 + watchR + 0.026, 0);
        const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.038, 12), brassMat);
        crown.position.set(0, 0.21 + watchR + 0.068, 0);
        const bowRing = new THREE.Mesh(new THREE.TorusGeometry(0.066, 0.013, 8, 18), goldRimMat);
        bowRing.position.set(0, 0.21 + watchR + 0.092, 0);
        head.add(stem, crown, bowRing);

        // Build crisp clock faces + moving hands on BOTH +Z and -Z so the dial is always readable facing right OR left
        for (const zSign of [1, -1] as const) {
          const faceGroup = new THREE.Group();
          faceGroup.position.set(0, 0.21, zSign * 0.049);
          if (zSign === -1) faceGroup.rotation.y = Math.PI;

          const bezel = new THREE.Mesh(new THREE.TorusGeometry(watchR - 0.008, 0.022, 10, 28), goldRimMat);
          faceGroup.add(bezel);

          const dial = new THREE.Mesh(new THREE.CircleGeometry(watchR - 0.018, 28), ivoryDialMat);
          dial.position.z = 0.002;
          faceGroup.add(dial);

          // 12 crisp hour markers (12, 3, 6, 9 slightly thicker)
          for (let h = 0; h < 12; h++) {
            const ang = (h / 12) * Math.PI * 2;
            const isMajor = h % 3 === 0;
            const tick = new THREE.Mesh(
              new THREE.BoxGeometry(isMajor ? 0.016 : 0.009, isMajor ? 0.040 : 0.024, 0.006),
              inkHandMat,
            );
            const rTick = watchR - 0.046;
            tick.position.set(Math.sin(ang) * rTick, Math.cos(ang) * rTick, 0.006);
            tick.rotation.z = -ang;
            faceGroup.add(tick);
          }

          // Animated Hour Hand
          const hPivot = new THREE.Group();
          hPivot.position.z = 0.012;
          const hBar = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.105, 0.008), inkHandMat);
          hBar.position.y = 0.044;
          hPivot.add(hBar);
          faceGroup.add(hPivot);
          clockHourHands.push(hPivot);

          // Animated Minute Hand
          const mPivot = new THREE.Group();
          mPivot.position.z = 0.018;
          const mBar = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.152, 0.008), inkHandMat);
          mBar.position.y = 0.066;
          mPivot.add(mBar);
          faceGroup.add(mPivot);
          clockMinuteHands.push(mPivot);

          // Animated Crimson Second Hand
          const sPivot = new THREE.Group();
          sPivot.position.z = 0.023;
          const sBar = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.172, 0.006), secHandMat);
          sBar.position.y = 0.062;
          sPivot.add(sBar);
          faceGroup.add(sPivot);
          clockSecondHands.push(sPivot);

          const centerPin = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.016, 10), goldRimMat);
          centerPin.rotation.x = Math.PI * 0.5;
          centerPin.position.z = 0.025;
          faceGroup.add(centerPin);

          head.add(faceGroup);
        }

        // Gentleman waistcoat lapels, brass pocket-chain & flowing cravat ribbon
        const collar = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.018, 8, 16), ivoryDialMat);
        collar.rotation.x = Math.PI * 0.45;
        collar.position.set(0, 0.56, 0);
        const vestPlate = new THREE.Mesh(
          new THREE.BoxGeometry(0.10, 0.30, 0.11),
          new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.78, metalness: 0.08 }),
        );
        vestPlate.position.set(0.01, 0.34, 0);
        const watchChain = new THREE.Mesh(new THREE.TorusGeometry(0.064, 0.009, 6, 14, Math.PI), goldRimMat);
        watchChain.position.set(0.06, 0.25, 0);
        watchChain.rotation.y = Math.PI * 0.5;
        watchChain.rotation.z = Math.PI;
        torso.add(collar, vestPlate, watchChain);

        ribbonSystem = createArticulatedRibbonSystem(
          [
            { length: 0.46, width: 0.048, colorHex: 0xb45309, baseTilt: 0.36, spreadBias: 0.12, offsetY: 0.0, offsetZ: 0.026, depth: 0.026, waveFreq: 5.4 },
            { length: 0.38, width: 0.038, colorHex: 0x334155, baseTilt: 0.48, spreadBias: -0.10, offsetY: -0.02, offsetZ: -0.026, depth: 0.024, waveFreq: 6.2 },
          ],
          false,
          false,
          0xd97706,
        );
        ribbonSystem.group.position.set(-0.075, 0.52, 0);
        torso.add(ribbonSystem.group);
      } else if (isPirate) {
        // Korsar: Matte dark pirate tricorn hat (strictly non-glowing cloth!) + brass compass sash
        const hatClothMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.94, metalness: 0.0, envMapIntensity: 0.12 });
        const trimGoldMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.42, metalness: 0.65, envMapIntensity: 0.35 });
        const plumeMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.88, metalness: 0.0, envMapIntensity: 0.12 });

        const hatCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.195, 0.15, 14), hatClothMat);
        hatCrown.position.set(-0.01, 0.34, 0);
        const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.33, 0.036, 3), hatClothMat);
        hatBrim.position.set(0.02, 0.285, 0);
        hatBrim.rotation.y = Math.PI * 0.5;
        const hatBand = new THREE.Mesh(new THREE.TorusGeometry(0.178, 0.018, 6, 18), trimGoldMat);
        hatBand.rotation.x = Math.PI * 0.5;
        hatBand.position.set(-0.01, 0.305, 0);
        const feather = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.26, 6), plumeMat);
        feather.position.set(-0.14, 0.44, 0.09);
        feather.rotation.z = 0.62;
        head.add(hatCrown, hatBrim, hatBand, feather);

        const bandanaMat = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.92, metalness: 0.0, envMapIntensity: 0.12 });
        const pirateSash = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.074, 0.11, 12), bandanaMat);
        pirateSash.position.set(0, 0.12, 0);
        const compassBuckle = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.03, 12), trimGoldMat);
        compassBuckle.rotation.z = Math.PI * 0.5;
        compassBuckle.position.set(0.068, 0.12, 0);
        const coatShoulderL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.06, 0.11), trimGoldMat);
        coatShoulderL.position.set(0, 0.56, -0.11);
        const coatShoulderR = coatShoulderL.clone();
        coatShoulderR.position.z = 0.11;
        torso.add(pirateSash, compassBuckle, coatShoulderL, coatShoulderR);
      } else if (isWhipHunter) {
        // Peitschen-Jäger: Matte hunter cowl + glowing violet tactical visor + banded scarf
        const cowlMat = new THREE.MeshStandardMaterial({ color: 0x2e1065, roughness: 0.88, metalness: 0.05, envMapIntensity: 0.18 });
        const hoodPeak = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.28, 7), cowlMat);
        hoodPeak.position.set(-0.11, 0.28, 0);
        hoodPeak.rotation.z = 0.78;
        const hunterVisor = new THREE.Mesh(
          new THREE.BoxGeometry(0.12, 0.042, 0.24),
          new THREE.MeshStandardMaterial({ color: 0xc4b5fd, emissive: 0x7c3aed, emissiveIntensity: 0.45, roughness: 0.25 }),
        );
        hunterVisor.position.set(0.145, 0.20, 0);
        const collarRing = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.026, 8, 18), cowlMat);
        collarRing.rotation.x = Math.PI * 0.48;
        collarRing.position.set(0, 0.56, 0);
        head.add(hoodPeak, hunterVisor);
        torso.add(collarRing);

        const chestHarness = new THREE.Mesh(
          new THREE.BoxGeometry(0.085, 0.42, 0.095),
          new THREE.MeshStandardMaterial({ color: 0x1e1b4b, roughness: 0.8, metalness: 0.15 }),
        );
        chestHarness.position.set(0, 0.32, 0);
        chestHarness.rotation.z = 0.26;
        torso.add(chestHarness);

        ribbonSystem = createArticulatedRibbonSystem(
          [
            { length: 0.42, width: 0.046, colorHex: 0x6d28d9, baseTilt: -0.18, spreadBias: 0.14, offsetY: 0.01, offsetZ: 0.022, depth: 0.024, waveFreq: 6.6 },
            { length: 0.30, width: 0.036, colorHex: 0xa78bfa, baseTilt: 0.20, spreadBias: -0.12, offsetY: -0.018, offsetZ: -0.022, depth: 0.022, waveFreq: 7.4 },
          ],
          false,
          false,
          0xa78bfa,
        );
        ribbonSystem.group.position.set(-0.085, 0.55, 0);
        torso.add(ribbonSystem.group);
      }
    }
  }

  // Slender athletic stickman proportions with crisp silhouette clarity
  const armW = isThinWire ? 0.036 * thick : isSketchFrame ? 0.078 : archetype === 'brawler' ? 0.054 * thick : isClassic2D ? 0.056 * thick : isVoxel ? 0.076 : isBot || isBoss ? 0.050 : 0.036 * thick;
  const legW = isThinWire ? 0.040 * thick : isSketchFrame ? 0.086 : archetype === 'brawler' ? 0.060 * thick : isClassic2D ? 0.062 * thick : isVoxel ? 0.082 : isBot || isBoss ? 0.056 : 0.040 * thick;
  const makeLimb = (len: number, rad: number) =>
    is2D
      ? createSeamless2DStroke(len, rad, flatMat2D, edgeMat2D, true, isSketchFrame ? 1.16 : classicEdgeScale)
      : isVoxel
        ? createVoxel3DStroke(len, rad, coreMat3D, voxelTrimMat, true)
        : createSeamless3DStroke(len, rad, coreMat3D, glowMat3D, true);

  const armUpperLen = isSketchFrame ? 0.31 : ARM_UP;
  const armLowerLen = isSketchFrame ? 0.30 : ARM_LOW;

  const leftShoulder = new THREE.Group();
  leftShoulder.position.set(isSketchFrame ? -0.175 : 0, isSketchFrame ? 0.445 : 0.56, is2D ? -0.009 : -0.042);
  torso.add(leftShoulder); leftShoulder.add(makeLimb(armUpperLen, armW));
  const leftElbow = new THREE.Group(); leftElbow.position.set(0, -armUpperLen, 0);
  leftShoulder.add(leftElbow); leftElbow.add(makeLimb(armLowerLen, armW * (isSketchFrame ? 0.96 : 0.96)));

  const rightShoulder = new THREE.Group();
  rightShoulder.position.set(isSketchFrame ? 0.175 : 0, isSketchFrame ? 0.445 : 0.56, is2D ? 0.012 : 0.042);
  torso.add(rightShoulder); rightShoulder.add(makeLimb(armUpperLen, armW));
  const rightElbow = new THREE.Group(); rightElbow.position.set(0, -armUpperLen, 0);
  rightShoulder.add(rightElbow); rightElbow.add(makeLimb(armLowerLen, armW * (isSketchFrame ? 0.96 : 0.96)));

  const leftHip = new THREE.Group();
  leftHip.position.set(isSketchFrame ? -0.092 : 0, isSketchFrame ? -0.01 : 0, is2D ? -0.004 : -0.032);
  pelvis.add(leftHip); leftHip.add(makeLimb(LEG_UP, legW));
  const leftKnee = new THREE.Group(); leftKnee.position.set(0, -LEG_UP, 0);
  leftHip.add(leftKnee); leftKnee.add(makeLimb(LEG_LOW, legW * (isSketchFrame ? 1.0 : 0.96)));

  const rightHip = new THREE.Group();
  rightHip.position.set(isSketchFrame ? 0.092 : 0, isSketchFrame ? -0.01 : 0, is2D ? 0.008 : 0.032);
  pelvis.add(rightHip); rightHip.add(makeLimb(LEG_UP, legW));
  const rightKnee = new THREE.Group(); rightKnee.position.set(0, -LEG_UP, 0);
  rightHip.add(rightKnee); rightKnee.add(makeLimb(LEG_LOW, legW * (isSketchFrame ? 1.0 : 0.96)));

  // Articulated stickman feet (clean heel-to-toe sole unified with ankle)
  const footToeLen = isThinWire ? 0.128 : isSketchFrame ? 0.148 : isVoxel ? 0.14 : 0.132;
  const footHeelLen = isThinWire ? 0.026 : isSketchFrame ? 0.036 : isVoxel ? 0.04 : 0.032;
  const footWidth = legW * (isThinWire ? 1.02 : isSketchFrame ? 0.92 : 0.95);

  const makeFoot = () =>
    is2D
      ? createStickmanFoot2D(flatMat2D, edgeMat2D, footToeLen, footHeelLen, footWidth, isSketchFrame ? 1.18 : classicEdgeScale)
      : isVoxel
        ? createVoxelFoot3D(coreMat3D, voxelTrimMat, footToeLen, footHeelLen, footWidth)
        : createStickmanFoot3D(coreMat3D, glowMat3D, footToeLen, footHeelLen, footWidth * 0.52);

  const leftAnkle = new THREE.Group();
  leftAnkle.position.set(0, -LEG_LOW, is2D ? -0.0004 : 0);
  leftKnee.add(leftAnkle);
  leftAnkle.add(makeFoot());

  const rightAnkle = new THREE.Group();
  rightAnkle.position.set(0, -LEG_LOW, is2D ? 0.0004 : 0);
  rightKnee.add(rightAnkle);
  rightAnkle.add(makeFoot());

  // Distinct hand/foot/joint silhouette accents so every stickman reads uniquely in motion
  if (archetype === 'brawler') {
    // Solar Striker: taped martial-arts solar wrist wraps
    const wristMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, side: THREE.DoubleSide });
    const tapeMat = new THREE.MeshBasicMaterial({ color: 0x18181b, side: THREE.DoubleSide });
    for (const elbow of [leftElbow, rightElbow]) {
      const wrap = new THREE.Mesh(new THREE.PlaneGeometry(0.095, 0.088), tapeMat);
      wrap.position.set(0, -armLowerLen + 0.06, 0.0014);
      const cuff = new THREE.Mesh(new THREE.PlaneGeometry(0.098, 0.028), wristMat);
      cuff.position.set(0, -armLowerLen + 0.092, 0.0020);
      elbow.add(wrap, cuff);
    }
  } else if (isVoxel) {
    // 8-Bit blocky pixel frost-cyan gauntlets & pixel boots
    const pxWrap = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    for (const elbow of [leftElbow, rightElbow]) {
      const cuff = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.11), pxWrap);
      cuff.position.set(0, -armLowerLen + 0.04, 0); elbow.add(cuff);
    }
    for (const knee of [leftKnee, rightKnee]) {
      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, 0.12), pxWrap);
      boot.position.set(0.03, -LEG_LOW + 0.05, 0); knee.add(boot);
    }
  } else if (isLancer) {
    // Crisp bright orange circular joint markers at major articulations (tight flat Z)
    const pivotDotMat = new THREE.MeshBasicMaterial({ color: 0xf97316, side: THREE.DoubleSide });
    const pivotCenterMat = new THREE.MeshBasicMaterial({ color: 0x14b8a6, side: THREE.DoubleSide });
    const addPivotDot = (parent: THREE.Group, y: number, z: number, main = false) => {
      const dot = new THREE.Mesh(new THREE.CircleGeometry(main ? 0.042 : 0.032, 12), main ? pivotCenterMat : pivotDotMat);
      dot.position.set(0, y, z);
      parent.add(dot);
    };
    addPivotDot(pelvis, 0, 0.0024, true);
    addPivotDot(torso, 0.56, 0.0024);
    addPivotDot(leftElbow, 0, 0.0016);
    addPivotDot(rightElbow, 0, 0.0016);
    addPivotDot(leftKnee, 0, 0.0016);
    addPivotDot(rightKnee, 0, 0.0016);
  } else if (isOptic) {
    // Lime tactical scanner wrist cuffs
    const cuffMat = new THREE.MeshBasicMaterial({ color: 0xbef264, side: THREE.DoubleSide });
    for (const elbow of [leftElbow, rightElbow]) {
      const cuff = new THREE.Mesh(new THREE.PlaneGeometry(0.10, 0.044), cuffMat);
      cuff.position.set(0, -armLowerLen + 0.075, 0.0018);
      elbow.add(cuff);
    }
  } else if (isBot || isBoss) {
    // Sleek armored gauntlets & tapered greaves
    const armorMat = new THREE.MeshStandardMaterial({
      color: isBoss ? 0x18181b : 0x334155,
      roughness: 0.26,
      metalness: 0.84,
    });
    const trimMat = new THREE.MeshBasicMaterial({ color: isBoss ? 0xfacc15 : 0x38bdf8 });
    for (const elbow of [leftElbow, rightElbow]) {
      const gaunt = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.15, 0.09), armorMat);
      gaunt.position.set(0, -armLowerLen + 0.07, 0);
      const ring = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.028, 0.10), trimMat);
      ring.position.set(0, -armLowerLen + 0.13, 0);
      elbow.add(gaunt, ring);
    }
    for (const knee of [leftKnee, rightKnee]) {
      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.11, 0.10), armorMat);
      boot.position.set(0.03, -LEG_LOW + 0.05, 0);
      knee.add(boot);
    }
  } else if (isPrism) {
    // Diamond crystal gauntlets & crystal shin blades
    const crystalMat = new THREE.MeshBasicMaterial({ color: 0xe879f9 });
    for (const elbow of [leftElbow, rightElbow]) {
      const knuckle = new THREE.Mesh(new THREE.OctahedronGeometry(0.068, 0), crystalMat);
      knuckle.position.set(0, -armLowerLen, 0); elbow.add(knuckle);
    }
    for (const knee of [leftKnee, rightKnee]) {
      const shin = new THREE.Mesh(new THREE.OctahedronGeometry(0.05, 0), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
      shin.scale.set(0.68, 1.45, 0.68);
      shin.position.set(0.02, -LEG_LOW + 0.15, 0); knee.add(shin);
    }
  } else if (isStorm || isSun || isNinja || isFrostAxe) {
    const bandMat = new THREE.MeshBasicMaterial({ color: outlineColor });
    const bandGeo = new THREE.TorusGeometry(0.04, 0.013, 6, 12);
    bandGeo.rotateX(Math.PI * 0.5);
    for (const parent of [leftElbow, rightElbow]) {
      const b = new THREE.Mesh(bandGeo, bandMat); b.position.y = -armLowerLen + 0.05; parent.add(b);
    }
    for (const parent of [leftKnee, rightKnee]) {
      const b = new THREE.Mesh(bandGeo, bandMat); b.position.y = -LEG_LOW + 0.06; parent.add(b);
    }
  } else if (archetype === 'boxhandschuh') {
    // Heavy red boxing gloves with matte white cuffs on both hands
    const gloveMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.48, metalness: 0.06, envMapIntensity: 0.24 });
    const cuffMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.86, metalness: 0.0, envMapIntensity: 0.14 });
    for (const elbow of [leftElbow, rightElbow]) {
      const glove = new THREE.Mesh(new THREE.SphereGeometry(0.088, 14, 14), gloveMat);
      glove.position.set(0, -armLowerLen - 0.02, 0);
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.05, 12), cuffMat);
      cuff.position.set(0, -armLowerLen + 0.03, 0);
      elbow.add(glove, cuff);
    }
  } else if (isClockHead || isPirate || isWhipHunter) {
    // Brushed brass/iron wrist cuffs & boot trim for the 3 new 3D fighters
    const cuffMat = new THREE.MeshStandardMaterial({
      color: isClockHead ? 0xd97706 : isPirate ? 0x78350f : 0x6d28d9,
      roughness: isPirate ? 0.85 : 0.36,
      metalness: isPirate ? 0.1 : 0.72,
    });
    const cuffGeo = new THREE.CylinderGeometry(0.044, 0.044, 0.065, 10);
    for (const elbow of [leftElbow, rightElbow]) {
      const c = new THREE.Mesh(cuffGeo, cuffMat);
      c.position.y = -armLowerLen + 0.055;
      elbow.add(c);
    }
    for (const knee of [leftKnee, rightKnee]) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.046, 0.09, 10), cuffMat);
      b.position.y = -LEG_LOW + 0.07;
      knee.add(b);
    }
  }

  const auraBolts = isStorm || isBot || isBoss ? createAuraLightning() : null;
  if (auraBolts) {
    if (isBot) (auraBolts.material as THREE.LineBasicMaterial).color.setHex(0xfef08a);
    else if (isBoss) (auraBolts.material as THREE.LineBasicMaterial).color.setHex(0xef4444);
    bodyScaleGroup.add(auraBolts);
  }

  const flightRing = new THREE.Mesh(
    new THREE.RingGeometry(0.28, 0.42, 24),
    new THREE.MeshBasicMaterial({ color: outlineColor, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
  );
  flightRing.rotation.x = -Math.PI * 0.5;
  flightRing.position.set(0, 0.055, 0);
  flightRing.visible = false;
  root.add(flightRing);

  const hasBow = hasFighterAbility(meta, 'energy_bow');
  const hasRage = hasFighterAbility(meta, 'berserker_rage');
  const bowHex = 0x38bdf8;
  let bowGroup: THREE.Group | null = null;
  let bowStringAttr: THREE.BufferAttribute | null = null;
  let bowNockedArrow: THREE.Group | null = null;

  if (hasBow) {
    bowGroup = new THREE.Group();
    bowGroup.position.set(0, -armLowerLen + 0.02, is2D ? 0.0028 : 0.02);
    const bowMat = new THREE.MeshBasicMaterial({ color: bowHex, transparent: true, opacity: 0.96, side: THREE.DoubleSide });
    const bowCoreMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, side: THREE.DoubleSide });

    if (is2D) {
      const bowArc2D = new THREE.Mesh(new THREE.RingGeometry(0.395, 0.445, 22, 1, -Math.PI * 0.96, Math.PI * 0.92), bowMat);
      bowArc2D.position.set(0, 0.34, 0);
      const bowInner2D = new THREE.Mesh(new THREE.RingGeometry(0.41, 0.43, 18, 1, -Math.PI * 0.94, Math.PI * 0.88), bowCoreMat);
      bowInner2D.position.set(0, 0.34, 0.0008);
      bowGroup.add(bowArc2D, bowInner2D);
    } else {
      const bowArc = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.024, 8, 22, Math.PI * 0.92), bowMat);
      bowArc.rotation.z = -Math.PI * 0.96;
      bowArc.position.set(0, 0.34, 0);
      const bowInnerArc = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.011, 6, 18, Math.PI * 0.88), bowCoreMat);
      bowInnerArc.rotation.z = -Math.PI * 0.94;
      bowInnerArc.position.set(0, 0.34, 0.008);
      bowGroup.add(bowArc, bowInnerArc);
    }

    const strGeo = new THREE.BufferGeometry();
    strGeo.setAttribute(
      'position',
      new THREE.Float32BufferAttribute([0.415, 0.29, 0.001, 0, 0.29, 0.001, -0.415, 0.29, 0.001], 3),
    );
    bowStringAttr = strGeo.getAttribute('position') as THREE.BufferAttribute;
    const bowString = new THREE.Line(strGeo, new THREE.LineBasicMaterial({ color: 0xe0f2fe }));
    bowGroup.add(bowString);

    bowNockedArrow = new THREE.Group();
    if (is2D) {
      const shaft2D = new THREE.Mesh(new THREE.PlaneGeometry(0.032, 0.84), bowCoreMat);
      shaft2D.position.set(0, -0.36, 0.0014);
      const tipShape = new THREE.Shape();
      tipShape.moveTo(-0.048, -0.76);
      tipShape.lineTo(0.048, -0.76);
      tipShape.lineTo(0, -0.92);
      tipShape.closePath();
      const tip2D = new THREE.Mesh(new THREE.ShapeGeometry(tipShape), bowMat);
      tip2D.position.z = 0.0018;
      bowNockedArrow.add(shaft2D, tip2D);
    } else {
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.86, 8), bowCoreMat);
      shaft.position.y = -0.36;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.14, 6), bowMat);
      tip.rotation.z = Math.PI;
      tip.position.y = -0.84;
      bowNockedArrow.add(shaft, tip);
    }
    bowGroup.add(bowNockedArrow);

    bowGroup.visible = false;
    leftElbow.add(bowGroup);
  }

  // Dedicated animated wrist pivots at hand sockets so weapons orient cleanly
  const handY = -armLowerLen + 0.02;
  const rightWrist = new THREE.Group();
  rightWrist.position.set(0, handY, is2D ? 0.0018 : 0.022);
  rightElbow.add(rightWrist);

  const leftWrist = new THREE.Group();
  leftWrist.position.set(0, handY, is2D ? -0.0006 : -0.013);
  leftElbow.add(leftWrist);

  // Articulated stickman hands / fists (clean stick circle fists in 2D, low-poly fists in 3D)
  const handRadius = armW * (isSketchFrame ? 0.95 : 0.96);
  const makeHand = () =>
    is2D
      ? createStickmanHand2D(flatMat2D, edgeMat2D, handRadius, isSketchFrame ? 1.18 : classicEdgeScale)
      : isVoxel
        ? createVoxelHand3D(coreMat3D, voxelTrimMat, handRadius * 1.5)
        : createStickmanHand3D(coreMat3D, glowMat3D, handRadius * 0.88);

  rightWrist.add(makeHand());
  leftWrist.add(makeHand());

  if (isPyro) {
    // Blazing ember fists attached directly to wrists so they follow wrist snap rotations
    const emberMat = new THREE.MeshBasicMaterial({ color: 0xfb923c, side: THREE.DoubleSide });
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, side: THREE.DoubleSide });
    for (const wrist of [leftWrist, rightWrist]) {
      const fist = new THREE.Mesh(new THREE.CircleGeometry(0.066, 12), emberMat);
      fist.position.set(0, -0.004, 0.0014);
      const spark = new THREE.Mesh(new THREE.CircleGeometry(0.035, 8), coreMat);
      spark.position.set(0, -0.004, 0.0022);
      wrist.add(fist, spark);
    }
  }

  // Sculpted Weapons (pure flat 2D layered vector geometry for 2D fighters; sculptural 3D for 3D fighters)
  let mainWeaponGroup: THREE.Group | null = null;
  let offWeaponGroup: THREE.Group | null = null;

  if (meta.weapon === 'brush_bow') {
    mainWeaponGroup = new THREE.Group();
    if (is2D) {
      const pommel = new THREE.Mesh(new THREE.CircleGeometry(0.026, 10), new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide }));
      pommel.position.set(0, 0.16, 0.001);
      const handleShape = new THREE.Shape();
      handleShape.moveTo(-0.022, 0.15);
      handleShape.lineTo(0.022, 0.15);
      handleShape.lineTo(0.028, -0.39);
      handleShape.lineTo(-0.028, -0.39);
      handleShape.closePath();
      const handle = new THREE.Mesh(new THREE.ShapeGeometry(handleShape), new THREE.MeshBasicMaterial({ color: 0x1e293b, side: THREE.DoubleSide }));
      const goldBand = new THREE.Mesh(new THREE.PlaneGeometry(0.064, 0.088), new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide }));
      goldBand.position.set(0, -0.40, 0.0012);
      const ferrule = new THREE.Mesh(new THREE.PlaneGeometry(0.060, 0.068), new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide }));
      ferrule.position.set(0, -0.47, 0.0014);
      const bristleShape = new THREE.Shape();
      bristleShape.moveTo(-0.048, -0.50);
      bristleShape.lineTo(0.048, -0.50);
      bristleShape.quadraticCurveTo(0.056, -0.60, 0, -0.73);
      bristleShape.quadraticCurveTo(-0.056, -0.60, -0.048, -0.50);
      bristleShape.closePath();
      const bristle = new THREE.Mesh(new THREE.ShapeGeometry(bristleShape, 12), new THREE.MeshBasicMaterial({ color: 0x090d16, side: THREE.DoubleSide }));
      bristle.position.z = 0.0008;
      const inkTip = new THREE.Mesh(new THREE.CircleGeometry(0.028, 10), new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide }));
      inkTip.position.set(0, -0.70, 0.0018);
      mainWeaponGroup.add(pommel, handle, goldBand, ferrule, bristle, inkTip);
    } else {
      const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
      pommel.position.y = 0.16;
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.02, 0.56, 8), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.35 }));
      handle.position.y = -0.12;
      const goldBand = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.03, 0.09, 8), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
      goldBand.position.y = -0.40;
      const ferrule = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.028, 0.07, 8), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
      ferrule.position.y = -0.47;
      const bristle = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.22, 8), new THREE.MeshBasicMaterial({ color: 0x090d16 }));
      bristle.rotation.z = Math.PI;
      bristle.position.y = -0.60;
      const inkTip = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
      inkTip.position.y = -0.70;
      mainWeaponGroup.add(pommel, handle, goldBand, ferrule, bristle, inkTip);
    }
    rightWrist.add(mainWeaponGroup);
  } else if (meta.weapon === 'wire_mallet') {
    mainWeaponGroup = new THREE.Group();
    if (is2D) {
      const pommel = new THREE.Mesh(new THREE.PlaneGeometry(0.068, 0.08), new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide }));
      pommel.position.set(0, 0.18, 0.0012);
      const shaft = new THREE.Mesh(new THREE.PlaneGeometry(0.044, 0.86), new THREE.MeshBasicMaterial({ color: 0x27272a, side: THREE.DoubleSide }));
      shaft.position.set(0, -0.25, 0.0005);
      const collar = new THREE.Mesh(new THREE.PlaneGeometry(0.084, 0.10), new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide }));
      collar.position.set(0, -0.62, 0.0012);
      const headCore = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.24), new THREE.MeshBasicMaterial({ color: 0x18181b, side: THREE.DoubleSide }));
      headCore.position.set(0, -0.76, 0.001);
      const strikeFaceL = new THREE.Mesh(new THREE.PlaneGeometry(0.062, 0.27), new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide }));
      strikeFaceL.position.set(-0.21, -0.76, 0.0016);
      const strikeFaceR = strikeFaceL.clone();
      strikeFaceR.position.set(0.21, -0.76, 0.0016);
      const runeCore = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.08), new THREE.MeshBasicMaterial({ color: 0xfef08a, side: THREE.DoubleSide }));
      runeCore.position.set(0, -0.76, 0.0022);
      mainWeaponGroup.add(pommel, shaft, collar, headCore, strikeFaceL, strikeFaceR, runeCore);
    } else {
      const pommel = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.024, 0.08, 8), new THREE.MeshBasicMaterial({ color: 0xf59e0b }));
      pommel.position.y = 0.18;
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.02, 0.86, 8), new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.45, metalness: 0.72 }));
      shaft.position.y = -0.25;
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.034, 0.10, 8), new THREE.MeshBasicMaterial({ color: 0xf59e0b }));
      collar.position.y = -0.62;
      const headCore = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 0.22), new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.32, metalness: 0.86 }));
      headCore.position.y = -0.76;
      const strikeFaceL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.27, 0.24), new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.55, roughness: 0.28, metalness: 0.7 }));
      strikeFaceL.position.set(-0.21, -0.76, 0);
      const strikeFaceR = strikeFaceL.clone();
      strikeFaceR.position.set(0.21, -0.76, 0);
      const runeCore = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.235), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
      runeCore.position.y = -0.76;
      mainWeaponGroup.add(pommel, shaft, collar, headCore, strikeFaceL, strikeFaceR, runeCore);
    }
    rightWrist.add(mainWeaponGroup);
  } else if (meta.weapon === 'shadow_kunai') {
    const buildKunai = () => {
      const kg = new THREE.Group();
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.012, 6, 14), new THREE.MeshBasicMaterial({ color: 0x22d3ee }));
      ring.position.y = 0.12;
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.18, 6), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5, metalness: 0.5 }));
      grip.position.y = 0.01;
      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.024, 0.032), new THREE.MeshBasicMaterial({ color: 0x22d3ee }));
      guard.position.y = -0.09;
      const blade = new THREE.Mesh(new THREE.ConeGeometry(0.054, 0.42, 4), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, emissive: 0x0284c7, emissiveIntensity: 0.35, roughness: 0.18, metalness: 0.9 }));
      blade.rotation.z = Math.PI;
      blade.scale.set(1.05, 1, 0.42);
      blade.position.y = -0.31;
      const glowSpine = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.34, 0.03), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
      glowSpine.position.y = -0.27;
      kg.add(ring, grip, guard, blade, glowSpine);
      return kg;
    };
    mainWeaponGroup = buildKunai();
    rightWrist.add(mainWeaponGroup);
    offWeaponGroup = buildKunai();
    leftWrist.add(offWeaponGroup);
  } else if (meta.weapon === 'volt_katana') {
    mainWeaponGroup = new THREE.Group();
    if (is2D) {
      // Flat 2D precision katana for 2D sword duelist (Kuro)
      const pommel = new THREE.Mesh(new THREE.PlaneGeometry(0.048, 0.044), new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide }));
      pommel.position.set(0, 0.21, 0.0012);
      const hilt = new THREE.Mesh(new THREE.PlaneGeometry(0.04, 0.28), new THREE.MeshBasicMaterial({ color: 0x0f172a, side: THREE.DoubleSide }));
      hilt.position.set(0, 0.06, 0.0008);
      const tsuba = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.03), new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide }));
      tsuba.position.set(0, -0.09, 0.0014);
      const bladeShape = new THREE.Shape();
      bladeShape.moveTo(-0.024, -0.11);
      bladeShape.lineTo(0.026, -0.11);
      bladeShape.lineTo(0.044, -1.12);
      bladeShape.lineTo(0.028, -1.36);
      bladeShape.lineTo(-0.008, -1.20);
      bladeShape.closePath();
      const blade2D = new THREE.Mesh(new THREE.ShapeGeometry(bladeShape), new THREE.MeshBasicMaterial({ color: 0x0f172a, side: THREE.DoubleSide }));
      const edge2D = new THREE.Mesh(new THREE.PlaneGeometry(0.02, 1.06), new THREE.MeshBasicMaterial({ color: 0xfef08a, side: THREE.DoubleSide }));
      edge2D.position.set(0.024, -0.66, 0.0012);
      edge2D.rotation.z = 0.022;
      mainWeaponGroup.add(pommel, hilt, tsuba, blade2D, edge2D);
    } else {
      // Sculpted 3D plasma katana (Volt Samurai)
      const pommel = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.022, 0.045, 8), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
      pommel.position.y = 0.21;
      const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.019, 0.28, 8), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.42, metalness: 0.55 }));
      hilt.position.y = 0.06;
      const tsuba = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.028, 12), new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xd97706, emissiveIntensity: 0.45, roughness: 0.25, metalness: 0.85 }));
      tsuba.position.y = -0.09;
      const habaki = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.06, 0.032), new THREE.MeshBasicMaterial({ color: 0x38f6ff }));
      habaki.position.y = -0.13;
      const bladeLower = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.54, 0.018), new THREE.MeshStandardMaterial({ color: 0x0b1324, roughness: 0.16, metalness: 0.92 }));
      bladeLower.position.set(0, -0.43, 0);
      const bladeUpper = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.48, 0.016), new THREE.MeshStandardMaterial({ color: 0x0b1324, roughness: 0.16, metalness: 0.92 }));
      bladeUpper.position.set(0.016, -0.92, 0);
      bladeUpper.rotation.z = 0.06;
      const plasmaEdgeLower = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.56, 0.024), new THREE.MeshBasicMaterial({ color: 0x00f7ff }));
      plasmaEdgeLower.position.set(0.024, -0.43, 0);
      const plasmaEdgeUpper = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.50, 0.024), new THREE.MeshBasicMaterial({ color: 0x67e8f9 }));
      plasmaEdgeUpper.position.set(0.038, -0.92, 0);
      plasmaEdgeUpper.rotation.z = 0.06;
      const kissaki = new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.22, 4), new THREE.MeshBasicMaterial({ color: 0xe0f2fe }));
      kissaki.rotation.z = Math.PI + 0.08;
      kissaki.scale.set(1.0, 1.0, 0.38);
      kissaki.position.set(0.038, -1.24, 0);
      mainWeaponGroup.add(pommel, hilt, tsuba, habaki, bladeLower, bladeUpper, plasmaEdgeLower, plasmaEdgeUpper, kissaki);
    }
    rightWrist.add(mainWeaponGroup);
  } else if (meta.weapon === 'cloud_staff') {
    mainWeaponGroup = new THREE.Group();
    const rod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.024, 1.62, 10),
      new THREE.MeshStandardMaterial({ color: 0xb91c1c, emissive: 0x7c2d12, emissiveIntensity: 0.3, roughness: 0.3, metalness: 0.5 }),
    );
    rod.position.y = -0.18;
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xd97706, emissiveIntensity: 0.55, roughness: 0.2, metalness: 0.88 });
    const glowMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.028, 0.20, 10), goldMat);
    capTop.position.y = 0.62;
    const ringTop = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.012, 8, 16), glowMat);
    ringTop.rotation.x = Math.PI * 0.5; ringTop.position.y = 0.56;
    const capBot = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.036, 0.20, 10), goldMat);
    capBot.position.y = -0.98;
    const ringBot = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.012, 8, 16), glowMat);
    ringBot.rotation.x = Math.PI * 0.5; ringBot.position.y = -0.92;
    mainWeaponGroup.add(rod, capTop, ringTop, capBot, ringBot);
    rightWrist.add(mainWeaponGroup);
  } else if (meta.weapon === 'pivot_spear') {
    mainWeaponGroup = new THREE.Group();
    if (is2D) {
      // Pure flat 2D Vector Lance
      const buttShape = new THREE.Shape();
      buttShape.moveTo(-0.028, 0.38);
      buttShape.lineTo(0.028, 0.38);
      buttShape.lineTo(0, 0.52);
      buttShape.closePath();
      const buttCap = new THREE.Mesh(new THREE.ShapeGeometry(buttShape), new THREE.MeshBasicMaterial({ color: 0xf97316, side: THREE.DoubleSide }));
      buttCap.position.z = 0.001;
      const shaft = new THREE.Mesh(new THREE.PlaneGeometry(0.04, 1.38), new THREE.MeshBasicMaterial({ color: 0x0f172a, side: THREE.DoubleSide }));
      shaft.position.set(0, -0.26, 0.0005);
      const crossLugs = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.048), new THREE.MeshBasicMaterial({ color: 0xf97316, side: THREE.DoubleSide }));
      crossLugs.position.set(0, -0.94, 0.0012);
      const collar = new THREE.Mesh(new THREE.PlaneGeometry(0.088, 0.10), new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide }));
      collar.position.set(0, -0.98, 0.0016);
      const bladeShape = new THREE.Shape();
      bladeShape.moveTo(-0.075, -1.00);
      bladeShape.lineTo(0.075, -1.00);
      bladeShape.lineTo(0, -1.48);
      bladeShape.closePath();
      const lanceBlade = new THREE.Mesh(new THREE.ShapeGeometry(bladeShape), new THREE.MeshBasicMaterial({ color: 0x14b8a6, side: THREE.DoubleSide }));
      lanceBlade.position.z = 0.001;
      const lanceCore = new THREE.Mesh(new THREE.PlaneGeometry(0.024, 0.34), new THREE.MeshBasicMaterial({ color: 0xccfbf1, side: THREE.DoubleSide }));
      lanceCore.position.set(0, -1.18, 0.0022);
      mainWeaponGroup.add(buttCap, shaft, crossLugs, collar, lanceBlade, lanceCore);
    } else {
      const buttCap = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.14, 6), new THREE.MeshBasicMaterial({ color: 0xf97316 }));
      buttCap.position.y = 0.44;
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.38, 8), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.82 }));
      shaft.position.y = -0.26;
      const crossLugs = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.048, 0.045), new THREE.MeshBasicMaterial({ color: 0xf97316 }));
      crossLugs.position.y = -0.94;
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.032, 0.10, 8), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
      collar.position.y = -0.98;
      const lanceBlade = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.48, 4), new THREE.MeshStandardMaterial({ color: 0x14b8a6, emissive: 0x0d9488, emissiveIntensity: 0.65, roughness: 0.18, metalness: 0.8 }));
      lanceBlade.rotation.z = Math.PI;
      lanceBlade.scale.set(1.1, 1.0, 0.42);
      lanceBlade.position.y = -1.24;
      const lanceCore = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.36, 0.042), new THREE.MeshBasicMaterial({ color: 0xccfbf1 }));
      lanceCore.position.y = -1.16;
      mainWeaponGroup.add(buttCap, shaft, crossLugs, collar, lanceBlade, lanceCore);
    }
    rightWrist.add(mainWeaponGroup);
  } else if (meta.weapon === 'boss_greatsword') {
    mainWeaponGroup = new THREE.Group();
    const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.056, 0), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
    pommel.position.y = 0.28;
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.36, 8), new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.4, metalness: 0.7 }));
    grip.position.y = 0.08;
    const crossguard = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.062, 0.082), new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xb45309, emissiveIntensity: 0.48, roughness: 0.24, metalness: 0.88 }));
    crossguard.position.y = -0.12;
    const guardGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.054, 0), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    guardGem.position.set(0, -0.12, 0.042);
    const bladeCore = new THREE.Mesh(new THREE.BoxGeometry(0.135, 1.18, 0.032), new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.2, metalness: 0.92 }));
    bladeCore.position.y = -0.73;
    const runeFuller = new THREE.Mesh(new THREE.BoxGeometry(0.042, 1.14, 0.042), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    runeFuller.position.y = -0.73;
    const hotEdge = new THREE.Mesh(new THREE.BoxGeometry(0.156, 1.12, 0.014), new THREE.MeshBasicMaterial({ color: 0xf97316 }));
    hotEdge.position.y = -0.73;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.32, 4), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
    tip.rotation.z = Math.PI;
    tip.scale.set(1.05, 1.0, 0.36);
    tip.position.y = -1.46;
    mainWeaponGroup.add(pommel, grip, crossguard, guardGem, bladeCore, runeFuller, hotEdge, tip);
    rightWrist.add(mainWeaponGroup);
  } else if (meta.weapon === 'wind_chakram') {
    mainWeaponGroup = new THREE.Group();
    if (is2D) {
      // Pure flat 2D layered Wind Chakram
      const ringOuter = new THREE.Mesh(new THREE.RingGeometry(0.23, 0.285, 24), new THREE.MeshBasicMaterial({ color: 0x064e3b, side: THREE.DoubleSide }));
      ringOuter.position.set(0, -0.22, 0.0005);
      const razorRim = new THREE.Mesh(new THREE.RingGeometry(0.275, 0.34, 24), new THREE.MeshBasicMaterial({ color: 0x34d399, side: THREE.DoubleSide }));
      razorRim.position.set(0, -0.22, 0.0012);
      const gripBar = new THREE.Mesh(new THREE.PlaneGeometry(0.50, 0.036), new THREE.MeshBasicMaterial({ color: 0x0f172a, side: THREE.DoubleSide }));
      gripBar.position.set(0, -0.22, 0.0018);
      mainWeaponGroup.add(ringOuter, razorRim, gripBar);
      const finShape = new THREE.Shape();
      finShape.moveTo(-0.042, 0);
      finShape.lineTo(0.042, 0);
      finShape.lineTo(0, 0.14);
      finShape.closePath();
      const finMat = new THREE.MeshBasicMaterial({ color: 0xa7f3d0, side: THREE.DoubleSide });
      const finGeo = new THREE.ShapeGeometry(finShape);
      for (let fi = 0; fi < 4; fi++) {
        const a = (fi / 4) * Math.PI * 2;
        const fin = new THREE.Mesh(finGeo, finMat);
        fin.position.set(Math.cos(a) * 0.31, -0.22 + Math.sin(a) * 0.31, 0.0022);
        fin.rotation.z = a - Math.PI * 0.5;
        mainWeaponGroup.add(fin);
      }
    } else {
      const ringOuter = new THREE.Mesh(
        new THREE.TorusGeometry(0.26, 0.026, 8, 24),
        new THREE.MeshStandardMaterial({ color: 0x064e3b, emissive: 0x059669, emissiveIntensity: 0.45, roughness: 0.22, metalness: 0.85 }),
      );
      ringOuter.position.y = -0.22;
      const razorRim = new THREE.Mesh(
        new THREE.RingGeometry(0.27, 0.34, 24),
        new THREE.MeshBasicMaterial({ color: 0x34d399, side: THREE.DoubleSide }),
      );
      razorRim.position.set(0, -0.22, 0.008);
      const gripBar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.018, 0.018, 0.50, 8),
        new THREE.MeshBasicMaterial({ color: 0x0f172a }),
      );
      gripBar.rotation.z = Math.PI * 0.5;
      gripBar.position.y = -0.22;
      mainWeaponGroup.add(ringOuter, razorRim, gripBar);
      for (let fi = 0; fi < 4; fi++) {
        const a = (fi / 4) * Math.PI * 2;
        const fin = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.14, 4), new THREE.MeshBasicMaterial({ color: 0xa7f3d0 }));
        fin.position.set(Math.cos(a) * 0.34, -0.22 + Math.sin(a) * 0.34, 0);
        fin.rotation.z = a - Math.PI * 0.5;
        mainWeaponGroup.add(fin);
      }
    }
    rightWrist.add(mainWeaponGroup);
  } else if (meta.weapon === 'frost_axe') {
    mainWeaponGroup = new THREE.Group();
    const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.042, 0), new THREE.MeshBasicMaterial({ color: 0x7dd3fc }));
    pommel.position.y = 0.30;
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.022, 1.38, 8),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.34, metalness: 0.84 }),
    );
    shaft.position.y = -0.36;
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.24, 0.08), new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.26, metalness: 0.8 }));
    collar.position.y = -0.88;
    const bladeMain = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.44, 0.032),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.5, roughness: 0.16, metalness: 0.72 }),
    );
    bladeMain.position.set(0.18, -0.88, 0);
    const bladeEdge = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.48, 0.04), new THREE.MeshBasicMaterial({ color: 0xe0f2fe }));
    bladeEdge.position.set(0.35, -0.88, 0);
    const backSpike = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.24, 4), new THREE.MeshBasicMaterial({ color: 0x7dd3fc }));
    backSpike.rotation.z = Math.PI * 0.5;
    backSpike.position.set(-0.16, -0.88, 0);
    const topFinial = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.22, 4), new THREE.MeshBasicMaterial({ color: 0xbae6fd }));
    topFinial.rotation.z = Math.PI;
    topFinial.position.set(0, -1.14, 0);
    mainWeaponGroup.add(pommel, shaft, collar, bladeMain, bladeEdge, backSpike, topFinial);
    rightWrist.add(mainWeaponGroup);
  } else if (meta.weapon === 'baseball_bat') {
    mainWeaponGroup = new THREE.Group();
    if (is2D) {
      // Pure flat 2D wooden baseball bat
      const knob = new THREE.Mesh(new THREE.PlaneGeometry(0.074, 0.04), new THREE.MeshBasicMaterial({ color: 0x78350f, side: THREE.DoubleSide }));
      knob.position.set(0, 0.16, 0.001);
      const grip = new THREE.Mesh(new THREE.PlaneGeometry(0.048, 0.28), new THREE.MeshBasicMaterial({ color: 0xfef08a, side: THREE.DoubleSide }));
      grip.position.set(0, 0.02, 0.0012);
      const barrelShape = new THREE.Shape();
      barrelShape.moveTo(-0.026, -0.10);
      barrelShape.lineTo(0.026, -0.10);
      barrelShape.lineTo(0.054, -0.78);
      barrelShape.absarc(0, -0.78, 0.054, 0, Math.PI, true);
      barrelShape.closePath();
      const barrel = new THREE.Mesh(new THREE.ShapeGeometry(barrelShape, 14), new THREE.MeshBasicMaterial({ color: 0xb45309, side: THREE.DoubleSide }));
      barrel.position.z = 0.0008;
      const woodShine = new THREE.Mesh(new THREE.PlaneGeometry(0.018, 0.56), new THREE.MeshBasicMaterial({ color: 0xd97706, side: THREE.DoubleSide }));
      woodShine.position.set(0.016, -0.46, 0.0018);
      mainWeaponGroup.add(knob, grip, barrel, woodShine);
    } else {
      const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.04, 10), new THREE.MeshBasicMaterial({ color: 0x78350f }));
      knob.position.y = 0.16;
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.28, 10), new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.8 }));
      grip.position.y = 0.02;
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.026, 0.68, 12), new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.45, metalness: 0.1 }));
      barrel.position.y = -0.44;
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.45 }));
      cap.position.y = -0.78;
      mainWeaponGroup.add(knob, grip, barrel, cap);
    }
    rightWrist.add(mainWeaponGroup);
  } else if (meta.weapon === 'clock_rapier') {
    // Clockwork Gear-Basket Rapier (matte steel needle blade + brass gear handguard)
    mainWeaponGroup = new THREE.Group();
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.32, metalness: 0.82 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.24, metalness: 0.88 });
    const gripMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72, metalness: 0.15 });
    const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), brassMat);
    pommel.position.y = 0.18;
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.24, 8), gripMat);
    grip.position.y = 0.05;
    const gearGuard = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.016, 8, 16), brassMat);
    gearGuard.rotation.x = Math.PI * 0.5;
    gearGuard.position.y = -0.07;
    const crossBar = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.024, 0.026), brassMat);
    crossBar.position.y = -0.07;
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.026, 1.18, 4), steelMat);
    blade.rotation.z = Math.PI;
    blade.scale.set(0.82, 1, 0.45);
    blade.position.y = -0.68;
    const clockHandRidge = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.76, 0.022), brassMat);
    clockHandRidge.position.y = -0.46;
    mainWeaponGroup.add(pommel, grip, gearGuard, crossBar, blade, clockHandRidge);
    rightWrist.add(mainWeaponGroup);
  } else if (meta.weapon === 'ship_anchor') {
    // Heavy Weathered Cast-Iron Ship Anchor (authentic matte iron + rope-wrapped grip, zero neon!)
    mainWeaponGroup = new THREE.Group();
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.62, metalness: 0.68, envMapIntensity: 0.34 });
    const darkIronMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.68, metalness: 0.62, envMapIntensity: 0.28 });
    const ropeMat = new THREE.MeshStandardMaterial({ color: 0xb48a54, roughness: 0.94, metalness: 0.0, envMapIntensity: 0.12 });
    const topRing = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.016, 8, 16), ironMat);
    topRing.position.y = 0.24;
    const gripWrap = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.24, 10), ropeMat);
    gripWrap.position.y = 0.04;
    const shank = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.038, 1.05, 10), ironMat);
    shank.position.y = -0.44;
    const stockBar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.058, 0.058), darkIronMat);
    stockBar.position.y = -0.22;
    const crownArc = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.034, 8, 18, Math.PI), ironMat);
    crownArc.rotation.z = Math.PI;
    crownArc.position.y = -0.74;
    for (const side of [-1, 1]) {
      const fluke = new THREE.Mesh(new THREE.ConeGeometry(0.072, 0.19, 4), darkIronMat);
      fluke.position.set(side * 0.26, -0.71, 0);
      fluke.rotation.z = side * -0.42;
      mainWeaponGroup.add(fluke);
    }
    const bottomSpike = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.12, 6), darkIronMat);
    bottomSpike.rotation.z = Math.PI;
    bottomSpike.position.y = -1.03;
    mainWeaponGroup.add(topRing, gripWrap, shank, stockBar, crownArc, bottomSpike);
    rightWrist.add(mainWeaponGroup);
  } else if (meta.weapon === 'chain_whip') {
    // Articulated Multi-Link Chain Whip (dynamic flexing links + weighted barb tip)
    mainWeaponGroup = new THREE.Group();
    const gripMat = new THREE.MeshStandardMaterial({ color: 0x1e1b4b, roughness: 0.72, metalness: 0.2 });
    const linkMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.36, metalness: 0.82 });
    const tipMat = new THREE.MeshStandardMaterial({ color: 0xa78bfa, emissive: 0x4c1d95, emissiveIntensity: 0.28, roughness: 0.3, metalness: 0.65 });
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.02, 0.26, 8), gripMat);
    handle.position.y = 0.02;
    const guard = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.012, 6, 12), tipMat);
    guard.rotation.x = Math.PI * 0.5;
    guard.position.y = -0.10;
    mainWeaponGroup.add(handle, guard);

    whipFlexSegs = [];
    let parentObj: THREE.Object3D = mainWeaponGroup;
    for (let wi = 0; wi < 6; wi++) {
      const seg = new THREE.Group();
      seg.position.set(0, wi === 0 ? -0.12 : -0.18, 0);
      const link = new THREE.Mesh(
        new THREE.TorusGeometry(0.036, 0.011, 6, 10),
        wi % 2 === 0 ? linkMat : tipMat,
      );
      link.scale.set(0.72, 1.55, 0.72);
      link.position.y = -0.09;
      link.rotation.y = (wi % 2) * (Math.PI * 0.5);
      seg.add(link);
      if (wi === 5) {
        const barb = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.22, 5), tipMat);
        barb.rotation.z = Math.PI;
        barb.position.y = -0.24;
        seg.add(barb);
      }
      parentObj.add(seg);
      whipFlexSegs.push(seg);
      parentObj = seg;
    }
    rightWrist.add(mainWeaponGroup);
  }

  // Planted-in-ground weapon display for <=10% HP bare-fist speed mode
  let plantedWeaponGroup: THREE.Group | null = null;
  if (meta.canDropWeapon) {
    plantedWeaponGroup = new THREE.Group();
    const scarRing = new THREE.Mesh(
      new THREE.RingGeometry(0.08, 0.24, 16),
      new THREE.MeshBasicMaterial({
        color: outlineColor,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
    );
    scarRing.rotation.x = -Math.PI * 0.5;
    scarRing.position.y = 0.034;
    plantedWeaponGroup.add(scarRing);

    const plantedBlade = new THREE.Group();
    if (meta.weapon === 'volt_katana') {
      const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.24, 8), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.6 }));
      hilt.position.y = 0.74;
      const tsuba = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.026, 10), new THREE.MeshBasicMaterial({ color: 0x38f6ff }));
      tsuba.position.y = 0.61;
      const spine = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.66, 0.02), new THREE.MeshStandardMaterial({ color: 0x0a1324, roughness: 0.2, metalness: 0.85 }));
      spine.position.y = 0.28;
      const edgeGlow = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.66, 0.026), new THREE.MeshBasicMaterial({ color: 0x00f2ff }));
      edgeGlow.position.set(0.018, 0.28, 0);
      plantedBlade.add(hilt, tsuba, spine, edgeGlow);
      plantedBlade.rotation.z = 0.16;
    } else if (meta.weapon === 'shadow_kunai') {
      for (const [ox, rz] of [[-0.08, 0.18], [0.09, -0.15]] as const) {
        const kg = new THREE.Group();
        const blade = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.34, 4), new THREE.MeshBasicMaterial({ color: 0xe2e8f0 }));
        blade.rotation.z = Math.PI;
        blade.position.y = 0.14;
        const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.15, 6), new THREE.MeshBasicMaterial({ color: 0x0f172a }));
        grip.position.y = 0.36;
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.011, 6, 12), new THREE.MeshBasicMaterial({ color: 0x60a5fa }));
        ring.position.y = 0.46;
        kg.add(blade, grip, ring);
        kg.position.x = ox;
        kg.rotation.z = rz;
        plantedBlade.add(kg);
      }
    } else if (meta.weapon === 'cloud_staff') {
      const rod = new THREE.Mesh(
        new THREE.CylinderGeometry(0.024, 0.024, 1.42, 10),
        new THREE.MeshStandardMaterial({ color: 0xb91c1c, emissive: 0x7c2d12, emissiveIntensity: 0.25, roughness: 0.35, metalness: 0.45 }),
      );
      rod.position.y = 0.66;
      const capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.028, 0.15, 10), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
      capTop.position.y = 1.38;
      plantedBlade.add(rod, capTop);
      plantedBlade.rotation.z = 0.13;
    } else if (meta.weapon === 'pivot_spear') {
      if (is2D) {
        const shaft = new THREE.Mesh(new THREE.PlaneGeometry(0.04, 1.18), new THREE.MeshBasicMaterial({ color: 0x0f172a, side: THREE.DoubleSide }));
        shaft.position.y = 0.58;
        const tipShape = new THREE.Shape();
        tipShape.moveTo(-0.055, 0.27);
        tipShape.lineTo(0.055, 0.27);
        tipShape.lineTo(0, 0.02);
        tipShape.closePath();
        const tip = new THREE.Mesh(new THREE.ShapeGeometry(tipShape), new THREE.MeshBasicMaterial({ color: 0x14b8a6, side: THREE.DoubleSide }));
        tip.position.z = 0.001;
        plantedBlade.add(shaft, tip);
      } else {
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.18, 8), new THREE.MeshBasicMaterial({ color: 0x0f172a }));
        shaft.position.y = 0.58;
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.30, 4), new THREE.MeshBasicMaterial({ color: 0x14b8a6 }));
        tip.rotation.z = Math.PI; tip.position.y = 0.12;
        plantedBlade.add(shaft, tip);
      }
      plantedBlade.rotation.z = 0.14;
    } else if (meta.weapon === 'frost_axe') {
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.24, 8), new THREE.MeshBasicMaterial({ color: 0x1e293b }));
      shaft.position.y = 0.62;
      const headIce = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.38, 0.036), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
      headIce.position.set(0.14, 0.28, 0);
      const edgeIce = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.42, 0.044), new THREE.MeshBasicMaterial({ color: 0xe0f2fe }));
      edgeIce.position.set(0.30, 0.28, 0);
      plantedBlade.add(shaft, headIce, edgeIce);
      plantedBlade.rotation.z = 0.16;
    }
    plantedWeaponGroup.add(plantedBlade);
    plantedWeaponGroup.visible = false;
    root.add(plantedWeaponGroup);
  }

  const chronoSlowRing = new THREE.Mesh(
    new THREE.RingGeometry(0.46, 0.62, 16),
    new THREE.MeshBasicMaterial({ color: 0x00f7ff, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }),
  );
  chronoSlowRing.rotation.x = -Math.PI * 0.5;
  chronoSlowRing.position.set(0, 0.115, 0);
  chronoSlowRing.visible = false;
  root.add(chronoSlowRing);

  const frostCage = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.88, 0),
    new THREE.MeshBasicMaterial({ color: 0x7dd3fc, wireframe: true, transparent: true, opacity: 0.68, depthWrite: false }),
  );
  frostCage.position.set(0, 0.96, 0);
  frostCage.visible = false;
  bodyScaleGroup.add(frostCage);

  let rageAura: THREE.Mesh | null = null;
  if (hasRage || isBoss) {
    rageAura = new THREE.Mesh(
      new THREE.RingGeometry(0.55, 0.86, 20),
      new THREE.MeshBasicMaterial({ color: isBoss ? 0xdc2626 : 0xff4500, transparent: true, opacity: 0.48, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    );
    rageAura.rotation.x = -Math.PI * 0.5;
    rageAura.position.set(0, 0.085, 0);
    rageAura.visible = false;
    root.add(rageAura);
  }

  const smearHex = isStorm
    ? 0x38f6ff
    : isBoss
      ? 0xef4444
      : isClockHead
        ? 0xf59e0b
        : isPirate
          ? 0x38bdf8
          : isWhipHunter
            ? 0xa855f7
            : isGravHalo
              ? 0x818cf8
              : isPrism
                ? 0xe879f9
                : isLancer
                  ? 0x14b8a6
                  : isKuro
                    ? 0xfacc15
                    : isWind
                      ? 0x10b981
                      : isPyro
                        ? 0xfb923c
                        : isFrostAxe
                          ? 0x7dd3fc
                          : isOptic
                            ? 0xbef264
                            : isBot || isSun
                              ? 0xfacc15
                              : archetype === 'crimson'
                                ? 0xcc0000
                                : archetype === 'ink'
                                  ? 0x33ccff
                                  : archetype === 'yellow'
                                    ? 0xffcc00
                                    : isSketchFrame
                                      ? 0xcbd5e1
                                      : 0xff6600;
  const smearSecondaryHex = isStorm
    ? 0xfef08a
    : isBoss
      ? 0xf97316
      : isClockHead
        ? 0xfef3c7
        : isPirate
          ? 0xfbbf24
          : isWhipHunter
            ? 0xe9d5ff
            : isGravHalo
              ? 0xc7d2fe
              : isPrism
                ? 0x38bdf8
                : isLancer
                  ? 0x99f6e4
                  : isKuro
                    ? 0xfef9c3
                    : isWind
                      ? 0x6ee7b7
                      : isPyro
                        ? 0xfef08a
                        : isFrostAxe
                          ? 0xe0f2fe
                          : isOptic
                            ? 0x38bdf8
                            : isSun
                              ? 0xf97316
                              : isSketchFrame
                                ? 0x94a3b8
                                : 0x38bdf8;

  // Cinema Last-20% Awakening Dual-Ring Energy Aura (sleek, clean, non-blinding!)
  const awakeningAura = new THREE.Group();
  const awakenRingMat = new THREE.MeshBasicMaterial({
    color: smearHex,
    transparent: true,
    opacity: 0.46,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const awakenGroundRing = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.56, 28), awakenRingMat);
  awakenGroundRing.rotation.x = -Math.PI * 0.5;
  awakenGroundRing.position.y = 0.05;
  const awakenBackHalo = new THREE.Mesh(
    new THREE.RingGeometry(0.56, 0.64, 28),
    new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  awakenBackHalo.position.set(0, 1.05, -0.18);
  awakeningAura.add(awakenGroundRing, awakenBackHalo);
  awakeningAura.visible = false;
  bodyScaleGroup.add(awakeningAura);

  // 3 razor-thin layered crescent slash streaks (crisp, non-blinding)
  const smearMat = createSmearShader(smearHex);
  const smearCoreMat = createSmearShader(0xffffff);
  const smearTrailMat = createSmearShader(smearSecondaryHex);
  const smearArc = new THREE.Group();
  const smearOuter = new THREE.Mesh(new THREE.RingGeometry(1.24, 1.32, 32, 1, -Math.PI * 0.44, Math.PI * 0.88), smearMat);
  const smearInnerCore = new THREE.Mesh(new THREE.RingGeometry(1.09, 1.145, 28, 1, -Math.PI * 0.36, Math.PI * 0.72), smearCoreMat);
  smearInnerCore.position.z = 0.012;
  smearInnerCore.rotation.z = 0.06;
  const smearTrail = new THREE.Mesh(new THREE.RingGeometry(0.92, 0.965, 26, 1, -Math.PI * 0.28, Math.PI * 0.56), smearTrailMat);
  smearTrail.position.z = -0.008;
  smearTrail.rotation.z = -0.14;
  smearArc.add(smearOuter, smearInnerCore, smearTrail);
  smearArc.position.set(0.28, 1.2, 0.25); smearArc.visible = false;
  bodyScaleGroup.add(smearArc);

  // Live continuous world-space weapon/fist/kick motion trail ribbon (crisp and restrained)
  const TRAIL_SAMPLES = 11;
  const trailPositions = new Float32Array(TRAIL_SAMPLES * 2 * 3);
  const trailColors = new Float32Array(TRAIL_SAMPLES * 2 * 3);
  const trailIndices: number[] = [];
  for (let i = 0; i < TRAIL_SAMPLES - 1; i++) {
    const v0 = i * 2;
    const v1 = v0 + 1;
    const v2 = v0 + 2;
    const v3 = v0 + 3;
    trailIndices.push(v0, v1, v2, v1, v3, v2);
  }
  const weaponTrailGeo = new THREE.BufferGeometry();
  weaponTrailGeo.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
  weaponTrailGeo.setAttribute('color', new THREE.BufferAttribute(trailColors, 3));
  weaponTrailGeo.setIndex(trailIndices);
  const weaponTrailMat = new THREE.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.62,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const weaponTrailMesh = new THREE.Mesh(weaponTrailGeo, weaponTrailMat);
  weaponTrailMesh.frustumCulled = false;
  weaponTrailMesh.visible = false;
  root.add(weaponTrailMesh);

  // Tip & base anchor nodes attached directly to striking joints for world-space trail sampling
  const rightTrailTip = new THREE.Object3D();
  rightTrailTip.position.set(0, mainWeaponGroup ? 0.96 : 0.24, 0.04);
  rightWrist.add(rightTrailTip);
  const rightTrailBase = new THREE.Object3D();
  rightTrailBase.position.set(0, mainWeaponGroup ? 0.10 : -0.24, 0.04);
  rightWrist.add(rightTrailBase);

  const leftTrailTip = new THREE.Object3D();
  leftTrailTip.position.set(0, offWeaponGroup ? 0.78 : 0.24, 0.04);
  leftWrist.add(leftTrailTip);
  const leftTrailBase = new THREE.Object3D();
  leftTrailBase.position.set(0, offWeaponGroup ? 0.08 : -0.24, 0.04);
  leftWrist.add(leftTrailBase);

  const kickTrailTip = new THREE.Object3D();
  kickTrailTip.position.set(0.20, -0.06, 0.04);
  rightAnkle.add(kickTrailTip);
  const kickTrailBase = new THREE.Object3D();
  kickTrailBase.position.set(-0.10, 0.28, 0.04);
  rightAnkle.add(kickTrailBase);

  const trailRing: { tip: THREE.Vector3; base: THREE.Vector3; life: number }[] = Array.from(
    { length: TRAIL_SAMPLES },
    () => ({ tip: new THREE.Vector3(), base: new THREE.Vector3(), life: 0 }),
  );
  const trailTmpTip = new THREE.Vector3();
  const trailTmpBase = new THREE.Vector3();
  const trailLocalTip = new THREE.Vector3();
  const trailLocalBase = new THREE.Vector3();
  const trailCoreCol = new THREE.Color(0xffffff);
  const trailMidCol = new THREE.Color(smearHex);
  const trailTailCol = new THREE.Color(smearSecondaryHex);
  const trailWorkCol = new THREE.Color();
  let trailSampleAccum = 0;
  let trailWasActive = false;

  const shieldHex = shieldDef.id !== 'none' ? shieldDef.rimColor : outlineColor.getHex();
  const parryGeo = shieldDef.shape === 'prism'
    ? new THREE.RingGeometry(0.62, 0.90, 4)
    : shieldDef.shape === 'crest'
      ? new THREE.RingGeometry(0.64, 0.92, 5)
      : shieldDef.shape === 'kite'
        ? new THREE.RingGeometry(0.62, 0.88, 4)
        : shieldDef.shape === 'round'
          ? new THREE.RingGeometry(0.60, 0.86, 18)
          : new THREE.RingGeometry(0.62, 0.88, 6);
  const parryShield = new THREE.Mesh(
    parryGeo,
    new THREE.MeshBasicMaterial({ color: shieldHex, transparent: true, opacity: 0.82, side: THREE.DoubleSide }),
  );
  parryShield.position.set(0.62, 1.15, 0.1); parryShield.rotation.y = Math.PI * 0.5; parryShield.visible = false;
  bodyScaleGroup.add(parryShield);

  const domeGeo = shieldDef.shape === 'prism'
    ? new THREE.OctahedronGeometry(1.12, 0)
    : new THREE.IcosahedronGeometry(1.12, 1);
  const shieldDome = new THREE.Mesh(
    domeGeo,
    new THREE.MeshBasicMaterial({
      color: shieldHex,
      wireframe: true,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    }),
  );
  shieldDome.position.set(0, 1.05, 0);
  shieldDome.visible = false;
  bodyScaleGroup.add(shieldDome);

  const contactShadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.7 * bodyScale, 22),
    new THREE.MeshBasicMaterial({ map: shadowDiscTex, transparent: true, opacity: 0.56, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
  );
  contactShadow.rotation.x = -Math.PI * 0.5; contactShadow.position.set(0, 0.026, 0);
  root.add(contactShadow);

  const pose = {
    pelvisX: 0, pelvisY: 0.9, pelvisRotZ: 0, pelvisRotY: 0, torsoRotZ: -0.05, torsoRotY: 0,
    headRotZ: 0.04, headX: 0, headY: isSketchFrame ? 0.635 : 0.62, headScale: 1,
    lShZ: -0.25, lElZ: 0.45, rShZ: 0.25, rElZ: 0.5, lWristZ: 0, rWristZ: 0.35,
    lHipZ: -0.16, lKneeZ: -0.14, lAnkleZ: 0.30,
    rHipZ: 0.2, rKneeZ: -0.12, rAnkleZ: -0.08,
  };
  const targetPose: FighterPoseTarget = {
    pelvisX: 0, pelvisY: 0.9, pelvisRotZ: 0, pelvisRotY: 0, torsoRotZ: -0.05, torsoRotY: 0,
    headRotZ: 0.04, headX: 0, headY: isSketchFrame ? 0.635 : 0.62, headScale: 1,
    lShZ: -0.25, lElZ: 0.45, rShZ: 0.25, rElZ: 0.5, lWristZ: 0, rWristZ: 0.35,
    lHipZ: -0.16, lKneeZ: -0.14, lAnkleZ: 0.30,
    rHipZ: 0.2, rKneeZ: -0.12, rAnkleZ: -0.08,
    showBow: false, bowPull: 0,
    showSmear: false, smearOpacity: 0, smearRotZ: 0, smearScale: 1, blendSpeed: 18,
  };

  const personaFlash = new THREE.Color(meta.accentColor || 0xfff066).lerp(new THREE.Color(0xffffff), 0.45);
  const savedEmissive = new THREE.Color(emissiveHex);

  const update = (s: FighterState, time: number, dt: number, _shadowDiscTex: THREE.Texture, halfW: number) => {
    const qFps = meta.frameStepFps;
    const isStepped = qFps > 0;
    const animTime = isStepped ? Math.floor(time * qFps) / qFps : time;
    const animWalk = isStepped ? Math.floor(s.walkDistance * 2.8) / 2.8 : s.walkDistance;

    const fallingOffEdge = Math.abs(s.x) > halfW && s.y < 0.05;
    root.position.set(
      s.x,
      s.y,
      fallingOffEdge ? 0.34 : is2D ? (s.id === 0 ? 0.15 : 0.09) : s.id === 0 ? 0.02 : -0.02,
    );

    const onDeck = Math.abs(s.x) <= halfW;
    contactShadow.visible = onDeck && s.y > -0.25;
    if (contactShadow.visible) {
      contactShadow.position.set(0, -s.y + 0.03, 0);
      const hs = Math.max(0.32, 1 - Math.abs(s.y) * 0.095);
      contactShadow.scale.set(hs, hs, 1);
      (contactShadow.material as THREE.MeshBasicMaterial).opacity = Math.max(0.12, 0.48 - Math.abs(s.y) * 0.06);
    }

    flightRing.visible = s.isFlying;
    if (s.isFlying) {
      const pulse = 0.9 + Math.sin(time * 20) * 0.14;
      flightRing.scale.set(pulse, pulse, 1);
      flightRing.position.y = 0.04 + Math.sin(time * 12) * 0.025;
    }

    if (is2D) {
      bodyScaleGroup.rotation.y = 0;
      bodyScaleGroup.scale.set(s.facing * s.squashX * bodyScale, s.squashY * bodyScale, bodyScale);
    } else {
      bodyScaleGroup.rotation.y = s.facing === 1 ? 0 : Math.PI;
      bodyScaleGroup.scale.set(s.squashX * bodyScale, s.squashY * bodyScale, bodyScale);
    }

    if (ribbonSystem) {
      const forwardVx = s.vx * s.facing;
      const speedRatio = Math.min(1.35, Math.abs(forwardVx) / 7.2);
      const isBurstState =
        s.state === 'dash' || s.state === 'special' || s.state === 'finisher' || s.state === 'heavy' || s.isFlying;
      const burstWave = isBurstState ? 0.14 : 0.0;
      const parentAngle = ribbonSystem.attachedToHead
        ? pose.torsoRotZ + pose.headRotZ
        : pose.torsoRotZ;
      const parentDelta = Math.max(-0.5, Math.min(0.5, parentAngle - ribbonSystem.prevParentAngle));
      ribbonSystem.prevParentAngle = parentAngle;

      // Drag tilts ribbon back when charging forward, forward when blown back, and bends cleanly with vy
      const velDrag = THREE.MathUtils.clamp(forwardVx * 0.052, -0.45, 0.65);
      const vertDrag = THREE.MathUtils.clamp(-s.vy * 0.055, -0.58, 0.55);
      const whipImpulse = -parentDelta * 2.2;
      const safeDt = Math.max(0.001, Math.min(0.05, dt));

      for (const ch of ribbonSystem.chains) {
        const freq = ch.waveFreq + speedRatio * 5.2 + (isBurstState ? 3.5 : 0);
        const amp = 0.065 + speedRatio * 0.13 + burstWave;
        const w0 = Math.sin(animTime * freq + ch.phaseOffset + s.id * 1.4) * amp;
        const w1 = Math.sin(animTime * freq - 1.15 + ch.phaseOffset + s.id * 1.4) * (amp * 1.25);
        const w2 = Math.sin(animTime * freq - 2.3 + ch.phaseOffset + s.id * 1.4) * (amp * 1.55);

        const target0 = THREE.MathUtils.clamp(
          ch.baseTilt + velDrag * 0.55 + vertDrag * 0.75 + w0 - parentAngle * 0.35,
          -1.25,
          1.25,
        );
        const target1 = THREE.MathUtils.clamp(
          ch.spreadBias * 0.5 + velDrag * 0.25 + w1 + whipImpulse * 0.45,
          -0.95,
          0.95,
        );
        const target2 = THREE.MathUtils.clamp(
          ch.spreadBias * 0.35 + w2 + whipImpulse * 0.75,
          -1.05,
          1.05,
        );

        const stiff0 = 135;
        const dampK = 14.5;
        ch.vel0 += ((target0 - ch.ang0) * stiff0 - ch.vel0 * dampK) * safeDt;
        ch.ang0 = THREE.MathUtils.clamp(ch.ang0 + ch.vel0 * safeDt, -1.35, 1.35);

        ch.vel1 += ((target1 - ch.ang1) * (stiff0 * 0.85) - ch.vel1 * (dampK * 0.85)) * safeDt;
        ch.ang1 = THREE.MathUtils.clamp(ch.ang1 + ch.vel1 * safeDt, -1.1, 1.1);

        ch.vel2 += ((target2 - ch.ang2) * (stiff0 * 0.72) - ch.vel2 * (dampK * 0.75)) * safeDt;
        ch.ang2 = THREE.MathUtils.clamp(ch.ang2 + ch.vel2 * safeDt, -1.15, 1.15);

        ch.seg0.rotation.z = ch.ang0;
        ch.seg1.rotation.z = ch.ang1;
        ch.seg2.rotation.z = ch.ang2;
      }
    }
    if (hackerOrbit) {
      hackerOrbit.rotation.z = time * 1.6;
      hackerOrbit.position.y = 0.48 + Math.sin(time * 2.2) * 0.022;
    }
    if (gravityHaloGroup) {
      const spinMult = s.state === 'special' || s.state === 'finisher' ? 5.2 : s.state === 'heavy' ? 3.2 : 1.15;
      gravityHaloGroup.rotation.z = time * spinMult;
    }
    if (clockSecondHands.length > 0) {
      const isRewind = s.state === 'special';
      const isAttack =
        s.state === 'light1' || s.state === 'light2' || s.state === 'light3' ||
        s.state === 'heavy' || s.state === 'airAttack' || s.state === 'finisher';
      const clockRate = isRewind ? -18.0 : isAttack ? 11.0 : s.state === 'dash' ? 6.5 : 1.0;
      clockDialAngle += Math.max(0.001, Math.min(0.05, dt)) * clockRate;
      const tickStep = isAttack || isRewind ? clockDialAngle : Math.floor(clockDialAngle * 2) * 0.5 + Math.pow((clockDialAngle * 2) % 1, 3) * 0.5;
      const secAngle = -tickStep * 1.05;
      const minAngle = -clockDialAngle * 0.16;
      const hourAngle = -clockDialAngle * 0.028 - 0.52;
      for (const sh of clockSecondHands) sh.rotation.z = secAngle;
      for (const mh of clockMinuteHands) mh.rotation.z = minAngle;
      for (const hh of clockHourHands) hh.rotation.z = hourAngle;
    }
    if (whipFlexSegs.length > 0) {
      const isCrack =
        s.state === 'light1' || s.state === 'light2' || s.state === 'light3' ||
        s.state === 'heavy' || s.state === 'special' || s.state === 'finisher';
      const whipAmp = isCrack ? 0.24 : 0.09;
      const whipFreq = isCrack ? 22 : 5.5;
      for (let wi = 0; wi < whipFlexSegs.length; wi++) {
        const wave = Math.sin(time * whipFreq - wi * 0.85) * whipAmp * (1 + wi * 0.16);
        const curve = isCrack ? -0.04 : 0.12;
        whipFlexSegs[wi].rotation.z = curve + wave;
      }
    }

    if (s.flashFrames > 0) {
      if (is2D) flatMat2D.color.copy(personaFlash);
      else {
        coreMat3D.color.copy(personaFlash); coreMat3D.emissive.copy(personaFlash); coreMat3D.emissiveIntensity = 0.92;
        if (glowMat3D) glowMat3D.color.copy(personaFlash);
      }
    } else {
      if (is2D) flatMat2D.color.copy(baseColor);
      else {
        coreMat3D.color.copy(baseColor); coreMat3D.emissive.copy(savedEmissive);
        coreMat3D.emissiveIntensity = hasSkin
          ? skinDef.emissiveBoost * 0.65
          : isBoss
            ? 0.22
            : isNeonGlow
              ? 0.18
              : isFrostAxe
                ? 0.14
                : isVoxel
                  ? 0.12
                  : isBot
                    ? 0.11
                    : 0.08;
        if (glowMat3D) glowMat3D.color.copy(outlineColor);
      }
    }

    if (auraBolts) {
      const actionActive =
        s.isFlying ||
        s.state === 'dash' ||
        s.state === 'special' ||
        s.state === 'finisher' ||
        s.state === 'light1' ||
        s.state === 'light2' ||
        s.state === 'light3' ||
        s.state === 'heavy' ||
        s.state === 'airAttack' ||
        (isBoss && s.hp <= s.maxHp * 0.5);
      auraBolts.visible = actionActive;
      if (actionActive) {
        const posAttr = auraBolts.geometry.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < 6; i++) {
          const ang = time * 18 + i * 1.1;
          const rx = Math.sin(ang) * 0.42;
          const ry = 0.5 + ((i * 0.22 + time * 1.6) % 1.25);
          posAttr.setXYZ(i * 2, rx, ry, 0.12);
          posAttr.setXYZ(i * 2 + 1, rx + Math.cos(ang * 2.3) * 0.28, ry + Math.sin(ang * 3.1) * 0.2, 0.12);
        }
        posAttr.needsUpdate = true;
      }
    }

    const activeShieldBarrier =
      s.state === 'parry' ||
      (s.state === 'block' && s.shieldBlockEngaged && s.shieldUsesLeft > 0 && s.shieldHp > 0);
    parryShield.visible = activeShieldBarrier;
    if (s.state === 'parry') {
      parryShield.scale.setScalar(1.38 + Math.sin(time * 40) * 0.15);
      (parryShield.material as THREE.MeshBasicMaterial).color.setHex(0xfff59d);
    } else if (activeShieldBarrier) {
      parryShield.scale.setScalar(0.95);
      (parryShield.material as THREE.MeshBasicMaterial).color.setHex(shieldHex);
    }

    const showDome = s.shieldHp > 0 && (s.shieldFlashFrames > 0 || activeShieldBarrier);
    shieldDome.visible = showDome;
    if (showDome) {
      shieldDome.rotation.y = time * 1.4;
      const flashBoost = s.shieldFlashFrames > 0 ? 0.58 : 0.26;
      (shieldDome.material as THREE.MeshBasicMaterial).opacity = flashBoost;
      shieldDome.scale.setScalar(s.shieldFlashFrames > 0 ? 1.08 : 0.98);
    }

    if (rageAura) {
      const rageActive = s.hp > 0 && s.hp <= s.maxHp * (isBoss ? 0.5 : 0.45);
      rageAura.visible = rageActive;
      if (rageActive) {
        const p = 0.92 + Math.sin(time * 16) * 0.18;
        rageAura.scale.set(p, p, 1);
      }
    }

    const awakenActive = s.hp > 0 && ((s.awakeningFrames ?? 0) > 0 || (s.weaponDropped && s.hasteFrames > 0));
    awakeningAura.visible = awakenActive;
    rimCtrl.setAwaken(awakenActive ? 0.72 + Math.sin(time * 14) * 0.22 : 0.0);
    if (awakenActive) {
      const pulse = 0.94 + Math.sin(time * 18) * 0.12;
      awakenGroundRing.scale.set(pulse, pulse, 1);
      awakenGroundRing.rotation.z = time * 4.5;
      awakenBackHalo.scale.set(pulse * 1.04, pulse * 1.04, 1);
      awakenBackHalo.rotation.z = -time * 3.2;
    }

    const move = getMoveData(s.archetype, s.state);
    computeFighterPose(targetPose, s, meta, move, animTime, animWalk);
    const blendSpeed = targetPose.blendSpeed;

    pose.pelvisX = damp(pose.pelvisX, targetPose.pelvisX ?? 0, blendSpeed, dt);
    pose.pelvisY = damp(pose.pelvisY, targetPose.pelvisY, blendSpeed, dt);
    pose.pelvisRotZ = damp(pose.pelvisRotZ, targetPose.pelvisRotZ, blendSpeed, dt);
    pose.pelvisRotY = damp(pose.pelvisRotY, targetPose.pelvisRotY, blendSpeed, dt);
    pose.torsoRotZ = damp(pose.torsoRotZ, targetPose.torsoRotZ, blendSpeed, dt);
    pose.torsoRotY = damp(pose.torsoRotY, targetPose.torsoRotY, blendSpeed, dt);
    pose.headRotZ = damp(pose.headRotZ, targetPose.headRotZ, blendSpeed, dt);
    pose.headX = damp(pose.headX, targetPose.headX, blendSpeed, dt);
    pose.headY = damp(pose.headY, targetPose.headY, blendSpeed, dt);
    pose.headScale = damp(pose.headScale, targetPose.headScale, blendSpeed, dt);
    pose.lShZ = damp(pose.lShZ, targetPose.lShZ, blendSpeed, dt);
    pose.lElZ = damp(pose.lElZ, targetPose.lElZ, blendSpeed, dt);
    pose.rShZ = damp(pose.rShZ, targetPose.rShZ, blendSpeed, dt);
    pose.rElZ = damp(pose.rElZ, targetPose.rElZ, blendSpeed, dt);
    pose.lWristZ = damp(pose.lWristZ, targetPose.lWristZ, blendSpeed, dt);
    pose.rWristZ = damp(pose.rWristZ, targetPose.rWristZ, blendSpeed, dt);
    pose.lHipZ = damp(pose.lHipZ, targetPose.lHipZ, blendSpeed, dt);
    pose.lKneeZ = damp(pose.lKneeZ, targetPose.lKneeZ, blendSpeed, dt);
    const targetLAnkle = targetPose.lAnkleZ ?? (-targetPose.lHipZ - targetPose.lKneeZ);
    pose.lAnkleZ = damp(pose.lAnkleZ ?? targetLAnkle, targetLAnkle, blendSpeed, dt);
    pose.rHipZ = damp(pose.rHipZ, targetPose.rHipZ, blendSpeed, dt);
    pose.rKneeZ = damp(pose.rKneeZ, targetPose.rKneeZ, blendSpeed, dt);
    const targetRAnkle = targetPose.rAnkleZ ?? (-targetPose.rHipZ - targetPose.rKneeZ);
    pose.rAnkleZ = damp(pose.rAnkleZ ?? targetRAnkle, targetRAnkle, blendSpeed, dt);

    // True skeletal weight absorption, explosive lunge/recoil (pelvisX) & hitstun vibration
    const landCompress = s.grounded && s.squashY < 0.96 && s.state !== 'knockdown' && s.state !== 'slide'
      ? Math.min(0.28, 1 - s.squashY)
      : 0;
    const hitShakeX = s.flashFrames > 0 && (s.state === 'hitstun' || s.state === 'knockback' || s.state === 'clash')
      ? Math.sin(time * 98) * 0.045
      : 0;

    pelvis.position.x = hitShakeX + pose.pelvisX;
    pelvis.position.y = Math.max(0.22, pose.pelvisY - landCompress * 0.32);
    pelvis.rotation.z = pose.pelvisRotZ;
    pelvis.rotation.y = is2D ? 0 : pose.pelvisRotY;
    torso.rotation.z = pose.torsoRotZ - landCompress * 0.26;
    torso.rotation.y = is2D ? 0 : pose.torsoRotY;
    head.position.set(pose.headX, pose.headY, is2D ? 0.004 : 0);
    head.rotation.z = pose.headRotZ + landCompress * 0.18;
    head.scale.setScalar(pose.headScale);
    leftShoulder.rotation.z = pose.lShZ; leftElbow.rotation.z = pose.lElZ; leftWrist.rotation.z = pose.lWristZ;
    rightShoulder.rotation.z = pose.rShZ; rightElbow.rotation.z = pose.rElZ; rightWrist.rotation.z = pose.rWristZ;
    leftHip.rotation.z = pose.lHipZ + landCompress * 0.44; leftKnee.rotation.z = pose.lKneeZ - landCompress * 0.96;
    rightHip.rotation.z = pose.rHipZ + landCompress * 0.44; rightKnee.rotation.z = pose.rKneeZ - landCompress * 0.96;
    leftAnkle.rotation.z = pose.lAnkleZ + landCompress * 0.52;
    rightAnkle.rotation.z = pose.rAnkleZ + landCompress * 0.52;

    if (bowGroup && bowStringAttr && bowNockedArrow) {
      bowGroup.visible = targetPose.showBow;
      if (targetPose.showBow) {
        const notchY = 0.29 + targetPose.bowPull * 0.34;
        bowStringAttr.setXYZ(1, 0, notchY, 0.001);
        bowStringAttr.needsUpdate = true;
        bowNockedArrow.visible = targetPose.bowPull > 0.05;
        bowNockedArrow.position.y = notchY;
      }
    }

    const isActiveWeaponStrike =
      !!move && s.stateFrame >= move.startup && s.stateFrame < move.startup + move.active;
    if (mainWeaponGroup) {
      const hideDuringPropOrBow = s.grabbedPropIds.length > 0 || (meta.weapon === 'brush_bow' && targetPose.showBow);
      mainWeaponGroup.visible = !s.weaponDropped && !hideDuringPropOrBow;
      mainWeaponGroup.scale.setScalar(isActiveWeaponStrike ? 1.14 : 1.0);
      mainWeaponGroup.rotation.z = targetPose.weaponSpin ?? 0;
    }
    if (offWeaponGroup) {
      offWeaponGroup.visible = !s.weaponDropped && s.grabbedPropIds.length === 0;
      offWeaponGroup.scale.setScalar(isActiveWeaponStrike ? 1.12 : 1.0);
    }
    if (plantedWeaponGroup) {
      plantedWeaponGroup.visible = s.weaponDropped;
      if (s.weaponDropped) {
        plantedWeaponGroup.position.set(s.droppedWeaponX - s.x, s.droppedWeaponY - s.y, 0.16);
      }
    }

    chronoSlowRing.visible = s.slowedFrames > 0;
    if (chronoSlowRing.visible) {
      chronoSlowRing.rotation.z = -time * 2.4;
      const pulse = 0.94 + Math.sin(time * 8) * 0.12;
      chronoSlowRing.scale.set(pulse, pulse, 1);
    }

    frostCage.visible = s.state === 'trapped';
    if (frostCage.visible) {
      frostCage.rotation.y = time * 1.4;
      frostCage.rotation.z = Math.sin(time * 5) * 0.08;
    }

    smearArc.visible = targetPose.showSmear;
    if (targetPose.showSmear) {
      smearArc.position.set(targetPose.smearX ?? 0.28, targetPose.smearY ?? 1.2, 0.25);
      smearArc.rotation.z = targetPose.smearRotZ;
      smearArc.scale.setScalar(targetPose.smearScale);

      // Vary thin slash streak colors & ribbon spreads per move type (no single monotonous color!)
      const isHeavyMove = s.state === 'heavy';
      const isSpecialMove = s.state === 'special' || s.state === 'finisher';
      const isLight2 = s.state === 'light2' || s.state === 'airAttack';
      smearMat.uniforms.uColor.value.setHex(isHeavyMove ? 0xfbbf24 : isLight2 ? smearSecondaryHex : smearHex);
      smearTrailMat.uniforms.uColor.value.setHex(isHeavyMove ? smearHex : isSpecialMove ? 0x38bdf8 : 0xe2e8f0);
      smearInnerCore.rotation.z = isHeavyMove ? 0.14 : isSpecialMove ? 0.18 : 0.05;
      smearTrail.rotation.z = isHeavyMove ? -0.22 : isSpecialMove ? -0.28 : -0.11;
      smearTrail.visible = isHeavyMove || isSpecialMove || s.state === 'light3';

      smearMat.uniforms.uOpacity.value = targetPose.smearOpacity * 0.72;
      smearCoreMat.uniforms.uOpacity.value = targetPose.smearOpacity * 0.62;
      smearTrailMat.uniforms.uOpacity.value = targetPose.smearOpacity * (isSpecialMove ? 0.56 : 0.44);
    }

    // Update continuous world-space weapon / fist / kick motion trail ribbon
    const trailEmit =
      (isActiveWeaponStrike && !targetPose.showBow) ||
      (move && s.stateFrame >= Math.max(0, move.startup - 2) && s.stateFrame < move.startup + move.active + 3 && !targetPose.showBow) ||
      s.state === 'dash';
    const decayRate = trailEmit ? 3.1 : 5.4;
    let maxLife = 0;
    for (let i = 0; i < TRAIL_SAMPLES; i++) {
      trailRing[i].life = Math.max(0, trailRing[i].life - dt * decayRate);
      if (trailRing[i].life > maxLife) maxLife = trailRing[i].life;
    }

    if (trailEmit) {
      root.updateMatrixWorld(true);
      const useKickAnchor = archetype === 'crimson' && (s.state === 'light1' || s.state === 'light2' || s.state === 'light3' || s.state === 'airAttack' || s.state === 'special');
      const useLeftAnchor = !useKickAnchor && s.state === 'light2' && (!mainWeaponGroup || s.weaponDropped || Boolean(offWeaponGroup));
      const tipObj = useKickAnchor ? kickTrailTip : useLeftAnchor ? leftTrailTip : rightTrailTip;
      const baseObj = useKickAnchor ? kickTrailBase : useLeftAnchor ? leftTrailBase : rightTrailBase;
      tipObj.getWorldPosition(trailTmpTip);
      baseObj.getWorldPosition(trailTmpBase);

      if (!trailWasActive) {
        for (let i = 0; i < TRAIL_SAMPLES; i++) {
          trailRing[i].tip.copy(trailTmpTip);
          trailRing[i].base.copy(trailTmpBase);
          trailRing[i].life = 1.0 - i * 0.08;
        }
        trailSampleAccum = 0;
      } else {
        trailSampleAccum += dt;
        const stepInterval = 0.011;
        if (trailSampleAccum >= stepInterval) {
          trailSampleAccum = 0;
          for (let i = TRAIL_SAMPLES - 1; i > 0; i--) {
            trailRing[i].tip.copy(trailRing[i - 1].tip);
            trailRing[i].base.copy(trailRing[i - 1].base);
            trailRing[i].life = trailRing[i - 1].life;
          }
        }
        trailRing[0].tip.copy(trailTmpTip);
        trailRing[0].base.copy(trailTmpBase);
        trailRing[0].life = 1.0;
      }
      maxLife = 1.0;
    }
    trailWasActive = trailEmit;

    weaponTrailMesh.visible = maxLife > 0.03;
    if (weaponTrailMesh.visible) {
      if (!trailEmit) {
        root.updateMatrixWorld(true);
      }
      const posAttr = weaponTrailGeo.getAttribute('position') as THREE.BufferAttribute;
      const colAttr = weaponTrailGeo.getAttribute('color') as THREE.BufferAttribute;
      const isHeavyTrail = s.state === 'heavy' || s.state === 'finisher';
      trailMidCol.setHex(isHeavyTrail ? 0xfbbf24 : smearHex);
      trailTailCol.setHex(isHeavyTrail ? smearHex : smearSecondaryHex);
      for (let i = 0; i < TRAIL_SAMPLES; i++) {
        const frac = i / (TRAIL_SAMPLES - 1);
        const sample = trailRing[i];
        const fade = Math.max(0, (1 - frac) * sample.life);
        const taper = 0.35 + (1 - frac) * 0.65;
        root.worldToLocal(trailLocalTip.copy(sample.tip));
        root.worldToLocal(trailLocalBase.copy(sample.base));
        const mx = (trailLocalTip.x + trailLocalBase.x) * 0.5;
        const my = (trailLocalTip.y + trailLocalBase.y) * 0.5;
        const tx = mx + (trailLocalTip.x - mx) * taper;
        const ty = my + (trailLocalTip.y - my) * taper;
        const tz = trailLocalTip.z + 0.06;
        const bx = mx + (trailLocalBase.x - mx) * taper;
        const by = my + (trailLocalBase.y - my) * taper;
        const bz = trailLocalBase.z + 0.06;
        posAttr.setXYZ(i * 2, tx, ty, tz);
        posAttr.setXYZ(i * 2 + 1, bx, by, bz);

        if (frac < 0.25) {
          trailWorkCol.copy(trailCoreCol).lerp(trailMidCol, frac / 0.25);
        } else {
          trailWorkCol.copy(trailMidCol).lerp(trailTailCol, (frac - 0.25) / 0.75);
        }
        const tipLum = fade * 0.78;
        const baseLum = fade * 0.36;
        colAttr.setXYZ(i * 2, trailWorkCol.r * tipLum, trailWorkCol.g * tipLum, trailWorkCol.b * tipLum);
        colAttr.setXYZ(i * 2 + 1, trailWorkCol.r * baseLum, trailWorkCol.g * baseLum, trailWorkCol.b * baseLum);
      }
      posAttr.needsUpdate = true;
      colAttr.needsUpdate = true;
    }
  };

  const dispose = () => {
    flatAccent2D.dispose();
    root.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.LineSegments) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
  };

  return { root, bodyScaleGroup, update, dispose };
}
