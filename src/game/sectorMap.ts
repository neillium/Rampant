import { SeededRng } from './rng';

export type Direction = 'north' | 'south' | 'east' | 'west';

export type SectorRoomRole = 'spawn' | 'explore' | 'extract' | 'boss';

export type LairIndex = 1 | 2 | 3;

export type SectorAnomalyKind =
  | 'coolant_leak'
  | 'power_surge'
  | 'low_gravity'
  | 'purge_protocol';

export const SECTOR_ANOMALY_KINDS: readonly SectorAnomalyKind[] = [
  'coolant_leak',
  'power_surge',
  'low_gravity',
  'purge_protocol',
] as const;

export const SECTOR_ANOMALY_META: Record<
  SectorAnomalyKind,
  { label: string; subtitle: string; color: string }
> = {
  coolant_leak: {
    label: 'COOLANT LEAK',
    subtitle: 'Wide icy lanes slow all units 45% · +25% Shards',
    color: '#67e8f9',
  },
  power_surge: {
    label: 'POWER SURGE',
    subtitle: 'Rhythmic Arc Anomaly patrols & surges · +25% Shards',
    color: '#fbbf24',
  },
  low_gravity: {
    label: 'LOW-GRAVITY DRIFT',
    subtitle: 'Heavy drift & 2.85× knockback/pull · +25% Shards',
    color: '#c084fc',
  },
  purge_protocol: {
    label: 'PURGE PROTOCOL',
    subtitle: 'Enemies +30% faster & aggressive · +25% Shards',
    color: '#fb7185',
  },
};

export interface LairConfig {
  lairIndex: LairIndex;
  name: string;
  targetRoomCount: number;
  purgeDurationSec: number;
  exploreHpMult: number;
  ambushHpMult: number;
  extraObstacles: number;
  extraVents: number;
  cratePerkChance: number;
  crateHighTierBias: number;
  wave1Kinds: readonly ('mite' | 'wisp' | 'brute')[];
  wave2Kinds: readonly ('mite' | 'wisp' | 'brute')[];
}

export const LAIR_CONFIGS: Record<LairIndex, LairConfig> = {
  1: {
    lairIndex: 1,
    name: 'Lair 1 · Relay Wing',
    targetRoomCount: 7, // 1 Spawn + 5 Explore + 1 Boss
    purgeDurationSec: 165,
    exploreHpMult: 1.65,
    ambushHpMult: 1.5,
    extraObstacles: 0,
    extraVents: 0,
    cratePerkChance: 0.5,
    crateHighTierBias: 0,
    wave1Kinds: ['wisp', 'wisp', 'mite', 'mite', 'mite'],
    wave2Kinds: ['brute', 'wisp', 'wisp', 'mite', 'mite', 'mite'],
  },
  2: {
    lairIndex: 2,
    name: 'Lair 2 · Cryo Spire',
    targetRoomCount: 8, // 1 Spawn + 6 Explore + 1 Boss
    purgeDurationSec: 210,
    exploreHpMult: 1.9,
    ambushHpMult: 1.75,
    extraObstacles: 1,
    extraVents: 1,
    cratePerkChance: 0.65,
    crateHighTierBias: 1,
    wave1Kinds: ['brute', 'wisp', 'wisp', 'mite', 'mite'],
    wave2Kinds: ['brute', 'wisp', 'wisp', 'wisp', 'mite', 'mite'],
  },
  3: {
    lairIndex: 3,
    name: 'Lair 3 · Core Sanctum',
    targetRoomCount: 9, // 1 Spawn + 7 Explore + 1 Boss
    purgeDurationSec: 285,
    exploreHpMult: 2.2,
    ambushHpMult: 2.0,
    extraObstacles: 1,
    extraVents: 2,
    cratePerkChance: 0.8,
    crateHighTierBias: 2,
    wave1Kinds: ['brute', 'wisp', 'wisp', 'wisp', 'mite', 'mite'],
    wave2Kinds: ['brute', 'brute', 'wisp', 'wisp', 'mite', 'mite'],
  },
};

export type SectorPropKind =
  | 'data_crate'
  | 'corrupted_terminal'
  | 'hazard_vent'
  | 'extraction_beacon'
  | 'boss_pedestal'
  | 'drop_pad'
  | 'blue_beacon'
  | 'red_beacon';

export interface SectorProp {
  id: string;
  kind: SectorPropKind;
  xNorm: number;
  yNorm: number;
  /** Interaction or hazard radius in world pixels. */
  radius: number;
  /** Hold time in seconds required to complete interaction (0 for passive hazards). */
  holdDuration: number;
  /** Current hold progress in seconds (0..holdDuration). */
  progress: number;
  completed: boolean;
  /** Animated phase offset for pulsing rings/vents. */
  pulsePhase: number;
  /** Cooldown between hazard damage ticks. */
  damageCooldown: number;
}

export type SectorObstacleKind = 'box' | 'barrel' | 'wall';

