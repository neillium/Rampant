import type { ClassId } from './classes';
import { FactionId } from './factions';
import { isPerkSecured } from './meta';
import {
  getDefaultPerkTier,
  getNextPerkTier,
  getPerkTierRank,
  getPerkTierStacks,
  maxPerkTier,
  PERK_TIER_ORDER,
  PerkProgressRecord,
  PerkTier,
  rarityToPerkTier,
  tierToRarity,
} from './perkLevels';
import {
  AcquiredPerk,
  LootCard,
  LootCategory,
  PlayerStats,
  Rarity,
  SavedLootOffer,
  SectorModifier,
} from './types';

interface PurpleBonusEffect {
  label: string;
  apply: (stats: PlayerStats, currentHp: number) => { stats: PlayerStats; hp: number };
}

interface LootBlueprint {
  baseId: string;
  name: string;
  category: LootCategory;
  minRarity: Rarity;
  maxRarity: Rarity;
  classId?: ClassId;
  factionId?: FactionId;
  minFactionRank?: number;
  excludeFromMidRunCrates?: boolean;
  purpleBonus?: PurpleBonusEffect;
  describe: (rarity: Rarity, scale: number) => { summary: string; detail: string };
  apply: (
    stats: PlayerStats,
    currentHp: number,
    rarity: Rarity,
    scale: number
  ) => { stats: PlayerStats; hp: number };
}

const RARITY_ORDER: Rarity[] = ['common', 'uncommon', 'rare', 'epic', 'legendary'];

/**
 * Raw number scaling across perk tiers.
 * Purple (epic: 1.42) is intentionally only ~9% above Blue (rare: 1.30) —
 * its primary power advantage comes from its added purpleBonus effect.
 */
const RARITY_SCALE: Record<Rarity, number> = {
  common: 1.0,    // Gray
  uncommon: 1.15, // Legacy compatibility
  rare: 1.3,      // Blue
  epic: 1.42,     // Purple (small raw bump + added bonus effect)
  legendary: 1.75,// Exotic (rare capstone tier)
};

function roundNice(val: number): number {
  return Math.round(val);
}

function hasPurpleBonus(rarity: Rarity): boolean {
  return rarity === 'epic' || rarity === 'legendary';
}

function applyBlueprintWithBonus(
  bp: LootBlueprint,
  stats: PlayerStats,
  hp: number,
  rarity: Rarity,
  scale: number
): { stats: PlayerStats; hp: number } {
  let result = bp.apply(stats, hp, rarity, scale);
  if (hasPurpleBonus(rarity) && bp.purpleBonus) {
    result = bp.purpleBonus.apply(result.stats, result.hp);
  }
  return result;
}

function describeBlueprintWithBonus(
  bp: LootBlueprint,
  rarity: Rarity,
  scale: number
): { summary: string; detail: string } {
  const base = bp.describe(rarity, scale);
  if (hasPurpleBonus(rarity) && bp.purpleBonus) {
    return {
      summary: `${base.summary} · ${bp.purpleBonus.label}`,
      detail: `${base.detail} Bonus: ${bp.purpleBonus.label}.`,
    };
  }
  return base;
}

export const SEEKING_TOTEM_TIERS: Readonly<
  Record<Rarity, { radius: number; duration: number; slowPct: number; dmgPct: number }>
> = {
  common: { radius: 62, duration: 3.0, slowPct: 25, dmgPct: 35 },
  uncommon: { radius: 64, duration: 3.1, slowPct: 28, dmgPct: 45 },
  rare: { radius: 74, duration: 3.2, slowPct: 35, dmgPct: 48 },
  epic: { radius: 76, duration: 3.7, slowPct: 35, dmgPct: 65 },
  legendary: { radius: 80, duration: 4.0, slowPct: 35, dmgPct: 80 },
};

