export type BossKindKey = 'void' | 'cryo' | 'arc';

/**
 * Matches ARENA_ART_PIXEL_SIZE / HERO_PIXEL_SCALE / ENEMY_PIXEL_SCALE (2):
 * Native 48x48 pixel-art boss frames render at crisp 96x96 CSS pixels,
 * matching boss hit radii (38..40px) with room for separating plates and flares.
 */
export const BOSS_PIXEL_SCALE = 2;

export interface BossFrameBundle {
  sprite: HTMLCanvasElement;
  flash: HTMLCanvasElement;
  rim: HTMLCanvasElement;
  ghostCyan?: HTMLCanvasElement;
}

export interface VoidBossSpriteSet {
  idle: BossFrameBundle[]; // 2 frames
  charge: BossFrameBundle[]; // 2 frames
  spread: BossFrameBundle[]; // 2 frames
  summon: BossFrameBundle[]; // 2 frames
  ring: BossFrameBundle[]; // 2 frames
  glitch: BossFrameBundle;
  eyeNormal: HTMLCanvasElement;
  eyeSlit: HTMLCanvasElement;
  eyeWide: HTMLCanvasElement;
  keeperNode: HTMLCanvasElement[]; // 2 frames (10x10)
  keeperPurge: HTMLCanvasElement[]; // 2 frames (10x10)
  microNode: HTMLCanvasElement[]; // 2 frames (8x8)
}

export interface CryoBossSpriteSet {
  idle: BossFrameBundle[]; // 2 frames
  shard: BossFrameBundle[]; // 2 frames
  beam: BossFrameBundle[]; // 2 frames
}

export interface ArcBossSpriteSet {
  idle: BossFrameBundle[]; // 2 frames
  charge: BossFrameBundle[]; // 2 frames
  strike: BossFrameBundle[]; // 2 frames
}

export interface BossSpriteRegistry {
  void: VoidBossSpriteSet;
  cryo: CryoBossSpriteSet;
  arc: ArcBossSpriteSet;
}

// ---------------------------------------------------------------------------
// Shared Pixel Buffer Helper (strict integer grid, zero anti-aliasing)
// ---------------------------------------------------------------------------
type RGBA = [number, number, number, number];

class PixelBuf {
  readonly w: number;
  readonly h: number;
  readonly data: Uint8ClampedArray;

  constructor(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.data = new Uint8ClampedArray(w * h * 4);
  }

  private static parseHex(hex: string, alpha = 255): RGBA {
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
      this.data[idx] = 0;
      this.data[idx + 1] = 0;
      this.data[idx + 2] = 0;
      this.data[idx + 3] = 0;
      return;
    }
    const [r, g, b] = PixelBuf.parseHex(color);
    this.data[idx] = r;
    this.data[idx + 1] = g;
    this.data[idx + 2] = b;
    this.data[idx + 3] = alpha;
  }

  isOpaque(x: number, y: number): boolean {
    if (!this.inBounds(x, y)) return false;
    return this.data[(y * this.w + x) * 4 + 3] >= 128;
  }

  rect(x: number, y: number, w: number, h: number, color: string | null, alpha = 255): void {
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) {
        this.px(x + dx, y + dy, color, alpha);
      }
    }
  }

  line(x0: number, y0: number, x1: number, y1: number, color: string, alpha = 255): void {
    let ix0 = Math.round(x0);
    let iy0 = Math.round(y0);
    const ix1 = Math.round(x1);
    const iy1 = Math.round(y1);
    const dx = Math.abs(ix1 - ix0);
    const dy = Math.abs(iy1 - iy0);
    const sx = ix0 < ix1 ? 1 : -1;
    const sy = iy0 < iy1 ? 1 : -1;
    let err = dx - dy;
    while (true) {
      this.px(ix0, iy0, color, alpha);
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
    }
  }

  disc(cx: number, cy: number, r: number, color: string | null, alpha = 255): void {
    const r2 = r * r;
    const minX = Math.floor(cx - r);
    const maxX = Math.ceil(cx + r);
    const minY = Math.floor(cy - r);
    const maxY = Math.ceil(cy + r);
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const dx = x - cx;
        const dy = y - cy;
        if (dx * dx + dy * dy <= r2) {
          this.px(x, y, color, alpha);
        }
      }
    }
  }

  ellipse(cx: number, cy: number, rx: number, ry: number, color: string | null, alpha = 255): void {
    const minX = Math.floor(cx - rx);
    const maxX = Math.ceil(cx + rx);
    const minY = Math.floor(cy - ry);
    const maxY = Math.ceil(cy + ry);
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const nx = (x - cx) / rx;
        const ny = (y - cy) / ry;
        if (nx * nx + ny * ny <= 1) {
          this.px(x, y, color, alpha);
        }
      }
    }
  }

  diamond(cx: number, cy: number, r: number, color: string | null, alpha = 255): void {
    const ri = Math.ceil(r);
    for (let dy = -ri; dy <= ri; dy++) {
      for (let dx = -ri; dx <= ri; dx++) {
        if (Math.abs(dx) + Math.abs(dy) <= r) {
          this.px(cx + dx, cy + dy, color, alpha);
        }
      }
    }
  }

  /**
   * Adds a crisp 1px dark exterior pixel outline matching static_mite_sheet /
   * oculus_sentry_sheet / hull_warden_sheet / conduit_px_* (#0B1020).
   */
  applyOutline(outlineHex = '#0B1020', fourWay = true): void {
    const [or, og, ob] = PixelBuf.parseHex(outlineHex);
    const src = new Uint8ClampedArray(this.data);
    const opaque = (x: number, y: number): boolean => {
      if (!this.inBounds(x, y)) return false;
      return src[(y * this.w + x) * 4 + 3] >= 200;
    };

    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (opaque(x, y)) continue;
        let hit =
          opaque(x - 1, y) || opaque(x + 1, y) || opaque(x, y - 1) || opaque(x, y + 1);
        if (!hit && !fourWay) {
          hit =
            opaque(x - 1, y - 1) ||
            opaque(x + 1, y - 1) ||
            opaque(x - 1, y + 1) ||
            opaque(x + 1, y + 1);
        }
        if (hit) {
          const idx = (y * this.w + x) * 4;
          this.data[idx] = or;
          this.data[idx + 1] = og;
          this.data[idx + 2] = ob;
          this.data[idx + 3] = 255;
        }
      }
    }
  }

  blit(other: PixelBuf, ox: number, oy: number): void {
    for (let y = 0; y < other.h; y++) {
      for (let x = 0; x < other.w; x++) {
        const sIdx = (y * other.w + x) * 4;
        const sa = other.data[sIdx + 3];
        if (sa <= 0) continue;
        const tx = ox + x;
        const ty = oy + y;
        if (!this.inBounds(tx, ty)) continue;
        const dIdx = (ty * this.w + tx) * 4;
        this.data[dIdx] = other.data[sIdx];
        this.data[dIdx + 1] = other.data[sIdx + 1];
        this.data[dIdx + 2] = other.data[sIdx + 2];
        this.data[dIdx + 3] = sa;
      }
    }
  }

  clone(): PixelBuf {
    const out = new PixelBuf(this.w, this.h);
    out.data.set(this.data);
    return out;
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
// Sprite Bundle Builders (exact match to enemySprites.ts)
// ---------------------------------------------------------------------------
function buildSolidTint(sprite: HTMLCanvasElement, color: string): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = sprite.width;
  out.height = sprite.height;
  const ctx = out.getContext('2d');
  if (!ctx) return out;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sprite, 0, 0);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, out.width, out.height);
  ctx.globalCompositeOperation = 'source-over';
  return out;
}

