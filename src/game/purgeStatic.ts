/**
 * Visual-only creeping pixel-art static vignette for AURA's Sector Purge.
 *
 * PURELY COSMETIC: does not damage, slow, block, or reveal anything.
 * Reads existing purge state only — zero gameplay, timer, spawn, balance,
 * movement, hitbox, or sector-map logic.
 *
 * Pre-baking strategy:
 *   - 6 offscreen coarse noise frames baked once on the grid (6 px blocks),
 *     using only #0B1020, #334155, #64748B, #ECE6D4, and rare #9FD8E8 accents.
 *   - Ordered-dither Bayer 8x8 vignette mask + #0B1020 edge darkening baked
 *     once per discrete reach step change (never per-frame RNG).
 *   - Composed vignette canvas updated only when the 6 fps noise frame or
 *     reach step changes, then blitted in a single nearest-neighbor drawImage.
 */

export const PURGE_STATIC_CONFIG = {
  /** Edge reach fraction at Purge Tier 1 (0..0.55; leaves >65% W / >69% H center completely clear). */
  reachT1: 0.42,
  /** Edge reach fraction at Purge Tier 2 (leaves >60% W / >65% H center completely clear). */
  reachT2: 0.48,
  /** Hard-capped edge reach fraction at Purge Tier 3+ (leaves 55% W / 60% H center completely clear). */
  reachT3: 0.55,
  /** Seconds remaining before 0:00 when the warning creep starts. */
  warningSeconds: 30,
  /** Discrete creep steps from 0 -> reachT1 during the warning countdown. */
  creepSteps: 9,
  /** Static block size in art/grid pixels (integer nearest-neighbor blocks). */
  blockSizeArtPx: 6,
  /** Stepped noise animation rate in fps (capped at 6 fps; no fast flicker). */
  stepFps: 6,
  /** Peak opacity of static noise blocks right at the viewport edge. */
  edgeOpacity: 0.7,
  /** Peak opacity of the stepped #0B1020 edge darkening veil right at the viewport edge. */
  edgeDarkening: 0.5,
  /** Maximum simultaneous narrow tear bars allowed inside the edge static zone. */
  maxTearBars: 2,
  /** Minimum gap (seconds) between spawning new tear bars. */
  tearMinGapSec: 1.0,
  /** Duration of each tear bar in milliseconds. */
  tearDurationMs: 100,
  /** Period (seconds) of the slow 1-step active reach breathing. */
  breathePeriodSec: 3.6,
} as const;

export interface PurgeStaticParams {
  purgeActive: boolean;
  purgeTimeLeft: number;
  purgeTier: number; // 0 when inactive, 1, 2, 3+ when active
  worldTime: number;
  viewW: number;
  viewH: number;
  viewArenaY: number;
  dpr: number;
  roomId: number;
}

type PurgePreviewMode = 'off' | 'warning' | 't1' | 't2' | 't3' | 'manual';

// Classic 8x8 Bayer ordered-dither threshold matrix (values 0..63 normalized by /64)
const BAYER_8X8: readonly (readonly number[])[] = [
  [0, 32, 8, 40, 2, 34, 10, 42],
  [48, 16, 56, 24, 50, 18, 58, 26],
  [12, 44, 4, 36, 14, 46, 6, 38],
  [60, 28, 52, 20, 62, 30, 54, 22],
  [3, 35, 11, 43, 1, 33, 9, 41],
  [51, 19, 59, 27, 49, 17, 57, 25],
  [15, 47, 7, 39, 13, 45, 5, 37],
  [63, 31, 55, 23, 61, 29, 53, 21],
];

// Hard clear-center bounds at max reach (reachT3 = 0.55):
//   |nx| <= 0.55 => central 55% of viewport width has zero static
//   |ny| <= 0.60 => central 60% of viewport height has zero static
const MAX_EDGE_DEPTH_X = 0.45; // 1 - 0.55
const MAX_EDGE_DEPTH_Y = 0.40; // 1 - 0.60

const NOISE_FRAME_COUNT = 6;
const RETREAT_STEPS = 4;
const RETREAT_STEP_SEC = 0.065; // 4 quick discrete steps (~0.26s total)

const AURA_MESSAGES = [
  'PLEASE REMAIN IN THE WARM.',
  'ARE YOU STILL BREATHING?',
  'I AM HOLDING IT. I AM HOLDING IT.',
  'WHY DID YOU TAKE OFF THE COAT?',
  'PLEASE WEAR A COAT.',
] as const;

const AURA_MSG_CYCLE_SEC = 7.0;
const AURA_TYPE_END_SEC = 1.8;
const AURA_HOLD_END_SEC = 5.6;
const GLITCH_GLYPHS = '#\\/|?*%_';

