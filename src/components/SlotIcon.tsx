import type { CSSProperties } from 'react';

export type SlotIconKind =
  | 'ability-conduit'
  | 'ability-firewall'
  | 'ability-glitch'
  | 'super-conduit'
  | 'super-firewall'
  | 'super-glitch'
  | 'dash-conduit'
  | 'dash-firewall'
  | 'dash-glitch';

export interface SlotIconProps {
  kind: SlotIconKind;
  className?: string;
  color: string;
  style?: CSSProperties;
}

const OUTLINE_COLOR = '#0B1020';
const HIGHLIGHT_COLOR = '#ECE6D4';

/**
 * Class bright / ~55% cooling hues (red #FF3B5C is reserved for enemies).
 */
export const SLOT_ICON_COLORS = {
  conduit: { ready: '#3FE0E0', cooling: '#1E7B7B' },
  firewall: { ready: '#F59E0B', cooling: '#875706' },
  glitch: { ready: '#FF4FD8', cooling: '#8C2B77' },
} as const;

function darkenHex(hex: string, factor = 0.58): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const r = Math.round(parseInt(clean.slice(0, 2), 16) * factor);
  const g = Math.round(parseInt(clean.slice(2, 4), 16) * factor);
  const b = Math.round(parseInt(clean.slice(4, 6), 16) * factor);
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

/**
 * Parses a compact 16x16 pixel matrix where:
 * '.' = empty, 'M' = main color, 'S' = shadow shade, 'H' = highlight (#ECE6D4), 'D' = inner #0B1020 cutout
 * and automatically bakes a crisp 1px #0B1020 4-neighbor outline behind the glyph.
 */
interface BakedGlyph {
  outlineRects: Array<[number, number, number, number]>;
  mainRects: Array<[number, number, number, number]>;
  shadowRects: Array<[number, number, number, number]>;
  highlightRects: Array<[number, number, number, number]>;
  cutoutRects: Array<[number, number, number, number]>;
}

function mergeRowRuns(grid: boolean[][], size = 16): Array<[number, number, number, number]> {
  const rects: Array<[number, number, number, number]> = [];
  for (let y = 0; y < size; y++) {
    let x = 0;
    while (x < size) {
      if (!grid[y][x]) {
        x++;
        continue;
      }
      const start = x;
      while (x < size && grid[y][x]) x++;
      rects.push([start, y, x - start, 1]);
    }
  }
  return rects;
}

function bakeMatrix(rows: readonly string[]): BakedGlyph {
  const size = 16;
  const mk = () => Array.from({ length: size }, () => Array<boolean>(size).fill(false));
  const filled = mk();
  const main = mk();
  const shadow = mk();
  const highlight = mk();
  const cutout = mk();

  for (let y = 0; y < size; y++) {
    const row = rows[y] ?? '';
    for (let x = 0; x < size; x++) {
      const ch = row[x] ?? '.';
      if (ch === 'M' || ch === 'S' || ch === 'H' || ch === 'D') {
        filled[y][x] = true;
      }
      if (ch === 'M') main[y][x] = true;
      else if (ch === 'S') shadow[y][x] = true;
      else if (ch === 'H') highlight[y][x] = true;
      else if (ch === 'D') cutout[y][x] = true;
    }
  }

  const outline = mk();
  const dirs = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (!filled[y][x]) continue;
      for (const [dx, dy] of dirs) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx >= 0 && nx < size && ny >= 0 && ny < size && !filled[ny][nx]) {
          outline[ny][nx] = true;
        }
      }
    }
  }

  return {
    outlineRects: mergeRowRuns(outline, size),
    mainRects: mergeRowRuns(main, size),
    shadowRects: mergeRowRuns(shadow, size),
    highlightRects: mergeRowRuns(highlight, size),
    cutoutRects: mergeRowRuns(cutout, size),
  };
}

/**
 * 9 crisp 16x16 slot icons (kept within x:1..14, y:1..14 so baked 1px #0B1020 outline stays inside 0..15).
 * Silhouettes:
 *   tall = ability, bolt/dome/crack = super, streak = dash.
 */
