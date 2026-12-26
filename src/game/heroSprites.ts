import conduitCastUrl from '../assets/images/conduit_px_cast.png';
import frontLanceUrl from '../assets/images/conduit_px_front_lance.png';
import frontLauncherUrl from '../assets/images/conduit_px_front_launcher.png';
import frontPistolUrl from '../assets/images/conduit_px_front_pistol.png';
import frontRifleUrl from '../assets/images/conduit_px_front_rifle.png';
import frontShotgunUrl from '../assets/images/conduit_px_front_shotgun.png';
import sideLanceUrl from '../assets/images/conduit_px_side_lance.png';
import sideLauncherUrl from '../assets/images/conduit_px_side_launcher.png';
import sidePistolUrl from '../assets/images/conduit_px_side_pistol.png';
import sideRifleUrl from '../assets/images/conduit_px_side_rifle.png';
import sideShotgunUrl from '../assets/images/conduit_px_side_shotgun.png';
import backLanceUrl from '../assets/images/conduit_px_back_lance.png';
import backLauncherUrl from '../assets/images/conduit_px_back_launcher.png';
import backPistolUrl from '../assets/images/conduit_px_back_pistol.png';
import backRifleUrl from '../assets/images/conduit_px_back_rifle.png';
import backShotgunUrl from '../assets/images/conduit_px_back_shotgun.png';
import type { FactionId } from './factions';
import type { WeaponId } from './types';

export type HeroWeaponPose = 'rifle' | 'pistol' | 'shotgun' | 'launcher' | 'lance';
export type HeroView = 'front' | 'side' | 'back';

/**
 * Integer nearest-neighbor scale matching ARENA_ART_PIXEL_SIZE (2):
 * 44x32 art-pixel frames render at crisp 88x64 CSS pixels.
 */
export const HERO_PIXEL_SCALE = 2;

/**
 * Art-pixel X coordinate of the character's head/body center within each 44x32 frame.
 * Front/side/cast leave extra space on the right for held weapons; back is centered.
 */
export const HERO_VIEW_BODY_ANCHOR_X: Record<HeroView, number> = {
  front: 18,
  side: 18,
  back: 22,
};

export interface HeroPoseBundle {
  sprite: HTMLCanvasElement | null;
  rim: HTMLCanvasElement | null;
  flash: HTMLCanvasElement | null;
  dashGhost?: HTMLCanvasElement | null;
}

export interface HeroSpriteSet {
  idle: HTMLCanvasElement | null;
  cast: HTMLCanvasElement | null;
  idleRim: HTMLCanvasElement | null;
  castRim: HTMLCanvasElement | null;
  idleFlash: HTMLCanvasElement | null;
  castFlash: HTMLCanvasElement | null;
  idleDashGhost?: HTMLCanvasElement | null;
  castDashGhost?: HTMLCanvasElement | null;
  poses: Partial<Record<HeroWeaponPose, HeroPoseBundle>>;
  views: Partial<Record<HeroView, Partial<Record<HeroWeaponPose, HeroPoseBundle>>>>;
  ready: boolean;
}

/**
 * Normalized muzzle tip anchor relative to the 44x32 unflipped sprite center
 * (xFrac = dx / width from center, yFrac = dy / height from center).
 */
export const HERO_VIEW_MUZZLE: Record<HeroView, Record<HeroWeaponPose, { xFrac: number; yFrac: number }>> = {
  front: {
    rifle: { xFrac: 0.352, yFrac: 0.047 },
    pistol: { xFrac: 0.261, yFrac: -0.016 },
    shotgun: { xFrac: 0.33, yFrac: 0.047 },
    launcher: { xFrac: 0.352, yFrac: 0.125 },
    lance: { xFrac: 0.352, yFrac: 0.109 },
  },
  side: {
    rifle: { xFrac: 0.352, yFrac: 0.047 },
    pistol: { xFrac: 0.284, yFrac: -0.016 },
    shotgun: { xFrac: 0.33, yFrac: 0.047 },
    launcher: { xFrac: 0.33, yFrac: 0.109 },
    lance: { xFrac: 0.352, yFrac: 0.094 },
  },
  back: {
    rifle: { xFrac: -0.42, yFrac: 0.047 },
    pistol: { xFrac: -0.307, yFrac: -0.016 },
    shotgun: { xFrac: -0.352, yFrac: 0.016 },
    launcher: { xFrac: -0.352, yFrac: 0.109 },
    lance: { xFrac: -0.398, yFrac: 0.078 },
  },
};

/**
 * Default front-view muzzle anchors kept under the original exported key.
 */
