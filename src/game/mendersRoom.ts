/**
 * Blind Spot Hub — Menders Room pixel-art environment & props (VISUALS ONLY).
 *
 * Strictly enforces:
 * - Single art-pixel grid matching ARENA_ART_PIXEL_SIZE = 2 (PX = 2).
 * - 1px dark outline (#0B1020) on all props and structures.
 * - Zero smooth vector arcs, zero gradients, zero blur, zero soft glow, zero red (#FF3B5C).
 * - Ordered Bayer dither bands for all floor light pools & rafter light shafts.
 * - Separate deterministic RNG stream (`MendersDecorRng`) so gameplay RNG is unaffected.
 * - Max animation rate <= 3 steps/sec; clean static `reducedMotion` fallback on every effect.
 * - Zero changes to interaction footprints, radii, doors, logic, copy, or collision boxes.
 */

import { ARENA_ART_PIXEL_SIZE } from './arenaRenderer';
import type { ArenaRect } from './engineTypesFallback';
import { getFactionDef } from './factions';
import { drawPixelLine } from './fxSprites';
import type { HubInteractableInstance, HubRect } from './hubObjects';
import { getFactionTheme } from './theme';

const PX = ARENA_ART_PIXEL_SIZE;
const TILE = 16;

export const MENDERS_PAL = {
  void: '#05080f',
  panelBg: '#060a12',
  outline: '#0B1020',
  floorSeam: '#131A29',
  navy: '#1C2740',
  floorPlate: '#1F283C',
  warmSteel: '#232A38',
  padPlate: '#2B3B58',
  // Low-contrast woven ivory-teal floor & rug tones
  floorTealDeep: '#162133',
  floorTealMid: '#1C2C40',
  floorTealIvory: '#24384C',
  rugBase: '#173240',
  rugWeave: '#1E4654',
  rugIvory: '#355A66',
  // Gunmetal
  gunDark: '#1E2228',
  gun: '#2C313A',
  gunLight: '#4B5360',
  gunTrim: '#78808C',
  // Warm & tarnished brass + gold solder kintsugi
  brassDark: '#5C4F34',
  tarnishedBrass: '#8A6A28',
  brass: '#C9A24A',
  brassLight: '#ECC978',
  kintsugiGold: '#E6B82E',
  // Matte ivory ceramic & linen
  ceramicShade: '#8A8472',
  ivoryShade: '#B8B19B',
  ivory: '#ECE6D4',
  // Timber & sage-teal herbs
  timberDim: '#524333',
  timber: '#6B5842',
  leather: '#62402A',
  herbTeal: '#2E6F64',
  herbLight: '#5BD6A0',
  // Amber work-light
  amberDim: '#7C5A14',
  amberWarm: '#D96828',
  amberBright: '#E6B82E',
  amberCore: '#ECC978',
  // Menders teal / cyan energy
  menderDim: '#1A8A96',
  mender: getFactionDef('vanguard').color, // #2dd4bf
  menderCyan: getFactionTheme('vanguard').primary, // #3FE0E0
  menderIce: '#C0FBFF',
  slateTeal: '#3A5463',
} as const;

export interface MendersProp {
  id: string;
  kind: 'pylon_left' | 'pylon_right' | 'weapon_rack' | 'reliquary';
  x: number;
  y: number;
  w: number;
  h: number;
  sortY: number;
  sprite: HTMLCanvasElement;
  collider?: HubRect;
  phaseOffset: number;
}

export interface MendersDecorProp {
  id: string;
  kind: 'crystal_cradle' | 'healing_bay_piece' | 'bench_stool' | 'floor_lantern';
  crystalTone?: 'teal' | 'amber';
  x: number; // CSS px
  y: number; // CSS px
  w: number; // CSS px
  h: number; // CSS px
  sortY: number;
  sprite: HTMLCanvasElement;
  phaseOffset: number;
  /** Offset of crystal tip/heart (in art px) for stepped pulse & drip overlay. */
  animAx?: number;
  animAy?: number;
}

export interface MendersWallAnim {
  kind: 'chime' | 'lantern' | 'vial_glint';
  x: number; // CSS px
  y: number; // CSS px
  phaseOffset: number;
}

export interface MendersEnvironmentData {
  key: string;
  floorAndWalls: HTMLCanvasElement;
  roomArena: ArenaRect;
  props: MendersProp[];
  decorProps: MendersDecorProp[];
  wallAnims: MendersWallAnim[];
  colliders: HubRect[];
  amberLampPos: { x: number; y: number };
  shrineCenter: { x: number; y: number };
  doorCenter: { x: number; y: number };
  pylonLeftCenter: { x: number; y: number };
  pylonRightCenter: { x: number; y: number };
}

/** Isolated PRNG stream exclusively for Menders Room visual dressing. */
class MendersDecorRng {
  private s: number;
  constructor(seed: number) {
    this.s = (seed >>> 0) || 1;
  }
  next(): number {
    let t = (this.s = (this.s + 0x6d2b79f5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  int(maxExclusive: number): number {
    return maxExclusive <= 1 ? 0 : Math.floor(this.next() * maxExclusive);
  }
  pick<T>(arr: readonly T[]): T {
    return arr[this.int(arr.length)];
  }
}

function snapPx(n: number): number {
  return Math.round(n / PX) * PX;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return [c, ctx];
}

function oRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  outline: string = MENDERS_PAL.outline
): void {
  const ix = Math.round(x);
  const iy = Math.round(y);
  const iw = Math.round(w);
  const ih = Math.round(h);
  ctx.fillStyle = outline;
  ctx.fillRect(ix - 1, iy - 1, iw + 2, ih + 2);
  ctx.fillStyle = fill;
  ctx.fillRect(ix, iy, iw, ih);
}

/** 4x4 ordered Bayer threshold test for crisp multi-band dithered lighting (zero gradients/blur). */
const BAYER_4X4: readonly (readonly number[])[] = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

/** 2x2-cell ordered Bayer dithered ellipse (strictly 2x2 art-pixel cell blocks, zero gradients/blur). */
function drawBayer2x2DitherEllipse(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  bands: ReadonlyArray<{ frac: number; threshold: number; color: string }>,
  clip?: { minX: number; maxX: number; minY: number; maxY: number }
): void {
  const x0 = Math.max(clip ? clip.minX : -9999, Math.floor(cx - rx));
  const x1 = Math.min(clip ? clip.maxX : 9999, Math.ceil(cx + rx));
  const y0 = Math.max(clip ? clip.minY : -9999, Math.floor(cy - ry));
  const y1 = Math.min(clip ? clip.maxY : 9999, Math.ceil(cy + ry));
  for (let py = y0; py <= y1; py++) {
    for (let px = x0; px <= x1; px++) {
      const dx = (px - cx) / rx;
      const dy = (py - cy) / ry;
      const r2 = dx * dx + dy * dy;
      if (r2 > 1) continue;
      const distFrac = Math.sqrt(r2);
      const cellX = Math.floor(px / 2);
      const cellY = Math.floor(py / 2);
      const bVal = BAYER_4X4[((cellY % 4) + 4) % 4][((cellX % 4) + 4) % 4];
      for (let i = 0; i < bands.length; i++) {
        const b = bands[i];
        if (distFrac <= b.frac && bVal <= b.threshold) {
          ctx.fillStyle = b.color;
          ctx.fillRect(px, py, 1, 1);
          break;
        }
      }
    }
  }
}

function drawOrderedDitherEllipse(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  bands: ReadonlyArray<{ frac: number; threshold: number; color: string }>
): void {
  drawBayer2x2DitherEllipse(ctx, cx, cy, rx, ry, bands);
}

/** Draws a 1px pixel-stepped circular/elliptical arc using integer art pixels (never vector arc). */
function drawSteppedArcInlay(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  clipMinX: number,
  clipMaxX: number,
  clipMinY: number,
  clipMaxY: number,
  color: string,
  steps = 72
): void {
  ctx.fillStyle = color;
  let lastX = -9999;
  let lastY = -9999;
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const px = Math.round(cx + Math.cos(a) * rx);
    const py = Math.round(cy + Math.sin(a) * ry);
    if (px === lastX && py === lastY) continue;
    lastX = px;
    lastY = py;
    if (px < clipMinX || px > clipMaxX || py < clipMinY || py > clipMaxY) continue;
    ctx.fillRect(px, py, 1, 1);
  }
}

function drawBrassNode(ctx: CanvasRenderingContext2D, ax: number, ay: number): void {
  const ix = Math.round(ax);
  const iy = Math.round(ay);
  ctx.fillStyle = MENDERS_PAL.outline;
  ctx.fillRect(ix - 1, iy - 1, 3, 3);
  ctx.fillStyle = MENDERS_PAL.tarnishedBrass;
  ctx.fillRect(ix - 1, iy, 3, 1);
  ctx.fillRect(ix, iy - 1, 1, 3);
  ctx.fillStyle = MENDERS_PAL.brassLight;
  ctx.fillRect(ix, iy, 1, 1);
}

/** Draws a compact hanging teal banner with a stepped crystal-in-cradle Menders emblem. */
function drawWallMendersBanner(
  ctx: CanvasRenderingContext2D,
  cx: number,
  topY: number,
  widthArt: number,
  heightArt: number
): void {
  const bx = Math.round(cx - widthArt / 2);
  const by = Math.round(topY);
  // Brass crossbar & bracket finials
  oRect(ctx, bx - 1, by, widthArt + 2, 2, MENDERS_PAL.tarnishedBrass);
  ctx.fillStyle = MENDERS_PAL.brassLight;
  ctx.fillRect(bx - 1, by, widthArt + 2, 1);
  // Teal banner body
  oRect(ctx, bx, by + 2, widthArt, heightArt - 3, MENDERS_PAL.menderDim);
  ctx.fillStyle = MENDERS_PAL.mender;
  ctx.fillRect(bx + 1, by + 2, widthArt - 2, heightArt - 5);
  // Brass edge hems
  ctx.fillStyle = MENDERS_PAL.brass;
  ctx.fillRect(bx + 1, by + 2, 1, heightArt - 4);
  ctx.fillRect(bx + widthArt - 2, by + 2, 1, heightArt - 4);
  // Notched bottom fringe
  const tabW = Math.max(2, Math.floor((widthArt - 2) / 2));
  oRect(ctx, bx, by + heightArt - 1, tabW, 2, MENDERS_PAL.menderDim);
  oRect(ctx, bx + widthArt - tabW, by + heightArt - 1, tabW, 2, MENDERS_PAL.menderDim);
  ctx.fillStyle = MENDERS_PAL.brassLight;
  ctx.fillRect(bx + 1, by + heightArt, Math.max(1, tabW - 1), 1);
  ctx.fillRect(bx + widthArt - tabW, by + heightArt, Math.max(1, tabW - 1), 1);

  // Simple stepped crystal-in-cradle Menders glyph centered on cloth
  const gx = Math.round(cx);
  const gy = by + Math.max(4, Math.floor(heightArt * 0.35));
  // Stepped U-cradle in brass
  ctx.fillStyle = MENDERS_PAL.brassLight;
  ctx.fillRect(gx - 2, gy + 1, 1, 2);
  ctx.fillRect(gx + 2, gy + 1, 1, 2);
  ctx.fillRect(gx - 1, gy + 3, 3, 1);
  // Stepped ivory/cyan diamond crystal seated in the cradle
  ctx.fillStyle = MENDERS_PAL.ivory;
  ctx.fillRect(gx, gy - 1, 1, 3);
  ctx.fillStyle = MENDERS_PAL.menderIce;
  ctx.fillRect(gx - 1, gy, 3, 1);
}

/**
 * Checks whether a decorative center point sits strictly outside every interactable radius
 * and at least `minDoorDistPx` CSS px away from any doorway rectangle.
 */
function isDecorSpotClear(
  cxCss: number,
  cyCss: number,
  items: readonly HubInteractableInstance[],
  minDoorDistPx = 112
): boolean {
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    if (it.kind === 'door') {
      const nearestX = Math.max(it.rect.x, Math.min(cxCss, it.rect.x + it.rect.w));
      const nearestY = Math.max(it.rect.y, Math.min(cyCss, it.rect.y + it.rect.h));
      if (Math.hypot(cxCss - nearestX, cyCss - nearestY) < minDoorDistPx) {
        return false;
      }
    } else {
      if (Math.hypot(cxCss - it.cx, cyCss - it.cy) < it.interactRadius + 14) {
        return false;
      }
    }
  }
  return true;
}

// ==================== BAKED EXISTING MENDERS PROP SPRITES ====================

function bakeBioMechanicalPylon(): HTMLCanvasElement {
  // 14 x 24 art px = 28 x 48 CSS px
  const [c, ctx] = makeCanvas(14, 24);
  oRect(ctx, 2, 18, 10, 4, MENDERS_PAL.tarnishedBrass);
  ctx.fillStyle = MENDERS_PAL.brass;
  ctx.fillRect(2, 18, 10, 1);
  ctx.fillStyle = MENDERS_PAL.brassDark;
  ctx.fillRect(2, 21, 10, 1);

  oRect(ctx, 3, 12, 8, 6, MENDERS_PAL.ivoryShade);
  ctx.fillStyle = MENDERS_PAL.ivory;
  ctx.fillRect(3, 12, 2, 6);
  ctx.fillStyle = MENDERS_PAL.ceramicShade;
  ctx.fillRect(9, 12, 2, 6);
  ctx.fillStyle = MENDERS_PAL.kintsugiGold;
  ctx.fillRect(5, 13, 1, 1);
  ctx.fillRect(6, 14, 2, 1);
  ctx.fillRect(8, 15, 1, 2);

  oRect(ctx, 4, 3, 6, 9, MENDERS_PAL.brassDark);
  ctx.fillStyle = MENDERS_PAL.menderDim;
  ctx.fillRect(5, 3, 4, 9);
  ctx.fillStyle = MENDERS_PAL.mender;
  ctx.fillRect(6, 4, 2, 7);

  oRect(ctx, 2, 2, 10, 2, MENDERS_PAL.brass);
  ctx.fillStyle = MENDERS_PAL.brassLight;
  ctx.fillRect(3, 2, 6, 1);
  oRect(ctx, 3, 6, 8, 2, MENDERS_PAL.brass);
  oRect(ctx, 3, 10, 8, 2, MENDERS_PAL.tarnishedBrass);

  ctx.fillStyle = MENDERS_PAL.brassLight;
  ctx.fillRect(2, 4, 1, 2);
  ctx.fillRect(11, 4, 1, 2);
  ctx.fillRect(2, 8, 1, 2);
  ctx.fillRect(11, 8, 1, 2);
  return c;
}