const BLUEPRINTS: LootBlueprint[] = [
  // WEAPON PERKS
  {
    baseId: 'plasma-edge',
    name: 'Plasma Coil',
    category: 'weapon',
    minRarity: 'common',
    maxRarity: 'legendary',
    purpleBonus: {
      label: '+5% Crit',
      apply: (stats, hp) => ({
        stats: { ...stats, critChance: Math.min(0.88, stats.critChance + 0.05) },
        hp,
      }),
    },
    describe: (_r, s) => {
      const pct = roundNice(16 * s);
      return {
        summary: `+${pct}% Gun Damage`,
        detail: 'Boosts every energy bolt fired by your weapon.',
      };
    },
    apply: (stats, hp, _r, s) => ({
      stats: { ...stats, damage: stats.damage * (1 + (16 * s) / 100) },
      hp,
    }),
  },
  {
    baseId: 'rapid-pulse',
    name: 'Pulsar Trigger',
    category: 'weapon',
    minRarity: 'common',
    maxRarity: 'legendary',
    purpleBonus: {
      label: '+8% Bolt Speed',
      apply: (stats, hp) => ({
        stats: { ...stats, projectileSpeed: stats.projectileSpeed + 50 },
        hp,
      }),
    },
    describe: (_r, s) => {
      const pct = roundNice(14 * s);
      return {
        summary: `+${pct}% Fire Rate`,
        detail: 'Energy bolts cycle faster toward the nearest threat.',
      };
    },
    apply: (stats, hp, _r, s) => ({
      stats: { ...stats, fireRate: stats.fireRate * (1 + (14 * s) / 100) },
      hp,
    }),
  },
  {
    baseId: 'split-volley',
    name: 'Twin Arc Barrel',
    category: 'weapon',
    minRarity: 'common',
    maxRarity: 'legendary',
    excludeFromMidRunCrates: true,
    purpleBonus: {
      label: '+8% Fire Rate',
      apply: (stats, hp) => ({
        stats: { ...stats, fireRate: stats.fireRate * 1.08 },
        hp,
      }),
    },
    describe: (r) => {
      const extra = r === 'legendary' ? 3 : r === 'epic' || r === 'rare' ? 2 : 1;
      const suffix = r === 'common' ? ' (-6% Dmg)' : '';
      return {
        summary: `+${extra} Extra Bolt${extra > 1 ? 's' : ''}${suffix}`,
        detail: 'Fires additional fanned bolts with every volley.',
      };
    },
    apply: (stats, hp, r) => {
      const extra = r === 'legendary' ? 3 : r === 'epic' || r === 'rare' ? 2 : 1;
      const dmgMult = r === 'common' ? 0.94 : 1;
      return {
        stats: {
          ...stats,
          multiShot: Math.min(6, stats.multiShot + extra),
          damage: stats.damage * dmgMult,
        },
        hp,
      };
    },
  },
  {
    baseId: 'phase-pierce',
    name: 'Phase Lance',
    category: 'weapon',
    minRarity: 'common',
    maxRarity: 'legendary',
    purpleBonus: {
      label: '+8% Gun Dmg',
      apply: (stats, hp) => ({
        stats: { ...stats, damage: stats.damage * 1.08 },
        hp,
      }),
    },
    describe: (r) => {
      const p = r === 'legendary' ? 3 : r === 'epic' || r === 'rare' ? 2 : 1;
      const spd = r === 'legendary' ? 100 : r === 'common' ? 30 : 60;
      return {
        summary: `Bolts Pierce +${p} · +${spd} Speed`,
        detail: 'Shots punch cleanly through enemies in a line.',
      };
    },
    apply: (stats, hp, r) => {
      const p = r === 'legendary' ? 3 : r === 'epic' || r === 'rare' ? 2 : 1;
      const spd = r === 'legendary' ? 100 : r === 'common' ? 30 : 60;
      return {
        stats: {
          ...stats,
          pierce: stats.pierce + p,
          projectileSpeed: stats.projectileSpeed + spd,
        },
        hp,
      };
    },
  },
  {
    baseId: 'chain-spark',
    name: 'Volt Tether',
    category: 'weapon',
    minRarity: 'common',
    maxRarity: 'legendary',
    purpleBonus: {
      label: '+5% Crit',
      apply: (stats, hp) => ({
        stats: { ...stats, critChance: Math.min(0.88, stats.critChance + 0.05) },
        hp,
      }),
    },
    describe: (r) => {
      const jumps = r === 'legendary' ? 3 : r === 'epic' || r === 'rare' ? 2 : 1;
      return {
        summary: `Chain Lightning +${jumps}${r === 'uncommon' ? ' · +5% Fire Rate' : ''}`,
        detail: 'Hits arc bonus lightning into nearby enemies.',
      };
    },
    apply: (stats, hp, r) => {
      const jumps = r === 'legendary' ? 3 : r === 'epic' || r === 'rare' ? 2 : 1;
      return {
        stats: {
          ...stats,
          chainCount: stats.chainCount + jumps,
          fireRate: r === 'common' ? stats.fireRate : stats.fireRate * 1.05,
        },
        hp,
      };
    },
  },
  // TOTEM UPGRADES (The Conduit exclusive — existing IDs preserved)
  {
    baseId: 'totem-storm',
    name: 'Storm Conduit',
    category: 'totem',
    classId: 'conduit',
    minRarity: 'common',
    maxRarity: 'legendary',
    purpleBonus: {
      label: '+10% Tick Speed',
      apply: (stats, hp) => ({
        stats: { ...stats, totemTickRate: stats.totemTickRate * 1.1 },
        hp,
      }),
    },
    describe: (_r, s) => {
      const dmgPct = roundNice(28 * s);
      const rad = roundNice(18 * s);
      return {
        summary: `+${dmgPct}% Totem Zap`,
        detail: `Also widens the sanctuary ring by +${rad} range.`,
      };
    },
    apply: (stats, hp, _r, s) => ({
      stats: {
        ...stats,
        totemDamage: stats.totemDamage * (1 + (28 * s) / 100),
        totemRadius: Math.min(200, stats.totemRadius + 18 * s),
      },
      hp,
    }),
  },
  {
    baseId: 'totem-mend',
    name: 'Verdant Core',
    category: 'totem',
    classId: 'conduit',
    minRarity: 'common',
    maxRarity: 'legendary',
    purpleBonus: {
      label: '+15 Range',
      apply: (stats, hp) => ({
        stats: { ...stats, totemRadius: Math.min(210, stats.totemRadius + 15) },
        hp,
      }),
    },
    describe: (_r, s) => {
      const heal = Number((1.8 * s).toFixed(1));
      const dur = Number((1.0 * s).toFixed(1));
      return {
        summary: `+${heal} Heal / Pulse`,
        detail: `Totem lasts +${dur}s longer on the battlefield.`,
      };
    },
    apply: (stats, hp, _r, s) => ({
      stats: {
        ...stats,
        totemHeal: stats.totemHeal + 1.8 * s,
        totemDuration: stats.totemDuration + 1.0 * s,
      },
      hp,
    }),
  },
  {
    baseId: 'totem-dual',
    name: 'Spirit Twin',
    category: 'totem',
    classId: 'conduit',
    minRarity: 'common',
    maxRarity: 'legendary',
    purpleBonus: {
      label: '+1.5 Heal/Pulse',
      apply: (stats, hp) => ({
        stats: { ...stats, totemHeal: stats.totemHeal + 1.5 },
        hp,
      }),
    },
    describe: (r) => {
      const hasExtra = r === 'rare' || r === 'epic' || r === 'legendary';
      const cdCut =
        r === 'legendary' ? 2.5 : r === 'epic' ? 1.9 : r === 'rare' ? 1.5 : r === 'uncommon' ? 1.2 : 0.8;
      return {
        summary: hasExtra ? `+1 Totem Charge · -${cdCut}s CD` : `-${cdCut}s Totem CD`,
        detail: hasExtra
          ? 'Hold and deploy an extra sanctuary totem simultaneously with faster recharge.'
          : 'Cycles sanctuary totem charges back onto the field faster.',
      };
    },
    apply: (stats, hp, r) => {
      const charges = r === 'rare' || r === 'epic' || r === 'legendary' ? 1 : 0;
      const cdCut =
        r === 'legendary' ? 2.5 : r === 'epic' ? 1.9 : r === 'rare' ? 1.5 : r === 'uncommon' ? 1.2 : 0.8;
      return {
        stats: {
          ...stats,
          totemCharges: Math.min(3, stats.totemCharges + charges),
          totemCooldown: Math.max(4.5, stats.totemCooldown - cdCut),
        },
        hp,
      };
    },
  },
  {
    baseId: 'seeking-totem',
    name: 'Seeking Totem',
    category: 'totem',
    classId: 'conduit',
    minRarity: 'common',
    maxRarity: 'legendary',
    purpleBonus: {
      label: '-1.2s Cooldown',
      apply: (stats, hp) => ({
        stats: { ...stats, totemCooldown: Math.max(4.0, stats.totemCooldown - 1.2) },
        hp,
      }),
    },
    describe: (r) => {
      const cfg = SEEKING_TOTEM_TIERS[r];
      return {
        summary: `Fires Storm Spike · ${cfg.dmgPct}% Zap · ${cfg.slowPct}% Slow`,
        detail: `Totem drops at your feet and hurls a Cryo-Coolant Spike at the nearest enemy pack (${cfg.radius}px frost-static patch for ${cfg.duration.toFixed(1)}s, ${cfg.slowPct}% slow, ${cfg.dmgPct}% Zap/tick).`,
      };
    },
    apply: (stats, hp, r) => {
      const cfg = SEEKING_TOTEM_TIERS[r];
      return {
        stats: {
          ...stats,
          seekingTotem: true,
          stormSpikeRadius: Math.max(stats.stormSpikeRadius ?? 0, cfg.radius),
          stormSpikeDuration: Math.max(stats.stormSpikeDuration ?? 0, cfg.duration),
          stormSpikeSlow: Math.max(stats.stormSpikeSlow ?? 0, cfg.slowPct / 100),
          stormSpikeDamageMult: Math.max(stats.stormSpikeDamageMult ?? 0, cfg.dmgPct / 100),
        },
        hp,
      };
    },
  },

  // SUPER UPGRADES
  {
    baseId: 'super-battery',
    name: 'Aether Capacitor',
    category: 'super',
    minRarity: 'common',
    maxRarity: 'legendary',
    purpleBonus: {
      label: '+10% Super Dmg',
      apply: (stats, hp) => ({
        stats: { ...stats, superDamage: stats.superDamage * 1.1 },
        hp,
      }),
    },
    describe: (_r, s) => {
      const pct = roundNice(22 * s);
      return {
        summary: `+${pct}% Super Charge`,
        detail: 'Every hit fills your super gauge significantly faster.',
      };
    },
    apply: (stats, hp, _r, s) => ({
      stats: { ...stats, superChargeRate: stats.superChargeRate * (1 + (22 * s) / 100) },
      hp,
    }),
  },
  {
    baseId: 'super-siphon',
    name: 'Overdrive Revival',
    category: 'super',
    minRarity: 'common',
    maxRarity: 'legendary',
    excludeFromMidRunCrates: true,
    purpleBonus: {
      label: '+10% Super Charge',
      apply: (stats, hp) => ({
        stats: { ...stats, superChargeRate: stats.superChargeRate * 1.1 },
        hp,
      }),
    },
    describe: (r, s) => {
      const heal = roundNice(16 * s);
      const waves = r === 'legendary' ? 2 : r === 'epic' || r === 'rare' ? 1 : 0;
      return {
        summary: waves > 0 ? `Super Heals +${heal} HP · +${waves} Blast` : `Super Heals +${heal} HP`,
        detail: 'Activating your super restores armor and reinforces output.',
      };
    },
    apply: (stats, hp, r, s) => ({
      stats: {
        ...stats,
        superHeal: stats.superHeal + roundNice(16 * s),
        superChainBonus: stats.superChainBonus + (r === 'legendary' ? 2 : r === 'epic' || r === 'rare' ? 1 : 0),
      },
      hp,
    }),
  },

  // THE FIREWALL EXCLUSIVE PERKS (4 core perks tied to Barricade, Breach Ram & Aperture)
  {
    baseId: 'fw-barricade-mend',
    name: 'Threshold Ward',
    category: 'totem',
    classId: 'firewall',
    minRarity: 'common',
    maxRarity: 'legendary',
    purpleBonus: {
      label: '+1s Duration',
      apply: (stats, hp) => ({
        stats: { ...stats, totemDuration: stats.totemDuration + 1.0 },
        hp,
      }),
    },
    describe: (_r, s) => {
      const hpBonus = roundNice(36 * s);
      const heal = Number((1.6 * s).toFixed(1));
      return {
        summary: `+${hpBonus} Shield HP · +${heal} Heal/s`,
        detail: 'Reinforces Aegis Barricades and boosts threshold recovery.',
      };
    },
    apply: (stats, hp, _r, s) => ({
      stats: {
        ...stats,
        barricadeHpBonus: stats.barricadeHpBonus + roundNice(36 * s),
        totemHeal: stats.totemHeal + 1.6 * s,
      },
      hp,
    }),
  },
  {
    baseId: 'fw-ram-force',
    name: 'Piston Charge',
    category: 'stat',
    classId: 'firewall',
    minRarity: 'common',
    maxRarity: 'legendary',
    purpleBonus: {
      label: '+18 Ram Radius',
      apply: (stats, hp) => ({
        stats: { ...stats, ramRadiusBonus: stats.ramRadiusBonus + 18 },
        hp,
      }),
    },
    describe: (_r, s) => {
      const cdPct = Math.min(35, roundNice(12 * s));
      const dmgPct = roundNice(22 * s);
      return {
        summary: `-${cdPct}% Ram CD · +${dmgPct}% Slam Dmg`,
        detail: 'Breach Ram recharges faster and hits harder on impact.',
      };
    },
    apply: (stats, hp, _r, s) => ({
      stats: {
        ...stats,
        ramCooldownMult: Math.max(0.55, stats.ramCooldownMult * (1 - Math.min(0.35, (12 * s) / 100))),
        ramDamageBonus: stats.ramDamageBonus + (22 * s) / 100,
      },
      hp,
    }),
  },
  {
    baseId: 'fw-aperture-amp',
    name: 'Aperture Lens',
    category: 'weapon',
    classId: 'firewall',
    minRarity: 'common',
    maxRarity: 'legendary',
    purpleBonus: {
      label: '+10% Bolt Speed',
      apply: (stats, hp) => ({
        stats: { ...stats, projectileSpeed: stats.projectileSpeed + 60 },
        hp,
      }),
    },
    describe: (_r, s) => {
      const pct = roundNice(16 * s);
      return {
        summary: `+${pct}% Shield-Shot Dmg`,
        detail: 'Shots fired through an Aegis Barricade gain extra power.',
      };
    },
    apply: (stats, hp, _r, s) => ({
      stats: {
        ...stats,
        apertureDamageBonus: stats.apertureDamageBonus + (16 * s) / 100,
      },
      hp,
    }),
  },

  {
    baseId: 'fw-dual-barricade',
    name: 'Twin Threshold',
    category: 'totem',
    classId: 'firewall',
    minRarity: 'common',
    maxRarity: 'legendary',
    purpleBonus: {
      label: 'Auto-Deploy · +30 Shield HP',
      apply: (stats, hp) => ({
        stats: {
          ...stats,
          barricadeHpBonus: stats.barricadeHpBonus + 30,
          autoBarricade: true,
        },
        hp,
      }),
    },
    describe: (r) => {
      const cdRed =
        r === 'legendary' ? 2.4 : r === 'epic' ? 2.1 : r === 'rare' ? 1.8 : r === 'uncommon' ? 1.4 : 0.8;
      const hpBonus =
        r === 'legendary' ? 80 : r === 'epic' ? 50 : r === 'rare' ? 50 : r === 'uncommon' ? 35 : 20;
      const hasExtra = r === 'rare' || r === 'epic' || r === 'legendary';
      return {
        summary: hasExtra
          ? `+1 Barricade · -${cdRed}s CD · +${hpBonus} Shield HP`
          : `-${cdRed}s Barricade CD · +${hpBonus} Shield HP`,
        detail: hasExtra
          ? 'Hold 2 Aegis Barricades with faster recharge and heavier hard-light plating.'
          : 'Shortens Aegis Barricade recharge and reinforces shield plating.',
      };
    },
    apply: (stats, hp, r) => {
      const cdRed =
        r === 'legendary' ? 2.4 : r === 'epic' ? 2.1 : r === 'rare' ? 1.8 : r === 'uncommon' ? 1.4 : 0.8;
      const shieldHp =
        r === 'legendary' ? 80 : r === 'epic' ? 50 : r === 'rare' ? 50 : r === 'uncommon' ? 35 : 20;
      const extraCharge = r === 'rare' || r === 'epic' || r === 'legendary' ? 1 : 0;
      return {
        stats: {
          ...stats,
          totemCharges: Math.min(3, stats.totemCharges + extraCharge),
          totemCooldown: Math.max(4.5, stats.totemCooldown - cdRed),
          barricadeHpBonus: stats.barricadeHpBonus + shieldHp,
        },
        hp,
      };
    },
  },

  // GLITCH-EXCLUSIVE DECOY & SYSTEM CRASH PERKS
  {
    baseId: 'gl-decoy-cd',
    name: 'Quick Swap',
    category: 'totem',
    classId: 'glitch',
    minRarity: 'common',
    maxRarity: 'legendary',
    purpleBonus: {
      label: '+6% Move Speed',
      apply: (stats, hp) => ({
        stats: { ...stats, moveSpeed: Math.min(1.65, stats.moveSpeed + 0.06) },
        hp,
      }),
    },
    describe: (_r, s) => {
      const sec = Math.min(4.0, Number((1.3 * s).toFixed(1)));
      return {
        summary: `-${sec}s Decoy Cooldown`,
        detail: 'Arm another Swap Protocol decoy mine much sooner.',
      };
    },
    apply: (stats, hp, _r, s) => ({
      stats: {
        ...stats,
        totemCooldown: Math.max(4.0, stats.totemCooldown - Math.min(4.0, 1.3 * s)),
      },
      hp,
    }),
  },
  {
    baseId: 'gl-decoy-blast',
    name: 'Volatility Core',
    category: 'totem',
    classId: 'glitch',
    minRarity: 'common',
    maxRarity: 'legendary',
    purpleBonus: {
      label: '+20 Blast Range',
      apply: (stats, hp) => ({
        stats: { ...stats, totemRadius: Math.min(200, stats.totemRadius + 20) },
        hp,
      }),
    },
    describe: (_r, s) => {
      const dmgPct = roundNice(28 * s);
      const rad = roundNice(14 * s);
      return {
        summary: `+${dmgPct}% Decoy Blast`,
        detail: `Widens Phase Fracture decoy blast by +${rad} range and intensifies desync shimmer.`,
      };
    },
    apply: (stats, hp, _r, s) => ({
      stats: {
        ...stats,
        totemDamage: stats.totemDamage * (1 + (28 * s) / 100),
        totemRadius: Math.min(200, stats.totemRadius + 14 * s),
      },
      hp,
    }),
  },
  {
    baseId: 'gl-dual-decoy',
    name: 'Ghost Twin',
    category: 'totem',
    classId: 'glitch',
    minRarity: 'common',
    maxRarity: 'legendary',
    purpleBonus: {
      label: '+5% Crit Chance',
      apply: (stats, hp) => ({
        stats: { ...stats, critChance: Math.min(0.88, stats.critChance + 0.05) },
        hp,
      }),
    },
    describe: (r) => ({
      summary: r === 'legendary' ? '+1 Decoy · Auto-Deploy' : '+1 Decoy Charge',
      detail:
        r === 'legendary'
          ? 'Hold an extra Swap Protocol decoy mine and deploy automatically near clusters.'
          : 'Hold an extra Swap Protocol decoy mine at once.',
    }),
    apply: (stats, hp, r) => ({
      stats: {
        ...stats,
        totemCharges: Math.min(3, stats.totemCharges + 1),
        totemCooldown: Math.max(
          4.0,
          stats.totemCooldown - (r === 'legendary' ? 2.0 : r === 'epic' ? 1.8 : r === 'rare' ? 1.5 : r === 'uncommon' ? 1.2 : 0.9)
        ),
        seekingTotem: r === 'legendary' ? true : stats.seekingTotem,
      },
      hp,
    }),
  },
  {
    baseId: 'gl-crash-amp',
    name: 'Fatal Exception',
    category: 'super',
    classId: 'glitch',
    minRarity: 'common',
    maxRarity: 'legendary',
    purpleBonus: {
      label: '+10% Super Charge',
      apply: (stats, hp) => ({
        stats: { ...stats, superChargeRate: stats.superChargeRate * 1.1 },
        hp,
      }),
    },
    describe: (_r, s) => {
      const pct = roundNice(30 * s);
      return {
        summary: `+${pct}% System Crash Dmg`,
        detail: 'Amplifies System Crash blink-chain damage and extends enemy corruption.',
      };
    },
    apply: (stats, hp, _r, s) => ({
      stats: {
        ...stats,
        superDamage: stats.superDamage * (1 + (30 * s) / 100),
        superStunDuration: Math.min(2.2, stats.superStunDuration + 0.15 * s),
      },
      hp,
    }),
  },

  // COMPILER-EXCLUSIVE DRONE PERKS (Archivist)
  {
    baseId: 'cp-extra-drone',
    name: 'Extra Drone',
    category: 'drone',
    classId: 'compiler',
    minRarity: 'common',
    maxRarity: 'legendary',
    purpleBonus: {
      label: '+8 Max HP',
      apply: (stats, hp) => ({
        stats: { ...stats, maxHp: stats.maxHp + 8 },
        hp: Math.min(stats.maxHp + 8, hp + 8),
      }),
    },
    describe: (r) => {
      const add = r === 'legendary' ? 3 : r === 'rare' || r === 'epic' ? 2 : 1;
      return {
        summary: `+${add} Orbiting Drone${add > 1 ? 's' : ''}${r === 'legendary' ? ' · +15% Dmg' : r === 'uncommon' ? ' · +10% Rate' : ''}`,
        detail: 'Adds extra Cryo-Chilled micro-drones to your orbiting defensive array (max 5 total).',
      };
    },
    apply: (stats, hp, r) => {
      const add = r === 'legendary' ? 3 : r === 'rare' || r === 'epic' ? 2 : 1;
      return {
        stats: {
          ...stats,
          compilerDrones: Math.min(5, stats.compilerDrones + add),
          compilerDroneFireRate: r === 'common' ? stats.compilerDroneFireRate : stats.compilerDroneFireRate * 1.1,
          compilerDroneDamageMult:
            r === 'legendary'
              ? Math.min(0.75, stats.compilerDroneDamageMult + 0.15)
              : stats.compilerDroneDamageMult,
        },
        hp,
      };
    },
  },
  {
    baseId: 'cp-overclocked',
    name: 'Overclocked Drones',
    category: 'drone',
    classId: 'compiler',
    minRarity: 'common',
    maxRarity: 'legendary',
    purpleBonus: {
      label: '+5% Crit',
      apply: (stats, hp) => ({
        stats: { ...stats, critChance: Math.min(0.88, stats.critChance + 0.05) },
        hp,
      }),
    },
    describe: (_r, s) => {
      const pct = roundNice(25 * s);
      return {
        summary: `+${pct}% Drone Fire Rate`,
        detail: 'Micro-drones cycle and discharge Cryo-Chilled bolts faster.',
      };
    },
    apply: (stats, hp, _r, s) => ({
      stats: {
        ...stats,
        compilerDroneFireRate: stats.compilerDroneFireRate * (1 + (25 * s) / 100),
      },
      hp,
    }),
  },
  {
    baseId: 'cp-hardened-rounds',
    name: 'Hardened Rounds',
    category: 'drone',
    classId: 'compiler',
    minRarity: 'common',
    maxRarity: 'legendary',
    purpleBonus: {
      label: '+10% Gun Dmg',
      apply: (stats, hp) => ({
        stats: { ...stats, damage: stats.damage * 1.1 },
        hp,
      }),
    },
    describe: (r) => {
      const dmgPct =
        r === 'legendary' ? 75 : r === 'epic' ? 68 : r === 'rare' ? 60 : r === 'uncommon' ? 50 : 40;
      return {
        summary: `${dmgPct}% Weapon Dmg per Bolt`,
        detail: 'Upgrades Cryo-Chilled drone bolts to deal higher weapon damage.',
      };
    },
    apply: (stats, hp, r) => {
      const mult =
        r === 'legendary' ? 0.75 : r === 'epic' ? 0.68 : r === 'rare' ? 0.6 : r === 'uncommon' ? 0.5 : 0.4;
      return {
        stats: {
          ...stats,
          compilerDroneDamageMult: Math.min(0.75, Math.max(stats.compilerDroneDamageMult, mult)),
        },
        hp,
      };
    },
  },

  // COMPILER-EXCLUSIVE KILL-SWITCH SUPER PERK (Archivist)
  {
    baseId: 'cp-killswitch-amp',
    name: 'Kill-Switch Overclock',
    category: 'super',
    classId: 'compiler',
    minRarity: 'common',
    maxRarity: 'legendary',
    purpleBonus: {
      label: '+2s/+30% Drone Overclock · +10% Charge',
      apply: (stats, hp) => ({
        stats: {
          ...stats,
          superChargeRate: stats.superChargeRate * 1.1,
          compilerKillSwitchOverclock: true,
        },
        hp,
      }),
    },
    describe: (_r, s) => {
      const dmgPct = roundNice(25 * s);
      const chargePct = roundNice(8 * s);
      return {
        summary: `+${dmgPct}% Kill-Switch Dmg · +${chargePct}% Charge`,
        detail: 'Amplifies Kill-Switch Barrage beam damage and accelerates super buildup.',
      };
    },
    apply: (stats, hp, _r, s) => ({
      stats: {
        ...stats,
        superDamage: stats.superDamage * (1 + (25 * s) / 100),
        superChargeRate: stats.superChargeRate * (1 + (8 * s) / 100),
      },
      hp,
    }),
  },

  // STAT BOOSTS
  {
    baseId: 'stat-hull',
    name: 'Starlight Plating',
    category: 'stat',
    minRarity: 'common',
    maxRarity: 'legendary',
    purpleBonus: {
      label: '+1.5 Heal/Pulse',
      apply: (stats, hp) => ({
        stats: { ...stats, totemHeal: stats.totemHeal + 1.5 },
        hp,
      }),
    },
    describe: (_r, s) => {
      const gain = roundNice(22 * s);
      return {
        summary: `+${gain} Max Health`,
        detail: `Immediately restores ${gain} HP as well.`,
      };
    },
    apply: (stats, hp, _r, s) => {
      const gain = roundNice(22 * s);
      return {
        stats: { ...stats, maxHp: stats.maxHp + gain },
        hp: Math.min(stats.maxHp + gain, hp + gain),
      };
    },
  },


  // FACTION PERKS (only active in loot pool while aligned at required Rank — timing untouched)
  {
    baseId: 'fac-vanguard-surge',
    name: 'Blood Surge',
    category: 'super',
    minRarity: 'rare',
    maxRarity: 'legendary',
    factionId: 'vanguard',
    minFactionRank: 2,
    purpleBonus: {
      label: '+5% Crit',
      apply: (stats, hp) => ({
        stats: { ...stats, critChance: Math.min(0.88, stats.critChance + 0.05) },
        hp,
      }),
    },
    describe: (_r, s) => {
      const gain = roundNice(32 * s);
      return {
        summary: `+${gain} Super / Kill`,
        detail: 'The Menders perk. Every kill surges energy into your super bar.',
      };
    },
    apply: (stats, hp, _r, s) => ({
      stats: { ...stats, killSuperRefund: stats.killSuperRefund + roundNice(32 * s) },
      hp,
    }),
  },
  {
    baseId: 'fac-vanguard-apex',
    name: 'Apex Breaker',
    category: 'weapon',
    minRarity: 'epic',
    maxRarity: 'legendary',
    factionId: 'vanguard',
    minFactionRank: 4,
    purpleBonus: {
      label: '+10% Super Dmg',
      apply: (stats, hp) => ({
        stats: { ...stats, superDamage: stats.superDamage * 1.1 },
        hp,
      }),
    },
    describe: (_r, s) => {
      const bossPct = roundNice(10 * s);
      const critPct = roundNice(3 * s);
      return {
        summary: `+${bossPct}% Boss Dmg · +${critPct}% Crit`,
        detail: 'The Menders Rank 4 perk. Shreds bosses with sharper strikes.',
      };
    },
    apply: (stats, hp, _r, s) => ({
      stats: {
        ...stats,
        bossDamageBonus: stats.bossDamageBonus + (10 * s) / 100,
        critChance: Math.min(0.88, stats.critChance + (3 * s) / 100),
      },
      hp,
    }),
  },
  {
    baseId: 'fac-wardens-bulwark',
    name: 'Bulwark Stance',
    category: 'stat',
    minRarity: 'rare',
    maxRarity: 'legendary',
    factionId: 'wardens',
    minFactionRank: 2,
    purpleBonus: {
      label: '+12 Max HP',
      apply: (stats, hp) => ({
        stats: { ...stats, maxHp: stats.maxHp + 12 },
        hp: Math.min(stats.maxHp + 12, hp + 12),
      }),
    },
    describe: (_r, s) => {
      const pct = Math.min(32, roundNice(12 * s));
      return {
        summary: `-${pct}% Dmg Standing Still`,
        detail: 'The Harvest perk. Brace in place to absorb incoming blows.',
      };
    },
    apply: (stats, hp, _r, s) => ({
      stats: {
        ...stats,
        stillDamageResist: Math.min(0.6, stats.stillDamageResist + Math.min(0.32, (12 * s) / 100)),
      },
      hp,
    }),
  },
  {
    baseId: 'fac-wardens-bastion',
    name: 'Bastion Mend',
    category: 'stat',
    minRarity: 'epic',
    maxRarity: 'legendary',
    factionId: 'wardens',
    minFactionRank: 4,
    purpleBonus: {
      label: '+1.5 Heal/Pulse',
      apply: (stats, hp) => ({
        stats: { ...stats, totemHeal: stats.totemHeal + 1.5 },
        hp,
      }),
    },
    describe: (_r, s) => {
      const heal = roundNice(8 * s);
      const hpGain = roundNice(10 * s);
      return {
        summary: `+${heal} Room Heal · +${hpGain} HP`,
        detail: 'The Harvest Rank 4 perk. Stronger recovery between rooms and thicker hull.',
      };
    },
    apply: (stats, hp, _r, s) => {
      const hpGain = roundNice(10 * s);
      return {
        stats: {
          ...stats,
          roomClearHeal: stats.roomClearHeal + roundNice(8 * s),
          maxHp: stats.maxHp + hpGain,
        },
        hp: Math.min(stats.maxHp + hpGain, hp + hpGain),
      };
    },
  },
  {
    baseId: 'fac-brokers-dice',
    name: 'Loaded Dice',
    category: 'stat',
    minRarity: 'rare',
    maxRarity: 'legendary',
    factionId: 'brokers',
    minFactionRank: 2,
    purpleBonus: {
      label: '+8% Shards',
      apply: (stats, hp) => ({
        stats: { ...stats, shardBonus: stats.shardBonus + 0.08 },
        hp,
      }),
    },
    describe: (r) => {
      const rolls = r === 'legendary' ? 2 : 1;
      return {
        summary: `+${rolls} Loot Reroll${rolls > 1 ? 's' : ''}`,
        detail: 'The Chorus-Bound perk. Reroll your loot choices after clearing rooms.',
      };
    },
    apply: (stats, hp, r) => ({
      stats: {
        ...stats,
        lootRerolls: Math.min(4, stats.lootRerolls + (r === 'legendary' ? 2 : 1)),
      },
      hp,
    }),
  },
  {
    baseId: 'fac-brokers-gilded',
    name: 'Gilded Edge',
    category: 'stat',
    minRarity: 'epic',
    maxRarity: 'legendary',
    factionId: 'brokers',
    minFactionRank: 4,
    purpleBonus: {
      label: '+5% Crit',
      apply: (stats, hp) => ({
        stats: { ...stats, critChance: Math.min(0.88, stats.critChance + 0.05) },
        hp,
      }),
    },
    describe: (_r, s) => {
      const shardPct = roundNice(8 * s);
      const spdPct = roundNice(3 * s);
      return {
        summary: `+${shardPct}% Shards · +${spdPct}% Agility`,
        detail: 'The Chorus-Bound Rank 4 perk. Richer payouts and swifter movement.',
      };
    },
    apply: (stats, hp, _r, s) => ({
      stats: {
        ...stats,
        shardBonus: stats.shardBonus + (8 * s) / 100,
        moveSpeed: Math.min(1.55, stats.moveSpeed + (3 * s) / 100),
      },
      hp,
    }),
  },
];

