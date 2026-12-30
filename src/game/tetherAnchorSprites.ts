/**
 * Pixel-art "Tether Anchor" sprite kit for the extraction beacon.
 *
 * VISUAL-ONLY HARD RULES:
 *   - Does not change any gameplay logic, interaction radius, hold duration,
 *     progress/decay math, banners, sounds, room placement, or save data.
 *   - Single art-pixel grid matching ARENA_ART_PIXEL_SIZE (artPx), integer
 *     positions, imageSmoothingEnabled = false, 1px #0B1020 outline on solid
 *     parts, zero smooth gradients/blur/soft glow (4x4 ordered Bayer dither only).
 *   - No looping effect steps faster than 3 steps/sec.
 *   - Enemy red (#FF3B5C) is never used; Purge uses the muted rose (#F43F5E) family.
 *   - Static parts (ground glow, ring, 12 segments, lamps, clamp, gem, cable
 *     segment, ceiling clip, column band masks) are baked once to offscreen
 *     canvases and blitted each frame.
 */

import { UI_FONT_3X5 } from './setPieceSprites';

/**
 * Visual grain & intensity tuning for the Tether Anchor.
 * Edit these values to adjust dither coarseness, max column bands, or spark rate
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
 * Designed so blue_beacon / red_beacon can opt into this kit later by passing
 * their own palette without duplicating geometry or animation code.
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

// ==================== CONSTANTS ====================
const SEGMENT_COUNT = 12;
const CABLE_DEFAULT_HEIGHT_ART = 72;
const COLUMN_HALF_W_ART = 14;
const COLUMN_FADE_TOP_ART = 20;
const NEAR_COMPLETE_THRESHOLD = 0.92;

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
export type DevTetherAnchorState = 'auto' | 'idle' | 'p25' | 'p50' | 'p75' | 'p95' | 'purge';

const DEV_STATE_ORDER: readonly DevTetherAnchorState[] = [
  'auto',
  'idle',
  'p25',
  'p50',
  'p75',
  'p95',
  'purge',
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

// ==================== BAKED 1: TIGHT GROUND GLOW (1PX RIM + 2x2 DITHER BAND) ====================
function getGroundGlowCanvas(rArt: number, pal: TetherAnchorPalette): HTMLCanvasElement | null {
  const cell = Math.max(1, Math.round(TETHER_ANCHOR_VISUAL_CONFIG.ditherCell));
  const key = `glow_v2|${pal.id}|${rArt}|c${cell}`;
  const cached = spriteCache.get(key);
  if (cached) return cached;

  const pad = 8;
  const rawSize = (rArt + pad) * 2 + 2;
  // Snap size to a multiple of ditherCell so 2x2 cells align cleanly around the center
  const size = Math.ceil(rawSize / cell) * cell;
  const made = makeArtCanvas(size, size);
  if (!made) return null;
  const { canvas, ctx } = made;
  const c = size * 0.5;

  // 1) Single 2x2-cell ordered Bayer dither band extending ~6 art px beyond the 1px rim.
  //    Evaluated and stamped in full cell x cell blocks so zero stray 1px specks appear.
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

  // 2) Clean solid 1-art-px outline ring in dim accent (pal.mid) right outside the base ring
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

// ==================== BAKED 2: BASE STEEL RING + CLEAN INNER FLOOR ====================
function getBaseRingCanvas(rArt: number): HTMLCanvasElement | null {
  const key = `base_ring_v2|${rArt}`;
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

      if (dist > rArt + 0.15) continue;

      // Outer 1px #0B1020 outline right at prop.radius
      if (dist >= rArt - 0.85) {
        pxDot(ctx, x, y, OUTLINE);
        continue;
      }

      // Clean steel ring band with 12 recessed dark segment channels (no extra dots)
      if (dist >= rArt - 4.8) {
        const ang = clockwiseAngleFromTop(dx, dy);
        const segLocal = ang % segStep;
        const frac = segLocal / segStep; // 0..1 within 30° slot
        const inSegSlot = dist >= rArt - 3.7 && dist <= rArt - 1.6 && frac >= 0.12 && frac <= 0.88;

        if (inSegSlot) {
          // Dark unlit segment well
          pxDot(ctx, x, y, STEEL_DARK);
        } else if (dist >= rArt - 1.85) {
          // One crisp 1px highlight on the top edge and one 1px dark line on the bottom edge
          pxDot(ctx, x, y, dy < 0 ? STEEL_HI : dy > 0 ? STEEL_DARK : STEEL_MID);
        } else if (frac < 0.08 || frac > 0.92) {
          // Crisp divider rib between adjacent segment lights
          pxDot(ctx, x, y, OUTLINE);
        } else {
          pxDot(ctx, x, y, STEEL_MID);
        }
        continue;
      }

      // Inner 1px #0B1020 rim separating steel ring from dark inner pit
      if (dist >= rArt - 5.7) {
        pxDot(ctx, x, y, OUTLINE);
        continue;
      }

      // Clean flat dark inner floor so the 12 segments, clamp, and gem read without noise
      pxDot(ctx, x, y, OUTLINE);
    }
  }

  spriteCache.set(key, canvas);
  return canvas;
}

// ==================== BAKED 3: 12 INDIVIDUAL RING SEGMENTS (FULL / HALF) ====================
function getSegmentCanvas(
  rArt: number,
  segIndex: number,
  state: 'full' | 'half',
  pal: TetherAnchorPalette
): HTMLCanvasElement | null {
  const key = `seg_v2|${pal.id}|${rArt}|${segIndex}|${state}`;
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
      if (dist < rArt - 3.7 || dist > rArt - 1.6) continue;

      const ang = clockwiseAngleFromTop(dx, dy);
      const idx = Math.floor(ang / segStep) % SEGMENT_COUNT;
      if (idx !== segIndex) continue;

      const frac = (ang % segStep) / segStep;
      if (frac < 0.12 || frac > 0.88) continue;

      if (state === 'half') {
        // Solid flat mid-tone fill for half-lit leading segment (no 1px speckle)
        pxDot(ctx, x, y, pal.mid);
      } else {
        // Full-lit: bright core with ivory center accent and mid rim
        const inCore =
          dist >= rArt - 3.2 && dist <= rArt - 2.1 && frac >= 0.24 && frac <= 0.76;
        if (inCore && Math.abs(frac - 0.5) < 0.13) {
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
function getLampSprite(
  mode: 'warm' | 'bright' | 'purge',
  pal: TetherAnchorPalette
): HTMLCanvasElement | null {
  const key = `lamp|${pal.id}|${mode}`;
  const cached = spriteCache.get(key);
  if (cached) return cached;

  const made = makeArtCanvas(5, 5);
  if (!made) return null;
  const { canvas, ctx } = made;

  // 1px #0B1020 outline bezel
  pxRect(ctx, 1, 0, 3, 5, OUTLINE);
  pxRect(ctx, 0, 1, 5, 3, OUTLINE);
  // Brass housing
  pxRect(ctx, 1, 1, 3, 3, BRASS_MID);
  pxDot(ctx, 1, 1, BRASS_HI);
  pxDot(ctx, 3, 3, BRASS_DARK);

  // Inner lamp lens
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

// ==================== BAKED 5: CENTER BRASS CLAMP BLOCK + GEM ====================
function getClampBlockSprite(): HTMLCanvasElement | null {
  const key = 'clamp_block';
  const cached = spriteCache.get(key);
  if (cached) return cached;

  const W = 13;
  const H = 13;
  const made = makeArtCanvas(W, H);
  if (!made) return null;
  const { canvas, ctx } = made;

  // Octagonal steel seat plate with 1px #0B1020 outline
  pxRect(ctx, 2, 0, 9, 13, OUTLINE);
  pxRect(ctx, 0, 2, 13, 9, OUTLINE);
  pxRect(ctx, 1, 1, 11, 11, OUTLINE);

  // Steel base plate interior
  pxRect(ctx, 2, 1, 9, 11, STEEL_DARK);
  pxRect(ctx, 1, 2, 11, 9, STEEL_DARK);
  pxRect(ctx, 2, 2, 9, 9, STEEL_MID);
  pxRect(ctx, 2, 2, 8, 1, STEEL_HI);
  pxRect(ctx, 2, 2, 1, 8, STEEL_HI);

  // Four heavy brass clamp jaws framing the center socket
  pxRect(ctx, 4, 1, 5, 3, OUTLINE);
  pxRect(ctx, 5, 2, 3, 1, BRASS_HI);
  pxRect(ctx, 4, 9, 5, 3, OUTLINE);
  pxRect(ctx, 5, 10, 3, 1, BRASS_DARK);
  pxRect(ctx, 1, 4, 3, 5, OUTLINE);
  pxRect(ctx, 2, 5, 1, 3, BRASS_MID);
  pxRect(ctx, 9, 4, 3, 5, OUTLINE);
  pxRect(ctx, 10, 5, 1, 3, BRASS_DARK);

  // Corner rivets
  pxDot(ctx, 2, 2, BRASS_HI);
  pxDot(ctx, 10, 2, BRASS_MID);
  pxDot(ctx, 2, 10, BRASS_MID);
  pxDot(ctx, 10, 10, BRASS_DARK);

  // Brass collar ring around center gem socket
  pxRect(ctx, 3, 3, 7, 7, OUTLINE);
  pxRect(ctx, 4, 4, 5, 5, BRASS_MID);
  pxDot(ctx, 4, 4, BRASS_HI);
  pxDot(ctx, 8, 8, BRASS_DARK);
  // Deep socket well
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

  // Diamond gem with 1px #0B1020 backing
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

// ==================== BAKED 6: BRAIDED CABLE SEGMENT (3PX PERIOD DIAGONAL BRAID) ====================
function getCableSegmentCanvas(): HTMLCanvasElement | null {
  const key = 'cable_tile_v2_8x6';
  const cached = spriteCache.get(key);
  if (cached) return cached;

  // 8 art px wide total: 1px #0B1020 outline on each side + 6 art px braided core.
  // Bolder 2-tone diagonal braid with a 3 art px vertical period and 1 highlight pixel/period.
  const W = 8;
  const H = 6;
  const pattern: readonly string[] = [
    'oHMdMMdo',
    'odMMdMMo',
    'oMdMMdMo',
    'oHMdMMdo',
    'odMMdMMo',
    'oMdMMdMo',
  ];
  const colorMap: Record<string, string> = {
    o: OUTLINE,
    d: STEEL_DARK,
    M: STEEL_MID,
    H: STEEL_HI,
  };

  const made = makeArtCanvas(W, H);
  if (!made) return null;
  const { canvas, ctx } = made;
  for (let y = 0; y < H; y++) {
    const row = pattern[y];
    for (let x = 0; x < W; x++) {
      pxDot(ctx, x, y, colorMap[row[x]] ?? STEEL_MID);
    }
  }

  spriteCache.set(key, canvas);
  return canvas;
}

// ==================== BAKED 7: BRASS CEILING CLIP (12x6 ART PX) ====================
function getCeilingClipCanvas(): HTMLCanvasElement | null {
  const key = 'ceiling_clip';
  const cached = spriteCache.get(key);
  if (cached) return cached;

  const W = 12;
  const H = 6;
  const made = makeArtCanvas(W, H);
  if (!made) return null;
  const { canvas, ctx } = made;

  // Top mounting bar (1px #0B1020 outline)
  pxRect(ctx, 0, 0, 12, 4, OUTLINE);
  pxRect(ctx, 1, 1, 10, 2, BRASS_MID);
  pxRect(ctx, 1, 1, 10, 1, BRASS_HI);
  pxDot(ctx, 1, 2, BRASS_DARK);
  pxDot(ctx, 10, 2, BRASS_DARK);
  // Mount rivets
  pxDot(ctx, 2, 1, OUTLINE);
  pxDot(ctx, 9, 1, OUTLINE);

  // Lower ferrule clamping the cable
  pxRect(ctx, 2, 3, 8, 3, OUTLINE);
  pxRect(ctx, 3, 4, 6, 1, STEEL_HI);
  pxDot(ctx, 5, 4, BRASS_HI);
  pxDot(ctx, 6, 4, BRASS_MID);

  spriteCache.set(key, canvas);
  return canvas;
}

// ==================== BAKED 8: CLEAN BEAM LIGHT COLUMN (3 BANDS MAX, 2x2 EDGE DITHER) ====================
/**
 * Builds a clean vertical light beam mask for band counts 1..3:
 *   - Solid flat mid-tone core inside (<= 50% opacity so nothing behind is hidden)
 *   - Ordered 2x2 Bayer dither strictly in a 2-cell-wide band along both outer edges
 *   - Top 20 art px fades out in 3 discrete 2x2-dithered steps.
 */
