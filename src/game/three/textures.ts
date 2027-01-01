import * as THREE from 'three';

export interface ArenaTextures {
  floorAlbedo: THREE.CanvasTexture;
  floorRoughness: THREE.CanvasTexture;
  woodDeckMap: THREE.CanvasTexture;
  marbleTileMap: THREE.CanvasTexture;
  steelPlateMap: THREE.CanvasTexture;
  basaltMagmaMap: THREE.CanvasTexture;
  asphaltRoadMap: THREE.CanvasTexture;
  cyberHexMap: THREE.CanvasTexture;
  paperSheetMap: THREE.CanvasTexture;
  crystalCavernMap: THREE.CanvasTexture;
  sandstoneRuinsMap: THREE.CanvasTexture;
  lunarPadMap: THREE.CanvasTexture;
  bambooDeckMap: THREE.CanvasTexture;
  wallBump: THREE.CanvasTexture;
  crateMap: THREE.CanvasTexture;
  crateBump: THREE.CanvasTexture;
  uiWindowMap: THREE.CanvasTexture;
  uiCodeMap: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  glowSprite: THREE.CanvasTexture;
  dispose: () => void;
}

function configureTex(canvas: HTMLCanvasElement, repeatX: number, repeatY: number, maxAnisotropy: number, srgb = true): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function makeSeededRand(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function createArenaTextures(maxAnisotropy: number): ArenaTextures {
  const rand = makeSeededRand(4219);

  // 1. Clean minimalist cyber deck (neon_klippe)
  const cyberCanvas = document.createElement('canvas');
  cyberCanvas.width = 512; cyberCanvas.height = 512;
  const cx = cyberCanvas.getContext('2d')!;
  cx.fillStyle = '#0d172a';
  cx.fillRect(0, 0, 512, 512);
  cx.strokeStyle = 'rgba(0, 212, 255, 0.14)';
  cx.lineWidth = 2;
  for (let i = 0; i <= 512; i += 128) {
    cx.beginPath(); cx.moveTo(i, 0); cx.lineTo(i, 512); cx.stroke();
    cx.beginPath(); cx.moveTo(0, i); cx.lineTo(512, i); cx.stroke();
  }
  cx.strokeStyle = 'rgba(0, 240, 255, 0.42)';
  cx.lineWidth = 2.5;
  cx.beginPath();
  cx.moveTo(0, 256); cx.lineTo(156, 256); cx.lineTo(186, 226); cx.lineTo(326, 226); cx.lineTo(356, 256); cx.lineTo(512, 256);
  cx.stroke();
  const cyberHexMap = configureTex(cyberCanvas, 3, 1.5, maxAnisotropy);

  // 2. Warm architectural wood planks (wolken_dojo)
  const woodCanvas = document.createElement('canvas');
  woodCanvas.width = 512; woodCanvas.height = 512;
  const wx = woodCanvas.getContext('2d')!;
  const plankCount = 8;
  const ph = 512 / plankCount;
  for (let p = 0; p < plankCount; p++) {
    const shade = 112 + Math.floor((rand() - 0.5) * 26);
    const gShade = 68 + Math.floor((rand() - 0.5) * 18);
    const bShade = 36 + Math.floor((rand() - 0.5) * 10);
    wx.fillStyle = `rgb(${shade},${gShade},${bShade})`;
    wx.fillRect(0, p * ph, 512, ph - 2);
    for (let g = 0; g < 26; g++) {
      wx.strokeStyle = g % 3 === 0 ? 'rgba(255,220,170,0.08)' : 'rgba(42,20,8,0.16)';
      wx.lineWidth = 1 + rand() * 1.4;
      wx.beginPath();
      const gy = p * ph + rand() * (ph - 4);
      wx.moveTo(0, gy);
      wx.bezierCurveTo(170, gy + (rand() - 0.5) * 6, 340, gy + (rand() - 0.5) * 6, 512, gy);
      wx.stroke();
    }
    wx.fillStyle = 'rgba(28, 14, 6, 0.72)';
    wx.fillRect(0, (p + 1) * ph - 2, 512, 2);
    const jointX = Math.floor(((p * 173 + 90) % 420) + 40);
    wx.fillRect(jointX, p * ph, 2, ph);
    wx.fillStyle = 'rgba(42,24,10,0.5)';
    wx.beginPath(); wx.arc(jointX - 10, p * ph + 16, 2.5, 0, Math.PI * 2); wx.fill();
    wx.beginPath(); wx.arc(jointX + 12, p * ph + ph - 16, 2.5, 0, Math.PI * 2); wx.fill();
  }
  const woodDeckMap = configureTex(woodCanvas, 4, 2, maxAnisotropy);

  // 3. Minimalist gallery white marble/ceramic tiles (bade_halle)
  const marCanvas = document.createElement('canvas');
  marCanvas.width = 512; marCanvas.height = 512;
  const mx = marCanvas.getContext('2d')!;
  mx.fillStyle = '#f1f5f9';
  mx.fillRect(0, 0, 512, 512);
  for (let v = 0; v < 18; v++) {
    mx.strokeStyle = v % 2 === 0 ? 'rgba(148,163,184,0.16)' : 'rgba(203,213,225,0.22)';
    mx.lineWidth = 1.5 + rand() * 2.5;
    mx.beginPath();
    let vx = rand() * 512; let vy = 0;
    mx.moveTo(vx, vy);
    for (let s = 0; s < 8; s++) {
      vx += (rand() - 0.5) * 90;
      vy += 64;
      mx.lineTo(vx, vy);
    }
    mx.stroke();
  }
  for (let i = 0; i <= 512; i += 128) {
    mx.fillStyle = 'rgba(100,116,139,0.24)';
    mx.fillRect(i, 0, 2, 512);
    mx.fillRect(0, i, 512, 2);
    mx.fillStyle = 'rgba(255,255,255,0.7)';
    mx.fillRect(i + 2, 0, 2, 512);
    mx.fillRect(0, i + 2, 512, 2);
  }
  const marbleTileMap = configureTex(marCanvas, 4, 2, maxAnisotropy);

  // 4. Clean brushed steel plates (sturm_zitadelle)
  const stCanvas = document.createElement('canvas');
  stCanvas.width = 512; stCanvas.height = 512;
  const sx = stCanvas.getContext('2d')!;
  sx.fillStyle = '#334155';
  sx.fillRect(0, 0, 512, 512);
  sx.fillStyle = '#3b495e';
  sx.fillRect(8, 8, 240, 240);
  sx.fillRect(264, 264, 240, 240);
  sx.strokeStyle = 'rgba(15,23,42,0.65)';
  sx.lineWidth = 4;
  sx.strokeRect(2, 2, 252, 252); sx.strokeRect(258, 2, 252, 252);
  sx.strokeRect(2, 258, 252, 252); sx.strokeRect(258, 258, 252, 252);
  sx.fillStyle = '#64748b';
  for (const bx of [18, 238, 274, 494]) {
    for (const by of [18, 238, 274, 494]) {
      sx.beginPath(); sx.arc(bx, by, 3.5, 0, Math.PI * 2); sx.fill();
    }
  }
  const steelPlateMap = configureTex(stCanvas, 3, 1.6, maxAnisotropy);

  // 5. Clean volcanic basalt with selective glowing magma fissures (welt_gipfel)
  const volCanvas = document.createElement('canvas');
  volCanvas.width = 1024; volCanvas.height = 512;
  const vx = volCanvas.getContext('2d')!;
  vx.fillStyle = '#231c21';
  vx.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 160; i++) {
    const shade = 34 + Math.floor(rand() * 20);
    const rx = rand() * 1024;
    const ry = rand() * 512;
    const rad = 12 + rand() * 26;
    vx.fillStyle = `rgba(${shade + 5},${shade},${shade + 3},0.28)`;
    vx.beginPath(); vx.arc(rx, ry, rad, 0, Math.PI * 2); vx.fill();
  }
  const drawCrack = (startX: number, startY: number, steps: number, width: number, angle: number) => {
    let x = startX; let y = startY; let a = angle;
    const pts: [number, number][] = [[x, y]];
    for (let i = 0; i < steps; i++) {
      a += (rand() - 0.5) * 0.95;
      x += Math.cos(a) * (20 + rand() * 22);
      y += Math.sin(a) * (20 + rand() * 22);
      pts.push([x, y]);
    }
    const strokePts = (col: string, lw: number) => {
      vx.strokeStyle = col; vx.lineWidth = lw; vx.lineCap = 'round'; vx.lineJoin = 'round';
      vx.beginPath();
      pts.forEach(([px, py], i) => (i === 0 ? vx.moveTo(px, py) : vx.lineTo(px, py)));
      vx.stroke();
    };
    strokePts('rgba(234, 88, 12, 0.25)', width * 3.6);
    strokePts('rgba(249, 115, 22, 0.65)', width * 1.5);
    strokePts('rgba(254, 240, 138, 0.9)', width * 0.65);
  };
  for (let c = 0; c < 9; c++) {
    drawCrack(64 + rand() * 896, 48 + rand() * 416, 4 + Math.floor(rand() * 3), 1.4 + rand() * 1.0, rand() * Math.PI * 2);
  }
  const basaltMagmaMap = configureTex(volCanvas, 1, 1, maxAnisotropy);

  // 6. Clean smooth bridge asphalt road (himmel_bruecke)
  const aspCanvas = document.createElement('canvas');
  aspCanvas.width = 512; aspCanvas.height = 512;
  const ax = aspCanvas.getContext('2d')!;
  ax.fillStyle = '#3b485b';
  ax.fillRect(0, 0, 512, 512);
  ax.fillStyle = 'rgba(15,23,42,0.12)';
  ax.fillRect(0, 108, 512, 82);
  ax.fillRect(0, 322, 512, 82);
  ax.fillStyle = 'rgba(226,232,240,0.08)';
  ax.fillRect(0, 22, 512, 8);
  ax.fillRect(0, 482, 512, 8);
  const asphaltRoadMap = configureTex(aspCanvas, 3, 1.4, maxAnisotropy);

  // 7. Sketchbook paper sheet texture (skizzen_plateau)
  const ppCanvas = document.createElement('canvas');
  ppCanvas.width = 512; ppCanvas.height = 512;
  const px = ppCanvas.getContext('2d')!;
  px.fillStyle = '#ece6d8';
  px.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 6500; i++) {
    px.fillStyle = i % 2 === 0 ? 'rgba(120,108,90,0.08)' : 'rgba(90,100,120,0.05)';
    px.fillRect(rand() * 512, rand() * 512, 2, 1);
  }
  px.strokeStyle = 'rgba(96, 148, 214, 0.42)';
  px.lineWidth = 1.6;
  for (let y = 0; y <= 512; y += 32) {
    px.beginPath(); px.moveTo(0, y); px.lineTo(512, y); px.stroke();
  }
  const paperSheetMap = configureTex(ppCanvas, 3, 2, maxAnisotropy);

  // 8. NEW: Crystal Cavern facet stone & amethyst veins (kristall_grotte)
  const cryCanvas = document.createElement('canvas');
  cryCanvas.width = 512; cryCanvas.height = 512;
  const crx = cryCanvas.getContext('2d')!;
  crx.fillStyle = '#181331';
  crx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 64; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const r = 18 + rand() * 44;
    crx.fillStyle = i % 3 === 0 ? 'rgba(129, 140, 248, 0.14)' : i % 3 === 1 ? 'rgba(192, 132, 252, 0.12)' : 'rgba(30, 27, 75, 0.42)';
    crx.beginPath();
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2 + rand() * 0.4;
      const vx0 = x + Math.cos(a) * r;
      const vy0 = y + Math.sin(a) * r;
      if (k === 0) crx.moveTo(vx0, vy0); else crx.lineTo(vx0, vy0);
    }
    crx.closePath();
    crx.fill();
  }
  crx.strokeStyle = 'rgba(103, 232, 249, 0.34)';
  crx.lineWidth = 2;
  for (let v = 0; v < 9; v++) {
    crx.beginPath();
    let vx0 = rand() * 512; let vy0 = 0;
    crx.moveTo(vx0, vy0);
    for (let s = 0; s < 6; s++) {
      vx0 += (rand() - 0.5) * 70;
      vy0 += 86;
      crx.lineTo(vx0, vy0);
    }
    crx.stroke();
  }
  const crystalCavernMap = configureTex(cryCanvas, 3.5, 1.8, maxAnisotropy);

  // 9. NEW: Carved Desert Sandstone blocks (wuesten_ruine)
  const sndCanvas = document.createElement('canvas');
  sndCanvas.width = 512; sndCanvas.height = 512;
  const sdx = sndCanvas.getContext('2d')!;
  sdx.fillStyle = '#c9935b';
  sdx.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 4; row++) {
    const ry = row * 128;
    const offset = row % 2 === 0 ? 0 : 128;
    for (let col = -1; col < 3; col++) {
      const bx = col * 256 + offset;
      const shade = 186 + Math.floor((rand() - 0.5) * 28);
      sdx.fillStyle = `rgb(${shade}, ${Math.floor(shade * 0.72)}, ${Math.floor(shade * 0.44)})`;
      sdx.fillRect(bx + 3, ry + 3, 250, 122);
      // Warm stone grain specks
      for (let g = 0; g < 160; g++) {
        sdx.fillStyle = g % 2 === 0 ? 'rgba(255,244,214,0.12)' : 'rgba(92,52,20,0.12)';
        sdx.fillRect(bx + 6 + rand() * 240, ry + 6 + rand() * 112, 3, 2);
      }
      // Subtle geometric fret border
      sdx.strokeStyle = 'rgba(120, 66, 22, 0.32)';
      sdx.lineWidth = 2;
      sdx.strokeRect(bx + 14, ry + 14, 228, 100);
    }
  }
  const sandstoneRuinsMap = configureTex(sndCanvas, 4, 2, maxAnisotropy);

  // 10. Clean Lunar Station Orbital Deck Plate (mond_station)
  const lunCanvas = document.createElement('canvas');
  lunCanvas.width = 512; lunCanvas.height = 512;
  const lx = lunCanvas.getContext('2d')!;
  lx.fillStyle = '#4b596d';
  lx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 256) {
    for (let x = 0; x < 512; x += 256) {
      lx.fillStyle = (x + y) % 512 === 0 ? '#55657a' : '#465468';
      lx.fillRect(x + 3, y + 3, 250, 250);
      lx.strokeStyle = 'rgba(15, 23, 42, 0.42)';
      lx.lineWidth = 3;
      lx.strokeRect(x + 3, y + 3, 250, 250);
    }
  }
  lx.fillStyle = 'rgba(56, 189, 248, 0.34)';
  lx.fillRect(0, 248, 512, 16);
  const lunarPadMap = configureTex(lunCanvas, 3, 1.5, maxAnisotropy);

  // 11. NEW: Emerald Bamboo Garden Deck Slats (bambus_garten)
  const bamCanvas = document.createElement('canvas');
  bamCanvas.width = 512; bamCanvas.height = 512;
  const bmx = bamCanvas.getContext('2d')!;
  bmx.fillStyle = '#4d7c3f';
  bmx.fillRect(0, 0, 512, 512);
  const slatCount = 12;
  const sh = 512 / slatCount;
  for (let s = 0; s < slatCount; s++) {
    const gCol = 112 + Math.floor((rand() - 0.5) * 28);
    bmx.fillStyle = `rgb(${Math.floor(gCol * 0.62)}, ${gCol}, ${Math.floor(gCol * 0.44)})`;
    bmx.fillRect(0, s * sh + 2, 512, sh - 4);
    for (let k = 0; k < 18; k++) {
      bmx.strokeStyle = 'rgba(236, 253, 245, 0.1)';
      bmx.lineWidth = 1.2;
      bmx.beginPath();
      const gy = s * sh + 4 + rand() * (sh - 8);
      bmx.moveTo(0, gy); bmx.lineTo(512, gy); bmx.stroke();
    }
    const nodeX = Math.floor(((s * 149 + 70) % 420) + 46);
    bmx.fillStyle = 'rgba(20, 48, 18, 0.62)';
    bmx.fillRect(nodeX, s * sh + 2, 5, sh - 4);
    bmx.fillRect(0, (s + 1) * sh - 2, 512, 2);
  }
  const bambooDeckMap = configureTex(bamCanvas, 4, 2, maxAnisotropy);

  // Base drafting-mat floor albedo & roughness
  const floorAlbedo = cyberHexMap;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = 256; roughCanvas.height = 256;
  const rctx = roughCanvas.getContext('2d')!;
  rctx.fillStyle = '#888888';
  rctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 90; i++) {
    const r = 8 + rand() * 28;
    rctx.fillStyle = i % 2 === 0 ? 'rgba(215,215,215,0.09)' : 'rgba(55,55,55,0.12)';
    rctx.beginPath(); rctx.arc(rand() * 256, rand() * 256, r, 0, Math.PI * 2); rctx.fill();
  }
  const floorRoughness = configureTex(roughCanvas, 5, 2.5, maxAnisotropy, false);

  const wallCanvas = document.createElement('canvas');
  wallCanvas.width = 256; wallCanvas.height = 256;
  const wctx = wallCanvas.getContext('2d')!;
  wctx.fillStyle = '#808080'; wctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 2) {
    const shade = 115 + Math.floor(rand() * 26);
    wctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    wctx.fillRect(0, y, 256, 1);
  }
  const wallBump = configureTex(wallCanvas, 1, 1, maxAnisotropy, false);

  const crateCanvas = document.createElement('canvas');
  crateCanvas.width = 256; crateCanvas.height = 256;
  const cctx = crateCanvas.getContext('2d')!;
  cctx.fillStyle = '#9c6b3b'; cctx.fillRect(0, 0, 256, 256);
  for (let p = 0; p < 4; p++) {
    const py = p * 64;
    cctx.fillStyle = p % 2 === 0 ? '#a87442' : '#8f5f32';
    cctx.fillRect(0, py + 2, 256, 60);
    for (let g = 0; g < 16; g++) {
      cctx.fillStyle = 'rgba(55,30,10,0.14)';
      cctx.fillRect(0, py + 4 + g * 3.6, 256, 1.5);
    }
  }
  cctx.strokeStyle = '#6c4420'; cctx.lineWidth = 18; cctx.strokeRect(9, 9, 238, 238);
  cctx.beginPath(); cctx.moveTo(18, 18); cctx.lineTo(238, 238); cctx.stroke();
  cctx.strokeStyle = 'rgba(255,215,150,0.25)'; cctx.lineWidth = 2; cctx.strokeRect(20, 20, 216, 216);
  const crateMap = configureTex(crateCanvas, 1, 1, maxAnisotropy);
  const crateBump = new THREE.CanvasTexture(crateCanvas);

  // Floating Studio Displays (neon_klippe)
  const uiCanvas = document.createElement('canvas');
  uiCanvas.width = 512; uiCanvas.height = 320;
  const uctx = uiCanvas.getContext('2d')!;
  uctx.fillStyle = 'rgba(9, 17, 34, 0.9)'; uctx.fillRect(0, 0, 512, 320);
  uctx.fillStyle = '#142442'; uctx.fillRect(0, 0, 512, 36);
  for (const [cxp, col] of [[20, '#ff6b4a'], [40, '#fbbf24'], [60, '#22d3ee']] as const) {
    uctx.fillStyle = col; uctx.beginPath(); uctx.arc(cxp, 18, 6, 0, Math.PI * 2); uctx.fill();
  }
  uctx.strokeStyle = 'rgba(56, 189, 248, 0.24)'; uctx.lineWidth = 1;
  for (let x = 24; x < 488; x += 40) { uctx.beginPath(); uctx.moveTo(x, 60); uctx.lineTo(x, 280); uctx.stroke(); }
  for (const b of [
    { y: 74, w: 180, c: '#f97316' },
    { y: 112, w: 290, c: '#06b6d4' },
    { y: 150, w: 140, c: '#38bdf8' },
    { y: 188, w: 340, c: '#fb923c' },
    { y: 226, w: 220, c: '#22d3ee' },
  ]) {
    uctx.fillStyle = b.c; uctx.globalAlpha = 0.58; uctx.fillRect(42, b.y, b.w, 18); uctx.globalAlpha = 1;
  }
  uctx.strokeStyle = 'rgba(0, 229, 255, 0.52)'; uctx.lineWidth = 3; uctx.strokeRect(2, 2, 508, 316);
  const uiWindowMap = configureTex(uiCanvas, 1, 1, maxAnisotropy);

  const codeCanvas = document.createElement('canvas');
  codeCanvas.width = 512; codeCanvas.height = 320;
  const kctx = codeCanvas.getContext('2d')!;
  kctx.fillStyle = 'rgba(8, 15, 28, 0.9)'; kctx.fillRect(0, 0, 512, 320);
  kctx.fillStyle = '#14223a'; kctx.fillRect(0, 0, 512, 34);
  kctx.strokeStyle = 'rgba(255, 138, 43, 0.48)'; kctx.lineWidth = 3; kctx.strokeRect(2, 2, 508, 316);
  const lineColors = ['#38bdf8', '#94a3b8', '#fb923c', '#22d3ee', '#cbd5e1', '#f59e0b'];
  for (let i = 0; i < 11; i++) {
    kctx.fillStyle = lineColors[i % lineColors.length];
    kctx.globalAlpha = 0.55;
    kctx.fillRect(28 + (i % 3) * 28, 58 + i * 22, 120 + ((i * 83) % 260), 9);
  }
  kctx.globalAlpha = 1;
  const uiCodeMap = configureTex(codeCanvas, 1, 1, maxAnisotropy);

  const shCanvas = document.createElement('canvas');
  shCanvas.width = 128; shCanvas.height = 128;
  const sctx = shCanvas.getContext('2d')!;
  const grad = sctx.createRadialGradient(64, 64, 4, 64, 64, 60);
  grad.addColorStop(0, 'rgba(0,0,0,0.68)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.28)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  sctx.fillStyle = grad; sctx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(shCanvas);

  const glCanvas = document.createElement('canvas');
  glCanvas.width = 128; glCanvas.height = 128;
  const gctx = glCanvas.getContext('2d')!;
  const ggrad = gctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  ggrad.addColorStop(0, 'rgba(255,255,255,0.95)');
  ggrad.addColorStop(0.32, 'rgba(255,255,255,0.36)');
  ggrad.addColorStop(1, 'rgba(255,255,255,0)');
  gctx.fillStyle = ggrad; gctx.fillRect(0, 0, 128, 128);
  const glowSprite = new THREE.CanvasTexture(glCanvas);

  return {
    floorAlbedo,
    floorRoughness,
    woodDeckMap,
    marbleTileMap,
    steelPlateMap,
    basaltMagmaMap,
    asphaltRoadMap,
    cyberHexMap,
    paperSheetMap,
    crystalCavernMap,
    sandstoneRuinsMap,
    lunarPadMap,
    bambooDeckMap,
    wallBump,
    crateMap,
    crateBump,
    uiWindowMap,
    uiCodeMap,
    contactShadow,
    glowSprite,
    dispose: () => {
      woodDeckMap.dispose();
      marbleTileMap.dispose();
      steelPlateMap.dispose();
      basaltMagmaMap.dispose();
      asphaltRoadMap.dispose();
      cyberHexMap.dispose();
      paperSheetMap.dispose();
      crystalCavernMap.dispose();
      sandstoneRuinsMap.dispose();
      lunarPadMap.dispose();
      bambooDeckMap.dispose();
      floorRoughness.dispose();
      wallBump.dispose();
      crateMap.dispose();
      crateBump.dispose();
      uiWindowMap.dispose();
      uiCodeMap.dispose();
      contactShadow.dispose();
      glowSprite.dispose();
    },
  };
}
