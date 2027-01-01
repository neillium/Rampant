/**
 * Pixel-art baked sprite & Bresenham rendering kit for Sector Anomalies and Boss Hazards.
 *
 * VISUAL-ONLY HARD RULES:
 *   - Never alters gameplay radii, hitboxes, timers, damage, slow factors, spawns, or RNG.
 *   - One art grid (artPx = 2 default), integer scale only, imageSmoothingEnabled = false.
 *   - 1px #0B1020 outline around objects, ordered Bayer 4x4 dithering for translucency,
 *     Bresenham pixel circles and lines (ZERO createRadialGradient, ZERO setLineDash,
 *     ZERO fractional lineWidth, ZERO ctx.arc for visible edges).
 *   - RED strictly excluded (cyan, ice-blue, amber, violet, near-white, dark navy only).
 *   - No flicker faster than 3 steps per second (<= 3 Hz).
 *   - Reduced motion freezes all animations on a single frame.
 *   - Ambient particles capped at <= 12 per anomaly.
 */

import { drawPixelLine } from './fxSprites';
import type { ArcAnomalyPhase, ArcAnomalyRenderState } from './arenaRenderer';

export const HAZARD_PAL = {
  outline: '#0B1020',
  deepBlue: '#082F49',
  wetBlue: '#0E7490',
  slateBlue: '#164E63',
  slateMuted: '#334155',
  cyanMid: '#22D3EE',
  cyanBright: '#67E8F9',
  skyBlue: '#38BDF8',
  iceBlue: '#BAE6FD',
  icePale: '#E0F2FE',
  tealDim: '#2DD4BF',
  tealBright: '#5EEAD4',
  amberDark: '#92400E',
  amberMid: '#F59E0B',
  amberBright: '#FBBF24',
  amberPale: '#FDE68A',
  violetMid: '#A78BFA',
  violetPale: '#C084FC',
  nearWhite: '#F0F9FF',
} as const;

const BAYER_4X4: readonly (readonly number[])[] = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

const MAX_ANOMALY_AMBIENT_PARTICLES = 12;

function bayerPass(gx: number, gy: number, threshold16: number): boolean {
  if (threshold16 <= 0) return false;
  if (threshold16 >= 16) return true;
  return BAYER_4X4[gy & 3][gx & 3] < threshold16;
}

class ArtCanvas {
  readonly w: number;
  readonly h: number;
  private readonly buf: Uint8ClampedArray;

  constructor(w: number, h: number) {
    this.w = Math.max(1, w);
    this.h = Math.max(1, h);
    this.buf = new Uint8ClampedArray(this.w * this.h * 4);
  }

  private static hexRgb(hex: string): [number, number, number] {
    const clean = hex.charCodeAt(0) === 35 ? hex.slice(1) : hex;
    const n = parseInt(clean, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  inBounds(x: number, y: number): boolean {
    return x >= 0 && x < this.w && y >= 0 && y < this.h;
  }

  hasPixel(x: number, y: number): boolean {
    if (!this.inBounds(x, y)) return false;
    return this.buf[(y * this.w + x) * 4 + 3] > 0;
  }

  px(x: number, y: number, hex: string, alpha = 255): void {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (!this.inBounds(ix, iy) || alpha <= 0) return;
    const [r, g, b] = ArtCanvas.hexRgb(hex);
    const idx = (iy * this.w + ix) * 4;
    this.buf[idx] = r;
    this.buf[idx + 1] = g;
    this.buf[idx + 2] = b;
    this.buf[idx + 3] = alpha;
  }

  bresenhamLine(x0: number, y0: number, x1: number, y1: number, hex: string, alpha = 255): void {
    let ix0 = Math.round(x0);
    let iy0 = Math.round(y0);
    const ix1 = Math.round(x1);
    const iy1 = Math.round(y1);
    const dx = Math.abs(ix1 - ix0);
    const dy = Math.abs(iy1 - iy0);
    const sx = ix0 < ix1 ? 1 : -1;
    const sy = iy0 < iy1 ? 1 : -1;
    let err = dx - dy;
    while (true) {
      this.px(ix0, iy0, hex, alpha);
      if (ix0 === ix1 && iy0 === iy1) break;
      const e2 = 2 * err;
      if (e2 > -dy) {
        err -= dy;
        ix0 += sx;
      }
      if (e2 < dx) {
        err += dx;
        iy0 += sy;
      }
    }
  }

  bresenhamCircle(cx: number, cy: number, r: number, hex: string, alpha = 255): void {
    const icx = Math.round(cx);
    const icy = Math.round(cy);
    const ir = Math.max(0, Math.round(r));
    if (ir === 0) {
      this.px(icx, icy, hex, alpha);
      return;
    }
    let x = ir;
    let y = 0;
    let err = 1 - x;
    while (x >= y) {
      this.px(icx + x, icy + y, hex, alpha);
      this.px(icx + y, icy + x, hex, alpha);
      this.px(icx - y, icy + x, hex, alpha);
      this.px(icx - x, icy + y, hex, alpha);
      this.px(icx - x, icy - y, hex, alpha);
      this.px(icx - y, icy - x, hex, alpha);
      this.px(icx + y, icy - x, hex, alpha);
      this.px(icx + x, icy - y, hex, alpha);
      y++;
      if (err < 0) {
        err += 2 * y + 1;
      } else {
        x--;
        err += 2 * (y - x + 1);
      }
    }
  }

  applyOutline(outlineHex: string = HAZARD_PAL.outline, minAlpha = 110): void {
    const [or, og, ob] = ArtCanvas.hexRgb(outlineHex);
    const src = new Uint8ClampedArray(this.buf);
    const solid = (x: number, y: number): boolean => {
      if (!this.inBounds(x, y)) return false;
      return src[(y * this.w + x) * 4 + 3] >= minAlpha;
    };
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (src[(y * this.w + x) * 4 + 3] > 0) continue;
        if (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1)) {
          const idx = (y * this.w + x) * 4;
          this.buf[idx] = or;
          this.buf[idx + 1] = og;
          this.buf[idx + 2] = ob;
          this.buf[idx + 3] = 255;
        }
      }
    }
  }

  toCanvas(): HTMLCanvasElement | null {
    if (typeof document === 'undefined') return null;
    const c = document.createElement('canvas');
    c.width = this.w;
    c.height = this.h;
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    const img = ctx.createImageData(this.w, this.h);
    img.data.set(this.buf);
    ctx.putImageData(img, 0, 0);
    return c;
  }
}

function blitArtCanvas(
  ctx: CanvasRenderingContext2D,
  sprite: HTMLCanvasElement,
  cx: number,
  cy: number,
  artPx: number
): void {
  const drawW = sprite.width * artPx;
  const drawH = sprite.height * artPx;
  const dx = Math.round(cx - drawW * 0.5);
  const dy = Math.round(cy - drawH * 0.5);
  ctx.drawImage(sprite, dx, dy, drawW, drawH);
}

/** Draws a crisp Bresenham pixel circle directly on a 2D context (for rings/overlays). */
export function drawBresenhamCircle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  artPx: number,
  stepSkip = 1
): void {
  const icx = Math.round(cx / artPx);
  const icy = Math.round(cy / artPx);
  const ir = Math.max(1, Math.round(radius / artPx));
  let x = ir;
  let y = 0;
  let err = 1 - x;
  let tick = 0;
  while (x >= y) {
    if (stepSkip <= 1 || tick % stepSkip === 0) {
      ctx.fillRect((icx + x) * artPx, (icy + y) * artPx, artPx, artPx);
      ctx.fillRect((icx + y) * artPx, (icy + x) * artPx, artPx, artPx);
      ctx.fillRect((icx - y) * artPx, (icy + x) * artPx, artPx, artPx);
      ctx.fillRect((icx - x) * artPx, (icy + y) * artPx, artPx, artPx);
      ctx.fillRect((icx - x) * artPx, (icy - y) * artPx, artPx, artPx);
      ctx.fillRect((icx - y) * artPx, (icy - x) * artPx, artPx, artPx);
      ctx.fillRect((icx + y) * artPx, (icy - x) * artPx, artPx, artPx);
      ctx.fillRect((icx + x) * artPx, (icy - y) * artPx, artPx, artPx);
    }
    tick++;
    y++;
    if (err < 0) {
      err += 2 * y + 1;
    } else {
      x--;
      err += 2 * (y - x + 1);
    }
  }
}

// ===========================================================================
// CACHES
// ===========================================================================

const cryoPoolCache = new Map<string, HTMLCanvasElement>();
const icePatchCache = new Map<string, HTMLCanvasElement>();
const arcWhirlCache = new Map<string, HTMLCanvasElement>();
const surgeTelegraphCache = new Map<string, HTMLCanvasElement>();
const surgeDischargeCache = new Map<string, HTMLCanvasElement>();
const electricTrailCache = new Map<string, HTMLCanvasElement>();
const stormSpikePatchCache = new Map<string, HTMLCanvasElement>();