/**
 * Base rarity odds for perks across all five rarities (must sum to 1.0).
 */
export const PERK_RARITY_ODDS: Readonly<Record<Rarity, number>> = {
  common: 0.30,
  uncommon: 0.25,
  rare: 0.33,
  epic: 0.095,
  legendary: 0.025,
};

/**
 * Boss loot rarity odds (must sum to 1.0).
 */
export const BOSS_LOOT_RARITY_ODDS: Readonly<Record<Rarity, number>> = {
  common: 0,
  uncommon: 0,
  rare: 0.72,
  epic: 0.22,
  legendary: 0.06,
};

/**
 * Maximum boost later rooms can add to Epic and Legendary perk odds.
 * Combined maximum increase is +6.5 percentage points (+5% Epic, +1.5% Legendary),
 * shifted down from Common (then Uncommon if needed) so odds always sum to 1.0.
 */
export const LATER_ROOM_RARITY_BOOST = {
  epicPerRoom: 0.008,
  epicMax: 0.05,
  legendaryPerRoom: 0.003,
  legendaryMax: 0.015,
} as const;

/** Hard cap on Epic or Legendary cards allowed in one set of choices. */
export const MAX_HIGH_TIER_PER_CHOICE_SET = 1;

function isHighTierRarity(rarity: Rarity): boolean {
  return rarity === 'epic' || rarity === 'legendary';
}

