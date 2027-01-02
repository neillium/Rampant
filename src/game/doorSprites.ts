/**
 * Pixel-art door sprite kit for Sector doors, Hub faction doors, and Boss prompt preview.
 *
 * VISUAL-ONLY HARD RULES:
 *   - Never alters door positions, sizes (SECTOR_DOOR_WIDTH, SECTOR_DOOR_DEPTH, getDoorRect),
 *     traversal checks, lock/unlock logic, boss prompt behavior, extraction logic, or purge logic.
 *   - Door sprites fit strictly within the existing door rect plus the exterior wall band
 *     (never shrinks play bounds or extends past clip margins).
 *   - Single canonical North orientation authored as a symbolic pixel map; South, West, and East
 *     variants are derived by flipping/transposing that pixel map.
 *   - One art grid (artPx = 2 default), integer scaling only, 1px #0B1020 outline baked in,
 *     zero gradients, zero blur, zero ctx.arc / setLineDash / fractional lineWidth.
 *   - RED is strictly restricted to Boss doors (isBossDoor / locked boss room).
 *   - Light pulses are stepped and capped at <= 2 steps per second.
 */

import type { Direction, LairIndex } from './sectorMap';
import type { FactionId } from './factions';

export type SectorDoorDestKind = 'normal' | 'extract' | 'anomaly' | 'purge' | 'boss';
export type SectorDoorVisualState = 'open' | 'locked' | 'unlocking';

export interface SectorDoorRenderParams {
  dir: Direction;
  rect: { x: number; y: number; w: number; h: number };
  lairIndex: LairIndex;
  state: SectorDoorVisualState;
  destKind: SectorDoorDestKind;
  isBossRoomLocked?: boolean;
  unlockFrame?: 0 | 1 | 2 | 3;
  worldTime: number;
  artPx: number;
}

export interface HubDoorRenderParams {
  dir: 'north' | 'west' | 'south' | 'east';
  rect: { x: number; y: number; w: number; h: number };
  factionId: FactionId;
  worldTime: number;
  artPx: number;
}

const OUTLINE = '#0B1020';
const VOID_DARK = '#05080F';
const TUNNEL_WALL = '#0F1626';
const TUNNEL_WALL_HI = '#1A243A';

// Non-boss destination colors (RED strictly excluded here)
const DEST_COLORS: Record<
  SectorDoorDestKind,
  { dim: string; mid: string; hi: string }
> = {
  normal: { dim: '#0E7490', mid: '#38BDF8', hi: '#BAE6FD' },
  extract: { dim: '#065F46', mid: '#34D399', hi: '#A7F3D0' },
  anomaly: { dim: '#92400E', mid: '#F59E0B', hi: '#FDE68A' },
  // Matches purgeStatic.ts off-white / ice-blue static-tear edge (NO red)
  purge: { dim: '#334155', mid: '#9FD8E8', hi: '#ECE6D4' },
  // Red allowed ONLY for Boss door
  boss: { dim: '#7E1E32', mid: '#EF4444', hi: '#FCA5A5' },
};

const SEAL_AMBER = { dim: '#78350F', mid: '#F59E0B', hi: '#FDE68A' };
const SEAL_BOSS_RED = { dim: '#7E1E32', mid: '#EF4444', hi: '#FCA5A5' };

interface LairDoorPalette {
  frameDark: string;
  frameMid: string;
  frameHi: string;
  trimDark: string;
  trimMid: string;
  trimHi: string;
  shutterDark: string;
  shutterMid: string;
  shutterHi: string;
  paneDark?: string;
  paneMid?: string;
  paneHi?: string;
  crack?: string;
  staticTear?: string;
}

const LAIR_DOOR_PALETTES: Record<LairIndex, LairDoorPalette> = {
  // Lair 1: copper-trimmed blast door
  1: {
    frameDark: '#1A253A',
    frameMid: '#2B3D5B',
    frameHi: '#4E678E',
    trimDark: '#543A1B',
    trimMid: '#9A6B32',
    trimHi: '#C99652',
    shutterDark: '#162033',
    shutterMid: '#263652',
    shutterHi: '#3E557A',
  },
  // Lair 2: frost-rimed glass-paneled door
  2: {
    frameDark: '#192B3D',
    frameMid: '#2C4D68',
    frameHi: '#5A8CA8',
    trimDark: '#37617A',
    trimMid: '#6CA6C2',
    trimHi: '#BEE8F7',
    shutterDark: '#1B3044',
    shutterMid: '#2A4964',
    shutterHi: '#4A7394',
    paneDark: '#17344B',
    paneMid: '#3A6E8C',
    paneHi: '#9FE0F5',
  },
  // Lair 3: cracked frame with faint violet static-tear hairlines
  3: {
    frameDark: '#121524',
    frameMid: '#20253E',
    frameHi: '#3A426B',
    trimDark: '#2E2554',
    trimMid: '#564794',
    trimHi: '#8D7BE8',
    shutterDark: '#141729',
    shutterMid: '#222842',
    shutterHi: '#373F66',
    crack: '#0B1020',
    staticTear: '#7C6BD6',
  },
};

// ==================== DEV-ONLY DOOR DIAGNOSTICS ====================
export type DevDoorStateOverride =
  | 'auto'
  | 'open_normal'
  | 'open_extract'
  | 'open_anomaly'
  | 'open_purge'
  | 'open_boss'
  | 'locked_amber'
  | 'locked_boss'
  | 'unlocking';

const DEV_STATE_ORDER: readonly DevDoorStateOverride[] = [
  'auto',
  'open_normal',
  'open_extract',
  'open_anomaly',
  'open_purge',
  'open_boss',
  'locked_amber',
  'locked_boss',
  'unlocking',
];

let devKeysInit = false;
let devStateOverride: DevDoorStateOverride = 'auto';
let devLairOverride: 0 | 1 | 2 | 3 = 0;
let devDoorRectsOverlay = false;
let devDoorNotification: string | null = null;
let devUnlockCycleAnchorMs = 0;

