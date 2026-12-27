import type { ClassId } from './classes';
import {
  COMPILER_ANCHOR_X,
  COMPILER_ORIGIN_Y,
  COMPILER_PIXEL_SCALE,
  getCompilerArmedFrame,
} from './compilerSprites';
import type { ArenaRect } from './engineTypesFallback';
import {
  FIREWALL_FRAME_H,
  FIREWALL_GROUND_OFFSET_PX,
  FIREWALL_PIXEL_SCALE,
  FIREWALL_VIEW_BODY_ANCHOR_X,
  getFirewallFrame,
} from './firewallSprites';
import {
  COMPOSITE_WALK_CONFIG,
  GLITCH_FRAME_H,
  GLITCH_GROUND_OFFSET_PX,
  GLITCH_ORIGIN_Y,
  GLITCH_PIXEL_SCALE,
  drawGlitchLegSeamDebug,
  getGlitchCompositeWalkFrame,
  resolveGlitchFrame,
  selectViewWithHysteresis,
} from './glitchSprites';
import {
  CONDUIT_HOVER_CONFIG,
  computeConduitHoverOffsets,
  drawConduitHoverDebug,
  drawConduitHoverEmbers,
  drawConduitHoverSprite,
  getHeroPoseBundle,
  HERO_PIXEL_SCALE,
  HERO_VIEW_BODY_ANCHOR_X,
  HERO_VIEW_MUZZLE,
  type HeroView,
} from './heroSprites';
import {
  drawHubSceneryProp,
  ensureHubEnvironment,
  renderHubEnvironmentBase,
  type HubSceneryProp,
} from './hubEnvironment';
import {
  buildHubLayout,
  findClosestHubInteractable,
  type HubInteractableInstance,
  type HubRect,
} from './hubObjects';
import {
  drawCollections,
  drawDoor,
  drawHubActivePrompt,
  drawHubMinimap,
  drawTetherPortal,
  drawUpgradesTerminal,
} from './hubRenderer';

const HUB_PLAYER_RADIUS = 16;
const HUB_MOVE_SPEED = 225;

export interface HubState {
  playerX: number;
  playerY: number;
  vx: number;
  vy: number;
  view: HeroView;
  facingDir: 1 | -1;
  stridePhase: number;
  walkDist: number;
  worldTime: number;
  initialized: boolean;
  items: HubInteractableInstance[];
  sceneryColliders: HubRect[];
  activeInteractable: HubInteractableInstance | null;
  portalWasInRange: boolean;
  portalChargeTimer: number;
}

export function createHubState(): HubState {
  return {
    playerX: 0,
    playerY: 0,
    vx: 0,
    vy: 0,
    view: 'front',
    facingDir: 1,
    stridePhase: 0,
    walkDist: 0,
    worldTime: 0,
    initialized: false,
    items: [],
    sceneryColliders: [],
    activeInteractable: null,
    portalWasInRange: false,
    portalChargeTimer: 0,
  };
}

export function syncHubArena(state: HubState, arena: ArenaRect): void {
  state.items = buildHubLayout(arena);
  if (!state.initialized) {
    resetHubPlayerPosition(state, arena);
    return;
  }
  clampHubPlayer(state, arena);
  state.activeInteractable = findClosestHubInteractable(state.items, state.playerX, state.playerY);
  state.portalWasInRange = state.activeInteractable?.id === 'tether_portal';
}

export function resetHubPlayerPosition(state: HubState, arena: ArenaRect): void {
  state.items = buildHubLayout(arena);
  const portal = state.items.find((i) => i.id === 'tether_portal');
  const minFrontY = portal
    ? portal.rect.y + portal.rect.h + HUB_PLAYER_RADIUS + 24
    : Math.round(arena.y + 154);
  state.playerX = Math.round(arena.x + arena.w / 2);
  state.playerY = Math.max(minFrontY, Math.round(arena.y + arena.h * 0.56));
  state.vx = 0;
  state.vy = 0;
  state.view = 'front';
  state.facingDir = 1;
  state.initialized = true;
  clampHubPlayer(state, arena);
  state.activeInteractable = findClosestHubInteractable(state.items, state.playerX, state.playerY);
  state.portalWasInRange = state.activeInteractable?.id === 'tether_portal';
  state.portalChargeTimer = 0;
}