// ===========================================================================
// TARGET 1: CRYO POOLS (Coolant Leak anomaly)
// ===========================================================================

function getCryoPoolSprite(
  radius: number,
  seed: number,
  rippleStep: 0 | 1 | 2,
  artPx: number
): HTMLCanvasElement | null {
  const gridR = Math.max(8, Math.round(radius / artPx));
  const seedBucket = Math.round(seed * 100);
  const key = `cryo|r${gridR}|s${seedBucket}|f${rippleStep}`;
  const cached = cryoPoolCache.get(key);
  if (cached) return cached;

  const pad = 4;
  const size = gridR * 2 + pad * 2 + 1;
  const cx = gridR + pad;
  const cy = gridR + pad;
  const art = new ArtCanvas(size, size);

  const mask = new Uint8Array(size * size);
  // Irregular stepped silhouette clamped strictly within [0.92, 1.0] of real radius
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > gridR + 0.5) continue;
      const ang = Math.atan2(dy, dx);
      const lobe =
        0.96 +
        0.025 * Math.sin(ang * 3 + seed * 1.7) +
        0.015 * Math.cos(ang * 5 - seed * 2.3);
      const clampedLobe = Math.max(0.92, Math.min(1.0, lobe));
      if (dist <= gridR * clampedLobe) {
        mask[y * size + x] = 1;
      }
    }
  }

  const rippleR = Math.round(gridR * (0.28 + rippleStep * 0.24));

  for (let y = 1; y < size - 1; y++) {
    for (let x = 1; x < size - 1; x++) {
      if (mask[y * size + x] === 0) continue;
      const isEdge =
        mask[(y - 1) * size + x] === 0 ||
        mask[(y + 1) * size + x] === 0 ||
        mask[y * size + (x - 1)] === 0 ||
        mask[y * size + (x + 1)] === 0;
      const isInnerEdge =
        !isEdge &&
        (mask[(y - 2) * size + x] === 0 ||
          mask[(y + 2) * size + x] === 0 ||
          mask[y * size + (x - 2)] === 0 ||
          mask[y * size + (x + 2)] === 0);

      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.hypot(dx, dy);

      if (isEdge) {
        // Dithered icy cyan / wet blue edge rim
        const brightRim = ((x + y + seedBucket) & 3) === 0;
        art.px(x, y, brightRim ? HAZARD_PAL.cyanBright : HAZARD_PAL.iceBlue, 210);
      } else if (isInnerEdge) {
        if (bayerPass(x, y, 10)) {
          art.px(x, y, HAZARD_PAL.cyanMid, 160);
        }
      } else {
        // Dark wet blue ordered-dithered interior
        const centerDistFrac = dist / Math.max(1, gridR);
        const density = centerDistFrac < 0.55 ? 11 : 8;
        if (bayerPass(x, y, density)) {
          art.px(
            x,
            y,
            centerDistFrac < 0.45 ? HAZARD_PAL.deepBlue : HAZARD_PAL.wetBlue,
            190
          );
        }
        // Slow 1-art-px stepped ripple ring
        if (Math.abs(Math.round(dist) - rippleR) === 0 && ((x + y) & 1) === 0) {
          art.px(x, y, HAZARD_PAL.icePale, 195);
        }
      }
    }
  }

  // Static bright shine pixels inside pool
  for (let i = 0; i < 6; i++) {
    const a = seed * 1.9 + i * 1.13;
    const r = gridR * (0.28 + (i % 3) * 0.18);
    const sx = Math.round(cx + Math.cos(a) * r);
    const sy = Math.round(cy + Math.sin(a) * r);
    if (art.inBounds(sx, sy) && mask[sy * size + sx] === 1) {
      art.px(sx, sy, HAZARD_PAL.nearWhite, 235);
      art.px(sx + 1, sy, HAZARD_PAL.iceBlue, 200);
    }
  }

  // Frost crystals along the edge (small 3x3 cross clusters)
  const crystalCount = 5;
  for (let i = 0; i < crystalCount; i++) {
    const a = seed * 2.4 + (i * Math.PI * 2) / crystalCount;
    const lobe =
      0.96 + 0.025 * Math.sin(a * 3 + seed * 1.7) + 0.015 * Math.cos(a * 5 - seed * 2.3);
    const cr = gridR * Math.max(0.92, Math.min(0.98, lobe));
    const kx = Math.round(cx + Math.cos(a) * cr);
    const ky = Math.round(cy + Math.sin(a) * cr);
    art.px(kx, ky, HAZARD_PAL.nearWhite, 255);
    art.px(kx - 1, ky, HAZARD_PAL.iceBlue, 240);
    art.px(kx + 1, ky, HAZARD_PAL.iceBlue, 240);
    art.px(kx, ky - 1, HAZARD_PAL.cyanBright, 240);
    art.px(kx, ky + 1, HAZARD_PAL.cyanBright, 240);
  }

  // 1px #0B1020 exterior outline around puddle & edge crystals
  art.applyOutline(HAZARD_PAL.outline, 180);

  const baked = art.toCanvas();
  if (baked) cryoPoolCache.set(key, baked);
  return baked;
}

export function renderPixelCoolantPuddles(
  ctx: CanvasRenderingContext2D,
  puddles: ReadonlyArray<{ x: number; y: number; radius: number; seed: number }>,
  worldTime: number,
  artPx: number,
  reducedMotion: boolean
): void {
  if (puddles.length === 0) return;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.shadowBlur = 0;

  let vaporBudget = MAX_ANOMALY_AMBIENT_PARTICLES; // <= 12 per anomaly
  const perPuddleVapor = Math.max(2, Math.min(4, Math.floor(MAX_ANOMALY_AMBIENT_PARTICLES / puddles.length)));

  for (const pd of puddles) {
    const rippleStep: 0 | 1 | 2 = reducedMotion
      ? 0
      : (Math.floor(worldTime * 2.5 + pd.seed) % 3) as 0 | 1 | 2;
    const sprite = getCryoPoolSprite(pd.radius, pd.seed, rippleStep, artPx);
    const cx = Math.round(pd.x / artPx) * artPx;
    const cy = Math.round(pd.y / artPx) * artPx;
    if (sprite) {
      blitArtCanvas(ctx, sprite, cx, cy, artPx);
    }

    // 2 to 4 drifting cold-vapor pixels per puddle (capped at 12 total)
    const count = Math.min(perPuddleVapor, vaporBudget);
    const stepTime = reducedMotion ? 0 : Math.floor(worldTime * 2.5) / 2.5;
    for (let i = 0; i < count; i++) {
      vaporBudget -= 1;
      const cycle = ((stepTime * 0.45 + pd.seed * 0.3 + i * 0.33) % 1 + 1) % 1;
      const ang = pd.seed + i * 1.7;
      const dist = pd.radius * (0.25 + (i % 2) * 0.35);
      const vx = Math.round((cx + Math.cos(ang) * dist + Math.sin(cycle * 6.28) * 3) / artPx) * artPx;
      const vy = Math.round((cy + Math.sin(ang) * dist - cycle * 12) / artPx) * artPx;
      ctx.globalAlpha = cycle < 0.7 ? 0.72 : 0.4;
      ctx.fillStyle = i % 2 === 0 ? HAZARD_PAL.icePale : HAZARD_PAL.cyanBright;
      ctx.fillRect(vx, vy, artPx, artPx);
    }
  }

  ctx.restore();
}

// ===========================================================================
// TARGET 2: FROST ARBITER ICE PATCHES
// ===========================================================================

