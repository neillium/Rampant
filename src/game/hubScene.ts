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
import { ARENA_ART_PIXEL_SIZE } from './arenaRenderer';
import {
  drawHubSceneryProp,
  ensureHubEnvironment,
  getHubAmbientZones,
  renderHubEnvironmentBase,
  type HubSceneryProp,
} from './hubEnvironment';
import {
  drawChorusAtmosphere,
  drawChorusProp,
  ensureChorusEnvironment,
  renderChorusEnvironmentBase,
  type ChorusEnvironmentData,
  type ChorusProp,
} from './chorusRoom';
import {
  drawHarvestAtmosphere,
  drawHarvestProp,
  ensureHarvestEnvironment,
  renderHarvestEnvironmentBase,
  type HarvestEnvironmentData,
  type HarvestProp,
} from './harvestRoom';
import {
  buildChorusRoomLayout,
  buildHarvestRoomLayout,
  buildHubLayout,
  buildHubLayoutForRoom,
  buildMendersRoomLayout,
  findClosestHubInteractable,
  getActiveHubRoomArena,
  getChorusRoomArena,
  getHarvestRoomArena,
  getMendersRoomArena,
  isHubInteractableAllowed,
  type HubInteractableId,
  type HubInteractableInstance,
  type HubRect,
  type HubRoomId,
  type HubTargetTab,
} from './hubObjects';
import type {
  OnboardingFactionRoom,
  OnboardingHubMarkerId,
  OnboardingStep,
} from './meta';
import {
  drawArchiveTerminal,
  drawChorusSpireItem,
  drawCollections,
  drawDoor,
  drawHarvestBenchItem,
  drawHubActivePrompt,
  drawHubInspectQuote,
  drawHubMinimap,
  drawLockers,
  drawMendersBenchItem,
  drawMendersCradleItem,
  drawMotherTetherBase,
  drawMotherTetherPillarAndShard,
  drawTetherPortal,
  drawUpgradesTerminal,
  getHubActivePromptLayout,
  getHubDoorSignBounds,
} from './hubRenderer';
import {
  buildHubTunerInteractable,
  drawHubObjectiveMarker,
  drawHubTuner,
  getHubTunerPlacement,
  preloadTunerSprites,
  type HubTunerPlacement,
} from './hubTuner';
import {
  drawMendersAtmosphere,
  drawMendersDecorProp,
  drawMendersProp,
  ensureMendersEnvironment,
  renderMendersEnvironmentBase,
  type MendersDecorProp,
  type MendersProp,
} from './mendersRoom';

const HUB_PLAYER_RADIUS = 16;
const HUB_MOVE_SPEED = 225;

const HUB_AMBIENT_MAX_PARTICLES = 14;
const HUB_AMBIENT_PX = ARENA_ART_PIXEL_SIZE;
const HUB_PAL_OUTLINE = '#0B1020';
// Med-Bay mint green
const HUB_MED_BRIGHT = '#A8F5CC';
const HUB_MED_MAIN = '#5BD6A0';
const HUB_MED_DIM = '#2E8F6B';
// Bunks cozy ivory & twilight slate
const HUB_BUNK_BRIGHT = '#ECE6D4';
const HUB_BUNK_MID = '#B8B19B';
const HUB_BUNK_DIM = '#6F82A3';
// Mess warm steam, golden sparkle, & purifier water droplet
const HUB_STEAM_BRIGHT = '#ECE6D4';
const HUB_STEAM_MID = '#C7CCD4';
const HUB_STEAM_DIM = '#78808C';
const HUB_SPARKLE_BRIGHT = '#ECC978';
const HUB_SPARKLE_DIM = '#C9A24A';
const HUB_DROP_BRIGHT = '#C0FBFF';
const HUB_DROP_MAIN = '#3FE0E0';
// Workbench brass/amber sparks (no red)
const HUB_SPARK_BRIGHT = '#ECC978';
const HUB_SPARK_MAIN = '#E6B82E';
const HUB_SPARK_TAIL = '#D96828';

export type HubAmbientParticleKind =
  | 'med'
  | 'bunks'
  | 'mess_steam'
  | 'mess_sparkle'
  | 'mess_drop'
  | 'workbench_spark';

export interface HubAmbientParticle {
  kind: HubAmbientParticleKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  swayPhase: number;
  age: number;
  life: number;
}

const HUB_FADE_OUT_DUR = 0.14;
const HUB_FADE_IN_DUR = 0.16;

export interface HubState {
  roomId: HubRoomId;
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
  portalProgress: number;
  ambientParticles: HubAmbientParticle[];
  ambientSpawnTimer: number;
  fadePhase: 'none' | 'out' | 'in';
  fadeTimer: number;
  fadeAlpha: number;
  transitionTargetRoom: HubRoomId | null;
  inspectQuote: string | null;
  inspectQuoteTimer: number;
  onboardingStep: OnboardingStep;
  tunerDialogueActive: boolean;
  visitedFactions: OnboardingFactionRoom[];
  usedHubObjects: OnboardingHubMarkerId[];
  factionDialogueActive: boolean;
}

export function createHubState(): HubState {
  return {
    roomId: 'hub',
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
    portalProgress: 0,
    ambientParticles: [],
    ambientSpawnTimer: 0.08,
    fadePhase: 'none',
    fadeTimer: 0,
    fadeAlpha: 0,
    transitionTargetRoom: null,
    inspectQuote: null,
    inspectQuoteTimer: 0,
    onboardingStep: 'done',
    tunerDialogueActive: false,
    visitedFactions: [],
    usedHubObjects: [],
    factionDialogueActive: false,
  };
}

