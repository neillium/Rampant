import frontLanceUrl from '../assets/images/conduit_px_front_lance.png';
import frontLauncherUrl from '../assets/images/conduit_px_front_launcher.png';
import frontPistolUrl from '../assets/images/conduit_px_front_pistol.png';
import frontRifleUrl from '../assets/images/conduit_px_front_rifle.png';
import frontShotgunUrl from '../assets/images/conduit_px_front_shotgun.png';
import sideLanceUrl from '../assets/images/conduit_px_side_lance.png';
import sideLauncherUrl from '../assets/images/conduit_px_side_launcher.png';
import sidePistolUrl from '../assets/images/conduit_px_side_pistol.png';
import sideRifleUrl from '../assets/images/conduit_px_side_rifle.png';
import sideShotgunUrl from '../assets/images/conduit_px_side_shotgun.png';
import backLanceUrl from '../assets/images/conduit_px_back_lance.png';
import backLauncherUrl from '../assets/images/conduit_px_back_launcher.png';
import backPistolUrl from '../assets/images/conduit_px_back_pistol.png';
import backRifleUrl from '../assets/images/conduit_px_back_rifle.png';
import backShotgunUrl from '../assets/images/conduit_px_back_shotgun.png';
import type { FactionId } from './factions';
import type { WeaponId } from './types';
import type { ClassId } from './classes';
import {
  finalizeWeaponMask,
  getSkinMap,
  getSkinnedSprite,
  registerWeaponVariant,
  subscribeSkinMasksReady,
} from './characterSkins';

export type HeroWeaponPose = 'rifle' | 'pistol' | 'shotgun' | 'launcher' | 'lance';
export type HeroView = 'front' | 'side' | 'back';

/**
 * Integer nearest-neighbor scale matching ARENA_ART_PIXEL_SIZE (2):
 * 44x32 art-pixel frames render at crisp 88x64 CSS pixels.
 */
export const HERO_PIXEL_SCALE = 2;

/**
 * Art-pixel X coordinate of the character's head/body center within each 44x32 frame.
 * Front/side/cast leave extra space on the right for held weapons; back is centered.
 */
export const HERO_VIEW_BODY_ANCHOR_X: Record<HeroView, number> = {
  front: 18,
  side: 18,
  back: 22,
};

/**
 * Tunable configuration for Conduit's visual-only hover-glide animation.
 * Uses only the existing baked 44x32 armed sprites (zero new art assets).
 */
export const CONDUIT_HOVER_CONFIG = {
  /** First row of the sway zone per view (rows <= BELT_ROW never sway). */
  BELT_ROW: {
    front: 22,
    side: 22,
    back: 22,
  } as Record<HeroView, number>,
  /** First row of the dark-navy boots/legs per view (rows >= BOOT_TOP_ROW NEVER sway). */
  BOOT_TOP_ROW: {
    front: 28,
    side: 28,
    back: 29,
  } as Record<HeroView, number>,
  /** Alias kept for callers referencing beltRowByView. */
  beltRowByView: {
    front: 22,
    side: 22,
    back: 22,
  } as Record<HeroView, number>,
  /**
   * Horizontal robe bounds (inclusive, art px) between BELT_ROW and BOOT_TOP_ROW so hanging
   * weapon barrels (launcher/lance/shotgun edge) never shear away from the muzzle anchor.
   */
  robeXBoundsByView: {
    front: { minX: 0, maxX: 27 },
    side: { minX: 0, maxX: 24 },
    back: { minX: 13, maxX: 30 },
  } as Record<HeroView, { minX: number; maxX: number }>,
  /** Travelling hem wave period while moving (seconds). */
  wavePeriodMoveSec: 1.2,
  /** Travelling hem wave period while standing idle (seconds). */
  wavePeriodIdleSec: 2.4,
  /** Stepped frame rate for the travelling hem wave (steps per second). */
  waveStepFps: 8,
  /** Phase offset per art-pixel row down the robe (radians). */
  waveRowFreq: 0.72,
  /** Hover lift above standing floor while moving (art pixels). */
  hoverLiftArtPx: 2,
  /** Stepped hover bob amplitude while moving (art pixels). */
  bobAmpArtPx: 1,
  /** Stepped hover bob loop period while moving (seconds). */
  bobPeriodSec: 1.4,
  /** Side-view lean shift toward travel direction while moving (art pixels). */
  sideLeanArtPx: 1,
  /** Max horizontal displacement (art pixels): robe hem ±1, cloak tails ±2 (side trails -2). */
  swayAmpRobePx: 1,
  swayAmpTailPx: 2,
  swayAmpIdlePx: 1,
  /** Origin Y in art pixels inside the 44x32 sprite canvas. */
  originY: 24,
  /** Crisp cyan ember dots under the hem (existing Conduit Arc Cyan, no glow). */
  emberColor: '#22d3ee',
  emberCycleFrames: 22, // ~367 ms at 60 fps
  emberVisibleFrames: 2,
} as const;

export interface ConduitHoverOffsets {
  isHovering: boolean;
  hoverArtY: number; // Negative = lifted upward in art pixels
  bobArtY: number; // 0 or -1 while hovering
  leanWorldX: number; // Integer world-pixel shift toward travel direction
  hoverWorldY: number; // Integer world-pixel lift + bob (or idle breathing)
  beltRow: number;
  wavePeriodSec: number;
}

