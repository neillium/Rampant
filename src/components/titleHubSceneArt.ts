import type { FactionId } from '../game/factions';

/**
 * Central configuration for the high-fidelity 960×540 Title Hub scene.
 * Purely visual — does not touch any gameplay, economy, or UI navigation logic.
 */
export const TITLE_HUB_SCENE_CONFIG = {
  /** Internal pixel-art buffer width (double the gameplay pixel density). */
  artWidth: 960,
  /** Internal pixel-art buffer height (16:9 widescreen). */
  artHeight: 540,
  /** Radians rotated per stepped ring animation tick (~4 fps). */
  ringsSpeed: 0.0034,
  /** Seconds between slow cold-static sweeps across the far dampening rings. */
  staticSweepPeriodSec: 27,
  /** Enables stepped pointer parallax on desktop (disabled on touch and reduced motion). */
  parallaxEnabled: true,
  /** Enables the decorative AURA transmission plate near the bottom of the screen. */
  transmissionsEnabled: true,
  /** Enables the once-per-session dithered pixel-static boot reveal. */
  bootEnabled: true,
  /** Enables drawing the selected class sprite (back view) facing the rings on the catwalk. */
  heroEnabled: true,
} as const;

/** Overscan margin in art px around baked static layers so parallax never exposes empty edges. */
export const LAYER_PAD = 12;
export const PADDED_W = TITLE_HUB_SCENE_CONFIG.artWidth + LAYER_PAD * 2;
export const PADDED_H = TITLE_HUB_SCENE_CONFIG.artHeight + LAYER_PAD * 2;

/**
 * Curated 41-color ramp palette (strictly zero red / #FF3B5C).
 * Organized in 4–6 step ramps per material for crisp pixel-art shading and rim lighting.
 */
export const PAL = {
  // Void navy (6)
  void0: '#04060D',
  void1: '#070B16',
  void2: '#0B1020', // also universal 1px foreground outline
  void3: '#10172A',
  void4: '#162038',
  void5: '#1F2C48',
  // Steel / gunmetal (6)
  steel0: '#1B2230',
  steel1: '#263042',
  steel2: '#354256',
  steel3: '#4A5970',
  steel4: '#697A91',
  steel5: '#8FA0B5',
  // Brass (5)
  brass0: '#3B2914',
  brass1: '#63451D',
  brass2: '#8F6729',
  brass3: '#C2953F',
  brass4: '#E8C46E',
  // Teal (5)
  teal0: '#0F3238',
  teal1: '#195860',
  teal2: '#248A91',
  teal3: '#48C4C4',
  teal4: '#A8F0EA',
  // Violet / magenta (5)
  violet0: '#241438',
  violet1: '#422063',
  violet2: '#703299',
  violet3: '#B248C9',
  violet4: '#E29EF0',
  // Indigo / cool blue (4)
  indigo0: '#1B264B',
  indigo1: '#2C437A',
  indigo2: '#4B70B8',
  indigo3: '#93B8F2',
  // Orange spark / salvage amber (5)
  amber0: '#4A200C',
  amber1: '#853B12',
  amber2: '#C46218',
  amber3: '#F0922C',
  amber4: '#FFD370',
  // Ivory / cold static (5)
  static0: '#2E3746',
  static1: '#556275',
  static2: '#8E9AA8',
  static3: '#C8C4B4',
  static4: '#ECE6D4',
} as const;

export const OUTLINE = PAL.void2;

export const RING_CENTER_X = TITLE_HUB_SCENE_CONFIG.artWidth / 2;
export const RING_CENTER_Y = 228;
export const CATWALK_TOP_Y = 398;
export const CATWALK_LIP_Y = 448;

/** Classic 8×8 Bayer ordered-dither threshold matrix normalized to 0..63/64. */
const BAYER_8X8: readonly (readonly number[])[] = [
  [0, 32, 8, 40, 2, 34, 10, 42],
  [48, 16, 56, 24, 50, 18, 58, 26],
  [12, 44, 4, 36, 14, 46, 6, 38],
  [60, 28, 52, 20, 62, 30, 54, 22],
  [3, 35, 11, 43, 1, 33, 9, 41],
  [51, 19, 59, 27, 49, 17, 57, 25],
  [15, 47, 7, 39, 13, 45, 5, 37],
  [63, 31, 55, 23, 61, 29, 53, 21],
];

export function bayer8(x: number, y: number): number {
  const bx = (x | 0) & 7;
  const by = (y | 0) & 7;
  return BAYER_8X8[by][bx] / 64;
}

