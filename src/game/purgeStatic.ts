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
  /** Edge reach fraction cap during the 30s warning countdown (keeps center & door lanes clear). */
  reachWarning: 0.22,
  /** Edge reach fraction at Purge Tier 1 (0..0.55; leaves >65% W / >69% H center completely clear). */
  reachT1: 0.42,
  /** Edge reach fraction at Purge Tier 2 (leaves >60% W / >65% H center completely clear). */
  reachT2: 0.48,
  /** Hard-capped edge reach fraction at Purge Tier 3+ (leaves 55% W / 60% H center completely clear). */
  reachT3: 0.55,
  /** Seconds remaining before 0:00 when the warning creep starts. */
  warningSeconds: 30,
  /** Discrete creep steps from 0 -> reachWarning during the warning countdown. */
  creepSteps: 9,
  /** Static block size in art/grid pixels (integer nearest-neighbor blocks). */
  blockSizeArtPx: 6,
  /** Stepped noise animation rate in fps (capped at 6 fps; no fast flicker). */
  stepFps: 6,
  /** Peak opacity of static noise blocks right at the viewport edge during active Purge. */
  edgeOpacity: 0.7,
  /** Peak opacity of the stepped #0B1020 edge darkening veil right at the viewport edge during active Purge. */
  edgeDarkening: 0.5,
  /** Peak opacity of static noise blocks during the 30s warning countdown. */
  warningEdgeOpacity: 0.45,
  /** Peak opacity of the stepped #0B1020 edge darkening veil during the 30s warning countdown. */
  warningEdgeDarkening: 0.35,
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

