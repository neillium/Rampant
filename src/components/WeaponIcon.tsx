import { WeaponId } from '../game/types';

interface WeaponIconProps {
  weaponId: WeaponId;
  className?: string;
  color?: string;
}

const OUTLINE_COLOR = '#0B1020';

type PixelRect = readonly [x: number, y: number, w: number, h: number];

/**
 * Computes a baked 1px #0B1020 4-neighbor integer outline directly from a weapon's
 * existing rect silhouette without altering the weapon shape.
 */
function buildOutlineRects(rects: readonly PixelRect[]): Array<[number, number, number, number]> {
  const size = 16;
  const filled = Array.from({ length: size }, () => Array<boolean>(size).fill(false));
  for (const [rx, ry, rw, rh] of rects) {
    for (let y = ry; y < ry + rh; y++) {
      for (let x = rx; x < rx + rw; x++) {
        if (x >= 0 && x < size && y >= 0 && y < size) {
          filled[y][x] = true;
        }
      }
    }
  }

  const outline = Array.from({ length: size }, () => Array<boolean>(size).fill(false));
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

  const merged: Array<[number, number, number, number]> = [];
  for (let y = 0; y < size; y++) {
    let x = 0;
    while (x < size) {
      if (!outline[y][x]) {
        x++;
        continue;
      }
      const start = x;
      while (x < size && outline[y][x]) x++;
      merged.push([start, y, x - start, 1]);
    }
  }
  return merged;
}

const WEAPON_SILHOUETTE_RECTS: Record<WeaponId, readonly PixelRect[]> = {
  stormcaller: [
    [1, 7, 3, 3],
    [3, 6, 8, 3],
    [4, 9, 2, 4],
    [11, 5, 2, 5],
    [13, 6, 2, 3],
    [6, 4, 1, 2],
    [9, 4, 1, 2],
    [13, 3, 2, 1],
    [14, 2, 1, 2],
    [12, 11, 2, 1],
  ],
  ricochet: [
    [2, 7, 7, 4],
    [1, 8, 2, 3],
    [3, 11, 2, 3],
    [8, 6, 2, 4],
    [11, 5, 2, 2],
    [13, 3, 2, 2],
    [13, 7, 1, 1],
    [14, 8, 1, 1],
    [5, 6, 2, 1],
  ],
  stillpoint: [
    [1, 8, 4, 3],
    [4, 7, 7, 2],
    [11, 7, 4, 1],
    [5, 9, 2, 3],
    [5, 5, 5, 1],
    [6, 6, 1, 1],
    [9, 6, 1, 1],
    [14, 6, 1, 1],
  ],
  gravity: [
    [1, 7, 5, 4],
    [2, 11, 2, 3],
    [6, 5, 4, 1],
    [6, 10, 4, 1],
    [5, 6, 2, 4],
    [9, 6, 4, 4],
    [10, 5, 2, 1],
    [10, 10, 2, 1],
    [13, 7, 2, 2],
  ],
  lastlight: [
    [2, 6, 8, 3],
    [3, 9, 2, 4],
    [5, 9, 2, 1],
    [10, 7, 2, 1],
    [12, 3, 1, 9],
    [9, 7, 6, 1],
    [11, 6, 3, 3],
  ],
  overcharge: [
    [1, 6, 3, 4],
    [4, 5, 6, 6],
    [10, 6, 2, 4],
    [12, 7, 3, 2],
    [4, 3, 2, 1],
    [8, 3, 2, 1],
    [4, 12, 2, 1],
    [8, 12, 2, 1],
  ],
  vanguard_shotgun: [
    [1, 8, 4, 3],
    [4, 6, 10, 3],
    [6, 9, 5, 2],
    [4, 9, 2, 3],
    [14, 5, 1, 5],
  ],
  wardens_carbine: [
    [1, 6, 4, 5],
    [5, 6, 7, 3],
    [6, 9, 2, 3],
    [9, 9, 2, 2],
    [12, 7, 3, 1],
    [6, 5, 4, 1],
  ],
  brokers_revolver: [
    [2, 8, 2, 5],
    [3, 7, 3, 3],
    [6, 5, 4, 5],
    [10, 6, 5, 2],
    [13, 5, 1, 1],
    [4, 5, 1, 2],
  ],
};