function initDevDoorKeys(): void {
  if (!import.meta.env.DEV || devKeysInit || typeof window === 'undefined') return;
  devKeysInit = true;
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    if (e.key === 'F2' && e.shiftKey) {
      e.preventDefault();
      devDoorRectsOverlay = !devDoorRectsOverlay;
      devDoorNotification = `DEV: DOOR RECTS ${devDoorRectsOverlay ? 'ON' : 'OFF'} (Shift+F2)`;
    } else if (e.key === 'F2') {
      e.preventDefault();
      const idx = DEV_STATE_ORDER.indexOf(devStateOverride);
      devStateOverride = DEV_STATE_ORDER[(idx + 1) % DEV_STATE_ORDER.length];
      if (devStateOverride === 'unlocking') {
        devUnlockCycleAnchorMs = performance.now();
      }
      devDoorNotification =
        devStateOverride === 'auto'
          ? 'DEV: DOOR STATE AUTO (F2)'
          : `DEV: DOOR ${devStateOverride.toUpperCase()} (F2)`;
    } else if (e.key === 'F3') {
      e.preventDefault();
      devLairOverride = ((devLairOverride + 1) % 4) as 0 | 1 | 2 | 3;
      devDoorNotification =
        devLairOverride === 0
          ? 'DEV: DOOR LAIR AUTO (F3)'
          : `DEV: DOOR LAIR ${devLairOverride} (F3)`;
    }
  });
}

export function getDevDoorStateOverride(): DevDoorStateOverride {
  if (!import.meta.env.DEV) return 'auto';
  initDevDoorKeys();
  return devStateOverride;
}

export function getDevDoorLairOverride(actual: LairIndex): LairIndex {
  if (!import.meta.env.DEV) return actual;
  initDevDoorKeys();
  return devLairOverride === 0 ? actual : devLairOverride;
}

export function isDoorRectDebugOverlayEnabled(): boolean {
  if (!import.meta.env.DEV) return false;
  initDevDoorKeys();
  return devDoorRectsOverlay;
}

export function getDevUnlockLoopFrame(): 0 | 1 | 2 | 3 {
  const elapsed = Math.max(0, (performance.now() - devUnlockCycleAnchorMs) / 1000);
  const f = Math.floor((elapsed % 0.6) / 0.15) % 4;
  return f as 0 | 1 | 2 | 3;
}

export function consumeDoorDevNotification(): string | null {
  if (!import.meta.env.DEV) return null;
  initDevDoorKeys();
  const msg = devDoorNotification;
  devDoorNotification = null;
  return msg;
}

// ==================== PIXEL MAP TRANSFORM & CACHE ====================
type PixelGrid = Array<Array<string | null>>;

const doorSpriteCache = new Map<string, HTMLCanvasElement>();

function makeGrid(w: number, h: number): PixelGrid {
  const rows: PixelGrid = new Array(h);
  for (let y = 0; y < h; y++) {
    rows[y] = new Array<string | null>(w).fill(null);
  }
  return rows;
}

function setPx(grid: PixelGrid, x: number, y: number, color: string | null): void {
  if (y < 0 || y >= grid.length) return;
  const row = grid[y];
  if (x < 0 || x >= row.length) return;
  row[x] = color;
}

function fillGridRect(
  grid: PixelGrid,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string | null
): void {
  for (let yy = y; yy < y + h; yy++) {
    for (let xx = x; xx < x + w; xx++) {
      setPx(grid, xx, yy, color);
    }
  }
}

/**
 * Derives North / South / West / East pixel grids from ONE authored North pixel grid
 * by vertical flip (South) or matrix transposition (West / East).
 */
function orientNorthGrid(northGrid: PixelGrid, dir: Direction): PixelGrid {
  const h = northGrid.length;
  const w = northGrid[0]?.length ?? 0;

  if (dir === 'north') {
    return northGrid;
  }
  if (dir === 'south') {
    const out = makeGrid(w, h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        out[h - 1 - y][x] = northGrid[y][x];
      }
    }
    return out;
  }
  if (dir === 'west') {
    // Transpose (x, y) -> (y, x): top corridor side becomes left corridor side
    const out = makeGrid(h, w);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        out[x][y] = northGrid[y][x];
      }
    }
    return out;
  }
  // 'east': transpose + flip horizontally -> top corridor side becomes right corridor side
  const out = makeGrid(h, w);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      out[x][h - 1 - y] = northGrid[y][x];
    }
  }
  return out;
}

