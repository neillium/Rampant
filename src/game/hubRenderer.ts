import type { ArenaRect } from './engineTypesFallback';
import type { HubInteractableInstance, HubRoomId } from './hubObjects';
import type { OnboardingFactionRoom, OnboardingStep } from './meta';
import {
  isDoorRectDebugOverlayEnabled,
  renderDoorRectDebugOverlay,
  renderPixelHubDoor,
} from './doorSprites';
import { drawChorusSpire } from './chorusRoom';
import { drawHarvestBench } from './harvestRoom';
import { drawMendersBench, drawMendersCradle } from './mendersRoom';
import { getCorruptedTerminalSprite } from './setPieceSprites';
import {
  getBaseRingCanvas,
  getSegmentCanvas,
  getLampSprite,
  getScaledEmitterPlateSprite,
  renderTetherLightPillarColumn,
  TETHER_TEAL_PALETTE,
} from './tetherAnchorSprites';

import tetherShardUrl from '../assets/images/tether_shard_245061cf.png';

let cachedTetherShardImg: HTMLImageElement | null = null;

function getTetherShardImage(): HTMLImageElement {
  if (!cachedTetherShardImg) {
    const img = new Image();
    img.src = tetherShardUrl;
    cachedTetherShardImg = img;
  }
  return cachedTetherShardImg;
}

interface FactionGemPalette {
  readonly id: string;
  readonly dark: string;
  readonly mid: string;
  readonly light: string;
  readonly spec: string;
}

// Exact faction colors matching Menders (Teal), Harvest (Orange), Chorus-Bound (Violet)
const FACTION_GEM_PALETTES = {
  westTeal: {
    id: 'west_teal',
    dark: '#1A8A96',
    mid: '#2dd4bf',
    light: '#3FE0E0',
    spec: '#C0FBFF',
  },
  southOrange: {
    id: 'south_orange',
    dark: '#8F471C',
    mid: '#ea732e',
    light: '#FDBA74',
    spec: '#FFEDD5',
  },
  eastViolet: {
    id: 'east_violet',
    dark: '#4A237A',
    mid: '#a855f7',
    light: '#D8B4FE',
    spec: '#F3E8FF',
  },
} as const satisfies Record<string, FactionGemPalette>;

const factionGemCanvasCache = new Map<string, HTMLCanvasElement>();

/**
 * Bakes a crisp 13x13 art-px brass-framed diamond node containing a large 9x9
 * faceted gemstone in the exact faction color (Teal, Orange, or Violet).
 */
function getFactionGemNodeCanvas(
  pal: FactionGemPalette,
  bright: boolean
): HTMLCanvasElement | null {
  const key = `${pal.id}|${bright ? 'b' : 'n'}`;
  const cached = factionGemCanvasCache.get(key);
  if (cached) return cached;

  const size = 13;
  const half = 6;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = false;

  const brassHi = '#E8C766';
  const brassMid = '#A98A32';
  const brassDark = '#6F5A22';

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = x - half;
      const dy = y - half;
      const dist = Math.abs(dx) + Math.abs(dy);
      if (dist > 6) continue;

      if (dist === 6) {
        ctx.fillStyle = OUTLINE_DARK;
      } else if (dist === 5) {
        // 1-art-px brass bezel setting framing the colored gem
        ctx.fillStyle = dx + dy <= -1 ? brassHi : dx + dy >= 2 ? brassDark : brassMid;
      } else {
        // 9x9 faceted colored gemstone interior (dist <= 4, 41 colored pixels)
        const isSpec =
          (dx === -1 && dy === -2) ||
          (dx === -2 && dy === -1) ||
          (bright && dx === 0 && dy === 0);
        if (isSpec) {
          ctx.fillStyle = pal.spec;
        } else if (dist <= 1) {
          ctx.fillStyle = bright ? pal.spec : pal.light;
        } else if (dx + dy < 0) {
          ctx.fillStyle = pal.light;
        } else if (dx + dy > 2) {
          ctx.fillStyle = pal.dark;
        } else {
          ctx.fillStyle = pal.mid;
        }
      }
      ctx.fillRect(x, y, 1, 1);
    }
  }

  factionGemCanvasCache.set(key, canvas);
  return canvas;
}

const OUTLINE_DARK = '#0B1020';
const PANEL_BG = '#060a12';
const METAL_MID = '#2F4560';
const METAL_DARK = '#1C2740';
const PAD_PLATE = '#2B3B58';
const IVORY = '#ECE6D4';

function snap(n: number): number {
  return Math.round(n);
}

function drawOutlinedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  outline: string = OUTLINE_DARK
): void {
  const sx = snap(x);
  const sy = snap(y);
  const sw = snap(w);
  const sh = snap(h);
  ctx.fillStyle = outline;
  ctx.fillRect(sx - 1, sy - 1, sw + 2, sh + 2);
  ctx.fillStyle = fill;
  ctx.fillRect(sx, sy, sw, sh);
}

const PORTAL_PAL = {
  void: '#05080f',
  gunDark: '#1E2228',
  gun: '#2C313A',
  gunLight: '#4B5360',
  gunTrim: '#78808C',
  gunBright: '#C7CCD4',
  grime: '#3A3532',
  brassDark: '#8A6A28',
  brass: '#C9A24A',
  brassLight: '#ECC978',
  ochreDark: '#7C5A14',
  yellow: '#E6B82E',
  rustDark: '#8F471C',
  orange: '#D96828',
  harvestOrange: '#ea732e',
  menderDim: '#1A8A96',
  mender: '#2dd4bf',
  menderCyan: '#3FE0E0',
  menderIce: '#C0FBFF',
  chorusDeep: '#231738',
  chorusMid: '#3C2961',
  chorusDark: '#4A237A',
  chorusIndigo: '#7C5CFF',
  chorusViolet: '#a855f7',
  chorusLilac: '#9E82FF',
  chorusMagenta: '#D43FD0',
  chorusSilver: '#CFD3E2',
  bronzeShade: '#5C4F34',
  bronzeMain: '#7A6A45',
  copperShade: '#62402A',
  copperMain: '#8A5A3C',
  copperHi: '#A87450',
} as const;

const P = 2; // 1 art pixel = 2 CSS pixels

function pr(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  ax: number,
  ay: number,
  aw: number,
  ah: number,
  color: string
): void {
  ctx.fillStyle = color;
  ctx.fillRect(ox + ax * P, oy + ay * P, aw * P, ah * P);
}

function opr(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  ax: number,
  ay: number,
  aw: number,
  ah: number,
  fill: string,
  outline: string = OUTLINE_DARK
): void {
  pr(ctx, ox, oy, ax - 1, ay - 1, aw + 2, ah + 2, outline);
  pr(ctx, ox, oy, ax, ay, aw, ah, fill);
}

/**
 * Monumental asymmetric, patched-together Tether Portal centerpiece.
 * Drawn strictly on the 2px art-pixel grid (zero blur, zero gradients, zero alpha, zero red).
 * Base dais matches the 124x80 collider; gate wings & coil towers overhang above it.
 */
/**
 * Renders the Mother Tether base on the floor under the player:
 * - Outer ring: radius 44, steel, with 48 tick marks
 * - Main ring: radius 35, thick, with 12 segments
 * - Etched code ring: radius 22
 * - Center: brass octagon emitter, diameter 23
 * - Four brass lamps on diagonals, 23 out on each axis
 * - Three brass diamond nodes at radius 42 (west teal, south orange, east purple)
 */
