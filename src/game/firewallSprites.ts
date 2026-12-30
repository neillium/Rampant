import backIdle0Url from '../assets/images/firewall_px_back_idle_0.png';
import backIdle1Url from '../assets/images/firewall_px_back_idle_1.png';
import frontIdle0Url from '../assets/images/firewall_px_front_idle_0.png';
import frontIdle1Url from '../assets/images/firewall_px_front_idle_1.png';
import frontShield0Url from '../assets/images/firewall_px_front_shield_0.png';
import frontShield1Url from '../assets/images/firewall_px_front_shield_1.png';
import sideSlam0Url from '../assets/images/firewall_px_side_slam_0.png';
import sideSlam1Url from '../assets/images/firewall_px_side_slam_1.png';
import sideSlam2Url from '../assets/images/firewall_px_side_slam_2.png';
import sideWalk0Url from '../assets/images/firewall_px_side_walk_0.png';
import sideWalk1Url from '../assets/images/firewall_px_side_walk_1.png';
import sideWalk2Url from '../assets/images/firewall_px_side_walk_2.png';
import sideWalk3Url from '../assets/images/firewall_px_side_walk_3.png';

// Baked armed sprites (all 5 weapons × front, side, shield, back) matching Conduit's architecture
import armedFrontRifleUrl from '../assets/images/firewall_px_front_rifle.png';
import armedSideRifleUrl from '../assets/images/firewall_px_side_rifle.png';
import armedSide1RifleUrl from '../assets/images/firewall_px_side1_rifle.png';
import armedShieldRifleUrl from '../assets/images/firewall_px_shield_rifle.png';
import armedBackRifleUrl from '../assets/images/firewall_px_back_rifle.png';

import armedFrontPistolUrl from '../assets/images/firewall_px_front_pistol.png';
import armedSidePistolUrl from '../assets/images/firewall_px_side_pistol.png';
import armedShieldPistolUrl from '../assets/images/firewall_px_shield_pistol.png';
import armedBackPistolUrl from '../assets/images/firewall_px_back_pistol.png';

import armedFrontShotgunUrl from '../assets/images/firewall_px_front_shotgun.png';
import armedSideShotgunUrl from '../assets/images/firewall_px_side_shotgun.png';
import armedSide1ShotgunUrl from '../assets/images/firewall_px_side1_shotgun.png';
import armedShieldShotgunUrl from '../assets/images/firewall_px_shield_shotgun.png';
import armedBackShotgunUrl from '../assets/images/firewall_px_back_shotgun.png';

import armedFrontLauncherUrl from '../assets/images/firewall_px_front_launcher.png';
import armedSideLauncherUrl from '../assets/images/firewall_px_side_launcher.png';
import armedSide1LauncherUrl from '../assets/images/firewall_px_side1_launcher.png';
import armedShieldLauncherUrl from '../assets/images/firewall_px_shield_launcher.png';
import armedBackLauncherUrl from '../assets/images/firewall_px_back_launcher.png';

import armedFrontLanceUrl from '../assets/images/firewall_px_front_lance.png';
import armedSideLanceUrl from '../assets/images/firewall_px_side_lance.png';
import armedShieldLanceUrl from '../assets/images/firewall_px_shield_lance.png';
import armedBackLanceUrl from '../assets/images/firewall_px_back_lance.png';

import { HERO_PIXEL_SCALE, type HeroPoseBundle, type HeroView, type HeroWeaponPose } from './heroSprites';
import {
  finalizeWeaponMask,
  getSkinMap,
  getSkinnedSprite,
  registerWeaponVariant,
  subscribeSkinMasksReady,
} from './characterSkins';

export type FirewallPoseKey = 'idle' | 'shield-up' | 'walk' | 'melee-slam' | 'back-idle';
export type FirewallArmedViewKey = HeroView | 'shield';

/**
 * Integer nearest-neighbor scale matching ARENA_ART_PIXEL_SIZE (2) and Conduit's HERO_PIXEL_SCALE.
 */
