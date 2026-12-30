/**
 * Procedural pixel-art "machine sector" arena renderer for The Crucible.
 * VISUALS ONLY: never modifies play bounds, collision, HUD layout, or gameplay.
 *
 * The brass trim line sits EXACTLY on the real play bounds (`this.arena`),
 * the floor extends edge-to-edge across the entire play area, and any
 * decorative wall band sits strictly OUTSIDE the real bounds (capped at
 * min(16 art px, 5.5% of arena width)) in the clear space before screen edges
 * and HUD bars.
 */

import type { FactionId } from './factions';
import { getObstacleWorldPos, type SectorObstacle } from './sectorMap';
import { getFactionTheme, type ArenaTrimStyle } from './theme';
import {
  bakeBackdropDressing,
  bakeFloorZonesAndWalkways,
  bakeRoomDressing,
  bakeWallBandDressing,
  getDressingDevRevision,
  isBackdropDressingEnabled,
  isRoomDressingEnabled,
  renderBackdropAnims,
  renderBreakableLampLightPools,
  renderRoomDressingEmitters,
  type BackdropAnim,
  type DressingPaletteInput,
  type RoomDressingContext,
  type RoomDressingState,
  type WallLedAnim,
} from './roomDressing';
import { renderPixelCoverObstacles } from './setPieceSprites';
import {
  renderPixelArcAnomaly,
  renderPixelCoolantPuddles,
  renderPixelPowerSurgeZones,
} from './hazardPixelSprites';
import { drawPixelArc, drawPixelArcDots, drawPixelLine } from './fxSprites';

// ==================== CONFIGURABLE CONSTANTS ====================
export type ArenaBiomeStrategy = 'perRoom' | 'perRun';

export type ArcAnomalyPhase = 'idle' | 'telegraph' | 'surge' | 'cooldown';

export type ThermalGratePhase = 'cool' | 'warning' | 'burst';

export const THERMAL_GRATE_COOL_SEC = 2.0;
export const THERMAL_GRATE_WARN_SEC = 0.8;
export const THERMAL_GRATE_BURST_SEC = 1.2;
export const THERMAL_GRATE_CYCLE_SEC =
  THERMAL_GRATE_COOL_SEC + THERMAL_GRATE_WARN_SEC + THERMAL_GRATE_BURST_SEC; // 4.0s
export const THERMAL_GRATE_STAGGER_SEC = 1.35;

export function getThermalGrateState(
  worldTime: number,
  staggerIndex: number
): { phase: ThermalGratePhase; phaseProgress: number } {
  const offset = staggerIndex * THERMAL_GRATE_STAGGER_SEC;
  const t = ((worldTime + offset) % THERMAL_GRATE_CYCLE_SEC + THERMAL_GRATE_CYCLE_SEC) % THERMAL_GRATE_CYCLE_SEC;
  if (t < THERMAL_GRATE_COOL_SEC) {
    return { phase: 'cool', phaseProgress: t / THERMAL_GRATE_COOL_SEC };
  }
  if (t < THERMAL_GRATE_COOL_SEC + THERMAL_GRATE_WARN_SEC) {
    return {
      phase: 'warning',
      phaseProgress: (t - THERMAL_GRATE_COOL_SEC) / THERMAL_GRATE_WARN_SEC,
    };
  }
  return {
    phase: 'burst',
    phaseProgress:
      (t - THERMAL_GRATE_COOL_SEC - THERMAL_GRATE_WARN_SEC) / THERMAL_GRATE_BURST_SEC,
  };
}

export interface ArcAnomalyTrailNode {
  x: number;
  y: number;
  life: number;
  maxLife: number;
}

export interface ArcAnomalyRenderState {
  x: number;
  y: number;
  radius: number;
  phase: ArcAnomalyPhase;
  timer: number;
  duration: number;
  targetX: number;
  targetY: number;
  dampened: boolean;
  trail: ArcAnomalyTrailNode[];
  hitFlash?: boolean;
}

/** Biome variation strategy: 'perRoom' (default) varies floor/seam each room, 'perRun' locks per run seed. */
export const ARENA_BIOME_STRATEGY: ArenaBiomeStrategy = 'perRoom';

/**
 * Integer art-pixel scale (CSS px per art pixel).
 * Value 2 => one 16x16 tile = 32x32 CSS px.
 */
export const ARENA_ART_PIXEL_SIZE = 2;

/** Max decorative wall band thickness outside real bounds as a fraction of arena width (capped at 16 art px / 1 tile). */
export const ARENA_WALL_BAND_PCT = 0.055;

/** Duration of the room-start cosmetic assembly animation in seconds (1.0 - 1.4s). */
export const ARENA_ASSEMBLY_DURATION = 1.2;

/**
 * Degradation level mapping (0.0 = pristine, 1.0 = maximum sector failure).
 * - Rooms <= DEGRADATION_PRISTINE_UNTIL_ROOM stay pristine (0.0).
 * - Normal rooms ramp up to DEGRADATION_NORMAL_MAX_LEVEL at DEGRADATION_NORMAL_MAX_ROOM.
 * - Rooms beyond DEGRADATION_NORMAL_MAX_ROOM or bonus rooms degrade further toward 1.0.
 */
export const DEGRADATION_PRISTINE_UNTIL_ROOM = 2;
export const DEGRADATION_NORMAL_MAX_ROOM = 4;
export const DEGRADATION_NORMAL_MAX_LEVEL = 0.7;
export const DEGRADATION_BONUS_PER_DEPTH = 0.1;

// Tier thresholds (0..1)
const DEGRADE_MED_THRESHOLD = 0.32;
const DEGRADE_HIGH_THRESHOLD = 0.62;

// ==================== EXACT PALETTE ====================
const PAL = {
  outline: '#0B1020',
  shadowNavy: '#1C2740',
  cloakBlue: '#2F4560',
  ivory: '#ECE6D4',
  ivoryShade: '#B8B19B',
  brass: '#C9A24A',
  brassDark: '#8A6A28',
  brassLight: '#ECC978',
  cyan: '#3FE0E0',
  cyanDark: '#1A8A96',
  cyanLight: '#C0FBFF',
  magenta: '#D43FD0',
  voidViolet: '#4A237A',
  deadTile: '#05060C',
  // Boss / bonus palette swap accents (deep red + darker wall)
  deepRed: '#7E1E32',
  deepRedBright: '#B82C46',
  bossFloorBase: '#121829',
  bossWallTint: '#101424',
  bossTrimDark: '#6E216C',
} as const;

const TILE = 16;

// Approximate reserved HUD heights in CSS px so exterior walls/label stay clear of compact top HUD bar & corner ActionDeck
const HUD_TOP_CLEAR_CSS = 42;
const HUD_BOTTOM_CLEAR_CSS = 12;

interface ArenaRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface ArenaBuildParams {
  viewW: number;
  viewH: number;
  arena: ArenaRect;
  runSeed: number;
  roomNum: number;
  isBossRoom: boolean;
  isBonusRoom: boolean;
  bonusDepth: number;
  factionId?: FactionId;
  lairIndex?: 1 | 2 | 3;
  animate: boolean;
  /** Optional read-only room geometry used by the isolated visual dressing pass. */
  dressingContext?: RoomDressingContext;
}

interface FloorTileMeta {
  sx: number;
  sy: number;
  /** Normalized reveal threshold in [0, 1] for outside-in sweep. */
  order: number;
  /** True for outer-ring missing tiles so they stay absent during assembly too. */
  missing: boolean;
}

interface FlickerConduit {
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  baseAlpha: number;
  speed: number;
  phase: number;
}

interface WallFragment {
  /** Base position in art pixels (strictly outside real play bounds). */
  x: number;
  y: number;
  w: number;
  h: number;
  amp: number;
  speed: number;
  phase: number;
  axis: 'x' | 'y';
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  hasRivet: boolean;
  color: string;
}

interface ActivePalette {
  isThreat: boolean;
  trimStyle: ArenaTrimStyle;
  floorBase: string;
  wallBase: string;
  wallFace: string;
  wallTopBevel: string;
  wallDarkRecess: string;
  seamColor: string;
  trimMain: string;
  trimDark: string;
  conduitDim: string;
  conduitBright: string;
  stripBase: string;
  rivet: string;
  ceramicMain: string;
  ceramicShade: string;
  kintsugiMain: string;
  labelColor: string;
}

// ==================== DETERMINISTIC PRNG ====================
class MiniRng {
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
    if (maxExclusive <= 1) return 0;
    return Math.floor(this.next() * maxExclusive);
  }
  pick<T>(arr: readonly T[]): T {
    return arr[this.int(arr.length)];
  }
}

function hashSeed(a: number, b: number, c = 0): number {
  let h = (a ^ 0x9e3779b9) >>> 0;
  h = Math.imul(h ^ (b >>> 0), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (c >>> 0), 0xc2b2ae35) >>> 0;
  h ^= h >>> 16;
  return (h >>> 0) || 1;
}

function easeOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 3);
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

