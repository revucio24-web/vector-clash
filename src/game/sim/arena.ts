import {
  ArenaJumpPad,
  ArenaLadder,
  ArenaLayout,
  ArenaProp,
  ArenaTheme,
  FloorSegment,
  Platform,
} from './types';

export const ARENA_HALF_WIDTH = 10.5;
export const ARENA_FLOOR_Y = 0;
export const ARENA_CEILING_Y = 7.4;
export const FIGHTER_HURT_W = 0.68;
export const FIGHTER_HURT_H = 1.88;

// 11 genuinely distinct Arena Layouts (expanded ~40-50% for spacious combat and fewer instant ring-outs!)
const ARENA_LAYOUTS: Record<ArenaTheme, ArenaLayout> = {
  // 1. Compact Floating Roof Island + Twin Ladders to Watchtower Decks
  wolken_dojo: {
    theme: 'wolken_dojo',
    halfWidth: 10.2,
    floorSegments: [{ x: 0, w: 20.4, y: 0 }],
    platforms: [
      { x: -5.8, y: 2.35, w: 3.5, h: 0.26, mantleable: true },
      { x: 5.8, y: 2.35, w: 3.5, h: 0.26, mantleable: true },
      { x: 0, y: 4.35, w: 3.8, h: 0.26, mantleable: true, moveAmpX: 1.4, moveSpeed: 1.15, movePhase: 0 },
    ],
    ladders: [
      { x: -4.2, yBottom: 0, yTop: 2.35 },
      { x: 4.2, yBottom: 0, yTop: 2.35 },
    ],
    jumpPads: [],
    spawnX: [-4.5, 4.5],
    layoutTag: 'Leiter-Insel',
  },

  // 2. Sketchpad Twin-Page Chasm! Two split islands with a real center gap + moving bridge raft
  skizzen_plateau: {
    theme: 'skizzen_plateau',
    halfWidth: 10.5,
    floorSegments: [
      { x: -5.8, w: 8.5, y: 0 },
      { x: 5.8, w: 8.5, y: 0 },
    ],
    platforms: [
      { x: 0, y: 1.35, w: 3.4, h: 0.22, mantleable: true, moveAmpY: 0.55, moveSpeed: 1.5, movePhase: 0 },
      { x: -6.0, y: 3.3, w: 3.2, h: 0.22, mantleable: true },
      { x: 6.0, y: 3.3, w: 3.2, h: 0.22, mantleable: true },
    ],
    ladders: [
      { x: -7.2, yBottom: 0, yTop: 3.3 },
      { x: 7.2, yBottom: 0, yTop: 3.3 },
    ],
    jumpPads: [
      { x: -2.4, y: 0, w: 1.1, launchVy: 13.0, launchVx: 4.5 },
      { x: 2.4, y: 0, w: 1.1, launchVy: 13.0, launchVx: -4.5 },
    ],
    spawnX: [-5.8, 5.8],
    layoutTag: 'Doppel-Insel & Schlucht',
  },

  // 3. White Studio: Compact Classic Ring-Out Stage with High Spring Pads
  bade_halle: {
    theme: 'bade_halle',
    halfWidth: 9.8,
    floorSegments: [{ x: 0, w: 19.6, y: 0 }],
    platforms: [
      { x: 0, y: 2.6, w: 5.0, h: 0.24, mantleable: true },
      { x: -6.2, y: 3.9, w: 2.8, h: 0.24, mantleable: true, moveAmpY: 0.45, moveSpeed: 1.3, movePhase: 0 },
      { x: 6.2, y: 3.9, w: 2.8, h: 0.24, mantleable: true, moveAmpY: 0.45, moveSpeed: 1.3, movePhase: Math.PI },
    ],
    ladders: [],
    jumpPads: [
      { x: -7.4, y: 0, w: 1.2, launchVy: 13.8 },
      { x: 7.4, y: 0, w: 1.2, launchVy: 13.8 },
    ],
    spawnX: [-4.4, 4.4],
    layoutTag: 'Sprungfeld-Arena',
  },

  // 4. Neon Sector: 3 Floating Cyber-Isles (Center Hub + 2 Side Isles separated by real drops!)
  neon_klippe: {
    theme: 'neon_klippe',
    halfWidth: 11.0,
    floorSegments: [
      { x: -7.5, w: 5.8, y: 0 },
      { x: 0, w: 6.2, y: 0 },
      { x: 7.5, w: 5.8, y: 0 },
    ],
    platforms: [
      { x: -4.2, y: 2.45, w: 3.2, h: 0.24, mantleable: true, moveAmpX: 1.1, moveSpeed: 1.4, movePhase: 0 },
      { x: 4.2, y: 2.45, w: 3.2, h: 0.24, mantleable: true, moveAmpX: 1.1, moveSpeed: 1.4, movePhase: Math.PI },
      { x: 0, y: 4.3, w: 3.6, h: 0.24, mantleable: true },
    ],
    ladders: [{ x: 0, yBottom: 0, yTop: 4.3 }],
    jumpPads: [
      { x: -8.8, y: 0, w: 1.1, launchVy: 13.6, launchVx: 3.8 },
      { x: 8.8, y: 0, w: 1.1, launchVy: 13.6, launchVx: -3.8 },
    ],
    spawnX: [-6.8, 6.8],
    layoutTag: '3-Insel Cyber-Deck',
  },

  // 5. Steelworks: Industrial Multi-Tier Gantry with 3 Climbable Ladders & Moving Crane Catwalk
  sturm_zitadelle: {
    theme: 'sturm_zitadelle',
    halfWidth: 10.2,
    floorSegments: [{ x: 0, w: 20.4, y: 0 }],
    platforms: [
      { x: -5.0, y: 2.5, w: 4.8, h: 0.26, mantleable: true },
      { x: 5.0, y: 2.5, w: 4.8, h: 0.26, mantleable: true },
      { x: 0, y: 4.65, w: 4.0, h: 0.26, mantleable: true, moveAmpX: 2.6, moveSpeed: 1.25, movePhase: 0 },
    ],
    ladders: [
      { x: -7.0, yBottom: 0, yTop: 2.5 },
      { x: 7.0, yBottom: 0, yTop: 2.5 },
    ],
    jumpPads: [{ x: 0, y: 0, w: 1.3, launchVy: 13.5 }],
    spawnX: [-4.8, 4.8],
    layoutTag: 'Stahl-Gerüst & Leitern',
  },

  // 6. Magma Ridge: High-Stakes Split Volcano Crags with Floating Stepping Stones
  welt_gipfel: {
    theme: 'welt_gipfel',
    halfWidth: 10.4,
    floorSegments: [
      { x: -5.8, w: 8.8, y: 0 },
      { x: 5.8, w: 8.8, y: 0 },
    ],
    platforms: [
      { x: 0, y: 1.55, w: 3.0, h: 0.26, mantleable: true },
      { x: -5.8, y: 3.2, w: 3.0, h: 0.24, mantleable: true, moveAmpY: 0.5, moveSpeed: 1.35, movePhase: 0 },
      { x: 5.8, y: 3.2, w: 3.0, h: 0.24, mantleable: true, moveAmpY: 0.5, moveSpeed: 1.35, movePhase: Math.PI },
      { x: 0, y: 4.75, w: 3.2, h: 0.24, mantleable: true },
    ],
    ladders: [],
    jumpPads: [
      { x: -2.4, y: 0, w: 1.0, launchVy: 13.2, launchVx: 3.6 },
      { x: 2.4, y: 0, w: 1.0, launchVy: 13.2, launchVx: -3.6 },
    ],
    spawnX: [-5.4, 5.4],
    layoutTag: 'Vulkan-Spalte',
  },

  // 7. Sky Bridge: Narrow High-Risk Ring-Out Bridge with Tower Ladders
  himmel_bruecke: {
    theme: 'himmel_bruecke',
    halfWidth: 9.2,
    floorSegments: [{ x: 0, w: 18.4, y: 0 }],
    platforms: [
      { x: -6.8, y: 2.55, w: 3.0, h: 0.26, mantleable: true },
      { x: 6.8, y: 2.55, w: 3.0, h: 0.26, mantleable: true },
      { x: 0, y: 4.15, w: 4.0, h: 0.24, mantleable: true, moveAmpX: 1.6, moveSpeed: 1.2, movePhase: 0.6 },
    ],
    ladders: [
      { x: -7.5, yBottom: 0, yTop: 2.55 },
      { x: 7.5, yBottom: 0, yTop: 2.55 },
    ],
    jumpPads: [],
    spawnX: [-4.2, 4.2],
    layoutTag: 'Schmale Ring-Out Brücke',
  },

  // 8. Crystal Cavern: Floating Crystal Isles with Rising Energy Lift Platforms
  kristall_grotte: {
    theme: 'kristall_grotte',
    halfWidth: 10.4,
    floorSegments: [
      { x: -6.2, w: 8.2, y: 0 },
      { x: 6.2, w: 8.2, y: 0 },
    ],
    platforms: [
      { x: 0, y: 1.85, w: 3.5, h: 0.28, mantleable: true, moveAmpY: 0.85, moveSpeed: 1.45, movePhase: 0 },
      { x: -6.5, y: 3.5, w: 3.2, h: 0.26, mantleable: true },
      { x: 6.5, y: 3.5, w: 3.2, h: 0.26, mantleable: true },
    ],
    ladders: [],
    jumpPads: [
      { x: -8.0, y: 0, w: 1.1, launchVy: 13.8 },
      { x: 8.0, y: 0, w: 1.1, launchVy: 13.8 },
    ],
    spawnX: [-5.8, 5.8],
    layoutTag: 'Kristall-Lift & Schlucht',
  },

  // 9. Sandstone Ruins: Pyramid Tiered Arena with Side Ladders & Center Jump Pad
  wuesten_ruine: {
    theme: 'wuesten_ruine',
    halfWidth: 10.4,
    floorSegments: [{ x: 0, w: 20.8, y: 0 }],
    platforms: [
      { x: 0, y: 2.05, w: 5.6, h: 0.28, mantleable: true },
      { x: -6.5, y: 3.65, w: 3.4, h: 0.26, mantleable: true },
      { x: 6.5, y: 3.65, w: 3.4, h: 0.26, mantleable: true },
    ],
    ladders: [
      { x: -2.4, yBottom: 0, yTop: 2.05 },
      { x: 2.4, yBottom: 0, yTop: 2.05 },
    ],
    jumpPads: [{ x: 0, y: 2.05, w: 1.2, launchVy: 12.6 }],
    spawnX: [-5.2, 5.2],
    layoutTag: 'Stufen-Ruine',
  },

  // 10. Lunar Pad: Low-Gravity Floating Orbital Station with Twin Moving Shuttles
  mond_station: {
    theme: 'mond_station',
    halfWidth: 10.2,
    floorSegments: [
      { x: -6.0, w: 8.0, y: 0 },
      { x: 6.0, w: 8.0, y: 0 },
    ],
    platforms: [
      { x: 0, y: 2.1, w: 3.8, h: 0.24, mantleable: true, moveAmpX: 2.2, moveSpeed: 1.25, movePhase: 0 },
      { x: 0, y: 4.2, w: 3.5, h: 0.24, mantleable: true, moveAmpX: 2.2, moveSpeed: 1.25, movePhase: Math.PI },
    ],
    ladders: [],
    jumpPads: [
      { x: -3.0, y: 0, w: 1.1, launchVy: 11.4, launchVx: 3.2 },
      { x: 3.0, y: 0, w: 1.1, launchVy: 11.4, launchVx: -3.2 },
    ],
    spawnX: [-5.8, 5.8],
    layoutTag: 'Orbit-Shuttle Plattformen',
  },

  // 11. Bamboo Bridge: Narrow Water-Pond Boardwalk with Bamboo Climbing Ladders
  bambus_garten: {
    theme: 'bambus_garten',
    halfWidth: 9.4,
    floorSegments: [{ x: 0, w: 18.8, y: 0 }],
    platforms: [
      { x: -5.2, y: 2.25, w: 3.6, h: 0.24, mantleable: true },
      { x: 5.2, y: 2.25, w: 3.6, h: 0.24, mantleable: true },
      { x: 0, y: 4.1, w: 3.8, h: 0.24, mantleable: true },
    ],
    ladders: [
      { x: -6.2, yBottom: 0, yTop: 2.25 },
      { x: 6.2, yBottom: 0, yTop: 2.25 },
      { x: 0, yBottom: 0, yTop: 4.1 },
    ],
    jumpPads: [],
    spawnX: [-4.4, 4.4],
    layoutTag: 'Bambus-Leitern',
  },

  // 12. Prügel-Weg: Long flat battle road with NO Ring-Outs (must brawl down to 0 HP)
  pruegel_weg: {
    theme: 'pruegel_weg',
    halfWidth: 14.0,
    floorSegments: [{ x: 0, w: 28.0, y: 0 }],
    platforms: [],
    ladders: [],
    jumpPads: [],
    spawnX: [-6.0, 6.0],
    layoutTag: 'Langer ebener Weg ohne Abgründe',
    noRingOut: true,
  },

  // 13. Eis-Gipfel: Wide Glacier Ridge with Frost Jump-Pads & Floating Ice Slab
  eis_gipfel: {
    theme: 'eis_gipfel',
    halfWidth: 11.4,
    floorSegments: [{ x: 0, w: 22.8, y: 0 }],
    platforms: [
      { x: -5.5, y: 2.35, w: 3.8, h: 0.26, mantleable: true },
      { x: 5.5, y: 2.35, w: 3.8, h: 0.26, mantleable: true },
      { x: 0, y: 4.0, w: 3.6, h: 0.26, mantleable: true, moveAmpY: 0.65, moveSpeed: 1.35, movePhase: 0.4 },
    ],
    ladders: [],
    jumpPads: [
      { x: -7.8, y: 0, w: 1.2, launchVy: 12.4, launchVx: 2.8 },
      { x: 7.8, y: 0, w: 1.2, launchVy: 12.4, launchVx: -2.8 },
    ],
    spawnX: [-4.6, 4.6],
    layoutTag: 'Gletscher-Sprungfelder',
  },

  // 14. Piraten-Deck: Long Wooden Galleon Ship with Mast Spars & Rope Ladders
  piraten_schiff: {
    theme: 'piraten_schiff',
    halfWidth: 12.2,
    floorSegments: [{ x: 0, w: 24.4, y: 0 }],
    platforms: [
      { x: -6.8, y: 2.35, w: 4.2, h: 0.26, mantleable: true },
      { x: 6.8, y: 2.35, w: 4.2, h: 0.26, mantleable: true },
      { x: 0, y: 4.15, w: 4.4, h: 0.26, mantleable: true },
    ],
    ladders: [
      { x: -5.5, yBottom: 0, yTop: 2.35 },
      { x: 5.5, yBottom: 0, yTop: 2.35 },
      { x: 0, yBottom: 0, yTop: 4.15 },
    ],
    jumpPads: [],
    spawnX: [-4.8, 4.8],
    layoutTag: 'Galeonen-Deck & Strickleitern',
  },

  // 15. Kirsch-Hof: Twin Koi-Pond Courtyard Islands with Central Arch Bridge
  kirsch_garten: {
    theme: 'kirsch_garten',
    halfWidth: 10.6,
    floorSegments: [
      { x: -5.8, w: 9.6, y: 0 },
      { x: 5.8, w: 9.6, y: 0 },
    ],
    platforms: [
      { x: 0, y: 2.05, w: 4.6, h: 0.26, mantleable: true },
      { x: -6.2, y: 3.55, w: 3.6, h: 0.24, mantleable: true },
      { x: 6.2, y: 3.55, w: 3.6, h: 0.24, mantleable: true },
    ],
    ladders: [],
    jumpPads: [],
    spawnX: [-5.2, 5.2],
    layoutTag: 'Koi-Teich & Kirschblüten-Brücke',
  },
};

