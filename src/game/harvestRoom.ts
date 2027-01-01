/**
 * Blind Spot Hub — THE HARVEST ROOM pixel-art environment & props (VISUALS ONLY).
 *
 * Mood: The loudest corner of the station — an unregulated chop-shop and salvage bay
 * under dead rafters. Brutal, improvised, and busy (opposite of the calm Menders room).
 *
 * Strictly enforces:
 * - Single art-pixel grid matching ARENA_ART_PIXEL_SIZE = 2 (PX = 2).
 * - Reuses Menders room's size, tile scale (TILE = 16), doorway, camera, and exit system.
 * - 1px dark outline (#0B1020) on all props and structures.
 * - Zero smooth vector arcs, zero gradients, zero blur, zero screen-edge overlays or heavy strobing.
 * - Ordered Bayer dither bands for light pools & scorch stains.
 * - Separate deterministic RNG stream (`HarvestRng`) so gameplay RNG is unaffected.
 * - Clean static `reducedMotion` fallback on every animation.
 * - The claim tally slab (`harvest_claim_slab`) is its own separate object/collider with NO interaction yet.
 */

import { ARENA_ART_PIXEL_SIZE } from './arenaRenderer';
import type { ArenaRect } from './engineTypesFallback';
import { getFactionDef } from './factions';
import { drawPixelLine } from './fxSprites';
import type { HubInteractableInstance, HubRect } from './hubObjects';

const PX = ARENA_ART_PIXEL_SIZE;
const TILE = 16;

export const HARVEST_PAL = {
  void: '#05080f',
  panelBg: '#060a12',
  outline: '#0B1020',
  floorSeam: '#12151B',
  floorBase: '#1B1F27',
  floorPlate: '#222731',
  floorWarm: '#272320',
  grime: '#3A3532',
  soot: '#151314',
  padPlate: '#2D323D',
  // Gunmetal & hull steel
  gunDark: '#1E2228',
  gun: '#2C313A',
  gunLight: '#4B5360',
  gunTrim: '#78808C',
  gunBright: '#A8B0BC',
  // Burnt orange / rust / copper (Harvest identity)
  rustDeep: '#542614',
  rustDark: '#8F471C',
  burntOrange: '#C2410C',
  harvestOrange: getFactionDef('wardens').color, // #ea732e
  orangeBright: '#F59E42',
  // Heavy copper leads matching Hub cables
  copperShade: '#62402A',
  copperMain: '#8A5A3C',
  copperHi: '#A87450',
  bronzeShade: '#5C4F34',
  bronzeMain: '#7A6A45',
  // Industrial yellow & brass
  ochreDark: '#7C5A14',
  yellow: '#E6B82E',
  yellowBright: '#FDE047',
  brass: '#C9A24A',
  brassDark: '#6F5A22',
  // Scorched flight jacket & leather
  jacketDark: '#3E2719',
  jacketMid: '#5C3A24',
  jacketLight: '#7A4E31',
  // Welding flash & unsteady amber/plasma glow (no enemy neon #FF3B5C)
  weldCore: '#FFFBEB',
  weldFlash: '#FEF08A',
  plasmaAmber: '#F59E0B',
  plasmaRed: '#B91C1C',
  plasmaRedBright: '#DC2626',
  // Salvaged drone scrap tints (muted)
  scrapTeal: '#285A5C',
  scrapViolet: '#4A3163',
  // Coolant drips
  coolantDark: '#1E4A45',
  coolantMid: '#2E8F7B',
  coolantBright: '#67E8C9',
  // Chalk marks on tally slab
  chalkDim: '#9CA3AF',
  chalk: '#ECE6D4',
} as const;

export type HarvestPropKind =
  | 'crates_nw'
  | 'copper_stack'
  | 'power_cells'
  | 'conduit_coils'
  | 'drone_plating'
  | 'weapon_rack_upper'
  | 'weapon_rack_lower'
  | 'coolant_drum'
  | 'exosuit_stand'
  | 'claim_tally_slab';

export interface HarvestProp {
  id: string;
  kind: HarvestPropKind;
  x: number; // CSS px
  y: number; // CSS px
  w: number; // CSS px
  h: number; // CSS px
  sortY: number;
  sprite: HTMLCanvasElement;
  collider?: HubRect;
  phaseOffset: number;
  /** Optional glowing/blinking spots inside the sprite (in art px). */
  glow?: boolean;
}

export interface HarvestDripSpot {
  x: number; // CSS px
  y: number; // CSS px (drum rim center)
  topY: number; // CSS px (overhead pipe origin)
  phaseOffset: number;
}

export interface HarvestEnvironmentData {
  key: string;
  floorAndWalls: HTMLCanvasElement;
  roomArena: ArenaRect;
  props: HarvestProp[];
  claimSlab: HarvestProp | null;
  colliders: HubRect[];
  hoistAnchor: { x: number; y: number };
  hoistFloorCenter: { x: number; y: number };
  doorCenter: { x: number; y: number };
  drips: HarvestDripSpot[];
  crateGlowPos: { x: number; y: number } | null;
  benchLampPos: { x: number; y: number } | null;
}

// ==================== DETERMINISTIC RNG & PIXEL HELPERS ====================
class HarvestRng {
  private state: number;
  constructor(seed: number) {
    this.state = seed >>> 0;
  }
  next(): number {
    let t = (this.state += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  int(max: number): number {
    return Math.floor(this.next() * max);
  }
  pick<T>(arr: readonly T[]): T {
    return arr[this.int(arr.length)];
  }
}

const BAYER_4X4: readonly (readonly number[])[] = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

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
  outline: string = HARVEST_PAL.outline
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

function ditherRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  threshold: number
): void {
  ctx.fillStyle = color;
  const x0 = Math.round(x);
  const y0 = Math.round(y);
  const x1 = x0 + Math.round(w);
  const y1 = y0 + Math.round(h);
  for (let py = y0; py < y1; py++) {
    const row = BAYER_4X4[py & 3];
    for (let px = x0; px < x1; px++) {
      if (row[px & 3] < threshold) ctx.fillRect(px, py, 1, 1);
    }
  }
}

function ditherEllipse(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  color: string,
  threshold: number
): void {
  ctx.fillStyle = color;
  const irx = Math.max(1, Math.round(rx));
  const iry = Math.max(1, Math.round(ry));
  for (let dy = -iry; dy <= iry; dy++) {
    for (let dx = -irx; dx <= irx; dx++) {
      const n = (dx * dx) / (irx * irx) + (dy * dy) / (iry * iry);
      if (n <= 1) {
        const px = Math.round(cx + dx);
        const py = Math.round(cy + dy);
        if (BAYER_4X4[py & 3][px & 3] < threshold) {
          ctx.fillRect(px, py, 1, 1);
        }
      }
    }
  }
}

function drawHazardBar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  outline = true
): void {
  const ix = Math.round(x);
  const iy = Math.round(y);
  const iw = Math.round(w);
  const ih = Math.round(h);
  if (outline) {
    ctx.fillStyle = HARVEST_PAL.outline;
    ctx.fillRect(ix - 1, iy - 1, iw + 2, ih + 2);
  }
  for (let dy = 0; dy < ih; dy++) {
    for (let dx = 0; dx < iw; dx++) {
      const stripe = ((dx + dy) >> 2) & 1;
      ctx.fillStyle = stripe === 0 ? HARVEST_PAL.yellow : HARVEST_PAL.gunDark;
      ctx.fillRect(ix + dx, iy + dy, 1, 1);
    }
  }
}

