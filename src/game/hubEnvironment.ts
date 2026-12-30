/**
 * Blind Spot Hub environment dressing (VISUALS ONLY).
 *
 * Strictly enforces:
 * - Single art-pixel grid matching ARENA_ART_PIXEL_SIZE = 2 (1 tile = 16 art px = 32 CSS px).
 * - 1px dark outline (#0B1020) on props/structures.
 * - Zero gradients, zero blur, zero soft glow, zero anti-aliasing.
 * - 2-frame stepped animation only for live accents.
 * - Zero red (#FF3B5C or any red) anywhere in the hub.
 * - Static layers baked ONCE to offscreen canvases and rebaked only on resize/bounds change.
 * - Zero per-frame allocations during rendering.
 */

import { ARENA_ART_PIXEL_SIZE } from './arenaRenderer';
import type { ArenaRect } from './engineTypesFallback';
import { getFactionDef } from './factions';
import { drawPixelLine, drawPixelQuadCurve } from './fxSprites';
import type { HubInteractableInstance, HubRect } from './hubObjects';
import { getFactionTheme } from './theme';

const PX = ARENA_ART_PIXEL_SIZE; // 2 CSS px per 1 art px
const TILE = 16; // 16 art px = 32 CSS px
const HUB_PLAYER_CLEARANCE_RADIUS = 16;

// ==================== PALETTE ====================
// Existing game colors (zero invented faction colors, zero red)
const C = {
  // Structural / dark steel-blue
  void: '#05080f',
  panelBg: '#060a12',
  outline: '#0B1020',
  navy: '#1C2740',
  steelMid: '#2F4560',
  // Gunmetal greys (wardens theme)
  gunDark: '#1E2228',
  gun: '#2C313A',
  gunLight: '#4B5360',
  gunTrim: '#78808C',
  gunBright: '#C7CCD4',
  // Brass / ivory (vanguard theme)
  brassDark: '#8A6A28',
  brass: '#C9A24A',
  brassLight: '#ECC978',
  ivory: '#ECE6D4',
  ivoryShade: '#B8B19B',
  // Hazard yellow / orange (wardens theme)
  ochreDark: '#7C5A14',
  yellow: '#E6B82E',
  rustDark: '#8F471C',
  orange: '#D96828',
  // Menders teal (existing vanguard faction/theme)
  menderDim: '#1A8A96',
  mender: getFactionDef('vanguard').color, // #2dd4bf
  menderCyan: getFactionTheme('vanguard').primary, // #3FE0E0
  menderIce: '#C0FBFF',
  medMint: getFactionTheme('vanguard').totemRing, // #5BD6A0
  // Harvest accent (existing wardens faction/theme)
  harvestDoor: getFactionDef('wardens').color, // #ea732e
  // Chorus-Bound violet/magenta/silver (existing brokers faction/theme — no red/pink)
  chorusDeep: '#231738',
  chorusMid: '#3C2961',
  chorusDark: '#4A237A',
  chorusIndigo: '#7C5CFF',
  chorusViolet: getFactionDef('brokers').accentSecondary, // #a855f7
  chorusLilac: getFactionTheme('brokers').secondary, // #9E82FF
  chorusMagenta: getFactionTheme('brokers').primary, // #D43FD0
  chorusSilver: getFactionTheme('brokers').tertiary, // #CFD3E2

  // --- 6 NEW HUB HEX VALUES (none red) ---
  copper: '#A86438', // 1. Salvaged copper secondary cables & pipes
  warmSteel: '#232A38', // 2. Slightly warmer lived-in floor plate
  grime: '#3A3532', // 3. Welded repair sheets, scorch rings, oil/soot
  olive: '#4E5D52', // 4. Weathered olive fabric (blankets, curtains, tarps)
  slateTeal: '#3A5463', // 5. Water purifier, med cabinet, utility metal
  timber: '#6B5842', // 6. Salvaged wood (mess tables, benches, crate slats, altar)
  // --- 4 VALUE-HIERARCHY HEX VALUES (none red) ---
  floorSeam: '#131A29', // Subtle low-contrast floor seam / recess
  floorPlate: '#1F283C', // Quiet mid-step interior floor plate
  padPlate: '#2B3B58', // Lighter clean steel pad beneath interactables
  timberDim: '#524333', // Dimmed salvaged wood for background furniture/crates
} as const;

// Dedicated muted, aged cable palette (solid colors only, zero red, never reuses UI brass #C9A24A)
const CABLE = {
  outline: '#0B1020', // 1px dark outline
  // Tarnished bronze body (desaturated, sits close to cool blue-steel floor)
  bronzeDeep: '#3E3524', // Under-floor grate shadow tone
  bronzeShade: '#5C4F34', // Shade & muted hardware rivets
  bronzeMain: '#7A6A45', // Primary tarnished bronze body
  bronzeHi: '#9A8658', // Sparse single-pixel highlight (<= 1 in ~6, never continuous edge)
  // Oxidized orange-brown copper body (not red)
  copperDeep: '#422B1D', // Under-floor grate shadow tone
  copperShade: '#62402A', // Shade & recessed socket pins
  copperMain: '#8A5A3C', // Primary oxidized copper body
  copperHi: '#A87450', // Sparse single-pixel highlight (<= 1 in ~6, never continuous edge)
  // Aged weathering accents
  patina: '#4E6B5E', // Faded green-teal verdigris (1-2px on select clamps & bends)
  grimeDark: '#262321', // Deep oil/dirt specks along cables, clamps & plate dives
  // Subtle pale-warm pulse (the single bright element)
  pulse: '#E6D7A8', // Open-floor pale warm pulse head
  pulseTail: '#9A8658', // 1px warm trailing step
  pulseGrate: '#7A6A45', // Dimmed solid tick glimpsed under grates
} as const;

// ==================== TYPES ====================
export interface HubPropAnim {
  kind:
    | 'lamp_steady'
    | 'lamp_flicker'
    | 'crystal'
    | 'server_rack'
    | 'data_spire'
    | 'med_monitor'
    | 'steam'
    | 'altar_incense';
  /** Offsets in art px relative to prop sprite top-left. */
  ox: number;
  oy: number;
  color: string;
  altColor?: string;
}

export interface HubSceneryProp {
  id: string;
  /** World top-left CSS coordinates (snapped to PX). */
  x: number;
  y: number;
  /** World dimensions CSS px. */
  w: number;
  h: number;
  /** Foot baseline Y for Y-sorting with player & interactables. */
  sortY: number;
  /** Pre-baked offscreen sprite at 1:1 art-px resolution. */
  sprite: HTMLCanvasElement;
  /** Optional solid rectangular collider in world CSS coords. */
  collider?: HubRect;
  /** Optional 2-frame stepped animated details drawn on top of the sprite. */
  anims?: HubPropAnim[];
  /** True for floor-flush/short overlays that must render beneath entities. */
  underEntities?: boolean;
}

type CablePointVis = 'open' | 'grate' | 'plate';

interface HubCablePath {
  /** Sampled world-space art-snapped points flowing FROM doorway TOWARD portal. */
  pts: Array<{ x: number; y: number; vis: CablePointVis }>;
  color: string;
  dimColor: string;
  phaseOffset: number;
  period: number;
}

export interface HubEnvironmentData {
  key: string;
  floorAndWalls: HTMLCanvasElement;
  decalsAndCables: HTMLCanvasElement;
  /** Offset of decalsAndCables canvas in CSS px (arena.x, arena.y). */
  decalOffsetX: number;
  decalOffsetY: number;
  props: HubSceneryProp[];
  colliders: HubRect[];
  cables: HubCablePath[];
  /** Animated wall-attached accents (hanging crystals, door wall filaments). */
  wallAnims: Array<{
    x: number; // world CSS px
    y: number;
    w: number;
    h: number;
    color: string;
    altColor: string;
    rate: number;
    phase: number;
  }>;
}

// ==================== DETERMINISTIC PRNG ====================
class HubRng {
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

// ==================== PIXEL HELPERS ====================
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
  outline: string = C.outline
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

/** 2x2 Bayer-style checkerboard pixel dither fill (no gradients, no soft alpha). */
function ditherRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  density: 1 | 2 | 3 = 1
): void {
  ctx.fillStyle = color;
  const x0 = Math.round(x);
  const y0 = Math.round(y);
  const x1 = x0 + Math.round(w);
  const y1 = y0 + Math.round(h);
  for (let py = y0; py < y1; py++) {
    for (let px = x0; px < x1; px++) {
      const m = (px & 1) + ((py & 1) << 1);
      if (density === 1 && m === 0) ctx.fillRect(px, py, 1, 1);
      else if (density === 2 && ((px + py) & 1) === 0) ctx.fillRect(px, py, 1, 1);
      else if (density === 3 && m !== 3) ctx.fillRect(px, py, 1, 1);
    }
  }
}

/** Crisp jagged dithered patch (for flat amber light pools, cold patches, oil stains, scuffs). */
function ditherEllipse(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  color: string,
  density: 1 | 2 | 3 = 2
): void {
  ctx.fillStyle = color;
  const minX = Math.floor(cx - rx);
  const maxX = Math.ceil(cx + rx);
  const minY = Math.floor(cy - ry);
  const maxY = Math.ceil(cy + ry);
  for (let py = minY; py <= maxY; py++) {
    for (let px = minX; px <= maxX; px++) {
      const nx = (px - cx) / Math.max(1, rx);
      const ny = (py - cy) / Math.max(1, ry);
      if (nx * nx + ny * ny > 1) continue;
      const m = (px & 1) + ((py & 1) << 1);
      if (density === 1 && m === 0) ctx.fillRect(px, py, 1, 1);
      else if (density === 2 && ((px + py) & 1) === 0) ctx.fillRect(px, py, 1, 1);
      else if (density === 3 && m !== 3) ctx.fillRect(px, py, 1, 1);
    }
  }
}

/** Tiny native 3x5 pixel bitmap font for crisp, low-contrast wall signs. */
const FONT_3X5: Record<string, readonly string[]> = {
  A: ['.X.', 'X.X', 'XXX', 'X.X', 'X.X'],
  B: ['XX.', 'X.X', 'XX.', 'X.X', 'XX.'],
  C: ['.XX', 'X..', 'X..', 'X..', '.XX'],
  D: ['XX.', 'X.X', 'X.X', 'X.X', 'XX.'],
  E: ['XXX', 'X..', 'XX.', 'X..', 'XXX'],
  K: ['X.X', 'X.X', 'XX.', 'X.X', 'X.X'],
  L: ['X..', 'X..', 'X..', 'X..', 'XXX'],
  M: ['X.X', 'XXX', 'XXX', 'X.X', 'X.X'],
  N: ['X.X', 'XX.', 'XXX', '.XX', 'X.X'],
  O: ['.X.', 'X.X', 'X.X', 'X.X', '.X.'],
  R: ['XX.', 'X.X', 'XX.', 'X.X', 'X.X'],
  S: ['.XX', 'X..', '.X.', '..X', 'XX.'],
  T: ['XXX', '.X.', '.X.', '.X.', '.X.'],
  U: ['X.X', 'X.X', 'X.X', 'X.X', '.X.'],
  W: ['X.X', 'X.X', 'XXX', 'XXX', 'X.X'],
  Y: ['X.X', 'X.X', '.X.', '.X.', '.X.'],
  ' ': ['...', '...', '...', '...', '...'],
  '-': ['...', '...', 'XXX', '...', '...'],
};

function drawPixelText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color: string
): void {
  ctx.fillStyle = color;
  let cursor = Math.round(x);
  const iy = Math.round(y);
  for (let i = 0; i < text.length; i++) {
    const ch = text[i].toUpperCase();
    const glyph = FONT_3X5[ch] ?? FONT_3X5[' '];
    for (let ry = 0; ry < 5; ry++) {
      const row = glyph[ry];
      for (let rx = 0; rx < 3; rx++) {
        if (row[rx] === 'X') {
          ctx.fillRect(cursor + rx, iy + ry, 1, 1);
        }
      }
    }
    cursor += 4;
  }
}

function drawWallPlaque(
  ctx: CanvasRenderingContext2D,
  cx: number,
  y: number,
  text: string,
  plateColor: string,
  textColor: string,
  accent?: string
): void {
  const tw = text.length * 4 - 1;
  const pw = tw + 6;
  const ph = 9;
  const px = Math.round(cx - pw / 2);
  const py = Math.round(y);
  oRect(ctx, px, py, pw, ph, plateColor, C.outline);
  // Subtle rivets
  ctx.fillStyle = C.gunTrim;
  ctx.fillRect(px + 1, py + 1, 1, 1);
  ctx.fillRect(px + pw - 2, py + 1, 1, 1);
  if (accent) {
    ctx.fillStyle = accent;
    ctx.fillRect(px, py + ph - 1, pw, 1);
  }
  drawPixelText(ctx, text, px + 3, py + 2, textColor);
}

// ==================== COLLIDER CLEARANCE ====================
function rectsOverlap(a: HubRect, b: HubRect, pad = 0): boolean {
  return (
    a.x < b.x + b.w + pad &&
    a.x + a.w + pad > b.x &&
    a.y < b.y + b.h + pad &&
    a.y + a.h + pad > b.y
  );
}

function circleIntersectsRect(cx: number, cy: number, r: number, rect: HubRect): boolean {
  const nx = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
  const ny = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
  const dx = cx - nx;
  const dy = cy - ny;
  return dx * dx + dy * dy < r * r;
}

// ==================== PROP SPRITE BAKERS ====================
// All dimensions are in art pixels (multiplied by PX = 2 in world space).
// Standard: 1px #0B1020 outer outline, 2-3 tone ramp per material, crisp 1px top/left highlight,
// solid palette colors only (zero alpha, zero blur, zero red).

/** Reusable helper for a crisp 1px top+left highlight rim inside a beveled panel. */
function topLeftBevel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string
): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), 1);
  ctx.fillRect(Math.round(x), Math.round(y), 1, Math.round(h));
}

function bakeBunkBed(variant: 0 | 1 | 2): { canvas: HTMLCanvasElement } {
  const [c, ctx] = makeCanvas(28, 22);
  // Mismatched muted metal frame ramps per unit (dimmed 1 step)
  const frameDark = variant === 0 ? C.panelBg : variant === 1 ? C.panelBg : C.floorPlate;
  const frameMid = variant === 0 ? C.gunDark : variant === 1 ? C.grime : C.gunDark;
  const frameHi = variant === 0 ? C.gun : variant === 1 ? C.gun : C.steelMid;
  // Mismatched muted blankets: slate blue, tarnished bronze, dark olive (zero red)
  const blanketMain =
    variant === 0 ? '#26374A' : variant === 1 ? CABLE.bronzeShade : '#38443C';
  const blanketShade =
    variant === 0 ? C.navy : variant === 1 ? CABLE.bronzeDeep : C.gunDark;
  const blanketHi =
    variant === 0 ? '#3E5973' : variant === 1 ? CABLE.bronzeMain : C.olive;
  const postCap = variant === 0 ? C.gun : variant === 1 ? CABLE.bronzeMain : C.gun;

  // Outer steel frame & shadowed lower bunk peeking underneath
  oRect(ctx, 1, 1, 26, 20, frameDark);
  topLeftBevel(ctx, 1, 1, 26, 20, frameMid);
  ctx.fillStyle = C.void;
  ctx.fillRect(3, 12, 22, 7);
  ctx.fillStyle = C.panelBg;
  ctx.fillRect(3, 13, 16, 5);
  ctx.fillStyle = C.gunLight;
  ctx.fillRect(4, 14, 5, 3);
  ctx.fillStyle = blanketShade;
  ctx.fillRect(9, 14, 9, 4);
  ctx.fillStyle = frameMid;
  ctx.fillRect(2, 18, 24, 2);
  ctx.fillStyle = frameHi;
  ctx.fillRect(2, 18, 24, 1);

  // Upper bunk deck frame with crisp #0B1020 separation seam
  oRect(ctx, 2, 2, 24, 10, frameMid);
  topLeftBevel(ctx, 2, 2, 24, 10, frameHi);
  // Muted linen mattress sheet (2-tone dimmed ramp)
  ctx.fillStyle = C.ivoryShade;
  ctx.fillRect(3, 3, 22, 7);
  ctx.fillStyle = C.gunLight;
  ctx.fillRect(3, 9, 22, 2);

  // Pillow (outlined fold + dimmed 2-tone ramp)
  ctx.fillStyle = C.outline;
  ctx.fillRect(3, 3, 6, 7);
  ctx.fillStyle = C.gunLight;
  ctx.fillRect(4, 4, 4, 5);
  ctx.fillStyle = C.ivoryShade;
  ctx.fillRect(4, 4, 3, 3);

  // Blanket draped across middle/foot + crisp overhang lip onto lower rail
  ctx.fillStyle = C.outline;
  ctx.fillRect(10, 3, 1, 9);
  ctx.fillStyle = blanketMain;
  ctx.fillRect(11, 3, 14, 8);
  ctx.fillStyle = blanketHi;
  ctx.fillRect(11, 3, 14, 1);
  ctx.fillRect(11, 3, 2, 8);
  ctx.fillStyle = blanketShade;
  ctx.fillRect(11, 10, 14, 2);
  ctx.fillRect(15, 6, 5, 1);
  ctx.fillRect(18, 8, 5, 1);

  // Upper safety rail bar
  ctx.fillStyle = C.outline;
  ctx.fillRect(2, 1, 24, 1);
  ctx.fillStyle = frameHi;
  ctx.fillRect(3, 1, 22, 1);
  ctx.fillStyle = C.outline;
  ctx.fillRect(2, 12, 24, 1);
  ctx.fillStyle = frameHi;
  ctx.fillRect(3, 12, 17, 1);

  // Side ladder climbing to upper bunk
  const ladX = variant === 2 ? 3 : 20;
  ctx.fillStyle = C.outline;
  ctx.fillRect(ladX - 1, 11, 7, 10);
  ctx.fillStyle = CABLE.bronzeDeep;
  ctx.fillRect(ladX, 11, 1, 9);
  ctx.fillRect(ladX + 4, 11, 1, 9);
  ctx.fillStyle = CABLE.bronzeMain;
  ctx.fillRect(ladX + 1, 13, 3, 1);
  ctx.fillRect(ladX + 1, 16, 3, 1);
  ctx.fillRect(ladX + 1, 19, 3, 1);

  // Corner post caps
  ctx.fillStyle = postCap;
  ctx.fillRect(1, 1, 2, 2);
  ctx.fillRect(25, 1, 2, 2);
  ctx.fillRect(1, 19, 2, 2);
  ctx.fillRect(25, 19, 2, 2);
  return { canvas: c };
}