function bakeGridToCanvas(grid: PixelGrid): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const h = grid.length;
  const w = grid[0]?.length ?? 0;
  if (w <= 0 || h <= 0) return null;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = false;
  for (let y = 0; y < h; y++) {
    const row = grid[y];
    for (let x = 0; x < w; x++) {
      const col = row[x];
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  return canvas;
}

// ==================== 1) CANONICAL SECTOR DOOR KIT (NORTH = 41 x 11 ART PX) ====================
// At artPx = 2 -> 82 x 22 CSS px.
//   x = 0, x = 40: 1-art-px jamb outline outside SECTOR_DOOR_WIDTH (78px = 39 art px).
//   y = 0..3: 4 art px (8 CSS px) wall-band lintel & corridor depth OUTSIDE play bounds.
//   y = 4..10: 7 art px (14 CSS px) matching SECTOR_DOOR_DEPTH inside getDoorRect.
const SECTOR_W = 41;
const SECTOR_H = 11;

function buildCanonicalNorthSectorDoor(
  lair: LairIndex,
  state: SectorDoorVisualState,
  destKind: SectorDoorDestKind,
  isBossRoomLocked: boolean,
  unlockFrame: 0 | 1 | 2 | 3,
  pulseStep: 0 | 1
): PixelGrid {
  const g = makeGrid(SECTOR_W, SECTOR_H);
  const pal = LAIR_DOOR_PALETTES[lair];
  const destCol = DEST_COLORS[destKind];
  const lockCol = isBossRoomLocked ? SEAL_BOSS_RED : SEAL_AMBER;
  const isPurge = state !== 'locked' && destKind === 'purge';

  // 1. 1px #0B1020 silhouette outline around entire frame
  fillGridRect(g, 1, 0, SECTOR_W - 2, 1, OUTLINE);
  fillGridRect(g, 0, 1, SECTOR_W, SECTOR_H - 1, OUTLINE);

  // 2. Main structural jamb pillars (x=1..5 and x=35..39) & top lintel bulkhead (y=1..3)
  fillGridRect(g, 1, 1, SECTOR_W - 2, 3, pal.frameMid);
  fillGridRect(g, 2, 1, SECTOR_W - 4, 1, pal.frameHi);
  fillGridRect(g, 1, 3, SECTOR_W - 2, 1, pal.frameDark);

  // Left & Right Jamb casings (x=1..5, x=35..39)
  fillGridRect(g, 1, 1, 5, SECTOR_H - 2, pal.frameMid);
  fillGridRect(g, 35, 1, 5, SECTOR_H - 2, pal.frameMid);
  fillGridRect(g, 1, 1, 1, SECTOR_H - 2, pal.frameHi);
  fillGridRect(g, 39, 1, 1, SECTOR_H - 2, pal.frameDark);
  // Inner jamb hinge tracks (x=4..5 and x=35..36)
  fillGridRect(g, 5, 3, 1, SECTOR_H - 4, pal.frameDark);
  fillGridRect(g, 35, 3, 1, SECTOR_H - 4, pal.frameDark);

  // Hinges with #0B1020 joint pins on inner jambs (y=4, y=8)
  for (const hy of [4, 8]) {
    setPx(g, 4, hy, OUTLINE);
    setPx(g, 5, hy, pal.trimHi);
    setPx(g, 35, hy, pal.trimHi);
    setPx(g, 36, hy, OUTLINE);
  }

  // Corner & jamb bolts
  for (const [bx, by] of [
    [2, 2],
    [38, 2],
    [2, 6],
    [38, 6],
    [2, 9],
    [38, 9],
  ] as const) {
    setPx(g, bx, by, pal.trimHi);
  }

  // Lair-specific frame trim & surface craft
  if (lair === 1) {
    // Copper-trimmed blast door: reinforced corner bevel plates & lintel copper brace
    fillGridRect(g, 4, 1, 4, 2, pal.trimMid);
    fillGridRect(g, 33, 1, 4, 2, pal.trimMid);
    setPx(g, 4, 1, pal.trimHi);
    setPx(g, 36, 1, pal.trimHi);
    fillGridRect(g, 10, 1, 21, 1, pal.trimDark);
    fillGridRect(g, 14, 1, 13, 1, pal.trimMid);
    // Copper threshold corner caps
    fillGridRect(g, 3, 9, 2, 1, pal.trimMid);
    fillGridRect(g, 36, 9, 2, 1, pal.trimMid);
  } else if (lair === 2) {
    // Frost-rimed glass-paneled door: icy frost caps along lintel & top jamb corners
    fillGridRect(g, 2, 1, 9, 1, pal.trimHi);
    fillGridRect(g, 30, 1, 9, 1, pal.trimHi);
    fillGridRect(g, 12, 1, 17, 1, pal.trimMid);
    setPx(g, 3, 2, pal.trimHi);
    setPx(g, 4, 2, pal.trimMid);
    setPx(g, 37, 2, pal.trimHi);
    setPx(g, 36, 2, pal.trimMid);
    setPx(g, 1, 4, pal.trimHi);
    setPx(g, 39, 4, pal.trimMid);
  } else {
    // Lair 3: cracked frame with faint violet static-tear hairlines
    setPx(g, 7, 1, pal.crack ?? OUTLINE);
    setPx(g, 8, 2, pal.crack ?? OUTLINE);
    setPx(g, 31, 1, pal.crack ?? OUTLINE);
    setPx(g, 30, 2, pal.crack ?? OUTLINE);
    setPx(g, 2, 7, pal.crack ?? OUTLINE);
    setPx(g, 3, 8, pal.crack ?? OUTLINE);
    // Faint violet static-tear hairlines
    const tearCol = pal.staticTear ?? pal.trimHi;
    fillGridRect(g, 10, 2, 3, 1, tearCol);
    fillGridRect(g, 27, 2, 4, 1, tearCol);
    setPx(g, 3, 4, tearCol);
    setPx(g, 37, 5, tearCol);
    setPx(g, 38, 5, pal.trimMid);
  }

  // Destination / seal status strip embedded in top lintel center (x=15..25, y=2)
  const headerTone =
    state === 'locked'
      ? pulseStep === 0
        ? lockCol.mid
        : lockCol.hi
      : pulseStep === 0
        ? destCol.dim
        : destCol.mid;
  fillGridRect(g, 14, 2, 13, 1, OUTLINE);
  fillGridRect(g, 15, 2, 11, 1, headerTone);
  // Twin stepped beacon pips on lintel (2 steps/sec max)
  setPx(g, 11, 2, state === 'locked' ? lockCol.mid : destCol.hi);
  setPx(g, 29, 2, state === 'locked' ? lockCol.mid : destCol.hi);

  // 3. Corridor opening behind doorway (x=6..34, y=3..9)
  // Dark recessed corridor + stepped tunnel sidewalls
  fillGridRect(g, 6, 3, 29, 7, VOID_DARK);
  fillGridRect(g, 6, 3, 2, 7, TUNNEL_WALL);
  fillGridRect(g, 33, 3, 2, 7, TUNNEL_WALL);
  fillGridRect(g, 6, 3, 29, 1, TUNNEL_WALL);
  setPx(g, 7, 4, TUNNEL_WALL_HI);
  setPx(g, 33, 4, TUNNEL_WALL_HI);

  // Threshold sill (y=10 across x=6..34)
  fillGridRect(g, 6, 10, 29, 1, OUTLINE);

  // Faint floor light strip inside open corridor (y=8..9)
  const stripColor = pulseStep === 0 ? destCol.dim : destCol.mid;
  fillGridRect(g, 10, 9, 21, 1, stripColor);
  fillGridRect(g, 13, 8, 15, 1, destCol.dim);
  fillGridRect(g, 17, 9, 7, 1, pulseStep === 1 ? destCol.hi : destCol.mid);

  // Purge active: off-white / ice-blue static-tear edge accents along corridor & jambs (NO RED)
  if (isPurge) {
    const pShift = pulseStep === 0 ? 0 : 2;
    fillGridRect(g, 7, 4 + (pShift % 2), 2, 1, destCol.hi);
    fillGridRect(g, 32, 6 - (pShift % 2), 2, 1, destCol.mid);
    fillGridRect(g, 12 + pShift, 10, 4, 1, destCol.mid);
    fillGridRect(g, 24 - pShift, 10, 4, 1, destCol.hi);
    setPx(g, 6, 7, destCol.hi);
    setPx(g, 34, 5, destCol.hi);
  }

  // Pixel-stepped chevron pointing OUT (pointing UP toward y=3 in canonical North)
  if (state === 'open' || (state === 'unlocking' && unlockFrame >= 2)) {
    const chevBase =
      state === 'unlocking' && unlockFrame === 2
        ? destCol.dim
        : pulseStep === 1
          ? destCol.hi
          : destCol.mid;
    const chevTip = pulseStep === 1 ? destCol.hi : destCol.mid;
    // Tip
    setPx(g, 20, 4, chevTip);
    // Upper shoulders
    setPx(g, 19, 5, chevTip);
    setPx(g, 20, 5, chevBase);
    setPx(g, 21, 5, chevTip);
    // Mid wings
    setPx(g, 18, 6, chevBase);
    setPx(g, 19, 6, chevBase);
    setPx(g, 21, 6, chevBase);
    setPx(g, 22, 6, chevBase);
    // Lower wings
    setPx(g, 17, 7, destCol.dim);
    setPx(g, 18, 7, chevBase);
    setPx(g, 22, 7, chevBase);
    setPx(g, 23, 7, destCol.dim);
  }

  // 4. Shutter Panels (left & right wings retract horizontally into jamb pockets)
  // Bay span is x=6..34 (29 art px: left wing max x=6..19, right wing max x=21..34)
  const wingSpan =
    state === 'locked'
      ? 14
      : state === 'unlocking'
        ? unlockFrame === 0
          ? 11
          : unlockFrame === 1
            ? 8
            : unlockFrame === 2
              ? 5
              : 3
        : 2; // Open: 2-art-px retracted shutter lip tucked against jambs

  const drawShutterWing = (startX: number, width: number, isLeft: boolean) => {
    if (width <= 0) return;
    const innerEdge = isLeft ? startX + width - 1 : startX;
    for (let y = 3; y <= 9; y++) {
      for (let dx = 0; dx < width; dx++) {
        const x = startX + dx;
        if (y === 3 || y === 9) {
          setPx(g, x, y, OUTLINE);
          continue;
        }
        if (x === innerEdge) {
          setPx(g, x, y, OUTLINE);
          continue;
        }
        // Shutter body fill
        let col = y === 4 ? pal.shutterHi : y === 8 ? pal.shutterDark : pal.shutterMid;

        if (lair === 1) {
          // Ribbed blast shutter + copper center edge brace
          if (y === 6) col = pal.shutterDark;
          if (Math.abs(x - innerEdge) === 1 && (y === 4 || y === 8)) {
            col = pal.trimMid;
          }
          if (dx === 2 && y === 5) col = pal.trimHi;
        } else if (lair === 2 && pal.paneMid && pal.paneDark && pal.paneHi) {
          // Glass-paneled cryo door: recessed armored window inside wing
          const distFromInner = Math.abs(x - innerEdge);
          if (distFromInner >= 2 && distFromInner <= width - 2 && y >= 5 && y <= 7) {
            col =
              (x + y) % 4 === 0
                ? pal.paneHi
                : y === 5
                  ? pal.paneMid
                  : pal.paneDark;
          } else if (y === 4 && distFromInner <= 2) {
            col = pal.trimHi;
          }
        } else if (lair === 3) {
          // Cracked dark shutter with faint violet static hairline
          if (y === 6 && Math.abs(x - innerEdge) >= 2) {
            col = pal.staticTear ?? pal.trimMid;
          } else if ((x + y) % 7 === 0 && y === 5) {
            col = pal.crack ?? OUTLINE;
          }
        }
        setPx(g, x, y, col);
      }
    }
  };

  drawShutterWing(6, wingSpan, true);
  drawShutterWing(35 - wingSpan, wingSpan, false);

  // Center seam & Seal Bar + Lock Emblem when locked (and unlatching glint on unlocking frame 0)
  if (state === 'locked') {
    fillGridRect(g, 20, 3, 1, 7, OUTLINE);
    // Horizontal energy/mechanical seal bar across shutter faces
    fillGridRect(g, 7, 5, 27, 3, OUTLINE);
    fillGridRect(g, 7, 6, 27, 1, pulseStep === 0 ? lockCol.mid : lockCol.hi);
    // Center lock clasp emblem (5x5 outlined housing at x=18..22, y=4..8)
    fillGridRect(g, 18, 4, 5, 5, OUTLINE);
    fillGridRect(g, 19, 5, 3, 3, lockCol.dim);
    fillGridRect(g, 19, 5, 3, 1, lockCol.mid);
    setPx(g, 20, 6, pulseStep === 1 ? '#ECE6D4' : lockCol.hi);
    // Threshold lock warning pips
    setPx(g, 19, 10, lockCol.mid);
    setPx(g, 21, 10, lockCol.mid);
  } else if (state === 'unlocking' && unlockFrame === 0) {
    // Unlatching sparks on the retracting shutter inner edges
    setPx(g, 16, 6, lockCol.hi);
    setPx(g, 24, 6, lockCol.hi);
  }

  return g;
}

export function getSectorDoorSprite(
  dir: Direction,
  lair: LairIndex,
  state: SectorDoorVisualState,
  destKind: SectorDoorDestKind,
  isBossRoomLocked: boolean,
  unlockFrame: 0 | 1 | 2 | 3,
  pulseStep: 0 | 1
): HTMLCanvasElement | null {
  const key = `sec|${dir}|L${lair}|${state}|${destKind}|${isBossRoomLocked ? 1 : 0}|f${unlockFrame}|p${pulseStep}`;
  const cached = doorSpriteCache.get(key);
  if (cached) return cached;

  const northGrid = buildCanonicalNorthSectorDoor(
    lair,
    state,
    destKind,
    isBossRoomLocked,
    unlockFrame,
    pulseStep
  );
  const oriented = orientNorthGrid(northGrid, dir);
  const baked = bakeGridToCanvas(oriented);
  if (baked) doorSpriteCache.set(key, baked);
  return baked;
}

export function renderPixelSectorDoor(
  ctx: CanvasRenderingContext2D,
  params: SectorDoorRenderParams
): void {
  const artPx = Math.max(1, Math.round(params.artPx));
  // Light pulses strictly stepped and capped at <= 2 steps/sec
  const pulseStep: 0 | 1 = (Math.floor(params.worldTime * 2) % 2) as 0 | 1;
  const unlockFrame: 0 | 1 | 2 | 3 = params.unlockFrame ?? 0;

  const sprite = getSectorDoorSprite(
    params.dir,
    params.lairIndex,
    params.state,
    params.destKind,
    Boolean(params.isBossRoomLocked),
    unlockFrame,
    pulseStep
  );
  if (!sprite) return;

  const drawW = sprite.width * artPx;
  const drawH = sprite.height * artPx;
  const { rect, dir } = params;

  // Align the 7-art-px (14 CSS px) inner doorway exactly onto getDoorRect,
  // with the 4-art-px (8 CSS px) outer lintel/corridor resting in the exterior wall band.
  let dx = rect.x;
  let dy = rect.y;
  if (dir === 'north') {
    dx = Math.round(rect.x - artPx);
    dy = Math.round(rect.y - 4 * artPx);
  } else if (dir === 'south') {
    dx = Math.round(rect.x - artPx);
    dy = Math.round(rect.y);
  } else if (dir === 'west') {
    dx = Math.round(rect.x - 4 * artPx);
    dy = Math.round(rect.y - artPx);
  } else {
    dx = Math.round(rect.x);
    dy = Math.round(rect.y - artPx);
  }

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sprite, dx, dy, drawW, drawH);
  ctx.restore();
}

