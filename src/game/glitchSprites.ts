import backIdle0Url from '../assets/images/glitch_px_back_idle_0.png';
import backIdle1Url from '../assets/images/glitch_px_back_idle_1.png';
import frontIdle0Url from '../assets/images/glitch_px_front_idle_0.png';
import frontIdle1Url from '../assets/images/glitch_px_front_idle_1.png';
import sideRun0Url from '../assets/images/glitch_px_side_run_0.png';
import sideRun1Url from '../assets/images/glitch_px_side_run_1.png';
import sideRun2Url from '../assets/images/glitch_px_side_run_2.png';
import sideRun3Url from '../assets/images/glitch_px_side_run_3.png';
import sideRun4Url from '../assets/images/glitch_px_side_run_4.png';
import sideRun5Url from '../assets/images/glitch_px_side_run_5.png';
import lunge0Url from '../assets/images/glitch_px_lunge_0.png';
import lunge1Url from '../assets/images/glitch_px_lunge_1.png';
import lunge2Url from '../assets/images/glitch_px_lunge_2.png';
import echo0Url from '../assets/images/glitch_px_echo_0.png';
import echo1Url from '../assets/images/glitch_px_echo_1.png';
import echo2Url from '../assets/images/glitch_px_echo_2.png';
import super0Url from '../assets/images/glitch_px_super_0.png';
import super1Url from '../assets/images/glitch_px_super_1.png';
import super2Url from '../assets/images/glitch_px_super_2.png';
import decoy0Url from '../assets/images/glitch_px_decoy_0.png';
import decoy1Url from '../assets/images/glitch_px_decoy_1.png';
import decoy2Url from '../assets/images/glitch_px_decoy_2.png';
import decoy3Url from '../assets/images/glitch_px_decoy_3.png';

// Baked armed sprites (all 5 weapons x front, side, back) matching Conduit's architecture
import armedFrontRifleUrl from '../assets/images/glitch_px_front_rifle.png';
import armedFrontPistolUrl from '../assets/images/glitch_px_front_pistol.png';
import armedFrontShotgunUrl from '../assets/images/glitch_px_front_shotgun.png';
import armedFrontLauncherUrl from '../assets/images/glitch_px_front_launcher.png';
import armedFrontLanceUrl from '../assets/images/glitch_px_front_lance.png';

import armedSideRifleUrl from '../assets/images/glitch_px_side_rifle.png';
import armedSidePistolUrl from '../assets/images/glitch_px_side_pistol.png';
import armedSideShotgunUrl from '../assets/images/glitch_px_side_shotgun.png';
import armedSideLauncherUrl from '../assets/images/glitch_px_side_launcher.png';
import armedSideLanceUrl from '../assets/images/glitch_px_side_lance.png';

import armedBackRifleUrl from '../assets/images/glitch_px_back_rifle.png';
import armedBackPistolUrl from '../assets/images/glitch_px_back_pistol.png';
import armedBackShotgunUrl from '../assets/images/glitch_px_back_shotgun.png';
import armedBackLauncherUrl from '../assets/images/glitch_px_back_launcher.png';
import armedBackLanceUrl from '../assets/images/glitch_px_back_lance.png';

import {
  HERO_PIXEL_SCALE,
  type HeroPoseBundle,
  type HeroView,
  type HeroWeaponPose,
} from './heroSprites';
import {
  finalizeWeaponMask,
  getSkinMap,
  getSkinnedSprite,
  registerWeaponVariant,
  subscribeSkinMasksReady,
} from './characterSkins';

export type GlitchPoseKey =
  | 'idle'
  | 'run'
  | 'back-idle'
  | 'blink-strike'
  | 'echo'
  | 'system-crash'
  | 'decoy';

/**
 * Integer nearest-neighbor scale matching ARENA_ART_PIXEL_SIZE (2) and Conduit's HERO_PIXEL_SCALE.
 */
export const GLITCH_PIXEL_SCALE = HERO_PIXEL_SCALE;
export const GLITCH_STEP_FPS = 10; // 8-12 fps stepped pixel animation cadence
export const GLITCH_RUN_STEP_DIST_PX = 12; // World pixels per run frame advance

// Standard locomotion & armed weapon canvas geometry (52x34, baseline at y=32)
export const GLITCH_FRAME_W = 52;
export const GLITCH_FRAME_H = 34;
export const GLITCH_LUNGE_W = 72;
export const GLITCH_SUPER_W = 56;
export const GLITCH_DECOY_SIZE = 14;

export const GLITCH_BODY_ANCHOR_X = 19;
export const GLITCH_ORIGIN_Y = 24;
export const GLITCH_GROUND_OFFSET_PX = 2;

export const GLITCH_VIEW_BODY_ANCHOR_X: Record<HeroView, number> = {
  front: 19,
  side: 19,
  back: 24,
};

/**
 * Per-frame horizontal torso center inside each 52x34 side_run_0..5 frame so
 * the character never jitters while cycling strides.
 */
export const GLITCH_SIDE_RUN_ANCHOR_X: readonly number[] = [19, 25, 21, 26, 20, 22];

/**
 * Art-pixel right-hand grip socket inside each base frame (unflipped).
 */
export const GLITCH_SIDE_RUN_HAND_SOCKET: readonly { x: number; y: number }[] = [
  { x: 28, y: 19 },
  { x: 31, y: 19 },
  { x: 29, y: 19 },
  { x: 30, y: 19 },
  { x: 26, y: 19 },
  { x: 31, y: 19 },
];

export const GLITCH_IDLE_HAND_SOCKET: Record<HeroView, { x: number; y: number }> = {
  front: { x: 28, y: 19 },
  side: { x: 28, y: 19 },
  back: { x: 33, y: 19 },
};

export const GLITCH_LUNGE_ANCHOR_X: readonly number[] = [24, 40, 24];
export const GLITCH_SUPER_ANCHOR_X = 28;

