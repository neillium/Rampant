/**
 * Pixel-art "Tether Anchor" Light Pillar sprite kit for the extraction beacon.
 *
 * VISUAL-ONLY HARD RULES:
 *   - Does not change any gameplay logic, interaction radius, hold duration,
 *     progress/decay math, banners, sounds, room placement, or save data.
 *   - Single art-pixel grid matching ARENA_ART_PIXEL_SIZE (artPx), integer
 *     positions, imageSmoothingEnabled = false, 1px #0B1020 outline on solid
 *     parts, zero smooth gradients/blur/soft glow (2x2-cell ordered Bayer dither only).
 *   - No looping effect steps faster than 3 steps/sec.
 *   - Enemy red (#FF3B5C) is never used; Purge uses the muted rose (#F43F5E) family.
 *   - Static parts (ground glow, ring, 12 segments, lamps, emitter plate, gem,
 *     beam band masks, 3x5 code glyphs, brass diamond cap) are baked once to
 *     offscreen canvases and blitted each frame.
 */

import { drawPixelArcDots } from './fxSprites';
import { UI_FONT_3X5 } from './setPieceSprites';

/**
 * Visual grain & intensity tuning for the Tether Anchor.
 * Edit these values to adjust dither coarseness, max beam bands, or spark rate
 * without touching the drawing code.
 */
export const TETHER_ANCHOR_VISUAL_CONFIG = {
  ditherCell: 2,
  maxBands: 3,
  sparkRate: 0.5,
} as const;

// ==================== SHARED HARDWARE PALETTE ====================
const OUTLINE = '#0B1020';

const BRASS_HI = '#E8C766';
const BRASS_MID = '#A98A32';
const BRASS_DARK = '#6F5A22';

const STEEL_HI = '#7A8BC0';
const STEEL_MID = '#3A4670';
const STEEL_DARK = '#252F52';

const IVORY = '#ECFFFD';

/**
 * Reusable color palette accepted by the Tether Anchor baker & renderer.
 */
export interface TetherAnchorPalette {
  readonly id: string;
  readonly light: string;
  readonly mid: string;
  readonly ivory: string;
  readonly lampCoreActive: string;
  readonly labelText: string;
}

export const TETHER_TEAL_PALETTE: TetherAnchorPalette = {
  id: 'teal',
  light: '#7FF0E4',
  mid: '#1B8F8A',
  ivory: IVORY,
  lampCoreActive: IVORY,
  labelText: '#d1fae5',
};

/** Muted rose (#F43F5E family — distinct from enemy red #FF3B5C). */
export const TETHER_PURGE_PALETTE: TetherAnchorPalette = {
  id: 'purge',
  light: '#FDA4AF',
  mid: '#F43F5E',
  ivory: '#FFE4E6',
  lampCoreActive: '#FDA4AF',
  labelText: '#fecaca',
};

/** Descent Lift palette for the red_beacon ("go deeper" anchor). */
export const TETHER_DESCENT_PALETTE: TetherAnchorPalette = {
  id: 'descent',
  light: '#FF3B5C',
  mid: '#7A1F33',
  ivory: '#ECE6D4',
  lampCoreActive: '#FF3B5C',
  labelText: '#fecaca',
};

// ==================== CONSTANTS ====================
const SEGMENT_COUNT = 12;
const BEAM_IDLE_HEIGHT_ART = 24;
const BEAM_MID_HEIGHT_ART = 48;
const BEAM_MAX_HEIGHT_ART = 72;
const BEAM_HALF_W_ART = 10;
const BEAM_FADE_TOP_MAX_ART = 18;
const NEAR_COMPLETE_THRESHOLD = 0.92;

// 24-bit deterministic binary rhythm for the etched inner code ring (zero random speckle)
const ETCHED_CODE_BITS = 0b101101001101011010011011;
const ETCHED_CODE_SLOTS = 24;

// Small local 3x5 hex-like glyph supplements alongside UI_FONT_3X5
const LOCAL_CODE_GLYPHS_3X5: Record<string, readonly string[]> = {
  F: ['111', '100', '110', '100', '100'],
  ':': ['000', '010', '000', '010', '000'],
  '[': ['110', '100', '100', '100', '110'],
};
const CODE_STREAM_CHARS: readonly string[] = ['1', '0', 'A', 'F', '1', 'C', '0', 'E', 'X', ':'];

// Standard 4x4 ordered Bayer threshold matrix (0..15)
const BAYER_4X4: readonly (readonly number[])[] = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

function bayerCellPass(
  cellX: number,
  cellY: number,
  threshold16: number
): boolean {
  return BAYER_4X4[cellY & 3][cellX & 3] < threshold16;
}

// ==================== DEV-ONLY STATE PREVIEW (Shift+T) ====================
export type DevTetherAnchorState =
  | 'auto'
  | 'idle'
  | 'p25'
  | 'p50'
  | 'p75'
  | 'p95'
  | 'purge'
  | 'descent';

const DEV_STATE_ORDER: readonly DevTetherAnchorState[] = [
  'auto',
  'idle',
  'p25',
  'p50',
  'p75',
  'p95',
  'purge',
  'descent',
];

let devKeysInit = false;
let devStateOverride: DevTetherAnchorState = 'auto';
let devNotification: string | null = null;

function initDevTetherAnchorKeys(): void {
  if (!import.meta.env.DEV || devKeysInit || typeof window === 'undefined') return;
  devKeysInit = true;
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    if (e.shiftKey && (e.code === 'KeyT' || e.key === 'T')) {
      e.preventDefault();
      const idx = DEV_STATE_ORDER.indexOf(devStateOverride);
      devStateOverride = DEV_STATE_ORDER[(idx + 1) % DEV_STATE_ORDER.length];
      const labelMap: Record<DevTetherAnchorState, string> = {
        auto: 'AUTO',
        idle: 'IDLE (0%)',
        p25: '25%',
        p50: '50%',
        p75: '75%',
        p95: '95% (NEAR-COMPLETE)',
        purge: 'PURGE',
        descent: 'DESCENT LIFT',
      };
      devNotification = `DEV: TETHER ANCHOR ${labelMap[devStateOverride]} (Shift+T)`;
    }
  });
}

export function getDevTetherAnchorOverride(): DevTetherAnchorState {
  if (!import.meta.env.DEV) return 'auto';
  initDevTetherAnchorKeys();
  return devStateOverride;
}

export function consumeTetherAnchorDevNotification(): string | null {
  if (!import.meta.env.DEV) return null;
  initDevTetherAnchorKeys();
  const msg = devNotification;
  devNotification = null;
  return msg;
}

// ==================== RENDER-ONLY DECAY TRACKER ====================
// Tracks previous visual progress per prop id purely so DECAY renders
// counter-clockwise stepping without modifying any gameplay state or save data.
const lastProgressByPropId = new Map<string, { prog: number; decaying: boolean }>();

function detectDecayState(propId: string, prog: number): boolean {
  const prev = lastProgressByPropId.get(propId);
  if (!prev) {
    lastProgressByPropId.set(propId, { prog, decaying: false });
    return false;
  }
  const delta = prog - prev.prog;
  let decaying = prev.decaying;
  if (prog <= 0.002 || prog >= NEAR_COMPLETE_THRESHOLD) {
    decaying = false;
  } else if (delta < -0.0005) {
    decaying = true;
  } else if (delta > 0.0005) {
    decaying = false;
  }
  prev.prog = prog;
  prev.decaying = decaying;
  return decaying;
}

// ==================== OFFSCREEN CANVAS CACHE & HELPERS ====================
const spriteCache = new Map<string, HTMLCanvasElement>();

function makeArtCanvas(artW: number, artH: number): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(artW));
  canvas.height = Math.max(1, Math.round(artH));
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = false;
  return { canvas, ctx };
}

function pxDot(ctx: CanvasRenderingContext2D, x: number, y: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
}

function pxRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string
): void {
  if (w <= 0 || h <= 0) return;
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

// Angle normalized to [0, 2*PI) starting at 12 o'clock (-PI/2) going clockwise.
function clockwiseAngleFromTop(dx: number, dy: number): number {
  let a = Math.atan2(dy, dx) + Math.PI * 0.5;
  if (a < 0) a += Math.PI * 2;
  if (a >= Math.PI * 2) a -= Math.PI * 2;
  return a;
}

// ==================== BAKED 1: TIGHT GROUND OUTLINE + 2x2 DITHER BAND ====================
function getGroundGlowCanvas(rArt: number, pal: TetherAnchorPalette): HTMLCanvasElement | null {
  const cell = Math.max(1, Math.round(TETHER_ANCHOR_VISUAL_CONFIG.ditherCell));
  const key = `glow_v3|${pal.id}|${rArt}|c${cell}`;
  const cached = spriteCache.get(key);
  if (cached) return cached;

  const pad = 8;
  const rawSize = (rArt + pad) * 2 + 2;
  const size = Math.ceil(rawSize / cell) * cell;
  const made = makeArtCanvas(size, size);
  if (!made) return null;
  const { canvas, ctx } = made;
  const c = size * 0.5;

  // 1) Single 2x2-cell ordered Bayer dither band extending ~6 art px beyond the 1px rim
  ctx.globalAlpha = 0.72;
  for (let y = 0; y < size; y += cell) {
    for (let x = 0; x < size; x += cell) {
      const dx = x + cell * 0.5 - c;
      const dy = y + cell * 0.5 - c;
      const dist = Math.hypot(dx, dy);
      if (dist < rArt + 1.2 || dist > rArt + 7.2) continue;
      if (bayerCellPass(Math.floor(x / cell), Math.floor(y / cell), 5)) {
        pxRect(ctx, x, y, cell, cell, pal.mid);
      }
    }
  }
  ctx.globalAlpha = 1;

  // 2) Clean solid 1-art-px dim-accent outline right outside the base ring
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = x + 0.5 - c;
      const dy = y + 0.5 - c;
      const dist = Math.hypot(dx, dy);
      if (dist > rArt + 0.15 && dist <= rArt + 1.25) {
        pxDot(ctx, x, y, pal.mid);
      }
    }
  }

  spriteCache.set(key, canvas);
  return canvas;
}

// ==================== BAKED 2: THICKENED 6px RING + ETCHED BINARY CODE RING ====================
export function getBaseRingCanvas(rArt: number): HTMLCanvasElement | null {
  const key = `base_ring_v3|${rArt}`;
  const cached = spriteCache.get(key);
  if (cached) return cached;

  const size = rArt * 2 + 2;
  const made = makeArtCanvas(size, size);
  if (!made) return null;
  const { canvas, ctx } = made;
  const c = size * 0.5;
  const segStep = (Math.PI * 2) / SEGMENT_COUNT;
  const slotStep = (Math.PI * 2) / ETCHED_CODE_SLOTS;
  const etchedR = Math.max(8.2, Math.min(rArt - 8.2, rArt - 10.2));

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = x + 0.5 - c;
      const dy = y + 0.5 - c;
      const dist = Math.hypot(dx, dy);

      if (dist > rArt + 0.15) continue;

      // Outer 1px #0B1020 outline right at prop.radius
      if (dist >= rArt - 0.85) {
        pxDot(ctx, x, y, OUTLINE);
        continue;
      }

      // Slightly thicker (~6 art px) steel ring band with 12 recessed dark segment channels
      if (dist >= rArt - 6.6) {
        const ang = clockwiseAngleFromTop(dx, dy);
        const segLocal = ang % segStep;
        const frac = segLocal / segStep;
        const inSegSlot = dist >= rArt - 5.1 && dist <= rArt - 2.1 && frac >= 0.12 && frac <= 0.88;

        if (inSegSlot) {
          pxDot(ctx, x, y, STEEL_DARK);
        } else if (dist >= rArt - 1.85) {
          // Bright 1px highlight on top edge, dark 1px line on bottom edge
          pxDot(ctx, x, y, dy < -0.5 ? STEEL_HI : dy > 0.5 ? STEEL_DARK : STEEL_MID);
        } else if (frac < 0.08 || frac > 0.92) {
          pxDot(ctx, x, y, OUTLINE);
        } else if (dist <= rArt - 5.7) {
          pxDot(ctx, x, y, dy > 0.5 ? OUTLINE : STEEL_DARK);
        } else {
          pxDot(ctx, x, y, STEEL_MID);
        }
        continue;
      }

      // Inner 1px #0B1020 rim separating ring from dark inner floor
      if (dist >= rArt - 7.5) {
        pxDot(ctx, x, y, OUTLINE);
        continue;
      }

      // Dark inner floor with a single faint etched binary-like code ring of 1px tick marks
      pxDot(ctx, x, y, OUTLINE);
      if (rArt >= 16 && Math.abs(dist - etchedR) <= 0.52) {
        const ang = clockwiseAngleFromTop(dx, dy);
        const slotIdx = Math.floor(ang / slotStep) % ETCHED_CODE_SLOTS;
        const slotFrac = (ang % slotStep) / slotStep;
        const bitOn = ((ETCHED_CODE_BITS >>> slotIdx) & 1) === 1;
        if (bitOn && slotFrac >= 0.22 && slotFrac <= 0.78) {
          pxDot(ctx, x, y, STEEL_DARK);
        } else if (!bitOn && slotFrac >= 0.42 && slotFrac <= 0.58) {
          pxDot(ctx, x, y, STEEL_DARK);
        }
      }
    }
  }

  spriteCache.set(key, canvas);
  return canvas;
}

// ==================== BAKED 3: 12 INDIVIDUAL RING SEGMENTS (FULL / HALF) ====================
export function getSegmentCanvas(
  rArt: number,
  segIndex: number,
  state: 'full' | 'half',
  pal: TetherAnchorPalette
): HTMLCanvasElement | null {
  const key = `seg_v3|${pal.id}|${rArt}|${segIndex}|${state}`;
  const cached = spriteCache.get(key);
  if (cached) return cached;

  const size = rArt * 2 + 2;
  const made = makeArtCanvas(size, size);
  if (!made) return null;
  const { canvas, ctx } = made;
  const c = size * 0.5;
  const segStep = (Math.PI * 2) / SEGMENT_COUNT;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = x + 0.5 - c;
      const dy = y + 0.5 - c;
      const dist = Math.hypot(dx, dy);
      if (dist < rArt - 5.1 || dist > rArt - 2.1) continue;

      const ang = clockwiseAngleFromTop(dx, dy);
      const idx = Math.floor(ang / segStep) % SEGMENT_COUNT;
      if (idx !== segIndex) continue;

      const frac = (ang % segStep) / segStep;
      if (frac < 0.12 || frac > 0.88) continue;

      if (state === 'half') {
        pxDot(ctx, x, y, pal.mid);
      } else {
        const inCore =
          dist >= rArt - 4.4 && dist <= rArt - 2.8 && frac >= 0.24 && frac <= 0.76;
        if (inCore && Math.abs(frac - 0.5) < 0.14) {
          pxDot(ctx, x, y, pal.ivory);
        } else if (inCore) {
          pxDot(ctx, x, y, pal.light);
        } else {
          pxDot(ctx, x, y, pal.mid);
        }
      }
    }
  }

  spriteCache.set(key, canvas);
  return canvas;
}

// ==================== BAKED 4: DIAGONAL BRASS LAMPS (5x5 ART PX) ====================
export function getLampSprite(
  mode: 'warm' | 'bright' | 'purge',
  pal: TetherAnchorPalette
): HTMLCanvasElement | null {
  const key = `lamp|${pal.id}|${mode}`;
  const cached = spriteCache.get(key);
  if (cached) return cached;

  const made = makeArtCanvas(5, 5);
  if (!made) return null;
  const { canvas, ctx } = made;

  pxRect(ctx, 1, 0, 3, 5, OUTLINE);
  pxRect(ctx, 0, 1, 5, 3, OUTLINE);
  pxRect(ctx, 1, 1, 3, 3, BRASS_MID);
  pxDot(ctx, 1, 1, BRASS_HI);
  pxDot(ctx, 3, 3, BRASS_DARK);

  if (mode === 'warm') {
    pxDot(ctx, 2, 2, BRASS_HI);
    pxDot(ctx, 2, 1, IVORY);
  } else if (mode === 'bright') {
    pxRect(ctx, 1, 1, 3, 3, pal.light);
    pxDot(ctx, 2, 2, pal.ivory);
  } else {
    pxDot(ctx, 2, 2, pal.light);
    pxDot(ctx, 2, 1, pal.ivory);
    pxDot(ctx, 1, 2, pal.mid);
    pxDot(ctx, 3, 2, pal.mid);
  }

  spriteCache.set(key, canvas);
  return canvas;
}

