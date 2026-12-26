import type { CSSProperties } from 'react';

export type PixelIconName =
  | 'arrow-left'
  | 'arrow-up'
  | 'award'
  | 'book'
  | 'check'
  | 'chevron-down'
  | 'chevron-up'
  | 'coins'
  | 'compass'
  | 'flame'
  | 'gamepad'
  | 'gem'
  | 'heart'
  | 'heart-pulse'
  | 'lock'
  | 'lock-open'
  | 'logout'
  | 'package'
  | 'pause'
  | 'play'
  | 'refresh'
  | 'rotate-ccw'
  | 'rotate-cw'
  | 'settings'
  | 'shield'
  | 'shield-check'
  | 'sparkles'
  | 'swords'
  | 'trash'
  | 'volume-on'
  | 'volume-off'
  | 'wind'
  | 'zap';

interface PixelIconProps {
  name: PixelIconName;
  className?: string;
  style?: CSSProperties;
  'aria-hidden'?: boolean;
}

/**
 * Crisp 12x12 integer-grid pixel-art UI icons matching the game's 2x pixel-art style.
 * Uses only <rect> primitives with shapeRendering="crispEdges" (no smooth vector paths).
 */
export function PixelIcon({
  name,
  className = 'h-4 w-4',
  style,
  'aria-hidden': ariaHidden = true,
}: PixelIconProps) {
  return (
    <svg
      viewBox="0 0 12 12"
      fill="currentColor"
      shapeRendering="crispEdges"
      className={`shrink-0 ${className}`}
      style={style}
      aria-hidden={ariaHidden}
    >
      {renderPixelGlyph(name)}
    </svg>
  );
}