export function drawMotherTetherBase(
  ctx: CanvasRenderingContext2D,
  item: HubInteractableInstance,
  isActive: boolean,
  time: number,
  chargeFrame: number | null = null,
  progress: number = 0
): void {
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.shadowBlur = 0;

  const scale = 2; // 2x pixel art scale matching hub ARENA_ART_PIXEL_SIZE
  const cx = item.cx;
  const cy = item.cy;

  const rOuter = 44;
  const rMain = 35;
  const rNode = 42;

  // 1. Outer ring: radius 44, steel
  const outerRingCanvas = getBaseRingCanvas(rOuter);
  if (outerRingCanvas) {
    const ow = outerRingCanvas.width * scale;
    const oh = outerRingCanvas.height * scale;
    ctx.drawImage(outerRingCanvas, Math.round(cx - ow * 0.5), Math.round(cy - oh * 0.5), ow, oh);
  }

  // 48 tick marks on the outer ring rim
  ctx.fillStyle = '#7A8BC0';
  for (let i = 0; i < 48; i++) {
    const ang = (i / 48) * Math.PI * 2;
    const tx = Math.round(cx + Math.cos(ang) * (rOuter - 1) * scale);
    const ty = Math.round(cy + Math.sin(ang) * (rOuter - 1) * scale);
    ctx.fillRect(tx, ty, scale, scale);
  }

  // 2. Main ring: radius 35, thick, with 12 segments
  const mainRingCanvas = getBaseRingCanvas(rMain);
  if (mainRingCanvas) {
    const mw = mainRingCanvas.width * scale;
    const mh = mainRingCanvas.height * scale;
    ctx.drawImage(mainRingCanvas, Math.round(cx - mw * 0.5), Math.round(cy - mh * 0.5), mw, mh);
  }

  // Segments grow smoothly clockwise like during extraction hold (0 -> 12)
  const isCharging = chargeFrame !== null;
  const effProg = isCharging ? 1 : progress;
  const isNearComplete = effProg >= 0.98;
  const litFullCount = isNearComplete ? 12 : Math.min(12, Math.floor(effProg * 12));
  const showHalfSeg = effProg > 0 && !isNearComplete && litFullCount < 12;

  const ringDrawW = (rMain * 2 + 2) * scale;
  const ringDrawX = Math.round(cx - ringDrawW * 0.5);
  const ringDrawY = Math.round(cy - ringDrawW * 0.5);

  for (let i = 0; i < litFullCount; i++) {
    const seg = getSegmentCanvas(rMain, i, 'full', TETHER_TEAL_PALETTE);
    if (seg) {
      ctx.drawImage(seg, ringDrawX, ringDrawY, ringDrawW, ringDrawW);
    }
  }
  if (showHalfSeg) {
    const halfSeg = getSegmentCanvas(rMain, litFullCount, 'half', TETHER_TEAL_PALETTE);
    if (halfSeg) {
      ctx.drawImage(halfSeg, ringDrawX, ringDrawY, ringDrawW, ringDrawW);
    }
  }

  // 3. Etched code ring: radius 22 (and 21), code grows clockwise like during extraction
  const ETCHED_CODE_BITS = 0b101101001101011010011011;
  const ETCHED_CODE_SLOTS = 24;
  const litCodeSlots = Math.floor(effProg * ETCHED_CODE_SLOTS);
  for (let s = 0; s < ETCHED_CODE_SLOTS; s++) {
    const ang = (s / ETCHED_CODE_SLOTS) * Math.PI * 2;
    const bitOn = ((ETCHED_CODE_BITS >>> s) & 1) === 1;
    const isLit = s < litCodeSlots || effProg >= 0.98;
    const codeColor = isLit
      ? (bitOn ? '#7FF0E4' : '#3FE0E0')
      : (bitOn ? '#3A4670' : '#252F52');
    ctx.fillStyle = codeColor;
    const ex = Math.round(cx + Math.cos(ang) * 22 * scale);
    const ey = Math.round(cy + Math.sin(ang) * 22 * scale);
    ctx.fillRect(ex, ey, scale, scale);
    if (bitOn) {
      const ex2 = Math.round(cx + Math.cos(ang) * 21 * scale);
      const ey2 = Math.round(cy + Math.sin(ang) * 21 * scale);
      ctx.fillRect(ex2, ey2, scale, scale);
    }
  }

  // 4. Center: brass octagon emitter, diameter 23 art px
  const emitterSprite = getScaledEmitterPlateSprite(23);
  if (emitterSprite) {
    const ew = emitterSprite.width * scale;
    const eh = emitterSprite.height * scale;
    ctx.drawImage(emitterSprite, Math.round(cx - ew * 0.5), Math.round(cy - eh * 0.5), ew, eh);
  }

  // 4b. Core Shard seated deeply inside the emitter's dark hole (under the player, like a gem in a ring)
  const shardImg = getTetherShardImage();
  if (shardImg.complete && shardImg.naturalWidth > 0) {
    // Shard source rect inside tether_shard image: 8x13 art px at (116, 26)
    const sx = 116;
    const sy = 26;
    const sw = 8;
    const sh = 13;
    const shardW = sw * scale; // 16 CSS px (snug inside the 18px inner well)
    const shardH = sh * scale; // 26 CSS px
    const shardX = Math.round(cx - shardW * 0.5);
    // Top tip pokes 1 art px above top rim (cy - 13); bottom rows plunge into the dark hole
    const shardY = Math.round(cy - 13);

    // Inner black hole bottom edge aligns with emitter sprite pixel row 15 bottom (cy + 9)
    const wellBottomY = Math.round(cy + 9);

    ctx.save();
    ctx.beginPath();
    ctx.rect(Math.round(cx - 12), Math.round(cy - 20), 24, wellBottomY - Math.round(cy - 20));
    ctx.clip();

    ctx.drawImage(shardImg, sx, sy, sw, sh, shardX, shardY, shardW, shardH);

    // Refraction glow centered on the seated crystal facets when charging or progressing
    if (effProg > 0.05 || isCharging) {
      const glowAlpha = isCharging
        ? 0.85
        : (0.28 + Math.sin(time * 5) * 0.14) * Math.min(1, effProg * 1.5);
      ctx.globalAlpha = glowAlpha;
      ctx.fillStyle = '#3FE0E0';
      ctx.fillRect(cx - 2 * scale, shardY + 3 * scale, 4 * scale, 5 * scale);
      ctx.globalAlpha = isCharging ? 0.55 : 0.3 * Math.min(1, effProg * 1.4);
      ctx.fillStyle = '#C0FBFF';
      ctx.fillRect(cx - scale, shardY + 4 * scale, 2 * scale, 3 * scale);
      ctx.globalAlpha = 1;
    }

    // Crisp recessed shadow band at the bottom of the well so the crystal visibly disappears down into it
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = OUTLINE_DARK;
    ctx.fillRect(Math.round(cx - 9), wellBottomY - scale, 18, scale);
    ctx.globalAlpha = 1;
    ctx.restore();

    // Redraw bottom socket bezel lip in front of the clipped crystal base (matches getScaledEmitterPlateSprite(23))
    ctx.fillStyle = OUTLINE_DARK;
    ctx.fillRect(Math.round(cx - 9), wellBottomY, 18, scale);
    ctx.fillStyle = '#6F5A22';
    ctx.fillRect(Math.round(cx - 3), wellBottomY, 6, scale);
  }

  // 5. Four brass lamps on diagonals, 23 out on each axis
  const lampSprite = getLampSprite(effProg >= 0.75 || isCharging ? 'bright' : 'warm', TETHER_TEAL_PALETTE);
  if (lampSprite) {
    const lw = lampSprite.width * scale;
    const lh = lampSprite.height * scale;
    const d23 = Math.round(23 * scale);
    const lampOffsets: readonly (readonly [number, number])[] = [
      [d23, d23],
      [-d23, d23],
      [d23, -d23],
      [-d23, -d23],
    ];
    for (const [lx, ly] of lampOffsets) {
      ctx.drawImage(lampSprite, Math.round(cx + lx - lw * 0.5), Math.round(cy + ly - lh * 0.5), lw, lh);
    }
  }

  // 6. Three larger brass-framed faction gem nodes at radius 42 (84 CSS px):
  // West = Teal (Menders), South = Orange (Harvest), East = Violet (Chorus-Bound)
  const nodeDist = rNode * scale;
  const gemsBright = effProg >= 0.5 || isCharging;
  const westGem = getFactionGemNodeCanvas(FACTION_GEM_PALETTES.westTeal, gemsBright);
  const southGem = getFactionGemNodeCanvas(FACTION_GEM_PALETTES.southOrange, gemsBright);
  const eastGem = getFactionGemNodeCanvas(FACTION_GEM_PALETTES.eastViolet, gemsBright);

  const drawNode = (img: HTMLCanvasElement | null, nx: number, ny: number) => {
    if (!img) return;
    const dw = img.width * scale;
    const dh = img.height * scale;
    ctx.drawImage(img, Math.round(nx - dw * 0.5), Math.round(ny - dh * 0.5), dw, dh);
  };

  drawNode(westGem, cx - nodeDist, cy);    // West Teal (Menders)
  drawNode(southGem, cx, cy + nodeDist);   // South Orange (Harvest)
  drawNode(eastGem, cx + nodeDist, cy);    // East Violet (Chorus-Bound)

  ctx.restore();
}