/**
 * Exact verified barrel-tip art coordinates inside each 52x34 baked armed sprite.
 */
export const GLITCH_WEAPON_MUZZLE: Record<
  HeroView,
  Record<HeroWeaponPose, { x: number; y: number }>
> = {
  front: {
    rifle: { x: 38, y: 17 },
    pistol: { x: 34, y: 15 },
    shotgun: { x: 37, y: 18 },
    launcher: { x: 38, y: 20 },
    lance: { x: 38, y: 20 },
  },
  side: {
    rifle: { x: 38, y: 17 },
    pistol: { x: 35, y: 16 },
    shotgun: { x: 37, y: 18 },
    launcher: { x: 37, y: 20 },
    lance: { x: 38, y: 20 },
  },
  back: {
    rifle: { x: 5, y: 16 },
    pistol: { x: 10, y: 16 },
    shotgun: { x: 8, y: 16 },
    launcher: { x: 8, y: 20 },
    lance: { x: 7, y: 18 },
  },
};
export interface CompositeWalkViewConfig {
  frames: number;
  bobArtPx: readonly number[];
  /**
   * Integer nearest-neighbor row indices mapping the 22 non-shadow rows of the
   * attached 28x24 leg sheets into the 11-row leg slot (y = 22..32) of Glitch's
   * 52x34 armed sprites so pixels remain square and boots stay flush on the ground shadow.
   */
  sampleRows: readonly number[];
}

export interface CompositeWalkClassConfig {
  classId: 'glitch';
  /** Art-pixel row in the baked 52x34 armed sprite where the upper body ends and legs begin. */
  hipLineRow: number;
  /** Anchor inside each leg cell (matches glitch_legs_meta.json hip_anchor_x: 14, hip_row: 0). */
  legAnchor: { x: number; y: number };
  /** Raw leg cell dimensions in the attached PNG sheets. */
  rawCellW: number;
  rawCellH: number;
  /** Shadow rows trimmed from bottom of each raw cell (engine draws its own pixel ground shadow). */
  shadowRows: number;
  /** Target cropped leg canvas height (matches rows hipLineRow..32 in the 52x34 armed sprites). */
  bakedLegH: number;
  /** World pixels travelled per leg frame advance. */
  strideDistPx: number;
  views: Record<HeroView, CompositeWalkViewConfig>;
}

/**
 * Single configuration table for classes that have composited walk leg sheets.
 * Classes not listed here (conduit, firewall, compiler) keep their existing animation unchanged.
 */
export const COMPOSITE_WALK_CONFIG: { glitch: CompositeWalkClassConfig } = {
  glitch: {
    classId: 'glitch',
    hipLineRow: 22,
    legAnchor: { x: 14, y: 0 },
    rawCellW: 28,
    rawCellH: 24,
    shadowRows: 2,
    bakedLegH: 11,
    strideDistPx: 10,
    views: {
      side: {
        frames: 8,
        // Contact, Down, Passing(UP), High, Contact, Down, Passing(UP), High
        bobArtPx: [0, 0, -1, 0, 0, 0, -1, 0],
        sampleRows: [2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 21],
      },
      front: {
        frames: 6,
        // Plant, Passing/Knee-Lift(UP), Recovery, Plant, Passing/Knee-Lift(UP), Recovery
        bobArtPx: [0, -1, 0, 0, -1, 0],
        sampleRows: [3, 5, 7, 9, 11, 13, 15, 17, 19, 20, 21],
      },
      back: {
        frames: 6,
        // Plant, Passing/Knee-Lift(UP), Recovery, Plant, Passing/Knee-Lift(UP), Recovery
        bobArtPx: [0, -1, 0, 0, -1, 0],
        sampleRows: [3, 5, 7, 9, 11, 13, 15, 17, 19, 20, 21],
      },
    },
  },
};

export const GLITCH_LEG_SHEET_URLS: Record<HeroView, string> = {
  side: '/assets/aistudio/glitch_legs_side_5b1215d2.png',
  front: '/assets/aistudio/glitch_legs_front_2ca0de82.png',
  back: '/assets/aistudio/glitch_legs_back_1aa690f5.png',
};

/**
 * Selects front/side/back view with hysteresis so diagonal movement does not
 * flick rapidly between side and front/back.
 */
export function selectViewWithHysteresis(
  currentView: HeroView,
  vx: number,
  vy: number,
  ratio = 1.25
): HeroView {
  const ax = Math.abs(vx);
  const ay = Math.abs(vy);
  if (ax < 0.001 && ay < 0.001) return currentView;
  if (currentView === 'side') {
    if (ay > ax * ratio) {
      return vy < 0 ? 'back' : 'front';
    }
    return 'side';
  }
  if (ax > ay * ratio) {
    return 'side';
  }
  if (ay > 0.001) {
    return vy < 0 ? 'back' : 'front';
  }
  return currentView;
}

export const GLITCH_POSE_URLS: Record<GlitchPoseKey, readonly string[]> = {
  idle: [frontIdle0Url, frontIdle1Url],
  run: [sideRun0Url, sideRun1Url, sideRun2Url, sideRun3Url, sideRun4Url, sideRun5Url],
  'back-idle': [backIdle0Url, backIdle1Url],
  'blink-strike': [lunge0Url, lunge1Url, lunge2Url],
  echo: [echo0Url, echo1Url, echo2Url],
  'system-crash': [super0Url, super1Url, super2Url],
  decoy: [decoy0Url, decoy1Url, decoy2Url, decoy3Url],
};

const ARMED_URLS: Record<HeroView, Record<HeroWeaponPose, string>> = {
  front: {
    rifle: armedFrontRifleUrl,
    pistol: armedFrontPistolUrl,
    shotgun: armedFrontShotgunUrl,
    launcher: armedFrontLauncherUrl,
    lance: armedFrontLanceUrl,
  },
  side: {
    rifle: armedSideRifleUrl,
    pistol: armedSidePistolUrl,
    shotgun: armedSideShotgunUrl,
    launcher: armedSideLauncherUrl,
    lance: armedSideLanceUrl,
  },
  back: {
    rifle: armedBackRifleUrl,
    pistol: armedBackPistolUrl,
    shotgun: armedBackShotgunUrl,
    launcher: armedBackLauncherUrl,
    lance: armedBackLanceUrl,
  },
};

