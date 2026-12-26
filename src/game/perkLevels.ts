import type { Rarity } from './types';

export type PerkTier = 'gray' | 'green' | 'blue' | 'purple' | 'exotic';

export interface ProgressionTierCurveEntry {
  tier: PerkTier;
  rank: 1 | 2 | 3 | 4 | 5;
  label: string;
  rarity: Rarity;
  stacks: number;
  /** XP needed within this tier to reach the next tier (null at Exotic / Max). */
  xpToNext: number | null;
  /** Cumulative XP from Gray (0 XP) required to enter this tier. */
  cumulativeXp: number;
  color: string;
  border: string;
  bg: string;
  glow: string;
}

/**
 * Single Source of Truth for seasonal Gray -> Green -> Blue -> Purple -> Exotic XP progression.
 * Shared identically by Loadout Starting Perks and all Loadout/Faction Weapons.
 *
 * Calibrated for a ~1-month season at 2–5 daily clears (~175 XP avg per full clear):
 * - Gray -> Green:    700 XP  (~4 clears, cumulative 700)
 * - Green -> Blue:  2,100 XP  (~12 clears, cumulative 2,800)
 * - Blue -> Purple: 4,900 XP  (~28 clears, cumulative 7,700)
 * - Purple -> Exotic: 8,800 XP (~50 clears, cumulative 16,500)
 * - Total Gray -> Exotic: 16,500 XP (~94 clears; ~31 days at 3 clears/day)
 */
export const PROGRESSION_XP_CURVE: Readonly<Record<PerkTier, ProgressionTierCurveEntry>> = {
  gray: {
    tier: 'gray',
    rank: 1,
    label: 'Gray',
    rarity: 'common',
    stacks: 1,
    xpToNext: 700,
    cumulativeXp: 0,
    color: '#cbd5e1',
    border: 'rgba(148, 163, 184, 0.55)',
    bg: 'rgba(30, 41, 59, 0.72)',
    glow: '0 0 18px rgba(148, 163, 184, 0.16)',
  },
  green: {
    tier: 'green',
    rank: 2,
    label: 'Green',
    rarity: 'uncommon',
    stacks: 2,
    xpToNext: 2100,
    cumulativeXp: 700,
    color: '#4ade80',
    border: 'rgba(34, 197, 94, 0.68)',
    bg: 'rgba(10, 34, 24, 0.80)',
    glow: '0 0 22px rgba(34, 197, 94, 0.26)',
  },
  blue: {
    tier: 'blue',
    rank: 3,
    label: 'Blue',
    rarity: 'rare',
    stacks: 3,
    xpToNext: 4900,
    cumulativeXp: 2800,
    color: '#38bdf8',
    border: 'rgba(56, 189, 248, 0.72)',
    bg: 'rgba(8, 30, 48, 0.8)',
    glow: '0 0 24px rgba(56, 189, 248, 0.28)',
  },
  purple: {
    tier: 'purple',
    rank: 4,
    label: 'Purple',
    rarity: 'epic',
    stacks: 4,
    xpToNext: 8800,
    cumulativeXp: 7700,
    color: '#c084fc',
    border: 'rgba(168, 85, 247, 0.78)',
    bg: 'rgba(32, 16, 52, 0.82)',
    glow: '0 0 28px rgba(168, 85, 247, 0.34)',
  },
  exotic: {
    tier: 'exotic',
    rank: 5,
    label: 'Exotic',
    rarity: 'legendary',
    stacks: 5,
    xpToNext: null,
    cumulativeXp: 16500,
    color: '#fb923c',
    border: 'rgba(249, 115, 22, 0.86)',
    bg: 'rgba(46, 22, 10, 0.86)',
    glow: '0 0 34px rgba(249, 115, 22, 0.42)',
  },
};

/**
 * Centralized XP award rates applied identically to equipped Starting Perks & Weapons.
 * Pending XP earned mid-run is ONLY committed to permanent save state upon successful Exfil.
 */
