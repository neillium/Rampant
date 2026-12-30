/**
 * Pixel-art sprites for cover obstacles, data crates, and corrupted terminals.
 *
 * VISUAL-ONLY HARD RULES:
 *   - Never changes collision shapes/sizes, prop positions, interaction radii,
 *     hold durations, loot, spawns, or gameplay RNG. Never edits sectorMap.ts.
 *   - Sprites fit exact collision footprints on sides and bottom; optional visual
 *     height extends upward only (<= 8 CSS px / 4 art px above footprint).
 *   - Deterministic variant hash from (sectorSeed, lairIndex, roomId, itemId, 'set-piece-variant').
 *   - Strictly on the arena art pixel grid (artPx = 2), 1px #0B1020 outline baked in,
 *     hard-edged 2px-offset flat shadow, zero gradients/blur/soft glow/AA,
 *     zero ctx.arc/ellipse/lineWidth fractions for sprites or crate/terminal rings.
 *   - Zero red (#FF3B5C). Color coding: steel/navy + lair edge trim on cover,
 *     amber/brass on data crates, obsidian + magenta/violet on corrupted terminals.
 */

import {
  getObstacleWorldPos,
  getPropWorldPos,
  SECTOR_TERMINAL_HOLD_SEC,
  type Direction,
  type LairIndex,
  type SectorObstacle,
  type SectorProp,
} from './sectorMap';
import type { DressingArenaRect } from './roomDressing';

const OUTLINE = '#0B1020';

// Desaturated steel/navy cover palette (NO amber, NO magenta, NO red)
const COVER = {
  deep: '#101727',
  dark: '#1A253A',
  mid: '#2B3D5B',
  light: '#435B80',
  hi: '#7A90AD',
  glassDark: '#1E3A52',
  glassMid: '#3A6E8C',
  glassHi: '#8FD0E8',
  coolLedA: '#38BDF8',
  coolLedB: '#5EEAD4',
  coolLedOff: '#23344D',
} as const;

const LAIR_TRIM: Record<
  LairIndex,
  { dark: string; mid: string; hi: string; extra: string }
> = {
  // Lair 1: Relay Wing — muted worn copper/brass edge trim & soot (distinct from bright amber crates)
  1: { dark: '#543A1B', mid: '#87602C', hi: '#B08442', extra: '#0E121D' },
  // Lair 2: Cryo Spire — frost rime & icy blue glass edge highlights
  2: { dark: '#37617A', mid: '#6CA6C2', hi: '#BEE8F7', extra: '#274961' },
  // Lair 3: Core Sanctum — fractured slate edge with faint violet hairlines & weeping dark coolant stain
  3: { dark: '#201936', mid: '#4E4185', hi: '#7C6BD6', extra: '#163348' },
};

// Crate (amber/brass) & Terminal (obsidian/magenta/violet) palettes
const CRATE_PAL = {
  padDark: '#1A1E2E',
  padEdge: '#363C52',
  bodyDark: '#2A2118',
  bodyMid: '#4A3823',
  brassDark: '#92400E',
  brassMid: '#D97706',
  brassLit: '#FBBF24',
  brassHi: '#FDE68A',
  glow: '#FEF08A',
  openedDark: '#1A1816',
  openedMid: '#3B3022',
  openedRim: '#78572B',
} as const;

const TERM_PAL = {
  padDark: '#141928',
  padEdge: '#302A4A',
  obsidianDeep: '#0E121E',
  obsidianDark: '#1C2236',
  obsidianMid: '#2D3552',
  obsidianHi: '#4B567D',
  screenBg: '#201030',
  violetDim: '#581C87',
  violetMid: '#A855F7',
  magenta: '#E879F9',
  magentaHi: '#F5D0FE',
  cable: '#3B2D54',
} as const;

// ==================== ISOLATED VARIANT HASH ====================
export function hashSetPieceVariant(
  sectorSeed: number,
  lairIndex: number,
  roomId: number,
  itemId: string,
  modulus: number
): number {
  const str = `${sectorSeed >>> 0}|${lairIndex}|${roomId}|${itemId}|set-piece-variant`;
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return modulus <= 1 ? 0 : (h >>> 0) % modulus;
}

// ==================== DEV-ONLY DIAGNOSTIC CONTROLS ====================
let devKeysInit = false;
let devFootprintsVisible = false;
let devVariantShift = 0;
let devLairOverride: 0 | 1 | 2 | 3 = 0; // 0 = auto (actual lair)
let devNotification: string | null = null;

function initDevSetPieceKeys(): void {
  if (!import.meta.env.DEV || devKeysInit || typeof window === 'undefined') return;
  devKeysInit = true;
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    if (e.key === 'F9') {
      e.preventDefault();
      devFootprintsVisible = !devFootprintsVisible;
      devNotification = `DEV: FOOTPRINTS ${devFootprintsVisible ? 'ON' : 'OFF'} (F9)`;
    } else if (e.shiftKey && e.code === 'Digit9') {
      e.preventDefault();
      devVariantShift = (devVariantShift + 1) % 5;
      devNotification = `DEV: COVER VARIANT +${devVariantShift}`;
    } else if (e.shiftKey && e.code === 'Digit0') {
      e.preventDefault();
      devLairOverride = ((devLairOverride + 1) % 4) as 0 | 1 | 2 | 3;
      devNotification =
        devLairOverride === 0
          ? 'DEV: COVER LAIR AUTO'
          : `DEV: COVER LAIR ${devLairOverride}`;
    }
  });
}

export function isSetPieceFootprintDebugEnabled(): boolean {
  if (!import.meta.env.DEV) return false;
  initDevSetPieceKeys();
  return devFootprintsVisible;
}

export function getSetPieceDevVariantShift(): number {
  if (!import.meta.env.DEV) return 0;
  initDevSetPieceKeys();
  return devVariantShift;
}

export function getEffectiveSetPieceLair(actual: LairIndex): LairIndex {
  if (!import.meta.env.DEV) return actual;
  initDevSetPieceKeys();
  return devLairOverride === 0 ? actual : devLairOverride;
}

export function consumeSetPieceDevNotification(): string | null {
  if (!import.meta.env.DEV) return null;
  initDevSetPieceKeys();
  const msg = devNotification;
  devNotification = null;
  return msg;
}

// ==================== SPRITE CANVAS CACHE & PIXEL HELPERS ====================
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

function pxRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  alpha = 1
): void {
  if (w <= 0 || h <= 0) return;
  ctx.fillStyle = color;
  if (alpha !== 1) ctx.globalAlpha = alpha;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  if (alpha !== 1) ctx.globalAlpha = 1;
}

function pxDot(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  color: string,
  alpha = 1
): void {
  ctx.fillStyle = color;
  if (alpha !== 1) ctx.globalAlpha = alpha;
  ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
  if (alpha !== 1) ctx.globalAlpha = 1;
}