export function getArenaLayout(theme?: ArenaTheme): ArenaLayout {
  return ARENA_LAYOUTS[theme ?? 'wolken_dojo'] ?? ARENA_LAYOUTS.wolken_dojo;
}

export function getArenaHalfWidth(theme?: ArenaTheme): number {
  return getArenaLayout(theme).halfWidth;
}

export function getArenaFloorSegments(theme?: ArenaTheme): FloorSegment[] {
  return getArenaLayout(theme).floorSegments;
}

export function getArenaLadders(theme?: ArenaTheme): ArenaLadder[] {
  return getArenaLayout(theme).ladders;
}

export function getArenaJumpPads(theme?: ArenaTheme): ArenaJumpPad[] {
  return getArenaLayout(theme).jumpPads;
}

export function getArenaPlatforms(theme?: ArenaTheme, timeSeconds = 0): Platform[] {
  const base = getArenaLayout(theme).platforms;
  if (timeSeconds === 0) return base;
  return base.map((p) => {
    if (!p.moveAmpX && !p.moveAmpY) return p;
    const speed = p.moveSpeed ?? 1.2;
    const phase = p.movePhase ?? 0;
    const s = Math.sin(timeSeconds * speed + phase);
    return {
      ...p,
      x: p.x + (p.moveAmpX ?? 0) * s,
      y: p.y + (p.moveAmpY ?? 0) * s,
    };
  });
}