/**
 * Renders the Mother Tether Light Pillar refracting upward out of the seated Core Shard:
 * - Light Pillar and code stream rising from the center crystal, growing smoothly with progress
 */
export function drawMotherTetherPillarAndShard(
  ctx: CanvasRenderingContext2D,
  item: HubInteractableInstance,
  isActive: boolean,
  time: number,
  chargeFrame: number | null = null,
  progress: number = 0
): void {
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.shadowBlur = 0;

  const scale = 2;
  const cx = item.cx;
  const cy = item.cy;

  const isCharging = chargeFrame !== null;
  const effProg = isCharging ? 1 : progress;

  // Light pillar & code stream refracting up from the seated Core Shard:
  // Idle = 24, growing smoothly up to 44 as progress reaches 1; interact flare = 68
  const baseTargetH = Math.round(24 + effProg * (44 - 24));
  const pillarHeight = isCharging ? 68 : baseTargetH;
  const pillarBaseY = cy - 2 * scale;

  renderTetherLightPillarColumn(ctx, {
    cx,
    baseY: pillarBaseY,
    heightArt: pillarHeight,
    bandCount: isCharging ? 3 : effProg > 0.6 ? 2 : 1,
    worldTime: time,
    artPx: scale,
    beamHalfWArt: 11, // 22 wide in art px
  });

  ctx.restore();
}

export function drawTetherPortal(
  ctx: CanvasRenderingContext2D,
  item: HubInteractableInstance,
  isActive: boolean,
  time: number,
  chargeFrame: number | null = null,
  progress: number = 0
): void {
  drawMotherTetherBase(ctx, item, isActive, time, chargeFrame, progress);
}

/**
 * Placeholder renderer for the Collections display plinth / cabinet.
 * Swap internals later with a pixel sprite without changing Hub logic.
 */
export function drawCollections(
  ctx: CanvasRenderingContext2D,
  item: HubInteractableInstance,
  isActive: boolean,
  time: number
): void {
  const { x, y, w, h } = item.rect;
  const bob = Math.floor(time * 2) % 2 === 0 ? 0 : -2;

  ctx.save();
  ctx.imageSmoothingEnabled = false;

  // Pedestal base (lightened above padPlate, crisp 1-art-px rim + shade)
  drawOutlinedRect(ctx, x, y + 12, w, h - 12, METAL_MID);
  ctx.fillStyle = PORTAL_PAL.gunTrim;
  ctx.fillRect(x, y + 12, w, P);
  ctx.fillRect(x, y + 12, P, h - 12);
  ctx.fillStyle = PANEL_BG;
  ctx.fillRect(x, y + h - P, w, P);
  ctx.fillRect(x + w - P, y + 12, P, h - 12);

  // Display cabinet glass/frame top
  drawOutlinedRect(ctx, x + 4, y, w - 8, 16, '#0d1626');
  ctx.fillStyle = PORTAL_PAL.brassLight;
  ctx.fillRect(x + 4, y, w - 8, P);
  ctx.fillRect(x + 4, y, P, 16);
  ctx.fillStyle = METAL_DARK;
  ctx.fillRect(x + w - 4 - P, y, P, 16);

  // Cabinet brass trim bar + bright top edge
  ctx.fillStyle = item.color;
  ctx.fillRect(x + 2, y + 14, w - 4, 3);
  ctx.fillStyle = PORTAL_PAL.brassLight;
  ctx.fillRect(x + 2, y + 14, w - 4, 1);

  // Three crisp pixel relic pips inside the cabinet
  ctx.fillStyle = PORTAL_PAL.menderIce;
  ctx.fillRect(x + 10, y + 6 + bob, 4, 4);
  ctx.fillStyle = IVORY;
  ctx.fillRect(x + Math.round(w / 2) - 2, y + 5 - bob, 4, 6);
  ctx.fillStyle = PORTAL_PAL.brassLight;
  ctx.fillRect(x + Math.round(w / 2) - 2, y + 9 - bob, 4, 2);
  ctx.fillStyle = PORTAL_PAL.menderIce;
  ctx.fillRect(x + w - 14, y + 6 + bob, 4, 4);

  // Front shelf slats (higher-contrast gunTrim + dark recess underneath)
  ctx.fillStyle = PORTAL_PAL.gunTrim;
  ctx.fillRect(x + 6, y + 21, w - 12, 2);
  ctx.fillRect(x + 6, y + 27, w - 12, 2);
  ctx.fillStyle = METAL_DARK;
  ctx.fillRect(x + 6, y + 23, w - 12, 1);
  ctx.fillRect(x + 6, y + 29, w - 12, 1);

  if (isActive) {
    drawActiveOutline(ctx, x - 3, y - 3, w + 6, h + 6, item.color, PORTAL_PAL.brassLight);
  }
  ctx.restore();
}

/**
 * Placeholder renderer for the Upgrades terminal console.
 * Swap internals later with a pixel sprite without changing Hub logic.
 */
export function drawUpgradesTerminal(
  ctx: CanvasRenderingContext2D,
  item: HubInteractableInstance,
  isActive: boolean,
  time: number
): void {
  const { x, y, w, h } = item.rect;
  const blink = Math.floor(time * 3) % 2 === 0;

  ctx.save();
  ctx.imageSmoothingEnabled = false;

  // Lower console body (lightened above padPlate, crisp top-left rim & bottom-right shade)
  drawOutlinedRect(ctx, x, y + 14, w, h - 14, METAL_MID);
  ctx.fillStyle = PORTAL_PAL.gunTrim;
  ctx.fillRect(x, y + 14, w, P);
  ctx.fillRect(x, y + 14, P, h - 14);
  ctx.fillStyle = PANEL_BG;
  ctx.fillRect(x, y + h - P, w, P);
  ctx.fillRect(x + w - P, y + 14, P, h - 14);

  // Monitor housing
  drawOutlinedRect(ctx, x + 3, y, w - 6, 18, PORTAL_PAL.gunLight);
  ctx.fillStyle = PORTAL_PAL.gunBright;
  ctx.fillRect(x + 3, y, w - 6, P);
  ctx.fillRect(x + 3, y, P, 18);
  ctx.fillStyle = METAL_DARK;
  ctx.fillRect(x + w - 3 - P, y, P, 18);
  ctx.fillRect(x + 3, y + 18 - P, w - 6, P);

  // Screen face
  drawOutlinedRect(ctx, x + 6, y + 3, w - 12, 11, PANEL_BG);
  ctx.fillStyle = PORTAL_PAL.menderDim;
  ctx.fillRect(x + 6, y + 3, w - 12, 1);
  ctx.fillRect(x + 6, y + 3, 1, 11);

  // Pixel terminal screen bars (brightest cyan/ice values, no blur, no gradients)
  ctx.fillStyle = PORTAL_PAL.menderIce;
  ctx.fillRect(x + 9, y + 6, 14, 2);
  ctx.fillStyle = item.color;
  ctx.fillRect(x + 9, y + 10, blink ? 22 : 12, 2);
  ctx.fillStyle = PORTAL_PAL.brassLight;
  ctx.fillRect(x + w - 12, y + 6, 3, 2);

  // Keyboard strip / brass trim
  ctx.fillStyle = PORTAL_PAL.brassLight;
  ctx.fillRect(x + 6, y + 18, w - 12, 2);
  ctx.fillStyle = IVORY;
  ctx.fillRect(x + 8, y + 24, 4, 2);
  ctx.fillRect(x + 15, y + 24, 4, 2);
  ctx.fillRect(x + 22, y + 24, 4, 2);
  ctx.fillRect(x + 29, y + 24, 4, 2);

  if (isActive) {
    drawActiveOutline(ctx, x - 3, y - 3, w + 6, h + 6, item.color, PORTAL_PAL.menderIce);
  }
  ctx.restore();
}