export interface GlitchSidearmSprite {
  canvas: HTMLCanvasElement;
  gripX: number;
  gripY: number;
  muzzleX: number;
  muzzleY: number;
  dirAngle: number;
}

export interface GlitchFrameSet {
  poses: Record<GlitchPoseKey, (HeroPoseBundle | null)[]>;
  frontIdle: (HeroPoseBundle | null)[];
  sideRun: (HeroPoseBundle | null)[];
  backIdle: (HeroPoseBundle | null)[];
  blinkStrike: (HeroPoseBundle | null)[];
  echo: (HeroPoseBundle | null)[];
  systemCrash: (HeroPoseBundle | null)[];
  decoy: (HeroPoseBundle | null)[];
  decoyAlert: (HTMLCanvasElement | null)[];
  armed: Record<HeroView, Partial<Record<HeroWeaponPose, HeroPoseBundle>>>;
  armedUpper: Record<HeroView, Partial<Record<HeroWeaponPose, HeroPoseBundle>>>;
  legFrames: Record<HeroView, (HeroPoseBundle | null)[]>;
  sidearms: GlitchSidearmSprite[];
  ready: boolean;
}

const frontIdle: (HeroPoseBundle | null)[] = [null, null];
const sideRun: (HeroPoseBundle | null)[] = [null, null, null, null, null, null];
const backIdle: (HeroPoseBundle | null)[] = [null, null];
const blinkStrike: (HeroPoseBundle | null)[] = [null, null, null];
const echo: (HeroPoseBundle | null)[] = [null, null, null];
const systemCrash: (HeroPoseBundle | null)[] = [null, null, null];
const decoy: (HeroPoseBundle | null)[] = [null, null, null, null];
const decoyAlert: (HTMLCanvasElement | null)[] = [null, null, null, null];
const legSide: (HeroPoseBundle | null)[] = Array(COMPOSITE_WALK_CONFIG.glitch.views.side.frames).fill(null);
const legFront: (HeroPoseBundle | null)[] = Array(COMPOSITE_WALK_CONFIG.glitch.views.front.frames).fill(null);
const legBack: (HeroPoseBundle | null)[] = Array(COMPOSITE_WALK_CONFIG.glitch.views.back.frames).fill(null);

const state: GlitchFrameSet = {
  poses: {
    idle: frontIdle,
    run: sideRun,
    'back-idle': backIdle,
    'blink-strike': blinkStrike,
    echo,
    'system-crash': systemCrash,
    decoy,
  },
  frontIdle,
  sideRun,
  backIdle,
  blinkStrike,
  echo,
  systemCrash,
  decoy,
  decoyAlert,
  armed: {
    front: {},
    side: {},
    back: {},
  },
  armedUpper: {
    front: {},
    side: {},
    back: {},
  },
  legFrames: {
    front: legFront,
    side: legSide,
    back: legBack,
  },
  sidearms: [],
  ready: false,
};

let loadingStarted = false;
const crashedEnemyCache = new WeakMap<HTMLCanvasElement, HTMLCanvasElement>();
const rawLegSheets: Partial<Record<HeroView, HTMLImageElement>> = {};
const skinnedPoseBundleCache = new Map<string, HeroPoseBundle>();
const skinnedUpperBundleCache = new Map<string, HeroPoseBundle>();
const skinnedLegFramesCache = new Map<string, (HeroPoseBundle | null)[]>();

subscribeSkinMasksReady(() => {
  skinnedPoseBundleCache.clear();
  skinnedUpperBundleCache.clear();
});

function skinGlitchBundle(
  base: HeroPoseBundle,
  skinId: string | null | undefined,
  weaponKey: string | undefined,
  sourceUrl: string
): HeroPoseBundle {
  if (!skinId || !base.sprite || !getSkinMap('glitch', skinId)) {
    return base;
  }
  const cacheKey = `${skinId}|${weaponKey ?? ''}|${sourceUrl}`;
  const cached = skinnedPoseBundleCache.get(cacheKey);
  if (cached) return cached;

  const skinnedSprite = getSkinnedSprite(base.sprite, 'glitch', skinId, weaponKey, sourceUrl);
  const out: HeroPoseBundle = {
    sprite: skinnedSprite,
    rim: base.rim,
    flash: base.flash,
    dashGhost: base.dashGhost,
  };
  skinnedPoseBundleCache.set(cacheKey, out);
  return out;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function toPixelCanvas(img: HTMLImageElement, fallbackW: number, fallbackH: number): HTMLCanvasElement {
  const w = Math.max(1, img.naturalWidth || fallbackW);
  const h = Math.max(1, img.naturalHeight || fallbackH);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, 0, 0, w, h);
  }
  return canvas;
}

function buildFlashSprite(src: HTMLCanvasElement, color: string): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = src.width;
  out.height = src.height;
  const ctx = out.getContext('2d');
  if (!ctx) return out;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(src, 0, 0);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, out.width, out.height);
  ctx.globalCompositeOperation = 'source-over';
  return out;
}

/**
 * Generates the alternate high-contrast fuse-alert palette swap for the Swap Protocol
 * decoy mine during its final second (zero alpha fade, strict Glitch palette).
 */