function bakeCurtainRack(): { canvas: HTMLCanvasElement } {
  const [c, ctx] = makeCanvas(20, 18);
  // Muted upright steel rails & crossbar
  oRect(ctx, 1, 1, 2, 16, C.gunDark);
  ctx.fillStyle = C.gun;
  ctx.fillRect(1, 1, 1, 15);
  oRect(ctx, 17, 1, 2, 16, C.gunDark);
  ctx.fillStyle = C.gun;
  ctx.fillRect(17, 1, 1, 15);
  oRect(ctx, 1, 1, 18, 2, C.gun);
  ctx.fillStyle = C.gunLight;
  ctx.fillRect(2, 1, 16, 1);

  // Hanging dimmed olive curtain on rings
  oRect(ctx, 3, 3, 12, 13, '#38443C');
  topLeftBevel(ctx, 3, 3, 12, 13, C.olive);
  ctx.fillStyle = C.gunDark;
  ctx.fillRect(5, 3, 1, 12);
  ctx.fillRect(9, 3, 1, 13);
  ctx.fillRect(12, 4, 1, 11);
  ctx.fillRect(3, 14, 12, 2);
  ctx.fillStyle = C.olive;
  ctx.fillRect(6, 4, 1, 9);
  ctx.fillRect(10, 4, 1, 9);
  ctx.fillStyle = CABLE.bronzeMain;
  ctx.fillRect(4, 2, 1, 2);
  ctx.fillRect(8, 2, 1, 2);
  ctx.fillRect(12, 2, 1, 2);
  // Sewn repair patch
  ctx.fillStyle = C.outline;
  ctx.fillRect(5, 8, 6, 5);
  ctx.fillStyle = C.gunLight;
  ctx.fillRect(6, 9, 4, 3);
  ctx.fillStyle = C.ivoryShade;
  ctx.fillRect(6, 9, 3, 1);
  return { canvas: c };
}

function bakeBootRack(): { canvas: HTMLCanvasElement } {
  const [c, ctx] = makeCanvas(16, 10);
  oRect(ctx, 1, 2, 14, 7, C.panelBg);
  topLeftBevel(ctx, 1, 2, 14, 7, C.gun);
  ctx.fillStyle = C.timberDim;
  ctx.fillRect(2, 3, 12, 5);
  ctx.fillStyle = C.outline;
  ctx.fillRect(2, 5, 12, 1);
  const drawBoot = (bx: number, by: number, body: string, hi: string) => {
    ctx.fillStyle = C.outline;
    ctx.fillRect(bx, by, 3, 5);
    ctx.fillStyle = body;
    ctx.fillRect(bx, by + 1, 2, 3);
    ctx.fillStyle = hi;
    ctx.fillRect(bx, by + 1, 1, 2);
  };
  drawBoot(2, 1, C.gunDark, C.gun);
  drawBoot(5, 2, C.gunDark, C.gun);
  drawBoot(8, 1, CABLE.copperDeep, CABLE.copperShade);
  drawBoot(11, 1, CABLE.copperDeep, CABLE.copperShade);
  ctx.fillStyle = C.gun;
  ctx.fillRect(1, 8, 14, 1);
  return { canvas: c };
}

function bakeFootlocker(): { canvas: HTMLCanvasElement } {
  const [c, ctx] = makeCanvas(14, 10);
  oRect(ctx, 1, 2, 12, 7, C.gunDark);
  ctx.fillStyle = C.gun;
  ctx.fillRect(1, 2, 12, 2);
  ctx.fillRect(1, 2, 1, 6);
  ctx.fillStyle = C.panelBg;
  ctx.fillRect(1, 8, 12, 1);
  ctx.fillStyle = C.outline;
  ctx.fillRect(1, 5, 12, 1);
  ctx.fillStyle = CABLE.bronzeMain;
  ctx.fillRect(3, 4, 2, 2);
  ctx.fillRect(9, 4, 2, 2);
  ctx.fillStyle = '#38443C';
  ctx.fillRect(5, 6, 4, 2);
  return { canvas: c };
}

function bakeWaterPurifier(): { canvas: HTMLCanvasElement; anims: HubPropAnim[] } {
  const [c, ctx] = makeCanvas(22, 26);
  // Base stand (dimmed gunmetal)
  oRect(ctx, 2, 18, 18, 7, C.panelBg);
  ctx.fillStyle = C.gunDark;
  ctx.fillRect(3, 19, 16, 4);
  topLeftBevel(ctx, 2, 18, 18, 7, C.gun);
  // Cylindrical water tank (dimmed 1 step)
  oRect(ctx, 4, 2, 14, 17, C.navy);
  ctx.fillStyle = C.slateTeal;
  ctx.fillRect(5, 3, 4, 14);
  ctx.fillStyle = C.menderDim;
  ctx.fillRect(5, 3, 1, 14);
  ctx.fillStyle = C.panelBg;
  ctx.fillRect(14, 3, 3, 14);
  ctx.fillStyle = C.gun;
  ctx.fillRect(5, 2, 12, 1);
  // Bolted steel strap bands
  ctx.fillStyle = C.outline;
  ctx.fillRect(4, 4, 14, 1);
  ctx.fillRect(4, 7, 14, 1);
  ctx.fillRect(4, 11, 14, 1);
  ctx.fillRect(4, 14, 14, 1);
  ctx.fillStyle = C.gun;
  ctx.fillRect(4, 5, 14, 2);
  ctx.fillRect(4, 12, 14, 2);
  ctx.fillStyle = C.gunLight;
  ctx.fillRect(5, 5, 4, 1);
  ctx.fillRect(5, 12, 4, 1);
  ctx.fillStyle = CABLE.bronzeMain;
  ctx.fillRect(5, 5, 1, 2);
  ctx.fillRect(16, 12, 1, 2);
  // Sight glass showing dimmed water level
  oRect(ctx, 9, 6, 4, 8, C.panelBg);
  ctx.fillStyle = C.slateTeal;
  ctx.fillRect(10, 10, 2, 3);
  ctx.fillStyle = C.menderDim;
  ctx.fillRect(10, 8, 2, 2);
  // Copper coil pipe on right side
  oRect(ctx, 18, 6, 2, 11, CABLE.copperShade);
  ctx.fillStyle = CABLE.copperMain;
  ctx.fillRect(18, 6, 1, 10);
  ctx.fillStyle = CABLE.copperDeep;
  ctx.fillRect(18, 9, 2, 1);
  ctx.fillRect(18, 13, 2, 1);
  // Dual taps & dark drip grate
  oRect(ctx, 6, 19, 3, 3, CABLE.bronzeShade);
  oRect(ctx, 13, 19, 3, 3, CABLE.bronzeShade);
  ctx.fillStyle = CABLE.bronzeMain;
  ctx.fillRect(6, 19, 2, 1);
  ctx.fillRect(13, 19, 2, 1);
  ctx.fillStyle = C.panelBg;
  ctx.fillRect(5, 22, 12, 2);
  ctx.fillStyle = C.gun;
  ctx.fillRect(7, 22, 1, 2);
  ctx.fillRect(10, 22, 1, 2);
  ctx.fillRect(13, 22, 1, 2);
  return {
    canvas: c,
    anims: [{ kind: 'lamp_flicker', ox: 6, oy: 1, color: C.mender, altColor: C.slateTeal }],
  };
}

function bakeFoodStation(): { canvas: HTMLCanvasElement; anims: HubPropAnim[] } {
  const [c, ctx] = makeCanvas(28, 18);
  // Dimmed steel & timber counter body
  oRect(ctx, 1, 6, 26, 11, C.gunDark);
  ctx.fillStyle = C.timberDim;
  ctx.fillRect(2, 6, 24, 4);
  ctx.fillStyle = CABLE.bronzeMain;
  ctx.fillRect(2, 6, 24, 1);
  ctx.fillStyle = C.outline;
  ctx.fillRect(2, 10, 24, 1);
  // Heating plate on left
  oRect(ctx, 3, 4, 10, 6, C.gun);
  topLeftBevel(ctx, 3, 4, 10, 6, C.gunLight);
  ctx.fillStyle = C.grime;
  ctx.fillRect(4, 5, 8, 4);
  ctx.fillStyle = C.rustDark;
  ctx.fillRect(5, 6, 6, 2);
  // Pot on burner
  oRect(ctx, 6, 2, 5, 4, C.gun);
  ctx.fillStyle = C.gunLight;
  ctx.fillRect(6, 2, 3, 1);
  ctx.fillRect(6, 2, 1, 3);
  // Ration trays & cups on right
  oRect(ctx, 15, 5, 6, 4, C.gunLight);
  ctx.fillStyle = C.ivoryShade;
  ctx.fillRect(15, 5, 5, 1);
  ctx.fillStyle = '#38443C';
  ctx.fillRect(16, 6, 2, 2);
  ctx.fillStyle = CABLE.bronzeMain;
  ctx.fillRect(19, 6, 1, 2);
  ctx.fillStyle = C.outline;
  ctx.fillRect(22, 4, 4, 5);
  ctx.fillStyle = C.ivoryShade;
  ctx.fillRect(23, 5, 2, 3);
  ctx.fillStyle = CABLE.copperShade;
  ctx.fillRect(23, 8, 2, 1);
  // Lower storage cabinet doors
  ctx.fillStyle = C.panelBg;
  ctx.fillRect(3, 12, 10, 4);
  ctx.fillRect(15, 12, 10, 4);
  topLeftBevel(ctx, 3, 12, 10, 4, C.gun);
  topLeftBevel(ctx, 15, 12, 10, 4, C.gun);
  ctx.fillStyle = C.outline;
  ctx.fillRect(8, 12, 1, 4);
  ctx.fillRect(20, 12, 1, 4);
  ctx.fillStyle = CABLE.bronzeMain;
  ctx.fillRect(6, 13, 1, 2);
  ctx.fillRect(18, 13, 1, 2);
  return {
    canvas: c,
    anims: [{ kind: 'steam', ox: 8, oy: 0, color: C.ivoryShade, altColor: C.gunTrim }],
  };
}

function bakeMessTable(withLamp = false): { canvas: HTMLCanvasElement; anims?: HubPropAnim[] } {
  const [c, ctx] = makeCanvas(28, 18);
  // Rear bench (dimmed wood)
  oRect(ctx, 3, 1, 22, 3, C.timberDim);
  ctx.fillStyle = CABLE.bronzeMain;
  ctx.fillRect(4, 1, 20, 1);
  ctx.fillStyle = C.outline;
  ctx.fillRect(5, 4, 2, 2);
  ctx.fillRect(21, 4, 2, 2);
  // Tabletop
  oRect(ctx, 1, 5, 26, 8, C.timberDim);
  ctx.fillStyle = CABLE.bronzeMain;
  ctx.fillRect(1, 5, 26, 1);
  ctx.fillRect(1, 5, 1, 7);
  ctx.fillStyle = CABLE.bronzeDeep;
  ctx.fillRect(1, 12, 26, 1);
  ctx.fillStyle = C.grime;
  ctx.fillRect(2, 9, 24, 1);
  ctx.fillRect(13, 5, 1, 8);
  // Steel table legs
  ctx.fillStyle = C.outline;
  ctx.fillRect(1, 13, 4, 2);
  ctx.fillRect(23, 13, 4, 2);
  ctx.fillStyle = C.gun;
  ctx.fillRect(2, 13, 2, 2);
  ctx.fillRect(24, 13, 2, 2);
  // Front bench
  oRect(ctx, 3, 14, 22, 3, C.timberDim);
  ctx.fillStyle = CABLE.bronzeMain;
  ctx.fillRect(4, 14, 20, 1);
  ctx.fillStyle = CABLE.bronzeDeep;
  ctx.fillRect(4, 16, 20, 1);
  // Dimmed plates & cups
  ctx.fillStyle = C.gunLight;
  ctx.fillRect(5, 7, 4, 2);
  ctx.fillStyle = C.ivoryShade;
  ctx.fillRect(5, 7, 3, 1);
  ctx.fillStyle = C.gunLight;
  ctx.fillRect(17, 9, 4, 2);
  ctx.fillStyle = C.ivoryShade;
  ctx.fillRect(17, 9, 3, 1);
  ctx.fillStyle = C.menderDim;
  ctx.fillRect(10, 6, 2, 2);
  ctx.fillStyle = CABLE.copperShade;
  ctx.fillRect(22, 6, 2, 2);
  const anims: HubPropAnim[] = [];
  if (withLamp) {
    oRect(ctx, 13, 6, 3, 3, CABLE.bronzeShade);
    ctx.fillStyle = C.brass;
    ctx.fillRect(14, 7, 1, 1);
    anims.push({ kind: 'lamp_steady', ox: 14, oy: 7, color: C.brass });
  }
  return { canvas: c, anims: anims.length ? anims : undefined };
}

function bakeMedCot(variant: 0 | 1 = 0): { canvas: HTMLCanvasElement } {
  const [c, ctx] = makeCanvas(24, 16);
  const blanketMain = variant === 0 ? '#38443C' : '#26374A';
  const blanketShade = variant === 0 ? C.gunDark : C.navy;
  const blanketTrim = variant === 0 ? C.menderDim : C.slateTeal;

  // Dimmed steel frame
  oRect(ctx, 1, 2, 22, 12, C.navy);
  topLeftBevel(ctx, 1, 2, 22, 12, C.gunLight);
  ctx.fillStyle = C.panelBg;
  ctx.fillRect(1, 13, 22, 1);

  // Inner mattress (muted ivoryShade instead of bright ivory)
  oRect(ctx, 2, 3, 20, 9, C.ivoryShade);
  ctx.fillStyle = C.gunLight;
  ctx.fillRect(2, 10, 20, 2);

  // Pillow
  ctx.fillStyle = C.outline;
  ctx.fillRect(3, 3, 6, 7);
  ctx.fillStyle = C.gunLight;
  ctx.fillRect(4, 4, 4, 5);
  ctx.fillStyle = C.ivoryShade;
  ctx.fillRect(4, 4, 3, 3);

  // Folded blanket + muted teal medical plus (NO red)
  ctx.fillStyle = C.outline;
  ctx.fillRect(12, 3, 1, 9);
  ctx.fillStyle = blanketMain;
  ctx.fillRect(13, 3, 9, 8);
  ctx.fillStyle = blanketShade;
  ctx.fillRect(13, 9, 9, 2);
  ctx.fillRect(16, 5, 4, 1);
  ctx.fillStyle = blanketTrim;
  ctx.fillRect(13, 3, 2, 8);
  ctx.fillStyle = C.mender;
  ctx.fillRect(17, 6, 3, 1);
  ctx.fillRect(18, 5, 1, 3);

  // Frame legs & corners
  ctx.fillStyle = C.outline;
  ctx.fillRect(1, 14, 3, 2);
  ctx.fillRect(20, 14, 3, 2);
  ctx.fillStyle = C.gun;
  ctx.fillRect(2, 14, 1, 1);
  ctx.fillRect(21, 14, 1, 1);
  ctx.fillStyle = C.gunTrim;
  ctx.fillRect(1, 2, 2, 1);
  ctx.fillRect(21, 2, 2, 1);
  return { canvas: c };
}

function bakeMedCabinet(): { canvas: HTMLCanvasElement } {
  const [c, ctx] = makeCanvas(18, 22);
  // Dimmed slate-teal supply cabinet shell
  oRect(ctx, 1, 1, 16, 20, C.navy);
  topLeftBevel(ctx, 1, 1, 16, 20, C.slateTeal);
  ctx.fillStyle = C.panelBg;
  ctx.fillRect(1, 20, 16, 1);

  // Recessed double-door front face (muted enamel)
  oRect(ctx, 2, 3, 14, 12, C.gun);
  ctx.fillStyle = C.gunLight;
  ctx.fillRect(3, 4, 5, 10);
  ctx.fillRect(10, 4, 5, 10);
  ctx.fillStyle = C.ivoryShade;
  ctx.fillRect(3, 4, 5, 1);
  ctx.fillRect(10, 4, 5, 1);
  ctx.fillStyle = C.outline;
  ctx.fillRect(8, 3, 2, 12);
  ctx.fillStyle = C.gunDark;
  ctx.fillRect(7, 8, 1, 3);
  ctx.fillRect(10, 8, 1, 3);
  ctx.fillStyle = C.gunTrim;
  ctx.fillRect(7, 8, 1, 1);
  ctx.fillRect(10, 8, 1, 1);

  // Muted teal medical plus symbol
  ctx.fillStyle = C.outline;
  ctx.fillRect(4, 5, 3, 3);
  ctx.fillStyle = C.menderDim;
  ctx.fillRect(4, 6, 3, 1);
  ctx.fillRect(5, 5, 1, 3);
  ctx.fillStyle = C.slateTeal;
  ctx.fillRect(11, 5, 3, 2);
  ctx.fillStyle = C.mender;
  ctx.fillRect(11, 5, 1, 1);

  // Lower drawer
  oRect(ctx, 2, 16, 14, 4, C.gunDark);
  topLeftBevel(ctx, 2, 16, 14, 4, C.gun);
  ctx.fillStyle = C.panelBg;
  ctx.fillRect(3, 19, 12, 1);
  ctx.fillStyle = CABLE.bronzeMain;
  ctx.fillRect(7, 17, 4, 1);
  ctx.fillStyle = C.outline;
  ctx.fillRect(7, 18, 4, 1);
  return { canvas: c };
}