function findActiveHubInteractableForState(
  state: HubState,
  roomArena: ArenaRect
): HubInteractableInstance | null {
  if (state.onboardingStep === 'hub_intro') {
    if (state.roomId !== 'hub' || state.tunerDialogueActive) return null;
    const tuner = getHubTunerPlacement(roomArena, state.items);
    if (!tuner) return null;
    const tunerItem = buildHubTunerInteractable(tuner);
    return findClosestHubInteractable([tunerItem], state.playerX, state.playerY);
  }
  if (state.onboardingStep === 'faction_tour' && state.factionDialogueActive) {
    return null;
  }
  const allowed = state.items.filter((item) =>
    isHubInteractableAllowed(item, state.onboardingStep)
  );
  if (
    (state.onboardingStep === 'core_terminal' || state.onboardingStep === 'done') &&
    state.roomId === 'hub' &&
    !state.tunerDialogueActive
  ) {
    const tuner = getHubTunerPlacement(roomArena, state.items);
    if (tuner) {
      allowed.push(buildHubTunerInteractable(tuner));
    }
  }
  return findClosestHubInteractable(allowed, state.playerX, state.playerY);
}

export function syncHubArena(state: HubState, arena: ArenaRect): void {
  const roomArena = getActiveHubRoomArena(arena, state.roomId);
  state.items = buildHubLayoutForRoom(state.roomId, roomArena);
  if (!state.initialized) {
    resetHubPlayerPosition(state, arena);
    return;
  }
  clampHubPlayer(state, roomArena);
  state.activeInteractable = findActiveHubInteractableForState(state, roomArena);
  state.portalWasInRange = state.roomId === 'hub' && state.activeInteractable?.id === 'tether_portal';
}

export function resetHubPlayerPosition(state: HubState, arena: ArenaRect): void {
  state.roomId = 'hub';
  state.items = buildHubLayout(arena);
  state.sceneryColliders = [];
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
  state.activeInteractable = findActiveHubInteractableForState(state, arena);
  state.portalWasInRange = state.activeInteractable?.id === 'tether_portal';
  state.portalChargeTimer = 0;
  state.portalProgress = 0;
  state.ambientParticles.length = 0;
  state.ambientSpawnTimer = 0.08;
  state.fadePhase = 'none';
  state.fadeTimer = 0;
  state.fadeAlpha = 0;
  state.transitionTargetRoom = null;
  state.inspectQuote = null;
  state.inspectQuoteTimer = 0;
}

/**
 * Unified interaction handler for Hub & Menders room objects.
 * Returns true if an active object handled the interaction.
 */
