import type { ClassId } from './classes';
import { FactionId, FactionRepMap, FactionRunResult, RunContract } from './factions';
import type { LoadoutSelection } from './loadout';
import type { OverclockBuffKind } from './loot';
import type {
  PerkProgressRecord,
  PerkTier,
  PostExfilProgressItem,
  SeasonalCoreRecord,
} from './perkLevels';
import type { OnboardingStep } from './meta';
import type { SectorAnomalyKind, SectorMapState } from './sectorMap';

export type TutorialPromptStep =
  | 'r1_intro'
  | 'r1_move'
  | 'r1_auto'
  | 'r1_dash'
  | 'r1_ability'
  | 'r1_super'
  | 'r2_crate'
  | 'r3_terminal'
  | 'door_open'
  | 'r4_entry'
  | 'r4_extract'
  | 'r4_purge';

export type HubTunerDialogueStep =
  | 'greeting'
  | 'line_1'
  | 'line_2'
  | 'line_3'
  | 'line_4'
  | 'core_terminal_wake'
  | 'core_line_1'
  | 'core_line_2'
  | 'core_line_3';

export type HubFactionTourDialogue = 'menders' | 'harvest' | 'chorus';

export type GamePhase =
  | 'title'
  | 'hub'
  | 'weapon_cache'
  | 'upgrades'
  | 'collection'
  | 'factions'
  | 'settings'
  | 'playing'
  | 'paused'
  | 'loot'
  | 'sector_choice'
  | 'extraction'
  | 'extracted'
  | 'gameover';

export type GameMode = 'boss_lair' | 'gauntlet';

export type SectorModifier = 'standard' | 'storm_surge' | 'mender';

export type DifficultyTier = 1 | 2 | 3;

export type LairModifierId = 'early_purge' | 'overclocked_bosses' | 'greedy_crates';

export const DIFFICULTY_TIER_META: Record<
  DifficultyTier,
  {
    tier: DifficultyTier;
    name: string;
    shortLabel: string;
    rewardMult: number;
    bonusLabel: string;
    summary: string;
    unlockCondition: string;
  }
> = {
  1: {
    tier: 1,
    name: 'Standard',
    shortLabel: 'T1',
    rewardMult: 1.0,
    bonusLabel: '1.0x',
    summary: 'Baseline enemies · Standard anomalies · +0% rewards',
    unlockCondition: 'Unlocked',
  },
  2: {
    tier: 2,
    name: 'Overdrive',
    shortLabel: 'T2',
    rewardMult: 1.25,
    bonusLabel: '1.25x',
    summary: 'More enemies · Anomalies from Room 1 · +25% rewards',
    unlockCondition: 'Clear Lair 3',
  },
  3: {
    tier: 3,
    name: 'Lockdown',
    shortLabel: 'T3',
    rewardMult: 1.5,
    bonusLabel: '1.5x',
    summary: 'Elite waves · Heavy anomalies · +50% rewards',
    unlockCondition: 'Clear T2 Lair 3',
  },
};

export const LAIR_MODIFIER_DEFS: ReadonlyArray<{
  id: LairModifierId;
  name: string;
  shortLabel: string;
  description: string;
  bonusLabel: string;
}> = [
  {
    id: 'early_purge',
    name: 'Early Purge',
    shortLabel: 'Early Purge',
    description: '-25% Purge countdown clock in every Lair',
    bonusLabel: '+10%',
  },
  {
    id: 'overclocked_bosses',
    name: 'Overclocked',
    shortLabel: 'Overclock Boss',
    description: 'Lair Bosses spawn with Purge Overclock active',
    bonusLabel: '+10%',
  },
  {
    id: 'greedy_crates',
    name: 'Greedy Crates',
    shortLabel: 'Greedy Crates',
    description: 'More Trap Crates · Big Shard burst & 3-pick Upgrade Draft',
    bonusLabel: '+10%',
  },
];

