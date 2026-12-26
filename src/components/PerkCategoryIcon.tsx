import { LootCategory } from '../game/types';

interface PerkCategoryIconProps {
  category: LootCategory;
  color?: string;
  className?: string;
}

/**
 * Crisp 12x12 pixel-art icons for each perk category.
 */
export function PerkCategoryIcon({
  category,
  color,
  className = 'h-5 w-5',
}: PerkCategoryIconProps) {
  return (
    <svg
      viewBox="0 0 12 12"
      fill="currentColor"
      shapeRendering="crispEdges"
      className={`shrink-0 ${className}`}
      style={color ? { color } : undefined}
      aria-hidden="true"
    >
      {renderCategoryGlyph(category)}
    </svg>
  );
}

function renderCategoryGlyph(category: LootCategory) {
  switch (category) {
    case 'weapon':
      // Pixel crosshair reticle
      return (
        <>
          <rect x="5" y="1" width="2" height="3" />
          <rect x="5" y="8" width="2" height="3" />
          <rect x="1" y="5" width="3" height="2" />
          <rect x="8" y="5" width="3" height="2" />
          <rect x="3" y="3" width="2" height="1" />
          <rect x="7" y="3" width="2" height="1" />
          <rect x="3" y="8" width="2" height="1" />
          <rect x="7" y="8" width="2" height="1" />
          <rect x="3" y="4" width="1" height="1" />
          <rect x="8" y="4" width="1" height="1" />
          <rect x="3" y="7" width="1" height="1" />
          <rect x="8" y="7" width="1" height="1" />
          <rect x="5" y="5" width="2" height="2" fill="#FFFFFF" opacity="0.85" />
        </>
      );

    case 'totem':
      // Pixel floating harmonic crystal totem
      return (
        <>
          <rect x="5" y="1" width="2" height="1" />
          <rect x="4" y="2" width="4" height="2" />
          <rect x="3" y="4" width="6" height="3" />
          <rect x="4" y="7" width="4" height="1" />
          <rect x="2" y="5" width="1" height="3" />
          <rect x="9" y="5" width="1" height="3" />
          <rect x="5" y="8" width="2" height="2" />
          <rect x="3" y="10" width="6" height="1" />
          <rect x="5" y="3" width="1" height="2" fill="#FFFFFF" opacity="0.65" />
        </>
      );

    case 'drone':
      // Pixel orbiting micro-drone with amber core eye
      return (
        <>
          <rect x="3" y="3" width="6" height="1" />
          <rect x="2" y="4" width="8" height="4" />
          <rect x="3" y="8" width="6" height="1" />
          <rect x="1" y="5" width="1" height="2" />
          <rect x="10" y="5" width="1" height="2" />
          <rect x="5" y="2" width="2" height="1" />
          <rect x="5" y="9" width="2" height="2" />
          <rect x="4" y="5" width="4" height="2" fill="#0B1020" />
          <rect x="5" y="5" width="2" height="2" fill="#FFE3A0" />
        </>
      );

    case 'super':
      // Crisp pixel bolt
      return (
        <>
          <rect x="6" y="1" width="3" height="2" />
          <rect x="5" y="2" width="3" height="2" />
          <rect x="4" y="4" width="6" height="2" />
          <rect x="2" y="5" width="5" height="1" />
          <rect x="5" y="6" width="3" height="2" />
          <rect x="4" y="8" width="3" height="2" />
          <rect x="3" y="9" width="2" height="2" />
          <rect x="6" y="2" width="1" height="2" fill="#FFFFFF" opacity="0.6" />
        </>
      );

    case 'stat':
      // Pixel armored shield
      return (
        <>
          <rect x="2" y="1" width="8" height="2" />
          <rect x="1" y="2" width="10" height="4" />
          <rect x="2" y="6" width="8" height="2" />
          <rect x="3" y="8" width="6" height="1" />
          <rect x="4" y="9" width="4" height="1" />
          <rect x="5" y="10" width="2" height="1" />
          <rect x="3" y="2" width="2" height="2" fill="#FFFFFF" opacity="0.35" />
        </>
      );

    case 'shield':
      // Pixel reinforced shield with bright core diamond
      return (
        <>
          <rect x="2" y="1" width="8" height="2" />
          <rect x="1" y="2" width="10" height="4" />
          <rect x="2" y="6" width="8" height="2" />
          <rect x="3" y="8" width="6" height="1" />
          <rect x="4" y="9" width="4" height="1" />
          <rect x="5" y="10" width="2" height="1" />
          <rect x="5" y="3" width="2" height="4" fill="#0B1020" />
          <rect x="4" y="4" width="4" height="2" fill="#0B1020" />
          <rect x="5" y="4" width="2" height="2" fill="#FFFFFF" opacity="0.9" />
        </>
      );
  }
}