/**
 * Builds the exact 1px hot-red (#FF3B5C) exterior silhouette rim at 2x scaled
 * screen resolution, identical to enemySprites.ts so bosses share the same threat read.
 */
function buildThreatRim(sprite: HTMLCanvasElement, scale = BOSS_PIXEL_SCALE): HTMLCanvasElement {
  const sw = sprite.width * scale;
  const sh = sprite.height * scale;

  const tmp = document.createElement('canvas');
  tmp.width = sw;
  tmp.height = sh;
  const tmpCtx = tmp.getContext('2d', { willReadFrequently: true });

  const rw = sw + 2;
  const rh = sh + 2;
  const rim = document.createElement('canvas');
  rim.width = rw;
  rim.height = rh;
  const rimCtx = rim.getContext('2d');
  if (!tmpCtx || !rimCtx) return rim;

  tmpCtx.imageSmoothingEnabled = false;
  tmpCtx.drawImage(sprite, 0, 0, sw, sh);
  const srcData = tmpCtx.getImageData(0, 0, sw, sh).data;

  const outImg = rimCtx.createImageData(rw, rh);
  const dst = outImg.data;

  const isOpaque = (sx: number, sy: number): boolean => {
    if (sx < 0 || sx >= sw || sy < 0 || sy >= sh) return false;
    return srcData[(sy * sw + sx) * 4 + 3] >= 240;
  };

  for (let ry = 0; ry < rh; ry++) {
    const sy = ry - 1;
    for (let rx = 0; rx < rw; rx++) {
      const sx = rx - 1;
      if (isOpaque(sx, sy)) continue;
      if (
        isOpaque(sx - 1, sy) ||
        isOpaque(sx + 1, sy) ||
        isOpaque(sx, sy - 1) ||
        isOpaque(sx, sy + 1)
      ) {
        const dIdx = (ry * rw + rx) * 4;
        dst[dIdx] = 255; // #FF3B5C
        dst[dIdx + 1] = 59;
        dst[dIdx + 2] = 92;
        dst[dIdx + 3] = 255;
      }
    }
  }

  rimCtx.putImageData(outImg, 0, 0);
  return rim;
}

function makeBundle(buf: PixelBuf, includeGhost = false): BossFrameBundle {
  const sprite = buf.toCanvas();
  return {
    sprite,
    flash: buildSolidTint(sprite, '#ffffff'),
    rim: buildThreatRim(sprite, BOSS_PIXEL_SCALE),
    ghostCyan: includeGhost ? buildSolidTint(sprite, '#38bdf8') : undefined,
  };
}

// ---------------------------------------------------------------------------
// Palette Constants (directly sampled from oculus_sentry_sheet, hull_warden_sheet,
// harmonic_totem_sheet, and static_mite_sheet)
// ---------------------------------------------------------------------------
const OUTLINE = '#0B1020';

