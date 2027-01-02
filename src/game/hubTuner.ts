/**
 * Blind Spot Hub NPC: the Tuner.
 *
 * Uses the exact four provided 44x40 idle PNG sprites untouched with image smoothing off,
 * drawn at HERO_PIXEL_SCALE (matching the player sprite), with a small ground shadow,
 * a subtle 1-pixel breathing bob, solid collision, proper Y-sorting, and proximity facing.
 */

import type { ArenaRect } from './engineTypesFallback';
import { HERO_PIXEL_SCALE } from './heroSprites';
import type { HubInteractableInstance, HubRect } from './hubObjects';

export type TunerFacing = 'front' | 'back' | 'left' | 'right';

export const TUNER_CANVAS_W = 44;
export const TUNER_CANVAS_H = 40;
export const TUNER_SCALE = HERO_PIXEL_SCALE;
export const TUNER_LOOK_RADIUS = 132;

const TUNER_IDLE_URLS: Record<TunerFacing, string> = {
  front: '/assets/aistudio/tuner_idle_front_1225f297.png',
  back: '/assets/aistudio/tuner_idle_back_71d6031e.png',
  left: '/assets/aistudio/tuner_idle_left_e876facc.png',
  right: '/assets/aistudio/tuner_idle_right_057fe5eb.png',
};

const tunerImages: Partial<Record<TunerFacing, HTMLImageElement>> = {};

function getTunerImage(facing: TunerFacing): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null;
  let img = tunerImages[facing];
  if (!img) {
    img = new Image();
    img.src = TUNER_IDLE_URLS[facing];
    tunerImages[facing] = img;
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}

/** Kick off preloading all four Tuner idle sprites early. */
export function preloadTunerSprites(): void {
  getTunerImage('front');
  getTunerImage('back');
  getTunerImage('left');
  getTunerImage('right');
}

export interface HubTunerPlacement {
  /** World X center of the Tuner's feet (integer CSS px). */
  footX: number;
  /** World Y bottom edge of the Tuner's feet (integer CSS px, used for Y-sorting). */
  footY: number;
  /** Solid collision box at the Tuner's boots/lower body. */
  collider: HubRect;
}

/**
 * Places the Tuner standing near the Tether Portal on its east side,
 * clear of the portal ring, the Upgrades terminal, all doors, and player spawn.
 */
export function getHubTunerPlacement(
  arena: ArenaRect,
  items: readonly HubInteractableInstance[]
): HubTunerPlacement | null {
  const portal = items.find((i) => i.id === 'tether_portal');
  if (!portal) return null;
  const upgrades = items.find((i) => i.id === 'upgrades');

  const portalRight = portal.rect.x + portal.rect.w;
  const baseFootX = portalRight + 40;
  const maxClearX = upgrades ? upgrades.rect.x - 38 : Math.round(arena.x + arena.w - 48);
  const footX = Math.round(Math.max(portalRight + 24, Math.min(baseFootX, maxClearX)));
  const tightGap = upgrades ? upgrades.rect.x - portalRight < 88 : false;
  const footY = Math.round(
    tightGap && upgrades
      ? Math.max(portal.rect.y + portal.rect.h - 4, upgrades.rect.y + upgrades.rect.h + 30)
      : portal.rect.y + portal.rect.h - 8
  );

  const collider: HubRect = {
    x: footX - 18,
    y: footY - 22,
    w: 36,
    h: 22,
  };

  return { footX, footY, collider };
}

export function resolveTunerFacing(
  placement: HubTunerPlacement,
  playerX: number,
  playerY: number
): TunerFacing {
  const dx = playerX - placement.footX;
  const dy = playerY - (placement.footY - 10);
  const dist = Math.hypot(dx, dy);
  if (dist > TUNER_LOOK_RADIUS) return 'front';

  if (Math.abs(dx) > Math.abs(dy) * 1.1) {
    return dx >= 0 ? 'right' : 'left';
  }
  return dy >= 0 ? 'front' : 'back';
}