export const PROGRESSION_XP_AWARDS = {
  perKill: 1,
  perBossKill: 25,
  exfilClearBase: 75,
  exfilClearPerActBonus: 15,
  exfilBossDefeatedBonus: 30,
  emergencyBailoutMultiplier: 0.5,
} as const;

export const PERK_TIER_ORDER: readonly PerkTier[] = ['gray', 'green', 'blue', 'purple', 'exotic'];

export const PERK_TIER_STACKS: Record<PerkTier, number> = {
  gray: PROGRESSION_XP_CURVE.gray.stacks,
  green: PROGRESSION_XP_CURVE.green.stacks,
  blue: PROGRESSION_XP_CURVE.blue.stacks,
  purple: PROGRESSION_XP_CURVE.purple.stacks,
  exotic: PROGRESSION_XP_CURVE.exotic.stacks,
};

export function getPerkTierStacks(tier: PerkTier): number {
  return PROGRESSION_XP_CURVE[tier]?.stacks ?? 1;
}

export const PERK_TIER_META: Record<
  PerkTier,
  {
    label: string;
    color: string;
    border: string;
    bg: string;
    glow: string;
  }
> = {
  gray: PROGRESSION_XP_CURVE.gray,
  green: PROGRESSION_XP_CURVE.green,
  blue: PROGRESSION_XP_CURVE.blue,
  purple: PROGRESSION_XP_CURVE.purple,
  exotic: PROGRESSION_XP_CURVE.exotic,
};

/**
 * Default unlock tier for each perk in the permanent pool.
 * Every perk starts at Gray and levels up via post-exfil XP: Gray -> Green -> Blue -> Purple -> Exotic.
 */
export const PERK_DEFAULT_TIER: Record<string, PerkTier> = {
  // 6 Universal Core Perks
  'plasma-edge': 'gray',
  'rapid-pulse': 'gray',
  'super-battery': 'gray',
  'stat-hull': 'gray',
  'phase-pierce': 'gray',
  'chain-spark': 'gray',

  // Starting / Boss-Only Perks (excluded from standard mid-run crates)
  'split-volley': 'gray',
  'super-siphon': 'gray',

  // Conduit 4 Class-Specific Perks
  'totem-mend': 'gray',
  'totem-storm': 'gray',
  'seeking-totem': 'gray',
  'totem-dual': 'gray',

  // Faction perks (default tier starts at Gray)
  'fac-vanguard-surge': 'gray',
  'fac-vanguard-apex': 'gray',
  'fac-wardens-bulwark': 'gray',
  'fac-wardens-bastion': 'gray',
  'fac-brokers-dice': 'gray',
  'fac-brokers-gilded': 'gray',

  // Firewall 4 Class-Specific Perks
  'fw-barricade-mend': 'gray',
  'fw-ram-force': 'gray',
  'fw-aperture-amp': 'gray',
  'fw-dual-barricade': 'gray',

  // Glitch 4 Class-Specific Perks
  'gl-decoy-cd': 'gray',
  'gl-decoy-blast': 'gray',
  'gl-crash-amp': 'gray',
  'gl-dual-decoy': 'gray',

  // Compiler 4 Class-Specific Perks
  'cp-extra-drone': 'gray',
  'cp-overclocked': 'gray',
  'cp-hardened-rounds': 'gray',
  'cp-killswitch-amp': 'gray',
};

export interface PerkProgressRecord {
  tier: PerkTier;
  xp: number;
}

export interface ProgressionAdvanceResult {
  prevTier: PerkTier;
  prevXp: number;
  prevCumulativeXp: number;
  xpAwarded: number;
  newTier: PerkTier;
  newXp: number;
  newCumulativeXp: number;
  remainingXpToNext: number | null;
  nextTierXpRequired: number | null;
  nextTier: PerkTier | null;
  leveledUp: boolean;
  tiersGained: PerkTier[];
}