// Slate armor (Oculus Sentry sibling)
const SLATE_DARK = '#161B26';
const SLATE_MID = '#232A38';
const SLATE_BASE = '#343C4A';
const SLATE_LIGHT = '#4E5868';
const SLATE_SPEC = '#6E7A8F';

// Tarnished Keeper brass (Oculus Sentry / Harmonic Totem)
const BRASS_DARK = '#6E4E1E';
const BRASS_MID = '#B08A38';
const BRASS_BASE = '#C9A24A';
const BRASS_LIGHT = '#ECC978';

// Crimson optical core & purge heat
const RED_DARK = '#5B0D1D';
const RED_DEEP = '#991B1B';
const RED_MID = '#DC2626';
const RED_BRIGHT = '#FF3B5C';
const RED_PINK = '#FF8FA3';
const MAGENTA = '#D946EF';
const MAGENTA_BRIGHT = '#F0ABFC';

// Thruster / cryo cyan
const CYAN_DEEP = '#0C4A6E';
const CYAN_DARK = '#0284C7';
const CYAN_MID = '#38BDF8';
const CYAN_LIGHT = '#7DD3FC';
const CYAN_PALE = '#BAE6FD';
const WHITE = '#FFFFFF';

// Weathered bronze/copper (Hull-Warden sibling for Tempest Conductor)
const COPPER_DARK = '#4A2810';
const COPPER_MID = '#7E4218';
const COPPER_BASE = '#B46828';
const COPPER_LIGHT = '#D88D42';
const COPPER_SPEC = '#F0B46C';

// Arc gold
const GOLD_DARK = '#B45309';
const GOLD_MID = '#F59E0B';
const GOLD_BRIGHT = '#FDE047';