const WEAPON_OUTLINES: Record<WeaponId, Array<[number, number, number, number]>> = {
  stormcaller: buildOutlineRects(WEAPON_SILHOUETTE_RECTS.stormcaller),
  ricochet: buildOutlineRects(WEAPON_SILHOUETTE_RECTS.ricochet),
  stillpoint: buildOutlineRects(WEAPON_SILHOUETTE_RECTS.stillpoint),
  gravity: buildOutlineRects(WEAPON_SILHOUETTE_RECTS.gravity),
  lastlight: buildOutlineRects(WEAPON_SILHOUETTE_RECTS.lastlight),
  overcharge: buildOutlineRects(WEAPON_SILHOUETTE_RECTS.overcharge),
  vanguard_shotgun: buildOutlineRects(WEAPON_SILHOUETTE_RECTS.vanguard_shotgun),
  wardens_carbine: buildOutlineRects(WEAPON_SILHOUETTE_RECTS.wardens_carbine),
  brokers_revolver: buildOutlineRects(WEAPON_SILHOUETTE_RECTS.brokers_revolver),
};

/**
 * Crisp 16x16 integer-grid pixel-art weapon silhouettes with baked 1px #0B1020 outlines.
 */
export function WeaponIcon({ weaponId, className = 'h-5 w-5', color }: WeaponIconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="currentColor"
      shapeRendering="crispEdges"
      className={`px-pixelated shrink-0 ${className}`}
      style={{ imageRendering: 'pixelated', ...(color ? { color } : {}) }}
      aria-hidden="true"
    >
      {WEAPON_OUTLINES[weaponId].map(([x, y, w, h], i) => (
        <rect key={`o-${i}`} x={x} y={y} width={w} height={h} fill={OUTLINE_COLOR} />
      ))}
      {renderWeaponGlyph(weaponId)}
    </svg>
  );
}