function bakeWeaponRack(): HTMLCanvasElement {
  // 28 x 22 art px = 56 x 44 CSS px
  const [c, ctx] = makeCanvas(28, 22);
  oRect(ctx, 1, 17, 26, 4, MENDERS_PAL.timberDim);
  ctx.fillStyle = MENDERS_PAL.timber;
  ctx.fillRect(1, 17, 26, 1);
  ctx.fillStyle = MENDERS_PAL.tarnishedBrass;
  ctx.fillRect(2, 18, 3, 2);
  ctx.fillRect(23, 18, 3, 2);

  oRect(ctx, 1, 7, 26, 3, MENDERS_PAL.timber);
  ctx.fillStyle = MENDERS_PAL.brassDark;
  ctx.fillRect(1, 7, 26, 1);
  ctx.fillStyle = MENDERS_PAL.brass;
  ctx.fillRect(13, 7, 2, 11);

  const spearXs = [3, 7, 10];
  for (let i = 0; i < spearXs.length; i++) {
    const sx = spearXs[i];
    ctx.fillStyle = MENDERS_PAL.outline;
    ctx.fillRect(sx - 1, 5, 3, 14);
    ctx.fillStyle = MENDERS_PAL.tarnishedBrass;
    ctx.fillRect(sx, 5, 1, 14);
    ctx.fillStyle = MENDERS_PAL.brassLight;
    ctx.fillRect(sx, 7, 1, 2);
    ctx.fillStyle = MENDERS_PAL.brass;
    ctx.fillRect(sx - 1, 4, 3, 2);
    ctx.fillStyle = MENDERS_PAL.outline;
    ctx.fillRect(sx - 2, 0, 1, 5);
    ctx.fillRect(sx + 2, 0, 1, 5);
    ctx.fillStyle = MENDERS_PAL.brassLight;
    ctx.fillRect(sx - 1, 1, 1, 4);
    ctx.fillRect(sx + 1, 1, 1, 4);
    ctx.fillStyle = i === 1 ? MENDERS_PAL.menderIce : MENDERS_PAL.menderCyan;
    ctx.fillRect(sx, 2, 1, 2);
  }

  const drawHarmonicRifle = (rx: number) => {
    oRect(ctx, rx, 12, 4, 5, MENDERS_PAL.ivoryShade);
    ctx.fillStyle = MENDERS_PAL.ivory;
    ctx.fillRect(rx, 12, 2, 5);
    oRect(ctx, rx, 8, 4, 4, MENDERS_PAL.brass);
    ctx.fillStyle = MENDERS_PAL.brassLight;
    ctx.fillRect(rx, 8, 2, 2);
    oRect(ctx, rx + 1, 2, 2, 6, MENDERS_PAL.gunDark);
    ctx.fillStyle = MENDERS_PAL.menderCyan;
    ctx.fillRect(rx + 1, 3, 1, 5);
    ctx.fillStyle = MENDERS_PAL.menderIce;
    ctx.fillRect(rx + 1, 2, 1, 2);
    ctx.fillStyle = MENDERS_PAL.kintsugiGold;
    ctx.fillRect(rx, 11, 4, 1);
  };
  drawHarmonicRifle(16);
  drawHarmonicRifle(22);

  return c;
}

function bakeHexagonalReliquary(variant: 0 | 1): HTMLCanvasElement {
  // 14 x 18 art px = 28 x 36 CSS px
  const [c, ctx] = makeCanvas(14, 18);
  oRect(ctx, 2, 14, 10, 3, MENDERS_PAL.brassDark);
  ctx.fillStyle = MENDERS_PAL.tarnishedBrass;
  ctx.fillRect(3, 14, 8, 2);

  const hexRows: ReadonlyArray<readonly [number, number]> = [
    [5, 8],
    [6, 10],
    [7, 12],
    [8, 12],
    [9, 12],
    [10, 12],
    [11, 12],
    [12, 10],
    [13, 8],
  ];
  ctx.fillStyle = MENDERS_PAL.outline;
  for (const [ry, rw] of hexRows) {
    const rx = Math.round((14 - rw) / 2);
    ctx.fillRect(rx - 1, ry - 1, rw + 2, 3);
  }
  for (let i = 0; i < hexRows.length; i++) {
    const [ry, rw] = hexRows[i];
    const rx = Math.round((14 - rw) / 2);
    ctx.fillStyle =
      i <= 1 ? MENDERS_PAL.ivory : i >= 7 ? MENDERS_PAL.ceramicShade : MENDERS_PAL.ivoryShade;
    ctx.fillRect(rx, ry, rw, 1);
    ctx.fillStyle = i < 5 ? MENDERS_PAL.brass : MENDERS_PAL.tarnishedBrass;
    ctx.fillRect(rx, ry, 1, 1);
    ctx.fillRect(rx + rw - 1, ry, 1, 1);
  }
  ctx.fillStyle = MENDERS_PAL.tarnishedBrass;
  ctx.fillRect(5, 7, 4, 4);
  ctx.fillStyle = MENDERS_PAL.menderDim;
  ctx.fillRect(6, 8, 2, 2);
  ctx.fillStyle = MENDERS_PAL.kintsugiGold;
  if (variant === 0) {
    ctx.fillRect(3, 7, 2, 1);
    ctx.fillRect(4, 8, 1, 2);
    ctx.fillRect(8, 11, 2, 1);
    ctx.fillRect(10, 10, 1, 1);
  } else {
    ctx.fillRect(9, 6, 2, 1);
    ctx.fillRect(8, 7, 1, 2);
    ctx.fillRect(3, 10, 2, 1);
  }

  oRect(ctx, 4, 3, 6, 2, MENDERS_PAL.brass);
  ctx.fillStyle = MENDERS_PAL.brassLight;
  ctx.fillRect(5, 3, 4, 1);
  oRect(ctx, 5, 1, 4, 2, MENDERS_PAL.tarnishedBrass);
  ctx.fillStyle = MENDERS_PAL.amberBright;
  ctx.fillRect(6, 1, 2, 1);

  return c;
}

// ==================== NEW NON-SOLID DECOR SPRITES ====================

function bakeCrystalCradleDecor(tone: 'teal' | 'amber'): HTMLCanvasElement {
  // 10 x 13 art px = 20 x 26 CSS px (compact corner/wall brass pedestal holding a faceted crystal)
  const [c, ctx] = makeCanvas(10, 13);
  // Matte ivory ceramic base + tarnished brass collar
  oRect(ctx, 2, 9, 6, 3, MENDERS_PAL.ivoryShade);
  ctx.fillStyle = MENDERS_PAL.ivory;
  ctx.fillRect(2, 9, 2, 3);
  ctx.fillStyle = MENDERS_PAL.tarnishedBrass;
  ctx.fillRect(2, 11, 6, 1);
  // Small curved brass cradle jaws
  oRect(ctx, 2, 5, 2, 4, MENDERS_PAL.brass);
  ctx.fillStyle = MENDERS_PAL.brassLight;
  ctx.fillRect(2, 5, 1, 3);
  oRect(ctx, 6, 5, 2, 4, MENDERS_PAL.brass);
  ctx.fillStyle = MENDERS_PAL.tarnishedBrass;
  ctx.fillRect(7, 6, 1, 3);
  oRect(ctx, 3, 7, 4, 2, MENDERS_PAL.brassDark);
  // Faceted crystal body (static base frame; stepped brighter heart drawn per frame)
  const darkCol = tone === 'teal' ? MENDERS_PAL.menderDim : MENDERS_PAL.amberWarm;
  const midCol = tone === 'teal' ? MENDERS_PAL.mender : MENDERS_PAL.amberBright;
  const hiCol = tone === 'teal' ? MENDERS_PAL.menderIce : MENDERS_PAL.amberCore;
  ctx.fillStyle = MENDERS_PAL.outline;
  ctx.fillRect(4, 1, 2, 6);
  ctx.fillRect(3, 2, 4, 4);
  ctx.fillStyle = darkCol;
  ctx.fillRect(4, 2, 2, 4);
  ctx.fillStyle = midCol;
  ctx.fillRect(3, 3, 3, 3);
  ctx.fillStyle = hiCol;
  ctx.fillRect(4, 2, 1, 2);
  return c;
}

function bakeHealingCot(): HTMLCanvasElement {
  // 18 x 11 art px = 36 x 22 CSS px (horizontal brass-framed cot with ivory linen + teal fold)
  const [c, ctx] = makeCanvas(18, 11);
  // Corner brass feet / posts
  oRect(ctx, 1, 2, 2, 8, MENDERS_PAL.tarnishedBrass);
  oRect(ctx, 15, 2, 2, 8, MENDERS_PAL.tarnishedBrass);
  ctx.fillStyle = MENDERS_PAL.brassLight;
  ctx.fillRect(1, 2, 1, 2);
  ctx.fillRect(15, 2, 1, 2);
  // Brass side bedframe rails
  oRect(ctx, 2, 2, 14, 7, MENDERS_PAL.brass);
  ctx.fillStyle = MENDERS_PAL.brassDark;
  ctx.fillRect(2, 8, 14, 1);
  // Crisp ivory linen mattress & pillow
  ctx.fillStyle = MENDERS_PAL.ivoryShade;
  ctx.fillRect(3, 3, 12, 5);
  ctx.fillStyle = MENDERS_PAL.ivory;
  ctx.fillRect(3, 3, 5, 4); // clean ivory pillow & upper sheet
  ctx.fillStyle = MENDERS_PAL.ceramicShade;
  ctx.fillRect(7, 3, 1, 4);
  // Folded Menders teal recovery blanket at foot of cot
  ctx.fillStyle = MENDERS_PAL.menderDim;
  ctx.fillRect(10, 3, 5, 5);
  ctx.fillStyle = MENDERS_PAL.mender;
  ctx.fillRect(10, 3, 4, 3);
  ctx.fillStyle = MENDERS_PAL.brassLight;
  ctx.fillRect(10, 3, 1, 5); // brass piping on blanket fold
  return c;
}

function bakeCrystalDripStand(): HTMLCanvasElement {
  // 8 x 14 art px = 16 x 28 CSS px (slim brass medical IV stand suspending a teal crystal vial)
  const [c, ctx] = makeCanvas(8, 14);
  // Weighted tripod brass base
  oRect(ctx, 2, 11, 4, 2, MENDERS_PAL.tarnishedBrass);
  ctx.fillStyle = MENDERS_PAL.brass;
  ctx.fillRect(3, 11, 2, 1);
  // Vertical brass rod
  oRect(ctx, 3, 2, 2, 9, MENDERS_PAL.brass);
  ctx.fillStyle = MENDERS_PAL.brassLight;
  ctx.fillRect(3, 2, 1, 8);
  // Top hanger hook extending right
  oRect(ctx, 3, 1, 4, 2, MENDERS_PAL.tarnishedBrass);
  ctx.fillStyle = MENDERS_PAL.brassLight;
  ctx.fillRect(4, 1, 3, 1);
  // Suspended translucent crystal drip reservoir
  oRect(ctx, 5, 3, 2, 4, MENDERS_PAL.menderDim);
  ctx.fillStyle = MENDERS_PAL.menderCyan;
  ctx.fillRect(5, 4, 2, 2);
  ctx.fillStyle = MENDERS_PAL.menderIce;
  ctx.fillRect(5, 3, 1, 1);
  return c;
}

function bakeFoldedLinenShelf(): HTMLCanvasElement {
  // 12 x 12 art px = 24 x 24 CSS px (compact brass-bracket shelf stacked with folded ivory & teal linens)
  const [c, ctx] = makeCanvas(12, 12);
  // Timber & brass cabinet legs
  oRect(ctx, 1, 2, 10, 9, MENDERS_PAL.timberDim);
  ctx.fillStyle = MENDERS_PAL.tarnishedBrass;
  ctx.fillRect(1, 2, 10, 1);
  ctx.fillRect(1, 6, 10, 1);
  ctx.fillRect(1, 10, 10, 1);
  ctx.fillStyle = MENDERS_PAL.brassLight;
  ctx.fillRect(1, 2, 2, 1);
  ctx.fillRect(9, 2, 2, 1);
  // Top shelf: stacked folded ivory towels
  ctx.fillStyle = MENDERS_PAL.ivoryShade;
  ctx.fillRect(2, 3, 8, 3);
  ctx.fillStyle = MENDERS_PAL.ivory;
  ctx.fillRect(2, 3, 7, 1);
  ctx.fillRect(3, 5, 6, 1);
  // Lower shelf: folded teal & ivory cloths
  ctx.fillStyle = MENDERS_PAL.menderDim;
  ctx.fillRect(2, 7, 4, 3);
  ctx.fillStyle = MENDERS_PAL.mender;
  ctx.fillRect(2, 7, 4, 1);
  ctx.fillStyle = MENDERS_PAL.ivory;
  ctx.fillRect(7, 7, 3, 3);
  ctx.fillStyle = MENDERS_PAL.ivoryShade;
  ctx.fillRect(7, 9, 3, 1);
  return c;
}