function bakeMedIvStand(): { canvas: HTMLCanvasElement; anims: HubPropAnim[] } {
  const [c, ctx] = makeCanvas(12, 24);
  oRect(ctx, 2, 20, 8, 2, C.gunDark);
  topLeftBevel(ctx, 2, 20, 8, 2, C.gun);
  ctx.fillStyle = C.outline;
  ctx.fillRect(2, 22, 2, 1);
  ctx.fillRect(8, 22, 2, 1);
  oRect(ctx, 5, 3, 2, 17, C.gun);
  ctx.fillStyle = C.gunLight;
  ctx.fillRect(5, 3, 1, 16);
  ctx.fillStyle = C.outline;
  ctx.fillRect(1, 2, 10, 2);
  ctx.fillStyle = C.gunLight;
  ctx.fillRect(2, 3, 8, 1);
  // Muted fluid bag
  oRect(ctx, 2, 5, 4, 5, C.mender);
  ctx.fillStyle = C.menderDim;
  ctx.fillRect(2, 7, 4, 3);
  ctx.fillStyle = C.slateTeal;
  ctx.fillRect(5, 7, 1, 3);
  ctx.fillStyle = C.slateTeal;
  ctx.fillRect(3, 10, 1, 2);
  // Monitor housing
  oRect(ctx, 4, 11, 7, 7, C.gunDark);
  topLeftBevel(ctx, 4, 11, 7, 7, C.gun);
  ctx.fillStyle = C.panelBg;
  ctx.fillRect(5, 12, 5, 4);
  ctx.fillStyle = C.slateTeal;
  ctx.fillRect(5, 13, 5, 1);
  ctx.fillStyle = C.menderDim;
  ctx.fillRect(5, 15, 2, 1);
  ctx.fillStyle = C.mender;
  ctx.fillRect(7, 14, 1, 1);
  ctx.fillRect(8, 15, 2, 1);
  return {
    canvas: c,
    anims: [{ kind: 'med_monitor', ox: 6, oy: 13, color: C.mender, altColor: C.menderDim }],
  };
}

/** Crisp dimmed med-bay diagnostic screen panel so main stations read brighter. */
function bakeMedScreenPanel(): { canvas: HTMLCanvasElement; anims: HubPropAnim[] } {
  const [c, ctx] = makeCanvas(16, 18);
  oRect(ctx, 4, 14, 8, 3, C.panelBg);
  topLeftBevel(ctx, 4, 14, 8, 3, C.gun);
  ctx.fillStyle = C.gunDark;
  ctx.fillRect(7, 12, 2, 2);
  oRect(ctx, 1, 2, 14, 10, C.gunDark);
  topLeftBevel(ctx, 1, 2, 14, 10, C.gunLight);
  ctx.fillStyle = C.panelBg;
  ctx.fillRect(1, 11, 14, 1);
  ctx.fillStyle = C.outline;
  ctx.fillRect(2, 3, 12, 7);
  ctx.fillStyle = C.panelBg;
  ctx.fillRect(3, 4, 10, 5);
  ctx.fillStyle = C.menderDim;
  ctx.fillRect(3, 5, 3, 1);
  ctx.fillRect(3, 7, 5, 1);
  ctx.fillStyle = C.mender;
  ctx.fillRect(7, 5, 1, 1);
  ctx.fillRect(8, 4, 1, 2);
  ctx.fillRect(9, 6, 1, 1);
  ctx.fillRect(10, 5, 2, 1);
  ctx.fillRect(11, 7, 2, 1);
  ctx.fillStyle = C.menderDim;
  ctx.fillRect(3, 10, 1, 1);
  ctx.fillStyle = CABLE.bronzeShade;
  ctx.fillRect(5, 10, 1, 1);
  return {
    canvas: c,
    anims: [{ kind: 'med_monitor', ox: 9, oy: 4, color: C.mender, altColor: C.menderDim }],
  };
}

function bakeWorkbench(): { canvas: HTMLCanvasElement; anims: HubPropAnim[] } {
  const [c, ctx] = makeCanvas(32, 22);
  oRect(ctx, 2, 1, 28, 8, C.panelBg);
  topLeftBevel(ctx, 2, 1, 28, 8, C.gun);
  ctx.fillStyle = C.gunTrim;
  ctx.fillRect(5, 3, 1, 5);
  ctx.fillRect(4, 3, 3, 1);
  ctx.fillStyle = C.gunLight;
  ctx.fillRect(9, 2, 1, 6);
  ctx.fillStyle = CABLE.bronzeMain;
  ctx.fillRect(13, 3, 3, 2);
  ctx.fillRect(14, 5, 1, 3);
  ctx.fillStyle = CABLE.copperShade;
  ctx.fillRect(19, 3, 4, 3);
  ctx.fillStyle = CABLE.copperMain;
  ctx.fillRect(19, 3, 2, 1);
  ctx.fillStyle = C.gun;
  ctx.fillRect(25, 3, 2, 4);
  // Dimmed timber tabletop
  oRect(ctx, 1, 9, 30, 8, C.timberDim);
  ctx.fillStyle = CABLE.bronzeMain;
  ctx.fillRect(1, 9, 30, 1);
  ctx.fillRect(1, 9, 1, 7);
  ctx.fillStyle = CABLE.bronzeDeep;
  ctx.fillRect(1, 16, 30, 1);
  // Bench vise & spare parts
  oRect(ctx, 3, 10, 5, 4, C.gun);
  topLeftBevel(ctx, 3, 10, 5, 4, C.gunLight);
  ctx.fillStyle = CABLE.bronzeMain;
  ctx.fillRect(13, 12, 3, 2);
  ctx.fillStyle = CABLE.copperShade;
  ctx.fillRect(19, 11, 5, 3);
  ctx.fillStyle = CABLE.copperMain;
  ctx.fillRect(19, 11, 3, 1);
  // Lower shelf
  oRect(ctx, 2, 17, 28, 4, C.gunDark);
  ctx.fillStyle = C.panelBg;
  ctx.fillRect(3, 18, 26, 2);
  ctx.fillStyle = C.grime;
  ctx.fillRect(4, 18, 10, 2);
  ctx.fillStyle = CABLE.bronzeDeep;
  ctx.fillRect(18, 18, 6, 2);
  // Muted bench lamp
  oRect(ctx, 25, 7, 4, 3, CABLE.bronzeShade);
  ctx.fillStyle = C.brass;
  ctx.fillRect(26, 9, 2, 1);
  return {
    canvas: c,
    anims: [{ kind: 'lamp_steady', ox: 26, oy: 9, color: C.brass }],
  };
}

function bakeDroneShell(): { canvas: HTMLCanvasElement } {
  const [c, ctx] = makeCanvas(16, 14);
  oRect(ctx, 1, 9, 14, 4, C.timberDim);
  ctx.fillStyle = CABLE.bronzeMain;
  ctx.fillRect(2, 9, 12, 1);
  ctx.fillStyle = C.outline;
  ctx.fillRect(5, 10, 1, 3);
  ctx.fillRect(10, 10, 1, 3);
  oRect(ctx, 3, 2, 10, 8, C.gun);
  topLeftBevel(ctx, 3, 2, 10, 8, C.gunLight);
  ctx.fillStyle = C.gunLight;
  ctx.fillRect(4, 3, 6, 4);
  ctx.fillStyle = C.ivoryShade;
  ctx.fillRect(4, 3, 4, 2);
  ctx.fillStyle = C.panelBg;
  ctx.fillRect(8, 4, 4, 4);
  ctx.fillStyle = CABLE.copperShade;
  ctx.fillRect(9, 5, 2, 1);
  ctx.fillRect(11, 6, 1, 2);
  ctx.fillStyle = CABLE.bronzeMain;
  ctx.fillRect(10, 7, 1, 1);
  ctx.fillStyle = C.outline;
  ctx.fillRect(4, 5, 4, 4);
  ctx.fillStyle = C.navy;
  ctx.fillRect(5, 6, 2, 2);
  ctx.fillStyle = C.slateTeal;
  ctx.fillRect(5, 6, 1, 1);
  return { canvas: c };
}

function bakeToolCart(): { canvas: HTMLCanvasElement } {
  const [c, ctx] = makeCanvas(16, 16);
  oRect(ctx, 2, 2, 12, 12, C.gunDark);
  topLeftBevel(ctx, 2, 2, 12, 12, C.gun);
  // Muted ochre/bronze top lip (replaces bright yellow)
  ctx.fillStyle = CABLE.bronzeMain;
  ctx.fillRect(2, 2, 12, 2);
  ctx.fillStyle = C.ochreDark;
  ctx.fillRect(2, 3, 12, 1);
  ctx.fillStyle = C.panelBg;
  ctx.fillRect(3, 5, 10, 3);
  ctx.fillStyle = C.gunTrim;
  ctx.fillRect(4, 6, 4, 1);
  ctx.fillStyle = CABLE.copperShade;
  ctx.fillRect(9, 6, 3, 1);
  ctx.fillStyle = C.outline;
  ctx.fillRect(3, 8, 10, 1);
  ctx.fillRect(3, 11, 10, 1);
  ctx.fillStyle = C.gun;
  ctx.fillRect(3, 9, 10, 2);
  ctx.fillRect(3, 12, 10, 1);
  ctx.fillStyle = CABLE.bronzeShade;
  ctx.fillRect(7, 9, 2, 1);
  ctx.fillRect(7, 12, 2, 1);
  ctx.fillStyle = C.outline;
  ctx.fillRect(2, 14, 2, 2);
  ctx.fillRect(12, 14, 2, 2);
  ctx.fillStyle = C.gun;
  ctx.fillRect(2, 14, 1, 1);
  ctx.fillRect(12, 14, 1, 1);
  return { canvas: c };
}

function bakeCableReel(): { canvas: HTMLCanvasElement } {
  const [c, ctx] = makeCanvas(16, 16);
  ctx.fillStyle = C.outline;
  ctx.fillRect(3, 1, 10, 14);
  ctx.fillRect(1, 3, 14, 10);
  ctx.fillStyle = C.timberDim;
  ctx.fillRect(3, 2, 10, 12);
  ctx.fillRect(2, 3, 12, 10);
  topLeftBevel(ctx, 3, 2, 9, 3, CABLE.bronzeMain);
  ctx.fillStyle = CABLE.bronzeDeep;
  ctx.fillRect(3, 13, 10, 1);
  oRect(ctx, 4, 4, 8, 8, CABLE.bronzeShade);
  ctx.fillStyle = CABLE.copperShade;
  ctx.fillRect(4, 6, 8, 2);
  ctx.fillRect(4, 10, 8, 1);
  ctx.fillStyle = CABLE.bronzeDeep;
  ctx.fillRect(4, 8, 8, 1);
  ctx.fillStyle = CABLE.bronzeMain;
  ctx.fillRect(5, 4, 3, 1);
  ctx.fillStyle = C.outline;
  ctx.fillRect(6, 6, 4, 4);
  ctx.fillStyle = C.panelBg;
  ctx.fillRect(7, 7, 2, 2);
  return { canvas: c };
}

function bakeCrateStack(accent: 'neutral' | 'harvest' | 'mender' | 'ration'): {
  canvas: HTMLCanvasElement;
} {
  const [c, ctx] = makeCanvas(20, 18);
  // Keep Harvest door crates bright as secondary door decor; dim neutral/ration/mender crates
  const topColor =
    accent === 'harvest'
      ? C.orange
      : accent === 'mender'
      ? C.navy
      : accent === 'ration'
      ? '#38443C'
      : C.timberDim;
  const hiColor =
    accent === 'harvest'
      ? C.yellow
      : accent === 'mender'
      ? C.slateTeal
      : accent === 'ration'
      ? C.olive
      : CABLE.bronzeMain;
  const bandColor =
    accent === 'harvest'
      ? C.yellow
      : accent === 'mender'
      ? C.menderDim
      : CABLE.bronzeShade;

  oRect(ctx, 1, 7, 12, 10, C.gunDark);
  ctx.fillStyle = topColor;
  ctx.fillRect(2, 8, 10, 8);
  topLeftBevel(ctx, 2, 8, 10, 8, hiColor);
  ctx.fillStyle = C.outline;
  ctx.fillRect(2, 11, 10, 1);
  ctx.fillStyle = bandColor;
  ctx.fillRect(2, 8, 10, 1);
  // Side smaller crate
  oRect(ctx, 11, 9, 8, 8, C.gunDark);
  ctx.fillStyle = accent === 'harvest' ? C.timber : C.timberDim;
  ctx.fillRect(12, 10, 6, 6);
  topLeftBevel(ctx, 12, 10, 6, 6, accent === 'harvest' ? CABLE.bronzeHi : CABLE.bronzeMain);
  ctx.fillStyle = CABLE.bronzeDeep;
  ctx.fillRect(12, 13, 6, 1);
  // Stacked upper crate
  oRect(ctx, 4, 1, 10, 7, C.gunDark);
  ctx.fillStyle = topColor;
  ctx.fillRect(5, 2, 8, 5);
  topLeftBevel(ctx, 5, 2, 8, 5, hiColor);
  ctx.fillStyle = accent === 'harvest' ? C.ivoryShade : C.gunLight;
  ctx.fillRect(7, 4, 3, 1);
  return { canvas: c };
}

function bakeBarrels(orangeBand = false): { canvas: HTMLCanvasElement } {
  const [c, ctx] = makeCanvas(16, 15);
  const drawOne = (ox: number, oy: number, body: string, hi: string, band: string) => {
    oRect(ctx, ox, oy, 7, 10, body);
    ctx.fillStyle = hi;
    ctx.fillRect(ox, oy, 2, 10);
    ctx.fillStyle = C.outline;
    ctx.fillRect(ox + 6, oy + 1, 1, 9);
    ctx.fillStyle = orangeBand ? C.gunLight : C.gun;
    ctx.fillRect(ox, oy, 7, 2);
    ctx.fillStyle = orangeBand ? C.gunBright : C.gunLight;
    ctx.fillRect(ox, oy, 3, 1);
    ctx.fillStyle = C.outline;
    ctx.fillRect(ox + 2, oy + 1, 2, 1);
    ctx.fillStyle = band;
    ctx.fillRect(ox, oy + 4, 7, 2);
    ctx.fillStyle = C.outline;
    ctx.fillRect(ox, oy + 6, 7, 1);
  };
  // Keep orangeBand (Harvest door barrels) bright; dim neutral corner barrels
  drawOne(
    1,
    2,
    orangeBand ? C.slateTeal : C.navy,
    orangeBand ? '#5A7889' : C.slateTeal,
    orangeBand ? C.orange : CABLE.bronzeShade
  );
  drawOne(
    8,
    4,
    orangeBand ? C.gun : C.gunDark,
    orangeBand ? C.gunLight : C.gun,
    orangeBand ? C.yellow : CABLE.copperShade
  );
  return { canvas: c };
}

function bakeMenderCrystalCradle(): { canvas: HTMLCanvasElement; anims: HubPropAnim[] } {
  const [c, ctx] = makeCanvas(14, 18);
  // Stepped brass pedestal/cradle
  oRect(ctx, 3, 10, 8, 7, C.brassDark);
  topLeftBevel(ctx, 3, 10, 8, 7, C.brass);
  ctx.fillStyle = C.brass;
  ctx.fillRect(4, 11, 6, 2);
  ctx.fillStyle = C.brassLight;
  ctx.fillRect(4, 11, 3, 1);
  // Outlined brass prongs holding crystal
  oRect(ctx, 2, 6, 2, 6, C.brass);
  oRect(ctx, 10, 6, 2, 6, C.brass);
  // Faceted 3-tone teal crystal (zero soft glow)
  oRect(ctx, 5, 2, 4, 8, C.mender);
  ctx.fillStyle = C.menderDim;
  ctx.fillRect(8, 3, 1, 7);
  ctx.fillStyle = C.menderCyan;
  ctx.fillRect(6, 3, 2, 4);
  ctx.fillStyle = C.menderIce;
  ctx.fillRect(5, 2, 2, 2);
  return {
    canvas: c,
    anims: [{ kind: 'crystal', ox: 6, oy: 4, color: C.menderIce, altColor: C.mender }],
  };
}

function bakeMenderAltarShelf(): { canvas: HTMLCanvasElement; anims: HubPropAnim[] } {
  const [c, ctx] = makeCanvas(22, 16);
  oRect(ctx, 1, 6, 20, 9, C.timber);
  ctx.fillStyle = C.brass;
  ctx.fillRect(1, 6, 20, 1);
  ctx.fillRect(1, 14, 20, 1);
  ctx.fillStyle = C.brassLight;
  ctx.fillRect(1, 6, 8, 1);
  // Draped ivory cloth runner with shadow fold
  ctx.fillStyle = C.outline;
  ctx.fillRect(6, 6, 10, 9);
  ctx.fillStyle = C.ivory;
  ctx.fillRect(7, 6, 8, 9);
  ctx.fillStyle = C.ivoryShade;
  ctx.fillRect(13, 6, 2, 9);
  ctx.fillStyle = C.mender;
  ctx.fillRect(8, 12, 6, 1);
  // Small brass bowls & charms
  oRect(ctx, 3, 3, 4, 3, C.brass);
  ctx.fillStyle = C.menderCyan;
  ctx.fillRect(4, 4, 2, 1);
  oRect(ctx, 9, 2, 4, 4, C.brassLight);
  ctx.fillStyle = C.mender;
  ctx.fillRect(10, 3, 2, 2);
  oRect(ctx, 15, 3, 4, 3, C.brass);
  ctx.fillStyle = C.ivory;
  ctx.fillRect(16, 4, 2, 1);
  return {
    canvas: c,
    anims: [{ kind: 'altar_incense', ox: 11, oy: 1, color: C.ivory, altColor: C.menderIce }],
  };
}

function bakeHarvestHoist(): { canvas: HTMLCanvasElement } {
  const [c, ctx] = makeCanvas(28, 34);
  // Heavy riveted floor base plate
  oRect(ctx, 1, 26, 10, 7, C.gun);
  topLeftBevel(ctx, 1, 26, 10, 7, C.gunLight);
  ctx.fillStyle = C.yellow;
  ctx.fillRect(2, 31, 8, 1);
  // Vertical I-beam gantry post (3-tone orange ramp)
  oRect(ctx, 3, 3, 6, 24, C.orange);
  ctx.fillStyle = C.yellow;
  ctx.fillRect(3, 3, 1, 23);
  ctx.fillStyle = C.rustDark;
  ctx.fillRect(7, 3, 2, 24);
  // Diagonal hazard stripe ticks on post
  ctx.fillStyle = C.yellow;
  ctx.fillRect(3, 12, 4, 2);
  ctx.fillRect(3, 18, 4, 2);
  ctx.fillStyle = C.outline;
  ctx.fillRect(3, 14, 4, 1);
  ctx.fillRect(3, 20, 4, 1);
  // Horizontal jib arm extending right
  oRect(ctx, 3, 2, 23, 5, C.gunLight);
  ctx.fillStyle = C.yellow;
  ctx.fillRect(4, 2, 21, 1);
  ctx.fillStyle = C.outline;
  ctx.fillRect(9, 4, 2, 2);
  ctx.fillRect(15, 4, 2, 2);
  ctx.fillRect(21, 4, 2, 2);
  // Angled support brace
  ctx.fillStyle = C.outline;
  drawPixelLine(ctx, 9, 13, 17, 7, 1);
  ctx.fillStyle = C.gunTrim;
  drawPixelLine(ctx, 9, 12, 17, 6, 1);
  // Hanging chain & salvage hook
  ctx.fillStyle = C.outline;
  for (let cy = 7; cy <= 21; cy += 2) {
    ctx.fillRect(22, cy, 3, 2);
  }
  ctx.fillStyle = C.gunBright;
  for (let cy = 7; cy <= 21; cy += 2) {
    ctx.fillRect(23, cy, 1, 1);
  }
  oRect(ctx, 21, 22, 5, 3, C.brass);
  ctx.fillStyle = C.brassLight;
  ctx.fillRect(21, 22, 3, 1);
  ctx.fillStyle = C.outline;
  ctx.fillRect(23, 23, 2, 2);
  return { canvas: c };
}

