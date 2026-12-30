import type { ClassId } from './classes';

export type SkinClassId = 'conduit' | 'firewall' | 'glitch';

export type SkinDef = {
  id: string;
  name: string;
  classId: SkinClassId;
  map: Record<string, string>; // lowercase '#rrggbb' source -> target
};

export const CHARACTER_SKINS: Record<SkinClassId, SkinDef[]> = {
  conduit: [
    {
      id: 'emberbound',
      name: 'Emberbound',
      classId: 'conduit',
      map: {
        '#1a8a96': '#b5521b',
        '#ece6d4': '#efe3cc',
        '#b8b19b': '#c9b594',
        '#8a6a28': '#e8b830',
        '#3fe0e0': '#ffb347',
        '#c0fbff': '#fff1c9',
        // Title hero (conduit_title_hero_half.png) exact ramp addendum
        '#258f89': '#bd581d',
        '#228e88': '#b9551c',
        '#218c86': '#b7531c',
        '#218b86': '#b5521b',
        '#208b85': '#b4511b',
        '#218a85': '#b2501a',
        '#228a85': '#b04f1a',
        '#2a8a84': '#b3521b',
        '#218984': '#ad4d19',
        '#208984': '#ab4c19',
        '#257f7e': '#a64a18',
        '#22686f': '#913d14',
        '#1f656b': '#8b3a13',
        '#24626b': '#883813',
        '#1f5e67': '#823512',
        '#215d67': '#803412',
        '#1f5c66': '#7c3211',
        '#215964': '#793111',
        '#1e5962': '#762f10',
        '#24525f': '#732e10',
        '#1d4c57': '#63260f',
        '#1c4353': '#57220e',
        '#1c394b': '#4a1d0c',
        '#183948': '#451b0c',
        '#17303e': '#3b170b',
        '#ece5cd': '#efe3cc',
        '#d4c39e': '#c9b594',
        '#90765c': '#e8b830',
        '#7ab6a9': '#fff1c9',
        '#92a690': '#ffd699',
        '#6c9888': '#ffb347',
        '#54706a': '#c97834',
      },
    },
    {
      id: 'hushveil',
      name: 'Hushveil',
      classId: 'conduit',
      map: {
        '#1a8a96': '#5b3fa0',
        '#ece6d4': '#ddd6f3',
        '#b8b19b': '#a79bcb',
        '#8a6a28': '#b4bcdd',
        '#3fe0e0': '#ff5fd2',
        '#c0fbff': '#ffd6f5',
        // Title hero (conduit_title_hero_half.png) exact ramp addendum
        '#258f89': '#6345ad',
        '#228e88': '#6143a9',
        '#218c86': '#5f42a6',
        '#218b86': '#5d40a3',
        '#208b85': '#5b3fa0',
        '#218a85': '#593d9d',
        '#228a85': '#573c9a',
        '#2a8a84': '#5c40a2',
        '#218984': '#563a98',
        '#208984': '#553a97',
        '#257f7e': '#543996',
        '#22686f': '#462f80',
        '#1f656b': '#442d7c',
        '#24626b': '#422c79',
        '#1f5e67': '#3f2a74',
        '#215d67': '#3e2972',
        '#1f5c66': '#3c286f',
        '#215964': '#3a266c',
        '#1e5962': '#382569',
        '#24525f': '#362366',
        '#1d4c57': '#2f1f59',
        '#1c4353': '#2a1c4f',
        '#1c394b': '#241845',
        '#183948': '#221641',
        '#17303e': '#1d1338',
        '#ece5cd': '#ddd6f3',
        '#d4c39e': '#a79bcb',
        '#90765c': '#b4bcdd',
        '#7ab6a9': '#ffd6f5',
        '#92a690': '#f0b8ee',
        '#6c9888': '#ff5fd2',
        '#54706a': '#7a4fb0',
      },
    },
  ],
  firewall: [
    {
      id: 'slagforged',
      name: 'Slagforged',
      classId: 'firewall',
      map: {
        '#ece6d4': '#6b7384',
        '#d8d0ba': '#5a6272',
        '#b8b19b': '#4a5160',
        '#918872': '#3b4150',
        '#8a6a28': '#a0450f',
        '#c9a24a': '#e07a2b',
        '#e0b64a': '#f6d35a',
        '#60481a': '#6b2f0a',
        '#3fe0e0': '#ff9a3c',
        '#c0fbff': '#ffe2b0',
        '#6ef0f5': '#ffd08a',
        '#18b2c2': '#e06a1c',
        '#0e8094': '#a04a10',
        '#0c566e': '#5e2a0a',
      },
    },
    {
      id: 'cryo',
      name: 'Cryo Sentinel',
      classId: 'firewall',
      map: {
        '#ece6d4': '#eaf6ff',
        '#d8d0ba': '#cfe6f5',
        '#b8b19b': '#a9c8de',
        '#918872': '#86a5bd',
        '#8a6a28': '#55627a',
        '#c9a24a': '#b7c4d6',
        '#e0b64a': '#e3edf8',
        '#60481a': '#3a465c',
        '#3fe0e0': '#7fd6ff',
        '#c0fbff': '#f2fbff',
        '#6ef0f5': '#b8e8ff',
        '#18b2c2': '#4fb0e8',
        '#0e8094': '#2b7fb8',
        '#0c566e': '#1b4e7a',
      },
    },
  ],
  glitch: [
    {
      id: 'signal_ghost',
      name: 'Signal Ghost',
      classId: 'glitch',
      map: {
        '#4a5568': '#a9b3c9',
        '#d7dce8': '#f4f7ff',
        '#ff4fd8': '#3fe0e0',
        '#5b4b8a': '#7c8fbf',
        '#c9a24a': '#dde6f5',
        '#3fe0e0': '#ffffff',
        '#2a2342': '#56607f',
        // Glitch legs & decoy addendum
        '#484f62': '#a9b3c9',
        '#444c61': '#a9b3c9',
        '#eeedee': '#f4f7ff',
        '#e6e7ed': '#f4f7ff',
        '#2d2142': '#56607f',
        '#891b62': '#2a8fa0',
        '#5a194a': '#1d5566',
        '#d82483': '#3fe0e0',
        '#cd236f': '#3fe0e0',
        '#e9b02f': '#dde6f5',
        '#f4c327': '#ffffff',
        '#bd8830': '#a9b3c9',
        '#e8b923': '#dde6f5',
      },
    },
    {
      id: 'kintsugi',
      name: 'Kintsugi',
      classId: 'glitch',
      map: {
        '#4a5568': '#26262f',
        '#d7dce8': '#3a3a48',
        '#ff4fd8': '#ffc84a',
        '#5b4b8a': '#8a6a28',
        '#c9a24a': '#ffe08a',
        '#3fe0e0': '#ffc84a',
        '#2a2342': '#14141c',
        // Glitch legs & decoy addendum
        '#484f62': '#26262f',
        '#444c61': '#26262f',
        '#eeedee': '#3a3a48',
        '#e6e7ed': '#3a3a48',
        '#2d2142': '#14141c',
        '#891b62': '#8a6a28',
        '#5a194a': '#5a4414',
        '#d82483': '#ffc84a',
        '#cd236f': '#ffc84a',
        '#e9b02f': '#ffc84a',
        '#f4c327': '#ffe08a',
        '#bd8830': '#8a6a28',
        '#e8b923': '#ffc84a',
      },
    },
  ],
};