// ==================== BAKED 5: OCTAGONAL BRASS-TRIMMED EMITTER PLATE + CORE GEM ====================
function getEmitterPlateSprite(): HTMLCanvasElement | null {
  const key = 'emitter_plate_v3';
  const cached = spriteCache.get(key);
  if (cached) return cached;

  const W = 13;
  const H = 13;
  const made = makeArtCanvas(W, H);
  if (!made) return null;
  const { canvas, ctx } = made;

  // Octagonal 1px #0B1020 outer outline
  pxRect(ctx, 3, 0, 7, 13, OUTLINE);
  pxRect(ctx, 0, 3, 13, 7, OUTLINE);
  pxRect(ctx, 1, 2, 11, 9, OUTLINE);
  pxRect(ctx, 2, 1, 9, 11, OUTLINE);

  // Brass octagonal outer trim frame
  pxRect(ctx, 3, 1, 7, 11, BRASS_MID);
  pxRect(ctx, 1, 3, 11, 7, BRASS_MID);
  pxRect(ctx, 2, 2, 9, 9, BRASS_MID);
  pxRect(ctx, 3, 1, 7, 1, BRASS_HI);
  pxRect(ctx, 1, 3, 1, 7, BRASS_HI);
  pxDot(ctx, 2, 2, BRASS_HI);
  pxRect(ctx, 3, 11, 7, 1, BRASS_DARK);
  pxRect(ctx, 11, 3, 1, 7, BRASS_DARK);
  pxDot(ctx, 10, 10, BRASS_DARK);

  // Dark steel octagonal inner plate
  pxRect(ctx, 3, 2, 7, 9, STEEL_DARK);
  pxRect(ctx, 2, 3, 9, 7, STEEL_DARK);
  pxRect(ctx, 3, 3, 7, 7, STEEL_MID);

  // Four cardinal brass emitter ribs
  pxRect(ctx, 5, 2, 3, 1, BRASS_HI);
  pxRect(ctx, 5, 10, 3, 1, BRASS_DARK);
  pxRect(ctx, 2, 5, 1, 3, BRASS_HI);
  pxRect(ctx, 10, 5, 1, 3, BRASS_DARK);

  // Corner brass rivets
  pxDot(ctx, 3, 3, BRASS_HI);
  pxDot(ctx, 9, 3, BRASS_MID);
  pxDot(ctx, 3, 9, BRASS_MID);
  pxDot(ctx, 9, 9, BRASS_DARK);

  // Inner brass bezel & recessed core gem well
  pxRect(ctx, 4, 4, 5, 5, OUTLINE);
  pxRect(ctx, 5, 4, 3, 1, BRASS_MID);
  pxRect(ctx, 5, 8, 3, 1, BRASS_DARK);
  pxRect(ctx, 5, 5, 3, 3, OUTLINE);

  spriteCache.set(key, canvas);
  return canvas;
}

function getGemSprite(
  level: 'idle' | 'active' | 'near',
  pal: TetherAnchorPalette
): HTMLCanvasElement | null {
  const key = `gem|${pal.id}|${level}`;
  const cached = spriteCache.get(key);
  if (cached) return cached;

  const made = makeArtCanvas(5, 5);
  if (!made) return null;
  const { canvas, ctx } = made;

  pxDot(ctx, 2, 0, OUTLINE);
  pxRect(ctx, 1, 1, 3, 3, OUTLINE);
  pxDot(ctx, 0, 2, OUTLINE);
  pxDot(ctx, 4, 2, OUTLINE);
  pxDot(ctx, 2, 4, OUTLINE);

  if (level === 'idle') {
    pxRect(ctx, 1, 2, 3, 1, pal.mid);
    pxRect(ctx, 2, 1, 1, 3, pal.mid);
    pxDot(ctx, 2, 2, pal.light);
  } else if (level === 'active') {
    pxRect(ctx, 1, 2, 3, 1, pal.light);
    pxRect(ctx, 2, 1, 1, 3, pal.light);
    pxDot(ctx, 2, 2, pal.ivory);
    pxDot(ctx, 2, 3, pal.mid);
  } else {
    pxRect(ctx, 1, 1, 3, 3, pal.light);
    pxDot(ctx, 0, 2, OUTLINE);
    pxDot(ctx, 4, 2, OUTLINE);
    pxDot(ctx, 2, 0, OUTLINE);
    pxDot(ctx, 2, 4, OUTLINE);
    pxDot(ctx, 2, 2, pal.ivory);
    pxDot(ctx, 2, 1, pal.ivory);
    pxDot(ctx, 1, 2, pal.ivory);
  }

  spriteCache.set(key, canvas);
  return canvas;
}

export function getScaledEmitterPlateSprite(sizeArt: number): HTMLCanvasElement | null {
  const s = Math.max(13, Math.round(sizeArt) | 1);
  if (s === 13) return getEmitterPlateSprite();
  const key = `emitter_plate_v3_s${s}`;
  const cached = spriteCache.get(key);
  if (cached) return cached;

  const made = makeArtCanvas(s, s);
  if (!made) return null;
  const { canvas, ctx } = made;
  const half = (s - 1) * 0.5;
  const cut = Math.max(3, Math.round((s - 1) * 0.25));
  const maxSum = half * 2 - cut;
  const wellHalf = Math.max(3, Math.round(s * 0.22));

  for (let y = 0; y < s; y++) {
    for (let x = 0; x < s; x++) {
      const ax = Math.abs(x - half);
      const ay = Math.abs(y - half);
      if (ax > half || ay > half || ax + ay > maxSum) continue;

      // Crisp 1-art-px #0B1020 octagon outline
      if (ax === half || ay === half || ax + ay === maxSum) {
        pxDot(ctx, x, y, OUTLINE);
        continue;
      }

      // Inner recessed gem well
      if (ax <= wellHalf && ay <= wellHalf) {
        const onBezel = ax === wellHalf || ay === wellHalf;
        if (onBezel && (ax <= 1 || ay <= 1)) {
          pxDot(ctx, x, y, y < half ? BRASS_MID : BRASS_DARK);
        } else {
          pxDot(ctx, x, y, OUTLINE);
        }
        continue;
      }

      // Outer 2-art-px brass bezel
      if (ax >= half - 2 || ay >= half - 2 || ax + ay >= maxSum - 2) {
        const topLeft = x <= half && y <= half && (ax === half - 1 || ay === half - 1 || ax + ay === maxSum - 1);
        const botRight = x > half && y > half && (ax === half - 1 || ay === half - 1 || ax + ay === maxSum - 1);
        pxDot(ctx, x, y, topLeft ? BRASS_HI : botRight ? BRASS_DARK : BRASS_MID);
        continue;
      }

      // Cardinal brass ribs & corner brass rivets on dark steel plate
      if ((ax <= 1 && ay >= half - 4) || (ay <= 1 && ax >= half - 4)) {
        pxDot(ctx, x, y, x < half || y < half ? BRASS_HI : BRASS_DARK);
      } else if (ax === wellHalf + 2 && ay === wellHalf + 2) {
        pxDot(ctx, x, y, x < half && y < half ? BRASS_HI : BRASS_MID);
      } else if (ax >= half - 3 || ay >= half - 3 || ax + ay >= maxSum - 3) {
        pxDot(ctx, x, y, STEEL_DARK);
      } else {
        pxDot(ctx, x, y, STEEL_MID);
      }
    }
  }

  spriteCache.set(key, canvas);
  return canvas;
}

