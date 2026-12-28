/**
 * Visual-only Low-Gravity Drift room atmosphere and feedback layer.
 *
 * HARD RULES:
 *   - Purely cosmetic: reads existing state/displacement only; never modifies gameplay,
 *     lowGravDriftVx/Vy, getKnockbackScale (2.85x), shard bonus, spawns, damage, hitboxes,
 *     muzzle anchors, or sectorMap.ts.
 *   - Uses its OWN isolated seeded RNG stream derived from
 *     (seed, lairIndex, roomId, 'low_gravity_visuals').
 *   - One art pixel grid (artPx, default 2), small palette (#0B1020 outline, dark navy,
 *     #7C3AED, #C084FC lavender accent, #E9D5FF pale violet, #ECE6D4 near-white),
 *     zero red, zero gradients, zero blur, zero anti-aliasing, zero screen-wide vignette.
 *   - No flicker faster than 3 steps/sec. Reduced motion freezes debris and trails.
 *   - Live animated pixel count capped strictly at <= 30.
 */

import {
  getDoorRect,
  SECTOR_DOOR_DEPTH,
  SECTOR_DOOR_WIDTH,
  type Direction,
  type LairIndex,
} from './sectorMap';

export const LOW_GRAVITY_VISUAL_CONFIG = {
  /** Minimum floating pixel debris pieces in a Low-Gravity Drift room. */
  debrisMin: 8,
  /** Maximum floating pixel debris pieces in a Low-Gravity Drift room. */
  debrisMax: 14,
  /** Vertical drop offset (CSS px) for detached hovering entity shadows. */
  shadowOffsetPx: 8,
  /** Maximum length (CSS px) for player drift streaks opposite lowGravDriftVx/Vy. */
  streakMaxLen: 22,
  /** Number of horizontal drifting dust shear-line bands across the floor (2..3). */
  shearLineCount: 3,
  /** Master visual toggle for Low-Gravity Drift room effects. */
  enabled: true,
} as const;

const MAX_ANIMATED_PIXELS = 30;
const ENTRY_LIFT_DURATION_SEC = 0.8;
const AURA_ENTRY_LINE = 'SUBSTITUTING GRAVITY. HOLD ONTO THE FLOOR.';
const AURA_LINE_DURATION_SEC = 3.0;
const AURA_TYPE_DURATION_SEC = 1.15;
const BOB_STEP_FPS = 2.5; // <= 3 steps/sec

// Palette: strictly lavender/violet/near-white/dark-navy — ZERO red
const PAL = {
  outline: '#0B1020',
  navyDark: '#12162B',
  slateNavy: '#252B4A',
  violetDeep: '#7C3AED',
  lavender: '#C084FC',
  paleViolet: '#E9D5FF',
  nearWhite: '#ECE6D4',
} as const;

type DebrisKind = 'bolt' | 'plate_shard' | 'cable_bit' | 'rivet' | 'tool';

interface FloatingDebrisItem {
  kind: DebrisKind;
  variant: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  heightTier: 0 | 1 | 2;
  bobPhase: number;
}

interface ShearBand {
  y: number;
  speed: number;
  dir: 1 | -1;
  alpha: number;
  dots: Array<{ x: number; light: boolean }>;
}

interface KnockbackTrailEvent {
  enemyId: number;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  age: number;
  maxAge: number;
}

export interface LowGravityRoomContext {
  seed: number;
  lairIndex: LairIndex;
  roomId: number;
  doors: Partial<Record<Direction, number>>;
  arena: { x: number; y: number; w: number; h: number };
  artPx: number;
}

interface LowGravityRoomState {
  key: string;
  arena: { x: number; y: number; w: number; h: number };
  artPx: number;
  debris: FloatingDebrisItem[];
  shearBands: ShearBand[];
  staticCanvas: HTMLCanvasElement | null;
  entryElapsed: number;
  animTime: number;
  auraTimer: number;
  knockbacks: KnockbackTrailEvent[];
  lastKnockbackAtByEnemy: Map<number, number>;
}