export interface SectorObstacle {
  id: string;
  kind: SectorObstacleKind;
  shape: 'rect' | 'circle';
  /** Normalized center position in [0..1] relative to room ArenaRect. */
  xNorm: number;
  yNorm: number;
  /** World pixel dimensions (rect uses w/h; circle uses radius). */
  w?: number;
  h?: number;
  radius?: number;
}

export interface SectorRoom {
  id: number;
  col: number;
  row: number;
  role: SectorRoomRole;
  label: string;
  doors: Partial<Record<Direction, number>>;
  props: SectorProp[];
  obstacles: SectorObstacle[];
  visited: boolean;
  patrolSpawned: boolean;
  wave1InitialCount: number;
  wave2Spawned: boolean;
  wave2Timer: number;
  locked: boolean;
  cleared: boolean;
  /** Optional relative size multiplier (e.g. 0.56 for compact Entry Airlock). */
  scale?: number;
  /** True when the room hides an unrevealed Sector Anomaly (+25% Shards). */
  hasAnomaly?: boolean;
  /** Rolled upon first entering the room so door indicators never spoil the type. */
  anomalyKind?: SectorAnomalyKind | null;
  anomalyRevealed?: boolean;
  anomalyCleared?: boolean;
}

export interface SectorMapState {
  sectorNumber: number;
  lairIndex: LairIndex;
  rooms: SectorRoom[];
  currentRoomId: number;
  totalCrates: number;
  cratesLooted: number;
  terminalHacked: boolean;
  terminalAmbushActive: boolean;
  terminalAmbushRoomId: number | null;
  terminalAmbushWave: 0 | 1 | 2;
  terminalAmbushPos: { xNorm: number; yNorm: number } | null;
  terminalAmbushEnemyIds: number[];
  trapAmbushActive: boolean;
  trapAmbushRoomId: number | null;
  trapAmbushEnemyIds: number[];
  bossRoomId: number;
  bossEngaged: boolean;
  bossDefeated: boolean;
  purgeActive: boolean;
  purgeDuration: number;
  purgeTimeLeft: number;
  purgeSpawnTimer: number;
  purgeElapsedSec: number;
  doorCooldown: number;
  transitionTimer: number;
  transitionDuration: number;
  transitionEnterDir: Direction | null;
}

export interface ArenaRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const SECTOR_DOOR_WIDTH = 78;
export const SECTOR_DOOR_DEPTH = 14;
export const SECTOR_TRANSITION_DURATION = 0.24;
export const SECTOR_ROOM_SCALE = 1.1;
export const SECTOR_BOSS_ROOM_SCALE = 0.82; // Preserves ~0.90× Boss Sanctum footprint at 1.10× base scale
export const SECTOR_EXPLORE_WAVE2_DELAY = 5.0;
export const SECTOR_TERMINAL_HOLD_SEC = 4.0;
export const SECTOR_BEACON_HOLD_SEC = 4.0;
export const SECTOR_EXPLORE_HP_MULT = 1.65;
export const SECTOR_TERMINAL_AMBUSH_HP_MULT = 1.5;
export const SECTOR_PURGE_DURATION_SEC = 165; // Lair 1 base Purge countdown (scales via LAIR_CONFIGS: 165s / 210s / 285s)
export const SECTOR_MIN_SPAWN_DIST = 200; // Minimum safe spawn distance (px) from player & doorways
export const SECTOR_SPAWN_TELEGRAPH_SEC = 0.6; // Red floor telegraph duration before enemy becomes solid
export const SECTOR_OBS_DOOR_BUFFER = 110; // Clear buffer (px) around every doorway corridor
export const SECTOR_OBS_CENTER_BUFFER = 120; // Clear radius (px) around room center / player spawn
export const SECTOR_OBS_PROP_BUFFER = 90; // Clear buffer (px) around interactable props
export const SECTOR_OBS_GAP = 75; // Minimum walkable gap (px) between any two obstacles

interface AnchorPoint {
  xNorm: number;
  yNorm: number;
}

// 8 well-spaced safe anchors per room (corners + inner quadrants): clear of mid-edge doorways and room center spawn.
const SAFE_PROP_ANCHORS: readonly AnchorPoint[] = [
  { xNorm: 0.18, yNorm: 0.2 },
  { xNorm: 0.82, yNorm: 0.2 },
  { xNorm: 0.18, yNorm: 0.8 },
  { xNorm: 0.82, yNorm: 0.8 },
  { xNorm: 0.34, yNorm: 0.32 },
  { xNorm: 0.66, yNorm: 0.32 },
  { xNorm: 0.34, yNorm: 0.68 },
  { xNorm: 0.66, yNorm: 0.68 },
];

function shuffleWithRng<T>(items: readonly T[], rng: SeededRng): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = rng.int(i + 1);
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

export function oppositeDirection(dir: Direction): Direction {
  switch (dir) {
    case 'north':
      return 'south';
    case 'south':
      return 'north';
    case 'east':
      return 'west';
    case 'west':
      return 'east';
  }
}

