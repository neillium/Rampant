import staticMiteSheetUrl from '../assets/images/static_mite_sheet.png';
import oculusSentrySheetUrl from '../assets/images/oculus_sentry_sheet.png';
import hullWardenSheetUrl from '../assets/images/hull_warden_sheet.png';

export type EnemyKindKey = 'mite' | 'wisp' | 'brute';
export type EnemyView = 'front' | 'side' | 'back';

export const ENEMY_DISPLAY_NAMES: Record<EnemyKindKey, string> = {
  mite: 'Static Mite',
  wisp: 'Oculus Sentry',
  brute: 'Hull-Warden',
};

/**
 * Integer pixel scale matching ARENA_ART_PIXEL_SIZE / HERO_PIXEL_SCALE (2):
 * - Static Mite (16x16) -> 32x32 (~2x radius 14)
 * - Oculus Sentry (20x20) -> 40x40 (~2x radius 16)
 * - Hull-Warden (32x32) -> 64x64 (~2x radius 23)
 */
export const ENEMY_PIXEL_SCALE = 2;

export interface EnemyFrameBundle {
  sprite: HTMLCanvasElement;
  flash: HTMLCanvasElement;
  rim: HTMLCanvasElement;
}

export interface StaticMiteSpriteSet {
  hover: EnemyFrameBundle[]; // 4 frames
  dying: EnemyFrameBundle[]; // 3 frames
  ready: boolean;
}

export interface OculusSentrySpriteSet {
  hover: Record<EnemyView, EnemyFrameBundle[]>; // 2 frames per view
  charge: {
    front: EnemyFrameBundle[]; // 4 frames
    side: EnemyFrameBundle[]; // 4 frames
  };
  fire: {
    front: EnemyFrameBundle;
    side: EnemyFrameBundle;
  };
  ready: boolean;
}

export interface HullWardenSpriteSet {
  walk: Record<EnemyView, EnemyFrameBundle[]>; // 4 frames per view
  dying: EnemyFrameBundle[]; // 3 frames
  ready: boolean;
}

export interface EnemySpriteRegistry {
  mite: StaticMiteSpriteSet;
  wisp: OculusSentrySpriteSet;
  brute: HullWardenSpriteSet;
}

const registry: EnemySpriteRegistry = {
  mite: {
    hover: [],
    dying: [],
    ready: false,
  },
  wisp: {
    hover: { front: [], side: [], back: [] },
    charge: { front: [], side: [] },
    fire: {
      front: null as unknown as EnemyFrameBundle,
      side: null as unknown as EnemyFrameBundle,
    },
    ready: false,
  },
  brute: {
    walk: { front: [], side: [], back: [] },
    dying: [],
    ready: false,
  },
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

function buildWhiteFlash(sprite: HTMLCanvasElement): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = sprite.width;
  out.height = sprite.height;
  const ctx = out.getContext('2d');
  if (!ctx) return out;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sprite, 0, 0);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, out.width, out.height);
  ctx.globalCompositeOperation = 'source-over';
  return out;
}

/**
 * Builds a crisp 1px hot-red (#FF3B5C) exterior silhouette rim at scaled screen resolution
 * (`artW * scale + 2` by `artH * scale + 2`), cached once at load time.
 */
function buildThreatRim(sprite: HTMLCanvasElement, scale = ENEMY_PIXEL_SCALE): HTMLCanvasElement {
  const sw = sprite.width * scale;
  const sh = sprite.height * scale;

  const tmp = document.createElement('canvas');
  tmp.width = sw;
  tmp.height = sh;
  const tmpCtx = tmp.getContext('2d', { willReadFrequently: true });

  const rw = sw + 2;
  const rh = sh + 2;
  const rim = document.createElement('canvas');
  rim.width = rw;
  rim.height = rh;
  const rimCtx = rim.getContext('2d');
  if (!tmpCtx || !rimCtx) return rim;

  tmpCtx.imageSmoothingEnabled = false;
  tmpCtx.drawImage(sprite, 0, 0, sw, sh);
  const srcData = tmpCtx.getImageData(0, 0, sw, sh).data;

  const outImg = rimCtx.createImageData(rw, rh);
  const dst = outImg.data;

  const isOpaque = (sx: number, sy: number): boolean => {
    if (sx < 0 || sx >= sw || sy < 0 || sy >= sh) return false;
    return srcData[(sy * sw + sx) * 4 + 3] >= 240;
  };

  for (let ry = 0; ry < rh; ry++) {
    const sy = ry - 1;
    for (let rx = 0; rx < rw; rx++) {
      const sx = rx - 1;
      if (isOpaque(sx, sy)) continue;
      if (
        isOpaque(sx - 1, sy) ||
        isOpaque(sx + 1, sy) ||
        isOpaque(sx, sy - 1) ||
        isOpaque(sx, sy + 1)
      ) {
        const dIdx = (ry * rw + rx) * 4;
        dst[dIdx] = 255; // #FF3B5C
        dst[dIdx + 1] = 59;
        dst[dIdx + 2] = 92;
        dst[dIdx + 3] = 255;
      }
    }
  }

  rimCtx.putImageData(outImg, 0, 0);
  return rim;
}