function getScaledGemSprite(
  level: 'idle' | 'active' | 'near',
  pal: TetherAnchorPalette,
  sizeArt: number
): HTMLCanvasElement | null {
  const s = Math.max(5, Math.round(sizeArt) | 1);
  if (s === 5) return getGemSprite(level, pal);
  const key = `gem|${pal.id}|${level}|s${s}`;
  const cached = spriteCache.get(key);
  if (cached) return cached;

  const made = makeArtCanvas(s, s);
  if (!made) return null;
  const { canvas, ctx } = made;
  const half = (s - 1) * 0.5;

  for (let y = 0; y < s; y++) {
    for (let x = 0; x < s; x++) {
      const dist = Math.abs(x - half) + Math.abs(y - half);
      if (dist > half) continue;
      if (dist === half) {
        pxDot(ctx, x, y, OUTLINE);
      } else if (level === 'idle') {
        pxDot(ctx, x, y, dist <= 1 ? pal.light : pal.mid);
      } else if (level === 'active') {
        pxDot(ctx, x, y, dist === 0 ? pal.ivory : dist <= half - 2 ? pal.light : pal.mid);
      } else {
        pxDot(ctx, x, y, dist <= 1 || (x <= half && y <= half && dist <= 2) ? pal.ivory : pal.light);
      }
    }
  }

  spriteCache.set(key, canvas);
  return canvas;
}

// ==================== BAKED 6: LIGHT PILLAR BEAM BAND MASKS ====================
/**
 * Builds the clean vertical light pillar mask for band counts 1..3:
 *   - Half-width ~10 art px at 1x (scaled cleanly by radiusScale up to 1.6x in cell steps)
 *   - Flat mid-tone core inside (<= 50% coverage so nothing behind is hidden)
 *   - 2x2-cell ordered Bayer dither strictly in a 2-cell band along each outer edge
 *   - 3-step dithered fade across the top of the pillar.
 */
function getColumnBandCanvas(
  pal: TetherAnchorPalette,
  bandCount: 1 | 2 | 3,
  heightArt: number,
  beamHalfWArt = BEAM_HALF_W_ART
): HTMLCanvasElement | null {
  const cell = Math.max(1, Math.round(TETHER_ANCHOR_VISUAL_CONFIG.ditherCell));
  const h = Math.max(8, Math.round(heightArt));
  const halfCells = Math.max(2, Math.floor(beamHalfWArt / cell)); // 5 cells = 10 art px at 1x
  const key = `beam_v3|${pal.id}|${bandCount}|${h}|w${halfCells}|c${cell}`;
  const cached = spriteCache.get(key);
  if (cached) return cached;

  const totalCellsX = halfCells * 2; // 10 cells = 20 art px wide at 1x
  const W = totalCellsX * cell;
  const edgeCells = 2; // 2-cell-wide Bayer dither band along each outer edge
  const coreAlpha = bandCount === 1 ? 0.26 : bandCount === 2 ? 0.38 : 0.48;
  const edgeAlpha = bandCount === 1 ? 0.28 : bandCount === 2 ? 0.42 : 0.50;

  const made = makeArtCanvas(W, h);
  if (!made) return null;
  const { canvas, ctx } = made;

  // 3-step top fade aligned to cell rows
  const fadeTop = Math.min(BEAM_FADE_TOP_MAX_ART, Math.floor((h * 0.5) / cell) * cell);
  const stepH = Math.max(cell, Math.floor(fadeTop / 3 / cell) * cell);

  const cellsY = Math.ceil(h / cell);
  for (let cy = 0; cy < cellsY; cy++) {
    const py = cy * cell;
    const blockH = Math.min(cell, h - py);
    if (blockH <= 0) continue;

    let topFadeFactor = 1;
    if (py < fadeTop) {
      if (py < stepH) {
        topFadeFactor = 0.25;
      } else if (py < stepH * 2) {
        topFadeFactor = 0.5;
      } else {
        topFadeFactor = 0.75;
      }
    }

    for (let cx = 0; cx < totalCellsX; cx++) {
      const pxX = cx * cell;
      const distFromEdge = Math.min(cx, totalCellsX - 1 - cx);

      if (distFromEdge >= edgeCells) {
        // Flat mid-tone core inside (Band 3 adds subtle bright inner rim along edge of core)
        const coreThresh = topFadeFactor < 1 ? Math.round(16 * topFadeFactor) : 16;
        if (coreThresh >= 16 || bayerCellPass(cx, cy, coreThresh)) {
          ctx.globalAlpha = coreAlpha;
          const isBand3InnerRim = bandCount === 3 && distFromEdge === edgeCells;
          pxRect(ctx, pxX, py, cell, blockH, isBand3InnerRim ? pal.light : pal.mid);
        }
      } else {
        // Outer 2-cell-wide edge band: 2x2 ordered Bayer dither only
        const baseEdgeThresh =
          bandCount === 1
            ? distFromEdge === 0
              ? 2
              : 6
            : distFromEdge === 0
            ? 4
            : 10;
        const finalThresh = Math.min(12, Math.round(baseEdgeThresh * topFadeFactor));
        if (finalThresh > 0 && bayerCellPass(cx, cy, finalThresh)) {
          ctx.globalAlpha = edgeAlpha;
          const col = bandCount >= 2 && distFromEdge === 1 ? pal.light : pal.mid;
          pxRect(ctx, pxX, py, cell, blockH, col);
        }
      }
    }
  }

  ctx.globalAlpha = 1;
  spriteCache.set(key, canvas);
  return canvas;
}

// ==================== BAKED 7: 3x5 CODE STREAM GLYPHS ====================
function getCodeGlyphCanvas(ch: string, pal: TetherAnchorPalette): HTMLCanvasElement | null {
  const key = `code_glyph_v3|${pal.id}|${ch}`;
  const cached = spriteCache.get(key);
  if (cached) return cached;

  const pattern = UI_FONT_3X5[ch] ?? LOCAL_CODE_GLYPHS_3X5[ch];
  if (!pattern) return null;

  const made = makeArtCanvas(3, 5);
  if (!made) return null;
  const { canvas, ctx } = made;

  for (let gy = 0; gy < 5; gy++) {
    const row = pattern[gy];
    for (let gx = 0; gx < 3; gx++) {
      if (row[gx] === '1') {
        pxDot(ctx, gx, gy, pal.light);
      }
    }
  }

  spriteCache.set(key, canvas);
  return canvas;
}

// ==================== BAKED 8: HOVERING BRASS DIAMOND CAP (9x9 ART PX) ====================
export function getCapDiamondCanvas(pal: TetherAnchorPalette): HTMLCanvasElement | null {
  const key = `cap_diamond_v3|${pal.id}`;
  const cached = spriteCache.get(key);
  if (cached) return cached;

  // 9x9 diamond: 1px #0B1020 outline, brass facets, bright ivory core
  const pattern: readonly string[] = [
    '....o....',
    '...oHo...',
    '..oHHMo..',
    '.oHMIMMo.',
    'oHMIIIMDo',
    '.oMMIMDo.',
    '..oMMDo..',
    '...oDo...',
    '....o....',
  ];
  const colorMap: Record<string, string> = {
    o: OUTLINE,
    H: BRASS_HI,
    M: BRASS_MID,
    D: BRASS_DARK,
    I: pal.ivory,
  };

  const made = makeArtCanvas(9, 9);
  if (!made) return null;
  const { canvas, ctx } = made;
  for (let y = 0; y < 9; y++) {
    const row = pattern[y];
    for (let x = 0; x < 9; x++) {
      const ch = row[x];
      if (ch !== '.') {
        pxDot(ctx, x, y, colorMap[ch] ?? BRASS_MID);
      }
    }
  }

  spriteCache.set(key, canvas);
  return canvas;
}

// ==================== PIXEL UI LABEL PLATE ====================
function drawPixelLabelPlate(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  topY: number,
  artPx: number,
  textColor: string,
  borderAccent?: string
): void {
  const upper = text.toUpperCase();
  const textArtW = Math.max(0, upper.length * 4 - 1);
  const padX = 2;
  const padY = 1;
  const plateArtW = textArtW + padX * 2 + 2;
  const plateArtH = 5 + padY * 2 + 2;

  const x0 = Math.round(centerX - (plateArtW * artPx) * 0.5);
  const y0 = Math.round(topY);

  ctx.fillStyle = OUTLINE;
  ctx.fillRect(x0, y0, plateArtW * artPx, plateArtH * artPx);

  ctx.fillStyle = '#141B2D';
  ctx.fillRect(
    x0 + artPx,
    y0 + artPx,
    (plateArtW - 2) * artPx,
    (plateArtH - 2) * artPx
  );

  if (borderAccent) {
    ctx.fillStyle = borderAccent;
    ctx.globalAlpha = 0.55;
    ctx.fillRect(x0 + artPx, y0 + artPx, (plateArtW - 2) * artPx, artPx);
    ctx.globalAlpha = 1;
  }

  ctx.fillStyle = textColor;
  let gxCursor = x0 + (1 + padX) * artPx;
  const gyBase = y0 + (1 + padY) * artPx;
  for (let i = 0; i < upper.length; i++) {
    const glyph = UI_FONT_3X5[upper[i]];
    if (glyph) {
      for (let gy = 0; gy < 5; gy++) {
        const row = glyph[gy];
        for (let gx = 0; gx < 3; gx++) {
          if (row[gx] === '1') {
            ctx.fillRect(gxCursor + gx * artPx, gyBase + gy * artPx, artPx, artPx);
          }
        }
      }
    }
    gxCursor += 4 * artPx;
  }
}