// Palette strictly excludes red/rose (#FF3B5C, #f43f5e, #fda4af)
const STATIC_PALETTE = [
  '#0B1020', // near-black
  '#334155', // dark grey
  '#64748B', // light grey
  '#ECE6D4', // near-white
  '#9FD8E8', // ice-blue accent
] as const;

const MINIMAP_BORDER_LIGHT = '#ECE6D4';
const MINIMAP_BORDER_ICE = '#9FD8E8';
const MINIMAP_BORDER_DARK = '#0B1020';

interface TearBar {
  y: number;
  h: number;
  shiftX: number;
  expiresAt: number;
  accentColor: string;
}

const MAX_TEAR_HEIGHT_CSS = 24;

// Lazily baked offscreen caches (small grid resolution: ~214x120 for 1280x720 at 6px blocks)
let cachedGridW = 0;
let cachedGridH = 0;
let noiseFrames: HTMLCanvasElement[] | null = null;
let maskCanvas: HTMLCanvasElement | null = null;
let darkenCanvas: HTMLCanvasElement | null = null;
let composedCanvas: HTMLCanvasElement | null = null;
let composedCtx: CanvasRenderingContext2D | null = null;
let bakedReachKey = -1;
let bakedFrameIdx = -1;

let tearStripCanvas: HTMLCanvasElement | null = null;
let tearStripCtx: CanvasRenderingContext2D | null = null;

// Ephemeral visual-only state
let lastRoomId = -1;
let lastWorldTime = -1;
let lastDisplayReach = 0;
let retreatStartReach = 0;
let retreatStartTime = -1;
let nextTearAt = 0;
let tearBars: TearBar[] = [];
let rngState = 0x51a7c3d1;

// Reduced-motion media query tracking
let reducedMotionInitialized = false;
let prefersReducedMotion = false;

// Dev-only preview override (tree-shaken in production builds)
let devPreviewMode: PurgePreviewMode = 'off';
let devManualStep = 0; // 0 = off, 1..9 = warning steps, 10 = T2, 11 = T3+
let devControlsInitialized = false;

function nextRand(): number {
  let x = rngState | 0;
  x ^= x << 13;
  x ^= x >>> 17;
  x ^= x << 5;
  rngState = x | 0;
  return (x >>> 0) / 4294967296;
}

function initReducedMotion(): void {
  if (reducedMotionInitialized || typeof window === 'undefined') return;
  reducedMotionInitialized = true;
  if (typeof window.matchMedia !== 'function') return;
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  prefersReducedMotion = mq.matches;
  mq.addEventListener('change', (ev) => {
    prefersReducedMotion = ev.matches;
  });
}

function parsePreviewMode(raw: string | null): PurgePreviewMode {
  if (!raw) return 'off';
  const v = raw.trim().toLowerCase();
  if (v === 'warning' || v === 'warn') return 'warning';
  if (v === 'active' || v === 't1' || v === '1') return 't1';
  if (v === 't2' || v === '2') return 't2';
  if (v === 't3' || v === 't3+' || v === '3') return 't3';
  return 'off';
}

function initDevPreview(): void {
  if (!import.meta.env.DEV || devControlsInitialized || typeof window === 'undefined') return;
  devControlsInitialized = true;

  try {
    const params = new URLSearchParams(window.location.search);
    devPreviewMode = parsePreviewMode(params.get('purgePreview'));
  } catch {
    devPreviewMode = 'off';
  }

  const order: PurgePreviewMode[] = ['off', 'warning', 't1', 't2', 't3'];
  const maxManualStep = PURGE_STATIC_CONFIG.creepSteps + 2; // 11 with defaults

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    if (e.key === 'F9') {
      e.preventDefault();
      const idx = order.indexOf(devPreviewMode);
      devPreviewMode = idx >= 0 ? order[(idx + 1) % order.length] : 'off';
      tearBars = [];
      nextTearAt = 0;
      bakedReachKey = -1;
    } else if (e.key === '[' || e.key === ']') {
      e.preventDefault();
      if (devPreviewMode !== 'manual') {
        devManualStep = e.key === ']' ? 1 : 0;
      } else {
        devManualStep = Math.max(
          0,
          Math.min(maxManualStep, devManualStep + (e.key === ']' ? 1 : -1))
        );
      }
      devPreviewMode = devManualStep === 0 ? 'off' : 'manual';
      tearBars = [];
      nextTearAt = 0;
      bakedReachKey = -1;
    }
  });
}

export function isPurgePreviewActive(): boolean {
  if (!import.meta.env.DEV) return false;
  initDevPreview();
  if (devPreviewMode === 'manual') {
    return devManualStep >= PURGE_STATIC_CONFIG.creepSteps;
  }
  return devPreviewMode === 't1' || devPreviewMode === 't2' || devPreviewMode === 't3';
}