function resolveCircleRectPush(
  px: number,
  py: number,
  radius: number,
  rect: HubRect
): { x: number; y: number } {
  const nearestX = Math.max(rect.x, Math.min(px, rect.x + rect.w));
  const nearestY = Math.max(rect.y, Math.min(py, rect.y + rect.h));
  const dx = px - nearestX;
  const dy = py - nearestY;
  const distSq = dx * dx + dy * dy;

  if (distSq >= radius * radius) {
    return { x: px, y: py };
  }

  if (distSq > 0.0001) {
    const dist = Math.sqrt(distSq);
    const push = radius - dist;
    return {
      x: px + (dx / dist) * push,
      y: py + (dy / dist) * push,
    };
  }

  // Fallback when circle center is strictly inside the rectangle
  const pushLeft = Math.abs(px - rect.x);
  const pushRight = Math.abs(rect.x + rect.w - px);
  const pushTop = Math.abs(py - rect.y);
  const pushBottom = Math.abs(rect.y + rect.h - py);
  const minPush = Math.min(pushLeft, pushRight, pushTop, pushBottom);
  if (minPush === pushLeft) return { x: rect.x - radius, y: py };
  if (minPush === pushRight) return { x: rect.x + rect.w + radius, y: py };
  if (minPush === pushTop) return { x: px, y: rect.y - radius };
  return { x: px, y: rect.y + rect.h + radius };
}

function clampHubPlayer(state: HubState, arena: ArenaRect): void {
  const margin = HUB_PLAYER_RADIUS + 4;
  state.playerX = Math.max(arena.x + margin, Math.min(arena.x + arena.w - margin, state.playerX));
  state.playerY = Math.max(arena.y + margin, Math.min(arena.y + arena.h - margin, state.playerY));

  for (const item of state.items) {
    const pushed = resolveCircleRectPush(state.playerX, state.playerY, HUB_PLAYER_RADIUS, item.rect);
    state.playerX = pushed.x;
    state.playerY = pushed.y;
  }

  for (const col of state.sceneryColliders) {
    const pushed = resolveCircleRectPush(state.playerX, state.playerY, HUB_PLAYER_RADIUS, col);
    state.playerX = pushed.x;
    state.playerY = pushed.y;
  }

  state.playerX = Math.max(arena.x + margin, Math.min(arena.x + arena.w - margin, state.playerX));
  state.playerY = Math.max(arena.y + margin, Math.min(arena.y + arena.h - margin, state.playerY));
}

export function updateHubScene(
  state: HubState,
  dt: number,
  arena: ArenaRect,
  moveX: number,
  moveY: number,
  frozen: boolean
): void {
  state.worldTime += dt;
  state.items = buildHubLayout(arena);

  if (state.portalChargeTimer > 0) {
    state.portalChargeTimer = Math.max(0, state.portalChargeTimer - dt);
  }

  if (frozen) {
    state.vx = 0;
    state.vy = 0;
    state.activeInteractable = findClosestHubInteractable(state.items, state.playerX, state.playerY);
    return;
  }

  const len = Math.hypot(moveX, moveY);
  const nx = len > 0.01 ? moveX / Math.max(1, len) : 0;
  const ny = len > 0.01 ? moveY / Math.max(1, len) : 0;

  state.vx = nx * HUB_MOVE_SPEED;
  state.vy = ny * HUB_MOVE_SPEED;

  if (len > 0.01) {
    state.playerX += state.vx * dt;
    state.playerY += state.vy * dt;
    const step = Math.hypot(state.vx * dt, state.vy * dt);
    state.walkDist += step;
    state.stridePhase += dt * 11.5;

    // Match front/side/back view conventions used in runs with 25% hysteresis
    state.view = selectViewWithHysteresis(state.view, nx, ny, 1.25);
    if (Math.abs(nx) > 0.15) {
      state.facingDir = nx >= 0 ? 1 : -1;
    }
  }

  clampHubPlayer(state, arena);
  state.activeInteractable = findClosestHubInteractable(state.items, state.playerX, state.playerY);

  const inPortalRange = state.activeInteractable?.id === 'tether_portal';
  if (inPortalRange && !state.portalWasInRange) {
    state.portalChargeTimer = 0.24; // 3 stepped frames at 0.08s each
  }
  state.portalWasInRange = inPortalRange;
}