/**
 * Renders the Hub's neutral Archive terminal by reusing the exact 22x24 corrupted terminal
 * kiosk sprite with calm cyan scanlines matching the Orphaned Stabilizer core.
 */
export function drawArchiveTerminal(
  ctx: CanvasRenderingContext2D,
  item: HubInteractableInstance,
  isActive: boolean,
  time: number
): void {
  const { x, y, w, h } = item.rect;
  const sprite = getCorruptedTerminalSprite();

  ctx.save();
  ctx.imageSmoothingEnabled = false;

  if (sprite) {
    const sx = snap(x);
    const sy = snap(y);
    ctx.drawImage(sprite, sx, sy, w, h);

    // Calm neutral cyan CRT scanlines & header bar inside screen bay (7..14 x 5..10 in art coords)
    const scanStep = Math.floor(time * 3) % 4;
    const scanY1 = 5 + ((scanStep * 2) % 5);
    const blink = Math.floor(time * 2) % 2 === 0;

    // Header strip & side status pip
    ctx.fillStyle = PORTAL_PAL.menderDim;
    ctx.fillRect(sx + 7 * P, sy + 5 * P, 8 * P, P);
    ctx.fillStyle = item.color;
    ctx.fillRect(sx + 7 * P, sy + scanY1 * P, 8 * P, P);
    ctx.fillStyle = PORTAL_PAL.menderIce;
    ctx.fillRect(sx + 8 * P, sy + 6 * P, blink ? 5 * P : 3 * P, P);
    ctx.fillStyle = item.accentColor;
    ctx.fillRect(sx + 14 * P, sy + 6 * P, P, P);

    // Crisp keyboard console LED pips
    ctx.fillStyle = item.color;
    ctx.fillRect(sx + 7 * P, sy + 14 * P, 2 * P, P);
    ctx.fillStyle = blink ? PORTAL_PAL.menderIce : PORTAL_PAL.menderDim;
    ctx.fillRect(sx + 11 * P, sy + 14 * P, P, P);
  } else {
    drawUpgradesTerminal(ctx, item, isActive, time);
    ctx.restore();
    return;
  }

  if (isActive) {
    drawActiveOutline(ctx, x - 3, y - 3, w + 6, h + 6, item.color, PORTAL_PAL.menderIce);
  }
  ctx.restore();
}

/**
 * Renders the Hub Operative Lockers bank (3 steel locker bays for Conduit, Firewall, Glitch)
 * strictly on the 2px art-pixel grid (1px #0B1020 outline, zero blur, zero gradients, zero red).
 */
export function drawLockers(
  ctx: CanvasRenderingContext2D,
  item: HubInteractableInstance,
  isActive: boolean,
  time: number
): void {
  const { x, y, w, h } = item.rect;
  const sx = snap(x / P) * P;
  const sy = snap(y / P) * P;
  const sw = snap(w / P) * P;
  const sh = snap(h / P) * P;
  const blink = Math.floor(time * 2) % 2 === 0;

  ctx.save();
  ctx.imageSmoothingEnabled = false;

  // Main locker bank casing
  drawOutlinedRect(ctx, sx, sy, sw, sh, METAL_MID);
  // 1px art-pixel top-left bright rim & bottom-right dark shade
  ctx.fillStyle = PORTAL_PAL.gunBright;
  ctx.fillRect(sx, sy, sw, P);
  ctx.fillRect(sx, sy, P, sh);
  ctx.fillStyle = PANEL_BG;
  ctx.fillRect(sx, sy + sh - P, sw, P);
  ctx.fillRect(sx + sw - P, sy, P, sh);

  // Brass header nameplate trim strip
  ctx.fillStyle = PORTAL_PAL.brass;
  ctx.fillRect(sx + P, sy + P, sw - P * 2, P);
  ctx.fillStyle = PORTAL_PAL.brassLight;
  ctx.fillRect(sx + P, sy + P, sw - P * 2, 1);

  // Base plinth kickplate
  ctx.fillStyle = METAL_DARK;
  ctx.fillRect(sx + P, sy + sh - P * 3, sw - P * 2, P * 2);
  ctx.fillStyle = PORTAL_PAL.gunLight;
  ctx.fillRect(sx + P, sy + sh - P * 3, sw - P * 2, 1);

  // 3 operative locker bays (Conduit cyan, Firewall amber, Glitch violet)
  const bayColors = ['#22d3ee', '#f59e0b', '#a855f7'] as const;
  const bayGap = P;
  const innerW = sw - P * 4;
  const bayW = Math.floor((innerW - bayGap * 2) / 3);
  const bayTop = sy + P * 3;
  const bayH = sh - P * 7;

  for (let i = 0; i < 3; i++) {
    const bx = sx + P * 2 + i * (bayW + bayGap);
    // Recessed door seam
    drawOutlinedRect(ctx, bx, bayTop, bayW, bayH, PORTAL_PAL.gun);
    // Top-left door highlight
    ctx.fillStyle = PORTAL_PAL.gunLight;
    ctx.fillRect(bx, bayTop, bayW, P);
    ctx.fillRect(bx, bayTop, P, bayH - P);
    ctx.fillStyle = PORTAL_PAL.gunDark;
    ctx.fillRect(bx + bayW - P, bayTop + P, P, bayH - P);

    // Top louver vents
    ctx.fillStyle = PANEL_BG;
    ctx.fillRect(bx + P * 2, bayTop + P * 2, Math.max(P, bayW - P * 4), P);
    ctx.fillRect(bx + P * 2, bayTop + P * 4, Math.max(P, bayW - P * 4), P);

    // Class-colored indicator pip (subtle stepped pulse on active locker)
    ctx.fillStyle = isActive && blink ? IVORY : bayColors[i];
    ctx.fillRect(bx + P * 2, bayTop + P * 6, P * 2, P);

    // Vertical brass handle on right edge of each door
    ctx.fillStyle = PORTAL_PAL.brassLight;
    ctx.fillRect(bx + bayW - P * 2, bayTop + Math.round(bayH * 0.5), P, P * 3);
    ctx.fillStyle = OUTLINE_DARK;
    ctx.fillRect(bx + bayW - P * 2, bayTop + Math.round(bayH * 0.5) + P * 3, P, 1);

    // Lower vent slot
    ctx.fillStyle = PANEL_BG;
    ctx.fillRect(bx + P * 2, bayTop + bayH - P * 3, Math.max(P, bayW - P * 4), P);
  }

  // Side corner bolts
  ctx.fillStyle = PORTAL_PAL.brassLight;
  ctx.fillRect(sx + P, sy + sh - P * 2, P, P);
  ctx.fillRect(sx + sw - P * 2, sy + sh - P * 2, P, P);

  if (isActive) {
    drawActiveOutline(ctx, sx - 3, sy - 3, sw + 6, sh + 6, item.color, PORTAL_PAL.brassLight);
  }
  ctx.restore();
}

function getDoorPalette(item: HubInteractableInstance): {
  rim: string;
  alt: string;
  shade: string;
} {
  if (item.factionId === 'wardens') {
    return {
      rim: PORTAL_PAL.yellow,
      alt: PORTAL_PAL.orange,
      shade: PORTAL_PAL.rustDark,
    };
  }
  if (item.factionId === 'brokers') {
    return {
      rim: PORTAL_PAL.chorusSilver,
      alt: PORTAL_PAL.chorusLilac,
      shade: PORTAL_PAL.chorusMid,
    };
  }
  return {
    rim: PORTAL_PAL.menderIce,
    alt: PORTAL_PAL.menderCyan,
    shade: PORTAL_PAL.menderDim,
  };
}

/**
 * Renders Hub faction doors using the unified pixel-art door sprite kit with
 * faction themes (Menders: brass + crystals in brass cradles + warm light;
 * Harvest: industrial frame + salvage crates/scrap; Chorus-Bound: obsidian +
 * cold magenta/indigo filaments around data-spire; zero red).
 * Also draws the always-visible faction name by the doorway in the pixel UI font.
 */