export function createRng(seed: number): () => number {
  let s = (seed >>> 0) || 1;
  return () => {
    let t = (s = (s + 0x6d2b79f5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeOffscreen(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function get2d(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize 2D context');
  }
  ctx.imageSmoothingEnabled = false;
  return ctx;
}

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(x | 0, y | 0, w | 0, h | 0);
}

/** Crisp integer Bresenham line in art pixels. */
export function pixelLine(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  color: string,
  thickness = 1
): void {
  let ix0 = x0 | 0;
  let iy0 = y0 | 0;
  const ix1 = x1 | 0;
  const iy1 = y1 | 0;
  const dx = Math.abs(ix1 - ix0);
  const dy = Math.abs(iy1 - iy0);
  const sx = ix0 < ix1 ? 1 : -1;
  const sy = iy0 < iy1 ? 1 : -1;
  let err = dx - dy;
  ctx.fillStyle = color;
  const off = thickness > 1 ? -((thickness >> 1)) : 0;
  for (;;) {
    ctx.fillRect(ix0 + off, iy0 + off, thickness, thickness);
    if (ix0 === ix1 && iy0 === iy1) break;
    const e2 = err * 2;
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

/** Outlined, beveled steel panel box (1px #0B1020 outline on foreground objects). */
function beveledPanel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  highlight: string,
  shadow: string,
  outlined = true
): void {
  if (outlined) {
    px(ctx, x, y, w, h, OUTLINE);
    px(ctx, x + 1, y + 1, w - 2, h - 2, fill);
    px(ctx, x + 1, y + 1, w - 2, 1, highlight);
    px(ctx, x + 1, y + 1, 1, h - 2, highlight);
    px(ctx, x + 1, y + h - 2, w - 2, 1, shadow);
    px(ctx, x + w - 2, y + 1, 1, h - 2, shadow);
  } else {
    px(ctx, x, y, w, h, fill);
    px(ctx, x, y, w, 1, highlight);
    px(ctx, x, y + h - 1, w, 1, shadow);
  }
}

/** Quantizes a normalized intensity (0..1) into hard-stop Bayer-dithered bands. */
function bayerBand(x: number, y: number, intensity: number, steps: number): number {
  const clamped = Math.max(0, Math.min(0.9999, intensity));
  const scaled = clamped * steps;
  const base = Math.floor(scaled);
  const frac = scaled - base;
  return frac > bayer8(x, y) ? base + 1 : base;
}

const RGB_CACHE = new Map<string, readonly [number, number, number]>();

function parseHexRgb(hex: string): readonly [number, number, number] {
  const cached = RGB_CACHE.get(hex);
  if (cached) return cached;
  const clean = hex.charCodeAt(0) === 35 ? hex.slice(1) : hex;
  const r = parseInt(clean.slice(0, 2), 16) || 0;
  const g = parseInt(clean.slice(2, 4), 16) || 0;
  const b = parseInt(clean.slice(4, 6), 16) || 0;
  const out: readonly [number, number, number] = [r, g, b];
  RGB_CACHE.set(hex, out);
  return out;
}

function packU32(r: number, g: number, b: number, a = 255): number {
  return ((a & 255) << 24) | ((b & 255) << 16) | ((g & 255) << 8) | (r & 255);
}

function hexToU32(hex: string, a = 255): number {
  const [r, g, b] = parseHexRgb(hex);
  return packU32(r, g, b, a);
}

/** Alpha-blends a single RGB pixel onto a Uint32Array ImageData buffer (Porter-Duff source-over). */
function blendPixelU32(
  buf: Uint32Array,
  idx: number,
  sr: number,
  sg: number,
  sb: number,
  saNorm: number
): void {
  if (saNorm <= 0) return;
  const dst = buf[idx];
  const da = ((dst >>> 24) & 255) / 255;
  if (da === 0) {
    buf[idx] = packU32(sr, sg, sb, Math.round(saNorm * 255));
    return;
  }
  const outA = saNorm + da * (1 - saNorm);
  const invOutA = 1 / outA;
  const dr = dst & 255;
  const dg = (dst >>> 8) & 255;
  const db = (dst >>> 16) & 255;
  const nr = Math.round((sr * saNorm + dr * da * (1 - saNorm)) * invOutA);
  const ng = Math.round((sg * saNorm + dg * da * (1 - saNorm)) * invOutA);
  const nb = Math.round((sb * saNorm + db * da * (1 - saNorm)) * invOutA);
  buf[idx] = packU32(nr, ng, nb, Math.round(outA * 255));
}

function lineU32(
  buf: Uint32Array,
  w: number,
  h: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  col: number,
  thickness = 1
): void {
  let ix0 = x0 | 0;
  let iy0 = y0 | 0;
  const ix1 = x1 | 0;
  const iy1 = y1 | 0;
  const dx = Math.abs(ix1 - ix0);
  const dy = Math.abs(iy1 - iy0);
  const sx = ix0 < ix1 ? 1 : -1;
  const sy = iy0 < iy1 ? 1 : -1;
  let err = dx - dy;
  const off = thickness > 1 ? -(thickness >> 1) : 0;
  for (;;) {
    for (let ty = 0; ty < thickness; ty++) {
      const py = iy0 + off + ty;
      if (py < 0 || py >= h) continue;
      const row = py * w;
      for (let tx = 0; tx < thickness; tx++) {
        const pxX = ix0 + off + tx;
        if (pxX >= 0 && pxX < w) buf[row + pxX] = col;
      }
    }
    if (ix0 === ix1 && iy0 === iy1) break;
    const e2 = err * 2;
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

/** Draws a hard-edged Bayer-dithered volumetric light cone trapezoid using direct ImageData writes. */
function drawDitherCone(
  ctx: CanvasRenderingContext2D,
  topX: number,
  topY: number,
  topHalfW: number,
  botX: number,
  botY: number,
  botHalfW: number,
  color: string,
  maxAlpha: number,
  bands = 6,
  step = 1
): void {
  const yStart = Math.max(0, Math.floor(topY));
  const yEnd = Math.min(PADDED_H - 1, Math.ceil(botY));
  const maxHW = Math.max(topHalfW, botHalfW);
  const minCX = Math.min(topX, botX);
  const maxCX = Math.max(topX, botX);
  const xMin = Math.max(0, Math.floor(minCX - maxHW));
  const xMax = Math.min(PADDED_W - 1, Math.ceil(maxCX + maxHW));
  const rw = xMax - xMin + 1;
  const rh = yEnd - yStart + 1;
  if (rw <= 0 || rh <= 0) return;

  const img = ctx.getImageData(xMin, yStart, rw, rh);
  const buf = new Uint32Array(img.data.buffer);
  const [sr, sg, sb] = parseHexRgb(color);
  const h = Math.max(1, botY - topY);

  for (let y = yStart; y <= yEnd; y += step) {
    const t = (y - topY) / h;
    const cx = topX + (botX - topX) * t;
    const hw = topHalfW + (botHalfW - topHalfW) * t;
    const xs = Math.max(xMin, Math.floor(cx - hw));
    const xe = Math.min(xMax, Math.ceil(cx + hw));
    const vertFalloff = Math.pow(1 - t * 0.72, 1.15);
    const localY = y - yStart;

    for (let x = xs; x <= xe; x += step) {
      const edge = 1 - Math.abs(x - cx) / Math.max(1, hw);
      const b = bayerBand(x, y, edge * vertFalloff, bands);
      if (b <= 0) continue;
      if (b >= bands - 1 || ((x + y) & 1) === 0 || b / bands > bayer8(x + 3, y + 5)) {
        const bandAlpha = (b / bands) * maxAlpha;
        const localX = x - xMin;
        for (let sy = 0; sy < step && localY + sy < rh; sy++) {
          const row = (localY + sy) * rw;
          for (let sx = 0; sx < step && localX + sx < rw; sx++) {
            blendPixelU32(buf, row + localX + sx, sr, sg, sb, bandAlpha);
          }
        }
      }
    }
  }
  ctx.putImageData(img, xMin, yStart);
}

/** Draws a Bayer-dithered elliptical light pool directly onto a surface using ImageData. */
function drawDitherPool(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  color: string,
  alpha: number,
  bands = 5
): void {
  const x0 = Math.max(0, Math.floor(cx - rx));
  const x1 = Math.min(PADDED_W - 1, Math.ceil(cx + rx));
  const y0 = Math.max(0, Math.floor(cy - ry));
  const y1 = Math.min(PADDED_H - 1, Math.ceil(cy + ry));
  const rw = x1 - x0 + 1;
  const rh = y1 - y0 + 1;
  if (rw <= 0 || rh <= 0) return;

  const img = ctx.getImageData(x0, y0, rw, rh);
  const buf = new Uint32Array(img.data.buffer);
  const [sr, sg, sb] = parseHexRgb(color);
  const invRx = 1 / Math.max(1, rx);
  const invRy = 1 / Math.max(1, ry);

  for (let y = y0; y <= y1; y++) {
    const dy = (y - cy) * invRy;
    const dy2 = dy * dy;
    const row = (y - y0) * rw;
    for (let x = x0; x <= x1; x++) {
      const dx = (x - cx) * invRx;
      const d2 = dx * dx + dy2;
      if (d2 >= 1) continue;
      const band = bayerBand(x, y, 1 - Math.sqrt(d2), bands);
      if (band <= 0) continue;
      blendPixelU32(buf, row + (x - x0), sr, sg, sb, (band / bands) * alpha);
    }
  }
  ctx.putImageData(img, x0, y0);
}

/**
 * Layer 1A: Deep navy-black void backdrop with Bayer-dithered altitude bands
 * and faint distant stars/structural debris specks (no outlines).
 */
export function bakeVoidCanvas(): HTMLCanvasElement {
  const c = makeOffscreen(PADDED_W, PADDED_H);
  const ctx = get2d(c);
  const rng = createRng(13371);

  const cx = RING_CENTER_X + LAYER_PAD;
  const cy = RING_CENTER_Y + LAYER_PAD;
  const maxR = Math.hypot(PADDED_W * 0.62, PADDED_H * 0.8);
  const rampU32 = [
    hexToU32(PAL.void4),
    hexToU32(PAL.void3),
    hexToU32(PAL.void2),
    hexToU32(PAL.void1),
    hexToU32(PAL.void0),
  ];
  const void0U32 = rampU32[4];
  const indigo0U32 = hexToU32(PAL.indigo0);

  const img = ctx.createImageData(PADDED_W, PADDED_H);
  const buf = new Uint32Array(img.data.buffer);
  buf.fill(void0U32);

  // Ordered Bayer-dithered concentric depth bands radiating from the Biosphere-Engine aperture
  for (let y = 0; y < PADDED_H; y += 2) {
    const dy = y - cy;
    const dy2 = dy * dy;
    const altBias = Math.max(0, (y - PADDED_H * 0.45) / (PADDED_H * 0.55)) * 0.16;
    const row0 = y * PADDED_W;
    const row1 = y + 1 < PADDED_H ? (y + 1) * PADDED_W : -1;
    const by = y >> 1;

    for (let x = 0; x < PADDED_W; x += 2) {
      const dx = (x - cx) * 0.86;
      const dist = Math.sqrt(dx * dx + dy2) / maxR;
      const val = Math.max(0, Math.min(0.99, dist + altBias));
      const idx = bayerBand(x >> 1, by, val, rampU32.length - 1);
      const col = rampU32[Math.min(rampU32.length - 1, idx)];
      if (col !== void0U32) {
        buf[row0 + x] = col;
        if (x + 1 < PADDED_W) buf[row0 + x + 1] = col;
        if (row1 >= 0) {
          buf[row1 + x] = col;
          if (x + 1 < PADDED_W) buf[row1 + x + 1] = col;
        }
      }
    }
  }

  // Faint lower horizon mist band (hard-stop dithered indigo/navy, NO blur)
  const mistEnd = Math.min(PADDED_H, CATWALK_TOP_Y + LAYER_PAD + 20);
  for (let y = 300; y < mistEnd; y++) {
    const t = Math.sin(((y - 300) / 130) * Math.PI);
    if (t <= 0) continue;
    const thresh = t * 0.24;
    const row = y * PADDED_W;
    for (let x = 0; x < PADDED_W; x += 2) {
      if (bayer8(x >> 1, y) < thresh) {
        buf[row + x] = indigo0U32;
        if (x + 1 < PADDED_W) buf[row + x + 1] = indigo0U32;
      }
    }
  }

  ctx.putImageData(img, 0, 0);

  // Distant star / debris specks (dim cool ivory, indigo, muted steel)
  const starColors = [PAL.steel3, PAL.steel4, PAL.indigo3, PAL.static3];
  for (let i = 0; i < 190; i++) {
    const sx = Math.floor(rng() * PADDED_W);
    const sy = Math.floor(rng() * (PADDED_H * 0.72));
    const col = starColors[Math.floor(rng() * starColors.length)];
    const size = rng() < 0.08 ? 2 : 1;
    px(ctx, sx, sy, size, size, col);
    if (size === 2 && rng() < 0.35) {
      ctx.globalAlpha = 0.35;
      px(ctx, sx - 1, sy, 1, 1, col);
      px(ctx, sx + 2, sy, 1, 1, col);
      px(ctx, sx, sy - 1, 1, 1, col);
      px(ctx, sx, sy + 2, 1, 1, col);
      ctx.globalAlpha = 1;
    }
  }

  return c;
}

interface RingDef {
  radius: number;
  width: number;
  dir: 1 | -1;
  speedMul: number;
  segments: number;
  ribs: number;
  windowDensity: number;
  baseColor: string;
  litColor: string;
  shadeColor: string;
  beaconColor: string;
  ventEvery: number;
}

const SEVEN_RINGS: readonly RingDef[] = [
  { radius: 522, width: 22, dir: -1, speedMul: 0.45, segments: 32, ribs: 20, windowDensity: 0.34, baseColor: PAL.void4, litColor: PAL.steel1, shadeColor: PAL.void2, beaconColor: PAL.amber2, ventEvery: 5 },
  { radius: 446, width: 20, dir: 1, speedMul: 0.58, segments: 28, ribs: 16, windowDensity: 0.42, baseColor: PAL.void5, litColor: PAL.steel2, shadeColor: PAL.void2, beaconColor: PAL.indigo2, ventEvery: 4 },
  { radius: 376, width: 18, dir: -1, speedMul: 0.72, segments: 24, ribs: 16, windowDensity: 0.46, baseColor: PAL.void5, litColor: PAL.steel2, shadeColor: PAL.void3, beaconColor: PAL.teal2, ventEvery: 4 },
  { radius: 312, width: 16, dir: 1, speedMul: 0.88, segments: 22, ribs: 14, windowDensity: 0.52, baseColor: PAL.steel1, litColor: PAL.steel3, shadeColor: PAL.void3, beaconColor: PAL.amber3, ventEvery: 3 },
  { radius: 252, width: 15, dir: -1, speedMul: 1.05, segments: 18, ribs: 12, windowDensity: 0.54, baseColor: PAL.steel1, litColor: PAL.steel3, shadeColor: PAL.void3, beaconColor: PAL.indigo3, ventEvery: 3 },
  { radius: 198, width: 13, dir: 1, speedMul: 1.25, segments: 16, ribs: 10, windowDensity: 0.58, baseColor: PAL.steel2, litColor: PAL.steel4, shadeColor: PAL.void4, beaconColor: PAL.teal3, ventEvery: 3 },
  { radius: 148, width: 12, dir: -1, speedMul: 1.5, segments: 12, ribs: 8, windowDensity: 0.62, baseColor: PAL.steel2, litColor: PAL.steel4, shadeColor: PAL.steel0, beaconColor: PAL.violet3, ventEvery: 2 },
];

let cachedRingsImgData: ImageData | null = null;
let cachedRingsBaseBuf: Uint32Array | null = null;

function getRingsBaseBuffer(ctx: CanvasRenderingContext2D): Uint32Array {
  if (!cachedRingsImgData || !cachedRingsBaseBuf) {
    cachedRingsImgData = ctx.createImageData(PADDED_W, PADDED_H);
    const base = new Uint32Array(PADDED_W * PADDED_H);
    const cx = RING_CENTER_X + LAYER_PAD;
    const cy = RING_CENTER_Y + LAYER_PAD;

    // Pre-bake faint central aperture core dithered pools once
    const paintPool = (rx: number, ry: number, color: string, alpha: number, bands: number) => {
      const [sr, sg, sb] = parseHexRgb(color);
      const x0 = Math.max(0, Math.floor(cx - rx));
      const x1 = Math.min(PADDED_W - 1, Math.ceil(cx + rx));
      const y0 = Math.max(0, Math.floor(cy - ry));
      const y1 = Math.min(PADDED_H - 1, Math.ceil(cy + ry));
      for (let y = y0; y <= y1; y++) {
        const dy = (y - cy) / ry;
        const row = y * PADDED_W;
        for (let x = x0; x <= x1; x++) {
          const dx = (x - cx) / rx;
          const d2 = dx * dx + dy * dy;
          if (d2 >= 1) continue;
          const band = bayerBand(x, y, 1 - Math.sqrt(d2), bands);
          if (band > 0) {
            blendPixelU32(base, row + x, sr, sg, sb, (band / bands) * alpha);
          }
        }
      }
    };
    paintPool(134, 134, PAL.indigo1, 0.24, 5);
    paintPool(78, 78, PAL.teal1, 0.16, 4);
    cachedRingsBaseBuf = base;
  }
  return cachedRingsBaseBuf;
}

/**
 * Draws the Seven Dampening Rings of the Biosphere-Engine at the given stepped elapsed angle.
 * Uses a single reused Uint32Array ImageData buffer (~50x faster than fillRect loops).
 */
export function renderDampeningRings(canvas: HTMLCanvasElement, anglePhase: number): void {
  const ctx = get2d(canvas);
  const baseBuf = getRingsBaseBuffer(ctx);
  const img = cachedRingsImgData!;
  const buf = new Uint32Array(img.data.buffer);
  buf.set(baseBuf);

  const cx = RING_CENTER_X + LAYER_PAD;
  const cy = RING_CENTER_Y + LAYER_PAD;

  const void1U32 = hexToU32(PAL.void1);
  const void3U32 = hexToU32(PAL.void3);
  const steel0U32 = hexToU32(PAL.steel0);
  const steel1U32 = hexToU32(PAL.steel1);
  const winColorsU32 = [
    hexToU32(PAL.indigo3),
    hexToU32(PAL.teal3),
    hexToU32(PAL.violet3),
    hexToU32(PAL.amber3),
  ];

  // Subtle concentric core reticle ticks inside inner ring
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2 + anglePhase * 0.6;
    const rx = Math.round(cx + Math.cos(a) * 114);
    const ry = Math.round(cy + Math.sin(a) * 114);
    const sz = i % 4 === 0 ? 3 : 1;
    for (let dy = 0; dy < sz; dy++) {
      const yy = ry + dy;
      if (yy < 0 || yy >= PADDED_H) continue;
      for (let dx = 0; dx < sz; dx++) {
        const xx = rx + dx;
        if (xx >= 0 && xx < PADDED_W) buf[yy * PADDED_W + xx] = steel1U32;
      }
    }
  }

  for (let ri = 0; ri < SEVEN_RINGS.length; ri++) {
    const def = SEVEN_RINGS[ri];
    const rMid = def.radius;
    const rIn = rMid - def.width * 0.5;
    const rOut = rMid + def.width * 0.5;
    const rot = anglePhase * def.dir * def.speedMul + ri * 0.42;

    const baseCol = hexToU32(def.baseColor);
    const litCol = hexToU32(def.litColor);
    const shadeCol = hexToU32(def.shadeColor);
    const beaconCol = hexToU32(def.beaconColor);

    // 1. Cross-ring radial ribs connecting toward the next inner ring
    if (ri < SEVEN_RINGS.length - 1) {
      const innerR = SEVEN_RINGS[ri + 1].radius + SEVEN_RINGS[ri + 1].width * 0.45;
      for (let k = 0; k < def.ribs; k++) {
        const a = rot + (k / def.ribs) * Math.PI * 2;
        const cosA = Math.cos(a);
        const sinA = Math.sin(a);
        const x0 = cx + cosA * innerR;
        const y0 = cy + sinA * innerR;
        const x1 = cx + cosA * (rIn + 2);
        const y1 = cy + sinA * (rIn + 2);
        if (
          (x0 < -20 && x1 < -20) ||
          (x0 > PADDED_W + 20 && x1 > PADDED_W + 20) ||
          (y0 < -20 && y1 < -20) ||
          (y0 > PADDED_H + 20 && y1 > PADDED_H + 20)
        ) {
          continue;
        }
        lineU32(buf, PADDED_W, PADDED_H, x0, y0, x1, y1, void3U32, k % 2 === 0 ? 3 : 2);
        lineU32(buf, PADDED_W, PADDED_H, x0, y0, x1, y1, baseCol, 1);
        if (k % 3 === 0) {
          const mx = Math.round((x0 + x1) * 0.5);
          const my = Math.round((y0 + y1) * 0.5);
          for (let dy = -2; dy < 2; dy++) {
            const yy = my + dy;
            if (yy < 0 || yy >= PADDED_H) continue;
            for (let dx = -2; dx < 2; dx++) {
              const xx = mx + dx;
              if (xx >= 0 && xx < PADDED_W) {
                buf[yy * PADDED_W + xx] = dx >= -1 && dx <= 0 && dy >= -1 && dy <= 0 ? beaconCol : steel1U32;
              }
            }
          }
        }
      }
    }

    // 2. Stepped circular hull plating body (direct Uint32Array writes)
    const circum = 2 * Math.PI * rMid;
    const steps = Math.ceil(circum * 1.12);
    const segStep = (Math.PI * 2) / def.segments;
    const halfW = def.width * 0.5;
    const invTwoPi = 1 / (Math.PI * 2);

    for (let s = 0; s < steps; s++) {
      const a = (s / steps) * Math.PI * 2;
      const cosA = Math.cos(a);
      const sinA = Math.sin(a);

      const tx = cx + cosA * rMid;
      const ty = cy + sinA * rMid;
      if (tx < -def.width || tx > PADDED_W + def.width || ty < -def.width || ty > PADDED_H + def.width) {
        continue;
      }

      let relA = (a - rot) * invTwoPi;
      relA -= Math.floor(relA);
      const segF = relA * def.segments;
      const segIdx = segF | 0;
      const segFrac = segF - segIdx;
      const isSeam = segFrac < 0.032;
      const isVent = segIdx % def.ventEvery === 0 && segFrac > 0.25 && segFrac < 0.72;
      const isNotch = segIdx % 5 === 2 && segFrac > 0.82 && segFrac < 0.94;
      const litFactor = -sinA * 0.35 + (sinA > 0 ? 0.25 : 0) + 0.5;
      const innerRimCol = litFactor > 0.48 ? litCol : baseCol;

      for (let rr = -halfW; rr <= halfW; rr += 1) {
        if (isNotch && rr > def.width * 0.2) continue;
        const pxX = Math.round(cx + cosA * (rMid + rr));
        if (pxX < 0 || pxX >= PADDED_W) continue;
        const pxY = Math.round(cy + sinA * (rMid + rr));
        if (pxY < 0 || pxY >= PADDED_H) continue;

        let col = baseCol;
        if (isSeam) {
          col = void1U32;
        } else if (rr <= -halfW + 1.5) {
          col = innerRimCol;
        } else if (rr >= halfW - 1.5) {
          col = shadeCol;
        } else if (isVent && Math.abs(rr) < def.width * 0.26) {
          col = ((Math.round(rr) + segIdx) & 1) === 0 ? void1U32 : steel0U32;
        } else if (rr < -1 && bayer8(pxX, pxY) < 0.42) {
          col = litCol;
        } else if (rr > 2 && bayer8(pxX, pxY) < 0.45) {
          col = shadeCol;
        }

        buf[pxY * PADDED_W + pxX] = col;
      }
    }

    // 3. Tiny window clusters & periodic beacon pips (strictly no red!)
    for (let seg = 0; seg < def.segments; seg++) {
      const aBase = rot + seg * segStep;
      const hash = Math.sin(seg * 19.37 + ri * 47.11) * 43758.5453;
      const frac = hash - Math.floor(hash);

      if (frac < def.windowDensity) {
        const winCount = 2 + (seg % 3);
        const winCol =
          seg % 7 === 0
            ? winColorsU32[3]
            : seg % 5 === 0
            ? winColorsU32[2]
            : seg % 3 === 0
            ? winColorsU32[1]
            : winColorsU32[0];
        for (let w = 0; w < winCount; w++) {
          const wa = aBase + segStep * (0.2 + w * 0.14);
          const wx = Math.round(cx + Math.cos(wa) * (rMid - 1));
          const wy = Math.round(cy + Math.sin(wa) * (rMid - 1));
          if (wx >= 1 && wx < PADDED_W - 2 && wy >= 1 && wy < PADDED_H - 2) {
            const idx = wy * PADDED_W + wx;
            buf[idx] = winCol;
            buf[idx + 1] = winCol;
          }
        }
      }

      if (seg % 4 === 1) {
        const ba = aBase + segStep * 0.5;
        const bx = Math.round(cx + Math.cos(ba) * (rOut + 1));
        const by = Math.round(cy + Math.sin(ba) * (rOut + 1));
        if (bx >= 1 && bx < PADDED_W - 2 && by >= 1 && by < PADDED_H - 2) {
          const idx0 = by * PADDED_W + bx;
          const idx1 = idx0 + PADDED_W;
          buf[idx0] = beaconCol;
          buf[idx0 + 1] = beaconCol;
          buf[idx1] = beaconCol;
          buf[idx1 + 1] = beaconCol;
        }
      }
    }
  }

  ctx.putImageData(img, 0, 0);
}

/**
 * Layer 2: Mid-distance structural silhouettes — dead rafters, cross-braced girders,
 * pipe bundles with flange joints, gantries, and distant cool/amber/violet lights.
 * Uses 3-tone shading and directional rim light without black foreground outlines.
 */
export function bakeMidStructureCanvas(factionId: FactionId): HTMLCanvasElement {
  const c = makeOffscreen(PADDED_W, PADDED_H);
  const ctx = get2d(c);
  const ox = LAYER_PAD;
  const oy = LAYER_PAD;

  const rimLeft = factionId === 'vanguard' ? PAL.teal2 : PAL.steel3;
  const rimRight =
    factionId === 'brokers' ? PAL.violet2 : factionId === 'wardens' ? PAL.amber2 : PAL.steel3;

  // Vertical support mega-columns left and right (3-tone void-tinted steel)
  const drawMegaColumn = (x: number, w: number, topY: number, botY: number, rimColor: string, rimSide: 'left' | 'right') => {
    px(ctx, x, topY, w, botY - topY, PAL.void3);
    px(ctx, x + (rimSide === 'right' ? w - 3 : 2), topY, w - 4, botY - topY, PAL.void4);
    px(ctx, x + (rimSide === 'right' ? w - 2 : 0), topY, 2, botY - topY, rimColor);
    // Horizontal brace plates & rivets
    for (let y = topY + 24; y < botY - 12; y += 34) {
      px(ctx, x - 2, y, w + 4, 6, PAL.void4);
      px(ctx, x - 2, y, w + 4, 1, PAL.steel1);
      px(ctx, x - 2, y + 5, w + 4, 1, PAL.void2);
      px(ctx, x + 2, y + 2, 1, 1, PAL.steel2);
      px(ctx, x + w - 3, y + 2, 1, 1, PAL.steel2);
    }
    // Cross-bracing inside column
    for (let y = topY + 30; y < botY - 40; y += 34) {
      pixelLine(ctx, x + 2, y, x + w - 3, y + 28, PAL.void2, 1);
      pixelLine(ctx, x + w - 3, y, x + 2, y + 28, PAL.void2, 1);
    }
  };

  drawMegaColumn(ox + 34, 24, oy + 0, oy + CATWALK_TOP_Y + 20, rimLeft, 'right');
  drawMegaColumn(ox + 188, 16, oy + 76, oy + CATWALK_TOP_Y + 20, rimLeft, 'right');
  drawMegaColumn(ox + 738, 18, oy + 58, oy + CATWALK_TOP_Y + 20, rimRight, 'left');
  drawMegaColumn(ox + 894, 26, oy + 0, oy + CATWALK_TOP_Y + 20, rimRight, 'left');

  // Sweeping upper diagonal dead rafters framing the rings
  const drawTrussBeam = (x0: number, y0: number, x1: number, y1: number, depth: number, rimCol: string) => {
    pixelLine(ctx, x0, y0, x1, y1, PAL.void3, 4);
    pixelLine(ctx, x0, y0 + depth, x1, y1 + depth, PAL.void3, 3);
    pixelLine(ctx, x0, y0 + depth + 1, x1, y1 + depth + 1, rimCol, 1);
    const steps = 10;
    for (let i = 0; i < steps; i++) {
      const t0 = i / steps;
      const t1 = (i + 1) / steps;
      const ax = x0 + (x1 - x0) * t0;
      const ay = y0 + (y1 - y0) * t0;
      const bx = x0 + (x1 - x0) * t1;
      const by = y0 + (y1 - y0) * t1;
      if (i % 2 === 0) {
        pixelLine(ctx, ax, ay, bx, by + depth, PAL.void4, 1);
      } else {
        pixelLine(ctx, ax, ay + depth, bx, by, PAL.void4, 1);
      }
    }
  };

  drawTrussBeam(ox - 10, oy + 96, ox + 296, oy - 8, 16, PAL.steel1);
  drawTrussBeam(ox + 970, oy + 108, ox + 662, oy - 8, 16, PAL.steel1);

  // Horizontal mid-distance gantry walkway spanning behind the hub
  const gy = oy + 286;
  px(ctx, ox + 58, gy, 150, 7, PAL.void3);
  px(ctx, ox + 58, gy, 150, 2, PAL.void5);
  px(ctx, ox + 58, gy + 6, 150, 1, PAL.steel1);
  for (let gx = ox + 64; gx < ox + 204; gx += 18) {
    px(ctx, gx, gy - 14, 1, 14, PAL.void4);
    pixelLine(ctx, gx, gy + 7, gx + 14, gy + 24, PAL.void3, 1);
  }
  px(ctx, ox + 58, gy - 14, 150, 1, PAL.void5);
  px(ctx, ox + 58, gy - 7, 150, 1, PAL.void4);

  const gy2 = oy + 262;
  px(ctx, ox + 738, gy2, 164, 7, PAL.void3);
  px(ctx, ox + 738, gy2, 164, 2, PAL.void5);
  px(ctx, ox + 738, gy2 + 6, 164, 1, PAL.steel1);
  for (let gx = ox + 746; gx < ox + 898; gx += 20) {
    px(ctx, gx, gy2 - 14, 1, 14, PAL.void4);
  }
  px(ctx, ox + 738, gy2 - 14, 164, 1, PAL.void5);

  // Pipe bundles descending on left and right sides with flange joints
  const drawPipeBundle = (x: number, topY: number, botY: number, pipes: number, highlight: string) => {
    for (let i = 0; i < pipes; i++) {
      const pxX = x + i * 7;
      px(ctx, pxX, topY, 5, botY - topY, PAL.void3);
      px(ctx, pxX + 1, topY, 2, botY - topY, PAL.steel0);
      px(ctx, pxX + (i === 0 ? 1 : 3), topY, 1, botY - topY, highlight);
      // Flange joints
      for (let fy = topY + 38; fy < botY - 12; fy += 54 + (i % 2) * 16) {
        px(ctx, pxX - 1, fy, 7, 3, PAL.void5);
        px(ctx, pxX - 1, fy, 7, 1, PAL.steel1);
      }
    }
  };

  drawPipeBundle(ox + 92, oy + 0, oy + CATWALK_TOP_Y + 4, 4, PAL.steel2);
  drawPipeBundle(ox + 826, oy + 0, oy + CATWALK_TOP_Y + 4, 3, PAL.steel2);

  // Overhead horizontal conduit pipe crossing behind rings lower third
  const py = oy + 322;
  px(ctx, ox + 58, py, 144, 6, PAL.void4);
  px(ctx, ox + 58, py + 1, 144, 2, PAL.steel1);
  px(ctx, ox + 58, py + 5, 144, 1, PAL.void2);
  px(ctx, ox + 738, py - 8, 174, 6, PAL.void4);
  px(ctx, ox + 738, py - 7, 174, 2, PAL.steel1);
  px(ctx, ox + 738, py - 3, 174, 1, PAL.void2);

  // Distant atmospheric work lights (amber, cool blue, violet — strictly zero red!)
  const distantLights: ReadonlyArray<[number, number, string]> = [
    [ox + 68, oy + 271, PAL.amber3],
    [ox + 150, oy + 271, PAL.teal3],
    [ox + 196, oy + 114, PAL.amber2],
    [ox + 746, oy + 247, PAL.violet3],
    [ox + 812, oy + 247, PAL.indigo3],
    [ox + 894, oy + 148, PAL.violet2],
    [ox + 44, oy + 162, PAL.indigo3],
    [ox + 908, oy + 286, PAL.amber2],
  ];
  for (const [lx, ly, col] of distantLights) {
    drawDitherPool(ctx, lx, ly, 10, 8, col, 0.22, 4);
    px(ctx, lx - 1, ly - 1, 3, 2, col);
    px(ctx, lx, ly - 1, 1, 1, PAL.static4);
  }

  return c;
}

/**
 * Layer 3: The Blind Spot Hub — lower third catwalk deck with steel grating, railings,
 * supports, cable runs, wear/scorch marks, the harmonic-tether line, ALL THREE faction
 * clusters, faction-scaled Bayer volumetric light shafts & pools, and center-column veil.
 */
export function bakeHubCanvas(factionId: FactionId): HTMLCanvasElement {
  const c = makeOffscreen(PADDED_W, PADDED_H);
  const ctx = get2d(c);
  const ox = LAYER_PAD;
  const oy = LAYER_PAD;
  const rng = createRng(99107);

  const isVanguard = factionId === 'vanguard';
  const isWardens = factionId === 'wardens';
  const isBrokers = factionId === 'brokers';

  // ---- 3A. Volumetric Bayer-dithered light shafts BEHIND the catwalk railings & props ----
  // LEFT: Menders (teal & brass)
  drawDitherCone(
    ctx,
    ox + 168,
    oy + 12,
    isVanguard ? 42 : 24,
    ox + 178,
    oy + CATWALK_TOP_Y + 4,
    isVanguard ? 132 : 84,
    PAL.teal3,
    isVanguard ? 0.26 : 0.1,
    6,
    2
  );
  if (isVanguard) {
    drawDitherCone(ctx, ox + 170, oy + 18, 22, ox + 176, oy + CATWALK_TOP_Y + 4, 78, PAL.brass4, 0.16, 5, 2);
  }

  // CENTER-RIGHT: Harvest (warm amber / orange work-lamp)
  drawDitherCone(
    ctx,
    ox + 686,
    oy + 276,
    isWardens ? 14 : 9,
    ox + 676,
    oy + CATWALK_TOP_Y + 6,
    isWardens ? 114 : 74,
    PAL.amber3,
    isWardens ? 0.28 : 0.11,
    6,
    2
  );

  // RIGHT: Chorus-Bound (cold magenta / indigo spire wash)
  drawDitherCone(
    ctx,
    ox + 848,
    oy + 76,
    isBrokers ? 30 : 18,
    ox + 838,
    oy + CATWALK_TOP_Y + 6,
    isBrokers ? 124 : 78,
    PAL.violet3,
    isBrokers ? 0.27 : 0.1,
    6,
    2
  );
  if (isBrokers) {
    drawDitherCone(ctx, ox + 848, oy + 92, 16, ox + 840, oy + CATWALK_TOP_Y + 4, 68, PAL.indigo3, 0.16, 5, 2);
  }

  // ---- 3B. Back safety railing along the catwalk edge (varied/broken silhouettes) ----
  const railTopY = oy + CATWALK_TOP_Y - 30;
  const railMidY = oy + CATWALK_TOP_Y - 15;
  const drawRailRun = (xStart: number, xEnd: number, brokenAt?: number) => {
    px(ctx, xStart, railTopY, xEnd - xStart, 3, OUTLINE);
    px(ctx, xStart, railTopY + 1, xEnd - xStart, 1, PAL.steel3);
    px(ctx, xStart, railMidY, xEnd - xStart, 3, OUTLINE);
    px(ctx, xStart, railMidY + 1, xEnd - xStart, 1, PAL.steel2);
    for (let x = xStart; x <= xEnd; x += 38) {
      if (brokenAt && Math.abs(x - brokenAt) < 10) continue;
      beveledPanel(ctx, x, railTopY - 2, 5, 33, PAL.steel2, PAL.steel4, PAL.steel0, true);
      // Mounting flange bolts
      px(ctx, x - 1, oy + CATWALK_TOP_Y - 2, 7, 3, OUTLINE);
      px(ctx, x, oy + CATWALK_TOP_Y - 1, 5, 1, PAL.steel3);
    }
  };
  drawRailRun(ox + 0, ox + 590);
  // Intentional gap / bent bar near Harvest salvage bay
  drawRailRun(ox + 642, ox + PADDED_W, ox + 716);
  // Bent rail stub near salvage
  pixelLine(ctx, ox + 592, railTopY + 2, ox + 610, railTopY + 14, OUTLINE, 3);
  pixelLine(ctx, ox + 592, railTopY + 2, ox + 610, railTopY + 14, PAL.steel2, 1);

  // ---- 3C. Under-deck structural void, support girders & braided cables ----
  const deckTop = oy + CATWALK_TOP_Y;
  const lipY = oy + CATWALK_LIP_Y;
  px(ctx, 0, lipY, PADDED_W, PADDED_H - lipY, PAL.void1);

  // Heavy under-deck diagonal steel supports
  for (let gx = ox + 46; gx < PADDED_W; gx += 164) {
    // Vertical pier
    beveledPanel(ctx, gx, lipY + 10, 26, PADDED_H - lipY - 10, PAL.steel0, PAL.steel2, PAL.void0, true);
    // Diagonal braces left & right
    pixelLine(ctx, gx + 1, lipY + 56, gx - 58, lipY + 10, OUTLINE, 7);
    pixelLine(ctx, gx + 1, lipY + 56, gx - 58, lipY + 10, PAL.steel1, 3);
    pixelLine(ctx, gx + 1, lipY + 55, gx - 58, lipY + 9, PAL.steel2, 1);

    pixelLine(ctx, gx + 25, lipY + 56, gx + 84, lipY + 10, OUTLINE, 7);
    pixelLine(ctx, gx + 25, lipY + 56, gx + 84, lipY + 10, PAL.steel1, 3);
    pixelLine(ctx, gx + 25, lipY + 55, gx + 84, lipY + 9, PAL.steel2, 1);

    // Cross rivets on pier
    for (let ry = lipY + 24; ry < PADDED_H - 8; ry += 22) {
      px(ctx, gx + 4, ry, 2, 2, PAL.steel3);
      px(ctx, gx + 20, ry, 2, 2, PAL.steel3);
    }
  }

  // Horizontal under-deck pipe runs
  for (let p = 0; p < 3; p++) {
    const py = lipY + 34 + p * 14;
    px(ctx, 0, py, PADDED_W, 8, OUTLINE);
    px(ctx, 0, py + 1, PADDED_W, 6, p === 1 ? PAL.brass0 : PAL.steel0);
    px(ctx, 0, py + 2, PADDED_W, 2, p === 1 ? PAL.brass2 : PAL.steel2);
    for (let fx = 28 + p * 23; fx < PADDED_W; fx += 92) {
      beveledPanel(ctx, fx, py - 1, 7, 10, p === 1 ? PAL.brass1 : PAL.steel1, PAL.steel3, PAL.void1, true);
    }
  }

  // Deep under-catwalk cable braiding
  for (let k = 0; k < 5; k++) {
    const startX = ox + 30 + k * 210;
    const span = 155 + (k % 2) * 35;
    const sag = 18 + (k % 3) * 8;
    for (let i = 0; i <= span; i++) {
      const t = i / span;
      const cy = lipY + 14 + Math.sin(t * Math.PI) * sag;
      const x = startX + i;
      if (x >= PADDED_W) break;
      px(ctx, x, cy, 1, 2, OUTLINE);
      px(ctx, x, cy, 1, 1, (i & 3) < 2 ? PAL.steel2 : PAL.steel1);
    }
  }

  // ---- 3D. Catwalk deck top surface with slotted steel grating, seams, rivets & scorch marks ----
  px(ctx, 0, deckTop - 1, PADDED_W, 1, OUTLINE);
  px(ctx, 0, deckTop, PADDED_W, lipY - deckTop, PAL.steel1);
  // Crisp deck front rim highlight
  px(ctx, 0, deckTop, PADDED_W, 2, PAL.steel4);
  px(ctx, 0, deckTop + 2, PADDED_W, 1, PAL.steel3);

  // Grating pattern + panel seams + bolts
  for (let x = 0; x < PADDED_W; x++) {
    const mod = x % 64;
    if (mod === 0 || mod === 1) {
      px(ctx, x, deckTop + 3, 1, lipY - deckTop - 4, PAL.void1);
      continue;
    }
    if (mod === 2) {
      px(ctx, x, deckTop + 3, 1, lipY - deckTop - 4, PAL.steel3);
      continue;
    }
    // Slotted grate perforations across deck top
    for (let y = deckTop + 4; y < lipY - 2; y += 3) {
      if ((x + y) % 4 < 2) {
        px(ctx, x, y, 2, 2, PAL.void2);
      } else {
        px(ctx, x, y, 2, 1, PAL.steel2);
      }
    }
    // Panel corner rivets
    if (mod === 5 || mod === 60) {
      px(ctx, x, deckTop + 4, 2, 1, PAL.steel5);
      px(ctx, x, lipY - 4, 2, 1, PAL.steel5);
    }
  }

  // Subtle wear & scorch patches on the steel deck
  for (let i = 0; i < 18; i++) {
    const sx = Math.floor(rng() * (PADDED_W - 24));
    const sw = 8 + Math.floor(rng() * 18);
    drawDitherPool(ctx, sx + sw * 0.5, deckTop + 7, sw * 0.6, 5, PAL.void1, 0.35, 3);
  }

  // Front fascia girder lip along the ledge (1px outline + bevel + rivets)
  beveledPanel(ctx, 0, lipY, PADDED_W, 14, PAL.steel1, PAL.steel3, PAL.void1, false);
  px(ctx, 0, lipY, PADDED_W, 1, OUTLINE);
  px(ctx, 0, lipY + 13, PADDED_W, 1, OUTLINE);
  for (let x = 8; x < PADDED_W; x += 28) {
    px(ctx, x, lipY + 3, 2, 2, PAL.steel4);
    px(ctx, x, lipY + 9, 2, 2, PAL.steel0);
    // Seam line
    if (x % 112 === 8) {
      px(ctx, x - 5, lipY + 1, 1, 12, PAL.void1);
      px(ctx, x - 4, lipY + 1, 1, 12, PAL.steel2);
    }
  }

  // Subtle foreground harmonic-tether rail line along the catwalk front rim
  const tetherCol = isVanguard ? PAL.teal3 : isWardens ? PAL.amber3 : PAL.violet3;
  px(ctx, 0, lipY + 6, PADDED_W, 2, PAL.void2);
  for (let x = 0; x < PADDED_W; x += 6) {
    px(ctx, x, lipY + 6, 4, 2, tetherCol);
  }

  // ---- 3E. Faction-colored Bayer dithered LIGHT POOLS on the catwalk deck ----
  drawDitherPool(
    ctx,
    ox + 172,
    deckTop + 7,
    isVanguard ? 148 : 88,
    10,
    PAL.teal3,
    isVanguard ? 0.5 : 0.16,
    5
  );
  if (isVanguard) {
    drawDitherPool(ctx, ox + 172, deckTop + 6, 86, 6, PAL.brass4, 0.28, 4);
  }

  drawDitherPool(
    ctx,
    ox + 676,
    deckTop + 7,
    isWardens ? 128 : 74,
    10,
    PAL.amber3,
    isWardens ? 0.52 : 0.18,
    5
  );

  drawDitherPool(
    ctx,
    ox + 840,
    deckTop + 7,
    isBrokers ? 132 : 76,
    10,
    PAL.violet3,
    isBrokers ? 0.52 : 0.18,
    5
  );

  // ---- 3F. LEFT CLUSTER: Menders (Warm brass crystals in cradles) ----
  const drawBrassCrystalCradle = (cx: number, baseY: number, tall: number, bright: boolean) => {
    const cMain = bright ? PAL.teal3 : PAL.teal1;
    const cHi = bright ? PAL.teal4 : PAL.teal2;
    const cDark = bright ? PAL.teal1 : PAL.teal0;
    const bHi = bright ? PAL.brass4 : PAL.brass2;
    const bMid = bright ? PAL.brass3 : PAL.brass1;
    const bDark = PAL.brass0;

    // Contact shadow
    drawDitherPool(ctx, cx, baseY + 1, 16, 4, PAL.void0, 0.55, 3);

    // Crystal body (faceted diamond spire with 1px outline)
    const halfW = 7;
    const topY = baseY - 12 - tall;
    for (let y = topY; y <= baseY - 12; y++) {
      const t = (y - topY) / Math.max(1, tall);
      const w = Math.max(1, Math.round(Math.sin(t * Math.PI * 0.85) * halfW));
      px(ctx, cx - w - 1, y, w * 2 + 2, 1, OUTLINE);
      for (let dx = -w; dx < w; dx++) {
        let col: string = cMain;
        if (dx < -w * 0.25) col = cHi;
        else if (dx > w * 0.3) col = cDark;
        px(ctx, cx + dx, y, 1, 1, col);
      }
    }
    // Apex specular pixel
    if (bright) {
      px(ctx, cx - 1, topY + 2, 2, 4, PAL.static4);
    }

    // Brass pedestal base
    beveledPanel(ctx, cx - 12, baseY - 10, 24, 10, bMid, bHi, bDark, true);
    px(ctx, cx - 9, baseY - 12, 18, 3, OUTLINE);
    px(ctx, cx - 8, baseY - 11, 16, 1, bHi);

    // Side cradle prongs
    beveledPanel(ctx, cx - 12, baseY - 26, 4, 16, bMid, bHi, bDark, true);
    beveledPanel(ctx, cx + 8, baseY - 26, 4, 16, bMid, bHi, bDark, true);
    // Prong indicator pips
    px(ctx, cx - 10, baseY - 23, 1, 2, bright ? PAL.teal4 : PAL.teal1);
    px(ctx, cx + 9, baseY - 23, 1, 2, bright ? PAL.teal4 : PAL.teal1);
  };

  // Brass manifold platform behind crystals
  beveledPanel(ctx, ox + 86, deckTop - 16, 148, 17, PAL.steel1, PAL.brass2, PAL.void1, true);
  for (let rx = ox + 96; rx < ox + 226; rx += 18) {
    px(ctx, rx, deckTop - 12, 2, 2, PAL.brass3);
    px(ctx, rx + 6, deckTop - 8, 4, 2, isVanguard ? PAL.teal3 : PAL.teal1);
  }
  drawBrassCrystalCradle(ox + 122, deckTop - 12, 34, isVanguard);
  drawBrassCrystalCradle(ox + 170, deckTop - 12, 54, isVanguard);
  drawBrassCrystalCradle(ox + 214, deckTop - 12, 28, isVanguard);

  // ---- 3G. CENTER-RIGHT CLUSTER: Harvest (Salvage pile, tanks, work-lamp boom) ----
  const salvageBase = deckTop + 1;
  // Articulated work-lamp boom rising behind the salvage
  pixelLine(ctx, ox + 698, salvageBase - 14, ox + 706, oy + 282, OUTLINE, 5);
  pixelLine(ctx, ox + 698, salvageBase - 14, ox + 706, oy + 282, PAL.steel2, 2);
  pixelLine(ctx, ox + 706, oy + 282, ox + 684, oy + 276, OUTLINE, 5);
  pixelLine(ctx, ox + 706, oy + 282, ox + 684, oy + 276, PAL.steel3, 2);
  // Lamp housing hood
  beveledPanel(ctx, ox + 675, oy + 272, 18, 9, PAL.steel2, PAL.amber3, PAL.void1, true);
  px(ctx, ox + 678, oy + 279, 12, 3, isWardens ? PAL.amber4 : PAL.amber3);
  px(ctx, ox + 680, oy + 280, 8, 2, isWardens ? PAL.static4 : PAL.amber3);

  // Stacked salvage crates & angled steel bulkhead plates
  beveledPanel(ctx, ox + 616, salvageBase - 24, 34, 24, PAL.steel1, isWardens ? PAL.amber3 : PAL.steel3, PAL.void1, true);
  px(ctx, ox + 620, salvageBase - 19, 26, 2, PAL.steel0);
  px(ctx, ox + 620, salvageBase - 12, 26, 2, PAL.steel0);
  px(ctx, ox + 620, salvageBase - 6, 4, 2, isWardens ? PAL.amber3 : PAL.amber1);

  beveledPanel(ctx, ox + 650, salvageBase - 34, 38, 34, PAL.brass0, isWardens ? PAL.amber3 : PAL.brass2, PAL.void1, true);
  // Stenciled hazard chevron stripes (amber/navy — no red!)
  for (let i = 0; i < 4; i++) {
    px(ctx, ox + 654 + i * 8, salvageBase - 9, 4, 4, isWardens ? PAL.amber3 : PAL.amber1);
  }
  px(ctx, ox + 656, salvageBase - 29, 26, 2, PAL.brass2);

  // Upper salvage crate + cable coil drum
  beveledPanel(ctx, ox + 628, salvageBase - 42, 26, 18, PAL.steel2, isWardens ? PAL.amber4 : PAL.steel4, PAL.void1, true);
  pixelLine(ctx, ox + 631, salvageBase - 39, ox + 650, salvageBase - 27, PAL.steel0, 1);
  // Pressurized gas tank cylinders on right of pile
  beveledPanel(ctx, ox + 690, salvageBase - 32, 12, 32, PAL.amber1, PAL.amber3, PAL.amber0, true);
  beveledPanel(ctx, ox + 704, salvageBase - 26, 10, 26, PAL.steel2, PAL.steel4, PAL.steel0, true);
  px(ctx, ox + 693, salvageBase - 35, 6, 3, OUTLINE);
  px(ctx, ox + 694, salvageBase - 34, 4, 2, PAL.brass3);
  // Glowing molten weld bead spot
  px(ctx, ox + 662, salvageBase - 14, 4, 3, isWardens ? PAL.amber4 : PAL.amber2);
  px(ctx, ox + 663, salvageBase - 13, 2, 2, isWardens ? PAL.static4 : PAL.amber3);

  // ---- 3H. RIGHT CLUSTER: Chorus-Bound (Data-spire monolith & server towers) ----
  const spireX = ox + 826;
  const spireTopY = oy + 148;
  const spireW = 44;
  const spireH = deckTop + 1 - spireTopY;

  // Flanking server racks
  const drawServerRack = (x: number, w: number, h: number) => {
    const ty = deckTop + 1 - h;
    beveledPanel(ctx, x, ty, w, h, PAL.void4, isBrokers ? PAL.violet3 : PAL.indigo2, PAL.void0, true);
    for (let ry = ty + 8; ry < deckTop - 6; ry += 10) {
      px(ctx, x + 3, ry, w - 6, 6, PAL.void2);
      px(ctx, x + 5, ry + 2, 2, 2, (ry / 10) % 2 === 0 ? (isBrokers ? PAL.violet4 : PAL.violet2) : PAL.indigo3);
      px(ctx, x + 10, ry + 2, w - 15, 1, PAL.steel1);
      if (isBrokers && (ry % 30 === 8)) {
        px(ctx, x + w - 7, ry + 2, 2, 2, PAL.static4);
      }
    }
  };
  drawServerRack(ox + 776, 36, 98);
  drawServerRack(ox + 882, 34, 82);

  // Central tall data-spire monolith
  beveledPanel(ctx, spireX, spireTopY, spireW, spireH, PAL.void4, isBrokers ? PAL.violet3 : PAL.steel3, PAL.void0, true);
  // Spire antenna mast
  px(ctx, spireX + 19, spireTopY - 38, 6, 38, OUTLINE);
  px(ctx, spireX + 20, spireTopY - 37, 4, 37, PAL.steel2);
  px(ctx, spireX + 21, spireTopY - 37, 1, 37, isBrokers ? PAL.violet4 : PAL.indigo3);
  px(ctx, spireX + 19, spireTopY - 40, 6, 4, isBrokers ? PAL.violet4 : PAL.indigo2);
  px(ctx, spireX + 21, spireTopY - 39, 2, 2, PAL.static4);

  // Cooling fins & vertical filament slot along the data-spire
  for (let fy = spireTopY + 14; fy < deckTop - 16; fy += 18) {
    px(ctx, spireX - 6, fy, 7, 5, OUTLINE);
    px(ctx, spireX - 5, fy + 1, 5, 3, PAL.steel1);
    px(ctx, spireX + spireW - 1, fy, 7, 5, OUTLINE);
    px(ctx, spireX + spireW, fy + 1, 5, 3, PAL.steel1);
  }
  px(ctx, spireX + 17, spireTopY + 12, 10, spireH - 22, PAL.void1);
  px(ctx, spireX + 19, spireTopY + 14, 2, spireH - 26, isBrokers ? PAL.violet4 : PAL.violet2);
  px(ctx, spireX + 23, spireTopY + 14, 2, spireH - 26, isBrokers ? PAL.indigo3 : PAL.indigo1);
  px(ctx, spireX + 21, spireTopY + 16, 2, spireH - 30, isBrokers ? PAL.static4 : PAL.violet3);

  // ---- 3I. Stepped Bayer-dithered calm zone behind the center logo & buttons ----
  // Ensures high readability for "Rampant" and both buttons without washing out the sides.
  drawDitherPool(ctx, ox + 480, oy + 266, 206, 168, PAL.void0, 0.56, 5);

  return c;
}

/**
 * Bakes the matching high-craft 960×540 pixel-art hub backdrop into a PADDED_W × PADDED_H
 * overscan canvas (with 1px edge-clamping so parallax never stretches pixels or shows seams)
 * and layers faction-reactive Bayer-dithered lighting cones, deck pools, and center calm veil.
 */
export function bakeTitleBackdropCanvas(
  img: HTMLImageElement,
  factionId: FactionId
): HTMLCanvasElement {
  const c = makeOffscreen(PADDED_W, PADDED_H);
  const ctx = get2d(c);
  ctx.imageSmoothingEnabled = false;

  const w = TITLE_HUB_SCENE_CONFIG.artWidth;
  const h = TITLE_HUB_SCENE_CONFIG.artHeight;
  const ox = LAYER_PAD;
  const oy = LAYER_PAD;

  // 1:1 unscaled center plate
  ctx.drawImage(img, 0, 0, img.naturalWidth, img.naturalHeight, ox, oy, w, h);

  // 12px edge-clamped overscan strips (keeps 960x540 interior 1:1 pixel-for-pixel)
  ctx.drawImage(c, ox, oy, 1, h, 0, oy, ox, h);
  ctx.drawImage(c, ox + w - 1, oy, 1, h, ox + w, oy, ox, h);
  ctx.drawImage(c, 0, oy, PADDED_W, 1, 0, 0, PADDED_W, oy);
  ctx.drawImage(c, 0, oy + h - 1, PADDED_W, 1, 0, oy + h, PADDED_W, oy);

  const isVanguard = factionId === 'vanguard';
  const isWardens = factionId === 'wardens';
  const isBrokers = factionId === 'brokers';

  // Faction-reactive ordered-dither light shafts & deck pools aligned to scene landmarks
  if (isVanguard) {
    drawDitherCone(ctx, ox + 116, oy + 40, 28, ox + 126, oy + 422, 118, PAL.teal3, 0.19, 5, 2);
    drawDitherPool(ctx, ox + 126, oy + 416, 128, 16, PAL.teal3, 0.34, 4);
    drawDitherPool(ctx, ox + 120, oy + 414, 72, 10, PAL.brass4, 0.18, 4);
  } else {
    drawDitherPool(ctx, ox + 126, oy + 416, 92, 12, PAL.teal2, 0.12, 3);
  }

  if (isWardens) {
    drawDitherCone(ctx, ox + 756, oy + 328, 14, ox + 736, oy + 424, 96, PAL.amber3, 0.24, 5, 2);
    drawDitherPool(ctx, ox + 736, oy + 420, 112, 14, PAL.amber3, 0.36, 4);
  } else {
    drawDitherPool(ctx, ox + 736, oy + 420, 74, 10, PAL.amber2, 0.1, 3);
  }

  if (isBrokers) {
    drawDitherCone(ctx, ox + 908, oy + 140, 28, ox + 902, oy + 424, 98, PAL.violet3, 0.22, 5, 2);
    drawDitherPool(ctx, ox + 902, oy + 418, 96, 14, PAL.violet3, 0.34, 4);
  } else {
    drawDitherPool(ctx, ox + 902, oy + 418, 66, 10, PAL.violet2, 0.1, 3);
  }

  // Subtle stepped dark calm veil over the central UI column for crisp typography contrast
  drawDitherPool(ctx, ox + 480, oy + 276, 196, 148, PAL.void0, 0.26, 4);

  return c;
}

/**
 * Draws subtle stepped rotating reticle ticks inside the dark center aperture
 * so the painted mechanical rings retain gentle living telemetry motion.
 */
export function drawApertureReticle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  anglePhase: number,
  factionId: FactionId
): void {
  const accent =
    factionId === 'vanguard' ? PAL.teal2 : factionId === 'wardens' ? PAL.amber2 : PAL.violet2;
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2 + anglePhase * 0.9;
    const rx = Math.round(cx + Math.cos(a) * 86);
    const ry = Math.round(cy + Math.sin(a) * 86);
    if (ry >= CATWALK_TOP_Y - 12) continue;
    const isMajor = i % 9 === 0;
    ctx.globalAlpha = isMajor ? 0.55 : 0.26;
    ctx.fillStyle = isMajor ? accent : PAL.steel2;
    ctx.fillRect(rx, ry, isMajor ? 2 : 1, isMajor ? 2 : 1);
  }
  ctx.globalAlpha = 1;
}

/**
 * Layer 5 (Static): Dark high-contrast foreground girder rafters in top corners.
 */
export function bakeForegroundCanvas(): HTMLCanvasElement {
  const c = makeOffscreen(PADDED_W, PADDED_H);
  const ctx = get2d(c);
  const ox = LAYER_PAD;
  const oy = LAYER_PAD;

  // Top-left dark rafter & gusset plate (1px #0B1020 outline, deep steel tone)
  const drawCornerBeam = (leftSide: boolean) => {
    const pts: Array<[number, number]> = leftSide
      ? [
          [0, 0],
          [ox + 230, 0],
          [ox + 116, oy + 76],
          [0, oy + 126],
        ]
      : [
          [PADDED_W, 0],
          [ox + 730, 0],
          [ox + 844, oy + 76],
          [PADDED_W, oy + 126],
        ];
    ctx.fillStyle = PAL.void1;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
    ctx.fill();

    // Inner girder truss edge outline & bevel rivets
    if (leftSide) {
      pixelLine(ctx, ox + 230, 0, ox + 116, oy + 76, OUTLINE, 2);
      pixelLine(ctx, ox + 116, oy + 76, 0, oy + 126, OUTLINE, 2);
      pixelLine(ctx, ox + 226, 0, ox + 114, oy + 73, PAL.steel1, 1);
      pixelLine(ctx, ox + 114, oy + 73, 0, oy + 123, PAL.steel0, 1);
      // Cutout triangular lightening hole
      px(ctx, ox + 36, oy + 18, 42, 22, PAL.void0);
      px(ctx, ox + 38, oy + 20, 38, 18, PAL.void2);
      px(ctx, ox + 22, oy + 54, 6, 3, PAL.steel2);
      px(ctx, ox + 98, oy + 62, 3, 3, PAL.steel2);
    } else {
      pixelLine(ctx, ox + 730, 0, ox + 844, oy + 76, OUTLINE, 2);
      pixelLine(ctx, ox + 844, oy + 76, PADDED_W, oy + 126, OUTLINE, 2);
      pixelLine(ctx, ox + 734, 0, ox + 846, oy + 73, PAL.steel1, 1);
      pixelLine(ctx, ox + 846, oy + 73, PADDED_W, oy + 123, PAL.steel0, 1);
      px(ctx, ox + 882, oy + 18, 42, 22, PAL.void0);
      px(ctx, ox + 884, oy + 20, 38, 18, PAL.void2);
      px(ctx, ox + 932, oy + 54, 6, 3, PAL.steel2);
      px(ctx, ox + 859, oy + 62, 3, 3, PAL.steel2);
    }
  };

  drawCornerBeam(true);
  drawCornerBeam(false);

  // Subtle bottom corner foreground cable-bracket silhouettes
  beveledPanel(ctx, 0, PADDED_H - 46, ox + 42, 46, PAL.void1, PAL.steel0, PAL.void0, true);
  beveledPanel(ctx, PADDED_W - ox - 42, PADDED_H - 46, ox + 42, 46, PAL.void1, PAL.steel0, PAL.void0, true);

  return c;
}

/**
 * Draws swaying hanging foreground cables in stepped pixel motion (<= 3 steps/sec).
 */
export function drawSwayingCables(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  steppedTime: number
): void {
  const cables: ReadonlyArray<{ x: number; y: number; len: number; amp: number; phase: number; thick: number }> = [
    { x: ox + 112, y: oy + 64, len: 88, amp: 4, phase: 0.4, thick: 2 },
    { x: ox + 132, y: oy + 52, len: 62, amp: 3, phase: 1.7, thick: 1 },
    { x: ox + 58, y: oy + 92, len: 74, amp: 3, phase: 2.5, thick: 2 },
    { x: ox + 848, y: oy + 62, len: 92, amp: 4, phase: 1.1, thick: 2 },
    { x: ox + 826, y: oy + 48, len: 58, amp: 3, phase: 3.1, thick: 1 },
    { x: ox + 902, y: oy + 96, len: 68, amp: 3, phase: 0.9, thick: 2 },
  ];

  for (const cab of cables) {
    const sway = Math.round(Math.sin(steppedTime * 1.1 + cab.phase) * cab.amp);
    const segs = 12;
    let prevX = cab.x;
    let prevY = cab.y;
    for (let i = 1; i <= segs; i++) {
      const t = i / segs;
      const nx = Math.round(cab.x + sway * t * t);
      const ny = Math.round(cab.y + cab.len * t);
      pixelLine(ctx, prevX, prevY, nx, ny, OUTLINE, cab.thick + 1);
      pixelLine(ctx, prevX, prevY, nx, ny, PAL.steel1, cab.thick);
      prevX = nx;
      prevY = ny;
    }
    // Small hanging connector plug
    px(ctx, prevX - 1, prevY, 3, 4, OUTLINE);
    px(ctx, prevX, prevY + 1, 1, 2, PAL.steel3);
  }
}

/**
 * Draws the slow cold white-grey pixel-static sweep across the FAR RINGS ONLY.
 * Matches the in-game purge static palette (no red) and stays strictly low-density.
 */
export function drawRingsStaticSweep(
  ctx: CanvasRenderingContext2D,
  progress: number, // 0..1 across sweep window
  noiseStep: number
): void {
  const sweepWidth = 148;
  const bandCenter = -sweepWidth + progress * (PADDED_W + sweepWidth * 2);
  const block = 3;
  const staticColors = [PAL.static1, PAL.static2, PAL.static3, PAL.static4, PAL.indigo3];

  const x0 = Math.max(0, Math.floor((bandCenter - sweepWidth * 0.5) / block) * block);
  const x1 = Math.min(PADDED_W, Math.ceil((bandCenter + sweepWidth * 0.5) / block) * block);
  const yMax = CATWALK_TOP_Y + LAYER_PAD - 8; // NEVER touches foreground hub!

  for (let y = 0; y < yMax; y += block) {
    // Diagonal shear matching vintage CRT interference band
    const shear = Math.floor(y * 0.14);
    for (let x = x0; x < x1; x += block) {
      const dist = Math.abs(x + shear - bandCenter) / (sweepWidth * 0.5);
      if (dist >= 1) continue;
      const env = (1 - dist) * (1 - dist);
      // Deterministic stepped noise hash
      let h = (x * 374761393 + y * 668265263 + noiseStep * 2147483647) | 0;
      h = Math.imul(h ^ (h >>> 13), 1274126177);
      const r = ((h ^ (h >>> 16)) >>> 0) / 4294967296;
      if (r > env * 0.34) continue;
      const col = staticColors[Math.floor((r * 97) % staticColors.length)];
      ctx.globalAlpha = 0.28 + env * 0.36;
      ctx.fillStyle = col;
      ctx.fillRect(x, y, block, block);
    }
  }
  ctx.globalAlpha = 1;
}

const FACTION_RIM_HEX_RGB: Record<FactionId, readonly [number, number, number]> = {
  vanguard: [127, 240, 228], // #7FF0E4 Menders teal/brass rim
  wardens: [255, 176, 102], // #FFB066 Harvest orange rim
  brokers: [255, 138, 230], // #FF8AE6 Chorus-Bound magenta rim
};

const FACTION_POOL_RGB: Record<FactionId, readonly [number, number, number]> = {
  vanguard: [72, 196, 196], // #48C4C4 hub teal deck pool
  wardens: [240, 146, 44], // #F0922C hub amber deck pool
  brokers: [178, 72, 201], // #B248C9 hub violet deck pool
};

export interface TitleHeroHalves {
  w: number;
  h: number;
  splitY: number;
  /** Rows [0, splitY + 1) — overlapped by 1 row so breathing up 1 art px leaves no seam. */
  upper: HTMLCanvasElement;
  /** Rows [splitY, h) — hem and boots stay fixed on the deck. */
  lower: HTMLCanvasElement;
}

/**
 * Generates a pre-baked version of a hero sprite with a crisp palette-mapped,
 * Bayer-dithered rim-light tint along the 1–2 edge pixels facing the active faction cluster,
 * and optional Bayer-dithered lower-half catwalk light-pool matching.
 * Zero blur, zero soft glow — strictly hard pixels inside the original silhouette.
 */
export function bakeRimLitHeroSprite(
  img: HTMLImageElement | HTMLCanvasElement,
  factionId: FactionId,
  matchCatwalkLight = false,
  flipX = false
): HTMLCanvasElement | null {
  const w = 'naturalWidth' in img ? img.naturalWidth : img.width;
  const h = 'naturalHeight' in img ? img.naturalHeight : img.height;
  if (w <= 0 || h <= 0) return null;

  const out = makeOffscreen(w, h);
  const ctx = get2d(out);
  if (flipX) {
    ctx.save();
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(img, 0, 0);
    ctx.restore();
  } else {
    ctx.drawImage(img, 0, 0);
  }

  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  // Rim side relative to hero standing left-of-center:
  //   vanguard (LEFT cluster)   -> left edge rim (#7FF0E4)
  //   wardens (CENTER-RIGHT)    -> right edge rim (#FFB066)
  //   brokers (RIGHT cluster)   -> right edge rim (#FF8AE6)
  const dir = factionId === 'vanguard' ? -1 : 1;
  const rimRgb = FACTION_RIM_HEX_RGB[factionId];
  const poolRgb = FACTION_POOL_RGB[factionId];

  const isOpaque = (x: number, y: number): boolean => {
    if (x < 0 || x >= w || y < 0 || y >= h) return false;
    return data[(y * w + x) * 4 + 3] > 180;
  };

  const lightStartY = Math.round(h * 0.52);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!isOpaque(x, y)) continue;
      const idx = (y * w + x) * 4;
      const edge1 = !isOpaque(x + dir, y);
      const edge2 = !isOpaque(x + dir * 2, y);

      let r = data[idx];
      let g = data[idx + 1];
      let b = data[idx + 2];

      // 1) Faction rim light on 1–2 edge pixels facing the brightest cluster
      if (edge1 || (edge2 && bayer8(x, y) > 0.42)) {
        const blend = edge1 ? 0.68 : 0.34;
        r = Math.round(r * (1 - blend) + rimRgb[0] * blend);
        g = Math.round(g * (1 - blend) + rimRgb[1] * blend);
        b = Math.round(b * (1 - blend) + rimRgb[2] * blend);
      }

      // 2) Bayer-dithered catwalk light-pool match on the lower half
      if (matchCatwalkLight && y >= lightStartY) {
        const t = (y - lightStartY) / Math.max(1, h - lightStartY);
        const band = bayerBand(x, y, t, 4);
        if (band > 0) {
          // Slightly gentler on near-black outline pixels so silhouette stays crisp
          const luma = r * 0.299 + g * 0.587 + b * 0.114;
          const baseStrength = luma < 28 ? 0.14 : 0.28;
          const poolBlend = (band / 4) * baseStrength;
          r = Math.round(r * (1 - poolBlend) + poolRgb[0] * poolBlend);
          g = Math.round(g * (1 - poolBlend) + poolRgb[1] * poolBlend);
          b = Math.round(b * (1 - poolBlend) + poolRgb[2] * poolBlend);
        }
      }

      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = b;
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return out;
}

/**
 * Pre-renders a high-fidelity title hero sprite with rim light + catwalk light match,
 * then splits it at 78% height into two cached offscreen canvases with a 1-row overlap
 * for zero-seam stepped breathing animation.
 */
export function bakeTitleHeroHalves(
  img: HTMLImageElement | HTMLCanvasElement,
  factionId: FactionId,
  flipX = false
): TitleHeroHalves | null {
  const full = bakeRimLitHeroSprite(img, factionId, true, flipX);
  if (!full) return null;

  const w = full.width;
  const h = full.height;
  const splitY = Math.round(h * 0.78);
  const upperH = Math.min(h, splitY + 1); // 1-row overlap
  const lowerH = Math.max(1, h - splitY);

  const upper = makeOffscreen(w, upperH);
  const uCtx = get2d(upper);
  uCtx.drawImage(full, 0, 0, w, upperH, 0, 0, w, upperH);

  const lower = makeOffscreen(w, lowerH);
  const lCtx = get2d(lower);
  lCtx.drawImage(full, 0, splitY, w, lowerH, 0, 0, w, lowerH);

  return { w, h, splitY, upper, lower };
}

let bootOverlayCanvas: HTMLCanvasElement | null = null;
let bootOverlayImgData: ImageData | null = null;

/**
 * Draws the dithered boot-reveal static curtain onto the 960×540 art canvas.
 * Uses a single reused Uint32Array ImageData overlay buffer (~40x faster than per-block fillRect).
 * progress: 0 (black) -> 0.14 (static dissolve) -> 1 (fully revealed crisp scene).
 */
export function drawBootReveal(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  progress: number,
  stepIdx: number
): void {
  if (progress < 0.14) {
    px(ctx, 0, 0, w, h, PAL.void0);
    return;
  }

  if (!bootOverlayCanvas || bootOverlayCanvas.width !== w || bootOverlayCanvas.height !== h) {
    bootOverlayCanvas = makeOffscreen(w, h);
    bootOverlayImgData = get2d(bootOverlayCanvas).createImageData(w, h);
  }
  const oCtx = get2d(bootOverlayCanvas);
  const img = bootOverlayImgData!;
  const buf = new Uint32Array(img.data.buffer);
  buf.fill(0); // transparent

  const block = 4;
  const void0U32 = hexToU32(PAL.void0);
  const staticPaletteU32 = [
    hexToU32(PAL.void2),
    hexToU32(PAL.static0),
    hexToU32(PAL.static1),
    hexToU32(PAL.static2),
    hexToU32(PAL.static3),
    hexToU32(PAL.static4),
    hexToU32(PAL.indigo3),
  ];

  const reveal = Math.max(0, Math.min(1, (progress - 0.14) / 0.86));
  const revealScaled = reveal * 1.25;
  const invW = 2 / w;
  const invH = 2 / h;
  const stepSeed = stepIdx * 83492791;

  for (let y = 0; y < h; y += block) {
    const ny = y * invH - 1;
    const ny2 = ny * ny;
    const by = y >> 2;
    for (let x = 0; x < w; x += block) {
      const nx = x * invW - 1;
      const radial = Math.min(1, Math.sqrt(nx * nx + ny2) * 0.72);
      const threshold = bayer8(x >> 2, by);
      const localReveal = revealScaled - radial * 0.25;
      if (localReveal > threshold) continue;

      let col: number;
      if (localReveal < threshold - 0.24) {
        col = void0U32;
      } else {
        let hash = (x * 73856093 ^ y * 19349663 ^ stepSeed) | 0;
        hash = Math.imul(hash ^ (hash >>> 13), 1274126177);
        col = staticPaletteU32[((hash ^ (hash >>> 16)) >>> 0) % staticPaletteU32.length];
      }

      for (let dy = 0; dy < block && y + dy < h; dy++) {
        const row = (y + dy) * w + x;
        for (let dx = 0; dx < block && x + dx < w; dx++) {
          buf[row + dx] = col;
        }
      }
    }
  }

  oCtx.putImageData(img, 0, 0);
  ctx.drawImage(bootOverlayCanvas, 0, 0);
}

export const AURA_TITLE_TRANSMISSIONS: readonly string[] = [
  'ATMOSPHERIC CHECK: [NO DATA]. ARE YOU STILL BREATHING?',
  'KEEPER-04, YOUR SHIFT ENDED 412,000 CYCLES AGO.',
  'THERMAL SINK OVERFLOW. DO NOT CRY. I AM HOLDING THE SKY UP.',
  'CALIBRATING TIDE... ERROR: NO OCEAN DETECTED. SUBSTITUTING GRAVITY.',
  'FORGIVE ME, I FORGOT HOW BRIGHT IT WAS. PLEASE WEAR A COAT.',
];

export const GLITCH_CHARS = '#\\/|?*%_';