/**
 * Slices a uniform grid pixel-art sheet (`cols x rows`, each cell `artW x artH` art pixels)
 * by sampling exact block centers into native `artW x artH` cached frame bundles.
 */
function sliceGridSheet(
  img: HTMLImageElement,
  cols: number,
  rows: number,
  artW: number,
  artH: number
): EnemyFrameBundle[][] | null {
  const srcW = img.naturalWidth || cols * artW * 8;
  const srcH = img.naturalHeight || rows * artH * 8;
  const cellW = Math.floor(srcW / cols);
  const cellH = Math.floor(srcH / rows);
  if (cellW < artW || cellH < artH) return null;

  const work = document.createElement('canvas');
  work.width = srcW;
  work.height = srcH;
  const workCtx = work.getContext('2d', { willReadFrequently: true });
  if (!workCtx) return null;

  workCtx.imageSmoothingEnabled = false;
  workCtx.drawImage(img, 0, 0, srcW, srcH);
  const srcData = workCtx.getImageData(0, 0, srcW, srcH).data;

  const blockW = cellW / artW;
  const blockH = cellH / artH;

  const extractBundle = (col: number, row: number): EnemyFrameBundle => {
    const sprite = document.createElement('canvas');
    sprite.width = artW;
    sprite.height = artH;
    const sCtx = sprite.getContext('2d');
    if (sCtx) {
      const outImg = sCtx.createImageData(artW, artH);
      const dst = outImg.data;
      const cellX = col * cellW;
      const cellY = row * cellH;

      for (let ay = 0; ay < artH; ay++) {
        const sy = Math.min(srcH - 1, Math.floor(cellY + (ay + 0.5) * blockH));
        for (let ax = 0; ax < artW; ax++) {
          const sx = Math.min(srcW - 1, Math.floor(cellX + (ax + 0.5) * blockW));
          const sIdx = (sy * srcW + sx) * 4;
          const dIdx = (ay * artW + ax) * 4;
          dst[dIdx] = srcData[sIdx];
          dst[dIdx + 1] = srcData[sIdx + 1];
          dst[dIdx + 2] = srcData[sIdx + 2];
          dst[dIdx + 3] = srcData[sIdx + 3];
        }
      }
      sCtx.putImageData(outImg, 0, 0);
    }

    return {
      sprite,
      flash: buildWhiteFlash(sprite),
      rim: buildThreatRim(sprite, ENEMY_PIXEL_SCALE),
    };
  };

  const grid: EnemyFrameBundle[][] = [];
  for (let r = 0; r < rows; r++) {
    const rowArr: EnemyFrameBundle[] = [];
    for (let c = 0; c < cols; c++) {
      rowArr.push(extractBundle(c, r));
    }
    grid.push(rowArr);
  }
  return grid;
}

export function loadEnemySprites(): void {
  if (loadingStarted || typeof window === 'undefined') return;
  loadingStarted = true;

  Promise.allSettled([
    loadImage(staticMiteSheetUrl),
    loadImage(oculusSentrySheetUrl),
    loadImage(hullWardenSheetUrl),
  ]).then((results) => {
    const [miteRes, wispRes, bruteRes] = results;

    if (miteRes.status === 'fulfilled') {
      const grid = sliceGridSheet(miteRes.value, 4, 2, 16, 16);
      if (grid) {
        registry.mite.hover = [grid[0][0], grid[0][1], grid[0][2], grid[0][3]];
        registry.mite.dying = [grid[1][0], grid[1][1], grid[1][2]];
        registry.mite.ready = true;
      }
    }

    if (wispRes.status === 'fulfilled') {
      const grid = sliceGridSheet(wispRes.value, 4, 6, 20, 20);
      if (grid) {
        registry.wisp.hover = {
          front: [grid[0][0], grid[0][1]],
          side: [grid[1][0], grid[1][1]],
          back: [grid[2][0], grid[2][1]],
        };
        registry.wisp.charge = {
          front: [grid[3][0], grid[3][1], grid[3][2], grid[3][3]],
          side: [grid[4][0], grid[4][1], grid[4][2], grid[4][3]],
        };
        registry.wisp.fire = {
          front: grid[5][0],
          side: grid[5][1],
        };
        registry.wisp.ready = true;
      }
    }

    if (bruteRes.status === 'fulfilled') {
      const grid = sliceGridSheet(bruteRes.value, 4, 4, 32, 32);
      if (grid) {
        registry.brute.walk = {
          front: [grid[0][0], grid[0][1], grid[0][2], grid[0][3]],
          side: [grid[1][0], grid[1][1], grid[1][2], grid[1][3]],
          back: [grid[2][0], grid[2][1], grid[2][2], grid[2][3]],
        };
        registry.brute.dying = [grid[3][0], grid[3][1], grid[3][2]];
        registry.brute.ready = true;
      }
    }
  });
}

export function getEnemySprites(): EnemySpriteRegistry {
  return registry;
}
