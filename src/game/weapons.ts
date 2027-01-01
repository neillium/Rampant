import { FactionId, FactionRepMap, getFactionRank } from './factions';
import {
  clampPerkXp,
  getDefaultWeaponTier,
  PerkProgressRecord,
  PerkTier,
  tierToRarity,
} from './perkLevels';
import { createFreshSeed, SeededRng } from './rng';
import { EquippedWeapon, PendingWeaponCache, Rarity, WeaponId } from './types';

export const WEAPON_REROLL_COST = 15;
export const WEAPON_CACHE_VERSION = 6;

export const DEFAULT_WEAPON_MAX_RANGE = 400;

interface WeaponBlueprint {
  id: WeaponId;
  name: string;
  summary: string;
  detail: string;
  maxRange: number;
  factionId?: FactionId;
}

const WEAPON_BLUEPRINTS: readonly WeaponBlueprint[] = [
  {
    id: 'stormcaller',
    name: 'Stormcaller Rifle',
    summary: 'Every 4th shot surges & chains ×3',
    detail: 'Balanced energy rifle whose 4th shot deals bonus damage and arcs lightning to 3 foes.',
    maxRange: 445,
  },
  {
    id: 'ricochet',
    name: 'Ricochet Cannon',
    summary: 'Bolts ricochet between foes and walls ×2',
    detail: 'Heavy bolts bounce between enemies, then off walls, striking up to three targets.',
    maxRange: 420,
  },
  {
    id: 'stillpoint',
    name: 'Stillpoint SMG',
    summary: 'Much faster fire while standing still',
    detail: 'Hold your position to unleash a rapid storm of bolts; dodge at normal cadence.',
    maxRange: 315,
  },
  {
    id: 'gravity',
    name: 'Gravity Well Launcher',
    summary: 'Slow orbs pull enemies together',
    detail: 'Impacts open a brief pull field that drags nearby foes into the center.',
    maxRange: 430,
  },
  {
    id: 'lastlight',
    name: 'Last Light Pistol',
    summary: 'Stronger at low health',
    detail: 'Gains rising bonus damage as your hull drops toward critical.',
    maxRange: 330,
  },
  {
    id: 'overcharge',
    name: 'Overcharge Beam',
    summary: 'Hold-fire beam ramps damage',
    detail: 'Sustained lock intensifies damage over time, slowing movement while firing.',
    maxRange: 410,
  },
] as const;

const FACTION_WEAPONS: Record<FactionId, WeaponBlueprint> = {
  vanguard: {
    id: 'vanguard_shotgun',
    name: 'Breacher Shotgun',
    summary: 'Close-range 5-pellet burst',
    detail: 'The Menders Rank 3 weapon. Devastating spread up close with shorter range.',
    maxRange: 240,
    factionId: 'vanguard',
  },
  wardens: {
    id: 'wardens_carbine',
    name: 'Aegis Carbine',
    summary: 'Slow heavy piercing shots',
    detail: 'The Harvest Rank 3 weapon. Precision high-impact rounds punch through distant foes.',
    maxRange: 590,
    factionId: 'wardens',
  },
  brokers: {
    id: 'brokers_revolver',
    name: 'Wildcard Revolver',
    summary: 'Random damage multiplier per shot',
    detail: 'The Chorus-Bound Rank 3 weapon. Every round rolls 0.6× to 2.25× damage.',
    maxRange: 340,
    factionId: 'brokers',
  },
};

const WEAPON_RANGE_BY_ID: Record<WeaponId, number> = {
  stormcaller: 445,
  ricochet: 420,
  stillpoint: 315,
  gravity: 430,
  lastlight: 330,
  overcharge: 410,
  vanguard_shotgun: 240,
  wardens_carbine: 590,
  brokers_revolver: 340,
};