// ---------------------------------------------------------------------------
// BOSS 1: Feral Keeper Watch-Node (48x48 art px -> 96x96 screen px)
// Direct bigger sibling to oculus_sentry_sheet.png!
// ---------------------------------------------------------------------------
function drawVoidBossFrame(
  mode: 'idle' | 'charge' | 'spread' | 'summon' | 'ring' | 'glitch',
  frame: 0 | 1
): PixelBuf {
  const b = new PixelBuf(48, 48);
  const cx = 23.5;
  const cy = 22.5;

  // Inner spherical core chassis (dark riveted slate-navy with heat glow when venting)
  const coreR = mode === 'ring' ? 14.5 : 13.5;
  for (let y = 0; y < 48; y++) {
    for (let x = 0; x < 48; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const d = Math.hypot(dx, dy);
      if (d <= coreR) {
        if (mode === 'ring' && d >= coreR - 2.6) {
          b.px(x, y, frame === 0 ? RED_BRIGHT : RED_PINK);
        } else if (mode === 'ring' && d >= coreR - 4.2) {
          b.px(x, y, RED_MID);
        } else {
          // Top-left lit sphere shading
          const light = -dx * 0.65 - dy * 0.75;
          if (light > 5) b.px(x, y, SLATE_BASE);
          else if (light > -2) b.px(x, y, SLATE_MID);
          else b.px(x, y, SLATE_DARK);
        }
      }
    }
  }

  // Subtle brass inner calibration ring on the core sphere
  for (let y = 0; y < 48; y++) {
    for (let x = 0; x < 48; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const d = Math.hypot(dx, dy);
      if (d >= 10.6 && d <= 12.1) {
        // Segmented along cardinal seams
        if (Math.abs(dx) > 1.8 && Math.abs(dy) > 1.8) {
          const top = dy < 0;
          b.px(x, y, top ? BRASS_LIGHT : BRASS_BASE);
        }
      }
    }
  }

  // Central dark recessed optical visor socket (eye drawn dynamically in engine so it tracks!)
  for (let dy = -6; dy <= 5; dy++) {
    for (let dx = -7; dx <= 6; dx++) {
      if (Math.abs(dx + 0.5) <= 6.2 && Math.abs(dy + 0.5) <= 4.6) {
        const corner = Math.abs(dx + 0.5) > 4.5 && Math.abs(dy + 0.5) > 3.2;
        if (!corner) b.px(24 + dx, 23 + dy, OUTLINE);
      }
    }
  }

  // Signature Oculus Sentry brass viewport frame around the eye cavity
  const bezelColor = mode === 'charge' ? RED_PINK : mode === 'ring' ? WHITE : BRASS_LIGHT;
  const bezelMid = mode === 'charge' ? RED_BRIGHT : mode === 'ring' ? BRASS_LIGHT : BRASS_BASE;
  b.rect(18, 17, 12, 1, bezelColor);
  b.rect(17, 18, 14, 1, bezelMid);
  b.rect(18, 28, 12, 1, BRASS_DARK);
  b.rect(17, 27, 14, 1, bezelMid);
  b.rect(16, 19, 1, 8, bezelMid);
  b.rect(31, 19, 1, 8, BRASS_DARK);
  // Corner rivets
  b.px(17, 18, WHITE);
  b.px(30, 18, BRASS_LIGHT);
  b.px(17, 27, BRASS_BASE);
  b.px(30, 27, BRASS_DARK);

  // Outer 4 segmented curved Keeper armor plates (NW, NE, SW, SE)
  // Dynamic shift per state: clamped tight on charge, wide open on ring purge!
  const plateShift =
    mode === 'charge' ? -1.8 : mode === 'ring' ? 3.2 : mode === 'summon' ? 1.2 : 0;
  const gapMin =
    mode === 'charge' ? 1.2 : mode === 'ring' ? 3.3 : mode === 'summon' ? 2.6 : 2.1;
  const rInner = 13.4;
  const rOuter = 17.8;

  const quadrants: Array<{ sx: number; sy: number }> = [
    { sx: -1, sy: -1 }, // NW
    { sx: 1, sy: -1 },  // NE
    { sx: -1, sy: 1 },  // SW
    { sx: 1, sy: 1 },   // SE
  ];

  for (const q of quadrants) {
    const ox = q.sx * plateShift;
    const oy = q.sy * plateShift;

    for (let y = 0; y < 48; y++) {
      for (let x = 0; x < 48; x++) {
        const dx = x - cx - ox;
        const dy = y - cy - oy;
        if (Math.sign(dx) !== q.sx || Math.sign(dy) !== q.sy) continue;
        if (Math.abs(dx) < gapMin || Math.abs(dy) < gapMin) continue;
        const d = Math.hypot(dx, dy);
        if (d < rInner || d > rOuter) continue;

        // Crisp bevel shading: top-left plates catch skylight, bottom-right darker
        let col = SLATE_BASE;
        const light = -dx * 0.55 - dy * 0.72;
        if (d > rOuter - 1.2) {
          col = light > 2 ? SLATE_SPEC : light > -6 ? SLATE_LIGHT : SLATE_MID;
        } else if (d < rInner + 1.1) {
          col = mode === 'ring' ? RED_BRIGHT : SLATE_DARK;
        } else if (light > 5) {
          col = SLATE_LIGHT;
        } else if (light < -5) {
          col = SLATE_DARK;
        } else if (light < 0) {
          col = SLATE_MID;
        }

        // Weathered seam groove across mid-plate
        if (Math.abs(Math.abs(dx) - Math.abs(dy)) < 0.7 && d > rInner + 1.5 && d < rOuter - 1.6) {
          col = mode === 'summon' ? MAGENTA : SLATE_DARK;
        }

        b.px(x, y, col);
      }
    }

    // Brass clamp lug & rivet on each outer armor plate
    const lx = Math.round(cx + ox + q.sx * 11.2);
    const ly = Math.round(cy + oy + q.sy * 11.2);
    b.rect(lx - 1, ly - 1, 3, 2, q.sy < 0 ? BRASS_LIGHT : BRASS_BASE);
    b.px(lx, ly, mode === 'spread' ? RED_PINK : q.sy < 0 ? WHITE : BRASS_DARK);

    // Subtle weathering chip on bottom/side plates
    const wx = Math.round(cx + ox + q.sx * 14.5);
    const wy = Math.round(cy + oy + q.sy * 6.5);
    b.px(wx, wy, SLATE_DARK);
    b.px(wx + q.sx, wy, mode === 'charge' ? RED_BRIGHT : SLATE_LIGHT);
  }

  // Side stub stabilizers (matching Oculus Sentry ear lugs)
  const earOff = mode === 'ring' ? 3 : mode === 'charge' ? -1 : 0;
  b.rect(4 - earOff, 20, 2, 6, BRASS_BASE);
  b.px(4 - earOff, 20, BRASS_LIGHT);
  b.px(4 - earOff, 25, BRASS_DARK);
  b.rect(42 + earOff, 20, 2, 6, BRASS_BASE);
  b.px(43 + earOff, 20, BRASS_LIGHT);
  b.px(43 + earOff, 25, BRASS_DARK);

  // Vent / seam glow pips during attacks
  if (mode === 'ring') {
    const glow = frame === 0 ? RED_PINK : WHITE;
    // Cardinal & diagonal purge flare sparks escaping between plates
    b.rect(23, 3, 2, 4, RED_BRIGHT);
    b.px(23, 4, glow);
    b.rect(23, 39, 2, 4, RED_BRIGHT);
    b.px(24, 41, glow);
    b.rect(3, 22, 4, 2, RED_BRIGHT);
    b.px(4, 22, glow);
    b.rect(41, 22, 4, 2, RED_BRIGHT);
    b.px(43, 23, glow);
  } else if (mode === 'summon') {
    const mCol = frame === 0 ? MAGENTA_BRIGHT : WHITE;
    const pts = [
      [8, 12],
      [39, 12],
      [8, 33],
      [39, 33],
    ];
    for (const [px, py] of pts) {
      b.diamond(px, py, 1.5, MAGENTA);
      b.px(px, py, mCol);
    }
  } else if (mode === 'spread') {
    const eCol = frame === 0 ? RED_BRIGHT : RED_PINK;
    b.px(23, 5, eCol);
    b.px(24, 5, eCol);
    b.px(11, 10, WHITE);
    b.px(36, 10, WHITE);
    b.px(11, 35, eCol);
    b.px(36, 35, eCol);
  } else if (mode === 'charge') {
    // Clamped crimson lock chevron on lower prow
    b.line(20, 35, 23, 38, RED_BRIGHT);
    b.line(27, 35, 24, 38, RED_BRIGHT);
    b.px(23, 37, frame === 0 ? WHITE : RED_PINK);
    b.px(24, 37, frame === 0 ? WHITE : RED_PINK);
  }

  // Twin bottom stabilizer feet + icy cyan hover jets (direct Oculus Sentry nod!)
  const footSpread = mode === 'charge' ? 0 : 1;
  b.rect(14 - footSpread, 37, 5, 3, SLATE_BASE);
  b.rect(15 - footSpread, 37, 3, 1, SLATE_LIGHT);
  b.rect(29 + footSpread, 37, 5, 3, SLATE_BASE);
  b.rect(30 + footSpread, 37, 3, 1, SLATE_LIGHT);

  // Cyan hover jets flicker between frame 0 / 1; flare UPWARD on charge!
  if (mode === 'charge') {
    const jLen = frame === 0 ? 5 : 4;
    for (let i = 0; i < jLen; i++) {
      b.px(16, 4 - i, i < 2 ? WHITE : i < 4 ? CYAN_LIGHT : CYAN_MID);
      b.px(31, 4 - i, i < 2 ? WHITE : i < 4 ? CYAN_LIGHT : CYAN_MID);
      b.px(23 + (i % 2), 3 - Math.floor(i * 0.7), CYAN_PALE);
    }
  } else {
    const jShift = frame === 0 ? 0 : 1;
    b.rect(15 - footSpread, 41, 2, 2 + jShift, CYAN_MID);
    b.px(15 - footSpread, 41, CYAN_PALE);
    b.px(16 - footSpread, 43 + jShift, CYAN_DARK);
    b.rect(31 + footSpread, 41, 2, 3 - jShift, CYAN_MID);
    b.px(31 + footSpread, 41, CYAN_PALE);
    b.px(32 + footSpread, 44 - jShift, CYAN_DARK);
  }

  // Top Keeper crown antenna pip
  b.rect(22, 4, 4, 2, BRASS_BASE);
  b.px(23, 3, mode === 'ring' ? RED_BRIGHT : CYAN_LIGHT);
  b.px(24, 3, mode === 'ring' ? WHITE : CYAN_MID);

  // Apply crisp 1px dark exterior outline BEFORE glitch slice
  b.applyOutline(OUTLINE, true);

  // Eerie horizontal scanline tear for the glitch frame
  if (mode === 'glitch') {
    const shifted = b.clone();
    const bands = [
      { y0: 11, y1: 14, dx: -2 },
      { y0: 21, y1: 24, dx: 2 },
      { y0: 31, y1: 33, dx: -1 },
    ];
    for (const band of bands) {
      for (let y = band.y0; y <= band.y1; y++) {
        for (let x = 0; x < 48; x++) {
          const sx = x - band.dx;
          if (sx >= 0 && sx < 48) {
            const sIdx = (y * 48 + sx) * 4;
            const dIdx = (y * 48 + x) * 4;
            shifted.data[dIdx] = b.data[sIdx];
            shifted.data[dIdx + 1] = b.data[sIdx + 1];
            shifted.data[dIdx + 2] = b.data[sIdx + 2];
            shifted.data[dIdx + 3] = b.data[sIdx + 3];
          }
        }
      }
    }
    shifted.rect(8, 13, 8, 1, CYAN_LIGHT);
    shifted.rect(30, 22, 9, 1, RED_PINK);
    shifted.px(13, 32, MAGENTA_BRIGHT);
    shifted.px(36, 11, CYAN_MID);
    return shifted;
  }

  return b;
}

