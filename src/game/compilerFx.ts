/**
 * Low-resolution offscreen pixel-art FX renderer for The Compiler (Archivist).
 *
 * Strictly enforces pixel-art FX rules:
 * - Low-res offscreen canvas (FX_SCALE = 2) upscaled with nearest-neighbor.
 * - Zero shadowBlur, zero gradients, zero alpha fades.
 * - Tungsten Gray (#334155 / #475569 / #0B1020) + Deep Industrial Jade (#059669 / #10b981)
 *   with razor-thin #a7f3d0 center highlight on active hard-light slab beams.
 * - Inward-snapping gravitational compression rings instead of outward bursts.
 * - Discrete blocky rectangular sparks on impact.
 */

export const COMPILER_FX_SCALE = 2;
const BEAM_ANGLE_STEPS_PER_TURN = 24; // 15 deg stepped rotation
const STEP_FPS = 10;

export const COMPILER_PALETTE = {
  outline: '#0B1020',
  casingDark: '#334155',
  casingLight: '#475569',
  jadeDeep: '#059669',
  jadeCore: '#10b981',
  highlight: '#a7f3d0',
} as const;

interface PixelSpark {
  x: number; // world px
  y: number; // world px
  vx: number; // world px/s
  vy: number; // world px/s
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

interface CompressionRing {
  x: number; // world px
  y: number; // world px
  startRadius: number;
  endRadius: number;
  life: number;
  maxLife: number;
  color: string;
}

export interface CompilerBeamRender {
  originX: number;
  originY: number;
  angle: number;
  length: number;
  focusedLock?: boolean;
}

export class CompilerFxRenderer {
  private offscreen: HTMLCanvasElement | null = null;
  private offCtx: CanvasRenderingContext2D | null = null;
  private sparks: PixelSpark[] = [];
  private rings: CompressionRing[] = [];

  public clear(): void {
    this.sparks = [];
    this.rings = [];
  }

  public spawnSparkBurst(x: number, y: number, count = 4, compressed = false): void {
    // Hard-edged Tungsten Gray + Deep Jade spark shards (no amber/cyan)
    const palette = compressed
      ? [COMPILER_PALETTE.highlight, COMPILER_PALETTE.jadeCore, COMPILER_PALETTE.jadeDeep]
      : [COMPILER_PALETTE.jadeCore, COMPILER_PALETTE.casingLight, COMPILER_PALETTE.highlight];
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.6;
      const spd = 42 + Math.random() * 58;
      // Pull sparks slightly inward when compressed for gravity-pin feel
      const dirSign = compressed ? -0.45 : 0.72;
      const startOff = compressed ? 10 + Math.random() * 6 : 0;
      this.sparks.push({
        x: x + Math.cos(ang) * startOff,
        y: y + Math.sin(ang) * startOff,
        vx: Math.cos(ang) * spd * dirSign,
        vy: Math.sin(ang) * spd * dirSign,
        life: 0.2 + Math.random() * 0.12,
        maxLife: 0.32,
        color: palette[i % palette.length],
        size: i % 3 === 0 ? 2 : 1,
      });
    }
    if (this.sparks.length > 140) {
      this.sparks.splice(0, this.sparks.length - 140);
    }

    // Add a crisp inward-snapping gravitational compression ring on major/compressed impacts
    if (compressed || count >= 4) {
      this.spawnCompressionRing(x, y, compressed ? 18 : 13, 2, compressed ? 0.18 : 0.15);
    }
  }

  public spawnCompressionRing(
    x: number,
    y: number,
    startRadius = 18,
    endRadius = 2,
    duration = 0.2,
    color: string = COMPILER_PALETTE.jadeCore
  ): void {
    this.rings.push({
      x,
      y,
      startRadius,
      endRadius,
      life: duration,
      maxLife: duration,
      color,
    });
    if (this.rings.length > 24) {
      this.rings.splice(0, this.rings.length - 24);
    }
  }

  public update(dt: number): void {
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
    for (let i = this.rings.length - 1; i >= 0; i--) {
      this.rings[i].life -= dt;
      if (this.rings[i].life <= 0) {
        this.rings.splice(i, 1);
      }
    }
  }