export const FIREWALL_PIXEL_SCALE = HERO_PIXEL_SCALE;

// Base unarmed / slam frame geometry (60x38, baseline at row 36, body center at x=30)
export const FIREWALL_FRAME_W = 60;
export const FIREWALL_FRAME_H = 38;
export const FIREWALL_BODY_ANCHOR_X = 30;
export const FIREWALL_GROUND_OFFSET_PX = 2; // rows from bottom of 38px canvas to feet baseline

// Baked armed sprite frame geometry (64x38, baseline at row 36, helmet/body center at x=28)
export const FIREWALL_ARMED_W = 64;
export const FIREWALL_ARMED_H = 38;
export const FIREWALL_ARMED_ANCHOR_X = 28;
export const FIREWALL_ARMED_ORIGIN_Y = 28; // art row aligned with local y=0 (baseline y=36 -> local y=+8)

/**
 * Per-view horizontal body center anchor matching HERO_VIEW_BODY_ANCHOR_X (used for slam/fallback).
 */
export const FIREWALL_VIEW_BODY_ANCHOR_X: Record<HeroView, number> = {
  front: FIREWALL_BODY_ANCHOR_X,
  side: FIREWALL_BODY_ANCHOR_X,
  back: FIREWALL_BODY_ANCHOR_X,
};

/**
 * Exact verified barrel-tip art coordinates inside each 64x38 baked armed sprite.
 */
export const FIREWALL_ARMED_MUZZLE: Record<
  FirewallArmedViewKey,
  Record<HeroWeaponPose, { x: number; y: number }>
> = {
  front: {
    rifle: { x: 50, y: 18 },
    pistol: { x: 46, y: 14 },
    shotgun: { x: 48, y: 20 },
    launcher: { x: 51, y: 20 },
    lance: { x: 51, y: 22 },
  },
  side: {
    rifle: { x: 52, y: 17 },
    pistol: { x: 48, y: 14 },
    shotgun: { x: 51, y: 18 },
    launcher: { x: 53, y: 19 },
    lance: { x: 57, y: 21 },
  },
  shield: {
    rifle: { x: 49, y: 18 },
    pistol: { x: 46, y: 14 },
    shotgun: { x: 48, y: 20 },
    launcher: { x: 50, y: 20 },
    lance: { x: 51, y: 22 },
  },
  back: {
    rifle: { x: 7, y: 17 },
    pistol: { x: 9, y: 14 },
    shotgun: { x: 7, y: 19 },
    launcher: { x: 8, y: 22 },
    lance: { x: 10, y: 22 },
  },
};

export const FIREWALL_POSE_URLS: Record<FirewallPoseKey, readonly string[]> = {
  idle: [frontIdle0Url, frontIdle1Url],
  'shield-up': [frontShield0Url, frontShield1Url],
  walk: [sideWalk0Url, sideWalk1Url, sideWalk2Url, sideWalk3Url],
  'melee-slam': [sideSlam0Url, sideSlam1Url, sideSlam2Url],
  'back-idle': [backIdle0Url, backIdle1Url],
};

export const FIREWALL_FRONT_IDLE_URLS = FIREWALL_POSE_URLS.idle;

const ARMED_URLS: Record<FirewallArmedViewKey, Record<HeroWeaponPose, string>> = {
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
  shield: {
    rifle: armedShieldRifleUrl,
    pistol: armedShieldPistolUrl,
    shotgun: armedShieldShotgunUrl,
    launcher: armedShieldLauncherUrl,
    lance: armedShieldLanceUrl,
  },
  back: {
    rifle: armedBackRifleUrl,
    pistol: armedBackPistolUrl,
    shotgun: armedBackShotgunUrl,
    launcher: armedBackLauncherUrl,
    lance: armedBackLanceUrl,
  },
};

const ARMED_SIDE1_URLS: Partial<Record<HeroWeaponPose, string>> = {
  rifle: armedSide1RifleUrl,
  shotgun: armedSide1ShotgunUrl,
  launcher: armedSide1LauncherUrl,
};

