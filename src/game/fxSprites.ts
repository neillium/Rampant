/**
 * Native pixel-art sprite & helper library for weapon FX, projectiles,
 * totem effects, orbiting shields, and combat particles.
 *
 * Matches the game's exact 2x integer pixel scale (ARENA_ART_PIXEL_SIZE = 2),
 * #0B1020 dark exterior outlines, and zero anti-aliasing.
 */

export const FX_PIXEL_SCALE = 2;
const OUTLINE = '#0B1020';
const WHITE = '#FFFFFF';

class PxBuf {
  readonly w: number;
  readonly h: number;
  readonly data: Uint8ClampedArray;

  constructor(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.data = new Uint8ClampedArray(w * h * 4);
  }

  private static parseHex(hex: string, alpha = 255): [number, number, number, number] {
    const clean = hex.charCodeAt(0) === 35 ? hex.slice(1) : hex;
    const n = parseInt(clean, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255, alpha];
  }

  inBounds(x: number, y: number): boolean {
    return x >= 0 && x < this.w && y >= 0 && y < this.h;
  }

  px(x: number, y: number, color: string | null, alpha = 255): void {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (!this.inBounds(ix, iy)) return;
    const idx = (iy * this.w + ix) * 4;
    if (color === null || alpha <= 0) {
      this.data[idx + 3] = 0;
      return;
    }
    const [r, g, b] = PxBuf.parseHex(color);
    this.data[idx] = r;
    this.data[idx + 1] = g;
    this.data[idx + 2] = b;
    this.data[idx + 3] = alpha;
  }

  rect(x: number, y: number, w: number, h: number, color: string, alpha = 255): void {
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) {
        this.px(x + dx, y + dy, color, alpha);
      }
    }
  }

  disc(cx: number, cy: number, r: number, color: string, alpha = 255): void {
    const r2 = r * r;
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) {
      for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
        const dx = x - cx;
        const dy = y - cy;
        if (dx * dx + dy * dy <= r2) this.px(x, y, color, alpha);
      }
    }
  }

  diamond(cx: number, cy: number, r: number, color: string, alpha = 255): void {
    const ri = Math.ceil(r);
    for (let dy = -ri; dy <= ri; dy++) {
      for (let dx = -ri; dx <= ri; dx++) {
        if (Math.abs(dx) + Math.abs(dy) <= r) this.px(cx + dx, cy + dy, color, alpha);
      }
    }
  }

  applyOutline(outlineHex = OUTLINE): void {
    const [or, og, ob] = PxBuf.parseHex(outlineHex);
    const src = new Uint8ClampedArray(this.data);
    const opaque = (x: number, y: number): boolean => {
      if (!this.inBounds(x, y)) return false;
      return src[(y * this.w + x) * 4 + 3] >= 180;
    };
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (opaque(x, y)) continue;
        if (opaque(x - 1, y) || opaque(x + 1, y) || opaque(x, y - 1) || opaque(x, y + 1)) {
          const idx = (y * this.w + x) * 4;
          this.data[idx] = or;
          this.data[idx + 1] = og;
          this.data[idx + 2] = ob;
          this.data[idx + 3] = 255;
        }
      }
    }
  }

  toCanvas(): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = this.w;
    c.height = this.h;
    const ctx = c.getContext('2d');
    if (ctx) {
      const img = ctx.createImageData(this.w, this.h);
      img.data.set(this.data);
      ctx.putImageData(img, 0, 0);
    }
    return c;
  }
}

// ---------------------------------------------------------------------------
// Pixel-grid drawing helpers (no smooth arcs, no anti-aliased strokes)
// ---------------------------------------------------------------------------

