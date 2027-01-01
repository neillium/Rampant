/**
 * Blind Spot Hub — THE CHORUS-BOUND ROOM pixel-art environment & props (VISUALS ONLY).
 *
 * Mood: A cold, hushed server-cathedral. Serene and unnerving — much stiller than
 * the Menders and Harvest rooms.
 *
 * Strictly enforces:
 * - Single art-pixel grid matching ARENA_ART_PIXEL_SIZE = 2 (PX = 2).
 * - Reuses Menders / Harvest room size, tile scale (TILE = 16), doorway, camera, and exit system.
 * - 1px dark outline (#0B1020) on all props and structures.
 * - Zero smooth vector arcs, zero gradients, zero blur, zero sparks, zero strobing, zero screen overlays.
 * - Ordered Bayer dither bands for quiet cathedral shadow pools & spire glow rings.
 * - Separate deterministic RNG stream (`ChorusRng`) so gameplay RNG is unaffected.
 * - Calm, shared pulse rhythm across filaments, slates, and spire; clean static `reducedMotion` fallback.
 */

import { ARENA_ART_PIXEL_SIZE } from './arenaRenderer';
import type { ArenaRect } from './engineTypesFallback';
import { getFactionDef } from './factions';
import { drawPixelLine } from './fxSprites';
import type { HubInteractableInstance, HubRect } from './hubObjects';

const PX = ARENA_ART_PIXEL_SIZE;
const TILE = 16;

export const CHORUS_PAL = {
  void: '#05080f',
  panelBg: '#060a12',
  outline: '#0B1020',
  obsidianDeep: '#0B0712',
  obsidian: '#140F22',
  obsidianMid: '#1F1733',
  obsidianHi: '#2E234A',
  obsidianRim: '#4A3A6E',
  // Walkable dark slate cathedral floor (kept readable despite deep shadows)
  floorSeam: '#100E1F',
  floorBase: '#18172B',
  floorSlate: '#201E36',
  floorSlateHi: '#2A2745',
  slateRingDark: '#1F2036',
  slateRing: '#2E2F4C',
  slateRingHi: '#42456B',
  // Void violet, indigo, pulsing magenta, pale silver
  violetDeep: '#231738',
  violetDark: '#3C2961',
  violetShadow: '#4A237A',
  indigo: '#7C5CFF',
  lilac: '#9E82FF',
  violet: getFactionDef('brokers').accentSecondary, // #a855f7
  violetBright: '#C084FC',
  magentaDark: '#6E1E6B',
  magenta: '#D43FD0',
  magentaBright: getFactionDef('brokers').color, // #f43f9e
  silverDim: '#6E738C',
  silverMid: '#9EA4BD',
  silver: '#CFD3E2',
  silverBright: '#E5E7F5',
} as const;

export type ChorusPropKind =
  | 'listening_booth'
  | 'server_rack'
  | 'memory_slate_pedestal'
  | 'swarm_reliquary'
  | 'phase_blade_display'
  | 'stasis_needle'
  | 'void_tether_projector'
  | 'chorus_exosuit';

export interface ChorusProp {
  id: string;
  kind: ChorusPropKind;
  x: number; // CSS px
  y: number; // CSS px
  w: number; // CSS px
  h: number; // CSS px
  sortY: number;
  sprite: HTMLCanvasElement;
  collider?: HubRect;
  phaseOffset: number;
}

export interface ChorusFilament {
  topX: number; // CSS px (high rafter anchor)
  topY: number; // CSS px
  floorX: number; // CSS px (floor seam socket around the spire)
  floorY: number; // CSS px
  tone: 'silver' | 'violet' | 'magenta';
}

export interface ChorusShimmerTile {
  x: number; // CSS px
  y: number; // CSS px
  len: number; // CSS px
  horizontal: boolean;
  phaseOffset: number;
}

export interface ChorusEnvironmentData {
  key: string;
  floorAndWalls: HTMLCanvasElement;
  roomArena: ArenaRect;
  props: ChorusProp[];
  colliders: HubRect[];
  spireCenter: { x: number; y: number };
  filaments: ChorusFilament[];
  shimmerTiles: ChorusShimmerTile[];
}