export function drawDoor(
  ctx: CanvasRenderingContext2D,
  item: HubInteractableInstance,
  isActive: boolean,
  time: number
): void {
  const { x, y, w, h } = item.rect;
  const cx = item.cx;
  const cy = item.cy;
  const dir = item.doorDir ?? 'south';
  const pal = getDoorPalette(item);
  const factionId = item.factionId ?? 'vanguard';

  ctx.save();
  ctx.imageSmoothingEnabled = false;

  renderPixelHubDoor(ctx, {
    dir,
    rect: item.rect,
    factionId,
    worldTime: time,
    artPx: P,
  });

  if (isActive) {
    drawActiveOutline(ctx, x - 3, y - 3, w + 6, h + 6, item.color, pal.rim);
  }

  // Always-visible faction name pixel plate next to each doorway (pixel UI font, 1px #0B1020 outline, zero red)
  const sign = getHubDoorSignBounds(ctx, item);
  const { x: lx, y: ly, w: bw, h: bh, outlinePx, isSubroomExit, isMendersExit, isHarvestExit, isChorusExit, arrowZoneW } = sign;
  ctx.fillStyle = OUTLINE_DARK;
  ctx.fillRect(sign.outerX, sign.outerY, sign.outerW, sign.outerH);
  ctx.fillStyle = isSubroomExit
    ? isActive
      ? isChorusExit
        ? PORTAL_PAL.chorusSilver
        : PORTAL_PAL.brassLight
      : isHarvestExit
      ? PORTAL_PAL.rustDark
      : isChorusExit
      ? PORTAL_PAL.chorusDark
      : PORTAL_PAL.brassDark
    : isActive
    ? pal.rim
    : pal.shade;
  ctx.fillRect(lx, ly, bw, bh);
  ctx.fillStyle = isSubroomExit
    ? isActive
      ? isChorusExit
        ? PORTAL_PAL.chorusSilver
        : PORTAL_PAL.brassLight
      : isHarvestExit
      ? PORTAL_PAL.harvestOrange
      : isChorusExit
      ? PORTAL_PAL.chorusViolet
      : PORTAL_PAL.brass
    : isActive
    ? pal.rim
    : item.color;
  ctx.fillRect(lx, ly, bw, isSubroomExit ? 1 : P);
  ctx.fillStyle = PANEL_BG;
  const innerInset = isSubroomExit ? 1 : P;
  ctx.fillRect(lx + innerInset, ly + innerInset, bw - innerInset * 2, bh - innerInset * 2);
  // Corner plate rivets
  ctx.fillStyle = isHarvestExit
    ? PORTAL_PAL.yellow
    : isChorusExit
    ? PORTAL_PAL.chorusSilver
    : isMendersExit
    ? PORTAL_PAL.brass
    : pal.rim;
  ctx.fillRect(lx + P, ly + P, P, P);
  ctx.fillRect(lx + bw - P * 2, ly + P, P, P);
  ctx.fillRect(lx + P, ly + bh - P * 2, P, P);
  ctx.fillRect(lx + bw - P * 2, ly + bh - P * 2, P, P);

  ctx.fillStyle = IVORY;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    item.label,
    isSubroomExit
      ? lx + arrowZoneW + Math.round((bw - arrowZoneW) / 2) - 2
      : lx + Math.round(bw / 2),
    ly + Math.round(bh / 2) + 1
  );

  if (isSubroomExit) {
    const ax = snap(lx + 6);
    const ay = snap(ly + 6);
    if (isHarvestExit) {
      // Small pixel arrow pointing UP into the north exit door back to Blind Spot Hub
      ctx.fillStyle = PORTAL_PAL.yellow;
      ctx.fillRect(ax + 2, ay, 2, 2); // pointed tip (up)
      ctx.fillStyle = PORTAL_PAL.harvestOrange;
      ctx.fillRect(ax, ay + 2, 6, 2); // chevron shoulders
      ctx.fillRect(ax + 2, ay + 4, 2, 4); // vertical shaft
    } else if (isChorusExit) {
      // Small pixel silver-violet arrow pointing LEFT into the west exit door back to Blind Spot Hub
      ctx.fillStyle = PORTAL_PAL.chorusSilver;
      ctx.fillRect(ax, ay + 3, 2, 2); // pointed tip (left)
      ctx.fillStyle = PORTAL_PAL.chorusViolet;
      ctx.fillRect(ax + 2, ay + 1, 2, 6); // chevron shoulders
      ctx.fillRect(ax + 4, ay + 3, 4, 2); // horizontal shaft
    } else {
      // Small pixel brass arrow on the doorway-aligned left side pointing down into the door frame
      ctx.fillStyle = PORTAL_PAL.brass;
      ctx.fillRect(ax + 2, ay, 2, 5); // vertical shaft
      ctx.fillRect(ax, ay + 4, 6, 2); // chevron shoulders
      ctx.fillStyle = PORTAL_PAL.brassLight;
      ctx.fillRect(ax + 2, ay + 6, 2, 2); // pointed tip
    }
  }

  if (import.meta.env.DEV && isDoorRectDebugOverlayEnabled()) {
    renderDoorRectDebugOverlay(
      ctx,
      [{ dir, rect: item.rect, tag: `HUB ${item.label}` }],
      P
    );
  }

  ctx.restore();
}

/** Crisp pixel corner-bracket outline highlight for the active closest interactable (one step brighter, zero glow/blur). */
function drawActiveOutline(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  brightColor: string = IVORY
): void {
  const sx = snap(x);
  const sy = snap(y);
  const sw = snap(w);
  const sh = snap(h);
  const len = 10;

  const drawCorners = (offset: number, size: number) => {
    // Top-left
    ctx.fillRect(sx - offset, sy - offset, len + offset * 2, size);
    ctx.fillRect(sx - offset, sy - offset, size, len + offset * 2);
    // Top-right
    ctx.fillRect(sx + sw - len - offset, sy - offset, len + offset * 2, size);
    ctx.fillRect(sx + sw - size + offset, sy - offset, size, len + offset * 2);
    // Bottom-left
    ctx.fillRect(sx - offset, sy + sh - size + offset, len + offset * 2, size);
    ctx.fillRect(sx - offset, sy + sh - len - offset, size, len + offset * 2);
    // Bottom-right
    ctx.fillRect(sx + sw - len - offset, sy + sh - size + offset, len + offset * 2, size);
    ctx.fillRect(sx + sw - size + offset, sy + sh - len - offset, size, len + offset * 2);
  };

  ctx.fillStyle = OUTLINE_DARK;
  drawCorners(1, 4);
  ctx.fillStyle = brightColor;
  drawCorners(0, 2);

  // Crisp corner pip accent in object primary color for clear active step-up
  ctx.fillStyle = color;
  ctx.fillRect(sx + 2, sy + 2, 2, 2);
  ctx.fillRect(sx + sw - 4, sy + 2, 2, 2);
  ctx.fillRect(sx + 2, sy + sh - 4, 2, 2);
  ctx.fillRect(sx + sw - 4, sy + sh - 4, 2, 2);
}

export function drawMendersCradleItem(
  ctx: CanvasRenderingContext2D,
  item: HubInteractableInstance,
  isActive: boolean,
  time: number,
  reducedMotion = false
): void {
  drawMendersCradle(ctx, item, isActive, time, drawActiveOutline, reducedMotion);
}

export function drawMendersBenchItem(
  ctx: CanvasRenderingContext2D,
  item: HubInteractableInstance,
  isActive: boolean,
  time: number,
  reducedMotion = false
): void {
  drawMendersBench(ctx, item, isActive, time, drawActiveOutline, reducedMotion);
}

export function drawHarvestBenchItem(
  ctx: CanvasRenderingContext2D,
  item: HubInteractableInstance,
  isActive: boolean,
  time: number,
  reducedMotion = false
): void {
  drawHarvestBench(ctx, item, isActive, time, drawActiveOutline, reducedMotion);
}

