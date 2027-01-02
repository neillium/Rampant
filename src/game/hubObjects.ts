import { getFactionDef, type FactionId } from './factions';
import { getFactionTheme } from './theme';
import type { ArenaRect } from './engineTypesFallback';
import type { OnboardingStep } from './meta';

export type HubRoomId = 'hub' | 'menders' | 'harvest' | 'chorus';

export type HubInteractableId =
  | 'tether_portal'
  | 'collections'
  | 'upgrades'
  | 'archive'
  | 'lockers'
  | 'door_menders'
  | 'door_harvest'
  | 'door_chorus'
  | 'menders_cradle'
  | 'menders_bench'
  | 'door_menders_exit'
  | 'harvest_bench'
  | 'door_harvest_exit'
  | 'chorus_spire'
  | 'door_chorus_exit'
  | 'tuner';

export type HubMainInteractableId =
  | 'tether_portal'
  | 'collections'
  | 'upgrades'
  | 'archive'
  | 'lockers'
  | 'door_menders'
  | 'door_harvest'
  | 'door_chorus';

export type MendersInteractableId =
  | 'menders_cradle'
  | 'menders_bench'
  | 'door_menders_exit';

export type HarvestInteractableId =
  | 'harvest_bench'
  | 'door_harvest_exit';

export type ChorusInteractableId =
  | 'chorus_spire'
  | 'door_chorus_exit';

export type HubTargetTab =
  | 'loadout'
  | 'perks'
  | 'upgrades'
  | 'factions'
  | 'archive'
  | 'lockers'
  | 'tuner_shop';

export type HubInteractAction = 'open_tab' | 'enter_room' | 'inspect' | 'talk_tuner';

export type HubObjectKind =
  | 'tether_portal'
  | 'collections'
  | 'upgrades'
  | 'archive'
  | 'lockers'
  | 'door'
  | 'menders_cradle'
  | 'menders_bench'
  | 'harvest_bench'
  | 'chorus_spire'
  | 'tuner';

export type HubDoorDirection = 'north' | 'west' | 'south' | 'east';

export interface HubRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface HubInteractableDef {
  id: HubInteractableId;
  kind: HubObjectKind;
  /** Label shown when inside interaction range (non-doors) or always visible (doors). */
  label: string;
  /** Interaction behavior in the Hub. */
  action?: HubInteractAction;
  /** Terminal tab id opened on interact (for open_tab interactables). */
  targetTab?: HubTargetTab;
  /** Target Hub room (for enter_room doors). */
  targetRoom?: HubRoomId;
  /** Single-line inspection text shown on interact (for inspect objects). */
  inspectText?: string;
  /** Prompt verb override (defaults to OPEN). */
  promptVerb?: 'OPEN' | 'INSPECT' | 'TALK';
  /** Always draw the object name label (true for faction doors). */
  alwaysShowLabel: boolean;
  /** Optional faction association for doors and faction furniture. */
  factionId?: FactionId;
  /** Wall direction for doorway sprites. */
  doorDir?: HubDoorDirection;
  /** Interaction radius from center of collider (in px). */
  interactRadius: number;
}

export interface HubInteractableInstance extends HubInteractableDef {
  /** Solid collision rectangle in canvas world coordinates (pixel-snapped). */
  rect: HubRect;
  /** Center point of the object (pixel-snapped). */
  cx: number;
  cy: number;
  /** Exact existing palette color (no new hex values). */
  color: string;
  /** Secondary accent color from existing theme/faction definitions. */
  accentColor: string;
}

/**
 * Data-driven list of all walkable Hub objects and faction doors.
 * Colors are pulled directly from existing faction/theme definitions.
 */