function drawHeavyCableSegment(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  copperLead = false
): void {
  const ix0 = Math.round(x0);
  const iy0 = Math.round(y0);
  const ix1 = Math.round(x1);
  const iy1 = Math.round(y1);
  const horiz = Math.abs(ix1 - ix0) >= Math.abs(iy1 - iy0);
  if (horiz) {
    const lx = Math.min(ix0, ix1);
    const len = Math.abs(ix1 - ix0) + 1;
    const cy = Math.round((iy0 + iy1) * 0.5);
    ctx.fillStyle = HARVEST_PAL.outline;
    ctx.fillRect(lx, cy - 2, len, 5);
    ctx.fillStyle = copperLead ? HARVEST_PAL.copperShade : HARVEST_PAL.gunDark;
    ctx.fillRect(lx, cy - 1, len, 3);
    ctx.fillStyle = copperLead ? HARVEST_PAL.copperMain : HARVEST_PAL.bronzeShade;
    ctx.fillRect(lx, cy - 1, len, 1);
    for (let sx = lx + 2; sx < lx + len - 1; sx += 5) {
      ctx.fillStyle = copperLead ? HARVEST_PAL.copperHi : HARVEST_PAL.rustDark;
      ctx.fillRect(sx, cy - 1, 2, 1);
    }
  } else {
    const ty = Math.min(iy0, iy1);
    const len = Math.abs(iy1 - iy0) + 1;
    const cx = Math.round((ix0 + ix1) * 0.5);
    ctx.fillStyle = HARVEST_PAL.outline;
    ctx.fillRect(cx - 2, ty, 5, len);
    ctx.fillStyle = copperLead ? HARVEST_PAL.copperShade : HARVEST_PAL.gunDark;
    ctx.fillRect(cx - 1, ty, 3, len);
    ctx.fillStyle = copperLead ? HARVEST_PAL.copperMain : HARVEST_PAL.bronzeShade;
    ctx.fillRect(cx - 1, ty, 1, len);
    for (let sy = ty + 2; sy < ty + len - 1; sy += 5) {
      ctx.fillStyle = copperLead ? HARVEST_PAL.copperHi : HARVEST_PAL.rustDark;
      ctx.fillRect(cx - 1, sy, 1, 2);
    }
  }
}

// Tiny crisp 3x5 pixel glyphs for the chalk tally slab
const CHALK_FONT_3X5: Record<string, readonly string[]> = {
  A: ['010', '101', '111', '101', '101'],
  C: ['111', '100', '100', '100', '111'],
  E: ['111', '100', '110', '100', '111'],
  I: ['111', '010', '010', '010', '111'],
  K: ['101', '101', '110', '101', '101'],
  L: ['100', '100', '100', '100', '111'],
  M: ['101', '111', '101', '101', '101'],
  R: ['110', '101', '110', '101', '101'],
  S: ['111', '100', '111', '001', '111'],
  W: ['101', '101', '101', '111', '101'],
};

function drawTinyChalkText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color: string
): void {
  ctx.fillStyle = color;
  let cx = Math.round(x);
  const cy = Math.round(y);
  for (let i = 0; i < text.length; i++) {
    const g = CHALK_FONT_3X5[text[i]];
    if (g) {
      for (let r = 0; r < 5; r++) {
        for (let c = 0; c < 3; c++) {
          if (g[r][c] === '1') ctx.fillRect(cx + c, cy + r, 1, 1);
        }
      }
    }
    cx += 4;
  }
}

// ==================== SPRITE BAKERS (ART-PX RESOLUTION, DRAWN AT 2X) ====================

function bakeSalvageCratesNW(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(38, 28);
  // Contact shadow
  ditherRect(ctx, 2, 23, 34, 4, HARVEST_PAL.outline, 10);

  // Back tall burnt-orange salvage crate
  oRect(ctx, 2, 3, 18, 16, HARVEST_PAL.rustDark);
  ctx.fillStyle = HARVEST_PAL.burntOrange;
  ctx.fillRect(3, 4, 16, 10);
  ctx.fillStyle = HARVEST_PAL.harvestOrange;
  ctx.fillRect(3, 4, 16, 2);
  ctx.fillStyle = HARVEST_PAL.rustDeep;
  ctx.fillRect(3, 14, 16, 4);
  // Steel corner straps & hazard strip
  ctx.fillStyle = HARVEST_PAL.gunDark;
  ctx.fillRect(2, 6, 18, 2);
  ctx.fillRect(2, 13, 18, 2);
  drawHazardBar(ctx, 5, 8, 12, 3, false);

  // Right stacked gunmetal crate (slightly crooked lid leaking plasma crack)
  oRect(ctx, 19, 5, 16, 15, HARVEST_PAL.gun);
  ctx.fillStyle = HARVEST_PAL.gunLight;
  ctx.fillRect(20, 6, 14, 2);
  ctx.fillStyle = HARVEST_PAL.gunDark;
  ctx.fillRect(20, 15, 14, 4);
  // Glowing unstable crack across crate seam
  ctx.fillStyle = HARVEST_PAL.plasmaRed;
  ctx.fillRect(22, 10, 10, 2);
  ctx.fillStyle = HARVEST_PAL.plasmaAmber;
  ctx.fillRect(24, 10, 6, 1);
  ctx.fillStyle = HARVEST_PAL.yellowBright;
  ctx.fillRect(26, 10, 2, 1);

  // Front low heavy crate with yellow stenciled chevron
  oRect(ctx, 8, 14, 20, 11, HARVEST_PAL.gunDark);
  ctx.fillStyle = HARVEST_PAL.gun;
  ctx.fillRect(9, 15, 18, 5);
  ctx.fillStyle = HARVEST_PAL.burntOrange;
  ctx.fillRect(10, 16, 5, 3);
  ctx.fillStyle = HARVEST_PAL.yellow;
  ctx.fillRect(18, 16, 2, 1);
  ctx.fillRect(19, 17, 2, 1);
  ctx.fillRect(18, 18, 2, 1);
  ctx.fillRect(22, 16, 2, 1);
  ctx.fillRect(23, 17, 2, 1);
  ctx.fillRect(22, 18, 2, 1);
  // Cracked unstable seam glint
  ctx.fillStyle = HARVEST_PAL.harvestOrange;
  ctx.fillRect(11, 21, 7, 1);
  ctx.fillStyle = HARVEST_PAL.weldFlash;
  ctx.fillRect(13, 21, 2, 1);

  // Small stenciled top box
  oRect(ctx, 6, 1, 10, 6, HARVEST_PAL.ochreDark);
  ctx.fillStyle = HARVEST_PAL.yellow;
  ctx.fillRect(7, 2, 8, 2);
  ctx.fillStyle = HARVEST_PAL.gunDark;
  ctx.fillRect(9, 4, 4, 2);

  return c;
}

function bakeCopperStack(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(22, 18);
  ditherRect(ctx, 2, 14, 18, 3, HARVEST_PAL.outline, 10);
  // Wooden skid rails
  oRect(ctx, 2, 12, 18, 3, HARVEST_PAL.jacketDark);
  ctx.fillStyle = HARVEST_PAL.jacketMid;
  ctx.fillRect(3, 12, 16, 1);
  // Triple-gauge copper bars stacked 3 high
  const rows = [
    { y: 9, x: 2, w: 18 },
    { y: 6, x: 3, w: 16 },
    { y: 3, x: 4, w: 14 },
  ];
  for (const r of rows) {
    oRect(ctx, r.x, r.y, r.w, 3, HARVEST_PAL.copperShade);
    ctx.fillStyle = HARVEST_PAL.copperMain;
    ctx.fillRect(r.x, r.y, r.w, 2);
    ctx.fillStyle = HARVEST_PAL.copperHi;
    ctx.fillRect(r.x + 1, r.y, r.w - 2, 1);
    // Strapping bands
    ctx.fillStyle = HARVEST_PAL.gunDark;
    ctx.fillRect(r.x + 3, r.y, 1, 3);
    ctx.fillRect(r.x + r.w - 4, r.y, 1, 3);
  }
  return c;
}

function bakePowerCells(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(20, 18);
  ditherRect(ctx, 2, 14, 16, 3, HARVEST_PAL.outline, 10);
  // Steel rack tray
  oRect(ctx, 2, 11, 16, 4, HARVEST_PAL.gunDark);
  ctx.fillStyle = HARVEST_PAL.gun;
  ctx.fillRect(3, 12, 14, 2);
  // 3 heavy salvaged power cell cylinders
  const xs = [3, 8, 13];
  for (let i = 0; i < xs.length; i++) {
    const x = xs[i];
    oRect(ctx, x, 3, 4, 10, HARVEST_PAL.gun);
    ctx.fillStyle = HARVEST_PAL.gunLight;
    ctx.fillRect(x, 3, 2, 10);
    // Industrial yellow collar
    ctx.fillStyle = i === 1 ? HARVEST_PAL.burntOrange : HARVEST_PAL.yellow;
    ctx.fillRect(x, 5, 4, 2);
    ctx.fillStyle = HARVEST_PAL.brassDark;
    ctx.fillRect(x + 1, 2, 2, 1);
  }
  return c;
}