// Separate deterministic PRNG (Mulberry32)
function hashLowGravSeed(
  seed: number,
  lairIndex: number,
  roomId: number,
  tag: string
): number {
  let h = 2166136261 ^ (seed >>> 0);
  h = Math.imul(h ^ (lairIndex | 0), 16777619);
  h = Math.imul(h ^ (roomId | 0), 16777619);
  for (let i = 0; i < tag.length; i++) {
    h ^= tag.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createStreamRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Pre-baked debris offscreen sprite cache (1 art-px grid, #0B1020 outline)
const debrisSpriteCache = new Map<string, HTMLCanvasElement>();

const DEBRIS_MAPS: Record<DebrisKind, readonly string[]> = {
  bolt: [
    '..oo..',
    '.oLLo.',
    'oLWWLo',
    '.oSSo.',
    '..oDo.',
    '..oo..',
  ],
  plate_shard: [
    '.ooo...',
    'oLWWo..',
    'oSSLLo.',
    'oDDSSo.',
    '.oooo..',
  ],
  cable_bit: [
    '..ooo..',
    '.oVVVo.',
    'oSo.oLo',
    '.oo..oo',
  ],
  rivet: [
    '.oo.',
    'oLLo',
    'oDSo',
    '.oo.',
  ],
  tool: [
    '.oo..oo.',
    'oLWoWWLo',
    '.ooSSoo.',
    '..oDSo..',
    '..oDSo..',
    '..oooo..',
  ],
};

function getDebrisSprite(kind: DebrisKind, variant: number, artPx: number): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const key = `${kind}|${variant % 2}|${artPx}`;
  const cached = debrisSpriteCache.get(key);
  if (cached) return cached;

  const rows = DEBRIS_MAPS[kind];
  const h = rows.length;
  const w = rows[0]?.length ?? 0;
  const canvas = document.createElement('canvas');
  canvas.width = w * artPx;
  canvas.height = h * artPx;
  const c = canvas.getContext('2d');
  if (!c) return null;
  c.imageSmoothingEnabled = false;

  const accent = variant % 2 === 0 ? PAL.lavender : PAL.paleViolet;
  for (let y = 0; y < h; y++) {
    const row = rows[y];
    for (let x = 0; x < w; x++) {
      const ch = row[x];
      if (ch === '.') continue;
      let col: string = PAL.outline;
      if (ch === 'D') col = PAL.navyDark;
      else if (ch === 'S') col = PAL.slateNavy;
      else if (ch === 'V') col = PAL.violetDeep;
      else if (ch === 'L') col = accent;
      else if (ch === 'W') col = PAL.nearWhite;
      c.fillStyle = col;
      c.fillRect(x * artPx, y * artPx, artPx, artPx);
    }
  }
  debrisSpriteCache.set(key, canvas);
  return canvas;
}

// Dev-only override state (Shift+G cycles forced Low-Gravity look on current room)
let devForceLowGrav = false;
let devControlsInitialized = false;
let devPendingToast: string | null = null;
let devToggleSeq = 0;

function initDevControls(): void {
  if (!import.meta.env.DEV || devControlsInitialized || typeof window === 'undefined') return;
  devControlsInitialized = true;
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    if (e.shiftKey && (e.code === 'KeyG' || e.key === 'G')) {
      e.preventDefault();
      devForceLowGrav = !devForceLowGrav;
      devToggleSeq += 1;
      devPendingToast = `LOW-G VISUAL: ${devForceLowGrav ? 'ON' : 'OFF'}`;
      if (devForceLowGrav && activeState) {
        activeState.entryElapsed = 0;
        activeState.auraTimer = AURA_LINE_DURATION_SEC;
      }
    }
  });
}

export function isDevForceLowGravityActive(): boolean {
  if (!import.meta.env.DEV) return false;
  initDevControls();
  return devForceLowGrav;
}

export function consumeLowGravDevNotification(): string | null {
  if (!import.meta.env.DEV) return null;
  initDevControls();
  const msg = devPendingToast;
  devPendingToast = null;
  return msg;
}

export function getLowGravDevToggleSeq(): number {
  return import.meta.env.DEV ? devToggleSeq : 0;
}

// Ephemeral visual-only room state
let activeState: LowGravityRoomState | null = null;

function isNearDoor(
  x: number,
  y: number,
  ctxData: LowGravityRoomContext,
  pad: number
): boolean {
  for (const dir of ['north', 'south', 'east', 'west'] as Direction[]) {
    if (ctxData.doors[dir] === undefined) continue;
    const r = getDoorRect(ctxData.arena, dir, SECTOR_DOOR_WIDTH, SECTOR_DOOR_DEPTH);
    if (
      x >= r.x - pad &&
      x <= r.x + r.w + pad &&
      y >= r.y - pad &&
      y <= r.y + r.h + pad
    ) {
      return true;
    }
  }
  return false;
}