function bakeChorusDataSpire(): { canvas: HTMLCanvasElement; anims: HubPropAnim[] } {
  const [c, ctx] = makeCanvas(16, 30);
  // Base plinth (3-tone obsidian ramp)
  oRect(ctx, 2, 24, 12, 5, C.chorusDeep);
  topLeftBevel(ctx, 2, 24, 12, 5, C.chorusMid);
  ctx.fillStyle = C.chorusDark;
  ctx.fillRect(3, 25, 10, 1);
  // Tall tapered obsidian spire
  oRect(ctx, 4, 6, 8, 18, C.chorusDeep);
  ctx.fillStyle = C.chorusMid;
  ctx.fillRect(4, 6, 2, 17);
  oRect(ctx, 6, 2, 4, 5, C.chorusMid);
  ctx.fillStyle = C.chorusSilver;
  ctx.fillRect(6, 2, 2, 1);
  // Silver frame ribs
  ctx.fillStyle = C.chorusSilver;
  ctx.fillRect(4, 9, 1, 14);
  ctx.fillRect(11, 9, 1, 14);
  ctx.fillRect(6, 14, 4, 1);
  ctx.fillRect(6, 20, 4, 1);
  // Central filament channel (2-color solid pixels, zero glow)
  ctx.fillStyle = C.panelBg;
  ctx.fillRect(7, 4, 2, 19);
  ctx.fillStyle = C.chorusDark;
  ctx.fillRect(7, 4, 1, 19);
  return {
    canvas: c,
    anims: [
      { kind: 'data_spire', ox: 7, oy: 5, color: C.chorusMagenta, altColor: C.chorusIndigo },
      { kind: 'data_spire', ox: 7, oy: 11, color: C.chorusLilac, altColor: C.chorusMagenta },
      { kind: 'data_spire', ox: 7, oy: 17, color: C.chorusIndigo, altColor: C.chorusLilac },
    ],
  };
}

function bakeChorusServerRack(): { canvas: HTMLCanvasElement; anims: HubPropAnim[] } {
  const [c, ctx] = makeCanvas(18, 24);
  // Outer cabinet bezel (3-tone obsidian + top/left highlight)
  oRect(ctx, 1, 1, 16, 22, C.chorusDeep);
  topLeftBevel(ctx, 1, 1, 16, 22, C.chorusSilver);
  // Inner rack face
  ctx.fillStyle = C.chorusMid;
  ctx.fillRect(2, 2, 14, 20);
  // Horizontal server blades (solid bezels + vent slits + 2-color solid LEDs)
  for (let by = 4; by <= 18; by += 5) {
    ctx.fillStyle = C.outline;
    ctx.fillRect(2, by - 1, 14, 5);
    ctx.fillStyle = C.panelBg;
    ctx.fillRect(3, by, 12, 4);
    ctx.fillStyle = C.chorusSilver;
    ctx.fillRect(3, by, 1, 4);
    ctx.fillStyle = C.chorusDark;
    ctx.fillRect(5, by + 1, 6, 1);
    ctx.fillRect(5, by + 3, 6, 1);
  }
  return {
    canvas: c,
    anims: [
      { kind: 'server_rack', ox: 12, oy: 5, color: C.chorusMagenta, altColor: C.chorusDark },
      { kind: 'server_rack', ox: 12, oy: 10, color: C.chorusIndigo, altColor: C.chorusLilac },
      { kind: 'server_rack', ox: 12, oy: 15, color: C.chorusLilac, altColor: C.chorusDeep },
    ],
  };
}

function bakeLampPost(): { canvas: HTMLCanvasElement; anims: HubPropAnim[] } {
  const [c, ctx] = makeCanvas(8, 18);
  oRect(ctx, 2, 14, 4, 3, C.gunDark);
  topLeftBevel(ctx, 2, 14, 4, 3, C.gun);
  oRect(ctx, 3, 4, 2, 10, C.gun);
  ctx.fillStyle = C.gunLight;
  ctx.fillRect(3, 4, 1, 9);
  oRect(ctx, 1, 1, 6, 4, CABLE.bronzeShade);
  ctx.fillStyle = CABLE.bronzeMain;
  ctx.fillRect(1, 1, 6, 1);
  ctx.fillStyle = C.brass;
  ctx.fillRect(2, 2, 4, 2);
  return {
    canvas: c,
    anims: [{ kind: 'lamp_steady', ox: 2, oy: 2, color: C.brass }],
  };
}

function bakeWarningBollard(): { canvas: HTMLCanvasElement } {
  const [c, ctx] = makeCanvas(8, 14);
  oRect(ctx, 1, 10, 6, 3, C.gunDark);
  topLeftBevel(ctx, 1, 10, 6, 3, C.gun);
  oRect(ctx, 2, 2, 4, 8, C.ochreDark);
  ctx.fillStyle = CABLE.bronzeShade;
  ctx.fillRect(5, 2, 1, 8);
  ctx.fillStyle = C.outline;
  ctx.fillRect(2, 4, 4, 2);
  ctx.fillRect(2, 8, 4, 1);
  ctx.fillStyle = C.brass;
  ctx.fillRect(3, 1, 2, 1);
  return { canvas: c };
}

// ==================== MAIN FLOOR & WALL BAKER ====================
function bakeFloorAndWalls(
  viewW: number,
  viewH: number,
  arena: ArenaRect,
  items: readonly HubInteractableInstance[]
): HTMLCanvasElement {
  const artW = Math.max(64, Math.ceil(viewW / PX));
  const artH = Math.max(64, Math.ceil(viewH / PX));
  const [canvas, ctx] = makeCanvas(artW, artH);
  const rng = new HubRng(44927);

  const ax = Math.round(arena.x / PX);
  const ay = Math.round(arena.y / PX);
  const aw = Math.round(arena.w / PX);
  const ah = Math.round(arena.h / PX);

  const portal = items.find((i) => i.id === 'tether_portal');
  const westDoor = items.find((i) => i.id === 'door_menders');
  const eastDoor = items.find((i) => i.id === 'door_chorus');
  const southDoor = items.find((i) => i.id === 'door_harvest');

  // 1. Sub-deck abyss backdrop outside the Blind Spot room
  ctx.fillStyle = C.void;
  ctx.fillRect(0, 0, artW, artH);
  // Subtle structural girders in the dark void around the refuge
  for (let gx = 0; gx < artW; gx += 48) {
    ctx.fillStyle = C.panelBg;
    ctx.fillRect(gx, 0, 6, artH);
    ctx.fillStyle = C.outline;
    ctx.fillRect(gx + 6, 0, 1, artH);
  }
  for (let gy = 0; gy < artH; gy += 48) {
    ctx.fillStyle = C.panelBg;
    ctx.fillRect(0, gy, artW, 4);
  }

  // 2. Salvaged outer walls surrounding the room rectangle
  const wallT = 18; // art px (36 CSS px thick outer wall shell)
  const wx = Math.max(0, ax - wallT);
  const wy = Math.max(0, ay - wallT);
  const wr = Math.min(artW, ax + aw + wallT);
  const wb = Math.min(artH, ay + ah + wallT);
  const ww = wr - wx;
  const wh = wb - wy;

  // Solid base wall fill + thick dark exterior rim
  ctx.fillStyle = C.outline;
  ctx.fillRect(wx - 2, wy - 2, ww + 4, wh + 4);
  ctx.fillStyle = C.navy;
  ctx.fillRect(wx, wy, ww, wh);

  // Patchwork muted wall panels along North wall (calm backdrop)
  const panelColors = [C.panelBg, C.navy, C.floorPlate, C.warmSteel];
  for (let px = wx + 2; px < wr - 4; px += 22) {
    const pw = Math.min(20, wr - 4 - px);
    const col = rng.pick(panelColors);
    ctx.fillStyle = col;
    ctx.fillRect(px, wy + 2, pw, Math.max(4, ay - wy - 4));
    ctx.fillStyle = C.floorSeam;
    ctx.fillRect(px + pw, wy + 2, 1, Math.max(4, ay - wy - 4));
    // Subtle rivets
    ctx.fillStyle = C.gun;
    ctx.fillRect(px + 2, wy + 4, 1, 1);
    if (pw > 10) ctx.fillRect(px + pw - 3, wy + 4, 1, 1);
    // Occasional vent grill on north wall
    if (rng.next() < 0.25 && pw >= 12) {
      ctx.fillStyle = C.panelBg;
      ctx.fillRect(px + 3, wy + 6, pw - 6, 5);
      ctx.fillStyle = C.gun;
      ctx.fillRect(px + 3, wy + 8, pw - 6, 1);
    }
  }

  // Side & South wall patchwork ribs
  for (let py = ay; py < ay + ah; py += 20) {
    const ph = Math.min(18, ay + ah - py);
    // West wall
    ctx.fillStyle = rng.pick(panelColors);
    ctx.fillRect(wx + 2, py, Math.max(4, ax - wx - 4), ph);
    ctx.fillStyle = C.floorSeam;
    ctx.fillRect(wx + 2, py + ph, Math.max(4, ax - wx - 4), 1);
    // East wall (darker, leaning Chorus obsidian on lower/mid near east door)
    ctx.fillStyle =
      eastDoor && Math.abs(py - eastDoor.cy / PX) < 50
        ? rng.next() < 0.65
          ? C.chorusDeep
          : C.chorusMid
        : rng.pick(panelColors);
    ctx.fillRect(ax + aw + 2, py, Math.max(4, wr - (ax + aw) - 4), ph);
    ctx.fillStyle = C.floorSeam;
    ctx.fillRect(ax + aw + 2, py + ph, Math.max(4, wr - (ax + aw) - 4), 1);
  }
  for (let px = ax; px < ax + aw; px += 22) {
    const pw = Math.min(20, ax + aw - px);
    ctx.fillStyle = rng.pick(panelColors);
    ctx.fillRect(px, ay + ah + 2, pw, Math.max(4, wb - (ay + ah) - 4));
    ctx.fillStyle = C.floorSeam;
    ctx.fillRect(px + pw, ay + ah + 2, 1, Math.max(4, wb - (ay + ah) - 4));
  }

  // Horizontal salvaged pipes running along the North wall (muted teal + copper + bronze clamps)
  if (ay - wy >= 10) {
    ctx.fillStyle = C.outline;
    ctx.fillRect(wx + 2, wy + 5, ww - 4, 4);
    ctx.fillStyle = C.navy;
    ctx.fillRect(wx + 2, wy + 6, ww - 4, 2);
    ctx.fillStyle = C.outline;
    ctx.fillRect(wx + 2, wy + 10, ww - 4, 3);
    ctx.fillStyle = CABLE.copperShade;
    ctx.fillRect(wx + 2, wy + 11, ww - 4, 1);
    for (let px = wx + 18; px < wr - 18; px += 34) {
      ctx.fillStyle = CABLE.bronzeShade;
      ctx.fillRect(px, wy + 5, 3, 8);
      ctx.fillStyle = CABLE.bronzeMain;
      ctx.fillRect(px + 1, wy + 6, 1, 6);
    }
    // Hanging wall cable loops (skip wider zone behind enlarged Tether Portal overhang)
    for (let lx = ax + 24; lx < ax + aw - 44; lx += 58) {
      if (portal && Math.abs(lx + 16 - portal.cx / PX) < 52) continue;
      ctx.fillStyle = C.outline;
      drawPixelQuadCurve(ctx, lx, ay - 6, lx + 16, ay + 1, lx + 32, ay - 6, 1);
      ctx.fillStyle = rng.next() < 0.5 ? CABLE.copperShade : CABLE.bronzeShade;
      drawPixelQuadCurve(ctx, lx, ay - 7, lx + 16, ay, lx + 32, ay - 7, 1);
    }
  }

  // Scorch marks on North wall behind the Tether Portal
  if (portal) {
    const pcx = Math.round(portal.cx / PX);
    ditherEllipse(ctx, pcx, ay - 6, 40, 9, C.panelBg, 2);
    ditherEllipse(ctx, pcx, ay - 8, 24, 6, C.grime, 2);
  }

  // Rough outer room rim / bevel wrapping the exact playable floor boundary
  ctx.fillStyle = C.outline;
  ctx.fillRect(ax - 3, ay - 3, aw + 6, ah + 6);
  ctx.fillStyle = C.gun;
  ctx.fillRect(ax - 2, ay - 2, aw + 4, 2); // North bevel
  ctx.fillRect(ax - 2, ay - 2, 2, ah + 4); // West bevel
  ctx.fillStyle = C.gunDark;
  ctx.fillRect(ax - 2, ay + ah, aw + 4, 2); // South bevel
  ctx.fillRect(ax + aw, ay - 2, 2, ah + 4); // East bevel

  // Muted bronze corner reinforcement gussets
  const drawGusset = (gx: number, gy: number) => {
    ctx.fillStyle = CABLE.bronzeShade;
    ctx.fillRect(gx, gy, 5, 5);
    ctx.fillStyle = CABLE.bronzeMain;
    ctx.fillRect(gx + 1, gy + 1, 2, 2);
  };
  drawGusset(ax - 3, ay - 3);
  drawGusset(ax + aw - 2, ay - 3);
  drawGusset(ax - 3, ay + ah - 2);
  drawGusset(ax + aw - 2, ay + ah - 2);

  // Salvaged low-contrast pixel-font wall signs on North wall
  if (ay - wy >= 12) {
    const plaqueY = Math.max(wy + 2, ay - 13);
    if (aw >= 180) {
      drawWallPlaque(ctx, ax + Math.round(aw * 0.16), plaqueY, 'MED', C.gunDark, C.mender, C.slateTeal);
      drawWallPlaque(ctx, ax + Math.round(aw * 0.84), plaqueY, 'MESS', C.gunDark, C.ivoryShade, C.timberDim);
    }
    if (portal && aw >= 265) {
      const pcx = Math.round(portal.cx / PX);
      drawWallPlaque(ctx, pcx - 64, plaqueY, 'NO ENTRY', C.grime, C.brass, C.ochreDark);
      drawWallPlaque(ctx, pcx + 64, plaqueY, 'WATER', C.gunDark, C.ivoryShade, C.slateTeal);
    }
    if (westDoor && aw >= 260) {
      drawWallPlaque(
        ctx,
        ax + Math.round(aw * 0.12),
        ay + ah + 4,
        'BUNKS',
        C.grime,
        C.ivoryShade,
        C.olive
      );
    }
  }

  // Painted Harvest tally marks flanking South door on the outer rim wall
  if (southDoor && wb - (ay + ah) >= 10) {
    const sx = Math.round(southDoor.cx / PX);
    const ty = ay + ah + 5;
    ctx.fillStyle = C.gunLight;
    for (let group = 0; group < 2; group++) {
      const gx = group === 0 ? sx - 38 : sx + 26;
      for (let t = 0; t < 4; t++) {
        ctx.fillRect(gx + t * 2, ty, 1, 5);
      }
      drawPixelLine(ctx, gx - 1, ty + 4, gx + 7, ty + 1, 1);
    }
  }

  // 3. Calm Hub floor tiles inside exact playable arena rectangle (solid palette only)
  ctx.fillStyle = C.navy;
  ctx.fillRect(ax, ay, aw, ah);

  const tilesX = Math.ceil(aw / TILE);
  const tilesY = Math.ceil(ah / TILE);
  for (let ty = 0; ty < tilesY; ty++) {
    for (let tx = 0; tx < tilesX; tx++) {
      const sx = ax + tx * TILE;
      const sy = ay + ty * TILE;
      const tw = Math.min(TILE, ax + aw - sx);
      const th = Math.min(TILE, ay + ah - sy);
      const isPerimeter = tx === 0 || ty === 0 || tx === tilesX - 1 || ty === tilesY - 1;

      // Quiet, tight-value floor plates in the open center; slightly darker/varied at perimeter
      const roll = rng.next();
      const baseCol = isPerimeter
        ? roll < 0.45
          ? C.navy
          : roll < 0.8
          ? C.warmSteel
          : C.gunDark
        : roll < 0.54
        ? C.navy
        : roll < 0.9
        ? C.floorPlate
        : C.warmSteel;
      ctx.fillStyle = baseCol;
      ctx.fillRect(sx, sy, tw, th);

      // Low-contrast floor seam lines (#131A29 instead of harsh black)
      ctx.fillStyle = C.floorSeam;
      ctx.fillRect(sx, sy, tw, 1);
      ctx.fillRect(sx, sy, 1, th);

      // Subtle low-contrast top bevel on select tiles
      if (tw > 4 && th > 4 && (isPerimeter || (tx + ty) % 2 === 0)) {
        ctx.fillStyle = C.warmSteel;
        ctx.fillRect(sx + 1, sy + 1, tw - 2, 1);
      }

      // Fewer random dark repair squares (~half) and lower-contrast welded seams
      const patchRoll = rng.next();
      const patchThreshold = isPerimeter ? 0.1 : 0.055;
      if (patchRoll < patchThreshold && tw >= 12 && th >= 12) {
        const px = sx + 2 + rng.int(3);
        const py = sy + 2 + rng.int(3);
        const pw = 6 + rng.int(5);
        const ph = 5 + rng.int(5);
        ctx.fillStyle = C.floorSeam;
        ctx.fillRect(px - 1, py - 1, pw + 2, ph + 2);
        ctx.fillStyle = isPerimeter ? C.gunDark : C.warmSteel;
        ctx.fillRect(px, py, pw, ph);
        ctx.fillStyle = CABLE.bronzeDeep;
        ctx.fillRect(px, py, 1, 1);
        ctx.fillRect(px + pw - 1, py + ph - 1, 1, 1);
      } else if (patchRoll < (isPerimeter ? 0.28 : 0.14) && tw >= 10 && th >= 10) {
        // Soft low-contrast seam stitches
        ctx.fillStyle = C.warmSteel;
        for (let k = 2; k < tw - 2; k += 4) {
          ctx.fillRect(sx + k, sy + 7, 2, 1);
        }
      } else if (patchRoll < 0.32) {
        // Muted corner rivets
        ctx.fillStyle = C.floorSeam;
        ctx.fillRect(sx + 2, sy + 2, 1, 1);
        if (tw > 6 && th > 6) ctx.fillRect(sx + tw - 3, sy + th - 3, 1, 1);
      }

      // Loose rubble specks strictly near outer room corners
      const nearCorner =
        (tx <= 1 || tx >= tilesX - 2) && (ty <= 1 || ty >= tilesY - 2);
      if (nearCorner && rng.next() < 0.65) {
        for (let r = 0; r < 3; r++) {
          ctx.fillStyle = rng.next() < 0.5 ? C.grime : C.gun;
          ctx.fillRect(sx + 2 + rng.int(Math.max(1, tw - 4)), sy + 2 + rng.int(Math.max(1, th - 4)), 2, 1);
        }
      }
    }
  }

  // Slight interior rim shadow on north & west floor edges for grounded depth
  ditherRect(ctx, ax + 1, ay + 1, aw - 2, 4, C.panelBg, 2);
  ditherRect(ctx, ax + 1, ay + 1, 3, ah - 2, C.panelBg, 1);

  return canvas;
}

