import { CLASS_MASTERY_ORDER, type ClassId } from './classes';
import { createDefaultFactionRep, FactionId, FactionRepMap } from './factions';
import {
  clampPerkXp,
  getDefaultPerkTier,
  getDefaultWeaponTier,
  PERK_TIER_ORDER,
  PerkProgressRecord,
  PerkTier,
  SEASONAL_CORE_ID,
  SeasonalCoreRecord,
  tierToRarity,
} from './perkLevels';
import {
  ControlMode,
  DifficultyTier,
  GameMode,
  LairModifierId,
  PendingWeaponCache,
  PlayerStats,
  Rarity,
} from './types';
import {
  createEmptyLoadout,
  LoadoutSelection,
  normalizeLoadoutSelection,
  resolveAffordableLoadout,
} from './loadout';
import { isValidPendingWeaponCache } from './weapons';

export type UpgradeId = 'maxHp' | 'damage' | 'superChargeRate' | 'totemCooldown';

export type OnboardingStep =
  | 'tutorial_run'
  | 'hub_intro'
  | 'faction_tour'
  | 'core_terminal'
  | 'first_dive'
  | 'done';

export const ONBOARDING_STEPS: readonly OnboardingStep[] = [
  'tutorial_run',
  'hub_intro',
  'faction_tour',
  'core_terminal',
  'first_dive',
  'done',
] as const;

export type OnboardingFactionRoom = 'menders' | 'harvest' | 'chorus';

export const ONBOARDING_FACTION_ROOMS: readonly OnboardingFactionRoom[] = [
  'menders',
  'harvest',
  'chorus',
] as const;

export type OnboardingHubMarkerId =
  | 'tuner'
  | 'door_menders'
  | 'door_harvest'
  | 'door_chorus'
  | 'menders_cradle'
  | 'harvest_bench'
  | 'chorus_spire'
  | 'archive'
  | 'tether_portal'
  | 'collections'
  | 'upgrades'
  | 'lockers';

export const ONBOARDING_HUB_MARKER_IDS: readonly OnboardingHubMarkerId[] = [
  'tuner',
  'door_menders',
  'door_harvest',
  'door_chorus',
  'menders_cradle',
  'harvest_bench',
  'chorus_spire',
  'archive',
  'tether_portal',
  'collections',
  'upgrades',
  'lockers',
] as const;

function normalizeOnboardingVisitedFactions(val: unknown): OnboardingFactionRoom[] {
  if (!Array.isArray(val)) return [];
  const seen = new Set<OnboardingFactionRoom>();
  for (const item of val) {
    if (item === 'menders' || item === 'harvest' || item === 'chorus') {
      seen.add(item);
    }
  }
  return ONBOARDING_FACTION_ROOMS.filter((id) => seen.has(id));
}

export function normalizeOnboardingUsedHubObjects(val: unknown): OnboardingHubMarkerId[] {
  if (!Array.isArray(val)) return [];
  const valid = new Set<string>(ONBOARDING_HUB_MARKER_IDS);
  const seen = new Set<OnboardingHubMarkerId>();
  for (const item of val) {
    if (typeof item === 'string' && valid.has(item)) {
      seen.add(item as OnboardingHubMarkerId);
    }
  }
  return ONBOARDING_HUB_MARKER_IDS.filter((id) => seen.has(id));
}

function isValidOnboardingStep(val: unknown): val is OnboardingStep {
  return typeof val === 'string' && (ONBOARDING_STEPS as readonly string[]).includes(val);
}

function hasAnyExistingProgress(parsed: Partial<MetaProgress>): boolean {
  const banked = Number(parsed.bankedShards ?? 0);
  if (Number.isFinite(banked) && banked > 0) return true;
  if (parsed.upgrades && typeof parsed.upgrades === 'object') {
    for (const val of Object.values(parsed.upgrades)) {
      if (Number(val) > 0) return true;
    }
  }
  if (Array.isArray(parsed.unlockedPerkKeys) && parsed.unlockedPerkKeys.length > 0) {
    return true;
  }
  if (parsed.perkProgress && typeof parsed.perkProgress === 'object' && Object.keys(parsed.perkProgress).length > 0) {
    return true;
  }
  if (parsed.weaponProgress && typeof parsed.weaponProgress === 'object' && Object.keys(parsed.weaponProgress).length > 0) {
    return true;
  }
  if (parsed.factionRep && typeof parsed.factionRep === 'object') {
    for (const val of Object.values(parsed.factionRep)) {
      if (Number(val) > 0) return true;
    }
  }
  if (parsed.unlockedLair === 2 || parsed.unlockedLair === 3) return true;
  if (Array.isArray(parsed.masteredClasses) && parsed.masteredClasses.length > 0) return true;
  if (parsed.highestDifficultyUnlocked === 2 || parsed.highestDifficultyUnlocked === 3) return true;
  if (
    parsed.seasonalCore &&
    typeof parsed.seasonalCore === 'object' &&
    (parsed.seasonalCore.tier !== 'gray' || Number(parsed.seasonalCore.xp ?? 0) > 0)
  ) {
    return true;
  }
  if (isValidPendingWeaponCache(parsed.pendingWeaponCache)) return true;
  return false;
}