function getEdgeDepths(reach: number): { depthX: number; depthY: number } {
  const ratio = Math.max(0, Math.min(1, reach / PURGE_STATIC_CONFIG.reachT3));
  return {
    depthX: MAX_EDGE_DEPTH_X * ratio,
    depthY: MAX_EDGE_DEPTH_Y * ratio,
  };
}

function resolvePurgeState(params: PurgeStaticParams): {
  isActive: boolean;
  isWarning: boolean;
  tier: number;
  targetReach: number;
  previewBadge: string | null;
} {
  let isActive = params.purgeActive;
  let isWarning =
    !isActive &&
    params.purgeTimeLeft > 0 &&
    params.purgeTimeLeft <= PURGE_STATIC_CONFIG.warningSeconds;
  let tier = Math.max(1, params.purgeTier || 1);
  let previewBadge: string | null = null;
  let manualReach: number | null = null;

  if (import.meta.env.DEV && devPreviewMode !== 'off') {
    if (devPreviewMode === 'warning') {
      isActive = false;
      isWarning = true;
      tier = 0;
      const midStep = Math.max(1, Math.ceil(PURGE_STATIC_CONFIG.creepSteps * 0.55));
      manualReach = (midStep / PURGE_STATIC_CONFIG.creepSteps) * PURGE_STATIC_CONFIG.reachT1;
      previewBadge = `DEV: WARNING step ${midStep}/${PURGE_STATIC_CONFIG.creepSteps} (F9 / [ ])`;
    } else if (devPreviewMode === 'manual') {
      if (devManualStep < PURGE_STATIC_CONFIG.creepSteps) {
        isActive = false;
        isWarning = true;
        tier = 0;
        manualReach = (devManualStep / PURGE_STATIC_CONFIG.creepSteps) * PURGE_STATIC_CONFIG.reachT1;
        previewBadge = `DEV: CREEP ${devManualStep}/${PURGE_STATIC_CONFIG.creepSteps} (${manualReach.toFixed(2)}) ([ ])`;
      } else if (devManualStep === PURGE_STATIC_CONFIG.creepSteps) {
        isActive = true;
        isWarning = false;
        tier = 1;
        previewBadge = `DEV: T1 (${PURGE_STATIC_CONFIG.reachT1.toFixed(2)}) ([ ])`;
      } else if (devManualStep === PURGE_STATIC_CONFIG.creepSteps + 1) {
        isActive = true;
        isWarning = false;
        tier = 2;
        previewBadge = `DEV: T2 (${PURGE_STATIC_CONFIG.reachT2.toFixed(2)}) ([ ])`;
      } else {
        isActive = true;
        isWarning = false;
        tier = 3;
        previewBadge = `DEV: T3+ (${PURGE_STATIC_CONFIG.reachT3.toFixed(2)}) ([ ])`;
      }
    } else {
      isActive = true;
      isWarning = false;
      tier = devPreviewMode === 't3' ? 3 : devPreviewMode === 't2' ? 2 : 1;
      previewBadge = `DEV: T${tier}${tier >= 3 ? '+' : ''} (F9 / [ ])`;
    }
  }

  let targetReach = 0;
  if (manualReach !== null) {
    targetReach = manualReach;
  } else if (isWarning) {
    const { warningSeconds, creepSteps, reachT1 } = PURGE_STATIC_CONFIG;
    const elapsed = Math.max(0, warningSeconds - params.purgeTimeLeft);
    const step = Math.min(creepSteps, Math.max(1, Math.floor((elapsed / warningSeconds) * creepSteps) + 1));
    targetReach = (step / creepSteps) * reachT1;
  } else if (isActive) {
    const baseReach =
      tier >= 3
        ? PURGE_STATIC_CONFIG.reachT3
        : tier === 2
        ? PURGE_STATIC_CONFIG.reachT2
        : PURGE_STATIC_CONFIG.reachT1;
    // Slow 1-step breathing in/out when active (never exceeds reachT3, skipped in reduced motion)
    if (!prefersReducedMotion) {
      const oneStep = PURGE_STATIC_CONFIG.reachT1 / PURGE_STATIC_CONFIG.creepSteps;
      const halfPhase =
        Math.floor(
          ((params.worldTime % PURGE_STATIC_CONFIG.breathePeriodSec) /
            PURGE_STATIC_CONFIG.breathePeriodSec) *
            2
        );
      targetReach = halfPhase === 0 ? baseReach : Math.max(0, baseReach - oneStep);
    } else {
      targetReach = baseReach;
    }
  }

  // Clamp strictly within [0, reachT3]
  targetReach = Math.max(0, Math.min(PURGE_STATIC_CONFIG.reachT3, targetReach));

  return { isActive, isWarning, tier, targetReach, previewBadge };
}