export const HUB_INTERACTABLE_DEFS: readonly (HubInteractableDef & {
  id: HubMainInteractableId;
})[] = [
  {
    id: 'tether_portal',
    kind: 'tether_portal',
    label: 'TETHER PORTAL',
    action: 'open_tab',
    targetTab: 'loadout',
    alwaysShowLabel: false,
    interactRadius: 90,
  },
  {
    id: 'collections',
    kind: 'collections',
    label: 'COLLECTIONS',
    action: 'open_tab',
    targetTab: 'perks',
    alwaysShowLabel: false,
    interactRadius: 64,
  },
  {
    id: 'upgrades',
    kind: 'upgrades',
    label: 'UPGRADES',
    action: 'open_tab',
    targetTab: 'upgrades',
    alwaysShowLabel: false,
    interactRadius: 64,
  },
  {
    id: 'archive',
    kind: 'archive',
    label: 'ARCHIVE',
    action: 'open_tab',
    targetTab: 'archive',
    alwaysShowLabel: false,
    interactRadius: 68,
  },
  {
    id: 'lockers',
    kind: 'lockers',
    label: 'LOCKERS',
    action: 'open_tab',
    targetTab: 'lockers',
    promptVerb: 'OPEN',
    alwaysShowLabel: false,
    interactRadius: 68,
  },
  {
    id: 'door_menders',
    kind: 'door',
    label: 'MENDERS',
    action: 'enter_room',
    targetRoom: 'menders',
    alwaysShowLabel: true,
    factionId: 'vanguard',
    doorDir: 'west',
    interactRadius: 72,
  },
  {
    id: 'door_harvest',
    kind: 'door',
    label: 'HARVEST',
    action: 'enter_room',
    targetRoom: 'harvest',
    alwaysShowLabel: true,
    factionId: 'wardens',
    doorDir: 'south',
    interactRadius: 72,
  },
  {
    id: 'door_chorus',
    kind: 'door',
    label: 'CHORUS-BOUND',
    action: 'enter_room',
    targetRoom: 'chorus',
    alwaysShowLabel: true,
    factionId: 'brokers',
    doorDir: 'east',
    interactRadius: 72,
  },
] as const;

export const MENDERS_INTERACTABLE_DEFS: readonly (HubInteractableDef & {
  id: MendersInteractableId;
})[] = [
  {
    id: 'menders_cradle',
    kind: 'menders_cradle',
    label: 'CORE SHARD CRADLE',
    action: 'inspect',
    inspectText: 'A machine this vast feels every severed conduit as a wound.',
    promptVerb: 'INSPECT',
    alwaysShowLabel: false,
    factionId: 'vanguard',
    interactRadius: 74,
  },
  {
    id: 'menders_bench',
    kind: 'menders_bench',
    label: 'TRIAGE BENCH',
    action: 'open_tab',
    targetTab: 'factions',
    promptVerb: 'OPEN',
    alwaysShowLabel: false,
    factionId: 'vanguard',
    interactRadius: 74,
  },
  {
    id: 'door_menders_exit',
    kind: 'door',
    label: 'BLIND SPOT HUB',
    action: 'enter_room',
    targetRoom: 'hub',
    promptVerb: 'OPEN',
    alwaysShowLabel: true,
    factionId: 'vanguard',
    doorDir: 'east',
    interactRadius: 72,
  },
] as const;

export const HARVEST_INTERACTABLE_DEFS: readonly (HubInteractableDef & {
  id: HarvestInteractableId;
})[] = [
  {
    id: 'harvest_bench',
    kind: 'harvest_bench',
    label: 'SALVAGE BENCH',
    action: 'open_tab',
    targetTab: 'factions',
    promptVerb: 'OPEN',
    alwaysShowLabel: false,
    factionId: 'wardens',
    interactRadius: 76,
  },
  {
    id: 'door_harvest_exit',
    kind: 'door',
    label: 'BLIND SPOT HUB',
    action: 'enter_room',
    targetRoom: 'hub',
    promptVerb: 'OPEN',
    alwaysShowLabel: true,
    factionId: 'wardens',
    doorDir: 'north',
    interactRadius: 72,
  },
] as const;