// ==================== DECALS, PATHS, APRON & CABLES ====================
interface CableCoverRect {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'plate' | 'grate';
  /** Orientation of the cable crossing under this cover (determines grate slat direction & cut-out notches). */
  horiz: boolean;
  /** Centerline coordinate of the cable entering/exiting this cover (y for horiz, x for vert). */
  cableAxis: number;
  variant?: 0 | 1;
}

function drawCableJunctionBox(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  accent: string,
  sidePort: 'left' | 'right' | 'top' | 'bottom' = 'top'
): void {
  ditherRect(ctx, cx - 4, cy - 2, 10, 8, CABLE.outline, 1);
  oRect(ctx, cx - 4, cy - 3, 9, 7, C.gunDark);
  ctx.fillStyle = C.gun;
  ctx.fillRect(cx - 3, cy - 2, 7, 5);
  ctx.fillStyle = C.gunLight;
  ctx.fillRect(cx - 3, cy - 2, 4, 1);
  // Subtle faction-tinted indicator pip (faction identity kept at the ends only)
  ctx.fillStyle = accent;
  ctx.fillRect(cx - 1, cy, 3, 2);
  // 1px muted bronze rivets & grime corners
  ctx.fillStyle = CABLE.bronzeShade;
  ctx.fillRect(cx - 3, cy + 2, 1, 1);
  ctx.fillRect(cx + 3, cy + 2, 1, 1);
  ctx.fillStyle = CABLE.grimeDark;
  ctx.fillRect(cx + 3, cy - 2, 1, 1);
  // Recessed port collar aligned to the thinner 3-art-px cable
  ctx.fillStyle = CABLE.bronzeShade;
  if (sidePort === 'right') {
    ctx.fillRect(cx + 4, cy - 1, 2, 3);
    ctx.fillStyle = CABLE.copperShade;
    ctx.fillRect(cx + 4, cy + 1, 2, 1);
  } else if (sidePort === 'left') {
    ctx.fillRect(cx - 6, cy - 1, 2, 3);
    ctx.fillStyle = CABLE.copperShade;
    ctx.fillRect(cx - 6, cy + 1, 2, 1);
  } else if (sidePort === 'top') {
    ctx.fillRect(cx - 1, cy - 5, 3, 2);
    ctx.fillStyle = CABLE.copperShade;
    ctx.fillRect(cx + 1, cy - 5, 1, 2);
  } else {
    ctx.fillRect(cx - 1, cy + 3, 3, 2);
    ctx.fillStyle = CABLE.copperShade;
    ctx.fillRect(cx + 1, cy + 3, 1, 2);
  }
}

function drawPortalPowerPort(ctx: CanvasRenderingContext2D, cx: number, topY: number): void {
  const pw = 22;
  const ph = 8;
  const px = Math.round(cx - pw / 2);
  const py = Math.round(topY);
  ditherRect(ctx, px, py + ph, pw + 1, 1, CABLE.outline, 2);
  oRect(ctx, px, py, pw, ph, C.gunDark);
  // Subtle broken steel rim instead of a bright top edge
  ctx.fillStyle = C.gun;
  ctx.fillRect(px + 1, py + 1, pw - 2, 1);
  ctx.fillRect(px + 1, py + ph - 2, pw - 2, 1);
  // Muted bronze corner rivets (no bright brass)
  ctx.fillStyle = CABLE.bronzeShade;
  ctx.fillRect(px + 1, py + 1, 1, 1);
  ctx.fillRect(px + pw - 2, py + 1, 1, 1);
  ctx.fillRect(px + 1, py + ph - 2, 1, 1);
  ctx.fillRect(px + pw - 2, py + ph - 2, 1, 1);
  // Toned-down worn bronze label so port does not compete with the Tether Portal
  drawPixelText(ctx, 'PWR', Math.round(cx - 5.5), py + 2, CABLE.bronzeMain);
  // Subtle dirt specks
  ctx.fillStyle = CABLE.grimeDark;
  ctx.fillRect(px + 3, py + ph - 2, 1, 1);
  ctx.fillRect(px + pw - 4, py + 2, 1, 1);
  // Socket lip matching the muted bronze+copper trunk
  ctx.fillStyle = CABLE.outline;
  ctx.fillRect(cx - 3, py + ph - 1, 6, 2);
  ctx.fillStyle = CABLE.bronzeShade;
  ctx.fillRect(cx - 2, py + ph - 1, 2, 1);
  ctx.fillStyle = CABLE.copperShade;
  ctx.fillRect(cx, py + ph - 1, 2, 1);
}

/** Deterministic dirt/dust flecks hugging clamps, plates, and bends (solid palette only). */
function drawCableGrimeCluster(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  horizontalCable: boolean,
  offset: number,
  seed: number
): void {
  const h = ((seed * 37 + cx * 13 + cy * 29) & 0xff);
  const col = h % 3 === 0 ? C.grime : CABLE.grimeDark;
  ctx.fillStyle = col;
  if (horizontalCable) {
    ctx.fillRect(cx - offset, cy + (h % 2 === 0 ? 1 : -1), 1, 1);
    ctx.fillRect(cx + offset, cy + (h % 3 === 0 ? -1 : 1), 1, 1);
    if ((h & 3) === 0) ctx.fillRect(cx - offset - 1, cy + 2, 1, 1);
    if ((h & 5) === 1) ctx.fillRect(cx + offset + 1, cy - 2, 1, 1);
  } else {
    ctx.fillRect(cx + (h % 2 === 0 ? 1 : -1), cy - offset, 1, 1);
    ctx.fillRect(cx + (h % 3 === 0 ? -1 : 1), cy + offset, 1, 1);
    if ((h & 3) === 0) ctx.fillRect(cx + 2, cy - offset - 1, 1, 1);
    if ((h & 5) === 1) ctx.fillRect(cx - 2, cy + offset + 1, 1, 1);
  }
}

/** Scaled-down dark-steel bolted cover plate (6-8 art px wide, muted bronze rivets) crossing the cable. */
function drawCableRamp(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  horizontalCable: boolean,
  withPatina = false
): void {
  drawCableGrimeCluster(ctx, cx, cy, horizontalCable, 3, cx + cy);
  if (horizontalCable) {
    ditherRect(ctx, cx - 2, cy + 4, 5, 1, CABLE.outline, 2);
    oRect(ctx, cx - 2, cy - 3, 4, 7, C.gunDark);
    ctx.fillStyle = C.gun;
    ctx.fillRect(cx - 1, cy - 2, 2, 5);
    ctx.fillStyle = C.gunLight;
    ctx.fillRect(cx - 1, cy - 2, 1, 1);
    // Muted bronze rivets (replaces bright yellow/ivory)
    ctx.fillStyle = CABLE.bronzeShade;
    ctx.fillRect(cx - 1, cy - 2, 1, 1);
    ctx.fillRect(cx, cy + 2, 1, 1);
    if (withPatina) {
      ctx.fillStyle = CABLE.patina;
      ctx.fillRect(cx, cy - 1, 1, 1);
    }
    ctx.fillStyle = CABLE.grimeDark;
    ctx.fillRect(cx - 1, cy + 1, 1, 1);
  } else {
    ditherRect(ctx, cx - 3, cy + 3, 8, 1, CABLE.outline, 2);
    oRect(ctx, cx - 3, cy - 2, 7, 4, C.gunDark);
    ctx.fillStyle = C.gun;
    ctx.fillRect(cx - 2, cy - 1, 5, 2);
    ctx.fillStyle = C.gunLight;
    ctx.fillRect(cx - 2, cy - 1, 2, 1);
    // Muted bronze rivets
    ctx.fillStyle = CABLE.bronzeShade;
    ctx.fillRect(cx - 2, cy - 1, 1, 1);
    ctx.fillRect(cx + 2, cy, 1, 1);
    if (withPatina) {
      ctx.fillStyle = CABLE.patina;
      ctx.fillRect(cx + 1, cy - 1, 1, 1);
    }
    ctx.fillStyle = CABLE.grimeDark;
    ctx.fillRect(cx, cy, 1, 1);
  }
}

/** Compact dark-steel floor clamp/staple with muted rivets & optional 1px patina speck. */
function drawCableClamp(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  horizontalCable: boolean,
  withPatina = false
): void {
  drawCableGrimeCluster(ctx, cx, cy, horizontalCable, 2, cx * 3 + cy);
  if (horizontalCable) {
    ctx.fillStyle = CABLE.outline;
    ctx.fillRect(cx, cy - 3, 1, 7);
    ctx.fillStyle = C.gun;
    ctx.fillRect(cx, cy - 2, 1, 5);
    ctx.fillStyle = CABLE.bronzeShade;
    ctx.fillRect(cx, cy - 2, 1, 1);
    ctx.fillStyle = withPatina ? CABLE.patina : C.gunDark;
    ctx.fillRect(cx, cy + 2, 1, 1);
    ctx.fillStyle = C.gunDark;
    ctx.fillRect(cx, cy - 3, 1, 1);
    ctx.fillRect(cx, cy + 3, 1, 1);
  } else {
    ctx.fillStyle = CABLE.outline;
    ctx.fillRect(cx - 3, cy, 7, 1);
    ctx.fillStyle = C.gun;
    ctx.fillRect(cx - 2, cy, 5, 1);
    ctx.fillStyle = CABLE.bronzeShade;
    ctx.fillRect(cx - 2, cy, 1, 1);
    ctx.fillStyle = withPatina ? CABLE.patina : C.gunDark;
    ctx.fillRect(cx + 2, cy, 1, 1);
    ctx.fillStyle = C.gunDark;
    ctx.fillRect(cx - 3, cy, 1, 1);
    ctx.fillRect(cx + 3, cy, 1, 1);
  }
}

/** Compact dark-steel corner bracket plate (5x5 art px, muted bronze bolt, rare patina). */
function drawCableElbowBracket(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  withPatina = false
): void {
  ditherRect(ctx, cx - 2, cy - 1, 6, 5, CABLE.outline, 1);
  oRect(ctx, cx - 2, cy - 2, 5, 5, C.gunDark);
  ctx.fillStyle = C.gun;
  ctx.fillRect(cx - 1, cy - 1, 3, 3);
  ctx.fillStyle = CABLE.bronzeShade;
  ctx.fillRect(cx, cy, 1, 1);
  ctx.fillStyle = CABLE.grimeDark;
  ctx.fillRect(cx + 1, cy + 1, 1, 1);
  if (withPatina) {
    ctx.fillStyle = CABLE.patina;
    ctx.fillRect(cx - 1, cy + 1, 1, 1);
  }
  ctx.fillStyle = CABLE.outline;
  ctx.fillRect(cx - 2, cy - 2, 1, 1);
  ctx.fillRect(cx + 2, cy - 2, 1, 1);
  ctx.fillRect(cx - 2, cy + 2, 1, 1);
  ctx.fillRect(cx + 2, cy + 2, 1, 1);
}

/** Tiny hand-laid spare slack loop coiled beside a clamp or junction in muted bronze/copper. */
function drawSlackLoop(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  below: boolean
): void {
  const dir = below ? 1 : -1;
  // Compact 6x5 art-px loop tucked off the main cable edge
  const lx = cx - 3;
  const ly = below ? cy + 2 : cy - 6;
  ctx.fillStyle = CABLE.outline;
  ctx.fillRect(lx, ly, 7, 5);
  ctx.fillStyle = C.void;
  ctx.fillRect(lx + 2, ly + 2, 3, 1);
  // Tarnished bronze outer band (shade + main, only 1px highlight)
  ctx.fillStyle = CABLE.bronzeShade;
  ctx.fillRect(lx + 1, below ? ly + 3 : ly + 1, 5, 1);
  ctx.fillStyle = CABLE.bronzeMain;
  ctx.fillRect(lx + 2, below ? ly + 3 : ly + 1, 3, 1);
  ctx.fillStyle = CABLE.bronzeHi;
  ctx.fillRect(lx + 3, below ? ly + 3 : ly + 1, 1, 1);
  // Oxidized copper loop legs
  ctx.fillStyle = CABLE.copperShade;
  ctx.fillRect(lx + 1, ly + 1, 1, 3);
  ctx.fillRect(lx + 5, ly + 1, 1, 3);
  ctx.fillStyle = CABLE.copperMain;
  ctx.fillRect(lx + 1, ly + 2, 1, 1);
  ctx.fillRect(lx + 5, ly + 2, 1, 1);
  // Dust speck + dark-steel zip tie at coil neck
  ctx.fillStyle = CABLE.grimeDark;
  ctx.fillRect(lx + 4, below ? ly + 3 : ly + 1, 1, 1);
  ctx.fillStyle = C.gun;
  ctx.fillRect(cx, cy + dir, 1, 1);
}

/**
 * Draws a thinner 2-3 art px wide worn, twisted-pair bronze + copper cable along a single
 * axis-aligned segment. Uses shade and main tones across the body, with sparse single-pixel
 * highlights (<= 1 in ~6, never a continuous edge) and dusty grime specks.
 * When `dimmed` is true, uses the darkest tones of the same palette for under-floor grates.
 */
function drawThinCableSegment(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  dimmed = false
): void {
  const horiz = y0 === y1;
  const ix0 = Math.round(x0);
  const iy0 = Math.round(y0);
  const ix1 = Math.round(x1);
  const iy1 = Math.round(y1);

  const bronzeMain = dimmed ? CABLE.bronzeDeep : CABLE.bronzeMain;
  const bronzeShade = dimmed ? CABLE.bronzeDeep : CABLE.bronzeShade;
  const bronzeCenter = dimmed ? CABLE.bronzeShade : CABLE.bronzeMain;
  const copperMain = dimmed ? CABLE.copperDeep : CABLE.copperMain;
  const copperShade = dimmed ? CABLE.copperDeep : CABLE.copperShade;
  const copperCenter = dimmed ? CABLE.copperShade : CABLE.copperMain;

  const pickCoreColor = (pos: number, axis: number, lane: -1 | 0 | 1): string => {
    const m = ((pos % 6) + 6) % 6;
    const swap = m >= 3;
    const h = ((pos * 73 + axis * 31 + (lane + 1) * 17) & 0xff);

    // Sparse dirt / worn soot pixels (more common on outer lower edge & worn pockets)
    if (!dimmed) {
      const wornPocket = ((pos + axis) & 31) < 3;
      if (wornPocket && (h % 3 === 0)) return C.grime;
      if (h % 23 === 0) return CABLE.grimeDark;
      if (h % 19 === 0 && lane === 1) return C.grime;
    } else if (h % 11 === 0) {
      return CABLE.grimeDark;
    }

    if (lane === 0) {
      // Sparse single-pixel glint on the center twist (<= 1 per 6-12 px, never adjacent, never under grates)
      const cell = Math.floor(pos / 3);
      const cellHash = ((cell * 17 + axis * 11) & 0x7);
      if (!dimmed && m === 1 && cellHash === 2) return CABLE.bronzeHi;
      if (!dimmed && m === 4 && cellHash === 5) return CABLE.copperHi;
      if (m === 0 || m === 3) return swap ? copperShade : bronzeShade;
      return swap ? bronzeCenter : copperCenter;
    }

    if (lane === -1) {
      // Top/left edge: strictly shade + main tones (no continuous bright edge)
      if (swap) return m === 4 && (h & 1) === 0 ? copperMain : copperShade;
      return m === 1 && (h & 1) === 0 ? bronzeMain : bronzeShade;
    }

    // Bottom/right edge: leans darker with occasional main fleck
    if (swap) return m === 3 && (h % 3 === 0) ? bronzeMain : bronzeShade;
    return m === 0 && (h % 3 === 0) ? copperMain : copperShade;
  };

  if (horiz) {
    const minX = Math.min(ix0, ix1);
    const maxX = Math.max(ix0, ix1);
    const len = maxX - minX + 1;
    // Solid low-density floor contact shadow strip (only on exposed surface segments)
    if (!dimmed) {
      ditherRect(ctx, minX, iy0 + 3, len, 1, CABLE.outline, 2);
    }
    // 1px #0B1020 outline hugging the 3-art-px twisted pair
    ctx.fillStyle = CABLE.outline;
    drawPixelLine(ctx, minX, iy0 - 2, maxX, iy0 - 2, 1);
    drawPixelLine(ctx, minX, iy0 + 2, maxX, iy0 + 2, 1);
    // 3-art-px worn twisted bronze + copper core
    for (let px = minX; px <= maxX; px++) {
      ctx.fillStyle = pickCoreColor(px, iy0, -1);
      ctx.fillRect(px, iy0 - 1, 1, 1);
      ctx.fillStyle = pickCoreColor(px, iy0, 0);
      ctx.fillRect(px, iy0, 1, 1);
      ctx.fillStyle = pickCoreColor(px, iy0, 1);
      ctx.fillRect(px, iy0 + 1, 1, 1);
    }
  } else {
    const minY = Math.min(iy0, iy1);
    const maxY = Math.max(iy0, iy1);
    const len = maxY - minY + 1;
    if (!dimmed) {
      ditherRect(ctx, ix0 + 3, minY, 1, len, CABLE.outline, 2);
    }
    ctx.fillStyle = CABLE.outline;
    drawPixelLine(ctx, ix0 - 2, minY, ix0 - 2, maxY, 1);
    drawPixelLine(ctx, ix0 + 2, minY, ix0 + 2, maxY, 1);
    for (let py = minY; py <= maxY; py++) {
      ctx.fillStyle = pickCoreColor(py, ix0, -1);
      ctx.fillRect(ix0 - 1, py, 1, 1);
      ctx.fillStyle = pickCoreColor(py, ix0, 0);
      ctx.fillRect(ix0, py, 1, 1);
      ctx.fillStyle = pickCoreColor(py, ix0, 1);
      ctx.fillRect(ix0 + 1, py, 1, 1);
    }
  }
}

