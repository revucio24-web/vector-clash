import * as THREE from 'three';
import {
  getArenaFloorSegments,
  getArenaHalfWidth,
  getArenaJumpPads,
  getArenaLadders,
  getArenaPlatforms,
} from '../sim/arena';
import { ArenaProp, ArenaTheme, FloorSegment } from '../sim/types';
import { ArenaTextures } from './textures';

interface ThemePalette {
  skyTop: number;
  skyMid: number;
  skyHorizon: number;
  fog: number;
  fogDensity: number;
  sun: number;
  islandRock: number;
  cloud: number;
  showClouds: boolean;
  showMotes: boolean;
  keyColor: number;
  keyIntensity: number;
  rimColor: number;
  rimIntensity: number;
  moteColor: number;
  moteRise: number;
  moteOpacity: number;
  starMix?: number;
  auroraMix?: number;
  sunDir?: [number, number, number];
}

const THEME_PALETTES: Record<ArenaTheme, ThemePalette> = {
  wolken_dojo: {
    skyTop: 0x0b2559, skyMid: 0x265ca8, skyHorizon: 0xd99b66,
    fog: 0x4b74a8, fogDensity: 0.004, sun: 0xfde8b8,
    islandRock: 0x4b433c, cloud: 0xdce6f0,
    showClouds: true, showMotes: false,
    keyColor: 0xffe4bd, keyIntensity: 2.05, rimColor: 0x60a5fa, rimIntensity: 1.2,
    moteColor: 0xfde68a, moteRise: 0.45, moteOpacity: 0.0, starMix: 0.0, auroraMix: 0.0,
    sunDir: [-0.52, 0.28, -0.80],
  },
  skizzen_plateau: {
    skyTop: 0x4c627a, skyMid: 0x8b95a0, skyHorizon: 0xbcb5a6,
    fog: 0x8f8b82, fogDensity: 0.004, sun: 0xf5ebd6,
    islandRock: 0x999182, cloud: 0xd6d0c4,
    showClouds: false, showMotes: false,
    keyColor: 0xfff3de, keyIntensity: 1.75, rimColor: 0x38bdf8, rimIntensity: 0.9,
    moteColor: 0x64748b, moteRise: 0.25, moteOpacity: 0.0, starMix: 0.0, auroraMix: 0.0,
    sunDir: [0.45, 0.55, -0.70],
  },
  bade_halle: {
    skyTop: 0x165e91, skyMid: 0x4688b3, skyHorizon: 0x95bad1,
    fog: 0x5c8ead, fogDensity: 0.004, sun: 0xe6f2fa,
    islandRock: 0x748599, cloud: 0xd8e8f2,
    showClouds: true, showMotes: false,
    keyColor: 0xf5f9fc, keyIntensity: 1.85, rimColor: 0x38bdf8, rimIntensity: 1.0,
    moteColor: 0xffffff, moteRise: 0.32, moteOpacity: 0.0, starMix: 0.0, auroraMix: 0.0,
    sunDir: [0.22, 0.52, -0.82],
  },
  neon_klippe: {
    skyTop: 0x030712, skyMid: 0x0c1e3e, skyHorizon: 0x1a4475,
    fog: 0x09162d, fogDensity: 0.005, sun: 0x22d3ee,
    islandRock: 0x0f172a, cloud: 0x1e293b,
    showClouds: false, showMotes: false,
    keyColor: 0xdbeafe, keyIntensity: 2.05, rimColor: 0x00f0ff, rimIntensity: 1.55,
    moteColor: 0x00f2ff, moteRise: 0.85, moteOpacity: 0.0, starMix: 0.65, auroraMix: 0.32,
    sunDir: [0.0, 0.18, -0.98],
  },
  sturm_zitadelle: {
    skyTop: 0x0a111f, skyMid: 0x1b2e47, skyHorizon: 0x485b73,
    fog: 0x1a293f, fogDensity: 0.005, sun: 0xf5dc90,
    islandRock: 0x1e293b, cloud: 0x334155,
    showClouds: true, showMotes: false,
    keyColor: 0xdbeafe, keyIntensity: 2.05, rimColor: 0xfbbf24, rimIntensity: 1.45,
    moteColor: 0xfbbf24, moteRise: 1.1, moteOpacity: 0.0, starMix: 0.22, auroraMix: 0.12,
    sunDir: [-0.45, 0.32, -0.83],
  },
  welt_gipfel: {
    skyTop: 0x150311, skyMid: 0x44101c, skyHorizon: 0xc25412,
    fog: 0x2b0b14, fogDensity: 0.005, sun: 0xf5c842,
    islandRock: 0x2a2024, cloud: 0x6b2610,
    showClouds: true, showMotes: false,
    keyColor: 0xffcfa0, keyIntensity: 2.15, rimColor: 0xf97316, rimIntensity: 1.6,
    moteColor: 0xfb923c, moteRise: 2.0, moteOpacity: 0.0, starMix: 0.18, auroraMix: 0.0,
    sunDir: [0.15, 0.22, -0.96],
  },
  himmel_bruecke: {
    skyTop: 0x083559, skyMid: 0x166ba0, skyHorizon: 0x8cb8d6,
    fog: 0x4b87ad, fogDensity: 0.004, sun: 0xf5ebd6,
    islandRock: 0x475569, cloud: 0xdce8f2,
    showClouds: true, showMotes: false,
    keyColor: 0xfcf2e6, keyIntensity: 2.0, rimColor: 0x38bdf8, rimIntensity: 1.15,
    moteColor: 0xf8fafc, moteRise: 0.4, moteOpacity: 0.0, starMix: 0.0, auroraMix: 0.0,
    sunDir: [0.42, 0.34, -0.84],
  },
  kristall_grotte: {
    skyTop: 0x08041c, skyMid: 0x1b1845, skyHorizon: 0x4c1d95,
    fog: 0x161036, fogDensity: 0.005, sun: 0xc4a4f5,
    islandRock: 0x231d3b, cloud: 0x312e81,
    showClouds: false, showMotes: false,
    keyColor: 0xdbe3fc, keyIntensity: 2.05, rimColor: 0xa855f7, rimIntensity: 1.5,
    moteColor: 0x67e8f9, moteRise: 0.55, moteOpacity: 0.0, starMix: 0.48, auroraMix: 0.45,
    sunDir: [0.0, 0.32, -0.94],
  },
  wuesten_ruine: {
    skyTop: 0x173178, skyMid: 0xb06818, skyHorizon: 0xd9a05b,
    fog: 0x9e6e3e, fogDensity: 0.004, sun: 0xf7e3b0,
    islandRock: 0x87562e, cloud: 0xe6cda3,
    showClouds: true, showMotes: false,
    keyColor: 0xfce9c2, keyIntensity: 2.05, rimColor: 0xf97316, rimIntensity: 1.15,
    moteColor: 0xfef08a, moteRise: 0.35, moteOpacity: 0.0, starMix: 0.0, auroraMix: 0.0,
    sunDir: [-0.28, 0.36, -0.89],
  },
  mond_station: {
    skyTop: 0x02040a, skyMid: 0x0a1730, skyHorizon: 0x1c3659,
    fog: 0x070f20, fogDensity: 0.004, sun: 0x93c5fd,
    islandRock: 0x334155, cloud: 0x475569,
    showClouds: false, showMotes: false,
    keyColor: 0xdce4ed, keyIntensity: 2.05, rimColor: 0x38bdf8, rimIntensity: 1.45,
    moteColor: 0xbae6fd, moteRise: 0.28, moteOpacity: 0.0, starMix: 0.95, auroraMix: 0.18,
    sunDir: [0.55, 0.38, -0.74],
  },
  bambus_garten: {
    skyTop: 0x0a3b2e, skyMid: 0x1f7a5c, skyHorizon: 0x85bfa8,
    fog: 0x3b7a64, fogDensity: 0.004, sun: 0xf2e9b8,
    islandRock: 0x36533c, cloud: 0xcfe3d8,
    showClouds: true, showMotes: false,
    keyColor: 0xf7f5dc, keyIntensity: 1.95, rimColor: 0x10b981, rimIntensity: 1.15,
    moteColor: 0xd9f99d, moteRise: 0.52, moteOpacity: 0.0, starMix: 0.0, auroraMix: 0.0,
    sunDir: [0.35, 0.42, -0.83],
  },
  pruegel_weg: {
    skyTop: 0x070c1a, skyMid: 0x16233d, skyHorizon: 0x0c5e91,
    fog: 0x0f1a30, fogDensity: 0.004, sun: 0x38bdf8,
    islandRock: 0x18181b, cloud: 0x334155,
    showClouds: false, showMotes: false,
    keyColor: 0xedf2f7, keyIntensity: 2.15, rimColor: 0x0ea5e9, rimIntensity: 1.45,
    moteColor: 0x38bdf8, moteRise: 0.4, moteOpacity: 0.0, starMix: 0.42, auroraMix: 0.25,
    sunDir: [0.0, 0.28, -0.96],
  },
  eis_gipfel: {
    skyTop: 0x041124, skyMid: 0x0c304d, skyHorizon: 0x4c8fb5,
    fog: 0x13304a, fogDensity: 0.004, sun: 0x8fd6eb,
    islandRock: 0x334d66, cloud: 0xbcd4e6,
    showClouds: true, showMotes: false,
    keyColor: 0xd6eef7, keyIntensity: 1.95, rimColor: 0x38bdf8, rimIntensity: 1.4,
    moteColor: 0xbae6fd, moteRise: 0.45, moteOpacity: 0.0, starMix: 0.72, auroraMix: 0.5,
    sunDir: [-0.36, 0.34, -0.87],
  },
  piraten_schiff: {
    skyTop: 0x180e2b, skyMid: 0x732710, skyHorizon: 0xd4874d,
    fog: 0x381c22, fogDensity: 0.004, sun: 0xf7de83,
    islandRock: 0x3b2618, cloud: 0xe3b991,
    showClouds: true, showMotes: false,
    keyColor: 0xfadbb0, keyIntensity: 2.1, rimColor: 0xf97316, rimIntensity: 1.4,
    moteColor: 0xfde68a, moteRise: 0.38, moteOpacity: 0.0, starMix: 0.24, auroraMix: 0.0,
    sunDir: [0.18, 0.16, -0.97],
  },
  kirsch_garten: {
    skyTop: 0x160d2e, skyMid: 0x4f2454, skyHorizon: 0xc27ba0,
    fog: 0x331c3c, fogDensity: 0.004, sun: 0xf5e2b5,
    islandRock: 0x2d2438, cloud: 0xdec2d5,
    showClouds: true, showMotes: false,
    keyColor: 0xf7e4ef, keyIntensity: 1.95, rimColor: 0xf472b6, rimIntensity: 1.35,
    moteColor: 0xf9a8d4, moteRise: 0.42, moteOpacity: 0.0, starMix: 0.38, auroraMix: 0.12,
    sunDir: [-0.24, 0.25, -0.94],
  },
};

export interface ArenaSceneObjects {
  group: THREE.Group;
  applyTheme: (theme: ArenaTheme, scene: THREE.Scene, keyLight: THREE.DirectionalLight, rimLight: THREE.DirectionalLight) => void;
  syncProps: (props: ArenaProp[]) => void;
  syncPlatforms: (theme: ArenaTheme, simTime: number) => void;
  updateAmbient: (time: number) => void;
  dispose: () => void;
}