export const STORM_SURGE_RARITY_BOOST = {
  rare: 0.16,
  epic: 0.03,
} as const;

function getEffectivePerkOdds(
  room: number,
  isBossReward: boolean,
  sectorModifier: SectorModifier = 'standard'
): Record<Rarity, number> {
  if (isBossReward) {
    return { ...BOSS_LOOT_RARITY_ODDS };
  }
  const roomsPastFirst = Math.max(0, room - 1);
  const epicBoost =
    Math.min(
      LATER_ROOM_RARITY_BOOST.epicMax,
      roomsPastFirst * LATER_ROOM_RARITY_BOOST.epicPerRoom
    ) + (sectorModifier === 'storm_surge' ? STORM_SURGE_RARITY_BOOST.epic : 0);
  const rareBoost = sectorModifier === 'storm_surge' ? STORM_SURGE_RARITY_BOOST.rare : 0;
  const legendaryBoost = Math.min(
    LATER_ROOM_RARITY_BOOST.legendaryMax,
    roomsPastFirst * LATER_ROOM_RARITY_BOOST.legendaryPerRoom
  );
  const totalBoost = rareBoost + epicBoost + legendaryBoost;
  const common = Math.max(0, PERK_RARITY_ODDS.common - totalBoost);
  const overflow = Math.max(0, totalBoost - PERK_RARITY_ODDS.common);
  const uncommon = Math.max(0, PERK_RARITY_ODDS.uncommon - overflow);
  return {
    common,
    uncommon,
    rare: PERK_RARITY_ODDS.rare + rareBoost,
    epic: PERK_RARITY_ODDS.epic + epicBoost,
    legendary: PERK_RARITY_ODDS.legendary + legendaryBoost,
  };
}