// Strictly excluded from remapping across all skins & sprites
const NEVER_REMAP_HEX = [
  '#0b1020',
  '#1c2740',
  '#2f4560',
  '#2d3648',
  '#1b1f2f',
] as const;

// Weapon-protected source colors skipped inside a >1-variant weapon mask
const PROTECTED_WEAPON_HEX = [
  '#3fe0e0',
  '#c0fbff',
  '#6ef0f5',
  '#4a5568',
] as const;

function hexToRgbInt(hex: string): number {
  const clean = hex.startsWith('#') ? hex.slice(1) : hex;
  return parseInt(clean, 16) & 0xffffff;
}

function hexToRgbTuple(hex: string): readonly [number, number, number] {
  const n = hexToRgbInt(hex);
  return [(n >> 16) & 0xff, (n >> 8) & 0xff, n & 0xff] as const;
}

const NEVER_REMAP_SET = new Set<number>(NEVER_REMAP_HEX.map(hexToRgbInt));
const PROTECTED_WEAPON_SET = new Set<number>(PROTECTED_WEAPON_HEX.map(hexToRgbInt));

const compiledSkinMaps = new Map<string, Map<number, readonly [number, number, number]>>();

function getCompiledSkinMap(
  classId: SkinClassId,
  skinId: string
): Map<number, readonly [number, number, number]> | null {
  const key = `${classId}|${skinId}`;
  const existing = compiledSkinMaps.get(key);
  if (existing) return existing;

  const rawMap = getSkinMap(classId, skinId);
  if (!rawMap) return null;

  const compiled = new Map<number, readonly [number, number, number]>();
  for (const [srcHex, dstHex] of Object.entries(rawMap)) {
    const srcInt = hexToRgbInt(srcHex);
    if (NEVER_REMAP_SET.has(srcInt)) continue;
    compiled.set(srcInt, hexToRgbTuple(dstHex));
  }
  compiledSkinMaps.set(key, compiled);
  return compiled;
}