function renderPixelGlyph(name: PixelIconName) {
  switch (name) {
    case 'arrow-left':
      return (
        <>
          <rect x="5" y="2" width="1" height="2" />
          <rect x="4" y="3" width="1" height="2" />
          <rect x="3" y="4" width="1" height="4" />
          <rect x="2" y="5" width="8" height="2" />
          <rect x="4" y="7" width="1" height="2" />
          <rect x="5" y="8" width="1" height="2" />
        </>
      );

    case 'arrow-up':
      return (
        <>
          <rect x="3" y="1" width="6" height="1" />
          <rect x="2" y="2" width="1" height="1" />
          <rect x="9" y="2" width="1" height="1" />
          <rect x="1" y="3" width="1" height="6" />
          <rect x="10" y="3" width="1" height="6" />
          <rect x="2" y="9" width="1" height="1" />
          <rect x="9" y="9" width="1" height="1" />
          <rect x="3" y="10" width="6" height="1" />
          <rect x="5" y="3" width="2" height="6" />
          <rect x="4" y="4" width="4" height="2" />
          <rect x="3" y="5" width="1" height="1" />
          <rect x="8" y="5" width="1" height="1" />
        </>
      );

    case 'award':
      return (
        <>
          <rect x="4" y="1" width="4" height="1" />
          <rect x="3" y="2" width="1" height="4" />
          <rect x="8" y="2" width="1" height="4" />
          <rect x="4" y="6" width="4" height="1" />
          <rect x="5" y="3" width="2" height="2" />
          <rect x="3" y="7" width="2" height="4" />
          <rect x="7" y="7" width="2" height="4" />
          <rect x="4" y="10" width="1" height="1" opacity="0" />
          <rect x="5" y="7" width="2" height="1" />
        </>
      );

    case 'book':
      return (
        <>
          <rect x="1" y="2" width="4" height="1" />
          <rect x="7" y="2" width="4" height="1" />
          <rect x="1" y="2" width="1" height="8" />
          <rect x="10" y="2" width="1" height="8" />
          <rect x="5" y="3" width="2" height="7" />
          <rect x="2" y="9" width="3" height="1" />
          <rect x="7" y="9" width="3" height="1" />
          <rect x="3" y="4" width="1" height="1" />
          <rect x="3" y="6" width="1" height="1" />
          <rect x="8" y="4" width="1" height="1" />
          <rect x="8" y="6" width="1" height="1" />
        </>
      );

    case 'check':
      return (
        <>
          <rect x="9" y="2" width="2" height="2" />
          <rect x="8" y="3" width="1" height="2" />
          <rect x="7" y="4" width="1" height="2" />
          <rect x="6" y="5" width="1" height="2" />
          <rect x="5" y="6" width="1" height="3" />
          <rect x="4" y="7" width="1" height="2" />
          <rect x="3" y="6" width="1" height="2" />
          <rect x="2" y="5" width="1" height="2" />
          <rect x="1" y="5" width="1" height="1" />
        </>
      );

    case 'chevron-down':
      return (
        <>
          <rect x="1" y="4" width="2" height="1" />
          <rect x="9" y="4" width="2" height="1" />
          <rect x="2" y="5" width="2" height="1" />
          <rect x="8" y="5" width="2" height="1" />
          <rect x="3" y="6" width="2" height="1" />
          <rect x="7" y="6" width="2" height="1" />
          <rect x="4" y="7" width="4" height="1" />
          <rect x="5" y="8" width="2" height="1" />
        </>
      );

    case 'chevron-up':
      return (
        <>
          <rect x="5" y="3" width="2" height="1" />
          <rect x="4" y="4" width="4" height="1" />
          <rect x="3" y="5" width="2" height="1" />
          <rect x="7" y="5" width="2" height="1" />
          <rect x="2" y="6" width="2" height="1" />
          <rect x="8" y="6" width="2" height="1" />
          <rect x="1" y="7" width="2" height="1" />
          <rect x="9" y="7" width="2" height="1" />
        </>
      );

    case 'coins':
      return (
        <>
          <rect x="3" y="1" width="5" height="1" />
          <rect x="2" y="2" width="1" height="3" />
          <rect x="8" y="2" width="1" height="3" />
          <rect x="3" y="5" width="5" height="1" />
          <rect x="4" y="3" width="3" height="1" />
          <rect x="5" y="6" width="5" height="1" />
          <rect x="4" y="7" width="1" height="3" />
          <rect x="10" y="7" width="1" height="3" />
          <rect x="5" y="10" width="5" height="1" />
          <rect x="6" y="8" width="3" height="1" />
        </>
      );

    case 'compass':
      return (
        <>
          <rect x="3" y="1" width="6" height="1" />
          <rect x="2" y="2" width="1" height="1" />
          <rect x="9" y="2" width="1" height="1" />
          <rect x="1" y="3" width="1" height="6" />
          <rect x="10" y="3" width="1" height="6" />
          <rect x="2" y="9" width="1" height="1" />
          <rect x="9" y="9" width="1" height="1" />
          <rect x="3" y="10" width="6" height="1" />
          <rect x="7" y="3" width="2" height="2" />
          <rect x="6" y="4" width="2" height="2" />
          <rect x="4" y="6" width="2" height="2" />
          <rect x="3" y="7" width="2" height="2" />
          <rect x="5" y="5" width="2" height="2" opacity="0.5" />
        </>
      );

    case 'flame':
      return (
        <>
          <rect x="5" y="1" width="2" height="2" />
          <rect x="4" y="2" width="1" height="2" />
          <rect x="7" y="3" width="2" height="2" />
          <rect x="3" y="4" width="1" height="5" />
          <rect x="8" y="4" width="1" height="5" />
          <rect x="2" y="6" width="1" height="3" />
          <rect x="9" y="6" width="1" height="3" />
          <rect x="4" y="4" width="1" height="3" />
          <rect x="5" y="3" width="2" height="3" />
          <rect x="7" y="5" width="1" height="2" />
          <rect x="3" y="9" width="6" height="2" />
          <rect x="5" y="7" width="2" height="2" opacity="0.25" />
        </>
      );

    case 'gamepad':
      return (
        <>
          <rect x="2" y="3" width="8" height="6" />
          <rect x="1" y="4" width="1" height="4" />
          <rect x="10" y="4" width="1" height="4" />
          <rect x="3" y="2" width="2" height="1" />
          <rect x="7" y="2" width="2" height="1" />
          <rect x="3" y="5" width="2" height="2" fill="#0B1020" />
          <rect x="8" y="4" width="1" height="1" fill="#0B1020" />
          <rect x="7" y="5" width="1" height="1" fill="#0B1020" />
          <rect x="9" y="5" width="1" height="1" fill="#0B1020" />
          <rect x="8" y="6" width="1" height="1" fill="#0B1020" />
        </>
      );

    case 'gem':
      // Matches the game's pale cyan-white pickup crystal silhouette
      return (
        <>
          <rect x="5" y="1" width="2" height="2" />
          <rect x="4" y="2" width="4" height="2" />
          <rect x="3" y="4" width="6" height="4" />
          <rect x="4" y="8" width="4" height="2" />
          <rect x="5" y="9" width="2" height="2" />
          <rect x="4" y="4" width="1" height="2" fill="#FFFFFF" opacity="0.65" />
          <rect x="5" y="3" width="1" height="1" fill="#FFFFFF" opacity="0.75" />
        </>
      );

    case 'heart':
      return (
        <>
          <rect x="2" y="2" width="3" height="1" />
          <rect x="7" y="2" width="3" height="1" />
          <rect x="1" y="3" width="10" height="3" />
          <rect x="2" y="6" width="8" height="2" />
          <rect x="3" y="8" width="6" height="1" />
          <rect x="4" y="9" width="4" height="1" />
          <rect x="5" y="10" width="2" height="1" />
          <rect x="2" y="3" width="1" height="1" fill="#FFFFFF" opacity="0.45" />
        </>
      );

    case 'heart-pulse':
      return (
        <>
          <rect x="2" y="2" width="3" height="1" />
          <rect x="7" y="2" width="3" height="1" />
          <rect x="1" y="3" width="1" height="3" />
          <rect x="10" y="3" width="1" height="3" />
          <rect x="5" y="3" width="2" height="1" />
          <rect x="2" y="6" width="1" height="2" />
          <rect x="9" y="6" width="1" height="2" />
          <rect x="3" y="8" width="2" height="1" />
          <rect x="7" y="8" width="2" height="1" />
          <rect x="5" y="9" width="2" height="1" />
          <rect x="2" y="5" width="3" height="1" />
          <rect x="4" y="4" width="1" height="1" />
          <rect x="5" y="4" width="1" height="4" />
          <rect x="6" y="5" width="1" height="2" />
          <rect x="7" y="5" width="3" height="1" />
        </>
      );

    case 'lock':
      return (
        <>
          <rect x="4" y="1" width="4" height="1" />
          <rect x="3" y="2" width="1" height="3" />
          <rect x="8" y="2" width="1" height="3" />
          <rect x="2" y="5" width="8" height="6" />
          <rect x="5" y="7" width="2" height="2" fill="#0B1020" />
        </>
      );

    case 'lock-open':
      return (
        <>
          <rect x="5" y="1" width="4" height="1" />
          <rect x="8" y="2" width="1" height="3" />
          <rect x="4" y="2" width="1" height="2" />
          <rect x="2" y="5" width="8" height="6" />
          <rect x="5" y="7" width="2" height="2" fill="#0B1020" />
        </>
      );

    case 'logout':
      return (
        <>
          <rect x="2" y="1" width="4" height="1" />
          <rect x="1" y="2" width="1" height="8" />
          <rect x="2" y="10" width="4" height="1" />
          <rect x="4" y="5" width="6" height="2" />
          <rect x="7" y="3" width="1" height="6" />
          <rect x="8" y="4" width="1" height="4" />
        </>
      );

    case 'package':
      return (
        <>
          <rect x="4" y="1" width="4" height="1" />
          <rect x="2" y="2" width="2" height="1" />
          <rect x="8" y="2" width="2" height="1" />
          <rect x="1" y="3" width="10" height="2" />
          <rect x="1" y="5" width="1" height="4" />
          <rect x="10" y="5" width="1" height="4" />
          <rect x="5" y="5" width="2" height="5" />
          <rect x="2" y="9" width="8" height="1" />
          <rect x="4" y="10" width="4" height="1" />
          <rect x="2" y="5" width="3" height="1" opacity="0.5" />
          <rect x="7" y="5" width="3" height="1" opacity="0.5" />
        </>
      );

    case 'pause':
      return (
        <>
          <rect x="2" y="2" width="3" height="8" />
          <rect x="7" y="2" width="3" height="8" />
        </>
      );

    case 'play':
      return (
        <>
          <rect x="2" y="1" width="2" height="10" />
          <rect x="4" y="2" width="2" height="8" />
          <rect x="6" y="3" width="2" height="6" />
          <rect x="8" y="4" width="2" height="4" />
          <rect x="10" y="5" width="1" height="2" />
        </>
      );

    case 'refresh':
    case 'rotate-cw':
      return (
        <>
          <rect x="3" y="2" width="6" height="1" />
          <rect x="2" y="3" width="1" height="6" />
          <rect x="3" y="9" width="5" height="1" />
          <rect x="9" y="3" width="1" height="2" />
          <rect x="8" y="2" width="2" height="2" />
          <rect x="7" y="4" width="4" height="1" />
          <rect x="9" y="7" width="1" height="2" />
          <rect x="8" y="8" width="1" height="1" />
        </>
      );

    case 'rotate-ccw':
      return (
        <>
          <rect x="3" y="2" width="6" height="1" />
          <rect x="9" y="3" width="1" height="6" />
          <rect x="4" y="9" width="5" height="1" />
          <rect x="2" y="3" width="1" height="2" />
          <rect x="2" y="2" width="2" height="2" />
          <rect x="1" y="4" width="4" height="1" />
          <rect x="2" y="7" width="1" height="2" />
          <rect x="3" y="8" width="1" height="1" />
        </>
      );

    case 'settings':
      return (
        <>
          <rect x="5" y="1" width="2" height="2" />
          <rect x="5" y="9" width="2" height="2" />
          <rect x="1" y="5" width="2" height="2" />
          <rect x="9" y="5" width="2" height="2" />
          <rect x="2" y="2" width="2" height="2" />
          <rect x="8" y="2" width="2" height="2" />
          <rect x="2" y="8" width="2" height="2" />
          <rect x="8" y="8" width="2" height="2" />
          <rect x="3" y="3" width="6" height="6" />
          <rect x="5" y="5" width="2" height="2" fill="#0B1020" />
        </>
      );

    case 'shield':
      return (
        <>
          <rect x="2" y="1" width="8" height="2" />
          <rect x="1" y="2" width="10" height="4" />
          <rect x="2" y="6" width="8" height="2" />
          <rect x="3" y="8" width="6" height="1" />
          <rect x="4" y="9" width="4" height="1" />
          <rect x="5" y="10" width="2" height="1" />
          <rect x="3" y="3" width="2" height="2" fill="#0B1020" opacity="0.35" />
        </>
      );

    case 'shield-check':
      return (
        <>
          <rect x="2" y="1" width="8" height="2" />
          <rect x="1" y="2" width="10" height="4" />
          <rect x="2" y="6" width="8" height="2" />
          <rect x="3" y="8" width="6" height="1" />
          <rect x="4" y="9" width="4" height="1" />
          <rect x="5" y="10" width="2" height="1" />
          <rect x="7" y="4" width="1" height="1" fill="#0B1020" />
          <rect x="6" y="5" width="1" height="1" fill="#0B1020" />
          <rect x="5" y="6" width="1" height="1" fill="#0B1020" />
          <rect x="4" y="5" width="1" height="1" fill="#0B1020" />
        </>
      );

    case 'sparkles':
      return (
        <>
          <rect x="5" y="1" width="1" height="9" />
          <rect x="1" y="5" width="9" height="1" />
          <rect x="4" y="3" width="3" height="5" />
          <rect x="3" y="4" width="5" height="3" />
          <rect x="9" y="1" width="1" height="3" />
          <rect x="8" y="2" width="3" height="1" />
          <rect x="2" y="8" width="1" height="2" />
          <rect x="1" y="9" width="3" height="1" />
        </>
      );

    case 'swords':
      return (
        <>
          <rect x="1" y="1" width="2" height="2" />
          <rect x="3" y="3" width="2" height="2" />
          <rect x="5" y="5" width="2" height="2" />
          <rect x="7" y="7" width="2" height="2" />
          <rect x="9" y="1" width="2" height="2" />
          <rect x="7" y="3" width="2" height="2" />
          <rect x="3" y="7" width="2" height="2" />
          <rect x="1" y="9" width="2" height="2" />
          <rect x="9" y="9" width="2" height="2" />
          <rect x="2" y="6" width="2" height="1" />
          <rect x="8" y="6" width="2" height="1" />
        </>
      );

    case 'trash':
      return (
        <>
          <rect x="4" y="1" width="4" height="1" />
          <rect x="1" y="2" width="10" height="1" />
          <rect x="2" y="4" width="8" height="7" />
          <rect x="4" y="5" width="1" height="4" fill="#0B1020" />
          <rect x="7" y="5" width="1" height="4" fill="#0B1020" />
        </>
      );

    case 'volume-on':
      return (
        <>
          <rect x="1" y="4" width="3" height="4" />
          <rect x="4" y="3" width="1" height="6" />
          <rect x="5" y="2" width="1" height="8" />
          <rect x="7" y="4" width="1" height="4" />
          <rect x="8" y="3" width="1" height="1" />
          <rect x="8" y="8" width="1" height="1" />
          <rect x="9" y="2" width="1" height="2" />
          <rect x="10" y="4" width="1" height="4" />
          <rect x="9" y="8" width="1" height="2" />
        </>
      );

    case 'volume-off':
      return (
        <>
          <rect x="1" y="4" width="3" height="4" />
          <rect x="4" y="3" width="1" height="6" />
          <rect x="5" y="2" width="1" height="8" />
          <rect x="7" y="4" width="1" height="1" />
          <rect x="10" y="4" width="1" height="1" />
          <rect x="8" y="5" width="2" height="2" />
          <rect x="7" y="7" width="1" height="1" />
          <rect x="10" y="7" width="1" height="1" />
        </>
      );

    case 'wind':
      return (
        <>
          <rect x="1" y="3" width="7" height="1" />
          <rect x="7" y="2" width="2" height="1" />
          <rect x="1" y="6" width="9" height="1" />
          <rect x="9" y="5" width="2" height="1" />
          <rect x="2" y="9" width="6" height="1" />
          <rect x="7" y="10" width="2" height="1" />
        </>
      );

    case 'zap':
      return (
        <>
          <rect x="6" y="1" width="3" height="2" />
          <rect x="5" y="2" width="3" height="2" />
          <rect x="4" y="4" width="6" height="2" />
          <rect x="2" y="5" width="5" height="1" />
          <rect x="5" y="6" width="3" height="2" />
          <rect x="4" y="8" width="3" height="2" />
          <rect x="3" y="9" width="2" height="2" />
        </>
      );
  }
}