export const TOTAL_ACTS = 3;
export const ROUNDS_PER_ACT = 3;
export const ROOMS_PER_ACT = ROUNDS_PER_ACT + 1; // 3 combat rounds + 1 boss room

export type BossKind = 'void' | 'cryo' | 'arc';

export function getActForRoom(room: number): number {
  const safe = Math.max(1, Math.floor(room));
  return Math.min(TOTAL_ACTS, Math.floor((safe - 1) / ROOMS_PER_ACT) + 1);
}

export function getRoundInAct(room: number): number {
  const safe = Math.max(1, Math.floor(room));
  return ((safe - 1) % ROOMS_PER_ACT) + 1; // 1..3 = combat rounds, 4 = boss
}

export function isBossRoomNumber(room: number): boolean {
  const safe = Math.max(1, Math.floor(room));
  return safe >= ROOMS_PER_ACT && safe <= TOTAL_ACTS * ROOMS_PER_ACT && safe % ROOMS_PER_ACT === 0;
}

export function getBossKindForAct(act: number): BossKind {
  if (act === 2) return 'cryo';
  if (act === 3) return 'arc';
  return 'void';
}

export function getBossDisplayName(kind: BossKind): string {
  if (kind === 'cryo') return 'Frost Arbiter';
  if (kind === 'arc') return 'Tempest Conductor';
  return 'Void Sovereign';
}

export function getExtractionGreedMultiplier(
  act: number,
  isBonusRoom: boolean,
  bonusDepth: number
): number {
  if (isBonusRoom || bonusDepth > 0) {
    return Math.round((2.0 + 0.25 * Math.max(0, bonusDepth)) * 100) / 100;
  }
  if (act >= 3) return 1.75;
  if (act === 2) return 1.35;
  return 1.0;
}

export type WeaponId =
  | 'stormcaller'
  | 'ricochet'
  | 'stillpoint'
  | 'gravity'
  | 'lastlight'
  | 'overcharge'
  | 'vanguard_shotgun'
  | 'wardens_carbine'
  | 'brokers_revolver';

export interface EquippedWeapon {
  id: WeaponId;
  name: string;
  rarity: Rarity;
  summary: string;
  detail: string;
  powerMult: number;
  maxRange?: number;
  factionId?: FactionId;
  xp?: number;
}

export interface PendingWeaponCache {
  version?: number;
  seed: number;
  choices: Record<FactionId, EquippedWeapon[]>;
}

export type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';

export type ControlMode = 'desktop' | 'mobile';

export type LootCategory = 'weapon' | 'totem' | 'drone' | 'super' | 'stat' | 'shield';