/** Draws a crisp integer-snapped pixel line (Bresenham) using `size x size` blocks. */
export function drawPixelLine(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  size = FX_PIXEL_SCALE,
  stepSkip = 1
): void {
  let ix0 = Math.round(x0 / size);
  let iy0 = Math.round(y0 / size);
  const ix1 = Math.round(x1 / size);
  const iy1 = Math.round(y1 / size);
  const dx = Math.abs(ix1 - ix0);
  const dy = Math.abs(iy1 - iy0);
  const sx = ix0 < ix1 ? 1 : -1;
  const sy = iy0 < iy1 ? 1 : -1;
  let err = dx - dy;
  let count = 0;

  while (true) {
    if (stepSkip <= 1 || count % stepSkip === 0) {
      ctx.fillRect(ix0 * size, iy0 * size, size, size);
    }
    if (ix0 === ix1 && iy0 === iy1) break;
    const e2 = 2 * err;
    if (e2 > -dy) {
      err -= dy;
      ix0 += sx;
    }
    if (e2 < dx) {
      err += dx;
      iy0 += sy;
    }
    count++;
  }
}

/** Draws a crisp pixel-stepped quadratic curve (used for totem root wires & tethers). */
export function drawPixelQuadCurve(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  cx: number,
  cy: number,
  x1: number,
  y1: number,
  size = FX_PIXEL_SCALE,
  dashPeriod = 0,
  dashOn = 0,
  phaseOffset = 0
): void {
  const approxLen = Math.hypot(cx - x0, cy - y0) + Math.hypot(x1 - cx, y1 - cy);
  const steps = Math.max(4, Math.ceil(approxLen / size));
  let lastGx = -99999;
  let lastGy = -99999;
  let drawn = 0;

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const inv = 1 - t;
    const x = inv * inv * x0 + 2 * inv * t * cx + t * t * x1;
    const y = inv * inv * y0 + 2 * inv * t * cy + t * t * y1;
    const gx = Math.round(x / size);
    const gy = Math.round(y / size);
    if (gx === lastGx && gy === lastGy) continue;
    lastGx = gx;
    lastGy = gy;
    if (dashPeriod > 0) {
      const idx = (drawn + Math.floor(phaseOffset)) % dashPeriod;
      if (idx < dashOn) ctx.fillRect(gx * size, gy * size, size, size);
    } else {
      ctx.fillRect(gx * size, gy * size, size, size);
    }
    drawn++;
  }
}

/** Draws a crisp pixel-stepped ring/arc using snapped `size x size` blocks. */
export function drawPixelArcDots(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  startAngle = 0,
  endAngle = Math.PI * 2,
  spacingPx = 6,
  size = FX_PIXEL_SCALE
): void {
  const span = Math.max(0, endAngle - startAngle);
  if (span <= 0.001 || radius <= 1) return;
  const arcLen = span * radius;
  const count = Math.max(4, Math.round(arcLen / Math.max(size, spacingPx)));
  for (let i = 0; i < count; i++) {
    const a = startAngle + (i / count) * span;
    const px = Math.round((cx + Math.cos(a) * radius) / size) * size;
    const py = Math.round((cy + Math.sin(a) * radius) / size) * size;
    ctx.fillRect(px - size * 0.5, py - size * 0.5, size, size);
  }
}

/**
 * Draws a continuous, solid pixel-art arc snapped strictly to a `size`-pixel grid
 * (zero anti-aliasing, zero smooth canvas strokes).
 */
export function drawPixelArc(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  startAngle: number,
  endAngle: number,
  size = FX_PIXEL_SCALE,
  thicknessBlocks = 1
): void {
  const span = endAngle - startAngle;
  if (span <= 0.001 || radius <= 1) return;
  const halfT = (Math.max(1, thicknessBlocks) - 1) * 0.5;
  const outerR = radius + halfT * size;
  const steps = Math.max(4, Math.ceil((span * outerR) / (size * 0.6)));
  for (let t = 0; t < Math.max(1, thicknessBlocks); t++) {
    const r = radius + (t - halfT) * size;
    if (r <= 0.5) continue;
    let lastGx = -99999;
    let lastGy = -99999;
    for (let i = 0; i <= steps; i++) {
      const a = startAngle + (i / steps) * span;
      const gx = Math.round((cx + Math.cos(a) * r) / size);
      const gy = Math.round((cy + Math.sin(a) * r) / size);
      if (gx === lastGx && gy === lastGy) continue;
      lastGx = gx;
      lastGy = gy;
      ctx.fillRect(gx * size, gy * size, size, size);
    }
  }
}