function bakeConduitCoils(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(20, 16);
  ditherRect(ctx, 2, 12, 16, 3, HARVEST_PAL.outline, 10);
  // Coiled braided copper/bronze conduit loops
  for (let loop = 0; loop < 2; loop++) {
    const ox = loop * 6 + 2;
    const oy = loop * 2 + 2;
    oRect(ctx, ox, oy, 10, 9, HARVEST_PAL.copperShade);
    ctx.fillStyle = HARVEST_PAL.floorSeam;
    ctx.fillRect(ox + 2, oy + 2, 6, 5);
    ctx.fillStyle = HARVEST_PAL.copperMain;
    ctx.fillRect(ox + 1, oy + 1, 8, 1);
    ctx.fillRect(ox + 1, oy + 7, 8, 1);
    ctx.fillRect(ox + 1, oy + 1, 1, 7);
    ctx.fillRect(ox + 8, oy + 1, 1, 7);
    // Braided diagonal highlight ticks
    ctx.fillStyle = HARVEST_PAL.copperHi;
    ctx.fillRect(ox + 2, oy + 1, 1, 1);
    ctx.fillRect(ox + 5, oy + 1, 1, 1);
    ctx.fillRect(ox + 8, oy + 3, 1, 1);
    ctx.fillRect(ox + 1, oy + 5, 1, 1);
    // Yellow zip tie binding coil
    ctx.fillStyle = HARVEST_PAL.yellow;
    ctx.fillRect(ox + 4, oy, 2, 2);
  }
  return c;
}

function bakeDronePlating(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(22, 18);
  ditherRect(ctx, 2, 14, 18, 3, HARVEST_PAL.outline, 10);
  // Leaning torn purple-scuffed Chorus drone plate
  oRect(ctx, 2, 2, 10, 12, HARVEST_PAL.scrapViolet);
  ctx.fillStyle = HARVEST_PAL.gunLight;
  ctx.fillRect(3, 3, 3, 9);
  ctx.fillStyle = HARVEST_PAL.outline;
  ctx.fillRect(9, 4, 2, 2); // jagged tear
  // Overlapping teal-scuffed Mender hull plate
  oRect(ctx, 9, 5, 10, 10, HARVEST_PAL.scrapTeal);
  ctx.fillStyle = HARVEST_PAL.gunTrim;
  ctx.fillRect(10, 6, 8, 1);
  // Orange spray-painted Harvest salvage X
  ctx.fillStyle = HARVEST_PAL.harvestOrange;
  ctx.fillRect(12, 8, 1, 1);
  ctx.fillRect(13, 9, 1, 1);
  ctx.fillRect(14, 10, 1, 1);
  ctx.fillRect(14, 8, 1, 1);
  ctx.fillRect(12, 10, 1, 1);
  // Dangling torn wire stub
  ctx.fillStyle = HARVEST_PAL.copperMain;
  ctx.fillRect(19, 11, 2, 1);
  ctx.fillRect(20, 12, 1, 2);
  return c;
}

/**
 * Right wall upper weapon rack:
 * Holds Slag-Launcher, Scrap-Cannon, and Arc-Breaker!
 */
function bakeWeaponRackUpper(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(22, 34);
  ditherRect(ctx, 2, 30, 18, 3, HARVEST_PAL.outline, 10);
  // Heavy riveted gunmetal backplate frame
  oRect(ctx, 2, 2, 18, 29, HARVEST_PAL.gunDark);
  ctx.fillStyle = HARVEST_PAL.gun;
  ctx.fillRect(3, 3, 16, 27);
  ctx.fillStyle = HARVEST_PAL.gunLight;
  ctx.fillRect(3, 3, 16, 1);
  // Burnt orange rack bracket stripes
  ctx.fillStyle = HARVEST_PAL.rustDark;
  ctx.fillRect(3, 11, 16, 1);
  ctx.fillRect(3, 21, 16, 1);

  // 1) SLAG-LAUNCHER (top slot: fat flared orange/gunmetal muzzle tube)
  oRect(ctx, 4, 5, 13, 4, HARVEST_PAL.burntOrange);
  ctx.fillStyle = HARVEST_PAL.harvestOrange;
  ctx.fillRect(5, 5, 10, 1);
  ctx.fillStyle = HARVEST_PAL.gunLight;
  ctx.fillRect(14, 4, 3, 6); // flared slag muzzle
  ctx.fillStyle = HARVEST_PAL.plasmaAmber;
  ctx.fillRect(16, 6, 1, 2);
  ctx.fillStyle = HARVEST_PAL.gunDark;
  ctx.fillRect(6, 9, 2, 2); // grip

  // 2) SCRAP-CANNON (middle slot: boxy twin-bar barrel + drum hopper)
  oRect(ctx, 4, 14, 12, 5, HARVEST_PAL.gunLight);
  ctx.fillStyle = HARVEST_PAL.gunTrim;
  ctx.fillRect(5, 14, 10, 1);
  ctx.fillStyle = HARVEST_PAL.gunDark;
  ctx.fillRect(13, 15, 4, 1);
  ctx.fillRect(13, 17, 4, 1);
  oRect(ctx, 7, 13, 4, 3, HARVEST_PAL.yellow); // drum hopper

  // 3) ARC-BREAKER (bottom slot: forked prongs with amber coil)
  oRect(ctx, 4, 24, 10, 3, HARVEST_PAL.gunDark);
  ctx.fillStyle = HARVEST_PAL.yellow;
  ctx.fillRect(6, 24, 4, 3);
  ctx.fillStyle = HARVEST_PAL.gunTrim;
  ctx.fillRect(14, 23, 4, 1);
  ctx.fillRect(14, 27, 4, 1);
  ctx.fillStyle = HARVEST_PAL.weldFlash;
  ctx.fillRect(17, 25, 1, 1);

  return c;
}

/**
 * Right wall lower weapon rack:
 * Holds Rivet-Rifle, Det-Charges, and Thumper Pylons!
 */
function bakeWeaponRackLower(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(22, 34);
  ditherRect(ctx, 2, 30, 18, 3, HARVEST_PAL.outline, 10);
  // Heavy riveted gunmetal backplate frame
  oRect(ctx, 2, 2, 18, 29, HARVEST_PAL.gunDark);
  ctx.fillStyle = HARVEST_PAL.gun;
  ctx.fillRect(3, 3, 16, 27);
  ctx.fillStyle = HARVEST_PAL.gunLight;
  ctx.fillRect(3, 3, 16, 1);
  ctx.fillStyle = HARVEST_PAL.ochreDark;
  ctx.fillRect(3, 11, 16, 1);
  ctx.fillRect(3, 21, 16, 1);

  // 4) RIVET-RIFLE (top slot: slim industrial rifle + pneumatic canister)
  oRect(ctx, 4, 6, 14, 2, HARVEST_PAL.gunTrim);
  ctx.fillStyle = HARVEST_PAL.jacketMid;
  ctx.fillRect(4, 6, 4, 3);
  ctx.fillStyle = HARVEST_PAL.harvestOrange;
  ctx.fillRect(9, 4, 4, 2); // pneumatic canister
  ctx.fillStyle = HARVEST_PAL.gunDark;
  ctx.fillRect(8, 8, 2, 2);

  // 5) DET-CHARGES (middle slot: strapped satchel bricks + blinking LED spot)
  for (let i = 0; i < 2; i++) {
    const bx = 5 + i * 7;
    oRect(ctx, bx, 14, 5, 5, HARVEST_PAL.rustDeep);
    ctx.fillStyle = HARVEST_PAL.burntOrange;
    ctx.fillRect(bx, 15, 5, 2);
    ctx.fillStyle = HARVEST_PAL.yellow;
    ctx.fillRect(bx, 17, 5, 1);
  }

  // 6) THUMPER PYLONS (bottom slot: stubby yellow-striped seismic piston spikes)
  for (let i = 0; i < 2; i++) {
    const px = 5 + i * 7;
    oRect(ctx, px, 23, 5, 6, HARVEST_PAL.gunLight);
    drawHazardBar(ctx, px, 24, 5, 3, false);
    ctx.fillStyle = HARVEST_PAL.gunBright;
    ctx.fillRect(px + 2, 22, 1, 1);
  }

  return c;
}

function bakeCoolantDrum(orangeRim: boolean): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(14, 16);
  ditherRect(ctx, 2, 12, 10, 3, HARVEST_PAL.outline, 10);
  oRect(ctx, 2, 3, 10, 11, orangeRim ? HARVEST_PAL.rustDark : HARVEST_PAL.gun);
  ctx.fillStyle = orangeRim ? HARVEST_PAL.burntOrange : HARVEST_PAL.gunLight;
  ctx.fillRect(2, 4, 4, 9);
  ctx.fillStyle = HARVEST_PAL.gunDark;
  ctx.fillRect(2, 7, 10, 1);
  ctx.fillRect(2, 11, 10, 1);
  // Open crushed top holding dark dripping coolant pool
  oRect(ctx, 2, 2, 10, 3, HARVEST_PAL.gunDark);
  ctx.fillStyle = HARVEST_PAL.coolantDark;
  ctx.fillRect(3, 3, 8, 2);
  ctx.fillStyle = HARVEST_PAL.coolantMid;
  ctx.fillRect(4, 3, 5, 1);
  return c;
}