export interface PlayerStats {
  maxHp: number;
  damage: number;
  fireRate: number; // shots per second
  projectileSpeed: number;
  projectileSize: number;
  multiShot: number; // total projectiles fired per volley
  pierce: number; // extra enemies a bolt can pass through
  chainCount: number; // enemies lightning chains to on hit
  critChance: number; // 0..1
  moveSpeed: number;
  totemCooldown: number; // seconds
  totemDuration: number; // seconds
  totemRadius: number; // px
  totemDamage: number; // per tick
  totemTickRate: number; // ticks per second
  totemHeal: number; // HP per heal tick
  totemCharges: number; // max active totems allowed
  seekingTotem: boolean; // fires seeking arc bolt & Storm Spike static field on landing
  stormSpikeRadius: number; // Storm Spike static field radius (px)
  stormSpikeDuration: number; // Storm Spike static field duration (seconds)
  stormSpikeDamageMult: number; // Storm Spike tick damage multiplier of totemDamage
  stormSpikeSlow: number; // Storm Spike slow fraction (0..0.75)
  superChargeRate: number; // multiplier
  superDamage: number; // flat base damage of storm blast
  superStunDuration: number; // seconds enemies are stunned
  superHeal: number; // HP restored on super activation
  superChainBonus: number; // extra shockwave explosions
  lightningOrbs: number; // orbiting damage orbs
  lightningOrbDamage: number; // damage per orb contact
  earthShieldMax: number; // max hit-absorbing shield orbs
  earthShieldRegen: number; // seconds to regen 1 charge
  waterShieldHeal: number; // HP restored when taking a hit
  waterShieldSuper: number; // Super energy added on hit (out of 1000)
  killSuperRefund: number; // Vanguard Rank 2 perk: super charge per kill
  stillDamageResist: number; // Wardens Rank 2 perk: damage reduction while standing still
  lootRerolls: number; // Brokers Rank 2 perk: rerolls per loot screen
  bossDamageBonus: number; // Vanguard Rank 4 perk: bonus multiplier vs bosses
  roomClearHeal: number; // Wardens Rank 4 perk: extra heal between rooms
  shardBonus: number; // Brokers Rank 4 perk: bonus multiplier on Shards earned
  // Firewall class-perk bonuses (zero/default on all other classes)
  barricadeHpBonus: number;
  apertureDamageBonus: number;
  ramCooldownMult: number;
  ramDamageBonus: number;
  ramRadiusBonus: number;
  maxKineticBonus: number;
  kineticDamageBonus: number;
  lockdownDurationBonus: number;
  // Compiler class-perk bonuses
  compilerDrones: number;
  compilerDroneFireRate: number;
  compilerDroneDamageMult: number;
  compilerKillSwitchOverclock: boolean;
  // Glitch class-perk bonuses
  decoyPhaseFractureChain: boolean;
}

export interface LootCard {
  id: string;
  baseId: string;
  name: string;
  category: LootCategory;
  rarity: Rarity;
  summary: string;
  detail: string;
  classId?: ClassId;
  unsecured?: boolean;
  isUpgrade?: boolean;
  fromTier?: PerkTier;
  toTier?: PerkTier;
  fromStacks?: number;
  stacks?: number;
  apply: (stats: PlayerStats, currentHp: number) => { stats: PlayerStats; hp: number };
}

export interface AcquiredPerk {
  id: string;
  baseId: string;
  name: string;
  category: LootCategory;
  rarity: Rarity;
  summary: string;
  classId?: ClassId;
  unsecured?: boolean;
  xp?: number;
  stacks?: number;
  startTier?: PerkTier;
  leveledFromTier?: PerkTier;
  isStartingPerk?: boolean;
}

export interface SavedLootOffer {
  id: string;
  baseId: string;
  name: string;
  category: LootCategory;
  rarity: Rarity;
  summary: string;
  detail: string;
  classId?: ClassId;
  unsecured?: boolean;
  isUpgrade?: boolean;
  fromTier?: PerkTier;
  toTier?: PerkTier;
  fromStacks?: number;
  stacks?: number;
}

export interface SavedEnemyState {
  id: number;
  kind: 'mite' | 'wisp' | 'brute';
  xNorm: number;
  yNorm: number;
  vx: number;
  vy: number;
  radius: number;
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  angle: number;
  stunTimer: number;
  shootTimer: number;
  telegraph: number;
  shardValue: number;
  scoreValue: number;
}

export interface SavedArcNodesState {
  centerXNorm: number;
  centerYNorm: number;
  orbitR: number;
  angle: number;
  angVel: number;
  life: number;
  maxLife: number;
  warmup: number;
  damage: number;
}

export interface SavedIcePatchState {
  xNorm: number;
  yNorm: number;
  radius: number;
  life: number;
  maxLife: number;
}

export interface SavedArcStrikeState {
  xNorm: number;
  yNorm: number;
  radius: number;
  timer: number;
  maxTimer: number;
  damage: number;
}

export interface SavedElectricTrailState {
  xNorm: number;
  yNorm: number;
  radius: number;
  life: number;
  maxLife: number;
  damage: number;
}

