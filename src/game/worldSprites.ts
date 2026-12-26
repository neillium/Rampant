import harmonicTotemSheetUrl from '../assets/images/harmonic_totem_sheet.png';
import weaponSheetAUrl from '../assets/images/weapon_sheet_a_1797825354586.jpg';
import weaponSheetBUrl from '../assets/images/weapon_sheet_b_1797825353808.jpg';
import weaponSheetCUrl from '../assets/images/weapon_sheet_c_1797825355738.jpg';
import weaponSheetDUrl from '../assets/images/weapon_sheet_d_1797825356056.jpg';
import weaponWildcardUrl from '../assets/images/weapon_wildcard_revolver_1797825357060.jpg';
import type { WeaponId } from './types';

export type TotemElement = 'lightning' | 'ice' | 'fire';

export interface TotemElementTheme {
  core: string;
  rim: string;
  ringRgba: string;
  fillInner: string;
  fillMid: string;
  tether: string;
  spark: string;
}

/**
 * Elemental color presets for the Bio-Sphere Totem.
 * Only 'lightning' (emerald-cyan) is active today; 'ice' and 'fire' are pre-wired for future perks.
 * Note: 'fire' uses warm amber-gold rather than red/magenta to preserve enemy projectile contrast.
 */
export const TOTEM_ELEMENT_THEMES: Record<TotemElement, TotemElementTheme> = {
  lightning: {
    core: '#34d399',
    rim: '#67e8f9',
    ringRgba: '52, 211, 153',
    fillInner: 'rgba(52, 211, 153, 0.09)',
    fillMid: 'rgba(34, 211, 238, 0.03)',
    tether: '#4ade80',
    spark: '#a7f3d0',
  },
  ice: {
    core: '#38bdf8',
    rim: '#e0f2fe',
    ringRgba: '56, 189, 248',
    fillInner: 'rgba(56, 189, 248, 0.09)',
    fillMid: 'rgba(186, 230, 253, 0.03)',
    tether: '#7dd3fc',
    spark: '#e0f2fe',
  },
  fire: {
    core: '#f59e0b',
    rim: '#fde68a',
    ringRgba: '245, 158, 11',
    fillInner: 'rgba(245, 158, 11, 0.09)',
    fillMid: 'rgba(251, 191, 36, 0.03)',
    tether: '#fbbf24',
    spark: '#fef3c7',
  },
};

export interface SpriteAsset {
  canvas: HTMLCanvasElement;
  rim: HTMLCanvasElement;
  width: number;
  height: number;
}

export const TOTEM_PIXEL_SCALE = 1;

export interface TotemSpriteFrames {
  idle: HTMLCanvasElement;
  pulse: HTMLCanvasElement;
}

export interface TotemSpriteSet {
  variants: Record<TotemElement, TotemSpriteFrames> | null;
  ready: boolean;
}

export interface WeaponSpriteSpec {
  targetWidth: number;
  stance: 'one-hand' | 'two-hand';
  gripX: number; // pivot X offset from sprite left (0..1 fraction of width)
  gripY: number; // pivot Y offset from sprite top (0..1 fraction of height)
  handX: number; // trigger hand center X (0..1 fraction of width)
  handY: number; // trigger hand center Y (0..1 fraction of height)
  foreX?: number; // support hand center X (0..1 fraction of width, two-hand only)
  foreY?: number; // support hand center Y (0..1 fraction of height, two-hand only)
  muzzleX: number; // muzzle distance ahead of pivot in px
  muzzleY: number; // slight vertical offset relative to barrel line
}