export interface UpgradeLevels {
  maxHp: number;
  damage: number;
  superChargeRate: number;
  totemCooldown: number;
}

export interface UpgradeDef {
  id: UpgradeId;
  name: string;
  perLevelLabel: string;
  description: string;
  maxLevel: number;
  costs: readonly number[]; // cost to buy level (current + 1)
  formatBonus: (level: number) => string;
}

function tieredBonusPct(level: number, earlyPct: number, latePct: number): number {
  const safeLevel = Math.max(0, Math.min(10, Math.floor(level)));
  const earlyLevels = Math.min(5, safeLevel);
  const lateLevels = Math.max(0, safeLevel - 5);
  return earlyLevels * earlyPct + lateLevels * latePct;
}

export const UPGRADE_DEFS: readonly UpgradeDef[] = [
  {
    id: 'maxHp',
    name: 'Max Health',
    perLevelLabel: '+5% per level (Lv 6-10: +2%)',
    description: 'Start every run with stronger hull plating.',
    maxLevel: 10,
    costs: [30, 60, 110, 180, 280, 390, 550, 770, 1080, 1510],
    formatBonus: (level) => `+${tieredBonusPct(level, 5, 2)}%`,
  },
  {
    id: 'damage',
    name: 'Damage',
    perLevelLabel: '+4% per level (Lv 6-10: +2%)',
    description: 'Boosts base energy bolt damage from the start.',
    maxLevel: 10,
    costs: [35, 70, 125, 200, 310, 430, 600, 840, 1180, 1650],
    formatBonus: (level) => `+${tieredBonusPct(level, 4, 2)}%`,
  },
  {
    id: 'superChargeRate',
    name: 'Super Charge Rate',
    perLevelLabel: '+5% per level (Lv 6-10: +2%)',
    description: 'Fills your lightning storm bar faster on hits.',
    maxLevel: 10,
    costs: [30, 65, 115, 190, 290, 410, 570, 800, 1120, 1570],
    formatBonus: (level) => `+${tieredBonusPct(level, 5, 2)}%`,
  },
  {
    id: 'totemCooldown',
    name: 'Totem Cooldown',
    perLevelLabel: '-4% per level (Lv 6-10: -2%)',
    description: 'Shortens recovery time between totem drops.',
    maxLevel: 10,
    costs: [35, 70, 125, 200, 310, 430, 600, 840, 1180, 1650],
    formatBonus: (level) => `-${tieredBonusPct(level, 4, 2)}%`,
  },
] as const;

export interface MetaProgress {
  bankedShards: number;
  upgrades: UpgradeLevels;
  unlockedPerkKeys: string[]; // `${baseId}:${rarity}` for permanently secured perks
  perkProgress: Record<string, PerkProgressRecord>; // Permanent saved tier & partial XP per baseId (only updated on extract)
  weaponProgress: Record<string, PerkProgressRecord>; // Permanent saved tier & partial XP per weaponId (only updated on extract)
  selectedClassId: ClassId;
  selectedFactionId: FactionId;
  factionRep: FactionRepMap;
  pendingWeaponCache: PendingWeaponCache | null;
  controlMode: ControlMode;
  gameMode: GameMode;
  unlockedLair?: 1 | 2 | 3;
  masteredClasses: ClassId[];
  classMasteryAchievements: Partial<Record<ClassId, Record<string, number>>>;
  masteredSkins: Partial<Record<ClassId, boolean>>;
  selectedSkin: Partial<Record<ClassId, 'default' | 'mastery'>>;
  characterSkinId?: string | null;
  selectedStartingPerkByClass: Partial<Record<ClassId, string | null>>;
  seasonalCore: SeasonalCoreRecord;
  highestDifficultyUnlocked: DifficultyTier;
  selectedDifficultyTier: DifficultyTier;
  selectedLairModifiers: LairModifierId[];
  selectedLoadout: LoadoutSelection;
  onboardingStep: OnboardingStep;
  onboardingVisitedFactions: OnboardingFactionRoom[];
  onboardingUsedHubObjects: OnboardingHubMarkerId[];
}