function getIcePatchSprite(
  radius: number,
  fadeBucket: 0 | 1 | 2 | 3,
  sparkStep: 0 | 1,
  artPx: number
): HTMLCanvasElement | null {
  const gridR = Math.max(6, Math.round(radius / artPx));
  const key = `ice|r${gridR}|d${fadeBucket}|s${sparkStep}`;
  const cached = icePatchCache.get(key);
  if (cached) return cached;

  const pad = 2;
  const size = gridR * 2 + pad * 2 + 1;
  const cx = gridR + pad;
  const cy = gridR + pad;
  const art = new ArtCanvas(size, size);

  // Ordered-dither fade density: 3=full, 2=medium, 1=sparse, 0=dissolving
  const fillThreshold = fadeBucket === 3 ? 11 : fadeBucket === 2 ? 7 : fadeBucket === 1 ? 4 : 2;
  const rimThreshold = fadeBucket === 3 ? 16 : fadeBucket === 2 ? 12 : fadeBucket === 1 ? 8 : 4;

  // Fill pale frost sheet interior with Bayer ordered dithering
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > gridR) continue;
      const edgeBand = dist >= gridR - 1.4;
      if (edgeBand) {
        if (bayerPass(x, y, rimThreshold)) {
          const twinkle = ((x + y + sparkStep * 3) & 3) === 0;
          art.px(x, y, twinkle ? HAZARD_PAL.nearWhite : HAZARD_PAL.cyanBright, 240);
        }
      } else if (bayerPass(x, y, fillThreshold)) {
        const inner = dist < gridR * 0.55;
        art.px(
          x,
          y,
          inner ? HAZARD_PAL.icePale : ((x ^ y) & 1) === 0 ? HAZARD_PAL.iceBlue : HAZARD_PAL.skyBlue,
          fadeBucket >= 2 ? 185 : 155
        );
      }
    }
  }

  // Crystalline crack lines at 60-degree angles (0, 60, 120 deg)
  if (fadeBucket >= 1) {
    const crackLen = Math.round(gridR * 0.72);
    for (let s = 0; s < 3; s++) {
      const a = (s * Math.PI) / 3;
      const x0 = cx - Math.cos(a) * crackLen;
      const y0 = cy - Math.sin(a) * crackLen;
      const x1 = cx + Math.cos(a) * crackLen;
      const y1 = cy + Math.sin(a) * crackLen;
      art.bresenhamLine(x0, y0, x1, y1, HAZARD_PAL.wetBlue, fadeBucket >= 2 ? 225 : 165);
      // Bright crystalline edge highlight 1px offset
      art.bresenhamLine(
        x0 + 1,
        y0,
        x1 + 1,
        y1,
        HAZARD_PAL.nearWhite,
        fadeBucket >= 2 ? 190 : 120
      );
    }
  }

  // Stepped Bresenham sparkling outer rim + 1px #0B1020 outline
  if (fadeBucket >= 2) {
    art.bresenhamCircle(cx, cy, gridR, HAZARD_PAL.iceBlue, 220);
  }
  art.applyOutline(HAZARD_PAL.outline, 150);

  const baked = art.toCanvas();
  if (baked) icePatchCache.set(key, baked);
  return baked;
}

export function renderPixelIcePatches(
  ctx: CanvasRenderingContext2D,
  patches: ReadonlyArray<{ x: number; y: number; radius: number; life: number }>,
  worldTime: number,
  artPx: number,
  reducedMotion: boolean
): void {
  if (patches.length === 0) return;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.shadowBlur = 0;

  const sparkStep: 0 | 1 = reducedMotion ? 0 : (Math.floor(worldTime * 2.5) % 2) as 0 | 1;

  for (const ip of patches) {
    const fade = Math.max(0, Math.min(1, ip.life / 1.2));
    const fadeBucket: 0 | 1 | 2 | 3 =
      fade >= 0.78 ? 3 : fade >= 0.48 ? 2 : fade >= 0.22 ? 1 : 0;
    const sprite = getIcePatchSprite(ip.radius, fadeBucket, sparkStep, artPx);
    if (sprite) {
      const cx = Math.round(ip.x / artPx) * artPx;
      const cy = Math.round(ip.y / artPx) * artPx;
      blitArtCanvas(ctx, sprite, cx, cy, artPx);
    }
  }

  ctx.restore();
}

// ===========================================================================
// TARGET 3: ARC WHIRL (Power Surge anomaly entity & trail)
// ===========================================================================

function getArcWhirlSprite(
  phase: ArcAnomalyPhase,
  frameIdx: number, // 0..5
  dampened: boolean,
  hitFlash: boolean
): HTMLCanvasElement | null {
  const f = ((frameIdx % 6) + 6) % 6;
  const key = `whirl|${phase}|f${f}|d${dampened ? 1 : 0}|h${hitFlash ? 1 : 0}`;
  const cached = arcWhirlCache.get(key);
  if (cached) return cached;

  // 24x24 art pixels (= 48x48 CSS px at artPx = 2)
  const size = 24;
  const cx = 12;
  const cy = 12;
  const art = new ArtCanvas(size, size);

  if (hitFlash) {
    // 1-frame bright white/cyan flash silhouette
    for (let y = 2; y < size - 2; y++) {
      for (let x = 2; x < size - 2; x++) {
        const d = Math.hypot(x - cx, y - cy);
        if (d <= 8.5) {
          art.px(x, y, d <= 4 ? HAZARD_PAL.nearWhite : HAZARD_PAL.cyanBright, 255);
        }
      }
    }
    art.applyOutline(HAZARD_PAL.outline, 180);
    const baked = art.toCanvas();
    if (baked) arcWhirlCache.set(key, baked);
    return baked;
  }

  const baseAngle = (f / 6) * Math.PI * 2;

  if (phase === 'cooldown') {
    // Dim grounded slate/teal vortex core + 3 slow residual sparks
    for (let y = 5; y <= 19; y++) {
      for (let x = 5; x <= 19; x++) {
        const manhattan = Math.abs(x - cx) + Math.abs(y - cy);
        if (manhattan <= 6) {
          art.px(
            x,
            y,
            manhattan <= 2 ? HAZARD_PAL.tealBright : manhattan <= 4 ? HAZARD_PAL.tealDim : HAZARD_PAL.slateMuted,
            235
          );
        }
      }
    }
    for (let i = 0; i < 3; i++) {
      const a = baseAngle + (i * Math.PI * 2) / 3;
      const sx = Math.round(cx + Math.cos(a) * 9);
      const sy = Math.round(cy + Math.sin(a) * 9);
      art.px(sx, sy, HAZARD_PAL.tealBright, 220);
    }
  } else if (phase === 'idle') {
    // 2-arm swirling cyan pixel vortex + 4 orbiting sparks
    for (let y = 3; y < 21; y++) {
      for (let x = 3; x < 21; x++) {
        const dx = x - cx;
        const dy = y - cy;
        const d = Math.hypot(dx, dy);
        if (d <= 3.2) {
          art.px(x, y, d <= 1.6 ? HAZARD_PAL.icePale : HAZARD_PAL.cyanMid, 255);
        } else if (d <= 7.5) {
          const ang = Math.atan2(dy, dx) - baseAngle - d * 0.42;
          const arm = Math.cos(ang * 2);
          if (arm > 0.25) {
            art.px(x, y, arm > 0.68 ? HAZARD_PAL.iceBlue : HAZARD_PAL.skyBlue, 235);
          }
        }
      }
    }
    for (let i = 0; i < 4; i++) {
      const a = baseAngle + (i * Math.PI) / 2;
      const sx = Math.round(cx + Math.cos(a) * 10);
      const sy = Math.round(cy + Math.sin(a) * 10);
      art.px(sx, sy, HAZARD_PAL.cyanBright, 240);
    }
  } else if (phase === 'telegraph') {
    // Brighter charging amber/cyan vortex + tiny pre-arcs
    const flashAmber = f % 2 === 0;
    for (let y = 2; y < 22; y++) {
      for (let x = 2; x < 22; x++) {
        const dx = x - cx;
        const dy = y - cy;
        const d = Math.hypot(dx, dy);
        if (d <= 4.2) {
          art.px(x, y, d <= 2 ? HAZARD_PAL.nearWhite : HAZARD_PAL.amberPale, 255);
        } else if (d <= 8.5) {
          const ang = Math.atan2(dy, dx) - baseAngle * 1.5 - d * 0.48;
          const arm = Math.cos(ang * 3);
          if (arm > 0.15) {
            art.px(
              x,
              y,
              flashAmber ? HAZARD_PAL.amberBright : HAZARD_PAL.cyanBright,
              245
            );
          }
        }
      }
    }
    // Tiny pre-arcs radiating outward
    for (let i = 0; i < 4; i++) {
      const a = baseAngle + (i * Math.PI) / 2;
      const x1 = Math.round(cx + Math.cos(a) * 8);
      const y1 = Math.round(cy + Math.sin(a) * 8);
      const x2 = Math.round(cx + Math.cos(a + 0.28) * 10.5);
      const y2 = Math.round(cy + Math.sin(a + 0.28) * 10.5);
      art.bresenhamLine(x1, y1, x2, y2, i % 2 === 0 ? HAZARD_PAL.cyanBright : HAZARD_PAL.amberBright, 250);
    }
  } else {
    // SURGE / DASHING: stretched vortex core with short pixel streak + jagged sparks
    const stretchDir = f % 2 === 0 ? 1 : -1;
    for (let y = 2; y < 22; y++) {
      for (let x = 1; x < 23; x++) {
        const dx = (x - cx) * 0.78;
        const dy = y - cy;
        const d = Math.hypot(dx, dy);
        if (d <= 4.5) {
          art.px(x, y, d <= 2.2 ? HAZARD_PAL.nearWhite : HAZARD_PAL.cyanBright, 255);
        } else if (d <= 8.8) {
          const ang = Math.atan2(dy, dx) - baseAngle * 2 - d * 0.35;
          if (Math.cos(ang * 2) > 0.05) {
            art.px(x, y, dampened ? HAZARD_PAL.skyBlue : HAZARD_PAL.cyanMid, 240);
          }
        }
      }
    }
    // Short pixel lunge streaks + 4 intense orbiting sparks
    art.bresenhamLine(2, cy + stretchDir, 6, cy + stretchDir, HAZARD_PAL.nearWhite, 240);
    art.bresenhamLine(17, cy - stretchDir, 21, cy - stretchDir, HAZARD_PAL.cyanBright, 240);
    for (let i = 0; i < 4; i++) {
      const a = baseAngle + (i * Math.PI) / 2;
      const sx = Math.round(cx + Math.cos(a) * 10.5);
      const sy = Math.round(cy + Math.sin(a) * 10.5);
      art.px(sx, sy, HAZARD_PAL.nearWhite, 255);
    }
  }

  art.applyOutline(HAZARD_PAL.outline, 150);
  const baked = art.toCanvas();
  if (baked) arcWhirlCache.set(key, baked);
  return baked;
}

