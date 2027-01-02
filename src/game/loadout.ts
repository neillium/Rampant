export type LoadoutId = 'insurance' | 'supplyCache' | 'reviveToken' | 'emergencyBailout';

export interface LoadoutDef {
  id: LoadoutId;
  name: string;
  description: string;
  cost: number;
}

export const LOADOUT_DEFS: readonly LoadoutDef[] = [
  {
    id: 'insurance',
    name: 'Insurance',
    description: 'If you die or abandon, secures your highest-rarity unsecured perk.',
    cost: 100,
  },
  {
    id: 'supplyCache',
    name: 'Supply Cache',
    description: 'Start Room 1 with one random secured Rare perk.',
    cost: 120,
  },
  {
    id: 'emergencyBailout',
    name: 'Emergency Bailout',
    description: 'Unlocks mid-Act Emergency Extraction on the Loot screen (keep 60% Shards & secure perks).',
    cost: 150,
  },
  {
    id: 'reviveToken',
    name: 'Revive Token',
    description: 'Once per run, revive at 50% HP with shockwave & invuln.',
    cost: 350,
  },
] as const;

export interface LoadoutSelection {
  insurance: boolean;
  supplyCache: boolean;
  emergencyBailout: boolean;
  reviveToken: boolean;
}

export function createEmptyLoadout(): LoadoutSelection {
  return {
    insurance: false,
    supplyCache: false,
    emergencyBailout: false,
    reviveToken: false,
  };
}

export function getLoadoutCost(selection?: Partial<LoadoutSelection> | null): number {
  if (!selection) return 0;
  let total = 0;
  for (const def of LOADOUT_DEFS) {
    if (selection[def.id]) total += def.cost;
  }
  return total;
}

export function normalizeLoadoutSelection(raw: unknown): LoadoutSelection {
  const result = createEmptyLoadout();
  if (!raw || typeof raw !== 'object') return result;
  const obj = raw as Record<string, unknown>;
  for (const def of LOADOUT_DEFS) {
    result[def.id] = Boolean(obj[def.id]);
  }
  return result;
}

/**
 * Resolves the subset of requested loadout consumables affordable with banked Shards.
 */
export function resolveAffordableLoadout(
  selection: Partial<LoadoutSelection> | null | undefined,
  bankedShards: number
): { selection: LoadoutSelection; totalCost: number } {
  const result = createEmptyLoadout();
  let remaining = Math.max(0, Math.floor(bankedShards));
  let totalCost = 0;
  if (!selection) {
    return { selection: result, totalCost: 0 };
  }
  for (const def of LOADOUT_DEFS) {
    if (selection[def.id] && def.cost <= remaining) {
      result[def.id] = true;
      remaining -= def.cost;
      totalCost += def.cost;
    }
  }
  return { selection: result, totalCost };
}