export interface SavedBossState {
  id: number;
  kind?: BossKind;
  name: string;
  xNorm: number;
  yNorm: number;
  homeYNorm: number;
  radius: number;
  hp: number;
  maxHp: number;
  phase: 1 | 2 | 3 | 4;
  phase2: boolean;
  invulnTimer: number;
  fightTime: number;
  enraged: boolean;
  ringOffset: number;
  patternIndex: number;
  angle: number;
  driftPhase: number;
  damage: number;
  arcNodes?: SavedArcNodesState | null;
}

export interface SavedRunSummary {
  room: number;
  act: number;
  roundInAct: number;
  wave: number;
  isBonusRoom: boolean;
  bonusDepth: number;
  shards: number;
  perkCount: number;
  unsecuredCount: number;
  isLootScreen: boolean;
  isSectorChoiceScreen?: boolean;
  isExtractionScreen: boolean;
  isExtracting?: boolean;
  contractTitle?: string;
  contractProgress?: string;
  contractCompleted?: boolean;
  classId?: ClassId;
  lairIndex?: number;
  sectorRoomLabel?: string;
  isBossRoom?: boolean;
}

export interface HudUpgradeLevels {
  maxHp: number;
  damage: number;
  superChargeRate: number;
  totemCooldown: number;
}

export interface RewardCardItem {
  id: number;
  icon: 'gem' | 'package' | 'zap' | 'shield' | 'sparkles' | 'award';
  name: string;
  color: string;
  detail: string;
}

