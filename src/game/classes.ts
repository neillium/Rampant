export type ClassId = 'conduit' | 'firewall' | 'glitch' | 'compiler';

export interface ClassCardDef {
  id: ClassId;
  name: string;
  subtitle: string;
  description: string;
  locked: boolean;
}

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
  {
    id: 'compiler',
    name: 'THE COMPILER',
    subtitle: 'Archivist',
    description: 'Glass-cannon summoner with orbiting micro-drones.',
    locked: false,
  },
] as const;
