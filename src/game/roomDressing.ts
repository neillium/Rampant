/**
 * Visual-only room environment dressing pass (Pass 1 + Environment Pass 2).
 *
 * HARD RULES:
 *   - Purely cosmetic: never blocks movement, dashes, or projectiles, and never reacts to gameplay.
 *   - Uses its OWN isolated seeded RNG stream derived from (seed, lairIndex, roomId, 'dressing').
 *   - Never edits sectorMap.ts or consumes from any existing RNG stream.
 *   - Reads existing room geometry, exported SECTOR_OBS_* buffers, and breakable prop footprints as read-only inputs.
 *   - Zero red/rose (#FF3B5C), zero gradients/blur/soft glow, zero anti-aliasing.
 *   - Zero circles, rings, X marks, or diagonal hazard stripes on floor, walls, or arrival bay.
 */

import {
  getDoorRect,
  getObstacleWorldPos,
  getPropWorldPos,
  SECTOR_DOOR_DEPTH,
  SECTOR_DOOR_WIDTH,
  SECTOR_OBS_CENTER_BUFFER,
  SECTOR_OBS_DOOR_BUFFER,
  SECTOR_OBS_PROP_BUFFER,
  type Direction,
  type SectorObstacle,
  type SectorProp,
  type SectorRoomRole,
} from './sectorMap';

export const ROOM_DRESSING_CONFIG = {
  // --- Pass 1: Baked small decals & subtle border emitters ---
  /** Minimum baked floor decals in standard exploration rooms. */
  decalsMin: 4,
  /** Maximum baked floor decals in standard exploration rooms. */
  decalsMax: 8,
  /** Maximum baked floor decals inside Boss Sanctum rooms. */
  bossDecalsMax: 3,
  /** Maximum baked floor decals inside the compact Spawn Airlock. */
  airlockDecalsMax: 2,
  /** Base decal opacity multiplier (keeps decals subtle within ~10–15% floor luminance). */
  decalContrast: 0.42,
  /** Minimum ambient emitters anchored to the outer 40–60 px border/corners per room. */
  emitterCountMin: 1,
  /** Maximum ambient emitters anchored to the outer 40–60 px border/corners per room. */
  emitterCountMax: 2,
  /** Hard cap on live ambient emitter particles rendered per room. */
  maxAmbientParticles: 24,
  /** Stepped ambient motion update rate in fps (4–8 fps range). */
  ambientFps: 6,
  /** Master visual toggle for all room dressing layers. */
  enabled: true,

  // --- Environment Pass 2: Backdrop, Wall Bands, Floor Zones, Set Pieces, Lighting & Arrival Bay ---
  /** Replace empty tile void outside walls with dark Crucible architecture & 2–3 tiny animated details. */
  backdropEnabled: true,
  /** Rich detail inside existing exterior wall-band thickness (pipes, trays, racks, 3x5 signs; doors untouched). */
  wallDressingEnabled: true,
  /** 2–3 low-contrast irregular rectilinear floor zone treatments per room. */
  floorZonesEnabled: true,
  /** Faint worn walkways (1–2 tiles wide) linking active doorways and pads. */
  wornPathsEnabled: true,
  /** Minimum large flat non-blocking set pieces (24x16..48x32 art px) per normal room. */
  largeSetPiecesMin: 2,
  /** Maximum large flat non-blocking set pieces (24x16..48x32 art px) per normal room. */
  largeSetPiecesMax: 4,
  /** Minimum baked stepped-Bayer light pools per normal room. */
  lightPoolsMin: 2,
  /** Maximum baked stepped-Bayer light pools per normal room. */
  lightPoolsMax: 4,
  /** Maximum alpha for the brightest inner band of baked stepped light pools (~0.18). */
  lightPoolMaxOpacity: 0.18,
  /** Very faint stepped Bayer darkening in the room corners (~10–14%). */
  cornerDarken: true,
  /** Tether anchor cradle, cable bus, and bracket/stencil markings around the Spawn / Drop Pad arrival bay. */
  arrivalBayEnabled: true,
} as const;

/** Combined hard budget for live animated backdrop details, wall LEDs, and ambient particles per room. */
const MAX_TOTAL_ANIMATED_DETAILS = 30;
const BACKDROP_ANIM_FPS = 3;

export interface DressingArenaRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface BreakableExclusionSpot {
  x: number;
  y: number;
  radius: number;
}

export interface RoomDressingContext {
  seed: number;
  lairIndex: 1 | 2 | 3;
  roomId: number;
  roomRole: SectorRoomRole;
  doors: Partial<Record<Direction, number>>;
  props: ReadonlyArray<Pick<SectorProp, 'kind' | 'xNorm' | 'yNorm' | 'radius'>>;
  obstacles: ReadonlyArray<Pick<SectorObstacle, 'shape' | 'xNorm' | 'yNorm' | 'w' | 'h' | 'radius'>>;
  /** Optional read-only breakable prop world coordinates so set pieces/decals never overlap them. */
  breakableSpots?: ReadonlyArray<BreakableExclusionSpot>;
}

export interface DressingPaletteInput {
  outline: string;
  floorDark: string;
  floorMid: string;
  floorLit: string;
  trimDark: string;
}

type StampId =
  | 'seam_plate'
  | 'floor_grate'
  | 'coolant_crack'
  | 'scorch_smudge'
  | 'wire_coil'
  | 'rivet_cluster'
  | 'pipe_shadow'
  | 'oil_puddle'
  | 'frost_patch'
  | 'gold_fracture'
  | 'static_tear';

type LargeSetPieceId =
  | 'collapsed_beam'
  | 'toppled_shelving'
  | 'floor_drain'
  | 'cable_bundle'
  | 'coolant_spill'
  | 'scorch_bloom'
  | 'shattered_plate';

type EmitterKind = 'steam_vent' | 'cryo_mist' | 'spark_seam' | 'status_led' | 'dust_motes';
type EmitterSide = 'top' | 'bottom' | 'left' | 'right';

interface PixelStamp {
  id: StampId | LargeSetPieceId;
  w: number;
  h: number;
  rows: readonly string[];
  accentOverride?: string;
}

// 8x8 Bayer ordered dithering matrix (normalized via (val + 0.5) / 64)
const BAYER_8X8: readonly (readonly number[])[] = [
  [0, 48, 12, 60, 3, 51, 15, 63],
  [32, 16, 44, 28, 35, 19, 47, 31],
  [8, 56, 4, 52, 11, 59, 7, 55],
  [40, 24, 36, 20, 43, 27, 39, 23],
  [2, 50, 14, 62, 1, 49, 13, 61],
  [34, 18, 46, 30, 33, 17, 45, 29],
  [10, 58, 6, 54, 9, 57, 5, 53],
  [42, 26, 38, 22, 41, 25, 37, 21],
];

// Legend for stamps & set pieces:
//   . = transparent
//   o = #0B1020 dark outline / groove
//   d = recessed dark floor tone
//   m = mid plate tone
//   l = subtle highlight edge
//   a = lair/stamp accent (copper / frost / violet static / gold solder — never red)
//   b = flat dark-blue coolant / oil stain
const STAMPS: Record<StampId, PixelStamp> = {
  seam_plate: {
    id: 'seam_plate',
    w: 10,
    h: 7,
    rows: [
      'oooooooooo',
      'olmmmmmmdo',
      'omdmmmmomo',
      'ommmmmmmmo',
      'omommmmmdo',
      'oddddddddo',
      'oooooooooo',
    ],
  },
  floor_grate: {
    id: 'floor_grate',
    w: 10,
    h: 8,
    rows: [
      'oooooooooo',
      'olmmmmmmmo',
      'omoooooodo',
      'ommmmmmmmo',
      'omoooooodo',
      'ommmmmmmmo',
      'odoooooodo',
      'oooooooooo',
    ],
  },
  coolant_crack: {
    id: 'coolant_crack',
    w: 11,
    h: 9,
    rows: [
      '...oo......',
      '..oaoo.....',
      '...oao.....',
      '....oaobbb.',
      '....oobbbb.',
      '...oo.obbb.',
      '..oa...bb..',
      '..o........',
      '...........',
    ],
  },
  scorch_smudge: {
    id: 'scorch_smudge',
    w: 9,
    h: 7,
    rows: [
      '..ddo....',
      '.ddooood.',
      'doooodood',
      '.dooodod.',
      '..ddood..',
      '...d..d..',
      '.........',
    ],
  },
  wire_coil: {
    id: 'wire_coil',
    w: 10,
    h: 8,
    rows: [
      '.ooooooo..',
      'oammmmmao.',
      'oa.ooo.ao.',
      'oa.oao.ao.',
      'oa.ooo.ao.',
      'oa....oao.',
      'ooooooo...',
      '..........',
    ],
  },
  rivet_cluster: {
    id: 'rivet_cluster',
    w: 7,
    h: 6,
    rows: [
      'ol...lo',
      'od...do',
      '.......',
      '.......',
      'ol...lo',
      'od...do',
    ],
  },
  pipe_shadow: {
    id: 'pipe_shadow',
    w: 12,
    h: 4,
    rows: [
      'od........do',
      'oddddddddddo',
      'ommmmmmmmmmo',
      'od........do',
    ],
  },
  oil_puddle: {
    id: 'oil_puddle',
    w: 10,
    h: 7,
    rows: [
      '..bbbb....',
      '.bbbbbbb..',
      'bbbbdbbbb.',
      'bbbbbbbbbb',
      '.bbdbbbb..',
      '..bbb.....',
      '..........',
    ],
  },
  frost_patch: {
    id: 'frost_patch',
    w: 11,
    h: 8,
    rows: [
      '...a..a....',
      '..aaallaa..',
      '.allllala..',
      'aaalallaa..',
      '.aaalaal...',
      '..a...a.a..',
      '...........',
      '...........',
    ],
  },
  gold_fracture: {
    id: 'gold_fracture',
    w: 11,
    h: 6,
    rows: [
      'o..........',
      '.oa........',
      '..ooa..oa..',
      '....ooao.o.',
      '......o..oa',
      '..........o',
    ],
  },
  static_tear: {
    id: 'static_tear',
    w: 11,
    h: 5,
    accentOverride: '#7C6BD6',
    rows: [
      'aa.aa..a...',
      '.aoaaoaa.aa',
      '..a..aaa...',
      'a..aa..aa..',
      '...........',
    ],
  },
};