function bakeStaticLowGravLayer(
  ctxData: LowGravityRoomContext,
  rng: () => number
): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const { arena, artPx } = ctxData;
  const pad = 8;
  const cw = Math.max(16, Math.round(arena.w + pad * 2));
  const ch = Math.max(16, Math.round(arena.h + pad * 2));
  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const c = canvas.getContext('2d');
  if (!c) return null;
  c.imageSmoothingEnabled = false;

  const snap = (v: number) => Math.round(v / artPx) * artPx;
  const toLocalX = (wx: number) => snap(wx - arena.x + pad);
  const toLocalY = (wy: number) => snap(wy - arena.y + pad);

  // 1. Misaligned floor plate seams + thin lavender under-glow in select gaps
  const seamCount = 6 + Math.floor(rng() * 3); // 6..8 seams
  for (let i = 0; i < seamCount; i++) {
    const wx = arena.x + 36 + rng() * Math.max(40, arena.w - 110);
    const wy = arena.y + 36 + rng() * Math.max(40, arena.h - 100);
    if (isNearDoor(wx, wy, ctxData, 42)) continue;

    const lx = toLocalX(wx);
    const ly = toLocalY(wy);
    const plateW = snap(26 + rng() * 34);
    const plateH = snap(18 + rng() * 24);
    const shiftX = rng() < 0.5 ? artPx : -artPx;

    // Dark recessed gap shadow around misaligned plate edge
    c.globalAlpha = 0.42;
    c.fillStyle = PAL.outline;
    c.fillRect(lx, ly, plateW, artPx);
    c.fillRect(lx + shiftX, ly + plateH, plateW, artPx);
    c.fillRect(lx, ly, artPx, Math.floor(plateH * 0.6));

    // Thin lavender under-glow line in ~half of the gaps (no blur/gradients)
    if (i % 2 === 0 || rng() < 0.45) {
      const glowLen = snap(Math.max(8, plateW * (0.38 + rng() * 0.35)));
      const glowOffset = snap(rng() * Math.max(0, plateW - glowLen));
      c.globalAlpha = 0.48;
      c.fillStyle = PAL.lavender;
      c.fillRect(lx + glowOffset, ly + artPx, glowLen, artPx);
      c.globalAlpha = 0.62;
      c.fillStyle = PAL.paleViolet;
      c.fillRect(lx + glowOffset + artPx, ly + artPx, Math.max(artPx, glowLen - artPx * 4), artPx);
    }
  }

  // 2. Bent rails near the inner walls (clear of doorways)
  const railSlots = 4;
  for (let i = 0; i < railSlots; i++) {
    const side = i % 4; // 0 top, 1 left, 2 right, 3 bottom
    let wx = arena.x + arena.w * 0.5;
    let wy = arena.y + 10;
    const horizontal = side === 0 || side === 3;
    if (side === 0) {
      wx = arena.x + 56 + rng() * Math.max(40, arena.w - 140);
      wy = arena.y + 6;
    } else if (side === 3) {
      wx = arena.x + 56 + rng() * Math.max(40, arena.w - 140);
      wy = arena.y + arena.h - 10;
    } else if (side === 1) {
      wx = arena.x + 6;
      wy = arena.y + 52 + rng() * Math.max(40, arena.h - 130);
    } else {
      wx = arena.x + arena.w - 10;
      wy = arena.y + 52 + rng() * Math.max(40, arena.h - 130);
    }
    if (isNearDoor(wx, wy, ctxData, 48)) continue;

    const lx = toLocalX(wx);
    const ly = toLocalY(wy);
    c.globalAlpha = 0.88;
    if (horizontal) {
      // Bent 3-segment stepped rail bowed inward/upward
      const segW = artPx * 4;
      const bowY = side === 0 ? -artPx : artPx;
      // Outline
      c.fillStyle = PAL.outline;
      c.fillRect(lx - artPx, ly - artPx, segW + artPx * 2, artPx * 3);
      c.fillRect(lx + segW - artPx, ly + bowY - artPx, segW + artPx * 2, artPx * 3);
      c.fillRect(lx + segW * 2 - artPx, ly - artPx, segW + artPx * 2, artPx * 3);
      // Rail body + pale highlight
      c.fillStyle = PAL.slateNavy;
      c.fillRect(lx, ly, segW, artPx);
      c.fillRect(lx + segW, ly + bowY, segW, artPx);
      c.fillRect(lx + segW * 2, ly, segW, artPx);
      c.fillStyle = PAL.paleViolet;
      c.fillRect(lx + artPx, ly, artPx * 2, artPx);
      c.fillRect(lx + segW + artPx, ly + bowY, artPx * 2, artPx);
    } else {
      const segH = artPx * 4;
      const bowX = side === 1 ? artPx : -artPx;
      c.fillStyle = PAL.outline;
      c.fillRect(lx - artPx, ly - artPx, artPx * 3, segH + artPx * 2);
      c.fillRect(lx + bowX - artPx, ly + segH - artPx, artPx * 3, segH + artPx * 2);
      c.fillRect(lx - artPx, ly + segH * 2 - artPx, artPx * 3, segH + artPx * 2);
      c.fillStyle = PAL.slateNavy;
      c.fillRect(lx, ly, artPx, segH);
      c.fillRect(lx + bowX, ly + segH, artPx, segH);
      c.fillRect(lx, ly + segH * 2, artPx, segH);
      c.fillStyle = PAL.lavender;
      c.fillRect(lx + bowX, ly + segH + artPx, artPx, artPx * 2);
    }
  }

  // 3. Static debris stuck mid-air near the walls (with flat floor shadow underneath)
  const wallDebrisKinds: readonly DebrisKind[] = ['bolt', 'plate_shard', 'rivet', 'cable_bit'];
  for (let i = 0; i < 4; i++) {
    const onTop = i % 2 === 0;
    const wx = onTop
      ? arena.x + 48 + rng() * Math.max(40, arena.w - 96)
      : i === 1
        ? arena.x + 14 + rng() * 10
        : arena.x + arena.w - 28 - rng() * 10;
    const wy = onTop
      ? arena.y + 12 + rng() * 10
      : arena.y + 44 + rng() * Math.max(40, arena.h - 88);
    if (isNearDoor(wx, wy, ctxData, 44)) continue;

    const kind = wallDebrisKinds[i % wallDebrisKinds.length];
    const spr = getDebrisSprite(kind, i, artPx);
    if (!spr) continue;
    const lx = toLocalX(wx);
    const ly = toLocalY(wy);

    c.globalAlpha = 0.3;
    c.fillStyle = PAL.outline;
    c.fillRect(lx + artPx, ly + spr.height + artPx * 2, Math.max(artPx * 2, spr.width - artPx * 2), artPx);

    c.globalAlpha = 0.9;
    c.drawImage(spr, lx, ly);
  }

  c.globalAlpha = 1;
  return canvas;
}