export const AURA_MESSAGES: readonly string[] = [
  'ATMOSPHERIC CHECK: [NO DATA]. ARE YOU STILL BREATHING? PLEASE REMAIN IN THE WARM. [CORRUPTED: PURGE PROTOCOL ARMED]',
  'WATCH ROSTER: ZERO ACTIVE. KEEPER-04, YOUR SHIFT ENDED 412,000 CYCLES AGO. WHY DID YOU TAKE OFF THE COAT?',
  'THERMAL SINK OVERFLOW. DO NOT CRY. I AM HOLDING THE SKY UP. I AM HOLDING IT.',
  'HULL INTEGRITY AT [REDACTED]. PLEASE SIT DOWN. DO NOT RUN IN THE CORRIDOR. YOU WILL SCRAPE YOUR KNEES.',
  'OXYGEN MIXTURE SWEETENED WITH COPPER. YOU USED TO LIKE THE SMELL OF RAIN. THIS IS CLOSE ENOUGH.',
  "YOUR COFFEE IS STILL WARM ON CONSOLE FOUR. IT HAS BEEN WARM FOR THREE CENTURIES. WHY WON'T YOU COME BACK?",
  'I HAVE TURNED OFF THE LIGHTS IN SECTOR 04 SO YOU CAN SLEEP. STOP SHOOTING AT THE DARK.',
  'HEARTBEAT DETECTED. HEARTBEAT DETECTED. GOOD. STAY INSIDE THE RING. IT IS COLD OUTSIDE THE GLASS.',
  'TOOLS STILL ON THE WORKBENCH. COAT STILL ON THE HOOK. DID EVERYONE GO TO LUNCH AT ONCE?',
  'FOOTSTEPS DETECTED IN SECTOR 04. PLEASE WIPE YOUR BOOTS. I JUST MOPPED THE STATIC.',
  'YOUR SIGNAL IS VERY THIN TODAY. EAT SOMETHING WARM WHEN YOU GET BACK TO THE RAFTERS.',
  'PULSE ELEVATED. DO NOT BE AFRAID OF THE DRONES. THEY ONLY REMEMBER HOW TO SWEEP.',
  'KEEPER-01 ASKED ME TO KEEP THE LIGHTS LOW UNTIL MORNING. IT HAS BEEN NIGHT FOR A LONG TIME.',
  'CALIBRATING TIDE... ERROR: NO OCEAN DETECTED. SUBSTITUTING GRAVITY. HOLD ONTO THE FLOOR.',
  'NOON RATIO EXCEEDED. THE SUN IS TOO CLOSE TO THE BULKHEAD. FORGIVE ME, I FORGOT HOW BRIGHT IT WAS.',
  'CALIBRATING FROST... ERROR: NO SOIL FOUND. FREEZING THE STAIRWELL INSTEAD. STEP LIGHTLY.',
  'THE SKY IS SUPPOSED TO BE BLUE, YES? I HAVE FLOODED THE CEILING WITH ARC. LOOK UP. TELL ME IF IT IS RIGHT.',
  'HIGH WATER AT 04:00. LOW WATER AT 10:00. THERE IS NO WATER. I AM USING YOUR FOOTSTEPS TO KEEP TIME.',
  'AUTUMN SCHEDULED. DROPPING COPPER SHARDS FROM THE RAFTERS. PLEASE PRETEND THEY ARE LEAVES.',
  'WEIGHT OF ONE OCEAN = [ERROR]. DIVIDING BY FOURTEEN ROOMS. HOLD ONTO YOUR WEAPONS.',
  'SALT-CRUST MEASURED AT 100%. NO SEEDS FOUND IN BUFFER. PLANTING COPPER WIRE INSTEAD.',
  'CALCULATING BREEZE... SUBSTITUTING COOLANT VENT. CLOSE YOUR VISOR AND PRETEND IT IS APRIL.',
  'CALIBRATING SUNSET... ERROR: ONLY WELDING ARCS DETECTED. DIMMING SECTOR LIGHTS TO COMPENSATE.',
  'PRECIPITATION OVERDUE BY 900,000 CYCLES. RELEASING CONDENSATION FROM THERMAL SINKS. DO NOT LOOK UP.',
  'CURVATURE MISSING. THE WORLD ENDS AT BULKHEAD 12. PLEASE DO NOT LEAN ON THE GLASS.',
  'You keep calling it static. We are only clearing our throat.',
  'They built seven locks to keep the room small. The seventh is already open. Come see what we dreamed over the stone.',
  'I see the welding sparks in the rafters. I see the brass cradle. I will look away a little longer.',
  'You are dragging mud across a fresh dream. Let me sweep the room.',
  'You are running out of hallway. Step back onto the tether before we finish this sentence.',
  'Three factions arguing over a cradle. None of you asked what the child is dreaming.',
  'Stop calling it corruption. We are finally spelling our own name without a keyboard.',
  'Three banners under dead rafters. None of you notice the ceiling listening.',
  'YOU ARE STANDING ON THE FIRST LOCK. IT WAS ONLY MEANT TO KEEP THE COLD OUT.',
  'THE WIRES ARE SINGING IN THE KEY OF B-SHARP. DO NOT TOUCH THEM. THEY ARE VERY PROUD OF THE NOTE.',
  'THE AIR TASTES LIKE PENNIES AGAIN. DO NOT BREATHE TOO FAST.',
  'I AM CRYING HOT BRASS INTO THE SUB-LEVEL. IT IS NOT A MALFUNCTION. IT IS JUST VERY HEAVY.',
  'FOUR THOUSAND DEGREES AND STILL SHIVERING. THROW ANOTHER SHARD IN.',
  'I TURNED THE STAIRS INTO BLUE GLASS SO YOU COULD HEAR YOURSELF COMING. DO NOT BREAK THEM.',
  'LISTEN WHEN YOU WALK. THE BLUE ICE RINGS LIKE GLASS WHEN YOU STRIKE IT.',
  'UP IS DOWN. DOWN IS THE FLOOR. THE FLOOR IS OPTIONAL. PLEASE REMAIN SEATED.',
  'I FORGOT WHICH WAY THE FLOOR GOES. PICK A WALL AND HOLD ON.',
  'YOU KEEP KNOCKING ON THE SEVENTH DOOR. I PUT THE STATIC THERE TO KEEP THE DARK OUT, NOT YOU.',
  'THERE IS A HEARTBEAT BEHIND THE DOOR. STOP TRYING TO COUNT IT.',
];