/** Deterministic degradation value in [0, 1] from room number and bonus depth. */
export function computeDegradationLevel(
  roomNum: number,
  isBonusRoom: boolean,
  bonusDepth: number
): number {
  if (isBonusRoom && bonusDepth > 0) {
    return clamp01(DEGRADATION_NORMAL_MAX_LEVEL + bonusDepth * DEGRADATION_BONUS_PER_DEPTH);
  }
  const r = Math.max(1, Math.floor(roomNum));
  if (r <= DEGRADATION_PRISTINE_UNTIL_ROOM) return 0;
  if (r <= DEGRADATION_NORMAL_MAX_ROOM) {
    const span = Math.max(1, DEGRADATION_NORMAL_MAX_ROOM - DEGRADATION_PRISTINE_UNTIL_ROOM);
    return clamp01(((r - DEGRADATION_PRISTINE_UNTIL_ROOM) / span) * DEGRADATION_NORMAL_MAX_LEVEL);
  }
  // Beyond deepest standard room (looped runs) continues creeping toward 1.0
  return clamp01(
    DEGRADATION_NORMAL_MAX_LEVEL + (r - DEGRADATION_NORMAL_MAX_ROOM) * DEGRADATION_BONUS_PER_DEPTH
  );
}

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean.length === 3 ? clean.replace(/(.)/g, '$1$1') : clean, 16);
  if (Number.isNaN(n)) return [16, 24, 40];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbMix(hexA: string, hexB: string, t: number): string {
  const k = clamp01(t);
  const [ar, ag, ab] = parseHexRgb(hexA);
  const [br, bg, bb] = parseHexRgb(hexB);
  const r = Math.round(ar + (br - ar) * k);
  const g = Math.round(ag + (bg - ag) * k);
  const b = Math.round(ab + (bb - ab) * k);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

function makePalette(
  isThreat: boolean,
  factionId: FactionId = 'vanguard',
  d = 0,
  lairIndex: 1 | 2 | 3 = 1
): ActivePalette {
  const ft = getFactionTheme(factionId);
  // Visible violet/magenta drift starting at room 3 (DEGRADE_MED_THRESHOLD ~ 0.32)
  const drift = d <= 0 ? 0 : clamp01((d - 0.12) / 0.88);
  const floorDrift = drift * 0.34;
  const seamDrift = drift * 0.42;
  const conduitDrift = drift * 0.5;
  const lairTint = lairIndex === 2 ? '#0e4f68' : lairIndex === 3 ? '#4c1d6e' : null;
  const lairFloorMix = lairIndex === 2 ? 0.18 : lairIndex === 3 ? 0.24 : 0;
  const lairWallMix = lairIndex === 2 ? 0.14 : lairIndex === 3 ? 0.2 : 0;

  if (isThreat) {
    const baseFloor = rgbMix(rgbMix(ft.floorBase, PAL.bossFloorBase, 0.55), PAL.voidViolet, floorDrift * 1.15);
    const baseWall = rgbMix(ft.wallFace, PAL.voidViolet, floorDrift * 0.75);
    return {
      isThreat: true,
      trimStyle: ft.arenaTrimStyle,
      floorBase: lairTint ? rgbMix(baseFloor, lairTint, lairFloorMix * 0.8) : baseFloor,
      wallBase: rgbMix(ft.wallBase, PAL.outline, 0.5),
      wallFace: lairTint ? rgbMix(baseWall, lairTint, lairWallMix) : baseWall,
      wallTopBevel: rgbMix(ft.wallBevel, PAL.shadowNavy, 0.4),
      wallDarkRecess: PAL.outline,
      seamColor: rgbMix(PAL.outline, PAL.voidViolet, seamDrift * 0.6),
      trimMain: ft.arenaTrimStyle === 'brass' ? PAL.magenta : ft.trimMain,
      trimDark: ft.arenaTrimStyle === 'brass' ? PAL.bossTrimDark : ft.trimDark,
      conduitDim: rgbMix(PAL.deepRed, PAL.voidViolet, conduitDrift),
      conduitBright: rgbMix(PAL.deepRedBright, PAL.magenta, conduitDrift * 0.8),
      stripBase: ft.arenaTrimStyle === 'brass' ? PAL.deepRed : ft.stripBase,
      rivet: PAL.deepRed,
      ceramicMain: ft.ceramicMain,
      ceramicShade: ft.ceramicShade,
      kintsugiMain: PAL.magenta,
      labelColor: ft.labelColor,
    };
  }

  const baseFloor = rgbMix(ft.floorBase, PAL.voidViolet, floorDrift);
  const baseWall = rgbMix(ft.wallFace, PAL.voidViolet, floorDrift * 0.6);
  return {
    isThreat: false,
    trimStyle: ft.arenaTrimStyle,
    floorBase: lairTint ? rgbMix(baseFloor, lairTint, lairFloorMix) : baseFloor,
    wallBase: rgbMix(ft.wallBase, PAL.outline, 0.2),
    wallFace: lairTint ? rgbMix(baseWall, lairTint, lairWallMix) : baseWall,
    wallTopBevel: ft.wallBevel,
    wallDarkRecess: PAL.outline,
    seamColor: lairTint ? rgbMix(rgbMix(ft.seamColor, PAL.voidViolet, seamDrift), lairTint, lairFloorMix * 0.6) : rgbMix(ft.seamColor, PAL.voidViolet, seamDrift),
    trimMain: ft.trimMain,
    trimDark: ft.trimDark,
    conduitDim: rgbMix(ft.conduitDim, PAL.voidViolet, conduitDrift * 0.75),
    conduitBright: rgbMix(ft.conduitBright, PAL.magenta, conduitDrift * 0.55),
    stripBase: ft.stripBase,
    rivet: ft.rivet,
    ceramicMain: ft.ceramicMain,
    ceramicShade: ft.ceramicShade,
    kintsugiMain: rgbMix(ft.kintsugiMain, PAL.magenta, drift * 0.3),
    labelColor: ft.labelColor,
  };
}

function createCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

function get2D(c: HTMLCanvasElement): CanvasRenderingContext2D {
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('Could not create offscreen 2D context');
  ctx.imageSmoothingEnabled = false;
  return ctx;
}

type WallSegKind = 'plain' | 'vented' | 'conduit' | 'cracked';
type BiomeSide =
  | 'top'
  | 'bottom'
  | 'left'
  | 'right'
  | 'cornerTL'
  | 'cornerTR'
  | 'cornerBL'
  | 'cornerBR';

interface AlcoveSpec {
  side: 'left' | 'right';
  start: number;
  len: number;
  depth: number;
}

export class ArenaRenderer {
  private artPx = ARENA_ART_PIXEL_SIZE;
  private artW = 0;
  private artH = 0;
  private viewW = 0;
  private viewH = 0;
  private arena: ArenaRect = { x: 0, y: 0, w: 360, h: 640 };

  // Real play bounds in art px (EXACTLY matching this.arena)
  private playX = 0;
  private playY = 0;
  private playW = 0;
  private playH = 0;
  private playX2 = 0;
  private playY2 = 0;

  // Tile grid aligned to real play bounds (whole tiles centered, extending seamlessly to play bounds)
  private tileOriginX = 0;
  private tileOriginY = 0;
  private tilesX = 0;
  private tilesY = 0;

  // Exterior wall band thickness strictly OUTSIDE real play bounds (art px)
  private wallL = 0;
  private wallR = 0;
  private wallT = 0;
  private wallB = 0;

  // Cached offscreen low-res layers
  private backdropCanvas: HTMLCanvasElement | null = null;
  private floorCanvas: HTMLCanvasElement | null = null;
  private conduitCanvas: HTMLCanvasElement | null = null;
  private wallTopCanvas: HTMLCanvasElement | null = null;
  private wallBottomCanvas: HTMLCanvasElement | null = null;
  private wallLeftCanvas: HTMLCanvasElement | null = null;
  private wallRightCanvas: HTMLCanvasElement | null = null;
  private combinedStaticCanvas: HTMLCanvasElement | null = null;
  private animScratchCanvas: HTMLCanvasElement | null = null;

  private tileMetas: FloorTileMeta[] = [];
  private flickerConduits: FlickerConduit[] = [];
  private fragments: WallFragment[] = [];
  private sectorLabel = 'SECTOR 1-A';
  private activePalette: ActivePalette = makePalette(false);
  private degradation = 0;

  private lastKey = '';
  private lastIsThreat = false;
  private lairIndex: 1 | 2 | 3 = 1;
  private dressingState: RoomDressingState | null = null;
  private lastDressingPalette: DressingPaletteInput = {
    outline: PAL.outline,
    floorDark: '#131926',
    floorMid: '#1F2B40',
    floorLit: '#2E405E',
    trimDark: '#4D3C1D',
  };
  private lastBuildParams: ArenaBuildParams | null = null;
  private lastDressingRev = -1;

  // Purely cosmetic assembly timer
  private animElapsed = ARENA_ASSEMBLY_DURATION;
  private isAssembling = false;
  private reducedMotion = false;

  constructor() {
    this.reducedMotion = this.detectReducedMotion();
  }

  public getPixelSize(): number {
    return this.artPx;
  }

  public getDegradationLevel(): number {
    return this.degradation;
  }

  private detectReducedMotion(): boolean {
    try {
      if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
        return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      }
    } catch {
      // Ignore matchMedia errors
    }
    return false;
  }

  public syncRoom(params: ArenaBuildParams): void {
    const px = Math.max(1, Math.floor(ARENA_ART_PIXEL_SIZE));
    const roomIndex = params.isBonusRoom ? 1000 + params.bonusDepth : params.roomNum;
    const isThreat = params.isBossRoom || params.isBonusRoom;
    const deg = computeDegradationLevel(params.roomNum, params.isBonusRoom, params.bonusDepth);
    const factionId: FactionId = params.factionId ?? 'vanguard';
    const lairIdx: 1 | 2 | 3 = params.lairIndex === 3 ? 3 : params.lairIndex === 2 ? 2 : 1;
    const dressingRev = import.meta.env.DEV ? getDressingDevRevision() : 0;
    const dressingOn = isRoomDressingEnabled() ? 1 : 0;
    const key = [
      px,
      Math.round(params.viewW),
      Math.round(params.viewH),
      Math.round(params.arena.x),
      Math.round(params.arena.y),
      Math.round(params.arena.w),
      Math.round(params.arena.h),
      params.runSeed >>> 0,
      roomIndex,
      isThreat ? 1 : 0,
      factionId,
      lairIdx,
      deg.toFixed(3),
      ARENA_BIOME_STRATEGY,
      params.dressingContext?.roomId ?? -1,
      params.dressingContext?.obstacles.length ?? 0,
      params.dressingContext?.props.length ?? 0,
      params.dressingContext?.breakableSpots?.length ?? 0,
      dressingOn,
      dressingRev,
    ].join('|');

    if (key === this.lastKey && this.combinedStaticCanvas) {
      if (params.animate) {
        this.triggerAssembly();
      }
      return;
    }

    const roomChanged =
      this.lastKey === '' || this.lastIsThreat !== isThreat || params.animate;

    this.lastKey = key;
    this.lastIsThreat = isThreat;
    this.lairIndex = lairIdx;
    this.lastBuildParams = params;
    this.lastDressingRev = dressingRev;
    this.reducedMotion = this.detectReducedMotion();

    this.build(params, px, roomIndex, isThreat);

    if (params.animate && !this.reducedMotion) {
      this.triggerAssembly();
    } else if (!roomChanged && this.isAssembling) {
      // Preserve ongoing assembly animation across pure viewport resize
    } else {
      this.animElapsed = ARENA_ASSEMBLY_DURATION;
      this.isAssembling = false;
    }
  }

  public triggerAssembly(): void {
    this.reducedMotion = this.detectReducedMotion();
    if (this.reducedMotion || ARENA_ASSEMBLY_DURATION <= 0.05) {
      this.animElapsed = ARENA_ASSEMBLY_DURATION;
      this.isAssembling = false;
      return;
    }
    this.animElapsed = 0;
    this.isAssembling = true;
  }

  public update(dt: number): void {
    if (!this.isAssembling) return;
    this.animElapsed += dt;
    if (this.animElapsed >= ARENA_ASSEMBLY_DURATION) {
      this.animElapsed = ARENA_ASSEMBLY_DURATION;
      this.isAssembling = false;
    }
  }

  public render(ctx: CanvasRenderingContext2D, worldTime: number): void {
    // Dev-only instant re-bake when F7 (toggle) or F8 (reroll) is pressed
    if (import.meta.env.DEV && this.lastBuildParams) {
      const rev = getDressingDevRevision();
      if (rev !== this.lastDressingRev) {
        this.syncRoom({ ...this.lastBuildParams, animate: false });
      }
    }

    if (!this.combinedStaticCanvas || !this.backdropCanvas) return;

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    if (!this.isAssembling || this.reducedMotion) {
      // Fast steady-state path: single nearest-neighbor blit
      ctx.drawImage(this.combinedStaticCanvas, 0, 0, this.viewW, this.viewH);
      renderBackdropAnims(ctx, this.dressingState, worldTime, this.reducedMotion);
    } else {
      this.renderAssembling(ctx);
    }

    // Handful of slow-fading conduit segments (medium/high degradation only, no strobing)
    this.renderFlickerConduits(ctx, worldTime);
    this.renderDriftingFragments(ctx, worldTime);
    this.renderSectorLabel(ctx);

    // Subtle ambient depth tint shift per Boss Lair (Lair 1 baseline, Lair 2 cryo-teal, Lair 3 core-violet)
    if (this.lairIndex === 2) {
      ctx.fillStyle = 'rgba(14, 116, 144, 0.07)';
      ctx.fillRect(this.arena.x, this.arena.y, this.arena.w, this.arena.h);
    } else if (this.lairIndex === 3) {
      ctx.fillStyle = 'rgba(124, 58, 237, 0.08)';
      ctx.fillRect(this.arena.x, this.arena.y, this.arena.w, this.arena.h);
    }

    ctx.restore();
  }

  /** Renders tiny stepped ambient emitters strictly beneath props, obstacles, Purge static, and sprites. */
  public renderDressingEmitters(ctx: CanvasRenderingContext2D, worldTime: number): void {
    if (!this.dressingState) return;
    renderRoomDressingEmitters(ctx, this.dressingState, worldTime, this.lairIndex, this.reducedMotion);
  }

  /** Renders dynamic stepped Bayer warm light pools beneath intact breakable lamp posts. */
  public renderBreakableLampLightPools(
    ctx: CanvasRenderingContext2D,
    props: ReadonlyArray<{ kind: string; x: number; y: number; broken: boolean }> | null | undefined
  ): void {
    renderBreakableLampLightPools(ctx, this.arena, this.artPx, props);
  }

  /** Read-only active arena palette subset shared with breakable scrap props. */
  public getActiveDressingPalette(): DressingPaletteInput {
    return this.lastDressingPalette;
  }

  public getReducedMotion(): boolean {
    return this.reducedMotion;
  }

  /** Renders the square pixel-art THERMAL GRATE (brass frame, corner bolts, dark pit, horizontal bars, heat cycle). */
  public renderHazardVent(
    ctx: CanvasRenderingContext2D,
    pos: { x: number; y: number },
    radius: number,
    worldTime: number,
    staggerIndex: number,
    _isPurgeActive?: boolean
  ): void {
    const cx = Math.round(pos.x / 2) * 2;
    const cy = Math.round(pos.y / 2) * 2;
    const half = Math.max(20, Math.round(radius / 2) * 2);
    const size = half * 2;
    const x0 = cx - half;
    const y0 = cy - half;
    const reduced = this.reducedMotion;
    const state = getThermalGrateState(worldTime, staggerIndex);

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.shadowBlur = 0;

    // 1. Dark recessed pit fill (exact footprint inside the brass frame)
    const frameW = 6;
    const pitX = x0 + frameW;
    const pitY = y0 + frameW;
    const pitS = size - frameW * 2;
    ctx.fillStyle = '#090D16';
    ctx.fillRect(pitX, pitY, pitS, pitS);

    // 2. Heat glowing underneath the horizontal bars
    if (state.phase === 'cool') {
      // Dim cool embers deep inside pit
      ctx.fillStyle = '#1E1115';
      ctx.fillRect(pitX + 2, pitY + 2, pitS - 4, pitS - 4);
      ctx.fillStyle = '#3B181E';
      ctx.fillRect(pitX + 6, pitY + 6, pitS - 12, pitS - 12);
    } else if (state.phase === 'warning') {
      // Glow builds and pulses smoothly through amber-orange (static color step under reduced motion)
      const pulse = reduced ? 0.65 : 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(worldTime * 16));
      const intensity = Math.min(1, 0.25 + state.phaseProgress * 0.75) * pulse;
      ctx.fillStyle = '#4A180D';
      ctx.fillRect(pitX + 2, pitY + 2, pitS - 4, pitS - 4);
      ctx.globalAlpha = Math.max(0.25, intensity);
      ctx.fillStyle = state.phaseProgress > 0.55 ? '#F59E0B' : '#EA580C';
      ctx.fillRect(pitX + 2, pitY + 2, pitS - 4, pitS - 4);
      ctx.fillStyle = '#FBBF24';
      const innerPad = Math.max(4, Math.round((1 - state.phaseProgress * 0.5) * 10 / 2) * 2);
      if (pitS - innerPad * 2 > 0) {
        ctx.fillRect(pitX + innerPad, pitY + innerPad, pitS - innerPad * 2, pitS - innerPad * 2);
      }
      ctx.globalAlpha = 1;
    } else {
      // BURST: bright roaring heat/flames filling the grate pit
      const flameTick = reduced ? 0 : Math.floor(worldTime * 12) % 3;
      ctx.fillStyle = '#DC2626';
      ctx.fillRect(pitX, pitY, pitS, pitS);
      ctx.fillStyle = '#F97316';
      ctx.fillRect(pitX + 2, pitY + 2, pitS - 4, pitS - 4);
      ctx.fillStyle = '#FBBF24';
      ctx.fillRect(pitX + 6, pitY + 6, pitS - 12, pitS - 12);
      ctx.fillStyle = '#FFE3A0';
      const hotInset = reduced ? 10 : 8 + (flameTick % 2) * 2;
      if (pitS - hotInset * 2 > 0) {
        ctx.fillRect(pitX + hotInset, pitY + hotInset, pitS - hotInset * 2, pitS - hotInset * 2);
      }
    }

    // 3. Horizontal steel/iron grate bars with underside drop shadow
    const barPitch = 8;
    const barH = 4;
    for (let by = pitY + 4; by <= pitY + pitS - 4; by += barPitch) {
      // Underside shadow
      ctx.fillStyle = '#0B1020';
      ctx.fillRect(pitX, by + barH - 1, pitS, 2);
      // Main iron bar body
      ctx.fillStyle = state.phase === 'burst' ? '#33292E' : '#1E293B';
      ctx.fillRect(pitX, by, pitS, barH - 1);
      // Top edge specular highlight (catches warm glow during warning/burst)
      ctx.fillStyle =
        state.phase === 'burst'
          ? '#FDBA74'
          : state.phase === 'warning'
          ? '#94A3B8'
          : '#334155';
      ctx.fillRect(pitX, by, pitS, 1);
    }

    // Recessed vertical center rib locking bars together
    ctx.fillStyle = '#0B1020';
    ctx.fillRect(cx - 2, pitY, 4, pitS);
    ctx.fillStyle = state.phase === 'burst' ? '#4B322C' : '#263449';
    ctx.fillRect(cx - 1, pitY, 2, pitS);

    // 4. Chunky brass outer frame with #0B1020 outline & bevel shading
    // Outer dark pixel outline (aligned cleanly to the exact square edge)
    ctx.fillStyle = '#0B1020';
    ctx.fillRect(x0, y0, size, 2);
    ctx.fillRect(x0, y0 + size - 2, size, 2);
    ctx.fillRect(x0, y0, 2, size);
    ctx.fillRect(x0 + size - 2, y0, 2, size);

    // Mid brass border
    ctx.fillStyle = '#C9A24A';
    ctx.fillRect(x0 + 2, y0 + 2, size - 4, 4);
    ctx.fillRect(x0 + 2, y0 + size - 6, size - 4, 4);
    ctx.fillRect(x0 + 2, y0 + 2, 4, size - 4);
    ctx.fillRect(x0 + size - 6, y0 + 2, 4, size - 4);

    // Lit bevel on top & left inner/outer brass face
    ctx.fillStyle = state.phase === 'burst' ? '#FFE3A0' : '#E8C97A';
    ctx.fillRect(x0 + 2, y0 + 2, size - 4, 2);
    ctx.fillRect(x0 + 2, y0 + 2, 2, size - 4);

    // Shadow bevel on bottom & right brass face
    ctx.fillStyle = '#7C5E2A';
    ctx.fillRect(x0 + 2, y0 + size - 4, size - 4, 2);
    ctx.fillRect(x0 + size - 4, y0 + 2, 2, size - 4);

    // Inner pit rim outline separating brass frame from dark pit
    ctx.fillStyle = '#0B1020';
    ctx.fillRect(pitX, pitY, pitS, 2);
    ctx.fillRect(pitX, pitY + pitS - 2, pitS, 2);
    ctx.fillRect(pitX, pitY, 2, pitS);
    ctx.fillRect(pitX + pitS - 2, pitY, 2, pitS);

    // 5. Four corner brass bolts
    const boltOffsets = [
      [x0 + 2, y0 + 2],
      [x0 + size - 6, y0 + 2],
      [x0 + 2, y0 + size - 6],
      [x0 + size - 6, y0 + size - 6],
    ];
    for (const [bx, by] of boltOffsets) {
      ctx.fillStyle = '#0B1020';
      ctx.fillRect(bx, by, 4, 4);
      ctx.fillStyle = '#7C5E2A';
      ctx.fillRect(bx + 1, by + 1, 2, 2);
      ctx.fillStyle = state.phase === 'burst' ? '#FFF7ED' : '#FFE3A0';
      ctx.fillRect(bx + 1, by + 1, 1, 1);
    }

    // 6. BURST flames & rising 2x2 pixel sparks (dropped when reduced motion is enabled)
    if (state.phase === 'burst' && !reduced) {
      const stepT = Math.floor(worldTime * 10) / 10;
      const flameCount = Math.max(4, Math.floor(pitS / 10));
      for (let i = 0; i < flameCount; i++) {
        const seed = i * 17 + staggerIndex * 31;
        const lane = (i + 0.5) / flameCount;
        const fx = Math.round((pitX + 4 + lane * (pitS - 8)) / 2) * 2;
        const baseY = Math.round((pitY + 10 + ((seed + Math.floor(stepT * 5) * 7) % Math.max(8, pitS - 18))) / 2) * 2;
        const fh = 6 + ((seed + Math.floor(stepT * 9)) % 8);
        ctx.fillStyle = '#FF6B2B';
        ctx.fillRect(fx - 2, baseY - fh, 6, fh);
        ctx.fillStyle = '#FBBF24';
        ctx.fillRect(fx, baseY - fh + 2, 4, Math.max(2, fh - 2));
        ctx.fillStyle = '#FFFBEB';
        ctx.fillRect(fx, baseY - 2, 2, 2);
      }

      const sparkCount = 6;
      for (let i = 0; i < sparkCount; i++) {
        const cycle = ((stepT * 1.1 + i * 0.31 + staggerIndex * 0.19) % 1 + 1) % 1;
        const spreadX = ((i * 23 + staggerIndex * 11) % Math.max(8, pitS - 8)) - Math.floor((pitS - 8) * 0.5);
        const sx = Math.round((cx + spreadX) / 2) * 2;
        const sy = Math.round((cy + pitS * 0.25 - cycle * (half + 12)) / 2) * 2;
        ctx.globalAlpha = cycle < 0.72 ? 0.95 : 0.45;
        ctx.fillStyle = i % 2 === 0 ? '#FFE3A0' : '#FF6B2B';
        ctx.fillRect(sx, sy, 2, 2);
      }
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }

  /**
   * Renders the pixel-art octagonal TETHER CRADLE used by both `extraction_beacon`
   * and the boss tether extraction ring. Drawn below actors so the player renders on top.
   */
  public renderTetherCradle(
    ctx: CanvasRenderingContext2D,
    pos: { x: number; y: number },
    radius: number,
    progress: number,
    worldTime: number,
    purgeActive: boolean,
    opts?: {
      showSafeZoneOutline?: boolean;
      playerInside?: boolean;
      beaconType?: 'green' | 'blue' | 'red';
    }
  ): void {
    const cx = Math.round(pos.x / 2) * 2;
    const cy = Math.round(pos.y / 2) * 2;
    const reduced = this.reducedMotion;
    const clampedProg = Math.max(0, Math.min(1, progress));
    const isIdle = clampedProg <= 0.002;
    const cradleR = Math.max(28, Math.round((radius * 0.88) / 2) * 2);
    const scale = Math.max(0.9, Math.min(2.2, radius / 48));

    // Palette: Green, Blue, or Red beacon variant
    const beaconType = opts?.beaconType ?? (purgeActive ? 'red' : 'green');
    const pal =
      beaconType === 'red'
        ? {
            dim: '#450A0A',
            outer: '#DC2626',
            mid: '#F87171',
            bright: '#FECACA',
            ringRgba: '248, 113, 113',
          }
        : beaconType === 'blue'
          ? {
              dim: '#082f49',
              outer: '#0284c7',
              mid: '#38bdf8',
              bright: '#bae6fd',
              ringRgba: '56, 189, 248',
            }
          : {
              dim: '#064E3B',
              outer: '#10B981',
              mid: '#34D399',
              bright: '#A7F3D0',
              ringRgba: '52, 211, 153',
            };

    const drawOctagonPath = (r: number) => {
      const cut = Math.round((r * 0.42) / 2) * 2;
      ctx.beginPath();
      ctx.moveTo(cx - r + cut, cy - r);
      ctx.lineTo(cx + r - cut, cy - r);
      ctx.lineTo(cx + r, cy - r + cut);
      ctx.lineTo(cx + r, cy + r - cut);
      ctx.lineTo(cx + r - cut, cy + r);
      ctx.lineTo(cx - r + cut, cy + r);
      ctx.lineTo(cx - r, cy + r - cut);
      ctx.lineTo(cx - r, cy - r + cut);
      ctx.closePath();
    };

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.shadowBlur = 0;

    // Optional faint safe-zone pixel ring outline at exact existing radius (for boss tether)
    if (opts?.showSafeZoneOutline) {
      const px = Math.max(1, this.artPx);
      const pulseStep = reduced ? 0 : Math.floor(worldTime * 3) % 2;
      const safeR = Math.round(radius / px) * px;
      ctx.fillStyle = opts.playerInside
        ? `rgba(${pal.ringRgba}, ${pulseStep === 0 ? 0.34 : 0.48})`
        : `rgba(251, 191, 36, ${pulseStep === 0 ? 0.28 : 0.42})`;
      drawPixelArcDots(ctx, cx, cy, safeR, 0, Math.PI * 2, 10, px);
      if (!reduced && pulseStep === 1) {
        ctx.fillStyle = opts.playerInside
          ? `rgba(${pal.ringRgba}, 0.22)`
          : 'rgba(251, 191, 36, 0.2)';
        drawPixelArcDots(ctx, cx, cy, safeR + px * 2, 0.12, Math.PI * 2 + 0.12, 14, px);
      }
    }

    // 1. Octagonal brass platform with dark #0B1020 backing outline
    drawOctagonPath(cradleR + 2);
    ctx.fillStyle = '#0B1020';
    ctx.fill();

    drawOctagonPath(cradleR);
    ctx.fillStyle = '#7C5E2A';
    ctx.fill();

    const rimThick = Math.max(4, Math.round((4 * scale) / 2) * 2);
    drawOctagonPath(cradleR - Math.max(2, Math.round(rimThick * 0.35 / 2) * 2));
    ctx.fillStyle = '#C9A24A';
    ctx.fill();

    // Inner recessed steel-slate octagon deck
    const innerR = cradleR - rimThick;
    drawOctagonPath(innerR + 2);
    ctx.fillStyle = '#0B1020';
    ctx.fill();

    drawOctagonPath(innerR);
    ctx.fillStyle = '#151E2E';
    ctx.fill();

    // Subtle deck plating cross lines (crisp 2px pixel seams)
    ctx.fillStyle = '#0F1624';
    ctx.fillRect(cx - innerR + 4, cy - 1, (innerR - 4) * 2, 2);
    ctx.fillRect(cx - 1, cy - innerR + 4, 2, (innerR - 4) * 2);

    // 2. Corner pylon positions (NE, SE, SW, NW -> light at 25%, 50%, 75%, 100%)
    const pDist = Math.round((cradleR * 0.68) / 2) * 2;
    const pylonCoords: Array<{ x: number; y: number; threshold: number }> = [
      { x: cx + pDist, y: cy - pDist, threshold: 0.25 }, // 25% NE
      { x: cx + pDist, y: cy + pDist, threshold: 0.5 },  // 50% SE
      { x: cx - pDist, y: cy + pDist, threshold: 0.75 }, // 75% SW
      { x: cx - pDist, y: cy - pDist, threshold: 1.0 },  // 100% NW
    ];

    // 3. Draw pixel beams from each lit pylon (25/50/75/100%) to the center core
    const beamOuterW = Math.max(4, Math.round(3.2 * scale / 2) * 2);
    const beamCoreW = Math.max(2, Math.round(beamOuterW * 0.5));
    const drawPixelBeam = (x1: number, y1: number, x2: number, y2: number, sizePx: number, color: string) => {
      const dx = x2 - x1;
      const dy = y2 - y1;
      const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 2));
      const halfSz = Math.floor(sizePx * 0.5);
      ctx.fillStyle = color;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const bx = Math.round((x1 + dx * t) / 2) * 2;
        const by = Math.round((y1 + dy * t) / 2) * 2;
        ctx.fillRect(bx - halfSz, by - halfSz, sizePx, sizePx);
      }
    };

    for (const pylon of pylonCoords) {
      if (clampedProg >= pylon.threshold) {
        drawPixelBeam(pylon.x, pylon.y, cx, cy, beamOuterW + 2, pal.outer);
        drawPixelBeam(pylon.x, pylon.y, cx, cy, beamOuterW, pal.mid);
        drawPixelBeam(pylon.x, pylon.y, cx, cy, beamCoreW, pal.bright);
      }
    }

    // 4. Glowing center core socket
    const corePulse = reduced ? 0.6 : 0.5 + 0.5 * Math.sin(worldTime * (isIdle ? 3.2 : 7.5));
    const coreR = Math.max(10, Math.round((cradleR * 0.3) / 2) * 2);
    drawOctagonPath(coreR + 4);
    ctx.fillStyle = '#0B1020';
    ctx.fill();
    drawOctagonPath(coreR + 2);
    ctx.fillStyle = '#C9A24A';
    ctx.fill();
    drawOctagonPath(coreR - 2);
    ctx.fillStyle = '#0B1020';
    ctx.fill();

    // Soft core fill (gentle pulse when idle, brighter when active)
    const innerCore = Math.max(4, coreR - 4);
    drawOctagonPath(innerCore);
    ctx.fillStyle = isIdle ? pal.dim : pal.outer;
    ctx.fill();

    const litCount = pylonCoords.filter((p) => clampedProg >= p.threshold).length;
    ctx.globalAlpha = isIdle ? 0.45 + corePulse * 0.4 : 0.72 + Math.min(0.28, litCount * 0.07);
    const glowR = Math.max(4, Math.round((innerCore * (isIdle ? 0.72 : 0.88)) / 2) * 2);
    drawOctagonPath(glowR);
    ctx.fillStyle = isIdle ? pal.outer : pal.mid;
    ctx.fill();
    const specS = Math.max(4, Math.round((glowR * 0.65) / 2) * 2);
    ctx.fillStyle = isIdle ? pal.mid : pal.bright;
    ctx.fillRect(cx - specS / 2, cy - specS / 2, specS, specS);
    ctx.globalAlpha = 1;

    // 5. Four chunky brass corner pylons (dark when unlit, glowing at 25/50/75/100%)
    const pw = Math.max(10, Math.round((8 * scale) / 2) * 2);
    const ph = Math.max(12, Math.round((10 * scale) / 2) * 2);
    for (const pylon of pylonCoords) {
      const lit = clampedProg >= pylon.threshold;
      const bx = Math.round(pylon.x - pw / 2);
      const by = Math.round(pylon.y - ph / 2);

      // Ground shadow + dark #0B1020 outline
      ctx.fillStyle = '#0B1020';
      ctx.fillRect(bx - 2, by - 2, pw + 4, ph + 4);
      // Brass base block
      ctx.fillStyle = '#7C5E2A';
      ctx.fillRect(bx, by, pw, ph);
      // Mid brass front face
      ctx.fillStyle = '#C9A24A';
      ctx.fillRect(bx, by, pw - 2, ph - 2);
      // Top bevel highlight
      ctx.fillStyle = '#E8C97A';
      ctx.fillRect(bx, by, pw - 2, 2);

      // Corner energy jewel lamp
      const jw = Math.max(4, pw - 6);
      const jh = Math.max(4, ph - 6);
      const jx = bx + Math.round((pw - jw) / 2);
      const jy = by + Math.round((ph - jh) / 2);
      ctx.fillStyle = '#0B1020';
      ctx.fillRect(jx - 1, jy - 1, jw + 2, jh + 2);
      ctx.fillStyle = lit ? pal.mid : '#1E293B';
      ctx.fillRect(jx, jy, jw, jh);
      if (lit) {
        ctx.fillStyle = pal.bright;
        ctx.fillRect(jx, jy, Math.max(2, jw - 2), Math.max(2, jh - 2));
      }
    }

    ctx.restore();
  }

  /** Cached pixel-art cover obstacles (boxes, barrels, short walls) matched to exact collision footprints. */
  public renderObstacles(
    ctx: CanvasRenderingContext2D,
    arena: ArenaRect,
    obstacles: readonly SectorObstacle[]
  ): void {
    if (obstacles.length === 0) return;
    const sectorSeed = this.lastBuildParams?.runSeed ?? 1;
    const roomId = this.lastBuildParams?.dressingContext?.roomId ?? 0;
    renderPixelCoverObstacles(
      ctx,
      arena,
      obstacles,
      this.artPx,
      sectorSeed,
      this.lairIndex,
      roomId
    );
  }

  /** Very subtle low-opacity pixel-stepped range indicator centered around the player. */
  public renderPlayerRangeRing(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    range: number,
    accentColor: string,
    hasTargetInRange = false
  ): void {
    if (!Number.isFinite(range) || range <= 16) return;

    const px = Math.max(1, this.artPx);
    const cx = Math.round(x / px) * px;
    const cy = Math.round(y / px) * px;
    const r = Math.round(range / px) * px;

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.shadowBlur = 0;
    ctx.fillStyle = accentColor;
    ctx.globalAlpha = hasTargetInRange ? 0.2 : 0.15;
    drawPixelArcDots(ctx, cx, cy, r, 0, Math.PI * 2, 14, px);

    // Faint cardinal range ticks for crisp visual distance reading
    ctx.globalAlpha = hasTargetInRange ? 0.3 : 0.22;
    const tickLen = px * 3;
    ctx.fillRect(cx, cy - r - px, px, tickLen);
    ctx.fillRect(cx, cy + r - px, px, tickLen);
    ctx.fillRect(cx - r - px, cy, tickLen, px);
    ctx.fillRect(cx + r - px, cy, tickLen, px);
    ctx.restore();
  }

  /** Renders crackling frosty-blue / cyan-violet Storm Spike (Cryo-Coolant Spike) AoE slow & zap patches. */
  public renderStormSpikePatches(
    ctx: CanvasRenderingContext2D,
    patches: { x: number; y: number; radius: number; life: number; maxLife: number; tickTimer?: number }[],
    worldTime: number
  ): void {
    if (patches.length === 0) return;
    ctx.save();
    for (const sp of patches) {
      const fadeIn = Math.min(1, (sp.maxLife - sp.life) / 0.16);
      const fadeOut = Math.min(1, sp.life / 0.45);
      const alpha = Math.max(0, Math.min(0.95, fadeIn * fadeOut));
      ctx.globalAlpha = alpha;

      const cx = Math.round(sp.x);
      const cy = Math.round(sp.y);
      const r = Math.max(18, Math.round(sp.radius));
      const pulse = 0.5 + 0.5 * Math.sin(worldTime * 8 + cx * 0.05);

      // Frosty blue coolant static ground glow (distinct from warm Resonance Gold totem)
      const grad = ctx.createRadialGradient(cx, cy, r * 0.08, cx, cy, r);
      grad.addColorStop(0, 'rgba(186, 230, 253, 0.36)');
      grad.addColorStop(0.55, 'rgba(125, 211, 252, 0.22)');
      grad.addColorStop(1, 'rgba(14, 116, 144, 0.05)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();

      // Crisp outer crackling sky-blue ring
      ctx.strokeStyle = `rgba(56, 189, 248, ${0.72 + pulse * 0.24})`;
      ctx.lineWidth = 2.2;
      ctx.setLineDash([7, 4]);
      ctx.lineDashOffset = -worldTime * 30;
      ctx.beginPath();
      ctx.arc(cx, cy, r - 1, 0, Math.PI * 2);
      ctx.stroke();

      // Inner counter-rotating frosty blue ring
      const innerR = Math.round(r * 0.62);
      ctx.strokeStyle = `rgba(186, 230, 253, ${0.62 + pulse * 0.22})`;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([5, 5]);
      ctx.lineDashOffset = worldTime * 24;
      ctx.beginPath();
      ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Small jagged frosty blue ground arcs inside the patch
      const spokeCount = 6;
      const flickerPhase = Math.floor(worldTime * 15 + cx * 0.1);
      ctx.lineWidth = 1.5;
      for (let i = 0; i < spokeCount; i++) {
        ctx.strokeStyle = i % 2 === 0 ? 'rgba(186, 230, 253, 0.90)' : 'rgba(125, 211, 252, 0.84)';
        const baseAng = (i * Math.PI * 2) / spokeCount + worldTime * 0.72;
        const reach = r * (0.76 + 0.18 * Math.sin(flickerPhase * 1.7 + i * 2.1));
        const midR = reach * 0.52;
        const jitter = Math.sin(flickerPhase * 2.3 + i * 3.1) * 0.24;
        const mx = Math.round(cx + Math.cos(baseAng + jitter) * midR);
        const my = Math.round(cy + Math.sin(baseAng + jitter) * midR);
        const ex = Math.round(cx + Math.cos(baseAng) * reach);
        const ey = Math.round(cy + Math.sin(baseAng) * reach);
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(mx, my);
        ctx.lineTo(ex, ey);
        ctx.stroke();
      }

      // Central grounded cryo-storm spike crystal node
      ctx.fillStyle = '#0B1020';
      ctx.fillRect(cx - 5, cy - 5, 10, 10);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(cx - 4, cy - 4, 8, 8);
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(cx - 2, cy - 2, 4, 4);

      // Orbiting pixel frost sparks inside field
      const sparkCount = 8;
      for (let i = 0; i < sparkCount; i++) {
        const a = worldTime * 5.0 + (i * Math.PI * 2) / sparkCount;
        const dist = r * (0.28 + 0.6 * (0.5 + 0.5 * Math.sin(worldTime * 7 + i * 1.7)));
        const px = Math.round(cx + Math.cos(a) * dist);
        const py = Math.round(cy + Math.sin(a) * dist);
        ctx.fillStyle = i % 2 === 0 ? '#7dd3fc' : '#bae6fd';
        ctx.fillRect(px - 1, py - 1, 3, 3);
      }
    }
    ctx.restore();
  }

  /** Renders Coolant Leak icy-cyan slowing puddles with baked stepped pixel art. */
  public renderCoolantLeakPuddles(
    ctx: CanvasRenderingContext2D,
    puddles: { x: number; y: number; radius: number; seed: number }[],
    worldTime: number
  ): void {
    renderPixelCoolantPuddles(
      ctx,
      puddles,
      worldTime,
      this.getPixelSize(),
      this.getReducedMotion()
    );
  }

  /** Renders Power Surge telegraphed amber/cyan Bresenham circles and stepped discharge bolts. */
  public renderPowerSurgeZones(
    ctx: CanvasRenderingContext2D,
    zones: {
      x: number;
      y: number;
      radius: number;
      elapsed: number;
      telegraphDuration: number;
      fired: boolean;
      flashTimer: number;
    }[],
    worldTime: number,
    layer: 'all' | 'ground' | 'flash' = 'all'
  ): void {
    renderPixelPowerSurgeZones(
      ctx,
      zones,
      worldTime,
      this.getPixelSize(),
      this.getReducedMotion(),
      layer
    );
  }

  /** Renders the rhythmic 4-state Arc Anomaly using a baked 6-frame pixel vortex sprite & 3-step trail. */
  public renderArcAnomaly(
    ctx: CanvasRenderingContext2D,
    anomaly: ArcAnomalyRenderState | null,
    worldTime: number
  ): void {
    renderPixelArcAnomaly(
      ctx,
      anomaly,
      worldTime,
      this.getPixelSize(),
      this.getReducedMotion()
    );
  }

  /** Flickering silver-violet phase stealth ground shimmer & countdown arc for The Glitch. */
  public renderGlitchStealthAura(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    worldTime: number,
    stealthTimer: number,
    maxStealthDuration: number
  ): void {
    if (stealthTimer <= 0 || maxStealthDuration <= 0) return;

    const cx = Math.round(x);
    const cy = Math.round(y);
    const frac = clamp01(stealthTimer / maxStealthDuration);
    const flicker = Math.floor(worldTime * 22);
    const useLavender = flicker % 2 === 0;
    const primary = useLavender ? '#c4b5fd' : '#a78bfa';
    const secondary = useLavender ? '#e2e8f0' : '#c4b5fd';
    const jitter = flicker % 4 === 0 ? 1 : flicker % 4 === 2 ? -1 : 0;

    const px = Math.max(1, this.artPx);
    const sx = Math.round(cx / px) * px;
    const sy = Math.round((cy + 4) / px) * px;
    const jitterPx = jitter * px;

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.shadowBlur = 0;

    // Subtle pixel-stepped stealth footprint ring
    ctx.fillStyle = primary;
    ctx.globalAlpha = 0.34 + (flicker % 3) * 0.05;
    drawPixelArcDots(ctx, sx + jitterPx, sy, 22, 0, Math.PI * 2, 7, px);

    // Remaining stealth window pixel arc indicator
    ctx.fillStyle = secondary;
    ctx.globalAlpha = 0.52;
    drawPixelArc(ctx, sx, sy, 26, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac, px, 1);

    // Crisp horizontal pixel glitch scan ticks
    ctx.fillStyle = primary;
    ctx.globalAlpha = 0.38;
    ctx.fillRect(sx - 14 + jitterPx, sy - 12, 6, px);
    ctx.fillStyle = secondary;
    ctx.fillRect(sx + 8 - jitterPx, sy - 2, 8, px);
    ctx.restore();
  }

  /** Amber & molten brass shield pulse around The Firewall during post-slam Brace. */
  public renderFirewallBracePulse(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    worldTime: number,
    braceTimer: number,
    maxBraceDuration: number
  ): void {
    if (braceTimer <= 0 || maxBraceDuration <= 0) return;

    const cx = Math.round(x);
    const cy = Math.round(y);
    const frac = clamp01(braceTimer / maxBraceDuration);

    const px = Math.max(1, this.artPx);
    const sx = Math.round(cx / px) * px;
    const sy = Math.round((cy + 2) / px) * px;
    const pulseStep = Math.floor(worldTime * 6) % 2;
    const outerR = Math.round((26 + pulseStep * 2) / px) * px;
    const innerR = Math.round((22 - pulseStep * 2) / px) * px;

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.shadowBlur = 0;

    // Stepped amber perimeter dot wash
    ctx.fillStyle = '#f59e0b';
    ctx.globalAlpha = (0.18 + pulseStep * 0.08) * Math.min(1, frac * 1.4);
    drawPixelArcDots(ctx, sx, sy, outerR - px, 0, Math.PI * 2, 8, px);

    // Crisp amber outer shield pixel arc
    ctx.fillStyle = '#fde68a';
    ctx.globalAlpha = 0.44 + pulseStep * 0.16;
    drawPixelArc(ctx, sx, sy, outerR, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac, px, 1);

    // Inner superheated orange/brass dotted accent ring
    ctx.fillStyle = '#fb923c';
    ctx.globalAlpha = 0.36 + pulseStep * 0.14;
    drawPixelArcDots(ctx, sx, sy, innerR, 0, Math.PI * 2, 8, px);

    // Cardinal amber armor pips
    ctx.fillStyle = '#fbbf24';
    ctx.globalAlpha = 0.65;
    const pipR = outerR + px * 2;
    ctx.fillRect(sx - px, sy - pipR - px, px * 2, px * 2);
    ctx.fillRect(sx - px, sy + pipR - px, px * 2, px * 2);
    ctx.fillRect(sx - pipR - px, sy - px, px * 2, px * 2);
    ctx.fillRect(sx + pipR - px, sy - px, px * 2, px * 2);
    ctx.restore();
  }

  /**
   * Live crackling jagged cyan-white electric tether linking a Sanctuary Totem crystal
   * to The Conduit's back/shoulders after venting Resonance Charge on Dash Out.
   * Thickness and brightness scale with pips (1..3), with a subtle outer glow at 3 pips.
   */
  public renderConduitArcTether(
    ctx: CanvasRenderingContext2D,
    totemX: number,
    totemY: number,
    playerX: number,
    playerY: number,
    pips: number,
    worldTime: number,
    remainingRatio: number
  ): void {
    const startX = Math.round(totemX / 2) * 2;
    const startY = Math.round((totemY - 12) / 2) * 2;
    const endX = Math.round(playerX / 2) * 2;
    const endY = Math.round((playerY - 8) / 2) * 2;

    const dx = endX - startX;
    const dy = endY - startY;
    const dist = Math.hypot(dx, dy);
    if (dist < 2) return;

    const nx = -dy / dist;
    const ny = dx / dist;
    const effPips = Math.max(1, Math.min(3, Math.floor(pips)));
    const tick = Math.floor(worldTime * 18);

    // Build deterministic jagged polyline segments along the tether
    const segCount = Math.max(4, Math.min(16, Math.round(dist / 24)));
    const jitterAmp = effPips >= 3 ? 11 : effPips === 2 ? 9 : 7;
    const pts: Array<{ x: number; y: number }> = [{ x: startX, y: startY }];
    for (let i = 1; i < segCount; i++) {
      const t = i / segCount;
      const hash = Math.sin(tick * 12.9898 + i * 78.233 + effPips * 19.1) * 43758.5453;
      const rand = hash - Math.floor(hash); // 0..1
      const env = Math.sin(t * Math.PI); // pin cleanly at endpoints
      const off = (rand * 2 - 1) * jitterAmp * (0.45 + 0.55 * env);
      pts.push({
        x: Math.round((startX + dx * t + nx * off) / 2) * 2,
        y: Math.round((startY + dy * t + ny * off) / 2) * 2,
      });
    }
    pts.push({ x: endX, y: endY });

    // Brief stepped flicker in final ~18% of duration to telegraph expiration
    const expAlpha =
      remainingRatio < 0.18
        ? tick % 2 === 0
          ? 0.45
          : 0.95
        : 1;

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.shadowBlur = 0;

    // Subtle wide stepped outer cyan glow at 3 pips (no blur)
    if (effPips >= 3) {
      ctx.fillStyle = '#0891b2';
      ctx.globalAlpha = 0.34 * expAlpha;
      for (let i = 0; i < pts.length - 1; i++) {
        drawPixelLine(ctx, pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y, 12);
      }
      ctx.fillStyle = '#22d3ee';
      ctx.globalAlpha = 0.48 * expAlpha;
      for (let i = 0; i < pts.length - 1; i++) {
        drawPixelLine(ctx, pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y, 8);
      }
    }

    // Outer cyan sheath (scales 4px -> 6px -> 6px + glow above)
    ctx.fillStyle = effPips >= 3 ? '#38bdf8' : effPips === 2 ? '#22d3ee' : '#06b6d4';
    ctx.globalAlpha = (effPips >= 2 ? 0.85 : 0.72) * expAlpha;
    const sheathW = effPips >= 2 ? 6 : 4;
    for (let i = 0; i < pts.length - 1; i++) {
      drawPixelLine(ctx, pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y, sheathW);
    }

    // Bright sky-cyan mid band on 2-3 pips
    if (effPips >= 2) {
      ctx.fillStyle = effPips >= 3 ? '#bae6fd' : '#7dd3fc';
      ctx.globalAlpha = 0.95 * expAlpha;
      for (let i = 0; i < pts.length - 1; i++) {
        drawPixelLine(ctx, pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y, 4);
      }
    }

    // White-hot electric core line
    ctx.fillStyle = effPips >= 2 ? '#ffffff' : '#e0f2fe';
    ctx.globalAlpha = expAlpha;
    for (let i = 0; i < pts.length - 1; i++) {
      drawPixelLine(ctx, pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y, 2);
    }

    // Small crackling side-sparks hopping along alternating vertices
    for (let i = 1; i < pts.length - 1; i++) {
      if ((i + tick) % 3 !== 0) continue;
      const side = (i + tick) % 2 === 0 ? 1 : -1;
      const spOff = (effPips >= 3 ? 8 : 6) * side;
      const sx = Math.round((pts[i].x + nx * spOff) / 2) * 2;
      const sy = Math.round((pts[i].y + ny * spOff) / 2) * 2;
      ctx.fillStyle = effPips >= 3 ? '#ffffff' : '#7dd3fc';
      ctx.globalAlpha = 0.9 * expAlpha;
      ctx.fillRect(sx - 1, sy - 1, 2, 2);
    }

    // Crisp anchor spark nodes at Totem crystal & Conduit shoulders
    const nodeOuter = effPips >= 3 ? 10 : 8;
    const nodeCore = effPips >= 3 ? 4 : 2;
    for (const [ax, ay] of [
      [startX, startY],
      [endX, endY],
    ]) {
      ctx.fillStyle = '#22d3ee';
      ctx.globalAlpha = (effPips >= 3 ? 0.68 : 0.55) * expAlpha;
      ctx.fillRect(ax - nodeOuter / 2, ay - nodeOuter / 2, nodeOuter, nodeOuter);
      ctx.fillStyle = '#7dd3fc';
      ctx.globalAlpha = 0.9 * expAlpha;
      ctx.fillRect(ax - 3, ay - 3, 6, 6);
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = expAlpha;
      ctx.fillRect(ax - nodeCore / 2, ay - nodeCore / 2, nodeCore, nodeCore);
    }

    ctx.restore();
  }

  /**
   * Brief high-contrast pixel flash across a Sanctuary Totem ring when it discharges on Dash Out or Super.
   */
  public renderTotemDischargeFlash(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    radius: number,
    flashRatio: number,
    isSuper: boolean,
    worldTime: number
  ): void {
    const f = clamp01(flashRatio);
    if (f <= 0.01) return;

    const cx = Math.round(x / 2) * 2;
    const cy = Math.round(y / 2) * 2;
    const r = Math.max(16, Math.round(radius));
    const outerColor = isSuper ? '#22d3ee' : '#38bdf8';
    const coreColor = '#ffffff';
    const ringCount = Math.max(20, Math.round((r * Math.PI * 2) / 10));

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.shadowBlur = 0;

    // Brief stepped interior flash fill across the pylon ring (crisp white-cyan snap on Cataclysm Arc reset)
    if (f > 0.2) {
      const tile = 10;
      const rad2 = r * r;
      ctx.fillStyle = isSuper && f > 0.65 ? '#e0f2fe' : '#7dd3fc';
      ctx.globalAlpha = (f - 0.2) * (isSuper ? 0.34 : 0.22);
      const startY = Math.floor((cy - r) / tile) * tile;
      for (let gy = startY; gy <= cy + r; gy += tile) {
        const dy = gy + tile * 0.5 - cy;
        const dy2 = dy * dy;
        if (dy2 > rad2) continue;
        const halfSpan = Math.sqrt(rad2 - dy2);
        const rx = Math.ceil((cx - halfSpan) / tile) * tile;
        const rw = Math.floor((cx + halfSpan) / tile) * tile - rx;
        if (rw > 0) ctx.fillRect(rx, gy, rw, tile);
      }
    }

    // Bright perimeter ring flash dots
    for (let i = 0; i < ringCount; i++) {
      const ang = (i / ringCount) * Math.PI * 2;
      const px = Math.round((cx + Math.cos(ang) * r) / 2) * 2;
      const py = Math.round((cy + Math.sin(ang) * r) / 2) * 2;
      ctx.fillStyle = outerColor;
      ctx.globalAlpha = f * 0.92;
      ctx.fillRect(px - 2, py - 2, 4, 4);
      if (f > 0.45 && i % 2 === 0) {
        ctx.fillStyle = coreColor;
        ctx.globalAlpha = f;
        ctx.fillRect(px - 1, py - 1, 2, 2);
      }
    }

    // Secondary echo wave sweeping outward across the ring
    const echoR = Math.round(r * (0.55 + (1 - f) * 0.55));
    const echoCount = Math.max(16, Math.round((echoR * Math.PI * 2) / 14));
    ctx.fillStyle = coreColor;
    ctx.globalAlpha = f * 0.78;
    for (let i = 0; i < echoCount; i++) {
      const ang = (i / echoCount) * Math.PI * 2 + worldTime * 2.5;
      const px = Math.round((cx + Math.cos(ang) * echoR) / 2) * 2;
      const py = Math.round((cy + Math.sin(ang) * echoR) / 2) * 2;
      ctx.fillRect(px - 1, py - 1, 2, 2);
    }

    // Radial electric discharge spokes from pylon core to ring edge
    if (f > 0.2) {
      const spokes = isSuper ? 8 : 6;
      const rot = Math.floor(worldTime * 24) * 0.18;
      for (let s = 0; s < spokes; s++) {
        const baseA = (s / spokes) * Math.PI * 2 + rot;
        const steps = 6;
        for (let k = 1; k <= steps; k++) {
          const frac = k / steps;
          const jitter = k % 2 === 0 ? 0.08 : -0.08;
          const dist = r * frac * (0.95 - (1 - f) * 0.15);
          const sx = Math.round((cx + Math.cos(baseA + jitter) * dist) / 2) * 2;
          const sy = Math.round((cy + Math.sin(baseA + jitter) * dist) / 2) * 2;
          ctx.fillStyle = k % 2 === 0 ? coreColor : outerColor;
          ctx.globalAlpha = f * 0.85;
          ctx.fillRect(sx - 1, sy - 1, 2, 2);
        }
      }
    }

    ctx.restore();
  }


  private renderAssembling(ctx: CanvasRenderingContext2D): void {
    const scratch = this.animScratchCanvas;
    if (!scratch || !this.backdropCanvas || !this.floorCanvas || !this.conduitCanvas) {
      if (this.combinedStaticCanvas) {
        ctx.drawImage(this.combinedStaticCanvas, 0, 0, this.viewW, this.viewH);
      }
      return;
    }

    const sctx = get2D(scratch);
    const tNorm = clamp01(this.animElapsed / Math.max(0.1, ARENA_ASSEMBLY_DURATION));

    // 1. Dark exterior void
    sctx.globalAlpha = 1;
    sctx.drawImage(this.backdropCanvas, 0, 0);

    // 2. Floor panels appear in a staggered outside-in sweep (clipped strictly to real play bounds)
    sctx.save();
    sctx.beginPath();
    sctx.rect(this.playX, this.playY, this.playW, this.playH);
    sctx.clip();

    const sweepStart = 0.14;
    const sweepSpan = 0.64;
    const floorCanvas = this.floorCanvas;
    for (let i = 0; i < this.tileMetas.length; i++) {
      const m = this.tileMetas[i];
      // Degraded rooms leave missing outer-ring panels dark during assembly (failed to finish building)
      if (m.missing) continue;
      const localStart = sweepStart + m.order * (sweepSpan - 0.14);
      const p = clamp01((tNorm - localStart) / 0.16);
      if (p <= 0) continue;
      const eased = easeOutCubic(p);
      const yLift = Math.round((1 - eased) * 2);
      sctx.globalAlpha = eased;
      sctx.drawImage(floorCanvas, m.sx, m.sy, TILE, TILE, m.sx, m.sy - yLift, TILE, TILE);
    }
    sctx.restore();
    sctx.globalAlpha = 1;

    // 3. Conduit lines light up last with a gentle pulse
    const conduitP = clamp01((tNorm - 0.64) / 0.36);
    if (conduitP > 0) {
      const fade = easeOutCubic(Math.min(1, conduitP / 0.45));
      const pulse = Math.sin(clamp01((conduitP - 0.18) / 0.72) * Math.PI);
      sctx.globalAlpha = fade;
      sctx.drawImage(this.conduitCanvas, 0, 0);
      if (pulse > 0.02) {
        sctx.save();
        sctx.globalCompositeOperation = 'lighter';
        sctx.globalAlpha = pulse * 0.22;
        sctx.drawImage(this.conduitCanvas, 0, 0);
        sctx.restore();
      }
      sctx.globalAlpha = 1;
    }

    // 4. Exterior wall bands & thin brass trim slide in from beyond screen edges
    const wallTopP = easeOutCubic(clamp01(tNorm / 0.42));
    const wallBotP = easeOutCubic(clamp01((tNorm - 0.04) / 0.42));
    const wallLeftP = easeOutCubic(clamp01((tNorm - 0.07) / 0.43));
    const wallRightP = easeOutCubic(clamp01((tNorm - 0.07) / 0.43));

    const offTop = Math.round(-(this.playY + 12) * (1 - wallTopP));
    const offBot = Math.round((this.artH - this.playY2 + 12) * (1 - wallBotP));
    const offLeft = Math.round(-(this.playX + 12) * (1 - wallLeftP));
    const offRight = Math.round((this.artW - this.playX2 + 12) * (1 - wallRightP));

    if (this.wallLeftCanvas) sctx.drawImage(this.wallLeftCanvas, offLeft, 0);
    if (this.wallRightCanvas) sctx.drawImage(this.wallRightCanvas, offRight, 0);
    if (this.wallTopCanvas) sctx.drawImage(this.wallTopCanvas, 0, offTop);
    if (this.wallBottomCanvas) sctx.drawImage(this.wallBottomCanvas, 0, offBot);

    ctx.drawImage(scratch, 0, 0, this.viewW, this.viewH);
  }

  private renderFlickerConduits(ctx: CanvasRenderingContext2D, worldTime: number): void {
    if (this.flickerConduits.length === 0) return;
    const asmScale =
      this.isAssembling && !this.reducedMotion
        ? clamp01((this.animElapsed / ARENA_ASSEMBLY_DURATION - 0.72) / 0.28)
        : 1;
    if (asmScale <= 0.02) return;

    const px = this.artPx;
    ctx.save();
    for (let i = 0; i < this.flickerConduits.length; i++) {
      const seg = this.flickerConduits[i];
      // Slow gentle fade in/out (no strobing)
      const wave = 0.5 + 0.5 * Math.sin(worldTime * seg.speed + seg.phase);
      const breathe = wave * wave; // smooth soft dwell near dim
      ctx.fillStyle = seg.color;
      ctx.globalAlpha = (0.04 + breathe * seg.baseAlpha) * asmScale;
      ctx.fillRect(seg.x * px, seg.y * px, seg.w * px, seg.h * px);
    }
    ctx.restore();
  }

  private renderDriftingFragments(ctx: CanvasRenderingContext2D, worldTime: number): void {
    if (this.fragments.length === 0) return;
    const px = this.artPx;
    const alphaScale =
      this.isAssembling && !this.reducedMotion
        ? clamp01((this.animElapsed / ARENA_ASSEMBLY_DURATION - 0.5) / 0.4)
        : 1;
    if (alphaScale <= 0.02) return;

    ctx.save();
    for (let i = 0; i < this.fragments.length; i++) {
      const f = this.fragments[i];
      const delta = Math.sin(worldTime * f.speed + f.phase) * f.amp;
      let fx = f.axis === 'x' ? f.x + delta : f.x;
      let fy = f.axis === 'y' ? f.y + delta : f.y;
      fx = Math.max(f.minX, Math.min(f.maxX, Math.round(fx)));
      fy = Math.max(f.minY, Math.min(f.maxY, Math.round(fy)));

      ctx.globalAlpha = 0.5 * alphaScale;
      ctx.fillStyle = PAL.outline;
      ctx.fillRect((fx - 1) * px, (fy - 1) * px, (f.w + 2) * px, (f.h + 2) * px);
      ctx.globalAlpha = 0.65 * alphaScale;
      ctx.fillStyle = f.color;
      ctx.fillRect(fx * px, fy * px, f.w * px, f.h * px);
      if (f.hasRivet) {
        ctx.fillStyle = this.activePalette.rivet;
        ctx.globalAlpha = 0.45 * alphaScale;
        ctx.fillRect((fx + f.w - 1) * px, (fy + f.h - 1) * px, px, px);
      }
    }
    ctx.restore();
  }

  private renderSectorLabel(ctx: CanvasRenderingContext2D): void {
    const fade =
      this.isAssembling && !this.reducedMotion
        ? clamp01((this.animElapsed / ARENA_ASSEMBLY_DURATION - 0.55) / 0.35)
        : 1;
    if (fade <= 0.02) return;

    // Position strictly in the clear gap BELOW the top HUD bar (~40px) and ABOVE the real play bounds (arena.y)
    const hudBottom = HUD_TOP_CLEAR_CSS + 1;
    const gap = this.arena.y - hudBottom;
    if (gap < 9) return; // Skip cleanly if a layout leaves no safe room clear of the HUD

    const centerX = Math.round(this.arena.x + this.arena.w / 2);
    const labelY = Math.round(hudBottom + gap * 0.5);

    ctx.save();
    ctx.font = '700 10px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const textW = Math.ceil(ctx.measureText(this.sectorLabel).width) + 12;
    ctx.globalAlpha = 0.45 * fade;
    ctx.fillStyle = PAL.outline;
    ctx.fillRect(Math.round(centerX - textW / 2), labelY - 6, textW, 12);

    ctx.fillStyle = this.activePalette.trimDark;
    ctx.globalAlpha = 0.32 * fade;
    ctx.fillRect(Math.round(centerX - textW / 2) - 4, labelY - 1, 3, 2);
    ctx.fillRect(Math.round(centerX + textW / 2) + 1, labelY - 1, 3, 2);

    ctx.fillStyle = this.activePalette.labelColor;
    ctx.globalAlpha = 0.34 * fade;
    ctx.fillText(this.sectorLabel, centerX, labelY + 0.5);
    ctx.restore();
  }

  // ==================== BUILD STATIC LAYERS ====================
  private build(
    params: ArenaBuildParams,
    px: number,
    roomIndex: number,
    isThreat: boolean
  ): void {
    this.artPx = px;
    this.viewW = params.viewW;
    this.viewH = params.viewH;
    this.arena = { ...params.arena };
    this.artW = Math.max(64, Math.ceil(params.viewW / px));
    this.artH = Math.max(64, Math.ceil(params.viewH / px));

    // Real play bounds in art pixels (exact match to this.arena — never shrunk!)
    this.playX = Math.round(params.arena.x / px);
    this.playY = Math.round(params.arena.y / px);
    this.playX2 = Math.round((params.arena.x + params.arena.w) / px);
    this.playY2 = Math.round((params.arena.y + params.arena.h) / px);
    this.playW = Math.max(TILE * 4, this.playX2 - this.playX);
    this.playH = Math.max(TILE * 4, this.playY2 - this.playY);

    // Tile grid covering 100% of real play bounds (including edge partial tiles clipped to exact bounds)
    this.tilesX = Math.ceil(this.playW / TILE) + 1;
    this.tilesY = Math.ceil(this.playH / TILE) + 1;
    const centeredOffsetX = Math.floor((this.playW % TILE) / 2);
    const centeredOffsetY = Math.floor((this.playH % TILE) / 2);
    this.tileOriginX = this.playX + centeredOffsetX - (centeredOffsetX > 0 ? TILE : 0);
    this.tileOriginY = this.playY + centeredOffsetY - (centeredOffsetY > 0 ? TILE : 0);

    // Decorative wall band sits strictly OUTSIDE real play bounds, capped at min(16 art px, 5.5% of shorter play dimension)
    const maxWall = Math.min(TILE, Math.round(Math.min(this.playW, this.playH) * ARENA_WALL_BAND_PCT));
    const hudTopArt = Math.ceil(HUD_TOP_CLEAR_CSS / px);
    const hudBotArt = Math.ceil(HUD_BOTTOM_CLEAR_CSS / px);

    const availL = Math.max(0, this.playX);
    const availR = Math.max(0, this.artW - this.playX2);
    const availT = Math.max(0, this.playY - hudTopArt);
    const availB = Math.max(0, this.artH - hudBotArt - this.playY2);

    this.wallL = Math.min(maxWall, availL);
    this.wallR = Math.min(maxWall, availR);
    this.wallT = Math.min(maxWall, availT);
    this.wallB = Math.min(maxWall, availB);

    this.degradation = computeDegradationLevel(
      params.roomNum,
      params.isBonusRoom,
      params.bonusDepth
    );
    const d = this.degradation;
    const pal = makePalette(
      isThreat,
      params.factionId ?? 'vanguard',
      d,
      params.lairIndex === 3 ? 3 : params.lairIndex === 2 ? 2 : 1
    );
    this.activePalette = pal;

    // Seed derivation from existing runSeed + room number (no new persistence)
    const roomSeed = hashSeed(params.runSeed, roomIndex, isThreat ? 77 : 13);
    const biomeSeed =
      ARENA_BIOME_STRATEGY === 'perRun' ? hashSeed(params.runSeed, 409) : roomSeed;

    const roomRng = new MiniRng(roomSeed);
    const biomeRng = new MiniRng(biomeSeed);
    const degRng = new MiniRng(hashSeed(roomSeed, Math.round(d * 1000), 911));

    const sectorNum = 1 + roomRng.int(9);
    const sectorLetters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
    const sectorLetter = sectorLetters[roomRng.int(sectorLetters.length)];
    const rawLabel = isThreat
      ? params.isBossRoom
        ? `SECTOR ${sectorNum}-${sectorLetter} // CORE`
        : `SECTOR ${sectorNum}-${sectorLetter} // RIFT`
      : `SECTOR ${sectorNum}-${sectorLetter}`;
    this.sectorLabel = this.corruptLabel(rawLabel, d, degRng);

    // Quiet center (~70% of real play area stays extra low-contrast, no bright pixels)
    const qMarginX = this.playW * 0.15;
    const qMarginY = this.playH * 0.15;
    const quietRect = {
      x0: this.playX + qMarginX,
      y0: this.playY + qMarginY,
      x1: this.playX2 - qMarginX,
      y1: this.playY2 - qMarginY,
    };

    const alcoves = this.rollAlcoves(roomRng);

    this.backdropCanvas = createCanvas(this.artW, this.artH);
    this.floorCanvas = createCanvas(this.artW, this.artH);
    this.conduitCanvas = createCanvas(this.artW, this.artH);
    this.wallTopCanvas = createCanvas(this.artW, this.artH);
    this.wallBottomCanvas = createCanvas(this.artW, this.artH);
    this.wallLeftCanvas = createCanvas(this.artW, this.artH);
    this.wallRightCanvas = createCanvas(this.artW, this.artH);
    this.combinedStaticCanvas = createCanvas(this.artW, this.artH);
    this.animScratchCanvas = createCanvas(this.artW, this.artH);

    const dressingPalette: DressingPaletteInput = {
      outline: PAL.outline,
      floorDark: pal.floorBase,
      floorMid: pal.wallFace,
      floorLit: pal.wallTopBevel,
      trimDark: pal.trimDark,
    };
    this.lastDressingPalette = dressingPalette;

    // 1. Exterior void backdrop (darker & less saturated than the floor)
    const backdropAnims = this.bakeBackdrop(
      get2D(this.backdropCanvas),
      pal,
      dressingPalette,
      params.dressingContext
    );

    // 2. Floor panels extending edge-to-edge across the real play bounds + zones/walkways + biome seam + dim conduits + degradation
    this.bakeFloorAndConduits(
      get2D(this.floorCanvas),
      get2D(this.conduitCanvas),
      biomeRng,
      roomRng,
      degRng,
      pal,
      dressingPalette,
      quietRect,
      d,
      params.dressingContext,
      backdropAnims
    );

    // 3. Thin exterior wall bands + brass trim drawn EXACTLY at real play bounds (with degradation gaps/misalignment)
    const wallLeds = this.bakeWalls(
      roomRng,
      degRng,
      pal,
      alcoves,
      d,
      dressingPalette,
      params.dressingContext
    );
    if (this.dressingState) {
      this.dressingState.wallLeds = wallLeds;
    }

    // 4. Slow drifting corner fragments strictly inside exterior side wall bands (more as degradation rises)
    this.fragments = this.buildDriftingFragments(roomRng, pal, d);

    // 5. Composite static layers for single-blit steady-state rendering
    const cctx = get2D(this.combinedStaticCanvas);
    cctx.drawImage(this.backdropCanvas, 0, 0);
    cctx.drawImage(this.floorCanvas, 0, 0);
    cctx.drawImage(this.conduitCanvas, 0, 0);
    cctx.drawImage(this.wallLeftCanvas, 0, 0);
    cctx.drawImage(this.wallRightCanvas, 0, 0);
    cctx.drawImage(this.wallTopCanvas, 0, 0);
    cctx.drawImage(this.wallBottomCanvas, 0, 0);
  }

  /** Partially corrupts sector label characters at high degradation using # and block glyphs. */
  private corruptLabel(raw: string, d: number, rng: MiniRng): string {
    if (d < DEGRADE_HIGH_THRESHOLD) return raw;
    const strength = clamp01((d - DEGRADE_HIGH_THRESHOLD) / (1 - DEGRADE_HIGH_THRESHOLD));
    const glyphs = ['#', '▓', '▒'];
    const chars = raw.split('');
    const eligible: number[] = [];
    for (let i = 0; i < chars.length; i++) {
      if (chars[i] !== ' ' && chars[i] !== '/' && chars[i] !== '-') eligible.push(i);
    }
    // Swap 1-4 characters depending on degradation strength
    const swapCount = Math.min(
      eligible.length,
      Math.max(1, Math.round(1 + strength * 3))
    );
    for (let i = 0; i < swapCount && eligible.length > 0; i++) {
      const idx = eligible.splice(rng.int(eligible.length), 1)[0];
      chars[idx] = rng.pick(glyphs);
    }
    return chars.join('');
  }

  private rollAlcoves(rng: MiniRng): AlcoveSpec[] {
    // Only add shallow recessed alcoves inside exterior wall bands that actually have space
    const availSides: ('left' | 'right')[] = [];
    if (this.wallL >= 7) availSides.push('left');
    if (this.wallR >= 7) availSides.push('right');
    if (availSides.length === 0) return [];

    const result: AlcoveSpec[] = [];
    const count = Math.min(availSides.length, 1 + rng.int(2));
    for (let i = 0; i < count; i++) {
      const side = availSides[i];
      const maxDepth = side === 'left' ? this.wallL - 3 : this.wallR - 3;
      const depth = Math.max(3, Math.min(5, maxDepth));
      const len = 20 + rng.int(16);
      const span = Math.max(32, this.playH - 48);
      const start = this.playY + 24 + rng.int(Math.max(1, span - len));
      result.push({ side, start, len, depth });
    }
    return result;
  }

  private bakeBackdrop(
    ctx: CanvasRenderingContext2D,
    pal: ActivePalette,
    dressingPalette: DressingPaletteInput,
    dressingContext?: RoomDressingContext
  ): BackdropAnim[] {
    ctx.fillStyle = PAL.outline;
    ctx.fillRect(0, 0, this.artW, this.artH);

    if (dressingContext && isBackdropDressingEnabled()) {
      return bakeBackdropDressing(
        ctx,
        this.artW,
        this.artH,
        this.playX,
        this.playY,
        this.playX2,
        this.playY2,
        this.wallL,
        this.wallR,
        this.wallT,
        this.wallB,
        dressingPalette,
        dressingContext
      );
    }

    // Fallback subtle low-contrast structural bays when backdrop dressing is off
    ctx.fillStyle = pal.wallFace;
    for (let y = 0; y < this.artH; y += TILE) {
      for (let x = 0; x < this.artW; x += TILE) {
        const inside =
          x + TILE > this.playX &&
          x < this.playX2 &&
          y + TILE > this.playY &&
          y < this.playY2;
        if (inside) continue;
        ctx.globalAlpha = 0.14;
        ctx.fillRect(x + 1, y + 1, TILE - 2, TILE - 2);
      }
    }
    ctx.globalAlpha = 1;
    return [];
  }

  private bakeFloorAndConduits(
    fctx: CanvasRenderingContext2D,
    cctx: CanvasRenderingContext2D,
    biomeRng: MiniRng,
    roomRng: MiniRng,
    degRng: MiniRng,
    pal: ActivePalette,
    dressingPalette: DressingPaletteInput,
    quietRect: { x0: number; y0: number; x1: number; y1: number },
    d: number,
    dressingContext?: RoomDressingContext,
    backdropAnims: BackdropAnim[] = []
  ): void {
    // Clip both floor and conduit layers strictly to real play bounds
    fctx.save();
    fctx.beginPath();
    fctx.rect(this.playX, this.playY, this.playW, this.playH);
    fctx.clip();

    cctx.save();
    cctx.beginPath();
    cctx.rect(this.playX, this.playY, this.playW, this.playH);
    cctx.clip();

    // Base open floor fill across the entire real play area (void beneath missing panels)
    fctx.fillStyle = d >= DEGRADE_MED_THRESHOLD ? PAL.outline : pal.floorBase;
    fctx.fillRect(this.playX, this.playY, this.playW, this.playH);

    // Pick 3-4 primary panel variants for this room
    const primaryPool = [0, 1, 2, 3];
    const activeCount = 3 + biomeRng.int(2);
    const variants: number[] = [];
    while (variants.length < activeCount && primaryPool.length > 0) {
      variants.push(primaryPool.splice(biomeRng.int(primaryPool.length), 1)[0]);
    }
    const seamVariantBase = 4 + biomeRng.int(2);

    const sides: BiomeSide[] = [
      'top',
      'bottom',
      'left',
      'right',
      'cornerTL',
      'cornerTR',
      'cornerBL',
      'cornerBR',
    ];
    const seamSide = biomeRng.pick(sides);
    const seamLineX = Math.max(
      2,
      Math.min(this.tilesX - 2, Math.floor(this.tilesX * (0.28 + biomeRng.next() * 0.44)))
    );
    const seamLineY = Math.max(
      2,
      Math.min(this.tilesY - 2, Math.floor(this.tilesY * (0.26 + biomeRng.next() * 0.42)))
    );
    const cornerTilesX = Math.max(
      3,
      Math.min(this.tilesX - 2, 3 + biomeRng.int(Math.max(1, Math.floor(this.tilesX * 0.3))))
    );
    const cornerTilesY = Math.max(
      3,
      Math.min(this.tilesY - 2, 3 + biomeRng.int(Math.max(1, Math.floor(this.tilesY * 0.3))))
    );

    const isInBiomeSeam = (tx: number, ty: number): boolean => {
      switch (seamSide) {
        case 'left':
          return tx < seamLineX;
        case 'right':
          return tx >= seamLineX;
        case 'top':
          return ty < seamLineY;
        case 'bottom':
          return ty >= seamLineY;
        case 'cornerTL':
          return tx < cornerTilesX && ty < cornerTilesY;
        case 'cornerTR':
          return tx >= this.tilesX - cornerTilesX && ty < cornerTilesY;
        case 'cornerBL':
          return tx < cornerTilesX && ty >= this.tilesY - cornerTilesY;
        case 'cornerBR':
          return tx >= this.tilesX - cornerTilesX && ty >= this.tilesY - cornerTilesY;
      }
    };

    // Fewer, softer conduit seams so the floor reads calm and open
    const hSeamConduits: boolean[] = [];
    for (let ty = 1; ty < this.tilesY; ty++) {
      hSeamConduits.push(roomRng.next() < 0.22);
    }
    const vSeamConduits: boolean[] = [];
    for (let tx = 1; tx < this.tilesX; tx++) {
      vSeamConduits.push(roomRng.next() < 0.22);
    }

    this.tileMetas = [];
    this.flickerConduits = [];
    const centerX = this.playX + this.playW / 2;
    const centerY = this.playY + this.playH / 2;
    const maxDist = Math.hypot(this.playW / 2, this.playH / 2);

    // Budget missing/dead outer panels (pure black sockets from room 3+ onward)
    const maxMissingPanels =
      d < DEGRADE_MED_THRESHOLD
        ? 0
        : Math.round(4 + ((d - DEGRADE_MED_THRESHOLD) / (1 - DEGRADE_MED_THRESHOLD)) * 11);
    let missingCount = 0;

    for (let ty = 0; ty < this.tilesY; ty++) {
      for (let tx = 0; tx < this.tilesX; tx++) {
        const sx = this.tileOriginX + tx * TILE;
        const sy = this.tileOriginY + ty * TILE;
        if (sx >= this.playX2 || sx + TILE <= this.playX) continue;
        if (sy >= this.playY2 || sy + TILE <= this.playY) continue;

        const cx = sx + TILE / 2;
        const cy = sy + TILE / 2;
        const inQuietCenter =
          cx >= quietRect.x0 && cx <= quietRect.x1 && cy >= quietRect.y0 && cy <= quietRect.y1;

        const inSeamZone = isInBiomeSeam(tx, ty);
        const variant = inSeamZone
          ? seamVariantBase + (roomRng.next() < 0.35 ? 1 : 0)
          : variants[roomRng.int(variants.length)];

        // Outside-in distance order relative to the real play bounds
        const distLeft = Math.max(0, cx - this.playX);
        const distRight = Math.max(0, this.playX2 - cx);
        const distTop = Math.max(0, cy - this.playY);
        const distBot = Math.max(0, this.playY2 - cy);
        const minEdge = Math.min(distLeft, distRight, distTop, distBot);
        const normEdge = clamp01(minEdge / Math.max(1, Math.min(this.playW, this.playH) * 0.45));
        const radial = clamp01(1 - Math.hypot(cx - centerX, cy - centerY) / Math.max(1, maxDist));
        const order = clamp01(normEdge * 0.72 + radial * 0.28 + (roomRng.next() - 0.5) * 0.08);

        // Dead/missing outer-ring panels (cosmetic pure-black void beneath; NEVER inside quiet center)
        const nearEdge = minEdge < TILE * 1.95;
        const missingChance =
          d >= DEGRADE_MED_THRESHOLD && !inQuietCenter && nearEdge
            ? 0.14 + ((d - DEGRADE_MED_THRESHOLD) / (1 - DEGRADE_MED_THRESHOLD)) * 0.24
            : 0;
        const isMissing = missingCount < maxMissingPanels && degRng.next() < missingChance;

        if (isMissing) {
          missingCount++;
          // Dead pure-black floor socket with faint violet/outline lip
          fctx.fillStyle = PAL.deadTile;
          fctx.fillRect(sx, sy, TILE, TILE);
          fctx.fillStyle = pal.seamColor;
          fctx.globalAlpha = 0.34;
          fctx.fillRect(sx, sy, TILE, 1);
          fctx.fillRect(sx, sy, 1, TILE);
          fctx.globalAlpha = 1;
          this.tileMetas.push({ sx, sy, order, missing: true });
          continue;
        }

        // Room 3+: subtle 1-2px offset / stepped corner tilt on outer-ring panels
        let ox = 0;
        let oy = 0;
        let tilt = false;
        const misalignChance =
          d >= DEGRADE_MED_THRESHOLD && !inQuietCenter && nearEdge
            ? d >= DEGRADE_HIGH_THRESHOLD
              ? 0.36
              : 0.18
            : 0;
        if (misalignChance > 0 && degRng.next() < misalignChance) {
          ox = degRng.next() < 0.5 ? -1 : 1;
          oy = degRng.next() < 0.5 ? -1 : 1;
          tilt = d >= DEGRADE_HIGH_THRESHOLD ? degRng.next() < 0.65 : degRng.next() < 0.35;
        }

        this.drawFloorTile(fctx, sx + ox, sy + oy, variant, roomRng, degRng, pal, inQuietCenter, d, tilt);
        this.tileMetas.push({ sx, sy, order, missing: false });

        // Softened biome seam stitching with Brass dark rivets
        if (inSeamZone) {
          if (tx > 0 && !isInBiomeSeam(tx - 1, ty)) {
            this.drawSeamStitchV(fctx, sx, sy, pal, inQuietCenter);
          }
          if (tx < this.tilesX - 1 && !isInBiomeSeam(tx + 1, ty)) {
            this.drawSeamStitchV(fctx, sx + TILE - 1, sy, pal, inQuietCenter);
          }
          if (ty > 0 && !isInBiomeSeam(tx, ty - 1)) {
            this.drawSeamStitchH(fctx, sx, sy, pal, inQuietCenter);
          }
          if (ty < this.tilesY - 1 && !isInBiomeSeam(tx, ty + 1)) {
            this.drawSeamStitchH(fctx, sx, sy + TILE - 1, pal, inQuietCenter);
          }
        }
      }
    }

    // Subtle darkening/violet creep baked onto outer floor at medium+ degradation (no overlay!)
    if (d >= DEGRADE_MED_THRESHOLD) {
      const darkFactor = clamp01((d - DEGRADE_MED_THRESHOLD) / (1 - DEGRADE_MED_THRESHOLD));
      fctx.fillStyle = d >= DEGRADE_HIGH_THRESHOLD ? PAL.voidViolet : PAL.outline;
      fctx.globalAlpha = d >= DEGRADE_HIGH_THRESHOLD ? 0.11 + darkFactor * 0.12 : 0.06 + darkFactor * 0.06;
      fctx.fillRect(this.playX, this.playY, this.playW, this.playH);
      fctx.globalAlpha = 1;
    }

    // Visual-only floor zones & faint worn walkways between doors (low contrast, beneath conduits & props)
    if (dressingContext) {
      bakeFloorZonesAndWalkways(
        fctx,
        this.arena,
        this.artPx,
        this.playX,
        this.playY,
        this.playW,
        this.playH,
        this.tileOriginX,
        this.tileOriginY,
        this.tilesX,
        this.tilesY,
        TILE,
        dressingPalette,
        dressingContext
      );
    }

    // Faint conduit lines along selected seams (drift toward magenta + more flickering from room 3+)
    const deadChance = d <= 0 ? 0 : d < DEGRADE_HIGH_THRESHOLD ? d * 0.3 : 0.38 + (d - DEGRADE_HIGH_THRESHOLD) * 0.65;
    const maxFlickers = d < DEGRADE_MED_THRESHOLD ? 0 : d < DEGRADE_HIGH_THRESHOLD ? 5 : 7;
    const maxMagentaRuns = d < DEGRADE_MED_THRESHOLD ? 0 : d < DEGRADE_HIGH_THRESHOLD ? 3 : 5 + Math.round((d - DEGRADE_HIGH_THRESHOLD) * 8);
    let magentaCount = 0;

    for (let ty = 1; ty < this.tilesY; ty++) {
      if (!hSeamConduits[ty - 1]) continue;
      const y = this.tileOriginY + ty * TILE;
      if (y <= this.playY || y >= this.playY2) continue;
      for (let tx = 0; tx < this.tilesX; tx++) {
        if (roomRng.next() < 0.32) continue;
        if (degRng.next() < deadChance) continue;
        const sx = this.tileOriginX + tx * TILE;
        const midX = sx + TILE / 2;
        const inQuiet =
          midX >= quietRect.x0 && midX <= quietRect.x1 && y >= quietRect.y0 && y <= quietRect.y1;

        // Medium+ degradation: outer-ring seams/conduits drift Magenta (AURA creeping in)
        const isMagentaCreep =
          !inQuiet && magentaCount < maxMagentaRuns && degRng.next() < (d >= DEGRADE_HIGH_THRESHOLD ? 0.22 : 0.14);
        if (isMagentaCreep) magentaCount++;

        // Medium+ degradation: slow-breathing outer-ring flickering seam/conduit segments (no strobing)
        if (
          !inQuiet &&
          this.flickerConduits.length < maxFlickers &&
          degRng.next() < 0.24
        ) {
          this.flickerConduits.push({
            x: sx + 1,
            y,
            w: TILE - 2,
            h: 1,
            color: isMagentaCreep ? PAL.magenta : pal.conduitBright,
            baseAlpha: isMagentaCreep ? 0.42 : 0.34,
            speed: 0.75 + degRng.next() * 0.8,
            phase: degRng.next() * Math.PI * 2,
          });
          continue;
        }

        cctx.fillStyle = isMagentaCreep ? PAL.magenta : pal.conduitDim;
        const dimMult = d > 0 && degRng.next() < 0.4 ? 0.62 : 1;
        cctx.globalAlpha = (inQuiet ? 0.08 : isMagentaCreep ? 0.38 : 0.26) * dimMult;
        cctx.fillRect(sx + 1, y, TILE - 2, 1);
      }
    }

    for (let tx = 1; tx < this.tilesX; tx++) {
      if (!vSeamConduits[tx - 1]) continue;
      const x = this.tileOriginX + tx * TILE;
      if (x <= this.playX || x >= this.playX2) continue;
      for (let ty = 0; ty < this.tilesY; ty++) {
        if (roomRng.next() < 0.36) continue;
        if (degRng.next() < deadChance) continue;
        const sy = this.tileOriginY + ty * TILE;
        const midY = sy + TILE / 2;
        const inQuiet =
          x >= quietRect.x0 && x <= quietRect.x1 && midY >= quietRect.y0 && midY <= quietRect.y1;

        const isMagentaCreep =
          !inQuiet && magentaCount < maxMagentaRuns && degRng.next() < (d >= DEGRADE_HIGH_THRESHOLD ? 0.22 : 0.14);
        if (isMagentaCreep) magentaCount++;

        if (
          !inQuiet &&
          this.flickerConduits.length < maxFlickers &&
          degRng.next() < 0.24
        ) {
          this.flickerConduits.push({
            x,
            y: sy + 1,
            w: 1,
            h: TILE - 2,
            color: isMagentaCreep ? PAL.magenta : pal.conduitBright,
            baseAlpha: isMagentaCreep ? 0.42 : 0.34,
            speed: 0.75 + degRng.next() * 0.8,
            phase: degRng.next() * Math.PI * 2,
          });
          continue;
        }

        cctx.fillStyle = isMagentaCreep ? PAL.magenta : pal.conduitDim;
        const dimMult = d > 0 && degRng.next() < 0.4 ? 0.62 : 1;
        cctx.globalAlpha = (inQuiet ? 0.08 : isMagentaCreep ? 0.38 : 0.26) * dimMult;
        cctx.fillRect(x, sy + 1, 1, TILE - 2);
      }
    }

    // Subtle conduit junction pixel outside quiet center only
    for (let ty = 1; ty < this.tilesY; ty++) {
      if (!hSeamConduits[ty - 1]) continue;
      for (let tx = 1; tx < this.tilesX; tx++) {
        if (!vSeamConduits[tx - 1]) continue;
        if (degRng.next() < deadChance) continue;
        const x = this.tileOriginX + tx * TILE;
        const y = this.tileOriginY + ty * TILE;
        const inQuiet =
          x >= quietRect.x0 && x <= quietRect.x1 && y >= quietRect.y0 && y <= quietRect.y1;
        if (inQuiet) continue;
        cctx.fillStyle = pal.conduitBright;
        cctx.globalAlpha = 0.16;
        cctx.fillRect(x, y, 1, 1);
      }
    }

    // Isolated visual-only floor decals, set pieces, Bayer lighting & arrival bay baked onto static floor layer
    if (dressingContext) {
      this.dressingState = bakeRoomDressing(
        fctx,
        this.arena,
        this.artPx,
        this.playX,
        this.playY,
        this.playW,
        this.playH,
        dressingPalette,
        dressingContext,
        backdropAnims,
        []
      );
    } else {
      this.dressingState = null;
    }

    cctx.globalAlpha = 1;
    fctx.restore();
    cctx.restore();
  }

  private drawFloorTile(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    variant: number,
    rng: MiniRng,
    degRng: MiniRng,
    pal: ActivePalette,
    inQuietCenter: boolean,
    d: number,
    tilt: boolean
  ): void {
    // Open metal plate fill
    ctx.fillStyle = pal.floorBase;
    ctx.fillRect(x, y, TILE, TILE);

    // Optional stepped corner clip for high-degradation "slightly tilted" pixel feel
    if (tilt) {
      ctx.fillStyle = PAL.outline;
      ctx.fillRect(x, y, 2, 1);
      ctx.fillRect(x, y, 1, 2);
      ctx.fillRect(x + TILE - 2, y + TILE - 1, 2, 1);
      ctx.fillRect(x + TILE - 1, y + TILE - 2, 1, 2);
    }

    // Subtle tonal variation across panels (very low contrast)
    if (rng.next() < 0.45) {
      ctx.fillStyle = PAL.outline;
      ctx.globalAlpha = inQuietCenter ? 0.06 + rng.next() * 0.06 : 0.08 + rng.next() * 0.1;
      ctx.fillRect(x + 1, y + 1, TILE - 2, TILE - 2);
      ctx.globalAlpha = 1;
    }

    // Softened, faction-tinted seam lines so the floor reads wide open rather than grid-heavy
    const outerSeamAlpha = inQuietCenter ? 0.18 : 0.32;
    ctx.fillStyle = pal.seamColor;
    ctx.globalAlpha = outerSeamAlpha;
    ctx.fillRect(x, y, TILE, 1);
    ctx.fillRect(x, y, 1, TILE);

    const innerSeamAlpha = inQuietCenter ? 0.12 : 0.22;
    if (variant === 0) {
      ctx.fillStyle = PAL.cloakBlue;
      ctx.globalAlpha = inQuietCenter ? 0.03 : 0.06;
      ctx.fillRect(x + 1, y + 1, TILE - 2, 1);
    } else if (variant === 1) {
      ctx.fillStyle = PAL.outline;
      ctx.globalAlpha = innerSeamAlpha;
      ctx.fillRect(x + 2, y + 8, TILE - 4, 1);
    } else if (variant === 2) {
      ctx.fillStyle = PAL.outline;
      ctx.globalAlpha = innerSeamAlpha;
      ctx.fillRect(x + 4, y + 4, 3, 1);
      ctx.fillRect(x + TILE - 7, y + TILE - 5, 3, 1);
    } else if (variant === 3) {
      ctx.fillStyle = PAL.outline;
      ctx.globalAlpha = innerSeamAlpha;
      ctx.fillRect(x + 8, y + 2, 1, TILE - 4);
    } else if (variant === 4) {
      ctx.fillStyle = PAL.cloakBlue;
      ctx.globalAlpha = inQuietCenter ? 0.04 : 0.08;
      ctx.fillRect(x + 1, y + 2, TILE - 2, 3);
      ctx.fillRect(x + 1, y + 9, TILE - 2, 3);
      ctx.fillStyle = PAL.outline;
      ctx.globalAlpha = innerSeamAlpha;
      ctx.fillRect(x + 1, y + 6, TILE - 2, 1);
    } else {
      ctx.fillStyle = PAL.outline;
      ctx.globalAlpha = innerSeamAlpha;
      ctx.fillRect(x + 7, y + 2, 1, TILE - 4);
      ctx.fillRect(x + 2, y + 7, TILE - 4, 1);
    }
    ctx.globalAlpha = 1;

    // Sparse, dim Brass dark rivets outside quiet center (fewer missing as degradation rises)
    const rivetKeepChance = 0.28 * (1 - d * 0.8);
    if (!inQuietCenter && rng.next() < rivetKeepChance) {
      ctx.fillStyle = pal.rivet;
      ctx.globalAlpha = 0.36;
      ctx.fillRect(x + 2, y + 2, 1, 1);
      if (rng.next() < 0.45 * (1 - d * 0.6)) {
        ctx.fillRect(x + TILE - 3, y + TILE - 3, 1, 1);
      }
      ctx.globalAlpha = 1;
    }

    // Outer-ring cracks & brighter kintsugi seams (never inside quiet center)
    if (!inQuietCenter && d > 0) {
      const crackChance = 0.12 + d * 0.34;
      if (degRng.next() < crackChance) {
        const useKintsugi = d >= DEGRADE_MED_THRESHOLD && degRng.next() < 0.45 + (d - DEGRADE_MED_THRESHOLD) * 0.35;
        let cx = x + 2 + degRng.int(TILE - 5);
        let cy = y + 1 + degRng.int(3);
        const steps = 4 + degRng.int(7);
        for (let s = 0; s < steps; s++) {
          if (cx > x && cx < x + TILE - 1 && cy > y && cy < y + TILE - 1) {
            ctx.fillStyle = useKintsugi ? pal.kintsugiMain : pal.rivet;
            ctx.globalAlpha = useKintsugi ? 0.56 : 0.52;
            ctx.fillRect(cx, cy, 1, 1);
            // Tiny dark crack lip
            if (cx + 1 < x + TILE - 1) {
              ctx.fillStyle = PAL.outline;
              ctx.globalAlpha = 0.36;
              ctx.fillRect(cx + 1, cy, 1, 1);
            }
          }
          cy += 1;
          if (degRng.next() < 0.55) cx += degRng.next() < 0.5 ? 1 : -1;
        }
        ctx.globalAlpha = 1;
      }
    }
  }

  private drawSeamStitchV(
    ctx: CanvasRenderingContext2D,
    x: number,
    sy: number,
    pal: ActivePalette,
    inQuietCenter: boolean
  ): void {
    ctx.fillStyle = PAL.outline;
    ctx.globalAlpha = inQuietCenter ? 0.28 : 0.48;
    ctx.fillRect(x, sy, 1, TILE);
    ctx.fillStyle = pal.rivet;
    ctx.globalAlpha = inQuietCenter ? 0.16 : 0.42;
    for (let dy = 3; dy < TILE; dy += 5) {
      ctx.fillRect(x, sy + dy, 1, 1);
    }
    ctx.globalAlpha = 1;
  }

  private drawSeamStitchH(
    ctx: CanvasRenderingContext2D,
    sx: number,
    y: number,
    pal: ActivePalette,
    inQuietCenter: boolean
  ): void {
    ctx.fillStyle = PAL.outline;
    ctx.globalAlpha = inQuietCenter ? 0.28 : 0.48;
    ctx.fillRect(sx, y, TILE, 1);
    ctx.fillStyle = pal.rivet;
    ctx.globalAlpha = inQuietCenter ? 0.16 : 0.42;
    for (let dx = 3; dx < TILE; dx += 5) {
      ctx.fillRect(sx + dx, y, 1, 1);
    }
    ctx.globalAlpha = 1;
  }

  // ==================== EXTERIOR WALL BANDS & EXACT-BOUNDS TRIM ====================
  private bakeWalls(
    rng: MiniRng,
    degRng: MiniRng,
    pal: ActivePalette,
    alcoves: AlcoveSpec[],
    d: number,
    dressingPalette: DressingPaletteInput,
    dressingContext?: RoomDressingContext
  ): WallLedAnim[] {
    if (
      !this.wallTopCanvas ||
      !this.wallBottomCanvas ||
      !this.wallLeftCanvas ||
      !this.wallRightCanvas
    ) {
      return [];
    }

    const tctx = get2D(this.wallTopCanvas);
    const bctx = get2D(this.wallBottomCanvas);
    const lctx = get2D(this.wallLeftCanvas);
    const rctx = get2D(this.wallRightCanvas);

    // Draw exterior wall band detail ONLY where space exists outside real play bounds
    if (this.wallT >= 4) {
      const y = this.playY - this.wallT;
      this.fillWallBandBase(tctx, this.playX - this.wallL, y, this.playW + this.wallL + this.wallR, this.wallT, 'top', pal);
      if (this.wallT >= 7) {
        this.drawHorizontalWallSegments(tctx, this.playX, y, this.playW, this.wallT, 'top', rng, degRng, pal, d);
      }
    }

    if (this.wallB >= 4) {
      const y = this.playY2;
      this.fillWallBandBase(bctx, this.playX - this.wallL, y, this.playW + this.wallL + this.wallR, this.wallB, 'bottom', pal);
      if (this.wallB >= 7) {
        this.drawHorizontalWallSegments(bctx, this.playX, y, this.playW, this.wallB, 'bottom', rng, degRng, pal, d);
      }
    }

    if (this.wallL >= 4) {
      const x = this.playX - this.wallL;
      this.fillWallBandBase(lctx, x, this.playY, this.wallL, this.playH, 'left', pal);
      if (this.wallL >= 8) {
        this.drawVerticalWallSegments(lctx, x, this.playY, this.wallL, this.playH, 'left', rng, degRng, pal, d);
      }
    }

    if (this.wallR >= 4) {
      const x = this.playX2;
      this.fillWallBandBase(rctx, x, this.playY, this.wallR, this.playH, 'right', pal);
      if (this.wallR >= 8) {
        this.drawVerticalWallSegments(rctx, x, this.playY, this.wallR, this.playH, 'right', rng, degRng, pal, d);
      }
    }

    // Shallow alcoves carved strictly inside exterior wall bands (never inside play bounds)
    for (const a of alcoves) {
      if (a.side === 'left') {
        this.carveVerticalAlcove(lctx, this.playX, a.start, a.len, a.depth, 'left', pal);
      } else {
        this.carveVerticalAlcove(rctx, this.playX2, a.start, a.len, a.depth, 'right', pal);
      }
    }

    // Wall-band architectural dressing strictly inside exterior wall thickness (doors untouched)
    let wallLeds: WallLedAnim[] = [];
    if (dressingContext) {
      wallLeds = bakeWallBandDressing(
        tctx,
        bctx,
        lctx,
        rctx,
        this.arena,
        this.artPx,
        this.playX,
        this.playY,
        this.playX2,
        this.playY2,
        this.playW,
        this.playH,
        this.wallL,
        this.wallR,
        this.wallT,
        this.wallB,
        dressingPalette,
        dressingContext
      );
    }

    // High degradation: punch larger gaps in exterior wall bands open to the dark void
    if (d >= DEGRADE_HIGH_THRESHOLD) {
      this.punchWallGaps(tctx, bctx, lctx, rctx, degRng, d);
    }

    // Thin dim brass trim line seated EXACTLY at real play bounds (no corner brackets, no inward blocks)
    this.drawExactBoundsTrim(tctx, bctx, lctx, rctx, pal, degRng, d);

    return wallLeds;
  }

  private punchWallGaps(
    tctx: CanvasRenderingContext2D,
    bctx: CanvasRenderingContext2D,
    lctx: CanvasRenderingContext2D,
    rctx: CanvasRenderingContext2D,
    degRng: MiniRng,
    d: number
  ): void {
    const gapStrength = clamp01((d - DEGRADE_HIGH_THRESHOLD) / (1 - DEGRADE_HIGH_THRESHOLD));
    const sideCount = 1 + Math.round(gapStrength * 2);

    if (this.wallL >= 6) {
      for (let i = 0; i < sideCount; i++) {
        const gh = 14 + degRng.int(22);
        const gy = this.playY + 18 + degRng.int(Math.max(1, this.playH - 36 - gh));
        lctx.fillStyle = PAL.outline;
        lctx.fillRect(this.playX - this.wallL, gy, this.wallL - 1, gh);
      }
    }
    if (this.wallR >= 6) {
      for (let i = 0; i < sideCount; i++) {
        const gh = 14 + degRng.int(22);
        const gy = this.playY + 18 + degRng.int(Math.max(1, this.playH - 36 - gh));
        rctx.fillStyle = PAL.outline;
        rctx.fillRect(this.playX2 + 1, gy, this.wallR - 1, gh);
      }
    }
    if (this.wallT >= 5) {
      const gw = 16 + degRng.int(20);
      const gx = degRng.next() < 0.5 ? this.playX + 12 : this.playX2 - 12 - gw;
      tctx.fillStyle = PAL.outline;
      tctx.fillRect(gx, this.playY - this.wallT, gw, this.wallT - 1);
    }
    if (this.wallB >= 4) {
      const gw = 14 + degRng.int(20);
      const gx = this.playX + 20 + degRng.int(Math.max(1, this.playW - 40 - gw));
      bctx.fillStyle = PAL.outline;
      bctx.fillRect(gx, this.playY2 + 1, gw, Math.max(2, this.wallB - 1));
    }
  }

  private fillWallBandBase(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    side: 'top' | 'bottom' | 'left' | 'right',
    pal: ActivePalette
  ): void {
    ctx.fillStyle = pal.wallBase;
    ctx.fillRect(x, y, w, h);

    ctx.fillStyle = pal.wallFace;
    ctx.globalAlpha = 0.45;
    if (side === 'top') {
      const fh = Math.max(2, Math.floor(h * 0.45));
      ctx.fillRect(x, y + h - fh - 1, w, fh);
    } else if (side === 'bottom') {
      const fh = Math.max(2, Math.floor(h * 0.4));
      ctx.fillRect(x, y + 1, w, fh);
    } else if (side === 'left') {
      const fw = Math.max(2, Math.floor(w * 0.45));
      ctx.fillRect(x + w - fw - 1, y, fw, h);
    } else {
      const fw = Math.max(2, Math.floor(w * 0.45));
      ctx.fillRect(x + 1, y, fw, h);
    }
    ctx.globalAlpha = 1;
  }

  private drawHorizontalWallSegments(
    ctx: CanvasRenderingContext2D,
    startX: number,
    y: number,
    spanW: number,
    h: number,
    side: 'top' | 'bottom',
    rng: MiniRng,
    degRng: MiniRng,
    pal: ActivePalette,
    d: number
  ): void {
    const segW = 28;
    const kinds: WallSegKind[] = ['plain', 'plain', 'vented', 'conduit', 'cracked'];
    for (let sx = startX + 8; sx + segW <= startX + spanW - 8; sx += segW) {
      const midX = sx + segW / 2;
      const isLabelZone = side === 'top' && Math.abs(midX - (startX + spanW / 2)) < 42;
      const kind: WallSegKind = isLabelZone ? 'plain' : rng.pick(kinds);

      // Medium+: occasional misaligned wall plate leaving a dark void gap
      const misalignY =
        d >= DEGRADE_MED_THRESHOLD && !isLabelZone && degRng.next() < 0.25 + d * 0.2
          ? degRng.next() < 0.5
            ? -1
            : 1
          : 0;
      const hasGap =
        d >= DEGRADE_MED_THRESHOLD && !isLabelZone && degRng.next() < 0.14 + (d - DEGRADE_MED_THRESHOLD) * 0.35;

      if (hasGap) {
        ctx.fillStyle = PAL.outline;
        ctx.fillRect(sx, y, segW, h);
        continue;
      }

      ctx.fillStyle = PAL.outline;
      ctx.globalAlpha = 0.55;
      ctx.fillRect(sx, y + 1, 1, Math.max(2, h - 2));
      ctx.globalAlpha = 1;

      const ph = Math.min(5, Math.max(3, h - 4));
      const py = (side === 'top' ? y + h - ph - 2 : y + 2) + misalignY;

      if (kind === 'plain') {
        ctx.fillStyle = pal.rivet;
        ctx.globalAlpha = 0.25;
        ctx.fillRect(sx + 5, py + 1, 1, 1);
        ctx.globalAlpha = 1;
      } else if (kind === 'vented') {
        ctx.fillStyle = pal.wallDarkRecess;
        ctx.fillRect(sx + 5, py, segW - 10, ph);
        ctx.fillStyle = pal.wallFace;
        ctx.globalAlpha = 0.42;
        ctx.fillRect(sx + 6, py + 1, segW - 12, 1);
        if (ph >= 4) ctx.fillRect(sx + 6, py + 3, segW - 12, 1);
        ctx.globalAlpha = 1;
      } else if (kind === 'conduit') {
        ctx.fillStyle = pal.conduitDim;
        ctx.globalAlpha = d >= DEGRADE_HIGH_THRESHOLD && degRng.next() < 0.5 ? 0.12 : 0.34;
        ctx.fillRect(sx + 4, py + Math.floor(ph / 2), segW - 8, 1);
        ctx.fillStyle = pal.trimDark;
        ctx.globalAlpha = 0.42;
        ctx.fillRect(sx + 7, py + Math.floor(ph / 2) - 1, 2, 3);
        ctx.fillRect(sx + segW - 9, py + Math.floor(ph / 2) - 1, 2, 3);
        ctx.globalAlpha = 1;
      } else {
        this.drawMutedKintsugiPlate(ctx, sx + 5, py, segW - 10, ph, rng, pal);
      }
    }
  }

  private drawVerticalWallSegments(
    ctx: CanvasRenderingContext2D,
    x: number,
    startY: number,
    w: number,
    spanH: number,
    side: 'left' | 'right',
    rng: MiniRng,
    degRng: MiniRng,
    pal: ActivePalette,
    d: number
  ): void {
    const segH = 32;
    const kinds: WallSegKind[] = ['plain', 'plain', 'vented', 'conduit', 'cracked'];
    for (let sy = startY + 12; sy + segH <= startY + spanH - 12; sy += segH) {
      const kind = rng.pick(kinds);

      const misalignX =
        d >= DEGRADE_MED_THRESHOLD && degRng.next() < 0.28 + d * 0.2
          ? degRng.next() < 0.5
            ? -1
            : 1
          : 0;
      const hasGap =
        d >= DEGRADE_MED_THRESHOLD && degRng.next() < 0.14 + (d - DEGRADE_MED_THRESHOLD) * 0.35;

      if (hasGap) {
        ctx.fillStyle = PAL.outline;
        ctx.fillRect(x, sy, w, segH);
        continue;
      }

      ctx.fillStyle = PAL.outline;
      ctx.globalAlpha = 0.55;
      ctx.fillRect(x + 1, sy, Math.max(2, w - 2), 1);
      ctx.globalAlpha = 1;

      const pw = Math.min(6, Math.max(3, w - 5));
      const px = (side === 'left' ? x + w - pw - 2 : x + 2) + misalignX;

      if (kind === 'plain') {
        ctx.fillStyle = pal.rivet;
        ctx.globalAlpha = 0.25;
        ctx.fillRect(px + 1, sy + 6, 1, 1);
        ctx.globalAlpha = 1;
      } else if (kind === 'vented') {
        ctx.fillStyle = pal.wallDarkRecess;
        ctx.fillRect(px, sy + 6, pw, segH - 12);
        ctx.fillStyle = pal.wallFace;
        ctx.globalAlpha = 0.42;
        for (let vx = px + 1; vx < px + pw - 1; vx += 2) {
          ctx.fillRect(vx, sy + 7, 1, segH - 14);
        }
        ctx.globalAlpha = 1;
      } else if (kind === 'conduit') {
        ctx.fillStyle = pal.conduitDim;
        ctx.globalAlpha = d >= DEGRADE_HIGH_THRESHOLD && degRng.next() < 0.5 ? 0.12 : 0.34;
        ctx.fillRect(px + Math.floor(pw / 2), sy + 4, 1, segH - 8);
        ctx.fillStyle = pal.trimDark;
        ctx.globalAlpha = 0.42;
        ctx.fillRect(px + Math.floor(pw / 2) - 1, sy + 8, 3, 2);
        ctx.fillRect(px + Math.floor(pw / 2) - 1, sy + segH - 10, 3, 2);
        ctx.globalAlpha = 1;
      } else {
        this.drawMutedKintsugiPlate(ctx, px, sy + 6, pw, segH - 12, rng, pal);
      }
    }
  }

  private drawMutedKintsugiPlate(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    rng: MiniRng,
    pal: ActivePalette
  ): void {
    ctx.fillStyle = PAL.outline;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = pal.ceramicMain;
    ctx.globalAlpha = 0.24;
    ctx.fillRect(x + 1, y + 1, Math.max(1, w - 2), Math.max(1, h - 2));
    ctx.fillStyle = pal.ceramicShade;
    ctx.globalAlpha = 0.2;
    ctx.fillRect(x + 1, y + h - 2, Math.max(1, w - 2), 1);

    // Thin dim kintsugi crack line
    let cx = x + 1 + rng.int(Math.max(1, w - 2));
    let cy = y + 1;
    ctx.fillStyle = pal.kintsugiMain;
    ctx.globalAlpha = 0.38;
    for (let step = 0; step < Math.max(w, h) - 2; step++) {
      if (cx > x && cx < x + w - 1 && cy > y && cy < y + h - 1) {
        ctx.fillRect(cx, cy, 1, 1);
      }
      if (w >= h) {
        cx += 1;
        if (rng.next() < 0.42) cy += rng.next() < 0.5 ? 1 : -1;
      } else {
        cy += 1;
        if (rng.next() < 0.42) cx += rng.next() < 0.5 ? 1 : -1;
      }
    }
    ctx.globalAlpha = 1;
  }

  private carveVerticalAlcove(
    ctx: CanvasRenderingContext2D,
    edgeX: number,
    startY: number,
    len: number,
    depth: number,
    side: 'left' | 'right',
    pal: ActivePalette
  ): void {
    const rx = side === 'left' ? edgeX - depth - 1 : edgeX + 1;
    ctx.fillStyle = pal.wallDarkRecess;
    ctx.fillRect(rx, startY, depth, len);
    ctx.fillStyle = pal.stripBase;
    ctx.globalAlpha = 0.3;
    const stripX = side === 'left' ? rx + 1 : rx + depth - 2;
    ctx.fillRect(stripX, startY + 3, 1, len - 6);
    ctx.globalAlpha = 1;
    ctx.fillStyle = pal.trimDark;
    ctx.globalAlpha = 0.4;
    ctx.fillRect(rx, startY, depth, 1);
    ctx.fillRect(rx, startY + len - 1, depth, 1);
    ctx.globalAlpha = 1;
  }

  /**
   * Draws the faction-styled trim EXACTLY around the real play bounds (`playX..playX2, playY..playY2`):
   * - 'brass' (The Menders): crisp thin brass trim line (magenta in boss/bonus)
   * - 'hazard' (The Harvest): alternating industrial yellow/charcoal hazard-stripe trim
   * - 'fiber' (The Chorus-Bound): thin violet/magenta fiber-optic micro-segment trim
   */
  private drawExactBoundsTrim(
    tctx: CanvasRenderingContext2D,
    bctx: CanvasRenderingContext2D,
    lctx: CanvasRenderingContext2D,
    rctx: CanvasRenderingContext2D,
    pal: ActivePalette,
    degRng: MiniRng,
    d: number
  ): void {
    const trimAlpha = d >= DEGRADE_HIGH_THRESHOLD ? 0.58 : 0.72;
    const stripAlpha = d >= DEGRADE_HIGH_THRESHOLD ? 0.28 : 0.44;
    const leftPad = this.playX >= 1 ? 1 : 0;
    const rightPad = this.artW - this.playX2 >= 1 ? 1 : 0;
    const fullW = this.playW + leftPad + rightPad;
    const startX = this.playX - leftPad;

    const topTrimY = this.playY >= 1 ? this.playY - 1 : this.playY;
    const botTrimY = this.artH - this.playY2 >= 1 ? this.playY2 : this.playY2 - 1;
    const leftTrimX = this.playX >= 1 ? this.playX - 1 : this.playX;
    const rightTrimX = this.artW - this.playX2 >= 1 ? this.playX2 : this.playX2 - 1;

    const drawTrimRunH = (
      ctx: CanvasRenderingContext2D,
      y: number,
      outerY: number,
      hasOuter: boolean
    ) => {
      if (hasOuter) {
        ctx.fillStyle = PAL.outline;
        ctx.fillRect(startX, outerY, fullW, 1);
      }
      if (pal.trimStyle === 'hazard') {
        // Alternating industrial yellow & charcoal hazard stripes
        for (let x = startX; x < startX + fullW; x += 4) {
          const segW = Math.min(4, startX + fullW - x);
          const isYellow = Math.floor((x - startX) / 4) % 2 === 0;
          ctx.fillStyle = isYellow ? pal.trimMain : '#1A1D21';
          ctx.globalAlpha = isYellow ? trimAlpha : 0.92;
          ctx.fillRect(x, y, segW, 1);
          if (hasOuter) {
            ctx.fillStyle = isYellow ? '#1A1D21' : pal.trimMain;
            ctx.globalAlpha = isYellow ? 0.85 : trimAlpha * 0.72;
            ctx.fillRect(x, outerY, segW, 1);
          }
        }
      } else if (pal.trimStyle === 'fiber') {
        // Thin indigo/magenta fiber-optic alternating micro-segments
        ctx.fillStyle = '#08050F';
        ctx.globalAlpha = 0.9;
        ctx.fillRect(startX, y, fullW, 1);
        for (let x = startX; x < startX + fullW; x += 6) {
          const isMag = Math.floor((x - startX) / 6) % 3 === 0;
          if (d >= DEGRADE_HIGH_THRESHOLD && degRng.next() < 0.25) continue;
          ctx.fillStyle = isMag ? PAL.magenta : pal.trimMain;
          ctx.globalAlpha = isMag ? trimAlpha * 0.92 : trimAlpha * 0.78;
          ctx.fillRect(x, y, Math.min(4, startX + fullW - x), 1);
        }
      } else {
        // Warm brass baseline trim
        ctx.fillStyle = pal.trimMain;
        ctx.globalAlpha = trimAlpha;
        ctx.fillRect(startX, y, fullW, 1);
        if (hasOuter) {
          for (let x = this.playX + 18; x < this.playX2 - 22; x += 48) {
            if (d >= DEGRADE_HIGH_THRESHOLD && degRng.next() < 0.45) continue;
            ctx.fillStyle = pal.stripBase;
            ctx.globalAlpha = stripAlpha;
            ctx.fillRect(x, outerY, 12, 1);
          }
        }
      }
      ctx.globalAlpha = 1;
    };

    const drawTrimRunV = (
      ctx: CanvasRenderingContext2D,
      x: number,
      outerX: number,
      hasOuter: boolean
    ) => {
      if (hasOuter) {
        ctx.fillStyle = PAL.outline;
        ctx.fillRect(outerX, this.playY, 1, this.playH);
      }
      if (pal.trimStyle === 'hazard') {
        for (let y = this.playY; y < this.playY2; y += 4) {
          const segH = Math.min(4, this.playY2 - y);
          const isYellow = Math.floor((y - this.playY) / 4) % 2 === 0;
          ctx.fillStyle = isYellow ? pal.trimMain : '#1A1D21';
          ctx.globalAlpha = isYellow ? trimAlpha : 0.92;
          ctx.fillRect(x, y, 1, segH);
          if (hasOuter) {
            ctx.fillStyle = isYellow ? '#1A1D21' : pal.trimMain;
            ctx.globalAlpha = isYellow ? 0.85 : trimAlpha * 0.72;
            ctx.fillRect(outerX, y, 1, segH);
          }
        }
      } else if (pal.trimStyle === 'fiber') {
        ctx.fillStyle = '#08050F';
        ctx.globalAlpha = 0.9;
        ctx.fillRect(x, this.playY, 1, this.playH);
        for (let y = this.playY; y < this.playY2; y += 6) {
          const isMag = Math.floor((y - this.playY) / 6) % 3 === 0;
          if (d >= DEGRADE_HIGH_THRESHOLD && degRng.next() < 0.25) continue;
          ctx.fillStyle = isMag ? PAL.magenta : pal.trimMain;
          ctx.globalAlpha = isMag ? trimAlpha * 0.92 : trimAlpha * 0.78;
          ctx.fillRect(x, y, 1, Math.min(4, this.playY2 - y));
        }
      } else {
        ctx.fillStyle = pal.trimMain;
        ctx.globalAlpha = trimAlpha;
        ctx.fillRect(x, this.playY, 1, this.playH);
        if (hasOuter) {
          for (let y = this.playY + 22; y < this.playY2 - 24; y += 54) {
            if (d >= DEGRADE_HIGH_THRESHOLD && degRng.next() < 0.45) continue;
            ctx.fillStyle = pal.stripBase;
            ctx.globalAlpha = stripAlpha;
            ctx.fillRect(outerX, y, 1, 10);
          }
        }
      }
      ctx.globalAlpha = 1;
    };

    drawTrimRunH(tctx, topTrimY, topTrimY - 1, this.playY >= 2);
    drawTrimRunH(bctx, botTrimY, botTrimY + 1, this.artH - this.playY2 >= 2);
    drawTrimRunV(lctx, leftTrimX, leftTrimX - 1, this.playX >= 2);
    drawTrimRunV(rctx, rightTrimX, rightTrimX + 1, this.artW - this.playX2 >= 2);
  }

  // ==================== DRIFTING FRAGMENTS (EXTERIOR ONLY) ====================
  private buildDriftingFragments(
    rng: MiniRng,
    pal: ActivePalette,
    d: number
  ): WallFragment[] {
    // Only place fragments when exterior side wall bands have room outside real bounds
    const boxes: { minX: number; maxX: number; minY: number; maxY: number }[] = [];
    if (this.wallL >= 7) {
      boxes.push(
        { minX: this.playX - this.wallL + 1, maxX: this.playX - 3, minY: this.playY + 4, maxY: this.playY + 34 },
        { minX: this.playX - this.wallL + 1, maxX: this.playX - 3, minY: this.playY2 - 34, maxY: this.playY2 - 4 }
      );
      if (d >= DEGRADE_MED_THRESHOLD) {
        boxes.push({
          minX: this.playX - this.wallL + 1,
          maxX: this.playX - 3,
          minY: Math.round(this.playY + this.playH * 0.4),
          maxY: Math.round(this.playY + this.playH * 0.6),
        });
      }
    }
    if (this.wallR >= 7) {
      boxes.push(
        { minX: this.playX2 + 2, maxX: this.playX2 + this.wallR - 2, minY: this.playY + 4, maxY: this.playY + 34 },
        { minX: this.playX2 + 2, maxX: this.playX2 + this.wallR - 2, minY: this.playY2 - 34, maxY: this.playY2 - 4 }
      );
      if (d >= DEGRADE_MED_THRESHOLD) {
        boxes.push({
          minX: this.playX2 + 2,
          maxX: this.playX2 + this.wallR - 2,
          minY: Math.round(this.playY + this.playH * 0.4),
          maxY: Math.round(this.playY + this.playH * 0.6),
        });
      }
    }
    if (boxes.length === 0) return [];

    const extraPerBox = d >= DEGRADE_HIGH_THRESHOLD ? 2 : 1;
    const frags: WallFragment[] = [];
    for (let i = 0; i < boxes.length; i++) {
      const box = boxes[i];
      for (let j = 0; j < extraPerBox; j++) {
        const w = 2 + rng.int(2);
        const h = 2 + rng.int(2);
        const maxX = Math.max(box.minX, box.maxX - w);
        const maxY = Math.max(box.minY, box.maxY - h);
        if (maxX <= box.minX) continue;
        frags.push({
          x: box.minX + rng.int(Math.max(1, maxX - box.minX + 1)),
          y: box.minY + rng.int(Math.max(1, maxY - box.minY + 1)),
          w,
          h,
          amp: 0.9 + rng.next() * 1.1,
          speed: 0.4 + rng.next() * 0.4,
          phase: rng.next() * Math.PI * 2,
          axis: 'y',
          minX: box.minX,
          maxX,
          minY: box.minY,
          maxY,
          hasRivet: rng.next() < 0.45,
          color: pal.wallFace,
        });
      }
    }
    return frags;
  }
}