function drawVoidEye(kind: 'normal' | 'slit' | 'wide'): PixelBuf {
  const b = new PixelBuf(12, 10);
  if (kind === 'slit') {
    // Narrow vertical crimson hunter slit for Hull-Ram Surge
    b.ellipse(5.5, 4.5, 3.2, 4.2, RED_DARK);
    b.rect(4, 1, 4, 8, RED_DEEP);
    b.rect(5, 1, 2, 8, RED_BRIGHT);
    b.rect(5, 3, 2, 3, WHITE);
    b.px(5, 6, RED_PINK);
  } else if (kind === 'wide') {
    // Flared blinding crimson/white eye for Telemetry Spread & Radial Purge-Ring
    b.ellipse(5.5, 4.5, 5.2, 4.0, RED_DARK);
    b.ellipse(5.5, 4.5, 4.2, 3.2, RED_MID);
    b.ellipse(5.5, 4.5, 2.8, 2.2, RED_BRIGHT);
    b.rect(4, 3, 4, 3, RED_PINK);
    b.rect(4, 3, 2, 2, WHITE);
  } else {
    // Iconic Oculus Sentry glowing red eye with white top-left glint
    b.ellipse(5.5, 4.5, 4.3, 3.4, RED_DARK);
    b.ellipse(5.5, 4.5, 3.4, 2.6, RED_MID);
    b.ellipse(5.5, 4.5, 2.2, 1.8, RED_BRIGHT);
    b.px(4, 3, WHITE);
    b.px(5, 3, WHITE);
    b.px(4, 4, RED_PINK);
  }
  return b;
}