export const CHORUS_INTERACTABLE_DEFS: readonly (HubInteractableDef & {
  id: ChorusInteractableId;
})[] = [
  {
    id: 'chorus_spire',
    kind: 'chorus_spire',
    label: 'DATA-SPIRE',
    action: 'open_tab',
    targetTab: 'factions',
    promptVerb: 'OPEN',
    alwaysShowLabel: false,
    factionId: 'brokers',
    interactRadius: 80,
  },
  {
    id: 'door_chorus_exit',
    kind: 'door',
    label: 'BLIND SPOT HUB',
    action: 'enter_room',
    targetRoom: 'hub',
    promptVerb: 'OPEN',
    alwaysShowLabel: true,
    factionId: 'brokers',
    doorDir: 'west',
    interactRadius: 72,
  },
] as const;

const DOOR_LONG_SPAN = 76;
const DOOR_THICKNESS = 18;

function resolveHubColors(def: HubInteractableDef): { color: string; accentColor: string } {
  if (def.factionId) {
    const fdef = getFactionDef(def.factionId);
    const ftheme = getFactionTheme(def.factionId);
    // Use existing Menders teal, Harvest orange, and Chorus-Bound purple definitions exactly.
    if (def.factionId === 'brokers') {
      return { color: fdef.accentSecondary, accentColor: ftheme.tertiary };
    }
    if (def.factionId === 'wardens') {
      return { color: fdef.color, accentColor: ftheme.primary };
    }
    return { color: fdef.color, accentColor: ftheme.secondary };
  }
  const menderTheme = getFactionTheme('vanguard');
  if (def.kind === 'tether_portal') {
    return { color: menderTheme.primary, accentColor: menderTheme.tertiary };
  }
  if (def.kind === 'collections') {
    return { color: menderTheme.secondary, accentColor: menderTheme.tertiary };
  }
  if (def.kind === 'archive') {
    return { color: '#3FE0E0', accentColor: '#C4B5FD' };
  }
  if (def.kind === 'lockers') {
    return { color: '#ECC978', accentColor: '#3FE0E0' };
  }
  return { color: menderTheme.primary, accentColor: menderTheme.secondary };
}

/**
 * Computes the centered single-screen Menders Room bounds, clearly smaller than the Hub arena.
 */
export function getMendersRoomArena(hubArena: ArenaRect): ArenaRect {
  const maxW = Math.max(280, Math.round(hubArena.w - 24));
  const maxH = Math.max(200, Math.round(hubArena.h - 24));
  const rawW = Math.round(hubArena.w * 0.54);
  const rawH = Math.round(hubArena.h * 0.58);
  const w = Math.round(Math.min(maxW, Math.max(336, Math.min(460, rawW))) / 2) * 2;
  const h = Math.round(Math.min(maxH, Math.max(232, Math.min(308, rawH))) / 2) * 2;
  const x = Math.round((hubArena.x + (hubArena.w - w) / 2) / 2) * 2;
  const y = Math.round((hubArena.y + (hubArena.h - h) / 2) / 2) * 2;
  return { x, y, w, h };
}

export function getHarvestRoomArena(hubArena: ArenaRect): ArenaRect {
  return getMendersRoomArena(hubArena);
}

export function getChorusRoomArena(hubArena: ArenaRect): ArenaRect {
  return getMendersRoomArena(hubArena);
}

export function getActiveHubRoomArena(hubArena: ArenaRect, roomId: HubRoomId): ArenaRect {
  if (roomId === 'menders') return getMendersRoomArena(hubArena);
  if (roomId === 'harvest') return getHarvestRoomArena(hubArena);
  if (roomId === 'chorus') return getChorusRoomArena(hubArena);
  return hubArena;
}

export const TETHER_PORTAL_ART_W = 240;
export const TETHER_PORTAL_ART_H = 135;
export const TETHER_PORTAL_SCALE = 2; // Matches Blind Spot Hub ARENA_ART_PIXEL_SIZE = 2
export const TETHER_PORTAL_WALL_Y_ART = 34; // Sprite Y aligned with north floor/wall seam

export function getTetherPortalOrigin(arena: ArenaRect): { x: number; y: number } {
  const cxRoom = Math.round(arena.x) + Math.round(Math.round(arena.w) / 2);
  const ay = Math.round(arena.y);
  return {
    x: cxRoom - Math.round((TETHER_PORTAL_ART_W * TETHER_PORTAL_SCALE) / 2),
    y: ay - TETHER_PORTAL_WALL_Y_ART * TETHER_PORTAL_SCALE,
  };
}