function rollRarity(
  room: number,
  isBossReward = false,
  rng: () => number = Math.random,
  sectorModifier: SectorModifier = 'standard'
): Rarity {
  const odds = getEffectivePerkOdds(room, isBossReward, sectorModifier);
  const r = rng();
  let cursor = odds.legendary;
  if (r < cursor) return 'legendary';
  cursor += odds.epic;
  if (r < cursor) return 'epic';
  cursor += odds.rare;
  if (r < cursor) return 'rare';
  cursor += odds.uncommon;
  if (r < cursor) return 'uncommon';
  return 'common';
}

function clampRarity(target: Rarity, min: Rarity, max: Rarity): Rarity {
  const idx = RARITY_ORDER.indexOf(target);
  const minIdx = RARITY_ORDER.indexOf(min);
  const maxIdx = RARITY_ORDER.indexOf(max);
  if (idx < minIdx) return min;
  if (idx > maxIdx) return max;
  return target;
}

export function serializeLootCard(card: LootCard): SavedLootOffer {
  return {
    id: card.id,
    baseId: card.baseId,
    name: card.name,
    category: card.category,
    rarity: card.rarity,
    summary: card.summary,
    detail: card.detail,
    classId: card.classId,
    unsecured: Boolean(card.unsecured),
    ...(card.isUpgrade ? { isUpgrade: true } : {}),
    ...(card.fromTier ? { fromTier: card.fromTier } : {}),
    ...(card.toTier ? { toTier: card.toTier } : {}),
    ...(card.fromStacks !== undefined ? { fromStacks: card.fromStacks } : {}),
    ...(card.stacks !== undefined ? { stacks: card.stacks } : {}),
  };
}

export function hydrateLootCard(offer: SavedLootOffer): LootCard | null {
  const blueprint = BLUEPRINTS.find((b) => b.baseId === offer.baseId);
  if (!blueprint) return null;
  const rarity = clampRarity(offer.rarity, blueprint.minRarity, blueprint.maxRarity);
  const scale = RARITY_SCALE[rarity];
  const described = describeBlueprintWithBonus(blueprint, rarity, scale);
  const fromTier = offer.fromTier;
  const toTier = offer.toTier;
  const isUpgrade = Boolean(offer.isUpgrade && fromTier && toTier);
  return {
    id: offer.id,
    baseId: blueprint.baseId,
    name: offer.name || blueprint.name,
    category: blueprint.category,
    rarity,
    summary: offer.summary || described.summary,
    detail: offer.detail || described.detail,
    classId: blueprint.classId,
    unsecured: Boolean(offer.unsecured),
    ...(isUpgrade ? { isUpgrade: true, fromTier, toTier } : {}),
    ...(offer.toTier && !isUpgrade ? { toTier: offer.toTier } : {}),
    ...(offer.fromStacks !== undefined ? { fromStacks: offer.fromStacks } : {}),
    ...(offer.stacks !== undefined ? { stacks: offer.stacks } : {}),
    apply:
      isUpgrade && fromTier && toTier
        ? (stats, currentHp) => {
            const res = applyPerkLevelUpDelta(blueprint.baseId, fromTier, toTier, stats, currentHp);
            return { stats: res.stats, hp: res.hp };
          }
        : (stats, currentHp) => applyBlueprintWithBonus(blueprint, stats, currentHp, rarity, scale),
  };
}

export const COMPILER_PERKS_SUPPRESSED = true;

export function isCompilerPerk(bp: { classId?: ClassId; baseId: string; category?: LootCategory }): boolean {
  if (!COMPILER_PERKS_SUPPRESSED) return false;
  return bp.classId === 'compiler' || bp.baseId.startsWith('cp-') || bp.category === 'drone';
}

export function rollLootChoices(
  room: number,
  count = 3,
  isBossReward = false,
  unlockedPerkKeys: readonly string[] = [],
  faction?: { id: FactionId; rank: number },
  rng: () => number = Math.random,
  idTag?: string | number,
  perkProgress: Record<string, PerkProgressRecord> = {},
  sectorModifier: SectorModifier = 'standard',
  classId: ClassId = 'conduit'
): LootCard[] {
  const chosen: LootCard[] = [];
  const usedBaseIds = new Set<string>();
  const usedCategories = new Set<LootCategory>();

  const eligibleBlueprints = BLUEPRINTS.filter((b) => {
    if (isCompilerPerk(b)) return false;
    if (b.classId && b.classId !== classId) return false;
    if (classId === 'compiler' && b.category === 'totem') return false;
    if (classId !== 'compiler' && b.category === 'drone') return false;
    if (!isBossReward && b.excludeFromMidRunCrates) return false;
    if (!b.factionId) return true;
    if (!faction || faction.id !== b.factionId) return false;
    return faction.rank >= (b.minFactionRank ?? 1);
  });

  const targetCategories: LootCategory[] =
    classId === 'compiler'
      ? ['weapon', 'drone', 'super', 'stat', 'shield']
      : ['weapon', 'totem', 'super', 'stat', 'shield'];
  for (let i = targetCategories.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [targetCategories[i], targetCategories[j]] = [targetCategories[j], targetCategories[i]];
  }

  const rareIdx = RARITY_ORDER.indexOf('rare');
  let highTierCount = 0;

  const forcesHighTier = (bp: LootBlueprint): boolean => {
    if (isHighTierRarity(bp.minRarity)) return true;
    const saved = perkProgress[bp.baseId];
    if (!saved) return false;
    const savedRarity = clampRarity(tierToRarity(saved.tier), bp.minRarity, bp.maxRarity);
    return isHighTierRarity(savedRarity);
  };

  for (let slot = 0; slot < count; slot++) {
    const preferredCat = targetCategories[slot % targetCategories.length];
    const disallowHighTier = highTierCount >= MAX_HIGH_TIER_PER_CHOICE_SET;

    let targetRarity = rollRarity(room, isBossReward, rng, sectorModifier);
    if (disallowHighTier && isHighTierRarity(targetRarity)) {
      targetRarity = 'rare';
    }
    const targetIdx = RARITY_ORDER.indexOf(targetRarity);

    const unused = eligibleBlueprints.filter((b) => !usedBaseIds.has(b.baseId));
    const capFiltered = disallowHighTier ? unused.filter((b) => !forcesHighTier(b)) : unused;
    const cappedPool = capFiltered.length > 0 ? capFiltered : unused;

    // Filter to blueprints whose [minRarity, maxRarity] spans targetRarity so clampRarity
    // does not silently inflate rolled lower rarities into Epic/Legendary.
    const exactMatch = cappedPool.filter((b) => {
      const minIdx = RARITY_ORDER.indexOf(b.minRarity);
      const maxIdx = RARITY_ORDER.indexOf(b.maxRarity);
      return minIdx <= targetIdx && maxIdx >= targetIdx;
    });
    const maxAtTarget = cappedPool.filter((b) => RARITY_ORDER.indexOf(b.minRarity) <= targetIdx);
    const maxAtRare = cappedPool.filter((b) => RARITY_ORDER.indexOf(b.minRarity) <= rareIdx);

    const matchPool =
      exactMatch.length > 0
        ? exactMatch
        : maxAtTarget.length > 0
          ? maxAtTarget
          : maxAtRare.length > 0
            ? maxAtRare
            : cappedPool;

    const categoryFresh = matchPool.filter(
      (b) => b.category === preferredCat || !usedCategories.has(b.category)
    );
    const candidates = categoryFresh.length > 0 ? categoryFresh : matchPool;
    const preferredPool = candidates.filter((b) => b.category === preferredCat);
    const source = preferredPool.length > 0 ? preferredPool : candidates;
    const blueprint = source[Math.floor(rng() * source.length)];

    const clampedRarity = clampRarity(targetRarity, blueprint.minRarity, blueprint.maxRarity);
    // Respect permanently saved tier without collapsing 'uncommon' rolls into 'common'
    const saved = perkProgress[blueprint.baseId];
    const savedRaisesTier =
      saved && getPerkTierRank(saved.tier) > getPerkTierRank(rarityToPerkTier(clampedRarity));
    const candidateRarity = savedRaisesTier
      ? clampRarity(tierToRarity(saved.tier), blueprint.minRarity, blueprint.maxRarity)
      : clampedRarity;
    const rarity = candidateRarity;
    if (isHighTierRarity(rarity)) {
      highTierCount += 1;
    }

    const scale = RARITY_SCALE[rarity];
    const { summary, detail } = describeBlueprintWithBonus(blueprint, rarity, scale);
    const unsecured = !isPerkSecured(blueprint.baseId, rarity, unlockedPerkKeys);
    const suffix = idTag !== undefined ? `${idTag}` : `${Date.now()}`;

    usedBaseIds.add(blueprint.baseId);
    usedCategories.add(blueprint.category);

    chosen.push({
      id: `${blueprint.baseId}-${rarity}-${suffix}-${slot}`,
      baseId: blueprint.baseId,
      name: blueprint.name,
      category: blueprint.category,
      rarity,
      summary,
      detail,
      classId: blueprint.classId,
      unsecured,
      apply: (stats, currentHp) => applyBlueprintWithBonus(blueprint, stats, currentHp, rarity, scale),
    });
  }

  return chosen;
}

