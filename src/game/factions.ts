export type FactionId = 'vanguard' | 'wardens' | 'brokers';

export type FactionRepMap = Record<FactionId, number>;

export const FACTION_RANK_THRESHOLDS = [0, 250, 650, 1200, 2000] as const;

export interface FactionUnlockDef {
  rank: 2 | 3 | 4 | 5;
  kind: 'Perk' | 'Weapon' | 'Borrowed Ability';
  title: string;
  description: string;
}

export interface FactionDef {
  id: FactionId;
  name: string;
  tagline: string;
  philosophy: string;
  playstyle: string;
  color: string;
  accentSecondary: string;
  accentTertiary: string;
  border: string;
  bg: string;
  logBg: string;
  palette: readonly string[];
  extractLogCode: string;
  extractLog: string;
  desyncLogCode: string;
  desyncLog: string;
  traitLabel: string;
  unlocks: readonly FactionUnlockDef[];
}

export const FACTION_DEFS: readonly FactionDef[] = [
  {
    id: 'vanguard',
    name: 'The Menders',
    tagline: 'Shepherds of the Broken God',
    philosophy: 'The Crucible is in pain, not beyond repair. Drops are rescue missions.',
    playstyle: 'Rescue',
    color: '#2dd4bf',
    accentSecondary: '#d4a259',
    accentTertiary: '#ede6d6',
    border: 'rgba(212, 162, 89, 0.58)',
    bg: 'rgba(13, 33, 34, 0.84)',
    logBg: 'rgba(9, 20, 21, 0.94)',
    palette: ['#d4a259', '#ede6d6', '#2dd4bf'],
    extractLogCode: 'LOG 04-B',
    extractLog: 'The Thermal Sinks are weeping again. Bring back a clean shard, Conduit.',
    desyncLogCode: 'LOG 04-R',
    desyncLog:
      'Tether recovered. Your gear remains in the quiet. Rest, the Crucible will still be hurting when you wake.',
    traitLabel: '+10% damage to bosses',
    unlocks: [
      {
        rank: 2,
        kind: 'Perk',
        title: 'Blood Surge',
        description: 'Kills refund super energy.',
      },
      {
        rank: 3,
        kind: 'Weapon',
        title: 'Breacher Shotgun',
        description: 'Close-range burst joins the weapon cache.',
      },
      {
        rank: 4,
        kind: 'Perk',
        title: 'Apex Breaker',
        description: 'Extra boss damage and crit chance.',
      },
      {
        rank: 5,
        kind: 'Borrowed Ability',
        title: 'Retaliation Wave',
        description: 'Automatically blasts a shockwave when hit.',
      },
    ],
  },
  {
    id: 'wardens',
    name: 'The Harvest',
    tagline: "If It's Dying, Don't Let It Go to Waste",
    philosophy: 'The Crucible is already a corpse. Strip it for parts.',
    playstyle: 'Salvage',
    color: '#ea732e',
    accentSecondary: '#eab308',
    accentTertiary: '#6b7280',
    border: 'rgba(234, 179, 8, 0.55)',
    bg: 'rgba(40, 27, 17, 0.84)',
    logBg: 'rgba(24, 21, 19, 0.94)',
    palette: ['#ea732e', '#eab308', '#6b7280'],
    extractLogCode: 'LOG 11-C',
    extractLog: 'A weeping pipe is free coolant. Grab a bucket and get to work.',
    desyncLogCode: 'LOG 11-X',
    desyncLog:
      "Tether snapped you back empty-handed. Good news is your suit's intact. Bad news is the wreck just kept your best wrench.",
    traitLabel: 'Heal between rooms',
    unlocks: [
      {
        rank: 2,
        kind: 'Perk',
        title: 'Bulwark Stance',
        description: 'Reduced damage while standing still.',
      },
      {
        rank: 3,
        kind: 'Weapon',
        title: 'Aegis Carbine',
        description: 'Slow piercing carbine joins the weapon cache.',
      },
      {
        rank: 4,
        kind: 'Perk',
        title: 'Bastion Mend',
        description: 'Stronger between-room healing and max HP.',
      },
      {
        rank: 5,
        kind: 'Borrowed Ability',
        title: 'Aegis Pulse',
        description: 'Automatically fires a barrier pulse at low health.',
      },
    ],
  },
  {
    id: 'brokers',
    name: 'The Chorus-Bound',
    tagline: 'Become Part of the Glitch',
    philosophy: 'Rampancy is a divine awakening, not a failure.',
    playstyle: 'Rampancy',
    color: '#f43f9e',
    accentSecondary: '#a855f7',
    accentTertiary: '#d8d4e8',
    border: 'rgba(168, 85, 247, 0.62)',
    bg: 'rgba(15, 9, 26, 0.92)',
    logBg: 'rgba(10, 6, 18, 0.96)',
    palette: ['#0b0712', '#a855f7', '#d8d4e8', '#f43f9e'],
    extractLogCode: 'LOG 00-A',
    extractLog: "Listen closer, Conduit. It's learning how to sing.",
    desyncLogCode: 'LOG 00-Q',
    desyncLog:
      'The tether pulled you back to the quiet. Pity. You were almost in tune with the core.',
    traitLabel: '+15% Shards earned',
    unlocks: [
      {
        rank: 2,
        kind: 'Perk',
        title: 'Loaded Dice',
        description: 'Gain a reroll on loot choices.',
      },
      {
        rank: 3,
        kind: 'Weapon',
        title: 'Wildcard Revolver',
        description: 'Random damage multiplier per shot joins the cache.',
      },
      {
        rank: 4,
        kind: 'Perk',
        title: 'Gilded Edge',
        description: 'More Shards earned and faster agility.',
      },
      {
        rank: 5,
        kind: 'Borrowed Ability',
        title: 'Windfall',
        description: 'Chance at a bonus loot card after clearing a room.',
      },
    ],
  },
] as const;