export function isSkinClassId(classId: ClassId): classId is SkinClassId {
  return classId === 'conduit' || classId === 'firewall' || classId === 'glitch';
}

export function getSkinDef(
  classId: ClassId,
  skinId: string | null | undefined
): SkinDef | null {
  if (!skinId || !isSkinClassId(classId)) return null;
  return CHARACTER_SKINS[classId].find((s) => s.id === skinId) ?? null;
}

export function getSkinMap(
  classId: ClassId,
  skinId: string | null | undefined
): Record<string, string> | null {
  return getSkinDef(classId, skinId)?.map ?? null;
}

export function getNextSkinId(
  classId: ClassId,
  currentSkinId: string | null | undefined
): string | null {
  if (!isSkinClassId(classId)) return null;
  const defs = CHARACTER_SKINS[classId];
  if (defs.length === 0) return null;
  if (!currentSkinId) return defs[0].id;
  const idx = defs.findIndex((d) => d.id === currentSkinId);
  if (idx < 0) return defs[0].id;
  if (idx + 1 < defs.length) return defs[idx + 1].id;
  return null;
}

/**
 * Assigned class mastery reward skin per playable class.
 * Additional entries in CHARACTER_SKINS are reserved for future use.
 */
export const MASTERY_SKIN_ID: Record<SkinClassId, string> = {
  conduit: 'emberbound',
  firewall: 'slagforged',
  glitch: 'signal_ghost',
};

export function getMasterySkinId(classId: ClassId): string | null {
  return isSkinClassId(classId) ? MASTERY_SKIN_ID[classId] : null;
}

export function getMasterySkinDef(classId: ClassId): SkinDef | null {
  const skinId = getMasterySkinId(classId);
  return skinId ? getSkinDef(classId, skinId) : null;
}

export function resolveEquippedSkinId(
  classId: ClassId,
  devSkinId?: string | null,
  selectedSkin?: Partial<Record<ClassId, 'default' | 'mastery'>>,
  masteredSkins?: Partial<Record<ClassId, boolean>>,
  masteredClasses?: readonly ClassId[]
): string | null {
  if (devSkinId && getSkinMap(classId, devSkinId)) {
    return devSkinId;
  }
  const isUnlocked =
    Boolean(masteredSkins?.[classId]) || Boolean(masteredClasses?.includes(classId));
  if (selectedSkin?.[classId] === 'mastery' && isUnlocked) {
    return getMasterySkinId(classId);
  }
  return null;
}

// ---------------------------------------------------------------------------
// Weapon mask registry (pixel diff + 1px dilation per (classId, viewKey))
// ---------------------------------------------------------------------------

interface VariantBuffer {
  w: number;
  h: number;
  data: Uint8ClampedArray;
}

interface WeaponMaskEntry {
  w: number;
  h: number;
  mask: Uint8Array | null; // 1 = inside weapon mask, 0 = character/outside; null = skipped
  variantCount: number;
}

const variantRegistry = new Map<string, Map<string, VariantBuffer>>();
const weaponMasks = new Map<string, WeaponMaskEntry>();
const maskListeners = new Set<() => void>();

// Cache for skinned canvases keyed by `${classId}|${skinId}|${sourceUrl}` (plus weaponKey disambiguation)
const skinnedCanvasCache = new Map<
  string,
  { canvas: HTMLCanvasElement; hadWeaponMask: boolean; viewMaskKey: string | null }
>();
const rawImageCanvasCache = new Map<string, HTMLCanvasElement>();
const weakSourceIds = new WeakMap<HTMLImageElement | HTMLCanvasElement, number>();
let nextWeakSourceId = 1;