export function drawHubTuner(
  ctx: CanvasRenderingContext2D,
  placement: HubTunerPlacement,
  playerX: number,
  playerY: number,
  worldTime: number,
  reducedMotion = false
): void {
  const facing = resolveTunerFacing(placement, playerX, playerY);
  const img = getTunerImage(facing) ?? getTunerImage('front');
  if (!img) return;

  const drawW = TUNER_CANVAS_W * TUNER_SCALE;
  const drawH = TUNER_CANVAS_H * TUNER_SCALE;
  const bobY = reducedMotion ? 0 : Math.sin(worldTime * 2.0) > 0.25 ? -1 : 0;
  const drawX = Math.round(placement.footX - drawW / 2);
  const drawY = Math.round(placement.footY - drawH + bobY);

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.shadowBlur = 0;

  // Small crisp ground contact shadow under his boots (matches player shadow style)
  ctx.fillStyle = 'rgba(2, 6, 18, 0.54)';
  ctx.fillRect(placement.footX - 18, placement.footY - 4, 36, 4);
  ctx.fillRect(placement.footX - 12, placement.footY, 24, 2);

  // Draw the untouched 44x40 idle PNG at HERO_PIXEL_SCALE with smoothing disabled
  ctx.drawImage(img, drawX, drawY, drawW, drawH);

  ctx.restore();
}

/** Builds a virtual interactable descriptor for talking to the Tuner during hub_intro. */
export function buildHubTunerInteractable(
  placement: HubTunerPlacement
): HubInteractableInstance {
  const drawH = TUNER_CANVAS_H * TUNER_SCALE;
  const cx = placement.footX;
  const cy = placement.footY - 12;
  return {
    id: 'tuner',
    kind: 'tuner',
    label: 'THE TUNER',
    action: 'talk_tuner',
    promptVerb: 'TALK',
    alwaysShowLabel: false,
    interactRadius: 78,
    rect: {
      x: placement.footX - 24,
      y: placement.footY - drawH,
      w: 48,
      h: drawH,
    },
    cx,
    cy,
    color: '#C89D54',
    accentColor: '#F2C97D',
  };
}

/** Draws a small pixel-art objective marker bobbing above a Hub NPC or interactable. */
export function drawHubObjectiveMarker(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  markerY: number,
  worldTime: number,
  reducedMotion = false,
  frameColor = '#C89D54',
  glyphColor = '#FDE68A'
): void {
  const bobY = reducedMotion ? 0 : Math.round(Math.sin(worldTime * 4.2) * 2);
  const mx = Math.round(centerX);
  const my = Math.round(markerY + bobY);

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.shadowBlur = 0;

  // Compact pixel diamond/bang badge (#0B1020 outline, colored frame, bright '!').
  ctx.fillStyle = '#0B1020';
  ctx.fillRect(mx - 7, my - 9, 14, 16);
  ctx.fillRect(mx - 3, my + 7, 6, 2);
  ctx.fillRect(mx - 1, my + 9, 2, 2);

  ctx.fillStyle = frameColor;
  ctx.fillRect(mx - 5, my - 7, 10, 12);
  ctx.fillRect(mx - 2, my + 5, 4, 2);

  ctx.fillStyle = '#070B14';
  ctx.fillRect(mx - 3, my - 5, 6, 8);

  // Bright exclamation bar + dot
  ctx.fillStyle = glyphColor;
  ctx.fillRect(mx - 1, my - 4, 2, 4);
  ctx.fillRect(mx - 1, my + 1, 2, 2);

  ctx.restore();
}

/** Draws a small pixel-art quest marker bobbing above the Tuner during hub_intro. */
export function drawHubTunerMarker(
  ctx: CanvasRenderingContext2D,
  placement: HubTunerPlacement,
  worldTime: number,
  reducedMotion = false
): void {
  const drawH = TUNER_CANVAS_H * TUNER_SCALE;
  drawHubObjectiveMarker(
    ctx,
    placement.footX,
    placement.footY - drawH - 18,
    worldTime,
    reducedMotion,
    '#C89D54',
    '#FDE68A'
  );
}