export function getDoorRect(
  arena: ArenaRect,
  dir: Direction,
  doorWidth = SECTOR_DOOR_WIDTH,
  doorDepth = SECTOR_DOOR_DEPTH
): { x: number; y: number; w: number; h: number } {
  const cx = arena.x + arena.w / 2;
  const cy = arena.y + arena.h / 2;
  switch (dir) {
    case 'north':
      return { x: Math.round(cx - doorWidth / 2), y: arena.y, w: doorWidth, h: doorDepth };
    case 'south':
      return {
        x: Math.round(cx - doorWidth / 2),
        y: arena.y + arena.h - doorDepth,
        w: doorWidth,
        h: doorDepth,
      };
    case 'west':
      return { x: arena.x, y: Math.round(cy - doorWidth / 2), w: doorDepth, h: doorWidth };
    case 'east':
      return {
        x: arena.x + arena.w - doorDepth,
        y: Math.round(cy - doorWidth / 2),
        w: doorDepth,
        h: doorWidth,
      };
  }
}

export function getDoorSpawnPos(
  arena: ArenaRect,
  enterFromEdge: Direction,
  playerRadius: number
): { x: number; y: number } {
  const inset = playerRadius + 30;
  const cx = arena.x + arena.w / 2;
  const cy = arena.y + arena.h / 2;
  switch (enterFromEdge) {
    case 'north':
      return { x: cx, y: arena.y + inset };
    case 'south':
      return { x: cx, y: arena.y + arena.h - inset };
    case 'west':
      return { x: arena.x + inset, y: cy };
    case 'east':
      return { x: arena.x + arena.w - inset, y: cy };
  }
}

export function getPropWorldPos(arena: ArenaRect, prop: SectorProp): { x: number; y: number } {
  return {
    x: arena.x + prop.xNorm * arena.w,
    y: arena.y + prop.yNorm * arena.h,
  };
}

export function getObstacleWorldPos(
  arena: ArenaRect,
  obs: SectorObstacle
): { x: number; y: number } {
  return {
    x: arena.x + obs.xNorm * arena.w,
    y: arena.y + obs.yNorm * arena.h,
  };
}

function getObstacleBounds(
  cx: number,
  cy: number,
  obs: Pick<SectorObstacle, 'shape' | 'w' | 'h' | 'radius'>
): { left: number; top: number; right: number; bottom: number; hw: number; hh: number } {
  if (obs.shape === 'circle') {
    const r = obs.radius ?? 20;
    return { left: cx - r, top: cy - r, right: cx + r, bottom: cy + r, hw: r, hh: r };
  }
  const hw = (obs.w ?? 44) * 0.5;
  const hh = (obs.h ?? 44) * 0.5;
  return { left: cx - hw, top: cy - hh, right: cx + hw, bottom: cy + hh, hw, hh };
}

function rectDistanceToPoint(
  px: number,
  py: number,
  left: number,
  top: number,
  right: number,
  bottom: number
): number {
  const dx = Math.max(left - px, 0, px - right);
  const dy = Math.max(top - py, 0, py - bottom);
  return Math.hypot(dx, dy);
}

function rectDistanceToRect(
  aL: number,
  aT: number,
  aR: number,
  aB: number,
  bL: number,
  bT: number,
  bR: number,
  bB: number
): number {
  const dx = Math.max(aL - bR, bL - aR, 0);
  const dy = Math.max(aT - bB, bT - aB, 0);
  return Math.hypot(dx, dy);
}

/**
 * Generates 3–6 random placeholder obstacles (boxes, barrels, short walls)
 * for Spawn and Exploration rooms using strict non-blocking clearance buffers.
 * Leaves Boss Room (and Extract Room) free of obstacles.
 */