function drawKeeperNodeSprite(frame: 0 | 1): PixelBuf {
  // 10x10 pixel miniature Keeper sigil-node (20x20 at 2x)
  const b = new PixelBuf(10, 10);
  b.diamond(4.5, 4.5, 3.6, SLATE_BASE);
  b.px(4, 1, BRASS_LIGHT);
  b.px(5, 1, BRASS_LIGHT);
  b.px(1, 4, BRASS_BASE);
  b.px(8, 4, BRASS_BASE);
  b.px(4, 8, BRASS_DARK);
  b.px(5, 8, BRASS_DARK);
  b.rect(3, 3, 4, 4, frame === 0 ? RED_BRIGHT : RED_MID);
  b.rect(4, 4, 2, 2, frame === 0 ? WHITE : RED_PINK);
  b.applyOutline(OUTLINE, true);
  return b;
}

function drawKeeperPurgeSprite(frame: 0 | 1): PixelBuf {
  // 10x10 glowing radial purge-ring bolt (20x20 at 2x)
  const b = new PixelBuf(10, 10);
  b.diamond(4.5, 4.5, frame === 0 ? 3.5 : 3.2, RED_BRIGHT);
  b.diamond(4.5, 4.5, 2.2, frame === 0 ? RED_PINK : RED_BRIGHT);
  b.rect(4, 4, 2, 2, WHITE);
  b.px(4, 2, WHITE);
  b.applyOutline(OUTLINE, true);
  return b;
}

function drawMicroNodeSprite(frame: 0 | 1): PixelBuf {
  // 8x8 feral subroutine micro-node for summon telegraph (16x16 at 2x)
  const b = new PixelBuf(8, 8);
  b.diamond(3.5, 3.5, 2.6, frame === 0 ? MAGENTA : RED_BRIGHT);
  b.rect(3, 3, 2, 2, frame === 0 ? WHITE : MAGENTA_BRIGHT);
  b.applyOutline(OUTLINE, true);
  return b;
}

// ---------------------------------------------------------------------------
// BOSS 2: Frost Arbiter (48x48 art px -> 96x96 screen px)
// Massive pixel-art cryo crystal relic bound in slate & brass Keeper clamps
// ---------------------------------------------------------------------------
function drawCryoBossFrame(mode: 'idle' | 'shard' | 'beam', frame: 0 | 1): PixelBuf {
  const b = new PixelBuf(48, 48);
  const cx = 23.5;
  const cy = 22.5;

  // 6 heavy crystalline frost spires
  const spireTips: Array<{ x: number; y: number; w: number }> = [
    { x: 23.5, y: 4, w: 6 },  // N
    { x: 23.5, y: 41, w: 6 }, // S
    { x: 6, y: 13, w: 5 },    // NW
    { x: 41, y: 13, w: 5 },   // NE
    { x: 6, y: 32, w: 5 },    // SW
    { x: 41, y: 32, w: 5 },   // SE
  ];

  const flare = mode === 'shard' ? 1 : 0;
  for (let i = 0; i < spireTips.length; i++) {
    const t = spireTips[i];
    const tx = t.x + (t.x < cx ? -flare : t.x > cx ? flare : 0);
    const ty = t.y + (t.y < cy ? -flare : t.y > cy ? flare : 0);
    const dx = tx - cx;
    const dy = ty - cy;
    const len = Math.hypot(dx, dy);
    const nx = -dy / len;
    const ny = dx / len;

    for (let s = 0; s <= len; s++) {
      const f = s / len;
      const halfW = (1 - f) * t.w + 0.5;
      const px = cx + (dx / len) * s;
      const py = cy + (dy / len) * s;
      for (let w = -Math.ceil(halfW); w <= Math.ceil(halfW); w++) {
        const bx = Math.round(px + nx * w);
        const by = Math.round(py + ny * w);
        const shade =
          mode === 'shard' && f > 0.72
            ? WHITE
            : w < -0.6
            ? CYAN_PALE
            : w < 0.8
            ? CYAN_LIGHT
            : w < 2.2
            ? CYAN_MID
            : CYAN_DARK;
        b.px(bx, by, by > cy + 4 && shade === CYAN_DARK ? CYAN_DEEP : shade);
      }
    }
    if (frame === 0 || mode === 'shard') {
      b.px(Math.round(tx), Math.round(ty), WHITE);
    }
  }

  // Heavy octagonal dark-ice core body
  for (let y = 0; y < 48; y++) {
    for (let x = 0; x < 48; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const d = Math.hypot(dx, dy);
      if (d <= 12.6) {
        const light = -dx * 0.5 - dy * 0.7;
        if (d > 10.6) b.px(x, y, light > 0 ? CYAN_LIGHT : CYAN_DARK);
        else if (light > 4) b.px(x, y, CYAN_MID);
        else if (light > -4) b.px(x, y, CYAN_DARK);
        else b.px(x, y, CYAN_DEEP);
      }
    }
  }

  // Slate & tarnished brass Keeper containment brackets clamping the crystal
  const clampOpen = mode === 'beam' ? 2 : 0;
  // Left bracket
  b.rect(11 - clampOpen, 18, 4, 10, SLATE_BASE);
  b.rect(11 - clampOpen, 18, 3, 2, BRASS_LIGHT);
  b.rect(11 - clampOpen, 26, 3, 2, BRASS_BASE);
  // Right bracket
  b.rect(33 + clampOpen, 18, 4, 10, SLATE_BASE);
  b.rect(34 + clampOpen, 18, 3, 2, BRASS_BASE);
  b.rect(34 + clampOpen, 26, 3, 2, BRASS_DARK);
  // Top crown clasp
  b.rect(19, 10 - clampOpen, 10, 3, BRASS_BASE);
  b.rect(20, 10 - clampOpen, 8, 1, BRASS_LIGHT);
  // Bottom keel clasp
  b.rect(19, 32 + clampOpen, 10, 3, SLATE_BASE);
  b.rect(20, 34 + clampOpen, 8, 1, BRASS_DARK);

  // Inner cryo heart core (flares blinding white during beam sweep)
  if (mode === 'beam') {
    b.diamond(cx, cy, 7.2, CYAN_MID);
    b.diamond(cx, cy, 5.2, CYAN_PALE);
    b.rect(21, 20, 6, 6, WHITE);
    b.px(23, 28, CYAN_PALE);
    b.px(24, 28, CYAN_PALE);
    b.px(23, 30 + frame, WHITE);
  } else {
    b.diamond(cx, cy, 5.5, CYAN_LIGHT);
    b.diamond(cx, cy, 3.6, frame === 0 ? CYAN_PALE : WHITE);
    b.rect(22, 21, 3, 3, WHITE);
  }

  // Hovering pixel frost flecks
  const bob = frame === 0 ? 0 : 1;
  b.px(12, 6 + bob, CYAN_PALE);
  b.px(35, 7 - bob, WHITE);
  b.px(5, 22 + bob, CYAN_LIGHT);
  b.px(42, 23 - bob, CYAN_LIGHT);
  b.px(14, 41 - bob, CYAN_MID);
  b.px(33, 40 + bob, CYAN_MID);

  b.applyOutline(OUTLINE, true);
  return b;
}