function buildDecoyAlertCanvas(src: HTMLCanvasElement): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = src.width;
  out.height = src.height;
  const ctx = out.getContext('2d');
  if (!ctx) return out;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(src, 0, 0);
  const img = ctx.getImageData(0, 0, out.width, out.height);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 128) continue;
    const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    if (lum < 34) {
      // Keep crisp #0B1020 dark outline
      d[i] = 11;
      d[i + 1] = 16;
      d[i + 2] = 32;
    } else if (lum > 185) {
      // Bright highlights -> crisp pale white / cyan-light alert core
      d[i] = 255;
      d[i + 1] = 255;
      d[i + 2] = 255;
    } else if (lum > 95) {
      // Mid tones -> hot Glitch magenta (#FF4FD8)
      d[i] = 255;
      d[i + 1] = 79;
      d[i + 2] = 216;
    } else {
      // Dark armor -> hazard yellow (#E8B923) for unmistakable final-second contrast
      d[i] = 232;
      d[i + 1] = 185;
      d[i + 2] = 35;
    }
    d[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return out;
}

/**
 * Palette-swaps any enemy sprite canvas into Glitch's 2-tone violet System Crash palette
 * (#0B1020 outline, #2A2342 dark violet, #5B4B8A mid violet, #FF4FD8 bright glint).
 */
export function getGlitchCrashedEnemyCanvas(src: HTMLCanvasElement): HTMLCanvasElement {
  const existing = crashedEnemyCache.get(src);
  if (existing) return existing;
  const out = document.createElement('canvas');
  out.width = src.width;
  out.height = src.height;
  const ctx = out.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(src, 0, 0);
    const img = ctx.getImageData(0, 0, out.width, out.height);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 128) {
        d[i + 3] = 0;
        continue;
      }
      const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      if (lum < 38) {
        d[i] = 11;
        d[i + 1] = 16;
        d[i + 2] = 32;
      } else if (lum > 180) {
        d[i] = 255;
        d[i + 1] = 79;
        d[i + 2] = 216;
      } else if (lum > 95) {
        d[i] = 91;
        d[i + 1] = 75;
        d[i + 2] = 138;
      } else {
        d[i] = 42;
        d[i + 1] = 35;
        d[i + 2] = 66;
      }
      d[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  }
  crashedEnemyCache.set(src, out);
  return out;
}

const flashEnemyCache = new WeakMap<HTMLCanvasElement, HTMLCanvasElement>();

/**
 * Palette-swaps enemy sprite into Glitch's electric violet/white flash state
 * (#0B1020 outline, #c4b5fd electric violet, #ffffff brilliant white).
 */
export function getGlitchFlashEnemyCanvas(src: HTMLCanvasElement): HTMLCanvasElement {
  const existing = flashEnemyCache.get(src);
  if (existing) return existing;
  const out = document.createElement('canvas');
  out.width = src.width;
  out.height = src.height;
  const ctx = out.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(src, 0, 0);
    const img = ctx.getImageData(0, 0, out.width, out.height);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 128) {
        d[i + 3] = 0;
        continue;
      }
      const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      if (lum < 38) {
        d[i] = 11;
        d[i + 1] = 16;
        d[i + 2] = 32; // #0B1020 dark outline
      } else if (lum > 140) {
        d[i] = 255;
        d[i + 1] = 255;
        d[i + 2] = 255; // #ffffff bright white core
      } else {
        d[i] = 196;
        d[i + 1] = 181;
        d[i + 2] = 253; // #c4b5fd electric violet
      }
      d[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  }
  flashEnemyCache.set(src, out);
  return out;
}

function buildBundle(
  img: HTMLImageElement,
  fallbackW = GLITCH_FRAME_W,
  fallbackH = GLITCH_FRAME_H,
  dashGhostColor = '#FF4FD8'
): HeroPoseBundle {
  const sprite = toPixelCanvas(img, fallbackW, fallbackH);
  return {
    sprite,
    rim: null, // No white rim/halo; crisp #0B1020 outline is baked into the pixel art itself
    flash: buildFlashSprite(sprite, '#f87171'),
    dashGhost: buildFlashSprite(sprite, dashGhostColor),
  };
}

function buildBundleFromCanvas(
  sprite: HTMLCanvasElement,
  dashGhostColor = '#FF4FD8'
): HeroPoseBundle {
  return {
    sprite,
    rim: null,
    flash: buildFlashSprite(sprite, '#f87171'),
    dashGhost: buildFlashSprite(sprite, dashGhostColor),
  };
}

/**
 * Crops the static baked legs below `hipLineRow` while preserving overhanging
 * coat tails, scarf tips, and weapon barrels/nozzles in the upper layer.
 */