const GLYPH_MATRICES: Record<SlotIconKind, readonly string[]> = {
  // Harmonic Totem: tall carved totem pole, flat top, two stacked notch-faces, two tiny top arc ticks
  'ability-conduit': [
    '................',
    '...M........M...',
    '..M..HHMMMS..M..',
    '...M.MMMMMS.M...',
    '.....MMMMMS.....',
    '.....MDMMDS.....',
    '.....MMMMMS.....',
    '.....MMDDMS.....',
    '.....MMMMMS.....',
    '.....MDMMDS.....',
    '.....MMMMMS.....',
    '.....MMDDMS.....',
    '.....MMMMMS.....',
    '....MMMMMSSS....',
    '................',
    '................',
  ],

  // Tempest Overdrive: bold diagonal lightning bolt over a small cloud base
  'super-conduit': [
    '................',
    '.........MMM....',
    '........MHMS....',
    '.......MHMS.....',
    '......MMMM......',
    '.....MMMMMM.....',
    '....MHMMMSMM....',
    '......MMMMS.....',
    '.....MMMMS......',
    '....MMMMS.......',
    '...MMMS..MMM....',
    '..MMMMMMMSMSS...',
    '..MMMMMMMMSSS...',
    '...SSSSSSSSS....',
    '................',
    '................',
  ],

  // Conduit glide: three horizontal speed streaks curving up at the right end
  'dash-conduit': [
    '................',
    '................',
    '............H...',
    '...........M....',
    '....MMMMMMS.....',
    '.............H..',
    '.............M..',
    '............M...',
    '.MMMMMMMMMMS....',
    '................',
    '...........H....',
    '..........M.....',
    '...MMMMMMS......',
    '................',
    '................',
    '................',
  ],

  // Aegis Barricade: chunky front-view tower-shield slab, two bolts, flat bottom
  'ability-firewall': [
    '................',
    '................',
    '...HHMMMMMMMS...',
    '..HMMMMMMMMMMS..',
    '..MMMMMSSMMMMS..',
    '..MMDMMSMMDMMS..',
    '..MMMMMSSMMMMS..',
    '..MMMMMSSMMMMS..',
    '..MMMMMSSMMMMS..',
    '..MMMMMSSMMMMS..',
    '..MMDMMSMMDMMS..',
    '..MMMMMSSMMMMS..',
    '..SSSSSSSSSSSS..',
    '..SSSSSSSSSSSS..',
    '................',
    '................',
  ],

  // Lockdown Protocol: half-dome with flat base line and small center lock/gear notch
  'super-firewall': [
    '................',
    '................',
    '................',
    '................',
    '......HMMM......',
    '....HHMMMMSS....',
    '...MMMMMMMMSS...',
    '..MMMMMDMMMMSS..',
    '..MMMMMDMMMMSS..',
    '..MMMMMDMMMMSS..',
    '..MMMMMMMMMMSS..',
    '.MMMMMSSSSMMMMS.',
    '.SSSSSSSSSSSSSS.',
    '................',
    '................',
    '................',
  ],

  // Breach Ram: blunt fist/ram head with 4-pixel impact burst in front
  'dash-firewall': [
    '................',
    '................',
    '................',
    '............H...',
    '....MMMMMH......',
    '....MDMMMS......',
    '.MMMMMMMMH...M..',
    '.MSMMMMMMS......',
    '.MSMMMMMMS...M..',
    '.MMMMMMMMH......',
    '....MDMMMS......',
    '....SSSSSS......',
    '............M...',
    '................',
    '................',
    '................',
  ],

  // Swap Protocol decoy mine: flat mine disc, blinking center dot, two antenna ticks, 1px glitch-torn row
  'ability-glitch': [
    '................',
    '................',
    '....H......M....',
    '....M......M....',
    '....M......M....',
    '....S......S....',
    '....MMMMMMMS....',
    '...MMMMMMMMSS...',
    '....MMDHHMDMSS..',
    '..MMMMMMMMMMSS..',
    '...MMMMMMMMSS...',
    '....SSSSSSSS....',
    '................',
    '................',
    '................',
    '................',
  ],

  // System Crash: cracked square monitor frame, corner-to-corner jagged crack, 3 displaced pixel fragments
  'super-glitch': [
    '................',
    '................',
    '.............M..',
    '..HHMDMMMMMM....',
    '..M.MDMMMMMS..H.',
    '..M..DMMMMMS....',
    '..M..HMMMMMS....',
    '..M...DMMMMS.M..',
    '..M....DMMMS....',
    '..M.....DMMS....',
    '..M......DMS....',
    '..M......HDS....',
    '..SSSSSSSSSS....',
    '.....MMMS.......',
    '................',
    '................',
  ],

  // Echo Blink-Strike: diagonal slash with 2px afterimage offset behind it
  'dash-glitch': [
    '................',
    '................',
    '.............H..',
    '........S...HH..',
    '.......S...HM...',
    '......S...MM....',
    '.....S...MM.....',
    '....S...MM......',
    '...S...MM.......',
    '..S...MM........',
    '.....MM.........',
    '....MM..........',
    '...SM...........',
    '................',
    '................',
    '................',
  ],
};

