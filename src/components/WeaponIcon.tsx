import { WeaponId } from '../game/types';

interface WeaponIconProps {
  weaponId: WeaponId;
  className?: string;
  color?: string;
}

/**
 * Crisp 16x16 integer-grid pixel-art weapon silhouettes matching each weapon's identity.
 */
export function WeaponIcon({ weaponId, className = 'h-5 w-5', color }: WeaponIconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="currentColor"
      shapeRendering="crispEdges"
      className={`shrink-0 ${className}`}
      style={color ? { color } : undefined}
      aria-hidden="true"
    >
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
          <rect x="13" y="3" width="2" height="1" fill="#FFFFFF" opacity="0.85" />
          <rect x="14" y="2" width="1" height="2" fill="#FFFFFF" opacity="0.85" />
          <rect x="12" y="11" width="2" height="1" fill="#FFFFFF" opacity="0.7" />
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
          <rect x="11" y="5" width="2" height="2" fill="#FFFFFF" opacity="0.85" />
          <rect x="13" y="3" width="2" height="2" />
          <rect x="13" y="7" width="1" height="1" opacity="0.7" />
          <rect x="14" y="8" width="1" height="1" />
          <rect x="5" y="6" width="2" height="1" opacity="0.6" />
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
          <rect x="14" y="6" width="1" height="1" fill="#FFFFFF" opacity="0.85" />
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
          <rect x="10" y="5" width="2" height="1" opacity="0.8" />
          <rect x="10" y="10" width="2" height="1" opacity="0.8" />
          <rect x="13" y="7" width="2" height="2" fill="#FFFFFF" opacity="0.7" />
        </>
      );

    case 'lastlight':
      // Sleek radiant pulse sidearm with star flare
      return (
        <>
          <rect x="2" y="6" width="8" height="3" />
          <rect x="3" y="9" width="2" height="4" />
          <rect x="5" y="9" width="2" height="1" opacity="0.7" />
          <rect x="10" y="7" width="2" height="1" />
          <rect x="12" y="3" width="1" height="9" fill="#FFFFFF" opacity="0.85" />
          <rect x="9" y="7" width="6" height="1" fill="#FFFFFF" opacity="0.55" />
          <rect x="11" y="6" width="3" height="3" opacity="0.65" />
        </>
      );

    case 'overcharge':
      // Prism beam emitter with twin charging capacitors
      return (
        <>
          <rect x="1" y="6" width="3" height="4" />
          <rect x="4" y="5" width="6" height="6" />
          <rect x="5" y="7" width="4" height="2" fill="#0B1020" />
          <rect x="6" y="7" width="2" height="2" fill="#FFFFFF" opacity="0.9" />
          <rect x="10" y="6" width="2" height="4" />
          <rect x="12" y="7" width="3" height="2" fill="#FFFFFF" opacity="0.8" />
          <rect x="4" y="3" width="2" height="1" opacity="0.75" />
          <rect x="8" y="3" width="2" height="1" opacity="0.75" />
          <rect x="4" y="12" width="2" height="1" opacity="0.75" />
          <rect x="8" y="12" width="2" height="1" opacity="0.75" />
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
          <rect x="14" y="5" width="1" height="5" fill="#FFFFFF" opacity="0.8" />
          <rect x="7" y="7" width="3" height="1" fill="#0B1020" opacity="0.4" />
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
          <rect x="6" y="5" width="4" height="1" opacity="0.75" />
          <rect x="7" y="7" width="2" height="1" fill="#FFFFFF" opacity="0.65" />
        </>
      );

    case 'brokers_revolver':
      // Chunky heavy cylinder revolver
      return (
        <>
          <rect x="2" y="8" width="2" height="5" />
          <rect x="3" y="7" width="3" height="3" />
          <rect x="6" y="5" width="4" height="5" />
          <rect x="7" y="6" width="2" height="3" fill="#0B1020" opacity="0.45" />
          <rect x="10" y="6" width="5" height="2" />
          <rect x="13" y="5" width="1" height="1" />
          <rect x="4" y="5" width="1" height="2" />
          <rect x="7" y="7" width="2" height="1" fill="#FFFFFF" opacity="0.7" />
        </>
      );
  }
}