function buildGlitchUpperBodyCanvas(
  src: HTMLCanvasElement,
  view: HeroView,
  hipLineRow: number
): HTMLCanvasElement {
  const w = src.width;
  const h = src.height;
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const ctx = out.getContext('2d');
  if (!ctx) return out;
  ctx.imageSmoothingEnabled = false;
  // Upper body verbatim above hip line
  ctx.drawImage(src, 0, 0, w, hipLineRow, 0, 0, w, hipLineRow);

  // Clear static legs and low stray left-side coat/boot fragments below hipLineRow
  if (view === 'back') {
    for (let y = hipLineRow; y <= 25 && y < h; y++) {
      ctx.drawImage(src, 0, y, 17, 1, 0, y, 17, 1);
      if (w > 31) ctx.drawImage(src, 31, y, w - 31, 1, 31, y, w - 31, 1);
    }
  } else {
    // front & side: keep left scarf/lance attachments only on rows 22..23 (drop all y>=24 left-side
    // fragments/floating gray pixels), and keep right weapon/launcher overhangs on rows 22..27.
    for (let y = hipLineRow; y <= 23 && y < h; y++) {
      ctx.drawImage(src, 0, y, 14, 1, 0, y, 14, 1);
    }
    for (let y = hipLineRow; y <= 27 && y < h; y++) {
      if (w > 27) ctx.drawImage(src, 27, y, w - 27, 1, 27, y, w - 27, 1);
    }
  }

  // Strip any remaining disconnected floating pixel islands (e.g. stray gray fragments in back_pistol)
  const img = ctx.getImageData(0, 0, w, h);
  const data = img.data;
  const visited = new Uint8Array(w * h);
  let bestComp: number[] = [];

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const start = y * w + x;
      if (visited[start] || data[start * 4 + 3] === 0) continue;
      const stack = [start];
      const comp: number[] = [];
      visited[start] = 1;
      while (stack.length > 0) {
        const idx = stack.pop()!;
        comp.push(idx);
        const cx = idx % w;
        const cy = (idx - cx) / w;
        for (let dy = -1; dy <= 1; dy++) {
          const ny = cy + dy;
          if (ny < 0 || ny >= h) continue;
          for (let dx = -1; dx <= 1; dx++) {
            if (dx === 0 && dy === 0) continue;
            const nx = cx + dx;
            if (nx < 0 || nx >= w) continue;
            const nIdx = ny * w + nx;
            if (!visited[nIdx] && data[nIdx * 4 + 3] > 0) {
              visited[nIdx] = 1;
              stack.push(nIdx);
            }
          }
        }
      }
      if (comp.length > bestComp.length) {
        bestComp = comp;
      }
    }
  }

  if (bestComp.length > 0) {
    const keep = new Uint8Array(w * h);
    for (let i = 0; i < bestComp.length; i++) keep[bestComp[i]] = 1;
    for (let i = 0; i < w * h; i++) {
      if (!keep[i] && data[i * 4 + 3] > 0) {
        data[i * 4 + 3] = 0;
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  return out;
}

/**
 * Slices a horizontal leg sprite sheet into individual crisp 28x11 square-pixel
 * frame bundles using integer nearest-neighbor row sampling (shadow rows excluded).
 */
function bakeLegSheetFrames(
  img: HTMLImageElement | HTMLCanvasElement,
  view: HeroView
): (HeroPoseBundle | null)[] {
  const cfg = COMPOSITE_WALK_CONFIG.glitch;
  const viewCfg = cfg.views[view];
  const cellW = cfg.rawCellW;
  const bakedH = viewCfg.sampleRows.length;
  const frameCount = viewCfg.frames;
  const out: (HeroPoseBundle | null)[] = [];

  for (let i = 0; i < frameCount; i++) {
    const sx = i * cellW;
    const canvas = document.createElement('canvas');
    canvas.width = cellW;
    canvas.height = bakedH;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.imageSmoothingEnabled = false;
      for (let dstY = 0; dstY < bakedH; dstY++) {
        const srcY = viewCfg.sampleRows[dstY];
        ctx.drawImage(img, sx, srcY, cellW, 1, 0, dstY, cellW, 1);
      }
    }
    out.push(buildBundleFromCanvas(canvas, '#FF4FD8'));
  }

  return out;
}

function getPoseDimensions(pose: GlitchPoseKey): { w: number; h: number } {
  if (pose === 'blink-strike' || pose === 'echo') return { w: GLITCH_LUNGE_W, h: GLITCH_FRAME_H };
  if (pose === 'system-crash') return { w: GLITCH_SUPER_W, h: GLITCH_FRAME_H };
  if (pose === 'decoy') return { w: GLITCH_DECOY_SIZE, h: GLITCH_DECOY_SIZE };
  return { w: GLITCH_FRAME_W, h: GLITCH_FRAME_H };
}

// ---------------------------------------------------------------------------
// 8-Direction Snapped Compact One-Handed Sidearm (Strictly Glitch Palette)
// ---------------------------------------------------------------------------
const SIDEARM_PALETTE: Record<string, string> = {
  '#': '#0B1020', // outline
  g: '#4A5568', // gunmetal
  W: '#D7DCE8', // pale silver top slide
  b: '#C9A24A', // brass grip / bolt
  c: '#a78bfa', // silver-violet phase cell
  C: '#e2e8f0', // silver-white muzzle / glint
};

function renderAsciiSidearm(
  rows: readonly string[],
  gripX: number,
  gripY: number,
  muzzleX: number,
  muzzleY: number,
  dirAngle: number,
  mirrorX = false
): GlitchSidearmSprite {
  const h = rows.length;
  const w = rows[0].length;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = false;
    for (let y = 0; y < h; y++) {
      const row = rows[y];
      for (let x = 0; x < w; x++) {
        const ch = row[x];
        const col = SIDEARM_PALETTE[ch];
        if (!col) continue;
        const drawX = mirrorX ? w - 1 - x : x;
        ctx.fillStyle = col;
        ctx.fillRect(drawX, y, 1, 1);
      }
    }
  }
  return {
    canvas,
    gripX: mirrorX ? w - 1 - gripX : gripX,
    gripY,
    muzzleX: mirrorX ? w - 1 - muzzleX : muzzleX,
    muzzleY,
    dirAngle,
  };
}

// E (0 deg): compact futuristic sidearm facing right
const SIDEARM_E_GRID = [
  '.########..',
  '#WWWWWWc#..',
  '#ggggggC##.',
  '#bb###gg#C#',
  '#b#..####..',
  '#b#........',
  '###........',
] as const;

// SE (+45 deg): compact sidearm aimed down-right
const SIDEARM_SE_GRID = [
  '.###......',
  '#bb##.....',
  '#bWW##....',
  '.#ggW##...',
  '..#ggW##..',
  '...#cgg#..',
  '....#gC#..',
  '.....##C#.',
  '......###.',
] as const;

// NE (-45 deg): compact sidearm aimed up-right
const SIDEARM_NE_GRID = [
  '......###.',
  '.....##C#.',
  '....#gC#..',
  '...#cgg#..',
  '..#WWg##..',
  '.#WWg##...',
  '#bgg##....',
  '#bb##.....',
  '.###......',
] as const;

// S (+90 deg): compact sidearm aimed down toward camera
const SIDEARM_S_GRID = [
  '.#####.',
  '#bbbbb#',
  '#WWgg##',
  '#WWcgg#',
  '.#Wgg#.',
  '.#Wgg#.',
  '.#WgC#.',
  '..#C#..',
  '..###..',
] as const;