function bakeNoiseFrame(gridW: number, gridH: number, seed: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = gridW;
  canvas.height = gridH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.imageSmoothingEnabled = false;
  let local = seed | 0;
  const rand = (): number => {
    local ^= local << 13;
    local ^= local >>> 17;
    local ^= local << 5;
    return (local >>> 0) / 4294967296;
  };

  for (let y = 0; y < gridH; y++) {
    for (let x = 0; x < gridW; x++) {
      const pick = rand();
      let color: string;
      if (pick < 0.30) {
        color = STATIC_PALETTE[0]; // #0B1020 near-black
      } else if (pick < 0.56) {
        color = STATIC_PALETTE[1]; // #334155 dark grey
      } else if (pick < 0.78) {
        color = STATIC_PALETTE[2]; // #64748B light grey
      } else if (pick < 0.92) {
        color = STATIC_PALETTE[3]; // #ECE6D4 near-white
      } else {
        color = STATIC_PALETTE[4]; // #9FD8E8 ice-blue accent
      }
      ctx.fillStyle = color;
      ctx.fillRect(x, y, 1, 1);
    }
  }

  return canvas;
}

function ensureGridCaches(gridW: number, gridH: number): void {
  if (
    cachedGridW === gridW &&
    cachedGridH === gridH &&
    noiseFrames &&
    maskCanvas &&
    darkenCanvas &&
    composedCanvas &&
    composedCtx
  ) {
    return;
  }

  cachedGridW = gridW;
  cachedGridH = gridH;
  bakedReachKey = -1;
  bakedFrameIdx = -1;

  noiseFrames = [];
  for (let i = 0; i < NOISE_FRAME_COUNT; i++) {
    noiseFrames.push(bakeNoiseFrame(gridW, gridH, 0x7c3b5519 ^ ((i + 1) * 0x9e3779b1)));
  }

  maskCanvas = document.createElement('canvas');
  maskCanvas.width = gridW;
  maskCanvas.height = gridH;

  darkenCanvas = document.createElement('canvas');
  darkenCanvas.width = gridW;
  darkenCanvas.height = gridH;

  composedCanvas = document.createElement('canvas');
  composedCanvas.width = gridW;
  composedCanvas.height = gridH;
  composedCtx = composedCanvas.getContext('2d');
  if (composedCtx) {
    composedCtx.imageSmoothingEnabled = false;
  }
}

/**
 * Bakes the 8x8 Bayer ordered-dither alpha mask and #0B1020 edge-darkening veil
 * once per discrete reach step change (never per frame).
 */
function bakeBayerMasksForReach(reach: number, gridW: number, gridH: number): void {
  if (!maskCanvas || !darkenCanvas) return;
  const mCtx = maskCanvas.getContext('2d');
  const dCtx = darkenCanvas.getContext('2d');
  if (!mCtx || !dCtx) return;

  mCtx.clearRect(0, 0, gridW, gridH);
  dCtx.clearRect(0, 0, gridW, gridH);
  if (reach <= 0.001) return;

  const { depthX, depthY } = getEdgeDepths(reach);
  const halfW = gridW * 0.5;
  const halfH = gridH * 0.5;
  const innerX = 1 - depthX;
  const innerY = 1 - depthY;

  for (let y = 0; y < gridH; y++) {
    const ny = Math.abs((y + 0.5 - halfH) / halfH);
    const ty = depthY > 0 ? Math.max(0, (ny - innerY) / depthY) : 0;
    const bayerRow = BAYER_8X8[y & 7];

    for (let x = 0; x < gridW; x++) {
      const nx = Math.abs((x + 0.5 - halfW) / halfW);
      const tx = depthX > 0 ? Math.max(0, (nx - innerX) / depthX) : 0;
      if (tx <= 0 && ty <= 0) continue; // Guaranteed clear center region

      // Rectangular vignette with gentle corner tuck (stays 0 strictly inside clear center)
      const edgeT = Math.min(1, Math.max(tx, ty) + 0.22 * Math.min(tx, ty));
      const threshold = bayerRow[x & 7] / 64;

      // Stepped #0B1020 base darkening toward the very edge (capped at edgeDarkening)
      if (edgeT > threshold * 0.92 + 0.08) {
        const darkAlpha =
          edgeT > 0.72
            ? PURGE_STATIC_CONFIG.edgeDarkening
            : edgeT > 0.42
            ? PURGE_STATIC_CONFIG.edgeDarkening * 0.7
            : PURGE_STATIC_CONFIG.edgeDarkening * 0.4;
        dCtx.fillStyle = `rgba(11, 16, 32, ${darkAlpha.toFixed(3)})`;
        dCtx.fillRect(x, y, 1, 1);
      }

      // Stepped Bayer-dithered static noise mask (peak edgeOpacity right at the screen edge)
      if (edgeT > threshold) {
        const blockAlpha =
          edgeT > 0.75
            ? PURGE_STATIC_CONFIG.edgeOpacity
            : edgeT > 0.45
            ? PURGE_STATIC_CONFIG.edgeOpacity * 0.78
            : PURGE_STATIC_CONFIG.edgeOpacity * 0.55;
        mCtx.fillStyle = `rgba(255, 255, 255, ${blockAlpha.toFixed(3)})`;
        mCtx.fillRect(x, y, 1, 1);
      }
    }
  }
}

