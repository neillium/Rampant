import {
  GLITCH_DECOY_SIZE,
  GLITCH_FRAME_H,
  GLITCH_LUNGE_ANCHOR_X,
  GLITCH_PIXEL_SCALE,
  getGlitchDecoyAlertCanvas,
  getGlitchDecoyFrame,
  getGlitchPoseFrame,
} from './glitchSprites';

/**
 * Dedicated low-resolution offscreen FX buffer & stepped renderer for The Glitch.
 *
 * Rules strictly enforced across every effect:
 * - Drawn on a 1/2-res offscreen canvas (exact 1x art-pixel grid) and upscaled once
 *   via integer nearest-neighbor (`imageSmoothingEnabled = false`) at `GLITCH_PIXEL_SCALE` (2).
 * - ZERO shadowBlur, ZERO gradients, ZERO alpha fades (solid opaque pixels only).
 * - Stepped frame animations at 8-12 fps (`STEP_FPS = 10` / `12`).
 */

const FX_SCALE = GLITCH_PIXEL_SCALE; // 2 screen pixels per low-res FX pixel
const STEP_FPS = 10;
const LINE_FPS = 12;

export const GLITCH_PALETTE = {
  outline: '#0B1020',
  navy: '#1e1b4b',
  violetDeep: '#1e1b4b',
  violetMid: '#a78bfa',
  violetLight: '#c4b5fd',
  magenta: '#a78bfa',
  silver: '#e2e8f0',
  gunmetal: '#4A5568',
  brass: '#C9A24A',
  hazard: '#E8B923',
  cyan: '#a78bfa',
  cyanLight: '#e2e8f0',
  white: '#e2e8f0',
  bleedRed: '#FF334B',
  bleedDark: '#991B1B',
} as const;

export interface GlitchEchoPhantom {
  x: number;
  y: number;
  flipX: 1 | -1;
  ty: number;
  frameIdx: 0 | 1 | 2;
  elapsed: number;
  duration: number; // Held for 2-3 stepped frames at 10fps (0.2s - 0.3s)
}

export interface GlitchSlashArc {
  x: number;
  y: number;
  angle: number;
  radius: number;
  elapsed: number;
  duration: number; // 3 stepped frames (~0.3s)
}

export interface GlitchDecoyMineFx {
  x: number;
  y: number;
  fuseLeft: number;
  age: number;
  alertDuration?: number; // Final 1.0s flashes between 2 palettes in steps
}

export interface GlitchDecoyBurst {
  x: number;
  y: number;
  maxRadius: number;
  elapsed: number;
  duration: number; // 3 stepped burst frames
}

export interface GlitchPixelLineFx {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  elapsed: number;
  duration: number; // Chain Leak holds for 2 frames at 12fps (~0.167s)
  kind: 'chain_leak' | 'crash_blink';
}

export interface GlitchSlashLine {
  x: number;
  y: number;
  angle: number;
  length: number;
  elapsed: number;
  duration: number; // 3 stepped frames (~0.22s)
}

export interface GlitchTearBar {
  x: number;
  y: number;
  vx: number;
  width: number;
  color: string;
  elapsed: number;
  duration: number; // 3 stepped frames (~0.22s)
}

export interface GlitchEnemyStatusVisual {
  x: number;
  y: number;
  radius: number;
  slowActive: boolean;
  bleedActive: boolean;
  crashActive: boolean;
  corruptFlashActive?: boolean;
  sprite: HTMLCanvasElement | null;
  crashedSprite: HTMLCanvasElement | null;
  flashSprite?: HTMLCanvasElement | null;
  drawX: number;
  drawY: number;
  flipX: 1 | -1;
  seed: number;
}

export interface GlitchMuzzleFlashPx {
  x: number;
  y: number;
  dirIdx: number;
  elapsed: number;
  duration: number; // 2 stepped frames
}