/**
 * Shared visual-only offset calculator so Conduit's rendered sprite and muzzle anchor
 * always receive the exact same hover lift, stepped bob, and side-view lean.
 */
export function computeConduitHoverOffsets(
  worldTime: number,
  isMoving: boolean,
  isCasting: boolean,
  view: HeroView,
  moveVx: number
): ConduitHoverOffsets {
  const cfg = CONDUIT_HOVER_CONFIG;
  const scale = HERO_PIXEL_SCALE;
  const beltRow = cfg.beltRowByView[view];

  if (isCasting) {
    return {
      isHovering: false,
      hoverArtY: 0,
      bobArtY: 0,
      leanWorldX: 0,
      hoverWorldY: 0,
      beltRow,
      wavePeriodSec: cfg.wavePeriodIdleSec,
    };
  }

  if (isMoving) {
    // Slow stepped 1-art-px hover bob loop (~1.4s full cycle)
    const halfPeriod = cfg.bobPeriodSec / 2;
    const bobStep = Math.floor((Math.max(0, worldTime) % cfg.bobPeriodSec) / halfPeriod);
    const bobArtY = bobStep === 1 ? -cfg.bobAmpArtPx : 0;
    const hoverArtY = -cfg.hoverLiftArtPx + bobArtY;
    const leanDir = view === 'side' ? (moveVx >= 0 ? 1 : -1) : 0;

    return {
      isHovering: true,
      hoverArtY,
      bobArtY,
      leanWorldX: leanDir * cfg.sideLeanArtPx * scale,
      hoverWorldY: hoverArtY * scale,
      beltRow,
      wavePeriodSec: cfg.wavePeriodMoveSec,
    };
  }

  // Standing still: preserve existing idle breathing + slower hem sway
  const idleBreath = Math.round(Math.sin(worldTime * 3.2) * 1.0);
  return {
    isHovering: false,
    hoverArtY: 0,
    bobArtY: 0,
    leanWorldX: 0,
    hoverWorldY: idleBreath,
    beltRow,
    wavePeriodSec: cfg.wavePeriodIdleSec,
  };
}

/**
 * Computes the stepped integer art-pixel horizontal shift for one robe row
 * below `beltRow`. Rows above or at `beltRow` always return 0.
 */
export function getConduitHemRowShift(
  rowY: number,
  view: HeroView,
  steppedTime: number,
  isMoving: boolean,
  isCloakTail = false
): number {
  const cfg = CONDUIT_HOVER_CONFIG;
  const beltRow = cfg.BELT_ROW[view];
  const bootTopRow = cfg.BOOT_TOP_ROW[view];
  if (rowY <= beltRow || rowY >= bootTopRow) return 0;

  const rowsDown = rowY - beltRow;
  const period = isMoving ? cfg.wavePeriodMoveSec : cfg.wavePeriodIdleSec;
  const maxSpan = Math.max(1, bootTopRow - 1 - beltRow);
  const weight = rowsDown / maxSpan;
  const phase = (steppedTime / period) * Math.PI * 2 - rowsDown * cfg.waveRowFreq;
  const wave = Math.sin(phase);

  if (isMoving && view === 'side' && isCloakTail) {
    // Trailing cloak tail in side view sways wider away from travel direction (-2..+1)
    const raw = Math.round((wave - 0.55) * weight * 1.45);
    return Math.max(-cfg.swayAmpTailPx, Math.min(1, raw));
  }
  if (isMoving && view === 'back' && isCloakTail) {
    const raw = Math.round(wave * weight * (cfg.swayAmpTailPx + 0.1));
    return Math.max(-cfg.swayAmpTailPx, Math.min(cfg.swayAmpTailPx, raw));
  }

  const amp = isMoving ? cfg.swayAmpRobePx : cfg.swayAmpIdlePx;
  const raw = Math.round(wave * weight * (amp + 0.15));
  return Math.max(-amp, Math.min(amp, raw));
}

/**
 * Palette classifier for Conduit's baked 44x32 sprites:
 * - Robe / cloak tones: teal (#1a8a96), cloak blue-grey (#2f4560), cream trim (#ece6d4 / #b8b19b),
 *   gold trim, and cyan glint (#c0fbff).
 * - Dark navy (#1c2740) belongs to the boots/legs and stays strictly unshifted.
 */
function isConduitRobeColor(r: number, g: number, b: number): boolean {
  // Teal robe/cloak (#1a8a96 and nearby teal tones)
  if (g >= 100 && b >= 110 && r <= 95 && g >= r + 30) return true;
  // Cloak blue-grey (#2f4560)
  if (r >= 38 && r <= 68 && g >= 58 && g <= 90 && b >= 84 && b <= 125) return true;
  // Cream hem trim (#ece6d4, #b8b19b)
  if (r >= 150 && g >= 145 && b >= 120) return true;
  // Gold / brass trim
  if (r >= 150 && g >= 115 && b <= 105) return true;
  // Cyan cloak glint (#c0fbff)
  if (g >= 200 && b >= 220) return true;
  return false;
}

function isConduitLegNavyColor(r: number, g: number, b: number): boolean {
  return r >= 16 && r <= 42 && g >= 26 && g <= 54 && b >= 48 && b <= 86;
}