function bakeWorkshopStool(variant: 0 | 1): HTMLCanvasElement {
  // 7 x 7 art px = 14 x 14 CSS px (non-solid wooden & brass workbench stool)
  const [c, ctx] = makeCanvas(7, 7);
  // Splayed legs + brass footrest bar
  oRect(ctx, 1, 3, 1, 3, MENDERS_PAL.timberDim);
  oRect(ctx, 5, 3, 1, 3, MENDERS_PAL.timberDim);
  ctx.fillStyle = MENDERS_PAL.brassDark;
  ctx.fillRect(2, 4, 3, 1);
  // Stool seat with 1px #0B1020 outline
  oRect(ctx, 1, 1, 5, 2, MENDERS_PAL.timber);
  ctx.fillStyle = MENDERS_PAL.brass;
  ctx.fillRect(1, 1, 1, 1);
  ctx.fillRect(5, 1, 1, 1);
  if (variant === 1) {
    // Folded Menders teal cloth cushion corner for asymmetric visual character
    ctx.fillStyle = MENDERS_PAL.menderDim;
    ctx.fillRect(2, 1, 3, 1);
    ctx.fillStyle = MENDERS_PAL.mender;
    ctx.fillRect(2, 1, 2, 1);
  } else {
    ctx.fillStyle = MENDERS_PAL.ivoryShade;
    ctx.fillRect(2, 1, 3, 1);
  }
  return c;
}

function bakeFloorBrassLantern(): HTMLCanvasElement {
  // 7 x 9 art px = 14 x 18 CSS px (non-solid brass floor lantern)
  const [c, ctx] = makeCanvas(7, 9);
  // Stepped tarnished brass base
  oRect(ctx, 1, 6, 5, 2, MENDERS_PAL.tarnishedBrass);
  ctx.fillStyle = MENDERS_PAL.brassDark;
  ctx.fillRect(1, 7, 5, 1);
  // Lantern glass housing & vertical brass corner bars
  oRect(ctx, 2, 3, 3, 3, MENDERS_PAL.amberBright);
  ctx.fillStyle = MENDERS_PAL.amberCore;
  ctx.fillRect(3, 4, 1, 2);
  ctx.fillStyle = MENDERS_PAL.brass;
  ctx.fillRect(1, 3, 1, 3);
  ctx.fillRect(5, 3, 1, 3);
  // Peaked brass cap & carry ring
  oRect(ctx, 1, 2, 5, 1, MENDERS_PAL.brass);
  oRect(ctx, 2, 1, 3, 1, MENDERS_PAL.brassLight);
  ctx.fillStyle = MENDERS_PAL.outline;
  ctx.fillRect(2, 0, 3, 1);
  ctx.fillStyle = MENDERS_PAL.tarnishedBrass;
  ctx.fillRect(3, 0, 1, 1);
  return c;
}

// ==================== MAIN FLOOR & WALLS BAKER ====================