export function renderPixelArcAnomaly(
  ctx: CanvasRenderingContext2D,
  anomaly: ArcAnomalyRenderState | null,
  worldTime: number,
  artPx: number,
  reducedMotion: boolean
): void {
  if (!anomaly) return;
  const cx = Math.round(anomaly.x / artPx) * artPx;
  const cy = Math.round(anomaly.y / artPx) * artPx;
  const prog =
    anomaly.duration > 0
      ? Math.max(0, Math.min(1, 1 - anomaly.timer / anomaly.duration))
      : 0;
  const remainRatio = Math.max(0, Math.min(1, 1 - prog));

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.shadowBlur = 0;

  // 6-frame vortex animation capped at <= 3 fps (frozen in reduced motion)
  const frameIdx = reducedMotion ? 0 : Math.floor(worldTime * 3) % 6;
  const flash3Hz = !reducedMotion && Math.floor(worldTime * 3) % 2 === 1;

  if (anomaly.phase === 'cooldown') {
    const baseR = anomaly.radius + 8;
    ctx.globalAlpha = 0.72;
    ctx.fillStyle = HAZARD_PAL.slateMuted;
    drawBresenhamCircle(ctx, cx, cy, baseR, artPx, 2);

    // Stepped cooldown arc ticks (no ctx.arc)
    const tickCount = 16;
    const activeTicks = Math.round(remainRatio * tickCount);
    ctx.fillStyle = HAZARD_PAL.tealBright;
    for (let i = 0; i < activeTicks; i++) {
      const a = -Math.PI / 2 + (i / tickCount) * Math.PI * 2;
      const tx = Math.round((cx + Math.cos(a) * (baseR - 4)) / artPx) * artPx;
      const ty = Math.round((cy + Math.sin(a) * (baseR - 4)) / artPx) * artPx;
      ctx.fillRect(tx, ty, artPx, artPx);
    }

    ctx.globalAlpha = 1;
    const spr = getArcWhirlSprite('cooldown', frameIdx, anomaly.dampened, false);
    if (spr) blitArtCanvas(ctx, spr, cx, cy, artPx);
    ctx.restore();
    return;
  }

  if (anomaly.phase === 'idle') {
    const r = anomaly.radius + 6;
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = HAZARD_PAL.skyBlue;
    drawBresenhamCircle(ctx, cx, cy, r, artPx, 2);

    ctx.globalAlpha = 1;
    const spr = getArcWhirlSprite('idle', frameIdx, anomaly.dampened, false);
    if (spr) blitArtCanvas(ctx, spr, cx, cy, artPx);
    ctx.restore();
    return;
  }

  if (anomaly.phase === 'telegraph') {
    const tx = Math.round(anomaly.targetX / artPx) * artPx;
    const ty = Math.round(anomaly.targetY / artPx) * artPx;
    const outerR = anomaly.radius + 14 + Math.round((prog * 8) / artPx) * artPx;
    const lockR = Math.max(
      Math.round(anomaly.radius * 0.65),
      Math.round(outerR * (1 - prog * 0.55))
    );

    // Stepped Bresenham lock line to locked target position
    ctx.globalAlpha = 0.78;
    ctx.fillStyle = HAZARD_PAL.amberBright;
    drawPixelLine(ctx, cx, cy, tx, ty, artPx, 3);

    // Stepped target-lock reticle at locked position
    const retR = 16 + Math.round(((1 - prog) * 14) / artPx) * artPx;
    ctx.fillStyle = flash3Hz ? HAZARD_PAL.icePale : HAZARD_PAL.amberBright;
    drawBresenhamCircle(ctx, tx, ty, retR, artPx, 1);

    // Outer telegraph pixel ring + inner tightening timing ring
    ctx.fillStyle = flash3Hz ? HAZARD_PAL.icePale : HAZARD_PAL.amberBright;
    drawBresenhamCircle(ctx, cx, cy, outerR, artPx, 1);
    ctx.fillStyle = HAZARD_PAL.cyanBright;
    drawBresenhamCircle(ctx, cx, cy, lockR, artPx, 2);

    ctx.globalAlpha = 1;
    const spr = getArcWhirlSprite('telegraph', frameIdx, anomaly.dampened, false);
    if (spr) blitArtCanvas(ctx, spr, cx, cy, artPx);
    ctx.restore();
    return;
  }

  // SURGE / DASHING: stepped 3-step pixel trail + jagged Bresenham halo + 6-frame stretched vortex
  if (anomaly.trail.length >= 2) {
    for (let i = 1; i < anomaly.trail.length; i++) {
      const prev = anomaly.trail[i - 1];
      const curr = anomaly.trail[i];
      const ratio = Math.max(0, Math.min(1, curr.life / Math.max(0.01, curr.maxLife)));
      // Fade in 3 discrete steps
      const step = ratio >= 0.67 ? 2 : ratio >= 0.34 ? 1 : 0;
      ctx.globalAlpha = step === 2 ? 0.9 : step === 1 ? 0.62 : 0.35;
      ctx.fillStyle = HAZARD_PAL.outline;
      drawPixelLine(ctx, prev.x, prev.y, curr.x, curr.y, artPx * 2, 1);
      ctx.fillStyle =
        step === 2 ? HAZARD_PAL.nearWhite : step === 1 ? HAZARD_PAL.cyanBright : HAZARD_PAL.wetBlue;
      drawPixelLine(ctx, prev.x, prev.y, curr.x, curr.y, artPx, 1);
    }
  }

  // Stepped jagged outer lightning ring (3 Hz rotation/step, zero high-speed flicker)
  const fieldR = anomaly.radius + 14;
  const segs = 12;
  const pts: Array<{ x: number; y: number }> = [];
  const stepPhase = reducedMotion ? 0 : Math.floor(worldTime * 3);
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2 + stepPhase * 0.45;
    const spike = ((i + stepPhase) & 1) === 0 ? 4 : -2;
    pts.push({
      x: cx + Math.cos(a) * (fieldR + spike),
      y: cy + Math.sin(a) * (fieldR + spike),
    });
  }
  ctx.globalAlpha = 0.85;
  ctx.fillStyle = HAZARD_PAL.cyanBright;
  for (let i = 0; i < segs; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % segs];
    drawPixelLine(ctx, a.x, a.y, b.x, b.y, artPx, 1);
  }

  ctx.globalAlpha = 1;
  const spr = getArcWhirlSprite(
    'surge',
    frameIdx,
    anomaly.dampened,
    Boolean(anomaly.hitFlash)
  );
  if (spr) blitArtCanvas(ctx, spr, cx, cy, artPx);
  ctx.restore();
}

// ===========================================================================
// TARGET 4: POWER SURGE ZONES (telegraph & 3-step discharge bolts)
// ===========================================================================

function getSurgeTelegraphSprite(
  radius: number,
  progStep: number, // 0..11
  flashOn: boolean,
  artPx: number
): HTMLCanvasElement | null {
  const gridR = Math.max(8, Math.round(radius / artPx));
  const pStep = Math.max(0, Math.min(11, progStep));
  const key = `st|r${gridR}|p${pStep}|f${flashOn ? 1 : 0}`;
  const cached = surgeTelegraphCache.get(key);
  if (cached) return cached;

  const pad = 2;
  const size = gridR * 2 + pad * 2 + 1;
  const cx = gridR + pad;
  const cy = gridR + pad;
  const art = new ArtCanvas(size, size);

  const innerR = Math.max(2, Math.round((gridR * (pStep + 1)) / 12));

  // Ordered-dither fill growing from the center as timer progresses
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dist = Math.hypot(x - cx, y - cy);
      if (dist <= innerR) {
        const density = dist >= innerR - 1.5 ? 12 : 7;
        if (bayerPass(x, y, density)) {
          art.px(
            x,
            y,
            dist >= innerR - 1.5
              ? HAZARD_PAL.cyanBright
              : flashOn
                ? HAZARD_PAL.amberPale
                : HAZARD_PAL.amberMid,
            190
          );
        }
      } else if (dist <= gridR && bayerPass(x, y, 2)) {
        art.px(x, y, HAZARD_PAL.amberDark, 120);
      }
    }
  }

  // Cyan timing mark ring at current inner radius + cardinal ticks on outer ring
  art.bresenhamCircle(cx, cy, innerR, HAZARD_PAL.cyanBright, 240);
  art.bresenhamCircle(
    cx,
    cy,
    gridR,
    flashOn ? HAZARD_PAL.cyanBright : HAZARD_PAL.amberBright,
    255
  );

  // Cardinal cyan timing marks
  for (const [ox, oy] of [
    [0, -gridR],
    [0, gridR],
    [-gridR, 0],
    [gridR, 0],
  ]) {
    art.px(cx + ox, cy + oy, HAZARD_PAL.nearWhite, 255);
  }

  // Center pip
  art.px(cx, cy, flashOn ? HAZARD_PAL.nearWhite : HAZARD_PAL.amberPale, 255);

  art.applyOutline(HAZARD_PAL.outline, 180);
  const baked = art.toCanvas();
  if (baked) surgeTelegraphCache.set(key, baked);
  return baked;
}