export interface HudSnapshot {
  phase: GamePhase;
  room: number;
  act: number;
  roundInAct: number;
  roundsPerAct: number;
  wave: number;
  totalWaves: number;
  enemiesRemaining: number;
  hp: number;
  maxHp: number;
  shards: number;
  bankedShards: number;
  extractedShards: number;
  lostShards: number;
  unsecuredCount: number;
  securedCountThisRun: number;
  newlyUnlockedPerks: AcquiredPerk[];
  postExfilProgress: PostExfilProgressItem[];
  lostPerks: AcquiredPerk[];
  insuredPerk: AcquiredPerk | null;
  upgrades: HudUpgradeLevels;
  unlockedPerkKeys: string[];
  perkProgress: Record<string, PerkProgressRecord>;
  weaponProgress: Record<string, PerkProgressRecord>;
  savedRunSummary: SavedRunSummary | null;
  kills: number;
  score: number;
  superCharge: number; // 0..1
  superReady: boolean;
  totemCooldownLeft: number; // seconds until next charge
  totemCooldownTotal: number; // seconds per charge
  totemAvailableCharges: number;
  totemMaxCharges: number;
  totemActiveCount: number;
  dashCooldownLeft: number; // seconds until dash is ready
  dashCooldownTotal: number; // total dash cooldown seconds
  earthShieldCharges: number;
  earthShieldMax: number;
  bannerText: string | null;
  bannerSub: string | null;
  activeRewardCard?: RewardCardItem | null;
  rewardCardOpacity?: number;
  perks: AcquiredPerk[];
  weapon: EquippedWeapon | null;
  weaponChoices: EquippedWeapon[];
  classId: ClassId;
  kineticStacks: number;
  kineticMaxStacks: number;
  firewallAnchorActive: boolean;
  lockdownDomeActive: boolean;
  slagMoltenShotsLeft?: number;
  factionId: FactionId;
  factionRep: FactionRepMap;
  lastFactionResult: FactionRunResult | null;
  lootRerollsLeft: number;
  isWindfallBonus: boolean;
  runTimeSec: number;
  isBossRoom: boolean;
  isBonusRoom: boolean;
  bonusDepth: number;
  pendingBonusChest: number;
  lastChestReward: number;
  greedMultiplier: number;
  isExtracting: boolean;
  tetherProgress: number; // 0..1 during 8s Tether Surge
  sectorModifier: SectorModifier;
  sectorVolatileOption: 'storm_surge' | 'mender';
  bossKind: BossKind | null;
  bossName: string | null;
  bossHp: number;
  bossMaxHp: number;
  bossPhase: number;
  bossPhase2: boolean;
  bossEnraged: boolean;
  activeContract: RunContract | null;
  bailoutAvailable: boolean;
  controlMode: ControlMode;
  bossPrompt: { bossName: string; bossKind: BossKind } | null;
  sectorPurgeTimeLeft?: number | null;
  sectorPurgeActive?: boolean;
  sectorPurgeTier?: number;
  bossPurgeOverclock?: boolean;
  gamepadConnected?: boolean;
  sectorLootSource?: 'crate' | 'terminal' | 'trap_crate' | null;
  overclockLabel?: string | null;
  overclockTimeLeft?: number;
  overclockRoomsLeft?: number;
  overclockColor?: string | null;
  overshieldHp?: number;
  gameMode: GameMode;
  masteredClasses: ClassId[];
  classMasteryAchievements: Partial<Record<ClassId, Record<string, number>>>;
  masteredSkins: Partial<Record<ClassId, boolean>>;
  selectedSkin: Partial<Record<ClassId, 'default' | 'mastery'>>;
  characterSkinId?: string | null;
  newlyMasteredClass?: ClassId | null;
  selectedStartingPerkByClass?: Partial<Record<ClassId, string | null>>;
  pendingCorruptedAnomaly?: {
    anomaly: {
      id: 'glass-override' | 'coolant-bleed' | 'unstable-capacitor';
      name: string;
      subtitle: string;
      upside: string;
      downside: string;
      color: string;
      roomsLeft?: number;
    };
    shardsReward: number;
  } | null;
  corruptedAnomaly?: {
    id: 'glass-override' | 'coolant-bleed' | 'unstable-capacitor';
    name: string;
    subtitle: string;
    upside: string;
    downside: string;
    color: string;
    roomsLeft?: number;
  } | null;
  lowGravityVisualActive?: boolean;
  lowGravityRoomKey?: string;
  seasonalCore: SeasonalCoreRecord;
  runSeasonalCoreXp?: number;
  runWeaponXp?: number;
  stabilizerCharges?: number;
  stabilizerMaxCharges?: number;
  stabilizerCooldownLeft?: number;
  stabilizerOverclockLeft?: number;
  stabilizerCheatDeathUsed?: boolean;
  highestDifficultyUnlocked: DifficultyTier;
  selectedDifficultyTier: DifficultyTier;
  selectedLairModifiers: LairModifierId[];
  activeDifficultyTier: DifficultyTier;
  activeLairModifiers: LairModifierId[];
  selectedLoadout: LoadoutSelection;
  onboardingStep: OnboardingStep;
  isTutorialRun?: boolean;
  tutorialStep?: TutorialPromptStep | null;
  tutorialNeedsConfirm?: boolean;
  tutorialFrozen?: boolean;
  hubTunerDialogueStep?: HubTunerDialogueStep | null;
  hubFactionDialogue?: HubFactionTourDialogue | null;
  tutorialHubTransitionAlpha?: number;
}

export interface SavedSalvageBeaconState {
  xNorm: number;
  yNorm: number;
  radius: number;
  activeTimer: number;
  activeDuration: number;
  activated: boolean;
}