// Large flat non-blocking set pieces (24x16..42x24 art px) — strictly rectilinear/stepped, zero circles/X/hazard stripes
const LARGE_SET_PIECES: Record<LargeSetPieceId, PixelStamp> = {
  collapsed_beam: {
    id: 'collapsed_beam',
    w: 36,
    h: 16,
    rows: [
      '....................................',
      '.oooooooooo.........................',
      'olmmmmmmmmmooooooooooooooooooo......',
      'olammmmammmmoooooooooooooooooomoo...',
      'omdddddddddmolmmmmmmmmmmmmmmmoammo..',
      '.oooooooooomomddddddmdddddddddoamo..',
      '...........oommaammmmmmaammmmmoamo..',
      '............oomdddddmddddddddmooo...',
      '.............oooooooooooooooooo.....',
      '.....oooo.......oo........oo........',
      '....oddddo.....ommo......oddo.......',
      '.....oooo.......oo........oo........',
      '....................................',
      '....................................',
      '....................................',
      '....................................',
    ],
  },
  toppled_shelving: {
    id: 'toppled_shelving',
    w: 32,
    h: 22,
    rows: [
      '..oooooooooooooooooooooooooo....',
      '.olmmmmmmmmmmmmmmmmmmmmmmmmdo...',
      '.omdoooooooooooooooooooooommo...',
      '.omomddddddddomdddddddddomomo...',
      '.omommmmmmmmmommmmmmmmmmomomo...',
      '.omomddddddddomdddddddddomomo...',
      '.omommmmmmammmommmmammmmomomo...',
      '.omomddddddddomdddddddddomomo...',
      '.omdoooooooooooooooooooooommo...',
      '.omomddddddddomdddddddddomomo...',
      '.omommmmmmmmmommmmmmmmmmomomo...',
      '.omomdaammmmmommmmmmmamdomomo...',
      '.omomddddddddomdddddddddomomo...',
      '.omdoooooooooooooooooooooommo...',
      '.oddddddddddddddddddddddddddo...',
      '..oooooooooooooooooooooooooo....',
      '....oommo.............oommo.....',
      '....odddo......ooo....odddo.....',
      '.....ooo......omamo....ooo......',
      '...............ooo..............',
      '................................',
      '................................',
    ],
  },
  floor_drain: {
    id: 'floor_drain',
    w: 28,
    h: 18,
    rows: [
      '.oooooooooooooooooooooooooo.',
      'olllllllllllllllllllllllldo.',
      'omddddddddddddddddddddddmdo.',
      'omdooooooooooooooooooooomdo.',
      'omdomoomoomoomoomoomoomomdo.',
      'omdomoomoomoomoomoomoomomdo.',
      'omdomoomoomoomoomoomoomomdo.',
      'omdomoomoomoomoomoomoomomdo.',
      'omdomoomoomoomoomoomoomomdo.',
      'omdomoomoomoomoomoomoomomdo.',
      'omdomoomoomoomoomoomoomomdo.',
      'omdomoomoomoomoomoomoomomdo.',
      'omdooooooooooooooooooooomdo.',
      'omdammmmmmmmmmmmmmmmmmmamdo.',
      'odddddddddddddddddddddddddo.',
      '.ooooooooooooooooooooooooo..',
      '...bbb..........bbbb........',
      '....bb...........bb.........',
    ],
  },
  cable_bundle: {
    id: 'cable_bundle',
    w: 38,
    h: 16,
    rows: [
      '......................................',
      '........oooo............oooo..........',
      '..ooooooollmoooooooooooollmooooooo....',
      'oammmmmmmmmmmoaaaaaaaaaommmmmmmmmmaoo.',
      'ooooooooooooooooooooooooooooooooooooao',
      '.ommmmmmmmmmmmmooooooooommmmmmmmmmmaoo',
      'oaaaaaaaaaaaooollmoaaaaaoaaaaaaaaaaao.',
      'oooooooooooooolllmooooooooooooooooooo.',
      '........oooooooooo.....oooo...........',
      '.......odddddddddo....ommmmo..........',
      '........ooooooooo......oooo...........',
      '......................................',
      '......................................',
      '......................................',
      '......................................',
      '......................................',
    ],
  },
  coolant_spill: {
    id: 'coolant_spill',
    w: 32,
    h: 20,
    rows: [
      '..........oooooooo..............',
      '...oo....olmmmmmdo..............',
      '..oamo...odddddbbo...bbbb.......',
      '...oo.....ooolbbb...bbbbbbb.....',
      '............bbbbbbbbbbbbbbbb....',
      '......bbbbbbbbbbbbdbbbbbbbbbbb..',
      '....bbbbbbbbbbbbbddbbbbbbbbbbbb.',
      '...bbbbbbbbdbbbbbbbbbbbbbbbbbbb.',
      '..bbbbbbbbbbbbbbbbbbdbbbbbbbbb..',
      '..bbbbbbbdbbbbbbbbbbbbbbbbbbb...',
      '...bbbbbbbbbbbbbbbbbbbbbbbb.....',
      '....bbbbbbbbdbbbbbbbbbbbb.......',
      '.....bbbbbbbbbbbbbbbbbb.........',
      '.......bbbbbbbbbbbbb............',
      '.........bbbbbbbb....bbb........',
      '..........bbbbb......bb.........',
      '................................',
      '................................',
      '................................',
      '................................',
    ],
  },
  scorch_bloom: {
    id: 'scorch_bloom',
    w: 30,
    h: 20,
    rows: [
      '............dddd..............',
      '.........ddoooooood...........',
      '.......ddooooooooooddd........',
      '.....ddooooodddoooooooood.....',
      '....doooooodaaooooodoooood....',
      '...doooooodooooooooodoooood...',
      '..doooooddoooooddooooodddood..',
      '..dooooodaaooooodaaoooooodod..',
      '...dooooddoooooooooodddddod...',
      '....ddoooodddooooodddooood....',
      '.....ddoooooodddoooooooood....',
      '......ddoooooooooddoooood.....',
      '.......dddoodddooddddd........',
      '.........dd..dd..dd...........',
      '........o......o..............',
      '.......oa......oa.............',
      '........o.......o.............',
      '..............................',
      '..............................',
      '..............................',
    ],
  },
  shattered_plate: {
    id: 'shattered_plate',
    w: 28,
    h: 20,
    rows: [
      '.oooooooooooooooooooooooo...',
      'olllllllllllllllllmmmmmmdo..',
      'omdddddddddddddddmmmmmmdo...',
      'omdmmmmmmmmmmmoooddddddo....',
      'omdmmmmmmmmmmmo..oooooo.....',
      'omdmmmmmammmmmo...oo........',
      'omdmmmmmmmmmmmooo.oddo......',
      'omdmmmmmmmmmmmmmmo.oo.......',
      'omdmmmooooooommmmdo.........',
      'omdmmooooooooommmmdo........',
      'omdmmo.oooo..ommmmdo...ooo..',
      'omdmdo.oddo..ommmmdo..omamo.',
      'omdmdo..oo...omammdo...ooo..',
      'omdmdooooooooommmmdo........',
      'omdddddddddddddddddo........',
      '.oooooooooooooooooo.........',
      '........ooo.................',
      '.......odamo................',
      '........ooo.................',
      '............................',
    ],
  },
};

// Lair-weighted pools (frost_patch strictly Lair 2 only; static_tear Lair 3 only)
const LAIR_STAMP_POOLS: Record<1 | 2 | 3, readonly StampId[]> = {
  1: ['seam_plate', 'wire_coil', 'rivet_cluster', 'floor_grate', 'pipe_shadow', 'gold_fracture'],
  2: ['frost_patch', 'coolant_crack', 'oil_puddle', 'floor_grate', 'pipe_shadow'],
  3: ['gold_fracture', 'coolant_crack', 'scorch_smudge', 'static_tear', 'oil_puddle', 'seam_plate', 'floor_grate'],
};

const LAIR_LARGE_PIECE_POOLS: Record<1 | 2 | 3, readonly LargeSetPieceId[]> = {
  1: ['collapsed_beam', 'cable_bundle', 'toppled_shelving', 'floor_drain', 'scorch_bloom'],
  2: ['coolant_spill', 'floor_drain', 'shattered_plate', 'collapsed_beam', 'cable_bundle'],
  3: ['shattered_plate', 'scorch_bloom', 'cable_bundle', 'toppled_shelving', 'coolant_spill', 'floor_drain'],
};

const LAIR_EMITTER_POOLS: Record<1 | 2 | 3, readonly EmitterKind[]> = {
  1: ['steam_vent', 'spark_seam', 'status_led', 'dust_motes'],
  2: ['cryo_mist', 'status_led', 'dust_motes'],
  3: ['steam_vent', 'spark_seam', 'status_led', 'dust_motes'],
};

// 3x5 micro pixel font for tiny wall signage & arrival bay stencils (no blurry text)
const MICRO_FONT_3X5: Record<string, readonly string[]> = {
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
  D: ['110', '101', '101', '101', '110'],
  E: ['111', '100', '110', '100', '111'],
  I: ['111', '010', '010', '010', '111'],
  L: ['100', '100', '100', '100', '111'],
  N: ['101', '111', '111', '111', '101'],
  O: ['111', '101', '101', '101', '111'],
  R: ['110', '101', '110', '101', '101'],
  S: ['111', '100', '111', '001', '111'],
  T: ['111', '010', '010', '010', '010'],
  Y: ['101', '101', '010', '010', '010'],
  '-': ['000', '000', '111', '000', '000'],
  ' ': ['000', '000', '000', '000', '000'],
};

function drawMicroPixelText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color: string,
  alpha: number
): void {
  ctx.save();
  ctx.fillStyle = color;
  ctx.globalAlpha = alpha;
  let cx = Math.round(x);
  const cy = Math.round(y);
  for (let i = 0; i < text.length; i++) {
    const ch = text[i].toUpperCase();
    const glyph = MICRO_FONT_3X5[ch];
    if (glyph) {
      for (let gy = 0; gy < 5; gy++) {
        const row = glyph[gy];
        for (let gx = 0; gx < 3; gx++) {
          if (row[gx] === '1') {
            ctx.fillRect(cx + gx, cy + gy, 1, 1);
          }
        }
      }
    }
    cx += 4;
  }
  ctx.restore();
}

export interface BakedEmitter {
  kind: EmitterKind;
  /** World CSS px anchor inside outer 40–60 px border band (except dust_motes which span room). */
  x: number;
  y: number;
  /** Wall side for orientation ('top' | 'bottom' | 'left' | 'right'). */
  side: EmitterSide;
  phase: number;
  seed: number;
  ledCount: number;
  blinkHz: number;
}

export interface BackdropAnim {
  kind: 'blink' | 'fan' | 'ember';
  /** Coordinates in art pixels strictly >14 art px outside room bounds. */
  x: number;
  y: number;
  w: number;
  h: number;
  phase: number;
  color: string;
  span: number;
}

export interface WallLedAnim {
  /** Coordinates in art pixels inside wall band thickness. */
  x: number;
  y: number;
  color: string;
  dimColor: string;
  phase: number;
  blinkHz: number;
}

export interface RoomDressingState {
  seedKey: string;
  decalsPlaced: number;
  largeSetPiecesPlaced: number;
  lightPoolsPlaced: number;
  emitters: BakedEmitter[];
  backdropAnims: BackdropAnim[];
  wallLeds: WallLedAnim[];
  playX: number;
  playY: number;
  playW: number;
  playH: number;
  artPx: number;
}

// ==================== DEV-ONLY TOGGLES & CONTROLS ====================
let devDressingEnabled = true;
let devBackdropOverride = true;
let devWallDressingOverride = true;
let devFloorZonesOverride = true;
let devWornPathsOverride = true;
let devLargeSetPiecesOverride = true;
let devLightPoolsOverride = true;
let devArrivalBayOverride = true;

let devRerollCounter = 0;
let devKeysInitialized = false;
let devRevision = 0;
let devNotification: string | null = null;

function notifyDev(label: string, on: boolean): void {
  devNotification = `DEV: ${label} ${on ? 'ON' : 'OFF'}`;
}

export function getDressingDevRevision(): number {
  if (!import.meta.env.DEV) return 0;
  initDevDressingKeys();
  return devRevision;
}

export function consumeDressingDevNotification(): string | null {
  if (!import.meta.env.DEV) return null;
  initDevDressingKeys();
  const msg = devNotification;
  devNotification = null;
  return msg;
}

export function isRoomDressingEnabled(): boolean {
  if (!ROOM_DRESSING_CONFIG.enabled) return false;
  if (import.meta.env.DEV) {
    initDevDressingKeys();
    return devDressingEnabled;
  }
  return true;
}

export function isBackdropDressingEnabled(): boolean {
  return isRoomDressingEnabled() && ROOM_DRESSING_CONFIG.backdropEnabled && (!import.meta.env.DEV || devBackdropOverride);
}

export function isWallDressingEnabled(): boolean {
  return isRoomDressingEnabled() && ROOM_DRESSING_CONFIG.wallDressingEnabled && (!import.meta.env.DEV || devWallDressingOverride);
}

export function isFloorZonesEnabled(): boolean {
  return isRoomDressingEnabled() && ROOM_DRESSING_CONFIG.floorZonesEnabled && (!import.meta.env.DEV || devFloorZonesOverride);
}

export function isWornPathsEnabled(): boolean {
  return isRoomDressingEnabled() && ROOM_DRESSING_CONFIG.wornPathsEnabled && (!import.meta.env.DEV || devWornPathsOverride);
}

export function isLargeSetPiecesEnabled(): boolean {
  return (
    isRoomDressingEnabled() &&
    ROOM_DRESSING_CONFIG.largeSetPiecesMax > 0 &&
    (!import.meta.env.DEV || devLargeSetPiecesOverride)
  );
}

export function isLightPoolsEnabled(): boolean {
  return (
    isRoomDressingEnabled() &&
    ROOM_DRESSING_CONFIG.lightPoolsMax > 0 &&
    (!import.meta.env.DEV || devLightPoolsOverride)
  );
}

export function isCornerDarkenEnabled(): boolean {
  return isRoomDressingEnabled() && ROOM_DRESSING_CONFIG.cornerDarken && (!import.meta.env.DEV || devLightPoolsOverride);
}

export function isArrivalBayEnabled(): boolean {
  return isRoomDressingEnabled() && ROOM_DRESSING_CONFIG.arrivalBayEnabled && (!import.meta.env.DEV || devArrivalBayOverride);
}