export const WEAPON_SPRITE_SPECS: Record<WeaponId, WeaponSpriteSpec> = {
  stormcaller: {
    targetWidth: 37,
    stance: 'two-hand',
    gripX: 0.28,
    gripY: 0.44,
    handX: 0.26,
    handY: 0.72,
    foreX: 0.62,
    foreY: 0.56,
    muzzleX: 25,
    muzzleY: -2.0,
  },
  ricochet: {
    targetWidth: 35,
    stance: 'two-hand',
    gripX: 0.28,
    gripY: 0.46,
    handX: 0.27,
    handY: 0.74,
    foreX: 0.68,
    foreY: 0.65,
    muzzleX: 24,
    muzzleY: -0.5,
  },
  stillpoint: {
    targetWidth: 30,
    stance: 'two-hand',
    gripX: 0.22,
    gripY: 0.40,
    handX: 0.16,
    handY: 0.68,
    foreX: 0.63,
    foreY: 0.56,
    muzzleX: 22,
    muzzleY: -2.2,
  },
  gravity: {
    targetWidth: 36,
    stance: 'two-hand',
    gripX: 0.20,
    gripY: 0.48,
    handX: 0.12,
    handY: 0.71,
    foreX: 0.47,
    foreY: 0.66,
    muzzleX: 26,
    muzzleY: -0.5,
  },
  lastlight: {
    targetWidth: 27,
    stance: 'one-hand',
    gripX: 0.22,
    gripY: 0.42,
    handX: 0.18,
    handY: 0.64,
    muzzleX: 20,
    muzzleY: -2.2,
  },
  overcharge: {
    targetWidth: 38,
    stance: 'two-hand',
    gripX: 0.20,
    gripY: 0.44,
    handX: 0.10,
    handY: 0.72,
    foreX: 0.46,
    foreY: 0.62,
    muzzleX: 29,
    muzzleY: -0.8,
  },
  vanguard_shotgun: {
    targetWidth: 34,
    stance: 'two-hand',
    gripX: 0.20,
    gripY: 0.44,
    handX: 0.15,
    handY: 0.63,
    foreX: 0.68,
    foreY: 0.54,
    muzzleX: 26,
    muzzleY: -2.2,
  },
  wardens_carbine: {
    targetWidth: 40,
    stance: 'two-hand',
    gripX: 0.26,
    gripY: 0.44,
    handX: 0.24,
    handY: 0.72,
    foreX: 0.63,
    foreY: 0.56,
    muzzleX: 29,
    muzzleY: -1.5,
  },
  brokers_revolver: {
    targetWidth: 29,
    stance: 'one-hand',
    gripX: 0.20,
    gripY: 0.44,
    handX: 0.16,
    handY: 0.66,
    muzzleX: 22,
    muzzleY: -2.6,
  },
};

const totemState: TotemSpriteSet = {
  variants: null,
  ready: false,
};

const weaponSprites: Partial<Record<WeaponId, SpriteAsset>> = {};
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

function buildSilhouetteMask(src: HTMLCanvasElement, color: string): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = src.width;
  out.height = src.height;
  const ctx = out.getContext('2d');
  if (!ctx) return out;
  ctx.drawImage(src, 0, 0);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, out.width, out.height);
  ctx.globalCompositeOperation = 'source-over';
  return out;
}

/**
 * Strips flat chroma-green key background via border-seeded BFS flood-fill plus interior
 * pure-green pocket cleanup (handles trigger guards, stock cutouts, cable gaps), preserving
 * emerald-aqua crystals, cerulean steel, brass, and burnt-orange accents.
 */