export function drawChorusSpireItem(
  ctx: CanvasRenderingContext2D,
  item: HubInteractableInstance,
  isActive: boolean,
  time: number,
  reducedMotion = false
): void {
  drawChorusSpire(ctx, item, isActive, time, drawActiveOutline, reducedMotion);
}

/** Renders all Hub interactables and faction doors via their single swappable draw functions. */
export function drawHubInteractables(
  ctx: CanvasRenderingContext2D,
  items: readonly HubInteractableInstance[],
  activeId: string | null,
  time: number
): void {
  for (const item of items) {
    const isActive = item.id === activeId;
    switch (item.kind) {
      case 'tether_portal':
        drawTetherPortal(ctx, item, isActive, time);
        break;
      case 'collections':
        drawCollections(ctx, item, isActive, time);
        break;
      case 'upgrades':
        drawUpgradesTerminal(ctx, item, isActive, time);
        break;
      case 'archive':
        drawArchiveTerminal(ctx, item, isActive, time);
        break;
      case 'lockers':
        drawLockers(ctx, item, isActive, time);
        break;
      case 'door':
        drawDoor(ctx, item, isActive, time);
        break;
      case 'menders_cradle':
        drawMendersCradleItem(ctx, item, isActive, time);
        break;
      case 'menders_bench':
        drawMendersBenchItem(ctx, item, isActive, time);
        break;
      case 'harvest_bench':
        drawHarvestBenchItem(ctx, item, isActive, time);
        break;
      case 'chorus_spire':
        drawChorusSpireItem(ctx, item, isActive, time);
        break;
    }
  }
}

export interface HubDoorSignBounds {
  x: number;
  y: number;
  w: number;
  h: number;
  outerX: number;
  outerY: number;
  outerW: number;
  outerH: number;
  outlinePx: number;
  isSubroomExit: boolean;
  isMendersExit: boolean;
  isHarvestExit: boolean;
  isChorusExit: boolean;
  arrowZoneW: number;
}

export function getHubDoorSignBounds(
  ctx: CanvasRenderingContext2D,
  item: HubInteractableInstance
): HubDoorSignBounds {
  const { x, y, w } = item.rect;
  const cx = item.cx;
  const cy = item.cy;
  const dir = item.doorDir ?? 'south';
  ctx.save();
  ctx.font = 'bold 11px "Silkscreen", "DotGothic16", monospace';
  const tw = Math.ceil(ctx.measureText(item.label).width);
  ctx.restore();

  const isMendersExit = item.id === 'door_menders_exit';
  const isHarvestExit = item.id === 'door_harvest_exit';
  const isChorusExit = item.id === 'door_chorus_exit';
  const isSubroomExit = isMendersExit || isHarvestExit || isChorusExit;
  const padX = 8;
  const arrowZoneW = isSubroomExit ? 12 : 0;
  const bh = 20;
  const bw = Math.ceil((tw + padX * 2 + arrowZoneW) / P) * P;
  let lx = cx - Math.round(bw / 2);
  let ly = y - bh - 10;

  if (isMendersExit) {
    lx = snap(x - 4);
    ly = snap(y - bh - 12);
  } else if (isChorusExit) {
    lx = snap(x - bw + w + 4);
    ly = snap(y - bh - 12);
  } else if (isHarvestExit) {
    lx = cx - Math.round(bw / 2);
    ly = snap(y - bh - 10);
  } else if (dir === 'north') {
    lx = cx - Math.round(bw / 2);
    ly = snap(y - bh - 10);
  } else if (dir === 'west') {
    lx = x + w + 8;
    ly = cy - Math.round(bh / 2);
  } else if (dir === 'east') {
    lx = x - bw - 8;
    ly = cy - Math.round(bh / 2);
  } else if (dir === 'south') {
    lx = cx - Math.round(bw / 2);
    ly = y - bh - 10;
  }

  lx = snap(lx);
  ly = snap(ly);
  const outlinePx = isSubroomExit ? 1 : P;
  return {
    x: lx,
    y: ly,
    w: bw,
    h: bh,
    outerX: lx - outlinePx,
    outerY: ly - outlinePx,
    outerW: bw + outlinePx * 2,
    outerH: bh + outlinePx * 2,
    outlinePx,
    isSubroomExit,
    isMendersExit,
    isHarvestExit,
    isChorusExit,
    arrowZoneW,
  };
}

export interface HubActivePromptLayout {
  anchorX: number;
  anchorY: number;
  promptText: string;
  promptBox: { x: number; y: number; w: number; h: number };
  promptOuter: { x: number; y: number; w: number; h: number };
  nameBox: { x: number; y: number; w: number; h: number } | null;
  nameOuter: { x: number; y: number; w: number; h: number } | null;
}

export function getHubActivePromptLayout(
  ctx: CanvasRenderingContext2D,
  item: HubInteractableInstance,
  gamepadConnected: boolean
): HubActivePromptLayout {
  const keyText = gamepadConnected ? 'A' : 'E';
  const verb = item.promptVerb ?? 'OPEN';
  const promptText = `[${keyText}] ${verb}`;
  const dir = item.doorDir;

  ctx.save();
  ctx.font = 'bold 12px monospace';
  const promptW = Math.ceil(ctx.measureText(promptText).width) + 16;
  const nameW = !item.alwaysShowLabel
    ? Math.ceil(ctx.measureText(item.label).width) + 16
    : 0;
  ctx.restore();

  let anchorX = item.cx;
  let anchorY =
    item.kind === 'tether_portal'
      ? item.rect.y - 12
      : item.kind === 'menders_cradle'
      ? item.rect.y - 24
      : item.kind === 'chorus_spire'
      ? item.rect.y - 62
      : item.kind === 'menders_bench' || item.kind === 'harvest_bench'
      ? item.rect.y - 16
      : item.kind === 'tuner'
      ? item.rect.y - 8
      : item.rect.y - 12;

  if (dir === 'north') {
    anchorX = item.cx;
    anchorY = item.rect.y + item.rect.h + 36;
  } else if (dir === 'west') {
    anchorX = item.rect.x + item.rect.w + 56;
    anchorY = item.cy - 22;
  } else if (dir === 'east') {
    anchorX = item.rect.x - 62;
    anchorY = item.cy - 22;
  } else if (dir === 'south') {
    anchorX = item.cx;
    anchorY = item.rect.y - 38;
  }

  const px = snap(anchorX - Math.round(promptW / 2));
  const rawPy = snap(anchorY - 21);
  const py = item.kind === 'tether_portal' ? Math.max(16, rawPy) : Math.max(24, rawPy);
  const promptBox = { x: px, y: py, w: promptW, h: 21 };
  const promptOuter = { x: px - 1, y: py - 1, w: promptW + 2, h: 23 };

  let nameBox: { x: number; y: number; w: number; h: number } | null = null;
  let nameOuter: { x: number; y: number; w: number; h: number } | null = null;
  if (!item.alwaysShowLabel) {
    const nx = snap(anchorX - Math.round(nameW / 2));
    const ny = Math.max(2, py - 24);
    nameBox = { x: nx, y: ny, w: nameW, h: 20 };
    nameOuter = { x: nx - 1, y: ny - 1, w: nameW + 2, h: 22 };
  }

  return { anchorX, anchorY, promptText, promptBox, promptOuter, nameBox, nameOuter };
}

/**
 * Draws the in-range object label (for non-door interactables) and the `[E] OPEN` / `[A] INSPECT` prompt
 * above the single active closest interactable.
 */