// ==================== REUSABLE LIGHT PILLAR COLUMN HELPER ====================
export interface RenderLightPillarColumnParams {
  cx: number;
  baseY: number;
  heightArt: number;
  bandCount: 1 | 2 | 3;
  worldTime: number;
  artPx: number;
  reducedMotion?: boolean;
  beamHalfWArt?: number;
  palette?: TetherAnchorPalette;
}

/**
 * Renders the existing Tether Anchor vertical Light Pillar column (Bayer-dithered beam bands,
 * rising 3x5 code glyphs, and stepped ivory sparks) rising upward from `baseY`.
 */
export function renderTetherLightPillarColumn(
  ctx: CanvasRenderingContext2D,
  params: RenderLightPillarColumnParams
): void {
  const {
    cx,
    baseY,
    heightArt,
    bandCount,
    worldTime,
    artPx,
    reducedMotion = false,
    beamHalfWArt = BEAM_HALF_W_ART,
    palette = TETHER_TEAL_PALETTE,
  } = params;

  const px = Math.max(1, Math.floor(artPx));
  const cell = Math.max(1, Math.round(TETHER_ANCHOR_VISUAL_CONFIG.ditherCell));
  const hArt = Math.max(8, Math.round(heightArt / cell) * cell);
  const snapCx = Math.round(cx / px) * px;
  const snapBaseY = Math.round(baseY / px) * px;
  const beamTopY = snapBaseY - hArt * px;

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.shadowBlur = 0;

  const colCanvas = getColumnBandCanvas(palette, bandCount, hArt, beamHalfWArt);
  if (colCanvas) {
    const cw = colCanvas.width * px;
    const ch = colCanvas.height * px;
    ctx.drawImage(colCanvas, Math.round(snapCx - cw * 0.5), beamTopY, cw, ch);
  }

  const travelArt = Math.max(6, hArt - 8);
  const glyphCount = bandCount >= 3 ? 5 : bandCount === 2 ? 4 : 3;
  const hopTick = reducedMotion ? 0 : Math.floor(worldTime * 4);
  const lanes: readonly number[] = [-5, 2, -2, 3, -6];
  ctx.globalAlpha = bandCount >= 3 ? 0.88 : 0.75;
  for (let i = 0; i < glyphCount; i++) {
    const stepShift = (hopTick + i * 3) % Math.max(3, Math.floor(travelArt / 3));
    const charIdx = (i * 3 + (reducedMotion ? 0 : Math.floor((hopTick + i) / 3))) % CODE_STREAM_CHARS.length;
    const glyphCanvas = getCodeGlyphCanvas(CODE_STREAM_CHARS[charIdx], palette);
    if (!glyphCanvas) continue;
    const yOffsetArt = 3 + ((stepShift * 3) % travelArt);
    const gx = snapCx + lanes[i % lanes.length] * px;
    const gy = snapBaseY - (yOffsetArt + glyphCanvas.height) * px;
    ctx.drawImage(glyphCanvas, gx, gy, glyphCanvas.width * px, glyphCanvas.height * px);
  }
  ctx.globalAlpha = 1;

  if (!reducedMotion && hArt >= 14) {
    const sparkSize = px * 2;
    const baseStep = Math.floor(worldTime * 4);
    const sparkCount = bandCount >= 2 ? 4 : 2;
    for (let i = 0; i < sparkCount; i++) {
      const s = (baseStep + i * 2) % 6;
      const sy = Math.round((snapBaseY - (4 + (s / 6) * Math.max(6, hArt - 8)) * px) / px) * px;
      const side = i % 2 === 0 ? -1 : 1;
      const distArt = 5 + ((i * 2 + s) % 4);
      const sx = snapCx + (side * distArt - 1) * px;
      ctx.fillStyle = palette.ivory;
      ctx.fillRect(sx, sy, sparkSize, sparkSize);
    }
  }

  ctx.restore();
}

// ==================== PUBLIC RENDER ENTRYPOINT ====================
export interface RenderTetherAnchorParams {
  propId: string;
  pos: { x: number; y: number };
  radius: number;
  progress: number;
  holdDurationSec: number;
  arenaTopY: number;
  worldTime: number;
  artPx: number;
  purgeActive: boolean;
  reducedMotion: boolean;
  palette?: TetherAnchorPalette;
  radiusScale?: number;
  showSafeZoneOutline?: boolean;
  playerInside?: boolean;
  showLabel?: boolean;
  milestonePulseAgeSec?: number;
  variant?: 'extract' | 'descent';
}

/**
 * Renders the pixel-art Light Pillar Tether Anchor for extraction points & boss surge ring.
 * Returns the effective visual progress (identical to input progress in production;
 * only reflects Shift+T preview override in import.meta.env.DEV) so callers' progress
 * UI stays visually aligned when cycling dev states.
 */