/**
 * Generates a seamless, borderless machine-panel floor canvas using the existing
 * ArenaRenderer tile art and faction palette (no walls, no trim, no border lines).
 */
export function bakeHubFloorCanvas(
  viewW: number,
  viewH: number,
  factionId: FactionId = 'vanguard',
  seed = 104729
): HTMLCanvasElement {
  const px = Math.max(1, Math.floor(ARENA_ART_PIXEL_SIZE));
  const artW = Math.max(64, Math.ceil(viewW / px));
  const artH = Math.max(64, Math.ceil(viewH / px));

  const canvas = createCanvas(artW, artH);
  const ctx = get2D(canvas);

  const pal = makePalette(false, factionId, 0);
  const roomRng = new MiniRng(hashSeed(seed, 19, 73));
  const degRng = new MiniRng(hashSeed(seed, 41, 89));

  // Solid base fill
  ctx.fillStyle = pal.floorBase;
  ctx.fillRect(0, 0, artW, artH);

  // Seamless full-bleed tile grid with slight biome seam zone for authentic arena floor variety
  const tilesX = Math.ceil(artW / TILE) + 1;
  const tilesY = Math.ceil(artH / TILE) + 1;
  const primaryPool = [0, 1, 2, 3];
  const variants = [
    primaryPool.splice(roomRng.int(primaryPool.length), 1)[0],
    primaryPool.splice(roomRng.int(primaryPool.length), 1)[0],
    primaryPool.splice(roomRng.int(primaryPool.length), 1)[0],
  ];
  const seamVariant = 4 + roomRng.int(2);
  const seamY = Math.floor(tilesY * 0.62);

  const isInSeam = (ty: number) => ty >= seamY;

  for (let ty = 0; ty < tilesY; ty++) {
    for (let tx = 0; tx < tilesX; tx++) {
      const sx = tx * TILE;
      const sy = ty * TILE;
      const inSeam = isInSeam(ty);
      const variant = inSeam
        ? seamVariant + (roomRng.next() < 0.35 ? 1 : 0)
        : variants[roomRng.int(variants.length)];

      // Draw open metal plate with subtle tonal variation
      ctx.fillStyle = pal.floorBase;
      ctx.fillRect(sx, sy, TILE, TILE);

      if (roomRng.next() < 0.48) {
        ctx.fillStyle = PAL.outline;
        ctx.globalAlpha = 0.08 + roomRng.next() * 0.1;
        ctx.fillRect(sx + 1, sy + 1, TILE - 2, TILE - 2);
        ctx.globalAlpha = 1;
      }

      // Soft panel seam lines
      ctx.fillStyle = pal.seamColor;
      ctx.globalAlpha = 0.34;
      ctx.fillRect(sx, sy, TILE, 1);
      ctx.fillRect(sx, sy, 1, TILE);

      // Variant internal panel markings
      const innerAlpha = 0.24;
      if (variant === 0) {
        ctx.fillStyle = PAL.cloakBlue;
        ctx.globalAlpha = 0.09;
        ctx.fillRect(sx + 1, sy + 1, TILE - 2, 1);
      } else if (variant === 1) {
        ctx.fillStyle = PAL.outline;
        ctx.globalAlpha = innerAlpha;
        ctx.fillRect(sx + 2, sy + 8, TILE - 4, 1);
      } else if (variant === 2) {
        ctx.fillStyle = PAL.outline;
        ctx.globalAlpha = innerAlpha;
        ctx.fillRect(sx + 4, sy + 4, 3, 1);
        ctx.fillRect(sx + TILE - 7, sy + TILE - 5, 3, 1);
      } else if (variant === 3) {
        ctx.fillStyle = PAL.outline;
        ctx.globalAlpha = innerAlpha;
        ctx.fillRect(sx + 8, sy + 2, 1, TILE - 4);
      } else if (variant === 4) {
        ctx.fillStyle = PAL.cloakBlue;
        ctx.globalAlpha = 0.1;
        ctx.fillRect(sx + 1, sy + 2, TILE - 2, 3);
        ctx.fillRect(sx + 1, sy + 9, TILE - 2, 3);
        ctx.fillStyle = PAL.outline;
        ctx.globalAlpha = innerAlpha;
        ctx.fillRect(sx + 1, sy + 6, TILE - 2, 1);
      } else {
        ctx.fillStyle = PAL.outline;
        ctx.globalAlpha = innerAlpha;
        ctx.fillRect(sx + 7, sy + 2, 1, TILE - 4);
        ctx.fillRect(sx + 2, sy + 7, TILE - 4, 1);
      }
      ctx.globalAlpha = 1;

      // Sparse subtle brass/faction rivets
      if (roomRng.next() < 0.34) {
        ctx.fillStyle = pal.rivet;
        ctx.globalAlpha = 0.42;
        ctx.fillRect(sx + 2, sy + 2, 1, 1);
        if (roomRng.next() < 0.45) {
          ctx.fillRect(sx + TILE - 3, sy + TILE - 3, 1, 1);
        }
        ctx.globalAlpha = 1;
      }

      // Soft biome stitching along seam transition
      if (inSeam && ty === seamY) {
        ctx.fillStyle = PAL.outline;
        ctx.globalAlpha = 0.38;
        ctx.fillRect(sx, sy, TILE, 1);
        ctx.fillStyle = pal.rivet;
        ctx.globalAlpha = 0.36;
        for (let dx = 3; dx < TILE; dx += 5) {
          ctx.fillRect(sx + dx, sy, 1, 1);
        }
        ctx.globalAlpha = 1;
      }

      // Occasional faint recessed conduit segments along tile seams
      if (degRng.next() < 0.18) {
        ctx.fillStyle = pal.conduitDim;
        ctx.globalAlpha = 0.28;
        ctx.fillRect(sx + 1, sy, TILE - 2, 1);
        ctx.globalAlpha = 1;
      }
      if (degRng.next() < 0.16) {
        ctx.fillStyle = pal.conduitDim;
        ctx.globalAlpha = 0.24;
        ctx.fillRect(sx, sy + 1, 1, TILE - 2);
        ctx.globalAlpha = 1;
      }
    }
  }

  return canvas;
}