// N (-90 deg): compact sidearm aimed up away from camera
const SIDEARM_N_GRID = [
  '..###..',
  '..#C#..',
  '.#gC#..',
  '.#gg#..',
  '.#Wc#..',
  '#WWg#..',
  '#bbg##.',
  '#bbbb#.',
  '.#####.',
] as const;

function buildAllSidearms(): GlitchSidearmSprite[] {
  // Order matches ((Math.round(angle / (Math.PI / 4)) % 8) + 8) % 8:
  // 0: E, 1: SE, 2: S, 3: SW, 4: W, 5: NW, 6: N, 7: NE
  const Q = Math.PI / 4;
  return [
    renderAsciiSidearm(SIDEARM_E_GRID, 1, 4, 9, 3, 0, false),
    renderAsciiSidearm(SIDEARM_SE_GRID, 2, 2, 7, 7, Q, false),
    renderAsciiSidearm(SIDEARM_S_GRID, 3, 1, 3, 7, Q * 2, false),
    renderAsciiSidearm(SIDEARM_SE_GRID, 2, 2, 7, 7, Q * 3, true),
    renderAsciiSidearm(SIDEARM_E_GRID, 1, 4, 9, 3, Math.PI, true),
    renderAsciiSidearm(SIDEARM_NE_GRID, 2, 6, 7, 1, -Q * 3, true),
    renderAsciiSidearm(SIDEARM_N_GRID, 3, 7, 3, 1, -Q * 2, false),
    renderAsciiSidearm(SIDEARM_NE_GRID, 2, 6, 7, 1, -Q, false),
  ];
}

export function snapAngleTo8DirIndex(angle: number): number {
  return ((Math.round(angle / (Math.PI / 4)) % 8) + 8) % 8;
}

export function getGlitchSidearm(dirIdx: number): GlitchSidearmSprite {
  if (state.sidearms.length === 0 && typeof document !== 'undefined') {
    state.sidearms = buildAllSidearms();
  }
  const idx = ((Math.floor(dirIdx) % 8) + 8) % 8;
  return state.sidearms[idx];
}

export function loadGlitchSprites(): void {
  if (loadingStarted || typeof window === 'undefined') return;
  loadingStarted = true;

  if (state.sidearms.length === 0) {
    state.sidearms = buildAllSidearms();
  }

  const tasks: Promise<void>[] = [];

  const poseKeys: GlitchPoseKey[] = [
    'idle',
    'run',
    'back-idle',
    'blink-strike',
    'echo',
    'system-crash',
    'decoy',
  ];

  for (const key of poseKeys) {
    const urls = GLITCH_POSE_URLS[key];
    const target = state.poses[key];
    const { w, h } = getPoseDimensions(key);
    const ghostColor = key === 'echo' ? '#5B4B8A' : '#FF4FD8';

    urls.forEach((url, idx) => {
      tasks.push(
        loadImage(url)
          .then((img) => {
            const bundle = buildBundle(img, w, h, ghostColor);
            target[idx] = bundle;
            if (key === 'decoy' && bundle.sprite) {
              state.decoyAlert[idx] = buildDecoyAlertCanvas(bundle.sprite);
            }
          })
          .catch(() => {
            // Keep loading remaining frames; selector falls back gracefully
          })
      );
    });
  }

  const views: HeroView[] = ['front', 'side', 'back'];
  const weapons: HeroWeaponPose[] = ['rifle', 'pistol', 'shotgun', 'launcher', 'lance'];

  for (const view of views) {
    for (const weapon of weapons) {
      tasks.push(
        loadImage(ARMED_URLS[view][weapon])
          .then((img) => {
            registerWeaponVariant('glitch', view, weapon, img);
            const full = buildBundle(img, GLITCH_FRAME_W, GLITCH_FRAME_H);
            state.armed[view][weapon] = full;
            if (full.sprite) {
              const cropped = buildGlitchUpperBodyCanvas(
                full.sprite,
                view,
                COMPOSITE_WALK_CONFIG.glitch.hipLineRow
              );
              state.armedUpper[view][weapon] = buildBundleFromCanvas(cropped, '#FF4FD8');
            }
          })
          .catch(() => {
            // Fallback to idle pose if a single frame fails
          })
      );
    }
  }

  for (const view of views) {
    tasks.push(
      loadImage(GLITCH_LEG_SHEET_URLS[view])
        .then((img) => {
          rawLegSheets[view] = img;
          state.legFrames[view] = bakeLegSheetFrames(img, view);
        })
        .catch(() => {
          // Keep falling back to full armed sprite if a leg sheet fails to load
        })
    );
  }

  Promise.allSettled(tasks).then(() => {
    for (const view of views) {
      finalizeWeaponMask('glitch', view);
    }
    state.ready = Boolean(state.frontIdle[0] || state.armed.front.rifle);
  });
}

export function getGlitchSprites(): GlitchFrameSet {
  return state;
}

export interface GlitchAnimState {
  view: HeroView;
  moving: boolean;
  idlePhase: number;
  walkDist: number; // Distance travelled in world pixels
  lungeFrame: 0 | 1 | 2 | null;
  echoFrame?: 0 | 1 | 2 | null;
  superFrame?: 0 | 1 | 2 | null;
}

export interface GlitchResolvedFrame {
  pose: GlitchPoseKey;
  frameIdx: number;
  bundle: HeroPoseBundle;
  anchorX: number;
  handSocket: { x: number; y: number } | null;
}