export interface TierProgressView {
  tier: PerkTier;
  tierMeta: ProgressionTierCurveEntry;
  nextTier: PerkTier | null;
  nextTierMeta: ProgressionTierCurveEntry | null;
  currentXp: number;
  xpRequired: number | null;
  remainingXp: number;
  cumulativeXp: number;
  pct: number;
  isMax: boolean;
}

export interface PostExfilProgressItem {
  kind: 'weapon' | 'perk';
  id: string;
  name: string;
  isFactionWeapon?: boolean;
  prevTier: PerkTier;
  prevXp: number;
  prevCumulativeXp: number;
  xpAwarded: number;
  combatXp: number;
  exfilBonusXp: number;
  newTier: PerkTier;
  newXp: number;
  newCumulativeXp: number;
  xpRequiredForNext: number | null;
  remainingXpToNext: number | null;
  leveledUp: boolean;
}

export function rarityToPerkTier(rarity: Rarity): PerkTier {
  switch (rarity) {
    case 'legendary':
      return 'exotic';
    case 'epic':
      return 'purple';
    case 'rare':
      return 'blue';
    case 'uncommon':
      return 'green';
    case 'common':
    default:
      return 'gray';
  }
}

export function tierToRarity(tier: PerkTier): Rarity {
  return PROGRESSION_XP_CURVE[tier]?.rarity ?? 'common';
}

export function getPerkTierRank(tier: PerkTier): number {
  return PERK_TIER_ORDER.indexOf(tier);
}

export function maxPerkTier(a: PerkTier, b: PerkTier): PerkTier {
  return getPerkTierRank(a) >= getPerkTierRank(b) ? a : b;
}

export function getDefaultPerkTier(baseId: string): PerkTier {
  return PERK_DEFAULT_TIER[baseId] ?? 'gray';
}

export function getDefaultWeaponTier(): PerkTier {
  return 'gray';
}

export function getProgressionTierConfig(tierOrRarity: PerkTier | Rarity): ProgressionTierCurveEntry {
  if (
    tierOrRarity === 'gray' ||
    tierOrRarity === 'green' ||
    tierOrRarity === 'blue' ||
    tierOrRarity === 'purple' ||
    tierOrRarity === 'exotic'
  ) {
    return PROGRESSION_XP_CURVE[tierOrRarity];
  }
  return PROGRESSION_XP_CURVE[rarityToPerkTier(tierOrRarity)];
}

/**
 * Returns the next tier in the progression curve:
 * Gray -> Green -> Blue -> Purple -> Exotic -> null.
 */
export function getNextPerkTier(tier: PerkTier): PerkTier | null {
  const idx = PERK_TIER_ORDER.indexOf(tier);
  if (idx < 0 || idx >= PERK_TIER_ORDER.length - 1) return null;
  return PERK_TIER_ORDER[idx + 1];
}

/**
 * Returns the XP required within `tier` to advance to the next tier,
 * or null if already Exotic (max tier).
 */
export function getPerkXpRequired(tier: PerkTier): number | null {
  return PROGRESSION_XP_CURVE[tier]?.xpToNext ?? null;
}

export function getPerkTierMeta(tierOrRarity: PerkTier | Rarity) {
  return getProgressionTierConfig(tierOrRarity);
}

export function clampPerkXp(tier: PerkTier, xp: number): number {
  const req = getPerkXpRequired(tier);
  if (req === null) return 0;
  if (!Number.isFinite(xp) || xp <= 0) return 0;
  const rounded = Math.round(xp * 10000) / 10000;
  return Math.min(Math.max(0, req - 0.0001), rounded);
}

export function getCumulativeProgressionXp(tier: PerkTier, xpWithinTier = 0): number {
  const base = PROGRESSION_XP_CURVE[tier]?.cumulativeXp ?? 0;
  const clamped = clampPerkXp(tier, xpWithinTier);
  return Math.round((base + clamped) * 10000) / 10000;
}

export function getRemainingXpToNextTier(tier: PerkTier, xpWithinTier: number): number | null {
  const req = getPerkXpRequired(tier);
  if (req === null) return null;
  const clamped = clampPerkXp(tier, xpWithinTier);
  return Math.max(0, Math.round((req - clamped) * 10000) / 10000);
}