export function getWeaponMaxRange(
  weapon: EquippedWeapon | WeaponId | null | undefined
): number {
  if (!weapon) return DEFAULT_WEAPON_MAX_RANGE;
  if (typeof weapon === 'string') {
    return WEAPON_RANGE_BY_ID[weapon] ?? DEFAULT_WEAPON_MAX_RANGE;
  }
  const archetypeRange = WEAPON_RANGE_BY_ID[weapon.id];
  if (typeof archetypeRange === 'number' && archetypeRange > 0) {
    return archetypeRange;
  }
  if (typeof weapon.maxRange === 'number' && Number.isFinite(weapon.maxRange) && weapon.maxRange > 0) {
    return weapon.maxRange;
  }
  return DEFAULT_WEAPON_MAX_RANGE;
}

export const RARITY_POWER: Record<Rarity, number> = {
  common: 1.0,
  uncommon: 1.1,
  rare: 1.2,
  epic: 1.32,
  legendary: 1.46,
};

export interface WeaponMutatorEntry {
  name: string;
  desc: string;
  keyword?: 'Corrupted' | 'Fractured' | 'Slow';
}

export interface WeaponMutatorInfo extends WeaponMutatorEntry {
  rarity: 'epic' | 'legendary';
  purple: WeaponMutatorEntry;
  exotic?: WeaponMutatorEntry;
}

const WEAPON_MUTATORS: Partial<
  Record<WeaponId, { purple: WeaponMutatorEntry; exotic: WeaponMutatorEntry }>
> = {
  gravity: {
    purple: {
      name: 'Tether Pull',
      keyword: 'Corrupted',
      desc: 'Gravity orbs pull nearby foes inward and apply Corrupted.',
    },
    exotic: {
      name: 'Collapse Detonation',
      keyword: 'Corrupted',
      desc: 'Orbs implode on expiry or obstacle hit, applying Corrupted & Slow.',
    },
  },
  vanguard_shotgun: {
    purple: {
      name: 'Tight Choke',
      keyword: 'Fractured',
      desc: 'All 5 pellets hitting one target trigger a shockwave & Fractured.',
    },
    exotic: {
      name: 'Super-Slag Shells',
      keyword: 'Fractured',
      desc: 'Every 3rd blast fires molten shells that apply Fractured & bonus Super.',
    },
  },
  wardens_carbine: {
    purple: {
      name: 'Suppressing Round',
      keyword: 'Slow',
      desc: 'Shots piercing 2+ foes apply Slow to every target struck.',
    },
    exotic: {
      name: 'Rail Partition',
      keyword: 'Slow',
      desc: 'Shots leave a 0.6s static line that zaps & Slows crossing foes.',
    },
  },
  stillpoint: {
    purple: {
      name: 'Anchor Bolt',
      desc: 'Every 4th still shot fires a heavier piercing bolt with knockback.',
    },
    exotic: {
      name: 'Turret Overdrive',
      desc: 'Standing still 0.8s+ grants +1 bounce and +25% crit damage.',
    },
  },
  ricochet: {
    purple: {
      name: 'Kinetic Split',
      desc: 'First bounce can split into 2 mini-bolts at a shallow angle.',
    },
    exotic: {
      name: 'Pinball Core',
      desc: 'Each bounce increases that bolt’s damage by +25%.',
    },
  },
  lastlight: {
    purple: {
      name: 'Adrenaline Surge',
      desc: 'Below 50% HP, hits can spark +1 HP or -0.2s ability cooldown.',
    },
    exotic: {
      name: 'Brinkbreaker',
      desc: 'Below 40% HP, every shot gains +1 pierce and a crimson tracer trail.',
    },
  },
  brokers_revolver: {
    purple: {
      name: 'Loaded Cylinder',
      desc: 'Every 6th shot guarantees 1.75×+ damage with a crisp gold flash.',
    },
    exotic: {
      name: 'Jackpot Cascade',
      desc: 'Shots rolling 2.0×+ burst into Shard sparks & chain lightning ×1.',
    },
  },
  stormcaller: {
    purple: {
      name: 'Capacitor Overrun',
      desc: 'Surges every 3rd shot instead of 4th and chains to 4 targets.',
    },
    exotic: {
      name: 'Ball Lightning',
      desc: 'Surged shots chain to 5 targets and leave a crackling static pulse.',
    },
  },
  overcharge: {
    purple: {
      name: 'Stabilized Gimbal',
      desc: 'Halves firing slow and ramps beam heat 25% faster.',
    },
    exotic: {
      name: 'Prismatic Split',
      desc: 'At max heat, beam forks from the locked target to 2–3 nearby enemies for 40% damage.',
    },
  },
};