  public render(
    mainCtx: CanvasRenderingContext2D,
    viewW: number,
    viewH: number,
    worldTime: number,
    beams: readonly CompilerBeamRender[]
  ): void {
    if (beams.length === 0 && this.sparks.length === 0 && this.rings.length === 0) return;

    const fxCtx = this.ensureSurface(viewW, viewH);
    if (!fxCtx || !this.offscreen) return;

    const stepTick = Math.floor(worldTime * STEP_FPS);
    const flickerCore = stepTick % 2 === 0 ? COMPILER_PALETTE.highlight : COMPILER_PALETTE.jadeCore;

    // 1. Blocky hard-light slab laser beams (thick #0B1020 + #334155 casing -> #059669 / #10b981 jade body -> razor-thin #a7f3d0 core)
    for (const beam of beams) {
      const stepRad = (Math.PI * 2) / BEAM_ANGLE_STEPS_PER_TURN;
      const steppedAng = Math.round(beam.angle / stepRad) * stepRad;
      const x0 = Math.round(beam.originX / COMPILER_FX_SCALE);
      const y0 = Math.round(beam.originY / COMPILER_FX_SCALE);
      const x1 = Math.round((beam.originX + Math.cos(steppedAng) * beam.length) / COMPILER_FX_SCALE);
      const y1 = Math.round((beam.originY + Math.sin(steppedAng) * beam.length) / COMPILER_FX_SCALE);

      // Thick dark outline & Tungsten slate-gray armored casing slab
      this.drawBresenhamDisc(fxCtx, x0, y0, x1, y1, beam.focusedLock ? 4 : 3, COMPILER_PALETTE.outline);
      this.drawBresenhamDisc(fxCtx, x0, y0, x1, y1, 2, COMPILER_PALETTE.casingDark);
      // Deep Jade energy body
      this.drawBresenhamDisc(fxCtx, x0, y0, x1, y1, 1, beam.focusedLock ? COMPILER_PALETTE.jadeCore : COMPILER_PALETTE.jadeDeep);
      // Razor-thin center highlight
      this.drawBresenhamDisc(fxCtx, x0, y0, x1, y1, 0, flickerCore);

      // Blocky stepped containment brackets along the hard-light slab
      const dx = Math.cos(steppedAng);
      const dy = Math.sin(steppedAng);
      const nx = -dy;
      const ny = dx;
      const lenPx = beam.length / COMPILER_FX_SCALE;
      const phaseOff = (stepTick * 4) % 18;
      for (let d = 14 + phaseOff; d < lenPx - 8; d += 18) {
        const bx = Math.round(x0 + dx * d);
        const by = Math.round(y0 + dy * d);
        fxCtx.fillStyle = COMPILER_PALETTE.casingLight;
        fxCtx.fillRect(Math.round(bx + nx * 3), Math.round(by + ny * 3), 2, 2);
        fxCtx.fillRect(Math.round(bx - nx * 3), Math.round(by - ny * 3), 2, 2);
      }

      // Square emitter collar anchored at beam origin
      fxCtx.fillStyle = COMPILER_PALETTE.outline;
      fxCtx.fillRect(x0 - 4, y0 - 4, 8, 8);
      fxCtx.fillStyle = COMPILER_PALETTE.casingLight;
      fxCtx.fillRect(x0 - 3, y0 - 3, 6, 6);
      fxCtx.fillStyle = COMPILER_PALETTE.jadeCore;
      fxCtx.fillRect(x0 - 2, y0 - 2, 4, 4);
      fxCtx.fillStyle = COMPILER_PALETTE.highlight;
      fxCtx.fillRect(x0 - 1, y0 - 1, 2, 2);
    }

    // 2. Inward-snapping hexagonal gravitational compression rings
    for (const ring of this.rings) {
      const prog = Math.min(1, 1 - ring.life / Math.max(0.01, ring.maxLife));
      // Fast snap inward (ease-in cubic) so rings visually pull energy inward
      const eased = prog * prog * prog;
      const curR = Math.max(ring.endRadius, Math.round(ring.startRadius + (ring.endRadius - ring.startRadius) * eased));
      const cx = Math.round(ring.x / COMPILER_FX_SCALE);
      const cy = Math.round(ring.y / COMPILER_FX_SCALE);
      const sides = 6;
      const verts: Array<{ x: number; y: number }> = [];
      for (let i = 0; i < sides; i++) {
        const a = (i / sides) * Math.PI * 2 + (prog < 0.5 ? 0 : Math.PI / 6);
        verts.push({
          x: Math.round(cx + Math.cos(a) * curR),
          y: Math.round(cy + Math.sin(a) * curR),
        });
      }
      for (let i = 0; i < sides; i++) {
        const a = verts[i];
        const b = verts[(i + 1) % sides];
        this.drawBresenhamDisc(fxCtx, a.x, a.y, b.x, b.y, 0, prog > 0.65 ? COMPILER_PALETTE.highlight : ring.color);
      }
      // Corner clamp pixels in slate-gray
      fxCtx.fillStyle = COMPILER_PALETTE.casingDark;
      for (const v of verts) {
        fxCtx.fillRect(v.x - 1, v.y - 1, 2, 2);
      }
    }

    // 3. Discrete blocky rectangular Tungsten/Jade impact sparks (zero alpha fade)
    for (const s of this.sparks) {
      const lx = Math.round(s.x / COMPILER_FX_SCALE);
      const ly = Math.round(s.y / COMPILER_FX_SCALE);
      fxCtx.fillStyle = COMPILER_PALETTE.outline;
      fxCtx.fillRect(lx - 1, ly - 1, s.size + 2, s.size + 2);
      fxCtx.fillStyle = s.color;
      fxCtx.fillRect(lx, ly, s.size, s.size);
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