function isConduitOutlineColor(r: number, g: number, b: number): boolean {
  return r <= 24 && g <= 28 && b <= 46;
}

function isCloakTailPixel(view: HeroView, x: number): boolean {
  if (view === 'side') return x <= 12;
  if (view === 'back') return x <= 16 || x >= 27;
  return false;
}

interface ConduitTwoLayers {
  legLayer: HTMLCanvasElement;
  robeLayer: HTMLCanvasElement;
}

const conduitLayerCache = new WeakMap<HTMLCanvasElement, ConduitTwoLayers>();
const conduitSwayFrameCache = new WeakMap<HTMLCanvasElement, Map<string, HTMLCanvasElement>>();

function getConduitTwoLayers(sprite: HTMLCanvasElement, view: HeroView): ConduitTwoLayers {
  const cached = conduitLayerCache.get(sprite);
  if (cached) return cached;

  const cfg = CONDUIT_HOVER_CONFIG;
  const beltRow = cfg.BELT_ROW[view];
  const w = sprite.width;
  const h = sprite.height;

  const tmp = document.createElement('canvas');
  tmp.width = w;
  tmp.height = h;
  const tctx = tmp.getContext('2d');
  if (!tctx) return { legLayer: sprite, robeLayer: sprite };
  tctx.imageSmoothingEnabled = false;
  tctx.drawImage(sprite, 0, 0);
  const srcData = tctx.getImageData(0, 0, w, h).data;

  // 1. Find robe_bottom[col]: lowest row containing a robe-colored pixel per column
  const robeBottom = new Array(w).fill(-1);
  for (let x = 0; x < w; x++) {
    for (let y = beltRow + 1; y < h; y++) {
      const idx = y * w + x;
      const o = idx * 4;
      if (srcData[o + 3] < 128) continue;
      if (isConduitRobeColor(srcData[o], srcData[o + 1], srcData[o + 2])) {
        robeBottom[x] = y;
      }
    }
  }

  // Find x-ranges of central legs below hem (rows >= 25)
  let minLegX = w;
  let maxLegX = -1;
  for (let y = 25; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      const o = idx * 4;
      if (srcData[o + 3] >= 128 && isConduitLegNavyColor(srcData[o], srcData[o + 1], srcData[o + 2])) {
        if (x < minLegX) minLegX = x;
        if (x > maxLegX) maxLegX = x;
      }
    }
  }

  const legCanvas = document.createElement('canvas');
  legCanvas.width = w;
  legCanvas.height = h;
  const lctx = legCanvas.getContext('2d');
  const legImg = lctx ? lctx.createImageData(w, h) : null;

  const robeCanvas = document.createElement('canvas');
  robeCanvas.width = w;
  robeCanvas.height = h;
  const rctx = robeCanvas.getContext('2d');
  const robeImg = rctx ? rctx.createImageData(w, h) : null;

  if (!legImg || !robeImg || !lctx || !rctx) {
    return { legLayer: sprite, robeLayer: sprite };
  }

  const legData = legImg.data;
  const robeData = robeImg.data;

  // 1 & 2. Layer assignment
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      const o = idx * 4;
      const a = srcData[o + 3];
      if (a === 0) continue;

      const r = srcData[o];
      const g = srcData[o + 1];
      const b = srcData[o + 2];

      let belongsToLeg = false;
      if (y > beltRow) {
        const isBelowRobeBottom = robeBottom[x] >= 0 && y > robeBottom[x];
        const isInCentralLegX = minLegX <= maxLegX && x >= minLegX && x <= maxLegX && y >= 25;
        if (isBelowRobeBottom || isInCentralLegX) {
          belongsToLeg = true;
        }
      }

      if (belongsToLeg) {
        legData[o] = srcData[o];
        legData[o + 1] = srcData[o + 1];
        legData[o + 2] = srcData[o + 2];
        legData[o + 3] = srcData[o + 3];
      } else if (y > beltRow) {
        // Robe layer: every other pixel from BELT_ROW down
        robeData[o] = srcData[o];
        robeData[o + 1] = srcData[o + 1];
        robeData[o + 2] = srcData[o + 2];
        robeData[o + 3] = srcData[o + 3];
      } else {
        // Above BELT_ROW (upper torso, head, weapons) stays in leg layer (static)
        legData[o] = srcData[o];
        legData[o + 1] = srcData[o + 1];
        legData[o + 2] = srcData[o + 2];
        legData[o + 3] = srcData[o + 3];
      }
    }
  }

  // Classify 1px outline pixels on rows > beltRow as robe if touching robe pixels
  for (let y = beltRow + 1; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      const o = idx * 4;
      if (legData[o + 3] > 0 && isConduitOutlineColor(legData[o], legData[o + 1], legData[o + 2])) {
        let touchesRobe = false;
        let touchesLegCore = false;
        const neighbors = [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]];
        for (let k = 0; k < neighbors.length; k++) {
          const nx = neighbors[k][0];
          const ny = neighbors[k][1];
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          const ni = ny * w + nx;
          if (robeData[ni * 4 + 3] > 0) touchesRobe = true;
          if (legData[ni * 4 + 3] > 0 && !isConduitOutlineColor(legData[ni * 4], legData[ni * 4 + 1], legData[ni * 4 + 2])) {
            touchesLegCore = true;
          }
        }
        if (touchesRobe && !touchesLegCore) {
          robeData[o] = legData[o];
          robeData[o + 1] = legData[o + 1];
          robeData[o + 2] = legData[o + 2];
          robeData[o + 3] = legData[o + 3];
          legData[o + 3] = 0;
        }
      }
    }
  }

  lctx.putImageData(legImg, 0, 0);
  rctx.putImageData(robeImg, 0, 0);

  const out: ConduitTwoLayers = { legLayer: legCanvas, robeLayer: robeCanvas };
  conduitLayerCache.set(sprite, out);
  return out;
}