export function getTierProgressView(
  tierOrRarity: PerkTier | Rarity,
  rawXp = 0
): TierProgressView {
  const tierMeta = getProgressionTierConfig(tierOrRarity);
  const tier = tierMeta.tier;
  const nextTier = getNextPerkTier(tier);
  const nextTierMeta = nextTier ? PROGRESSION_XP_CURVE[nextTier] : null;
  const xpRequired = tierMeta.xpToNext;
  const currentXp = xpRequired === null ? 0 : clampPerkXp(tier, rawXp);
  const remainingXp =
    xpRequired === null ? 0 : Math.max(0, Math.round((xpRequired - currentXp) * 10000) / 10000);
  const pct =
    xpRequired === null ? 100 : Math.max(0, Math.min(100, (currentXp / xpRequired) * 100));

  return {
    tier,
    tierMeta,
    nextTier,
    nextTierMeta,
    currentXp,
    xpRequired,
    remainingXp,
    cumulativeXp: getCumulativeProgressionXp(tier, currentXp),
    pct,
    isMax: xpRequired === null,
  };
}

/**
 * Single centralized progression state transition for both Perks and Weapons.
 * Advances through Gray -> Green -> Blue -> Purple -> Exotic using PROGRESSION_XP_CURVE.
 */
export function advanceProgressionXp(
  baseTier: PerkTier,
  baseXp: number,
  awardXp: number
): ProgressionAdvanceResult {
  const prevXp = clampPerkXp(baseTier, baseXp);
  const prevCumulativeXp = getCumulativeProgressionXp(baseTier, prevXp);
  const cleanAward = Number.isFinite(awardXp) && awardXp > 0 ? Math.round(awardXp * 10000) / 10000 : 0;

  let tier: PerkTier = baseTier;
  let xp = Math.round((prevXp + cleanAward) * 10000) / 10000;
  const tiersGained: PerkTier[] = [];

  while (true) {
    const req = getPerkXpRequired(tier);
    if (req === null) {
      xp = 0;
      break;
    }
    if (xp >= req) {
      const nextTier = getNextPerkTier(tier);
      if (!nextTier) {
        xp = clampPerkXp(tier, xp);
        break;
      }
      xp = Math.round(Math.max(0, xp - req) * 10000) / 10000;
      tier = nextTier;
      tiersGained.push(nextTier);
    } else {
      xp = clampPerkXp(tier, xp);
      break;
    }
  }

  const nextTier = getNextPerkTier(tier);
  const nextTierXpRequired = getPerkXpRequired(tier);
  const remainingXpToNext = getRemainingXpToNextTier(tier, xp);

  return {
    prevTier: baseTier,
    prevXp,
    prevCumulativeXp,
    xpAwarded: cleanAward,
    newTier: tier,
    newXp: xp,
    newCumulativeXp: getCumulativeProgressionXp(tier, xp),
    remainingXpToNext,
    nextTierXpRequired,
    nextTier,
    leveledUp: tiersGained.length > 0,
    tiersGained,
  };
}

/**
 * Calculates the post-exfil completion bonus XP awarded on run extraction.
 */
export function calculateExfilBonusXp(params: {
  act: number;
  bossDefeated: boolean;
  isEmergencyBailout?: boolean;
}): number {
  const safeAct = Math.max(1, Math.floor(params.act));
  const actBonus = Math.max(0, safeAct - 1) * PROGRESSION_XP_AWARDS.exfilClearPerActBonus;
  const bossBonus = params.bossDefeated ? PROGRESSION_XP_AWARDS.exfilBossDefeatedBonus : 0;
  const raw = PROGRESSION_XP_AWARDS.exfilClearBase + actBonus + bossBonus;
  if (params.isEmergencyBailout) {
    return Math.max(1, Math.round(raw * PROGRESSION_XP_AWARDS.emergencyBailoutMultiplier));
  }
  return raw;
}