function getColumnBandCanvas(
  pal: TetherAnchorPalette,
  bandCount: 1 | 2 | 3,
  heightArt: number
): HTMLCanvasElement | null {
  const cell = Math.max(1, Math.round(TETHER_ANCHOR_VISUAL_CONFIG.ditherCell));
  const h = Math.max(8, Math.round(heightArt));
  const key = `col_v2|${pal.id}|${bandCount}|${h}|c${cell}`;
  const cached = spriteCache.get(key);
  if (cached) return cached;

  const halfCellsByBand: Record<1 | 2 | 3, number> = {
    1: 4, // IDLE: 8 cells wide (16 art px total)
    2: 5, // HOLDING: 10 cells wide (20 art px total)
    3: 6, // NEAR-COMPLETE: 12 cells wide (24 art px total)
  };
  const halfCells = Math.min(Math.floor(COLUMN_HALF_W_ART / cell), halfCellsByBand[bandCount]);
  const totalCellsX = Math.max(4, halfCells * 2);
  const W = totalCellsX * cell;
  const edgeCells = 2; // 2-cell-wide dithered band along both outer edges
  const coreAlpha = bandCount === 1 ? 0.32 : bandCount === 2 ? 0.42 : 0.48;
  const edgeAlpha = bandCount === 1 ? 0.36 : bandCount === 2 ? 0.46 : 0.50;

  const made = makeArtCanvas(W, h);
  if (!made) return null;
  const { canvas, ctx } = made;

  // Top 20 art px fade divided into 3 discrete vertical steps aligned to ditherCell rows
  const fadeTop = Math.min(COLUMN_FADE_TOP_ART, h);
  const stepH = Math.max(cell, Math.floor(fadeTop / 3 / cell) * cell);

  const cellsY = Math.ceil(h / cell);
  for (let cy = 0; cy < cellsY; cy++) {
    const py = cy * cell;
    const blockH = Math.min(cell, h - py);
    if (blockH <= 0) continue;

    // 3 discrete top-fade steps: 25%, 50%, 75%, then 100% solid core below fadeTop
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
        // Flat mid-tone core inside (translucent <= 50% so actors behind remain clear;
        // top 20 art px fades out via 3 discrete 2x2 Bayer steps)
        const coreThresh = topFadeFactor < 1 ? Math.round(16 * topFadeFactor) : 16;
        if (coreThresh >= 16 || bayerCellPass(cx, cy, coreThresh)) {
          ctx.globalAlpha = coreAlpha;
          const isInnerBorder =
            bandCount === 3 &&
            (distFromEdge === edgeCells || distFromEdge === edgeCells + 1);
          pxRect(ctx, pxX, py, cell, blockH, isInnerBorder ? pal.light : pal.mid);
        }
      } else {
        // Outer 2-cell-wide edge band: 2x2 Bayer dither only
        const baseEdgeThresh = distFromEdge === 0 ? 4 : 9;
        const finalThresh = Math.min(12, Math.round(baseEdgeThresh * topFadeFactor));
        if (finalThresh > 0 && bayerCellPass(cx, cy, finalThresh)) {
          ctx.globalAlpha = edgeAlpha;
          const col = distFromEdge === 1 && bandCount >= 2 ? pal.light : pal.mid;
          pxRect(ctx, pxX, py, cell, blockH, col);
        }
      }
    }
  }

  ctx.globalAlpha = 1;
  spriteCache.set(key, canvas);
  return canvas;
}