// ==================== DETERMINISTIC RNG & PIXEL HELPERS ====================
class ChorusRng {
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
  outline: string = CHORUS_PAL.outline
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

function ditherRing(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  innerFrac: number,
  color: string,
  threshold: number
): void {
  ctx.fillStyle = color;
  const irx = Math.max(1, Math.round(rx));
  const iry = Math.max(1, Math.round(ry));
  const minN = innerFrac * innerFrac;
  for (let dy = -iry; dy <= iry; dy++) {
    for (let dx = -irx; dx <= irx; dx++) {
      const n = (dx * dx) / (irx * irx) + (dy * dy) / (iry * iry);
      if (n <= 1 && n >= minN) {
        const px = Math.round(cx + dx);
        const py = Math.round(cy + dy);
        if (BAYER_4X4[py & 3][px & 3] < threshold) {
          ctx.fillRect(px, py, 1, 1);
        }
      }
    }
  }
}

/** Shared calm breathing pulse step (0..3) synchronized across the cathedral. */
function getSharedPulseStep(time: number, reducedMotion: boolean): 0 | 1 | 2 | 3 {
  if (reducedMotion) return 1;
  return (Math.floor(time * 1.35) % 4) as 0 | 1 | 2 | 3;
}

// ==================== SPRITE BAKERS (ART-PX RESOLUTION, DRAWN AT 2X) ====================

/** Tall, narrow obsidian listening booth hugging the north & south cathedral walls. */
function bakeListeningBooth(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(16, 26);
  ditherRect(ctx, 2, 22, 12, 3, CHORUS_PAL.obsidianDeep, 10);
  // Narrow obsidian arch frame
  oRect(ctx, 2, 2, 12, 21, CHORUS_PAL.obsidian);
  ctx.fillStyle = CHORUS_PAL.obsidianMid;
  ctx.fillRect(3, 3, 10, 19);
  ctx.fillStyle = CHORUS_PAL.obsidianRim;
  ctx.fillRect(3, 3, 10, 1);
  // Tall recessed acoustic slit window
  oRect(ctx, 5, 5, 6, 14, CHORUS_PAL.obsidianDeep);
  ctx.fillStyle = CHORUS_PAL.violetDeep;
  ctx.fillRect(6, 6, 4, 12);
  // Pale silver baffle bars across the slit
  for (let y = 7; y <= 16; y += 3) {
    ctx.fillStyle = CHORUS_PAL.silverDim;
    ctx.fillRect(6, y, 4, 1);
  }
  // Tiny cathedral arch finial
  ctx.fillStyle = CHORUS_PAL.silver;
  ctx.fillRect(7, 1, 2, 1);
  // Base plinth
  oRect(ctx, 2, 20, 12, 3, CHORUS_PAL.obsidianHi);
  ctx.fillStyle = CHORUS_PAL.violetDark;
  ctx.fillRect(3, 21, 10, 1);
  return c;
}

/** Recessed obsidian server rack hugging the north & south walls. */
function bakeServerRack(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(18, 22);
  ditherRect(ctx, 2, 19, 14, 2, CHORUS_PAL.obsidianDeep, 10);
  oRect(ctx, 2, 2, 14, 18, CHORUS_PAL.obsidian);
  ctx.fillStyle = CHORUS_PAL.obsidianMid;
  ctx.fillRect(3, 3, 12, 16);
  ctx.fillStyle = CHORUS_PAL.obsidianRim;
  ctx.fillRect(3, 3, 12, 1);
  // Stacked server blade bays
  for (let r = 0; r < 4; r++) {
    const by = 5 + r * 3;
    ctx.fillStyle = CHORUS_PAL.obsidianDeep;
    ctx.fillRect(4, by, 10, 2);
    ctx.fillStyle = r % 2 === 0 ? CHORUS_PAL.indigo : CHORUS_PAL.violetDark;
    ctx.fillRect(5, by, 2, 1);
    ctx.fillStyle = CHORUS_PAL.silverDim;
    ctx.fillRect(8, by, 5, 1);
  }
  // Base vent grille
  ctx.fillStyle = CHORUS_PAL.obsidianDeep;
  ctx.fillRect(4, 17, 10, 2);
  return c;
}

/** Obsidian pedestal beneath a hovering rune plate / cracked memory-slate (animated in drawChorusProp). */
function bakeMemoryPedestal(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(16, 20);
  ditherRect(ctx, 2, 16, 12, 3, CHORUS_PAL.obsidianDeep, 10);
  oRect(ctx, 3, 14, 10, 4, CHORUS_PAL.obsidianMid);
  ctx.fillStyle = CHORUS_PAL.obsidianRim;
  ctx.fillRect(4, 14, 8, 1);
  oRect(ctx, 5, 9, 6, 5, CHORUS_PAL.obsidian);
  ctx.fillStyle = CHORUS_PAL.violetDeep;
  ctx.fillRect(6, 10, 4, 3);
  // Top emitter cradle cap
  oRect(ctx, 4, 8, 8, 2, CHORUS_PAL.obsidianHi);
  ctx.fillStyle = CHORUS_PAL.silverDim;
  ctx.fillRect(5, 8, 6, 1);
  // Small glowing violet socket dot
  ctx.fillStyle = CHORUS_PAL.violet;
  ctx.fillRect(7, 9, 2, 1);
  return c;
}

/** Obsidian base plinth for floating geometric Swarm-Reliquary. */
function bakeRelicPlinth(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(18, 24);
  ditherRect(ctx, 2, 20, 14, 3, CHORUS_PAL.obsidianDeep, 10);
  oRect(ctx, 3, 17, 12, 4, CHORUS_PAL.obsidianMid);
  ctx.fillStyle = CHORUS_PAL.obsidianRim;
  ctx.fillRect(4, 17, 10, 1);
  oRect(ctx, 5, 13, 8, 4, CHORUS_PAL.obsidian);
  ctx.fillStyle = CHORUS_PAL.violetDark;
  ctx.fillRect(6, 14, 6, 2);
  ctx.fillStyle = CHORUS_PAL.silver;
  ctx.fillRect(7, 13, 4, 1);
  return c;
}

/** Tall slender Stasis Needle display on an obsidian ring base. */
function bakeStasisNeedle(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(14, 28);
  ditherRect(ctx, 2, 24, 10, 3, CHORUS_PAL.obsidianDeep, 10);
  // Base collar
  oRect(ctx, 3, 21, 8, 4, CHORUS_PAL.obsidianMid);
  ctx.fillStyle = CHORUS_PAL.obsidianRim;
  ctx.fillRect(4, 21, 6, 1);
  // Floating cradle rings
  oRect(ctx, 4, 16, 6, 1, CHORUS_PAL.silverDim);
  oRect(ctx, 4, 9, 6, 1, CHORUS_PAL.silverDim);
  // Tall slender pale-silver & indigo needle spire
  ctx.fillStyle = CHORUS_PAL.outline;
  ctx.fillRect(5, 2, 4, 19);
  ctx.fillStyle = CHORUS_PAL.indigo;
  ctx.fillRect(6, 3, 2, 17);
  ctx.fillStyle = CHORUS_PAL.silverBright;
  ctx.fillRect(6, 2, 1, 14);
  ctx.fillStyle = CHORUS_PAL.violetBright;
  ctx.fillRect(6, 1, 2, 1);
  return c;
}

/** Ringed Void-Tether projector hovering above an obsidian dish. */
function bakeVoidTetherBase(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(18, 22);
  ditherRect(ctx, 2, 18, 14, 3, CHORUS_PAL.obsidianDeep, 10);
  oRect(ctx, 3, 15, 12, 4, CHORUS_PAL.obsidianMid);
  ctx.fillStyle = CHORUS_PAL.obsidianRim;
  ctx.fillRect(4, 15, 10, 1);
  ctx.fillStyle = CHORUS_PAL.magentaDark;
  ctx.fillRect(6, 16, 6, 1);
  return c;
}

/** Phase-Blade display bracket pedestal (blade flickers dynamically above it). */
function bakePhaseBladeStand(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(16, 26);
  ditherRect(ctx, 2, 22, 12, 3, CHORUS_PAL.obsidianDeep, 10);
  oRect(ctx, 3, 19, 10, 4, CHORUS_PAL.obsidianMid);
  ctx.fillStyle = CHORUS_PAL.obsidianRim;
  ctx.fillRect(4, 19, 8, 1);
  // Split containment prongs
  oRect(ctx, 3, 13, 2, 6, CHORUS_PAL.obsidianHi);
  oRect(ctx, 11, 13, 2, 6, CHORUS_PAL.obsidianHi);
  ctx.fillStyle = CHORUS_PAL.silverDim;
  ctx.fillRect(3, 13, 1, 5);
  ctx.fillRect(12, 13, 1, 5);
  return c;
}

/**
 * CREW GEAR: Empty obsidian & violet exo-suit on a stand, with a translucent
 * wire-threaded shawl and mirrored pale-silver faceplate.
 */
function bakeChorusExosuit(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(24, 34);
  // Quiet oval contact shadow
  ditherRect(ctx, 4, 29, 16, 4, CHORUS_PAL.obsidianDeep, 10);
  // Minimalist obsidian disc plinth
  oRect(ctx, 5, 26, 14, 4, CHORUS_PAL.obsidianMid);
  ctx.fillStyle = CHORUS_PAL.obsidianRim;
  ctx.fillRect(6, 26, 12, 1);
  ctx.fillStyle = CHORUS_PAL.violetDark;
  ctx.fillRect(7, 28, 10, 1);

  // Stand spine & hollow leg braces
  oRect(ctx, 10, 20, 4, 7, CHORUS_PAL.obsidian);
  ctx.fillStyle = CHORUS_PAL.silverDim;
  ctx.fillRect(11, 20, 1, 6);
  oRect(ctx, 7, 19, 3, 7, CHORUS_PAL.obsidian);
  oRect(ctx, 14, 19, 3, 7, CHORUS_PAL.obsidian);
  ctx.fillStyle = CHORUS_PAL.violetShadow;
  ctx.fillRect(8, 20, 1, 5);
  ctx.fillRect(15, 20, 1, 5);

  // Obsidian & violet torso cuirass
  oRect(ctx, 7, 10, 10, 10, CHORUS_PAL.obsidian);
  ctx.fillStyle = CHORUS_PAL.obsidianMid;
  ctx.fillRect(8, 11, 8, 8);
  ctx.fillStyle = CHORUS_PAL.violet;
  ctx.fillRect(11, 11, 2, 7); // central sternum seam
  ctx.fillStyle = CHORUS_PAL.silverDim;
  ctx.fillRect(8, 12, 2, 1);
  ctx.fillRect(14, 12, 2, 1);

  // Translucent wire-threaded shawl draped across shoulders & down one flank
  // (Rendered using Bayer pixel stipple so the armor reads softly underneath)
  ditherRect(ctx, 3, 9, 18, 5, CHORUS_PAL.violetShadow, 10);
  ditherRect(ctx, 4, 14, 4, 8, CHORUS_PAL.obsidianHi, 9);
  ditherRect(ctx, 16, 14, 4, 9, CHORUS_PAL.obsidianHi, 9);
  // Crisp pale-silver wire threads woven through the shawl
  ctx.fillStyle = CHORUS_PAL.silverMid;
  for (let x = 4; x <= 19; x += 4) ctx.fillRect(x, 10, 1, 4);
  ctx.fillStyle = CHORUS_PAL.lilac;
  ctx.fillRect(3, 13, 18, 1);
  ctx.fillStyle = CHORUS_PAL.silver;
  ctx.fillRect(5, 16, 1, 5);
  ctx.fillRect(18, 15, 1, 7);

  // Tall angular obsidian helm & mirrored pale-silver faceplate
  oRect(ctx, 8, 2, 8, 8, CHORUS_PAL.obsidian);
  ctx.fillStyle = CHORUS_PAL.obsidianRim;
  ctx.fillRect(9, 2, 6, 1);
  ctx.fillStyle = CHORUS_PAL.violet;
  ctx.fillRect(11, 1, 2, 2); // crown crest
  // Mirrored featureless faceplate
  oRect(ctx, 9, 4, 6, 4, CHORUS_PAL.silverMid);
  ctx.fillStyle = CHORUS_PAL.silverBright;
  ctx.fillRect(10, 4, 2, 3);
  ctx.fillStyle = CHORUS_PAL.silver;
  ctx.fillRect(12, 5, 2, 2);
  ctx.fillStyle = CHORUS_PAL.lilac;
  ctx.fillRect(13, 6, 1, 1);

  return c;
}

/**
 * Center-east focal point: the captured DATA-SPIRE (`chorus_spire`).
 * Baked in two calm pulse phases so it breathes serenely with the cathedral filaments.
 */
function bakeDataSpireSprite(pulseBright: boolean): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(28, 44);
  // Ground contact shadow
  ditherRect(ctx, 3, 38, 22, 5, CHORUS_PAL.obsidianDeep, 11);