/**
 * Fills a regular hexagon using horizontal integer-snapped scanline tiles
 * so dome fields match the flat pixel-grid sanctuary washes in the arena.
 */
export function drawPixelHexFill(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  rotation: number,
  tile = 8
): void {
  const verts: { x: number; y: number }[] = [];
  let minY = Infinity;
  let maxY = -Infinity;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + rotation;
    const vx = cx + Math.cos(a) * radius;
    const vy = cy + Math.sin(a) * radius;
    verts.push({ x: vx, y: vy });
    if (vy < minY) minY = vy;
    if (vy > maxY) maxY = vy;
  }
  const startY = Math.floor(minY / tile) * tile;
  for (let gy = startY; gy <= maxY; gy += tile) {
    const sy = gy + tile * 0.5;
    let minX = Infinity;
    let maxX = -Infinity;
    for (let i = 0; i < 6; i++) {
      const v0 = verts[i];
      const v1 = verts[(i + 1) % 6];
      if ((v0.y <= sy && v1.y > sy) || (v1.y <= sy && v0.y > sy)) {
        const ix = v0.x + ((sy - v0.y) / (v1.y - v0.y)) * (v1.x - v0.x);
        if (ix < minX) minX = ix;
        if (ix > maxX) maxX = ix;
      }
    }
    if (maxX > minX) {
      const rx = Math.ceil(minX / tile) * tile;
      const rw = Math.floor(maxX / tile) * tile - rx;
      if (rw > 0) ctx.fillRect(rx, gy, rw, tile);
    }
  }
}

// ---------------------------------------------------------------------------
// Cached Sprite Builders
// ---------------------------------------------------------------------------
const playerBoltCache = new Map<string, HTMLCanvasElement>();
const enemyOrbCache = new Map<string, HTMLCanvasElement>();
const gravityOrbCache = new Map<string, HTMLCanvasElement[]>();

export function getPlayerBoltSprite(mainHex: string, accentHex: string): HTMLCanvasElement {
  const key = `${mainHex}|${accentHex}`;
  const cached = playerBoltCache.get(key);
  if (cached) return cached;

  // 12x6 crisp pixel blaster bolt facing +X
  const b = new PxBuf(12, 6);
  b.rect(1, 2, 9, 2, mainHex);
  b.rect(4, 1, 5, 4, mainHex);
  b.rect(5, 2, 5, 2, accentHex);
  b.rect(8, 2, 2, 2, WHITE);
  b.applyOutline(OUTLINE);
  const c = b.toCanvas();
  playerBoltCache.set(key, c);
  return c;
}

export function getGravityOrbSprite(mainHex: string, accentHex: string, frame: 0 | 1): HTMLCanvasElement {
  const key = `${mainHex}|${accentHex}`;
  let pair = gravityOrbCache.get(key);
  if (!pair) {
    const makeFrame = (f: 0 | 1) => {
      const b = new PxBuf(14, 14);
      // Outer rotating pixel singularity ring
      b.disc(6.5, 6.5, 4.6, mainHex);
      b.disc(6.5, 6.5, 3.0, '#0C4A6E');
      b.diamond(6.5, 6.5, 2.2, accentHex);
      b.rect(6, 6, 2, 2, WHITE);
      // Orbiting pixel motes
      if (f === 0) {
        b.px(2, 2, accentHex);
        b.px(11, 11, accentHex);
        b.px(11, 3, WHITE);
      } else {
        b.px(11, 2, accentHex);
        b.px(2, 11, accentHex);
        b.px(2, 10, WHITE);
      }
      b.applyOutline(OUTLINE);
      return b.toCanvas();
    };
    pair = [makeFrame(0), makeFrame(1)];
    gravityOrbCache.set(key, pair);
  }
  return pair[frame];
}