const META_STORAGE_KEY = 'astral_shaman_meta_v1';
const LEGACY_BANK_STORAGE_KEY = 'astral_shaman_bank_v1';

export function detectDefaultControlMode(): ControlMode {
  return 'desktop';
}

export function createDefaultUpgrades(): UpgradeLevels {
  return {
    maxHp: 0,
    damage: 0,
    superChargeRate: 0,
    totemCooldown: 0,
  };
}

export function createDefaultSeasonalCore(): SeasonalCoreRecord {
  return {
    id: SEASONAL_CORE_ID,
    tier: 'gray',
    xp: 0,
  };
}

export function createDefaultMeta(): MetaProgress {
  return {
    bankedShards: 0,
    upgrades: createDefaultUpgrades(),
    unlockedPerkKeys: [],
    perkProgress: {},
    weaponProgress: {},
    selectedClassId: 'conduit',
    selectedFactionId: 'vanguard',
    factionRep: createDefaultFactionRep(),
    pendingWeaponCache: null,
    controlMode: detectDefaultControlMode(),
    gameMode: 'boss_lair',
    unlockedLair: 1,
    masteredClasses: [],
    classMasteryAchievements: {},
    masteredSkins: {},
    selectedSkin: {},
    characterSkinId: null,
    selectedStartingPerkByClass: {},
    seasonalCore: createDefaultSeasonalCore(),
    highestDifficultyUnlocked: 1,
    selectedDifficultyTier: 1,
    selectedLairModifiers: [],
    selectedLoadout: createEmptyLoadout(),
    onboardingStep: 'tutorial_run',
    onboardingVisitedFactions: [],
    onboardingUsedHubObjects: [],
  };
}

function normalizeMasteredClasses(val: unknown): ClassId[] {
  if (!Array.isArray(val)) return [];
  const validSet = new Set<ClassId>();
  for (const item of val) {
    if (
      item === 'conduit' ||
      item === 'firewall' ||
      item === 'glitch' ||
      item === 'compiler'
    ) {
      validSet.add(item);
    }
  }
  return CLASS_MASTERY_ORDER.filter((id) => validSet.has(id));
}

function normalizeClassMasteryAchievements(val: unknown): Partial<Record<ClassId, Record<string, number>>> {
  if (!val || typeof val !== 'object') return {};
  const out: Partial<Record<ClassId, Record<string, number>>> = {};
  for (const cid of ['conduit', 'firewall', 'glitch'] as const) {
    const classRec = (val as Record<string, unknown>)[cid];
    if (classRec && typeof classRec === 'object') {
      const innerOut: Record<string, number> = {};
      for (const [achId, countVal] of Object.entries(classRec as Record<string, unknown>)) {
        const num = Number(countVal);
        if (Number.isFinite(num) && num > 0) {
          innerOut[achId] = Math.round(num * 10) / 10;
        }
      }
      out[cid] = innerOut;
    }
  }
  return out;
}

function normalizeMasteredSkins(val: unknown): Partial<Record<ClassId, boolean>> {
  if (!val || typeof val !== 'object') return {};
  const out: Partial<Record<ClassId, boolean>> = {};
  for (const cid of ['conduit', 'firewall', 'glitch'] as const) {
    if ((val as Record<string, unknown>)[cid] === true) {
      out[cid] = true;
    }
  }
  return out;
}

function normalizeSelectedSkin(val: unknown): Partial<Record<ClassId, 'default' | 'mastery'>> {
  if (!val || typeof val !== 'object') return {};
  const out: Partial<Record<ClassId, 'default' | 'mastery'>> = {};
  for (const cid of ['conduit', 'firewall', 'glitch'] as const) {
    const skin = (val as Record<string, unknown>)[cid];
    if (skin === 'mastery') {
      out[cid] = 'mastery';
    } else {
      out[cid] = 'default';
    }
  }
  return out;
}