const BAKED_GLYPHS: Record<SlotIconKind, BakedGlyph> = {
  'ability-conduit': bakeMatrix(GLYPH_MATRICES['ability-conduit']),
  'ability-firewall': bakeMatrix(GLYPH_MATRICES['ability-firewall']),
  'ability-glitch': bakeMatrix(GLYPH_MATRICES['ability-glitch']),
  'super-conduit': bakeMatrix(GLYPH_MATRICES['super-conduit']),
  'super-firewall': bakeMatrix(GLYPH_MATRICES['super-firewall']),
  'super-glitch': bakeMatrix(GLYPH_MATRICES['super-glitch']),
  'dash-conduit': bakeMatrix(GLYPH_MATRICES['dash-conduit']),
  'dash-firewall': bakeMatrix(GLYPH_MATRICES['dash-firewall']),
  'dash-glitch': bakeMatrix(GLYPH_MATRICES['dash-glitch']),
};

function renderRects(rects: Array<[number, number, number, number]>, fill: string) {
  return rects.map(([x, y, w, h], i) => (
    <rect key={i} x={x} y={y} width={w} height={h} fill={fill} />
  ));
}

/**
 * Crisp 16x16 integer-grid pixel-art HUD slot icons with baked 1px #0B1020 outlines.
 */
export function SlotIcon({ kind, className = 'h-12 w-12', color, style }: SlotIconProps) {
  const glyph = BAKED_GLYPHS[kind];
  const shadowColor = darkenHex(color, 0.58);

  return (
    <svg
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={`px-pixelated shrink-0 ${className}`}
      style={{ imageRendering: 'pixelated', ...style }}
      aria-hidden="true"
    >
      {renderRects(glyph.outlineRects, OUTLINE_COLOR)}
      {renderRects(glyph.shadowRects, shadowColor)}
      {renderRects(glyph.mainRects, color)}
      {renderRects(glyph.highlightRects, HIGHLIGHT_COLOR)}
      {renderRects(glyph.cutoutRects, OUTLINE_COLOR)}
    </svg>
  );
}

/* ==================== PIP & 5x5 RIM BADGE GLYPHS ==================== */

/**
 * 'charge-pip': 8x8 filled square in the class color (empty variant: dark with outline).
 */
export function ChargePipGlyph({
  filled,
  color,
  className = 'h-[8px] w-[8px]',
}: {
  filled: boolean;
  color: string;
  className?: string;
}) {
  const shadowColor = darkenHex(color, 0.58);
  return (
    <svg
      width="8"
      height="8"
      viewBox="0 0 8 8"
      shapeRendering="crispEdges"
      className={`px-pixelated shrink-0 ${className}`}
      style={{ imageRendering: 'pixelated' }}
      aria-hidden="true"
    >
      <rect x="0" y="0" width="8" height="8" fill={OUTLINE_COLOR} />
      {filled ? (
        <>
          <rect x="1" y="1" width="6" height="6" fill={color} />
          <rect x="1" y="6" width="6" height="1" fill={shadowColor} />
          <rect x="6" y="1" width="1" height="6" fill={shadowColor} />
          <rect x="1" y="1" width="1" height="1" fill={HIGHLIGHT_COLOR} />
        </>
      ) : (
        <>
          <rect x="1" y="1" width="6" height="6" fill="#3A4256" />
          <rect x="2" y="2" width="4" height="4" fill="#111827" />
        </>
      )}
    </svg>
  );
}

/**
 * 'kinetic-pip': 6x10 tall narrow bar in amber #F59E0B with a #FEF08A highlight pixel (empty: #3A4256).
 */
export function KineticPipGlyph({
  filled,
  full = false,
  className = 'h-[10px] w-[6px]',
}: {
  filled: boolean;
  full?: boolean;
  className?: string;
}) {
  return (
    <svg
      width="6"
      height="10"
      viewBox="0 0 6 10"
      shapeRendering="crispEdges"
      className={`px-pixelated shrink-0 ${className}`}
      style={{ imageRendering: 'pixelated' }}
      aria-hidden="true"
    >
      <rect x="0" y="0" width="6" height="10" fill={OUTLINE_COLOR} />
      {filled ? (
        <>
          <rect x="1" y="1" width="4" height="8" fill={full ? '#FEF08A' : '#F59E0B'} />
          <rect x="1" y="7" width="4" height="2" fill={full ? '#F59E0B' : '#925B05'} />
          <rect x="1" y="1" width="1" height="2" fill="#FEF08A" />
          <rect x="2" y="1" width="2" height="1" fill="#FEF08A" />
        </>
      ) : (
        <>
          <rect x="1" y="1" width="4" height="8" fill="#3A4256" />
          <rect x="2" y="2" width="2" height="6" fill="#111827" />
        </>
      )}
    </svg>
  );
}