  // Wide octagonal obsidian pedestal base
  oRect(ctx, 4, 33, 20, 7, CHORUS_PAL.obsidianMid);
  ctx.fillStyle = CHORUS_PAL.obsidianHi;
  ctx.fillRect(5, 33, 18, 2);
  ctx.fillStyle = CHORUS_PAL.silverDim;
  ctx.fillRect(6, 33, 16, 1);
  // Stepped collar ring around base
  oRect(ctx, 7, 29, 14, 5, CHORUS_PAL.obsidian);
  ctx.fillStyle = pulseBright ? CHORUS_PAL.magenta : CHORUS_PAL.violetDark;
  ctx.fillRect(8, 31, 12, 1);
  ctx.fillStyle = CHORUS_PAL.silver;
  ctx.fillRect(9, 29, 10, 1);

  // Flanking containment fins (symmetrical obsidian harp-anchor wings)
  oRect(ctx, 4, 15, 3, 15, CHORUS_PAL.obsidian);
  ctx.fillStyle = CHORUS_PAL.obsidianRim;
  ctx.fillRect(4, 16, 1, 13);
  oRect(ctx, 21, 15, 3, 15, CHORUS_PAL.obsidian);
  ctx.fillStyle = CHORUS_PAL.obsidianRim;
  ctx.fillRect(23, 16, 1, 13);
  // Silver wire struts linking fins to core
  ctx.fillStyle = CHORUS_PAL.silverDim;
  ctx.fillRect(7, 19, 2, 1);
  ctx.fillRect(19, 19, 2, 1);
  ctx.fillRect(7, 25, 2, 1);
  ctx.fillRect(19, 25, 2, 1);

  // Tall obsidian spire obelisk body
  oRect(ctx, 9, 9, 10, 21, CHORUS_PAL.obsidian);
  ctx.fillStyle = CHORUS_PAL.obsidianMid;
  ctx.fillRect(10, 10, 8, 19);
  ctx.fillStyle = CHORUS_PAL.obsidianRim;
  ctx.fillRect(10, 10, 1, 18);