function bakeMendersFloorAndWalls(
  viewW: number,
  viewH: number,
  hubArena: ArenaRect,
  mendersArena: ArenaRect,
  shrineCenterCss: { x: number; y: number },
  doorCenterCss: { x: number; y: number },
  cradleLights: ReadonlyArray<{ x: number; y: number; tone: 'teal' | 'amber' }>,
  lanternLights: ReadonlyArray<{ x: number; y: number }>,
  showHealingBayMat: boolean
): { canvas: HTMLCanvasElement; wallAnims: MendersWallAnim[] } {
  const artW = Math.max(64, Math.ceil(viewW / PX));
  const artH = Math.max(64, Math.ceil(viewH / PX));
  const [canvas, ctx] = makeCanvas(artW, artH);
  const rng = new MendersDecorRng(88412);
  const wallAnims: MendersWallAnim[] = [];

  const ax = Math.round(mendersArena.x / PX);
  const ay = Math.round(mendersArena.y / PX);
  const aw = Math.round(mendersArena.w / PX);
  const ah = Math.round(mendersArena.h / PX);
  const cxRoom = ax + Math.round(aw / 2);
  const cyRoom = ay + Math.round(ah / 2);
  const scx = Math.round(shrineCenterCss.x / PX);
  const scy = Math.round(shrineCenterCss.y / PX);
  const dcx = Math.round(doorCenterCss.x / PX);
  const dcy = Math.round(doorCenterCss.y / PX);

  // 1. Quiet dark void outside the Menders room (matches Hub sub-deck backdrop seamlessly)
  ctx.fillStyle = MENDERS_PAL.void;
  ctx.fillRect(0, 0, artW, artH);
  for (let gx = 0; gx < artW; gx += 48) {
    ctx.fillStyle = MENDERS_PAL.panelBg;
    ctx.fillRect(gx, 0, 5, artH);
    ctx.fillStyle = MENDERS_PAL.outline;
    ctx.fillRect(gx + 5, 0, 1, artH);
  }
  for (let gy = 0; gy < artH; gy += 48) {
    ctx.fillStyle = MENDERS_PAL.panelBg;
    ctx.fillRect(0, gy, artW, 3);
  }
  const hxRight = Math.round((hubArena.x + hubArena.w) / PX);
  ctx.fillStyle = MENDERS_PAL.floorSeam;
  ctx.fillRect(ax + aw, cyRoom, Math.max(12, Math.min(48, hxRight - (ax + aw))), 4);

  // 2. Salvaged brass-trimmed walls surrounding the Menders room
  const wallT = 18;
  const wx = Math.max(0, ax - wallT);
  const wy = Math.max(0, ay - wallT);
  const wr = Math.min(artW, ax + aw + wallT);
  const wb = Math.min(artH, ay + ah + wallT);
  const ww = wr - wx;
  const wh = wb - wy;

  ctx.fillStyle = MENDERS_PAL.outline;
  ctx.fillRect(wx - 2, wy - 2, ww + 4, wh + 4);
  ctx.fillStyle = MENDERS_PAL.navy;
  ctx.fillRect(wx, wy, ww, wh);

  const wallColors = [
    MENDERS_PAL.panelBg,
    MENDERS_PAL.navy,
    MENDERS_PAL.floorPlate,
    MENDERS_PAL.warmSteel,
  ];
  const panelSpans = [12, 16, 20, 24] as const;

  // Helper: varied wall bay masonry + irregular brass-trimmed dark recessed panels
  const drawBrassTrimmedPanel = (px: number, py: number, pw: number, ph: number) => {
    if (pw < 5 || ph < 5) return;
    // 1px brass edge
    ctx.fillStyle = MENDERS_PAL.tarnishedBrass;
    ctx.fillRect(px, py, pw, ph);
    ctx.fillStyle = MENDERS_PAL.brass;
    ctx.fillRect(px, py, pw, 1);
    ctx.fillRect(px, py, 1, ph);
    ctx.fillStyle = MENDERS_PAL.brassLight;
    ctx.fillRect(px, py, 1, 1);
    // Dark recessed center with top/left shadow bevel
    ctx.fillStyle = MENDERS_PAL.outline;
    ctx.fillRect(px + 1, py + 1, pw - 2, ph - 2);
    ctx.fillStyle = MENDERS_PAL.panelBg;
    ctx.fillRect(px + 2, py + 2, Math.max(1, pw - 3), Math.max(1, ph - 3));
  };

  // North wall varied masonry + brass-trimmed panels + ivory dado + brass base rail
  let nCurX = wx + 2;
  let nGap = 1;
  while (nCurX < wr - 4) {
    const rawSpan = rng.pick(panelSpans);
    const pw = Math.min(rawSpan, wr - 4 - nCurX);
    const panelH = Math.max(4, ay - wy - 4);
    ctx.fillStyle = rng.pick(wallColors);
    ctx.fillRect(nCurX, wy + 2, pw, panelH);
    ctx.fillStyle = MENDERS_PAL.brassDark;
    ctx.fillRect(nCurX, wy + 2, pw, 1);
    ctx.fillRect(nCurX + pw, wy + 2, 1, panelH);
    nGap--;
    if (nGap <= 0 && pw >= 12 && panelH >= 9) {
      drawBrassTrimmedPanel(nCurX + 2, wy + 4, pw - 4, panelH - 6);
      nGap = 1 + rng.int(2);
    } else {
      ctx.fillStyle = MENDERS_PAL.tarnishedBrass;
      ctx.fillRect(nCurX + 2, wy + 3, 1, 1);
      if (pw > 10) ctx.fillRect(nCurX + pw - 3, wy + 3, 1, 1);
    }
    // Ceramic wainscot + brass rail along base of North wall
    ctx.fillStyle = MENDERS_PAL.ceramicShade;
    ctx.fillRect(nCurX, ay - 5, pw, 1);
    ctx.fillStyle = MENDERS_PAL.tarnishedBrass;
    ctx.fillRect(nCurX, ay - 4, pw, 1);
    if (rng.next() < 0.55) {
      ctx.fillStyle = MENDERS_PAL.brass;
      ctx.fillRect(nCurX + Math.floor(pw / 2), ay - 4, Math.min(3, pw), 1);
    }
    nCurX += pw + 1;
  }

  // West wall varied masonry + brass-trimmed recessed panels + dado + brass base rail
  const wSpan = Math.max(4, ax - wx - 4);
  let wCurY = wy + 4;
  let wGap = 0;
  while (wCurY < wb - 4) {
    const rawSpan = rng.pick(panelSpans);
    const ph = Math.min(rawSpan, wb - 4 - wCurY);
    ctx.fillStyle = rng.pick(wallColors);
    ctx.fillRect(wx + 2, wCurY, wSpan, ph);
    ctx.fillStyle = MENDERS_PAL.floorSeam;
    ctx.fillRect(wx + 2, wCurY + ph, wSpan, 1);
    wGap--;
    if (wGap <= 0 && ph >= 12 && wSpan >= 9 && wCurY >= ay && wCurY + ph <= ay + ah) {
      drawBrassTrimmedPanel(wx + 4, wCurY + 2, wSpan - 6, ph - 4);
      wGap = 1 + rng.int(2);
    }
    if (wCurY + ph > ay && wCurY < ay + ah) {
      const y0 = Math.max(ay, wCurY);
      const y1 = Math.min(ay + ah, wCurY + ph);
      ctx.fillStyle = MENDERS_PAL.ceramicShade;
      ctx.fillRect(ax - 5, y0, 1, y1 - y0);
      ctx.fillStyle = MENDERS_PAL.tarnishedBrass;
      ctx.fillRect(ax - 4, y0, 1, y1 - y0);
      if (rng.next() < 0.5 && y1 - y0 >= 4) {
        ctx.fillStyle = MENDERS_PAL.brass;
        ctx.fillRect(ax - 4, y0 + 1, 1, 2);
      }
    }
    wCurY += ph + 1;
  }

  // East wall varied masonry + brass-trimmed recessed panels + brass base rail (skipping East door span)
  const eSpan = Math.max(4, wr - (ax + aw) - 4);
  const doorClearMinY = dcy - 21;
  const doorClearMaxY = dcy + 21;
  let eCurY = wy + 4;
  let eGap = 1;
  while (eCurY < wb - 4) {
    const rawSpan = rng.pick(panelSpans);
    const ph = Math.min(rawSpan, wb - 4 - eCurY);
    const overlapsDoor = eCurY < doorClearMaxY && eCurY + ph > doorClearMinY;
    ctx.fillStyle = rng.pick(wallColors);
    ctx.fillRect(ax + aw + 2, eCurY, eSpan, ph);
    ctx.fillStyle = MENDERS_PAL.floorSeam;
    ctx.fillRect(ax + aw + 2, eCurY + ph, eSpan, 1);
    eGap--;
    if (!overlapsDoor && eGap <= 0 && ph >= 12 && eSpan >= 9 && eCurY >= ay && eCurY + ph <= ay + ah) {
      drawBrassTrimmedPanel(ax + aw + 5, eCurY + 2, eSpan - 6, ph - 4);
      eGap = 1 + rng.int(2);
    }
    if (eCurY + ph > ay && eCurY < ay + ah) {
      for (let ry = Math.max(ay, eCurY); ry < Math.min(ay + ah, eCurY + ph); ry++) {
        if (ry >= doorClearMinY && ry <= doorClearMaxY) continue;
        ctx.fillStyle = MENDERS_PAL.tarnishedBrass;
        ctx.fillRect(ax + aw + 3, ry, 1, 1);
        ctx.fillStyle = MENDERS_PAL.ceramicShade;
        ctx.fillRect(ax + aw + 4, ry, 1, 1);
      }
      if (!overlapsDoor && rng.next() < 0.5 && ph >= 4) {
        ctx.fillStyle = MENDERS_PAL.brass;
        ctx.fillRect(ax + aw + 3, Math.max(ay, eCurY) + 1, 1, 2);
      }
    }
    eCurY += ph + 1;
  }

  // South wall varied masonry + brass-trimmed recessed panels + ceramic dado + brass base rail
  const sSpan = Math.max(4, wb - (ay + ah) - 4);
  let sCurX = ax;
  let sGap = 0;
  while (sCurX < ax + aw) {
    const rawSpan = rng.pick(panelSpans);
    const pw = Math.min(rawSpan, ax + aw - sCurX);
    ctx.fillStyle = rng.pick(wallColors);
    ctx.fillRect(sCurX, ay + ah + 2, pw, sSpan);
    ctx.fillStyle = MENDERS_PAL.floorSeam;
    ctx.fillRect(sCurX + pw, ay + ah + 2, 1, sSpan);
    sGap--;
    if (sGap <= 0 && pw >= 12 && sSpan >= 9) {
      drawBrassTrimmedPanel(sCurX + 2, ay + ah + 5, pw - 4, sSpan - 6);
      sGap = 1 + rng.int(2);
    }
    ctx.fillStyle = MENDERS_PAL.tarnishedBrass;
    ctx.fillRect(sCurX, ay + ah + 3, pw, 1);
    ctx.fillStyle = MENDERS_PAL.ceramicShade;
    ctx.fillRect(sCurX, ay + ah + 4, pw, 1);
    if (rng.next() < 0.55 && pw >= 4) {
      ctx.fillStyle = MENDERS_PAL.brass;
      ctx.fillRect(sCurX + Math.floor(pw / 2), ay + ah + 3, Math.min(3, pw), 1);
    }
    sCurX += pw + 1;
  }

  // Outer floor rim bevel & warm brass corner gussets (preserving East doorway threshold)
  ctx.fillStyle = MENDERS_PAL.outline;
  ctx.fillRect(ax - 3, ay - 3, aw + 6, ah + 6);
  ctx.fillStyle = MENDERS_PAL.ivoryShade;
  ctx.fillRect(ax - 2, ay - 2, aw + 4, 2);
  ctx.fillRect(ax - 2, ay - 2, 2, ah + 4);
  ctx.fillStyle = MENDERS_PAL.tarnishedBrass;
  ctx.fillRect(ax - 2, ay + ah, aw + 4, 2);
  ctx.fillRect(ax + aw, ay - 2, 2, ah + 4);
  // Crisp brass trim rail highlighting the inner base edge of all 4 walls
  ctx.fillStyle = MENDERS_PAL.brass;
  ctx.fillRect(ax, ay - 1, aw, 1);
  ctx.fillRect(ax, ay + ah, aw, 1);
  ctx.fillRect(ax - 1, ay, 1, ah);
  for (let ry = ay; ry < ay + ah; ry++) {
    if (ry >= doorClearMinY && ry <= doorClearMaxY) continue;
    ctx.fillRect(ax + aw, ry, 1, 1);
  }

  const drawBrassGusset = (gx: number, gy: number) => {
    ctx.fillStyle = MENDERS_PAL.tarnishedBrass;
    ctx.fillRect(gx, gy, 5, 5);
    ctx.fillStyle = MENDERS_PAL.brassLight;
    ctx.fillRect(gx + 1, gy + 1, 2, 2);
  };
  drawBrassGusset(ax - 3, ay - 3);
  drawBrassGusset(ax + aw - 2, ay - 3);
  drawBrassGusset(ax - 3, ay + ah - 2);
  drawBrassGusset(ax + aw - 2, ay + ah - 2);

  // 3. FLOOR: Subtle woven ivory-teal tile pattern (low contrast, 3 tones, no flat fill, no yellow scratches)
  ctx.fillStyle = MENDERS_PAL.floorTealDeep;
  ctx.fillRect(ax, ay, aw, ah);
  const tilesX = Math.ceil(aw / TILE);
  const tilesY = Math.ceil(ah / TILE);
  for (let ty = 0; ty < tilesY; ty++) {
    for (let tx = 0; tx < tilesX; tx++) {
      const sx = ax + tx * TILE;
      const sy = ay + ty * TILE;
      const tw = Math.min(TILE, ax + aw - sx);
      const th = Math.min(TILE, ay + ah - sy);
      const checker = (tx + ty) % 2 === 0;

      ctx.fillStyle = checker ? MENDERS_PAL.floorTealDeep : MENDERS_PAL.floorTealMid;
      ctx.fillRect(sx, sy, tw, th);

      // Subtle low-contrast woven ivory-teal warp & weft micro-ticks (quiet, orderly)
      ctx.fillStyle = MENDERS_PAL.floorTealIvory;
      for (let wy0 = 2; wy0 < th - 1; wy0 += 4) {
        for (let wx0 = (wy0 % 8 === 2 ? 2 : 6); wx0 < tw - 2; wx0 += 8) {
          ctx.fillRect(sx + wx0, sy + wy0, 3, 1);
        }
      }
      // Tile bevel seams
      ctx.fillStyle = MENDERS_PAL.floorSeam;
      ctx.fillRect(sx, sy, tw, 1);
      ctx.fillRect(sx, sy, 1, th);
    }
  }

  // 3b. INTENTIONAL HARMONIC BRASS INLAY (1px brass concentric arcs & radial lines from Shrine toward walls & door)
  const clipMinX = ax + 2;
  const clipMaxX = ax + aw - 3;
  const clipMinY = ay + 2;
  const clipMaxY = ay + ah - 3;

  // Radial brass rays from Shrine center toward North, South, West walls, diagonal corners, and straight to East Door
  const radials: ReadonlyArray<readonly [number, number]> = [
    [scx, clipMinY],
    [scx, clipMaxY],
    [clipMinX, scy],
    [dcx - 2, dcy],
    [clipMinX + 18, clipMinY + 12],
    [clipMaxX - 18, clipMinY + 12],
    [clipMinX + 18, clipMaxY - 12],
    [clipMaxX - 18, clipMaxY - 12],
  ];
  for (let i = 0; i < radials.length; i++) {
    const [tx, ty] = radials[i];
    ctx.fillStyle = i === 3 ? MENDERS_PAL.brass : MENDERS_PAL.tarnishedBrass;
    drawPixelLine(ctx, scx, scy, tx, ty, 1);
  }

  // Concentric 1px brass harmonic arcs radiating from the central shrine
  const arcRadii: ReadonlyArray<readonly [number, number, string]> = [
    [42, 28, MENDERS_PAL.tarnishedBrass],
    [70, 46, MENDERS_PAL.brass],
    [102, 66, MENDERS_PAL.tarnishedBrass],
  ];
  for (let i = 0; i < arcRadii.length; i++) {
    const [rx, ry, col] = arcRadii[i];
    drawSteppedArcInlay(ctx, scx, scy, rx, ry, clipMinX, clipMaxX, clipMinY, clipMaxY, col, 88);
    // Brass intersection nodes where cardinal radials cross each concentric arc
    if (scx + rx <= clipMaxX) drawBrassNode(ctx, scx + rx, scy);
    if (scx - rx >= clipMinX) drawBrassNode(ctx, scx - rx, scy);
    if (scy + ry <= clipMaxY) drawBrassNode(ctx, scx, scy + ry);
    if (scy - ry >= clipMinY) drawBrassNode(ctx, scx, scy - ry);
    // Diagonal intersection nodes (cos/sin 45deg ~ 0.707)
    const dx45 = Math.round(rx * 0.707);
    const dy45 = Math.round(ry * 0.707);
    if (scx + dx45 <= clipMaxX && scy + dy45 <= clipMaxY) drawBrassNode(ctx, scx + dx45, scy + dy45);
    if (scx - dx45 >= clipMinX && scy + dy45 <= clipMaxY) drawBrassNode(ctx, scx - dx45, scy + dy45);
    if (scx + dx45 <= clipMaxX && scy - dy45 >= clipMinY) drawBrassNode(ctx, scx + dx45, scy - dy45);
    if (scx - dx45 >= clipMinX && scy - dy45 >= clipMinY) drawBrassNode(ctx, scx - dx45, scy - dy45);
  }
  // Small brass node where the East radial arrives at the exit threshold
  drawBrassNode(ctx, ax + aw - 12, dcy);

  // 3c. CENTRAL WOVEN RUG WITH WOVEN TEAL-BRASS BORDER & PATTERN (under Shrine + flanking Pillars)
  const rugW = Math.min(aw - 40, 92);
  const rugH = 42;
  const rx0 = scx - Math.round(rugW / 2);
  const ry0 = scy - 20;
  oRect(ctx, rx0, ry0, rugW, rugH, MENDERS_PAL.rugBase, MENDERS_PAL.outline);
  // Subtle interior teal-brass woven pattern
  for (let ry = ry0 + 3; ry < ry0 + rugH - 3; ry++) {
    for (let rx = rx0 + 3; rx < rx0 + rugW - 3; rx++) {
      const alt = (rx + ry) % 4 === 0;
      const cross = (rx - ry + 64) % 8 === 0;
      if (cross && (rx + ry) % 2 === 0) {
        ctx.fillStyle = MENDERS_PAL.tarnishedBrass;
        ctx.fillRect(rx, ry, 1, 1);
      } else if (alt) {
        ctx.fillStyle = MENDERS_PAL.rugWeave;
        ctx.fillRect(rx, ry, 1, 1);
      }
    }
  }
  // Woven teal-and-brass repeating stitch border around rug perimeter
  for (let rx = rx0 + 1; rx < rx0 + rugW - 1; rx++) {
    const col = rx % 3 === 0 ? MENDERS_PAL.brass : rx % 3 === 1 ? MENDERS_PAL.menderDim : MENDERS_PAL.brassDark;
    ctx.fillStyle = col;
    ctx.fillRect(rx, ry0 + 1, 1, 1);
    ctx.fillRect(rx, ry0 + rugH - 2, 1, 1);
  }
  for (let ry = ry0 + 1; ry < ry0 + rugH - 1; ry++) {
    const col = ry % 3 === 0 ? MENDERS_PAL.brass : ry % 3 === 1 ? MENDERS_PAL.menderDim : MENDERS_PAL.brassDark;
    ctx.fillStyle = col;
    ctx.fillRect(rx0 + 1, ry, 1, 1);
    ctx.fillRect(rx0 + rugW - 2, ry, 1, 1);
  }
  // Brass woven diamond corner motifs on rug
  drawBrassNode(ctx, rx0 + 3, ry0 + 3);
  drawBrassNode(ctx, rx0 + rugW - 4, ry0 + 3);
  drawBrassNode(ctx, rx0 + 3, ry0 + rugH - 4);
  drawBrassNode(ctx, rx0 + rugW - 4, ry0 + rugH - 4);

  // Orderly conduit bridges linking flanking Pylons to central Shrine
  const pylonGap = Math.round(Math.min(36, Math.max(27, aw * 0.16)));
  for (const dir of [-1, 1] as const) {
    const startX = cxRoom + dir * pylonGap;
    const endX = cxRoom + dir * 13;
    const xMin = Math.min(startX, endX);
    const xMax = Math.max(startX, endX);
    ctx.fillStyle = MENDERS_PAL.outline;
    ctx.fillRect(xMin, cyRoom - 6, xMax - xMin + 1, 3);
    ctx.fillStyle = MENDERS_PAL.menderDim;
    ctx.fillRect(xMin, cyRoom - 5, xMax - xMin + 1, 1);
    ctx.fillStyle = MENDERS_PAL.brass;
    ctx.fillRect(Math.round((xMin + xMax) / 2), cyRoom - 6, 2, 3);
  }

  // 3d. WARM BAYER-DITHERED LIGHT POOLS (under Shrine + each perimeter Crystal Cradle)
  drawOrderedDitherEllipse(ctx, scx, scy - 2, 36, 22, [
    { frac: 0.42, threshold: 7, color: MENDERS_PAL.amberBright },
    { frac: 0.72, threshold: 6, color: MENDERS_PAL.amberDim },
    { frac: 1.0, threshold: 4, color: MENDERS_PAL.brassDark },
  ]);

  for (let i = 0; i < cradleLights.length; i++) {
    const cl = cradleLights[i];
    const lx = Math.round(cl.x / PX);
    const ly = Math.round(cl.y / PX);
    drawOrderedDitherEllipse(
      ctx,
      lx,
      ly + 2,
      14,
      9,
      cl.tone === 'amber'
        ? [
            { frac: 0.38, threshold: 8, color: MENDERS_PAL.amberBright },
            { frac: 0.68, threshold: 6, color: MENDERS_PAL.amberDim },
            { frac: 1.0, threshold: 4, color: MENDERS_PAL.brassDark },
          ]
        : [
            { frac: 0.38, threshold: 8, color: MENDERS_PAL.mender },
            { frac: 0.68, threshold: 6, color: MENDERS_PAL.menderDim },
            { frac: 1.0, threshold: 4, color: MENDERS_PAL.floorTealIvory },
          ]
    );
  }

  // Warm 2-band 2x2-cell ordered Bayer light pool(s) under non-solid floor brass lantern(s)
  const floorClip = { minX: ax, maxX: ax + aw - 1, minY: ay, maxY: ay + ah - 1 };
  for (let i = 0; i < lanternLights.length; i++) {
    const ll = lanternLights[i];
    const lx = Math.round(ll.x / PX);
    const ly = Math.round(ll.y / PX);
    drawBayer2x2DitherEllipse(
      ctx,
      lx,
      ly + 1,
      13,
      9,
      [
        { frac: 0.48, threshold: 10, color: MENDERS_PAL.amberDim },
        { frac: 1.0, threshold: 5, color: MENDERS_PAL.brassDark },
      ],
      floorClip
    );
  }

  // Healing Bay floor mat in NW corner (low-contrast teal-ivory woven trim, walk-through)
  if (showHealingBayMat) {
    oRect(ctx, ax + 5, ay + 2, 48, 26, MENDERS_PAL.floorTealMid, MENDERS_PAL.floorSeam);
    ctx.fillStyle = MENDERS_PAL.tarnishedBrass;
    ctx.fillRect(ax + 5, ay + 2, 4, 1);
    ctx.fillRect(ax + 5, ay + 2, 1, 4);
    ctx.fillRect(ax + 49, ay + 2, 4, 1);
    ctx.fillRect(ax + 5, ay + 27, 4, 1);
    ctx.fillRect(ax + 49, ay + 27, 4, 1);
  }

  // Clean orderly floor mats beneath Triage Bench & inside East Exit Door
  const benchX = ax + 10;
  const benchY = cyRoom - 8;
  ctx.fillStyle = MENDERS_PAL.floorSeam;
  ctx.fillRect(benchX, benchY, 34, 22);
  ctx.fillStyle = MENDERS_PAL.padPlate;
  ctx.fillRect(benchX + 1, benchY + 1, 32, 20);
  ctx.fillStyle = MENDERS_PAL.tarnishedBrass;
  ctx.fillRect(benchX + 1, benchY + 1, 32, 1);

  ctx.fillStyle = MENDERS_PAL.padPlate;
  ctx.fillRect(ax + aw - 12, cyRoom - 14, 12, 32);
  ctx.fillStyle = MENDERS_PAL.tarnishedBrass;
  ctx.fillRect(ax + aw - 12, cyRoom - 14, 1, 32);

  // 4. WALL DRESSING: Dead rafters + Center Teal Menders Banner (KEPT) + 2 flanking glyph banners + brass chimes + lanterns + vials/herbs shelf
  if (ay - wy >= 10) {
    oRect(ctx, ax + 4, wy + 2, aw - 8, 3, MENDERS_PAL.timberDim);
    ctx.fillStyle = MENDERS_PAL.timber;
    ctx.fillRect(ax + 4, wy + 2, aw - 8, 1);

    const rafterStep = Math.max(24, Math.floor(aw / 6));
    for (let rx = ax + 14; rx <= ax + aw - 18; rx += rafterStep) {
      oRect(ctx, rx, wy + 1, 4, ay - wy + 2, MENDERS_PAL.timberDim);
      ctx.fillStyle = MENDERS_PAL.timber;
      ctx.fillRect(rx, wy + 1, 1, ay - wy + 1);
      ctx.fillStyle = MENDERS_PAL.tarnishedBrass;
      ctx.fillRect(rx + 1, wy + 3, 2, 1);
    }

    // Center teal Menders Banner (exact existing anchor on back North wall)
    const bx = cxRoom - 11;
    const by = wy + 4;
    oRect(ctx, bx - 2, by, 26, 2, MENDERS_PAL.tarnishedBrass);
    ctx.fillStyle = MENDERS_PAL.brassLight;
    ctx.fillRect(bx - 2, by, 26, 1);
    ctx.fillRect(bx - 2, by - 1, 2, 2);
    ctx.fillRect(bx + 22, by - 1, 2, 2);

    oRect(ctx, bx, by + 2, 22, 14, MENDERS_PAL.menderDim);
    ctx.fillStyle = MENDERS_PAL.mender;
    ctx.fillRect(bx + 1, by + 2, 20, 12);
    ctx.fillStyle = MENDERS_PAL.brass;
    ctx.fillRect(bx + 1, by + 2, 2, 13);
    ctx.fillRect(bx + 19, by + 2, 2, 13);
    ctx.fillStyle = MENDERS_PAL.brassLight;
    ctx.fillRect(bx + 1, by + 2, 1, 12);
    oRect(ctx, bx, by + 16, 8, 3, MENDERS_PAL.menderDim);
    oRect(ctx, bx + 14, by + 16, 8, 3, MENDERS_PAL.menderDim);
    ctx.fillStyle = MENDERS_PAL.brass;
    ctx.fillRect(bx + 1, by + 17, 6, 2);
    ctx.fillRect(bx + 15, by + 17, 6, 2);
    ctx.fillStyle = MENDERS_PAL.ivory;
    ctx.fillRect(cxRoom - 1, by + 4, 2, 2);
    ctx.fillRect(cxRoom - 3, by + 6, 6, 2);
    ctx.fillRect(cxRoom - 2, by + 8, 4, 3);
    ctx.fillStyle = MENDERS_PAL.brassLight;
    ctx.fillRect(cxRoom - 1, by + 11, 2, 2);
    ctx.fillStyle = MENDERS_PAL.menderIce;
    ctx.fillRect(cxRoom - 1, by + 6, 2, 2);

    // 2 additional smaller hanging teal banners with stepped crystal-in-cradle Menders glyphs
    if (aw >= 165) {
      drawWallMendersBanner(ctx, cxRoom - 36, wy + 5, 10, 12);
      drawWallMendersBanner(ctx, cxRoom + 32, wy + 5, 10, 12);
    }

    // Hanging brass chime cluster from rafters (anchor recorded for slow stepped sway animation)
    const chimeAx = cxRoom - 21;
    const chimeAy = wy + 4;
    oRect(ctx, chimeAx - 2, chimeAy, 5, 1, MENDERS_PAL.brass);
    wallAnims.push({ kind: 'chime', x: chimeAx * PX, y: (chimeAy + 1) * PX, phaseOffset: 0 });

    // Wall shelf with vials & dried sage-teal herbs on North wall (between Healing Bay & left banner)
    const shelfAx = ax + 56;
    const shelfAy = wy + 6;
    if (shelfAx + 18 < cxRoom - 44) {
      oRect(ctx, shelfAx, shelfAy + 6, 16, 2, MENDERS_PAL.timber);
      ctx.fillStyle = MENDERS_PAL.tarnishedBrass;
      ctx.fillRect(shelfAx + 1, shelfAy + 8, 2, 3);
      ctx.fillRect(shelfAx + 13, shelfAy + 8, 2, 3);
      // Corked teal & amber vials
      oRect(ctx, shelfAx + 2, shelfAy + 2, 2, 4, MENDERS_PAL.menderCyan);
      ctx.fillStyle = MENDERS_PAL.timber;
      ctx.fillRect(shelfAx + 2, shelfAy + 1, 2, 1);
      oRect(ctx, shelfAx + 5, shelfAy + 3, 2, 3, MENDERS_PAL.amberBright);
      oRect(ctx, shelfAx + 8, shelfAy + 2, 2, 4, MENDERS_PAL.menderDim);
      // Bundled dried herbs in brass tray
      oRect(ctx, shelfAx + 11, shelfAy + 3, 4, 3, MENDERS_PAL.herbTeal);
      ctx.fillStyle = MENDERS_PAL.herbLight;
      ctx.fillRect(shelfAx + 11, shelfAy + 3, 2, 1);
      ctx.fillStyle = MENDERS_PAL.brass;
      ctx.fillRect(shelfAx + 12, shelfAy + 5, 2, 1);
      wallAnims.push({
        kind: 'vial_glint',
        x: (shelfAx + 2) * PX,
        y: (shelfAy + 2) * PX,
        phaseOffset: 0.7,
      });
    }

    // Two warm wall lanterns flanking back/side walls (with Bayer warm light halo on wall masonry)
    const drawWallLantern = (lx: number, ly: number, phase: number) => {
      drawOrderedDitherEllipse(ctx, lx + 1, ly + 2, 8, 7, [
        { frac: 0.55, threshold: 7, color: MENDERS_PAL.amberDim },
        { frac: 1.0, threshold: 4, color: MENDERS_PAL.brassDark },
      ]);
      oRect(ctx, lx, ly, 3, 4, MENDERS_PAL.tarnishedBrass);
      ctx.fillStyle = MENDERS_PAL.brass;
      ctx.fillRect(lx, ly - 1, 3, 1);
      ctx.fillStyle = MENDERS_PAL.amberCore;
      ctx.fillRect(lx + 1, ly + 1, 1, 2);
      wallAnims.push({ kind: 'lantern', x: (lx + 1) * PX, y: (ly + 1) * PX, phaseOffset: phase });
    };
    drawWallLantern(ax + 12, wy + 5, 0.2);
    if (aw >= 170) {
      drawWallLantern(ax + aw - 16, wy + 5, 1.4);
    }

    // Overhead amber work-light drop-cable descending from rafter above cradle
    ctx.fillStyle = MENDERS_PAL.outline;
    ctx.fillRect(cxRoom + 9, wy + 3, 3, 8);
    ctx.fillStyle = MENDERS_PAL.tarnishedBrass;
    ctx.fillRect(cxRoom + 10, wy + 3, 1, 8);
  }

  // 5. THREE SMALL RECESSED WALL ALCOVES (West, South, East) WITH CANDLE/CRYSTAL & 2-BAND 2x2 BAYER LIGHT POOLS
  const drawWallAlcoveAndPool = (
    wall: 'west' | 'south' | 'east',
    posArt: number,
    kind: 'candle' | 'crystal',
    phase: number
  ) => {
    if (wall === 'west' && ax - wx >= 10) {
      const nX = ax - 11;
      const nY = posArt - 4;
      // Brass-trimmed recessed niche cavity on West wall band
      oRect(ctx, nX, nY, 6, 8, MENDERS_PAL.brassDark);
      ctx.fillStyle = MENDERS_PAL.brass;
      ctx.fillRect(nX, nY, 6, 1);
      ctx.fillStyle = MENDERS_PAL.void;
      ctx.fillRect(nX + 1, nY + 1, 4, 6);
      if (kind === 'candle') {
        ctx.fillStyle = MENDERS_PAL.ivory;
        ctx.fillRect(nX + 2, nY + 4, 2, 3);
        ctx.fillStyle = MENDERS_PAL.amberCore;
        ctx.fillRect(nX + 2, nY + 2, 2, 2);
        wallAnims.push({ kind: 'lantern', x: (nX + 2) * PX, y: (nY + 2) * PX, phaseOffset: phase });
      } else {
        ctx.fillStyle = MENDERS_PAL.menderDim;
        ctx.fillRect(nX + 2, nY + 3, 2, 4);
        ctx.fillStyle = MENDERS_PAL.menderCyan;
        ctx.fillRect(nX + 2, nY + 2, 1, 3);
      }
      drawBayer2x2DitherEllipse(
        ctx,
        ax + 3,
        posArt,
        10,
        7,
        [
          { frac: 0.48, threshold: 10, color: MENDERS_PAL.amberDim },
          { frac: 1.0, threshold: 5, color: MENDERS_PAL.brassDark },
        ],
        floorClip
      );
    } else if (wall === 'east' && wr - (ax + aw) >= 10) {
      const nX = ax + aw + 5;
      const nY = posArt - 4;
      oRect(ctx, nX, nY, 6, 8, MENDERS_PAL.brassDark);
      ctx.fillStyle = MENDERS_PAL.brass;
      ctx.fillRect(nX, nY, 6, 1);
      ctx.fillStyle = MENDERS_PAL.void;
      ctx.fillRect(nX + 1, nY + 1, 4, 6);
      if (kind === 'candle') {
        ctx.fillStyle = MENDERS_PAL.ivory;
        ctx.fillRect(nX + 2, nY + 4, 2, 3);
        ctx.fillStyle = MENDERS_PAL.amberCore;
        ctx.fillRect(nX + 2, nY + 2, 2, 2);
        wallAnims.push({ kind: 'lantern', x: (nX + 2) * PX, y: (nY + 2) * PX, phaseOffset: phase });
      } else {
        ctx.fillStyle = MENDERS_PAL.menderDim;
        ctx.fillRect(nX + 2, nY + 3, 2, 4);
        ctx.fillStyle = MENDERS_PAL.menderCyan;
        ctx.fillRect(nX + 2, nY + 2, 1, 3);
      }
      drawBayer2x2DitherEllipse(
        ctx,
        ax + aw - 4,
        posArt,
        10,
        7,
        [
          { frac: 0.48, threshold: 10, color: MENDERS_PAL.amberDim },
          { frac: 1.0, threshold: 5, color: MENDERS_PAL.brassDark },
        ],
        floorClip
      );
    } else if (wall === 'south' && wb - (ay + ah) >= 10) {
      const nX = posArt - 4;
      const nY = ay + ah + 5;
      oRect(ctx, nX, nY, 8, 6, MENDERS_PAL.brassDark);
      ctx.fillStyle = MENDERS_PAL.brass;
      ctx.fillRect(nX, nY, 8, 1);
      ctx.fillStyle = MENDERS_PAL.void;
      ctx.fillRect(nX + 1, nY + 1, 6, 4);
      if (kind === 'crystal') {
        ctx.fillStyle = MENDERS_PAL.amberWarm;
        ctx.fillRect(nX + 3, nY + 2, 2, 3);
        ctx.fillStyle = MENDERS_PAL.amberCore;
        ctx.fillRect(nX + 3, nY + 1, 1, 2);
      } else {
        ctx.fillStyle = MENDERS_PAL.ivory;
        ctx.fillRect(nX + 3, nY + 3, 2, 2);
        ctx.fillStyle = MENDERS_PAL.amberCore;
        ctx.fillRect(nX + 3, nY + 1, 2, 2);
        wallAnims.push({ kind: 'lantern', x: (nX + 3) * PX, y: (nY + 1) * PX, phaseOffset: phase });
      }
      drawBayer2x2DitherEllipse(
        ctx,
        posArt,
        ay + ah - 3,
        11,
        7,
        [
          { frac: 0.48, threshold: 10, color: MENDERS_PAL.amberDim },
          { frac: 1.0, threshold: 5, color: MENDERS_PAL.brassDark },
        ],
        floorClip
      );
    }
  };

  // West wall alcove south of bench, South wall alcove left-of-center, East wall alcove south of door frame
  drawWallAlcoveAndPool('west', Math.min(ay + ah - 22, cyRoom + 26), 'candle', 0.5);
  drawWallAlcoveAndPool('south', ax + Math.round(aw * 0.37), 'crystal', 1.3);
  drawWallAlcoveAndPool('east', Math.max(doorClearMaxY + 12, ay + ah - 20), 'candle', 2.1);

  return { canvas, wallAnims };
}