export function getEnemyOrbSprite(colorHex: string): HTMLCanvasElement {
  const cached = enemyOrbCache.get(colorHex);
  if (cached) return cached;

  const b = new PxBuf(9, 9);
  b.disc(4, 4, 3.1, colorHex);
  b.rect(3, 3, 3, 3, '#FFFBEB');
  b.px(3, 3, WHITE);
  b.applyOutline(OUTLINE);
  const c = b.toCanvas();
  enemyOrbCache.set(colorHex, c);
  return c;
}

export interface FxSpriteLibrary {
  cryoShard: HTMLCanvasElement;
  muzzleStar: HTMLCanvasElement[]; // 2 frames (8x8)
  muzzleFan: HTMLCanvasElement[]; // 3 frames (20x20)
  bounceFlash: HTMLCanvasElement[]; // 3 frames (14x14)
  wildcardRing: HTMLCanvasElement[]; // 3 frames (14x14) normal
  wildcardRingHigh: HTMLCanvasElement[]; // 3 frames (18x18) high roll
  stormSurge: HTMLCanvasElement[]; // 3 frames (18x18)
  beamImpact: HTMLCanvasElement[]; // 2 frames (12x12)
  gravityCore: HTMLCanvasElement[]; // 2 frames (14x14)
  earthShield: HTMLCanvasElement; // 8x8
  lightningOrb: HTMLCanvasElement[]; // 2 frames (9x9)
  shardCrystal: HTMLCanvasElement[]; // 2 frames (9x10)
}

let cachedFx: FxSpriteLibrary | null = null;

function buildCryoShard(): HTMLCanvasElement {
  const b = new PxBuf(12, 7);
  b.rect(2, 2, 7, 3, '#0284C7');
  b.rect(4, 1, 4, 5, '#38BDF8');
  b.rect(7, 2, 3, 3, '#7DD3FC');
  b.px(10, 3, '#BAE6FD');
  b.rect(4, 2, 4, 2, '#E0F2FE');
  b.rect(7, 3, 2, 1, WHITE);
  b.applyOutline(OUTLINE);
  return b.toCanvas();
}

function buildMuzzleStar(frame: 0 | 1): HTMLCanvasElement {
  const b = new PxBuf(8, 8);
  const col = frame === 0 ? '#BAE6FD' : '#6EE7B7';
  b.rect(3, 1, 2, 6, col);
  b.rect(1, 3, 6, 2, col);
  b.rect(3, 3, 2, 2, WHITE);
  b.px(2, 2, col);
  b.px(5, 2, col);
  b.px(2, 5, col);
  b.px(5, 5, col);
  return b.toCanvas();
}

function buildMuzzleFan(frame: 0 | 1 | 2): HTMLCanvasElement {
  // 20x20 scatter burst cone pointing +X from (2, 10)
  const b = new PxBuf(20, 20);
  const r = 6 + frame * 4;
  const mainCol = frame === 0 ? WHITE : '#7DD3FC';
  const rimCol = frame === 2 ? '#38BDF8' : '#E0F2FE';
  for (let y = 0; y < 20; y++) {
    for (let x = 2; x < 20; x++) {
      const dx = x - 2;
      const dy = y - 9.5;
      const dist = Math.hypot(dx, dy);
      const ang = Math.abs(Math.atan2(dy, dx));
      if (ang <= 0.52 && dist >= r - 2 && dist <= r + 1.2) {
        b.px(x, y, dist > r - 0.5 ? rimCol : mainCol);
      }
    }
  }
  // Scatter pixel sparks
  b.px(3 + r, 9 - frame * 2, WHITE);
  b.px(3 + r, 10 + frame * 2, WHITE);
  b.px(2 + Math.floor(r * 0.7), 9, '#BAE6FD');
  return b.toCanvas();
}