/**
 * CREW GEAR: Empty cobbled-together exo-suit on a stand, bolted over a
 * scorched flight jacket, with welding visor and hazard stripes.
 */
function bakeExosuitStand(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(24, 32);
  // Wide iron stand base shadow
  ditherRect(ctx, 3, 27, 18, 4, HARVEST_PAL.outline, 10);
  // Welded iron tripod stand base
  oRect(ctx, 4, 24, 16, 4, HARVEST_PAL.gunDark);
  ctx.fillStyle = HARVEST_PAL.gunLight;
  ctx.fillRect(5, 25, 14, 1);
  drawHazardBar(ctx, 6, 26, 12, 2, false);
  // Central stand spine post
  oRect(ctx, 10, 19, 4, 6, HARVEST_PAL.gun);
  ctx.fillStyle = HARVEST_PAL.gunTrim;
  ctx.fillRect(11, 19, 1, 5);

  // Legs / harness braces (open hollow frame underneath)
  oRect(ctx, 6, 18, 4, 6, HARVEST_PAL.gunDark);
  oRect(ctx, 14, 18, 4, 6, HARVEST_PAL.gunDark);
  ctx.fillStyle = HARVEST_PAL.rustDark;
  ctx.fillRect(7, 19, 2, 4);
  ctx.fillRect(15, 19, 2, 4);

  // Scorched flight jacket torso underneath the bolted exo-armor
  oRect(ctx, 6, 9, 12, 11, HARVEST_PAL.jacketDark);
  ctx.fillStyle = HARVEST_PAL.jacketMid;
  ctx.fillRect(7, 10, 10, 8);
  ctx.fillStyle = HARVEST_PAL.jacketLight;
  ctx.fillRect(8, 10, 3, 6);
  // Scorch smudge across jacket
  ctx.fillStyle = HARVEST_PAL.soot;
  ctx.fillRect(13, 14, 3, 3);

  // Bolted-on exo chest rig & burnt-orange harness straps
  oRect(ctx, 7, 10, 10, 6, HARVEST_PAL.gun);
  ctx.fillStyle = HARVEST_PAL.harvestOrange;
  ctx.fillRect(7, 10, 2, 6);
  ctx.fillRect(15, 10, 2, 6);
  ctx.fillStyle = HARVEST_PAL.gunLight;
  ctx.fillRect(9, 11, 6, 2);
  ctx.fillStyle = HARVEST_PAL.brass; // rivets
  ctx.fillRect(9, 14, 1, 1);
  ctx.fillRect(14, 14, 1, 1);

  // Heavy mismatched shoulder pauldrons with yellow/black hazard stripes
  oRect(ctx, 2, 8, 5, 7, HARVEST_PAL.burntOrange);
  drawHazardBar(ctx, 2, 9, 5, 3, false);
  oRect(ctx, 17, 8, 5, 7, HARVEST_PAL.gun);
  drawHazardBar(ctx, 17, 9, 5, 3, false);
  // Mechanical salvage arm struts
  oRect(ctx, 2, 15, 4, 6, HARVEST_PAL.gunDark);
  ctx.fillStyle = HARVEST_PAL.copperMain;
  ctx.fillRect(3, 16, 2, 3);
  oRect(ctx, 18, 15, 4, 6, HARVEST_PAL.gunDark);
  ctx.fillStyle = HARVEST_PAL.copperMain;
  ctx.fillRect(19, 16, 2, 3);

  // Welding visor helmet perched on the stand collar
  oRect(ctx, 8, 2, 8, 7, HARVEST_PAL.gunLight);
  ctx.fillStyle = HARVEST_PAL.gunTrim;
  ctx.fillRect(9, 2, 6, 1);
  ctx.fillStyle = HARVEST_PAL.harvestOrange;
  ctx.fillRect(8, 3, 2, 5); // side welding guard
  ctx.fillStyle = HARVEST_PAL.brass;
  ctx.fillRect(14, 3, 1, 2); // flip-visor hinge
  // Dark tinted welding slit visor
  oRect(ctx, 10, 4, 5, 3, HARVEST_PAL.panelBg);
  ctx.fillStyle = HARVEST_PAL.coolantMid;
  ctx.fillRect(10, 5, 2, 1);

  return c;
}

/**
 * SEPARATE OBJECT: Chalked metal slab tallying "CLAIMS" and "WRECKS".
 * Kept as its own object & sprite so an interaction can be wired up later.
 * Do NOT add an interaction handler here yet.
 */
function bakeClaimTallySlab(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(28, 26);
  // Shadow behind leaning slab
  ditherRect(ctx, 2, 22, 24, 3, HARVEST_PAL.outline, 10);
  // Iron support A-frame feet
  oRect(ctx, 3, 21, 5, 3, HARVEST_PAL.gunDark);
  oRect(ctx, 20, 21, 5, 3, HARVEST_PAL.gunDark);
  // Bolted dark gunmetal slab plate
  oRect(ctx, 2, 2, 24, 20, HARVEST_PAL.gunDark);
  ctx.fillStyle = HARVEST_PAL.floorBase;
  ctx.fillRect(3, 3, 22, 18);
  // Welded burnt-orange top bar & corner bolts
  ctx.fillStyle = HARVEST_PAL.rustDark;
  ctx.fillRect(3, 3, 22, 2);
  ctx.fillStyle = HARVEST_PAL.gunTrim;
  ctx.fillRect(3, 3, 1, 1);
  ctx.fillRect(24, 3, 1, 1);
  ctx.fillRect(3, 20, 1, 1);
  ctx.fillRect(24, 20, 1, 1);

  // Chalked header: "CLM" (claims) + tally marks
  drawTinyChalkText(ctx, 'CLM', 4, 6, HARVEST_PAL.yellow);
  ctx.fillStyle = HARVEST_PAL.chalk;
  // 5-tally bundle (||||/) + 3 marks
  for (let i = 0; i < 4; i++) ctx.fillRect(17 + i * 2, 6, 1, 5);
  ctx.fillRect(16, 10, 8, 1); // slash
  ctx.fillStyle = HARVEST_PAL.chalkDim;
  ctx.fillRect(4, 12, 20, 1); // divider line

  // Chalked header: "WRK" (wrecks cleared) + tally marks
  drawTinyChalkText(ctx, 'WRK', 4, 14, HARVEST_PAL.harvestOrange);
  ctx.fillStyle = HARVEST_PAL.chalk;
  for (let i = 0; i < 3; i++) ctx.fillRect(17 + i * 2, 14, 1, 5);
  ctx.fillStyle = HARVEST_PAL.chalkDim;
  ctx.fillRect(23, 15, 1, 4);

  return c;
}

/**
 * Center back: half-stripped turret suspended from the overhead chain hoist.
 * Rendered dynamically in `renderHarvestHoistAndSparks` so it can sway gently!
 */
function bakeHalfStrippedTurret(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(28, 20);
  // Torn armored turret housing
  oRect(ctx, 5, 4, 18, 11, HARVEST_PAL.gun);
  ctx.fillStyle = HARVEST_PAL.gunLight;
  ctx.fillRect(6, 5, 12, 2);
  ctx.fillStyle = HARVEST_PAL.burntOrange;
  ctx.fillRect(6, 7, 10, 3);
  ctx.fillStyle = HARVEST_PAL.gunDark;
  ctx.fillRect(6, 12, 16, 2);

  // Ripped-open right side exposing copper coils & torn wiring
  ctx.fillStyle = HARVEST_PAL.panelBg;
  ctx.fillRect(16, 6, 6, 6);
  ctx.fillStyle = HARVEST_PAL.copperMain;
  ctx.fillRect(17, 7, 4, 1);
  ctx.fillRect(17, 9, 4, 1);
  ctx.fillStyle = HARVEST_PAL.yellow;
  ctx.fillRect(18, 11, 2, 1);
  // Dangling torn wire leads
  ctx.fillStyle = HARVEST_PAL.copperHi;
  ctx.fillRect(19, 15, 1, 3);
  ctx.fillRect(16, 15, 1, 2);

  // Half-stripped twin barrel stub pointing slightly down-left
  oRect(ctx, 1, 9, 5, 4, HARVEST_PAL.gunLight);
  ctx.fillStyle = HARVEST_PAL.gunDark;
  ctx.fillRect(1, 10, 2, 2);
  ctx.fillStyle = HARVEST_PAL.rustDark;
  ctx.fillRect(4, 9, 1, 4);

  // Top hoist hook shackle
  oRect(ctx, 11, 1, 6, 4, HARVEST_PAL.yellow);
  ctx.fillStyle = HARVEST_PAL.gunDark;
  ctx.fillRect(12, 2, 4, 2);
  return c;
}