function buildLowGravRoomState(ctxData: LowGravityRoomContext): LowGravityRoomState {
  const { seed, lairIndex, roomId, arena, artPx } = ctxData;
  const rng = createStreamRng(
    hashLowGravSeed(seed, lairIndex, roomId, 'low_gravity_visuals')
  );

  // 8..14 floating debris pieces (clamped so live shear + streak + knockback still fit within 30 cap)
  const minD = Math.max(1, LOW_GRAVITY_VISUAL_CONFIG.debrisMin);
  const maxD = Math.max(minD, LOW_GRAVITY_VISUAL_CONFIG.debrisMax);
  const rawCount = minD + Math.floor(rng() * (maxD - minD + 1));
  const debrisCount = Math.min(14, rawCount);

  const kinds: readonly DebrisKind[] = ['bolt', 'plate_shard', 'cable_bit', 'rivet', 'tool'];
  const debris: FloatingDebrisItem[] = [];
  const marginX = 24;
  const marginY = 24;
  const spanW = Math.max(40, arena.w - marginX * 2);
  const spanH = Math.max(40, arena.h - marginY * 2);

  for (let i = 0; i < debrisCount; i++) {
    const kind = kinds[i % kinds.length];
    const tier = (i % 3) as 0 | 1 | 2;
    const speedMag = 4.5 + rng() * 5.5;
    const dirSign = rng() < 0.5 ? 1 : -1;
    debris.push({
      kind,
      variant: i,
      x: arena.x + marginX + rng() * spanW,
      y: arena.y + marginY + rng() * spanH,
      vx: dirSign * speedMag,
      vy: (rng() - 0.5) * 3.2,
      heightTier: tier,
      bobPhase: rng() * 2,
    });
  }

  // 2..3 horizontal "shear line" dust bands (2 dots per band = <= 6 animated pixels)
  const bandCount = Math.max(0, Math.min(3, LOW_GRAVITY_VISUAL_CONFIG.shearLineCount));
  const shearBands: ShearBand[] = [];
  for (let b = 0; b < bandCount; b++) {
    const bandY = arena.y + arena.h * (0.24 + b * 0.25) + (rng() - 0.5) * 28;
    const dotsPerBand = 2;
    const dots: Array<{ x: number; light: boolean }> = [];
    for (let d = 0; d < dotsPerBand; d++) {
      dots.push({
        x: arena.x + 20 + ((d + rng() * 0.85) / dotsPerBand) * Math.max(40, arena.w - 40),
        light: (b + d) % 2 === 0,
      });
    }
    shearBands.push({
      y: Math.round(bandY / artPx) * artPx,
      speed: 9 + rng() * 6,
      dir: b % 2 === 0 ? 1 : -1,
      alpha: 0.28 + (b % 2) * 0.07,
      dots,
    });
  }

  return {
    key: `${seed}|${lairIndex}|${roomId}|${Math.round(arena.w)}x${Math.round(arena.h)}|${artPx}`,
    arena: { ...arena },
    artPx,
    debris,
    shearBands,
    staticCanvas: bakeStaticLowGravLayer(ctxData, rng),
    entryElapsed: 0,
    animTime: 0,
    auraTimer: AURA_LINE_DURATION_SEC,
    knockbacks: [],
    lastKnockbackAtByEnemy: new Map(),
  };
}

