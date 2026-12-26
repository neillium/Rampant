import frontRifleUrl from '../assets/images/compiler_px_front_rifle.png';
import frontPistolUrl from '../assets/images/compiler_px_front_pistol.png';
import frontShotgunUrl from '../assets/images/compiler_px_front_shotgun.png';
import frontLauncherUrl from '../assets/images/compiler_px_front_launcher.png';
import frontLanceUrl from '../assets/images/compiler_px_front_lance.png';

import sideRifleUrl from '../assets/images/compiler_px_side_rifle.png';
import sidePistolUrl from '../assets/images/compiler_px_side_pistol.png';
import sideShotgunUrl from '../assets/images/compiler_px_side_shotgun.png';
import sideLauncherUrl from '../assets/images/compiler_px_side_launcher.png';
import sideLanceUrl from '../assets/images/compiler_px_side_lance.png';

import backRifleUrl from '../assets/images/compiler_px_back_rifle.png';
import backPistolUrl from '../assets/images/compiler_px_back_pistol.png';
import backShotgunUrl from '../assets/images/compiler_px_back_shotgun.png';
import backLauncherUrl from '../assets/images/compiler_px_back_launcher.png';
import backLanceUrl from '../assets/images/compiler_px_back_lance.png';

import cast0Url from '../assets/images/compiler_px_cast_0.png';
import cast1Url from '../assets/images/compiler_px_cast_1.png';
import cast2Url from '../assets/images/compiler_px_cast_2.png';

import droneHover0Url from '../assets/images/compiler_px_drone_hover_0.png';
import droneHover1Url from '../assets/images/compiler_px_drone_hover_1.png';
import droneHover2Url from '../assets/images/compiler_px_drone_hover_2.png';
import droneHover3Url from '../assets/images/compiler_px_drone_hover_3.png';

import droneFire0Url from '../assets/images/compiler_px_drone_fire_0.png';
import droneFire1Url from '../assets/images/compiler_px_drone_fire_1.png';

import ghostDrone0Url from '../assets/images/compiler_px_ghost_drone_0.png';
import ghostDrone1Url from '../assets/images/compiler_px_ghost_drone_1.png';
import ghostDrone2Url from '../assets/images/compiler_px_ghost_drone_2.png';
import ghostDrone3Url from '../assets/images/compiler_px_ghost_drone_3.png';

import fusedArray0Url from '../assets/images/compiler_px_fused_array_0.png';
import fusedArray1Url from '../assets/images/compiler_px_fused_array_1.png';
import fusedArray2Url from '../assets/images/compiler_px_fused_array_2.png';

import {
  HERO_PIXEL_SCALE,
  type HeroPoseBundle,
  type HeroView,
  type HeroWeaponPose,
} from './heroSprites';

export const COMPILER_PIXEL_SCALE = HERO_PIXEL_SCALE;
export const COMPILER_FRAME_W = 48;
export const COMPILER_FRAME_H = 48;
export const COMPILER_ANCHOR_X = 24;
export const COMPILER_ORIGIN_Y = 34; // Grounded baseline anchor

export const COMPILER_ARMED_MUZZLE: Record<
  HeroView,
  Record<HeroWeaponPose, { x: number; y: number }>
> = {
  front: {
    rifle: { x: 42, y: 28 },
    pistol: { x: 38, y: 26 },
    shotgun: { x: 40, y: 28 },
    launcher: { x: 35, y: 23 },
    lance: { x: 45, y: 26 },
  },
  side: {
    rifle: { x: 42, y: 24 },
    pistol: { x: 39, y: 24 },
    shotgun: { x: 41, y: 24 },
    launcher: { x: 33, y: 24 },
    lance: { x: 46, y: 24 },
  },
  back: {
    rifle: { x: 5, y: 17 },
    pistol: { x: 9, y: 17 },
    shotgun: { x: 6, y: 18 },
    launcher: { x: 12, y: 18 },
    lance: { x: 2, y: 16 },
  },
};

const ARMED_URLS: Record<HeroView, Record<HeroWeaponPose, string>> = {
  front: {
    rifle: frontRifleUrl,
    pistol: frontPistolUrl,
    shotgun: frontShotgunUrl,
    launcher: frontLauncherUrl,
    lance: frontLanceUrl,
  },
  side: {
    rifle: sideRifleUrl,
    pistol: sidePistolUrl,
    shotgun: sideShotgunUrl,
    launcher: sideLauncherUrl,
    lance: sideLanceUrl,
  },
  back: {
    rifle: backRifleUrl,
    pistol: backPistolUrl,
    shotgun: backShotgunUrl,
    launcher: backLauncherUrl,
    lance: backLanceUrl,
  },
};

const CAST_URLS = [cast0Url, cast1Url, cast2Url];
const DRONE_HOVER_URLS = [droneHover0Url, droneHover1Url, droneHover2Url, droneHover3Url];
const DRONE_FIRE_URLS = [droneFire0Url, droneFire1Url];
const GHOST_DRONE_URLS = [ghostDrone0Url, ghostDrone1Url, ghostDrone2Url, ghostDrone3Url];
const FUSED_ARRAY_URLS = [fusedArray0Url, fusedArray1Url, fusedArray2Url];