function getSurgeDischargeSprite(
  radius: number,
  step: 0 | 1 | 2,
  artPx: number
): HTMLCanvasElement | null {
  const gridR = Math.max(8, Math.round(radius / artPx));
  const key = `sd|r${gridR}|s${step}`;
  const cached = surgeDischargeCache.get(key);
  if (cached) return cached;

  const pad = 2;
  const size = gridR * 2 + pad * 2 + 1;
  const cx = gridR + pad;
  const cy = gridR + pad;
  const art = new ArtCanvas(size, size);

  const density = step === 0 ? 11 : step === 1 ? 6 : 3;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const d = Math.hypot(x - cx, y - cy);
      if (d <= gridR && bayerPass(x, y, density)) {
        art.px(
          x,
          y,
          d < gridR * 0.4 ? HAZARD_PAL.nearWhite : HAZARD_PAL.cyanBright,
          step === 0 ? 225 : step === 1 ? 185 : 140
        );
      }
    }
  }
  art.bresenhamCircle(
    cx,
    cy,
    gridR,
    step === 0 ? HAZARD_PAL.amberPale : HAZARD_PAL.cyanBright,
    step === 2 ? 150 : 240
  );

  // 4 jagged Bresenham bolt lines across the discharge zone
  const boltDirs = [0.45, 2.02, 3.6, 5.18];
  for (let i = 0; i < boltDirs.length; i++) {
    const a = boltDirs[i] + step * 0.18;
    const midA = a + (i % 2 === 0 ? 0.32 : -0.32);
    const mx = Math.round(cx + Math.cos(midA) * gridR * 0.52);
    const my = Math.round(cy + Math.sin(midA) * gridR * 0.52);
    const ex = Math.round(cx + Math.cos(a) * gridR * 0.95);
    const ey = Math.round(cy + Math.sin(a) * gridR * 0.95);
    const col = step === 0 ? HAZARD_PAL.nearWhite : HAZARD_PAL.cyanBright;
    art.bresenhamLine(cx, cy, mx, my, col, 255);
    art.bresenhamLine(mx, my, ex, ey, col, 255);
  }

  art.applyOutline(HAZARD_PAL.outline, 140);
  const baked = art.toCanvas();
  if (baked) surgeDischargeCache.set(key, baked);
  return baked;
}

export function renderPixelPowerSurgeZones(
  ctx: CanvasRenderingContext2D,
  zones: ReadonlyArray<{
    x: number;
    y: number;
    radius: number;
    elapsed: number;
    telegraphDuration: number;
    fired: boolean;
    flashTimer: number;
  }>,
  worldTime: number,
  artPx: number,
  reducedMotion: boolean,
  layer: 'all' | 'ground' | 'flash' = 'all'
): void {
  if (zones.length === 0) return;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.shadowBlur = 0;

  // Strictly <= 3 Hz flash in the final 28% (replaces sin(worldTime * 28))
  const flash3Hz = !reducedMotion && Math.floor(worldTime * 3) % 2 === 1;

  for (const z of zones) {
    const cx = Math.round(z.x / artPx) * artPx;
    const cy = Math.round(z.y / artPx) * artPx;

    if (!z.fired) {
      if (layer === 'flash') continue;
      const prog = Math.max(0, Math.min(1, z.elapsed / Math.max(0.01, z.telegraphDuration)));
      const progStep = Math.min(11, Math.floor(prog * 12));
      const inFinal28 = prog > 0.72;
      const sprite = getSurgeTelegraphSprite(z.radius, progStep, inFinal28 && flash3Hz, artPx);
      if (sprite) blitArtCanvas(ctx, sprite, cx, cy, artPx);
    } else if (z.flashTimer > 0) {
      if (layer === 'ground') continue;
      // 3 stepped discharge frames, no screen flash
      const fracDone = 1 - Math.max(0, Math.min(1, z.flashTimer / 0.3));
      const step: 0 | 1 | 2 = reducedMotion
        ? 0
        : (Math.min(2, Math.floor(fracDone * 3)) as 0 | 1 | 2);
      const sprite = getSurgeDischargeSprite(z.radius, step, artPx);
      if (sprite) blitArtCanvas(ctx, sprite, cx, cy, artPx);
    }
  }

  ctx.restore();
}

// ===========================================================================
// TARGET 5: TEMPEST CONDUCTOR ARC STRIKES, ELECTRIC TRAILS & PIXEL BOLTS
// ===========================================================================

export function renderPixelArcStrikes(
  ctx: CanvasRenderingContext2D,
  strikes: ReadonlyArray<{ x: number; y: number; radius: number; timer: number; maxTimer: number }>,
  worldTime: number,
  artPx: number,
  reducedMotion: boolean
): void {
  if (strikes.length === 0) return;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.shadowBlur = 0;

  const flash3Hz = !reducedMotion && Math.floor(worldTime * 3) % 2 === 1;

  for (const st of strikes) {
    const cx = Math.round(st.x / artPx) * artPx;
    const cy = Math.round(st.y / artPx) * artPx;
    const prog = Math.max(0, Math.min(1, 1 - st.timer / Math.max(0.01, st.maxTimer)));
    const progStep = Math.min(11, Math.floor(prog * 12));
    const inFinal28 = prog > 0.72;
    const sprite = getSurgeTelegraphSprite(st.radius, progStep, inFinal28 && flash3Hz, artPx);
    if (sprite) blitArtCanvas(ctx, sprite, cx, cy, artPx);

    // Crisp pixel center crosshair
    ctx.fillStyle = HAZARD_PAL.nearWhite;
    ctx.fillRect(cx - artPx * 2, cy, artPx * 4, artPx);
    ctx.fillRect(cx, cy - artPx * 2, artPx, artPx * 4);
  }

  ctx.restore();
}

function getElectricTrailSprite(
  radius: number,
  step: 0 | 1 | 2,
  artPx: number
): HTMLCanvasElement | null {
  const gridR = Math.max(5, Math.round(radius / artPx));
  const key = `etr|r${gridR}|s${step}`;
  const cached = electricTrailCache.get(key);
  if (cached) return cached;

  const pad = 2;
  const size = gridR * 2 + pad * 2 + 1;
  const cx = gridR + pad;
  const cy = gridR + pad;
  const art = new ArtCanvas(size, size);

  const density = step === 2 ? 9 : step === 1 ? 5 : 2;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const d = Math.hypot(x - cx, y - cy);
      if (d <= gridR && bayerPass(x, y, density)) {
        art.px(x, y, HAZARD_PAL.cyanMid, 190);
      }
    }
  }
  art.bresenhamCircle(cx, cy, Math.max(2, Math.round(gridR * 0.88)), HAZARD_PAL.amberBright, 230);
  art.px(cx, cy, HAZARD_PAL.amberPale, 255);
  art.px(cx + 1, cy, HAZARD_PAL.amberPale, 255);
  art.px(cx, cy + 1, HAZARD_PAL.amberPale, 255);
  art.px(cx + 1, cy + 1, HAZARD_PAL.amberPale, 255);
  art.applyOutline(HAZARD_PAL.outline, 150);

  const baked = art.toCanvas();
  if (baked) electricTrailCache.set(key, baked);
  return baked;
}

export function renderPixelElectricTrails(
  ctx: CanvasRenderingContext2D,
  trails: ReadonlyArray<{ x: number; y: number; radius: number; life: number; maxLife: number }>,
  artPx: number
): void {
  if (trails.length === 0) return;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.shadowBlur = 0;

  for (const tr of trails) {
    const ratio = Math.max(0, Math.min(1, tr.life / Math.max(0.01, tr.maxLife)));
    const step: 0 | 1 | 2 = ratio >= 0.66 ? 2 : ratio >= 0.33 ? 1 : 0;
    const sprite = getElectricTrailSprite(tr.radius, step, artPx);
    if (sprite) {
      blitArtCanvas(
        ctx,
        sprite,
        Math.round(tr.x / artPx) * artPx,
        Math.round(tr.y / artPx) * artPx,
        artPx
      );
    }
  }

  ctx.restore();
}

/**
 * Draws a jagged pixel bolt with Bresenham segments + a 1px #0B1020 outline
 * in 2 to 3 stepped frames (never fading smoothly or flickering > 3 steps/sec).
 */