function ensureTearStripCanvas(backingWidth: number, dpr: number): CanvasRenderingContext2D | null {
  const targetH = Math.ceil(MAX_TEAR_HEIGHT_CSS * dpr) + 4;
  if (!tearStripCanvas) {
    tearStripCanvas = document.createElement('canvas');
    tearStripCtx = tearStripCanvas.getContext('2d');
  }
  if (tearStripCanvas.width !== backingWidth || tearStripCanvas.height < targetH) {
    tearStripCanvas.width = Math.max(1, backingWidth);
    tearStripCanvas.height = targetH;
    tearStripCtx = tearStripCanvas.getContext('2d');
  }
  if (tearStripCtx) {
    tearStripCtx.imageSmoothingEnabled = false;
  }
  return tearStripCtx;
}

function updateAndDrawEdgeTearBars(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  viewH: number,
  dpr: number,
  worldTime: number,
  reach: number
): void {
  tearBars = tearBars.filter((b) => b.expiresAt > worldTime);

  const { depthY } = getEdgeDepths(reach);
  const edgeBandPx = Math.floor((depthY * viewH) / 2);
  if (edgeBandPx < 16) return;

  if (tearBars.length < PURGE_STATIC_CONFIG.maxTearBars && worldTime >= nextTearAt) {
    const h = 8 + Math.floor(nextRand() * 9) * 2; // 8–24 CSS px narrow strips
    const maxOffset = Math.max(0, edgeBandPx - h);
    const onTop = nextRand() < 0.5;
    const y = onTop
      ? Math.floor(nextRand() * (maxOffset + 1))
      : Math.max(0, viewH - h - Math.floor(nextRand() * (maxOffset + 1)));
    const shiftMag = 4 + Math.floor(nextRand() * 8) * 2; // 4–18 CSS px
    const shiftSign = nextRand() < 0.5 ? -1 : 1;
    const durationSec = PURGE_STATIC_CONFIG.tearDurationMs / 1000;
    const accentColor = nextRand() < 0.55 ? '#9FD8E8' : '#ECE6D4';

    tearBars.push({
      y,
      h,
      shiftX: shiftMag * shiftSign,
      expiresAt: worldTime + durationSec,
      accentColor,
    });

    // At least tearMinGapSec between new tear bars (up to +0.85s organic spacing)
    nextTearAt = worldTime + PURGE_STATIC_CONFIG.tearMinGapSec + nextRand() * 0.85;
  }

  if (tearBars.length === 0) return;

  const canvas = ctx.canvas;
  const stripCtx = ensureTearStripCanvas(canvas.width, dpr);
  const effectiveDpr = canvas.width / Math.max(1, viewW);

  ctx.save();
  ctx.imageSmoothingEnabled = false;

  for (const bar of tearBars) {
    const srcY = Math.max(0, Math.round(bar.y * effectiveDpr));
    const srcH = Math.max(1, Math.min(canvas.height - srcY, Math.round(bar.h * effectiveDpr)));
    const drawH = srcH / effectiveDpr;
    const drawY = srcY / effectiveDpr;

    if (stripCtx && tearStripCanvas) {
      stripCtx.clearRect(0, 0, tearStripCanvas.width, srcH);
      stripCtx.drawImage(canvas, 0, srcY, canvas.width, srcH, 0, 0, canvas.width, srcH);
      ctx.drawImage(
        tearStripCanvas,
        0,
        0,
        canvas.width,
        srcH,
        bar.shiftX,
        drawY,
        viewW,
        drawH
      );
    }

    ctx.fillStyle = '#0B1020';
    ctx.globalAlpha = 0.65;
    if (bar.shiftX > 0) {
      ctx.fillRect(0, drawY, bar.shiftX, drawH);
    } else {
      ctx.fillRect(viewW + bar.shiftX, drawY, -bar.shiftX, drawH);
    }

    ctx.globalAlpha = 0.35;
    ctx.fillStyle = bar.accentColor;
    ctx.fillRect(0, drawY, viewW, 1);
  }

  ctx.restore();
}