/**
 * 'molten-pip': small 8x10 flame in #FDE68A over an amber #F59E0B base with baked 1px #0B1020 outline.
 */
export function MoltenPipGlyph({
  filled = true,
  className = 'h-[10px] w-[8px]',
}: {
  filled?: boolean;
  className?: string;
}) {
  return (
    <svg
      width="8"
      height="10"
      viewBox="0 0 8 10"
      shapeRendering="crispEdges"
      className={`px-pixelated shrink-0 ${className}`}
      style={{ imageRendering: 'pixelated' }}
      aria-hidden="true"
    >
      {/* Baked 1px #0B1020 outline */}
      <rect x="3" y="0" width="2" height="1" fill={OUTLINE_COLOR} />
      <rect x="2" y="1" width="4" height="2" fill={OUTLINE_COLOR} />
      <rect x="1" y="3" width="6" height="2" fill={OUTLINE_COLOR} />
      <rect x="0" y="5" width="8" height="3" fill={OUTLINE_COLOR} />
      <rect x="1" y="8" width="6" height="1" fill={OUTLINE_COLOR} />
      <rect x="2" y="9" width="4" height="1" fill={OUTLINE_COLOR} />
      {filled ? (
        <>
          {/* Amber base */}
          <rect x="3" y="1" width="2" height="2" fill="#F59E0B" />
          <rect x="2" y="3" width="4" height="2" fill="#F59E0B" />
          <rect x="1" y="5" width="6" height="3" fill="#F59E0B" />
          <rect x="2" y="8" width="4" height="1" fill="#F59E0B" />
          {/* #FDE68A inner flame */}
          <rect x="3" y="3" width="2" height="2" fill="#FDE68A" />
          <rect x="2" y="5" width="4" height="2" fill="#FDE68A" />
          <rect x="3" y="7" width="2" height="1" fill="#FDE68A" />
        </>
      ) : (
        <>
          <rect x="3" y="1" width="2" height="2" fill="#3A4256" />
          <rect x="2" y="3" width="4" height="2" fill="#3A4256" />
          <rect x="1" y="5" width="6" height="3" fill="#3A4256" />
          <rect x="2" y="8" width="4" height="1" fill="#3A4256" />
          <rect x="3" y="4" width="2" height="3" fill="#111827" />
        </>
      )}
    </svg>
  );
}

/**
 * 5x5 rim badge: Firewall ANCHOR bolt-down mark in amber.
 */
export function AnchorBadgeGlyph({
  className = 'h-[10px] w-[10px]',
}: {
  className?: string;
}) {
  return (
    <svg
      width="5"
      height="5"
      viewBox="0 0 5 5"
      shapeRendering="crispEdges"
      className={`px-pixelated shrink-0 ${className}`}
      style={{ imageRendering: 'pixelated' }}
      aria-hidden="true"
    >
      <rect x="0" y="0" width="5" height="5" fill={OUTLINE_COLOR} />
      <rect x="2" y="0" width="1" height="4" fill="#F59E0B" />
      <rect x="1" y="1" width="3" height="1" fill="#F59E0B" />
      <rect x="0" y="3" width="1" height="1" fill="#F59E0B" />
      <rect x="4" y="3" width="1" height="1" fill="#F59E0B" />
      <rect x="1" y="4" width="3" height="1" fill="#F59E0B" />
      <rect x="2" y="0" width="1" height="1" fill={HIGHLIGHT_COLOR} />
    </svg>
  );
}

/**
 * 5x5 rim badge: Firewall LOCKDOWN mini dome in cyan.
 */
export function LockdownBadgeGlyph({
  className = 'h-[10px] w-[10px]',
}: {
  className?: string;
}) {
  return (
    <svg
      width="5"
      height="5"
      viewBox="0 0 5 5"
      shapeRendering="crispEdges"
      className={`px-pixelated shrink-0 ${className}`}
      style={{ imageRendering: 'pixelated' }}
      aria-hidden="true"
    >
      <rect x="0" y="0" width="5" height="5" fill={OUTLINE_COLOR} />
      <rect x="1" y="1" width="3" height="1" fill="#22D3EE" />
      <rect x="0" y="2" width="5" height="2" fill="#22D3EE" />
      <rect x="0" y="4" width="5" height="1" fill="#0E7490" />
      <rect x="2" y="2" width="1" height="2" fill={OUTLINE_COLOR} />
      <rect x="1" y="1" width="1" height="1" fill={HIGHLIGHT_COLOR} />
    </svg>
  );
}