/** Draws an opaque bolted steel patch hiding the cable underneath, with small entry/exit cut-out notches. */
function drawPlateDiveCover(ctx: CanvasRenderingContext2D, cov: CableCoverRect): void {
  const { x, y, w, h, horiz, cableAxis } = cov;
  const body = cov.variant === 1 ? C.gunDark : C.panelBg;
  // Crisp flat shadow offset right/down (solid #0B1020 dither)
  ditherRect(ctx, x + 1, y + h, w, 1, CABLE.outline, 2);
  ditherRect(ctx, x + w, y + 1, 1, h, CABLE.outline, 2);
  // Opaque bolted steel plate (recedes 1 step into floor)
  oRect(ctx, x, y, w, h, body);
  ctx.fillStyle = C.warmSteel;
  ctx.fillRect(x + 1, y + 1, w - 2, 1);
  ctx.fillRect(x + 1, y + 1, 1, h - 2);
  ctx.fillStyle = C.gun;
  ctx.fillRect(x + 2, y + 1, Math.min(4, Math.max(1, w - 6)), 1);
  // Internal patched seam line
  ctx.fillStyle = CABLE.outline;
  if (w >= 26) ctx.fillRect(x + Math.floor(w * 0.52), y + 1, 1, h - 2);
  // Grime dust specks across plate surface
  ctx.fillStyle = CABLE.grimeDark;
  ctx.fillRect(x + 4, y + h - 3, 2, 1);
  if (w >= 20) ctx.fillRect(x + w - 7, y + 3, 2, 1);
  // 1px muted bronze corner rivets
  ctx.fillStyle = CABLE.bronzeDeep;
  ctx.fillRect(x + 2, y + 2, 1, 1);
  ctx.fillRect(x + w - 3, y + 2, 1, 1);
  ctx.fillRect(x + 2, y + h - 3, 1, 1);
  ctx.fillRect(x + w - 3, y + h - 3, 1, 1);

  // Small dark cut-out holes/notches at entry & exit + dust pixels right at the lip
  if (horiz) {
    const cy = Math.round(cableAxis);
    ctx.fillStyle = C.void;
    ctx.fillRect(x - 1, cy - 2, 2, 5);
    ctx.fillRect(x + w - 1, cy - 2, 2, 5);
    ctx.fillStyle = CABLE.outline;
    ctx.fillRect(x, cy - 3, 1, 1);
    ctx.fillRect(x, cy + 3, 1, 1);
    ctx.fillRect(x + w - 1, cy - 3, 1, 1);
    ctx.fillRect(x + w - 1, cy + 3, 1, 1);
    ctx.fillStyle = CABLE.grimeDark;
    ctx.fillRect(x - 2, cy + 1, 1, 1);
    ctx.fillRect(x - 3, cy - 1, 1, 1);
    ctx.fillRect(x + w + 1, cy + 1, 1, 1);
    ctx.fillRect(x + w + 2, cy - 1, 1, 1);
  } else {
    const cx = Math.round(cableAxis);
    ctx.fillStyle = C.void;
    ctx.fillRect(cx - 2, y - 1, 5, 2);
    ctx.fillRect(cx - 2, y + h - 1, 5, 2);
    ctx.fillStyle = CABLE.outline;
    ctx.fillRect(cx - 3, y, 1, 1);
    ctx.fillRect(cx + 3, y, 1, 1);
    ctx.fillRect(cx - 3, y + h - 1, 1, 1);
    ctx.fillRect(cx + 3, y + h - 1, 1, 1);
    ctx.fillStyle = CABLE.grimeDark;
    ctx.fillRect(cx + 1, y - 2, 1, 1);
    ctx.fillRect(cx - 1, y - 3, 1, 1);
    ctx.fillRect(cx + 1, y + h + 1, 1, 1);
    ctx.fillRect(cx - 1, y + h + 2, 1, 1);
  }
}

/**
 * Draws a recessed floor grate (solid palette colors only, zero transparency):
 * near-black void duct -> darkest muted bronze/copper cable -> opaque dark-steel grate bars.
 */
function drawFloorGrateCover(ctx: CanvasRenderingContext2D, cov: CableCoverRect): void {
  const { x, y, w, h, horiz, cableAxis } = cov;
  // Recessed dark void frame
  oRect(ctx, x, y, w, h, C.void);

  // Darkest muted cable visible running inside the duct cavity
  if (horiz) {
    drawThinCableSegment(ctx, x + 1, cableAxis, x + w - 2, cableAxis, true);
  } else {
    drawThinCableSegment(ctx, cableAxis, y + 1, cableAxis, y + h - 2, true);
  }

  // Solid opaque dark-steel grate slats drawn OVER the dimmed cable
  if (horiz) {
    for (let gx = x + 3; gx <= x + w - 4; gx += 4) {
      ctx.fillStyle = CABLE.outline;
      ctx.fillRect(gx - 1, y + 1, 3, h - 2);
      ctx.fillStyle = C.gunDark;
      ctx.fillRect(gx, y + 1, 1, h - 2);
      ctx.fillStyle = C.gun;
      ctx.fillRect(gx, y + 1, 1, 3);
    }
    // Thin longitudinal cross-bar
    ctx.fillStyle = C.gunDark;
    ctx.fillRect(x + 1, y + 2, w - 2, 1);
    ctx.fillRect(x + 1, y + h - 3, w - 2, 1);
  } else {
    for (let gy = y + 3; gy <= y + h - 4; gy += 4) {
      ctx.fillStyle = CABLE.outline;
      ctx.fillRect(x + 1, gy - 1, w - 2, 3);
      ctx.fillStyle = C.gunDark;
      ctx.fillRect(x + 1, gy, w - 2, 1);
      ctx.fillStyle = C.gun;
      ctx.fillRect(x + 1, gy, 3, 1);
    }
    ctx.fillStyle = C.gunDark;
    ctx.fillRect(x + 2, y + 1, 1, h - 2);
    ctx.fillRect(x + w - 3, y + 1, 1, h - 2);
  }

  // Outer dark steel lip & muted bronze 1px corner bolts
  ctx.fillStyle = C.gun;
  ctx.fillRect(x, y, w, 1);
  ctx.fillRect(x, y, 1, h);
  ctx.fillStyle = C.gunDark;
  ctx.fillRect(x, y + h - 1, w, 1);
  ctx.fillRect(x + w - 1, y, 1, h);
  ctx.fillStyle = CABLE.bronzeShade;
  ctx.fillRect(x + 1, y + 1, 1, 1);
  ctx.fillRect(x + w - 2, y + 1, 1, 1);
  ctx.fillRect(x + 1, y + h - 2, 1, 1);
  ctx.fillRect(x + w - 2, y + h - 2, 1, 1);
}

/** Samples integer art-pixel points along an axis-aligned polyline (ordered start -> end). */
function sampleOrthoPoints(
  waypoints: ReadonlyArray<{ x: number; y: number }>,
  stepArtPx = 2
): Array<{ x: number; y: number }> {
  const out: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < waypoints.length - 1; i++) {
    const a = waypoints[i];
    const b = waypoints[i + 1];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.max(Math.abs(dx), Math.abs(dy));
    const steps = Math.max(1, Math.ceil(len / stepArtPx));
    for (let s = i === 0 ? 0 : 1; s <= steps; s++) {
      const t = s / steps;
      out.push({
        x: Math.round(a.x + dx * t),
        y: Math.round(a.y + dy * t),
      });
    }
  }
  return out;
}

function pointVisibility(
  x: number,
  y: number,
  covers: readonly CableCoverRect[]
): CablePointVis {
  for (let i = 0; i < covers.length; i++) {
    const cov = covers[i];
    if (x >= cov.x && x < cov.x + cov.w && y >= cov.y && y < cov.y + cov.h) {
      return cov.kind;
    }
  }
  return 'open';
}

function isInsideCover(x: number, y: number, covers: readonly CableCoverRect[], pad = 3): boolean {
  for (let i = 0; i < covers.length; i++) {
    const cov = covers[i];
    if (x >= cov.x - pad && x <= cov.x + cov.w + pad && y >= cov.y - pad && y <= cov.y + cov.h + pad) {
      return true;
    }
  }
  return false;
}

/** Draws a thin meandering Manhattan cable path with uneven clamps, small cover plates, elbows & slack. */
function drawThinManhattanCablePath(
  ctx: CanvasRenderingContext2D,
  waypoints: ReadonlyArray<{ x: number; y: number }>,
  covers: readonly CableCoverRect[],
  clampSeed: number
): void {
  // Pass 1: thin twisted-pair floor segments
  for (let i = 0; i < waypoints.length - 1; i++) {
    const a = waypoints[i];
    const b = waypoints[i + 1];
    drawThinCableSegment(ctx, a.x, a.y, b.x, b.y, false);
  }

  // Pass 2: compact dark-steel corner brackets at right-angle bends (rare 1px patina)
  for (let i = 1; i < waypoints.length - 1; i++) {
    const prev = waypoints[i - 1];
    const cur = waypoints[i];
    const next = waypoints[i + 1];
    if (isInsideCover(cur.x, cur.y, covers, 2)) continue;
    const lenA = Math.abs(cur.x - prev.x) + Math.abs(cur.y - prev.y);
    const lenB = Math.abs(next.x - cur.x) + Math.abs(next.y - cur.y);
    if (lenA >= 6 && lenB >= 6) {
      drawCableElbowBracket(ctx, cur.x, cur.y, (i + clampSeed) % 3 === 0);
    }
  }

  // Pass 3: uneven hand-laid clamps & compact cover plates (6-8px wide) on exposed spans
  const clampSteps = [19, 31, 24, 38, 22, 34];
  let stepIdx = clampSeed;
  for (let i = 0; i < waypoints.length - 1; i++) {
    const a = waypoints[i];
    const b = waypoints[i + 1];
    const horiz = a.y === b.y;
    const len = horiz ? Math.abs(b.x - a.x) : Math.abs(b.y - a.y);
    const dir = horiz ? Math.sign(b.x - a.x) : Math.sign(b.y - a.y);
    if (len < 22) continue;

    let d = 14 + (clampSeed % 7);
    let count = 0;
    while (d <= len - 12) {
      const px = horiz ? a.x + dir * d : a.x;
      const py = horiz ? a.y : a.y + dir * d;
      if (!isInsideCover(px, py, covers, 5)) {
        const withPatina = (count + clampSeed) % 4 === 1;
        if (count % 2 === 1 && len >= 42) {
          drawCableRamp(ctx, px, py, horiz, withPatina);
        } else {
          drawCableClamp(ctx, px, py, horiz, withPatina);
        }
      }
      d += clampSteps[stepIdx % clampSteps.length];
      stepIdx++;
      count++;
    }
  }
}

function drawCentralSplitterPlate(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
  ditherRect(ctx, cx - 5, cy - 3, 12, 9, CABLE.outline, 1);
  oRect(ctx, cx - 5, cy - 4, 10, 8, C.gunDark);
  ctx.fillStyle = C.gun;
  ctx.fillRect(cx - 4, cy - 3, 8, 6);
  // Muted bronze rivets in corners (replaces bright yellow hazard marks)
  ctx.fillStyle = CABLE.bronzeShade;
  ctx.fillRect(cx - 4, cy - 3, 1, 1);
  ctx.fillRect(cx + 3, cy - 3, 1, 1);
  ctx.fillRect(cx - 4, cy + 2, 1, 1);
  ctx.fillRect(cx + 3, cy + 2, 1, 1);
  ctx.fillStyle = CABLE.patina;
  ctx.fillRect(cx + 3, cy - 2, 1, 1);
  // Oxidized bronze + copper junction core
  ctx.fillStyle = CABLE.bronzeShade;
  ctx.fillRect(cx - 2, cy - 1, 2, 2);
  ctx.fillStyle = CABLE.bronzeMain;
  ctx.fillRect(cx - 2, cy - 1, 1, 1);
  ctx.fillStyle = CABLE.copperShade;
  ctx.fillRect(cx, cy - 1, 2, 2);
  ctx.fillStyle = CABLE.copperMain;
  ctx.fillRect(cx + 1, cy - 1, 1, 1);
  ctx.fillStyle = CABLE.grimeDark;
  ctx.fillRect(cx - 3, cy + 2, 1, 1);
}