/**
 * Called on room entry / restore when Low-Gravity Drift (or dev override) is active.
 */
export function ensureLowGravityRoomVisuals(
  ctxData: LowGravityRoomContext,
  forceResetEntry = false
): void {
  if (import.meta.env.DEV) initDevControls();
  const key = `${ctxData.seed}|${ctxData.lairIndex}|${ctxData.roomId}|${Math.round(ctxData.arena.w)}x${Math.round(ctxData.arena.h)}|${ctxData.artPx}`;
  if (!activeState || activeState.key !== key || forceResetEntry) {
    activeState = buildLowGravRoomState(ctxData);
  }
}

export function clearLowGravityVisuals(): void {
  activeState = null;
}

/**
 * Advances ephemeral visual timers only (frozen under reduced motion).
 */
export function updateLowGravityVisuals(
  dt: number,
  active: boolean,
  reducedMotion: boolean
): void {
  if (import.meta.env.DEV) initDevControls();
  if (!active || !LOW_GRAVITY_VISUAL_CONFIG.enabled) {
    return;
  }
  if (!activeState) return;

  if (activeState.auraTimer > 0) {
    activeState.auraTimer = Math.max(0, activeState.auraTimer - dt);
  }

  if (reducedMotion) {
    activeState.entryElapsed = ENTRY_LIFT_DURATION_SEC;
    activeState.knockbacks = [];
    return;
  }

  activeState.entryElapsed = Math.min(
    ENTRY_LIFT_DURATION_SEC + 1,
    activeState.entryElapsed + dt
  );
  activeState.animTime += dt;

  // Age active knockback visual trails
  for (let i = activeState.knockbacks.length - 1; i >= 0; i--) {
    const kb = activeState.knockbacks[i];
    kb.age += dt;
    if (kb.age >= kb.maxAge) {
      activeState.knockbacks.splice(i, 1);
    }
  }
}

/**
 * Read-only observer called when an enemy is displaced by knockback/pull under Low-Gravity.
 * Never modifies enemy position, velocity, or knockback math.
 */