/**
 * Draws the currently selected class sprite inside the Hub with zero weapon FX,
 * zero dash trails, zero ability rings, and pixel-snapped positioning.
 */
function drawHubPlayerSprite(
  ctx: CanvasRenderingContext2D,
  state: HubState,
  classId: ClassId,
  devLegSeamDebug = false
): void {
  const px = Math.round(state.playerX);
  const py = Math.round(state.playerY);
  const speed = Math.hypot(state.vx, state.vy);
  const isMoving = speed > 16;
  const moveFactor = Math.min(1, speed / HUB_MOVE_SPEED);
  const bobLift = moveFactor * Math.abs(Math.sin(state.stridePhase)) * 3.0;
  const idleBreath = Math.sin(state.worldTime * 3.2) * (1 - moveFactor) * 1.0;

  ctx.save();
  ctx.translate(px, py);
  ctx.imageSmoothingEnabled = false;
  ctx.shadowBlur = 0;

  // Ground contact shadow (crisp pixel rect/stepped shadow; smaller/lighter while Conduit hovers)
  const isConduitHover = classId === 'conduit' && isMoving;
  if (isConduitHover) {
    ctx.fillStyle = 'rgba(2, 6, 18, 0.36)';
    ctx.fillRect(-11, 12, 22, 4);
    ctx.fillRect(-7, 16, 14, 2);
  } else {
    ctx.fillStyle = 'rgba(2, 6, 18, 0.56)';
    ctx.fillRect(-14, 12, 28, 4);
    ctx.fillRect(-10, 16, 20, 2);
  }

  if (classId === 'firewall') {
    const fwView: HeroView =
      isMoving && state.view !== 'back' ? 'side' : state.view;
    const flipX: 1 | -1 = fwView === 'back' ? 1 : state.facingDir;
    const bundle = getFirewallFrame({
      view: fwView,
      moving: isMoving,
      idlePhase: state.worldTime,
      stridePhase: state.stridePhase,
      shieldUp: false,
      slamFrame: null,
    });
    if (bundle.sprite) {
      const scale = FIREWALL_PIXEL_SCALE;
      const drawW = bundle.sprite.width * scale;
      const drawH = bundle.sprite.height * scale;
      const drawX = -FIREWALL_VIEW_BODY_ANCHOR_X[fwView] * scale;
      const drawY = -(FIREWALL_FRAME_H - FIREWALL_GROUND_OFFSET_PX - 8) * scale;
      ctx.save();
      ctx.translate(0, Math.round(-bobLift * 0.65));
      ctx.scale(flipX, 1);
      ctx.drawImage(bundle.sprite, drawX, drawY, drawW, drawH);
      ctx.restore();
    }
  } else if (classId === 'glitch') {
    const scale = GLITCH_PIXEL_SCALE;
    const glView: HeroView = state.view;
    const flipX: 1 | -1 = glView === 'back' ? 1 : state.facingDir;
    const composite = isMoving
      ? getGlitchCompositeWalkFrame('rifle', glView, state.walkDist)
      : null;

    let debugBobArtPx = 0;
    if (composite && composite.legs.sprite && composite.upper.sprite) {
      debugBobArtPx = composite.upperBobArtPx;
      // 1. Leg layer (planted — no bob)
      ctx.save();
      ctx.scale(flipX, 1);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(
        composite.legs.sprite,
        Math.round(-composite.legAnchorX * scale),
        Math.round((composite.hipLineRow - composite.originY) * scale),
        composite.legs.sprite.width * scale,
        composite.legs.sprite.height * scale
      );
      ctx.restore();

      // 2. Cropped upper-body layer (with Up-frame -1 art px bob)
      ctx.save();
      ctx.translate(0, Math.round(composite.upperBobArtPx * scale));
      ctx.scale(flipX, 1);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(
        composite.upper.sprite,
        Math.round(-composite.anchorX * scale),
        Math.round(-composite.originY * scale),
        composite.upper.sprite.width * scale,
        composite.upper.sprite.height * scale
      );
      ctx.restore();
    } else {
      const fallbackView: HeroView =
        isMoving && state.view !== 'back' ? 'side' : state.view;
      const fallbackFlipX: 1 | -1 = fallbackView === 'back' ? 1 : state.facingDir;
      const resolved = resolveGlitchFrame({
        view: fallbackView,
        moving: isMoving,
        idlePhase: state.worldTime,
        walkDist: state.walkDist,
        lungeFrame: null,
      });
      if (resolved.bundle.sprite) {
        const drawW = resolved.bundle.sprite.width * scale;
        const drawH = resolved.bundle.sprite.height * scale;
        const drawX = Math.round(-resolved.anchorX * scale);
        const drawY = Math.round(-(GLITCH_FRAME_H - GLITCH_GROUND_OFFSET_PX - 8) * scale);
        ctx.save();
        ctx.scale(fallbackFlipX, 1);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(resolved.bundle.sprite, drawX, drawY, drawW, drawH);
        ctx.restore();
      }
    }

    if (devLegSeamDebug) {
      drawGlitchLegSeamDebug(
        ctx,
        COMPOSITE_WALK_CONFIG.glitch.hipLineRow,
        GLITCH_ORIGIN_Y,
        scale,
        debugBobArtPx
      );
    }
  } else if (classId === 'compiler') {
    const flipX: 1 | -1 = state.view === 'back' ? 1 : state.facingDir;
    const armed = getCompilerArmedFrame('rifle', state.view);
    if (armed.bundle.sprite) {
      const scale = COMPILER_PIXEL_SCALE;
      const drawW = armed.bundle.sprite.width * scale;
      const drawH = armed.bundle.sprite.height * scale;
      const drawX = -COMPILER_ANCHOR_X * scale;
      const drawY = -COMPILER_ORIGIN_Y * scale;
      ctx.save();
      ctx.translate(0, Math.round(-bobLift + idleBreath));
      ctx.scale(flipX, 1);
      ctx.drawImage(armed.bundle.sprite, drawX, drawY, drawW, drawH);
      ctx.restore();
    }
  } else {
    const flipX: 1 | -1 = state.view === 'back' ? 1 : state.facingDir;
    const bundle = getHeroPoseBundle('rifle', state.view);
    const hover = computeConduitHoverOffsets(
      state.worldTime,
      isMoving,
      false,
      state.view,
      state.vx
    );
    const tx = hover.leanWorldX;
    const ty = hover.hoverWorldY;

    drawConduitHoverEmbers(ctx, state.worldTime, hover.isHovering);

    let debugMuzzleX: number | null = null;
    let debugMuzzleY: number | null = null;
    if (bundle.sprite) {
      const scale = HERO_PIXEL_SCALE;
      const drawW = bundle.sprite.width * scale;
      const drawH = bundle.sprite.height * scale;
      const drawX = -HERO_VIEW_BODY_ANCHOR_X[state.view] * scale;
      const drawY = -24 * scale;
      ctx.save();
      ctx.translate(tx, ty);
      ctx.scale(flipX, 1);
      ctx.imageSmoothingEnabled = false;
      ctx.shadowBlur = 0;
      drawConduitHoverSprite(
        ctx,
        bundle.sprite,
        drawX,
        drawY,
        scale,
        state.view,
        state.worldTime,
        isMoving
      );
      ctx.restore();

      const muzzleAnchor = HERO_VIEW_MUZZLE[state.view].rifle;
      const lx = drawX + drawW * (0.5 + muzzleAnchor.xFrac);
      const ly = drawY + drawH * (0.5 + muzzleAnchor.yFrac);
      debugMuzzleX = tx + lx * flipX;
      debugMuzzleY = ty + ly;
    }

    if (devLegSeamDebug) {
      drawConduitHoverDebug(
        ctx,
        CONDUIT_HOVER_CONFIG.BELT_ROW[state.view],
        CONDUIT_HOVER_CONFIG.BOOT_TOP_ROW[state.view],
        HERO_PIXEL_SCALE,
        tx,
        ty,
        debugMuzzleX,
        debugMuzzleY
      );
    }
  }

  ctx.restore();
}

