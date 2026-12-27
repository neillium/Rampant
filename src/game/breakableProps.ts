/**
 * Gameplay-light breakable scrap props (walk-through, cosmetic shatter, rare tiny pickup).
 *
 * HARD RULES:
 *   - NEVER block movement, dashes, projectiles, line of sight, or enemy pathing.
 *   - Projectiles hitting a prop are NEVER consumed, deflected, or altered.
 *   - Only PLAYER sources break props (bullets, dash/blink/ram path, abilities/Supers).
 *   - Uses its OWN isolated seeded RNG stream derived from (seed, lairIndex, roomId, 'breakables').
 *   - Never edits sectorMap.ts or consumes from this.rng or any existing RNG stream.
 *   - Reuses buildRoomExclusionZones from roomDressing.ts (read-only).
 *   - Low-contrast pixel art on the arena art grid, 1px #0B1020 outline, zero red/rose, no soft glow.
 */

import {
  buildRoomExclusionZones,
  rectIntersectsCircle,
  rectsOverlap,
  type ArtRect,
  type DressingArenaRect,
  type DressingPaletteInput,
  type RoomDressingContext,
} from './roomDressing';

export const ROOM_PROPS_CONFIG = {
  enabled: true,
  perRoomMin: 2,
  perRoomMax: 5,
  bossRoomMax: 1,
  airlockMax: 2,
  bonusRoomMax: 0,
  crateHits: 2,
  dashHits: 1,
  dropChance: 0.08,
  hpDropWeight: 0.6,
  superDropWeight: 0.4,
  superNudgePct: 0.03,
  maxDropsPerRoom: 1,
  minSpacingPx: 60,
} as const;

export type BreakablePropKind = 'crate' | 'canister' | 'lamp';
export type BreakableHitSource = 'bullet' | 'dash' | 'ability';
export type BreakableDropKind = 'none' | 'hp' | 'super';

export interface BreakableProp {
  /** Deterministic stable ID (used in SavedRunSnapshot.brokenPropIds). */
  id: string;
  kind: BreakablePropKind;
  /** World CSS px center (bottom-anchored visual sits nicely around this point). */
  x: number;
  y: number;
  /** Hit radius in world CSS px (generous enough for shots/dashes to clip cleanly). */
  hitRadius: number;
  /** Remaining hits before breaking (0 = broken). */
  hp: number;
  maxHp: number;
  broken: boolean;
  /** Pre-rolled at room build time from isolated 'breakables' stream. */
  drop: BreakableDropKind;
  flipX: boolean;
  /** 1-frame white hit flash counter (decremented after render/tick). */
  flashFrames: number;
  /** Per-prop bullet dedupe (no Projectile interface edits required). */
  hitByRefs: WeakSet<object>;
  /** Decorative seed for debris/halo phase. */
  decorSeed: number;
}

export interface BreakableParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  drag: number;
  gravity: number;
  alpha: number;
}

export interface BreakableBreakEvent {
  propId: string;
  kind: BreakablePropKind;
  x: number;
  y: number;
  drop: BreakableDropKind;
}

export interface BreakableRoomState {
  seedKey: string;
  lairIndex: 1 | 2 | 3;
  roomId: number;
  isBossRoom: boolean;
  artPx: number;
  props: BreakableProp[];
  particles: BreakableParticle[];
  /** True if room was built while a dev reroll was active. */
  rerollCount: number;
}

export interface BreakableRoomBuildParams {
  arena: DressingArenaRect;
  artPx: number;
  ctxData: RoomDressingContext;
  isBonusRoom: boolean;
  brokenPropIds: ReadonlySet<string>;
}

// ==================== DEV-ONLY CONTROLS ====================
let devPropsEnabled = true;
let devRerollCounter = 0;
let devForceNextDrop: 'none' | 'hp' | 'super' = 'none';
let devForceDropToggle = 0;
let devKeysInitialized = false;
let devRevision = 0;
let devNotification: string | null = null;

