import type { ClassId } from './classes';

export type SynergyId =
  | 'stormfront'
  | 'thermal-shock'
  | 'slag-and-shrapnel'
  | 'recursive-crash'
  | 'hive-barrage';

export interface SynergyDef {
  id: SynergyId;
  name: string;
  perks: readonly [string, string];
  toast: string;
  color: string;
  classId?: ClassId;
}

export const HIVE_BARRAGE_ENABLED = false;

export const SYNERGY_DEFS: readonly SynergyDef[] = [
  {
    id: 'stormfront',
    name: 'Stormfront',
    perks: ['phase-pierce', 'chain-spark'],
    toast: 'Piercing bolts chain on every hit',
    color: '#38bdf8',
  },
  {
    id: 'thermal-shock',
    name: 'Thermal Shock',
    perks: ['totem-storm', 'seeking-totem'],
    toast: 'Cryo-slowed foes take +35% Arc zap & shatter',
    color: '#7dd3fc',
    classId: 'conduit',
  },
  {
    id: 'slag-and-shrapnel',
    name: 'Slag & Shrapnel',
    perks: ['fw-ram-force', 'fw-aperture-amp'],
    toast: 'Breach Ram empowers next 3 molten shots',
    color: '#f59e0b',
    classId: 'firewall',
  },
  {
    id: 'recursive-crash',
    name: 'Recursive Crash',
    perks: ['gl-decoy-blast', 'gl-crash-amp'],
    toast: 'Crash detonates & drops a Phase decoy',
    color: '#a78bfa',
    classId: 'glitch',
  },
  ...(HIVE_BARRAGE_ENABLED
    ? [
        {
          id: 'hive-barrage' as const,
          name: 'Hive Barrage',
          perks: ['cp-extra-drone', 'cp-killswitch-amp'] as const,
          toast: 'Jade gravity drones lock & compress during Super',
          color: '#10b981',
          classId: 'compiler' as const,
        },
      ]
    : []),
] as const;

export const SYNERGY_PERK_NAMES: Record<string, string> = {
  'phase-pierce': 'Phase Lance',
  'chain-spark': 'Volt Tether',
  'totem-storm': 'Storm Conduit',
  'seeking-totem': 'Seeking Totem',
  'fw-ram-force': 'Piston Charge',
  'fw-aperture-amp': 'Aperture Lens',
  'gl-decoy-blast': 'Volatility Core',
  'gl-crash-amp': 'Fatal Exception',
  'cp-extra-drone': 'Extra Drone',
  'cp-killswitch-amp': 'Kill-Switch Overclock',
};

export interface HalfOwnedSynergy {
  synergy: SynergyDef;
  ownedPerkId: string;
  ownedPerkName: string;
  partnerPerkId: string;
  partnerPerkName: string;
}

export interface SynergyBuildSummary {
  unlocked: SynergyDef[];
  halfOwned: HalfOwnedSynergy[];
}

export function getSynergyById(id: SynergyId): SynergyDef | undefined {
  return SYNERGY_DEFS.find((s) => s.id === id);
}

export function getActiveSynergies(ownedBaseIds: Iterable<string>): SynergyDef[] {
  const owned = ownedBaseIds instanceof Set ? ownedBaseIds : new Set(ownedBaseIds);
  return SYNERGY_DEFS.filter((syn) => owned.has(syn.perks[0]) && owned.has(syn.perks[1]));
}

export function getSynergyBuildSummary(
  ownedBaseIds: Iterable<string>,
  classId?: ClassId
): SynergyBuildSummary {
  const owned = ownedBaseIds instanceof Set ? ownedBaseIds : new Set(ownedBaseIds);
  const unlocked: SynergyDef[] = [];
  const halfOwned: HalfOwnedSynergy[] = [];

  for (const syn of SYNERGY_DEFS) {
    const [a, b] = syn.perks;
    const hasA = owned.has(a);
    const hasB = owned.has(b);

    if (hasA && hasB) {
      unlocked.push(syn);
    } else if ((hasA || hasB) && (!syn.classId || !classId || syn.classId === classId)) {
      const ownedPerkId = hasA ? a : b;
      const partnerPerkId = hasA ? b : a;
      halfOwned.push({
        synergy: syn,
        ownedPerkId,
        ownedPerkName: SYNERGY_PERK_NAMES[ownedPerkId] ?? ownedPerkId,
        partnerPerkId,
        partnerPerkName: SYNERGY_PERK_NAMES[partnerPerkId] ?? partnerPerkId,
      });
    }
  }

  return { unlocked, halfOwned };
}

export function hasSynergy(ownedBaseIds: Iterable<string>, id: SynergyId): boolean {
  const syn = getSynergyById(id);
  if (!syn) return false;
  const owned = ownedBaseIds instanceof Set ? ownedBaseIds : new Set(ownedBaseIds);
  return owned.has(syn.perks[0]) && owned.has(syn.perks[1]);
}

export function getSynergiesCompletedByPerk(
  candidateBaseId: string,
  ownedBaseIds: Iterable<string>
): SynergyDef[] {
  const owned = ownedBaseIds instanceof Set ? ownedBaseIds : new Set(ownedBaseIds);
  if (owned.has(candidateBaseId)) return [];
  return SYNERGY_DEFS.filter((syn) => {
    const [a, b] = syn.perks;
    if (candidateBaseId === a) return owned.has(b);
    if (candidateBaseId === b) return owned.has(a);
    return false;
  });
}