export function recordLowGravKnockbackVisual(
  enemyId: number,
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  reducedMotion: boolean
): void {
  if (!LOW_GRAVITY_VISUAL_CONFIG.enabled || reducedMotion || !activeState) return;
  const dist = Math.hypot(toX - fromX, toY - fromY);
  if (dist < 4) return;

  const now = activeState.animTime;
  const lastAt = activeState.lastKnockbackAtByEnemy.get(enemyId) ?? -99;
  if (now - lastAt < 0.14) return;
  activeState.lastKnockbackAtByEnemy.set(enemyId, now);

  // Replace existing trail for this enemy so trails stay crisp and bounded
  const existingIdx = activeState.knockbacks.findIndex((k) => k.enemyId === enemyId);
  const ev: KnockbackTrailEvent = {
    enemyId,
    fromX,
    fromY,
    toX,
    toY,
    age: 0,
    maxAge: 0.42,
  };
  if (existingIdx >= 0) {
    activeState.knockbacks[existingIdx] = ev;
  } else {
    if (activeState.knockbacks.length >= 3) {
      activeState.knockbacks.shift();
    }
    activeState.knockbacks.push(ev);
  }
}

/**
 * 4-step entry lift factor (0 -> 0.33 -> 0.67 -> 1.0 over ~0.8s).
 */
export function getLowGravityLiftFraction(active: boolean, reducedMotion: boolean): number {
  if (!active || !LOW_GRAVITY_VISUAL_CONFIG.enabled || !activeState) return 0;
  if (reducedMotion) return 1;
  const t = Math.max(0, Math.min(1, activeState.entryElapsed / ENTRY_LIFT_DURATION_SEC));
  if (t < 0.25) return 0;
  if (t < 0.5) return 0.33;
  if (t < 0.75) return 0.67;
  return 1;
}

/**
 * Returns the vertical pixel drop offset for detached entity ground shadows.
 * Only shadows read this — sprites, hitboxes, and muzzle anchors never move.
 */
export function getLowGravityShadowDropPx(active: boolean, reducedMotion: boolean): number {
  const frac = getLowGravityLiftFraction(active, reducedMotion);
  return Math.round(LOW_GRAVITY_VISUAL_CONFIG.shadowOffsetPx * frac);
}

/**
 * Draws ALL Low-Gravity floor & below-entity effects:
 *   1) Baked misaligned floor plate seams, lavender gap under-glows, bent wall rails & stuck debris
 *   2) Floating debris pieces (8..14) with height-offset shadows, stepped bob, and 4-step lift-off
 *   3) Knockback 3-step trails + first-frame dust puff
 *   4) Player drift streaks opposite lowGravDriftVx/Vy
 *   5) 2..3 horizontal shear-line drifting pale dust bands
 *
 * Enforces hard cap of <= 30 live animated pixels/elements per frame.
 */