function normalizeClassId(val: unknown): ClassId {
  return val === 'firewall'
    ? 'firewall'
    : val === 'glitch'
    ? 'glitch'
    : 'conduit';
}

function normalizeFactionId(val: unknown): FactionId {
  return val === 'wardens' || val === 'brokers' ? val : 'vanguard';
}

export function normalizeControlMode(_val: unknown): ControlMode {
  return 'desktop';
}

export function normalizeGameMode(val: unknown): GameMode {
  return val === 'gauntlet' ? 'gauntlet' : 'boss_lair';
}

export function normalizeDifficultyTier(val: unknown): DifficultyTier {
  return val === 3 ? 3 : val === 2 ? 2 : 1;
}

const VALID_LAIR_MODIFIERS: readonly LairModifierId[] = [
  'early_purge',
  'overclocked_bosses',
  'greedy_crates',
];

export function normalizeLairModifiers(val: unknown): LairModifierId[] {
  if (!Array.isArray(val)) return [];
  const chosen = new Set<LairModifierId>();
  for (const item of val) {
    if (
      item === 'early_purge' ||
      item === 'overclocked_bosses' ||
      item === 'greedy_crates'
    ) {
      chosen.add(item);
    }
  }
  return VALID_LAIR_MODIFIERS.filter((id) => chosen.has(id));
}

function normalizeSelectedStartingPerks(val: unknown): Partial<Record<ClassId, string | null>> {
  if (!val || typeof val !== 'object') return {};
  const out: Partial<Record<ClassId, string | null>> = {};
  for (const cid of ['conduit', 'firewall', 'glitch', 'compiler'] as const) {
    const v = (val as Record<string, unknown>)[cid];
    if (typeof v === 'string' && v.length > 0) {
      out[cid] = v;
    } else if (v === null) {
      out[cid] = null;
    }
  }
  return out;
}

