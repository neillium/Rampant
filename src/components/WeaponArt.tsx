import { useState } from 'react';
import type { WeaponId } from '../game/types';
import { WeaponIcon } from './WeaponIcon';

const WEAPON_ART_STAGE_W = 56;
const WEAPON_ART_STAGE_H = 32;
const WEAPON_ART_NEUTRAL_COLOR = '#B8C2D4';

const WEAPON_IMAGE_MODULES = import.meta.glob<string>(
  '../assets/images/weapons/*.png',
  { eager: true, import: 'default' }
);

function getWeaponImageUrl(weaponId: WeaponId): string | null {
  return WEAPON_IMAGE_MODULES[`../assets/images/weapons/${weaponId}.png`] ?? null;
}

export interface WeaponArtProps {
  weaponId: WeaponId;
  scale?: number;
  className?: string;
}

/**
 * Renders optional pixel-art weapon PNGs from src/assets/images/weapons/{weaponId}.png
 * at integer scale, falling back to the 16x16 WeaponIcon drawn at 3x scale centered on a
 * fixed 56x32 stage without tier-color tinting.
 */
export function WeaponArt({ weaponId, scale = 3, className = '' }: WeaponArtProps) {
  const imgUrl = getWeaponImageUrl(weaponId);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number } | null>(null);

  const intScale = Math.max(1, Math.round(scale));
  const useImage = Boolean(imgUrl) && failedUrl !== imgUrl;
  const fallbackPx = 16 * 3;

  let imgWidth: number | undefined;
  let imgHeight: number | undefined;
  if (naturalSize) {
    let fittedScale = intScale;
    while (
      fittedScale > 1 &&
      (naturalSize.w * fittedScale > WEAPON_ART_STAGE_W ||
        naturalSize.h * fittedScale > WEAPON_ART_STAGE_H)
    ) {
      fittedScale -= 1;
    }
    imgWidth = naturalSize.w * fittedScale;
    imgHeight = naturalSize.h * fittedScale;
  }

  return (
    <div
      className={`relative flex shrink-0 items-center justify-center overflow-visible ${className}`}
      style={{
        width: `${WEAPON_ART_STAGE_W}px`,
        height: `${WEAPON_ART_STAGE_H}px`,
      }}
      aria-hidden="true"
    >
      {useImage && imgUrl ? (
        <img
          src={imgUrl}
          alt=""
          onLoad={(e) => {
            const img = e.currentTarget;
            if (img.naturalWidth > 0 && img.naturalHeight > 0) {
              setNaturalSize({ w: img.naturalWidth, h: img.naturalHeight });
            }
          }}
          onError={() => setFailedUrl(imgUrl)}
          className="px-pixelated block select-none"
          style={{
            imageRendering: 'pixelated',
            width: imgWidth ? `${imgWidth}px` : undefined,
            height: imgHeight ? `${imgHeight}px` : undefined,
            maxWidth: `${WEAPON_ART_STAGE_W}px`,
            maxHeight: `${WEAPON_ART_STAGE_H}px`,
            objectFit: 'contain',
          }}
        />
      ) : (
        <div
          className="flex shrink-0 items-center justify-center"
          style={{
            width: `${fallbackPx}px`,
            height: `${fallbackPx}px`,
          }}
        >
          <WeaponIcon
            weaponId={weaponId}
            className="h-full w-full"
            color={WEAPON_ART_NEUTRAL_COLOR}
          />
        </div>
      )}
    </div>
  );
}