export function drawPixelOutlinedBolt(
  ctx: CanvasRenderingContext2D,
  points: ReadonlyArray<{ x: number; y: number }>,
  outerColor: string,
  coreColor: string,
  stepFrame: 0 | 1 | 2, // 2 = bright/thick, 1 = mid, 0 = thin/fading
  artPx: number
): void {
  if (points.length < 2) return;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.shadowBlur = 0;

  // 1px #0B1020 dark exterior outline around Bresenham bolt segments
  const outlineBlock = stepFrame === 2 ? artPx * 3 : artPx * 2;
  ctx.globalAlpha = stepFrame === 0 ? 0.65 : 0.95;
  ctx.fillStyle = HAZARD_PAL.outline;
  for (let i = 0; i < points.length - 1; i++) {
    drawPixelLine(ctx, points[i].x, points[i].y, points[i + 1].x, points[i + 1].y, outlineBlock);
  }

  // Colored outer plasma (steps 1 and 2)
  if (stepFrame >= 1) {
    ctx.globalAlpha = stepFrame === 2 ? 0.92 : 0.72;
    ctx.fillStyle = outerColor;
    const outerBlock = stepFrame === 2 ? artPx * 2 : artPx;
    for (let i = 0; i < points.length - 1; i++) {
      drawPixelLine(ctx, points[i].x, points[i].y, points[i + 1].x, points[i + 1].y, outerBlock);
    }
  }

  // Crisp inner core
  ctx.globalAlpha = stepFrame === 0 ? 0.62 : 1;
  ctx.fillStyle = coreColor;
  for (let i = 0; i < points.length - 1; i++) {
    drawPixelLine(ctx, points[i].x, points[i].y, points[i + 1].x, points[i + 1].y, artPx);
  }

  ctx.restore();
}

// ===========================================================================
// DEV TOOLS: Shift+H cycles forced hazard/anomaly preview, Shift+R toggles radius overlay
// ===========================================================================

export type DevHazardPreviewMode =
  | 'off'
  | 'cryo_pools'
  | 'ice_patches'
  | 'arc_whirl'
  | 'power_surge_zones'
  | 'arc_strikes';

const DEV_PREVIEW_ORDER: readonly DevHazardPreviewMode[] = [
  'off',
  'cryo_pools',
  'ice_patches',
  'arc_whirl',
  'power_surge_zones',
  'arc_strikes',
];

let devHazardPreview: DevHazardPreviewMode = 'off';
let devRadiusOverlay = false;
let devKeysInit = false;
let devPendingMsg: string | null = null;

function initHazardDevKeys(): void {
  if (!import.meta.env.DEV || devKeysInit || typeof window === 'undefined') return;
  devKeysInit = true;
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    if (e.shiftKey && (e.code === 'KeyH' || e.key === 'H')) {
      e.preventDefault();
      const idx = DEV_PREVIEW_ORDER.indexOf(devHazardPreview);
      devHazardPreview = DEV_PREVIEW_ORDER[(idx + 1) % DEV_PREVIEW_ORDER.length];
      devPendingMsg = `HAZARD PREVIEW: ${devHazardPreview.toUpperCase()}`;
    } else if (e.shiftKey && (e.code === 'KeyR' || e.key === 'R')) {
      e.preventDefault();
      devRadiusOverlay = !devRadiusOverlay;
      devPendingMsg = `HAZARD RADIUS OVERLAY: ${devRadiusOverlay ? 'ON' : 'OFF'}`;
    }
  });
}

export function getDevHazardPreviewMode(): DevHazardPreviewMode {
  if (!import.meta.env.DEV) return 'off';
  initHazardDevKeys();
  return devHazardPreview;
}

export function isDevHazardRadiusOverlayEnabled(): boolean {
  if (!import.meta.env.DEV) return false;
  initHazardDevKeys();
  return devRadiusOverlay;
}

export function consumeHazardDevNotification(): string | null {
  if (!import.meta.env.DEV) return null;
  initHazardDevKeys();
  const msg = devPendingMsg;
  devPendingMsg = null;
  return msg;
}

/**
 * Draws purely visual dev previews of each hazard/anomaly effect when Shift+H is active
 * (never touches gameplay arrays, slow factors, or damage).
 */
export function renderDevHazardPreview(
  ctx: CanvasRenderingContext2D,
  arena: { x: number; y: number; w: number; h: number },
  worldTime: number,
  artPx: number,
  reducedMotion: boolean
): {
  cryo: Array<{ x: number; y: number; radius: number; seed: number }>;
  ice: Array<{ x: number; y: number; radius: number; life: number }>;
  whirl: ArcAnomalyRenderState | null;
  surges: Array<{
    x: number;
    y: number;
    radius: number;
    elapsed: number;
    telegraphDuration: number;
    fired: boolean;
    flashTimer: number;
  }>;
  strikes: Array<{ x: number; y: number; radius: number; timer: number; maxTimer: number }>;
} {
  const empty = { cryo: [], ice: [], whirl: null, surges: [], strikes: [] };
  if (!import.meta.env.DEV) return empty;
  const mode = getDevHazardPreviewMode();
  if (mode === 'off') return empty;

  const cx = Math.round(arena.x + arena.w * 0.5);
  const cy = Math.round(arena.y + arena.h * 0.5);

  if (mode === 'cryo_pools') {
    const cryo = [
      { x: cx - 120, y: cy - 60, radius: 102, seed: 1.1 },
      { x: cx + 125, y: cy + 55, radius: 112, seed: 2.7 },
    ];
    renderPixelCoolantPuddles(ctx, cryo, worldTime, artPx, reducedMotion);
    return { ...empty, cryo };
  }

  if (mode === 'ice_patches') {
    const ice = [
      { x: cx - 110, y: cy, radius: 86, life: 4.0 },
      { x: cx + 110, y: cy, radius: 86, life: 0.65 },
    ];
    renderPixelIcePatches(ctx, ice, worldTime, artPx, reducedMotion);
    return { ...empty, ice };
  }

  if (mode === 'arc_whirl') {
    const cycle = reducedMotion ? 2.1 : worldTime % 6;
    const phase: ArcAnomalyPhase =
      cycle < 1.5 ? 'idle' : cycle < 3.0 ? 'telegraph' : cycle < 4.5 ? 'surge' : 'cooldown';
    const whirl: ArcAnomalyRenderState = {
      x: cx,
      y: cy,
      radius: 20,
      phase,
      timer: 1.5 - (cycle % 1.5),
      duration: 1.5,
      targetX: cx + 120,
      targetY: cy + 40,
      dampened: false,
      trail:
        phase === 'surge'
          ? [
              { x: cx - 70, y: cy - 20, life: 0.14, maxLife: 0.42 },
              { x: cx - 35, y: cy - 10, life: 0.28, maxLife: 0.42 },
              { x: cx, y: cy, life: 0.42, maxLife: 0.42 },
            ]
          : [],
    };
    renderPixelArcAnomaly(ctx, whirl, worldTime, artPx, reducedMotion);
    return { ...empty, whirl };
  }

  if (mode === 'power_surge_zones') {
    const t = reducedMotion ? 0.8 : worldTime % 1.8;
    const fired = t >= 1.4;
    const surges = [
      {
        x: cx - 90,
        y: cy,
        radius: 74,
        elapsed: Math.min(1.4, t),
        telegraphDuration: 1.4,
        fired,
        flashTimer: fired ? Math.max(0.02, 0.3 - (t - 1.4)) : 0,
      },
      {
        x: cx + 90,
        y: cy,
        radius: 74,
        elapsed: 1.25,
        telegraphDuration: 1.4,
        fired: false,
        flashTimer: 0,
      },
    ];
    renderPixelPowerSurgeZones(ctx, surges, worldTime, artPx, reducedMotion);
    return { ...empty, surges };
  }

  if (mode === 'arc_strikes') {
    const t = reducedMotion ? 0.4 : worldTime % 1.4;
    const strikes = [
      { x: cx - 80, y: cy, radius: 66, timer: Math.max(0.05, 1.4 - t), maxTimer: 1.4 },
      { x: cx + 80, y: cy, radius: 66, timer: 0.22, maxTimer: 1.4 },
    ];
    renderPixelArcStrikes(ctx, strikes, worldTime, artPx, reducedMotion);
    if (t < 0.35) {
      drawPixelOutlinedBolt(
        ctx,
        [
          { x: cx - 80, y: arena.y - 8 },
          { x: cx - 64, y: cy - 90 },
          { x: cx - 96, y: cy - 45 },
          { x: cx - 80, y: cy },
        ],
        HAZARD_PAL.amberBright,
        HAZARD_PAL.nearWhite,
        t < 0.12 ? 2 : t < 0.24 ? 1 : 0,
        artPx
      );
    }
    return { ...empty, strikes };
  }

  return empty;
}

/**
 * DEV-ONLY true gameplay radius overlay (Shift+R) drawn directly over hazard art.
 */