/**
 * Applies ONLY the incremental bonus when a perk levels up during a run
 * (Gray -> Green -> Blue -> Purple -> Exotic), so base stats are never double-applied.
 */
export function applyPerkLevelUpDelta(
  baseId: string,
  fromTier: PerkTier,
  toTier: PerkTier,
  stats: PlayerStats,
  currentHp: number
): { stats: PlayerStats; hp: number; summary: string } {
  const bp = BLUEPRINTS.find((b) => b.baseId === baseId);
  if (!bp) return { stats, hp: currentHp, summary: '' };

  const fromRank = getPerkTierRank(fromTier);
  const toRank = getPerkTierRank(toTier);
  const fromRarity = tierToRarity(fromTier);
  const toRarity = tierToRarity(toTier);
  const fromScale = RARITY_SCALE[fromRarity];
  const toScale = RARITY_SCALE[toRarity];
  const dScale = Math.max(0, toScale - fromScale);

  let nextStats = { ...stats };
  let nextHp = currentHp;

  const crossed = (rankIdx: number) => fromRank < rankIdx && toRank >= rankIdx;
  const rankGreen = PERK_TIER_ORDER.indexOf('green');
  const rankBlue = PERK_TIER_ORDER.indexOf('blue');
  const rankPurple = PERK_TIER_ORDER.indexOf('purple');
  const rankExotic = PERK_TIER_ORDER.indexOf('exotic');

  switch (baseId) {
    case 'plasma-edge':
      nextStats.damage *= 1 + (16 * dScale) / 100;
      break;
    case 'rapid-pulse':
      nextStats.fireRate *= 1 + (14 * dScale) / 100;
      break;
    case 'split-volley':
      if (crossed(rankGreen)) {
        nextStats.damage = nextStats.damage / 0.94;
      }
      if (crossed(rankBlue)) {
        nextStats.multiShot = Math.min(6, nextStats.multiShot + 1);
      }
      if (crossed(rankExotic)) {
        nextStats.multiShot = Math.min(6, nextStats.multiShot + 1);
      }
      break;
    case 'phase-pierce':
      if (crossed(rankGreen)) {
        nextStats.projectileSpeed += 30;
      }
      if (crossed(rankBlue)) {
        nextStats.pierce += 1;
      }
      if (crossed(rankExotic)) {
        nextStats.pierce += 1;
        nextStats.projectileSpeed += 40;
      }
      break;
    case 'chain-spark':
      if (crossed(rankGreen)) {
        nextStats.fireRate *= 1.05;
      }
      if (crossed(rankBlue)) {
        nextStats.chainCount += 1;
      }
      if (crossed(rankExotic)) {
        nextStats.chainCount += 1;
      }
      break;
    case 'totem-storm':
      nextStats.totemDamage *= 1 + (28 * dScale) / 100;
      nextStats.totemRadius = Math.min(200, nextStats.totemRadius + 18 * dScale);
      break;
    case 'totem-mend':
      nextStats.totemHeal += 1.8 * dScale;
      nextStats.totemDuration += 1.0 * dScale;
      break;
    case 'totem-dual':
      if (crossed(rankGreen)) nextStats.totemCooldown = Math.max(4.5, nextStats.totemCooldown - 0.4);
      if (crossed(rankBlue)) {
        nextStats.totemCharges = Math.min(3, nextStats.totemCharges + 1);
        nextStats.totemCooldown = Math.max(4.5, nextStats.totemCooldown - 0.3);
      }
      if (crossed(rankPurple)) nextStats.totemCooldown = Math.max(4.5, nextStats.totemCooldown - 0.4);
      if (crossed(rankExotic)) nextStats.totemCooldown = Math.max(4.5, nextStats.totemCooldown - 0.6);
      break;
    case 'seeking-totem': {
      const cfg = SEEKING_TOTEM_TIERS[toRarity];
      nextStats.seekingTotem = true;
      nextStats.stormSpikeRadius = Math.max(nextStats.stormSpikeRadius ?? 0, cfg.radius);
      nextStats.stormSpikeDuration = Math.max(nextStats.stormSpikeDuration ?? 0, cfg.duration);
      nextStats.stormSpikeSlow = Math.max(nextStats.stormSpikeSlow ?? 0, cfg.slowPct / 100);
      nextStats.stormSpikeDamageMult = Math.max(nextStats.stormSpikeDamageMult ?? 0, cfg.dmgPct / 100);
      break;
    }
    case 'super-battery':
      nextStats.superChargeRate *= 1 + (22 * dScale) / 100;
      break;
    case 'super-siphon':
      nextStats.superHeal += roundNice(16 * dScale);
      if (crossed(rankBlue)) nextStats.superChainBonus += 1;
      if (crossed(rankExotic)) nextStats.superChainBonus += 1;
      break;
    case 'stat-hull': {
      const gain = roundNice(22 * dScale);
      nextStats.maxHp += gain;
      nextHp = Math.min(nextStats.maxHp, nextHp + gain);
      break;
    }
    case 'fac-vanguard-surge':
      nextStats.killSuperRefund += roundNice(32 * dScale);
      break;
    case 'fac-vanguard-apex':
      nextStats.bossDamageBonus += (10 * dScale) / 100;
      nextStats.critChance = Math.min(0.88, nextStats.critChance + (3 * dScale) / 100);
      break;
    case 'fac-wardens-bulwark':
      nextStats.stillDamageResist = Math.min(0.6, nextStats.stillDamageResist + (12 * dScale) / 100);
      break;
    case 'fac-wardens-bastion': {
      const hpGain = roundNice(10 * dScale);
      nextStats.roomClearHeal += roundNice(8 * dScale);
      nextStats.maxHp += hpGain;
      nextHp = Math.min(nextStats.maxHp, nextHp + hpGain);
      break;
    }
    case 'fac-brokers-dice':
      if (crossed(rankExotic)) nextStats.lootRerolls = Math.min(4, nextStats.lootRerolls + 1);
      break;
    case 'fac-brokers-gilded':
      nextStats.shardBonus += (8 * dScale) / 100;
      nextStats.moveSpeed = Math.min(1.55, nextStats.moveSpeed + (3 * dScale) / 100);
      break;
    case 'fw-barricade-mend':
      nextStats.barricadeHpBonus += roundNice(36 * dScale);
      nextStats.totemHeal += 1.6 * dScale;
      break;
    case 'fw-ram-force':
      nextStats.ramCooldownMult = Math.max(
        0.55,
        nextStats.ramCooldownMult * (1 - Math.min(0.18, (12 * dScale) / 100))
      );
      nextStats.ramDamageBonus += (22 * dScale) / 100;
      break;
    case 'fw-aperture-amp':
      nextStats.apertureDamageBonus += (16 * dScale) / 100;
      break;
    case 'fw-dual-barricade':
      if (crossed(rankGreen)) {
        nextStats.totemCooldown = Math.max(4.5, nextStats.totemCooldown - 0.6);
        nextStats.barricadeHpBonus += 15;
      }
      if (crossed(rankBlue)) {
        nextStats.totemCharges = Math.min(3, nextStats.totemCharges + 1);
        nextStats.totemCooldown = Math.max(4.5, nextStats.totemCooldown - 0.4);
        nextStats.barricadeHpBonus += 15;
      }
      if (crossed(rankPurple)) {
        nextStats.totemCooldown = Math.max(4.5, nextStats.totemCooldown - 0.3);
      }
      if (crossed(rankExotic)) {
        nextStats.totemCooldown = Math.max(4.5, nextStats.totemCooldown - 0.3);
        nextStats.barricadeHpBonus += 30;
      }
      break;
    case 'gl-decoy-cd':
      nextStats.totemCooldown = Math.max(4.0, nextStats.totemCooldown - Math.min(2.0, 1.3 * dScale));
      break;
    case 'gl-decoy-blast':
      nextStats.totemDamage *= 1 + (28 * dScale) / 100;
      nextStats.totemRadius = Math.min(200, nextStats.totemRadius + 14 * dScale);
      break;
    case 'gl-dual-decoy':
      if (crossed(rankGreen)) nextStats.totemCooldown = Math.max(4.0, nextStats.totemCooldown - 0.3);
      if (crossed(rankBlue)) nextStats.totemCooldown = Math.max(4.0, nextStats.totemCooldown - 0.3);
      if (crossed(rankPurple)) nextStats.totemCooldown = Math.max(4.0, nextStats.totemCooldown - 0.3);
      if (crossed(rankExotic)) {
        nextStats.totemCooldown = Math.max(4.0, nextStats.totemCooldown - 0.2);
        nextStats.seekingTotem = true;
      }
      break;
    case 'gl-crash-amp':
      nextStats.superDamage *= 1 + (30 * dScale) / 100;
      nextStats.superStunDuration = Math.min(2.2, nextStats.superStunDuration + 0.15 * dScale);
      break;
    case 'cp-extra-drone':
      if (crossed(rankGreen)) nextStats.compilerDroneFireRate *= 1.1;
      if (crossed(rankBlue)) nextStats.compilerDrones = Math.min(5, nextStats.compilerDrones + 1);
      if (crossed(rankExotic)) {
        nextStats.compilerDrones = Math.min(5, nextStats.compilerDrones + 1);
        nextStats.compilerDroneDamageMult = Math.min(0.75, nextStats.compilerDroneDamageMult + 0.15);
      }
      break;
    case 'cp-overclocked':
      nextStats.compilerDroneFireRate *= 1 + (25 * dScale) / 100;
      break;
    case 'cp-hardened-rounds': {
      const mult =
        toRarity === 'legendary'
          ? 0.75
          : toRarity === 'epic'
            ? 0.68
            : toRarity === 'rare'
              ? 0.6
              : toRarity === 'uncommon'
                ? 0.5
                : 0.4;
      nextStats.compilerDroneDamageMult = Math.min(
        0.75,
        Math.max(nextStats.compilerDroneDamageMult, mult)
      );
      break;
    }
    case 'cp-killswitch-amp':
      nextStats.superDamage *= 1 + (25 * dScale) / 100;
      nextStats.superChargeRate *= 1 + (8 * dScale) / 100;
      break;
    default:
      break;
  }

  // Apply the signature bonus effect when crossing into Purple or above
  if (fromRank < rankPurple && toRank >= rankPurple && bp.purpleBonus) {
    const bonusRes = bp.purpleBonus.apply(nextStats, nextHp);
    nextStats = bonusRes.stats;
    nextHp = bonusRes.hp;
  }

  const { summary } = describeBlueprintWithBonus(bp, toRarity, toScale);
  return { stats: nextStats, hp: nextHp, summary };
}