function getOrBakeConduitSwayFrame(
  sprite: HTMLCanvasElement,
  view: HeroView,
  isMoving: boolean,
  stepIdx: number
): HTMLCanvasElement {
  let map = conduitSwayFrameCache.get(sprite);
  if (!map) {
    map = new Map<string, HTMLCanvasElement>();
    conduitSwayFrameCache.set(sprite, map);
  }
  const key = `${view}|${isMoving ? 1 : 0}|${stepIdx}`;
  const cached = map.get(key);
  if (cached) return cached;

  const cfg = CONDUIT_HOVER_CONFIG;
  const beltRow = cfg.BELT_ROW[view];
  const bootTopRow = cfg.BOOT_TOP_ROW[view];
  const bounds = cfg.robeXBoundsByView[view];
  const steppedTime = stepIdx / cfg.waveStepFps;

  const w = sprite.width;
  const h = sprite.height;
  const { legLayer, robeLayer } = getConduitTwoLayers(sprite, view);

  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const ctx = out.getContext('2d');
  if (!ctx) return sprite;
  ctx.imageSmoothingEnabled = false;

  // 3. COMPOSITE: draw static leg layer first
  ctx.drawImage(legLayer, 0, 0);

  // Extract robe layer image data to shift horizontally row by row
  const rtmp = document.createElement('canvas');
  rtmp.width = w;
  rtmp.height = h;
  const rctx = rtmp.getContext('2d');
  if (!rctx) return out;
  rctx.imageSmoothingEnabled = false;
  rctx.drawImage(robeLayer, 0, 0);

  const robeSrc = rctx.getImageData(0, 0, w, h);
  const srcData = robeSrc.data;
  const shiftedImg = rctx.createImageData(w, h);
  const dstData = shiftedImg.data;

  const yStart = Math.max(0, beltRow + 1);
  const yEnd = Math.min(h, bootTopRow);

  for (let y = yStart; y < yEnd; y++) {
    const rowBase = y * w;
    const shiftPx = getConduitHemRowShift(
      y,
      view,
      steppedTime,
      isMoving,
      isCloakTailPixel(view, Math.floor(w / 2))
    );

    const rowPixels: { r: number; g: number; b: number; a: number }[] = [];
    for (let x = 0; x < w; x++) {
      const o = (rowBase + x) * 4;
      rowPixels.push({ r: srcData[o], g: srcData[o + 1], b: srcData[o + 2], a: srcData[o + 3] });
    }

    const newRow = new Array(w).fill(null).map(() => ({ r: 0, g: 0, b: 0, a: 0 }));
    const placed = new Uint8Array(w);

    for (let x = bounds.minX; x <= bounds.maxX && x < w; x++) {
      if (x < 0 || rowPixels[x].a === 0) continue;
      const tx = Math.max(0, Math.min(w - 1, x + shiftPx));
      newRow[tx] = rowPixels[x];
      placed[tx] = 1;
    }

    // Gap filling: where shifted robe leaves a gap, fill from neighboring pixel in the same row of robe layer
    for (let x = bounds.minX; x <= bounds.maxX && x < w; x++) {
      if (x < 0 || rowPixels[x].a === 0 || placed[x]) continue;
      // find nearest placed neighbor in row
      let left = -1;
      for (let lx = x - 1; lx >= 0; lx--) {
        if (placed[lx]) { left = lx; break; }
      }
      let right = -1;
      for (let rx = x + 1; rx < w; rx++) {
        if (placed[rx]) { right = rx; break; }
      }
      const fillX = left >= 0 ? left : right >= 0 ? right : -1;
      if (fillX >= 0) {
        newRow[x] = newRow[fillX];
        placed[x] = 1;
      }
    }

    // Write back shifted robe row
    for (let x = 0; x < w; x++) {
      const doff = (rowBase + x) * 4;
      dstData[doff] = newRow[x].r;
      dstData[doff + 1] = newRow[x].g;
      dstData[doff + 2] = newRow[x].b;
      dstData[doff + 3] = newRow[x].a;
    }
  }

  rctx.putImageData(shiftedImg, 0, 0);
  ctx.drawImage(rtmp, 0, 0);

  map.set(key, out);
  return out;
}

/**
 * Draws a baked 44x32 Conduit sprite with cached two-layer split (static legs + swaying robe).
 */