export interface FirewallFrameSet {
  poses: Partial<Record<FirewallPoseKey, (HeroPoseBundle | null)[]>>;
  frontIdle: (HeroPoseBundle | null)[];
  frontShield: (HeroPoseBundle | null)[];
  sideWalk: (HeroPoseBundle | null)[];
  sideSlam: (HeroPoseBundle | null)[];
  backIdle: (HeroPoseBundle | null)[];
  armed: Record<FirewallArmedViewKey, Partial<Record<HeroWeaponPose, HeroPoseBundle>>>;
  armedSide1: Partial<Record<HeroWeaponPose, HeroPoseBundle>>;
  ready: boolean;
}

const frontIdle: (HeroPoseBundle | null)[] = [null, null];
const frontShield: (HeroPoseBundle | null)[] = [null, null];
const sideWalk: (HeroPoseBundle | null)[] = [null, null, null, null];
const sideSlam: (HeroPoseBundle | null)[] = [null, null, null];
const backIdle: (HeroPoseBundle | null)[] = [null, null];

const state: FirewallFrameSet = {
  poses: {
    idle: frontIdle,
    'shield-up': frontShield,
    walk: sideWalk,
    'melee-slam': sideSlam,
    'back-idle': backIdle,
  },
  frontIdle,
  frontShield,
  sideWalk,
  sideSlam,
  backIdle,
  armed: {
    front: {},
    side: {},
    shield: {},
    back: {},
  },
  armedSide1: {},
  ready: false,
};

let loadingStarted = false;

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

/**
 * Solid-tinted flash/ghost silhouette matching heroSprites.ts (no white rim/halo).
 */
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

function buildBundle(img: HTMLImageElement, fallbackW = FIREWALL_FRAME_W, fallbackH = FIREWALL_FRAME_H): HeroPoseBundle {
  const sprite = toPixelCanvas(img, fallbackW, fallbackH);
  return {
    sprite,
    rim: null, // No white rim/halo; crisp #0B1020 outline is baked into the pixel art itself
    flash: buildFlashSprite(sprite, '#f87171'),
    dashGhost: buildFlashSprite(sprite, '#3FE0E0'),
  };
}

const skinnedBundleCache = new Map<string, HeroPoseBundle>();

subscribeSkinMasksReady(() => {
  skinnedBundleCache.clear();
});

function skinFirewallBundle(
  base: HeroPoseBundle,
  skinId: string | null | undefined,
  weaponKey: string | undefined,
  sourceUrl: string
): HeroPoseBundle {
  if (!skinId || !base.sprite || !getSkinMap('firewall', skinId)) {
    return base;
  }
  const cacheKey = `${skinId}|${weaponKey ?? ''}|${sourceUrl}`;
  const cached = skinnedBundleCache.get(cacheKey);
  if (cached) return cached;

  const skinnedSprite = getSkinnedSprite(base.sprite, 'firewall', skinId, weaponKey, sourceUrl);
  const out: HeroPoseBundle = {
    sprite: skinnedSprite,
    rim: base.rim,
    flash: base.flash,
    dashGhost: base.dashGhost,
  };
  skinnedBundleCache.set(cacheKey, out);
  return out;
}

