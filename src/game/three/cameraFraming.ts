export interface CameraFramingInput {
  f0x: number;
  f0y: number;
  f0vx: number;
  f1x: number;
  f1y: number;
  f1vx: number;
  aspect: number;
  stageHalfW: number;
  isSlowMo: boolean;
  cameraZoomPulse: number;
  isTitleDemo?: boolean;
  totalTime?: number;
}

export interface CameraFramingResult {
  posX: number;
  posY: number;
  posZ: number;
  lookX: number;
  lookY: number;
  fov: number;
  roll: number;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Computes frustum-accurate dynamic camera framing for mobile portrait, mobile landscape, and desktop.
 * - Zooms IN smoothly when fighters duel up close so stickmen stay large and readable on phones.
 * - Zooms OUT automatically as fighters separate so both remain comfortably inside the viewport.
 * - Tracks fighters all the way to (and slightly beyond) arena edges with subtle 2.5D perspective pan.
 */
export function computeDynamicCameraFraming(input: CameraFramingInput): CameraFramingResult {
  const aspect = clamp(input.aspect || 1.6, 0.38, 3.0);
  const portraitFactor = clamp((1.05 - aspect) / 0.58, 0, 1);

  // Clamp tracked positions to arena + ring-out margin so a falling KO fighter never yanks camera to infinity
  const trackLimX = input.stageHalfW + 2.4;
  const p0x = clamp(input.f0x, -trackLimX, trackLimX);
  const p1x = clamp(input.f1x, -trackLimX, trackLimX);
  const p0y = clamp(input.f0y, -2.8, 10.5);
  const p1y = clamp(input.f1y, -2.8, 10.5);

  const dx = Math.abs(p0x - p1x);
  const dy = Math.abs(p0y - p1y);
  const rawMidX = (p0x + p1x) * 0.5;
  const rawMidY = (p0y + p1y) * 0.5;

  if (input.isTitleDemo) {
    const baseFov = 42;
    const tanHalfV = Math.tan(((baseFov * Math.PI) / 180) * 0.5);
    const tanHalfH = tanHalfV * aspect;
    const demoMidX = clamp(rawMidX, -input.stageHalfW * 0.65, input.stageHalfW * 0.65);
    const demoMidY = clamp(rawMidY * 0.45 + 1.5, 1.35, 3.0);
    const padX = lerp(2.5, 1.75, portraitFactor);
    const reqZ = Math.max((dx * 0.5 + padX) / Math.max(0.14, tanHalfH), 2.35 / tanHalfV);
    const posZ = clamp(reqZ, lerp(8.4, 12.2, portraitFactor), lerp(15.0, 23.0, portraitFactor));
    const sway = Math.sin((input.totalTime ?? 0) * 0.28) * lerp(1.2, 0.45, portraitFactor);
    return {
      posX: demoMidX + sway,
      posY: demoMidY + lerp(0.6, 0.75, portraitFactor),
      posZ,
      lookX: demoMidX,
      lookY: demoMidY - lerp(0.08, 0.35, portraitFactor),
      fov: baseFov,
      roll: clamp((input.f0vx + input.f1vx) * 0.0014, -0.025, 0.025),
    };
  }

  // Dynamic FOV: slightly wider on narrow portrait screens when fighters are very far apart so both stay visible
  const wideSpreadExtraFov = portraitFactor * clamp((dx - 6.0) * 0.9, 0, 7.5);
  const dramaFovTighten = input.cameraZoomPulse * 5.8 + (input.isSlowMo ? 3.8 : 0);
  const fov = clamp(42 + wideSpreadExtraFov - dramaFovTighten, 32, 49.5);

  const tanHalfV = Math.tan(((fov * Math.PI) / 180) * 0.5);
  const tanHalfH = tanHalfV * aspect;

  // Tighter horizontal padding on narrow portrait phones -> big, clear fighters when brawling close!
  const padX = lerp(2.35, 1.58, portraitFactor);
  const padY = lerp(2.05, 2.35, portraitFactor);

  const reqZForX = (dx * 0.5 + padX) / Math.max(0.14, tanHalfH);
  const reqZForY = (dy * 0.5 + padY) / tanHalfV;
  const fitZ = Math.max(reqZForX, reqZForY);

  // Min close-up zoom vs max wide zoom scaled cleanly by aspect ratio
  const minZ = lerp(6.2, 9.6, portraitFactor);
  const maxZ = lerp(19.5, 34.0, portraitFactor);
  const dramaZoomFactor = 1 - clamp(input.cameraZoomPulse * 0.22 + (input.isSlowMo ? 0.17 : 0), 0, 0.34);
  const posZ = clamp(fitZ * dramaZoomFactor, minZ, maxZ);

  // Follow fighters all the way to the arena edges (never stall at 6.4m when fighters are at +-12m!)
  const maxCamX = input.stageHalfW + 1.8;
  const lookX = clamp(rawMidX, -maxCamX, maxCamX);
  // Subtle 2.5D perspective lead toward arena center when fighting near outer rims
  const posX = lookX * 0.94;

  const midY = clamp(rawMidY + 1.28, -0.4, 5.8);
  const posY = midY + (input.isSlowMo ? 0.72 : lerp(0.95, 1.15, portraitFactor));
  // On portrait phones, aim slightly below fighter torso so action sits cleanly between top HUD and bottom touch buttons
  const lookY = midY + (input.isSlowMo ? -0.1 : 0) - portraitFactor * 0.32;

  const momentumTilt = clamp((input.f0vx + input.f1vx) * 0.002, -0.04, 0.04);
  const dramaTilt = input.isSlowMo ? (p0x <= p1x ? 0.045 : -0.045) : 0;

  return {
    posX,
    posY,
    posZ,
    lookX,
    lookY,
    fov,
    roll: momentumTilt + dramaTilt,
  };
}