export function getWeaponMutatorInfo(
  id: WeaponId,
  rarity: Rarity
): WeaponMutatorInfo | null {
  if (rarity !== 'epic' && rarity !== 'legendary') return null;
  const entry = WEAPON_MUTATORS[id];
  if (!entry) return null;
  if (rarity === 'epic') {
    return {
      rarity: 'epic',
      ...entry.purple,
      purple: entry.purple,
    };
  }
  return {
    rarity: 'legendary',
    ...entry.exotic,
    purple: entry.purple,
    exotic: entry.exotic,
  };
}

function instantiateWeapon(
  bp: WeaponBlueprint,
  weaponProgress?: Record<string, PerkProgressRecord>
): EquippedWeapon {
  const saved = weaponProgress?.[bp.id];
  const savedTier: PerkTier = saved?.tier ?? getDefaultWeaponTier();
  const savedXp = saved ? clampPerkXp(savedTier, saved.xp) : 0;
  const rarity = tierToRarity(savedTier);
  return {
    id: bp.id,
    name: bp.name,
    rarity,
    summary: bp.summary,
    detail: bp.detail,
    powerMult: RARITY_POWER[rarity],
    maxRange: bp.maxRange,
    factionId: bp.factionId,
    xp: savedXp,
  };
}

/** Default starter weapon used by the tutorial dive (no loadout screen). */
export function createDefaultTutorialWeapon(): EquippedWeapon {
  return instantiateWeapon(WEAPON_BLUEPRINTS[0]);
}

export function rollWeaponChoices(
  count = 3,
  faction?: { id: FactionId; rank: number },
  rng: () => number = Math.random,
  weaponProgress?: Record<string, PerkProgressRecord>
): EquippedWeapon[] {
  const pool = [...WEAPON_BLUEPRINTS];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  const hasFactionWeapon = Boolean(faction && faction.rank >= 3);
  const picked: WeaponBlueprint[] = hasFactionWeapon && faction
    ? [FACTION_WEAPONS[faction.id], ...pool.slice(0, Math.max(0, count - 1))]
    : pool.slice(0, Math.min(count, pool.length));

  // Shuffle order so faction weapon appears organically in the cache
  for (let i = picked.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [picked[i], picked[j]] = [picked[j], picked[i]];
  }

  return picked.map((bp) => instantiateWeapon(bp, weaponProgress));
}

const VALID_FACTION_IDS: readonly FactionId[] = ['vanguard', 'wardens', 'brokers'];
const VALID_WEAPON_IDS = new Set<string>([
  ...WEAPON_BLUEPRINTS.map((b) => b.id),
  ...Object.values(FACTION_WEAPONS).map((b) => b.id),
]);
const VALID_RARITIES = new Set<string>(['common', 'uncommon', 'rare', 'epic', 'legendary']);

function isValidEquippedWeapon(value: unknown): value is EquippedWeapon {
  if (!value || typeof value !== 'object') return false;
  const w = value as Partial<EquippedWeapon>;
  return (
    typeof w.id === 'string' &&
    VALID_WEAPON_IDS.has(w.id) &&
    typeof w.name === 'string' &&
    w.name.length > 0 &&
    typeof w.rarity === 'string' &&
    VALID_RARITIES.has(w.rarity) &&
    typeof w.summary === 'string' &&
    typeof w.detail === 'string' &&
    typeof w.powerMult === 'number' &&
    Number.isFinite(w.powerMult) &&
    w.powerMult > 0
  );
}

export function isValidPendingWeaponCache(value: unknown): value is PendingWeaponCache {
  if (!value || typeof value !== 'object') return false;
  const cache = value as Partial<PendingWeaponCache>;
  if (cache.version !== WEAPON_CACHE_VERSION) return false;
  if (typeof cache.seed !== 'number' || !Number.isFinite(cache.seed) || cache.seed === 0) {
    return false;
  }
  if (!cache.choices || typeof cache.choices !== 'object') return false;
  for (const fid of VALID_FACTION_IDS) {
    const list = cache.choices[fid];
    if (!Array.isArray(list) || list.length !== 3) return false;
    if (!list.every(isValidEquippedWeapon)) return false;
  }
  return true;
}