function keyRegion(
  img: HTMLImageElement,
  syFrac: number,
  shFrac: number,
  targetMax = 220
): SpriteAsset | null {
  const srcW = img.naturalWidth || 512;
  const srcH = img.naturalHeight || 512;
  const sy = Math.floor(srcH * syFrac);
  const sh = Math.max(1, Math.floor(srcH * shFrac));

  const scale = Math.min(1, targetMax / Math.max(srcW, sh));
  const w = Math.max(1, Math.round(srcW * scale));
  const h = Math.max(1, Math.round(sh * scale));

  const work = document.createElement('canvas');
  work.width = w;
  work.height = h;
  const ctx = work.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;

  ctx.drawImage(img, 0, sy, srcW, sh, 0, 0, w, h);
  const imageData = ctx.getImageData(0, 0, w, h);
  const data = imageData.data;

  const isKeyGreen = (idx: number): boolean => {
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];
    const maxRB = r > b ? r : b;
    return g > 84 && g - maxRB > 44 && g > r * 1.25 && g > b * 1.22;
  };

  const bg = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const enqueue = (x: number, y: number) => {
    const p = y * w + x;
    if (bg[p]) return;
    if (!isKeyGreen(p * 4)) return;
    bg[p] = 1;
    queue[tail++] = p;
  };

  for (let x = 0; x < w; x++) {
    enqueue(x, 0);
    enqueue(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    enqueue(0, y);
    enqueue(w - 1, y);
  }

  while (head < tail) {
    const p = queue[head++];
    const x = p % w;
    const y = (p - x) / w;
    if (x > 0) enqueue(x - 1, y);
    if (x + 1 < w) enqueue(x + 1, y);
    if (y > 0) enqueue(x, y - 1);
    if (y + 1 < h) enqueue(x, y + 1);
  }

  // Strip enclosed pure-green cutouts (e.g. cable loops, rifle stocks, trigger guards)
  for (let p = 0; p < w * h; p++) {
    if (bg[p]) continue;
    const idx = p * 4;
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];
    const maxRB = r > b ? r : b;
    if (g > 132 && g - maxRB > 70 && g > r * 1.48 && g > b * 1.38) {
      bg[p] = 1;
    }
  }

  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = y * w + x;
      const idx = p * 4;
      if (bg[p]) {
        data[idx + 3] = 0;
        continue;
      }

      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const maxRB = r > b ? r : b;
      const excess = g - maxRB;

      const nearBg =
        (x > 0 && bg[p - 1]) ||
        (x + 1 < w && bg[p + 1]) ||
        (y > 0 && bg[p - w]) ||
        (y + 1 < h && bg[p + w]);

      if (nearBg && excess > 14) {
        const alphaScale = Math.max(0.2, Math.min(1, 1 - (excess - 14) / 52));
        data[idx + 3] = Math.round(data[idx + 3] * alphaScale);
        data[idx + 1] = Math.min(g, maxRB + 10);
      }

      if (data[idx + 3] > 28) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  ctx.putImageData(imageData, 0, 0);
  if (maxX <= minX || maxY <= minY) return null;

  const pad = 2;
  const sx = Math.max(0, minX - pad);
  const cropY = Math.max(0, minY - pad);
  const cw = Math.min(w - sx, maxX - minX + 1 + pad * 2);
  const ch = Math.min(h - cropY, maxY - minY + 1 + pad * 2);

  const cropped = document.createElement('canvas');
  cropped.width = cw;
  cropped.height = ch;
  const cCtx = cropped.getContext('2d');
  if (!cCtx) return null;
  cCtx.drawImage(work, sx, cropY, cw, ch, 0, 0, cw, ch);

  return {
    canvas: cropped,
    rim: buildSilhouetteMask(cropped, '#f1f5f9'),
    width: cw,
    height: ch,
  };
}

/**
 * Finds the cleanest horizontal chroma-green row near the vertical middle of a 2-gun sheet.
 */
function findCleanMidSplit(img: HTMLImageElement): number {
  const sampleW = 128;
  const sampleH = 128;
  const c = document.createElement('canvas');
  c.width = sampleW;
  c.height = sampleH;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) return 0.5;
  ctx.drawImage(img, 0, 0, sampleW, sampleH);
  const data = ctx.getImageData(0, 0, sampleW, sampleH).data;

  const startY = Math.floor(sampleH * 0.36);
  const endY = Math.floor(sampleH * 0.64);
  let bestY = Math.floor(sampleH * 0.5);
  let bestScore = -1;

  for (let y = startY; y <= endY; y++) {
    let greenCount = 0;
    for (let x = 0; x < sampleW; x++) {
      const idx = (y * sampleW + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      if (g > 140 && g - Math.max(r, b) > 70) {
        greenCount++;
      }
    }
    if (greenCount > bestScore) {
      bestScore = greenCount;
      bestY = y;
    }
  }
  return bestY / sampleH;
}

/**
 * Slices the 3x2 Harmonic Totem pixel-art sheet (32x40 art pixels per cell, drawn at 8x block size)
 * into native-resolution idle and pulse frames for lightning, ice, and fire, stripping #00FF00.
 */