export function drawConduitHoverSprite(
  ctx: CanvasRenderingContext2D,
  sprite: HTMLCanvasElement,
  drawX: number,
  drawY: number,
  scale: number,
  view: HeroView,
  worldTime: number,
  isMoving: boolean,
  maskSource: HTMLCanvasElement = sprite,
  devLayerTint = false
): void {
  const cfg = CONDUIT_HOVER_CONFIG;
  const period = isMoving ? cfg.wavePeriodMoveSec : cfg.wavePeriodIdleSec;
  const totalSteps = Math.max(1, Math.round(period * cfg.waveStepFps));
  const stepIdx = ((Math.floor(Math.max(0, worldTime) * cfg.waveStepFps) % totalSteps) + totalSteps) % totalSteps;

  if (import.meta.env.DEV && devLayerTint) {
    const { legLayer, robeLayer } = getConduitTwoLayers(sprite, view);
    const ix = Math.round(drawX);
    const iy = Math.round(drawY);
    const w = sprite.width;
    const h = sprite.height;

    // Tint leg layer blue
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(legLayer, ix, iy, w * scale, h * scale);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = 'rgba(59, 130, 246, 0.75)';
    ctx.fillRect(ix, iy, w * scale, h * scale);
    ctx.restore();

    // Tint robe layer red
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(robeLayer, ix, iy, w * scale, h * scale);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = 'rgba(239, 68, 68, 0.75)';
    ctx.fillRect(ix, iy, w * scale, h * scale);
    ctx.restore();
    return;
  }

  const frameCanvas = getOrBakeConduitSwayFrame(sprite, view, isMoving, stepIdx);
  ctx.imageSmoothingEnabled = false;
  ctx.shadowBlur = 0;
  ctx.drawImage(
    frameCanvas,
    Math.round(drawX),
    Math.round(drawY),
    frameCanvas.width * scale,
    frameCanvas.height * scale
  );
}

/**
 * Draws 1-2 crisp 1-art-px cyan hover embers under the hem for 2 frames every ~367ms.
 * No glow, no blur, no alpha fades.
 */
export function drawConduitHoverEmbers(
  ctx: CanvasRenderingContext2D,
  worldTime: number,
  isHovering: boolean
): void {
  if (!isHovering) return;
  const cfg = CONDUIT_HOVER_CONFIG;
  const frame = Math.floor(Math.max(0, worldTime) * 60);
  const cycle = Math.floor(frame / cfg.emberCycleFrames);
  const inCycle = frame % cfg.emberCycleFrames;
  if (inCycle >= cfg.emberVisibleFrames) return;

  const scale = HERO_PIXEL_SCALE;
  const count = (cycle % 2) + 1;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.shadowBlur = 0;
  ctx.fillStyle = cfg.emberColor;
  for (let i = 0; i < count; i++) {
    const seed = Math.imul(cycle + 1, 2654435761) ^ Math.imul(i + 7, 1597334677);
    const rx = ((Math.abs(seed) % 13) - 6) * scale;
    const ry = (11 + (Math.abs(seed >> 5) % 4)) * scale;
    ctx.fillRect(rx, ry, scale, scale);
  }
  ctx.restore();
}

/**
 * Dev-only crisp integer-pixel overlay showing Conduit's BELT_ROW, BOOT_TOP_ROW, and live muzzle dot.
 * Must only be called when `import.meta.env.DEV && devToggle`.
 */
export function drawConduitHoverDebug(
  ctx: CanvasRenderingContext2D,
  beltRow: number,
  bootTopRow: number,
  scale: number,
  spriteOffsetX: number,
  spriteOffsetY: number,
  muzzleOffsetX: number | null,
  muzzleOffsetY: number | null
): void {
  const beltY = Math.round(spriteOffsetY + (beltRow - CONDUIT_HOVER_CONFIG.originY) * scale);
  const bootY = Math.round(spriteOffsetY + (bootTopRow - CONDUIT_HOVER_CONFIG.originY) * scale);
  const bx = Math.round(spriteOffsetX);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.shadowBlur = 0;

  // BELT_ROW horizontal marker (gold)
  ctx.fillStyle = '#0B1020';
  ctx.fillRect(bx - 18, beltY - 1, 36, 3);
  ctx.fillStyle = '#fde68a';
  ctx.fillRect(bx - 17, beltY, 34, 1);

  // BOOT_TOP_ROW horizontal marker (magenta)
  ctx.fillStyle = '#0B1020';
  ctx.fillRect(bx - 18, bootY - 1, 36, 3);
  ctx.fillStyle = '#ff4fd8';
  ctx.fillRect(bx - 17, bootY, 34, 1);

  // Muzzle dot marker (cyan)
  if (muzzleOffsetX !== null && muzzleOffsetY !== null) {
    const mx = Math.round(muzzleOffsetX);
    const my = Math.round(muzzleOffsetY);
    ctx.fillStyle = '#0B1020';
    ctx.fillRect(mx - 2, my - 2, 5, 5);
    ctx.fillStyle = '#22d3ee';
    ctx.fillRect(mx - 1, my - 1, 3, 3);
  }

  ctx.restore();
}

export interface HeroPoseBundle {
  sprite: HTMLCanvasElement | null;
  rim: HTMLCanvasElement | null;
  flash: HTMLCanvasElement | null;
  dashGhost?: HTMLCanvasElement | null;
}