// ==================== BAKED 9: CLIMBING TICK SPRITE ====================
function getClimbingTickCanvas(pal: TetherAnchorPalette): HTMLCanvasElement | null {
  const key = `tick|${pal.id}`;
  const cached = spriteCache.get(key);
  if (cached) return cached;

  const made = makeArtCanvas(8, 3);
  if (!made) return null;
  const { canvas, ctx } = made;

  pxRect(ctx, 0, 2, 8, 1, OUTLINE);
  pxRect(ctx, 0, 1, 8, 1, pal.light);
  pxRect(ctx, 2, 0, 4, 2, pal.ivory);
  pxDot(ctx, 0, 1, pal.mid);
  pxDot(ctx, 7, 1, pal.mid);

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
  const plateArtW = textArtW + padX * 2 + 2; // +2 for 1px outline left/right
  const plateArtH = 5 + padY * 2 + 2; // 5px font + pad + 1px outline top/bottom

  const x0 = Math.round(centerX - (plateArtW * artPx) * 0.5);
  const y0 = Math.round(topY);

  // Outer 1px #0B1020 outline plate
  ctx.fillStyle = OUTLINE;
  ctx.fillRect(x0, y0, plateArtW * artPx, plateArtH * artPx);

  // Dark inner plate fill
  ctx.fillStyle = '#141B2D';
  ctx.fillRect(
    x0 + artPx,
    y0 + artPx,
    (plateArtW - 2) * artPx,
    (plateArtH - 2) * artPx
  );

  // Optional 1-art-px inner top accent hairline
  if (borderAccent) {
    ctx.fillStyle = borderAccent;
    ctx.globalAlpha = 0.55;
    ctx.fillRect(x0 + artPx, y0 + artPx, (plateArtW - 2) * artPx, artPx);
    ctx.globalAlpha = 1;
  }

  // Crisp 3x5 pixel UI glyphs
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
}