const ALL_WEAPON_BLUEPRINTS_BY_ID: Record<string, WeaponBlueprint> = Object.fromEntries([
  ...WEAPON_BLUEPRINTS.map((bp) => [bp.id, bp] as const),
  ...Object.values(FACTION_WEAPONS).map((bp) => [bp.id, bp] as const),
]);

function refreshWeaponFromProgress(
  weapon: EquippedWeapon,
  weaponProgress?: Record<string, PerkProgressRecord>
): { weapon: EquippedWeapon; changed: boolean } {
  const bp = ALL_WEAPON_BLUEPRINTS_BY_ID[weapon.id];
  if (!bp) return { weapon, changed: false };
  const fresh = instantiateWeapon(bp, weaponProgress);
  const changed =
    fresh.rarity !== weapon.rarity ||
    fresh.powerMult !== weapon.powerMult ||
    (fresh.xp ?? 0) !== (weapon.xp ?? 0) ||
    fresh.name !== weapon.name ||
    fresh.summary !== weapon.summary ||
    fresh.detail !== weapon.detail;
  return { weapon: changed ? fresh : weapon, changed };
}

export function syncPendingWeaponCache(
  cache: PendingWeaponCache | null | undefined,
  factionRep: FactionRepMap,
  weaponProgress?: Record<string, PerkProgressRecord>
): { cache: PendingWeaponCache; changed: boolean } {
  if (!isValidPendingWeaponCache(cache)) {
    return {
      cache: rollPendingWeaponCache(factionRep, createFreshSeed(), weaponProgress),
      changed: true,
    };
  }

  let changed = false;
  const nextChoices = { ...cache.choices };

  for (const fid of VALID_FACTION_IDS) {
    const rank = getFactionRank(factionRep[fid] ?? 0);
    const shouldHaveFactionWeapon = rank >= 3;
    const factionWeaponId = FACTION_WEAPONS[fid].id;
    const currentList = cache.choices[fid];
    const hasFactionWeapon = currentList.some((w) => w.id === factionWeaponId);

    if (shouldHaveFactionWeapon !== hasFactionWeapon) {
      const rerollSeed = createFreshSeed();
      const rng = new SeededRng(rerollSeed);
      nextChoices[fid] = rollWeaponChoices(
        3,
        { id: fid, rank },
        () => rng.next(),
        weaponProgress
      );
      changed = true;
      continue;
    }

    let listChanged = false;
    const refreshedList = currentList.map((w) => {
      const res = refreshWeaponFromProgress(w, weaponProgress);
      if (res.changed) listChanged = true;
      return res.weapon;
    });
    if (listChanged) {
      nextChoices[fid] = refreshedList;
      changed = true;
    }
  }

  if (!changed) {
    return { cache, changed: false };
  }

  return {
    cache: {
      version: WEAPON_CACHE_VERSION,
      seed: cache.seed,
      choices: nextChoices,
    },
    changed: true,
  };
}

export function rollPendingWeaponCache(
  factionRep: FactionRepMap,
  seed: number = createFreshSeed(),
  weaponProgress?: Record<string, PerkProgressRecord>
): PendingWeaponCache {
  const rng = new SeededRng(seed);
  const next = () => rng.next();
  return {
    version: WEAPON_CACHE_VERSION,
    seed,
    choices: {
      vanguard: rollWeaponChoices(3, { id: 'vanguard', rank: getFactionRank(factionRep.vanguard ?? 0) }, next, weaponProgress),
      wardens: rollWeaponChoices(3, { id: 'wardens', rank: getFactionRank(factionRep.wardens ?? 0) }, next, weaponProgress),
      brokers: rollWeaponChoices(3, { id: 'brokers', rank: getFactionRank(factionRep.brokers ?? 0) }, next, weaponProgress),
    },
  };
}