export function renderPixelTetherAnchor(
  ctx: CanvasRenderingContext2D,
  params: RenderTetherAnchorParams
): { effectiveProgress: number; effectivePurge: boolean } {
  const {
    propId,
    pos,
    radius,
    progress,
    holdDurationSec,
    arenaTopY,
    worldTime,
    artPx,
    purgeActive,
    reducedMotion,
    palette,
    radiusScale,
    showSafeZoneOutline,
    playerInside,
    showLabel = true,
    milestonePulseAgeSec,
    variant = 'extract',
  } = params;

  const px = Math.max(1, Math.floor(artPx));
  let effProg = Math.max(0, Math.min(1, progress));
  let effPurge = purgeActive;
  let isDescent = variant === 'descent';

  if (import.meta.env.DEV) {
    const ov = getDevTetherAnchorOverride();
    if (ov === 'idle') {
      effProg = 0;
      effPurge = false;
    } else if (ov === 'p25') {
      effProg = 0.25;
      effPurge = false;
    } else if (ov === 'p50') {
      effProg = 0.5;
      effPurge = false;
    } else if (ov === 'p75') {
      effProg = 0.75;
      effPurge = false;
    } else if (ov === 'p95') {
      effProg = 0.95;
      effPurge = false;
    } else if (ov === 'purge') {
      effProg = Math.max(effProg, 0.35);
      effPurge = true;
    } else if (ov === 'descent') {
      isDescent = true;
      effPurge = false;
    }
  }

  const activePal =
    palette ??
    (effPurge
      ? TETHER_PURGE_PALETTE
      : isDescent
        ? TETHER_DESCENT_PALETTE
        : TETHER_TEAL_PALETTE);
  const cx = Math.round(pos.x / px) * px;
  const cy = Math.round(pos.y / px) * px;
  const rArt = Math.max(10, Math.round(radius / px));
  const emitterScale = radiusScale !== undefined ? Math.max(1, Math.min(1.6, radiusScale)) : 1;

  const isIdle = effProg <= 0.002;
  const isNearComplete = effProg >= NEAR_COMPLETE_THRESHOLD;
  const isDecaying = !isIdle && !isNearComplete && detectDecayState(propId, effProg);

  const cell = Math.max(1, Math.round(TETHER_ANCHOR_VISUAL_CONFIG.ditherCell));
  const beamHalfWArt =
    emitterScale === 1
      ? BEAM_HALF_W_ART
      : Math.max(BEAM_HALF_W_ART, Math.round((BEAM_HALF_W_ART * emitterScale) / cell) * cell);
  const beamIdleH = Math.round(BEAM_IDLE_HEIGHT_ART * emitterScale);
  const beamMidH = Math.round(BEAM_MID_HEIGHT_ART * emitterScale);
  const beamMaxH = Math.round(BEAM_MAX_HEIGHT_ART * emitterScale);

  // Beam height by progress:
  // - Extract: rises from ~24 idle -> ~48 at 50% -> ~72 at 95% (x emitterScale)
  // - Descent: starts fully raised (~72) at idle and lowers down to slightly above the floor (~16) at 100%
  const beamDescentFloorArt = Math.round(16 * emitterScale);
  const rawTargetArt = isDescent
    ? isIdle
      ? beamMaxH
      : isNearComplete
      ? beamDescentFloorArt
      : beamMaxH - effProg * (beamMaxH - beamDescentFloorArt)
    : isIdle
    ? beamIdleH
    : isNearComplete
    ? beamMaxH
    : effProg <= 0.5
    ? beamIdleH + (effProg / 0.5) * (beamMidH - beamIdleH)
    : beamMidH + ((effProg - 0.5) / 0.45) * (beamMaxH - beamMidH);

  const capHeadroomArt = 8;
  const beamBaseY = cy - 2 * px;
  const maxAllowedArt = Math.max(12, Math.floor((beamBaseY - arenaTopY) / px) - capHeadroomArt);
  const snappedTargetArt = Math.round(Math.min(beamMaxH, rawTargetArt) / cell) * cell;
  const beamHArt = Math.max(12, Math.min(snappedTargetArt, maxAllowedArt));
  const beamTopY = beamBaseY - beamHArt * px;

  // Band count: IDLE = 1, HOLDING/DECAY = 2, NEAR-COMPLETE = 3 (capped by maxBands)
  const maxB = Math.max(1, Math.min(3, Math.round(TETHER_ANCHOR_VISUAL_CONFIG.maxBands))) as 1 | 2 | 3;
  const rawBand: 1 | 2 | 3 = isDescent
    ? isNearComplete
      ? 3
      : 2
    : isNearComplete
    ? 3
    : isIdle
    ? 1
    : 2;
  const bandCount = Math.min(maxB, rawBand) as 1 | 2 | 3;

  // 12 Segment lights (clockwise 0..11; next segment half-lit while holding or decaying)
  const litFullCount = isNearComplete
    ? SEGMENT_COUNT
    : isIdle
    ? 0
    : Math.min(SEGMENT_COUNT, Math.floor(effProg * SEGMENT_COUNT));
  const showHalfSeg = !isIdle && !isNearComplete && litFullCount < SEGMENT_COUNT;

  // Brass cap motion: bob 1 art px @ 2 steps/sec normally; shake 1 art px @ 2 steps/sec in Purge (off in reducedMotion)
  const capStep2Hz = Math.floor(worldTime * 2) % 2;
  const capBobPx = !reducedMotion && !effPurge ? (capStep2Hz === 0 ? 0 : -px) : 0;
  const capShakePx = effPurge && !reducedMotion ? (capStep2Hz === 0 ? -px : px) : 0;

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.shadowBlur = 0;

  // 1. Ground: 1px dim-accent outline + single 2x2-dither band ~6 art px beyond it
  const glowCanvas = getGroundGlowCanvas(rArt, activePal);
  if (glowCanvas) {
    const gw = glowCanvas.width * px;
    const gh = glowCanvas.height * px;
    ctx.drawImage(glowCanvas, Math.round(cx - gw * 0.5), Math.round(cy - gh * 0.5), gw, gh);
  }

  // Optional Boss Surge safe-zone edge emphasis (inside = brighter rim; outside = dimmer dim-teal dotted cue)
  if (showSafeZoneOutline) {
    const pulseStep = reducedMotion ? 0 : Math.floor(worldTime * 3) % 2;
    const safeR = rArt * px;
    if (playerInside) {
      ctx.fillStyle = activePal.light;
      ctx.globalAlpha = pulseStep === 0 ? 0.72 : 0.92;
      drawPixelArcDots(ctx, cx, cy, safeR, 0, Math.PI * 2, px, px);
      if (!reducedMotion && pulseStep === 1) {
        ctx.globalAlpha = 0.34;
        drawPixelArcDots(ctx, cx, cy, safeR + px * 2, 0.12, Math.PI * 2 + 0.12, 14, px);
      }
      ctx.globalAlpha = 1;
    } else {
      ctx.fillStyle = activePal.mid;
      ctx.globalAlpha = pulseStep === 0 ? 0.34 : 0.48;
      drawPixelArcDots(ctx, cx, cy, safeR, 0, Math.PI * 2, 10, px);
      if (!reducedMotion && pulseStep === 1) {
        ctx.globalAlpha = 0.24;
        drawPixelArcDots(ctx, cx, cy, safeR + px * 2, 0.12, Math.PI * 2 + 0.12, 14, px);
      }
      ctx.globalAlpha = 1;
    }
  }

  // 2. Thickened 6 art px ring + dark floor + faint etched binary code ring
  const baseRing = getBaseRingCanvas(rArt);
  const ringDrawW = baseRing ? baseRing.width * px : (rArt * 2 + 2) * px;
  const ringDrawX = Math.round(cx - ringDrawW * 0.5);
  const ringDrawY = Math.round(cy - ringDrawW * 0.5);
  if (baseRing) {
    ctx.drawImage(baseRing, ringDrawX, ringDrawY, ringDrawW, ringDrawW);
  }

  // 3. Lit 12-segment ring overlays (clockwise on hold; counter-clockwise as progress decays)
  for (let i = 0; i < litFullCount; i++) {
    const seg = getSegmentCanvas(rArt, i, 'full', activePal);
    if (seg) {
      ctx.drawImage(seg, ringDrawX, ringDrawY, ringDrawW, ringDrawW);
    }
  }
  if (showHalfSeg) {
    const halfSeg = getSegmentCanvas(rArt, litFullCount, 'half', activePal);
    if (halfSeg) {
      ctx.drawImage(halfSeg, ringDrawX, ringDrawY, ringDrawW, ringDrawW);
    }
  }

  // Optional brief 0.5s one-shot 2x2-dither ring pulse at 25/50/75% milestones
  if (milestonePulseAgeSec !== undefined && milestonePulseAgeSec >= 0 && milestonePulseAgeSec <= 0.5) {
    if (reducedMotion) {
      if (milestonePulseAgeSec <= 0.35) {
        ctx.fillStyle = activePal.light;
        ctx.globalAlpha = 0.55;
        drawPixelArcDots(ctx, cx, cy, rArt * px, 0, Math.PI * 2, px * 2, px);
        ctx.globalAlpha = 1;
      }
    } else {
      const frac = Math.min(1, milestonePulseAgeSec / 0.5);
      const stepIdx = Math.min(3, Math.floor(frac * 4));
      const stepFrac = stepIdx / 3;
      const startRArt = Math.max(8, Math.round(8 * emitterScale));
      const pulseRArt = Math.round(startRArt + stepFrac * Math.max(4, rArt - 7 - startRArt));
      const ringThresh = stepIdx === 0 ? 14 : stepIdx === 1 ? 11 : stepIdx === 2 ? 8 : 5;
      ctx.fillStyle = stepIdx === 0 ? activePal.ivory : stepIdx <= 2 ? activePal.light : activePal.mid;
      ctx.globalAlpha = stepIdx <= 1 ? 0.85 : stepIdx === 2 ? 0.65 : 0.45;
      const cxArt = Math.round(cx / px);
      const cyArt = Math.round(cy / px);
      const x0 = cxArt - pulseRArt - 2;
      const x1 = cxArt + pulseRArt + 2;
      const y0 = cyArt - pulseRArt - 2;
      const y1 = cyArt + pulseRArt + 2;
      for (let ay = y0; ay <= y1; ay += cell) {
        for (let ax = x0; ax <= x1; ax += cell) {
          const dist = Math.hypot(ax + cell * 0.5 - cxArt, ay + cell * 0.5 - cyArt);
          if (Math.abs(dist - pulseRArt) <= 1.6 && bayerCellPass(Math.floor(ax / cell), Math.floor(ay / cell), ringThresh)) {
            ctx.fillRect(ax * px, ay * px, cell * px, cell * px);
          }
        }
      }
      ctx.globalAlpha = 1;
    }
  }

  // 4. Four diagonal brass lamps (45°, 135°, 225°, 315° on thickened ring centerline)
  const lampR = (rArt - 3.6) * px;
  const diag = Math.SQRT1_2;
  const corners: readonly (readonly [number, number])[] = [
    [1, -1],
    [1, 1],
    [-1, 1],
    [-1, -1],
  ];
  if (isDescent && !isIdle && !isDecaying && !reducedMotion) {
    // Active hold on Descent Lift: lamps chase around the brass rim
    const chaseIdx = Math.floor(worldTime * 3) % 4;
    corners.forEach(([sx, sy], idx) => {
      const mode: 'warm' | 'bright' | 'purge' = effPurge
        ? idx === chaseIdx
          ? 'bright'
          : 'purge'
        : idx === chaseIdx
          ? 'bright'
          : 'warm';
      const spr = getLampSprite(mode, activePal);
      if (!spr) return;
      const lw = spr.width * px;
      const lh = spr.height * px;
      const lx = Math.round((cx + sx * lampR * diag - lw * 0.5) / px) * px;
      const ly = Math.round((cy + sy * lampR * diag - lh * 0.5) / px) * px;
      ctx.drawImage(spr, lx, ly, lw, lh);
    });
  } else {
    const lampMode: 'warm' | 'bright' | 'purge' = effPurge
      ? 'purge'
      : isNearComplete
        ? 'bright'
        : 'warm';
    const lampSprite = getLampSprite(lampMode, activePal);
    if (lampSprite) {
      const lw = lampSprite.width * px;
      const lh = lampSprite.height * px;
      for (const [sx, sy] of corners) {
        const lx = Math.round((cx + sx * lampR * diag - lw * 0.5) / px) * px;
        const ly = Math.round((cy + sy * lampR * diag - lh * 0.5) / px) * px;
        ctx.drawImage(lampSprite, lx, ly, lw, lh);
      }
    }
  }

  if (isDescent) {
    // 5D. DESCENT LIFT inner platform: 3 concentric shrinking dithered squares + solid brass rim
    const halfBase = Math.max(9, Math.min(15, rArt - 8));
    const outerS = halfBase * 2 * px;
    const ox = Math.round(cx - outerS * 0.5);
    const oy = Math.round(cy - outerS * 0.5);
    // Solid brass rim + 1px #0B1020 outline (never reads as a pit/hole)
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(ox - px, oy - px, outerS + px * 2, outerS + px * 2);
    ctx.fillStyle = '#C9A24A';
    ctx.fillRect(ox, oy, outerS, outerS);
    ctx.fillStyle = activePal.mid;
    ctx.fillRect(ox + px, oy + px, outerS - px * 2, outerS - px * 2);

    const step3 = reducedMotion ? 0 : Math.floor(worldTime * 3) % 3;
    const collapsePx = !isIdle && !isDecaying ? Math.round(effProg * 3) * px : 0;
    const levels: ReadonlyArray<{ inset: number; fill: string; thresh: number }> = [
      { inset: 2, fill: '#601828', thresh: 12 },
      { inset: 5, fill: '#43111E', thresh: 10 },
      { inset: 8, fill: '#2B0C16', thresh: 8 },
    ];
    levels.forEach((lv, li) => {
      const animInset = (li === step3 ? 1 : 0) * px;
      const inPx = lv.inset * px + collapsePx + animInset;
      const s = outerS - inPx * 2;
      if (s < px * 4) return;
      const lx = Math.round(cx - s * 0.5);
      const ly = Math.round(cy - s * 0.5);
      // 2x2 Bayer dither fill darker toward center (zero gradients)
      ctx.fillStyle = lv.fill;
      for (let py = 0; py < s; py += cell * px) {
        for (let px0 = 0; px0 < s; px0 += cell * px) {
          if (bayerCellPass(Math.floor(px0 / (cell * px)), Math.floor(py / (cell * px)), lv.thresh)) {
            ctx.fillRect(lx + px0, ly + py, Math.min(cell * px, s - px0), Math.min(cell * px, s - py));
          }
        }
      }
      // Crisp inner platform square rim
      const rimCol = li === step3 ? activePal.ivory : '#C9A24A';
      ctx.fillStyle = OUTLINE;
      ctx.fillRect(lx - px, ly - px, s + px * 2, px);
      ctx.fillRect(lx - px, ly + s, s + px * 2, px);
      ctx.fillRect(lx - px, ly, px, s);
      ctx.fillRect(lx + s, ly, px, s);
      ctx.fillStyle = rimCol;
      ctx.fillRect(lx, ly, s, px);
      ctx.fillRect(lx, ly + s - px, s, px);
      ctx.fillRect(lx, ly, px, s);
      ctx.fillRect(lx + s - px, ly, px, s);
    });

    // 6D. Falling column (NO top cap; fades into the sky across 3 stepped dither bands)
    const colHalfW = beamHalfWArt * px;
    const colW = colHalfW * 2;
    const colLeft = Math.round(cx - colHalfW);
    const colH = beamHArt * px;
    const bandH = Math.max(px * 4, Math.round(colH * 0.14));
    for (let by = 0; by < colH; by += cell * px) {
      const distFromTop = by;
      const bandThresh =
        distFromTop < bandH
          ? 3
          : distFromTop < bandH * 2
            ? 7
            : distFromTop < bandH * 3
              ? 12
              : 16;
      const py = beamTopY + by;
      for (let bx = 0; bx < colW; bx += cell * px) {
        if (!bayerCellPass(Math.floor(bx / (cell * px)), Math.floor(by / (cell * px)), bandThresh)) {
          continue;
        }
        const edge = bx === 0 || bx >= colW - cell * px;
        ctx.fillStyle = edge ? activePal.mid : activePal.light;
        ctx.globalAlpha = edge ? 0.55 : bandCount >= 2 ? 0.34 : 0.22;
        ctx.fillRect(colLeft + bx, py, Math.min(cell * px, colW - bx), Math.min(cell * px, colH - by));
      }
    }
    ctx.globalAlpha = 1;

    // 7D. Falling glyph stream accelerating toward the ring + 2-frame ripple on impact
    const glyphCount = isIdle ? 3 : isNearComplete ? 6 : Math.min(6, 3 + Math.ceil(effProg * 3));
    const speedSteps = !isIdle && !isDecaying ? 5 : 3;
    const fallCycle = reducedMotion ? 0 : (worldTime * speedSteps) / 9;
    const xLanesArt: readonly number[] = [-5, 2, -2, 3, -6, 0];
    let rippleFrame: -1 | 0 | 1 = -1;
    for (let i = 0; i < glyphCount; i++) {
      const rawPhase = reducedMotion ? (i + 0.5) / glyphCount : (fallCycle + i / glyphCount) % 1;
      // Accelerating downward fall curve
      const eased = Math.pow(rawPhase, 1.75);
      const yOffsetArt = Math.round(eased * Math.max(8, beamHArt - 6));
      const charIdx = (i * 3 + (reducedMotion ? 0 : Math.floor(worldTime * 2) + i)) % CODE_STREAM_CHARS.length;
      const glyphCanvas = getCodeGlyphCanvas(CODE_STREAM_CHARS[charIdx], activePal);
      if (glyphCanvas) {
        const gx = cx + xLanesArt[i % xLanesArt.length] * px;
        const gy = beamTopY + yOffsetArt * px;
        ctx.globalAlpha = rawPhase < 0.2 ? 0.45 : 0.85;
        ctx.drawImage(glyphCanvas, gx, gy, glyphCanvas.width * px, glyphCanvas.height * px);
      }
      if (!reducedMotion && rawPhase > 0.88) {
        rippleFrame = rawPhase > 0.94 ? 1 : 0;
      }
    }
    ctx.globalAlpha = 1;

    // 2-frame surface ripple when a falling glyph strikes the ring platform
    if (!reducedMotion && rippleFrame >= 0) {
      const rr = (rippleFrame === 0 ? 4 : 8) * px;
      ctx.fillStyle = rippleFrame === 0 ? activePal.ivory : activePal.light;
      ctx.globalAlpha = rippleFrame === 0 ? 0.9 : 0.6;
      drawPixelArcDots(ctx, cx, cy, rr, 0, Math.PI * 2, px * 2, px);
      ctx.globalAlpha = 1;
    }

    // 8D. Three stacked down-pointing brass pixel chevrons ("v") riding down with the beam, pulsing top-to-bottom @ 3 steps/sec
    const activeChev = reducedMotion ? -1 : Math.floor(worldTime * 3) % 3;
    const chevOffsetBelowTopArt = Math.min(18, Math.max(6, Math.round(beamHArt * 0.25)));
    const chevGapArt = Math.max(4, Math.min(7, Math.floor((beamHArt - chevOffsetBelowTopArt - 5) / 2)));
    const chevStartY = Math.min(
      beamBaseY - (chevGapArt * 2 + 6) * px,
      beamTopY + chevOffsetBelowTopArt * px
    );
    for (let cIdx = 0; cIdx < 3; cIdx++) {
      const cyOff = chevStartY + cIdx * chevGapArt * px;
      const lit = reducedMotion || cIdx === activeChev;
      const fill = lit ? (reducedMotion ? '#C9A24A' : activePal.ivory) : '#C9A24A';
      const chevAlpha = lit ? 1 : 0.58;
      ctx.globalAlpha = chevAlpha;
      const armPts: ReadonlyArray<[number, number]> = [
        [-4, 0],
        [-3, 1],
        [-2, 2],
        [-1, 3],
        [0, 4],
        [1, 3],
        [2, 2],
        [3, 1],
        [4, 0],
      ];
      ctx.fillStyle = OUTLINE;
      for (const [ax, ay] of armPts) {
        ctx.fillRect(cx + ax * px - px, cyOff + ay * px - px, px * 3, px * 3);
      }
      ctx.fillStyle = fill;
      for (const [ax, ay] of armPts) {
        ctx.fillRect(cx + ax * px, cyOff + ay * px, px, px);
      }
    }
    ctx.globalAlpha = 1;
  } else {
    // 5. Center octagonal brass-trimmed emitter plate + core gem (scaled in whole art-pixel steps)
    const plateSizeArt = emitterScale === 1 ? 13 : Math.round(13 * emitterScale) | 1;
    const gemSizeArt = emitterScale === 1 ? 5 : Math.round(5 * emitterScale) | 1;
    const emitterSprite = getScaledEmitterPlateSprite(plateSizeArt);
    if (emitterSprite) {
      const ew = emitterSprite.width * px;
      const eh = emitterSprite.height * px;
      ctx.drawImage(emitterSprite, Math.round(cx - ew * 0.5), Math.round(cy - eh * 0.5), ew, eh);
    }
    const gemLevel: 'idle' | 'active' | 'near' = isNearComplete
      ? 'near'
      : isIdle
        ? 'idle'
        : 'active';
    const gemSprite = getScaledGemSprite(gemLevel, activePal, gemSizeArt);
    if (gemSprite) {
      const gw = gemSprite.width * px;
      const gh = gemSprite.height * px;
      ctx.drawImage(gemSprite, Math.round(cx - gw * 0.5), Math.round(cy - gh * 0.5), gw, gh);
    }

    // 6. Clean-edged vertical Light Pillar rising from emitter
    const colCanvas = getColumnBandCanvas(activePal, bandCount, beamHArt, beamHalfWArt);
    if (colCanvas) {
      const cw = colCanvas.width * px;
      const ch = colCanvas.height * px;
      ctx.drawImage(colCanvas, Math.round(cx - cw * 0.5), beamTopY, cw, ch);
    }

    // 7. Code stream inside beam (3x5 glyphs rising in stepped hops <= 3/sec; static in reducedMotion)
    const glyphCount = isIdle
      ? 2
      : isNearComplete
        ? 6
        : Math.min(5, 2 + Math.ceil(effProg * 3.5));
    const hopHz = isIdle || isDecaying ? 2 : 3;
    const hopTick = reducedMotion ? 0 : Math.floor(worldTime * hopHz);
    const travelArt = Math.max(8, beamHArt - 12);
    const baseLanes: readonly number[] = [-5, 2, -2, 3, -6, 0];
    const xLanesArt =
      emitterScale === 1 ? baseLanes : baseLanes.map((lane) => Math.round(lane * emitterScale));
    ctx.globalAlpha = isIdle ? 0.55 : isNearComplete ? 0.78 : 0.7;
    for (let i = 0; i < glyphCount; i++) {
      const stepShift = (hopTick + i * 3) % Math.max(4, Math.floor(travelArt / 3));
      const charIdx = (i * 3 + (reducedMotion ? 0 : Math.floor((hopTick + i) / 4))) % CODE_STREAM_CHARS.length;
      const glyphCanvas = getCodeGlyphCanvas(CODE_STREAM_CHARS[charIdx], activePal);
      if (!glyphCanvas) continue;
      const yOffsetArt = 5 + ((stepShift * 3) % travelArt);
      const gx = cx + xLanesArt[i % xLanesArt.length] * px;
      const gy = beamBaseY - (yOffsetArt + glyphCanvas.height) * px;
      ctx.drawImage(
        glyphCanvas,
        gx,
        gy,
        glyphCanvas.width * px,
        glyphCanvas.height * px
      );
    }
    ctx.globalAlpha = 1;

    // 8. Hovering brass diamond cap at beam top (only part lifting away with progress)
    const capSprite = getCapDiamondCanvas(activePal);
    if (capSprite) {
      const capW = capSprite.width * px;
      const capH = capSprite.height * px;
      const capX = Math.round(cx - capW * 0.5) + capShakePx;
      const capY = Math.round(beamTopY - capH * 0.5 - px) + capBobPx;
      ctx.drawImage(capSprite, capX, capY, capW, capH);
    }

    // 9. Stepped 2x2 ivory sparks (off in reducedMotion; quiet during decay)
    const sparkScale = Math.max(0, TETHER_ANCHOR_VISUAL_CONFIG.sparkRate);
    if (!reducedMotion && sparkScale > 0) {
      const sparkSize = px * 2;
      if (isNearComplete) {
        const sparkR = (rArt + 4) * px;
        const sparkCount = 8;
        for (let i = 0; i < sparkCount; i++) {
          const a = (i / sparkCount) * Math.PI * 2 - Math.PI * 0.5;
          const sx = Math.round((cx + Math.cos(a) * sparkR - sparkSize * 0.5) / px) * px;
          const sy = Math.round((cy + Math.sin(a) * sparkR - sparkSize * 0.5) / px) * px;
          ctx.fillStyle = activePal.ivory;
          ctx.fillRect(sx, sy, sparkSize, sparkSize);
        }
      } else if (isIdle) {
        const idleSec = Math.floor(worldTime * 2);
        if (idleSec % 2 === 0) {
          const side = Math.round((Math.floor(worldTime) % 2 === 0 ? -4 : 3) * emitterScale);
          const sy = beamBaseY - (9 + (Math.floor(worldTime) % 2) * 3) * px;
          const sx = cx + side * px;
          ctx.fillStyle = activePal.ivory;
          ctx.fillRect(sx, sy, sparkSize, sparkSize);
        }
      } else if (!isDecaying) {
        const baseCount = 2 + Math.floor(effProg * 4);
        const sparkCount = Math.max(1, Math.round(baseCount * sparkScale));
        const baseStep = Math.floor(worldTime * 3);
        const spanArt = Math.max(8, beamHArt - 10);
        for (let i = 0; i < sparkCount; i++) {
          const s = (baseStep + i * 2) % 6;
          const yFrac = s / 6;
          const sy = Math.round((beamBaseY - (5 + yFrac * spanArt) * px) / px) * px;
          const side = i % 2 === 0 ? -1 : 1;
          const distArt = Math.round((6 + ((i * 2 + s) % 4)) * emitterScale);
          const sx = cx + (side * distArt - 1) * px;
          ctx.fillStyle = activePal.ivory;
          ctx.fillRect(sx, sy, sparkSize, sparkSize);
        }
      }
    }
  }

  // 10. Small pixel-font label plate beneath the ring (exact copy & color tokens)
  if (showLabel) {
    const labelText =
      effProg > 0.01
        ? `EXTRACTING ${Math.round(effProg * 100)}%`
        : `EXTRACT (${holdDurationSec}s)`;
    drawPixelLabelPlate(
      ctx,
      labelText,
      cx,
      cy + radius + 3 * px,
      px,
      activePal.labelText,
      effPurge ? activePal.mid : undefined
    );
  }

  ctx.restore();

  return { effectiveProgress: effProg, effectivePurge: effPurge };
}