export function getGlitchPoseFrame(
  pose: GlitchPoseKey,
  frameIndex = 0,
  skinId: string | null = null
): HeroPoseBundle {
  const fallbackRaw: HeroPoseBundle = state.frontIdle[0] ??
    state.frontIdle[1] ?? {
      sprite: null,
      rim: null,
      flash: null,
      dashGhost: null,
    };
  const fallbackUrl = state.frontIdle[0]
    ? GLITCH_POSE_URLS.idle[0]
    : GLITCH_POSE_URLS.idle[1];
  const group = state.poses[pose];
  if (!group || group.length === 0) {
    return skinGlitchBundle(fallbackRaw, skinId, undefined, fallbackUrl);
  }
  const safeIdx = ((Math.floor(frameIndex) % group.length) + group.length) % group.length;
  if (group[safeIdx]) {
    return skinGlitchBundle(group[safeIdx]!, skinId, undefined, GLITCH_POSE_URLS[pose][safeIdx]);
  }
  if (group[0]) {
    return skinGlitchBundle(group[0]!, skinId, undefined, GLITCH_POSE_URLS[pose][0]);
  }
  return skinGlitchBundle(fallbackRaw, skinId, undefined, fallbackUrl);
}

export function getGlitchDecoyFrame(
  frameIndex = 0,
  skinId: string | null = null
): HeroPoseBundle {
  return getGlitchPoseFrame('decoy', frameIndex, skinId);
}

export function getGlitchDecoyAlertCanvas(frameIndex = 0): HTMLCanvasElement | null {
  const idx = ((Math.floor(frameIndex) % state.decoyAlert.length) + state.decoyAlert.length) % state.decoyAlert.length;
  return state.decoyAlert[idx] ?? state.decoyAlert[0] ?? null;
}

/**
 * Selects the exact Glitch sprite frame + anchor + right-hand weapon socket,
 * stepping idle/ability frames at 8-12 fps and driving the 6-frame run cycle by distance travelled.
 */
export function resolveGlitchFrame(
  anim: GlitchAnimState,
  skinId: string | null = null
): GlitchResolvedFrame {
  if (anim.superFrame !== undefined && anim.superFrame !== null) {
    return {
      pose: 'system-crash',
      frameIdx: anim.superFrame,
      bundle: getGlitchPoseFrame('system-crash', anim.superFrame, skinId),
      anchorX: GLITCH_SUPER_ANCHOR_X,
      handSocket: null,
    };
  }
  if (anim.echoFrame !== undefined && anim.echoFrame !== null) {
    const idx = Math.max(0, Math.min(2, Math.floor(anim.echoFrame)));
    return {
      pose: 'echo',
      frameIdx: idx,
      bundle: getGlitchPoseFrame('echo', idx, skinId),
      anchorX: GLITCH_LUNGE_ANCHOR_X[idx],
      handSocket: null,
    };
  }
  if (anim.lungeFrame !== null) {
    const idx = Math.max(0, Math.min(2, Math.floor(anim.lungeFrame)));
    return {
      pose: 'blink-strike',
      frameIdx: idx,
      bundle: getGlitchPoseFrame('blink-strike', idx, skinId),
      anchorX: GLITCH_LUNGE_ANCHOR_X[idx],
      handSocket: null,
    };
  }

  // Distance-driven 6-frame run cycle when moving (side or back/front fallback)
  if (anim.moving && anim.view !== 'back') {
    const runStep = ((Math.floor(Math.max(0, anim.walkDist) / GLITCH_RUN_STEP_DIST_PX) % 6) + 6) % 6;
    return {
      pose: 'run',
      frameIdx: runStep,
      bundle: getGlitchPoseFrame('run', runStep, skinId),
      anchorX: GLITCH_SIDE_RUN_ANCHOR_X[runStep],
      handSocket: GLITCH_SIDE_RUN_HAND_SOCKET[runStep],
    };
  }

  if (anim.view === 'back') {
    // 8-12 fps stepped toggle when running upward, slower 4-fps breathe when idle
    const step = anim.moving
      ? Math.floor(Math.max(0, anim.walkDist) / 16) % 2
      : Math.floor(anim.idlePhase * 4) % 2;
    return {
      pose: 'back-idle',
      frameIdx: step,
      bundle: getGlitchPoseFrame('back-idle', step, skinId),
      anchorX: GLITCH_VIEW_BODY_ANCHOR_X.back,
      handSocket: GLITCH_IDLE_HAND_SOCKET.back,
    };
  }

  // Front idle: crisp 2-frame stepped animation (zero smooth bob)
  const idleIdx = Math.floor(anim.idlePhase * 4) % 2;
  return {
    pose: 'idle',
    frameIdx: idleIdx,
    bundle: getGlitchPoseFrame('idle', idleIdx, skinId),
    anchorX: GLITCH_VIEW_BODY_ANCHOR_X.front,
    handSocket: GLITCH_IDLE_HAND_SOCKET.front,
  };
}

export function getGlitchFrame(
  anim: GlitchAnimState,
  skinId: string | null = null
): HeroPoseBundle {
  return resolveGlitchFrame(anim, skinId).bundle;
}

export interface GlitchArmedFrameInfo {
  bundle: HeroPoseBundle;
  muzzle: { x: number; y: number };
  anchorX: number;
  originY: number;
}

export function getGlitchArmedFrame(
  weaponPose: HeroWeaponPose,
  view: HeroView,
  skinId: string | null = null
): GlitchArmedFrameInfo {
  let rawBundle: HeroPoseBundle | undefined;
  let resolvedView: HeroView = view;
  let resolvedWeapon: HeroWeaponPose = weaponPose;

  if (state.armed[view][weaponPose]) {
    rawBundle = state.armed[view][weaponPose];
  } else if (state.armed[view].rifle) {
    rawBundle = state.armed[view].rifle;
    resolvedWeapon = 'rifle';
  } else if (state.armed.front[weaponPose]) {
    rawBundle = state.armed.front[weaponPose];
    resolvedView = 'front';
  } else if (state.armed.front.rifle) {
    rawBundle = state.armed.front.rifle;
    resolvedView = 'front';
    resolvedWeapon = 'rifle';
  }

  const bundle = rawBundle
    ? skinGlitchBundle(rawBundle, skinId, resolvedView, ARMED_URLS[resolvedView][resolvedWeapon])
    : getGlitchPoseFrame(view === 'back' ? 'back-idle' : view === 'side' ? 'run' : 'idle', 0, skinId);

  return {
    bundle,
    muzzle: GLITCH_WEAPON_MUZZLE[view][weaponPose],
    anchorX: GLITCH_VIEW_BODY_ANCHOR_X[view],
    originY: GLITCH_ORIGIN_Y,
  };
}