function getSourceCacheKey(
  img: HTMLImageElement | HTMLCanvasElement,
  sourceUrl?: string
): string {
  if (sourceUrl) return sourceUrl;
  if (typeof HTMLImageElement !== 'undefined' && img instanceof HTMLImageElement) {
    const src = img.currentSrc || img.src;
    if (src) return src;
  }
  let id = weakSourceIds.get(img);
  if (id === undefined) {
    id = nextWeakSourceId++;
    weakSourceIds.set(img, id);
  }
  return `__canvas_${id}`;
}

function getSourceDimensions(img: HTMLImageElement | HTMLCanvasElement): {
  w: number;
  h: number;
} {
  if (typeof HTMLImageElement !== 'undefined' && img instanceof HTMLImageElement) {
    return {
      w: Math.max(0, img.naturalWidth || img.width || 0),
      h: Math.max(0, img.naturalHeight || img.height || 0),
    };
  }
  return { w: Math.max(0, img.width || 0), h: Math.max(0, img.height || 0) };
}

function extractImageBuffer(
  source: HTMLImageElement | HTMLCanvasElement
): VariantBuffer | null {
  if (typeof document === 'undefined') return null;
  const { w, h } = getSourceDimensions(source);
  if (w <= 0 || h <= 0) return null;
  const tmp = document.createElement('canvas');
  tmp.width = w;
  tmp.height = h;
  const ctx = tmp.getContext('2d');
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(source, 0, 0, w, h);
  const imgData = ctx.getImageData(0, 0, w, h);
  return { w, h, data: imgData.data };
}

export function subscribeSkinMasksReady(listener: () => void): () => void {
  maskListeners.add(listener);
  return () => {
    maskListeners.delete(listener);
  };
}

export function registerWeaponVariant(
  classId: SkinClassId,
  viewKey: string,
  variantId: string,
  source: HTMLImageElement | HTMLCanvasElement
): void {
  const buf = extractImageBuffer(source);
  if (!buf) return;
  const maskKey = `${classId}|${viewKey}`;
  let group = variantRegistry.get(maskKey);
  if (!group) {
    group = new Map<string, VariantBuffer>();
    variantRegistry.set(maskKey, group);
  }
  group.set(variantId, buf);
}

export function finalizeWeaponMask(classId: SkinClassId, viewKey: string): void {
  const maskKey = `${classId}|${viewKey}`;
  const group = variantRegistry.get(maskKey);
  if (!group || group.size <= 1) {
    weaponMasks.set(maskKey, {
      w: 0,
      h: 0,
      mask: null,
      variantCount: group ? group.size : 0,
    });
    return;
  }

  const allBufs = Array.from(group.values());
  const baseW = allBufs[0].w;
  const baseH = allBufs[0].h;
  const matching = allBufs.filter((b) => b.w === baseW && b.h === baseH);
  if (matching.length <= 1) {
    weaponMasks.set(maskKey, {
      w: baseW,
      h: baseH,
      mask: null,
      variantCount: matching.length,
    });
    return;
  }

  const totalPx = baseW * baseH;
  const diff = new Uint8Array(totalPx);
  const ref = matching[0].data;

  for (let i = 0; i < totalPx; i++) {
    const o = i * 4;
    const r0 = ref[o];
    const g0 = ref[o + 1];
    const b0 = ref[o + 2];
    const a0 = ref[o + 3];
    for (let v = 1; v < matching.length; v++) {
      const vd = matching[v].data;
      if (
        vd[o] !== r0 ||
        vd[o + 1] !== g0 ||
        vd[o + 2] !== b0 ||
        vd[o + 3] !== a0
      ) {
        diff[i] = 1;
        break;
      }
    }
  }

  // Dilate diff mask by 1px (8-neighborhood) so weapon outlines/tips are protected
  const dilated = new Uint8Array(totalPx);
  for (let y = 0; y < baseH; y++) {
    for (let x = 0; x < baseW; x++) {
      if (!diff[y * baseW + x]) continue;
      for (let dy = -1; dy <= 1; dy++) {
        const ny = y + dy;
        if (ny < 0 || ny >= baseH) continue;
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx;
          if (nx < 0 || nx >= baseW) continue;
          dilated[ny * baseW + nx] = 1;
        }
      }
    }
  }

  weaponMasks.set(maskKey, {
    w: baseW,
    h: baseH,
    mask: dilated,
    variantCount: matching.length,
  });

  // Invalidate any provisional skinned canvases cached before this mask completed
  for (const [cacheKey, entry] of skinnedCanvasCache.entries()) {
    if (entry.viewMaskKey === maskKey && !entry.hadWeaponMask) {
      skinnedCanvasCache.delete(cacheKey);
    }
  }

  for (const cb of maskListeners) {
    cb();
  }
}