export const CONDUIT_CAST_CONFIG = {
  cellW: 56,
  cellH: 36,
  frames: 5,
  headAnchorX: 24,
  groundRow: 33,
  /** Standing 44x32 boot row (31) minus standing originY (24) = +7 art px floor offset. */
  floorOffsetArtPx: 7,
  /** Threshold below which short casts use frames 1, 3, and 5 only (indices 0, 2, 4). */
  shortCastThresholdSec: 0.5,
  /** Measured cyan energy hand centroids inside each 56x36 cell for flashA (charge) & flashB (release). */
  handAnchorByView: {
    front: {
      charge: { x: 35, y: 15 },
      release: { x: 33, y: 14 },
    },
    side: {
      charge: { x: 37, y: 16 },
      release: { x: 41, y: 14 },
    },
    back: {
      charge: { x: 38, y: 14 },
      release: { x: 40, y: 12 },
    },
  } as Record<HeroView, { charge: { x: number; y: number }; release: { x: number; y: number } }>,
} as const;

export const CONDUIT_CAST_URLS = {
  front: '/assets/aistudio/conduit_cast_front_d5487396.png',
  side: '/assets/aistudio/conduit_cast_side_9a3ae353.png',
  back: '/assets/aistudio/conduit_cast_back_1cd778c5.png',
  flashA: '/assets/aistudio/conduit_cast_flashA_d20f4286.png',
  flashB: '/assets/aistudio/conduit_cast_flashB_fd16323a.png',
} as const;

export interface HeroSpriteSet {
  idle: HTMLCanvasElement | null;
  cast: HTMLCanvasElement | null;
  idleRim: HTMLCanvasElement | null;
  castRim: HTMLCanvasElement | null;
  idleFlash: HTMLCanvasElement | null;
  castFlash: HTMLCanvasElement | null;
  idleDashGhost?: HTMLCanvasElement | null;
  castDashGhost?: HTMLCanvasElement | null;
  castFrames: Record<HeroView, (HeroPoseBundle | null)[]>;
  castFlashA: HTMLCanvasElement | null;
  castFlashB: HTMLCanvasElement | null;
  poses: Partial<Record<HeroWeaponPose, HeroPoseBundle>>;
  views: Partial<Record<HeroView, Partial<Record<HeroWeaponPose, HeroPoseBundle>>>>;
  ready: boolean;
}

/**
 * Normalized muzzle tip anchor relative to the 44x32 unflipped sprite center
 * (xFrac = dx / width from center, yFrac = dy / height from center).
 */
export const HERO_VIEW_MUZZLE: Record<HeroView, Record<HeroWeaponPose, { xFrac: number; yFrac: number }>> = {
  front: {
    rifle: { xFrac: 0.352, yFrac: 0.047 },
    pistol: { xFrac: 0.261, yFrac: -0.016 },
    shotgun: { xFrac: 0.33, yFrac: 0.047 },
    launcher: { xFrac: 0.352, yFrac: 0.125 },
    lance: { xFrac: 0.352, yFrac: 0.109 },
  },
  side: {
    rifle: { xFrac: 0.352, yFrac: 0.047 },
    pistol: { xFrac: 0.284, yFrac: -0.016 },
    shotgun: { xFrac: 0.33, yFrac: 0.047 },
    launcher: { xFrac: 0.33, yFrac: 0.109 },
    lance: { xFrac: 0.352, yFrac: 0.094 },
  },
  back: {
    rifle: { xFrac: -0.42, yFrac: 0.047 },
    pistol: { xFrac: -0.307, yFrac: -0.016 },
    shotgun: { xFrac: -0.352, yFrac: 0.016 },
    launcher: { xFrac: -0.352, yFrac: 0.109 },
    lance: { xFrac: -0.398, yFrac: 0.078 },
  },
};

/**
 * Default front-view muzzle anchors kept under the original exported key.
 */
export const HERO_POSE_MUZZLE: Record<HeroWeaponPose, { xFrac: number; yFrac: number }> =
  HERO_VIEW_MUZZLE.front;

export function getWeaponHeroPose(weaponId?: WeaponId): HeroWeaponPose {
  switch (weaponId) {
    case 'vanguard_shotgun':
      return 'shotgun';
    case 'gravity':
      return 'launcher';
    case 'overcharge':
      return 'lance';
    case 'lastlight':
    case 'brokers_revolver':
      return 'pistol';
    case 'stormcaller':
    case 'ricochet':
    case 'stillpoint':
    case 'wardens_carbine':
    default:
      return 'rifle';
  }
}

export interface HeroFactionTrim {
  main: string;
  alt: string;
  glow: string;
}

/**
 * Combat-safe faction trim palette applied subtly to the hero's cloak accents.
 * Intentionally avoids hot magenta/red on The Chorus-Bound so enemy projectiles stay unmistakable.
 */
export function getHeroFactionTrim(factionId: FactionId): HeroFactionTrim {
  switch (factionId) {
    case 'vanguard': // The Menders: warm brass, matte ivory, cyan/teal
      return { main: '#d4a259', alt: '#ede6d6', glow: '#2dd4bf' };
    case 'wardens': // The Harvest: burnt orange, industrial yellow
      return { main: '#d97724', alt: '#eab308', glow: '#38bdf8' };
    case 'brokers': // The Chorus-Bound: void violet, pale silver (no neon magenta in-combat)
      return { main: '#a855f7', alt: '#d8d4e8', glow: '#38bdf8' };
  }
}

const spriteState: HeroSpriteSet = {
  idle: null,
  cast: null,
  idleRim: null,
  castRim: null,
  idleFlash: null,
  castFlash: null,
  castFrames: {
    front: [null, null, null, null, null],
    side: [null, null, null, null, null],
    back: [null, null, null, null, null],
  },
  castFlashA: null,
  castFlashB: null,
  poses: {},
  views: {},
  ready: false,
};