function isBlueprintEligibleForClass(
  bp: LootBlueprint,
  classId: ClassId,
  _faction?: { id: FactionId; rank: number },
  startingPerkBaseId?: string | null
): boolean {
  if (isCompilerPerk(bp)) return false;
  if (startingPerkBaseId && bp.baseId === startingPerkBaseId) return false;
  if (bp.excludeFromMidRunCrates || bp.factionId) return false;
  if (bp.classId && bp.classId !== classId) return false;
  if (classId === 'compiler' && bp.category === 'totem') return false;
  if (classId !== 'compiler' && bp.category === 'drone') return false;
  return true;
}

/**
 * Builds the tight 10-perk mid-run crate pool (6 Universal + 4 Class-Specific) for the current class,
 * strictly excluding the player's chosen Starting Perk so crates & terminals never waste a slot.
 */
export function buildFocusedMidRunPerkPool(
  classId: ClassId,
  startingPerkBaseId: string | null,
  faction?: { id: FactionId; rank: number },
  rng: () => number = Math.random
): string[] {
  const TARGET_POOL_SIZE = 10;
  const eligible = BLUEPRINTS.filter((bp) =>
    isBlueprintEligibleForClass(bp, classId, faction, startingPerkBaseId)
  );

  for (let i = eligible.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [eligible[i], eligible[j]] = [eligible[j], eligible[i]];
  }

  return eligible.slice(0, TARGET_POOL_SIZE).map((bp) => bp.baseId);
}

/**
 * Rolls a mid-run Perk Draft (2 choices for Data Crates / Trap Crates, 3 for Corrupted Terminals):
 * - Excludes Starting Perk and already-maxed (Exotic) perks.
 * - New perks always start at Gray (x1).
 * - Already-owned non-maxed perks upgrade by 1 tier (Gray -> Green -> Blue -> Purple -> Exotic).
 * - Biases ~48% of drafts (or 100% on Trap Crate clears) to include at least 1 owned upgradeable perk.
 */
export function rollMidRunPerkDraft(params: {
  count: number;
  activePoolIds: readonly string[];
  ownedPerks: readonly AcquiredPerk[];
  startingPerkBaseId: string | null;
  unlockedPerkKeys: readonly string[];
  faction?: { id: FactionId; rank: number };
  rng?: () => number;
  idTag?: string | number;
  classId?: ClassId;
  upgradeBiasChance?: number;
}): LootCard[] {
  const {
    count,
    activePoolIds,
    ownedPerks,
    startingPerkBaseId,
    unlockedPerkKeys,
    faction,
    rng = Math.random,
    idTag,
    classId = 'conduit',
    upgradeBiasChance = 0.48,
  } = params;

  const ownedTierMap = new Map<string, PerkTier>();
  for (const p of ownedPerks) {
    if (p.isStartingPerk || p.baseId === startingPerkBaseId) continue;
    const tier = rarityToPerkTier(p.rarity);
    const prev = ownedTierMap.get(p.baseId);
    ownedTierMap.set(p.baseId, prev ? maxPerkTier(prev, tier) : tier);
  }

  const allEligible = BLUEPRINTS.filter((bp) =>
    isBlueprintEligibleForClass(bp, classId, faction, startingPerkBaseId)
  );
  const poolIdSet = new Set(activePoolIds);
  const focusedNonMaxed = allEligible.filter(
    (bp) => poolIdSet.has(bp.baseId) && ownedTierMap.get(bp.baseId) !== 'exotic'
  );
  const fallbackNonMaxed = allEligible.filter((bp) => ownedTierMap.get(bp.baseId) !== 'exotic');
  const pool =
    focusedNonMaxed.length >= count
      ? focusedNonMaxed
      : fallbackNonMaxed.length > 0
        ? fallbackNonMaxed
        : allEligible;

  const upgradeable = pool.filter((bp) => {
    const owned = ownedTierMap.get(bp.baseId);
    return owned !== undefined && owned !== 'exotic';
  });
  const unowned = pool.filter((bp) => !ownedTierMap.has(bp.baseId));

  const pickedBlueprints: LootBlueprint[] = [];
  const usedBaseIds = new Set<string>();

  const forceUpgrade = upgradeable.length > 0 && rng() < upgradeBiasChance;
  if (forceUpgrade) {
    const pick = upgradeable[Math.floor(rng() * upgradeable.length)];
    pickedBlueprints.push(pick);
    usedBaseIds.add(pick.baseId);
  }

  while (pickedBlueprints.length < count) {
    const remaining = pool.filter((bp) => !usedBaseIds.has(bp.baseId));
    if (remaining.length === 0) break;

    // Slightly favor upgradeable vs unowned naturally when pool shrinks, keeping variety crisp
    const remUpgrades = remaining.filter((bp) => ownedTierMap.has(bp.baseId));
    const remNew = remaining.filter((bp) => !ownedTierMap.has(bp.baseId));
    let pick: LootBlueprint;
    if (remUpgrades.length > 0 && remNew.length > 0) {
      const pickUpgrade = rng() < 0.42;
      const bucket = pickUpgrade ? remUpgrades : remNew;
      pick = bucket[Math.floor(rng() * bucket.length)];
    } else {
      pick = remaining[Math.floor(rng() * remaining.length)];
    }
    usedBaseIds.add(pick.baseId);
    pickedBlueprints.push(pick);
  }

  // Shuffle card order so the forced upgrade slot isn't always first
  for (let i = pickedBlueprints.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pickedBlueprints[i], pickedBlueprints[j]] = [pickedBlueprints[j], pickedBlueprints[i]];
  }

  const suffix = idTag !== undefined ? `${idTag}` : `${Date.now()}`;
  return pickedBlueprints.map((bp, slot) => {
    const existingTier = ownedTierMap.get(bp.baseId);
    if (existingTier) {
      const toTier = getNextPerkTier(existingTier) ?? 'exotic';
      const toRarity = tierToRarity(toTier);
      const scale = RARITY_SCALE[toRarity];
      const { summary, detail } = describeBlueprintWithBonus(bp, toRarity, scale);
      const unsecured = !isPerkSecured(bp.baseId, toRarity, unlockedPerkKeys);
      const fromStacks = getPerkTierStacks(existingTier);
      const stacks = getPerkTierStacks(toTier);
      return {
        id: `${bp.baseId}-${toRarity}-${suffix}-${slot}`,
        baseId: bp.baseId,
        name: bp.name,
        category: bp.category,
        rarity: toRarity,
        summary,
        detail,
        classId: bp.classId,
        unsecured,
        isUpgrade: true,
        fromTier: existingTier,
        toTier,
        fromStacks,
        stacks,
        apply: (stats, currentHp) => {
          const res = applyPerkLevelUpDelta(bp.baseId, existingTier, toTier, stats, currentHp);
          return { stats: res.stats, hp: res.hp };
        },
      };
    }

    // Unowned mid-run perks always start at Gray (Tier 1 / x1)
    const toTier: PerkTier = 'gray';
    const toRarity: Rarity = 'common';
    const scale = RARITY_SCALE[toRarity];
    const { summary, detail } = describeBlueprintWithBonus(bp, toRarity, scale);
    const unsecured = !isPerkSecured(bp.baseId, toRarity, unlockedPerkKeys);
    return {
      id: `${bp.baseId}-${toRarity}-${suffix}-${slot}`,
      baseId: bp.baseId,
      name: bp.name,
      category: bp.category,
      rarity: toRarity,
      summary,
      detail,
      classId: bp.classId,
      unsecured,
      isUpgrade: false,
      toTier,
      fromStacks: 0,
      stacks: 1,
      apply: (stats, currentHp) => applyBlueprintWithBonus(bp, stats, currentHp, toRarity, scale),
    };
  });
}