export interface GlitchCompositeWalkFrame {
  upper: HeroPoseBundle;
  legs: HeroPoseBundle;
  upperBobArtPx: number;
  anchorX: number;
  legAnchorX: number;
  hipLineRow: number;
  originY: number;
  muzzle: { x: number; y: number };
  legFrameIdx: number;
}

function getSkinnedUpperBodyBundle(
  weaponPose: HeroWeaponPose,
  view: HeroView,
  skinId: string
): HeroPoseBundle | undefined {
  const resolvedWeapon: HeroWeaponPose = state.armed[view][weaponPose] ? weaponPose : 'rifle';
  const baseFull = state.armed[view][resolvedWeapon];
  if (!baseFull?.sprite) return undefined;

  const cacheKey = `${skinId}|${view}|${resolvedWeapon}`;
  const cached = skinnedUpperBundleCache.get(cacheKey);
  if (cached) return cached;

  const skinnedFull = getSkinnedSprite(
    baseFull.sprite,
    'glitch',
    skinId,
    view,
    ARMED_URLS[view][resolvedWeapon]
  );
  const cropped = buildGlitchUpperBodyCanvas(
    skinnedFull,
    view,
    COMPOSITE_WALK_CONFIG.glitch.hipLineRow
  );
  const baseUpper = state.armedUpper[view][resolvedWeapon];
  const out: HeroPoseBundle = baseUpper
    ? {
        sprite: cropped,
        rim: baseUpper.rim,
        flash: baseUpper.flash,
        dashGhost: baseUpper.dashGhost,
      }
    : buildBundleFromCanvas(cropped, '#FF4FD8');
  skinnedUpperBundleCache.set(cacheKey, out);
  return out;
}

function getSkinnedLegFrames(
  view: HeroView,
  skinId: string
): (HeroPoseBundle | null)[] | null {
  const rawImg = rawLegSheets[view];
  if (!rawImg) return null;
  const cacheKey = `${skinId}|${view}`;
  const cached = skinnedLegFramesCache.get(cacheKey);
  if (cached) return cached;

  const skinnedSheet = getSkinnedSprite(
    rawImg,
    'glitch',
    skinId,
    undefined,
    GLITCH_LEG_SHEET_URLS[view]
  );
  const baked = bakeLegSheetFrames(skinnedSheet, view);
  skinnedLegFramesCache.set(cacheKey, baked);
  return baked;
}

/**
 * Returns the composited moving frame (cropped upper body + separate leg frame)
 * driven by distance travelled. Returns null until both assets finish loading so
 * callers fall back cleanly to the standing full sprite.
 */
export function getGlitchCompositeWalkFrame(
  weaponPose: HeroWeaponPose,
  view: HeroView,
  walkDist: number,
  skinId: string | null = null
): GlitchCompositeWalkFrame | null {
  const cfg = COMPOSITE_WALK_CONFIG.glitch;
  const viewCfg = cfg.views[view];
  const useSkin = Boolean(skinId && getSkinMap('glitch', skinId));
  const legList = useSkin && skinId
    ? getSkinnedLegFrames(view, skinId) ?? state.legFrames[view]
    : state.legFrames[view];
  const upper = useSkin && skinId
    ? getSkinnedUpperBodyBundle(weaponPose, view, skinId)
    : state.armedUpper[view][weaponPose] ?? state.armedUpper[view].rifle;

  if (!upper?.sprite || !legList || legList.length === 0) return null;

  const frameIdx =
    ((Math.floor(Math.max(0, walkDist) / cfg.strideDistPx) % viewCfg.frames) +
      viewCfg.frames) %
    viewCfg.frames;
  const legs = legList[frameIdx];
  if (!legs?.sprite) return null;

  return {
    upper,
    legs,
    upperBobArtPx: viewCfg.bobArtPx[frameIdx] ?? 0,
    anchorX: GLITCH_VIEW_BODY_ANCHOR_X[view],
    legAnchorX: cfg.legAnchor.x,
    hipLineRow: cfg.hipLineRow,
    originY: GLITCH_ORIGIN_Y,
    muzzle: GLITCH_WEAPON_MUZZLE[view][weaponPose],
    legFrameIdx: frameIdx,
  };
}

/**
 * Dev-only crisp integer-pixel seam overlay showing the hip line and leg anchor.
 */
export function drawGlitchLegSeamDebug(
  ctx: CanvasRenderingContext2D,
  hipLineRow: number,
  originY: number,
  scale: number,
  upperBobArtPx: number
): void {
  const seamY = Math.round((hipLineRow - originY) * scale);
  const bobY = Math.round(upperBobArtPx * scale);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.shadowBlur = 0;
  // Horizontal hip line (cyan)
  ctx.fillStyle = '#0B1020';
  ctx.fillRect(-20, seamY - 1, 40, 3);
  ctx.fillStyle = '#22d3ee';
  ctx.fillRect(-19, seamY, 38, 1);
  // Bobbed upper-body line indicator when shifted by -1 art px
  if (bobY !== 0) {
    ctx.fillStyle = '#ff4fd8';
    ctx.fillRect(-12, seamY + bobY, 24, 1);
  }
  // Leg anchor crosshair (gold)
  ctx.fillStyle = '#0B1020';
  ctx.fillRect(-1, seamY - 4, 3, 9);
  ctx.fillRect(-4, seamY - 1, 9, 3);
  ctx.fillStyle = '#fde68a';
  ctx.fillRect(0, seamY - 3, 1, 7);
  ctx.fillRect(-3, seamY, 7, 1);
  ctx.restore();
}

export function getGlitchPortraitUrl(): string {
  return armedFrontPistolUrl;
}