export function interactHubObject(
  state: HubState,
  onOpenTab: (tab: HubTargetTab) => void,
  onTalkTuner?: () => void,
  onInspectFaction?: (room: OnboardingFactionRoom) => void,
  onUseHubObject?: (id: HubInteractableId) => void
): boolean {
  if (state.fadePhase === 'out') return false;
  const item = state.activeInteractable;
  if (!item) return false;
  if (!isHubInteractableAllowed(item, state.onboardingStep)) return false;

  if (item.action === 'talk_tuner') {
    if (onTalkTuner) {
      state.inspectQuote = null;
      state.inspectQuoteTimer = 0;
      onTalkTuner();
      return true;
    }
    return false;
  }

  if (state.onboardingStep === 'faction_tour' && onInspectFaction) {
    if (item.id === 'menders_cradle') {
      state.inspectQuote = null;
      state.inspectQuoteTimer = 0;
      onInspectFaction('menders');
      return true;
    }
    if (item.id === 'harvest_bench') {
      state.inspectQuote = null;
      state.inspectQuoteTimer = 0;
      onInspectFaction('harvest');
      return true;
    }
    if (item.id === 'chorus_spire') {
      state.inspectQuote = null;
      state.inspectQuoteTimer = 0;
      onInspectFaction('chorus');
      return true;
    }
  }

  if (item.action === 'enter_room' && item.targetRoom && item.targetRoom !== state.roomId) {
    state.inspectQuote = null;
    state.inspectQuoteTimer = 0;
    onUseHubObject?.(item.id);
    state.transitionTargetRoom = item.targetRoom;
    state.fadePhase = 'out';
    state.fadeTimer = 0;
    state.fadeAlpha = 0;
    return true;
  }

  if (item.action === 'inspect' && item.inspectText) {
    onUseHubObject?.(item.id);
    if (state.inspectQuote === item.inspectText && state.inspectQuoteTimer > 0) {
      state.inspectQuote = null;
      state.inspectQuoteTimer = 0;
    } else {
      state.inspectQuote = item.inspectText;
      state.inspectQuoteTimer = 6.0;
    }
    return true;
  }

  if (item.targetTab) {
    state.inspectQuote = null;
    state.inspectQuoteTimer = 0;
    onUseHubObject?.(item.id);
    onOpenTab(item.targetTab);
    return true;
  }

  return false;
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
    if (item.kind === 'tether_portal') continue;
    const pushed = resolveCircleRectPush(state.playerX, state.playerY, HUB_PLAYER_RADIUS, item.rect);
    state.playerX = pushed.x;
    state.playerY = pushed.y;
  }

  for (const col of state.sceneryColliders) {
    const pushed = resolveCircleRectPush(state.playerX, state.playerY, HUB_PLAYER_RADIUS, col);
    state.playerX = pushed.x;
    state.playerY = pushed.y;
  }

  if (state.roomId === 'hub') {
    const tuner = getHubTunerPlacement(arena, state.items);
    if (tuner) {
      const pushed = resolveCircleRectPush(
        state.playerX,
        state.playerY,
        HUB_PLAYER_RADIUS,
        tuner.collider
      );
      state.playerX = pushed.x;
      state.playerY = pushed.y;
    }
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

  // Handle short fade-out / room swap / fade-in between Hub and Menders room
  if (state.fadePhase === 'out') {
    state.vx = 0;
    state.vy = 0;
    state.fadeTimer += dt;
    state.fadeAlpha = Math.min(1, Math.ceil((state.fadeTimer / HUB_FADE_OUT_DUR) * 4) / 4);
    if (state.fadeTimer >= HUB_FADE_OUT_DUR && state.transitionTargetRoom) {
      const prevRoom = state.roomId;
      const nextRoom = state.transitionTargetRoom;
      state.roomId = nextRoom;
      state.transitionTargetRoom = null;
      state.ambientParticles.length = 0;
      state.inspectQuote = null;
      state.inspectQuoteTimer = 0;
      state.portalChargeTimer = 0;
      state.portalProgress = 0;
      state.portalWasInRange = false;
      state.sceneryColliders = [];

      const nextArena = getActiveHubRoomArena(arena, nextRoom);
      state.items = buildHubLayoutForRoom(nextRoom, nextArena);
      if (nextRoom === 'menders') {
        const exitDoor = state.items.find((i) => i.id === 'door_menders_exit');
        state.playerX = exitDoor
          ? exitDoor.rect.x - HUB_PLAYER_RADIUS - 14
          : Math.round(nextArena.x + nextArena.w - 44);
        state.playerY = exitDoor ? exitDoor.cy : Math.round(nextArena.y + nextArena.h / 2);
        state.view = 'side';
        state.facingDir = -1;
      } else if (nextRoom === 'harvest') {
        const exitDoor = state.items.find((i) => i.id === 'door_harvest_exit');
        state.playerX = exitDoor ? exitDoor.cx : Math.round(nextArena.x + nextArena.w / 2);
        state.playerY = exitDoor
          ? exitDoor.rect.y + exitDoor.rect.h + HUB_PLAYER_RADIUS + 12
          : Math.round(nextArena.y + 46);
        state.view = 'front';
        state.facingDir = 1;
      } else if (nextRoom === 'chorus') {
        const exitDoor = state.items.find((i) => i.id === 'door_chorus_exit');
        state.playerX = exitDoor
          ? exitDoor.rect.x + exitDoor.rect.w + HUB_PLAYER_RADIUS + 14
          : Math.round(nextArena.x + 48);
        state.playerY = exitDoor ? exitDoor.cy : Math.round(nextArena.y + nextArena.h / 2);
        state.view = 'side';
        state.facingDir = 1;
      } else if (prevRoom === 'harvest') {
        const harvestDoor = state.items.find((i) => i.id === 'door_harvest');
        state.playerX = harvestDoor ? harvestDoor.cx : Math.round(nextArena.x + nextArena.w / 2);
        state.playerY = harvestDoor
          ? harvestDoor.rect.y - HUB_PLAYER_RADIUS - 14
          : Math.round(nextArena.y + nextArena.h - 48);
        state.view = 'back';
        state.facingDir = 1;
      } else if (prevRoom === 'chorus') {
        const chorusDoor = state.items.find((i) => i.id === 'door_chorus');
        state.playerX = chorusDoor
          ? chorusDoor.rect.x - HUB_PLAYER_RADIUS - 14
          : Math.round(nextArena.x + nextArena.w - 48);
        state.playerY = chorusDoor ? chorusDoor.cy : Math.round(nextArena.y + nextArena.h / 2);
        state.view = 'side';
        state.facingDir = -1;
      } else {
        const mendersDoor = state.items.find((i) => i.id === 'door_menders');
        state.playerX = mendersDoor
          ? mendersDoor.rect.x + mendersDoor.rect.w + HUB_PLAYER_RADIUS + 14
          : Math.round(nextArena.x + 48);
        state.playerY = mendersDoor ? mendersDoor.cy : Math.round(nextArena.y + nextArena.h / 2);
        state.view = 'side';
        state.facingDir = 1;
      }
      clampHubPlayer(state, nextArena);
      state.activeInteractable = findActiveHubInteractableForState(state, nextArena);
      state.fadePhase = 'in';
      state.fadeTimer = 0;
      state.fadeAlpha = 1;
    }
    return;
  }

  if (state.fadePhase === 'in') {
    state.fadeTimer += dt;
    const rem = Math.max(0, 1 - state.fadeTimer / HUB_FADE_IN_DUR);
    state.fadeAlpha = Math.ceil(rem * 4) / 4;
    if (state.fadeTimer >= HUB_FADE_IN_DUR) {
      state.fadePhase = 'none';
      state.fadeTimer = 0;
      state.fadeAlpha = 0;
    }
  }

  const roomArena = getActiveHubRoomArena(arena, state.roomId);
  state.items = buildHubLayoutForRoom(state.roomId, roomArena);

  if (state.portalChargeTimer > 0) {
    state.portalChargeTimer = Math.max(0, state.portalChargeTimer - dt);
  }

  if (frozen) {
    state.vx = 0;
    state.vy = 0;
    state.activeInteractable = findActiveHubInteractableForState(state, roomArena);
    state.inspectQuote = null;
    state.inspectQuoteTimer = 0;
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

  clampHubPlayer(state, roomArena);
  state.activeInteractable = findActiveHubInteractableForState(state, roomArena);

  if (state.inspectQuoteTimer > 0) {
    state.inspectQuoteTimer = Math.max(0, state.inspectQuoteTimer - dt);
    if (state.inspectQuoteTimer <= 0 || state.activeInteractable?.id !== 'menders_cradle') {
      state.inspectQuote = null;
      state.inspectQuoteTimer = 0;
    }
  }

  if (state.roomId === 'hub') {
    const portalAllowed = state.onboardingStep !== 'hub_intro' && state.onboardingStep !== 'faction_tour';
    const inPortalRange = portalAllowed && state.activeInteractable?.id === 'tether_portal';
    if (inPortalRange) {
      // Code and beam grow progressively clockwise like extraction
      state.portalProgress = Math.min(1, state.portalProgress + dt / 1.4);
    } else {
      // Decays smoothly back to 0 when stepping away
      state.portalProgress = Math.max(0, state.portalProgress - dt * 1.8);
    }
    state.portalWasInRange = inPortalRange;
    updateHubAmbientParticles(state, dt, arena);
  }
}

function pointInHubRect(px: number, py: number, rect: HubRect | null): boolean {
  return (
    rect !== null &&
    px >= rect.x &&
    px <= rect.x + rect.w &&
    py >= rect.y &&
    py <= rect.y + rect.h
  );
}

function updateHubAmbientParticles(
  state: HubState,
  dt: number,
  arena: ArenaRect
): void {
  // Advance and retire existing particles
  for (let i = state.ambientParticles.length - 1; i >= 0; i--) {
    const p = state.ambientParticles[i];
    p.age += dt;
    if (p.age >= p.life) {
      state.ambientParticles.splice(i, 1);
      continue;
    }
    p.vy += p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }

  const zones = getHubAmbientZones(arena);
  const activeId = state.activeInteractable?.id ?? null;

  let zoneKind: 'med' | 'bunks' | 'mess' | 'workbench' | null = null;
  if (activeId !== 'collections' && pointInHubRect(state.playerX, state.playerY, zones.medBay)) {
    zoneKind = 'med';
  } else if (
    activeId !== 'archive' &&
    activeId !== 'door_menders' &&
    pointInHubRect(state.playerX, state.playerY, zones.bunks)
  ) {
    zoneKind = 'bunks';
  } else if (
    activeId !== 'door_harvest' &&
    activeId !== 'door_chorus' &&
    activeId !== 'lockers' &&
    pointInHubRect(state.playerX, state.playerY, zones.mess)
  ) {
    zoneKind = 'mess';
  } else if (
    activeId !== 'upgrades' &&
    pointInHubRect(state.playerX, state.playerY, zones.workbench)
  ) {
    zoneKind = 'workbench';
  }

  if (!zoneKind) {
    // Keep a short delay so stepping into a corner gives quick cozy feedback
    state.ambientSpawnTimer = Math.min(state.ambientSpawnTimer, 0.08);
    return;
  }

  state.ambientSpawnTimer -= dt;
  if (state.ambientSpawnTimer > 0) return;

  if (zoneKind === 'med') {
    state.ambientSpawnTimer = 0.26 + Math.random() * 0.16;
    if (state.ambientParticles.length >= HUB_AMBIENT_MAX_PARTICLES) return;
    const side = Math.random() < 0.5 ? -1 : 1;
    state.ambientParticles.push({
      kind: 'med',
      x: state.playerX + side * (10 + Math.random() * 16),
      y: state.playerY - 28 + Math.random() * 32,
      vx: 0,
      vy: -(20 + Math.random() * 10),
      gravity: 0,
      swayPhase: Math.random() * Math.PI * 2,
      age: 0,
      life: 0.9 + Math.random() * 0.35,
    });
  } else if (zoneKind === 'bunks') {
    state.ambientSpawnTimer = 0.42 + Math.random() * 0.24;
    if (state.ambientParticles.length >= HUB_AMBIENT_MAX_PARTICLES) return;
    const side = Math.random() < 0.5 ? -1 : 1;
    state.ambientParticles.push({
      kind: 'bunks',
      x: state.playerX + side * (6 + Math.random() * 10),
      y: state.playerY - 30 - Math.random() * 8,
      vx: side * (5 + Math.random() * 5),
      vy: -(14 + Math.random() * 8),
      gravity: 0,
      swayPhase: Math.random() * Math.PI * 2,
      age: 0,
      life: 1.15 + Math.random() * 0.35,
    });
  } else if (zoneKind === 'mess') {
    state.ambientSpawnTimer = 0.24 + Math.random() * 0.18;
    if (state.ambientParticles.length >= HUB_AMBIENT_MAX_PARTICLES) return;
    const messZone = zones.mess;
    const nearPurifier =
      messZone !== null && state.playerX > messZone.x + messZone.w * 0.62;
    const roll = Math.random();
    let kind: HubAmbientParticleKind = 'mess_steam';
    if (nearPurifier && roll < 0.32) {
      kind = 'mess_drop';
    } else if (roll < (nearPurifier ? 0.52 : 0.26)) {
      kind = 'mess_sparkle';
    }
    const side = Math.random() < 0.5 ? -1 : 1;
    state.ambientParticles.push({
      kind,
      x: state.playerX + side * (8 + Math.random() * 16),
      y: state.playerY - 24 + Math.random() * 22,
      vx: 0,
      vy: kind === 'mess_sparkle' ? -(16 + Math.random() * 8) : -(18 + Math.random() * 10),
      gravity: 0,
      swayPhase: Math.random() * Math.PI * 2,
      age: 0,
      life: kind === 'mess_sparkle' ? 0.68 + Math.random() * 0.22 : 0.9 + Math.random() * 0.32,
    });
  } else if (zoneKind === 'workbench') {
    state.ambientSpawnTimer = 0.22 + Math.random() * 0.26;
    if (state.ambientParticles.length >= HUB_AMBIENT_MAX_PARTICLES) return;
    // Kick out 1 or 2 crisp little weld sparks
    const burst = Math.random() < 0.45 ? 2 : 1;
    for (let b = 0; b < burst; b++) {
      if (state.ambientParticles.length >= HUB_AMBIENT_MAX_PARTICLES) break;
      const side = Math.random() < 0.5 ? -1 : 1;
      state.ambientParticles.push({
        kind: 'workbench_spark',
        x: state.playerX + side * (8 + Math.random() * 12),
        y: state.playerY - 22 + Math.random() * 14,
        vx: side * (10 + Math.random() * 16),
        vy: -(24 + Math.random() * 18),
        gravity: 68,
        swayPhase: 0,
        age: 0,
        life: 0.36 + Math.random() * 0.22,
      });
    }
  }
}

/**
 * Draws crisp art-pixel ambient particles for all four Hub corners
 * (Med-Bay '+', Bunks 'z/Z', Mess steam/sparkles/droplets, Workbench sparks).
 */
function drawHubAmbientParticles(
  ctx: CanvasRenderingContext2D,
  particles: readonly HubAmbientParticle[]
): void {
  if (particles.length === 0) return;
  const P = HUB_AMBIENT_PX;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.shadowBlur = 0;

  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    const t = p.age / p.life;
    const sway =
      p.kind === 'workbench_spark'
        ? 0
        : Math.round(Math.sin(p.age * (p.kind === 'bunks' ? 3.8 : 5.2) + p.swayPhase)) * P;
    const x = Math.round(p.x / P) * P + sway;
    const y = Math.round(p.y / P) * P;

    switch (p.kind) {
      case 'med': {
        if (t < 0.22) {
          ctx.fillStyle = HUB_PAL_OUTLINE;
          ctx.fillRect(x, y + P * 2, P, P);
          ctx.fillStyle = HUB_MED_MAIN;
          ctx.fillRect(x - P, y, P * 3, P);
          ctx.fillRect(x, y - P, P, P * 3);
          ctx.fillStyle = HUB_MED_BRIGHT;
          ctx.fillRect(x, y, P, P);
        } else if (t < 0.64) {
          ctx.fillStyle = HUB_PAL_OUTLINE;
          ctx.fillRect(x, y + P * 2, P, P);
          ctx.fillRect(x - P, y + P, P, P);
          ctx.fillRect(x + P, y + P, P, P);
          ctx.fillStyle = HUB_MED_MAIN;
          ctx.fillRect(x - P, y, P * 3, P);
          ctx.fillRect(x, y - P, P, P * 3);
          ctx.fillStyle = HUB_MED_BRIGHT;
          ctx.fillRect(x, y, P, P);
        } else if (t < 0.84) {
          ctx.fillStyle = HUB_MED_DIM;
          ctx.fillRect(x, y, P, P);
          ctx.fillStyle = HUB_MED_MAIN;
          ctx.fillRect(x - P * 2, y, P, P);
          ctx.fillRect(x + P * 2, y, P, P);
          ctx.fillRect(x, y - P * 2, P, P);
          ctx.fillRect(x, y + P, P, P);
        } else {
          ctx.fillStyle = HUB_MED_DIM;
          ctx.fillRect(x - P, y - P, P, P);
          ctx.fillStyle = HUB_MED_MAIN;
          ctx.fillRect(x + P, y - P * 2, P, P);
        }
        break;
      }
      case 'bunks': {
        if (t < 0.24) {
          // Small 3x3 pixel 'z'
          ctx.fillStyle = HUB_PAL_OUTLINE;
          ctx.fillRect(x - P, y + P * 2, P * 3, P);
          ctx.fillStyle = HUB_BUNK_MID;
          ctx.fillRect(x - P, y - P, P * 3, P);
          ctx.fillRect(x, y, P, P);
          ctx.fillRect(x - P, y + P, P * 3, P);
          ctx.fillStyle = HUB_BUNK_BRIGHT;
          ctx.fillRect(x + P, y - P, P, P);
        } else if (t < 0.68) {
          // Crisp 4x4 pixel 'Z'
          ctx.fillStyle = HUB_PAL_OUTLINE;
          ctx.fillRect(x - P, y + P * 3, P * 4, P);
          ctx.fillStyle = HUB_BUNK_BRIGHT;
          ctx.fillRect(x - P, y - P, P * 4, P);
          ctx.fillRect(x + P, y, P, P);
          ctx.fillRect(x, y + P, P, P);
          ctx.fillRect(x - P, y + P * 2, P * 4, P);
          ctx.fillStyle = HUB_BUNK_MID;
          ctx.fillRect(x, y + P * 2, P * 2, P);
        } else if (t < 0.86) {
          // Breaking apart 'Z'
          ctx.fillStyle = HUB_BUNK_MID;
          ctx.fillRect(x - P, y - P, P * 2, P);
          ctx.fillRect(x + P * 2, y - P, P, P);
          ctx.fillRect(x, y + P, P, P);
          ctx.fillStyle = HUB_BUNK_DIM;
          ctx.fillRect(x - P * 2, y + P * 2, P, P);
          ctx.fillRect(x + P * 2, y + P * 2, P, P);
        } else {
          // Twin fading specks
          ctx.fillStyle = HUB_BUNK_DIM;
          ctx.fillRect(x - P, y, P, P);
          ctx.fillStyle = HUB_BUNK_MID;
          ctx.fillRect(x + P, y - P, P, P);
        }
        break;
      }
      case 'mess_steam': {
        if (t < 0.28) {
          // Compact warm puff rising
          ctx.fillStyle = HUB_STEAM_BRIGHT;
          ctx.fillRect(x, y, P * 2, P);
          ctx.fillStyle = HUB_STEAM_MID;
          ctx.fillRect(x - P, y + P, P * 2, P);
        } else if (t < 0.65) {
          // Curling pixel steam wisp
          ctx.fillStyle = HUB_STEAM_BRIGHT;
          ctx.fillRect(x + P, y - P, P * 2, P);
          ctx.fillStyle = HUB_STEAM_MID;
          ctx.fillRect(x, y, P * 2, P);
          ctx.fillStyle = HUB_STEAM_DIM;
          ctx.fillRect(x - P, y + P, P * 2, P);
        } else if (t < 0.86) {
          // Splitting wisp specks
          ctx.fillStyle = HUB_STEAM_MID;
          ctx.fillRect(x + P, y - P * 2, P, P);
          ctx.fillStyle = HUB_STEAM_DIM;
          ctx.fillRect(x - P, y, P, P);
          ctx.fillRect(x + P * 2, y - P, P, P);
        } else {
          ctx.fillStyle = HUB_STEAM_DIM;
          ctx.fillRect(x, y - P, P, P);
        }
        break;
      }
      case 'mess_sparkle': {
        if (t < 0.3) {
          ctx.fillStyle = HUB_SPARKLE_BRIGHT;
          ctx.fillRect(x, y, P, P);
        } else if (t < 0.68) {
          ctx.fillStyle = HUB_SPARKLE_DIM;
          ctx.fillRect(x - P, y, P * 3, P);
          ctx.fillRect(x, y - P, P, P * 3);
          ctx.fillStyle = HUB_SPARKLE_BRIGHT;
          ctx.fillRect(x, y, P, P);
        } else {
          ctx.fillStyle = HUB_SPARKLE_DIM;
          ctx.fillRect(x - P, y - P, P, P);
          ctx.fillRect(x + P, y + P, P, P);
        }
        break;
      }
      case 'mess_drop': {
        if (t < 0.55) {
          ctx.fillStyle = HUB_PAL_OUTLINE;
          ctx.fillRect(x, y + P * 2, P, P);
          ctx.fillStyle = HUB_DROP_MAIN;
          ctx.fillRect(x, y - P, P, P);
          ctx.fillRect(x - P, y, P * 2, P * 2);
          ctx.fillStyle = HUB_DROP_BRIGHT;
          ctx.fillRect(x - P, y, P, P);
        } else if (t < 0.82) {
          ctx.fillStyle = HUB_DROP_BRIGHT;
          ctx.fillRect(x - P, y, P, P);
          ctx.fillStyle = HUB_DROP_MAIN;
          ctx.fillRect(x + P, y - P, P, P);
        } else {
          ctx.fillStyle = HUB_DROP_MAIN;
          ctx.fillRect(x, y - P, P, P);
        }
        break;
      }
      case 'workbench_spark': {
        if (t < 0.35) {
          ctx.fillStyle = HUB_SPARK_MAIN;
          ctx.fillRect(x - P, y + P, P, P);
          ctx.fillStyle = HUB_SPARK_BRIGHT;
          ctx.fillRect(x, y, P, P);
        } else if (t < 0.72) {
          ctx.fillStyle = HUB_SPARK_TAIL;
          ctx.fillRect(x - P, y + P, P, P);
          ctx.fillStyle = HUB_SPARK_MAIN;
          ctx.fillRect(x, y, P, P);
        } else {
          ctx.fillStyle = HUB_SPARK_TAIL;
          ctx.fillRect(x, y, P, P);
        }
        break;
      }
    }
  }

  ctx.restore();
}