function renderWeaponGlyph(weaponId: WeaponId) {
  switch (weaponId) {
    case 'stormcaller':
      // Arc coil rifle with electric tip
      return (
        <>
          <rect x="1" y="7" width="3" height="3" />
          <rect x="3" y="6" width="8" height="3" />
          <rect x="4" y="9" width="2" height="4" />
          <rect x="11" y="5" width="2" height="5" />
          <rect x="13" y="6" width="2" height="3" />
          <rect x="6" y="4" width="1" height="2" />
          <rect x="9" y="4" width="1" height="2" />
          <rect x="13" y="3" width="2" height="1" fill="#ECE6D4" />
          <rect x="14" y="2" width="1" height="2" fill="#ECE6D4" />
          <rect x="12" y="11" width="2" height="1" fill="#ECE6D4" />
        </>
      );

    case 'ricochet':
      // Compact chunky bounce cannon with angled ricochet spark
      return (
        <>
          <rect x="2" y="7" width="7" height="4" />
          <rect x="1" y="8" width="2" height="3" />
          <rect x="3" y="11" width="2" height="3" />
          <rect x="8" y="6" width="2" height="4" />
          <rect x="11" y="5" width="2" height="2" fill="#ECE6D4" />
          <rect x="13" y="3" width="2" height="2" />
          <rect x="13" y="7" width="1" height="1" />
          <rect x="14" y="8" width="1" height="1" />
          <rect x="5" y="6" width="2" height="1" />
        </>
      );

    case 'stillpoint':
      // Long scoped sniper rifle
      return (
        <>
          <rect x="1" y="8" width="4" height="3" />
          <rect x="4" y="7" width="7" height="2" />
          <rect x="11" y="7" width="4" height="1" />
          <rect x="5" y="9" width="2" height="3" />
          <rect x="5" y="5" width="5" height="1" />
          <rect x="6" y="6" width="1" height="1" />
          <rect x="9" y="6" width="1" height="1" />
          <rect x="14" y="6" width="1" height="1" fill="#ECE6D4" />
        </>
      );

    case 'gravity':
      // Heavy singularity orb launcher
      return (
        <>
          <rect x="1" y="7" width="5" height="4" />
          <rect x="2" y="11" width="2" height="3" />
          <rect x="6" y="5" width="4" height="1" />
          <rect x="6" y="10" width="4" height="1" />
          <rect x="5" y="6" width="2" height="4" />
          <rect x="9" y="6" width="4" height="4" />
          <rect x="10" y="7" width="2" height="2" fill="#0B1020" />
          <rect x="10" y="5" width="2" height="1" />
          <rect x="10" y="10" width="2" height="1" />
          <rect x="13" y="7" width="2" height="2" fill="#ECE6D4" />
        </>
      );

    case 'lastlight':
      // Sleek radiant pulse sidearm with star flare
      return (
        <>
          <rect x="2" y="6" width="8" height="3" />
          <rect x="3" y="9" width="2" height="4" />
          <rect x="5" y="9" width="2" height="1" />
          <rect x="10" y="7" width="2" height="1" />
          <rect x="12" y="3" width="1" height="9" fill="#ECE6D4" />
          <rect x="9" y="7" width="6" height="1" fill="#ECE6D4" />
          <rect x="11" y="6" width="3" height="3" />
        </>
      );

    case 'overcharge':
      // Prism beam emitter with twin charging capacitors
      return (
        <>
          <rect x="1" y="6" width="3" height="4" />
          <rect x="4" y="5" width="6" height="6" />
          <rect x="5" y="7" width="4" height="2" fill="#0B1020" />
          <rect x="6" y="7" width="2" height="2" fill="#ECE6D4" />
          <rect x="10" y="6" width="2" height="4" />
          <rect x="12" y="7" width="3" height="2" fill="#ECE6D4" />
          <rect x="4" y="3" width="2" height="1" />
          <rect x="8" y="3" width="2" height="1" />
          <rect x="4" y="12" width="2" height="1" />
          <rect x="8" y="12" width="2" height="1" />
        </>
      );

    case 'vanguard_shotgun':
      // Heavy wide-bore scatter shotgun
      return (
        <>
          <rect x="1" y="8" width="4" height="3" />
          <rect x="4" y="6" width="10" height="3" />
          <rect x="6" y="9" width="5" height="2" />
          <rect x="4" y="9" width="2" height="3" />
          <rect x="14" y="5" width="1" height="5" fill="#ECE6D4" />
          <rect x="7" y="7" width="3" height="1" fill="#0B1020" />
        </>
      );

    case 'wardens_carbine':
      // Compact armored bullpup carbine
      return (
        <>
          <rect x="1" y="6" width="4" height="5" />
          <rect x="5" y="6" width="7" height="3" />
          <rect x="6" y="9" width="2" height="3" />
          <rect x="9" y="9" width="2" height="2" />
          <rect x="12" y="7" width="3" height="1" />
          <rect x="6" y="5" width="4" height="1" />
          <rect x="7" y="7" width="2" height="1" fill="#ECE6D4" />
        </>
      );

    case 'brokers_revolver':
      // Chunky heavy cylinder revolver
      return (
        <>
          <rect x="2" y="8" width="2" height="5" />
          <rect x="3" y="7" width="3" height="3" />
          <rect x="6" y="5" width="4" height="5" />
          <rect x="7" y="6" width="2" height="3" fill="#0B1020" />
          <rect x="10" y="6" width="5" height="2" />
          <rect x="13" y="5" width="1" height="1" />
          <rect x="4" y="5" width="1" height="2" />
          <rect x="7" y="7" width="2" height="1" fill="#ECE6D4" />
        </>
      );
  }
}