/**
 * Scarred workbench (interactable `harvest_bench` -> opens `factions` tab).
 * Covered with wrenches, rivet guns, vice, oil rag, and warm amber work lamp.
 */
function bakeHarvestBenchSprite(lampDim: boolean): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, 20);
  // Floor contact shadow
  ditherRect(ctx, 1, 16, 30, 4, HARVEST_PAL.outline, 10);
  // Heavy riveted steel table legs
  oRect(ctx, 2, 13, 4, 5, HARVEST_PAL.gunDark);
  oRect(ctx, 26, 13, 4, 5, HARVEST_PAL.gunDark);
  oRect(ctx, 6, 14, 20, 3, HARVEST_PAL.rustDeep);
  // Lower tool shelf
  ctx.fillStyle = HARVEST_PAL.burntOrange;
  ctx.fillRect(7, 15, 18, 1);

  // Scarred timber & steel-plated tabletop
  oRect(ctx, 1, 5, 30, 9, HARVEST_PAL.jacketDark);
  ctx.fillStyle = HARVEST_PAL.jacketMid;
  ctx.fillRect(2, 6, 28, 6);
  // Welded gunmetal work mat on center
  ctx.fillStyle = HARVEST_PAL.gun;
  ctx.fillRect(8, 6, 14, 7);
  // Scorch marks & hazard strip front lip
  ctx.fillStyle = HARVEST_PAL.soot;
  ctx.fillRect(12, 8, 5, 3);
  drawHazardBar(ctx, 1, 12, 30, 2, false);

  // Left: clamped heavy bench vise
  oRect(ctx, 2, 4, 5, 4, HARVEST_PAL.gunLight);
  ctx.fillStyle = HARVEST_PAL.gunTrim;
  ctx.fillRect(3, 5, 3, 1);

  // Wrenches & rivet gun laid on the bench
  ctx.fillStyle = HARVEST_PAL.gunBright;
  ctx.fillRect(9, 7, 5, 1); // wrench shaft
  ctx.fillRect(8, 6, 2, 2); // wrench jaw
  ctx.fillRect(10, 10, 6, 1); // second wrench
  // Rivet gun (orange pneumatic tool)
  oRect(ctx, 17, 7, 6, 3, HARVEST_PAL.harvestOrange);
  ctx.fillStyle = HARVEST_PAL.gunDark;
  ctx.fillRect(18, 10, 2, 2);
  ctx.fillStyle = HARVEST_PAL.yellow;
  ctx.fillRect(22, 8, 2, 1);

  // Oil-stained rag hanging over right corner
  ctx.fillStyle = HARVEST_PAL.rustDark;
  ctx.fillRect(24, 9, 4, 5);
  ctx.fillStyle = HARVEST_PAL.grime;
  ctx.fillRect(25, 11, 2, 2);

  // Work lamp clamped to back-right corner
  oRect(ctx, 27, 1, 3, 5, HARVEST_PAL.gun);
  oRect(ctx, 25, 0, 4, 3, HARVEST_PAL.yellow);
  ctx.fillStyle = lampDim ? HARVEST_PAL.burntOrange : HARVEST_PAL.weldFlash;
  ctx.fillRect(25, 2, 3, 1);

  return c;
}

// ==================== FLOOR, WALLS, RAFTERS, BANNER & JUMPER CABLES ====================