export function drawHubActivePrompt(
  ctx: CanvasRenderingContext2D,
  item: HubInteractableInstance | null,
  gamepadConnected: boolean
): void {
  if (!item) return;

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.font = 'bold 12px monospace';
  const layout = getHubActivePromptLayout(ctx, item, gamepadConnected);
  const { promptText, promptBox, promptOuter, nameBox, nameOuter } = layout;

  // Prompt badge (pixel-snapped 1px #0B1020 outline + solid 1px color border + crisp bright text)
  ctx.fillStyle = OUTLINE_DARK;
  ctx.fillRect(promptOuter.x, promptOuter.y, promptOuter.w, promptOuter.h);
  ctx.fillStyle = item.color;
  ctx.fillRect(promptBox.x, promptBox.y, promptBox.w, promptBox.h);
  ctx.fillStyle = PANEL_BG;
  ctx.fillRect(promptBox.x + 1, promptBox.y + 1, promptBox.w - 2, promptBox.h - 2);
  ctx.fillStyle = IVORY;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(promptText, promptBox.x + Math.round(promptBox.w / 2), promptBox.y + 11);

  // Object name label shown only when player is in range (non-doors)
  if (nameBox && nameOuter) {
    ctx.fillStyle = OUTLINE_DARK;
    ctx.fillRect(nameOuter.x, nameOuter.y, nameOuter.w, nameOuter.h);
    ctx.fillStyle = PORTAL_PAL.gunTrim;
    ctx.fillRect(nameBox.x, nameBox.y, nameBox.w, nameBox.h);
    ctx.fillStyle = PANEL_BG;
    ctx.fillRect(nameBox.x + 1, nameBox.y + 1, nameBox.w - 2, nameBox.h - 2);
    ctx.fillStyle = IVORY;
    ctx.fillText(item.label, nameBox.x + Math.round(nameBox.w / 2), nameBox.y + 10.5);
  }

  ctx.restore();
}

/**
 * Draws the single-line pixel dialog plaque when inspecting the Menders Core Shard cradle.
 */
export function drawHubInspectQuote(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  viewH: number,
  roomArena: ArenaRect,
  text: string
): void {
  if (!text) return;

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.font = 'bold 12px monospace';
  const tw = Math.ceil(ctx.measureText(text).width);
  const bw = Math.min(viewW - 24, Math.ceil((tw + 28) / P) * P);
  const bh = 28;
  const bx = snap((viewW - bw) / 2);
  const preferredY = snap(roomArena.y + roomArena.h + 10);
  const by = Math.min(viewH - bh - 12, preferredY);

  ctx.fillStyle = OUTLINE_DARK;
  ctx.fillRect(bx - P, by - P, bw + P * 2, bh + P * 2);
  ctx.fillStyle = PORTAL_PAL.brass;
  ctx.fillRect(bx, by, bw, bh);
  ctx.fillStyle = PORTAL_PAL.brassLight;
  ctx.fillRect(bx, by, bw, P);
  ctx.fillStyle = PANEL_BG;
  ctx.fillRect(bx + P, by + P, bw - P * 2, bh - P * 2);
  // Subtle teal corner rivets matching Menders plaque style
  ctx.fillStyle = PORTAL_PAL.menderCyan;
  ctx.fillRect(bx + P, by + P, P, P);
  ctx.fillRect(bx + bw - P * 2, by + P, P, P);
  ctx.fillRect(bx + P, by + bh - P * 2, P, P);
  ctx.fillRect(bx + bw - P * 2, by + bh - P * 2, P, P);

  ctx.fillStyle = IVORY;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, bx + Math.round(bw / 2), by + Math.round(bh / 2) + 1);
  ctx.restore();
}

/**
 * Hub minimap anchored in the exact same top-right position/style as renderSectorMinimap.
 * Shows the Blind Spot Hub, connected Menders Room (West), Harvest Room (South),
 * and Chorus-Bound Room (East), highlighting the active room, player position, interactables, and doors.
 */