  // Glowing captured data core fissure down the spire center
  ctx.fillStyle = pulseBright ? CHORUS_PAL.magentaBright : CHORUS_PAL.violet;
  ctx.fillRect(13, 12, 2, 15);
  ctx.fillStyle = pulseBright ? CHORUS_PAL.silverBright : CHORUS_PAL.lilac;
  ctx.fillRect(13, 14, 1, 11);
  // Horizontal rune data ticks
  for (let y = 14; y <= 24; y += 3) {
    ctx.fillStyle = pulseBright ? CHORUS_PAL.silver : CHORUS_PAL.indigo;
    ctx.fillRect(11, y, 2, 1);
    ctx.fillRect(15, y, 2, 1);
  }

  // Stepped spire crown & floating data diamond halo
  oRect(ctx, 10, 6, 8, 3, CHORUS_PAL.obsidianHi);
  ctx.fillStyle = CHORUS_PAL.silver;
  ctx.fillRect(11, 6, 6, 1);
  ctx.fillStyle = CHORUS_PAL.outline;
  ctx.fillRect(12, 1, 4, 4);
  ctx.fillStyle = pulseBright ? CHORUS_PAL.magentaBright : CHORUS_PAL.violetBright;
  ctx.fillRect(13, 1, 2, 4);
  ctx.fillRect(12, 2, 4, 2);
  ctx.fillStyle = CHORUS_PAL.silverBright;
  ctx.fillRect(13, 2, 2, 1);

  return c;
}

// ==================== FLOOR, WALLS, BANNER & CATHEDRAL SLATE RING ====================