// ==================== PROPS & DECOR BUILDER ====================

function buildMendersPropsAndDecor(
  mendersArena: ArenaRect,
  items: readonly HubInteractableInstance[]
): {
  props: MendersProp[];
  decorProps: MendersDecorProp[];
  colliders: HubRect[];
  cradleLights: Array<{ x: number; y: number; tone: 'teal' | 'amber' }>;
  lanternLights: Array<{ x: number; y: number }>;
  pylonLeftCenter: { x: number; y: number };
  pylonRightCenter: { x: number; y: number };
  showHealingBay: boolean;
} {
  const ax = Math.round(mendersArena.x);
  const ay = Math.round(mendersArena.y);
  const aw = Math.round(mendersArena.w);
  const ah = Math.round(mendersArena.h);
  const cxRoom = ax + Math.round(aw / 2);
  const cyRoom = ay + Math.round(ah / 2);

  const props: MendersProp[] = [];
  const decorProps: MendersDecorProp[] = [];
  const colliders: HubRect[] = [];
  const cradleLights: Array<{ x: number; y: number; tone: 'teal' | 'amber' }> = [];
  const lanternLights: Array<{ x: number; y: number }> = [];

  // ---- A. EXISTING SOLID PROPS (positions & colliders 100% UNCHANGED) ----
  const pylonSprite = bakeBioMechanicalPylon();
  const pw = pylonSprite.width * PX; // 28 CSS px
  const ph = pylonSprite.height * PX; // 48 CSS px
  const pylonGap = Math.round(Math.min(72, Math.max(54, aw * 0.16)));

  let pylonLeftCenter = { x: cxRoom - pylonGap, y: cyRoom - 16 };
  let pylonRightCenter = { x: cxRoom + pylonGap, y: cyRoom - 16 };

  for (const [id, dir, phaseOffset] of [
    ['pylon_left', -1, 0] as const,
    ['pylon_right', 1, 1.3] as const,
  ]) {
    const px = snapPx(cxRoom + dir * pylonGap - pw / 2);
    const py = snapPx(cyRoom - 40);
    const collider: HubRect = {
      x: px + 4,
      y: py + ph - 18,
      w: pw - 8,
      h: 16,
    };
    colliders.push(collider);
    props.push({
      id,
      kind: dir < 0 ? 'pylon_left' : 'pylon_right',
      x: px,
      y: py,
      w: pw,
      h: ph,
      sortY: py + ph,
      sprite: pylonSprite,
      collider,
      phaseOffset,
    });
    if (dir < 0) pylonLeftCenter = { x: px + pw / 2, y: py + ph / 2 - 4 };
    else pylonRightCenter = { x: px + pw / 2, y: py + ph / 2 - 4 };
  }

  const rackSprite = bakeWeaponRack();
  const rw = rackSprite.width * PX;
  const rh = rackSprite.height * PX;
  const relSprite0 = bakeHexagonalReliquary(0);
  const relSprite1 = bakeHexagonalReliquary(1);
  const hw = relSprite0.width * PX;
  const hh = relSprite0.height * PX;

  const groupW = rw + 8 + hw * 2 + 6;
  const maxGroupX = ax + aw - 16 - groupW;
  const rackX = snapPx(Math.max(cxRoom + 34, maxGroupX));
  const rackY = snapPx(ay + 6);
  const rackCol: HubRect = {
    x: rackX + 2,
    y: rackY + rh - 18,
    w: rw - 4,
    h: 18,
  };
  colliders.push(rackCol);
  props.push({
    id: 'menders_weapon_rack',
    kind: 'weapon_rack',
    x: rackX,
    y: rackY,
    w: rw,
    h: rh,
    sortY: rackY + rh,
    sprite: rackSprite,
    collider: rackCol,
    phaseOffset: 0.4,
  });

  const rel1X = snapPx(rackX + rw + 8);
  const rel1Y = snapPx(ay + 14);
  const rel1Col: HubRect = { x: rel1X + 4, y: rel1Y + hh - 18, w: hw - 8, h: 16 };
  colliders.push(rel1Col);
  props.push({
    id: 'menders_reliquary_1',
    kind: 'reliquary',
    x: rel1X,
    y: rel1Y,
    w: hw,
    h: hh,
    sortY: rel1Y + hh,
    sprite: relSprite0,
    collider: rel1Col,
    phaseOffset: 0.2,
  });

  const rel2X = snapPx(rel1X + hw + 6);
  const rel2Y = snapPx(ay + 18);
  const rel2Col: HubRect = { x: rel2X + 4, y: rel2Y + hh - 18, w: hw - 8, h: 16 };
  colliders.push(rel2Col);
  props.push({
    id: 'menders_reliquary_2',
    kind: 'reliquary',
    x: rel2X,
    y: rel2Y,
    w: hw,
    h: hh,
    sortY: rel2Y + hh,
    sprite: relSprite1,
    collider: rel2Col,
    phaseOffset: 1.7,
  });

  // ---- B. NON-SOLID HEALING BAY IN NW BACK CORNER (strictly clear of interactables & door) ----
  const cotSprite = bakeHealingCot();
  const cotW = cotSprite.width * PX;   // 36 CSS px
  const cotH = cotSprite.height * PX;  // 22 CSS px
  const dripSprite = bakeCrystalDripStand();
  const dripW = dripSprite.width * PX; // 16 CSS px
  const dripH = dripSprite.height * PX; // 28 CSS px
  const linenSprite = bakeFoldedLinenShelf();
  const linenW = linenSprite.width * PX; // 24 CSS px
  const linenH = linenSprite.height * PX; // 24 CSS px

  // Check if entire NW Healing Bay cluster sits outside Bench / Cradle interact radii & >=112px from Door
  const bayCheckClear =
    isDecorSpotClear(ax + 34, ay + 24, items) &&
    isDecorSpotClear(ax + 86, ay + 24, items) &&
    isDecorSpotClear(ax + 58, ay + 46, items);

  if (bayCheckClear) {
    // 2 ivory linen cots with brass frames
    decorProps.push({
      id: 'healing_cot_1',
      kind: 'healing_bay_piece',
      x: snapPx(ax + 16),
      y: snapPx(ay + 10),
      w: cotW,
      h: cotH,
      sortY: snapPx(ay + 10 + cotH),
      sprite: cotSprite,
      phaseOffset: 0,
    });
    decorProps.push({
      id: 'healing_cot_2',
      kind: 'healing_bay_piece',
      x: snapPx(ax + 16),
      y: snapPx(ay + 36),
      w: cotW,
      h: cotH,
      sortY: snapPx(ay + 36 + cotH),
      sprite: cotSprite,
      phaseOffset: 0,
    });
    // Brass crystal drip stand beside cot #1
    decorProps.push({
      id: 'healing_drip_stand',
      kind: 'healing_bay_piece',
      x: snapPx(ax + 58),
      y: snapPx(ay + 10),
      w: dripW,
      h: dripH,
      sortY: snapPx(ay + 10 + dripH),
      sprite: dripSprite,
      phaseOffset: 0.5,
      animAx: 5,
      animAy: 4,
    });
    // Folded-linen shelf completing the quiet corner bay
    decorProps.push({
      id: 'healing_linen_shelf',
      kind: 'healing_bay_piece',
      x: snapPx(ax + 80),
      y: snapPx(ay + 8),
      w: linenW,
      h: linenH,
      sortY: snapPx(ay + 8 + linenH),
      sprite: linenSprite,
      phaseOffset: 0,
    });
  }

  // ---- C. 4-6 NON-SOLID PERIMETER CRYSTAL CRADLES (teal & warm amber, >=112px from door, outside radii) ----
  const tealCradle = bakeCrystalCradleDecor('teal');
  const amberCradle = bakeCrystalCradleDecor('amber');
  const cw = tealCradle.width * PX;  // 20 CSS px
  const ch = tealCradle.height * PX; // 26 CSS px

  const candidateCradles: ReadonlyArray<{
    id: string;
    x: number;
    y: number;
    tone: 'teal' | 'amber';
    phase: number;
  }> = [
    { id: 'cc_nw_wall', x: snapPx(ax + 146), y: snapPx(ay + 6), tone: 'teal', phase: 0.2 },
    { id: 'cc_sw_corner', x: snapPx(ax + 18), y: snapPx(ay + ah - 38), tone: 'amber', phase: 1.1 },
    { id: 'cc_south_left', x: snapPx(ax + 130), y: snapPx(ay + ah - 32), tone: 'teal', phase: 2.0 },
    { id: 'cc_south_right', x: snapPx(ax + aw - 168), y: snapPx(ay + ah - 32), tone: 'amber', phase: 0.8 },
    { id: 'cc_ne_mid', x: snapPx(cxRoom + 46), y: snapPx(ay + 6), tone: 'teal', phase: 2.7 },
  ];

  for (let i = 0; i < candidateCradles.length; i++) {
    const cc = candidateCradles[i];
    const centerX = cc.x + cw / 2;
    const centerY = cc.y + ch / 2;
    if (!isDecorSpotClear(centerX, centerY, items, 114)) continue;
    // Also make sure North-East cradle never overlaps the existing NE weapon rack
    if (cc.x + cw > rackX - 6 && cc.y < rackY + rh + 6) continue;

    cradleLights.push({ x: centerX, y: cc.y + ch - 4, tone: cc.tone });
    decorProps.push({
      id: cc.id,
      kind: 'crystal_cradle',
      crystalTone: cc.tone,
      x: cc.x,
      y: cc.y,
      w: cw,
      h: ch,
      sortY: cc.y + ch,
      sprite: cc.tone === 'teal' ? tealCradle : amberCradle,
      phaseOffset: cc.phase,
      animAx: 4,
      animAy: 2,
    });
  }

  // ---- D. NON-SOLID WORKBENCH ACCENTS (2 staggered stools + floor brass lantern, outside radii, clear path) ----
  const stool0 = bakeWorkshopStool(0);
  const stool1 = bakeWorkshopStool(1);
  const sw = stool0.width * PX; // 14 CSS px
  const sh = stool0.height * PX; // 14 CSS px
  const lanternSprite = bakeFloorBrassLantern();
  const lw = lanternSprite.width * PX; // 14 CSS px
  const lh = lanternSprite.height * PX; // 18 CSS px

  const benchAccents: ReadonlyArray<{
    id: string;
    kind: 'bench_stool' | 'floor_lantern';
    x: number;
    y: number;
    w: number;
    h: number;
    sprite: HTMLCanvasElement;
    phase: number;
  }> = [
    {
      id: 'bench_stool_north',
      kind: 'bench_stool',
      x: snapPx(ax + 94),
      y: snapPx(bayCheckClear ? Math.max(ay + 66, cyRoom - 80) : Math.min(cyRoom - 78, ay + 38)),
      w: sw,
      h: sh,
      sprite: stool1,
      phase: 0,
    },
    {
      id: 'bench_stool_south',
      kind: 'bench_stool',
      x: snapPx(ax + 68),
      y: snapPx(ay + ah - 32),
      w: sw,
      h: sh,
      sprite: stool0,
      phase: 0,
    },
    {
      id: 'bench_floor_lantern',
      kind: 'floor_lantern',
      x: snapPx(ax + 96),
      y: snapPx(Math.min(ay + ah - 36, Math.max(ay + ah - 76, cyRoom + 76))),
      w: lw,
      h: lh,
      sprite: lanternSprite,
      phase: 0.9,
    },
  ];

  for (let i = 0; i < benchAccents.length; i++) {
    const ba = benchAccents[i];
    const centerX = ba.x + ba.w / 2;
    const centerY = ba.y + ba.h / 2;
    if (!isDecorSpotClear(centerX, centerY, items, 114)) continue;

    if (ba.kind === 'floor_lantern') {
      lanternLights.push({ x: centerX, y: ba.y + ba.h - 2 });
    }
    decorProps.push({
      id: ba.id,
      kind: ba.kind,
      x: ba.x,
      y: ba.y,
      w: ba.w,
      h: ba.h,
      sortY: ba.y + ba.h,
      sprite: ba.sprite,
      phaseOffset: ba.phase,
      animAx: ba.kind === 'floor_lantern' ? 3 : undefined,
      animAy: ba.kind === 'floor_lantern' ? 4 : undefined,
    });
  }

  return {
    props,
    decorProps,
    colliders,
    cradleLights,
    lanternLights,
    pylonLeftCenter,
    pylonRightCenter,
    showHealingBay: bayCheckClear,
  };
}