export function renderHazardRadiusDebugOverlay(
  ctx: CanvasRenderingContext2D,
  circles: ReadonlyArray<{ x: number; y: number; radius: number; label: string }>,
  artPx: number
): void {
  if (!import.meta.env.DEV || !isDevHazardRadiusOverlayEnabled() || circles.length === 0) return;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.font = 'bold 10px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (const c of circles) {
    ctx.fillStyle = HAZARD_PAL.nearWhite;
    drawBresenhamCircle(ctx, c.x, c.y, c.radius, artPx, 1);

    const tag = `${c.label} r=${Math.round(c.radius)}`;
    const tw = Math.ceil(ctx.measureText(tag).width) + 8;
    const tx = Math.round(c.x - tw * 0.5);
    const ty = Math.round(c.y - 7);
    ctx.fillStyle = HAZARD_PAL.outline;
    ctx.fillRect(tx, ty, tw, 14);
    ctx.fillStyle = HAZARD_PAL.amberBright;
    ctx.fillText(tag, Math.round(c.x), Math.round(c.y));
  }

  ctx.restore();
}

// ===========================================================================
// AI THERMAL EXHAUST VENT (hazard_vent pixel floor grate & rotating dashed rim)
// ===========================================================================

const hazardVentCache = new Map<string, HTMLCanvasElement>();

function getHazardVentSprite(
  gridR: number,
  frameIdx: number, // 0..3
  purgeActive: boolean,
  artPx: number
): HTMLCanvasElement | null {
  const key = `hvent|r${gridR}|f${frameIdx}|p${purgeActive ? 1 : 0}`;
  const cached = hazardVentCache.get(key);
  if (cached) return cached;

  const pad = 2;
  const size = gridR * 2 + pad * 2 + 1;
  const cx = gridR + pad;
  const cy = gridR + pad;
  const art = new ArtCanvas(size, size);

  // Recessed dark floor grate base
  for (let y = 3; y < size - 3; y++) {
    for (let x = 3; x < size - 3; x++) {
      const d = Math.hypot(x - cx, y - cy);
      if (d <= gridR - 1) {
        art.px(
          x,
          y,
          (x + y & 1) === 0 ? HAZARD_PAL.deepBlue : HAZARD_PAL.slateMuted,
          230
        );
      }
    }
  }

  // Grate cross bars with #0B1020 outline
  const grateStep = 5;
  for (let gx = cx - gridR + 3; gx <= cx + gridR - 3; gx += grateStep) {
    for (let gy = cy - gridR + 3; gy <= cy + gridR - 3; gy++) {
      if (art.inBounds(gx, gy) && Math.hypot(gx - cx, gy - cy) <= gridR - 2) {
        art.px(gx, gy, HAZARD_PAL.outline, 255);
        art.px(gx + 1, gy, HAZARD_PAL.slateBlue, 220);
      }
    }
  }
  for (let gy = cy - gridR + 3; gy <= cy + gridR - 3; gy += grateStep) {
    for (let gx = cx - gridR + 3; gx <= cx + gridR - 3; gx++) {
      if (art.inBounds(gx, gy) && Math.hypot(gx - cx, gy - cy) <= gridR - 2) {
        art.px(gx, gy, HAZARD_PAL.outline, 255);
        art.px(gx, gy + 1, HAZARD_PAL.slateBlue, 220);
      }
    }
  }

  // Glowing crimson/amber heat slits peeking through grate bars
  const slitCol = purgeActive ? HAZARD_PAL.amberPale : HAZARD_PAL.amberMid;
  const coreCol = purgeActive ? HAZARD_PAL.nearWhite : HAZARD_PAL.amberBright;
  for (let i = -2; i <= 2; i++) {
    const off = i * 3 + (frameIdx % 2);
    for (let sx = cx - 6; sx <= cx + 6; sx++) {
      const sy = cy + off;
      if (art.inBounds(sx, sy) && Math.hypot(sx - cx, sy - cy) <= gridR - 3) {
        art.px(sx, sy, Math.abs(i) <= 1 ? coreCol : slitCol, purgeActive ? 255 : 210);
      }
    }
  }

  art.applyOutline(HAZARD_PAL.outline, 180);
  const baked = art.toCanvas();
  if (baked) hazardVentCache.set(key, baked);
  return baked;
}

export function renderPixelHazardVent(
  ctx: CanvasRenderingContext2D,
  pos: { x: number; y: number },
  radius: number,
  worldTime: number,
  purgeActive: boolean,
  playerInside: boolean,
  artPx: number,
  reducedMotion: boolean
): void {
  const cx = Math.round(pos.x / artPx) * artPx;
  const cy = Math.round(pos.y / artPx) * artPx;
  const gridR = Math.max(6, Math.round(radius / artPx));

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.shadowBlur = 0;

  // Subtle low-opacity inner crimson scanline fill / glow
  ctx.globalAlpha = purgeActive ? 0.28 : 0.16;
  ctx.fillStyle = purgeActive ? '#FF3B5C' : '#92400E';
  drawBresenhamCircle(ctx, cx, cy, radius - 2, artPx, 1);

  // Baked pixel floor grate sprite
  const frameIdx = reducedMotion ? 0 : Math.floor(worldTime * 3) % 4;
  const sprite = getHazardVentSprite(gridR, frameIdx, purgeActive, artPx);
  if (sprite) {
    blitArtCanvas(ctx, sprite, cx, cy, artPx);
  }

  // Crispy stepped dashed perimeter ring with 1px dark #0B1020 outer backing
  const dashRot = reducedMotion ? 0 : worldTime * 1.5;
  const rimCol = playerInside
    ? HAZARD_PAL.nearWhite
    : purgeActive
    ? '#FF3B5C'
    : '#FF6B2B';

  ctx.globalAlpha = 0.85;
  ctx.fillStyle = HAZARD_PAL.outline;
  drawBresenhamCircle(ctx, cx, cy, radius, artPx, 2);

  ctx.globalAlpha = 1;
  ctx.fillStyle = rimCol;
  const ringDots = 16;
  for (let i = 0; i < ringDots; i++) {
    const a = (i / ringDots) * Math.PI * 2 + dashRot;
    if (i % 2 === 0) {
      const rx = Math.round((cx + Math.cos(a) * radius) / artPx) * artPx;
      const ry = Math.round((cy + Math.sin(a) * radius) / artPx) * artPx;
      ctx.fillRect(rx, ry, artPx, artPx);
    }
  }

  // Tiny 2x2 crimson/amber sparks rising upward
  const sparkCount = purgeActive ? 5 : 3;
  const stepTime = reducedMotion ? 0 : Math.floor(worldTime * 4) / 4;
  for (let i = 0; i < sparkCount; i++) {
    const cycle = ((stepTime * 0.6 + i * 0.37) % 1 + 1) % 1;
    const ang = i * 1.25 + stepTime;
    const sx = Math.round((cx + Math.cos(ang) * (radius * 0.45)) / artPx) * artPx;
    const sy = Math.round((cy + Math.sin(ang) * (radius * 0.3) - cycle * 16) / artPx) * artPx;
    ctx.globalAlpha = cycle < 0.7 ? 0.9 : 0.4;
    ctx.fillStyle = purgeActive ? HAZARD_PAL.amberPale : '#FF6B2B';
    ctx.fillRect(sx, sy, artPx * 2, artPx * 2);
  }

  ctx.restore();
}

// ===========================================================================
// TARGET 6: STORM SPIKE (Cryo-Coolant Spike) PATCHES
// ===========================================================================

function collectOrderedRingPixels(cx: number, cy: number, r: number): Array<[number, number]> {
  const ir = Math.max(2, Math.round(r));
  const steps = Math.max(24, Math.round(ir * 8));
  const out: Array<[number, number]> = [];
  let prevX = -99999;
  let prevY = -99999;
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const gx = Math.round(cx + Math.cos(a) * ir);
    const gy = Math.round(cy + Math.sin(a) * ir);
    if (gx === prevX && gy === prevY) continue;
    prevX = gx;
    prevY = gy;
    out.push([gx, gy]);
  }
  if (out.length > 1) {
    const first = out[0];
    const last = out[out.length - 1];
    if (first[0] === last[0] && first[1] === last[1]) out.pop();
  }
  return out;
}