function buildDiamondBurst(size: number, frame: 0 | 1 | 2, outer: string, inner: string): HTMLCanvasElement {
  const b = new PxBuf(size, size);
  const c = (size - 1) * 0.5;
  const maxR = Math.floor(size * 0.44);
  const r = Math.min(maxR, 2 + frame * Math.max(1, Math.floor((maxR - 2) / 2)));
  const ri = Math.ceil(r);
  for (let dy = -ri; dy <= ri; dy++) {
    for (let dx = -ri; dx <= ri; dx++) {
      const md = Math.abs(dx) + Math.abs(dy);
      if (md >= r - 0.8 && md <= r + 0.4) {
        b.px(c + dx, c + dy, outer);
      } else if (frame === 0 && md < r - 0.8) {
        b.px(c + dx, c + dy, inner);
      }
    }
  }
  if (frame < 2) {
    b.px(c, c - r - 1, WHITE);
    b.px(c, c + r + 1, WHITE);
    b.px(c - r - 1, c, WHITE);
    b.px(c + r + 1, c, WHITE);
  }
  return b.toCanvas();
}

function buildRingBurst(size: number, frame: 0 | 1 | 2, outer: string, accent: string): HTMLCanvasElement {
  const b = new PxBuf(size, size);
  const c = (size - 1) * 0.5;
  const maxR = size * 0.44;
  const r = 2.2 + (frame / 2) * (maxR - 2.2);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const d = Math.hypot(x - c, y - c);
      if (Math.abs(d - r) <= 0.72) {
        b.px(x, y, (x + y) % 3 === 0 ? accent : outer);
      }
    }
  }
  if (frame < 2) {
    b.px(c, c - Math.round(r) - 1, WHITE);
    b.px(c, c + Math.round(r) + 1, WHITE);
  }
  return b.toCanvas();
}

function buildBeamImpact(frame: 0 | 1): HTMLCanvasElement {
  const b = new PxBuf(12, 12);
  const outer = frame === 0 ? '#38BDF8' : '#5EEAD4';
  b.diamond(5.5, 5.5, frame === 0 ? 4.2 : 3.2, outer);
  b.rect(4, 4, 4, 4, '#E0F2FE');
  b.rect(5, 5, 2, 2, WHITE);
  if (frame === 0) {
    b.px(5, 0, WHITE);
    b.px(6, 11, WHITE);
    b.px(0, 5, '#BAE6FD');
    b.px(11, 6, '#BAE6FD');
  } else {
    b.px(1, 1, WHITE);
    b.px(10, 1, WHITE);
    b.px(1, 10, '#BAE6FD');
    b.px(10, 10, '#BAE6FD');
  }
  return b.toCanvas();
}

function buildGravityCore(frame: 0 | 1): HTMLCanvasElement {
  const b = new PxBuf(14, 14);
  b.disc(6.5, 6.5, frame === 0 ? 5.2 : 4.4, '#0284C7');
  b.disc(6.5, 6.5, 3.6, '#0C4A6E');
  b.disc(6.5, 6.5, 2.2, '#38BDF8');
  b.rect(6, 6, 2, 2, '#BAE6FD');
  if (frame === 0) {
    b.px(1, 5, '#7DD3FC');
    b.px(12, 8, '#7DD3FC');
  } else {
    b.px(5, 1, '#7DD3FC');
    b.px(8, 12, '#7DD3FC');
  }
  b.applyOutline(OUTLINE);
  return b.toCanvas();
}

function buildEarthShield(): HTMLCanvasElement {
  const b = new PxBuf(8, 8);
  b.diamond(3.5, 3.5, 2.8, '#0C4A6E');
  b.px(3, 1, '#7DD3FC');
  b.px(4, 1, '#7DD3FC');
  b.px(1, 3, '#38BDF8');
  b.px(6, 3, '#38BDF8');
  b.px(3, 6, '#0284C7');
  b.px(4, 6, '#0284C7');
  b.rect(3, 3, 2, 2, '#BAE6FD');
  b.px(3, 3, WHITE);
  b.applyOutline(OUTLINE);
  return b.toCanvas();
}

