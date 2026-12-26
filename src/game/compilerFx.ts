/**
 * Low-resolution offscreen pixel-art FX renderer for The Compiler (Archivist).
 *
 * Strictly enforces pixel-art FX rules:
 * - Low-res offscreen canvas (FX_SCALE = 2) upscaled with nearest-neighbor.
 * - Zero shadowBlur, zero gradients, zero alpha fades.
 * - Solid Bresenham pixel laser beams (3px amber edge #FFB02E, 1px white-amber
 *   core #FFE3A0, 1px dark outline #0B1020) rotated in stepped angle increments.
 * - Discrete 2x2 pixel spark bursts on impact.
 */

export const COMPILER_FX_SCALE = 2;
const BEAM_ANGLE_STEPS_PER_TURN = 24; // 15 deg stepped rotation
const STEP_FPS = 10;

interface PixelSpark {
  x: number; // world px
  y: number; // world px
  vx: number; // world px/s
  vy: number; // world px/s
  life: number;
  maxLife: number;
  color: string;
}

export interface CompilerBeamRender {
  originX: number;
  originY: number;
  angle: number;
  length: number;
}

export class CompilerFxRenderer {
  private offscreen: HTMLCanvasElement | null = null;
  private offCtx: CanvasRenderingContext2D | null = null;
  private sparks: PixelSpark[] = [];

  public clear(): void {
    this.sparks = [];
  }

  public spawnSparkBurst(x: number, y: number, count = 4): void {
    const palette = ['#FFE3A0', '#FFB02E', '#0B1020'];
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.7;
      const spd = 48 + Math.random() * 68;
      this.sparks.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0.22 + Math.random() * 0.14,
        maxLife: 0.36,
        color: palette[i % 2],
      });
    }
    if (this.sparks.length > 140) {
      this.sparks.splice(0, this.sparks.length - 140);
    }
  }

  public update(dt: number): void {
    if (this.sparks.length === 0) return;
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.life -= dt;
      if (s.life <= 0) {
        this.sparks.splice(i, 1);
        continue;
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= 0.9;
      s.vy *= 0.9;
    }
  }

  public render(
    mainCtx: CanvasRenderingContext2D,
    viewW: number,
    viewH: number,
    worldTime: number,
    beams: readonly CompilerBeamRender[]
  ): void {
    if (beams.length === 0 && this.sparks.length === 0) return;

    const fxCtx = this.ensureSurface(viewW, viewH);
    if (!fxCtx || !this.offscreen) return;

    const stepTick = Math.floor(worldTime * STEP_FPS);
    const flickerCore = stepTick % 2 === 0 ? '#FFE3A0' : '#FFF4CC';

    // 1. Solid pixel laser beams (outline -> amber edge -> white-amber core)
    for (const beam of beams) {
      const stepRad = (Math.PI * 2) / BEAM_ANGLE_STEPS_PER_TURN;
      const steppedAng = Math.round(beam.angle / stepRad) * stepRad;
      const x0 = Math.round(beam.originX / COMPILER_FX_SCALE);
      const y0 = Math.round(beam.originY / COMPILER_FX_SCALE);
      const x1 = Math.round((beam.originX + Math.cos(steppedAng) * beam.length) / COMPILER_FX_SCALE);
      const y1 = Math.round((beam.originY + Math.sin(steppedAng) * beam.length) / COMPILER_FX_SCALE);

      // 1px dark outline (#0B1020) surrounding the 3px beam
      this.drawBresenhamDisc(fxCtx, x0, y0, x1, y1, 2, '#0B1020');
      // 3px amber edge (#FFB02E)
      this.drawBresenhamDisc(fxCtx, x0, y0, x1, y1, 1, '#FFB02E');
      // 1px white-amber core (#FFE3A0)
      this.drawBresenhamDisc(fxCtx, x0, y0, x1, y1, 0, flickerCore);
    }

    // 2. Discrete 2x2 world-px (1x1 low-res px) impact spark bursts (zero alpha fade)
    for (const s of this.sparks) {
      const lx = Math.round(s.x / COMPILER_FX_SCALE);
      const ly = Math.round(s.y / COMPILER_FX_SCALE);
      fxCtx.fillStyle = '#0B1020';
      fxCtx.fillRect(lx, ly, 1, 1);
      fxCtx.fillStyle = s.color;
      fxCtx.fillRect(lx, ly, 1, 1);
    }

    mainCtx.save();
    mainCtx.imageSmoothingEnabled = false;
    mainCtx.globalAlpha = 1;
    mainCtx.drawImage(this.offscreen, 0, 0, this.offscreen.width * COMPILER_FX_SCALE, this.offscreen.height * COMPILER_FX_SCALE);
    mainCtx.restore();
  }

  private drawBresenhamDisc(
    ctx: CanvasRenderingContext2D,
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    radius: number,
    color: string
  ): void {
    ctx.fillStyle = color;
    let cx = x0;
    let cy = y0;
    const dx = Math.abs(x1 - x0);
    const dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx - dy;
    const maxSteps = dx + dy + 2;
    const size = radius * 2 + 1;

    for (let step = 0; step < maxSteps; step++) {
      ctx.fillRect(cx - radius, cy - radius, size, size);
      if (cx === x1 && cy === y1) break;
      const e2 = err * 2;
      if (e2 > -dy) {
        err -= dy;
        cx += sx;
      }
      if (e2 < dx) {
        err += dx;
        cy += sy;
      }
    }
  }

  private ensureSurface(viewW: number, viewH: number): CanvasRenderingContext2D | null {
    if (typeof document === 'undefined') return null;
    const w = Math.max(1, Math.ceil(viewW / COMPILER_FX_SCALE));
    const h = Math.max(1, Math.ceil(viewH / COMPILER_FX_SCALE));
    if (!this.offscreen) {
      this.offscreen = document.createElement('canvas');
    }
    if (this.offscreen.width !== w || this.offscreen.height !== h) {
      this.offscreen.width = w;
      this.offscreen.height = h;
      this.offCtx = this.offscreen.getContext('2d');
    }
    if (!this.offCtx) {
      this.offCtx = this.offscreen.getContext('2d');
    }
    if (this.offCtx) {
      this.offCtx.imageSmoothingEnabled = false;
      this.offCtx.clearRect(0, 0, w, h);
    }
    return this.offCtx;
  }
}