export function getRarityRank(r: Rarity): number {
  return RARITY_ORDER.indexOf(r);
}

export interface BasePerkCatalogEntry {
  baseId: string;
  name: string;
  category: LootCategory;
  classId?: ClassId;
  minRarity: Rarity;
  maxRarity: Rarity;
  defaultTier: PerkTier;
  summary: string;
  detail: string;
}

export interface VaultPerkCatalogEntry {
  key: string;
  baseId: string;
  name: string;
  category: LootCategory;
  classId?: ClassId;
  rarity: Rarity;
  tier: PerkTier;
  summary: string;
  detail: string;
}

export function getBasePerkCatalog(): BasePerkCatalogEntry[] {
  return BLUEPRINTS.filter((bp) => !bp.factionId && !isCompilerPerk(bp)).map((bp) => {
    const defaultTier = getDefaultPerkTier(bp.baseId);
    const sampleRarity = clampRarity(tierToRarity(defaultTier), bp.minRarity, bp.maxRarity);
    const { summary, detail } = describeBlueprintWithBonus(bp, sampleRarity, RARITY_SCALE[sampleRarity]);
    return {
      baseId: bp.baseId,
      name: bp.name,
      category: bp.category,
      classId: bp.classId,
      minRarity: bp.minRarity,
      maxRarity: bp.maxRarity,
      defaultTier,
      summary,
      detail,
    };
  });
}

/**
 * Full permanent unlock pool across all tiers.
 */
export function getVaultPerkCatalog(): VaultPerkCatalogEntry[] {
  const entries: VaultPerkCatalogEntry[] = [];
  for (const bp of BLUEPRINTS) {
    if (bp.factionId || isCompilerPerk(bp)) continue;
    const defaultTier = getDefaultPerkTier(bp.baseId);
    const r = clampRarity(tierToRarity(defaultTier), bp.minRarity, bp.maxRarity);
    const { summary, detail } = describeBlueprintWithBonus(bp, r, RARITY_SCALE[r]);
    entries.push({
      key: `${bp.baseId}:${r}`,
      baseId: bp.baseId,
      name: bp.name,
      category: bp.category,
      classId: bp.classId,
      rarity: r,
      tier: defaultTier,
      summary,
      detail,
    });
  }
  entries.sort((a, b) => {
    const rDiff = getPerkTierRank(b.tier) - getPerkTierRank(a.tier);
    return rDiff !== 0 ? rDiff : a.name.localeCompare(b.name);
  });
  return entries;
}

/**
 * Builds the Start Run perk row from permanently unlocked perks.
 * Each Starting Perk deploys at its saved permanent tier and XP (defaulting to Gray / x1),
 * and levels up from kills and boss kills when equipped on the Loadout screen.
 * When `classId` is provided, returns shared core perks + perks owned by that class.
 */
export function getUnlockedStartingPerks(
  unlockedPerkKeys: readonly string[],
  perkProgress: Record<string, PerkProgressRecord> = {},
  classId?: ClassId
): LootCard[] {
  const unlockedBaseIds = new Set<string>();

  for (const baseId of Object.keys(perkProgress)) {
    unlockedBaseIds.add(baseId);
  }
  for (const key of unlockedPerkKeys) {
    const sep = key.lastIndexOf(':');
    if (sep <= 0) continue;
    unlockedBaseIds.add(key.slice(0, sep));
  }

  const cards: LootCard[] = [];
  for (const bp of BLUEPRINTS) {
    if (bp.factionId || isCompilerPerk(bp)) continue;
    if (classId && bp.classId && bp.classId !== classId) continue;
    if (!unlockedBaseIds.has(bp.baseId)) continue;

    const saved = perkProgress[bp.baseId];
    const savedTier: PerkTier = saved?.tier ?? getDefaultPerkTier(bp.baseId);
    const savedRarity = tierToRarity(savedTier);
    const scale = RARITY_SCALE[savedRarity];
    const stacks = getPerkTierStacks(savedTier);
    const { summary, detail } = describeBlueprintWithBonus(bp, savedRarity, scale);
    cards.push({
      id: `start-${bp.baseId}-${savedTier}`,
      baseId: bp.baseId,
      name: bp.name,
      category: bp.category,
      rarity: savedRarity,
      summary,
      detail,
      classId: bp.classId,
      unsecured: false,
      toTier: savedTier,
      stacks,
      apply: (stats, currentHp) => applyBlueprintWithBonus(bp, stats, currentHp, savedRarity, scale),
    });
  }

  cards.sort((a, b) => a.name.localeCompare(b.name));

  return cards;
}

export function rollSupplyCachePerk(
  rng: () => number = Math.random,
  idTag?: string | number,
  classId: ClassId = 'conduit'
): LootCard {
  const rareIdx = RARITY_ORDER.indexOf('rare');
  const pool = BLUEPRINTS.filter((bp) => {
    if (isCompilerPerk(bp)) return false;
    if (bp.factionId || bp.excludeFromMidRunCrates) return false;
    if (bp.classId && bp.classId !== classId) return false;
    if (classId === 'compiler' && bp.category === 'totem') return false;
    if (classId !== 'compiler' && bp.category === 'drone') return false;
    const minIdx = RARITY_ORDER.indexOf(bp.minRarity);
    const maxIdx = RARITY_ORDER.indexOf(bp.maxRarity);
    return rareIdx >= minIdx && rareIdx <= maxIdx;
  });
  const blueprint = pool[Math.floor(rng() * pool.length)];
  const rarity: Rarity = 'rare';
  const scale = RARITY_SCALE[rarity];
  const { summary, detail } = describeBlueprintWithBonus(blueprint, rarity, scale);
  const suffix = idTag !== undefined ? `${idTag}` : `${Date.now()}`;
  return {
    id: `supply-${blueprint.baseId}-${rarity}-${suffix}`,
    baseId: blueprint.baseId,
    name: blueprint.name,
    category: blueprint.category,
    rarity,
    summary,
    detail,
    classId: blueprint.classId,
    unsecured: false,
    toTier: rarityToPerkTier(rarity),
    stacks: getPerkTierStacks(rarityToPerkTier(rarity)),
    apply: (stats, currentHp) => applyBlueprintWithBonus(blueprint, stats, currentHp, rarity, scale),
  };
}

export type OverclockBuffKind =
  | 'hot_barrel'
  | 'arc_bleed'
  | 'kinetic_siphon'
  | 'glass_override';

export interface OverclockBuffDef {
  kind: OverclockBuffKind;
  name: string;
  label: string;
  subtitle: string;
  color: string;
  minRooms: number;
  maxRooms: number;
}

export const OVERCLOCK_BUFF_DEFS: readonly OverclockBuffDef[] = [
  {
    kind: 'hot_barrel',
    name: 'HOT-SWAPPED BARREL',
    label: 'HOT BARREL (+30% RATE)',
    subtitle: '+30% Fire Rate',
    color: '#fbbf24',
    minRooms: 1,
    maxRooms: 2,
  },
  {
    kind: 'arc_bleed',
    name: 'ARC BLEED',
    label: 'ARC BLEED (KILL ZAP)',
    subtitle: 'Kills spark nearest foe',
    color: '#38bdf8',
    minRooms: 1,
    maxRooms: 2,
  },
  {
    kind: 'kinetic_siphon',
    name: 'KINETIC SIPHON',
    label: 'KINETIC SIPHON (>70% HP)',
    subtitle: '+25% Spd & faster CDs above 70% HP',
    color: '#34d399',
    minRooms: 1,
    maxRooms: 2,
  },
  {
    kind: 'glass_override',
    name: 'GLASS OVERRIDE',
    label: 'GLASS OVERRIDE (+40% / +20%)',
    subtitle: '+40% Damage dealt · +20% Damage taken',
    color: '#fb7185',
    minRooms: 1,
    maxRooms: 2,
  },
] as const;

export interface ActiveOverclockBuff {
  kind: OverclockBuffKind;
  name: string;
  label: string;
  subtitle: string;
  color: string;
  roomsLeft: number;
}

export function rollCrateOverclock(rng: () => number = Math.random): ActiveOverclockBuff {
  const def = OVERCLOCK_BUFF_DEFS[Math.floor(rng() * OVERCLOCK_BUFF_DEFS.length)];
  const span = Math.max(0, def.maxRooms - def.minRooms);
  const roomsLeft = def.minRooms + (span > 0 ? Math.floor(rng() * (span + 1)) : 0);
  return {
    kind: def.kind,
    name: def.name,
    label: def.label,
    subtitle: def.subtitle,
    color: def.color,
    roomsLeft,
  };
}