function bakeDecalsAndCables(
  arena: ArenaRect,
  items: readonly HubInteractableInstance[]
): { canvas: HTMLCanvasElement; cables: HubCablePath[]; wallAnims: HubEnvironmentData['wallAnims'] } {
  const aw = Math.max(32, Math.round(arena.w / PX));
  const ah = Math.max(32, Math.round(arena.h / PX));
  const [canvas, ctx] = makeCanvas(aw, ah);
  const rng = new HubRng(91203);

  const toLocal = (wx: number, wy: number) => ({
    x: Math.round((wx - arena.x) / PX),
    y: Math.round((wy - arena.y) / PX),
  });

  const portal = items.find((i) => i.id === 'tether_portal');
  const collections = items.find((i) => i.id === 'collections');
  const upgrades = items.find((i) => i.id === 'upgrades');
  const archive = items.find((i) => i.id === 'archive');
  const lockers = items.find((i) => i.id === 'lockers');
  const westDoor = items.find((i) => i.id === 'door_menders');
  const eastDoor = items.find((i) => i.id === 'door_chorus');
  const southDoor = items.find((i) => i.id === 'door_harvest');

  const cxRoom = Math.round(aw / 2);
  const laneY = Math.round(ah / 2) + 6;

  // 1. Cleaner Med-Bay floor strip (NW corner, calmed 1 step)
  const medW = Math.min(72, Math.round(aw * 0.18));
  const medH = Math.min(48, Math.round(ah * 0.2));
  if (aw >= 260 && ah >= 180) {
    ditherRect(ctx, 8, 8, medW, medH, C.navy, 2);
    ctx.fillStyle = C.slateTeal;
    ctx.fillRect(8, 8 + medH - 1, medW, 1);
    ctx.fillRect(8 + medW - 1, 8, 1, medH);
  }

  // 2. Subtle worn walkways (quieter open center, readable lanes)
  ditherRect(ctx, 10, laneY - 11, aw - 20, 22, C.floorSeam, 1);
  ditherRect(ctx, cxRoom - 12, 36, 24, ah - 46, C.floorSeam, 1);
  ditherEllipse(ctx, cxRoom, laneY, 22, 16, C.floorSeam, 1);

  const drawInteractablePad = (
    px: number,
    py: number,
    pw: number,
    ph: number,
    rimColor: string,
    boltColor: string
  ) => {
    ditherRect(ctx, px + 1, py + ph, pw, 1, C.outline, 2);
    oRect(ctx, px, py, pw, ph, C.padPlate, C.outline);
    // 1px lighter top-left edge & 1px darker bottom-right shade
    ctx.fillStyle = rimColor;
    ctx.fillRect(px, py, pw, 1);
    ctx.fillRect(px, py, 1, ph);
    ctx.fillStyle = C.navy;
    ctx.fillRect(px + 1, py + ph - 1, pw - 1, 1);
    ctx.fillRect(px + pw - 1, py + 1, 1, ph - 1);
    // Subtle inner panel seam & corner bolts
    ctx.fillStyle = C.steelMid;
    ctx.fillRect(px + 2, py + 2, pw - 4, 1);
    ctx.fillStyle = boltColor;
    ctx.fillRect(px + 2, py + 2, 1, 1);
    ctx.fillRect(px + pw - 3, py + 2, 1, 1);
    ctx.fillRect(px + 2, py + ph - 3, 1, 1);
    ctx.fillRect(px + pw - 3, py + ph - 3, 1, 1);
  };

  if (collections) {
    const cl = toLocal(collections.cx, collections.cy);
    drawPixelLine(ctx, cxRoom, laneY - 4, cl.x, cl.y + 12, 1, 2);
    drawInteractablePad(cl.x - 16, cl.y - 11, 32, 24, C.gunTrim, C.brass);
  }
  if (upgrades) {
    const ul = toLocal(upgrades.cx, upgrades.cy);
    drawInteractablePad(ul.x - 16, ul.y - 11, 32, 24, C.gunTrim, C.menderCyan);
  }
  if (archive) {
    const al = toLocal(archive.cx, archive.cy);
    drawInteractablePad(al.x - 16, al.y - 12, 32, 28, C.gunTrim, C.menderCyan);
  }
  if (lockers) {
    const ll = toLocal(lockers.cx, lockers.cy);
    drawInteractablePad(ll.x - 19, ll.y - 13, 38, 28, C.gunTrim, C.brass);
  }

  // 3. Faction door floor moods + clear threshold pads (NO gradients — flat Bayer pixel dither)
  const wallAnims: HubEnvironmentData['wallAnims'] = [];

  if (westDoor) {
    const wd = toLocal(westDoor.cx, westDoor.cy);
    // Warm amber/gold Menders light pools cast on floor
    ditherEllipse(ctx, wd.x + 18, wd.y, 28, 26, C.brassDark, 1);
    ditherEllipse(ctx, wd.x + 10, wd.y, 14, 16, C.brass, 1);
    // Distinct bolted threshold pad right in front of Menders doorway
    drawInteractablePad(wd.x + 5, wd.y - 22, 18, 44, C.mender, C.brass);
    // Cushions (flat decor, no collider) tucked off to side
    oRect(ctx, wd.x + 6, wd.y - 34, 8, 6, C.olive);
    ctx.fillStyle = C.brass;
    ctx.fillRect(wd.x + 7, wd.y - 33, 2, 2);
    oRect(ctx, wd.x + 6, wd.y + 28, 8, 6, C.menderDim);
    ctx.fillStyle = C.ivory;
    ctx.fillRect(wd.x + 8, wd.y + 30, 3, 2);
    // Shimmering wall-edge teal light pips
    wallAnims.push(
      { x: snapPx(arena.x + 12), y: snapPx(westDoor.cy - 64), w: 4, h: 4, color: C.menderIce, altColor: C.mender, rate: 2, phase: 0 },
      { x: snapPx(arena.x + 12), y: snapPx(westDoor.cy + 60), w: 4, h: 4, color: C.menderIce, altColor: C.mender, rate: 2, phase: 1 }
    );
  }

  if (eastDoor) {
    const ed = toLocal(eastDoor.cx, eastDoor.cy);
    // Cold dark Chorus-Bound floor patch
    ditherEllipse(ctx, ed.x - 18, ed.y, 30, 32, C.panelBg, 2);
    ditherEllipse(ctx, ed.x - 12, ed.y, 18, 22, C.chorusDeep, 2);
    // Distinct bolted threshold pad right in front of Chorus-Bound doorway
    drawInteractablePad(ed.x - 23, ed.y - 22, 18, 44, C.chorusLilac, C.chorusSilver);
    ctx.fillStyle = C.chorusDark;
    ctx.fillRect(ed.x - 14, ed.y - 22, 1, 8);
    ctx.fillRect(ed.x - 14, ed.y + 14, 1, 8);
    wallAnims.push(
      { x: snapPx(arena.x + arena.w - 14), y: snapPx(eastDoor.cy - 58), w: 4, h: 8, color: C.chorusMagenta, altColor: C.chorusIndigo, rate: 3, phase: 0 },
      { x: snapPx(arena.x + arena.w - 14), y: snapPx(eastDoor.cy + 50), w: 4, h: 8, color: C.chorusLilac, altColor: C.chorusDark, rate: 2, phase: 1 }
    );
  }

  if (southDoor) {
    const sd = toLocal(southDoor.cx, southDoor.cy);
    // Distinct bolted threshold pad right in front of Harvest doorway
    drawInteractablePad(sd.x - 24, sd.y - 20, 48, 17, C.yellow, C.orange);
    // Hazard-stripe threshold lip in front of Harvest door
    const hx = sd.x - 24;
    const hy = sd.y - 10;
    ctx.fillStyle = C.outline;
    ctx.fillRect(hx - 1, hy - 1, 50, 7);
    for (let sx = 0; sx < 48; sx++) {
      for (let sy = 0; sy < 5; sy++) {
        const stripe = ((sx + sy) >> 2) & 1;
        ctx.fillStyle = stripe === 0 ? C.yellow : C.gunDark;
        ctx.fillRect(hx + sx, hy + sy, 1, 1);
      }
    }
    // Scattered scrap flecks flanking door (secondary faction decor)
    for (let i = 0; i < 14; i++) {
      const fx = sd.x + (i % 2 === 0 ? -36 - rng.int(18) : 34 + rng.int(18));
      const fy = sd.y - 10 - rng.int(16);
      ctx.fillStyle = rng.pick([C.gunLight, C.orange, C.brassDark, C.grime]);
      ctx.fillRect(fx, fy, 2 + rng.int(2), 1 + rng.int(2));
    }
  }

  // 4. TETHER PORTAL LAUNCH APRON (lighter steel pad with 1px top-left edge & hazard trim; tight backdrop only)
  if (portal) {
    const pLeft = Math.round((portal.rect.x - arena.x) / PX);
    const pTop = Math.round((portal.rect.y - arena.y) / PX);
    const pW = Math.round(portal.rect.w / PX);
    const pH = Math.round(portal.rect.h / PX);
    const padX = Math.max(8, pLeft - 14);
    const padY = Math.max(2, pTop - 8);
    const padW = Math.min(aw - 16, pW + 28);
    const padH = pH + 18;

    // Tight 2px bottom/right contact shadow only (no oversized dark halo swallowing the frame)
    ctx.fillStyle = C.outline;
    ctx.fillRect(padX + 2, padY + padH + 1, padW, 2);
    ctx.fillRect(padX + padW + 1, padY + 2, 2, padH);

    // Raised lighter steel launch apron pad
    oRect(ctx, padX, padY, padW, padH, C.padPlate, C.outline);
    ctx.fillStyle = C.gunTrim;
    ctx.fillRect(padX + 2, padY + 1, padW - 4, 1);
    ctx.fillRect(padX + 2, padY + 1, 1, padH - 4);
    ctx.fillStyle = C.navy;
    ctx.fillRect(padX + 3, padY + padH - 4, padW - 6, 1);

    // Hazard-stripe edging along bottom & sides
    for (let sx = 0; sx < padW; sx++) {
      const stripe = (sx >> 2) & 1;
      ctx.fillStyle = stripe === 0 ? C.yellow : C.outline;
      ctx.fillRect(padX + sx, padY + padH - 3, 1, 3);
    }
    for (let sy = 0; sy < padH; sy++) {
      const stripe = (sy >> 2) & 1;
      ctx.fillStyle = stripe === 0 ? C.yellow : C.outline;
      ctx.fillRect(padX, padY + sy, 2, 1);
      ctx.fillRect(padX + padW - 2, padY + sy, 2, 1);
    }

    // Subtle localized exhaust scorch strictly right under the front PWR notch
    ditherEllipse(ctx, pLeft + Math.round(pW / 2), pTop + pH + 1, 14, 4, C.panelBg, 2);

    // Heavy conduit trunks anchored from enlarged portal flanks back to the North wall
    const drawConduitTrunk = (tx: number) => {
      oRect(ctx, tx, 0, 8, pTop + 14, C.gunDark);
      ctx.fillStyle = CABLE.copperShade;
      ctx.fillRect(tx + 2, 0, 2, pTop + 12);
      ctx.fillStyle = CABLE.copperMain;
      ctx.fillRect(tx + 2, 2, 1, Math.max(0, pTop + 8));
      ctx.fillStyle = CABLE.bronzeShade;
      ctx.fillRect(tx + 5, 0, 2, pTop + 12);
      ctx.fillStyle = CABLE.bronzeMain;
      ctx.fillRect(tx + 5, 4, 1, Math.max(0, pTop + 4));
      for (let cy = 4; cy < pTop + 12; cy += 7) {
        oRect(ctx, tx - 1, cy, 10, 3, C.gun);
        ctx.fillStyle = CABLE.bronzeShade;
        ctx.fillRect(tx, cy + 1, 1, 1);
        ctx.fillRect(tx + 7, cy + 1, 1, 1);
      }
    };
    drawConduitTrunk(padX + 2);
    drawConduitTrunk(padX + padW - 10);
  }

  // 5. Lived-in floor stains, oil patches, water puddle & muted tape strips
  ditherEllipse(ctx, Math.round(aw * 0.24), Math.round(ah * 0.78), 10, 6, C.panelBg, 2);
  ditherEllipse(ctx, Math.round(aw * 0.72), Math.round(ah * 0.74), 8, 5, C.navy, 2);
  ditherEllipse(ctx, Math.round(aw * 0.72), Math.round(ah * 0.74), 4, 2, C.slateTeal, 1);
  ditherEllipse(ctx, Math.round(aw * 0.84), Math.round(ah * 0.28), 9, 5, C.floorSeam, 2);

  // Subtle muted floor tape marks (won't compete with portal or door hazard stripes)
  ctx.fillStyle = CABLE.bronzeShade;
  ctx.fillRect(cxRoom - 22, laneY - 12, 8, 1);
  ctx.fillRect(cxRoom + 14, laneY + 11, 8, 1);
  ctx.fillStyle = C.gunLight;
  ctx.fillRect(Math.round(aw * 0.14), Math.round(ah * 0.34), 6, 1);
  ctx.fillRect(Math.round(aw * 0.78), Math.round(ah * 0.64), 7, 1);

  // 6. THIN MEANDERING FLOOR CABLES (under-floor plate dives + solid-color floor grates)
  const cables: HubCablePath[] = [];
  if (portal) {
    const pBot = toLocal(portal.cx, portal.rect.y + portal.rect.h);
    const portTopY = pBot.y - 1;
    const portExitY = portTopY + 8;
    const splitY = Math.max(portExitY + 14, laneY - 16);

    const allCovers: CableCoverRect[] = [];

    // Trunk: Portal PWR port -> subtle east jog -> central splitter plate
    const trunkSpan = splitY - portExitY;
    const jogStart = portExitY + Math.min(8, Math.max(3, Math.floor(trunkSpan * 0.25)));
    const jogEnd = splitY - Math.min(10, Math.max(4, Math.floor(trunkSpan * 0.28)));
    const trunkJogX = pBot.x + 8;
    const trunkWaypoints: Array<{ x: number; y: number }> = [
      { x: pBot.x, y: portExitY },
      { x: pBot.x, y: jogStart },
      { x: trunkJogX, y: jogStart },
      { x: trunkJogX, y: jogEnd },
      { x: pBot.x, y: jogEnd },
      { x: pBot.x, y: splitY },
    ];
    if (trunkSpan >= 34) {
      allCovers.push({
        x: trunkJogX - 8,
        y: jogStart + 4,
        w: 16,
        h: Math.min(20, Math.max(10, jogEnd - jogStart - 8)),
        kind: 'plate',
        horiz: false,
        cableAxis: trunkJogX,
        variant: 0,
      });
    }

    // WEST BRANCH (Menders): north S-bend + slack coil + floor grate + plate dive -> teal JB
    let westWaypoints: Array<{ x: number; y: number }> = [];
    let westBox: { x: number; y: number } | null = null;
    if (westDoor) {
      const wd = toLocal(westDoor.rect.x + westDoor.rect.w, westDoor.cy);
      const boxX = wd.x + 5;
      const boxY = Math.round(wd.y - 12);
      westBox = { x: boxX, y: boxY };
      const span = pBot.x - boxX;
      const upperY = splitY - 14;
      const jogUpX = Math.round(pBot.x - span * 0.16);
      const jogDnX = Math.round(boxX + span * 0.24);
      westWaypoints = [
        { x: pBot.x - 5, y: splitY },
        { x: jogUpX, y: splitY },
        { x: jogUpX, y: upperY },
        { x: jogDnX, y: upperY },
        { x: jogDnX, y: boxY },
        { x: boxX + 4, y: boxY },
      ];
      if (span >= 110) {
        const grateW = Math.min(34, Math.round(span * 0.17));
        const plateW = Math.min(44, Math.round(span * 0.2));
        const grateX = Math.round(jogUpX - grateW - 14);
        const plateX = Math.round(jogDnX + 12);
        if (grateX > plateX + plateW + 10) {
          allCovers.push({
            x: grateX,
            y: upperY - 7,
            w: grateW,
            h: 14,
            kind: 'grate',
            horiz: true,
            cableAxis: upperY,
          });
          allCovers.push({
            x: plateX,
            y: upperY - 8,
            w: plateW,
            h: 16,
            kind: 'plate',
            horiz: true,
            cableAxis: upperY,
            variant: 1,
          });
        }
      }
    }

    // EAST BRANCH (Chorus-Bound): south Z-detour below door label + plate dive + floor grate -> purple JB
    let eastWaypoints: Array<{ x: number; y: number }> = [];
    let eastBox: { x: number; y: number } | null = null;
    if (eastDoor) {
      const ed = toLocal(eastDoor.rect.x, eastDoor.cy);
      const boxX = ed.x - 5;
      const boxY = Math.round(ed.y - 12);
      eastBox = { x: boxX, y: boxY };
      const span = boxX - pBot.x;
      const lowerY = Math.round(ed.y + 15);
      const jogDnX = Math.round(pBot.x + span * 0.18);
      const jogUpX = Math.round(boxX - span * 0.16);
      eastWaypoints = [
        { x: pBot.x + 5, y: splitY },
        { x: jogDnX, y: splitY },
        { x: jogDnX, y: lowerY },
        { x: jogUpX, y: lowerY },
        { x: jogUpX, y: boxY },
        { x: boxX - 4, y: boxY },
      ];
      if (span >= 110) {
        const plateW = Math.min(46, Math.round(span * 0.21));
        const grateW = Math.min(36, Math.round(span * 0.17));
        const plateX = Math.round(jogDnX + 12);
        const grateX = Math.round(jogUpX - grateW - 14);
        if (grateX > plateX + plateW + 10) {
          allCovers.push({
            x: plateX,
            y: lowerY - 8,
            w: plateW,
            h: 16,
            kind: 'plate',
            horiz: true,
            cableAxis: lowerY,
            variant: 0,
          });
          allCovers.push({
            x: grateX,
            y: lowerY - 7,
            w: grateW,
            h: 14,
            kind: 'grate',
            horiz: true,
            cableAxis: lowerY,
          });
        }
      }
    }

    // SOUTH BRANCH (Harvest): asymmetric east-then-west sweep + grate + plate dive -> orange JB
    let southWaypoints: Array<{ x: number; y: number }> = [];
    let southBox: { x: number; y: number } | null = null;
    if (southDoor) {
      const sd = toLocal(southDoor.cx, southDoor.rect.y);
      const boxX = sd.x - 16;
      const boxY = sd.y - 4;
      southBox = { x: boxX, y: boxY };
      const eastX = pBot.x + 16;
      const turnY = Math.max(splitY + 18, sd.y - 22);
      const dropY = Math.min(turnY - 12, splitY + 12);
      southWaypoints = [
        { x: pBot.x, y: splitY + 4 },
        { x: pBot.x, y: dropY },
        { x: eastX, y: dropY },
        { x: eastX, y: turnY },
        { x: boxX, y: turnY },
        { x: boxX, y: boxY - 4 },
      ];
      const vertSpan = turnY - dropY;
      if (vertSpan >= 44) {
        const grateH = Math.min(26, Math.round(vertSpan * 0.42));
        allCovers.push({
          x: eastX - 7,
          y: dropY + Math.round((vertSpan - grateH) * 0.45),
          w: 14,
          h: grateH,
          kind: 'grate',
          horiz: false,
          cableAxis: eastX,
        });
      }
      if (eastX - boxX >= 28) {
        const plateW = Math.min(24, Math.round((eastX - boxX) * 0.62));
        allCovers.push({
          x: Math.round((boxX + eastX - plateW) * 0.5),
          y: turnY - 7,
          w: plateW,
          h: 14,
          kind: 'plate',
          horiz: true,
          cableAxis: turnY,
          variant: 1,
        });
      }
    }

    // Draw all thin surface cable runs first
    drawThinManhattanCablePath(ctx, trunkWaypoints, allCovers, 0);
    if (westWaypoints.length > 0) {
      drawThinManhattanCablePath(ctx, westWaypoints, allCovers, 2);
      const loopPt = westWaypoints[3];
      drawSlackLoop(ctx, loopPt.x + 8, loopPt.y, false);
    }
    if (eastWaypoints.length > 0) {
      drawThinManhattanCablePath(ctx, eastWaypoints, allCovers, 3);
      const loopPt = eastWaypoints[4];
      drawSlackLoop(ctx, loopPt.x - 8, loopPt.y, true);
    }
    if (southWaypoints.length > 0) {
      drawThinManhattanCablePath(ctx, southWaypoints, allCovers, 5);
      drawSlackLoop(ctx, southWaypoints[4].x + 6, southWaypoints[4].y, true);
    }

    // Draw opaque plate dives & solid recessed floor grates OVER the cables
    for (let i = 0; i < allCovers.length; i++) {
      const cov = allCovers[i];
      if (cov.kind === 'plate') {
        drawPlateDiveCover(ctx, cov);
      } else {
        drawFloorGrateCover(ctx, cov);
      }
    }

    // Anchor end hardware on top so cables cleanly plug into each port/box
    if (westBox) drawCableJunctionBox(ctx, westBox.x, westBox.y, C.mender, 'right');
    if (eastBox) drawCableJunctionBox(ctx, eastBox.x, eastBox.y, C.chorusViolet, 'left');
    if (southBox) drawCableJunctionBox(ctx, southBox.x, southBox.y, C.harvestDoor, 'top');
    drawCentralSplitterPlate(ctx, pBot.x, splitY);
    drawPortalPowerPort(ctx, pBot.x, portTopY);

    // Precompute visibility-tagged pulse paths (door -> splitter -> portal PWR port)
    const trunkUpPts = sampleOrthoPoints([...trunkWaypoints].reverse(), 2);
    const registerPulsePath = (
      branchWaypoints: Array<{ x: number; y: number }>,
      doorAccent: string,
      dimAccent: string,
      phaseOffset: number,
      period: number
    ) => {
      const raw = [...sampleOrthoPoints([...branchWaypoints].reverse(), 2), ...trunkUpPts];
      cables.push({
        pts: raw.map((pt) => ({
          x: snapPx(arena.x) + pt.x * PX,
          y: snapPx(arena.y) + pt.y * PX,
          vis: pointVisibility(pt.x, pt.y, allCovers),
        })),
        color: doorAccent,
        dimColor: dimAccent,
        phaseOffset,
        period,
      });
    };

    // Intermittent pale warm pulses (one pulse every 4.6-5.8s per branch)
    if (westWaypoints.length > 0) registerPulsePath(westWaypoints, CABLE.pulse, CABLE.pulseGrate, 0.0, 5.2);
    if (eastWaypoints.length > 0) registerPulsePath(eastWaypoints, CABLE.pulse, CABLE.pulseGrate, 2.1, 5.8);
    if (southWaypoints.length > 0) registerPulsePath(southWaypoints, CABLE.pulse, CABLE.pulseGrate, 3.7, 4.6);
  }

  return { canvas, cables, wallAnims };
}