function initDevDressingKeys(): void {
  if (!import.meta.env.DEV || devKeysInitialized || typeof window === 'undefined') return;
  devKeysInitialized = true;
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    if (e.key === 'F7') {
      e.preventDefault();
      devDressingEnabled = !devDressingEnabled;
      devRevision += 1;
      notifyDev('DRESSING', devDressingEnabled);
    } else if (e.key === 'F8') {
      e.preventDefault();
      devRerollCounter += 1;
      devRevision += 1;
      devNotification = 'DEV: DRESSING REROLLED';
    } else if (e.shiftKey && e.code === 'Digit1') {
      e.preventDefault();
      devBackdropOverride = !devBackdropOverride;
      devRevision += 1;
      notifyDev('BACKDROP', devBackdropOverride);
    } else if (e.shiftKey && e.code === 'Digit2') {
      e.preventDefault();
      devWallDressingOverride = !devWallDressingOverride;
      devRevision += 1;
      notifyDev('WALL BANDS', devWallDressingOverride);
    } else if (e.shiftKey && e.code === 'Digit3') {
      e.preventDefault();
      devFloorZonesOverride = !devFloorZonesOverride;
      devRevision += 1;
      notifyDev('FLOOR ZONES', devFloorZonesOverride);
    } else if (e.shiftKey && e.code === 'Digit4') {
      e.preventDefault();
      devWornPathsOverride = !devWornPathsOverride;
      devRevision += 1;
      notifyDev('WORN PATHS', devWornPathsOverride);
    } else if (e.shiftKey && e.code === 'Digit5') {
      e.preventDefault();
      devLargeSetPiecesOverride = !devLargeSetPiecesOverride;
      devRevision += 1;
      notifyDev('SET PIECES', devLargeSetPiecesOverride);
    } else if (e.shiftKey && e.code === 'Digit6') {
      e.preventDefault();
      devLightPoolsOverride = !devLightPoolsOverride;
      devRevision += 1;
      notifyDev('LIGHT POOLS', devLightPoolsOverride);
    } else if (e.shiftKey && e.code === 'Digit7') {
      e.preventDefault();
      devArrivalBayOverride = !devArrivalBayOverride;
      devRevision += 1;
      notifyDev('ARRIVAL BAY', devArrivalBayOverride);
    } else if (e.shiftKey && e.code === 'Digit8') {
      e.preventDefault();
      devDressingEnabled = true;
      devBackdropOverride = true;
      devWallDressingOverride = true;
      devFloorZonesOverride = true;
      devWornPathsOverride = true;
      devLargeSetPiecesOverride = true;
      devLightPoolsOverride = true;
      devArrivalBayOverride = true;
      devRevision += 1;
      devNotification = 'DEV: ALL LAYERS RESET ON';
    }
  });
}