// ==================== 2) HIDDEN ANOMALY PIXEL PLATE ====================
export function renderPixelAnomalyDoorBadge(
  ctx: CanvasRenderingContext2D,
  dir: Direction,
  rect: { x: number; y: number; w: number; h: number },
  worldTime: number,
  artPx: number
): void {
  const px = Math.max(1, Math.round(artPx));
  const label = 'ANOMALY · +25% SHARDS';
  const pulseStep = Math.floor(worldTime * 2) % 2;

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.font = 'bold 11px "Silkscreen", "DotGothic16", monospace';
  const tw = Math.ceil(ctx.measureText(label).width);

  // Small 5x5 art-px amber beacon icon on left of plate + crisp padded pixel plate
  const iconW = 7 * px;
  const padX = 4 * px;
  const rawW = tw + iconW + padX * 2;
  const bw = Math.ceil(rawW / px) * px;
  const bh = 11 * px; // 22px at artPx=2

  const cx = Math.round(rect.x + rect.w * 0.5);
  const cy = Math.round(rect.y + rect.h * 0.5);
  const bx =
    dir === 'west'
      ? Math.round(rect.x + rect.w + 4 * px)
      : dir === 'east'
        ? Math.round(rect.x - bw - 4 * px)
        : Math.round(cx - bw * 0.5);
  const by =
    dir === 'north'
      ? Math.round(rect.y + rect.h + 4 * px)
      : dir === 'south'
        ? Math.round(rect.y - bh - 4 * px)
        : Math.round(cy - bh * 0.5);

  // Snap plate to integer pixels
  const sx = Math.round(bx);
  const sy = Math.round(by);

  // 1px #0B1020 outer outline + solid dark amber-slate plate + top highlight + corner rivets
  ctx.fillStyle = OUTLINE;
  ctx.fillRect(sx - px, sy - px, bw + px * 2, bh + px * 2);
  ctx.fillStyle = '#92400E';
  ctx.fillRect(sx, sy, bw, bh);
  ctx.fillStyle = pulseStep === 0 ? '#F59E0B' : '#FBBF24';
  ctx.fillRect(sx, sy, bw, px);
  ctx.fillStyle = '#181108';
  ctx.fillRect(sx + px, sy + px, bw - px * 2, bh - px * 2);
  // 4 corner brass rivets
  ctx.fillStyle = '#FDE68A';
  ctx.fillRect(sx + px, sy + px, px, px);
  ctx.fillRect(sx + bw - px * 2, sy + px, px, px);
  ctx.fillRect(sx + px, sy + bh - px * 2, px, px);
  ctx.fillRect(sx + bw - px * 2, sy + bh - px * 2, px, px);

  // Stepped amber diamond icon on left of plate (no emoji)
  const ix = sx + padX;
  const iy = sy + 3 * px;
  ctx.fillStyle = OUTLINE;
  ctx.fillRect(ix, iy, 5 * px, 5 * px);
  ctx.fillStyle = pulseStep === 0 ? '#F59E0B' : '#FDE68A';
  ctx.fillRect(ix + 2 * px, iy, px, 5 * px);
  ctx.fillRect(ix + px, iy + px, 3 * px, 3 * px);
  ctx.fillRect(ix, iy + 2 * px, 5 * px, px);
  ctx.fillStyle = '#FEF3C7';
  ctx.fillRect(ix + 2 * px, iy + 2 * px, px, px);

  ctx.fillStyle = '#FDE68A';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, ix + iconW, sy + Math.round(bh * 0.5) + 1);

  ctx.restore();
}