function bakeHarvestFloorAndWalls(
  viewW: number,
  viewH: number,
  roomArena: ArenaRect,
  items: readonly HubInteractableInstance[]
): {
  canvas: HTMLCanvasElement;
  hoistAnchor: { x: number; y: number };
  hoistFloorCenter: { x: number; y: number };
  doorCenter: { x: number; y: number };
  drips: HarvestDripSpot[];
} {
  const cw = Math.max(64, Math.round(viewW / PX));
  const ch = Math.max(64, Math.round(viewH / PX));
  const [canvas, ctx] = makeCanvas(cw, ch);
  const rng = new HarvestRng(42077);

  const ax = Math.round(roomArena.x / PX);
  const ay = Math.round(roomArena.y / PX);
  const aw = Math.round(roomArena.w / PX);
  const ah = Math.round(roomArena.h / PX);
  const cx = Math.round(ax + aw / 2);

  // 1. Exterior dark void surround
  ctx.fillStyle = HARVEST_PAL.void;
  ctx.fillRect(0, 0, cw, ch);

  // 2. Grimy gunmetal floor plating (16x16 tiles, oily & patched)
  for (let ty = ay; ty < ay + ah; ty += TILE) {
    for (let tx = ax; tx < ax + aw; tx += TILE) {
      const tw = Math.min(TILE, ax + aw - tx);
      const th = Math.min(TILE, ay + ah - ty);
      const r = rng.next();
      const base =
        r < 0.25
          ? HARVEST_PAL.floorWarm
          : r < 0.65
          ? HARVEST_PAL.floorBase
          : HARVEST_PAL.floorPlate;
      ctx.fillStyle = base;
      ctx.fillRect(tx, ty, tw, th);
      // Heavy recessed plate seams
      ctx.fillStyle = HARVEST_PAL.floorSeam;
      ctx.fillRect(tx, ty, tw, 1);
      ctx.fillRect(tx, ty, 1, th);
      // Corner rivets & occasional welded scrap patch
      if (tw >= 8 && th >= 8) {
        ctx.fillStyle = HARVEST_PAL.gunDark;
        ctx.fillRect(tx + 2, ty + 2, 1, 1);
        ctx.fillRect(tx + tw - 3, ty + 2, 1, 1);
        ctx.fillRect(tx + 2, ty + th - 3, 1, 1);
        ctx.fillRect(tx + tw - 3, ty + th - 3, 1, 1);
        if (rng.next() < 0.22) {
          ctx.fillStyle = HARVEST_PAL.grime;
          ctx.fillRect(tx + 4, ty + 4, tw - 8, 2);
          ctx.fillStyle = HARVEST_PAL.rustDeep;
          ctx.fillRect(tx + 5, ty + 6, 3, 1);
        }
      }
    }
  }

  // 3. Outer thick gunmetal bulkhead walls & dead ceiling rafters
  const wt = 10;
  // North (back) tall bay wall
  oRect(ctx, ax - wt, ay - 22, aw + wt * 2, 22, HARVEST_PAL.gunDark);
  // Exposed steel hull ribs along back wall
  for (let rx = ax + 8; rx < ax + aw - 8; rx += 18) {
    ctx.fillStyle = HARVEST_PAL.gun;
    ctx.fillRect(rx, ay - 21, 3, 20);
    ctx.fillStyle = HARVEST_PAL.gunLight;
    ctx.fillRect(rx, ay - 21, 1, 20);
  }
  // Rafter horizontal cross-beam across top of back wall
  ctx.fillStyle = HARVEST_PAL.outline;
  ctx.fillRect(ax - wt, ay - 20, aw + wt * 2, 5);
  ctx.fillStyle = HARVEST_PAL.gun;
  ctx.fillRect(ax - wt, ay - 19, aw + wt * 2, 3);
  ctx.fillStyle = HARVEST_PAL.gunLight;
  ctx.fillRect(ax - wt, ay - 19, aw + wt * 2, 1);
  // Underside grime shadow strip on floor below back wall
  ditherRect(ctx, ax, ay, aw, 7, HARVEST_PAL.outline, 7);

  // Side & south walls
  oRect(ctx, ax - wt, ay, wt, ah, HARVEST_PAL.gunDark);
  oRect(ctx, ax + aw, ay, wt, ah, HARVEST_PAL.gunDark);
  oRect(ctx, ax - wt, ay + ah, aw + wt * 2, wt, HARVEST_PAL.gunDark);
  // Burnt-orange salvage trim band along outer walls
  ctx.fillStyle = HARVEST_PAL.rustDark;
  ctx.fillRect(ax - 2, ay, 2, ah);
  ctx.fillRect(ax + aw, ay, 2, ah);
  ctx.fillRect(ax, ay + ah, aw, 2);

  // 4. BACK WALL (north-west bay): Harvest faction banner hung from the rafters, clear of the north doorway & sign
  const bx = Math.round(ax + Math.max(8, Math.min(26, (cx - 40 - ax - 28) * 0.5 + 6)));
  const by = ay - 18;
  // Iron crossbar & rivets
  oRect(ctx, bx - 2, by, 32, 2, HARVEST_PAL.gunTrim);
  // Tattered burnt-orange pennant
  oRect(ctx, bx, by + 2, 28, 13, HARVEST_PAL.burntOrange);
  ctx.fillStyle = HARVEST_PAL.harvestOrange;
  ctx.fillRect(bx + 1, by + 3, 26, 9);
  // Tattered bottom notches
  ctx.fillStyle = HARVEST_PAL.gunDark;
  ctx.fillRect(bx + 5, by + 13, 3, 2);
  ctx.fillRect(bx + 13, by + 14, 2, 1);
  ctx.fillRect(bx + 20, by + 13, 3, 2);
  // Hazard stripe edge trims
  drawHazardBar(ctx, bx + 1, by + 2, 3, 11, false);
  drawHazardBar(ctx, bx + 24, by + 2, 3, 11, false);
  // Bold black industrial anvil/gear claw emblem in center
  ctx.fillStyle = HARVEST_PAL.outline;
  ctx.fillRect(bx + 10, by + 5, 8, 2);
  ctx.fillRect(bx + 11, by + 7, 6, 3);
  ctx.fillRect(bx + 9, by + 10, 10, 2);
  ctx.fillStyle = HARVEST_PAL.yellow;
  ctx.fillRect(bx + 13, by + 6, 2, 2);

  // 5. ONE WALL (north-east exposed hull ribs): thick jumper cables clamped stealing power, clear of the doorway & sign
  const jx = Math.min(ax + aw - 26, Math.round(cx + Math.max(40, (ax + aw - cx) * 0.42)));
  oRect(ctx, jx, ay - 17, 18, 15, HARVEST_PAL.panelBg);
  // Exposed glowing copper busbar & steel hull ribs
  ctx.fillStyle = HARVEST_PAL.copperMain;
  ctx.fillRect(jx + 2, ay - 15, 3, 11);
  ctx.fillRect(jx + 13, ay - 15, 3, 11);
  // Heavy yellow/orange alligator clamps biting onto the busbars
  oRect(ctx, jx + 1, ay - 11, 5, 4, HARVEST_PAL.yellow);
  oRect(ctx, jx + 12, ay - 10, 5, 4, HARVEST_PAL.harvestOrange);
  // Thick stolen-power jumper cables draping down onto floor
  drawPixelLine(ctx, jx + 3, ay - 7, jx + 8, ay + 4, 1, 1);
  ctx.fillStyle = HARVEST_PAL.outline;
  ctx.fillRect(jx + 2, ay - 7, 3, 9);
  ctx.fillStyle = HARVEST_PAL.yellow;
  ctx.fillRect(jx + 3, ay - 7, 1, 9);
  ctx.fillStyle = HARVEST_PAL.outline;
  ctx.fillRect(jx + 13, ay - 6, 3, 8);
  ctx.fillStyle = HARVEST_PAL.burntOrange;
  ctx.fillRect(jx + 14, ay - 6, 1, 8);

  // 6. Scorch marks, oil puddles & hazard-striped hoist work zone (SOUTH focal point)
  const hoistFloorX = cx;
  const hoistFloorY = ay + ah - 28;
  // Hazard stripe frame around the south-center turret drop zone
  drawHazardBar(ctx, hoistFloorX - 24, hoistFloorY - 12, 48, 3, true);
  drawHazardBar(ctx, hoistFloorX - 24, hoistFloorY + 11, 48, 3, true);
  // Dark scorched welding steel plate under the hoist
  oRect(ctx, hoistFloorX - 18, hoistFloorY - 9, 36, 20, HARVEST_PAL.gunDark);
  ditherEllipse(ctx, hoistFloorX, hoistFloorY + 1, 14, 7, HARVEST_PAL.soot, 12);
  ditherEllipse(ctx, hoistFloorX - 2, hoistFloorY, 7, 4, HARVEST_PAL.rustDeep, 6);

  // Scattered floor scorch marks & grime puddles (kept clear of center walk lane)
  ditherEllipse(ctx, ax + 34, ay + 36, 12, 7, HARVEST_PAL.soot, 8);
  ditherEllipse(ctx, ax + aw - 36, ay + 44, 12, 7, HARVEST_PAL.soot, 7);
  ditherEllipse(ctx, ax + 24, ay + ah - 22, 8, 5, HARVEST_PAL.coolantDark, 6);

  // 7. Tangled power cables near left/right walls (hugging clutter, never blocking center)
  drawHeavyCableSegment(ctx, ax + 18, ay + 24, ax + 18, ay + ah - 24, false);
  drawHeavyCableSegment(ctx, ax + 18, ay + 52, ax + 36, ay + 52, false);
  drawHeavyCableSegment(ctx, ax + aw - 22, ay + 30, ax + aw - 22, ay + ah - 28, false);
  drawHeavyCableSegment(ctx, jx + 4, ay + 2, jx + 4, ay + 16, true);
  drawHeavyCableSegment(ctx, jx + 4, ay + 16, ax + aw - 22, ay + 16, true);

  // 8. Heavy copper leads & hazard threshold at the NORTH doorway running south to the hoist
  const exitDoor = items.find((i) => i.id === 'door_harvest_exit');
  const dx = exitDoor ? Math.round(exitDoor.cx / PX) : cx;
  const dy = exitDoor ? Math.round((exitDoor.rect.y + exitDoor.rect.h) / PX) : ay + 8;

  // Hazard-striped threshold plate inside the north (top) door
  drawHazardBar(ctx, dx - 22, dy + 1, 44, 5, true);
  // Two heavy parallel copper floor rails leading straight south to the hoist work pad
  drawHeavyCableSegment(ctx, dx - 8, dy + 7, dx - 8, hoistFloorY - 14, true);
  drawHeavyCableSegment(ctx, dx + 8, dy + 7, dx + 8, hoistFloorY - 14, true);
  // Steel cable tie clamps across the heavy leads
  for (let sy = dy + 16; sy < hoistFloorY - 18; sy += 18) {
    oRect(ctx, dx - 11, sy, 22, 3, HARVEST_PAL.gun);
    ctx.fillStyle = HARVEST_PAL.yellow;
    ctx.fillRect(dx - 10, sy + 1, 2, 1);
    ctx.fillRect(dx + 8, sy + 1, 2, 1);
  }

  // 9. Overhead steel rafter pipe drips targeting the 4 corner drums
  const drips: HarvestDripSpot[] = [
    { x: (ax + 11) * PX, y: (ay + 9) * PX, topY: (ay - 14) * PX, phaseOffset: 0.0 },
    { x: (ax + aw - 11) * PX, y: (ay + 9) * PX, topY: (ay - 14) * PX, phaseOffset: 1.4 },
    { x: (ax + 11) * PX, y: (ay + ah - 11) * PX, topY: (ay + ah - 32) * PX, phaseOffset: 0.7 },
    { x: (ax + aw - 11) * PX, y: (ay + ah - 11) * PX, topY: (ay + ah - 32) * PX, phaseOffset: 2.2 },
  ];

  return {
    canvas,
    hoistAnchor: { x: hoistFloorX * PX, y: (hoistFloorY - 40) * PX },
    hoistFloorCenter: { x: hoistFloorX * PX, y: hoistFloorY * PX },
    doorCenter: { x: dx * PX, y: dy * PX },
    drips,
  };
}

// ==================== ENVIRONMENT BUILDER & CACHE ====================

let cachedHarvestEnv: HarvestEnvironmentData | null = null;
let cachedTurretSprite: HTMLCanvasElement | null = null;
let cachedBenchSpriteOn: HTMLCanvasElement | null = null;
let cachedBenchSpriteDim: HTMLCanvasElement | null = null;

function buildKey(viewW: number, viewH: number, roomArena: ArenaRect): string {
  return `harvest_v2|${Math.round(viewW)}x${Math.round(viewH)}:${Math.round(roomArena.x)},${Math.round(roomArena.y)},${Math.round(roomArena.w)},${Math.round(roomArena.h)}`;
}