let cachedMendersEnv: MendersEnvironmentData | null = null;

export function ensureMendersEnvironment(
  viewW: number,
  viewH: number,
  hubArena: ArenaRect,
  mendersArena: ArenaRect,
  items: readonly HubInteractableInstance[]
): MendersEnvironmentData {
  const key = `${Math.round(viewW)}x${Math.round(viewH)}:${Math.round(mendersArena.x)},${Math.round(mendersArena.y)},${Math.round(mendersArena.w)},${Math.round(mendersArena.h)}`;
  if (cachedMendersEnv && cachedMendersEnv.key === key) {
    return cachedMendersEnv;
  }

  const cradleItem = items.find((i) => i.id === 'menders_cradle');
  const doorItem = items.find((i) => i.id === 'door_menders_exit');
  const shrineCenter = cradleItem
    ? { x: cradleItem.cx, y: cradleItem.cy }
    : {
        x: Math.round(mendersArena.x + mendersArena.w / 2),
        y: Math.round(mendersArena.y + mendersArena.h / 2 - 3),
      };
  const doorCenter = doorItem
    ? { x: doorItem.rect.x, y: doorItem.cy }
    : {
        x: Math.round(mendersArena.x + mendersArena.w - 16),
        y: Math.round(mendersArena.y + mendersArena.h / 2 + 4),
      };

  const built = buildMendersPropsAndDecor(mendersArena, items);
  const { canvas: floorAndWalls, wallAnims } = bakeMendersFloorAndWalls(
    viewW,
    viewH,
    hubArena,
    mendersArena,
    shrineCenter,
    doorCenter,
    built.cradleLights,
    built.lanternLights,
    built.showHealingBay
  );

  cachedMendersEnv = {
    key,
    floorAndWalls,
    roomArena: mendersArena,
    props: built.props,
    decorProps: built.decorProps,
    wallAnims,
    colliders: built.colliders,
    amberLampPos: {
      x: snapPx(mendersArena.x + mendersArena.w / 2 + 20),
      y: snapPx(mendersArena.y - 12),
    },
    shrineCenter,
    doorCenter,
    pylonLeftCenter: built.pylonLeftCenter,
    pylonRightCenter: built.pylonRightCenter,
  };
  return cachedMendersEnv;
}

// ==================== BASE, FLOOR FX & PROP RENDERING ====================

/** Uneven slow stepped amber work-light flicker state (<= 3 steps/sec; static when reducedMotion). */
export function isAmberWorkLightDimmed(time: number, reducedMotion = false): boolean {
  if (reducedMotion) return false;
  const tick = Math.floor(time * 2.5) % 13;
  return tick === 5 || tick === 11;
}

/**
 * Renders baked Menders Room floor + walls + wall anims + shrine floor ring pulses + pillar beams.
 * Ordered Bayer dither, pixel-stepped ring pulses (period 4.0s), <= 3 steps/sec, full reducedMotion support.
 */