export const HERO_POSE_MUZZLE: Record<HeroWeaponPose, { xFrac: number; yFrac: number }> =
  HERO_VIEW_MUZZLE.front;

export function getWeaponHeroPose(weaponId?: WeaponId): HeroWeaponPose {
  switch (weaponId) {
    case 'vanguard_shotgun':
      return 'shotgun';
    case 'gravity':
      return 'launcher';
    case 'overcharge':
      return 'lance';
    case 'lastlight':
    case 'brokers_revolver':
      return 'pistol';
    case 'stormcaller':
    case 'ricochet':
    case 'stillpoint':
    case 'wardens_carbine':
    default:
      return 'rifle';
  }
}

export interface HeroFactionTrim {
  main: string;
  alt: string;
  glow: string;
}

/**
 * Combat-safe faction trim palette applied subtly to the hero's cloak accents.
 * Intentionally avoids hot magenta/red on The Chorus-Bound so enemy projectiles stay unmistakable.
 */
export function getHeroFactionTrim(factionId: FactionId): HeroFactionTrim {
  switch (factionId) {
    case 'vanguard': // The Menders: warm brass, matte ivory, cyan/teal
      return { main: '#d4a259', alt: '#ede6d6', glow: '#2dd4bf' };
    case 'wardens': // The Harvest: burnt orange, industrial yellow
      return { main: '#d97724', alt: '#eab308', glow: '#38bdf8' };
    case 'brokers': // The Chorus-Bound: void violet, pale silver (no neon magenta in-combat)
      return { main: '#a855f7', alt: '#d8d4e8', glow: '#38bdf8' };
  }
}

const spriteState: HeroSpriteSet = {
  idle: null,
  cast: null,
  idleRim: null,
  castRim: null,
  idleFlash: null,
  castFlash: null,
  poses: {},
  views: {},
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
  const w = Math.max(1, img.naturalWidth || 44);
  const h = Math.max(1, img.naturalHeight || 32);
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
 * Generates a crisp solid-tinted flash silhouette from a pixel-art sprite for instant hit feedback.
 */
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
    rim: null, // No white rim/halo; crisp #0B1020 outline is baked into the pixel art itself
    flash: buildFlashSprite(sprite, '#f87171'),
    dashGhost: buildFlashSprite(sprite, '#22d3ee'),
  };
}

const SHEET_URLS: Record<HeroView, Record<HeroWeaponPose, string>> = {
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

export function loadHeroSprites(): void {
  if (loadingStarted || typeof window === 'undefined') return;
  loadingStarted = true;

  const views: HeroView[] = ['front', 'side', 'back'];
  const poses: HeroWeaponPose[] = ['rifle', 'pistol', 'shotgun', 'launcher', 'lance'];

  const tasks: Promise<void>[] = [
    loadImage(conduitCastUrl)
      .then((img) => {
        const b = buildPoseBundle(img);
        spriteState.cast = b.sprite;
        spriteState.castRim = null;
        spriteState.castFlash = b.flash;
        spriteState.castDashGhost = b.dashGhost ?? null;
      })
      .catch(() => {
        // Ignore individual asset failure; front fallback remains available
      }),
  ];

  for (const view of views) {
    spriteState.views[view] = {};
    for (const pose of poses) {
      tasks.push(
        loadImage(SHEET_URLS[view][pose])
          .then((img) => {
            const bundle = buildPoseBundle(img);
            if (!spriteState.views[view]) spriteState.views[view] = {};
            spriteState.views[view]![pose] = bundle;

            if (view === 'front') {
              spriteState.poses[pose] = bundle;
              if (pose === 'rifle') {
                spriteState.idle = bundle.sprite;
                spriteState.idleRim = null;
                spriteState.idleFlash = bundle.flash;
                spriteState.idleDashGhost = bundle.dashGhost ?? null;
              }
            }
          })
          .catch(() => {
            // Keep loading remaining frames
          })
      );
    }
  }

  Promise.allSettled(tasks).then(() => {
    spriteState.ready = Boolean(
      spriteState.poses.rifle || spriteState.idle || spriteState.cast
    );
  });
}

export function getHeroSprites(): HeroSpriteSet {
  return spriteState;
}

export function getHeroPoseBundle(pose: HeroWeaponPose, view: HeroView = 'front'): HeroPoseBundle {
  const fromView = spriteState.views[view]?.[pose] ?? spriteState.views[view]?.rifle;
  if (fromView) return fromView;
  return (
    spriteState.poses[pose] ??
    spriteState.poses.rifle ?? {
      sprite: spriteState.idle,
      rim: null,
      flash: spriteState.idleFlash,
      dashGhost: spriteState.idleDashGhost,
    }
  );
}