export interface SavedRunSnapshot {
  version: number;
  room: number;
  wave?: number;
  shards: number;
  kills: number;
  score: number;
  hp: number;
  runTimeSec: number;
  stats: PlayerStats;
  perks: AcquiredPerk[];
  unsecuredLoot?: AcquiredPerk[];
  weapon?: EquippedWeapon | null;
  classId?: ClassId;
  factionId?: FactionId;
  bossDefeatedThisRun?: boolean;
  roomsClearedThisRun?: number;
  superCharge: number;
  totemAvailableCharges: number;
  totemCooldownLeft: number;
  dashCooldownLeft?: number;
  earthShieldCharges: number;
  earthShieldRegenLeft: number;
  isBonusRoom: boolean;
  bonusDepth: number;
  pendingBonusChest: number;
  lastChestReward: number;
  isBossRoom?: boolean;
  isExtracting?: boolean;
  tetherProgress?: number;
  tetherSpawnTimer?: number;
  salvageBeacon?: SavedSalvageBeaconState | null;
  activeContract?: RunContract | null;
  resumeTarget: 'playing' | 'loot' | 'sector_choice' | 'extraction';
  sectorModifier?: SectorModifier;
  sectorVolatileOption?: 'storm_surge' | 'mender';
  lootIsBoss?: boolean;
  lootRerollsLeft?: number;
  isWindfallBonus?: boolean;
  pendingWindfall?: boolean;
  savedLootOffers?: SavedLootOffer[];
  rngSeed?: number;
  rngState?: number;
  playerXNorm?: number;
  playerYNorm?: number;
  nextEnemyId?: number;
  spawnQueue?: ('mite' | 'wisp' | 'brute')[];
  spawnTimer?: number;
  enemies?: SavedEnemyState[];
  boss?: SavedBossState | null;
  icePatches?: SavedIcePatchState[];
  arcStrikes?: SavedArcStrikeState[];
  electricTrails?: SavedElectricTrailState[];
  shotCounter?: number;
  insuranceActive?: boolean;
  supplyApplied?: boolean;
  bailoutAvailable?: boolean;
  reviveAvailable?: boolean;
  startingPerkBaseId?: string | null;
  runStartingPerkXp?: number;
  runWeaponXp?: number;
  runSeasonalCoreXp?: number;
  stabilizerCharges?: number;
  stabilizerCooldownLeft?: number;
  stabilizerCheatDeathUsed?: boolean;
  activeMidRunPerkIds?: string[];
  sectorLootSource?: 'crate' | 'terminal' | 'trap_crate' | null;
  sectorLootCount?: number;
  sectorLootUpgradeBias?: number;
  gameMode?: GameMode;
  difficultyTier?: DifficultyTier;
  activeLairModifiers?: LairModifierId[];
  stormSpikePatches?: StormSpikePatch[];
  sectorMap?: SectorMapState | null;
  sectorRoomEnemies?: Record<number, SavedEnemyState[]>;
  sectorRoomShards?: Record<number, SavedShardDropState[]>;
  shardDrops?: SavedShardDropState[];
  brokenPropIds?: string[];
  activeAnomaly?: SectorAnomalyKind | null;
  overclockBuff?: SavedOverclockBuffState | null;
  corruptedAnomaly?: {
    id: 'glass-override' | 'coolant-bleed' | 'unstable-capacitor';
    name: string;
    subtitle: string;
    upside: string;
    downside: string;
    color: string;
    roomsLeft?: number;
  } | null;
  pendingCorruptedAnomaly?: {
    anomaly: {
      id: 'glass-override' | 'coolant-bleed' | 'unstable-capacitor';
      name: string;
      subtitle: string;
      upside: string;
      downside: string;
      color: string;
      roomsLeft?: number;
    };
    shardsReward: number;
  } | null;
}

export interface SavedShardDropState {
  xNorm: number;
  yNorm: number;
  vx: number;
  vy: number;
  value: number;
  life: number;
  bob: number;
  kind?: 'shard' | 'hp';
  z?: number;
  vz?: number;
  spawnDelay?: number;
  popped?: boolean;
  bounceCount?: number;
  isChestDrop?: boolean;
}

export interface SavedOverclockBuffState {
  kind: OverclockBuffKind;
  name: string;
  label: string;
  subtitle: string;
  color: string;
  roomsLeft: number;
}

export interface StormSpikePatch {
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
  damage: number;
  slowFactor: number;
  tickTimer: number;
}

