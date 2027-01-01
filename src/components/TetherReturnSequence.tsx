import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getSkinMap } from '../game/characterSkins';
import type { ClassId } from '../game/classes';
import {
  FIREWALL_BODY_ANCHOR_X,
  FIREWALL_GROUND_OFFSET_PX,
  getFirewallPoseFrame,
  loadFirewallSprites,
} from '../game/firewallSprites';
import {
  getGlitchPoseFrame,
  GLITCH_BODY_ANCHOR_X,
  GLITCH_GROUND_OFFSET_PX,
  GLITCH_SUPER_ANCHOR_X,
  loadGlitchSprites,
} from '../game/glitchSprites';
import {
  getConduitCastFrame,
  getHeroPoseBundle,
  getHeroSprites,
  HERO_VIEW_BODY_ANCHOR_X,
  loadHeroSprites,
} from '../game/heroSprites';
import { sound } from '../game/sound';
import { useGamepadAdvance } from '../hooks/useGamepadAdvance';
import { InputGlyph } from './InputGlyph';

interface TetherReturnSequenceProps {
  kind: 'extract' | 'desync';
  classId?: ClassId;
  skinId?: string | null;
  shardsAmount?: number;
  unsecuredCount?: number;
  onComplete: () => void;
}

const EXTRACT_DURATION_MS = 3000;
const DESYNC_DURATION_MS = 2200;
const REDUCED_MOTION_MS = 900;

// Exact Crucible palette matching arenaRenderer.ts
const PAL = {
  outline: '#0B1020',
  dead: '#05060C',
  wallDark: '#0C111B',
  panel: '#121829',
  shadowNavy: '#1C2740',
  steelLight: '#2F4560',
  ivory: '#ECE6D4',
  ivoryShade: '#B8B19B',
  brass: '#C9A24A',
  brassDark: '#8A6A28',
  brassLight: '#ECC978',
  cyan: '#3FE0E0',
  cyanDark: '#1A8A96',
  cyanLight: '#C0FBFF',
  magenta: '#D43FD0',
  voidViolet: '#4A237A',
  deepRed: '#7E1E32',
  redBright: '#E03C54',
  amber: '#F59E0B',
} as const;

// 4x4 Bayer ordered dithering matrix (values 0..15) for authentic stepped pixel lighting
const BAYER4: readonly number[] = [
  0, 8, 2, 10,
  12, 4, 14, 6,
  3, 11, 1, 9,
  15, 7, 13, 5,
];

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - clamp01(t), 3);
}

function easeInCubic(t: number): number {
  const x = clamp01(t);
  return x * x * x;
}