export function renderLowGravityFloorEffects(
  ctx: CanvasRenderingContext2D,
  ctxData: LowGravityRoomContext,
  playerPos: { x: number; y: number },
  driftVel: { vx: number; vy: number },
  reducedMotion: boolean
): void {
  if (!LOW_GRAVITY_VISUAL_CONFIG.enabled) return;
  ensureLowGravityRoomVisuals(ctxData, false);
  const st = activeState;
  if (!st) return;

  const { arena, artPx } = st;
  const snap = (v: number) => Math.round(v / artPx) * artPx;
  const liftFrac = getLowGravityLiftFraction(true, reducedMotion);

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.shadowBlur = 0;

  // 1. Baked static floor seams, lavender gap under-glows, bent wall rails, wall-stuck debris
  if (st.staticCanvas) {
    ctx.drawImage(st.staticCanvas, Math.round(arena.x - 8), Math.round(arena.y - 8));
  }

  let animUsed = 0;

  // 2. Floating debris (wrapped at room edges, 3 height tiers, 1-art-px bob at 2.5 fps)
  const minX = arena.x + 18;
  const maxX = arena.x + arena.w - 18;
  const minY = arena.y + 18;
  const maxY = arena.y + arena.h - 22;
  const spanX = Math.max(20, maxX - minX);
  const spanY = Math.max(20, maxY - minY);
  const wrapCoord = (val: number, min: number, span: number) => {
    const rel = (((val - min) % span) + span) % span;
    return min + rel;
  };

  for (const item of st.debris) {
    if (animUsed >= MAX_ANIMATED_PIXELS) break;
    const spr = getDebrisSprite(item.kind, item.variant, artPx);
    if (!spr) continue;
    animUsed += 1;

    const wx = wrapCoord(item.x + item.vx * st.animTime, minX, spanX);
    const wy = wrapCoord(item.y + item.vy * st.animTime, minY, spanY);
    const sx = snap(wx);
    const sy = snap(wy);

    const baseHeightPx = item.heightTier === 0 ? 6 : item.heightTier === 1 ? 12 : 18;
    const curHeight = snap(baseHeightPx * liftFrac);
    const bobPx =
      reducedMotion || liftFrac <= 0
        ? 0
        : (Math.floor(st.animTime * BOB_STEP_FPS + item.bobPhase) % 2) * artPx;

    // Flat floor shadow offset downward by height
    const shadowW = Math.max(
      artPx * 2,
      spr.width - (item.heightTier === 2 ? artPx * 2 : artPx)
    );
    const shadowX = snap(sx + Math.round((spr.width - shadowW) * 0.5));
    const shadowY = snap(sy + spr.height - artPx);
    ctx.globalAlpha = 0.28 + (1 - liftFrac) * 0.14;
    ctx.fillStyle = PAL.outline;
    ctx.fillRect(shadowX, shadowY, shadowW, artPx);

    // Debris sprite lifted upward by curHeight + stepped bob
    ctx.globalAlpha = 0.92;
    ctx.drawImage(spr, sx, sy - curHeight - bobPx);
  }

  // 3. Horizontal "shear line" dust bands (stepped rows of slowly drifting pale dust pixels)
  const shearSpan = Math.max(40, arena.w - 36);
  const shearMinX = arena.x + 18;
  for (const band of st.shearBands) {
    if (animUsed >= MAX_ANIMATED_PIXELS) break;
    ctx.globalAlpha = band.alpha;
    for (const dot of band.dots) {
      if (animUsed >= MAX_ANIMATED_PIXELS) break;
      const dx = wrapCoord(
        dot.x + band.dir * band.speed * st.animTime,
        shearMinX,
        shearSpan
      );
      ctx.fillStyle = dot.light ? PAL.nearWhite : PAL.paleViolet;
      ctx.fillRect(snap(dx), band.y, artPx, artPx);
      animUsed += 1;
    }
  }

  // 4. Player drift streaks: 2..4 faint pixel streak lines trailing opposite lowGravDriftVx/Vy
  if (!reducedMotion) {
    const speed = Math.hypot(driftVel.vx, driftVel.vy);
    if (speed >= 28 && animUsed < MAX_ANIMATED_PIXELS) {
      const ux = -driftVel.vx / speed;
      const uy = -driftVel.vy / speed;
      const perpX = -uy;
      const perpY = ux;

      const lineCount = speed >= 200 ? 4 : speed >= 110 ? 3 : 2;
      const stepTier = speed >= 200 ? 3 : speed >= 110 ? 2 : 1;
      const streakLen = Math.max(
        artPx * 2,
        snap((LOW_GRAVITY_VISUAL_CONFIG.streakMaxLen * stepTier) / 3)
      );
      const lateralOffsets =
        lineCount === 4
          ? [-9, -3, 3, 9]
          : lineCount === 3
            ? [-7, 0, 7]
            : [-5, 5];

      const flickerPhase = Math.floor(st.animTime * 2.5) % 2;
      for (let li = 0; li < lateralOffsets.length; li++) {
        if (animUsed >= MAX_ANIMATED_PIXELS) break;
        const lat = lateralOffsets[li];
        const startDist = 10 + ((li + flickerPhase) % 2) * artPx * 2;
        const sx = playerPos.x + perpX * lat + ux * startDist;
        const sy = playerPos.y + 6 + perpY * lat + uy * startDist;

        ctx.globalAlpha = li % 2 === 0 ? 0.44 : 0.3;
        ctx.fillStyle = li % 2 === 0 ? PAL.lavender : PAL.paleViolet;
        const rx = snap(sx);
        const ry = snap(sy);
        const segW = Math.abs(ux) >= Math.abs(uy) ? streakLen : artPx;
        const segH = Math.abs(uy) > Math.abs(ux) ? streakLen : artPx;
        ctx.fillRect(rx, ry, segW, segH);
        animUsed += 1;
      }
    }
  }

  // 5. Knockback feedback: 3-step pixel trail + small dust puff on first frame
  if (!reducedMotion) {
    for (const kb of st.knockbacks) {
      if (animUsed >= MAX_ANIMATED_PIXELS) break;
      const dx = kb.toX - kb.fromX;
      const dy = kb.toY - kb.fromY;
      const dist = Math.hypot(dx, dy) || 1;
      const ux = dx / dist;
      const uy = dy / dist;
      const px = -uy;
      const py = ux;

      // Stepped fade over maxAge (~2.4 steps/sec)
      const fadeStep = Math.floor((kb.age / kb.maxAge) * 3);
      const trailAlpha = fadeStep === 0 ? 0.72 : fadeStep === 1 ? 0.48 : 0.24;

      // 3-step pixel trail behind displaced enemy
      for (let step = 0; step < 3; step++) {
        if (animUsed >= MAX_ANIMATED_PIXELS) break;
        const frac = (step + 1) / 4;
        const tx = snap(kb.toX - dx * Math.min(1, frac * 1.15) - ux * (step * 4));
        const ty = snap(kb.toY - dy * Math.min(1, frac * 1.15) - uy * (step * 4));
        ctx.globalAlpha = trailAlpha;
        ctx.fillStyle = step === 0 ? PAL.nearWhite : step === 1 ? PAL.paleViolet : PAL.lavender;
        ctx.fillRect(tx, ty, artPx, artPx);
        animUsed += 1;
      }

      // Small dust puff on the first frame (age < 0.09s)
      if (kb.age < 0.09 && animUsed < MAX_ANIMATED_PIXELS) {
        ctx.globalAlpha = 0.65;
        ctx.fillStyle = PAL.paleViolet;
        const puffOffsets = [
          [px * 4 - ux * 2, py * 4 - uy * 2],
          [-px * 4 - ux * 2, -py * 4 - uy * 2],
        ];
        for (const [ox, oy] of puffOffsets) {
          if (animUsed >= MAX_ANIMATED_PIXELS) break;
          ctx.fillRect(snap(kb.fromX + ox), snap(kb.fromY + oy), artPx, artPx);
          animUsed += 1;
        }
      }
    }
  }

  ctx.restore();
}