// ==================== ISOLATED DRESSING PRNG ====================
function hashDressingSeed(seed: number, lairIndex: number, roomId: number, reroll: number, tag = 'dressing'): number {
  const str = `${seed >>> 0}|${lairIndex}|${roomId}|dressing|${tag}|${reroll}`;
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

class DressingRng {
  private s: number;
  constructor(seed: number) {
    this.s = seed >>> 0 || 1;
  }
  next(): number {
    this.s = (this.s + 0x6d2b79f5) >>> 0;
    let t = this.s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  int(max: number): number {
    return max <= 1 ? 0 : Math.floor(this.next() * max);
  }
  pick<T>(items: readonly T[]): T {
    return items[this.int(items.length)];
  }
}

function getLairAccentColor(lairIndex: 1 | 2 | 3, stamp?: PixelStamp): string {
  if (stamp?.accentOverride) return stamp.accentOverride;
  if (lairIndex === 1) return '#A88240'; // warm copper-brass
  if (lairIndex === 2) return '#85B4C7'; // cool cryo ice-blue
  return '#C9A24A'; // aged gold solder
}

function getLairLightColor(lairIndex: 1 | 2 | 3): string {
  if (lairIndex === 1) return '#E8BE63'; // warm amber
  if (lairIndex === 2) return '#9FD8E8'; // cool ice-blue
  return '#7C6BD6'; // muted violet static
}

function drawStamp(
  ctx: CanvasRenderingContext2D,
  stamp: PixelStamp,
  x: number,
  y: number,
  flipX: boolean,
  flipY: boolean,
  lairIndex: 1 | 2 | 3,
  pal: DressingPaletteInput,
  alpha: number
): void {
  const accent = getLairAccentColor(lairIndex, stamp);
  const bColor = lairIndex === 2 ? '#234B64' : '#162A42';
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.globalAlpha = alpha;

  for (let sy = 0; sy < stamp.h; sy++) {
    const row = stamp.rows[sy];
    const dy = flipY ? stamp.h - 1 - sy : sy;
    for (let sx = 0; sx < stamp.w; sx++) {
      const ch = row[sx];
      if (ch === '.') continue;
      const dx = flipX ? stamp.w - 1 - sx : sx;

      let color: string;
      switch (ch) {
        case 'o':
          color = pal.outline;
          break;
        case 'd':
          color = pal.floorDark;
          break;
        case 'm':
          color = pal.floorMid;
          break;
        case 'l':
          color = pal.floorLit;
          break;
        case 'a':
          color = accent;
          break;
        case 'b':
          color = bColor; // flat dark-blue coolant/oil puddle
          break;
        default:
          continue;
      }

      ctx.fillStyle = color;
      ctx.fillRect(x + dx, y + dy, 1, 1);
    }
  }

  ctx.restore();
}

export interface ArtRect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export interface RoomExclusionZones {
  centerX: number;
  centerY: number;
  centerBufArt: number;
  doorBufArt: number;
  propBufArt: number;
  doorExclusions: ArtRect[];
  propExclusions: Array<{ cx: number; cy: number; r: number }>;
  obsExclusions: ArtRect[];
}

export function rectsOverlap(a: ArtRect, b: ArtRect, pad = 0): boolean {
  return !(
    a.x1 + pad <= b.x0 ||
    a.x0 - pad >= b.x1 ||
    a.y1 + pad <= b.y0 ||
    a.y0 - pad >= b.y1
  );
}

export function rectIntersectsCircle(r: ArtRect, cx: number, cy: number, radius: number): boolean {
  const nx = Math.max(r.x0, Math.min(cx, r.x1));
  const ny = Math.max(r.y0, Math.min(cy, r.y1));
  const dx = cx - nx;
  const dy = cy - ny;
  return dx * dx + dy * dy < radius * radius;
}

/**
 * Computes read-only room exclusion zones in art pixels from existing room data
 * and exported SECTOR_OBS_* constants. Shared by roomDressing and breakableProps.
 */
export function buildRoomExclusionZones(
  arena: DressingArenaRect,
  artPx: number,
  ctxData: Pick<RoomDressingContext, 'doors' | 'props' | 'obstacles'>
): RoomExclusionZones {
  const centerX = (arena.x + arena.w * 0.5) / artPx;
  const centerY = (arena.y + arena.h * 0.5) / artPx;
  const centerBufArt = SECTOR_OBS_CENTER_BUFFER / artPx;
  const doorBufArt = SECTOR_OBS_DOOR_BUFFER / artPx;
  const propBufArt = SECTOR_OBS_PROP_BUFFER / artPx;

  const doorExclusions: ArtRect[] = [];
  for (const dir of ['north', 'south', 'east', 'west'] as Direction[]) {
    if (ctxData.doors[dir] === undefined) continue;
    const dr = getDoorRect(arena, dir, SECTOR_DOOR_WIDTH, SECTOR_DOOR_DEPTH);
    doorExclusions.push({
      x0: (dr.x - SECTOR_OBS_DOOR_BUFFER) / artPx,
      y0: (dr.y - SECTOR_OBS_DOOR_BUFFER) / artPx,
      x1: (dr.x + dr.w + SECTOR_OBS_DOOR_BUFFER) / artPx,
      y1: (dr.y + dr.h + SECTOR_OBS_DOOR_BUFFER) / artPx,
    });
  }

  const propExclusions = ctxData.props.map((p) => {
    const pos = getPropWorldPos(arena, p as SectorProp);
    const padBoost =
      p.kind === 'boss_pedestal' || p.kind === 'extraction_beacon' || p.kind === 'blue_beacon' || p.kind === 'red_beacon'
        ? 24
        : 0;
    return {
      cx: pos.x / artPx,
      cy: pos.y / artPx,
      r: Math.max(propBufArt, (p.radius + padBoost) / artPx),
    };
  });

  const obsExclusions: ArtRect[] = ctxData.obstacles.map((obs) => {
    const pos = getObstacleWorldPos(arena, obs as SectorObstacle);
    const hw = obs.shape === 'circle' ? (obs.radius ?? 20) : (obs.w ?? 44) * 0.5;
    const hh = obs.shape === 'circle' ? (obs.radius ?? 20) : (obs.h ?? 44) * 0.5;
    const pad = 6;
    return {
      x0: (pos.x - hw) / artPx - pad,
      y0: (pos.y - hh) / artPx - pad,
      x1: (pos.x + hw) / artPx + pad,
      y1: (pos.y + hh) / artPx + pad,
    };
  });

  return {
    centerX,
    centerY,
    centerBufArt,
    doorBufArt,
    propBufArt,
    doorExclusions,
    propExclusions,
    obsExclusions,
  };
}

function getMiddle40Rect(playX: number, playY: number, playW: number, playH: number): ArtRect {
  return {
    x0: playX + playW * 0.3,
    y0: playY + playH * 0.3,
    x1: playX + playW * 0.7,
    y1: playY + playH * 0.7,
  };
}

// ==================== 1) BACKDROP DRESSING (SPACE BEYOND WALLS) ====================
export function bakeBackdropDressing(
  ctx: CanvasRenderingContext2D,
  artW: number,
  artH: number,
  playX: number,
  playY: number,
  playX2: number,
  playY2: number,
  wallL: number,
  wallR: number,
  wallT: number,
  wallB: number,
  pal: DressingPaletteInput,
  ctxData: RoomDressingContext
): BackdropAnim[] {
  if (!isBackdropDressingEnabled()) return [];

  const reroll = import.meta.env.DEV ? devRerollCounter : 0;
  const rng = new DressingRng(
    hashDressingSeed(ctxData.seed, ctxData.lairIndex, ctxData.roomId, reroll, 'backdrop')
  );
  const lair = ctxData.lairIndex;
  const accent = getLairAccentColor(lair);
  const lightColor = getLairLightColor(lair);

  const outerX0 = playX - wallL - 2;
  const outerY0 = playY - wallT - 2;
  const outerX1 = playX2 + wallR + 2;
  const outerY1 = playY2 + wallB + 2;

  const isInsideRoom = (x: number, y: number, w = 1, h = 1) =>
    x + w > outerX0 && x < outerX1 && y + h > outerY0 && y < outerY1;

  ctx.save();
  ctx.imageSmoothingEnabled = false;

  // Deep recess dark structural ribs (darker than room floor so arena stays bright hero)
  const ribStep = 48;
  for (let gx = (rng.int(16)) + 10; gx < artW; gx += ribStep) {
    if (gx + 4 > outerX0 && gx < outerX1) continue;
    ctx.fillStyle = '#0D1322';
    ctx.globalAlpha = 0.85;
    ctx.fillRect(gx, 0, 5, artH);
    ctx.fillStyle = pal.floorDark;
    ctx.globalAlpha = 0.28;
    ctx.fillRect(gx + 1, 0, 1, artH);
    // Cross rivet brackets
    for (let ry = 18; ry < artH; ry += 42) {
      ctx.fillStyle = pal.trimDark;
      ctx.globalAlpha = 0.24;
      ctx.fillRect(gx + 1, ry, 3, 2);
    }
  }

  for (let gy = 14 + rng.int(18); gy < artH; gy += 56) {
    ctx.fillStyle = '#0D1322';
    ctx.globalAlpha = 0.72;
    ctx.fillRect(0, gy, artW, 4);
    ctx.fillStyle = pal.floorMid;
    ctx.globalAlpha = 0.16;
    ctx.fillRect(0, gy + 1, artW, 1);
  }

  // Arcs of the Seven Dampening Rings (pixelated stepped structural chords far in the background)
  const ringCx = Math.round(artW * (0.25 + rng.next() * 0.5));
  const ringCy = Math.round(artH * (0.2 + rng.next() * 0.6));
  const baseRadius = Math.round(Math.max(artW, artH) * 0.42);
  for (let rIdx = 0; rIdx < 3; rIdx++) {
    const rad = baseRadius + rIdx * 34;
    const thick = rIdx === 1 ? 3 : 2;
    const steps = Math.max(90, Math.round(rad * 1.4));
    for (let s = 0; s < steps; s++) {
      const ang = (s / steps) * Math.PI * 2;
      const px = Math.round(ringCx + Math.cos(ang) * rad);
      const py = Math.round(ringCy + Math.sin(ang) * rad);
      if (px < 0 || py < 0 || px >= artW || py >= artH) continue;
      if (isInsideRoom(px - 2, py - 2, thick + 4, thick + 4)) continue;
      ctx.fillStyle = rIdx === 1 ? pal.floorMid : '#101829';
      ctx.globalAlpha = rIdx === 1 ? 0.2 : 0.34;
      ctx.fillRect(px, py, thick, thick);
      if (s % 16 === 0) {
        ctx.fillStyle = accent;
        ctx.globalAlpha = 0.14;
        ctx.fillRect(px, py, 1, 1);
      }
    }
  }

  // Big pipe bundles & distant machinery blocks strictly in outer margins
  const marginRects: ArtRect[] = [];
  if (outerX0 > 24) marginRects.push({ x0: 4, y0: 10, x1: outerX0 - 8, y1: artH - 10 });
  if (artW - outerX1 > 24) marginRects.push({ x0: outerX1 + 8, y0: 10, x1: artW - 4, y1: artH - 10 });
  if (outerY0 > 20) marginRects.push({ x0: 10, y0: 4, x1: artW - 10, y1: outerY0 - 6 });
  if (artH - outerY1 > 20) marginRects.push({ x0: 10, y0: outerY1 + 6, x1: artW - 10, y1: artH - 4 });

  const anims: BackdropAnim[] = [];

  for (const mr of marginRects) {
    const mw = mr.x1 - mr.x0;
    const mh = mr.y1 - mr.y0;
    if (mw < 16 || mh < 16) continue;

    // 1) Vertical or horizontal heavy pipe bundle
    if (mw >= 24 && mh >= 36) {
      const bx = mr.x0 + 6 + rng.int(Math.max(1, mw - 20));
      for (let p = 0; p < 2; p++) {
        const px = bx + p * 4;
        ctx.fillStyle = '#0B1020';
        ctx.globalAlpha = 0.85;
        ctx.fillRect(px - 1, mr.y0, 4, mh);
        ctx.fillStyle = lair === 1 ? '#544022' : lair === 2 ? '#234254' : '#312A4E';
        ctx.globalAlpha = 0.45;
        ctx.fillRect(px, mr.y0, 2, mh);
        for (let jy = mr.y0 + 14; jy < mr.y1 - 8; jy += 28) {
          ctx.fillStyle = pal.trimDark;
          ctx.globalAlpha = 0.45;
          ctx.fillRect(px - 1, jy, 4, 2);
        }
      }
    }

    // 2) Distant machinery silhouettes + lair flavor
    const blockCount = 1 + rng.int(3);
    for (let b = 0; b < blockCount; b++) {
      const bw = Math.min(mw - 6, 14 + rng.int(18));
      const bh = Math.min(mh - 6, 14 + rng.int(22));
      const bx = mr.x0 + 3 + rng.int(Math.max(1, mw - bw - 6));
      const by = mr.y0 + 3 + rng.int(Math.max(1, mh - bh - 6));

      ctx.fillStyle = '#0B1020';
      ctx.globalAlpha = 0.85;
      ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
      ctx.fillStyle = '#111828';
      ctx.globalAlpha = 0.9;
      ctx.fillRect(bx, by, bw, bh);

      if (lair === 1) {
        // Relay Wing: copper relay coils & tiny amber pilot speck
        ctx.fillStyle = '#6E5225';
        ctx.globalAlpha = 0.38;
        ctx.fillRect(bx + 2, by + 3, Math.max(2, bw - 4), 2);
        if (bh > 12) ctx.fillRect(bx + 2, by + 7, Math.max(2, bw - 4), 2);
      } else if (lair === 2) {
        // Cryo Spire: frost-rimed girder bevels & glassy blue facets
        ctx.fillStyle = '#4A7C92';
        ctx.globalAlpha = 0.28;
        ctx.fillRect(bx + 1, by + 1, bw - 2, 2);
        ctx.fillStyle = '#29495C';
        ctx.globalAlpha = 0.35;
        ctx.fillRect(bx + 3, by + 5, Math.max(3, bw - 8), Math.max(3, bh - 8));
      } else {
        // Core Sanctum: floating wreckage beam + faint violet code-tear dash
        ctx.fillStyle = '#7C6BD6';
        ctx.globalAlpha = 0.24;
        ctx.fillRect(bx + 1, by + Math.floor(bh * 0.5), Math.max(3, bw - 3), 1);
        ctx.fillRect(bx + 4, by + Math.floor(bh * 0.5) + 2, Math.max(2, bw - 7), 1);
      }

      // Static tiny distant light pixel
      if (rng.next() < 0.7) {
        ctx.fillStyle = lightColor;
        ctx.globalAlpha = 0.48;
        ctx.fillRect(bx + 3, by + 3, 1, 1);
      }

      // Capture up to 3 tiny animated backdrop details (strictly away from room edge)
      if (anims.length < 3) {
        const ax = bx + Math.floor(bw * 0.5);
        const ay = by + Math.floor(bh * 0.5);
        if (
          ax < outerX0 - 14 ||
          ax > outerX1 + 14 ||
          ay < outerY0 - 14 ||
          ay > outerY1 + 14
        ) {
          const kind: BackdropAnim['kind'] =
            anims.length === 0 ? 'fan' : anims.length === 1 ? 'blink' : 'ember';
          anims.push({
            kind,
            x: ax,
            y: ay,
            w: 6,
            h: 6,
            phase: rng.next() * 10,
            color: lightColor,
            span: 14,
          });
        }
      }
    }
  }

  ctx.restore();
  return anims;
}

export function renderBackdropAnims(
  ctx: CanvasRenderingContext2D,
  state: RoomDressingState | null,
  worldTime: number,
  reducedMotion: boolean
): void {
  if (!state || !isBackdropDressingEnabled() || state.backdropAnims.length === 0) return;

  const px = state.artPx;
  const frame = reducedMotion ? 0 : Math.floor(worldTime * BACKDROP_ANIM_FPS);

  ctx.save();
  ctx.imageSmoothingEnabled = false;

  for (const a of state.backdropAnims) {
    if (a.kind === 'fan') {
      // Slow-turning 6x6 art px exhaust fan silhouette inside distant vent frame
      const x = a.x * px;
      const y = a.y * px;
      ctx.fillStyle = '#0B1020';
      ctx.globalAlpha = 0.78;
      ctx.fillRect(x - 3 * px, y - 3 * px, 6 * px, 6 * px);
      ctx.fillStyle = '#243248';
      ctx.globalAlpha = 0.65;
      if (frame % 2 === 0) {
        // Plus blades
        ctx.fillRect(x - 2 * px, y, 5 * px, px);
        ctx.fillRect(x, y - 2 * px, px, 5 * px);
      } else {
        // Diagonal pixel step blades
        ctx.fillRect(x - 2 * px, y - 2 * px, px, px);
        ctx.fillRect(x + 2 * px, y - 2 * px, px, px);
        ctx.fillRect(x, y, px, px);
        ctx.fillRect(x - 2 * px, y + 2 * px, px, px);
        ctx.fillRect(x + 2 * px, y + 2 * px, px, px);
      }
    } else if (a.kind === 'blink') {
      const on = reducedMotion ? true : ((frame + Math.floor(a.phase)) % 4) === 0;
      ctx.fillStyle = a.color;
      ctx.globalAlpha = on ? 0.55 : 0.16;
      ctx.fillRect(a.x * px, a.y * px, px * 2, px);
    } else {
      // Faint drifting distant ember / cryo speck / code mote
      const step = reducedMotion ? 0 : (frame + Math.floor(a.phase * 2)) % a.span;
      ctx.fillStyle = a.color;
      ctx.globalAlpha = 0.35;
      ctx.fillRect(a.x * px, (a.y - step) * px, px, px);
    }
  }

  ctx.restore();
}

// ==================== 2) WALL-BAND DRESSING ====================
export function bakeWallBandDressing(
  tctx: CanvasRenderingContext2D,
  bctx: CanvasRenderingContext2D,
  lctx: CanvasRenderingContext2D,
  rctx: CanvasRenderingContext2D,
  arena: DressingArenaRect,
  artPx: number,
  playX: number,
  playY: number,
  playX2: number,
  playY2: number,
  playW: number,
  playH: number,
  wallL: number,
  wallR: number,
  wallT: number,
  wallB: number,
  pal: DressingPaletteInput,
  ctxData: RoomDressingContext
): WallLedAnim[] {
  if (!isWallDressingEnabled()) return [];

  const reroll = import.meta.env.DEV ? devRerollCounter : 0;
  const rng = new DressingRng(
    hashDressingSeed(ctxData.seed, ctxData.lairIndex, ctxData.roomId, reroll, 'walls')
  );
  const lair = ctxData.lairIndex;
  const accent = getLairAccentColor(lair);
  const lightColor = getLairLightColor(lair);

  // Build doorway guard spans in art px (doors remain completely untouched & crisp)
  const doorSpans: Record<Direction, Array<[number, number]>> = {
    north: [],
    south: [],
    east: [],
    west: [],
  };
  for (const dir of ['north', 'south', 'east', 'west'] as Direction[]) {
    if (ctxData.doors[dir] === undefined) continue;
    const dr = getDoorRect(arena, dir, SECTOR_DOOR_WIDTH, SECTOR_DOOR_DEPTH);
    if (dir === 'north' || dir === 'south') {
      doorSpans[dir].push([dr.x / artPx - 8, (dr.x + dr.w) / artPx + 8]);
    } else {
      doorSpans[dir].push([dr.y / artPx - 8, (dr.y + dr.h) / artPx + 8]);
    }
  }

  const hitsDoorSpan = (dir: Direction, a: number, b: number) =>
    doorSpans[dir].some(([s0, s1]) => !(b <= s0 || a >= s1));

  const leds: WallLedAnim[] = [];
  const signLabels =
    lair === 1
      ? ['7-D', 'RELAY', 'BAY-1', 'TETHR']
      : lair === 2
      ? ['CRYO', '7-D', 'VENT', 'COL-2']
      : ['CORE', '7-D', 'TEAR', 'SEC-9'];

  const drawHorizontalDetails = (
    ctx: CanvasRenderingContext2D,
    dir: 'north' | 'south',
    y: number,
    h: number
  ) => {
    if (h < 6) return;
    const step = 36;
    const labelCenter = playX + playW * 0.5;
    for (let sx = playX + 10; sx + 26 <= playX2 - 10; sx += step) {
      if (hitsDoorSpan(dir, sx - 2, sx + 28)) continue;
      if (dir === 'north' && Math.abs(sx + 13 - labelCenter) < 46) continue;

      const roll = rng.next();
      const basePy = dir === 'north' ? y + h - Math.min(h - 2, 7) - 1 : y + 2;

      if (roll < 0.28) {
        // Pipe run + collar junction
        ctx.fillStyle = pal.outline;
        ctx.fillRect(sx, basePy + 1, 26, 3);
        ctx.fillStyle = lair === 1 ? '#8C6830' : lair === 2 ? '#4D7E96' : pal.floorLit;
        ctx.globalAlpha = 0.58;
        ctx.fillRect(sx, basePy + 2, 26, 1);
        ctx.fillStyle = pal.trimDark;
        ctx.fillRect(sx + 6, basePy + 1, 2, 3);
        ctx.fillRect(sx + 18, basePy + 1, 2, 3);
        ctx.globalAlpha = 1;
      } else if (roll < 0.52) {
        // Cable tray with tiny sagging loops
        ctx.fillStyle = pal.outline;
        ctx.fillRect(sx + 2, basePy + 1, 22, 2);
        ctx.fillStyle = accent;
        ctx.globalAlpha = 0.44;
        ctx.fillRect(sx + 3, basePy + 1, 20, 1);
        // Hanging loop inside wall thickness
        if (h >= 8) {
          ctx.fillRect(sx + 7, basePy + 3, 1, 1);
          ctx.fillRect(sx + 8, basePy + 4, 4, 1);
          ctx.fillRect(sx + 12, basePy + 3, 1, 1);
        }
        ctx.globalAlpha = 1;
      } else if (roll < 0.74) {
        // Rack front with horizontal bays & occasional slow blinking LED
        ctx.fillStyle = pal.outline;
        ctx.fillRect(sx + 3, basePy, 20, Math.min(6, h - 3));
        ctx.fillStyle = pal.floorMid;
        ctx.globalAlpha = 0.55;
        ctx.fillRect(sx + 4, basePy + 1, 18, 1);
        ctx.fillRect(sx + 4, basePy + 3, 18, 1);
        ctx.globalAlpha = 1;
        if (leds.length < 4 && rng.next() < 0.55) {
          leds.push({
            x: sx + 6,
            y: basePy + 2,
            color: lightColor,
            dimColor: pal.trimDark,
            phase: rng.next() * 6,
            blinkHz: 0.65 + rng.next() * 0.6, // strictly < 1.5 Hz
          });
        }
      } else if (h >= 9) {
        // Small sector signage plate with 3x5 micro bitmap label
        const label = rng.pick(signLabels);
        const plateW = Math.min(24, label.length * 4 + 3);
        ctx.fillStyle = pal.outline;
        ctx.fillRect(sx + 2, basePy, plateW, 7);
        ctx.fillStyle = pal.floorDark;
        ctx.fillRect(sx + 3, basePy + 1, plateW - 2, 5);
        drawMicroPixelText(ctx, label, sx + 4, basePy + 1, accent, 0.75);
      }

      // Lair-specific wall-band weathering
      if (lair === 2 && h >= 8 && rng.next() < 0.35) {
        ctx.fillStyle = '#9FD8E8';
        ctx.globalAlpha = 0.25;
        ctx.fillRect(sx + 4, dir === 'north' ? y + h - 2 : y + 1, 8, 1);
        ctx.globalAlpha = 1;
      } else if (lair === 3 && rng.next() < 0.35) {
        ctx.fillStyle = rng.next() < 0.5 ? '#162A42' : '#7C6BD6';
        ctx.globalAlpha = 0.45;
        ctx.fillRect(sx + 10, basePy + 2, 5, 2);
        ctx.globalAlpha = 1;
      }
    }
  };

  const drawVerticalDetails = (
    ctx: CanvasRenderingContext2D,
    side: 'west' | 'east',
    x: number,
    w: number
  ) => {
    if (w < 6) return;
    const step = 38;
    for (let sy = playY + 12; sy + 26 <= playY2 - 12; sy += step) {
      if (hitsDoorSpan(side, sy - 2, sy + 28)) continue;
      const roll = rng.next();
      const basePx = side === 'west' ? x + w - Math.min(w - 2, 7) - 1 : x + 2;

      if (roll < 0.35) {
        // Vertical pipe bundle + clamp collar
        ctx.fillStyle = pal.outline;
        ctx.fillRect(basePx + 1, sy, 3, 26);
        ctx.fillStyle = lair === 1 ? '#8C6830' : lair === 2 ? '#4D7E96' : pal.floorLit;
        ctx.globalAlpha = 0.58;
        ctx.fillRect(basePx + 2, sy, 1, 26);
        ctx.fillStyle = pal.trimDark;
        ctx.fillRect(basePx + 1, sy + 7, 3, 2);
        ctx.fillRect(basePx + 1, sy + 17, 3, 2);
        ctx.globalAlpha = 1;
      } else if (roll < 0.68) {
        // Side louvered vent grille
        const gw = Math.min(6, w - 3);
        ctx.fillStyle = pal.outline;
        ctx.fillRect(basePx, sy + 3, gw, 20);
        ctx.fillStyle = pal.floorLit;
        ctx.globalAlpha = 0.38;
        for (let gy = sy + 5; gy < sy + 21; gy += 3) {
          ctx.fillRect(basePx + 1, gy, Math.max(1, gw - 2), 1);
        }
        ctx.globalAlpha = 1;
      } else {
        // Wall relay cabinet with tiny status light
        const gw = Math.min(6, w - 3);
        ctx.fillStyle = pal.outline;
        ctx.fillRect(basePx, sy + 4, gw, 18);
        ctx.fillStyle = pal.floorMid;
        ctx.globalAlpha = 0.5;
        ctx.fillRect(basePx + 1, sy + 5, Math.max(1, gw - 2), 16);
        ctx.globalAlpha = 1;
        if (leds.length < 4 && rng.next() < 0.55) {
          leds.push({
            x: basePx + 2,
            y: sy + 8,
            color: lightColor,
            dimColor: pal.trimDark,
            phase: rng.next() * 6,
            blinkHz: 0.7 + rng.next() * 0.55,
          });
        }
      }

      if (lair === 3 && rng.next() < 0.32) {
        ctx.fillStyle = '#7C6BD6';
        ctx.globalAlpha = 0.42;
        ctx.fillRect(basePx + 1, sy + 12, 2, 4);
        ctx.globalAlpha = 1;
      }
    }
  };

  drawHorizontalDetails(tctx, 'north', playY - wallT, wallT);
  drawHorizontalDetails(bctx, 'south', playY2, wallB);
  drawVerticalDetails(lctx, 'west', playX - wallL, wallL);
  drawVerticalDetails(rctx, 'east', playX2, wallR);

  return leds;
}

// ==================== 3) FLOOR ZONES & WORN PATHS ====================
export function bakeFloorZonesAndWalkways(
  fctx: CanvasRenderingContext2D,
  arena: DressingArenaRect,
  artPx: number,
  playX: number,
  playY: number,
  playW: number,
  playH: number,
  tileOriginX: number,
  tileOriginY: number,
  tilesX: number,
  tilesY: number,
  tileSize: number,
  pal: DressingPaletteInput,
  ctxData: RoomDressingContext
): void {
  const zonesOn = isFloorZonesEnabled();
  const pathsOn = isWornPathsEnabled();
  if (!zonesOn && !pathsOn) return;

  const reroll = import.meta.env.DEV ? devRerollCounter : 0;
  const rng = new DressingRng(
    hashDressingSeed(ctxData.seed, ctxData.lairIndex, ctxData.roomId, reroll, 'zones')
  );
  const middle40 = getMiddle40Rect(playX, playY, playW, playH);

  fctx.save();
  fctx.beginPath();
  fctx.rect(playX, playY, playW, playH);
  fctx.clip();

  // --- Irregular Rectilinear Floor Zones (2–3 zones per room, ultra-subtle in middle 40%) ---
  if (zonesOn) {
    const zoneCount = ctxData.roomRole === 'boss' ? 2 : 2 + rng.int(2); // 2..3
    for (let z = 0; z < zoneCount; z++) {
      const style = z % 3; // 0 = recessed bay, 1 = large 2x2 plates, 2 = flush grate decking
      const subRects: ArtRect[] = [];
      const anchorTx = 1 + rng.int(Math.max(2, tilesX - 5));
      const anchorTy = 1 + rng.int(Math.max(2, tilesY - 5));

      // 2 overlapping rectilinear lobes form an irregular L/stepped silhouette
      const lobeCount = 2;
      for (let l = 0; l < lobeCount; l++) {
        const wTiles = 3 + rng.int(Math.max(2, Math.floor(tilesX * 0.28)));
        const hTiles = 2 + rng.int(Math.max(2, Math.floor(tilesY * 0.28)));
        const ox = l === 0 ? 0 : rng.int(3) - 1;
        const oy = l === 0 ? 0 : rng.int(3) - 1;
        const rx0 = Math.max(playX, tileOriginX + (anchorTx + ox) * tileSize);
        const ry0 = Math.max(playY, tileOriginY + (anchorTy + oy) * tileSize);
        const rx1 = Math.min(playX + playW, rx0 + wTiles * tileSize);
        const ry1 = Math.min(playY + playH, ry0 + hTiles * tileSize);
        if (rx1 - rx0 >= tileSize * 2 && ry1 - ry0 >= tileSize * 2) {
          subRects.push({ x0: rx0, y0: ry0, x1: rx1, y1: ry1 });
        }
      }

      for (const r of subRects) {
        const rw = r.x1 - r.x0;
        const rh = r.y1 - r.y0;
        const touchesCenter = rectsOverlap(r, middle40, 0);
        const fade = touchesCenter ? 0.45 : 1;

        if (style === 0) {
          // Slightly darker recessed floor bay with 1px top/left bevel lip
          fctx.fillStyle = pal.outline;
          fctx.globalAlpha = 0.08 * fade;
          fctx.fillRect(r.x0, r.y0, rw, rh);
          fctx.globalAlpha = 0.22 * fade;
          fctx.fillRect(r.x0, r.y0, rw, 1);
          fctx.fillRect(r.x0, r.y0, 1, rh);
        } else if (style === 1) {
          // Large 32x32 decking plates (merged double tiles + faint lit edge)
          fctx.fillStyle = pal.floorLit;
          fctx.globalAlpha = 0.055 * fade;
          fctx.fillRect(r.x0, r.y0, rw, rh);
          fctx.fillStyle = pal.outline;
          fctx.globalAlpha = 0.16 * fade;
          for (let px = r.x0; px < r.x1; px += tileSize * 2) {
            fctx.fillRect(px, r.y0, 1, rh);
          }
          for (let py = r.y0; py < r.y1; py += tileSize * 2) {
            fctx.fillRect(r.x0, py, rw, 1);
          }
        } else {
          // Low-contrast flush industrial grate decking (avoid strong grates in middle 40%)
          if (!touchesCenter) {
            fctx.fillStyle = pal.outline;
            fctx.globalAlpha = 0.12;
            for (let gy = r.y0 + 2; gy < r.y1; gy += 4) {
              fctx.fillRect(r.x0 + 2, gy, rw - 4, 1);
            }
          } else {
            fctx.fillStyle = pal.floorMid;
            fctx.globalAlpha = 0.04;
            fctx.fillRect(r.x0, r.y0, rw, rh);
          }
        }
      }
    }
  }

  // --- Faint Worn Walkways linking active doorways (1–2 tiles wide) ---
  if (pathsOn) {
    const cx = Math.round((arena.x + arena.w * 0.5) / artPx);
    const cy = Math.round((arena.y + arena.h * 0.5) / artPx);
    const bandHalf = tileSize; // 2 tiles total width (~32 art px)

    const doorCenters: Array<{ x: number; y: number }> = [];
    for (const dir of ['north', 'south', 'east', 'west'] as Direction[]) {
      if (ctxData.doors[dir] === undefined) continue;
      const dr = getDoorRect(arena, dir, SECTOR_DOOR_WIDTH, SECTOR_DOOR_DEPTH);
      doorCenters.push({
        x: Math.round((dr.x + dr.w * 0.5) / artPx),
        y: Math.round((dr.y + dr.h * 0.5) / artPx),
      });
    }

    const drawScuffedStrip = (x0: number, y0: number, w: number, h: number) => {
      if (w <= 0 || h <= 0) return;
      // Very faint worn polish tint (slightly lighter along walking lane)
      fctx.fillStyle = pal.floorLit;
      fctx.globalAlpha = 0.055;
      fctx.fillRect(x0, y0, w, h);

      // Subtle worn rail edges + tiny 1-2px boot/tire scuff ticks outside center 40%
      fctx.fillStyle = pal.outline;
      fctx.globalAlpha = 0.12;
      if (w > h) {
        fctx.fillRect(x0, y0, w, 1);
        fctx.fillRect(x0, y0 + h - 1, w, 1);
        for (let sx = x0 + 6; sx < x0 + w - 6; sx += 11) {
          const sy = y0 + 3 + rng.int(Math.max(1, h - 6));
          if (sx >= middle40.x0 && sx <= middle40.x1 && sy >= middle40.y0 && sy <= middle40.y1) continue;
          fctx.fillStyle = rng.next() < 0.5 ? pal.floorLit : pal.outline;
          fctx.globalAlpha = 0.14;
          fctx.fillRect(sx, sy, 2 + rng.int(2), 1);
        }
      } else {
        fctx.fillRect(x0, y0, 1, h);
        fctx.fillRect(x0 + w - 1, y0, 1, h);
        for (let sy = y0 + 6; sy < y0 + h - 6; sy += 11) {
          const sx = x0 + 3 + rng.int(Math.max(1, w - 6));
          if (sx >= middle40.x0 && sx <= middle40.x1 && sy >= middle40.y0 && sy <= middle40.y1) continue;
          fctx.fillStyle = rng.next() < 0.5 ? pal.floorLit : pal.outline;
          fctx.globalAlpha = 0.14;
          fctx.fillRect(sx, sy, 1, 2 + rng.int(2));
        }
      }
    };

    for (const dc of doorCenters) {
      // L-shaped walkway from doorway toward room center (or across to hub lane)
      const elbowX = Math.abs(dc.x - cx) < 12 ? cx : dc.x;
      const hx0 = Math.min(dc.x, cx) - Math.floor(bandHalf * 0.6);
      const hx1 = Math.max(dc.x, cx) + Math.floor(bandHalf * 0.6);
      const vy0 = Math.min(dc.y, cy) - Math.floor(bandHalf * 0.6);
      const vy1 = Math.max(dc.y, cy) + Math.floor(bandHalf * 0.6);
      drawScuffedStrip(
        elbowX - Math.floor(bandHalf * 0.6),
        vy0,
        bandHalf,
        vy1 - vy0
      );
      if (Math.abs(dc.x - cx) >= 12) {
        drawScuffedStrip(
          hx0,
          cy - Math.floor(bandHalf * 0.6),
          hx1 - hx0,
          bandHalf
        );
      }
    }
  }

  fctx.globalAlpha = 1;
  fctx.restore();
}

// ==================== 4) STEPPED BAYER LIGHTING & CORNER DARKEN ====================
function drawBayerRectDarken(
  ctx: CanvasRenderingContext2D,
  playX: number,
  playY: number,
  playW: number,
  playH: number,
  cornerSpan: number,
  maxOpacity: number
): void {
  const step = 2; // 2x2 art-pixel dither blocks for fast build & clean pixel grit
  ctx.save();
  ctx.fillStyle = '#0B1020';
  ctx.globalAlpha = maxOpacity;

  const corners = [
    { cx: playX, cy: playY, dx: 1, dy: 1 },
    { cx: playX + playW, cy: playY, dx: -1, dy: 1 },
    { cx: playX, cy: playY + playH, dx: 1, dy: -1 },
    { cx: playX + playW, cy: playY + playH, dx: -1, dy: -1 },
  ];

  for (const c of corners) {
    const startX = c.dx > 0 ? c.cx : c.cx - cornerSpan;
    const startY = c.dy > 0 ? c.cy : c.cy - cornerSpan;
    for (let y = startY; y < startY + cornerSpan; y += step) {
      const distY = c.dy > 0 ? y - c.cy : c.cy - y;
      const ny = distY / Math.max(1, cornerSpan);
      const by = ((y >> 1) & 7);
      for (let x = startX; x < startX + cornerSpan; x += step) {
        const distX = c.dx > 0 ? x - c.cx : c.cx - x;
        const nx = distX / Math.max(1, cornerSpan);
        // Rectilinear/chamfer falloff (zero circular rings!)
        const falloff = Math.max(0, 1 - (nx * 0.65 + ny * 0.65));
        if (falloff <= 0.05) continue;
        // 3 quantized bands
        const band = falloff > 0.68 ? 0.92 : falloff > 0.36 ? 0.52 : 0.22;
        const threshold = (BAYER_8X8[by][(x >> 1) & 7] + 0.5) / 64;
        if (band > threshold) {
          ctx.fillRect(x, y, step, step);
        }
      }
    }
  }

  ctx.restore();
}

function drawSteppedBayerLightPool(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  color: string,
  maxOpacity: number,
  middle40: ArtRect
): void {
  const step = 2;
  const x0 = Math.floor(cx - rx);
  const x1 = Math.ceil(cx + rx);
  const y0 = Math.floor(cy - ry);
  const y1 = Math.ceil(cy + ry);

  ctx.save();
  ctx.fillStyle = color;

  for (let y = y0; y < y1; y += step) {
    const dy = Math.abs(y - cy) / Math.max(1, ry);
    const by = (y >> 1) & 7;
    for (let x = x0; x < x1; x += step) {
      const dx = Math.abs(x - cx) / Math.max(1, rx);
      // Stepped chamfered-octagon falloff (Chebyshev + Manhattan blend, zero circles)
      const normDist = Math.max(dx, dy) * 0.68 + (dx + dy) * 0.32;
      if (normDist >= 1) continue;

      // 4 discrete lighting bands
      let bandAlpha: number;
      if (normDist < 0.28) bandAlpha = maxOpacity;
      else if (normDist < 0.54) bandAlpha = maxOpacity * 0.66;
      else if (normDist < 0.78) bandAlpha = maxOpacity * 0.38;
      else bandAlpha = maxOpacity * 0.18;

      // Protect middle 40% floor readability (cap to ultra-faint <= 0.04 tint)
      if (x >= middle40.x0 && x <= middle40.x1 && y >= middle40.y0 && y <= middle40.y1) {
        bandAlpha = Math.min(bandAlpha, 0.04);
      }

      const density = normDist < 0.28 ? 0.92 : normDist < 0.54 ? 0.62 : normDist < 0.78 ? 0.36 : 0.16;
      const threshold = (BAYER_8X8[by][(x >> 1) & 7] + 0.5) / 64;
      if (density > threshold) {
        ctx.globalAlpha = bandAlpha;
        ctx.fillRect(x, y, step, step);
      }
    }
  }

  ctx.restore();
}

// Lazy cached warm-amber Bayer pool canvas for live breakable lamp posts (rebuilt only if artPx changes)
let cachedLampPoolCanvas: HTMLCanvasElement | null = null;
let cachedLampPoolArtPx = 0;

function getBreakableLampPoolCanvas(artPx: number): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  if (cachedLampPoolCanvas && cachedLampPoolArtPx === artPx) {
    return cachedLampPoolCanvas;
  }
  const rxArt = 18;
  const ryArt = 15;
  const canvas = document.createElement('canvas');
  canvas.width = rxArt * 2 * artPx;
  canvas.height = ryArt * 2 * artPx;
  const lctx = canvas.getContext('2d');
  if (!lctx) return null;
  lctx.imageSmoothingEnabled = false;
  lctx.scale(artPx, artPx);
  const dummyFarRect: ArtRect = { x0: -999, y0: -999, x1: -998, y1: -998 };
  drawSteppedBayerLightPool(
    lctx,
    rxArt,
    ryArt,
    rxArt,
    ryArt,
    '#E8BE63',
    Math.min(0.16, ROOM_DRESSING_CONFIG.lightPoolMaxOpacity),
    dummyFarRect
  );
  cachedLampPoolCanvas = canvas;
  cachedLampPoolArtPx = artPx;
  return canvas;
}

export function renderBreakableLampLightPools(
  ctx: CanvasRenderingContext2D,
  arena: DressingArenaRect,
  artPx: number,
  breakableProps: ReadonlyArray<{ kind: string; x: number; y: number; broken: boolean }> | null | undefined
): void {
  if (!breakableProps || breakableProps.length === 0 || !isLightPoolsEnabled()) return;
  const poolCanvas = getBreakableLampPoolCanvas(artPx);
  if (!poolCanvas) return;

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.beginPath();
  ctx.rect(arena.x, arena.y, arena.w, arena.h);
  ctx.clip();

  const hw = poolCanvas.width * 0.5;
  const hh = poolCanvas.height * 0.5;
  for (const prop of breakableProps) {
    if (prop.kind !== 'lamp' || prop.broken) continue;
    ctx.drawImage(poolCanvas, Math.round(prop.x - hw), Math.round(prop.y - hh));
  }

  ctx.restore();
}

// ==================== 5) SPECIAL DROP / AIRLOCK ARRIVAL BAY ====================
function bakeArrivalBayDressing(
  fctx: CanvasRenderingContext2D,
  arena: DressingArenaRect,
  artPx: number,
  playX: number,
  playY: number,
  playW: number,
  playH: number,
  pal: DressingPaletteInput,
  ctxData: RoomDressingContext,
  doorExclusions: ArtRect[],
  lightPoolsOut: Array<{ x: number; y: number; rx: number; ry: number; color: string }>
): void {
  const cx = Math.round((arena.x + arena.w * 0.5) / artPx);
  const cy = Math.round((arena.y + arena.h * 0.5) / artPx);

  // Pick a doorway-free wall for the brass-and-filament tether anchor cradle
  const wallOrder: Direction[] = ['north', 'west', 'east', 'south'];
  let anchorDir: Direction = 'north';
  for (const dir of wallOrder) {
    if (ctxData.doors[dir] === undefined) {
      anchorDir = dir;
      break;
    }
  }

  let cradleX = cx;
  let cradleY = playY + 6;
  if (anchorDir === 'north') {
    cradleX = cx;
    cradleY = playY + 3;
  } else if (anchorDir === 'south') {
    cradleX = cx;
    cradleY = playY + playH - 13;
  } else if (anchorDir === 'west') {
    cradleX = playX + 3;
    cradleY = cy;
  } else {
    cradleX = playX + playW - 15;
    cradleY = cy;
  }

  // Ensure cradle doesn't collide with any door exclusion; offset along wall if needed
  const cradleRect: ArtRect = { x0: cradleX - 10, y0: cradleY - 5, x1: cradleX + 10, y1: cradleY + 5 };
  if (doorExclusions.some((dr) => rectsOverlap(cradleRect, dr, 2))) {
    cradleX = playX + 20;
    cradleY = playY + 4;
  }

  fctx.save();
  fctx.imageSmoothingEnabled = false;

  // 1) Brass & filament tether anchor cradle flush on the wall edge (non-blocking)
  const cw = 18;
  const ch = 10;
  const bx = Math.round(cradleX - cw * 0.5);
  const by = Math.round(cradleY);

  fctx.fillStyle = pal.outline;
  fctx.globalAlpha = 0.85;
  fctx.fillRect(bx - 1, by - 1, cw + 2, ch + 2);
  fctx.fillStyle = '#5C4F34'; // muted bronze cradle
  fctx.globalAlpha = 0.72;
  fctx.fillRect(bx, by, cw, ch);
  fctx.fillStyle = '#A88240'; // brass clamp jaws
  fctx.fillRect(bx + 1, by + 1, 4, ch - 2);
  fctx.fillRect(bx + cw - 5, by + 1, 4, ch - 2);
  fctx.fillStyle = '#ECE6D4'; // glowing tether filament spool core (no soft glow)
  fctx.globalAlpha = 0.65;
  fctx.fillRect(bx + 6, by + 3, 6, 3);
  fctx.fillStyle = '#E8BE63'; // flanking worklight pixels
  fctx.globalAlpha = 0.75;
  fctx.fillRect(bx - 3, by + 2, 2, 2);
  fctx.fillRect(bx + cw + 1, by + 2, 2, 2);

  // 2) Twin orthogonal cable runs leading from cradle toward the center Drop Pad (kept faint inside middle)
  const dropProp = ctxData.props.find((p) => p.kind === 'drop_pad');
  const padRadArt = Math.round((dropProp?.radius ?? 54) / artPx);
  const stopDist = padRadArt + 6;

  fctx.fillStyle = pal.outline;
  fctx.globalAlpha = 0.48;
  const midCableX = bx + Math.floor(cw * 0.5);
  const midCableY = by + Math.floor(ch * 0.5);
  if (Math.abs(midCableY - cy) >= Math.abs(midCableX - cx)) {
    const startY = midCableY < cy ? by + ch : by;
    const targetY = midCableY < cy ? cy - stopDist : cy + stopDist;
    const yMin = Math.min(startY, targetY);
    const len = Math.max(4, Math.abs(targetY - startY));
    fctx.fillRect(midCableX - 3, yMin, 2, len);
    fctx.fillRect(midCableX + 2, yMin, 2, len);
    fctx.fillStyle = '#A88240';
    fctx.globalAlpha = 0.34;
    fctx.fillRect(midCableX - 2, yMin, 1, len);
    fctx.fillRect(midCableX + 2, yMin, 1, len);
  } else {
    const startX = midCableX < cx ? bx + cw : bx;
    const targetX = midCableX < cx ? cx - stopDist : cx + stopDist;
    const xMin = Math.min(startX, targetX);
    const len = Math.max(4, Math.abs(targetX - startX));
    fctx.fillRect(xMin, midCableY - 3, len, 2);
    fctx.fillRect(xMin, midCableY + 2, len, 2);
    fctx.fillStyle = '#A88240';
    fctx.globalAlpha = 0.34;
    fctx.fillRect(xMin, midCableY - 2, len, 1);
    fctx.fillRect(xMin, midCableY + 2, len, 1);
  }

  // 3) Landing-pad corner brackets, tick marks, scuffs, and numbered bay stencils (ZERO circles/rings!)
  const padX0 = cx - padRadArt - 4;
  const padY0 = cy - padRadArt - 4;
  const padX1 = cx + padRadArt + 4;
  const padY1 = cy + padRadArt + 4;
  const brLen = 7;

  fctx.fillStyle = '#A88240';
  fctx.globalAlpha = 0.38;
  // Top-left bracket
  fctx.fillRect(padX0, padY0, brLen, 1);
  fctx.fillRect(padX0, padY0, 1, brLen);
  // Top-right bracket
  fctx.fillRect(padX1 - brLen, padY0, brLen, 1);
  fctx.fillRect(padX1 - 1, padY0, 1, brLen);
  // Bottom-left bracket
  fctx.fillRect(padX0, padY1 - 1, brLen, 1);
  fctx.fillRect(padX0, padY1 - brLen, 1, brLen);
  // Bottom-right bracket
  fctx.fillRect(padX1 - brLen, padY1 - 1, brLen, 1);
  fctx.fillRect(padX1 - 1, padY1 - brLen, 1, brLen);

  // Cardinal alignment tick marks & faint landing scuffs
  for (let t = -4; t <= 4; t += 4) {
    fctx.fillRect(cx + t, padY0 - 2, 1, 2);
    fctx.fillRect(cx + t, padY1 + 1, 1, 2);
    fctx.fillRect(padX0 - 2, cy + t, 2, 1);
    fctx.fillRect(padX1 + 1, cy + t, 2, 1);
  }
  fctx.fillStyle = pal.floorLit;
  fctx.globalAlpha = 0.14;
  fctx.fillRect(padX0 - 5, padY0 + 3, 3, 1);
  fctx.fillRect(padX1 + 2, padY1 - 4, 4, 1);

  // Numbered micro floor stencils near corner brackets
  drawMicroPixelText(fctx, '01', padX0 + 2, padY0 - 7, '#A88240', 0.45);
  drawMicroPixelText(fctx, 'BAY', padX1 - 13, padY0 - 7, '#A88240', 0.4);

  // Register subtle warm worklight pools at anchor & edge corners
  lightPoolsOut.push(
    { x: bx + 9, y: by + 8, rx: 22, ry: 18, color: '#E8BE63' },
    { x: padX0 - 8, y: padY0 - 4, rx: 16, ry: 14, color: '#E8BE63' }
  );

  fctx.restore();
}

// ==================== MAIN ROOM FLOOR DRESSING ORCHESTRATOR ====================
/**
 * Bakes Pass 1 small decals + Pass 2 corner darkening, 3–4 focal clusters of large flat set pieces,
 * arrival bay hardware/stencils, and stepped Bayer static light pools onto the static floor canvas,
 * and builds the room's capped animated emitters/lights state.
 */
export function bakeRoomDressing(
  fctx: CanvasRenderingContext2D,
  arena: DressingArenaRect,
  artPx: number,
  playX: number,
  playY: number,
  playW: number,
  playH: number,
  pal: DressingPaletteInput,
  ctxData: RoomDressingContext,
  backdropAnims: BackdropAnim[] = [],
  wallLeds: WallLedAnim[] = []
): RoomDressingState {
  const enabled = isRoomDressingEnabled();
  const reroll = import.meta.env.DEV ? devRerollCounter : 0;
  const seedKey = `${ctxData.seed >>> 0}|${ctxData.lairIndex}|${ctxData.roomId}|${reroll}`;

  if (!enabled) {
    return {
      seedKey,
      decalsPlaced: 0,
      largeSetPiecesPlaced: 0,
      lightPoolsPlaced: 0,
      emitters: [],
      backdropAnims: [],
      wallLeds: [],
      playX,
      playY,
      playW,
      playH,
      artPx,
    };
  }

  const rng = new DressingRng(hashDressingSeed(ctxData.seed, ctxData.lairIndex, ctxData.roomId, reroll));
  const middle40 = getMiddle40Rect(playX, playY, playW, playH);

  // Build exclusion zones in art pixels using read-only SECTOR_OBS_* constants + breakables
  const {
    centerX,
    centerY,
    centerBufArt,
    doorBufArt,
    doorExclusions,
    propExclusions,
    obsExclusions,
  } = buildRoomExclusionZones(arena, artPx, ctxData);

  const breakableExclusions = (ctxData.breakableSpots ?? []).map((b) => ({
    cx: b.x / artPx,
    cy: b.y / artPx,
    r: b.radius / artPx + 4,
  }));

  const isExcluded = (rect: ArtRect, allowCenter40 = false): boolean => {
    if (!allowCenter40 && rectsOverlap(rect, middle40, 0)) return true;
    if (rectIntersectsCircle(rect, centerX, centerY, centerBufArt)) return true;
    if (doorExclusions.some((dr) => rectsOverlap(rect, dr, 0))) return true;
    if (propExclusions.some((pr) => rectIntersectsCircle(rect, pr.cx, pr.cy, pr.r))) return true;
    if (obsExclusions.some((ob) => rectsOverlap(rect, ob, 0))) return true;
    if (breakableExclusions.some((br) => rectIntersectsCircle(rect, br.cx, br.cy, br.r))) return true;
    return false;
  };

  // Clip strictly to real play bounds
  fctx.save();
  fctx.beginPath();
  fctx.rect(playX, playY, playW, playH);
  fctx.clip();

  // 1) Faint stepped Bayer corner darkening (~10–14%)
  if (isCornerDarkenEnabled()) {
    const cornerSpan = Math.round(Math.min(playW, playH) * 0.28);
    drawBayerRectDarken(fctx, playX, playY, playW, playH, cornerSpan, 0.13);
  }

  // 2) Select 3–4 focal wall/corner clusters so open lanes stay clear (no uniform scatter)
  const clusterCount = ctxData.roomRole === 'boss' ? 2 : 3 + rng.int(2);
  const wallMargin = 22;
  const clusterAnchors: Array<{ x: number; y: number }> = [];
  const corners = [
    { x: playX + wallMargin, y: playY + wallMargin },
    { x: playX + playW - wallMargin, y: playY + wallMargin },
    { x: playX + wallMargin, y: playY + playH - wallMargin },
    { x: playX + playW - wallMargin, y: playY + playH - wallMargin },
    { x: playX + playW * 0.5, y: playY + wallMargin },
    { x: playX + playW * 0.5, y: playY + playH - wallMargin },
    { x: playX + wallMargin, y: playY + playH * 0.5 },
    { x: playX + playW - wallMargin, y: playY + playH * 0.5 },
  ];
  for (let c = 0; c < clusterCount && corners.length > 0; c++) {
    const idx = rng.int(corners.length);
    clusterAnchors.push(corners.splice(idx, 1)[0]);
  }

  const placedRects: ArtRect[] = [];
  const wallInset = 4;
  const clusterCentersForLights: Array<{ x: number; y: number }> = [];

  // 3) Large Flat Non-Blocking Set Pieces (2–4 per normal room, 0–1 light piece in boss/spawn)
  let largeCount = 0;
  if (isLargeSetPiecesEnabled()) {
    let targetLarge: number;
    if (ctxData.roomRole === 'boss') {
      targetLarge = rng.next() < 0.65 ? 1 : 0;
    } else if (ctxData.roomRole === 'spawn') {
      targetLarge = rng.next() < 0.6 ? 1 : 0;
    } else {
      const span = Math.max(
        1,
        ROOM_DRESSING_CONFIG.largeSetPiecesMax - ROOM_DRESSING_CONFIG.largeSetPiecesMin + 1
      );
      targetLarge = ROOM_DRESSING_CONFIG.largeSetPiecesMin + rng.int(span);
    }

    const largePool = [...LAIR_LARGE_PIECE_POOLS[ctxData.lairIndex]];
    const largeAlpha = ctxData.roomRole === 'boss' ? 0.36 : 0.44;

    for (let i = 0; i < targetLarge; i++) {
      const pieceId = rng.pick(largePool);
      const stamp = LARGE_SET_PIECES[pieceId];
      const flipX = rng.next() < 0.5;
      const flipY = rng.next() < 0.5;
      const anchor = clusterAnchors[i % Math.max(1, clusterAnchors.length)];

      for (let attempt = 0; attempt < 42; attempt++) {
        const minX = playX + wallInset;
        const minY = playY + wallInset;
        const maxX = playX + playW - wallInset - stamp.w;
        const maxY = playY + playH - wallInset - stamp.h;
        if (maxX <= minX || maxY <= minY) break;

        // Bias first 28 attempts tightly around the chosen focal cluster
        let x: number;
        let y: number;
        if (attempt < 28 && anchor) {
          x = Math.round(
            Math.max(minX, Math.min(maxX, anchor.x - stamp.w * 0.5 + (rng.next() - 0.5) * 44))
          );
          y = Math.round(
            Math.max(minY, Math.min(maxY, anchor.y - stamp.h * 0.5 + (rng.next() - 0.5) * 40))
          );
        } else {
          x = minX + rng.int(Math.max(1, maxX - minX));
          y = minY + rng.int(Math.max(1, maxY - minY));
        }

        const rect: ArtRect = { x0: x, y0: y, x1: x + stamp.w, y1: y + stamp.h };
        if (isExcluded(rect, false)) continue;
        if (placedRects.some((pl) => rectsOverlap(rect, pl, 6))) continue;

        drawStamp(fctx, stamp, x, y, flipX, flipY, ctxData.lairIndex, pal, largeAlpha);
        placedRects.push(rect);
        largeCount += 1;
        clusterCentersForLights.push({ x: x + stamp.w * 0.5, y: y + stamp.h * 0.5 });
        break;
      }
    }
  }

  // 4) Pass 1 Small Floor Decals (clustered near focal anchors & set pieces)
  const pool = [...LAIR_STAMP_POOLS[ctxData.lairIndex]];
  const themeSize = Math.min(pool.length, 3 + rng.int(2));
  const themeStamps: PixelStamp[] = [];
  while (themeStamps.length < themeSize && pool.length > 0) {
    const idx = rng.int(pool.length);
    const id = pool.splice(idx, 1)[0];
    themeStamps.push(STAMPS[id]);
  }

  let targetDecals: number;
  let alpha = ROOM_DRESSING_CONFIG.decalContrast;
  if (ctxData.roomRole === 'boss') {
    targetDecals = 1 + rng.int(ROOM_DRESSING_CONFIG.bossDecalsMax); // 1..3
    alpha *= 0.78;
  } else if (ctxData.roomRole === 'spawn') {
    targetDecals = 1 + rng.int(ROOM_DRESSING_CONFIG.airlockDecalsMax); // 1..2
    alpha *= 0.85;
  } else {
    const span = Math.max(1, ROOM_DRESSING_CONFIG.decalsMax - ROOM_DRESSING_CONFIG.decalsMin + 1);
    targetDecals = ROOM_DRESSING_CONFIG.decalsMin + rng.int(span); // 4..8
  }

  let smallDecalsPlaced = 0;
  for (let i = 0; i < targetDecals; i++) {
    const stamp = rng.pick(themeStamps);
    const flipX = rng.next() < 0.5;
    const flipY = rng.next() < 0.5;
    const anchor = clusterAnchors[i % Math.max(1, clusterAnchors.length)];

    for (let attempt = 0; attempt < 48; attempt++) {
      const maxX = playX + playW - wallInset - stamp.w;
      const maxY = playY + playH - wallInset - stamp.h;
      const minX = playX + wallInset;
      const minY = playY + wallInset;
      if (maxX <= minX || maxY <= minY) break;

      let x: number;
      let y: number;
      if (attempt < 30 && anchor) {
        x = Math.round(
          Math.max(minX, Math.min(maxX, anchor.x - stamp.w * 0.5 + (rng.next() - 0.5) * 48))
        );
        y = Math.round(
          Math.max(minY, Math.min(maxY, anchor.y - stamp.h * 0.5 + (rng.next() - 0.5) * 44))
        );
      } else {
        x = minX + rng.int(Math.max(1, maxX - minX));
        y = minY + rng.int(Math.max(1, maxY - minY));
      }

      const rect: ArtRect = { x0: x, y0: y, x1: x + stamp.w, y1: y + stamp.h };
      if (isExcluded(rect, false)) continue;
      if (placedRects.some((pl) => rectsOverlap(rect, pl, 4))) continue;

      const stampAlpha = stamp.id === 'static_tear' ? alpha * 0.65 : alpha;
      drawStamp(fctx, stamp, x, y, flipX, flipY, ctxData.lairIndex, pal, stampAlpha);
      placedRects.push(rect);
      smallDecalsPlaced += 1;
      break;
    }
  }

  // 5) Special Drop / Airlock Arrival Bay Dressing (Spawn Room only)
  const pendingLightPools: Array<{ x: number; y: number; rx: number; ry: number; color: string }> = [];
  if (ctxData.roomRole === 'spawn' && isArrivalBayEnabled()) {
    bakeArrivalBayDressing(
      fctx,
      arena,
      artPx,
      playX,
      playY,
      playW,
      playH,
      pal,
      ctxData,
      doorExclusions,
      pendingLightPools
    );
  }

  // 6) Build 1–2 sparse ambient emitters anchored strictly inside outer 40–60 px border band
  const emitterPool = [...LAIR_EMITTER_POOLS[ctxData.lairIndex]];
  const emitterSpan = Math.max(
    1,
    ROOM_DRESSING_CONFIG.emitterCountMax - ROOM_DRESSING_CONFIG.emitterCountMin + 1
  );
  const targetEmitters =
    ctxData.roomRole === 'spawn'
      ? 1
      : Math.min(
          emitterPool.length,
          ROOM_DRESSING_CONFIG.emitterCountMin + rng.int(emitterSpan)
        );

  const emitters: BakedEmitter[] = [];
  const sides: EmitterSide[] = ['top', 'bottom', 'left', 'right'];

  for (let i = 0; i < targetEmitters && emitterPool.length > 0; i++) {
    const kindIdx = rng.int(emitterPool.length);
    const kind = emitterPool.splice(kindIdx, 1)[0];
    const side = rng.pick(sides);
    const bandOffset = 22 + rng.int(26);

    let ex = arena.x + arena.w * 0.5;
    let ey = arena.y + arena.h * 0.5;

    for (let attempt = 0; attempt < 24; attempt++) {
      const margin = Math.min(54, Math.max(24, Math.min(arena.w, arena.h) * 0.14));
      if (side === 'top') {
        ex = arena.x + margin + rng.next() * Math.max(10, arena.w - margin * 2);
        ey = arena.y + Math.min(bandOffset, 44);
      } else if (side === 'bottom') {
        ex = arena.x + margin + rng.next() * Math.max(10, arena.w - margin * 2);
        ey = arena.y + arena.h - Math.min(bandOffset, 44);
      } else if (side === 'left') {
        ex = arena.x + Math.min(bandOffset, 44);
        ey = arena.y + margin + rng.next() * Math.max(10, arena.h - margin * 2);
      } else {
        ex = arena.x + arena.w - Math.min(bandOffset, 44);
        ey = arena.y + margin + rng.next() * Math.max(10, arena.h - margin * 2);
      }

      const ptRect: ArtRect = {
        x0: ex / artPx - 3,
        y0: ey / artPx - 3,
        x1: ex / artPx + 3,
        y1: ey / artPx + 3,
      };
      if (kind !== 'dust_motes' && doorExclusions.some((dr) => rectsOverlap(ptRect, dr, -doorBufArt * 0.45))) {
        continue;
      }
      break;
    }

    emitters.push({
      kind,
      x: Math.round(ex),
      y: Math.round(ey),
      side,
      phase: rng.next() * 10,
      seed: Math.floor(rng.next() * 100000),
      ledCount: 1 + rng.int(3),
      blinkHz: 0.7 + rng.next() * 0.65,
    });
  }

  // 7) Stepped Bayer Light Pools (anchored to wall lights, vents, screens, clusters; boss center excluded)
  let lightPoolsPlaced = 0;
  if (isLightPoolsEnabled()) {
    const lairPoolColor = getLairLightColor(ctxData.lairIndex);
    const maxAlpha = Math.min(0.18, ROOM_DRESSING_CONFIG.lightPoolMaxOpacity);

    const poolTarget =
      ctxData.roomRole === 'boss'
        ? 1 + rng.int(2)
        : ROOM_DRESSING_CONFIG.lightPoolsMin +
          rng.int(
            Math.max(
              1,
              ROOM_DRESSING_CONFIG.lightPoolsMax - ROOM_DRESSING_CONFIG.lightPoolsMin + 1
            )
          );

    // Seed candidates from wall LEDs, vents/sparks, cluster corners, and arrival bay
    const candidates: Array<{ x: number; y: number; rx: number; ry: number; color: string }> = [
      ...pendingLightPools,
    ];
    for (const em of emitters) {
      if (em.kind === 'dust_motes') continue;
      candidates.push({
        x: Math.round(em.x / artPx),
        y: Math.round(em.y / artPx),
        rx: 20,
        ry: 16,
        color: em.kind === 'status_led' ? '#E8BE63' : lairPoolColor,
      });
    }
    for (const cc of clusterCentersForLights) {
      candidates.push({
        x: Math.round(cc.x),
        y: Math.round(cc.y),
        rx: 24,
        ry: 19,
        color: lairPoolColor,
      });
    }
    for (const anc of clusterAnchors) {
      candidates.push({
        x: Math.round(anc.x),
        y: Math.round(anc.y),
        rx: 22,
        ry: 18,
        color: lairPoolColor,
      });
    }

    const bossCenterGuard: ArtRect = {
      x0: playX + playW * 0.22,
      y0: playY + playH * 0.22,
      x1: playX + playW * 0.78,
      y1: playY + playH * 0.78,
    };

    for (const cand of candidates) {
      if (lightPoolsPlaced >= poolTarget) break;
      const clampedX = Math.max(playX + 10, Math.min(playX + playW - 10, cand.x));
      const clampedY = Math.max(playY + 10, Math.min(playY + playH - 10, cand.y));

      // Boss rooms: zero light pools anywhere near the arena center
      if (
        ctxData.roomRole === 'boss' &&
        clampedX >= bossCenterGuard.x0 &&
        clampedX <= bossCenterGuard.x1 &&
        clampedY >= bossCenterGuard.y0 &&
        clampedY <= bossCenterGuard.y1
      ) {
        continue;
      }

      // Skip pools directly on doorways
      const testRect: ArtRect = { x0: clampedX - 6, y0: clampedY - 6, x1: clampedX + 6, y1: clampedY + 6 };
      if (doorExclusions.some((dr) => rectsOverlap(testRect, dr, -doorBufArt * 0.5))) {
        continue;
      }

      drawSteppedBayerLightPool(
        fctx,
        clampedX,
        clampedY,
        cand.rx,
        cand.ry,
        cand.color,
        ctxData.roomRole === 'boss' ? maxAlpha * 0.72 : maxAlpha,
        middle40
      );
      lightPoolsPlaced += 1;
    }
  }

  fctx.restore();

  return {
    seedKey,
    decalsPlaced: smallDecalsPlaced,
    largeSetPiecesPlaced: largeCount,
    lightPoolsPlaced,
    emitters,
    backdropAnims,
    wallLeds,
    playX,
    playY,
    playW,
    playH,
    artPx,
  };
}

/**
 * Renders tiny stepped ambient emitters & slow wall LEDs strictly beneath props, obstacles,
 * Purge static, and sprites. Enforces a combined live budget <= 30 animated details per room.
 * In reduced motion mode, emitters & wall LEDs freeze cleanly and sparks are suppressed.
 */
export function renderRoomDressingEmitters(
  ctx: CanvasRenderingContext2D,
  state: RoomDressingState | null,
  worldTime: number,
  lairIndex: 1 | 2 | 3,
  reducedMotion: boolean
): void {
  if (!state || !isRoomDressingEnabled()) return;

  const px = state.artPx;
  const steppedTime = reducedMotion
    ? 0
    : Math.floor(worldTime * ROOM_DRESSING_CONFIG.ambientFps) / ROOM_DRESSING_CONFIG.ambientFps;

  // Share the 30-item live animated budget across backdrop anims, wall LEDs, and emitters
  const backdropUsed = isBackdropDressingEnabled() ? state.backdropAnims.length : 0;
  let particlesLeft = Math.max(
    0,
    Math.min(ROOM_DRESSING_CONFIG.maxAmbientParticles, MAX_TOTAL_ANIMATED_DETAILS - backdropUsed)
  );

  ctx.save();
  ctx.imageSmoothingEnabled = false;

  // Slow wall-band rack LEDs (< 1.5 Hz, frozen on frame 0 in reduced motion)
  if (isWallDressingEnabled() && state.wallLeds.length > 0) {
    for (const led of state.wallLeds) {
      if (particlesLeft <= 0) break;
      const on = reducedMotion
        ? true
        : Math.floor((worldTime + led.phase) * led.blinkHz * 2) % 2 === 0;
      ctx.fillStyle = on ? led.color : led.dimColor;
      ctx.globalAlpha = on ? 0.72 : 0.35;
      ctx.fillRect(led.x * px, led.y * px, px, px);
      particlesLeft -= 1;
    }
  }

  for (const em of state.emitters) {
    if (particlesLeft <= 0) break;

    if (em.kind === 'status_led') {
      const count = Math.min(em.ledCount, particlesLeft);
      for (let i = 0; i < count; i++) {
        const on = reducedMotion
          ? i === 0
          : Math.floor((worldTime + em.phase + i * 0.37) * em.blinkHz * 2) % 2 === 0;
        const lx =
          em.side === 'top' || em.side === 'bottom' ? em.x + i * (px * 3) : em.x;
        const ly =
          em.side === 'left' || em.side === 'right' ? em.y + i * (px * 3) : em.y;
        ctx.fillStyle = '#0B1020';
        ctx.globalAlpha = 0.65;
        ctx.fillRect(lx - 1, ly - 1, px + 2, px + 2);
        ctx.fillStyle = on ? '#F59E0B' : '#4A3A1E';
        ctx.globalAlpha = on ? 0.72 : 0.4;
        ctx.fillRect(lx, ly, px, px);
        particlesLeft -= 1;
      }
      continue;
    }

    if (em.kind === 'steam_vent' || em.kind === 'cryo_mist') {
      ctx.fillStyle = '#0B1020';
      ctx.globalAlpha = 0.38;
      ctx.fillRect(em.x - px * 3, em.y - px * 2, px * 6, px * 4);
      ctx.fillStyle = em.kind === 'cryo_mist' ? '#335769' : '#334155';
      ctx.globalAlpha = 0.42;
      ctx.fillRect(em.x - px * 2, em.y - px, px * 4, px * 2);

      const puffCount = Math.min(4, particlesLeft);
      const cycle = em.kind === 'cryo_mist' ? 3.8 : 2.8;
      const color = em.kind === 'cryo_mist' ? '#9FD8E8' : '#CBD5E1';

      for (let i = 0; i < puffCount; i++) {
        const localT = ((steppedTime + em.phase + i * (cycle / puffCount)) % cycle) / cycle;
        const driftX =
          Math.round((Math.sin(em.seed + i * 2.1 + localT * 4) * (em.kind === 'cryo_mist' ? 8 : 5)) / px) * px;
        const driftY =
          em.kind === 'cryo_mist'
            ? Math.round((localT * 10 - 2) / px) * px
            : -Math.round((localT * 18) / px) * px;
        const sz = localT > 0.55 ? px * 2 : px;
        ctx.fillStyle = color;
        ctx.globalAlpha = (1 - localT) * (em.kind === 'cryo_mist' ? 0.28 : 0.24);
        ctx.fillRect(em.x + driftX, em.y + driftY, sz, sz);
        particlesLeft -= 1;
      }
      continue;
    }

    if (em.kind === 'spark_seam') {
      ctx.fillStyle = '#0B1020';
      ctx.globalAlpha = 0.5;
      ctx.fillRect(em.x - px * 2, em.y, px * 4, px);

      if (reducedMotion) continue;

      const burstPeriod = 4.2 + (em.seed % 15) * 0.1;
      const burstT = (steppedTime + em.phase) % burstPeriod;
      if (burstT > 0.34) continue;

      const sparkCount = Math.min(3, particlesLeft);
      const frac = burstT / 0.34;
      for (let i = 0; i < sparkCount; i++) {
        const dirX = i === 0 ? -1 : i === 1 ? 1 : 0;
        const sx = em.x + Math.round((dirX * (4 + frac * 10)) / px) * px;
        const sy = em.y + Math.round((frac * 8 - (i === 2 ? 4 : 2)) / px) * px;
        ctx.fillStyle = i === 0 ? '#ECE6D4' : lairIndex === 2 ? '#9FD8E8' : '#BAE6FD';
        ctx.globalAlpha = (1 - frac) * 0.85;
        ctx.fillRect(sx, sy, px, px);
        particlesLeft -= 1;
      }
      continue;
    }

    if (em.kind === 'dust_motes') {
      const moteCount = Math.min(6, particlesLeft);
      const minX = state.playX * px + 24;
      const minY = state.playY * px + 24;
      const spanW = Math.max(40, state.playW * px - 48);
      const spanH = Math.max(40, state.playH * px - 48);

      ctx.fillStyle = lairIndex === 2 ? '#9FD8E8' : '#ECE6D4';
      for (let i = 0; i < moteCount; i++) {
        const baseSeed = em.seed + i * 97;
        const bx = ((baseSeed * 13) % 1000) / 1000;
        const by = ((baseSeed * 29) % 1000) / 1000;
        const speedX = 4 + (baseSeed % 5);
        const speedY = 2 + ((baseSeed >> 2) % 3);
        const rawX = minX + ((bx * spanW + steppedTime * speedX) % spanW);
        const rawY = minY + ((by * spanH + steppedTime * speedY) % spanH);
        const mx = Math.round(rawX / px) * px;
        const my = Math.round(rawY / px) * px;
        ctx.globalAlpha = 0.16;
        ctx.fillRect(mx, my, px, px);
        particlesLeft -= 1;
      }
    }
  }

  ctx.restore();
}