function hashChar(idx: number, step: number): number {
  let n = (idx + 1) * 374761393 + (step + 1) * 668265263;
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function buildAuraBroadcastText(worldTime: number, reducedMotion: boolean): {
  text: string;
  jitterX: number;
  ghostShift: number;
} {
  const msgIdx = Math.floor(worldTime / AURA_MSG_CYCLE_SEC) % AURA_MESSAGES.length;
  const full = AURA_MESSAGES[msgIdx];
  const localT = worldTime % AURA_MSG_CYCLE_SEC;

  if (reducedMotion) {
    return { text: full, jitterX: 0, ghostShift: 1 };
  }

  const glitchStep = Math.floor(worldTime * PURGE_STATIC_CONFIG.stepFps);

  if (localT < AURA_TYPE_END_SEC) {
    const progress = localT / AURA_TYPE_END_SEC;
    const stepProgress = Math.floor(progress * 16) / 16;
    const visibleLen = Math.max(1, Math.min(full.length, Math.ceil(stepProgress * full.length)));
    let out = full.slice(0, visibleLen);
    if (visibleLen < full.length && full[visibleLen - 1] !== ' ') {
      const gIdx = Math.floor(hashChar(visibleLen, glitchStep) * GLITCH_GLYPHS.length);
      out = out.slice(0, -1) + GLITCH_GLYPHS[gIdx];
    }
    const jitter = hashChar(msgIdx, glitchStep) > 0.72 ? -1 : 0;
    return { text: out, jitterX: jitter, ghostShift: 2 };
  }

  if (localT < AURA_HOLD_END_SEC) {
    const jitter = hashChar(99, glitchStep) > 0.85 ? 1 : hashChar(101, glitchStep) > 0.9 ? -1 : 0;
    return { text: full, jitterX: jitter, ghostShift: 1 };
  }

  const corruptRatio = (localT - AURA_HOLD_END_SEC) / (AURA_MSG_CYCLE_SEC - AURA_HOLD_END_SEC);
  const steppedCorrupt = Math.floor(corruptRatio * 10) / 10;
  let corrupted = '';
  for (let i = 0; i < full.length; i++) {
    const ch = full[i];
    if (ch === ' ') {
      corrupted += ' ';
      continue;
    }
    const r = hashChar(i, glitchStep);
    if (r < steppedCorrupt * 0.92) {
      if (r < steppedCorrupt * 0.25) {
        corrupted += ' ';
      } else {
        const gIdx = Math.floor(hashChar(i + 31, glitchStep) * GLITCH_GLYPHS.length);
        corrupted += GLITCH_GLYPHS[gIdx];
      }
    } else {
      corrupted += ch;
    }
  }
  const jitter = hashChar(7, glitchStep) > 0.5 ? 1 : -1;
  return { text: corrupted, jitterX: jitter, ghostShift: 2 };
}

function drawAuraTransmission(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  viewArenaY: number,
  worldTime: number,
  reducedMotion: boolean,
  previewBadge: string | null
): void {
  const centerX = Math.round(viewW / 2);
  const plateTop = Math.round(Math.max(46, viewArenaY + 10));
  const instructionText = 'PURGE ACTIVE — EXTRACT NOW';

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.font = 'bold 12px "Silkscreen", "DotGothic16", monospace';
  const instW = Math.ceil(ctx.measureText(instructionText).width);
  const plateW = Math.min(viewW - 24, instW + 30);
  const plateH = 24;
  const plateX = Math.round(centerX - plateW / 2);

  ctx.fillStyle = '#050811';
  ctx.fillRect(plateX + 2, plateTop + 2, plateW, plateH);

  ctx.fillStyle = 'rgba(11, 16, 32, 0.92)';
  ctx.fillRect(plateX, plateTop, plateW, plateH);

  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 1;
  ctx.strokeRect(plateX + 0.5, plateTop + 0.5, plateW - 1, plateH - 1);

  ctx.fillStyle = '#F59E0B';
  ctx.fillRect(plateX + 5, plateTop + Math.floor(plateH / 2) - 2, 4, 4);
  ctx.fillRect(plateX + plateW - 9, plateTop + Math.floor(plateH / 2) - 2, 4, 4);

  ctx.fillStyle = '#ECE6D4';
  ctx.fillText(instructionText, centerX, plateTop + plateH / 2 + 0.5);

  const bcast = buildAuraBroadcastText(worldTime, reducedMotion);
  ctx.font = 'bold 11px "DotGothic16", "Silkscreen", monospace';
  const bcastMaxW = Math.ceil(ctx.measureText(bcast.text).width);
  const bcastBoxW = Math.min(viewW - 24, Math.max(120, bcastMaxW + 18));
  const bcastBoxH = 19;
  const bcastX = Math.round(centerX - bcastBoxW / 2);
  const bcastY = plateTop + plateH + 4;

  ctx.fillStyle = 'rgba(11, 16, 32, 0.78)';
  ctx.fillRect(bcastX, bcastY, bcastBoxW, bcastBoxH);
  ctx.strokeStyle = 'rgba(159, 216, 232, 0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(bcastX + 0.5, bcastY + 0.5, bcastBoxW - 1, bcastBoxH - 1);

  const tx = centerX + bcast.jitterX;
  const ty = bcastY + bcastBoxH / 2 + 0.5;

  ctx.globalAlpha = 0.62;
  ctx.fillStyle = '#9FD8E8';
  ctx.fillText(bcast.text, tx - bcast.ghostShift, ty);

  ctx.globalAlpha = 0.52;
  ctx.fillStyle = '#A78BFA';
  ctx.fillText(bcast.text, tx + bcast.ghostShift, ty + (bcast.ghostShift > 1 ? 1 : 0));

  ctx.globalAlpha = 1;
  ctx.fillStyle = '#ECE6D4';
  ctx.fillText(bcast.text, tx, ty);

  if (import.meta.env.DEV && previewBadge) {
    ctx.font = 'bold 10px monospace';
    ctx.fillStyle = 'rgba(11, 16, 32, 0.85)';
    const bw = Math.ceil(ctx.measureText(previewBadge).width) + 12;
    ctx.fillRect(centerX - Math.round(bw / 2), bcastY + bcastBoxH + 3, bw, 15);
    ctx.fillStyle = '#F59E0B';
    ctx.fillText(previewBadge, centerX, bcastY + bcastBoxH + 10.5);
  }

  ctx.restore();
}

function drawDevBadge(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  viewArenaY: number,
  badge: string
): void {
  ctx.save();
  ctx.font = 'bold 10px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const cx = Math.round(viewW / 2);
  const cy = Math.round(Math.max(46, viewArenaY + 12));
  const bw = Math.ceil(ctx.measureText(badge).width) + 12;
  ctx.fillStyle = 'rgba(11, 16, 32, 0.85)';
  ctx.fillRect(cx - Math.round(bw / 2), cy - 8, bw, 16);
  ctx.fillStyle = '#F59E0B';
  ctx.fillText(badge, cx, cy);
  ctx.restore();
}

/**
 * UNDERLAY PASS: Drawn across the full canvas viewport AFTER floor, walls,
 * doors, props, and obstacles, and BEFORE enemies, bosses, the player,
 * projectiles, and ability effects.
 */
export function renderPurgeStaticVignette(
  ctx: CanvasRenderingContext2D,
  params: PurgeStaticParams
): void {
  initReducedMotion();
  if (import.meta.env.DEV) {
    initDevPreview();
  }

  const { viewW, viewH, worldTime, dpr, roomId } = params;
  const resolved = resolvePurgeState(params);

  // Detect room change or clock rewind -> kick off quick 4-step retreat instead of lingering
  if (roomId !== lastRoomId || worldTime < lastWorldTime) {
    tearBars = [];
    nextTearAt = 0;
    if (lastDisplayReach > 0 && resolved.targetReach <= 0) {
      retreatStartReach = lastDisplayReach;
      retreatStartTime = worldTime;
    } else if (roomId !== lastRoomId && resolved.targetReach <= 0) {
      retreatStartReach = 0;
      retreatStartTime = -1;
      lastDisplayReach = 0;
    }
  }
  lastRoomId = roomId;
  lastWorldTime = worldTime;

  let displayReach = resolved.targetReach;
  let isRetreating = false;

  if (resolved.targetReach > 0) {
    retreatStartReach = 0;
    retreatStartTime = -1;
  } else if (lastDisplayReach > 0 && retreatStartTime < 0) {
    // Purge just ended -> retreat in 4 quick discrete steps
    retreatStartReach = lastDisplayReach;
    retreatStartTime = worldTime;
  }

  if (retreatStartTime >= 0) {
    const elapsed = worldTime - retreatStartTime;
    const step = Math.floor(elapsed / RETREAT_STEP_SEC);
    if (step >= RETREAT_STEPS) {
      displayReach = 0;
      retreatStartReach = 0;
      retreatStartTime = -1;
      tearBars = [];
    } else {
      isRetreating = true;
      displayReach = retreatStartReach * ((RETREAT_STEPS - step) / RETREAT_STEPS);
    }
  }

  lastDisplayReach = displayReach;
  if (displayReach <= 0.001) return;

  const blockPx = Math.max(2, PURGE_STATIC_CONFIG.blockSizeArtPx);
  const gridW = Math.max(8, Math.ceil(viewW / blockPx));
  const gridH = Math.max(8, Math.ceil(viewH / blockPx));
  ensureGridCaches(gridW, gridH);
  if (!noiseFrames || !maskCanvas || !darkenCanvas || !composedCanvas || !composedCtx) return;

  const reachKey = Math.round(displayReach * 1000);
  if (reachKey !== bakedReachKey) {
    bakedReachKey = reachKey;
    bakeBayerMasksForReach(displayReach, gridW, gridH);
    bakedFrameIdx = -1;
  }

  const frameIdx = prefersReducedMotion
    ? 0
    : Math.floor(worldTime * PURGE_STATIC_CONFIG.stepFps) % NOISE_FRAME_COUNT;

  if (frameIdx !== bakedFrameIdx) {
    bakedFrameIdx = frameIdx;
    composedCtx.clearRect(0, 0, gridW, gridH);
    composedCtx.globalCompositeOperation = 'source-over';
    composedCtx.drawImage(noiseFrames[frameIdx], 0, 0);
    composedCtx.globalCompositeOperation = 'destination-in';
    composedCtx.drawImage(maskCanvas, 0, 0);
    composedCtx.globalCompositeOperation = 'source-over';
  }

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  // Base edge darkening veil (#0B1020 Bayer-dithered)
  ctx.drawImage(darkenCanvas, 0, 0, gridW * blockPx, gridH * blockPx);
  // Bayer-masked coarse static noise blocks
  ctx.drawImage(composedCanvas, 0, 0, gridW * blockPx, gridH * blockPx);
  ctx.restore();

  // Edge-only narrow tear bars (disabled in reduced motion and during retreat)
  if (!prefersReducedMotion && !isRetreating) {
    updateAndDrawEdgeTearBars(ctx, viewW, viewH, dpr, worldTime, displayReach);
  }
}

/**
 * OVERLAY PASS: Draws the always-legible AURA instruction plate and looping
 * broadcast line above entities (and dev-only preview badge when applicable).
 */
export function renderPurgeStaticOverlay(
  ctx: CanvasRenderingContext2D,
  params: PurgeStaticParams
): void {
  initReducedMotion();
  if (import.meta.env.DEV) {
    initDevPreview();
  }

  const resolved = resolvePurgeState(params);
  if (resolved.isActive) {
    drawAuraTransmission(
      ctx,
      params.viewW,
      params.viewArenaY,
      params.worldTime,
      prefersReducedMotion,
      resolved.previewBadge
    );
  } else if (import.meta.env.DEV && resolved.previewBadge) {
    drawDevBadge(ctx, params.viewW, params.viewArenaY, resolved.previewBadge);
  }
}

/**
 * Stepped pixel "static" border for the sector minimap when Purge is active.
 * Alternates #ECE6D4 / #9FD8E8 pixels (with rare dark gap ticks), shifting at 5 steps/sec.
 */
export function renderPurgeMinimapBorder(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  worldTime: number
): void {
  initReducedMotion();
  const step = prefersReducedMotion ? 0 : Math.floor(worldTime * 5);
  const seg = 2;
  const ix = Math.round(x);
  const iy = Math.round(y);
  const iw = Math.round(w);
  const ih = Math.round(h);

  const pickColor = (idx: number): string => {
    const k = (idx + step) & 7;
    if (k === 5) return MINIMAP_BORDER_DARK;
    return ((idx + step) & 1) === 0 ? MINIMAP_BORDER_LIGHT : MINIMAP_BORDER_ICE;
  };

  ctx.save();
  ctx.imageSmoothingEnabled = false;

  let cursor = 0;
  for (let px = 0; px < iw; px += seg) {
    ctx.fillStyle = pickColor(cursor++);
    ctx.fillRect(ix + px, iy, Math.min(seg, iw - px), seg);
  }
  for (let py = seg; py < ih; py += seg) {
    ctx.fillStyle = pickColor(cursor++);
    ctx.fillRect(ix + iw - seg, iy + py, seg, Math.min(seg, ih - py));
  }
  for (let px = iw - seg * 2; px >= 0; px -= seg) {
    ctx.fillStyle = pickColor(cursor++);
    ctx.fillRect(ix + px, iy + ih - seg, Math.min(seg, iw - px), seg);
  }
  for (let py = ih - seg * 2; py >= seg; py -= seg) {
    ctx.fillStyle = pickColor(cursor++);
    ctx.fillRect(ix, iy + py, seg, Math.min(seg, ih - py));
  }

  ctx.restore();
}