let loadingStarted = false;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function toPixelCanvas(img: HTMLImageElement): HTMLCanvasElement {
  const w = Math.max(1, img.naturalWidth || 44);
  const h = Math.max(1, img.naturalHeight || 32);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, 0, 0, w, h);
  }
  return canvas;
}

/**
 * Generates a crisp solid-tinted flash silhouette from a pixel-art sprite for instant hit feedback.
 */
function buildFlashSprite(src: HTMLCanvasElement, color = '#f87171'): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = src.width;
  out.height = src.height;
  const ctx = out.getContext('2d');
  if (!ctx) return out;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(src, 0, 0);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, out.width, out.height);
  ctx.globalCompositeOperation = 'source-over';
  return out;
}

function buildPoseBundle(img: HTMLImageElement): HeroPoseBundle {
  const sprite = toPixelCanvas(img);
  return {
    sprite,
    rim: null, // No white rim/halo; crisp #0B1020 outline is baked into the pixel art itself
    flash: buildFlashSprite(sprite, '#f87171'),
    dashGhost: buildFlashSprite(sprite, '#22d3ee'),
  };
}

const SHEET_URLS: Record<HeroView, Record<HeroWeaponPose, string>> = {
  front: {
    rifle: frontRifleUrl,
    pistol: frontPistolUrl,
    shotgun: frontShotgunUrl,
    launcher: frontLauncherUrl,
    lance: frontLanceUrl,
  },
  side: {
    rifle: sideRifleUrl,
    pistol: sidePistolUrl,
    shotgun: sideShotgunUrl,
    launcher: sideLauncherUrl,
    lance: sideLanceUrl,
  },
  back: {
    rifle: backRifleUrl,
    pistol: backPistolUrl,
    shotgun: backShotgunUrl,
    launcher: backLauncherUrl,
    lance: backLanceUrl,
  },
};

const skinnedPoseBundleCache = new Map<string, HeroPoseBundle>();
const skinnedCastBundleCache = new Map<string, HeroPoseBundle>();

subscribeSkinMasksReady(() => {
  skinnedPoseBundleCache.clear();
});

function getCachedSkinnedPoseBundle(
  base: HeroPoseBundle,
  skinId: string,
  viewKey: string | undefined,
  sourceUrl: string,
  cache: Map<string, HeroPoseBundle>
): HeroPoseBundle {
  if (!base.sprite) return base;
  const cacheKey = `${skinId}|${viewKey ?? ''}|${sourceUrl}`;
  const cached = cache.get(cacheKey);
  if (cached) return cached;

  const skinnedSprite = getSkinnedSprite(base.sprite, 'conduit', skinId, viewKey, sourceUrl);
  const out: HeroPoseBundle = {
    sprite: skinnedSprite,
    rim: base.rim,
    flash: base.flash,
    dashGhost: base.dashGhost,
  };
  cache.set(cacheKey, out);
  return out;
}

export function loadHeroSprites(): void {
  if (loadingStarted || typeof window === 'undefined') return;
  loadingStarted = true;

  const views: HeroView[] = ['front', 'side', 'back'];
  const poses: HeroWeaponPose[] = ['rifle', 'pistol', 'shotgun', 'launcher', 'lance'];

  const sliceCastStrip = (img: HTMLImageElement): (HeroPoseBundle | null)[] => {
    const out: (HeroPoseBundle | null)[] = [];
    const { cellW, cellH, frames } = CONDUIT_CAST_CONFIG;
    for (let i = 0; i < frames; i++) {
      const canvas = document.createElement('canvas');
      canvas.width = cellW;
      canvas.height = cellH;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(img, i * cellW, 0, cellW, cellH, 0, 0, cellW, cellH);
      }
      out.push({
        sprite: canvas,
        rim: null,
        flash: buildFlashSprite(canvas, '#f87171'),
        dashGhost: buildFlashSprite(canvas, '#22d3ee'),
      });
    }
    return out;
  };

  const toRawCanvas = (img: HTMLImageElement): HTMLCanvasElement => {
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, img.naturalWidth);
    canvas.height = Math.max(1, img.naturalHeight);
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, 0, 0);
    }
    return canvas;
  };

  const tasks: Promise<void>[] = [
    ...views.map((view) =>
      loadImage(CONDUIT_CAST_URLS[view])
        .then((img) => {
          const sliced = sliceCastStrip(img);
          spriteState.castFrames[view] = sliced;
          // Populate legacy single-cast fields from the new front release frame (index 2)
          if (view === 'front') {
            const rep = sliced[2] ?? sliced[0];
            if (rep) {
              spriteState.cast = rep.sprite;
              spriteState.castRim = null;
              spriteState.castFlash = rep.flash;
              spriteState.castDashGhost = rep.dashGhost ?? null;
            }
          }
        })
        .catch(() => {
          // Keep falling back gracefully if a single strip fails
        })
    ),
    loadImage(CONDUIT_CAST_URLS.flashA)
      .then((img) => {
        spriteState.castFlashA = toRawCanvas(img);
      })
      .catch(() => {
        // Optional flash overlay fallback
      }),
    loadImage(CONDUIT_CAST_URLS.flashB)
      .then((img) => {
        spriteState.castFlashB = toRawCanvas(img);
      })
      .catch(() => {
        // Optional flash overlay fallback
      }),
  ];

  for (const view of views) {
    spriteState.views[view] = {};
    for (const pose of poses) {
      tasks.push(
        loadImage(SHEET_URLS[view][pose])
          .then((img) => {
            registerWeaponVariant('conduit', view, pose, img);
            const bundle = buildPoseBundle(img);
            if (!spriteState.views[view]) spriteState.views[view] = {};
            spriteState.views[view]![pose] = bundle;

            if (view === 'front') {
              spriteState.poses[pose] = bundle;
              if (pose === 'rifle') {
                spriteState.idle = bundle.sprite;
                spriteState.idleRim = null;
                spriteState.idleFlash = bundle.flash;
                spriteState.idleDashGhost = bundle.dashGhost ?? null;
              }
            }
          })
          .catch(() => {
            // Keep loading remaining frames
          })
      );
    }
  }

  Promise.allSettled(tasks).then(() => {
    for (const view of views) {
      finalizeWeaponMask('conduit', view);
    }
    spriteState.ready = Boolean(
      spriteState.poses.rifle || spriteState.idle || spriteState.cast
    );
  });
}