function bakeChorusFloorAndWalls(
  viewW: number,
  viewH: number,
  roomArena: ArenaRect,
  items: readonly HubInteractableInstance[]
): {
  canvas: HTMLCanvasElement;
  spireCenter: { x: number; y: number };
  filaments: ChorusFilament[];
  shimmerTiles: ChorusShimmerTile[];
} {
  const cw = Math.max(64, Math.round(viewW / PX));
  const ch = Math.max(64, Math.round(viewH / PX));
  const [canvas, ctx] = makeCanvas(cw, ch);
  const rng = new ChorusRng(77031);

  const ax = Math.round(roomArena.x / PX);
  const ay = Math.round(roomArena.y / PX);
  const aw = Math.round(roomArena.w / PX);
  const ah = Math.round(roomArena.h / PX);
  const cx = Math.round(ax + aw / 2);
  const cy = Math.round(ay + ah / 2);

  // Locate the captured Data-Spire center-east
  const spireItem = items.find((i) => i.id === 'chorus_spire');
  const sx = spireItem ? Math.round(spireItem.cx / PX) : Math.round(ax + aw * 0.64);
  const sy = spireItem ? Math.round((spireItem.rect.y + spireItem.rect.h - 10) / PX) : cy;

  // 1. Exterior dark void surround
  ctx.fillStyle = CHORUS_PAL.void;
  ctx.fillRect(0, 0, cw, ch);

  // 2. Orderly dark slate cathedral floor tiles (16x16 art px, clear & readable)
  for (let ty = ay; ty < ay + ah; ty += TILE) {
    for (let tx = ax; tx < ax + aw; tx += TILE) {
      const tw = Math.min(TILE, ax + aw - tx);
      const th = Math.min(TILE, ay + ah - ty);
      const checker = ((Math.floor((tx - ax) / TILE) + Math.floor((ty - ay) / TILE)) & 1) === 0;
      const base = checker ? CHORUS_PAL.floorBase : CHORUS_PAL.floorSlate;
      ctx.fillStyle = base;
      ctx.fillRect(tx, ty, tw, th);
      // Clean recessed slate tile seams
      ctx.fillStyle = CHORUS_PAL.floorSeam;
      ctx.fillRect(tx, ty, tw, 1);
      ctx.fillRect(tx, ty, 1, th);
      // Faint corner inlay tick on alternating tiles for cathedral order
      if (tw >= 10 && th >= 10 && (checker || rng.next() < 0.35)) {
        ctx.fillStyle = CHORUS_PAL.floorSlateHi;
        ctx.fillRect(tx + 2, ty + 2, 1, 1);
        ctx.fillRect(tx + tw - 3, ty + th - 3, 1, 1);
      }
    }
  }

  // 3. Concentric dark slate tile ring & inlaid silver-violet seams around the center-east Data-Spire
  ditherRing(ctx, sx, sy, 36, 26, 0.72, CHORUS_PAL.slateRing, 14);
  ditherRing(ctx, sx, sy, 26, 18, 0.65, CHORUS_PAL.slateRingHi, 13);
  ditherRing(ctx, sx, sy, 18, 12, 0.0, CHORUS_PAL.obsidianDeep, 10);
  // Crisp inlaid floor seam octagon around the spire
  ctx.fillStyle = CHORUS_PAL.silverDim;
  ctx.fillRect(sx - 24, sy - 17, 48, 1);
  ctx.fillRect(sx - 24, sy + 17, 48, 1);
  ctx.fillRect(sx - 34, sy - 8, 1, 17);
  ctx.fillRect(sx + 34, sy - 8, 1, 17);
  drawPixelLine(ctx, sx - 34, sy - 8, sx - 24, sy - 17, 1, 1);
  drawPixelLine(ctx, sx + 24, sy - 17, sx + 34, sy - 8, 1, 1);
  drawPixelLine(ctx, sx - 34, sy + 8, sx - 24, sy + 17, 1, 1);
  drawPixelLine(ctx, sx + 24, sy + 17, sx + 34, sy + 8, 1, 1);
  // Repaint clean indigo/silver cardinal socket seams
  const sockets: Array<[number, number, 'silver' | 'violet' | 'magenta']> = [
    [sx - 26, sy - 12, 'silver'],
    [sx + 26, sy - 12, 'silver'],
    [sx - 30, sy + 6, 'violet'],
    [sx + 30, sy + 6, 'violet'],
    [sx - 18, sy + 15, 'magenta'],
    [sx + 18, sy + 15, 'magenta'],
  ];
  for (const [fx, fy] of sockets) {
    oRect(ctx, fx - 1, fy - 1, 3, 2, CHORUS_PAL.obsidianHi);
    ctx.fillStyle = CHORUS_PAL.silver;
    ctx.fillRect(fx, fy - 1, 1, 1);
  }

  // 4. Clean symmetrical walkway runner from the WEST doorway straight east to the spire ring
  const exitDoor = items.find((i) => i.id === 'door_chorus_exit');
  const dx = exitDoor ? Math.round((exitDoor.rect.x + exitDoor.rect.w) / PX) : ax + 8;
  const dy = exitDoor ? Math.round(exitDoor.cy / PX) : cy;
  const pathEndX = sx - 35;
  if (pathEndX > dx + 2) {
    ctx.fillStyle = CHORUS_PAL.slateRingDark;
    ctx.fillRect(dx, dy - 10, pathEndX - dx, 20);
    ctx.fillStyle = CHORUS_PAL.slateRing;
    ctx.fillRect(dx, dy - 8, pathEndX - dx, 16);
    // Clean twin silver-violet conduit lines leading the eye from door to spire
    ctx.fillStyle = CHORUS_PAL.silverDim;
    ctx.fillRect(dx + 2, dy - 9, pathEndX - dx - 2, 1);
    ctx.fillRect(dx + 2, dy + 8, pathEndX - dx - 2, 1);
    ctx.fillStyle = CHORUS_PAL.violetDark;
    ctx.fillRect(dx + 2, dy, pathEndX - dx - 2, 1);
  }

  // 5. Outer thick obsidian cathedral walls & tall ribs
  const wt = 10;
  // North tall wall
  oRect(ctx, ax - wt, ay - 22, aw + wt * 2, 22, CHORUS_PAL.obsidianDeep);
  // Symmetrical vertical obsidian cathedral pilasters along north wall
  for (let rx = ax + 14; rx < ax + aw - 12; rx += 22) {
    ctx.fillStyle = CHORUS_PAL.obsidian;
    ctx.fillRect(rx, ay - 21, 4, 20);
    ctx.fillStyle = CHORUS_PAL.obsidianHi;
    ctx.fillRect(rx, ay - 21, 1, 20);
    ctx.fillStyle = CHORUS_PAL.violetDeep;
    ctx.fillRect(rx + 2, ay - 18, 1, 14);
  }
  // Overhead rafter silver-trimmed cornice beam
  ctx.fillStyle = CHORUS_PAL.outline;
  ctx.fillRect(ax - wt, ay - 20, aw + wt * 2, 4);
  ctx.fillStyle = CHORUS_PAL.obsidianMid;
  ctx.fillRect(ax - wt, ay - 19, aw + wt * 2, 2);
  ctx.fillStyle = CHORUS_PAL.silverDim;
  ctx.fillRect(ax - wt, ay - 19, aw + wt * 2, 1);
  // Deep quiet shadow skirt along base of north wall
  ditherRect(ctx, ax, ay, aw, 6, CHORUS_PAL.obsidianDeep, 7);

  // Side & south walls
  oRect(ctx, ax - wt, ay, wt, ah, CHORUS_PAL.obsidianDeep);
  oRect(ctx, ax + aw, ay, wt, ah, CHORUS_PAL.obsidianDeep);
  oRect(ctx, ax - wt, ay + ah, aw + wt * 2, wt, CHORUS_PAL.obsidianDeep);
  // Subtle silver-violet inner trim lines
  ctx.fillStyle = CHORUS_PAL.violetDark;
  ctx.fillRect(ax - 2, ay, 2, ah);
  ctx.fillRect(ax + aw, ay, 2, ah);
  ctx.fillRect(ax, ay + ah, aw, 2);
  ctx.fillStyle = CHORUS_PAL.silverDim;
  ctx.fillRect(ax - 1, ay, 1, ah);
  ctx.fillRect(ax + aw, ay, 1, ah);

  // 6. Quiet edge shadows along corners (never obscuring walkable floor or player)
  ditherRect(ctx, ax, ay, 18, 18, CHORUS_PAL.obsidianDeep, 4);
  ditherRect(ctx, ax + aw - 18, ay, 18, 18, CHORUS_PAL.obsidianDeep, 4);
  ditherRect(ctx, ax, ay + ah - 18, 18, 18, CHORUS_PAL.obsidianDeep, 4);
  ditherRect(ctx, ax + aw - 18, ay + ah - 18, 18, 18, CHORUS_PAL.obsidianDeep, 4);

  // 7. NORTH WALL: Chorus-Bound banner hung symmetrically at center
  const bx = cx - 14;
  const by = ay - 18;
  // Pale silver crossbar with pointed finials
  oRect(ctx, bx - 3, by, 34, 2, CHORUS_PAL.silver);
  ctx.fillStyle = CHORUS_PAL.silverBright;
  ctx.fillRect(bx - 3, by, 2, 1);
  ctx.fillRect(bx + 29, by, 2, 1);
  // Deep obsidian & void-violet pennant
  oRect(ctx, bx, by + 2, 28, 14, CHORUS_PAL.obsidian);
  ctx.fillStyle = CHORUS_PAL.violetDeep;
  ctx.fillRect(bx + 1, by + 3, 26, 11);
  // Silver edge threads
  ctx.fillStyle = CHORUS_PAL.silverMid;
  ctx.fillRect(bx + 2, by + 3, 1, 10);
  ctx.fillRect(bx + 25, by + 3, 1, 10);
  // Pointed swallowtail notches at bottom
  ctx.fillStyle = CHORUS_PAL.obsidianDeep;
  ctx.fillRect(bx + 11, by + 13, 6, 3);
  ctx.fillRect(bx + 12, by + 12, 4, 1);
  // Symmetrical diamond/eye Chorus-Bound glyph in pale silver & magenta
  ctx.fillStyle = CHORUS_PAL.violetBright;
  ctx.fillRect(bx + 13, by + 4, 2, 7);
  ctx.fillRect(bx + 11, by + 6, 6, 3);
  ctx.fillRect(bx + 9, by + 7, 10, 1);
  ctx.fillStyle = CHORUS_PAL.magentaBright;
  ctx.fillRect(bx + 13, by + 7, 2, 1);
  ctx.fillStyle = CHORUS_PAL.silverBright;
  ctx.fillRect(bx + 12, by + 6, 1, 1);

  // 8. Build taut harp-string filaments anchored from high rafters down to the spire floor sockets
  const filaments: ChorusFilament[] = sockets.map(([fx, fy, tone], idx) => {
    const spreadX = (idx % 2 === 0 ? -1 : 1) * (12 + Math.floor(idx / 2) * 8);
    return {
      topX: (fx + spreadX) * PX,
      topY: (ay - 19) * PX,
      floorX: fx * PX,
      floorY: fy * PX,
      tone,
    };
  });

  // 9. Select a few slate floor tile edges around the spire to subtly shimmer by 1 art pixel
  const shimmerTiles: ChorusShimmerTile[] = [
    { x: (sx - 24) * PX, y: (sy - 17) * PX, len: 10 * PX, horizontal: true, phaseOffset: 0 },
    { x: (sx + 14) * PX, y: (sy - 17) * PX, len: 10 * PX, horizontal: true, phaseOffset: 1 },
    { x: (sx - 24) * PX, y: (sy + 17) * PX, len: 10 * PX, horizontal: true, phaseOffset: 2 },
    { x: (sx + 14) * PX, y: (sy + 17) * PX, len: 10 * PX, horizontal: true, phaseOffset: 3 },
    { x: (sx - 34) * PX, y: (sy - 4) * PX, len: 8 * PX, horizontal: false, phaseOffset: 1 },
    { x: (sx + 34) * PX, y: (sy - 4) * PX, len: 8 * PX, horizontal: false, phaseOffset: 3 },
  ];

  return {
    canvas,
    spireCenter: { x: sx * PX, y: sy * PX },
    filaments,
    shimmerTiles,
  };
}