interface HubSortEntry {
  sortY: number;
  kind: 'prop' | 'interactable' | 'player';
  prop?: HubSceneryProp;
  item?: HubInteractableInstance;
}

// Reused across frames to avoid per-frame allocations
const hubSortList: HubSortEntry[] = [];

export function renderHubScene(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  viewH: number,
  arena: ArenaRect,
  state: HubState,
  classId: ClassId,
  gamepadConnected: boolean,
  topAnchorY?: number,
  devLegSeamDebug = false
): void {
  const activeId = state.activeInteractable?.id ?? null;
  ctx.imageSmoothingEnabled = false;

  // Bake once on first frame or resize; reuse cached offscreen canvases thereafter
  const env = ensureHubEnvironment(viewW, viewH, arena, state.items);
  state.sceneryColliders = env.colliders;

  // 1. Floor + salvaged walls + decals + bronze/copper cables + animated pulses + under-entity decor
  renderHubEnvironmentBase(ctx, env, state.worldTime);
  // Re-assert nearest-neighbor after renderHubEnvironmentBase's ctx.restore()
  ctx.imageSmoothingEnabled = false;

  // 2. Build zero-alloc Y-sort queue: tall props + existing interactables + player
  hubSortList.length = 0;

  for (let i = 0; i < env.props.length; i++) {
    const prop = env.props[i];
    if (prop.underEntities) continue;
    hubSortList.push({
      sortY: prop.sortY,
      kind: 'prop',
      prop,
    });
  }

  for (let i = 0; i < state.items.length; i++) {
    const item = state.items[i];
    hubSortList.push({
      sortY: item.kind === 'door' ? arena.y - 10 : item.rect.y + item.rect.h,
      kind: 'interactable',
      item,
    });
  }

  hubSortList.push({
    sortY: Math.round(state.playerY) + 14,
    kind: 'player',
  });

  hubSortList.sort((a, b) => a.sortY - b.sortY);

  // 3. Draw sorted entities using untouched existing hubRenderer functions
  for (let i = 0; i < hubSortList.length; i++) {
    const entry = hubSortList[i];
    ctx.imageSmoothingEnabled = false;
    if (entry.kind === 'prop' && entry.prop) {
      drawHubSceneryProp(ctx, entry.prop, state.worldTime);
    } else if (entry.kind === 'interactable' && entry.item) {
      const item = entry.item;
      const isActive = item.id === activeId;
      switch (item.kind) {
        case 'tether_portal': {
          const chargeFrame =
            state.portalChargeTimer > 0
              ? Math.min(2, Math.floor((0.24 - state.portalChargeTimer) / 0.08))
              : null;
          drawTetherPortal(ctx, item, isActive, state.worldTime, chargeFrame);
          break;
        }
        case 'collections':
          drawCollections(ctx, item, isActive, state.worldTime);
          break;
        case 'upgrades':
          drawUpgradesTerminal(ctx, item, isActive, state.worldTime);
          break;
        case 'door':
          drawDoor(ctx, item, isActive, state.worldTime);
          break;
      }
    } else if (entry.kind === 'player') {
      drawHubPlayerSprite(ctx, state, classId, devLegSeamDebug);
    }
  }

  // 4. Floating label/prompt for the single active closest interactable
  drawHubActivePrompt(ctx, state.activeInteractable, gamepadConnected);

  // 5. Hub minimap in top-right (untouched)
  drawHubMinimap(ctx, viewW, arena, state.playerX, state.playerY, state.items, activeId, topAnchorY);
}