// ---------------------------------------------------------------------------
// BOSS 3: Tempest Conductor (48x48 art px -> 96x96 screen px)
// Industrial 4-pylon copper & steel Tesla storm capacitor (Hull-Warden sibling!)
// ---------------------------------------------------------------------------
function drawArcBossFrame(mode: 'idle' | 'charge' | 'strike', frame: 0 | 1): PixelBuf {
  const b = new PixelBuf(48, 48);
  const cx = 23.5;
  const cy = 23.5;

  // Heavy dark steel cross-arm chassis connecting the 4 pylons
  b.rect(10, 20, 28, 8, SLATE_DARK);
  b.rect(10, 21, 28, 6, SLATE_BASE);
  b.rect(10, 21, 28, 1, SLATE_LIGHT);
  b.rect(20, 10, 8, 28, SLATE_DARK);
  b.rect(21, 10, 6, 28, SLATE_BASE);
  b.rect(21, 10, 1, 28, SLATE_LIGHT);

  // Diagonal weathered copper structural braces
  b.line(12, 12, 35, 35, COPPER_MID);
  b.line(12, 13, 34, 35, COPPER_DARK);
  b.line(35, 12, 12, 35, COPPER_MID);
  b.line(34, 12, 12, 34, COPPER_DARK);

  // Central octagonal copper & brass turbine drum
  for (let y = 0; y < 48; y++) {
    for (let x = 0; x < 48; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const d = Math.hypot(dx, dy);
      if (d <= 12.2) {
        const light = -dx * 0.55 - dy * 0.72;
        if (d > 9.8) {
          b.px(x, y, light > 2 ? COPPER_SPEC : light > -4 ? COPPER_LIGHT : COPPER_DARK);
        } else if (d > 7.4) {
          b.px(x, y, light > 0 ? COPPER_BASE : COPPER_MID);
        } else {
          b.px(x, y, SLATE_DARK);
        }
      }
    }
  }

  // Brass coil band wrapping the drum
  b.rect(16, 17, 16, 1, BRASS_LIGHT);
  b.rect(16, 30, 16, 1, BRASS_DARK);
  b.rect(17, 16, 1, 16, BRASS_BASE);
  b.rect(30, 16, 1, 16, BRASS_DARK);

  // 4 chunky corner Tesla arc-pylons
  const pylons = [
    { x: 9, y: 9 },
    { x: 38, y: 9 },
    { x: 9, y: 38 },
    { x: 38, y: 38 },
  ];

  const tipCol =
    mode === 'strike'
      ? WHITE
      : mode === 'charge'
      ? GOLD_BRIGHT
      : frame === 0
      ? CYAN_LIGHT
      : GOLD_BRIGHT;
  const tipHalo = mode === 'strike' ? CYAN_LIGHT : mode === 'charge' ? GOLD_MID : CYAN_MID;

  for (const p of pylons) {
    // Copper housing block
    b.rect(p.x - 4, p.y - 4, 9, 9, COPPER_DARK);
    b.rect(p.x - 3, p.y - 3, 7, 7, COPPER_BASE);
    b.rect(p.x - 3, p.y - 3, 6, 1, COPPER_SPEC);
    b.rect(p.x - 3, p.y + 3, 7, 1, COPPER_DARK);
    // Steel induction ring collar
    b.rect(p.x - 2, p.y - 2, 5, 5, SLATE_MID);
    // Glowing arc capacitor tip
    b.diamond(p.x, p.y, 2.2, tipHalo);
    b.rect(p.x - 1, p.y - 1, 2, 2, tipCol);
  }

  // Pixel lightning arcs jumping between pylons
  const drawBolt = (x0: number, y0: number, x1: number, y1: number, col: string) => {
    const steps = 7;
    let px = x0;
    let py = y0;
    for (let i = 1; i <= steps; i++) {
      const f = i / steps;
      const j = i === steps ? 0 : ((i + frame) % 2 === 0 ? 1 : -1) * (mode === 'strike' ? 2 : 1);
      const nx = Math.round(x0 + (x1 - x0) * f + (y0 === y1 ? 0 : j));
      const ny = Math.round(y0 + (y1 - y0) * f + (x0 === x1 ? 0 : j));
      b.line(px, py, nx, ny, col);
      px = nx;
      py = ny;
    }
  };

  if (mode === 'strike') {
    drawBolt(9, 9, 38, 9, WHITE);
    drawBolt(9, 38, 38, 38, CYAN_PALE);
    drawBolt(9, 9, 9, 38, CYAN_LIGHT);
    drawBolt(38, 9, 38, 38, GOLD_BRIGHT);
  } else if (mode === 'charge') {
    drawBolt(9, 9, 38, 9, GOLD_BRIGHT);
    drawBolt(9, 38, 38, 38, GOLD_MID);
    if (frame === 0) drawBolt(9, 9, 9, 38, GOLD_BRIGHT);
    else drawBolt(38, 9, 38, 38, GOLD_BRIGHT);
  } else {
    if (frame === 0) {
      drawBolt(9, 9, 38, 9, CYAN_LIGHT);
      drawBolt(38, 9, 38, 38, CYAN_MID);
    } else {
      drawBolt(9, 38, 38, 38, CYAN_LIGHT);
      drawBolt(9, 9, 9, 38, GOLD_MID);
    }
  }

  // Central roaring plasma storm core
  if (mode === 'strike') {
    b.disc(cx, cy, 6.8, CYAN_LIGHT);
    b.disc(cx, cy, 5.2, GOLD_BRIGHT);
    b.diamond(cx, cy, 4.2, WHITE);
  } else if (mode === 'charge') {
    b.disc(cx, cy, 6.2, GOLD_DARK);
    b.disc(cx, cy, 5.0, GOLD_MID);
    b.disc(cx, cy, 3.6, GOLD_BRIGHT);
    b.rect(22, 22, 3, 3, WHITE);
  } else {
    b.disc(cx, cy, 5.8, CYAN_DARK);
    b.disc(cx, cy, 4.4, frame === 0 ? CYAN_MID : GOLD_MID);
    b.disc(cx, cy, 2.8, frame === 0 ? CYAN_PALE : GOLD_BRIGHT);
    b.rect(22, 22, 2, 2, WHITE);
  }

  b.applyOutline(OUTLINE, true);
  return b;
}

