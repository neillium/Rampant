import { getFactionDef, type FactionId } from './factions';
import { getFactionTheme } from './theme';
import type { ArenaRect } from './engineTypesFallback';

export type HubInteractableId =
  | 'tether_portal'
  | 'collections'
  | 'upgrades'
  | 'door_menders'
  | 'door_harvest'
  | 'door_chorus';

export type HubTargetTab = 'loadout' | 'perks' | 'upgrades' | 'factions';

export type HubObjectKind = 'tether_portal' | 'collections' | 'upgrades' | 'door';

export type HubDoorDirection = 'west' | 'south' | 'east';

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
  /** Terminal tab id opened on interact (exact existing TerminalTab ids). */
  targetTab: HubTargetTab;
  /** Always draw the object name label (true for faction doors). */
  alwaysShowLabel: boolean;
  /** Optional faction association for the three faction doors. */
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
export const HUB_INTERACTABLE_DEFS: readonly HubInteractableDef[] = [
  {
    id: 'tether_portal',
    kind: 'tether_portal',
    label: 'TETHER PORTAL',
    targetTab: 'loadout',
    alwaysShowLabel: false,
    interactRadius: 136,
  },
  {
    id: 'collections',
    kind: 'collections',
    label: 'COLLECTIONS',
    targetTab: 'perks',
    alwaysShowLabel: false,
    interactRadius: 64,
  },
  {
    id: 'upgrades',
    kind: 'upgrades',
    label: 'UPGRADES',
    targetTab: 'upgrades',
    alwaysShowLabel: false,
    interactRadius: 64,
  },
  {
    id: 'door_menders',
    kind: 'door',
    label: 'MENDERS',
    targetTab: 'factions',
    alwaysShowLabel: true,
    factionId: 'vanguard',
    doorDir: 'west',
    interactRadius: 72,
  },
  {
    id: 'door_harvest',
    kind: 'door',
    label: 'HARVEST',
    targetTab: 'factions',
    alwaysShowLabel: true,
    factionId: 'wardens',
    doorDir: 'south',
    interactRadius: 72,
  },
  {
    id: 'door_chorus',
    kind: 'door',
    label: 'CHORUS-BOUND',
    targetTab: 'factions',
    alwaysShowLabel: true,
    factionId: 'brokers',
    doorDir: 'east',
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
  return { color: menderTheme.primary, accentColor: menderTheme.secondary };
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

  // Enlarged centerpiece dais near top-center (~1.8x previous 68x44 footprint on 2px art grid)
  const portalW = 124;
  const portalH = 80;
  const portalRect: HubRect = {
    x: cxRoom - Math.round(portalW / 2),
    y: ay + 34,
    w: portalW,
    h: portalH,
  };

  // Symmetrical upper-third flanking stations (only nudge outward if overlapping portal on ultra-narrow rooms)
  const stationW = 46;
  const stationH = 34;
  const baseSideOffset = Math.max(96, Math.min(Math.round(aw * 0.27), 240));
  const minSafeOffset = Math.round(portalW / 2) + Math.round(stationW / 2) + 16;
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

  const rectsById: Record<HubInteractableId, HubRect> = {
    tether_portal: portalRect,
    collections: collectionsRect,
    upgrades: upgradesRect,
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