function easeOutBack(t: number): number {
  const x = clamp01(t);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function detectReducedMotion(): boolean {
  try {
    return (
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  } catch {
    return false;
  }
}

function hash2D(x: number, y: number): number {
  let n = (x * 374761393 + y * 668265263) ^ 0x5bd1e995;
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

// ==================== PIXEL PRIMITIVES (INTEGER GRID, NO AA) ====================

function pxRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string
): void {
  const ix = Math.round(x);
  const iy = Math.round(y);
  const iw = Math.round(w);
  const ih = Math.round(h);
  if (iw <= 0 || ih <= 0) return;
  ctx.fillStyle = color;
  ctx.fillRect(ix, iy, iw, ih);
}

/** Bresenham integer pixel line — zero subpixel anti-aliasing. */
function pxLine(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  color: string,
  thickness = 1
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
  let guard = 0;
  while (guard++ < 600) {
    ctx.fillRect(ix0, iy0, thickness, thickness);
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

/** Integer-snapped segmented pixel ellipse ring (for harmonic locks & ground rings). */
function pxEllipseRing(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  color: string,
  opts?: {
    segments?: number;
    arcFrac?: number;
    phase?: number;
    thickness?: number;
    dashed?: boolean;
  }
): void {
  const segs = opts?.segments ?? 1;
  const arcFrac = opts?.arcFrac ?? 1;
  const phase = opts?.phase ?? 0;
  const th = opts?.thickness ?? 1;
  const dashed = opts?.dashed ?? false;
  const steps = Math.max(24, Math.round((rx + ry) * 2.4));
  ctx.fillStyle = color;

  for (let i = 0; i < steps; i++) {
    if (dashed && Math.floor(i / 3) % 2 === 1) continue;
    const frac = i / steps;
    const ang = frac * Math.PI * 2;
    if (segs > 1) {
      const local = (((ang - phase) / ((Math.PI * 2) / segs)) % 1 + 1) % 1;
      if (local > arcFrac) continue;
    }
    const px = Math.round(cx + Math.cos(ang) * rx);
    const py = Math.round(cy + Math.sin(ang) * ry);
    ctx.fillRect(px, py, th, th);
  }
}

/** Fills a region with stepped Bayer 4x4 ordered dithering. */
function pxDitherEllipse(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  color: string,
  density01: number
): void {
  const threshold = Math.round(clamp01(density01) * 16);
  if (threshold <= 0) return;
  const x0 = Math.round(cx - rx);
  const x1 = Math.round(cx + rx);
  const y0 = Math.round(cy - ry);
  const y1 = Math.round(cy + ry);
  ctx.fillStyle = color;
  for (let y = y0; y <= y1; y++) {
    const ny = (y - cy) / Math.max(1, ry);
    const ny2 = ny * ny;
    if (ny2 > 1) continue;
    const rowIdx = (y & 3) * 4;
    for (let x = x0; x <= x1; x++) {
      const nx = (x - cx) / Math.max(1, rx);
      if (nx * nx + ny2 > 1) continue;
      if (BAYER4[rowIdx + (x & 3)] < threshold) {
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
}

/** Builds a cached solid-tinted pixel silhouette canvas from a hero sprite. */
function makeTintCanvas(src: HTMLCanvasElement, color: string): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = src.width;
  out.height = src.height;
  const octx = out.getContext('2d');
  if (octx) {
    octx.imageSmoothingEnabled = false;
    octx.drawImage(src, 0, 0);
    octx.globalCompositeOperation = 'source-in';
    octx.fillStyle = color;
    octx.fillRect(0, 0, out.width, out.height);
    octx.globalCompositeOperation = 'source-over';
  }
  return out;
}

// ==================== SEEDS ====================

interface RibbonSeed {
  xOff: number;
  phase: number;
  speed: number;
  len: number;
  w: number;
  isGold: boolean;
}

interface DebrisSeed {
  vx: number;
  vy: number;
  size: number;
  isAmber: boolean;
}

interface DustSeed {
  xFrac: number;
  yFrac: number;
  speed: number;
  big: boolean;
  phase: number;
}

function buildSeeds() {
  let s = 0x9b4d17;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };

  const ribbons: RibbonSeed[] = Array.from({ length: 24 }, (_, i) => ({
    xOff: Math.round((rand() - 0.5) * 48),
    phase: rand() * 1.4,
    speed: 0.9 + rand() * 1.5,
    len: 14 + Math.round(rand() * 34),
    w: rand() > 0.72 ? 2 : 1,
    isGold: i % 3 === 0,
  }));

  const debris: DebrisSeed[] = Array.from({ length: 16 }, (_, i) => {
    const ang = -Math.PI * 0.92 + rand() * Math.PI * 1.84;
    const spd = 22 + rand() * 58;
    return {
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd * 0.75 - 12,
      size: rand() > 0.5 ? 3 : 2,
      isAmber: i % 3 === 0,
    };
  });

  const dust: DustSeed[] = Array.from({ length: 26 }, () => ({
    xFrac: rand(),
    yFrac: rand(),
    speed: 0.015 + rand() * 0.03,
    big: rand() > 0.72,
    phase: rand() * Math.PI * 2,
  }));

  return { ribbons, debris, dust };
}

// ==================== PIXEL ART SCENE ELEMENTS ====================

/** Tiled Crucible sector backdrop matching arenaRenderer.ts floor/wall art. */
function drawSectorBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  floorY: number,
  timeSec: number,
  danger: boolean
): void {
  pxRect(ctx, 0, 0, w, h, danger ? '#0B060F' : PAL.dead);

  // Distant fractured hull monolith silhouettes
  for (let i = 0; i < Math.ceil(w / 28); i++) {
    const colH = 22 + Math.floor(hash2D(i, 7) * 56);
    const bx = i * 28;
    pxRect(ctx, bx, floorY - colH, 24, colH, danger ? '#160B17' : '#0E1422');
    pxRect(ctx, bx, floorY - colH, 24, 1, danger ? '#3A1526' : PAL.shadowNavy);
    if (hash2D(i, 19) > 0.48) {
      const litY = floorY - colH + 6 + Math.floor(hash2D(i, 3) * 14);
      const blink = Math.sin(timeSec * (danger ? 12 : 3) + i * 2.3) > (danger ? 0.1 : -0.4);
      if (blink) {
        pxRect(ctx, bx + 4, litY, 3, 1, danger ? PAL.redBright : PAL.cyanDark);
        pxRect(ctx, bx + 10, litY, 2, 1, danger ? PAL.magenta : PAL.brassDark);
      }
    }
  }

  // Horizon brass / warning trim rail
  pxRect(ctx, 0, floorY - 2, w, 2, PAL.outline);
  pxRect(ctx, 0, floorY - 1, w, 1, danger ? PAL.deepRed : PAL.brassDark);

  // 16x16 tiled machine sector deck
  const tile = 16;
  for (let ty = floorY; ty < h; ty += tile) {
    const row = Math.floor((ty - floorY) / tile);
    for (let tx = 0; tx < w; tx += tile) {
      const col = Math.floor(tx / tile);
      const r = hash2D(col, row + 41);
      if (r < 0.06 && row > 1) {
        pxRect(ctx, tx, ty, tile, tile, PAL.dead);
        continue;
      }
      const base =
        danger && r > 0.8
          ? '#1A0F1A'
          : row % 2 === 0
            ? PAL.panel
            : '#0F1524';
      pxRect(ctx, tx, ty, tile, tile, base);
      // Crisp seam outline
      pxRect(ctx, tx, ty, tile, 1, PAL.outline);
      pxRect(ctx, tx, ty, 1, tile, PAL.outline);
      // Bevel highlight & corner rivet
      pxRect(ctx, tx + 1, ty + 1, tile - 2, 1, danger ? '#261425' : PAL.shadowNavy);
      if (r > 0.45) {
        pxRect(ctx, tx + 2, ty + 2, 1, 1, danger ? PAL.deepRed : PAL.brassDark);
        pxRect(ctx, tx + tile - 3, ty + 2, 1, 1, danger ? PAL.deepRed : PAL.brassDark);
      }
      // Subtle floor conduit strip
      if (r > 0.84) {
        const pulse = Math.sin(timeSec * 6 + col + row) > 0;
        if (pulse) {
          pxRect(ctx, tx + 4, ty + 7, 8, 1, danger ? PAL.redBright : PAL.cyanDark);
        }
      }
    }
  }

  // Faint CRT pixel scanlines across upper void
  for (let y = Math.floor((timeSec * 14) % 4); y < floorY; y += 4) {
    pxRect(ctx, 0, y, w, 1, danger ? 'rgba(212,63,208,0.06)' : 'rgba(63,224,224,0.04)');
  }
}

/** Pixel-art Blind-Spot Hub beneath riveted dead rafters with Bayer-dithered amber lamp light. */
function drawBlindSpotHub(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  floorY: number,
  timeSec: number,
  dust: DustSeed[],
  warm: boolean
): void {
  const cx = Math.round(w * 0.5);
  pxRect(ctx, 0, 0, w, h, '#080A10');

  // Subtle recessed hull wall panels
  for (let x = 0; x < w; x += 24) {
    pxRect(ctx, x, 0, 1, floorY, '#101521');
    if (Math.floor(x / 24) % 2 === 0) {
      pxRect(ctx, x + 2, 0, 20, floorY, '#0B0F17');
    }
  }

  // Stepped Bayer-dithered warm ambient refuge cone from the overhead lamp
  const lampY = Math.max(40, Math.round(h * 0.18));
  pxDitherEllipse(ctx, cx, Math.round((lampY + floorY) * 0.55), Math.round(w * 0.42), Math.round((floorY - lampY) * 0.65), warm ? '#2B2214' : '#1E1A18', warm ? 0.85 : 0.45);
  pxDitherEllipse(ctx, cx, Math.round((lampY + floorY) * 0.5), Math.round(w * 0.28), Math.round((floorY - lampY) * 0.52), warm ? PAL.brassDark : '#3B2F22', warm ? 0.28 : 0.14);
  pxDitherEllipse(ctx, cx, lampY + 14, Math.round(w * 0.16), 24, warm ? PAL.brass : PAL.brassDark, warm ? 0.22 : 0.1);

  // Dead rafters: heavy riveted steel I-beams + diagonal pixel trusses
  const rafterY = Math.max(26, Math.round(h * 0.12));
  const trussW = 24;
  for (let tx = 0; tx < w; tx += trussW) {
    pxLine(ctx, tx, 0, tx + trussW, rafterY + 12, '#1A2232', 2);
    pxLine(ctx, tx + trussW, 0, tx, rafterY + 12, '#141B29', 1);
  }

  // Upper & lower horizontal steel beams
  pxRect(ctx, 0, rafterY - 4, w, 7, PAL.outline);
  pxRect(ctx, 0, rafterY - 3, w, 5, '#171E2E');
  pxRect(ctx, 0, rafterY - 3, w, 1, PAL.steelLight);

  pxRect(ctx, 0, rafterY + 10, w, 7, PAL.outline);
  pxRect(ctx, 0, rafterY + 11, w, 5, '#171E2E');
  pxRect(ctx, 0, rafterY + 11, w, 1, PAL.steelLight);
  pxRect(ctx, 0, rafterY + 15, w, 1, PAL.brassDark);

  // Pixel rivets along lower dead rafter
  for (let rx = 8; rx < w; rx += 16) {
    pxRect(ctx, rx, rafterY + 13, 1, 1, PAL.ivoryShade);
  }

  // Hanging slack dormant pixel cables
  const drawCable = (x0: number, x1: number, sag: number) => {
    const segs = 16;
    let prevX = x0;
    let prevY = rafterY + 16;
    for (let i = 1; i <= segs; i++) {
      const f = i / segs;
      const nx = Math.round(lerp(x0, x1, f));
      const ny = Math.round(rafterY + 16 + Math.sin(f * Math.PI) * sag);
      pxLine(ctx, prevX, prevY, nx, ny, PAL.outline, 1);
      prevX = nx;
      prevY = ny;
    }
  };
  drawCable(Math.round(w * 0.06), Math.round(w * 0.34), 20);
  drawCable(Math.round(w * 0.66), Math.round(w * 0.94), 18);

  // Small warm pixel refuge lantern mounted under center beam
  pxRect(ctx, cx - 8, rafterY + 16, 16, 3, PAL.outline);
  pxRect(ctx, cx - 7, rafterY + 17, 14, 1, PAL.brassDark);
  const flicker = warm || Math.sin(timeSec * 14) > -0.7;
  if (flicker) {
    pxRect(ctx, cx - 5, rafterY + 18, 10, 2, warm ? PAL.brassLight : PAL.amber);
    pxRect(ctx, cx - 2, rafterY + 19, 4, 1, PAL.ivory);
  }

  // Quiet hub floor deck (16x16 pixel slabs)
  pxRect(ctx, 0, floorY - 1, w, 1, PAL.brassDark);
  for (let ty = floorY; ty < h; ty += 16) {
    for (let tx = 0; tx < w; tx += 16) {
      pxRect(ctx, tx, ty, 16, 16, ty === floorY ? '#151B28' : '#0E121C');
      pxRect(ctx, tx, ty, 16, 1, PAL.outline);
      pxRect(ctx, tx, ty, 1, 16, PAL.outline);
      if (ty === floorY) {
        pxRect(ctx, tx + 1, ty + 1, 14, 1, PAL.shadowNavy);
      }
    }
  }

  // Brass landing pad beneath the rafter light
  pxEllipseRing(ctx, cx, floorY + 2, 42, 6, PAL.outline, { thickness: 1 });
  pxEllipseRing(ctx, cx, floorY + 1, 41, 5, warm ? PAL.cyanDark : PAL.brassDark, { thickness: 1 });
  pxEllipseRing(ctx, cx, floorY + 1, 30, 3, warm ? PAL.brass : '#3B3022', { thickness: 1 });

  // Drifting warm pixel dust motes
  for (const d of dust) {
    const x = Math.round(d.xFrac * w + Math.sin(timeSec * 0.9 + d.phase) * 3);
    const y = Math.round(((d.yFrac + timeSec * d.speed) % 1) * (floorY - rafterY - 22) + rafterY + 20);
    if (Math.sin(timeSec * 2 + d.phase) > -0.3) {
      pxRect(ctx, x, y, d.big ? 2 : 1, 1, warm ? PAL.brassLight : PAL.ivoryShade);
    }
  }
}

/** Pixel-art floor tether-tag octagonal plate + spike anchor. */
function drawFloorAnchor(
  ctx: CanvasRenderingContext2D,
  cx: number,
  floorY: number,
  flare: number,
  broken: boolean,
  timeSec: number
): void {
  const mainCol = broken ? PAL.redBright : PAL.cyan;
  const rimCol = broken ? PAL.amber : PAL.brass;

  // Base plate
  pxRect(ctx, cx - 20, floorY - 1, 40, 5, PAL.outline);
  pxRect(ctx, cx - 18, floorY, 36, 3, PAL.panel);
  pxRect(ctx, cx - 18, floorY, 36, 1, rimCol);
  pxRect(ctx, cx - 10, floorY + 1, 20, 1, mainCol);

  // Spike housing
  pxRect(ctx, cx - 3, floorY - 9, 6, 9, PAL.outline);
  pxRect(ctx, cx - 2, floorY - 8, 4, 8, PAL.shadowNavy);
  pxRect(ctx, cx - 1, floorY - 10, 2, 7, mainCol);
  pxRect(ctx, cx, floorY - 11, 1, 2, PAL.ivory);

  // Pixel cross-star flare
  if (flare > 0.05) {
    const len = Math.round(8 + flare * 20 + Math.sin(timeSec * 22) * 2);
    if (!broken) {
      pxDitherEllipse(ctx, cx, floorY - 4, Math.round(len * 0.9), Math.round(len * 0.45), PAL.cyanDark, flare * 0.45);
      pxRect(ctx, cx - len, floorY - 4, len * 2 + 1, 1, PAL.cyanLight);
      pxRect(ctx, cx, floorY - 4 - Math.round(len * 0.65), 1, Math.round(len * 0.95), PAL.ivory);
      pxRect(ctx, cx - 2, floorY - 6, 5, 5, PAL.ivory);
    } else if (Math.sin(timeSec * 40) > 0) {
      pxRect(ctx, cx - 7, floorY - 6, 14, 1, PAL.redBright);
      pxRect(ctx, cx - 3, floorY - 9, 6, 1, PAL.magenta);
    }
  }
}

/** Crisp hand-pixelated 18x14 salvage casket matching the game's brass/cyan palette. */
function drawSalvagePod(
  ctx: CanvasRenderingContext2D,
  cx: number,
  footY: number,
  opts: {
    broken?: boolean;
    hollow?: boolean;
    dissolveFrac?: number;
    flare?: boolean;
  }
): void {
  const x = Math.round(cx - 9);
  const y = Math.round(footY - 14);

  if (opts.hollow) {
    // Dashed red pixel outline marking the missing haul in the Hub
    for (let i = 0; i < 18; i += 3) {
      pxRect(ctx, x + i, y + 1, 2, 1, PAL.redBright);
      pxRect(ctx, x + i, y + 13, 2, 1, PAL.redBright);
    }
    for (let j = 2; j < 13; j += 3) {
      pxRect(ctx, x, y + j, 1, 2, PAL.redBright);
      pxRect(ctx, x + 17, y + j, 1, 2, PAL.redBright);
    }
    // Tiny X mark inside
    pxLine(ctx, x + 6, y + 5, x + 11, y + 10, PAL.deepRed, 1);
    pxLine(ctx, x + 11, y + 5, x + 6, y + 10, PAL.deepRed, 1);
    return;
  }

  ctx.save();
  if ((opts.dissolveFrac ?? 0) > 0.01) {
    const cutH = Math.round(18 * (1 - clamp01(opts.dissolveFrac!)));
    if (cutH <= 0) {
      ctx.restore();
      return;
    }
    ctx.beginPath();
    ctx.rect(x - 4, y - 4, 26, cutH + 2);
    ctx.clip();
  }

  const trim = opts.broken ? PAL.redBright : PAL.brass;
  const trimHi = opts.broken ? PAL.amber : PAL.brassLight;
  const core = opts.broken ? PAL.magenta : opts.flare ? PAL.cyanLight : PAL.cyan;

  // Handle clamp
  pxRect(ctx, x + 6, y - 2, 6, 3, PAL.outline);
  pxRect(ctx, x + 7, y - 1, 4, 1, trimHi);

  // Outer chassis
  pxRect(ctx, x, y + 2, 18, 12, PAL.outline);
  pxRect(ctx, x + 1, y + 1, 16, 12, PAL.outline);
  pxRect(ctx, x + 1, y + 2, 16, 10, PAL.panel);
  // Top highlight & brass straps
  pxRect(ctx, x + 2, y + 2, 14, 1, trimHi);
  pxRect(ctx, x + 1, y + 7, 16, 1, trim);
  pxRect(ctx, x + 1, y + 11, 16, 1, trim);
  pxRect(ctx, x + 1, y + 2, 1, 10, trim);
  pxRect(ctx, x + 16, y + 2, 1, 10, trim);

  // Glowing shard cell windows
  pxRect(ctx, x + 3, y + 4, 3, 2, core);
  pxRect(ctx, x + 7, y + 4, 4, 2, core);
  pxRect(ctx, x + 12, y + 4, 3, 2, core);

  // Dark vents on lower half
  pxRect(ctx, x + 4, y + 9, 2, 1, PAL.outline);
  pxRect(ctx, x + 8, y + 9, 2, 1, PAL.outline);
  pxRect(ctx, x + 12, y + 9, 2, 1, PAL.outline);

  if (opts.broken) {
    // Jagged fracture crack down the lid
    pxLine(ctx, x + 5, y + 1, x + 10, y + 11, PAL.dead, 1);
    pxRect(ctx, x + 6, y + 4, 1, 1, PAL.redBright);
    pxRect(ctx, x + 9, y + 8, 1, 1, PAL.amber);
  }

  ctx.restore();
}

type ExitClassId = Exclude<ClassId, 'compiler'>;

interface ResolvedExitPoses {
  idle: HTMLCanvasElement | null;
  recall: HTMLCanvasElement | null;
  ghostA: HTMLCanvasElement | null;
  ghostB: HTMLCanvasElement | null;
  flash: HTMLCanvasElement | null;
  idleAnchorX: number;
  recallAnchorX: number;
  groundOffsetPx: number;
}

interface TintCacheEntry {
  cyan: HTMLCanvasElement;
  magenta: HTMLCanvasElement;
}

function getCachedTints(
  cache: WeakMap<HTMLCanvasElement, TintCacheEntry>,
  src: HTMLCanvasElement | null
): TintCacheEntry | null {
  if (!src) return null;
  let entry = cache.get(src);
  if (!entry) {
    entry = {
      cyan: makeTintCanvas(src, PAL.cyan),
      magenta: makeTintCanvas(src, PAL.magenta),
    };
    cache.set(src, entry);
  }
  return entry;
}

/**
 * Per-class exit sprite resolver table (conduit, firewall, glitch).
 * Compiler is suppressed and safely falls back to conduit.
 */
const CLASS_EXIT_POSES: Record<
  ExitClassId,
  (
    skinId: string | null,
    tSec: number,
    tintCache: WeakMap<HTMLCanvasElement, TintCacheEntry>
  ) => ResolvedExitPoses
> = {
  conduit: (skinId, _tSec, tintCache) => {
    const sprites = getHeroSprites();
    const activeSkin = skinId && getSkinMap('conduit', skinId) ? skinId : null;
    const skinnedIdle = activeSkin
      ? getHeroPoseBundle('rifle', 'front', activeSkin).sprite
      : null;
    const skinnedCast = activeSkin
      ? getConduitCastFrame('front', 0.5, 1, activeSkin)?.bundle.sprite ?? null
      : null;
    const idle = skinnedIdle ?? sprites.idle ?? sprites.poses.rifle?.sprite ?? null;
    const recall = skinnedCast ?? sprites.cast ?? idle;
    const tints = getCachedTints(tintCache, idle);
    return {
      idle,
      recall,
      ghostA: sprites.idleDashGhost ?? tints?.cyan ?? null,
      ghostB: tints?.magenta ?? null,
      flash: sprites.idleFlash ?? null,
      idleAnchorX: HERO_VIEW_BODY_ANCHOR_X.front,
      recallAnchorX: HERO_VIEW_BODY_ANCHOR_X.front,
      groundOffsetPx: 2,
    };
  },
  firewall: (skinId, tSec, tintCache) => {
    const activeSkin = skinId && getSkinMap('firewall', skinId) ? skinId : null;
    const idleIdx = Math.floor(tSec / 0.78) % 2;
    const idleBundle = getFirewallPoseFrame('idle', idleIdx, activeSkin);
    const shieldIdx = tSec >= 1.15 ? 1 : 0;
    const recallBundle = getFirewallPoseFrame('shield-up', shieldIdx, activeSkin);
    const idle = idleBundle.sprite ?? null;
    const recall = recallBundle.sprite ?? idle;
    const tints = getCachedTints(tintCache, idle);
    return {
      idle,
      recall,
      ghostA: idleBundle.dashGhost ?? tints?.cyan ?? null,
      ghostB: tints?.magenta ?? null,
      flash: idleBundle.flash ?? null,
      idleAnchorX: FIREWALL_BODY_ANCHOR_X,
      recallAnchorX: FIREWALL_BODY_ANCHOR_X,
      groundOffsetPx: FIREWALL_GROUND_OFFSET_PX,
    };
  },
  glitch: (skinId, tSec, tintCache) => {
    const activeSkin = skinId && getSkinMap('glitch', skinId) ? skinId : null;
    const idleIdx = Math.floor(tSec / 0.75) % 2;
    const idleBundle = getGlitchPoseFrame('idle', idleIdx, activeSkin);
    const superIdx = Math.min(2, Math.floor(Math.max(0, tSec - 0.7) / 0.35));
    const recallBundle = getGlitchPoseFrame('system-crash', superIdx, activeSkin);
    const idle = idleBundle.sprite ?? null;
    const recall = recallBundle.sprite ?? idle;
    const idleTints = getCachedTints(tintCache, idle);
    return {
      idle,
      recall,
      ghostA: idleTints?.cyan ?? idleBundle.dashGhost ?? null,
      ghostB: idleTints?.magenta ?? null,
      flash: idleBundle.flash ?? null,
      idleAnchorX: GLITCH_BODY_ANCHOR_X,
      recallAnchorX: recallBundle.sprite ? GLITCH_SUPER_ANCHOR_X : GLITCH_BODY_ANCHOR_X,
      groundOffsetPx: GLITCH_GROUND_OFFSET_PX,
    };
  },
};

function resolveExitClassId(classId: ClassId): ExitClassId {
  if (classId === 'firewall' || classId === 'glitch') return classId;
  return 'conduit';
}

/** Fallback pixel silhouette used only if the class sprite hasn't finished decoding. */
function drawFallbackHero(ctx: CanvasRenderingContext2D, cx: number, footY: number, color: string): void {
  const x = Math.round(cx);
  const y = Math.round(footY);
  pxRect(ctx, x - 6, y - 24, 12, 24, PAL.outline);
  pxRect(ctx, x - 5, y - 22, 10, 12, PAL.shadowNavy);
  pxRect(ctx, x - 4, y - 20, 8, 2, color);
  pxRect(ctx, x - 5, y - 10, 4, 9, PAL.panel);
  pxRect(ctx, x + 1, y - 10, 4, 9, PAL.panel);
}

/** Renders an in-game class pixel sprite aligned cleanly at (cx, footY). */
function drawHeroSprite(
  ctx: CanvasRenderingContext2D,
  sprite: HTMLCanvasElement | null,
  cx: number,
  footY: number,
  dissolveFrac = 0,
  fallbackColor: string = PAL.cyan,
  anchorX: number = HERO_VIEW_BODY_ANCHOR_X.front,
  groundOffsetPx = 2
): void {
  if (!sprite) {
    drawFallbackHero(ctx, cx, footY, fallbackColor);
    return;
  }
  const drawX = Math.round(cx - anchorX);
  const drawY = Math.round(footY - sprite.height + groundOffsetPx);

  ctx.save();
  if (dissolveFrac > 0.01) {
    const keepH = Math.round(sprite.height * (1 - clamp01(dissolveFrac)));
    if (keepH <= 0) {
      ctx.restore();
      return;
    }
    ctx.beginPath();
    ctx.rect(drawX - 4, drawY - 4, sprite.width + 8, keepH + 4);
    ctx.clip();
  }
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sprite, drawX, drawY);
  ctx.restore();
}

/** Draws a horizontally slice-glitched class sprite for Desync Fracture. */
function drawGlitchedHero(
  ctx: CanvasRenderingContext2D,
  sprite: HTMLCanvasElement | null,
  cyanGhost: HTMLCanvasElement | null,
  magentaGhost: HTMLCanvasElement | null,
  redGhost: HTMLCanvasElement | null,
  cx: number,
  footY: number,
  timeSec: number,
  intensity: number,
  anchorX: number = HERO_VIEW_BODY_ANCHOR_X.front,
  groundOffsetPx = 2
): void {
  if (!sprite) {
    drawFallbackHero(ctx, cx, footY, PAL.redBright);
    return;
  }
  const baseX = Math.round(cx - anchorX);
  const baseY = Math.round(footY - sprite.height + groundOffsetPx);
  const split = Math.round(2 + intensity * 4 + Math.sin(timeSec * 85) * 2);

  // Chromatic ghost copies (integer offsets)
  ctx.save();
  ctx.globalAlpha = 0.55;
  if (cyanGhost) ctx.drawImage(cyanGhost, baseX - split, baseY);
  if (magentaGhost) ctx.drawImage(magentaGhost, baseX + split, baseY);
  ctx.restore();

  // Slice the main sprite into 4-pixel-tall horizontal bands with erratic shifts
  const bandH = 4;
  for (let sy = 0; sy < sprite.height; sy += bandH) {
    const h = Math.min(bandH, sprite.height - sy);
    const seed = hash2D(sy, Math.floor(timeSec * 24));
    const shift = seed > 0.58 ? Math.round((seed - 0.78) * 26 * intensity) : 0;
    const useRed = seed > 0.78 && redGhost;
    ctx.drawImage(useRed ? redGhost : sprite, 0, sy, sprite.width, h, baseX + shift, baseY + sy, sprite.width, h);
  }
}

export function TetherReturnSequence({
  kind,
  classId = 'conduit',
  skinId = null,
  shardsAmount = 0,
  unsecuredCount = 0,
  onComplete,
}: TetherReturnSequenceProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const completedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const reducedMotion = useMemo(() => detectReducedMotion(), []);
  const seeds = useMemo(() => buildSeeds(), []);
  const durationMs = reducedMotion
    ? REDUCED_MOTION_MS
    : kind === 'extract'
      ? EXTRACT_DURATION_MS
      : DESYNC_DURATION_MS;

  const [stamp, setStamp] = useState<{ label: string; sub: string; accent: string; pct: number }>({
    label: kind === 'extract' ? 'HARMONIC LOCK · 100%' : 'DESYNC FRACTURE',
    sub: kind === 'extract' ? 'ANCHOR ENGAGED' : 'NO HARMONIC LOCK',
    accent: kind === 'extract' ? PAL.cyan : PAL.redBright,
    pct: 0,
  });

  const finishNow = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    onCompleteRef.current();
  }, []);

  useEffect(() => {
    const exitClass = resolveExitClassId(classId);
    if (exitClass === 'firewall') {
      loadFirewallSprites();
    } else if (exitClass === 'glitch') {
      loadGlitchSprites();
    } else {
      loadHeroSprites();
    }
  }, [classId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
        e.preventDefault();
        finishNow();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [finishNow]);

  const { gamepadActive } = useGamepadAdvance(finishNow, true, { allowB: true });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const outCtx = canvas.getContext('2d');
    if (!outCtx) {
      finishNow();
      return;
    }

    // Dedicated low-res integer pixel buffer scaled cleanly onto the viewport
    const buf = document.createElement('canvas');
    const bctx = buf.getContext('2d');
    if (!bctx) {
      finishNow();
      return;
    }
    bctx.imageSmoothingEnabled = false;

    const tintCache = new WeakMap<HTMLCanvasElement, TintCacheEntry>();
    const exitClass = resolveExitClassId(classId);

    const resize = () => {
      const vw = Math.max(320, window.innerWidth);
      const vh = Math.max(400, window.innerHeight);
      // Match game's exact integer pixel size (2px on phones, 3px on larger screens)
      const pxScale = vw >= 620 ? 3 : 2;
      const bw = Math.max(160, Math.ceil(vw / pxScale));
      const bh = Math.max(200, Math.ceil(vh / pxScale));
      buf.width = bw;
      buf.height = bh;
      canvas.width = bw;
      canvas.height = bh;
      outCtx.imageSmoothingEnabled = false;
      bctx.imageSmoothingEnabled = false;
    };
    resize();
    window.addEventListener('resize', resize);

    const startMs = performance.now();
    let rafId = 0;
    let playedStartAudio = false;
    let playedSettleAudio = false;
    let lastLabel = '';
    let lastPctStep = -1;

    const renderFrame = (now: number) => {
      const elapsedMs = now - startMs;
      const tSec = elapsedMs / 1000;
      const progress = clamp01(elapsedMs / durationMs);
      const w = buf.width;
      const h = buf.height;
      const cx = Math.round(w * 0.5);
      const floorY = Math.round(h * 0.69);

      const exitPoses = CLASS_EXIT_POSES[exitClass](skinId, tSec, tintCache);
      const idleSprite = exitPoses.idle;
      const recallSprite = exitPoses.recall;
      const cyanGhost = exitPoses.ghostA;
      const magentaGhost = exitPoses.ghostB;
      const redGhost = exitPoses.flash;
      const idleAnchorX = exitPoses.idleAnchorX;
      const recallAnchorX = exitPoses.recallAnchorX;
      const groundOffsetPx = exitPoses.groundOffsetPx;

      bctx.clearRect(0, 0, w, h);

      if (reducedMotion) {
        drawBlindSpotHub(bctx, w, h, floorY, tSec, seeds.dust, kind === 'extract');
        if (kind === 'extract') {
          drawHeroSprite(bctx, idleSprite, cx - 10, floorY, 0, PAL.cyan, idleAnchorX, groundOffsetPx);
          drawSalvagePod(bctx, cx + 22, floorY, { flare: true });
        } else {
          drawHeroSprite(bctx, idleSprite, cx - 10, floorY, 0, PAL.amber, idleAnchorX, groundOffsetPx);
          drawSalvagePod(bctx, cx + 22, floorY, { hollow: true });
        }
      } else if (kind === 'extract') {
        // ------------------------------------------------------------------
        // STATE 1: SUCCESSFUL EXTRACTION — HARMONIC LOCK COMPLETE (0.0-3.0s)
        // ------------------------------------------------------------------
        if (!playedStartAudio) {
          playedStartAudio = true;
          sound.playHarmonicLock();
        }
        if (tSec >= 2.38 && !playedSettleAudio) {
          playedSettleAudio = true;
          sound.playHubSettle(true);
        }

        if (tSec < 1.82) {
          drawSectorBackdrop(bctx, w, h, floorY, tSec, false);

          const anchorFlare =
            tSec < 0.8
              ? easeOutCubic(tSec / 0.4)
              : 1 - clamp01((tSec - 1.4) / 0.4) * 0.4;
          drawFloorAnchor(bctx, cx, floorY, anchorFlare, false, tSec);

          // Beat 1: Concentric cyan & gold pixel rings snap tight around hero + salvage pod
          const snapP = easeOutBack(clamp01(tSec / 0.62));
          const ringLift = tSec > 0.8 ? easeInCubic((tSec - 0.8) / 0.95) * Math.round(h * 0.24) : 0;
          for (let rIdx = 0; rIdx < 3; rIdx++) {
            const targetR = 34 + rIdx * 9;
            const rx = Math.round(lerp(targetR * 2.1, targetR, snapP));
            const ry = Math.max(4, Math.round(rx * 0.22));
            const ryPos = Math.round(floorY - 12 - rIdx * 8 - ringLift * (0.45 + rIdx * 0.2));
            pxEllipseRing(bctx, cx, ryPos, rx, ry, rIdx === 1 ? PAL.brassLight : PAL.cyan, {
              segments: rIdx === 1 ? 4 : 3,
              arcFrac: 0.72,
              phase: tSec * (rIdx % 2 === 0 ? 2.4 : -2.1) + rIdx,
              thickness: rIdx === 0 ? 2 : 1,
            });
          }

          // Beat 2: Lift off together + dissolve upward into pixel cyan/gold light ribbons
          const liftP = tSec < 0.8 ? 0 : easeInCubic((tSec - 0.8) / 0.92);
          const liftY = Math.round(liftP * (h * 0.22));
          const dissolve = tSec < 0.85 ? 0 : clamp01((tSec - 0.85) / 0.82);

          const useRecallPose = tSec >= 0.7;
          const heroSprite = useRecallPose ? recallSprite : idleSprite;
          const heroAnchorX = useRecallPose ? recallAnchorX : idleAnchorX;
          if (exitClass === 'glitch' && useRecallPose && heroSprite) {
            const poseTints = getCachedTints(tintCache, heroSprite);
            const drift = Math.round(2 + Math.sin(tSec * 28));
            bctx.save();
            bctx.globalAlpha = 0.42;
            if (poseTints?.cyan) {
              drawHeroSprite(
                bctx,
                poseTints.cyan,
                cx - 10 - drift,
                floorY - liftY,
                dissolve,
                PAL.cyan,
                heroAnchorX,
                groundOffsetPx
              );
            }
            if (poseTints?.magenta) {
              drawHeroSprite(
                bctx,
                poseTints.magenta,
                cx - 10 + drift,
                floorY - liftY,
                dissolve,
                PAL.magenta,
                heroAnchorX,
                groundOffsetPx
              );
            }
            bctx.restore();
          }
          drawHeroSprite(
            bctx,
            heroSprite,
            cx - 10,
            floorY - liftY,
            dissolve,
            PAL.cyan,
            heroAnchorX,
            groundOffsetPx
          );
          drawSalvagePod(bctx, cx + 22, floorY - liftY, {
            dissolveFrac: dissolve,
            flare: anchorFlare > 0.3,
          });

          // Spiraling runic double-helix pixel energy + rising light ribbons
          if (tSec > 0.7) {
            for (let hIdx = 0; hIdx < 2; hIdx++) {
              const col = hIdx === 0 ? PAL.cyan : PAL.brassLight;
              let px = cx;
              let py = floorY;
              for (let k = 0; k <= 28; k++) {
                const f = k / 28;
                const nx = Math.round(
                  cx + Math.sin(f * Math.PI * 5 + tSec * 9 + hIdx * Math.PI) * (20 * (1 - f * 0.45))
                );
                const ny = Math.round(floorY - f * (h * 0.65));
                if (k > 0) pxLine(bctx, px, py, nx, ny, col, 1);
                px = nx;
                py = ny;
              }
            }

            // Upward streaming cyan/gold pixel ribbons
            for (const rb of seeds.ribbons) {
              const travel = ((tSec * rb.speed * 1.4 + rb.phase) % 1.2) - 0.1;
              const yb = Math.round(floorY - travel * h * 0.9);
              const x = Math.round(cx + rb.xOff * (1 - Math.max(0, travel) * 0.35));
              pxRect(
                bctx,
                x,
                yb - rb.len,
                rb.w,
                rb.len,
                rb.isGold ? PAL.brassLight : PAL.cyan
              );
              pxRect(bctx, x, yb - rb.len, rb.w, 2, PAL.ivory);
            }
          }
        } else if (tSec < 2.3) {
          // Beat 3: Controlled vertical pixel tunnel transit
          pxRect(bctx, 0, 0, w, h, PAL.dead);

          // Central taut braided harmonic pixel beam
          pxRect(bctx, cx - 18, 0, 36, h, '#0B2330');
          pxRect(bctx, cx - 10, 0, 20, h, PAL.cyanDark);
          pxRect(bctx, cx - 4, 0, 8, h, PAL.cyan);
          pxRect(bctx, cx - 1, 0, 2, h, PAL.ivory);
          pxRect(bctx, cx - 11, 0, 1, h, PAL.brass);
          pxRect(bctx, cx + 10, 0, 1, h, PAL.brass);

          // Passing downward vertical streaks & pixel code blocks
          for (let i = 0; i < 20; i++) {
            const x = Math.round(((i + 0.5) / 20) * w + Math.sin(i * 13) * 4);
            const y = Math.round(((tSec * (2.6 + (i % 3) * 0.7) + i * 0.17) % 1.15) * h - 24);
            pxRect(bctx, x, y, 1, 18, i % 3 === 0 ? PAL.brassLight : PAL.cyan);
            if (i % 4 === 0) {
              pxRect(bctx, x + 2, y + 6, 4, 1, PAL.ivoryShade);
              pxRect(bctx, x + 2, y + 9, 2, 1, PAL.cyanDark);
            }
          }
        } else {
          // Beat 4: Reassemble & hydraulic settle inside the Blind-Spot Hub
          drawBlindSpotHub(bctx, w, h, floorY, tSec, seeds.dust, true);
          const arrP = clamp01((tSec - 2.3) / 0.45);
          const settleY = Math.round((1 - easeOutBack(clamp01(arrP * 1.18))) * 22);
          const beamFade = clamp01(1 - (tSec - 2.3) / 0.38);

          if (beamFade > 0.05) {
            const bw = Math.max(2, Math.round(28 * beamFade));
            pxRect(bctx, cx - Math.floor(bw * 0.5), 0, bw, floorY, PAL.cyanDark);
            pxRect(bctx, cx - 1, 0, 2, floorY, PAL.ivory);
          }

          const materialize = clamp01((tSec - 2.3) / 0.25);
          drawHeroSprite(
            bctx,
            idleSprite,
            cx - 10,
            floorY - Math.max(0, settleY),
            1 - materialize,
            PAL.cyan,
            idleAnchorX,
            groundOffsetPx
          );
          drawSalvagePod(bctx, cx + 22, floorY - Math.max(0, settleY), {
            dissolveFrac: 1 - materialize,
            flare: arrP < 0.75,
          });

          // Soft pixel landing ring
          if (arrP > 0.28) {
            const rp = clamp01((arrP - 0.28) / 0.65);
            const rx = Math.round(18 + rp * 34);
            pxEllipseRing(bctx, cx, floorY + 1, rx, Math.max(2, Math.round(rx * 0.14)), PAL.cyanLight, {
              dashed: rp > 0.5,
            });
          }
        }
      } else {
        // ------------------------------------------------------------------
        // STATE 2: FAILED EXTRACTION / DESYNC — EMERGENCY TETHER SNAP (0.0-2.2s)
        // ------------------------------------------------------------------
        if (!playedStartAudio) {
          playedStartAudio = true;
          sound.playTetherSnap();
        }
        if (tSec >= 1.78 && !playedSettleAudio) {
          playedSettleAudio = true;
          sound.playHubSettle(false);
        }

        // Integer pixel screen-shake
        const shakePx =
          tSec < 0.5
            ? Math.round(3 * (1 - tSec / 0.5))
            : tSec >= 1.75 && tSec < 2.0
              ? Math.round(4 * (1 - (tSec - 1.75) / 0.25))
              : tSec >= 1.25 && tSec < 1.75
                ? 2
                : 0;
        const sx = shakePx > 0 ? Math.round(Math.sin(tSec * 97) * shakePx) : 0;
        const sy = shakePx > 0 ? Math.round(Math.cos(tSec * 129) * shakePx * 0.6) : 0;

        bctx.save();
        bctx.translate(sx, sy);

        if (tSec < 1.32) {
          // Beats 1 & 2: Fracture (no harmonic rings), salvage breaks loose, jagged emergency snap
          drawSectorBackdrop(bctx, w, h, floorY, tSec, true);
          drawFloorAnchor(bctx, cx, floorY, Math.max(0, 0.9 - tSec * 0.7), true, tSec);

          // Broken salvage casket drifting away + pixel shards scattering
          const podDrift = tSec < 0.18 ? 0 : Math.round((tSec - 0.18) * 18);
          if (tSec < 0.78) {
            drawSalvagePod(bctx, cx + 22 + podDrift, floorY, { broken: true });
          }
          const dt = Math.max(0, tSec - 0.06);
          for (const d of seeds.debris) {
            const dx = Math.round(cx + 22 + d.vx * dt);
            const dy = Math.round(floorY - 9 + d.vy * dt + 28 * dt * dt);
            if (dy < floorY + 28 && dt < 1.1) {
              pxRect(bctx, dx, dy, d.size, d.size, d.isAmber ? PAL.amber : PAL.redBright);
            }
          }

          // Jagged emergency cable firing onto suit core ONLY at 0.5s
          const yankP = tSec < 0.5 ? 0 : easeInCubic(clamp01((tSec - 0.5) / 0.8));
          const heroX = cx - 10;
          const heroY = Math.round(floorY - yankP * (h * 0.62));

          if (tSec >= 0.45) {
            const cableCol = Math.sin(tSec * 52) > 0 ? PAL.amber : PAL.redBright;
            let px = heroX;
            let py = heroY - 18;
            for (let k = 1; k <= 10; k++) {
              const f = k / 10;
              const nx = Math.round(heroX + Math.sin(tSec * 120 + k * 2.4) * (4 + k * 0.6));
              const ny = Math.round(lerp(heroY - 18, 0, f));
              pxLine(bctx, px, py, nx, ny, cableCol, k % 3 === 0 ? 2 : 1);
              px = nx;
              py = ny;
            }
            const snapP = clamp01((tSec - 0.45) / 0.45);
            pxEllipseRing(
              bctx,
              heroX,
              heroY - 14,
              Math.round(14 + snapP * 32),
              Math.round(10 + snapP * 24),
              PAL.redBright,
              { dashed: true }
            );
          }

          drawGlitchedHero(
            bctx,
            idleSprite,
            cyanGhost,
            magentaGhost,
            redGhost,
            heroX,
            heroY,
            tSec,
            tSec < 0.5 ? 1.1 : 0.75,
            idleAnchorX,
            groundOffsetPx
          );
        } else if (tSec < 1.75) {
          // Beat 3: Harsh corrupted rip tunnel
          pxRect(bctx, 0, 0, w, h, '#140610');

          // Jagged amber/crimson vertical tear
          let px = cx;
          let py = 0;
          for (let k = 1; k <= 12; k++) {
            const nx = Math.round(cx + Math.sin(tSec * 115 + k * 2.2) * 11);
            const ny = Math.round((k / 12) * h);
            pxLine(bctx, px, py, nx, ny, PAL.redBright, 3);
            pxLine(bctx, px + 2, py, nx - 2, ny, PAL.amber, 1);
            px = nx;
            py = ny;
          }

          // Harsh horizontal pixel glitch bars
          for (let s = 0; s < 8; s++) {
            const gy = Math.round(((s * 0.13 + tSec * 3.4) % 1) * h);
            pxRect(
              bctx,
              0,
              gy,
              w,
              s % 2 === 0 ? 2 : 1,
              s % 3 === 0 ? PAL.magenta : s % 2 === 0 ? PAL.redBright : PAL.ivory
            );
          }
        } else {
          // Beat 4: Hard empty-handed drop beneath the dead rafters of the Blind-Spot Hub
          drawBlindSpotHub(bctx, w, h, floorY, tSec, seeds.dust, false);
          const dropP = clamp01((tSec - 1.75) / 0.14);
          const yOff = Math.round((1 - easeInCubic(dropP)) * 46);
          const flicker = tSec < 2.0 && Math.sin(tSec * 85) > 0.55;

          if (flicker) {
            drawGlitchedHero(
              bctx,
              idleSprite,
              cyanGhost,
              magentaGhost,
              redGhost,
              cx - 10,
              floorY - yOff,
              tSec,
              0.7,
              idleAnchorX,
              groundOffsetPx
            );
          } else {
            drawHeroSprite(
              bctx,
              idleSprite,
              cx - 10,
              floorY - yOff,
              0,
              PAL.amber,
              idleAnchorX,
              groundOffsetPx
            );
          }

          // Empty dashed red outline where salvage pod should be
          if (tSec >= 1.82) {
            drawSalvagePod(bctx, cx + 22, floorY, { hollow: true });
          }

          // Pixel impact dust squares kicking left & right
          if (tSec >= 1.86) {
            const dp = clamp01((tSec - 1.86) / 0.34);
            const spread = Math.round(dp * 24);
            const dy = Math.round(floorY - 2 - Math.sin(dp * Math.PI) * 5);
            pxRect(bctx, cx - 14 - spread, dy, 2, 2, PAL.amber);
            pxRect(bctx, cx - 4 + spread, dy, 2, 2, PAL.ivoryShade);
            pxRect(bctx, cx - 18 - Math.round(spread * 0.6), floorY - 1, 2, 1, PAL.brassDark);
            pxRect(bctx, cx - 2 + Math.round(spread * 0.6), floorY - 1, 2, 1, PAL.brassDark);
          }
        }

        bctx.restore();
      }

      // Blit pixel buffer 1:1 with nearest-neighbor scaling
      outCtx.imageSmoothingEnabled = false;
      outCtx.clearRect(0, 0, w, h);
      outCtx.drawImage(buf, 0, 0);

      // Update crisp HTML stamp only when label or ~2% bar step changes
      let label = '';
      let sub = '';
      let accent: string = PAL.cyan;
      if (kind === 'extract') {
        accent = progress > 0.72 ? PAL.brassLight : PAL.cyan;
        if (reducedMotion || progress >= 0.77) {
          label = 'BLIND-SPOT HUB';
          sub = `HAUL INTACT · +${shardsAmount} SHARDS${unsecuredCount > 0 ? ` · ${unsecuredCount} UNLOCKED` : ''}`;
        } else if (progress >= 0.6) {
          label = 'HARMONIC TRANSIT';
          sub = 'TETHER PULL ACTIVE';
        } else if (progress >= 0.27) {
          label = 'DEMATERIALIZING';
          sub = 'SECURING SALVAGE STREAM';
        } else {
          label = 'HARMONIC LOCK · 100%';
          sub = 'ANCHOR ENGAGED';
        }
      } else {
        accent = progress > 0.78 ? PAL.amber : PAL.redBright;
        if (reducedMotion || progress >= 0.78) {
          label = 'BLIND-SPOT HUB';
          sub = 'SUIT INTACT · SALVAGE LOST';
        } else if (progress >= 0.58) {
          label = 'EMERGENCY PULL-BACK';
          sub = 'UNCONTROLLED DESYNC RIP';
        } else if (progress >= 0.22) {
          label = 'TETHER SNAP';
          sub = 'HAUL DISCONNECTED';
        } else {
          label = 'DESYNC FRACTURE';
          sub = 'NO HARMONIC LOCK';
        }
      }
      const pctStep = Math.round(progress * 50);
      if (label !== lastLabel || pctStep !== lastPctStep) {
        lastLabel = label;
        lastPctStep = pctStep;
        setStamp({ label, sub, accent, pct: Math.round(progress * 100) });
      }

      if (elapsedMs >= durationMs) {
        finishNow();
        return;
      }

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [classId, durationMs, finishNow, kind, reducedMotion, seeds, shardsAmount, skinId, unsecuredCount]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      data-gamepad-clickable="true"
      aria-label={
        kind === 'extract'
          ? 'Harmonic lock complete. Returning to the Blind-Spot Hub with your haul.'
          : 'Emergency tether snap. Returned to the Blind-Spot Hub empty-handed.'
      }
      onClick={finishNow}
      className="fixed inset-0 z-50 cursor-pointer overflow-hidden bg-[#05060C]"
    >
      <canvas
        ref={canvasRef}
        style={{ imageRendering: 'pixelated' }}
        className="block h-full w-full"
      />

      {/* Crisp pixel-font header overlay respecting safe areas */}
      <div className="safe-top pointer-events-none absolute top-0 left-0 right-0 flex flex-col items-center px-4 pt-3 text-center">
        <div
          className="ms-header text-[13px] font-bold tracking-wider sm:text-[15px]"
          style={{ color: stamp.accent, textShadow: '0 2px 0 #0B1020' }}
        >
          {stamp.label}
        </div>
        <div className="mt-0.5 font-mono text-[12px] font-semibold tracking-wide text-[#ECE6D4]/80">
          {stamp.sub}
        </div>
      </div>

      {/* Bottom progress hairline + skip hint respecting safe areas */}
      <div className="safe-bottom pointer-events-none absolute bottom-0 left-0 right-0 flex flex-col items-center gap-1.5 px-6 pb-3">
        <div className="h-[3px] w-full max-w-[220px] border border-[#0B1020] bg-[#ECE6D4]/15">
          <div
            className="h-full"
            style={{ width: `${stamp.pct}%`, backgroundColor: stamp.accent }}
          />
        </div>
        <span className="inline-flex items-center gap-1.5 font-mono text-[12px] tracking-wide text-[#ECE6D4]/55">
          {gamepadActive ? (
            <>
              Press <InputGlyph keyboard="SPC" gamepad="A" gamepadConnected size="xs" /> to skip
            </>
          ) : (
            'Click or press Space to skip'
          )}
        </span>
      </div>
    </div>
  );
}