function getStormSpikePatchSprite(
  radius: number,
  fadeBucket: 0 | 1 | 2 | 3,
  stepFrame: 0 | 1 | 2,
  artPx: number
): HTMLCanvasElement | null {
  const gridR = Math.max(9, Math.round(radius / artPx));
  const key = `stormspike|r${gridR}|d${fadeBucket}|s${stepFrame}`;
  const cached = stormSpikePatchCache.get(key);
  if (cached) return cached;

  const pad = 2;
  const size = gridR * 2 + pad * 2 + 1;
  const cx = gridR + pad;
  const cy = gridR + pad;
  const art = new ArtCanvas(size, size);

  const fadeScale =
    fadeBucket === 3 ? 1 : fadeBucket === 2 ? 0.65 : fadeBucket === 1 ? 0.38 : 0.2;

  // 1. Ordered Bayer 4x4 dithered frosty blue ground wash (zero smooth gradients)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > gridR - 0.5) continue;

      if (dist <= gridR * 0.38) {
        if (bayerPass(x, y, Math.round(9 * fadeScale))) {
          const isPale = ((x + y + stepFrame) & 3) === 0;
          art.px(x, y, isPale ? HAZARD_PAL.icePale : HAZARD_PAL.iceBlue, 185);
        }
      } else if (dist <= gridR * 0.72) {
        if (bayerPass(x, y, Math.round(6 * fadeScale))) {
          const isBright = ((x ^ y) & 1) === 0;
          art.px(x, y, isBright ? HAZARD_PAL.cyanMid : HAZARD_PAL.skyBlue, 165);
        }
      } else {
        if (bayerPass(x, y, Math.round(4 * fadeScale))) {
          const isDeep = ((x + y) & 1) === 0;
          art.px(x, y, isDeep ? HAZARD_PAL.wetBlue : HAZARD_PAL.skyBlue, 150);
        }
      }
    }
  }

  // 2. Jagged frosty-blue ground arcs (6 Bresenham spokes snapped to art grid)
  const spokeCount = 6;
  const spokeRingThreshold = fadeBucket === 3 ? 16 : fadeBucket === 2 ? 12 : fadeBucket === 1 ? 8 : 5;
  for (let i = 0; i < spokeCount; i++) {
    if (fadeBucket <= 1 && (i + stepFrame) % 2 === 1) continue;
    const baseAng = (i * Math.PI * 2) / spokeCount + stepFrame * 0.24;
    const reach = gridR * (0.72 + 0.17 * Math.sin(stepFrame * 2.1 + i * 2.3));
    const midR = reach * 0.52;
    const jitter = Math.sin(stepFrame * 1.9 + i * 3.1) * 0.28;
    const mx = Math.round(cx + Math.cos(baseAng + jitter) * midR);
    const my = Math.round(cy + Math.sin(baseAng + jitter) * midR);
    const ex = Math.round(cx + Math.cos(baseAng) * reach);
    const ey = Math.round(cy + Math.sin(baseAng) * reach);
    const col = i % 2 === 0 ? HAZARD_PAL.iceBlue : HAZARD_PAL.cyanBright;
    art.bresenhamLine(cx, cy, mx, my, col, 235);
    art.bresenhamLine(mx, my, ex, ey, col, 235);
    art.px(ex, ey, HAZARD_PAL.nearWhite, 255);
  }

  // 3. Outer crackling dashed sky-blue ring (pixel-stepped, rotates clockwise at <= 3 Hz)
  const outerShadowRing = collectOrderedRingPixels(cx, cy, gridR);
  const outerDashPeriod = 6;
  const outerDashOn = 4;
  for (let i = 0; i < outerShadowRing.length; i++) {
    const phase = (i + stepFrame * 2) % outerDashPeriod;
    if (phase >= outerDashOn) continue;
    const [ox, oy] = outerShadowRing[i];
    if (fadeBucket < 3 && !bayerPass(ox, oy, spokeRingThreshold)) continue;
    if (phase === 0 || phase === outerDashOn - 1) {
      art.px(ox, oy, HAZARD_PAL.outline, 200);
    }
  }

  const outerRing = collectOrderedRingPixels(cx, cy, gridR - 1);
  for (let i = 0; i < outerRing.length; i++) {
    const phase = (i + stepFrame * 2) % outerDashPeriod;
    if (phase >= outerDashOn) continue;
    const [ox, oy] = outerRing[i];
    if (fadeBucket < 3 && !bayerPass(ox, oy, spokeRingThreshold)) continue;
    const col =
      phase === 1 && (i + stepFrame) % 3 === 0
        ? HAZARD_PAL.icePale
        : i % 2 === 0
        ? HAZARD_PAL.skyBlue
        : HAZARD_PAL.cyanBright;
    art.px(ox, oy, col, 245);
  }

  // 4. Inner counter-rotating frosty dashed ring
  const innerR = Math.max(5, Math.round(gridR * 0.62));
  const innerRing = collectOrderedRingPixels(cx, cy, innerR);
  const innerDashPeriod = 5;
  const innerDashOn = 3;
  for (let i = 0; i < innerRing.length; i++) {
    const shifted = ((i - stepFrame * 2) % innerDashPeriod + innerDashPeriod) % innerDashPeriod;
    if (shifted >= innerDashOn) continue;
    const [ix, iy] = innerRing[i];
    if (fadeBucket < 3 && !bayerPass(ix, iy, spokeRingThreshold)) continue;
    const col = shifted === 1 && (i + stepFrame) % 2 === 0 ? HAZARD_PAL.nearWhite : HAZARD_PAL.iceBlue;
    art.px(ix, iy, col, 230);
  }

  // 5. Central grounded cryo-storm spike crystal node (7x7 diamond + 1px #0B1020 outline)
  if (fadeBucket > 0) {
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        const man = Math.abs(dx) + Math.abs(dy);
        if (man > 4) continue;
        const px = cx + dx;
        const py = cy + dy;
        if (man === 4) {
          art.px(px, py, HAZARD_PAL.outline, 255);
        } else if (man === 3) {
          const deepFacet = dx > 0 && dy > 0;
          art.px(px, py, deepFacet ? HAZARD_PAL.wetBlue : HAZARD_PAL.skyBlue, 255);
        } else if (man === 2) {
          const glint = dx <= 0 && dy <= 0;
          art.px(px, py, glint ? HAZARD_PAL.iceBlue : HAZARD_PAL.cyanBright, 255);
        } else if (man === 1) {
          art.px(px, py, HAZARD_PAL.icePale, 255);
        } else {
          art.px(
            px,
            py,
            stepFrame === 1 ? HAZARD_PAL.iceBlue : HAZARD_PAL.nearWhite,
            255
          );
        }
      }
    }
  }

  const baked = art.toCanvas();
  if (baked) stormSpikePatchCache.set(key, baked);
  return baked;
}

export function renderPixelStormSpikePatches(
  ctx: CanvasRenderingContext2D,
  patches: ReadonlyArray<{
    x: number;
    y: number;
    radius: number;
    life: number;
    maxLife: number;
    tickTimer?: number;
  }>,
  worldTime: number,
  artPx: number,
  reducedMotion: boolean
): void {
  if (patches.length === 0) return;
  const pxSize = Math.max(1, Math.round(artPx));
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.shadowBlur = 0;

  for (const sp of patches) {
    const fadeIn = Math.min(1, (sp.maxLife - sp.life) / 0.16);
    const fadeOut = Math.min(1, sp.life / 0.45);
    const lifeFrac = Math.max(0, Math.min(1, fadeIn * fadeOut));
    if (lifeFrac <= 0.02) continue;

    const fadeBucket: 0 | 1 | 2 | 3 =
      lifeFrac > 0.72 ? 3 : lifeFrac > 0.45 ? 2 : lifeFrac > 0.22 ? 1 : 0;

    const cx = Math.round(sp.x / pxSize) * pxSize;
    const cy = Math.round(sp.y / pxSize) * pxSize;
    const r = Math.max(18, Math.round(sp.radius));
    const seed = Math.abs(Math.round(sp.x * 0.13 + sp.y * 0.07));
    // Strictly <= 3 steps/sec (2.5 Hz); reduced motion holds static frame 0
    const stepFrame: 0 | 1 | 2 = reducedMotion
      ? 0
      : ((Math.floor(worldTime * 2.5 + seed) % 3) + 3) % 3 as 0 | 1 | 2;

    const sprite = getStormSpikePatchSprite(r, fadeBucket, stepFrame, pxSize);
    if (sprite) {
      blitArtCanvas(ctx, sprite, cx, cy, pxSize);
    }

    // Orbiting integer-snapped pixel frost sparks (<= 8 per patch, stepped at 2.5 Hz)
    const sparkCount = fadeBucket >= 2 ? 8 : 4;
    const stepTime = reducedMotion ? 0 : Math.floor(worldTime * 2.5) / 2.5;
    for (let i = 0; i < sparkCount; i++) {
      const a = stepTime * 1.8 + (i * Math.PI * 2) / sparkCount + seed * 0.4;
      const dist = r * (0.28 + 0.56 * (0.5 + 0.5 * Math.sin(stepTime * 2.4 + i * 1.7 + seed)));
      const sx = Math.round((cx + Math.cos(a) * dist) / pxSize) * pxSize;
      const sy = Math.round((cy + Math.sin(a) * dist) / pxSize) * pxSize;
      ctx.fillStyle =
        i % 3 === 0
          ? HAZARD_PAL.nearWhite
          : i % 2 === 0
          ? HAZARD_PAL.iceBlue
          : HAZARD_PAL.cyanBright;
      ctx.fillRect(sx, sy, pxSize, pxSize);
    }
  }

  ctx.restore();
}