export function ensureHarvestEnvironment(
  viewW: number,
  viewH: number,
  roomArena: ArenaRect,
  items: readonly HubInteractableInstance[]
): HarvestEnvironmentData {
  const key = buildKey(viewW, viewH, roomArena);
  if (cachedHarvestEnv && cachedHarvestEnv.key === key) {
    return cachedHarvestEnv;
  }

  const { canvas: floorAndWalls, hoistAnchor, hoistFloorCenter, doorCenter, drips } =
    bakeHarvestFloorAndWalls(viewW, viewH, roomArena, items);

  const ax = Math.round(roomArena.x);
  const ay = Math.round(roomArena.y);
  const aw = Math.round(roomArena.w);
  const ah = Math.round(roomArena.h);

  const props: HarvestProp[] = [];
  const colliders: HubRect[] = [];
  let claimSlab: HarvestProp | null = null;
  let crateGlowPos: { x: number; y: number } | null = null;

  const addProp = (
    id: string,
    kind: HarvestPropKind,
    x: number,
    y: number,
    sprite: HTMLCanvasElement,
    solid: boolean,
    phaseOffset = 0,
    glow = false
  ): HarvestProp => {
    const sx = snapPx(x);
    const sy = snapPx(y);
    const w = sprite.width * PX;
    const h = sprite.height * PX;
    const collider = solid
      ? { x: sx + 4, y: sy + Math.round(h * 0.4), w: w - 8, h: Math.round(h * 0.56) }
      : undefined;
    if (collider) colliders.push(collider);
    const p: HarvestProp = {
      id,
      kind,
      x: sx,
      y: sy,
      w,
      h,
      sortY: sy + h,
      sprite,
      collider,
      phaseOffset,
      glow,
    };
    props.push(p);
    return p;
  };

  // 4 Corner coolant drums
  addProp('drum_nw', 'coolant_drum', ax + 8, ay + 6, bakeCoolantDrum(true), true, 0.0);
  addProp('drum_ne', 'coolant_drum', ax + aw - 36, ay + 6, bakeCoolantDrum(false), true, 1.3);
  addProp('drum_sw', 'coolant_drum', ax + 8, ay + ah - 36, bakeCoolantDrum(false), true, 0.6);
  addProp('drum_se', 'coolant_drum', ax + aw - 36, ay + ah - 36, bakeCoolantDrum(true), true, 2.0);

  // Back-left (NW): salvage crates stacked high, glowing unstably (shifted down to show moved north banner)
  const crates = addProp('crates_nw', 'crates_nw', ax + 40, ay + 4, bakeSalvageCratesNW(), true, 0.2, true);
  crateGlowPos = { x: crates.x + 28 * PX, y: crates.y + 11 * PX };

  // Left wall (west): triple-gauge copper, power cells, braided conduit coils, dead-drone plating
  addProp('copper_stack', 'copper_stack', ax + 6, ay + 56, bakeCopperStack(), true, 0.4);
  addProp('power_cells', 'power_cells', ax + 8, ay + 92, bakePowerCells(), true, 1.0, true);
  addProp('conduit_coils', 'conduit_coils', ax + 8, ay + 128, bakeConduitCoils(), true, 1.7);
  addProp('drone_plating', 'drone_plating', ax + 6, ay + ah - 76, bakeDronePlating(), true, 2.3);

  // Right wall (east): weapon racks holding all 6 Harvest weapon families
  addProp('weapon_rack_upper', 'weapon_rack_upper', ax + aw - 48, ay + 36, bakeWeaponRackUpper(), true, 0.5, true);
  addProp('weapon_rack_lower', 'weapon_rack_lower', ax + aw - 48, ay + 106, bakeWeaponRackLower(), true, 1.2, true);

  // Front left (SW, clear of south hoist pad & center walk path): empty cobbled-together exo-suit on stand
  addProp('exosuit_stand', 'exosuit_stand', ax + 46, ay + ah - 76, bakeExosuitStand(), true, 0.8);

  // Front right (SE, beside the scarred workbench): SEPARATE chalked claim tally slab (NO interaction yet!)
  const bench = items.find((i) => i.id === 'harvest_bench');
  const hoistPadRightX = hoistFloorCenter.x + 24 * PX;
  const sideBySideSlabX = bench ? bench.rect.x - 62 : ax + aw - 166;
  const canFitBesideBench = sideBySideSlabX >= hoistPadRightX + 4;
  const slabX = canFitBesideBench
    ? sideBySideSlabX
    : Math.max(hoistPadRightX + 6, bench ? bench.rect.x : ax + aw - 104);
  const slabY = canFitBesideBench
    ? (bench ? bench.rect.y - 4 : ay + ah - 78)
    : Math.max(ay + 96, bench ? bench.rect.y - 56 : ay + ah - 130);
  claimSlab = addProp(
    'harvest_claim_slab',
    'claim_tally_slab',
    slabX,
    slabY,
    bakeClaimTallySlab(),
    true,
    0.0
  );

  const benchLampPos = bench ? { x: bench.rect.x + bench.rect.w - 10, y: bench.rect.y + 4 } : null;

  // Note: add collider for hoist floor zone? No — player can walk freely near the center!
  cachedHarvestEnv = {
    key,
    floorAndWalls,
    roomArena,
    props,
    claimSlab,
    colliders,
    hoistAnchor,
    hoistFloorCenter,
    doorCenter,
    drips,
    crateGlowPos,
    benchLampPos,
  };
  return cachedHarvestEnv;
}

// ==================== RUNTIME RENDERERS ====================

export function renderHarvestEnvironmentBase(
  ctx: CanvasRenderingContext2D,
  env: HarvestEnvironmentData,
  time: number,
  reducedMotion = false
): void {
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(
    env.floorAndWalls,
    0,
    0,
    env.floorAndWalls.width * PX,
    env.floorAndWalls.height * PX
  );

  // Subtle unsteady plasma glow on the floor next to the back-left salvage crates
  if (env.crateGlowPos) {
    const flick = reducedMotion ? 0 : Math.floor(time * 3) % 3;
    ctx.fillStyle = flick === 2 ? HARVEST_PAL.plasmaAmber : HARVEST_PAL.harvestOrange;
    ctx.globalAlpha = flick === 2 ? 0.24 : flick === 1 ? 0.16 : 0.11;
    ctx.fillRect(env.crateGlowPos.x - 16, env.crateGlowPos.y + 10, 32, 16);
    ctx.globalAlpha = 1;
  }

  // Intermittent small welding flash pool right beneath the hoist turret (no screen-wide strobe)
  const weldCycle = reducedMotion ? 9 : time % 3.6;
  if (weldCycle < 0.14 || (weldCycle > 0.2 && weldCycle < 0.28)) {
    const hx = env.hoistFloorCenter.x;
    const hy = env.hoistFloorCenter.y;
    ctx.globalAlpha = 0.28;
    ctx.fillStyle = HARVEST_PAL.weldFlash;
    ctx.fillRect(hx - 14, hy - 8, 28, 16);
    ctx.globalAlpha = 0.45;
    ctx.fillStyle = HARVEST_PAL.weldCore;
    ctx.fillRect(hx - 6, hy - 4, 12, 8);
    ctx.globalAlpha = 1;
  }

  ctx.restore();
}

export function drawHarvestClaimSlab(
  ctx: CanvasRenderingContext2D,
  prop: HarvestProp
): void {
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(prop.sprite, prop.x, prop.y, prop.w, prop.h);
  ctx.restore();
}