export function getHeroSprites(): HeroSpriteSet {
  return spriteState;
}

export function getHeroPoseBundle(
  pose: HeroWeaponPose,
  view: HeroView = 'front',
  skinId: string | null = null
): HeroPoseBundle {
  let base: HeroPoseBundle | undefined;
  let resolvedView: HeroView = view;
  let resolvedPose: HeroWeaponPose = pose;
  if (spriteState.views[view]?.[pose]) {
    base = spriteState.views[view]![pose];
  } else if (spriteState.views[view]?.rifle) {
    base = spriteState.views[view]!.rifle;
    resolvedPose = 'rifle';
  } else if (spriteState.poses[pose]) {
    base = spriteState.poses[pose];
    resolvedView = 'front';
  } else if (spriteState.poses.rifle) {
    base = spriteState.poses.rifle;
    resolvedView = 'front';
    resolvedPose = 'rifle';
  }

  const out: HeroPoseBundle = base ?? {
    sprite: spriteState.idle,
    rim: null,
    flash: spriteState.idleFlash,
    dashGhost: spriteState.idleDashGhost,
  };

  if (skinId && out.sprite && getSkinMap('conduit', skinId)) {
    return getCachedSkinnedPoseBundle(
      out,
      skinId,
      resolvedView,
      SHEET_URLS[resolvedView][resolvedPose],
      skinnedPoseBundleCache
    );
  }
  return out;
}

/**
 * Maps cast progress [0..1] to the 0-based cast frame index [0..4].
 * - Duration >= 0.5 s: gather 20%, charge 25%, release 15%, hold 25%, recover 15%.
 * - Duration <  0.5 s: frames 1, 3, and 5 only (indices 0, 2, 4).
 */
export function resolveConduitCastFrameIndex(
  progress: number,
  durationSec: number
): 0 | 1 | 2 | 3 | 4 {
  const t = Math.max(0, Math.min(1, progress));
  if (durationSec < CONDUIT_CAST_CONFIG.shortCastThresholdSec) {
    if (t < 1 / 3) return 0;
    if (t < 2 / 3) return 2;
    return 4;
  }
  if (t < 0.2) return 0; // gather 20%
  if (t < 0.45) return 1; // charge 25%
  if (t < 0.6) return 2; // release 15%
  if (t < 0.85) return 3; // hold 25%
  return 4; // recover 15%
}

export interface ConduitCastFrameInfo {
  bundle: HeroPoseBundle;
  frameIdx: 0 | 1 | 2 | 3 | 4;
  drawOffsetArtX: number;
  drawOffsetArtY: number;
  flash: HTMLCanvasElement | null;
  handArtX: number;
  handArtY: number;
}

export function getConduitCastFrame(
  view: HeroView,
  progress: number,
  durationSec: number,
  skinId: string | null = null
): ConduitCastFrameInfo | null {
  const frameIdx = resolveConduitCastFrameIndex(progress, durationSec);
  const viewBundle = spriteState.castFrames[view][frameIdx];
  const resolvedView: HeroView = viewBundle?.sprite ? view : 'front';
  const rawBundle = viewBundle?.sprite
    ? viewBundle
    : spriteState.castFrames.front[frameIdx];
  if (!rawBundle?.sprite) return null;

  const bundle =
    skinId && getSkinMap('conduit', skinId)
      ? getCachedSkinnedPoseBundle(
          rawBundle,
          skinId,
          undefined,
          `${CONDUIT_CAST_URLS[resolvedView]}#${frameIdx}`,
          skinnedCastBundleCache
        )
      : rawBundle;

  const cfg = CONDUIT_CAST_CONFIG;
  const hands = cfg.handAnchorByView[view];
  const flash =
    frameIdx === 1
      ? spriteState.castFlashA
      : frameIdx === 2
      ? spriteState.castFlashB
      : null;
  const hand = frameIdx === 1 ? hands.charge : hands.release;

  return {
    bundle,
    frameIdx,
    drawOffsetArtX: -cfg.headAnchorX,
    drawOffsetArtY: cfg.floorOffsetArtPx - cfg.groundRow,
    flash,
    handArtX: hand.x,
    handArtY: hand.y,
  };
}