/** Applies consistent Lair 1/2/3 edge-only flavoring onto an existing opaque silhouette. */
function applyLairEdgeFlavor(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  topRow: number,
  lair: LairIndex,
  seed: number
): void {
  const trim = LAIR_TRIM[lair];
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const isOpaque = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 200;

  if (lair === 1) {
    // Copper/worn brass corner trim + subtle top-lip scorch soot
    for (let y = topRow; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        if (!isOpaque(x, y)) continue;
        const nearBorder =
          !isOpaque(x - 1, y) ||
          !isOpaque(x + 1, y) ||
          !isOpaque(x, y - 1) ||
          !isOpaque(x, y + 1);
        if (nearBorder) continue; // keep 1px #0B1020 outer outline intact
        const edge2 =
          !isOpaque(x - 2, y) ||
          !isOpaque(x + 2, y) ||
          !isOpaque(x, y - 2) ||
          !isOpaque(x, y + 2);
        if (!edge2) continue;
        const inCorner = (x <= 4 || x >= w - 5) && (y <= topRow + 4 || y >= h - 5);
        if (inCorner) {
          pxDot(ctx, x, y, y <= topRow + 4 ? trim.hi : trim.mid);
        } else if (((x + y + seed) & 7) === 0) {
          pxDot(ctx, x, y, trim.extra, 0.72); // small scorch soot fleck
        } else if (((x * 3 + seed) % 9) === 0) {
          pxDot(ctx, x, y, trim.dark, 0.7);
        }
      }
    }
  } else if (lair === 2) {
    // Cryo frost rime along top-left edges + cool ice-blue rim pixels
    for (let y = topRow; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        if (!isOpaque(x, y)) continue;
        const nearBorder =
          !isOpaque(x - 1, y) ||
          !isOpaque(x + 1, y) ||
          !isOpaque(x, y - 1) ||
          !isOpaque(x, y + 1);
        if (nearBorder) continue;
        const topRim = !isOpaque(x, y - 2);
        const leftRim = !isOpaque(x - 2, y);
        const botRim = !isOpaque(x, y + 2);
        if (topRim && ((x + seed) % 3 !== 0)) {
          pxDot(ctx, x, y, x < w * 0.65 ? trim.hi : trim.mid);
        } else if (leftRim && ((y + seed) % 2 === 0)) {
          pxDot(ctx, x, y, trim.mid);
        } else if (botRim && ((x + seed) % 5 === 0)) {
          pxDot(ctx, x, y, trim.dark);
        }
      }
    }
  } else {
    // Lair 3: notched 1px fractures, faint violet static-tear hairlines on edges, weeping coolant stain at base
    for (let y = topRow; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        if (!isOpaque(x, y)) continue;
        const nearBorder =
          !isOpaque(x - 1, y) ||
          !isOpaque(x + 1, y) ||
          !isOpaque(x, y - 1) ||
          !isOpaque(x, y + 1);
        if (nearBorder) continue;
        const edge2 =
          !isOpaque(x - 2, y) ||
          !isOpaque(x + 2, y) ||
          !isOpaque(x, y - 2) ||
          !isOpaque(x, y + 2);
        if (edge2 && ((x * 5 + y * 3 + seed) % 11 === 0)) {
          pxDot(ctx, x, y, trim.hi, 0.85);
          if (x + 1 < w - 2 && isOpaque(x + 2, y)) {
            pxDot(ctx, x + 1, y, trim.mid, 0.8);
          }
        }
        // Weeping dark coolant stain near bottom rim
        if (y >= h - 4 && !isOpaque(x, y + 2) && ((x + seed) % 4 === 0)) {
          pxDot(ctx, x, y, trim.extra, 0.85);
          if (y - 1 > topRow + 1) pxDot(ctx, x, y - 1, trim.extra, 0.65);
        }
      }
    }
  }
}

// ==================== 1) BOX COVER SPRITES (22x26 ART PX -> 44x44 FOOTPRINT + 8PX HEIGHT ABOVE) ====================
// Box footprint sits at y = 4..25 (22 art px = 44 CSS px). Rows y = 0..3 add up to 8 CSS px height ABOVE only.
function getBoxSprite(variant: number, lair: LairIndex): HTMLCanvasElement | null {
  const key = `box|${variant}|${lair}`;
  const cached = spriteCache.get(key);
  if (cached) return cached;

  const W = 22;
  const H = 26; // footprint height = 22 (rows 4..25), top height = 4 (rows 0..3)
  const made = makeArtCanvas(W, H);
  if (!made) return null;
  const { canvas, ctx } = made;
  const trim = LAIR_TRIM[lair];

  if (variant === 0) {
    // 0: Stacked cargo crates (wide base crate y=9..25 + upper shifted crate y=1..14)
    pxRect(ctx, 0, 9, 22, 17, OUTLINE);
    pxRect(ctx, 1, 10, 20, 15, COVER.dark);
    pxRect(ctx, 1, 10, 20, 3, COVER.mid);
    pxRect(ctx, 2, 14, 18, 9, COVER.deep);
    pxRect(ctx, 3, 15, 16, 7, COVER.mid);
    // Vertical ribs & rivets
    pxRect(ctx, 6, 15, 1, 7, COVER.dark);
    pxRect(ctx, 15, 15, 1, 7, COVER.dark);
    pxRect(ctx, 2, 11, 2, 1, COVER.hi);
    pxRect(ctx, 18, 22, 2, 1, trim.mid);
    // Upper crate (slightly narrower, sits above footprint at y=1..14)
    pxRect(ctx, 3, 1, 15, 13, OUTLINE);
    pxRect(ctx, 4, 2, 13, 11, COVER.mid);
    pxRect(ctx, 4, 2, 13, 3, COVER.light);
    pxRect(ctx, 5, 3, 11, 1, COVER.hi);
    pxRect(ctx, 6, 6, 9, 5, COVER.dark);
    pxRect(ctx, 9, 7, 3, 3, trim.mid);
    pxRect(ctx, 4, 11, 13, 1, COVER.deep);
  } else if (variant === 1) {
    // 1: Generator unit with louver vent grille & top exhaust manifold
    // Top manifold (above footprint y=0..4)
    pxRect(ctx, 5, 0, 12, 5, OUTLINE);
    pxRect(ctx, 6, 1, 10, 3, COVER.mid);
    pxRect(ctx, 7, 1, 8, 1, COVER.hi);
    // Main chassis strictly in footprint (y=4..25)
    pxRect(ctx, 0, 4, 22, 22, OUTLINE);
    pxRect(ctx, 1, 5, 20, 20, COVER.dark);
    pxRect(ctx, 1, 5, 20, 4, COVER.mid);
    pxRect(ctx, 2, 6, 18, 2, COVER.light);
    // Recessed vent grille
    pxRect(ctx, 3, 11, 14, 11, COVER.deep);
    for (let gy = 12; gy <= 20; gy += 2) {
      pxRect(ctx, 4, gy, 12, 1, gy === 12 ? COVER.hi : COVER.light);
    }
    // Side intake collar & bolts
    pxRect(ctx, 18, 10, 3, 12, COVER.mid);
    pxRect(ctx, 19, 12, 1, 8, trim.mid);
    pxDot(ctx, 2, 23, COVER.hi);
    pxDot(ctx, 19, 23, COVER.hi);
  } else if (variant === 2) {
    // 2: Server-rack stub with vertical bay doors & cool cyan/mint status LEDs ONLY
    pxRect(ctx, 1, 1, 20, 25, OUTLINE);
    pxRect(ctx, 2, 2, 18, 23, COVER.dark);
    pxRect(ctx, 2, 2, 18, 4, COVER.mid);
    pxRect(ctx, 3, 3, 16, 1, COVER.hi);
    // Dual vertical rack bays
    pxRect(ctx, 3, 7, 7, 16, COVER.deep);
    pxRect(ctx, 12, 7, 7, 16, COVER.deep);
    for (let sy = 9; sy <= 20; sy += 3) {
      pxRect(ctx, 4, sy, 5, 1, COVER.mid);
      pxRect(ctx, 13, sy, 5, 1, COVER.mid);
    }
    // Cool-color-only tiny status pixels (cyan & mint, zero amber/magenta/red)
    pxDot(ctx, 5, 9, COVER.coolLedA);
    pxDot(ctx, 7, 12, COVER.coolLedB);
    pxDot(ctx, 14, 9, COVER.coolLedA);
    pxDot(ctx, 16, 15, COVER.coolLedOff);
    pxDot(ctx, 5, 18, COVER.coolLedB);
    // Side edge trim tabs
    pxRect(ctx, 2, 8, 1, 4, trim.mid);
    pxRect(ctx, 19, 8, 1, 4, trim.mid);
  } else if (variant === 3) {
    // 3: Heavy steel workbench with tools perched cleanly on top
    // Tools silhouette on benchtop (extending slightly above footprint y=1..6)
    pxRect(ctx, 3, 1, 5, 5, OUTLINE); // bench vise
    pxRect(ctx, 4, 2, 3, 3, COVER.hi);
    pxRect(ctx, 11, 2, 7, 3, OUTLINE); // wrench / caliper bar
    pxRect(ctx, 12, 3, 5, 1, COVER.hi);
    // Heavy tabletop (y=5..13)
    pxRect(ctx, 0, 5, 22, 9, OUTLINE);
    pxRect(ctx, 1, 6, 20, 7, COVER.mid);
    pxRect(ctx, 1, 6, 20, 2, COVER.light);
    pxRect(ctx, 2, 7, 18, 1, COVER.hi);
    pxRect(ctx, 2, 10, 18, 2, COVER.dark);
    // Legs & recessed under-shelf (y=14..25)
    pxRect(ctx, 1, 14, 20, 12, OUTLINE);
    pxRect(ctx, 2, 14, 3, 11, COVER.dark);
    pxRect(ctx, 17, 14, 3, 11, COVER.dark);
    pxRect(ctx, 5, 14, 12, 10, COVER.deep);
    pxRect(ctx, 5, 19, 12, 3, COVER.mid);
    pxRect(ctx, 7, 16, 4, 2, trim.mid); // tool tray box on lower shelf
  } else {
    // 4: Collapsed / buckled locker module
    pxRect(ctx, 0, 2, 22, 24, OUTLINE);
    pxRect(ctx, 1, 3, 20, 22, COVER.dark);
    pxRect(ctx, 1, 3, 20, 3, COVER.light);
    pxRect(ctx, 2, 4, 18, 1, COVER.hi);
    // Twin locker panels (right door sprung/skewed down by 1px)
    pxRect(ctx, 2, 7, 8, 16, COVER.mid);
    pxRect(ctx, 11, 8, 9, 15, COVER.mid);
    // Louver slits on left door
    pxRect(ctx, 4, 9, 4, 1, COVER.deep);
    pxRect(ctx, 4, 11, 4, 1, COVER.deep);
    pxRect(ctx, 4, 13, 4, 1, COVER.deep);
    // Sprung corner dark cavity on right locker
    pxRect(ctx, 13, 10, 5, 9, COVER.deep);
    pxRect(ctx, 14, 11, 3, 6, OUTLINE);
    // Bent hinge & handle tabs
    pxRect(ctx, 8, 14, 1, 3, trim.hi);
    pxRect(ctx, 12, 14, 1, 3, trim.mid);
  }

  applyLairEdgeFlavor(ctx, W, H, 1, lair, variant * 17 + 3);
  spriteCache.set(key, canvas);
  return canvas;
}