// ==================== ENVIRONMENT BUILDER & CACHE ====================

let cachedChorusEnv: ChorusEnvironmentData | null = null;
let cachedSpireOff: HTMLCanvasElement | null = null;
let cachedSpireOn: HTMLCanvasElement | null = null;

function buildKey(viewW: number, viewH: number, roomArena: ArenaRect): string {
  return `chorus_v1|${Math.round(viewW)}x${Math.round(viewH)}:${Math.round(roomArena.x)},${Math.round(roomArena.y)},${Math.round(roomArena.w)},${Math.round(roomArena.h)}`;
}

export function ensureChorusEnvironment(
  viewW: number,
  viewH: number,
  roomArena: ArenaRect,
  items: readonly HubInteractableInstance[]
): ChorusEnvironmentData {
  const key = buildKey(viewW, viewH, roomArena);
  if (cachedChorusEnv && cachedChorusEnv.key === key) {
    return cachedChorusEnv;
  }

  const { canvas: floorAndWalls, spireCenter, filaments, shimmerTiles } =
    bakeChorusFloorAndWalls(viewW, viewH, roomArena, items);

  const ax = Math.round(roomArena.x);
  const ay = Math.round(roomArena.y);
  const aw = Math.round(roomArena.w);
  const ah = Math.round(roomArena.h);
  const cx = Math.round(ax + aw / 2);

  const props: ChorusProp[] = [];
  const colliders: HubRect[] = [];

  const addProp = (
    id: string,
    kind: ChorusPropKind,
    x: number,
    y: number,
    sprite: HTMLCanvasElement,
    solid: boolean,
    phaseOffset = 0
  ): ChorusProp => {
    const sx = snapPx(x);
    const sy = snapPx(y);
    const w = sprite.width * PX;
    const h = sprite.height * PX;
    const collider = solid
      ? { x: sx + 4, y: sy + Math.round(h * 0.45), w: w - 8, h: Math.round(h * 0.52) }
      : undefined;
    if (collider) colliders.push(collider);
    const p: ChorusProp = {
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
    };
    props.push(p);
    return p;
  };

  // Symmetrical north wall: tall narrow listening booths + recessed server racks flanking the banner
  const boothSprite = bakeListeningBooth();
  const rackSprite = bakeServerRack();
  addProp('booth_nw', 'listening_booth', ax + 24, ay - 8, boothSprite, true, 0);
  addProp('rack_nw', 'server_rack', ax + 76, ay - 4, rackSprite, true, 1);
  addProp('rack_ne', 'server_rack', ax + aw - 76 - rackSprite.width * PX, ay - 4, rackSprite, true, 2);
  addProp('booth_ne', 'listening_booth', ax + aw - 24 - boothSprite.width * PX, ay - 8, boothSprite, true, 3);

  // Symmetrical south wall: mirrored listening booths & recessed server racks
  const southBoothY = ay + ah - boothSprite.height * PX + 2;
  const southRackY = ay + ah - rackSprite.height * PX + 2;
  addProp('booth_sw', 'listening_booth', ax + 24, southBoothY, boothSprite, true, 2);
  addProp('rack_sw', 'server_rack', ax + 76, southRackY, rackSprite, true, 3);
  addProp('rack_se', 'server_rack', ax + aw - 76 - rackSprite.width * PX, southRackY, rackSprite, true, 0);
  addProp('booth_se', 'listening_booth', ax + aw - 24 - boothSprite.width * PX, southBoothY, boothSprite, true, 1);

  // Beside the spire (north & south flanks): rune plates & cracked memory-slates hovering over obsidian pedestals
  const pedSprite = bakeMemoryPedestal();
  const spireItem = items.find((i) => i.id === 'chorus_spire');
  const spCx = spireItem ? spireItem.cx : Math.round(ax + aw * 0.64);
  const spCy = spireItem ? spireItem.rect.y + spireItem.rect.h - 20 : Math.round(ay + ah / 2);
  const pedOffsetX = Math.max(52, Math.min(70, Math.round(aw * 0.14)));
  addProp(
    'slate_n',
    'memory_slate_pedestal',
    spCx - pedOffsetX - (pedSprite.width * PX) / 2,
    Math.max(ay + 42, spCy - 66),
    pedSprite,
    true,
    0
  );
  addProp(
    'slate_s',
    'memory_slate_pedestal',
    spCx - pedOffsetX - (pedSprite.width * PX) / 2,
    Math.min(ay + ah - 76, spCy + 28),
    pedSprite,
    true,
    2
  );

  // Relic displays arranged orderly & near-symmetrically on the east flanks around the Data-Spire
  const relicSprite = bakeRelicPlinth();
  const needleSprite = bakeStasisNeedle();
  const bladeSprite = bakePhaseBladeStand();
  const projSprite = bakeVoidTetherBase();
  const rightColX = ax + aw - 44;
  addProp('relic_swarm_ne', 'swarm_reliquary', rightColX, Math.max(ay + 46, spCy - 78), relicSprite, true, 0);
  addProp('relic_swarm_se', 'swarm_reliquary', rightColX, Math.min(ay + ah - 82, spCy + 34), relicSprite, true, 2);
  addProp('blade_display_e', 'phase_blade_display', rightColX + 2, spCy - Math.round((bladeSprite.height * PX) / 2), bladeSprite, true, 1);

  // Symmetrical flanking Stasis Needles & Void-Tether projectors framing the cathedral center aisle
  const midFlankX = Math.max(ax + 128, Math.min(cx - 18, spCx - pedOffsetX - 58));
  addProp('needle_n', 'stasis_needle', midFlankX, ay + 48, needleSprite, true, 0);
  addProp('needle_s', 'stasis_needle', midFlankX, ay + ah - 102, needleSprite, true, 2);
  addProp('projector_ne', 'void_tether_projector', Math.min(rightColX - 44, spCx + 42), Math.max(ay + 52, spCy - 68), projSprite, true, 1);
  addProp('projector_se', 'void_tether_projector', Math.min(rightColX - 44, spCx + 42), Math.min(ay + ah - 80, spCy + 30), projSprite, true, 3);

  // One empty obsidian & violet exo-suit on a stand in the calm NW alcove (clear of west door path!)
  const suitSprite = bakeChorusExosuit();
  addProp('chorus_exosuit', 'chorus_exosuit', ax + 68, ay + 42, suitSprite, true, 0);

  cachedChorusEnv = {
    key,
    floorAndWalls,
    roomArena,
    props,
    colliders,
    spireCenter,
    filaments,
    shimmerTiles,
  };
  return cachedChorusEnv;
}