function sliceTotemSheet(img: HTMLImageElement): Record<TotemElement, TotemSpriteFrames> | null {
  const cols = 3;
  const rows = 2;
  const artW = 32;
  const artH = 40;

  const srcW = img.naturalWidth || 768;
  const srcH = img.naturalHeight || 640;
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

  const extractCell = (col: number, row: number): HTMLCanvasElement => {
    const out = document.createElement('canvas');
    out.width = artW;
    out.height = artH;
    const outCtx = out.getContext('2d');
    if (!outCtx) return out;

    const outImg = outCtx.createImageData(artW, artH);
    const dst = outImg.data;
    const cellX = col * cellW;
    const cellY = row * cellH;

    for (let ay = 0; ay < artH; ay++) {
      const sy = Math.min(srcH - 1, Math.floor(cellY + (ay + 0.5) * blockH));
      for (let ax = 0; ax < artW; ax++) {
        const sx = Math.min(srcW - 1, Math.floor(cellX + (ax + 0.5) * blockW));
        const sIdx = (sy * srcW + sx) * 4;
        const dIdx = (ay * artW + ax) * 4;
        const r = srcData[sIdx];
        const g = srcData[sIdx + 1];
        const b = srcData[sIdx + 2];
        const a = srcData[sIdx + 3];

        // Pure #00FF00 chroma background removal with hard pixel edges
        if (a < 128 || (g > 200 && g - Math.max(r, b) > 120)) {
          dst[dIdx] = 0;
          dst[dIdx + 1] = 0;
          dst[dIdx + 2] = 0;
          dst[dIdx + 3] = 0;
        } else {
          dst[dIdx] = r;
          dst[dIdx + 1] = g;
          dst[dIdx + 2] = b;
          dst[dIdx + 3] = 255;
        }
      }
    }

    outCtx.putImageData(outImg, 0, 0);
    return out;
  };

  return {
    lightning: {
      idle: extractCell(0, 0),
      pulse: extractCell(0, 1),
    },
    ice: {
      idle: extractCell(1, 0),
      pulse: extractCell(1, 1),
    },
    fire: {
      idle: extractCell(2, 0),
      pulse: extractCell(2, 1),
    },
  };
}

export function loadWorldSprites(): void {
  if (loadingStarted || typeof window === 'undefined') return;
  loadingStarted = true;

  Promise.allSettled([
    loadImage(harmonicTotemSheetUrl),
    loadImage(weaponSheetAUrl),
    loadImage(weaponSheetBUrl),
    loadImage(weaponSheetCUrl),
    loadImage(weaponSheetDUrl),
    loadImage(weaponWildcardUrl),
  ]).then((results) => {
    const [totemRes, sheetARes, sheetBRes, sheetCRes, sheetDRes, wildcardRes] = results;

    if (totemRes.status === 'fulfilled') {
      const sliced = sliceTotemSheet(totemRes.value);
      if (sliced) {
        totemState.variants = sliced;
        totemState.ready = true;
      }
    }

    const loadPair = (
      res: PromiseSettledResult<HTMLImageElement>,
      topId: WeaponId,
      bottomId: WeaponId
    ) => {
      if (res.status !== 'fulfilled') return;
      const split = findCleanMidSplit(res.value);
      const topAsset = keyRegion(res.value, 0, Math.max(0.1, split - 0.005), 180);
      const bottomAsset = keyRegion(res.value, Math.min(0.9, split + 0.005), 1 - Math.min(0.9, split + 0.005), 180);
      if (topAsset) weaponSprites[topId] = topAsset;
      if (bottomAsset) weaponSprites[bottomId] = bottomAsset;
    };

    loadPair(sheetARes, 'stormcaller', 'ricochet');
    loadPair(sheetBRes, 'stillpoint', 'gravity');
    loadPair(sheetCRes, 'lastlight', 'overcharge');
    loadPair(sheetDRes, 'vanguard_shotgun', 'wardens_carbine');

    if (wildcardRes.status === 'fulfilled') {
      const asset = keyRegion(wildcardRes.value, 0, 1, 180);
      if (asset) weaponSprites.brokers_revolver = asset;
    }
  });
}

export function getTotemSpriteSet(): TotemSpriteSet {
  return totemState;
}

export function getWeaponSprite(weaponId: WeaponId | undefined): SpriteAsset | null {
  return weaponSprites[weaponId ?? 'stormcaller'] ?? null;
}
