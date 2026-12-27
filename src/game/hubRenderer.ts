import type { ArenaRect } from './engineTypesFallback';
import type { HubInteractableInstance } from './hubObjects';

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
 * Reuses the lair doorway aesthetic (dark corridor cutout, crisp solid faction-tinted frame
 * with top-left rim highlight & bottom-right shade, solid energy seal bar, center emblem pip).
 * Zero alpha blending. Also draws the always-visible faction label next to the doorway.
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
  const pulse = Math.floor(time * 4) % 2 === 0;
  const dir = item.doorDir ?? 'south';
  const pal = getDoorPalette(item);

  ctx.save();
  ctx.imageSmoothingEnabled = false;

  // Outer 1px dark frame (#0B1020)
  ctx.fillStyle = OUTLINE_DARK;
  ctx.fillRect(x - 1, y - 1, w + 2, h + 2);

  // Dark corridor opening cutout matching lair doorways
  ctx.fillStyle = PORTAL_PAL.void;
  ctx.fillRect(x, y, w, h);

  // Solid faction-tinted frame (4px thick) with 1-art-px (2px) bright top+left rim & dark bottom+right shade
  const frameT = isActive ? 4 : 3;
  ctx.fillStyle = isActive ? pal.alt : pulse ? item.color : pal.alt;
  ctx.fillRect(x, y, w, frameT);
  ctx.fillRect(x, y + h - frameT, w, frameT);
  ctx.fillRect(x, y, frameT, h);
  ctx.fillRect(x + w - frameT, y, frameT, h);

  // Crisp faction-tinted top+left highlight & bottom+right shade on outer frame edge
  ctx.fillStyle = pal.rim;
  ctx.fillRect(x, y, w, P);
  ctx.fillRect(x, y, P, h);
  ctx.fillStyle = pal.shade;
  ctx.fillRect(x, y + h - P, w, P);
  ctx.fillRect(x + w - P, y, P, h);

  // Solid energy seal bar across doorway (2-frame stepped color shift, zero alpha)
  const sealColor = isActive ? pal.rim : pulse ? item.color : pal.alt;
  if (dir === 'south') {
    ctx.fillStyle = sealColor;
    ctx.fillRect(x + 6, cy - 1, w - 12, 3);
    ctx.fillStyle = pal.rim;
    ctx.fillRect(x + 8, cy, w - 16, 1);
  } else {
    ctx.fillStyle = sealColor;
    ctx.fillRect(cx - 1, y + 6, 3, h - 12);
    ctx.fillStyle = pal.rim;
    ctx.fillRect(cx, y + 8, 1, h - 16);
  }

  // Center emblem pip
  ctx.fillStyle = OUTLINE_DARK;
  ctx.fillRect(cx - 5, cy - 5, 10, 10);
  ctx.fillStyle = isActive ? pal.rim : item.color;
  ctx.fillRect(cx - 3, cy - 3, 6, 6);
  ctx.fillStyle = pal.rim;
  ctx.fillRect(cx - 1, cy - 1, 2, 2);

  if (isActive) {
    drawActiveOutline(ctx, x - 3, y - 3, w + 6, h + 6, item.color, pal.rim);
  }

  // Always-visible faction name label next to each doorway (crisp 1px #0B1020 outline + solid border)
  ctx.font = 'bold 12px monospace';
  const tw = Math.ceil(ctx.measureText(item.label).width);
  const padX = 8;
  const bh = 21;
  const bw = tw + padX * 2;
  let lx = cx - Math.round(bw / 2);
  let ly = y - bh - 10;

  if (dir === 'west') {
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
  ctx.fillStyle = OUTLINE_DARK;
  ctx.fillRect(lx - 1, ly - 1, bw + 2, bh + 2);
  ctx.fillStyle = isActive ? pal.rim : item.color;
  ctx.fillRect(lx, ly, bw, bh);
  ctx.fillStyle = PANEL_BG;
  ctx.fillRect(lx + 1, ly + 1, bw - 2, bh - 2);

  ctx.fillStyle = IVORY;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(item.label, lx + Math.round(bw / 2), ly + Math.round(bh / 2) + 1);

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
      case 'door':
        drawDoor(ctx, item, isActive, time);
        break;
    }
  }
}