// ==================== ZONE PROP PLACEMENT ====================
function buildHubScenery(
  arena: ArenaRect,
  items: readonly HubInteractableInstance[]
): { props: HubSceneryProp[]; colliders: HubRect[] } {
  const ax = Math.round(arena.x);
  const ay = Math.round(arena.y);
  const aw = Math.round(arena.w);
  const ah = Math.round(arena.h);
  const cxRoom = ax + Math.round(aw / 2);
  const cyRoom = ay + Math.round(ah / 2);
  const laneY = cyRoom + 12;

  const portal = items.find((i) => i.id === 'tether_portal');
  const westDoor = items.find((i) => i.id === 'door_menders');
  const eastDoor = items.find((i) => i.id === 'door_chorus');
  const southDoor = items.find((i) => i.id === 'door_harvest');

  const props: HubSceneryProp[] = [];
  const colliders: HubRect[] = [];

  // Programmatic walkability guard: 3-tile clear N-S lane, E-W lane, interactable radii, spawn
  const nsLane: HubRect = { x: cxRoom - 52, y: ay, w: 104, h: ah };
  const ewLane: HubRect = { x: ax, y: laneY - 50, w: aw, h: 100 };
  const spawnX = cxRoom;
  const spawnY = Math.round(ay + ah * 0.56);

  const canPlaceCollider = (rect: HubRect): boolean => {
    // Must stay inside playable room with padding
    if (rect.x < ax + 6 || rect.y < ay + 6 || rect.x + rect.w > ax + aw - 6 || rect.y + rect.h > ay + ah - 6) {
      return false;
    }
    // Keep 3-tile walking lanes completely clear
    if (rectsOverlap(rect, nsLane) || rectsOverlap(rect, ewLane)) {
      return false;
    }
    // Never trap player spawn
    if (circleIntersectsRect(spawnX, spawnY, 44, rect)) {
      return false;
    }
    // Never overlap any interactable's interaction radius + player radius
    for (const item of items) {
      if (circleIntersectsRect(item.cx, item.cy, item.interactRadius + HUB_PLAYER_CLEARANCE_RADIUS + 4, rect)) {
        return false;
      }
    }
    // Keep spacing between scenery colliders so player never wedges
    for (const existing of colliders) {
      if (rectsOverlap(rect, existing, 10)) {
        return false;
      }
    }
    return true;
  };

  const addProp = (
    id: string,
    wx: number,
    wy: number,
    baked: { canvas: HTMLCanvasElement; anims?: HubPropAnim[] },
    opts?: { solid?: boolean; colliderShrinkY?: number; underEntities?: boolean; sortOffset?: number }
  ) => {
    const sx = snapPx(wx);
    const sy = snapPx(wy);
    const w = baked.canvas.width * PX;
    const h = baked.canvas.height * PX;
    let col: HubRect | undefined;
    if (opts?.solid) {
      const shrink = opts.colliderShrinkY ?? Math.round(h * 0.28);
      const candidate: HubRect = {
        x: sx + 2,
        y: sy + shrink,
        w: Math.max(8, w - 4),
        h: Math.max(8, h - shrink - 2),
      };
      if (!canPlaceCollider(candidate)) return;
      col = candidate;
      colliders.push(col);
    }
    props.push({
      id,
      x: sx,
      y: sy,
      w,
      h,
      sortY: sy + h + (opts?.sortOffset ?? 0),
      sprite: baked.canvas,
      collider: col,
      anims: baked.anims,
      underEntities: opts?.underEntities,
    });
  };

  // Skip heavy corner dressing only on ultra-tiny screens (<420px wide)
  const roomBigEnough = aw >= 460 && ah >= 320;

  // ---- A) TETHER PORTAL FLANKS ----
  if (portal && roomBigEnough) {
    addProp('portal_cart', portal.rect.x - 134, ay + 10, bakeToolCart(), { solid: true });
    addProp('portal_reel', portal.rect.x + portal.rect.w + 102, ay + 10, bakeCableReel(), { solid: true });
    addProp('portal_bollard_l', portal.rect.x - 32, portal.rect.y + portal.rect.h + 6, bakeWarningBollard(), { solid: false });
    addProp('portal_bollard_r', portal.rect.x + portal.rect.w + 16, portal.rect.y + portal.rect.h + 6, bakeWarningBollard(), { solid: false });
  }

  // ---- D) MED-BAY (NW corner, healer/Menders side) ----
  if (roomBigEnough) {
    addProp('med_cabinet', ax + 20, ay + 16, bakeMedCabinet(), { solid: true });
    addProp('med_cot_1', ax + 66, ay + 22, bakeMedCot(0), { solid: true });
    addProp('med_screen_1', ax + 20, ay + 66, bakeMedScreenPanel(), { solid: false });
    if (aw >= 700) {
      addProp('med_cot_2', ax + 126, ay + 22, bakeMedCot(1), { solid: true });
      addProp('med_iv', ax + 180, ay + 12, bakeMedIvStand(), { solid: false });
      addProp('med_screen_2', ax + 212, ay + 16, bakeMedScreenPanel(), { solid: false });
    }
  }

  // ---- E) GENERAL DRESSING: WORKBENCH & DRONE SHELL (NE corner) ----
  if (roomBigEnough) {
    addProp('ne_workbench', ax + aw - 116, ay + 16, bakeWorkbench(), { solid: true });
    addProp('ne_crates', ax + aw - 48, ay + 22, bakeCrateStack('neutral'), { solid: true });
    if (aw >= 700) {
      addProp('ne_drone', ax + aw - 160, ay + 28, bakeDroneShell(), { solid: true });
      addProp('ne_barrels', ax + aw - 44, ay + 72, bakeBarrels(false), { solid: true });
    }
  }

  // ---- B) BUNKS (SW corner, between West door and South door — 3 bunk colliders only) ----
  if (roomBigEnough) {
    // Bottom pair along south wall (muted blue & brass blankets)
    addProp('bunk_1', ax + 20, ay + ah - 54, bakeBunkBed(0), { solid: true });
    addProp('bunk_2', ax + 90, ay + ah - 54, bakeBunkBed(1), { solid: true });
    // Upper bunk tucked above bunk_1 (faded green blanket)
    addProp('bunk_3', ax + 20, ay + ah - 122, bakeBunkBed(2), { solid: true });
    // 2 footlockers reusing crisp bakeFootlocker() sprite (scenery, non-blocking)
    addProp('bunk_locker_1', ax + 34, ay + ah - 76, bakeFootlocker(), { solid: false, underEntities: true });
    addProp('bunk_locker_2', ax + 96, ay + ah - 76, bakeFootlocker(), { solid: false, underEntities: true });
    // Hanging curtain on rails, boot rack, and warm bunk lamp (scenery only, no extra colliders)
    addProp('bunk_curtain', ax + 96, ay + ah - 116, bakeCurtainRack(), { solid: false });
    addProp('bunk_boot_rack', ax + 154, ay + ah - 32, bakeBootRack(), { solid: false, underEntities: true });
    addProp('sw_lamp', ax + 144, ay + ah - 106, bakeLampPost(), { solid: false });
    if (aw >= 760) {
      addProp('sw_crates', ax + 194, ay + ah - 58, bakeCrateStack('ration'), { solid: true });
    }
  }

  // ---- C) MESS / FOOD & DRINK (SE corner) ----
  if (roomBigEnough) {
    const messY = ay + ah - 68;
    addProp('mess_purifier', ax + aw - 64, messY - 48, bakeWaterPurifier(), { solid: true });
    addProp('mess_food', ax + aw - 134, messY - 36, bakeFoodStation(), { solid: true });
    addProp('mess_table_1', ax + aw - 118, messY + 14, bakeMessTable(true), { solid: true });
    if (aw >= 720) {
      addProp('mess_table_2', ax + aw - 196, messY + 14, bakeMessTable(false), { solid: true });
      addProp('mess_rations', ax + aw - 52, messY + 18, bakeCrateStack('ration'), { solid: true });
    }
  }

  // ---- F) FACTION DOOR SURROUNDS (within ~5 tiles, approach/label/radius completely clear) ----
  if (westDoor) {
    // Menders (West): brass crystal cradles + small altar shelf
    addProp('mender_crystal_n', ax + 14, westDoor.rect.y - 44, bakeMenderCrystalCradle(), { solid: false });
    addProp('mender_crystal_s', ax + 14, westDoor.rect.y + westDoor.rect.h + 8, bakeMenderCrystalCradle(), { solid: false });
    if (ah >= 420) {
      addProp('mender_altar', ax + 38, westDoor.rect.y - 62, bakeMenderAltarShelf(), { solid: true });
    }
  }

  if (southDoor && aw >= 520) {
    // Harvest (South): hoist gantry, salvage crates, orange barrels flanking door
    addProp('harvest_hoist', southDoor.rect.x - 68, ay + ah - 74, bakeHarvestHoist(), { solid: false });
    addProp('harvest_crates_l', southDoor.rect.x - 108, ay + ah - 50, bakeCrateStack('harvest'), { solid: true });
    addProp('harvest_barrels_r', southDoor.rect.x + southDoor.rect.w + 34, ay + ah - 46, bakeBarrels(true), { solid: true });
    addProp('harvest_crates_r', southDoor.rect.x + southDoor.rect.w + 76, ay + ah - 50, bakeCrateStack('harvest'), { solid: true });
  }

  if (eastDoor) {
    // Chorus-Bound (East): captured data-spire + humming server rack panels (outside door clearance circle)
    addProp('chorus_spire', ax + aw - 44, eastDoor.rect.y - 68, bakeChorusDataSpire(), { solid: false });
    addProp('chorus_rack_s', ax + aw - 48, eastDoor.rect.y + eastDoor.rect.h + 44, bakeChorusServerRack(), { solid: true });
    if (ah >= 440) {
      addProp('chorus_rack_n', ax + aw - 92, eastDoor.rect.y - 88, bakeChorusServerRack(), { solid: true });
    }
  }

  return { props, colliders };
}

// ==================== MODULE CACHE ====================
let cachedEnv: HubEnvironmentData | null = null;

function buildKey(
  viewW: number,
  viewH: number,
  arena: ArenaRect
): string {
  return `${Math.round(viewW)}x${Math.round(viewH)}:${Math.round(arena.x)},${Math.round(arena.y)},${Math.round(arena.w)},${Math.round(arena.h)}`;
}

export function ensureHubEnvironment(
  viewW: number,
  viewH: number,
  arena: ArenaRect,
  items: readonly HubInteractableInstance[]
): HubEnvironmentData {
  const key = buildKey(viewW, viewH, arena);
  if (cachedEnv && cachedEnv.key === key) {
    return cachedEnv;
  }

  const floorAndWalls = bakeFloorAndWalls(viewW, viewH, arena, items);
  const { canvas: decalsAndCables, cables, wallAnims } = bakeDecalsAndCables(arena, items);
  const { props, colliders } = buildHubScenery(arena, items);

  cachedEnv = {
    key,
    floorAndWalls,
    decalsAndCables,
    decalOffsetX: snapPx(arena.x),
    decalOffsetY: snapPx(arena.y),
    props,
    colliders,
    cables,
    wallAnims,
  };
  return cachedEnv;
}

export interface HubAmbientZones {
  medBay: HubRect | null;
  bunks: HubRect | null;
  mess: HubRect | null;
  workbench: HubRect | null;
}

/**
 * World-space rectangles covering the four visible Hub corners (Med-Bay, Bunks, Mess, Workbench).
 * Returns null entries on tiny viewports where corner scenery is omitted.
 */
export function getHubAmbientZones(arena: ArenaRect): HubAmbientZones {
  if (arena.w < 460 || arena.h < 320) {
    return { medBay: null, bunks: null, mess: null, workbench: null };
  }
  const ax = Math.round(arena.x);
  const ay = Math.round(arena.y);
  const awPx = Math.round(arena.w);
  const ahPx = Math.round(arena.h);
  const aw = Math.max(32, Math.round(arena.w / PX));
  const ah = Math.max(32, Math.round(arena.h / PX));

  let medBay: HubRect | null = null;
  if (aw >= 260 && ah >= 180) {
    const medW = Math.min(72, Math.round(aw * 0.18));
    const medH = Math.min(48, Math.round(ah * 0.2));
    medBay = {
      x: ax + 8 * PX,
      y: ay + 8 * PX,
      w: Math.max(medW * PX, awPx >= 700 ? 196 : 0),
      h: medH * PX + 10,
    };
  }

  // SW Bunks: beds, lockers, curtain, boot rack, and warm lamp (stops short of Archive terminal)
  const bunks: HubRect = {
    x: ax + 12,
    y: ay + ahPx - 134,
    w: 150,
    h: 122,
  };

  // SE Mess: food station, water purifier, and mess tables
  const messW = awPx >= 720 ? 198 : 136;
  const mess: HubRect = {
    x: ax + awPx - 12 - messW,
    y: ay + ahPx - 132,
    w: messW,
    h: 120,
  };

  // NE Workbench: workbench, drone shell, and crates
  const workbenchW = awPx >= 700 ? 164 : 120;
  const workbench: HubRect = {
    x: ax + awPx - 12 - workbenchW,
    y: ay + 12,
    w: workbenchW,
    h: 96,
  };

  return { medBay, bunks, mess, workbench };
}

/**
 * World-space rectangle covering the visible NW Med-Bay floor strip (and second cot on wide rooms).
 * Returns null on tiny viewports where Med-Bay scenery is omitted.
 */
export function getHubMedBayZone(arena: ArenaRect): HubRect | null {
  return getHubAmbientZones(arena).medBay;
}

// ==================== RENDERING (ZERO PER-FRAME ALLOC) ====================
export function renderHubEnvironmentBase(
  ctx: CanvasRenderingContext2D,
  env: HubEnvironmentData,
  time: number
): void {
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.shadowBlur = 0;

  // 1. Baked hub floor & salvaged walls
  ctx.drawImage(
    env.floorAndWalls,
    0,
    0,
    env.floorAndWalls.width * PX,
    env.floorAndWalls.height * PX
  );

  // 2. Baked decals, worn paths, portal apron, stains & bronze/copper cable runs
  ctx.drawImage(
    env.decalsAndCables,
    env.decalOffsetX,
    env.decalOffsetY,
    env.decalsAndCables.width * PX,
    env.decalsAndCables.height * PX
  );

  // 3. Intermittent pale warm pulses: hidden under plates, dimmed under grates, crisp 2-3 art px on open floor
  const pulseTick = Math.floor(time * 2) % 2;
  for (let i = 0; i < env.cables.length; i++) {
    const cable = env.cables[i];
    const len = cable.pts.length;
    if (len < 3) continue;
    const cycle = ((time + cable.phaseOffset) % cable.period) / cable.period;
    // Active ~44% of each 4.6-5.8s period so pulses feel sparse and calm
    if (cycle < 0.44) {
      const norm = cycle / 0.44;
      const idx = Math.min(len - 1, Math.floor(norm * (len - 1)));
      const pt = cable.pts[idx];
      if (pt.vis === 'plate') continue;
      const px = Math.round(pt.x);
      const py = Math.round(pt.y);
      if (pt.vis === 'grate') {
        // Solid darker pixel tick glimpsed beneath the floor grate bars (no alpha, no glow)
        ctx.fillStyle = pulseTick === 0 ? cable.dimColor : CABLE.bronzeShade;
        ctx.fillRect(px, py, PX, PX);
      } else {
        // Small 2-3 art-px warm highlight stepping on whole art pixels (zero glow, zero alpha)
        if (idx > 0 && cable.pts[idx - 1].vis === 'open') {
          const prev = cable.pts[idx - 1];
          ctx.fillStyle = CABLE.pulseTail;
          ctx.fillRect(Math.round(prev.x), Math.round(prev.y), PX, PX);
        }
        ctx.fillStyle = cable.color;
        ctx.fillRect(px, py, PX * 2, PX);
      }
    }
  }

  // 4. 2-frame stepped wall-mounted faction light accents
  for (let i = 0; i < env.wallAnims.length; i++) {
    const wa = env.wallAnims[i];
    const on = (Math.floor(time * wa.rate) + wa.phase) % 2 === 0;
    ctx.fillStyle = on ? wa.color : wa.altColor;
    ctx.fillRect(Math.round(wa.x), Math.round(wa.y), wa.w, wa.h);
  }

  // 5. Under-entity floor props (footlockers / flat decor)
  for (let i = 0; i < env.props.length; i++) {
    const prop = env.props[i];
    if (!prop.underEntities) continue;
    ctx.drawImage(prop.sprite, prop.x, prop.y, prop.w, prop.h);
  }

  ctx.restore();
}

export function drawHubSceneryProp(
  ctx: CanvasRenderingContext2D,
  prop: HubSceneryProp,
  time: number
): void {
  ctx.imageSmoothingEnabled = false;
  const px = Math.round(prop.x);
  const py = Math.round(prop.y);
  ctx.drawImage(prop.sprite, px, py, prop.w, prop.h);
  if (!prop.anims) return;
  const f2 = Math.floor(time * 2) % 2;
  const f3 = Math.floor(time * 3) % 2;
  for (let i = 0; i < prop.anims.length; i++) {
    const a = prop.anims[i];
    const ax = px + a.ox * PX;
    const ay = py + a.oy * PX;
    switch (a.kind) {
      case 'lamp_steady':
        ctx.fillStyle = a.color;
        ctx.fillRect(ax, ay, PX, PX);
        break;
      case 'lamp_flicker':
        ctx.fillStyle = f2 === 0 ? a.color : a.altColor ?? a.color;
        ctx.fillRect(ax, ay, PX, PX);
        break;
      case 'crystal':
        ctx.fillStyle = f2 === 0 ? a.color : a.altColor ?? a.color;
        ctx.fillRect(ax, ay, PX, PX * 2);
        if (f2 === 0) {
          ctx.fillStyle = C.menderIce;
          ctx.fillRect(ax - PX, ay - PX, PX, PX);
        }
        break;
      case 'server_rack':
        ctx.fillStyle = (f3 + i) % 2 === 0 ? a.color : a.altColor ?? C.chorusDark;
        ctx.fillRect(ax, ay, PX * 2, PX);
        break;
      case 'data_spire':
        ctx.fillStyle = (f2 + i) % 2 === 0 ? a.color : a.altColor ?? C.chorusIndigo;
        ctx.fillRect(ax, ay, PX * 2, PX * 4);
        break;
      case 'med_monitor':
        ctx.fillStyle = f2 === 0 ? a.color : a.altColor ?? a.color;
        ctx.fillRect(ax, ay, PX * (f2 === 0 ? 2 : 1), PX);
        break;
      case 'steam':
        ctx.fillStyle = f2 === 0 ? a.color : a.altColor ?? a.color;
        ctx.fillRect(ax + (f2 === 0 ? 0 : PX), ay - (f2 === 0 ? PX : PX * 2), PX, PX);
        break;
      case 'altar_incense':
        ctx.fillStyle = f2 === 0 ? a.color : a.altColor ?? a.color;
        ctx.fillRect(ax, ay - f2 * PX, PX, PX);
        break;
    }
  }
}