export const RARITY_META: Record<
  Rarity,
  {
    label: string;
    color: string;
    border: string;
    bg: string;
    glow: string;
  }
> = {
  common: {
    label: 'Common',
    color: '#cbd5e1',
    border: 'rgba(148, 163, 184, 0.55)',
    bg: 'rgba(30, 41, 59, 0.72)',
    glow: '0 0 18px rgba(148, 163, 184, 0.16)',
  },
  uncommon: {
    label: 'Uncommon',
    color: '#4ade80',
    border: 'rgba(34, 197, 94, 0.65)',
    bg: 'rgba(10, 34, 24, 0.78)',
    glow: '0 0 22px rgba(34, 197, 94, 0.24)',
  },
  rare: {
    label: 'Rare',
    color: '#38bdf8',
    border: 'rgba(56, 189, 248, 0.72)',
    bg: 'rgba(8, 30, 48, 0.8)',
    glow: '0 0 24px rgba(56, 189, 248, 0.28)',
  },
  epic: {
    label: 'Epic',
    color: '#c084fc',
    border: 'rgba(168, 85, 247, 0.78)',
    bg: 'rgba(32, 16, 52, 0.82)',
    glow: '0 0 28px rgba(168, 85, 247, 0.34)',
  },
  legendary: {
    label: 'Legendary',
    color: '#fb923c',
    border: 'rgba(249, 115, 22, 0.86)',
    bg: 'rgba(46, 22, 10, 0.86)',
    glow: '0 0 34px rgba(249, 115, 22, 0.42)',
  },
};

export const CATEGORY_LABELS: Record<LootCategory, string> = {
  weapon: 'Weapon',
  totem: 'Totem',
  drone: 'Drone',
  super: 'Super',
  stat: 'Stat',
  shield: 'Shield',
};

export function getCategoryLabel(category: LootCategory, classId?: ClassId): string {
  if (category === 'totem' && classId === 'firewall') return 'Barricade';
  if (category === 'totem' && classId === 'glitch') return 'Decoy';
  if (category === 'totem' && classId === 'compiler') return 'Drone';
  return CATEGORY_LABELS[category];
}

export function createBaseStats(): PlayerStats {
  return {
    maxHp: 100,
    damage: 18,
    fireRate: 3.1,
    projectileSpeed: 640,
    projectileSize: 6,
    multiShot: 1,
    pierce: 0,
    chainCount: 0,
    critChance: 0.08,
    moveSpeed: 1,
    totemCooldown: 12,
    totemDuration: 7.5,
    totemRadius: 112,
    totemDamage: 16,
    totemTickRate: 2.2,
    totemHeal: 3.5,
    totemCharges: 1,
    seekingTotem: false,
    stormSpikeRadius: 0,
    stormSpikeDuration: 0,
    stormSpikeDamageMult: 0,
    stormSpikeSlow: 0,
    superChargeRate: 1,
    superDamage: 145,
    superStunDuration: 0.75,
    superHeal: 0,
    superChainBonus: 0,
    lightningOrbs: 0,
    lightningOrbDamage: 0,
    earthShieldMax: 0,
    earthShieldRegen: 8,
    waterShieldHeal: 0,
    waterShieldSuper: 0,
    killSuperRefund: 0,
    stillDamageResist: 0,
    lootRerolls: 0,
    bossDamageBonus: 0,
    roomClearHeal: 0,
    shardBonus: 0,
    barricadeHpBonus: 0,
    apertureDamageBonus: 0,
    ramCooldownMult: 1,
    ramDamageBonus: 0,
    ramRadiusBonus: 0,
    maxKineticBonus: 0,
    kineticDamageBonus: 0,
    lockdownDurationBonus: 0,
    compilerDrones: 3,
    compilerDroneFireRate: 1.0,
    compilerDroneDamageMult: 0.35,
    compilerKillSwitchOverclock: false,
    decoyPhaseFractureChain: false,
  };
}