export function populateSectorObstacles(
  map: SectorMapState,
  arena: ArenaRect,
  rng: SeededRng
): void {
  const wallInset = 28;
  const extraObs = LAIR_CONFIGS[map.lairIndex]?.extraObstacles ?? 0;

  for (const room of map.rooms) {
    room.obstacles = [];
    // Room 0 (Entry Airlock) and Boss Room (Room 6) stay strictly obstacle-free
    if (room.role !== 'explore') continue;

    const targetCount = 3 + rng.int(4) + extraObs; // 3..6 (+1 in Lair 2/3)
    const centerX = arena.x + arena.w * 0.5;
    const centerY = arena.y + arena.h * 0.5;

    const doorRects: Array<{ left: number; top: number; right: number; bottom: number }> = [];
    for (const dir of ['north', 'south', 'east', 'west'] as Direction[]) {
      if (room.doors[dir] === undefined) continue;
      const r = getDoorRect(arena, dir, SECTOR_DOOR_WIDTH, SECTOR_DOOR_DEPTH);
      doorRects.push({ left: r.x, top: r.y, right: r.x + r.w, bottom: r.y + r.h });
    }

    const propPoints = room.props.map((p) => {
      const pos = getPropWorldPos(arena, p);
      return { x: pos.x, y: pos.y, radius: p.radius };
    });

    const placed: Array<{
      left: number;
      top: number;
      right: number;
      bottom: number;
      cx: number;
      cy: number;
      obs: SectorObstacle;
    }> = [];

    for (let idx = 0; idx < targetCount; idx++) {
      let accepted = false;
      for (let attempt = 0; attempt < 60; attempt++) {
        const roll = rng.next();
        let draft: SectorObstacle;
        if (roll < 0.36) {
          draft = {
            id: `obs-r${room.id}-${idx}`,
            kind: 'box',
            shape: 'rect',
            xNorm: 0.5,
            yNorm: 0.5,
            w: 44,
            h: 44,
          };
        } else if (roll < 0.68) {
          draft = {
            id: `obs-r${room.id}-${idx}`,
            kind: 'barrel',
            shape: 'circle',
            xNorm: 0.5,
            yNorm: 0.5,
            radius: 18 + rng.int(5), // 18..22px
          };
        } else {
          const horizontal = rng.next() < 0.5;
          draft = {
            id: `obs-r${room.id}-${idx}`,
            kind: 'wall',
            shape: 'rect',
            xNorm: 0.5,
            yNorm: 0.5,
            w: horizontal ? 100 : 24,
            h: horizontal ? 24 : 100,
          };
        }

        const hw = draft.shape === 'circle' ? (draft.radius ?? 20) : (draft.w ?? 44) * 0.5;
        const hh = draft.shape === 'circle' ? (draft.radius ?? 20) : (draft.h ?? 44) * 0.5;
        const minX = arena.x + wallInset + hw;
        const maxX = arena.x + arena.w - wallInset - hw;
        const minY = arena.y + wallInset + hh;
        const maxY = arena.y + arena.h - wallInset - hh;
        if (maxX <= minX || maxY <= minY) continue;

        const cx = minX + rng.next() * (maxX - minX);
        const cy = minY + rng.next() * (maxY - minY);
        const b = getObstacleBounds(cx, cy, draft);

        // 1. Keep >= 120px clear radius from room center
        if (rectDistanceToPoint(centerX, centerY, b.left, b.top, b.right, b.bottom) < SECTOR_OBS_CENTER_BUFFER) {
          continue;
        }

        // 2. Keep >= 110px clear buffer from every doorway corridor
        let nearDoor = false;
        for (const dr of doorRects) {
          if (
            rectDistanceToRect(b.left, b.top, b.right, b.bottom, dr.left, dr.top, dr.right, dr.bottom) <
            SECTOR_OBS_DOOR_BUFFER
          ) {
            nearDoor = true;
            break;
          }
        }
        if (nearDoor) continue;

        // 3. Keep >= 90px buffer from every interactable prop
        let nearProp = false;
        for (const pr of propPoints) {
          if (rectDistanceToPoint(pr.x, pr.y, b.left, b.top, b.right, b.bottom) < SECTOR_OBS_PROP_BUFFER) {
            nearProp = true;
            break;
          }
        }
        if (nearProp) continue;

        // 4. Keep >= 75px gap from every other obstacle
        let nearOther = false;
        for (const other of placed) {
          const gap = rectDistanceToRect(
            b.left,
            b.top,
            b.right,
            b.bottom,
            other.left,
            other.top,
            other.right,
            other.bottom
          );
          if (gap < SECTOR_OBS_GAP) {
            nearOther = true;
            break;
          }
        }
        if (nearOther) continue;

        draft.xNorm = (cx - arena.x) / arena.w;
        draft.yNorm = (cy - arena.y) / arena.h;
        placed.push({ ...b, cx, cy, obs: draft });
        room.obstacles.push(draft);
        accepted = true;
        break;
      }
      if (!accepted) continue;
    }
  }
}

export function roomHasUnlootedCrate(room: SectorRoom): boolean {
  return room.props.some((p) => p.kind === 'data_crate' && !p.completed);
}

export function roomHasUnlootedTerminal(room: SectorRoom): boolean {
  return room.props.some((p) => p.kind === 'corrupted_terminal' && !p.completed);
}

export function shouldActivatePurge(map: SectorMapState): boolean {
  return map.terminalHacked && map.cratesLooted >= map.totalCrates && map.totalCrates > 0;
}

export function unlockAllSectorDoors(map: SectorMapState): void {
  for (const room of map.rooms) {
    room.locked = false;
  }
}

const DIRS: readonly { dir: Direction; dx: number; dy: number }[] = [
  { dir: 'north', dx: 0, dy: -1 },
  { dir: 'south', dx: 0, dy: 1 },
  { dir: 'east', dx: 1, dy: 0 },
  { dir: 'west', dx: -1, dy: 0 },
];

const EXPLORE_LABELS: Record<LairIndex, readonly string[]> = {
  1: ['Entry Hall', 'South Conduit', 'Cryo Vault', 'Relay Annex', 'Cable Spine', 'Vent Shaft', 'Substation'],
  2: ['Frost Intake', 'Rime Junction', 'Glacial Vault', 'Shard Bridge', 'Coolant Main', 'Brine Lock', 'Permafrost'],
  3: ['Flux Gate', 'Coil Nexus', 'Surge Annex', 'Overload Deck', 'Core Manifold', 'Stator Ring', 'Arc Vault'],
};