// ==================== 2) BARREL COVER SPRITES (PIXEL-CIRCLE FOOTPRINT, ZERO ARCS) ====================
function getBarrelShadowCanvas(radiusPx: number, artPx: number): HTMLCanvasElement | null {
  const artDiam = Math.max(14, Math.round((radiusPx * 2) / artPx));
  const key = `barrel_shadow|${artDiam}`;
  const cached = spriteCache.get(key);
  if (cached) return cached;

  const made = makeArtCanvas(artDiam, artDiam);
  if (!made) return null;
  const { canvas, ctx } = made;
  const r = artDiam * 0.5;
  ctx.fillStyle = OUTLINE;
  for (let y = 0; y < artDiam; y++) {
    for (let x = 0; x < artDiam; x++) {
      const dx = x + 0.5 - r;
      const dy = y + 0.5 - r;
      if (dx * dx + dy * dy <= r * r) {
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
  spriteCache.set(key, canvas);
  return canvas;
}

function getBarrelSprite(
  variant: number,
  lair: LairIndex,
  radiusPx: number,
  artPx: number
): HTMLCanvasElement | null {
  const artDiam = Math.max(14, Math.round((radiusPx * 2) / artPx));
  const topExt = 3; // 6 CSS px height strictly upward above circle top
  const key = `barrel|${variant}|${lair}|${artDiam}`;
  const cached = spriteCache.get(key);
  if (cached) return cached;

  const W = artDiam;
  const H = artDiam + topExt;
  const made = makeArtCanvas(W, H);
  if (!made) return null;
  const { canvas, ctx } = made;
  const trim = LAIR_TRIM[lair];

  const r = W * 0.5;
  const baseCy = topExt + r;
  const topCy = r; // shifted up by topExt for crisp 3/4 cylindrical depth

  const inBaseCircle = (x: number, y: number, rad = r): boolean => {
    const dx = x + 0.5 - r;
    const dy = y + 0.5 - baseCy;
    return dx * dx + dy * dy <= rad * rad;
  };
  const inTopCircle = (x: number, y: number, rad = r): boolean => {
    const dx = x + 0.5 - r;
    const dy = y + 0.5 - topCy;
    return dx * dx + dy * dy <= rad * rad;
  };
  // Union of cylindrical body slices from topCy..baseCy, strictly <= baseCircle on lower half & sides!
  const inCylinder = (x: number, y: number): boolean => {
    if (y >= baseCy) return inBaseCircle(x, y);
    if (y <= topCy) return inTopCircle(x, y);
    // Vertical wall between topCy and baseCy: width equals exact circle span
    return Math.abs(x + 0.5 - r) <= r;
  };

  // Fill pixel silhouette and bake 1px #0B1020 outline inside the strict footprint mask
  const mask: boolean[][] = [];
  for (let y = 0; y < H; y++) {
    const row: boolean[] = [];
    for (let x = 0; x < W; x++) {
      row.push(inCylinder(x, y));
    }
    mask.push(row);
  }

  const isFilled = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < W && y < H && mask[y][x];

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (!mask[y][x]) continue;
      const onEdge =
        !isFilled(x - 1, y) ||
        !isFilled(x + 1, y) ||
        !isFilled(x, y - 1) ||
        !isFilled(x, y + 1);
      if (onEdge) {
        pxDot(ctx, x, y, OUTLINE);
        continue;
      }

      if (variant === 3) {
        // Variant 3: Cluster of 2 small strapped mini-drums strictly inside main circle mask
        const c1x = r - r * 0.42;
        const c1y = topCy + topExt * 0.45 + 1;
        const c2x = r + r * 0.36;
        const c2y = baseCy + r * 0.12 - 1;
        const subR = r * 0.52;
        const d1 = Math.hypot(x + 0.5 - c1x, y + 0.5 - c1y);
        const d2 = Math.hypot(x + 0.5 - c2x, y + 0.5 - c2y);
        if (d2 <= subR) {
          if (d2 > subR - 1.2) pxDot(ctx, x, y, OUTLINE);
          else if (d2 < subR - 2.6) pxDot(ctx, x, y, y < c2y ? COVER.mid : COVER.dark);
          else pxDot(ctx, x, y, trim.mid);
          if (Math.hypot(x + 0.5 - c2x, y + 0.5 - c2y) < 1.8) pxDot(ctx, x, y, COVER.hi);
        } else if (d1 <= subR) {
          if (d1 > subR - 1.2) pxDot(ctx, x, y, OUTLINE);
          else if (d1 < subR - 2.6) pxDot(ctx, x, y, y < c1y ? COVER.light : COVER.mid);
          else pxDot(ctx, x, y, trim.hi);
          if (Math.hypot(x + 0.5 - c1x, y + 0.5 - c1y) < 1.8) pxDot(ctx, x, y, COVER.hi);
        } else {
          // Steel tie bracket bridging the two mini-drums
          const inBridge = Math.abs(x + 0.5 - r) <= r * 0.45 && Math.abs(y + 0.5 - (topCy + baseCy) * 0.5) <= 2.5;
          pxDot(ctx, x, y, inBridge ? COVER.dark : COVER.deep);
        }
        continue;
      }

      // Standard upright drum shading (top cap around topCy + vertical body wall below)
      const inCap = inTopCircle(x, y, r - 1.2);
      if (inCap) {
        const capDist = Math.hypot(x + 0.5 - r, y + 0.5 - topCy);
        if (capDist > r - 2.6) {
          pxDot(ctx, x, y, y < topCy ? trim.hi : trim.mid);
        } else if (capDist > r - 3.9) {
          pxDot(ctx, x, y, OUTLINE);
        } else {
          pxDot(ctx, x, y, y < topCy ? COVER.mid : COVER.dark);
        }
      } else {
        // Cylindrical front wall with stepped horizontal hoops & vertical highlight
        const relX = (x + 0.5 - r) / Math.max(1, r);
        const shade = relX < -0.25 ? COVER.light : relX < 0.25 ? COVER.mid : COVER.dark;
        pxDot(ctx, x, y, shade);
      }
    }
  }

  // Variant-specific pixel details strictly inside the mask
  const cx = Math.floor(r);
  if (variant === 0) {
    // 0: Coolant tank — twin metal hoops & cool sight-glass strip
    const bandY1 = Math.floor(baseCy - 1);
    const bandY2 = Math.floor(baseCy + Math.max(2, r * 0.4));
    for (let x = 2; x < W - 2; x++) {
      if (isFilled(x, bandY1) && isFilled(x, bandY1 + 1)) pxDot(ctx, x, bandY1, trim.mid);
      if (isFilled(x, bandY2) && isFilled(x, bandY2 + 1)) pxDot(ctx, x, bandY2, trim.dark);
    }
    pxRect(ctx, cx - 1, Math.floor(baseCy - 2), 2, 5, OUTLINE);
    pxRect(ctx, cx - 1, Math.floor(baseCy - 1), 2, 3, COVER.glassHi);
  } else if (variant === 1) {
    // 1: Pump housing — 4-spoke pixel valve wheel on top cap + side flange
    const wy = Math.floor(topCy);
    pxRect(ctx, cx - 3, wy - 1, 7, 3, OUTLINE);
    pxRect(ctx, cx - 1, wy - 3, 3, 7, OUTLINE);
    pxRect(ctx, cx - 2, wy, 5, 1, COVER.hi);
    pxRect(ctx, cx, wy - 2, 1, 5, COVER.hi);
    pxDot(ctx, cx, wy, trim.hi);
  } else if (variant === 2) {
    // 2: Capacitor drum — vertical heat-sink ribs + cool cyan top pins
    for (let rx = cx - 5; rx <= cx + 5; rx += 3) {
      for (let ry = Math.floor(topCy + r * 0.55); ry < H - 3; ry++) {
        if (isFilled(rx, ry) && isFilled(rx, ry + 1)) {
          pxDot(ctx, rx, ry, OUTLINE);
          if (isFilled(rx + 1, ry)) pxDot(ctx, rx + 1, ry, COVER.hi);
        }
      }
    }
    pxDot(ctx, cx - 2, Math.floor(topCy), COVER.coolLedA);
    pxDot(ctx, cx + 2, Math.floor(topCy), COVER.coolLedA);
  }

  applyLairEdgeFlavor(ctx, W, H, 0, lair, variant * 23 + 5);
  spriteCache.set(key, canvas);
  return canvas;
}

// ==================== 3) WALL COVER SPRITES (50x12 TRANSPOSED TO 12x50) ====================
// Pixel tokens for transposable 50x12 horizontal map:
// 'o' outline, 'd' deep, 'k' dark, 'm' mid, 'l' light, 'h' hi,
// 't' lair trim mid, 'T' lair trim hi, 'g' glass dark/mid, 'G' glass hi
function buildHorizontalWallGrid(variant: number, lair: LairIndex): string[][] {
  const W = 50;
  const H = 12;
  const grid: string[][] = Array.from({ length: H }, () => Array(W).fill('k'));

  // Outer 1px outline baked strictly inside 50x12
  for (let x = 0; x < W; x++) {
    grid[0][x] = 'o';
    grid[H - 1][x] = 'o';
  }
  for (let y = 0; y < H; y++) {
    grid[y][0] = 'o';
    grid[y][W - 1] = 'o';
  }

  // Top & bottom inner bevels
  for (let x = 1; x < W - 1; x++) {
    grid[1][x] = 'l';
    grid[2][x] = 'm';
    grid[H - 2][x] = 'd';
  }

  if (variant === 0) {
    // 0: Salvage barricade of overlapping armored hull plates & bolted ribs
    for (let x = 1; x < W - 1; x++) {
      const seg = Math.floor((x - 1) / 12);
      const local = (x - 1) % 12;
      if (local === 0 && x > 2) {
        for (let y = 1; y < H - 1; y++) grid[y][x] = 'o';
      } else {
        for (let y = 3; y < H - 2; y++) {
          grid[y][x] = seg % 2 === 0 ? 'm' : 'k';
        }
        if (local === 2 || local === 9) {
          grid[3][x] = 'h';
          grid[H - 3][x] = 't';
        }
      }
    }
    // End stanchion trim plates
    for (let y = 2; y < H - 2; y++) {
      grid[y][2] = 't';
      grid[y][W - 3] = 't';
    }
  } else if (variant === 1) {
    // 1: Twin parallel pipe-bundle barrier with 4 heavy clamp collars
    for (let x = 1; x < W - 1; x++) {
      grid[3][x] = 'h';
      grid[4][x] = 'm';
      grid[5][x] = 'o';
      grid[6][x] = 'h';
      grid[7][x] = 'm';
      grid[8][x] = 'd';
    }
    const collars = [4, 16, 32, 44];
    for (const cx of collars) {
      for (let dx = -1; dx <= 1; dx++) {
        for (let y = 1; y < H - 1; y++) {
          grid[y][cx + dx] = dx === 0 ? 't' : 'o';
        }
        grid[2][cx] = 'T';
      }
    }
  } else if (variant === 2) {
    // 2: Cable-spool run (coiled industrial conduit trough between end clamps)
    for (let x = 1; x < W - 1; x++) {
      for (let y = 2; y < H - 2; y++) grid[y][x] = 'd';
    }
    for (let x = 6; x < W - 6; x++) {
      const ripple = x % 3 === 0 ? 'l' : 'm';
      grid[4][x] = ripple;
      grid[5][x] = 'k';
      grid[6][x] = ripple;
      grid[7][x] = 'k';
    }
    // Tie straps across the cables
    for (const sx of [13, 25, 36]) {
      for (let y = 2; y < H - 2; y++) {
        grid[y][sx] = 'o';
        grid[y][sx + 1] = 'T';
      }
    }
    // End stanchions
    for (let x = 1; x <= 5; x++) {
      for (let y = 1; y < H - 1; y++) {
        grid[y][x] = x === 5 ? 'o' : 'm';
        grid[y][W - 1 - x] = x === 5 ? 'o' : 'm';
      }
    }
  } else {
    // 3: Glass-paneled barrier (reinforced ribs + 3 blue-glass bays; extra crisp in Lair 2)
    for (let x = 1; x < W - 1; x++) {
      const inBay =
        (x >= 5 && x <= 15) || (x >= 19 && x <= 30) || (x >= 34 && x <= 44);
      if (inBay) {
        grid[2][x] = 'o';
        grid[3][x] = lair === 2 ? 'G' : 'g';
        grid[4][x] = (x + 1) % 4 === 0 ? 'G' : 'g';
        grid[5][x] = 'g';
        grid[6][x] = lair === 2 ? 'G' : 'g';
        grid[7][x] = 'd';
        grid[8][x] = 'o';
      } else {
        for (let y = 2; y < H - 2; y++) {
          grid[y][x] = y < 4 ? 'l' : 'm';
        }
        grid[5][x] = 't';
      }
    }
  }

  return grid;
}

function resolveWallTokenColor(ch: string, lair: LairIndex): string {
  const trim = LAIR_TRIM[lair];
  switch (ch) {
    case 'o':
      return OUTLINE;
    case 'd':
      return COVER.deep;
    case 'k':
      return COVER.dark;
    case 'm':
      return COVER.mid;
    case 'l':
      return COVER.light;
    case 'h':
      return COVER.hi;
    case 't':
      return trim.mid;
    case 'T':
      return trim.hi;
    case 'g':
      return lair === 2 ? COVER.glassMid : COVER.glassDark;
    case 'G':
      return COVER.glassHi;
    default:
      return COVER.dark;
  }
}

function getWallSprite(
  variant: number,
  lair: LairIndex,
  vertical: boolean
): HTMLCanvasElement | null {
  const key = `wall|${variant}|${lair}|${vertical ? 'v' : 'h'}`;
  const cached = spriteCache.get(key);
  if (cached) return cached;

  const hGrid = buildHorizontalWallGrid(variant, lair);
  const srcH = hGrid.length; // 12
  const srcW = hGrid[0].length; // 50
  const bodyW = vertical ? srcH : srcW; // 12 or 50
  const bodyH = vertical ? srcW : srcH; // 50 or 12
  const topLip = 2; // 4 CSS px upward visual bevel strictly within width (zero side overhang)

  const made = makeArtCanvas(bodyW, bodyH + topLip);
  if (!made) return null;
  const { canvas, ctx } = made;
  const trim = LAIR_TRIM[lair];

  // Crisp 2-art-px upward top bevel crest strictly along [0..bodyW-1], y=0..1
  pxRect(ctx, 0, 0, bodyW, 2, OUTLINE);
  pxRect(ctx, 1, 1, bodyW - 2, 1, lair === 2 ? trim.hi : COVER.light);

  // Draw transposed (if vertical) or direct (if horizontal) matrix at y = topLip..topLip+bodyH-1
  for (let y = 0; y < bodyH; y++) {
    for (let x = 0; x < bodyW; x++) {
      const ch = vertical ? hGrid[x][y] : hGrid[y][x];
      pxDot(ctx, x, y + topLip, resolveWallTokenColor(ch, lair));
    }
  }

  // Re-ensure clean readable top bevel highlight on vertical bar after transpose
  if (vertical) {
    for (let x = 1; x < bodyW - 1; x++) {
      pxDot(ctx, x, topLip + 1, COVER.light);
    }
  }

  applyLairEdgeFlavor(ctx, bodyW, bodyH + topLip, topLip, lair, variant * 31 + (vertical ? 7 : 0));
  spriteCache.set(key, canvas);
  return canvas;
}

export function renderPixelCoverObstacles(
  ctx: CanvasRenderingContext2D,
  arena: DressingArenaRect,
  obstacles: readonly SectorObstacle[],
  artPx: number,
  sectorSeed: number,
  actualLair: LairIndex,
  roomId: number
): void {
  if (obstacles.length === 0) return;
  const lair = getEffectiveSetPieceLair(actualLair);
  const vShift = getSetPieceDevVariantShift();

  ctx.save();
  ctx.imageSmoothingEnabled = false;

  for (const obs of obstacles) {
    const pos = getObstacleWorldPos(arena, obs);
    const cx = Math.round(pos.x);
    const cy = Math.round(pos.y);

    if (obs.kind === 'box') {
      const w = obs.w ?? 44;
      const h = obs.h ?? 44;
      const left = Math.round(cx - w * 0.5);
      const top = Math.round(cy - h * 0.5);
      const variant = (hashSetPieceVariant(sectorSeed, lair, roomId, obs.id, 5) + vShift) % 5;
      const sprite = getBoxSprite(variant, lair);

      // Hard-edged 2px-offset flat shadow (footprint rect only)
      ctx.fillStyle = OUTLINE;
      ctx.globalAlpha = 0.44;
      ctx.fillRect(left + 2, top + 2, w, h);
      ctx.globalAlpha = 1;

      if (sprite) {
        const extraTopCss = (sprite.height - Math.round(h / artPx)) * artPx;
        ctx.drawImage(sprite, left, top - extraTopCss, w, h + extraTopCss);
      }
    } else if (obs.kind === 'barrel') {
      const r = obs.radius ?? 20;
      const diam = r * 2;
      const left = Math.round(cx - r);
      const top = Math.round(cy - r);
      const variant = (hashSetPieceVariant(sectorSeed, lair, roomId, obs.id, 4) + vShift) % 4;
      const shadow = getBarrelShadowCanvas(r, artPx);
      const sprite = getBarrelSprite(variant, lair, r, artPx);

      if (shadow) {
        ctx.globalAlpha = 0.44;
        ctx.drawImage(shadow, left + 2, top + 2, diam, diam);
        ctx.globalAlpha = 1;
      }
      if (sprite) {
        const extraTopCss = Math.round((sprite.height - sprite.width) * artPx);
        ctx.drawImage(sprite, left, top - extraTopCss, diam, diam + extraTopCss);
      }
    } else {
      const w = obs.w ?? 100;
      const h = obs.h ?? 24;
      const vertical = h > w;
      const left = Math.round(cx - w * 0.5);
      const top = Math.round(cy - h * 0.5);
      const variant = (hashSetPieceVariant(sectorSeed, lair, roomId, obs.id, 4) + vShift) % 4;
      const sprite = getWallSprite(variant, lair, vertical);

      // Hard-edged 2px-offset flat shadow
      ctx.fillStyle = OUTLINE;
      ctx.globalAlpha = 0.46;
      ctx.fillRect(left + 2, top + 2, w, h);
      ctx.globalAlpha = 1;

      if (sprite) {
        const baseArtH = vertical ? 50 : 12;
        const extraTopCss = (sprite.height - baseArtH) * artPx;
        ctx.drawImage(sprite, left, top - extraTopCss, w, h + extraTopCss);
      }
    }
  }

  ctx.restore();
}

// ==================== 4) PIXEL DASHED RING + PIXEL UI FONT + PROGRESS SEGMENTS ====================
function getPixelDashedRingCanvas(
  kindKey: string,
  radiusPx: number,
  artPx: number,
  ringColor: string,
  dashOnPx: number,
  dashOffPx: number
): HTMLCanvasElement | null {
  const rArt = Math.max(4, Math.round(radiusPx / artPx));
  const diamArt = rArt * 2 + 2;
  const key = `ring|${kindKey}|${rArt}|${artPx}|${ringColor}`;
  const cached = spriteCache.get(key);
  if (cached) return cached;

  const made = makeArtCanvas(diamArt, diamArt);
  if (!made) return null;
  const { canvas, ctx } = made;
  const c = diamArt * 0.5;
  const period = dashOnPx + dashOffPx;

  // Faint Bayer-dithered interior floor tint inside exact radius (NO arcs, NO gradients)
  ctx.fillStyle = ringColor;
  ctx.globalAlpha = 0.08;
  for (let y = 0; y < diamArt; y++) {
    for (let x = 0; x < diamArt; x++) {
      const dx = x + 0.5 - c;
      const dy = y + 0.5 - c;
      const dist = Math.hypot(dx, dy);
      if (dist <= rArt - 1 && ((x + y) & 1) === 0) {
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }

  // Pixel-stepped dashed outer ring matching exact radius
  ctx.globalAlpha = 0.58;
  for (let y = 0; y < diamArt; y++) {
    for (let x = 0; x < diamArt; x++) {
      const dx = x + 0.5 - c;
      const dy = y + 0.5 - c;
      const dist = Math.hypot(dx, dy);
      if (dist >= rArt - 0.85 && dist <= rArt + 0.35) {
        const arcLen = ((Math.atan2(dy, dx) + Math.PI) * rArt) | 0;
        if (arcLen % period < dashOnPx) {
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
  }
  ctx.globalAlpha = 1;
  spriteCache.set(key, canvas);
  return canvas;
}

export const UI_FONT_3X5: Record<string, readonly string[]> = {
  '0': ['111', '101', '101', '101', '111'],
  '1': ['010', '110', '010', '010', '111'],
  '2': ['111', '001', '111', '100', '111'],
  '3': ['111', '001', '111', '001', '111'],
  '4': ['101', '101', '111', '001', '001'],
  '5': ['111', '100', '111', '001', '111'],
  '6': ['111', '100', '111', '101', '111'],
  '7': ['111', '001', '001', '010', '010'],
  '8': ['111', '101', '111', '101', '111'],
  '9': ['111', '101', '111', '001', '111'],
  A: ['010', '101', '111', '101', '101'],
  B: ['110', '101', '110', '101', '110'],
  C: ['111', '100', '100', '100', '111'],
  E: ['111', '100', '110', '100', '111'],
  G: ['111', '100', '101', '101', '111'],
  H: ['101', '101', '111', '101', '101'],
  I: ['111', '010', '010', '010', '111'],
  K: ['101', '101', '110', '101', '101'],
  L: ['100', '100', '100', '100', '111'],
  M: ['101', '111', '111', '101', '101'],
  N: ['101', '111', '111', '111', '101'],
  R: ['110', '101', '110', '101', '101'],
  S: ['111', '100', '111', '001', '111'],
  T: ['111', '010', '010', '010', '010'],
  W: ['101', '101', '111', '111', '101'],
  X: ['101', '101', '010', '101', '101'],
  '.': ['000', '000', '000', '000', '010'],
  '(': ['010', '100', '100', '100', '010'],
  ')': ['010', '001', '001', '001', '010'],
  '%': ['101', '001', '010', '100', '101'],
  ' ': ['000', '000', '000', '000', '000'],
};

function drawOutlinedPixelText(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  topY: number,
  artPx: number,
  fillColor: string
): void {
  const upper = text.toUpperCase();
  const totalArtW = Math.max(0, upper.length * 4 - 1);
  const startX = Math.round(centerX - (totalArtW * artPx) * 0.5);
  const sy = Math.round(topY);

  // Pass 1: 1-art-px #0B1020 outline around every glyph pixel
  ctx.fillStyle = OUTLINE;
  let cx = startX;
  for (let i = 0; i < upper.length; i++) {
    const glyph = UI_FONT_3X5[upper[i]];
    if (glyph) {
      for (let gy = 0; gy < 5; gy++) {
        const row = glyph[gy];
        for (let gx = 0; gx < 3; gx++) {
          if (row[gx] === '1') {
            ctx.fillRect(
              cx + (gx - 1) * artPx,
              sy + (gy - 1) * artPx,
              artPx * 3,
              artPx * 3
            );
          }
        }
      }
    }
    cx += 4 * artPx;
  }

  // Pass 2: crisp bright glyph foreground
  ctx.fillStyle = fillColor;
  cx = startX;
  for (let i = 0; i < upper.length; i++) {
    const glyph = UI_FONT_3X5[upper[i]];
    if (glyph) {
      for (let gy = 0; gy < 5; gy++) {
        const row = glyph[gy];
        for (let gx = 0; gx < 3; gx++) {
          if (row[gx] === '1') {
            ctx.fillRect(cx + gx * artPx, sy + gy * artPx, artPx, artPx);
          }
        }
      }
    }
    cx += 4 * artPx;
  }
}

function drawSegmentedPixelProgressBar(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  topY: number,
  artPx: number,
  progress: number,
  fillColor: string,
  dimColor: string
): void {
  const segCount = 8;
  const segW = 2; // art px per segment
  const gap = 1;
  const totalArtW = segCount * segW + (segCount - 1) * gap + 2;
  const x0 = Math.round(centerX - (totalArtW * artPx) * 0.5);
  const y0 = Math.round(topY);
  const lit = Math.min(segCount, Math.max(1, Math.ceil(progress * segCount)));

  // Outer #0B1020 frame
  ctx.fillStyle = OUTLINE;
  ctx.fillRect(x0, y0, totalArtW * artPx, 4 * artPx);

  for (let i = 0; i < segCount; i++) {
    const sx = x0 + (1 + i * (segW + gap)) * artPx;
    ctx.fillStyle = i < lit ? fillColor : dimColor;
    ctx.fillRect(sx, y0 + artPx, segW * artPx, 2 * artPx);
  }
}

// ==================== 5) DATA CRATE SPRITES (20x18 ART PX + OPENED REMNANT) ====================
function getDataCrateSprite(lidStep: 0 | 1 | 2): HTMLCanvasElement | null {
  const key = `data_crate|lid_${lidStep}`;
  const cached = spriteCache.get(key);
  if (cached) return cached;

  const W = 20;
  const H = 18;
  const made = makeArtCanvas(W, H);
  if (!made) return null;
  const { canvas, ctx } = made;

  // Flat low-contrast base floor plate (bottom rows y=10..17)
  pxRect(ctx, 1, 10, 18, 8, OUTLINE);
  pxRect(ctx, 2, 11, 16, 6, CRATE_PAL.padDark);
  pxRect(ctx, 2, 11, 16, 1, CRATE_PAL.padEdge);
  pxDot(ctx, 3, 15, CRATE_PAL.brassDark);
  pxDot(ctx, 16, 15, CRATE_PAL.brassDark);

  // Hard-edged 2px-offset shadow under strongbox
  pxRect(ctx, 4, 7, 14, 9, OUTLINE, 0.55);

  // Strongbox lower vault body (y=6..15)
  pxRect(ctx, 3, 6, 14, 9, OUTLINE);
  pxRect(ctx, 4, 7, 12, 7, CRATE_PAL.bodyDark);
  pxRect(ctx, 4, 11, 12, 3, CRATE_PAL.bodyMid);
  // Vertical brass bands
  pxRect(ctx, 5, 7, 2, 7, CRATE_PAL.brassDark);
  pxRect(ctx, 13, 7, 2, 7, CRATE_PAL.brassDark);
  pxRect(ctx, 5, 11, 2, 3, CRATE_PAL.brassMid);
  pxRect(ctx, 13, 11, 2, 3, CRATE_PAL.brassMid);

  // Glowing amber interior slot exposed when lid lifts (lidStep 1 or 2)
  if (lidStep >= 1) {
    pxRect(ctx, 7, 7, 6, 2, CRATE_PAL.brassLit);
    pxRect(ctx, 8, 7, 4, 1, CRATE_PAL.glow);
  }

  // Strongbox lid (lifts upward in 2 steps: 0 -> y=3, 1 -> y=1, 2 -> y=0)
  const lidY = lidStep === 0 ? 3 : lidStep === 1 ? 1 : 0;
  pxRect(ctx, 3, lidY, 14, 6, OUTLINE);
  pxRect(ctx, 4, lidY + 1, 12, 4, CRATE_PAL.brassMid);
  pxRect(ctx, 4, lidY + 1, 12, 1, CRATE_PAL.brassHi);
  pxRect(ctx, 5, lidY + 2, 10, 2, CRATE_PAL.brassLit);
  // Corner rivets & center clasp
  pxRect(ctx, 5, lidY + 1, 2, 4, CRATE_PAL.brassDark);
  pxRect(ctx, 13, lidY + 1, 2, 4, CRATE_PAL.brassDark);
  pxRect(ctx, 9, lidY + 3, 2, 3, OUTLINE);
  pxRect(ctx, 9, lidY + 4, 2, 1, CRATE_PAL.brassHi);

  spriteCache.set(key, canvas);
  return canvas;
}

function getOpenedCrateRemnantSprite(): HTMLCanvasElement | null {
  const key = 'data_crate|opened';
  const cached = spriteCache.get(key);
  if (cached) return cached;

  const W = 20;
  const H = 14;
  const made = makeArtCanvas(W, H);
  if (!made) return null;
  const { canvas, ctx } = made;

  // Low-contrast flat floor pad + empty open shell
  pxRect(ctx, 1, 5, 18, 8, OUTLINE, 0.72);
  pxRect(ctx, 2, 6, 16, 6, CRATE_PAL.padDark, 0.75);
  pxRect(ctx, 3, 3, 14, 8, OUTLINE, 0.85);
  pxRect(ctx, 4, 4, 12, 6, CRATE_PAL.openedDark, 0.9);
  // Muted open rim & empty hollow interior
  pxRect(ctx, 5, 5, 10, 3, OUTLINE, 0.95);
  pxRect(ctx, 4, 8, 12, 2, CRATE_PAL.openedMid, 0.85);
  pxRect(ctx, 5, 8, 2, 2, CRATE_PAL.openedRim, 0.85);
  pxRect(ctx, 13, 8, 2, 2, CRATE_PAL.openedRim, 0.85);
  // Fallen open lid resting behind shell
  pxRect(ctx, 4, 1, 12, 3, OUTLINE, 0.85);
  pxRect(ctx, 5, 2, 10, 1, CRATE_PAL.openedRim, 0.8);

  spriteCache.set(key, canvas);
  return canvas;
}

export function renderPixelDataCrate(
  ctx: CanvasRenderingContext2D,
  prop: SectorProp,
  posX: number,
  posY: number,
  artPx: number,
  worldTime: number,
  reducedMotion: boolean
): void {
  const cx = Math.round(posX);
  const cy = Math.round(posY);

  ctx.save();
  ctx.imageSmoothingEnabled = false;

  if (prop.completed) {
    // Opened empty crate remnant on floor (low contrast, no ring, no label)
    const remnant = getOpenedCrateRemnantSprite();
    if (remnant) {
      const w = remnant.width * artPx;
      const h = remnant.height * artPx;
      ctx.drawImage(remnant, Math.round(cx - w * 0.5), Math.round(cy - h * 0.5 + artPx), w, h);
    }
    ctx.restore();
    return;
  }

  // Exact pixel-stepped dashed amber ring matching prop.radius
  const ring = getPixelDashedRingCanvas('crate', prop.radius, artPx, CRATE_PAL.brassLit, 3, 3);
  if (ring) {
    const rw = ring.width * artPx;
    const rh = ring.height * artPx;
    ctx.drawImage(ring, Math.round(cx - rw * 0.5), Math.round(cy - rh * 0.5), rw, rh);
  }

  // Strongbox sprite (3 lid steps during hold)
  const prog = prop.holdDuration > 0 ? Math.max(0, Math.min(1, prop.progress / prop.holdDuration)) : 0;
  const lidStep: 0 | 1 | 2 = prog >= 0.55 ? 2 : prog > 0.01 ? 1 : 0;
  const sprite = getDataCrateSprite(lidStep);
  if (sprite) {
    const sw = sprite.width * artPx;
    const sh = sprite.height * artPx;
    const sx = Math.round(cx - sw * 0.5);
    const sy = Math.round(cy - sh * 0.5 - artPx * 2);
    ctx.drawImage(sprite, sx, sy, sw, sh);

    // 1 Hz stepped blinking amber lock light (no strobe, frozen ON in reduced motion)
    const lockOn = reducedMotion ? true : Math.floor(worldTime + prop.pulsePhase) % 2 === 0;
    const lidOffsetPx = (lidStep === 0 ? 7 : lidStep === 1 ? 5 : 4) * artPx;
    ctx.fillStyle = lockOn ? CRATE_PAL.glow : CRATE_PAL.brassDark;
    ctx.fillRect(sx + 9 * artPx, sy + lidOffsetPx, 2 * artPx, artPx);
  }

  // Segmented pixel progress bar above strongbox when looting
  if (prog > 0.01 && prop.holdDuration > 0) {
    drawSegmentedPixelProgressBar(
      ctx,
      cx,
      cy - 18 * artPx,
      artPx,
      prog,
      CRATE_PAL.glow,
      CRATE_PAL.bodyMid
    );
  }

  // Crisp pixel UI font label with 1px #0B1020 outline
  drawOutlinedPixelText(ctx, 'CRATE', cx, cy + prop.radius + 6, artPx, '#FEF3C7');

  ctx.restore();
}

// ==================== 6) CORRUPTED TERMINAL SPRITES (22x24 ART PX) ====================
export function getCorruptedTerminalSprite(): HTMLCanvasElement | null {
  const key = 'corrupted_terminal|base';
  const cached = spriteCache.get(key);
  if (cached) return cached;

  const W = 22;
  const H = 24;
  const made = makeArtCanvas(W, H);
  if (!made) return null;
  const { canvas, ctx } = made;

  // Flat low-contrast pad plate + neatly coiled pad cables (rows y=14..23)
  pxRect(ctx, 1, 14, 20, 10, OUTLINE);
  pxRect(ctx, 2, 15, 18, 8, TERM_PAL.padDark);
  pxRect(ctx, 2, 15, 18, 1, TERM_PAL.padEdge);
  // Floor cables tucked onto pad
  pxRect(ctx, 2, 18, 3, 2, TERM_PAL.cable);
  pxRect(ctx, 3, 20, 3, 1, TERM_PAL.violetDim);
  pxRect(ctx, 16, 19, 4, 2, TERM_PAL.cable);
  pxRect(ctx, 17, 17, 2, 2, TERM_PAL.violetDim);

  // Hard-edged 2px-offset shadow behind kiosk
  pxRect(ctx, 5, 5, 14, 16, OUTLINE, 0.58);

  // Obsidian terminal kiosk casing (x=4..17, y=1..20)
  pxRect(ctx, 4, 1, 14, 20, OUTLINE);
  pxRect(ctx, 5, 2, 12, 18, TERM_PAL.obsidianDark);
  pxRect(ctx, 5, 2, 12, 2, TERM_PAL.obsidianHi);
  pxRect(ctx, 5, 4, 2, 15, TERM_PAL.obsidianMid);
  pxRect(ctx, 15, 4, 2, 15, TERM_PAL.obsidianDeep);
  // Recessed pedestal base
  pxRect(ctx, 6, 16, 10, 4, TERM_PAL.obsidianDeep);
  pxRect(ctx, 7, 17, 8, 2, TERM_PAL.obsidianMid);

  // Angled console keyboard deck (y=12..15)
  pxRect(ctx, 5, 12, 12, 4, OUTLINE);
  pxRect(ctx, 6, 13, 10, 2, TERM_PAL.obsidianMid);
  pxRect(ctx, 7, 13, 5, 1, TERM_PAL.obsidianHi);

  // Recessed CRT / Holo screen bay (x=6..15, y=4..11)
  pxRect(ctx, 6, 4, 10, 8, OUTLINE);
  pxRect(ctx, 7, 5, 8, 6, TERM_PAL.screenBg);
  // Subtle static border glint
  pxRect(ctx, 7, 5, 8, 1, TERM_PAL.violetDim);

  spriteCache.set(key, canvas);
  return canvas;
}

export function renderPixelCorruptedTerminal(
  ctx: CanvasRenderingContext2D,
  prop: SectorProp,
  posX: number,
  posY: number,
  artPx: number,
  worldTime: number,
  reducedMotion: boolean
): void {
  const cx = Math.round(posX);
  const cy = Math.round(posY);
  const prog = prop.holdDuration > 0 ? Math.max(0, Math.min(1, prop.progress / prop.holdDuration)) : 0;

  ctx.save();
  ctx.imageSmoothingEnabled = false;

  // Exact pixel-stepped dashed violet/magenta ring matching prop.radius
  const ring = getPixelDashedRingCanvas('terminal', prop.radius, artPx, TERM_PAL.magenta, 4, 2);
  if (ring) {
    const rw = ring.width * artPx;
    const rh = ring.height * artPx;
    ctx.drawImage(ring, Math.round(cx - rw * 0.5), Math.round(cy - rh * 0.5), rw, rh);
  }

  const sprite = getCorruptedTerminalSprite();
  if (sprite) {
    const sw = sprite.width * artPx;
    const sh = sprite.height * artPx;
    const sx = Math.round(cx - sw * 0.5);
    const sy = Math.round(cy - sh * 0.5 - artPx * 3);
    ctx.drawImage(sprite, sx, sy, sw, sh);

    // 5 fps stepped glitch scanlines inside screen bay (7..14 x 5..10 in sprite art coords)
    const scanStep = reducedMotion ? 0 : Math.floor(worldTime * 5 + prop.pulsePhase) % 4;
    const scanY1 = 5 + ((scanStep * 2) % 5);
    const scanY2 = 5 + ((scanStep * 2 + 3) % 5);
    ctx.fillStyle = TERM_PAL.violetMid;
    ctx.globalAlpha = 0.65;
    ctx.fillRect(sx + 7 * artPx, sy + scanY1 * artPx, 8 * artPx, artPx);
    ctx.fillStyle = TERM_PAL.magentaHi;
    ctx.globalAlpha = 0.72;
    ctx.fillRect(sx + (8 + (scanStep % 2)) * artPx, sy + scanY2 * artPx, 5 * artPx, artPx);

    // Tiny slow violet status LEDs (<= 1.2 Hz, frozen on in reduced motion)
    ctx.globalAlpha = 1;
    const ledPhase = reducedMotion ? 0 : Math.floor((worldTime + prop.pulsePhase) * 1.1) % 2;
    ctx.fillStyle = ledPhase === 0 ? TERM_PAL.magenta : TERM_PAL.violetDim;
    ctx.fillRect(sx + 13 * artPx, sy + 13 * artPx, artPx, artPx);
    ctx.fillStyle = ledPhase === 1 ? TERM_PAL.magentaHi : TERM_PAL.violetDim;
    ctx.fillRect(sx + 15 * artPx, sy + 13 * artPx, artPx, artPx);
  }

  // Segmented pixel progress bar above terminal when hacking
  if (prog > 0.01 && prop.holdDuration > 0) {
    drawSegmentedPixelProgressBar(
      ctx,
      cx,
      cy - 21 * artPx,
      artPx,
      prog,
      TERM_PAL.magentaHi,
      TERM_PAL.violetDim
    );
  }

  const label =
    prog > 0.01
      ? `HACKING ${Math.round(prog * 100)}%`
      : `TERMINAL (${SECTOR_TERMINAL_HOLD_SEC}S)`;
  drawOutlinedPixelText(ctx, label, cx, cy + prop.radius + 6, artPx, '#F5D0FE');

  ctx.restore();
}

// ==================== 7) DEV-ONLY FOOTPRINT & RADIUS VERIFICATION OVERLAY ====================
export function renderSetPieceDebugOverlay(
  ctx: CanvasRenderingContext2D,
  arena: DressingArenaRect,
  obstacles: readonly SectorObstacle[],
  props: readonly SectorProp[],
  artPx: number,
  sectorSeed: number,
  actualLair: LairIndex,
  roomId: number
): void {
  if (!import.meta.env.DEV || !isSetPieceFootprintDebugEnabled()) return;
  const vShift = getSetPieceDevVariantShift();
  const lair = getEffectiveSetPieceLair(actualLair);

  ctx.save();
  ctx.lineWidth = 1;

  for (const obs of obstacles) {
    const pos = getObstacleWorldPos(arena, obs);
    const cx = Math.round(pos.x);
    const cy = Math.round(pos.y);

    if (obs.shape === 'circle') {
      const r = obs.radius ?? 20;
      ctx.strokeStyle = '#38BDF8';
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(cx - 2, cy, 5, 1);
      ctx.fillRect(cx, cy - 2, 1, 5);
      const v = (hashSetPieceVariant(sectorSeed, lair, roomId, obs.id, 4) + vShift) % 4;
      drawOutlinedPixelText(ctx, `B${v} L${lair}`, cx, cy - r - 12, Math.max(1, Math.min(2, artPx)), '#38BDF8');
    } else {
      const w = obs.w ?? (obs.kind === 'wall' ? 100 : 44);
      const h = obs.h ?? (obs.kind === 'wall' ? 24 : 44);
      const left = Math.round(cx - w * 0.5);
      const top = Math.round(cy - h * 0.5);
      ctx.strokeStyle = '#38BDF8';
      ctx.strokeRect(left + 0.5, top + 0.5, w - 1, h - 1);
      const mod = obs.kind === 'box' ? 5 : 4;
      const v = (hashSetPieceVariant(sectorSeed, lair, roomId, obs.id, mod) + vShift) % mod;
      const tag = obs.kind === 'box' ? `X${v} L${lair}` : `W${v} L${lair}`;
      drawOutlinedPixelText(ctx, tag, cx, top - 12, Math.max(1, Math.min(2, artPx)), '#38BDF8');
    }
  }

  for (const prop of props) {
    const pos = getPropWorldPos(arena, prop);
    const cx = Math.round(pos.x);
    const cy = Math.round(pos.y);
    ctx.strokeStyle =
      prop.kind === 'data_crate'
        ? '#FDE047'
        : prop.kind === 'corrupted_terminal'
          ? '#F0ABFC'
          : '#94A3B8';
    ctx.beginPath();
    ctx.arc(cx, cy, prop.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = ctx.strokeStyle;
    ctx.fillRect(cx - 2, cy, 5, 1);
    ctx.fillRect(cx, cy - 2, 1, 5);
  }

  ctx.restore();
}

// Keep unused Direction import referenced cleanly if needed by callers; prevent lint warnings
export type { Direction };