export function loadMetaProgress(): MetaProgress {
  try {
    const raw = localStorage.getItem(META_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<MetaProgress>;
      const upgrades = createDefaultUpgrades();
      for (const def of UPGRADE_DEFS) {
        const val = Number(parsed.upgrades?.[def.id] ?? 0);
        upgrades[def.id] = Number.isFinite(val)
          ? Math.max(0, Math.min(def.maxLevel, Math.floor(val)))
          : 0;
      }
      const banked = Number(parsed.bankedShards ?? 0);
      const keys = Array.isArray(parsed.unlockedPerkKeys)
        ? parsed.unlockedPerkKeys.filter((k): k is string => typeof k === 'string')
        : [];
      const rep = createDefaultFactionRep();
      for (const fid of ['vanguard', 'wardens', 'brokers'] as const) {
        const rawRep = Number(parsed.factionRep?.[fid] ?? 0);
        rep[fid] = Number.isFinite(rawRep) && rawRep > 0 ? Math.floor(rawRep) : 0;
      }
      const perkProgress = normalizePerkProgress(parsed.perkProgress, keys);
      const weaponProgress = normalizeWeaponProgress(parsed.weaponProgress);
      const highestDifficultyUnlocked = normalizeDifficultyTier(parsed.highestDifficultyUnlocked);
      const selectedDifficultyTier = Math.min(
        highestDifficultyUnlocked,
        normalizeDifficultyTier(parsed.selectedDifficultyTier)
      ) as DifficultyTier;
      const resolvedOnboardingStep: OnboardingStep = isValidOnboardingStep(parsed.onboardingStep)
        ? parsed.onboardingStep
        : hasAnyExistingProgress(parsed)
        ? 'done'
        : 'tutorial_run';
      const resolvedVisitedFactions = normalizeOnboardingVisitedFactions(
        parsed.onboardingVisitedFactions
      );
      let onboardingUsedHubObjects: OnboardingHubMarkerId[];
      if (Array.isArray(parsed.onboardingUsedHubObjects)) {
        onboardingUsedHubObjects = normalizeOnboardingUsedHubObjects(
          parsed.onboardingUsedHubObjects
        );
      } else if (resolvedOnboardingStep === 'done') {
        // Players who already finished onboarding before this update get no new markers.
        onboardingUsedHubObjects = [...ONBOARDING_HUB_MARKER_IDS];
      } else if (resolvedOnboardingStep === 'core_terminal') {
        onboardingUsedHubObjects = [
          'tuner',
          'door_menders',
          'door_harvest',
          'door_chorus',
          'menders_cradle',
          'harvest_bench',
          'chorus_spire',
        ];
      } else if (resolvedOnboardingStep === 'faction_tour') {
        const legacyUsed: OnboardingHubMarkerId[] = ['tuner'];
        if (resolvedVisitedFactions.includes('menders')) {
          legacyUsed.push('door_menders', 'menders_cradle');
        }
        if (resolvedVisitedFactions.includes('harvest')) {
          legacyUsed.push('door_harvest', 'harvest_bench');
        }
        if (resolvedVisitedFactions.includes('chorus')) {
          legacyUsed.push('door_chorus', 'chorus_spire');
        }
        onboardingUsedHubObjects = legacyUsed;
      } else {
        onboardingUsedHubObjects = [];
      }
      return {
        bankedShards: Number.isFinite(banked) && banked > 0 ? Math.floor(banked) : 0,
        upgrades,
        unlockedPerkKeys: Array.from(new Set(keys)),
        perkProgress,
        weaponProgress,
        selectedClassId: normalizeClassId(parsed.selectedClassId),
        selectedFactionId: normalizeFactionId(parsed.selectedFactionId),
        factionRep: rep,
        pendingWeaponCache: isValidPendingWeaponCache(parsed.pendingWeaponCache)
          ? {
              version: parsed.pendingWeaponCache.version,
              seed: parsed.pendingWeaponCache.seed,
              choices: {
                vanguard: parsed.pendingWeaponCache.choices.vanguard.map((w) => ({ ...w })),
                wardens: parsed.pendingWeaponCache.choices.wardens.map((w) => ({ ...w })),
                brokers: parsed.pendingWeaponCache.choices.brokers.map((w) => ({ ...w })),
              },
            }
          : null,
        controlMode: normalizeControlMode(parsed.controlMode),
        gameMode: normalizeGameMode(parsed.gameMode),
        unlockedLair:
          parsed.unlockedLair === 3 ? 3 : parsed.unlockedLair === 2 ? 2 : 1,
        masteredClasses: normalizeMasteredClasses(parsed.masteredClasses),
        classMasteryAchievements: normalizeClassMasteryAchievements(parsed.classMasteryAchievements),
        masteredSkins: normalizeMasteredSkins(parsed.masteredSkins),
        selectedSkin: normalizeSelectedSkin(parsed.selectedSkin),
        characterSkinId:
          typeof parsed.characterSkinId === 'string' && parsed.characterSkinId.length > 0
            ? parsed.characterSkinId
            : null,
        selectedStartingPerkByClass: normalizeSelectedStartingPerks(parsed.selectedStartingPerkByClass),
        seasonalCore: normalizeSeasonalCore(parsed.seasonalCore),
        highestDifficultyUnlocked,
        selectedDifficultyTier,
        selectedLairModifiers: normalizeLairModifiers(parsed.selectedLairModifiers),
        selectedLoadout: resolveAffordableLoadout(
          normalizeLoadoutSelection(parsed.selectedLoadout),
          Number.isFinite(banked) && banked > 0 ? Math.floor(banked) : 0
        ).selection,
        onboardingStep: resolvedOnboardingStep,
        onboardingVisitedFactions: resolvedVisitedFactions,
        onboardingUsedHubObjects,
      };
    }

    // Smoothly migrate banked Shards from the earlier bank-only storage key
    const legacyRaw = localStorage.getItem(LEGACY_BANK_STORAGE_KEY);
    if (legacyRaw) {
      const legacy = JSON.parse(legacyRaw) as { totalBanked?: number };
      const total = Number(legacy?.totalBanked ?? 0);
      const meta = createDefaultMeta();
      meta.bankedShards = Number.isFinite(total) && total > 0 ? Math.floor(total) : 0;
      meta.onboardingStep = meta.bankedShards > 0 ? 'done' : 'tutorial_run';
      if (meta.onboardingStep === 'done') {
        meta.onboardingUsedHubObjects = [...ONBOARDING_HUB_MARKER_IDS];
      }
      saveMetaProgress(meta);
      return meta;
    }
  } catch {
    // Ignore storage read issues
  }
  return createDefaultMeta();
}