// ==================== 2B) BOSS-PATH FLOOR CHEVRON PLATES (" >>> ") ====================
export interface SectorDoorFloorChevronParams {
  dir: Direction;
  rect: { x: number; y: number; w: number; h: number };
  lit: boolean;
  worldTime: number;
  artPx: number;
  reducedMotion?: boolean;
}

const FLOOR_CHEVRON_W = 15;
const FLOOR_CHEVRON_H = 19;

function buildCanonicalNorthFloorChevronPlate(
  lit: boolean,
  pulseFrame: 0 | 1 | 2 | 'steady'
): PixelGrid {
  const g = makeGrid(FLOOR_CHEVRON_W, FLOOR_CHEVRON_H);

  // Chamfered 15 x 19 art-px recessed floor plate
  for (let y = 0; y < FLOOR_CHEVRON_H; y++) {
    for (let x = 0; x < FLOOR_CHEVRON_W; x++) {
      const isExtremeCorner =
        (x === 0 || x === FLOOR_CHEVRON_W - 1) &&
        (y === 0 || y === FLOOR_CHEVRON_H - 1);
      if (isExtremeCorner) continue;

      const isChamfer =
        ((x === 1 || x === FLOOR_CHEVRON_W - 2) && (y === 0 || y === FLOOR_CHEVRON_H - 1)) ||
        ((x === 0 || x === FLOOR_CHEVRON_W - 1) && (y === 1 || y === FLOOR_CHEVRON_H - 2));
      const isOuterEdge =
        x === 0 || x === FLOOR_CHEVRON_W - 1 || y === 0 || y === FLOOR_CHEVRON_H - 1;

      if (isChamfer || isOuterEdge) {
        setPx(g, x, y, OUTLINE);
        continue;
      }

      const isInnerRim =
        x === 1 || x === FLOOR_CHEVRON_W - 2 || y === 1 || y === FLOOR_CHEVRON_H - 2;
      if (lit) {
        setPx(g, x, y, isInnerRim ? '#7A1F33' : '#14101D');
      } else {
        setPx(g, x, y, isInnerRim ? '#1E293B' : '#0F172A');
      }
    }
  }

  // Corner bolts / side trim ticks
  const boltCol = lit ? '#F59E0B' : '#334155';
  setPx(g, 2, 2, boltCol);
  setPx(g, 12, 2, boltCol);
  setPx(g, 2, 16, boltCol);
  setPx(g, 12, 16, boltCol);
  if (lit) {
    for (const ny of [5, 10, 14]) {
      setPx(g, 1, ny, '#F59E0B');
      setPx(g, 13, ny, '#F59E0B');
    }
  } else {
    for (const ny of [5, 10, 14]) {
      setPx(g, 1, ny, '#334155');
      setPx(g, 13, ny, '#334155');
    }
  }

  // Three stacked chevrons pointing UP (toward North doorway at y = 0).
  // Order cIdx = 0 (bottom, interior side) -> 1 (mid) -> 2 (top, doorway side)
  // so the 3-frame chase travels into the doorway.
  const yTips = [12, 7, 2] as const;
  for (let cIdx = 0; cIdx < 3; cIdx++) {
    const yt = yTips[cIdx];
    const isHot = lit && (pulseFrame === 'steady' || pulseFrame === cIdx);

    const outerPts: ReadonlyArray<[number, number]> = [
      [7, yt],
      [6, yt + 1],
      [8, yt + 1],
      [5, yt + 2],
      [9, yt + 2],
      [4, yt + 3],
      [10, yt + 3],
    ];
    const innerPts: ReadonlyArray<[number, number]> = [
      [7, yt + 1],
      [6, yt + 2],
      [8, yt + 2],
      [5, yt + 3],
      [9, yt + 3],
    ];

    // Recessed shadow directly beneath each chevron arm
    for (const [sx, sy] of innerPts) {
      setPx(g, sx, sy + 1, OUTLINE);
    }

    if (!lit) {
      for (const [px, py] of outerPts) setPx(g, px, py, '#334155');
      for (const [px, py] of innerPts) setPx(g, px, py, '#1E293B');
    } else if (isHot) {
      for (const [px, py] of outerPts) setPx(g, px, py, '#FF3B5C');
      for (const [px, py] of innerPts) setPx(g, px, py, '#F59E0B');
      setPx(g, 7, yt, '#ECE6D4');
    } else {
      for (const [px, py] of outerPts) setPx(g, px, py, '#7A1F33');
      for (const [px, py] of innerPts) setPx(g, px, py, '#92400E');
      setPx(g, 7, yt, '#F59E0B');
    }
  }

  return g;
}