interface GridCell {
  col: number;
  row: number;
  doors: Partial<Record<Direction, number>>;
}

function cellKey(col: number, row: number): string {
  return `${col},${row}`;
}

function wouldForm2x2Block(occupied: Set<string>, x: number, y: number): boolean {
  const offsets: readonly [number, number][] = [
    [-1, -1],
    [0, -1],
    [-1, 0],
    [0, 0],
  ];
  for (const [ox, oy] of offsets) {
    let filled = 0;
    for (let dy = 0; dy < 2; dy++) {
      for (let dx = 0; dx < 2; dx++) {
        const cx = x + ox + dx;
        const cy = y + oy + dy;
        if ((cx === x && cy === y) || occupied.has(cellKey(cx, cy))) {
          filled += 1;
        }
      }
    }
    if (filled === 4) return true;
  }
  return false;
}

function computeBfsDistances(cells: readonly GridCell[], startIdx: number): number[] {
  const dist = new Array<number>(cells.length).fill(Infinity);
  dist[startIdx] = 0;
  const queue: number[] = [startIdx];
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    const nextDist = dist[cur] + 1;
    for (const { dir } of DIRS) {
      const nb = cells[cur].doors[dir];
      if (nb !== undefined && nextDist < dist[nb]) {
        dist[nb] = nextDist;
        queue.push(nb);
      }
    }
  }
  return dist;
}

function countDoors(cell: GridCell): number {
  let count = 0;
  for (const { dir } of DIRS) {
    if (cell.doors[dir] !== undefined) count += 1;
  }
  return count;
}