export function loadFirewallSprites(): void {
  if (loadingStarted || typeof window === 'undefined') return;
  loadingStarted = true;

  const tasks: Promise<void>[] = [];

  // Load unarmed/slam/portrait fallback base frames
  const poseKeys: FirewallPoseKey[] = ['idle', 'shield-up', 'walk', 'melee-slam', 'back-idle'];
  for (const key of poseKeys) {
    const urls = FIREWALL_POSE_URLS[key];
    const target = state.poses[key];
    if (!target) continue;
    urls.forEach((url, idx) => {
      tasks.push(
        loadImage(url)
          .then((img) => {
            target[idx] = buildBundle(img, FIREWALL_FRAME_W, FIREWALL_FRAME_H);
          })
          .catch(() => {
            // Keep loading remaining frames; selector falls back to idle[0]
          })
      );
    });
  }

  // Load all 20 baked armed frames (5 weapons × 4 views)
  const armedViews: FirewallArmedViewKey[] = ['front', 'side', 'shield', 'back'];
  const weaponKeys: HeroWeaponPose[] = ['rifle', 'pistol', 'shotgun', 'launcher', 'lance'];
  for (const vKey of armedViews) {
    for (const wKey of weaponKeys) {
      tasks.push(
        loadImage(ARMED_URLS[vKey][wKey])
          .then((img) => {
            registerWeaponVariant('firewall', vKey, wKey, img);
            state.armed[vKey][wKey] = buildBundle(img, FIREWALL_ARMED_W, FIREWALL_ARMED_H);
          })
          .catch(() => {
            // Selector falls back to base pose cleanly
          })
      );
    }
  }

  // Load 3 bonus opposite-stride side walk frames
  for (const wKey of ['rifle', 'shotgun', 'launcher'] as HeroWeaponPose[]) {
    const url = ARMED_SIDE1_URLS[wKey];
    if (!url) continue;
    tasks.push(
      loadImage(url)
        .then((img) => {
          registerWeaponVariant('firewall', 'side1', wKey, img);
          state.armedSide1[wKey] = buildBundle(img, FIREWALL_ARMED_W, FIREWALL_ARMED_H);
        })
        .catch(() => {
          // Optional second stride frame
        })
    );
  }

  Promise.allSettled(tasks).then(() => {
    for (const vKey of armedViews) {
      finalizeWeaponMask('firewall', vKey);
    }
    finalizeWeaponMask('firewall', 'side1');
    state.ready = Boolean(state.armed.front.rifle || state.frontIdle[0]);
  });
}

export function getFirewallSprites(): FirewallFrameSet {
  return state;
}

export interface FirewallAnimState {
  view: HeroView;
  moving: boolean;
  idlePhase: number; // continuous seconds
  stridePhase: number; // continuous radians
  shieldUp: boolean;
  slamFrame: 0 | 1 | 2 | null; // 0 = wind-up, 1 = mid-air lunge, 2 = ground slam
}

/**
 * Selects a specific base frame bundle (used for melee-slam and fallback).
 */
export function getFirewallPoseFrame(
  pose: FirewallPoseKey,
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
    ? FIREWALL_POSE_URLS.idle[0]
    : FIREWALL_POSE_URLS.idle[1];
  const group = state.poses[pose];
  if (!group || group.length === 0) {
    return skinFirewallBundle(fallbackRaw, skinId, undefined, fallbackUrl);
  }
  const safeIdx = ((Math.floor(frameIndex) % group.length) + group.length) % group.length;
  if (group[safeIdx]) {
    return skinFirewallBundle(group[safeIdx]!, skinId, undefined, FIREWALL_POSE_URLS[pose][safeIdx]);
  }
  if (group[0]) {
    return skinFirewallBundle(group[0]!, skinId, undefined, FIREWALL_POSE_URLS[pose][0]);
  }
  return skinFirewallBundle(fallbackRaw, skinId, undefined, fallbackUrl);
}

export function getFirewallFrame(
  anim: FirewallAnimState,
  skinId: string | null = null
): HeroPoseBundle {
  if (anim.slamFrame !== null) {
    return getFirewallPoseFrame('melee-slam', anim.slamFrame, skinId);
  }

  if (anim.shieldUp && anim.view !== 'back') {
    const idx = Math.floor(anim.idlePhase / 0.35) % 2;
    return getFirewallPoseFrame('shield-up', idx, skinId);
  }

  if (anim.view === 'back') {
    const idx = Math.floor(anim.idlePhase / (anim.moving ? 0.24 : 0.72)) % 2;
    return getFirewallPoseFrame('back-idle', idx, skinId);
  }

  if (anim.view === 'side' && anim.moving) {
    const step = Math.floor(((((anim.stridePhase / (Math.PI * 2)) % 1) + 1) % 1) * 4) % 4;
    return getFirewallPoseFrame('walk', step, skinId);
  }

  const idleIdx = Math.floor(anim.idlePhase / 0.78) % 2;
  return getFirewallPoseFrame('idle', idleIdx, skinId);
}