export function saveMetaProgress(meta: MetaProgress): void {
  try {
    const clampedUpgrades = createDefaultUpgrades();
    for (const def of UPGRADE_DEFS) {
      const val = Number(meta.upgrades[def.id] ?? 0);
      clampedUpgrades[def.id] = Number.isFinite(val)
        ? Math.max(0, Math.min(def.maxLevel, Math.floor(val)))
        : 0;
    }
    const cleanPerkProgress = normalizePerkProgress(meta.perkProgress, meta.unlockedPerkKeys);
    const cleanWeaponProgress = normalizeWeaponProgress(meta.weaponProgress);
    const highestDifficultyUnlocked = normalizeDifficultyTier(meta.highestDifficultyUnlocked);
    const selectedDifficultyTier = Math.min(
      highestDifficultyUnlocked,
      normalizeDifficultyTier(meta.selectedDifficultyTier)
    ) as DifficultyTier;
    const clean: MetaProgress = {
      bankedShards: Math.max(0, Math.floor(meta.bankedShards)),
      upgrades: clampedUpgrades,
      unlockedPerkKeys: Array.from(new Set(meta.unlockedPerkKeys)),
      perkProgress: cleanPerkProgress,
      weaponProgress: cleanWeaponProgress,
      selectedClassId: normalizeClassId(meta.selectedClassId),
      selectedFactionId: normalizeFactionId(meta.selectedFactionId),
      factionRep: {
        vanguard: Math.max(0, Math.floor(meta.factionRep.vanguard)),
        wardens: Math.max(0, Math.floor(meta.factionRep.wardens)),
        brokers: Math.max(0, Math.floor(meta.factionRep.brokers)),
      },
      pendingWeaponCache: isValidPendingWeaponCache(meta.pendingWeaponCache)
        ? {
            version: meta.pendingWeaponCache.version,
            seed: meta.pendingWeaponCache.seed,
            choices: {
              vanguard: meta.pendingWeaponCache.choices.vanguard.map((w) => ({ ...w })),
              wardens: meta.pendingWeaponCache.choices.wardens.map((w) => ({ ...w })),
              brokers: meta.pendingWeaponCache.choices.brokers.map((w) => ({ ...w })),
            },
          }
        : null,
      controlMode: normalizeControlMode(meta.controlMode),
      gameMode: normalizeGameMode(meta.gameMode),
      unlockedLair: meta.unlockedLair === 3 ? 3 : meta.unlockedLair === 2 ? 2 : 1,
      masteredClasses: normalizeMasteredClasses(meta.masteredClasses),
      classMasteryAchievements: normalizeClassMasteryAchievements(meta.classMasteryAchievements),
      masteredSkins: normalizeMasteredSkins(meta.masteredSkins),
      selectedSkin: normalizeSelectedSkin(meta.selectedSkin),
      characterSkinId:
        typeof meta.characterSkinId === 'string' && meta.characterSkinId.length > 0
          ? meta.characterSkinId
          : null,
      selectedStartingPerkByClass: normalizeSelectedStartingPerks(meta.selectedStartingPerkByClass),
      seasonalCore: normalizeSeasonalCore(meta.seasonalCore),
      highestDifficultyUnlocked,
      selectedDifficultyTier,
      selectedLairModifiers: normalizeLairModifiers(meta.selectedLairModifiers),
      selectedLoadout: resolveAffordableLoadout(
        normalizeLoadoutSelection(meta.selectedLoadout),
        Math.max(0, Math.floor(meta.bankedShards))
      ).selection,
      onboardingStep: isValidOnboardingStep(meta.onboardingStep)
        ? meta.onboardingStep
        : 'tutorial_run',
      onboardingVisitedFactions: normalizeOnboardingVisitedFactions(
        meta.onboardingVisitedFactions
      ),
      onboardingUsedHubObjects: normalizeOnboardingUsedHubObjects(
        meta.onboardingUsedHubObjects
      ),
    };
    localStorage.setItem(META_STORAGE_KEY, JSON.stringify(clean));
    // Keep legacy key mirrored for continuity
    localStorage.setItem(
      LEGACY_BANK_STORAGE_KEY,
      JSON.stringify({ totalBanked: clean.bankedShards })
    );
  } catch {
    // Ignore storage quota issues
  }
}

export function resetMetaProgress(): MetaProgress {
  try {
    localStorage.removeItem(META_STORAGE_KEY);
    localStorage.removeItem(LEGACY_BANK_STORAGE_KEY);
  } catch {
    // Ignore storage issues
  }
  return createDefaultMeta();
}

