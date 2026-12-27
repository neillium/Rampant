export type ClassId = 'conduit' | 'firewall' | 'glitch' | 'compiler';

export interface ClassCardDef {
  id: ClassId;
  name: string;
  subtitle: string;
  description: string;
  locked: boolean;
}

export const COMPILER_ACTIVE = false;

export const CLASS_CARD_DEFS: readonly ClassCardDef[] = [
  {
    id: 'conduit',
    name: 'THE CONDUIT',
    subtitle: 'Space Shaman',
    description:
      'Area control and sustain. Drops a Harmonic Totem that heals inside its ring and chains arc-lightning. Super: Tempest Overdrive.',
    locked: false,
  },
  {
    id: 'firewall',
    name: 'THE FIREWALL',
    subtitle: 'Breacher',
    description:
      'Heavy-chassis bulwark. Projects directional Aegis Barricades, Breach Ram shockwave slams, and Lockdown Protocol domes.',
    locked: false,
  },
  {
    id: 'glitch',
    name: 'THE GLITCH',
    subtitle: 'Phase-Runner',
    description:
      'Fast, high-risk striker. Phases through enemies with Echo Blink-Strikes, drops Swap Protocol decoy mines, chains kills via Chain Leak, and detonates System Crash.',
    locked: false,
  },
  ...(COMPILER_ACTIVE
    ? [
        {
          id: 'compiler' as const,
          name: 'THE COMPILER',
          subtitle: 'Archivist',
          description: 'Glass-cannon summoner with orbiting micro-drones.',
          locked: false,
        },
      ]
    : []),
] as const;

export interface ClassMasteryDef {
  classId: ClassId;
  name: string;
  bonusLabel: string;
  shortBonus: string;
  color: string;
}

export const CLASS_MASTERY_ORDER: readonly ClassId[] = [
  'conduit',
  'firewall',
  'glitch',
  ...(COMPILER_ACTIVE ? (['compiler'] as const) : []),
] as const;

export const CLASS_MASTERY_DEFS: Record<ClassId, ClassMasteryDef> = {
  conduit: {
    classId: 'conduit',
    name: 'The Conduit',
    bonusLabel: '+5% Super Charge Rate',
    shortBonus: '+5% Super',
    color: '#22d3ee',
  },
  firewall: {
    classId: 'firewall',
    name: 'The Firewall',
    bonusLabel: '+15 Max HP',
    shortBonus: '+15 HP',
    color: '#f59e0b',
  },
  glitch: {
    classId: 'glitch',
    name: 'The Glitch',
    bonusLabel: '+5% Move Speed',
    shortBonus: '+5% Speed',
    color: '#a855f7',
  },
  compiler: {
    classId: 'compiler',
    name: 'The Compiler',
    bonusLabel: '+10% Core Shard Yield',
    shortBonus: '+10% Shards',
    color: '#34d399',
  },
};