function getFloorChevronPlateSprite(
  dir: Direction,
  lit: boolean,
  pulseFrame: 0 | 1 | 2 | 'steady'
): HTMLCanvasElement | null {
  const key = `fchev|${dir}|${lit ? `lit_${pulseFrame}` : 'unlit'}`;
  const cached = doorSpriteCache.get(key);
  if (cached) return cached;

  const northGrid = buildCanonicalNorthFloorChevronPlate(lit, pulseFrame);
  const oriented = orientNorthGrid(northGrid, dir);
  const baked = bakeGridToCanvas(oriented);
  if (baked) doorSpriteCache.set(key, baked);
  return baked;
}

export function renderSectorDoorFloorChevronPlate(
  ctx: CanvasRenderingContext2D,
  params: SectorDoorFloorChevronParams
): void {
  const artPx = Math.max(1, Math.round(params.artPx));
  const pulseFrame: 0 | 1 | 2 | 'steady' = !params.lit
    ? 'steady'
    : params.reducedMotion
      ? 'steady'
      : ((Math.floor(params.worldTime * 3) % 3) as 0 | 1 | 2);

  const sprite = getFloorChevronPlateSprite(params.dir, params.lit, pulseFrame);
  if (!sprite) return;

  const drawW = sprite.width * artPx;
  const drawH = sprite.height * artPx;
  const { rect, dir } = params;
  const gap = 2 * artPx;

  let dx = rect.x;
  let dy = rect.y;
  if (dir === 'north') {
    dx = Math.round(rect.x + rect.w * 0.5 - drawW * 0.5);
    dy = Math.round(rect.y + rect.h + gap);
  } else if (dir === 'south') {
    dx = Math.round(rect.x + rect.w * 0.5 - drawW * 0.5);
    dy = Math.round(rect.y - drawH - gap);
  } else if (dir === 'west') {
    dx = Math.round(rect.x + rect.w + gap);
    dy = Math.round(rect.y + rect.h * 0.5 - drawH * 0.5);
  } else {
    dx = Math.round(rect.x - drawW - gap);
    dy = Math.round(rect.y + rect.h * 0.5 - drawH * 0.5);
  }

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.globalAlpha = params.lit ? 0.96 : 0.52;
  ctx.drawImage(sprite, dx, dy, drawW, drawH);
  ctx.restore();
}

// ==================== 3) HUB FACTION DOOR KIT (CANONICAL NORTH = 44 x 12 ART PX) ====================
// Derived from the same door kit & orientation transposition helper:
//   Hub door rect is 76 x 18 CSS px = 38 x 9 art px.
//   Canonical North Hub sprite is 44 x 12 art px (88 x 24 CSS px at artPx = 2):
//     x = 3..40 (38 art px) aligns with item.rect long span; x = 0..2 and x = 41..43 are shoulder mounts!
//     y = 3..11 (9 art px) sits inside item.rect thickness; y = 0..2 extends 6 CSS px into outer wall.
const HUB_DOOR_W = 44;
const HUB_DOOR_H = 12;