// ---------------------------------------------------------------------------
// Lazy Singleton Registry
// ---------------------------------------------------------------------------
let cachedRegistry: BossSpriteRegistry | null = null;

export function getBossSprites(): BossSpriteRegistry {
  if (cachedRegistry) return cachedRegistry;

  cachedRegistry = {
    void: {
      idle: [makeBundle(drawVoidBossFrame('idle', 0), true), makeBundle(drawVoidBossFrame('idle', 1), true)],
      charge: [makeBundle(drawVoidBossFrame('charge', 0), true), makeBundle(drawVoidBossFrame('charge', 1), true)],
      spread: [makeBundle(drawVoidBossFrame('spread', 0), true), makeBundle(drawVoidBossFrame('spread', 1), true)],
      summon: [makeBundle(drawVoidBossFrame('summon', 0), true), makeBundle(drawVoidBossFrame('summon', 1), true)],
      ring: [makeBundle(drawVoidBossFrame('ring', 0), true), makeBundle(drawVoidBossFrame('ring', 1), true)],
      glitch: makeBundle(drawVoidBossFrame('glitch', 0), true),
      eyeNormal: drawVoidEye('normal').toCanvas(),
      eyeSlit: drawVoidEye('slit').toCanvas(),
      eyeWide: drawVoidEye('wide').toCanvas(),
      keeperNode: [drawKeeperNodeSprite(0).toCanvas(), drawKeeperNodeSprite(1).toCanvas()],
      keeperPurge: [drawKeeperPurgeSprite(0).toCanvas(), drawKeeperPurgeSprite(1).toCanvas()],
      microNode: [drawMicroNodeSprite(0).toCanvas(), drawMicroNodeSprite(1).toCanvas()],
    },
    cryo: {
      idle: [makeBundle(drawCryoBossFrame('idle', 0)), makeBundle(drawCryoBossFrame('idle', 1))],
      shard: [makeBundle(drawCryoBossFrame('shard', 0)), makeBundle(drawCryoBossFrame('shard', 1))],
      beam: [makeBundle(drawCryoBossFrame('beam', 0)), makeBundle(drawCryoBossFrame('beam', 1))],
    },
    arc: {
      idle: [makeBundle(drawArcBossFrame('idle', 0)), makeBundle(drawArcBossFrame('idle', 1))],
      charge: [makeBundle(drawArcBossFrame('charge', 0)), makeBundle(drawArcBossFrame('charge', 1))],
      strike: [makeBundle(drawArcBossFrame('strike', 0)), makeBundle(drawArcBossFrame('strike', 1))],
    },
  };

  return cachedRegistry;
}