/**
 * Draws the in-range object label (for non-door interactables) and the `[E] OPEN` / `[A] OPEN` prompt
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
  const promptText = `[${keyText}] OPEN`;
  const dir = item.doorDir;

  ctx.font = 'bold 12px monospace';
  const promptW = Math.ceil(ctx.measureText(promptText).width) + 16;
  const nameW = !item.alwaysShowLabel
    ? Math.ceil(ctx.measureText(item.label).width) + 16
    : 0;

  let anchorX = item.cx;
  let anchorY = item.kind === 'tether_portal' ? item.rect.y - 48 : item.rect.y - 12;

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
  const py = item.kind === 'tether_portal' ? Math.max(26, rawPy) : rawPy;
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
    const ny = item.kind === 'tether_portal' ? Math.max(2, py - 24) : py - 24;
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
 * Hub minimap anchored in the exact same top-right position/style as renderSectorMinimap.
 * Shows the hub room, player position, interactables, and the three faction doors.
 */
export function drawHubMinimap(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  arena: ArenaRect,
  playerX: number,
  playerY: number,
  items: readonly HubInteractableInstance[],
  activeId: string | null,
  topAnchorY?: number
): void {
  const mapW = 96;
  const mapH = 66;
  const panelW = mapW + 14;
  const panelH = mapH + 28;
  const ox = snap(Math.max(8, viewW - panelW - 12));
  const oy = snap((topAnchorY ?? arena.y) + 8);
  const rx = ox + 7;
  const ry = oy + 7;

  ctx.save();
  ctx.imageSmoothingEnabled = false;

  // Outer panel matching renderSectorMinimap style
  ctx.fillStyle = 'rgba(6, 10, 18, 0.86)';
  ctx.fillRect(ox, oy, panelW, panelH);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(ox, oy, panelW, panelH);

  // Room floor block
  ctx.fillStyle = 'rgba(51, 65, 85, 0.52)';
  ctx.fillRect(rx, ry, mapW, mapH);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 1;
  ctx.strokeRect(rx + 0.5, ry + 0.5, mapW - 1, mapH - 1);

  // Map each interactable & faction door
  for (const item of items) {
    const nx = Math.max(0, Math.min(1, (item.cx - arena.x) / Math.max(1, arena.w)));
    const ny = Math.max(0, Math.min(1, (item.cy - arena.y) / Math.max(1, arena.h)));
    const mx = snap(rx + nx * (mapW - 4));
    const my = snap(ry + ny * (mapH - 4));
    const size = item.id === activeId ? 6 : 4;
    ctx.fillStyle = OUTLINE_DARK;
    ctx.fillRect(mx - 1, my - 1, size + 2, size + 2);
    ctx.fillStyle = item.color;
    ctx.fillRect(mx, my, size, size);
  }

  // Player dot
  const pnx = Math.max(0, Math.min(1, (playerX - arena.x) / Math.max(1, arena.w)));
  const pny = Math.max(0, Math.min(1, (playerY - arena.y) / Math.max(1, arena.h)));
  const pmx = snap(rx + pnx * (mapW - 4));
  const pmy = snap(ry + pny * (mapH - 4));
  ctx.fillStyle = OUTLINE_DARK;
  ctx.fillRect(pmx - 1, pmy - 1, 6, 6);
  ctx.fillStyle = IVORY;
  ctx.fillRect(pmx, pmy, 4, 4);

  // Footer label
  ctx.font = 'bold 11px monospace';
  ctx.fillStyle = '#cbd5e1';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('HUB', ox + Math.round(panelW / 2), oy + mapH + 17);

  ctx.restore();
}