function buildCanonicalNorthHubDoor(
  factionId: FactionId,
  pulseStep: 0 | 1
): PixelGrid {
  const g = makeGrid(HUB_DOOR_W, HUB_DOOR_H);

  // Palette per faction (ZERO red anywhere)
  const pal =
    factionId === 'wardens'
      ? {
          frameDark: '#1E2228',
          frameMid: '#2C313A',
          frameHi: '#4B5360',
          trimDark: '#8F471C',
          trimMid: '#D96828',
          trimHi: '#E6B82E',
          sealDim: '#8F471C',
          sealMid: '#EA732E',
          sealHi: '#FBBF24',
        }
      : factionId === 'brokers'
        ? {
            frameDark: '#140F22',
            frameMid: '#231738',
            frameHi: '#3C2961',
            trimDark: '#4A237A',
            trimMid: '#7C5CFF',
            trimHi: '#CFD3E2',
            sealDim: '#4A237A',
            sealMid: '#9E82FF',
            sealHi: '#D43FD0',
          }
        : {
            // Menders (vanguard): brass frame + teal/cyan crystal glow + warm light
            frameDark: '#5C4F34',
            frameMid: '#8A6A28',
            frameHi: '#C9A24A',
            trimDark: '#1A8A96',
            trimMid: '#2DD4BF',
            trimHi: '#C0FBFF',
            sealDim: '#1A8A96',
            sealMid: '#3FE0E0',
            sealHi: '#ECC978',
          };

  // 1. Core doorway frame (x=2..41, y=0..11) with #0B1020 outline
  fillGridRect(g, 3, 0, HUB_DOOR_W - 6, 1, OUTLINE);
  fillGridRect(g, 2, 1, HUB_DOOR_W - 4, HUB_DOOR_H - 1, OUTLINE);

  // Top lintel & jambs
  fillGridRect(g, 3, 1, HUB_DOOR_W - 6, 3, pal.frameMid);
  fillGridRect(g, 4, 1, HUB_DOOR_W - 8, 1, pal.frameHi);
  fillGridRect(g, 3, 1, 5, HUB_DOOR_H - 2, pal.frameMid);
  fillGridRect(g, 36, 1, 5, HUB_DOOR_H - 2, pal.frameMid);
  fillGridRect(g, 3, 1, 1, HUB_DOOR_H - 2, pal.frameHi);
  fillGridRect(g, 40, 1, 1, HUB_DOOR_H - 2, pal.frameDark);

  // Hinges & jamb bolts
  for (const hy of [5, 9]) {
    setPx(g, 6, hy, OUTLINE);
    setPx(g, 7, hy, pal.frameHi);
    setPx(g, 36, hy, pal.frameHi);
    setPx(g, 37, hy, OUTLINE);
  }
  for (const [bx, by] of [
    [4, 2],
    [39, 2],
    [4, 7],
    [39, 7],
    [4, 10],
    [39, 10],
  ] as const) {
    setPx(g, bx, by, pal.frameHi);
  }

  // Corridor cutout (x=8..35, y=3..10)
  fillGridRect(g, 8, 3, 28, 8, VOID_DARK);
  fillGridRect(g, 8, 3, 2, 8, TUNNEL_WALL);
  fillGridRect(g, 34, 3, 2, 8, TUNNEL_WALL);
  fillGridRect(g, 8, 3, 28, 1, TUNNEL_WALL);
  fillGridRect(g, 8, 11, 28, 1, OUTLINE);

  // Retracted shutter lips tucked inside jamb tracks (same kit as Sector doors)
  for (let y = 4; y <= 10; y++) {
    setPx(g, 8, y, pal.frameDark);
    setPx(g, 9, y, pal.frameMid);
    setPx(g, 10, y, OUTLINE);
    setPx(g, 33, y, OUTLINE);
    setPx(g, 34, y, pal.frameMid);
    setPx(g, 35, y, pal.frameDark);
  }

  // Solid energy seal bar & center emblem across doorway (y=6..8)
  const barCol = pulseStep === 0 ? pal.sealMid : pal.sealHi;
  fillGridRect(g, 10, 6, 24, 3, OUTLINE);
  fillGridRect(g, 10, 7, 24, 1, barCol);
  fillGridRect(g, 14, 9, 16, 1, pal.sealDim);
  fillGridRect(g, 17, 10, 10, 1, pal.sealDim);

  // Center emblem medallion
  fillGridRect(g, 19, 4, 6, 6, OUTLINE);
  fillGridRect(g, 20, 5, 4, 4, pal.frameDark);
  fillGridRect(g, 21, 6, 2, 2, barCol);
  setPx(g, 21, 6, factionId === 'brokers' ? '#CFD3E2' : '#ECE6D4');

  // 2. Faction-specific door frame themes & shoulder mounts (zero red)
  if (factionId === 'vanguard') {
    // MENDERS: brass frame highlight + crystals in brass cradles + warm doorway light
    fillGridRect(g, 13, 1, 18, 2, '#C9A24A');
    fillGridRect(g, 15, 1, 14, 1, '#ECC978');
    // Warm threshold lantern light inside corridor
    fillGridRect(g, 13, 10, 18, 1, pulseStep === 0 ? '#C9A24A' : '#ECC978');
    fillGridRect(g, 18, 10, 8, 1, '#ECE6D4');
    // Left & Right Brass Crystal Cradles mounted on door shoulders (x=0..3, x=40..43)
    for (const sx of [0, 40]) {
      fillGridRect(g, sx, 4, 4, 7, OUTLINE);
      fillGridRect(g, sx + 1, 8, 2, 2, '#8A6A28');
      fillGridRect(g, sx + 1, 7, 2, 1, '#ECC978');
      // Crystal prongs & teal shard
      fillGridRect(g, sx + 1, 5, 2, 3, '#1A8A96');
      fillGridRect(g, sx + 1, 4, 1, 3, pulseStep === 0 ? '#3FE0E0' : '#C0FBFF');
      setPx(g, sx + 2, 5, '#ECE6D4');
    }
  } else if (factionId === 'wardens') {
    // HARVEST: industrial frame with stacked salvage crates and scrap on shoulders
    fillGridRect(g, 11, 2, 22, 1, '#E6B82E');
    fillGridRect(g, 13, 2, 2, 1, '#1E2228');
    fillGridRect(g, 19, 2, 2, 1, '#1E2228');
    fillGridRect(g, 25, 2, 2, 1, '#1E2228');
    fillGridRect(g, 29, 2, 2, 1, '#1E2228');
    // Left shoulder: stacked salvage crate + hazard lid
    fillGridRect(g, 0, 5, 4, 6, OUTLINE);
    fillGridRect(g, 1, 6, 2, 4, '#8F471C');
    fillGridRect(g, 1, 6, 2, 1, '#EA732E');
    fillGridRect(g, 1, 8, 2, 1, '#E6B82E');
    // Right shoulder: scrap plate & orange drum
    fillGridRect(g, 40, 4, 4, 7, OUTLINE);
    fillGridRect(g, 41, 5, 2, 5, '#4B5360');
    fillGridRect(g, 41, 7, 2, 2, '#D96828');
    setPx(g, 41, 5, '#C7CCD4');
  } else {
    // CHORUS-BOUND: obsidian frame + cold magenta/indigo server filaments around small data-spire
    fillGridRect(g, 12, 1, 20, 1, '#CFD3E2');
    fillGridRect(g, 15, 2, 14, 1, pulseStep === 0 ? '#7C5CFF' : '#D43FD0');
    // Left shoulder: coiled indigo/magenta server filament conduits
    fillGridRect(g, 0, 5, 4, 6, OUTLINE);
    fillGridRect(g, 1, 6, 2, 4, '#231738');
    setPx(g, 1, 6, '#7C5CFF');
    setPx(g, 2, 7, '#D43FD0');
    setPx(g, 1, 8, '#9E82FF');
    setPx(g, 2, 9, '#7C5CFF');
    // Right shoulder: small data-spire with pulsing magenta/silver filament node
    fillGridRect(g, 40, 2, 4, 9, OUTLINE);
    fillGridRect(g, 41, 5, 2, 5, '#231738');
    fillGridRect(g, 41, 3, 1, 6, '#7C5CFF');
    setPx(g, 41, 3, pulseStep === 0 ? '#D43FD0' : '#CFD3E2');
    setPx(g, 42, 7, '#D43FD0');
    setPx(g, 42, 8, '#9E82FF');
  }

  return g;
}