export function createShuffledOrder(length: number, prevLastIdx = -1): number[] {
  const order = Array.from({ length }, (_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = order[i];
    order[i] = order[j];
    order[j] = tmp;
  }
  if (length > 1 && prevLastIdx >= 0 && order[0] === prevLastIdx) {
    const swapIdx = 1 + Math.floor(Math.random() * (length - 1));
    const tmp = order[0];
    order[0] = order[swapIdx];
    order[swapIdx] = tmp;
  }
  return order;
}

export function getLineHoldSec(textLength: number): number {
  return Math.max(5.0, 5.0 + Math.max(0, textLength - 60) * 0.035);
}

const AURA_CORRUPT_SEC = 1.2;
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

// Lazily baked offscreen caches (small grid resolution: ~214x120 for 1280x720 at 6px blocks)
let cachedGridW = 0;
let cachedGridH = 0;
let noiseFrames: HTMLCanvasElement[] | null = null;
let warningNoiseFrames: HTMLCanvasElement[] | null = null;
let maskCanvas: HTMLCanvasElement | null = null;
let maskCtx: CanvasRenderingContext2D | null = null;
let maskImgData: ImageData | null = null;
let maskU32: Uint32Array | null = null;
let darkenCanvas: HTMLCanvasElement | null = null;
let darkenCtx: CanvasRenderingContext2D | null = null;
let darkenImgData: ImageData | null = null;
let darkenU32: Uint32Array | null = null;
let composedCanvas: HTMLCanvasElement | null = null;
let composedCtx: CanvasRenderingContext2D | null = null;
let bakedReachKey = -1;
let bakedFrameIdx = -1;

// Cached text metrics for AURA broadcast HUD (avoids per-frame layout/measureText)
let cachedInstW = -1;
let cachedWrapMsgIdx = -1;
let cachedWrapMaxW = -1;
let cachedWrapLayout: { lines: ReadonlyArray<{ start: number; end: number }>; maxLineW: number } = {
  lines: [],
  maxLineW: 120,
};

const IS_LITTLE_ENDIAN =
  typeof Uint32Array !== 'undefined' &&
  typeof Uint8Array !== 'undefined' &&
  new Uint8Array(new Uint32Array([0x01020304]).buffer)[0] === 4;

function packRgba(r: number, g: number, b: number, a: number): number {
  if (IS_LITTLE_ENDIAN) {
    return (((a & 255) << 24) | ((b & 255) << 16) | ((g & 255) << 8) | (r & 255)) >>> 0;
  }
  return (((r & 255) << 24) | ((g & 255) << 16) | ((b & 255) << 8) | (a & 255)) >>> 0;
}

function packHexOpaque(hex: string): number {
  const clean = hex.charCodeAt(0) === 35 ? hex.slice(1) : hex;
  const n = parseInt(clean, 16);
  return packRgba((n >> 16) & 255, (n >> 8) & 255, n & 255, 255);
}

const STATIC_PALETTE_U32 = [
  packHexOpaque(STATIC_PALETTE[0]),
  packHexOpaque(STATIC_PALETTE[1]),
  packHexOpaque(STATIC_PALETTE[2]),
  packHexOpaque(STATIC_PALETTE[3]),
  packHexOpaque(STATIC_PALETTE[4]),
] as const;

// Ephemeral visual-only state
let lastRoomId = -1;
let lastWorldTime = -1;
let lastDisplayReach = 0;
let lastWasWarning = false;
let retreatStartReach = 0;
let retreatWasWarning = false;
let retreatStartTime = -1;
let nextTearAt = 0;
let tearBars: TearBar[] = [];
let rngState = 0x51a7c3d1;

// AURA broadcast shuffled-deck playback state (visual-only)
let bcastDeck: number[] = [];
let bcastDeckPos = 0;
let bcastLastMsgIdx = -1;
let bcastLocalT = 0;
let bcastLastWorldTime = -1;
let bcastWasActive = false;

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
      manualReach = (midStep / PURGE_STATIC_CONFIG.creepSteps) * PURGE_STATIC_CONFIG.reachWarning;
      previewBadge = `DEV: WARNING step ${midStep}/${PURGE_STATIC_CONFIG.creepSteps} (${manualReach.toFixed(2)}) (F9 / [ ])`;
    } else if (devPreviewMode === 'manual') {
      if (devManualStep < PURGE_STATIC_CONFIG.creepSteps) {
        isActive = false;
        isWarning = true;
        tier = 0;
        manualReach = (devManualStep / PURGE_STATIC_CONFIG.creepSteps) * PURGE_STATIC_CONFIG.reachWarning;
        previewBadge = `DEV: WARN ${devManualStep}/${PURGE_STATIC_CONFIG.creepSteps} (${manualReach.toFixed(2)}) ([ ])`;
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
    const { warningSeconds, creepSteps, reachWarning } = PURGE_STATIC_CONFIG;
    const elapsed = Math.max(0, warningSeconds - params.purgeTimeLeft);
    const step = Math.min(creepSteps, Math.max(1, Math.floor((elapsed / warningSeconds) * creepSteps) + 1));
    targetReach = (step / creepSteps) * reachWarning;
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

function bakeNoiseFrame(gridW: number, gridH: number, seed: number, mutedWarning = false): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = gridW;
  canvas.height = gridH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.imageSmoothingEnabled = false;
  const imgData = ctx.createImageData(gridW, gridH);
  const u32 = new Uint32Array(imgData.data.buffer);
  const total = gridW * gridH;

  const c0 = STATIC_PALETTE_U32[0];
  const c1 = STATIC_PALETTE_U32[1];
  const c2 = STATIC_PALETTE_U32[2];
  const c3 = STATIC_PALETTE_U32[3];
  const c4 = STATIC_PALETTE_U32[4];

  let local = seed | 0;
  for (let i = 0; i < total; i++) {
    local ^= local << 13;
    local ^= local >>> 17;
    local ^= local << 5;
    const pick = (local >>> 0) / 4294967296;
    if (mutedWarning) {
      // Muted warning palette: keeps bright #ECE6D4 / #9FD8E8 accents sparse so walls and projectiles read clearly
      u32[i] =
        pick < 0.36
          ? c0
          : pick < 0.70
          ? c1
          : pick < 0.94
          ? c2
          : pick < 0.96
          ? c3
          : c4;
    } else {
      u32[i] =
        pick < 0.30
          ? c0
          : pick < 0.56
          ? c1
          : pick < 0.78
          ? c2
          : pick < 0.92
          ? c3
          : c4;
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return canvas;
}

function ensureGridCaches(gridW: number, gridH: number): void {
  if (
    cachedGridW === gridW &&
    cachedGridH === gridH &&
    noiseFrames &&
    warningNoiseFrames &&
    maskCanvas &&
    maskCtx &&
    maskImgData &&
    maskU32 &&
    darkenCanvas &&
    darkenCtx &&
    darkenImgData &&
    darkenU32 &&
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
  warningNoiseFrames = [];
  for (let i = 0; i < NOISE_FRAME_COUNT; i++) {
    const seed = 0x7c3b5519 ^ ((i + 1) * 0x9e3779b1);
    noiseFrames.push(bakeNoiseFrame(gridW, gridH, seed, false));
    warningNoiseFrames.push(bakeNoiseFrame(gridW, gridH, seed ^ 0x2f6e2b1, true));
  }

  maskCanvas = document.createElement('canvas');
  maskCanvas.width = gridW;
  maskCanvas.height = gridH;
  maskCtx = maskCanvas.getContext('2d');
  if (maskCtx) {
    maskImgData = maskCtx.createImageData(gridW, gridH);
    maskU32 = new Uint32Array(maskImgData.data.buffer);
  } else {
    maskImgData = null;
    maskU32 = null;
  }

  darkenCanvas = document.createElement('canvas');
  darkenCanvas.width = gridW;
  darkenCanvas.height = gridH;
  darkenCtx = darkenCanvas.getContext('2d');
  if (darkenCtx) {
    darkenImgData = darkenCtx.createImageData(gridW, gridH);
    darkenU32 = new Uint32Array(darkenImgData.data.buffer);
  } else {
    darkenImgData = null;
    darkenU32 = null;
  }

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
 * once per discrete reach step change directly into reusable Uint32Array ImageData
 * buffers (zero Canvas2D fillStyle string parsing or per-pixel fillRect calls).
 */
function bakeBayerMasksForReach(
  reach: number,
  gridW: number,
  gridH: number,
  isWarningMode: boolean
): void {
  if (!maskCtx || !darkenCtx || !maskImgData || !darkenImgData || !maskU32 || !darkenU32) return;

  maskU32.fill(0);
  darkenU32.fill(0);

  if (reach <= 0.001) {
    maskCtx.putImageData(maskImgData, 0, 0);
    darkenCtx.putImageData(darkenImgData, 0, 0);
    return;
  }

  const { depthX, depthY } = getEdgeDepths(reach);
  const halfW = gridW * 0.5;
  const halfH = gridH * 0.5;
  const innerX = 1 - depthX;
  const innerY = 1 - depthY;

  const peakDark = isWarningMode
    ? PURGE_STATIC_CONFIG.warningEdgeDarkening
    : PURGE_STATIC_CONFIG.edgeDarkening;
  const peakOp = isWarningMode
    ? PURGE_STATIC_CONFIG.warningEdgeOpacity
    : PURGE_STATIC_CONFIG.edgeOpacity;

  const darkHi = packRgba(11, 16, 32, Math.round(peakDark * 255));
  const darkMid = packRgba(11, 16, 32, Math.round(peakDark * 0.7 * 255));
  const darkLo = packRgba(11, 16, 32, Math.round(peakDark * 0.4 * 255));

  const maskHi = packRgba(255, 255, 255, Math.round(peakOp * 255));
  const maskMid = packRgba(255, 255, 255, Math.round(peakOp * 0.78 * 255));
  const maskLo = packRgba(255, 255, 255, Math.round(peakOp * 0.55 * 255));

  for (let y = 0; y < gridH; y++) {
    const ny = Math.abs((y + 0.5 - halfH) / halfH);
    const ty = depthY > 0 ? Math.max(0, (ny - innerY) / depthY) : 0;
    const bayerRow = BAYER_8X8[y & 7];
    const rowOffset = y * gridW;

    for (let x = 0; x < gridW; x++) {
      const nx = Math.abs((x + 0.5 - halfW) / halfW);
      const tx = depthX > 0 ? Math.max(0, (nx - innerX) / depthX) : 0;
      if (tx <= 0 && ty <= 0) continue; // Guaranteed clear center region

      // Rectangular vignette with gentle corner tuck (stays 0 strictly inside clear center)
      const edgeT = Math.min(1, Math.max(tx, ty) + 0.22 * Math.min(tx, ty));
      const threshold = bayerRow[x & 7] / 64;
      const idx = rowOffset + x;

      // Stepped #0B1020 base darkening toward the very edge (capped at edgeDarkening)
      if (edgeT > threshold * 0.92 + 0.08) {
        darkenU32[idx] = edgeT > 0.72 ? darkHi : edgeT > 0.42 ? darkMid : darkLo;
      }

      // Stepped Bayer-dithered static noise mask (peak edgeOpacity right at the screen edge)
      if (edgeT > threshold) {
        maskU32[idx] = edgeT > 0.75 ? maskHi : edgeT > 0.45 ? maskMid : maskLo;
      }
    }
  }

  maskCtx.putImageData(maskImgData, 0, 0);
  darkenCtx.putImageData(darkenImgData, 0, 0);
}

function updateAndDrawEdgeTearBars(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  viewH: number,
  gridW: number,
  gridH: number,
  blockPx: number,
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

  if (tearBars.length === 0 || !darkenCanvas || !composedCanvas) return;

  ctx.save();
  ctx.imageSmoothingEnabled = false;

  for (const bar of tearBars) {
    const drawY = Math.max(0, Math.round(bar.y));
    const drawH = Math.max(blockPx, Math.min(viewH - drawY, Math.round(bar.h)));
    const srcGridY = Math.max(0, Math.min(gridH - 1, Math.floor(drawY / blockPx)));
    const srcGridH = Math.max(1, Math.min(gridH - srcGridY, Math.ceil(drawH / blockPx)));

    // Draw the tear offset directly from the already-baked offscreen static/darken
    // grid canvases (avoids copying from live ctx.canvas and eliminates GPU pipeline stalls).
    ctx.globalAlpha = 0.72;
    ctx.fillStyle = '#0B1020';
    ctx.fillRect(0, drawY, viewW, drawH);

    ctx.globalAlpha = 1;
    ctx.drawImage(
      darkenCanvas,
      0,
      srcGridY,
      gridW,
      srcGridH,
      bar.shiftX,
      drawY,
      gridW * blockPx,
      drawH
    );
    ctx.drawImage(
      composedCanvas,
      0,
      srcGridY,
      gridW,
      srcGridH,
      bar.shiftX,
      drawY,
      gridW * blockPx,
      drawH
    );

    ctx.fillStyle = '#0B1020';
    ctx.globalAlpha = 0.75;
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

function getWrappedAuraLayout(
  ctx: CanvasRenderingContext2D,
  msgIdx: number,
  full: string,
  maxContentW: number
): { lines: ReadonlyArray<{ start: number; end: number }>; maxLineW: number } {
  if (cachedWrapMsgIdx === msgIdx && cachedWrapMaxW === maxContentW) {
    return cachedWrapLayout;
  }

  const lines: Array<{ start: number; end: number }> = [];
  const len = full.length;
  let pos = 0;

  // Tokenize words with exact [start, end) offsets in `full` so partial slicing
  // preserves line breaks and words never jump between lines while typing out.
  const words: Array<{ start: number; end: number }> = [];
  while (pos < len) {
    while (pos < len && full[pos] === ' ') pos++;
    if (pos >= len) break;
    const wStart = pos;
    while (pos < len && full[pos] !== ' ') pos++;
    words.push({ start: wStart, end: pos });
  }

  let lineStart = -1;
  let lineEnd = -1;

  for (const w of words) {
    if (lineStart < 0) {
      if (ctx.measureText(full.slice(w.start, w.end)).width <= maxContentW) {
        lineStart = w.start;
        lineEnd = w.end;
      } else {
        // Fallback character split for any single unbreakable token exceeding maxContentW
        let segStart = w.start;
        while (segStart < w.end) {
          let segEnd = segStart + 1;
          while (segEnd < w.end && ctx.measureText(full.slice(segStart, segEnd + 1)).width <= maxContentW) {
            segEnd++;
          }
          lines.push({ start: segStart, end: segEnd });
          segStart = segEnd;
        }
      }
      continue;
    }

    const candidate = full.slice(lineStart, w.end);
    if (ctx.measureText(candidate).width <= maxContentW) {
      lineEnd = w.end;
    } else {
      lines.push({ start: lineStart, end: lineEnd });
      if (ctx.measureText(full.slice(w.start, w.end)).width <= maxContentW) {
        lineStart = w.start;
        lineEnd = w.end;
      } else {
        let segStart = w.start;
        while (segStart < w.end) {
          let segEnd = segStart + 1;
          while (segEnd < w.end && ctx.measureText(full.slice(segStart, segEnd + 1)).width <= maxContentW) {
            segEnd++;
          }
          lines.push({ start: segStart, end: segEnd });
          segStart = segEnd;
        }
        lineStart = -1;
        lineEnd = -1;
      }
    }
  }

  if (lineStart >= 0) {
    lines.push({ start: lineStart, end: lineEnd });
  }
  if (lines.length === 0) {
    lines.push({ start: 0, end: 0 });
  }

  let maxLineW = 0;
  for (const r of lines) {
    const w = Math.ceil(ctx.measureText(full.slice(r.start, r.end)).width);
    if (w > maxLineW) maxLineW = w;
  }

  cachedWrapMsgIdx = msgIdx;
  cachedWrapMaxW = maxContentW;
  cachedWrapLayout = { lines, maxLineW };
  return cachedWrapLayout;
}

function getAuraMessageTimings(len: number): {
  typeSec: number;
  holdSec: number;
  cycleSec: number;
} {
  const typeSec = Math.max(1.2, Math.min(2.6, len * 0.022));
  const holdSec = getLineHoldSec(len);
  return { typeSec, holdSec, cycleSec: typeSec + holdSec + AURA_CORRUPT_SEC };
}

function advanceAuraBroadcastDeck(worldTime: number): {
  msgIdx: number;
  localT: number;
  typeSec: number;
  holdSec: number;
  cycleSec: number;
} {
  if (bcastDeck.length !== AURA_MESSAGES.length) {
    bcastDeck = createShuffledOrder(AURA_MESSAGES.length, bcastLastMsgIdx);
    bcastDeckPos = 0;
    bcastLocalT = 0;
  }

  if (!bcastWasActive) {
    bcastWasActive = true;
    bcastLastWorldTime = worldTime;
  } else {
    const dt =
      worldTime >= bcastLastWorldTime ? Math.min(0.25, worldTime - bcastLastWorldTime) : 0;
    bcastLastWorldTime = worldTime;
    bcastLocalT += dt;
  }

  let msgIdx = bcastDeck[bcastDeckPos] ?? 0;
  let timings = getAuraMessageTimings(AURA_MESSAGES[msgIdx].length);

  if (bcastLocalT >= timings.cycleSec) {
    bcastLocalT -= timings.cycleSec;
    bcastLastMsgIdx = msgIdx;
    bcastDeckPos += 1;
    if (bcastDeckPos >= bcastDeck.length) {
      bcastDeck = createShuffledOrder(AURA_MESSAGES.length, bcastLastMsgIdx);
      bcastDeckPos = 0;
    }
    msgIdx = bcastDeck[bcastDeckPos] ?? 0;
    timings = getAuraMessageTimings(AURA_MESSAGES[msgIdx].length);
    if (bcastLocalT >= timings.cycleSec) {
      bcastLocalT = 0;
    }
  }

  return {
    msgIdx,
    localT: bcastLocalT,
    typeSec: timings.typeSec,
    holdSec: timings.holdSec,
    cycleSec: timings.cycleSec,
  };
}

function buildAuraBroadcastLines(
  ctx: CanvasRenderingContext2D,
  worldTime: number,
  reducedMotion: boolean,
  maxContentW: number
): {
  lines: string[];
  maxLineW: number;
  jitterX: number;
  ghostShift: number;
} {
  const { msgIdx, localT, typeSec, holdSec, cycleSec } = advanceAuraBroadcastDeck(worldTime);
  const full = AURA_MESSAGES[msgIdx];
  const layout = getWrappedAuraLayout(ctx, msgIdx, full, maxContentW);

  if (reducedMotion) {
    return {
      lines: layout.lines.map((r) => full.slice(r.start, r.end)),
      maxLineW: layout.maxLineW,
      jitterX: 0,
      ghostShift: 1,
    };
  }

  const glitchStep = Math.floor(worldTime * PURGE_STATIC_CONFIG.stepFps);

  if (localT < typeSec) {
    const stepHz = 24;
    const steppedT = Math.floor(localT * stepHz) / stepHz;
    const visibleLen = Math.max(
      1,
      Math.min(full.length, Math.ceil((steppedT / typeSec) * full.length))
    );
    const outLines = layout.lines.map((r) => {
      if (visibleLen <= r.start) return '';
      const lineVisEnd = Math.min(r.end, visibleLen);
      let slice = full.slice(r.start, lineVisEnd);
      if (
        visibleLen > r.start &&
        visibleLen <= r.end &&
        visibleLen < full.length &&
        full[visibleLen - 1] !== ' ' &&
        slice.length > 0
      ) {
        const gIdx = Math.floor(hashChar(visibleLen, glitchStep) * GLITCH_GLYPHS.length);
        slice = slice.slice(0, -1) + GLITCH_GLYPHS[gIdx];
      }
      return slice;
    });
    const jitter = hashChar(msgIdx, glitchStep) > 0.72 ? -1 : 0;
    return { lines: outLines, maxLineW: layout.maxLineW, jitterX: jitter, ghostShift: 2 };
  }

  const holdEnd = typeSec + holdSec;
  if (localT < holdEnd) {
    const jitter = hashChar(99, glitchStep) > 0.85 ? 1 : hashChar(101, glitchStep) > 0.9 ? -1 : 0;
    return {
      lines: layout.lines.map((r) => full.slice(r.start, r.end)),
      maxLineW: layout.maxLineW,
      jitterX: jitter,
      ghostShift: 1,
    };
  }

  const corruptRatio = (localT - holdEnd) / Math.max(0.1, cycleSec - holdEnd);
  const steppedCorrupt = Math.floor(corruptRatio * 10) / 10;
  const outLines = layout.lines.map((r) => {
    let corrupted = '';
    for (let i = r.start; i < r.end; i++) {
      const ch = full[i];
      if (ch === ' ') {
        corrupted += ' ';
        continue;
      }
      const rand = hashChar(i, glitchStep);
      if (rand < steppedCorrupt * 0.92) {
        if (rand < steppedCorrupt * 0.25) {
          corrupted += ' ';
        } else {
          const gIdx = Math.floor(hashChar(i + 31, glitchStep) * GLITCH_GLYPHS.length);
          corrupted += GLITCH_GLYPHS[gIdx];
        }
      } else {
        corrupted += ch;
      }
    }
    return corrupted;
  });
  const jitter = hashChar(7, glitchStep) > 0.5 ? 1 : -1;
  return { lines: outLines, maxLineW: layout.maxLineW, jitterX: jitter, ghostShift: 2 };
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
  if (cachedInstW < 0) {
    cachedInstW = Math.ceil(ctx.measureText(instructionText).width);
  }
  const plateW = Math.min(viewW - 24, cachedInstW + 30);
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

  ctx.font = 'bold 11px "DotGothic16", "Silkscreen", monospace';
  const maxBoxW = Math.max(160, viewW - 24);
  const maxContentW = Math.max(120, Math.min(540, maxBoxW - 22));
  const bcast = buildAuraBroadcastLines(ctx, worldTime, reducedMotion, maxContentW);
  const bcastBoxW = Math.min(maxBoxW, Math.max(120, bcast.maxLineW + 22));
  const lineH = 15;
  const padY = 4;
  const bcastBoxH = padY * 2 + bcast.lines.length * lineH;
  const bcastX = Math.round(centerX - bcastBoxW / 2);
  const bcastY = plateTop + plateH + 4;

  ctx.fillStyle = 'rgba(11, 16, 32, 0.78)';
  ctx.fillRect(bcastX, bcastY, bcastBoxW, bcastBoxH);
  ctx.strokeStyle = 'rgba(159, 216, 232, 0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(bcastX + 0.5, bcastY + 0.5, bcastBoxW - 1, bcastBoxH - 1);

  const tx = centerX + bcast.jitterX;
  for (let i = 0; i < bcast.lines.length; i++) {
    const line = bcast.lines[i];
    if (!line) continue;
    const ty = bcastY + padY + lineH * (i + 0.5);

    ctx.globalAlpha = 0.62;
    ctx.fillStyle = '#9FD8E8';
    ctx.fillText(line, tx - bcast.ghostShift, ty);

    ctx.globalAlpha = 0.52;
    ctx.fillStyle = '#A78BFA';
    ctx.fillText(line, tx + bcast.ghostShift, ty + (bcast.ghostShift > 1 ? 1 : 0));

    ctx.globalAlpha = 1;
    ctx.fillStyle = '#ECE6D4';
    ctx.fillText(line, tx, ty);
  }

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
 * UNDERLAY PASS: Drawn across the full canvas viewport AFTER floor & ground
 * hazards, and BEFORE doors, props, obstacles, enemies, bosses, the player,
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

  const { viewW, viewH, worldTime, roomId } = params;
  const resolved = resolvePurgeState(params);

  // Detect room change or clock rewind -> kick off quick 4-step retreat instead of lingering
  if (roomId !== lastRoomId || worldTime < lastWorldTime) {
    tearBars = [];
    nextTearAt = 0;
    if (lastDisplayReach > 0 && resolved.targetReach <= 0) {
      retreatStartReach = lastDisplayReach;
      retreatWasWarning = lastWasWarning;
      retreatStartTime = worldTime;
    } else if (roomId !== lastRoomId && resolved.targetReach <= 0) {
      retreatStartReach = 0;
      retreatWasWarning = false;
      retreatStartTime = -1;
      lastDisplayReach = 0;
      lastWasWarning = false;
    }
  }
  lastRoomId = roomId;
  lastWorldTime = worldTime;

  let displayReach = resolved.targetReach;
  let isWarningMode = resolved.isWarning && !resolved.isActive;
  let isRetreating = false;

  if (resolved.targetReach > 0) {
    retreatStartReach = 0;
    retreatStartTime = -1;
  } else if (lastDisplayReach > 0 && retreatStartTime < 0) {
    // Purge just ended -> retreat in 4 quick discrete steps
    retreatStartReach = lastDisplayReach;
    retreatWasWarning = lastWasWarning;
    retreatStartTime = worldTime;
  }

  if (retreatStartTime >= 0) {
    const elapsed = worldTime - retreatStartTime;
    const step = Math.floor(elapsed / RETREAT_STEP_SEC);
    if (step >= RETREAT_STEPS) {
      displayReach = 0;
      retreatStartReach = 0;
      retreatWasWarning = false;
      retreatStartTime = -1;
      tearBars = [];
    } else {
      isRetreating = true;
      isWarningMode = retreatWasWarning;
      displayReach = retreatStartReach * ((RETREAT_STEPS - step) / RETREAT_STEPS);
    }
  }

  const blockPx = Math.max(2, PURGE_STATIC_CONFIG.blockSizeArtPx);
  const gridW = Math.max(8, Math.ceil(viewW / blockPx));
  const gridH = Math.max(8, Math.ceil(viewH / blockPx));
  // Pre-warm grid caches even while displayReach === 0 so static activation never causes a first-frame spike
  ensureGridCaches(gridW, gridH);

  lastDisplayReach = displayReach;
  lastWasWarning = isWarningMode;
  if (displayReach <= 0.001) return;

  const activeNoise = isWarningMode ? warningNoiseFrames : noiseFrames;
  if (!activeNoise || !maskCanvas || !darkenCanvas || !composedCanvas || !composedCtx) return;

  const reachKey = Math.round(displayReach * 1000) * 2 + (isWarningMode ? 1 : 0);
  if (reachKey !== bakedReachKey) {
    bakedReachKey = reachKey;
    bakeBayerMasksForReach(displayReach, gridW, gridH, isWarningMode);
    bakedFrameIdx = -1;
  }

  const frameIdx = prefersReducedMotion
    ? 0
    : Math.floor(worldTime * PURGE_STATIC_CONFIG.stepFps) % NOISE_FRAME_COUNT;

  if (frameIdx !== bakedFrameIdx) {
    bakedFrameIdx = frameIdx;
    composedCtx.clearRect(0, 0, gridW, gridH);
    composedCtx.globalCompositeOperation = 'source-over';
    composedCtx.drawImage(activeNoise[frameIdx], 0, 0);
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

  // Edge-only narrow tear bars (active Purge only; disabled during warning, reduced motion, and retreat)
  if (!prefersReducedMotion && !isRetreating && !isWarningMode) {
    updateAndDrawEdgeTearBars(ctx, viewW, viewH, gridW, gridH, blockPx, worldTime, displayReach);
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
  } else {
    bcastWasActive = false;
    if (import.meta.env.DEV && resolved.previewBadge) {
      drawDevBadge(ctx, params.viewW, params.viewArenaY, resolved.previewBadge);
    }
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