export function getUpgradeCost(def: UpgradeDef, currentLevel: number): number | null {
  if (currentLevel >= def.maxLevel) return null;
  return def.costs[currentLevel] ?? null;
}

export function applyMetaUpgrades(base: PlayerStats, upgrades: UpgradeLevels): PlayerStats {
  const maxHpPct = tieredBonusPct(upgrades.maxHp, 5, 2);
  const damagePct = tieredBonusPct(upgrades.damage, 4, 2);
  const superChargePct = tieredBonusPct(upgrades.superChargeRate, 5, 2);
  const totemCdPct = tieredBonusPct(upgrades.totemCooldown, 4, 2);
  return {
    ...base,
    maxHp: Math.round(base.maxHp * (1 + maxHpPct / 100)),
    damage: base.damage * (1 + damagePct / 100),
    superChargeRate: base.superChargeRate * (1 + superChargePct / 100),
    totemCooldown: Math.max(4.5, base.totemCooldown * (1 - totemCdPct / 100)),
  };
}

export function applyClassMasteryBonuses(
  base: PlayerStats,
  masteredClasses: readonly ClassId[]
): { stats: PlayerStats; flatHpGain: number } {
  const mastered = new Set(masteredClasses);
  const flatHpGain = mastered.has('firewall') ? 15 : 0;
  return {
    stats: {
      ...base,
      maxHp: Math.round(base.maxHp + flatHpGain),
      superChargeRate: base.superChargeRate * (mastered.has('conduit') ? 1.05 : 1),
      moveSpeed: base.moveSpeed * (mastered.has('glitch') ? 1.05 : 1),
      shardBonus: base.shardBonus + (mastered.has('compiler') ? 0.1 : 0),
    },
    flatHpGain,
  };
}

function isValidPerkTier(val: unknown): val is PerkTier {
  return typeof val === 'string' && (PERK_TIER_ORDER as readonly string[]).includes(val);
}

function normalizePerkProgress(
  raw: unknown,
  unlockedPerkKeys: readonly string[]
): Record<string, PerkProgressRecord> {
  const out: Record<string, PerkProgressRecord> = {};
  if (raw && typeof raw === 'object') {
    for (const [baseId, entry] of Object.entries(raw as Record<string, unknown>)) {
      if (!entry || typeof entry !== 'object') continue;
      const rec = entry as Partial<PerkProgressRecord>;
      const tier: PerkTier = isValidPerkTier(rec.tier) ? rec.tier : getDefaultPerkTier(baseId);
      const xp = clampPerkXp(tier, Number(rec.xp ?? 0));
      out[baseId] = { tier, xp };
    }
  }
  // Ensure any legacy unlockedPerkKeys exist in perkProgress without overwriting saved XP tiers
  for (const key of unlockedPerkKeys) {
    const sep = key.lastIndexOf(':');
    if (sep <= 0) continue;
    const baseId = key.slice(0, sep);
    if (!out[baseId]) {
      out[baseId] = { tier: getDefaultPerkTier(baseId), xp: 0 };
    }
  }
  return out;
}

function normalizeWeaponProgress(raw: unknown): Record<string, PerkProgressRecord> {
  const out: Record<string, PerkProgressRecord> = {};
  const defaultWeaponTier = getDefaultWeaponTier();
  if (raw && typeof raw === 'object') {
    for (const [weaponId, entry] of Object.entries(raw as Record<string, unknown>)) {
      if (!entry || typeof entry !== 'object') continue;
      const rec = entry as Partial<PerkProgressRecord>;
      const tier: PerkTier = isValidPerkTier(rec.tier) ? rec.tier : defaultWeaponTier;
      const xp = clampPerkXp(tier, Number(rec.xp ?? 0));
      out[weaponId] = { tier, xp };
    }
  }
  return out;
}

function normalizeSeasonalCore(raw: unknown): SeasonalCoreRecord {
  if (!raw || typeof raw !== 'object') {
    return createDefaultSeasonalCore();
  }
  const rec = raw as Partial<SeasonalCoreRecord>;
  const id = typeof rec.id === 'string' && rec.id.length > 0 ? rec.id : SEASONAL_CORE_ID;
  const tier: PerkTier = isValidPerkTier(rec.tier) ? rec.tier : 'gray';
  const xp = clampPerkXp(tier, Number(rec.xp ?? 0));
  return { id, tier, xp };
}