// Lightweight trig-interference magma sea shader (zero FBM loops -> ~6x faster!)
function createMagmaSeaShader(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: `
      uniform float uTime;
      varying vec2 vUv;
      varying float vElev;
      void main() {
        vUv = uv;
        vec3 pos = position;
        float w = sin(pos.x * 0.28 + uTime * 0.95) * cos(pos.y * 0.24 - uTime * 0.72) * 0.28;
        pos.z += w;
        vElev = w;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;
      varying float vElev;

      void main() {
        vec2 p = (vUv - 0.5) * 14.0;
        float t = uTime * 0.65;
        float w1 = sin(p.x * 1.3 + sin(p.y * 1.1 + t)) + cos(p.y * 1.5 - t * 0.8);
        float w2 = sin((p.x + p.y) * 1.8 - t * 1.1) * cos((p.x - p.y) * 1.4 + t * 0.7);
        float heat = clamp(0.45 + w1 * 0.24 + w2 * 0.26, 0.0, 1.0);
        vec3 crust = vec3(0.08, 0.025, 0.025);
        vec3 deep = vec3(0.68, 0.09, 0.02);
        vec3 hot = vec3(1.0, 0.38, 0.03);
        vec3 core = vec3(1.0, 0.93, 0.45);
        vec3 col = mix(crust, deep, smoothstep(0.18, 0.44, heat));
        col = mix(col, hot, smoothstep(0.44, 0.72, heat));
        col = mix(col, core, smoothstep(0.76, 0.96, heat));
        float dist = length(vUv - 0.5);
        float edgeFade = 1.0 - smoothstep(0.32, 0.5, dist);
        col *= 0.42 + edgeFade * 0.78 + vElev * 0.25;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
    side: THREE.FrontSide,
  });
}

export function buildArenaScene(textures: ArenaTextures, isSoftwareGl: boolean): ArenaSceneObjects {
  const group = new THREE.Group();

  // 1. Lightweight Atmospheric Sky Dome Shader (crisp horizon band, sun halo, aurora veil & stars)
  const skyMat = new THREE.ShaderMaterial({
    uniforms: {
      uTop: { value: new THREE.Color(0x0f2d6b) },
      uMid: { value: new THREE.Color(0x2f6ec4) },
      uHorizon: { value: new THREE.Color(0xffc68a) },
      uSunColor: { value: new THREE.Color(0xfff3c4) },
      uSunDir: { value: new THREE.Vector3(-0.52, 0.28, -0.80).normalize() },
      uStarMix: { value: 0.0 },
      uAuroraMix: { value: 0.0 },
      uTime: { value: 0.0 },
    },
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uTop;
      uniform vec3 uMid;
      uniform vec3 uHorizon;
      uniform vec3 uSunColor;
      uniform vec3 uSunDir;
      uniform float uStarMix;
      uniform float uAuroraMix;
      uniform float uTime;
      varying vec3 vWorldDir;

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = clamp(dir.y, -0.5, 1.0);
        vec3 col = h < 0.08
          ? mix(uHorizon, uMid, smoothstep(-0.32, 0.08, h))
          : mix(uMid, uTop, smoothstep(0.08, 0.82, h));
        float dh = (dir.y - 0.02) * 5.0;
        float band = exp(-dh * dh);
        col = mix(col, uHorizon * 0.96, band * 0.26);

        // Restrained soft sun halo + crisp solar disc (strictly non-blinding)
        float sunAmt = max(dot(dir, uSunDir), 0.0);
        float s2 = sunAmt * sunAmt;
        float s8 = s2 * s2 * s2 * s2;
        float rayAng = atan(dir.y - uSunDir.y, dir.x - uSunDir.x);
        float sunRays = (0.55 + 0.45 * sin(rayAng * 12.0 + uTime * 0.25)) * s2 * s2 * 0.022;
        col += uSunColor * (s8 * s2 * 0.09 + sunRays);
        col += uSunColor * smoothstep(0.994, 0.9988, sunAmt) * 0.26;

        // Lightweight procedural aurora / cyber atmospheric ribbon
        if (uAuroraMix > 0.01 && dir.y > 0.0 && dir.y < 0.58) {
          float wave = sin(dir.x * 5.2 + uTime * 0.28) * cos(dir.z * 3.4 - uTime * 0.18);
          float ribbon = exp(-pow((dir.y - 0.24 - wave * 0.08) * 9.5, 2.0));
          vec3 auroraCol = mix(uSunColor, uHorizon * 1.1, 0.5 + 0.5 * sin(dir.x * 3.0 + uTime * 0.2));
          col += auroraCol * ribbon * uAuroraMix * 0.14;
        }

        // Fast crisp starfield
        if (uStarMix > 0.01 && dir.y > 0.01) {
          vec3 scaled = dir * 210.0;
          vec3 cell = floor(scaled);
          vec3 local = fract(scaled) - 0.5;
          float sh = fract(sin(dot(cell, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
          float pin = smoothstep(0.18, 0.02, length(local));
          float twinkle = 0.78 + 0.22 * sin(uTime * 2.0 + sh * 36.0);
          float star = smoothstep(0.988, 0.996, sh) * pin * smoothstep(0.01, 0.28, dir.y);
          col += vec3(0.84, 0.90, 0.96) * star * uStarMix * twinkle * 0.85;
        }
        gl_FragColor = vec4(col, 1.0);
      }
    `,
    side: THREE.BackSide,
    depthWrite: false,
  });
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(92, 26, 16), skyMat);
  group.add(skyDome);

  // Subtle volumetric atmospheric sun/horizon light shafts behind arena (restrained, non-blinding)
  const lightShaftsGroup = new THREE.Group();
  const lightShaftMat = new THREE.MeshBasicMaterial({
    color: 0xfff3c4,
    transparent: true,
    opacity: 0.026,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const lightShaftGeo = new THREE.PlaneGeometry(4.4, 24);
  const lightShaftConfigs = [
    { x: -11.5, y: 7.5, z: -13.2, rz: -0.34 },
    { x: 0.8, y: 8.4, z: -14.8, rz: -0.28 },
    { x: 12.2, y: 7.8, z: -13.6, rz: -0.38 },
  ];
  const lightShaftMeshes: THREE.Mesh[] = lightShaftConfigs.map((cfg) => {
    const m = new THREE.Mesh(lightShaftGeo, lightShaftMat);
    m.position.set(cfg.x, cfg.y, cfg.z);
    m.rotation.z = cfg.rz;
    lightShaftsGroup.add(m);
    return m;
  });
  group.add(lightShaftsGroup);

  const deckGroup = new THREE.Group();
  const platGroup = new THREE.Group();
  const decorGroup = new THREE.Group();
  group.add(deckGroup);
  group.add(platGroup);
  group.add(decorGroup);

  // Per-theme PBR materials: realistic matte organic/cloth surfaces & controlled metallic specular (zero unwanted glow)
  const rockMat = new THREE.MeshStandardMaterial({
    color: 0x2a2326, roughness: 0.92, metalness: 0.04, envMapIntensity: 0.22, flatShading: true,
  });
  const woodDeckMat = new THREE.MeshStandardMaterial({ map: textures.woodDeckMap, roughnessMap: textures.floorRoughness, roughness: 0.82, metalness: 0.02, envMapIntensity: 0.22 });
  const marbleDeckMat = new THREE.MeshStandardMaterial({ map: textures.marbleTileMap, roughnessMap: textures.floorRoughness, roughness: 0.42, metalness: 0.08, envMapIntensity: 0.35 });
  const steelDeckMat = new THREE.MeshStandardMaterial({ map: textures.steelPlateMap, roughnessMap: textures.floorRoughness, roughness: 0.44, metalness: 0.62, envMapIntensity: 0.48 });
  const basaltDeckMat = new THREE.MeshStandardMaterial({
    map: textures.basaltMagmaMap, emissiveMap: textures.basaltMagmaMap, roughnessMap: textures.floorRoughness,
    emissive: new THREE.Color(0xd95a00), emissiveIntensity: 0.32,
    roughness: 0.84, metalness: 0.08, envMapIntensity: 0.25,
  });
  const asphaltDeckMat = new THREE.MeshStandardMaterial({ map: textures.asphaltRoadMap, roughnessMap: textures.floorRoughness, roughness: 0.86, metalness: 0.05, envMapIntensity: 0.2 });
  const cyberDeckMat = new THREE.MeshStandardMaterial({
    map: textures.cyberHexMap, emissiveMap: textures.cyberHexMap, roughnessMap: textures.floorRoughness,
    emissive: new THREE.Color(0x0284c7), emissiveIntensity: 0.26,
    roughness: 0.42, metalness: 0.56, envMapIntensity: 0.42,
  });
  const paperDeckMat = new THREE.MeshStandardMaterial({ map: textures.paperSheetMap, roughness: 0.96, metalness: 0.0, envMapIntensity: 0.12 });
  const crystalDeckMat = new THREE.MeshStandardMaterial({
    map: textures.crystalCavernMap, emissiveMap: textures.crystalCavernMap, roughnessMap: textures.floorRoughness,
    emissive: new THREE.Color(0x7c3aed), emissiveIntensity: 0.2,
    roughness: 0.38, metalness: 0.28, envMapIntensity: 0.35,
  });
  const sandstoneDeckMat = new THREE.MeshStandardMaterial({ map: textures.sandstoneRuinsMap, roughnessMap: textures.floorRoughness, roughness: 0.92, metalness: 0.0, envMapIntensity: 0.16 });
  const lunarDeckMat = new THREE.MeshStandardMaterial({ map: textures.lunarPadMap, roughnessMap: textures.floorRoughness, roughness: 0.54, metalness: 0.42, envMapIntensity: 0.38 });
  const bambooDeckMat = new THREE.MeshStandardMaterial({ map: textures.bambooDeckMap, roughnessMap: textures.floorRoughness, roughness: 0.78, metalness: 0.02, envMapIntensity: 0.2 });

  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.42, metalness: 0.68, envMapIntensity: 0.45 });
  const timberPostMat = new THREE.MeshStandardMaterial({ color: 0x5c361b, roughness: 0.88, metalness: 0.0, envMapIntensity: 0.16 });
  const oakDeskMat = new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.84, metalness: 0.0, envMapIntensity: 0.18 });
  const studioCoverMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.88, metalness: 0.02, envMapIntensity: 0.18 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.28, metalness: 0.74, envMapIntensity: 0.55 });
  const bronzeMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.44, metalness: 0.5, envMapIntensity: 0.42 });
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.88, metalness: 0.02, envMapIntensity: 0.16 });
  const galleryMarbleMat = new THREE.MeshStandardMaterial({ color: 0xa4b3c4, roughness: 0.64, metalness: 0.02, envMapIntensity: 0.18 });
  const crystalGlowMat = new THREE.MeshStandardMaterial({
    color: 0x9333ea, emissive: 0x6b21a8, emissiveIntensity: 0.26, roughness: 0.34, metalness: 0.22, flatShading: true,
  });
  const cyanCrystalMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9, emissive: 0x0369a1, emissiveIntensity: 0.24, roughness: 0.34, metalness: 0.22, flatShading: true,
  });
  const sandstoneMat = new THREE.MeshStandardMaterial({ color: 0xa87442, roughness: 0.94, metalness: 0.0, envMapIntensity: 0.12 });
  const bambooStalkMat = new THREE.MeshStandardMaterial({ color: 0x457038, roughness: 0.78, metalness: 0.0, envMapIntensity: 0.16 });
  const pondMat = new THREE.MeshStandardMaterial({
    color: 0x0f6b63, emissive: 0x064e3b, emissiveIntensity: 0.06, roughness: 0.26, metalness: 0.36, envMapIntensity: 0.32,
  });
  const paperMat = new THREE.MeshStandardMaterial({ color: 0xb8b0a0, roughness: 0.96, metalness: 0.0, envMapIntensity: 0.08, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide });
  const inkLineMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
  const blueRuleMat = new THREE.MeshBasicMaterial({ color: 0x93c5fd, transparent: true, opacity: 0.65, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  const pinkMarginMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.56, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  const hazardMat = new THREE.MeshStandardMaterial({ color: 0xd9a312, roughness: 0.76, metalness: 0.06, envMapIntensity: 0.2 });
  const cyanNeonMat = new THREE.MeshStandardMaterial({ color: 0x06b6d4, emissive: 0x0891b2, emissiveIntensity: 0.52, roughness: 0.35, metalness: 0.1 });
  const orangeRimMat = new THREE.MeshStandardMaterial({ color: 0xea580c, emissive: 0xc2410c, emissiveIntensity: 0.42, roughness: 0.4, metalness: 0.1 });
  const cableMat = new THREE.LineBasicMaterial({ color: 0xcbd5e1, transparent: true, opacity: 0.72 });
  const emeraldTurfMat = new THREE.MeshStandardMaterial({ color: 0x2f855a, roughness: 0.94, metalness: 0.0, envMapIntensity: 0.14, flatShading: true });
  const foliageMat = new THREE.MeshStandardMaterial({ color: 0x1e6b47, roughness: 0.92, metalness: 0.0, envMapIntensity: 0.14, flatShading: true });
  const cherryBlossomMat = new THREE.MeshStandardMaterial({ color: 0xe896be, roughness: 0.92, metalness: 0.0, envMapIntensity: 0.14, flatShading: true });
  const waterfallMat = new THREE.MeshBasicMaterial({
    color: 0x93c5fd, transparent: true, opacity: 0.48, side: THREE.DoubleSide, depthWrite: false,
  });
  const warmLanternMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, emissive: 0xd97706, emissiveIntensity: 0.55, roughness: 0.45, metalness: 0.0 });
  const magmaSeaMat = createMagmaSeaShader();

  let builtTheme: ArenaTheme | null = null;
  let rotatingBeacons: THREE.Object3D[] = [];
  let spinningRotorsZ: { mesh: THREE.Object3D; speed: number }[] = [];
  let glidingProps: { mesh: THREE.Object3D; minX: number; maxX: number; speed: number; baseY: number; bobAmp: number; phase: number }[] = [];
  let floatingChunks: { mesh: THREE.Object3D; baseY: number; amp: number; speed: number; phase: number; spin: number }[] = [];
  let jumpPadRings: { mesh: THREE.Object3D; baseY: number; phase: number }[] = [];
  let platformGroups: THREE.Group[] = [];
  let magmaSeaVisible = false;
  let activeTheme: ArenaTheme = 'wolken_dojo';

  const magmaSea = new THREE.Mesh(new THREE.PlaneGeometry(76, 52, 28, 18), magmaSeaMat);
  magmaSea.rotation.x = -Math.PI * 0.5;
  magmaSea.position.set(0, -4.25, -4);
  magmaSea.visible = false;
  group.add(magmaSea);

  const magmaGlowLight = new THREE.PointLight(0xff5a00, 0, 28, 1.5);
  magmaGlowLight.position.set(0, -2.5, 2.5);
  group.add(magmaGlowLight);

  const sharedMaterials = new Set<THREE.Material>([
    rockMat, woodDeckMat, marbleDeckMat, steelDeckMat, basaltDeckMat,
    asphaltDeckMat, cyberDeckMat, paperDeckMat, crystalDeckMat, sandstoneDeckMat, lunarDeckMat, bambooDeckMat,
    darkMetalMat, timberPostMat, oakDeskMat, studioCoverMat, chromeMat, bronzeMat, concreteMat, galleryMarbleMat,
    crystalGlowMat, cyanCrystalMat, sandstoneMat, bambooStalkMat, pondMat,
    paperMat, inkLineMat, blueRuleMat, pinkMarginMat,
    hazardMat, cyanNeonMat, orangeRimMat, cableMat, emeraldTurfMat, foliageMat, cherryBlossomMat,
    waterfallMat, warmLanternMat, magmaSeaMat,
  ]);

  function clearGroup(g: THREE.Group) {
    while (g.children.length > 0) {
      const child = g.children.pop()!;
      child.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Line) {
          obj.geometry.dispose();
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => { if (!sharedMaterials.has(m)) m.dispose(); });
        } else if (obj instanceof THREE.Sprite) {
          if (!sharedMaterials.has(obj.material)) obj.material.dispose();
        }
      });
    }
  }

  // Strictly offset from deck edge/top so zero faces are coplanar (zero flicker!)
  function addBeveledEdgeMarkers(segments: FloorSegment[], deckHeight: number, deckDepth: number, isEnclosed = false) {
    if (isEnclosed) return;
    const rimDepth = deckDepth + 0.04;
    const glowDepth = Math.max(4.8, deckDepth - 0.16);
    for (const seg of segments) {
      const segLeft = seg.x - seg.w * 0.5;
      const segRight = seg.x + seg.w * 0.5;
      for (const [edgeX, side] of [[segLeft, -1], [segRight, 1]] as const) {
        const rim = new THREE.Mesh(
          new THREE.BoxGeometry(0.16, Math.max(0.12, deckHeight - 0.12), rimDepth),
          side === -1 ? orangeRimMat : cyanNeonMat,
        );
        rim.position.set(edgeX + side * 0.1, -deckHeight * 0.5, 0);
        deckGroup.add(rim);
        const glow = new THREE.Mesh(
          new THREE.PlaneGeometry(0.48, glowDepth),
          new THREE.MeshBasicMaterial({
            color: side === -1 ? 0xff7b29 : 0x00e5ff,
            transparent: true, opacity: 0.24, side: THREE.FrontSide, depthWrite: false,
            polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
          }),
        );
        glow.rotation.x = -Math.PI * 0.5;
        glow.position.set(edgeX - side * 0.25, 0.014, 0);
        deckGroup.add(glow);
      }
    }
  }

  function addThemeLadders(theme: ArenaTheme) {
    const ladders = getArenaLadders(theme);
    if (ladders.length === 0) return;
    const isWood = theme === 'wolken_dojo' || theme === 'bambus_garten' || theme === 'wuesten_ruine';
    const isNeon = theme === 'neon_klippe' || theme === 'kristall_grotte';
    const railMat = isWood ? timberPostMat : isNeon ? darkMetalMat : theme === 'skizzen_plateau' ? inkLineMat : chromeMat;
    const rungMat = isWood ? bronzeMat : isNeon ? cyanNeonMat : theme === 'sturm_zitadelle' ? hazardMat : bronzeMat;

    for (const lad of ladders) {
      const h = Math.max(0.6, lad.yTop - lad.yBottom);
      const midY = (lad.yTop + lad.yBottom) * 0.5;
      const ladZ = -0.34;
      const railHalfW = 0.28;
      for (const s of [-1, 1] as const) {
        const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, h + 0.14, 8), railMat);
        rail.position.set(lad.x + s * railHalfW, midY, ladZ);
        decorGroup.add(rail);
      }
      const rungCount = Math.max(3, Math.floor(h / 0.42));
      for (let i = 0; i <= rungCount; i++) {
        const ry = lad.yBottom + 0.2 + (i / rungCount) * (h - 0.32);
        const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, railHalfW * 2 + 0.06, 8), rungMat);
        rung.rotation.z = Math.PI * 0.5;
        rung.position.set(lad.x, ry, ladZ);
        decorGroup.add(rung);
      }
      // Subtle top & bottom bracket bars so ladder visually locks into deck & platform
      for (const by of [lad.yBottom + 0.05, lad.yTop - 0.04]) {
        const anchor = new THREE.Mesh(new THREE.BoxGeometry(railHalfW * 2 + 0.18, 0.08, 0.16), rungMat);
        anchor.position.set(lad.x, by, ladZ - 0.04);
        decorGroup.add(anchor);
      }
    }
  }

  function addThemeJumpPads(theme: ArenaTheme) {
    const pads = getArenaJumpPads(theme);
    if (pads.length === 0) return;
    for (let idx = 0; idx < pads.length; idx++) {
      const pad = pads[idx];
      const padHalfW = pad.w * 0.5;
      const padG = new THREE.Group();
      padG.position.set(pad.x, pad.y, 0);

      const base = new THREE.Mesh(new THREE.CylinderGeometry(padHalfW * 0.92, padHalfW * 1.05, 0.12, 16), darkMetalMat);
      base.position.y = 0.06;
      padG.add(base);

      const springPlate = new THREE.Mesh(
        new THREE.CylinderGeometry(padHalfW * 0.72, padHalfW * 0.78, 0.07, 16),
        new THREE.MeshBasicMaterial({ color: 0x22d3ee }),
      );
      springPlate.position.y = 0.14;
      padG.add(springPlate);

      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(padHalfW * 0.65, 0.036, 8, 22),
        new THREE.MeshBasicMaterial({ color: 0xfde047 }),
      );
      ring.rotation.x = Math.PI * 0.5;
      ring.position.y = 0.24;
      padG.add(ring);
      jumpPadRings.push({ mesh: ring, baseY: 0.24, phase: idx * 1.7 });

      const glow = new THREE.Sprite(new THREE.SpriteMaterial({
        map: textures.glowSprite,
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.2,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      glow.position.set(0, 0.42, 0);
      glow.scale.set(padHalfW * 1.9, 1.0, 1);
      padG.add(glow);

      decorGroup.add(padG);
    }
  }

  function addStrut(
    targetGroup: THREE.Group,
    a: THREE.Vector3,
    b: THREE.Vector3,
    thickness: number,
    mat: THREE.Material,
  ) {
    const dir = new THREE.Vector3().subVectors(b, a);
    const len = dir.length();
    if (len < 0.01) return;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(thickness, len, thickness), mat);
    mesh.position.copy(a).addScaledVector(dir, 0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    targetGroup.add(mesh);
  }

  // Sculpted distant floating sky islands with waterfalls, trees/crystals, and bobbing rock fragments
  function addFloatingSatelliteIsland(
    x: number,
    y: number,
    z: number,
    radius: number,
    depth: number,
    topMat: THREE.Material,
    accent: 'pine' | 'blossom' | 'crystal' | 'ruin' | 'cyber' | 'magma',
    withWaterfall = false,
  ) {
    const island = new THREE.Group();
    island.position.set(x, y, z);

    // Tapered faceted rock spire underside
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 0.16, depth, 7), rockMat);
    cone.position.y = -depth * 0.5 - 0.18;
    island.add(cone);

    // Sculpted rim boulders
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2 + x * 0.15;
      const crag = new THREE.Mesh(new THREE.DodecahedronGeometry(radius * 0.34, 0), rockMat);
      crag.position.set(Math.cos(ang) * radius * 0.62, -depth * 0.28, Math.sin(ang) * radius * 0.52);
      crag.scale.set(1.15, 0.85, 0.9);
      island.add(crag);
    }

    // Lush/themed top cap slightly overhanging the stone
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.07, radius * 0.98, 0.44, 8), topMat);
    cap.position.y = 0;
    island.add(cap);

    // Thematic landmark perched atop the floating island
    if (accent === 'pine' || accent === 'blossom') {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 1.3, 6), timberPostMat);
      trunk.position.set(-radius * 0.22, 0.82, 0);
      island.add(trunk);
      const crownMat = accent === 'blossom' ? cherryBlossomMat : foliageMat;
      const crown1 = new THREE.Mesh(new THREE.DodecahedronGeometry(radius * 0.42, 0), crownMat);
      crown1.scale.set(1.25, 0.72, 1.0);
      crown1.position.set(-radius * 0.22, 1.65, 0);
      island.add(crown1);
      const crown2 = new THREE.Mesh(new THREE.DodecahedronGeometry(radius * 0.28, 0), crownMat);
      crown2.scale.set(1.15, 0.75, 0.95);
      crown2.position.set(radius * 0.25, 1.12, 0.15);
      island.add(crown2);
    } else if (accent === 'crystal') {
      for (const [ox, h, rot, mat] of [[-0.4, 2.2, 0.18, crystalGlowMat], [0.35, 1.6, -0.22, cyanCrystalMat]] as const) {
        const shard = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.18, h, 5), mat);
        shard.position.set(ox * radius * 0.5, 0.2 + h * 0.45, 0);
        shard.rotation.z = rot;
        island.add(shard);
      }
    } else if (accent === 'ruin') {
      for (const ox of [-radius * 0.32, radius * 0.32]) {
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.85, 0.32), sandstoneMat);
        col.position.set(ox, 1.1, 0);
        island.add(col);
      }
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.92, 0.28, 0.42), bronzeMat);
      lintel.position.set(0, 2.08, 0);
      island.add(lintel);
    } else if (accent === 'cyber') {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.58, 0.08, 8, 22), cyanNeonMat);
      ring.position.set(0, 1.35, 0);
      rotatingBeacons.push(ring);
      island.add(ring);
    } else if (accent === 'magma') {
      const spire = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.45, 2.3, 6), rockMat);
      spire.position.set(0, 1.25, 0);
      island.add(spire);
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({
        map: textures.glowSprite, color: 0xff6b00, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false,
      }));
      glow.position.set(0, 1.5, 0); glow.scale.set(radius * 1.6, radius * 1.6, 1); island.add(glow);
    }

    // Cascading sky waterfall + plunge mist
    if (withWaterfall) {
      const fallLen = depth * 1.45 + 3.2;
      const fallMat = accent === 'magma' ? orangeRimMat : accent === 'crystal' ? cyanCrystalMat : waterfallMat;
      const fall = new THREE.Mesh(new THREE.PlaneGeometry(radius * 0.32, fallLen), fallMat);
      fall.position.set(radius * 0.52, -fallLen * 0.5 + 0.12, radius * 0.26);
      island.add(fall);
      const mist = new THREE.Sprite(new THREE.SpriteMaterial({
        map: textures.glowSprite,
        color: accent === 'magma' ? 0xfb923c : 0xcbe4f5,
        transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false,
      }));
      mist.position.set(radius * 0.52, -fallLen + 0.4, radius * 0.28);
      mist.scale.set(radius * 1.2, radius * 0.9, 1);
      island.add(mist);
    }

    decorGroup.add(island);
    floatingChunks.push({
      mesh: island,
      baseY: y,
      amp: 0.22 + (Math.abs(x) % 3) * 0.06,
      speed: 0.55 + (Math.abs(z) % 5) * 0.08,
      phase: x * 0.4 + z * 0.2,
      spin: 0,
    });
  }

  function addOrbitingRockChunks(halfW: number, accentColor = 0xfde68a) {
    const specs: [number, number, number, number][] = [
      [-halfW - 1.55, -1.9, -0.6, 0.52],
      [-halfW + 1.2, -4.15, 0.8, 0.46],
      [-2.8, -5.65, -0.4, 0.56],
      [3.1, -5.4, 0.5, 0.5],
      [halfW - 1.1, -3.95, -0.7, 0.48],
      [halfW + 1.6, -1.75, 0.4, 0.54],
    ];
    for (let i = 0; i < specs.length; i++) {
      const [cx, cy, cz, rad] = specs[i];
      const chunk = new THREE.Mesh(new THREE.DodecahedronGeometry(rad, 0), rockMat);
      chunk.scale.set(1.18, 0.78, 0.85);
      chunk.position.set(cx, cy, cz);
      chunk.rotation.set(i * 0.7, i * 1.1, i * 0.4);
      deckGroup.add(chunk);
      floatingChunks.push({
        mesh: chunk,
        baseY: cy,
        amp: 0.26 + (i % 3) * 0.09,
        speed: 1.05 + (i % 4) * 0.22,
        phase: i * 1.25,
        spin: (i % 2 === 0 ? 1 : -1) * 0.32,
      });
    }
    const coreGlow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: textures.glowSprite, color: accentColor, transparent: true, opacity: 0.14, blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    coreGlow.position.set(0, -5.4, -0.4);
    coreGlow.scale.set(6.4, 3.2, 1);
    deckGroup.add(coreGlow);
  }

  function rebuildMapGeometry(theme: ArenaTheme) {
    if (builtTheme === theme) return;
    builtTheme = theme;
    activeTheme = theme;
    rotatingBeacons = [];
    spinningRotorsZ = [];
    glidingProps = [];
    floatingChunks = [];
    jumpPadRings = [];
    platformGroups = [];

    clearGroup(deckGroup);
    clearGroup(platGroup);
    clearGroup(decorGroup);

    const halfW = getArenaHalfWidth(theme);
    const segments = getArenaFloorSegments(theme);
    const plats = getArenaPlatforms(theme, 0);
    magmaSeaVisible = theme === 'welt_gipfel';
    magmaSea.visible = magmaSeaVisible;
    magmaGlowLight.intensity = magmaSeaVisible ? 7.5 : 0;

    let deckHeight = 0.56;

    // --- 1. COHESIVE ISLAND ARCHITECTURE & OVERHAULED 3D BACKGROUNDS PER MAP ---
    if (theme === 'wolken_dojo') {
      deckHeight = 0.58;
      const deck = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2 + 0.12, deckHeight, 6.26), woodDeckMat);
      deck.position.set(0, -deckHeight * 0.5, 0); deck.receiveShadow = true; deckGroup.add(deck);
      const fascia = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2 + 0.32, 0.18, 6.52), bronzeMat);
      fascia.position.set(0, -deckHeight * 0.42, 0); deckGroup.add(fascia);

      const turfRim = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2 + 0.48, 0.24, 6.66), emeraldTurfMat);
      turfRim.position.set(0, -0.72, 0); deckGroup.add(turfRim);
      for (let tx = -halfW + 0.8; tx <= halfW - 0.8; tx += 2.2) {
        const mossTuft = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46 + (Math.abs(tx) % 3) * 0.08, 0), emeraldTurfMat);
        mossTuft.scale.set(1.4, 0.55, 0.72);
        mossTuft.position.set(tx, -0.82, 3.28);
        deckGroup.add(mossTuft);
      }

      const stoneBase = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2 - 0.4, 1.25, 5.75), rockMat);
      stoneBase.position.set(0, -1.36, 0); deckGroup.add(stoneBase);
      const midStratum = new THREE.Mesh(new THREE.CylinderGeometry(halfW * 0.94, halfW * 0.62, 2.35, 9), rockMat);
      midStratum.scale.set(1.02, 1, 0.46); midStratum.position.set(0, -2.95, 0); deckGroup.add(midStratum);
      const islandSpire = new THREE.Mesh(new THREE.CylinderGeometry(halfW * 0.6, 1.15, 3.9, 7), rockMat);
      islandSpire.scale.set(1, 1, 0.44); islandSpire.position.set(0, -5.65, 0); deckGroup.add(islandSpire);
      for (const [sx, sy, rad] of [
        [-6.6, -2.15, 1.85], [6.6, -2.1, 1.9], [-3.4, -3.55, 2.15], [3.5, -3.45, 2.05], [0, -4.6, 1.75],
      ] as const) {
        const crag = new THREE.Mesh(new THREE.DodecahedronGeometry(rad, 0), rockMat);
        crag.scale.set(1.18, 0.92, 0.64);
        crag.position.set(sx, sy, -0.1);
        deckGroup.add(crag);
      }
      for (const side of [-1, 1] as const) {
        const fall = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 8.8), waterfallMat);
        fall.position.set(side * (halfW - 1.35), -4.95, -2.85);
        deckGroup.add(fall);
        const splash = new THREE.Sprite(new THREE.SpriteMaterial({
          map: textures.glowSprite, color: 0xcbe4f5, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false,
        }));
        splash.position.set(side * (halfW - 1.35), -1.05, -2.75);
        splash.scale.set(1.9, 1.4, 1);
        deckGroup.add(splash);
        const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.05, 6), darkMetalMat);
        chain.position.set(side * (halfW - 0.15), -1.18, 2.85);
        deckGroup.add(chain);
        const underLantern = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), warmLanternMat);
        underLantern.scale.set(0.9, 1.25, 0.9);
        underLantern.position.set(side * (halfW - 0.15), -1.85, 2.85);
        deckGroup.add(underLantern);
        const uHalo = new THREE.Sprite(new THREE.SpriteMaterial({
          map: textures.glowSprite, color: 0xfbbf24, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false,
        }));
        uHalo.position.set(side * (halfW - 0.15), -1.85, 2.85); uHalo.scale.set(1.4, 1.4, 1); deckGroup.add(uHalo);
      }
      addOrbitingRockChunks(halfW, 0xfde68a);

      // Rear timber balustrade & twin lantern watchtowers
      const railTop = new THREE.Mesh(new THREE.BoxGeometry(halfW * 1.92, 0.14, 0.2), timberPostMat);
      railTop.position.set(0, 1.12, -2.98); decorGroup.add(railTop);
      const railMid = new THREE.Mesh(new THREE.BoxGeometry(halfW * 1.92, 0.08, 0.14), bronzeMat);
      railMid.position.set(0, 0.58, -2.98); decorGroup.add(railMid);
      for (let rx = -halfW + 1.2; rx <= halfW - 1.2; rx += 2.8) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.32, 0.24), timberPostMat);
        post.position.set(rx, 0.58, -2.98); decorGroup.add(post);
      }
      for (const s of [-1, 1]) {
        const poleX = s * (halfW - 0.55);
        const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.34, 0.56), rockMat);
        plinth.position.set(poleX, 0.17, -2.86); decorGroup.add(plinth);
        const pole = new THREE.Mesh(new THREE.BoxGeometry(0.22, 4.9, 0.22), timberPostMat);
        pole.position.set(poleX, 2.6, -2.86); decorGroup.add(pole);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.16, 0.2), bronzeMat);
        arm.position.set(poleX - s * 0.32, 4.98, -2.86); decorGroup.add(arm);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.34, 6), bronzeMat);
        cap.position.set(poleX - s * 0.6, 5.26, -2.86); decorGroup.add(cap);
        const lantern = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.52, 0.38), warmLanternMat);
        lantern.position.set(poleX - s * 0.6, 4.86, -2.86); decorGroup.add(lantern);
        const halo = new THREE.Sprite(new THREE.SpriteMaterial({
          map: textures.glowSprite, color: 0xfbbf24, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false,
        }));
        halo.position.set(poleX - s * 0.6, 4.86, -2.86); halo.scale.set(1.75, 1.75, 1); decorGroup.add(halo);
      }

      // Background Grand Sky Archway + Tiered Pavilion Towers + Windmill Island
      const skyPavMat = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.62 });
      const goldRoofMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.35, metalness: 0.55 });
      for (const [px, py, pz] of [[-12.5, -1.2, -11.5], [12.5, -0.6, -11.5]] as const) {
        const base = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 1.4, 4.2, 8), rockMat);
        base.position.set(px, py - 2.2, pz); decorGroup.add(base);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(3.0, 2.8, 0.4, 8), emeraldTurfMat);
        cap.position.set(px, py, pz); decorGroup.add(cap);
        const hall = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.1, 2.4), skyPavMat);
        hall.position.set(px, py + 1.25, pz); decorGroup.add(hall);
        const roof1 = new THREE.Mesh(new THREE.ConeGeometry(2.6, 1.1, 4), goldRoofMat);
        roof1.rotation.y = Math.PI * 0.25; roof1.position.set(px, py + 2.75, pz); decorGroup.add(roof1);
        const roof2 = new THREE.Mesh(new THREE.ConeGeometry(1.75, 1.0, 4), goldRoofMat);
        roof2.rotation.y = Math.PI * 0.25; roof2.position.set(px, py + 3.65, pz); decorGroup.add(roof2);
      }

      // Sculpted floating sky archipelago with cherry blossoms, pines & plunging waterfalls
      addFloatingSatelliteIsland(-16.2, 2.2, -16.2, 3.2, 4.8, emeraldTurfMat, 'blossom', true);
      addFloatingSatelliteIsland(15.8, 3.1, -16.8, 3.0, 4.6, emeraldTurfMat, 'pine', true);
      addFloatingSatelliteIsland(-23.5, 5.6, -24.0, 3.8, 5.6, emeraldTurfMat, 'pine', true);
      addFloatingSatelliteIsland(22.5, -0.8, -21.5, 2.9, 4.4, emeraldTurfMat, 'blossom', false);
      addFloatingSatelliteIsland(0.5, 7.2, -26.0, 2.8, 4.2, emeraldTurfMat, 'blossom', true);

      // Animated high-altitude Sky Glider Boat drifting gracefully in the distance
      const skyBoat = new THREE.Group();
      const hull = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.55, 1.1), timberPostMat);
      const sail = new THREE.Mesh(new THREE.ConeGeometry(1.2, 2.2, 3), paperMat);
      sail.position.set(0, 1.45, 0); sail.scale.set(0.9, 1, 0.2);
      const lanternB = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), warmLanternMat);
      lanternB.position.set(1.6, 0.2, 0);
      skyBoat.add(hull, sail, lanternB);
      skyBoat.position.set(-20, 6.4, -20.5);
      decorGroup.add(skyBoat);
      glidingProps.push({ mesh: skyBoat, minX: -28, maxX: 28, speed: 1.5, baseY: 6.4, bobAmp: 0.35, phase: 0.4 });

      // Multi-layered mist mountains on horizon
      const nearRidgeMat = new THREE.MeshStandardMaterial({ color: 0x2f4669, roughness: 0.94, flatShading: true });
      const distRidgeMat = new THREE.MeshStandardMaterial({ color: 0x4b6894, roughness: 0.96, flatShading: true });
      for (const [mx, mh, mr, mz, far] of [
        [-28, 16, 10, -29, false], [-15, 21, 12, -33, true], [-3, 18, 11, -37, true], [9, 23, 12.5, -35, true], [21, 19, 10.5, -32, false], [31, 15, 9, -29, false],
      ] as const) {
        const peak = new THREE.Mesh(new THREE.ConeGeometry(mr, mh, 6), far ? distRidgeMat : nearRidgeMat);
        peak.position.set(mx, mh * 0.5 - 10.5, mz);
        peak.rotation.y = mx * 0.14;
        decorGroup.add(peak);
      }
      const sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({
        map: textures.glowSprite, color: 0xffedd5, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false,
      }));
      sunHalo.position.set(-18, 10.8, -37); sunHalo.scale.set(9.5, 9.5, 1); decorGroup.add(sunHalo);
    } else if (theme === 'skizzen_plateau') {
      deckHeight = 0.34;
      for (const seg of segments) {
        const sw = seg.w;
        const sc = seg.x;
        const sheet = new THREE.Mesh(new THREE.BoxGeometry(sw + 0.08, deckHeight, 6.2), paperDeckMat);
        sheet.position.set(sc, -deckHeight * 0.5, 0); sheet.receiveShadow = true; deckGroup.add(sheet);
        const coverBoard = new THREE.Mesh(new THREE.BoxGeometry(sw + 0.28, 0.24, 6.5), studioCoverMat);
        coverBoard.position.set(sc, -0.46, 0); deckGroup.add(coverBoard);
        const woodBlock = new THREE.Mesh(new THREE.BoxGeometry(sw - 0.15, 0.56, 5.4), oakDeskMat);
        woodBlock.position.set(sc, -0.86, 0); deckGroup.add(woodBlock);
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.7, 5.4, 1.1), darkMetalMat);
        leg.position.set(sc, -3.7, -0.8); deckGroup.add(leg);
      }

      // Expanded Giant Artist Desk Surface underneath
      const deskPlane = new THREE.Mesh(new THREE.BoxGeometry(58, 0.6, 26), oakDeskMat);
      deskPlane.position.set(0, -1.65, -8.5); decorGroup.add(deskPlane);

      // Upright Spiral Sketchbook Canvas
      const backCover = new THREE.Mesh(new THREE.BoxGeometry(40.0, 17.5, 0.35), studioCoverMat);
      backCover.position.set(0, 7.8, -10.8); decorGroup.add(backCover);
      const backPage = new THREE.Mesh(new THREE.PlaneGeometry(39.0, 16.8), paperMat);
      backPage.position.set(0, 7.8, -10.52); decorGroup.add(backPage);
      for (let i = 0; i < 13; i++) {
        const line = new THREE.Mesh(new THREE.PlaneGeometry(37, 0.055), blueRuleMat);
        line.position.set(0, 0.4 + i * 1.18, -10.42); decorGroup.add(line);
      }
      const margin = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 16.8), pinkMarginMat);
      margin.position.set(-12.2, 7.8, -10.36); decorGroup.add(margin);

      // Spiral rings along deck edge
      const spineBar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 5.8, 10), darkMetalMat);
      spineBar.rotation.x = Math.PI * 0.5;
      spineBar.position.set(-halfW - 0.36, -0.35, 0);
      decorGroup.add(spineBar);
      for (let r = 0; r < 9; r++) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.07, 8, 18, Math.PI * 1.45), darkMetalMat);
        ring.position.set(-halfW - 0.18, -0.18, -2.4 + r * 0.6);
        ring.rotation.y = Math.PI * 0.5;
        decorGroup.add(ring);
      }

      // Giant Drafting Pencil + Geometric Set-Square + Wooden Artist Palette
      const pencil = new THREE.Group();
      pencil.add(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 8.6, 6), new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45, metalness: 0.08 })));
      const ferrule = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.5, 10), chromeMat);
      ferrule.position.y = -4.45; pencil.add(ferrule);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.9, 6), new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.8 }));
      tip.position.y = 4.75; pencil.add(tip);
      const lead = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.32, 6), inkLineMat);
      lead.position.y = 5.1; pencil.add(lead);
      const eraser = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.66, 10), new THREE.MeshStandardMaterial({ color: 0xfb7185, roughness: 0.85 }));
      eraser.position.y = -4.98; pencil.add(eraser);
      pencil.rotation.z = Math.PI * 0.5; pencil.rotation.y = -0.22;
      pencil.position.set(5.4, -0.9, -6.8); decorGroup.add(pencil);

      const ruler = new THREE.Mesh(new THREE.BoxGeometry(1.15, 7.6, 0.14), oakDeskMat);
      ruler.position.set(-11.2, 3.1, -9.5); ruler.rotation.x = -0.18; ruler.rotation.z = 0.14;
      decorGroup.add(ruler);

      // Large Drafting Triangle + Artist Paint Palette with bright color dabs
      const palette = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 0.18, 18), oakDeskMat);
      palette.rotation.x = Math.PI * 0.38;
      palette.position.set(-7.5, 0.45, -8.2); decorGroup.add(palette);
      for (const [dx, dy, pCol] of [
        [-1.1, 0.7, 0xef4444], [0.0, 1.1, 0x3b82f6], [1.1, 0.6, 0xfacc15], [-0.9, -0.5, 0x10b981], [0.9, -0.5, 0xa855f7],
      ] as const) {
        const dab = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.12, 10), new THREE.MeshBasicMaterial({ color: pCol }));
        dab.position.set(dx, 0.14, dy * 0.85);
        palette.add(dab);
      }

      const inkBottle = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.78, 1.15, 12), studioCoverMat);
      inkBottle.position.set(-13.4, -0.78, -7.2); decorGroup.add(inkBottle);
      const inkNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.38, 0.38, 12), inkLineMat);
      inkNeck.position.set(-13.4, -0.05, -7.2); decorGroup.add(inkNeck);

      const brushCup = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.66, 1.9, 14), chromeMat);
      brushCup.position.set(13.2, -0.45, -7.4); decorGroup.add(brushCup);
      for (const [bx, rot, col] of [[-0.22, 0.14, 0xe11d48], [0.06, -0.08, 0x0284c7], [0.26, -0.18, 0x10b981]] as const) {
        const marker = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 2.8, 8), new THREE.MeshStandardMaterial({ color: col, roughness: 0.4 }));
        marker.position.set(13.2 + bx, 0.65, -7.4); marker.rotation.z = rot; decorGroup.add(marker);
      }

      const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.25, 0.36, 16), darkMetalMat);
      lampBase.position.set(16.2, -1.18, -7.8); decorGroup.add(lampBase);
      addStrut(decorGroup, new THREE.Vector3(16.2, -1.0, -7.8), new THREE.Vector3(17.6, 4.4, -7.8), 0.18, darkMetalMat);
      addStrut(decorGroup, new THREE.Vector3(17.6, 4.4, -7.8), new THREE.Vector3(14.0, 7.6, -7.2), 0.16, darkMetalMat);
      const lampShade = new THREE.Mesh(new THREE.ConeGeometry(1.25, 1.5, 16), studioCoverMat);
      lampShade.position.set(13.4, 7.2, -7.0); lampShade.rotation.z = 0.72; decorGroup.add(lampShade);
      const lampGlow = new THREE.Sprite(new THREE.SpriteMaterial({
        map: textures.glowSprite, color: 0xfef3c7, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false,
      }));
      lampGlow.position.set(12.6, 6.4, -6.8); lampGlow.scale.set(3.0, 3.0, 1); decorGroup.add(lampGlow);

      // Gliding white Origami Paper Airplane soaring smoothly across the sketchbook backdrop!
      const glider = new THREE.Group();
      const wingL = new THREE.Mesh(new THREE.ConeGeometry(0.65, 2.4, 3), paperMat);
      wingL.rotation.z = -Math.PI * 0.5; wingL.scale.set(0.32, 1.0, 1.15);
      const keel = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.28, 0.06), blueRuleMat);
      glider.add(wingL, keel);
      glider.position.set(-16, 7.8, -6.5);
      decorGroup.add(glider);
      glidingProps.push({ mesh: glider, minX: -24, maxX: 24, speed: 3.6, baseY: 7.8, bobAmp: 0.45, phase: 0 });
    } else if (theme === 'bade_halle') {
      deckHeight = 0.68;
      const slab = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2 + 0.12, deckHeight, 6.2), marbleDeckMat);
      slab.position.set(0, -deckHeight * 0.5, 0); slab.receiveShadow = true; deckGroup.add(slab);
      const fascia = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2 + 0.28, 0.14, 6.38), chromeMat);
      fascia.position.set(0, -0.34, 0); deckGroup.add(fascia);
      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(halfW * 0.84, halfW * 0.56, 3.2, 18), galleryMarbleMat);
      plinth.scale.set(1, 1, 0.36); plinth.position.set(0, -2.32, 0); deckGroup.add(plinth);
      const accentStrip = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2 + 0.24, 0.08, 0.1), new THREE.MeshBasicMaterial({ color: 0x0284c7 }));
      accentStrip.position.set(0, -0.18, 3.25); deckGroup.add(accentStrip);

      const rearPlinth = new THREE.Mesh(new THREE.BoxGeometry(27.5, 1.5, 3.2), galleryMarbleMat);
      rearPlinth.position.set(0, -0.75, -6.2); decorGroup.add(rearPlinth);
      for (const cx of [-11.4, -5.6, 5.6, 11.4]) {
        const colBase = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.55, 1.2), chromeMat);
        colBase.position.set(cx, 0.27, -6.0); decorGroup.add(colBase);
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 7.2, 16), galleryMarbleMat);
        col.position.set(cx, 3.85, -6.0); decorGroup.add(col);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.38, 1.2), chromeMat);
        cap.position.set(cx, 7.55, -6.0); decorGroup.add(cap);
      }
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(24.6, 0.42, 0.9), chromeMat);
      lintel.position.set(0, 7.85, -6.0); decorGroup.add(lintel);
      for (const [sx, rad] of [[-8.5, 2.9], [0, 5.6], [8.5, 2.9]] as const) {
        const arch = new THREE.Mesh(new THREE.TorusGeometry(rad, 0.18, 12, 32, Math.PI), chromeMat);
        arch.position.set(sx, 7.95, -6.0); decorGroup.add(arch);
      }

      // Grand reflecting basin + tiered marble water fountain + sunlit gallery cupola
      const basinFloor = new THREE.Mesh(new THREE.PlaneGeometry(76, 36), new THREE.MeshStandardMaterial({
        color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.22, roughness: 0.08, metalness: 0.72,
      }));
      basinFloor.rotation.x = -Math.PI * 0.5;
      basinFloor.position.set(0, -3.9, -13); decorGroup.add(basinFloor);

      // Center Courtyard Fountain Spire & Halo
      const fPoolRim = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.6, 0.55, 20), galleryMarbleMat);
      fPoolRim.position.set(0, -3.6, -10.8); decorGroup.add(fPoolRim);
      const fJet = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.72, 4.8, 12), waterfallMat);
      fJet.position.set(0, -1.2, -10.8); decorGroup.add(fJet);
      const fCrown = new THREE.Sprite(new THREE.SpriteMaterial({
        map: textures.glowSprite, color: 0xcbe4f5, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false,
      }));
      fCrown.position.set(0, 1.35, -10.8); fCrown.scale.set(2.4, 1.8, 1); decorGroup.add(fCrown);

      // Far Marble Rotunda & Side Cypress Gardens (cooler slate-marble backdrop for crisp foreground figure-ground contrast)
      const rearWallMat = new THREE.MeshStandardMaterial({ color: 0x7a8fa6, roughness: 0.72, metalness: 0.04, envMapIntensity: 0.14 });
      const backWall = new THREE.Mesh(new THREE.BoxGeometry(44, 10.5, 1.4), rearWallMat);
      backWall.position.set(0, 1.2, -17.5); decorGroup.add(backWall);
      const backCornice = new THREE.Mesh(new THREE.BoxGeometry(45, 0.65, 1.8), chromeMat);
      backCornice.position.set(0, 6.6, -17.5); decorGroup.add(backCornice);
      for (const ux of [-13.6, 13.6]) {
        const ped = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.4, 1.5), galleryMarbleMat);
        ped.position.set(ux, -0.7, -6.2); decorGroup.add(ped);
        const urn = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.34, 1.15, 12), bronzeMat);
        urn.position.set(ux, 0.55, -6.2); decorGroup.add(urn);
        const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xd97706, emissiveIntensity: 0.4, metalness: 0.85, roughness: 0.2 }));
        orb.position.set(ux, 1.75, -6.2);
        rotatingBeacons.push(orb);
        decorGroup.add(orb);
      }
      for (const cx of [-18.5, -15.5, 15.5, 18.5]) {
        const cypress = new THREE.Mesh(new THREE.ConeGeometry(0.95, 5.2, 8), foliageMat);
        cypress.position.set(cx, -1.2, -13.5); decorGroup.add(cypress);
      }
    } else if (theme === 'neon_klippe') {
      deckHeight = 0.56;
      for (const seg of segments) {
        const sw = seg.w;
        const sc = seg.x;
        const deck = new THREE.Mesh(new THREE.BoxGeometry(sw + 0.08, deckHeight, 6.2), cyberDeckMat);
        deck.position.set(sc, -deckHeight * 0.5, 0); deck.receiveShadow = true; deckGroup.add(deck);
        const glowTrim = new THREE.Mesh(new THREE.BoxGeometry(sw + 0.2, 0.08, 6.38), cyanNeonMat);
        glowTrim.position.set(sc, -0.30, 0); deckGroup.add(glowTrim);
        const subChassis = new THREE.Mesh(new THREE.BoxGeometry(sw * 0.84, 0.68, 4.4), darkMetalMat);
        subChassis.position.set(sc, -0.92, 0); deckGroup.add(subChassis);
        const thrusterRing = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.68, 0.44, 12), chromeMat);
        thrusterRing.position.set(sc, -1.48, 0); deckGroup.add(thrusterRing);
        const thrusterGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.4, 0.2, 12), cyanNeonMat);
        thrusterGlow.position.set(sc, -1.72, 0); deckGroup.add(thrusterGlow);
      }

      // Twin Neon Gantry Arches + Elevated Monorail Skyway with gliding Cyber-Train!
      const magentaNeon = new THREE.MeshBasicMaterial({ color: 0xe879f9 });
      for (const [px, h] of [[-12.8, 11.8], [-7.4, 9.8], [7.4, 9.8], [12.8, 11.8]]) {
        const tower = new THREE.Mesh(new THREE.BoxGeometry(1.15, h, 1.15), darkMetalMat);
        tower.position.set(px, h * 0.5 - 3.6, -12.4); decorGroup.add(tower);
        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.1, h - 0.8, 1.22), cyanNeonMat);
        strip.position.set(px + (px < 0 ? 0.58 : -0.58), h * 0.5 - 3.6, -12.4); decorGroup.add(strip);
      }
      for (const gx of [-10.1, 10.1]) {
        const archRing = new THREE.Mesh(new THREE.TorusGeometry(2.7, 0.14, 8, 22, Math.PI), darkMetalMat);
        archRing.position.set(gx, 5.4, -12.4); decorGroup.add(archRing);
        const archGlow = new THREE.Mesh(new THREE.TorusGeometry(2.44, 0.055, 6, 22, Math.PI), magentaNeon);
        archGlow.position.set(gx, 5.4, -12.32); decorGroup.add(archGlow);
      }

      // Elevated Sky-Rail Beam + Sleek Animated Neon Sky-Train
      const railBeam = new THREE.Mesh(new THREE.BoxGeometry(68, 0.34, 0.48), darkMetalMat);
      railBeam.position.set(0, 1.85, -14.8); decorGroup.add(railBeam);
      const railLine = new THREE.Mesh(new THREE.BoxGeometry(68, 0.08, 0.54), cyanNeonMat);
      railLine.position.set(0, 1.85, -14.8); decorGroup.add(railLine);
      const skyTrain = new THREE.Group();
      const trainBody = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.72, 0.78), darkMetalMat);
      const trainStripe = new THREE.Mesh(new THREE.BoxGeometry(6.9, 0.16, 0.84), cyanNeonMat);
      const trainWindshield = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.42, 0.84), magentaNeon);
      trainWindshield.position.set(2.9, 0.1, 0);
      skyTrain.add(trainBody, trainStripe, trainWindshield);
      skyTrain.position.set(-20, 2.38, -14.8);
      decorGroup.add(skyTrain);
      glidingProps.push({ mesh: skyTrain, minX: -32, maxX: 32, speed: 6.5, baseY: 2.38, bobAmp: 0, phase: 0 });

      // Deep layered cyberpunk megacity skyline + rooftop spires + dual rotating holo-rings
      for (const [bx, bw, bh, bz, useMag] of [
        [-26, 3.8, 22, -21, true], [-20.5, 3.6, 28, -24, false], [-14.8, 4.4, 34, -28, true], [-8.8, 3.6, 24, -24, false],
        [-2.4, 4.6, 31, -29, true], [4.6, 3.9, 27, -25, false], [11.2, 4.6, 33, -28, true],
        [18.2, 3.8, 26, -24, false], [24.8, 4.2, 23, -21, true],
      ] as const) {
        const bldg = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bw * 0.8), darkMetalMat);
        bldg.position.set(bx, bh * 0.5 - 12.0, bz); decorGroup.add(bldg);
        const topY = bh - 12.0;
        const neonBand = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.16, 0.26, bw * 0.86), useMag ? magentaNeon : cyanNeonMat);
        neonBand.position.set(bx, topY - 0.8, bz); decorGroup.add(neonBand);
        const midBand = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.12, 0.16, bw * 0.84), useMag ? cyanNeonMat : magentaNeon);
        midBand.position.set(bx, topY - 5.2, bz); decorGroup.add(midBand);
        if (bh >= 28) {
          const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.18, 4.2, 6), chromeMat);
          spire.position.set(bx, topY + 2.1, bz); decorGroup.add(spire);
        }
      }
      const centerHoloRing = new THREE.Mesh(new THREE.TorusGeometry(4.4, 0.08, 8, 28), cyanNeonMat);
      centerHoloRing.position.set(0, 6.2, -19.5);
      rotatingBeacons.push(centerHoloRing); decorGroup.add(centerHoloRing);
      const innerHoloRing = new THREE.Mesh(new THREE.TorusGeometry(3.1, 0.06, 8, 24), magentaNeon);
      innerHoloRing.position.set(0, 6.2, -19.5);
      spinningRotorsZ.push({ mesh: innerHoloRing, speed: -0.9 }); decorGroup.add(innerHoloRing);

      addFloatingSatelliteIsland(-17.5, 4.4, -16.5, 2.3, 3.2, cyberDeckMat, 'cyber', false);
      addFloatingSatelliteIsland(17.5, 4.8, -16.8, 2.4, 3.4, cyberDeckMat, 'cyber', false);
      addOrbitingRockChunks(halfW, 0x00f2ff);
    } else if (theme === 'sturm_zitadelle') {
      deckHeight = 0.46;
      const deck = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2 + 0.12, deckHeight, 6.0), steelDeckMat);
      deck.position.set(0, -deckHeight * 0.5, 0); deck.receiveShadow = true; deckGroup.add(deck);
      const lowerChord = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2 - 0.8, 0.34, 4.2), darkMetalMat);
      lowerChord.position.set(0, -3.9, 0); deckGroup.add(lowerChord);

      for (let x = -halfW + 1.2; x <= halfW - 1.1; x += 3.0) {
        for (const bz of [-1.85, 1.85]) {
          const beam = new THREE.Mesh(new THREE.BoxGeometry(0.42, 6.2, 0.42), darkMetalMat);
          beam.position.set(x, -3.3, bz); deckGroup.add(beam);
        }
        if (x + 3.0 <= halfW - 1.0) {
          addStrut(deckGroup, new THREE.Vector3(x, -0.45, -1.85), new THREE.Vector3(x + 3.0, -3.75, -1.85), 0.16, hazardMat);
        }
      }
      for (const s of [-1, 1]) {
        const warn = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.24, 6.18), hazardMat);
        warn.position.set(s * (halfW - 0.28), -0.34, 0); deckGroup.add(warn);
        const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 9.6, 8), darkMetalMat);
        mast.position.set(s * (halfW - 1.2), 2.5, -3.2); decorGroup.add(mast);
        const beacon = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.3, 0.3), new THREE.MeshBasicMaterial({ color: 0xf97316 }));
        beacon.position.set(s * (halfW - 1.2), 7.35, -3.2); decorGroup.add(beacon);
        const searchBeam = new THREE.Mesh(
          new THREE.ConeGeometry(1.4, 9.5, 10, 1, true),
          new THREE.MeshBasicMaterial({ color: 0xfef3c7, transparent: true, opacity: 0.14, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
        );
        searchBeam.rotation.z = Math.PI * 0.5; searchBeam.position.set(4.8, 0, 0);
        beacon.add(searchBeam);
        rotatingBeacons.push(beacon);
        const bGlow = new THREE.Sprite(new THREE.SpriteMaterial({
          map: textures.glowSprite, color: 0xf97316, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false,
        }));
        bGlow.position.set(s * (halfW - 1.2), 7.35, -3.2); bGlow.scale.set(1.9, 1.9, 1); decorGroup.add(bGlow);

        // Smokestacks + Giant Rotating Storm Wind Turbines
        const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.45, 14.5, 10), darkMetalMat);
        stack.position.set(s * 13.4, 1.8, -12.8); decorGroup.add(stack);
        const stackBand = new THREE.Mesh(new THREE.CylinderGeometry(0.98, 1.02, 0.48, 10), hazardMat);
        stackBand.position.set(s * 13.4, 8.0, -12.8); decorGroup.add(stackBand);

        const turbHub = new THREE.Group();
        turbHub.position.set(s * 16.5, 6.2, -16.0);
        const turbPole = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.52, 14.5, 8), darkMetalMat);
        turbPole.position.set(s * 16.5, -1.0, -16.4); decorGroup.add(turbPole);
        for (let b = 0; b < 3; b++) {
          const blade = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.8, 0.12), chromeMat);
          blade.geometry.translate(0, 1.9, 0);
          blade.rotation.z = (b / 3) * Math.PI * 2;
          turbHub.add(blade);
        }
        decorGroup.add(turbHub);
        spinningRotorsZ.push({ mesh: turbHub, speed: s * 1.4 });
      }
      // Heavy Overhead Foundry Gantry Crane + Furnace Glow Core
      const gantryCross = new THREE.Mesh(new THREE.BoxGeometry(30.0, 0.62, 0.9), darkMetalMat);
      gantryCross.position.set(0, 8.0, -12.8); decorGroup.add(gantryCross);
      const furnaceCore = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.1, 7.5, 10), rockMat);
      furnaceCore.position.set(0, -1.2, -14.5); decorGroup.add(furnaceCore);
      const furnaceGlow = new THREE.Sprite(new THREE.SpriteMaterial({
        map: textures.glowSprite, color: 0xf97316, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false,
      }));
      furnaceGlow.position.set(0, 2.5, -14.2); furnaceGlow.scale.set(5.4, 3.6, 1); decorGroup.add(furnaceGlow);
      for (const [fx, fw, fh] of [[-21, 4.6, 24], [-7.5, 4.0, 19], [7.5, 4.2, 20], [21.5, 4.8, 25]] as const) {
        const bastion = new THREE.Mesh(new THREE.BoxGeometry(fw, fh, fw * 0.7), darkMetalMat);
        bastion.position.set(fx, fh * 0.5 - 9.5, -23); decorGroup.add(bastion);
      }
    } else if (theme === 'welt_gipfel') {
      deckHeight = 0.54;
      for (const seg of segments) {
        const sw = seg.w;
        const sc = seg.x;
        const topSlab = new THREE.Mesh(new THREE.BoxGeometry(sw + 0.08, deckHeight, 6.2), basaltDeckMat);
        topSlab.position.set(sc, -deckHeight * 0.5, 0); topSlab.receiveShadow = true; deckGroup.add(topSlab);
        const underRock = new THREE.Mesh(new THREE.CylinderGeometry(sw * 0.52, sw * 0.24, 3.8, 8), rockMat);
        underRock.scale.set(1.02, 1, 0.72); underRock.position.set(sc, -2.45, 0); deckGroup.add(underRock);
        const crag = new THREE.Mesh(new THREE.DodecahedronGeometry(Math.min(2.2, sw * 0.36), 1), rockMat);
        crag.position.set(sc, -2.6, -0.2); crag.scale.set(1.18, 0.9, 0.72); deckGroup.add(crag);
      }
      for (const gx of [-4.5, 0, 4.5]) {
        const underGlow = new THREE.Sprite(new THREE.SpriteMaterial({
          map: textures.glowSprite, color: 0xff5e00, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false,
        }));
        underGlow.position.set(gx, -3.7, -0.6); underGlow.scale.set(6.0, 2.8, 1); deckGroup.add(underGlow);
      }
      // Mid-ground active volcano cones + eruption light plumes
      for (const [mx, mh, mr, mz] of [
        [-16.5, 11.8, 4.8, -15], [-8.0, 8.4, 3.9, -18], [1.0, 10.2, 4.6, -20], [9.2, 10.8, 4.5, -17], [17.0, 12.6, 5.2, -15],
      ]) {
        const baseY = -4.25;
        const cone = new THREE.Mesh(new THREE.CylinderGeometry(mr * 0.26, mr, mh, 7), rockMat);
        cone.position.set(mx, baseY + mh * 0.5, mz); cone.rotation.y = mx * 0.2; decorGroup.add(cone);
        const craterCore = new THREE.Mesh(new THREE.CylinderGeometry(mr * 0.22, mr * 0.22, 0.22, 7), new THREE.MeshBasicMaterial({ color: 0xff6b00 }));
        craterCore.position.set(mx, baseY + mh + 0.04, mz); decorGroup.add(craterCore);
        const lavaSpout = new THREE.Mesh(new THREE.ConeGeometry(mr * 0.16, 2.4, 6), orangeRimMat);
        lavaSpout.position.set(mx, baseY + mh + 1.1, mz); decorGroup.add(lavaSpout);
        const magmaMist = new THREE.Sprite(new THREE.SpriteMaterial({
          map: textures.glowSprite, color: 0xff6b00, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false,
        }));
        magmaMist.position.set(mx, baseY + mh + 1.4, mz); magmaMist.scale.set(4.5, 3.0, 1); decorGroup.add(magmaMist);
      }
      // Outer jagged volcanic rim silhouettes + natural basalt bridge arch behind arena
      const lavaArch = new THREE.Mesh(new THREE.TorusGeometry(13.5, 1.35, 6, 18, Math.PI), rockMat);
      lavaArch.position.set(0, -3.2, -22.5); decorGroup.add(lavaArch);
      for (const [rx, rh, rr, rz] of [[-25, 19, 8.6, -26], [0, 22, 9.8, -30], [25, 20, 8.8, -26]] as const) {
        const farCaldera = new THREE.Mesh(new THREE.CylinderGeometry(rr * 0.34, rr, rh, 8), rockMat);
        farCaldera.position.set(rx, -4.3 + rh * 0.5, rz); decorGroup.add(farCaldera);
        const magmaVein = new THREE.Mesh(new THREE.BoxGeometry(0.36, rh * 0.54, 0.36), orangeRimMat);
        magmaVein.position.set(rx, -3.2 + rh * 0.26, rz + rr * 0.45);
        magmaVein.rotation.z = 0.22; decorGroup.add(magmaVein);
      }
      addFloatingSatelliteIsland(-15.5, 4.6, -14.0, 2.6, 4.1, basaltDeckMat, 'magma', true);
      addFloatingSatelliteIsland(15.8, 4.0, -14.4, 2.4, 3.8, basaltDeckMat, 'magma', true);
      addOrbitingRockChunks(halfW, 0xff6b00);
    } else if (theme === 'kristall_grotte') {
      deckHeight = 0.58;
      for (let sIdx = 0; sIdx < segments.length; sIdx++) {
        const seg = segments[sIdx];
        const sw = seg.w;
        const sc = seg.x;
        const deck = new THREE.Mesh(new THREE.BoxGeometry(sw + 0.08, deckHeight, 6.0), crystalDeckMat);
        deck.position.set(sc, -deckHeight * 0.5, 0); deck.receiveShadow = true; deckGroup.add(deck);
        const cavBase = new THREE.Mesh(new THREE.CylinderGeometry(sw * 0.54, 0.72, 3.4, 7), rockMat);
        cavBase.scale.set(1, 1, 0.74); cavBase.position.set(sc, -2.28, 0); deckGroup.add(cavBase);
        const shardMat = sIdx % 2 === 1 ? cyanCrystalMat : crystalGlowMat;
        const shard = new THREE.Mesh(new THREE.ConeGeometry(Math.min(0.88, sw * 0.22), 3.3, 5), shardMat);
        shard.rotation.x = Math.PI; shard.position.set(sc, -3.55, 0.15); deckGroup.add(shard);
      }
      const cavernMirrorFloor = new THREE.Mesh(new THREE.PlaneGeometry(76, 42), new THREE.MeshStandardMaterial({
        color: 0x1e1b4b, emissive: 0x4c1d95, emissiveIntensity: 0.26, roughness: 0.08, metalness: 0.78,
      }));
      cavernMirrorFloor.rotation.x = -Math.PI * 0.5;
      cavernMirrorFloor.position.set(0, -4.1, -8); decorGroup.add(cavernMirrorFloor);
      for (const az of [-10, -16, -22, -28]) {
        const archRib = new THREE.Mesh(new THREE.TorusGeometry(21, 1.05, 6, 18, Math.PI), rockMat);
        archRib.position.set(0, -4.0, az); decorGroup.add(archRib);
      }
      // Hanging ceiling stalactites & luminous crystal chandeliers
      for (const [cx, cy, ch, isCyan] of [
        [-13, 13.5, 4.5, false], [-6.5, 14.8, 3.6, true], [0, 15.6, 5.2, false], [6.5, 14.6, 3.8, true], [13, 13.5, 4.4, false],
      ] as const) {
        const stal = new THREE.Mesh(new THREE.ConeGeometry(0.85, ch, 5), isCyan ? cyanCrystalMat : crystalGlowMat);
        stal.rotation.x = Math.PI; stal.position.set(cx, cy - ch * 0.5, -14); decorGroup.add(stal);
      }
      // Rotating Giant Floating Geode Core in the cavern center
      const geodeCore = new THREE.Mesh(new THREE.OctahedronGeometry(2.1, 0), cyanCrystalMat);
      geodeCore.position.set(0, 6.2, -16.5);
      rotatingBeacons.push(geodeCore);
      decorGroup.add(geodeCore);
      const geodeRing = new THREE.Mesh(new THREE.TorusGeometry(3.0, 0.09, 8, 22), crystalGlowMat);
      geodeRing.position.set(0, 6.2, -16.5);
      spinningRotorsZ.push({ mesh: geodeRing, speed: 0.75 });
      decorGroup.add(geodeRing);

      for (const [gx, gh, gr, gz, tilt, mat, glowCol] of [
        [-13.0, 12.6, 1.45, -7.2, 0.12, crystalGlowMat, 0xa855f7],
        [-7.6, 8.8, 0.95, -8.5, -0.08, cyanCrystalMat, 0x22d3ee],
        [0, 10.6, 1.35, -10.8, 0.04, crystalGlowMat, 0xa855f7],
        [7.8, 9.2, 1.0, -8.5, 0.09, cyanCrystalMat, 0x22d3ee],
        [13.0, 12.8, 1.5, -7.2, -0.14, crystalGlowMat, 0xa855f7],
      ] as const) {
        const plinth = new THREE.Mesh(new THREE.CylinderGeometry(gr * 1.15, gr * 1.45, 1.6, 6), rockMat);
        plinth.position.set(gx, -3.2, gz); decorGroup.add(plinth);
        const mono = new THREE.Mesh(new THREE.ConeGeometry(gr, gh, 5), mat);
        mono.position.set(gx, -2.4 + gh * 0.5, gz); mono.rotation.z = tilt; decorGroup.add(mono);
        const cHalo = new THREE.Sprite(new THREE.SpriteMaterial({
          map: textures.glowSprite, color: glowCol, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false,
        }));
        cHalo.position.set(gx, -2.4 + gh * 0.65, gz); cHalo.scale.set(4.5, 5.4, 1); decorGroup.add(cHalo);
      }
      addFloatingSatelliteIsland(-15.5, 4.8, -13.6, 2.5, 3.9, crystalDeckMat, 'crystal', true);
      addFloatingSatelliteIsland(15.5, 5.2, -14.2, 2.4, 3.7, crystalDeckMat, 'crystal', true);
      addOrbitingRockChunks(halfW, 0xa855f7);
    } else if (theme === 'wuesten_ruine') {
      deckHeight = 0.64;
      const deck = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2 + 0.12, deckHeight, 6.2), sandstoneDeckMat);
      deck.position.set(0, -deckHeight * 0.5, 0); deck.receiveShadow = true; deckGroup.add(deck);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2 + 0.28, 0.16, 6.42), bronzeMat);
      trim.position.set(0, -0.44, 0); deckGroup.add(trim);
      const baseMound = new THREE.Mesh(new THREE.CylinderGeometry(halfW * 0.96, halfW * 0.62, 4.2, 8), sandstoneMat);
      baseMound.scale.set(1, 1, 0.44); baseMound.position.set(0, -2.74, 0); deckGroup.add(baseMound);

      const backTerrace = new THREE.Mesh(new THREE.BoxGeometry(28, 2.2, 4.2), sandstoneMat);
      backTerrace.position.set(0, -1.6, -7.2); decorGroup.add(backTerrace);
      for (const sx of [-10.0, -4.8, 4.8, 10.0]) {
        const pillarBase = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.5, 1.3), bronzeMat);
        pillarBase.position.set(sx, -0.25, -7.0); decorGroup.add(pillarBase);
        const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.92, 6.4, 0.92), sandstoneMat);
        shaft.position.set(sx, 3.2, -7.0); decorGroup.add(shaft);
      }
      const ruinLintel = new THREE.Mesh(new THREE.BoxGeometry(22.0, 0.65, 1.2), sandstoneMat);
      ruinLintel.position.set(0, 6.72, -7.0); decorGroup.add(ruinLintel);
      for (const ox of [-13.4, 13.4]) {
        const obelisk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.72, 9.6, 4), sandstoneMat);
        obelisk.rotation.y = Math.PI * 0.25; obelisk.position.set(ox, 4.3, -8.5); decorGroup.add(obelisk);
        const goldCap = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.8, 4), hazardMat);
        goldCap.rotation.y = Math.PI * 0.25; goldCap.position.set(ox, 9.5, -8.5); decorGroup.add(goldCap);
      }

      // Sculpted Desert Sand Dunes + Ruined Aqueduct Arches + Distant Pyramids + Oasis Palms
      const duneFloor = new THREE.Mesh(new THREE.PlaneGeometry(96, 52), sandstoneMat);
      duneFloor.rotation.x = -Math.PI * 0.5;
      duneFloor.position.set(0, -4.8, -18); decorGroup.add(duneFloor);
      for (const [dx, dr, dz] of [[-24, 11, -18], [-7, 9, -22], [11, 10, -20], [26, 12, -19]] as const) {
        const dune = new THREE.Mesh(new THREE.SphereGeometry(dr, 12, 8), sandstoneMat);
        dune.scale.set(1.8, 0.34, 1.0);
        dune.position.set(dx, -4.8, dz); decorGroup.add(dune);
      }
      for (const ax of [-16, -8, 8, 16]) {
        const aqArch = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.45, 8, 16, Math.PI), sandstoneMat);
        aqArch.position.set(ax, -1.2, -15.5); decorGroup.add(aqArch);
      }
      // Oasis Palm Clusters
      for (const px of [-14.2, 14.5]) {
        const palmTrunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 5.2, 7), timberPostMat);
        palmTrunk.position.set(px, -2.0, -11.5); palmTrunk.rotation.z = px < 0 ? -0.14 : 0.14; decorGroup.add(palmTrunk);
        const frond = new THREE.Mesh(new THREE.ConeGeometry(2.0, 1.1, 6), emeraldTurfMat);
        frond.position.set(px + (px < 0 ? 0.36 : -0.36), 0.75, -11.5); decorGroup.add(frond);
      }
      for (const [px, pr, ph, pz] of [[-20, 9.6, 13.5, -25], [2, 7.2, 10.2, -31], [18, 11.2, 16.0, -28]] as const) {
        const pyr = new THREE.Mesh(new THREE.ConeGeometry(pr, ph, 4), sandstoneMat);
        pyr.rotation.y = Math.PI * 0.25; pyr.position.set(px, -4.8 + ph * 0.5, pz); decorGroup.add(pyr);
      }
      addFloatingSatelliteIsland(-15.5, 5.4, -15.0, 2.5, 3.9, sandstoneMat, 'ruin', false);
      addFloatingSatelliteIsland(15.8, 4.6, -15.6, 2.3, 3.6, sandstoneMat, 'ruin', false);
      addOrbitingRockChunks(halfW, 0xfbbf24);
    } else if (theme === 'mond_station') {
      deckHeight = 0.54;
      for (const seg of segments) {
        const sw = seg.w;
        const sc = seg.x;
        const pad = new THREE.Mesh(new THREE.BoxGeometry(sw + 0.08, deckHeight, 6.2), lunarDeckMat);
        pad.position.set(sc, -deckHeight * 0.5, 0); pad.receiveShadow = true; deckGroup.add(pad);
        const trussUnder = new THREE.Mesh(new THREE.BoxGeometry(sw * 0.86, 0.52, 4.8), darkMetalMat);
        trussUnder.position.set(sc, -0.82, 0); deckGroup.add(trussUnder);
        for (const ox of [-sw * 0.34, sw * 0.34]) {
          const strutLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.38, 4.2, 8), chromeMat);
          strutLeg.position.set(sc + ox, -3.15, 0); deckGroup.add(strutLeg);
        }
      }
      const craterFloor = new THREE.Mesh(new THREE.CylinderGeometry(32, 36, 1.4, 24), rockMat);
      craterFloor.position.set(0, -5.6, -4); deckGroup.add(craterFloor);

      // Comms Beacons + Rotating Radar Dish + Orbital Solar Array & Habitat Domes
      for (const sx of [-11.4, 11.4]) {
        const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.36, 7.6, 10), chromeMat);
        mast.position.set(sx, -0.4, -8.6); decorGroup.add(mast);
        const pod = new THREE.Mesh(new THREE.SphereGeometry(0.72, 14, 10), darkMetalMat);
        pod.position.set(sx, 3.5, -8.6); decorGroup.add(pod);
        const haloRing = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.06, 8, 22), cyanNeonMat);
        haloRing.rotation.x = Math.PI * 0.44; haloRing.position.set(sx, 3.5, -8.6);
        rotatingBeacons.push(haloRing); decorGroup.add(haloRing);

        const dome = new THREE.Mesh(new THREE.SphereGeometry(2.4, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), chromeMat);
        dome.position.set(sx * 1.35, -4.9, -13.5); decorGroup.add(dome);
      }
      const radarMast = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.45, 7.6, 8), darkMetalMat);
      radarMast.position.set(0, -0.8, -9.8); decorGroup.add(radarMast);
      const radarDish = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 0.4, 0.8, 16), chromeMat);
      radarDish.rotation.x = 0.72; radarDish.position.set(0, 3.2, -9.4);
      rotatingBeacons.push(radarDish); decorGroup.add(radarDish);

      // Giant Rotating Orbital Station Wheel in deep sky + Ringed Exo-Planet + Blue Earth Globe
      const orbitalWheel = new THREE.Group();
      const wheelRing = new THREE.Mesh(new THREE.TorusGeometry(5.2, 0.24, 8, 28), chromeMat);
      const wheelCore = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 1.2, 10), cyanNeonMat);
      wheelCore.rotation.x = Math.PI * 0.5;
      orbitalWheel.add(wheelRing, wheelCore);
      for (let sp = 0; sp < 4; sp++) {
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.16, 10.2, 0.16), darkMetalMat);
        spoke.rotation.z = (sp / 4) * Math.PI;
        orbitalWheel.add(spoke);
      }
      orbitalWheel.position.set(13.5, 8.6, -28);
      decorGroup.add(orbitalWheel);
      spinningRotorsZ.push({ mesh: orbitalWheel, speed: 0.25 });

      const earthGlobe = new THREE.Mesh(
        new THREE.SphereGeometry(5.6, 24, 18),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x1d4ed8, emissiveIntensity: 0.45, roughness: 0.42 }),
      );
      earthGlobe.position.set(-15.5, 10.0, -36); decorGroup.add(earthGlobe);
      const earthHalo = new THREE.Sprite(new THREE.SpriteMaterial({
        map: textures.glowSprite, color: 0x93c5fd, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false,
      }));
      earthHalo.position.set(-15.5, 10.0, -36.5); earthHalo.scale.set(11.5, 11.5, 1); decorGroup.add(earthHalo);

      // Gliding Lunar Supply Shuttle Drone
      const shuttle = new THREE.Group();
      const sHull = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.58, 0.9), chromeMat);
      const sThruster = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.36, 0.7), cyanNeonMat);
      sThruster.position.x = -1.4;
      shuttle.add(sHull, sThruster);
      shuttle.position.set(-18, 4.8, -16);
      decorGroup.add(shuttle);
      glidingProps.push({ mesh: shuttle, minX: -26, maxX: 26, speed: 3.2, baseY: 4.8, bobAmp: 0.25, phase: 1.2 });

      for (const [lx, lr, lh, lz] of [[-24, 8.5, 9.5, -24], [-9, 7, 6.8, -26], [9, 8.5, 7.8, -25], [24, 9.6, 10, -24]] as const) {
        const lunarRidge = new THREE.Mesh(new THREE.ConeGeometry(lr, lh, 6), rockMat);
        lunarRidge.position.set(lx, -5.2 + lh * 0.5, lz); decorGroup.add(lunarRidge);
      }
    } else if (theme === 'bambus_garten') {
      deckHeight = 0.5;
      const deck = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2 + 0.12, deckHeight, 6.0), bambooDeckMat);
      deck.position.set(0, -deckHeight * 0.5, 0); deck.receiveShadow = true; deckGroup.add(deck);
      const curb = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2 + 0.24, 0.14, 6.18), timberPostMat);
      curb.position.set(0, -0.3, 0); deckGroup.add(curb);
      for (const px of [-halfW + 1.2, -2.5, 2.5, halfW - 1.2]) {
        const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.28, 4.2, 10), timberPostMat);
        piling.position.set(px, -2.35, 0); deckGroup.add(piling);
      }
      const pond = new THREE.Mesh(new THREE.PlaneGeometry(78, 48), pondMat);
      pond.rotation.x = -Math.PI * 0.5; pond.position.set(0, -4.1, -8); deckGroup.add(pond);

      // Stone bank + Curved Scenic Footbridge + Turning Wooden Waterwheel
      const stoneBank = new THREE.Mesh(new THREE.BoxGeometry(36, 1.4, 4.8), rockMat);
      stoneBank.position.set(0, -3.5, -8.8); decorGroup.add(stoneBank);
      const gardenBridge = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.22, 8, 18, Math.PI * 0.58), timberPostMat);
      gardenBridge.position.set(0, -5.8, -6.2); gardenBridge.rotation.z = Math.PI * 0.21; decorGroup.add(gardenBridge);

      const wheelGroup = new THREE.Group();
      const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.16, 8, 20), timberPostMat);
      wheelGroup.add(wheelRim);
      for (let wi = 0; wi < 6; wi++) {
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.14, 4.3, 0.28), oakDeskMat);
        spoke.rotation.z = (wi / 6) * Math.PI;
        wheelGroup.add(spoke);
      }
      wheelGroup.position.set(-13.8, -2.1, -9.2);
      decorGroup.add(wheelGroup);
      spinningRotorsZ.push({ mesh: wheelGroup, speed: -0.75 });

      // Rich Layered Bamboo Grove + Cherry Blossom Accent Trees + Stone Lanterns
      for (let bx = -16.0; bx <= 16.0; bx += 3.2) {
        const h = 10.8 + (Math.abs(bx) % 3) * 1.5;
        const bz = -11.0 - (Math.abs(bx) % 2) * 1.5;
        const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.19, h, 8), bambooStalkMat);
        stalk.position.set(bx, -2.8 + h * 0.5, bz);
        stalk.rotation.z = (bx > 0 ? -1 : 1) * 0.035; decorGroup.add(stalk);
        const canopy = new THREE.Mesh(new THREE.DodecahedronGeometry(1.25, 0), bambooStalkMat);
        canopy.scale.set(1.38, 0.64, 1.0); canopy.position.set(bx, -2.8 + h + 0.35, bz); decorGroup.add(canopy);
      }
      for (const lx of [-11.5, 11.5]) {
        const lanPed = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.5, 0.7), concreteMat);
        lanPed.position.set(lx, -2.1, -7.2); decorGroup.add(lanPed);
        const lanCore = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.48, 0.42), new THREE.MeshBasicMaterial({ color: 0xfef3c7 }));
        lanCore.position.set(lx, -1.1, -7.2); decorGroup.add(lanCore);
        const lanRoof = new THREE.Mesh(new THREE.ConeGeometry(0.72, 0.42, 4), rockMat);
        lanRoof.rotation.y = Math.PI * 0.25; lanRoof.position.set(lx, -0.68, -7.2); decorGroup.add(lanRoof);
        const lanHalo = new THREE.Sprite(new THREE.SpriteMaterial({
          map: textures.glowSprite, color: 0xfef08a, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false,
        }));
        lanHalo.position.set(lx, -1.1, -7.2); lanHalo.scale.set(1.8, 1.8, 1); decorGroup.add(lanHalo);
      }
      const mistPeakMat = new THREE.MeshStandardMaterial({ color: 0x1e5645, roughness: 0.94, flatShading: true });
      for (const [mx, mr, mh, mz] of [[-24, 10.5, 18, -26], [-9, 12.5, 22, -31], [9, 11.5, 20, -29], [24, 10.5, 17, -25]] as const) {
        const mtn = new THREE.Mesh(new THREE.ConeGeometry(mr, mh, 6), mistPeakMat);
        mtn.position.set(mx, -4.2 + mh * 0.5, mz); decorGroup.add(mtn);
      }
      addFloatingSatelliteIsland(-15.8, 4.8, -15.5, 2.7, 4.1, emeraldTurfMat, 'blossom', true);
      addFloatingSatelliteIsland(15.5, 5.5, -16.8, 2.6, 3.9, emeraldTurfMat, 'pine', true);
    } else if (theme === 'pruegel_weg') {
      // PRÜGEL-WEG: Grand Urban Tournament Coliseum Road (NO RING-OUTS)
      deckHeight = 0.58;
      const road = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2 + 0.12, deckHeight, 6.4), asphaltDeckMat);
      road.position.set(0, -deckHeight * 0.5, 0); road.receiveShadow = true; deckGroup.add(road);

      const curbL = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.28, 6.6), hazardMat);
      curbL.position.set(-halfW, -0.22, 0); deckGroup.add(curbL);
      const curbR = curbL.clone();
      curbR.position.set(halfW, -0.22, 0); deckGroup.add(curbR);

      const foundation = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2 + 0.6, 3.0, 6.0), darkMetalMat);
      foundation.position.set(0, -2.06, 0); deckGroup.add(foundation);

      const stripeMat = new THREE.MeshBasicMaterial({
        color: 0xfacc15, side: THREE.FrontSide, depthWrite: false,
        polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      });
      for (let x = -halfW + 1.2; x <= halfW - 1.2; x += 2.4) {
        const stripe = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.24), stripeMat);
        stripe.rotation.x = -Math.PI * 0.5; stripe.position.set(x, 0.012, 0); deckGroup.add(stripe);
      }

      // Impenetrable cyan energy barrier walls on left & right boundaries
      const barrierMat = new THREE.MeshBasicMaterial({
        color: 0x00f7ff, transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false,
      });
      const barrierGridMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8, wireframe: true, transparent: true, opacity: 0.42,
      });

      for (const side of [-1, 1]) {
        const wallX = side * (halfW - 0.25);
        const wall = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 7.6), barrierMat);
        wall.rotation.y = Math.PI * 0.5; wall.position.set(wallX, 3.8, 0); decorGroup.add(wall);
        const wallGrid = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 7.6, 6, 8), barrierGridMat);
        wallGrid.rotation.y = Math.PI * 0.5; wallGrid.position.set(wallX, 3.8, 0); decorGroup.add(wallGrid);

        const pylon = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 8.4, 8), darkMetalMat);
        pylon.position.set(wallX, 4.2, -2.9); decorGroup.add(pylon);
        const pylonFront = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 8.4, 8), darkMetalMat);
        pylonFront.position.set(wallX, 4.2, 2.9); decorGroup.add(pylonFront);
        const beaconTop = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 10), cyanNeonMat);
        beaconTop.position.set(wallX, 8.4, -2.9); decorGroup.add(beaconTop);
        const halo = new THREE.Sprite(new THREE.SpriteMaterial({
          map: textures.glowSprite, color: 0x00f7ff, transparent: true, opacity: 0.24, blending: THREE.AdditiveBlending, depthWrite: false,
        }));
        halo.position.set(wallX, 8.4, -2.9); halo.scale.set(2.2, 2.2, 1); decorGroup.add(halo);
      }

      // Rear Guardrail + Tiered Stadium Grandstands + Rotating Searchlights + Night City Skyline
      const rearCurb = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2, 0.48, 0.5), chromeMat);
      rearCurb.position.set(0, 0.24, -3.2); decorGroup.add(rearCurb);
      for (let rx = -halfW + 1.5; rx <= halfW - 1.5; rx += 3.0) {
        const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 1.05, 8), hazardMat);
        bollard.position.set(rx, 0.55, -3.25); decorGroup.add(bollard);
      }
      for (let tier = 0; tier < 3; tier++) {
        const stand = new THREE.Mesh(new THREE.BoxGeometry(36, 1.4, 2.6), darkMetalMat);
        stand.position.set(0, -1.6 + tier * 1.45, -7.8 - tier * 2.5); decorGroup.add(stand);
        const standRim = new THREE.Mesh(new THREE.BoxGeometry(36, 0.12, 0.16), tier % 2 === 0 ? cyanNeonMat : hazardMat);
        standRim.position.set(0, -0.85 + tier * 1.45, -6.55 - tier * 2.5); decorGroup.add(standRim);
      }
      const rearTruss = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2, 0.4, 0.4), darkMetalMat);
      rearTruss.position.set(0, 6.4, -3.3); decorGroup.add(rearTruss);
      for (const sx of [-11.5, -4.0, 4.0, 11.5]) {
        const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.35, 11.0, 8), chromeMat);
        tower.position.set(sx, 2.4, -12.5); decorGroup.add(tower);
        const spot = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.5, 0.5), new THREE.MeshBasicMaterial({ color: 0xe2e8f0 }));
        spot.position.set(sx, 8.0, -12.5);
        const coneBeam = new THREE.Mesh(
          new THREE.ConeGeometry(1.8, 12.0, 10, 1, true),
          new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.06, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
        );
        coneBeam.rotation.z = Math.PI * 0.45; coneBeam.position.set(5.5, 0, 0);
        spot.add(coneBeam);
        const spotHalo = new THREE.Sprite(new THREE.SpriteMaterial({
          map: textures.glowSprite, color: 0xbae6fd, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false,
        }));
        spotHalo.scale.set(2.0, 2.0, 1);
        spot.add(spotHalo);
        rotatingBeacons.push(spot);
        decorGroup.add(spot);
      }
      for (const [cx, cw, ch, cz] of [
        [-26, 4.2, 18, -24], [-18, 4.8, 24, -27], [-8, 4.4, 20, -28], [8, 4.5, 22, -28], [18, 4.8, 25, -26], [26, 4.2, 17, -23],
      ] as const) {
        const tower = new THREE.Mesh(new THREE.BoxGeometry(cw, ch, cw * 0.8), darkMetalMat);
        tower.position.set(cx, ch * 0.5 - 9.0, cz); decorGroup.add(tower);
        const crown = new THREE.Mesh(new THREE.BoxGeometry(cw + 0.15, 0.24, cw * 0.85), cyanNeonMat);
        crown.position.set(cx, ch - 9.6, cz); decorGroup.add(crown);
      }
    } else if (theme === 'eis_gipfel') {
      // EIS-GIPFEL: Arctic Glacier Ridge with Aurora Sky, Crystal Ice Spires & Drifting Snow Airship
      deckHeight = 0.56;
      const glacierDeckMat = new THREE.MeshStandardMaterial({
        color: 0x7cb8d4, emissive: 0x0369a1, emissiveIntensity: 0.04, roughness: 0.36, metalness: 0.18,
      });
      const iceRockMat = new THREE.MeshStandardMaterial({
        color: 0x3b5973, roughness: 0.68, metalness: 0.14, flatShading: true,
      });
      const frostCapMat = new THREE.MeshStandardMaterial({ color: 0xbcd4e6, roughness: 0.86, metalness: 0.02, flatShading: true });

      const slab = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2 + 0.12, deckHeight, 6.2), glacierDeckMat);
      slab.position.set(0, -deckHeight * 0.5, 0); slab.receiveShadow = true; deckGroup.add(slab);
      const iceEdge = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2 + 0.26, 0.14, 6.38), cyanCrystalMat);
      iceEdge.position.set(0, -0.34, 0); deckGroup.add(iceEdge);
      const glacierHull = new THREE.Mesh(new THREE.CylinderGeometry(halfW * 0.9, halfW * 0.42, 4.4, 9), iceRockMat);
      glacierHull.scale.set(1.04, 1, 0.52); glacierHull.position.set(0, -2.75, 0); deckGroup.add(glacierHull);

      // Icicles hanging under the glacier deck
      for (let ix = -halfW + 1.4; ix <= halfW - 1.4; ix += 2.2) {
        const icicle = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.5 + (Math.abs(ix) % 1.2), 5), cyanCrystalMat);
        icicle.rotation.x = Math.PI;
        icicle.position.set(ix, -1.25, 2.35);
        deckGroup.add(icicle);
      }

      // Dramatic Frozen Glacier Spires & Aurora Beacons in mid-background
      for (const [gx, gh, gr, gz] of [
        [-14.5, 11.2, 2.2, -13.5], [-6.8, 8.6, 1.8, -16.2], [6.8, 9.2, 1.9, -16.2], [14.5, 11.8, 2.3, -13.5],
      ] as const) {
        const spire = new THREE.Mesh(new THREE.ConeGeometry(gr, gh, 5), cyanCrystalMat);
        spire.position.set(gx, gh * 0.5 - 4.4, gz);
        spire.rotation.z = (gx < 0 ? 1 : -1) * 0.08;
        decorGroup.add(spire);
        const halo = new THREE.Sprite(new THREE.SpriteMaterial({
          map: textures.glowSprite, color: 0x38bdf8, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false,
        }));
        halo.position.set(gx, gh - 4.6, gz + 0.6); halo.scale.set(2.8, 2.8, 1); decorGroup.add(halo);
      }

      // Snow-capped Alpine Peaks across the horizon (cleanly stacked frustum + snow cap — zero Z-fighting!)
      for (const [px, pr, ph, pz] of [
        [-28, 11, 19, -28], [-15, 13, 24, -33], [0, 14, 26, -36], [15, 12.5, 23, -32], [28, 10.5, 18, -28],
      ] as const) {
        const lowerH = ph * 0.58;
        const upperH = ph * 0.42;
        const midR = pr * 0.42;
        const mtnBase = new THREE.Mesh(new THREE.CylinderGeometry(midR, pr, lowerH, 6), iceRockMat);
        mtnBase.position.set(px, -8.5 + lowerH * 0.5, pz);
        decorGroup.add(mtnBase);
        const snowTip = new THREE.Mesh(new THREE.ConeGeometry(midR, upperH, 6), frostCapMat);
        snowTip.position.set(px, -8.5 + lowerH + upperH * 0.5, pz);
        decorGroup.add(snowTip);
      }

      // Animated Arctic Research Airship drifting beneath the Aurora
      const airship = new THREE.Group();
      const balloon = new THREE.Mesh(new THREE.SphereGeometry(1.4, 12, 10), frostCapMat);
      balloon.scale.set(2.3, 0.85, 0.9);
      const gondola = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.5, 0.65), darkMetalMat);
      gondola.position.set(0, -1.35, 0);
      const navLight = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), cyanNeonMat);
      navLight.position.set(3.2, 0, 0);
      airship.add(balloon, gondola, navLight);
      airship.position.set(-22, 6.8, -19.5);
      decorGroup.add(airship);
      glidingProps.push({ mesh: airship, minX: -30, maxX: 30, speed: 1.35, baseY: 6.8, bobAmp: 0.32, phase: 0.6 });
    } else if (theme === 'piraten_schiff') {
      // PIRATEN-DECK: Wooden Galleon Deck over Crimson-Gold Sunset Ocean with Strictly Matte Cloth Sails
      deckHeight = 0.56;
      const hullWoodMat = new THREE.MeshStandardMaterial({ color: 0x452212, roughness: 0.92, metalness: 0.0, envMapIntensity: 0.14 });
      const sailCanvasMat = new THREE.MeshStandardMaterial({ color: 0xc2a882, roughness: 0.98, metalness: 0.0, envMapIntensity: 0.10, side: THREE.DoubleSide });
      const sailStripeMat = new THREE.MeshStandardMaterial({ color: 0x8b1d1d, roughness: 0.96, metalness: 0.0, envMapIntensity: 0.10, side: THREE.DoubleSide });

      const deck = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2 + 0.14, deckHeight, 6.2), woodDeckMat);
      deck.position.set(0, -deckHeight * 0.5, 0); deck.receiveShadow = true; deckGroup.add(deck);
      const gunwale = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2 + 0.34, 0.24, 6.42), timberPostMat);
      gunwale.position.set(0, -0.34, 0); deckGroup.add(gunwale);
      const shipHull = new THREE.Mesh(new THREE.CylinderGeometry(halfW * 0.96, halfW * 0.72, 4.2, 10), hullWoodMat);
      shipHull.scale.set(1.04, 1, 0.54); shipHull.position.set(0, -2.62, 0); deckGroup.add(shipHull);

      // Brass portholes along the hull front face
      for (let px = -halfW + 2.0; px <= halfW - 2.0; px += 3.0) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.07, 8, 14), bronzeMat);
        ring.position.set(px, -1.6, 3.32); deckGroup.add(ring);
        const portGlow = new THREE.Mesh(new THREE.CircleGeometry(0.26, 10), warmLanternMat);
        portGlow.position.set(px, -1.6, 3.28); deckGroup.add(portGlow);
      }

      // Rear Wooden Railing + Twin Tall Masts with Weathered Matte Canvas Sails
      const rearRail = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2 - 0.6, 0.18, 0.22), timberPostMat);
      rearRail.position.set(0, 0.92, -3.05); decorGroup.add(rearRail);
      for (let rx = -halfW + 1.0; rx <= halfW - 1.0; rx += 2.2) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.0, 0.18), timberPostMat);
        post.position.set(rx, 0.48, -3.05); decorGroup.add(post);
      }

      for (const mx of [-8.2, 0, 8.2]) {
        const mastH = mx === 0 ? 11.4 : 9.2;
        const sailW = mx === 0 ? 5.2 : 3.9;
        const sailH = mx === 0 ? 3.5 : 2.8;
        const mastZ = -5.2;
        const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, mastH, 10), timberPostMat);
        mast.position.set(mx, mastH * 0.5 - 0.2, mastZ); decorGroup.add(mast);
        const yard = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, sailW + 0.9, 8), timberPostMat);
        yard.rotation.z = Math.PI * 0.5;
        yard.position.set(mx, mastH * 0.7, mastZ + 0.36); decorGroup.add(yard);
        const lowerYard = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, sailW + 0.5, 8), timberPostMat);
        lowerYard.rotation.z = Math.PI * 0.5;
        lowerYard.position.set(mx, mastH * 0.7 - sailH, mastZ + 0.36); decorGroup.add(lowerYard);
        const sail = new THREE.Mesh(new THREE.PlaneGeometry(sailW, sailH), sailCanvasMat);
        sail.position.set(mx, mastH * 0.7 - sailH * 0.5, mastZ + 0.42); decorGroup.add(sail);
        const stripe = new THREE.Mesh(new THREE.PlaneGeometry(sailW, sailH * 0.22), sailStripeMat);
        stripe.position.set(mx, mastH * 0.7 - sailH * 0.5, mastZ + 0.48); decorGroup.add(stripe);
        const crow = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.58, 0.62, 10), hullWoodMat);
        crow.position.set(mx, mastH * 0.86, mastZ); decorGroup.add(crow);
      }

      // Sunset Ocean Surface + Gliding Rival Pirate Ship + Distant Sea-Stacks
      const seaPlane = new THREE.Mesh(new THREE.PlaneGeometry(130, 68), new THREE.MeshStandardMaterial({
        color: 0x0c2d48, emissive: 0x7c2d12, emissiveIntensity: 0.08, roughness: 0.24, metalness: 0.52, envMapIntensity: 0.38,
      }));
      seaPlane.rotation.x = -Math.PI * 0.5;
      seaPlane.position.set(0, -4.6, -16); decorGroup.add(seaPlane);

      const rivalShip = new THREE.Group();
      const rHull = new THREE.Mesh(new THREE.BoxGeometry(5.8, 1.0, 1.5), hullWoodMat);
      const rMast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 4.4, 8), timberPostMat);
      rMast.position.set(0, 2.3, 0);
      const rSail = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.6), sailCanvasMat);
      rSail.position.set(0, 2.6, 0.18);
      const rLantern = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), warmLanternMat);
      rLantern.position.set(-2.7, 0.75, 0);
      rivalShip.add(rHull, rMast, rSail, rLantern);
      rivalShip.position.set(-22, -4.05, -20.5);
      decorGroup.add(rivalShip);
      glidingProps.push({ mesh: rivalShip, minX: -32, maxX: 32, speed: 1.45, baseY: -4.05, bobAmp: 0.16, phase: 1.1 });

      for (const [sx, sr, sh, sz] of [[-24, 3.6, 12, -26], [22, 4.2, 14, -27], [11, 2.8, 9, -29]] as const) {
        const stack = new THREE.Mesh(new THREE.ConeGeometry(sr, sh, 6), rockMat);
        stack.position.set(sx, -4.8 + sh * 0.5, sz); decorGroup.add(stack);
      }
    } else if (theme === 'kirsch_garten') {
      // KIRSCH-HOF: Twin Courtyard Stone Islands over Reflecting Koi Pond with Cherry Blossoms & Lantern Boats
      deckHeight = 0.56;
      const courtyardStoneMat = new THREE.MeshStandardMaterial({ color: 0x3b3348, roughness: 0.78, metalness: 0.1 });
      const lacquerRedMat = new THREE.MeshStandardMaterial({ color: 0xbe123c, roughness: 0.42, metalness: 0.12 });

      for (const seg of segments) {
        const slab = new THREE.Mesh(new THREE.BoxGeometry(seg.w + 0.1, deckHeight, 6.2), courtyardStoneMat);
        slab.position.set(seg.x, -deckHeight * 0.5, 0); slab.receiveShadow = true; deckGroup.add(slab);
        const trim = new THREE.Mesh(new THREE.BoxGeometry(seg.w + 0.24, 0.12, 6.38), lacquerRedMat);
        trim.position.set(seg.x, -0.34, 0); deckGroup.add(trim);
        const stoneBase = new THREE.Mesh(new THREE.BoxGeometry(seg.w - 0.35, 3.4, 5.2), rockMat);
        stoneBase.position.set(seg.x, -2.28, 0); deckGroup.add(stoneBase);
      }

      // Reflecting Koi-Pond Plane underneath the Twin Islands
      const koiWater = new THREE.Mesh(new THREE.PlaneGeometry(110, 62), new THREE.MeshStandardMaterial({
        color: 0x1e1b4b, emissive: 0x831843, emissiveIntensity: 0.22, roughness: 0.1, metalness: 0.75,
      }));
      koiWater.rotation.x = -Math.PI * 0.5;
      koiWater.position.set(0, -3.65, -14); decorGroup.add(koiWater);

      // Curved Crimson Wooden Arch Bridge in Mid-Background
      const moonBridge = new THREE.Mesh(new THREE.TorusGeometry(6.8, 0.34, 8, 28, Math.PI), lacquerRedMat);
      moonBridge.position.set(0, -2.4, -12.8); decorGroup.add(moonBridge);

      // Lush Cherry-Blossom Trees & Stone Garden Lanterns framing the Courtyard
      for (const [tx, tz, sc] of [
        [-11.8, -6.8, 1.15], [-16.2, -11.5, 1.35], [11.8, -6.8, 1.15], [16.2, -11.5, 1.35], [0, -16.8, 1.45],
      ] as const) {
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28 * sc, 0.46 * sc, 5.4 * sc, 7), timberPostMat);
        trunk.position.set(tx, -0.8 + 1.6 * sc, tz);
        trunk.rotation.z = tx < 0 ? -0.1 : 0.1;
        decorGroup.add(trunk);
        for (const [cx, cy, cr] of [[-1.1, 2.5, 1.7], [0.2, 3.1, 2.1], [1.3, 2.3, 1.6]] as const) {
          const bloom = new THREE.Mesh(new THREE.DodecahedronGeometry(cr * sc, 1), cherryBlossomMat);
          bloom.scale.set(1.2, 0.76, 1.0);
          bloom.position.set(tx + cx * sc, -0.6 + cy * sc + 1.2 * sc, tz);
          decorGroup.add(bloom);
        }
      }

      for (const lx of [-8.8, -2.6, 2.6, 8.8]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.42, 2.1, 0.42), courtyardStoneMat);
        post.position.set(lx, 0.85, -3.55); decorGroup.add(post);
        const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.56, 0.46), warmLanternMat);
        lamp.position.set(lx, 2.15, -3.55); decorGroup.add(lamp);
        const roof = new THREE.Mesh(new THREE.ConeGeometry(0.64, 0.36, 4), lacquerRedMat);
        roof.rotation.y = Math.PI * 0.25; roof.position.set(lx, 2.62, -3.55); decorGroup.add(roof);
        const glow = new THREE.Sprite(new THREE.SpriteMaterial({
          map: textures.glowSprite, color: 0xfde68a, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false,
        }));
        glow.position.set(lx, 2.15, -3.55); glow.scale.set(1.8, 1.8, 1); decorGroup.add(glow);
      }

      // Drifting Paper Lantern Boat gliding peacefully across the Koi Lake
      const lanternBoat = new THREE.Group();
      const bHull = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.38, 0.9), timberPostMat);
      const bLamp = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.65, 0.55), warmLanternMat);
      bLamp.position.set(0, 0.52, 0);
      const bHalo = new THREE.Sprite(new THREE.SpriteMaterial({
        map: textures.glowSprite, color: 0xf9a8d4, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false,
      }));
      bHalo.position.set(0, 0.52, 0); bHalo.scale.set(2.2, 2.2, 1);
      lanternBoat.add(bHull, bLamp, bHalo);
      lanternBoat.position.set(-16, -3.35, -18.0);
      decorGroup.add(lanternBoat);
      glidingProps.push({ mesh: lanternBoat, minX: -24, maxX: 24, speed: 1.15, baseY: -3.35, bobAmp: 0.06, phase: 0.3 });

      // Twilight Purple Horizon Mountains
      const duskMtnMat = new THREE.MeshStandardMaterial({ color: 0x2e1a47, roughness: 0.94, flatShading: true });
      for (const [mx, mr, mh, mz] of [[-26, 11, 18, -30], [-10, 13, 22, -34], [10, 12.5, 21, -33], [26, 10.5, 17, -29]] as const) {
        const peak = new THREE.Mesh(new THREE.ConeGeometry(mr, mh, 6), duskMtnMat);
        peak.position.set(mx, -5.2 + mh * 0.5, mz); decorGroup.add(peak);
      }
    } else {
      // himmel_bruecke: Grand suspension bridge over sunlit ocean + harbor ships + coastal lighthouse & skyline
      deckHeight = 0.54;
      const road = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2 + 0.12, deckHeight, 5.6), asphaltDeckMat);
      road.position.set(0, -deckHeight * 0.5, 0); road.receiveShadow = true; deckGroup.add(road);
      const curb = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2 + 0.24, 0.14, 5.8), chromeMat);
      curb.position.set(0, -0.32, 0); deckGroup.add(curb);
      const undersideGirder = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2 - 0.4, 0.48, 4.4), darkMetalMat);
      undersideGirder.position.set(0, -0.82, 0); deckGroup.add(undersideGirder);
      const dashMat = new THREE.MeshStandardMaterial({
        color: 0xf8fafc, roughness: 0.88, metalness: 0.0, depthWrite: false,
        polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      });
      for (let x = -halfW + 1.1; x <= halfW - 1.1; x += 2.2) {
        const dash = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.2), dashMat);
        dash.rotation.x = -Math.PI * 0.5; dash.position.set(x, 0.012, 0); deckGroup.add(dash);
      }

      const pylonX = halfW - 0.48;
      for (const s of [-1, 1]) {
        const pier = new THREE.Mesh(new THREE.BoxGeometry(1.45, 9.0, 4.8), concreteMat);
        pier.position.set(s * pylonX, -5.04, 0); deckGroup.add(pier);
        for (const pz of [-2.55, -1.05]) {
          const tower = new THREE.Mesh(new THREE.BoxGeometry(0.56, 8.6, 0.56), chromeMat);
          tower.position.set(s * pylonX, 4.2, pz); decorGroup.add(tower);
        }
        const upperCross = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.5, 2.2), new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35, metalness: 0.55 }));
        upperCross.position.set(s * pylonX, 8.0, -1.8); decorGroup.add(upperCross);
        const pylonBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), warmLanternMat);
        pylonBeacon.position.set(s * pylonX, 8.48, -1.8); decorGroup.add(pylonBeacon);
        const midCross = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.38, 2.1), chromeMat);
        midCross.position.set(s * pylonX, 5.2, -1.8); decorGroup.add(midCross);

        addStrut(decorGroup, new THREE.Vector3(s * 5.6, -0.25, -0.96), new THREE.Vector3(s * 6.8, 2.3, -0.96), 0.22, darkMetalMat);
        addStrut(decorGroup, new THREE.Vector3(s * pylonX, 2.3, -0.96), new THREE.Vector3(s * 6.6, 2.3, -0.96), 0.2, chromeMat);
      }

      for (const cz of [-2.55, -1.05]) {
        const curvePts: THREE.Vector3[] = [];
        for (let i = 0; i <= 20; i++) {
          const u = i / 20;
          const x = -pylonX + u * pylonX * 2;
          const sag = 4.65 + Math.pow((u - 0.5) * 2, 2) * 3.75;
          curvePts.push(new THREE.Vector3(x, sag, cz));
        }
        decorGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(curvePts), cableMat));
        for (let i = 2; i <= 18; i += 2) {
          const pt = curvePts[i];
          const anchorY = cz === -1.05 && Math.abs(pt.x) <= 1.5 ? 4.2 : 0;
          decorGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([pt, new THREE.Vector3(pt.x, anchorY, cz)]), cableMat));
        }
      }

      const oceanPlane = new THREE.Mesh(new THREE.PlaneGeometry(120, 62), new THREE.MeshStandardMaterial({
        color: 0x0369a1, emissive: 0x0c4a6e, emissiveIntensity: 0.28, roughness: 0.12, metalness: 0.68,
      }));
      oceanPlane.rotation.x = -Math.PI * 0.5;
      oceanPlane.position.set(0, -6.8, -18); decorGroup.add(oceanPlane);

      // Animated Cargo Ship gliding across the sunlit strait below!
      const ship = new THREE.Group();
      const sHull = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.9, 1.4), new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.6 }));
      const sDeck = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.55, 1.1), galleryMarbleMat);
      sDeck.position.set(-0.4, 0.72, 0);
      const sStack = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 1.1, 8), hazardMat);
      sStack.position.set(-1.3, 1.35, 0);
      ship.add(sHull, sDeck, sStack);
      ship.position.set(-18, -6.35, -16.5);
      decorGroup.add(ship);
      glidingProps.push({ mesh: ship, minX: -28, maxX: 28, speed: 1.4, baseY: -6.35, bobAmp: 0.08, phase: 0.8 });

      // Coastal Lighthouse Island + Rich Harbor Skyline
      const lhRock = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 3.2, 2.2, 8), rockMat);
      lhRock.position.set(14.5, -5.8, -22); decorGroup.add(lhRock);
      const lhTower = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.86, 6.4, 12), galleryMarbleMat);
      lhTower.position.set(14.5, -1.6, -22); decorGroup.add(lhTower);
      const lhLamp = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.7, 10), warmLanternMat);
      lhLamp.position.set(14.5, 1.85, -22); decorGroup.add(lhLamp);
      const lhBeam = new THREE.Mesh(
        new THREE.ConeGeometry(1.4, 8.5, 10, 1, true),
        new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
      );
      lhBeam.rotation.z = Math.PI * 0.5; lhBeam.position.set(4.2, 0, 0);
      lhLamp.add(lhBeam);
      rotatingBeacons.push(lhLamp);

      const cityMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.8 });
      for (const [cx, cw, ch, cz] of [
        [-28, 3.8, 12, -29], [-22, 4.0, 16, -31], [-15.5, 4.4, 19, -34], [-9, 3.6, 13, -33],
        [9.5, 3.8, 14, -33], [18, 4.4, 18, -32], [25, 3.8, 13, -30], [31, 3.6, 11, -28],
      ] as const) {
        const tower = new THREE.Mesh(new THREE.BoxGeometry(cw, ch, cw), cityMat);
        tower.position.set(cx, -6.8 + ch * 0.5, cz); decorGroup.add(tower);
      }
    }

    const deckDepth = theme === 'pruegel_weg'
      ? 6.4
      : theme === 'himmel_bruecke'
        ? 5.6
        : theme === 'wolken_dojo'
          ? 6.26
          : theme === 'sturm_zitadelle' || theme === 'kristall_grotte' || theme === 'bambus_garten'
            ? 6.0
            : 6.2;
    addBeveledEdgeMarkers(segments, deckHeight, deckDepth, theme === 'pruegel_weg');
    addThemeLadders(theme);
    addThemeJumpPads(theme);

    // --- 2. STRUCTURALLY ANCHORED OR HOVERING MOVING COMBAT PLATFORMS PER MAP ---
    for (let idx = 0; idx < plats.length; idx++) {
      const p = plats[idx];
      const pg = new THREE.Group();
      pg.position.set(p.x, p.y - p.h * 0.5, 0);
      const isMoving = Boolean((p.moveAmpX ?? 0) > 0.01 || (p.moveAmpY ?? 0) > 0.01);
      // Only draw ground-anchored pillars if the platform is static AND directly above a floor segment
      const hasFloorUnder = segments.some((s) => Math.abs(p.x - s.x) <= s.w * 0.5 - 0.3);
      const drawSupports = !isMoving && hasFloorUnder;
      const supportH = p.y - p.h;
      const rearZ = -0.96;

      if (theme === 'wolken_dojo') {
        pg.add(new THREE.Mesh(new THREE.BoxGeometry(p.w, p.h, 2.2), woodDeckMat));
        const trim = new THREE.Mesh(new THREE.BoxGeometry(p.w + 0.18, 0.09, 2.38), bronzeMat);
        trim.position.y = -0.04; pg.add(trim);
        const subStone = new THREE.Mesh(new THREE.CylinderGeometry(p.w * 0.42, p.w * 0.24, 0.42, 6), rockMat);
        subStone.scale.set(1.05, 1, 0.65);
        subStone.position.y = -p.h * 0.5 - 0.22; pg.add(subStone);
        if (drawSupports) {
          for (const ox of [-p.w * 0.36, p.w * 0.36]) {
            const leg = new THREE.Mesh(new THREE.BoxGeometry(0.22, supportH, 0.22), timberPostMat);
            leg.position.set(ox, -p.h * 0.5 - supportH * 0.5, rearZ);
            pg.add(leg);
            addStrut(
              pg,
              new THREE.Vector3(ox, -p.h * 0.5 - 0.72, rearZ),
              new THREE.Vector3(ox * 0.58, -p.h * 0.5, rearZ),
              0.12,
              bronzeMat,
            );
          }
        }
      } else if (theme === 'skizzen_plateau') {
        const isCenter = isMoving || Math.abs(p.x) < 0.8;
        pg.add(new THREE.Mesh(new THREE.BoxGeometry(p.w, p.h, 2.1), new THREE.MeshStandardMaterial({ color: isCenter ? 0xfef08a : 0xfbbf24, roughness: 0.72 })));
        const border = new THREE.Mesh(new THREE.BoxGeometry(p.w + 0.12, p.h - 0.02, 1.9), inkLineMat);
        border.position.z = -0.22; pg.add(border);
        if (drawSupports) {
          for (const ox of [-p.w * 0.34, p.w * 0.34]) {
            const strut = new THREE.Mesh(new THREE.BoxGeometry(0.08, supportH, 0.08), inkLineMat);
            strut.position.set(ox, -p.h * 0.5 - supportH * 0.5, rearZ);
            pg.add(strut);
          }
        }
      } else if (theme === 'bade_halle') {
        pg.add(new THREE.Mesh(new THREE.BoxGeometry(p.w, p.h, 2.2), marbleDeckMat));
        for (const d of [-1, 1]) {
          const cap = new THREE.Mesh(new THREE.CylinderGeometry(p.h * 0.5, p.h * 0.5, 2.18, 14), chromeMat);
          cap.rotation.x = Math.PI * 0.5; cap.position.set(d * (p.w * 0.5), 0, 0); pg.add(cap);
        }
        if (drawSupports) {
          for (const ox of [-p.w * 0.34, p.w * 0.34]) {
            const stanchion = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, supportH, 12), chromeMat);
            stanchion.position.set(ox, -p.h * 0.5 - supportH * 0.5, rearZ);
            pg.add(stanchion);
          }
        }
      } else if (theme === 'neon_klippe') {
        const pad = new THREE.Mesh(new THREE.CylinderGeometry(p.w * 0.52, p.w * 0.45, p.h, 6), cyberDeckMat);
        pad.scale.set(1, 1, 0.55); pg.add(pad);
        const rim = new THREE.Mesh(new THREE.BoxGeometry(p.w + 0.08, 0.06, 2.28), cyanNeonMat);
        rim.position.y = -0.04; pg.add(rim);
        if (drawSupports) {
          const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.68, supportH, 0.34), darkMetalMat);
          pylon.position.set(0, -p.h * 0.5 - supportH * 0.5, rearZ);
          pg.add(pylon);
        }
      } else if (theme === 'sturm_zitadelle') {
        const topPlate = new THREE.Mesh(new THREE.BoxGeometry(p.w, p.h * 0.6, 2.2), steelDeckMat);
        topPlate.position.y = p.h * 0.2; pg.add(topPlate);
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(p.w + 0.06, 0.08, 2.26), hazardMat);
        stripe.position.y = -0.05; pg.add(stripe);
        if (drawSupports) {
          for (const ox of [-p.w * 0.38, p.w * 0.38]) {
            const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.32, supportH, 0.32), darkMetalMat);
            pillar.position.set(ox, -p.h * 0.5 - supportH * 0.5, rearZ);
            pg.add(pillar);
          }
        }
      } else if (theme === 'welt_gipfel') {
        const capRock = new THREE.Mesh(new THREE.DodecahedronGeometry(p.w * 0.48, 1), rockMat);
        capRock.scale.set(1.02, 0.24, 0.85); capRock.position.y = -0.28; pg.add(capRock);
        const flatTop = new THREE.Mesh(new THREE.BoxGeometry(p.w, p.h, 2.15), basaltDeckMat);
        flatTop.position.y = 0; pg.add(flatTop);
        if (drawSupports) {
          const spire = new THREE.Mesh(new THREE.CylinderGeometry(p.w * 0.24, p.w * 0.38, supportH, 7), rockMat);
          spire.scale.set(1, 1, 0.45);
          spire.position.set(0, -p.h * 0.5 - supportH * 0.5, rearZ);
          pg.add(spire);
        }
      } else if (theme === 'kristall_grotte') {
        pg.add(new THREE.Mesh(new THREE.BoxGeometry(p.w, p.h, 2.2), crystalDeckMat));
        const trim = new THREE.Mesh(new THREE.BoxGeometry(p.w + 0.12, 0.08, 2.28), idx % 2 === 1 ? cyanCrystalMat : crystalGlowMat);
        trim.position.y = -0.05; pg.add(trim);
      } else if (theme === 'wuesten_ruine') {
        pg.add(new THREE.Mesh(new THREE.BoxGeometry(p.w, p.h, 2.2), sandstoneDeckMat));
        if (drawSupports) {
          for (const ox of [-p.w * 0.34, p.w * 0.34]) {
            const col = new THREE.Mesh(new THREE.BoxGeometry(0.32, supportH, 0.32), sandstoneMat);
            col.position.set(ox, -p.h * 0.5 - supportH * 0.5, rearZ);
            pg.add(col);
          }
        }
      } else if (theme === 'mond_station') {
        pg.add(new THREE.Mesh(new THREE.BoxGeometry(p.w, p.h, 2.18), lunarDeckMat));
        const trim = new THREE.Mesh(new THREE.BoxGeometry(p.w + 0.08, 0.07, 2.26), cyanNeonMat);
        trim.position.y = -0.05; pg.add(trim);
      } else if (theme === 'bambus_garten') {
        pg.add(new THREE.Mesh(new THREE.BoxGeometry(p.w, p.h, 2.15), bambooDeckMat));
        if (drawSupports) {
          for (const ox of [-p.w * 0.36, p.w * 0.36]) {
            const post = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, supportH, 8), bambooStalkMat);
            post.position.set(ox, -p.h * 0.5 - supportH * 0.5, rearZ);
            pg.add(post);
          }
        }
      } else if (theme === 'eis_gipfel') {
        pg.add(new THREE.Mesh(new THREE.BoxGeometry(p.w, p.h, 2.2), new THREE.MeshStandardMaterial({ color: 0x7cb8d4, emissive: 0x0369a1, emissiveIntensity: 0.04, roughness: 0.36, metalness: 0.18 })));
        const trim = new THREE.Mesh(new THREE.BoxGeometry(p.w + 0.12, 0.08, 2.28), cyanCrystalMat);
        trim.position.y = -0.05; pg.add(trim);
        if (drawSupports) {
          for (const ox of [-p.w * 0.34, p.w * 0.34]) {
            const icPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, supportH, 6), cyanCrystalMat);
            icPillar.position.set(ox, -p.h * 0.5 - supportH * 0.5, rearZ);
            pg.add(icPillar);
          }
        }
      } else if (theme === 'piraten_schiff') {
        pg.add(new THREE.Mesh(new THREE.BoxGeometry(p.w, p.h, 2.2), woodDeckMat));
        const trim = new THREE.Mesh(new THREE.BoxGeometry(p.w + 0.14, 0.08, 2.3), bronzeMat);
        trim.position.y = -0.04; pg.add(trim);
        if (drawSupports) {
          for (const ox of [-p.w * 0.38, p.w * 0.38]) {
            const beam = new THREE.Mesh(new THREE.BoxGeometry(0.22, supportH, 0.22), timberPostMat);
            beam.position.set(ox, -p.h * 0.5 - supportH * 0.5, rearZ);
            pg.add(beam);
          }
        }
      } else if (theme === 'kirsch_garten') {
        pg.add(new THREE.Mesh(new THREE.BoxGeometry(p.w, p.h, 2.2), new THREE.MeshStandardMaterial({ color: 0x3b3348, roughness: 0.72 })));
        const trim = new THREE.Mesh(new THREE.BoxGeometry(p.w + 0.14, 0.08, 2.3), new THREE.MeshStandardMaterial({ color: 0xbe123c, roughness: 0.4 }));
        trim.position.y = -0.04; pg.add(trim);
        if (drawSupports) {
          for (const ox of [-p.w * 0.35, p.w * 0.35]) {
            const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, supportH, 8), timberPostMat);
            post.position.set(ox, -p.h * 0.5 - supportH * 0.5, rearZ);
            pg.add(post);
          }
        }
      } else {
        // himmel_bruecke
        pg.add(new THREE.Mesh(new THREE.BoxGeometry(p.w, p.h, 2.2), asphaltDeckMat));
        const rail = new THREE.Mesh(new THREE.BoxGeometry(p.w + 0.08, 0.08, 2.28), chromeMat);
        rail.position.y = -0.04; pg.add(rail);
      }

      // Hover thruster / levitation crystal underneath moving or chasm-spanning platforms
      if (isMoving || !hasFloorUnder) {
        const hoverPod = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.16, 0.32, 8), darkMetalMat);
        hoverPod.position.set(0, -p.h * 0.5 - 0.18, 0);
        pg.add(hoverPod);
        const thrusterMat = theme === 'welt_gipfel' ? orangeRimMat : cyanNeonMat;
        const hoverCore = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.1, 0.12, 8), thrusterMat);
        hoverCore.position.set(0, -p.h * 0.5 - 0.35, 0);
        pg.add(hoverCore);
        const hoverGlow = new THREE.Sprite(new THREE.SpriteMaterial({
          map: textures.glowSprite,
          color: theme === 'welt_gipfel' ? 0xf97316 : 0x38bdf8,
          transparent: true,
          opacity: 0.2,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }));
        hoverGlow.position.set(0, -p.h * 0.5 - 0.42, 0);
        hoverGlow.scale.set(1.4, 0.78, 1);
        pg.add(hoverGlow);
      }

      platGroup.add(pg);
      platformGroups.push(pg);
    }
  }

  // 3. Drifting atmospheric clouds
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xfff7ed, roughness: 0.96, metalness: 0.0, envMapIntensity: 0.25 });
  const cloudCount = 30;
  const clouds = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), cloudMat, cloudCount);
  const cloudSeeds: { x: number; y: number; z: number; sx: number; sy: number; sz: number; spd: number }[] = [];
  const dummy = new THREE.Object3D();
  for (let c = 0; c < 10; c++) {
    const bx = -42 + c * 9.2;
    const by = c % 2 === 0 ? -5.8 - (c % 2) * 1.1 : 5.4 + (c % 3) * 1.1;
    const bz = -25 - (c % 4) * 4.2;
    const spd = 0.18 + (c % 4) * 0.08;
    const baseS = 1.6 + (c % 3) * 0.5;
    for (const [ox, oy, oz, sx, sy] of [
      [0, 0.25, 0, baseS * 1.15, baseS * 0.85],
      [-baseS * 0.95, -0.1, 0.1, baseS * 0.85, baseS * 0.65],
      [baseS * 0.95, -0.12, -0.1, baseS * 0.88, baseS * 0.68],
    ] as [number, number, number, number, number][]) {
      const seed = { x: bx + ox, y: by + oy, z: bz + oz, sx, sy, sz: sx * 0.72, spd };
      cloudSeeds.push(seed);
      dummy.position.set(seed.x, seed.y, seed.z); dummy.scale.set(seed.sx, seed.sy, seed.sz); dummy.updateMatrix();
      clouds.setMatrixAt(cloudSeeds.length - 1, dummy.matrix);
    }
  }
  clouds.computeBoundingSphere(); clouds.frustumCulled = false; group.add(clouds);

  // 4. Atmospheric glowing magic mote particles (shared material)
  const motes = new THREE.Group();
  const moteGeo = new THREE.SphereGeometry(0.05, 6, 6);
  const moteMat = new THREE.MeshBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0, depthWrite: false });
  const moteParticles: { mesh: THREE.Mesh; x: number; y: number; z: number; spd: number; amp: number }[] = [];
  for (let i = 0; i < 40; i++) {
    const m = new THREE.Mesh(moteGeo, moteMat);
    const x = (Math.random() - 0.5) * 36;
    const y = Math.random() * 9 - 1;
    const z = (Math.random() - 0.5) * 6 - 1;
    m.position.set(x, y, z);
    motes.add(m);
    moteParticles.push({ mesh: m, x, y, z, spd: 0.6 + Math.random() * 1.4, amp: 0.25 + Math.random() * 0.5 });
  }
  motes.visible = false;
  group.add(motes);

  // Destructible Prop Meshes
  const propMeshes = new Map<number, THREE.Group>();
  const crateMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: textures.crateMap, bumpMap: textures.crateBump, bumpScale: 0.04, roughness: 0.76, metalness: 0.08 });
  const pipeMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.24, metalness: 0.88 });
  const deskMat = new THREE.MeshStandardMaterial({ color: 0x334155, emissive: 0x0ea5e9, emissiveIntensity: 0.22, roughness: 0.45, metalness: 0.4 });

  function createPropMesh(p: ArenaProp): THREE.Group {
    const pg = new THREE.Group();
    if (p.kind === 'crate') {
      const box = new THREE.Mesh(new THREE.BoxGeometry(p.w, p.h, p.w), crateMat);
      box.position.y = p.h * 0.5; box.castShadow = true; box.receiveShadow = true; pg.add(box);
    } else if (p.kind === 'pipe') {
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, p.w, 12), pipeMat);
      cyl.rotation.z = Math.PI * 0.5; cyl.position.y = p.h * 0.5; cyl.castShadow = true; pg.add(cyl);
      for (const d of [-1, 1]) {
        const fl = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.12, 12), bronzeMat);
        fl.rotation.z = Math.PI * 0.5; fl.position.set(d * (p.w * 0.48), p.h * 0.5, 0); pg.add(fl);
      }
    } else {
      const body = new THREE.Mesh(new THREE.BoxGeometry(p.w, p.h, 0.85), deskMat);
      body.position.y = p.h * 0.5; body.castShadow = true; pg.add(body);
      const strip = new THREE.Mesh(new THREE.BoxGeometry(p.w + 0.04, 0.07, 0.9), cyanNeonMat);
      strip.position.y = p.h - 0.12; pg.add(strip);
    }
    group.add(pg);
    return pg;
  }

  rebuildMapGeometry('wolken_dojo');

  const applyTheme = (theme: ArenaTheme, scene: THREE.Scene, keyLight: THREE.DirectionalLight, rimLight: THREE.DirectionalLight) => {
    const pal = THEME_PALETTES[theme] ?? THEME_PALETTES.wolken_dojo;
    rebuildMapGeometry(theme);
    skyMat.uniforms.uTop.value.setHex(pal.skyTop);
    skyMat.uniforms.uMid.value.setHex(pal.skyMid);
    skyMat.uniforms.uHorizon.value.setHex(pal.skyHorizon);
    skyMat.uniforms.uSunColor.value.setHex(pal.sun);
    skyMat.uniforms.uStarMix.value = pal.starMix ?? 0.0;
    skyMat.uniforms.uAuroraMix.value = pal.auroraMix ?? 0.0;
    if (pal.sunDir) skyMat.uniforms.uSunDir.value.set(pal.sunDir[0], pal.sunDir[1], pal.sunDir[2]).normalize();
    scene.background = null;
    // Far atmospheric fog only (72..175) so combat deck, platforms, and mid-ground landmarks stay 100% crystal clear
    scene.fog = new THREE.Fog(pal.fog, 72, 175);
    rockMat.color.setHex(pal.islandRock);
    cloudMat.color.setHex(pal.cloud);
    moteMat.color.setHex(pal.moteColor);
    moteMat.opacity = pal.moteOpacity;
    clouds.visible = pal.showClouds;
    motes.visible = pal.showMotes;
    keyLight.color.setHex(pal.keyColor);
    keyLight.intensity = pal.keyIntensity * 0.72;
    rimLight.color.setHex(pal.rimColor);
    rimLight.intensity = pal.rimIntensity * 0.62;
    const isDaylightTheme =
      theme === 'bade_halle' ||
      theme === 'skizzen_plateau' ||
      theme === 'wuesten_ruine' ||
      theme === 'bambus_garten' ||
      theme === 'himmel_bruecke' ||
      theme === 'wolken_dojo' ||
      theme === 'eis_gipfel';
    lightShaftMat.color.setHex(pal.sun);
    lightShaftMat.opacity = isDaylightTheme ? 0.0 : 0.012;
    lightShaftsGroup.visible = !isDaylightTheme;
  };

  const syncProps = (props: ArenaProp[]) => {
    const alive = new Set<number>();
    for (const p of props) {
      if (p.broken) { const e = propMeshes.get(p.id); if (e) e.visible = false; continue; }
      alive.add(p.id);
      let m = propMeshes.get(p.id);
      if (!m) { m = createPropMesh(p); propMeshes.set(p.id, m); }
      m.visible = true; m.position.set(p.x, p.y, -0.68); m.rotation.z = p.angle;
      m.scale.setScalar(p.flashFrames > 0 ? 1.08 : 1.0);
    }
    for (const [id, m] of propMeshes.entries()) if (!alive.has(id)) m.visible = false;
  };

  const syncPlatforms = (theme: ArenaTheme, simTime: number) => {
    const plats = getArenaPlatforms(theme, simTime);
    const count = Math.min(plats.length, platformGroups.length);
    for (let i = 0; i < count; i++) {
      const p = plats[i];
      platformGroups[i].position.set(p.x, p.y - p.h * 0.5, 0);
    }
  };

  const updateAmbient = (time: number) => {
    skyMat.uniforms.uTime.value = time;
    for (let i = 0; i < lightShaftMeshes.length; i++) {
      const base = lightShaftConfigs[i];
      lightShaftMeshes[i].rotation.z = base.rz + Math.sin(time * 0.32 + i * 1.9) * 0.035;
      lightShaftMeshes[i].position.x = base.x + Math.sin(time * 0.22 + i * 1.4) * 0.45;
    }
    if (magmaSeaVisible) {
      magmaSeaMat.uniforms.uTime.value = time;
      magmaGlowLight.intensity = 7.5 + Math.sin(time * 2.8) * 1.6;
    }
    for (const b of rotatingBeacons) b.rotation.y = time * 2.2;
    for (const r of spinningRotorsZ) r.mesh.rotation.z = time * r.speed;
    for (const gp of glidingProps) {
      const span = gp.maxX - gp.minX;
      gp.mesh.position.x = gp.minX + (((time * gp.speed + gp.phase * 4) % span + span) % span);
      gp.mesh.position.y = gp.baseY + Math.sin(time * 1.8 + gp.phase) * gp.bobAmp;
    }
    for (const c of floatingChunks) {
      c.mesh.position.y = c.baseY + Math.sin(time * c.speed + c.phase) * c.amp;
      if (c.spin !== 0) c.mesh.rotation.y += c.spin * 0.016;
    }
    for (const jp of jumpPadRings) {
      jp.mesh.position.y = jp.baseY + Math.sin(time * 4.4 + jp.phase) * 0.07;
      const s = 0.92 + Math.sin(time * 4.4 + jp.phase) * 0.1;
      jp.mesh.scale.set(s, s, 1);
    }

    const pal = THEME_PALETTES[activeTheme];
    if (pal.showMotes) {
      for (let i = 0; i < moteParticles.length; i++) {
        const mp = moteParticles[i];
        mp.mesh.position.y = mp.y + Math.sin(time * mp.spd + i) * mp.amp;
        mp.mesh.position.x = mp.x + Math.cos(time * 0.25 + i) * 0.18;
      }
    }
    if (pal.showClouds) {
      for (let i = 0; i < cloudCount; i++) {
        const s = cloudSeeds[i];
        const cx = ((s.x + time * s.spd + 48) % 96) - 48;
        dummy.position.set(cx, s.y + Math.sin(time * 0.4 + i) * 0.14, s.z);
        dummy.scale.set(s.sx, s.sy, s.sz);
        dummy.updateMatrix();
        clouds.setMatrixAt(i, dummy.matrix);
      }
      clouds.instanceMatrix.needsUpdate = true;
    }
  };

  const dispose = () => {
    group.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Line) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      } else if (obj instanceof THREE.Sprite) {
        obj.material.dispose();
      }
    });
  };

  return { group, applyTheme, syncProps, syncPlatforms, updateAmbient, dispose };
}