/**
 * Draws the 3-second AURA room-entry line in the same style as purgeStatic's AURA broadcast:
 *   "SUBSTITUTING GRAVITY. HOLD ONTO THE FLOOR."
 */
export function renderLowGravityAuraText(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  viewArenaY: number,
  worldTime: number,
  reducedMotion: boolean,
  purgeUiOffsetActive: boolean
): void {
  if (!LOW_GRAVITY_VISUAL_CONFIG.enabled || !activeState) return;
  const remaining = activeState.auraTimer;
  if (remaining <= 0) return;

  const elapsed = AURA_LINE_DURATION_SEC - remaining;
  const fullText = AURA_ENTRY_LINE;
  const visibleText = reducedMotion
    ? fullText
    : fullText.slice(
        0,
        Math.max(1, Math.min(fullText.length, Math.floor((elapsed / AURA_TYPE_DURATION_SEC) * fullText.length)))
      );

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.font = 'bold 11px "DotGothic16", "Silkscreen", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const fullW = Math.ceil(ctx.measureText(fullText).width);
  const boxW = Math.min(viewW - 24, Math.max(140, fullW + 20));
  const boxH = 19;
  const centerX = Math.round(viewW / 2);
  const boxX = Math.round(centerX - boxW / 2);
  const boxY = Math.round(Math.max(46, viewArenaY + 6) + (purgeUiOffsetActive ? 50 : 0));

  ctx.fillStyle = 'rgba(11, 16, 32, 0.84)';
  ctx.fillRect(boxX, boxY, boxW, boxH);
  ctx.strokeStyle = PAL.lavender;
  ctx.lineWidth = 1;
  ctx.strokeRect(boxX + 0.5, boxY + 0.5, boxW - 1, boxH - 1);

  // Subtle stepped ghost echo capped at <= 2.5 steps/sec (disabled in reduced motion)
  const stepTick = reducedMotion ? 0 : Math.floor(worldTime * 2.5) % 4;
  const ghostShift = reducedMotion ? 0 : stepTick === 2 ? 2 : 1;
  const ty = boxY + boxH / 2 + 0.5;

  if (!reducedMotion) {
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = PAL.lavender;
    ctx.fillText(visibleText, centerX - ghostShift, ty);

    ctx.globalAlpha = 0.45;
    ctx.fillStyle = PAL.paleViolet;
    ctx.fillText(visibleText, centerX + ghostShift, ty);
  }

  ctx.globalAlpha = 1;
  ctx.fillStyle = PAL.nearWhite;
  ctx.fillText(visibleText, centerX, ty);
  ctx.restore();
}