/**
 * Resets all saved perk and weapon tiers and experience back to their defaults.
 * Ready to be called by the seasonal soft reset later (no UI button attached).
 */
export function resetAllPerkProgress(meta?: MetaProgress): MetaProgress {
  const target = meta ?? loadMetaProgress();
  const nextProgress: Record<string, PerkProgressRecord> = {};
  const nextWeaponProgress: Record<string, PerkProgressRecord> = {};
  const nextKeys = new Set<string>();

  for (const baseId of Object.keys(target.perkProgress)) {
    const defaultTier = getDefaultPerkTier(baseId);
    nextProgress[baseId] = { tier: defaultTier, xp: 0 };
    nextKeys.add(perkUnlockKey(baseId, tierToRarity(defaultTier)));
  }

  for (const key of target.unlockedPerkKeys) {
    const sep = key.lastIndexOf(':');
    if (sep <= 0) continue;
    const baseId = key.slice(0, sep);
    const defaultTier = getDefaultPerkTier(baseId);
    nextProgress[baseId] = { tier: defaultTier, xp: 0 };
    nextKeys.add(perkUnlockKey(baseId, tierToRarity(defaultTier)));
  }

  const defaultWeaponTier = getDefaultWeaponTier();
  for (const weaponId of Object.keys(target.weaponProgress)) {
    nextWeaponProgress[weaponId] = { tier: defaultWeaponTier, xp: 0 };
  }

  const updated: MetaProgress = {
    ...target,
    perkProgress: nextProgress,
    weaponProgress: nextWeaponProgress,
    unlockedPerkKeys: Array.from(nextKeys),
    seasonalCore: createDefaultSeasonalCore(),
  };
  saveMetaProgress(updated);
  return updated;
}

export function perkUnlockKey(baseId: string, rarity: Rarity): string {
  return `${baseId}:${rarity}`;
}

export function isAtRiskRarity(rarity: Rarity): boolean {
  return rarity === 'epic' || rarity === 'legendary';
}

export function isPerkSecured(
  baseId: string,
  rarity: Rarity,
  unlockedPerkKeys: readonly string[]
): boolean {
  if (!isAtRiskRarity(rarity)) return true;
  return unlockedPerkKeys.includes(perkUnlockKey(baseId, rarity));
}

export interface SoCloseInfo {
  status: 'target' | 'all-affordable' | 'all-maxed';
  upgrade?: UpgradeDef;
  nextLevel?: number;
  cost?: number;
  bankedPct: number;
  projectedPct: number;
  wouldUnlock: boolean;
  shortfallAfterExtract: number;
}

/**
 * Finds the cheapest permanent upgrade the player cannot yet afford with banked Shards,
 * and computes both banked-only and banked+unbanked progress toward it.
 */
export function getSoCloseInfo(
  bankedShards: number,
  unbankedShards: number,
  upgrades: UpgradeLevels
): SoCloseInfo {
  let hasAvailable = false;
  let cheapestUnaffordable: { def: UpgradeDef; nextLevel: number; cost: number } | null = null;

  for (const def of UPGRADE_DEFS) {
    const level = upgrades[def.id];
    const cost = getUpgradeCost(def, level);
    if (cost === null) continue;
    hasAvailable = true;
    if (cost > bankedShards) {
      if (!cheapestUnaffordable || cost < cheapestUnaffordable.cost) {
        cheapestUnaffordable = { def, nextLevel: level + 1, cost };
      }
    }
  }

  if (!hasAvailable) {
    return {
      status: 'all-maxed',
      bankedPct: 100,
      projectedPct: 100,
      wouldUnlock: false,
      shortfallAfterExtract: 0,
    };
  }

  if (!cheapestUnaffordable) {
    return {
      status: 'all-affordable',
      bankedPct: 100,
      projectedPct: 100,
      wouldUnlock: true,
      shortfallAfterExtract: 0,
    };
  }

  const { def, nextLevel, cost } = cheapestUnaffordable;
  const projectedTotal = bankedShards + unbankedShards;
  const bankedPct = Math.max(0, Math.min(100, (bankedShards / cost) * 100));
  const projectedPct = Math.max(0, Math.min(100, (projectedTotal / cost) * 100));

  return {
    status: 'target',
    upgrade: def,
    nextLevel,
    cost,
    bankedPct,
    projectedPct,
    wouldUnlock: projectedTotal >= cost,
    shortfallAfterExtract: Math.max(0, cost - projectedTotal),
  };
}