function initDevPropKeys(): void {
  if (!import.meta.env.DEV || devKeysInitialized || typeof window === 'undefined') return;
  devKeysInitialized = true;
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    if (e.key === 'F6') {
      e.preventDefault();
      devPropsEnabled = !devPropsEnabled;
      devRevision += 1;
      devNotification = devPropsEnabled ? 'DEV: PROPS ON' : 'DEV: PROPS OFF';
    } else if (e.key === 'F4') {
      e.preventDefault();
      devRerollCounter += 1;
      devRevision += 1;
      devNotification = 'DEV: PROPS REROLLED';
    } else if (e.key === 'F10') {
      e.preventDefault();
      devForceDropToggle = (devForceDropToggle + 1) % 2;
      devForceNextDrop = devForceDropToggle === 1 ? 'hp' : 'super';
      devNotification =
        devForceNextDrop === 'hp' ? 'DEV: NEXT DROP +HP' : 'DEV: NEXT DROP +SUPER';
    }
  });
}

export function isBreakablePropsEnabled(): boolean {
  if (!ROOM_PROPS_CONFIG.enabled) return false;
  if (import.meta.env.DEV) {
    initDevPropKeys();
    return devPropsEnabled;
  }
  return true;
}

export function getBreakablePropsDevRevision(): number {
  if (!import.meta.env.DEV) return 0;
  initDevPropKeys();
  return devRevision;
}

export function getBreakablePropsDevReroll(): number {
  if (!import.meta.env.DEV) return 0;
  initDevPropKeys();
  return devRerollCounter;
}

export function consumeBreakablePropsDevNotification(): string | null {
  if (!import.meta.env.DEV) return null;
  initDevPropKeys();
  const msg = devNotification;
  devNotification = null;
  return msg;
}