export function renderMendersEnvironmentBase(
  ctx: CanvasRenderingContext2D,
  env: MendersEnvironmentData,
  time: number,
  reducedMotion = false
): void {
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.shadowBlur = 0;

  // 1. Baked floor, harmonic brass inlay, woven rug, dither light pools & walls
  ctx.drawImage(
    env.floorAndWalls,
    0,
    0,
    env.floorAndWalls.width * PX,
    env.floorAndWalls.height * PX
  );

  // 2. Single thin expanding ring (2x2-dither, 1px wide) once per 4s cycle out to first brass inlay (no ring when reducedMotion)
  const scx = Math.round(env.shrineCenter.x / PX) * PX;
  const scy = Math.round(env.shrineCenter.y / PX) * PX;
  if (!reducedMotion) {
    const cycleFrac = (((time % 4.0) + 4.0) % 4.0) / 4.0;
    const stepIdx = Math.floor(cycleFrac * 9); // 9 steps in 4.0s = 2.25 steps/sec (<= 3/sec)
    const ringFrac = stepIdx / 8;
    const rxArt = Math.round(16 + ringFrac * (42 - 16)); // reaches first brass inlay circle (42, 28 art px)
    const ryArt = Math.round(11 + ringFrac * (28 - 11));
    const fadeStage = ringFrac < 0.34 ? 0 : ringFrac < 0.68 ? 1 : 2;
    const ringCol =
      fadeStage === 0
        ? MENDERS_PAL.menderIce
        : fadeStage === 1
        ? MENDERS_PAL.mender
        : MENDERS_PAL.menderDim;
    const bayerThresh = fadeStage === 0 ? 12 : fadeStage === 1 ? 8 : 4;

    ctx.fillStyle = ringCol;
    const scxArt = Math.round(scx / PX);
    const scyArt = Math.round(scy / PX);
    let lastAx = -9999;
    let lastAy = -9999;
    const sampleCount = 160;
    for (let k = 0; k < sampleCount; k++) {
      const a = (k / sampleCount) * Math.PI * 2;
      const ax = Math.round(scxArt + Math.cos(a) * rxArt);
      const ay = Math.round(scyArt + Math.sin(a) * ryArt);
      if (ax === lastAx && ay === lastAy) continue;
      lastAx = ax;
      lastAy = ay;
      const cellX = Math.floor(ax / 2);
      const cellY = Math.floor(ay / 2);
      const bVal = BAYER_4X4[((cellY % 4) + 4) % 4][((cellX % 4) + 4) % 4];
      if (bVal <= bayerThresh) {
        ctx.fillRect(ax * PX, ay * PX, PX, PX);
      }
    }
  }

  // 3. Thin stepped light beams connecting the shrine to the two bio-mechanical pillars
  const stepBeam = reducedMotion ? 0 : Math.floor(time * 2.4) % 4;
  for (const pillarPt of [env.pylonLeftCenter, env.pylonRightCenter]) {
    const x0 = Math.round(scx / PX);
    const y0 = Math.round((scy - 2) / PX);
    const x1 = Math.round(pillarPt.x / PX);
    const y1 = Math.round((pillarPt.y + 4) / PX);
    const dx = x1 - x0;
    const dy = y1 - y0;
    const len = Math.max(4, Math.max(Math.abs(dx), Math.abs(dy)));
    for (let s = 0; s <= len; s++) {
      if (s % 2 === 1) continue; // Crisp stepped dashed light beam
      const lx = Math.round(x0 + (dx * s) / len) * PX;
      const ly = Math.round(y0 + (dy * s) / len) * PX;
      const travelMatch = !reducedMotion && Math.floor((s / len) * 4) === stepBeam;
      ctx.fillStyle = travelMatch ? MENDERS_PAL.menderIce : MENDERS_PAL.menderCyan;
      ctx.fillRect(lx, ly, PX, PX);
    }
  }

  // 4. Hanging wall animations (brass chime sway, warm wall lanterns, shelf vial glint)
  const animStep = reducedMotion ? 0 : Math.floor(time * 2) % 4;
  for (let i = 0; i < env.wallAnims.length; i++) {
    const wa = env.wallAnims[i];
    if (wa.kind === 'chime') {
      const swayPx = reducedMotion
        ? 0
        : animStep === 1
        ? PX
        : animStep === 3
        ? -PX
        : 0;
      // 3 hanging brass chime tubes swaying slowly in 1-art-px steps
      for (let t = -1; t <= 1; t++) {
        const tx = Math.round(wa.x + t * PX * 2 + swayPx);
        const ty = Math.round(wa.y);
        const hLen = (4 + (t === 0 ? 2 : t < 0 ? 1 : 0)) * PX;
        ctx.fillStyle = MENDERS_PAL.outline;
        ctx.fillRect(tx - 1, ty, PX + 2, hLen + PX);
        ctx.fillStyle = t === 0 ? MENDERS_PAL.brassLight : MENDERS_PAL.brass;
        ctx.fillRect(tx, ty, PX, hLen);
      }
    } else if (wa.kind === 'lantern') {
      const lStep = reducedMotion ? 0 : Math.floor((time + wa.phaseOffset) * 2.2) % 3;
      ctx.fillStyle = lStep === 2 ? MENDERS_PAL.amberBright : MENDERS_PAL.amberCore;
      ctx.fillRect(Math.round(wa.x), Math.round(wa.y), PX, PX * 2);
    } else if (wa.kind === 'vial_glint') {
      const vStep = reducedMotion ? 0 : Math.floor((time + wa.phaseOffset) * 1.5) % 4;
      if (vStep === 0) {
        ctx.fillStyle = MENDERS_PAL.menderIce;
        ctx.fillRect(Math.round(wa.x), Math.round(wa.y), PX, PX);
      }
    }
  }

  // 5. Overhead amber work-light filament above cradle
  const dim = isAmberWorkLightDimmed(time, reducedMotion);
  const lx = env.amberLampPos.x;
  const ly = env.amberLampPos.y;
  ctx.fillStyle = MENDERS_PAL.outline;
  ctx.fillRect(lx - PX, ly - PX, PX * 4, PX * 3);
  ctx.fillStyle = MENDERS_PAL.tarnishedBrass;
  ctx.fillRect(lx, ly - PX, PX * 2, PX);
  ctx.fillStyle = dim ? MENDERS_PAL.amberWarm : MENDERS_PAL.amberCore;
  ctx.fillRect(lx, ly, PX * 2, PX);
  if (!dim) {
    ctx.fillStyle = MENDERS_PAL.amberBright;
    ctx.fillRect(lx, ly + PX, PX, PX);
  }

  ctx.restore();
}

export function drawMendersProp(
  ctx: CanvasRenderingContext2D,
  prop: MendersProp,
  time: number,
  reducedMotion = false
): void {
  ctx.imageSmoothingEnabled = false;
  const px = Math.round(prop.x);
  const py = Math.round(prop.y);
  ctx.drawImage(prop.sprite, px, py, prop.w, prop.h);

  if (prop.kind === 'pylon_left' || prop.kind === 'pylon_right') {
    const humPhase = reducedMotion ? 1 : Math.floor((time + prop.phaseOffset) * 1.6) % 4;
    const ringCol =
      humPhase === 2
        ? MENDERS_PAL.menderIce
        : humPhase === 1 || humPhase === 3
        ? MENDERS_PAL.menderCyan
        : MENDERS_PAL.mender;
    const dimCol = humPhase === 2 ? MENDERS_PAL.mender : MENDERS_PAL.menderDim;

    ctx.fillStyle = ringCol;
    ctx.fillRect(px + 6 * PX, py + 4 * PX, 2 * PX, 2 * PX);
    ctx.fillRect(px + 6 * PX, py + 8 * PX, 2 * PX, 2 * PX);
    ctx.fillStyle = dimCol;
    ctx.fillRect(px + 2 * PX, py + 4 * PX, PX, PX);
    ctx.fillRect(px + 11 * PX, py + 4 * PX, PX, PX);
    ctx.fillRect(px + 2 * PX, py + 8 * PX, PX, PX);
    ctx.fillRect(px + 11 * PX, py + 8 * PX, PX, PX);
  } else if (prop.kind === 'reliquary') {
    const cStep = reducedMotion ? 1 : Math.floor((time + prop.phaseOffset) * 1.8) % 3;
    ctx.fillStyle = cStep === 1 ? MENDERS_PAL.amberCore : MENDERS_PAL.amberBright;
    ctx.fillRect(px + 6 * PX, py + PX, 2 * PX, PX);
    if (!reducedMotion) {
      ctx.fillStyle = cStep === 0 ? MENDERS_PAL.menderIce : MENDERS_PAL.ivoryShade;
      ctx.fillRect(px + (cStep === 2 ? 7 : 6) * PX, py - (1 + cStep) * PX, PX, PX);
    }
  } else if (prop.kind === 'weapon_rack') {
    const rStep = reducedMotion ? 0 : Math.floor((time + prop.phaseOffset) * 1.5) % 4;
    if (rStep === 0) {
      ctx.fillStyle = MENDERS_PAL.menderIce;
      ctx.fillRect(px + 7 * PX, py + 2 * PX, PX, PX);
      ctx.fillRect(px + 17 * PX, py + 3 * PX, PX, PX);
    }
  }
}

export function drawMendersDecorProp(
  ctx: CanvasRenderingContext2D,
  prop: MendersDecorProp,
  time: number,
  reducedMotion = false
): void {
  ctx.imageSmoothingEnabled = false;
  const px = Math.round(prop.x);
  const py = Math.round(prop.y);
  ctx.drawImage(prop.sprite, px, py, prop.w, prop.h);

  if (prop.kind === 'crystal_cradle' && prop.animAx !== undefined && prop.animAy !== undefined) {
    // Slow stepped brightness pulse (2.4 steps/sec < 3 Hz limit, staggered per crystal)
    const step = reducedMotion ? 1 : Math.floor((time + prop.phaseOffset) * 2.4) % 4;
    const ax = px + prop.animAx * PX;
    const ay = py + prop.animAy * PX;
    if (prop.crystalTone === 'amber') {
      ctx.fillStyle =
        step === 2
          ? MENDERS_PAL.ivory
          : step === 1 || step === 3
          ? MENDERS_PAL.amberCore
          : MENDERS_PAL.amberBright;
    } else {
      ctx.fillStyle =
        step === 2
          ? MENDERS_PAL.ivory
          : step === 1 || step === 3
          ? MENDERS_PAL.menderIce
          : MENDERS_PAL.menderCyan;
    }
    ctx.fillRect(ax, ay, PX, PX * 2);
  } else if (
    prop.id === 'healing_drip_stand' &&
    prop.animAx !== undefined &&
    prop.animAy !== undefined
  ) {
    const step = reducedMotion ? 0 : Math.floor((time + prop.phaseOffset) * 2.0) % 4;
    ctx.fillStyle = step === 1 ? MENDERS_PAL.menderIce : MENDERS_PAL.menderCyan;
    ctx.fillRect(
      px + prop.animAx * PX,
      py + (prop.animAy + (step >= 2 ? 4 : 3)) * PX,
      PX,
      PX
    );
  } else if (
    prop.kind === 'floor_lantern' &&
    prop.animAx !== undefined &&
    prop.animAy !== undefined
  ) {
    // Slow stepped floor lantern flame (2.2 steps/sec < 3/sec; static when reducedMotion)
    const lStep = reducedMotion ? 0 : Math.floor((time + prop.phaseOffset) * 2.2) % 3;
    ctx.fillStyle = lStep === 2 ? MENDERS_PAL.amberBright : MENDERS_PAL.amberCore;
    ctx.fillRect(px + prop.animAx * PX, py + prop.animAy * PX, PX, PX * 2);
  }
}

/**
 * Interactive centerpiece sprite: Brass Cradle suspending a smaller, cracked Core Shard
 * plus 3 floating crystal shards bobbing in 1px stepped motion above the shrine.
 */
