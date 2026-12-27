/**
 * Visual-only "Living Room" dressing pass (baked floor decals + tiny ambient emitters).
 *
 * HARD RULES:
 *   - Purely cosmetic: never blocks movement, dashes, or projectiles, and never reacts to gameplay.
 *   - Uses its OWN isolated seeded RNG stream derived from (seed, lairIndex, roomId, 'dressing').
 *   - Never edits sectorMap.ts or consumes from any existing RNG stream.
 *   - Reads existing room geometry and exported SECTOR_OBS_* buffers as read-only inputs.
 *   - Zero red/rose (#FF3B5C), zero circles/rings/X marks/diagonal hazard stripes.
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
  /** Master visual toggle for floor decals and ambient emitters. */
  enabled: true,
} as const;

export interface DressingArenaRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface RoomDressingContext {
  seed: number;
  lairIndex: 1 | 2 | 3;
  roomId: number;
  roomRole: SectorRoomRole;
  doors: Partial<Record<Direction, number>>;
  props: ReadonlyArray<Pick<SectorProp, 'kind' | 'xNorm' | 'yNorm' | 'radius'>>;
  obstacles: ReadonlyArray<Pick<SectorObstacle, 'shape' | 'xNorm' | 'yNorm' | 'w' | 'h' | 'radius'>>;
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

type EmitterKind = 'steam_vent' | 'cryo_mist' | 'spark_seam' | 'status_led' | 'dust_motes';
type EmitterSide = 'top' | 'bottom' | 'left' | 'right';

interface PixelStamp {
  id: StampId;
  w: number;
  h: number;
  rows: readonly string[];
  accentOverride?: string;
}

// Legend:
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

// Lair-weighted pools (frost_patch strictly Lair 2 only)
const LAIR_STAMP_POOLS: Record<1 | 2 | 3, readonly StampId[]> = {
  1: ['seam_plate', 'wire_coil', 'rivet_cluster', 'floor_grate', 'pipe_shadow', 'gold_fracture'],
  2: ['frost_patch', 'coolant_crack', 'oil_puddle', 'floor_grate', 'pipe_shadow'],
  3: ['gold_fracture', 'coolant_crack', 'scorch_smudge', 'static_tear', 'oil_puddle', 'seam_plate', 'floor_grate'],
};

const LAIR_EMITTER_POOLS: Record<1 | 2 | 3, readonly EmitterKind[]> = {
  1: ['steam_vent', 'spark_seam', 'status_led', 'dust_motes'],
  2: ['cryo_mist', 'status_led', 'dust_motes'],
  3: ['steam_vent', 'spark_seam', 'status_led', 'dust_motes'],
};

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

export interface RoomDressingState {
  seedKey: string;
  decalsPlaced: number;
  emitters: BakedEmitter[];
  playX: number;
  playY: number;
  playW: number;
  playH: number;
  artPx: number;
}

// Dev-only overrides (tree-shaken in production builds)
let devDressingEnabled = true;
let devRerollCounter = 0;
let devKeysInitialized = false;
let devRevision = 0;

export function getDressingDevRevision(): number {
  if (!import.meta.env.DEV) return 0;
  initDevDressingKeys();
  return devRevision;
}

export function isRoomDressingEnabled(): boolean {
  if (!ROOM_DRESSING_CONFIG.enabled) return false;
  if (import.meta.env.DEV) {
    initDevDressingKeys();
    return devDressingEnabled;
  }
  return true;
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
    } else if (e.key === 'F8') {
      e.preventDefault();
      devRerollCounter += 1;
      devRevision += 1;
    }
  });
}