function generateOrganicRoomGraph(
  targetCount: number,
  rng: SeededRng
): { cells: GridCell[]; bossCellIdx: number; distFromSpawn: number[] } {
  let best: {
    cells: GridCell[];
    bossCellIdx: number;
    distFromSpawn: number[];
    score: number;
  } | null = null;

  for (let attempt = 0; attempt < 48; attempt++) {
    const cells: GridCell[] = [{ col: 0, row: 0, doors: {} }];
    const byKey = new Map<string, number>([[cellKey(0, 0), 0]]);
    const occupied = new Set<string>([cellKey(0, 0)]);

    // Grow outward on an open 2D grid from (0, 0) using weighted frontier expansion
    while (cells.length < targetCount) {
      const candidates: Array<{
        col: number;
        row: number;
        neighbors: Array<{ idx: number; dirFromNeighbor: Direction }>;
        weight: number;
      }> = [];
      const seen = new Set<string>();

      for (let i = 0; i < cells.length; i++) {
        const c = cells[i];
        for (const { dir, dx, dy } of DIRS) {
          const nx = c.col + dx;
          const ny = c.row + dy;
          const k = cellKey(nx, ny);
          if (occupied.has(k) || seen.has(k)) continue;
          seen.add(k);

          const neighbors: Array<{ idx: number; dirFromNeighbor: Direction }> = [];
          for (const d2 of DIRS) {
            const adjIdx = byKey.get(cellKey(nx - d2.dx, ny - d2.dy));
            if (adjIdx !== undefined) {
              neighbors.push({ idx: adjIdx, dirFromNeighbor: d2.dir });
            }
          }

          const nCount = neighbors.length;
          const makesSquare = wouldForm2x2Block(occupied, nx, ny);
          let weight = 1;
          if (nCount === 1) {
            weight = 10;
          } else if (nCount === 2) {
            weight = makesSquare ? 0.35 : 2.2;
          } else {
            weight = 0.08;
          }
          // Slightly favor keeping Spawn (0,0) clean with 1–2 exits instead of a 4-way hub
          if (i === 0 && countDoors(cells[0]) >= 2) {
            weight *= 0.2;
          }

          candidates.push({ col: nx, row: ny, neighbors, weight });
        }
      }

      if (candidates.length === 0) break;

      const totalW = candidates.reduce((s, c) => s + c.weight, 0);
      let roll = rng.next() * totalW;
      let picked = candidates[candidates.length - 1];
      for (const cand of candidates) {
        roll -= cand.weight;
        if (roll <= 0) {
          picked = cand;
          break;
        }
      }

      const newIdx = cells.length;
      const newCell: GridCell = { col: picked.col, row: picked.row, doors: {} };
      cells.push(newCell);
      const key = cellKey(picked.col, picked.row);
      byKey.set(key, newIdx);
      occupied.add(key);

      // Connect to one adjacent cell (guarantees a 100% connected spanning tree from Spawn)
      const linkChoice = picked.neighbors[rng.int(picked.neighbors.length)];
      cells[linkChoice.idx].doors[linkChoice.dirFromNeighbor] = newIdx;
      newCell.doors[oppositeDirection(linkChoice.dirFromNeighbor)] = linkChoice.idx;
    }

    // Add 0–1 occasional small loop edge between orthogonally adjacent rooms (while preserving branches)
    const loopEdges: Array<{ a: number; b: number; dirAB: Direction }> = [];
    for (let i = 0; i < cells.length; i++) {
      for (const { dir, dx, dy } of DIRS) {
        if (dir !== 'east' && dir !== 'south') continue;
        const j = byKey.get(cellKey(cells[i].col + dx, cells[i].row + dy));
        if (j !== undefined && cells[i].doors[dir] === undefined) {
          loopEdges.push({ a: i, b: j, dirAB: dir });
        }
      }
    }
    const maxLoops = targetCount >= 8 ? 2 : 1;
    let addedLoops = 0;
    for (const edge of shuffleWithRng(loopEdges, rng)) {
      if (addedLoops >= maxLoops) break;
      if (rng.next() < 0.32) {
        cells[edge.a].doors[edge.dirAB] = edge.b;
        cells[edge.b].doors[oppositeDirection(edge.dirAB)] = edge.a;
        addedLoops += 1;
      }
    }

    // BFS distances from Spawn (index 0)
    const distFromSpawn = computeBfsDistances(cells, 0);
    let maxDist = 0;
    for (let i = 1; i < cells.length; i++) {
      if (distFromSpawn[i] > maxDist) maxDist = distFromSpawn[i];
    }

    // Prefer degree-1 leaf at maxDist for Boss Sanctum
    const farthestAll: number[] = [];
    const farthestLeaves: number[] = [];
    for (let i = 1; i < cells.length; i++) {
      if (distFromSpawn[i] === maxDist) {
        farthestAll.push(i);
        if (countDoors(cells[i]) === 1) {
          farthestLeaves.push(i);
        }
      }
    }
    const bossPool = farthestLeaves.length > 0 ? farthestLeaves : farthestAll;
    const bossCellIdx = bossPool[rng.int(bossPool.length)];

    // Count dead-end explore side branches (degree === 1, excluding Spawn and Boss)
    let sideBranches = 0;
    for (let i = 1; i < cells.length; i++) {
      if (i !== bossCellIdx && countDoors(cells[i]) === 1) {
        sideBranches += 1;
      }
    }

    // Measure bounding box sparsity so we never settle on a dense solid 3x2 rectangle
    let minC = Infinity;
    let maxC = -Infinity;
    let minR = Infinity;
    let maxR = -Infinity;
    for (const c of cells) {
      if (c.col < minC) minC = c.col;
      if (c.col > maxC) maxC = c.col;
      if (c.row < minR) minR = c.row;
      if (c.row > maxR) maxR = c.row;
    }
    const spanArea = (maxC - minC + 1) * (maxR - minR + 1);
    const isOrganic = spanArea > cells.length + 1;
    const bossIsLeaf = countDoors(cells[bossCellIdx]) === 1;

    let score = maxDist * 10 + (bossIsLeaf ? 12 : 0) + (sideBranches >= 1 ? 25 : 0);
    score += Math.min(sideBranches, 3) * 4;
    if (isOrganic) score += 20;
    if (spanArea <= cells.length) score -= 40;
    if (maxDist >= 3) score += 8;

    if (!best || score > best.score) {
      best = { cells, bossCellIdx, distFromSpawn, score };
    }

    // Accept early once all core shape criteria are satisfied cleanly
    if (maxDist >= 2 && sideBranches >= 1 && bossIsLeaf && isOrganic) {
      return { cells, bossCellIdx, distFromSpawn };
    }
  }

  return best
    ? { cells: best.cells, bossCellIdx: best.bossCellIdx, distFromSpawn: best.distFromSpawn }
    : {
        cells: [{ col: 0, row: 0, doors: {} }],
        bossCellIdx: 0,
        distFromSpawn: [0],
      };
}

/**
 * Builds a randomized branching 2D Boss Lair graph for Lair 1, 2, or 3:
 * - Spawn Airlock starts at (0, 0) on an open grid.
 * - Organic BFS/frontier growth avoids dense 3x2 rectangles and favors varied shapes.
 * - Boss Sanctum is placed at the greatest BFS distance from Spawn (preferring a leaf).
 * - Preserves at least one dead-end side branch whenever possible for risk/reward detours.
 */
export interface BuildBossLairOptions {
  allowRoom1Anomalies?: boolean;
  earlyPurge?: boolean;
}