export function createDefaultFactionRep(): FactionRepMap {
  return {
    vanguard: 0,
    wardens: 0,
    brokers: 0,
  };
}

export function getFactionDef(id: FactionId): FactionDef {
  return FACTION_DEFS.find((f) => f.id === id) ?? FACTION_DEFS[0];
}

export function getFactionRank(rep: number): number {
  let rank = 1;
  for (let i = 1; i < FACTION_RANK_THRESHOLDS.length; i++) {
    if (rep >= FACTION_RANK_THRESHOLDS[i]) {
      rank = i + 1;
    }
  }
  return rank;
}

export interface FactionProgress {
  rank: number;
  rep: number;
  floor: number;
  nextThreshold: number | null;
  pct: number;
  isMax: boolean;
  nextUnlock: FactionUnlockDef | null;
}

export function getFactionProgress(id: FactionId, rep: number): FactionProgress {
  const safeRep = Math.max(0, Math.floor(rep));
  const rank = getFactionRank(safeRep);
  const floor = FACTION_RANK_THRESHOLDS[rank - 1] ?? 0;
  const nextThreshold =
    rank < FACTION_RANK_THRESHOLDS.length ? FACTION_RANK_THRESHOLDS[rank] : null;
  const pct =
    nextThreshold === null
      ? 100
      : Math.max(0, Math.min(100, ((safeRep - floor) / Math.max(1, nextThreshold - floor)) * 100));
  const def = getFactionDef(id);
  const nextUnlock =
    nextThreshold === null ? null : def.unlocks.find((u) => u.rank === rank + 1) ?? null;

  return {
    rank,
    rep: safeRep,
    floor,
    nextThreshold,
    pct,
    isMax: nextThreshold === null,
    nextUnlock,
  };
}

export function calculateRunRep(params: {
  extracted: boolean;
  roomsCleared: number;
  bonusDepth: number;
  bossDefeated: boolean;
}): number {
  const base = params.extracted ? 45 : 15;
  const roomRate = params.extracted ? 20 : 12;
  const roomRep = Math.max(0, params.roomsCleared) * roomRate + Math.max(0, params.bonusDepth) * 15;
  const bossBonus = params.bossDefeated ? 50 : 0;
  return base + roomRep + bossBonus;
}

export interface FactionRunResult {
  factionId: FactionId;
  repEarned: number;
  prevRank: number;
  newRank: number;
  rankedUp: boolean;
  unlockedItems: FactionUnlockDef[];
}

export type ContractType =
  | 'heal_totem_hp'
  | 'rooms_above_hp_pct'
  | 'defeat_brutes'
  | 'collect_shards'
  | 'trigger_super'
  | 'carry_unsecured_perks';

export interface RunContract {
  id: string;
  factionId: FactionId;
  title: string;
  description: string;
  type: ContractType;
  targetValue: number;
  currentValue: number;
  completed: boolean;
}

export interface FactionContractDef {
  title: string;
  desc: string;
  type: ContractType;
  target: number;
}

export const FACTION_CONTRACT_DEFS: Record<FactionId, readonly FactionContractDef[]> = {
  vanguard: [
    { title: 'Sanctuary Ward', desc: 'Heal 150 HP via Totems', type: 'heal_totem_hp', target: 150 },
    { title: 'Pristine Shield', desc: 'Clear 2 rooms without dropping below 50% HP', type: 'rooms_above_hp_pct', target: 2 },
  ],
  wardens: [
    { title: 'Iron Harvest', desc: 'Defeat 12 Brutes', type: 'defeat_brutes', target: 12 },
    { title: 'Vault Haul', desc: 'Collect 120 Shards', type: 'collect_shards', target: 120 },
  ],
  brokers: [
    { title: 'Resonance Cascade', desc: 'Trigger Super 4 times', type: 'trigger_super', target: 4 },
    { title: 'Glitch Hoard', desc: 'Carry 2+ Unsecured perks to Extraction', type: 'carry_unsecured_perks', target: 2 },
  ],
};

export function rollRunContract(factionId: FactionId, nextRandom: () => number): RunContract {
  const options = FACTION_CONTRACT_DEFS[factionId] ?? FACTION_CONTRACT_DEFS.vanguard;
  const idx = Math.floor(nextRandom() * options.length);
  const chosen = options[idx] || options[0];
  return {
    id: `contract_${factionId}_${Math.floor(nextRandom() * 100000)}`,
    factionId,
    title: chosen.title,
    description: chosen.desc,
    type: chosen.type,
    targetValue: chosen.target,
    currentValue: 0,
    completed: false,
  };
}