// Standalone FNV-1a + Mulberry32 PRNG strictly isolated from all gameplay RNG streams
function hashDressingSeed(seed: number, lairIndex: number, roomId: number, reroll: number): number {
  const str = `${seed >>> 0}|${lairIndex}|${roomId}|dressing|${reroll}`;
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

function getLairAccentColor(lairIndex: 1 | 2 | 3, stamp: PixelStamp): string {
  if (stamp.accentOverride) return stamp.accentOverride;
  if (lairIndex === 1) return '#A88240'; // warm copper-brass
  if (lairIndex === 2) return '#85B4C7'; // cool cryo ice-blue
  return '#C9A24A'; // aged gold solder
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
          color = '#162A42'; // flat dark-blue coolant/oil puddle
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
    // Keep boss pedestal and beacon pads generously clear too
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

/**
 * Bakes room-themed low-contrast pixel decals onto the static floor canvas (zero runtime cost)
 * and builds the room's isolated ambient emitters.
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
  ctxData: RoomDressingContext
): RoomDressingState {
  const enabled = isRoomDressingEnabled();
  const reroll = import.meta.env.DEV ? devRerollCounter : 0;
  const seedKey = `${ctxData.seed >>> 0}|${ctxData.lairIndex}|${ctxData.roomId}|${reroll}`;

  if (!enabled) {
    return {
      seedKey,
      decalsPlaced: 0,
      emitters: [],
      playX,
      playY,
      playW,
      playH,
      artPx,
    };
  }

  const rng = new DressingRng(hashDressingSeed(ctxData.seed, ctxData.lairIndex, ctxData.roomId, reroll));

  // Build exclusion zones in art pixels using read-only SECTOR_OBS_* constants
  const {
    centerX,
    centerY,
    centerBufArt,
    doorBufArt,
    doorExclusions,
    propExclusions,
    obsExclusions,
  } = buildRoomExclusionZones(arena, artPx, ctxData);

  // Pick 1 theme set of 3–4 stamps for this room from the lair's pool
  const pool = [...LAIR_STAMP_POOLS[ctxData.lairIndex]];
  const themeSize = Math.min(pool.length, 3 + rng.int(2));
  const themeStamps: PixelStamp[] = [];
  while (themeStamps.length < themeSize && pool.length > 0) {
    const idx = rng.int(pool.length);
    const id = pool.splice(idx, 1)[0];
    themeStamps.push(STAMPS[id]);
  }

  // Decide room decal count
  let targetDecals: number;
  let alpha = ROOM_DRESSING_CONFIG.decalContrast;
  if (ctxData.roomRole === 'boss') {
    targetDecals = 1 + rng.int(ROOM_DRESSING_CONFIG.bossDecalsMax); // 1..3
    alpha *= 0.78; // extra restrained in boss sanctums
  } else if (ctxData.roomRole === 'spawn') {
    targetDecals = 1 + rng.int(ROOM_DRESSING_CONFIG.airlockDecalsMax); // 1..2
    alpha *= 0.85;
  } else {
    const span = Math.max(1, ROOM_DRESSING_CONFIG.decalsMax - ROOM_DRESSING_CONFIG.decalsMin + 1);
    targetDecals = ROOM_DRESSING_CONFIG.decalsMin + rng.int(span); // 4..8
  }

  // Ensure decals stay strictly inside the real play bounds
  fctx.save();
  fctx.beginPath();
  fctx.rect(playX, playY, playW, playH);
  fctx.clip();

  const placedRects: ArtRect[] = [];
  const wallInset = 4;

  for (let i = 0; i < targetDecals; i++) {
    const stamp = rng.pick(themeStamps);
    const flipX = rng.next() < 0.5;
    const flipY = rng.next() < 0.5;

    for (let attempt = 0; attempt < 48; attempt++) {
      const maxX = playX + playW - wallInset - stamp.w;
      const maxY = playY + playH - wallInset - stamp.h;
      const minX = playX + wallInset;
      const minY = playY + wallInset;
      if (maxX <= minX || maxY <= minY) break;

      const x = minX + rng.int(Math.max(1, maxX - minX));
      const y = minY + rng.int(Math.max(1, maxY - minY));
      const rect: ArtRect = { x0: x, y0: y, x1: x + stamp.w, y1: y + stamp.h };

      if (rectIntersectsCircle(rect, centerX, centerY, centerBufArt)) continue;
      if (doorExclusions.some((dr) => rectsOverlap(rect, dr, 0))) continue;
      if (propExclusions.some((pr) => rectIntersectsCircle(rect, pr.cx, pr.cy, pr.r))) continue;
      if (obsExclusions.some((ob) => rectsOverlap(rect, ob, 0))) continue;
      if (placedRects.some((pl) => rectsOverlap(rect, pl, 4))) continue;

      const stampAlpha = stamp.id === 'static_tear' ? alpha * 0.65 : alpha;
      drawStamp(fctx, stamp, x, y, flipX, flipY, ctxData.lairIndex, pal, stampAlpha);
      placedRects.push(rect);
      break;
    }
  }

  fctx.restore();

  // Build 1–2 sparse ambient emitters anchored strictly inside the outer 40–60 px border band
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
    const bandOffset = 22 + rng.int(26); // stays cleanly inside outer 40–60 px band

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

      // Keep vent/spark emitters clear of doorway corridors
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
      ledCount: 1 + rng.int(3), // 1–3 blinking amber LEDs
      blinkHz: 0.7 + rng.next() * 0.65, // strictly < 2 Hz (no strobe)
    });
  }

  return {
    seedKey,
    decalsPlaced: placedRects.length,
    emitters,
    playX,
    playY,
    playW,
    playH,
    artPx,
  };
}

/**
 * Renders tiny stepped ambient emitters strictly beneath props/obstacles/enemies/projectiles.
 * Hard-capped at ROOM_DRESSING_CONFIG.maxAmbientParticles live pixels per room.
 * In reduced motion mode, emitters freeze cleanly on one frame and sparks are suppressed.
 */
export function renderRoomDressingEmitters(
  ctx: CanvasRenderingContext2D,
  state: RoomDressingState | null,
  worldTime: number,
  lairIndex: 1 | 2 | 3,
  reducedMotion: boolean
): void {
  if (!state || !isRoomDressingEnabled() || state.emitters.length === 0) return;

  const px = state.artPx;
  const steppedTime = reducedMotion
    ? 0
    : Math.floor(worldTime * ROOM_DRESSING_CONFIG.ambientFps) / ROOM_DRESSING_CONFIG.ambientFps;

  let particlesLeft = ROOM_DRESSING_CONFIG.maxAmbientParticles;

  ctx.save();
  ctx.imageSmoothingEnabled = false;

  for (const em of state.emitters) {
    if (particlesLeft <= 0) break;

    if (em.kind === 'status_led') {
      // 1–3 slow blinking AMBER pixels (never red, strictly < 2 Hz)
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
      // Anchor grate shadow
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
      // Small dark wall seam bracket (always visible, subtle)
      ctx.fillStyle = '#0B1020';
      ctx.globalAlpha = 0.5;
      ctx.fillRect(em.x - px * 2, em.y, px * 4, px);

      // No sparks in reduced motion mode
      if (reducedMotion) continue;

      const burstPeriod = 4.2 + (em.seed % 15) * 0.1;
      const burstT = (steppedTime + em.phase) % burstPeriod;
      if (burstT > 0.34) continue; // brief single-pixel pop every few seconds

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