export interface CompilerSpriteSet {
  armed: Record<HeroView, Partial<Record<HeroWeaponPose, HeroPoseBundle>>>;
  cast: HeroPoseBundle[];
  droneHover: HeroPoseBundle[];
  droneFire: HeroPoseBundle[];
  ghostDrone: HeroPoseBundle[];
  fusedArray: HeroPoseBundle[];
  ready: boolean;
}

const spriteState: CompilerSpriteSet = {
  armed: { front: {}, side: {}, back: {} },
  cast: [],
  droneHover: [],
  droneFire: [],
  ghostDrone: [],
  fusedArray: [],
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

function toPixelCanvas(img: HTMLImageElement): HTMLCanvasElement {
  const w = Math.max(1, img.naturalWidth || COMPILER_FRAME_W);
  const h = Math.max(1, img.naturalHeight || COMPILER_FRAME_H);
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

function buildFlashSprite(src: HTMLCanvasElement, color = '#f87171'): HTMLCanvasElement {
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

function buildPoseBundle(img: HTMLImageElement): HeroPoseBundle {
  const sprite = toPixelCanvas(img);
  return {
    sprite,
    rim: null,
    flash: buildFlashSprite(sprite, '#f87171'),
    dashGhost: buildFlashSprite(sprite, '#3fe0e0'),
  };
}

export function loadCompilerSprites(): void {
  if (loadingStarted || typeof window === 'undefined') return;
  loadingStarted = true;

  const views: HeroView[] = ['front', 'side', 'back'];
  const poses: HeroWeaponPose[] = ['rifle', 'pistol', 'shotgun', 'launcher', 'lance'];
  const tasks: Promise<void>[] = [];

  for (const view of views) {
    for (const pose of poses) {
      tasks.push(
        loadImage(ARMED_URLS[view][pose])
          .then((img) => {
            spriteState.armed[view][pose] = buildPoseBundle(img);
          })
          .catch(() => {})
      );
    }
  }

  for (let i = 0; i < CAST_URLS.length; i++) {
    tasks.push(
      loadImage(CAST_URLS[i])
        .then((img) => {
          spriteState.cast[i] = buildPoseBundle(img);
        })
        .catch(() => {})
    );
  }

  for (let i = 0; i < DRONE_HOVER_URLS.length; i++) {
    tasks.push(
      loadImage(DRONE_HOVER_URLS[i])
        .then((img) => {
          spriteState.droneHover[i] = buildPoseBundle(img);
        })
        .catch(() => {})
    );
  }

  for (let i = 0; i < DRONE_FIRE_URLS.length; i++) {
    tasks.push(
      loadImage(DRONE_FIRE_URLS[i])
        .then((img) => {
          spriteState.droneFire[i] = buildPoseBundle(img);
        })
        .catch(() => {})
    );
  }

  for (let i = 0; i < GHOST_DRONE_URLS.length; i++) {
    tasks.push(
      loadImage(GHOST_DRONE_URLS[i])
        .then((img) => {
          spriteState.ghostDrone[i] = buildPoseBundle(img);
        })
        .catch(() => {})
    );
  }

  for (let i = 0; i < FUSED_ARRAY_URLS.length; i++) {
    tasks.push(
      loadImage(FUSED_ARRAY_URLS[i])
        .then((img) => {
          spriteState.fusedArray[i] = buildPoseBundle(img);
        })
        .catch(() => {})
    );
  }

  Promise.all(tasks).then(() => {
    spriteState.ready = true;
  });
}

export function getCompilerArmedFrame(
  pose: HeroWeaponPose,
  view: HeroView
): { bundle: HeroPoseBundle; anchorX: number; originY: number; muzzle: { x: number; y: number } } {
  const bundle = spriteState.armed[view]?.[pose] ?? spriteState.armed.front.rifle ?? { sprite: null, flash: null, rim: null };
  const muzzle = COMPILER_ARMED_MUZZLE[view]?.[pose] ?? { x: 42, y: 28 };
  return {
    bundle,
    anchorX: COMPILER_ANCHOR_X,
    originY: COMPILER_ORIGIN_Y,
    muzzle,
  };
}

export function resolveCompilerCastFrame(frameIdx: number): HeroPoseBundle | null {
  return spriteState.cast[Math.max(0, Math.min(2, frameIdx))] ?? null;
}

export function getCompilerDroneFrame(type: 'hover' | 'fire', idx: number): HeroPoseBundle | null {
  if (type === 'hover') {
    return spriteState.droneHover[idx % spriteState.droneHover.length] ?? null;
  }
  return spriteState.droneFire[idx % spriteState.droneFire.length] ?? null;
}

export function getCompilerFusedArrayFrame(idx: number): HeroPoseBundle | null {
  return spriteState.fusedArray[Math.max(0, Math.min(2, idx))] ?? null;
}
