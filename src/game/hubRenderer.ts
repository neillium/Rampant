import type { ArenaRect } from './engineTypesFallback';
import type { HubInteractableInstance, HubRoomId } from './hubObjects';
import {
  isDoorRectDebugOverlayEnabled,
  renderDoorRectDebugOverlay,
  renderPixelHubDoor,
} from './doorSprites';
import { drawMendersBench, drawMendersCradle } from './mendersRoom';
import { getCorruptedTerminalSprite } from './setPieceSprites';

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
export function drawTetherPortal(
  ctx: CanvasRenderingContext2D,
  item: HubInteractableInstance,
  isActive: boolean,
  time: number,
  chargeFrame: number | null = null
): void {
  const ox = snap(item.rect.x / P) * P;
  const oy = snap(item.rect.y / P) * P;

  const pulse4 = Math.floor(time * 4) % 4;
  const spark2 = Math.floor(time * 6) % 2;
  const crystal2 = Math.floor(time * 2.5) % 2;
  const spire2 = Math.floor(time * 3) % 2;
  const isCharging = chargeFrame !== null;

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.shadowBlur = 0;

  // ---- 1. PORTAL RING BACKDROP VOID (strictly inside ring opening, no outer dark halo) ----
  const ringCx = 31;
  const ringCy = 10;
  const rx = 18;
  const ry = 12;
  for (let dy = -ry; dy <= ry; dy++) {
    if (ringCy + dy > 22) continue;
    for (let dx = -rx; dx <= rx; dx++) {
      const norm = (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry);
      if (norm <= 0.94) {
        const isDither = ((dx + dy) & 1) === 0 && norm > 0.62;
        pr(
          ctx,
          ox,
          oy,
          ringCx + dx,
          ringCy + dy,
          1,
          1,
          isDither ? PANEL_BG : PORTAL_PAL.void
        );
      }
    }
  }

  // ---- 2. HEAVY FLOOR DAIS (matches 62x40 art-px collider, ay = 24..39) ----
  // Outer steel step & bevel (lightened 1 step, crisp rim/shade)
  opr(ctx, ox, oy, -1, 31, 64, 9, PORTAL_PAL.gun);
  pr(ctx, ox, oy, -1, 31, 64, 1, PORTAL_PAL.gunLight);
  pr(ctx, ox, oy, -1, 31, 1, 9, PORTAL_PAL.gunLight);
  pr(ctx, ox, oy, 62, 31, 1, 9, PORTAL_PAL.gunDark);
  opr(ctx, ox, oy, 1, 25, 60, 12, PAD_PLATE);
  pr(ctx, ox, oy, 2, 26, 58, 2, METAL_MID);
  pr(ctx, ox, oy, 2, 28, 58, 7, PORTAL_PAL.gun);
  // 1px bright top+left rim & dark bottom+right shade on dais deck
  pr(ctx, ox, oy, 1, 25, 60, 1, PORTAL_PAL.gunBright);
  pr(ctx, ox, oy, 1, 25, 1, 12, PORTAL_PAL.gunTrim);
  pr(ctx, ox, oy, 1, 36, 60, 1, PANEL_BG);
  pr(ctx, ox, oy, 60, 25, 1, 12, PANEL_BG);

  // Welded mismatched repair patch plates on the dais deck
  opr(ctx, ox, oy, 11, 27, 13, 6, PORTAL_PAL.gunLight);
  pr(ctx, ox, oy, 11, 27, 13, 1, PORTAL_PAL.gunTrim);
  pr(ctx, ox, oy, 11, 27, 1, 6, PORTAL_PAL.gunTrim);
  pr(ctx, ox, oy, 11, 32, 13, 1, PORTAL_PAL.gunDark);
  pr(ctx, ox, oy, 12, 28, 1, 1, PORTAL_PAL.brassLight);
  pr(ctx, ox, oy, 22, 31, 1, 1, PORTAL_PAL.copperHi);
  opr(ctx, ox, oy, 38, 27, 11, 6, PORTAL_PAL.gunLight);
  pr(ctx, ox, oy, 38, 27, 11, 1, PORTAL_PAL.gunBright);
  pr(ctx, ox, oy, 38, 27, 1, 6, PORTAL_PAL.gunTrim);
  pr(ctx, ox, oy, 38, 32, 11, 1, PORTAL_PAL.gunDark);
  pr(ctx, ox, oy, 47, 31, 1, 1, PORTAL_PAL.brass);

  // Diagonal yellow/black hazard stripes on front apron lips (flanking center PWR notch)
  for (let hx = 1; hx < 61; hx++) {
    if (hx >= 25 && hx <= 36) continue;
    const stripe = ((hx + 2) >> 1) & 1;
    pr(ctx, ox, oy, hx, 36, 1, 2, stripe === 0 ? PORTAL_PAL.yellow : OUTLINE_DARK);
    pr(ctx, ox, oy, hx, 38, 1, 1, stripe === 0 ? PORTAL_PAL.ochreDark : PORTAL_PAL.gunDark);
  }

  // Central front PWR cable socket notch (aligns directly with floor PWR port below)
  opr(ctx, ox, oy, 26, 33, 10, 7, PORTAL_PAL.void);
  pr(ctx, ox, oy, 27, 34, 8, 2, PORTAL_PAL.gunLight);
  pr(ctx, ox, oy, 27, 34, 8, 1, PORTAL_PAL.gunTrim);
  pr(ctx, ox, oy, 28, 36, 3, 3, PORTAL_PAL.bronzeMain);
  pr(ctx, ox, oy, 31, 36, 3, 3, PORTAL_PAL.copperMain);

  // Hydraulic clamps locking dais corners
  const drawFrontClamp = (cx: number) => {
    opr(ctx, ox, oy, cx, 31, 6, 8, PORTAL_PAL.gunLight);
    pr(ctx, ox, oy, cx, 31, 6, 1, PORTAL_PAL.gunBright);
    pr(ctx, ox, oy, cx, 31, 1, 8, PORTAL_PAL.gunTrim);
    pr(ctx, ox, oy, cx + 5, 31, 1, 8, PORTAL_PAL.gunDark);
    pr(ctx, ox, oy, cx + 1, 32, 4, 2, PORTAL_PAL.gunTrim);
    pr(ctx, ox, oy, cx + 2, 34, 2, 3, PORTAL_PAL.gunBright);
    pr(ctx, ox, oy, cx + 1, 37, 4, 1, PORTAL_PAL.brassLight);
  };
  drawFrontClamp(2);
  drawFrontClamp(54);

  // ---- 3. LEFT WING: HARVEST HEAVY ENGINEERING & REPAIRS ----
  // Diagonal lean-to iron scaffolding strut propping the outer left shoulder
  for (let s = 0; s < 10; s++) {
    const sx = -4 + Math.floor(s * 0.5);
    const sy = 16 + s * 2;
    opr(ctx, ox, oy, sx, sy, 2, 2, PORTAL_PAL.gunTrim);
    pr(ctx, ox, oy, sx, sy, 1, 1, PORTAL_PAL.gunBright);
  }
  pr(ctx, ox, oy, -4, 34, 4, 2, PORTAL_PAL.gun);

  // Bulky Harvest left pylon body (brighter gunmetal + 1px top/left rim)
  opr(ctx, ox, oy, 0, -9, 14, 39, PORTAL_PAL.gun);
  pr(ctx, ox, oy, 1, -8, 12, 37, PORTAL_PAL.gunLight);
  pr(ctx, ox, oy, 2, -7, 3, 35, PORTAL_PAL.gunTrim);
  pr(ctx, ox, oy, 0, -9, 14, 1, PORTAL_PAL.gunBright);
  pr(ctx, ox, oy, 0, -9, 1, 39, PORTAL_PAL.gunBright);
  pr(ctx, ox, oy, 13, -9, 1, 39, PORTAL_PAL.gunDark);
  pr(ctx, ox, oy, 0, 29, 14, 1, PORTAL_PAL.gunDark);

  // Harvest welded orange armor plate + rust shadow + crisp rim
  opr(ctx, ox, oy, 1, 1, 11, 13, PORTAL_PAL.harvestOrange);
  pr(ctx, ox, oy, 1, 11, 11, 3, PORTAL_PAL.rustDark);
  pr(ctx, ox, oy, 1, 1, 11, 1, PORTAL_PAL.yellow);
  pr(ctx, ox, oy, 1, 1, 1, 12, PORTAL_PAL.yellow);
  pr(ctx, ox, oy, 2, 2, 4, 1, PORTAL_PAL.brassLight);
  // Mismatched rivets
  pr(ctx, ox, oy, 2, 4, 1, 1, PORTAL_PAL.brassLight);
  pr(ctx, ox, oy, 10, 3, 1, 1, PORTAL_PAL.gunBright);
  pr(ctx, ox, oy, 3, 12, 1, 1, PORTAL_PAL.brass);

  // Hazard stripe plate on lower Harvest pylon
  opr(ctx, ox, oy, 2, 16, 10, 6, PORTAL_PAL.gun);
  pr(ctx, ox, oy, 2, 16, 10, 1, PORTAL_PAL.gunTrim);
  for (let hx = 3; hx < 11; hx++) {
    const stripe = (hx >> 1) & 1;
    pr(ctx, ox, oy, hx, 17, 1, 4, stripe === 0 ? PORTAL_PAL.yellow : OUTLINE_DARK);
  }

  // Heavy hydraulic clamp arm gripping the left ring frame
  opr(ctx, ox, oy, 10, 6, 7, 7, PORTAL_PAL.gunLight);
  pr(ctx, ox, oy, 10, 6, 7, 1, PORTAL_PAL.gunBright);
  pr(ctx, ox, oy, 10, 6, 1, 7, PORTAL_PAL.gunBright);
  pr(ctx, ox, oy, 10, 12, 7, 1, PORTAL_PAL.gunDark);
  pr(ctx, ox, oy, 11, 7, 3, 5, PORTAL_PAL.gunTrim);
  pr(ctx, ox, oy, 14, 8, 3, 3, PORTAL_PAL.gunBright);
  pr(ctx, ox, oy, 13, 6, 1, 7, PORTAL_PAL.brassLight);

  // Ratchet strap + lashed copper/bronze cable bundle on outer left flank
  opr(ctx, ox, oy, -3, 6, 5, 11, PORTAL_PAL.bronzeMain);
  pr(ctx, ox, oy, -2, 7, 2, 9, PORTAL_PAL.copperHi);
  pr(ctx, ox, oy, 0, 7, 1, 9, PORTAL_PAL.bronzeMain);
  pr(ctx, ox, oy, -3, 9, 6, 2, PORTAL_PAL.yellow); // ratchet strap
  pr(ctx, ox, oy, -1, 9, 2, 2, PORTAL_PAL.gunBright); // buckle

  // Tall Left Coil Tower (Harvest heavy copper/steel stack)
  opr(ctx, ox, oy, 2, -20, 7, 12, PORTAL_PAL.gunLight);
  pr(ctx, ox, oy, 2, -20, 7, 1, PORTAL_PAL.gunBright);
  pr(ctx, ox, oy, 2, -20, 1, 12, PORTAL_PAL.gunBright);
  pr(ctx, ox, oy, 8, -20, 1, 12, PORTAL_PAL.gunDark);
  pr(ctx, ox, oy, 3, -19, 5, 2, PORTAL_PAL.copperHi);
  pr(ctx, ox, oy, 3, -16, 5, 2, PORTAL_PAL.brassLight);
  pr(ctx, ox, oy, 3, -13, 5, 2, PORTAL_PAL.copperHi);
  pr(ctx, ox, oy, 4, -22, 3, 2, isCharging && chargeFrame === 0 ? IVORY : item.color);

  // ---- 4. RIGHT WING: MENDERS CRADLES + CHORUS-BOUND COILS & DATA-SPIRE ----
  // Sleeker Menders/steel pylon body patched with brass/rim light
  opr(ctx, ox, oy, 48, -9, 13, 39, METAL_MID);
  pr(ctx, ox, oy, 49, -8, 11, 37, PORTAL_PAL.gunLight);
  pr(ctx, ox, oy, 48, -9, 13, 1, PORTAL_PAL.gunBright);
  pr(ctx, ox, oy, 48, -9, 1, 39, PORTAL_PAL.gunTrim);
  pr(ctx, ox, oy, 59, -8, 2, 37, METAL_DARK);
  pr(ctx, ox, oy, 48, 29, 13, 1, METAL_DARK);
  // Patched repair plate + brass strap
  opr(ctx, ox, oy, 49, 19, 10, 7, PORTAL_PAL.gun);
  pr(ctx, ox, oy, 49, 19, 10, 1, PORTAL_PAL.gunTrim);
  pr(ctx, ox, oy, 50, 20, 2, 1, PORTAL_PAL.brassLight);
  pr(ctx, ox, oy, 56, 24, 2, 1, PORTAL_PAL.copperHi);

  // Menders delicate brass cradles holding faceted teal crystals (brighter brass + ivory corner)
  const drawBrassCrystalCradle = (cx: number, cy: number, phaseShift: number) => {
    opr(ctx, ox, oy, cx, cy, 8, 9, PORTAL_PAL.brass);
    pr(ctx, ox, oy, cx, cy, 8, 1, PORTAL_PAL.brassLight);
    pr(ctx, ox, oy, cx, cy, 1, 9, PORTAL_PAL.brassLight);
    pr(ctx, ox, oy, cx + 7, cy, 1, 9, PORTAL_PAL.brassDark);
    pr(ctx, ox, oy, cx, cy + 8, 8, 1, PORTAL_PAL.brassDark);
    pr(ctx, ox, oy, cx + 1, cy + 1, 6, 2, PORTAL_PAL.brassLight);
    pr(ctx, ox, oy, cx + 1, cy + 6, 6, 2, PORTAL_PAL.brassLight);
    const lit = (crystal2 + phaseShift) % 2 === 0 || isCharging;
    pr(ctx, ox, oy, cx + 2, cy + 1, 4, 6, PORTAL_PAL.menderDim);
    pr(ctx, ox, oy, cx + 3, cy + 2, 2, 4, lit ? PORTAL_PAL.menderIce : PORTAL_PAL.mender);
    pr(ctx, ox, oy, cx + 3, cy + 2, 1, 2, IVORY);
  };
  drawBrassCrystalCradle(51, 8, 0);
  drawBrassCrystalCradle(51, 20, 1);

  // Chorus-Bound induction coils mounted on upper-right shoulder (brighter violet-silver + rim)
  opr(ctx, ox, oy, 49, -8, 10, 13, PORTAL_PAL.chorusMid);
  pr(ctx, ox, oy, 49, -8, 10, 1, PORTAL_PAL.chorusSilver);
  pr(ctx, ox, oy, 49, -8, 1, 13, PORTAL_PAL.chorusLilac);
  pr(ctx, ox, oy, 58, -8, 1, 13, PORTAL_PAL.chorusDeep);
  pr(ctx, ox, oy, 49, 4, 10, 1, PORTAL_PAL.chorusDeep);
  pr(ctx, ox, oy, 50, -7, 8, 3, PORTAL_PAL.chorusDark);
  pr(ctx, ox, oy, 50, -5, 8, 1, PORTAL_PAL.chorusLilac);
  pr(ctx, ox, oy, 50, -2, 8, 2, PORTAL_PAL.chorusViolet);
  pr(ctx, ox, oy, 50, 1, 8, 2, PORTAL_PAL.chorusMagenta);
  // Inner clamp holding right side of ring
  opr(ctx, ox, oy, 46, 7, 5, 6, PORTAL_PAL.brass);
  pr(ctx, ox, oy, 46, 7, 5, 1, PORTAL_PAL.brassLight);
  pr(ctx, ox, oy, 46, 7, 1, 6, PORTAL_PAL.brassLight);
  pr(ctx, ox, oy, 46, 12, 5, 1, PORTAL_PAL.brassDark);
  pr(ctx, ox, oy, 47, 9, 2, 2, item.color);

  // Lashed violet/silver Chorus data-spire + outer scaffolding brace
  opr(ctx, ox, oy, 60, -16, 4, 21, PORTAL_PAL.chorusMid);
  pr(ctx, ox, oy, 60, -16, 1, 21, PORTAL_PAL.chorusSilver);
  pr(ctx, ox, oy, 63, -16, 1, 21, PORTAL_PAL.chorusDeep);
  pr(ctx, ox, oy, 61, -18, 2, 2, PORTAL_PAL.chorusLilac);
  pr(ctx, ox, oy, 61, -14, 2, 17, PORTAL_PAL.chorusDark);
  pr(ctx, ox, oy, 61, -15, 2, 3, spire2 === 0 || isCharging ? PORTAL_PAL.chorusMagenta : PORTAL_PAL.chorusSilver);
  pr(ctx, ox, oy, 61, -8, 2, 2, spire2 === 1 ? PORTAL_PAL.chorusLilac : PORTAL_PAL.chorusIndigo);
  // Horizontal steel lashing straps holding spire onto right wing
  pr(ctx, ox, oy, 58, -10, 7, 2, PORTAL_PAL.gunBright);
  pr(ctx, ox, oy, 58, 0, 7, 2, PORTAL_PAL.copperHi);
  // Outer scaffolding diagonal brace
  for (let s = 0; s < 8; s++) {
    const bx = 64 - Math.floor(s * 0.5);
    const by = 18 + s * 2;
    opr(ctx, ox, oy, bx, by, 2, 2, PORTAL_PAL.gunTrim);
    pr(ctx, ox, oy, bx, by, 1, 1, PORTAL_PAL.gunBright);
  }

  // Tall Right Coil Tower (Chorus-Bound indigo/silver stack)
  opr(ctx, ox, oy, 52, -20, 7, 12, PORTAL_PAL.chorusMid);
  pr(ctx, ox, oy, 52, -20, 7, 1, PORTAL_PAL.chorusSilver);
  pr(ctx, ox, oy, 52, -20, 1, 12, PORTAL_PAL.chorusSilver);
  pr(ctx, ox, oy, 58, -20, 1, 12, PORTAL_PAL.chorusDeep);
  pr(ctx, ox, oy, 53, -19, 5, 2, PORTAL_PAL.chorusLilac);
  pr(ctx, ox, oy, 53, -16, 5, 2, PORTAL_PAL.chorusSilver);
  pr(ctx, ox, oy, 53, -13, 5, 2, PORTAL_PAL.chorusViolet);
  pr(ctx, ox, oy, 54, -22, 3, 2, isCharging && chargeFrame === 0 ? IVORY : PORTAL_PAL.menderIce);

  // ---- 5. TOP COBBLED OVERHANG GANTRY & LASHED CABLES ----
  // Left heavier welded beam + right scaffolding truss (lightened + crisp top/left rim)
  opr(ctx, ox, oy, 9, -15, 25, 8, PORTAL_PAL.gun);
  pr(ctx, ox, oy, 10, -14, 23, 2, PORTAL_PAL.gunLight);
  pr(ctx, ox, oy, 9, -15, 25, 1, PORTAL_PAL.gunBright);
  pr(ctx, ox, oy, 9, -15, 1, 8, PORTAL_PAL.gunTrim);
  pr(ctx, ox, oy, 9, -8, 25, 1, PORTAL_PAL.gunDark);
  opr(ctx, ox, oy, 33, -14, 19, 6, METAL_MID);
  pr(ctx, ox, oy, 34, -13, 17, 2, PORTAL_PAL.gunTrim);
  pr(ctx, ox, oy, 33, -14, 19, 1, PORTAL_PAL.chorusSilver);
  pr(ctx, ox, oy, 33, -9, 19, 1, METAL_DARK);
  // Truss cutouts on right beam
  pr(ctx, ox, oy, 36, -12, 3, 3, PORTAL_PAL.void);
  pr(ctx, ox, oy, 42, -12, 3, 3, PORTAL_PAL.void);
  pr(ctx, ox, oy, 47, -12, 3, 3, PORTAL_PAL.void);
  // Mismatched copper/brass splice plate joining center seam
  opr(ctx, ox, oy, 26, -16, 10, 9, PORTAL_PAL.gunLight);
  pr(ctx, ox, oy, 26, -16, 10, 1, PORTAL_PAL.brassLight);
  pr(ctx, ox, oy, 26, -16, 1, 9, PORTAL_PAL.brassLight);
  pr(ctx, ox, oy, 26, -8, 10, 1, PORTAL_PAL.brassDark);
  pr(ctx, ox, oy, 27, -15, 8, 2, PORTAL_PAL.copperHi);
  pr(ctx, ox, oy, 28, -11, 6, 2, item.color);
  pr(ctx, ox, oy, 27, -9, 1, 1, PORTAL_PAL.brassLight);
  pr(ctx, ox, oy, 34, -9, 1, 1, PORTAL_PAL.brassLight);
  // Lashed cable bundles running under the gantry
  pr(ctx, ox, oy, 11, -9, 14, 2, PORTAL_PAL.bronzeMain);
  pr(ctx, ox, oy, 13, -7, 11, 1, PORTAL_PAL.copperMain);
  pr(ctx, ox, oy, 36, -8, 13, 2, PORTAL_PAL.chorusIndigo);
  pr(ctx, ox, oy, 15, -10, 2, 4, PORTAL_PAL.yellow); // strap tie
  pr(ctx, ox, oy, 41, -9, 2, 3, PORTAL_PAL.brassLight); // brass tie

  // ---- 6. 2-FRAME STEPPED ARC SPARKS BETWEEN COIL TOWERS ----
  const arcColor = isCharging
    ? chargeFrame === 1
      ? IVORY
      : PORTAL_PAL.menderIce
    : spark2 === 0
    ? item.color
    : PORTAL_PAL.menderIce;
  const arcYBase = spark2 === 0 ? -21 : -19;
  const arcPts: Array<[number, number, number]> =
    spark2 === 0
      ? [
          [7, -21, 5],
          [12, -22, 6],
          [18, -20, 6],
          [24, -22, 7],
          [31, -20, 6],
          [37, -21, 6],
          [43, -22, 5],
          [48, -21, 5],
        ]
      : [
          [7, -20, 4],
          [11, -19, 6],
          [17, -21, 5],
          [22, -19, 7],
          [29, -21, 6],
          [35, -19, 7],
          [42, -20, 6],
          [48, -19, 5],
        ];
  for (let i = 0; i < arcPts.length; i++) {
    const [sx, sy, sw] = arcPts[i];
    pr(ctx, ox, oy, sx, sy, sw, 1, arcColor);
    if (i % 2 === spark2) {
      pr(ctx, ox, oy, sx + 2, sy - 1, 1, 1, IVORY);
    }
  }
  // Electrode corona pips
  pr(ctx, ox, oy, 4, arcYBase, 2, 2, IVORY);
  pr(ctx, ox, oy, 55, arcYBase, 2, 2, IVORY);

  // ---- 7. STEPPED PORTAL RING WITH >=16 DISCRETE PIXEL NODES (20 NODES) ----
  const ringSteps = 44;
  for (let i = 0; i < ringSteps; i++) {
    const ang = (i / ringSteps) * Math.PI * 2;
    const rxPos = Math.round(ringCx + Math.cos(ang) * rx);
    const ryPos = Math.round(ringCy + Math.sin(ang) * ry);
    pr(ctx, ox, oy, rxPos - 1, ryPos - 1, 3, 3, OUTLINE_DARK);
  }
  for (let i = 0; i < ringSteps; i++) {
    const ang = (i / ringSteps) * Math.PI * 2;
    const rxPos = Math.round(ringCx + Math.cos(ang) * rx);
    const ryPos = Math.round(ringCy + Math.sin(ang) * ry);
    pr(ctx, ox, oy, rxPos - 1, ryPos - 1, 2, 2, PORTAL_PAL.menderDim);
    pr(ctx, ox, oy, rxPos, ryPos, 1, 1, item.color);
  }

  // 20 discrete glowing emitter nodes around the ring perimeter
  const nodeCount = 20;
  for (let i = 0; i < nodeCount; i++) {
    const ang = (i / nodeCount) * Math.PI * 2;
    const nx = Math.round(ringCx + Math.cos(ang) * rx);
    const ny = Math.round(ringCy + Math.sin(ang) * ry);
    let nodeCol: string = item.color;
    if (isCharging) {
      if (chargeFrame === 0) nodeCol = IVORY;
      else if (chargeFrame === 1) {
        nodeCol = i % 3 === 0 ? PORTAL_PAL.chorusMagenta : i % 3 === 1 ? PORTAL_PAL.yellow : PORTAL_PAL.menderIce;
      } else {
        nodeCol = PORTAL_PAL.menderIce;
      }
    } else {
      const chase = (i + pulse4) % 4 === 0;
      nodeCol = chase ? IVORY : i % 2 === 0 ? PORTAL_PAL.menderIce : item.color;
    }
    pr(ctx, ox, oy, nx - 1, ny - 1, 2, 2, OUTLINE_DARK);
    pr(ctx, ox, oy, nx, ny, 2, 2, nodeCol);
  }

  // ---- 8. BIGGER CORE WITH 4-FRAME STEPPED PULSE + 3-FRAME ENTRY CHARGE-UP ----
  if (isCharging && chargeFrame === 0) {
    // Frame 0: sharp capacitor snap + horizontal static flicker lines
    pr(ctx, ox, oy, ringCx - 10, ringCy - 3, 20, 1, PORTAL_PAL.menderIce);
    pr(ctx, ox, oy, ringCx - 8, ringCy + 3, 16, 1, item.color);
    pr(ctx, ox, oy, ringCx - 2, ringCy - 4, 5, 8, IVORY);
    pr(ctx, ox, oy, ringCx - 5, ringCy - 1, 11, 2, IVORY);
  } else if (isCharging && chargeFrame === 1) {
    // Frame 1: wide energized flare across core
    pr(ctx, ox, oy, ringCx - 9, ringCy - 4, 18, 8, PORTAL_PAL.menderDim);
    pr(ctx, ox, oy, ringCx - 7, ringCy - 3, 14, 6, item.color);
    pr(ctx, ox, oy, ringCx - 4, ringCy - 2, 8, 4, PORTAL_PAL.menderIce);
    pr(ctx, ox, oy, ringCx - 2, ringCy - 1, 4, 2, IVORY);
  } else if (isCharging && chargeFrame === 2) {
    // Frame 2: bright locked-in flash
    pr(ctx, ox, oy, ringCx - 6, ringCy - 4, 12, 8, item.color);
    pr(ctx, ox, oy, ringCx - 4, ringCy - 3, 8, 6, PORTAL_PAL.menderIce);
    pr(ctx, ox, oy, ringCx - 2, ringCy - 2, 4, 4, IVORY);
  } else {
    // Steady 4-frame stepped pulse (brightest anchor in the room)
    const radii: ReadonlyArray<[number, number]> = [
      [5, 3],
      [7, 4],
      [9, 5],
      [6, 4],
    ];
    const [crx, cry] = radii[pulse4];
    pr(ctx, ox, oy, ringCx - crx, ringCy - cry + 1, crx * 2, cry * 2 - 2, PORTAL_PAL.menderDim);
    pr(ctx, ox, oy, ringCx - crx + 2, ringCy - cry, crx * 2 - 4, cry * 2, PORTAL_PAL.menderDim);
    pr(ctx, ox, oy, ringCx - crx + 2, ringCy - cry + 1, crx * 2 - 4, cry * 2 - 2, item.color);
    pr(ctx, ox, oy, ringCx - 3, ringCy - 2, 6, 4, PORTAL_PAL.menderIce);
    pr(ctx, ox, oy, ringCx - 2, ringCy - 1, 4, 2, isActive || pulse4 === 2 ? IVORY : PORTAL_PAL.menderIce);
    pr(ctx, ox, oy, ringCx - 1, ringCy - 2, 2, 4, IVORY);
  }

  if (isActive) {
    drawActiveOutline(ctx, ox - 10, oy - 44, 144, 128, item.color, PORTAL_PAL.menderIce);
  }
  ctx.restore();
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
  ctx.font = 'bold 11px "Silkscreen", "DotGothic16", monospace';
  const isMendersExit = item.id === 'door_menders_exit';
  const tw = Math.ceil(ctx.measureText(item.label).width);
  const padX = 8;
  const arrowZoneW = isMendersExit ? 12 : 0;
  const bh = 20;
  const bw = Math.ceil((tw + padX * 2 + arrowZoneW) / P) * P;
  let lx = cx - Math.round(bw / 2);
  let ly = y - bh - 10;

  if (isMendersExit) {
    // Wall plate just above the door frame, swung outward past the East wall (edges only slightly onto floor)
    lx = snap(x - 4);
    ly = snap(y - bh - 12);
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
  const outlinePx = isMendersExit ? 1 : P;
  ctx.fillStyle = OUTLINE_DARK;
  ctx.fillRect(lx - outlinePx, ly - outlinePx, bw + outlinePx * 2, bh + outlinePx * 2);
  ctx.fillStyle = isMendersExit
    ? isActive
      ? PORTAL_PAL.brassLight
      : PORTAL_PAL.brassDark
    : isActive
    ? pal.rim
    : pal.shade;
  ctx.fillRect(lx, ly, bw, bh);
  ctx.fillStyle = isMendersExit
    ? isActive
      ? PORTAL_PAL.brassLight
      : PORTAL_PAL.brass
    : isActive
    ? pal.rim
    : item.color;
  ctx.fillRect(lx, ly, bw, isMendersExit ? 1 : P);
  ctx.fillStyle = PANEL_BG;
  const innerInset = isMendersExit ? 1 : P;
  ctx.fillRect(lx + innerInset, ly + innerInset, bw - innerInset * 2, bh - innerInset * 2);
  // Corner plate rivets
  ctx.fillStyle = isMendersExit ? PORTAL_PAL.brass : pal.rim;
  ctx.fillRect(lx + P, ly + P, P, P);
  ctx.fillRect(lx + bw - P * 2, ly + P, P, P);
  ctx.fillRect(lx + P, ly + bh - P * 2, P, P);
  ctx.fillRect(lx + bw - P * 2, ly + bh - P * 2, P, P);

  ctx.fillStyle = IVORY;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    item.label,
    isMendersExit
      ? lx + arrowZoneW + Math.round((bw - arrowZoneW) / 2) - 2
      : lx + Math.round(bw / 2),
    ly + Math.round(bh / 2) + 1
  );

  if (isMendersExit) {
    // Small pixel brass arrow on the doorway-aligned left side pointing down into the door frame
    const ax = snap(lx + 6);
    const ay = snap(ly + 6);
    ctx.fillStyle = PORTAL_PAL.brass;
    ctx.fillRect(ax + 2, ay, 2, 5); // vertical shaft
    ctx.fillRect(ax, ay + 4, 6, 2); // chevron shoulders
    ctx.fillStyle = PORTAL_PAL.brassLight;
    ctx.fillRect(ax + 2, ay + 6, 2, 2); // pointed tip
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
    }
  }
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
  const keyText = gamepadConnected ? 'A' : 'E';
  const verb = item.promptVerb ?? 'OPEN';
  const promptText = `[${keyText}] ${verb}`;
  const dir = item.doorDir;

  ctx.font = 'bold 12px monospace';
  const promptW = Math.ceil(ctx.measureText(promptText).width) + 16;
  const nameW = !item.alwaysShowLabel
    ? Math.ceil(ctx.measureText(item.label).width) + 16
    : 0;

  let anchorX = item.cx;
  let anchorY =
    item.kind === 'tether_portal'
      ? item.rect.y - 48
      : item.kind === 'menders_cradle'
      ? item.rect.y - 24
      : item.kind === 'menders_bench'
      ? item.rect.y - 16
      : item.rect.y - 12;

  if (dir === 'west') {
    anchorX = item.rect.x + item.rect.w + 56;
    anchorY = item.cy - 22;
  } else if (dir === 'east') {
    anchorX = item.rect.x - 62;
    anchorY = item.cy - 22;
  } else if (dir === 'south') {
    anchorX = item.cx;
    anchorY = item.rect.y - 38;
  }

  // Prompt badge (pixel-snapped 1px #0B1020 outline + solid 1px color border + crisp bright text)
  const px = snap(anchorX - Math.round(promptW / 2));
  const rawPy = snap(anchorY - 21);
  const py = item.kind === 'tether_portal' ? Math.max(26, rawPy) : Math.max(24, rawPy);
  ctx.fillStyle = OUTLINE_DARK;
  ctx.fillRect(px - 1, py - 1, promptW + 2, 23);
  ctx.fillStyle = item.color;
  ctx.fillRect(px, py, promptW, 21);
  ctx.fillStyle = PANEL_BG;
  ctx.fillRect(px + 1, py + 1, promptW - 2, 19);
  ctx.fillStyle = IVORY;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(promptText, px + Math.round(promptW / 2), py + 11);

  // Object name label shown only when player is in range (non-doors)
  if (!item.alwaysShowLabel) {
    const nx = snap(anchorX - Math.round(nameW / 2));
    const ny = item.kind === 'tether_portal' ? Math.max(2, py - 24) : Math.max(2, py - 24);
    ctx.fillStyle = OUTLINE_DARK;
    ctx.fillRect(nx - 1, ny - 1, nameW + 2, 22);
    ctx.fillStyle = PORTAL_PAL.gunTrim;
    ctx.fillRect(nx, ny, nameW, 20);
    ctx.fillStyle = PANEL_BG;
    ctx.fillRect(nx + 1, ny + 1, nameW - 2, 18);
    ctx.fillStyle = IVORY;
    ctx.fillText(item.label, nx + Math.round(nameW / 2), ny + 10.5);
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
 * Shows both the Blind Spot Hub and the connected Menders Room on the West side,
 * highlighting the active room, player position, interactables, and doors.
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
  topAnchorY?: number
): void {
  const hubW = 84;
  const hubH = 58;
  const bridgeW = 6;
  const mendW = 46;
  const mendH = 34;

  const totalMapW = mendW + bridgeW + hubW;
  const panelW = totalMapW + 14;
  const panelH = hubH + 28;
  const ox = snap(Math.max(8, viewW - panelW - 12));
  const oy = snap((topAnchorY ?? hubArena.y) + 8);

  const mx0 = ox + 7;
  const my0 = oy + 7 + Math.round((hubH - mendH) / 2);
  const hx0 = mx0 + mendW + bridgeW;
  const hy0 = oy + 7;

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

  // 1. Menders room box (left)
  const inMenders = activeRoomId === 'menders';
  ctx.fillStyle = inMenders ? 'rgba(45, 212, 191, 0.22)' : 'rgba(30, 41, 59, 0.55)';
  ctx.fillRect(mx0, my0, mendW, mendH);
  ctx.strokeStyle = inMenders ? '#2dd4bf' : 'rgba(100, 116, 139, 0.65)';
  ctx.lineWidth = 1;
  ctx.strokeRect(mx0 + 0.5, my0 + 0.5, mendW - 1, mendH - 1);

  // 2. Main Hub room box (right)
  const inHub = activeRoomId === 'hub';
  ctx.fillStyle = inHub ? 'rgba(51, 65, 85, 0.60)' : 'rgba(30, 41, 59, 0.45)';
  ctx.fillRect(hx0, hy0, hubW, hubH);
  ctx.strokeStyle = inHub ? '#38bdf8' : 'rgba(100, 116, 139, 0.65)';
  ctx.lineWidth = 1;
  ctx.strokeRect(hx0 + 0.5, hy0 + 0.5, hubW - 1, hubH - 1);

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
      const size = isCurrentRoom && item.id === activeId ? 6 : 3;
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

  // Player dot inside whichever room is active
  const pArena = inMenders ? mendersArena : hubArena;
  const pRx = inMenders ? mx0 : hx0;
  const pRy = inMenders ? my0 : hy0;
  const pRw = inMenders ? mendW : hubW;
  const pRh = inMenders ? mendH : hubH;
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
  ctx.fillStyle = inMenders ? '#5eead4' : '#cbd5e1';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    inMenders ? 'MENDERS BAY' : 'HUB',
    ox + Math.round(panelW / 2),
    oy + hubH + 17
  );

  ctx.restore();
}