export function drawMendersCradle(
  ctx: CanvasRenderingContext2D,
  item: HubInteractableInstance,
  isActive: boolean,
  time: number,
  drawOutlineFn: (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    color: string,
    bright: string
  ) => void,
  reducedMotion = false
): void {
  const ox = Math.round(item.rect.x / PX) * PX;
  const oy = Math.round(item.rect.y / PX) * PX;

  const cycleFrac = (((time % 4.0) + 4.0) % 4.0) / 4.0;
  // Gem brightens through 3 steps (0 -> 1 -> 2) on a 4.0s cycle; static middle brightness (1) under reducedMotion
  const shardLevel = reducedMotion ? 1 : Math.min(2, Math.floor(cycleFrac * 3));
  const lampDim = isAmberWorkLightDimmed(time, reducedMotion);

  const pr = (ax: number, ay: number, aw: number, ah: number, col: string) => {
    ctx.fillStyle = col;
    ctx.fillRect(ox + ax * PX, oy + ay * PX, aw * PX, ah * PX);
  };
  const opr = (ax: number, ay: number, aw: number, ah: number, fill: string) => {
    pr(ax - 1, ay - 1, aw + 2, ah + 2, MENDERS_PAL.outline);
    pr(ax, ay, aw, ah, fill);
  };

  ctx.save();
  ctx.imageSmoothingEnabled = false;

  // 1. Matte ivory ceramic pedestal base
  opr(1, 9, 24, 7, MENDERS_PAL.ivoryShade);
  pr(1, 9, 24, 1, MENDERS_PAL.ivory);
  pr(1, 9, 2, 7, MENDERS_PAL.ivory);
  pr(1, 15, 24, 1, MENDERS_PAL.ceramicShade);
  pr(23, 10, 2, 6, MENDERS_PAL.ceramicShade);
  opr(0, 12, 4, 4, MENDERS_PAL.tarnishedBrass);
  pr(1, 12, 2, 1, MENDERS_PAL.brassLight);
  opr(22, 12, 4, 4, MENDERS_PAL.tarnishedBrass);
  pr(23, 12, 2, 1, MENDERS_PAL.brassLight);
  pr(5, 11, 2, 1, MENDERS_PAL.kintsugiGold);
  pr(7, 12, 1, 2, MENDERS_PAL.kintsugiGold);
  pr(8, 14, 2, 1, MENDERS_PAL.kintsugiGold);
  pr(17, 11, 2, 1, MENDERS_PAL.kintsugiGold);
  pr(16, 12, 1, 2, MENDERS_PAL.kintsugiGold);

  // Containment reservoir trough
  opr(6, 7, 14, 5, MENDERS_PAL.brassDark);
  pr(7, 8, 12, 3, MENDERS_PAL.floorSeam);
  pr(9, 9, 8, 1, shardLevel === 2 ? MENDERS_PAL.menderCyan : MENDERS_PAL.menderDim);

  // 2. Twin curved warm brass cradle arms flanking the suspended shard
  opr(4, 1, 4, 8, MENDERS_PAL.brass);
  pr(4, 1, 1, 8, MENDERS_PAL.brassLight);
  pr(7, 2, 1, 7, MENDERS_PAL.tarnishedBrass);
  opr(7, 2, 3, 2, MENDERS_PAL.brassLight);
  opr(18, 1, 4, 8, MENDERS_PAL.brass);
  pr(18, 1, 1, 7, MENDERS_PAL.brassLight);
  pr(21, 1, 1, 8, MENDERS_PAL.tarnishedBrass);
  opr(16, 2, 3, 2, MENDERS_PAL.brassLight);

  // 3. Overarching brass work-lamp boom arm curving over the shard (amber work-light)
  opr(5, -8, 16, 3, MENDERS_PAL.tarnishedBrass);
  pr(6, -8, 14, 1, MENDERS_PAL.brass);
  opr(4, -7, 2, 8, MENDERS_PAL.tarnishedBrass);
  pr(4, -7, 1, 7, MENDERS_PAL.brass);
  opr(20, -7, 2, 8, MENDERS_PAL.tarnishedBrass);
  pr(20, -7, 1, 7, MENDERS_PAL.brass);
  opr(10, -6, 6, 3, MENDERS_PAL.brass);
  pr(11, -6, 4, 1, MENDERS_PAL.brassLight);
  pr(11, -3, 4, 1, lampDim ? MENDERS_PAL.amberWarm : MENDERS_PAL.amberBright);
  pr(12, -2, 2, 1, lampDim ? MENDERS_PAL.amberBright : MENDERS_PAL.amberCore);

  // 4. Suspended CRACKED CORE SHARD
  const bob = shardLevel === 2 ? -1 : 0;
  const sy = 1 + bob;
  pr(12, sy - 1, 2, 9, MENDERS_PAL.outline);
  pr(11, sy, 4, 7, MENDERS_PAL.outline);
  pr(10, sy + 1, 6, 5, MENDERS_PAL.outline);
  pr(12, sy, 2, 7, MENDERS_PAL.menderDim);
  pr(11, sy + 1, 4, 5, MENDERS_PAL.mender);
  const coreCol =
    shardLevel === 2
      ? MENDERS_PAL.menderIce
      : shardLevel === 1
      ? MENDERS_PAL.menderCyan
      : MENDERS_PAL.mender;
  pr(11, sy + 2, 2, 3, coreCol);
  pr(12, sy + 1, 1, 4, MENDERS_PAL.menderIce);
  if (shardLevel === 2) {
    pr(12, sy + 2, 1, 2, MENDERS_PAL.ivory);
  }
  pr(13, sy + 1, 1, 1, MENDERS_PAL.outline);
  pr(14, sy + 2, 1, 1, MENDERS_PAL.outline);
  pr(13, sy + 3, 1, 1, MENDERS_PAL.outline);
  pr(14, sy + 1, 1, 1, MENDERS_PAL.kintsugiGold);

  // 5. Three small floating crystal shards bobbing in slow 1px stepped motion above the central shrine
  const shardSprites: ReadonlyArray<{ ax: number; ay: number; phase: number; warm: boolean }> = [
    { ax: 7, ay: -3, phase: 0, warm: false },
    { ax: 18, ay: -3, phase: 1.4, warm: false },
    { ax: 12, ay: -12, phase: 2.2, warm: true },
  ];
  for (let i = 0; i < shardSprites.length; i++) {
    const fs = shardSprites[i];
    const stepBob = reducedMotion ? 0 : Math.floor((time + fs.phase) * 2) % 2 === 0 ? 0 : -1;
    const fx = fs.ax;
    const fy = fs.ay + stepBob;
    pr(fx - 1, fy - 1, 3, 4, MENDERS_PAL.outline);
    pr(fx, fy, 1, 2, fs.warm ? MENDERS_PAL.amberBright : MENDERS_PAL.menderCyan);
    pr(fx, fy, 1, 1, fs.warm ? MENDERS_PAL.amberCore : MENDERS_PAL.menderIce);
  }

  if (isActive) {
    drawOutlineFn(
      ctx,
      ox - 6,
      oy - 22,
      item.rect.w + 12,
      item.rect.h + 28,
      item.color,
      MENDERS_PAL.menderIce
    );
  }

  ctx.restore();
}

/**
 * Interactive station: Triage Bench with stacked maintenance checklists and old Keeper logs.
 */
export function drawMendersBench(
  ctx: CanvasRenderingContext2D,
  item: HubInteractableInstance,
  isActive: boolean,
  time: number,
  drawOutlineFn: (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    color: string,
    bright: string
  ) => void,
  reducedMotion = false
): void {
  const ox = Math.round(item.rect.x / PX) * PX;
  const oy = Math.round(item.rect.y / PX) * PX;
  const lampDim = isAmberWorkLightDimmed(time + 1.4, reducedMotion);

  const pr = (ax: number, ay: number, aw: number, ah: number, col: string) => {
    ctx.fillStyle = col;
    ctx.fillRect(ox + ax * PX, oy + ay * PX, aw * PX, ah * PX);
  };
  const opr = (ax: number, ay: number, aw: number, ah: number, fill: string) => {
    pr(ax - 1, ay - 1, aw + 2, ah + 2, MENDERS_PAL.outline);
    pr(ax, ay, aw, ah, fill);
  };

  ctx.save();
  ctx.imageSmoothingEnabled = false;

  opr(2, 13, 4, 5, MENDERS_PAL.timberDim);
  opr(24, 13, 4, 5, MENDERS_PAL.timberDim);
  opr(6, 14, 18, 3, MENDERS_PAL.timberDim);
  pr(7, 15, 16, 1, MENDERS_PAL.brassDark);

  opr(1, 10, 28, 4, MENDERS_PAL.timber);
  pr(2, 11, 10, 2, MENDERS_PAL.timberDim);
  pr(18, 11, 10, 2, MENDERS_PAL.timberDim);
  pr(6, 11, 2, 1, MENDERS_PAL.brass);
  pr(22, 11, 2, 1, MENDERS_PAL.brass);

  opr(0, 3, 30, 7, MENDERS_PAL.ivoryShade);
  pr(0, 3, 30, 1, MENDERS_PAL.ivory);
  pr(0, 3, 1, 7, MENDERS_PAL.ivory);
  pr(29, 3, 1, 7, MENDERS_PAL.tarnishedBrass);
  pr(0, 9, 30, 1, MENDERS_PAL.tarnishedBrass);
  pr(24, 4, 2, 1, MENDERS_PAL.kintsugiGold);
  pr(25, 5, 1, 2, MENDERS_PAL.kintsugiGold);
  pr(26, 7, 2, 1, MENDERS_PAL.kintsugiGold);

  // Stacked maintenance checklists (left)
  opr(2, 4, 6, 4, MENDERS_PAL.ivory);
  opr(3, 2, 5, 4, MENDERS_PAL.ivory);
  pr(4, 3, 3, 1, MENDERS_PAL.menderDim);
  pr(4, 4, 1, 1, MENDERS_PAL.mender);

  // Rolled parchment scroll with brass/teal tie (left-center)
  opr(9, 4, 7, 3, MENDERS_PAL.ivoryShade);
  pr(9, 4, 7, 1, MENDERS_PAL.ivory);
  pr(9, 5, 1, 1, MENDERS_PAL.ceramicShade);
  pr(15, 5, 1, 1, MENDERS_PAL.ceramicShade);
  pr(12, 4, 1, 3, MENDERS_PAL.tarnishedBrass);
  pr(12, 5, 1, 1, MENDERS_PAL.mender);

  // Open Keeper ledger with wide ivory pages & ink markings (right-center)
  opr(17, 3, 7, 5, MENDERS_PAL.leather);
  pr(18, 3, 2, 4, MENDERS_PAL.ivory);
  pr(21, 3, 2, 4, MENDERS_PAL.ivory);
  pr(20, 3, 1, 4, MENDERS_PAL.ceramicShade);
  pr(18, 4, 2, 1, MENDERS_PAL.menderDim);
  pr(18, 6, 1, 1, MENDERS_PAL.tarnishedBrass);
  pr(21, 4, 2, 1, MENDERS_PAL.timberDim);
  pr(21, 5, 2, 1, MENDERS_PAL.mender);

  // Warm brass bench lamp (far right)
  opr(25, -2, 3, 5, MENDERS_PAL.tarnishedBrass);
  opr(23, -3, 4, 2, MENDERS_PAL.brass);
  pr(23, -1, 2, 1, lampDim ? MENDERS_PAL.amberWarm : MENDERS_PAL.amberCore);

  if (isActive) {
    drawOutlineFn(
      ctx,
      ox - 4,
      oy - 8,
      item.rect.w + 8,
      item.rect.h + 12,
      item.color,
      MENDERS_PAL.brassLight
    );
  }

  ctx.restore();
}

// ==================== SUBTLE LIGHT SHAFTS & DRIFTING DUST MOTES ====================

const DUST_MOTE_SEEDS: ReadonlyArray<{
  fx: number;
  fy: number;
  speedY: number;
  phase: number;
  warm: boolean;
}> = [
  { fx: 0.44, fy: 0.28, speedY: 3.2, phase: 0.4, warm: true },
  { fx: 0.52, fy: 0.42, speedY: 2.5, phase: 1.9, warm: false },
  { fx: 0.47, fy: 0.62, speedY: 2.9, phase: 3.1, warm: true },
  { fx: 0.58, fy: 0.35, speedY: 2.2, phase: 4.3, warm: false },
  { fx: 0.36, fy: 0.48, speedY: 2.7, phase: 2.5, warm: true },
  { fx: 0.64, fy: 0.54, speedY: 2.4, phase: 5.1, warm: false },
];

/**
 * Renders subtle vertical dithered light shafts from the dead rafters near the shrine
 * (2 ordered Bayer dither bands, crisp pixels) + sparse slow stepped dust motes.
 */
export function drawMendersAtmosphere(
  ctx: CanvasRenderingContext2D,
  mendersArena: ArenaRect,
  shrineCenter: { x: number; y: number },
  time: number,
  reducedMotion = false
): void {
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.shadowBlur = 0;

  // 1. Two very subtle dithered vertical light shafts from rafters falling near the shrine (2 Bayer bands)
  const topY = snapPx(mendersArena.y - 6);
  const botY = snapPx(shrineCenter.y + 22);
  const shafts: ReadonlyArray<{ cx: number; halfW: number }> = [
    { cx: snapPx(shrineCenter.x - 16), halfW: 12 },
    { cx: snapPx(shrineCenter.x + 18), halfW: 10 },
  ];
  for (let s = 0; s < shafts.length; s++) {
    const sh = shafts[s];
    for (let y = topY; y <= botY; y += PX) {
      const progress = (y - topY) / Math.max(1, botY - topY);
      const tiltX = Math.round(progress * 6) * PX;
      const bandHalf = sh.halfW + Math.round(progress * 4);
      const xMin = sh.cx - bandHalf + tiltX;
      const xMax = sh.cx + bandHalf + tiltX;
      for (let x = xMin; x <= xMax; x += PX) {
        const ax = Math.floor(x / PX);
        const ay = Math.floor(y / PX);
        const bVal = BAYER_4X4[((ay % 4) + 4) % 4][((ax % 4) + 4) % 4];
        const edgeFrac = Math.abs(x - (sh.cx + tiltX)) / Math.max(1, bandHalf);
        if (edgeFrac < 0.55 && bVal === 0) {
          ctx.fillStyle = 'rgba(236, 201, 120, 0.14)'; // Band 1 (inner core)
          ctx.fillRect(x, y, PX, PX);
        } else if (edgeFrac <= 1.0 && bVal === 4 && progress < 0.85) {
          ctx.fillStyle = 'rgba(230, 184, 46, 0.08)'; // Band 2 (outer falloff)
          ctx.fillRect(x, y, PX, PX);
        }
      }
    }
  }

  // 2. Sparse warm dust motes drifting slowly (frozen quietly when reducedMotion is enabled)
  const steppedTime = reducedMotion ? 1.0 : Math.floor(time * 2.5) / 2.5;
  for (let i = 0; i < DUST_MOTE_SEEDS.length; i++) {
    const m = DUST_MOTE_SEEDS[i];
    const visWave = Math.sin(steppedTime * 0.9 + m.phase);
    if (visWave < -0.35) continue;

    const driftY = (steppedTime * m.speedY + m.phase * 14) % 44;
    const driftX = Math.sin(steppedTime * 0.55 + m.phase) * 8;
    const mx = snapPx(mendersArena.x + mendersArena.w * m.fx + driftX);
    const my = snapPx(mendersArena.y + mendersArena.h * m.fy - 18 + driftY);

    ctx.fillStyle = m.warm
      ? visWave > 0.35
        ? MENDERS_PAL.amberCore
        : MENDERS_PAL.brass
      : visWave > 0.35
      ? MENDERS_PAL.ivory
      : MENDERS_PAL.ivoryShade;
    ctx.fillRect(mx, my, PX, PX);
  }

  ctx.restore();
}