// ==================== ISOLATED PRNG ====================
function hashBreakablesSeed(parts: Array<string | number>): number {
  const str = parts.join('|');
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

class BreakablesRng {
  private s: number;
  constructor(seed: number) {
    this.s = (seed >>> 0) || 1;
  }
  next(): number {
    this.s = (this.s + 0x6d2b79f5) >>> 0;
    let t = this.s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  int(maxExclusive: number): number {
    return maxExclusive <= 1 ? 0 : Math.floor(this.next() * maxExclusive);
  }
}

// ==================== PIXEL ART SPRITES ====================
// Legend:
//   . = transparent
//   o = #0B1020 dark outline
//   d = dark body tone (from active arena palette)
//   m = mid body tone (from active arena palette)
//   l = subtle highlight edge
//   a = lair flavor accent (copper/amber L1, cryo L2, wear/violet L3 — never red)
//   c = pale cryo blue (canister window / mist tint)
//   g = muted amber lamp glass (#D99B38 — never red)
//   h = bright amber lamp core (#F0C66B — never red)
//   s = crack / scorch dark groove

const SPRITE_CRATE_INTACT: readonly string[] = [
  '.oooooooooooooo.',
  'olllllllllllllmo',
  'olmmmmmmmmmmmmdo',
  'omdooooooooooomo',
  'omomddddddddmomo',
  'omomdmmammmmdomo',
  'omomdmamamamdomo',
  'omomdmmammmmdomo',
  'omomdmmmmmmmdomo',
  'omomdaammmamdomo',
  'omomdmmmmmmmdomo',
  'omomddddddddmomo',
  'omdooooooooooomo',
  'oddddddddddddddo',
  'oooddddddddddooo',
  '.oooooooooooooo.',
];

const SPRITE_CRATE_CRACKED: readonly string[] = [
  '.oooooooooooooo.',
  'olllllsoooolllmo',
  'olmmmmsdmmmmmmdo',
  'omdoooosooooommo',
  'omomdddsddddmomo',
  'omomdmmssmmmdomo',
  'omomdmamssamdomo',
  'omomdmmmsmmmdomo',
  'omomdmmmsmsmdomo',
  'omomdaamsmsamomo',
  'omomdmmmsdmmmdmo',
  'omomddddsdddmomo',
  'omdooooosoooommo',
  'oddddddddddddddo',
  'oooddddddddddooo',
  '.oooooooooooooo.',
];

const SPRITE_CRATE_DEBRIS: readonly string[] = [
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '..ooo...........',
  '.odamo....oo....',
  '..ooo...ooddo...',
  '....oo..ommdo...',
  '...oddo..ooo..o.',
  '...oaoo......odo',
  '....oo..ooo..oo.',
  '.......odddo....',
  '........ooo.....',
  '................',
];

const SPRITE_CANISTER_INTACT: readonly string[] = [
  '..oooooo..',
  '.oallllao.',
  'ommmmmmmmo',
  'oddddddddo',
  'omccccccmo',
  'omccllccmo',
  'omccccccmo',
  'oddddddddo',
  'ommmmmmmmo',
  'omdaaaadmo',
  'ommmmmmmmo',
  'oddddddddo',
  'ommmmmmmdo',
  'oddddddddo',
  '.oddddddo.',
  '..oooooo..',
];

const SPRITE_CANISTER_DEBRIS: readonly string[] = [
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..oo..cc..',
  '.oddo.ccc.',
  'omccmdcco.',
  '.ocddo.cc.',
  '..ooo..c..',
  '..........',
  '..........',
  '..........',
];

const SPRITE_LAMP_INTACT: readonly string[] = [
  '.oooo.',
  'oghhgo',
  'oghhgo',
  'oggggo',
  '.oooo.',
  '..oa..',
  '..om..',
  '..od..',
  '..om..',
  '..od..',
  '..om..',
  '..od..',
  '..om..',
  '..od..',
  '..om..',
  '..od..',
  '..om..',
  '..od..',
  '.odmo.',
  'odmmdo',
  'oddddo',
  '.oooo.',
];

const SPRITE_LAMP_STUMP: readonly string[] = [
  '......',
  '......',
  '......',
  '......',
  '......',
  '......',
  '......',
  '......',
  '......',
  '......',
  '......',
  '......',
  '......',
  '..oo..',
  '.odmo.',
  '..od..',
  '..om..',
  '..od..',
  '.odmo.',
  'odmmdo',
  'oddddo',
  '.oooo.',
];

const SPRITE_LAMP_GLASS_DEBRIS: readonly string[] = [
  '......',
  '..g...',
  'h...g.',
  '.g.h..',
];

// ==================== HELPERS ====================
function getKindSizeArt(kind: BreakablePropKind): { w: number; h: number } {
  if (kind === 'crate') return { w: 16, h: 16 };
  if (kind === 'canister') return { w: 10, h: 16 };
  return { w: 6, h: 22 };
}

function getKindHitRadius(kind: BreakablePropKind, artPx: number): number {
  if (kind === 'crate') return 9.5 * artPx;
  if (kind === 'canister') return 7.5 * artPx;
  return 7 * artPx;
}

function pickPropKind(lairIndex: 1 | 2 | 3, rng: BreakablesRng): BreakablePropKind {
  const r = rng.next();
  if (lairIndex === 1) {
    // Copper/amber favored
    if (r < 0.44) return 'crate';
    if (r < 0.78) return 'lamp';
    return 'canister';
  }
  if (lairIndex === 2) {
    // Cryo favored
    if (r < 0.5) return 'canister';
    if (r < 0.8) return 'crate';
    return 'lamp';
  }
  // Lair 3: wear and violet
  if (r < 0.4) return 'crate';
  if (r < 0.74) return 'lamp';
  return 'canister';
}

function rollDropOutcome(
  seed: number,
  lairIndex: 1 | 2 | 3,
  roomId: number,
  propId: string,
  reroll: number,
  isBossRoom: boolean
): BreakableDropKind {
  if (isBossRoom) return 'none';
  const rng = new BreakablesRng(
    hashBreakablesSeed([seed >>> 0, lairIndex, roomId, propId, 'drop', 'breakables', reroll])
  );
  if (rng.next() >= ROOM_PROPS_CONFIG.dropChance) return 'none';
  const totalWeight = ROOM_PROPS_CONFIG.hpDropWeight + ROOM_PROPS_CONFIG.superDropWeight;
  if (totalWeight <= 0) return 'none';
  return rng.next() * totalWeight < ROOM_PROPS_CONFIG.hpDropWeight ? 'hp' : 'super';
}

function getLairAccent(lairIndex: 1 | 2 | 3): string {
  if (lairIndex === 1) return '#9E7B3B'; // muted copper/amber
  if (lairIndex === 2) return '#6FA3B8'; // muted cryo blue
  return '#7C6BD6'; // muted violet static
}

function distSqPointToSegment(
  px: number,
  py: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number
): number {
  const vx = x1 - x0;
  const vy = y1 - y0;
  const lenSq = vx * vx + vy * vy;
  if (lenSq <= 0.0001) {
    const dx = px - x0;
    const dy = py - y0;
    return dx * dx + dy * dy;
  }
  const t = Math.max(0, Math.min(1, ((px - x0) * vx + (py - y0) * vy) / lenSq));
  const nx = x0 + vx * t;
  const ny = y0 + vy * t;
  const dx = px - nx;
  const dy = py - ny;
  return dx * dx + dy * dy;
}

// ==================== ROOM BUILD ====================
export function buildBreakablePropsForRoom(params: BreakableRoomBuildParams): BreakableRoomState {
  const { arena, artPx, ctxData, isBonusRoom, brokenPropIds } = params;
  const reroll = import.meta.env.DEV ? devRerollCounter : 0;
  const isBossRoom = ctxData.roomRole === 'boss';
  const seedKey = `${ctxData.seed >>> 0}|${ctxData.lairIndex}|${ctxData.roomId}|${reroll}`;

  if (!isBreakablePropsEnabled()) {
    return {
      seedKey,
      lairIndex: ctxData.lairIndex,
      roomId: ctxData.roomId,
      isBossRoom,
      artPx,
      props: [],
      particles: [],
      rerollCount: reroll,
    };
  }

  const rng = new BreakablesRng(
    hashBreakablesSeed([ctxData.seed >>> 0, ctxData.lairIndex, ctxData.roomId, 'breakables', reroll])
  );

  // Determine target prop count by room role
  let targetCount = 0;
  if (isBonusRoom) {
    targetCount = ROOM_PROPS_CONFIG.bonusRoomMax;
  } else if (isBossRoom) {
    targetCount = rng.int(ROOM_PROPS_CONFIG.bossRoomMax + 1); // 0..1
  } else if (ctxData.roomRole === 'spawn') {
    targetCount = rng.int(ROOM_PROPS_CONFIG.airlockMax + 1); // 0..2
  } else {
    const span = Math.max(1, ROOM_PROPS_CONFIG.perRoomMax - ROOM_PROPS_CONFIG.perRoomMin + 1);
    targetCount = ROOM_PROPS_CONFIG.perRoomMin + rng.int(span); // 2..5
  }

  if (targetCount <= 0) {
    return {
      seedKey,
      lairIndex: ctxData.lairIndex,
      roomId: ctxData.roomId,
      isBossRoom,
      artPx,
      props: [],
      particles: [],
      rerollCount: reroll,
    };
  }

  const {
    centerX,
    centerY,
    centerBufArt,
    doorExclusions,
    propExclusions,
    obsExclusions,
  } = buildRoomExclusionZones(arena, artPx, ctxData);

  // Inner playable wall inset in art px (matches arena wall framing cleanly)
  const wallInset = 18;
  const playMinX = arena.x / artPx + wallInset;
  const playMinY = arena.y / artPx + wallInset;
  const playMaxX = (arena.x + arena.w) / artPx - wallInset;
  const playMaxY = (arena.y + arena.h) / artPx - wallInset;
  const minSpacingSq = ROOM_PROPS_CONFIG.minSpacingPx * ROOM_PROPS_CONFIG.minSpacingPx;

  const props: BreakableProp[] = [];
  let dropsAssigned = 0;

  // Build candidate anchor zones near walls and corners
  const bandArt = Math.max(18, Math.min(44, Math.min(arena.w, arena.h) * 0.14 / artPx));
  const sides = ['top', 'bottom', 'left', 'right', 'corner'] as const;

  for (let i = 0; i < targetCount; i++) {
    const kind = pickPropKind(ctxData.lairIndex, rng);
    const sizeArt = getKindSizeArt(kind);
    const hw = sizeArt.w * 0.5;
    const hh = sizeArt.h * 0.5;

    for (let attempt = 0; attempt < 56; attempt++) {
      const zone = sides[rng.int(sides.length)];
      let cx = playMinX;
      let cy = playMinY;

      const spanW = Math.max(8, playMaxX - playMinX - sizeArt.w);
      const spanH = Math.max(8, playMaxY - playMinY - sizeArt.h);

      if (zone === 'corner') {
        const right = rng.next() < 0.5;
        const bottom = rng.next() < 0.5;
        const jx = rng.next() * Math.min(bandArt, spanW * 0.35);
        const jy = rng.next() * Math.min(bandArt, spanH * 0.35);
        cx = right ? playMaxX - hw - jx : playMinX + hw + jx;
        cy = bottom ? playMaxY - hh - jy : playMinY + hh + jy;
      } else if (zone === 'top') {
        cx = playMinX + hw + rng.next() * spanW;
        cy = playMinY + hh + rng.next() * Math.min(bandArt, spanH * 0.35);
      } else if (zone === 'bottom') {
        cx = playMinX + hw + rng.next() * spanW;
        cy = playMaxY - hh - rng.next() * Math.min(bandArt, spanH * 0.35);
      } else if (zone === 'left') {
        cx = playMinX + hw + rng.next() * Math.min(bandArt, spanW * 0.35);
        cy = playMinY + hh + rng.next() * spanH;
      } else {
        cx = playMaxX - hw - rng.next() * Math.min(bandArt, spanW * 0.35);
        cy = playMinY + hh + rng.next() * spanH;
      }

      const rect: ArtRect = { x0: cx - hw, y0: cy - hh, x1: cx + hw, y1: cy + hh };

      if (rectIntersectsCircle(rect, centerX, centerY, centerBufArt)) continue;
      if (doorExclusions.some((dr) => rectsOverlap(rect, dr, 2))) continue;
      if (propExclusions.some((pr) => rectIntersectsCircle(rect, pr.cx, pr.cy, pr.r + 4))) continue;
      if (obsExclusions.some((ob) => rectsOverlap(rect, ob, 3))) continue;

      const worldX = Math.round(cx * artPx);
      const worldY = Math.round(cy * artPx);
      let tooClose = false;
      for (const existing of props) {
        const dx = existing.x - worldX;
        const dy = existing.y - worldY;
        if (dx * dx + dy * dy < minSpacingSq) {
          tooClose = true;
          break;
        }
      }
      if (tooClose) continue;

      const propId = `L${ctxData.lairIndex}_R${ctxData.roomId}_P${i}`;
      let drop = rollDropOutcome(
        ctxData.seed,
        ctxData.lairIndex,
        ctxData.roomId,
        propId,
        reroll,
        isBossRoom
      );
      if (drop !== 'none') {
        if (dropsAssigned >= ROOM_PROPS_CONFIG.maxDropsPerRoom) {
          drop = 'none';
        } else {
          dropsAssigned += 1;
        }
      }

      const maxHp = kind === 'crate' ? ROOM_PROPS_CONFIG.crateHits : 1;
      const alreadyBroken = reroll === 0 && brokenPropIds.has(propId);

      props.push({
        id: propId,
        kind,
        x: worldX,
        y: worldY,
        hitRadius: getKindHitRadius(kind, artPx),
        hp: alreadyBroken ? 0 : maxHp,
        maxHp,
        broken: alreadyBroken,
        drop: alreadyBroken ? 'none' : drop,
        flipX: rng.next() < 0.5,
        flashFrames: 0,
        hitByRefs: new WeakSet<object>(),
        decorSeed: Math.floor(rng.next() * 100000),
      });
      break;
    }
  }

  return {
    seedKey,
    lairIndex: ctxData.lairIndex,
    roomId: ctxData.roomId,
    isBossRoom,
    artPx,
    props,
    particles: [],
    rerollCount: reroll,
  };
}

// ==================== PARTICLES ====================
function spawnPropChips(state: BreakableRoomState, prop: BreakableProp, count: number): void {
  const px = state.artPx;
  const color =
    prop.kind === 'canister' ? '#9FD8E8' : prop.kind === 'lamp' ? '#F0C66B' : '#94A3B8';
  for (let i = 0; i < count; i++) {
    const ang = (Math.random() - 0.5) * Math.PI * 2;
    const spd = 28 + Math.random() * 58;
    state.particles.push({
      x: prop.x + (Math.random() - 0.5) * 6,
      y: prop.y + (Math.random() - 0.5) * 6,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 16,
      size: px,
      life: 0.24 + Math.random() * 0.16,
      maxLife: 0.4,
      color: i === 0 ? '#ECE6D4' : color,
      drag: 0.9,
      gravity: 110,
      alpha: 0.85,
    });
  }
}

function spawnPropBreakBurst(state: BreakableRoomState, prop: BreakableProp): void {
  const px = state.artPx;
  const accent = getLairAccent(state.lairIndex);

  if (prop.kind === 'crate') {
    // 6–10 pixel splinters + 1–2 spark pixels
    const splinters = 6 + Math.floor(Math.random() * 5);
    for (let i = 0; i < splinters; i++) {
      const ang = (i / splinters) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
      const spd = 48 + Math.random() * 84;
      state.particles.push({
        x: prop.x + (Math.random() - 0.5) * 10,
        y: prop.y + (Math.random() - 0.5) * 8,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 24,
        size: i % 3 === 0 ? px * 2 : px,
        life: 0.36 + Math.random() * 0.26,
        maxLife: 0.62,
        color: i % 3 === 0 ? accent : i % 2 === 0 ? '#64748B' : '#334155',
        drag: 0.9,
        gravity: 150,
        alpha: 0.85,
      });
    }
    const sparks = 1 + Math.floor(Math.random() * 2);
    for (let i = 0; i < sparks; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 85 + Math.random() * 65;
      state.particles.push({
        x: prop.x,
        y: prop.y - 4,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 18,
        size: px,
        life: 0.2 + Math.random() * 0.1,
        maxLife: 0.3,
        color: '#ECE6D4',
        drag: 0.88,
        gravity: 60,
        alpha: 0.92,
      });
    }
    return;
  }

  if (prop.kind === 'canister') {
    // 4–8 cosmetic pale-blue mist pixel particles drifting & fading over ~1.5 s
    const mistCount = 4 + Math.floor(Math.random() * 5);
    for (let i = 0; i < mistCount; i++) {
      const ang = (i / mistCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.6;
      const spd = 16 + Math.random() * 28;
      const life = 1.25 + Math.random() * 0.45;
      state.particles.push({
        x: prop.x + (Math.random() - 0.5) * 8,
        y: prop.y - 2 + (Math.random() - 0.5) * 8,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 10,
        size: i % 2 === 0 ? px * 2 : px * 3,
        life,
        maxLife: life,
        color: i % 3 === 0 ? '#BAE6FD' : '#9FD8E8',
        drag: 0.96,
        gravity: -8,
        alpha: 0.42,
      });
    }
    return;
  }

  // Lamp post: amber lamp shatters in a few spark pixels
  const sparks = 5 + Math.floor(Math.random() * 3);
  for (let i = 0; i < sparks; i++) {
    const ang = -Math.PI * 0.85 + Math.random() * Math.PI * 1.7;
    const spd = 50 + Math.random() * 80;
    state.particles.push({
      x: prop.x + (Math.random() - 0.5) * 4,
      y: prop.y - 16 * px * 0.5,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 20,
      size: px,
      life: 0.24 + Math.random() * 0.2,
      maxLife: 0.44,
      color: i % 2 === 0 ? '#F0C66B' : i === 1 ? '#ECE6D4' : '#D99B38',
      drag: 0.9,
      gravity: 135,
      alpha: 0.9,
    });
  }
}

// ==================== HIT TESTS (NON-BLOCKING) ====================
function applyHitToProp(
  state: BreakableRoomState,
  prop: BreakableProp,
  source: BreakableHitSource,
  sourceRef?: object
): BreakableBreakEvent | null {
  if (prop.broken) return null;
  if (source === 'bullet' && sourceRef) {
    if (prop.hitByRefs.has(sourceRef)) return null;
    prop.hitByRefs.add(sourceRef);
  }

  const dmg =
    source === 'bullet'
      ? 1
      : prop.kind === 'crate'
      ? Math.max(1, Math.ceil(prop.maxHp / Math.max(1, ROOM_PROPS_CONFIG.dashHits)))
      : 1;

  prop.hp = Math.max(0, prop.hp - dmg);
  prop.flashFrames = 1;

  if (prop.hp > 0) {
    spawnPropChips(state, prop, 3);
    return null;
  }

  prop.broken = true;
  spawnPropBreakBurst(state, prop);

  let finalDrop = prop.drop;
  if (import.meta.env.DEV && devForceNextDrop !== 'none') {
    finalDrop = devForceNextDrop;
    devForceNextDrop = 'none';
  }
  prop.drop = 'none';

  return {
    propId: prop.id,
    kind: prop.kind,
    x: prop.x,
    y: prop.y,
    drop: finalDrop,
  };
}

export function hitBreakablesCircle(
  state: BreakableRoomState | null,
  x: number,
  y: number,
  radius: number,
  source: BreakableHitSource,
  sourceRef?: object
): BreakableBreakEvent[] {
  if (!state || !isBreakablePropsEnabled() || state.props.length === 0) return [];
  const events: BreakableBreakEvent[] = [];
  for (const prop of state.props) {
    if (prop.broken) continue;
    const dx = prop.x - x;
    const dy = prop.y - y;
    const rr = prop.hitRadius + radius;
    if (dx * dx + dy * dy <= rr * rr) {
      const ev = applyHitToProp(state, prop, source, sourceRef);
      if (ev) events.push(ev);
    }
  }
  return events;
}

export function hitBreakablesSegment(
  state: BreakableRoomState | null,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  radius: number,
  source: BreakableHitSource,
  sourceRef?: object
): BreakableBreakEvent[] {
  if (!state || !isBreakablePropsEnabled() || state.props.length === 0) return [];
  const events: BreakableBreakEvent[] = [];
  for (const prop of state.props) {
    if (prop.broken) continue;
    const rr = prop.hitRadius + radius;
    if (distSqPointToSegment(prop.x, prop.y, x0, y0, x1, y1) <= rr * rr) {
      const ev = applyHitToProp(state, prop, source, sourceRef);
      if (ev) events.push(ev);
    }
  }
  return events;
}

export function anyPropFlashedOnHit(state: BreakableRoomState | null): boolean {
  if (!state) return false;
  return state.props.some((p) => p.flashFrames > 0);
}

// ==================== UPDATE ====================
export function updateBreakableProps(
  state: BreakableRoomState | null,
  dt: number,
  reducedMotion: boolean
): void {
  if (!state || state.particles.length === 0) return;

  for (let i = state.particles.length - 1; i >= 0; i--) {
    const pt = state.particles[i];
    pt.life -= dt;
    if (pt.life <= 0) {
      state.particles.splice(i, 1);
      continue;
    }
    if (!reducedMotion) {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= Math.pow(pt.drag, dt * 60);
      pt.vy = pt.vy * Math.pow(pt.drag, dt * 60) + pt.gravity * dt;
    }
  }
}

// ==================== RENDER ====================
function drawSprite(
  ctx: CanvasRenderingContext2D,
  rows: readonly string[],
  cx: number,
  cy: number,
  artPx: number,
  flipX: boolean,
  whiteFlash: boolean,
  lairIndex: 1 | 2 | 3,
  pal: DressingPaletteInput,
  alpha: number
): void {
  const h = rows.length;
  const w = rows[0]?.length ?? 0;
  const ox = Math.round(cx - (w * artPx) * 0.5);
  const oy = Math.round(cy - (h * artPx) * 0.5);
  const accent = getLairAccent(lairIndex);

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.globalAlpha = alpha;

  for (let sy = 0; sy < h; sy++) {
    const row = rows[sy];
    for (let sx = 0; sx < w; sx++) {
      const ch = row[sx];
      if (ch === '.') continue;
      const dx = flipX ? w - 1 - sx : sx;

      let color: string;
      if (whiteFlash) {
        color = '#ECE6D4';
      } else {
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
          case 'c':
            color = '#7EB2C4'; // muted pale cryo blue
            break;
          case 'g':
            color = '#C99032'; // muted amber lamp glass (not red)
            break;
          case 'h':
            color = '#E8BE63'; // warm amber lamp core (not red)
            break;
          case 's':
            color = pal.outline;
            break;
          default:
            continue;
        }
      }

      ctx.fillStyle = color;
      ctx.fillRect(ox + dx * artPx, oy + sy * artPx, artPx, artPx);
    }
  }

  ctx.restore();
}

export function renderBreakableProps(
  ctx: CanvasRenderingContext2D,
  state: BreakableRoomState | null,
  worldTime: number,
  pal: DressingPaletteInput,
  reducedMotion: boolean
): void {
  if (!state || !isBreakablePropsEnabled()) return;

  const px = state.artPx;
  ctx.save();
  ctx.imageSmoothingEnabled = false;

  for (const prop of state.props) {
    const flash = prop.flashFrames > 0;
    if (prop.flashFrames > 0) {
      prop.flashFrames -= 1;
    }

    if (prop.broken) {
      if (prop.kind === 'crate') {
        drawSprite(ctx, SPRITE_CRATE_DEBRIS, prop.x, prop.y, px, prop.flipX, false, state.lairIndex, pal, 0.56);
      } else if (prop.kind === 'canister') {
        drawSprite(ctx, SPRITE_CANISTER_DEBRIS, prop.x, prop.y, px, prop.flipX, false, state.lairIndex, pal, 0.58);
      } else {
        drawSprite(ctx, SPRITE_LAMP_STUMP, prop.x, prop.y, px, prop.flipX, false, state.lairIndex, pal, 0.72);
        drawSprite(ctx, SPRITE_LAMP_GLASS_DEBRIS, prop.x + (prop.flipX ? -4 : 4), prop.y + 8 * px, px, prop.flipX, false, state.lairIndex, pal, 0.5);
      }
      continue;
    }

    // Subtle grounding shadow (flat hard pixels, no blur/gradient)
    ctx.fillStyle = '#0B1020';
    ctx.globalAlpha = 0.28;
    const sw = prop.kind === 'crate' ? 14 * px : prop.kind === 'canister' ? 8 * px : 6 * px;
    const syOff = prop.kind === 'lamp' ? 10 * px : 7 * px;
    ctx.fillRect(Math.round(prop.x - sw * 0.5), Math.round(prop.y + syOff), sw, px * 2);

    if (prop.kind === 'lamp' && !flash) {
      // Tiny stepped amber pixel halo (zero soft glow, zero red)
      const pulse = reducedMotion ? 1 : Math.floor((worldTime * 2 + prop.decorSeed) % 3) === 0 ? 0.26 : 0.18;
      const hx = Math.round(prop.x);
      const hy = Math.round(prop.y - 8.5 * px);
      ctx.fillStyle = '#E8BE63';
      ctx.globalAlpha = pulse;
      ctx.fillRect(hx - px * 5, hy - px, px * 2, px * 2);
      ctx.fillRect(hx + px * 3, hy - px, px * 2, px * 2);
      ctx.fillRect(hx - px, hy - px * 5, px * 2, px * 2);
      ctx.fillRect(hx - px * 3, hy - px * 3, px, px);
      ctx.fillRect(hx + px * 2, hy - px * 3, px, px);
      ctx.fillRect(hx - px * 3, hy + px * 2, px, px);
      ctx.fillRect(hx + px * 2, hy + px * 2, px, px);
    }

    if (prop.kind === 'crate') {
      const sprite = prop.hp < prop.maxHp ? SPRITE_CRATE_CRACKED : SPRITE_CRATE_INTACT;
      drawSprite(ctx, sprite, prop.x, prop.y, px, prop.flipX, flash, state.lairIndex, pal, 0.86);
    } else if (prop.kind === 'canister') {
      drawSprite(ctx, SPRITE_CANISTER_INTACT, prop.x, prop.y, px, prop.flipX, flash, state.lairIndex, pal, 0.86);
    } else {
      drawSprite(ctx, SPRITE_LAMP_INTACT, prop.x, prop.y, px, prop.flipX, flash, state.lairIndex, pal, 0.88);
    }
  }

  // Render cosmetic splinters, sparks, and pale-blue mist puffs
  for (const pt of state.particles) {
    const frac = Math.max(0, pt.life / Math.max(0.01, pt.maxLife));
    ctx.fillStyle = pt.color;
    ctx.globalAlpha = pt.alpha * frac;
    ctx.fillRect(Math.round(pt.x / px) * px, Math.round(pt.y / px) * px, pt.size, pt.size);
  }

  ctx.restore();
}
