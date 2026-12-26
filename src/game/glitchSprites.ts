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
  sidearms: [],
  ready: false,
};

let loadingStarted = false;
const crashedEnemyCache = new WeakMap<HTMLCanvasElement, HTMLCanvasElement>();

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
  c: '#3FE0E0', // cyan battery cell
  C: '#C0FBFF', // cyan muzzle / glint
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
            state.armed[view][weapon] = buildBundle(img, GLITCH_FRAME_W, GLITCH_FRAME_H);
          })
          .catch(() => {
            // Fallback to idle pose if a single frame fails
          })
      );
    }
  }

  Promise.allSettled(tasks).then(() => {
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

export function getGlitchPoseFrame(pose: GlitchPoseKey, frameIndex = 0): HeroPoseBundle {
  const fallback: HeroPoseBundle = state.frontIdle[0] ??
    state.frontIdle[1] ?? {
      sprite: null,
      rim: null,
      flash: null,
      dashGhost: null,
    };
  const group = state.poses[pose];
  if (!group || group.length === 0) return fallback;
  const safeIdx = ((Math.floor(frameIndex) % group.length) + group.length) % group.length;
  return group[safeIdx] ?? group[0] ?? fallback;
}

export function getGlitchDecoyFrame(frameIndex = 0): HeroPoseBundle {
  return getGlitchPoseFrame('decoy', frameIndex);
}

export function getGlitchDecoyAlertCanvas(frameIndex = 0): HTMLCanvasElement | null {
  const idx = ((Math.floor(frameIndex) % state.decoyAlert.length) + state.decoyAlert.length) % state.decoyAlert.length;
  return state.decoyAlert[idx] ?? state.decoyAlert[0] ?? null;
}

/**
 * Selects the exact Glitch sprite frame + anchor + right-hand weapon socket,
 * stepping idle/ability frames at 8-12 fps and driving the 6-frame run cycle by distance travelled.
 */
export function resolveGlitchFrame(anim: GlitchAnimState): GlitchResolvedFrame {
  if (anim.superFrame !== undefined && anim.superFrame !== null) {
    return {
      pose: 'system-crash',
      frameIdx: anim.superFrame,
      bundle: getGlitchPoseFrame('system-crash', anim.superFrame),
      anchorX: GLITCH_SUPER_ANCHOR_X,
      handSocket: null,
    };
  }
  if (anim.echoFrame !== undefined && anim.echoFrame !== null) {
    const idx = Math.max(0, Math.min(2, Math.floor(anim.echoFrame)));
    return {
      pose: 'echo',
      frameIdx: idx,
      bundle: getGlitchPoseFrame('echo', idx),
      anchorX: GLITCH_LUNGE_ANCHOR_X[idx],
      handSocket: null,
    };
  }
  if (anim.lungeFrame !== null) {
    const idx = Math.max(0, Math.min(2, Math.floor(anim.lungeFrame)));
    return {
      pose: 'blink-strike',
      frameIdx: idx,
      bundle: getGlitchPoseFrame('blink-strike', idx),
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
      bundle: getGlitchPoseFrame('run', runStep),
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
      bundle: getGlitchPoseFrame('back-idle', step),
      anchorX: GLITCH_VIEW_BODY_ANCHOR_X.back,
      handSocket: GLITCH_IDLE_HAND_SOCKET.back,
    };
  }

  // Front idle: crisp 2-frame stepped animation (zero smooth bob)
  const idleIdx = Math.floor(anim.idlePhase * 4) % 2;
  return {
    pose: 'idle',
    frameIdx: idleIdx,
    bundle: getGlitchPoseFrame('idle', idleIdx),
    anchorX: GLITCH_VIEW_BODY_ANCHOR_X.front,
    handSocket: GLITCH_IDLE_HAND_SOCKET.front,
  };
}

export function getGlitchFrame(anim: GlitchAnimState): HeroPoseBundle {
  return resolveGlitchFrame(anim).bundle;
}

export interface GlitchArmedFrameInfo {
  bundle: HeroPoseBundle;
  muzzle: { x: number; y: number };
  anchorX: number;
  originY: number;
}

export function getGlitchArmedFrame(
  weaponPose: HeroWeaponPose,
  view: HeroView
): GlitchArmedFrameInfo {
  const bundle =
    state.armed[view][weaponPose] ??
    state.armed[view].rifle ??
    state.armed.front[weaponPose] ??
    state.armed.front.rifle ??
    getGlitchPoseFrame(view === 'back' ? 'back-idle' : view === 'side' ? 'run' : 'idle', 0);

  return {
    bundle,
    muzzle: GLITCH_WEAPON_MUZZLE[view][weaponPose],
    anchorX: GLITCH_VIEW_BODY_ANCHOR_X[view],
    originY: GLITCH_ORIGIN_Y,
  };
}

export function getGlitchPortraitUrl(): string {
  return armedFrontPistolUrl;
}