/**
 * Draws the currently selected class sprite inside the Hub with zero weapon FX,
 * zero dash trails, zero ability rings, and pixel-snapped positioning.
 */
function drawHubPlayerSprite(
  ctx: CanvasRenderingContext2D,
  state: HubState,
  classId: ClassId,
  devLegSeamDebug = false,
  skinId: string | null = null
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
    const bundle = getFirewallFrame(
      {
        view: fwView,
        moving: isMoving,
        idlePhase: state.worldTime,
        stridePhase: state.stridePhase,
        shieldUp: false,
        slamFrame: null,
      },
      skinId
    );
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
      ? getGlitchCompositeWalkFrame('rifle', glView, state.walkDist, skinId)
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
      const resolved = resolveGlitchFrame(
        {
          view: fallbackView,
          moving: isMoving,
          idlePhase: state.worldTime,
          walkDist: state.walkDist,
          lungeFrame: null,
        },
        skinId
      );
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
    const bundle = getHeroPoseBundle('rifle', state.view, skinId);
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
  kind:
    | 'prop'
    | 'menders_prop'
    | 'menders_decor'
    | 'harvest_prop'
    | 'chorus_prop'
    | 'interactable'
    | 'tuner'
    | 'player';
  prop?: HubSceneryProp;
  mendersProp?: MendersProp;
  mendersDecorProp?: MendersDecorProp;
  harvestProp?: HarvestProp;
  chorusProp?: ChorusProp;
  tuner?: HubTunerPlacement;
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
  devLegSeamDebug = false,
  reducedMotion = false,
  skinId: string | null = null
): void {
  const activeId = state.activeInteractable?.id ?? null;
  const mendersArena = getMendersRoomArena(arena);
  const harvestArena = getHarvestRoomArena(arena);
  const chorusArena = getChorusRoomArena(arena);
  const roomArena =
    state.roomId === 'menders'
      ? mendersArena
      : state.roomId === 'harvest'
        ? harvestArena
        : state.roomId === 'chorus'
          ? chorusArena
          : arena;
  ctx.imageSmoothingEnabled = false;

  hubSortList.length = 0;
  let mendersShrineCenter: { x: number; y: number } | null = null;
  let harvestEnv: HarvestEnvironmentData | null = null;
  let chorusEnv: ChorusEnvironmentData | null = null;

  if (state.roomId === 'menders') {
    const mEnv = ensureMendersEnvironment(viewW, viewH, arena, mendersArena, state.items);
    state.sceneryColliders = mEnv.colliders;
    mendersShrineCenter = mEnv.shrineCenter;
    renderMendersEnvironmentBase(ctx, mEnv, state.worldTime, reducedMotion);
    ctx.imageSmoothingEnabled = false;

    for (let i = 0; i < mEnv.props.length; i++) {
      const mProp = mEnv.props[i];
      hubSortList.push({
        sortY: mProp.sortY,
        kind: 'menders_prop',
        mendersProp: mProp,
      });
    }
    for (let i = 0; i < mEnv.decorProps.length; i++) {
      const mDecor = mEnv.decorProps[i];
      hubSortList.push({
        sortY: mDecor.sortY,
        kind: 'menders_decor',
        mendersDecorProp: mDecor,
      });
    }
  } else if (state.roomId === 'harvest') {
    const hEnv = ensureHarvestEnvironment(viewW, viewH, harvestArena, state.items);
    harvestEnv = hEnv;
    state.sceneryColliders = hEnv.colliders;
    renderHarvestEnvironmentBase(ctx, hEnv, state.worldTime, reducedMotion);
    ctx.imageSmoothingEnabled = false;

    for (let i = 0; i < hEnv.props.length; i++) {
      const hProp = hEnv.props[i];
      hubSortList.push({
        sortY: hProp.sortY,
        kind: 'harvest_prop',
        harvestProp: hProp,
      });
    }
  } else if (state.roomId === 'chorus') {
    const cEnv = ensureChorusEnvironment(viewW, viewH, chorusArena, state.items);
    chorusEnv = cEnv;
    state.sceneryColliders = cEnv.colliders;
    renderChorusEnvironmentBase(ctx, cEnv, state.worldTime, reducedMotion);
    ctx.imageSmoothingEnabled = false;

    for (let i = 0; i < cEnv.props.length; i++) {
      const cProp = cEnv.props[i];
      hubSortList.push({
        sortY: cProp.sortY,
        kind: 'chorus_prop',
        chorusProp: cProp,
      });
    }
  } else {
    // Bake once on first frame or resize; reuse cached offscreen canvases thereafter
    const env = ensureHubEnvironment(viewW, viewH, arena, state.items);
    state.sceneryColliders = env.colliders;

    // 1. Floor + salvaged walls + decals + bronze/copper cables + animated pulses + under-entity decor
    renderHubEnvironmentBase(ctx, env, state.worldTime);
    // Re-assert nearest-neighbor after renderHubEnvironmentBase's ctx.restore()
    ctx.imageSmoothingEnabled = false;

    // Render Mother Tether base under the player and props
    const portalItemForBase = state.items.find((i) => i.id === 'tether_portal');
    if (portalItemForBase && state.roomId === 'hub') {
      const chargeFrame =
        state.portalChargeTimer > 0
          ? Math.min(2, Math.floor((0.24 - state.portalChargeTimer) / 0.08))
          : null;
      drawMotherTetherBase(
        ctx,
        portalItemForBase,
        portalItemForBase.id === activeId,
        state.worldTime,
        chargeFrame,
        state.portalProgress
      );
    }

    for (let i = 0; i < env.props.length; i++) {
      const prop = env.props[i];
      if (prop.underEntities) continue;
      hubSortList.push({
        sortY: prop.sortY,
        kind: 'prop',
        prop,
      });
    }

    if (state.roomId === 'hub') {
      preloadTunerSprites();
      const tuner = getHubTunerPlacement(arena, state.items);
      if (tuner) {
        hubSortList.push({
          sortY: tuner.footY,
          kind: 'tuner',
          tuner,
        });
      }
    }
  }

  for (let i = 0; i < state.items.length; i++) {
    const item = state.items[i];
    hubSortList.push({
      sortY: item.kind === 'door' ? roomArena.y - 10 : item.rect.y + item.rect.h,
      kind: 'interactable',
      item,
    });
  }

  hubSortList.push({
    sortY: Math.round(state.playerY) + 14,
    kind: 'player',
  });

  hubSortList.sort((a, b) => a.sortY - b.sortY);

  // 3. Draw sorted entities using existing hubRenderer & Menders room painters
  for (let i = 0; i < hubSortList.length; i++) {
    const entry = hubSortList[i];
    ctx.imageSmoothingEnabled = false;
    if (entry.kind === 'prop' && entry.prop) {
      drawHubSceneryProp(ctx, entry.prop, state.worldTime);
    } else if (entry.kind === 'menders_prop' && entry.mendersProp) {
      drawMendersProp(ctx, entry.mendersProp, state.worldTime, reducedMotion);
    } else if (entry.kind === 'menders_decor' && entry.mendersDecorProp) {
      drawMendersDecorProp(ctx, entry.mendersDecorProp, state.worldTime, reducedMotion);
    } else if (entry.kind === 'harvest_prop' && entry.harvestProp) {
      drawHarvestProp(ctx, entry.harvestProp, state.worldTime, reducedMotion);
    } else if (entry.kind === 'chorus_prop' && entry.chorusProp) {
      drawChorusProp(ctx, entry.chorusProp, state.worldTime, reducedMotion);
    } else if (entry.kind === 'interactable' && entry.item) {
      const item = entry.item;
      const isActive = item.id === activeId;
      switch (item.kind) {
        case 'tether_portal': {
          // Base drawn under player; pillar & shard drawn over player.
          break;
        }
        case 'collections':
          drawCollections(ctx, item, isActive, state.worldTime);
          break;
        case 'upgrades':
          drawUpgradesTerminal(ctx, item, isActive, state.worldTime);
          break;
        case 'archive':
          drawArchiveTerminal(ctx, item, isActive, state.worldTime);
          break;
        case 'lockers':
          drawLockers(ctx, item, isActive, state.worldTime);
          break;
        case 'door':
          drawDoor(ctx, item, isActive, state.worldTime);
          break;
        case 'menders_cradle':
          drawMendersCradleItem(ctx, item, isActive, state.worldTime, reducedMotion);
          break;
        case 'menders_bench':
          drawMendersBenchItem(ctx, item, isActive, state.worldTime, reducedMotion);
          break;
        case 'harvest_bench':
          drawHarvestBenchItem(ctx, item, isActive, state.worldTime, reducedMotion);
          break;
        case 'chorus_spire':
          drawChorusSpireItem(ctx, item, isActive, state.worldTime, reducedMotion);
          break;
      }
    } else if (entry.kind === 'tuner' && entry.tuner) {
      drawHubTuner(
        ctx,
        entry.tuner,
        state.playerX,
        state.playerY,
        state.worldTime,
        reducedMotion
      );
    } else if (entry.kind === 'player') {
      drawHubPlayerSprite(ctx, state, classId, devLegSeamDebug, skinId);
    }
  }

  // Render Mother Tether pillar and Core Shard over the player and props
  const portalItemForPillar = state.items.find((i) => i.id === 'tether_portal');
  if (portalItemForPillar && state.roomId === 'hub') {
    const chargeFrame =
      state.portalChargeTimer > 0
        ? Math.min(2, Math.floor((0.24 - state.portalChargeTimer) / 0.08))
        : null;
    drawMotherTetherPillarAndShard(
      ctx,
      portalItemForPillar,
      portalItemForPillar.id === activeId,
      state.worldTime,
      chargeFrame,
      state.portalProgress
    );
  }

  // 4. Ambient particles (Hub corners, Menders shafts, Harvest hoist, or Chorus filaments)
  if (state.roomId === 'hub') {
    drawHubAmbientParticles(ctx, state.ambientParticles);
  } else if (mendersShrineCenter) {
    drawMendersAtmosphere(ctx, mendersArena, mendersShrineCenter, state.worldTime, reducedMotion);
  } else if (harvestEnv) {
    drawHarvestAtmosphere(ctx, harvestEnv, state.worldTime, reducedMotion);
  } else if (chorusEnv) {
    drawChorusAtmosphere(ctx, chorusEnv, state.worldTime, reducedMotion);
  }

  // 5. Floating label/prompt + objective markers + optional inspection quote
  if (state.fadePhase !== 'out') {
    if (!state.tunerDialogueActive && !state.factionDialogueActive) {
      const usedSet = new Set<OnboardingHubMarkerId>(state.usedHubObjects);
      const minSafeTop = Math.max(4, (topAnchorY ?? 4) + 2);

      const drawMarkerAboveItem = (
        item: HubInteractableInstance,
        baseMarkerY: number,
        frameColor: string,
        glyphColor: string
      ) => {
        let mx = item.cx;
        let my = baseMarkerY;
        if (state.activeInteractable?.id === item.id) {
          const layout = getHubActivePromptLayout(ctx, item, gamepadConnected);
          const topOuter = layout.nameOuter ?? layout.promptOuter;
          if (topOuter.y - 26 >= minSafeTop) {
            mx = layout.anchorX;
            my = topOuter.y - 15;
          } else {
            const rightEdge = Math.max(
              layout.promptOuter.x + layout.promptOuter.w,
              topOuter.x + topOuter.w
            );
            mx = rightEdge + 13;
            my = layout.promptOuter.y + Math.round(layout.promptOuter.h / 2);
          }
        }
        drawHubObjectiveMarker(
          ctx,
          mx,
          my,
          state.worldTime,
          reducedMotion,
          frameColor,
          glyphColor
        );
      };

      const drawMarkerBesideDoor = (item: HubInteractableInstance) => {
        const sign = getHubDoorSignBounds(ctx, item);
        const dir = item.doorDir ?? 'south';
        const mx =
          dir === 'east'
            ? sign.outerX - 13
            : sign.outerX + sign.outerW + 13;
        const my = sign.y + Math.round(sign.h / 2);
        drawHubObjectiveMarker(
          ctx,
          mx,
          my,
          state.worldTime,
          reducedMotion,
          item.color,
          '#ECE6D4'
        );
      };

      const tunerPlacement =
        state.roomId === 'hub' ? getHubTunerPlacement(arena, state.items) : null;
      const tunerItem = tunerPlacement ? buildHubTunerInteractable(tunerPlacement) : null;

      if (state.onboardingStep === 'hub_intro') {
        if (tunerItem && !usedSet.has('tuner')) {
          drawMarkerAboveItem(tunerItem, tunerItem.rect.y - 18, '#C89D54', '#FDE68A');
        }
      } else if (state.onboardingStep === 'faction_tour') {
        if (state.roomId === 'hub') {
          const doorIds: readonly OnboardingHubMarkerId[] = [
            'door_menders',
            'door_harvest',
            'door_chorus',
          ];
          for (const doorId of doorIds) {
            if (usedSet.has(doorId)) continue;
            const doorItem = state.items.find((it) => it.id === doorId);
            if (doorItem) {
              drawMarkerBesideDoor(doorItem);
            }
          }
        } else {
          const targetId: OnboardingHubMarkerId | null =
            state.roomId === 'menders'
              ? 'menders_cradle'
              : state.roomId === 'harvest'
              ? 'harvest_bench'
              : state.roomId === 'chorus'
              ? 'chorus_spire'
              : null;
          if (
            targetId &&
            !usedSet.has(targetId) &&
            !state.visitedFactions.includes(state.roomId)
          ) {
            const targetItem = state.items.find((it) => it.id === targetId);
            if (targetItem) {
              const baseMarkerY =
                targetItem.kind === 'chorus_spire'
                  ? targetItem.rect.y - 68
                  : targetItem.kind === 'menders_cradle'
                  ? targetItem.rect.y - 36
                  : targetItem.rect.y - 20;
              drawMarkerAboveItem(targetItem, baseMarkerY, targetItem.color, '#ECE6D4');
            }
          }
        }
      } else if (state.onboardingStep === 'core_terminal') {
        if (state.roomId === 'hub') {
          if (tunerItem && !usedSet.has('tuner')) {
            drawMarkerAboveItem(tunerItem, tunerItem.rect.y - 18, '#C89D54', '#FDE68A');
          }
          if (!usedSet.has('archive')) {
            const archiveItem = state.items.find((it) => it.id === 'archive');
            if (archiveItem) {
              drawMarkerAboveItem(archiveItem, archiveItem.rect.y - 18, '#3FE0E0', '#E6FFFF');
            }
          }
        }
      } else if (state.onboardingStep === 'done') {
        if (state.roomId === 'hub') {
          if (tunerItem && !usedSet.has('tuner')) {
            drawMarkerAboveItem(tunerItem, tunerItem.rect.y - 18, '#C89D54', '#FDE68A');
          }
          if (!usedSet.has('archive')) {
            const archiveItem = state.items.find((it) => it.id === 'archive');
            if (archiveItem) {
              drawMarkerAboveItem(archiveItem, archiveItem.rect.y - 18, '#3FE0E0', '#E6FFFF');
            }
          }
          const postIds: readonly OnboardingHubMarkerId[] = [
            'tether_portal',
            'collections',
            'upgrades',
            'lockers',
          ];
          for (const id of postIds) {
            if (usedSet.has(id)) continue;
            const item = state.items.find((it) => it.id === id);
            if (item) {
              const glyphCol = id === 'lockers' ? '#FDE68A' : '#ECE6D4';
              drawMarkerAboveItem(item, item.rect.y - 18, item.color, glyphCol);
            }
          }
        }
      }
    }

    drawHubActivePrompt(ctx, state.activeInteractable, gamepadConnected);
    if (state.inspectQuote) {
      drawHubInspectQuote(ctx, viewW, viewH, roomArena, state.inspectQuote);
    }
  }

  // 6. Connected Hub + Menders + Harvest + Chorus minimap in top-right (same HUD rule)
  const hubItems = state.roomId === 'hub' ? state.items : buildHubLayout(arena);
  const mendersItems = state.roomId === 'menders' ? state.items : buildMendersRoomLayout(mendersArena);
  const harvestItems = state.roomId === 'harvest' ? state.items : buildHarvestRoomLayout(harvestArena);
  const chorusItems = state.roomId === 'chorus' ? state.items : buildChorusRoomLayout(chorusArena);
  drawHubMinimap(
    ctx,
    viewW,
    state.roomId,
    arena,
    mendersArena,
    state.playerX,
    state.playerY,
    hubItems,
    mendersItems,
    activeId,
    topAnchorY,
    harvestArena,
    harvestItems,
    chorusArena,
    chorusItems,
    state.onboardingStep,
    state.visitedFactions,
    state.worldTime
  );

  // 7. Short stepped room-transition fade veil
  if (state.fadeAlpha > 0) {
    ctx.save();
    ctx.globalAlpha = state.fadeAlpha;
    ctx.fillStyle = '#05080f';
    ctx.fillRect(0, 0, viewW, viewH);
    ctx.restore();
  }
}