export function getHubDoorSprite(
  dir: 'north' | 'west' | 'south' | 'east',
  factionId: FactionId,
  pulseStep: 0 | 1
): HTMLCanvasElement | null {
  const key = `hub|${dir}|${factionId}|p${pulseStep}`;
  const cached = doorSpriteCache.get(key);
  if (cached) return cached;

  const northGrid = buildCanonicalNorthHubDoor(factionId, pulseStep);
  const oriented = orientNorthGrid(northGrid, dir);
  const baked = bakeGridToCanvas(oriented);
  if (baked) doorSpriteCache.set(key, baked);
  return baked;
}

export function renderPixelHubDoor(
  ctx: CanvasRenderingContext2D,
  params: HubDoorRenderParams
): void {
  const artPx = Math.max(1, Math.round(params.artPx));
  const pulseStep: 0 | 1 = (Math.floor(params.worldTime * 2) % 2) as 0 | 1;
  const sprite = getHubDoorSprite(params.dir, params.factionId, pulseStep);
  if (!sprite) return;

  const drawW = sprite.width * artPx;
  const drawH = sprite.height * artPx;
  const { rect, dir } = params;

  // Align the 38 x 9 art-px core doorway directly onto item.rect (76 x 18 CSS px),
  // with 3 art px (6 CSS px) wall flange & shoulder mounts extending outward.
  let dx = rect.x;
  let dy = rect.y;
  if (dir === 'north') {
    dx = Math.round(rect.x - 3 * artPx);
    dy = Math.round(rect.y - 3 * artPx);
  } else if (dir === 'south') {
    dx = Math.round(rect.x - 3 * artPx);
    dy = Math.round(rect.y);
  } else if (dir === 'west') {
    dx = Math.round(rect.x - 3 * artPx);
    dy = Math.round(rect.y - 3 * artPx);
  } else {
    dx = Math.round(rect.x);
    dy = Math.round(rect.y - 3 * artPx);
  }

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sprite, dx, dy, drawW, drawH);
  ctx.restore();
}

// ==================== 4) DEV-ONLY TRUE DOOR RECT OVERLAY ====================
export function renderDoorRectDebugOverlay(
  ctx: CanvasRenderingContext2D,
  doors: ReadonlyArray<{
    dir: Direction;
    rect: { x: number; y: number; w: number; h: number };
    tag: string;
  }>,
  artPx: number
): void {
  if (!import.meta.env.DEV || !isDoorRectDebugOverlayEnabled()) return;
  const px = Math.max(1, Math.round(artPx));

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.font = 'bold 10px "Silkscreen", "DotGothic16", monospace';

  for (const d of doors) {
    const { x, y, w, h } = d.rect;
    // Crisp 1px true rect outline (#38BDF8) + #0B1020 shadow
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(x - 1, y - 1, w + 2, 1);
    ctx.fillRect(x - 1, y + h, w + 2, 1);
    ctx.fillRect(x - 1, y, 1, h);
    ctx.fillRect(x + w, y, 1, h);

    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(x, y, w, 1);
    ctx.fillRect(x, y + h - 1, w, 1);
    ctx.fillRect(x, y, 1, h);
    ctx.fillRect(x + w - 1, y, 1, h);

    // Center crosshair inside true rect
    const cx = Math.round(x + w * 0.5);
    const cy = Math.round(y + h * 0.5);
    ctx.fillStyle = '#FDE047';
    ctx.fillRect(cx - 2, cy, 5, 1);
    ctx.fillRect(cx, cy - 2, 1, 5);

    const tx =
      d.dir === 'west'
        ? x + w + 4 * px
        : d.dir === 'east'
          ? x - 4 * px
          : cx;
    const ty =
      d.dir === 'north'
        ? y + h + 4 * px
        : d.dir === 'south'
          ? y - 6 * px
          : cy - 6 * px;

    const tw = Math.ceil(ctx.measureText(d.tag).width) + 6;
    const bx =
      d.dir === 'west'
        ? tx
        : d.dir === 'east'
          ? tx - tw
          : Math.round(tx - tw * 0.5);
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(bx - 1, ty - 1, tw + 2, 14);
    ctx.fillStyle = '#060A12';
    ctx.fillRect(bx, ty, tw, 12);
    ctx.fillStyle = '#38BDF8';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(d.tag, bx + 3, ty + 6.5);
  }

  ctx.restore();
}