export function drawHarvestProp(
  ctx: CanvasRenderingContext2D,
  prop: HarvestProp,
  time: number,
  reducedMotion = false
): void {
  if (prop.kind === 'claim_tally_slab') {
    drawHarvestClaimSlab(ctx, prop);
    return;
  }

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(prop.sprite, prop.x, prop.y, prop.w, prop.h);

  // Faint crate flicker on back-left humming salvage crates
  if (prop.kind === 'crates_nw') {
    const step = reducedMotion ? 0 : Math.floor(time * 3 + prop.phaseOffset) % 3;
    ctx.fillStyle = step === 2 ? HARVEST_PAL.weldFlash : HARVEST_PAL.plasmaAmber;
    ctx.fillRect(prop.x + 25 * PX, prop.y + 10 * PX, 4 * PX, PX);
    ctx.fillStyle = step === 1 ? HARVEST_PAL.weldCore : HARVEST_PAL.harvestOrange;
    ctx.fillRect(prop.x + 13 * PX, prop.y + 21 * PX, 2 * PX, PX);
  }

  // Power cell charge pips blinking slowly
  if (prop.kind === 'power_cells') {
    const blink = reducedMotion ? 1 : Math.floor(time * 2 + prop.phaseOffset) % 3;
    ctx.fillStyle = blink === 0 ? HARVEST_PAL.weldFlash : HARVEST_PAL.burntOrange;
    ctx.fillRect(prop.x + 4 * PX, prop.y + 9 * PX, 2 * PX, PX);
    ctx.fillStyle = blink === 1 ? HARVEST_PAL.plasmaAmber : HARVEST_PAL.rustDeep;
    ctx.fillRect(prop.x + 9 * PX, prop.y + 9 * PX, 2 * PX, PX);
    ctx.fillStyle = blink === 2 ? HARVEST_PAL.weldFlash : HARVEST_PAL.ochreDark;
    ctx.fillRect(prop.x + 14 * PX, prop.y + 9 * PX, 2 * PX, PX);
  }

  // Crude blinking charge lights on weapon racks (Det-Charges, Thumper Pylons, Arc-Breaker)
  if (prop.kind === 'weapon_rack_upper') {
    const arcStep = reducedMotion ? 0 : Math.floor(time * 3) % 2;
    ctx.fillStyle = arcStep === 0 ? HARVEST_PAL.weldCore : HARVEST_PAL.plasmaAmber;
    ctx.fillRect(prop.x + 17 * PX, prop.y + 25 * PX, PX, PX);
  }
  if (prop.kind === 'weapon_rack_lower') {
    const ledA = reducedMotion ? 0 : Math.floor(time * 2.5) % 2;
    const ledB = reducedMotion ? 1 : Math.floor(time * 2.5 + 1) % 2;
    // Det-charge LEDs
    ctx.fillStyle = ledA === 0 ? HARVEST_PAL.plasmaRedBright : HARVEST_PAL.rustDeep;
    ctx.fillRect(prop.x + 7 * PX, prop.y + 15 * PX, PX, PX);
    ctx.fillStyle = ledB === 0 ? HARVEST_PAL.plasmaAmber : HARVEST_PAL.rustDeep;
    ctx.fillRect(prop.x + 14 * PX, prop.y + 15 * PX, PX, PX);
    // Thumper pylon charge lights
    ctx.fillStyle = ledB === 0 ? HARVEST_PAL.weldFlash : HARVEST_PAL.ochreDark;
    ctx.fillRect(prop.x + 7 * PX, prop.y + 27 * PX, PX, PX);
    ctx.fillStyle = ledA === 0 ? HARVEST_PAL.yellow : HARVEST_PAL.ochreDark;
    ctx.fillRect(prop.x + 14 * PX, prop.y + 27 * PX, PX, PX);
  }

  ctx.restore();
}

export function drawHarvestBench(
  ctx: CanvasRenderingContext2D,
  item: HubInteractableInstance,
  isActive: boolean,
  time: number,
  drawActiveOutline: (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    color: string,
    rimColor: string
  ) => void,
  reducedMotion = false
): void {
  if (!cachedBenchSpriteOn) cachedBenchSpriteOn = bakeHarvestBenchSprite(false);
  if (!cachedBenchSpriteDim) cachedBenchSpriteDim = bakeHarvestBenchSprite(true);

  const lampDim = !reducedMotion && Math.floor(time * 2.2) % 5 === 0;
  const sprite = lampDim ? cachedBenchSpriteDim : cachedBenchSpriteOn;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sprite, item.rect.x - 2, item.rect.y - 2, sprite.width * PX, sprite.height * PX);
  if (isActive) {
    drawActiveOutline(
      ctx,
      item.rect.x - 3,
      item.rect.y - 3,
      item.rect.w + 6,
      item.rect.h + 6,
      item.color,
      HARVEST_PAL.yellow
    );
  }
  ctx.restore();
}

/**
 * Renders overhead animations over the room:
 * - Slow-swaying chain hoist & half-stripped turret in center back
 * - Intermittent dripping welding sparks falling from turret to scorch plate
 * - Coolant drips falling into the 4 corner drums
 */
export function drawHarvestAtmosphere(
  ctx: CanvasRenderingContext2D,
  env: HarvestEnvironmentData,
  time: number,
  reducedMotion = false
): void {
  if (!cachedTurretSprite) cachedTurretSprite = bakeHalfStrippedTurret();

  ctx.save();
  ctx.imageSmoothingEnabled = false;

  // 1. Overhead steel gantry beam & slow stepped sway for the south chain hoist (-1 | 0 | 1 art px)
  const swayArt = reducedMotion ? 0 : Math.round(Math.sin(time * 1.4));
  const swayPx = swayArt * PX;
  const chainX = env.hoistAnchor.x;
  const chainTopY = env.hoistAnchor.y;
  const turretW = cachedTurretSprite.width * PX;
  const turretH = cachedTurretSprite.height * PX;
  const turretX = Math.round(chainX + swayPx - turretW / 2);
  const turretY = Math.round(chainTopY + 20 * PX);

  // Slim overhead steel gantry rail spanning east-west across the south hoist bay
  const beamX = Math.round(env.roomArena.x - 10);
  const beamW = Math.round(env.roomArena.w + 20);
  ctx.fillStyle = HARVEST_PAL.outline;
  ctx.fillRect(beamX, chainTopY - PX, beamW, 5 * PX);
  ctx.fillStyle = HARVEST_PAL.gunDark;
  ctx.fillRect(beamX, chainTopY, beamW, 3 * PX);
  ctx.fillStyle = HARVEST_PAL.gunLight;
  ctx.fillRect(beamX, chainTopY, beamW, PX);
  // Trolley carriage locked to the hoist chain
  ctx.fillStyle = HARVEST_PAL.outline;
  ctx.fillRect(chainX - 5 * PX, chainTopY - 2 * PX, 10 * PX, 6 * PX);
  ctx.fillStyle = HARVEST_PAL.yellow;
  ctx.fillRect(chainX - 4 * PX, chainTopY - PX, 8 * PX, 4 * PX);
  ctx.fillStyle = HARVEST_PAL.gunDark;
  ctx.fillRect(chainX - 2 * PX, chainTopY, 4 * PX, 2 * PX);

  // Heavy steel chain links hanging from the overhead gantry trolley
  const links = 10;
  for (let i = 0; i < links; i++) {
    const frac = i / links;
    const lx = Math.round(chainX + swayPx * frac - PX);
    const ly = Math.round(chainTopY + 3 * PX + i * 2 * PX);
    ctx.fillStyle = HARVEST_PAL.outline;
    ctx.fillRect(lx - 1, ly, 4 * PX - 2, 2 * PX);
    ctx.fillStyle = i % 2 === 0 ? HARVEST_PAL.gunLight : HARVEST_PAL.gunTrim;
    ctx.fillRect(lx, ly, 2 * PX, 2 * PX - 1);
  }

  // Half-stripped turret suspended at the end of the chain (upright top-down)
  ctx.drawImage(cachedTurretSprite, turretX, turretY, turretW, turretH);

  // 2. Intermittent welding sparks dripping from the turret down to the floor scorch plate
  if (!reducedMotion) {
    const sparkCycle = time % 3.6;
    const activeWeld = sparkCycle < 0.85;
    if (activeWeld) {
      const originX = chainX + swayPx + 6 * PX;
      const originY = turretY + 14 * PX;
      const floorY = env.hoistFloorCenter.y;
      const spanY = Math.max(8, floorY - originY);
      const count = 4;
      for (let i = 0; i < count; i++) {
        const p = (sparkCycle * 2.1 + i * 0.27) % 1;
        const sx = Math.round(originX + (i % 2 === 0 ? -1 : 1) * (p * 12) + ((i - 1.5) * 4));
        const sy = Math.round(originY + p * p * spanY);
        ctx.fillStyle = p < 0.4 ? HARVEST_PAL.weldCore : p < 0.75 ? HARVEST_PAL.weldFlash : HARVEST_PAL.harvestOrange;
        ctx.fillRect(sx, sy, PX, PX);
      }
      // Hot spark tip right at the torn coil seam
      ctx.fillStyle = HARVEST_PAL.weldCore;
      ctx.fillRect(originX - 2, originY - 2, 2 * PX, 2 * PX);
    }

    // 3. Coolant drips falling into the 4 corner drums
    for (const drip of env.drips) {
      const dPhase = (time * 0.55 + drip.phaseOffset) % 1;
      if (dPhase < 0.6) {
        const frac = dPhase / 0.6;
        const dy = Math.round(drip.topY + frac * frac * (drip.y - drip.topY));
        ctx.fillStyle = HARVEST_PAL.coolantBright;
        ctx.fillRect(drip.x, dy, PX, PX * 2);
      } else if (dPhase < 0.72) {
        // Tiny 1-frame ripple inside drum rim
        ctx.fillStyle = HARVEST_PAL.coolantBright;
        ctx.fillRect(drip.x - 2 * PX, drip.y, PX, PX);
        ctx.fillRect(drip.x + 2 * PX, drip.y, PX, PX);
      }
    }
  }

  ctx.restore();
}