export function getPlatformVelocityAt(p: Platform, timeSeconds: number): { vx: number; vy: number } {
  if (!p.moveAmpX && !p.moveAmpY) return { vx: 0, vy: 0 };
  const speed = p.moveSpeed ?? 1.2;
  const phase = p.movePhase ?? 0;
  const c = Math.cos(timeSeconds * speed + phase) * speed;
  return {
    vx: (p.moveAmpX ?? 0) * c,
    vy: (p.moveAmpY ?? 0) * c,
  };
}

export function findFloorSegmentAt(x: number, theme?: ArenaTheme, margin = 0.24): FloorSegment | null {
  const segs = getArenaFloorSegments(theme);
  for (const s of segs) {
    if (x >= s.x - s.w * 0.5 - margin && x <= s.x + s.w * 0.5 + margin) {
      return s;
    }
  }
  return null;
}

export const ARENA_PLATFORMS: Platform[] = getArenaPlatforms('wolken_dojo');

export function createInitialProps(
  startId = 1,
  theme?: ArenaTheme,
): { props: ArenaProp[]; nextId: number } {
  let id = startId;
  const layout = getArenaLayout(theme);
  const plats = layout.platforms;
  const segs = layout.floorSegments;

  // Pick valid solid deck coordinates on the actual floor segments (never over a chasm!)
  const leftSeg = segs[0];
  const rightSeg = segs[segs.length - 1];
  const leftOuter = leftSeg ? Math.max(leftSeg.x - leftSeg.w * 0.34, leftSeg.x - 4.2) : -4.4;
  const leftInner = leftSeg ? Math.min(leftSeg.x + leftSeg.w * 0.22, leftSeg.x - 0.8) : -3.1;
  const rightOuter = rightSeg ? Math.min(rightSeg.x + rightSeg.w * 0.34, rightSeg.x + 4.2) : 4.4;
  const rightInner = rightSeg ? Math.max(rightSeg.x - rightSeg.w * 0.22, rightSeg.x + 0.8) : 3.1;

  const props: ArenaProp[] = [
    {
      id: id++, kind: 'crate', x: leftOuter, y: leftSeg?.y ?? 0, vx: 0, vy: 0, w: 0.88, h: 0.88,
      angle: 0, angVel: 0, hp: 24, maxHp: 24, mass: 1.0, broken: false,
      heldBy: null, thrownBy: null, flashFrames: 0, grounded: true,
    },
    {
      id: id++, kind: 'crate', x: leftInner, y: leftSeg?.y ?? 0, vx: 0, vy: 0, w: 0.82, h: 0.82,
      angle: 0, angVel: 0, hp: 22, maxHp: 22, mass: 0.95, broken: false,
      heldBy: null, thrownBy: null, flashFrames: 0, grounded: true,
    },
    {
      id: id++, kind: 'crate', x: rightOuter, y: rightSeg?.y ?? 0, vx: 0, vy: 0, w: 0.88, h: 0.88,
      angle: 0, angVel: 0, hp: 24, maxHp: 24, mass: 1.0, broken: false,
      heldBy: null, thrownBy: null, flashFrames: 0, grounded: true,
    },
    {
      id: id++, kind: 'crate', x: rightInner, y: rightSeg?.y ?? 0, vx: 0, vy: 0, w: 0.82, h: 0.82,
      angle: 0, angVel: 0, hp: 22, maxHp: 22, mass: 0.95, broken: false,
      heldBy: null, thrownBy: null, flashFrames: 0, grounded: true,
    },
  ];

  // Put elevated props on non-moving platforms where possible
  const staticPlats = plats.filter((p) => !p.moveAmpX && !p.moveAmpY);
  if (staticPlats[0]) {
    props.push({
      id: id++, kind: 'pipe', x: staticPlats[0].x, y: staticPlats[0].y, vx: 0, vy: 0, w: 1.25, h: 0.34,
      angle: 0, angVel: 0, hp: 40, maxHp: 40, mass: 0.75, broken: false,
      heldBy: null, thrownBy: null, flashFrames: 0, grounded: true,
    });
  }
  if (staticPlats[1]) {
    props.push({
      id: id++, kind: 'desk', x: staticPlats[1].x, y: staticPlats[1].y, vx: 0, vy: 0, w: 1.15, h: 0.72,
      angle: 0, angVel: 0, hp: 30, maxHp: 30, mass: 1.15, broken: false,
      heldBy: null, thrownBy: null, flashFrames: 0, grounded: true,
    });
  }

  return { props, nextId: id };
}