export interface FirewallArmedFrameInfo {
  bundle: HeroPoseBundle;
  muzzle: { x: number; y: number };
  anchorX: number;
  originY: number;
}

/**
 * Returns the baked armed sprite bundle + exact barrel-tip art coordinates for the
 * given weapon, view, shield-up state, and walk stride phase (matching Conduit).
 */
export function getFirewallArmedFrame(
  weaponPose: HeroWeaponPose,
  view: HeroView,
  shieldUp: boolean,
  moving: boolean,
  stridePhase: number,
  skinId: string | null = null
): FirewallArmedFrameInfo {
  const armedView: FirewallArmedViewKey =
    shieldUp && view !== 'back' ? 'shield' : view;
  const useAltStride =
    armedView === 'side' &&
    moving &&
    Math.floor(((((stridePhase / (Math.PI * 2)) % 1) + 1) % 1) * 2) === 1;

  let bundle: HeroPoseBundle | undefined;
  let sourceUrl: string | undefined;
  let maskViewKey: string | undefined = armedView;

  if (useAltStride && state.armedSide1[weaponPose]) {
    bundle = state.armedSide1[weaponPose];
    sourceUrl = ARMED_SIDE1_URLS[weaponPose];
    maskViewKey = 'side1';
  } else if (state.armed[armedView][weaponPose]) {
    bundle = state.armed[armedView][weaponPose];
    sourceUrl = ARMED_URLS[armedView][weaponPose];
  } else if (state.armed[armedView].rifle) {
    bundle = state.armed[armedView].rifle;
    sourceUrl = ARMED_URLS[armedView].rifle;
  } else if (state.armed.front[weaponPose]) {
    bundle = state.armed.front[weaponPose];
    sourceUrl = ARMED_URLS.front[weaponPose];
    maskViewKey = 'front';
  } else if (state.armed.front.rifle) {
    bundle = state.armed.front.rifle;
    sourceUrl = ARMED_URLS.front.rifle;
    maskViewKey = 'front';
  }

  const resolvedBundle =
    bundle && sourceUrl
      ? skinFirewallBundle(bundle, skinId, maskViewKey, sourceUrl)
      : getFirewallPoseFrame(
          view === 'back' ? 'back-idle' : shieldUp ? 'shield-up' : 'idle',
          0,
          skinId
        );

  return {
    bundle: resolvedBundle,
    muzzle: FIREWALL_ARMED_MUZZLE[armedView][weaponPose],
    anchorX: resolvedBundle.sprite?.width === FIREWALL_ARMED_W ? FIREWALL_ARMED_ANCHOR_X : FIREWALL_BODY_ANCHOR_X,
    originY: FIREWALL_ARMED_ORIGIN_Y,
  };
}

/**
 * Compatibility helper matching getHeroPoseBundle signature.
 */
export function getFirewallPoseBundle(
  pose: HeroWeaponPose,
  view: HeroView = 'front',
  skinId: string | null = null
): HeroPoseBundle {
  const armed = state.armed[view][pose];
  if (armed) {
    return skinFirewallBundle(armed, skinId, view, ARMED_URLS[view][pose]);
  }
  return getFirewallPoseFrame(view === 'back' ? 'back-idle' : view === 'side' ? 'walk' : 'idle', 0, skinId);
}

export function getFirewallCastBundle(skinId: string | null = null): HeroPoseBundle {
  const shieldRifle = state.armed.shield.rifle;
  if (shieldRifle) {
    return skinFirewallBundle(shieldRifle, skinId, 'shield', ARMED_URLS.shield.rifle);
  }
  return getFirewallPoseFrame('shield-up', 0, skinId);
}

export function getFirewallPortraitUrl(): string {
  return armedFrontRifleUrl;
}

export function getFirewallPortraitDataUrl(): string {
  return armedFrontRifleUrl;
}