/**
 * Computes pixel-snapped Hub object rectangles and positions inside the given arena room.
 */
export function buildHubLayout(arena: ArenaRect): HubInteractableInstance[] {
  const ax = Math.round(arena.x);
  const ay = Math.round(arena.y);
  const aw = Math.round(arena.w);
  const ah = Math.round(arena.h);

  const cxRoom = ax + Math.round(aw / 2);
  const cyRoom = ay + Math.round(ah / 2);

  // Mother Tether centered horizontally, center 112 px below the top of the floor (ay + 112).
  // 176x176 px square (CSS px) so the whole ring sits inside the room.
  const portalW = 176;
  const portalH = 176;
  const portalRect: HubRect = {
    x: cxRoom - Math.round(portalW / 2),
    y: ay + 112 - Math.round(portalH / 2),
    w: portalW,
    h: portalH,
  };

  // Symmetrical upper-third flanking stations
  const stationW = 46;
  const stationH = 34;
  const baseSideOffset = Math.max(96, Math.min(Math.round(aw * 0.27), 240));
  const minSafeOffset = Math.round(portalW / 2) + Math.round(stationW / 2) + 18;
  const sideOffset = Math.max(baseSideOffset, minSafeOffset);
  const stationY = ay + Math.max(82, Math.round(ah * 0.24));

  const collectionsRect: HubRect = {
    x: Math.max(ax + 44, cxRoom - sideOffset - Math.round(stationW / 2)),
    y: stationY,
    w: stationW,
    h: stationH,
  };

  const upgradesRect: HubRect = {
    x: Math.min(ax + aw - 44 - stationW, cxRoom + sideOffset - Math.round(stationW / 2)),
    y: stationY,
    w: stationW,
    h: stationH,
  };

  // Solid doorways mounted flush on the West, South, and East walls
  const westDoorRect: HubRect = {
    x: ax - 2,
    y: cyRoom + 12 - Math.round(DOOR_LONG_SPAN / 2),
    w: DOOR_THICKNESS,
    h: DOOR_LONG_SPAN,
  };

  const eastDoorRect: HubRect = {
    x: ax + aw - DOOR_THICKNESS + 2,
    y: cyRoom + 12 - Math.round(DOOR_LONG_SPAN / 2),
    w: DOOR_THICKNESS,
    h: DOOR_LONG_SPAN,
  };

  const southDoorRect: HubRect = {
    x: cxRoom - Math.round(DOOR_LONG_SPAN / 2),
    y: ay + ah - DOOR_THICKNESS + 2,
    w: DOOR_LONG_SPAN,
    h: DOOR_THICKNESS,
  };

  // Neutral Archive terminal in the open SW pocket near the bunks (exact 22x24 sprite at 2px art scale)
  const archiveW = 44;
  const archiveH = 48;
  const archiveMaxX = Math.max(ax + 168, southDoorRect.x - 118 - archiveW);
  const archiveRect: HubRect = {
    x: Math.max(ax + 168, Math.min(archiveMaxX, cxRoom - sideOffset - Math.round(archiveW / 2))),
    y: Math.max(cyRoom + 56, ay + ah - 134 - archiveH),
    w: archiveW,
    h: archiveH,
  };

  // Operative Lockers bank in the open SE pocket mirroring Archive (3 bays: Conduit, Firewall, Glitch)
  const lockersW = 54;
  const lockersH = 44;
  const lockersMinX = southDoorRect.x + southDoorRect.w + 118;
  const lockersHardMinX = southDoorRect.x + southDoorRect.w + 32;
  const lockersRect: HubRect = {
    x: Math.max(
      lockersHardMinX,
      Math.min(ax + aw - 168 - lockersW, Math.max(lockersMinX, cxRoom + sideOffset - Math.round(lockersW / 2)))
    ),
    y: Math.max(cyRoom + 56, ay + ah - 134 - lockersH),
    w: lockersW,
    h: lockersH,
  };

  const rectsById: Record<HubMainInteractableId, HubRect> = {
    tether_portal: portalRect,
    collections: collectionsRect,
    upgrades: upgradesRect,
    archive: archiveRect,
    lockers: lockersRect,
    door_menders: westDoorRect,
    door_harvest: southDoorRect,
    door_chorus: eastDoorRect,
  };

  return HUB_INTERACTABLE_DEFS.map((def) => {
    const rect = rectsById[def.id];
    const { color, accentColor } = resolveHubColors(def);
    return {
      ...def,
      rect,
      cx: rect.x + Math.round(rect.w / 2),
      cy: rect.y + Math.round(rect.h / 2),
      color,
      accentColor,
    };
  });
}