export function buildBossLair(
  lairIndex: LairIndex,
  rng: SeededRng,
  options?: BuildBossLairOptions
): SectorMapState {
  const cfg = LAIR_CONFIGS[lairIndex];
  const targetCount = cfg.targetRoomCount;
  const { cells, bossCellIdx, distFromSpawn } = generateOrganicRoomGraph(targetCount, rng);

  // Remap indices cleanly so Spawn is always room id 0, Boss is room id (N - 1),
  // and Explore rooms occupy 1 .. (N - 2) for deterministic save/restore indexing.
  const oldToNew = new Array<number>(cells.length).fill(0);
  const newToOld = new Array<number>(cells.length).fill(0);
  const lastId = cells.length - 1;
  oldToNew[0] = 0;
  newToOld[0] = 0;
  oldToNew[bossCellIdx] = lastId;
  newToOld[lastId] = bossCellIdx;

  let nextExploreId = 1;
  for (let oldIdx = 1; oldIdx < cells.length; oldIdx++) {
    if (oldIdx === bossCellIdx) continue;
    oldToNew[oldIdx] = nextExploreId;
    newToOld[nextExploreId] = oldIdx;
    nextExploreId += 1;
  }

  const labelPool = shuffleWithRng(EXPLORE_LABELS[lairIndex], rng);
  const rooms: SectorRoom[] = [];
  const roomDist = new Map<number, number>();

  for (let newId = 0; newId < cells.length; newId++) {
    const oldIdx = newToOld[newId];
    const cell = cells[oldIdx];
    const remappedDoors: Partial<Record<Direction, number>> = {};
    for (const { dir } of DIRS) {
      const targetOld = cell.doors[dir];
      if (targetOld !== undefined) {
        remappedDoors[dir] = oldToNew[targetOld];
      }
    }
    roomDist.set(newId, distFromSpawn[oldIdx]);

    if (newId === 0) {
      rooms.push({
        id: 0,
        col: cell.col,
        row: cell.row,
        role: 'spawn',
        label: 'Airlock',
        doors: remappedDoors,
        props: [
          {
            id: `drop-pad-l${lairIndex}`,
            kind: 'drop_pad',
            xNorm: 0.5,
            yNorm: 0.58,
            radius: 34,
            holdDuration: 0,
            progress: 0,
            completed: true,
            pulsePhase: 0,
            damageCooldown: 0,
          },
        ],
        obstacles: [],
        visited: true,
        patrolSpawned: true,
        wave1InitialCount: 0,
        wave2Spawned: true,
        wave2Timer: 0,
        locked: false,
        cleared: true,
        scale: 0.69, // Preserves ~0.76× Drop room footprint at 1.10× base scale
      });
    } else if (newId === lastId) {
      rooms.push({
        id: lastId,
        col: cell.col,
        row: cell.row,
        role: 'boss',
        label: 'Boss Sanctum',
        doors: remappedDoors,
        props: [
          {
            id: `pedestal-l${lairIndex}-r${lastId}`,
            kind: 'boss_pedestal',
            xNorm: 0.5,
            yNorm: 0.36,
            radius: 44,
            holdDuration: 0,
            progress: 0,
            completed: false,
            pulsePhase: 0,
            damageCooldown: 0,
          },
        ],
        obstacles: [],
        visited: false,
        patrolSpawned: true,
        wave1InitialCount: 0,
        wave2Spawned: true,
        wave2Timer: 0,
        locked: false,
        cleared: false,
        scale: SECTOR_BOSS_ROOM_SCALE,
      });
    } else {
      rooms.push({
        id: newId,
        col: cell.col,
        row: cell.row,
        role: 'explore',
        label: labelPool[(newId - 1) % labelPool.length],
        doors: remappedDoors,
        props: [],
        obstacles: [],
        visited: false,
        patrolSpawned: false,
        wave1InitialCount: 0,
        wave2Spawned: false,
        wave2Timer: 0,
        locked: false,
        cleared: false,
      });
    }
  }

  const exploreRooms = rooms.filter((r) => r.role === 'explore');
  const degreeOf = (r: SectorRoom): number => Object.keys(r.doors).length;

  // Pick Beacon Deck: prefer a dead-end side branch (or farthest explore room from Spawn)
  const leafExplore = exploreRooms.filter((r) => degreeOf(r) === 1);
  const beaconPool = leafExplore.length > 0 ? leafExplore : exploreRooms;
  const beaconSorted = [...beaconPool].sort(
    (a, b) => (roomDist.get(b.id) ?? 0) - (roomDist.get(a.id) ?? 0)
  );
  const beaconRoom = beaconSorted[0];
  if (beaconRoom) {
    beaconRoom.label = 'Beacon Deck';
    beaconRoom.props.push({
      id: `beacon-l${lairIndex}-r${beaconRoom.id}`,
      kind: 'extraction_beacon',
      xNorm: 0.5,
      yNorm: 0.46,
      radius: 40,
      holdDuration: SECTOR_BEACON_HOLD_SEC,
      progress: 0,
      completed: false,
      pulsePhase: 0,
      damageCooldown: 0,
    });
  }

  const anchorQueues = new Map<number, AnchorPoint[]>(
    exploreRooms.map((r) => [r.id, shuffleWithRng(SAFE_PROP_ANCHORS, rng)])
  );

  const takeAnchor = (roomId: number): AnchorPoint | null => {
    const q = anchorQueues.get(roomId);
    if (!q || q.length === 0) return null;
    return q.pop() ?? null;
  };

  // Guarantee: exactly 1 Corrupted Terminal per lair (in a non-beacon explore room)
  const nonExtractExplore = exploreRooms.filter((r) => r.id !== beaconRoom?.id);
  const terminalPool = nonExtractExplore.length > 0 ? nonExtractExplore : exploreRooms;
  const terminalRoom = terminalPool[rng.int(terminalPool.length)];
  const termAnchor = terminalRoom ? takeAnchor(terminalRoom.id) : null;
  if (terminalRoom && termAnchor) {
    terminalRoom.props.push({
      id: `terminal-l${lairIndex}-r${terminalRoom.id}`,
      kind: 'corrupted_terminal',
      xNorm: termAnchor.xNorm,
      yNorm: termAnchor.yNorm,
      radius: 34,
      holdDuration: SECTOR_TERMINAL_HOLD_SEC,
      progress: 0,
      completed: false,
      pulsePhase: rng.range(0, Math.PI * 2),
      damageCooldown: 0,
    });
  }

  // Guarantee: 2–3 Data Crates per exploration room (Beacon Deck gets 2; others get 2–3)
  let placedCrates = 0;
  for (const targetRoom of exploreRooms) {
    const isBeacon = targetRoom.id === beaconRoom?.id;
    const cratesForRoom = isBeacon ? 2 : 2 + (rng.next() < 0.55 ? 1 : 0);
    for (let i = 0; i < cratesForRoom; i++) {
      const anchor = takeAnchor(targetRoom.id);
      if (!anchor) break;
      placedCrates += 1;
      targetRoom.props.push({
        id: `crate-l${lairIndex}-r${targetRoom.id}-${i}`,
        kind: 'data_crate',
        xNorm: anchor.xNorm,
        yNorm: anchor.yNorm,
        radius: 30,
        holdDuration: 1.5,
        progress: 0,
        completed: false,
        pulsePhase: rng.range(0, Math.PI * 2),
        damageCooldown: 0,
      });
    }
  }

  // Hazard Vents / Glitch Tiles: scales slightly higher in Lair 2 and Lair 3
  for (const room of exploreRooms) {
    const isBeacon = room.id === beaconRoom?.id;
    const maxVents = Math.min(3, (isBeacon ? 1 : 2) + (cfg.extraVents > 0 ? 1 : 0));
    const ventCount = Math.min(maxVents, rng.int(isBeacon ? 2 : 3) + (cfg.extraVents >= 2 ? 1 : 0));
    for (let v = 0; v < ventCount; v++) {
      const anchor = takeAnchor(room.id);
      if (!anchor) break;
      room.props.push({
        id: `vent-l${lairIndex}-r${room.id}-${v}`,
        kind: 'hazard_vent',
        xNorm: anchor.xNorm,
        yNorm: anchor.yNorm,
        radius: 32,
        holdDuration: 0,
        progress: 0,
        completed: false,
        pulsePhase: rng.range(0, Math.PI * 2),
        damageCooldown: 0,
      });
    }
  }

  // Flag up to 2 explore rooms as hidden Anomaly rooms (Tier 1: distance >= 2 from Spawn; Tier 2+: Room 1 allowed)
  const deepExplore = exploreRooms.filter((r) => (roomDist.get(r.id) ?? 0) >= 2);
  const anomalyPool =
    options?.allowRoom1Anomalies || deepExplore.length < 2 ? exploreRooms : deepExplore;
  const anomalyCandidates = shuffleWithRng(anomalyPool, rng);
  const anomalyCount = Math.min(2, anomalyCandidates.length);
  for (let i = 0; i < anomalyCount; i++) {
    anomalyCandidates[i].hasAnomaly = true;
    anomalyCandidates[i].anomalyKind = null;
    anomalyCandidates[i].anomalyRevealed = false;
    anomalyCandidates[i].anomalyCleared = false;
  }

  const purgeDuration = options?.earlyPurge
    ? Math.max(45, Math.round(cfg.purgeDurationSec * 0.75))
    : cfg.purgeDurationSec;

  return {
    sectorNumber: lairIndex,
    lairIndex,
    rooms,
    currentRoomId: 0,
    totalCrates: placedCrates,
    cratesLooted: 0,
    terminalHacked: false,
    terminalAmbushActive: false,
    terminalAmbushRoomId: null,
    terminalAmbushWave: 0,
    terminalAmbushPos: null,
    terminalAmbushEnemyIds: [],
    trapAmbushActive: false,
    trapAmbushRoomId: null,
    trapAmbushEnemyIds: [],
    bossRoomId: lastId,
    bossEngaged: false,
    bossDefeated: false,
    purgeActive: false,
    purgeDuration,
    purgeTimeLeft: purgeDuration,
    purgeSpawnTimer: 0,
    purgeElapsedSec: 0,
    doorCooldown: 0.45,
    transitionTimer: 0,
    transitionDuration: SECTOR_TRANSITION_DURATION,
    transitionEnterDir: null,
  };
}

export function createSector1Map(rng: SeededRng): SectorMapState {
  return buildBossLair(1, rng);
}