// ---------------------------------------------------------------------------
// Low-res integer-grid raster helpers (draw directly onto 1/2-res canvas)
// ---------------------------------------------------------------------------

function plotBresenham(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  color: string,
  trimEnds = 0
): void {
  let ix0 = Math.round(x0);
  let iy0 = Math.round(y0);
  const ix1 = Math.round(x1);
  const iy1 = Math.round(y1);
  const dx = Math.abs(ix1 - ix0);
  const dy = Math.abs(iy1 - iy0);
  const totalSteps = Math.max(dx, dy);
  const sx = ix0 < ix1 ? 1 : -1;
  const sy = iy0 < iy1 ? 1 : -1;
  let err = dx - dy;
  let step = 0;

  ctx.fillStyle = color;
  while (true) {
    if (step >= trimEnds && step <= totalSteps - trimEnds) {
      ctx.fillRect(ix0, iy0, 1, 1);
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
    step += 1;
  }
}

function plotThickPixelLine(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  color: string
): void {
  let ix0 = Math.round(x0);
  let iy0 = Math.round(y0);
  const ix1 = Math.round(x1);
  const iy1 = Math.round(y1);
  const dx = Math.abs(ix1 - ix0);
  const dy = Math.abs(iy1 - iy0);
  const sx = ix0 < ix1 ? 1 : -1;
  const sy = iy0 < iy1 ? 1 : -1;
  let err = dx - dy;

  ctx.fillStyle = color;
  while (true) {
    ctx.fillRect(ix0, iy0, 1, 1);
    // Single orthogonal neighbor pixel guarantees crisp 2px screen stair-step core
    if (dx >= dy) {
      ctx.fillRect(ix0, iy0 + 1, 1, 1);
    } else {
      ctx.fillRect(ix0 + 1, iy0, 1, 1);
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
  }
}

export class GlitchFxRenderer {
  private offscreen: HTMLCanvasElement | null = null;
  private offCtx: CanvasRenderingContext2D | null = null;
  private lowW = 0;
  private lowH = 0;

  public echoPhantoms: GlitchEchoPhantom[] = [];
  public slashArcs: GlitchSlashArc[] = [];
  public slashLines: GlitchSlashLine[] = [];
  public tearBars: GlitchTearBar[] = [];
  public decoyBursts: GlitchDecoyBurst[] = [];
  public pixelLines: GlitchPixelLineFx[] = [];
  public muzzleFlashes: GlitchMuzzleFlashPx[] = [];

  private ensureSurface(viewW: number, viewH: number): CanvasRenderingContext2D | null {
    if (typeof document === 'undefined') return null;
    const lw = Math.max(1, Math.ceil(viewW / FX_SCALE));
    const lh = Math.max(1, Math.ceil(viewH / FX_SCALE));
    if (!this.offscreen) {
      this.offscreen = document.createElement('canvas');
      this.offCtx = this.offscreen.getContext('2d');
    }
    if (this.lowW !== lw || this.lowH !== lh) {
      this.lowW = lw;
      this.lowH = lh;
      this.offscreen.width = lw;
      this.offscreen.height = lh;
    }
    if (this.offCtx) {
      this.offCtx.imageSmoothingEnabled = false;
      this.offCtx.globalAlpha = 1;
      this.offCtx.shadowBlur = 0;
      this.offCtx.clearRect(0, 0, lw, lh);
    }
    return this.offCtx;
  }

  public clear(): void {
    this.echoPhantoms.length = 0;
    this.slashArcs.length = 0;
    this.slashLines.length = 0;
    this.tearBars.length = 0;
    this.decoyBursts.length = 0;
    this.pixelLines.length = 0;
    this.muzzleFlashes.length = 0;
  }

  public addEchoPhantom(
    x: number,
    y: number,
    flipX: 1 | -1,
    ty: number,
    frameIdx: 0 | 1 | 2,
    duration = 0.24
  ): void {
    this.echoPhantoms.push({ x, y, flipX, ty, frameIdx, elapsed: 0, duration });
  }

  public addSlashArc(x: number, y: number, angle: number, radius = 28): void {
    this.slashArcs.push({ x, y, angle, radius, elapsed: 0, duration: 0.3 });
  }

  public addCorruptedSlash(
    x: number,
    y: number,
    angle: number,
    length = 68,
    duration = 0.22
  ): void {
    this.slashLines.push({ x, y, angle, length, elapsed: 0, duration });
  }

  public addTearBar(
    x: number,
    y: number,
    vx: number,
    width: number,
    color: string = GLITCH_PALETTE.violetLight,
    duration = 0.22
  ): void {
    this.tearBars.push({ x, y, vx, width, color, elapsed: 0, duration });
  }

  public addDecoyBurst(x: number, y: number, maxRadius = 42): void {
    this.decoyBursts.push({ x, y, maxRadius, elapsed: 0, duration: 0.3 });
  }

  public addChainLeakLine(x0: number, y0: number, x1: number, y1: number): void {
    // Holds cleanly for 2 stepped frames at 12fps (~0.167s)
    this.pixelLines.push({
      x0,
      y0,
      x1,
      y1,
      elapsed: 0,
      duration: 2 / LINE_FPS,
      kind: 'chain_leak',
    });
  }

  public addCrashBlinkLine(x0: number, y0: number, x1: number, y1: number): void {
    this.pixelLines.push({
      x0,
      y0,
      x1,
      y1,
      elapsed: 0,
      duration: 2 / LINE_FPS,
      kind: 'crash_blink',
    });
  }

  public addMuzzleFlash(x: number, y: number, dirIdx: number): void {
    this.muzzleFlashes.push({
      x,
      y,
      dirIdx,
      elapsed: 0,
      duration: 0.16,
    });
  }

  public update(dt: number): void {
    for (let i = this.echoPhantoms.length - 1; i >= 0; i--) {
      this.echoPhantoms[i].elapsed += dt;
      if (this.echoPhantoms[i].elapsed >= this.echoPhantoms[i].duration) {
        this.echoPhantoms.splice(i, 1);
      }
    }
    for (let i = this.slashArcs.length - 1; i >= 0; i--) {
      this.slashArcs[i].elapsed += dt;
      if (this.slashArcs[i].elapsed >= this.slashArcs[i].duration) {
        this.slashArcs.splice(i, 1);
      }
    }
    for (let i = this.slashLines.length - 1; i >= 0; i--) {
      this.slashLines[i].elapsed += dt;
      if (this.slashLines[i].elapsed >= this.slashLines[i].duration) {
        this.slashLines.splice(i, 1);
      }
    }
    for (let i = this.tearBars.length - 1; i >= 0; i--) {
      const tb = this.tearBars[i];
      tb.elapsed += dt;
      tb.x += tb.vx * dt;
      if (tb.elapsed >= tb.duration) {
        this.tearBars.splice(i, 1);
      }
    }
    for (let i = this.decoyBursts.length - 1; i >= 0; i--) {
      this.decoyBursts[i].elapsed += dt;
      if (this.decoyBursts[i].elapsed >= this.decoyBursts[i].duration) {
        this.decoyBursts.splice(i, 1);
      }
    }
    for (let i = this.pixelLines.length - 1; i >= 0; i--) {
      this.pixelLines[i].elapsed += dt;
      if (this.pixelLines[i].elapsed >= this.pixelLines[i].duration) {
        this.pixelLines.splice(i, 1);
      }
    }
    for (let i = this.muzzleFlashes.length - 1; i >= 0; i--) {
      this.muzzleFlashes[i].elapsed += dt;
      if (this.muzzleFlashes[i].elapsed >= this.muzzleFlashes[i].duration) {
        this.muzzleFlashes.splice(i, 1);
      }
    }
  }

  /**
   * Renders all active Glitch FX onto the low-res 1/2x offscreen canvas and upscales
   * once onto `mainCtx` using nearest-neighbor (`imageSmoothingEnabled = false`).
   */
  public render(
    mainCtx: CanvasRenderingContext2D,
    viewW: number,
    viewH: number,
    worldTime: number,
    decoyMines: readonly GlitchDecoyMineFx[] = [],
    enemyStatuses: readonly GlitchEnemyStatusVisual[] = [],
    skinId: string | null = null
  ): void {
    const hasWork =
      this.echoPhantoms.length > 0 ||
      this.slashArcs.length > 0 ||
      this.slashLines.length > 0 ||
      this.tearBars.length > 0 ||
      this.decoyBursts.length > 0 ||
      this.pixelLines.length > 0 ||
      this.muzzleFlashes.length > 0 ||
      decoyMines.length > 0 ||
      enemyStatuses.length > 0;
    if (!hasWork) return;

    const fxCtx = this.ensureSurface(viewW, viewH);
    if (!fxCtx || !this.offscreen) return;

    const stepTick = Math.floor(worldTime * STEP_FPS);

    // 1. Echo Blink-Strike phantoms (stepped positions & frames, zero smooth fade)
    for (const ph of this.echoPhantoms) {
      const heldStep = Math.min(2, Math.floor(ph.elapsed * STEP_FPS));
      const frameIndex = Math.min(2, Math.max(ph.frameIdx, heldStep));
      const bundle = getGlitchPoseFrame('echo', frameIndex, skinId);
      const spr = bundle.sprite;
      if (!spr) continue;
      const lx = Math.round(ph.x / FX_SCALE);
      const ly = Math.round((ph.y + ph.ty) / FX_SCALE);
      const anchorX = GLITCH_LUNGE_ANCHOR_X[frameIndex] ?? 24;
      const drawY = -(GLITCH_FRAME_H - 2 - 8);
      fxCtx.save();
      fxCtx.translate(lx, ly);
      fxCtx.scale(ph.flipX, 1);
      fxCtx.drawImage(spr, -anchorX, drawY);
      fxCtx.restore();
    }

    // 2. Swap Protocol Decoy Mines (4-frame idle at 8fps, 2-palette stepped last-second fuse flash)
    for (const m of decoyMines) {
      const idleIdx = Math.floor(m.age * 8) % 4;
      const alertWin = m.alertDuration ?? 1.0;
      const flashStep = m.fuseLeft <= alertWin ? Math.floor(m.fuseLeft * STEP_FPS) % 2 === 1 : false;
      const spr = flashStep
        ? getGlitchDecoyAlertCanvas(idleIdx) ?? getGlitchDecoyFrame(idleIdx, skinId).sprite
        : getGlitchDecoyFrame(idleIdx, skinId).sprite;
      if (!spr) continue;
      const lx = Math.round(m.x / FX_SCALE) - Math.floor(GLITCH_DECOY_SIZE / 2);
      const ly = Math.round(m.y / FX_SCALE) - (GLITCH_DECOY_SIZE - 2);
      fxCtx.drawImage(spr, lx, ly);
    }

    // 3. System Crash 2-tone violet enemy glitch tear + Slow cyan dither + Bleed 2x2 red drops
    for (const es of enemyStatuses) {
      const cx = Math.round(es.x / FX_SCALE);
      const cy = Math.round(es.y / FX_SCALE);
      const rad = Math.max(4, Math.round(es.radius / FX_SCALE));

      // Corrupted Dash execution electric violet/white enemy sprite flash
      if (es.corruptFlashActive && es.flashSprite) {
        const spr = es.flashSprite;
        const dx = Math.round(es.drawX / FX_SCALE);
        const dy = Math.round(es.drawY / FX_SCALE);
        fxCtx.save();
        fxCtx.translate(cx, cy);
        fxCtx.scale(es.flipX, 1);
        fxCtx.drawImage(spr, dx, dy);
        fxCtx.restore();
      } else if (es.crashActive && es.crashedSprite) {
        const spr = es.crashedSprite;
        const sw = spr.width;
        const sh = spr.height;
        const dx = Math.round(es.drawX / FX_SCALE);
        const dy = Math.round(es.drawY / FX_SCALE);
        const band1Y = 3 + ((stepTick + es.seed) % Math.max(4, sh - 8));
        const band2Y = 5 + ((stepTick * 3 + es.seed * 2) % Math.max(4, sh - 10));
        const shift1 = (stepTick + es.seed) % 2 === 0 ? 2 : -2;
        const shift2 = (stepTick + es.seed) % 2 === 0 ? -3 : 2;

        fxCtx.save();
        fxCtx.translate(cx, cy);
        fxCtx.scale(es.flipX, 1);
        for (let row = 0; row < sh; row++) {
          let rowShift = 0;
          if (row >= band1Y && row < band1Y + 2) rowShift = shift1;
          else if (row >= band2Y && row < band2Y + 3) rowShift = shift2;
          fxCtx.drawImage(spr, 0, row, sw, 1, dx + rowShift, dy + row, sw, 1);
        }
        fxCtx.restore();
      }

      // Slow: silver-violet desync dither pixels on the enemy stepped at 8 fps
      if (es.slowActive) {
        const slowStep = Math.floor(worldTime * 8 + es.seed) % 2;
        const offsets =
          slowStep === 0
            ? [
                [-rad + 2, -rad + 2, GLITCH_PALETTE.violetMid],
                [rad - 2, -2, GLITCH_PALETTE.silver],
                [-2, rad - 3, GLITCH_PALETTE.violetLight],
                [rad - 4, rad - 2, GLITCH_PALETTE.violetMid],
              ]
            : [
                [-rad + 4, -rad + 4, GLITCH_PALETTE.silver],
                [rad - 3, -rad + 3, GLITCH_PALETTE.violetMid],
                [-rad + 2, 2, GLITCH_PALETTE.violetLight],
                [2, rad - 2, GLITCH_PALETTE.silver],
              ];
        for (const [ox, oy, col] of offsets) {
          fxCtx.fillStyle = col as string;
          fxCtx.fillRect(cx + (ox as number), cy + (oy as number), 1, 1);
        }
      }

      // Bleed: 2x2 red pixel drops (= 1x1 on 1/2x canvas -> 2x2 on screen, or crisp 1x1 droplet w/ 1x1 dark outline/trail) falling in steps
      if (es.bleedActive) {
        const bleedTick = Math.floor(worldTime * STEP_FPS + es.seed * 0.7);
        for (let b = 0; b < 3; b++) {
          const dropPhase = (bleedTick + b * 2) % 5;
          const bx = cx + (b - 1) * Math.max(3, Math.floor(rad * 0.55));
          const by = cy - Math.floor(rad * 0.35) + dropPhase * 2;
          // 1x1 pixel on 1/2x canvas = 2x2 screen pixel drop
          fxCtx.fillStyle = GLITCH_PALETTE.bleedDark;
          fxCtx.fillRect(bx, by - 1, 1, 1);
          fxCtx.fillStyle = GLITCH_PALETTE.bleedRed;
          fxCtx.fillRect(bx, by, 1, 1);
        }
      }
    }

    // 4. 3-frame Slash Arcs in pale lavender/silver (#e2e8f0) with silver-violet edge (#a78bfa)
    for (const arc of this.slashArcs) {
      const frame = Math.min(2, Math.floor((arc.elapsed / Math.max(0.01, arc.duration)) * 3));
      const cx = Math.round(arc.x / FX_SCALE);
      const cy = Math.round(arc.y / FX_SCALE);
      const baseR = Math.max(6, Math.round(arc.radius / FX_SCALE) + frame * 2);
      const span = frame === 0 ? 1.05 : frame === 1 ? 1.55 : 1.25;
      const startA = arc.angle - span * 0.5 + (frame - 1) * 0.14;
      const samples = Math.max(12, Math.ceil(span * baseR * 2));

      for (let s = 0; s <= samples; s++) {
        const a = startA + (s / samples) * span;
        if (frame === 2 && s % 2 === 1) continue; // Broken dissolve on frame 3
        // Outer silver-violet edge pixel
        const mx = Math.round(cx + Math.cos(a) * (baseR + 1));
        const my = Math.round(cy + Math.sin(a) * (baseR + 1));
        fxCtx.fillStyle = GLITCH_PALETTE.violetMid;
        fxCtx.fillRect(mx, my, 1, 1);
        // Inner pale lavender core
        const sx = Math.round(cx + Math.cos(a) * baseR);
        const sy = Math.round(cy + Math.sin(a) * baseR);
        fxCtx.fillStyle = GLITCH_PALETTE.violetLight;
        fxCtx.fillRect(sx, sy, 1, 1);
        if (frame === 1 && s > 2 && s < samples - 2) {
          const ix = Math.round(cx + Math.cos(a) * (baseR - 1));
          const iy = Math.round(cy + Math.sin(a) * (baseR - 1));
          fxCtx.fillStyle = GLITCH_PALETTE.silver;
          fxCtx.fillRect(ix, iy, 1, 1);
        }
      }
    }

    // 4b. Sharp Corrupted Dash diagonal slash lines (white/silver-violet line cutting through enemy along dash direction)
    for (const sl of this.slashLines) {
      const frame = Math.min(2, Math.floor((sl.elapsed / Math.max(0.01, sl.duration)) * 3));
      const cx = Math.round(sl.x / FX_SCALE);
      const cy = Math.round(sl.y / FX_SCALE);
      const hl = Math.max(8, Math.round((sl.length * 0.5) / FX_SCALE));
      const cosA = Math.cos(sl.angle);
      const sinA = Math.sin(sl.angle);
      const perpX = -sinA;
      const perpY = cosA;

      const x0 = cx - cosA * hl;
      const y0 = cy - sinA * hl;
      const x1 = cx + cosA * hl;
      const y1 = cy + sinA * hl;

      if (frame === 0) {
        // Frame 0: Razor-sharp white/silver core with 2px silver-violet edge and dark backing ticks
        plotThickPixelLine(fxCtx, x0, y0, x1, y1, GLITCH_PALETTE.violetMid);
        plotBresenham(fxCtx, x0, y0, x1, y1, GLITCH_PALETTE.silver);
        plotBresenham(fxCtx, x0 + perpX, y0 + perpY, x1 + perpX, y1 + perpY, GLITCH_PALETTE.violetLight, 2);
        // Small perpendicular accent bars
        const t1X = cx - cosA * (hl * 0.4);
        const t1Y = cy - sinA * (hl * 0.4);
        const t2X = cx + cosA * (hl * 0.4);
        const t2Y = cy + sinA * (hl * 0.4);
        plotBresenham(fxCtx, t1X - perpX * 3, t1Y - perpY * 3, t1X + perpX * 3, t1Y + perpY * 3, GLITCH_PALETTE.silver);
        plotBresenham(fxCtx, t2X - perpX * 3, t2Y - perpY * 3, t2X + perpX * 3, t2Y + perpY * 3, GLITCH_PALETTE.silver);
      } else if (frame === 1) {
        // Frame 1: Stepped glitch desync offset
        const jx = Math.round(perpX * 1.5);
        const jy = Math.round(perpY * 1.5);
        plotBresenham(fxCtx, x0 + jx, y0 + jy, x1 + jx, y1 + jy, GLITCH_PALETTE.violetLight, 1);
        plotBresenham(fxCtx, x0 - jx, y0 - jy, x1 - jx, y1 - jy, GLITCH_PALETTE.violetMid, 1);
        plotBresenham(fxCtx, x0, y0, x1, y1, GLITCH_PALETTE.silver, 3);
      } else {
        // Frame 2: Dissolving pixel stubs
        plotBresenham(fxCtx, x0, y0, x1, y1, GLITCH_PALETTE.violetMid, 5);
      }
    }

    // 4c. Horizontal pixel "glitch tear" bars (2px screen tall slivers snapping left/right with 1px outline)
    for (const tb of this.tearBars) {
      const frame = Math.min(2, Math.floor((tb.elapsed / Math.max(0.01, tb.duration)) * 3));
      // Stepped horizontal offset at 12 fps
      const stepOffset = Math.floor(tb.elapsed * LINE_FPS) * (tb.vx > 0 ? 2 : -2);
      const lx = Math.round((tb.x + stepOffset) / FX_SCALE);
      const ly = Math.round(tb.y / FX_SCALE);
      const lw = Math.max(3, Math.round(tb.width / FX_SCALE));
      const halfW = Math.floor(lw / 2);

      // Dark backing outline
      fxCtx.fillStyle = GLITCH_PALETTE.outline;
      fxCtx.fillRect(lx - halfW - 1, ly - 1, lw + 2, 3);

      // 1 art pixel tall on low-res surface = exactly 2 screen pixels tall!
      fxCtx.fillStyle = frame === 0 ? GLITCH_PALETTE.silver : tb.color;
      fxCtx.fillRect(lx - halfW, ly, lw, 1);

      // Frame 1/2 inner sub-sliver for digital jitter
      if (frame === 1) {
        fxCtx.fillStyle = GLITCH_PALETTE.silver;
        fxCtx.fillRect(lx - Math.floor(halfW * 0.4), ly, Math.max(2, Math.floor(lw * 0.4)), 1);
      }
    }

    // 5. Phase Fracture stepped silver-violet decoy blast
    for (const b of this.decoyBursts) {
      const frame = Math.min(2, Math.floor((b.elapsed / Math.max(0.01, b.duration)) * 3));
      const cx = Math.round(b.x / FX_SCALE);
      const cy = Math.round(b.y / FX_SCALE);
      const maxR = Math.max(8, Math.round(b.maxRadius / FX_SCALE));
      const ringR = frame === 0 ? Math.floor(maxR * 0.45) : frame === 1 ? Math.floor(maxR * 0.85) : maxR;

      // Stepped cardinal + diagonal silver-violet Phase Fracture shards
      for (let i = 0; i < 12; i++) {
        const ang = (i / 12) * Math.PI * 2 + frame * 0.12;
        const px = Math.round(cx + Math.cos(ang) * ringR);
        const py = Math.round(cy + Math.sin(ang) * ringR);
        if (frame < 2) {
          fxCtx.fillStyle = GLITCH_PALETTE.outline;
          fxCtx.fillRect(px - 1, py - 1, 3, 3);
        }
        fxCtx.fillStyle =
          i % 3 === 0
            ? GLITCH_PALETTE.silver
            : i % 3 === 1
              ? GLITCH_PALETTE.violetLight
              : GLITCH_PALETTE.violetMid;
        fxCtx.fillRect(px, py, frame === 0 ? 2 : 1, frame === 0 ? 2 : 1);
      }

      if (frame === 0) {
        fxCtx.fillStyle = GLITCH_PALETTE.silver;
        fxCtx.fillRect(cx - 3, cy - 3, 6, 6);
        fxCtx.fillStyle = GLITCH_PALETTE.white;
        fxCtx.fillRect(cx - 1, cy - 1, 2, 2);
      } else if (frame === 1) {
        plotBresenham(fxCtx, cx - ringR, cy, cx + ringR, cy, GLITCH_PALETTE.silver);
        plotBresenham(fxCtx, cx, cy - ringR, cx, cy + ringR, GLITCH_PALETTE.violetLight);
      } else {
        const dR = Math.round(ringR * 0.65);
        plotBresenham(fxCtx, cx - dR, cy - dR, cx + dR, cy + dR, GLITCH_PALETTE.violetMid);
        plotBresenham(fxCtx, cx - dR, cy + dR, cx + dR, cy - dR, GLITCH_PALETTE.silver);
      }
    }

    // 6. Chain Leak & System Crash Blink-Chain stepped pixel lines (dark outline, silver-violet core, silver center)
    for (const ln of this.pixelLines) {
      const lx0 = ln.x0 / FX_SCALE;
      const ly0 = ln.y0 / FX_SCALE;
      const lx1 = ln.x1 / FX_SCALE;
      const ly1 = ln.y1 / FX_SCALE;
      // 2px silver-violet stair-stepped core line
      plotThickPixelLine(fxCtx, lx0, ly0, lx1, ly1, GLITCH_PALETTE.violetMid);
      // 1px (2px screen) crisp pale lavender/silver inner center line
      plotBresenham(fxCtx, lx0, ly0, lx1, ly1, GLITCH_PALETTE.silver, 1);
      // Crisp endpoint anchor pixels with dark indigo backing
      fxCtx.fillStyle = GLITCH_PALETTE.navy;
      fxCtx.fillRect(Math.round(lx0) - 2, Math.round(ly0) - 2, 4, 4);
      fxCtx.fillRect(Math.round(lx1) - 2, Math.round(ly1) - 2, 4, 4);
      fxCtx.fillStyle = GLITCH_PALETTE.violetLight;
      fxCtx.fillRect(Math.round(lx0) - 1, Math.round(ly0) - 1, 2, 2);
      fxCtx.fillRect(Math.round(lx1) - 1, Math.round(ly1) - 1, 2, 2);
    }

    // 7. Sidearm muzzle flashes on the same low-res FX canvas (zero cyan, zero glow/fade)
    for (const mf of this.muzzleFlashes) {
      const frame = Math.min(1, Math.floor((mf.elapsed / Math.max(0.01, mf.duration)) * 2));
      const mx = Math.round(mf.x / FX_SCALE);
      const my = Math.round(mf.y / FX_SCALE);
      const ang = (mf.dirIdx * Math.PI) / 4;
      const dx = Math.round(Math.cos(ang));
      const dy = Math.round(Math.sin(ang));
      if (frame === 0) {
        fxCtx.fillStyle = GLITCH_PALETTE.silver;
        fxCtx.fillRect(mx - 1, my - 1, 2, 2);
        fxCtx.fillStyle = GLITCH_PALETTE.violetLight;
        fxCtx.fillRect(mx + dx * 2, my + dy * 2, 1, 1);
        fxCtx.fillStyle = GLITCH_PALETTE.violetMid;
        fxCtx.fillRect(mx - dy, my + dx, 1, 1);
        fxCtx.fillRect(mx + dy, my - dx, 1, 1);
      } else {
        fxCtx.fillStyle = GLITCH_PALETTE.violetLight;
        fxCtx.fillRect(mx + dx * 2, my + dy * 2, 1, 1);
        fxCtx.fillStyle = GLITCH_PALETTE.violetMid;
        fxCtx.fillRect(mx + dx, my + dy, 1, 1);
      }
    }

    // Composite onto main canvas once using strict integer nearest-neighbor upscale
    mainCtx.save();
    mainCtx.imageSmoothingEnabled = false;
    mainCtx.globalAlpha = 1;
    mainCtx.shadowBlur = 0;
    mainCtx.drawImage(
      this.offscreen,
      0,
      0,
      this.lowW,
      this.lowH,
      0,
      0,
      this.lowW * FX_SCALE,
      this.lowH * FX_SCALE
    );
    mainCtx.restore();
  }
}