export function getWeaponMaskReport(): Record<string, { variants: number; masked: boolean }> {
  const out: Record<string, { variants: number; masked: boolean }> = {};
  for (const [k, entry] of weaponMasks.entries()) {
    out[k] = {
      variants: entry.variantCount,
      masked: entry.mask !== null,
    };
  }
  return out;
}

function getUnmodifiedCanvas(
  img: HTMLImageElement | HTMLCanvasElement,
  sourceKey: string
): HTMLCanvasElement {
  if (typeof HTMLCanvasElement !== 'undefined' && img instanceof HTMLCanvasElement) {
    return img;
  }
  const cached = rawImageCanvasCache.get(sourceKey);
  if (cached) return cached;

  const { w, h } = getSourceDimensions(img);
  const out = document.createElement('canvas');
  out.width = Math.max(1, w);
  out.height = Math.max(1, h);
  const ctx = out.getContext('2d');
  if (ctx && w > 0 && h > 0) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, 0, 0, w, h);
    rawImageCanvasCache.set(sourceKey, out);
  }
  return out;
}

/**
 * Remaps an image/canvas sprite cleanly to a class skin palette with exact RGB lookup,
 * outline protection, weapon-mask protection, and per-(classId|skinId|sourceUrl) caching.
 */
export function getSkinnedSprite(
  img: HTMLImageElement | HTMLCanvasElement,
  classId: ClassId,
  skinId: string | null | undefined,
  weaponKey?: string,
  sourceUrl?: string
): HTMLCanvasElement {
  const sourceKey = getSourceCacheKey(img, sourceUrl);

  if (!skinId || !isSkinClassId(classId)) {
    return getUnmodifiedCanvas(img, sourceKey);
  }

  const compiledMap = getCompiledSkinMap(classId, skinId);
  if (!compiledMap || compiledMap.size === 0) {
    return getUnmodifiedCanvas(img, sourceKey);
  }

  const viewMaskKey = weaponKey ? `${classId}|${weaponKey}` : null;
  const cacheKey = `${classId}|${skinId}|${sourceKey}${weaponKey ? `|${weaponKey}` : ''}`;
  const cached = skinnedCanvasCache.get(cacheKey);
  if (cached) {
    return cached.canvas;
  }

  const { w, h } = getSourceDimensions(img);
  if (w <= 0 || h <= 0) {
    return getUnmodifiedCanvas(img, sourceKey);
  }

  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const ctx = out.getContext('2d');
  if (!ctx) {
    return getUnmodifiedCanvas(img, sourceKey);
  }

  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, 0, 0, w, h);

  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;

  const maskEntry = viewMaskKey ? weaponMasks.get(viewMaskKey) : undefined;
  const activeMask =
    maskEntry && maskEntry.mask && maskEntry.w === w && maskEntry.h === h
      ? maskEntry.mask
      : null;

  const totalPx = w * h;
  for (let i = 0; i < totalPx; i++) {
    const o = i * 4;
    if (d[o + 3] === 0) continue; // preserve fully transparent pixels

    const rgb = (d[o] << 16) | (d[o + 1] << 8) | d[o + 2];
    if (NEVER_REMAP_SET.has(rgb)) continue;

    if (activeMask && activeMask[i] && PROTECTED_WEAPON_SET.has(rgb)) {
      continue;
    }

    const mapped = compiledMap.get(rgb);
    if (mapped) {
      d[o] = mapped[0];
      d[o + 1] = mapped[1];
      d[o + 2] = mapped[2];
      // Alpha d[o + 3] preserved untouched
    }
  }

  ctx.putImageData(imgData, 0, 0);
  skinnedCanvasCache.set(cacheKey, {
    canvas: out,
    hadWeaponMask: activeMask !== null,
    viewMaskKey,
  });
  return out;
}