export function drawHubMinimap(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  activeRoomId: HubRoomId,
  hubArena: ArenaRect,
  mendersArena: ArenaRect,
  playerX: number,
  playerY: number,
  hubItems: readonly HubInteractableInstance[],
  mendersItems: readonly HubInteractableInstance[],
  activeId: string | null,
  topAnchorY?: number,
  harvestArena?: ArenaRect,
  harvestItems?: readonly HubInteractableInstance[],
  chorusArena?: ArenaRect,
  chorusItems?: readonly HubInteractableInstance[],
  onboardingStep?: OnboardingStep,
  visitedFactions?: readonly OnboardingFactionRoom[],
  worldTime = 0
): void {
  const hubW = 74;
  const hubH = 54;
  const bridgeW = 5;
  const mendW = 42;
  const mendH = 32;
  const chorW = 42;
  const chorH = 32;
  const harvW = 46;
  const harvH = 30;
  const bridgeH = 5;

  const totalMapW = mendW + bridgeW + hubW + (chorusArena ? bridgeW + chorW : 0);
  const panelW = totalMapW + 14;
  const panelH = hubH + (harvestArena ? bridgeH + harvH : 0) + 28;
  const ox = snap(Math.max(8, viewW - panelW - 12));
  const oy = snap((topAnchorY ?? hubArena.y) + 8);

  const mx0 = ox + 7;
  const my0 = oy + 7 + Math.round((hubH - mendH) / 2);
  const hx0 = mx0 + mendW + bridgeW;
  const hy0 = oy + 7;
  const cx0 = hx0 + hubW + bridgeW;
  const cy0 = oy + 7 + Math.round((hubH - chorH) / 2);
  const rx0 = hx0 + Math.round((hubW - harvW) / 2);
  const ry0 = hy0 + hubH + bridgeH;

  ctx.save();
  ctx.imageSmoothingEnabled = false;

  // Outer panel matching renderSectorMinimap style
  ctx.fillStyle = 'rgba(6, 10, 18, 0.86)';
  ctx.fillRect(ox, oy, panelW, panelH);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(ox, oy, panelW, panelH);

  // Corridor bridge linking Menders room (West) to Hub (East)
  const bridgeY = snap(my0 + Math.round(mendH / 2) - 3);
  ctx.fillStyle = 'rgba(45, 212, 191, 0.35)';
  ctx.fillRect(mx0 + mendW - 1, bridgeY, bridgeW + 2, 6);
  ctx.fillStyle = '#2dd4bf';
  ctx.fillRect(mx0 + mendW, bridgeY + 2, bridgeW, 2);

  // Corridor bridge linking Chorus-Bound room (East) to Hub (West)
  if (chorusArena) {
    const cBridgeY = snap(cy0 + Math.round(chorH / 2) - 3);
    ctx.fillStyle = 'rgba(168, 85, 247, 0.35)';
    ctx.fillRect(hx0 + hubW - 1, cBridgeY, bridgeW + 2, 6);
    ctx.fillStyle = '#a855f7';
    ctx.fillRect(hx0 + hubW, cBridgeY + 2, bridgeW, 2);
  }

  // Corridor bridge linking Harvest room (South) to Hub (North)
  if (harvestArena) {
    const hBridgeX = snap(rx0 + Math.round(harvW / 2) - 3);
    ctx.fillStyle = 'rgba(234, 115, 46, 0.35)';
    ctx.fillRect(hBridgeX, hy0 + hubH - 1, 6, bridgeH + 2);
    ctx.fillStyle = '#ea732e';
    ctx.fillRect(hBridgeX + 2, hy0 + hubH, 2, bridgeH);
  }

  // 1. Menders room box (left)
  const inMenders = activeRoomId === 'menders';
  ctx.fillStyle = inMenders ? 'rgba(45, 212, 191, 0.22)' : 'rgba(30, 41, 59, 0.55)';
  ctx.fillRect(mx0, my0, mendW, mendH);
  ctx.strokeStyle = inMenders ? '#2dd4bf' : 'rgba(100, 116, 139, 0.65)';
  ctx.lineWidth = 1;
  ctx.strokeRect(mx0 + 0.5, my0 + 0.5, mendW - 1, mendH - 1);

  // 2. Main Hub room box (center)
  const inHub = activeRoomId === 'hub';
  ctx.fillStyle = inHub ? 'rgba(51, 65, 85, 0.60)' : 'rgba(30, 41, 59, 0.45)';
  ctx.fillRect(hx0, hy0, hubW, hubH);
  ctx.strokeStyle = inHub ? '#38bdf8' : 'rgba(100, 116, 139, 0.65)';
  ctx.lineWidth = 1;
  ctx.strokeRect(hx0 + 0.5, hy0 + 0.5, hubW - 1, hubH - 1);

  // 3. Chorus-Bound room box (east)
  const inChorus = activeRoomId === 'chorus';
  if (chorusArena) {
    ctx.fillStyle = inChorus ? 'rgba(168, 85, 247, 0.24)' : 'rgba(30, 41, 59, 0.55)';
    ctx.fillRect(cx0, cy0, chorW, chorH);
    ctx.strokeStyle = inChorus ? '#a855f7' : 'rgba(100, 116, 139, 0.65)';
    ctx.lineWidth = 1;
    ctx.strokeRect(cx0 + 0.5, cy0 + 0.5, chorW - 1, chorH - 1);
  }

  // 4. Harvest room box (south)
  const inHarvest = activeRoomId === 'harvest';
  if (harvestArena) {
    ctx.fillStyle = inHarvest ? 'rgba(234, 115, 46, 0.24)' : 'rgba(30, 41, 59, 0.55)';
    ctx.fillRect(rx0, ry0, harvW, harvH);
    ctx.strokeStyle = inHarvest ? '#ea732e' : 'rgba(100, 116, 139, 0.65)';
    ctx.lineWidth = 1;
    ctx.strokeRect(rx0 + 0.5, ry0 + 0.5, harvW - 1, harvH - 1);
  }

  const drawPortalRing = (cx: number, cy: number, color: string, isActive: boolean) => {
    const ix = snap(cx);
    const iy = snap(cy);
    if (isActive) {
      ctx.fillStyle = OUTLINE_DARK;
      ctx.fillRect(ix - 5, iy - 2, 11, 5);
      ctx.fillRect(ix - 4, iy - 4, 9, 9);
      ctx.fillRect(ix - 2, iy - 5, 5, 11);
      ctx.fillStyle = IVORY;
      ctx.fillRect(ix - 2, iy - 4, 5, 1);
      ctx.fillRect(ix - 2, iy + 4, 5, 1);
      ctx.fillRect(ix - 4, iy - 2, 1, 5);
      ctx.fillRect(ix + 4, iy - 2, 1, 5);
      ctx.fillRect(ix - 3, iy - 3, 1, 1);
      ctx.fillRect(ix + 3, iy - 3, 1, 1);
      ctx.fillRect(ix - 3, iy + 3, 1, 1);
      ctx.fillRect(ix + 3, iy + 3, 1, 1);
      ctx.fillStyle = color;
      ctx.fillRect(ix - 1, iy - 3, 3, 1);
      ctx.fillRect(ix - 1, iy + 3, 3, 1);
      ctx.fillRect(ix - 3, iy - 1, 1, 3);
      ctx.fillRect(ix + 3, iy - 1, 1, 3);
      return;
    }
    ctx.fillStyle = OUTLINE_DARK;
    ctx.fillRect(ix - 4, iy - 2, 9, 5);
    ctx.fillRect(ix - 3, iy - 3, 7, 7);
    ctx.fillRect(ix - 2, iy - 4, 5, 9);
    ctx.fillStyle = color;
    ctx.fillRect(ix - 1, iy - 3, 3, 1);
    ctx.fillRect(ix - 1, iy + 3, 3, 1);
    ctx.fillRect(ix - 3, iy - 1, 1, 3);
    ctx.fillRect(ix + 3, iy - 1, 1, 3);
    ctx.fillRect(ix - 2, iy - 2, 1, 1);
    ctx.fillRect(ix + 2, iy - 2, 1, 1);
    ctx.fillRect(ix - 2, iy + 2, 1, 1);
    ctx.fillRect(ix + 2, iy + 2, 1, 1);
  };

  const drawRoomItems = (
    items: readonly HubInteractableInstance[],
    arena: ArenaRect,
    rx: number,
    ry: number,
    rw: number,
    rh: number,
    isCurrentRoom: boolean
  ) => {
    for (const item of items) {
      const nx = Math.max(0, Math.min(1, (item.cx - arena.x) / Math.max(1, arena.w)));
      const ny = Math.max(0, Math.min(1, (item.cy - arena.y) / Math.max(1, arena.h)));
      const isActive = isCurrentRoom && item.id === activeId;
      if (item.kind === 'tether_portal') {
        drawPortalRing(rx + nx * (rw - 6) + 3, ry + ny * (rh - 6) + 3, item.color, isActive);
        continue;
      }
      const size = isActive ? 6 : 3;
      const px = snap(rx + nx * (rw - size));
      const py = snap(ry + ny * (rh - size));
      ctx.fillStyle = OUTLINE_DARK;
      ctx.fillRect(px - 1, py - 1, size + 2, size + 2);
      ctx.fillStyle = item.color;
      ctx.fillRect(px, py, size, size);
    }
  };

  drawRoomItems(hubItems, hubArena, hx0, hy0, hubW, hubH, inHub);
  drawRoomItems(mendersItems, mendersArena, mx0, my0, mendW, mendH, inMenders);
  if (harvestArena && harvestItems) {
    drawRoomItems(harvestItems, harvestArena, rx0, ry0, harvW, harvH, inHarvest);
  }
  if (chorusArena && chorusItems) {
    drawRoomItems(chorusItems, chorusArena, cx0, cy0, chorW, chorH, inChorus);
  }

  // Subtle pulsing '!' markers on unvisited faction rooms during faction_tour
  if (onboardingStep === 'faction_tour') {
    const visited = visitedFactions ?? [];
    const blinkBright = Math.sin(worldTime * 5) > 0;
    const bobY = blinkBright ? -1 : 0;
    const drawBang = (cx: number, topY: number, accent: string) => {
      const bx = snap(cx - 2);
      const by = snap(topY + bobY);
      ctx.fillStyle = OUTLINE_DARK;
      ctx.fillRect(bx, by, 4, 9);
      ctx.fillStyle = blinkBright ? '#ffffff' : accent;
      ctx.fillRect(bx + 1, by + 1, 2, 4);
      ctx.fillRect(bx + 1, by + 6, 2, 2);
    };
    if (!visited.includes('menders')) {
      drawBang(mx0 + Math.round(mendW / 2), my0 - 5, '#5eead4');
    }
    if (harvestArena && !visited.includes('harvest')) {
      drawBang(rx0 + harvW - 4, ry0 + 2, '#F59E42');
    }
    if (chorusArena && !visited.includes('chorus')) {
      drawBang(cx0 + Math.round(chorW / 2), cy0 - 5, '#C084FC');
    }
  }

  // Player dot inside whichever room is active
  const pArena = inMenders
    ? mendersArena
    : inHarvest && harvestArena
      ? harvestArena
      : inChorus && chorusArena
        ? chorusArena
        : hubArena;
  const pRx = inMenders ? mx0 : inHarvest && harvestArena ? rx0 : inChorus && chorusArena ? cx0 : hx0;
  const pRy = inMenders ? my0 : inHarvest && harvestArena ? ry0 : inChorus && chorusArena ? cy0 : hy0;
  const pRw = inMenders ? mendW : inHarvest && harvestArena ? harvW : inChorus && chorusArena ? chorW : hubW;
  const pRh = inMenders ? mendH : inHarvest && harvestArena ? harvH : inChorus && chorusArena ? chorH : hubH;
  const pnx = Math.max(0, Math.min(1, (playerX - pArena.x) / Math.max(1, pArena.w)));
  const pny = Math.max(0, Math.min(1, (playerY - pArena.y) / Math.max(1, pArena.h)));
  const pmx = snap(pRx + pnx * (pRw - 4));
  const pmy = snap(pRy + pny * (pRh - 4));
  ctx.fillStyle = OUTLINE_DARK;
  ctx.fillRect(pmx - 1, pmy - 1, 6, 6);
  ctx.fillStyle = IVORY;
  ctx.fillRect(pmx, pmy, 4, 4);

  // Footer label
  ctx.font = 'bold 11px monospace';
  ctx.fillStyle = inMenders
    ? '#5eead4'
    : inHarvest
      ? '#F59E42'
      : inChorus
        ? '#C084FC'
        : '#cbd5e1';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    inMenders ? 'MENDERS BAY' : inHarvest ? 'HARVEST BAY' : inChorus ? 'CHORUS BAY' : 'HUB',
    ox + Math.round(panelW / 2),
    oy + panelH - 11
  );

  ctx.restore();
}