/**
 * Computes pixel-snapped Menders Room interactables inside the smaller Menders bay bounds.
 */
export function buildMendersRoomLayout(mendersArena: ArenaRect): HubInteractableInstance[] {
  const ax = Math.round(mendersArena.x);
  const ay = Math.round(mendersArena.y);
  const aw = Math.round(mendersArena.w);
  const ah = Math.round(mendersArena.h);

  const cxRoom = ax + Math.round(aw / 2);
  const cyRoom = ay + Math.round(ah / 2);

  // Centerpiece: Brass cradle suspending the cracked Core Shard
  const cradleW = 52;
  const cradleH = 34;
  const cradleRect: HubRect = {
    x: cxRoom - Math.round(cradleW / 2),
    y: cyRoom - 20,
    w: cradleW,
    h: cradleH,
  };

  // One side (West / Left): Triage bench with checklists and Keeper logs
  const benchW = 60;
  const benchH = 38;
  const benchRect: HubRect = {
    x: ax + 22,
    y: cyRoom - 14,
    w: benchW,
    h: benchH,
  };

  // Return doorway mounted flush on the East wall (aligned with West Menders door in the Hub)
  const exitDoorRect: HubRect = {
    x: ax + aw - DOOR_THICKNESS + 2,
    y: cyRoom + 4 - Math.round(DOOR_LONG_SPAN / 2),
    w: DOOR_THICKNESS,
    h: DOOR_LONG_SPAN,
  };

  const rectsById: Record<MendersInteractableId, HubRect> = {
    menders_cradle: cradleRect,
    menders_bench: benchRect,
    door_menders_exit: exitDoorRect,
  };

  return MENDERS_INTERACTABLE_DEFS.map((def) => {
    const rect = rectsById[def.id];
    const { color, accentColor } = resolveHubColors(def);
    return {
      ...def,
      rect,
      cx: rect.x + Math.round(rect.w / 2),
      cy: rect.y + Math.round(rect.h / 2),
      color,
      accentColor,
    };
  });
}

/**
 * Computes pixel-snapped Harvest Room interactables inside the small chop-shop bay.
 * The chalked claim tally slab stays a separate non-interactable object in harvestRoom.ts.
 */
export function buildHarvestRoomLayout(harvestArena: ArenaRect): HubInteractableInstance[] {
  const ax = Math.round(harvestArena.x);
  const ay = Math.round(harvestArena.y);
  const aw = Math.round(harvestArena.w);
  const ah = Math.round(harvestArena.h);
  const cxRoom = ax + Math.round(aw / 2);

  // Front right: scarred workbench (keeps Harvest faction tab reachable)
  const benchW = 60;
  const benchH = 36;
  const benchRect: HubRect = {
    x: ax + aw - 44 - benchW,
    y: ay + ah - 38 - benchH,
    w: benchW,
    h: benchH,
  };

  // Return doorway mounted flush on the North (top) wall, opposite the Hub's south door
  const exitDoorRect: HubRect = {
    x: cxRoom - Math.round(DOOR_LONG_SPAN / 2),
    y: ay - 2,
    w: DOOR_LONG_SPAN,
    h: DOOR_THICKNESS,
  };

  const rectsById: Record<HarvestInteractableId, HubRect> = {
    harvest_bench: benchRect,
    door_harvest_exit: exitDoorRect,
  };

  return HARVEST_INTERACTABLE_DEFS.map((def) => {
    const rect = rectsById[def.id];
    const { color, accentColor } = resolveHubColors(def);
    return {
      ...def,
      rect,
      cx: rect.x + Math.round(rect.w / 2),
      cy: rect.y + Math.round(rect.h / 2),
      color,
      accentColor,
    };
  });
}