function buildLightningOrb(frame: 0 | 1): HTMLCanvasElement {
  const b = new PxBuf(9, 9);
  b.disc(4, 4, 2.8, '#38BDF8');
  b.rect(3, 3, 3, 3, '#E0F2FE');
  b.px(4, 4, WHITE);
  if (frame === 0) {
    b.px(1, 2, '#BAE6FD');
    b.px(7, 6, '#BAE6FD');
    b.px(4, 0, '#7DD3FC');
  } else {
    b.px(7, 2, '#BAE6FD');
    b.px(1, 6, '#BAE6FD');
    b.px(8, 4, '#7DD3FC');
  }
  b.applyOutline(OUTLINE);
  return b.toCanvas();
}

function buildShardCrystal(frame: 0 | 1): HTMLCanvasElement {
  // 9x10 pale cyan-white pickup crystal matching FIXED_COMBAT_COLORS.shardFill / shardGlow
  const b = new PxBuf(9, 10);
  // Faceted diamond-crystal core
  b.px(4, 1, '#E0FCFF');
  b.rect(3, 2, 3, 1, '#A5F3FC');
  b.px(3, 2, '#E0FCFF');
  b.rect(2, 3, 5, 3, '#22D3EE');
  b.rect(2, 3, 3, 2, '#A5F3FC');
  b.rect(3, 3, 2, 2, '#E0FCFF');
  b.rect(5, 4, 2, 2, '#0E7490');
  b.rect(3, 6, 3, 1, '#0E7490');
  b.px(3, 6, '#22D3EE');
  b.px(4, 7, '#0E7490');
  // Alternating bright white pixel gleam
  if (frame === 0) {
    b.px(4, 1, WHITE);
    b.px(3, 3, WHITE);
    b.px(7, 2, '#A5F3FC');
  } else {
    b.px(4, 3, WHITE);
    b.px(3, 4, '#E0FCFF');
    b.px(1, 5, '#A5F3FC');
  }
  b.applyOutline(OUTLINE);
  return b.toCanvas();
}

export function getFxSprites(): FxSpriteLibrary {
  if (cachedFx) return cachedFx;
  cachedFx = {
    cryoShard: buildCryoShard(),
    muzzleStar: [buildMuzzleStar(0), buildMuzzleStar(1)],
    muzzleFan: [buildMuzzleFan(0), buildMuzzleFan(1), buildMuzzleFan(2)],
    bounceFlash: [
      buildDiamondBurst(14, 0, '#BAE6FD', '#38BDF8'),
      buildDiamondBurst(14, 1, '#7DD3FC', '#38BDF8'),
      buildDiamondBurst(14, 2, '#38BDF8', '#0284C7'),
    ],
    wildcardRing: [
      buildRingBurst(14, 0, '#7DD3FC', WHITE),
      buildRingBurst(14, 1, '#38BDF8', '#BAE6FD'),
      buildRingBurst(14, 2, '#0284C7', '#7DD3FC'),
    ],
    wildcardRingHigh: [
      buildRingBurst(18, 0, '#6EE7B7', WHITE),
      buildRingBurst(18, 1, '#34D399', '#A7F3D0'),
      buildRingBurst(18, 2, '#10B981', '#6EE7B7'),
    ],
    stormSurge: [
      buildRingBurst(18, 0, '#BAE6FD', WHITE),
      buildRingBurst(18, 1, '#7DD3FC', '#E0F2FE'),
      buildRingBurst(18, 2, '#38BDF8', '#7DD3FC'),
    ],
    beamImpact: [buildBeamImpact(0), buildBeamImpact(1)],
    gravityCore: [buildGravityCore(0), buildGravityCore(1)],
    earthShield: buildEarthShield(),
    lightningOrb: [buildLightningOrb(0), buildLightningOrb(1)],
    shardCrystal: [buildShardCrystal(0), buildShardCrystal(1)],
  };
  return cachedFx;
}