// ==================== RUNTIME RENDERERS ====================

export function renderChorusEnvironmentBase(
  ctx: CanvasRenderingContext2D,
  env: ChorusEnvironmentData,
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

  // Subtle shared-rhythm floor glow halo beneath the Data-Spire (no strobing)
  const pulse = getSharedPulseStep(time, reducedMotion);
  const haloAlpha = pulse === 2 ? 0.2 : pulse === 1 || pulse === 3 ? 0.14 : 0.09;
  ctx.globalAlpha = haloAlpha;
  ctx.fillStyle = pulse === 2 ? CHORUS_PAL.magenta : CHORUS_PAL.violet;
  ctx.fillRect(env.spireCenter.x - 42, env.spireCenter.y - 26, 84, 52);
  ctx.globalAlpha = haloAlpha * 1.25;
  ctx.fillStyle = CHORUS_PAL.indigo;
  ctx.fillRect(env.spireCenter.x - 24, env.spireCenter.y - 14, 48, 28);
  ctx.globalAlpha = 1;

  // A few floor tile edges shimmer quietly by 1 art pixel
  if (!reducedMotion) {
    for (const tile of env.shimmerTiles) {
      if (((pulse + tile.phaseOffset) & 3) === 0) {
        ctx.fillStyle = CHORUS_PAL.silver;
        if (tile.horizontal) {
          ctx.fillRect(tile.x, tile.y - PX, tile.len, PX);
        } else {
          ctx.fillRect(tile.x + PX, tile.y, PX, tile.len);
        }
      }
    }
  }

  ctx.restore();
}

export function drawChorusProp(
  ctx: CanvasRenderingContext2D,
  prop: ChorusProp,
  time: number,
  reducedMotion = false
): void {
  const pulse = getSharedPulseStep(time, reducedMotion);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(prop.sprite, prop.x, prop.y, prop.w, prop.h);

  // Hovering cracked memory-slates & rune plates rotating gently in sync with the shared pulse
  if (prop.kind === 'memory_slate_pedestal') {
    const bob = reducedMotion ? 0 : (pulse === 1 || pulse === 2 ? -PX : 0);
    const rotStep = (pulse + prop.phaseOffset) % 4;
    const slateW = rotStep === 1 || rotStep === 3 ? 4 * PX : rotStep === 2 ? 2 * PX : 6 * PX;
    const cx = prop.x + Math.round(prop.w / 2);
    const topY = prop.y + PX + bob;
    ctx.fillStyle = CHORUS_PAL.outline;
    ctx.fillRect(cx - slateW / 2 - PX, topY - PX, slateW + PX * 2, 7 * PX + PX * 2);
    ctx.fillStyle = CHORUS_PAL.obsidianMid;
    ctx.fillRect(cx - slateW / 2, topY, slateW, 7 * PX);
    // Cracked pale-silver rune etchings inside the slate
    ctx.fillStyle = pulse === 2 ? CHORUS_PAL.magentaBright : CHORUS_PAL.silverBright;
    ctx.fillRect(cx - Math.floor(slateW / 4), topY + PX, PX, 3 * PX);
    if (slateW >= 4 * PX) {
      ctx.fillStyle = CHORUS_PAL.lilac;
      ctx.fillRect(cx + PX, topY + 4 * PX, PX, PX);
    }
    // Faint rune plate halo dot beneath
    ctx.fillStyle = CHORUS_PAL.violetBright;
    ctx.fillRect(cx - PX, prop.y + 8 * PX, 2 * PX, PX);
  }

  // Floating geometric Swarm-Reliquaries drifting calmly above their plinths
  if (prop.kind === 'swarm_reliquary') {
    const drift = reducedMotion ? 0 : (pulse === 1 || pulse === 2 ? -PX : 0);
    const cx = prop.x + Math.round(prop.w / 2);
    const cy = prop.y + 6 * PX + drift;
    // Outer orbiting silver pixels
    const orbX = reducedMotion ? 4 * PX : (pulse % 2 === 0 ? 4 * PX : 5 * PX);
    ctx.fillStyle = CHORUS_PAL.silver;
    ctx.fillRect(cx - orbX, cy, PX, PX);
    ctx.fillRect(cx + orbX - PX, cy, PX, PX);
    // Geometric diamond octahedron core
    ctx.fillStyle = CHORUS_PAL.outline;
    ctx.fillRect(cx - 3 * PX, cy - 3 * PX, 6 * PX, 6 * PX);
    ctx.fillStyle = CHORUS_PAL.violet;
    ctx.fillRect(cx - 2 * PX, cy - 2 * PX, 4 * PX, 4 * PX);
    ctx.fillRect(cx - PX, cy - 3 * PX, 2 * PX, 6 * PX);
    ctx.fillStyle = pulse === 2 ? CHORUS_PAL.magentaBright : CHORUS_PAL.silverBright;
    ctx.fillRect(cx - PX, cy - PX, 2 * PX, 2 * PX);
  }

  // Phase-Blades: slender hovering silver-magenta blade that flickers occasionally (no strobing)
  if (prop.kind === 'phase_blade_display') {
    const flickerDim = !reducedMotion && Math.floor(time * 2.1) % 7 === 0;
    const cx = prop.x + Math.round(prop.w / 2);
    const bladeTop = prop.y + PX;
    const offsetX = flickerDim ? PX : 0;
    ctx.globalAlpha = flickerDim ? 0.55 : 1;
    ctx.fillStyle = CHORUS_PAL.outline;
    ctx.fillRect(cx - 2 * PX + offsetX, bladeTop, 4 * PX, 14 * PX);
    ctx.fillStyle = flickerDim ? CHORUS_PAL.indigo : CHORUS_PAL.silverBright;
    ctx.fillRect(cx - PX + offsetX, bladeTop + PX, 2 * PX, 10 * PX);
    ctx.fillStyle = CHORUS_PAL.magentaBright;
    ctx.fillRect(cx + offsetX, bladeTop + 2 * PX, PX, 8 * PX);
    // Hilt guard
    ctx.fillStyle = CHORUS_PAL.obsidianHi;
    ctx.fillRect(cx - 3 * PX, bladeTop + 11 * PX, 6 * PX, 2 * PX);
    ctx.fillStyle = CHORUS_PAL.silver;
    ctx.fillRect(cx - 2 * PX, bladeTop + 11 * PX, 4 * PX, PX);
    ctx.globalAlpha = 1;
  }

  // Void-Tether projectors: ringed magenta-silver floating disc drifting gently
  if (prop.kind === 'void_tether_projector') {
    const drift = reducedMotion ? 0 : (pulse === 2 || pulse === 3 ? -PX : 0);
    const cx = prop.x + Math.round(prop.w / 2);
    const cy = prop.y + 8 * PX + drift;
    ctx.fillStyle = CHORUS_PAL.outline;
    ctx.fillRect(cx - 5 * PX, cy - 2 * PX, 10 * PX, 4 * PX);
    ctx.fillStyle = CHORUS_PAL.obsidianHi;
    ctx.fillRect(cx - 4 * PX, cy - PX, 8 * PX, 2 * PX);
    ctx.fillStyle = pulse === 2 ? CHORUS_PAL.magentaBright : CHORUS_PAL.violet;
    ctx.fillRect(cx - 3 * PX, cy - PX, 6 * PX, PX);
    ctx.fillStyle = CHORUS_PAL.silverBright;
    ctx.fillRect(cx - PX, cy - 3 * PX, 2 * PX, 2 * PX);
  }

  // Listening booth subtle quiet status slit synced to shared pulse
  if (prop.kind === 'listening_booth') {
    const lit = (pulse + prop.phaseOffset) % 4 === 0;
    ctx.fillStyle = lit ? CHORUS_PAL.magenta : CHORUS_PAL.violetDark;
    ctx.fillRect(prop.x + 7 * PX, prop.y + 4 * PX, 2 * PX, PX);
  }

  // Server rack calm alternating data LEDs
  if (prop.kind === 'server_rack') {
    const rowLit = (pulse + prop.phaseOffset) % 4;
    ctx.fillStyle = CHORUS_PAL.silverBright;
    ctx.fillRect(prop.x + 5 * PX, prop.y + (5 + rowLit * 3) * PX, PX, PX);
    ctx.fillStyle = CHORUS_PAL.magentaBright;
    ctx.fillRect(prop.x + 6 * PX, prop.y + (5 + rowLit * 3) * PX, PX, PX);
  }

  ctx.restore();
}