/**
 * Computes pixel-snapped Chorus-Bound Room interactables inside the server-cathedral bay.
 * Entrance doorway sits on the WEST wall, opposite the Hub's east door.
 */
export function buildChorusRoomLayout(chorusArena: ArenaRect): HubInteractableInstance[] {
  const ax = Math.round(chorusArena.x);
  const ay = Math.round(chorusArena.y);
  const aw = Math.round(chorusArena.w);
  const ah = Math.round(chorusArena.h);
  const cyRoom = ay + Math.round(ah / 2);

  // Center-east focal point: captured Data-Spire (opens Chorus-Bound faction tab)
  const spireW = 44;
  const spireH = 30;
  const spireRect: HubRect = {
    x: ax + Math.round(aw * 0.64) - Math.round(spireW / 2),
    y: cyRoom - Math.round(spireH / 2),
    w: spireW,
    h: spireH,
  };

  // Return doorway mounted flush on the West wall, opposite the Hub's east door
  const exitDoorRect: HubRect = {
    x: ax - 2,
    y: cyRoom - Math.round(DOOR_LONG_SPAN / 2),
    w: DOOR_THICKNESS,
    h: DOOR_LONG_SPAN,
  };

  const rectsById: Record<ChorusInteractableId, HubRect> = {
    chorus_spire: spireRect,
    door_chorus_exit: exitDoorRect,
  };

  return CHORUS_INTERACTABLE_DEFS.map((def) => {
    const rect = rectsById[def.id];
    const { color, accentColor } = resolveHubColors(def);
    return {
      ...def,
      rect,
      cx: rect.x + Math.round(rect.w / 2),
      cy: rect.y + Math.round(rect.h / 2),
      color,
      accentColor,
    };
  });
}

export function buildHubLayoutForRoom(
  roomId: HubRoomId,
  roomArena: ArenaRect
): HubInteractableInstance[] {
  if (roomId === 'menders') return buildMendersRoomLayout(roomArena);
  if (roomId === 'harvest') return buildHarvestRoomLayout(roomArena);
  if (roomId === 'chorus') return buildChorusRoomLayout(roomArena);
  return buildHubLayout(roomArena);
}

/**
 * Returns the single closest interactable whose interaction radius contains (px, py),
 * or null if none are in range.
 */
export function findClosestHubInteractable(
  items: readonly HubInteractableInstance[],
  px: number,
  py: number
): HubInteractableInstance | null {
  let closest: HubInteractableInstance | null = null;
  let bestDist = Infinity;

  for (const item of items) {
    const dist = Math.hypot(px - item.cx, py - item.cy);
    if (dist <= item.interactRadius && dist < bestDist) {
      bestDist = dist;
      closest = item;
    }
  }

  return closest;
}

/**
 * Returns whether a Hub or faction-room interactable is active for the current onboarding step.
 * - 'hub_intro': only the Tuner is active.
 * - 'faction_tour': faction doors/exits plus the one tour object in each faction room.
 * - 'core_terminal': the Archive terminal and the Tuner.
 * - all other steps (including 'done'): everything behaves normally.
 */
export function isHubInteractableAllowed(
  item: HubInteractableInstance,
  onboardingStep: OnboardingStep
): boolean {
  if (onboardingStep === 'hub_intro') {
    return item.kind === 'tuner';
  }
  if (onboardingStep === 'faction_tour') {
    return (
      item.kind === 'door' ||
      item.id === 'menders_cradle' ||
      item.id === 'harvest_bench' ||
      item.id === 'chorus_spire'
    );
  }
  if (onboardingStep === 'core_terminal') {
    return item.id === 'archive' || item.kind === 'tuner';
  }
  return true;
}