/**
 * Renders the pixel-art Tether Anchor for `extraction_beacon` inside the props pass.
 * Returns the effective visual progress (identical to input progress in production;
 * only reflects Shift+T preview override in import.meta.env.DEV) so the caller's
 * progress bar stays visually aligned when cycling dev states.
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
  } = params;

  const px = Math.max(1, Math.floor(artPx));
  let effProg = Math.max(0, Math.min(1, progress));
  let effPurge = purgeActive;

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
    }
  }

  const activePal = palette ?? (effPurge ? TETHER_PURGE_PALETTE : TETHER_TEAL_PALETTE);
  const cx = Math.round(pos.x / px) * px;
  const cy = Math.round(pos.y / px) * px;
  const rArt = Math.max(10, Math.round(radius / px));

  const isIdle = effProg <= 0.002;
  const isNearComplete = effProg >= NEAR_COMPLETE_THRESHOLD;
  const isDecaying = !isIdle && !isNearComplete && detectDecayState(propId, effProg);

  // Clamp cable height to never exceed the arena's top wall edge (reserving 6 art px for clip)
  const clipHArt = 6;
  const maxAllowedArt = Math.max(16, Math.floor((cy - arenaTopY) / px) - clipHArt);
  const cableHArt = Math.max(16, Math.min(CABLE_DEFAULT_HEIGHT_ART, maxAllowedArt));

  // Column band count: IDLE = 1 band, HOLDING/DECAY = 2 bands, NEAR-COMPLETE = 3 bands (capped by maxBands)
  const maxB = Math.max(1, Math.min(3, Math.round(TETHER_ANCHOR_VISUAL_CONFIG.maxBands))) as 1 | 2 | 3;
  const rawBand: 1 | 2 | 3 = isNearComplete ? 3 : isIdle ? 1 : 2;
  const bandCount = Math.min(maxB, rawBand) as 1 | 2 | 3;

  // Segment lights (clockwise 0..11; next segment half-lit while holding or decaying)
  const litFullCount = isNearComplete
    ? SEGMENT_COUNT
    : isIdle
    ? 0
    : Math.min(SEGMENT_COUNT, Math.floor(effProg * SEGMENT_COUNT));
  const showHalfSeg = !isIdle && !isNearComplete && litFullCount < SEGMENT_COUNT;

  // Purge stepped 1-art-px cable shake (2 steps/sec, off in reduced motion)
  const cableShakePx =
    effPurge && !reducedMotion ? (Math.floor(worldTime * 2) % 2 === 0 ? -px : px) : 0;

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.shadowBlur = 0;

  // 1. Tight ground glow (1px solid dim-accent rim + single 2x2-dithered outer band)
  const glowCanvas = getGroundGlowCanvas(rArt, activePal);
  if (glowCanvas) {
    const gw = glowCanvas.width * px;
    const gh = glowCanvas.height * px;
    ctx.drawImage(glowCanvas, Math.round(cx - gw * 0.5), Math.round(cy - gh * 0.5), gw, gh);
  }

  // 2. Clean steel ring + dark inner floor + top/bottom form lines + 12 segment wells
  const baseRing = getBaseRingCanvas(rArt);
  const ringDrawW = baseRing ? baseRing.width * px : (rArt * 2 + 2) * px;
  const ringDrawX = Math.round(cx - ringDrawW * 0.5);
  const ringDrawY = Math.round(cy - ringDrawW * 0.5);
  if (baseRing) {
    ctx.drawImage(baseRing, ringDrawX, ringDrawY, ringDrawW, ringDrawW);
  }

  // 3. Lit 12-segment ring overlays (clockwise; decays counter-clockwise cleanly)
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

  // 4. Four diagonal brass lamps (45°, 135°, 225°, 315° on steel ring centerline)
  const lampMode: 'warm' | 'bright' | 'purge' = effPurge
    ? 'purge'
    : isNearComplete
    ? 'bright'
    : 'warm';
  const lampSprite = getLampSprite(lampMode, activePal);
  if (lampSprite) {
    const lw = lampSprite.width * px;
    const lh = lampSprite.height * px;
    const lampR = (rArt - 2.6) * px;
    const diag = Math.SQRT1_2;
    const corners: readonly (readonly [number, number])[] = [
      [1, -1],
      [1, 1],
      [-1, 1],
      [-1, -1],
    ];
    for (const [sx, sy] of corners) {
      const lx = Math.round((cx + sx * lampR * diag - lw * 0.5) / px) * px;
      const ly = Math.round((cy + sy * lampR * diag - lh * 0.5) / px) * px;
      ctx.drawImage(lampSprite, lx, ly, lw, lh);
    }
  }

  // 5. Clean vertical light beam around the cable
  const colCanvas = getColumnBandCanvas(activePal, bandCount, cableHArt);
  const cableBaseY = cy - 2 * px;
  const cableTopY = cableBaseY - cableHArt * px;
  if (colCanvas) {
    const cw = colCanvas.width * px;
    const ch = colCanvas.height * px;
    ctx.drawImage(
      colCanvas,
      Math.round(cx - cw * 0.5) + cableShakePx,
      cableTopY,
      cw,
      ch
    );
  }

  // 6. Bold 3px-period braided steel cable rising from clamp + small brass ceiling clip
  const cableTile = getCableSegmentCanvas();
  if (cableTile) {
    const tw = cableTile.width * px;
    const th = cableTile.height * px;
    const cableX = Math.round(cx - tw * 0.5) + cableShakePx;
    for (let yOff = 0; yOff < cableHArt; yOff += cableTile.height) {
      const sliceArtH = Math.min(cableTile.height, cableHArt - yOff);
      const dstY = cableBaseY - (yOff + sliceArtH) * px;
      ctx.drawImage(
        cableTile,
        0,
        cableTile.height - sliceArtH,
        cableTile.width,
        sliceArtH,
        cableX,
        dstY,
        tw,
        sliceArtH * px
      );
    }
  }

  const clipCanvas = getCeilingClipCanvas();
  if (clipCanvas) {
    const cw = clipCanvas.width * px;
    const ch = clipCanvas.height * px;
    ctx.drawImage(
      clipCanvas,
      Math.round(cx - cw * 0.5) + cableShakePx,
      cableTopY - (clipHArt - 2) * px,
      cw,
      ch
    );
  }

  // 7. Climbing bright tick along cable (HOLDING only, max 3 hops/sec, off in reduced motion)
  if (!isIdle && !isNearComplete && !isDecaying && !reducedMotion) {
    const tickCanvas = getClimbingTickCanvas(activePal);
    if (tickCanvas) {
      const hopCount = Math.max(4, Math.floor((cableHArt - 8) / 8));
      const hopIdx = Math.floor(worldTime * 3) % hopCount;
      const tickY = cableBaseY - (6 + hopIdx * 8) * px;
      const tw = tickCanvas.width * px;
      const th = tickCanvas.height * px;
      ctx.drawImage(tickCanvas, Math.round(cx - tw * 0.5) + cableShakePx, tickY, tw, th);
    }
  }

  // 8. Center brass clamp block + glowing gem
  const clampSprite = getClampBlockSprite();
  if (clampSprite) {
    const cw = clampSprite.width * px;
    const ch = clampSprite.height * px;
    ctx.drawImage(clampSprite, Math.round(cx - cw * 0.5), Math.round(cy - ch * 0.5), cw, ch);
  }
  const gemLevel: 'idle' | 'active' | 'near' = isNearComplete
    ? 'near'
    : isIdle
    ? 'idle'
    : 'active';
  const gemSprite = getGemSprite(gemLevel, activePal);
  if (gemSprite) {
    const gw = gemSprite.width * px;
    const gh = gemSprite.height * px;
    ctx.drawImage(gemSprite, Math.round(cx - gw * 0.5), Math.round(cy - gh * 0.5), gw, gh);
  }

  // 9. Stepped sparks (2x2 art-px blocks in ivory, halved via sparkRate, off in reduced motion)
  const sparkScale = Math.max(0, TETHER_ANCHOR_VISUAL_CONFIG.sparkRate);
  if (!reducedMotion && sparkScale > 0) {
    const sparkSize = px * 2;
    if (isNearComplete) {
      // Near-complete: held expanding ring of 2x2 ivory sparks (12 * 0.5 = 6 sparks)
      const sparkR = (rArt + 3) * px;
      const sparkCount = Math.max(1, Math.round(12 * sparkScale));
      for (let i = 0; i < sparkCount; i++) {
        const a = (i / sparkCount) * Math.PI * 2 - Math.PI * 0.5;
        const sx = Math.round((cx + Math.cos(a) * sparkR - sparkSize * 0.5) / px) * px;
        const sy = Math.round((cy + Math.sin(a) * sparkR - sparkSize * 0.5) / px) * px;
        ctx.fillStyle = activePal.ivory;
        ctx.fillRect(sx, sy, sparkSize, sparkSize);
      }
    } else if (isIdle) {
      // Idle: 1 crisp 2x2 ivory spark rising stepped (cycle length scaled by sparkRate)
      const idleTick = Math.floor(worldTime * 3);
      const cycleLen = Math.max(4, Math.round(4 / Math.max(0.2, sparkScale)));
      const step = idleTick % cycleLen;
      if (step < 4) {
        const sy = cableBaseY - (10 + step * Math.floor((cableHArt - 20) / 4)) * px;
        const sx = cx + (step % 2 === 0 ? -5 : 3) * px + cableShakePx;
        ctx.fillStyle = activePal.ivory;
        ctx.fillRect(sx, sy, sparkSize, sparkSize);
      }
    } else if (!isDecaying) {
      // Holding: halved spark count (1 to 3 sparks at sparkRate = 0.5, max 3 steps/sec)
      const baseCount = 2 + Math.floor(effProg * 3.5);
      const sparkCount = Math.max(1, Math.round(baseCount * sparkScale));
      const baseStep = Math.floor(worldTime * 3);
      for (let i = 0; i < sparkCount; i++) {
        const s = (baseStep + i * 2) % 7;
        const yFrac = s / 7;
        const sy =
          Math.round((cableBaseY - (8 + yFrac * (cableHArt - 16)) * px) / px) * px;
        const side = i % 2 === 0 ? -1 : 1;
        const distArt = 6 + ((i * 3 + s) % 5);
        const sx = cx + (side * distArt - 1) * px + cableShakePx;
        ctx.fillStyle = activePal.ivory;
        ctx.fillRect(sx, sy, sparkSize, sparkSize);
      }
    }
  }

  // 10. Small pixel-font label plate beneath the ring (exact copy & color tokens)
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

  ctx.restore();

  return { effectiveProgress: effProg, effectivePurge: effPurge };
}