export function drawChorusSpire(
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
  if (!cachedSpireOff) cachedSpireOff = bakeDataSpireSprite(false);
  if (!cachedSpireOn) cachedSpireOn = bakeDataSpireSprite(true);

  const pulse = getSharedPulseStep(time, reducedMotion);
  const sprite = pulse === 2 ? cachedSpireOn : cachedSpireOff;
  const drawW = sprite.width * PX;
  const drawH = sprite.height * PX;
  const drawX = Math.round(item.cx - drawW / 2);
  const drawY = Math.round(item.rect.y + item.rect.h - drawH + 4);

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sprite, drawX, drawY, drawW, drawH);

  if (isActive) {
    drawActiveOutline(
      ctx,
      item.rect.x - 4,
      item.rect.y - 4,
      item.rect.w + 8,
      item.rect.h + 8,
      item.color,
      CHORUS_PAL.silverBright
    );
  }
  ctx.restore();
}

/**
 * Draws the taut silver-violet cathedral filaments running from the rafters
 * straight into floor seam sockets around the Data-Spire — clean like harp strings,
 * pulsing calmly together in one shared rhythm (no sparks, no strobing).
 */
export function drawChorusAtmosphere(
  ctx: CanvasRenderingContext2D,
  env: ChorusEnvironmentData,
  time: number,
  reducedMotion = false
): void {
  const pulse = getSharedPulseStep(time, reducedMotion);
  ctx.save();
  ctx.imageSmoothingEnabled = false;

  for (const fil of env.filaments) {
    const x0 = Math.round(fil.topX / PX);
    const y0 = Math.round(fil.topY / PX);
    const x1 = Math.round(fil.floorX / PX);
    const y1 = Math.round(fil.floorY / PX);

    // Pick stepped filament color based on one shared cathedral pulse
    let col: string = CHORUS_PAL.silverDim;
    if (fil.tone === 'silver') {
      col = pulse === 2 ? CHORUS_PAL.silverBright : pulse === 0 ? CHORUS_PAL.silverDim : CHORUS_PAL.silver;
    } else if (fil.tone === 'magenta') {
      col = pulse === 2 ? CHORUS_PAL.magentaBright : pulse === 0 ? CHORUS_PAL.violetDark : CHORUS_PAL.magenta;
    } else {
      col = pulse === 2 ? CHORUS_PAL.violetBright : pulse === 0 ? CHORUS_PAL.violetDark : CHORUS_PAL.lilac;
    }

    // Crisp 1-art-px taut line using Bresenham stepping
    ctx.fillStyle = col;
    const dx = Math.abs(x1 - x0);
    const dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx - dy;
    let cx = x0;
    let cy = y0;
    let safety = 0;
    ctx.globalAlpha = pulse === 2 ? 0.92 : 0.72;
    while (safety++ < 600) {
      ctx.fillRect(cx * PX, cy * PX, PX, PX);
      if (cx === x1 && cy === y1) break;
      const e2 = 2 * err;
      if (e2 > -dy) {
        err -= dy;
        cx += sx;
      }
      if (e2 < dx) {
        err += dx;
        cy += sy;
      }
    }

    // Floor socket node glint synced with shared pulse
    ctx.globalAlpha = 1;
    ctx.fillStyle = pulse === 2 ? CHORUS_PAL.silverBright : CHORUS_PAL.violet;
    ctx.fillRect(fil.floorX - PX, fil.floorY - PX, 2 * PX, PX);
  }

  ctx.restore();
}
