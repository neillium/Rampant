import {
  calculateRunRep,
  ContractType,
  FACTION_RANK_THRESHOLDS,
  FactionId,
  FactionRunResult,
  getFactionDef,
  getFactionRank,
  rollRunContract,
  RunContract,
} from './factions';
import type { ClassId } from './classes';
import {
  getEffectiveTotemHealStat,
  getTotemHealRoomCap,
  TOTEM_HEAL_TUNING,
} from './totemHealTuning';
import { getMasterySkinId, getNextSkinId, getSkinMap } from './characterSkins';
import {
  CONDUIT_HOVER_CONFIG,
  computeConduitHoverOffsets,
  drawConduitHoverDebug,
  drawConduitHoverEmbers,
  drawConduitHoverSprite,
  getConduitCastFrame,
  getHeroFactionTrim,
  getHeroPoseBundle,
  getHeroSprites,
  getWeaponHeroPose,
  HERO_PIXEL_SCALE,
  HERO_VIEW_BODY_ANCHOR_X,
  HERO_VIEW_MUZZLE,
  type HeroPoseBundle,
  type HeroView,
  type HeroWeaponPose,
  loadHeroSprites,
} from './heroSprites';
import {
  FIREWALL_FRAME_H,
  FIREWALL_GROUND_OFFSET_PX,
  FIREWALL_PIXEL_SCALE,
  FIREWALL_VIEW_BODY_ANCHOR_X,
  getFirewallArmedFrame,
  getFirewallFrame,
  loadFirewallSprites,
} from './firewallSprites';
import {
  COMPOSITE_WALK_CONFIG,
  GLITCH_ORIGIN_Y,
  GLITCH_PIXEL_SCALE,
  GLITCH_RUN_STEP_DIST_PX,
  drawGlitchLegSeamDebug,
  getGlitchArmedFrame,
  getGlitchCompositeWalkFrame,
  getGlitchCrashedEnemyCanvas,
  getGlitchFlashEnemyCanvas,
  loadGlitchSprites,
  resolveGlitchFrame,
  selectViewWithHysteresis,
  snapAngleTo8DirIndex,
  type GlitchCompositeWalkFrame,
} from './glitchSprites';
import {
  COMPILER_ANCHOR_X,
  COMPILER_ARMED_MUZZLE,
  COMPILER_ORIGIN_Y,
  COMPILER_PIXEL_SCALE,
  getCompilerArmedFrame,
  getCompilerDroneFrame,
  getCompilerFusedArrayFrame,
  loadCompilerSprites,
  resolveCompilerCastFrame,
} from './compilerSprites';
import {
  GLITCH_PALETTE,
  GlitchFxRenderer,
  type GlitchDecoyMineFx,
  type GlitchEnemyStatusVisual,
} from './glitchFx';
import {
  COMPILER_PALETTE,
  CompilerFxRenderer,
  type CompilerBeamRender,
} from './compilerFx';
import {
  ArenaRenderer,
  getThermalGrateState,
  type ArcAnomalyRenderState,
} from './arenaRenderer';
import {
  isPurgePreviewActive,
  renderPurgeMinimapBorder,
  renderPurgeStaticOverlay,
  renderPurgeStaticVignette,
} from './purgeStatic';
import type { HubInteractableId, HubTargetTab } from './hubObjects';
import {
  createHubState,
  interactHubObject,
  renderHubScene,
  resetHubPlayerPosition,
  syncHubArena,
  updateHubScene,
} from './hubScene';
import {
  OnboardingHubMarkerId,
  ONBOARDING_HUB_MARKER_IDS,
} from './meta';
import { FIXED_COMBAT_COLORS, getClassElementalPalette, getFactionTheme } from './theme';
import {
  getTotemSpriteSet,
  loadWorldSprites,
  TOTEM_PIXEL_SCALE,
  TotemElement,
} from './worldSprites';
import {
  ENEMY_PIXEL_SCALE,
  type EnemyFrameBundle,
  type EnemyView,
  getEnemySprites,
  loadEnemySprites,
} from './enemySprites';
import {
  BOSS_PIXEL_SCALE,
  type BossFrameBundle,
  getBossSprites,
} from './bossSprites';
import {
  drawPixelArc,
  drawPixelArcDots,
  drawPixelHexFill,
  drawPixelLine,
  drawPixelQuadCurve,
  FX_PIXEL_SCALE,
  getEnemyOrbSprite,
  getFxSprites,
  getGravityOrbSprite,
  getPlayerBoltSprite,
} from './fxSprites';
import {
  createEmptyLoadout,
  getLoadoutCost,
  LOADOUT_DEFS,
  LoadoutId,
  LoadoutSelection,
  resolveAffordableLoadout,
} from './loadout';
import {
  ActiveOverclockBuff,
  applyPerkLevelUpDelta,
  buildFocusedMidRunPerkPool,
  getRarityRank,
  hydrateLootCard,
  rollCrateOverclock,
  rollLootChoices,
  rollMidRunPerkDraft,
  rollSupplyCachePerk,
  serializeLootCard,
} from './loot';
import { getActiveSynergies, hasSynergy, type SynergyId } from './synergies';
import {
  advanceProgressionXp,
  calculateExfilBonusXp,
  clampPerkXp,
  getAltCatchUpXpMultiplier,
  getDefaultPerkTier,
  getDefaultWeaponTier,
  getPerkTierRank,
  getPerkTierStacks,
  isAltCatchUpUnlocked,
  ORPHANED_STABILIZER_DEF,
  PERK_TIER_META,
  PERK_TIER_ORDER,
  PerkTier,
  PostExfilProgressItem,
  PROGRESSION_XP_AWARDS,
  PROGRESSION_XP_CURVE,
  rarityToPerkTier,
  SEASONAL_CORE_ID,
  SEASONAL_CORE_XP_AWARDS,
  tierToRarity,
} from './perkLevels';
import {
  applyClassMasteryBonuses,
  applyMetaUpgrades,
  getUpgradeCost,
  isPerkSecured,
  loadMetaProgress,
  MetaProgress,
  normalizeDifficultyTier,
  normalizeLairModifiers,
  OnboardingStep,
  perkUnlockKey,
  resetMetaProgress,
  saveMetaProgress,
  UPGRADE_DEFS,
  UpgradeId,
} from './meta';
import { CLASS_MASTERY_DEFS } from './classes';
import { getAchievementsForClass, isClassMastered } from './classMastery';
import { createFreshSeed, SeededRng } from './rng';
import { sound } from './sound';
import {
  AcquiredPerk,
  BossKind,
  ControlMode,
  DifficultyTier,
  DIFFICULTY_TIER_META,
  GameMode,
  createBaseStats,
  EquippedWeapon,
  GamePhase,
  getActForRoom,
  getBossDisplayName,
  getBossKindForAct,
  getExtractionGreedMultiplier,
  HudSnapshot,
  LairModifierId,
  isBossRoomNumber,
  LootCard,
  PlayerStats,
  Rarity,
  ROOMS_PER_ACT,
  ROUNDS_PER_ACT,
  RewardCardItem,
  SavedArcNodesState,
  SavedArcStrikeState,
  SavedBossState,
  SavedElectricTrailState,
  SavedEnemyState,
  SavedIcePatchState,
  SavedLootOffer,
  SavedOverclockBuffState,
  SavedRunSnapshot,
  SavedRunSummary,
  SavedShardDropState,
  SectorModifier,
  StormSpikePatch,
  TOTAL_ACTS,
  HubFactionTourDialogue,
  HubTunerDialogueStep,
  TutorialPromptStep,
  WeaponId,
} from './types';
import {
  createDefaultTutorialWeapon,
  getWeaponMaxRange,
  isValidPendingWeaponCache,
  RARITY_POWER,
  rollWeaponChoices,
  syncPendingWeaponCache,
  WEAPON_CACHE_VERSION,
  WEAPON_REROLL_COST,
} from './weapons';
import {
  buildBossLair,
  Direction,
  getDoorRect,
  getDoorSpawnPos,
  getObstacleWorldPos,
  getPropWorldPos,
  LAIR_CONFIGS,
  LairIndex,
  oppositeDirection,
  populateSectorObstacles,
  roomHasUnlootedCrate,
  roomHasUnlootedTerminal,
  SECTOR_ANOMALY_KINDS,
  SECTOR_ANOMALY_META,
  SECTOR_BEACON_HOLD_SEC,
  SECTOR_DOOR_DEPTH,
  SECTOR_DOOR_WIDTH,
  SECTOR_EXPLORE_WAVE2_DELAY,
  SECTOR_MIN_SPAWN_DIST,
  SECTOR_ROOM_SCALE,
  SECTOR_SPAWN_TELEGRAPH_SEC,
  SECTOR_TERMINAL_HOLD_SEC,
  SectorAnomalyKind,
  SectorMapState,
  SectorObstacle,
  SectorProp,
  SectorRoom,
  unlockAllSectorDoors,
} from './sectorMap';
import {
  buildBreakablePropsForRoom,
  consumeBreakablePropsDevNotification,
  getBreakablePropsDevRevision,
  hitBreakablesCircle,
  hitBreakablesSegment,
  renderBreakableProps as drawBreakablePropsLayer,
  ROOM_PROPS_CONFIG,
  updateBreakableProps,
  type BreakableBreakEvent,
  type BreakableHitSource,
  type BreakableRoomState,
} from './breakableProps';
import { consumeDressingDevNotification } from './roomDressing';
import {
  consumeSetPieceDevNotification,
  renderPixelCorruptedTerminal,
  renderPixelDataCrate,
  renderSetPieceDebugOverlay,
} from './setPieceSprites';
import {
  consumeTetherAnchorDevNotification,
  renderPixelTetherAnchor,
} from './tetherAnchorSprites';
import {
  consumeDoorDevNotification,
  getDevDoorLairOverride,
  getDevDoorStateOverride,
  getDevUnlockLoopFrame,
  isDoorRectDebugOverlayEnabled,
  renderDoorRectDebugOverlay,
  renderPixelAnomalyDoorBadge,
  renderPixelSectorDoor,
  renderSectorDoorFloorChevronPlate,
  type SectorDoorDestKind,
  type SectorDoorVisualState,
} from './doorSprites';
import {
  clearLowGravityVisuals,
  consumeLowGravDevNotification,
  ensureLowGravityRoomVisuals,
  getLowGravityShadowDropPx,
  isDevForceLowGravityActive,
  recordLowGravKnockbackVisual,
  renderLowGravityAuraText,
  renderLowGravityFloorEffects,
  updateLowGravityVisuals,
  type LowGravityRoomContext,
} from './lowGravityVisuals';
import {
  consumeHazardDevNotification,
  drawPixelOutlinedBolt,
  isDevHazardRadiusOverlayEnabled,
  renderDevHazardPreview,
  renderHazardRadiusDebugOverlay,
  renderPixelArcStrikes,
  renderPixelElectricTrails,
  renderPixelIcePatches,
} from './hazardPixelSprites';

interface Vec2 {
  x: number;
  y: number;
}

type EnemyKind = 'mite' | 'wisp' | 'brute';

interface Enemy {
  id: number;
  kind: EnemyKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  angle: number;
  hitFlash: number;
  stunTimer: number;
  shootTimer: number;
  telegraph: number; // 0..1 before wisp fires
  shardValue: number;
  scoreValue: number;
  // Visual-only sprite animation state (never persisted or used by gameplay logic)
  animPhase?: number;
  walkDist?: number;
  fireAnimTimer?: number;
  fracturedTimer?: number;
  slowFxTimer?: number;
  bleedFxTimer?: number;
  bleedTickAccum?: number;
  burnFxTimer?: number;
  burnTickAccum?: number;
  chilledTimer?: number;
  hiveShatterCd?: number;
  crashFxTimer?: number;
  corruptHitFlashTimer?: number;
  phaseStunImmuneTimer?: number;
  spawnDelay?: number;
  spawnDelayMax?: number;
}

interface DyingEnemyFx {
  kind: 'mite' | 'brute';
  x: number;
  y: number;
  elapsed: number;
  duration: number;
}

interface Projectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  isEnemy: boolean;
  isCrit: boolean;
  pierceLeft: number;
  chainCount: number;
  chainedOnce?: boolean;
  bouncesLeft?: number;
  isRicochet?: boolean;
  isGravity?: boolean;
  isStormSurge?: boolean;
  isCryoShard?: boolean;
  isCryoRound?: boolean;
  isCompilerBolt?: boolean;
  isMolten?: boolean;
  isSlagRound?: boolean;
  isPiercingBolt?: boolean;
  splitOnHit?: boolean;
  hitIds: Set<number>;
  life: number;
  distTraveled?: number;
  maxRange?: number;
  color: string;
  visualKind?: 'keeper_node' | 'keeper_purge';
  amplified?: boolean;
  isSpall?: boolean;
  weaponId?: WeaponId;
  mutatorPurple?: boolean;
  mutatorExotic?: boolean;
  bounceCount?: number;
  isMiniSplit?: boolean;
  isAnchorBolt?: boolean;
  isBrinkbreakerTracer?: boolean;
  isSuperSlag?: boolean;
  isJackpot?: boolean;
  shotBurstId?: number;
  spawnOriginX?: number;
  spawnOriginY?: number;
  struckEnemies?: Enemy[];
}

interface IcePatch {
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
}

interface ArcStrike {
  x: number;
  y: number;
  radius: number;
  timer: number;
  maxTimer: number;
  damage: number;
}

interface ElectricTrailNode {
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
  damage: number;
}

interface ArcNodesPair {
  centerX: number;
  centerY: number;
  orbitR: number;
  angle: number;
  angVel: number;
  life: number;
  maxLife: number;
  warmup: number;
  damage: number;
  slowTimer?: number;
}

interface CryoBeamState {
  startAngle: number;
  currentAngle: number;
  endAngle: number;
  sweepSpeed: number;
  gapAngle: number;
  range: number;
}

interface GravityWell {
  x: number;
  y: number;
  life: number;
  maxLife: number;
  radius: number;
  strength: number;
  applyCorrupted?: boolean;
  affectPlayer?: boolean;
}

interface Totem {
  x: number;
  y: number;
  life: number;
  maxLife: number;
  tickTimer: number;
  healTimer: number;
  pulse: number; // 0..1 visual ring pulse
  spin: number;
  resonanceCharge?: number; // 0..3 pips for Conduit Resonance Charge
  dischargeFlash?: number; // 0..1 brief ring discharge flash on Dash Out or Super
  dischargeKind?: 'dash' | 'super';
}

interface ConduitStormWisp {
  x: number;
  y: number;
  pips: number; // 1..3 resonance charge pips vented
  timer: number; // remaining seconds
  maxDuration: number; // 3.5s (1-2 pips) or 4.5s (3 pips)
  speed: number; // drift speed in px/s
  zapTimer: number; // cooldown until next zap
  zapInterval: number; // seconds between zaps
  phase: number; // animation phase
}

interface SeekingArcBolt {
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  elapsed: number;
  duration: number;
  spikeRadius: number;
  spikeDuration: number;
  spikeSlow: number;
  spikeDamageMult: number;
  points: Vec2[];
}

interface LightningBolt {
  points: Vec2[];
  life: number;
  maxLife: number;
  color: string;
  coreColor: string;
  width: number;
  pixel?: boolean;
}

interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
  lineWidth: number;
  implode?: boolean;
  pixel?: boolean;
}

interface ConduitArcPulseWave {
  x: number;
  y: number;
  maxRadius: number;
  pips: 1 | 2 | 3;
  elapsed: number;
  duration: number;
  scorchDuration: number;
}

interface ConduitOverloadColumn {
  x: number;
  y: number;
  elapsed: number;
  duration: number;
}

interface ConduitOverloadRing {
  x: number;
  y: number;
  maxRadius: number;
  elapsed: number;
  duration: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  glow: boolean;
}

interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  life: number;
  maxLife: number;
  color: string;
  scale: number;
}

interface ShardDrop {
  x: number;
  y: number;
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
  sparkleTimer?: number;
  isChestDrop?: boolean;
  magnetized?: boolean;
}

interface ArenaRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const STASIS_FREEZE_TUNING = {
  leadFrames: 1,
  freezeSec: 0.2,
  enemyFreezeSec: 0.8,
  bossFreezeSec: 0.35,
  veilDissolveSec: 0.2,
  releaseSec: 0.55,
  textSec: 1.6,
} as const;

const RUN_STORAGE_KEY = 'astral_shaman_run_v3';
const LEGACY_RUN_STORAGE_KEY_V2 = 'astral_shaman_run_v2';
const LEGACY_RUN_STORAGE_KEY = 'astral_shaman_run_v1';
const TOTAL_WAVES_PER_ROOM = 3;
const SUPER_CHARGE_NEEDED = 1000;
const DASH_DURATION = 0.16;
const DASH_COOLDOWN = 3.5;
const DASH_SPEED = 940;
const FIREWALL_DASH_DURATION = 0.22;
const FIREWALL_DASH_COOLDOWN = 3.8;
const FIREWALL_DASH_SPEED = 760;
const FIREWALL_DASH_INVULN_GRACE = 0.55;
const FIREWALL_MAX_KINETIC_STACKS = 5;
const FIREWALL_ANCHOR_DELAY = 0.6;
const GLITCH_DASH_DURATION = 0.14;
const GLITCH_DASH_COOLDOWN = 2.8;
const GLITCH_DASH_SPEED = 1120;
const GLITCH_DASH_INVULN_GRACE = 0.5;
const DASH_AFTERIMAGE_INTERVAL = 0.026;
const DASH_AFTERIMAGE_LIFE = 0.22;
const BOSS_ID = -100;
const SHARD_RATE = 0.3;
const BONUS_CHEST_BASE = 100;
const BONUS_CHEST_STEP = 75;
const TETHER_SURGE_DURATION = 8.0;
const TETHER_RING_RADIUS = 140;
const TUTORIAL_EXTRACTION_DURATION = 15.0;
const TUTORIAL_EXTRACTION_RADIUS = 40;
const TUTORIAL_TO_HUB_FADE_OUT_DUR = 0.28;
const TETHER_OUTSIDE_RATE = 0.35;
const TETHER_BREACH_ROTATE_INTERVAL = 3.0;
const TETHER_EDGE_WARNING_DURATION = 0.75;
const TETHER_SHOCKWAVE_RADIUS = 190;
const TETHER_SHOCKWAVE_STUN = 0.45;
const TETHER_MAX_ENEMIES_BASE = 6;
const TETHER_MAX_ENEMIES_BONUS = 7;
const TETHER_MAX_WISPS = 2;
const TETHER_MILESTONES = [0.25, 0.5, 0.75] as const;

interface DashAfterimage {
  x: number;
  y: number;
  view: HeroView;
  flipX: 1 | -1;
  weaponPose: HeroWeaponPose;
  ty: number;
  life: number;
  maxLife: number;
  isFirewall?: boolean;
  slamFrame?: 0 | 1 | 2 | null;
}

interface AegisBarricade {
  x: number;
  y: number;
  angle: number; // outward facing angle
  width: number;
  arcRadius: number;
  hp: number;
  maxHp: number;
  life: number;
  maxLife: number;
  hitFlash: number;
  healTimer: number;
  apertureFlash?: number;
  meleeContactCooldowns?: Map<number, number>;
}

interface LockdownDome {
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
}

function calcBonusChest(bonusDepth: number): number {
  const depth = Math.max(1, Math.floor(bonusDepth));
  return BONUS_CHEST_BASE + BONUS_CHEST_STEP * (depth - 1);
}

type BossAction =
  | 'idle'
  | 'spread_telegraph'
  | 'charge_align'
  | 'charge_telegraph'
  | 'charge_dash'
  | 'charge_recover'
  | 'charge_return'
  | 'summon_telegraph'
  | 'ring_telegraph'
  | 'cryo_beam_telegraph'
  | 'cryo_beam_sweep'
  | 'cryo_patch_telegraph'
  | 'cryo_shard_telegraph'
  | 'arc_strike_telegraph'
  | 'arc_nodes_telegraph'
  | 'arc_charge_align'
  | 'arc_charge_telegraph'
  | 'arc_charge_dash'
  | 'arc_charge_recover'
  | 'arc_charge_return';

interface Boss {
  id: number;
  kind: BossKind;
  name: string;
  x: number;
  y: number;
  homeY: number;
  radius: number;
  hp: number;
  maxHp: number;
  phase: 1 | 2 | 3 | 4;
  phase2: boolean;
  invulnTimer: number;
  phaseFlash: number;
  fightTime: number;
  enraged: boolean;
  ringOffset: number;
  action: BossAction;
  timer: number;
  patternIndex: number; // cycles patterns cleanly
  angle: number;
  hitFlash: number;
  stunTimer: number;
  chargeTargetX: number;
  chargeTargetY: number;
  chargeStartX: number;
  chargeStartY: number;
  chargeEndY: number;
  driftPhase: number;
  trail: Vec2[];
  telegraphTotal: number;
  damage: number;
  cryoBeam?: CryoBeamState | null;
  pendingPatches?: Array<{ x: number; y: number; radius: number }>;
  arcNodes?: ArcNodesPair | null;
  trailSpawnDist?: number;
  fracturedTimer?: number;
  corruptHitFlashTimer?: number;
}

export interface RunTelemetry {
  classId: ClassId;
  weaponId: WeaponId | null;
  startingPerkBaseId: string | null;
  startedAt: string;
  startingMasteryCounts: Record<string, number>;
  currentMasteryCounts?: Record<string, number>;
  supersUsed: number;
  ventsOrCashIns: number;
  totemsPlaced: number;
  barricadesPlaced: number;
  decoysDropped: number;
  damageDealtBySource: {
    weapon: number;
    ability: number;
    super: number;
    statusOrHazard: number;
  };
  shieldAbsorbedDamage: number;
  braceMitigatedDamage: number;
  healingDone: {
    burst: number;
    periodic: number;
    other: number;
  };
  damageTaken: number;
  killsByRoomOrBoss: Record<string, number>;
  purgeSecondsInCombat: number;
}

export type TelemetryDamageSource = 'weapon' | 'ability' | 'super' | 'statusOrHazard';

export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private onHudUpdate: (snapshot: HudSnapshot) => void;
  private onLootReady: (
    cards: LootCard[],
    room: number,
    isBossReward: boolean,
    isWindfallBonus: boolean
  ) => void;

  private rafId: number | null = null;
  private lastTime = 0;
  private hudEmitAccum = 0;
  private worldTime = 0;

  private viewW = 390;
  private viewH = 844;
  private dpr = 1;
  private arena: ArenaRect = { x: 0, y: 72, w: 390, h: 630 };

  private topInset = 74;
  private bottomInset = 128;

  private phase: GamePhase = 'title';
  private stats: PlayerStats = createBaseStats();
  private perks: AcquiredPerk[] = [];

  private player = {
    x: 195,
    y: 440,
    vx: 0,
    vy: 0,
    radius: 17,
    angle: -Math.PI / 2,
    hp: 100,
    invulnTimer: 0,
    fireTimer: 0,
    recoil: 0,
    flash: 0,
    trail: [] as Vec2[],
  };

  private room = 1;
  private wave = 1;
  private spawnQueue: EnemyKind[] = [];
  private spawnTimer = 0;
  private waveCooldown = 0;
  private roomClearDelay = 0;
  private nextEnemyId = 1;

  private shards = 0;
  private meta: MetaProgress;
  private extractedShards = 0;
  private lostShards = 0;
  private lostPerks: AcquiredPerk[] = [];
  private insuredPerk: AcquiredPerk | null = null;
  private insuranceActive = false;
  private supplyApplied = false;
  private bailoutAvailable = false;
  private reviveAvailable = false;
  private securedCountThisRun = 0;
  private newlyUnlockedPerks: AcquiredPerk[] = [];
  private postExfilProgress: PostExfilProgressItem[] = [];
  private newlyMasteredClassThisRun: ClassId | null = null;
  private factionId: FactionId = 'vanguard';
  private classId: ClassId = 'conduit';
  private difficultyTier: DifficultyTier = 1;
  private activeLairModifiers = new Set<LairModifierId>();
  private kineticStacks = 0;
  private kineticDecayTimer = 0;
  private kineticTickAccum = 0;
  private barricades: AegisBarricade[] = [];
  private lockdownDome: LockdownDome | null = null;
  private firewallShieldUpTimer = 0;
  private firewallBraceTimer = 0;
  private readonly FIREWALL_BRACE_DURATION = 0.9;
  private breachRamActive = false;
  private breachRamSlammed = false;
  private breachRamDirX = 1;
  private breachRamDirY = 0;
  private breachRamHitIds = new Set<number>();
  private tookDamageInCurrentRoom = false;
  private glitchDeployedDecoyInCurrentRoom = false;
  private roomUntouchedCheckedThisRoom = false;
  private slamAnimTimer = 0;
  private slamAnimDuration = 0;
  private slamKind: 'ram' | 'meteor' | null = null;
  private firewallSlamFx: Array<{
    x: number;
    y: number;
    maxRadius: number;
    life: number;
    maxLife: number;
    kind: 'ram' | 'meteor';
    charged: boolean;
    cracks: Array<{ angle: number; lenFrac: number; gold: boolean }>;
    chunks: Array<{ angle: number; speed: number; size: number; color: string; zSpeed: number }>;
  }> = [];
  private bossDefeatedThisRun = false;
  private roomsClearedThisRun = 0;
  private lastFactionResult: FactionRunResult | null = null;
  private rngSeed = createFreshSeed();
  private rng = new SeededRng(this.rngSeed);
  private savedLootOffers: SavedLootOffer[] = [];
  private lootIsBoss = false;
  private autoSaveAccum = 0;
  private hubState = createHubState();
  private hubMenuOpen = false;
  private hubTunerLineIndex: number | null = null;
  private hubFactionDialogue: HubFactionTourDialogue | null = null;
  private menuOrigin: 'hub' | 'launch_menu' = 'launch_menu';
  private onHubInteract?: (tab: HubTargetTab) => void;

  private lootRerollsLeft = 0;
  private isWindfallBonus = false;
  private pendingWindfall = false;
  private startingPerkBaseId: string | null = null;
  private runStartingPerkXp = 0;
  private runWeaponXp = 0;
  private runSeasonalCoreXp = 0;
  private stabilizerCharges = 1;
  private stabilizerCooldownLeft = 0;
  private stabilizerOvershield = 0;
  private stabilizerOvershieldTimer = 0;
  private stabilizerOverclockTimer = 0;
  private stabilizerCheatDeathUsed = false;
  private activeMidRunPerkIds: string[] = [];
  private sectorLootSource: 'crate' | 'terminal' | 'trap_crate' | null = null;
  private sectorLootCount = 3;
  private sectorLootUpgradeBias = 0.28;
  private overclockBuff: ActiveOverclockBuff | null = null;
  private corruptedAnomaly: {
    id: 'glass-override' | 'coolant-bleed' | 'unstable-capacitor';
    name: string;
    subtitle: string;
    upside: string;
    downside: string;
    color: string;
    roomsLeft?: number;
  } | null = null;
  private pendingCorruptedAnomaly: {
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
  } | null = null;
  private activeAnomaly: SectorAnomalyKind | null = null;
  private anomalyIntroHoldTimer = 0;
  private coolantPuddles: Array<{ x: number; y: number; radius: number; seed: number }> = [];
  private powerSurgeZones: Array<{
    x: number;
    y: number;
    radius: number;
    elapsed: number;
    telegraphDuration: number;
    fired: boolean;
    flashTimer: number;
    damage: number;
  }> = [];
  private arcAnomalies: Array<
    ArcAnomalyRenderState & {
      patrolX: number;
      patrolY: number;
      hitCooldown: number;
      enemyZapCooldown: number;
      trailAccum: number;
      hitFlash: boolean;
    }
  > = [];
  private powerSurgeSpawnTimer = 0;
  private lowGravDriftVx = 0;
  private lowGravDriftVy = 0;
  private volatileGravTimer = 0;
  private volatileGravTelegraph = 0;
  private volatileGravX = 0;
  private volatileGravY = 0;
  private volatileGravMode: 'pull' | 'repulse' = 'pull';
  private vanguardWaveCd = 0;
  private wardensPulseCd = 0;
  private brokenPropIds = new Set<string>();
  private breakablePropsState: BreakableRoomState | null = null;
  private lastBreakablePropsDevRev = -1;
  private kills = 0;
  private score = 0;
  private runTimeSec = 0;

  private superCharge = 0; // 0..SUPER_CHARGE_NEEDED
  private superReadyFlash = 0;
  private totemCooldownLeft = 0;
  private totemAvailableCharges = 1;
  private totemBurstHealCd = 0;
  private totemPeriodicHealCd = 0;
  private timeSincePlayerDamage: number = TOTEM_HEAL_TUNING.suppressAfterHitSec;
  private totemHealThisRoom = 0;
  private totemSpentShownThisRoom = false;
  private devTotemHealLog = {
    tick: 0,
    burst: 0,
    overload: 0,
    other: 0,
    suppressedTicks: 0,
    timeInRingSec: 0,
  };
  private runTelemetry: RunTelemetry | null = null;
  private seekingTotemDelay = 0;
  private dashTimer = 0;
  private dashCooldownLeft = 0;
  private dashVx = 0;
  private dashVy = 0;
  private dashAfterimageAccum = 0;
  private dashAfterimages: DashAfterimage[] = [];
  private earthShieldCharges = 0;
  private earthShieldRegenLeft = 0;
  private lightningOrbCooldowns = new Map<number, number>();
  private dmgAccum = new Map<
    number,
    { total: number; timer: number; x: number; y: number; hasCrit: boolean; isSuper: boolean }
  >();
  private echoSuperTimer = 0;
  private superBossCapRemaining = 0;

  private weapon: EquippedWeapon | null = null;
  private shotCounter = 0;
  private isTutorialRun = false;
  private tutorialStep: TutorialPromptStep | null = null;
  private tutorialNeedsConfirm = false;
  private tutorialFrozen = false;
  private tutorialMoveConfirmed = false;
  private tutorialAutoPromptShown = false;
  private tutorialRoom1SpawnTimer = 0;
  private tutorialMoveDist = 0;
  private tutorialAutoAttackSeen = false;
  private tutorialSuperUsed = false;
  private tutorialRoom2Entered = false;
  private tutorialRoom3Entered = false;
  private tutorialRoom4Entered = false;
  private tutorialPurgeLineShown = false;
  private tutorialToHubFadePhase: 'none' | 'out' = 'none';
  private tutorialToHubFadeTimer = 0;
  private tutorialToHubFadeAlpha = 0;
  private stillpointStandingShots = 0;
  private shotgunBlastCount = 0;
  private shotgunBurstSeq = 0;
  private shotgunBurstHits = new Map<
    number,
    { targetCounts: Map<number, number>; triggered: boolean }
  >();
  private revolverShotCount = 0;
  private railPartitionLines: Array<{
    ax: number;
    ay: number;
    bx: number;
    by: number;
    life: number;
    maxLife: number;
    damage: number;
    hitCooldowns: Map<number, number>;
  }> = [];
  private beamHeat = 0;
  private beamActive = false;
  private beamTarget: { x: number; y: number } | null = null;
  private beamSplitTargets: Array<{ x: number; y: number }> = [];
  private beamTickTimer = 0;
  private stormStaticPulses: Array<{
    x: number;
    y: number;
    radius: number;
    damage: number;
    timer: number;
    interval: number;
    ticksLeft: number;
    targetEnemyId?: number;
    isBoss?: boolean;
  }> = [];

  private enemies: Enemy[] = [];
  private dyingEnemyFx: DyingEnemyFx[] = [];
  private boss: Boss | null = null;
  private isBossRoom = false;
  private isBonusRoom = false;
  private bonusDepth = 0;
  private pendingBonusChest = 0;
  private lastChestReward = 0;
  private lastClearedWasBoss = false;
  private sectorModifier: SectorModifier = 'standard';
  private sectorVolatileOption: 'storm_surge' | 'mender' = 'storm_surge';
  private shardCarry = 0;
  private isExtracting = false;
  private tetherProgress = 0;
  private tetherSpawnTimer = 0;
  private tetherSpawnCount = 0;
  private tetherActiveEdges: number[] = [0, 2];
  private tetherBreachTimer = 3.0;
  private tetherEdgeGlowTimer = 0;
  private tetherMilestonesTriggered: boolean[] = [false, false, false];
  private tetherAnchorPulseStart = -999;
  private activeContract: RunContract | null = null;
  private minHpRatioThisRoom = 1.0;
  private salvageBeacon: {
    x: number;
    y: number;
    radius: number;
    activeTimer: number;
    activeDuration: number;
    activated: boolean;
  } | null = null;
  // Sector 1 2x3 explorable grid MVP state
  private sectorMap: SectorMapState | null = null;
  private sectorRoomEnemies = new Map<number, Enemy[]>();
  private sectorRoomShards = new Map<number, ShardDrop[]>();
  private viewArena: ArenaRect = { x: 0, y: 72, w: 390, h: 630 };
  private arenaViewW = 390;
  private arenaViewH = 630;
  private camX = 0;
  private camY = 0;
  private bossPromptActive = false;
  private bossPromptFromRoomId: number | null = null;
  private bossPromptExitDir: Direction | null = null;
  // Visual-only door shutter unlock animation state (never delays or gates traversal)
  private doorAnimMapRef: SectorMapState | null = null;
  private doorAnimRoomId: number | null = null;
  private doorAnimLastLocked: boolean | null = null;
  private doorUnlockAnimTimer = 0;
  private lastMinimapMapRef: SectorMapState | null = null;
  private lastMinimapRoomId: number | null = null;
  private minimapRoomEnteredAt = -999;
  private pendingAnomalyDoorBadges: Array<{
    dir: Direction;
    rect: { x: number; y: number; w: number; h: number };
  }> = [];
  private lastPurgeTierNotified = 0;
  private bossPurgeBannerShown = false;
  private bossPurgeHazard: {
    cycleTimer: number;
    phase: 'cooldown' | 'telegraph' | 'pulse';
    phaseDuration: number;
    ringThickness: number;
    hitCooldown: number;
  } = {
    cycleTimer: 0,
    phase: 'cooldown',
    phaseDuration: 2.8,
    ringThickness: 58,
    hitCooldown: 0,
  };
  private projectiles: Projectile[] = [];
  private icePatches: IcePatch[] = [];
  private arcStrikes: ArcStrike[] = [];
  private electricTrails: ElectricTrailNode[] = [];
  private gravityWells: GravityWell[] = [];
  private totems: Totem[] = [];
  private stormSpikePatches: StormSpikePatch[] = [];
  private seekingArcBolts: SeekingArcBolt[] = [];
  private bolts: LightningBolt[] = [];
  private shockwaves: Shockwave[] = [];
  private particles: Particle[] = [];
  private floatingTexts: FloatingText[] = [];
  private shardDrops: ShardDrop[] = [];
  private chestPopSeq = 0;
  private arenaRenderer = new ArenaRenderer();

  private shakeIntensity = 0;
  private shakeDirX = 0;
  private shakeDirY = 0;
  private hitStopTimer = 0;
  private stasisLeadFramesLeft = 0;
  private stasisFreezeTimer = 0;
  private stasisFreezeElapsed = 0;
  private stasisFlashFrames = 0;
  private stasisVeilDissolveTimer = 0;
  private stasisSweepAfterRelease = 0;
  private stasisCenterX = 0;
  private stasisCenterY = 0;
  private stasisPulseRadius = 0;
  private stasisOverrideTextTimer = 0;
  private stasisOverrideTextX = 0;
  private stasisOverrideTextY = 0;
  private stasisRings: Array<{
    x: number;
    y: number;
    maxRadius: number;
    elapsed: number;
    duration: number;
    isCheatDeath: boolean;
    cracksDuration: number;
  }> = [];
  private stasisFrozenProjectiles: Array<{ x: number; y: number; color: string }> = [];
  private stasisShatterShards: Array<{
    x: number;
    y: number;
    vx: number;
    vy: number;
    life: number;
    maxLife: number;
    color: string;
  }> = [];
  private stasisEnemyFlashTimers = new Map<number, number>();
  private stasisEnemyFreezeTimers = new Map<number, number>();
  private stasisBossFreezeTimer = 0;
  private stasisFrozenProjTimer = 0;
  private stasisBufferedDash: { dirX?: number; dirY?: number } | null = null;
  private stasisBufferedAbility = false;
  private stasisBufferedSuper = false;
  private stasisBufferedFire = false;
  private descentDropFlashFrames = 0;
  private descentDropFlashX = 0;
  private descentDropFlashY = 0;
  private screenFlash = 0;
  private screenFlashColor = 'rgba(34, 211, 238, 1)';

  private bannerText: string | null = null;
  private bannerSub: string | null = null;
  private bannerTimer = 0;

  private rewardCardQueue: RewardCardItem[] = [];
  private activeRewardCard: RewardCardItem | null = null;
  private rewardCardElapsed = 0;
  private rewardCardLastFadeEmit = -1;
  private rewardCardSeq = 1;
  private readonly REWARD_CARD_HOLD_SEC = 3.5;
  private readonly REWARD_CARD_FADE_SEC = 0.5;

  // Input state
  public controlMode: ControlMode = 'desktop';
  public gameMode: GameMode = 'boss_lair';
  private mouseWorldX = 0;
  private mouseWorldY = 0;
  private mouseScreenX = 0;
  private mouseScreenY = 0;
  private isMouseDown = false;
  private mouseInCanvas = false;
  private activePointerId: number | null = null;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private lastDragDirX = 0;
  private lastDragDirY = 0;
  private lastDragAt = 0;
  private dragCueAlpha = 0;
  private dragOrigin: { x: number; y: number } = { x: 0, y: 0 };
  private joystickX = 0;
  private joystickY = 0;
  private gamepadConnected = false;
  private gamepadMoveX = 0;
  private gamepadMoveY = 0;
  private gamepadAiming = false;
  private isGamepadFiring = false;
  private lastGamepadButtonState: boolean[] = [];
  private gamepadWasInMenu = false;
  private gamepadMenuWaitRelease = false;
  private lastInputDevice: 'keyboard_mouse' | 'gamepad' = 'keyboard_mouse';
  private keys = new Set<string>();
  private idleTime = 0;
  private tapStartTime = 0;
  private tapMoved = 0;
  private lastTapAt = 0;

  // Lightweight visual-only hero animation state (never persisted to save files)
  private heroStridePhase = 0;
  private heroFacingDir: 1 | -1 = 1;
  private heroView: HeroView = 'front';
  private heroBodyTilt = 0;
  private heroMoveVx = 0;
  private heroMoveVy = 0;
  private heroPrevX = 0;
  private heroPrevY = 0;
  private heroCastTimer = 0;
  private heroCastMax = 0.5;
  private heroCastKind: 'totem' | 'super' = 'totem';
  private heroStepDustAccum = 0;
  private heroCloakNodes: Vec2[] = [];
  private heroWalkDist = 0;
  private glitchFx = new GlitchFxRenderer();
  private compilerFx = new CompilerFxRenderer();
  private glitchDecoyMines: GlitchDecoyMineFx[] = [];
  private glitchEnemyVisuals: GlitchEnemyStatusVisual[] = [];
  private glitchBlinkActive = false;
  private glitchBlinkHitIds = new Set<number>();
  private glitchChainLeakDepth = 0;
  private glitchPhasePurgeDepth = 0;
  private glitchStealthTimer = 0;
  private glitchPostStealthWindowTimer = 0;
  private glitchPostCrashWindowTimer = 0;
  private readonly GLITCH_STEALTH_DURATION = 1.75;
  private glitchLastDecoyPos: { x: number; y: number } | null = null;
  private glitchGhostCanvas: HTMLCanvasElement | null = null;
  private slagMoltenShotsLeft = 0;
  private conduitStormWisps: ConduitStormWisp[] = [];
  private conduitArcPulseWaves: ConduitArcPulseWave[] = [];
  private conduitOverloadColumns: ConduitOverloadColumn[] = [];
  private conduitOverloadRings: ConduitOverloadRing[] = [];
  private totemFlashCache = new WeakMap<HTMLCanvasElement, HTMLCanvasElement>();
  private readonly CONDUIT_WISP_MAX_ACTIVE = 2;
  private readonly CONDUIT_WISP_DURATION_BASE = 3.5;
  private readonly CONDUIT_WISP_DURATION_MAX = 4.5;
  private readonly CONDUIT_WISP_SPEED_BASE = 140;
  private readonly CONDUIT_WISP_SPEED_MAX = 165;
  private readonly CONDUIT_WISP_ZAP_INTERVAL_BASE = 0.45;
  private readonly CONDUIT_WISP_ZAP_INTERVAL_MAX = 0.36;
  private readonly CONDUIT_WISP_ZAP_RANGE = 110;
  private thermalShockShatterDepth = 0;
  private hiveShatterDepth = 0;

  // Visual-only per-weapon signature FX pool (zero gameplay effect)
  private weaponFxEffects: {
    kind:
      | 'muzzle_fan'
      | 'rail_tracer'
      | 'wildcard_ring'
      | 'bounce_flash'
      | 'ricochet_trail'
      | 'storm_surge';
    x: number;
    y: number;
    angle: number;
    life: number;
    maxLife: number;
    power: number;
  }[] = [];
  private lastWildcardRoll = 1;

  constructor(
    canvas: HTMLCanvasElement,
    onHudUpdate: (snapshot: HudSnapshot) => void,
    onLootReady: (
      cards: LootCard[],
      room: number,
      isBossReward: boolean,
      isWindfallBonus: boolean
    ) => void
  ) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = context;
    this.onHudUpdate = onHudUpdate;
    this.onLootReady = onLootReady;

    this.meta = loadMetaProgress();
    this.controlMode = 'desktop';
    this.gameMode = this.meta.gameMode ?? 'boss_lair';
    this.ensurePendingWeaponCache();
    this.factionId = this.meta.selectedFactionId;
    this.classId = this.meta.selectedClassId;
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    loadHeroSprites();
    loadFirewallSprites();
    loadGlitchSprites();
    loadCompilerSprites();
    loadWorldSprites();
    loadEnemySprites();
    this.resize();
    this.centerPlayer();
    this.emitHud();
  }

  public setControlMode(_mode: ControlMode): void {
    this.controlMode = 'desktop';
    this.meta.controlMode = 'desktop';
    saveMetaProgress(this.meta);
    if (this.canvas) {
      this.canvas.style.cursor = this.phase === 'playing' ? 'crosshair' : 'default';
    }
    this.emitHud();
  }

  public setGameMode(mode: GameMode): void {
    this.gameMode = mode;
    this.meta.gameMode = mode;
    saveMetaProgress(this.meta);
    this.emitHud();
  }

  public setHubInteractHandler(cb: (tab: HubTargetTab) => void): void {
    this.onHubInteract = cb;
  }

  public setHubMenuOpen(open: boolean): void {
    this.hubMenuOpen = open;
    if (open) {
      this.gamepadMoveX = 0;
      this.gamepadMoveY = 0;
    }
  }

  public getMenuOrigin(): 'hub' | 'launch_menu' {
    return this.menuOrigin;
  }

  public setMenuOrigin(origin: 'hub' | 'launch_menu'): void {
    this.menuOrigin = origin;
  }

  public getOnboardingStep(): OnboardingStep {
    return this.meta.onboardingStep;
  }

  private hasVisitedAllOnboardingFactions(): boolean {
    const visited = this.meta.onboardingVisitedFactions ?? [];
    return (
      visited.includes('menders') &&
      visited.includes('harvest') &&
      visited.includes('chorus')
    );
  }

  private isHubTunerDialogueBlocking(): boolean {
    return this.hubTunerLineIndex !== null;
  }

  private getHubTunerDialogueStep(): HubTunerDialogueStep | null {
    if (this.phase !== 'hub') return null;
    if (this.hubState.fadePhase !== 'none') return null;
    if (this.meta.onboardingStep === 'core_terminal') {
      if (this.hubTunerLineIndex === 0) return 'core_line_1';
      if (this.hubTunerLineIndex === 1) return 'core_line_2';
      if (this.hubTunerLineIndex === 2) return 'core_line_3';
      return 'core_terminal_wake';
    }
    if (this.meta.onboardingStep !== 'hub_intro') {
      return null;
    }
    if (this.hubTunerLineIndex === 0) return 'line_1';
    if (this.hubTunerLineIndex === 1) return 'line_2';
    if (this.hubTunerLineIndex === 2) return 'line_3';
    if (this.hubTunerLineIndex === 3) return 'line_4';
    return 'greeting';
  }

  private markOnboardingHubObjectUsed(id: HubInteractableId): void {
    if (!ONBOARDING_HUB_MARKER_IDS.includes(id as OnboardingHubMarkerId)) return;
    const used = this.meta.onboardingUsedHubObjects ?? [];
    if (!used.includes(id as OnboardingHubMarkerId)) {
      this.meta.onboardingUsedHubObjects = [...used, id as OnboardingHubMarkerId];
      this.hubState.usedHubObjects = this.meta.onboardingUsedHubObjects;
      saveMetaProgress(this.meta);
    }
  }

  public onHubArchiveClosed(): void {
    if (this.phase !== 'hub' || this.meta.onboardingStep !== 'core_terminal') return;
    if (this.hubTunerLineIndex !== null) return;
    this.markOnboardingHubObjectUsed('archive');
    sound.playLootPick();
    this.hubTunerLineIndex = 0;
    this.hubState.tunerDialogueActive = true;
    this.keys.clear();
    this.gamepadMoveX = 0;
    this.gamepadMoveY = 0;
    this.gamepadWasInMenu = true;
    this.emitHud();
  }

  private startHubTunerDialogue(): void {
    if (this.phase !== 'hub') return;
    if (this.meta.onboardingStep === 'done') {
      sound.playLootPick();
      this.markOnboardingHubObjectUsed('tuner');
      this.onHubInteract?.('tuner_shop');
      return;
    }
    if (this.meta.onboardingStep === 'core_terminal') {
      sound.playLootPick();
      this.emitHud();
      return;
    }
    if (this.meta.onboardingStep !== 'hub_intro') return;
    if (this.hubTunerLineIndex !== null) return;
    sound.playLootPick();
    this.hubTunerLineIndex = 0;
    this.hubState.tunerDialogueActive = true;
    this.keys.clear();
    this.gamepadMoveX = 0;
    this.gamepadMoveY = 0;
    this.gamepadWasInMenu = true;
    this.emitHud();
  }

  public confirmHubTunerDialogue(): void {
    if (this.phase !== 'hub') return;
    if (this.meta.onboardingStep === 'core_terminal') {
      if (this.hubTunerLineIndex === null) return;
      sound.playLootPick();
      if (this.hubTunerLineIndex < 2) {
        this.hubTunerLineIndex += 1;
        this.emitHud();
        return;
      }
      // Finished the 3rd post-Archive line -> complete onboarding and persist immediately
      this.hubTunerLineIndex = null;
      this.hubState.tunerDialogueActive = false;
      this.meta.onboardingStep = 'done';
      this.hubState.onboardingStep = 'done';
      saveMetaProgress(this.meta);
      this.gamepadWasInMenu = true;
      this.emitHud();
      return;
    }
    if (this.meta.onboardingStep !== 'hub_intro') return;
    if (this.hubTunerLineIndex === null) return;
    sound.playLootPick();
    if (this.hubTunerLineIndex < 3) {
      this.hubTunerLineIndex += 1;
      this.emitHud();
      return;
    }
    // Finished the 4th line -> advance to faction_tour and persist immediately
    this.hubTunerLineIndex = null;
    this.hubState.tunerDialogueActive = false;
    this.markOnboardingHubObjectUsed('tuner');
    this.meta.onboardingStep = 'faction_tour';
    this.hubState.onboardingStep = 'faction_tour';
    saveMetaProgress(this.meta);
    this.gamepadWasInMenu = true;
    this.emitHud();
  }

  private startHubFactionDialogue(factionRoom: HubFactionTourDialogue): void {
    if (this.phase !== 'hub' || this.meta.onboardingStep !== 'faction_tour') return;
    if (this.hubFactionDialogue !== null) return;
    sound.playLootPick();
    this.hubFactionDialogue = factionRoom;
    this.hubState.factionDialogueActive = true;
    this.keys.clear();
    this.gamepadMoveX = 0;
    this.gamepadMoveY = 0;
    this.gamepadWasInMenu = true;
    this.emitHud();
  }

  public confirmHubFactionDialogue(): void {
    if (this.phase !== 'hub' || this.meta.onboardingStep !== 'faction_tour') return;
    if (!this.hubFactionDialogue) return;
    sound.playLootPick();
    const visited = this.meta.onboardingVisitedFactions ?? [];
    if (!visited.includes(this.hubFactionDialogue)) {
      this.meta.onboardingVisitedFactions = [...visited, this.hubFactionDialogue];
      const cradleId =
        this.hubFactionDialogue === 'menders'
          ? 'menders_cradle'
          : this.hubFactionDialogue === 'harvest'
          ? 'harvest_bench'
          : 'chorus_spire';
      const used = this.meta.onboardingUsedHubObjects ?? [];
      if (!used.includes(cradleId)) {
        this.meta.onboardingUsedHubObjects = [...used, cradleId];
      }
      saveMetaProgress(this.meta);
    }
    this.hubState.visitedFactions = this.meta.onboardingVisitedFactions;
    this.hubState.usedHubObjects = this.meta.onboardingUsedHubObjects ?? [];
    this.hubFactionDialogue = null;
    this.hubState.factionDialogueActive = false;
    this.gamepadWasInMenu = true;
    this.emitHud();
  }

  public enterHub(resetPos = true): void {
    sound.unlock();
    this.resetTutorialState();
    this.menuOrigin = 'hub';
    this.hubMenuOpen = false;
    this.hubTunerLineIndex = null;
    this.hubFactionDialogue = null;
    this.hubState.tunerDialogueActive = false;
    this.hubState.factionDialogueActive = false;
    if (
      this.meta.onboardingStep === 'faction_tour' &&
      this.hasVisitedAllOnboardingFactions()
    ) {
      this.meta.onboardingStep = 'core_terminal';
      saveMetaProgress(this.meta);
    }
    this.hubState.onboardingStep = this.meta.onboardingStep;
    this.hubState.visitedFactions = this.meta.onboardingVisitedFactions ?? [];
    this.hubState.usedHubObjects = this.meta.onboardingUsedHubObjects ?? [];
    this.sectorMap = null;
    this.sectorLootSource = null;
    this.bossPromptActive = false;
    this.bossPromptFromRoomId = null;
    this.bossPromptExitDir = null;
    this.keys.clear();
    this.isMouseDown = false;
    this.activePointerId = null;
    this.joystickX = 0;
    this.joystickY = 0;
    this.gamepadMoveX = 0;
    this.gamepadMoveY = 0;
    this.gamepadWasInMenu = true;
    this.gamepadMenuWaitRelease = true;
    this.clearEntities();
    this.factionId = this.meta.selectedFactionId;
    this.classId = this.meta.selectedClassId;
    this.ensurePendingWeaponCache();
    this.phase = 'hub';
    this.updateArenaBounds();
    if (resetPos || !this.hubState.initialized) {
      resetHubPlayerPosition(this.hubState, this.arena);
    } else {
      syncHubArena(this.hubState, this.arena);
    }
    this.emitHud();
  }

  public openLaunchMenu(): void {
    sound.unlock();
    this.resetTutorialState();
    this.menuOrigin = 'launch_menu';
    this.hubMenuOpen = false;
    this.factionId = this.meta.selectedFactionId;
    this.classId = this.meta.selectedClassId;
    this.ensurePendingWeaponCache();
    this.phase = 'title';
    this.emitHud();
  }

  private syncArenaVisuals(animate: boolean): void {
    const curRoom = this.sectorMap ? this.sectorMap.rooms[this.sectorMap.currentRoomId] : null;
    const lairIdx: 1 | 2 | 3 = this.sectorMap?.lairIndex ?? 1;
    if (curRoom) {
      this.breakablePropsState = buildBreakablePropsForRoom({
        arena: this.arena,
        artPx: this.arenaRenderer.getPixelSize(),
        ctxData: {
          seed: this.sectorMap?.sectorNumber ?? this.rngSeed,
          lairIndex: lairIdx,
          roomId: curRoom.id,
          roomRole: curRoom.role,
          doors: curRoom.doors,
          props: curRoom.props,
          obstacles: curRoom.obstacles,
        },
        isBonusRoom: this.isBonusRoom,
        brokenPropIds: this.brokenPropIds,
      });
      this.lastBreakablePropsDevRev = getBreakablePropsDevRevision();
    } else {
      this.breakablePropsState = null;
    }
    this.arenaRenderer.syncRoom({
      viewW: this.arenaViewW,
      viewH: this.arenaViewH,
      arena: this.arena,
      runSeed: this.rngSeed,
      roomNum: this.room,
      isBossRoom: this.isBossRoom,
      isBonusRoom: this.isBonusRoom,
      bonusDepth: this.bonusDepth,
      factionId: this.factionId,
      lairIndex: lairIdx,
      animate,
      dressingContext: curRoom
        ? {
            seed: this.sectorMap?.sectorNumber ?? this.rngSeed,
            lairIndex: lairIdx,
            roomId: curRoom.id,
            roomRole: curRoom.role,
            doors: curRoom.doors,
            props: curRoom.props,
            obstacles: curRoom.obstacles,
            breakableSpots: this.breakablePropsState?.props.map((p) => ({
              x: p.x,
              y: p.y,
              radius: p.hitRadius,
            })),
          }
        : undefined,
    });
  }

  private handleBreakableBreakEvents(events: BreakableBreakEvent[]): void {
    if (events.length === 0) return;
    const isDevReroll = (this.breakablePropsState?.rerollCount ?? 0) > 0;
    let persistedChange = false;
    for (const ev of events) {
      if (!isDevReroll) {
        this.brokenPropIds.add(ev.propId);
        persistedChange = true;
      }
      sound.playHit(false);
      if (ev.drop === 'hp') {
        // Reuse exact Shard Cache HP pickup orb kind (single orb, same value: 9)
        this.shardDrops.push({
          x: ev.x,
          y: ev.y,
          vx: 0,
          vy: -85,
          value: 9,
          life: 16,
          bob: 0,
          kind: 'hp',
          ...this.makeChestOrbProps(0, 1),
        });
        this.floatingTexts.push({
          x: ev.x,
          y: ev.y - 16,
          vy: -36,
          text: '+HP',
          life: 0.72,
          maxLife: 0.72,
          color: '#4ade80',
          scale: 0.82,
        });
      } else if (ev.drop === 'super') {
        const superGain = Math.round(SUPER_CHARGE_NEEDED * ROOM_PROPS_CONFIG.superNudgePct);
        this.addSuperCharge(superGain);
        this.floatingTexts.push({
          x: ev.x,
          y: ev.y - 16,
          vy: -36,
          text: '+SUPER',
          life: 0.72,
          maxLife: 0.72,
          color: '#38bdf8',
          scale: 0.82,
        });
      }
    }
    if (persistedChange && this.phase === 'playing') {
      this.persistRunSnapshot('playing');
    }
  }

  private notifyBreakablesHit(
    x: number,
    y: number,
    radius: number,
    source: BreakableHitSource,
    sourceRef?: object
  ): void {
    if (!this.breakablePropsState || this.phase !== 'playing') return;
    const events = hitBreakablesCircle(this.breakablePropsState, x, y, radius, source, sourceRef);
    if (events.length > 0) this.handleBreakableBreakEvents(events);
  }

  private notifyBreakablesSegment(
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    radius: number,
    source: BreakableHitSource,
    sourceRef?: object
  ): void {
    if (!this.breakablePropsState || this.phase !== 'playing') return;
    const events = hitBreakablesSegment(this.breakablePropsState, x0, y0, x1, y1, radius, source, sourceRef);
    if (events.length > 0) this.handleBreakableBreakEvents(events);
  }

  public setInsets(topPx: number, bottomPx: number): void {
    this.topInset = topPx;
    this.bottomInset = bottomPx;
    this.updateArenaBounds();
    this.clampPlayer();
  }

  public resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    this.viewW = Math.max(320, rect.width || window.innerWidth);
    this.viewH = Math.max(480, rect.height || window.innerHeight);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.width = Math.round(this.viewW * this.dpr);
    this.canvas.height = Math.round(this.viewH * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.ctx.imageSmoothingEnabled = false;

    this.updateArenaBounds();
    this.clampPlayer();
  }

  private computeBaseArenaDims(): { baseW: number; baseH: number; baseX: number; sidePad: number } {
    const isLandscape = this.viewW > this.viewH;
    const sidePad = this.viewW > 640 ? 20 : 10;
    const baseW = isLandscape
      ? Math.max(480, Math.min(1280, this.viewW - sidePad * 2))
      : this.viewW > 540
        ? Math.min(540, this.viewW - 36)
        : this.viewW;
    const baseX = Math.round((this.viewW - baseW) / 2);
    const baseH = Math.max(240, this.viewH - this.topInset - this.bottomInset);
    return { baseW, baseH, baseX, sidePad };
  }

  private updateArenaBounds(): void {
    const { baseW, baseH, baseX, sidePad } = this.computeBaseArenaDims();
    const y = this.topInset;
    this.viewArena = { x: baseX, y, w: baseW, h: baseH };

    if (this.sectorMap) {
      const curRoom = this.sectorMap.rooms[this.sectorMap.currentRoomId];
      const roomScale = curRoom?.scale ?? 1.0;
      const roomW = Math.max(280, Math.round(baseW * SECTOR_ROOM_SCALE * roomScale));
      const roomH = Math.max(200, Math.round(baseH * SECTOR_ROOM_SCALE * roomScale));
      const worldViewW = Math.max(this.viewW, roomW + sidePad * 2);
      const worldViewH = Math.max(this.viewH, roomH + this.topInset + this.bottomInset);
      const roomY =
        roomScale < 1.0
          ? this.topInset + Math.round((baseH - roomH) / 2)
          : y;
      this.arenaViewW = worldViewW;
      this.arenaViewH = worldViewH;
      this.arena = {
        x: Math.round((worldViewW - roomW) / 2),
        y: roomY,
        w: roomW,
        h: roomH,
      };
      this.updateCamera(true);
    } else if (this.phase === 'hub') {
      // Decoupled fixed viewport ratio so Hub stays slightly larger than the Drop room (~0.76x)
      const HUB_VIEW_SCALE = 0.84;
      const roomW = Math.min(baseW, Math.max(360, Math.round(baseW * HUB_VIEW_SCALE)));
      const roomH = Math.min(baseH, Math.max(280, Math.round(baseH * HUB_VIEW_SCALE)));
      this.arenaViewW = this.viewW;
      this.arenaViewH = this.viewH;
      this.arena = {
        x: Math.round(baseX + (baseW - roomW) / 2),
        y: Math.round(this.topInset + (baseH - roomH) / 2),
        w: roomW,
        h: roomH,
      };
      this.camX = 0;
      this.camY = 0;
    } else {
      this.arenaViewW = this.viewW;
      this.arenaViewH = this.viewH;
      this.arena = { x: baseX, y, w: baseW, h: baseH };
      this.camX = 0;
      this.camY = 0;
    }
    this.syncArenaVisuals(false);
    if (this.phase === 'hub') {
      syncHubArena(this.hubState, this.arena);
    }
  }

  private updateCamera(snap = false): void {
    if (!this.sectorMap) {
      this.camX = 0;
      this.camY = 0;
      return;
    }
    const maxCamX = Math.max(0, this.arenaViewW - this.viewW);
    const maxCamY = Math.max(0, this.arenaViewH - this.viewH);
    const playMidY = this.topInset + (this.viewH - this.topInset - this.bottomInset) / 2;
    const targetX = Math.max(0, Math.min(maxCamX, this.player.x - this.viewW / 2));
    const targetY = Math.max(0, Math.min(maxCamY, this.player.y - playMidY));
    if (snap) {
      this.camX = targetX;
      this.camY = targetY;
    } else {
      this.camX += (targetX - this.camX) * 0.16;
      this.camY += (targetY - this.camY) * 0.16;
    }
    if (this.mouseInCanvas) {
      this.mouseWorldX = Math.round(this.mouseScreenX + this.camX);
      this.mouseWorldY = Math.round(this.mouseScreenY + this.camY);
    }
  }

  private centerPlayer(): void {
    this.player.x = this.arena.x + this.arena.w / 2;
    this.player.y = this.arena.y + this.arena.h * 0.72;
    this.player.trail = [];
    this.resetHeroVisuals();
  }

  private clampPlayer(): void {
    const pad = this.player.radius + 8;
    this.player.x = Math.max(this.arena.x + pad, Math.min(this.arena.x + this.arena.w - pad, this.player.x));
    this.player.y = Math.max(this.arena.y + pad, Math.min(this.arena.y + this.arena.h - pad, this.player.y));
    if (this.sectorMap) {
      const room = this.sectorMap.rooms[this.sectorMap.currentRoomId];
      if (room.obstacles.length > 0) {
        const res = this.resolveEntityObstacles(
          this.player.x,
          this.player.y,
          this.player.radius - 2,
          room.obstacles
        );
        this.player.x = Math.max(this.arena.x + pad, Math.min(this.arena.x + this.arena.w - pad, res.x));
        this.player.y = Math.max(this.arena.y + pad, Math.min(this.arena.y + this.arena.h - pad, res.y));
      }
    }
  }

  private resolveCircleVsObstacle(
    cx: number,
    cy: number,
    radius: number,
    obs: SectorObstacle
  ): { x: number; y: number; hit: boolean } {
    const pos = getObstacleWorldPos(this.arena, obs);
    if (obs.shape === 'circle') {
      const obsR = obs.radius ?? 20;
      const dx = cx - pos.x;
      const dy = cy - pos.y;
      const minDist = radius + obsR;
      const dist = Math.hypot(dx, dy);
      if (dist >= minDist) return { x: cx, y: cy, hit: false };
      if (dist < 0.001) return { x: pos.x + minDist, y: cy, hit: true };
      const nx = dx / dist;
      const ny = dy / dist;
      return { x: pos.x + nx * minDist, y: pos.y + ny * minDist, hit: true };
    }

    const hw = (obs.w ?? 44) * 0.5;
    const hh = (obs.h ?? 44) * 0.5;
    const left = pos.x - hw;
    const right = pos.x + hw;
    const top = pos.y - hh;
    const bottom = pos.y + hh;
    const closestX = Math.max(left, Math.min(cx, right));
    const closestY = Math.max(top, Math.min(cy, bottom));
    const dx = cx - closestX;
    const dy = cy - closestY;
    const distSq = dx * dx + dy * dy;

    if (distSq >= radius * radius) return { x: cx, y: cy, hit: false };

    if (distSq > 0.0001) {
      const dist = Math.sqrt(distSq);
      const push = radius - dist;
      return { x: cx + (dx / dist) * push, y: cy + (dy / dist) * push, hit: true };
    }

    // Center is inside rect: push out along nearest face
    const dLeft = Math.abs(cx - left);
    const dRight = Math.abs(right - cx);
    const dTop = Math.abs(cy - top);
    const dBottom = Math.abs(bottom - cy);
    const m = Math.min(dLeft, dRight, dTop, dBottom);
    if (m === dLeft) return { x: left - radius, y: cy, hit: true };
    if (m === dRight) return { x: right + radius, y: cy, hit: true };
    if (m === dTop) return { x: cx, y: top - radius, hit: true };
    return { x: cx, y: bottom + radius, hit: true };
  }

  private resolveEntityObstacles(
    x: number,
    y: number,
    radius: number,
    obstacles: readonly SectorObstacle[]
  ): { x: number; y: number } {
    let rx = x;
    let ry = y;
    for (let pass = 0; pass < 2; pass++) {
      for (const obs of obstacles) {
        const res = this.resolveCircleVsObstacle(rx, ry, radius, obs);
        rx = res.x;
        ry = res.y;
      }
    }
    return { x: rx, y: ry };
  }

  private pointHitsAnyObstacle(
    x: number,
    y: number,
    radius: number,
    obstacles: readonly SectorObstacle[]
  ): boolean {
    for (const obs of obstacles) {
      if (this.resolveCircleVsObstacle(x, y, radius, obs).hit) {
        return true;
      }
    }
    return false;
  }

  public startLoop(): void {
    if (this.rafId !== null) return;
    this.lastTime = performance.now();
    const tick = (now: number) => {
      const rawDt = (now - this.lastTime) / 1000;
      this.lastTime = now;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));
      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public stopLoop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private ensurePendingWeaponCache() {
    const synced = syncPendingWeaponCache(
      this.meta.pendingWeaponCache,
      this.meta.factionRep,
      this.meta.weaponProgress
    );
    this.meta.pendingWeaponCache = synced.cache;
    if (synced.changed) {
      saveMetaProgress(this.meta);
    }
    return this.meta.pendingWeaponCache;
  }

  public openWeaponCache(): void {
    sound.unlock();
    this.ensurePendingWeaponCache();
    this.activePointerId = null;
    this.phase = 'weapon_cache';
    this.emitHud();
  }

  public rerollWeaponCache(): boolean {
    sound.unlock();
    if (this.meta.bankedShards < WEAPON_REROLL_COST) return false;
    this.meta.bankedShards -= WEAPON_REROLL_COST;
    this.meta.selectedLoadout = resolveAffordableLoadout(
      this.meta.selectedLoadout,
      this.meta.bankedShards
    ).selection;

    const cache = this.ensurePendingWeaponCache();
    const fid = this.meta.selectedFactionId;
    const rank = getFactionRank(this.meta.factionRep[fid] ?? 0);
    const rerollSeed = createFreshSeed();
    const rng = new SeededRng(rerollSeed);
    const rerolled = rollWeaponChoices(
      3,
      { id: fid, rank },
      () => rng.next(),
      this.meta.weaponProgress
    );

    this.meta.pendingWeaponCache = {
      version: WEAPON_CACHE_VERSION,
      seed: rerollSeed,
      choices: {
        ...cache.choices,
        [fid]: rerolled,
      },
    };
    saveMetaProgress(this.meta);
    sound.playLootPick();
    this.emitHud();
    return true;
  }

  public toggleLoadoutItem(id: LoadoutId): void {
    const def = LOADOUT_DEFS.find((d) => d.id === id);
    if (!def) return;
    const current = resolveAffordableLoadout(
      this.meta.selectedLoadout,
      this.meta.bankedShards
    ).selection;
    if (current[id]) {
      current[id] = false;
    } else if (getLoadoutCost(current) + def.cost <= this.meta.bankedShards) {
      current[id] = true;
    } else {
      this.meta.selectedLoadout = current;
      saveMetaProgress(this.meta);
      this.emitHud();
      return;
    }
    this.meta.selectedLoadout = current;
    saveMetaProgress(this.meta);
    sound.playLootPick();
    this.emitHud();
  }

  public selectFaction(id: FactionId): void {
    sound.unlock();
    this.meta.selectedFactionId = id;
    this.factionId = id;
    this.ensurePendingWeaponCache();
    saveMetaProgress(this.meta);
    this.syncArenaVisuals(false);
    this.emitHud();
  }

  public selectClass(id: ClassId): void {
    if (id === 'compiler') id = 'conduit';
    sound.unlock();
    this.meta.selectedClassId = id;
    this.classId = id;
    saveMetaProgress(this.meta);
    this.emitHud();
  }

  public selectStartingPerk(classId: ClassId, perkId: string | null): void {
    if (!this.meta.selectedStartingPerkByClass) {
      this.meta.selectedStartingPerkByClass = {};
    }
    this.meta.selectedStartingPerkByClass[classId] = perkId;
    saveMetaProgress(this.meta);
    this.emitHud();
  }

  public setSelectedSkin(classId: ClassId, skin: 'default' | 'mastery'): void {
    if (!this.meta.selectedSkin) {
      this.meta.selectedSkin = {};
    }
    this.meta.selectedSkin[classId] = skin;
    saveMetaProgress(this.meta);
    this.emitHud();
  }

  private unlockClassMastery(classId: ClassId): boolean {
    if (this.isTutorialRun) return false;
    if (this.meta.masteredClasses.includes(classId)) return false;
    this.meta.masteredClasses = [...this.meta.masteredClasses, classId];
    this.newlyMasteredClassThisRun = classId;
    saveMetaProgress(this.meta);
    return true;
  }

  private incrementAchievement(classId: ClassId, achievementId: string, amount = 1): void {
    if (this.isTutorialRun) return;
    if (classId === 'compiler' || amount <= 0) return;
    if (!this.meta.classMasteryAchievements) {
      this.meta.classMasteryAchievements = {};
    }
    if (!this.meta.classMasteryAchievements[classId]) {
      this.meta.classMasteryAchievements[classId] = {};
    }
    const current = this.meta.classMasteryAchievements[classId]![achievementId] ?? 0;
    const defs = getAchievementsForClass(classId);
    const def = defs.find((d) => d.id === achievementId);
    if (!def) return;
    const next = Math.round(Math.min(def.target, current + amount) * 10) / 10;
    if (next === current) return;
    this.meta.classMasteryAchievements[classId]![achievementId] = next;

    if (!this.meta.masteredClasses.includes(classId)) {
      if (isClassMastered(classId, this.meta.classMasteryAchievements[classId])) {
        this.unlockClassMastery(classId);
        if (!this.meta.masteredSkins) this.meta.masteredSkins = {};
        this.meta.masteredSkins[classId] = true;
      }
    }
    saveMetaProgress(this.meta);
    this.emitHud();
  }

  private isMasterySkinActive(classId: ClassId = this.classId): boolean {
    const isUnlocked =
      Boolean(this.meta.masteredSkins?.[classId]) ||
      this.meta.masteredClasses.includes(classId);
    return this.meta.selectedSkin?.[classId] === 'mastery' && isUnlocked;
  }

  private getActivePaletteSkinId(classId: ClassId = this.classId): string | null {
    const skinId = this.meta.characterSkinId ?? null;
    if (skinId && getSkinMap(classId, skinId)) {
      return skinId;
    }
    if (this.isMasterySkinActive(classId)) {
      return getMasterySkinId(classId);
    }
    return null;
  }

  public devSetCharacterSkin(skinId: string | null): void {
    if (!import.meta.env.DEV) return;
    const inRunPhase =
      this.phase === 'playing' ||
      this.phase === 'paused' ||
      this.phase === 'loot' ||
      this.phase === 'sector_choice' ||
      this.phase === 'extraction';
    const targetClass = inRunPhase ? this.classId : this.meta.selectedClassId;
    this.meta.characterSkinId = getSkinMap(targetClass, skinId) ? skinId : null;
    saveMetaProgress(this.meta);
    this.emitHud();
  }

  public devCycleCharacterSkin(): void {
    if (!import.meta.env.DEV) return;
    const inRunPhase =
      this.phase === 'playing' ||
      this.phase === 'paused' ||
      this.phase === 'loot' ||
      this.phase === 'sector_choice' ||
      this.phase === 'extraction';
    const targetClass = inRunPhase ? this.classId : this.meta.selectedClassId;
    this.meta.characterSkinId = getNextSkinId(targetClass, this.meta.characterSkinId ?? null);
    saveMetaProgress(this.meta);
    this.emitHud();
  }

  public setDifficultyTier(tier: DifficultyTier): void {
    sound.unlock();
    const maxUnlocked = normalizeDifficultyTier(this.meta.highestDifficultyUnlocked);
    const clamped = Math.min(maxUnlocked, normalizeDifficultyTier(tier)) as DifficultyTier;
    this.meta.selectedDifficultyTier = clamped;
    saveMetaProgress(this.meta);
    this.emitHud();
  }

  public toggleLairModifier(id: LairModifierId): void {
    sound.unlock();
    const current = new Set(normalizeLairModifiers(this.meta.selectedLairModifiers));
    if (current.has(id)) {
      current.delete(id);
    } else {
      current.add(id);
    }
    this.meta.selectedLairModifiers = normalizeLairModifiers(Array.from(current));
    saveMetaProgress(this.meta);
    this.emitHud();
  }

  private hasLairModifier(id: LairModifierId): boolean {
    return this.activeLairModifiers.has(id);
  }

  private getBuildBossLairOptions(): { allowRoom1Anomalies: boolean; earlyPurge: boolean } {
    return {
      allowRoom1Anomalies: this.difficultyTier >= 2,
      earlyPurge: this.hasLairModifier('early_purge'),
    };
  }

  private getCoolantSlowMultiplier(x: number, y: number): number {
    if (!this.isEntityOnCoolantPuddle(x, y)) return 1.0;
    if (this.difficultyTier === 3) return 0.34;
    if (this.difficultyTier === 2) return 0.42;
    return 0.55;
  }

  private getDifficultyXpMultiplier(): number {
    if (this.difficultyTier === 3) return 1.5;
    if (this.difficultyTier === 2) return 1.25;
    return 1.0;
  }

  private getDifficultyRewardMultiplier(): number {
    return this.getDifficultyXpMultiplier() + this.activeLairModifiers.size * 0.1;
  }

  private unlockDifficultyProgression(source: 'boss3_clear' | 'endless_extract'): void {
    if (this.isTutorialRun) return;
    const prev = normalizeDifficultyTier(this.meta.highestDifficultyUnlocked);
    let next: DifficultyTier = prev;
    if (prev < 2 && (source === 'boss3_clear' || source === 'endless_extract')) {
      next = 2;
    }
    if (next < 3 && this.difficultyTier >= 2 && source === 'boss3_clear') {
      next = 3;
    }
    if (next > prev) {
      this.meta.highestDifficultyUnlocked = next;
      saveMetaProgress(this.meta);
      const tierMeta = DIFFICULTY_TIER_META[next];
      this.showBanner(
        `TIER ${next} UNLOCKED · ${tierMeta.name.toUpperCase()}`,
        `${tierMeta.bonusLabel} Shards / Rep / XP available in Loadout`,
        2.6
      );
    }
  }

  private scaleSectorWaveKinds(
    baseKinds: readonly EnemyKind[],
    tier2Extra: number,
    tier3Extra: number,
    includeExtraBruteAtTier3: boolean
  ): EnemyKind[] {
    const out: EnemyKind[] = [...baseKinds];
    if (this.difficultyTier === 1) return out;

    const extraCount = this.difficultyTier === 3 ? tier3Extra : tier2Extra;
    for (let i = 0; i < extraCount; i++) {
      if (i === 0 && includeExtraBruteAtTier3 && this.difficultyTier === 3) {
        out.push('brute');
      } else if (i % 2 === 0) {
        out.push(this.difficultyTier === 3 && this.rng.next() < 0.25 ? 'brute' : 'wisp');
      } else {
        out.push('mite');
      }
    }
    return out;
  }

  private getGlitchExecutionWeight(): number {
    const lairIndex = this.sectorMap?.lairIndex ?? getActForRoom(this.room);
    if (
      lairIndex >= 3 ||
      this.isBonusRoom ||
      Boolean(this.sectorMap?.purgeActive) ||
      this.isBossPurgeOverclocked() ||
      this.difficultyTier >= 3
    ) {
      return 2.0;
    }
    if (lairIndex === 2 || this.difficultyTier === 2) {
      return 1.5;
    }
    return 1.0;
  }

  private checkRoomUntouchedAchievements(): void {
    if (this.roomUntouchedCheckedThisRoom) return;
    this.roomUntouchedCheckedThisRoom = true;
    if (!this.tookDamageInCurrentRoom) {
      if (this.classId === 'glitch' && this.glitchDeployedDecoyInCurrentRoom) {
        this.incrementAchievement('glitch', 'glitch_stealth_rooms', 1);
      }
    }
  }

  public openFactions(): void {
    sound.unlock();
    this.activePointerId = null;
    this.phase = 'factions';
    this.emitHud();
  }

  public openSettings(): void {
    sound.unlock();
    this.activePointerId = null;
    this.phase = 'settings';
    this.emitHud();
  }

  public resetAllProgress(): void {
    sound.unlock();
    this.meta = resetMetaProgress();
    this.hubState.usedHubObjects = this.meta.onboardingUsedHubObjects ?? [];
    this.hubState.visitedFactions = [];
    this.clearRunSnapshot();
    this.factionId = this.meta.selectedFactionId;
    this.classId = this.meta.selectedClassId;
    this.startingPerkBaseId = null;
    this.activeMidRunPerkIds = [];
    this.sectorLootSource = null;
    this.sectorLootUpgradeBias = 0.28;
    this.ensurePendingWeaponCache();
    this.stats = createBaseStats();
    this.perks = [];
    this.weapon = null;
    this.runStartingPerkXp = 0;
    this.runWeaponXp = 0;
    this.runSeasonalCoreXp = 0;
    this.resetStabilizerRunState();
    this.overclockBuff = null;
    this.corruptedAnomaly = null;
    this.pendingCorruptedAnomaly = null;
    this.clearAnomalyHazards();
    this.savedLootOffers = [];
    this.lootIsBoss = false;
    this.lootRerollsLeft = 0;
    this.isWindfallBonus = false;
    this.pendingWindfall = false;
    this.bossDefeatedThisRun = false;
    this.roomsClearedThisRun = 0;
    this.lastFactionResult = null;
    this.room = 1;
    this.wave = 1;
    this.spawnQueue = [];
    this.spawnTimer = 0;
    this.nextEnemyId = 1;
    this.shards = 0;
    this.extractedShards = 0;
    this.lostShards = 0;
    this.lostPerks = [];
    this.insuredPerk = null;
    this.insuranceActive = false;
    this.supplyApplied = false;
    this.bailoutAvailable = false;
    this.reviveAvailable = false;
    this.securedCountThisRun = 0;
    this.newlyUnlockedPerks = [];
    this.postExfilProgress = [];
    this.newlyMasteredClassThisRun = null;
    this.kills = 0;
    this.score = 0;
    this.runTimeSec = 0;
    this.superCharge = 0;
    this.superReadyFlash = 0;
    this.superBossCapRemaining = 0;
    this.totemAvailableCharges = this.stats.totemCharges;
    this.totemCooldownLeft = 0;
    this.seekingTotemDelay = 0;
    this.dashTimer = 0;
    this.dashCooldownLeft = 0;
    this.dashVx = 0;
    this.dashVy = 0;
    this.dashAfterimageAccum = 0;
    this.dashAfterimages = [];
    this.vanguardWaveCd = 0;
    this.wardensPulseCd = 0;
    this.earthShieldCharges = 0;
    this.earthShieldRegenLeft = 0;
    this.lightningOrbCooldowns.clear();
    this.isBossRoom = false;
    this.lastClearedWasBoss = false;
    this.isBonusRoom = false;
    this.bonusDepth = 0;
    this.pendingBonusChest = 0;
    this.lastChestReward = 0;
    this.sectorModifier = 'standard';
    this.sectorVolatileOption = 'storm_surge';
    this.shardCarry = 0;
    this.isExtracting = false;
    this.tetherProgress = 0;
    this.tetherSpawnTimer = 0;
    this.tetherSpawnCount = 0;
    this.tetherActiveEdges = [0, 3];
    this.tetherBreachTimer = TETHER_BREACH_ROTATE_INTERVAL;
    this.tetherEdgeGlowTimer = 0;
    this.tetherMilestonesTriggered = [false, false, false];
    this.activeContract = null;
    this.sectorMap = null;
    this.bossPromptActive = false;
    this.bossPromptFromRoomId = null;
    this.bossPromptExitDir = null;
    this.sectorRoomEnemies.clear();
    this.sectorRoomShards.clear();
    this.updateArenaBounds();
    this.bannerText = null;
    this.bannerSub = null;
    this.bannerTimer = 0;
    this.rewardCardQueue = [];
    this.activeRewardCard = null;
    this.rewardCardElapsed = 0;
    this.rewardCardLastFadeEmit = -1;
    this.rngSeed = createFreshSeed();
    this.rng = new SeededRng(this.rngSeed);
    this.player.hp = this.stats.maxHp;
    this.clearEntities();
    this.centerPlayer();
    this.syncArenaVisuals(false);
    this.onLootReady([], 1, false, false);
    this.emitHud();
  }

  public getActiveFactionRank(): number {
    return getFactionRank(this.meta.factionRep[this.factionId] ?? 0);
  }

  public consumeLootReroll(): boolean {
    sound.unlock();
    if (this.phase !== 'loot' || this.lootRerollsLeft <= 0) return false;
    this.lootRerollsLeft -= 1;
    sound.playLootPick();
    const cards =
      this.sectorLootSource !== null
        ? this.rollSectorDraftCards(this.sectorLootCount, this.sectorLootUpgradeBias)
        : this.rollDeterministicLoot(this.lootIsBoss);
    this.savedLootOffers = cards.map(serializeLootCard);
    this.persistRunSnapshot('loot', this.lootIsBoss);
    this.emitHud();
    this.onLootReady(cards, this.room, this.lootIsBoss, this.isWindfallBonus);
    return true;
  }

  private getSectorLootUpgradeBias(): number {
    if (this.isBonusRoom) return 0.52;
    const lair = this.sectorMap?.lairIndex ?? 1;
    if (lair <= 1) return 0.28;
    if (lair === 2) return 0.44;
    return 0.52;
  }

  private rollSectorDraftCards(
    count: number,
    upgradeBiasChance = this.getSectorLootUpgradeBias()
  ): LootCard[] {
    const idTag = `${this.rngSeed.toString(36)}-${this.rng.getState().toString(36)}`;
    if (this.activeMidRunPerkIds.length === 0) {
      this.activeMidRunPerkIds = buildFocusedMidRunPerkPool(
        this.classId,
        this.startingPerkBaseId,
        { id: this.factionId, rank: this.getActiveFactionRank() },
        () => this.rng.next()
      );
    }
    return rollMidRunPerkDraft({
      count,
      activePoolIds: this.activeMidRunPerkIds,
      ownedPerks: this.perks,
      startingPerkBaseId: this.startingPerkBaseId,
      unlockedPerkKeys: this.meta.unlockedPerkKeys,
      faction: { id: this.factionId, rank: this.getActiveFactionRank() },
      rng: () => this.rng.next(),
      idTag,
      classId: this.classId,
      upgradeBiasChance,
    });
  }

  private openSectorLootDraft(
    source: 'crate' | 'terminal' | 'trap_crate',
    count: number,
    upgradeBiasChance = this.getSectorLootUpgradeBias()
  ): void {
    const cards = this.rollSectorDraftCards(count, upgradeBiasChance);
    if (cards.length === 0) {
      this.awardShards(24);
      this.healPlayer(14);
      this.enqueueRewardCard({
        icon: 'gem',
        name: 'All Mods Maxed',
        color: '#34d399',
        detail: '+24 Shards · +14 HP',
      });
      this.emitHud();
      return;
    }
    this.sectorLootSource = source;
    this.sectorLootCount = count;
    this.sectorLootUpgradeBias = upgradeBiasChance;
    this.isBossRoom = false;
    this.lootIsBoss = false;
    this.isWindfallBonus = false;
    this.lootRerollsLeft = this.stats.lootRerolls;
    this.isMouseDown = false;
    this.activePointerId = null;
    this.joystickX = 0;
    this.joystickY = 0;
    this.keys.clear();
    this.savedLootOffers = cards.map(serializeLootCard);
    this.phase = 'loot';
    this.persistRunSnapshot('loot', false);
    this.emitHud();
    this.onLootReady(cards, this.room, false, false);
  }

  private rollDeterministicLoot(isBossReward: boolean): LootCard[] {
    const idTag = `${this.rngSeed.toString(36)}-${this.rng.getState().toString(36)}`;
    return rollLootChoices(
      this.room,
      3,
      isBossReward,
      [...this.meta.unlockedPerkKeys],
      {
        id: this.factionId,
        rank: this.getActiveFactionRank(),
      },
      () => this.rng.next(),
      idTag,
      this.meta.perkProgress,
      this.sectorModifier,
      this.classId
    );
  }

  private openLootChoices(isBossReward: boolean, isWindfallBonus: boolean): void {
    this.sectorLootSource = null;
    this.isBossRoom = false;
    this.lootIsBoss = isBossReward;
    this.isWindfallBonus = isWindfallBonus;
    this.lootRerollsLeft = this.stats.lootRerolls;
    const cards = this.rollDeterministicLoot(isBossReward);
    this.savedLootOffers = cards.map(serializeLootCard);
    this.phase = 'loot';
    this.persistRunSnapshot('loot', isBossReward);
    this.emitHud();
    this.onLootReady(cards, this.room, isBossReward, isWindfallBonus);
  }

  public acceptCorruptedAnomaly(): void {
    const pending = this.pendingCorruptedAnomaly;
    if (!pending) return;
    sound.playTotemDeploy();
    const anomaly = pending.anomaly;
    this.corruptedAnomaly = { ...anomaly };
    this.pendingCorruptedAnomaly = null;

    if (anomaly.id === 'coolant-bleed') {
      this.stats.maxHp = Math.round(this.stats.maxHp * 0.85);
      this.player.hp = Math.min(this.player.hp, this.stats.maxHp);
      this.stats.totemCharges = Math.min(4, this.stats.totemCharges + 1);
      this.totemAvailableCharges = Math.min(
        this.stats.totemCharges,
        this.totemAvailableCharges + 1
      );
    }

    this.isMouseDown = false;
    this.activePointerId = null;
    this.keys.clear();
    this.gamepadWasInMenu = true;
    this.spawnBurst(this.player.x, this.player.y, anomaly.color, 24, 180);
    this.enqueueRewardCard({
      icon: 'sparkles',
      name: anomaly.name,
      color: anomaly.color,
      detail: anomaly.upside,
    });
    this.persistRunSnapshot('playing');
    this.emitHud();
  }

  public salvageCorruptedAnomaly(): void {
    const pending = this.pendingCorruptedAnomaly;
    if (!pending) return;
    sound.playLootPick();
    this.awardShards(pending.shardsReward);
    this.spawnBurst(this.player.x, this.player.y, '#34d399', 20, 160);
    this.enqueueRewardCard({
      icon: 'gem',
      name: 'Anomaly Salvaged',
      color: '#34d399',
      detail: `+${pending.shardsReward} Shards secured`,
    });
    this.pendingCorruptedAnomaly = null;
    this.isMouseDown = false;
    this.activePointerId = null;
    this.keys.clear();
    this.gamepadWasInMenu = true;
    this.persistRunSnapshot('playing');
    this.emitHud();
  }

  public salvageLootDraft(): void {
    if (this.phase !== 'loot') return;
    if (this.sectorLootSource !== 'crate' && this.sectorLootSource !== 'terminal') return;
    const draftSource = this.sectorLootSource;
    const salvageShards = 15;
    this.shards += salvageShards;
    this.trackContractProgress('collect_shards', salvageShards);

    this.sectorLootSource = null;
    this.isWindfallBonus = false;
    this.lootRerollsLeft = 0;
    this.savedLootOffers = [];
    this.lootIsBoss = false;
    this.isMouseDown = false;
    this.activePointerId = null;
    this.keys.clear();
    this.gamepadWasInMenu = true;
    this.player.invulnTimer = Math.max(this.player.invulnTimer, 0.5);
    this.powerSurgeZones = [];
    for (const a of this.arcAnomalies) {
      if (a.phase === 'telegraph' || a.phase === 'surge') {
        a.phase = 'cooldown';
        a.duration = 2.25;
        a.timer = 2.25;
        a.trail = [];
        a.dampened = false;
      } else if (a.phase === 'idle' && a.timer < 1.1) {
        a.timer = 1.1;
      }
    }

    this.phase = 'playing';
    this.lastTime = performance.now();
    sound.playLootPick();
    this.spawnBurst(this.player.x, this.player.y, '#34d399', 18, 175);
    this.shockwaves.push({
      x: this.player.x,
      y: this.player.y,
      radius: 10,
      maxRadius: 96,
      life: 0.36,
      maxLife: 0.36,
      color: '#34d399',
      lineWidth: 2.2,
    });
    this.enqueueRewardCard({
      icon: 'gem',
      name: draftSource === 'terminal' ? 'Terminal Salvaged' : 'Crate Salvaged',
      color: '#34d399',
      detail: `+${salvageShards} Shards secured`,
    });
    if (this.isTutorialRun) {
      this.unlockTutorialRoom(1);
      this.emitHud();
      return;
    }
    this.persistRunSnapshot('playing');
    this.emitHud();
  }

  private awardShards(baseAmount: number): number {
    const factionMult = this.factionId === 'brokers' ? 0.15 : 0;
    const mult = 1 + factionMult + this.stats.shardBonus;
    const baseGained = Math.max(1, Math.round(baseAmount * SHARD_RATE * mult));
    const curRoom = this.sectorMap ? this.sectorMap.rooms[this.sectorMap.currentRoomId] : null;
    const anomalyShardMult = curRoom?.hasAnomaly ? 1.25 : 1.0;
    const sectorShardMult =
      (this.isBonusRoom || this.isBossRoom
        ? 1
        : this.sectorModifier === 'storm_surge'
          ? 1.45
          : this.sectorModifier === 'mender'
            ? 0.75
            : 1) * anomalyShardMult;
    let gained = baseGained;
    if (sectorShardMult !== 1) {
      const exact = baseGained * sectorShardMult + this.shardCarry;
      gained = Math.max(0, Math.round(exact));
      this.shardCarry = exact - gained;
    }
    this.shards += gained;
    if (gained > 0) {
      this.trackContractProgress('collect_shards', gained);
    }
    return gained;
  }

  private awardRunRep(extracted: boolean, repMult = 1, extraRep = 0): void {
    const factionId = this.factionId;
    const prevRep = this.meta.factionRep[factionId] ?? 0;
    const prevRank = getFactionRank(prevRep);
    const baseRep = calculateRunRep({
      extracted,
      roomsCleared: this.roomsClearedThisRun,
      bonusDepth: this.bonusDepth,
      bossDefeated: this.bossDefeatedThisRun,
    });
    const repEarned = Math.round(baseRep * repMult) + extraRep;
    const nextRep = prevRep + repEarned;
    const newRank = getFactionRank(nextRep);
    this.meta.factionRep[factionId] = nextRep;
    const def = getFactionDef(factionId);
    const unlockedItems =
      newRank > prevRank
        ? def.unlocks.filter((u) => u.rank > prevRank && u.rank <= newRank)
        : [];
    this.lastFactionResult = {
      factionId,
      repEarned,
      prevRank,
      newRank,
      rankedUp: newRank > prevRank,
      unlockedItems,
    };
  }

  private resetTutorialState(): void {
    this.isTutorialRun = false;
    this.tutorialStep = null;
    this.tutorialNeedsConfirm = false;
    this.tutorialFrozen = false;
    this.tutorialMoveConfirmed = false;
    this.tutorialAutoPromptShown = false;
    this.tutorialRoom1SpawnTimer = 0;
    this.tutorialMoveDist = 0;
    this.tutorialAutoAttackSeen = false;
    this.tutorialSuperUsed = false;
    this.tutorialRoom2Entered = false;
    this.tutorialRoom3Entered = false;
    this.tutorialRoom4Entered = false;
    this.tutorialPurgeLineShown = false;
    this.tutorialToHubFadePhase = 'none';
    this.tutorialToHubFadeTimer = 0;
    this.tutorialToHubFadeAlpha = 0;
  }

  private spawnTutorialMites(
    count: number,
    centerX?: number,
    centerY?: number,
    spawnDelaySec = SECTOR_SPAWN_TELEGRAPH_SEC
  ): number[] {
    const ids: number[] = [];
    for (let i = 0; i < count; i++) {
      let spawnPos: { x: number; y: number };
      if (centerX !== undefined) {
        const sx =
          centerX + Math.cos((i / Math.max(1, count)) * Math.PI * 2) * 72;
        const sy =
          centerY !== undefined
            ? centerY + Math.sin((i / Math.max(1, count)) * Math.PI * 2) * 58
            : this.arena.y + this.arena.h * 0.34;
        spawnPos = { x: sx, y: sy };
      } else {
        spawnPos = this.findSafeSectorSpawnPos(14, 220, 64);
      }
      const e = this.spawnSectorEnemy('mite', 0.5, spawnPos);
      if (e) {
        e.maxHp = 22;
        e.hp = 22;
        e.damage = 4;
        e.speed = Math.min(e.speed, 88);
        e.spawnDelay = spawnDelaySec;
        e.spawnDelayMax = spawnDelaySec;
        ids.push(e.id);
      }
    }
    return ids;
  }

  private spawnTutorialTerminalWave(count = 3): number[] {
    const pad = 34;
    const edgeBand = 38;
    const minX = this.arena.x + pad;
    const maxX = Math.max(minX, this.arena.x + this.arena.w - pad);
    const minY = this.arena.y + pad;
    const maxY = Math.max(minY, this.arena.y + this.arena.h - pad);
    const warnSec = 0.85;
    const chosen: Array<{ x: number; y: number }> = [];
    const ids: number[] = [];

    const pickEdgePoint = () => {
      const side = this.rng.int(4);
      if (side === 0) {
        // Top edge
        return {
          x: minX + this.rng.next() * (maxX - minX),
          y: minY + this.rng.next() * Math.min(edgeBand, Math.max(4, (maxY - minY) * 0.25)),
        };
      }
      if (side === 1) {
        // Bottom edge
        return {
          x: minX + this.rng.next() * (maxX - minX),
          y: maxY - this.rng.next() * Math.min(edgeBand, Math.max(4, (maxY - minY) * 0.25)),
        };
      }
      if (side === 2) {
        // Left edge
        return {
          x: minX + this.rng.next() * Math.min(edgeBand, Math.max(4, (maxX - minX) * 0.25)),
          y: minY + this.rng.next() * (maxY - minY),
        };
      }
      // Right edge
      return {
        x: maxX - this.rng.next() * Math.min(edgeBand, Math.max(4, (maxX - minX) * 0.25)),
        y: minY + this.rng.next() * (maxY - minY),
      };
    };

    for (let i = 0; i < count; i++) {
      let bestPt: { x: number; y: number } | null = null;
      let bestScore = -1;

      for (let attempt = 0; attempt < 48; attempt++) {
        const pt = pickEdgePoint();
        const pDist = Math.hypot(pt.x - this.player.x, pt.y - this.player.y);
        let peerMin = Infinity;
        for (const c of chosen) {
          peerMin = Math.min(peerMin, Math.hypot(pt.x - c.x, pt.y - c.y));
        }
        if (pDist >= 220 && peerMin >= 64) {
          bestPt = pt;
          break;
        }
        const score = Math.min(pDist, peerMin === Infinity ? pDist : peerMin * 1.4);
        if (score > bestScore) {
          bestScore = score;
          bestPt = pt;
        }
      }

      const pos = bestPt ?? this.findSafeSectorSpawnPos(14, 220, 64);
      chosen.push(pos);
      const e = this.spawnSectorEnemy('mite', 0.5, pos);
      if (e) {
        e.maxHp = 22;
        e.hp = 22;
        e.damage = 4;
        e.speed = Math.min(e.speed, 88);
        e.spawnDelay = warnSec;
        e.spawnDelayMax = warnSec;
        this.spawnBurst(e.x, e.y, '#fb7185', 8, 90);
        ids.push(e.id);
      }
    }
    return ids;
  }

  private unlockTutorialRoom(roomId: number): void {
    if (!this.sectorMap) return;
    const room = this.sectorMap.rooms[roomId];
    if (!room) return;
    if (!room.locked && room.cleared) return;
    room.locked = false;
    room.cleared = true;
    sound.playWaveClear();
    this.floatingTexts.push({
      x: this.player.x,
      y: this.player.y - 34,
      vy: -30,
      text: 'NORTH DOOR UNLOCKED',
      life: 1.25,
      maxLife: 1.25,
      color: '#38bdf8',
      scale: 0.95,
    });
    if (this.isTutorialRun && (roomId === 0 || roomId === 1 || roomId === 2)) {
      this.setTutorialPrompt('door_open', false, false);
    }
  }

  private setTutorialPrompt(step: TutorialPromptStep | null, needsConfirm = false, freeze = false): void {
    if (!this.isTutorialRun) return;
    this.tutorialStep = step;
    this.tutorialNeedsConfirm = needsConfirm;
    this.tutorialFrozen = freeze;
    if (freeze) {
      this.keys.clear();
      this.isMouseDown = false;
      this.activePointerId = null;
      this.joystickX = 0;
      this.joystickY = 0;
      this.gamepadMoveX = 0;
      this.gamepadMoveY = 0;
      this.gamepadWasInMenu = true;
    }
    this.emitHud();
  }

  public confirmTutorialDialogue(): void {
    if (!this.isTutorialRun || !this.tutorialNeedsConfirm) return;
    const current = this.tutorialStep;
    sound.playLootPick();
    this.gamepadWasInMenu = true;
    this.gamepadMenuWaitRelease = true;
    if (current === 'r1_intro') {
      this.setTutorialPrompt('r1_move', true, true);
      return;
    }
    if (current === 'r1_move') {
      this.tutorialMoveConfirmed = true;
      this.tutorialRoom1SpawnTimer = 0.8;
      this.setTutorialPrompt(null, false, false);
      return;
    }
    if (current === 'r1_auto') {
      if (this.enemies.length < 2) {
        this.spawnTutorialMites(2 - this.enemies.length);
      }
      this.setTutorialPrompt('r1_dash', false, false);
      return;
    }
    if (current === 'r4_entry') {
      this.tutorialFrozen = false;
      this.tutorialNeedsConfirm = false;
      this.beginTutorialExtraction();
      return;
    }
    this.setTutorialPrompt(null, false, false);
  }

  private getActiveTetherRingRadius(): number {
    return this.isTutorialRun ? TUTORIAL_EXTRACTION_RADIUS : TETHER_RING_RADIUS;
  }

  private getActiveTetherDuration(): number {
    return this.isTutorialRun ? TUTORIAL_EXTRACTION_DURATION : TETHER_SURGE_DURATION;
  }

  /**
   * Starter-run-only light Purge static creeping strictly along the screen edges.
   * Keeps the room at normal brightness with zero darkening veil or heavy play-area static.
   */
  private renderTutorialPurgeEdgeCreep(ctx: CanvasRenderingContext2D): void {
    if (!this.isTutorialRun || !this.isExtracting || !this.sectorMap || this.sectorMap.currentRoomId !== 3) {
      return;
    }
    const p = Math.max(0, Math.min(1, this.tetherProgress));
    const rawCreep = Math.max(0, Math.min(1, (p - 0.12) / 0.88));
    if (rawCreep <= 0) return;

    const creep = Math.ceil(rawCreep * 8) / 8;
    const vw = Math.ceil(this.viewW);
    const vh = Math.ceil(this.viewH);
    const depthX = Math.max(8, Math.round(Math.min(40, vw * 0.045) * creep));
    const depthY = Math.max(8, Math.round(Math.min(32, vh * 0.045) * creep));
    const step = 4;
    const reduced = this.arenaRenderer.getReducedMotion();
    const tick = reduced ? 0 : Math.floor(this.worldTime * 6);
    const colors = ['#9FD8E8', '#ECE6D4', '#FDA4AF'] as const;

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    const cols = Math.ceil(vw / step);
    const rows = Math.ceil(vh / step);
    const drawCell = (gx: number, gy: number, edgeDistNorm: number) => {
      // Strictly fade to zero inward before leaving the thin edge band
      const strength = Math.max(0, 1 - edgeDistNorm);
      if (strength <= 0) return;
      let h = (gx * 374761393 + gy * 668265263 + tick * 1274126177) | 0;
      h = ((h ^ (h >>> 13)) * 1274126177) >>> 0;
      const roll = (h & 255) / 255;
      if (roll > strength * 0.52) return;
      const colorIdx = (h >>> 8) % 9 === 0 ? 2 : (h >>> 9) & 1;
      ctx.globalAlpha = 0.08 + strength * 0.18;
      ctx.fillStyle = colors[colorIdx];
      ctx.fillRect(gx * step, gy * step, step, step);
    };

    const topRows = Math.ceil(depthY / step);
    const leftCols = Math.ceil(depthX / step);
    const botStartRow = Math.max(topRows, Math.floor((vh - depthY) / step));
    const rightStartCol = Math.max(leftCols, Math.floor((vw - depthX) / step));

    // Top edge band
    for (let gy = 0; gy < topRows; gy++) {
      const ny = (gy * step) / depthY;
      for (let gx = 0; gx < cols; gx++) {
        const px = gx * step;
        const nx = px < depthX ? px / depthX : px >= vw - depthX ? (vw - px) / depthX : 1;
        drawCell(gx, gy, Math.min(ny, nx));
      }
    }
    // Bottom edge band
    for (let gy = botStartRow; gy < rows; gy++) {
      const ny = Math.max(0, (vh - (gy * step + step)) / depthY);
      for (let gx = 0; gx < cols; gx++) {
        const px = gx * step;
        const nx = px < depthX ? px / depthX : px >= vw - depthX ? (vw - px) / depthX : 1;
        drawCell(gx, gy, Math.min(ny, nx));
      }
    }
    // Left & right middle bands (between top and bottom bands)
    for (let gy = topRows; gy < botStartRow; gy++) {
      for (let gx = 0; gx < leftCols; gx++) {
        drawCell(gx, gy, (gx * step) / depthX);
      }
      for (let gx = rightStartCol; gx < cols; gx++) {
        drawCell(gx, gy, Math.max(0, (vw - (gx * step + step)) / depthX));
      }
    }

    // Light pulsing 2px rim glint right on the outer screen frame
    const edgeAlpha = 0.14 + creep * 0.14;
    ctx.globalAlpha = edgeAlpha;
    ctx.fillStyle = tick % 2 === 0 ? '#9FD8E8' : '#FDA4AF';
    ctx.fillRect(0, 0, vw, 2);
    ctx.fillRect(0, vh - 2, vw, 2);
    ctx.fillRect(0, 0, 2, vh);
    ctx.fillRect(vw - 2, 0, 2, vh);

    ctx.restore();
  }

  private beginTutorialExtraction(): void {
    if (!this.sectorMap) return;
    this.sectorMap.transitionTimer = 0;
    this.clearEntities();
    this.spawnQueue = [];
    this.isBossRoom = false;
    this.boss = null;
    this.isExtracting = true;
    unlockAllSectorDoors(this.sectorMap);
    this.tetherProgress = 0;
    this.tetherSpawnTimer = 999;
    this.tetherSpawnCount = 0;
    this.tetherActiveEdges = [];
    this.tetherBreachTimer = 999;
    this.tetherEdgeGlowTimer = 0;
    this.tetherMilestonesTriggered = [false, false, false];
    this.player.invulnTimer = 0.85;
    this.clampPlayer();
    this.phase = 'playing';
    this.lastTime = performance.now();
    this.tutorialStep = null;
    this.tutorialNeedsConfirm = false;
    this.tutorialFrozen = false;
    this.tutorialPurgeLineShown = false;

    const cx = this.arena.x + this.arena.w * 0.5;
    const cy = this.arena.y + this.arena.h * 0.5;
    this.shockwaves.push({
      x: cx,
      y: cy,
      radius: 12,
      maxRadius: this.getActiveTetherRingRadius() * 1.25,
      life: 0.45,
      maxLife: 0.45,
      color: '#34d399',
      lineWidth: 3,
    });
    this.spawnBurst(cx, cy, '#34d399', 22, 190);
    this.emitHud();
  }

  /** Starts the 4-room onboarding tutorial dive using Conduit + default weapon. No loadout screen. */
  public startTutorialRun(): void {
    sound.unlock();
    this.clearRunSnapshot();
    this.resetTutorialState();
    this.isTutorialRun = true;
    this.tutorialStep = 'r1_intro';
    this.tutorialNeedsConfirm = true;
    this.tutorialFrozen = true;
    this.menuOrigin = 'hub';
    this.hubMenuOpen = false;

    this.gameMode = 'boss_lair';
    this.difficultyTier = 1;
    this.activeLairModifiers = new Set();
    this.rngSeed = createFreshSeed();
    this.rng = new SeededRng(this.rngSeed);
    this.savedLootOffers = [];
    this.lootIsBoss = false;
    this.autoSaveAccum = 0;
    this.brokenPropIds.clear();
    this.breakablePropsState = null;

    this.factionId = 'vanguard';
    this.classId = 'conduit';
    this.stats = createBaseStats();
    this.startingPerkBaseId = null;
    this.activeMidRunPerkIds = buildFocusedMidRunPerkPool(
      'conduit',
      null,
      { id: 'vanguard', rank: 0 },
      () => this.rng.next()
    );
    this.sectorLootSource = null;
    this.sectorLootCount = 3;
    this.sectorLootUpgradeBias = 0;
    this.overclockBuff = null;
    this.corruptedAnomaly = null;
    this.pendingCorruptedAnomaly = null;
    this.clearAnomalyHazards();

    this.weapon = createDefaultTutorialWeapon();
    this.runStartingPerkXp = 0;
    this.runWeaponXp = 0;
    this.runSeasonalCoreXp = 0;
    this.resetStabilizerRunState();
    this.postExfilProgress = [];
    this.newlyMasteredClassThisRun = null;
    this.resetRunTelemetry();
    this.kineticStacks = 0;
    this.kineticDecayTimer = 0;
    this.kineticTickAccum = 0;
    this.barricades = [];
    this.lockdownDome = null;
    this.firewallShieldUpTimer = 0;
    this.firewallBraceTimer = 0;
    this.breachRamActive = false;
    this.breachRamSlammed = false;
    this.breachRamHitIds.clear();
    this.slamAnimTimer = 0;
    this.slamAnimDuration = 0;
    this.slamKind = null;
    this.firewallSlamFx = [];
    this.compilerFx.clear();
    this.compilerDrones = [];
    this.compilerOrbitAngle = 0;
    this.compilerSuperActive = false;
    this.compilerSuperPhase = 'idle';
    this.compilerSuperPhaseTimer = 0;
    this.compilerSuperTimer = 0;
    this.compilerSuperAngle = 0;
    this.compilerBeamTickTimer = 0;
    this.compilerBeamTicksDone = 0;
    this.compilerSuperBeams = [];
    this.compilerDroneOverclockTimer = 0;
    this.slagMoltenShotsLeft = 0;
    this.conduitStormWisps = [];
    this.conduitArcPulseWaves = [];
    this.conduitOverloadColumns = [];
    this.conduitOverloadRings = [];
    this.totemBurstHealCd = 0;
    this.totemPeriodicHealCd = 0;
    this.resetTotemHealRoomState(false);
    this.thermalShockShatterDepth = 0;
    this.hiveShatterDepth = 0;
    this.bossDefeatedThisRun = false;
    this.roomsClearedThisRun = 0;
    this.lastFactionResult = null;
    this.lootRerollsLeft = 0;
    this.isWindfallBonus = false;
    this.pendingWindfall = false;
    this.sectorModifier = 'standard';
    this.sectorVolatileOption = 'storm_surge';
    this.shardCarry = 0;
    this.isExtracting = false;
    this.tetherProgress = 0;
    this.tetherSpawnTimer = 0;
    this.tetherSpawnCount = 0;
    this.tetherActiveEdges = [];
    this.tetherBreachTimer = TETHER_BREACH_ROTATE_INTERVAL;
    this.tetherEdgeGlowTimer = 0;
    this.tetherMilestonesTriggered = [false, false, false];
    this.vanguardWaveCd = 0;
    this.wardensPulseCd = 0;
    this.shotCounter = 0;
    this.stillpointStandingShots = 0;
    this.shotgunBlastCount = 0;
    this.shotgunBurstSeq = 0;
    this.shotgunBurstHits.clear();
    this.revolverShotCount = 0;
    this.railPartitionLines = [];
    this.stormStaticPulses = [];
    this.beamHeat = 0;
    this.beamActive = false;
    this.beamTarget = null;
    this.beamSplitTargets = [];
    this.beamTickTimer = 0;
    this.perks = [];
    this.lostPerks = [];
    this.activeContract = null;
    this.minHpRatioThisRoom = 1.0;
    this.insuredPerk = null;
    this.insuranceActive = false;
    this.supplyApplied = false;
    this.bailoutAvailable = false;
    this.reviveAvailable = false;
    this.securedCountThisRun = 0;
    this.newlyUnlockedPerks = [];
    this.room = 1;
    this.wave = 1;
    this.shards = 0;
    this.extractedShards = 0;
    this.lostShards = 0;
    this.isBonusRoom = false;
    this.bonusDepth = 0;
    this.pendingBonusChest = 0;
    this.lastChestReward = 0;
    this.kills = 0;
    this.score = 0;
    this.runTimeSec = 0;
    this.superCharge = 0;
    this.superReadyFlash = 0;
    this.totemCooldownLeft = 0;
    this.totemAvailableCharges = this.stats.totemCharges;
    this.seekingTotemDelay = 0;
    this.dashTimer = 0;
    this.dashCooldownLeft = 0;
    this.dashVx = 0;
    this.dashVy = 0;
    this.dashAfterimageAccum = 0;
    this.dashAfterimages = [];
    this.earthShieldCharges = 0;
    this.earthShieldRegenLeft = 0;
    this.lightningOrbCooldowns.clear();
    this.idleTime = 0;
    this.lastTapAt = 0;
    this.player.hp = this.stats.maxHp;
    this.player.invulnTimer = 0.8;
    this.player.flash = 0;
    this.player.fireTimer = 0.1;
    this.player.recoil = 0;
    this.player.angle = -Math.PI / 2;

    this.clearEntities();
    this.isBossRoom = false;
    this.bossPromptActive = false;
    this.bossPromptFromRoomId = null;
    this.bossPromptExitDir = null;
    this.sectorRoomEnemies.clear();
    this.sectorRoomShards.clear();
    this.spawnQueue = [];
    this.sectorMap = {
      sectorNumber: this.rngSeed,
      lairIndex: 1,
      rooms: [
        {
          id: 0,
          col: 0,
          row: 3,
          role: 'explore',
          label: 'Tutorial · Bay 1',
          doors: { north: 1 },
          props: [],
          obstacles: [],
          visited: true,
          patrolSpawned: true,
          wave1InitialCount: 2,
          wave2Spawned: true,
          wave2Timer: 0,
          locked: true,
          cleared: false,
          scale: 0.72,
          hasAnomaly: false,
        },
        {
          id: 1,
          col: 0,
          row: 2,
          role: 'explore',
          label: 'Tutorial · Bay 2',
          doors: { south: 0, north: 2 },
          props: [
            {
              id: 'tut_crate',
              kind: 'data_crate',
              xNorm: 0.5,
              yNorm: 0.44,
              radius: 30,
              holdDuration: 0.4,
              progress: 0,
              completed: false,
              pulsePhase: 0,
              damageCooldown: 0,
            },
          ],
          obstacles: [],
          visited: false,
          patrolSpawned: true,
          wave1InitialCount: 0,
          wave2Spawned: true,
          wave2Timer: 0,
          locked: true,
          cleared: false,
          scale: 0.72,
          hasAnomaly: false,
        },
        {
          id: 2,
          col: 0,
          row: 1,
          role: 'explore',
          label: 'Tutorial · Bay 3',
          doors: { south: 1, north: 3 },
          props: [
            {
              id: 'tut_terminal',
              kind: 'corrupted_terminal',
              xNorm: 0.5,
              yNorm: 0.44,
              radius: 34,
              holdDuration: 0.75,
              progress: 0,
              completed: false,
              pulsePhase: 0,
              damageCooldown: 0,
            },
          ],
          obstacles: [],
          visited: false,
          patrolSpawned: true,
          wave1InitialCount: 0,
          wave2Spawned: true,
          wave2Timer: 0,
          locked: true,
          cleared: false,
          scale: 0.72,
          hasAnomaly: false,
        },
        {
          id: 3,
          col: 0,
          row: 0,
          role: 'extract',
          label: 'Tutorial · Bay 4',
          doors: { south: 2 },
          props: [],
          obstacles: [],
          visited: false,
          patrolSpawned: true,
          wave1InitialCount: 0,
          wave2Spawned: true,
          wave2Timer: 0,
          locked: false,
          cleared: false,
          scale: 0.72,
          hasAnomaly: false,
        },
      ],
      currentRoomId: 0,
      totalCrates: 1,
      cratesLooted: 0,
      terminalHacked: false,
      terminalAmbushActive: false,
      terminalAmbushRoomId: null,
      terminalAmbushWave: 0,
      terminalAmbushPos: null,
      terminalAmbushEnemyIds: [],
      trapAmbushActive: false,
      trapAmbushRoomId: null,
      trapAmbushEnemyIds: [],
      bossRoomId: -1,
      bossEngaged: false,
      bossDefeated: false,
      purgeActive: false,
      purgeDuration: 9999,
      purgeTimeLeft: 9999,
      purgeSpawnTimer: 9999,
      purgeElapsedSec: 0,
      doorCooldown: 0.4,
      transitionTimer: 0,
      transitionDuration: 0.24,
      transitionEnterDir: null,
    };

    this.phase = 'playing';
    this.updateArenaBounds();
    this.syncArenaVisuals(true);
    this.player.x = this.arena.x + this.arena.w * 0.5;
    this.player.y = this.arena.y + this.arena.h * 0.72;
    this.player.trail = [];
    this.updateCamera(true);
    this.resetHeroVisuals();
    this.spawnTutorialMites(2);
    this.lastTime = performance.now();
    this.emitHud();
  }

  public startNewRun(
    weapon?: EquippedWeapon | null,
    startingPerk?: LootCard | null,
    loadout?: Partial<LoadoutSelection> | null
  ): void {
    sound.unlock();
    this.resetTutorialState();
    // Explicitly starting a new run clears the previous saved run, consumes the pending cache, and creates a fresh seed
    this.clearRunSnapshot();
    this.meta.pendingWeaponCache = null;

    // Deduct affordable pre-run loadout consumables only when the run actually starts
    const requestedLoadout = loadout ?? this.meta.selectedLoadout;
    const { selection: activeLoadout, totalCost: loadoutCost } = resolveAffordableLoadout(
      requestedLoadout,
      this.meta.bankedShards
    );
    if (loadoutCost > 0) {
      this.meta.bankedShards = Math.max(0, this.meta.bankedShards - loadoutCost);
    }
    this.meta.selectedLoadout = createEmptyLoadout();
    saveMetaProgress(this.meta);

    this.gameMode = this.meta.gameMode ?? 'boss_lair';
    const maxUnlockedTier = normalizeDifficultyTier(this.meta.highestDifficultyUnlocked);
    this.difficultyTier = Math.min(
      maxUnlockedTier,
      normalizeDifficultyTier(this.meta.selectedDifficultyTier)
    ) as DifficultyTier;
    this.activeLairModifiers = new Set(normalizeLairModifiers(this.meta.selectedLairModifiers));
    this.rngSeed = createFreshSeed();
    this.rng = new SeededRng(this.rngSeed);
    this.savedLootOffers = [];
    this.lootIsBoss = false;
    this.autoSaveAccum = 0;
    this.brokenPropIds.clear();
    this.breakablePropsState = null;

    this.factionId = this.meta.selectedFactionId;
    this.classId =
      this.meta.selectedClassId === 'firewall'
        ? 'firewall'
        : this.meta.selectedClassId === 'glitch'
        ? 'glitch'
        : this.meta.selectedClassId === 'compiler'
        ? 'compiler'
        : 'conduit';

    if (startingPerk) {
      if (!this.meta.selectedStartingPerkByClass) {
        this.meta.selectedStartingPerkByClass = {};
      }
      this.meta.selectedStartingPerkByClass[this.classId] = startingPerk.id;
      saveMetaProgress(this.meta);
    }

    let stats = applyMetaUpgrades(createBaseStats(), this.meta.upgrades);
    let hp = stats.maxHp;
    const initialPerks: AcquiredPerk[] = [];

    if (startingPerk) {
      const applied = startingPerk.apply(stats, hp);
      stats = applied.stats;
      hp = Math.min(stats.maxHp, applied.hp);
      initialPerks.push(this.createAcquiredPerk(startingPerk, false, true));
    }
    this.startingPerkBaseId = startingPerk?.baseId ?? null;
    this.activeMidRunPerkIds = buildFocusedMidRunPerkPool(
      this.classId,
      this.startingPerkBaseId,
      { id: this.factionId, rank: this.getActiveFactionRank() },
      () => this.rng.next()
    );
    this.sectorLootSource = null;
    this.sectorLootCount = 3;
    this.sectorLootUpgradeBias = 0.28;
    this.overclockBuff = null;
    this.corruptedAnomaly = null;
    this.pendingCorruptedAnomaly = null;
    this.clearAnomalyHazards();

    // Supply Cache consumable: start with 1 random secured Rare perk (stacks with Starting Perk)
    let supplyApplied = false;
    if (activeLoadout.supplyCache) {
      const supplyCard = rollSupplyCachePerk(
        () => this.rng.next(),
        this.rngSeed.toString(36),
        this.classId
      );
      const applied = supplyCard.apply(stats, hp);
      stats = applied.stats;
      hp = Math.min(stats.maxHp, applied.hp);
      const acq = this.createAcquiredPerk(supplyCard, false);
      initialPerks.push(acq);
      supplyApplied = true;
    }

    if (this.classId === 'firewall') {
      stats.maxHp = Math.round(stats.maxHp * 1.4);
      hp = Math.round(hp * 1.4);
      stats.moveSpeed *= 0.9;
      stats.pierce += 1;
      stats.totemCooldown = Math.max(4.5, stats.totemCooldown * 1.05);
      stats.totemDuration = 8.0;
    } else if (this.classId === 'glitch') {
      stats.maxHp = Math.round(stats.maxHp * 0.85);
      hp = Math.round(hp * 0.85);
      stats.moveSpeed *= 1.15;
      stats.critChance = Math.min(0.88, stats.critChance + 0.08);
      stats.fireRate *= 1.08;
      stats.totemCooldown = Math.max(4.0, stats.totemCooldown * 0.85);
      stats.totemDuration = 3.2;
    } else if (this.classId === 'compiler') {
      stats.maxHp = Math.round(stats.maxHp * 0.70);
      hp = Math.round(hp * 0.70);
      stats.moveSpeed *= 1.08;
    }
    const masteryResult = applyClassMasteryBonuses(stats, this.meta.masteredClasses);
    stats = masteryResult.stats;
    hp = Math.min(stats.maxHp, hp + masteryResult.flatHpGain);
    this.stats = stats;
    this.runStartingPerkXp = 0;
    this.runWeaponXp = 0;
    this.runSeasonalCoreXp = 0;
    this.resetStabilizerRunState();
    this.postExfilProgress = [];
    this.newlyMasteredClassThisRun = null;
    if (weapon) {
      const saved = this.meta.weaponProgress[weapon.id];
      const savedTier: PerkTier = saved?.tier ?? getDefaultWeaponTier();
      const savedXp = saved ? clampPerkXp(savedTier, saved.xp) : 0;
      const savedRarity = tierToRarity(savedTier);
      this.weapon = {
        ...weapon,
        rarity: savedRarity,
        powerMult: RARITY_POWER[savedRarity],
        xp: savedXp,
      };
    } else {
      this.weapon = null;
    }
    this.resetRunTelemetry();
    this.kineticStacks = 0;
    this.kineticDecayTimer = 0;
    this.kineticTickAccum = 0;
    this.barricades = [];
    this.lockdownDome = null;
    this.firewallShieldUpTimer = 0;
    this.firewallBraceTimer = 0;
    this.breachRamActive = false;
    this.breachRamSlammed = false;
    this.breachRamHitIds.clear();
    this.slamAnimTimer = 0;
    this.slamAnimDuration = 0;
    this.slamKind = null;
    this.firewallSlamFx = [];
    this.compilerFx.clear();
    this.compilerDrones = [];
    this.compilerOrbitAngle = 0;
    this.compilerSuperActive = false;
    this.compilerSuperPhase = 'idle';
    this.compilerSuperPhaseTimer = 0;
    this.compilerSuperTimer = 0;
    this.compilerSuperAngle = 0;
    this.compilerBeamTickTimer = 0;
    this.compilerBeamTicksDone = 0;
    this.compilerSuperBeams = [];
    this.compilerDroneOverclockTimer = 0;
    this.slagMoltenShotsLeft = 0;
    this.conduitStormWisps = [];
    this.conduitArcPulseWaves = [];
    this.conduitOverloadColumns = [];
    this.conduitOverloadRings = [];
    this.totemBurstHealCd = 0;
    this.totemPeriodicHealCd = 0;
    this.resetTotemHealRoomState(false);
    this.thermalShockShatterDepth = 0;
    this.hiveShatterDepth = 0;
    this.bossDefeatedThisRun = false;
    this.roomsClearedThisRun = 0;
    this.lastFactionResult = null;
    this.lootRerollsLeft = 0;
    this.isWindfallBonus = false;
    this.pendingWindfall = false;
    this.sectorModifier = 'standard';
    this.sectorVolatileOption = 'storm_surge';
    this.shardCarry = 0;
    this.isExtracting = false;
    this.tetherProgress = 0;
    this.tetherSpawnTimer = 0;
    this.tetherSpawnCount = 0;
    this.tetherActiveEdges = [0, 3];
    this.tetherBreachTimer = TETHER_BREACH_ROTATE_INTERVAL;
    this.tetherEdgeGlowTimer = 0;
    this.tetherMilestonesTriggered = [false, false, false];
    this.vanguardWaveCd = 0;
    this.wardensPulseCd = 0;
    this.shotCounter = 0;
    this.stillpointStandingShots = 0;
    this.shotgunBlastCount = 0;
    this.shotgunBurstSeq = 0;
    this.shotgunBurstHits.clear();
    this.revolverShotCount = 0;
    this.railPartitionLines = [];
    this.stormStaticPulses = [];
    this.beamHeat = 0;
    this.beamActive = false;
    this.beamTarget = null;
    this.beamSplitTargets = [];
    this.beamTickTimer = 0;
    this.perks = initialPerks;
    this.lostPerks = [];
    this.activeContract = rollRunContract(this.factionId, () => this.rng.next());
    this.minHpRatioThisRoom = 1.0;
    this.insuredPerk = null;
    this.insuranceActive = activeLoadout.insurance;
    this.supplyApplied = supplyApplied;
    this.bailoutAvailable = activeLoadout.emergencyBailout;
    this.reviveAvailable = activeLoadout.reviveToken;
    this.securedCountThisRun = 0;
    this.newlyUnlockedPerks = [];
    this.postExfilProgress = [];
    this.room = 1;
    this.shards = 0;
    this.extractedShards = 0;
    this.lostShards = 0;
    this.isBonusRoom = false;
    this.bonusDepth = 0;
    this.pendingBonusChest = 0;
    this.lastChestReward = 0;
    this.kills = 0;
    this.score = 0;
    this.runTimeSec = 0;
    this.superCharge = 180; // Small head start so Super feels reachable early
    this.superReadyFlash = 0;
    this.totemCooldownLeft = 0;
    this.totemAvailableCharges = this.stats.totemCharges;
    this.seekingTotemDelay = 0;
    this.dashTimer = 0;
    this.dashCooldownLeft = 0;
    this.dashVx = 0;
    this.dashVy = 0;
    this.dashAfterimageAccum = 0;
    this.dashAfterimages = [];
    this.earthShieldCharges = this.stats.earthShieldMax;
    this.earthShieldRegenLeft = 0;
    this.lightningOrbCooldowns.clear();
    this.idleTime = 0;
    this.lastTapAt = 0;
    this.player.hp = hp;
    this.player.invulnTimer = 0.6;
    this.player.flash = 0;
    this.player.fireTimer = 0.1;
    this.player.recoil = 0;
    this.player.angle = -Math.PI / 2;

    this.clearEntities();
    this.centerPlayer();
    this.phase = 'playing';
    this.startRoom(1);
    this.emitHud();
  }

  public openUpgrades(): void {
    sound.unlock();
    this.activePointerId = null;
    this.phase = 'upgrades';
    this.emitHud();
  }

  public openCollection(): void {
    sound.unlock();
    this.activePointerId = null;
    this.phase = 'collection';
    this.emitHud();
  }

  public buyUpgrade(id: UpgradeId): boolean {
    sound.unlock();
    const def = UPGRADE_DEFS.find((d) => d.id === id);
    if (!def) return false;
    const currentLevel = this.meta.upgrades[id];
    const cost = getUpgradeCost(def, currentLevel);
    if (cost === null || this.meta.bankedShards < cost) return false;

    this.meta.bankedShards -= cost;
    this.meta.upgrades[id] = currentLevel + 1;
    this.meta.selectedLoadout = resolveAffordableLoadout(
      this.meta.selectedLoadout,
      this.meta.bankedShards
    ).selection;
    saveMetaProgress(this.meta);
    sound.playLootPick();
    this.emitHud();
    return true;
  }

  public resumeSavedRun(): boolean {
    sound.unlock();
    const snap = this.loadRunSnapshot();
    if (!snap) return false;

    // Restore deterministic RNG seed and exact current state
    const fallbackSeed =
      ((snap.room * 2654435761) ^ (snap.kills * 40503) ^ (snap.shards * 12289) ^ 0x9e3779b9) >>>
      0 || 1;
    this.rngSeed = typeof snap.rngSeed === 'number' && snap.rngSeed !== 0 ? snap.rngSeed >>> 0 : fallbackSeed;
    this.rng = new SeededRng(this.rngSeed);
    if (typeof snap.rngState === 'number') {
      this.rng.setState(snap.rngState >>> 0);
    }
    this.autoSaveAccum = 0;
    this.brokenPropIds = new Set(Array.isArray(snap.brokenPropIds) ? snap.brokenPropIds : []);
    this.gameMode = snap.gameMode ?? this.meta.gameMode ?? 'boss_lair';
    this.difficultyTier = normalizeDifficultyTier(snap.difficultyTier ?? 1);
    this.activeLairModifiers = new Set(normalizeLairModifiers(snap.activeLairModifiers ?? []));
    this.isBonusRoom = Boolean(snap.isBonusRoom);
    this.bonusDepth = Math.max(0, snap.bonusDepth ?? 0);
    if (this.gameMode === 'boss_lair' && !this.isBonusRoom) {
      if (snap.sectorMap && Array.isArray(snap.sectorMap.rooms) && snap.sectorMap.rooms.length > 0) {
        const restoredMap = this.cloneSectorMapState(snap.sectorMap, true);
        // Backwards safety: if an anomaly room somehow overlapped boss room, strip it
        const bossRoom = restoredMap.rooms[restoredMap.bossRoomId];
        if (bossRoom) {
          bossRoom.hasAnomaly = false;
          bossRoom.anomalyKind = null;
          bossRoom.anomalyRevealed = false;
          bossRoom.anomalyCleared = false;
        }
        this.sectorMap = restoredMap;
      } else {
        const lairIdx = Math.min(3, Math.max(1, Math.ceil(snap.room / ROOMS_PER_ACT))) as LairIndex;
        const fallbackMap = buildBossLair(lairIdx, this.rng, this.getBuildBossLairOptions());
        this.populateLairObstaclesForFullRoom(fallbackMap);
        if (snap.bossDefeatedThisRun) {
          fallbackMap.currentRoomId = fallbackMap.bossRoomId;
          fallbackMap.bossEngaged = true;
          fallbackMap.bossDefeated = true;
          fallbackMap.rooms[fallbackMap.bossRoomId].visited = true;
          fallbackMap.rooms[fallbackMap.bossRoomId].cleared = true;
          fallbackMap.rooms[fallbackMap.bossRoomId].locked = false;
          unlockAllSectorDoors(fallbackMap);
        } else if (snap.boss || snap.isBossRoom) {
          fallbackMap.currentRoomId = fallbackMap.bossRoomId;
          fallbackMap.bossEngaged = true;
          fallbackMap.rooms[fallbackMap.bossRoomId].visited = true;
          fallbackMap.rooms[fallbackMap.bossRoomId].locked = true;
        }
        this.sectorMap = fallbackMap;
      }
    } else {
      this.sectorMap = null;
    }

    this.stats = { ...createBaseStats(), ...snap.stats };
    this.perks = Array.isArray(snap.perks) ? snap.perks.map((p) => ({ ...p })) : [];
    this.runStartingPerkXp = Math.max(0, snap.runStartingPerkXp ?? 0);
    this.runWeaponXp = Math.max(0, snap.runWeaponXp ?? 0);
    this.runSeasonalCoreXp = Math.max(0, snap.runSeasonalCoreXp ?? 0);
    this.stabilizerCheatDeathUsed = Boolean(snap.stabilizerCheatDeathUsed);
    this.stabilizerOvershield = 0;
    this.stabilizerOvershieldTimer = 0;
    this.stabilizerOverclockTimer = 0;
    const resumedMaxCharges = this.getStabilizerMaxCharges();
    this.stabilizerCharges = Math.max(
      0,
      Math.min(resumedMaxCharges, snap.stabilizerCharges ?? resumedMaxCharges)
    );
    this.stabilizerCooldownLeft = Math.max(0, snap.stabilizerCooldownLeft ?? 0);
    this.postExfilProgress = [];
    this.newlyMasteredClassThisRun = null;
    if (typeof snap.runStartingPerkXp === 'number') {
      const startPerk = this.perks.find((p) => p.isStartingPerk);
      if (startPerk) {
        const savedPerk = this.meta.perkProgress[startPerk.baseId];
        const resumedPerk = advanceProgressionXp(
          savedPerk?.tier ?? getDefaultPerkTier(startPerk.baseId),
          savedPerk?.xp ?? 0,
          this.runStartingPerkXp
        );
        startPerk.rarity = tierToRarity(resumedPerk.newTier);
        startPerk.stacks = getPerkTierStacks(resumedPerk.newTier);
        startPerk.xp = resumedPerk.newXp;
      }
    }
    if (snap.weapon) {
      const saved = this.meta.weaponProgress[snap.weapon.id];
      const resumed = advanceProgressionXp(
        saved?.tier ?? getDefaultWeaponTier(),
        saved?.xp ?? snap.weapon.xp ?? 0,
        this.runWeaponXp
      );
      const resumedRarity = tierToRarity(resumed.newTier);
      this.weapon = {
        ...snap.weapon,
        rarity: resumedRarity,
        powerMult: RARITY_POWER[resumedRarity],
        xp: resumed.newXp,
      };
    } else {
      this.weapon = null;
    }
    this.factionId =
      snap.factionId === 'wardens' || snap.factionId === 'brokers' || snap.factionId === 'vanguard'
        ? snap.factionId
        : this.meta.selectedFactionId;
    this.classId =
      snap.classId === 'firewall' || snap.classId === 'glitch' || snap.classId === 'conduit'
        ? snap.classId
        : this.meta.selectedClassId === 'firewall'
        ? 'firewall'
        : this.meta.selectedClassId === 'glitch'
        ? 'glitch'
        : 'conduit';
    this.kineticStacks = 0;
    this.kineticDecayTimer = 0;
    this.kineticTickAccum = 0;
    this.stillpointStandingShots = 0;
    this.shotgunBlastCount = 0;
    this.shotgunBurstSeq = 0;
    this.shotgunBurstHits.clear();
    this.revolverShotCount = 0;
    this.railPartitionLines = [];
    this.stormStaticPulses = [];
    this.barricades = [];
    this.lockdownDome = null;
    this.firewallShieldUpTimer = 0;
    this.firewallBraceTimer = 0;
    this.breachRamActive = false;
    this.breachRamSlammed = false;
    this.breachRamHitIds.clear();
    this.slamAnimTimer = 0;
    this.slamAnimDuration = 0;
    this.slamKind = null;
    this.firewallSlamFx = [];
    this.bossDefeatedThisRun = Boolean(snap.bossDefeatedThisRun);
    this.roomsClearedThisRun = Math.max(0, snap.roomsClearedThisRun ?? Math.max(0, snap.room - 1));
    this.insuranceActive = Boolean(snap.insuranceActive);
    this.supplyApplied = Boolean(snap.supplyApplied);
    this.bailoutAvailable = Boolean(snap.bailoutAvailable);
    this.reviveAvailable = Boolean(snap.reviveAvailable);
    this.insuredPerk = null;
    this.lastFactionResult = null;
    this.lootRerollsLeft = Math.max(0, snap.lootRerollsLeft ?? 0);
    this.isWindfallBonus = Boolean(snap.isWindfallBonus);
    this.pendingWindfall = Boolean(snap.pendingWindfall);
    this.lootIsBoss = Boolean(snap.lootIsBoss);
    this.startingPerkBaseId =
      snap.startingPerkBaseId ?? this.perks.find((p) => p.isStartingPerk)?.baseId ?? null;
    this.activeMidRunPerkIds =
      Array.isArray(snap.activeMidRunPerkIds) && snap.activeMidRunPerkIds.length > 0
        ? [...snap.activeMidRunPerkIds]
        : buildFocusedMidRunPerkPool(
            this.classId,
            this.startingPerkBaseId,
            { id: this.factionId, rank: this.getActiveFactionRank() },
            () => this.rng.next()
          );
    this.sectorLootSource = snap.sectorLootSource ?? null;
    this.sectorLootCount = Math.max(2, snap.sectorLootCount ?? 3);
    this.sectorLootUpgradeBias =
      snap.sectorLootSource === 'trap_crate' && snap.resumeTarget === 'loot'
        ? 1.0
        : this.getSectorLootUpgradeBias();
    this.overclockBuff = snap.overclockBuff ? { ...snap.overclockBuff } : null;
    this.corruptedAnomaly = snap.corruptedAnomaly ? { ...snap.corruptedAnomaly } : null;
    this.pendingCorruptedAnomaly = snap.pendingCorruptedAnomaly ? { ...snap.pendingCorruptedAnomaly } : null;
    this.clearAnomalyHazards();
    this.sectorRoomEnemies.clear();
    this.sectorRoomShards.clear();
    if (this.sectorMap) {
      if (snap.sectorRoomEnemies) {
        for (const [roomKey, savedList] of Object.entries(snap.sectorRoomEnemies)) {
          const rid = Number(roomKey);
          const roomObj = this.sectorMap.rooms[rid];
          if (!roomObj || !Array.isArray(savedList)) continue;
          const roomArena = this.getArenaForSectorRoom(roomObj);
          this.sectorRoomEnemies.set(
            rid,
            savedList.map((se) => this.deserializeEnemy(se, roomArena))
          );
        }
      }
      if (snap.sectorRoomShards) {
        for (const [roomKey, savedList] of Object.entries(snap.sectorRoomShards)) {
          const rid = Number(roomKey);
          const roomObj = this.sectorMap.rooms[rid];
          if (!roomObj || !Array.isArray(savedList)) continue;
          const roomArena = this.getArenaForSectorRoom(roomObj);
          this.sectorRoomShards.set(
            rid,
            savedList.map((sd) => this.deserializeShardDrop(sd, roomArena))
          );
        }
      }
    }
    this.savedLootOffers = Array.isArray(snap.savedLootOffers)
      ? snap.savedLootOffers.map((o) => ({ ...o }))
      : [];
    this.vanguardWaveCd = 0;
    this.wardensPulseCd = 0;
    this.shotCounter = Math.max(0, snap.shotCounter ?? 0);
    this.beamHeat = 0;
    this.beamActive = false;
    this.beamTarget = null;
    this.beamSplitTargets = [];
    this.beamTickTimer = 0;
    this.lostPerks = [];
    this.securedCountThisRun = 0;
    this.newlyUnlockedPerks = [];
    this.postExfilProgress = [];
    this.superReadyFlash = 0;
    this.room = Math.max(1, snap.room);
    this.wave = Math.max(1, Math.min(TOTAL_WAVES_PER_ROOM, snap.wave ?? 1));
    this.shards = Math.max(0, snap.shards);
    this.extractedShards = 0;
    this.lostShards = 0;
    this.kills = Math.max(0, snap.kills);
    this.score = Math.max(0, snap.score);
    this.runTimeSec = Math.max(0, snap.runTimeSec ?? 0);
    this.superCharge = Math.max(0, Math.min(SUPER_CHARGE_NEEDED, snap.superCharge ?? 0));
    this.totemAvailableCharges = Math.max(
      0,
      Math.min(this.stats.totemCharges, snap.totemAvailableCharges ?? this.stats.totemCharges)
    );
    this.totemCooldownLeft = Math.max(0, snap.totemCooldownLeft ?? 0);
    this.dashTimer = 0;
    const maxDashCd =
      this.classId === 'firewall'
        ? FIREWALL_DASH_COOLDOWN * this.stats.ramCooldownMult
        : this.classId === 'glitch'
        ? GLITCH_DASH_COOLDOWN
        : DASH_COOLDOWN;
    this.dashCooldownLeft = Math.max(0, Math.min(maxDashCd, snap.dashCooldownLeft ?? 0));
    this.dashVx = 0;
    this.dashVy = 0;
    this.dashAfterimageAccum = 0;
    this.dashAfterimages = [];
    this.earthShieldCharges = Math.max(
      0,
      Math.min(this.stats.earthShieldMax, snap.earthShieldCharges ?? this.stats.earthShieldMax)
    );
    this.earthShieldRegenLeft = Math.max(0, snap.earthShieldRegenLeft ?? 0);
    this.isBonusRoom = Boolean(snap.isBonusRoom);
    this.bonusDepth = Math.max(0, snap.bonusDepth ?? 0);
    this.pendingBonusChest = Math.max(0, snap.pendingBonusChest ?? 0);
    this.lastChestReward = Math.max(0, snap.lastChestReward ?? 0);
    this.isBossRoom = this.sectorMap
      ? (() => {
          const cur = this.sectorMap.rooms[this.sectorMap.currentRoomId];
          return Boolean(
            cur?.role === 'boss' &&
              !this.sectorMap.bossDefeated &&
              (this.sectorMap.bossEngaged || Boolean(snap.boss))
          );
        })()
      : Boolean(snap.isBossRoom ?? (!this.isBonusRoom && isBossRoomNumber(this.room)));
    this.sectorModifier =
      snap.sectorModifier === 'storm_surge' || snap.sectorModifier === 'mender'
        ? snap.sectorModifier
        : 'standard';
    this.sectorVolatileOption =
      snap.sectorVolatileOption === 'mender' ? 'mender' : 'storm_surge';
    this.shardCarry = 0;
    this.seekingTotemDelay = 0;
    this.lightningOrbCooldowns.clear();
    this.idleTime = 0;
    this.lastTapAt = 0;
    this.player.hp = Math.max(1, Math.min(this.stats.maxHp, snap.hp));
    this.player.invulnTimer = 0.85;
    this.player.flash = 0;
    this.player.fireTimer = 0.1;
    this.player.recoil = 0;
    this.player.angle = -Math.PI / 2;

    this.clearEntities();
    this.updateArenaBounds();
    if (
      typeof snap.playerXNorm === 'number' &&
      typeof snap.playerYNorm === 'number'
    ) {
      this.player.x = this.arena.x + snap.playerXNorm * this.arena.w;
      this.player.y = this.arena.y + snap.playerYNorm * this.arena.h;
      this.clampPlayer();
    } else {
      this.centerPlayer();
    }
    this.updateCamera(true);
    if (this.sectorMap) {
      const curRoom = this.sectorMap.rooms[this.sectorMap.currentRoomId];
      if (curRoom && curRoom.role !== 'boss' && curRoom.hasAnomaly) {
        const restoredAnomaly = snap.activeAnomaly ?? curRoom.anomalyKind ?? null;
        if (restoredAnomaly) {
          this.activeAnomaly = restoredAnomaly;
          this.setupAnomalyForRoom(restoredAnomaly);
        }
      }
    }

    if (snap.resumeTarget === 'extraction') {
      this.isBossRoom = false;
      this.pendingBonusChest = calcBonusChest(this.bonusDepth + 1);
      this.phase = 'extraction';
      this.emitHud();
      return true;
    }

    if (snap.resumeTarget === 'sector_choice') {
      this.isBossRoom = false;
      this.phase = 'sector_choice';
      this.persistRunSnapshot('sector_choice');
      this.emitHud();
      return true;
    }

    if (snap.resumeTarget === 'loot') {
      this.isBossRoom = false;
      this.lootRerollsLeft =
        snap.lootRerollsLeft !== undefined
          ? Math.max(0, snap.lootRerollsLeft)
          : this.stats.lootRerolls;
      this.isWindfallBonus = Boolean(snap.isWindfallBonus);
      this.lootIsBoss = Boolean(snap.lootIsBoss);
      if (this.sectorLootSource && !this.sectorMap) {
        this.sectorMap = buildBossLair(1, this.rng, this.getBuildBossLairOptions());
        this.populateLairObstaclesForFullRoom(this.sectorMap);
        this.updateArenaBounds();
        this.syncArenaVisuals(true);
      }
      if (this.sectorMap) {
        this.enemies = Array.isArray(snap.enemies)
          ? snap.enemies.map((se) => this.deserializeEnemy(se, this.arena))
          : [];
        this.shardDrops = Array.isArray(snap.shardDrops)
          ? snap.shardDrops.map((sd) => this.deserializeShardDrop(sd, this.arena))
          : [];
        for (const e of this.enemies) {
          if (e.id >= this.nextEnemyId) this.nextEnemyId = e.id + 1;
        }
        for (const roomList of this.sectorRoomEnemies.values()) {
          for (const e of roomList) {
            if (e.id >= this.nextEnemyId) this.nextEnemyId = e.id + 1;
          }
        }
      }

      // Hydrate exact saved loot offers without rerolling
      const hydrated = this.savedLootOffers
        .map((offer) => hydrateLootCard(offer))
        .filter((card): card is LootCard => card !== null);

      const cards =
        hydrated.length > 0
          ? hydrated
          : this.sectorLootSource !== null
          ? this.rollSectorDraftCards(this.sectorLootCount, this.sectorLootUpgradeBias)
          : this.rollDeterministicLoot(this.lootIsBoss);

      this.savedLootOffers = cards.map(serializeLootCard);
      this.phase = 'loot';
      this.persistRunSnapshot('loot', this.lootIsBoss);
      this.emitHud();
      this.onLootReady(cards, this.room, this.lootIsBoss, this.isWindfallBonus);
      return true;
    }

    // Resume directly into the exact saved combat state without regenerating layout
    this.phase = 'playing';
    this.lastTime = performance.now();
    this.nextEnemyId = Math.max(1, snap.nextEnemyId ?? 1);
    this.isExtracting = snap.resumeTarget === 'playing' && Boolean(snap.isExtracting);
    this.tetherProgress = this.isExtracting
      ? Math.max(0, Math.min(0.999, snap.tetherProgress ?? 0))
      : 0;
    this.tetherSpawnTimer = this.isExtracting
      ? Math.max(0.45, snap.tetherSpawnTimer ?? 0.55)
      : 0;
    this.tetherSpawnCount = 0;
    this.tetherActiveEdges = this.isExtracting ? this.rollTetherActiveEdges() : [0, 3];
    this.tetherBreachTimer = TETHER_BREACH_ROTATE_INTERVAL;
    this.tetherEdgeGlowTimer = this.isExtracting ? TETHER_EDGE_WARNING_DURATION : 0;
    this.tetherMilestonesTriggered = this.isExtracting
      ? TETHER_MILESTONES.map((m) => this.tetherProgress >= m)
      : [false, false, false];
    this.activeContract = snap.activeContract
      ? { ...snap.activeContract }
      : rollRunContract(this.factionId, () => this.rng.next());
    this.minHpRatioThisRoom = 1.0;
    this.salvageBeacon = snap.salvageBeacon
      ? {
          x: this.arena.x + snap.salvageBeacon.xNorm * this.arena.w,
          y: this.arena.y + snap.salvageBeacon.yNorm * this.arena.h,
          radius: snap.salvageBeacon.radius,
          activeTimer: snap.salvageBeacon.activeTimer,
          activeDuration: snap.salvageBeacon.activeDuration,
          activated: snap.salvageBeacon.activated,
        }
      : null;
    if (this.isExtracting) {
      this.isBossRoom = false;
    }

    const hasSavedLayout =
      Array.isArray(snap.enemies) ||
      Array.isArray(snap.spawnQueue) ||
      snap.boss !== undefined;

    if (hasSavedLayout) {
      this.roomClearDelay = 0;
      this.waveCooldown = 0.25;
      this.spawnQueue = Array.isArray(snap.spawnQueue) ? [...snap.spawnQueue] : [];
      this.spawnTimer = Math.max(0.05, snap.spawnTimer ?? 0.3);
      this.enemies = Array.isArray(snap.enemies)
        ? snap.enemies.map((se) => this.deserializeEnemy(se, this.arena))
        : [];
      this.shardDrops = Array.isArray(snap.shardDrops)
        ? snap.shardDrops.map((sd) => this.deserializeShardDrop(sd, this.arena))
        : [];
      for (const e of this.enemies) {
        if (e.id >= this.nextEnemyId) this.nextEnemyId = e.id + 1;
      }
      for (const roomList of this.sectorRoomEnemies.values()) {
        for (const e of roomList) {
          if (e.id >= this.nextEnemyId) this.nextEnemyId = e.id + 1;
        }
      }

      this.icePatches = Array.isArray(snap.icePatches)
        ? snap.icePatches.map((ip) => ({
            x: this.arena.x + ip.xNorm * this.arena.w,
            y: this.arena.y + ip.yNorm * this.arena.h,
            radius: ip.radius,
            life: Math.max(0.1, ip.life),
            maxLife: Math.max(0.1, ip.maxLife),
          }))
        : [];
      this.arcStrikes = Array.isArray(snap.arcStrikes)
        ? snap.arcStrikes.map((st) => ({
            x: this.arena.x + st.xNorm * this.arena.w,
            y: this.arena.y + st.yNorm * this.arena.h,
            radius: st.radius,
            timer: Math.max(0.05, st.timer),
            maxTimer: Math.max(0.1, st.maxTimer),
            damage: st.damage,
          }))
        : [];
      this.electricTrails = Array.isArray(snap.electricTrails)
        ? snap.electricTrails.map((tr) => ({
            x: this.arena.x + tr.xNorm * this.arena.w,
            y: this.arena.y + tr.yNorm * this.arena.h,
            radius: tr.radius,
            life: Math.max(0.1, tr.life),
            maxLife: Math.max(0.1, tr.maxLife),
            damage: tr.damage,
          }))
        : [];
      this.stormSpikePatches = Array.isArray(snap.stormSpikePatches)
        ? snap.stormSpikePatches.map((sp) => ({
            x: Math.max(this.arena.x + 24, Math.min(this.arena.x + this.arena.w - 24, sp.x)),
            y: Math.max(this.arena.y + 24, Math.min(this.arena.y + this.arena.h - 24, sp.y)),
            radius: Math.max(32, sp.radius),
            life: Math.max(0.1, sp.life),
            maxLife: Math.max(0.1, sp.maxLife),
            damage: Math.max(1, sp.damage),
            slowFactor: Math.max(0, Math.min(0.75, sp.slowFactor)),
            tickTimer: Math.max(0.02, sp.tickTimer ?? 0.25),
          }))
        : [];
      this.seekingArcBolts = [];

      if (snap.boss) {
        const sb = snap.boss;
        const bossKind: BossKind = sb.kind ?? getBossKindForAct(getActForRoom(this.room));
        this.isBossRoom = true;
        this.boss = {
          id: sb.id,
          kind: bossKind,
          name: sb.name || getBossDisplayName(bossKind),
          x: this.arena.x + sb.xNorm * this.arena.w,
          y: this.arena.y + sb.yNorm * this.arena.h,
          homeY: this.arena.y + sb.homeYNorm * this.arena.h,
          radius: sb.radius,
          hp: Math.max(1, sb.hp),
          maxHp: Math.max(1, sb.maxHp),
          phase: sb.phase,
          phase2: sb.phase2,
          invulnTimer: Math.max(0, sb.invulnTimer ?? 0),
          phaseFlash: 0,
          fightTime: Math.max(0, sb.fightTime ?? 0),
          enraged: Boolean(sb.enraged),
          ringOffset: sb.ringOffset ?? 0,
          action: 'idle',
          timer: 1.0,
          patternIndex: sb.patternIndex ?? 0,
          angle: sb.angle ?? 0,
          hitFlash: 0,
          stunTimer: 0,
          chargeTargetX: this.arena.x + this.arena.w / 2,
          chargeTargetY: this.arena.y + this.arena.h - 46,
          chargeStartX: this.arena.x + sb.xNorm * this.arena.w,
          chargeStartY: this.arena.y + sb.yNorm * this.arena.h,
          chargeEndY: this.arena.y + this.arena.h - 46,
          driftPhase: sb.driftPhase ?? 0,
          trail: [],
          telegraphTotal: 1.0,
          damage: sb.damage,
          cryoBeam: null,
          pendingPatches: undefined,
          arcNodes: sb.arcNodes
            ? {
                centerX: this.arena.x + sb.arcNodes.centerXNorm * this.arena.w,
                centerY: this.arena.y + sb.arcNodes.centerYNorm * this.arena.h,
                orbitR: sb.arcNodes.orbitR,
                angle: sb.arcNodes.angle,
                angVel: sb.arcNodes.angVel,
                life: Math.max(0.2, sb.arcNodes.life),
                maxLife: Math.max(0.2, sb.arcNodes.maxLife),
                warmup: Math.max(0, sb.arcNodes.warmup),
                damage: sb.arcNodes.damage,
              }
            : null,
          trailSpawnDist: 0,
        };
      } else {
        this.boss = null;
      }

      // If a legacy/edge save had zero enemies, zero boss, and zero queue, repopulate deterministically
      if (this.sectorMap) {
        const curRoom = this.sectorMap.rooms[this.sectorMap.currentRoomId];
        if (
          curRoom?.role === 'boss' &&
          this.sectorMap.bossEngaged &&
          !this.sectorMap.bossDefeated &&
          !this.boss
        ) {
          this.isBossRoom = true;
          this.spawnBoss(this.sectorMap.lairIndex * ROOMS_PER_ACT);
        } else if (
          curRoom &&
          curRoom.role !== 'spawn' &&
          curRoom.role !== 'boss' &&
          !curRoom.patrolSpawned &&
          !this.isExtracting
        ) {
          curRoom.patrolSpawned = true;
          this.spawnSectorPatrol(curRoom.id);
        }
      } else if (
        !this.isExtracting &&
        !this.boss &&
        this.enemies.length === 0 &&
        this.spawnQueue.length === 0
      ) {
        if (this.isBonusRoom && this.bonusDepth > 0) {
          this.prepareBonusWave(this.bonusDepth, this.wave);
        } else if (this.isBossRoom) {
          this.spawnBoss(this.room);
        } else {
          this.prepareWave(this.room, this.wave);
        }
      }

      this.syncArenaVisuals(false);
      const actNum = getActForRoom(this.room);
      const roundNum = Math.min(ROUNDS_PER_ACT, Math.floor((this.room - 1) % ROUNDS_PER_ACT) + 1);
      if (this.isExtracting) {
        this.showBanner('TETHER SURGE', 'Extraction resumed · Hold the center ring', 1.6);
      } else if (this.sectorMap) {
        const curRoom = this.sectorMap.rooms[this.sectorMap.currentRoomId];
        const sub = this.isBossRoom
          ? `Lair ${this.sectorMap.lairIndex} Boss · Resumed`
          : this.sectorMap.bossDefeated && curRoom?.role === 'boss'
            ? 'Boss Defeated · Choose a Beacon'
            : this.sectorMap.purgeActive
              ? 'PURGE ACTIVE · Reach Extraction Beacon'
              : curRoom?.cleared
                ? 'Area clear'
                : 'Exploration resumed';
        this.showBanner(
          `Lair ${this.sectorMap.lairIndex} · ${curRoom?.label ?? 'Sector'}`,
          sub,
          1.5
        );
      } else {
        this.showBanner(
          this.isBonusRoom
            ? `Bonus Room ${this.bonusDepth}`
            : this.isBossRoom
            ? this.boss?.name ?? getBossDisplayName(getBossKindForAct(actNum))
            : `Act ${actNum} · Round ${roundNum}`,
          this.isBossRoom ? `Act ${actNum} Boss · Resumed` : `Resumed · Wave ${this.wave}`,
          1.5
        );
      }
    } else if (this.isBonusRoom && this.bonusDepth > 0) {
      this.isBossRoom = false;
      this.pendingBonusChest = calcBonusChest(this.bonusDepth);
      this.wave = 1;
      this.roomClearDelay = 0;
      this.waveCooldown = 0.45;
      this.syncArenaVisuals(true);
      this.prepareBonusWave(this.bonusDepth, 1);
      this.showBanner(
        `Bonus Room ${this.bonusDepth}`,
        `Chest: +${this.pendingBonusChest} Shards`,
        1.8
      );
    } else {
      this.startRoom(this.room);
    }

    this.persistRunSnapshot('playing');
    this.emitHud();
    return true;
  }

  public abandonSavedRun(): void {
    sound.unlock();
    const snap = this.loadRunSnapshot();
    if (!snap) {
      this.clearRunSnapshot();
      this.factionId = this.meta.selectedFactionId;
      this.classId = this.meta.selectedClassId;
      this.ensurePendingWeaponCache();
      if (this.menuOrigin === 'hub') {
        this.enterHub(true);
        return;
      }
      this.phase = 'title';
      this.emitHud();
      return;
    }

    // Abandoning counts as a death: unsecured loot and unbanked Shards are lost
    const savedPerks = Array.isArray(snap.perks) ? snap.perks.map((p) => ({ ...p })) : [];
    const savedFactionId: FactionId =
      snap.factionId === 'wardens' || snap.factionId === 'brokers' || snap.factionId === 'vanguard'
        ? snap.factionId
        : this.meta.selectedFactionId;

    this.factionId = savedFactionId;
    this.room = Math.max(1, snap.room);
    this.isBonusRoom = Boolean(snap.isBonusRoom);
    this.bonusDepth = Math.max(0, snap.bonusDepth ?? 0);
    this.bossDefeatedThisRun = Boolean(snap.bossDefeatedThisRun);
    this.roomsClearedThisRun = Math.max(0, snap.roomsClearedThisRun ?? Math.max(0, snap.room - 1));
    this.kills = Math.max(0, snap.kills ?? 0);
    this.score = Math.max(0, snap.score ?? 0);
    this.insuranceActive = Boolean(snap.insuranceActive);
    const { insured, remainingPerks } = this.applyInsuranceOnDeath(savedPerks);
    this.insuredPerk = insured;

    this.lostShards = Math.max(0, snap.shards ?? 0);
    this.lostPerks = remainingPerks.filter((p) => Boolean(p.unsecured));
    this.shards = 0;
    this.perks = remainingPerks.filter((p) => !p.unsecured);
    this.insuranceActive = false;
    this.supplyApplied = false;
    this.bailoutAvailable = false;
    this.reviveAvailable = false;
    this.weapon = null;
    this.runStartingPerkXp = 0;
    this.runWeaponXp = 0;
    this.runSeasonalCoreXp = 0;
    this.resetStabilizerRunState();
    this.postExfilProgress = [];
    this.savedLootOffers = [];
    this.beamActive = false;
    this.beamTarget = null;
    this.beamSplitTargets = [];
    this.awardRunRep(false);
    this.meta.pendingWeaponCache = null;
    saveMetaProgress(this.meta);
    this.isExtracting = false;
    this.tetherProgress = 0;
    this.tetherSpawnTimer = 0;
    this.tetherSpawnCount = 0;
    this.tetherActiveEdges = [0, 3];
    this.tetherBreachTimer = TETHER_BREACH_ROTATE_INTERVAL;
    this.tetherEdgeGlowTimer = 0;
    this.tetherMilestonesTriggered = [false, false, false];
    this.activeContract = null;
    this.clearRunSnapshot();
    this.clearEntities();
    this.centerPlayer();
    this.phase = 'gameover';
    this.activePointerId = null;
    this.emitHud();
  }

  private applyInsuranceOnDeath(
    runPerks: AcquiredPerk[]
  ): { insured: AcquiredPerk | null; remainingPerks: AcquiredPerk[] } {
    if (!this.insuranceActive) {
      return { insured: null, remainingPerks: runPerks };
    }
    this.insuranceActive = false;

    let bestIndex = -1;
    let bestRank = -1;
    for (let i = 0; i < runPerks.length; i++) {
      const p = runPerks[i];
      if (!p.unsecured) continue;
      const rank = getRarityRank(p.rarity);
      // Higher rarity wins; ties prefer the most recently acquired (higher index)
      if (rank >= bestRank) {
        bestRank = rank;
        bestIndex = i;
      }
    }

    if (bestIndex === -1) {
      return { insured: null, remainingPerks: runPerks };
    }

    const chosen = runPerks[bestIndex];
    const unlockTier = getDefaultPerkTier(chosen.baseId);
    const unlockRarity = tierToRarity(unlockTier);
    const key = perkUnlockKey(chosen.baseId, unlockRarity);
    const keySet = new Set(this.meta.unlockedPerkKeys);
    keySet.add(key);
    this.meta.unlockedPerkKeys = Array.from(keySet);
    if (!this.meta.perkProgress[chosen.baseId]) {
      this.meta.perkProgress = {
        ...this.meta.perkProgress,
        [chosen.baseId]: { tier: unlockTier, xp: 0 },
      };
    }

    const remainingPerks = runPerks.map((p, i) =>
      i === bestIndex
        ? { ...p, unsecured: false, rarity: unlockRarity, stacks: getPerkTierStacks(unlockTier), xp: 0 }
        : { ...p }
    );
    return {
      insured: { ...chosen, unsecured: false, rarity: unlockRarity, stacks: getPerkTierStacks(unlockTier), xp: 0 },
      remainingPerks,
    };
  }

  public quitToMenu(): void {
    sound.unlock();
    if (this.isTutorialRun) {
      // Quitting a tutorial run partway discards it so it restarts from the beginning next time
      this.resetTutorialState();
      this.sectorMap = null;
      this.clearRunSnapshot();
      this.clearEntities();
      this.centerPlayer();
      this.factionId = this.meta.selectedFactionId;
      this.classId = this.meta.selectedClassId;
      this.ensurePendingWeaponCache();
      this.phase = 'title';
      this.emitHud();
      return;
    }
    // Preserve full run state so the player can resume cleanly later
    this.persistCurrentRunState();
    this.clearEntities();
    this.centerPlayer();
    if (this.menuOrigin === 'hub') {
      this.enterHub(true);
      return;
    }
    this.factionId = this.meta.selectedFactionId;
    this.classId = this.meta.selectedClassId;
    this.ensurePendingWeaponCache();
    this.phase = 'title';
    this.emitHud();
  }

  private clearEntities(): void {
    this.enemies = [];
    this.dyingEnemyFx = [];
    this.boss = null;
    this.lastPurgeTierNotified = 0;
    this.resetBossPurgeHazard();
    this.projectiles = [];
    this.icePatches = [];
    this.arcStrikes = [];
    this.electricTrails = [];
    this.gravityWells = [];
    this.railPartitionLines = [];
    this.stormStaticPulses = [];
    this.shotgunBurstHits.clear();
    this.totems = [];
    this.stormSpikePatches = [];
    this.seekingArcBolts = [];
    this.barricades = [];
    this.lockdownDome = null;
    this.kineticStacks = 0;
    this.kineticDecayTimer = 0;
    this.kineticTickAccum = 0;
    this.firewallShieldUpTimer = 0;
    this.firewallBraceTimer = 0;
    this.breachRamActive = false;
    this.breachRamSlammed = false;
    this.breachRamHitIds.clear();
    this.slamAnimTimer = 0;
    this.slamAnimDuration = 0;
    this.slamKind = null;
    this.firewallSlamFx = [];
    this.bolts = [];
    this.shockwaves = [];
    this.particles = [];
    this.weaponFxEffects = [];
    this.glitchFx.clear();
    this.compilerFx.clear();
    this.compilerDrones = [];
    this.compilerSuperActive = false;
    this.compilerSuperPhase = 'idle';
    this.compilerSuperPhaseTimer = 0;
    this.compilerSuperTimer = 0;
    this.compilerBeamTicksDone = 0;
    this.compilerSuperBeams = [];
    this.compilerDroneOverclockTimer = 0;
    this.glitchDecoyMines = [];
    this.glitchEnemyVisuals = [];
    this.glitchBlinkActive = false;
    this.glitchBlinkHitIds.clear();
    this.glitchChainLeakDepth = 0;
    this.glitchPhasePurgeDepth = 0;
    this.glitchStealthTimer = 0;
    this.glitchPostStealthWindowTimer = 0;
    this.glitchPostCrashWindowTimer = 0;
    this.glitchLastDecoyPos = null;
    this.tookDamageInCurrentRoom = false;
    this.glitchDeployedDecoyInCurrentRoom = false;
    this.roomUntouchedCheckedThisRoom = false;
    this.slagMoltenShotsLeft = 0;
    this.conduitStormWisps = [];
    this.conduitArcPulseWaves = [];
    this.conduitOverloadColumns = [];
    this.conduitOverloadRings = [];
    this.stasisLeadFramesLeft = 0;
    this.stasisFreezeTimer = 0;
    this.stasisFreezeElapsed = 0;
    this.stasisFlashFrames = 0;
    this.stasisVeilDissolveTimer = 0;
    this.stasisSweepAfterRelease = 0;
    this.stasisOverrideTextTimer = 0;
    this.stasisRings = [];
    this.stasisFrozenProjectiles = [];
    this.stasisShatterShards = [];
    this.stasisEnemyFlashTimers.clear();
    this.stasisEnemyFreezeTimers.clear();
    this.stasisBossFreezeTimer = 0;
    this.stasisFrozenProjTimer = 0;
    this.stasisBufferedDash = null;
    this.stasisBufferedAbility = false;
    this.stasisBufferedSuper = false;
    this.stasisBufferedFire = false;
    this.descentDropFlashFrames = 0;
    this.totemBurstHealCd = 0;
    this.totemPeriodicHealCd = 0;
    this.resetTotemHealRoomState(false);
    this.thermalShockShatterDepth = 0;
    this.hiveShatterDepth = 0;
    this.heroWalkDist = 0;
    this.floatingTexts = [];
    this.dmgAccum.clear();
    this.shardDrops = [];
    this.echoSuperTimer = 0;
    this.beamActive = false;
    this.beamTarget = null;
    this.beamSplitTargets = [];
    this.beamHeat = 0;
    this.beamTickTimer = 0;
    this.shotCounter = 0;
    this.dashTimer = 0;
    this.dashVx = 0;
    this.dashVy = 0;
    this.dashAfterimageAccum = 0;
    this.dashAfterimages = [];
    this.roomClearDelay = 0;
    this.waveCooldown = 0;
    this.isExtracting = false;
    this.tetherProgress = 0;
    this.tetherSpawnTimer = 0;
    this.tetherSpawnCount = 0;
    this.tetherActiveEdges = [0, 3];
    this.tetherBreachTimer = TETHER_BREACH_ROTATE_INTERVAL;
    this.tetherEdgeGlowTimer = 0;
    this.tetherMilestonesTriggered = [false, false, false];
    this.minHpRatioThisRoom = 1.0;
    this.salvageBeacon = null;
    this.activePointerId = null;
  }

  private startRoom(roomNum: number): void {
    this.room = roomNum;
    this.wave = 1;
    this.roomClearDelay = 0;
    this.waveCooldown = 0.35;
    this.tookDamageInCurrentRoom = false;
    this.glitchDeployedDecoyInCurrentRoom = false;
    this.roomUntouchedCheckedThisRoom = false;
    this.projectiles = [];
    this.icePatches = [];
    this.arcStrikes = [];
    this.electricTrails = [];
    this.stormSpikePatches = [];
    this.seekingArcBolts = [];
    this.shardDrops = [];
    this.enemies = [];
    this.dyingEnemyFx = [];
    this.boss = null;
    this.isBonusRoom = false;
    this.lastClearedWasBoss = false;
    this.idleTime = 0;

    this.isBossRoom = isBossRoomNumber(roomNum);
    this.shardCarry = 0;
    this.minHpRatioThisRoom = 1.0;
    this.resetStabilizerForNewRoom(this.isBossRoom);
    this.resetTotemHealRoomState(true);
    if (this.isBossRoom) {
      this.sectorModifier = 'standard';
    }
    const actNum = getActForRoom(roomNum);
    const roundNum = Math.min(ROUNDS_PER_ACT, Math.floor((roomNum - 1) % ROUNDS_PER_ACT) + 1);
    this.syncArenaVisuals(true);
    this.salvageBeacon = null;

    // Reusable 7-room Boss Lair template (starts at Lair 1; chains into Lair 2 & 3 via Red Beacon)
    if (this.gameMode === 'boss_lair' && roomNum === 1 && !this.isBossRoom && !this.isBonusRoom) {
      if (!this.sectorMap) {
        this.sectorMap = buildBossLair(1, this.rng, this.getBuildBossLairOptions());
      }
      this.sectorLootUpgradeBias = this.getSectorLootUpgradeBias();
      this.bossPromptActive = false;
      this.bossPromptFromRoomId = null;
      this.bossPromptExitDir = null;
      this.sectorRoomEnemies.clear();
      this.sectorRoomShards.clear();
      this.spawnQueue = [];
      this.populateLairObstaclesForFullRoom(this.sectorMap);
      this.updateArenaBounds();
      this.syncArenaVisuals(true);
      this.player.x = this.arena.x + this.arena.w * 0.5;
      this.player.y = this.arena.y + this.arena.h * 0.58;
      this.player.trail = [];
      this.updateCamera(true);
      this.resetHeroVisuals();
      this.showBanner(LAIR_CONFIGS[this.sectorMap.lairIndex].name, 'Airlock clear · Push north to explore', 2.4);
      this.persistRunSnapshot('playing');
      return;
    }
    if (this.gameMode === 'gauntlet') {
      this.sectorMap = null;
    }
    this.bossPromptActive = false;
    this.bossPromptFromRoomId = null;
    this.bossPromptExitDir = null;
    this.sectorRoomEnemies.clear();
    this.sectorRoomShards.clear();
    if (this.arenaViewW !== this.viewW || this.arenaViewH !== this.viewH) {
      this.updateArenaBounds();
    }

    if (!this.isBossRoom && !this.isBonusRoom && roundNum >= 2 && this.rng.next() < 0.25) {
      const bx = this.arena.x + 64 + this.rng.next() * (this.arena.w - 128);
      const by = this.arena.y + 90 + this.rng.next() * (this.arena.h - 180);
      this.salvageBeacon = {
        x: bx,
        y: by,
        radius: 22,
        activeTimer: 0,
        activeDuration: 1.8,
        activated: false,
      };
    }
    if (this.isBossRoom) {
      const boss = this.spawnBoss(roomNum);
      this.showBanner(boss.name, `Act ${actNum} Boss · Dodge telegraphs`, 2.0);
    } else {
      this.prepareWave(roomNum, 1);
      const sectorBannerSub =
        this.sectorModifier === 'storm_surge'
          ? 'Storm-Surge · +45% Shards · Rare+ Loot'
          : this.sectorModifier === 'mender'
            ? 'Mender Node · Restored +25% Max HP'
            : `Wave 1 of ${TOTAL_WAVES_PER_ROOM}`;
      this.showBanner(`Act ${actNum} · Round ${roundNum}/${ROUNDS_PER_ACT}`, sectorBannerSub, 1.8);
    }
    this.persistRunSnapshot('playing');
  }

  private spawnBoss(roomNum: number): Boss {
    this.bossPurgeBannerShown = false;
    this.bannerText = null;
    this.bannerSub = null;
    this.bannerTimer = 0;
    const actNum = getActForRoom(roomNum);
    const kind = getBossKindForAct(actNum);
    const name = getBossDisplayName(kind);
    const perkScale = 1 + this.perks.length * 0.05; // +5% boss HP per perk collected
    const baseBossHp = actNum === 3 ? 5800 : actNum === 2 ? 3100 : 1850;
    const maxHp = Math.round(baseBossHp * perkScale);
    const bossRadius = kind === 'arc' ? 39 : kind === 'cryo' ? 40 : 38;
    const homeY = Math.round(
      this.arena.y + Math.min(92, Math.max(bossRadius + 24, this.arena.h * 0.28))
    );
    const spawnX = Math.round(this.arena.x + this.arena.w / 2);
    const spawnY = Math.round(this.arena.y + this.arena.h / 2);
    const chargeBottomY = this.arena.y + this.arena.h - Math.max(46, bossRadius + 12);
    const boss: Boss = {
      id: BOSS_ID,
      kind,
      name,
      x: spawnX,
      y: spawnY,
      homeY,
      radius: bossRadius,
      hp: maxHp,
      maxHp,
      phase: 1,
      phase2: false,
      invulnTimer: 1.1,
      phaseFlash: 0,
      fightTime: 0,
      enraged: false,
      ringOffset: 0,
      action: 'idle',
      timer: 1.65,
      patternIndex: 0,
      angle: 0,
      hitFlash: 0,
      stunTimer: 0,
      chargeTargetX: spawnX,
      chargeTargetY: chargeBottomY,
      chargeStartX: spawnX,
      chargeStartY: spawnY,
      chargeEndY: chargeBottomY,
      driftPhase: 0,
      trail: [],
      telegraphTotal: 1.0,
      damage: actNum === 3 ? 25 : actNum === 2 ? 21 : 18,
      cryoBeam: null,
      pendingPatches: undefined,
      arcNodes: null,
      trailSpawnDist: 0,
    };
    this.boss = boss;
    this.spawnQueue = [];
    return boss;
  }

  private prepareWave(roomNum: number, waveNum: number): void {
    this.wave = waveNum;
    const queue: EnemyKind[] = [];
    const act = getActForRoom(roomNum);
    const roundInAct = Math.min(ROUNDS_PER_ACT, Math.floor((roomNum - 1) % ROUNDS_PER_ACT) + 1);
    const combatProgress = (act - 1) * ROUNDS_PER_ACT + (roundInAct - 1); // 0..8 across the 9 combat rounds

    let mites = 6 + Math.round(combatProgress * 1.5);
    let wisps = roomNum >= 2 ? 1 + Math.floor(combatProgress * 0.7) : 0;
    let brutes = 0;

    if (waveNum === 1) {
      mites = 6 + Math.round(combatProgress * 1.5);
      wisps = roomNum >= 2 ? 1 + Math.floor(combatProgress * 0.7) : 0;
      brutes = (act >= 2 ? 1 : 0) + (act >= 3 ? 1 : 0);
    } else if (waveNum === 2) {
      mites = 6 + Math.round(combatProgress * 1.5);
      wisps = Math.min(8, 2 + combatProgress);
      brutes = (roomNum >= 2 ? 1 : 0) + (act - 1);
    } else {
      mites = 7 + Math.round(combatProgress * 1.5);
      wisps = Math.min(8, 3 + combatProgress);
      brutes = Math.min(5, 1 + Math.floor(combatProgress * 0.45) + (act - 1));
    }

    if (this.sectorModifier === 'mender' && !this.isBossRoom && !this.isBonusRoom) {
      mites = Math.max(3, Math.round(mites * 0.72));
      wisps = wisps > 0 ? Math.max(1, Math.round(wisps * 0.75)) : 0;
      brutes = brutes > 0 ? Math.max(1, Math.floor(brutes * 0.75)) : 0;
    }

    if (!this.isBossRoom && this.difficultyTier >= 2) {
      const mobMult = this.difficultyTier === 3 ? 1.55 : 1.3;
      mites = Math.round(mites * mobMult);
      wisps = wisps > 0 ? Math.round(wisps * mobMult) : 0;
      if (this.difficultyTier === 3 && (brutes > 0 || waveNum >= 2)) {
        brutes += 1;
      }
    }

    for (let i = 0; i < mites; i++) queue.push('mite');
    for (let i = 0; i < wisps; i++) queue.push('wisp');
    for (let i = 0; i < brutes; i++) queue.push('brute');

    // Interleave slightly so waves feel rhythmic (seeded)
    for (let i = queue.length - 1; i > 0; i--) {
      const j = this.rng.int(i + 1);
      [queue[i], queue[j]] = [queue[j], queue[i]];
    }

    this.spawnQueue = queue;
    this.spawnTimer = Math.max(0.2, 0.28 - (act - 1) * 0.03);
  }

  private prepareBonusWave(depth: number, waveNum: number): void {
    this.wave = waveNum;
    const queue: EnemyKind[] = [];

    // Noticeably harder than Act 3 and ramps further with each bonus depth
    const mites = 14 + depth * 3 + (waveNum - 1) * 3;
    const wisps = 8 + depth * 2 + (waveNum === 3 ? 2 : 0);
    const brutes =
      waveNum === 1 ? 3 + depth : waveNum === 2 ? 4 + depth * 2 : 6 + depth * 2;

    for (let i = 0; i < mites; i++) queue.push('mite');
    for (let i = 0; i < wisps; i++) queue.push('wisp');
    for (let i = 0; i < brutes; i++) queue.push('brute');

    for (let i = queue.length - 1; i > 0; i--) {
      const j = this.rng.int(i + 1);
      [queue[i], queue[j]] = [queue[j], queue[i]];
    }

    this.spawnQueue = queue;
    this.spawnTimer = 0.18;
  }

  private spawnEnemy(kind: EnemyKind): void {
    const pad = 26;
    const side = this.rng.next();
    let x = this.arena.x + pad + this.rng.next() * (this.arena.w - pad * 2);
    let y = this.arena.y - 24;

    if (side < 0.72) {
      // Top arc
      y = this.arena.y - 22;
    } else if (side < 0.86) {
      // Left upper flank
      x = this.arena.x - 22;
      y = this.arena.y + this.rng.next() * (this.arena.h * 0.48);
    } else {
      // Right upper flank
      x = this.arena.x + this.arena.w + 22;
      y = this.arena.y + this.rng.next() * (this.arena.h * 0.48);
    }

    const act = getActForRoom(this.room);
    const hpScale = 1 + (this.room - 1) * 0.34 + (act - 1) * 0.45 + (this.wave - 1) * 0.14;
    const actDmgMult = 1 + (act - 1) * 0.22;
    const actSpeedMult = 1 + Math.min(0.45, (this.room - 1) * 0.032 + (act - 1) * 0.05);
    const bonusHpMult = this.isBonusRoom ? 1.48 + (this.bonusDepth - 1) * 0.75 : 1;
    const bonusSpeedMult = this.isBonusRoom ? 1.16 + (this.bonusDepth - 1) * 0.14 : 1;
    const bonusDmgMult = this.isBonusRoom ? 1.25 + (this.bonusDepth - 1) * 0.3 : 1;
    const bonusShardMult = this.isBonusRoom ? 1.5 + (this.bonusDepth - 1) * 0.5 : 1;
    const sectorHpMult =
      !this.isBonusRoom && !this.isBossRoom && this.sectorModifier === 'storm_surge' ? 1.25 : 1;
    const sectorSpeedMult =
      !this.isBonusRoom && !this.isBossRoom && this.sectorModifier === 'storm_surge' ? 1.15 : 1;

    let radius = 14;
    let baseHp = 34;
    let speed = 88 + this.rng.next() * 20;
    let damage = 11;
    let shardValue = 2;
    let scoreValue = 40;

    if (kind === 'wisp') {
      radius = 16;
      baseHp = 52;
      speed = 56 + this.rng.next() * 14;
      damage = 14;
      shardValue = 3;
      scoreValue = 75;
    } else if (kind === 'brute') {
      radius = 23;
      baseHp = 135;
      speed = 46 + this.rng.next() * 8;
      damage = 20;
      shardValue = 6;
      scoreValue = 160;
    }

    const maxHp = Math.round(baseHp * hpScale * bonusHpMult * sectorHpMult);

    this.enemies.push({
      id: this.nextEnemyId++,
      kind,
      x,
      y,
      vx: 0,
      vy: 0,
      radius,
      hp: maxHp,
      maxHp,
      speed: speed * actSpeedMult * bonusSpeedMult * sectorSpeedMult,
      damage: Math.round(damage * actDmgMult * bonusDmgMult),
      angle: this.rng.next() * Math.PI * 2,
      hitFlash: 0,
      stunTimer: 0,
      shootTimer: this.isBonusRoom
        ? Math.max(0.85, 1.4 - this.bonusDepth * 0.15) + this.rng.next() * 0.85
        : Math.max(1.25, 2.0 - (act - 1) * 0.28) + this.rng.next() * 1.2,
      telegraph: 0,
      shardValue: Math.round(shardValue * bonusShardMult),
      scoreValue: Math.round(scoreValue * (this.isBonusRoom ? 1.6 : 1)),
      animPhase: this.rng.next(),
      walkDist: 0,
      fireAnimTimer: 0,
    });
  }

  private rollTetherActiveEdges(exclude?: number[]): number[] {
    // Edge indices: 0 = top, 1 = bottom, 2 = left, 3 = right
    const options: number[][] = [
      [0, 3], // top + right
      [3, 1], // right + bottom
      [1, 2], // bottom + left
      [2, 0], // left + top
      [0],
      [1],
      [2],
      [3],
    ];
    const excludeKey = exclude ? [...exclude].sort().join(',') : '';
    const filtered = excludeKey
      ? options.filter((opt) => [...opt].sort().join(',') !== excludeKey)
      : options;
    const pool = filtered.length > 0 ? filtered : options;
    return [...pool[Math.floor(this.rng.next() * pool.length)]];
  }

  private spawnTetherEnemy(kind: 'mite' | 'wisp'): void {
    const pad = 24;
    const activeEdges = this.tetherActiveEdges.length > 0 ? this.tetherActiveEdges : [0, 3];
    const edge = activeEdges[Math.floor(this.rng.next() * activeEdges.length)];
    let x = this.arena.x + this.arena.w * 0.5;
    let y = this.arena.y - 22;

    if (edge === 0) {
      x = this.arena.x + pad + this.rng.next() * (this.arena.w - pad * 2);
      y = this.arena.y - 22;
    } else if (edge === 1) {
      x = this.arena.x + pad + this.rng.next() * (this.arena.w - pad * 2);
      y = this.arena.y + this.arena.h + 22;
    } else if (edge === 2) {
      x = this.arena.x - 22;
      y = this.arena.y + pad + this.rng.next() * (this.arena.h - pad * 2);
    } else {
      x = this.arena.x + this.arena.w + 22;
      y = this.arena.y + pad + this.rng.next() * (this.arena.h - pad * 2);
    }

    const act = getActForRoom(this.room);
    const hpScale = 1 + (this.room - 1) * 0.34 + (act - 1) * 0.45;
    const actDmgMult = 1 + (act - 1) * 0.22;
    const actSpeedMult = 1 + Math.min(0.45, (this.room - 1) * 0.032 + (act - 1) * 0.05);
    const bonusHpMult = this.isBonusRoom ? 1.48 + (this.bonusDepth - 1) * 0.75 : 1;
    const bonusSpeedMult = this.isBonusRoom ? 1.16 + (this.bonusDepth - 1) * 0.14 : 1;
    const bonusDmgMult = this.isBonusRoom ? 1.25 + (this.bonusDepth - 1) * 0.3 : 1;

    let radius = 14;
    let baseHp = 28;
    let speed = 104 + this.rng.next() * 20;
    let damage = 11;
    let shardValue = 1;
    let scoreValue = 40;

    if (kind === 'wisp') {
      radius = 16;
      baseHp = 44;
      speed = 70 + this.rng.next() * 14;
      damage = 14;
      shardValue = 2;
      scoreValue = 75;
    }

    const maxHp = Math.round(baseHp * hpScale * bonusHpMult);

    this.enemies.push({
      id: this.nextEnemyId++,
      kind,
      x,
      y,
      vx: 0,
      vy: 0,
      radius,
      hp: maxHp,
      maxHp,
      speed: speed * actSpeedMult * bonusSpeedMult * 1.28,
      damage: Math.round(damage * actDmgMult * bonusDmgMult),
      angle: this.rng.next() * Math.PI * 2,
      hitFlash: 0,
      stunTimer: 0,
      shootTimer:
        kind === 'wisp'
          ? Math.max(0.8, 1.35 - (act - 1) * 0.2) + this.rng.next() * 0.75
          : 2.0,
      telegraph: 0,
      shardValue,
      scoreValue,
      animPhase: this.rng.next(),
      walkDist: 0,
      fireAnimTimer: 0,
    });
  }

  private createAcquiredPerk(
    card: LootCard,
    unsecured: boolean,
    isStartingPerk = false
  ): AcquiredPerk {
    if (isStartingPerk) {
      const saved = this.meta.perkProgress[card.baseId];
      const startTier = saved ? saved.tier : rarityToPerkTier(card.rarity);
      const startXp = saved && startTier === saved.tier ? clampPerkXp(startTier, saved.xp) : 0;
      return {
        id: card.id,
        baseId: card.baseId,
        name: card.name,
        category: card.category,
        rarity: tierToRarity(startTier),
        summary: card.summary,
        classId: card.classId,
        unsecured: false,
        xp: startXp,
        stacks: getPerkTierStacks(startTier),
        startTier,
        isStartingPerk: true,
      };
    }

    // Crate, terminal, and supply cache perks are run-scoped modifiers exempt from XP leveling.
    const cardTier = rarityToPerkTier(card.rarity);
    return {
      id: card.id,
      baseId: card.baseId,
      name: card.name,
      category: card.category,
      rarity: tierToRarity(cardTier),
      summary: card.summary,
      classId: card.classId,
      unsecured,
      xp: 0,
      stacks: card.stacks ?? getPerkTierStacks(cardTier),
      startTier: cardTier,
    };
  }

  private awardPerkXp(amount: number): void {
    if (amount <= 0 || this.perks.length === 0) return;
    let leveledAny = false;

    for (const perk of this.perks) {
      // ONLY the perk selected on the Loadout screen gains XP during a run.
      if (!perk.isStartingPerk) continue;

      this.runStartingPerkXp = Math.round((this.runStartingPerkXp + amount) * 10000) / 10000;
      const saved = this.meta.perkProgress[perk.baseId];
      const baseTier: PerkTier = saved?.tier ?? getDefaultPerkTier(perk.baseId);
      const baseXp = saved ? saved.xp : 0;
      const curTier = rarityToPerkTier(perk.rarity);
      const res = advanceProgressionXp(baseTier, baseXp, this.runStartingPerkXp);

      if (getPerkTierRank(res.newTier) > getPerkTierRank(curTier)) {
        const curIdx = getPerkTierRank(curTier);
        const targetIdx = getPerkTierRank(res.newTier);
        for (let step = curIdx; step < targetIdx; step++) {
          const fromT = PERK_TIER_ORDER[step];
          const toT = PERK_TIER_ORDER[step + 1];
          if (!fromT || !toT) break;
          const prevCharges = this.stats.totemCharges;
          const prevEarthMax = this.stats.earthShieldMax;
          const prevHp = this.player.hp;
          const upgraded = applyPerkLevelUpDelta(
            perk.baseId,
            fromT,
            toT,
            this.stats,
            prevHp
          );
          this.stats = upgraded.stats;
          this.player.hp = Math.min(this.stats.maxHp, upgraded.hp);

          const gainedCharges = Math.max(0, this.stats.totemCharges - prevCharges);
          this.totemAvailableCharges = Math.min(
            this.stats.totemCharges,
            this.totemAvailableCharges + gainedCharges
          );
          const gainedEarth = Math.max(0, this.stats.earthShieldMax - prevEarthMax);
          this.earthShieldCharges = Math.min(
            this.stats.earthShieldMax,
            this.earthShieldCharges + gainedEarth
          );

          perk.leveledFromTier = perk.leveledFromTier ?? curTier;
          perk.rarity = tierToRarity(toT);
          perk.stacks = getPerkTierStacks(toT);
          if (upgraded.summary) {
            perk.summary = upgraded.summary;
          }
          leveledAny = true;

          const meta = PERK_TIER_META[toT];
          this.enqueueRewardCard({
            icon: 'sparkles',
            name: perk.name,
            color: meta.color,
            detail: `Tier Up · ${meta.label.toUpperCase()}`,
          });
        }
      }
      perk.xp = res.newXp;
    }

    if (leveledAny) {
      sound.playLootPick();
      this.emitHud();
    }
  }

  private awardWeaponXp(amount: number): void {
    if (amount <= 0 || !this.weapon) return;
    this.runWeaponXp = Math.round((this.runWeaponXp + amount) * 10000) / 10000;

    const saved = this.meta.weaponProgress[this.weapon.id];
    const baseTier: PerkTier = saved?.tier ?? getDefaultWeaponTier();
    const baseXp = saved?.xp ?? 0;
    const prevActiveTier = rarityToPerkTier(this.weapon.rarity);
    const next = advanceProgressionXp(baseTier, baseXp, this.runWeaponXp);
    this.weapon.xp = next.newXp;

    if (getPerkTierRank(next.newTier) > getPerkTierRank(prevActiveTier)) {
      const nextRarity = tierToRarity(next.newTier);
      this.weapon.rarity = nextRarity;
      this.weapon.powerMult = RARITY_POWER[nextRarity];
      const meta = PERK_TIER_META[next.newTier];
      this.enqueueRewardCard({
        icon: 'zap',
        name: this.weapon.name,
        color: meta.color,
        detail: `Tier Up · ${meta.label.toUpperCase()}`,
      });
      sound.playLootPick();
      this.emitHud();
    }
  }

  private getActiveSeasonalCoreTier(): PerkTier {
    const saved = this.meta.seasonalCore;
    return advanceProgressionXp(saved.tier, saved.xp, this.runSeasonalCoreXp).newTier;
  }

  private isBossOrPurgeActive(): boolean {
    if (this.isBossRoom || (this.boss !== null && this.boss.hp > 0)) return true;
    const map = this.sectorMap;
    if (!map) return false;
    if (map.purgeActive) return true;
    return map.rooms[map.currentRoomId]?.role === 'boss';
  }

  private getStabilizerMaxCharges(): number {
    const tier = this.getActiveSeasonalCoreTier();
    if (getPerkTierRank(tier) >= 3 && this.isBossOrPurgeActive()) {
      return 2;
    }
    return 1;
  }

  private resetStabilizerRunState(): void {
    this.stabilizerOvershield = 0;
    this.stabilizerOvershieldTimer = 0;
    this.stabilizerOverclockTimer = 0;
    this.stabilizerCooldownLeft = 0;
    this.stabilizerCheatDeathUsed = false;
    this.stabilizerCharges = this.getStabilizerMaxCharges();
  }

  private resetStabilizerForNewRoom(isBossRoom = false): void {
    const tier = this.getActiveSeasonalCoreTier();
    const maxCharges =
      getPerkTierRank(tier) >= 3 && (isBossRoom || this.isBossOrPurgeActive()) ? 2 : 1;
    this.stabilizerCharges = maxCharges;
    this.stabilizerCooldownLeft = 0;
  }

  private isTotemHealSuppressed(): boolean {
    return this.timeSincePlayerDamage < TOTEM_HEAL_TUNING.suppressAfterHitSec;
  }

  private flushDevTotemHealLog(roomLabel?: string): void {
    if (!import.meta.env.DEV) return;
    const log = this.devTotemHealLog;
    const hasActivity =
      log.tick > 0 ||
      log.burst > 0 ||
      log.overload > 0 ||
      log.other > 0 ||
      log.suppressedTicks > 0 ||
      log.timeInRingSec > 0.05;
    if (hasActivity) {
      const cap = getTotemHealRoomCap(this.stats.maxHp, this.isBossRoom);
      const label = roomLabel ?? (this.isBossRoom ? `Boss Room ${this.room}` : `Room ${this.room}`);
      console.groupCollapsed(`[TotemHeal] ${label} (cap ${cap.toFixed(1)} HP)`);
      console.table([
        {
          source: 'tick',
          hpHealed: Number(log.tick.toFixed(1)),
          suppressedTicks: log.suppressedTicks,
          timeInRingSec: Number(log.timeInRingSec.toFixed(2)),
        },
        { source: 'burst', hpHealed: Number(log.burst.toFixed(1)), suppressedTicks: '-', timeInRingSec: '-' },
        { source: 'overload', hpHealed: Number(log.overload.toFixed(1)), suppressedTicks: '-', timeInRingSec: '-' },
        { source: 'other', hpHealed: Number(log.other.toFixed(1)), suppressedTicks: '-', timeInRingSec: '-' },
        {
          source: 'total',
          hpHealed: Number((log.tick + log.burst + log.overload + log.other).toFixed(1)),
          suppressedTicks: log.suppressedTicks,
          timeInRingSec: Number(log.timeInRingSec.toFixed(2)),
        },
      ]);
      console.groupEnd();
    }
    log.tick = 0;
    log.burst = 0;
    log.overload = 0;
    log.other = 0;
    log.suppressedTicks = 0;
    log.timeInRingSec = 0;
  }

  private resetTotemHealRoomState(flushPrev: boolean, prevRoomLabel?: string): void {
    if (flushPrev) {
      this.flushDevTotemHealLog(prevRoomLabel);
    } else {
      this.devTotemHealLog.tick = 0;
      this.devTotemHealLog.burst = 0;
      this.devTotemHealLog.overload = 0;
      this.devTotemHealLog.other = 0;
      this.devTotemHealLog.suppressedTicks = 0;
      this.devTotemHealLog.timeInRingSec = 0;
    }
    this.totemHealThisRoom = 0;
    this.totemSpentShownThisRoom = false;
    this.timeSincePlayerDamage = TOTEM_HEAL_TUNING.suppressAfterHitSec;
  }

  private primeStabilizerForMajorEncounter(): void {
    const tier = this.getActiveSeasonalCoreTier();
    if (getPerkTierRank(tier) >= 3) {
      const maxCharges = this.getStabilizerMaxCharges();
      this.stabilizerCharges = Math.max(this.stabilizerCharges, maxCharges);
      if (this.stabilizerCharges >= maxCharges) {
        this.stabilizerCooldownLeft = 0;
      }
    }
  }

  private awardSeasonalCoreXp(amount: number): void {
    if (amount <= 0) return;
    const prevTier = this.getActiveSeasonalCoreTier();
    this.runSeasonalCoreXp = Math.round((this.runSeasonalCoreXp + amount) * 10000) / 10000;
    const nextTier = this.getActiveSeasonalCoreTier();

    if (getPerkTierRank(nextTier) > getPerkTierRank(prevTier)) {
      const meta = PERK_TIER_META[nextTier];
      if (getPerkTierRank(nextTier) >= 3 && this.isBossOrPurgeActive()) {
        this.stabilizerCharges = Math.max(this.stabilizerCharges, this.getStabilizerMaxCharges());
        if (this.stabilizerCharges >= this.getStabilizerMaxCharges()) {
          this.stabilizerCooldownLeft = 0;
        }
      }
      this.enqueueRewardCard({
        icon: 'shield',
        name: 'Stabilizer',
        color: meta.color,
        detail: `Tier Up · ${meta.label.toUpperCase()}`,
      });
      sound.playLootPick();
      this.emitHud();
    }
  }

  private shaveStabilizerCooldown(seconds: number): void {
    if (seconds <= 0) return;
    const rank = getPerkTierRank(this.getActiveSeasonalCoreTier());
    if (rank < 1) return;
    const maxCharges = this.getStabilizerMaxCharges();
    if (this.stabilizerCharges >= maxCharges || this.stabilizerCooldownLeft <= 0) return;
    this.stabilizerCooldownLeft = Math.max(0, this.stabilizerCooldownLeft - seconds);
    if (this.stabilizerCooldownLeft <= 0) {
      this.stabilizerCharges = Math.min(maxCharges, this.stabilizerCharges + 1);
      this.stabilizerCooldownLeft = this.stabilizerCharges < maxCharges ? 20 : 0;
    }
  }

  private triggerStasisPulse(isCheatDeath: boolean): void {
    const rank = getPerkTierRank(this.getActiveSeasonalCoreTier());
    if (!isCheatDeath) {
      this.stabilizerCharges = Math.max(0, this.stabilizerCharges - 1);
      if (rank >= 1 && this.stabilizerCharges < this.getStabilizerMaxCharges() && this.stabilizerCooldownLeft <= 0) {
        this.stabilizerCooldownLeft = 20;
      }
    }

    // Both normal Stasis Pulse and Emergency Override span the whole room
    const pulseRadius = Math.max(this.arena.w, this.arena.h) * 1.1;
    const shieldAmount = rank >= 1 ? 26 : 18;
    const shieldDuration = rank >= 1 ? 4.5 : 3.0;
    this.stabilizerOvershield = Math.max(this.stabilizerOvershield, shieldAmount);
    this.stabilizerOvershieldTimer = Math.max(this.stabilizerOvershieldTimer, shieldDuration);

    if (rank >= 2) {
      this.stabilizerOverclockTimer = Math.max(this.stabilizerOverclockTimer, 3.5);
    }

    const primaryColor = isCheatDeath ? '#C4B5FD' : '#3FE0E0';
    const reducedMotion = this.arenaRenderer.getReducedMotion();

    if (isCheatDeath) {
      // Snapshot cleared enemy projectiles so they hang frozen briefly, then shatter while player stays free
      this.stasisFrozenProjectiles = [];
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const proj = this.projectiles[i];
        if (!proj.isEnemy) continue;
        this.stasisFrozenProjectiles.push({ x: proj.x, y: proj.y, color: proj.color });
        this.projectiles.splice(i, 1);
      }

      this.stasisCenterX = this.player.x;
      this.stasisCenterY = this.player.y;
      this.stasisPulseRadius = pulseRadius;
      // Do NOT lock the player simulation: dramatic veil/ring/clock dissolve plays live while enemies freeze
      this.stasisLeadFramesLeft = 0;
      this.stasisFreezeTimer = 0;
      this.stasisFreezeElapsed = 0;
      this.stasisFlashFrames = 1;
      this.stasisVeilDissolveTimer = reducedMotion ? 0 : STASIS_FREEZE_TUNING.veilDissolveSec;
      this.stasisSweepAfterRelease = reducedMotion ? 0 : STASIS_FREEZE_TUNING.releaseSec;
      this.stasisFrozenProjTimer = reducedMotion ? 0 : STASIS_FREEZE_TUNING.freezeSec;
      if (reducedMotion) {
        this.stasisFrozenProjectiles = [];
      }
      this.stasisRings.push({
        x: this.player.x,
        y: this.player.y,
        maxRadius: pulseRadius,
        elapsed: 0,
        duration: STASIS_FREEZE_TUNING.releaseSec,
        isCheatDeath: true,
        cracksDuration: reducedMotion ? 0 : 0.4,
      });
      this.stasisOverrideTextTimer = STASIS_FREEZE_TUNING.textSec;
      this.stasisOverrideTextX = this.player.x;
      this.stasisOverrideTextY = this.player.y - 44;
      sound.playStasisFreeze(STASIS_FREEZE_TUNING.freezeSec);
      this.triggerGamepadVibrate(220, 0.65, 0.45);
    } else {
      // Normal Stasis Pulse: full-room cyan ring + clear all room enemy projectiles + enemy/boss freeze
      this.stasisRings.push({
        x: this.player.x,
        y: this.player.y,
        maxRadius: pulseRadius,
        elapsed: 0,
        duration: STASIS_FREEZE_TUNING.releaseSec * 0.75,
        isCheatDeath: false,
        cracksDuration: 0,
      });
      this.spawnBurst(this.player.x, this.player.y, primaryColor, 18, 210);
      this.spawnBurst(this.player.x, this.player.y, '#ECE6D4', 8, 150);
      sound.playTotemDeploy();
      this.triggerGamepadVibrate(110, 0.65, 0.45);

      this.floatingTexts.push({
        x: this.player.x,
        y: this.player.y - 42,
        vy: -40,
        text: 'STASIS PULSE',
        life: 0.95,
        maxLife: 0.95,
        color: primaryColor,
        scale: 0.98,
      });

      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const proj = this.projectiles[i];
        if (!proj.isEnemy) continue;
        this.spawnStasisShatterShards(proj.x, proj.y, primaryColor, reducedMotion ? 0 : 4);
        this.projectiles.splice(i, 1);
      }
    }

    const knockDist = isCheatDeath ? 92 : 58;
    for (const e of this.enemies) {
      if (e.hp <= 0) continue;
      const dx = e.x - this.player.x;
      const dy = e.y - this.player.y;
      const dist = Math.hypot(dx, dy) || 1;
      e.x += (dx / dist) * knockDist;
      e.y += (dy / dist) * knockDist;
      const pad = e.radius + 6;
      e.x = Math.max(this.arena.x + pad, Math.min(this.arena.x + this.arena.w - pad, e.x));
      e.y = Math.max(this.arena.y + pad, Math.min(this.arena.y + this.arena.h - pad, e.y));
      e.vx = 0;
      e.vy = 0;
      this.stasisEnemyFreezeTimers.set(
        e.id,
        Math.max(this.stasisEnemyFreezeTimers.get(e.id) ?? 0, STASIS_FREEZE_TUNING.enemyFreezeSec)
      );
      this.stasisEnemyFlashTimers.set(e.id, 0.14);
      if (rank >= 3) {
        e.fracturedTimer = Math.max(e.fracturedTimer ?? 0, 4.0);
      }
    }

    if (this.boss && this.boss.hp > 0) {
      this.stasisBossFreezeTimer = Math.max(
        this.stasisBossFreezeTimer,
        STASIS_FREEZE_TUNING.bossFreezeSec
      );
      if (rank >= 3) {
        this.boss.fracturedTimer = Math.max(this.boss.fracturedTimer ?? 0, 4.0);
      }
    }
  }

  private spawnStasisShatterShards(x: number, y: number, color: string, count: number): void {
    for (let i = 0; i < count; i++) {
      const ang = (i / Math.max(1, count)) * Math.PI * 2 + 0.35;
      const spd = 75 + (i % 2) * 55;
      this.stasisShatterShards.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0.28,
        maxLife: 0.28,
        color: i % 2 === 0 ? color : '#ECE6D4',
      });
    }
  }

  private hasActiveSynergy(id: SynergyId): boolean {
    return hasSynergy(
      this.perks.map((p) => p.baseId),
      id
    );
  }

  public applyLootAndContinue(card: LootCard): void {
    sound.unlock();
    sound.playLootPick();

    const prevSynergyIds = new Set(
      getActiveSynergies(this.perks.map((p) => p.baseId)).map((s) => s.id)
    );
    const prevCharges = this.stats.totemCharges;
    const prevEarthMax = this.stats.earthShieldMax;
    const updated = card.apply(this.stats, this.player.hp);
    this.stats = updated.stats;
    this.player.hp = Math.min(this.stats.maxHp, updated.hp);

    // Grant any newly unlocked totem charges immediately
    const gainedCharges = Math.max(0, this.stats.totemCharges - prevCharges);
    this.totemAvailableCharges = Math.min(
      this.stats.totemCharges,
      this.totemAvailableCharges + gainedCharges
    );

    // Grant any newly unlocked Earth Shield charges immediately
    const gainedEarth = Math.max(0, this.stats.earthShieldMax - prevEarthMax);
    this.earthShieldCharges = Math.min(
      this.stats.earthShieldMax,
      this.earthShieldCharges + gainedEarth
    );

    const isUnsecured =
      card.unsecured ?? !isPerkSecured(card.baseId, card.rarity, this.meta.unlockedPerkKeys);
    const existingOwned = this.perks.find((p) => !p.isStartingPerk && p.baseId === card.baseId);
    if (existingOwned) {
      const prevTier = rarityToPerkTier(existingOwned.rarity);
      const nextTier = rarityToPerkTier(card.rarity);
      existingOwned.leveledFromTier = existingOwned.leveledFromTier ?? prevTier;
      existingOwned.rarity = card.rarity;
      existingOwned.summary = card.summary;
      existingOwned.stacks = card.stacks ?? getPerkTierStacks(nextTier);
      existingOwned.unsecured = Boolean(existingOwned.unsecured || isUnsecured);
    } else {
      this.perks.push(this.createAcquiredPerk(card, isUnsecured));
    }

    const newlyActivatedSynergy = getActiveSynergies(
      this.perks.map((p) => p.baseId)
    ).find((syn) => !prevSynergyIds.has(syn.id));

    // Give a small celebratory spark burst around the hero
    const tierMeta = PERK_TIER_META[rarityToPerkTier(card.rarity)];
    this.spawnBurst(this.player.x, this.player.y, tierMeta.color, 20, 200);
    this.shockwaves.push({
      x: this.player.x,
      y: this.player.y,
      radius: 12,
      maxRadius: 120,
      life: 0.45,
      maxLife: 0.45,
      color: newlyActivatedSynergy ? newlyActivatedSynergy.color : tierMeta.color,
      lineWidth: 2.5,
    });
    const tierLabel = tierMeta.label.toUpperCase();
    const stacks = card.stacks ?? getPerkTierStacks(rarityToPerkTier(card.rarity));
    this.enqueueRewardCard({
      icon: this.sectorLootSource === 'terminal' ? 'zap' : this.sectorLootSource === 'crate' || this.sectorLootSource === 'trap_crate' ? 'package' : 'sparkles',
      name: card.name,
      color: tierMeta.color,
      detail: existingOwned
        ? `Upgraded · ${tierLabel} (x${stacks})`
        : `${tierLabel} · ${card.summary}`,
    });
    if (newlyActivatedSynergy) {
      sound.playSynergyUnlock();
      this.spawnBurst(this.player.x, this.player.y, newlyActivatedSynergy.color, 18, 220);
      this.enqueueRewardCard({
        icon: 'sparkles',
        name: `Synergy: ${newlyActivatedSynergy.name}`,
        color: newlyActivatedSynergy.color,
        detail: newlyActivatedSynergy.toast,
      });
    }

    if (this.sectorLootSource !== null) {
      this.sectorLootSource = null;
      this.isWindfallBonus = false;
      this.lootRerollsLeft = 0;
      this.savedLootOffers = [];
      this.lootIsBoss = false;
      this.player.invulnTimer = Math.max(this.player.invulnTimer, 0.5);
      // Guarantee a fair safe window after closing a Data Crate / Terminal popup
      this.powerSurgeZones = [];
      for (const a of this.arcAnomalies) {
        if (a.phase === 'telegraph' || a.phase === 'surge') {
          a.phase = 'cooldown';
          a.duration = 2.25;
          a.timer = 2.25;
          a.trail = [];
          a.dampened = false;
        } else if (a.phase === 'idle' && a.timer < 1.1) {
          a.timer = 1.1;
        }
      }
      this.phase = 'playing';
      this.lastTime = performance.now();
      if (this.isTutorialRun) {
        this.unlockTutorialRoom(1);
        this.emitHud();
        return;
      }
      this.persistRunSnapshot('playing');
      this.emitHud();
      return;
    }

    // Brokers Rank 5 Windfall: if triggered, award a bonus loot card before entering next room
    if (this.pendingWindfall) {
      this.pendingWindfall = false;
      this.openLootChoices(false, true);
      return;
    }
    this.isWindfallBonus = false;
    this.lootRerollsLeft = 0;
    this.savedLootOffers = [];
    const wasBossReward = this.lootIsBoss;
    this.lootIsBoss = false;

    // Wardens trait: heal a small amount between rooms (+ Bastion Mend bonus)
    const betweenRoomHeal =
      (this.factionId === 'wardens' ? 14 : 0) + this.stats.roomClearHeal;
    if (betweenRoomHeal > 0) {
      this.healPlayer(betweenRoomHeal);
    }

    // Carry momentum smoothly into the next room
    if (this.totemAvailableCharges < this.stats.totemCharges) {
      this.totemCooldownLeft = Math.max(0, this.totemCooldownLeft - 4);
      if (this.totemCooldownLeft <= 0) {
        this.totemAvailableCharges += 1;
        this.totemCooldownLeft =
          this.totemAvailableCharges < this.stats.totemCharges ? this.stats.totemCooldown : 0;
      }
    } else {
      this.totemCooldownLeft = 0;
    }

    const nextRoom = this.room + 1;
    if (!wasBossReward && !isBossRoomNumber(nextRoom)) {
      const hpRatio = this.player.hp / Math.max(1, this.stats.maxHp);
      if (hpRatio < 0.6) {
        this.sectorVolatileOption = 'mender';
      } else if (hpRatio < 0.85 && this.rng.next() < 0.25) {
        this.sectorVolatileOption = 'mender';
      } else {
        this.sectorVolatileOption = 'storm_surge';
      }
      this.phase = 'sector_choice';
      this.persistRunSnapshot('sector_choice');
      this.emitHud();
      return;
    }

    this.sectorModifier = 'standard';
    this.player.invulnTimer = 0.7;
    this.phase = 'playing';
    this.startRoom(nextRoom);
    this.emitHud();
  }

  public selectSectorAndEnter(choice: SectorModifier): void {
    sound.unlock();
    if (this.phase !== 'sector_choice') return;
    sound.playLootPick();

    const validChoice: SectorModifier =
      choice === this.sectorVolatileOption ? choice : 'standard';
    this.sectorModifier = validChoice;

    if (validChoice === 'mender') {
      const healAmt = Math.max(1, Math.round(this.stats.maxHp * 0.25));
      this.healPlayer(healAmt);
      this.shockwaves.push({
        x: this.player.x,
        y: this.player.y,
        radius: 10,
        maxRadius: 110,
        life: 0.45,
        maxLife: 0.45,
        color: '#34d399',
        lineWidth: 2.6,
      });
    } else if (validChoice === 'storm_surge') {
      this.spawnBurst(this.player.x, this.player.y, '#f59e0b', 18, 190);
    }

    this.player.invulnTimer = 0.7;
    this.phase = 'playing';
    this.lastTime = performance.now();
    this.startRoom(this.room + 1);
    this.emitHud();
  }

  public togglePause(): void {
    if (this.tutorialToHubFadePhase !== 'none') return;
    if (this.phase === 'playing') {
      this.phase = 'paused';
      this.activePointerId = null;
      this.persistCurrentRunState();
      this.emitHud();
    } else if (this.phase === 'paused') {
      this.phase = 'playing';
      this.lastTime = performance.now();
      this.emitHud();
    }
  }

  public returnToTitle(): void {
    this.activeContract = null;
    this.sectorMap = null;
    this.sectorLootSource = null;
    this.overclockBuff = null;
    this.corruptedAnomaly = null;
    this.pendingCorruptedAnomaly = null;
    this.clearAnomalyHazards();
    this.bossPromptActive = false;
    this.bossPromptFromRoomId = null;
    this.bossPromptExitDir = null;
    this.sectorRoomEnemies.clear();
    this.sectorRoomShards.clear();
    this.updateArenaBounds();
    this.clearEntities();
    this.centerPlayer();
    if (this.menuOrigin === 'hub') {
      this.enterHub(true);
      return;
    }
    this.factionId = this.meta.selectedFactionId;
    this.classId = this.meta.selectedClassId;
    this.ensurePendingWeaponCache();
    this.phase = 'title';
    this.emitHud();
  }

  public extractRun(): void {
    sound.unlock();
    if (this.phase !== 'extraction') return;
    sound.playBossSummon();

    this.clearEntities();
    this.spawnQueue = [];
    this.isBossRoom = false;
    this.boss = null;

    this.isExtracting = true;
    if (this.sectorMap) {
      unlockAllSectorDoors(this.sectorMap);
    }
    this.tetherProgress = 0;
    this.tetherSpawnTimer = 0.65;
    this.tetherSpawnCount = 0;
    this.tetherActiveEdges = this.rollTetherActiveEdges();
    this.tetherBreachTimer = TETHER_BREACH_ROTATE_INTERVAL;
    this.tetherEdgeGlowTimer = TETHER_EDGE_WARNING_DURATION;
    this.tetherMilestonesTriggered = [false, false, false];
    this.player.invulnTimer = 0.85;
    this.clampPlayer();
    this.phase = 'playing';
    this.lastTime = performance.now();

    const cx = this.arena.x + this.arena.w * 0.5;
    const cy = this.arena.y + this.arena.h * 0.5;
    this.shockwaves.push({
      x: cx,
      y: cy,
      radius: 12,
      maxRadius: TETHER_RING_RADIUS * 1.25,
      life: 0.45,
      maxLife: 0.45,
      color: '#34d399',
      lineWidth: 3,
    });
    this.spawnBurst(cx, cy, '#34d399', 22, 190);
    this.showBanner('TETHER SURGE', 'Hold center ring · 8.0s extraction', 1.9);
    this.persistRunSnapshot('playing');
    this.emitHud();
  }

  public emergencyExtract(): void {
    sound.unlock();
    if (
      this.phase !== 'loot' ||
      this.room < 2 ||
      this.lootIsBoss ||
      this.isWindfallBonus ||
      !this.bailoutAvailable
    ) {
      return;
    }
    this.bailoutAvailable = false;
    this.completeExtraction(0.6, 0.7);
  }

  private completeExtraction(shardMult?: number, repMult?: number): void {
    sound.playBossDefeat();
    const unsecuredCount = this.perks.filter((p) => p.unsecured).length;
    if (unsecuredCount >= 2) {
      this.trackContractProgress('carry_unsecured_perks', 2);
    }

    const greedMult = getExtractionGreedMultiplier(
      getActForRoom(this.room),
      this.isBonusRoom,
      this.bonusDepth
    );
    const contractCompleted = Boolean(this.activeContract && this.activeContract.completed);
    const contractShardBonus = contractCompleted ? 1.25 : 1.0;
    const contractRepBonus = contractCompleted ? 35 : 0;

    if (this.isBonusRoom || this.bonusDepth > 0) {
      this.unlockDifficultyProgression('endless_extract');
    } else if (this.bossDefeatedThisRun && getActForRoom(this.room) >= 3) {
      this.unlockDifficultyProgression('boss3_clear');
    }

    const diffXpMult = this.getDifficultyXpMultiplier();
    const diffRewardMult = this.getDifficultyRewardMultiplier();
    const effectiveShardMult = (shardMult ?? greedMult) * contractShardBonus * diffRewardMult;
    const effectiveRepMult = (repMult ?? greedMult) * diffRewardMult;

    const finalShards = Math.round(this.shards * effectiveShardMult);
    this.extractedShards = finalShards;
    this.meta.bankedShards += finalShards;

    // Permanently award post-exfil XP (combat + extraction clear bonus) using PROGRESSION_XP_CURVE.
    // Wiped runs never reach completeExtraction, so partial XP and in-run discoveries are lost on desync.
    const isEmergencyBailout = shardMult !== undefined || repMult !== undefined;
    const exfilBonusXp = calculateExfilBonusXp({
      act: getActForRoom(this.room),
      bossDefeated: this.bossDefeatedThisRun,
      isEmergencyBailout,
    });



    // Alt Catch-Up XP (+35%) applies to all non-Exotic gear once the player has reached Exotic
    // on at least one weapon/perk or already mastered a class on a prior clear.
    const priorMasteredClasses = this.meta.masteredClasses.filter(
      (id) => id !== this.newlyMasteredClassThisRun
    );
    const catchUpUnlocked = isAltCatchUpUnlocked({
      weaponProgress: this.meta.weaponProgress,
      perkProgress: this.meta.perkProgress,
      masteredClasses: priorMasteredClasses,
    });

    let newlySecured = 0;
    const newlyUnlocked: AcquiredPerk[] = [];
    const exfilSummary: PostExfilProgressItem[] = [];
    const keySet = new Set(this.meta.unlockedPerkKeys);
    const nextProgress = { ...this.meta.perkProgress };

    for (const perk of this.perks) {
      const prev = nextProgress[perk.baseId];

      // ONLY the Loadout Starting Perk earns & commits permanent XP + tier upgrades.
      if (perk.isStartingPerk) {
        const baseTier = prev?.tier ?? getDefaultPerkTier(perk.baseId);
        const baseXp = prev?.xp ?? 0;
        const combatXp = this.runStartingPerkXp;
        const baseTotalXp = combatXp + exfilBonusXp;
        const { multiplier: perkCatchUpMult, bonusPct: perkCatchUpPct } = getAltCatchUpXpMultiplier({
          itemTier: baseTier,
          catchUpUnlocked,
        });
        const totalAwarded = Math.round(baseTotalXp * perkCatchUpMult * diffXpMult * 10000) / 10000;
        const committed = advanceProgressionXp(baseTier, baseXp, totalAwarded);

        nextProgress[perk.baseId] = { tier: committed.newTier, xp: committed.newXp };
        keySet.add(perkUnlockKey(perk.baseId, tierToRarity(committed.newTier)));

        perk.rarity = tierToRarity(committed.newTier);
        perk.stacks = getPerkTierStacks(committed.newTier);
        perk.xp = committed.newXp;
        perk.unsecured = false;

        if (!prev || committed.leveledUp) {
          newlySecured += 1;
          newlyUnlocked.push({
            ...perk,
            leveledFromTier: committed.leveledUp ? committed.prevTier : undefined,
          });
        }

        const prevMeta = PROGRESSION_XP_CURVE[committed.prevTier];
        const nextMeta = PROGRESSION_XP_CURVE[committed.newTier];
        const remainingLabel =
          committed.remainingXpToNext === null
            ? 'MAX (Exotic)'
            : `${committed.remainingXpToNext} XP to ${PROGRESSION_XP_CURVE[committed.nextTier!]?.label ?? 'Next'}`;
        console.log(
          `[Exfil XP] Perk "${perk.name}" | baseXp=${baseTotalXp} (combat=${combatXp}, exfil=${exfilBonusXp}) | multipliers: catchUp=${perkCatchUpMult}x (+${perkCatchUpPct}%), seasonal=1x (none), other=${isEmergencyBailout ? `emergencyBailout=${PROGRESSION_XP_AWARDS.emergencyBailoutMultiplier}x(exfilOnly)` : '1x (none)'} | finalXp=${committed.xpAwarded} | ${prevMeta.label} (${committed.prevXp}/${prevMeta.xpToNext ?? 'MAX'}) -> ${nextMeta.label} (${committed.newXp}/${committed.nextTierXpRequired ?? 'MAX'}, ${remainingLabel})`
        );

        exfilSummary.push({
          kind: 'perk',
          id: perk.baseId,
          name: perk.name,
          prevTier: committed.prevTier,
          prevXp: committed.prevXp,
          prevCumulativeXp: committed.prevCumulativeXp,
          xpAwarded: committed.xpAwarded,
          combatXp,
          exfilBonusXp,
          catchUpBonusPct: perkCatchUpPct,
          newTier: committed.newTier,
          newXp: committed.newXp,
          newCumulativeXp: committed.newCumulativeXp,
          xpRequiredForNext: committed.nextTierXpRequired,
          remainingXpToNext: committed.remainingXpToNext,
          leveledUp: committed.leveledUp,
        });
        continue;
      }

      // Newly discovered crate/terminal perks unlock in the Loadout pool at their base tier (Gray, 0 XP).
      // Already-discovered perks are NEVER leveled up from mid-run crate/terminal drops.
      if (!prev) {
        const unlockTier = getDefaultPerkTier(perk.baseId);
        nextProgress[perk.baseId] = { tier: unlockTier, xp: 0 };
        keySet.add(perkUnlockKey(perk.baseId, tierToRarity(unlockTier)));
        newlySecured += 1;
        newlyUnlocked.push({
          ...perk,
          rarity: tierToRarity(unlockTier),
          stacks: getPerkTierStacks(unlockTier),
          unsecured: false,
          xp: 0,
          leveledFromTier: undefined,
        });
      }
      perk.unsecured = false;
    }

    this.securedCountThisRun = newlySecured;
    this.newlyUnlockedPerks = newlyUnlocked;
    this.meta.perkProgress = nextProgress;
    this.meta.unlockedPerkKeys = Array.from(keySet);

    if (this.weapon) {
      const prev = this.meta.weaponProgress[this.weapon.id];
      const baseTier: PerkTier = prev?.tier ?? getDefaultWeaponTier();
      const baseXp = prev?.xp ?? 0;
      const combatXp = this.runWeaponXp;
      const baseTotalXp = combatXp + exfilBonusXp;
      const { multiplier: weaponCatchUpMult, bonusPct: weaponCatchUpPct } = getAltCatchUpXpMultiplier({
        itemTier: baseTier,
        catchUpUnlocked,
      });
      const totalAwarded = Math.round(baseTotalXp * weaponCatchUpMult * diffXpMult * 10000) / 10000;
      const committed = advanceProgressionXp(baseTier, baseXp, totalAwarded);

      this.meta.weaponProgress = {
        ...this.meta.weaponProgress,
        [this.weapon.id]: { tier: committed.newTier, xp: committed.newXp },
      };

      const prevMeta = PROGRESSION_XP_CURVE[committed.prevTier];
      const nextMeta = PROGRESSION_XP_CURVE[committed.newTier];
      const remainingLabel =
        committed.remainingXpToNext === null
          ? 'MAX (Exotic)'
          : `${committed.remainingXpToNext} XP to ${PROGRESSION_XP_CURVE[committed.nextTier!]?.label ?? 'Next'}`;
      console.log(
        `[Exfil XP] Weapon "${this.weapon.name}" | baseXp=${baseTotalXp} (combat=${combatXp}, exfil=${exfilBonusXp}) | multipliers: catchUp=${weaponCatchUpMult}x (+${weaponCatchUpPct}%), seasonal=1x (none), other=${isEmergencyBailout ? `emergencyBailout=${PROGRESSION_XP_AWARDS.emergencyBailoutMultiplier}x(exfilOnly)` : '1x (none)'} | finalXp=${committed.xpAwarded} | ${prevMeta.label} (${committed.prevXp}/${prevMeta.xpToNext ?? 'MAX'}) -> ${nextMeta.label} (${committed.newXp}/${committed.nextTierXpRequired ?? 'MAX'}, ${remainingLabel})`
      );

      exfilSummary.push({
        kind: 'weapon',
        id: this.weapon.id,
        name: this.weapon.name,
        isFactionWeapon: Boolean(this.weapon.factionId),
        prevTier: committed.prevTier,
        prevXp: committed.prevXp,
        prevCumulativeXp: committed.prevCumulativeXp,
        xpAwarded: committed.xpAwarded,
        combatXp,
        exfilBonusXp,
        catchUpBonusPct: weaponCatchUpPct,
        newTier: committed.newTier,
        newXp: committed.newXp,
        newCumulativeXp: committed.newCumulativeXp,
        xpRequiredForNext: committed.nextTierXpRequired,
        remainingXpToNext: committed.remainingXpToNext,
        leveledUp: committed.leveledUp,
      });
    }

    {
      const prevCore = this.meta.seasonalCore;
      const baseTier: PerkTier = prevCore.tier;
      const baseXp = prevCore.xp;
      const combatXp = this.runSeasonalCoreXp;
      const baseTotalXp = combatXp + exfilBonusXp;
      const { multiplier: coreCatchUpMult, bonusPct: coreCatchUpPct } = getAltCatchUpXpMultiplier({
        itemTier: baseTier,
        catchUpUnlocked,
      });
      const totalAwarded = Math.round(baseTotalXp * coreCatchUpMult * diffXpMult * 10000) / 10000;
      const committed = advanceProgressionXp(baseTier, baseXp, totalAwarded);

      this.meta.seasonalCore = {
        id: prevCore.id || SEASONAL_CORE_ID,
        tier: committed.newTier,
        xp: committed.newXp,
      };

      const prevMeta = PROGRESSION_XP_CURVE[committed.prevTier];
      const nextMeta = PROGRESSION_XP_CURVE[committed.newTier];
      const remainingLabel =
        committed.remainingXpToNext === null
          ? 'MAX (Exotic)'
          : `${committed.remainingXpToNext} XP to ${PROGRESSION_XP_CURVE[committed.nextTier!]?.label ?? 'Next'}`;
      console.log(
        `[Exfil XP] Core "${ORPHANED_STABILIZER_DEF.name}" | baseXp=${baseTotalXp} (combat=${combatXp}, exfil=${exfilBonusXp}) | multipliers: catchUp=${coreCatchUpMult}x (+${coreCatchUpPct}%), seasonal=1x (none), other=${isEmergencyBailout ? `emergencyBailout=${PROGRESSION_XP_AWARDS.emergencyBailoutMultiplier}x(exfilOnly)` : '1x (none)'} | finalXp=${committed.xpAwarded} | ${prevMeta.label} (${committed.prevXp}/${prevMeta.xpToNext ?? 'MAX'}) -> ${nextMeta.label} (${committed.newXp}/${committed.nextTierXpRequired ?? 'MAX'}, ${remainingLabel})`
      );

      exfilSummary.push({
        kind: 'core',
        id: this.meta.seasonalCore.id,
        name: ORPHANED_STABILIZER_DEF.name,
        prevTier: committed.prevTier,
        prevXp: committed.prevXp,
        prevCumulativeXp: committed.prevCumulativeXp,
        xpAwarded: committed.xpAwarded,
        combatXp,
        exfilBonusXp,
        catchUpBonusPct: coreCatchUpPct,
        newTier: committed.newTier,
        newXp: committed.newXp,
        newCumulativeXp: committed.newCumulativeXp,
        xpRequiredForNext: committed.nextTierXpRequired,
        remainingXpToNext: committed.remainingXpToNext,
        leveledUp: committed.leveledUp,
      });
    }

    this.postExfilProgress = exfilSummary;
    this.runStartingPerkXp = 0;
    this.runWeaponXp = 0;
    this.runSeasonalCoreXp = 0;
    this.resetStabilizerRunState();
    this.awardRunRep(true, effectiveRepMult, contractRepBonus);
    this.meta.pendingWeaponCache = null;

    const wasTutorialRun = this.isTutorialRun;
    if (wasTutorialRun) {
      this.meta.onboardingStep = 'hub_intro';
      this.meta.onboardingVisitedFactions = [];
      this.meta.onboardingUsedHubObjects = [];
      this.hubState.usedHubObjects = [];
      this.hubState.visitedFactions = [];
      this.resetTutorialState();
    }

    saveMetaProgress(this.meta);
    this.clearRunSnapshot();

    if (wasTutorialRun) {
      this.isExtracting = false;
      this.tutorialToHubFadePhase = 'out';
      this.tutorialToHubFadeTimer = 0;
      this.tutorialToHubFadeAlpha = 0.25;
      this.keys.clear();
      this.isMouseDown = false;
      this.activePointerId = null;
      this.joystickX = 0;
      this.joystickY = 0;
      this.gamepadMoveX = 0;
      this.gamepadMoveY = 0;
      this.gamepadWasInMenu = true;
      this.gamepadMenuWaitRelease = true;
      this.bannerText = null;
      this.bannerSub = null;
      this.bannerTimer = 0;
      this.spawnBurst(this.player.x, this.player.y, '#34d399', 26, 230);
      this.spawnBurst(this.player.x, this.player.y, '#22d3ee', 20, 200);
      this.emitHud();
      return;
    }

    this.sectorMap = null;
    this.bossPromptActive = false;
    this.bossPromptFromRoomId = null;
    this.bossPromptExitDir = null;
    this.sectorRoomEnemies.clear();
    this.sectorRoomShards.clear();
    this.updateArenaBounds();
    this.clearEntities();
    this.spawnQueue = [];
    this.savedLootOffers = [];
    this.lootIsBoss = false;
    this.insuranceActive = false;
    this.supplyApplied = false;
    this.bailoutAvailable = false;
    this.reviveAvailable = false;
    this.insuredPerk = null;
    this.weapon = null;
    this.overclockBuff = null;
    this.corruptedAnomaly = null;
    this.pendingCorruptedAnomaly = null;
    this.clearAnomalyHazards();
    this.beamActive = false;
    this.beamTarget = null;
    this.beamSplitTargets = [];
    this.spawnBurst(this.player.x, this.player.y, '#34d399', 26, 230);
    this.spawnBurst(this.player.x, this.player.y, '#22d3ee', 20, 200);
    this.phase = 'extracted';
    this.activePointerId = null;
    this.emitHud();
  }

  private finishTutorialToHubTransition(): void {
    this.tutorialToHubFadePhase = 'none';
    this.tutorialToHubFadeTimer = 0;
    this.tutorialToHubFadeAlpha = 0;
    this.sectorMap = null;
    this.bossPromptActive = false;
    this.bossPromptFromRoomId = null;
    this.bossPromptExitDir = null;
    this.sectorRoomEnemies.clear();
    this.sectorRoomShards.clear();
    this.clearEntities();
    this.spawnQueue = [];
    this.savedLootOffers = [];
    this.lootIsBoss = false;
    this.insuranceActive = false;
    this.supplyApplied = false;
    this.bailoutAvailable = false;
    this.reviveAvailable = false;
    this.insuredPerk = null;
    this.weapon = null;
    this.overclockBuff = null;
    this.corruptedAnomaly = null;
    this.pendingCorruptedAnomaly = null;
    this.clearAnomalyHazards();
    this.beamActive = false;
    this.beamTarget = null;
    this.beamSplitTargets = [];
    this.enterHub(true);
    this.hubState.fadePhase = 'in';
    this.hubState.fadeTimer = 0;
    this.hubState.fadeAlpha = 1;
    this.emitHud();
  }

  public pushDeeper(): void {
    sound.unlock();
    if (this.phase !== 'extraction') return;
    sound.playBossSummon();

    // After Boss 1 or Boss 2, Push On starts the next Act (carrying HP, perks, shards).
    // After Boss 3 (or subsequent Bonus Rooms), Push On enters the Bonus Rooms.
    const currentAct = getActForRoom(this.room);
    if (!this.isBonusRoom && currentAct < TOTAL_ACTS) {
      this.savedLootOffers = [];
      this.lootIsBoss = false;
      this.sectorModifier = 'standard';
      this.shardCarry = 0;
      this.pendingBonusChest = 0;
      this.lastChestReward = 0;

      // Ease totem cooldown smoothly when transitioning into the next Act
      if (this.totemAvailableCharges < this.stats.totemCharges) {
        this.totemCooldownLeft = Math.max(0, this.totemCooldownLeft - 4);
        if (this.totemCooldownLeft <= 0) {
          this.totemAvailableCharges += 1;
          this.totemCooldownLeft =
            this.totemAvailableCharges < this.stats.totemCharges ? this.stats.totemCooldown : 0;
        }
      } else {
        this.totemCooldownLeft = 0;
      }

      this.player.invulnTimer = 0.85;
      this.spawnBurst(this.player.x, this.player.y, '#22d3ee', 22, 210);
      this.phase = 'playing';
      this.lastTime = performance.now();
      this.startRoom(this.room + 1);
      this.emitHud();
      return;
    }

    this.bonusDepth += 1;
    this.pendingBonusChest = calcBonusChest(this.bonusDepth);
    this.lastChestReward = 0;
    this.sectorModifier = 'standard';
    this.shardCarry = 0;

    this.isBonusRoom = true;
    this.isBossRoom = false;
    this.boss = null;
    this.enemies = [];
    this.dyingEnemyFx = [];
    this.projectiles = [];
    this.icePatches = [];
    this.arcStrikes = [];
    this.electricTrails = [];
    this.shardDrops = [];
    this.wave = 1;
    this.roomClearDelay = 0;
    this.waveCooldown = 0.45;
    this.idleTime = 0;
    this.player.invulnTimer = 0.85;

    // Ease totem cooldown slightly for momentum entering bonus rooms
    if (this.totemAvailableCharges < this.stats.totemCharges) {
      this.totemCooldownLeft = Math.max(0, this.totemCooldownLeft - 4);
      if (this.totemCooldownLeft <= 0) {
        this.totemAvailableCharges += 1;
        this.totemCooldownLeft =
          this.totemAvailableCharges < this.stats.totemCharges ? this.stats.totemCooldown : 0;
      }
    } else {
      this.totemCooldownLeft = 0;
    }

    this.spawnBurst(this.player.x, this.player.y, '#f59e0b', 24, 220);
    this.shockwaves.push({
      x: this.player.x,
      y: this.player.y,
      radius: 12,
      maxRadius: 150,
      life: 0.48,
      maxLife: 0.48,
      color: '#f97316',
      lineWidth: 3.5,
    });

    this.syncArenaVisuals(true);
    this.prepareBonusWave(this.bonusDepth, 1);
    this.showBanner(
      `Bonus Room ${this.bonusDepth}`,
      `Chest: +${this.pendingBonusChest} Shards`,
      2.1
    );
    this.savedLootOffers = [];
    this.lootIsBoss = false;
    this.phase = 'playing';
    this.lastTime = performance.now();
    this.persistRunSnapshot('playing');
    this.emitHud();
  }

  public deployTotem(targetX?: number, targetY?: number): boolean {
    sound.unlock();
    if (this.phase !== 'playing' || this.tutorialFrozen) return false;
    if (this.stasisFreezeTimer > 0) {
      this.stasisBufferedAbility = true;
      return false;
    }
    if (this.totemAvailableCharges <= 0) return false;

    if (this.classId === 'firewall') {
      return this.deployAegisBarricade(targetX, targetY);
    }
    if (this.classId === 'glitch') {
      return this.deployGlitchDecoyMine(targetX, targetY);
    }
    if (this.classId === 'compiler') {
      return false;
    }

    // Conduit sanctuary totem ALWAYS drops at the player's feet (slight offset when totem-dual overlaps)
    const baseDropX = this.player.x;
    const baseDropY = this.player.y;

    while (this.totems.length >= this.stats.totemCharges) {
      this.totems.shift();
    }

    let dropX = baseDropX;
    let dropY = baseDropY;
    const overlappingTotem = this.totems.some(
      (t) => Math.hypot(t.x - baseDropX, t.y - baseDropY) < 24
    );
    if (overlappingTotem) {
      const side = this.totems.length % 2 === 1 ? 1 : -1;
      const offsetDist = 26;
      const angle = this.player.angle + side * (Math.PI * 0.5);
      const pad = 26;
      dropX = Math.max(
        this.arena.x + pad,
        Math.min(this.arena.x + this.arena.w - pad, baseDropX + Math.cos(angle) * offsetDist)
      );
      dropY = Math.max(
        this.arena.y + pad,
        Math.min(this.arena.y + this.arena.h - pad, baseDropY + Math.sin(angle) * offsetDist)
      );
    }

    this.totems.push({
      x: dropX,
      y: dropY,
      life: this.stats.totemDuration,
      maxLife: this.stats.totemDuration,
      tickTimer: 0.08,
      healTimer: TOTEM_HEAL_TUNING.tickInterval,
      pulse: 1,
      spin: 0,
      resonanceCharge: 0,
      dischargeFlash: 0,
    });
    if (import.meta.env.DEV && this.runTelemetry) {
      this.runTelemetry.totemsPlaced += 1;
    }
    if (this.isTutorialRun && this.tutorialMoveConfirmed && this.tutorialStep === 'r1_ability') {
      if (this.enemies.length < 2) {
        this.spawnTutorialMites(2 - this.enemies.length);
      }
      this.superCharge = SUPER_CHARGE_NEEDED;
      this.triggerSuperReadyCue();
      this.tutorialStep = 'r1_super';
      this.tutorialNeedsConfirm = false;
    }

    const wasFull = this.totemAvailableCharges === this.stats.totemCharges;
    this.totemAvailableCharges -= 1;
    this.idleTime = 0;
    this.seekingTotemDelay = 0.45;
    if (wasFull || this.totemCooldownLeft <= 0) {
      this.totemCooldownLeft = this.stats.totemCooldown;
    }
    sound.playTotemDeploy(this.totemBurstHealCd <= 0 && !this.isTotemHealSuppressed());
    this.triggerHeroCast('totem', 0.45);

    this.shockwaves.push({
      x: dropX,
      y: dropY,
      radius: 10,
      maxRadius: this.stats.totemRadius,
      life: 0.4,
      maxLife: 0.4,
      color: '#f59e0b',
      lineWidth: 2.5,
    });
    // Brief Resonance Gold / Brass sanctuary ring flash on landing
    this.shockwaves.push({
      x: dropX,
      y: dropY,
      radius: 14,
      maxRadius: this.stats.totemRadius * 0.72,
      life: 0.28,
      maxLife: 0.28,
      color: '#fbbf24',
      lineWidth: 2.2,
    });
    this.shockwaves.push({
      x: dropX,
      y: dropY,
      radius: 8,
      maxRadius: Math.max(44, this.stats.totemRadius * 0.45),
      life: 0.24,
      maxLife: 0.24,
      color: '#fde68a',
      lineWidth: 2.0,
    });
    this.shockwaves.push({
      x: dropX,
      y: dropY,
      radius: 6,
      maxRadius: Math.max(52, this.stats.totemRadius * 0.56),
      life: 0.22,
      maxLife: 0.22,
      color: '#22d3ee',
      lineWidth: 2.4,
    });
    this.spawnBurst(dropX, dropY, '#fbbf24', 14, 170);
    this.spawnBurst(dropX, dropY, '#22d3ee', 10, 155);

    // Seeking Totem (Conduit): launch a quick Storm Spike / Cryo-Coolant Spike from the player toward nearest enemy pack
    if (this.stats.seekingTotem) {
      const spikeRadius = this.stats.stormSpikeRadius > 0 ? this.stats.stormSpikeRadius : 62;
      const spikeDuration = this.stats.stormSpikeDuration > 0 ? this.stats.stormSpikeDuration : 3.0;
      const spikeSlow = this.stats.stormSpikeSlow > 0 ? this.stats.stormSpikeSlow : 0.25;
      const spikeDamageMult =
        this.stats.stormSpikeDamageMult > 0 ? this.stats.stormSpikeDamageMult : 0.35;
      const arcTarget = this.findSeekingArcTarget(dropX, dropY, spikeRadius);
      if (arcTarget) {
        const startX = dropX;
        const startY = dropY - 10;
        const dist = Math.hypot(arcTarget.x - startX, arcTarget.y - startY);
        const duration = Math.max(0.11, Math.min(0.22, dist / 1400));
        this.seekingArcBolts.push({
          startX,
          startY,
          targetX: arcTarget.x,
          targetY: arcTarget.y,
          elapsed: 0,
          duration,
          spikeRadius,
          spikeDuration,
          spikeSlow,
          spikeDamageMult,
          points: this.buildLightningPath(startX, startY, arcTarget.x, arcTarget.y, 6, 16),
        });
        this.spawnBurst(startX, startY, '#38bdf8', 8, 125);
      }
    }

    // Immediate single heal pulse the moment the totem lands (gated by internal cooldown & hit suppression)
    if (Math.hypot(this.player.x - dropX, this.player.y - dropY) <= this.stats.totemRadius * 1.18) {
      if (this.totemBurstHealCd <= 0) {
        this.totemBurstHealCd = TOTEM_HEAL_TUNING.burstCooldown;
        const suppressed = this.isTotemHealSuppressed();
        if (suppressed) {
          if (this.player.hp < this.stats.maxHp && import.meta.env.DEV) {
            this.devTotemHealLog.suppressedTicks += 1;
          }
          this.shockwaves.push({
            x: this.player.x,
            y: this.player.y,
            radius: this.player.radius + 4,
            maxRadius: this.player.radius + 26,
            life: 0.24,
            maxLife: 0.24,
            color: '#94a3b8',
            lineWidth: 1.6,
          });
        } else {
          let burstGained = 0;
          if (this.player.hp < this.stats.maxHp) {
            const effStat = getEffectiveTotemHealStat(this.stats.totemHeal);
            const burstHeal = Math.max(1, Math.round(effStat * TOTEM_HEAL_TUNING.burstMult));
            burstGained = this.healPlayer(burstHeal, 'totem', 'burst');
            if (burstGained > 0) {
              sound.playTotemHeal();
            }
          }
          this.shockwaves.push({
            x: this.player.x,
            y: this.player.y,
            radius: this.player.radius + 4,
            maxRadius: this.player.radius + 32,
            life: 0.26,
            maxLife: 0.26,
            color: burstGained > 0 ? '#4ade80' : '#67e8f9',
            lineWidth: burstGained > 0 ? 2.2 : 1.6,
          });
          if (burstGained > 0) {
            this.spawnBurst(this.player.x, this.player.y, '#4ade80', 5, 85);
            this.spawnBurst(this.player.x, this.player.y, '#fde68a', 4, 75);
          }
        }
      } else {
        // Burst heal on internal cooldown: still deploy pylon, zap, and build Resonance, show subtle muted cyan ring
        this.shockwaves.push({
          x: this.player.x,
          y: this.player.y,
          radius: this.player.radius + 4,
          maxRadius: this.player.radius + 26,
          life: 0.24,
          maxLife: 0.24,
          color: '#67e8f9',
          lineWidth: 1.6,
        });
      }
    }

    this.shakeIntensity = Math.max(this.shakeIntensity, 5.5);
    this.emitHud();
    return true;
  }

  private findSeekingArcTarget(
    originX: number,
    originY: number,
    clusterRadius: number,
    maxRange = 680
  ): Vec2 | null {
    const maxRangeSq = maxRange * maxRange;
    const candidates: Vec2[] = [];
    for (const e of this.enemies) {
      if (e.hp <= 0 || (e.spawnDelay ?? 0) > 0) continue;
      if ((e.x - originX) ** 2 + (e.y - originY) ** 2 <= maxRangeSq) {
        candidates.push({ x: e.x, y: e.y });
      }
    }
    if (this.boss && this.boss.hp > 0) {
      if ((this.boss.x - originX) ** 2 + (this.boss.y - originY) ** 2 <= maxRangeSq) {
        candidates.push({ x: this.boss.x, y: this.boss.y });
      }
    }
    if (candidates.length === 0) return null;

    if (candidates.length === 1) {
      const pad = 24;
      return {
        x: Math.max(this.arena.x + pad, Math.min(this.arena.x + this.arena.w - pad, candidates[0].x)),
        y: Math.max(this.arena.y + pad, Math.min(this.arena.y + this.arena.h - pad, candidates[0].y)),
      };
    }

    const rSq = clusterRadius * clusterRadius;
    let bestScore = -Infinity;
    let bestPos: Vec2 = candidates[0];

    for (const c of candidates) {
      let packCount = 0;
      let sumX = 0;
      let sumY = 0;
      for (const o of candidates) {
        const dx = o.x - c.x;
        const dy = o.y - c.y;
        if (dx * dx + dy * dy <= rSq) {
          packCount += 1;
          sumX += o.x;
          sumY += o.y;
        }
      }
      const cx = sumX / Math.max(1, packCount);
      const cy = sumY / Math.max(1, packCount);
      const distPenalty = Math.hypot(cx - originX, cy - originY) / 300;
      let patchPenalty = 0;
      for (const sp of this.stormSpikePatches) {
        if ((sp.x - cx) ** 2 + (sp.y - cy) ** 2 <= Math.max(48, sp.radius * 0.7) ** 2) {
          patchPenalty += 1.6;
        }
      }
      const score = packCount * 2.0 - distPenalty - patchPenalty;
      if (score > bestScore) {
        bestScore = score;
        bestPos = { x: cx, y: cy };
      }
    }

    const pad = 24;
    return {
      x: Math.max(this.arena.x + pad, Math.min(this.arena.x + this.arena.w - pad, bestPos.x)),
      y: Math.max(this.arena.y + pad, Math.min(this.arena.y + this.arena.h - pad, bestPos.y)),
    };
  }

  private findBestTotemSpot(): Vec2 {
    const candidates: Vec2[] = [];
    for (const e of this.enemies) {
      if (e.hp > 0) candidates.push({ x: e.x, y: e.y });
    }
    if (this.boss && this.boss.hp > 0) {
      candidates.push({ x: this.boss.x, y: this.boss.y });
    }
    if (candidates.length === 0) {
      return { x: this.player.x, y: this.player.y };
    }

    const rSq = this.stats.totemRadius * this.stats.totemRadius;
    let bestScore = -1;
    let bestPos: Vec2 = candidates[0];

    for (const c of candidates) {
      let score = 0;
      let sumX = 0;
      let sumY = 0;
      for (const o of candidates) {
        const dx = o.x - c.x;
        const dy = o.y - c.y;
        if (dx * dx + dy * dy <= rSq) {
          score += 1;
          sumX += o.x;
          sumY += o.y;
        }
      }
      // Slightly prefer clusters not already sitting right on an active totem
      for (const t of this.totems) {
        if ((t.x - c.x) ** 2 + (t.y - c.y) ** 2 < 70 * 70) {
          score -= 1.5;
        }
      }
      if (score > bestScore) {
        bestScore = score;
        const count = Math.max(1, Math.round(score));
        bestPos = { x: sumX / count, y: sumY / count };
      }
    }

    const pad = 28;
    return {
      x: Math.max(this.arena.x + pad, Math.min(this.arena.x + this.arena.w - pad, bestPos.x)),
      y: Math.max(this.arena.y + pad, Math.min(this.arena.y + this.arena.h - pad, bestPos.y)),
    };
  }

  private spawnDashAfterimage(): void {
    const weaponId = this.weapon?.id ?? 'stormcaller';
    const weaponPose = getWeaponHeroPose(weaponId);
    const activeView: HeroView = this.heroView;
    const flipX = this.getHeroSpriteFlipX(activeView);
    const speed = Math.hypot(this.heroMoveVx, this.heroMoveVy);
    const moveFactor = Math.min(1, speed / 150);
    const bobLift = moveFactor * Math.abs(Math.sin(this.heroStridePhase)) * 3.0;
    if (this.classId === 'glitch') {
      const progress =
        this.dashTimer > 0
          ? 1 - this.dashTimer / Math.max(0.01, GLITCH_DASH_DURATION)
          : 0;
      const echoFrameIdx = Math.min(2, Math.floor(progress * 3)) as 0 | 1 | 2;
      this.glitchFx.addEchoPhantom(
        this.player.x,
        this.player.y,
        flipX,
        0,
        echoFrameIdx,
        0.24
      );
      return;
    }
    this.dashAfterimages.push({
      x: this.player.x,
      y: this.player.y,
      view: activeView,
      flipX,
      weaponPose,
      ty: Math.round(-bobLift),
      life: DASH_AFTERIMAGE_LIFE,
      maxLife: DASH_AFTERIMAGE_LIFE,
      isFirewall: this.classId === 'firewall',
      slamFrame: this.getFirewallSlamFrame(),
    });
  }

  public triggerDash(dirX?: number, dirY?: number): boolean {
    sound.unlock();
    if (this.phase !== 'playing' || this.tutorialFrozen) return false;
    if (this.stasisFreezeTimer > 0) {
      this.stasisBufferedDash = { dirX, dirY };
      return false;
    }
    if (this.dashCooldownLeft > 0 || this.dashTimer > 0) return false;

    let dx = 0;
    let dy = 0;

    if (dirX !== undefined && dirY !== undefined && Math.hypot(dirX, dirY) > 0.01) {
      const len = Math.hypot(dirX, dirY);
      dx = dirX / len;
      dy = dirY / len;
    } else {
      let kx = 0;
      let ky = 0;
      if (this.keys.has('arrowleft') || this.keys.has('a')) kx -= 1;
      if (this.keys.has('arrowright') || this.keys.has('d')) kx += 1;
      if (this.keys.has('arrowup') || this.keys.has('w')) ky -= 1;
      if (this.keys.has('arrowdown') || this.keys.has('s')) ky += 1;

      if (kx !== 0 || ky !== 0) {
        const len = Math.hypot(kx, ky);
        dx = kx / len;
        dy = ky / len;
      } else if (Math.hypot(this.joystickX, this.joystickY) > 0.05) {
        const len = Math.hypot(this.joystickX, this.joystickY);
        dx = this.joystickX / len;
        dy = this.joystickY / len;
      } else if (Math.hypot(this.gamepadMoveX, this.gamepadMoveY) > 0.05) {
        const len = Math.hypot(this.gamepadMoveX, this.gamepadMoveY);
        dx = this.gamepadMoveX / len;
        dy = this.gamepadMoveY / len;
      } else if (
        performance.now() - this.lastDragAt < 140 &&
        Math.hypot(this.lastDragDirX, this.lastDragDirY) > 0.01
      ) {
        dx = this.lastDragDirX;
        dy = this.lastDragDirY;
      } else if (Math.hypot(this.heroMoveVx, this.heroMoveVy) > 25) {
        const len = Math.hypot(this.heroMoveVx, this.heroMoveVy);
        dx = this.heroMoveVx / len;
        dy = this.heroMoveVy / len;
      } else {
        dx = Math.cos(this.player.angle);
        dy = Math.sin(this.player.angle);
      }
    }

    if (this.classId === 'firewall') {
      const dashSpeed = FIREWALL_DASH_SPEED * Math.max(0.85, Math.min(1.4, this.stats.moveSpeed));
      this.dashTimer = FIREWALL_DASH_DURATION;
      this.dashCooldownLeft = FIREWALL_DASH_COOLDOWN * this.stats.ramCooldownMult;
      this.dashVx = dx * dashSpeed;
      this.dashVy = dy * dashSpeed;
      this.breachRamActive = true;
      this.breachRamSlammed = false;
      this.breachRamDirX = dx;
      this.breachRamDirY = dy;
      this.breachRamHitIds.clear();
      this.slamKind = 'ram';
      this.slamAnimDuration = FIREWALL_DASH_DURATION + 0.16;
      this.slamAnimTimer = this.slamAnimDuration;
      this.dashAfterimageAccum = 0;
      this.idleTime = 0;
      this.player.invulnTimer = Math.max(
        this.player.invulnTimer,
        FIREWALL_DASH_DURATION + FIREWALL_DASH_INVULN_GRACE
      );
      this.heroView = 'side';
      if (Math.abs(dx) > 0.12) {
        this.heroFacingDir = dx >= 0 ? 1 : -1;
      }
      this.spawnDashAfterimage();
      this.shockwaves.push({
        x: this.player.x,
        y: this.player.y,
        radius: 6,
        maxRadius: this.player.radius + 32,
        life: 0.22,
        maxLife: 0.22,
        color: '#F59E0B',
        lineWidth: 2.6,
      });
      sound.playDash();
      this.emitHud();
      return true;
    }

    if (this.classId === 'glitch') {
      const dashSpeed = GLITCH_DASH_SPEED * Math.max(0.85, Math.min(1.45, this.stats.moveSpeed));
      this.dashTimer = GLITCH_DASH_DURATION;
      this.dashCooldownLeft = GLITCH_DASH_COOLDOWN;
      this.dashVx = dx * dashSpeed;
      this.dashVy = dy * dashSpeed;
      this.glitchBlinkActive = true;
      this.glitchBlinkHitIds.clear();
      this.dashAfterimageAccum = 0;
      this.idleTime = 0;
      this.player.invulnTimer = Math.max(
        this.player.invulnTimer,
        GLITCH_DASH_DURATION + GLITCH_DASH_INVULN_GRACE
      );
      this.heroView = 'side';
      if (Math.abs(dx) > 0.12) {
        this.heroFacingDir = dx >= 0 ? 1 : -1;
      }
      this.spawnDashAfterimage();
      sound.playDash();
      this.emitHud();
      return true;
    }

    const dashSpeed = DASH_SPEED * Math.max(0.85, Math.min(1.45, this.stats.moveSpeed));
    this.dashTimer = DASH_DURATION;
    this.dashCooldownLeft = DASH_COOLDOWN;
    this.dashVx = dx * dashSpeed;
    this.dashVy = dy * dashSpeed;
    this.dashAfterimageAccum = 0;
    this.idleTime = 0;

    // Invulnerability across the entire dash + tiny grace frame
    this.player.invulnTimer = Math.max(this.player.invulnTimer, DASH_DURATION + 0.04);

    if (Math.abs(dy) > Math.abs(dx) * 1.15) {
      this.heroView = dy < 0 ? 'back' : 'front';
    } else {
      this.heroView = 'side';
    }
    if (Math.abs(dx) > 0.15) {
      this.heroFacingDir = dx >= 0 ? 1 : -1;
    }

    if (this.classId === 'conduit') {
      this.triggerConduitResonanceDashRelease();
    }

    this.spawnDashAfterimage();
    this.shockwaves.push({
      x: this.player.x,
      y: this.player.y,
      radius: 4,
      maxRadius: this.player.radius + 26,
      life: 0.22,
      maxLife: 0.22,
      color: '#22d3ee',
      lineWidth: 2.2,
    });
    for (let i = 0; i < 10; i++) {
      const spread = (Math.random() - 0.5) * 0.9;
      const backAng = Math.atan2(-dy, -dx) + spread;
      const spd = 95 + Math.random() * 145;
      const life = 0.18 + Math.random() * 0.14;
      this.particles.push({
        x: this.player.x + (Math.random() - 0.5) * 12,
        y: this.player.y + (Math.random() - 0.5) * 12,
        vx: Math.cos(backAng) * spd,
        vy: Math.sin(backAng) * spd,
        size: 2.0 + Math.random() * 2.2,
        life,
        maxLife: life,
        color: i % 2 === 0 ? '#22d3ee' : '#e0f2fe',
        glow: true,
      });
    }

    sound.playDash();
    this.triggerGamepadVibrate(85, 0.45, 0.25);
    if (this.isTutorialRun && this.tutorialMoveConfirmed && this.tutorialStep === 'r1_dash') {
      if (this.enemies.length < 2) {
        this.spawnTutorialMites(2 - this.enemies.length);
      }
      this.tutorialStep = 'r1_ability';
      this.tutorialNeedsConfirm = false;
    }
    this.emitHud();
    return true;
  }

  public triggerSuper(): boolean {
    sound.unlock();
    if (this.phase !== 'playing' || this.tutorialFrozen) return false;
    if (this.stasisFreezeTimer > 0) {
      this.stasisBufferedSuper = true;
      return false;
    }
    if (this.superCharge < SUPER_CHARGE_NEEDED) return false;

    this.superCharge = 0;
    this.superReadyFlash = 0;
    if (import.meta.env.DEV && this.runTelemetry) {
      this.runTelemetry.supersUsed += 1;
    }
    this.trackContractProgress('trigger_super', 1);
    // Cap total boss damage from one Super use (including echo storms) at 15% max HP
    this.superBossCapRemaining = this.boss ? this.boss.maxHp * 0.15 : Infinity;
    this.triggerGamepadVibrate(260, 0.85, 0.8);

    if (this.classId === 'firewall') {
      this.executeMeteorSlamLockdown();
      if (this.stats.superHeal > 0) {
        this.healPlayer(this.stats.superHeal);
      }
      this.emitHud();
      return true;
    }

    if (this.classId === 'glitch') {
      this.triggerHeroCast('super', 0.55);
      this.executeSystemCrash(1);
      if (this.stats.superHeal > 0) {
        this.healPlayer(this.stats.superHeal);
      }
      if (this.stats.superChainBonus > 0) {
        this.echoSuperTimer = 0.25;
      }
      this.emitHud();
      return true;
    }

    if (this.classId === 'compiler') {
      this.triggerHeroCast('super', 3.6);
      this.executeCompilerKillSwitch();
      if (this.stats.superHeal > 0) {
        this.healPlayer(this.stats.superHeal);
      }
      this.emitHud();
      return true;
    }

    let pendingResonancePips = 0;
    for (const t of this.totems) {
      const pips = Math.floor(t.resonanceCharge ?? 0);
      if (pips >= 1) pendingResonancePips += pips;
    }
    const resonanceBonusStun =
      pendingResonancePips >= 1
        ? 0.8 + Math.min(3, pendingResonancePips - 1) * 0.2
        : 0;

    this.triggerHeroCast('super', 0.72);
    this.executeSuperStorm(1, resonanceBonusStun);
    this.triggerConduitResonanceSuperRelease(resonanceBonusStun);

    if (this.stats.superHeal > 0) {
      this.healPlayer(this.stats.superHeal);
    }
    if (this.stats.superChainBonus > 0) {
      this.echoSuperTimer = 0.22;
    }

    if (this.isTutorialRun && this.tutorialMoveConfirmed && this.tutorialStep === 'r1_super') {
      this.tutorialSuperUsed = true;
      this.tutorialStep = null;
      this.tutorialNeedsConfirm = false;
      if (this.enemies.length === 0) {
        this.unlockTutorialRoom(0);
      }
    }

    this.emitHud();
    return true;
  }

  private addSuperCharge(amount: number): void {
    if (amount <= 0) return;
    const wasReady = this.superCharge >= SUPER_CHARGE_NEEDED;
    this.superCharge = Math.min(SUPER_CHARGE_NEEDED, this.superCharge + amount);
    if (!wasReady && this.superCharge >= SUPER_CHARGE_NEEDED) {
      this.triggerSuperReadyCue();
    }
  }

  private triggerSuperReadyCue(): void {
    this.superReadyFlash = 1;
    if (this.classId !== 'glitch') {
      this.shockwaves.push({
        x: this.player.x,
        y: this.player.y,
        radius: this.player.radius + 4,
        maxRadius: this.player.radius + 48,
        life: 0.42,
        maxLife: 0.42,
        color: '#22d3ee',
        lineWidth: 2.8,
      });
      this.spawnBurst(this.player.x, this.player.y, '#5eead4', 10, 145);
    }
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate([30, 35, 45]);
      }
    } catch {
      // Ignore vibration errors on unsupported browsers/devices
    }
  }

  private executeSuperStorm(powerMult: number, bonusStunDuration = 0): void {
    sound.playSuperBlast();
    this.hitStopTimer = powerMult >= 1 ? 0.055 : 0.025;
    this.shakeIntensity = Math.max(this.shakeIntensity, powerMult >= 1 ? 15 : 9);
    if (this.classId !== 'glitch') {
      this.screenFlash = powerMult >= 1 ? 0.72 : 0.4;
      this.screenFlashColor = 'rgba(34, 211, 238, 1)';
    }

    // Expanding dual shockwave rings (cool cyan/blue)
    this.shockwaves.push({
      x: this.player.x,
      y: this.player.y,
      radius: 14,
      maxRadius: Math.max(this.arena.w, this.arena.h) * 0.9,
      life: 0.52,
      maxLife: 0.52,
      color: '#22d3ee',
      lineWidth: 4.5,
    });
    this.shockwaves.push({
      x: this.player.x,
      y: this.player.y,
      radius: 10,
      maxRadius: Math.max(this.arena.w, this.arena.h) * 0.65,
      life: 0.42,
      maxLife: 0.42,
      color: '#38bdf8',
      lineWidth: 3.5,
    });
    this.notifyBreakablesHit(
      this.player.x,
      this.player.y,
      Math.max(this.arena.w, this.arena.h) * 0.9,
      'ability'
    );

    // Clear enemy projectiles caught in the storm
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      if (p.isEnemy) {
        this.spawnBurst(p.x, p.y, '#22d3ee', 5, 90);
        this.projectiles.splice(i, 1);
      }
    }

    // Ambient sky lightning forks across the chamber
    const ambientCount = powerMult >= 1 ? 5 : 3;
    for (let i = 0; i < ambientCount; i++) {
      const startX = this.arena.x + Math.random() * this.arena.w;
      const startY = this.arena.y;
      const endX = this.arena.x + Math.random() * this.arena.w;
      const endY = this.arena.y + this.arena.h * (0.5 + Math.random() * 0.5);
      this.bolts.push({
        points: this.buildLightningPath(startX, startY, endX, endY, 6, 36),
        life: 0.34,
        maxLife: 0.34,
        color: i % 2 === 0 ? '#38bdf8' : '#22d3ee',
        coreColor: '#ffffff',
        width: 2.4,
      });
    }

    // Strike every active enemy on screen
    const targets = [...this.enemies];
    const dmg = this.stats.superDamage * powerMult;
    for (const enemy of targets) {
      if (enemy.hp <= 0) continue;
      this.bolts.push({
        points: this.buildLightningPath(
          this.player.x,
          this.player.y,
          enemy.x,
          enemy.y,
          5,
          28
        ),
        life: 0.38,
        maxLife: 0.38,
        color: '#22d3ee',
        coreColor: '#e0f2fe',
        width: 3.2,
      });
      this.spawnBurst(enemy.x, enemy.y, '#38bdf8', 10, 210);
      enemy.stunTimer = Math.max(
        enemy.stunTimer,
        this.stats.superStunDuration + bonusStunDuration
      );
      this.damageEnemy(enemy, dmg, false, false, true);
    }

    // Strike the boss with significant damage, capped at 15% max HP per Super use
    if (this.boss && this.boss.hp > 0 && this.boss.invulnTimer <= 0 && this.superBossCapRemaining > 0) {
      const bossDmg = Math.min(dmg * 1.35, this.superBossCapRemaining);
      this.superBossCapRemaining = Math.max(0, this.superBossCapRemaining - bossDmg);
      // Multiple crackling bolts hitting the boss for dramatic impact
      for (let b = 0; b < 3; b++) {
        this.bolts.push({
          points: this.buildLightningPath(
            this.player.x,
            this.player.y,
            this.boss.x + (b - 1) * 18,
            this.boss.y + (Math.random() - 0.5) * 18,
            6,
            30
          ),
          life: 0.42,
          maxLife: 0.42,
          color: b === 1 ? '#5eead4' : '#38bdf8',
          coreColor: '#ffffff',
          width: b === 1 ? 4.0 : 2.6,
        });
      }
      this.spawnBurst(this.boss.x, this.boss.y, '#22d3ee', 20, 240);
      this.damageBoss(bossDmg, false, false, true);
    }
  }

  private triggerConduitResonanceDashRelease(): void {
    const rad = this.stats.totemRadius;
    let totalPipsVented = 0;
    let bestTotem: Totem | null = null;
    let bestTotemPips = 0;
    for (const t of this.totems) {
      const pips = Math.floor(t.resonanceCharge ?? 0);
      if (pips < 1) continue;
      if (Math.hypot(this.player.x - t.x, this.player.y - t.y) > rad) continue;

      t.resonanceCharge = 0;
      t.pulse = 1;
      t.dischargeFlash = 1;
      t.dischargeKind = 'dash';
      totalPipsVented += pips;
      if (pips >= bestTotemPips) {
        bestTotemPips = pips;
        bestTotem = t;
      }
      const pulseRadius = rad * (0.95 + pips * 0.12);
      const pulseDmg = Math.max(8, this.stats.totemDamage * (0.55 + pips * 0.35));
      const knockImpulse = 220 + pips * 95;
      const slowDur = 1.4 + pips * 0.45;

      const pulsePips = Math.min(3, Math.max(1, pips)) as 1 | 2 | 3;
      sound.playConduitArcPulse(pulsePips);
      this.conduitArcPulseWaves.push({
        x: Math.round(t.x),
        y: Math.round(t.y),
        maxRadius: pulseRadius,
        pips: pulsePips,
        elapsed: 0,
        duration: 0.34,
        scorchDuration: 0.5,
      });
      this.shockwaves.push({
        x: t.x,
        y: t.y,
        radius: 14,
        maxRadius: pulseRadius,
        life: 0.32,
        maxLife: 0.32,
        color: pips >= 3 ? '#fde68a' : '#38bdf8',
        lineWidth: 2.8,
      });
      this.shockwaves.push({
        x: t.x,
        y: t.y,
        radius: 8,
        maxRadius: pulseRadius * 0.72,
        life: 0.24,
        maxLife: 0.24,
        color: '#22d3ee',
        lineWidth: 2.2,
      });
      this.spawnBurst(t.x, t.y - 8, pips >= 3 ? '#fde68a' : '#38bdf8', 10 + pips * 3, 185);
      this.floatingTexts.push({
        x: t.x,
        y: t.y - 30,
        vy: -38,
        text: `ARC PULSE x${pips}`,
        life: 0.85,
        maxLife: 0.85,
        color: pips >= 3 ? '#fde68a' : '#7dd3fc',
        scale: 0.92,
      });
      this.shakeIntensity = Math.max(this.shakeIntensity, 3.2 + pips * 1.1);
      this.notifyBreakablesHit(t.x, t.y, pulseRadius, 'ability');

      for (const e of [...this.enemies]) {
        if (e.hp <= 0) continue;
        const dx = e.x - t.x;
        const dy = e.y - t.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= pulseRadius + e.radius) {
          const nx = dist > 0.01 ? dx / dist : 1;
          const ny = dist > 0.01 ? dy / dist : 0;
          e.vx += nx * knockImpulse;
          e.vy += ny * knockImpulse;
          e.slowFxTimer = Math.max(e.slowFxTimer ?? 0, slowDur);
          this.bolts.push({
            points: this.buildLightningPath(t.x, t.y - 8, e.x, e.y, 4, 14),
            life: 0.18,
            maxLife: 0.18,
            color: '#38bdf8',
            coreColor: '#e0f2fe',
            width: 2.1,
          });
          this.damageEnemy(e, pulseDmg, false, true, false, false, false, 'totem');
          if (e.hp > 0) {
            e.hitFlash = 0.84; // 0.84 / 7 = 0.12s white silhouette flash
          }
        }
      }
      if (this.boss && this.boss.hp > 0) {
        const bDist = Math.hypot(this.boss.x - t.x, this.boss.y - t.y);
        if (bDist <= pulseRadius + this.boss.radius) {
          this.damageBoss(pulseDmg, false, true, false);
        }
      }
    }

    if (totalPipsVented >= 1 && bestTotem) {
      if (this.classId === 'conduit') {
        this.incrementAchievement('conduit', 'conduit_resonance_vents', 1);
      }
      if (import.meta.env.DEV && this.runTelemetry) {
        this.runTelemetry.ventsOrCashIns += 1;
      }
      const effectivePips = Math.min(3, totalPipsVented);
      const duration =
        effectivePips >= 3
          ? this.CONDUIT_WISP_DURATION_MAX
          : this.CONDUIT_WISP_DURATION_BASE;
      const speed =
        effectivePips >= 3
          ? this.CONDUIT_WISP_SPEED_MAX
          : this.CONDUIT_WISP_SPEED_BASE;
      const zapInterval =
        effectivePips >= 3
          ? this.CONDUIT_WISP_ZAP_INTERVAL_MAX
          : this.CONDUIT_WISP_ZAP_INTERVAL_BASE;
      const refundFrac = 0.2 + effectivePips * 0.05; // 25% at 1 pip -> 30% at 2 -> 35% at 3

      if (this.conduitStormWisps.length >= this.CONDUIT_WISP_MAX_ACTIVE) {
        const oldest = this.conduitStormWisps.shift();
        if (oldest) {
          this.spawnBurst(oldest.x, oldest.y, '#7dd3fc', 8, 105);
          this.spawnBurst(oldest.x, oldest.y, '#22d3ee', 4, 80);
        }
      }
      this.conduitStormWisps.push({
        x: bestTotem.x,
        y: bestTotem.y,
        pips: effectivePips,
        timer: duration,
        maxDuration: duration,
        speed,
        zapTimer: 0.14,
        zapInterval,
        phase: Math.random() * Math.PI * 2,
      });
      this.spawnBurst(bestTotem.x, bestTotem.y, '#7dd3fc', 10 + effectivePips * 2, 130);
      this.spawnBurst(bestTotem.x, bestTotem.y, '#22d3ee', 6, 95);

      this.dashCooldownLeft = Math.max(0, this.dashCooldownLeft * (1 - refundFrac));
      this.spawnBurst(this.player.x, this.player.y, '#e0f2fe', 10 + effectivePips * 2, 165);
      sound.playSynergyProc('stormfront');
      this.floatingTexts.push({
        x: this.player.x,
        y: this.player.y - 34,
        vy: -40,
        text: `STORM WISP ${duration.toFixed(1)}s · -${Math.round(refundFrac * 100)}% CD`,
        life: 1.0,
        maxLife: 1.0,
        color: '#7dd3fc',
        scale: 0.94,
      });
    }
  }

  private updateConduitStormWisps(dt: number): void {
    if (this.conduitStormWisps.length === 0) return;

    for (let i = this.conduitStormWisps.length - 1; i >= 0; i--) {
      const wisp = this.conduitStormWisps[i];
      wisp.timer -= dt;
      if (wisp.timer <= 0) {
        this.spawnBurst(wisp.x, wisp.y, '#7dd3fc', 8, 110);
        this.spawnBurst(wisp.x, wisp.y, '#22d3ee', 4, 80);
        this.conduitStormWisps.splice(i, 1);
        continue;
      }

      wisp.phase += dt;

      // Drift autonomously toward the nearest alive enemy or Boss
      let nearestX = 0;
      let nearestY = 0;
      let nearestDist = Infinity;

      for (const e of this.enemies) {
        if (e.hp <= 0 || (e.spawnDelay ?? 0) > 0) continue;
        const d = Math.hypot(e.x - wisp.x, e.y - wisp.y);
        if (d < nearestDist) {
          nearestDist = d;
          nearestX = e.x;
          nearestY = e.y;
        }
      }
      if (this.boss && this.boss.hp > 0) {
        const bd = Math.hypot(this.boss.x - wisp.x, this.boss.y - wisp.y);
        if (bd < nearestDist) {
          nearestDist = bd;
          nearestX = this.boss.x;
          nearestY = this.boss.y;
        }
      }

      if (nearestDist < Infinity) {
        const hoverDist = 28;
        if (nearestDist > hoverDist) {
          const step = Math.min(nearestDist - hoverDist, wisp.speed * dt);
          const nx = (nearestX - wisp.x) / nearestDist;
          const ny = (nearestY - wisp.y) / nearestDist;
          wisp.x += nx * step;
          wisp.y += ny * step;
        }
      }

      // Periodically zap 1-2 nearby enemies within range
      wisp.zapTimer -= dt;
      if (wisp.zapTimer > 0) continue;

      type WispTarget =
        | { kind: 'enemy'; enemy: Enemy; x: number; y: number; radius: number; dist: number }
        | { kind: 'boss'; x: number; y: number; radius: number; dist: number };
      const candidates: WispTarget[] = [];

      for (const e of this.enemies) {
        if (e.hp <= 0 || (e.spawnDelay ?? 0) > 0) continue;
        const d = Math.hypot(e.x - wisp.x, e.y - wisp.y);
        if (d <= this.CONDUIT_WISP_ZAP_RANGE + e.radius) {
          candidates.push({ kind: 'enemy', enemy: e, x: e.x, y: e.y, radius: e.radius, dist: d });
        }
      }
      if (this.boss && this.boss.hp > 0) {
        const bd = Math.hypot(this.boss.x - wisp.x, this.boss.y - wisp.y);
        if (bd <= this.CONDUIT_WISP_ZAP_RANGE + this.boss.radius) {
          candidates.push({ kind: 'boss', x: this.boss.x, y: this.boss.y, radius: this.boss.radius, dist: bd });
        }
      }

      if (candidates.length === 0) {
        wisp.zapTimer = 0.08;
        continue;
      }

      candidates.sort((a, b) => a.dist - b.dist);
      const maxTargets = wisp.pips >= 2 ? 2 : 1;
      const targets = candidates.slice(0, maxTargets);
      wisp.zapTimer = wisp.zapInterval;

      const baseDmg = Math.max(5, this.stats.totemDamage * (0.45 + wisp.pips * 0.2));
      const hoverY = wisp.y - 8;

      for (const t of targets) {
        const inSpike = this.isPointInStormSpike(t.x, t.y, t.radius);
        const isThermalShock =
          inSpike &&
          (t.kind === 'boss' ||
            (t.enemy.slowFxTimer ?? 0) > 0 ||
            this.getStormSpikeSlowMult(t.x, t.y, t.radius) < 1);
        const zapDmg = isThermalShock ? baseDmg * 1.35 : baseDmg;

        this.bolts.push({
          points: this.buildLightningPath(wisp.x, hoverY, t.x, t.y, 4, 10),
          life: 0.14,
          maxLife: 0.14,
          color: isThermalShock ? '#fde047' : '#38bdf8',
          coreColor: '#ffffff',
          width: isThermalShock ? 2.4 : 1.9,
        });
        this.spawnBurst(t.x, t.y, isThermalShock ? '#fde68a' : '#7dd3fc', isThermalShock ? 5 : 3, 95);

        if (t.kind === 'enemy') {
          if (t.enemy.hp > 0) {
            t.enemy.slowFxTimer = Math.max(t.enemy.slowFxTimer ?? 0, 0.55);
            this.damageEnemy(t.enemy, zapDmg, false, true, false, false, false, 'totem');
          }
        } else if (this.boss && this.boss.hp > 0) {
          this.damageBoss(zapDmg, false, true, false);
        }

        if (this.conduitStormWisps.length === 0) return;
      }
    }
  }

  private triggerConduitResonanceSuperRelease(bonusStunDuration = 0): void {
    let totalPips = 0;
    const rad = this.stats.totemRadius * 1.15;

    for (const t of this.totems) {
      const pips = Math.floor(t.resonanceCharge ?? 0);
      if (pips < 1) continue;
      t.resonanceCharge = 0;
      t.pulse = 1;
      t.dischargeFlash = 1;
      t.dischargeKind = 'super';
      totalPips += pips;

      const strikeDmg = Math.max(18, this.stats.superDamage * (0.28 + pips * 0.16));

      // Dual shockwaves & overhead crackling double-strike across the pylon ring
      for (let s = 0; s < 2; s++) {
        this.shockwaves.push({
          x: t.x,
          y: t.y,
          radius: 10 + s * 10,
          maxRadius: rad * (s === 0 ? 1.0 : 1.18),
          life: 0.3 + s * 0.12,
          maxLife: 0.3 + s * 0.12,
          color: s === 0 ? '#fde68a' : '#38bdf8',
          lineWidth: s === 0 ? 3.4 : 2.8,
        });
      }
      // Overload vertical pixel strike column (0.25s, 3 stepped frames)
      this.conduitOverloadColumns.push({
        x: Math.round(t.x),
        y: Math.round(t.y),
        elapsed: 0,
        duration: 0.25,
      });
      // Second brass dither ring expanding to the full arena
      this.conduitOverloadRings.push({
        x: Math.round(t.x),
        y: Math.round(t.y),
        maxRadius: Math.max(this.arena.w, this.arena.h) * 0.95,
        elapsed: 0,
        duration: 0.56,
      });
      this.spawnBurst(t.x, t.y - 10, '#fde68a', 14 + pips * 4, 225);
      this.notifyBreakablesHit(t.x, t.y, rad, 'ability');

      for (const e of [...this.enemies]) {
        if (e.hp <= 0) continue;
        if (Math.hypot(e.x - t.x, e.y - t.y) <= rad + e.radius) {
          e.stunTimer = Math.max(
            e.stunTimer,
            this.stats.superStunDuration + bonusStunDuration
          );
          for (let strike = 0; strike < 2; strike++) {
            if (e.hp <= 0) break;
            this.bolts.push({
              points: this.buildLightningPath(
                t.x + (strike === 0 ? -6 : 6),
                t.y - 14,
                e.x,
                e.y,
                5,
                18
              ),
              life: 0.24 + strike * 0.08,
              maxLife: 0.24 + strike * 0.08,
              color: strike === 0 ? '#fde68a' : '#38bdf8',
              coreColor: '#ffffff',
              width: 3.0,
            });
            this.damageEnemy(e, strikeDmg, strike === 1, false, true, false, false, 'totem');
          }
        }
      }

      if (
        this.boss &&
        this.boss.hp > 0 &&
        this.boss.invulnTimer <= 0 &&
        this.superBossCapRemaining > 0 &&
        Math.hypot(this.boss.x - t.x, this.boss.y - t.y) <= rad + this.boss.radius
      ) {
        const doubleBossDmg = Math.min(strikeDmg * 2, this.superBossCapRemaining);
        this.superBossCapRemaining = Math.max(0, this.superBossCapRemaining - doubleBossDmg);
        for (let strike = 0; strike < 2; strike++) {
          this.bolts.push({
            points: this.buildLightningPath(
              t.x + (strike === 0 ? -8 : 8),
              t.y - 14,
              this.boss.x,
              this.boss.y,
              6,
              22
            ),
            life: 0.28 + strike * 0.08,
            maxLife: 0.28 + strike * 0.08,
            color: strike === 0 ? '#fde68a' : '#38bdf8',
            coreColor: '#ffffff',
            width: 3.4,
          });
        }
        this.damageBoss(doubleBossDmg, true, false, true);
      }
    }

    if (totalPips > 0) {
      if (this.classId === 'conduit') {
        this.incrementAchievement('conduit', 'conduit_resonance_vents', 1);
      }
      if (import.meta.env.DEV && this.runTelemetry) {
        this.runTelemetry.ventsOrCashIns += 1;
      }
      if (this.totemAvailableCharges < this.stats.totemCharges) {
        this.totemAvailableCharges = Math.min(
          this.stats.totemCharges,
          this.totemAvailableCharges + 1
        );
      }
      this.totemCooldownLeft = 0;

      // Visual + Audio Overload escalations (only when totalPips >= 1; no-pip super stays untouched)
      this.screenFlashColor = 'rgba(253, 230, 138, 1)';
      this.hitStopTimer += 0.03;
      sound.playConduitOverload(totalPips);

      const effStat = getEffectiveTotemHealStat(this.stats.totemHeal);
      const rawBonusHeal = Math.max(
        6,
        Math.round(effStat * (0.85 + Math.min(totalPips, 6) * 0.4))
      );
      const bonusHeal = Math.max(1, Math.round(rawBonusHeal * TOTEM_HEAL_TUNING.overloadBonusMult));
      const overloadGained = this.healPlayer(bonusHeal, 'totem', 'overload');
      if (overloadGained > 0) {
        sound.playTotemHeal();
      }
      sound.playConduitSuperReset();
      this.shakeIntensity = Math.max(this.shakeIntensity, 10 + Math.min(6, totalPips * 1.5));
      this.floatingTexts.push({
        x: this.player.x,
        y: this.player.y - 44,
        vy: -42,
        text: `RESONANCE OVERLOAD x${totalPips} · TOTEM READY`,
        life: 1.15,
        maxLife: 1.15,
        color: '#fde68a',
        scale: 1.0,
      });
    }
  }

  private healPlayer(
    amount: number,
    source?: 'totem' | 'other',
    totemKind: 'tick' | 'burst' | 'overload' | 'other' = 'other'
  ): number {
    if (source === 'totem') {
      const cap = getTotemHealRoomCap(this.stats.maxHp, this.isBossRoom);
      const remaining = Math.max(0, cap - this.totemHealThisRoom);
      if (remaining <= 0.01) {
        if (!this.totemSpentShownThisRoom && this.player.hp < this.stats.maxHp) {
          this.totemSpentShownThisRoom = true;
          this.floatingTexts.push({
            x: this.player.x,
            y: this.player.y - 38,
            vy: -28,
            text: 'TOTEM SPENT',
            life: 1.05,
            maxLife: 1.05,
            color: '#b59a5b',
            scale: 0.92,
          });
        }
        return 0;
      }
      amount = Math.min(amount, remaining);
    }

    const before = this.player.hp;
    this.player.hp = Math.min(this.stats.maxHp, this.player.hp + amount);
    const actualGained = this.player.hp - before;
    const gained = Math.round(actualGained);

    if (import.meta.env.DEV && this.runTelemetry && actualGained > 0) {
      if (totemKind === 'burst' || totemKind === 'overload') {
        this.runTelemetry.healingDone.burst += actualGained;
      } else if (totemKind === 'tick') {
        this.runTelemetry.healingDone.periodic += actualGained;
      } else {
        this.runTelemetry.healingDone.other += actualGained;
      }
    }

    if (source === 'totem' && actualGained > 0) {
      this.totemHealThisRoom += actualGained;
      if (import.meta.env.DEV) {
        this.devTotemHealLog[totemKind] += actualGained;
      }
      const cap = getTotemHealRoomCap(this.stats.maxHp, this.isBossRoom);
      if (this.totemHealThisRoom >= cap - 0.01 && !this.totemSpentShownThisRoom) {
        this.totemSpentShownThisRoom = true;
        this.floatingTexts.push({
          x: this.player.x,
          y: this.player.y - 38,
          vy: -28,
          text: 'TOTEM SPENT',
          life: 1.05,
          maxLife: 1.05,
          color: '#b59a5b',
          scale: 0.92,
        });
      }
    }

    if (gained > 0) {
      if (source === 'totem') {
        this.trackContractProgress('heal_totem_hp', gained);
        if (this.classId === 'conduit') {
          this.incrementAchievement('conduit', 'conduit_totem_heal', gained);
        }
      }
      this.floatingTexts.push({
        x: this.player.x + (Math.random() - 0.5) * 14,
        y: this.player.y - 22,
        vy: -36,
        text: `+${gained}`,
        life: 0.46,
        maxLife: 0.46,
        color: '#4ade80',
        scale: 0.88,
      });
    }
    return gained;
  }

  private enqueueRewardCard(item: Omit<RewardCardItem, 'id'>): void {
    const card: RewardCardItem = { ...item, id: this.rewardCardSeq++ };
    if (!this.activeRewardCard) {
      this.activeRewardCard = card;
      this.rewardCardElapsed = 0;
      this.rewardCardLastFadeEmit = -1;
    } else {
      this.rewardCardQueue.push(card);
    }
  }

  private getRewardCardOpacity(): number {
    if (!this.activeRewardCard) return 0;
    if (this.rewardCardElapsed <= this.REWARD_CARD_HOLD_SEC) return 1;
    const fadeProgress = (this.rewardCardElapsed - this.REWARD_CARD_HOLD_SEC) / this.REWARD_CARD_FADE_SEC;
    return Math.max(0, Math.min(1, 1 - fadeProgress));
  }

  private updateRewardCards(dt: number): void {
    if (!this.activeRewardCard) return;
    this.rewardCardElapsed += dt;
    const total = this.REWARD_CARD_HOLD_SEC + this.REWARD_CARD_FADE_SEC;
    if (this.rewardCardElapsed >= total) {
      const next = this.rewardCardQueue.shift() ?? null;
      this.activeRewardCard = next;
      this.rewardCardElapsed = 0;
      this.rewardCardLastFadeEmit = -1;
      this.emitHud();
      return;
    }
    if (this.rewardCardElapsed > this.REWARD_CARD_HOLD_SEC) {
      const bucket = Math.floor((this.rewardCardElapsed - this.REWARD_CARD_HOLD_SEC) / 0.03);
      if (bucket !== this.rewardCardLastFadeEmit) {
        this.rewardCardLastFadeEmit = bucket;
        this.emitHud();
      }
    }
  }

  private showBanner(title: string, sub: string | null, duration: number): void {
    const bossAlive = this.isBossRoom && this.boss !== null && this.boss.hp > 0;
    if (bossAlive) {
      const isBossCallout = /^Phase\s+\d+/i.test(title) || /^Boss Enraged$/i.test(title);
      if (!isBossCallout) return;
    }
    this.bannerText = title;
    this.bannerSub = sub;
    this.bannerTimer = duration;
  }

  // Pointer & keyboard handlers
  public onPointerDown(e: PointerEvent): void {
    sound.unlock();
    if (
      this.phase !== 'playing' ||
      this.bossPromptActive ||
      this.pendingCorruptedAnomaly ||
      this.tutorialFrozen ||
      this.tutorialToHubFadePhase !== 'none'
    ) return;

    const rect = this.canvas.getBoundingClientRect();
    this.mouseScreenX = e.clientX - rect.left;
    this.mouseScreenY = e.clientY - rect.top;
    this.mouseWorldX = Math.round(this.mouseScreenX + this.camX);
    this.mouseWorldY = Math.round(this.mouseScreenY + this.camY);
    this.mouseInCanvas = true;
    this.lastInputDevice = 'keyboard_mouse';

    if (e.button === 2) {
      // Right click: Dash / Ram / Blink towards mouse cursor
      e.preventDefault();
      const dashDx = this.mouseWorldX - this.player.x;
      const dashDy = this.mouseWorldY - this.player.y;
      this.triggerDash(dashDx, dashDy);
      return;
    }
    if (e.button === 0) {
      // Left click: Fire weapon toward cursor (buffered if pressed during stasis freeze)
      this.isMouseDown = true;
      if (this.stasisFreezeTimer > 0) {
        this.stasisBufferedFire = true;
        return;
      }
      this.player.angle = Math.atan2(this.mouseWorldY - this.player.y, this.mouseWorldX - this.player.x);
      if (Math.abs(Math.cos(this.player.angle)) > 0.15) {
        this.heroFacingDir = Math.cos(this.player.angle) >= 0 ? 1 : -1;
      }
    }
  }

  /** Feeds normalized virtual joystick vector (magnitude 0..1) into player movement. */
  public setJoystickInput(x: number, y: number): void {
    if (this.pendingCorruptedAnomaly || this.bossPromptActive || this.tutorialFrozen) {
      this.joystickX = 0;
      this.joystickY = 0;
      return;
    }
    const mag = Math.hypot(x, y);
    if (mag > 1) {
      this.joystickX = x / mag;
      this.joystickY = y / mag;
    } else if (mag < 0.001) {
      this.joystickX = 0;
      this.joystickY = 0;
    } else {
      this.joystickX = x;
      this.joystickY = y;
    }
  }

  public onGamepadConnected(e: GamepadEvent): void {
    this.gamepadConnected = true;
    const name = e.gamepad.id ? e.gamepad.id.replace(/\s*\(.*?\)/g, '').trim().slice(0, 24) : 'Controller';
    this.showBanner('GAMEPAD CONNECTED', name || 'Controller', 2.0);
    this.triggerGamepadVibrate(140, 0.5, 0.3);
    this.emitHud();
  }

  public onGamepadDisconnected(_e: GamepadEvent): void {
    this.gamepadConnected = false;
    this.showBanner('GAMEPAD DISCONNECTED', null, 1.8);
    this.emitHud();
  }

  public triggerGamepadVibrate(duration = 120, weakMagnitude = 0.3, strongMagnitude = 0.2): void {
    if (typeof navigator === 'undefined' || !navigator.getGamepads) return;
    try {
      const gamepads = navigator.getGamepads();
      for (let i = 0; i < gamepads.length; i++) {
        const gp = gamepads[i];
        if (!gp) continue;
        const actuator = (gp as unknown as { vibrationActuator?: { playEffect: (type: string, opts: object) => Promise<unknown> } }).vibrationActuator;
        if (actuator && typeof actuator.playEffect === 'function') {
          actuator.playEffect('dual-rumble', {
            startDelay: 0,
            duration,
            weakMagnitude,
            strongMagnitude,
          }).catch(() => {});
        }
      }
    } catch {
      // Ignore vibration errors on unprivileged contexts
    }
  }

  private pollGamepad(_dt: number): void {
    if (typeof navigator === 'undefined' || !navigator.getGamepads) return;
    const gamepads = navigator.getGamepads();
    let gp: Gamepad | null = null;
    for (let i = 0; i < gamepads.length; i++) {
      const g = gamepads[i];
      if (g && g.connected) {
        gp = g;
        break;
      }
    }

    const connected = Boolean(gp);
    if (connected !== this.gamepadConnected) {
      this.gamepadConnected = connected;
      this.emitHud();
    }

    if (!gp) {
      this.gamepadMoveX = 0;
      this.gamepadMoveY = 0;
      this.gamepadAiming = false;
      this.isGamepadFiring = false;
      return;
    }

    const prev = this.lastGamepadButtonState;
    const curr = gp.buttons.map((b) => Boolean(b && b.pressed));
    const justPressed = (idx: number) => Boolean(curr[idx] && !prev[idx]);

    // Block all inputs during tutorial extraction fade-out or Hub entry fade-in so held buttons cannot skip/trigger anything
    if (
      this.tutorialToHubFadePhase !== 'none' ||
      (this.phase === 'hub' && this.hubState.fadePhase !== 'none')
    ) {
      this.gamepadMoveX = 0;
      this.gamepadMoveY = 0;
      this.gamepadAiming = false;
      this.isGamepadFiring = false;
      this.gamepadWasInMenu = true;
      this.gamepadMenuWaitRelease = true;
      this.lastGamepadButtonState = curr;
      return;
    }

    // Walkable Hub uses Left Stick / D-Pad to move and A (0) to interact when no terminal menu is open.
    if (
      this.phase === 'hub' &&
      !this.hubMenuOpen &&
      !this.isHubTunerDialogueBlocking() &&
      this.hubFactionDialogue === null
    ) {
      if (this.gamepadWasInMenu) {
        this.gamepadWasInMenu = false;
        this.gamepadMenuWaitRelease = Boolean(curr[0] || curr[1]);
        this.lastGamepadButtonState = curr;
        return;
      }
      if (this.gamepadMenuWaitRelease && !curr[0] && !curr[1]) {
        this.gamepadMenuWaitRelease = false;
      }
      let lx = gp.axes[0] ?? 0;
      let ly = gp.axes[1] ?? 0;
      if (curr[14]) lx = -1;
      if (curr[15]) lx = 1;
      if (curr[12]) ly = -1;
      if (curr[13]) ly = 1;
      const lLen = Math.hypot(lx, ly);
      const deadzone = 0.18;
      if (lLen > deadzone) {
        const scale = Math.min(1, (lLen - deadzone) / (1 - deadzone));
        this.gamepadMoveX = (lx / lLen) * scale;
        this.gamepadMoveY = (ly / lLen) * scale;
        this.lastInputDevice = 'gamepad';
      } else {
        this.gamepadMoveX = 0;
        this.gamepadMoveY = 0;
      }
      if (
        !this.gamepadMenuWaitRelease &&
        !this.isHubTunerDialogueBlocking() &&
        this.hubFactionDialogue === null &&
        justPressed(0) &&
        this.hubState.activeInteractable
      ) {
        this.lastInputDevice = 'gamepad';
        interactHubObject(
          this.hubState,
          (tab) => this.onHubInteract?.(tab),
          () => this.startHubTunerDialogue(),
          (room) => {
            if (room === 'menders') this.markOnboardingHubObjectUsed('door_menders');
            else if (room === 'harvest') this.markOnboardingHubObjectUsed('door_harvest');
            else if (room === 'chorus') this.markOnboardingHubObjectUsed('door_chorus');
            this.startHubFactionDialogue(room);
          },
          (id) => this.markOnboardingHubObjectUsed(id)
        );
      }
      this.gamepadAiming = false;
      this.isGamepadFiring = false;
      this.lastGamepadButtonState = curr;
      return;
    }

    // Pause gameplay controller inputs while any menu/overlay, Boss prompt, or Corrupted Anomaly modal is active.
    // React's useGamepadMenuNav owns D-Pad/Stick navigation, A confirm, and B cancel.
    if (
      this.phase !== 'playing' ||
      this.bossPromptActive ||
      this.pendingCorruptedAnomaly ||
      this.tutorialFrozen
    ) {
      this.gamepadMoveX = 0;
      this.gamepadMoveY = 0;
      this.gamepadAiming = false;
      this.isGamepadFiring = false;
      this.gamepadWasInMenu = true;
      this.lastGamepadButtonState = curr;
      return;
    }

    // Prevent A/B button presses used to confirm/dismiss a menu or dialogue from bleeding into gameplay actions
    if (this.gamepadWasInMenu) {
      this.gamepadWasInMenu = false;
      this.gamepadMenuWaitRelease = Boolean(curr[0] || curr[1]);
      this.lastGamepadButtonState = curr;
    }
    if (this.gamepadMenuWaitRelease) {
      if (!curr[0] && !curr[1]) {
        this.gamepadMenuWaitRelease = false;
      }
    }

    // Allow Gamepad A to confirm non-freezing Tuner lines without bleeding into Dash
    if (
      this.isTutorialRun &&
      this.tutorialNeedsConfirm &&
      !this.tutorialFrozen &&
      !this.gamepadMenuWaitRelease &&
      justPressed(0)
    ) {
      this.confirmTutorialDialogue();
      this.gamepadMenuWaitRelease = true;
      this.lastGamepadButtonState = curr;
      return;
    }

    // Start / Menu or Back: Pause
    if (justPressed(9) || justPressed(8)) {
      this.togglePause();
      this.lastGamepadButtonState = curr;
      return;
    }

    // Movement: Left stick with deadzone + D-pad buttons fallback
    let lx = gp.axes[0] ?? 0;
    let ly = gp.axes[1] ?? 0;
    if (curr[14]) lx = -1; // D-Pad Left
    if (curr[15]) lx = 1;  // D-Pad Right
    if (curr[12]) ly = -1; // D-Pad Up
    if (curr[13]) ly = 1;  // D-Pad Down

    const lLen = Math.hypot(lx, ly);
    const deadzone = 0.18;
    if (lLen > deadzone) {
      const scale = Math.min(1, (lLen - deadzone) / (1 - deadzone));
      this.gamepadMoveX = (lx / lLen) * scale;
      this.gamepadMoveY = (ly / lLen) * scale;
    } else {
      this.gamepadMoveX = 0;
      this.gamepadMoveY = 0;
    }

    // Aiming: Right stick with 0.15 deadzone (twin-stick aiming override)
    const rx = gp.axes[2] ?? 0;
    const ry = gp.axes[3] ?? 0;
    const rLen = Math.hypot(rx, ry);
    if (rLen > 0.15) {
      this.player.angle = Math.atan2(ry, rx);
      if (Math.abs(Math.cos(this.player.angle)) > 0.15) {
        this.heroFacingDir = Math.cos(this.player.angle) >= 0 ? 1 : -1;
      }
      this.gamepadAiming = true;
    } else {
      this.gamepadAiming = false;
    }

    if (lLen > deadzone || rLen > 0.15 || curr.some(Boolean)) {
      this.lastInputDevice = 'gamepad';
    }

    // Dash: A (0), LB (4), or LT (6)
    const canUseButton0 = !this.gamepadMenuWaitRelease;
    const canUseButton1 = !this.gamepadMenuWaitRelease;
    if ((canUseButton0 && justPressed(0)) || justPressed(4) || justPressed(6)) {
      if (this.gamepadMoveX !== 0 || this.gamepadMoveY !== 0) {
        this.triggerDash(this.gamepadMoveX, this.gamepadMoveY);
      } else {
        this.triggerDash();
      }
    }

    // Ability (Totem / Barricade / Decoy / Drone pulse): B (1) or X (2)
    if ((canUseButton1 && justPressed(1)) || justPressed(2)) {
      this.deployTotem();
    }

    // Super: Y (3) or R3 (11)
    if (justPressed(3) || justPressed(11)) {
      this.triggerSuper();
    }

    // Right Trigger (7) or Right Bumper (5): manual fire / beam hold
    this.isGamepadFiring = Boolean(curr[7] || curr[5]);

    this.lastGamepadButtonState = curr;
  }

  public onPointerMove(e: PointerEvent): void {
    if (this.phase !== 'playing' || this.bossPromptActive || this.pendingCorruptedAnomaly) return;

    const rect = this.canvas.getBoundingClientRect();
    this.mouseScreenX = e.clientX - rect.left;
    this.mouseScreenY = e.clientY - rect.top;
    this.mouseWorldX = Math.round(this.mouseScreenX + this.camX);
    this.mouseWorldY = Math.round(this.mouseScreenY + this.camY);
    this.mouseInCanvas = true;
    this.lastInputDevice = 'keyboard_mouse';

    this.player.angle = Math.atan2(this.mouseWorldY - this.player.y, this.mouseWorldX - this.player.x);
    if (Math.abs(Math.cos(this.player.angle)) > 0.15) {
      this.heroFacingDir = Math.cos(this.player.angle) >= 0 ? 1 : -1;
    }
  }

  public onPointerUp(e: PointerEvent): void {
    if (e.button === 0) {
      this.isMouseDown = false;
    }
  }

  public onKeyDown(e: KeyboardEvent): void {
    if (e.defaultPrevented) {
      return;
    }
    const key = e.key.toLowerCase();
    if (this.phase === 'playing' && this.pendingCorruptedAnomaly) {
      return;
    }
    const hubFading = this.phase === 'hub' && this.hubState.fadePhase !== 'none';
    if (this.tutorialToHubFadePhase !== 'none' || hubFading) {
      return;
    }
    const canTrackKeys =
      (this.phase === 'playing' && !this.bossPromptActive && !this.tutorialFrozen) ||
      (this.phase === 'hub' &&
        !this.hubMenuOpen &&
        !this.isHubTunerDialogueBlocking() &&
        this.hubFactionDialogue === null);
    if (canTrackKeys) {
      this.keys.add(key);
    }
    this.lastInputDevice = 'keyboard_mouse';

    if (this.phase === 'playing') {
      if (this.bossPromptActive || this.tutorialFrozen) {
        return;
      }
      if (key === ' ' || key === 'shift') {
        e.preventDefault();
        if (!e.repeat) {
          let kx = 0;
          let ky = 0;
          if (this.keys.has('arrowleft') || this.keys.has('a')) kx -= 1;
          if (this.keys.has('arrowright') || this.keys.has('d')) kx += 1;
          if (this.keys.has('arrowup') || this.keys.has('w')) ky -= 1;
          if (this.keys.has('arrowdown') || this.keys.has('s')) ky += 1;
          if (kx !== 0 || ky !== 0) {
            this.triggerDash(kx, ky);
          } else {
            this.triggerDash(this.mouseWorldX - this.player.x, this.mouseWorldY - this.player.y);
          }
        }
      } else if (key === 'e' || key === '1') {
        e.preventDefault();
        this.deployTotem();
      } else if (key === 'q' || key === 'f' || key === '2') {
        e.preventDefault();
        this.triggerSuper();
      } else if (key === 'escape' || key === 'p') {
        e.preventDefault();
        this.togglePause();
      } else if (import.meta.env.DEV && key === 'm' && !e.repeat) {
        this.devMuzzleDebug = !this.devMuzzleDebug;
      } else if (import.meta.env.DEV && key === 'l' && !e.repeat) {
        this.devLegSeamDebug = !this.devLegSeamDebug;
      }
    } else if (
      this.phase === 'hub' &&
      !this.hubMenuOpen &&
      !this.isHubTunerDialogueBlocking() &&
      this.hubFactionDialogue === null &&
      !e.repeat &&
      key === 'e'
    ) {
      if (
        interactHubObject(
          this.hubState,
          (tab) => this.onHubInteract?.(tab),
          () => this.startHubTunerDialogue(),
          (room) => {
            if (room === 'menders') this.markOnboardingHubObjectUsed('door_menders');
            else if (room === 'harvest') this.markOnboardingHubObjectUsed('door_harvest');
            else if (room === 'chorus') this.markOnboardingHubObjectUsed('door_chorus');
            this.startHubFactionDialogue(room);
          },
          (id) => this.markOnboardingHubObjectUsed(id)
        )
      ) {
        e.preventDefault();
      }
    } else if (this.phase === 'hub' && !this.hubMenuOpen && import.meta.env.DEV && !e.repeat && key === 'l') {
      this.devLegSeamDebug = !this.devLegSeamDebug;
    } else if (this.phase === 'paused' && key === 'p') {
      e.preventDefault();
      this.togglePause();
    }
  }

  public onKeyUp(e: KeyboardEvent): void {
    this.keys.delete(e.key.toLowerCase());
  }

  /**
   * Call from app pause / background / close lifecycle hooks to save the full
   * active run without overwriting or deleting an existing save while in menus.
   */
  public persistCurrentRunState(): void {
    if (this.isTutorialRun) return;
    if (this.phase === 'playing' || this.phase === 'paused') {
      if (!this.isExtracting && this.roomClearDelay > 0 && (this.isBossRoom || this.isBonusRoom)) {
        this.pendingBonusChest = calcBonusChest(this.bonusDepth + 1);
        this.persistRunSnapshot('extraction');
      } else {
        this.persistRunSnapshot('playing');
      }
    } else if (this.phase === 'loot') {
      this.persistRunSnapshot('loot', this.lootIsBoss);
    } else if (this.phase === 'sector_choice') {
      this.persistRunSnapshot('sector_choice');
    } else if (this.phase === 'extraction') {
      this.persistRunSnapshot('extraction');
    }
  }

  private getArenaForSectorRoom(room: SectorRoom | undefined): ArenaRect {
    const { baseW, baseH, sidePad } = this.computeBaseArenaDims();
    const roomScale = room?.scale ?? 1.0;
    const roomW = Math.max(280, Math.round(baseW * SECTOR_ROOM_SCALE * roomScale));
    const roomH = Math.max(200, Math.round(baseH * SECTOR_ROOM_SCALE * roomScale));
    const worldViewW = Math.max(this.viewW, roomW + sidePad * 2);
    const roomY =
      roomScale < 1.0
        ? this.topInset + Math.round((baseH - roomH) / 2)
        : this.topInset;
    return {
      x: Math.round((worldViewW - roomW) / 2),
      y: roomY,
      w: roomW,
      h: roomH,
    };
  }

  private cloneSectorMapState(src: SectorMapState, forRestore = false): SectorMapState {
    const rooms = src.rooms.map((r) => ({
      ...r,
      doors: { ...r.doors },
      props: Array.isArray(r.props)
        ? r.props.map((p) => ({
            ...p,
            damageCooldown: forRestore ? 0 : p.damageCooldown,
          }))
        : [],
      obstacles: Array.isArray(r.obstacles) ? r.obstacles.map((o) => ({ ...o })) : [],
    }));
    const safeRoomId =
      typeof src.currentRoomId === 'number' && src.currentRoomId >= 0 && src.currentRoomId < rooms.length
        ? src.currentRoomId
        : 0;
    return {
      ...src,
      currentRoomId: safeRoomId,
      rooms,
      terminalAmbushPos: src.terminalAmbushPos ? { ...src.terminalAmbushPos } : null,
      terminalAmbushEnemyIds: Array.isArray(src.terminalAmbushEnemyIds)
        ? [...src.terminalAmbushEnemyIds]
        : [],
      trapAmbushEnemyIds: Array.isArray(src.trapAmbushEnemyIds) ? [...src.trapAmbushEnemyIds] : [],
      purgeElapsedSec:
        typeof src.purgeElapsedSec === 'number' && Number.isFinite(src.purgeElapsedSec)
          ? Math.max(0, src.purgeElapsedSec)
          : 0,
      doorCooldown: forRestore ? Math.max(0.45, src.doorCooldown ?? 0) : src.doorCooldown,
      transitionTimer: forRestore ? 0 : src.transitionTimer,
      transitionEnterDir: forRestore ? null : src.transitionEnterDir,
    };
  }

  private serializeEnemy(e: Enemy, rect: ArenaRect): SavedEnemyState {
    const aw = Math.max(1, rect.w);
    const ah = Math.max(1, rect.h);
    const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
    return {
      id: e.id,
      kind: e.kind,
      xNorm: clamp01((e.x - rect.x) / aw),
      yNorm: clamp01((e.y - rect.y) / ah),
      vx: e.vx,
      vy: e.vy,
      radius: e.radius,
      hp: Math.ceil(e.hp),
      maxHp: e.maxHp,
      speed: e.speed,
      damage: e.damage,
      angle: e.angle,
      stunTimer: e.stunTimer,
      shootTimer: e.shootTimer,
      telegraph: e.telegraph,
      shardValue: e.shardValue,
      scoreValue: e.scoreValue,
    };
  }

  private deserializeEnemy(se: SavedEnemyState, rect: ArenaRect): Enemy {
    return {
      id: se.id,
      kind: se.kind,
      x: rect.x + se.xNorm * rect.w,
      y: rect.y + se.yNorm * rect.h,
      vx: se.vx,
      vy: se.vy,
      radius: se.radius,
      hp: Math.max(1, se.hp),
      maxHp: Math.max(1, se.maxHp),
      speed: se.speed,
      damage: se.damage,
      angle: se.angle,
      hitFlash: 0,
      stunTimer: Math.max(0, se.stunTimer ?? 0),
      shootTimer: Math.max(0.35, se.shootTimer ?? 1.5),
      telegraph: 0,
      shardValue: se.shardValue,
      scoreValue: se.scoreValue,
    };
  }

  private makeChestOrbProps(
    idx: number,
    total: number
  ): Pick<
    ShardDrop,
    'z' | 'vz' | 'spawnDelay' | 'popped' | 'bounceCount' | 'sparkleTimer' | 'isChestDrop'
  > {
    const reducedMotion = this.arenaRenderer.getReducedMotion();
    const seed =
      (Math.imul(this.chestPopSeq++, 2654435761) +
        Math.imul(idx, 1013904223) +
        Math.imul(total, 1664525)) >>>
      0;
    const r1 = (seed & 0xffff) / 0xffff;
    const r2 = ((seed >>> 16) & 0xffff) / 0xffff;
    const spawnDelay = 0.7 + (r2 * 2 - 1) * 0.1; // 0.6..0.8s without touching gameplay RNG
    if (reducedMotion) {
      return {
        z: 0,
        vz: 0,
        spawnDelay,
        popped: true,
        bounceCount: 2,
        sparkleTimer: 0.05,
        isChestDrop: true,
      };
    }
    return {
      z: 0,
      vz: 150 + r1 * 60, // 150..210 without touching gameplay RNG
      spawnDelay,
      popped: false,
      bounceCount: 0,
      sparkleTimer: 0,
      isChestDrop: true,
    };
  }

  private serializeShardDrop(sd: ShardDrop, rect: ArenaRect): SavedShardDropState {
    const aw = Math.max(1, rect.w);
    const ah = Math.max(1, rect.h);
    const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
    return {
      xNorm: clamp01((sd.x - rect.x) / aw),
      yNorm: clamp01((sd.y - rect.y) / ah),
      vx: sd.vx,
      vy: sd.vy,
      value: sd.value,
      life: sd.life,
      bob: sd.bob,
      kind: sd.kind,
      z: sd.z ?? 0,
      vz: sd.vz ?? 0,
      spawnDelay: sd.spawnDelay ?? 0,
      popped: sd.popped ?? false,
      bounceCount: sd.bounceCount ?? 0,
      isChestDrop: sd.isChestDrop ?? false,
    };
  }

  private deserializeShardDrop(sd: SavedShardDropState, rect: ArenaRect): ShardDrop {
    return {
      x: rect.x + sd.xNorm * rect.w,
      y: rect.y + sd.yNorm * rect.h,
      vx: sd.vx,
      vy: sd.vy,
      value: sd.value,
      life: Math.max(0.5, sd.life),
      bob: sd.bob,
      kind: sd.kind,
      z: typeof sd.z === 'number' && Number.isFinite(sd.z) ? Math.max(0, sd.z) : 0,
      vz: typeof sd.vz === 'number' && Number.isFinite(sd.vz) ? sd.vz : 0,
      spawnDelay:
        typeof sd.spawnDelay === 'number' && Number.isFinite(sd.spawnDelay)
          ? Math.max(0, sd.spawnDelay)
          : 0,
      popped: Boolean(sd.popped),
      bounceCount:
        typeof sd.bounceCount === 'number' && Number.isFinite(sd.bounceCount)
          ? Math.max(0, Math.floor(sd.bounceCount))
          : 0,
      isChestDrop: Boolean(sd.isChestDrop),
    };
  }

  private persistRunSnapshot(
    resumeTarget: 'playing' | 'loot' | 'sector_choice' | 'extraction',
    lootIsBoss = false
  ): void {
    if (this.isTutorialRun) return;
    try {
      const aw = Math.max(1, this.arena.w);
      const ah = Math.max(1, this.arena.h);
      const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

      const serializedEnemies: SavedEnemyState[] =
        resumeTarget === 'playing' || (resumeTarget === 'loot' && Boolean(this.sectorMap))
          ? this.enemies
              .filter((e) => e.hp > 0)
              .map((e) => this.serializeEnemy(e, this.arena))
          : [];

      const serializedShardDrops: SavedShardDropState[] | undefined =
        this.shardDrops.length > 0
          ? this.shardDrops.map((sd) => this.serializeShardDrop(sd, this.arena))
          : undefined;

      let serializedRoomEnemies: Record<number, SavedEnemyState[]> | undefined;
      let serializedRoomShards: Record<number, SavedShardDropState[]> | undefined;
      if (this.sectorMap) {
        const enemyMap: Record<number, SavedEnemyState[]> = {};
        for (const [roomId, list] of this.sectorRoomEnemies.entries()) {
          const alive = list.filter((e) => e.hp > 0);
          if (alive.length > 0) {
            const roomArena = this.getArenaForSectorRoom(this.sectorMap.rooms[roomId]);
            enemyMap[roomId] = alive.map((e) => this.serializeEnemy(e, roomArena));
          }
        }
        if (Object.keys(enemyMap).length > 0) {
          serializedRoomEnemies = enemyMap;
        }
        const shardMap: Record<number, SavedShardDropState[]> = {};
        for (const [roomId, list] of this.sectorRoomShards.entries()) {
          if (list.length > 0) {
            const roomArena = this.getArenaForSectorRoom(this.sectorMap.rooms[roomId]);
            shardMap[roomId] = list.map((sd) => this.serializeShardDrop(sd, roomArena));
          }
        }
        if (Object.keys(shardMap).length > 0) {
          serializedRoomShards = shardMap;
        }
      }

      const serializedBoss: SavedBossState | null =
        resumeTarget === 'playing' && this.boss && this.boss.hp > 0
          ? {
              id: this.boss.id,
              kind: this.boss.kind,
              name: this.boss.name,
              xNorm: clamp01((this.boss.x - this.arena.x) / aw),
              yNorm: clamp01((this.boss.y - this.arena.y) / ah),
              homeYNorm: clamp01((this.boss.homeY - this.arena.y) / ah),
              radius: this.boss.radius,
              hp: Math.ceil(this.boss.hp),
              maxHp: this.boss.maxHp,
              phase: this.boss.phase,
              phase2: this.boss.phase2,
              invulnTimer: this.boss.invulnTimer,
              fightTime: this.boss.fightTime,
              enraged: this.boss.enraged,
              ringOffset: this.boss.ringOffset,
              patternIndex: this.boss.patternIndex,
              angle: this.boss.angle,
              driftPhase: this.boss.driftPhase,
              damage: this.boss.damage,
              arcNodes: this.boss.arcNodes
                ? {
                    centerXNorm: clamp01((this.boss.arcNodes.centerX - this.arena.x) / aw),
                    centerYNorm: clamp01((this.boss.arcNodes.centerY - this.arena.y) / ah),
                    orbitR: this.boss.arcNodes.orbitR,
                    angle: this.boss.arcNodes.angle,
                    angVel: this.boss.arcNodes.angVel,
                    life: this.boss.arcNodes.life,
                    maxLife: this.boss.arcNodes.maxLife,
                    warmup: this.boss.arcNodes.warmup,
                    damage: this.boss.arcNodes.damage,
                  }
                : null,
            }
          : null;

      const serializedIcePatches: SavedIcePatchState[] =
        resumeTarget === 'playing'
          ? this.icePatches.map((ip) => ({
              xNorm: clamp01((ip.x - this.arena.x) / aw),
              yNorm: clamp01((ip.y - this.arena.y) / ah),
              radius: ip.radius,
              life: ip.life,
              maxLife: ip.maxLife,
            }))
          : [];

      const serializedArcStrikes: SavedArcStrikeState[] =
        resumeTarget === 'playing'
          ? this.arcStrikes.map((st) => ({
              xNorm: clamp01((st.x - this.arena.x) / aw),
              yNorm: clamp01((st.y - this.arena.y) / ah),
              radius: st.radius,
              timer: st.timer,
              maxTimer: st.maxTimer,
              damage: st.damage,
            }))
          : [];

      const serializedElectricTrails: SavedElectricTrailState[] =
        resumeTarget === 'playing'
          ? this.electricTrails.map((tr) => ({
              xNorm: clamp01((tr.x - this.arena.x) / aw),
              yNorm: clamp01((tr.y - this.arena.y) / ah),
              radius: tr.radius,
              life: tr.life,
              maxLife: tr.maxLife,
              damage: tr.damage,
            }))
          : [];

      const perksCopy = this.perks.map((p) => ({ ...p }));
      const unsecuredCopy = perksCopy.filter((p) => Boolean(p.unsecured));

      const snap: SavedRunSnapshot = {
        version: 3,
        room: this.room,
        wave: this.wave,
        shards: this.shards,
        kills: this.kills,
        score: this.score,
        hp: Math.max(1, Math.round(this.player.hp)),
        runTimeSec: this.runTimeSec,
        stats: { ...this.stats },
        perks: perksCopy,
        unsecuredLoot: unsecuredCopy,
        weapon: this.weapon ? { ...this.weapon } : null,
        classId: this.classId,
        factionId: this.factionId,
        bossDefeatedThisRun: this.bossDefeatedThisRun,
        roomsClearedThisRun: this.roomsClearedThisRun,
        superCharge: this.superCharge,
        totemAvailableCharges: this.totemAvailableCharges,
        totemCooldownLeft: this.totemCooldownLeft,
        dashCooldownLeft: this.dashCooldownLeft,
        earthShieldCharges: this.earthShieldCharges,
        earthShieldRegenLeft: this.earthShieldRegenLeft,
        isBonusRoom: this.isBonusRoom,
        bonusDepth: this.bonusDepth,
        pendingBonusChest: this.pendingBonusChest,
        lastChestReward: this.lastChestReward,
        isBossRoom: this.isBossRoom,
        resumeTarget,
        sectorModifier: this.sectorModifier,
        sectorVolatileOption: this.sectorVolatileOption,
        gameMode: this.gameMode,
        difficultyTier: this.difficultyTier,
        activeLairModifiers: Array.from(this.activeLairModifiers),
        isExtracting: resumeTarget === 'playing' ? this.isExtracting : false,
        tetherProgress:
          resumeTarget === 'playing' && this.isExtracting ? this.tetherProgress : 0,
        tetherSpawnTimer:
          resumeTarget === 'playing' && this.isExtracting ? this.tetherSpawnTimer : 0,
        salvageBeacon:
          resumeTarget === 'playing' && this.salvageBeacon && !this.salvageBeacon.activated
            ? {
                xNorm: clamp01((this.salvageBeacon.x - this.arena.x) / aw),
                yNorm: clamp01((this.salvageBeacon.y - this.arena.y) / ah),
                radius: this.salvageBeacon.radius,
                activeTimer: this.salvageBeacon.activeTimer,
                activeDuration: this.salvageBeacon.activeDuration,
                activated: this.salvageBeacon.activated,
              }
            : null,
        lootIsBoss,
        lootRerollsLeft: this.lootRerollsLeft,
        isWindfallBonus: this.isWindfallBonus,
        pendingWindfall: this.pendingWindfall,
        startingPerkBaseId: this.startingPerkBaseId,
        runStartingPerkXp: this.runStartingPerkXp,
        runWeaponXp: this.runWeaponXp,
        runSeasonalCoreXp: this.runSeasonalCoreXp,
        stabilizerCharges: this.stabilizerCharges,
        stabilizerCooldownLeft: this.stabilizerCooldownLeft,
        stabilizerCheatDeathUsed: this.stabilizerCheatDeathUsed,
        activeMidRunPerkIds: [...this.activeMidRunPerkIds],
        sectorLootSource: resumeTarget === 'loot' ? this.sectorLootSource : null,
        sectorLootCount: this.sectorLootCount,
        sectorLootUpgradeBias: this.sectorLootUpgradeBias,
        activeContract: this.activeContract ? { ...this.activeContract } : null,
        savedLootOffers:
          resumeTarget === 'loot'
            ? this.savedLootOffers.map((o) => ({ ...o }))
            : undefined,
        rngSeed: this.rngSeed,
        rngState: this.rng.getState(),
        playerXNorm: clamp01((this.player.x - this.arena.x) / aw),
        playerYNorm: clamp01((this.player.y - this.arena.y) / ah),
        nextEnemyId: this.nextEnemyId,
        spawnQueue: resumeTarget === 'playing' ? [...this.spawnQueue] : undefined,
        spawnTimer: resumeTarget === 'playing' ? this.spawnTimer : undefined,
        enemies:
          resumeTarget === 'playing' || (resumeTarget === 'loot' && Boolean(this.sectorMap))
            ? serializedEnemies
            : undefined,
        boss: resumeTarget === 'playing' ? serializedBoss : undefined,
        icePatches: resumeTarget === 'playing' ? serializedIcePatches : undefined,
        arcStrikes: resumeTarget === 'playing' ? serializedArcStrikes : undefined,
        electricTrails: resumeTarget === 'playing' ? serializedElectricTrails : undefined,
        stormSpikePatches:
          resumeTarget === 'playing' && this.stormSpikePatches.length > 0
            ? this.stormSpikePatches.map((sp) => ({ ...sp }))
            : undefined,
        shotCounter: this.shotCounter,
        insuranceActive: this.insuranceActive,
        supplyApplied: this.supplyApplied,
        bailoutAvailable: this.bailoutAvailable,
        reviveAvailable: this.reviveAvailable,
        sectorMap: this.sectorMap ? this.cloneSectorMapState(this.sectorMap, false) : null,
        sectorRoomEnemies: serializedRoomEnemies,
        sectorRoomShards: serializedRoomShards,
        shardDrops: serializedShardDrops,
        brokenPropIds: this.brokenPropIds.size > 0 ? Array.from(this.brokenPropIds) : undefined,
        activeAnomaly:
          this.sectorMap && this.sectorMap.rooms[this.sectorMap.currentRoomId]?.role === 'boss'
            ? null
            : this.activeAnomaly,
        overclockBuff: this.overclockBuff ? { ...this.overclockBuff } : null,
        corruptedAnomaly: this.corruptedAnomaly ? { ...this.corruptedAnomaly } : null,
        pendingCorruptedAnomaly: this.pendingCorruptedAnomaly ? { ...this.pendingCorruptedAnomaly } : null,
      };
      localStorage.setItem(RUN_STORAGE_KEY, JSON.stringify(snap));
    } catch {
      // Ignore storage quota issues
    }
  }

  private loadRunSnapshot(): SavedRunSnapshot | null {
    try {
      const raw =
        localStorage.getItem(RUN_STORAGE_KEY) ??
        localStorage.getItem(LEGACY_RUN_STORAGE_KEY_V2);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as SavedRunSnapshot;
      if (!parsed || (parsed.version !== 3 && parsed.version !== 2) || !parsed.stats) {
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  }

  private getSavedRunSummary(): SavedRunSummary | null {
    const snap = this.loadRunSnapshot();
    if (!snap) return null;
    const perkCount = Array.isArray(snap.perks) ? snap.perks.length : 0;
    const unsecuredCount = Array.isArray(snap.perks)
      ? snap.perks.filter((p) => Boolean(p.unsecured)).length
      : 0;
    const safeRoom = Math.max(1, Number(snap.room) || 1);
    const sm = snap.sectorMap;
    const smRoom = sm?.rooms?.[sm.currentRoomId];
    return {
      room: safeRoom,
      act: getActForRoom(safeRoom),
      roundInAct: Math.min(ROUNDS_PER_ACT, ((safeRoom - 1) % ROUNDS_PER_ACT) + 1),
      wave: snap.wave ?? 1,
      isBonusRoom: Boolean(snap.isBonusRoom),
      bonusDepth: snap.bonusDepth ?? 0,
      shards: snap.shards ?? 0,
      perkCount,
      unsecuredCount,
      isLootScreen: snap.resumeTarget === 'loot',
      isSectorChoiceScreen: snap.resumeTarget === 'sector_choice',
      isExtractionScreen: snap.resumeTarget === 'extraction',
      isExtracting: snap.resumeTarget === 'playing' && Boolean(snap.isExtracting),
      contractTitle: snap.activeContract?.title,
      contractProgress: snap.activeContract
        ? `${snap.activeContract.currentValue}/${snap.activeContract.targetValue}`
        : undefined,
      contractCompleted: snap.activeContract?.completed,
      classId: snap.classId,
      lairIndex: sm?.lairIndex,
      sectorRoomLabel: smRoom?.label,
      isBossRoom: Boolean(
        snap.isBossRoom ||
          (sm && sm.currentRoomId === sm.bossRoomId && sm.bossEngaged && !sm.bossDefeated)
      ),
    };
  }

  private clearRunSnapshot(): void {
    try {
      localStorage.removeItem(RUN_STORAGE_KEY);
      localStorage.removeItem(LEGACY_RUN_STORAGE_KEY_V2);
      localStorage.removeItem(LEGACY_RUN_STORAGE_KEY);
    } catch {
      // Ignore storage issues
    }
  }

  private update(dt: number): void {
    this.worldTime += dt;
    this.pollGamepad(dt);

    // Advance purely cosmetic room assembly animation
    this.arenaRenderer.update(dt);

    if (this.screenFlash > 0) {
      this.screenFlash = Math.max(0, this.screenFlash - dt * 2.6);
    }
    if (this.shakeIntensity > 0) {
      this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 42);
    }
    if (Math.abs(this.shakeDirX) > 0.05 || Math.abs(this.shakeDirY) > 0.05) {
      const decay = Math.max(0, 1 - dt * 32);
      this.shakeDirX *= decay;
      this.shakeDirY *= decay;
    } else {
      this.shakeDirX = 0;
      this.shakeDirY = 0;
    }
    if (this.dragCueAlpha > 0) {
      this.dragCueAlpha = Math.max(0, this.dragCueAlpha - dt * 1.9);
    }

    // Short fade to black on tutorial extraction completion before entering the Hub
    if (this.tutorialToHubFadePhase === 'out') {
      const prevAlpha = this.tutorialToHubFadeAlpha;
      this.tutorialToHubFadeTimer += dt;
      this.tutorialToHubFadeAlpha = Math.min(
        1,
        Math.max(0.25, Math.ceil((this.tutorialToHubFadeTimer / TUTORIAL_TO_HUB_FADE_OUT_DUR) * 4) / 4)
      );
      this.updateEffects(dt);
      this.glitchFx.update(dt);
      this.compilerFx.update(dt);
      if (this.tutorialToHubFadeTimer >= TUTORIAL_TO_HUB_FADE_OUT_DUR) {
        this.finishTutorialToHubTransition();
      } else if (prevAlpha !== this.tutorialToHubFadeAlpha) {
        this.emitHud();
      }
      return;
    }

    // Walkable Hub scene (movement + collision + interaction only, no combat or timers)
    if (this.phase === 'hub') {
      this.hubState.onboardingStep = this.meta.onboardingStep;
      const tunerBlocking = this.isHubTunerDialogueBlocking();
      this.hubState.tunerDialogueActive = tunerBlocking;
      this.hubState.visitedFactions = this.meta.onboardingVisitedFactions ?? [];
      this.hubState.usedHubObjects = this.meta.onboardingUsedHubObjects ?? [];
      this.hubState.factionDialogueActive = this.hubFactionDialogue !== null;
      const prevHubFadePhase = this.hubState.fadePhase;
      const prevHubFadeAlpha = this.hubState.fadeAlpha;
      const hubFrozen =
        this.hubMenuOpen ||
        tunerBlocking ||
        this.hubFactionDialogue !== null ||
        prevHubFadePhase !== 'none';
      let kx = this.gamepadMoveX;
      let ky = this.gamepadMoveY;
      if (!hubFrozen) {
        if (this.keys.has('arrowleft') || this.keys.has('a')) kx -= 1;
        if (this.keys.has('arrowright') || this.keys.has('d')) kx += 1;
        if (this.keys.has('arrowup') || this.keys.has('w')) ky -= 1;
        if (this.keys.has('arrowdown') || this.keys.has('s')) ky += 1;
      }
      updateHubScene(this.hubState, dt, this.arena, kx, ky, hubFrozen);
      if (
        this.meta.onboardingStep === 'hub_intro' &&
        (prevHubFadeAlpha !== this.hubState.fadeAlpha || prevHubFadePhase !== this.hubState.fadePhase)
      ) {
        if (prevHubFadePhase !== 'none' && this.hubState.fadePhase === 'none') {
          this.keys.clear();
          this.isMouseDown = false;
          this.activePointerId = null;
          this.gamepadWasInMenu = true;
          this.gamepadMenuWaitRelease = true;
        }
        this.emitHud();
      }
      if (
        this.meta.onboardingStep === 'faction_tour' &&
        this.hubState.roomId === 'hub' &&
        this.hubState.fadePhase !== 'out' &&
        this.hasVisitedAllOnboardingFactions()
      ) {
        this.meta.onboardingStep = 'core_terminal';
        this.hubState.onboardingStep = 'core_terminal';
        saveMetaProgress(this.meta);
        this.emitHud();
      }
      return;
    }

    if (this.pendingCorruptedAnomaly) {
      this.updateEffects(dt);
      this.glitchFx.update(dt);
      this.compilerFx.update(dt);
      this.player.angle = -Math.PI / 2 + Math.sin(this.worldTime * 1.4) * 0.08;
      this.updateHeroVisuals(dt, false);
      return;
    }

    // Idle animation on title / loot / gameover screens or while pre-boss prompt is open
    if (this.phase !== 'playing' || this.bossPromptActive || this.tutorialFrozen) {
      this.updateEffects(dt);
      this.glitchFx.update(dt);
      this.compilerFx.update(dt);
      this.player.angle = -Math.PI / 2 + Math.sin(this.worldTime * 1.4) * 0.08;
      this.updateHeroVisuals(dt, false);
      return;
    }

    // Orphaned Stabilizer lead frame (1 frame visible before the freeze lands)
    if (this.stasisLeadFramesLeft > 0) {
      this.stasisLeadFramesLeft -= 1;
      if (this.stasisLeadFramesLeft <= 0) {
        this.stasisFreezeTimer = STASIS_FREEZE_TUNING.freezeSec;
        this.stasisFreezeElapsed = 0;
        this.hitStopTimer = Math.max(this.hitStopTimer, STASIS_FREEZE_TUNING.freezeSec);
      }
    }

    // Orphaned Stabilizer active freeze (0.2s real-time hold; invuln & cooldown timers still tick)
    if (this.stasisFreezeTimer > 0) {
      this.stasisFreezeTimer = Math.max(0, this.stasisFreezeTimer - dt);
      this.stasisFreezeElapsed += dt;
      this.hitStopTimer = Math.max(0, this.hitStopTimer - dt);
      if (this.player.invulnTimer > 0) {
        this.player.invulnTimer = Math.max(0, this.player.invulnTimer - dt);
      }
      if (this.stabilizerCooldownLeft > 0) {
        this.stabilizerCooldownLeft = Math.max(0, this.stabilizerCooldownLeft - dt);
      }
      if (this.totemCooldownLeft > 0 && this.totemAvailableCharges < this.stats.totemCharges) {
        this.totemCooldownLeft = Math.max(0, this.totemCooldownLeft - dt);
      }
      if (this.isMouseDown || this.isGamepadFiring) {
        this.stasisBufferedFire = true;
      }
      if (this.stasisFreezeTimer <= 0) {
        const reducedMotion = this.arenaRenderer.getReducedMotion();
        this.hitStopTimer = 0;
        this.stasisFlashFrames = 1;
        this.stasisVeilDissolveTimer = reducedMotion ? 0 : STASIS_FREEZE_TUNING.veilDissolveSec;
        this.stasisSweepAfterRelease = reducedMotion ? 0 : STASIS_FREEZE_TUNING.releaseSec;
        this.stasisRings.push({
          x: this.stasisCenterX,
          y: this.stasisCenterY,
          maxRadius: this.stasisPulseRadius,
          elapsed: 0,
          duration: STASIS_FREEZE_TUNING.releaseSec,
          isCheatDeath: true,
          cracksDuration: reducedMotion ? 0 : 0.4,
        });
        for (const fp of this.stasisFrozenProjectiles) {
          this.spawnStasisShatterShards(fp.x, fp.y, '#3FE0E0', reducedMotion ? 0 : 4);
        }
        this.stasisFrozenProjectiles = [];
        for (const e of this.enemies) {
          if (e.hp > 0) {
            this.stasisEnemyFlashTimers.set(e.id, 0.14);
          }
        }
        this.stasisOverrideTextTimer = STASIS_FREEZE_TUNING.textSec;
        this.stasisOverrideTextX = this.player.x;
        this.stasisOverrideTextY = this.player.y - 44;
      }
      return;
    }

    // Flush any inputs buffered during the stasis freeze on the first live frame
    if (this.stasisBufferedDash || this.stasisBufferedAbility || this.stasisBufferedSuper || this.stasisBufferedFire) {
      const dash = this.stasisBufferedDash;
      const ability = this.stasisBufferedAbility;
      const superAct = this.stasisBufferedSuper;
      const fireAct = this.stasisBufferedFire;
      this.stasisBufferedDash = null;
      this.stasisBufferedAbility = false;
      this.stasisBufferedSuper = false;
      this.stasisBufferedFire = false;
      if (superAct) this.triggerSuper();
      if (ability) this.deployTotem();
      if (dash) this.triggerDash(dash.dirX, dash.dirY);
      if (fireAct) this.player.fireTimer = 0;
    }

    // Tick post-freeze visuals during normal-speed play
    if (this.stasisVeilDissolveTimer > 0) {
      this.stasisVeilDissolveTimer = Math.max(0, this.stasisVeilDissolveTimer - dt);
    }
    if (this.stasisSweepAfterRelease > 0) {
      this.stasisSweepAfterRelease = Math.max(0, this.stasisSweepAfterRelease - dt);
    }
    if (this.stasisOverrideTextTimer > 0) {
      this.stasisOverrideTextTimer = Math.max(0, this.stasisOverrideTextTimer - dt);
    }
    for (let i = this.stasisRings.length - 1; i >= 0; i--) {
      const r = this.stasisRings[i];
      r.elapsed += dt;
      if (r.elapsed >= r.duration + r.cracksDuration) {
        this.stasisRings.splice(i, 1);
      }
    }
    for (let i = this.stasisShatterShards.length - 1; i >= 0; i--) {
      const sh = this.stasisShatterShards[i];
      sh.life -= dt;
      sh.x += sh.vx * dt;
      sh.y += sh.vy * dt;
      sh.vx *= Math.pow(0.9, dt * 60);
      sh.vy *= Math.pow(0.9, dt * 60);
      if (sh.life <= 0) this.stasisShatterShards.splice(i, 1);
    }
    for (const [id, left] of this.stasisEnemyFlashTimers.entries()) {
      if (left - dt <= 0) this.stasisEnemyFlashTimers.delete(id);
      else this.stasisEnemyFlashTimers.set(id, left - dt);
    }
    if (this.stasisFrozenProjTimer > 0) {
      this.stasisFrozenProjTimer = Math.max(0, this.stasisFrozenProjTimer - dt);
      if (this.stasisFrozenProjTimer <= 0) {
        const reducedMotion = this.arenaRenderer.getReducedMotion();
        for (const fp of this.stasisFrozenProjectiles) {
          this.spawnStasisShatterShards(fp.x, fp.y, '#3FE0E0', reducedMotion ? 0 : 4);
        }
        this.stasisFrozenProjectiles = [];
      }
    }
    if (this.stasisEnemyFreezeTimers.size > 0) {
      const aliveIds = new Set<number>();
      for (const e of this.enemies) {
        if (e.hp > 0) aliveIds.add(e.id);
      }
      for (const id of this.stasisEnemyFreezeTimers.keys()) {
        if (!aliveIds.has(id)) this.stasisEnemyFreezeTimers.delete(id);
      }
    }

    // Brief hit-stop for juicy Super impact
    if (this.hitStopTimer > 0) {
      this.hitStopTimer -= dt;
      this.updateEffects(dt * 0.35);
      this.glitchFx.update(dt * 0.35);
      this.compilerFx.update(dt * 0.35);
      return;
    }

    this.runTimeSec += dt;
    if (
      import.meta.env.DEV &&
      this.runTelemetry &&
      this.phase === 'playing' &&
      this.sectorMap?.purgeActive &&
      (this.enemies.length > 0 || Boolean(this.boss && this.boss.hp > 0))
    ) {
      this.runTelemetry.purgeSecondsInCombat += dt;
    }
    this.autoSaveAccum += dt;
    if (this.autoSaveAccum >= 2.5) {
      this.autoSaveAccum = 0;
      this.persistCurrentRunState();
    }

    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) {
        this.bannerText = null;
        this.bannerSub = null;
      }
    }

    this.updateRewardCards(dt);

    if (this.corruptedAnomaly?.id === 'unstable-capacitor' && this.phase === 'playing') {
      const isStandingStill =
        Math.hypot(this.player.vx, this.player.vy) < 6 &&
        !this.keys.has('arrowleft') &&
        !this.keys.has('arrowright') &&
        !this.keys.has('arrowup') &&
        !this.keys.has('arrowdown') &&
        !this.keys.has('a') &&
        !this.keys.has('d') &&
        !this.keys.has('w') &&
        !this.keys.has('s') &&
        this.gamepadMoveX === 0 &&
        this.gamepadMoveY === 0;
      if (isStandingStill && this.player.hp > 1 && !(import.meta.env.DEV && this.devGodMode)) {
        const drain = this.stats.maxHp * 0.02 * dt;
        this.player.hp = Math.max(1, this.player.hp - drain);
      }
    }

    const kineticActive =
      this.overclockBuff?.kind === 'kinetic_siphon' &&
      this.player.hp / Math.max(1, this.stats.maxHp) > 0.7;
    const coolantActive = this.corruptedAnomaly?.id === 'coolant-bleed';
    const cdTickRate = (kineticActive ? 1.35 : 1.0) * (coolantActive ? 1.25 : 1.0);

    if (this.totemAvailableCharges < this.stats.totemCharges) {
      this.totemCooldownLeft -= dt * cdTickRate;
      if (this.totemCooldownLeft <= 0) {
        this.totemAvailableCharges += 1;
        this.totemCooldownLeft =
          this.totemAvailableCharges < this.stats.totemCharges
            ? this.stats.totemCooldown + this.totemCooldownLeft
            : 0;
      }
    } else {
      this.totemCooldownLeft = 0;
    }

    if (this.totemBurstHealCd > 0) {
      this.totemBurstHealCd = Math.max(0, this.totemBurstHealCd - dt);
    }
    this.timeSincePlayerDamage += dt;

    if (this.dashCooldownLeft > 0) {
      this.dashCooldownLeft = Math.max(0, this.dashCooldownLeft - dt * cdTickRate);
    }

    if (this.anomalyIntroHoldTimer > 0) {
      this.anomalyIntroHoldTimer = Math.max(0, this.anomalyIntroHoldTimer - dt);
    }

    if (this.echoSuperTimer > 0) {
      this.echoSuperTimer -= dt;
      if (this.echoSuperTimer <= 0) {
        if (this.classId === 'glitch') {
          this.executeSystemCrash(0.55);
        } else {
          this.executeSuperStorm(0.55);
        }
      }
    }

    if (this.vanguardWaveCd > 0) {
      this.vanguardWaveCd = Math.max(0, this.vanguardWaveCd - dt);
    }
    if (this.wardensPulseCd > 0) {
      this.wardensPulseCd = Math.max(0, this.wardensPulseCd - dt);
    }

    if (this.seekingTotemDelay > 0) {
      this.seekingTotemDelay = Math.max(0, this.seekingTotemDelay - dt);
    }

    // Regenerate Earth Shield charges one at a time
    if (this.stats.earthShieldMax > 0 && this.earthShieldCharges < this.stats.earthShieldMax) {
      if (this.earthShieldRegenLeft <= 0) {
        this.earthShieldRegenLeft = this.stats.earthShieldRegen;
      } else {
        this.earthShieldRegenLeft -= dt;
        if (this.earthShieldRegenLeft <= 0) {
          this.earthShieldCharges += 1;
          this.earthShieldRegenLeft =
            this.earthShieldCharges < this.stats.earthShieldMax
              ? this.stats.earthShieldRegen
              : 0;
          this.spawnBurst(this.player.x, this.player.y, '#38bdf8', 8, 100);
        }
      }
    } else {
      this.earthShieldRegenLeft = 0;
    }

    if (this.dashTimer > 0) {
      const stepDt = Math.min(dt, this.dashTimer);
      const dashStartX = this.player.x;
      const dashStartY = this.player.y;
      this.player.x += this.dashVx * stepDt;
      this.player.y += this.dashVy * stepDt;
      this.clampPlayer();
      this.notifyBreakablesSegment(
        dashStartX,
        dashStartY,
        this.player.x,
        this.player.y,
        this.player.radius + 8,
        'dash'
      );
      this.idleTime = 0;
      this.dashTimer = Math.max(0, this.dashTimer - dt);
      this.player.invulnTimer = Math.max(this.player.invulnTimer, this.dashTimer + 0.03);

      this.dashAfterimageAccum += dt;
      if (this.dashAfterimageAccum >= DASH_AFTERIMAGE_INTERVAL) {
        this.dashAfterimageAccum = 0;
        this.spawnDashAfterimage();
        if (this.classId !== 'glitch') {
          this.particles.push({
            x: this.player.x + (Math.random() - 0.5) * 10,
            y: this.player.y + (Math.random() - 0.5) * 10,
            vx: -this.dashVx * 0.14 + (Math.random() - 0.5) * 30,
            vy: -this.dashVy * 0.14 + (Math.random() - 0.5) * 30,
            size: 2.0 + Math.random() * 1.8,
            life: 0.2,
            maxLife: 0.2,
            color: '#67e8f9',
            glow: true,
          });
        }
      }
    } else {
      // Unified movement velocity path: keyboard (WASD/Arrows) + floating VirtualJoystick
      let kx = 0;
      let ky = 0;
      if (this.keys.has('arrowleft') || this.keys.has('a')) kx -= 1;
      if (this.keys.has('arrowright') || this.keys.has('d')) kx += 1;
      if (this.keys.has('arrowup') || this.keys.has('w')) ky -= 1;
      if (this.keys.has('arrowdown') || this.keys.has('s')) ky += 1;

      let moveX = 0;
      let moveY = 0;
      if (kx !== 0 || ky !== 0) {
        const len = Math.hypot(kx, ky);
        moveX = kx / len;
        moveY = ky / len;
      } else if (Math.hypot(this.joystickX, this.joystickY) > 0.001) {
        moveX = this.joystickX;
        moveY = this.joystickY;
      } else if (Math.hypot(this.gamepadMoveX, this.gamepadMoveY) > 0.001) {
        moveX = this.gamepadMoveX;
        moveY = this.gamepadMoveY;
      }

      const isLowGrav = this.activeAnomaly === 'low_gravity';
      if (moveX !== 0 || moveY !== 0) {
        const ocHasPurpleSlow =
          this.weapon?.rarity === 'epic' || this.weapon?.rarity === 'legendary';
        const beamSlow =
          this.weapon?.id === 'overcharge' && this.beamActive
            ? ocHasPurpleSlow
              ? 0.86
              : 0.72
            : 1.0;
        const isFirewallBracing = this.classId === 'firewall' && this.firewallBraceTimer > 0;
        const iceSlow = this.isPlayerOnIcePatch() && !isFirewallBracing ? 0.56 : 1.0;
        const coolantSlow = this.getCoolantSlowMultiplier(this.player.x, this.player.y);
        const kineticSpeed =
          this.overclockBuff?.kind === 'kinetic_siphon' &&
          this.player.hp / Math.max(1, this.stats.maxHp) > 0.7
            ? 1.25
            : 1.0;
        const stealthSpeed =
          this.classId === 'glitch' && this.glitchStealthTimer > 0 ? 1.4 : 1.0;
        const speed =
          290 *
          this.stats.moveSpeed *
          beamSlow *
          iceSlow *
          coolantSlow *
          kineticSpeed *
          stealthSpeed;
        const targetVx = moveX * speed;
        const targetVy = moveY * speed;
        if (isLowGrav) {
          const blend = Math.min(1, dt * 6.2);
          this.lowGravDriftVx += (targetVx - this.lowGravDriftVx) * blend;
          this.lowGravDriftVy += (targetVy - this.lowGravDriftVy) * blend;
          this.player.x += this.lowGravDriftVx * dt;
          this.player.y += this.lowGravDriftVy * dt;
        } else {
          this.lowGravDriftVx = 0;
          this.lowGravDriftVy = 0;
          this.player.x += targetVx * dt;
          this.player.y += targetVy * dt;
        }
        if (
          this.isTutorialRun &&
          this.tutorialMoveConfirmed &&
          !this.tutorialAutoPromptShown &&
          this.tutorialStep === null
        ) {
          this.tutorialMoveDist += Math.hypot(targetVx * dt, targetVy * dt);
          if (this.tutorialMoveDist >= 48 && this.tutorialAutoAttackSeen) {
            this.tutorialAutoPromptShown = true;
            this.setTutorialPrompt('r1_auto', true, false);
          }
        }
        this.clampPlayer();
        this.idleTime = 0;
        if (Math.abs(moveX) > 0.15) {
          this.heroFacingDir = moveX >= 0 ? 1 : -1;
        }
      } else {
        if (isLowGrav) {
          const drag = Math.exp(-dt * 4.4);
          this.lowGravDriftVx *= drag;
          this.lowGravDriftVy *= drag;
          if (Math.abs(this.lowGravDriftVx) > 2 || Math.abs(this.lowGravDriftVy) > 2) {
            this.player.x += this.lowGravDriftVx * dt;
            this.player.y += this.lowGravDriftVy * dt;
            this.clampPlayer();
          } else {
            this.lowGravDriftVx = 0;
            this.lowGravDriftVy = 0;
          }
        } else {
          this.lowGravDriftVx = 0;
          this.lowGravDriftVy = 0;
        }
        this.idleTime += dt;
      }
    }

    if (this.player.invulnTimer > 0) this.player.invulnTimer -= dt;
    if (this.player.flash > 0) this.player.flash -= dt;
    if (this.stabilizerOvershieldTimer > 0) {
      this.stabilizerOvershieldTimer = Math.max(0, this.stabilizerOvershieldTimer - dt);
      if (this.stabilizerOvershieldTimer <= 0) {
        this.stabilizerOvershield = 0;
      }
    }
    if (this.stabilizerOverclockTimer > 0) {
      this.stabilizerOverclockTimer = Math.max(0, this.stabilizerOverclockTimer - dt);
    }
    if (getPerkTierRank(this.getActiveSeasonalCoreTier()) >= 1) {
      const maxStabCharges = this.getStabilizerMaxCharges();
      if (this.stabilizerCharges < maxStabCharges) {
        if (this.stabilizerCooldownLeft <= 0) {
          this.stabilizerCooldownLeft = 20;
        }
        this.stabilizerCooldownLeft = Math.max(0, this.stabilizerCooldownLeft - dt);
        if (this.stabilizerCooldownLeft <= 0) {
          this.stabilizerCharges = Math.min(maxStabCharges, this.stabilizerCharges + 1);
          this.stabilizerCooldownLeft = this.stabilizerCharges < maxStabCharges ? 20 : 0;
        }
      } else {
        this.stabilizerCooldownLeft = 0;
      }
    }
    if (this.superReadyFlash > 0) {
      this.superReadyFlash = Math.max(0, this.superReadyFlash - dt * 2.2);
    }
    if (this.player.recoil > 0) this.player.recoil = Math.max(0, this.player.recoil - dt * 28);

    // Record subtle movement ribbon & update animated Space Shaman rig
    this.player.trail.unshift({ x: this.player.x, y: this.player.y });
    if (this.player.trail.length > 9) this.player.trail.pop();
    this.updateHeroVisuals(dt, true);

    // Update orbiting Lightning Shield orbs
    this.updateLightningShield(dt);

    // Auto-fire at nearest enemy
    this.updateAutoGun(dt);

    // Spawning & wave progression / Sector Grid / Boss / Tether Surge update
    if (this.isExtracting) {
      if (this.sectorMap) {
        if (this.sectorMap.doorCooldown > 0) {
          this.sectorMap.doorCooldown = Math.max(0, this.sectorMap.doorCooldown - dt);
        }
        if (this.sectorMap.transitionTimer > 0) {
          this.sectorMap.transitionTimer = Math.max(0, this.sectorMap.transitionTimer - dt);
        }
      }
      this.updateTetherSurge(dt);
    } else if (this.isBossRoom) {
      this.updateBossFight(dt);
    } else if (this.sectorMap) {
      this.updateSectorMap(dt);
    } else {
      this.updateWaves(dt);
    }

    if (this.sectorMap) {
      this.updateCamera(false);
    }

    // Floor hazards (Frost Arbiter ice patches, Tempest Conductor strikes/nodes/trails & Sector Anomalies)
    this.updateHazards(dt);
    this.updateAnomalyHazards(dt);

    // Totems & Conduit Storm Wisps / Firewall / Glitch / Compiler defensive/tactical passives
    this.updateTotems(dt);
    if (this.classId === 'conduit') {
      this.updateConduitStormWisps(dt);
    } else if (this.classId === 'firewall') {
      this.updateFirewallState(dt);
    } else if (this.classId === 'glitch') {
      this.updateGlitchState(dt);
    } else if (this.classId === 'compiler') {
      this.updateCompilerState(dt);
    }

    // Salvage Beacon
    this.updateSalvageBeacon(dt);

    this.minHpRatioThisRoom = Math.min(
      this.minHpRatioThisRoom,
      this.player.hp / Math.max(1, this.stats.maxHp)
    );

    // Enemies
    this.updateEnemies(dt);

    // Projectiles
    this.updateProjectiles(dt);

    // Gravity well fields & Aegis Carbine Exotic Rail Partition lines
    this.updateGravityWells(dt);
    this.updateRailPartitionLines(dt);
    this.updateStormStaticPulses(dt);

    // Magnetized shards
    this.updateShards(dt);

    // Particles, bolts, shockwaves, floating damage numbers
    this.updateEffects(dt);
    this.glitchFx.update(dt);
    this.compilerFx.update(dt);
    if (import.meta.env.DEV) {
      const devRev = getBreakablePropsDevRevision();
      if (devRev !== this.lastBreakablePropsDevRev) {
        this.lastBreakablePropsDevRev = devRev;
        const curRoom = this.sectorMap ? this.sectorMap.rooms[this.sectorMap.currentRoomId] : null;
        if (curRoom) {
          this.breakablePropsState = buildBreakablePropsForRoom({
            arena: this.arena,
            artPx: this.arenaRenderer.getPixelSize(),
            ctxData: {
              seed: this.sectorMap?.sectorNumber ?? this.rngSeed,
              lairIndex: this.sectorMap?.lairIndex ?? 1,
              roomId: curRoom.id,
              roomRole: curRoom.role,
              doors: curRoom.doors,
              props: curRoom.props,
              obstacles: curRoom.obstacles,
            },
            isBonusRoom: this.isBonusRoom,
            brokenPropIds: this.brokenPropIds,
          });
        }
      }
      const devMsg =
        consumeBreakablePropsDevNotification() ??
        consumeDressingDevNotification() ??
        consumeSetPieceDevNotification() ??
        consumeDoorDevNotification() ??
        consumeLowGravDevNotification() ??
        consumeHazardDevNotification() ??
        consumeTetherAnchorDevNotification();
      if (devMsg) {
        this.floatingTexts.push({
          x: this.player.x,
          y: this.player.y - 34,
          vy: -28,
          text: devMsg,
          life: 1.0,
          maxLife: 1.0,
          color: '#E8BE63',
          scale: 0.78,
        });
      }
    }
    const lowGravVisActive = this.isLowGravityVisualActive();
    if (lowGravVisActive) {
      const ctxData = this.getLowGravityRoomContext();
      if (ctxData) ensureLowGravityRoomVisuals(ctxData, false);
    }
    updateLowGravityVisuals(dt, lowGravVisActive, this.arenaRenderer.getReducedMotion());
    updateBreakableProps(this.breakablePropsState, dt, this.arenaRenderer.getReducedMotion());

    // Visual-only 4-frame (~0.4s) door shutter unlock observer (traversal never waits for this)
    if (this.doorUnlockAnimTimer > 0) {
      this.doorUnlockAnimTimer = Math.max(0, this.doorUnlockAnimTimer - dt);
    }
    if (this.sectorMap) {
      const curRoom = this.sectorMap.rooms[this.sectorMap.currentRoomId];
      if (this.doorAnimMapRef !== this.sectorMap || this.doorAnimRoomId !== curRoom.id) {
        this.doorAnimMapRef = this.sectorMap;
        this.doorAnimRoomId = curRoom.id;
        this.doorAnimLastLocked = curRoom.locked;
        this.doorUnlockAnimTimer = 0;
      } else {
        if (this.doorAnimLastLocked === true && !curRoom.locked) {
          this.doorUnlockAnimTimer = 0.4;
        } else if (curRoom.locked) {
          this.doorUnlockAnimTimer = 0;
        }
        this.doorAnimLastLocked = curRoom.locked;
      }
    } else {
      this.doorAnimMapRef = null;
      this.doorAnimRoomId = null;
      this.doorAnimLastLocked = null;
      this.doorUnlockAnimTimer = 0;
    }

    // Emit HUD at ~20Hz to keep React ultra-smooth
    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.05) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }
  }

  private findNearestTarget(
    x: number,
    y: number,
    exclude?: Set<number>,
    maxRange = Infinity
  ): { id: number; x: number; y: number; enemy: Enemy | null; isBoss: boolean } | null {
    let best: { id: number; x: number; y: number; enemy: Enemy | null; isBoss: boolean } | null = null;
    let bestDistSq = maxRange * maxRange;

    for (const enemy of this.enemies) {
      if (enemy.hp <= 0 || (enemy.spawnDelay ?? 0) > 0) continue;
      if (exclude && exclude.has(enemy.id)) continue;
      const dx = enemy.x - x;
      const dy = enemy.y - y;
      const dSq = dx * dx + dy * dy;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        best = { id: enemy.id, x: enemy.x, y: enemy.y, enemy, isBoss: false };
      }
    }

    if (this.boss && this.boss.hp > 0 && !(exclude && exclude.has(this.boss.id))) {
      const dx = this.boss.x - x;
      const dy = this.boss.y - y;
      const dSq = dx * dx + dy * dy;
      if (dSq < bestDistSq) {
        best = { id: this.boss.id, x: this.boss.x, y: this.boss.y, enemy: null, isBoss: true };
      }
    }

    return best;
  }

  private updateAutoGun(dt: number): void {
    // Pause primary weapon firing while Compiler channels Kill-Switch Barrage,
    // letting fireTimer cool down so normal firing resumes immediately on finish.
    if (this.classId === 'compiler' && this.compilerSuperActive) {
      this.beamActive = false;
      this.beamTarget = null;
      this.beamSplitTargets = [];
      this.beamHeat = Math.max(0, this.beamHeat - dt * 0.95);
      this.beamTickTimer = 0;
      this.player.fireTimer = Math.max(0, this.player.fireTimer - dt);
      return;
    }

    const isDesktop = true;
    const weaponId = this.weapon?.id ?? null;
    const powerMult = this.weapon?.powerMult ?? 1.0;
    const weaponMaxRange = getWeaponMaxRange(this.weapon);
    const target = this.findNearestTarget(this.player.x, this.player.y, undefined, weaponMaxRange);
    const usingGamepad = this.gamepadConnected || this.lastInputDevice === 'gamepad';

    if (this.gamepadAiming) {
      // Right analog stick active: angle is already set in pollGamepad()
      if (Math.abs(Math.cos(this.player.angle)) > 0.15) {
        this.heroFacingDir = Math.cos(this.player.angle) >= 0 ? 1 : -1;
      }
    } else if (usingGamepad && target) {
      // Gamepad active & right stick at rest: cleanly auto-aim nearest enemy within weapon range
      this.player.angle = Math.atan2(target.y - this.player.y, target.x - this.player.x);
      if (Math.abs(Math.cos(this.player.angle)) > 0.15) {
        this.heroFacingDir = Math.cos(this.player.angle) >= 0 ? 1 : -1;
      }
    } else if (usingGamepad) {
      // Gamepad active, no target in range: keep current hero facing angle
    } else if (isDesktop) {
      if (this.mouseInCanvas) {
        this.player.angle = Math.atan2(this.mouseWorldY - this.player.y, this.mouseWorldX - this.player.x);
        if (Math.abs(Math.cos(this.player.angle)) > 0.15) {
          this.heroFacingDir = Math.cos(this.player.angle) >= 0 ? 1 : -1;
        }
      } else if (target) {
        this.player.angle = Math.atan2(target.y - this.player.y, target.x - this.player.x);
        if (Math.abs(Math.cos(this.player.angle)) > 0.15) {
          this.heroFacingDir = Math.cos(this.player.angle) >= 0 ? 1 : -1;
        }
      }
    } else {
      if (target) {
        this.player.angle = Math.atan2(target.y - this.player.y, target.x - this.player.x);
      } else {
        this.player.angle = -Math.PI / 2;
      }
    }

    const isGlitchStealth = this.classId === 'glitch' && this.glitchStealthTimer > 0;
    const isManualFireHeld = usingGamepad
      ? this.isGamepadFiring
      : isDesktop
      ? this.isMouseDown
      : false;

    // Overcharge Beam: hold-fire ramping laser that slows movement slightly while locked (capped at weaponMaxRange)
    if (weaponId === 'overcharge') {
      const fireBeam = isGlitchStealth
        ? isManualFireHeld
        : usingGamepad
        ? Boolean(target) || this.gamepadAiming || this.isGamepadFiring
        : isDesktop
        ? this.isMouseDown
        : Boolean(target) || this.gamepadAiming || this.isGamepadFiring;
      if (fireBeam) {
        let isAmbushTick = false;
        if (isGlitchStealth && isManualFireHeld) {
          this.glitchStealthTimer = 0;
          this.glitchLastDecoyPos = null;
          this.beamTickTimer = 0;
          isAmbushTick = true;
          this.triggerGlitchAmbushBreakVfx();
        }
        this.beamActive = true;
        let bTargetX: number;
        let bTargetY: number;

        if (this.gamepadAiming) {
          bTargetX = this.player.x + Math.cos(this.player.angle) * weaponMaxRange;
          bTargetY = this.player.y + Math.sin(this.player.angle) * weaponMaxRange;
        } else if (usingGamepad && target) {
          bTargetX = target.x;
          bTargetY = target.y;
        } else if (usingGamepad) {
          bTargetX = this.player.x + Math.cos(this.player.angle) * weaponMaxRange;
          bTargetY = this.player.y + Math.sin(this.player.angle) * weaponMaxRange;
        } else if (isDesktop && this.mouseInCanvas) {
          const mdx = this.mouseWorldX - this.player.x;
          const mdy = this.mouseWorldY - this.player.y;
          const mDist = Math.hypot(mdx, mdy);
          if (mDist > weaponMaxRange && mDist > 0.001) {
            bTargetX = this.player.x + (mdx / mDist) * weaponMaxRange;
            bTargetY = this.player.y + (mdy / mDist) * weaponMaxRange;
          } else {
            bTargetX = this.mouseWorldX;
            bTargetY = this.mouseWorldY;
          }
        } else if (target) {
          bTargetX = target.x;
          bTargetY = target.y;
        } else {
          bTargetX = this.player.x + Math.cos(this.player.angle) * weaponMaxRange;
          bTargetY = this.player.y + Math.sin(this.player.angle) * weaponMaxRange;
        }

        const ocHasPurple =
          this.weapon?.rarity === 'epic' || this.weapon?.rarity === 'legendary';
        const ocHasExotic = this.weapon?.rarity === 'legendary';
        this.beamHeat = Math.min(1, this.beamHeat + dt * (ocHasPurple ? 0.34 * 1.25 : 0.34));
        const prismaticSplitActive = ocHasExotic && this.beamHeat >= 0.85;

        const rawHit = this.gamepadAiming
          ? this.findNearestTarget(bTargetX, bTargetY, undefined, 70) ?? target
          : isDesktop && !usingGamepad && this.mouseInCanvas
          ? this.findNearestTarget(bTargetX, bTargetY, undefined, 42) ?? target
          : target;
        const hitTarget =
          rawHit && Math.hypot(rawHit.x - this.player.x, rawHit.y - this.player.y) <= weaponMaxRange + 24
            ? rawHit
            : null;

        // Stop the main beam cleanly at the locked target (never pierce through)
        this.beamTarget = hitTarget
          ? { x: hitTarget.x, y: hitTarget.y }
          : { x: bTargetX, y: bTargetY };

        type SplitCandidate =
          | { kind: 'enemy'; enemy: Enemy; x: number; y: number; dist: number }
          | { kind: 'boss'; x: number; y: number; dist: number };
        const splitCandidates: SplitCandidate[] = [];
        if (prismaticSplitActive && hitTarget) {
          const splitRange = 160;
          for (const e of this.enemies) {
            if (e.hp <= 0 || (e.spawnDelay ?? 0) > 0) continue;
            if (!hitTarget.isBoss && hitTarget.enemy && e.id === hitTarget.enemy.id) {
              continue;
            }
            const d = Math.hypot(e.x - hitTarget.x, e.y - hitTarget.y);
            if (d <= splitRange) {
              splitCandidates.push({ kind: 'enemy', enemy: e, x: e.x, y: e.y, dist: d });
            }
          }
          if (this.boss && this.boss.hp > 0 && !hitTarget.isBoss) {
            const bd = Math.hypot(this.boss.x - hitTarget.x, this.boss.y - hitTarget.y);
            if (bd <= splitRange) {
              splitCandidates.push({ kind: 'boss', x: this.boss.x, y: this.boss.y, dist: bd });
            }
          }
          splitCandidates.sort((a, b) => a.dist - b.dist);
        }
        const chosenSplits = splitCandidates.slice(0, 3);
        this.beamSplitTargets = chosenSplits.map((s) => ({ x: s.x, y: s.y }));

        this.beamTickTimer -= dt;
        if (this.beamTickTimer <= 0) {
          const tickInterval = 0.11;
          this.beamTickTimer = tickInterval;
          const multiScale = 1 + (this.stats.multiShot - 1) * 0.25;
          const rampMult = 0.45 + this.beamHeat * 0.8;
          const ocCrit = 0;
          const ocDmg = (this.overclockBuff?.kind === 'glass_override' ? 1.4 : 1) * (this.corruptedAnomaly?.id === 'glass-override' ? 1.35 : 1);
          const ocFire =
            (this.overclockBuff?.kind === 'hot_barrel' ? 1.3 : 1) *
            (this.stabilizerOverclockTimer > 0 ? 1.3 : 1);
          const isCrit =
            isAmbushTick || this.rng.next() < Math.min(0.92, this.stats.critChance + ocCrit);
          const ambushBonus = isAmbushTick ? 1.5 : 1;
          const tickDmg =
            this.stats.damage *
            ocDmg *
            this.stats.fireRate *
            ocFire *
            tickInterval *
            multiScale *
            powerMult *
            rampMult *
            (isCrit ? 1.75 : 1) *
            ambushBonus;

          if (hitTarget) {
            this.notifyBreakablesSegment(this.player.x, this.player.y, hitTarget.x, hitTarget.y, 8, 'bullet');
            if (hitTarget.isBoss) {
              this.damageBoss(tickDmg, isCrit, false, false);
            } else if (hitTarget.enemy) {
              this.damageEnemy(hitTarget.enemy, tickDmg, isCrit, false, false);
            }

            if (this.boss || this.enemies.length > 0) {
              if (this.stats.chainCount > 0 && this.rng.next() < 0.22) {
                this.triggerChainLightning(
                  { id: hitTarget.id, x: hitTarget.x, y: hitTarget.y },
                  tickDmg * 0.65,
                  this.stats.chainCount
                );
              }
              this.spawnBurst(
                hitTarget.x,
                hitTarget.y,
                prismaticSplitActive ? '#ccfbf1' : this.beamHeat > 0.65 ? '#5eead4' : '#38bdf8',
                2,
                85
              );
            }

            // Prismatic Split (Exotic): fork 2-3 thinner micro-beams from locked target for 40% damage
            if (chosenSplits.length > 0) {
              const splitDmg = tickDmg * 0.4;
              for (const s of chosenSplits) {
                if (s.kind === 'enemy') {
                  if (s.enemy.hp > 0) {
                    this.damageEnemy(s.enemy, splitDmg, isCrit, false, false);
                    this.spawnBurst(s.x, s.y, '#99f6e4', 2, 70);
                  }
                } else if (this.boss && this.boss.hp > 0) {
                  this.damageBoss(splitDmg, isCrit, false, false);
                  this.spawnBurst(s.x, s.y, '#99f6e4', 2, 70);
                }
              }
            }
          }
        }
      } else {
        this.beamActive = false;
        this.beamTarget = null;
        this.beamSplitTargets = [];
        this.beamHeat = Math.max(0, this.beamHeat - dt * 0.95);
        this.beamTickTimer = 0;
      }
      return;
    }

    // Ensure beam state stays cleared for projectile weapons
    this.beamActive = false;
    this.beamTarget = null;
    this.beamSplitTargets = [];
    this.beamHeat = 0;

    const weaponRarity = this.weapon?.rarity ?? 'common';
    const hasPurple = weaponRarity === 'epic' || weaponRarity === 'legendary';
    const hasExotic = weaponRarity === 'legendary';

    let fireRateMult = 1;
    let dmgMult = powerMult;
    let speedMult = 1;
    let sizeBonus = 0;
    let jitter = 0;

    if (weaponId === 'stillpoint') {
      const standingStill = this.idleTime >= 0.16;
      if (!standingStill) {
        this.stillpointStandingShots = 0;
      }
      fireRateMult = standingStill ? 1.85 : 1.05;
      dmgMult = 0.72 * powerMult;
      jitter = standingStill ? 0.035 : 0.02;
    } else if (weaponId === 'ricochet') {
      dmgMult = 1.05 * powerMult;
      speedMult = 0.94;
      sizeBonus = 1;
    } else if (weaponId === 'gravity') {
      fireRateMult = 0.78;
      dmgMult = 1.25 * powerMult;
      speedMult = 0.56;
      sizeBonus = 3.5;
    } else if (weaponId === 'lastlight') {
      const missingRatio = Math.max(0, Math.min(1, 1 - this.player.hp / Math.max(1, this.stats.maxHp)));
      dmgMult = (1 + missingRatio * 1.15) * powerMult;
      fireRateMult = 1.0;
      speedMult = 1.12;
    } else if (weaponId === 'vanguard_shotgun') {
      // Close-range shotgun burst (5 tight fanned pellets, shorter life/range)
      fireRateMult = 0.72;
      dmgMult = 0.52 * powerMult;
      speedMult = 1.08;
      sizeBonus = -0.5;
    } else if (weaponId === 'wardens_carbine') {
      // Slow piercing carbine
      fireRateMult = 0.68;
      dmgMult = 1.48 * powerMult;
      speedMult = 1.08;
      sizeBonus = 1.5;
    } else if (weaponId === 'brokers_revolver') {
      // Wildcard revolver with random damage multiplier per shot
      fireRateMult = 0.85;
      dmgMult = powerMult;
      speedMult = 1.14;
      sizeBonus = 1;
    }

    // Firewall passives: Kinetic Capacitance (+6%/stack + bonus dmg) + Lockdown Dome (+30% fire rate)
    if (this.classId === 'firewall') {
      if (this.kineticStacks > 0) {
        dmgMult *= 1 + this.kineticStacks * (0.06 + this.stats.kineticDamageBonus);
      }
      if (
        this.lockdownDome &&
        Math.hypot(this.player.x - this.lockdownDome.x, this.player.y - this.lockdownDome.y) <=
          this.lockdownDome.radius
      ) {
        fireRateMult *= 1.3;
      }
    }

    if (this.overclockBuff?.kind === 'hot_barrel') {
      fireRateMult *= 1.3;
    } else if (this.overclockBuff?.kind === 'glass_override') {
      dmgMult *= 1.4;
    }
    if (this.corruptedAnomaly?.id === 'glass-override') {
      dmgMult *= 1.35;
    }
    if (this.corruptedAnomaly?.id === 'unstable-capacitor') {
      fireRateMult *= 1.4;
    }
    if (this.stabilizerOverclockTimer > 0) {
      fireRateMult *= 1.3;
    }

    const shouldFire = isGlitchStealth
      ? isManualFireHeld
      : usingGamepad
      ? Boolean(target) || this.gamepadAiming || this.isGamepadFiring
      : isDesktop
      ? this.isMouseDown
      : Boolean(target);

    const isAmbushBreak = isGlitchStealth && isManualFireHeld;
    if (isAmbushBreak) {
      // Immediately drop invisibility, end speed burst, restore aggro, and clear fire delay
      this.glitchStealthTimer = 0;
      this.glitchLastDecoyPos = null;
      this.player.fireTimer = Math.min(this.player.fireTimer, 0);
    }

    this.player.fireTimer -= dt;
    if (shouldFire && this.player.fireTimer <= 0) {
      this.player.fireTimer = 1 / (this.stats.fireRate * fireRateMult);
      this.shotCounter += 1;
      if (this.isTutorialRun && this.tutorialMoveConfirmed && !this.tutorialAutoAttackSeen) {
        this.tutorialAutoAttackSeen = true;
        if (!this.tutorialAutoPromptShown && this.tutorialStep === null && this.tutorialMoveDist >= 16) {
          this.tutorialAutoPromptShown = true;
          this.setTutorialPrompt('r1_auto', true, false);
        }
      }

      if (isAmbushBreak) {
        this.triggerGlitchAmbushBreakVfx();
      }

      // Flip hero toward target on the same frame and compute exact barrel tip before recoil kick
      if (Math.abs(Math.cos(this.player.angle)) > 0.15) {
        this.heroFacingDir = Math.cos(this.player.angle) >= 0 ? 1 : -1;
      }
      const muzzle = this.getHeroMuzzleWorld();

      let aimX: number;
      let aimY: number;
      if (this.gamepadAiming) {
        aimX = this.player.x + Math.cos(this.player.angle) * 350;
        aimY = this.player.y + Math.sin(this.player.angle) * 350;
      } else if (usingGamepad && target) {
        aimX = target.x;
        aimY = target.y;
      } else if (usingGamepad) {
        aimX = this.player.x + Math.cos(this.player.angle) * 350;
        aimY = this.player.y + Math.sin(this.player.angle) * 350;
      } else if (isDesktop && this.mouseInCanvas) {
        aimX = this.mouseWorldX;
        aimY = this.mouseWorldY;
      } else if (target) {
        aimX = target.x;
        aimY = target.y;
      } else {
        aimX = this.player.x + Math.cos(this.player.angle) * 350;
        aimY = this.player.y + Math.sin(this.player.angle) * 350;
      }

      const targetDist = Math.hypot(aimX - this.player.x, aimY - this.player.y);
      const muzzleDist = Math.hypot(muzzle.x - this.player.x, muzzle.y - this.player.y);

      // Guard against point-blank targets closer than the painted barrel tip so shots never spawn past them
      let spawnX = muzzle.x;
      let spawnY = muzzle.y;
      if (targetDist < muzzleDist + 10) {
        const pull = Math.max(4, targetDist * 0.45);
        spawnX = this.player.x + Math.cos(this.player.angle) * pull;
        spawnY = this.player.y + Math.sin(this.player.angle) * pull;
      }

      // Aim directly from the actual bullet spawn point into the target's center or cursor (zero parallax miss)
      const shotAngle = this.gamepadAiming
        ? this.player.angle
        : Math.atan2(aimY - spawnY, aimX - spawnX);

      this.player.recoil = weaponId === 'gravity' || weaponId === 'vanguard_shotgun' ? 6.8 : 5;

      const stormSurgeEvery = hasPurple ? 3 : 4;
      const isStormSurge = weaponId === 'stormcaller' && this.shotCounter % stormSurgeEvery === 0;
      const surgeChainBonus = hasExotic ? 5 : hasPurple ? 4 : 3;
      const surgeDmgMult = isStormSurge ? 1.45 : 1;
      const surgeSpeedMult = isStormSurge ? 1.2 : 1;
      const isShotgun = weaponId === 'vanguard_shotgun';
      if (isShotgun) {
        this.shotgunBlastCount += 1;
      }
      const isSuperSlagBlast = isShotgun && hasExotic && this.shotgunBlastCount % 3 === 0;
      const shotBurstId = isShotgun && hasPurple ? ++this.shotgunBurstSeq : undefined;

      const isStillpointStanding = weaponId === 'stillpoint' && this.idleTime >= 0.16;
      if (isStillpointStanding) {
        this.stillpointStandingShots += 1;
      }
      const isAnchorBolt =
        weaponId === 'stillpoint' &&
        hasPurple &&
        isStillpointStanding &&
        this.stillpointStandingShots % 4 === 0;
      const isTurretOverdrive =
        weaponId === 'stillpoint' && hasExotic && this.idleTime >= 0.8;

      const hpRatio = this.player.hp / Math.max(1, this.stats.maxHp);
      const isBrinkbreaker = weaponId === 'lastlight' && hasExotic && hpRatio < 0.4;

      const count = isShotgun ? 5 + Math.max(0, this.stats.multiShot - 1) : this.stats.multiShot;
      const spreadStep = isShotgun ? 0.13 : count === 1 ? 0 : 0.14;
      const startAngle = shotAngle - ((count - 1) * spreadStep) / 2;

      let isLoadedCylinder = false;
      let wildcardRoll = 1;
      if (weaponId === 'brokers_revolver') {
        this.revolverShotCount += 1;
        isLoadedCylinder = hasPurple && this.revolverShotCount % 6 === 0;
        wildcardRoll = isLoadedCylinder
          ? 1.75 + this.rng.next() * 0.5
          : 0.6 + this.rng.next() * 1.65;
      }
      const isJackpotShot =
        weaponId === 'brokers_revolver' && hasExotic && wildcardRoll >= 2.0;

      const isMoltenShot =
        (this.classId === 'firewall' && this.slagMoltenShotsLeft > 0) || isSuperSlagBlast;
      if (this.classId === 'firewall' && this.slagMoltenShotsLeft > 0) {
        this.slagMoltenShotsLeft = Math.max(0, this.slagMoltenShotsLeft - 1);
        this.spawnBurst(spawnX, spawnY, '#FFE3A0', 6, 155);
        this.spawnBurst(spawnX, spawnY, '#F59E0B', 5, 120);
        this.shakeIntensity = Math.max(this.shakeIntensity, 2.5);
        sound.playFirewallSlagShot();
        this.emitHud();
      } else if (isSuperSlagBlast) {
        this.spawnBurst(spawnX, spawnY, '#fbbf24', 6, 140);
        this.spawnBurst(spawnX, spawnY, '#FFE3A0', 4, 110);
      }
      if (isLoadedCylinder) {
        this.spawnBurst(spawnX, spawnY, '#fde68a', 6, 130);
      }

      for (let i = 0; i < count; i++) {
        const ang =
          startAngle +
          i * spreadStep +
          (jitter > 0 ? (this.rng.next() - 0.5) * 2 * jitter : 0) +
          (isShotgun ? (this.rng.next() - 0.5) * 0.04 : 0);
        const ocCrit = 0;
        const isCrit =
          isAmbushBreak || this.rng.next() < Math.min(0.92, this.stats.critChance + ocCrit);
        const ambushMult = isAmbushBreak ? 1.5 : 1;
        const moltenMult =
          this.classId === 'firewall' && isMoltenShot && !isSuperSlagBlast
            ? 1.1 + this.stats.apertureDamageBonus
            : 1;
        const critMult = isCrit ? (isTurretOverdrive ? 2.5 : 2) : 1;
        const anchorDmgMult = isAnchorBolt ? 1.2 : 1;
        const dmg =
          this.stats.damage *
          dmgMult *
          surgeDmgMult *
          wildcardRoll *
          critMult *
          ambushMult *
          moltenMult *
          anchorDmgMult;
        const mx = spawnX;
        const my = spawnY;

        const cp = getClassElementalPalette(this.classId);
        let color = isCrit ? cp.core : cp.projectile;
        if (isMoltenShot) {
          color = '#fbbf24';
        } else if (isAmbushBreak) {
          color = i % 2 === 0 ? GLITCH_PALETTE.violetMid : GLITCH_PALETTE.silver;
        } else if (this.classId === 'conduit') {
          if (isStormSurge) {
            color = '#7dd3fc';
          } else if (weaponId === 'ricochet') {
            color = isCrit ? '#e0f2fe' : '#38bdf8';
          } else if (weaponId === 'stillpoint') {
            color = this.idleTime >= 0.16 ? '#38bdf8' : '#22d3ee';
          } else if (weaponId === 'gravity') {
            color = '#0ea5e9';
          } else if (weaponId === 'lastlight') {
            color = hpRatio < 0.5 ? '#fde68a' : isCrit ? '#e0f2fe' : '#38bdf8';
          } else if (weaponId === 'vanguard_shotgun') {
            color = isCrit ? '#e0f2fe' : '#38bdf8';
          } else if (weaponId === 'wardens_carbine') {
            color = '#38bdf8';
          } else if (weaponId === 'brokers_revolver') {
            color = wildcardRoll >= 1.6 ? '#fde68a' : wildcardRoll < 0.9 ? '#7dd3fc' : '#22d3ee';
          }
        } else if (this.classId === 'firewall') {
          if (this.kineticStacks >= this.getFirewallMaxKineticStacks()) {
            color = '#fde68a';
          } else if (this.kineticStacks >= 2) {
            color = '#fb923c';
          } else {
            color = isCrit ? '#fde68a' : '#f59e0b';
          }
        } else if (this.classId === 'glitch') {
          color = isCrit ? GLITCH_PALETTE.silver : i % 2 === 0 ? GLITCH_PALETTE.violetMid : GLITCH_PALETTE.violetLight;
        } else if (this.classId === 'compiler') {
          color = isCrit ? COMPILER_PALETTE.highlight : COMPILER_PALETTE.jadeCore;
        }
        if (isAnchorBolt) {
          color = '#c084fc';
        } else if (isBrinkbreaker) {
          color = '#fb7185';
        } else if (isJackpotShot) {
          color = '#fb923c';
        }

        const projSpeed =
          this.stats.projectileSpeed *
          speedMult *
          surgeSpeedMult *
          (isMoltenShot ? 1.15 : 1);
        const baseLife = isShotgun
          ? 0.9
          : weaponId === 'ricochet'
          ? 2.4
          : weaponId === 'gravity'
          ? 1.9
          : 1.6;
        const rangeLife = weaponMaxRange / Math.max(120, projSpeed) + 0.25;
        const basePierce =
          this.stats.pierce +
          (weaponId === 'wardens_carbine' ? 2 : 0) +
          (this.stabilizerOverclockTimer > 0 ? 1 : 0) +
          (isAnchorBolt ? 1 : 0) +
          (isBrinkbreaker ? 1 : 0);
        const totalBounces =
          (weaponId === 'ricochet' ? 2 : 0) + (isTurretOverdrive ? 1 : 0);

        this.projectiles.push({
          x: mx,
          y: my,
          vx: Math.cos(ang) * projSpeed,
          vy: Math.sin(ang) * projSpeed,
          radius:
            (isCrit ? this.stats.projectileSize + 1.5 : this.stats.projectileSize) +
            sizeBonus +
            (isStormSurge ? 2.0 : 0) +
            (isAmbushBreak ? 1.5 : 0) +
            (isMoltenShot ? 1.5 : 0) +
            (isAnchorBolt ? 2.0 : 0),
          damage: dmg,
          isEnemy: false,
          isCrit: isCrit || wildcardRoll >= 1.65,
          pierceLeft: basePierce,
          chainCount: this.stats.chainCount + (isStormSurge ? surgeChainBonus : 0),
          bouncesLeft: totalBounces,
          isRicochet: weaponId === 'ricochet',
          isGravity: weaponId === 'gravity',
          isStormSurge,
          isMolten: isMoltenShot,
          isPiercingBolt: basePierce > 0,
          isCompilerBolt: this.classId === 'compiler',
          amplified: isMoltenShot && !isSuperSlagBlast,
          weaponId: weaponId ?? undefined,
          mutatorPurple: hasPurple,
          mutatorExotic: hasExotic,
          bounceCount: 0,
          isAnchorBolt,
          isBrinkbreakerTracer: isBrinkbreaker,
          isSuperSlag: isSuperSlagBlast,
          isJackpot: isJackpotShot,
          shotBurstId,
          spawnOriginX: mx,
          spawnOriginY: my,
          struckEnemies:
            weaponId === 'wardens_carbine' && hasPurple ? [] : undefined,
          hitIds: new Set(),
          life: Math.max(baseLife, rangeLife),
          distTraveled: 0,
          maxRange: weaponMaxRange,
          color,
        });
      }

      // Crisp muzzle spark + visual-only signature weapon FX aligned with exact shotAngle
      const muzzleX = muzzle.x;
      const muzzleY = muzzle.y;
      const fxX = muzzle.x + Math.cos(shotAngle) * 2;
      const fxY = muzzle.y + Math.sin(shotAngle) * 2;
      if (this.classId === 'glitch') {
        this.glitchFx.addMuzzleFlash(muzzleX, muzzleY, snapAngleTo8DirIndex(this.player.angle));
        if (isAmbushBreak) {
          this.spawnBurst(muzzleX, muzzleY, GLITCH_PALETTE.violetMid, 6, 130);
          this.spawnBurst(muzzleX, muzzleY, GLITCH_PALETTE.silver, 5, 110);
        }
      } else if (this.classId === 'compiler') {
        this.compilerFx.spawnSparkBurst(muzzleX, muzzleY, 3, true);
      } else {
        const muzzleCp = getClassElementalPalette(this.classId);
        this.spawnBurst(
          muzzleX,
          muzzleY,
          this.classId === 'conduit' && isStormSurge ? '#bae6fd' : muzzleCp.primary,
          isStormSurge ? 5 : 3,
          95
        );
      }

      if (weaponId === 'brokers_revolver') {
        this.lastWildcardRoll = wildcardRoll;
        this.weaponFxEffects.push({
          kind: 'wildcard_ring',
          x: fxX,
          y: fxY,
          angle: shotAngle,
          life: 0.24,
          maxLife: 0.24,
          power: isLoadedCylinder ? Math.max(wildcardRoll, 1.85) : wildcardRoll,
        });
      }
      if (isStormSurge) {
        this.weaponFxEffects.push({
          kind: 'storm_surge',
          x: fxX,
          y: fxY,
          angle: shotAngle,
          life: 0.22,
          maxLife: 0.22,
          power: 1,
        });
      }
      if (isShotgun) {
        this.weaponFxEffects.push({
          kind: 'muzzle_fan',
          x: fxX,
          y: fxY,
          angle: shotAngle,
          life: 0.16,
          maxLife: 0.16,
          power: 1,
        });
      }
      if (weaponId === 'wardens_carbine') {
        this.weaponFxEffects.push({
          kind: 'rail_tracer',
          x: fxX,
          y: fxY,
          angle: shotAngle,
          life: 0.18,
          maxLife: 0.18,
          power: 1,
        });
      }
      if (weaponId === 'stillpoint' && this.idleTime >= 0.16) {
        const perp = shotAngle + (this.shotCounter % 2 === 0 ? Math.PI / 2 : -Math.PI / 2);
        this.particles.push({
          x: fxX,
          y: fxY,
          vx: Math.cos(perp) * (42 + Math.random() * 28),
          vy: Math.sin(perp) * (42 + Math.random() * 28),
          size: 2.1,
          color: '#5eead4',
          life: 0.14,
          maxLife: 0.14,
          glow: true,
        });
      }

      sound.playShot();
    }
  }

  private getPurgeEscalationParams(purgeElapsedSec: number): {
    tier: number;
    spawnInterval: number;
    enemyCap: number;
    bruteChance: number;
    wispChance: number;
    moveSpeedMult: number;
    hpMult: number;
    batchSize: number;
  } {
    const elapsed = Math.max(0, purgeElapsedSec);
    const tier = Math.floor(elapsed / 15) + 1;
    if (tier === 1) {
      return {
        tier: 1,
        spawnInterval: 2.6,
        enemyCap: 10,
        bruteChance: 0.2,
        wispChance: 0.28,
        moveSpeedMult: 1.0,
        hpMult: 1.25,
        batchSize: 1,
      };
    }
    if (tier === 2) {
      return {
        tier: 2,
        spawnInterval: 1.85,
        enemyCap: 14,
        bruteChance: 0.32,
        wispChance: 0.34,
        moveSpeedMult: 1.12,
        hpMult: 1.45,
        batchSize: 1,
      };
    }
    const extraTiers = tier - 3;
    return {
      tier,
      spawnInterval: Math.max(0.55, 1.25 - extraTiers * 0.22),
      enemyCap: Math.min(30, 18 + extraTiers * 4),
      bruteChance: Math.min(0.55, 0.4 + extraTiers * 0.05),
      wispChance: 0.3,
      moveSpeedMult: Math.min(1.55, 1.22 + extraTiers * 0.08),
      hpMult: Math.min(2.6, 1.65 + extraTiers * 0.22),
      batchSize: tier >= 4 ? 2 : 1,
    };
  }

  private isBossPurgeOverclocked(): boolean {
    if (!this.boss || this.boss.hp <= 0) return false;
    return Boolean(
      this.sectorMap?.purgeActive ||
        (this.sectorMap && this.hasLairModifier('overclocked_bosses'))
    );
  }

  private resetBossPurgeHazard(): void {
    this.bossPurgeHazard.cycleTimer = 2.8;
    this.bossPurgeHazard.phase = 'cooldown';
    this.bossPurgeHazard.phaseDuration = 2.8;
    this.bossPurgeHazard.ringThickness = 58;
    this.bossPurgeHazard.hitCooldown = 0;
  }

  private updateBossPurgeHazard(dt: number): void {
    const h = this.bossPurgeHazard;
    if (h.hitCooldown > 0) {
      h.hitCooldown = Math.max(0, h.hitCooldown - dt);
    }
    h.cycleTimer -= dt;
    if (h.cycleTimer <= 0) {
      if (h.phase === 'cooldown') {
        h.phase = 'telegraph';
        h.phaseDuration = 1.1;
        h.cycleTimer = 1.1;
        sound.playBossTelegraph();
      } else if (h.phase === 'telegraph') {
        h.phase = 'pulse';
        h.phaseDuration = 1.4;
        h.cycleTimer = 1.4;
        this.shakeIntensity = Math.max(this.shakeIntensity, 4.5);
        sound.playBossSummon();
      } else {
        h.phase = 'cooldown';
        h.phaseDuration = 2.8;
        h.cycleTimer = 2.8;
      }
    }

    if (h.phase === 'pulse' && h.hitCooldown <= 0) {
      const band = h.ringThickness;
      const inOuterRing =
        this.player.x < this.arena.x + band ||
        this.player.x > this.arena.x + this.arena.w - band ||
        this.player.y < this.arena.y + band ||
        this.player.y > this.arena.y + this.arena.h - band;
      if (inOuterRing) {
        h.hitCooldown = 0.55;
        const dmg = Math.max(6, Math.round(this.stats.maxHp * 0.08));
        this.damagePlayer(dmg);
        this.spawnBurst(this.player.x, this.player.y, '#fb7185', 8, 125);
        this.shakeIntensity = Math.max(this.shakeIntensity, 3.5);
      }
    }
  }

  private getBossSpeedMult(boss: Boss): number {
    const phaseMult =
      boss.phase === 4 ? 1.5 : boss.phase === 3 ? 1.32 : boss.phase === 2 ? 1.16 : 1.0;
    const spikeMult = this.getStormSpikeSlowMult(boss.x, boss.y, boss.radius);
    const bossSlow = spikeMult < 1.0 ? Math.max(0.65, 1 - (1 - spikeMult) * 0.6) : 1.0;
    const purgeOverclockMult = this.isBossPurgeOverclocked() ? 1.18 : 1.0;
    return phaseMult * (boss.enraged ? 1.3 : 1.0) * bossSlow * purgeOverclockMult;
  }

  private updateBossFight(dt: number): void {
    if (this.roomClearDelay > 0) {
      this.roomClearDelay -= dt;
      if (this.roomClearDelay <= 0) {
        this.checkRoomUntouchedAchievements();
        this.flushDevTotemHealLog(`Boss Room ${this.room}`);
        this.pendingBonusChest = calcBonusChest(this.bonusDepth + 1);
        this.lastChestReward = 0;
        this.persistRunSnapshot('extraction');
        this.phase = 'extraction';
        this.activePointerId = null;
        this.emitHud();
      }
      return;
    }

    const boss = this.boss;
    if (!boss || boss.hp <= 0) return;

    if (boss.fracturedTimer && boss.fracturedTimer > 0) {
      boss.fracturedTimer = Math.max(0, boss.fracturedTimer - dt);
    }

    boss.fightTime += dt;
    if (!boss.enraged && boss.fightTime >= 90) {
      boss.enraged = true;
      this.shakeIntensity = Math.max(this.shakeIntensity, 10);
      this.screenFlash = 0.45;
      this.screenFlashColor = 'rgba(249, 115, 22, 1)';
      sound.playBossSummon();
      this.shockwaves.push({
        x: boss.x,
        y: boss.y,
        radius: boss.radius,
        maxRadius: Math.max(this.arena.w, this.arena.h) * 0.7,
        life: 0.5,
        maxLife: 0.5,
        color: '#f97316',
        lineWidth: 4,
      });
      this.showBanner('Boss Enraged', 'Attack speed +30%', 1.8);
    }

    // Keep Sector Purge countdown ticking during active Boss fights (paused on doorway prompt)
    this.tickSectorPurgeCountdown(dt);

    if (this.isBossPurgeOverclocked()) {
      if (!this.bossPurgeBannerShown) {
        this.bossPurgeBannerShown = true;
        this.resetBossPurgeHazard();
        sound.playBossSummon();
        this.shakeIntensity = Math.max(this.shakeIntensity, 8);
        this.showBanner(
          'PURGE OVERCLOCK',
          `${boss.name} · +18% speed & perimeter hazard`,
          2.8
        );
      }
      this.updateBossPurgeHazard(dt);
    }

    const speedMult = this.getBossSpeedMult(boss);

    boss.homeY = this.arena.y + 72;
    boss.chargeEndY = this.arena.y + this.arena.h - 46;
    if (boss.hitFlash > 0) boss.hitFlash = Math.max(0, boss.hitFlash - dt * 6);
    if (boss.corruptHitFlashTimer && boss.corruptHitFlashTimer > 0) {
      boss.corruptHitFlashTimer = Math.max(0, boss.corruptHitFlashTimer - dt);
    }
    if (boss.phaseFlash > 0) boss.phaseFlash = Math.max(0, boss.phaseFlash - dt * 2.2);
    if (boss.invulnTimer > 0) boss.invulnTimer = Math.max(0, boss.invulnTimer - dt);
    if (boss.stunTimer > 0) boss.stunTimer = Math.max(0, boss.stunTimer - dt);
    // Stasis Pulse freeze: completely locks boss position, rotation, and attack timers while player acts freely
    if (this.stasisBossFreezeTimer > 0) {
      this.stasisBossFreezeTimer = Math.max(0, this.stasisBossFreezeTimer - dt);
      return;
    }
    boss.angle += dt * 0.95 * speedMult;
    boss.driftPhase += dt * 0.95 * speedMult;

    // Maintain trail during dash (Void Sovereign & Tempest Conductor)
    if (boss.action === 'charge_dash' || boss.action === 'arc_charge_dash') {
      boss.trail.unshift({ x: boss.x, y: boss.y });
      if (boss.trail.length > 8) boss.trail.pop();
    } else if (boss.trail.length > 0) {
      boss.trail.pop();
    }

    const isSpawningWake = boss.action === 'idle' && boss.invulnTimer > 0 && boss.fightTime < 1.2;

    // Smoothly glide toward homeY patrol line once awake (hold center during spawn wake-up)
    if (!isSpawningWake && boss.action === 'idle' && Math.abs(boss.homeY - boss.y) > 0.5) {
      boss.y += (boss.homeY - boss.y) * Math.min(1, dt * 4.5);
    }

    const minX = this.arena.x + boss.radius + 18;
    const maxX = this.arena.x + this.arena.w - boss.radius - 18;
    const centerX = this.arena.x + this.arena.w / 2;
    const driftRange = Math.max(30, this.arena.w / 2 - boss.radius - 28);

    boss.timer -= dt;

    switch (boss.action) {
      case 'idle': {
        if (!isSpawningWake) {
          // Gentle lateral patrol along the top of the screen
          const targetX = centerX + Math.sin(boss.driftPhase) * driftRange * 0.72;
          boss.x += (targetX - boss.x) * Math.min(1, dt * 2.6 * speedMult);
          boss.x = Math.max(minX, Math.min(maxX, boss.x));
        }

        if (boss.timer <= 0) {
          this.startNextBossPattern(boss);
        }
        break;
      }

      // ===== BOSS 1 (Void Sovereign) ATTACKS =====
      case 'spread_telegraph': {
        const aggro = this.getAggroTarget(boss.x, boss.y);
        const targetX = Math.max(minX, Math.min(maxX, boss.x + (aggro.x - boss.x) * dt * 0.6));
        boss.x = targetX;
        if (boss.timer <= 0) {
          this.fireBossSpread(boss);
          boss.action = 'idle';
          boss.timer = Math.max(0.75, 2.15 / speedMult);
        }
        break;
      }

      case 'charge_align': {
        const aggro = this.getAggroTarget(boss.x, boss.y);
        const desiredX = Math.max(minX, Math.min(maxX, aggro.x));
        boss.x += (desiredX - boss.x) * Math.min(1, dt * 6.5 * speedMult);
        if (boss.timer <= 0) {
          boss.chargeTargetX = boss.x;
          boss.action = 'charge_telegraph';
          const tele = Math.max(0.95, 1.5 / Math.sqrt(speedMult));
          boss.telegraphTotal = tele;
          boss.timer = tele;
          sound.playBossTelegraph();
        }
        break;
      }

      case 'charge_telegraph': {
        boss.x += (boss.chargeTargetX - boss.x) * Math.min(1, dt * 10);
        if (boss.timer <= 0) {
          boss.action = 'charge_dash';
          boss.timer = 1.2;
          sound.playBossDash();
          this.shakeIntensity = Math.max(this.shakeIntensity, 6);
          this.spawnBurst(boss.x, boss.y, '#f43f5e', 14, 180);
        }
        break;
      }

      case 'charge_dash': {
        const dashSpeed = Math.min(1080, 690 * Math.sqrt(speedMult));
        boss.y += dashSpeed * dt;
        if (boss.y >= boss.chargeEndY || boss.timer <= 0) {
          boss.y = boss.chargeEndY;
          boss.action = 'charge_recover';
          boss.timer = Math.max(0.18, 0.4 / speedMult);
          this.shakeIntensity = Math.max(this.shakeIntensity, 9);
          this.shockwaves.push({
            x: boss.x,
            y: boss.y,
            radius: 12,
            maxRadius: 96,
            life: 0.35,
            maxLife: 0.35,
            color: '#f43f5e',
            lineWidth: 3.5,
          });
          this.spawnBurst(boss.x, boss.y, '#f43f5e', 16, 210);
        }
        break;
      }

      case 'charge_recover': {
        if (boss.timer <= 0) {
          boss.action = 'charge_return';
          boss.timer = 1.6;
        }
        break;
      }

      case 'charge_return': {
        const returnSpeed = 380 * Math.sqrt(speedMult);
        const dy = boss.homeY - boss.y;
        if (Math.abs(dy) <= returnSpeed * dt) {
          boss.y = boss.homeY;
          boss.action = 'idle';
          boss.timer = Math.max(0.7, 2.0 / speedMult);
        } else {
          boss.y += Math.sign(dy) * returnSpeed * dt;
        }
        break;
      }

      case 'summon_telegraph': {
        if (boss.timer <= 0) {
          this.summonBossMinions(boss);
          boss.action = 'idle';
          boss.timer = Math.max(0.85, 1.75 / speedMult);
        }
        break;
      }

      case 'ring_telegraph': {
        if (boss.timer <= 0) {
          this.fireBossRing(boss);
          boss.action = 'idle';
          boss.timer = Math.max(0.75, 1.9 / speedMult);
        }
        break;
      }

      // ===== BOSS 2 (Frost Arbiter / Cryo) ATTACKS =====
      case 'cryo_beam_telegraph': {
        // Hold steady near top-center during clear beam warning
        boss.x += (centerX - boss.x) * Math.min(1, dt * 4.5);
        if (boss.timer <= 0 && boss.cryoBeam) {
          boss.action = 'cryo_beam_sweep';
          const span = Math.abs(boss.cryoBeam.endAngle - boss.cryoBeam.startAngle);
          const dur = span / Math.max(0.15, Math.abs(boss.cryoBeam.sweepSpeed));
          boss.telegraphTotal = dur;
          boss.timer = dur;
          sound.playBossDash();
          this.spawnBurst(boss.x, boss.y, '#7dd3fc', 16, 175);
        }
        break;
      }

      case 'cryo_beam_sweep': {
        const beam = boss.cryoBeam;
        if (!beam) {
          boss.action = 'idle';
          boss.timer = 1.2;
          break;
        }
        beam.currentAngle += beam.sweepSpeed * dt;
        const beamAngles = [
          beam.currentAngle - beam.gapAngle * 0.5,
          beam.currentAngle + beam.gapAngle * 0.5,
        ];
        for (const a of beamAngles) {
          const ex = boss.x + Math.cos(a) * beam.range;
          const ey = boss.y + Math.sin(a) * beam.range;
          const distToRay = this.distPointToSegment(this.player.x, this.player.y, boss.x, boss.y, ex, ey);
          if (distToRay < 9 + this.player.radius - 4) {
            this.damagePlayer(Math.round(boss.damage * 0.92));
            break;
          }
        }

        const passedEnd =
          beam.sweepSpeed >= 0
            ? beam.currentAngle >= beam.endAngle
            : beam.currentAngle <= beam.endAngle;
        if (passedEnd || boss.timer <= 0) {
          boss.cryoBeam = null;
          boss.action = 'idle';
          boss.timer = Math.max(0.85, 1.85 / speedMult);
        }
        break;
      }

      case 'cryo_patch_telegraph': {
        if (boss.timer <= 0) {
          this.deployCryoPatches(boss);
          boss.action = 'idle';
          boss.timer = Math.max(0.75, 1.6 / speedMult);
        }
        break;
      }

      case 'cryo_shard_telegraph': {
        const aggro = this.getAggroTarget(boss.x, boss.y);
        const targetX = Math.max(minX, Math.min(maxX, boss.x + (aggro.x - boss.x) * dt * 0.55));
        boss.x = targetX;
        if (boss.timer <= 0) {
          this.fireCryoShardBurst(boss);
          boss.action = 'idle';
          boss.timer = Math.max(0.85, 1.9 / speedMult);
        }
        break;
      }

      // ===== BOSS 3 (Tempest Conductor / Arc) ATTACKS =====
      case 'arc_strike_telegraph': {
        if (boss.timer <= 0) {
          this.deployArcStrikes(boss);
          boss.action = 'idle';
          boss.timer = Math.max(0.85, 1.7 / speedMult);
        }
        break;
      }

      case 'arc_nodes_telegraph': {
        boss.x += (centerX - boss.x) * Math.min(1, dt * 4);
        if (boss.timer <= 0) {
          this.deployArcNodes(boss);
          boss.action = 'idle';
          boss.timer = Math.max(0.95, 1.85 / speedMult);
        }
        break;
      }

      case 'arc_charge_align': {
        if (boss.timer <= 0) {
          const pad = boss.radius + 26;
          boss.chargeStartX = boss.x;
          boss.chargeStartY = boss.y;
          // Aimed angled vector toward aggro target's zone with comfortable reaction corridor
          const aggro = this.getAggroTarget(boss.x, boss.y);
          const aimA = Math.atan2(aggro.y - boss.y, aggro.x - boss.x);
          const dashDist = Math.min(this.arena.h * 0.72, Math.hypot(aggro.x - boss.x, aggro.y - boss.y) + 95);
          boss.chargeTargetX = Math.max(
            this.arena.x + pad,
            Math.min(this.arena.x + this.arena.w - pad, boss.x + Math.cos(aimA) * dashDist)
          );
          boss.chargeTargetY = Math.max(
            this.arena.y + boss.radius + 70,
            Math.min(this.arena.y + this.arena.h - pad, boss.y + Math.sin(aimA) * dashDist)
          );
          boss.trailSpawnDist = 0;
          boss.action = 'arc_charge_telegraph';
          const tele = Math.max(0.95, 1.38 / Math.sqrt(speedMult));
          boss.telegraphTotal = tele;
          boss.timer = tele;
          sound.playBossTelegraph();
        }
        break;
      }

      case 'arc_charge_telegraph': {
        if (boss.timer <= 0) {
          boss.action = 'arc_charge_dash';
          boss.timer = 1.15;
          boss.trailSpawnDist = 0;
          sound.playBossDash();
          this.shakeIntensity = Math.max(this.shakeIntensity, 6);
          this.spawnBurst(boss.x, boss.y, '#fbbf24', 14, 180);
        }
        break;
      }

      case 'arc_charge_dash': {
        const dx = boss.chargeTargetX - boss.x;
        const dy = boss.chargeTargetY - boss.y;
        const rem = Math.hypot(dx, dy);
        const dashSpeed = Math.min(920, 620 * Math.sqrt(speedMult));
        const step = dashSpeed * dt;

        if (rem <= step || boss.timer <= 0) {
          boss.x = boss.chargeTargetX;
          boss.y = boss.chargeTargetY;
          this.spawnElectricTrailNode(boss.x, boss.y, boss);
          boss.action = 'arc_charge_recover';
          boss.timer = Math.max(0.24, 0.45 / speedMult);
          this.shakeIntensity = Math.max(this.shakeIntensity, 8);
          this.shockwaves.push({
            x: boss.x,
            y: boss.y,
            radius: 12,
            maxRadius: 84,
            life: 0.34,
            maxLife: 0.34,
            color: '#22d3ee',
            lineWidth: 3.2,
          });
          this.spawnBurst(boss.x, boss.y, '#fbbf24', 14, 195);
        } else {
          const mx = (dx / rem) * step;
          const my = (dy / rem) * step;
          boss.x += mx;
          boss.y += my;
          boss.trailSpawnDist = (boss.trailSpawnDist ?? 0) + step;
          if (boss.trailSpawnDist >= 42) {
            boss.trailSpawnDist = 0;
            this.spawnElectricTrailNode(boss.x, boss.y, boss);
          }
        }
        break;
      }

      case 'arc_charge_recover': {
        if (boss.timer <= 0) {
          boss.action = 'arc_charge_return';
          boss.timer = 1.65;
        }
        break;
      }

      case 'arc_charge_return': {
        const returnSpeed = 380 * Math.sqrt(speedMult);
        const dx = centerX - boss.x;
        const dy = boss.homeY - boss.y;
        const distBack = Math.hypot(dx, dy);
        if (distBack <= returnSpeed * dt) {
          boss.x = centerX;
          boss.y = boss.homeY;
          boss.action = 'idle';
          boss.timer = Math.max(0.75, 1.8 / speedMult);
        } else {
          boss.x += (dx / distBack) * returnSpeed * dt;
          boss.y += (dy / distBack) * returnSpeed * dt;
        }
        break;
      }
    }

    // Contact collision with player (disabled while boss is invulnerable / waking up)
    const dist = Math.hypot(boss.x - this.player.x, boss.y - this.player.y);
    if (boss.invulnTimer <= 0 && dist < boss.radius + this.player.radius - 6) {
      const dashing = boss.action === 'charge_dash' || boss.action === 'arc_charge_dash';
      this.damagePlayer(dashing ? Math.round(boss.damage * 1.2) : boss.damage);
    }
  }

  private startNextBossPattern(boss: Boss): void {
    const speedMult = this.getBossSpeedMult(boss);

    if (boss.kind === 'cryo') {
      const cryoPatterns: BossAction[] = [
        'cryo_beam_telegraph',
        'cryo_patch_telegraph',
        'cryo_shard_telegraph',
      ];
      const pick = cryoPatterns[boss.patternIndex % cryoPatterns.length];
      boss.patternIndex += 1;

      if (pick === 'cryo_beam_telegraph') {
        const sweepDir = boss.patternIndex % 2 === 0 ? 1 : -1;
        const halfSpan = 0.56;
        const startA = Math.PI / 2 - sweepDir * halfSpan;
        const endA = Math.PI / 2 + sweepDir * halfSpan;
        const beamRange = Math.hypot(this.arena.w, this.arena.h) * 0.96;
        const sweepSpeed = sweepDir * (boss.phase >= 3 ? 0.44 : 0.36) * (boss.enraged ? 1.18 : 1.0);
        boss.cryoBeam = {
          startAngle: startA,
          currentAngle: startA,
          endAngle: endA,
          sweepSpeed,
          gapAngle: boss.phase >= 4 ? 0.52 : 0.58, // Wide clear gap between the twin frost beams
          range: beamRange,
        };
        boss.action = 'cryo_beam_telegraph';
        const tele = Math.max(0.95, 1.32 / Math.sqrt(speedMult));
        boss.telegraphTotal = tele;
        boss.timer = tele;
        sound.playBossTelegraph();
      } else if (pick === 'cryo_patch_telegraph') {
        boss.pendingPatches = this.planCryoPatches(boss);
        boss.action = 'cryo_patch_telegraph';
        const tele = Math.max(0.8, 1.08 / Math.sqrt(speedMult));
        boss.telegraphTotal = tele;
        boss.timer = tele;
        sound.playBossTelegraph();
      } else {
        boss.action = 'cryo_shard_telegraph';
        const tele = Math.max(0.75, 1.02 / Math.sqrt(speedMult));
        boss.telegraphTotal = tele;
        boss.timer = tele;
        sound.playBossTelegraph();
      }
      return;
    }

    if (boss.kind === 'arc') {
      const arcPatterns: BossAction[] = boss.arcNodes
        ? ['arc_strike_telegraph', 'arc_charge_align']
        : ['arc_strike_telegraph', 'arc_nodes_telegraph', 'arc_charge_align'];
      const pick = arcPatterns[boss.patternIndex % arcPatterns.length];
      boss.patternIndex += 1;

      if (pick === 'arc_strike_telegraph') {
        boss.action = 'arc_strike_telegraph';
        const tele = Math.max(0.45, 0.65 / Math.sqrt(speedMult));
        boss.telegraphTotal = tele;
        boss.timer = tele;
        sound.playBossTelegraph();
      } else if (pick === 'arc_nodes_telegraph') {
        boss.action = 'arc_nodes_telegraph';
        const tele = Math.max(0.65, 0.9 / Math.sqrt(speedMult));
        boss.telegraphTotal = tele;
        boss.timer = tele;
        sound.playBossSummon();
      } else {
        boss.action = 'arc_charge_align';
        boss.timer = Math.max(0.18, 0.3 / speedMult);
      }
      return;
    }

    // Default Boss 1 (Void Sovereign) — keep original patterns unchanged
    const patterns: BossAction[] =
      boss.phase >= 4
        ? ['spread_telegraph', 'ring_telegraph', 'charge_align', 'summon_telegraph']
        : boss.phase >= 3
        ? ['spread_telegraph', 'charge_align', 'summon_telegraph']
        : ['spread_telegraph', 'charge_align'];

    const pick = patterns[boss.patternIndex % patterns.length];
    boss.patternIndex += 1;

    if (pick === 'spread_telegraph') {
      boss.action = 'spread_telegraph';
      const tele = Math.max(0.62, 1.0 / Math.sqrt(speedMult));
      boss.telegraphTotal = tele;
      boss.timer = tele;
      sound.playBossTelegraph();
    } else if (pick === 'charge_align') {
      boss.action = 'charge_align';
      boss.timer = Math.max(0.18, 0.34 / speedMult);
    } else if (pick === 'summon_telegraph') {
      boss.action = 'summon_telegraph';
      const tele = Math.max(0.5, 0.75 / Math.sqrt(speedMult));
      boss.telegraphTotal = tele;
      boss.timer = tele;
      sound.playBossSummon();
    } else {
      boss.action = 'ring_telegraph';
      const tele = Math.max(0.6, 0.9 / Math.sqrt(speedMult));
      boss.telegraphTotal = tele;
      boss.timer = tele;
      sound.playBossTelegraph();
    }
  }

  private planCryoPatches(boss: Boss): Array<{ x: number; y: number; radius: number }> {
    const count = boss.phase >= 3 ? 3 : 2;
    const radius = 50;
    const padX = radius + 24;
    const minY = this.arena.y + Math.max(150, this.arena.h * 0.34);
    const maxY = this.arena.y + this.arena.h - radius - 22;
    const spots: Array<{ x: number; y: number; radius: number }> = [];

    // First patch targets near current aggro spot; others spread into fair side pockets
    const aggro = this.getAggroTarget(boss.x, boss.y);
    spots.push({
      x: Math.max(this.arena.x + padX, Math.min(this.arena.x + this.arena.w - padX, aggro.x)),
      y: Math.max(minY, Math.min(maxY, aggro.y)),
      radius,
    });

    for (let i = 1; i < count; i++) {
      let cx = this.arena.x + padX + this.rng.next() * Math.max(20, this.arena.w - padX * 2);
      let cy = minY + this.rng.next() * Math.max(20, maxY - minY);
      for (let tries = 0; tries < 6; tries++) {
        const candidateX = this.arena.x + padX + this.rng.next() * Math.max(20, this.arena.w - padX * 2);
        const candidateY = minY + this.rng.next() * Math.max(20, maxY - minY);
        if (spots.every((s) => Math.hypot(s.x - candidateX, s.y - candidateY) > radius * 2.15)) {
          cx = candidateX;
          cy = candidateY;
          break;
        }
      }
      spots.push({ x: cx, y: cy, radius });
    }
    return spots;
  }

  private deployCryoPatches(boss: Boss): void {
    const planned = boss.pendingPatches ?? this.planCryoPatches(boss);
    boss.pendingPatches = undefined;
    for (const spot of planned) {
      while (this.icePatches.length >= 4) {
        this.icePatches.shift();
      }
      this.icePatches.push({
        x: spot.x,
        y: spot.y,
        radius: spot.radius,
        life: 8.5,
        maxLife: 8.5,
      });
      this.shockwaves.push({
        x: spot.x,
        y: spot.y,
        radius: 10,
        maxRadius: spot.radius + 14,
        life: 0.36,
        maxLife: 0.36,
        color: '#7dd3fc',
        lineWidth: 2.5,
      });
      this.spawnBurst(spot.x, spot.y, '#bae6fd', 12, 140);
    }
  }

  private fireCryoShardBurst(boss: Boss): void {
    const count = boss.phase >= 3 ? 4 : 3;
    const totalArc = boss.phase >= 3 ? 0.92 : 0.72;
    const aggro = this.getAggroTarget(boss.x, boss.y);
    const aimAngle = Math.atan2(aggro.y - boss.y, aggro.x - boss.x);
    const speed = (188 + boss.phase * 10) * (boss.enraged ? 1.12 : 1.0);

    for (let i = 0; i < count; i++) {
      const frac = i / Math.max(1, count - 1) - 0.5;
      const ang = aimAngle + frac * totalArc;
      this.projectiles.push({
        x: boss.x + Math.cos(ang) * (boss.radius * 0.75),
        y: boss.y + Math.sin(ang) * (boss.radius * 0.75),
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed,
        radius: 10,
        damage: Math.round(boss.damage * 0.85),
        isEnemy: true,
        isCrit: false,
        isCryoShard: true,
        splitOnHit: true,
        pierceLeft: 0,
        chainCount: 0,
        hitIds: new Set(),
        life: 1.75,
        color: '#38bdf8',
      });
    }

    this.shockwaves.push({
      x: boss.x,
      y: boss.y,
      radius: boss.radius * 0.8,
      maxRadius: boss.radius + 54,
      life: 0.34,
      maxLife: 0.34,
      color: '#7dd3fc',
      lineWidth: 2.5,
    });
    this.spawnBurst(boss.x, boss.y, '#bae6fd', 14, 160);
    sound.playBossDash();
  }

  private spawnCryoShardSplits(shard: Projectile): void {
    const baseAngle = Math.atan2(shard.vy, shard.vx);
    const offsets = [-1.45, -0.62, 0.62, 1.45];
    const splitSpeed = 165;
    for (const off of offsets) {
      const ang = baseAngle + off;
      this.projectiles.push({
        x: shard.x + Math.cos(ang) * 6,
        y: shard.y + Math.sin(ang) * 6,
        vx: Math.cos(ang) * splitSpeed,
        vy: Math.sin(ang) * splitSpeed,
        radius: 5.5,
        damage: Math.max(10, Math.round(shard.damage * 0.68)),
        isEnemy: true,
        isCrit: false,
        isCryoShard: true,
        splitOnHit: false,
        pierceLeft: 0,
        chainCount: 0,
        hitIds: new Set(),
        life: 2.0,
        color: '#7dd3fc',
      });
    }
    this.shockwaves.push({
      x: shard.x,
      y: shard.y,
      radius: 4,
      maxRadius: 34,
      life: 0.25,
      maxLife: 0.25,
      color: '#bae6fd',
      lineWidth: 2,
    });
    this.spawnBurst(shard.x, shard.y, '#e0f2fe', 10, 145);
  }

  private deployArcStrikes(boss: Boss): void {
    const count = boss.phase >= 4 ? 6 : boss.phase >= 3 ? 5 : 4;
    const radius = 42;
    const pad = radius + 16;
    const minY = this.arena.y + Math.max(135, this.arena.h * 0.28);
    const maxY = this.arena.y + this.arena.h - pad;
    const placed: Array<{ x: number; y: number }> = [];

    // First bolt telegraphs current aggro target's spot cleanly with >1.3s to walk out
    const aggro = this.getAggroTarget(boss.x, boss.y);
    const px = Math.max(this.arena.x + pad, Math.min(this.arena.x + this.arena.w - pad, aggro.x));
    const py = Math.max(minY, Math.min(maxY, aggro.y));
    placed.push({ x: px, y: py });

    for (let i = 1; i < count; i++) {
      let cx = this.arena.x + pad + this.rng.next() * Math.max(20, this.arena.w - pad * 2);
      let cy = minY + this.rng.next() * Math.max(20, maxY - minY);
      for (let tries = 0; tries < 8; tries++) {
        const tx = this.arena.x + pad + this.rng.next() * Math.max(20, this.arena.w - pad * 2);
        const ty = minY + this.rng.next() * Math.max(20, maxY - minY);
        if (placed.every((p) => Math.hypot(p.x - tx, p.y - ty) > radius * 2.05)) {
          cx = tx;
          cy = ty;
          break;
        }
      }
      placed.push({ x: cx, y: cy });
    }

    const teleDur = boss.enraged ? 1.15 : 1.38;
    const strikeDamage = Math.round(boss.damage * 0.92);
    placed.forEach((pt, idx) => {
      const delay = teleDur + idx * 0.14;
      this.arcStrikes.push({
        x: pt.x,
        y: pt.y,
        radius,
        timer: delay,
        maxTimer: delay,
        damage: strikeDamage,
      });
    });

    this.spawnBurst(boss.x, boss.y, '#fbbf24', 14, 170);
  }

  private getArcNodesLiveCenter(nodes: ArcNodesPair): { x: number; y: number } {
    const pad = 22;
    const minY = this.arena.y + nodes.orbitR + pad;
    const maxY = this.arena.y + this.arena.h - nodes.orbitR - pad;
    if (maxY <= minY) {
      return { x: nodes.centerX, y: nodes.centerY };
    }
    const baseY = Math.max(minY, Math.min(maxY, nodes.centerY));
    const maxUp = baseY - minY;
    const maxDown = maxY - baseY;
    const driftAmp = Math.min(115, Math.min(maxUp, maxDown));
    const elapsed = Math.max(0, nodes.maxLife - nodes.life);
    const dy = Math.sin(elapsed * 0.95) * driftAmp;
    return { x: nodes.centerX, y: baseY + dy };
  }

  private deployArcNodes(boss: Boss): void {
    const orbitR = Math.min(182, Math.max(120, this.arena.w * 0.44));
    const centerX = this.arena.x + this.arena.w / 2;
    const centerY = this.arena.y + this.arena.h * 0.54;
    const dir = boss.patternIndex % 2 === 0 ? 1 : -1;
    const angVel = dir * (boss.phase >= 3 ? 1.0 : 0.85) * (boss.enraged ? 1.15 : 1.0);
    boss.arcNodes = {
      centerX,
      centerY,
      orbitR,
      angle: this.rng.next() * Math.PI * 2,
      angVel,
      life: 5.6,
      maxLife: 5.6,
      warmup: 1.25, // Clear warning tether line before turning lethal
      damage: Math.round(boss.damage * 0.85),
    };
    this.shockwaves.push({
      x: centerX,
      y: centerY,
      radius: 14,
      maxRadius: orbitR + 24,
      life: 0.45,
      maxLife: 0.45,
      color: '#22d3ee',
      lineWidth: 2.5,
    });
    this.spawnBurst(centerX, centerY, '#fbbf24', 16, 170);
  }

  private spawnElectricTrailNode(x: number, y: number, boss: Boss): void {
    while (this.electricTrails.length >= 7) {
      this.electricTrails.shift();
    }
    this.electricTrails.push({
      x,
      y,
      radius: 22,
      life: 3.1,
      maxLife: 3.1,
      damage: Math.round(boss.damage * 0.72),
    });
    this.spawnBurst(x, y, '#fbbf24', 6, 100);
  }

  private fireBossSpread(boss: Boss): void {
    const count = boss.phase >= 3 ? 7 : 5;
    const totalArc = boss.phase >= 3 ? 1.18 : 0.94;
    const aggro = this.getAggroTarget(boss.x, boss.y);
    const aimAngle = Math.atan2(aggro.y - boss.y, aggro.x - boss.x);
    const speed = (boss.phase >= 3 ? 228 : 198) * (boss.enraged ? 1.15 : 1.0);

    for (let i = 0; i < count; i++) {
      const frac = i / (count - 1) - 0.5;
      const ang = aimAngle + frac * totalArc;
      this.projectiles.push({
        x: boss.x + Math.cos(ang) * (boss.radius * 0.7),
        y: boss.y + Math.sin(ang) * (boss.radius * 0.7),
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed,
        radius: 8,
        damage: Math.round(boss.damage * 0.85),
        isEnemy: true,
        isCrit: false,
        pierceLeft: 0,
        chainCount: 0,
        hitIds: new Set(),
        life: 5,
        color: '#ff2e93',
        visualKind: boss.kind === 'void' ? 'keeper_node' : undefined,
      });
    }

    this.shockwaves.push({
      x: boss.x,
      y: boss.y,
      radius: boss.radius * 0.8,
      maxRadius: boss.radius + 54,
      life: 0.32,
      maxLife: 0.32,
      color: '#ff2e93',
      lineWidth: 2.5,
    });
    this.spawnBurst(boss.x, boss.y, '#ff5c8a', 12, 160);
    this.shakeIntensity = Math.max(this.shakeIntensity, 4);
  }

  private fireBossRing(boss: Boss): void {
    // Pattern 4 (Phase 4 / <=25% HP): Expanding ring of projectiles
    const count = 12;
    const speed = 168 * (boss.enraged ? 1.15 : 1.0);
    const baseOffset = boss.ringOffset;
    boss.ringOffset += Math.PI / count;

    for (let i = 0; i < count; i++) {
      const ang = baseOffset + (i / count) * Math.PI * 2;
      this.projectiles.push({
        x: boss.x + Math.cos(ang) * (boss.radius * 0.85),
        y: boss.y + Math.sin(ang) * (boss.radius * 0.85),
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed,
        radius: 7.5,
        damage: Math.round(boss.damage * 0.8),
        isEnemy: true,
        isCrit: false,
        pierceLeft: 0,
        chainCount: 0,
        hitIds: new Set(),
        life: 6,
        color: '#ff3b5c',
        visualKind: boss.kind === 'void' ? 'keeper_purge' : undefined,
      });
    }

    this.shockwaves.push({
      x: boss.x,
      y: boss.y,
      radius: boss.radius * 0.8,
      maxRadius: boss.radius + 95,
      life: 0.4,
      maxLife: 0.4,
      color: '#ff3b5c',
      lineWidth: 3,
    });
    this.spawnBurst(boss.x, boss.y, '#ff2e93', 16, 175);
    this.shakeIntensity = Math.max(this.shakeIntensity, 6);
  }

  private summonBossMinions(boss: Boss): void {
    // Under Purge Overclock, cap boss arena adds at 2 total drones max to avoid flooding.
    const overclocked = this.isBossPurgeOverclocked();
    const maxAddsAllowed = overclocked ? Math.max(0, 2 - this.enemies.length) : 4;
    if (maxAddsAllowed <= 0) return;

    // Summon small enemies in a glowing arc around the boss
    const offsets = [
      { x: -78, y: 24 },
      { x: -34, y: 58 },
      { x: 34, y: 58 },
      { x: 78, y: 24 },
    ].slice(0, maxAddsAllowed);
    for (const off of offsets) {
      const sx = Math.max(
        this.arena.x + 22,
        Math.min(this.arena.x + this.arena.w - 22, boss.x + off.x)
      );
      const sy = Math.max(
        this.arena.y + 28,
        Math.min(this.arena.y + this.arena.h * 0.55, boss.y + off.y)
      );
      const hp = Math.round(44 * (1 + (this.room / 4 - 1) * 0.4));
      this.enemies.push({
        id: this.nextEnemyId++,
        kind: 'mite',
        x: sx,
        y: sy,
        vx: 0,
        vy: 0,
        radius: 13,
        hp,
        maxHp: hp,
        speed: 108,
        damage: 11,
        angle: this.rng.next() * Math.PI * 2,
        hitFlash: 0,
        stunTimer: 0,
        shootTimer: 99,
        telegraph: 0,
        shardValue: 2,
        scoreValue: 35,
        animPhase: this.rng.next(),
        walkDist: 0,
        fireAnimTimer: 0,
      });
      this.shockwaves.push({
        x: sx,
        y: sy,
        radius: 4,
        maxRadius: 34,
        life: 0.34,
        maxLife: 0.34,
        color: '#c084fc',
        lineWidth: 2,
      });
      this.spawnBurst(sx, sy, '#c084fc', 8, 120);
    }
  }

  private damageBoss(
    amount: number,
    isCrit: boolean,
    fromEffect: boolean,
    fromSuper: boolean,
    skipDamageNumber = false,
    telemetrySource?: TelemetryDamageSource
  ): void {
    const boss = this.boss;
    if (!boss || boss.hp <= 0) return;

    // Brief invulnerable moment at each phase change
    if (boss.invulnTimer > 0) {
      if (!fromSuper) {
        this.spawnBurst(
          boss.x + (Math.random() - 0.5) * boss.radius,
          boss.y + (Math.random() - 0.5) * boss.radius * 0.6,
          '#e0f2fe',
          3,
          100
        );
      }
      return;
    }

    // Vanguard trait (+10% boss damage) + Apex Breaker perk + Firewall Vault-Cracker (+35% vs bosses) + Fractured (+20%)
    const firewallBossBonus = this.classId === 'firewall' ? 0.35 : 0;
    const fracturedMult = boss.fracturedTimer && boss.fracturedTimer > 0 ? 1.2 : 1.0;
    const bossFactionMult =
      (1 + (this.factionId === 'vanguard' ? 0.1 : 0) + this.stats.bossDamageBonus + firewallBossBonus) *
      fracturedMult;
    const finalAmount = amount * bossFactionMult;

    boss.hp = Math.max(0, boss.hp - finalAmount);
    boss.hitFlash = 1;
    this.recordTelemetryDamage(finalAmount, fromEffect, fromSuper, telemetrySource);

    // Charge Super bar on boss damage so Super stays exciting in the boss fight
    if (!fromSuper && this.superCharge < SUPER_CHARGE_NEEDED) {
      const chargeGain = amount * (fromEffect ? 0.45 : 0.72) * this.stats.superChargeRate;
      this.addSuperCharge(chargeGain);
    }

    if (!fromSuper) {
      sound.playHit(isCrit);
      const hitCp = getClassElementalPalette(this.classId);
      this.spawnBurst(
        boss.x + (Math.random() - 0.5) * boss.radius * 0.8,
        boss.y + (Math.random() - 0.5) * boss.radius * 0.6,
        isCrit ? hitCp.core : hitCp.primary,
        isCrit ? 6 : 3,
        120
      );
    }

    if (!skipDamageNumber) {
      this.recordDamageNumber(
        boss.id,
        amount,
        boss.x + (Math.random() - 0.5) * 28,
        boss.y - boss.radius * 0.65,
        isCrit,
        fromSuper,
        false
      );
    }

    // Check 75%, 50%, and 25% phase transitions with brief invulnerable flash
    const hpRatio = boss.hp / boss.maxHp;
    const nextPhase: 1 | 2 | 3 | 4 =
      hpRatio <= 0.25 ? 4 : hpRatio <= 0.5 ? 3 : hpRatio <= 0.75 ? 2 : 1;

    if (boss.hp > 0 && nextPhase > boss.phase) {
      boss.phase = nextPhase;
      boss.phase2 = nextPhase >= 2;
      boss.invulnTimer = 0.85;
      boss.phaseFlash = 1.0;
      this.shakeIntensity = Math.max(this.shakeIntensity, 12);
      this.screenFlash = 0.55;
      this.screenFlashColor =
        nextPhase === 4 ? 'rgba(56, 189, 248, 1)' : nextPhase === 3 ? 'rgba(244, 63, 94, 1)' : 'rgba(255, 255, 255, 1)';
      sound.playBossSummon();

      this.shockwaves.push({
        x: boss.x,
        y: boss.y,
        radius: boss.radius,
        maxRadius: Math.max(this.arena.w, this.arena.h) * 0.68,
        life: 0.5,
        maxLife: 0.5,
        color: nextPhase === 4 ? '#ff2e93' : nextPhase === 3 ? '#f43f5e' : '#ff5c8a',
        lineWidth: 4.5,
      });

      if (boss.kind === 'void') {
        if (nextPhase === 2) {
          this.showBanner('Phase 2', 'Attacks accelerated', 1.5);
        } else if (nextPhase === 3) {
          this.showBanner('Phase 3', 'Summoning reinforcements', 1.6);
          this.summonBossMinions(boss);
          if (boss.action === 'idle') {
            boss.timer = Math.min(boss.timer, 0.7);
          }
        } else if (nextPhase === 4) {
          this.showBanner('Phase 4', 'Ring barrage unlocked', 1.7);
          boss.patternIndex = 1; // queue ring_telegraph right away
          if (boss.action === 'idle') {
            boss.timer = Math.min(boss.timer, 0.75);
          }
        }
      } else if (boss.kind === 'cryo') {
        if (nextPhase === 2) {
          this.showBanner('Phase 2', 'Frost deepens', 1.5);
        } else if (nextPhase === 3) {
          this.showBanner('Phase 3', 'Glacial barrage intensifies', 1.6);
        } else if (nextPhase === 4) {
          this.showBanner('Phase 4', 'Whiteout surge', 1.7);
        }
      } else {
        if (nextPhase === 2) {
          this.showBanner('Phase 2', 'Voltage rising', 1.5);
        } else if (nextPhase === 3) {
          this.showBanner('Phase 3', 'Arc overload active', 1.6);
        } else if (nextPhase === 4) {
          this.showBanner('Phase 4', 'Tempest apex', 1.7);
        }
      }
    }

    // Boss defeated!
    if (boss.hp <= 0) {
      this.kills += 1;
      this.recordTelemetryKill();
      if (
        this.classId === 'glitch' &&
        (boss.fracturedTimer ?? 0) > 0 &&
        (this.glitchStealthTimer > 0 ||
          this.glitchPostStealthWindowTimer > 0 ||
          this.glitchPostCrashWindowTimer > 0)
      ) {
        this.incrementAchievement('glitch', 'glitch_ambush_crits', this.getGlitchExecutionWeight());
      }
      this.score += 1000;
      this.awardPerkXp(PROGRESSION_XP_AWARDS.perBossKill);
      this.awardWeaponXp(PROGRESSION_XP_AWARDS.perBossKill);
      this.awardSeasonalCoreXp(PROGRESSION_XP_AWARDS.perBossKill);
      this.awardShards(24);
      this.bossDefeatedThisRun = true;
      if (
        this.sectorMap?.lairIndex === 3 ||
        (!this.sectorMap && !this.isBonusRoom && getActForRoom(this.room) >= 3)
      ) {
        this.unlockDifficultyProgression('boss3_clear');
      }
      this.roomsClearedThisRun += 1;
      this.lastClearedWasBoss = true;
      this.hitStopTimer = 0.085;
      this.shakeIntensity = 18;
      this.screenFlash = 0.85;
      this.screenFlashColor =
        boss.kind === 'cryo'
          ? 'rgba(125, 211, 252, 1)'
          : boss.kind === 'arc'
          ? 'rgba(250, 204, 21, 1)'
          : 'rgba(192, 132, 252, 1)';
      sound.playBossDefeat();
      this.triggerGamepadVibrate(400, 0.9, 0.9);

      // Dramatic multi-burst explosion
      this.spawnBurst(boss.x, boss.y, '#c084fc', 36, 300);
      this.spawnBurst(boss.x, boss.y, '#22d3ee', 28, 250);
      this.spawnBurst(boss.x, boss.y, '#fb7185', 22, 220);
      this.shockwaves.push({
        x: boss.x,
        y: boss.y,
        radius: 14,
        maxRadius: Math.max(this.arena.w, this.arena.h) * 0.85,
        life: 0.65,
        maxLife: 0.65,
        color: boss.kind === 'cryo' ? '#7dd3fc' : boss.kind === 'arc' ? '#fbbf24' : '#c084fc',
        lineWidth: 5,
      });

      // Clear remaining minions, enemy projectiles, and boss hazards cleanly
      for (const e of this.enemies) {
        this.spawnBurst(e.x, e.y, '#fb7185', 8, 150);
      }
      this.enemies = [];
      for (const p of this.projectiles) {
        if (p.isEnemy) this.spawnBurst(p.x, p.y, '#f472b6', 5, 90);
      }
      this.projectiles = [];
      this.icePatches = [];
      this.arcStrikes = [];
      this.electricTrails = [];
      for (const s of this.shardDrops) {
        this.awardShards(s.value);
      }
      this.shardDrops = [];

      if (this.minHpRatioThisRoom >= 0.5) {
        this.trackContractProgress('rooms_above_hp_pct', 1);
      }

      const clearedAct = this.sectorMap ? this.sectorMap.lairIndex : getActForRoom(this.room);
      this.flushDevTotemHealLog(`Boss Lair ${clearedAct}`);
      this.boss = null;
      this.resetBossPurgeHazard();
      if (this.corruptedAnomaly?.id === 'glass-override') {
        this.corruptedAnomaly = null;
      }
      if (this.sectorMap) {
        const map = this.sectorMap;
        map.bossDefeated = true;
        this.isBossRoom = false;
        const bossRoom = map.rooms[map.bossRoomId];
        bossRoom.cleared = true;
        bossRoom.locked = false;
        unlockAllSectorDoors(map);
        // Spawn Blue (Extract) & Red (Push Deeper / Endless) beacons in Room 6
        bossRoom.props = bossRoom.props.filter(
          (p) => p.kind !== 'blue_beacon' && p.kind !== 'red_beacon'
        );
        bossRoom.props.push(
          {
            id: `blue-beacon-l${map.lairIndex}`,
            kind: 'blue_beacon',
            xNorm: 0.34,
            yNorm: 0.56,
            radius: 38,
            holdDuration: SECTOR_BEACON_HOLD_SEC,
            progress: 0,
            completed: false,
            pulsePhase: 0,
            damageCooldown: 0,
          },
          {
            id: `red-beacon-l${map.lairIndex}`,
            kind: 'red_beacon',
            xNorm: 0.66,
            yNorm: 0.56,
            radius: 38,
            holdDuration: 3.0,
            progress: 0,
            completed: false,
            pulsePhase: Math.PI,
            damageCooldown: 0,
          }
        );
        this.roomClearDelay = 0;
        this.persistRunSnapshot('playing');
        this.showBanner(
          `LAIR ${map.lairIndex} BOSS DEFEATED`,
          map.lairIndex < 3
            ? `EXTRACT: Leave & unlock Lair ${map.lairIndex + 1} · RED: Enter Lair ${map.lairIndex + 1}`
            : 'EXTRACT: Leave · RED: Enter Endless Bonus',
          3.2
        );
        this.emitHud();
        return;
      }
      this.pendingBonusChest = calcBonusChest(this.bonusDepth + 1);
      this.lastChestReward = 0;
      this.persistRunSnapshot('extraction');
      this.showBanner(
        `Act ${clearedAct} Boss Defeated`,
        clearedAct < TOTAL_ACTS ? `Extract or Push On to Act ${clearedAct + 1}` : 'Extract or Enter Bonus Rooms',
        1.5
      );
      this.roomClearDelay = 1.25;
    }
  }

  private triggerTetherShockwave(cx: number, cy: number, milestonePct: number): void {
    this.tetherAnchorPulseStart = this.worldTime;
    sound.playBossSummon();
    this.shakeIntensity = Math.max(this.shakeIntensity, 6);

    // Expanding primary and secondary tether shockwave rings
    this.shockwaves.push({
      x: cx,
      y: cy,
      radius: 18,
      maxRadius: TETHER_SHOCKWAVE_RADIUS,
      life: 0.48,
      maxLife: 0.48,
      color: '#34d399',
      lineWidth: 4,
    });
    this.shockwaves.push({
      x: cx,
      y: cy,
      radius: 10,
      maxRadius: TETHER_SHOCKWAVE_RADIUS * 0.82,
      life: 0.36,
      maxLife: 0.36,
      color: '#67e8f9',
      lineWidth: 2,
    });
    this.spawnBurst(cx, cy, '#34d399', 18, 220);
    this.spawnBurst(cx, cy, '#67e8f9', 10, 170);

    // Knock back nearby enemies and apply brief stun
    for (const enemy of this.enemies) {
      if (enemy.hp <= 0) continue;
      const dx = enemy.x - cx;
      const dy = enemy.y - cy;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist <= TETHER_SHOCKWAVE_RADIUS + enemy.radius) {
        const nx = dx / dist;
        const ny = dy / dist;
        const knockback =
          Math.max(48, Math.min(90, (TETHER_SHOCKWAVE_RADIUS - dist) * 0.45 + 42)) *
          this.getKnockbackScale();
        const prevEx = enemy.x;
        const prevEy = enemy.y;
        enemy.x = Math.max(
          this.arena.x + enemy.radius,
          Math.min(this.arena.x + this.arena.w - enemy.radius, enemy.x + nx * knockback)
        );
        enemy.y = Math.max(
          this.arena.y + enemy.radius,
          Math.min(this.arena.y + this.arena.h - enemy.radius, enemy.y + ny * knockback)
        );
        this.observeLowGravEnemyKnockback(enemy.id, prevEx, prevEy, enemy.x, enemy.y);
        enemy.vx = nx * 120;
        enemy.vy = ny * 120;
        enemy.stunTimer = Math.max(enemy.stunTimer, TETHER_SHOCKWAVE_STUN);
        enemy.telegraph = 0;
        this.spawnBurst(enemy.x, enemy.y, '#6ee7b7', 5, 110);
      }
    }

    // Clear enemy projectiles within 190px
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const proj = this.projectiles[i];
      if (!proj.isEnemy) continue;
      if (Math.hypot(proj.x - cx, proj.y - cy) <= TETHER_SHOCKWAVE_RADIUS) {
        this.spawnBurst(proj.x, proj.y, '#67e8f9', 4, 85);
        this.projectiles.splice(i, 1);
      }
    }

    this.floatingTexts.push({
      x: cx,
      y: Math.max(this.arena.y + 34, cy - 26),
      vy: -32,
      text: `${milestonePct}% PULSE`,
      life: 0.78,
      maxLife: 0.78,
      color: '#6ee7b7',
      scale: 1.05,
    });
  }

  private updateTetherSurge(dt: number): void {
    const cx = this.arena.x + this.arena.w * 0.5;
    const cy = this.arena.y + this.arena.h * 0.5;
    const ringRadius = this.getActiveTetherRingRadius();
    const insideRing =
      Math.hypot(this.player.x - cx, this.player.y - cy) <= ringRadius;
    const rate = insideRing ? 1.0 : TETHER_OUTSIDE_RATE;

    // Never decay progress when stepping outside the ring
    const duration = this.getActiveTetherDuration();
    this.tetherProgress = Math.min(
      1,
      this.tetherProgress + (dt * rate) / duration
    );

    if (this.isTutorialRun) {
      if (!this.tutorialPurgeLineShown && this.tetherProgress >= 0.5 && this.tetherProgress < 1) {
        this.tutorialPurgeLineShown = true;
        this.setTutorialPrompt('r4_purge', false, false);
      }
    } else {
      // Trigger rhythmic breathing-room shockwaves at 25%, 50%, and 75%
      for (let i = 0; i < TETHER_MILESTONES.length; i++) {
        const milestone = TETHER_MILESTONES[i];
        if (!this.tetherMilestonesTriggered[i] && this.tetherProgress >= milestone) {
          this.tetherMilestonesTriggered[i] = true;
          this.triggerTetherShockwave(cx, cy, Math.round(milestone * 100));
        }
      }
    }

    if (this.tetherProgress >= 1) {
      if (this.isTutorialRun) {
        this.tutorialStep = null;
        this.tutorialNeedsConfirm = false;
        this.tutorialFrozen = false;
      }
      this.completeExtraction();
      return;
    }

    if (!this.isTutorialRun) {
      // Rotate active directional spawn edges every ~3s with a brief warning glow
      if (this.tetherEdgeGlowTimer > 0) {
        this.tetherEdgeGlowTimer = Math.max(0, this.tetherEdgeGlowTimer - dt);
      }
      this.tetherBreachTimer -= dt;
      if (this.tetherBreachTimer <= 0) {
        this.tetherActiveEdges = this.rollTetherActiveEdges(this.tetherActiveEdges);
        this.tetherBreachTimer = TETHER_BREACH_ROTATE_INTERVAL;
        this.tetherEdgeGlowTimer = TETHER_EDGE_WARNING_DURATION;
        this.tetherSpawnTimer = Math.max(this.tetherSpawnTimer, 0.55);
      }

      // Enforce active enemy cap (6 normal, 7 Bonus Room) and wisp cap (max 2)
      const maxEnemies = this.isBonusRoom ? TETHER_MAX_ENEMIES_BONUS : TETHER_MAX_ENEMIES_BASE;
      let aliveCount = 0;
      let wispCount = 0;
      for (const e of this.enemies) {
        if (e.hp <= 0) continue;
        aliveCount += 1;
        if (e.kind === 'wisp') wispCount += 1;
      }

      this.tetherSpawnTimer -= dt;
      if (this.tetherSpawnTimer <= 0 && this.tetherEdgeGlowTimer <= 0.12 && aliveCount < maxEnemies) {
        this.spawnTetherEnemy('mite');
        aliveCount += 1;
        if (aliveCount < maxEnemies) {
          const canSpawnWisp = this.tetherSpawnCount % 2 === 1 && wispCount < TETHER_MAX_WISPS;
          this.spawnTetherEnemy(canSpawnWisp ? 'wisp' : 'mite');
        }
        this.tetherSpawnCount += 1;
        this.tetherSpawnTimer = Math.max(0.62, 1.0 - this.tetherProgress * 0.28);
      }
    }

    if (Math.random() < dt * (insideRing ? 14 : 6)) {
      const a = Math.random() * Math.PI * 2;
      this.particles.push({
        x: cx + Math.cos(a) * TETHER_RING_RADIUS,
        y: cy + Math.sin(a) * TETHER_RING_RADIUS,
        vx: Math.cos(a) * 14,
        vy: Math.sin(a) * 14,
        size: 1.8 + Math.random() * 1.4,
        life: 0.25,
        maxLife: 0.25,
        color: insideRing ? '#34d399' : '#38bdf8',
        glow: true,
      });
    }
  }

  private updateSalvageBeacon(dt: number): void {
    const sb = this.salvageBeacon;
    if (!sb || sb.activated) return;

    const dist = Math.hypot(this.player.x - sb.x, this.player.y - sb.y);
    const inside = dist <= sb.radius + this.player.radius;

    if (inside) {
      sb.activeTimer = Math.min(sb.activeDuration, sb.activeTimer + dt);
      if (sb.activeTimer >= sb.activeDuration) {
        sb.activated = true;
        this.activateSalvageBeacon(sb);
      }
    }
  }

  private activateSalvageBeacon(sb: { x: number; y: number; radius: number }): void {
    const act = getActForRoom(this.room);
    const baseShards = 18 + Math.floor(this.rng.next() * 18); // 18 to 35
    const finalShards = Math.round(baseShards * (1 + (act - 1) * 0.35));
    this.awardShards(finalShards);

    this.player.hp = Math.min(this.stats.maxHp, this.player.hp + 10);

    sound.playBossSummon();
    this.spawnBurst(sb.x, sb.y, '#38bdf8', 22, 180);
    this.spawnBurst(sb.x, sb.y, '#fbbf24', 18, 160);
    this.shockwaves.push({
      x: sb.x,
      y: sb.y,
      radius: 10,
      maxRadius: 120,
      life: 0.45,
      maxLife: 0.45,
      color: '#38bdf8',
      lineWidth: 3,
    });

    this.showBanner('AMBUSH!', 'Salvage beacon triggered · Defeat the ambush', 1.8);
    this.spawnAmbush();
    this.salvageBeacon = null;
  }

  private spawnAmbush(): void {
    this.spawnAmbushEnemy('brute');
    this.spawnAmbushEnemy('mite');
    this.spawnAmbushEnemy('mite');
    this.spawnAmbushEnemy('mite');
  }

  private spawnAmbushEnemy(kind: EnemyKind): void {
    const pad = 24;
    const side = Math.floor(this.rng.next() * 4);
    let x = this.arena.x + this.arena.w * 0.5;
    let y = this.arena.y - 22;
    if (side === 0) {
      x = this.arena.x + pad + this.rng.next() * (this.arena.w - pad * 2);
      y = this.arena.y - 22;
    } else if (side === 1) {
      x = this.arena.x + pad + this.rng.next() * (this.arena.w - pad * 2);
      y = this.arena.y + this.arena.h + 22;
    } else if (side === 2) {
      x = this.arena.x - 22;
      y = this.arena.y + pad + this.rng.next() * (this.arena.h - pad * 2);
    } else {
      x = this.arena.x + this.arena.w + 22;
      y = this.arena.y + pad + this.rng.next() * (this.arena.h - pad * 2);
    }

    const act = getActForRoom(this.room);
    const hpScale = 1 + (this.room - 1) * 0.34 + (act - 1) * 0.45;
    const actDmgMult = 1 + (act - 1) * 0.22;
    const actSpeedMult = 1 + Math.min(0.45, (this.room - 1) * 0.032 + (act - 1) * 0.05);

    let radius = 14;
    let baseHp = 28;
    let speed = 104 + this.rng.next() * 20;
    let damage = 11;
    let shardValue = 1;
    let scoreValue = 40;

    if (kind === 'wisp') {
      radius = 16;
      baseHp = 44;
      speed = 70 + this.rng.next() * 14;
      damage = 14;
      shardValue = 2;
      scoreValue = 75;
    } else if (kind === 'brute') {
      radius = 23;
      baseHp = 135;
      speed = 46 + this.rng.next() * 8;
      damage = 20;
      shardValue = 5;
      scoreValue = 160;
    }

    const maxHp = Math.round(baseHp * hpScale * (this.isBonusRoom ? 1.48 : 1));

    this.enemies.push({
      id: this.nextEnemyId++,
      kind,
      x,
      y,
      vx: 0,
      vy: 0,
      radius,
      hp: maxHp,
      maxHp,
      speed: speed * actSpeedMult * 1.25,
      damage: Math.round(damage * actDmgMult),
      angle: this.rng.next() * Math.PI * 2,
      hitFlash: 0,
      stunTimer: 0,
      shootTimer: kind === 'wisp' ? 1.2 : 2.0,
      telegraph: 0,
      shardValue,
      scoreValue,
      animPhase: this.rng.next(),
      walkDist: 0,
      fireAnimTimer: 0,
    });
    this.spawnBurst(x, y, '#fb7185', 10, 140);
  }

  private updateWaves(dt: number): void {
    if (this.roomClearDelay > 0) {
      this.roomClearDelay -= dt;
      if (this.roomClearDelay <= 0) {
        this.checkRoomUntouchedAchievements();
        this.flushDevTotemHealLog(`Room ${this.room}`);
        if (this.minHpRatioThisRoom >= 0.5) {
          this.trackContractProgress('rooms_above_hp_pct', 1);
        }
        this.activePointerId = null;
        if (this.isBonusRoom) {
          this.pendingBonusChest = calcBonusChest(this.bonusDepth + 1);
          this.persistRunSnapshot('extraction');
          this.phase = 'extraction';
          this.emitHud();
        } else {
          this.pendingWindfall =
            this.factionId === 'brokers' &&
            this.getActiveFactionRank() >= 5 &&
            this.rng.next() < 0.35;
          this.openLootChoices(false, false);
        }
      }
      return;
    }

    if (this.waveCooldown > 0) {
      this.waveCooldown -= dt;
      return;
    }

    if (this.spawnQueue.length > 0) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        const nextKind = this.spawnQueue.shift()!;
        this.spawnEnemy(nextKind);
        this.spawnTimer = this.isBonusRoom
          ? Math.max(0.18, 0.48 - this.bonusDepth * 0.08)
          : Math.max(0.32, 0.72 - this.room * 0.05);
      }
    } else if (this.enemies.length === 0) {
      if (this.wave < TOTAL_WAVES_PER_ROOM) {
        this.wave += 1;
        this.waveCooldown = 0.85;
        if (this.isBonusRoom) {
          this.prepareBonusWave(this.bonusDepth, this.wave);
          this.showBanner(`Bonus Wave ${this.wave}/${TOTAL_WAVES_PER_ROOM}`, null, 1.35);
        } else {
          this.prepareWave(this.room, this.wave);
          this.showBanner(`Wave ${this.wave} of ${TOTAL_WAVES_PER_ROOM}`, null, 1.35);
        }
        sound.playWaveClear();
        this.persistRunSnapshot('playing');
      } else {
        // Room complete!
        sound.playWaveClear();
        // Dissolve leftover enemy bullets into sparks
        for (const p of this.projectiles) {
          if (p.isEnemy) this.spawnBurst(p.x, p.y, '#c084fc', 5, 80);
        }
        this.projectiles = [];
        // Collect any remaining shards automatically
        for (const s of this.shardDrops) {
          this.awardShards(s.value);
        }
        this.shardDrops = [];

        if (this.isBonusRoom) {
          const chest = calcBonusChest(this.bonusDepth);
          this.shards += chest;
          this.lastChestReward = chest;
          this.score += 500 * this.bonusDepth;
          this.shakeIntensity = Math.max(this.shakeIntensity, 12);
          this.screenFlash = 0.55;
          this.screenFlashColor = 'rgba(251, 191, 36, 1)';
          sound.playBossDefeat();
          this.spawnBurst(this.player.x, this.player.y, '#fbbf24', 32, 260);
          this.spawnBurst(this.player.x, this.player.y, '#38bdf8', 22, 220);
          this.shockwaves.push({
            x: this.player.x,
            y: this.player.y,
            radius: 12,
            maxRadius: 220,
            life: 0.58,
            maxLife: 0.58,
            color: '#fbbf24',
            lineWidth: 4.5,
          });
          this.floatingTexts.push({
            x: this.player.x,
            y: this.player.y - 38,
            vy: -54,
            text: `+${chest} SHARDS`,
            life: 1.15,
            maxLife: 1.15,
            color: '#fde047',
            scale: 1.35,
          });
          this.showBanner(`Bonus Room ${this.bonusDepth} Cleared`, `Chest: +${chest} Shards`, 1.4);
          this.roomClearDelay = 1.25;
        } else {
          const roomBonus = this.awardShards(12 + (this.room - 1) * 4);
          this.roomsClearedThisRun += 1;
          this.floatingTexts.push({
            x: this.player.x,
            y: this.player.y - 34,
            vy: -48,
            text: `+${roomBonus} Shards`,
            life: 0.95,
            maxLife: 0.95,
            color: '#38bdf8',
            scale: 1.12,
          });
          const actNum = getActForRoom(this.room);
          const roundNum = Math.min(ROUNDS_PER_ACT, Math.floor((this.room - 1) % ROUNDS_PER_ACT) + 1);
          this.showBanner(`Act ${actNum} · Round ${roundNum} Cleared`, `+${roomBonus} Shards`, 1.2);
          this.roomClearDelay = 0.95;
        }
      }
    }
  }

  private updateTotems(dt: number): void {
    if (this.totemPeriodicHealCd > 0) {
      this.totemPeriodicHealCd = Math.max(0, this.totemPeriodicHealCd - dt);
    }
    if (
      import.meta.env.DEV &&
      this.classId === 'conduit' &&
      this.totems.some(
        (t) => Math.hypot(this.player.x - t.x, this.player.y - t.y) <= this.stats.totemRadius
      )
    ) {
      this.devTotemHealLog.timeInRingSec += dt;
    }

    for (let i = this.totems.length - 1; i >= 0; i--) {
      const t = this.totems[i];
      t.life -= dt;
      t.spin += dt * 1.9;
      t.pulse = Math.max(0, t.pulse - dt * 1.4);
      if ((t.dischargeFlash ?? 0) > 0) {
        t.dischargeFlash = Math.max(0, (t.dischargeFlash ?? 0) - dt * 2.8);
      }

      if (t.life <= 0) {
        this.spawnBurst(t.x, t.y, '#fbbf24', 14, 150);
        this.totems.splice(i, 1);
        continue;
      }

      const lifeRatio = Math.max(0, t.life / Math.max(0.01, t.maxLife));
      const distToPlayer = Math.hypot(this.player.x - t.x, this.player.y - t.y);
      const conduitInsideRing =
        this.classId === 'conduit' && distToPlayer <= this.stats.totemRadius;

      // Build Conduit Resonance Charge (0 -> 3 pips) while holding the line inside the ring
      if (conduitInsideRing) {
        const prevPips = Math.floor(t.resonanceCharge ?? 0);
        t.resonanceCharge = Math.min(3, (t.resonanceCharge ?? 0) + dt * 0.35);
        const nextPips = Math.floor(t.resonanceCharge);
        if (nextPips > prevPips) {
          this.spawnBurst(t.x, t.y - 10, nextPips >= 3 ? '#fde68a' : '#38bdf8', 7, 115);
          if (nextPips >= 3) sound.playConduitChargeMax();
        }
      }

      // Zap nearby enemies
      t.tickTimer -= dt;
      if (t.tickTimer <= 0) {
        t.tickTimer = 1 / this.stats.totemTickRate;
        t.pulse = 1;

        if (conduitInsideRing) {
          const prevPips = Math.floor(t.resonanceCharge ?? 0);
          t.resonanceCharge = Math.min(3, (t.resonanceCharge ?? 0) + 0.35);
          const nextPips = Math.floor(t.resonanceCharge);
          if (nextPips > prevPips) {
            this.spawnBurst(t.x, t.y - 10, nextPips >= 3 ? '#fde68a' : '#38bdf8', 7, 115);
            if (nextPips >= 3) sound.playConduitChargeMax();
          }
        }

        const rSq = this.stats.totemRadius * this.stats.totemRadius;
        this.notifyBreakablesHit(t.x, t.y, this.stats.totemRadius, 'ability');
        const nearby = this.enemies
          .filter((e) => e.hp > 0 && (e.x - t.x) ** 2 + (e.y - t.y) ** 2 <= rSq)
          .slice(0, 3);

        const thermalShockActive = this.hasActiveSynergy('thermal-shock');
        for (const enemy of nearby) {
          const inCryoSpike =
            thermalShockActive && this.isPointInStormSpike(enemy.x, enemy.y, enemy.radius);
          const zapDmg = inCryoSpike ? this.stats.totemDamage * 1.35 : this.stats.totemDamage;
          this.bolts.push({
            points: this.buildLightningPath(t.x, t.y - 8, enemy.x, enemy.y, 4, 16),
            life: 0.2,
            maxLife: 0.2,
            color: inCryoSpike ? '#38bdf8' : '#22d3ee',
            coreColor: inCryoSpike ? '#e0f2fe' : '#dcfce7',
            width: inCryoSpike ? 2.7 : 2.2,
          });
          if (inCryoSpike) {
            this.spawnBurst(enemy.x, enemy.y, '#7dd3fc', 4, 110);
            sound.playSynergyProc('thermal-shock');
          }
          this.damageEnemy(enemy, zapDmg, inCryoSpike, true, false, false, false, 'totem');
        }

        // Totem also zaps the boss if in range
        if (this.boss && this.boss.hp > 0) {
          const bossReach = this.stats.totemRadius + this.boss.radius;
          const bx = this.boss.x;
          const by = this.boss.y;
          const br = this.boss.radius;
          if ((bx - t.x) ** 2 + (by - t.y) ** 2 <= bossReach * bossReach) {
            const bossInCryoSpike =
              thermalShockActive && this.isPointInStormSpike(bx, by, br);
            const bossZapDmg = bossInCryoSpike
              ? this.stats.totemDamage * 1.35
              : this.stats.totemDamage;
            this.bolts.push({
              points: this.buildLightningPath(t.x, t.y - 8, bx, by, 5, 18),
              life: 0.22,
              maxLife: 0.22,
              color: bossInCryoSpike ? '#38bdf8' : '#22d3ee',
              coreColor: bossInCryoSpike ? '#e0f2fe' : '#dcfce7',
              width: bossInCryoSpike ? 3.0 : 2.6,
            });
            if (bossInCryoSpike) {
              sound.playSynergyProc('thermal-shock');
            }
            this.damageBoss(bossZapDmg, bossInCryoSpike, true, false);
          }
        }
      }

      // Heal player when near sanctuary tether (periodic pulses decay with remaining totem life and never stack across overlapping totems)
      t.healTimer -= dt;
      if (t.healTimer <= 0) {
        t.healTimer = TOTEM_HEAL_TUNING.tickInterval;
        if (
          this.totemPeriodicHealCd <= 0 &&
          distToPlayer <= this.stats.totemRadius * 1.18
        ) {
          if (this.isTotemHealSuppressed()) {
            if (this.player.hp < this.stats.maxHp && import.meta.env.DEV) {
              this.devTotemHealLog.suppressedTicks += 1;
            }
            this.totemPeriodicHealCd = TOTEM_HEAL_TUNING.tickInterval;
          } else if (this.player.hp < this.stats.maxHp) {
            const effStat = getEffectiveTotemHealStat(this.stats.totemHeal);
            let bestHeal = Math.max(
              1,
              Math.round(effStat * Math.max(0.2, lifeRatio) * TOTEM_HEAL_TUNING.tickMult)
            );
            let bestDecayMult = Math.max(0.2, lifeRatio);
            for (const other of this.totems) {
              const otherDist = Math.hypot(this.player.x - other.x, this.player.y - other.y);
              if (otherDist <= this.stats.totemRadius * 1.18) {
                const otherDecay = Math.max(0.2, Math.max(0, other.life / Math.max(0.01, other.maxLife)));
                const otherHeal = Math.max(
                  1,
                  Math.round(effStat * otherDecay * TOTEM_HEAL_TUNING.tickMult)
                );
                if (otherHeal > bestHeal) {
                  bestHeal = otherHeal;
                  bestDecayMult = otherDecay;
                }
              }
            }
            const tickGained = this.healPlayer(bestHeal, 'totem', 'tick');
            if (tickGained > 0) {
              sound.playTotemHeal();
              this.spawnBurst(this.player.x, this.player.y, '#fde68a', Math.max(3, Math.round(6 * bestDecayMult)), 80);
            }
            this.totemPeriodicHealCd = TOTEM_HEAL_TUNING.tickInterval;
          }
        }
      }
    }

    this.updateSeekingArcBolts(dt);
    this.updateStormSpikePatches(dt);
  }

  private updateSeekingArcBolts(dt: number): void {
    for (let i = this.seekingArcBolts.length - 1; i >= 0; i--) {
      const bolt = this.seekingArcBolts[i];
      bolt.elapsed += dt;
      const t = Math.min(1, bolt.elapsed / Math.max(0.01, bolt.duration));

      if (t >= 1) {
        // Strike impact: frosty blue electric flash + Storm Spike field spawn
        this.bolts.push({
          points: this.buildLightningPath(
            bolt.startX,
            bolt.startY,
            bolt.targetX,
            bolt.targetY,
            6,
            18
          ),
          life: 0.24,
          maxLife: 0.24,
          color: '#38bdf8',
          coreColor: '#bae6fd',
          width: 2.8,
          pixel: true,
        });
        this.shockwaves.push({
          x: bolt.targetX,
          y: bolt.targetY,
          radius: 8,
          maxRadius: bolt.spikeRadius,
          life: 0.34,
          maxLife: 0.34,
          color: '#7dd3fc',
          lineWidth: 2.4,
          pixel: true,
        });
        this.spawnBurst(bolt.targetX, bolt.targetY, '#38bdf8', 12, 175);
        this.spawnBurst(bolt.targetX, bolt.targetY, '#bae6fd', 8, 140);
        this.notifyBreakablesHit(bolt.targetX, bolt.targetY, bolt.spikeRadius, 'ability');
        sound.playHit(false);
        this.spawnStormSpikePatch(
          bolt.targetX,
          bolt.targetY,
          bolt.spikeRadius,
          bolt.spikeDuration,
          bolt.spikeSlow,
          bolt.spikeDamageMult
        );
        this.seekingArcBolts.splice(i, 1);
      }
    }
  }

  private spawnStormSpikePatch(
    x: number,
    y: number,
    radius: number,
    duration: number,
    slowFactor: number,
    damageMult: number
  ): void {
    while (this.stormSpikePatches.length >= 3) {
      this.stormSpikePatches.shift();
    }
    const tickDamage = Math.max(4, this.stats.totemDamage * damageMult);
    this.stormSpikePatches.push({
      x,
      y,
      radius,
      life: duration,
      maxLife: duration,
      damage: tickDamage,
      slowFactor,
      tickTimer: 0.05,
    });
  }

  private isPointInStormSpike(x: number, y: number, entityRadius = 0): boolean {
    for (const sp of this.stormSpikePatches) {
      if (sp.life <= 0) continue;
      if (Math.hypot(x - sp.x, y - sp.y) <= sp.radius + entityRadius * 0.55) {
        return true;
      }
    }
    return false;
  }

  private getStormSpikeSlowMult(x: number, y: number, entityRadius = 0): number {
    let strongestSlow = 0;
    for (const sp of this.stormSpikePatches) {
      if (sp.life <= 0) continue;
      if (Math.hypot(x - sp.x, y - sp.y) <= sp.radius + entityRadius * 0.55) {
        if (sp.slowFactor > strongestSlow) strongestSlow = sp.slowFactor;
      }
    }
    return Math.max(0.35, 1 - strongestSlow);
  }

  private updateStormSpikePatches(dt: number): void {
    for (let i = this.stormSpikePatches.length - 1; i >= 0; i--) {
      const sp = this.stormSpikePatches[i];
      sp.life -= dt;
      if (sp.life <= 0) {
        this.spawnBurst(sp.x, sp.y, '#7dd3fc', 8, 95);
        this.stormSpikePatches.splice(i, 1);
        continue;
      }

      sp.tickTimer -= dt;
      if (sp.tickTimer <= 0) {
        sp.tickTimer += 0.5;
        let arcsShown = 0;
        for (const e of this.enemies) {
          if (e.hp <= 0 || (e.spawnDelay ?? 0) > 0) continue;
          if (Math.hypot(e.x - sp.x, e.y - sp.y) <= sp.radius + e.radius * 0.65) {
            this.damageEnemy(e, sp.damage, false, true, false, false, false, undefined, 'statusOrHazard');
            if (arcsShown < 4) {
              arcsShown += 1;
              this.bolts.push({
                points: this.buildLightningPath(sp.x, sp.y, e.x, e.y, 3, 10),
                life: 0.14,
                maxLife: 0.14,
                color: arcsShown % 2 === 0 ? '#7dd3fc' : '#38bdf8',
                coreColor: '#bae6fd',
                width: 1.8,
              });
            }
          }
        }
        if (this.boss && this.boss.hp > 0) {
          const bossReach = sp.radius + this.boss.radius * 0.65;
          const bx = this.boss.x;
          const by = this.boss.y;
          if (Math.hypot(bx - sp.x, by - sp.y) <= bossReach) {
            this.bolts.push({
              points: this.buildLightningPath(sp.x, sp.y, bx, by, 4, 12),
              life: 0.16,
              maxLife: 0.16,
              color: '#38bdf8',
              coreColor: '#e0f2fe',
              width: 2.2,
            });
            this.damageBoss(sp.damage, false, true, false, false, 'statusOrHazard');
          }
        }
      }
    }
  }

  private updateEnemies(dt: number): void {
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (e.hp <= 0) {
        this.enemies.splice(i, 1);
        continue;
      }

      if ((e.spawnDelay ?? 0) > 0) {
        e.spawnDelay = Math.max(0, (e.spawnDelay ?? 0) - dt);
        continue;
      }

      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt * 7);
      if (e.corruptHitFlashTimer && e.corruptHitFlashTimer > 0) {
        e.corruptHitFlashTimer = Math.max(0, e.corruptHitFlashTimer - dt);
      }
      if (e.fracturedTimer && e.fracturedTimer > 0) {
        e.fracturedTimer = Math.max(0, e.fracturedTimer - dt);
      }
      if (e.fireAnimTimer && e.fireAnimTimer > 0) {
        e.fireAnimTimer = Math.max(0, e.fireAnimTimer - dt);
      }
      if (e.slowFxTimer && e.slowFxTimer > 0) {
        e.slowFxTimer = Math.max(0, e.slowFxTimer - dt);
      }
      if (e.bleedFxTimer && e.bleedFxTimer > 0) {
        e.bleedFxTimer = Math.max(0, e.bleedFxTimer - dt);
        e.bleedTickAccum = (e.bleedTickAccum ?? 0) + dt;
        if (e.bleedTickAccum >= 0.5) {
          e.bleedTickAccum -= 0.5;
          const bleedDmg = Math.max(4, this.stats.damage * 0.35);
          this.damageEnemy(e, bleedDmg, false, true, false, false, false, undefined, 'statusOrHazard');
          if (e.hp <= 0) {
            this.enemies.splice(i, 1);
            continue;
          }
        }
      } else {
        e.bleedTickAccum = 0;
      }
      if (e.burnFxTimer && e.burnFxTimer > 0) {
        e.burnFxTimer = Math.max(0, e.burnFxTimer - dt);
        e.burnTickAccum = (e.burnTickAccum ?? 0) + dt;
        if (e.burnTickAccum >= 0.5) {
          e.burnTickAccum -= 0.5;
          const burnDmg = Math.max(5, this.stats.damage * 0.35);
          this.spawnBurst(e.x, e.y, '#fbbf24', 3, 95);
          this.damageEnemy(
            e,
            burnDmg,
            false,
            true,
            false,
            false,
            false,
            this.classId === 'firewall' ? 'cleanup' : undefined,
            'statusOrHazard'
          );
          if (e.hp <= 0) {
            this.enemies.splice(i, 1);
            continue;
          }
        }
      } else {
        e.burnTickAccum = 0;
      }
      if (e.chilledTimer && e.chilledTimer > 0) {
        e.chilledTimer = Math.max(0, e.chilledTimer - dt);
      }
      if (e.hiveShatterCd && e.hiveShatterCd > 0) {
        e.hiveShatterCd = Math.max(0, e.hiveShatterCd - dt);
      }
      if (e.crashFxTimer && e.crashFxTimer > 0) {
        e.crashFxTimer = Math.max(0, e.crashFxTimer - dt);
      }
      if (e.phaseStunImmuneTimer && e.phaseStunImmuneTimer > 0) {
        e.phaseStunImmuneTimer = Math.max(0, e.phaseStunImmuneTimer - dt);
      }
      const stasisLeft = this.stasisEnemyFreezeTimers.get(e.id) ?? 0;
      if (stasisLeft > 0) {
        const nextStasis = stasisLeft - dt;
        if (nextStasis <= 0) {
          this.stasisEnemyFreezeTimers.delete(e.id);
          this.stasisEnemyFlashTimers.set(e.id, 0.14);
        } else {
          this.stasisEnemyFreezeTimers.set(e.id, nextStasis);
        }
        e.vx = 0;
        e.vy = 0;
        continue;
      }

      e.angle += dt * (e.kind === 'mite' ? 2.4 : e.kind === 'wisp' ? -1.4 : 0.7);

      if (e.stunTimer > 0) {
        e.stunTimer -= dt;
        e.vx *= 0.88;
        e.vy *= 0.88;
        continue;
      }

      const aggro = this.getAggroTarget(e.x, e.y);
      let targetX = aggro.x;
      let targetY = aggro.y;
      const distToPlayer = Math.hypot(this.player.x - e.x, this.player.y - e.y);
      if (aggro.isPlayer && this.classId === 'glitch' && this.glitchDecoyMines.length > 0) {
        let bestMineDist = distToPlayer * 1.25;
        for (const m of this.glitchDecoyMines) {
          const md = Math.hypot(m.x - e.x, m.y - e.y);
          if (md < 175 && md < bestMineDist) {
            bestMineDist = md;
            targetX = m.x;
            targetY = m.y;
          }
        }
      }

      if (this.anomalyIntroHoldTimer > 0) {
        continue;
      }

      const dx = targetX - e.x;
      const dy = targetY - e.y;
      const dist = Math.hypot(dx, dy) || 1;
      const nx = dx / dist;
      const ny = dy / dist;
      const coolantSlow = this.getCoolantSlowMultiplier(e.x, e.y);
      const spikeSlowMult = this.getStormSpikeSlowMult(e.x, e.y, e.radius);
      const purgeSpeed = this.activeAnomaly === 'purge_protocol' ? 1.3 : 1.0;
      const purgeEscalationSpeed =
        this.sectorMap?.purgeActive && !this.boss && !this.bossPromptActive
          ? this.getPurgeEscalationParams(this.sectorMap.purgeElapsedSec ?? 0).moveSpeedMult
          : 1.0;
      const slowMult =
        Math.min((e.slowFxTimer ?? 0) > 0 ? 0.62 : 1.0, spikeSlowMult) *
        coolantSlow *
        purgeSpeed *
        purgeEscalationSpeed;

      // Soft separation between enemies so shapes stay readable
      let sepX = 0;
      let sepY = 0;
      for (let j = 0; j < this.enemies.length; j++) {
        if (i === j) continue;
        const o = this.enemies[j];
        const sx = e.x - o.x;
        const sy = e.y - o.y;
        const sDist = Math.hypot(sx, sy);
        const minSep = e.radius + o.radius + 6;
        if (sDist > 0.01 && sDist < minSep) {
          const push = (minSep - sDist) / minSep;
          sepX += (sx / sDist) * push * 95;
          sepY += (sy / sDist) * push * 95;
        }
      }

      const canCastWisp = aggro.isPlayer || this.glitchDecoyMines.length > 0;
      if (e.kind === 'wisp' && canCastWisp && dist < 210 && e.y > this.arena.y + 24) {
        // Gentle strafe/drift when in casting range
        e.vx = (-ny * e.speed * 0.75 * slowMult) + sepX * 0.4;
        e.vy = (nx * e.speed * 0.45 * slowMult) + sepY * 0.4;
        const purgeRate = this.activeAnomaly === 'purge_protocol' ? 1.25 : 1.0;
        e.shootTimer -= dt * purgeRate;
        if (e.shootTimer < 0.65) {
          e.telegraph = 1 - Math.max(0, e.shootTimer) / 0.65;
        } else {
          e.telegraph = 0;
        }
        if (e.shootTimer <= 0) {
          const actNum = getActForRoom(this.room);
          e.shootTimer = this.isBonusRoom
            ? Math.max(1.1, 1.9 - (this.bonusDepth - 1) * 0.2) + this.rng.next() * 0.6
            : Math.max(1.7, 2.7 - (actNum - 1) * 0.35) + this.rng.next() * 0.9;
          e.telegraph = 0;
          e.fireAnimTimer = 0.16;
          const orbSpeed =
            195 +
            (this.room - 1) * 10 +
            (actNum - 1) * 10 +
            (this.isBonusRoom ? 28 + (this.bonusDepth - 1) * 24 : 0);
          const pnx = (targetX - e.x) / dist;
          const pny = (targetY - e.y) / dist;
          this.projectiles.push({
            x: e.x,
            y: e.y,
            vx: pnx * orbSpeed,
            vy: pny * orbSpeed,
            radius: 6.5,
            damage: e.damage,
            isEnemy: true,
            isCrit: false,
            pierceLeft: 0,
            chainCount: 0,
            hitIds: new Set(),
            life: 4,
            color: this.isBonusRoom ? '#ff2e93' : '#ff3b5c',
          });
        }
      } else {
        e.telegraph = 0;
        e.vx = nx * e.speed * slowMult + sepX * 0.55;
        e.vy = ny * e.speed * slowMult + sepY * 0.55;
      }

      const prevX = e.x;
      const prevY = e.y;
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      e.walkDist = (e.walkDist ?? 0) + Math.hypot(e.x - prevX, e.y - prevY);

      // Soft horizontal containment once inside arena
      if (e.y > this.arena.y + 20) {
        e.x = Math.max(
          this.arena.x + e.radius,
          Math.min(this.arena.x + this.arena.w - e.radius, e.x)
        );
      }

      // Push enemy out of room cover obstacles
      if (this.sectorMap) {
        const room = this.sectorMap.rooms[this.sectorMap.currentRoomId];
        if (room.obstacles.length > 0) {
          const res = this.resolveEntityObstacles(e.x, e.y, e.radius, room.obstacles);
          e.x = res.x;
          e.y = res.y;
        }
      }

      // Collision with player (always measured against player position, never decoy mine)
      if (distToPlayer < e.radius + this.player.radius - 3) {
        this.damagePlayer(e.damage);
        // Push enemy back slightly for clear separation (stronger bounce while Firewall is Braced)
        const pSafeDist = distToPlayer || 1;
        const pushBack =
          (this.classId === 'firewall' && this.firewallBraceTimer > 0 ? 38 : 24) *
          this.getKnockbackScale();
        const prevEx = e.x;
        const prevEy = e.y;
        e.x -= ((this.player.x - e.x) / pSafeDist) * pushBack;
        e.y -= ((this.player.y - e.y) / pSafeDist) * pushBack;
        this.observeLowGravEnemyKnockback(e.id, prevEx, prevEy, e.x, e.y);
      }
    }
  }

  private tryRicochetOnHit(p: Projectile, originX: number, originY: number): void {
    const MAX_RICOCHET_RANGE = 240;
    const isInsideArena = (x: number, y: number): boolean =>
      x >= this.arena.x &&
      x <= this.arena.x + this.arena.w &&
      y >= this.arena.y &&
      y <= this.arena.y + this.arena.h;

    let bestTarget: { x: number; y: number; dist: number } | null = null;
    const boss = this.boss;
    if (boss && boss.hp > 0 && !p.hitIds.has(boss.id) && isInsideArena(boss.x, boss.y)) {
      const d = Math.hypot(boss.x - originX, boss.y - originY);
      if (d <= MAX_RICOCHET_RANGE) {
        bestTarget = { x: boss.x, y: boss.y, dist: d };
      }
    }

    for (const e of this.enemies) {
      if (e.hp <= 0 || p.hitIds.has(e.id)) continue;
      if (!isInsideArena(e.x, e.y)) continue;
      const d = Math.hypot(e.x - originX, e.y - originY);
      if (d <= MAX_RICOCHET_RANGE && (!bestTarget || d < bestTarget.dist)) {
        bestTarget = { x: e.x, y: e.y, dist: d };
      }
    }

    // No valid target in range: keep flying on current path so a wall bounce can trigger later.
    if (!bestTarget) return;

    const speed = Math.hypot(p.vx, p.vy);
    const angle =
      bestTarget.dist > 0.001
        ? Math.atan2(bestTarget.y - originY, bestTarget.x - originX)
        : Math.atan2(p.vy, p.vx);

    const prevBounceCount = p.bounceCount ?? 0;
    p.bounceCount = prevBounceCount + 1;
    p.bouncesLeft = (p.bouncesLeft ?? 1) - 1;
    if (p.weaponId === 'ricochet' && p.mutatorExotic) {
      p.damage *= 1.25;
      this.spawnBurst(originX, originY, '#fb923c', 4, 110);
    } else {
      p.damage *= 0.75;
    }
    p.vx = Math.cos(angle) * speed;
    p.vy = Math.sin(angle) * speed;

    if (
      p.weaponId === 'ricochet' &&
      p.mutatorPurple &&
      prevBounceCount === 0 &&
      !p.isMiniSplit &&
      this.rng.next() < 0.65
    ) {
      this.spawnRicochetKineticSplit(p, originX, originY, angle);
    }

    this.spawnBurst(originX, originY, '#38bdf8', 4, 95);
    this.weaponFxEffects.push({
      kind: 'bounce_flash',
      x: originX,
      y: originY,
      angle,
      life: 0.2,
      maxLife: 0.2,
      power: 1,
    });
    if (bestTarget.dist >= 1) {
      this.weaponFxEffects.push({
        kind: 'ricochet_trail',
        x: originX,
        y: originY,
        angle,
        life: 0.18,
        maxLife: 0.18,
        power: bestTarget.dist,
      });
    }
  }

  private updateProjectiles(dt: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      if (!p) continue;

      const stepX = p.vx * dt;
      const stepY = p.vy * dt;
      p.x += stepX;
      p.y += stepY;
      if (!p.isEnemy) {
        p.distTraveled = (p.distTraveled ?? 0) + Math.hypot(stepX, stepY);
        if ((p.isMolten || p.isSlagRound) && Math.random() < dt * 28) {
          this.particles.push({
            x: p.x + (Math.random() - 0.5) * 4,
            y: p.y + (Math.random() - 0.5) * 4,
            vx: -p.vx * 0.12 + (Math.random() - 0.5) * 28,
            vy: -p.vy * 0.12 + (Math.random() - 0.5) * 28,
            life: 0.16,
            maxLife: 0.16,
            size: 2,
            color: Math.random() < 0.45 ? '#FFE3A0' : '#F59E0B',
            glow: false,
          });
        }
        // Gravity Well Launcher Purple ("Tether Pull"): in-flight orb gently pulls nearby enemies & applies Corrupted
        if (p.isGravity && p.mutatorPurple) {
          const pullR = 115;
          for (const e of this.enemies) {
            if (e.hp <= 0 || (e.spawnDelay ?? 0) > 0) continue;
            const dx = p.x - e.x;
            const dy = p.y - e.y;
            const dist = Math.hypot(dx, dy);
            if (dist > 10 && dist < pullR) {
              const pull =
                125 *
                this.getKnockbackScale() *
                (0.45 + 0.55 * (1 - dist / pullR)) *
                dt;
              const prevEx = e.x;
              const prevEy = e.y;
              e.x = Math.max(
                this.arena.x + e.radius,
                Math.min(this.arena.x + this.arena.w - e.radius, e.x + (dx / dist) * pull)
              );
              e.y = Math.max(
                this.arena.y + e.radius,
                Math.min(this.arena.y + this.arena.h - e.radius, e.y + (dy / dist) * pull)
              );
              this.observeLowGravEnemyKnockback(e.id, prevEx, prevEy, e.x, e.y);
              if (dist < 95) {
                e.crashFxTimer = Math.max(e.crashFxTimer ?? 0, 2.0);
              }
            }
          }
        }
      }
      p.life -= dt;

      // Wall ricochet for Ricochet Cannon & Stillpoint Exotic projectiles
      if (!p.isEnemy && (p.bouncesLeft ?? 0) > 0) {
        let bounced = false;
        const minX = this.arena.x + p.radius;
        const maxX = this.arena.x + this.arena.w - p.radius;
        const minY = this.arena.y + p.radius;
        const maxY = this.arena.y + this.arena.h - p.radius;
        if (p.x < minX) {
          p.x = minX;
          p.vx = Math.abs(p.vx);
          bounced = true;
        } else if (p.x > maxX) {
          p.x = maxX;
          p.vx = -Math.abs(p.vx);
          bounced = true;
        }
        if (p.y < minY) {
          p.y = minY;
          p.vy = Math.abs(p.vy);
          bounced = true;
        } else if (p.y > maxY) {
          p.y = maxY;
          p.vy = -Math.abs(p.vy);
          bounced = true;
        }
        if (bounced) {
          const prevBounceCount = p.bounceCount ?? 0;
          p.bounceCount = prevBounceCount + 1;
          p.bouncesLeft = (p.bouncesLeft ?? 1) - 1;
          p.hitIds.clear();
          if (p.weaponId === 'ricochet' && p.mutatorExotic) {
            p.damage *= 1.25;
            this.spawnBurst(p.x, p.y, '#fb923c', 4, 110);
          }
          // Give wall-bounced bolts a fresh mid-range leg without letting them go infinite
          if (p.maxRange !== undefined) {
            p.distTraveled = Math.min(p.distTraveled ?? 0, p.maxRange * 0.35);
          }
          const bounceAngle = Math.atan2(p.vy, p.vx);
          if (
            p.weaponId === 'ricochet' &&
            p.mutatorPurple &&
            prevBounceCount === 0 &&
            !p.isMiniSplit &&
            this.rng.next() < 0.65
          ) {
            this.spawnRicochetKineticSplit(p, p.x, p.y, bounceAngle);
          }
          this.spawnBurst(p.x, p.y, '#38bdf8', 4, 90);
          this.weaponFxEffects.push({
            kind: 'bounce_flash',
            x: p.x,
            y: p.y,
            angle: bounceAngle,
            life: 0.2,
            maxLife: 0.2,
            power: 1,
          });
        }
      }

      // Splitting Cryo Shards shatter on arena walls or expiry inside arena
      if (p.isEnemy && p.isCryoShard && p.splitOnHit) {
        const hitWall =
          p.x <= this.arena.x + p.radius ||
          p.x >= this.arena.x + this.arena.w - p.radius ||
          p.y >= this.arena.y + this.arena.h - p.radius;
        if (hitWall || p.life <= 0) {
          p.x = Math.max(this.arena.x + 12, Math.min(this.arena.x + this.arena.w - 12, p.x));
          p.y = Math.max(this.arena.y + 12, Math.min(this.arena.y + this.arena.h - 12, p.y));
          this.spawnCryoShardSplits(p);
          this.projectiles.splice(i, 1);
          continue;
        }
      }

      const outOfBounds =
        p.x < this.arena.x - 40 ||
        p.x > this.arena.x + this.arena.w + 40 ||
        p.y < this.arena.y - 50 ||
        p.y > this.arena.y + this.arena.h + 40;

      const exceededRange =
        !p.isEnemy && p.maxRange !== undefined && (p.distTraveled ?? 0) >= p.maxRange;

      if (p.life <= 0 || outOfBounds || exceededRange) {
        if (!p.isEnemy && !outOfBounds) {
          if (p.isGravity) {
            this.spawnGravityWell(p.x, p.y, p.mutatorPurple);
            if (p.mutatorExotic) {
              this.triggerGravityCollapseDetonation(p.x, p.y, p.damage);
            }
          } else if (exceededRange) {
            // Subtle fade spark so the weapon maxRange cutoff looks intentional
            this.spawnBurst(p.x, p.y, p.color, 2, 55);
          }
          if (p.weaponId === 'wardens_carbine' && p.mutatorExotic) {
            this.spawnRailPartitionLine(p);
          }
        }
        this.projectiles.splice(i, 1);
        continue;
      }

      // Stop both player and enemy projectiles on room cover obstacles
      if (this.sectorMap) {
        const room = this.sectorMap.rooms[this.sectorMap.currentRoomId];
        if (
          room.obstacles.length > 0 &&
          this.pointHitsAnyObstacle(p.x, p.y, Math.max(2, p.radius * 0.75), room.obstacles)
        ) {
          if (!p.isEnemy) {
            if (p.isGravity) {
              this.spawnGravityWell(p.x, p.y, p.mutatorPurple);
              if (p.mutatorExotic) {
                this.triggerGravityCollapseDetonation(p.x, p.y, p.damage);
              }
            }
            if (p.weaponId === 'wardens_carbine' && p.mutatorExotic) {
              this.spawnRailPartitionLine(p);
            }
          }
          this.spawnBurst(p.x, p.y, p.isEnemy ? '#fb7185' : '#e2e8f0', 3, 75);
          this.projectiles.splice(i, 1);
          continue;
        }
      }

      if (p.isEnemy) {
        // Check Aegis Barricade directional interception first
        if (this.barricades.length > 0 && this.tryBlockProjectileWithBarricade(p)) {
          this.projectiles.splice(i, 1);
          continue;
        }
        const dist = Math.hypot(p.x - this.player.x, p.y - this.player.y);
        if (dist < p.radius + this.player.radius - 3) {
          if (p.isCryoShard && p.splitOnHit) {
            this.spawnCryoShardSplits(p);
          }
          this.damagePlayer(p.damage);
          this.spawnBurst(p.x, p.y, p.color, 8, 130);
          if (i < this.projectiles.length && this.projectiles[i] === p) {
            this.projectiles.splice(i, 1);
          }
        }
      } else {
        this.notifyBreakablesHit(p.x, p.y, p.radius + 4, 'bullet', p);
        // Amplified Aperture: friendly shots passing through an Aegis Barricade gain +15% speed & +10% dmg.
        // Firewall Baseline Loop (Kinetic Fuel): spend 1 Kinetic stack to upgrade into a heavier amber-gold Slag Round.
        if (!p.amplified && !p.isSpall && this.barricades.length > 0) {
          for (const b of this.barricades) {
            if (this.isPointOnBarricadeArc(p.x, p.y, b, 10)) {
              p.amplified = true;
              p.vx *= 1.15;
              p.vy *= 1.15;
              p.damage *= 1.1 + this.stats.apertureDamageBonus;
              if (this.classId === 'firewall' && this.kineticStacks > 0) {
                this.kineticStacks = Math.max(0, this.kineticStacks - 1);
                b.apertureFlash = 1.0;
                p.isSlagRound = true;
                p.pierceLeft += 1;
                p.isPiercingBolt = true;
                p.radius += 1.5;
                p.color = '#F59E0B';
                this.spawnBurst(p.x, p.y, '#FFE3A0', 3, 120);
                this.spawnBurst(p.x, p.y, '#F59E0B', 3, 95);
                this.shakeIntensity = Math.max(this.shakeIntensity, 2.5);
                sound.playFirewallApertureCharge();
                this.emitHud();
              } else {
                p.color = '#fde68a';
                this.spawnBurst(p.x, p.y, '#fde68a', 3, 75);
              }
              break;
            }
          }
        }
        let destroyed = false;
        let handledByRicochet = false;

        // Check Boss collision first
        const boss = this.boss;
        if (boss && boss.hp > 0 && !p.hitIds.has(boss.id)) {
          const bDist = Math.hypot(p.x - boss.x, p.y - boss.y);
          if (bDist < p.radius + boss.radius + 2) {
            const bossId = boss.id;
            const bossX = boss.x;
            const bossY = boss.y;
            p.hitIds.add(bossId);
            this.damageBoss(
              p.damage,
              p.isCrit,
              false,
              false,
              false,
              p.isSpall ? 'ability' : 'weapon'
            );

            // Boss defeat clears this.projectiles and nulls this.boss
            if (!this.boss || this.projectiles.length === 0) {
              return;
            }

            this.applyProjectileWeaponMutatorOnHit(p, null, bossX, bossY);
            if (!this.boss || this.projectiles.length === 0) {
              return;
            }

            if (p.isGravity) {
              this.spawnGravityWell(p.x, p.y, p.mutatorPurple);
            }

            if (p.isStormSurge) {
              this.spawnBurst(p.x, p.y, '#bae6fd', 7, 165);
              this.shockwaves.push({
                x: p.x,
                y: p.y,
                radius: 6,
                maxRadius: 46,
                life: 0.24,
                maxLife: 0.24,
                color: '#7dd3fc',
                lineWidth: 2.2,
              });
              if (p.mutatorExotic) {
                this.spawnStormStaticPulse(bossX, bossY, p.damage, undefined, true);
              }
            }

            if (p.isMolten || p.isSlagRound) {
              this.spawnBurst(p.x, p.y, '#F59E0B', 5, 155);
              this.spawnBurst(p.x, p.y, '#FFE3A0', 3, 125);
              this.spawnBurst(p.x, p.y, '#C9A24A', 3, 110);
              sound.playMoltenImpact();
            }
            if (p.isCryoRound || p.isCompilerBolt) {
              this.compilerFx.spawnSparkBurst(p.x, p.y, 4, true);
            }

            const hasStormfront = this.hasActiveSynergy('stormfront');
            if (p.chainCount > 0 && (!p.chainedOnce || p.isStormSurge || hasStormfront)) {
              p.chainedOnce = true;
              const stormfrontPiercing = hasStormfront && (p.pierceLeft > 0 || p.isPiercingBolt || p.hitIds.size > 1);
              if (hasStormfront) {
                sound.playSynergyProc('stormfront');
              }
              this.triggerChainLightning(
                { id: bossId, x: bossX, y: bossY },
                p.damage * (p.isStormSurge || stormfrontPiercing ? 0.72 : 0.6),
                p.chainCount + (stormfrontPiercing ? 1 : 0),
                p.isStormSurge || stormfrontPiercing ? 205 : 165
              );
              if (this.projectiles.length === 0) return;
            }

            if (p.pierceLeft > 0) {
              p.pierceLeft -= 1;
            } else if ((p.bouncesLeft ?? 0) > 0) {
              this.tryRicochetOnHit(p, p.x, p.y);
              handledByRicochet = true;
            } else {
              destroyed = true;
            }
          }
        }

        if (!destroyed && !handledByRicochet) {
          for (const e of this.enemies) {
            if (e.hp <= 0 || (e.spawnDelay ?? 0) > 0 || p.hitIds.has(e.id)) continue;
            const dist = Math.hypot(p.x - e.x, p.y - e.y);
            if (dist < p.radius + e.radius + 3) {
              p.hitIds.add(e.id);
              const firewallCleanupShot =
                this.classId === 'firewall' &&
                Boolean(p.isSpall || p.isSlagRound || p.isMolten);
              this.damageEnemy(
                e,
                p.damage,
                p.isCrit,
                false,
                false,
                Boolean(p.isMolten && !p.isSpall),
                false,
                firewallCleanupShot ? 'cleanup' : undefined,
                p.isSpall ? 'ability' : 'weapon'
              );

              this.applyProjectileWeaponMutatorOnHit(p, e, e.x, e.y);
              if (this.projectiles.length === 0) return;

              if (p.isSlagRound && e.hp > 0) {
                const spd = Math.hypot(p.vx, p.vy) || 1;
                const kb = (e.kind === 'brute' ? 12 : 24) * this.getKnockbackScale();
                const prevEx = e.x;
                const prevEy = e.y;
                e.x = Math.max(
                  this.arena.x + e.radius,
                  Math.min(this.arena.x + this.arena.w - e.radius, e.x + (p.vx / spd) * kb)
                );
                e.y = Math.max(
                  this.arena.y + e.radius,
                  Math.min(this.arena.y + this.arena.h - e.radius, e.y + (p.vy / spd) * kb)
                );
                this.observeLowGravEnemyKnockback(e.id, prevEx, prevEy, e.x, e.y);
                this.spawnBurst(e.x, e.y, '#F59E0B', 4, 120);
                this.spawnBurst(e.x, e.y, '#C9A24A', 3, 95);
                sound.playMoltenImpact();
              }

              if (p.isMolten) {
                e.burnFxTimer = Math.max(e.burnFxTimer ?? 0, 2.0);
                this.spawnBurst(e.x, e.y, '#F59E0B', 5, 145);
                this.spawnBurst(e.x, e.y, '#FFE3A0', 3, 115);
                this.spawnBurst(e.x, e.y, '#C9A24A', 2, 90);
                if (!p.isSlagRound) sound.playMoltenImpact();
              }
              if (p.isCryoRound || p.isCompilerBolt) {
                e.slowFxTimer = Math.max(e.slowFxTimer ?? 0, 1.4);
                e.chilledTimer = Math.max(e.chilledTimer ?? 0, 2.4);
                // Subtle gravitational ballast pin on impact
                e.vx *= 0.65;
                e.vy *= 0.65;
                this.compilerFx.spawnSparkBurst(e.x, e.y, 4, true);
              }

              if (p.isGravity) {
                this.spawnGravityWell(p.x, p.y, p.mutatorPurple);
              }

              if (p.isStormSurge) {
                this.spawnBurst(e.x, e.y, '#bae6fd', 7, 165);
                this.shockwaves.push({
                  x: e.x,
                  y: e.y,
                  radius: 6,
                  maxRadius: 46,
                  life: 0.24,
                  maxLife: 0.24,
                  color: '#7dd3fc',
                  lineWidth: 2.2,
                });
                if (p.mutatorExotic) {
                  this.spawnStormStaticPulse(e.x, e.y, p.damage, e.id, false);
                }
              }

              const hasStormfront = this.hasActiveSynergy('stormfront');
              if (p.chainCount > 0 && (!p.chainedOnce || p.isStormSurge || hasStormfront)) {
                p.chainedOnce = true;
                const stormfrontPiercing = hasStormfront && (p.pierceLeft > 0 || p.isPiercingBolt || p.hitIds.size > 1);
                if (hasStormfront) {
                  sound.playSynergyProc('stormfront');
                }
                this.triggerChainLightning(
                  e,
                  p.damage * (p.isStormSurge || stormfrontPiercing ? 0.72 : 0.6),
                  p.chainCount + (stormfrontPiercing ? 1 : 0),
                  p.isStormSurge || stormfrontPiercing ? 205 : 165
                );
                // Chain lightning could defeat the boss and clear arrays
                if (this.projectiles.length === 0) return;
              }

              if (p.pierceLeft > 0) {
                p.pierceLeft -= 1;
              } else if ((p.bouncesLeft ?? 0) > 0) {
                this.tryRicochetOnHit(p, p.x, p.y);
                break;
              } else {
                destroyed = true;
                break;
              }
            }
          }
        }
        if (destroyed && i < this.projectiles.length && this.projectiles[i] === p) {
          if (p.weaponId === 'wardens_carbine' && p.mutatorExotic) {
            this.spawnRailPartitionLine(p);
          }
          this.projectiles.splice(i, 1);
        }
      }
    }
  }

  private isPlayerOnIcePatch(): boolean {
    for (const ip of this.icePatches) {
      if (Math.hypot(this.player.x - ip.x, this.player.y - ip.y) <= ip.radius + this.player.radius * 0.45) {
        return true;
      }
    }
    if (this.sectorMap) {
      const room = this.sectorMap.rooms[this.sectorMap.currentRoomId];
      let ventIndex = 0;
      for (const prop of room.props) {
        if (prop.kind !== 'hazard_vent') continue;
        const idx = ventIndex++;
        const state = getThermalGrateState(this.worldTime, idx);
        if (state.phase !== 'burst') continue;
        const pos = getPropWorldPos(this.arena, prop);
        const cx = Math.round(pos.x / 2) * 2;
        const cy = Math.round(pos.y / 2) * 2;
        const half = Math.max(20, Math.round(prop.radius / 2) * 2);
        if (
          Math.abs(this.player.x - cx) <= half &&
          Math.abs(this.player.y - cy) <= half
        ) {
          return true;
        }
      }
    }
    return false;
  }

  private distPointToSegment(
    px: number,
    py: number,
    ax: number,
    ay: number,
    bx: number,
    by: number
  ): number {
    const dx = bx - ax;
    const dy = by - ay;
    const lenSq = dx * dx + dy * dy;
    if (lenSq <= 0.0001) return Math.hypot(px - ax, py - ay);
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
    return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
  }

  private updateHazards(dt: number): void {
    // 1. Frost Arbiter ice patches (duration decay)
    for (let i = this.icePatches.length - 1; i >= 0; i--) {
      const ip = this.icePatches[i];
      ip.life -= dt;
      if (ip.life <= 0) {
        this.icePatches.splice(i, 1);
      }
    }

    // 2. Tempest Conductor floor-marked lightning strikes
    for (let i = this.arcStrikes.length - 1; i >= 0; i--) {
      const st = this.arcStrikes[i];
      st.timer -= dt;
      if (st.timer <= 0) {
        this.bolts.push({
          points: this.buildLightningPath(st.x, this.arena.y - 12, st.x, st.y, 7, 26),
          life: 0.32,
          maxLife: 0.32,
          color: '#fbbf24',
          coreColor: '#ffffff',
          width: 3.4,
        });
        this.shockwaves.push({
          x: st.x,
          y: st.y,
          radius: 8,
          maxRadius: st.radius + 14,
          life: 0.32,
          maxLife: 0.32,
          color: '#fbbf24',
          lineWidth: 2.8,
        });
        this.spawnBurst(st.x, st.y, '#fef08a', 14, 190);
        this.shakeIntensity = Math.max(this.shakeIntensity, 5);
        sound.playBossDash();

        if (Math.hypot(this.player.x - st.x, this.player.y - st.y) <= st.radius + this.player.radius - 4) {
          this.damagePlayer(st.damage);
        }
        this.arcStrikes.splice(i, 1);
      }
    }

    // 3. Tempest Conductor electric charge trail nodes
    for (let i = this.electricTrails.length - 1; i >= 0; i--) {
      const tr = this.electricTrails[i];
      tr.life -= dt;
      if (tr.life <= 0) {
        this.electricTrails.splice(i, 1);
        continue;
      }
      if (
        tr.life < tr.maxLife - 0.14 &&
        Math.hypot(this.player.x - tr.x, this.player.y - tr.y) <= tr.radius + this.player.radius - 4
      ) {
        this.damagePlayer(tr.damage);
      }
    }

    // 4. Tempest Conductor orbiting arc nodes joined by a damaging tether line
    const boss = this.boss;
    if (boss && boss.hp > 0 && boss.arcNodes) {
      const nodes = boss.arcNodes;
      let nodeSpeedMult = 1;
      if (nodes.slowTimer && nodes.slowTimer > 0) {
        nodes.slowTimer = Math.max(0, nodes.slowTimer - dt);
        nodeSpeedMult = 0.6;
      }
      nodes.angle += nodes.angVel * nodeSpeedMult * dt;
      if (nodes.warmup > 0) {
        nodes.warmup = Math.max(0, nodes.warmup - dt);
      } else {
        nodes.life -= dt;
      }

      const liveCenter = this.getArcNodesLiveCenter(nodes);
      const n1x = liveCenter.x + Math.cos(nodes.angle) * nodes.orbitR;
      const n1y = liveCenter.y + Math.sin(nodes.angle) * nodes.orbitR;
      const n2x = liveCenter.x - Math.cos(nodes.angle) * nodes.orbitR;
      const n2y = liveCenter.y - Math.sin(nodes.angle) * nodes.orbitR;

      if (nodes.life <= 0) {
        this.spawnBurst(n1x, n1y, '#22d3ee', 10, 140);
        this.spawnBurst(n2x, n2y, '#22d3ee', 10, 140);
        boss.arcNodes = null;
      } else if (nodes.warmup <= 0) {
        const lineDist = this.distPointToSegment(this.player.x, this.player.y, n1x, n1y, n2x, n2y);
        const nodeDist1 = Math.hypot(this.player.x - n1x, this.player.y - n1y);
        const nodeDist2 = Math.hypot(this.player.x - n2x, this.player.y - n2y);
        if (
          lineDist <= 9 + this.player.radius - 4 ||
          nodeDist1 <= 14 + this.player.radius - 4 ||
          nodeDist2 <= 14 + this.player.radius - 4
        ) {
          this.damagePlayer(nodes.damage);
        }
      }
    }
  }

  private spawnGravityWell(x: number, y: number, applyCorrupted = false): void {
    const cx = Math.max(this.arena.x + 24, Math.min(this.arena.x + this.arena.w - 24, x));
    const cy = Math.max(this.arena.y + 24, Math.min(this.arena.y + this.arena.h - 24, y));
    if (this.gravityWells.length >= 4) {
      this.gravityWells.shift();
    }
    const radius = 118;
    this.gravityWells.push({
      x: cx,
      y: cy,
      life: 1.5,
      maxLife: 1.5,
      radius,
      strength: 215,
      applyCorrupted,
    });
    if (applyCorrupted) {
      for (const e of this.enemies) {
        if (e.hp <= 0 || (e.spawnDelay ?? 0) > 0) continue;
        if (Math.hypot(e.x - cx, e.y - cy) <= radius + e.radius) {
          e.crashFxTimer = Math.max(e.crashFxTimer ?? 0, 2.0);
        }
      }
    }
    this.spawnBurst(cx, cy, '#38bdf8', 7, 90);
  }

  private updateGravityWells(dt: number): void {
    for (let i = this.gravityWells.length - 1; i >= 0; i--) {
      const w = this.gravityWells[i];
      w.life -= dt;
      if (w.life <= 0) {
        this.gravityWells.splice(i, 1);
        continue;
      }
      for (const e of this.enemies) {
        if (e.hp <= 0) continue;
        const dx = w.x - e.x;
        const dy = w.y - e.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 14 && dist < w.radius) {
          const pull =
            w.strength *
            this.getKnockbackScale() *
            (0.45 + 0.55 * (1 - dist / w.radius)) *
            dt;
          const prevEx = e.x;
          const prevEy = e.y;
          e.x += (dx / dist) * pull;
          e.y += (dy / dist) * pull;
          this.observeLowGravEnemyKnockback(e.id, prevEx, prevEy, e.x, e.y);
          if (w.applyCorrupted) {
            e.crashFxTimer = Math.max(e.crashFxTimer ?? 0, 2.0);
          }
        }
      }
      if (
        w.affectPlayer &&
        this.phase === 'playing' &&
        this.dashTimer <= 0 &&
        !this.isFirewallAnchorActive()
      ) {
        const pdx = w.x - this.player.x;
        const pdy = w.y - this.player.y;
        const pDist = Math.hypot(pdx, pdy);
        if (pDist > 18 && pDist < w.radius) {
          const pull = w.strength * 0.68 * (0.45 + 0.55 * (1 - pDist / w.radius)) * dt;
          const ux = pdx / pDist;
          const uy = pdy / pDist;
          this.player.x += ux * pull;
          this.player.y += uy * pull;
          this.lowGravDriftVx += ux * pull * 3.2;
          this.lowGravDriftVy += uy * pull * 3.2;
          this.clampPlayer();
        }
      }
    }
  }

  private triggerGravityCollapseDetonation(x: number, y: number, orbDamage: number): void {
    const cx = Math.max(this.arena.x + 16, Math.min(this.arena.x + this.arena.w - 16, x));
    const cy = Math.max(this.arena.y + 16, Math.min(this.arena.y + this.arena.h - 16, y));
    const collapseRadius = 148;
    const pulseDmg = Math.max(8, orbDamage * 0.45);
    this.shockwaves.push({
      x: cx,
      y: cy,
      radius: collapseRadius,
      maxRadius: collapseRadius,
      life: 0.26,
      maxLife: 0.26,
      color: '#fb923c',
      lineWidth: 2.4,
      implode: true,
    });
    this.spawnBurst(cx, cy, '#c084fc', 10, 150);
    this.spawnBurst(cx, cy, '#fb923c', 6, 120);

    for (const e of [...this.enemies]) {
      if (e.hp <= 0 || (e.spawnDelay ?? 0) > 0) continue;
      const dx = cx - e.x;
      const dy = cy - e.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= collapseRadius + e.radius) {
        if (dist > 10) {
          const pull = Math.min(dist - 8, 28 * this.getKnockbackScale());
          const prevEx = e.x;
          const prevEy = e.y;
          e.x += (dx / dist) * pull;
          e.y += (dy / dist) * pull;
          this.observeLowGravEnemyKnockback(e.id, prevEx, prevEy, e.x, e.y);
        }
        e.crashFxTimer = Math.max(e.crashFxTimer ?? 0, 3.0);
        e.slowFxTimer = Math.max(e.slowFxTimer ?? 0, 1.5);
        this.damageEnemy(e, pulseDmg, false, true, false);
      }
    }

    if (
      this.boss &&
      this.boss.hp > 0 &&
      Math.hypot(this.boss.x - cx, this.boss.y - cy) <= collapseRadius + this.boss.radius
    ) {
      this.damageBoss(pulseDmg, false, true, false);
    }
  }

  private spawnRailPartitionLine(p: Projectile): void {
    if (p.spawnOriginX === undefined || p.spawnOriginY === undefined) return;
    if (Math.hypot(p.x - p.spawnOriginX, p.y - p.spawnOriginY) < 18) return;
    if (this.railPartitionLines.length >= 6) {
      this.railPartitionLines.shift();
    }
    this.railPartitionLines.push({
      ax: p.spawnOriginX,
      ay: p.spawnOriginY,
      bx: p.x,
      by: p.y,
      life: 0.6,
      maxLife: 0.6,
      damage: Math.max(6, p.damage * 0.28),
      hitCooldowns: new Map(),
    });
  }

  private updateRailPartitionLines(dt: number): void {
    for (let i = this.railPartitionLines.length - 1; i >= 0; i--) {
      const line = this.railPartitionLines[i];
      line.life -= dt;
      if (line.life <= 0) {
        this.railPartitionLines.splice(i, 1);
        continue;
      }
      for (const [id, cd] of line.hitCooldowns.entries()) {
        if (cd - dt <= 0) {
          line.hitCooldowns.delete(id);
        } else {
          line.hitCooldowns.set(id, cd - dt);
        }
      }
      for (const e of [...this.enemies]) {
        if (e.hp <= 0 || (e.spawnDelay ?? 0) > 0) continue;
        if (line.hitCooldowns.has(e.id)) continue;
        const d = this.distPointToSegment(e.x, e.y, line.ax, line.ay, line.bx, line.by);
        if (d <= e.radius + 10) {
          line.hitCooldowns.set(e.id, 0.22);
          e.slowFxTimer = Math.max(e.slowFxTimer ?? 0, 1.5);
          this.damageEnemy(e, line.damage, false, true, false);
          this.spawnBurst(e.x, e.y, '#fb923c', 3, 80);
          if (this.railPartitionLines.length === 0) return;
        }
      }
      if (this.boss && this.boss.hp > 0 && !line.hitCooldowns.has(BOSS_ID)) {
        const bd = this.distPointToSegment(
          this.boss.x,
          this.boss.y,
          line.ax,
          line.ay,
          line.bx,
          line.by
        );
        if (bd <= this.boss.radius + 10) {
          line.hitCooldowns.set(BOSS_ID, 0.22);
          this.damageBoss(line.damage, false, true, false);
          if (this.railPartitionLines.length === 0) return;
        }
      }
    }
  }

  private spawnStormStaticPulse(
    x: number,
    y: number,
    baseDamage: number,
    targetEnemyId?: number,
    isBoss?: boolean
  ): void {
    if (this.stormStaticPulses.length >= 8) {
      this.stormStaticPulses.shift();
    }
    this.stormStaticPulses.push({
      x,
      y,
      radius: 54,
      damage: Math.max(5, baseDamage * 0.34),
      timer: 0.16,
      interval: 0.16,
      ticksLeft: 2,
      targetEnemyId,
      isBoss,
    });
  }

  private updateStormStaticPulses(dt: number): void {
    for (let i = this.stormStaticPulses.length - 1; i >= 0; i--) {
      const pulse = this.stormStaticPulses[i];
      if (pulse.isBoss && this.boss && this.boss.hp > 0) {
        pulse.x = this.boss.x;
        pulse.y = this.boss.y;
      } else if (pulse.targetEnemyId !== undefined) {
        const tracked = this.enemies.find((e) => e.id === pulse.targetEnemyId && e.hp > 0);
        if (tracked) {
          pulse.x = tracked.x;
          pulse.y = tracked.y;
        }
      }
      pulse.timer -= dt;
      if (pulse.timer > 0) continue;

      pulse.timer += pulse.interval;
      pulse.ticksLeft -= 1;

      this.shockwaves.push({
        x: pulse.x,
        y: pulse.y,
        radius: 6,
        maxRadius: pulse.radius,
        life: 0.18,
        maxLife: 0.18,
        color: '#bae6fd',
        lineWidth: 2,
      });
      this.spawnBurst(pulse.x, pulse.y, '#7dd3fc', 5, 110);

      for (const e of [...this.enemies]) {
        if (e.hp <= 0 || (e.spawnDelay ?? 0) > 0) continue;
        if (Math.hypot(e.x - pulse.x, e.y - pulse.y) <= pulse.radius + e.radius) {
          this.damageEnemy(e, pulse.damage, false, true, false);
          if (this.stormStaticPulses.length === 0) return;
        }
      }
      if (
        this.boss &&
        this.boss.hp > 0 &&
        Math.hypot(this.boss.x - pulse.x, this.boss.y - pulse.y) <=
          pulse.radius + this.boss.radius
      ) {
        this.damageBoss(pulse.damage, false, true, false);
        if (this.stormStaticPulses.length === 0) return;
      }

      if (pulse.ticksLeft <= 0) {
        this.stormStaticPulses.splice(i, 1);
      }
    }
  }

  private spawnRicochetKineticSplit(
    p: Projectile,
    originX: number,
    originY: number,
    baseAngle: number
  ): void {
    const speed = Math.hypot(p.vx, p.vy) || 320;
    for (const offset of [-0.24, 0.24]) {
      const ang = baseAngle + offset;
      this.projectiles.push({
        x: originX,
        y: originY,
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed,
        radius: Math.max(2.5, p.radius * 0.68),
        damage: p.damage * 0.55,
        isEnemy: false,
        isCrit: false,
        pierceLeft: 0,
        chainCount: 0,
        bouncesLeft: 0,
        isRicochet: false,
        isMiniSplit: true,
        weaponId: p.weaponId,
        hitIds: new Set(p.hitIds),
        life: 0.7,
        distTraveled: 0,
        maxRange: 220,
        color: '#c084fc',
      });
    }
  }

  private applyProjectileWeaponMutatorOnHit(
    p: Projectile,
    enemy: Enemy | null,
    hitX: number,
    hitY: number
  ): void {
    const targetId = enemy ? enemy.id : BOSS_ID;

    // 1. Breacher Shotgun Purple ("Tight Choke"): all 5 pellets from one burst hitting same target
    if (p.weaponId === 'vanguard_shotgun' && p.shotBurstId !== undefined) {
      let burstEntry = this.shotgunBurstHits.get(p.shotBurstId);
      if (!burstEntry) {
        if (this.shotgunBurstHits.size >= 32) {
          const oldest = this.shotgunBurstHits.keys().next().value;
          if (oldest !== undefined) this.shotgunBurstHits.delete(oldest);
        }
        burstEntry = { targetCounts: new Map(), triggered: false };
        this.shotgunBurstHits.set(p.shotBurstId, burstEntry);
      }
      if (!burstEntry.triggered) {
        const nextCount = (burstEntry.targetCounts.get(targetId) ?? 0) + 1;
        burstEntry.targetCounts.set(targetId, nextCount);
        if (nextCount >= 5) {
          burstEntry.triggered = true;
          const shockDmg = Math.max(6, p.damage * 0.85);
          this.shockwaves.push({
            x: hitX,
            y: hitY,
            radius: 6,
            maxRadius: 58,
            life: 0.22,
            maxLife: 0.22,
            color: '#c084fc',
            lineWidth: 2.2,
          });
          this.spawnBurst(hitX, hitY, '#c084fc', 8, 135);
          if (enemy && enemy.hp > 0) {
            enemy.fracturedTimer = Math.max(enemy.fracturedTimer ?? 0, 2.5);
            this.damageEnemy(enemy, shockDmg, false, true, false);
          } else if (!enemy && this.boss && this.boss.hp > 0) {
            this.boss.fracturedTimer = Math.max(this.boss.fracturedTimer ?? 0, 2.5);
            this.damageBoss(shockDmg, false, true, false);
          }
          if (this.projectiles.length === 0) return;
        }
      }
    }

    // 2. Breacher Shotgun Exotic ("Super-Slag Shells"): molten brass pellets apply Fractured (3.5s) + bonus Super
    if (p.weaponId === 'vanguard_shotgun' && p.isSuperSlag) {
      if (enemy && enemy.hp > 0) {
        enemy.fracturedTimer = Math.max(enemy.fracturedTimer ?? 0, 3.5);
      } else if (!enemy && this.boss && this.boss.hp > 0) {
        this.boss.fracturedTimer = Math.max(this.boss.fracturedTimer ?? 0, 3.5);
      }
      this.addSuperCharge(12 * this.stats.superChargeRate);
    }

    // 3. Aegis Carbine Purple ("Suppressing Round"): shots piercing 2+ foes apply Slow (1.5s) to every target struck
    if (p.weaponId === 'wardens_carbine' && p.mutatorPurple && p.struckEnemies) {
      if (enemy) {
        p.struckEnemies.push(enemy);
      }
      if (p.hitIds.size >= 2) {
        for (const se of p.struckEnemies) {
          if (se.hp > 0) {
            se.slowFxTimer = Math.max(se.slowFxTimer ?? 0, 1.5);
          }
        }
      }
    }

    // 4. Stillpoint SMG Purple ("Anchor Bolt"): light knockback on hit
    if (p.isAnchorBolt && enemy && enemy.hp > 0) {
      const spd = Math.hypot(p.vx, p.vy) || 1;
      const kb = (enemy.kind === 'brute' ? 10 : 20) * this.getKnockbackScale();
      const prevEx = enemy.x;
      const prevEy = enemy.y;
      enemy.x = Math.max(
        this.arena.x + enemy.radius,
        Math.min(this.arena.x + this.arena.w - enemy.radius, enemy.x + (p.vx / spd) * kb)
      );
      enemy.y = Math.max(
        this.arena.y + enemy.radius,
        Math.min(this.arena.y + this.arena.h - enemy.radius, enemy.y + (p.vy / spd) * kb)
      );
      this.observeLowGravEnemyKnockback(enemy.id, prevEx, prevEy, enemy.x, enemy.y);
      this.spawnBurst(enemy.x, enemy.y, '#c084fc', 3, 95);
    }

    // 5. Last Light Pistol Purple ("Adrenaline Surge"): below 50% HP, hits can spark +1 HP or -0.2s ability cooldown
    if (p.weaponId === 'lastlight' && p.mutatorPurple) {
      const hpRatio = this.player.hp / Math.max(1, this.stats.maxHp);
      if (hpRatio < 0.5 && this.rng.next() < 0.22) {
        const canHeal = this.player.hp < this.stats.maxHp;
        const canReduceCd = this.totemAvailableCharges < this.stats.totemCharges;
        if (canReduceCd && (!canHeal || this.rng.next() < 0.5)) {
          this.totemCooldownLeft = Math.max(0, this.totemCooldownLeft - 0.2);
          if (this.totemCooldownLeft <= 0) {
            this.totemAvailableCharges += 1;
            this.totemCooldownLeft =
              this.totemAvailableCharges < this.stats.totemCharges
                ? this.stats.totemCooldown
                : 0;
          }
          this.spawnBurst(this.player.x, this.player.y, '#38bdf8', 4, 85);
        } else if (canHeal) {
          this.healPlayer(1, 'other');
          this.spawnBurst(this.player.x, this.player.y, '#4ade80', 4, 85);
        }
      }
    }

    // 6. Wildcard Revolver Exotic ("Jackpot Cascade"): 2.0x+ rolls burst into Shard sparks & chain lightning x1
    if (p.isJackpot) {
      p.isJackpot = false;
      this.spawnBurst(hitX, hitY, '#fbbf24', 8, 165);
      this.spawnBurst(hitX, hitY, '#fb923c', 6, 130);
      for (let s = 0; s < 2; s++) {
        const ang = this.rng.next() * Math.PI * 2;
        this.shardDrops.push({
          x: hitX,
          y: hitY,
          vx: Math.cos(ang) * 95,
          vy: Math.sin(ang) * 95,
          value: 1,
          life: 10,
          bob: this.rng.next() * Math.PI * 2,
        });
      }
      this.triggerChainLightning(
        { id: targetId, x: hitX, y: hitY },
        Math.max(6, p.damage * 0.55),
        1,
        175
      );
    }
  }

  private triggerChainLightning(
    origin: { id: number; x: number; y: number },
    damage: number,
    jumps: number,
    range = 165
  ): void {
    const visited = new Set<number>([origin.id]);
    let current = origin;
    for (let j = 0; j < jumps; j++) {
      const next = this.findNearestTarget(current.x, current.y, visited, range);
      if (!next) break;
      visited.add(next.id);
      this.bolts.push({
        points: this.buildLightningPath(current.x, current.y, next.x, next.y, 4, 15),
        life: 0.18,
        maxLife: 0.18,
        color: '#38bdf8',
        coreColor: '#ffffff',
        width: 2.1,
      });
      if (next.isBoss) {
        this.damageBoss(damage, false, true, false);
      } else if (next.enemy) {
        this.damageEnemy(next.enemy, damage, false, true, false);
      }
      current = next;
    }
  }

  private damageEnemy(
    enemy: Enemy,
    amount: number,
    isCrit: boolean,
    fromEffect: boolean,
    fromSuper: boolean,
    fromMolten = false,
    skipDamageNumber = false,
    masterySource?: 'totem' | 'cleanup',
    telemetrySource?: TelemetryDamageSource
  ): void {
    if (enemy.hp <= 0 || (enemy.spawnDelay ?? 0) > 0) return;

    const firewallBruteMult = this.classId === 'firewall' && enemy.kind === 'brute' ? 1.35 : 1.0;
    const fracturedMult = enemy.fracturedTimer && enemy.fracturedTimer > 0 ? 1.2 : 1.0;
    const brittleMult = enemy.chilledTimer && enemy.chilledTimer > 0 ? 1.1 : 1.0;
    const finalAmount = amount * firewallBruteMult * fracturedMult * brittleMult;

    enemy.hp -= finalAmount;
    enemy.hitFlash = 1;
    this.recordTelemetryDamage(finalAmount, fromEffect, fromSuper, telemetrySource);

    // Charge Super bar on damage dealt (avoid infinite self-loop from Super itself)
    if (!fromSuper && this.superCharge < SUPER_CHARGE_NEEDED) {
      const chargeGain = amount * (fromEffect ? 0.5 : 1.0) * 0.92 * this.stats.superChargeRate;
      this.addSuperCharge(chargeGain);
    }

    if (!fromSuper) {
      sound.playHit(isCrit);
      const hitCp = getClassElementalPalette(this.classId);
      this.spawnBurst(enemy.x, enemy.y, isCrit ? hitCp.core : hitCp.primary, isCrit ? 5 : 3, 115);
      if (this.activeAnomaly === 'low_gravity' && !fromEffect && enemy.hp > 0) {
        const kdx = enemy.x - this.player.x;
        const kdy = enemy.y - this.player.y;
        const kd = Math.hypot(kdx, kdy) || 1;
        const prevEx = enemy.x;
        const prevEy = enemy.y;
        enemy.x = Math.max(
          this.arena.x + enemy.radius,
          Math.min(this.arena.x + this.arena.w - enemy.radius, enemy.x + (kdx / kd) * 26)
        );
        enemy.y = Math.max(
          this.arena.y + enemy.radius,
          Math.min(this.arena.y + this.arena.h - enemy.radius, enemy.y + (kdy / kd) * 26)
        );
        this.observeLowGravEnemyKnockback(enemy.id, prevEx, prevEy, enemy.x, enemy.y);
      }
    }

    if (!skipDamageNumber) {
      this.recordDamageNumber(
        enemy.id,
        finalAmount,
        enemy.x,
        enemy.y - enemy.radius - 4,
        isCrit,
        fromSuper,
        enemy.hp <= 0
      );
    }

    if (enemy.hp <= 0) {
      this.kills += 1;
      this.recordTelemetryKill();
      this.score += enemy.scoreValue;
      if (this.classId === 'conduit') {
        const inTotem =
          this.totems.length > 0 &&
          this.totems.some(
            (t) => Math.hypot(enemy.x - t.x, enemy.y - t.y) <= this.stats.totemRadius
          );
        if (inTotem || masterySource === 'totem') {
          this.incrementAchievement('conduit', 'conduit_aura_kills', 1);
        }
      }
      if (
        this.classId === 'firewall' &&
        ((enemy.fracturedTimer ?? 0) > 0 || masterySource === 'cleanup')
      ) {
        this.incrementAchievement('firewall', 'firewall_cleanup_kills', 1);
      }
      if (
        this.classId === 'glitch' &&
        ((enemy.crashFxTimer ?? 0) > 0 || (enemy.fracturedTimer ?? 0) > 0) &&
        (this.glitchStealthTimer > 0 ||
          this.glitchPostStealthWindowTimer > 0 ||
          this.glitchPostCrashWindowTimer > 0)
      ) {
        this.incrementAchievement('glitch', 'glitch_ambush_crits', this.getGlitchExecutionWeight());
      }
      this.awardPerkXp(PROGRESSION_XP_AWARDS.perKill);
      this.awardWeaponXp(PROGRESSION_XP_AWARDS.perKill);
      this.awardSeasonalCoreXp(PROGRESSION_XP_AWARDS.perKill);
      sound.playKill();
      if (this.stats.killSuperRefund > 0) {
        this.addSuperCharge(this.stats.killSuperRefund);
      }
      // Thermal Shock synergy: enemies killed inside a Cryo-Coolant Spike shatter in an arc burst
      if (
        this.thermalShockShatterDepth === 0 &&
        this.hasActiveSynergy('thermal-shock') &&
        this.isPointInStormSpike(enemy.x, enemy.y, enemy.radius)
      ) {
        this.thermalShockShatterDepth = 1;
        sound.playSynergyProc('thermal-shock');
        try {
          const shatterDmg = Math.max(14, this.stats.totemDamage * 0.75);
          const shatterR = 105;
          this.spawnBurst(enemy.x, enemy.y, '#7dd3fc', 12, 165);
          this.shockwaves.push({
            x: enemy.x,
            y: enemy.y,
            radius: 10,
            maxRadius: shatterR,
            life: 0.28,
            maxLife: 0.28,
            color: '#38bdf8',
            lineWidth: 2.2,
          });
          for (const other of [...this.enemies]) {
            if (other.hp <= 0 || other.id === enemy.id) continue;
            if (Math.hypot(other.x - enemy.x, other.y - enemy.y) <= shatterR + other.radius) {
              this.bolts.push({
                points: this.buildLightningPath(enemy.x, enemy.y, other.x, other.y, 4, 12),
                life: 0.16,
                maxLife: 0.16,
                color: '#38bdf8',
                coreColor: '#e0f2fe',
                width: 2.0,
              });
              this.damageEnemy(other, shatterDmg, false, true, false);
            }
          }
          if (
            this.boss &&
            this.boss.hp > 0 &&
            Math.hypot(this.boss.x - enemy.x, this.boss.y - enemy.y) <= shatterR + this.boss.radius
          ) {
            this.damageBoss(shatterDmg, false, true, false);
          }
        } finally {
          this.thermalShockShatterDepth = 0;
        }
      }
      // Hive Barrage synergy: chilled enemies killed collapse into jade gravity compression
      if (
        this.hiveShatterDepth === 0 &&
        (enemy.chilledTimer ?? 0) > 0 &&
        this.hasActiveSynergy('hive-barrage') &&
        (this.compilerSuperActive || this.compilerDroneOverclockTimer > 0)
      ) {
        this.hiveShatterDepth = 1;
        sound.playSynergyProc('hive-barrage');
        try {
          const frostDmg = Math.max(12, this.stats.superDamage * 0.26);
          const frostR = 92;
          this.compilerFx.spawnSparkBurst(enemy.x, enemy.y, 10, true);
          this.compilerFx.spawnCompressionRing(enemy.x, enemy.y, frostR, 8, 0.24, COMPILER_PALETTE.jadeCore);
          this.shockwaves.push({
            x: enemy.x,
            y: enemy.y,
            radius: frostR,
            maxRadius: frostR,
            life: 0.24,
            maxLife: 0.24,
            color: COMPILER_PALETTE.jadeCore,
            lineWidth: 2.0,
            implode: true,
          });
          for (const other of [...this.enemies]) {
            if (other.hp <= 0 || other.id === enemy.id) continue;
            if (Math.hypot(other.x - enemy.x, other.y - enemy.y) <= frostR + other.radius) {
              this.damageEnemy(other, frostDmg, false, true, true);
            }
          }
        } finally {
          this.hiveShatterDepth = 0;
        }
      }
      // Glitch Chain Leak: kills jump along 2px stair-stepped pixel lines to up to 2 nearby enemies
      if (this.classId === 'glitch' && this.glitchChainLeakDepth === 0) {
        this.triggerGlitchChainLeak(enemy.x, enemy.y, finalAmount, enemy.id);
      }
      // Overclock: Arc Bleed triggers a small chain-spark zap on enemy kills
      if (this.overclockBuff?.kind === 'arc_bleed' && !fromEffect) {
        this.triggerChainLightning(
          { id: enemy.id, x: enemy.x, y: enemy.y },
          Math.max(8, this.stats.damage * 0.7),
          1,
          185
        );
      }

      // Firewall Shatter Spall: kills spray 3 shrapnel shards in a 60° forward cone.
      // Slag & Shrapnel upgrade: killing a Fractured enemy with a molten round sprays molten amber shrapnel.
      if (this.classId === 'firewall' && !fromSuper) {
        const coneAng = Math.atan2(enemy.y - this.player.y, enemy.x - this.player.x);
        const isMoltenSpall = fromMolten && (enemy.fracturedTimer ?? 0) > 0;
        const spallDmg = Math.max(
          isMoltenSpall ? 7 : 4,
          this.stats.damage * (isMoltenSpall ? 0.85 : 0.55)
        );
        if (isMoltenSpall) {
          sound.playFirewallMoltenShrapnel();
          this.spawnBurst(enemy.x, enemy.y, '#F59E0B', 10, 185);
          this.spawnBurst(enemy.x, enemy.y, '#FFE3A0', 6, 145);
        }
        for (let s = -1; s <= 1; s++) {
          const sa = coneAng + s * 0.52;
          this.projectiles.push({
            x: enemy.x,
            y: enemy.y,
            vx: Math.cos(sa) * (isMoltenSpall ? 480 : 440),
            vy: Math.sin(sa) * (isMoltenSpall ? 480 : 440),
            radius: isMoltenSpall ? 4.5 : 3.5,
            damage: spallDmg,
            isEnemy: false,
            isCrit: isMoltenSpall,
            pierceLeft: 0,
            chainCount: 0,
            isSpall: true,
            isMolten: isMoltenSpall,
            hitIds: new Set([enemy.id]),
            life: isMoltenSpall ? 0.3 : 0.24,
            color: isMoltenSpall ? '#F59E0B' : '#FFE3A0',
          });
        }
      }

      const deathColor =
        enemy.kind === 'brute' ? '#f43f5e' : enemy.kind === 'wisp' ? '#fbbf24' : '#fb7185';
      this.spawnBurst(
        enemy.x,
        enemy.y,
        deathColor,
        enemy.kind === 'brute' ? 22 : 12,
        enemy.kind === 'brute' ? 230 : 165
      );
      this.shockwaves.push({
        x: enemy.x,
        y: enemy.y,
        radius: 6,
        maxRadius: enemy.kind === 'brute' ? 56 : 34,
        life: 0.28,
        maxLife: 0.28,
        color: deathColor,
        lineWidth: 2,
      });

      if (enemy.kind === 'mite' || enemy.kind === 'brute') {
        if (enemy.kind === 'brute') {
          this.trackContractProgress('defeat_brutes', 1);
        }
        this.dyingEnemyFx.push({
          kind: enemy.kind,
          x: enemy.x,
          y: enemy.y,
          elapsed: 0,
          duration: enemy.kind === 'brute' ? 0.48 : 0.27,
        });
      }

      this.shakeIntensity = Math.max(
        this.shakeIntensity,
        enemy.kind === 'brute' ? 7 : 2.8
      );

      // Spawn magnetized shard mote (seeded angle)
      const angle = this.rng.next() * Math.PI * 2;
      this.shardDrops.push({
        x: enemy.x,
        y: enemy.y,
        vx: Math.cos(angle) * 65,
        vy: Math.sin(angle) * 65,
        value: enemy.shardValue,
        life: 12,
        bob: this.rng.next() * Math.PI * 2,
      });
    }
  }

  private updateLightningShield(dt: number): void {
    if (this.stats.lightningOrbs <= 0) return;

    // Tick down per-enemy shock cooldowns
    for (const [id, cd] of this.lightningOrbCooldowns.entries()) {
      if (cd - dt <= 0) {
        this.lightningOrbCooldowns.delete(id);
      } else {
        this.lightningOrbCooldowns.set(id, cd - dt);
      }
    }

    const orbCount = this.stats.lightningOrbs;
    const orbitR = this.player.radius + 36;
    const orbRadius = 8;
    const spin = this.worldTime * 3.1;

    for (let i = 0; i < orbCount; i++) {
      const ang = spin + (i / orbCount) * Math.PI * 2;
      const ox = this.player.x + Math.cos(ang) * orbitR;
      const oy = this.player.y + Math.sin(ang) * orbitR;

      // Damage normal enemies touching the orb
      for (const e of this.enemies) {
        if (e.hp <= 0 || this.lightningOrbCooldowns.has(e.id)) continue;
        if (Math.hypot(e.x - ox, e.y - oy) <= e.radius + orbRadius + 4) {
          this.lightningOrbCooldowns.set(e.id, 0.36);
          this.bolts.push({
            points: this.buildLightningPath(ox, oy, e.x, e.y, 3, 10),
            life: 0.14,
            maxLife: 0.14,
            color: '#38bdf8',
            coreColor: '#ffffff',
            width: 2,
          });
          this.damageEnemy(e, this.stats.lightningOrbDamage, false, true, false);
        }
      }

      // Also shock the Boss if orb brushes against it
      if (this.boss && this.boss.hp > 0 && !this.lightningOrbCooldowns.has(this.boss.id)) {
        if (Math.hypot(this.boss.x - ox, this.boss.y - oy) <= this.boss.radius + orbRadius + 4) {
          this.lightningOrbCooldowns.set(this.boss.id, 0.36);
          this.bolts.push({
            points: this.buildLightningPath(ox, oy, this.boss.x, this.boss.y, 4, 12),
            life: 0.16,
            maxLife: 0.16,
            color: '#38bdf8',
            coreColor: '#ffffff',
            width: 2.2,
          });
          this.damageBoss(this.stats.lightningOrbDamage, false, true, false);
        }
      }
    }
  }

  private damagePlayer(amount: number): void {
    if (
      (import.meta.env.DEV && this.devGodMode) ||
      this.player.invulnTimer > 0 ||
      this.phase !== 'playing'
    ) {
      return;
    }

    // Earth Shield absorbs one full hit per charge
    if (this.earthShieldCharges > 0) {
      this.earthShieldCharges -= 1;
      if (import.meta.env.DEV && this.runTelemetry && amount > 0) {
        this.runTelemetry.shieldAbsorbedDamage += amount;
      }
      if (this.earthShieldRegenLeft <= 0) {
        this.earthShieldRegenLeft = this.stats.earthShieldRegen;
      }
      this.player.invulnTimer = 0.55;
      this.shakeIntensity = Math.max(this.shakeIntensity, 5);
      sound.playTotemDeploy();
      this.triggerGamepadVibrate(80, 0.35, 0.2);
      this.spawnBurst(this.player.x, this.player.y, '#38bdf8', 10, 150);
      this.shockwaves.push({
        x: this.player.x,
        y: this.player.y,
        radius: this.player.radius,
        maxRadius: this.player.radius + 32,
        life: 0.26,
        maxLife: 0.26,
        color: '#38bdf8',
        lineWidth: 2,
      });
      this.floatingTexts.push({
        x: this.player.x,
        y: this.player.y - 24,
        vy: -36,
        text: 'BLOCKED',
        life: 0.44,
        maxLife: 0.44,
        color: '#7dd3fc',
        scale: 0.85,
      });
      if (this.classId === 'firewall') {
        this.addKineticStack(1);
        this.addSuperCharge(24 * this.stats.superChargeRate);
        this.firewallShieldUpTimer = Math.max(this.firewallShieldUpTimer, 0.45);
      }
      this.emitHud();
      return;
    }

    // Wardens Rank 2 (Bulwark Stance) + Firewall Bulwark Anchor (15% DR when standing still >=0.6s) + Lockdown Dome (35% DR) + Breach Ram Brace (38% DR)
    let dr = 0;
    if (this.stats.stillDamageResist > 0 && this.idleTime >= 0.16) {
      dr += this.stats.stillDamageResist;
    }
    if (this.isFirewallAnchorActive()) {
      dr += 0.15;
    }
    const isFirewallBraceActive = this.classId === 'firewall' && this.firewallBraceTimer > 0;
    if (isFirewallBraceActive) {
      dr += 0.38;
    }
    if (
      this.classId === 'firewall' &&
      this.lockdownDome &&
      Math.hypot(this.player.x - this.lockdownDome.x, this.player.y - this.lockdownDome.y) <=
        this.lockdownDome.radius
    ) {
      dr += 0.35;
    }
    dr = Math.min(isFirewallBraceActive ? 0.72 : 0.65, dr);
    let dmgTaken = dr > 0 ? amount * (1 - dr) : amount;
    if (import.meta.env.DEV && this.runTelemetry && isFirewallBraceActive) {
      const mitigated = Math.max(0, amount - dmgTaken);
      if (mitigated > 0) {
        this.runTelemetry.braceMitigatedDamage += mitigated;
      }
    }
    if (this.overclockBuff?.kind === 'glass_override' || this.corruptedAnomaly?.id === 'glass-override') {
      dmgTaken *= 1.2;
    }

    if (this.stabilizerOvershield > 0) {
      const absorbed = Math.min(this.stabilizerOvershield, dmgTaken);
      if (import.meta.env.DEV && this.runTelemetry && absorbed > 0) {
        this.runTelemetry.shieldAbsorbedDamage += absorbed;
      }
      this.stabilizerOvershield = Math.max(0, this.stabilizerOvershield - absorbed);
      if (this.stabilizerOvershield <= 0) {
        this.stabilizerOvershieldTimer = 0;
      }
      dmgTaken -= absorbed;
      this.spawnBurst(this.player.x, this.player.y, '#3FE0E0', 6, 130);
      if (dmgTaken <= 0) {
        this.player.invulnTimer = 0.45;
        this.shakeIntensity = Math.max(this.shakeIntensity, 3);
        sound.playTotemDeploy();
        this.floatingTexts.push({
          x: this.player.x,
          y: this.player.y - 24,
          vy: -36,
          text: `ABSORBED (${Math.round(absorbed)})`,
          life: 0.45,
          maxLife: 0.45,
          color: '#3FE0E0',
          scale: 0.88,
        });
        this.emitHud();
        return;
      }
    }

    this.player.hp = Math.max(this.isTutorialRun ? 1 : 0, this.player.hp - dmgTaken);
    if (dmgTaken > 0) {
      this.tookDamageInCurrentRoom = true;
      this.timeSincePlayerDamage = 0;
      if (import.meta.env.DEV && this.runTelemetry) {
        this.runTelemetry.damageTaken += dmgTaken;
      }
    }
    this.player.invulnTimer = 0.72;
    this.player.flash = isFirewallBraceActive ? 0 : 0.25;
    this.shakeIntensity = Math.max(this.shakeIntensity, isFirewallBraceActive ? 3 : 10);
    this.screenFlash = isFirewallBraceActive ? 0.14 : 0.36;
    this.screenFlashColor = isFirewallBraceActive ? 'rgba(245, 158, 11, 0.75)' : 'rgba(244, 63, 94, 1)';
    sound.playPlayerDamage();
    this.triggerGamepadVibrate(isFirewallBraceActive ? 70 : 150, isFirewallBraceActive ? 0.28 : 0.65, isFirewallBraceActive ? 0.2 : 0.5);
    this.spawnBurst(this.player.x, this.player.y, isFirewallBraceActive ? '#fbbf24' : '#fb7185', isFirewallBraceActive ? 8 : 14, 165);

    this.floatingTexts.push({
      x: this.player.x,
      y: this.player.y - 26,
      vy: -48,
      text: isFirewallBraceActive ? `BRACED -${Math.round(dmgTaken)}` : `-${Math.round(dmgTaken)}`,
      life: 0.72,
      maxLife: 0.72,
      color: isFirewallBraceActive ? '#fde68a' : '#fb7185',
      scale: isFirewallBraceActive ? 0.95 : 1.15,
    });

    // Orphaned Stabilizer: taking damage below 25% HP unleashes a Stasis Pulse
    if (
      this.player.hp > 0 &&
      this.player.hp / Math.max(1, this.stats.maxHp) < 0.25 &&
      this.stabilizerCharges > 0
    ) {
      this.triggerStasisPulse(false);
    }

    // Water Shield triggers on taking a hit: restores health & adds super energy
    if (this.player.hp > 0 && (this.stats.waterShieldHeal > 0 || this.stats.waterShieldSuper > 0)) {
      if (this.stats.waterShieldHeal > 0) {
        this.healPlayer(this.stats.waterShieldHeal);
      }
      if (this.stats.waterShieldSuper > 0) {
        this.addSuperCharge(this.stats.waterShieldSuper);
      }
      this.spawnBurst(this.player.x, this.player.y, '#38bdf8', 12, 150);
      this.shockwaves.push({
        x: this.player.x,
        y: this.player.y,
        radius: this.player.radius + 6,
        maxRadius: this.player.radius + 54,
        life: 0.36,
        maxLife: 0.36,
        color: '#38bdf8',
        lineWidth: 2.5,
      });
    }

    // Vanguard Rank 5 Borrowed Ability: automatic shockwave when hit
    if (
      this.player.hp > 0 &&
      this.factionId === 'vanguard' &&
      this.getActiveFactionRank() >= 5 &&
      this.vanguardWaveCd <= 0
    ) {
      this.vanguardWaveCd = 2.5;
      const waveRadius = 150;
      const waveDmg = 55 + this.room * 10;
      this.shockwaves.push({
        x: this.player.x,
        y: this.player.y,
        radius: this.player.radius + 8,
        maxRadius: waveRadius,
        life: 0.42,
        maxLife: 0.42,
        color: '#38bdf8',
        lineWidth: 3.5,
      });
      this.spawnBurst(this.player.x, this.player.y, '#7dd3fc', 18, 210);
      for (const e of this.enemies) {
        if (e.hp <= 0) continue;
        const dx = e.x - this.player.x;
        const dy = e.y - this.player.y;
        const dist = Math.hypot(dx, dy) || 1;
        if (dist <= waveRadius) {
          this.damageEnemy(e, waveDmg, false, true, false);
          e.x += (dx / dist) * 44;
          e.y += (dy / dist) * 44;
        }
      }
      if (this.boss && this.boss.hp > 0) {
        const bDist = Math.hypot(this.boss.x - this.player.x, this.boss.y - this.player.y);
        if (bDist <= waveRadius + this.boss.radius) {
          this.damageBoss(waveDmg, false, true, false);
        }
      }
    }

    // Wardens Rank 5 Borrowed Ability: automatic barrier pulse at low health
    if (
      this.player.hp > 0 &&
      this.player.hp / Math.max(1, this.stats.maxHp) <= 0.35 &&
      this.factionId === 'wardens' &&
      this.getActiveFactionRank() >= 5 &&
      this.wardensPulseCd <= 0
    ) {
      this.wardensPulseCd = 16;
      const healAmt = Math.round(this.stats.maxHp * 0.22);
      this.healPlayer(healAmt);
      this.player.invulnTimer = Math.max(this.player.invulnTimer, 1.35);
      const pulseRadius = 195;
      this.shockwaves.push({
        x: this.player.x,
        y: this.player.y,
        radius: this.player.radius + 6,
        maxRadius: pulseRadius,
        life: 0.5,
        maxLife: 0.5,
        color: '#34d399',
        lineWidth: 4,
      });
      this.spawnBurst(this.player.x, this.player.y, '#5eead4', 20, 190);
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const proj = this.projectiles[i];
        if (!proj.isEnemy) continue;
        if (Math.hypot(proj.x - this.player.x, proj.y - this.player.y) <= pulseRadius) {
          this.spawnBurst(proj.x, proj.y, '#5eead4', 4, 80);
          this.projectiles.splice(i, 1);
        }
      }
      this.floatingTexts.push({
        x: this.player.x,
        y: this.player.y - 38,
        vy: -36,
        text: 'AEGIS PULSE',
        life: 0.72,
        maxLife: 0.72,
        color: '#6ee7b7',
        scale: 1.0,
      });
    }

    if (this.player.hp <= 0) {
      // Exotic Seasonal Core (Emergency Override): once per run, cheat lethal damage at 35% Max HP
      if (!this.stabilizerCheatDeathUsed && this.getActiveSeasonalCoreTier() === 'exotic') {
        this.stabilizerCheatDeathUsed = true;
        this.player.hp = Math.max(1, Math.round(this.stats.maxHp * 0.35));
        this.player.invulnTimer = 2.0;
        this.triggerStasisPulse(true);
        this.screenFlash = 0.45;
        this.screenFlashColor = 'rgba(63, 224, 224, 0.9)';
        this.shakeIntensity = Math.max(this.shakeIntensity, 11);
        sound.playLootPick();
        this.persistCurrentRunState();
        this.emitHud();
        return;
      }

      // Revive Token consumable: once per run, revive at 50% max HP with shockwave & invuln
      if (this.reviveAvailable) {
        this.reviveAvailable = false;
        this.player.hp = Math.max(1, Math.round(this.stats.maxHp * 0.5));
        this.player.invulnTimer = 2.0;
        const waveRadius = 210;
        this.shockwaves.push({
          x: this.player.x,
          y: this.player.y,
          radius: this.player.radius + 8,
          maxRadius: waveRadius,
          life: 0.55,
          maxLife: 0.55,
          color: '#38bdf8',
          lineWidth: 4.5,
        });
        this.spawnBurst(this.player.x, this.player.y, '#7dd3fc', 26, 220);
        this.spawnBurst(this.player.x, this.player.y, '#e0f2fe', 14, 150);
        // Clear enemy projectiles
        for (let i = this.projectiles.length - 1; i >= 0; i--) {
          const proj = this.projectiles[i];
          if (!proj.isEnemy) continue;
          this.spawnBurst(proj.x, proj.y, '#7dd3fc', 4, 85);
          this.projectiles.splice(i, 1);
        }
        // Knock nearby enemies back
        for (const e of this.enemies) {
          if (e.hp <= 0) continue;
          const dx = e.x - this.player.x;
          const dy = e.y - this.player.y;
          const dist = Math.hypot(dx, dy) || 1;
          if (dist <= waveRadius) {
            e.x += (dx / dist) * 68;
            e.y += (dy / dist) * 68;
            const pad = e.radius + 6;
            e.x = Math.max(this.arena.x + pad, Math.min(this.arena.x + this.arena.w - pad, e.x));
            e.y = Math.max(this.arena.y + pad, Math.min(this.arena.y + this.arena.h - pad, e.y));
          }
        }
        this.floatingTexts.push({
          x: this.player.x,
          y: this.player.y - 38,
          vy: -42,
          text: 'REVIVED',
          life: 0.9,
          maxLife: 0.9,
          color: '#7dd3fc',
          scale: 1.2,
        });
        this.screenFlash = 0.45;
        this.screenFlashColor = 'rgba(56, 189, 248, 1)';
        this.shakeIntensity = Math.max(this.shakeIntensity, 10);
        sound.playLootPick();
        this.persistCurrentRunState();
        this.emitHud();
        return;
      }

      // On ANY death, all unbanked Shards and UNSECURED loot are lost (except 1 insured perk if active)
      const { insured, remainingPerks } = this.applyInsuranceOnDeath(this.perks);
      this.insuredPerk = insured;
      this.lostShards = this.shards;
      this.lostPerks = remainingPerks.filter((p) => Boolean(p.unsecured)).map((p) => ({ ...p }));
      this.shards = 0;
      this.perks = remainingPerks.filter((p) => !p.unsecured);
      this.insuranceActive = false;
      this.supplyApplied = false;
      this.bailoutAvailable = false;
      this.reviveAvailable = false;
      this.weapon = null;
      this.corruptedAnomaly = null;
      this.pendingCorruptedAnomaly = null;
      this.runStartingPerkXp = 0;
      this.runWeaponXp = 0;
      this.runSeasonalCoreXp = 0;
      this.resetStabilizerRunState();
      this.postExfilProgress = [];
      this.beamActive = false;
      this.beamTarget = null;
      this.beamSplitTargets = [];
      this.awardRunRep(false);
      this.meta.pendingWeaponCache = null;
      saveMetaProgress(this.meta);
      this.clearRunSnapshot();
      this.savedLootOffers = [];
      this.lootIsBoss = false;
      this.isExtracting = false;
      this.tetherProgress = 0;
      this.tetherSpawnTimer = 0;
      this.tetherSpawnCount = 0;
      this.tetherActiveEdges = [0, 3];
      this.tetherBreachTimer = TETHER_BREACH_ROTATE_INTERVAL;
      this.tetherEdgeGlowTimer = 0;
      this.tetherMilestonesTriggered = [false, false, false];
      this.phase = 'gameover';
      this.activePointerId = null;
      this.spawnBurst(this.player.x, this.player.y, '#22d3ee', 28, 250);
      this.spawnBurst(this.player.x, this.player.y, '#a855f7', 22, 210);
      this.emitHud();
    }
  }

  private updateShards(dt: number): void {
    const reducedMotion = this.arenaRenderer.getReducedMotion();
    for (let i = this.shardDrops.length - 1; i >= 0; i--) {
      const s = this.shardDrops[i];
      s.life -= dt;
      s.bob += dt * 5;

      const isChest = Boolean(s.isChestDrop);
      if (isChest) {
        const drag = Math.pow(0.92, dt * 60);
        s.vx *= drag;
        s.vy *= drag;

        if ((s.sparkleTimer ?? 0) > 0) {
          s.sparkleTimer = Math.max(0, (s.sparkleTimer ?? 0) - dt);
        }

        if (reducedMotion) {
          s.z = 0;
          s.vz = 0;
        } else if ((s.z ?? 0) > 0 || (s.vz ?? 0) !== 0) {
          s.vz = (s.vz ?? 0) - 620 * dt;
          s.z = (s.z ?? 0) + s.vz * dt;
          if (s.z <= 0) {
            s.z = 0;
            const bounces = s.bounceCount ?? 0;
            if (bounces < 2 && Math.abs(s.vz) > 18) {
              s.bounceCount = bounces + 1;
              s.vz = Math.abs(s.vz) * 0.45;
              s.sparkleTimer = 0.12;
              if (!s.popped) {
                s.popped = true;
                sound.playOrbPopTick();
              }
            } else {
              s.vz = 0;
              s.bounceCount = 2;
              if (!s.popped) {
                s.popped = true;
                sound.playOrbPopTick();
              }
            }
          }
        }

        if ((s.spawnDelay ?? 0) > 0) {
          s.spawnDelay = Math.max(0, (s.spawnDelay ?? 0) - dt);
          s.magnetized = false;
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          if (s.life <= 0) {
            this.shardDrops.splice(i, 1);
          }
          continue;
        }
      } else {
        s.vx *= 0.92;
        s.vy *= 0.92;
      }

      const dx = this.player.x - s.x;
      const dy = this.player.y - s.y;
      const dist = Math.hypot(dx, dy) || 1;
      const pull = dist < 190 ? 480 : 120;
      s.magnetized = isChest && dist < 190;
      s.vx += (dx / dist) * pull * dt;
      s.vy += (dy / dist) * pull * dt;

      s.x += s.vx * dt;
      s.y += s.vy * dt;

      if (dist < this.player.radius + 14) {
        if (s.kind === 'hp') {
          const healed = Math.max(1, s.value);
          this.healPlayer(healed);
          this.spawnBurst(this.player.x, this.player.y, '#4ade80', 8, 120);
          this.floatingTexts.push({
            x: this.player.x,
            y: this.player.y - 22,
            vy: -34,
            text: `+${healed} HP`,
            life: 0.65,
            maxLife: 0.65,
            color: '#4ade80',
            scale: 0.86,
          });
        } else {
          this.awardShards(s.value);
          this.shaveStabilizerCooldown(1.5);
        }
        this.shardDrops.splice(i, 1);
      } else if (s.life <= 0) {
        this.shardDrops.splice(i, 1);
      }
    }
  }

  private updateEffects(dt: number): void {
    for (let i = this.bolts.length - 1; i >= 0; i--) {
      this.bolts[i].life -= dt;
      if (this.bolts[i].life <= 0) this.bolts.splice(i, 1);
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.life -= dt;
      const progress = 1 - Math.max(0, sw.life / sw.maxLife);
      if (sw.implode) {
        const easedIn = Math.pow(progress, 3);
        sw.radius = sw.maxRadius * (1 - easedIn);
      } else {
        const eased = 1 - Math.pow(1 - progress, 3);
        sw.radius = sw.maxRadius * eased;
      }
      if (sw.life <= 0) this.shockwaves.splice(i, 1);
    }

    for (let i = this.conduitArcPulseWaves.length - 1; i >= 0; i--) {
      const w = this.conduitArcPulseWaves[i];
      w.elapsed += dt;
      if (w.elapsed >= Math.max(w.duration, w.scorchDuration)) {
        this.conduitArcPulseWaves.splice(i, 1);
      }
    }

    for (let i = this.conduitOverloadColumns.length - 1; i >= 0; i--) {
      const c = this.conduitOverloadColumns[i];
      c.elapsed += dt;
      if (c.elapsed >= c.duration) {
        this.conduitOverloadColumns.splice(i, 1);
      }
    }

    for (let i = this.conduitOverloadRings.length - 1; i >= 0; i--) {
      const r = this.conduitOverloadRings[i];
      r.elapsed += dt;
      if (r.elapsed >= r.duration) {
        this.conduitOverloadRings.splice(i, 1);
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    for (let i = this.dyingEnemyFx.length - 1; i >= 0; i--) {
      const dfx = this.dyingEnemyFx[i];
      dfx.elapsed += dt;
      if (dfx.elapsed >= dfx.duration) {
        this.dyingEnemyFx.splice(i, 1);
      }
    }

    for (let i = this.weaponFxEffects.length - 1; i >= 0; i--) {
      this.weaponFxEffects[i].life -= dt;
      if (this.weaponFxEffects[i].life <= 0) {
        this.weaponFxEffects.splice(i, 1);
      }
    }

    for (let i = this.dashAfterimages.length - 1; i >= 0; i--) {
      this.dashAfterimages[i].life -= dt;
      if (this.dashAfterimages[i].life <= 0) {
        this.dashAfterimages.splice(i, 1);
      }
    }

    for (const [id, entry] of this.dmgAccum.entries()) {
      entry.timer -= dt;
      if (entry.timer <= 0) {
        if (entry.total >= 25) {
          this.floatingTexts.push({
            x: entry.x + (Math.random() - 0.5) * 14,
            y: entry.y,
            vy: -34,
            text: `${Math.round(entry.total)}`,
            life: 0.36,
            maxLife: 0.36,
            color: entry.isSuper ? '#5eead4' : entry.hasCrit ? '#e0f2fe' : '#bae6fd',
            scale: entry.isSuper ? 1.0 : 0.84,
          });
        }
        this.dmgAccum.delete(id);
      }
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      ft.y += ft.vy * dt;
      ft.vy *= 0.92;
      if (ft.life <= 0) this.floatingTexts.splice(i, 1);
    }
  }

  private recordDamageNumber(
    targetId: number,
    amount: number,
    x: number,
    y: number,
    isCrit: boolean,
    isSuper: boolean,
    flushNow: boolean
  ): void {
    const existing = this.dmgAccum.get(targetId);
    if (existing) {
      existing.total += amount;
      existing.x = x;
      existing.y = y;
      existing.hasCrit = existing.hasCrit || isCrit;
      existing.isSuper = existing.isSuper || isSuper;
      if (flushNow || isSuper) {
        if (existing.total >= 25 || isSuper) {
          this.floatingTexts.push({
            x: existing.x + (Math.random() - 0.5) * 12,
            y: existing.y,
            vy: -36,
            text: `${Math.round(existing.total)}`,
            life: 0.38,
            maxLife: 0.38,
            color: existing.isSuper ? '#5eead4' : existing.hasCrit ? '#e0f2fe' : '#bae6fd',
            scale: existing.isSuper ? 1.0 : 0.84,
          });
        }
        this.dmgAccum.delete(targetId);
      }
    } else if (flushNow || isSuper) {
      if (amount >= 25 || isSuper) {
        this.floatingTexts.push({
          x: x + (Math.random() - 0.5) * 12,
          y,
          vy: -36,
          text: `${Math.round(amount)}`,
          life: 0.38,
          maxLife: 0.38,
          color: isSuper ? '#5eead4' : isCrit ? '#e0f2fe' : '#bae6fd',
          scale: isSuper ? 1.0 : 0.84,
        });
      }
    } else {
      this.dmgAccum.set(targetId, {
        total: amount,
        timer: 0.5,
        x,
        y,
        hasCrit: isCrit,
        isSuper,
      });
    }
  }

  private spawnBurst(x: number, y: number, color: string, count: number, speed: number): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = (0.3 + Math.random() * 0.85) * speed;
      const life = 0.22 + Math.random() * 0.34;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        size: 1.8 + Math.random() * 2.8,
        life,
        maxLife: life,
        color,
        glow: true,
      });
    }
  }

  private buildLightningPath(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    segments: number,
    jitter: number
  ): Vec2[] {
    const pts: Vec2[] = [];
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;

    pts.push({ x: x1, y: y1 });
    for (let i = 1; i < segments; i++) {
      const t = i / segments;
      const spread = (Math.random() - 0.5) * 2 * jitter * (1 - Math.abs(t - 0.5) * 0.6);
      pts.push({
        x: x1 + dx * t + nx * spread,
        y: y1 + dy * t + ny * spread,
      });
    }
    pts.push({ x: x2, y: y2 });
    return pts;
  }

  private emitHud(): void {
    const unsecuredCount = this.perks.filter((p) => Boolean(p.unsecured)).length;
    if (this.activeContract && this.activeContract.type === 'carry_unsecured_perks') {
      const current = Math.min(this.activeContract.targetValue, unsecuredCount);
      if (current !== this.activeContract.currentValue) {
        this.activeContract.currentValue = current;
        if (this.activeContract.currentValue >= this.activeContract.targetValue) {
          this.activeContract.completed = true;
        }
      }
    }
    const savedRunSummary =
      this.phase === 'title' ||
      this.phase === 'hub' ||
      this.phase === 'upgrades' ||
      this.phase === 'settings' ||
      this.phase === 'gameover' ||
      this.phase === 'extracted'
        ? this.getSavedRunSummary()
        : null;

    const act = getActForRoom(this.room);
    const roundInAct = Math.min(ROUNDS_PER_ACT, Math.floor((this.room - 1) % ROUNDS_PER_ACT) + 1);

    this.onHudUpdate({
      phase: this.phase,
      room: this.room,
      act,
      roundInAct,
      roundsPerAct: ROUNDS_PER_ACT,
      wave: this.wave,
      totalWaves: TOTAL_WAVES_PER_ROOM,
      enemiesRemaining: this.enemies.length + this.spawnQueue.length,
      hp: Math.ceil(this.player.hp),
      maxHp: Math.round(this.stats.maxHp),
      shards: this.shards,
      bankedShards: this.meta.bankedShards,
      extractedShards: this.extractedShards,
      lostShards: this.lostShards,
      unsecuredCount,
      securedCountThisRun: this.securedCountThisRun,
      newlyUnlockedPerks: [...this.newlyUnlockedPerks],
      postExfilProgress: [...this.postExfilProgress],
      lostPerks: [...this.lostPerks],
      insuredPerk: this.insuredPerk ? { ...this.insuredPerk } : null,
      upgrades: { ...this.meta.upgrades },
      unlockedPerkKeys: [...this.meta.unlockedPerkKeys],
      perkProgress: { ...this.meta.perkProgress },
      weaponProgress: { ...this.meta.weaponProgress },
      savedRunSummary,
      kills: this.kills,
      score: this.score,
      superCharge: this.superCharge / SUPER_CHARGE_NEEDED,
      superReady: this.superCharge >= SUPER_CHARGE_NEEDED,
      totemCooldownLeft: this.totemCooldownLeft,
      totemCooldownTotal: this.stats.totemCooldown,
      totemAvailableCharges: this.totemAvailableCharges,
      totemMaxCharges: this.stats.totemCharges,
      totemActiveCount:
        this.classId === 'firewall'
          ? this.barricades.length
          : this.classId === 'glitch'
          ? this.glitchDecoyMines.length
          : this.totems.length,
      dashCooldownLeft: this.dashCooldownLeft,
      dashCooldownTotal:
        this.classId === 'firewall'
          ? FIREWALL_DASH_COOLDOWN * this.stats.ramCooldownMult
          : this.classId === 'glitch'
          ? GLITCH_DASH_COOLDOWN
          : DASH_COOLDOWN,
      earthShieldCharges: this.earthShieldCharges,
      earthShieldMax: this.stats.earthShieldMax,
      bannerText: this.bannerText,
      bannerSub: this.bannerSub,
      activeRewardCard: this.activeRewardCard,
      rewardCardOpacity: this.getRewardCardOpacity(),
      perks: [...this.perks],
      weapon: this.weapon ? { ...this.weapon } : null,
      weaponChoices: isValidPendingWeaponCache(this.meta.pendingWeaponCache)
        ? this.meta.pendingWeaponCache.choices[this.meta.selectedFactionId].map((w) => ({ ...w }))
        : [],
      factionId: this.factionId,
      factionRep: { ...this.meta.factionRep },
      lastFactionResult: this.lastFactionResult ? { ...this.lastFactionResult } : null,
      lootRerollsLeft: this.lootRerollsLeft,
      isWindfallBonus: this.isWindfallBonus,
      runTimeSec: this.runTimeSec,
      isBossRoom: this.isBossRoom,
      isBonusRoom: this.isBonusRoom,
      bonusDepth: this.bonusDepth,
      pendingBonusChest: this.pendingBonusChest,
      lastChestReward: this.lastChestReward,
      greedMultiplier: getExtractionGreedMultiplier(act, this.isBonusRoom, this.bonusDepth),
      isExtracting: this.isExtracting,
      tetherProgress: this.tetherProgress,
      sectorModifier: this.sectorModifier,
      sectorVolatileOption: this.sectorVolatileOption,
      bossKind: this.boss ? this.boss.kind : null,
      bossName: this.boss ? this.boss.name : null,
      bossHp: this.boss ? Math.ceil(this.boss.hp) : 0,
      bossMaxHp: this.boss ? this.boss.maxHp : 0,
      bossPhase: this.boss ? this.boss.phase : 1,
      bossPhase2: this.boss ? this.boss.phase2 : false,
      bossEnraged: this.boss ? this.boss.enraged : false,
      activeContract: this.isTutorialRun ? null : this.activeContract ? { ...this.activeContract } : null,
      bailoutAvailable: this.bailoutAvailable,
      classId: this.phase === 'playing' || this.phase === 'paused' || this.phase === 'loot' || this.phase === 'sector_choice' || this.phase === 'extraction' ? this.classId : this.meta.selectedClassId,
      kineticStacks: this.classId === 'firewall' ? this.kineticStacks : 0,
      kineticMaxStacks: this.getFirewallMaxKineticStacks(),
      firewallAnchorActive: this.isFirewallAnchorActive(),
      lockdownDomeActive: this.classId === 'firewall' && this.lockdownDome !== null,
      slagMoltenShotsLeft: this.classId === 'firewall' ? this.slagMoltenShotsLeft : 0,
      controlMode: this.controlMode,
      gameMode: this.gameMode,
      bossPrompt: this.bossPromptActive
        ? {
            bossKind: getBossKindForAct(this.sectorMap?.lairIndex ?? 1),
            bossName: getBossDisplayName(getBossKindForAct(this.sectorMap?.lairIndex ?? 1)),
          }
        : null,
      sectorPurgeTimeLeft: this.isTutorialRun ? null : this.sectorMap ? this.sectorMap.purgeTimeLeft : null,
      sectorPurgeActive: this.isTutorialRun ? false : this.sectorMap ? this.sectorMap.purgeActive : false,
      sectorPurgeTier:
        !this.isTutorialRun && this.sectorMap && this.sectorMap.purgeActive
          ? this.getPurgeEscalationParams(this.sectorMap.purgeElapsedSec ?? 0).tier
          : 0,
      bossPurgeOverclock: this.isBossPurgeOverclocked(),
      gamepadConnected: this.gamepadConnected,
      sectorLootSource: this.phase === 'loot' ? this.sectorLootSource : null,
      overclockLabel: this.overclockBuff ? this.overclockBuff.label : null,
      overclockTimeLeft: 0,
      overclockRoomsLeft: this.overclockBuff ? this.overclockBuff.roomsLeft : 0,
      overclockColor: this.overclockBuff ? this.overclockBuff.color : null,
      corruptedAnomaly: this.corruptedAnomaly ? { ...this.corruptedAnomaly } : null,
      pendingCorruptedAnomaly: this.pendingCorruptedAnomaly ? { ...this.pendingCorruptedAnomaly } : null,
      overshieldHp: Math.ceil(this.stabilizerOvershield),
      seasonalCore: { ...this.meta.seasonalCore },
      runSeasonalCoreXp: this.runSeasonalCoreXp,
      runWeaponXp: this.runWeaponXp,
      stabilizerCharges: this.stabilizerCharges,
      stabilizerMaxCharges: this.getStabilizerMaxCharges(),
      stabilizerCooldownLeft: this.stabilizerCooldownLeft,
      stabilizerOverclockLeft: this.stabilizerOverclockTimer,
      stabilizerCheatDeathUsed: this.stabilizerCheatDeathUsed,
      masteredClasses: [...this.meta.masteredClasses],
      classMasteryAchievements: this.meta.classMasteryAchievements
        ? { ...this.meta.classMasteryAchievements }
        : {},
      masteredSkins: this.meta.masteredSkins ? { ...this.meta.masteredSkins } : {},
      selectedSkin: this.meta.selectedSkin ? { ...this.meta.selectedSkin } : {},
      newlyMasteredClass: this.newlyMasteredClassThisRun,
      selectedStartingPerkByClass: this.meta.selectedStartingPerkByClass
        ? { ...this.meta.selectedStartingPerkByClass }
        : {},
      lowGravityVisualActive: this.isLowGravityVisualActive(),
      lowGravityRoomKey: this.sectorMap
        ? `L${this.sectorMap.lairIndex}:R${this.sectorMap.currentRoomId}:${this.activeAnomaly === 'low_gravity' ? 'real' : 'dev'}`
        : undefined,
      highestDifficultyUnlocked: normalizeDifficultyTier(this.meta.highestDifficultyUnlocked),
      selectedDifficultyTier: normalizeDifficultyTier(this.meta.selectedDifficultyTier),
      selectedLairModifiers: normalizeLairModifiers(this.meta.selectedLairModifiers),
      activeDifficultyTier: this.difficultyTier,
      activeLairModifiers: Array.from(this.activeLairModifiers),
      characterSkinId: this.meta.characterSkinId ?? null,
      selectedLoadout: resolveAffordableLoadout(
        this.meta.selectedLoadout,
        this.meta.bankedShards
      ).selection,
      onboardingStep: this.meta.onboardingStep,
      isTutorialRun: this.isTutorialRun,
      tutorialStep: this.isTutorialRun ? this.tutorialStep : null,
      tutorialNeedsConfirm: this.isTutorialRun ? this.tutorialNeedsConfirm : false,
      tutorialFrozen: this.isTutorialRun ? this.tutorialFrozen : false,
      hubTunerDialogueStep: this.getHubTunerDialogueStep(),
      hubFactionDialogue: this.phase === 'hub' ? this.hubFactionDialogue : null,
      tutorialHubTransitionAlpha:
        this.tutorialToHubFadePhase === 'out'
          ? this.tutorialToHubFadeAlpha
          : this.phase === 'hub' &&
              this.meta.onboardingStep === 'hub_intro' &&
              this.hubState.fadePhase === 'in'
            ? this.hubState.fadeAlpha
            : 0,
    });
  }

  // ==================== RENDER ====================
  private render(): void {
    const ctx = this.ctx;
    ctx.save();

    // Clear viewport backdrop before applying world camera offset
    ctx.fillStyle = '#04070e';
    ctx.fillRect(0, 0, this.viewW, this.viewH);

    // Apply camera offset for enlarged Sector 1 rooms
    ctx.save();
    if (this.sectorMap) {
      ctx.translate(-Math.round(this.camX), -Math.round(this.camY));
    }

    // Walkable Hub scene (uses its own baked Blind Spot Hub floor/walls, zero combat overlays)
    if (this.phase === 'hub') {
      ctx.imageSmoothingEnabled = false;
      renderHubScene(
        ctx,
        this.viewW,
        this.viewH,
        this.arena,
        this.hubState,
        this.meta.selectedClassId,
        this.gamepadConnected,
        this.viewArena.y,
        Boolean(import.meta.env.DEV && this.devLegSeamDebug),
        this.arenaRenderer.getReducedMotion(),
        this.getActivePaletteSkinId(this.meta.selectedClassId)
      );
      ctx.restore();
      ctx.restore();
      return;
    }

    // Procedural pixel-art machine sector arena (pre-rendered offscreen, nearest-neighbor)
    this.arenaRenderer.render(ctx, this.worldTime);

    // Compute decaying screen shake once so floor/props and entities share identical offset
    let shakeX = 0;
    let shakeY = 0;
    if (this.shakeIntensity > 0.2 || Math.abs(this.shakeDirX) > 0.1 || Math.abs(this.shakeDirY) > 0.1) {
      shakeX = (Math.random() - 0.5) * 2 * this.shakeIntensity + this.shakeDirX;
      shakeY = (Math.random() - 0.5) * 2 * this.shakeIntensity + this.shakeDirY;
      ctx.translate(shakeX, shakeY);
    }

    // Clip arena pass for floor emitters, breakable floor props & ground hazards (drawn beneath Purge static vignette)
    ctx.save();
    ctx.beginPath();
    ctx.rect(this.arena.x - 10, this.arena.y - 36, this.arena.w + 20, this.arena.h + 56);
    ctx.clip();

    if (this.sectorMap) {
      // Ambient dressing emitters strictly between static floor/decals and props/obstacles/purge/sprites
      this.arenaRenderer.renderDressingEmitters(ctx, this.worldTime);
      // Low-Gravity Drift floor/wall atmosphere, floating debris, drift streaks & knockback trails (below props/obstacles/purge/entities)
      if (this.isLowGravityVisualActive()) {
        const lgCtx = this.getLowGravityRoomContext();
        if (lgCtx) {
          const driftVel =
            this.activeAnomaly === 'low_gravity'
              ? { vx: this.lowGravDriftVx, vy: this.lowGravDriftVy }
              : { vx: this.heroMoveVx, vy: this.heroMoveVy };
          renderLowGravityFloorEffects(
            ctx,
            lgCtx,
            { x: this.player.x, y: this.player.y },
            driftVel,
            this.arenaRenderer.getReducedMotion()
          );
        }
      }
      // Warm stepped Bayer pools under intact breakable lamp posts (disappear when broken)
      this.arenaRenderer.renderBreakableLampLightPools(ctx, this.breakablePropsState?.props);
      // Breakable scrap props and their debris strictly above emitters/light pools and below existing props/obstacles/purge/sprites
      drawBreakablePropsLayer(
        ctx,
        this.breakablePropsState,
        this.worldTime,
        this.arenaRenderer.getActiveDressingPalette(),
        this.arenaRenderer.getReducedMotion()
      );
      // Ground-level hazards & floor decals strictly BEFORE Purge static vignette, doors, props, and obstacles
      // so doorways, interactables (crates, terminals, beacons), and cover are never obscured.
      this.renderBossGroundHazards(ctx);
      this.arenaRenderer.renderStormSpikePatches(ctx, this.stormSpikePatches, this.worldTime);
      this.arenaRenderer.renderCoolantLeakPuddles(ctx, this.coolantPuddles, this.worldTime);
      this.arenaRenderer.renderPowerSurgeZones(ctx, this.powerSurgeZones, this.worldTime, 'ground');
      this.renderSectorDoorFloorPlates(ctx);
    }

    ctx.restore(); // end floor/ground hazard clip
    ctx.restore(); // end camera transform -> viewport space for full-viewport static vignette

    // Purely cosmetic creeping Purge static vignette (full viewport, above floor & ground hazards, beneath doors/props/obstacles/entities)
    if (this.sectorMap && this.phase === 'playing') {
      if (this.isTutorialRun) {
        this.renderTutorialPurgeEdgeCreep(ctx);
      } else {
        renderPurgeStaticVignette(ctx, {
          purgeActive: this.sectorMap.purgeActive,
          purgeTimeLeft: this.sectorMap.purgeTimeLeft,
          purgeTier: this.sectorMap.purgeActive
            ? this.getPurgeEscalationParams(this.sectorMap.purgeElapsedSec ?? 0).tier
            : 0,
          worldTime: this.worldTime,
          viewW: this.viewW,
          viewH: this.viewH,
          viewArenaY: this.viewArena.y,
          dpr: this.dpr,
          roomId: this.sectorMap.currentRoomId,
        });
      }
    }

    // Re-apply camera offset, screen shake & arena clip for doors, props, obstacles, entities, projectiles, and ability effects
    ctx.save();
    if (this.sectorMap) {
      ctx.translate(-Math.round(this.camX), -Math.round(this.camY));
    }
    if (shakeX !== 0 || shakeY !== 0) {
      ctx.translate(shakeX, shakeY);
    }
    ctx.save();
    ctx.beginPath();
    ctx.rect(this.arena.x - 10, this.arena.y - 36, this.arena.w + 20, this.arena.h + 56);
    ctx.clip();

    // Doors, interactable props & obstacle silhouettes rendered cleanly above floor static vignette
    if (this.sectorMap) {
      const curRoom = this.sectorMap.rooms[this.sectorMap.currentRoomId];
      this.renderSectorDoors(ctx);
      this.renderSectorProps(ctx);
      this.arenaRenderer.renderObstacles(ctx, this.arena, curRoom.obstacles);
      if (import.meta.env.DEV) {
        renderSetPieceDebugOverlay(
          ctx,
          this.arena,
          curRoom.obstacles,
          curRoom.props,
          this.arenaRenderer.getPixelSize(),
          this.rngSeed,
          this.sectorMap.lairIndex,
          curRoom.id
        );
      }
    }

    // Non-sector fallback keeps ground hazards drawn before entities
    if (!this.sectorMap) {
      this.renderBossGroundHazards(ctx);
      this.arenaRenderer.renderStormSpikePatches(ctx, this.stormSpikePatches, this.worldTime);
    }

    // Crisp 1px bright rim for ground hazards above Purge static vignette & obstacles,
    // strictly skipping any pixel overlapping a prop or obstacle.
    if (this.sectorMap && (this.sectorMap.purgeActive || this.sectorMap.purgeTimeLeft <= 30)) {
      this.renderGroundHazardClearRims(ctx);
    }

    // Hidden-anomaly door plates drawn strictly above obstacles and below player/enemies/HUD
    if (this.sectorMap) {
      this.renderPendingAnomalyDoorBadges(ctx);
    }

    // Shockwaves (crisp pixel-stepped expanding rings under entities)
    for (const sw of this.shockwaves) {
      const alpha = Math.max(0, sw.life / sw.maxLife);
      ctx.save();
      if (sw.pixel) {
        ctx.imageSmoothingEnabled = false;
        ctx.shadowBlur = 0;
        const cell = 2;
        const cx = Math.round(sw.x);
        const cy = Math.round(sw.y);
        const ringR = Math.round(sw.radius);
        const outerEdgeR = ringR + 2;
        const innerR = Math.max(0, ringR - 2);
        const steppedAlpha = alpha >= 0.66 ? 0.92 : alpha >= 0.33 ? 0.62 : 0.34;
        const outerR2 = outerEdgeR * outerEdgeR;
        const innerR2 = innerR * innerR;
        const minY = Math.floor((cy - outerEdgeR) / cell) * cell;
        const maxY = Math.ceil((cy + outerEdgeR) / cell) * cell;
        ctx.globalAlpha = steppedAlpha;
        for (let py = minY; py <= maxY; py += cell) {
          const dy = py + 1 - cy;
          const dy2 = dy * dy;
          if (dy2 > outerR2) continue;
          const xOuter = Math.sqrt(outerR2 - dy2);
          const xInner = innerR2 > dy2 ? Math.sqrt(innerR2 - dy2) : -1;
          const drawSpan = (startX: number, endX: number): void => {
            const lx = Math.floor(startX / cell) * cell;
            const rx = Math.ceil(endX / cell) * cell;
            for (let px = lx; px <= rx; px += cell) {
              const dx = px + 1 - cx;
              const d2 = dx * dx + dy2;
              if (d2 <= outerR2 && d2 >= innerR2) {
                ctx.fillStyle = d2 > ringR * ringR ? '#0B1020' : sw.color;
                ctx.fillRect(px, py, cell, cell);
              }
            }
          };
          if (xInner < 0) {
            drawSpan(cx - xOuter, cx + xOuter);
          } else {
            drawSpan(cx - xOuter, cx - xInner);
            drawSpan(cx + xInner, cx + xOuter);
          }
        }
      } else {
        ctx.globalAlpha = alpha * 0.85;
        ctx.fillStyle = sw.color;
        const dotSize = sw.lineWidth * alpha >= 2.2 ? 4 : 2;
        drawPixelArcDots(ctx, sw.x, sw.y, sw.radius, 0, Math.PI * 2, 7, dotSize);
      }
      ctx.restore();
    }
    this.renderConduitArcPulseWaves(ctx);
    this.renderConduitOverloadRings(ctx);

    // Tall / airborne boss hazards (purge perimeter ring, arc strikes, orbiting arc nodes)
    this.renderBossHazards(ctx);

    // Boss floor warning lane (drawn underneath entities)
    this.renderBossTelegraphFloor(ctx);

    // Tether Surge extraction ring (drawn underneath actors)
    this.renderTetherRing(ctx);

    // Totem sanctuary rings & obelisks / Firewall barricades & lockdown dome
    this.renderTotems(ctx);
    if (this.classId === 'firewall') {
      this.renderFirewallField(ctx);
    }

    // Salvage Beacon node
    this.renderSalvageBeacon(ctx);

    // Tall / airborne sector anomaly FX (discharge flashes/bolts & arc whirl stay above props)
    if (this.sectorMap) {
      this.arenaRenderer.renderPowerSurgeZones(ctx, this.powerSurgeZones, this.worldTime, 'flash');
      for (const a of this.arcAnomalies) {
        this.arenaRenderer.renderArcAnomaly(ctx, a, this.worldTime);
        a.hitFlash = false;
      }
      if (this.activeAnomaly === 'low_gravity' && this.volatileGravTelegraph > 0) {
        const prog = 1 - Math.max(0, Math.min(1, this.volatileGravTelegraph / 0.95));
        const pulseR = this.difficultyTier === 3 ? 265 : 225;
        const ringColor = this.volatileGravMode === 'pull' ? '#c084fc' : '#38bdf8';
        ctx.save();
        ctx.globalAlpha = 0.25 + prog * 0.5;
        ctx.fillStyle = ringColor;
        drawPixelArcDots(
          ctx,
          this.volatileGravX,
          this.volatileGravY,
          this.volatileGravMode === 'pull' ? pulseR * (1 - prog * 0.65) : pulseR * (0.25 + prog * 0.75),
          0,
          Math.PI * 2,
          9,
          3
        );
        ctx.globalAlpha = 0.35;
        drawPixelArcDots(ctx, this.volatileGravX, this.volatileGravY, pulseR, 0, Math.PI * 2, 12, 2);
        ctx.restore();
      }
    }

    const devPreviewHazards =
      import.meta.env.DEV && this.phase === 'playing'
        ? renderDevHazardPreview(
            ctx,
            this.arena,
            this.worldTime,
            this.arenaRenderer.getPixelSize(),
            this.arenaRenderer.getReducedMotion()
          )
        : null;

    // Subtle low-opacity weapon range indicator centered on player
    if (this.phase === 'playing') {
      const range = getWeaponMaxRange(this.weapon);
      const hasTargetInRange = Boolean(
        this.findNearestTarget(this.player.x, this.player.y, undefined, range)
      );
      const ft = getFactionTheme(this.factionId);
      this.arenaRenderer.renderPlayerRangeRing(
        ctx,
        this.player.x,
        this.player.y,
        range,
        ft.primary,
        hasTargetInRange
      );
      if (this.classId === 'glitch' && this.glitchStealthTimer > 0) {
        this.arenaRenderer.renderGlitchStealthAura(
          ctx,
          this.player.x,
          this.player.y,
          this.worldTime,
          this.glitchStealthTimer,
          this.GLITCH_STEALTH_DURATION
        );
      } else if (this.classId === 'firewall' && this.firewallBraceTimer > 0) {
        this.arenaRenderer.renderFirewallBracePulse(
          ctx,
          this.player.x,
          this.player.y,
          this.worldTime,
          this.firewallBraceTimer,
          this.FIREWALL_BRACE_DURATION
        );
      }
    }

    // Gravity well pull fields
    this.renderGravityWells(ctx);

    // Shard drops
    this.renderShards(ctx);

    // Boss
    this.renderBoss(ctx);

    // Enemies (with dying FX) & Player Space-Shaman sorted by Y for proper overlap
    this.glitchEnemyVisuals = [];
    this.renderActorsYSorted(ctx);

    // Overcharge beam (cool cyan-to-emerald additive beam)
    this.renderOverchargeBeam(ctx);

    // Aegis Carbine Exotic Rail Partition lingering static lines
    this.renderRailPartitionLines(ctx);

    // Projectiles
    this.renderProjectiles(ctx);

    // Per-weapon signature FX (additive, cool palette)
    this.renderWeaponFx(ctx);

    // Lightning bolts (additive glow) + Seeking Totem in-flight arc bolts + roaming Conduit Storm Wisps
    this.renderLightning(ctx);
    this.renderSeekingArcBolts(ctx);
    if (this.conduitStormWisps.length > 0) {
      this.arenaRenderer.renderConduitStormWisps(ctx, this.conduitStormWisps, this.worldTime);
    }

    // Particles (snapped crisp square pixel sparks)
    ctx.save();
    for (const p of this.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      const raw = p.size * (0.55 + 0.45 * alpha);
      const sz = raw >= 4.2 ? 6 : raw >= 2.2 ? 4 : 2;
      const px = Math.round(p.x / 2) * 2 - Math.floor(sz / 2);
      const py = Math.round(p.y / 2) * 2 - Math.floor(sz / 2);
      ctx.fillRect(px, py, sz, sz);
    }
    ctx.restore();

    // Floating damage numbers
    this.renderFloatingText(ctx);

    // Tether Surge timer & ring status overlay
    this.renderTetherStatusOverlay(ctx);

    // DEV-ONLY true gameplay radius overlay (Shift+R) drawn directly over hazard art
    if (import.meta.env.DEV && isDevHazardRadiusOverlayEnabled()) {
      const debugCircles: Array<{ x: number; y: number; radius: number; label: string }> = [];
      for (const pd of this.coolantPuddles) {
        debugCircles.push({ x: pd.x, y: pd.y, radius: pd.radius, label: 'CRYO' });
      }
      for (const ip of this.icePatches) {
        debugCircles.push({ x: ip.x, y: ip.y, radius: ip.radius, label: 'ICE' });
      }
      for (const a of this.arcAnomalies) {
        debugCircles.push({
          x: a.x,
          y: a.y,
          radius: a.radius,
          label: 'ARC',
        });
      }
      for (const z of this.powerSurgeZones) {
        debugCircles.push({ x: z.x, y: z.y, radius: z.radius, label: 'SURGE' });
      }
      for (const st of this.arcStrikes) {
        debugCircles.push({ x: st.x, y: st.y, radius: st.radius, label: 'STRIKE' });
      }
      for (const tr of this.electricTrails) {
        debugCircles.push({ x: tr.x, y: tr.y, radius: tr.radius, label: 'TRAIL' });
      }
      if (devPreviewHazards) {
        for (const pd of devPreviewHazards.cryo) {
          debugCircles.push({ x: pd.x, y: pd.y, radius: pd.radius, label: 'CRYO' });
        }
        for (const ip of devPreviewHazards.ice) {
          debugCircles.push({ x: ip.x, y: ip.y, radius: ip.radius, label: 'ICE' });
        }
        if (devPreviewHazards.whirl) {
          debugCircles.push({
            x: devPreviewHazards.whirl.x,
            y: devPreviewHazards.whirl.y,
            radius: devPreviewHazards.whirl.radius,
            label: 'ARC',
          });
        }
        for (const z of devPreviewHazards.surges) {
          debugCircles.push({ x: z.x, y: z.y, radius: z.radius, label: 'SURGE' });
        }
        for (const st of devPreviewHazards.strikes) {
          debugCircles.push({ x: st.x, y: st.y, radius: st.radius, label: 'STRIKE' });
        }
      }
      renderHazardRadiusDebugOverlay(ctx, debugCircles, this.arenaRenderer.getPixelSize());
    }

    // Low-res offscreen Glitch FX pass upscaled via nearest-neighbor (zero shadowBlur/gradients/alpha)
    this.glitchFx.render(
      ctx,
      this.arenaViewW,
      this.arenaViewH,
      this.worldTime,
      this.glitchDecoyMines,
      this.glitchEnemyVisuals,
      this.classId === 'glitch' ? this.getActivePaletteSkinId('glitch') : null
    );

    // Low-res offscreen Compiler FX pass upscaled via nearest-neighbor (zero shadowBlur/gradients/alpha)
    if (this.classId === 'compiler') {
      const fxW = Math.max(this.arenaViewW, Math.ceil(this.arena.x + this.arena.w + 20));
      const fxH = Math.max(this.arenaViewH, Math.ceil(this.arena.y + this.arena.h + 20));
      this.compilerFx.render(ctx, fxW, fxH, this.worldTime, this.compilerSuperBeams);

      // Dev-only muzzle debug dots & target lines (toggle with M in dev builds)
      if (import.meta.env.DEV && this.devMuzzleDebug && this.phase === 'playing') {
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.lineWidth = 1;
        for (const drone of this.compilerDrones) {
          if (drone.targetX !== null && drone.targetY !== null) {
            ctx.strokeStyle = COMPILER_PALETTE.jadeCore;
            ctx.beginPath();
            ctx.moveTo(Math.round(drone.muzzleX), Math.round(drone.muzzleY));
            ctx.lineTo(Math.round(drone.targetX), Math.round(drone.targetY));
            ctx.stroke();
          }
          ctx.fillStyle = COMPILER_PALETTE.outline;
          ctx.fillRect(Math.round(drone.muzzleX) - 2, Math.round(drone.muzzleY) - 2, 5, 5);
          ctx.fillStyle = COMPILER_PALETTE.highlight;
          ctx.fillRect(Math.round(drone.muzzleX) - 1, Math.round(drone.muzzleY) - 1, 3, 3);
        }
        const heroMuzzle = this.getHeroMuzzleWorld_Compiler();
        ctx.fillStyle = COMPILER_PALETTE.outline;
        ctx.fillRect(Math.round(heroMuzzle.x) - 2, Math.round(heroMuzzle.y) - 2, 5, 5);
        ctx.fillStyle = COMPILER_PALETTE.casingLight;
        ctx.fillRect(Math.round(heroMuzzle.x) - 1, Math.round(heroMuzzle.y) - 1, 3, 3);
        ctx.restore();
      }
    }

    // Dev-only Conduit muzzle dot (toggle with M in dev builds; draws nothing without it)
    if (
      import.meta.env.DEV &&
      this.devMuzzleDebug &&
      this.phase === 'playing' &&
      this.classId === 'conduit'
    ) {
      const heroMuzzle = this.getHeroMuzzleWorld();
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#0B1020';
      ctx.fillRect(Math.round(heroMuzzle.x) - 2, Math.round(heroMuzzle.y) - 2, 5, 5);
      ctx.fillStyle = '#22d3ee';
      ctx.fillRect(Math.round(heroMuzzle.x) - 1, Math.round(heroMuzzle.y) - 1, 3, 3);
      ctx.restore();
    }

    ctx.restore(); // end arena clip
    this.renderConduitOverloadColumns(ctx);
    // Stasis release rings, hairline cracks, shatter shards, enemy violet-white flashes, and 1-frame Descent Lift drop flash
    this.renderStasisReleaseEffects(ctx);
    this.renderDescentDropFlash(ctx);

    ctx.restore(); // end world camera transform

    // Orphaned Stabilizer lead / freeze / veil dissolve / clock ring / frozen overlay
    this.renderStasisFreezeOverlay(ctx);

    // Sector 1 Purge Active border tint, room transition wipe, and 2x2 minimap
    if (this.sectorMap && this.phase === 'playing') {
      this.renderSectorPurgeAndTransition(ctx);
      this.renderSectorMinimap(ctx);
    }

    // Full-screen flash on Super or player hit (strictly suppressed for The Glitch and The Compiler)
    if (this.screenFlash > 0.01 && this.classId !== 'glitch' && this.classId !== 'compiler') {
      const reducedMotion = this.arenaRenderer.getReducedMotion();
      const isGoldFlash = this.screenFlashColor.startsWith('rgba(253, 230, 138');
      ctx.save();
      ctx.globalAlpha =
        reducedMotion && isGoldFlash ? 0.2 : this.screenFlash * 0.34;
      ctx.fillStyle = this.screenFlashColor;
      ctx.fillRect(-30, -30, this.viewW + 60, this.viewH + 60);
      ctx.restore();
    }

    // One-frame inverted cyan/ivory 2x2 dither flash at freeze end
    if (this.stasisFlashFrames > 0) {
      this.stasisFlashFrames -= 1;
      const cell = 4;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.globalAlpha = 0.72;
      for (let py = 0; py < this.viewH; py += cell) {
        for (let px = 0; px < this.viewW; px += cell) {
          const even = (((px / cell) | 0) + ((py / cell) | 0)) & 1;
          ctx.fillStyle = even === 0 ? '#3FE0E0' : '#ECE6D4';
          ctx.fillRect(px, py, cell, cell);
        }
      }
      ctx.restore();
    }

    if (this.tutorialToHubFadePhase === 'out' && this.tutorialToHubFadeAlpha > 0) {
      ctx.save();
      ctx.globalAlpha = this.tutorialToHubFadeAlpha;
      ctx.fillStyle = '#05080f';
      ctx.fillRect(0, 0, this.viewW, this.viewH);
      ctx.restore();
    }

    ctx.restore();
  }

  private renderDescentDropFlash(ctx: CanvasRenderingContext2D): void {
    if (this.descentDropFlashFrames <= 0) return;
    this.descentDropFlashFrames -= 1;
    const x = Math.round(this.descentDropFlashX);
    const y = Math.round(this.descentDropFlashY);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#ECE6D4';
    ctx.fillRect(x - 16, this.arena.y, 32, Math.max(24, y - this.arena.y + 12));
    ctx.restore();
  }

  private renderStasisReleaseEffects(ctx: CanvasRenderingContext2D): void {
    const reducedMotion = this.arenaRenderer.getReducedMotion();
    const cell = 2;
    const bayer2x2 = (gx: number, gy: number): number => {
      const idx = (gy & 1) === 0 ? ((gx & 1) === 0 ? 0 : 2) : ((gx & 1) === 0 ? 3 : 1);
      return (idx + 0.5) / 4;
    };

    // Cyan stasis frost tint + 1px cyan outline + 3 tiny ivory ice-lattice sparkles for every frozen enemy/boss
    if (this.stasisEnemyFreezeTimers.size > 0 || this.stasisBossFreezeTimer > 0) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      const sparkleFrame = reducedMotion ? 0 : Math.floor(this.worldTime * 3) % 3;
      const sxOff = (sparkleFrame - 1) * 2;
      for (const e of this.enemies) {
        if (e.hp <= 0) continue;
        if ((this.stasisEnemyFreezeTimers.get(e.id) ?? 0) <= 0) continue;
        const ex = Math.round(e.x / 2) * 2;
        const ey = Math.round(e.y / 2) * 2;
        const er = Math.max(8, Math.round(e.radius / 2) * 2);
        ctx.fillStyle = '#3FE0E0';
        ctx.globalAlpha = 0.28;
        ctx.fillRect(ex - er, ey - er, er * 2, er * 2);
        ctx.globalAlpha = 0.95;
        drawPixelArcDots(ctx, ex, ey, er + 2, 0, Math.PI * 2, 4, 2);
        ctx.fillStyle = '#ECE6D4';
        ctx.fillRect(ex - er + 2 + sxOff, ey - er - 2, 2, 2);
        ctx.fillRect(ex + er - 2, ey - 2 - sxOff, 2, 2);
        ctx.fillRect(ex + sxOff, ey + er, 2, 2);
      }
      if (this.boss && this.boss.hp > 0 && this.stasisBossFreezeTimer > 0) {
        const bx = Math.round(this.boss.x / 2) * 2;
        const by = Math.round(this.boss.y / 2) * 2;
        const br = Math.max(18, Math.round(this.boss.radius / 2) * 2);
        ctx.fillStyle = '#3FE0E0';
        ctx.globalAlpha = 0.24;
        ctx.fillRect(bx - br, by - br, br * 2, br * 2);
        ctx.globalAlpha = 0.95;
        drawPixelArcDots(ctx, bx, by, br + 2, 0, Math.PI * 2, 6, 2);
        ctx.fillStyle = '#ECE6D4';
        ctx.fillRect(bx - br + 4 + sxOff, by - br - 2, 2, 2);
        ctx.fillRect(bx + br - 2, by - 2 - sxOff, 2, 2);
        ctx.fillRect(bx + sxOff, by + br, 2, 2);
      }
      ctx.restore();
    }

    // Briefly hanging frozen enemy projectiles during Emergency Override dissolve (shatter after freezeSec)
    if (this.stasisFrozenProjTimer > 0 && this.stasisFrozenProjectiles.length > 0) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.globalAlpha = 1;
      for (const fp of this.stasisFrozenProjectiles) {
        const px = Math.round(fp.x / 2) * 2;
        const py = Math.round(fp.y / 2) * 2;
        ctx.fillStyle = '#3FE0E0';
        ctx.fillRect(px - 4, py - 4, 8, 8);
        ctx.fillStyle = '#0B1020';
        ctx.fillRect(px - 2, py - 2, 4, 4);
        ctx.fillStyle = '#ECE6D4';
        ctx.fillRect(px - 1, py - 1, 2, 2);
      }
      ctx.restore();
    }

    // Violet-white enemy hit/thaw flashes
    if (this.stasisEnemyFlashTimers.size > 0) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      for (const e of this.enemies) {
        const left = this.stasisEnemyFlashTimers.get(e.id);
        if (!left || left <= 0 || e.hp <= 0) continue;
        const r = Math.max(6, Math.round(e.radius / 2) * 2);
        const ex = Math.round(e.x / 2) * 2;
        const ey = Math.round(e.y / 2) * 2;
        ctx.globalAlpha = left > 0.07 ? 0.85 : 0.45;
        ctx.fillStyle = left > 0.07 ? '#ECE6D4' : '#C4B5FD';
        ctx.fillRect(ex - r, ey - r, r * 2, r * 2);
      }
      ctx.restore();
    }

    // Shattered enemy projectile pixel shards
    if (this.stasisShatterShards.length > 0) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      for (const sh of this.stasisShatterShards) {
        const a = Math.max(0, sh.life / sh.maxLife);
        ctx.globalAlpha = a >= 0.5 ? 0.95 : 0.55;
        ctx.fillStyle = '#0B1020';
        const sx = Math.round(sh.x / 2) * 2;
        const sy = Math.round(sh.y / 2) * 2;
        ctx.fillRect(sx - 1, sy - 1, 4, 4);
        ctx.fillStyle = sh.color;
        ctx.fillRect(sx, sy, 2, 2);
      }
      ctx.restore();
    }

    // Release rings (thick 6px nested violet outer + cyan inner + dither trail + 8 radial ivory cracks)
    if (this.stasisRings.length > 0) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      for (const r of this.stasisRings) {
        const cx = Math.round(r.x);
        const cy = Math.round(r.y);
        const t = Math.min(1, r.elapsed / Math.max(0.01, r.duration));
        const eased = reducedMotion ? 1 : 1 - Math.pow(1 - t, 3);
        const ringR = Math.round(r.maxRadius * (reducedMotion ? 1 : Math.max(0.08, eased)));

        if (r.elapsed <= r.duration) {
          if (reducedMotion) {
            // Single static ring, no cracks
            ctx.globalAlpha = 0.88;
            ctx.fillStyle = r.isCheatDeath ? '#C4B5FD' : '#3FE0E0';
            drawPixelArcDots(ctx, cx, cy, ringR, 0, Math.PI * 2, 6, 4);
          } else {
            const outerR = ringR + 2;
            const innerR = Math.max(0, ringR - 6);
            const trailR = Math.max(0, innerR - 8);
            const outerR2 = outerR * outerR;
            const innerR2 = innerR * innerR;
            const midR2 = (ringR - 3) * (ringR - 3);
            const trailR2 = trailR * trailR;
            const minY = Math.floor((cy - outerR) / cell) * cell;
            const maxY = Math.ceil((cy + outerR) / cell) * cell;
            const alpha = t < 0.7 ? 0.92 : 0.56;
            ctx.globalAlpha = alpha;
            for (let py = minY; py <= maxY; py += cell) {
              const dy = py + 1 - cy;
              const dy2 = dy * dy;
              if (dy2 > outerR2) continue;
              const xOut = Math.sqrt(outerR2 - dy2);
              const xIn = trailR2 > dy2 ? Math.sqrt(trailR2 - dy2) : -1;
              const drawSpan = (sx: number, ex: number) => {
                const lx = Math.floor(sx / cell) * cell;
                const rx = Math.ceil(ex / cell) * cell;
                for (let px = lx; px <= rx; px += cell) {
                  const dx = px + 1 - cx;
                  const d2 = dx * dx + dy2;
                  if (d2 > outerR2 || d2 < trailR2) continue;
                  if (d2 > ringR * ringR) {
                    ctx.fillStyle = '#0B1020';
                    ctx.fillRect(px, py, cell, cell);
                  } else if (d2 >= innerR2) {
                    ctx.fillStyle = d2 >= midR2 ? '#C4B5FD' : '#3FE0E0';
                    ctx.fillRect(px, py, cell, cell);
                  } else {
                    const dist = Math.sqrt(d2);
                    const frac = (dist - trailR) / Math.max(1, innerR - trailR);
                    if (bayer2x2(Math.floor(px / cell), Math.floor(py / cell)) < frac) {
                      ctx.fillStyle = '#C4B5FD';
                      ctx.fillRect(px, py, cell, cell);
                    }
                  }
                }
              };
              if (xIn < 0) drawSpan(cx - xOut, cx + xOut);
              else {
                drawSpan(cx - xOut, cx - xIn);
                drawSpan(cx + xIn, cx + xOut);
              }
            }
          }
        }

        // 8 radial pixel "hairline cracks" (2px, ivory) lingering 0.4s at edge on cheat-death
        if (r.isCheatDeath && !reducedMotion && r.cracksDuration > 0) {
          const crackAlpha =
            r.elapsed <= r.duration
              ? 0.9
              : Math.max(0, 1 - (r.elapsed - r.duration) / r.cracksDuration) >= 0.5
                ? 0.72
                : 0.36;
          ctx.globalAlpha = crackAlpha;
          const crackStart = Math.max(12, Math.round(ringR * 0.42));
          const crackEnd = Math.round(ringR);
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * Math.PI * 2 + 0.18;
            const ax = cx + Math.cos(a) * crackStart;
            const ay = cy + Math.sin(a) * crackStart;
            const bx = cx + Math.cos(a) * crackEnd;
            const by = cy + Math.sin(a) * crackEnd;
            ctx.fillStyle = '#0B1020';
            drawPixelLine(ctx, ax, ay, bx, by, 2);
            ctx.fillStyle = '#ECE6D4';
            drawPixelLine(ctx, ax, ay, bx, by, 2);
          }
        }
      }
      ctx.restore();
    }

    // "EMERGENCY OVERRIDE" + "TIME HELD" text (normal-speed play, drifts up 12px over 1.6s)
    if (this.stasisOverrideTextTimer > 0) {
      const progress = 1 - Math.max(0, this.stasisOverrideTextTimer / STASIS_FREEZE_TUNING.textSec);
      const tx = Math.round(this.stasisOverrideTextX);
      const ty = Math.round(this.stasisOverrideTextY - progress * 12);
      const alpha = progress < 0.75 ? 1 : progress < 0.9 ? 0.65 : 0.3;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '700 22px "Silkscreen", "DotGothic16", monospace';
      ctx.fillStyle = '#0B1020';
      ctx.fillText('EMERGENCY OVERRIDE', tx - 2, ty);
      ctx.fillText('EMERGENCY OVERRIDE', tx + 2, ty);
      ctx.fillText('EMERGENCY OVERRIDE', tx, ty - 2);
      ctx.fillText('EMERGENCY OVERRIDE', tx, ty + 2);
      ctx.fillStyle = '#ECE6D4';
      ctx.fillText('EMERGENCY OVERRIDE', tx, ty);

      ctx.font = '700 11px "Silkscreen", "DotGothic16", monospace';
      ctx.fillStyle = '#0B1020';
      ctx.fillText('TIME HELD', tx - 1, ty + 18);
      ctx.fillText('TIME HELD', tx + 1, ty + 18);
      ctx.fillText('TIME HELD', tx, ty + 17);
      ctx.fillText('TIME HELD', tx, ty + 19);
      ctx.fillStyle = '#C4B5FD';
      ctx.fillText('TIME HELD', tx, ty + 18);
      ctx.restore();
    }
  }

  private renderStasisFreezeOverlay(ctx: CanvasRenderingContext2D): void {
    const inLead = this.stasisLeadFramesLeft > 0;
    const inFreeze = this.stasisFreezeTimer > 0;
    const inDissolve = this.stasisVeilDissolveTimer > 0;
    const inSweep = this.stasisSweepAfterRelease > 0;
    if (!inLead && !inFreeze && !inDissolve && !inSweep) return;

    const reducedMotion = this.arenaRenderer.getReducedMotion();
    const cell = 2;
    const bayer2x2 = (gx: number, gy: number): number => {
      const idx = (gy & 1) === 0 ? ((gx & 1) === 0 ? 0 : 2) : ((gx & 1) === 0 ? 3 : 1);
      return (idx + 0.5) / 4;
    };

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    // 1. Flat 2x2 dither navy veil (~55% coverage during hold; dissolves in 3 stepped bands)
    if (inLead || inFreeze || inDissolve) {
      let thresh = 0.56;
      if (inDissolve && !reducedMotion) {
        const band = Math.min(
          2,
          Math.floor((1 - this.stasisVeilDissolveTimer / STASIS_FREEZE_TUNING.veilDissolveSec) * 3)
        );
        thresh = band === 0 ? 0.52 : band === 1 ? 0.34 : 0.16;
      }
      ctx.fillStyle = '#0B1020';
      ctx.globalAlpha = 0.88;
      const vw = Math.ceil(this.viewW);
      const vh = Math.ceil(this.viewH);
      for (let py = 0; py < vh; py += cell * 2) {
        for (let px = 0; px < vw; px += cell * 2) {
          if (bayer2x2(Math.floor(px / (cell * 2)), Math.floor(py / (cell * 2))) < thresh) {
            ctx.fillRect(px, py, cell * 2, cell * 2);
          }
        }
      }
      ctx.globalAlpha = 1;
    }

    // 2. Transform into world space to draw frozen actors, player ivory outline, and clock ring
    if (inLead || inFreeze || inSweep) {
      ctx.save();
      ctx.translate(-Math.round(this.camX), -Math.round(this.camY));

      if (inLead || inFreeze) {
        // Frozen enemies: cyan tint + 1px cyan outline + tiny static pixel ice-lattice sparkles
        const sparkleFrame = reducedMotion ? 0 : Math.floor(this.stasisFreezeElapsed * 3) % 3;
        for (const e of this.enemies) {
          if (e.hp <= 0) continue;
          const ex = Math.round(e.x / 2) * 2;
          const ey = Math.round(e.y / 2) * 2;
          const er = Math.max(8, Math.round(e.radius / 2) * 2);
          ctx.fillStyle = '#3FE0E0';
          ctx.globalAlpha = 0.28;
          ctx.fillRect(ex - er, ey - er, er * 2, er * 2);
          ctx.globalAlpha = 0.95;
          drawPixelArcDots(ctx, ex, ey, er + 2, 0, Math.PI * 2, 4, 2);
          // 3 tiny static pixel ice-lattice sparkles
          ctx.fillStyle = '#ECE6D4';
          const sx = (sparkleFrame - 1) * 2;
          ctx.fillRect(ex - er + 2 + sx, ey - er - 2, 2, 2);
          ctx.fillRect(ex + er - 2, ey - 2 - sx, 2, 2);
          ctx.fillRect(ex + sx, ey + er, 2, 2);
        }

        // Frozen enemy projectiles: cyan tint + 1px outline + static ice sparkle
        for (const fp of this.stasisFrozenProjectiles) {
          const px = Math.round(fp.x / 2) * 2;
          const py = Math.round(fp.y / 2) * 2;
          ctx.globalAlpha = 1;
          ctx.fillStyle = '#3FE0E0';
          ctx.fillRect(px - 4, py - 4, 8, 8);
          ctx.fillStyle = '#0B1020';
          ctx.fillRect(px - 2, py - 2, 4, 4);
          ctx.fillStyle = '#ECE6D4';
          ctx.fillRect(px - 1, py - 1, 2, 2);
        }

        // Player above the veil at full brightness + 1px ivory outline pass
        ctx.globalAlpha = 1;
        const plX = Math.round(this.player.x / 2) * 2;
        const plY = Math.round(this.player.y / 2) * 2;
        ctx.fillStyle = '#ECE6D4';
        drawPixelArcDots(ctx, plX, plY, this.player.radius + 4, 0, Math.PI * 2, 2, 2);
        this.renderPlayer(ctx);
      }

      // 3. Clock Ring: 12 cyan 4px tick marks around player + ivory sweep hand
      const cx = Math.round(this.player.x);
      const cy = Math.round(this.player.y);
      const ringR = Math.max(36, this.player.radius + 26);
      ctx.globalAlpha = inSweep ? 0.65 : 0.95;
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
        const x0 = Math.round(cx + Math.cos(a) * ringR);
        const y0 = Math.round(cy + Math.sin(a) * ringR);
        const x1 = Math.round(cx + Math.cos(a) * (ringR + 4));
        const y1 = Math.round(cy + Math.sin(a) * (ringR + 4));
        ctx.fillStyle = '#0B1020';
        drawPixelLine(ctx, x0, y0, x1, y1, 2);
        ctx.fillStyle = '#3FE0E0';
        drawPixelLine(ctx, x0, y0, x1, y1, 2);
      }

      if (!reducedMotion) {
        let handTick = 0;
        if (inFreeze) {
          const fFrac = Math.min(1, this.stasisFreezeElapsed / Math.max(0.01, STASIS_FREEZE_TUNING.freezeSec));
          handTick = Math.min(3, Math.floor(fFrac * 4)); // steps 12 -> 3
        } else if (inSweep) {
          const rFrac = Math.min(1, 1 - this.stasisSweepAfterRelease / Math.max(0.01, STASIS_FREEZE_TUNING.releaseSec));
          handTick = 3 + Math.min(9, Math.floor(rFrac * 9)); // finishes 3 -> 12
        }
        const ha = (handTick / 12) * Math.PI * 2 - Math.PI / 2;
        const hx = Math.round(cx + Math.cos(ha) * (ringR - 2));
        const hy = Math.round(cy + Math.sin(ha) * (ringR - 2));
        ctx.fillStyle = '#0B1020';
        drawPixelLine(ctx, cx, cy, hx, hy, 2);
        ctx.fillStyle = '#ECE6D4';
        drawPixelLine(ctx, cx, cy, hx, hy, 2);
      }

      ctx.restore();
    }

    ctx.restore();
  }


  private renderConduitArcPulseWaves(ctx: CanvasRenderingContext2D): void {
    if (this.conduitArcPulseWaves.length === 0) return;
    const reducedMotion = this.arenaRenderer.getReducedMotion();
    const cell = 2;

    const bayer2x2 = (gx: number, gy: number): number => {
      const idx = (gy & 1) === 0 ? ((gx & 1) === 0 ? 0 : 2) : ((gx & 1) === 0 ? 3 : 1);
      return (idx + 0.5) / 4;
    };

    const forEachAnnulusCell = (
      cx: number,
      cy: number,
      innerR: number,
      outerR: number,
      cb: (px: number, py: number, dist: number, gx: number, gy: number) => void
    ): void => {
      if (outerR <= 0) return;
      const minY = Math.floor((cy - outerR) / cell) * cell;
      const maxY = Math.ceil((cy + outerR) / cell) * cell;
      const outerR2 = outerR * outerR;
      const innerR2 = innerR > 0 ? innerR * innerR : -1;
      for (let py = minY; py <= maxY; py += cell) {
        const dy = py + 1 - cy;
        const dy2 = dy * dy;
        if (dy2 > outerR2) continue;
        const xOuter = Math.sqrt(outerR2 - dy2);
        const xInner = innerR2 >= 0 && dy2 < innerR2 ? Math.sqrt(innerR2 - dy2) : -1;
        const gy = Math.floor(py / cell);
        if (xInner < 0) {
          const minX = Math.floor((cx - xOuter) / cell) * cell;
          const maxX = Math.ceil((cx + xOuter) / cell) * cell;
          for (let px = minX; px <= maxX; px += cell) {
            const dx = px + 1 - cx;
            const d2 = dx * dx + dy2;
            if (d2 <= outerR2 && d2 >= innerR2) {
              cb(px, py, Math.sqrt(d2), Math.floor(px / cell), gy);
            }
          }
        } else {
          const lMinX = Math.floor((cx - xOuter) / cell) * cell;
          const lMaxX = Math.ceil((cx - xInner) / cell) * cell;
          for (let px = lMinX; px <= lMaxX; px += cell) {
            const dx = px + 1 - cx;
            const d2 = dx * dx + dy2;
            if (d2 <= outerR2 && d2 >= innerR2) {
              cb(px, py, Math.sqrt(d2), Math.floor(px / cell), gy);
            }
          }
          const rMinX = Math.floor((cx + xInner) / cell) * cell;
          const rMaxX = Math.ceil((cx + xOuter) / cell) * cell;
          for (let px = rMinX; px <= rMaxX; px += cell) {
            const dx = px + 1 - cx;
            const d2 = dx * dx + dy2;
            if (d2 <= outerR2 && d2 >= innerR2) {
              cb(px, py, Math.sqrt(d2), Math.floor(px / cell), gy);
            }
          }
        }
      }
    };

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    for (const w of this.conduitArcPulseWaves) {
      const cx = Math.round(w.x);
      const cy = Math.round(w.y);
      const ringColor = w.pips >= 3 ? '#fde68a' : '#38bdf8';

      // 1. Short-lived (0.5s) faint dithered ground scorch ring fading in 3 stepped bands
      if (w.elapsed < w.scorchDuration) {
        const band = Math.min(2, Math.floor((w.elapsed / w.scorchDuration) * 3));
        const bandThreshold = band === 0 ? 0.8 : band === 1 ? 0.5 : 0.25;
        const bandAlpha = band === 0 ? 0.42 : band === 1 ? 0.28 : 0.14;
        const scorchOuter = Math.round(w.maxRadius) + 2;
        const scorchInner = Math.max(0, Math.round(w.maxRadius) - 6);
        ctx.globalAlpha = bandAlpha;
        forEachAnnulusCell(cx, cy, scorchInner, scorchOuter, (px, py, dist, gx, gy) => {
          if (bayer2x2(gx, gy) >= bandThreshold) return;
          ctx.fillStyle = band === 0 && dist < scorchInner + 2 ? ringColor : '#0B1020';
          ctx.fillRect(px, py, cell, cell);
        });
      }

      // 2. Thick pixel-stepped expanding ring (4px, 6px at pip 3) with #0B1020 outer edge & 2x2 dither trail
      if (w.elapsed < w.duration) {
        const t = Math.min(1, w.elapsed / w.duration);
        const eased = reducedMotion ? 1 : 1 - Math.pow(1 - t, 3);
        const ringR = Math.round(w.maxRadius * (reducedMotion ? 1 : Math.max(0.08, eased)));
        const thickness = w.pips >= 3 ? 6 : 4;
        const trailWidth = reducedMotion ? 0 : w.pips >= 3 ? 12 : 8;
        const outerEdgeR = ringR + 2;
        const ringInnerR = Math.max(0, ringR - thickness);
        const trailInnerR = Math.max(0, ringInnerR - trailWidth);
        const baseAlpha = t < 0.72 ? 0.95 : 0.58;

        forEachAnnulusCell(cx, cy, trailInnerR, outerEdgeR, (px, py, dist, gx, gy) => {
          if (dist > ringR) {
            ctx.globalAlpha = baseAlpha;
            ctx.fillStyle = '#0B1020';
            ctx.fillRect(px, py, cell, cell);
          } else if (dist >= ringInnerR) {
            ctx.globalAlpha = baseAlpha;
            ctx.fillStyle = ringColor;
            ctx.fillRect(px, py, cell, cell);
          } else if (trailWidth > 0) {
            const trailFrac = (dist - trailInnerR) / trailWidth;
            if (bayer2x2(gx, gy) < trailFrac) {
              ctx.globalAlpha = baseAlpha * 0.72;
              ctx.fillStyle = ringColor;
              ctx.fillRect(px, py, cell, cell);
            }
          }
        });
      }
    }

    ctx.restore();
  }

  private renderConduitOverloadRings(ctx: CanvasRenderingContext2D): void {
    if (this.conduitOverloadRings.length === 0) return;
    const reducedMotion = this.arenaRenderer.getReducedMotion();
    const cell = 2;
    const bayer2x2 = (gx: number, gy: number): number => {
      const idx = (gy & 1) === 0 ? ((gx & 1) === 0 ? 0 : 2) : ((gx & 1) === 0 ? 3 : 1);
      return (idx + 0.5) / 4;
    };

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    for (const r of this.conduitOverloadRings) {
      const t = Math.min(1, r.elapsed / r.duration);
      const eased = reducedMotion ? 1 : 1 - Math.pow(1 - t, 3);
      const ringR = Math.round(r.maxRadius * (reducedMotion ? 1 : Math.max(0.05, eased)));
      const thickness = 4;
      const ditherTrail = reducedMotion ? 0 : 12;
      const outerR = ringR + 2;
      const innerR = Math.max(0, ringR - thickness);
      const trailInnerR = Math.max(0, innerR - ditherTrail);
      const alpha = t < 0.72 ? 0.9 : 0.52;
      const cx = Math.round(r.x);
      const cy = Math.round(r.y);

      const minY = Math.floor((cy - outerR) / cell) * cell;
      const maxY = Math.ceil((cy + outerR) / cell) * cell;
      const outerR2 = outerR * outerR;
      const trailInnerR2 = trailInnerR > 0 ? trailInnerR * trailInnerR : -1;

      for (let py = minY; py <= maxY; py += cell) {
        const dy = py + 1 - cy;
        const dy2 = dy * dy;
        if (dy2 > outerR2) continue;
        const xOuter = Math.sqrt(outerR2 - dy2);
        const xInner = trailInnerR2 >= 0 && dy2 < trailInnerR2 ? Math.sqrt(trailInnerR2 - dy2) : -1;
        const gy = Math.floor(py / cell);
        const drawSpan = (sx: number, ex: number): void => {
          const minX = Math.floor(sx / cell) * cell;
          const maxX = Math.ceil(ex / cell) * cell;
          for (let px = minX; px <= maxX; px += cell) {
            const dx = px + 1 - cx;
            const d2 = dx * dx + dy2;
            if (d2 > outerR2 || d2 < trailInnerR2) continue;
            const dist = Math.sqrt(d2);
            const gx = Math.floor(px / cell);
            if (dist > ringR) {
              ctx.globalAlpha = alpha;
              ctx.fillStyle = '#0B1020';
              ctx.fillRect(px, py, cell, cell);
            } else if (dist >= innerR) {
              // 2x2 dither edge along the brass ring
              if (bayer2x2(gx, gy) < (t < 0.65 ? 0.9 : 0.6)) {
                ctx.globalAlpha = alpha;
                ctx.fillStyle = '#fde68a';
                ctx.fillRect(px, py, cell, cell);
              }
            } else if (ditherTrail > 0) {
              const frac = (dist - trailInnerR) / ditherTrail;
              if (bayer2x2(gx, gy) < frac * 0.85) {
                ctx.globalAlpha = alpha * 0.68;
                ctx.fillStyle = '#f59e0b';
                ctx.fillRect(px, py, cell, cell);
              }
            }
          }
        };
        if (xInner < 0) {
          drawSpan(cx - xOuter, cx + xOuter);
        } else {
          drawSpan(cx - xOuter, cx - xInner);
          drawSpan(cx + xInner, cx + xOuter);
        }
      }
    }

    ctx.restore();
  }

  private renderConduitOverloadColumns(ctx: CanvasRenderingContext2D): void {
    if (this.conduitOverloadColumns.length === 0) return;
    const reducedMotion = this.arenaRenderer.getReducedMotion();
    const bayer2x2 = (gx: number, gy: number): number => {
      const idx = (gy & 1) === 0 ? ((gx & 1) === 0 ? 0 : 2) : ((gx & 1) === 0 ? 3 : 1);
      return (idx + 0.5) / 4;
    };

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    const topY = Math.round(this.arena.y - Math.max(240, this.viewH));

    for (const c of this.conduitOverloadColumns) {
      const frame = reducedMotion
        ? 0
        : Math.min(2, Math.floor((c.elapsed / c.duration) * 3));
      const cx = Math.round(c.x);
      const bottomY = Math.round(c.y + 4);
      if (bottomY <= topY) continue;

      if (frame === 0) {
        // 6px white core + 2px brass edge each side + 1px #0B1020 outline
        ctx.globalAlpha = reducedMotion ? 0.65 : 0.96;
        ctx.fillStyle = '#0B1020';
        ctx.fillRect(cx - 6, topY, 12, bottomY - topY);
        ctx.fillStyle = '#fde68a';
        ctx.fillRect(cx - 5, topY, 10, bottomY - topY);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(cx - 3, topY, 6, bottomY - topY);
      } else if (frame === 1) {
        // Stepped frame 2: slightly tighter shaft with ordered 2x2 dither breaks
        ctx.globalAlpha = 0.85;
        ctx.fillStyle = '#0B1020';
        ctx.fillRect(cx - 5, topY, 10, bottomY - topY);
        for (let py = topY; py < bottomY; py += 2) {
          const gy = Math.floor(py / 2);
          ctx.fillStyle = '#fde68a';
          if (bayer2x2(0, gy) < 0.78) ctx.fillRect(cx - 4, py, 2, 2);
          if (bayer2x2(1, gy) < 0.78) ctx.fillRect(cx + 2, py, 2, 2);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(cx - 2, py, 4, 2);
        }
      } else {
        // Stepped frame 3: sparse brass/white dither remnant
        ctx.globalAlpha = 0.55;
        for (let py = topY; py < bottomY; py += 2) {
          const gy = Math.floor(py / 2);
          if (bayer2x2(0, gy) < 0.5) {
            ctx.fillStyle = '#0B1020';
            ctx.fillRect(cx - 3, py, 6, 2);
            ctx.fillStyle = '#fde68a';
            ctx.fillRect(cx - 2, py, 4, 2);
          }
          if (bayer2x2(1, gy) < 0.35) {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(cx - 1, py, 2, 2);
          }
        }
      }
    }

    ctx.restore();
  }

  private getTotemWhiteFlashCanvas(src: HTMLCanvasElement): HTMLCanvasElement {
    const existing = this.totemFlashCache.get(src);
    if (existing) return existing;
    const off = document.createElement('canvas');
    off.width = src.width;
    off.height = src.height;
    const octx = off.getContext('2d');
    if (octx) {
      octx.drawImage(src, 0, 0);
      octx.globalCompositeOperation = 'source-in';
      octx.fillStyle = '#ffffff';
      octx.fillRect(0, 0, off.width, off.height);
    }
    this.totemFlashCache.set(src, off);
    return off;
  }

  private renderTotems(ctx: CanvasRenderingContext2D): void {
    const totemSprites = getTotemSpriteSet();
    const element: TotemElement = 'lightning';
    const conduitPalette = getClassElementalPalette('conduit');
    const sanctuaryMain = conduitPalette.sanctuary ?? '#fbbf24';
    const sanctuaryAlt = conduitPalette.sanctuaryAlt ?? '#f59e0b';
    const sanctuarySpark = conduitPalette.sanctuaryHighlight ?? '#fde68a';
    const sanctuaryRgb = conduitPalette.sanctuaryRgb ?? '251, 191, 36';
    const theme = {
      core: sanctuaryMain,
      rim: sanctuaryAlt,
      spark: sanctuarySpark,
      tether: sanctuaryMain,
      ringRgba: sanctuaryRgb,
      fillInner: 'rgba(251, 191, 36, 0.12)',
      fillMid: 'rgba(245, 158, 11, 0.04)',
    };

    const tetherSuppressed = this.isTotemHealSuppressed();
    const reducedMotion = this.arenaRenderer.getReducedMotion();
    let suppressedLabelDrawn = false;

    for (const t of this.totems) {
      const lifeRatio = Math.max(0, t.life / Math.max(0.01, t.maxLife));
      const age = Math.max(0, t.maxLife - t.life);
      const rad = this.stats.totemRadius;
      const resCharge = Math.max(0, Math.min(3, t.resonanceCharge ?? 0));
      const resRatio = resCharge / 3;
      const resPips = Math.floor(resCharge);

      // Grounded drop-in squash/settle + fast sprouting wire-root reveal (0..0.38s)
      const sprout = Math.min(1, age / 0.38);
      const dropEase = 1 - Math.pow(1 - Math.min(1, age / 0.2), 3);
      const impactPhase = Math.max(0, 1 - Math.abs(age - 0.14) / 0.14);
      const squashX = 1 + impactPhase * 0.14 + t.pulse * 0.04;
      const squashY = 1 / Math.sqrt(squashX);
      const dropOffsetY = (1 - dropEase) * -14;

      ctx.save();
      // Subtle sanctuary pixel field fill (flat inner halo + pixel-stepped border)
      ctx.fillStyle = `rgba(${theme.ringRgba}, ${(0.055 + t.pulse * 0.03 + resRatio * 0.03).toFixed(3)})`;
      const tile = 8;
      const rad2 = rad * rad;
      const startY = Math.floor((t.y - rad) / tile) * tile;
      const startX = Math.floor((t.x - rad) / tile) * tile;
      for (let gy = startY; gy <= t.y + rad; gy += tile) {
        const dy = gy + tile * 0.5 - t.y;
        const dy2 = dy * dy;
        if (dy2 > rad2) continue;
        const halfSpan = Math.sqrt(rad2 - dy2);
        const rx = Math.ceil((t.x - halfSpan) / tile) * tile;
        const rw = Math.floor((t.x + halfSpan) / tile) * tile - rx;
        if (rw > 0) ctx.fillRect(rx, gy, rw, tile);
      }

      // Crisp pixel-stepped dashed outer range ring (brightens clearly with Resonance Charge 1 -> 2 -> 3)
      const resRingColor =
        resPips >= 3
          ? `rgba(253, 230, 138, ${(0.58 + t.pulse * 0.22).toFixed(3)})`
          : resPips >= 1
          ? `rgba(125, 211, 252, ${(0.34 + t.pulse * 0.16 + resRatio * 0.24).toFixed(3)})`
          : `rgba(${theme.ringRgba}, ${(0.24 + t.pulse * 0.14).toFixed(3)})`;
      ctx.fillStyle = resRingColor;
      drawPixelArcDots(ctx, t.x, t.y, rad, 0, Math.PI * 2, 12, resPips >= 3 ? 3 : 2);

      // Brief crisp ring flash when pylon discharges on Dash Out or Super cast
      if ((t.dischargeFlash ?? 0) > 0.01) {
        this.arenaRenderer.renderTotemDischargeFlash(
          ctx,
          t.x,
          t.y,
          rad,
          t.dischargeFlash ?? 0,
          t.dischargeKind === 'super',
          this.worldTime
        );
      }

      // Twin-strand stepped pixel healing tether when player is inside sanctuary (thickens & brightens with Resonance Charge)
      const distToPlayer = Math.hypot(this.player.x - t.x, this.player.y - t.y);
      if (distToPlayer <= rad * 1.18 && this.player.hp < this.stats.maxHp) {
        const dx = this.player.x - t.x;
        const dy = this.player.y - t.y;
        const len = Math.max(1, distToPlayer);
        const nx = -dy / len;
        const ny = dx / len;
        const midX = (t.x + this.player.x) * 0.5;
        const midY = (t.y + this.player.y) * 0.5;
        const tetherAlphaScale = Math.min(1, Math.max(0.22, lifeRatio) * (1 + resRatio * 0.45));

        if (tetherSuppressed) {
          // Desaturated 2-px dithered tether with stepped <= 2 Hz pulse (static under reduced motion)
          const stepPhase = reducedMotion ? 0 : Math.floor(this.worldTime * 2);
          const wave = Math.sin((reducedMotion ? 0 : stepPhase * 0.5) * 3) * 3;
          ctx.fillStyle = '#94a3b8';
          ctx.globalAlpha = Math.min(0.62, 0.42 * tetherAlphaScale);
          drawPixelQuadCurve(
            ctx,
            t.x,
            t.y - 6,
            midX + nx * wave,
            midY + ny * wave,
            this.player.x,
            this.player.y,
            2,
            2,
            1,
            stepPhase
          );

          ctx.fillStyle = '#64748b';
          ctx.globalAlpha = Math.min(0.48, 0.32 * tetherAlphaScale);
          drawPixelQuadCurve(
            ctx,
            t.x,
            t.y - 6,
            midX - nx * wave * 0.8,
            midY - ny * wave * 0.8,
            this.player.x,
            this.player.y,
            2,
            2,
            1,
            stepPhase + 1
          );

          if (!suppressedLabelDrawn) {
            suppressedLabelDrawn = true;
            ctx.globalAlpha = 0.88;
            ctx.font = '700 9px "Silkscreen", "DotGothic16", monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            const lx = Math.round(midX);
            const ly = Math.round(midY - 12);
            ctx.fillStyle = 'rgba(4, 6, 14, 0.85)';
            ctx.fillText('SUPPRESSED', lx + 1, ly + 1);
            ctx.fillStyle = '#cbd5e1';
            ctx.fillText('SUPPRESSED', lx, ly);
          }
          ctx.globalAlpha = 1;
        } else {
          const wave = Math.sin(this.worldTime * 8) * 5;
          const tetherSz = resPips >= 3 ? 4 : resPips >= 2 ? 3 : 2;

          ctx.fillStyle = resPips >= 3 ? '#7dd3fc' : theme.tether;
          ctx.globalAlpha = Math.min(0.95, 0.56 * tetherAlphaScale + resRatio * 0.22);
          drawPixelQuadCurve(
            ctx,
            t.x,
            t.y - 6,
            midX + nx * wave,
            midY + ny * wave,
            this.player.x,
            this.player.y,
            tetherSz,
            4,
            2,
            this.worldTime * 18
          );

          ctx.fillStyle = resPips >= 3 ? '#fde68a' : theme.spark;
          ctx.globalAlpha = Math.min(0.95, 0.48 * tetherAlphaScale + resRatio * 0.22);
          drawPixelQuadCurve(
            ctx,
            t.x,
            t.y - 6,
            midX - nx * wave * 0.85,
            midY - ny * wave * 0.85,
            this.player.x,
            this.player.y,
            Math.max(2, tetherSz - 1),
            6,
            2,
            -this.worldTime * 24
          );
          ctx.globalAlpha = 1;
        }
      }

      // Soft ground contact shadow anchored directly beneath the rooted crystal
      ctx.fillStyle = 'rgba(2, 6, 23, 0.58)';
      ctx.beginPath();
      ctx.ellipse(
        Math.round(t.x),
        Math.round(t.y + 9),
        17 * Math.max(0.55, dropEase),
        6.2 * Math.max(0.55, dropEase),
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();

      // Remaining duration pixel arc around totem base
      ctx.fillStyle = theme.core;
      drawPixelArcDots(
        ctx,
        t.x,
        t.y + 4,
        23,
        -Math.PI / 2,
        -Math.PI / 2 + Math.PI * 2 * lifeRatio,
        4.5,
        2
      );

      // Conduit Resonance Charge pips (0..3) around the pylon base
      if (this.classId === 'conduit' || resCharge > 0.05) {
        const pipStartX = Math.round(t.x) - 10;
        const pipY = Math.round(t.y + 18);
        for (let p = 0; p < 3; p++) {
          const px = pipStartX + p * 8;
          ctx.fillStyle = '#0b1020';
          ctx.fillRect(px - 1, pipY - 1, 6, 6);
          if (p < resPips) {
            ctx.fillStyle = resPips >= 3 ? '#fde68a' : '#38bdf8';
            ctx.fillRect(px, pipY, 4, 4);
            ctx.fillStyle = '#e0f2fe';
            ctx.fillRect(px, pipY, 2, 2);
          } else if (p === resPips && resCharge > p + 0.08) {
            ctx.fillStyle = 'rgba(56, 189, 248, 0.42)';
            ctx.fillRect(px, pipY, 4, 4);
          } else {
            ctx.fillStyle = '#1e293b';
            ctx.fillRect(px, pipY, 4, 4);
          }
        }
      }

      // Deterministic pixel-stepped floor-root wires sprouting outward on drop
      const rootCount = 7;
      const seedBase = Math.sin(t.x * 0.137 + t.y * 0.091) * 43758.5453;
      for (let i = 0; i < rootCount; i++) {
        const hashA = Math.sin(seedBase + i * 19.31) * 0.5 + 0.5;
        const hashB = Math.sin(seedBase + i * 47.73) * 0.5 + 0.5;
        const stagger = i * 0.045;
        const rawProg = Math.max(0, Math.min(1, (sprout - stagger) / 0.68));
        if (rawProg <= 0.01) continue;
        const grow = 1 - Math.pow(1 - rawProg, 3);

        const baseAngle = (i / rootCount) * Math.PI * 2 + (hashA - 0.5) * 0.55;
        const reach = (16 + hashB * 13) * grow;
        const sx = t.x + Math.cos(baseAngle) * 5;
        const sy = t.y + 7 + Math.sin(baseAngle) * 2.4;
        const bend = (hashA > 0.5 ? 1 : -1) * (5 + hashB * 6);
        const ex = t.x + Math.cos(baseAngle) * reach;
        const ey = t.y + 8 + Math.sin(baseAngle) * (reach * 0.42);
        const cx = (sx + ex) * 0.5 - Math.sin(baseAngle) * bend;
        const cy = (sy + ey) * 0.5 - 2.5;

        // Crisp dark #0B1020 pixel outline
        ctx.fillStyle = '#0b1020';
        drawPixelQuadCurve(ctx, sx, sy, cx, cy, ex, ey, 4);

        // Braided wire core pixels
        ctx.fillStyle = i % 3 === 0 ? '#6e5c42' : '#334155';
        drawPixelQuadCurve(ctx, sx, sy, cx, cy, ex, ey, 2);

        // Live-circuit filament pulse pixels along rooted wire
        if (rawProg > 0.55) {
          ctx.fillStyle = theme.core;
          ctx.globalAlpha = 0.35 + t.pulse * 0.45;
          drawPixelQuadCurve(ctx, sx, sy, cx, cy, ex, ey, 2, 5, 1, this.worldTime * 10 + i);
          ctx.globalAlpha = 1;
        }

        // Square pixel grounding spark where growing wire anchors into deck
        if (rawProg > 0.15 && rawProg < 0.98) {
          ctx.fillStyle = theme.spark;
          ctx.globalAlpha = 1 - rawProg * 0.65;
          ctx.fillRect(Math.round(ex / 2) * 2 - 2, Math.round(ey / 2) * 2 - 2, 4, 4);
          ctx.globalAlpha = 1;
        }
      }

      // Stepped pixel radial pulse ring on totem tick
      if (t.pulse > 0.04) {
        ctx.fillStyle = theme.rim;
        ctx.globalAlpha = t.pulse * 0.68;
        drawPixelArcDots(ctx, t.x, t.y + 2, 18 + (1 - t.pulse) * 20, 0, Math.PI * 2, 6, 2);
        ctx.globalAlpha = 1;
      }

      const variantFrames = totemSprites.variants?.[element];
      if (totemSprites.ready && variantFrames) {
        const isPulsing = t.pulse > 0.72;
        const activeFrame = isPulsing ? variantFrames.pulse : variantFrames.idle;
        const scale = TOTEM_PIXEL_SCALE;
        const drawW = activeFrame.width * scale;
        const drawH = activeFrame.height * scale;
        const drawX = -Math.round(drawW * 0.5);
        // Ground the tangled wire roots squarely inside the floor contact shadow
        const drawY = -Math.round(drawH * 0.84);

        ctx.save();
        ctx.translate(Math.round(t.x), Math.round(t.y + 10 + dropOffsetY));
        ctx.imageSmoothingEnabled = false;
        ctx.shadowBlur = 0;
        ctx.drawImage(activeFrame, drawX, drawY, drawW, drawH);
        // Solid white flash for 0.2s on Resonance Overload super discharge (1.0 -> 0.44 at 2.8/s)
        if (t.dischargeKind === 'super' && (t.dischargeFlash ?? 0) > 0.44) {
          ctx.globalAlpha = reducedMotion ? 0.65 : 0.92;
          const flashCanvas = this.getTotemWhiteFlashCanvas(activeFrame);
          ctx.drawImage(flashCanvas, drawX, drawY, drawW, drawH);
          ctx.globalAlpha = 1;
        }
        ctx.restore();
      } else {
        // Matched pixel-art crystal fallback (no smooth polygons)
        ctx.save();
        ctx.translate(Math.round(t.x), Math.round(t.y + 10 + dropOffsetY));
        ctx.fillStyle = '#0b1020';
        ctx.fillRect(-10, -28, 20, 26);
        ctx.fillRect(-6, -34, 12, 8);
        ctx.fillStyle = theme.core;
        ctx.fillRect(-8, -26, 16, 22);
        ctx.fillRect(-4, -32, 8, 8);
        ctx.fillStyle = theme.spark;
        ctx.fillRect(-4, -22, 6, 10);
        ctx.fillRect(-2, -28, 4, 6);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-2, -24, 2, 6);
        ctx.restore();
      }

      ctx.restore();
    }
  }

  private renderShards(ctx: CanvasRenderingContext2D): void {
    if (this.shardDrops.length === 0) return;
    const frames = getFxSprites().shardCrystal;
    const reducedMotion = this.arenaRenderer.getReducedMotion();
    const cell = 2;
    const bayer2x2 = (gx: number, gy: number): number => {
      const idx = (gy & 1) === 0 ? ((gx & 1) === 0 ? 0 : 2) : ((gx & 1) === 0 ? 3 : 1);
      return (idx + 0.5) / 4;
    };
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.shadowBlur = 0;

    for (const s of this.shardDrops) {
      const sx = Math.round(s.x / 2) * 2;
      const baseY = Math.round(s.y / 2) * 2;
      const z = s.isChestDrop ? Math.max(0, s.z ?? 0) : 0;
      const zOff = Math.round(z / 2) * 2;
      const airborne = zOff > 0;
      const bobY = airborne ? 0 : Math.round((Math.sin(s.bob) * 2.5) / 2) * 2;
      const py = baseY - zOff + bobY;

      // Short 3-step dither trail during magnet phase (chest orbs only, no trail on reduced motion)
      if (!reducedMotion && s.isChestDrop && s.magnetized) {
        const spd = Math.hypot(s.vx, s.vy);
        if (spd > 28) {
          const ux = s.vx / spd;
          const uy = s.vy / spd;
          const trailColor = s.kind === 'hp' ? '#4ade80' : '#2dd4bf';
          for (let k = 1; k <= 3; k++) {
            const tx = Math.round((sx - ux * (k * 8)) / cell) * cell;
            const ty = Math.round((py - uy * (k * 8)) / cell) * cell;
            const minO = k === 1 ? -1 : 0;
            const maxO = 1;
            const density = k === 1 ? 0.76 : k === 2 ? 0.52 : 0.28;
            ctx.globalAlpha = k === 1 ? 0.78 : k === 2 ? 0.52 : 0.28;
            ctx.fillStyle = trailColor;
            for (let oy = minO; oy <= maxO; oy++) {
              for (let ox = minO; ox <= maxO; ox++) {
                const px = tx + ox * cell;
                const ppy = ty + oy * cell;
                if (bayer2x2(Math.floor(px / cell), Math.floor(ppy / cell)) < density) {
                  ctx.fillRect(px, ppy, cell, cell);
                }
              }
            }
          }
          ctx.globalAlpha = 1;
        }
      }

      if (s.kind === 'hp') {
        if (s.isChestDrop) {
          // 1px-high dithered ground shadow that shrinks as z grows
          const shadowW = Math.max(4, Math.round(12 - Math.min(36, z) * 0.22));
          const left = sx - Math.floor(shadowW * 0.5);
          ctx.fillStyle = 'rgba(2, 6, 18, 0.55)';
          for (let dx = 0; dx < shadowW; dx += 2) {
            ctx.fillRect(left + dx, baseY + 7, 1, 1);
          }
        } else {
          ctx.fillStyle = 'rgba(2, 6, 18, 0.45)';
          ctx.fillRect(sx - 5, baseY + 7, 10, 2);
        }
        ctx.fillStyle = '#064e3b';
        ctx.fillRect(sx - 6, py - 6, 12, 12);
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(sx - 4, py - 4, 8, 8);
        ctx.fillStyle = '#dcfce7';
        ctx.fillRect(sx - 1, py - 3, 2, 6);
        ctx.fillRect(sx - 3, py - 1, 6, 2);
      } else {
        const frameIdx = Math.floor(this.worldTime * 4 + s.bob) & 1;
        const spr = frames[frameIdx];
        const dw = spr.width * FX_PIXEL_SCALE;
        const dh = spr.height * FX_PIXEL_SCALE;

        if (s.isChestDrop) {
          // 1px-high dithered ground shadow that shrinks as z grows
          const shadowW = Math.max(4, Math.round(12 - Math.min(36, z) * 0.22));
          const left = sx - Math.floor(shadowW * 0.5);
          ctx.fillStyle = 'rgba(2, 6, 18, 0.55)';
          for (let dx = 0; dx < shadowW; dx += 2) {
            ctx.fillRect(left + dx, baseY + 8, 1, 1);
          }
        } else {
          // Subtle snapped contact shadow beneath crystal
          ctx.fillStyle = 'rgba(2, 6, 18, 0.45)';
          ctx.fillRect(sx - 6, baseY + 8, 12, 2);
        }

        ctx.drawImage(spr, sx - Math.round(dw * 0.5), py - Math.round(dh * 0.5), dw, dh);
      }

      // 2-frame pixel sparkle on bounce (1-frame static sparkle under reduced motion)
      if ((s.sparkleTimer ?? 0) > 0) {
        const sparkleColor = s.kind === 'hp' ? '#dcfce7' : '#99f6e4';
        const frame = reducedMotion ? 0 : (s.sparkleTimer ?? 0) > 0.06 ? 0 : 1;
        ctx.fillStyle = '#0B1020';
        ctx.fillRect(sx - 1, py - 1, 4, 4);
        ctx.fillStyle = sparkleColor;
        if (frame === 0) {
          ctx.fillRect(sx - 6, py, 2, 2);
          ctx.fillRect(sx + 6, py, 2, 2);
          ctx.fillRect(sx, py - 6, 2, 2);
          ctx.fillRect(sx, py + 6, 2, 2);
        } else {
          ctx.fillRect(sx - 4, py - 4, 2, 2);
          ctx.fillRect(sx + 4, py - 4, 2, 2);
          ctx.fillRect(sx - 4, py + 4, 2, 2);
          ctx.fillRect(sx + 4, py + 4, 2, 2);
        }
      }
    }
    ctx.restore();
  }

  private getEnemyViewAndFlip(e: Enemy): { view: EnemyView; flipX: 1 | -1 } {
    if (e.kind === 'mite') {
      return { view: 'front', flipX: 1 };
    }

    let vx = e.vx;
    let vy = e.vy;
    if (Math.hypot(vx, vy) <= 4) {
      vx = this.player.x - e.x;
      vy = this.player.y - e.y;
    }

    let view: EnemyView;
    let flipX: 1 | -1 = 1;
    if (Math.abs(vy) > Math.abs(vx) * 1.15) {
      view = vy < 0 ? 'back' : 'front';
    } else {
      view = 'side';
      flipX = vx < 0 ? -1 : 1;
    }

    // Oculus Sentry has front & side charge/fire poses: turn lens toward player if strafing upward
    if (e.kind === 'wisp' && (e.telegraph > 0 || (e.fireAnimTimer ?? 0) > 0) && view === 'back') {
      const pdx = this.player.x - e.x;
      const pdy = this.player.y - e.y;
      if (pdy > Math.abs(pdx) * 0.85) {
        view = 'front';
        flipX = 1;
      } else {
        view = 'side';
        flipX = pdx < 0 ? -1 : 1;
      }
    }

    return { view, flipX };
  }

  private getEnemyAnimPhase(e: Enemy): number {
    if (typeof e.animPhase === 'number') return e.animPhase;
    return ((e.id * 0.6180339887) % 1 + 1) % 1;
  }

  private selectEnemyFrame(e: Enemy, view: EnemyView): EnemyFrameBundle | null {
    const sprites = getEnemySprites();
    const phase = this.getEnemyAnimPhase(e);

    if (e.kind === 'mite') {
      if (!sprites.mite.ready || sprites.mite.hover.length === 0) return null;
      const idx = Math.floor((this.worldTime + phase * 0.67) * 6) % sprites.mite.hover.length;
      return sprites.mite.hover[idx];
    }

    if (e.kind === 'wisp') {
      if (!sprites.wisp.ready) return null;
      const aimView: 'front' | 'side' = view === 'side' ? 'side' : 'front';
      if ((e.fireAnimTimer ?? 0) > 0) {
        return sprites.wisp.fire[aimView];
      }
      if (e.telegraph > 0) {
        const chargeFrames = sprites.wisp.charge[aimView];
        const idx = Math.min(chargeFrames.length - 1, Math.floor(e.telegraph * chargeFrames.length));
        return chargeFrames[idx];
      }
      const hoverFrames = sprites.wisp.hover[view];
      const idx = Math.floor((this.worldTime + phase * 0.34) * 6) % hoverFrames.length;
      return hoverFrames[idx];
    }

    // 'brute' = Hull-Warden (walk cycle driven by distance travelled)
    if (!sprites.brute.ready) return null;
    const walkFrames = sprites.brute.walk[view];
    const strideStep = ((e.walkDist ?? 0) / 12) + phase * walkFrames.length;
    const idx = Math.floor(strideStep) % walkFrames.length;
    return walkFrames[idx];
  }

  private renderDyingEnemy(ctx: CanvasRenderingContext2D, d: DyingEnemyFx): void {
    const sprites = getEnemySprites();
    const isBrute = d.kind === 'brute';
    const ready = isBrute ? sprites.brute.ready : sprites.mite.ready;
    const frames = isBrute ? sprites.brute.dying : sprites.mite.dying;
    if (!ready || frames.length === 0) return;

    const idx = Math.min(
      frames.length - 1,
      Math.floor((d.elapsed / Math.max(0.01, d.duration)) * frames.length)
    );
    const frame = frames[idx];
    const scale = ENEMY_PIXEL_SCALE;
    const drawW = frame.sprite.width * scale;
    const drawH = frame.sprite.height * scale;
    const drawX = -Math.round(drawW * 0.5);
    const drawY = isBrute ? -34 : -Math.round(drawH * 0.5);

    ctx.save();
    ctx.translate(Math.round(d.x), Math.round(d.y));
    ctx.imageSmoothingEnabled = false;
    ctx.shadowBlur = 0;
    ctx.drawImage(frame.sprite, drawX, drawY, drawW, drawH);
    ctx.restore();
  }

  private renderActorsYSorted(ctx: CanvasRenderingContext2D): void {
    type DrawItem =
      | { sortY: number; type: 'player' }
      | { sortY: number; type: 'enemy'; enemy: Enemy }
      | { sortY: number; type: 'dying'; dying: DyingEnemyFx };

    const items: DrawItem[] = [{ sortY: this.player.y, type: 'player' }];
    for (const e of this.enemies) {
      items.push({ sortY: e.y, type: 'enemy', enemy: e });
    }
    for (const d of this.dyingEnemyFx) {
      items.push({ sortY: d.y, type: 'dying', dying: d });
    }

    items.sort((a, b) => a.sortY - b.sortY);

    for (const item of items) {
      if (item.type === 'player') {
        this.renderOrbitingShields(ctx);
        this.renderPlayer(ctx);
      } else if (item.type === 'dying') {
        this.renderDyingEnemy(ctx, item.dying);
      } else {
        this.renderSingleEnemy(ctx, item.enemy);
      }
    }
  }

  private renderSingleEnemy(ctx: CanvasRenderingContext2D, e: Enemy): void {
    ctx.save();
    ctx.translate(e.x, e.y);

    // 0.6s glowing red floor telegraph before newly spawned enemy becomes solid
    if ((e.spawnDelay ?? 0) > 0) {
      const maxDelay = Math.max(0.01, e.spawnDelayMax ?? SECTOR_SPAWN_TELEGRAPH_SEC);
      const prog = 1 - Math.max(0, e.spawnDelay ?? 0) / maxDelay;
      const outerR = e.radius + 20 * (1 - prog) + 4;
      const innerR = Math.max(3, e.radius * (0.3 + 0.7 * prog));

      ctx.fillStyle = `rgba(244, 63, 94, ${0.14 + prog * 0.24})`;
      ctx.beginPath();
      ctx.arc(0, 0, innerR, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = `rgba(255, 59, 92, ${0.55 + prog * 0.45})`;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, outerR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = `rgba(253, 164, 175, ${0.4 + prog * 0.5})`;
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, e.radius + 2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.restore();
      return;
    }

    // Bright hot telegraph ring for Oculus Sentry about to fire (fixed red across factions)
    if (e.telegraph > 0) {
      ctx.strokeStyle = `rgba(${FIXED_COMBAT_COLORS.enemyTelegraphRgb}, ${0.5 + e.telegraph * 0.5})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, e.radius + 14 - e.telegraph * 8, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Stun electric halo (cool cyan)
    if (e.stunTimer > 0) {
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, e.radius + 7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    const { view, flipX } = this.getEnemyViewAndFlip(e);
    const frame = this.selectEnemyFrame(e, view);

    if (frame) {
      const scale = ENEMY_PIXEL_SCALE;
      const drawW = frame.sprite.width * scale;
      const drawH = frame.sprite.height * scale;
      const drawX = -Math.round(drawW * 0.5);
      const drawY = e.kind === 'brute' ? -34 : -Math.round(drawH * 0.5);

      // Subtle grounded contact shadow under pixel enemies (detached lower/smaller/fainter under Low-Gravity)
      const enemyShadowDrop = getLowGravityShadowDropPx(
        this.isLowGravityVisualActive(),
        this.arenaRenderer.getReducedMotion()
      );
      const enemyShadowScale = enemyShadowDrop > 0 ? 0.78 : 1;
      ctx.fillStyle = enemyShadowDrop > 0 ? 'rgba(11, 16, 32, 0.25)' : 'rgba(2, 6, 18, 0.44)';
      ctx.beginPath();
      ctx.ellipse(
        0,
        (e.kind === 'brute' ? 23 : e.kind === 'wisp' ? 16 : 13) + enemyShadowDrop,
        (e.kind === 'brute' ? 20 : e.kind === 'wisp' ? 12 : 9) * enemyShadowScale,
        (e.kind === 'brute' ? 6.5 : 4.2) * enemyShadowScale,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();

      const slowActive =
        (e.slowFxTimer ?? 0) > 0 || this.getStormSpikeSlowMult(e.x, e.y, e.radius) < 1.0;
      const bleedActive = (e.bleedFxTimer ?? 0) > 0;
      const crashActive = (e.crashFxTimer ?? 0) > 0;
      const corruptFlashActive = (e.corruptHitFlashTimer ?? 0) > 0;
      if (slowActive || bleedActive || crashActive || corruptFlashActive) {
        this.glitchEnemyVisuals.push({
          x: e.x,
          y: e.y,
          radius: e.radius,
          slowActive,
          bleedActive,
          crashActive,
          corruptFlashActive,
          sprite: frame.sprite,
          crashedSprite: crashActive ? getGlitchCrashedEnemyCanvas(frame.sprite) : null,
          flashSprite: corruptFlashActive ? getGlitchFlashEnemyCanvas(frame.sprite) : null,
          drawX,
          drawY,
          flipX,
          seed: e.id,
        });
      }

      if (!crashActive && !corruptFlashActive) {
        ctx.save();
        ctx.translate(Math.round(e.x) - e.x, Math.round(e.y) - e.y);
        if (flipX === -1) {
          ctx.scale(-1, 1);
        }
        ctx.imageSmoothingEnabled = false;
        ctx.shadowBlur = 0;

        // 1px hot-red (#FF3B5C) silhouette rim for high-contrast threat readability on all floors
        ctx.drawImage(frame.rim, drawX - 1, drawY - 1);
        ctx.drawImage(frame.sprite, drawX, drawY, drawW, drawH);

        // Solid white silhouette flash generated from the sprite's alpha
        if (e.hitFlash > 0) {
          ctx.globalAlpha = Math.min(0.92, e.hitFlash);
          ctx.drawImage(frame.flash, drawX, drawY, drawW, drawH);
          ctx.globalAlpha = 1;
        }
        ctx.restore();
      }
    } else {
      // Geometric polygon fallback while sprites load or if a sheet fails
      const isCorruptFlash = (e.corruptHitFlashTimer ?? 0) > 0;
      const isFlashing = e.hitFlash > 0.25 || isCorruptFlash;
      const outlineColor = FIXED_COMBAT_COLORS.enemyOutline;
      const coreColor =
        e.kind === 'brute' ? '#ff5568' : e.kind === 'wisp' ? '#fbbf24' : '#fb7185';
      const fillColor = isCorruptFlash
        ? '#c4b5fd'
        : isFlashing
        ? '#ffffff'
        : e.kind === 'brute'
        ? '#3b0b1f'
        : e.kind === 'wisp'
        ? '#3b2406'
        : '#350d20';

      ctx.rotate(e.angle);
      ctx.shadowColor = isFlashing ? '#ffffff' : outlineColor;
      ctx.shadowBlur = e.kind === 'brute' ? 16 : 12;
      ctx.fillStyle = fillColor;
      ctx.strokeStyle = isFlashing ? '#ffffff' : outlineColor;
      ctx.lineWidth = e.kind === 'brute' ? 3 : 2.2;

      const sides = e.kind === 'brute' ? 5 : e.kind === 'wisp' ? 6 : 4;
      ctx.beginPath();
      for (let i = 0; i < sides; i++) {
        const a = (i / sides) * Math.PI * 2;
        const r = e.kind === 'mite' && i % 2 === 1 ? e.radius * 0.72 : e.radius;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isFlashing ? '#e0f2fe' : coreColor;
      ctx.beginPath();
      ctx.arc(0, 0, e.kind === 'brute' ? 5.5 : 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    // Mini HP bar only when damaged
    if (e.hp < e.maxHp) {
      const bw = e.radius * 1.9;
      const bh = 3.5;
      const ratio = Math.max(0, e.hp / e.maxHp);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
      ctx.fillRect(e.x - bw / 2, e.y - e.radius - 10, bw, bh);
      ctx.fillStyle = FIXED_COMBAT_COLORS.enemyOutline;
      ctx.fillRect(e.x - bw / 2, e.y - e.radius - 10, bw * ratio, bh);
    }
  }

  private renderBossPurgeHazard(ctx: CanvasRenderingContext2D): void {
    if (!this.isBossPurgeOverclocked()) return;
    const h = this.bossPurgeHazard;
    const { x, y, w, h: ah } = this.arena;
    const band = h.ringThickness;
    const prog = 1 - Math.max(0, Math.min(1, h.cycleTimer / Math.max(0.01, h.phaseDuration)));

    ctx.save();
    if (h.phase === 'cooldown') {
      // Quiet dashed crimson inner-safe boundary so the danger ring reads cleanly between pulses
      ctx.strokeStyle = `rgba(244, 63, 94, ${(0.22 + 0.08 * Math.sin(this.worldTime * 3.5)).toFixed(3)})`;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([8, 6]);
      ctx.strokeRect(x + band, y + band, Math.max(0, w - band * 2), Math.max(0, ah - band * 2));
      ctx.setLineDash([]);
    } else if (h.phase === 'telegraph') {
      const flash = 0.5 + 0.5 * Math.sin(this.worldTime * 22);
      const fillAlpha = 0.08 + prog * 0.16 + flash * 0.06;
      ctx.fillStyle = `rgba(244, 63, 94, ${fillAlpha.toFixed(3)})`;
      ctx.fillRect(x, y, w, band);
      ctx.fillRect(x, y + ah - band, w, band);
      ctx.fillRect(x, y + band, band, Math.max(0, ah - band * 2));
      ctx.fillRect(x + w - band, y + band, band, Math.max(0, ah - band * 2));

      ctx.strokeStyle = `rgba(253, 164, 175, ${(0.55 + prog * 0.4).toFixed(3)})`;
      ctx.lineWidth = 2;
      ctx.setLineDash([10, 6]);
      ctx.strokeRect(x + band, y + band, Math.max(0, w - band * 2), Math.max(0, ah - band * 2));
      ctx.setLineDash([]);
    } else {
      // Active crimson static / arc purge band
      const flicker = 0.72 + 0.28 * Math.sin(this.worldTime * 36);
      ctx.fillStyle = `rgba(225, 29, 72, ${(0.34 * flicker).toFixed(3)})`;
      ctx.fillRect(x, y, w, band);
      ctx.fillRect(x, y + ah - band, w, band);
      ctx.fillRect(x, y + band, band, Math.max(0, ah - band * 2));
      ctx.fillRect(x + w - band, y + band, band, Math.max(0, ah - band * 2));

      // Crisp pixel static arcs along the inner edge
      ctx.strokeStyle = `rgba(255, 228, 230, ${(0.85 * flicker).toFixed(3)})`;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(x + band, y + band, Math.max(0, w - band * 2), Math.max(0, ah - band * 2));

      ctx.fillStyle = 'rgba(255, 241, 242, 0.72)';
      const step = 28;
      const offset = Math.floor(this.worldTime * 80) % step;
      for (let px = x + offset; px < x + w - 4; px += step) {
        ctx.fillRect(Math.round(px), Math.round(y + band * 0.45 + Math.sin(px * 0.1 + this.worldTime * 18) * 10), 4, 2);
        ctx.fillRect(Math.round(px), Math.round(y + ah - band * 0.45 + Math.cos(px * 0.1 + this.worldTime * 18) * 10), 4, 2);
      }
      for (let py = y + band + offset; py < y + ah - band - 4; py += step) {
        ctx.fillRect(Math.round(x + band * 0.45 + Math.sin(py * 0.1 + this.worldTime * 18) * 10), Math.round(py), 2, 4);
        ctx.fillRect(Math.round(x + w - band * 0.45 + Math.cos(py * 0.1 + this.worldTime * 18) * 10), Math.round(py), 2, 4);
      }
    }
    ctx.restore();
  }

  private renderBossGroundHazards(ctx: CanvasRenderingContext2D): void {
    const artPx = this.arenaRenderer.getPixelSize();
    const reducedMotion = this.arenaRenderer.getReducedMotion();

    // 1. Frost Arbiter ice patches (pixel-art frost sheet + 60-deg cracks + 4 dither fade steps)
    renderPixelIcePatches(ctx, this.icePatches, this.worldTime, artPx, reducedMotion);

    // 2. Tempest Conductor electric charge trail nodes (pixel-stepped dithered discs)
    renderPixelElectricTrails(ctx, this.electricTrails, artPx);
  }

  private renderGroundHazardClearRims(ctx: CanvasRenderingContext2D): void {
    const map = this.sectorMap;
    if (!map) return;
    const room = map.rooms[map.currentRoomId];
    const artPx = Math.max(1, Math.floor(this.arenaRenderer.getPixelSize()));
    const pad = artPx;

    // Precompute prop & obstacle footprints so rim pixels never paint over them
    const propCircles: Array<{ x: number; y: number; r: number }> = [];
    for (const p of room.props) {
      if (
        p.completed &&
        p.kind !== 'hazard_vent' &&
        p.kind !== 'drop_pad' &&
        p.kind !== 'data_crate'
      ) {
        continue;
      }
      const pos = getPropWorldPos(this.arena, p);
      propCircles.push({ x: pos.x, y: pos.y, r: p.radius + pad });
    }
    const obsRects: Array<{ x0: number; y0: number; x1: number; y1: number }> = [];
    const obsCircles: Array<{ x: number; y: number; r: number }> = [];
    for (const o of room.obstacles) {
      const pos = getObstacleWorldPos(this.arena, o);
      if (o.kind === 'barrel') {
        obsCircles.push({ x: pos.x, y: pos.y, r: (o.radius ?? 20) + pad });
      } else {
        const hw = (o.w ?? (o.kind === 'box' ? 44 : 100)) * 0.5 + pad;
        const hh = (o.h ?? (o.kind === 'box' ? 44 : 24)) * 0.5 + pad;
        obsRects.push({ x0: pos.x - hw, y0: pos.y - hh, x1: pos.x + hw, y1: pos.y + hh });
      }
    }

    const isBlocked = (px: number, py: number): boolean => {
      for (const c of propCircles) {
        const dx = px - c.x;
        const dy = py - c.y;
        if (dx * dx + dy * dy <= c.r * c.r) return true;
      }
      for (const c of obsCircles) {
        const dx = px - c.x;
        const dy = py - c.y;
        if (dx * dx + dy * dy <= c.r * c.r) return true;
      }
      for (const rc of obsRects) {
        if (px >= rc.x0 && px <= rc.x1 && py >= rc.y0 && py <= rc.y1) return true;
      }
      return false;
    };

    const drawClearRim = (x: number, y: number, r: number, color: string): void => {
      if (r <= 4) return;
      const cx = Math.round(x / artPx) * artPx;
      const cy = Math.round(y / artPx) * artPx;
      const steps = Math.max(16, Math.round((Math.PI * 2 * r) / (artPx * 2.5)));
      ctx.fillStyle = color;
      for (let i = 0; i < steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        const rx = Math.round((cx + Math.cos(a) * r) / artPx) * artPx;
        const ry = Math.round((cy + Math.sin(a) * r) / artPx) * artPx;
        if (!isBlocked(rx + artPx * 0.5, ry + artPx * 0.5)) {
          ctx.fillRect(rx, ry, artPx, artPx);
        }
      }
    };

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.globalAlpha = 0.72;
    for (const pd of this.coolantPuddles) {
      drawClearRim(pd.x, pd.y, pd.radius, '#67E8F9');
    }
    for (const z of this.powerSurgeZones) {
      if (!z.fired) {
        drawClearRim(z.x, z.y, z.radius, '#FBBF24');
      }
    }
    for (const sp of this.stormSpikePatches) {
      drawClearRim(sp.x, sp.y, sp.radius, '#38BDF8');
    }
    for (const ip of this.icePatches) {
      drawClearRim(ip.x, ip.y, ip.radius, '#67E8F9');
    }
    for (const tr of this.electricTrails) {
      drawClearRim(tr.x, tr.y, tr.radius, '#FBBF24');
    }
    ctx.restore();
  }

  private renderBossHazards(ctx: CanvasRenderingContext2D): void {
    const artPx = this.arenaRenderer.getPixelSize();
    const reducedMotion = this.arenaRenderer.getReducedMotion();

    // 0. Boss Purge Overclock outer-ring perimeter static hazard
    this.renderBossPurgeHazard(ctx);

    // 1. Tempest Conductor floor-marked lightning strikes (kept above props per visual spec)
    renderPixelArcStrikes(ctx, this.arcStrikes, this.worldTime, artPx, reducedMotion);

    // 2. Tempest Conductor orbiting arc nodes + damaging pixel tether line
    const boss = this.boss;
    if (boss && boss.hp > 0 && boss.arcNodes) {
      const nodes = boss.arcNodes;
      const liveCenter = this.getArcNodesLiveCenter(nodes);
      const n1x = liveCenter.x + Math.cos(nodes.angle) * nodes.orbitR;
      const n1y = liveCenter.y + Math.sin(nodes.angle) * nodes.orbitR;
      const n2x = liveCenter.x - Math.cos(nodes.angle) * nodes.orbitR;
      const n2y = liveCenter.y - Math.sin(nodes.angle) * nodes.orbitR;
      const isWarmup = nodes.warmup > 0;

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.shadowBlur = 0;

      // Crisp pixel-stepped orbital path guide
      ctx.fillStyle = isWarmup ? 'rgba(251, 191, 36, 0.34)' : 'rgba(34, 211, 238, 0.26)';
      drawPixelArcDots(ctx, liveCenter.x, liveCenter.y, nodes.orbitR, 0, Math.PI * 2, 12, 2);

      // Subtle anchor crosshair at live orbit center
      ctx.fillStyle = isWarmup ? 'rgba(254, 240, 138, 0.45)' : 'rgba(34, 211, 238, 0.32)';
      ctx.fillRect(Math.round(liveCenter.x) - 4, Math.round(liveCenter.y) - 1, 8, 2);
      ctx.fillRect(Math.round(liveCenter.x) - 1, Math.round(liveCenter.y) - 4, 2, 8);

      if (isWarmup) {
        // Stepped <= 3 Hz warmup telegraph line (no high-frequency flicker)
        const pulseStep = reducedMotion ? 0 : Math.floor(this.worldTime * 3) % 2;
        ctx.globalAlpha = pulseStep === 0 ? 0.85 : 0.45;
        ctx.fillStyle = '#fef08a';
        drawPixelLine(ctx, n1x, n1y, n2x, n2y, artPx, 3);
        ctx.globalAlpha = 1;
      } else {
        // Live crackling stepped pixel electric tether with 1px #0B1020 outline
        const jagged = this.buildLightningPath(n1x, n1y, n2x, n2y, 9, 8);
        const tetherStep: 1 | 2 = reducedMotion
          ? 2
          : ((Math.floor(this.worldTime * 3) % 2 === 0 ? 2 : 1) as 1 | 2);
        drawPixelOutlinedBolt(ctx, jagged, '#22d3ee', '#fef08a', tetherStep, artPx);
      }

      // Draw the two orbiting pixel-art copper & cyan arc pylons
      for (const [rawX, rawY] of [
        [n1x, n1y],
        [n2x, n2y],
      ]) {
        const nx = Math.round(rawX / 2) * 2;
        const ny = Math.round(rawY / 2) * 2;
        // #0B1020 exterior outline
        ctx.fillStyle = '#0b1020';
        ctx.fillRect(nx - 12, ny - 8, 24, 16);
        ctx.fillRect(nx - 8, ny - 12, 16, 24);
        // Dark slate / copper body
        ctx.fillStyle = '#b46828';
        ctx.fillRect(nx - 10, ny - 6, 20, 12);
        ctx.fillRect(nx - 6, ny - 10, 12, 20);
        // Brass inner rim
        ctx.fillStyle = isWarmup ? '#fef08a' : '#22d3ee';
        ctx.fillRect(nx - 6, ny - 6, 12, 12);
        // Glowing plasma core
        ctx.fillStyle = isWarmup ? '#fbbf24' : '#e0f2fe';
        ctx.fillRect(nx - 4, ny - 4, 8, 8);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(nx - 2, ny - 2, 4, 4);
      }
      ctx.restore();
    }
  }

  private renderBossTelegraphFloor(ctx: CanvasRenderingContext2D): void {
    const boss = this.boss;
    if (!boss || boss.hp <= 0) return;

    if (boss.action === 'charge_telegraph') {
      const progress = 1 - Math.max(0, boss.timer / boss.telegraphTotal);
      const laneW = boss.radius * 1.92;
      const laneX = boss.chargeTargetX - laneW / 2;
      const laneTop = boss.y;
      const laneH = Math.max(10, boss.chargeEndY - boss.y + boss.radius * 0.6);

      ctx.save();
      if (boss.kind === 'void') {
        // Pixel-snapped Hull-Ram Surge lock lane matching the 2x arena pixel grid
        const px = 2;
        const lx = Math.round(laneX / px) * px;
        const lt = Math.round(laneTop / px) * px;
        const lw = Math.round(laneW / px) * px;
        const lh = Math.round(laneH / px) * px;
        const endY = lt + lh;
        const cxSnap = Math.round(boss.chargeTargetX / px) * px;

        ctx.fillStyle = `rgba(255, 59, 92, ${(0.08 + progress * 0.16).toFixed(3)})`;
        ctx.fillRect(lx, lt, lw, lh);

        const fillH = Math.round((lh * progress) / px) * px;
        ctx.fillStyle = `rgba(236, 201, 120, ${(0.06 + progress * 0.1).toFixed(3)})`;
        ctx.fillRect(lx, lt, lw, fillH);

        // Dashed 2px pixel containment rails
        const railCol = `rgba(255, 59, 92, ${(0.58 + progress * 0.42).toFixed(3)})`;
        ctx.fillStyle = railCol;
        for (let ry = lt; ry < endY; ry += 14) {
          const segH = Math.min(8, endY - ry);
          ctx.fillRect(lx, ry, px, segH);
          ctx.fillRect(lx + lw - px, ry, px, segH);
        }

        // Center pixel tracking line
        ctx.fillStyle = `rgba(255, 143, 163, ${(0.28 + progress * 0.46).toFixed(3)})`;
        for (let ry = lt + 18; ry < endY; ry += 10) {
          ctx.fillRect(cxSnap - 1, ry, px, 4);
        }

        // Tarnished brass pixel end-stop brackets
        ctx.fillStyle = `rgba(236, 201, 120, ${(0.55 + progress * 0.4).toFixed(3)})`;
        ctx.fillRect(lx, endY - px, 14, px);
        ctx.fillRect(lx, endY - 10, px, 10);
        ctx.fillRect(lx + lw - 14, endY - px, 14, px);
        ctx.fillRect(lx + lw - px, endY - 10, px, 10);
        ctx.fillRect(cxSnap - 10, endY - px, 20, px);

        // Stepped pixel marching chevrons
        const step = 52;
        const offset = Math.round(((this.worldTime * 150) % step) / px) * px;
        ctx.fillStyle = `rgba(255, 224, 230, ${(0.42 + progress * 0.54).toFixed(3)})`;
        for (let cy = lt + 26 + offset; cy < endY - 14; cy += step) {
          for (let d = 0; d <= 10; d += px) {
            ctx.fillRect(cxSnap - 1 - d, cy - d, px, px);
            ctx.fillRect(cxSnap - 1 + d, cy - d, px, px);
          }
        }
      } else {
        ctx.fillStyle = `rgba(244, 63, 94, ${0.1 + progress * 0.24})`;
        ctx.fillRect(laneX, laneTop, laneW, laneH);

        const fillH = laneH * progress;
        ctx.fillStyle = `rgba(244, 63, 94, ${0.14 + progress * 0.16})`;
        ctx.fillRect(laneX, laneTop, laneW, fillH);

        ctx.strokeStyle = `rgba(251, 113, 133, ${0.55 + progress * 0.45})`;
        ctx.lineWidth = 2.2;
        ctx.setLineDash([10, 8]);
        ctx.beginPath();
        ctx.moveTo(laneX, laneTop);
        ctx.lineTo(laneX, laneTop + laneH);
        ctx.moveTo(laneX + laneW, laneTop);
        ctx.lineTo(laneX + laneW, laneTop + laneH);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.strokeStyle = `rgba(254, 205, 211, ${0.4 + progress * 0.55})`;
        ctx.lineWidth = 2.5;
        const step = 64;
        const offset = (this.worldTime * 150) % step;
        for (let cy = laneTop + 30 + offset; cy < laneTop + laneH - 22; cy += step) {
          ctx.beginPath();
          ctx.moveTo(boss.chargeTargetX - 14, cy - 8);
          ctx.lineTo(boss.chargeTargetX, cy + 6);
          ctx.lineTo(boss.chargeTargetX + 14, cy - 8);
          ctx.stroke();
        }
      }
      ctx.restore();
    } else if (boss.action === 'spread_telegraph') {
      const progress = 1 - Math.max(0, boss.timer / boss.telegraphTotal);
      const isVoid = boss.kind === 'void';
      const count = isVoid ? (boss.phase >= 3 ? 7 : 5) : boss.phase2 ? 7 : 5;
      const totalArc = isVoid ? (boss.phase >= 3 ? 1.18 : 0.94) : boss.phase2 ? 1.18 : 0.94;
      const aggro = this.getAggroTarget(boss.x, boss.y);
      const aimAngle = Math.atan2(aggro.y - boss.y, aggro.x - boss.x);
      ctx.save();
      if (isVoid) {
        // Pixel-stepped telemetry lock-on rays + mini pixel sigil-node reticles
        const px = 2;
        const rayLen = 172;
        const nodeDist = boss.radius * 0.72 + (1 - progress) * 14;
        const nodeSprite = getBossSprites().void.keeperNode[Math.floor(this.worldTime * 8) % 2];
        ctx.imageSmoothingEnabled = false;

        for (let i = 0; i < count; i++) {
          const frac = i / (count - 1) - 0.5;
          const ang = aimAngle + frac * totalArc;
          const cos = Math.cos(ang);
          const sin = Math.sin(ang);

          // Dotted 2x2 pixel targeting ray
          ctx.fillStyle = `rgba(255, 59, 92, ${(0.28 + progress * 0.48).toFixed(3)})`;
          for (let d = boss.radius * 0.78; d < rayLen; d += 10) {
            const rx = Math.round((boss.x + cos * d) / px) * px;
            const ry = Math.round((boss.y + sin * d) / px) * px;
            ctx.fillRect(rx - 1, ry - 1, px, px);
          }

          // Bright brass pip mid-ray
          const mx = Math.round((boss.x + cos * (boss.radius + 54)) / px) * px;
          const my = Math.round((boss.y + sin * (boss.radius + 54)) / px) * px;
          ctx.fillStyle = `rgba(236, 201, 120, ${(0.45 + progress * 0.5).toFixed(3)})`;
          ctx.fillRect(mx - 2, my - 2, 4, 4);

          // Actual miniature pixel-art Keeper sigil-node staging along ray
          const nx = Math.round(boss.x + cos * nodeDist);
          const ny = Math.round(boss.y + sin * nodeDist);
          ctx.globalAlpha = 0.45 + progress * 0.55;
          ctx.drawImage(
            nodeSprite,
            nx - nodeSprite.width,
            ny - nodeSprite.height,
            nodeSprite.width * BOSS_PIXEL_SCALE,
            nodeSprite.height * BOSS_PIXEL_SCALE
          );
          ctx.globalAlpha = 1;
        }
      } else {
        ctx.strokeStyle = `rgba(255, 46, 147, ${0.35 + progress * 0.55})`;
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 7]);
        for (let i = 0; i < count; i++) {
          const frac = i / (count - 1) - 0.5;
          const ang = aimAngle + frac * totalArc;
          ctx.beginPath();
          ctx.moveTo(boss.x, boss.y);
          ctx.lineTo(boss.x + Math.cos(ang) * 165, boss.y + Math.sin(ang) * 165);
          ctx.stroke();
        }
        ctx.setLineDash([]);
      }
      ctx.restore();
    } else if (
      (boss.action === 'cryo_beam_telegraph' || boss.action === 'cryo_beam_sweep') &&
      boss.cryoBeam
    ) {
      const beam = boss.cryoBeam;
      const a1 = beam.currentAngle - beam.gapAngle * 0.5;
      const a2 = beam.currentAngle + beam.gapAngle * 0.5;
      const isWarning = boss.action === 'cryo_beam_telegraph';

      ctx.save();
      // Subtle translucent wedge highlighting the safe gap between beams
      ctx.fillStyle = isWarning ? 'rgba(56, 189, 248, 0.08)' : 'rgba(186, 230, 253, 0.06)';
      ctx.beginPath();
      ctx.moveTo(boss.x, boss.y);
      ctx.arc(boss.x, boss.y, beam.range, a1, a2);
      ctx.closePath();
      ctx.fill();

      if (isWarning) {
        const progress = 1 - Math.max(0, boss.timer / boss.telegraphTotal);
        ctx.strokeStyle = `rgba(125, 211, 252, ${0.42 + progress * 0.5})`;
        ctx.lineWidth = 3;
        ctx.setLineDash([10, 8]);
        for (const a of [a1, a2]) {
          ctx.beginPath();
          ctx.moveTo(boss.x, boss.y);
          ctx.lineTo(boss.x + Math.cos(a) * beam.range, boss.y + Math.sin(a) * beam.range);
          ctx.stroke();
        }
        ctx.setLineDash([]);
      } else {
        ctx.globalCompositeOperation = 'lighter';
        for (const a of [a1, a2]) {
          const ex = boss.x + Math.cos(a) * beam.range;
          const ey = boss.y + Math.sin(a) * beam.range;
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
          ctx.lineWidth = 18;
          ctx.shadowColor = '#38bdf8';
          ctx.shadowBlur = 18;
          ctx.beginPath();
          ctx.moveTo(boss.x, boss.y);
          ctx.lineTo(ex, ey);
          ctx.stroke();

          ctx.strokeStyle = '#f0f9ff';
          ctx.lineWidth = 6.5;
          ctx.shadowBlur = 0;
          ctx.beginPath();
          ctx.moveTo(boss.x, boss.y);
          ctx.lineTo(ex, ey);
          ctx.stroke();
        }
      }
      ctx.restore();
    } else if (boss.action === 'cryo_patch_telegraph' && boss.pendingPatches) {
      const progress = 1 - Math.max(0, boss.timer / boss.telegraphTotal);
      ctx.save();
      for (const spot of boss.pendingPatches) {
        ctx.fillStyle = `rgba(125, 211, 252, ${(0.08 + progress * 0.16).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(spot.x, spot.y, spot.radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = `rgba(224, 242, 254, ${(0.5 + progress * 0.45).toFixed(3)})`;
        ctx.lineWidth = 2;
        ctx.setLineDash([7, 6]);
        ctx.beginPath();
        ctx.arc(spot.x, spot.y, spot.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.restore();
    } else if (boss.action === 'cryo_shard_telegraph') {
      const progress = 1 - Math.max(0, boss.timer / boss.telegraphTotal);
      const count = boss.phase >= 3 ? 4 : 3;
      const totalArc = boss.phase >= 3 ? 0.92 : 0.72;
      const aggro = this.getAggroTarget(boss.x, boss.y);
      const aimAngle = Math.atan2(aggro.y - boss.y, aggro.x - boss.x);
      ctx.save();
      ctx.strokeStyle = `rgba(125, 211, 252, ${(0.38 + progress * 0.55).toFixed(3)})`;
      ctx.lineWidth = 2.2;
      ctx.setLineDash([7, 6]);
      for (let i = 0; i < count; i++) {
        const frac = i / Math.max(1, count - 1) - 0.5;
        const ang = aimAngle + frac * totalArc;
        ctx.beginPath();
        ctx.moveTo(boss.x, boss.y);
        ctx.lineTo(boss.x + Math.cos(ang) * 180, boss.y + Math.sin(ang) * 180);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.restore();
    } else if (boss.action === 'arc_charge_telegraph') {
      const progress = 1 - Math.max(0, boss.timer / boss.telegraphTotal);
      const dx = boss.chargeTargetX - boss.x;
      const dy = boss.chargeTargetY - boss.y;
      const len = Math.max(1, Math.hypot(dx, dy));
      const ang = Math.atan2(dy, dx);
      const laneW = boss.radius * 1.8;

      ctx.save();
      ctx.translate(boss.x, boss.y);
      ctx.rotate(ang);
      ctx.fillStyle = `rgba(251, 191, 36, ${(0.1 + progress * 0.2).toFixed(3)})`;
      ctx.fillRect(0, -laneW / 2, len, laneW);

      ctx.fillStyle = `rgba(34, 211, 238, ${(0.12 + progress * 0.16).toFixed(3)})`;
      ctx.fillRect(0, -laneW / 2, len * progress, laneW);

      ctx.strokeStyle = `rgba(254, 240, 138, ${(0.6 + progress * 0.35).toFixed(3)})`;
      ctx.lineWidth = 2.2;
      ctx.setLineDash([9, 6]);
      ctx.beginPath();
      ctx.moveTo(0, -laneW / 2);
      ctx.lineTo(len, -laneW / 2);
      ctx.moveTo(0, laneW / 2);
      ctx.lineTo(len, laneW / 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
  }

  private renderBoss(ctx: CanvasRenderingContext2D): void {
    const boss = this.boss;
    if (!boss || boss.hp <= 0) return;

    const sprites = getBossSprites();
    const scale = BOSS_PIXEL_SCALE;
    const animIdx = Math.floor(this.worldTime * 5) % 2;

    // Select pixel-art sprite frame matching current boss kind & attack state
    let frame: BossFrameBundle;
    let isGlitching = false;
    let glitchShift = 0;

    if (boss.kind === 'cryo') {
      if (boss.action === 'cryo_beam_telegraph' || boss.action === 'cryo_beam_sweep') {
        frame = sprites.cryo.beam[animIdx];
      } else if (boss.action === 'cryo_shard_telegraph') {
        frame = sprites.cryo.shard[animIdx];
      } else {
        frame = sprites.cryo.idle[animIdx];
      }
    } else if (boss.kind === 'arc') {
      if (
        boss.action === 'arc_strike_telegraph' ||
        boss.action === 'arc_nodes_telegraph'
      ) {
        frame = sprites.arc.strike[animIdx];
      } else if (
        boss.action === 'arc_charge_align' ||
        boss.action === 'arc_charge_telegraph' ||
        boss.action === 'arc_charge_dash'
      ) {
        frame = sprites.arc.charge[animIdx];
      } else {
        frame = sprites.arc.idle[animIdx];
      }
    } else {
      const glitchBucket = Math.floor(this.worldTime * 18);
      const glitchHash = Math.abs(Math.sin(glitchBucket * 12.9898) * 43758.5453) % 1;
      const glitchChance = boss.enraged || boss.phase >= 3 || boss.invulnTimer > 0 ? 0.11 : 0.055;
      isGlitching = glitchHash < glitchChance;
      glitchShift = isGlitching ? (glitchHash < glitchChance * 0.5 ? -4 : 4) : 0;

      if (boss.action === 'charge_telegraph' || boss.action === 'charge_dash') {
        frame = sprites.void.charge[animIdx];
      } else if (boss.action === 'ring_telegraph') {
        frame = sprites.void.ring[animIdx];
      } else if (boss.action === 'summon_telegraph') {
        frame = sprites.void.summon[animIdx];
      } else if (boss.action === 'spread_telegraph') {
        frame = sprites.void.spread[animIdx];
      } else if (isGlitching) {
        frame = sprites.void.glitch;
      } else {
        frame = sprites.void.idle[animIdx];
      }
    }

    const drawW = frame.sprite.width * scale;
    const drawH = frame.sprite.height * scale;
    const halfW = Math.round(drawW * 0.5);
    const halfH = Math.round(drawH * 0.5);

    // Pixel-art silhouette afterimage trail during dashes
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    for (let i = boss.trail.length - 1; i >= 1; i--) {
      const pt = boss.trail[i];
      const ratio = 1 - i / boss.trail.length;
      ctx.globalAlpha = ratio * 0.34;
      const tx = Math.round(pt.x) - halfW;
      const ty = Math.round(pt.y) - halfH;
      const ghost = frame.ghostCyan ?? frame.flash;
      ctx.drawImage(ghost, tx, ty, drawW, drawH);
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    const bx = Math.round(boss.x);
    const by = Math.round(boss.y);
    const bobY =
      boss.action === 'charge_dash' ? 0 : Math.round(Math.sin(this.worldTime * 3.4) * 1.5) * 2;

    // Grounded contact shadow matching pixel-art enemies (detached under Low-Gravity)
    const bossShadowDrop = getLowGravityShadowDropPx(
      this.isLowGravityVisualActive(),
      this.arenaRenderer.getReducedMotion()
    );
    const bossShadowScale = bossShadowDrop > 0 ? 0.78 : 1;
    ctx.save();
    ctx.fillStyle = bossShadowDrop > 0 ? 'rgba(11, 16, 32, 0.27)' : 'rgba(2, 6, 18, 0.48)';
    ctx.beginPath();
    ctx.ellipse(
      bx,
      by + boss.radius + 8 + bossShadowDrop,
      boss.radius * 0.78 * bossShadowScale,
      9 * bossShadowScale,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(bx, by);
    ctx.imageSmoothingEnabled = false;
    ctx.shadowBlur = 0;

    // Pixel-snapped vertical slipstream streaks during Void Hull-Ram Surge
    if (boss.kind === 'void' && boss.action === 'charge_dash') {
      ctx.fillStyle = 'rgba(186, 230, 253, 0.65)';
      ctx.fillRect(-halfW + 6, -halfH - 18, 2, 26);
      ctx.fillRect(halfW - 8, -halfH - 18, 2, 26);
      ctx.fillStyle = 'rgba(255, 59, 92, 0.45)';
      ctx.fillRect(-halfW + 14, -halfH - 28, 2, 20);
      ctx.fillRect(halfW - 16, -halfH - 28, 2, 20);
    }

    // Crimson Purge Overclock aura ring around boss when fighting past Purge 0:00
    const purgeOverclocked = this.isBossPurgeOverclocked();
    if (purgeOverclocked) {
      const pulse = 0.55 + Math.sin(this.worldTime * 8.5) * 0.25;
      const ocR = boss.radius + 14 + Math.round(Math.sin(this.worldTime * 6) * 2);
      ctx.fillStyle = `rgba(244, 63, 94, ${(pulse * 0.85).toFixed(3)})`;
      const ocSegs = 20;
      for (let i = 0; i < ocSegs; i++) {
        const a = (i / ocSegs) * Math.PI * 2 - this.worldTime * 2.2;
        const rx = Math.round((Math.cos(a) * ocR) / 2) * 2;
        const ry = Math.round((Math.sin(a) * ocR) / 2) * 2;
        ctx.fillRect(rx - 2, ry - 2, 4, 4);
      }
      ctx.fillStyle = `rgba(255, 228, 230, ${(pulse * 0.75).toFixed(3)})`;
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + this.worldTime * 3.0;
        const rx = Math.round((Math.cos(a) * (ocR + 6)) / 2) * 2;
        const ry = Math.round((Math.sin(a) * (ocR + 6)) / 2) * 2;
        ctx.fillRect(rx - 3, ry - 3, 6, 6);
      }
    }

    // Crisp pixel-tick telegraph ring before Spread / Cryo Shard / Cryo Beam / Arc Nodes
    if (
      boss.action === 'spread_telegraph' ||
      boss.action === 'cryo_shard_telegraph' ||
      boss.action === 'cryo_beam_telegraph' ||
      boss.action === 'arc_nodes_telegraph'
    ) {
      const p = 1 - Math.max(0, boss.timer / boss.telegraphTotal);
      const auraCol = purgeOverclocked
        ? `rgba(244, 63, 94, ${(0.55 + p * 0.45).toFixed(3)})`
        : boss.kind === 'cryo'
          ? `rgba(125, 211, 252, ${(0.45 + p * 0.5).toFixed(3)})`
          : boss.kind === 'arc'
          ? `rgba(253, 224, 71, ${(0.45 + p * 0.5).toFixed(3)})`
          : `rgba(255, 59, 92, ${(0.48 + p * 0.48).toFixed(3)})`;
      const ringR = boss.radius + 22 - p * 14;
      const segs = 16;
      ctx.fillStyle = auraCol;
      for (let i = 0; i < segs; i++) {
        const a = (i / segs) * Math.PI * 2 + this.worldTime * 1.4;
        const rx = Math.round((Math.cos(a) * ringR) / 2) * 2;
        const ry = Math.round((Math.sin(a) * ringR) / 2) * 2;
        ctx.fillRect(rx - 2, ry - 2, 4, 4);
      }
    }

    // Radial Purge-Ring telegraph (Boss 1 Feral Keeper Watch-Node)
    if (boss.action === 'ring_telegraph') {
      const p = 1 - Math.max(0, boss.timer / boss.telegraphTotal);
      const ringR = boss.radius + 14 + p * 44;
      ctx.fillStyle = `rgba(255, 59, 92, ${(0.55 + p * 0.45).toFixed(3)})`;
      const count = 12;
      for (let i = 0; i < count; i++) {
        const ang = boss.ringOffset + (i / count) * Math.PI * 2;
        const cos = Math.cos(ang);
        const sin = Math.sin(ang);
        // Dotted 2x2 pixel firing rays aligned to the exact 12 purge bolts
        for (let d = boss.radius * 0.92 + p * 6; d <= ringR + 6; d += 8) {
          const rx = Math.round((cos * d) / 2) * 2;
          const ry = Math.round((sin * d) / 2) * 2;
          ctx.fillRect(rx - 1, ry - 1, 2, 2);
        }
        // Bright 4x4 purge pip at expanding perimeter
        const px = Math.round((cos * ringR) / 2) * 2;
        const py = Math.round((sin * ringR) / 2) * 2;
        ctx.fillStyle = `rgba(255, 224, 230, ${(0.5 + p * 0.5).toFixed(3)})`;
        ctx.fillRect(px - 2, py - 2, 4, 4);
        ctx.fillStyle = `rgba(255, 59, 92, ${(0.55 + p * 0.45).toFixed(3)})`;
      }
    }

    // Invulnerable pixel barrier ticks during phase transitions
    if (boss.invulnTimer > 0) {
      const pulse = 0.55 + Math.sin(this.worldTime * 28) * 0.35;
      ctx.fillStyle = `rgba(255, 255, 255, ${pulse.toFixed(3)})`;
      const r = boss.radius + 14;
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2 - this.worldTime * 2.2;
        const rx = Math.round((Math.cos(a) * r) / 2) * 2;
        const ry = Math.round((Math.sin(a) * r) / 2) * 2;
        ctx.fillRect(rx - 2, ry - 2, 4, 4);
      }
    }

    // Summon telegraph (Boss 1 Feral Subroutines: 4 flickering pixel micro-nodes peel off & orbit)
    if (boss.action === 'summon_telegraph') {
      const p = 1 - Math.max(0, boss.timer / boss.telegraphTotal);
      if (boss.kind === 'void') {
        const targets = [
          { x: -78, y: 24 },
          { x: -34, y: 58 },
          { x: 34, y: 58 },
          { x: 78, y: 24 },
        ];
        const microSprites = sprites.void.microNode;
        for (let i = 0; i < 4; i++) {
          const tgt = targets[i];
          const tAng = Math.atan2(tgt.y, tgt.x);
          const orbitAng = tAng - (1 - p) * 1.9 + i * 0.08;
          const orbitR = boss.radius * 0.92 + Math.min(1, p / 0.45) * 14;
          const ox = Math.cos(orbitAng) * orbitR;
          const oy = Math.sin(orbitAng) * orbitR;
          const drift = Math.max(0, (p - 0.42) / 0.58);
          const easeDrift = drift * drift * (3 - 2 * drift);
          const nx = Math.round((ox + (tgt.x - ox) * easeDrift) / 2) * 2;
          const ny = Math.round((oy + (tgt.y - oy) * easeDrift) / 2) * 2;

          const flick = Math.sin(this.worldTime * 42 + i * 2.1) > -0.65 ? 1 : 0.42;

          // Dotted pixel link ray from boss chassis to subroutine node
          ctx.fillStyle = `rgba(217, 70, 239, ${(0.35 * flick + p * 0.35).toFixed(3)})`;
          const steps = 6;
          for (let s = 1; s < steps; s++) {
            const f = s / steps;
            const lx = Math.round((nx * f) / 2) * 2;
            const ly = Math.round((ny * f) / 2) * 2;
            ctx.fillRect(lx - 1, ly - 1, 2, 2);
          }

          const mSprite = microSprites[(animIdx + i) % 2];
          ctx.globalAlpha = flick;
          ctx.drawImage(
            mSprite,
            nx - mSprite.width,
            ny - mSprite.height,
            mSprite.width * scale,
            mSprite.height * scale
          );
          ctx.globalAlpha = 1;
        }
      } else {
        ctx.fillStyle = `rgba(255, 59, 92, ${(0.55 + p * 0.45).toFixed(3)})`;
        const r = boss.radius + 14 + p * 38;
        for (let i = 0; i < 20; i++) {
          const a = (i / 20) * Math.PI * 2;
          ctx.fillRect(Math.round(Math.cos(a) * r) - 2, Math.round(Math.sin(a) * r) - 2, 4, 4);
        }
      }
    }

    const isFlashing =
      boss.hitFlash > 0.22 ||
      boss.phaseFlash > 0.25 ||
      (boss.invulnTimer > 0 && Math.floor(this.worldTime * 16) % 2 === 0);

    // Subtle pixel ghost offset on Void Boss glitch frames
    if (boss.kind === 'void' && isGlitching && !isFlashing && frame.ghostCyan) {
      ctx.globalAlpha = 0.34;
      ctx.drawImage(frame.ghostCyan, -halfW + glitchShift, -halfH + bobY, drawW, drawH);
      ctx.globalAlpha = 1;
    }

    // 1px hot-red (#FF3B5C) silhouette rim (exact match to renderEnemies!)
    ctx.drawImage(frame.rim, -halfW - 1, -halfH + bobY - 1);
    ctx.drawImage(frame.sprite, -halfW, -halfH + bobY, drawW, drawH);

    // Pixel-stepped tracking optical eye for Boss #1 inside the brass viewport socket
    if (boss.kind === 'void' && !isFlashing) {
      const eyeSprite =
        boss.action === 'charge_telegraph' || boss.action === 'charge_dash'
          ? sprites.void.eyeSlit
          : boss.action === 'ring_telegraph' || boss.action === 'spread_telegraph'
          ? sprites.void.eyeWide
          : sprites.void.eyeNormal;
      let lookPx = 0;
      let lookPy = 0;
      if (boss.action === 'charge_telegraph' || boss.action === 'charge_dash') {
        lookPy = 2;
      } else {
        const dx = this.player.x - boss.x;
        const dy = this.player.y - boss.y;
        const d = Math.hypot(dx, dy) || 1;
        lookPx = Math.round((dx / d) * 2) * 2;
        lookPy = Math.round((dy / d) * 1.6) * 2;
      }
      ctx.drawImage(
        eyeSprite,
        -Math.round((eyeSprite.width * scale) * 0.5) + lookPx,
        -Math.round((eyeSprite.height * scale) * 0.5) + bobY - 2 + lookPy,
        eyeSprite.width * scale,
        eyeSprite.height * scale
      );
    }

    // Solid white silhouette flash on damage / phase transition (exact match to renderEnemies!)
    if ((boss.corruptHitFlashTimer ?? 0) > 0) {
      const flashSpr = getGlitchFlashEnemyCanvas(frame.sprite);
      ctx.drawImage(flashSpr, -halfW, -halfH + bobY, drawW, drawH);
    } else if (isFlashing) {
      ctx.globalAlpha = Math.max(0.75, Math.min(0.95, Math.max(boss.hitFlash, boss.phaseFlash)));
      ctx.drawImage(frame.flash, -halfW, -halfH + bobY, drawW, drawH);
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }

  private renderOrbitingShields(ctx: CanvasRenderingContext2D): void {
    const p = this.player;
    const fx = getFxSprites();

    // 1. Water Shield: crisp pixel-stepped aqua ring around the player
    if (this.stats.waterShieldHeal > 0 || this.stats.waterShieldSuper > 0) {
      ctx.save();
      const pulse = 0.28 + Math.sin(this.worldTime * 3.8) * 0.08;
      ctx.fillStyle = `rgba(56, 189, 248, ${pulse.toFixed(3)})`;
      const r = p.radius + 27 + Math.sin(this.worldTime * 3.2) * 1.0;
      drawPixelArcDots(ctx, p.x, p.y, r, 0, Math.PI * 2, 10, 2);
      ctx.restore();
    }

    // 2. Earth Shield: crisp 2x pixel-art shield plates orbiting the player
    if (this.earthShieldCharges > 0) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      const orbitR = p.radius + 22;
      const spin = -this.worldTime * 1.6;
      const total = this.earthShieldCharges;
      const spr = fx.earthShield;
      const dw = spr.width * FX_PIXEL_SCALE;
      const dh = spr.height * FX_PIXEL_SCALE;
      for (let i = 0; i < total; i++) {
        const ang = spin + (i / total) * Math.PI * 2;
        const ox = Math.round(p.x + Math.cos(ang) * orbitR);
        const oy = Math.round(p.y + Math.sin(ang) * orbitR);
        ctx.drawImage(spr, ox - dw * 0.5, oy - dh * 0.5, dw, dh);
      }
      ctx.restore();
    }

    // 3. Lightning Shield: crisp 2x pixel-art electric orbs orbiting the player
    if (this.stats.lightningOrbs > 0) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      const orbitR = p.radius + 36;
      const spin = this.worldTime * 3.1;
      const total = this.stats.lightningOrbs;
      const spr = fx.lightningOrb[Math.floor(this.worldTime * 10) % 2];
      const dw = spr.width * FX_PIXEL_SCALE;
      const dh = spr.height * FX_PIXEL_SCALE;
      for (let i = 0; i < total; i++) {
        const ang = spin + (i / total) * Math.PI * 2;
        const ox = Math.round(p.x + Math.cos(ang) * orbitR);
        const oy = Math.round(p.y + Math.sin(ang) * orbitR);

        // Stepped pixel orbital trail dots
        ctx.fillStyle = 'rgba(125, 211, 252, 0.35)';
        drawPixelArcDots(ctx, p.x, p.y, orbitR, ang - 0.38, ang, 6, 2);

        ctx.drawImage(spr, ox - dw * 0.5, oy - dh * 0.5, dw, dh);
      }
      ctx.restore();
    }
  }

  private renderPlayer(ctx: CanvasRenderingContext2D): void {
    if (this.classId === 'glitch') {
      this.renderGlitchPlayer(ctx);
      return;
    }
    if (this.classId === 'compiler') {
      this.renderCompilerPlayer(ctx);
      return;
    }
    const p = this.player;

    // Soft trail ribbon
    for (let i = p.trail.length - 1; i >= 1; i--) {
      const pt = p.trail[i];
      const ratio = 1 - i / p.trail.length;
      ctx.fillStyle = `rgba(34, 211, 238, ${ratio * 0.22})`;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, p.radius * 0.52 * ratio, 0, Math.PI * 2);
      ctx.fill();
    }

    // Dash pixel-art afterimage trail
    const fwGhostSkinId = this.getActivePaletteSkinId('firewall');
    const conduitGhostSkinId = this.getActivePaletteSkinId('conduit');
    for (const img of this.dashAfterimages) {
      const alpha = Math.max(0, img.life / img.maxLife) * 0.56;
      if (alpha <= 0.01) continue;
      if (img.isFirewall) {
        const isSlam = img.slamFrame !== null && img.slamFrame !== undefined;
        const armedGhost = isSlam
          ? null
          : getFirewallArmedFrame(
              img.weaponPose,
              img.view,
              false,
              true,
              this.heroStridePhase,
              fwGhostSkinId
            );
        const fwGhostBundle = armedGhost
          ? armedGhost.bundle
          : getFirewallFrame(
              {
                view: img.view,
                moving: true,
                idlePhase: this.worldTime,
                stridePhase: this.heroStridePhase,
                shieldUp: false,
                slamFrame: img.slamFrame ?? null,
              },
              fwGhostSkinId
            );
        const ghostSprite = fwGhostBundle.dashGhost ?? fwGhostBundle.sprite;
        ctx.save();
        ctx.translate(img.x, img.y + img.ty);
        ctx.scale(img.flipX, 1);
        ctx.globalAlpha = alpha;
        if (ghostSprite) {
          const scale = FIREWALL_PIXEL_SCALE;
          const drawW = ghostSprite.width * scale;
          const drawH = ghostSprite.height * scale;
          const anchorX = armedGhost ? armedGhost.anchorX : FIREWALL_VIEW_BODY_ANCHOR_X[img.view];
          const drawX = -anchorX * scale;
          const drawY = -(FIREWALL_FRAME_H - FIREWALL_GROUND_OFFSET_PX - 8) * scale;
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(ghostSprite, drawX, drawY, drawW, drawH);
        }
        ctx.restore();
        continue;
      }
      const ghostBundle = getHeroPoseBundle(img.weaponPose, img.view, conduitGhostSkinId);
      const ghostSprite = ghostBundle.dashGhost ?? ghostBundle.sprite;
      ctx.save();
      ctx.translate(img.x, img.y + img.ty);
      ctx.scale(img.flipX, 1);
      ctx.globalAlpha = alpha;
      if (ghostSprite) {
        const scale = HERO_PIXEL_SCALE;
        const drawW = ghostSprite.width * scale;
        const drawH = ghostSprite.height * scale;
        const drawX = -HERO_VIEW_BODY_ANCHOR_X[img.view] * scale;
        const drawY = -24 * scale;
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(ghostSprite, drawX, drawY, drawW, drawH);
      } else {
        ctx.fillStyle = '#22d3ee';
        const r = Math.max(4, Math.round((p.radius * 0.9) / 2) * 2);
        ctx.fillRect(-r + 2, -r, (r - 2) * 2, r * 2);
        ctx.fillRect(-r, -r + 2, r * 2, (r - 2) * 2);
      }
      ctx.restore();
    }

    const blinkSkip =
      this.dashTimer <= 0 && p.invulnTimer > 0 && Math.floor(this.worldTime * 18) % 2 === 0;
    if (blinkSkip) return;

    ctx.save();
    ctx.translate(p.x, p.y);
    this.renderPlayerOverclockAura(ctx);

    // Subtle pixel phase aura while actively dashing so invulnerability reads clearly
    if (this.dashTimer > 0 && this.phase === 'playing') {
      const dashR = Math.round((p.radius + 7) / 2) * 2;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(103, 232, 249, 0.85)';
      drawPixelArc(ctx, 0, 0, dashR, 0, Math.PI * 2, 2, 1);
      ctx.restore();
    }

    // Pulsing pixel Super-Ready aura ring in the super's cool cyan color (visible until used)
    const superReady = this.superCharge >= SUPER_CHARGE_NEEDED;
    if (superReady && this.phase === 'playing') {
      const pulseStep = Math.floor(this.worldTime * 4) % 2;
      const auraR = Math.round((p.radius + 23 + pulseStep * 2) / 2) * 2;
      const rot = this.worldTime * 0.9;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.shadowBlur = 0;

      // Outer stepped cyan halo dots
      ctx.fillStyle = `rgba(34, 211, 238, ${pulseStep === 0 ? 0.34 : 0.48})`;
      drawPixelArcDots(ctx, 0, 0, auraR + 4, rot, rot + Math.PI * 2, 10, 2);

      // Crisp solid cyan-mint main ring
      ctx.fillStyle = `rgba(94, 234, 212, ${pulseStep === 0 ? 0.68 : 0.92})`;
      drawPixelArc(ctx, 0, 0, auraR, 0, Math.PI * 2, 2, pulseStep === 1 ? 2 : 1);

      // Inner counter-rotating cyan dots
      ctx.fillStyle = 'rgba(165, 243, 252, 0.55)';
      drawPixelArcDots(ctx, 0, 0, auraR - 4, -rot, -rot + Math.PI * 2, 12, 2);
      ctx.restore();
    }

    // Brief bright pixel flash ring on the player the moment Super becomes ready
    if (this.superReadyFlash > 0.01) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      const f = this.superReadyFlash;
      const flashR = Math.round((p.radius + 10 + (1 - f) * 18) / 2) * 2;
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = `rgba(224, 242, 254, ${(f * 0.65).toFixed(3)})`;
      drawPixelArc(ctx, 0, 0, flashR, 0, Math.PI * 2, 2, 2);
      ctx.fillStyle = `rgba(103, 232, 249, ${(f * 0.45).toFixed(3)})`;
      drawPixelArcDots(ctx, 0, 0, Math.max(8, flashR - 6), 0, Math.PI * 2, 8, 2);
      ctx.restore();
    }

    const ft = getFactionTheme(this.factionId);
    const cp = getClassElementalPalette(this.classId);

    // Subtle rotating pixel rune aura tinted to faction playerRing (trim accent, axis-aligned)
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    const runeR = Math.round((p.radius + 9 + Math.round(Math.sin(this.worldTime * 5))) / 2) * 2;
    const runeRot = -this.worldTime * 1.1;
    ctx.globalAlpha = superReady ? 0.68 : 0.34;
    ctx.fillStyle = superReady ? cp.core : ft.playerRing;
    drawPixelArcDots(ctx, 0, 0, runeR, runeRot, runeRot + Math.PI * 2, 10, 2);
    ctx.restore();

    // Small class ability cooldown ring around the player driven by class elemental palette
    if (this.phase === 'playing') {
      const ringR = p.radius + 16;
      const hasCharge = this.totemAvailableCharges > 0;
      const rechargeProgress =
        this.totemAvailableCharges >= this.stats.totemCharges
          ? 1
          : Math.max(0, Math.min(1, 1 - this.totemCooldownLeft / Math.max(0.01, this.stats.totemCooldown)));
      const idleProgress = hasCharge ? Math.max(0, Math.min(1, this.idleTime / 0.5)) : 0;

      ctx.save();
      if (this.classId === 'firewall') {
        // Crisp pixel-stepped feet cooldown/ready ring for Firewall (molten amber/brass)
        const snappedR = Math.round(ringR / 2) * 2;
        ctx.fillStyle = 'rgba(11, 16, 32, 0.55)';
        drawPixelArcDots(ctx, 0, 0, snappedR, 0, Math.PI * 2, 6, 2);

        if (hasCharge) {
          ctx.fillStyle = cp.primary;
          ctx.globalAlpha = 0.56 + idleProgress * 0.34;
          drawPixelArcDots(ctx, 0, 0, snappedR, 0, Math.PI * 2, 8, 2);
        } else {
          ctx.fillStyle = cp.casing ?? '#C9A24A';
          ctx.globalAlpha = 0.72;
          drawPixelArc(
            ctx,
            0,
            0,
            snappedR,
            -Math.PI / 2,
            -Math.PI / 2 + Math.PI * 2 * rechargeProgress,
            2,
            1
          );
        }

        if (this.stats.totemCharges > 1) {
          const gap = 0.3;
          const startA = -Math.PI / 2 - ((this.stats.totemCharges - 1) * gap) / 2;
          ctx.globalAlpha = 1;
          for (let c = 0; c < this.stats.totemCharges; c++) {
            const ang = startA + c * gap;
            const px = Math.round((Math.cos(ang) * (snappedR + 6)) / 2) * 2;
            const py = Math.round((Math.sin(ang) * (snappedR + 6)) / 2) * 2;
            ctx.fillStyle = '#0B1020';
            ctx.fillRect(px - 4, py - 4, 8, 8);
            ctx.fillStyle = c < this.totemAvailableCharges ? cp.primary : '#2D3648';
            ctx.fillRect(px - 2, py - 2, 4, 4);
          }
        }
      } else {
        const abilityRingHex =
          this.classId === 'conduit' ? cp.sanctuary ?? '#fbbf24' : cp.primary;
        const abilityRingRgb =
          this.classId === 'conduit'
            ? cp.sanctuaryRgb ?? '251, 191, 36'
            : this.classId === 'compiler'
            ? '16, 185, 129'
            : '167, 139, 250';
        const snappedR = Math.round(ringR / 2) * 2;
        ctx.imageSmoothingEnabled = false;
        ctx.shadowBlur = 0;

        // Subtle dark pixel dot track
        ctx.fillStyle = 'rgba(15, 23, 42, 0.52)';
        drawPixelArcDots(ctx, 0, 0, snappedR, 0, Math.PI * 2, 6, 2);

        // Recharge / ready pixel ring
        if (hasCharge) {
          ctx.fillStyle = `rgba(${abilityRingRgb}, ${(0.48 + idleProgress * 0.36).toFixed(3)})`;
          drawPixelArcDots(ctx, 0, 0, snappedR, 0, Math.PI * 2, idleProgress > 0.35 ? 6 : 8, 2);
        } else {
          ctx.fillStyle = `rgba(${abilityRingRgb}, 0.68)`;
          drawPixelArc(
            ctx,
            0,
            0,
            snappedR,
            -Math.PI / 2,
            -Math.PI / 2 + Math.PI * 2 * rechargeProgress,
            2,
            1
          );
        }

        // Small outlined pixel charge pips on top edge when holding multiple max totem charges
        if (this.stats.totemCharges > 1) {
          const gap = 0.3;
          const startA = -Math.PI / 2 - ((this.stats.totemCharges - 1) * gap) / 2;
          for (let c = 0; c < this.stats.totemCharges; c++) {
            const ang = startA + c * gap;
            const px = Math.round((Math.cos(ang) * (snappedR + 6)) / 2) * 2;
            const py = Math.round((Math.sin(ang) * (snappedR + 6)) / 2) * 2;
            ctx.fillStyle = '#0B1020';
            ctx.fillRect(px - 4, py - 4, 8, 8);
            ctx.fillStyle = c < this.totemAvailableCharges ? abilityRingHex : '#2D3648';
            ctx.fillRect(px - 2, py - 2, 4, 4);
          }
        }
      }
      ctx.restore();
    }

    const trim = getHeroFactionTrim(this.factionId);
    const sprites = getHeroSprites();
    const isCasting = this.heroCastTimer > 0 && this.phase === 'playing';
    const castProgress = isCasting ? 1 - this.heroCastTimer / Math.max(0.01, this.heroCastMax) : 0;
    const speed = Math.hypot(this.heroMoveVx, this.heroMoveVy);
    const moveFactor = Math.min(1, speed / 150);

    // 1. Subtle ground contact shadow anchored directly under the pixel boots / hovering hem
    const bobLift = moveFactor * Math.abs(Math.sin(this.heroStridePhase)) * 3.0;
    const isConduitMoving = this.classId === 'conduit' && moveFactor > 0.14;
    const conduitHoverShadow = isConduitMoving && !isCasting;
    const playerShadowDrop = getLowGravityShadowDropPx(
      this.isLowGravityVisualActive(),
      this.arenaRenderer.getReducedMotion()
    );
    const pDetached = playerShadowDrop > 0;
    const pShadowScale = pDetached ? 0.76 : 1;
    ctx.save();
    if (this.classId === 'firewall') {
      ctx.fillStyle = pDetached ? 'rgba(11, 16, 32, 0.28)' : 'rgba(2, 6, 18, 0.56)';
      const sw = Math.max(8, Math.round((20 - bobLift * 0.45) / 2) * 2 - (pDetached ? 4 : 0));
      ctx.fillRect(-sw, 12 + playerShadowDrop, sw * 2, pDetached ? 3 : 4);
      ctx.fillRect(-sw + 4, 16 + playerShadowDrop, (sw - 4) * 2, 2);
      if (!pDetached) {
        ctx.fillRect(-sw + 6, 10, (sw - 6) * 2, 2);
      }
    } else if (this.classId === 'conduit') {
      // One step smaller and lighter while hovering (further detached under Low-Gravity)
      ctx.fillStyle = pDetached
        ? 'rgba(11, 16, 32, 0.26)'
        : conduitHoverShadow
          ? 'rgba(2, 6, 18, 0.36)'
          : 'rgba(2, 6, 18, 0.56)';
      const sw = Math.max(6, Math.round(((conduitHoverShadow ? 11 : 14) * pShadowScale) / 2) * 2);
      const sy = 12 + playerShadowDrop;
      ctx.fillRect(-sw, sy, sw * 2, pDetached ? 3 : 4);
      ctx.fillRect(-sw + 4, sy + (pDetached ? 3 : 4), Math.max(4, (sw - 4) * 2), 2);
    } else {
      ctx.fillStyle = pDetached ? 'rgba(11, 16, 32, 0.28)' : 'rgba(2, 6, 18, 0.56)';
      const sw = Math.max(6, Math.round(((14 - bobLift * 0.45) * pShadowScale) / 2) * 2);
      const sy = 12 + playerShadowDrop;
      ctx.fillRect(-sw, sy, sw * 2, pDetached ? 3 : 4);
      ctx.fillRect(-sw + 4, sy + (pDetached ? 3 : 4), Math.max(4, (sw - 4) * 2), 2);
    }
    ctx.restore();

    // 2. Expanding class-elemental sigil ring during ability/super cast pose
    if (isCasting) {
      ctx.save();
      const sigilColor =
        this.heroCastKind === 'super'
          ? cp.primary
          : this.classId === 'conduit'
          ? cp.sanctuary ?? '#fbbf24'
          : cp.secondary;
      const sigilR = 14 + castProgress * (this.heroCastKind === 'super' ? 30 : 20);
      ctx.globalAlpha = Math.max(0, 1 - castProgress) * 0.78;
      if (this.classId === 'firewall') {
        ctx.fillStyle = '#0B1020';
        drawPixelArcDots(ctx, 0, -4, sigilR, 0, Math.PI * 2, 8, 4);
        ctx.fillStyle = this.heroCastKind === 'super' ? '#fde68a' : '#fb923c';
        drawPixelArcDots(ctx, 0, -4, sigilR, 0, Math.PI * 2, 8, 2);
      } else {
        const snappedSigilR = Math.round(sigilR / 2) * 2;
        ctx.imageSmoothingEnabled = false;
        ctx.fillStyle = sigilColor;
        drawPixelArc(
          ctx,
          0,
          -4,
          snappedSigilR,
          0,
          Math.PI * 2,
          2,
          this.heroCastKind === 'super' ? 2 : 1
        );
      }
      ctx.restore();
    }

    // 3. True pixel-art character sprite (Firewall or Conduit)
    if (this.classId === 'firewall') {
      const slamFrame = this.getFirewallSlamFrame();
      const isMoving = moveFactor > 0.14;
      const isShieldUp =
        slamFrame === null &&
        (this.firewallShieldUpTimer > 0 || (this.barricades.length > 0 && !isMoving));
      const fwView: HeroView =
        slamFrame !== null
          ? 'side'
          : isShieldUp
          ? 'front'
          : isMoving && this.heroView !== 'back'
          ? 'side'
          : this.heroView;
      const fwFlipX: 1 | -1 = fwView === 'back' ? 1 : this.heroFacingDir;
      const fwWeaponId = this.weapon?.id ?? 'stormcaller';
      const fwWeaponPose = getWeaponHeroPose(fwWeaponId);
      const fwSkinId = this.getActivePaletteSkinId('firewall');
      const fwArmed =
        slamFrame === null
          ? getFirewallArmedFrame(
              fwWeaponPose,
              fwView,
              isShieldUp,
              isMoving,
              this.heroStridePhase,
              fwSkinId
            )
          : null;
      const fwBundle = fwArmed
        ? fwArmed.bundle
        : getFirewallFrame(
            {
              view: fwView,
              moving: isMoving,
              idlePhase: this.worldTime,
              stridePhase: this.heroStridePhase,
              shieldUp: isShieldUp,
              slamFrame,
            },
            fwSkinId
          );

      // Bulwark Anchor corner brackets under boots when anchored
      if (this.isFirewallAnchorActive() && this.phase === 'playing') {
        ctx.save();
        ctx.fillStyle = '#0B1020';
        const bx = 22;
        const by = 17;
        ctx.fillRect(-bx - 1, by - 5, 4, 8);
        ctx.fillRect(-bx - 1, by - 1, 8, 4);
        ctx.fillRect(bx - 3, by - 5, 4, 8);
        ctx.fillRect(bx - 7, by - 1, 8, 4);
        ctx.fillStyle = '#C9A24A';
        ctx.fillRect(-bx, by - 4, 2, 6);
        ctx.fillRect(-bx, by, 6, 2);
        ctx.fillRect(bx - 2, by - 4, 2, 6);
        ctx.fillRect(bx - 6, by, 6, 2);
        ctx.restore();
      }

      // Crisp pixel-art hard-light prow chevron during Breach Ram (zero vector strokes)
      if (this.breachRamActive && this.phase === 'playing') {
        const prowAng = Math.atan2(this.breachRamDirY, this.breachRamDirX);
        const pcx = Math.round(this.breachRamDirX * 10);
        const pcy = Math.round(this.breachRamDirY * 10);
        ctx.save();
        // Outer amber/brass ram guard
        ctx.fillStyle = '#0B1020';
        drawPixelArc(ctx, pcx, pcy, 30, prowAng - 0.84, prowAng + 0.84, 2, 3);
        ctx.fillStyle = this.kineticStacks > 0 ? '#E0B64A' : '#C9A24A';
        drawPixelArc(ctx, pcx, pcy, 30, prowAng - 0.78, prowAng + 0.78, 2, 1);

        // Inner molten amber / superheated orange shield prow
        ctx.fillStyle = '#0B1020';
        drawPixelArc(ctx, pcx, pcy, 24, prowAng - 0.92, prowAng + 0.92, 2, 4);
        ctx.fillStyle = '#fb923c';
        drawPixelArc(ctx, pcx, pcy, 24, prowAng - 0.86, prowAng + 0.86, 2, 2);
        ctx.fillStyle = '#fde68a';
        drawPixelArc(ctx, pcx, pcy, 25, prowAng - 0.62, prowAng + 0.62, 2, 1);

        // Snapped pixel ram nose tip
        const nx = Math.round((pcx + this.breachRamDirX * 30) / 2) * 2;
        const ny = Math.round((pcy + this.breachRamDirY * 30) / 2) * 2;
        ctx.fillStyle = '#fde68a';
        ctx.fillRect(nx - 2, ny - 2, 4, 4);

        // Crisp trailing pixel speed dashes behind boots
        const perpX = -this.breachRamDirY;
        const perpY = this.breachRamDirX;
        const dashPhase = Math.floor(this.worldTime * 18) % 2;
        ctx.fillStyle = dashPhase === 0 ? '#fde68a' : '#f59e0b';
        for (const side of [-10, 0, 10]) {
          const backDist = 18 + ((dashPhase + (side === 0 ? 1 : 0)) % 2) * 8;
          const sx = Math.round((-this.breachRamDirX * backDist + perpX * side) / 2) * 2;
          const sy = Math.round((-this.breachRamDirY * backDist + perpY * side) / 2) * 2;
          ctx.fillRect(sx - 2, sy - 2, 4, 2);
        }
        ctx.restore();
      }

      const recoilMag = this.phase === 'playing' && slamFrame === null ? p.recoil * 0.35 : 0;
      const recoilKickX = -Math.cos(p.angle) * recoilMag;
      const recoilKickY = -Math.sin(p.angle) * recoilMag * 0.35;
      const slamLiftY =
        slamFrame === 1 && this.slamKind === 'meteor' ? -14 : slamFrame === 2 ? 2 : 0;
      const tx = Math.round(recoilKickX);
      const ty = Math.round(-bobLift * 0.65 + recoilKickY + slamLiftY);

      ctx.save();
      ctx.translate(tx, ty);
      ctx.scale(fwFlipX, 1);

      if (fwBundle.sprite) {
        const activeFwSprite = fwBundle.sprite;
        const scale = FIREWALL_PIXEL_SCALE;
        const drawW = activeFwSprite.width * scale;
        const drawH = activeFwSprite.height * scale;
        const anchorX = fwArmed ? fwArmed.anchorX : FIREWALL_VIEW_BODY_ANCHOR_X[fwView];
        const drawX = -anchorX * scale;
        const drawY = -(FIREWALL_FRAME_H - FIREWALL_GROUND_OFFSET_PX - 8) * scale;
        ctx.imageSmoothingEnabled = false;
        ctx.shadowBlur = 0;
        ctx.drawImage(activeFwSprite, drawX, drawY, drawW, drawH);

        if (p.flash > 0 && fwBundle.flash) {
          ctx.globalAlpha = Math.min(0.85, p.flash * 4.5);
          ctx.drawImage(fwBundle.flash, drawX, drawY, drawW, drawH);
          ctx.globalAlpha = 1;
        }

        // Live per-weapon muzzle FX pinned straight to the baked barrel tip (matches Conduit)
        if (fwArmed && this.phase === 'playing') {
          const muzzleX = (fwArmed.muzzle.x - fwArmed.anchorX) * scale;
          const muzzleY = (fwArmed.muzzle.y - fwArmed.originY) * scale;
          this.renderHeroWeaponMuzzleFx(ctx, fwWeaponId, muzzleX, muzzleY);
        }
      } else {
        this.renderProceduralShamanFallback(ctx, trim, superReady, p.flash > 0);
      }
      ctx.restore();

      // Diegetic post-Ram empowered molten round pips floating beside Firewall's shoulder
      if (this.phase === 'playing' && this.slagMoltenShotsLeft > 0) {
        const pipCount = Math.min(6, this.slagMoltenShotsLeft);
        const bobStep = Math.round(Math.sin(this.worldTime * 7) * 1);
        for (let i = 0; i < pipCount; i++) {
          const px = Math.round(22 + (i % 3) * 0);
          const py = Math.round(-30 + i * 9 + bobStep + ((i % 2) === 0 ? 0 : 1));
          ctx.fillStyle = '#0B1020';
          ctx.fillRect(px - 4, py - 4, 8, 8);
          ctx.fillStyle = '#F59E0B';
          ctx.fillRect(px - 2, py - 2, 4, 4);
          ctx.fillStyle = '#FFE3A0';
          ctx.fillRect(px - 2, py - 2, 2, 2);
        }
      }

      ctx.restore();
      return;
    }

    const weaponId = this.weapon?.id ?? 'stormcaller';
    const weaponPose = getWeaponHeroPose(weaponId);
    const activeView: HeroView = this.heroView;
    const conduitSkinId = this.getActivePaletteSkinId('conduit');
    const poseBundle = getHeroPoseBundle(weaponPose, activeView, conduitSkinId);
    const muzzleAnchor = HERO_VIEW_MUZZLE[activeView][weaponPose];
    const flipX = this.getHeroSpriteFlipX(activeView);
    const castFrame = isCasting
      ? getConduitCastFrame(activeView, castProgress, this.heroCastMax, conduitSkinId)
      : null;

    const hover = computeConduitHoverOffsets(
      this.worldTime,
      isConduitMoving,
      isCasting,
      activeView,
      this.heroMoveVx
    );
    const recoilMag = this.phase === 'playing' && !isCasting ? p.recoil * 0.5 : 0;
    const recoilKickX = -Math.cos(p.angle) * recoilMag;
    const recoilKickY = -Math.sin(p.angle) * recoilMag * 0.45;
    const tx = Math.round(recoilKickX) + hover.leanWorldX;
    const ty = Math.round(recoilKickY) + hover.hoverWorldY;

    // Optional crisp cyan hover embers under the hem (2 frames every ~367ms, zero glow)
    drawConduitHoverEmbers(ctx, this.worldTime, hover.isHovering);

    ctx.save();
    ctx.translate(tx, ty);
    ctx.scale(flipX, 1);
    const activeSprite = castFrame ? castFrame.bundle.sprite : poseBundle.sprite;
    const activeFlash = castFrame ? castFrame.bundle.flash : poseBundle.flash;
    let debugMuzzleX: number | null = null;
    let debugMuzzleY: number | null = null;

    if (activeSprite) {
      const scale = HERO_PIXEL_SCALE;
      ctx.imageSmoothingEnabled = false;
      ctx.shadowBlur = 0;

      if (castFrame) {
        const castX = Math.round(castFrame.drawOffsetArtX * scale);
        const castY = Math.round(castFrame.drawOffsetArtY * scale);
        const castW = activeSprite.width * scale;
        const castH = activeSprite.height * scale;

        // New 5-frame cast animation (built-in 2px lift on release/hold; zero extra hover lift)
        ctx.drawImage(activeSprite, castX, castY, castW, castH);

        // FlashA on charge frame (1), FlashB on release frame (2), centered at hand
        if (castFrame.flash) {
          const fw = castFrame.flash.width * scale;
          const fh = castFrame.flash.height * scale;
          const fx = Math.round(castX + castFrame.handArtX * scale - fw / 2);
          const fy = Math.round(castY + castFrame.handArtY * scale - fh / 2);
          ctx.drawImage(castFrame.flash, fx, fy, fw, fh);
        }

        // Crisp silhouette hit flash matching the active cast frame
        if (p.flash > 0 && activeFlash) {
          ctx.globalAlpha = Math.min(0.85, p.flash * 4.5);
          ctx.drawImage(activeFlash, castX, castY, castW, castH);
          ctx.globalAlpha = 1;
        }
      } else {
        const drawW = activeSprite.width * scale;
        const drawH = activeSprite.height * scale;
        const drawX = -HERO_VIEW_BODY_ANCHOR_X[activeView] * scale;
        const drawY = -24 * scale;

        // Crisp pixel-art Conduit with baked 1px dark outline (#0B1020) and row-sheared hem sway
        drawConduitHoverSprite(
          ctx,
          activeSprite,
          drawX,
          drawY,
          scale,
          activeView,
          this.worldTime,
          isConduitMoving
        );

        // Crisp silhouette hit flash matching the active view, weapon pose & swaying hem
        if (p.flash > 0 && activeFlash) {
          ctx.globalAlpha = Math.min(0.85, p.flash * 4.5);
          drawConduitHoverSprite(
            ctx,
            activeFlash,
            drawX,
            drawY,
            scale,
            activeView,
            this.worldTime,
            isConduitMoving,
            activeSprite
          );
          ctx.globalAlpha = 1;
        }

        const muzzleX = drawX + drawW * (0.5 + muzzleAnchor.xFrac);
        const muzzleY = drawY + drawH * (0.5 + muzzleAnchor.yFrac);
        // Live visual-only per-weapon muzzle FX pinned right to the pixel barrel tip
        if (this.phase === 'playing') {
          this.renderHeroWeaponMuzzleFx(ctx, weaponId, muzzleX, muzzleY);
        }
      }

      // Compute debug muzzle from standing 44x32 geometry so it always matches getHeroMuzzleWorld()
      const standW = (poseBundle.sprite?.width ?? 44) * scale;
      const standH = (poseBundle.sprite?.height ?? 32) * scale;
      const standX = -HERO_VIEW_BODY_ANCHOR_X[activeView] * scale;
      const standY = -24 * scale;
      const mLx = standX + standW * (0.5 + muzzleAnchor.xFrac);
      const mLy = standY + standH * (0.5 + muzzleAnchor.yFrac);
      debugMuzzleX = tx + mLx * flipX;
      debugMuzzleY = ty + mLy;
    } else {
      // Resilient procedural hooded Space Shaman fallback (never an arrow)
      this.renderProceduralShamanFallback(ctx, trim, superReady, p.flash > 0);
    }
    ctx.restore();

    if (import.meta.env.DEV && this.devLegSeamDebug) {
      drawConduitHoverDebug(
        ctx,
        CONDUIT_HOVER_CONFIG.BELT_ROW[activeView],
        CONDUIT_HOVER_CONFIG.BOOT_TOP_ROW[activeView],
        HERO_PIXEL_SCALE,
        tx,
        ty,
        debugMuzzleX,
        debugMuzzleY
      );
    }

    ctx.restore();
  }

  private getHeroMuzzleWorld_Firewall(): { x: number; y: number } {
    const p = this.player;
    const weaponId = this.weapon?.id ?? 'stormcaller';
    const pose = getWeaponHeroPose(weaponId);
    const slamFrame = this.getFirewallSlamFrame();
    const speed = Math.hypot(this.heroMoveVx, this.heroMoveVy);
    const moveFactor = Math.min(1, speed / 150);
    const isMoving = moveFactor > 0.14;
    const isShieldUp =
      slamFrame === null &&
      (this.firewallShieldUpTimer > 0 || (this.barricades.length > 0 && !isMoving));
    const fwView: HeroView =
      slamFrame !== null
        ? 'side'
        : isShieldUp
        ? 'front'
        : isMoving && this.heroView !== 'back'
        ? 'side'
        : this.heroView;
    const fwFlipX: 1 | -1 = fwView === 'back' ? 1 : this.heroFacingDir;
    const bobLift = moveFactor * Math.abs(Math.sin(this.heroStridePhase)) * 3.0;
    const recoilMag = this.phase === 'playing' && slamFrame === null ? p.recoil * 0.35 : 0;
    const tx = Math.round(-Math.cos(p.angle) * recoilMag);
    const ty = Math.round(-bobLift * 0.65 - Math.sin(p.angle) * recoilMag * 0.35);

    const armed = getFirewallArmedFrame(
      pose,
      fwView,
      isShieldUp,
      isMoving,
      this.heroStridePhase,
      this.getActivePaletteSkinId('firewall')
    );
    const scale = FIREWALL_PIXEL_SCALE;
    const localX = (armed.muzzle.x - armed.anchorX) * scale * fwFlipX;
    const localY = (armed.muzzle.y - armed.originY) * scale;
    return {
      x: p.x + tx + localX,
      y: p.y + ty + localY,
    };
  }

  private getGlitchPlayerPoseLayout(): {
    bundle: HeroPoseBundle;
    anchorX: number;
    view: HeroView;
    flipX: 1 | -1;
    tx: number;
    ty: number;
    recoilTy: number;
    stepBobArtPx: number;
    muzzleLocalX: number;
    muzzleLocalY: number;
    composite: GlitchCompositeWalkFrame | null;
  } {
    const p = this.player;
    const speed = Math.hypot(this.heroMoveVx, this.heroMoveVy);
    const isMoving = speed > 20;
    const isCastingSuper =
      this.heroCastTimer > 0 && this.heroCastKind === 'super' && this.phase === 'playing';
    const castProg = isCastingSuper
      ? 1 - this.heroCastTimer / Math.max(0.01, this.heroCastMax)
      : 0;
    const superFrame: 0 | 1 | 2 | null = isCastingSuper
      ? (Math.min(2, Math.floor(castProg * 3)) as 0 | 1 | 2)
      : null;
    const isLunging = this.dashTimer > 0 && this.phase === 'playing' && superFrame === null;
    const lungeProg = isLunging
      ? 1 - this.dashTimer / Math.max(0.01, GLITCH_DASH_DURATION)
      : 0;
    const lungeFrame: 0 | 1 | 2 | null = isLunging
      ? (Math.min(2, Math.floor(lungeProg * 3)) as 0 | 1 | 2)
      : null;

    const view: HeroView =
      superFrame !== null
        ? 'front'
        : lungeFrame !== null
        ? 'side'
        : this.heroView;
    const flipX: 1 | -1 = view === 'back' || superFrame !== null ? 1 : this.heroFacingDir;
    const scale = GLITCH_PIXEL_SCALE;

    // Ability overrides (Echo Blink-Strike lunge & System Crash Super)
    const glitchSkinId = this.getActivePaletteSkinId('glitch');
    if (superFrame !== null || lungeFrame !== null) {
      const resolved = resolveGlitchFrame(
        {
          view,
          moving: isMoving,
          idlePhase: this.worldTime,
          walkDist: this.heroWalkDist,
          lungeFrame,
          echoFrame: null,
          superFrame,
        },
        glitchSkinId
      );
      return {
        bundle: resolved.bundle,
        anchorX: resolved.anchorX,
        view,
        flipX,
        tx: 0,
        ty: 0,
        recoilTy: 0,
        stepBobArtPx: 0,
        muzzleLocalX: flipX * 12 * scale,
        muzzleLocalY: -7 * scale,
        composite: null,
      };
    }

    // Normal combat stance: baked across-body weapon sprites matching Conduit & Firewall.
    // When moving, composite cropped upper body + distance-driven leg frame (0px pop on stop/start).
    const weaponId = this.weapon?.id ?? 'stormcaller';
    const weaponPose = getWeaponHeroPose(weaponId);
    const armed = getGlitchArmedFrame(weaponPose, view, glitchSkinId);
    const composite = isMoving
      ? getGlitchCompositeWalkFrame(weaponPose, view, this.heroWalkDist, glitchSkinId)
      : null;

    const stepBobArtPx = composite
      ? composite.upperBobArtPx
      : isMoving &&
        Math.floor(Math.max(0, this.heroWalkDist) / GLITCH_RUN_STEP_DIST_PX) % 2 === 1
      ? -1
      : 0;
    const stepBobY = stepBobArtPx * scale;
    const recoilMag = this.phase === 'playing' ? p.recoil * 0.35 : 0;
    const tx = Math.round(-Math.cos(p.angle) * recoilMag);
    const recoilTy = Math.round(-Math.sin(p.angle) * recoilMag * 0.35);
    const ty = recoilTy + stepBobY;

    const muzzleLocalX = (armed.muzzle.x - armed.anchorX) * scale * flipX;
    const muzzleLocalY = (armed.muzzle.y - armed.originY) * scale;

    return {
      bundle: armed.bundle,
      anchorX: armed.anchorX,
      view,
      flipX,
      tx,
      ty,
      recoilTy,
      stepBobArtPx,
      muzzleLocalX,
      muzzleLocalY,
      composite,
    };
  }

  private renderGlitchPlayer(ctx: CanvasRenderingContext2D): void {
    const p = this.player;
    const blinkSkip =
      this.dashTimer <= 0 && p.invulnTimer > 0 && Math.floor(this.worldTime * 18) % 2 === 0;
    if (blinkSkip) return;

    const layout = this.getGlitchPlayerPoseLayout();
    const scale = GLITCH_PIXEL_SCALE;
    const stepTick = Math.floor(this.worldTime * 8);

    const isStealthed =
      this.classId === 'glitch' && this.glitchStealthTimer > 0 && this.phase === 'playing';
    const flickerTick = Math.floor(this.worldTime * 24);
    const stealthAlpha =
      flickerTick % 3 === 0 ? 0.3 : flickerTick % 3 === 1 ? 0.39 : 0.34;
    const ghostTintColor = flickerTick % 2 === 0 ? GLITCH_PALETTE.violetLight : GLITCH_PALETTE.violetMid;
    const ghostEchoOffsetX = isStealthed
      ? flickerTick % 4 === 0
        ? 2
        : flickerTick % 4 === 2
        ? -2
        : 0
      : 0;

    ctx.save();
    ctx.translate(Math.round(p.x), Math.round(p.y));
    this.renderPlayerOverclockAura(ctx);
    ctx.imageSmoothingEnabled = false;
    ctx.shadowBlur = 0;
    ctx.globalAlpha = isStealthed ? stealthAlpha : 1;

    // 1. Crisp solid pixel ground shadow (no gradients, no alpha fades, no ellipse; detached under Low-Gravity)
    const glitchShadowDrop = getLowGravityShadowDropPx(
      this.isLowGravityVisualActive(),
      this.arenaRenderer.getReducedMotion()
    );
    if (glitchShadowDrop > 0) {
      ctx.fillStyle = 'rgba(11, 16, 32, 0.34)';
      ctx.fillRect(-12, 12 + glitchShadowDrop, 24, 3);
      ctx.fillRect(-8, 15 + glitchShadowDrop, 16, 2);
    } else {
      ctx.fillStyle = GLITCH_PALETTE.outline;
      ctx.fillRect(-16, 12, 32, 4);
      ctx.fillRect(-12, 16, 24, 2);
    }

    // 2. Super-ready stepped corner pixel brackets at boots (zero smooth glow/gradients)
    if (this.superCharge >= SUPER_CHARGE_NEEDED && this.phase === 'playing') {
      const col = stepTick % 2 === 0 ? GLITCH_PALETTE.violetMid : GLITCH_PALETTE.silver;
      const bx = 20;
      const by = 18;
      ctx.fillStyle = GLITCH_PALETTE.outline;
      ctx.fillRect(-bx - 1, by - 5, 4, 8);
      ctx.fillRect(-bx - 1, by - 1, 8, 4);
      ctx.fillRect(bx - 3, by - 5, 4, 8);
      ctx.fillRect(bx - 7, by - 1, 8, 4);
      ctx.fillStyle = col;
      ctx.fillRect(-bx, by - 4, 2, 6);
      ctx.fillRect(-bx, by, 6, 2);
      ctx.fillRect(bx - 2, by - 4, 2, 6);
      ctx.fillRect(bx - 6, by, 6, 2);
    }

    // 3. Stepped pixel charge pips (zero smooth vector arcs)
    if (this.phase === 'playing' && this.stats.totemCharges > 0) {
      const gap = 8;
      const totalW = (this.stats.totemCharges - 1) * gap;
      for (let c = 0; c < this.stats.totemCharges; c++) {
        const px = Math.round(-totalW / 2 + c * gap);
        const py = 22;
        ctx.fillStyle = GLITCH_PALETTE.outline;
        ctx.fillRect(px - 3, py - 3, 6, 6);
        ctx.fillStyle =
          c < this.totemAvailableCharges ? GLITCH_PALETTE.violetMid : GLITCH_PALETTE.violetDeep;
        ctx.fillRect(px - 2, py - 2, 4, 4);
      }
    }

    const drawGlitchBundle = (
      bundle: HeroPoseBundle,
      drawX: number,
      drawY: number
    ) => {
      const spr = bundle.sprite;
      if (!spr) return;
      const drawW = spr.width * scale;
      const drawH = spr.height * scale;
      if (isStealthed) {
        const ghost = this.getTintedGhostSprite(spr, ghostTintColor);
        // Ghosted base sprite + flickering cyan/violet silhouette overlay (~30–40% opacity)
        ctx.globalAlpha = stealthAlpha * 0.72;
        ctx.drawImage(spr, drawX, drawY, drawW, drawH);
        ctx.globalAlpha = stealthAlpha;
        ctx.drawImage(ghost, drawX, drawY, drawW, drawH);
      } else {
        ctx.globalAlpha = 1;
        ctx.drawImage(spr, drawX, drawY, drawW, drawH);
      }

      // Stepped solid hit flash (zero smooth alpha fade)
      if (p.flash > 0 && bundle.flash && Math.floor(p.flash * 20) % 2 === 1) {
        ctx.drawImage(bundle.flash, drawX, drawY, drawW, drawH);
      }
    };

    if (layout.composite) {
      const comp = layout.composite;
      // 1. Leg layer (planted — no upper-body bob)
      ctx.save();
      ctx.translate(layout.tx + ghostEchoOffsetX, layout.recoilTy);
      ctx.scale(layout.flipX, 1);
      ctx.imageSmoothingEnabled = false;
      drawGlitchBundle(
        comp.legs,
        Math.round(-comp.legAnchorX * scale),
        Math.round((comp.hipLineRow - comp.originY) * scale)
      );
      ctx.restore();

      // 2. Cropped upper-body layer (includes overhanging coat/scarf/weapons + Up-frame bob)
      ctx.save();
      ctx.translate(layout.tx + ghostEchoOffsetX, layout.ty);
      ctx.scale(layout.flipX, 1);
      ctx.imageSmoothingEnabled = false;
      drawGlitchBundle(
        comp.upper,
        Math.round(-comp.anchorX * scale),
        Math.round(-comp.originY * scale)
      );
      ctx.restore();
    } else if (layout.bundle.sprite) {
      ctx.save();
      ctx.translate(layout.tx + ghostEchoOffsetX, layout.ty);
      ctx.scale(layout.flipX, 1);
      ctx.imageSmoothingEnabled = false;
      drawGlitchBundle(
        layout.bundle,
        Math.round(-layout.anchorX * scale),
        Math.round(-GLITCH_ORIGIN_Y * scale)
      );
      ctx.restore();
    } else {
      const trim = getHeroFactionTrim(this.factionId);
      this.renderProceduralShamanFallback(
        ctx,
        trim,
        this.superCharge >= SUPER_CHARGE_NEEDED,
        p.flash > 0
      );
    }

    if (import.meta.env.DEV && this.devLegSeamDebug) {
      ctx.save();
      ctx.translate(layout.tx + ghostEchoOffsetX, layout.recoilTy);
      drawGlitchLegSeamDebug(
        ctx,
        COMPOSITE_WALK_CONFIG.glitch.hipLineRow,
        GLITCH_ORIGIN_Y,
        scale,
        layout.stepBobArtPx
      );
      ctx.restore();
    }

    ctx.restore();
  }

  private getHeroMuzzleWorld_Glitch(): { x: number; y: number } {
    const layout = this.getGlitchPlayerPoseLayout();
    return {
      x: Math.round(this.player.x) + layout.tx + layout.muzzleLocalX,
      y: Math.round(this.player.y) + layout.ty + layout.muzzleLocalY,
    };
  }

  private renderCompilerPlayer(ctx: CanvasRenderingContext2D): void {
    const p = this.player;
    const blinkSkip =
      this.dashTimer <= 0 && p.invulnTimer > 0 && Math.floor(this.worldTime * 18) % 2 === 0;
    if (blinkSkip) return;

    const scale = COMPILER_PIXEL_SCALE;
    const isCasting = this.heroCastTimer > 0 && this.phase === 'playing';
    const castProg = isCasting ? 1 - this.heroCastTimer / Math.max(0.01, this.heroCastMax) : 0;
    const castFrame = isCasting ? Math.min(2, Math.floor(castProg * 3)) : null;

    const view: HeroView = isCasting ? 'front' : this.heroView;
    const flipX: 1 | -1 = view === 'back' ? (this.heroFacingDir === 1 ? -1 : 1) : this.heroFacingDir;

    ctx.save();
    ctx.translate(Math.round(p.x), Math.round(p.y));
    this.renderPlayerOverclockAura(ctx);
    ctx.imageSmoothingEnabled = false;
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;

    // Ground shadow (detached under Low-Gravity)
    const compShadowDrop = getLowGravityShadowDropPx(
      this.isLowGravityVisualActive(),
      this.arenaRenderer.getReducedMotion()
    );
    const compShadowScale = compShadowDrop > 0 ? 0.76 : 1;
    const compSw = Math.max(6, Math.round((14 * compShadowScale) / 2) * 2);
    ctx.fillStyle = compShadowDrop > 0 ? 'rgba(11, 16, 32, 0.28)' : 'rgba(2, 6, 18, 0.56)';
    ctx.fillRect(-compSw, 12 + compShadowDrop, compSw * 2, compShadowDrop > 0 ? 3 : 4);
    ctx.fillRect(-compSw + 4, 12 + compShadowDrop + (compShadowDrop > 0 ? 3 : 4), Math.max(4, (compSw - 4) * 2), 2);

    const isDroneOverclocked = !this.compilerSuperActive && this.compilerDroneOverclockTimer > 0;
    const dronePulse = isDroneOverclocked ? 0.5 + 0.5 * Math.sin(this.worldTime * 18) : 0;

    const drawDrone = (drone: (typeof this.compilerDrones)[number]) => {
      const isFiring = drone.fireAnimTimer > 0;
      const frameIdx = isFiring
        ? Math.min(1, Math.floor((0.2 - drone.fireAnimTimer) * 10))
        : Math.floor(this.worldTime * 8) % 4;
      const droneBundle = getCompilerDroneFrame(isFiring ? 'fire' : 'hover', frameIdx);
      if (!droneBundle || !droneBundle.sprite) return;
      const spr = droneBundle.sprite;
      const dw = spr.width * scale;
      const dh = spr.height * scale;
      ctx.save();
      ctx.translate(Math.round(drone.x - p.x), Math.round(drone.y - p.y));
      if (isDroneOverclocked) {
        const outerR = Math.round(11 + dronePulse * 3);
        ctx.fillStyle = `rgba(16, 185, 129, ${(0.20 + dronePulse * 0.16).toFixed(3)})`;
        ctx.fillRect(-outerR, -outerR, outerR * 2, outerR * 2);
        ctx.strokeStyle = COMPILER_PALETTE.casingDark;
        ctx.lineWidth = 3;
        ctx.strokeRect(-outerR, -outerR, outerR * 2, outerR * 2);
        ctx.strokeStyle = `rgba(167, 243, 208, ${(0.72 + dronePulse * 0.28).toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.strokeRect(-outerR, -outerR, outerR * 2, outerR * 2);
      }
      ctx.scale(drone.facingDir, 1);
      ctx.drawImage(spr, -dw * 0.5, -dh * 0.5, dw, dh);
      ctx.restore();
    };

    const drawFusedBar = (frameIdx: number) => {
      const barBundle = getCompilerFusedArrayFrame(Math.max(0, Math.min(2, frameIdx)));
      if (!barBundle || !barBundle.sprite) return;
      const barSpr = barBundle.sprite;
      const dw = barSpr.width * scale;
      const dh = barSpr.height * scale;
      ctx.drawImage(barSpr, Math.round(-dw * 0.5), Math.round(-42 - dh * 0.5), dw, dh);
    };

    if (this.compilerSuperActive) {
      if (this.compilerSuperPhase === 'fusing') {
        const fuseProg = 1 - Math.max(0, this.compilerSuperPhaseTimer) / 0.3;
        if (fuseProg < 0.45) {
          for (const drone of this.compilerDrones) {
            drawDrone(drone);
          }
        } else {
          const fuseFrame = Math.min(2, Math.floor(((fuseProg - 0.45) / 0.55) * 3));
          drawFusedBar(fuseFrame);
        }
      } else if (this.compilerSuperPhase === 'firing') {
        drawFusedBar(2);
      } else if (this.compilerSuperPhase === 'returning') {
        for (const drone of this.compilerDrones) {
          drawDrone(drone);
        }
      }
    } else {
      for (const drone of this.compilerDrones) {
        if (drone.y <= p.y) {
          drawDrone(drone);
        }
      }
    }

    let bundle: HeroPoseBundle | null = null;
    let anchorX = COMPILER_ANCHOR_X;
    let originY = COMPILER_ORIGIN_Y;

    if (castFrame !== null) {
      bundle = resolveCompilerCastFrame(castFrame);
    } else {
      const weaponId = this.weapon?.id ?? 'stormcaller';
      const weaponPose = getWeaponHeroPose(weaponId);
      const armed = getCompilerArmedFrame(weaponPose, view);
      bundle = armed.bundle;
      anchorX = armed.anchorX;
      originY = armed.originY;
    }

    const spr = bundle?.sprite;
    if (spr) {
      ctx.save();
      ctx.scale(flipX, 1);
      const drawW = spr.width * scale;
      const drawH = spr.height * scale;
      const drawX = -anchorX * scale;
      const drawY = -originY * scale;
      ctx.drawImage(spr, drawX, drawY, drawW, drawH);

      if (p.flash > 0 && bundle?.flash && Math.floor(p.flash * 20) % 2 === 1) {
        ctx.drawImage(bundle.flash, drawX, drawY, drawW, drawH);
      }
      ctx.restore();
    }

    if (!this.compilerSuperActive) {
      for (const drone of this.compilerDrones) {
        if (drone.y > p.y) {
          drawDrone(drone);
        }
      }
    }

    ctx.restore();
  }

  private getHeroMuzzleWorld_Compiler(): { x: number; y: number } {
    const p = this.player;
    const weaponId = this.weapon?.id ?? 'stormcaller';
    const weaponPose = getWeaponHeroPose(weaponId);
    const view: HeroView = this.heroView;
    const flipX = view === 'back' ? (this.heroFacingDir === 1 ? -1 : 1) : this.heroFacingDir;
    const armed = getCompilerArmedFrame(weaponPose, view);
    const scale = COMPILER_PIXEL_SCALE;
    const localX = (armed.muzzle.x - armed.anchorX) * scale * flipX;
    const localY = (armed.muzzle.y - armed.originY) * scale;
    return {
      x: Math.round(p.x) + localX,
      y: Math.round(p.y) + localY,
    };
  }

  // ==================== THE FIREWALL KIT ====================
  private isFirewallAnchorActive(): boolean {
    return this.classId === 'firewall' && this.phase === 'playing' && this.idleTime >= FIREWALL_ANCHOR_DELAY;
  }

  private getFirewallMaxKineticStacks(): number {
    return FIREWALL_MAX_KINETIC_STACKS + this.stats.maxKineticBonus;
  }

  private addKineticStack(amount: number): void {
    if (this.classId !== 'firewall' || amount <= 0) return;
    this.kineticStacks = Math.min(this.getFirewallMaxKineticStacks(), this.kineticStacks + amount);
    this.kineticDecayTimer = 4.0;
    this.kineticTickAccum = 0;
    this.incrementAchievement('firewall', 'firewall_kinetic_stacks', amount);
  }

  private getFirewallSlamFrame(): 0 | 1 | 2 | null {
    if (this.classId !== 'firewall' || this.slamAnimTimer <= 0 || this.slamAnimDuration <= 0) {
      return null;
    }
    const progress = 1 - this.slamAnimTimer / this.slamAnimDuration;
    if (this.slamKind === 'ram') {
      if (progress < 0.18) return 0;
      if (progress < 0.72) return 1;
      return 2;
    }
    // meteor slam: wind-up -> mid-air lunge -> heavy ground slam impact
    if (progress < 0.22) return 0;
    if (progress < 0.56) return 1;
    return 2;
  }

  private deployAegisBarricade(targetX?: number, targetY?: number): boolean {
    let faceAngle = this.player.angle;
    if (
      targetX !== undefined &&
      targetY !== undefined &&
      Math.hypot(targetX - this.player.x, targetY - this.player.y) > 1
    ) {
      faceAngle = Math.atan2(targetY - this.player.y, targetX - this.player.x);
    } else {
      const threatRange = 380;
      const nearest = this.findNearestTarget(this.player.x, this.player.y, undefined, threatRange);
      if (nearest) {
        faceAngle = Math.atan2(nearest.y - this.player.y, nearest.x - this.player.x);
      }
    }

    const offsetDist = 44;
    const rawX = this.player.x + Math.cos(faceAngle) * offsetDist;
    const rawY = this.player.y + Math.sin(faceAngle) * offsetDist;
    const pad = 26;
    const bx = Math.max(this.arena.x + pad, Math.min(this.arena.x + this.arena.w - pad, rawX));
    const by = Math.max(this.arena.y + pad, Math.min(this.arena.y + this.arena.h - pad, rawY));

    while (this.barricades.length >= Math.max(1, this.stats.totemCharges)) {
      this.barricades.shift();
    }

    const maxHp = 85 + this.room * 16 + this.stats.barricadeHpBonus;
    this.barricades.push({
      x: bx,
      y: by,
      angle: faceAngle,
      width: 112,
      arcRadius: 62,
      hp: maxHp,
      maxHp,
      life: this.stats.totemDuration,
      maxLife: this.stats.totemDuration,
      hitFlash: 0,
      healTimer: 0.5,
      apertureFlash: 0,
      meleeContactCooldowns: new Map(),
    });
    if (import.meta.env.DEV && this.runTelemetry) {
      this.runTelemetry.barricadesPlaced += 1;
    }

    const wasFull = this.totemAvailableCharges === this.stats.totemCharges;
    this.totemAvailableCharges -= 1;
    this.idleTime = 0;
    this.seekingTotemDelay = 0.45;
    if (wasFull || this.totemCooldownLeft <= 0) {
      this.totemCooldownLeft = this.stats.totemCooldown;
    }

    this.firewallShieldUpTimer = 0.65;
    if (Math.abs(Math.cos(faceAngle)) > 0.15) {
      this.heroFacingDir = Math.cos(faceAngle) >= 0 ? 1 : -1;
    }

    sound.playTotemDeploy();
    this.shockwaves.push({
      x: bx,
      y: by,
      radius: 8,
      maxRadius: 56,
      life: 0.28,
      maxLife: 0.28,
      color: '#f59e0b',
      lineWidth: 2.8,
    });
    this.spawnBurst(bx, by, '#fb923c', 14, 150);
    this.notifyBreakablesHit(bx, by, 56, 'ability');
    this.shakeIntensity = Math.max(this.shakeIntensity, 4.5);
    this.emitHud();
    return true;
  }

  private isPointOnBarricadeArc(px: number, py: number, b: AegisBarricade, tolerance = 14): boolean {
    // Center the curved shield slightly behind the barricade point so the arc bulges forward along b.angle
    const cx = b.x - Math.cos(b.angle) * (b.arcRadius - 8);
    const cy = b.y - Math.sin(b.angle) * (b.arcRadius - 8);
    const dx = px - cx;
    const dy = py - cy;
    const dist = Math.hypot(dx, dy);
    if (Math.abs(dist - b.arcRadius) > tolerance) return false;
    let diff = Math.atan2(dy, dx) - b.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    return Math.abs(diff) <= 0.88;
  }

  private tryBlockProjectileWithBarricade(p: Projectile): boolean {
    for (let i = this.barricades.length - 1; i >= 0; i--) {
      const b = this.barricades[i];
      if (!this.isPointOnBarricadeArc(p.x, p.y, b, p.radius + 14)) continue;
      b.hitFlash = 1;
      b.hp -= Math.max(6, p.damage * 0.7);
      if (import.meta.env.DEV && this.runTelemetry && p.damage > 0) {
        this.runTelemetry.shieldAbsorbedDamage += p.damage;
      }
      this.addKineticStack(1);
      this.addSuperCharge(28 * this.stats.superChargeRate);
      this.firewallShieldUpTimer = Math.max(this.firewallShieldUpTimer, 0.35);
      this.spawnBurst(p.x, p.y, '#fde68a', 6, 130);
      this.floatingTexts.push({
        x: p.x,
        y: p.y - 10,
        vy: -32,
        text: 'ABSORB',
        life: 0.38,
        maxLife: 0.38,
        color: '#fb923c',
        scale: 0.7,
      });
      if (b.hp <= 0) {
        this.spawnBurst(b.x, b.y, '#F59E0B', 18, 190);
        this.barricades.splice(i, 1);
      }
      return true;
    }
    return false;
  }

  private executeBreachRamSlam(): void {
    if (this.breachRamSlammed) return;
    this.breachRamSlammed = true;
    this.breachRamActive = false;

    const consumed = this.kineticStacks;
    this.kineticStacks = 0;
    this.kineticDecayTimer = 0;

    const slamRadius = 95 + consumed * 10 + this.stats.ramRadiusBonus;
    const baseDmg = Math.max(18, this.stats.damage * 1.9);
    const slamDmg = baseDmg * (1 + consumed * 0.22 + this.stats.ramDamageBonus);

    this.shakeIntensity = Math.max(this.shakeIntensity, 9 + consumed * 1.2);
    this.hitStopTimer = 0.032;
    this.firewallBraceTimer = this.FIREWALL_BRACE_DURATION;
    this.firewallShieldUpTimer = Math.max(this.firewallShieldUpTimer, 0.5);
    sound.playTotemDeploy();

    if (this.hasActiveSynergy('slag-and-shrapnel')) {
      this.slagMoltenShotsLeft = 3;
      sound.playSynergyProc('slag-and-shrapnel');
      this.spawnBurst(this.player.x, this.player.y, '#fbbf24', 12, 185);
      this.floatingTexts.push({
        x: this.player.x,
        y: this.player.y - 34,
        vy: -38,
        text: 'MOLTEN x3',
        life: 0.9,
        maxLife: 0.9,
        color: '#fbbf24',
        scale: 0.95,
      });
    }

    this.spawnFirewallSlamFx(this.player.x, this.player.y, slamRadius, 'ram', consumed > 0);
    this.notifyBreakablesHit(this.player.x, this.player.y, slamRadius, 'ability');
    this.spawnBurst(this.player.x, this.player.y, consumed > 0 ? '#E0B64A' : '#fde68a', 16, 210);
    this.shockwaves.push({
      x: this.player.x,
      y: this.player.y,
      radius: this.player.radius + 4,
      maxRadius: this.player.radius + 36,
      life: 0.28,
      maxLife: 0.28,
      color: '#F59E0B',
      lineWidth: 2.2,
    });

    let slamHits = 0;
    for (const e of this.enemies) {
      if (e.hp <= 0) continue;
      const dx = e.x - this.player.x;
      const dy = e.y - this.player.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= slamRadius + e.radius) {
        slamHits += 1;
        const nx = dist > 0.01 ? dx / dist : this.breachRamDirX;
        const ny = dist > 0.01 ? dy / dist : this.breachRamDirY;
        const push = e.kind === 'brute' ? 18 : 38;
        e.x = Math.max(this.arena.x + e.radius, Math.min(this.arena.x + this.arena.w - e.radius, e.x + nx * push));
        e.y = Math.max(this.arena.y + e.radius, Math.min(this.arena.y + this.arena.h - e.radius, e.y + ny * push));
        e.stunTimer = Math.max(e.stunTimer, e.kind === 'brute' ? 0.85 : 1.2);
        e.fracturedTimer = Math.max(e.fracturedTimer ?? 0, 4.0);
        if (this.classId === 'firewall') {
          this.incrementAchievement('firewall', 'firewall_ram_hits', 1);
        }
        this.damageEnemy(e, slamDmg, consumed >= 3, true, false);
      }
    }

    if (this.boss && this.boss.hp > 0) {
      const bDist = Math.hypot(this.boss.x - this.player.x, this.boss.y - this.player.y);
      if (bDist <= slamRadius + this.boss.radius) {
        slamHits += 1;
        this.boss.fracturedTimer = Math.max(this.boss.fracturedTimer ?? 0, 4.0);
        this.damageBoss(slamDmg, consumed >= 3, true, false);
      }
      if (this.boss && this.boss.hp > 0 && this.boss.arcNodes) {
        const liveCenter = this.getArcNodesLiveCenter(this.boss.arcNodes);
        if (Math.hypot(liveCenter.x - this.player.x, liveCenter.y - this.player.y) <= slamRadius + this.boss.arcNodes.orbitR) {
          this.boss.arcNodes.slowTimer = Math.max(this.boss.arcNodes.slowTimer ?? 0, 2.5);
        }
      }
    }
    if (slamHits > 0) {
      this.addKineticStack(slamHits);
    }
    this.emitHud();
  }

  private executeMeteorSlamLockdown(): void {
    this.slamKind = 'meteor';
    this.slamAnimDuration = 0.62;
    this.slamAnimTimer = 0.62;
    this.player.invulnTimer = Math.max(this.player.invulnTimer, 0.75);
    this.hitStopTimer = 0.055;
    this.shakeIntensity = Math.max(this.shakeIntensity, 16);
    this.screenFlash = 0.52;
    this.screenFlashColor = 'rgba(245, 158, 11, 1)';
    sound.playSuperBlast();

    const pulseR = 190;
    this.spawnFirewallSlamFx(this.player.x, this.player.y, pulseR, 'meteor', true);
    this.notifyBreakablesHit(this.player.x, this.player.y, pulseR, 'ability');

    // Clear enemy projectiles in radial pulse & convert into Kinetic Capacitance stacks
    let cleared = 0;
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      if (!pr.isEnemy) continue;
      if (Math.hypot(pr.x - this.player.x, pr.y - this.player.y) <= pulseR) {
        this.spawnBurst(pr.x, pr.y, '#fde68a', 4, 100);
        this.projectiles.splice(i, 1);
        cleared += 1;
      }
    }
    if (cleared > 0) this.addKineticStack(cleared);

    // Meteor Slam damage & knockback
    const dmg = this.stats.superDamage * 1.1;
    let enemiesStruck = 0;
    for (const e of [...this.enemies]) {
      if (e.hp <= 0) continue;
      const dx = e.x - this.player.x;
      const dy = e.y - this.player.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= pulseR + e.radius) {
        enemiesStruck += 1;
        const nx = dist > 0.01 ? dx / dist : 0;
        const ny = dist > 0.01 ? dy / dist : -1;
        const ramKnock = 42 * this.getKnockbackScale();
        const prevEx = e.x;
        const prevEy = e.y;
        e.x = Math.max(this.arena.x + e.radius, Math.min(this.arena.x + this.arena.w - e.radius, e.x + nx * ramKnock));
        e.y = Math.max(this.arena.y + e.radius, Math.min(this.arena.y + this.arena.h - e.radius, e.y + ny * ramKnock));
        this.observeLowGravEnemyKnockback(e.id, prevEx, prevEy, e.x, e.y);
        e.stunTimer = Math.max(e.stunTimer, 1.6);
        e.fracturedTimer = Math.max(e.fracturedTimer ?? 0, 4.0);
        this.damageEnemy(e, dmg, true, false, true);
      }
    }

    if (this.boss && this.boss.hp > 0) {
      const bDist = Math.hypot(this.boss.x - this.player.x, this.boss.y - this.player.y);
      if (bDist <= pulseR + this.boss.radius + 40) {
        const capped = Math.min(dmg, this.superBossCapRemaining);
        if (capped > 0) {
          enemiesStruck += 1;
          this.superBossCapRemaining -= capped;
          this.boss.fracturedTimer = Math.max(this.boss.fracturedTimer ?? 0, 4.0);
          this.damageBoss(capped, true, false, true);
        }
      }
    }

    if (enemiesStruck > 0) {
      this.addKineticStack(enemiesStruck);
    }

    // Deploy 6s (+ perk bonus) 360° Lockdown Hex-Dome & reinforce active barricades
    const domeDuration = 6.0 + this.stats.lockdownDurationBonus;
    this.lockdownDome = {
      x: this.player.x,
      y: this.player.y,
      radius: 128,
      life: domeDuration,
      maxLife: domeDuration,
    };
    for (const b of this.barricades) {
      b.hp = b.maxHp;
      b.life = b.maxLife;
      b.hitFlash = 1;
    }
  }

  private spawnFirewallSlamFx(
    x: number,
    y: number,
    maxRadius: number,
    kind: 'ram' | 'meteor',
    charged: boolean
  ): void {
    const crackCount = kind === 'meteor' ? 10 : 7;
    const cracks: Array<{ angle: number; lenFrac: number; gold: boolean }> = [];
    for (let i = 0; i < crackCount; i++) {
      const baseAngle = (i / crackCount) * Math.PI * 2;
      const jitter = (Math.random() - 0.5) * 0.28;
      cracks.push({
        angle: baseAngle + jitter,
        lenFrac: 0.48 + Math.random() * 0.42,
        gold: i % 2 === 0 || charged,
      });
    }
    const chunkCount = kind === 'meteor' ? 14 : 8;
    const palette = ['#fde68a', '#fb923c', '#C9A24A', '#f59e0b'];
    const chunks: Array<{ angle: number; speed: number; size: number; color: string; zSpeed: number }> = [];
    for (let i = 0; i < chunkCount; i++) {
      chunks.push({
        angle: Math.random() * Math.PI * 2,
        speed: 55 + Math.random() * (kind === 'meteor' ? 145 : 95),
        size: i % 3 === 0 ? 4 : 2,
        color: palette[i % palette.length],
        zSpeed: 55 + Math.random() * 65,
      });
    }
    const dur = kind === 'meteor' ? 0.72 : 0.48;
    this.firewallSlamFx.push({
      x: Math.round(x),
      y: Math.round(y),
      maxRadius,
      life: dur,
      maxLife: dur,
      kind,
      charged,
      cracks,
      chunks,
    });
  }

  private updateFirewallState(dt: number): void {
    if (this.firewallShieldUpTimer > 0) {
      this.firewallShieldUpTimer = Math.max(0, this.firewallShieldUpTimer - dt);
    }
    if (this.firewallBraceTimer > 0) {
      this.firewallBraceTimer = Math.max(0, this.firewallBraceTimer - dt);
    }
    for (let i = this.firewallSlamFx.length - 1; i >= 0; i--) {
      const fx = this.firewallSlamFx[i];
      fx.life -= dt;
      if (fx.life <= 0) this.firewallSlamFx.splice(i, 1);
    }
    if (this.slamAnimTimer > 0) {
      this.slamAnimTimer = Math.max(0, this.slamAnimTimer - dt);
      if (this.slamAnimTimer <= 0) this.slamKind = null;
    }

    // Slag & Shrapnel persistent molten barrel embers while shots are primed
    if (this.slagMoltenShotsLeft > 0 && Math.random() < dt * 11) {
      const muzzle = this.getHeroMuzzleWorld_Firewall();
      this.particles.push({
        x: muzzle.x + (Math.random() - 0.5) * 6,
        y: muzzle.y + (Math.random() - 0.5) * 6,
        vx: (Math.random() - 0.5) * 18,
        vy: -16 - Math.random() * 18,
        size: 2,
        life: 0.24,
        maxLife: 0.24,
        color: Math.random() < 0.45 ? '#fde68a' : '#f59e0b',
        glow: false,
      });
    }

    // Kinetic Capacitance decay after 4s idle without absorbing
    if (this.kineticStacks > 0) {
      if (this.kineticDecayTimer > 0) {
        this.kineticDecayTimer -= dt;
      } else {
        this.kineticTickAccum += dt;
        if (this.kineticTickAccum >= 1.0) {
          this.kineticTickAccum -= 1.0;
          this.kineticStacks = Math.max(0, this.kineticStacks - 1);
        }
      }
    }

    // Lockdown Protocol Hex-Dome timer
    if (this.lockdownDome) {
      this.lockdownDome.life -= dt;
      if (this.lockdownDome.life <= 0) {
        this.spawnBurst(this.lockdownDome.x, this.lockdownDome.y, '#f59e0b', 14, 130);
        this.lockdownDome = null;
      }
    }

    // Active Breach Ram prow projectile clearing & enemy collision
    if (this.breachRamActive && this.dashTimer > 0) {
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const pr = this.projectiles[i];
        if (!pr.isEnemy) continue;
        if (Math.hypot(pr.x - this.player.x, pr.y - this.player.y) <= this.player.radius + 32) {
          this.addKineticStack(1);
          this.addSuperCharge(22 * this.stats.superChargeRate);
          this.spawnBurst(pr.x, pr.y, '#FDE68A', 4, 120);
          this.projectiles.splice(i, 1);
        }
      }

      for (const e of this.enemies) {
        if (e.hp <= 0 || this.breachRamHitIds.has(e.id)) continue;
        if (Math.hypot(e.x - this.player.x, e.y - this.player.y) <= this.player.radius + e.radius + 14) {
          this.breachRamHitIds.add(e.id);
          if (e.kind === 'brute') {
            this.dashTimer = 0;
            this.executeBreachRamSlam();
            break;
          } else {
            this.addKineticStack(1);
            e.x = Math.max(this.arena.x + e.radius, Math.min(this.arena.x + this.arena.w - e.radius, e.x + this.breachRamDirX * 26));
            e.y = Math.max(this.arena.y + e.radius, Math.min(this.arena.y + this.arena.h - e.radius, e.y + this.breachRamDirY * 26));
            e.stunTimer = Math.max(e.stunTimer, 0.5);
            e.fracturedTimer = Math.max(e.fracturedTimer ?? 0, 4.0);
          }
        }
      }

      if (
        this.breachRamActive &&
        this.boss &&
        this.boss.hp > 0 &&
        Math.hypot(this.boss.x - this.player.x, this.boss.y - this.player.y) <=
          this.player.radius + this.boss.radius + 14
      ) {
        this.dashTimer = 0;
        this.executeBreachRamSlam();
      }
    } else if (this.breachRamActive && this.dashTimer <= 0) {
      this.executeBreachRamSlam();
    }

    // Update Aegis Barricades
    for (let i = this.barricades.length - 1; i >= 0; i--) {
      const b = this.barricades[i];
      b.life -= dt;
      if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - dt * 6);
      if ((b.apertureFlash ?? 0) > 0) b.apertureFlash = Math.max(0, (b.apertureFlash ?? 0) - dt * 6);
      if (b.life <= 0 || b.hp <= 0) {
        this.spawnBurst(b.x, b.y, '#f59e0b', 12, 120);
        this.barricades.splice(i, 1);
        continue;
      }

      // Tick per-enemy melee contact absorption cooldowns on this barricade
      if (b.meleeContactCooldowns && b.meleeContactCooldowns.size > 0) {
        for (const [eid, cd] of b.meleeContactCooldowns) {
          const nextCd = cd - dt;
          if (nextCd <= 0) b.meleeContactCooldowns.delete(eid);
          else b.meleeContactCooldowns.set(eid, nextCd);
        }
      }

      // Gently push melee enemies back off the hard-light arc and absorb periodic kinetic impacts
      for (const e of this.enemies) {
        if (e.hp <= 0) continue;
        if (this.isPointOnBarricadeArc(e.x, e.y, b, e.radius + 8)) {
          e.x = Math.max(this.arena.x + e.radius, Math.min(this.arena.x + this.arena.w - e.radius, e.x + Math.cos(b.angle) * 140 * dt));
          e.y = Math.max(this.arena.y + e.radius, Math.min(this.arena.y + this.arena.h - e.radius, e.y + Math.sin(b.angle) * 140 * dt));

          const cooldowns = (b.meleeContactCooldowns ??= new Map<number, number>());
          if (!cooldowns.has(e.id)) {
            cooldowns.set(e.id, 0.5);
            const knock = e.kind === 'brute' ? 8 : 16;
            e.x = Math.max(this.arena.x + e.radius, Math.min(this.arena.x + this.arena.w - e.radius, e.x + Math.cos(b.angle) * knock));
            e.y = Math.max(this.arena.y + e.radius, Math.min(this.arena.y + this.arena.h - e.radius, e.y + Math.sin(b.angle) * knock));
            b.hitFlash = 1;
            this.addKineticStack(1);
            this.spawnBurst(e.x, e.y, '#fde68a', 4, 110);
          }
        }
      }

      // Subtle Mender threshold heal when standing near the barricade
      b.healTimer -= dt;
      if (b.healTimer <= 0) {
        b.healTimer = 1.0;
        if (
          this.player.hp < this.stats.maxHp &&
          Math.hypot(this.player.x - b.x, this.player.y - b.y) <= 78
        ) {
          this.healPlayer(
            2 + Math.floor(getEffectiveTotemHealStat(this.stats.totemHeal) * 0.35),
            'totem',
            'other'
          );
        }
      }
    }
  }

  // ==================== THE GLITCH KIT ====================
  private getAggroTarget(fromX: number, fromY: number): {
    x: number;
    y: number;
    isPlayer: boolean;
  } {
    if (this.classId === 'glitch' && this.glitchStealthTimer > 0) {
      if (this.glitchDecoyMines.length > 0) {
        let best = this.glitchDecoyMines[0];
        let bestDist = Math.hypot(best.x - fromX, best.y - fromY);
        for (let i = 1; i < this.glitchDecoyMines.length; i++) {
          const m = this.glitchDecoyMines[i];
          const md = Math.hypot(m.x - fromX, m.y - fromY);
          if (md < bestDist) {
            bestDist = md;
            best = m;
          }
        }
        return { x: best.x, y: best.y, isPlayer: false };
      }
      if (this.glitchLastDecoyPos) {
        return { x: this.glitchLastDecoyPos.x, y: this.glitchLastDecoyPos.y, isPlayer: false };
      }
      return { x: fromX, y: fromY, isPlayer: false };
    }
    return { x: this.player.x, y: this.player.y, isPlayer: true };
  }

  private getTintedGhostSprite(
    spr: HTMLCanvasElement,
    tintColor: string
  ): HTMLCanvasElement {
    if (!this.glitchGhostCanvas) {
      this.glitchGhostCanvas = document.createElement('canvas');
    }
    const c = this.glitchGhostCanvas;
    if (c.width !== spr.width || c.height !== spr.height) {
      c.width = spr.width;
      c.height = spr.height;
    }
    const gctx = c.getContext('2d');
    if (!gctx) return spr;
    gctx.clearRect(0, 0, c.width, c.height);
    gctx.globalCompositeOperation = 'source-over';
    gctx.drawImage(spr, 0, 0);
    gctx.globalCompositeOperation = 'source-in';
    gctx.fillStyle = tintColor;
    gctx.fillRect(0, 0, c.width, c.height);
    gctx.globalCompositeOperation = 'source-over';
    return c;
  }

  private triggerGlitchAmbushBreakVfx(): void {
    this.glitchFx.addDecoyBurst(this.player.x, this.player.y, 26);
    this.spawnBurst(this.player.x, this.player.y, GLITCH_PALETTE.violetMid, 8, 150);
    this.spawnBurst(this.player.x, this.player.y, GLITCH_PALETTE.silver, 6, 130);
    this.shockwaves.push({
      x: this.player.x,
      y: this.player.y,
      radius: 6,
      maxRadius: 42,
      life: 0.22,
      maxLife: 0.22,
      color: GLITCH_PALETTE.violetLight,
      lineWidth: 2.2,
    });
    this.floatingTexts.push({
      x: this.player.x,
      y: this.player.y - 34,
      vy: -44,
      text: 'AMBUSH CRIT!',
      life: 0.85,
      maxLife: 0.85,
      color: GLITCH_PALETTE.violetLight,
      scale: 1.05,
    });
  }

  private deployGlitchDecoyMine(targetX?: number, targetY?: number): boolean {
    const rawX = targetX ?? this.player.x;
    const rawY = targetY ?? this.player.y;
    const pad = 24;
    const mx = Math.max(this.arena.x + pad, Math.min(this.arena.x + this.arena.w - pad, rawX));
    const my = Math.max(this.arena.y + pad, Math.min(this.arena.y + this.arena.h - pad, rawY));

    while (this.glitchDecoyMines.length >= Math.max(1, this.stats.totemCharges)) {
      const evicted = this.glitchDecoyMines.shift();
      if (evicted) this.detonateGlitchDecoy(evicted);
    }

    // Purple/Exotic Ghost Twin: manually dropping a decoy while an older decoy is active
    // primes the older decoy and emits a crisp silver-violet Phase Fracture pulse.
    if (this.stats.decoyPhaseFractureChain && this.glitchDecoyMines.length > 0) {
      for (const olderMine of this.glitchDecoyMines) {
        this.triggerGlitchDecoyPhaseFracturePulse(olderMine, mx, my);
        olderMine.fuseLeft = Math.min(olderMine.fuseLeft, 0.55);
      }
    }

    const fuse = Math.max(2.2, Math.min(3.8, this.stats.totemDuration));
    this.glitchDecoyMines.push({
      x: mx,
      y: my,
      fuseLeft: fuse,
      age: 0,
      alertDuration: 1.0,
    });
    if (import.meta.env.DEV && this.runTelemetry) {
      this.runTelemetry.decoysDropped += 1;
    }
    const wasStealthed = this.glitchStealthTimer > 0;
    this.glitchLastDecoyPos = { x: mx, y: my };
    this.glitchStealthTimer = this.GLITCH_STEALTH_DURATION;
    this.glitchPostStealthWindowTimer = 3.5;
    this.glitchDeployedDecoyInCurrentRoom = true;
    if (this.classId === 'glitch' && !wasStealthed) {
      const activeEnemiesCount =
        this.enemies.filter((e) => e.hp > 0 && (e.spawnDelay ?? 0) <= 0).length +
        (this.boss && this.boss.hp > 0 ? 1 : 0);
      if (activeEnemiesCount > 0) {
        this.incrementAchievement('glitch', 'glitch_aggro_drops', activeEnemiesCount);
      }
    }

    const wasFull = this.totemAvailableCharges === this.stats.totemCharges;
    this.totemAvailableCharges -= 1;
    this.idleTime = 0;
    this.seekingTotemDelay = 0.45;
    if (wasFull || this.totemCooldownLeft <= 0) {
      this.totemCooldownLeft = this.stats.totemCooldown;
    }

    sound.playGlitchPhaseStealthDrop();
    this.glitchFx.addDecoyBurst(mx, my, 24);
    this.spawnBurst(this.player.x, this.player.y, GLITCH_PALETTE.violetMid, 7, 115);
    this.spawnBurst(this.player.x, this.player.y, GLITCH_PALETTE.violetLight, 5, 95);
    this.emitHud();
    return true;
  }

  private triggerGlitchDecoyPhaseFracturePulse(
    mine: GlitchDecoyMineFx,
    newDecoyX: number,
    newDecoyY: number
  ): void {
    const pulseRadius = Math.max(76, this.stats.totemRadius * 0.85);
    const pulseDmg = Math.max(16, Math.round(this.stats.totemDamage * 1.45));

    this.shakeIntensity = Math.max(this.shakeIntensity, 4.2);
    this.glitchFx.addDecoyBurst(mine.x, mine.y, pulseRadius);
    this.glitchFx.addChainLeakLine(newDecoyX, newDecoyY, mine.x, mine.y);
    this.spawnBurst(mine.x, mine.y, GLITCH_PALETTE.silver, 7, 145);
    this.spawnBurst(mine.x, mine.y, GLITCH_PALETTE.violetLight, 6, 125);
    this.notifyBreakablesHit(mine.x, mine.y, pulseRadius, 'ability');

    for (const e of [...this.enemies]) {
      if (e.hp <= 0) continue;
      const dist = Math.hypot(e.x - mine.x, e.y - mine.y);
      if (dist <= pulseRadius + e.radius) {
        e.slowFxTimer = Math.max(e.slowFxTimer ?? 0, 1.8);
        e.crashFxTimer = Math.max(e.crashFxTimer ?? 0, 0.45);
        this.damageEnemy(e, pulseDmg, false, true, false);
      }
    }

    if (this.boss && this.boss.hp > 0) {
      const bDist = Math.hypot(this.boss.x - mine.x, this.boss.y - mine.y);
      if (bDist <= pulseRadius + this.boss.radius) {
        this.boss.fracturedTimer = Math.max(this.boss.fracturedTimer ?? 0, 1.2);
        this.damageBoss(pulseDmg, false, true, false);
      }
    }
  }

  private detonateGlitchDecoy(mine: GlitchDecoyMineFx, radiusMult = 1): void {
    const blastRadius = Math.max(85, this.stats.totemRadius * 0.92) * radiusMult;
    const blastDmg = Math.max(26, this.stats.totemDamage * 3.1);
    if (this.glitchStealthTimer > 0 && this.glitchDecoyMines.length === 0) {
      this.glitchLastDecoyPos = { x: mine.x, y: mine.y };
    }

    sound.playGlitchPhasePop();
    this.shakeIntensity = Math.max(this.shakeIntensity, 6.5);
    this.glitchFx.addDecoyBurst(mine.x, mine.y, blastRadius);
    this.notifyBreakablesHit(mine.x, mine.y, blastRadius, 'ability');

    for (const e of [...this.enemies]) {
      if (e.hp <= 0) continue;
      const dist = Math.hypot(e.x - mine.x, e.y - mine.y);
      if (dist <= blastRadius + e.radius) {
        e.stunTimer = Math.max(e.stunTimer, 0.85);
        e.slowFxTimer = Math.max(e.slowFxTimer ?? 0, 2.2);
        e.crashFxTimer = Math.max(e.crashFxTimer ?? 0, 0.55);
        this.damageEnemy(e, blastDmg, false, true, false);
      }
    }

    if (this.boss && this.boss.hp > 0) {
      const bDist = Math.hypot(this.boss.x - mine.x, this.boss.y - mine.y);
      if (bDist <= blastRadius + this.boss.radius) {
        this.damageBoss(blastDmg, false, true, false);
      }
    }
  }

  private updateGlitchState(dt: number): void {
    if (this.glitchStealthTimer > 0) {
      this.glitchStealthTimer = Math.max(0, this.glitchStealthTimer - dt);
      this.glitchPostStealthWindowTimer = Math.max(this.glitchPostStealthWindowTimer, 3.5);
      if (this.glitchStealthTimer <= 0) {
        this.glitchLastDecoyPos = null;
      }
    } else {
      if (this.glitchLastDecoyPos) {
        this.glitchLastDecoyPos = null;
      }
      if (this.glitchPostStealthWindowTimer > 0) {
        this.glitchPostStealthWindowTimer = Math.max(0, this.glitchPostStealthWindowTimer - dt);
      }
    }
    if (this.glitchPostCrashWindowTimer > 0) {
      this.glitchPostCrashWindowTimer = Math.max(0, this.glitchPostCrashWindowTimer - dt);
    }

    // Active Echo Blink-Strike dashes slice through enemies with Slow + Bleed + Phase Purge cleanup
    if (this.dashTimer > 0 && this.glitchBlinkActive) {
      const dashAng = Math.atan2(this.dashVy, this.dashVx);
      const baseSlashDmg = Math.max(24, this.stats.damage * 1.8);
      for (const e of [...this.enemies]) {
        if (e.hp <= 0 || this.glitchBlinkHitIds.has(e.id)) continue;
        const dist = Math.hypot(e.x - this.player.x, e.y - this.player.y);
        if (dist <= this.player.radius + e.radius + 26) {
          this.glitchBlinkHitIds.add(e.id);
          const isCorrupted = (e.crashFxTimer ?? 0) > 0 || (e.fracturedTimer ?? 0) > 0;
          const slashDmg = isCorrupted ? baseSlashDmg * 1.6 : baseSlashDmg;
          this.glitchFx.addSlashArc(e.x, e.y, dashAng, e.radius + (isCorrupted ? 26 : 20));
          e.slowFxTimer = Math.max(e.slowFxTimer ?? 0, 2.5);
          e.bleedFxTimer = Math.max(e.bleedFxTimer ?? 0, 3.0);
          if (isCorrupted) {
            // 1. Micro hit-stop & directional shake (crisp 0.038s weight matching Breach Ram)
            this.hitStopTimer = Math.max(this.hitStopTimer, 0.038);
            this.shakeIntensity = Math.max(this.shakeIntensity, 8.5);
            this.shakeDirX = Math.cos(dashAng) * 6.5;
            this.shakeDirY = Math.sin(dashAng) * 6.5;

            // 2. Crisp digital slice/chime sound trigger synchronized to hit-stop
            sound.playGlitchSliceChime();

            // 3. Sharp white/silver-violet slash line cutting through enemy along dash direction
            this.glitchFx.addCorruptedSlash(e.x, e.y, dashAng, Math.max(54, e.radius * 2.8 + 24));

            // 4. Horizontal pixel "glitch tear" bars (short 2px-tall slivers snapping left/right)
            for (let i = 0; i < 7; i++) {
              const offsetY = (i - 3) * (e.radius * 0.28);
              const dir = (i % 2 === 0 ? 1 : -1) * (140 + (e.id * 17 + i * 31) % 110);
              const barWidth = 14 + (e.id * 11 + i * 19) % 20;
              const col = i % 2 === 0 ? GLITCH_PALETTE.violetLight : GLITCH_PALETTE.silver;
              this.glitchFx.addTearBar(e.x + ((i % 3) - 1) * 4, e.y + offsetY, dir, barWidth, col);
            }

            // 5. Electric violet/white flash on enemy sprite
            e.corruptHitFlashTimer = 0.14;
            e.hitFlash = 1.0;

            this.spawnBurst(e.x, e.y, '#c4b5fd', 5, 160);
          }
          const willKill = e.hp <= slashDmg;
          this.damageEnemy(e, slashDmg, true, true, false, false, isCorrupted);
          if (isCorrupted) {
            this.dmgAccum.delete(e.id);
            this.floatingTexts.push({
              x: e.x + (Math.random() - 0.5) * 10,
              y: e.y - e.radius - 8,
              vy: -44,
              text: `${Math.round(slashDmg)}`,
              life: 0.52,
              maxLife: 0.52,
              color: '#c4b5fd', // bold silver-violet
              scale: 1.28,
            });
            if (willKill || e.hp <= 0) {
              this.floatingTexts.push({
                x: e.x,
                y: e.y - e.radius - 24,
                vy: -32,
                text: (e.id + Math.floor(this.worldTime * 10)) % 2 === 0 ? 'EXECUTE' : 'PURGE',
                life: 0.65,
                maxLife: 0.65,
                color: '#e2e8f0', // crisp silver-white execution tag
                scale: 1.08,
              });
            }
          }
          if (isCorrupted && this.glitchPhasePurgeDepth === 0) {
            this.triggerGlitchPhaseShockwave(e.x, e.y, e.id);
          }
        }
      }
      if (
        this.boss &&
        this.boss.hp > 0 &&
        !this.glitchBlinkHitIds.has(BOSS_ID) &&
        Math.hypot(this.boss.x - this.player.x, this.boss.y - this.player.y) <=
          this.player.radius + this.boss.radius + 24
      ) {
        this.glitchBlinkHitIds.add(BOSS_ID);
        const bossCorrupted = (this.boss.fracturedTimer ?? 0) > 0;
        const bossSlashDmg = bossCorrupted ? baseSlashDmg * 1.6 : baseSlashDmg;
        this.glitchFx.addSlashArc(
          this.boss.x,
          this.boss.y,
          dashAng,
          this.boss.radius * (bossCorrupted ? 0.78 : 0.65)
        );
        if (bossCorrupted) {
          this.hitStopTimer = Math.max(this.hitStopTimer, 0.038);
          this.shakeIntensity = Math.max(this.shakeIntensity, 8.5);
          this.shakeDirX = Math.cos(dashAng) * 7.0;
          this.shakeDirY = Math.sin(dashAng) * 7.0;
          sound.playGlitchSliceChime();
          this.glitchFx.addCorruptedSlash(
            this.boss.x,
            this.boss.y,
            dashAng,
            Math.max(76, this.boss.radius * 2.2)
          );
          for (let i = 0; i < 9; i++) {
            const offsetY = (i - 4) * (this.boss.radius * 0.22);
            const dir = (i % 2 === 0 ? 1 : -1) * (160 + (i * 29) % 120);
            const barWidth = 18 + (i * 17) % 24;
            const col = i % 2 === 0 ? GLITCH_PALETTE.violetLight : GLITCH_PALETTE.silver;
            this.glitchFx.addTearBar(
              this.boss.x + ((i % 3) - 1) * 6,
              this.boss.y + offsetY,
              dir,
              barWidth,
              col
            );
          }
          this.boss.corruptHitFlashTimer = 0.14;
          this.boss.hitFlash = 1.0;
          this.spawnBurst(this.boss.x, this.boss.y, '#c4b5fd', 8, 175);
        }
        const willKillBoss = this.boss.hp <= bossSlashDmg;
        const bossId = this.boss.id;
        const bossX = this.boss.x;
        const bossY = this.boss.y;
        const bossRadius = this.boss.radius;
        this.damageBoss(bossSlashDmg, true, true, false, bossCorrupted);
        if (bossCorrupted) {
          this.dmgAccum.delete(bossId);
          this.floatingTexts.push({
            x: bossX + (Math.random() - 0.5) * 14,
            y: bossY - bossRadius * 0.7,
            vy: -44,
            text: `${Math.round(bossSlashDmg)}`,
            life: 0.52,
            maxLife: 0.52,
            color: '#c4b5fd',
            scale: 1.28,
          });
          if (willKillBoss || !this.boss || this.boss.hp <= 0) {
            this.floatingTexts.push({
              x: bossX,
              y: bossY - bossRadius * 0.7 - 24,
              vy: -32,
              text: 'PURGE',
              life: 0.65,
              maxLife: 0.65,
              color: '#e2e8f0',
              scale: 1.12,
            });
          }
        }
        if (bossCorrupted && this.glitchPhasePurgeDepth === 0) {
          this.triggerGlitchPhaseShockwave(bossX, bossY, BOSS_ID);
        }
      }
    } else if (this.dashTimer <= 0 && this.glitchBlinkActive) {
      this.glitchBlinkActive = false;
    }

    // Update Swap Protocol decoy mines
    for (let i = this.glitchDecoyMines.length - 1; i >= 0; i--) {
      const m = this.glitchDecoyMines[i];
      m.age += dt;
      m.fuseLeft -= dt;

      let proximityTriggered = false;
      if (m.age > 0.35) {
        for (const e of this.enemies) {
          if (e.hp <= 0) continue;
          if (Math.hypot(e.x - m.x, e.y - m.y) <= e.radius + 20) {
            proximityTriggered = true;
            break;
          }
        }
      }

      if (m.fuseLeft <= 0 || proximityTriggered) {
        this.glitchDecoyMines.splice(i, 1);
        this.detonateGlitchDecoy(m);
      }
    }
  }

  private triggerGlitchChainLeak(
    originX: number,
    originY: number,
    killHitDamage: number,
    killedId: number
  ): void {
    const maxRange = 165;
    const candidates: Array<{ x: number; y: number; dist: number; enemy?: Enemy; isBoss?: boolean }> = [];
    for (const e of this.enemies) {
      if (e.hp <= 0 || e.id === killedId) continue;
      const d = Math.hypot(e.x - originX, e.y - originY);
      if (d <= maxRange) {
        candidates.push({ x: e.x, y: e.y, dist: d, enemy: e });
      }
    }
    if (this.boss && this.boss.hp > 0) {
      const bd = Math.hypot(this.boss.x - originX, this.boss.y - originY);
      if (bd <= maxRange + this.boss.radius) {
        candidates.push({ x: this.boss.x, y: this.boss.y, dist: bd, isBoss: true });
      }
    }
    if (candidates.length === 0) return;

    candidates.sort((a, b) => a.dist - b.dist);
    const jumps = candidates.slice(0, 2);
    const leakDmg = Math.max(10, Math.round(killHitDamage * 0.45));

    this.glitchChainLeakDepth = 1;
    try {
      for (const target of jumps) {
        this.glitchFx.addChainLeakLine(originX, originY, target.x, target.y);
        sound.playGlitchOrbTick();
        if (target.isBoss) {
          this.damageBoss(leakDmg, false, true, false);
        } else if (target.enemy && target.enemy.hp > 0) {
          target.enemy.slowFxTimer = Math.max(target.enemy.slowFxTimer ?? 0, 1.5);
          this.damageEnemy(target.enemy, leakDmg, false, true, false);
        }
      }
    } finally {
      this.glitchChainLeakDepth = 0;
    }
  }

  private triggerGlitchPhaseShockwave(
    originX: number,
    originY: number,
    sourceId: number
  ): void {
    if (this.glitchPhasePurgeDepth > 0) return;
    const radius = 75;
    const spreadCrashDur = 2.5;
    const stunDur = 0.65;
    const postStunImmuneDur = 2.5;

    this.glitchPhasePurgeDepth = 1;
    try {
      this.shockwaves.push({
        x: originX,
        y: originY,
        radius: 10,
        maxRadius: radius,
        life: 0.28,
        maxLife: 0.28,
        color: '#a78bfa',
        lineWidth: 2.8,
      });
      this.shockwaves.push({
        x: originX,
        y: originY,
        radius: 6,
        maxRadius: radius * 0.72,
        life: 0.2,
        maxLife: 0.2,
        color: '#e2e8f0',
        lineWidth: 2.0,
      });
      this.glitchFx.addDecoyBurst(originX, originY, radius * 0.65);
      sound.playGlitchPhasePop();
      this.notifyBreakablesHit(originX, originY, radius, 'ability');
      this.spawnBurst(originX, originY, '#ddd6fe', 10, 170);
      this.shakeIntensity = Math.max(this.shakeIntensity, 5.0);

      for (const other of this.enemies) {
        if (other.hp <= 0 || other.id === sourceId) continue;
        if (Math.hypot(other.x - originX, other.y - originY) <= radius + other.radius) {
          other.crashFxTimer = Math.max(other.crashFxTimer ?? 0, spreadCrashDur);
          this.glitchFx.addChainLeakLine(originX, originY, other.x, other.y);
          sound.playGlitchOrbTick();
          if ((other.phaseStunImmuneTimer ?? 0) <= 0) {
            other.stunTimer = Math.max(other.stunTimer, stunDur);
            other.phaseStunImmuneTimer = stunDur + postStunImmuneDur;
          }
        }
      }
    } finally {
      this.glitchPhasePurgeDepth = 0;
    }
  }

  private executeSystemCrash(powerMult: number): void {
    sound.playSuperBlast();
    this.hitStopTimer = powerMult >= 1 ? 0.045 : 0.02;
    this.shakeIntensity = Math.max(this.shakeIntensity, powerMult >= 1 ? 11 : 6);
    this.glitchPostCrashWindowTimer = Math.max(this.glitchPostCrashWindowTimer, 4.5);
    // Strictly zero screenFlash or full-screen overlay for The Glitch

    // Delete nearby enemy projectiles with crisp low-res pixel bursts
    const clearRadius = powerMult >= 1 ? 230 : 150;
    this.notifyBreakablesHit(this.player.x, this.player.y, clearRadius, 'ability');
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      if (!p.isEnemy) continue;
      if (Math.hypot(p.x - this.player.x, p.y - this.player.y) <= clearRadius) {
        this.glitchFx.addDecoyBurst(p.x, p.y, 18);
        this.projectiles.splice(i, 1);
      }
    }

    const targets = [...this.enemies]
      .filter((e) => e.hp > 0)
      .sort(
        (a, b) =>
          Math.hypot(a.x - this.player.x, a.y - this.player.y) -
          Math.hypot(b.x - this.player.x, b.y - this.player.y)
      )
      .slice(0, powerMult >= 1 ? 6 : 4);

    const dmg = this.stats.superDamage * 0.95 * powerMult;
    const stunDur = Math.min(2.2, this.stats.superStunDuration * 1.15);

    let prevX = this.player.x;
    let prevY = this.player.y;
    for (const e of targets) {
      if (e.hp <= 0) continue;
      this.glitchFx.addCrashBlinkLine(prevX, prevY, e.x, e.y);
      this.notifyBreakablesSegment(prevX, prevY, e.x, e.y, 18, 'ability');
      this.glitchFx.addSlashArc(e.x, e.y, Math.atan2(e.y - prevY, e.x - prevX), e.radius + 22);
      e.crashFxTimer = 3.5;
      e.slowFxTimer = Math.max(e.slowFxTimer ?? 0, 2.5);
      e.bleedFxTimer = Math.max(e.bleedFxTimer ?? 0, 3.0);
      e.stunTimer = Math.max(e.stunTimer, stunDur);
      this.damageEnemy(e, dmg, true, false, true);
      prevX = e.x;
      prevY = e.y;
    }

    if (this.boss && this.boss.hp > 0) {
      const capped = Math.min(dmg, this.superBossCapRemaining);
      if (capped > 0) {
        this.superBossCapRemaining -= capped;
        this.glitchFx.addCrashBlinkLine(prevX, prevY, this.boss.x, this.boss.y);
        this.boss.fracturedTimer = Math.max(this.boss.fracturedTimer ?? 0, 4.0);
        this.damageBoss(capped, true, false, true);
      }
    }

    if (this.hasActiveSynergy('recursive-crash')) {
      sound.playSynergyProc('recursive-crash');
      if (this.glitchDecoyMines.length > 0) {
        const activeDecoys = this.glitchDecoyMines.splice(0, this.glitchDecoyMines.length);
        for (const mine of activeDecoys) {
          this.detonateGlitchDecoy(mine, 2.0);
        }
      } else {
        const pad = 24;
        const mx = Math.max(this.arena.x + pad, Math.min(this.arena.x + this.arena.w - pad, this.player.x));
        const my = Math.max(this.arena.y + pad, Math.min(this.arena.y + this.arena.h - pad, this.player.y));
        this.glitchDecoyMines.push({
          x: mx,
          y: my,
          fuseLeft: 0.85,
          age: 0,
          alertDuration: 0.5,
        });
        this.glitchFx.addDecoyBurst(mx, my, 24);
      }
    }
  }

  private compilerDrones: Array<{
    x: number;
    y: number;
    muzzleX: number;
    muzzleY: number;
    fireCd: number;
    fireAnimTimer: number;
    facingDir: 1 | -1;
    targetX: number | null;
    targetY: number | null;
  }> = [];
  private compilerOrbitAngle = 0;
  private compilerSuperActive = false;
  private compilerSuperPhase: 'idle' | 'fusing' | 'firing' | 'returning' = 'idle';
  private compilerSuperPhaseTimer = 0;
  private compilerSuperTimer = 0;
  private compilerSuperAngle = 0;
  private compilerBeamTickTimer = 0;
  private compilerBeamTicksDone = 0;
  private compilerSuperBeams: CompilerBeamRender[] = [];
  private compilerDroneOverclockTimer = 0;
  private devMuzzleDebug = false;
  private devLegSeamDebug = false;
  private devGodMode = false;

  private resetRunTelemetry(): void {
    if (!import.meta.env.DEV) return;
    const masterySnapshot = this.meta.classMasteryAchievements?.[this.classId] ?? {};
    this.runTelemetry = {
      classId: this.classId,
      weaponId: this.weapon?.id ?? null,
      startingPerkBaseId: this.startingPerkBaseId ?? null,
      startedAt: new Date().toISOString(),
      startingMasteryCounts: { ...masterySnapshot },
      supersUsed: 0,
      ventsOrCashIns: 0,
      totemsPlaced: 0,
      barricadesPlaced: 0,
      decoysDropped: 0,
      damageDealtBySource: {
        weapon: 0,
        ability: 0,
        super: 0,
        statusOrHazard: 0,
      },
      shieldAbsorbedDamage: 0,
      braceMitigatedDamage: 0,
      healingDone: {
        burst: 0,
        periodic: 0,
        other: 0,
      },
      damageTaken: 0,
      killsByRoomOrBoss: {},
      purgeSecondsInCombat: 0,
    };
  }

  private getTelemetryRoomKey(): string {
    if (this.boss) {
      const lairPrefix = this.sectorMap ? `L${this.sectorMap.lairIndex} ` : '';
      return `${lairPrefix}Boss (${this.boss.name})`;
    }
    if (this.isBossRoom) {
      const lairPrefix = this.sectorMap ? `L${this.sectorMap.lairIndex} ` : '';
      return `${lairPrefix}Boss`;
    }
    if (this.isBonusRoom) {
      return `Bonus ${this.bonusDepth || this.room}`;
    }
    if (this.sectorMap) {
      return `L${this.sectorMap.lairIndex} R${this.sectorMap.currentRoomId}`;
    }
    return `Room ${this.room}`;
  }

  private recordTelemetryDamage(
    finalAmount: number,
    fromEffect: boolean,
    fromSuper: boolean,
    explicitSource?: TelemetryDamageSource
  ): void {
    if (!import.meta.env.DEV || !this.runTelemetry || finalAmount <= 0) return;
    const src: TelemetryDamageSource = fromSuper
      ? 'super'
      : explicitSource ?? (fromEffect ? 'ability' : 'weapon');
    this.runTelemetry.damageDealtBySource[src] += finalAmount;
  }

  private recordTelemetryKill(): void {
    if (!import.meta.env.DEV || !this.runTelemetry) return;
    const key = this.getTelemetryRoomKey();
    this.runTelemetry.killsByRoomOrBoss[key] =
      (this.runTelemetry.killsByRoomOrBoss[key] ?? 0) + 1;
  }

  public devGetRunTelemetry(): RunTelemetry | null {
    if (!import.meta.env.DEV) return null;
    if (!this.runTelemetry) {
      this.resetRunTelemetry();
    }
    if (!this.runTelemetry) return null;
    const currentMasteryCounts = this.meta.classMasteryAchievements?.[this.runTelemetry.classId] ?? {};
    return {
      ...this.runTelemetry,
      startingMasteryCounts: { ...this.runTelemetry.startingMasteryCounts },
      currentMasteryCounts: { ...currentMasteryCounts },
      damageDealtBySource: { ...this.runTelemetry.damageDealtBySource },
      healingDone: { ...this.runTelemetry.healingDone },
      killsByRoomOrBoss: { ...this.runTelemetry.killsByRoomOrBoss },
    };
  }

  public devResetRunTelemetry(): void {
    if (!import.meta.env.DEV) return;
    this.resetRunTelemetry();
    this.emitHud();
  }

  public devGetGodMode(): boolean {
    return import.meta.env.DEV ? this.devGodMode : false;
  }

  public devSetGodMode(enabled: boolean): void {
    if (!import.meta.env.DEV) return;
    this.devGodMode = enabled;
    this.emitHud();
  }

  public devSetWeaponRarity(rarity: Rarity): void {
    if (!import.meta.env.DEV || !this.weapon) return;
    this.weapon = {
      ...this.weapon,
      rarity,
      powerMult: RARITY_POWER[rarity],
    };
    this.emitHud();
  }

  public devSetCurrentWeaponProgress(mode: 'max' | 'reset'): void {
    if (!import.meta.env.DEV) return;
    const targetId: WeaponId =
      this.weapon?.id ??
      this.meta.pendingWeaponCache?.choices[this.meta.selectedFactionId]?.[0]?.id ??
      'stormcaller';
    const nextTier: PerkTier = mode === 'max' ? 'exotic' : 'gray';
    const nextRarity = tierToRarity(nextTier);
    this.meta.weaponProgress[targetId] = { tier: nextTier, xp: 0 };
    if (this.weapon && this.weapon.id === targetId) {
      this.weapon = {
        ...this.weapon,
        rarity: nextRarity,
        powerMult: RARITY_POWER[nextRarity],
        xp: 0,
      };
    }
    const synced = syncPendingWeaponCache(
      this.meta.pendingWeaponCache,
      this.meta.factionRep,
      this.meta.weaponProgress
    );
    this.meta.pendingWeaponCache = synced.cache;
    saveMetaProgress(this.meta);
    this.emitHud();
  }

  public devMaxAllOwnedPerks(): void {
    if (!import.meta.env.DEV || this.perks.length === 0) return;
    const targetIdx = getPerkTierRank('exotic');
    for (const perk of this.perks) {
      const curTier = rarityToPerkTier(perk.rarity);
      const curIdx = getPerkTierRank(curTier);
      for (let step = curIdx; step < targetIdx; step++) {
        const fromT = PERK_TIER_ORDER[step];
        const toT = PERK_TIER_ORDER[step + 1];
        if (!fromT || !toT) break;
        const prevCharges = this.stats.totemCharges;
        const prevEarthMax = this.stats.earthShieldMax;
        const upgraded = applyPerkLevelUpDelta(
          perk.baseId,
          fromT,
          toT,
          this.stats,
          this.player.hp
        );
        this.stats = upgraded.stats;
        this.player.hp = Math.min(this.stats.maxHp, upgraded.hp);
        const gainedCharges = Math.max(0, this.stats.totemCharges - prevCharges);
        this.totemAvailableCharges = Math.min(
          this.stats.totemCharges,
          this.totemAvailableCharges + gainedCharges
        );
        const gainedEarth = Math.max(0, this.stats.earthShieldMax - prevEarthMax);
        this.earthShieldCharges = Math.min(
          this.stats.earthShieldMax,
          this.earthShieldCharges + gainedEarth
        );
        perk.leveledFromTier = perk.leveledFromTier ?? curTier;
        perk.rarity = tierToRarity(toT);
        perk.stacks = getPerkTierStacks(toT);
        if (upgraded.summary) {
          perk.summary = upgraded.summary;
        }
      }
    }
    this.emitHud();
  }

  public devSpawnPerkDraft(highTierBias = true): void {
    if (!import.meta.env.DEV) return;
    if (
      this.phase !== 'playing' &&
      this.phase !== 'paused' &&
      this.phase !== 'loot' &&
      this.phase !== 'sector_choice'
    ) {
      return;
    }
    if (this.gameMode === 'boss_lair' || this.sectorMap !== null) {
      this.openSectorLootDraft(
        'crate',
        3,
        highTierBias ? 1.0 : this.getSectorLootUpgradeBias()
      );
    } else {
      this.openLootChoices(highTierBias, false);
    }
  }

  public devMaxStartingMeta(): void {
    if (!import.meta.env.DEV) return;
    const fid = this.meta.selectedFactionId;
    this.meta.bankedShards += 5000;
    this.meta.factionRep[fid] = Math.max(
      this.meta.factionRep[fid] ?? 0,
      FACTION_RANK_THRESHOLDS[3]
    );
    const synced = syncPendingWeaponCache(
      this.meta.pendingWeaponCache,
      this.meta.factionRep,
      this.meta.weaponProgress
    );
    this.meta.pendingWeaponCache = synced.cache;
    saveMetaProgress(this.meta);
    this.emitHud();
  }

  public devRefillSuperAndHeal(): void {
    if (!import.meta.env.DEV) return;
    this.player.hp = this.stats.maxHp;
    this.superCharge = SUPER_CHARGE_NEEDED;
    this.superReadyFlash = 1;
    this.totemAvailableCharges = this.stats.totemCharges;
    this.totemCooldownLeft = 0;
    this.dashCooldownLeft = 0;
    this.emitHud();
  }

  public devReplayOnboarding(): void {
    if (!import.meta.env.DEV) return;
    this.meta.onboardingStep = 'tutorial_run';
    this.meta.onboardingVisitedFactions = [];
    this.meta.onboardingUsedHubObjects = [];
    this.hubTunerLineIndex = null;
    this.hubFactionDialogue = null;
    this.hubState.onboardingStep = 'tutorial_run';
    this.hubState.visitedFactions = [];
    this.hubState.usedHubObjects = [];
    this.hubState.tunerDialogueActive = false;
    this.hubState.factionDialogueActive = false;
    saveMetaProgress(this.meta);
    this.clearRunSnapshot();
    this.startTutorialRun();
  }

  public devTriggerPurgeNow(): void {
    if (!import.meta.env.DEV || !this.sectorMap) return;
    if (this.sectorMap.purgeActive) return;
    this.sectorMap.purgeTimeLeft = 0;
    const wasPrompt = this.bossPromptActive;
    this.bossPromptActive = false;
    this.tickSectorPurgeCountdown(0);
    this.bossPromptActive = wasPrompt;
    this.emitHud();
  }

  public devAddPurgeTime(seconds = 60): void {
    if (!import.meta.env.DEV || !this.sectorMap) return;
    if (this.sectorMap.purgeActive) {
      this.sectorMap.purgeActive = false;
      this.sectorMap.purgeElapsedSec = 0;
      this.lastPurgeTierNotified = 0;
    }
    this.sectorMap.purgeTimeLeft = Math.max(0, this.sectorMap.purgeTimeLeft + seconds);
    this.emitHud();
  }

  public devJumpToBossRoom(lairIndex: LairIndex): void {
    if (!import.meta.env.DEV) return;
    if (
      this.phase !== 'playing' &&
      this.phase !== 'paused' &&
      this.phase !== 'loot' &&
      this.phase !== 'sector_choice' &&
      this.phase !== 'extraction'
    ) {
      return;
    }
    this.savedLootOffers = [];
    this.sectorLootSource = null;
    this.lootIsBoss = false;
    this.phase = 'playing';
    this.lastTime = performance.now();

    if (this.gameMode === 'boss_lair') {
      if (
        !this.sectorMap ||
        this.sectorMap.lairIndex !== lairIndex ||
        this.sectorMap.bossDefeated
      ) {
        this.enterNextBossLair(lairIndex);
      }
      if (this.sectorMap) {
        this.boss = null;
        this.enemies = [];
        this.bossPromptActive = true;
        this.bossPromptFromRoomId = this.sectorMap.currentRoomId;
        this.bossPromptExitDir = null;
        this.engageSectorBoss();
      }
    } else {
      this.startRoom(lairIndex * ROOMS_PER_ACT);
      this.emitHud();
    }
  }

  private updateCompilerState(dt: number): void {
    if (this.classId !== 'compiler' || this.phase !== 'playing') {
      this.compilerSuperBeams = [];
      return;
    }

    const targetCount = Math.min(5, Math.max(3, this.stats.compilerDrones));
    while (this.compilerDrones.length < targetCount) {
      this.compilerDrones.push({
        x: Math.round(this.player.x),
        y: Math.round(this.player.y),
        muzzleX: Math.round(this.player.x + 14),
        muzzleY: Math.round(this.player.y),
        fireCd: Math.min(0.5, this.compilerDrones.length * 0.18),
        fireAnimTimer: 0,
        facingDir: 1,
        targetX: null,
        targetY: null,
      });
    }
    while (this.compilerDrones.length > targetCount) {
      this.compilerDrones.pop();
    }

    if (!this.compilerSuperActive && this.compilerDroneOverclockTimer > 0) {
      this.compilerDroneOverclockTimer = Math.max(0, this.compilerDroneOverclockTimer - dt);
    }

    const orbitR = 34;
    const orbitSpeed =
      (2 * Math.PI) / (!this.compilerSuperActive && this.compilerDroneOverclockTimer > 0 ? 2.2 : 3.5);
    const droneMuzzleOffsetPx = 14; // 7 art px * COMPILER_PIXEL_SCALE (2)

    if (this.compilerSuperActive) {
      this.compilerSuperBeams = [];
      const barX = Math.round(this.player.x);
      const barY = Math.round(this.player.y) - 42;

      if (this.compilerSuperPhase === 'fusing') {
        this.compilerSuperPhaseTimer -= dt;
        const t = Math.max(0, Math.min(1, 1 - this.compilerSuperPhaseTimer / 0.3));
        const count = this.compilerDrones.length;
        for (let i = 0; i < count; i++) {
          const drone = this.compilerDrones[i];
          const slotOffset = (i - (count - 1) * 0.5) * 20 * (1 - t);
          const orbitAng = this.compilerOrbitAngle + (i / count) * Math.PI * 2;
          const startX = this.player.x + Math.cos(orbitAng) * orbitR;
          const startY = this.player.y + Math.sin(orbitAng) * (orbitR * 0.5);
          drone.x = Math.round(startX + (barX + slotOffset - startX) * t);
          drone.y = Math.round(startY + (barY - startY) * t);
          drone.muzzleX = drone.x + drone.facingDir * droneMuzzleOffsetPx;
          drone.muzzleY = drone.y;
          drone.targetX = null;
          drone.targetY = null;
          drone.fireAnimTimer = 0;
        }
        if (this.compilerSuperPhaseTimer <= 0) {
          this.compilerSuperPhase = 'firing';
          this.compilerSuperTimer = 3.0;
          this.compilerSuperAngle = 0;
          this.compilerBeamTickTimer = 0;
          this.compilerBeamTicksDone = 0;
        }
        return;
      }

      if (this.compilerSuperPhase === 'firing') {
        this.compilerSuperTimer -= dt;
        // 1.5 full turns (3 * PI) over 3.0s, quantized to 24 steps/turn (15 deg) to match pixel renderer
        this.compilerSuperAngle += (dt * (1.5 * Math.PI * 2)) / 3.0;
        const stepRad = (Math.PI * 2) / 24;
        const steppedAng1 = Math.round(this.compilerSuperAngle / stepRad) * stepRad;
        const steppedAng2 = steppedAng1 + Math.PI;
        const beamLength = 420;
        const hasHiveBarrage = this.hasActiveSynergy('hive-barrage');

        this.compilerSuperBeams = [
          { originX: barX, originY: barY, angle: steppedAng1, length: beamLength, focusedLock: hasHiveBarrage },
          { originX: barX, originY: barY, angle: steppedAng2, length: beamLength, focusedLock: hasHiveBarrage },
        ];

        // Hive Barrage: snap active drones into focused Cryo convergence on the Super target
        if (hasHiveBarrage) {
          let focusTarget: { x: number; y: number } | null = null;
          if (this.boss && this.boss.hp > 0 && this.boss.invulnTimer <= 0) {
            focusTarget = { x: this.boss.x, y: this.boss.y };
          } else {
            let bestScore = -Infinity;
            for (const e of this.enemies) {
              if (e.hp <= 0) continue;
              const d = Math.hypot(e.x - this.player.x, e.y - this.player.y);
              const score = e.hp - d * 0.25;
              if (score > bestScore) {
                bestScore = score;
                focusTarget = { x: e.x, y: e.y };
              }
            }
          }
          if (focusTarget) {
            for (let i = 0; i < this.compilerDrones.length; i++) {
              const drone = this.compilerDrones[i];
              drone.fireCd -= dt;
              if (drone.fireCd <= 0) {
                drone.fireCd = Math.max(0.22, 0.34 / Math.max(0.1, this.stats.compilerDroneFireRate));
                const slotX = barX + (i - (this.compilerDrones.length - 1) * 0.5) * 14;
                const ang = Math.atan2(focusTarget.y - barY, focusTarget.x - slotX);
                const boltDmg =
                  this.stats.damage * (this.weapon?.powerMult ?? 1) * this.stats.compilerDroneDamageMult;
                this.projectiles.push({
                  x: slotX,
                  y: barY,
                  vx: Math.cos(ang) * 680,
                  vy: Math.sin(ang) * 680,
                  damage: boltDmg,
                  radius: 4.5,
                  isEnemy: false,
                  isCrit: false,
                  pierceLeft: 0,
                  chainCount: 0,
                  hitIds: new Set(),
                  life: 1.2,
                  color: COMPILER_PALETTE.jadeCore,
                  isCryoRound: true,
                  isCompilerBolt: true,
                });
                this.compilerFx.spawnSparkBurst(slotX, barY, 2, true);
              }
            }
          }
        }

        const fireBarrageTick = () => {
          // Modest base barrage damage (0.85x) to balance Compiler's high-uptime drones + 4s Overclock burst
          const tickDmg = (this.stats.superDamage * 0.85) / 30;
          const x1End = barX + Math.cos(steppedAng1) * beamLength;
          const y1End = barY + Math.sin(steppedAng1) * beamLength;
          const x2End = barX + Math.cos(steppedAng2) * beamLength;
          const y2End = barY + Math.sin(steppedAng2) * beamLength;
          this.notifyBreakablesSegment(barX, barY, x1End, y1End, 12, 'ability');
          this.notifyBreakablesSegment(barX, barY, x2End, y2End, 12, 'ability');

          for (const enemy of this.enemies) {
            if (enemy.hp <= 0) continue;
            const dist1 = this.distPointToSegment(enemy.x, enemy.y, barX, barY, x1End, y1End);
            const dist2 = this.distPointToSegment(enemy.x, enemy.y, barX, barY, x2End, y2End);
            if (dist1 <= enemy.radius + 10 || dist2 <= enemy.radius + 10) {
              this.damageEnemy(enemy, tickDmg, false, true, false);
              this.compilerFx.spawnSparkBurst(enemy.x, enemy.y, 4, hasHiveBarrage);
              if (
                hasHiveBarrage &&
                enemy.hp > 0 &&
                (enemy.chilledTimer ?? 0) > 0 &&
                (enemy.hiveShatterCd ?? 0) <= 0
              ) {
                enemy.hiveShatterCd = 0.65;
                sound.playSynergyProc('hive-barrage');
                this.compilerFx.spawnSparkBurst(enemy.x, enemy.y, 6, true);
                this.damageEnemy(enemy, Math.max(10, this.stats.superDamage * 0.2), false, true, false);
              }
            }
          }

          if (
            this.boss &&
            this.boss.hp > 0 &&
            this.boss.invulnTimer <= 0 &&
            this.superBossCapRemaining > 0
          ) {
            const dist1 = this.distPointToSegment(
              this.boss.x,
              this.boss.y,
              barX,
              barY,
              x1End,
              y1End
            );
            const dist2 = this.distPointToSegment(
              this.boss.x,
              this.boss.y,
              barX,
              barY,
              x2End,
              y2End
            );
            if (dist1 <= this.boss.radius * 0.85 || dist2 <= this.boss.radius * 0.85) {
              const capped = Math.min(tickDmg * 1.35, this.superBossCapRemaining);
              this.superBossCapRemaining = Math.max(0, this.superBossCapRemaining - capped);
              const bx = this.boss.x;
              const by = this.boss.y;
              this.damageBoss(capped, false, true, false);
              this.compilerFx.spawnSparkBurst(bx, by, 5, hasHiveBarrage);
            }
          }
        };

        this.compilerBeamTickTimer -= dt;
        while (this.compilerBeamTickTimer <= 0 && this.compilerBeamTicksDone < 30) {
          this.compilerBeamTickTimer += 0.1;
          this.compilerBeamTicksDone += 1;
          fireBarrageTick();
        }

        if (this.compilerSuperTimer <= 0) {
          while (this.compilerBeamTicksDone < 30) {
            this.compilerBeamTicksDone += 1;
            fireBarrageTick();
          }
          this.compilerSuperBeams = [];
          this.compilerSuperPhase = 'returning';
          this.compilerSuperPhaseTimer = 0.3;
        }
        return;
      }

      if (this.compilerSuperPhase === 'returning') {
        this.compilerSuperPhaseTimer -= dt;
        this.compilerOrbitAngle += dt * orbitSpeed;
        const t = Math.max(0, Math.min(1, 1 - this.compilerSuperPhaseTimer / 0.3));
        const count = this.compilerDrones.length;
        for (let i = 0; i < count; i++) {
          const drone = this.compilerDrones[i];
          const orbitAng = this.compilerOrbitAngle + (i / count) * Math.PI * 2;
          const destX = this.player.x + Math.cos(orbitAng) * orbitR;
          const destY = this.player.y + Math.sin(orbitAng) * (orbitR * 0.5);
          drone.x = Math.round(barX + (destX - barX) * t);
          drone.y = Math.round(barY + (destY - barY) * t);
          drone.muzzleX = drone.x + drone.facingDir * droneMuzzleOffsetPx;
          drone.muzzleY = drone.y;
          drone.targetX = null;
          drone.targetY = null;
        }
        if (this.compilerSuperPhaseTimer <= 0) {
          this.compilerSuperActive = false;
          this.compilerSuperPhase = 'idle';
          if (this.compilerDroneOverclockTimer > 0) {
            this.floatingTexts.push({
              x: this.player.x,
              y: this.player.y - 34,
              vy: -36,
              text: this.stats.compilerKillSwitchOverclock ? 'ARRAY OVERCLOCK+' : 'DRONE OVERCLOCK',
              life: 1.0,
              maxLife: 1.0,
              color: COMPILER_PALETTE.highlight,
              scale: 0.92,
            });
          }
        }
        return;
      }
    }

    this.compilerSuperBeams = [];
    this.compilerOrbitAngle += dt * orbitSpeed;

    const focusLockedOverclock =
      this.compilerDroneOverclockTimer > 0 && this.hasActiveSynergy('hive-barrage');
    let sharedFocusTarget: { x: number; y: number } | null = null;
    if (focusLockedOverclock) {
      if (this.boss && this.boss.hp > 0 && this.boss.invulnTimer <= 0) {
        sharedFocusTarget = { x: this.boss.x, y: this.boss.y };
      } else {
        let minD = 300;
        for (const e of this.enemies) {
          if (e.hp <= 0) continue;
          const d = Math.hypot(e.x - this.player.x, e.y - this.player.y);
          if (d < minD) {
            minD = d;
            sharedFocusTarget = { x: e.x, y: e.y };
          }
        }
      }
    }

    const hasHiveBarrageIdle = this.hasActiveSynergy('hive-barrage');
    for (let i = 0; i < this.compilerDrones.length; i++) {
      const drone = this.compilerDrones[i];
      const orbitAng = this.compilerOrbitAngle + (i / this.compilerDrones.length) * Math.PI * 2;
      drone.x = Math.round(this.player.x + Math.cos(orbitAng) * orbitR);
      drone.y = Math.round(this.player.y + Math.sin(orbitAng) * (orbitR * 0.5));
      if (hasHiveBarrageIdle && Math.random() < dt * 16) {
        this.particles.push({
          x: drone.x + (Math.random() - 0.5) * 6,
          y: drone.y + (Math.random() - 0.5) * 6,
          vx: (Math.random() - 0.5) * 14,
          vy: -10 - Math.random() * 14,
          size: 2,
          life: 0.26,
          maxLife: 0.26,
          color: Math.random() < 0.5 ? '#bae6fd' : '#7dd3fc',
          glow: false,
        });
      }
      if (drone.fireAnimTimer > 0) {
        drone.fireAnimTimer = Math.max(0, drone.fireAnimTimer - dt);
      }

      // Find nearest enemy (or boss) within 220px (or lock onto Hive Barrage focus target while Overclocked)
      let targetX: number | null = sharedFocusTarget ? sharedFocusTarget.x : null;
      let targetY: number | null = sharedFocusTarget ? sharedFocusTarget.y : null;
      if (targetX === null) {
        let minDist = 220;
        for (const e of this.enemies) {
          if (e.hp <= 0) continue;
          const d = Math.hypot(e.x - drone.x, e.y - drone.y);
          if (d < minDist) {
            minDist = d;
            targetX = e.x;
            targetY = e.y;
          }
        }
        if (this.boss && this.boss.hp > 0 && this.boss.invulnTimer <= 0) {
          const bd = Math.hypot(this.boss.x - drone.x, this.boss.y - drone.y);
          if (bd < minDist) {
            minDist = bd;
            targetX = this.boss.x;
            targetY = this.boss.y;
          }
        }
      }

      drone.targetX = targetX;
      drone.targetY = targetY;
      if (targetX !== null) {
        drone.facingDir = targetX >= drone.x ? 1 : -1;
      } else {
        drone.facingDir = Math.sin(orbitAng) <= 0 ? 1 : -1;
      }
      drone.muzzleX = drone.x + drone.facingDir * droneMuzzleOffsetPx;
      drone.muzzleY = drone.y;

      drone.fireCd -= dt;
      if (drone.fireCd <= 0) {
        if (targetX !== null && targetY !== null) {
          const droneOverclockMult =
            this.compilerDroneOverclockTimer > 0
              ? this.stats.compilerKillSwitchOverclock
                ? 1.7
                : 1.4
              : 1;
          drone.fireCd =
            0.7 / Math.max(0.1, this.stats.compilerDroneFireRate * droneOverclockMult);
          drone.fireAnimTimer = 0.2;
          const ang = Math.atan2(targetY - drone.muzzleY, targetX - drone.muzzleX);
          const boltDmg =
            this.stats.damage * (this.weapon?.powerMult ?? 1) * this.stats.compilerDroneDamageMult;
          this.projectiles.push({
            x: drone.muzzleX,
            y: drone.muzzleY,
            vx: Math.cos(ang) * 620,
            vy: Math.sin(ang) * 620,
            damage: boltDmg,
            radius: 4,
            isEnemy: false,
            isCrit: false,
            pierceLeft: 0,
            chainCount: 0,
            hitIds: new Set(),
            life: 1.2,
            color: this.compilerDroneOverclockTimer > 0 ? COMPILER_PALETTE.highlight : COMPILER_PALETTE.jadeCore,
            isCryoRound: true,
            isCompilerBolt: true,
          });
        } else {
          drone.fireCd = 0;
        }
      }
    }
  }

  private executeCompilerKillSwitch(): void {
    sound.playCompilerKillSwitch();
    this.compilerFx.spawnCompressionRing(
      this.player.x,
      this.player.y,
      64,
      8,
      0.28,
      COMPILER_PALETTE.jadeCore
    );
    this.hitStopTimer = 0.04;
    this.shakeIntensity = Math.max(this.shakeIntensity, 10);
    this.compilerSuperActive = true;
    this.compilerSuperPhase = 'fusing';
    this.compilerSuperPhaseTimer = 0.3;
    this.compilerSuperTimer = 3.0;
    this.compilerSuperAngle = 0;
    this.compilerBeamTickTimer = 0;
    this.compilerBeamTicksDone = 0;
    this.compilerSuperBeams = [];
    this.compilerDroneOverclockTimer = this.stats.compilerKillSwitchOverclock ? 6.0 : 4.0;
  }

  private renderFirewallField(ctx: CanvasRenderingContext2D): void {
    // 0. True pixel-art Threshold Slam & Meteor Slam ground craters, radial cracks & shockwave rings
    for (const fx of this.firewallSlamFx) {
      const age = fx.maxLife - fx.life;
      const t = Math.max(0, Math.min(1, age / fx.maxLife));
      const fade = Math.max(0, fx.life / fx.maxLife);
      const easeOut = 1 - Math.pow(1 - t, 3);
      const waveR = Math.round((12 + (fx.maxRadius - 12) * easeOut) / 2) * 2;
      const isMeteor = fx.kind === 'meteor';

      ctx.save();

      // Stepped pixel crater ring at center (fades slowly over the full effect)
      const craterR = isMeteor ? 26 : 16;
      ctx.globalAlpha = Math.min(1, fade * 1.4) * 0.72;
      ctx.fillStyle = '#0B1020';
      drawPixelArc(ctx, fx.x, fx.y + 4, craterR, 0, Math.PI * 2, 2, 2);
      ctx.fillStyle = '#1C2740';
      drawPixelArcDots(ctx, fx.x, fx.y + 4, craterR - 4, 0, Math.PI * 2, 6, 4);

      // Bresenham pixel radial shock-cracks with kintsugi brass / molten amber energy seams
      const crackReach = Math.min(1, t / 0.28);
      for (const c of fx.cracks) {
        const len = fx.maxRadius * c.lenFrac * crackReach;
        const ex = fx.x + Math.cos(c.angle) * len;
        const ey = fx.y + Math.sin(c.angle) * len * 0.88;
        ctx.globalAlpha = fade * 0.9;
        ctx.fillStyle = '#0B1020';
        drawPixelLine(ctx, fx.x, fx.y + 2, ex, ey, 4);
        ctx.fillStyle = c.gold ? '#E0B64A' : '#fb923c';
        ctx.globalAlpha = fade * (t < 0.35 ? 0.95 : 0.65);
        drawPixelLine(ctx, fx.x, fx.y + 2, ex, ey, 2, t < 0.22 ? 1 : 2);
      }

      // Expanding crisp solid pixel-art primary shockwave ring
      if (t < 0.78) {
        const wt = t / 0.78;
        const wFade = 1 - wt;
        ctx.globalAlpha = Math.min(1, wFade * 1.15);
        ctx.fillStyle = '#0B1020';
        drawPixelArc(ctx, fx.x, fx.y, waveR, 0, Math.PI * 2, 2, isMeteor ? 5 : 4);
        ctx.fillStyle = isMeteor ? '#f59e0b' : fx.charged ? '#E0B64A' : '#fb923c';
        drawPixelArc(ctx, fx.x, fx.y, waveR, 0, Math.PI * 2, 2, isMeteor ? 3 : 2);
        ctx.fillStyle = '#fde68a';
        drawPixelArc(ctx, fx.x, fx.y, waveR + 2, 0, Math.PI * 2, 2, 1);
      }

      // Secondary inner brass/amber pulse wave for Meteor Slam
      if (isMeteor && t < 0.68) {
        const it = t / 0.68;
        const innerR = Math.round((8 + 124 * (1 - Math.pow(1 - it, 3))) / 2) * 2;
        ctx.globalAlpha = Math.max(0, 1 - it) * 0.95;
        ctx.fillStyle = '#0B1020';
        drawPixelArc(ctx, fx.x, fx.y, innerR, 0, Math.PI * 2, 2, 3);
        ctx.fillStyle = '#E0B64A';
        drawPixelArc(ctx, fx.x, fx.y, innerR, 0, Math.PI * 2, 2, 2);
      }

      // Crisp pixel rubble chunks arcing briefly outward
      ctx.globalAlpha = Math.min(1, fade * 1.5);
      for (const ch of fx.chunks) {
        const dist = ch.speed * easeOut * 0.52;
        const hop = Math.max(0, ch.zSpeed * age - 170 * age * age);
        const cx = Math.round((fx.x + Math.cos(ch.angle) * dist) / 2) * 2;
        const cy = Math.round((fx.y + Math.sin(ch.angle) * dist * 0.85 - hop) / 2) * 2;
        ctx.fillStyle = '#0B1020';
        ctx.fillRect(cx - ch.size * 0.5 - 2, cy - ch.size * 0.5 - 2, ch.size + 4, ch.size + 4);
        ctx.fillStyle = ch.color;
        ctx.fillRect(cx - ch.size * 0.5, cy - ch.size * 0.5, ch.size, ch.size);
      }

      ctx.restore();
    }

    // 1. Lockdown Protocol 360° pixel-art Hex-Dome Overdrive field
    if (this.lockdownDome) {
      const d = this.lockdownDome;
      const ratio = Math.max(0, d.life / d.maxLife);
      const rot = this.worldTime * 0.14;
      const lowTime = ratio < 0.25;
      const blinkOn = !lowTime || Math.floor(this.worldTime * 16) % 2 === 0;

      ctx.save();
      // Flat stepped pixel-grid hexagonal interior fill (molten amber)
      ctx.globalAlpha = 0.09 + 0.04 * Math.sin(this.worldTime * 5);
      ctx.fillStyle = '#f59e0b';
      drawPixelHexFill(ctx, d.x, d.y, d.radius - 2, rot, 8);

      // Compute 6 snapped vertices
      const verts: Array<{ x: number; y: number }> = [];
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + rot;
        verts.push({
          x: Math.round((d.x + Math.cos(a) * d.radius) / 2) * 2,
          y: Math.round((d.y + Math.sin(a) * d.radius) / 2) * 2,
        });
      }

      // Layered Bresenham pixel hex perimeter (zero smooth canvas strokes)
      ctx.globalAlpha = blinkOn ? 0.88 : 0.42;
      ctx.fillStyle = '#0B1020';
      for (let i = 0; i < 6; i++) {
        const a = verts[i];
        const b = verts[(i + 1) % 6];
        drawPixelLine(ctx, a.x, a.y, b.x, b.y, 6);
      }
      ctx.fillStyle = lowTime ? '#E0B64A' : '#f59e0b';
      for (let i = 0; i < 6; i++) {
        const a = verts[i];
        const b = verts[(i + 1) % 6];
        drawPixelLine(ctx, a.x, a.y, b.x, b.y, 4);
      }
      ctx.fillStyle = lowTime ? '#fde68a' : '#fb923c';
      for (let i = 0; i < 6; i++) {
        const a = verts[i];
        const b = verts[(i + 1) % 6];
        drawPixelLine(ctx, a.x, a.y, b.x, b.y, 2);
      }

      // Brass anchor nodes at all 6 hex corners
      for (const v of verts) {
        ctx.fillStyle = '#0B1020';
        ctx.fillRect(v.x - 6, v.y - 6, 12, 12);
        ctx.fillStyle = '#C9A24A';
        ctx.fillRect(v.x - 4, v.y - 4, 8, 8);
        ctx.fillStyle = '#fde68a';
        ctx.fillRect(v.x - 2, v.y - 2, 4, 4);
      }

      // Inner pixel-stepped pulse ring
      ctx.globalAlpha = 0.52;
      ctx.fillStyle = '#fb923c';
      drawPixelArcDots(ctx, d.x, d.y, d.radius - 10, 0, Math.PI * 2, 14, 2);
      ctx.restore();
    }

    // 2. Aegis Barricade 3-segment curved pixel-art hard-light shield wall (zero vector strokes)
    for (const b of this.barricades) {
      const hpRatio = Math.max(0, b.hp / Math.max(1, b.maxHp));
      const lowHp = hpRatio < 0.35;
      const flicker = lowHp && Math.floor(this.worldTime * 16) % 2 === 0;
      const baseColor = b.hitFlash > 0.2 ? '#fde68a' : lowHp ? '#E0B64A' : '#f59e0b';
      const coreColor = lowHp ? '#ECE6D4' : '#fde68a';

      const cx = b.x - Math.cos(b.angle) * (b.arcRadius - 8);
      const cy = b.y - Math.sin(b.angle) * (b.arcRadius - 8);

      ctx.save();
      const segSpan = 0.5;
      const gap = 0.08;
      const totalStart = b.angle - segSpan * 1.5 - gap;
      const totalEnd = b.angle + segSpan * 1.5 + gap;

      // Subtle flat pixel floor wash behind the shield showing the amplified threshold zone
      ctx.globalAlpha = flicker ? 0.08 : 0.16;
      ctx.fillStyle = lowHp ? '#E0B64A' : '#fb923c';
      drawPixelArcDots(ctx, cx, cy, b.arcRadius - 12, totalStart, totalEnd, 6, 4);
      ctx.globalAlpha = flicker ? 0.05 : 0.1;
      drawPixelArcDots(ctx, cx, cy, b.arcRadius - 20, totalStart + 0.08, totalEnd - 0.08, 8, 4);

      ctx.globalAlpha = flicker ? 0.56 : 0.96;
      const shimmerSlot = Math.floor(this.worldTime * 9) % 7;

      // 3 distinct crisp pixel-art hard-light shield segments
      for (let s = -1; s <= 1; s++) {
        const aStart = b.angle + s * (segSpan + gap) - segSpan * 0.5;
        const aEnd = aStart + segSpan;

        // Thick dark #0B1020 casing outline matching sprite style
        ctx.fillStyle = '#0B1020';
        drawPixelArc(ctx, cx, cy, b.arcRadius, aStart, aEnd, 2, 6);

        // Hard-light main panel body
        ctx.fillStyle = baseColor;
        drawPixelArc(ctx, cx, cy, b.arcRadius, aStart + 0.015, aEnd - 0.015, 2, 4);

        // Inner gunmetal/dark-teal vertical hard-light ribs for true panel texture
        ctx.fillStyle = '#1C2740';
        const ribCount = 3;
        for (let r = 1; r <= ribCount; r++) {
          const ra = aStart + (r / (ribCount + 1)) * segSpan;
          const rx = Math.round((cx + Math.cos(ra) * (b.arcRadius - 2)) / 2) * 2;
          const ry = Math.round((cy + Math.sin(ra) * (b.arcRadius - 2)) / 2) * 2;
          ctx.fillRect(rx - 1, ry - 1, 2, 2);
        }

        // Bright specular leading ridge along the front edge
        ctx.fillStyle = coreColor;
        drawPixelArc(ctx, cx, cy, b.arcRadius + 2, aStart + 0.02, aEnd - 0.02, 2, 1);

        // Animated crisp 2x2 pixel glint traveling across each segment
        const gFrac = ((shimmerSlot + s + 3) % 7) / 6;
        const ga = aStart + 0.05 + gFrac * (segSpan - 0.1);
        const gx = Math.round((cx + Math.cos(ga) * b.arcRadius) / 2) * 2;
        const gy = Math.round((cy + Math.sin(ga) * b.arcRadius) / 2) * 2;
        ctx.fillStyle = '#ECE6D4';
        ctx.fillRect(gx - 2, gy - 2, 4, 2);

        // Small brass trim bracket inside center segment marking the Amplified Aperture
        if (s === 0) {
          const mx = Math.round((cx + Math.cos(b.angle) * (b.arcRadius - 6)) / 2) * 2;
          const my = Math.round((cy + Math.sin(b.angle) * (b.arcRadius - 6)) / 2) * 2;
          const apFlash = (b.apertureFlash ?? 0) > 0.05;
          ctx.fillStyle = '#0B1020';
          ctx.fillRect(mx - (apFlash ? 6 : 4), my - (apFlash ? 6 : 4), apFlash ? 12 : 8, apFlash ? 12 : 8);
          ctx.fillStyle = apFlash ? '#FFE3A0' : '#C9A24A';
          ctx.fillRect(mx - (apFlash ? 4 : 2), my - (apFlash ? 4 : 2), apFlash ? 8 : 4, apFlash ? 8 : 4);
        }
      }

      // Twin brass anchor pylons at arc tips with stepped pixel shadows
      for (const side of [-0.84, 0.84]) {
        const px = Math.round((cx + Math.cos(b.angle + side) * b.arcRadius) / 2) * 2;
        const py = Math.round((cy + Math.sin(b.angle + side) * b.arcRadius) / 2) * 2;
        ctx.fillStyle = 'rgba(2, 6, 18, 0.52)';
        ctx.fillRect(px - 6, py + 4, 12, 4);
        ctx.fillStyle = '#0B1020';
        ctx.fillRect(px - 6, py - 6, 12, 12);
        ctx.fillStyle = '#4A5568';
        ctx.fillRect(px - 4, py - 4, 8, 8);
        ctx.fillStyle = '#C9A24A';
        ctx.fillRect(px - 4, py - 4, 8, 4);
        ctx.fillStyle = coreColor;
        ctx.fillRect(px - 2, py - 2, 4, 4);
      }

      // Compact pixel HP pips hovering below center pylon
      const pipCount = 5;
      const filled = Math.ceil(hpRatio * pipCount);
      for (let k = 0; k < pipCount; k++) {
        const px = Math.round((b.x - 14 + k * 6) / 2) * 2;
        const py = Math.round((b.y + 10) / 2) * 2;
        ctx.fillStyle = '#0B1020';
        ctx.fillRect(px - 2, py - 2, 8, 6);
        ctx.fillStyle = k < filled ? (lowHp ? '#E0B64A' : '#f59e0b') : '#1C2740';
        ctx.fillRect(px, py, 4, 2);
      }
      ctx.restore();
    }
  }

  private getHeroSpriteFlipX(view: HeroView): 1 | -1 {
    if (view === 'back') {
      // Unflipped back sprites peek the tucked weapon on the left side
      return this.heroFacingDir === 1 ? -1 : 1;
    }
    return this.heroFacingDir;
  }

  private getHeroMuzzleWorld(): { x: number; y: number } {
    if (this.classId === 'firewall') {
      return this.getHeroMuzzleWorld_Firewall();
    }
    if (this.classId === 'glitch') {
      return this.getHeroMuzzleWorld_Glitch();
    }
    if (this.classId === 'compiler') {
      return this.getHeroMuzzleWorld_Compiler();
    }
    const p = this.player;
    const weaponId = this.weapon?.id ?? 'stormcaller';
    const weaponPose = getWeaponHeroPose(weaponId);
    const isCasting = this.heroCastTimer > 0 && this.phase === 'playing';
    const activeView: HeroView = isCasting ? 'front' : this.heroView;
    const poseBundle = getHeroPoseBundle(
      weaponPose,
      activeView,
      this.getActivePaletteSkinId('conduit')
    );
    const muzzleAnchor = HERO_VIEW_MUZZLE[activeView][weaponPose];
    const flipX = isCasting ? 1 : this.getHeroSpriteFlipX(activeView);

    const speed = Math.hypot(this.heroMoveVx, this.heroMoveVy);
    const moveFactor = Math.min(1, speed / 150);
    const isConduitMoving = moveFactor > 0.14;
    const hover = computeConduitHoverOffsets(
      this.worldTime,
      isConduitMoving,
      isCasting,
      activeView,
      this.heroMoveVx
    );
    const recoilMag = this.phase === 'playing' && !isCasting ? p.recoil * 0.5 : 0;
    const recoilKickX = -Math.cos(p.angle) * recoilMag;
    const recoilKickY = -Math.sin(p.angle) * recoilMag * 0.45;
    const tx = Math.round(recoilKickX) + hover.leanWorldX;
    const ty = Math.round(recoilKickY) + hover.hoverWorldY;

    const scale = HERO_PIXEL_SCALE;
    const drawW = (poseBundle.sprite?.width ?? 44) * scale;
    const drawH = (poseBundle.sprite?.height ?? 32) * scale;
    const drawX = -HERO_VIEW_BODY_ANCHOR_X[activeView] * scale;
    const drawY = -24 * scale;

    // Exact muzzle point in unflipped sprite-local space
    const lx = drawX + drawW * (0.5 + muzzleAnchor.xFrac);
    const ly = drawY + drawH * (0.5 + muzzleAnchor.yFrac);

    return {
      x: p.x + tx + lx * flipX,
      y: p.y + ty + ly,
    };
  }

  private resetHeroVisuals(): void {
    this.heroPrevX = this.player.x;
    this.heroPrevY = this.player.y;
    this.heroMoveVx = 0;
    this.heroMoveVy = 0;
    this.heroView = 'front';
    this.heroBodyTilt = 0;
    this.heroStridePhase = 0;
    this.heroCastTimer = 0;
    this.heroStepDustAccum = 0;
    this.heroWalkDist = 0;
    this.heroCloakNodes = [];
    for (let i = 0; i < 5; i++) {
      this.heroCloakNodes.push({ x: this.player.x, y: this.player.y + i * 5 });
    }
  }

  private triggerHeroCast(kind: 'totem' | 'super', duration: number): void {
    this.heroCastKind = kind;
    this.heroCastMax = duration;
    this.heroCastTimer = duration;
  }

  private updateHeroVisuals(dt: number, activePlay: boolean): void {
    const p = this.player;
    const safeDt = Math.max(0.001, dt);
    const dx = p.x - this.heroPrevX;
    const dy = p.y - this.heroPrevY;

    // Reset cloak cleanly if player teleported across the arena (e.g., room change or resize)
    if (Math.hypot(dx, dy) > 85) {
      this.resetHeroVisuals();
      return;
    }

    const rawVx = activePlay ? dx / safeDt : 0;
    const rawVy = activePlay ? dy / safeDt : 0;
    const smooth = Math.min(1, dt * 14);
    this.heroMoveVx += (rawVx - this.heroMoveVx) * smooth;
    this.heroMoveVy += (rawVy - this.heroMoveVy) * smooth;
    this.heroPrevX = p.x;
    this.heroPrevY = p.y;
    if (activePlay) {
      this.heroWalkDist += Math.hypot(dx, dy);
    }

    if (this.heroCastTimer > 0) {
      this.heroCastTimer = Math.max(0, this.heroCastTimer - dt);
    }

    const speed = Math.hypot(this.heroMoveVx, this.heroMoveVy);
    const hasHorizAim = activePlay && Math.abs(Math.cos(p.angle)) > 0.22;
    if (speed > 24) {
      // Pick front/side/back sprite view by movement direction with 25% hysteresis
      this.heroView = selectViewWithHysteresis(
        this.heroView,
        this.heroMoveVx,
        this.heroMoveVy,
        1.25
      );

      // Smooth facing: track target when actively aiming horizontally, else movement direction
      if (hasHorizAim && (p.recoil > 0.3 || this.beamActive)) {
        this.heroFacingDir = Math.cos(p.angle) >= 0 ? 1 : -1;
      } else if (Math.abs(this.heroMoveVx) > 12) {
        this.heroFacingDir = this.heroMoveVx >= 0 ? 1 : -1;
      }
      this.heroStridePhase += dt * (6.5 + Math.min(10.5, speed * 0.032));

      // Subtle cool footstep dust motes during brisk movement
      if (activePlay && speed > 95) {
        this.heroStepDustAccum += dt * (speed / 120);
        if (this.heroStepDustAccum >= 0.24) {
          this.heroStepDustAccum = 0;
          this.particles.push({
            x: p.x + (Math.random() - 0.5) * 10,
            y: p.y + 13,
            vx: -this.heroMoveVx * 0.14 + (Math.random() - 0.5) * 18,
            vy: -this.heroMoveVy * 0.12 - 8 - Math.random() * 10,
            size: 1.8 + Math.random() * 1.4,
            color: 'rgba(148, 163, 184, 0.65)',
            life: 0.28,
            maxLife: 0.28,
            glow: false,
          });
        }
      }
    } else {
      this.heroView = 'front';
      if (hasHorizAim) {
        // Face toward target horizontally when standing still to shoot
        this.heroFacingDir = Math.cos(p.angle) >= 0 ? 1 : -1;
        this.heroStridePhase += dt * 1.5;
      }
    }

    const targetTilt = Math.max(-0.18, Math.min(0.18, this.heroMoveVx / 1150));
    this.heroBodyTilt += (targetTilt - this.heroBodyTilt) * Math.min(1, dt * 11);

    // Update trailing cloak cloth nodes in world space
    if (this.heroCloakNodes.length !== 5) {
      this.resetHeroVisuals();
    }
    const anchorX = p.x - this.heroFacingDir * 2;
    const anchorY = p.y - 6;
    this.heroCloakNodes[0].x = anchorX;
    this.heroCloakNodes[0].y = anchorY;

    const restDist = 5.2;
    for (let i = 1; i < this.heroCloakNodes.length; i++) {
      const prev = this.heroCloakNodes[i - 1];
      const cur = this.heroCloakNodes[i];
      // Subtle ambient breeze + gentle downward drape
      const sway = Math.sin(this.worldTime * (speed > 40 ? 9.5 : 3.4) + i * 0.9) * (speed > 40 ? 14 : 10);
      cur.x += (-this.heroMoveVx * 0.08 + sway) * dt;
      cur.y += (26 - this.heroMoveVy * 0.08) * dt;

      const ndx = cur.x - prev.x;
      const ndy = cur.y - prev.y;
      const dist = Math.hypot(ndx, ndy) || 0.001;
      if (dist > restDist) {
        const pull = (dist - restDist) * 0.86;
        cur.x -= (ndx / dist) * pull;
        cur.y -= (ndy / dist) * pull;
      }
    }
  }

  private renderHeroCloak(
    ctx: CanvasRenderingContext2D,
    trim: { main: string; alt: string; glow: string },
    superReady: boolean
  ): void {
    const nodes = this.heroCloakNodes;
    if (nodes.length < 3) return;

    const px = this.player.x;
    const py = this.player.y;
    const leftPts: Vec2[] = [];
    const rightPts: Vec2[] = [];

    for (let i = 0; i < nodes.length; i++) {
      const cur = nodes[i];
      const prev = nodes[Math.max(0, i - 1)];
      const next = nodes[Math.min(nodes.length - 1, i + 1)];
      const tx = next.x - prev.x;
      const ty = next.y - prev.y;
      const len = Math.hypot(tx, ty) || 1;
      const nx = -ty / len;
      const ny = tx / len;
      const t = i / (nodes.length - 1);
      const halfW = 8.2 + t * 5.8;

      leftPts.push({ x: cur.x - px + nx * halfW, y: cur.y - py + ny * halfW });
      rightPts.push({ x: cur.x - px - nx * halfW, y: cur.y - py - ny * halfW });
    }

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(leftPts[0].x, leftPts[0].y);
    for (let i = 1; i < leftPts.length; i++) {
      ctx.lineTo(leftPts[i].x, leftPts[i].y);
    }
    for (let i = rightPts.length - 1; i >= 0; i--) {
      ctx.lineTo(rightPts[i].x, rightPts[i].y);
    }
    ctx.closePath();

    ctx.fillStyle = this.player.flash > 0 ? '#7f1d1d' : '#1f6e82';
    ctx.fill();

    // Crisp pale-white outer rim edge matching the mobile sprite contour
    ctx.strokeStyle = this.player.flash > 0 ? '#fca5a5' : superReady ? '#e0f2fe' : '#f1f5f9';
    ctx.lineWidth = 1.45;
    ctx.globalAlpha = 0.92;
    ctx.stroke();

    // Subtle faction-colored tail hem accent
    const tailL = leftPts[leftPts.length - 1];
    const tailR = rightPts[rightPts.length - 1];
    ctx.strokeStyle = trim.main;
    ctx.lineWidth = 2.0;
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.moveTo(tailL.x, tailL.y);
    ctx.lineTo(tailR.x, tailR.y);
    ctx.stroke();
    ctx.restore();
  }

  /**
   * Draws live visual-only per-weapon signature FX pinned directly to the painted barrel tip
   * of the unified weapon-class hero sprite (zero floating weapon or arm overlays).
   */
  private renderHeroWeaponMuzzleFx(
    ctx: CanvasRenderingContext2D,
    weaponId: WeaponId,
    muzzleX: number,
    muzzleY: number
  ): void {
    const p = this.player;
    const fx = getFxSprites();
    const mx = Math.round(muzzleX / 2) * 2;
    const my = Math.round(muzzleY / 2) * 2;
    ctx.save();
    ctx.imageSmoothingEnabled = false;

    const scHasPurple =
      this.weapon?.rarity === 'epic' || this.weapon?.rarity === 'legendary';
    const scSurgeEvery = scHasPurple ? 3 : 4;
    if (weaponId === 'stormcaller' && this.shotCounter % scSurgeEvery === scSurgeEvery - 1) {
      // Crisp pixel ready-surge arc around barrel tip
      const jitter = Math.round(Math.sin(this.worldTime * 42) * 2) * 2;
      ctx.fillStyle = '#7dd3fc';
      drawPixelLine(ctx, mx - 10, my - 2, mx - 4, my + jitter, 2);
      ctx.fillStyle = '#ffffff';
      drawPixelLine(ctx, mx - 4, my + jitter, mx + 2, my - jitter, 2);
    } else if (weaponId === 'stillpoint' && this.idleTime >= 0.16 && p.recoil > 1.5) {
      // Crisp pixel horizontal strobe bar while standing steady
      ctx.fillStyle = '#5eead4';
      ctx.fillRect(mx - 2, my - 2, 14, 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(mx, my - 1, 10, 2);
    } else if (weaponId === 'gravity') {
      // 3 crisp pixel motes orbiting launcher tip
      for (let i = 0; i < 3; i++) {
        const a = this.worldTime * 5 + (i * Math.PI * 2) / 3;
        const r = 4.5 + Math.sin(this.worldTime * 7 + i) * 1.2;
        const px = Math.round((mx + Math.cos(a) * r) / 2) * 2;
        const py = Math.round((my + Math.sin(a) * r) / 2) * 2;
        ctx.fillStyle = i === 0 ? '#bae6fd' : '#38bdf8';
        ctx.fillRect(px - 1, py - 1, 2, 2);
      }
    } else if (weaponId === 'lastlight') {
      // Pixel lantern halo intensifying as HP drops
      const missingRatio = Math.max(0, Math.min(1, 1 - p.hp / Math.max(1, this.stats.maxHp)));
      if (missingRatio > 0.08) {
        const r = missingRatio > 0.5 ? 6 : 4;
        ctx.fillStyle = missingRatio > 0.5 ? 'rgba(110, 231, 183, 0.72)' : 'rgba(125, 211, 252, 0.58)';
        ctx.fillRect(mx - 8 - r, my - 2, r * 2, 4);
        ctx.fillRect(mx - 10, my - r, 4, r * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(mx - 9, my - 1, 2, 2);
      }
    } else if (weaponId === 'overcharge' && this.beamActive) {
      // Crisp vertical pixel focus ticks sliding along crystal lance
      const t = (this.worldTime * (4 + this.beamHeat * 5)) % 1;
      const rx = Math.round((mx - 12 + t * 12) / 2) * 2;
      const h = this.beamHeat > 0.6 ? 10 : 8;
      ctx.fillStyle = this.beamHeat > 0.6 ? '#5eead4' : '#7dd3fc';
      ctx.globalAlpha = (1 - t) * (0.65 + this.beamHeat * 0.35);
      ctx.fillRect(rx, my - h * 0.5, 2, h);
      ctx.globalAlpha = 1;
    }

    // Slag & Shrapnel persistent brass/amber muzzle glow while empowered molten shots are loaded
    if (this.classId === 'firewall' && this.slagMoltenShotsLeft > 0) {
      const flicker = Math.floor(this.worldTime * 18) % 2;
      const heatStep = flicker === 0 ? 2 : 0;
      ctx.fillStyle = '#C9A24A';
      ctx.fillRect(mx - 4, my - 4, 8, 8);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(mx - 2, my - 2 - heatStep, 6, 4);
      ctx.fillStyle = '#ECE6D4';
      ctx.fillRect(mx, my - 1, 4, 2);
      // Tiny pip ticks above muzzle showing remaining molten charges (1..3)
      for (let i = 0; i < this.slagMoltenShotsLeft; i++) {
        ctx.fillStyle = '#ECE6D4';
        ctx.fillRect(mx - 4 + i * 4, my - 8, 2, 2);
      }
    }

    // Crisp 2x pixel-art 4-point muzzle flash star on shot recoil
    if (p.recoil > 2.2) {
      const highRoll = weaponId === 'brokers_revolver' && this.lastWildcardRoll >= 1.5;
      const star = fx.muzzleStar[highRoll ? 1 : 0];
      const dw = star.width * FX_PIXEL_SCALE;
      const dh = star.height * FX_PIXEL_SCALE;
      ctx.drawImage(star, mx + 2 - dw * 0.5, my - dh * 0.5, dw, dh);
    }

    ctx.restore();
  }

  private renderProceduralShamanFallback(
    ctx: CanvasRenderingContext2D,
    trim: { main: string; alt: string; glow: string },
    superReady: boolean,
    flashing: boolean
  ): void {
    // Chunky teal robe torso with crisp white rim
    ctx.fillStyle = flashing ? '#7f1d1d' : '#288096';
    ctx.strokeStyle = flashing ? '#fca5a5' : '#f1f5f9';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(13, 14);
    ctx.lineTo(-13, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Broad pale-silver armored shoulder pauldrons with faction trim
    ctx.fillStyle = '#e5edf5';
    ctx.strokeStyle = trim.main;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(-11, -2, 6.2, 4.8, -0.22, 0, Math.PI * 2);
    ctx.ellipse(11, -2, 6.2, 4.8, 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Oversized teal hood with crisp white outline & dark faceplate
    ctx.fillStyle = flashing ? '#991b1b' : '#288096';
    ctx.strokeStyle = '#f1f5f9';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.arc(0, -11, 10.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.ellipse(0, -10, 6.8, 6.0, 0, 0, Math.PI * 2);
    ctx.fill();

    // Bold glowing horizontal cyan visor
    ctx.fillStyle = superReady ? '#99f6e4' : '#7dd3fc';
    ctx.shadowColor = '#22d3ee';
    ctx.shadowBlur = 10;
    ctx.fillRect(-5.2, -12, 10.4, 3.2);
    ctx.shadowBlur = 0;

    // Bright silver chest clasp
    ctx.fillStyle = '#f1f5f9';
    ctx.beginPath();
    ctx.arc(0, -1, 2.8, 0, Math.PI * 2);
    ctx.fill();
  }

  private renderGravityWells(ctx: CanvasRenderingContext2D): void {
    if (this.gravityWells.length === 0) return;
    const coreSprites = getFxSprites().gravityCore;
    const animIdx = Math.floor(this.worldTime * 8) % 2;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    for (const w of this.gravityWells) {
      const alpha = Math.max(0, w.life / w.maxLife);
      const wx = Math.round(w.x);
      const wy = Math.round(w.y);

      // Outer pixel-stepped dashed pull boundary
      ctx.fillStyle = `rgba(56, 189, 248, ${(alpha * 0.42).toFixed(3)})`;
      drawPixelArcDots(ctx, wx, wy, w.radius, this.worldTime * 1.4, this.worldTime * 1.4 + Math.PI * 2, 11, 2);

      // 3 rotating stepped pixel swirl arms pulling inward
      ctx.fillStyle = `rgba(125, 211, 252, ${(alpha * 0.52).toFixed(3)})`;
      for (let s = 0; s < 3; s++) {
        const baseA = this.worldTime * 2.8 + (s * Math.PI * 2) / 3;
        drawPixelArcDots(ctx, wx, wy, w.radius * 0.62, baseA, baseA + 0.72, 6, 2);
      }

      // Contracting pixel ring
      ctx.fillStyle = `rgba(34, 211, 238, ${(alpha * 0.58).toFixed(3)})`;
      drawPixelArcDots(ctx, wx, wy, w.radius * (0.28 + 0.55 * alpha), 0, Math.PI * 2, 8, 2);

      // Crisp 2x pixel-art singularity core sprite
      const core = coreSprites[animIdx];
      const dw = core.width * FX_PIXEL_SCALE;
      const dh = core.height * FX_PIXEL_SCALE;
      ctx.globalAlpha = Math.max(0.25, alpha);
      ctx.drawImage(core, wx - dw * 0.5, wy - dh * 0.5, dw, dh);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  private renderOverchargeBeam(ctx: CanvasRenderingContext2D): void {
    if (!this.beamActive || !this.beamTarget || this.phase !== 'playing') return;
    const muzzle = this.getHeroMuzzleWorld();
    const ox = Math.round(muzzle.x);
    const oy = Math.round(muzzle.y);
    const tx = Math.round(this.beamTarget.x);
    const ty = Math.round(this.beamTarget.y);
    const heat = this.beamHeat;
    const fx = getFxSprites();

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    const beamCp = getClassElementalPalette(this.classId);
    const prismaticSplitGlow =
      this.weapon?.id === 'overcharge' &&
      this.weapon?.rarity === 'legendary' &&
      heat >= 0.85;
    // Stepped pixel outer glow beam (snapped blocks, no smooth blur)
    const outerSz = prismaticSplitGlow ? 10 : heat > 0.6 ? 8 : 6;
    ctx.fillStyle = prismaticSplitGlow
      ? 'rgba(45, 212, 191, 0.72)'
      : this.classId === 'conduit'
      ? (heat > 0.6 ? 'rgba(56, 189, 248, 0.65)' : 'rgba(34, 211, 238, 0.55)')
      : beamCp.primary;
    ctx.globalAlpha = prismaticSplitGlow || this.classId === 'conduit' ? 1 : 0.62;
    drawPixelLine(ctx, ox, oy, tx, ty, outerSz);
    ctx.globalAlpha = 1;

    // Crisp bright inner core line (2px, 4px, or 6px pixel steps)
    const coreSz = prismaticSplitGlow ? 4 : heat > 0.6 ? 4 : 2;
    ctx.fillStyle = prismaticSplitGlow ? '#ffffff' : beamCp.core;
    drawPixelLine(ctx, ox, oy, tx, ty, coreSz);
    if (prismaticSplitGlow) {
      ctx.globalAlpha = 0.75;
      ctx.fillStyle = '#99f6e4';
      drawPixelLine(ctx, ox, oy, tx, ty, 6);
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#ffffff';
      drawPixelLine(ctx, ox, oy, tx, ty, 2);
    }

    // Traveling square pixel focus pips sliding along beam
    const dx = tx - ox;
    const dy = ty - oy;
    const len = Math.max(1, Math.hypot(dx, dy));
    const nx = -dy / len;
    const ny = dx / len;
    const ringCount = 2 + (heat > 0.5 ? 1 : 0);
    ctx.fillStyle = prismaticSplitGlow ? '#99f6e4' : beamCp.secondary;
    for (let i = 0; i < ringCount; i++) {
      const f = (this.worldTime * (2.6 + heat * 2.2) + i / ringCount) % 1;
      const px = ox + dx * f;
      const py = oy + dy * f;
      const half = prismaticSplitGlow ? 7 : 4 + (heat > 0.5 ? 2 : 0);
      drawPixelLine(ctx, px - nx * half, py - ny * half, px + nx * half, py + ny * half, 2);
    }

    // Prismatic Split (Exotic): thinner teal/white forked micro-beams + prism node on locked target
    if (prismaticSplitGlow && this.beamSplitTargets.length > 0) {
      for (const s of this.beamSplitTargets) {
        const sx = Math.round(s.x);
        const sy = Math.round(s.y);
        ctx.globalAlpha = 0.65;
        ctx.fillStyle = '#2dd4bf';
        drawPixelLine(ctx, tx, ty, sx, sy, 4);
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#e0f2fe';
        drawPixelLine(ctx, tx, ty, sx, sy, 2);
        ctx.fillStyle = '#99f6e4';
        ctx.fillRect(sx - 3, sy - 3, 6, 6);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(sx - 1, sy - 1, 2, 2);
      }

      // Bright pixel prism/spark node at locked target split origin
      const pulse = Math.floor(this.worldTime * 14) % 2 === 0;
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = '#2dd4bf';
      ctx.fillRect(tx - (pulse ? 7 : 6), ty - (pulse ? 7 : 6), pulse ? 14 : 12, pulse ? 14 : 12);
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#99f6e4';
      ctx.fillRect(tx - 4, ty - 6, 8, 12);
      ctx.fillRect(tx - 6, ty - 4, 12, 8);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(tx - 2, ty - 2, 4, 4);
    }

    // Crisp 2x pixel-art impact star flare
    const flare = fx.beamImpact[Math.floor(this.worldTime * 16) % 2];
    const dw = flare.width * FX_PIXEL_SCALE;
    const dh = flare.height * FX_PIXEL_SCALE;
    ctx.drawImage(flare, tx - dw * 0.5, ty - dh * 0.5, dw, dh);

    ctx.restore();
  }

  private renderWeaponFx(ctx: CanvasRenderingContext2D): void {
    if (this.weaponFxEffects.length === 0) return;
    const fxSprites = getFxSprites();
    ctx.save();
    ctx.imageSmoothingEnabled = false;

    for (const fx of this.weaponFxEffects) {
      const alpha = Math.max(0, fx.life / fx.maxLife);
      const prog = 1 - alpha;
      const frameIdx = Math.min(2, Math.floor(prog * 3));
      ctx.save();
      ctx.globalAlpha = Math.max(0.2, alpha);

      if (fx.kind === 'muzzle_fan') {
        // Pixel-art scatter burst cone (rotated to snapped angle)
        const spr = fxSprites.muzzleFan[frameIdx];
        const dw = spr.width * FX_PIXEL_SCALE;
        const dh = spr.height * FX_PIXEL_SCALE;
        ctx.translate(Math.round(fx.x), Math.round(fx.y));
        ctx.rotate(Math.round(fx.angle / (Math.PI / 8)) * (Math.PI / 8));
        ctx.drawImage(spr, -4, -dh * 0.5, dw, dh);
      } else if (fx.kind === 'rail_tracer') {
        // Crisp stepped pixel rail line + vertical recoil tick
        const len = 42 + prog * 36;
        const ex = fx.x + Math.cos(fx.angle) * len;
        const ey = fx.y + Math.sin(fx.angle) * len;
        const railCp = getClassElementalPalette(this.classId);
        ctx.fillStyle = railCp.primary;
        ctx.globalAlpha = Math.max(0.2, alpha * 0.85);
        drawPixelLine(ctx, fx.x, fx.y, ex, ey, 4);
        ctx.fillStyle = railCp.core;
        ctx.globalAlpha = Math.max(0.2, alpha);
        drawPixelLine(ctx, fx.x, fx.y, ex, ey, 2);
        const nx = -Math.sin(fx.angle);
        const ny = Math.cos(fx.angle);
        const bx = fx.x + Math.cos(fx.angle) * (4 + prog * 6);
        const by = fx.y + Math.sin(fx.angle) * (4 + prog * 6);
        drawPixelLine(ctx, bx - nx * 8, by - ny * 8, bx + nx * 8, by + ny * 8, 2);
      } else if (fx.kind === 'wildcard_ring') {
        // Crisp pixel-art ring flash (emerald-cyan on high wildcard roll)
        const highRoll = fx.power >= 1.5;
        const spr = highRoll
          ? fxSprites.wildcardRingHigh[frameIdx]
          : fxSprites.wildcardRing[frameIdx];
        const dw = spr.width * FX_PIXEL_SCALE;
        const dh = spr.height * FX_PIXEL_SCALE;
        ctx.drawImage(spr, Math.round(fx.x - dw * 0.5), Math.round(fx.y - dh * 0.5), dw, dh);
      } else if (fx.kind === 'bounce_flash') {
        // Crisp pixel-art kinetic diamond flare on ricochet bounce
        const spr = fxSprites.bounceFlash[frameIdx];
        const dw = spr.width * FX_PIXEL_SCALE;
        const dh = spr.height * FX_PIXEL_SCALE;
        ctx.drawImage(spr, Math.round(fx.x - dw * 0.5), Math.round(fx.y - dh * 0.5), dw, dh);
      } else if (fx.kind === 'ricochet_trail') {
        // Crisp pixel-stepped tracer from old hit to new ricochet target
        const len = fx.power;
        const ex = fx.x + Math.cos(fx.angle) * len;
        const ey = fx.y + Math.sin(fx.angle) * len;
        ctx.fillStyle = `rgba(186, 230, 253, ${(alpha * 0.9).toFixed(3)})`;
        drawPixelLine(ctx, fx.x, fx.y, ex, ey, 2, 2);
      } else if (fx.kind === 'storm_surge') {
        // Crisp pixel-art crackling electric ring on every 4th Stormcaller shot
        const spr = fxSprites.stormSurge[frameIdx];
        const dw = spr.width * FX_PIXEL_SCALE;
        const dh = spr.height * FX_PIXEL_SCALE;
        ctx.drawImage(spr, Math.round(fx.x - dw * 0.5), Math.round(fx.y - dh * 0.5), dw, dh);
      }

      ctx.restore();
    }
    ctx.restore();
  }

  private renderProjectiles(ctx: CanvasRenderingContext2D): void {
    const cp = getClassElementalPalette(this.classId);
    const fx = getFxSprites();
    const animIdx = (Math.floor(this.worldTime * 10) % 2) as 0 | 1;
    const bossSprites = getBossSprites();

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.shadowBlur = 0;

    for (const p of this.projectiles) {
      const hasStormfrontArcSheath =
        !p.isEnemy &&
        this.hasActiveSynergy('stormfront') &&
        (p.pierceLeft > 0 || Boolean(p.isPiercingBolt));

      if (p.isEnemy && p.isCryoShard) {
        const spr = fx.cryoShard;
        const dw = spr.width * FX_PIXEL_SCALE;
        const dh = spr.height * FX_PIXEL_SCALE;
        ctx.save();
        ctx.translate(Math.round(p.x), Math.round(p.y));
        ctx.rotate(Math.round(Math.atan2(p.vy, p.vx) / (Math.PI / 8)) * (Math.PI / 8));
        ctx.drawImage(spr, -dw * 0.5, -dh * 0.5, dw, dh);
        ctx.restore();
      } else if (p.isEnemy && p.visualKind === 'keeper_node') {
        // Boss #1 Telemetry Lock-On Node: crisp 2x pixel-art miniature Keeper sigil-node
        const spr = bossSprites.void.keeperNode[Math.floor(this.worldTime * 8) % 2];
        const dw = spr.width * BOSS_PIXEL_SCALE;
        const dh = spr.height * BOSS_PIXEL_SCALE;
        ctx.drawImage(spr, Math.round(p.x - dw * 0.5), Math.round(p.y - dh * 0.5), dw, dh);
      } else if (p.isEnemy && p.visualKind === 'keeper_purge') {
        // Boss #1 Radial Purge-Ring bolt: crisp 2x pixel-art crimson purge projectile
        const spr = bossSprites.void.keeperPurge[animIdx];
        const dw = spr.width * BOSS_PIXEL_SCALE;
        const dh = spr.height * BOSS_PIXEL_SCALE;
        ctx.drawImage(spr, Math.round(p.x - dw * 0.5), Math.round(p.y - dh * 0.5), dw, dh);
      } else if (p.isEnemy) {
        const spr = getEnemyOrbSprite(p.color);
        const dw = spr.width * FX_PIXEL_SCALE;
        const dh = spr.height * FX_PIXEL_SCALE;
        ctx.drawImage(spr, Math.round(p.x - dw * 0.5), Math.round(p.y - dh * 0.5), dw, dh);
      } else if (p.isCompilerBolt || (p.isCryoRound && this.classId === 'compiler')) {
        // Compiler blocky tungsten-cased deep jade hard-light slab bolt
        const fadeStart = (p.maxRange ?? 0) * 0.82;
        const alpha =
          p.maxRange && (p.distTraveled ?? 0) > fadeStart
            ? Math.max(0.25, 1 - (((p.distTraveled ?? 0) - fadeStart) / (p.maxRange - fadeStart)) * 0.75)
            : 1;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(Math.round(p.x), Math.round(p.y));
        ctx.rotate(Math.round(Math.atan2(p.vy, p.vx) / (Math.PI / 8)) * (Math.PI / 8));
        const slabLen = p.isCryoRound ? 14 : 16;
        const slabH = p.isCryoRound ? 8 : 10;
        const halfL = Math.round(slabLen * 0.5);
        const halfH = Math.round(slabH * 0.5);
        // Thick dark outline
        ctx.fillStyle = COMPILER_PALETTE.outline;
        ctx.fillRect(-halfL - 2, -halfH - 2, slabLen + 4, slabH + 4);
        // Tungsten gray outer jacket
        ctx.fillStyle = COMPILER_PALETTE.casingDark;
        ctx.fillRect(-halfL, -halfH, slabLen, slabH);
        ctx.fillStyle = COMPILER_PALETTE.casingLight;
        ctx.fillRect(-halfL, -halfH, slabLen, 2);
        // Deep jade hard-light core chamber
        ctx.fillStyle = COMPILER_PALETTE.jadeDeep;
        ctx.fillRect(-halfL + 2, -halfH + 2, slabLen - 4, slabH - 4);
        ctx.fillStyle = p.color || COMPILER_PALETTE.jadeCore;
        ctx.fillRect(-halfL + 4, -halfH + 2, slabLen - 6, slabH - 4);
        // Razor-thin pale jade nose highlight
        ctx.fillStyle = COMPILER_PALETTE.highlight;
        ctx.fillRect(halfL - 4, -1, 4, 2);
        if (hasStormfrontArcSheath) {
          const arcFlip = Math.floor(this.worldTime * 24) % 2 === 0 ? 1 : -1;
          ctx.fillStyle = '#38bdf8';
          drawPixelLine(ctx, -halfL - 2, -halfH * arcFlip - 2 * arcFlip, 0, halfH * arcFlip, 2);
          ctx.fillStyle = '#e0f2fe';
          drawPixelLine(ctx, 0, halfH * arcFlip, halfL + 2, -2 * arcFlip, 2);
        }
        ctx.restore();
      } else if (p.isGravity) {
        const spr = getGravityOrbSprite(cp.projectile, cp.projectileAccent, animIdx);
        const dw = spr.width * FX_PIXEL_SCALE;
        const dh = spr.height * FX_PIXEL_SCALE;
        const fadeStart = (p.maxRange ?? 0) * 0.82;
        const alpha =
          p.maxRange && (p.distTraveled ?? 0) > fadeStart
            ? Math.max(0.25, 1 - (((p.distTraveled ?? 0) - fadeStart) / (p.maxRange - fadeStart)) * 0.75)
            : 1;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.drawImage(spr, Math.round(p.x - dw * 0.5), Math.round(p.y - dh * 0.5), dw, dh);
        if (hasStormfrontArcSheath) {
          const cx = Math.round(p.x);
          const cy = Math.round(p.y);
          const flip = Math.floor(this.worldTime * 24) % 2 === 0 ? 1 : -1;
          ctx.fillStyle = '#38bdf8';
          drawPixelLine(ctx, cx - 8, cy - 6 * flip, cx + 8, cy + 6 * flip, 2);
          ctx.fillStyle = '#e0f2fe';
          ctx.fillRect(cx - 2, cy - 8 * flip, 4, 2);
        }
        ctx.restore();
      } else if (p.isMolten || p.isSlagRound) {
        // Chunky Firewall molten/slag pixel slug (brass-amber rim + white-gold core + trailing ember tail)
        const fadeStart = (p.maxRange ?? 0) * 0.82;
        const alpha =
          p.maxRange && (p.distTraveled ?? 0) > fadeStart
            ? Math.max(0.25, 1 - (((p.distTraveled ?? 0) - fadeStart) / (p.maxRange - fadeStart)) * 0.75)
            : 1;
        const isSpallSlug = Boolean(p.isSpall);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(Math.round(p.x), Math.round(p.y));
        ctx.rotate(Math.round(Math.atan2(p.vy, p.vx) / (Math.PI / 8)) * (Math.PI / 8));
        // Short trailing ember/slag pixel spark
        ctx.fillStyle = '#F59E0B';
        ctx.fillRect(isSpallSlug ? -12 : -16, -2, isSpallSlug ? 6 : 8, 4);
        ctx.fillStyle = '#FFE3A0';
        ctx.fillRect(isSpallSlug ? -8 : -11, -1, 4, 2);
        // Thick dark outline
        const halfL = isSpallSlug ? 6 : 8;
        const halfH = isSpallSlug ? 4 : 5;
        ctx.fillStyle = '#0B1020';
        ctx.fillRect(-halfL - 2, -halfH - 2, halfL * 2 + 4, halfH * 2 + 4);
        // Brass-amber rim
        ctx.fillStyle = '#C9A24A';
        ctx.fillRect(-halfL, -halfH, halfL * 2, halfH * 2);
        ctx.fillStyle = '#F59E0B';
        ctx.fillRect(-halfL + 1, -halfH + 1, halfL * 2 - 2, halfH * 2 - 2);
        // Bright white-gold core
        ctx.fillStyle = '#FFE3A0';
        ctx.fillRect(-halfL + 4, -halfH + 2, halfL * 2 - 6, halfH * 2 - 4);
        ctx.restore();
      } else {
        const boltMain = cp.projectile;
        const boltAccent = cp.projectileAccent;
        const spr = getPlayerBoltSprite(boltMain, boltAccent);
        const dw = spr.width * FX_PIXEL_SCALE;
        const dh = spr.height * FX_PIXEL_SCALE;
        const fadeStart = (p.maxRange ?? 0) * 0.82;
        const alpha =
          p.maxRange && (p.distTraveled ?? 0) > fadeStart
            ? Math.max(0.2, 1 - (((p.distTraveled ?? 0) - fadeStart) / (p.maxRange - fadeStart)) * 0.8)
            : 1;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(Math.round(p.x), Math.round(p.y));
        ctx.rotate(Math.round(Math.atan2(p.vy, p.vx) / (Math.PI / 8)) * (Math.PI / 8));
        if (p.isBrinkbreakerTracer) {
          ctx.fillStyle = '#f43f5e';
          drawPixelLine(ctx, -22, 0, -4, 0, 4);
          ctx.fillStyle = '#fda4af';
          drawPixelLine(ctx, -16, 0, -2, 0, 2);
        }
        ctx.drawImage(spr, -dw * 0.5, -dh * 0.5, dw, dh);
        if (p.isAnchorBolt) {
          ctx.fillStyle = '#c084fc';
          ctx.fillRect(-6, -4, 12, 2);
          ctx.fillRect(-6, 2, 12, 2);
        } else if (p.isJackpot) {
          ctx.fillStyle = '#fb923c';
          ctx.fillRect(-5, -5, 10, 2);
          ctx.fillRect(-5, 3, 10, 2);
        }
        if (hasStormfrontArcSheath) {
          // Thin crackling electric cyan/white arc sheath wrapping piercing bolts
          const flip = Math.floor(this.worldTime * 26 + p.x * 0.1) % 2 === 0 ? 1 : -1;
          ctx.fillStyle = '#22d3ee';
          drawPixelLine(ctx, -10, -4 * flip, -2, 4 * flip, 2);
          drawPixelLine(ctx, -2, 4 * flip, 8, -2 * flip, 2);
          ctx.fillStyle = '#e0f2fe';
          ctx.fillRect(-4, -4 * flip, 2, 2);
          ctx.fillRect(4, 2 * flip, 2, 2);
        }
        ctx.restore();
      }
    }
    ctx.restore();
  }

  private renderRailPartitionLines(ctx: CanvasRenderingContext2D): void {
    if (this.railPartitionLines.length === 0) return;
    const reducedMotion = this.arenaRenderer.getReducedMotion();
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.shadowBlur = 0;
    for (const line of this.railPartitionLines) {
      const alpha = Math.max(0.2, Math.min(1, line.life / Math.max(0.01, line.maxLife)));
      ctx.globalAlpha = alpha * 0.72;
      ctx.fillStyle = '#fb923c';
      drawPixelLine(ctx, line.ax, line.ay, line.bx, line.by, 4);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = reducedMotion || Math.floor(this.worldTime * 3) % 2 === 0 ? '#bae6fd' : '#fed7aa';
      drawPixelLine(ctx, line.ax, line.ay, line.bx, line.by, 2);
    }
    ctx.restore();
  }

  /**
   * Draws a bolt rasterized via Bresenham on a 2px grid with a 1px #0B1020 outline,
   * 2px main color squares, and a thin 1px white-cyan core. No strokes, shadowBlur, or glow.
   * Shape jitter only updates between hold steps (< 3 steps/sec).
   */
  private drawPixelBresenhamBolt(
    ctx: CanvasRenderingContext2D,
    points: ReadonlyArray<Vec2>,
    color: string,
    coreColor: string,
    holdStep: number,
    jitterCells: number,
    alpha: number
  ): void {
    if (points.length < 2) return;
    const cell = 2;
    const hash = (a: number, b: number): number => {
      const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
      return s - Math.floor(s);
    };

    const snapped: Array<{ gx: number; gy: number }> = [];
    for (let i = 0; i < points.length; i++) {
      let jx = 0;
      let jy = 0;
      if (jitterCells > 0 && i > 0 && i < points.length - 1) {
        jx = Math.round((hash(holdStep * 13 + i, 1) - 0.5) * 2 * jitterCells);
        jy = Math.round((hash(holdStep * 17 + i, 2) - 0.5) * 2 * jitterCells);
      }
      snapped.push({
        gx: Math.round((points[i].x + jx * cell) / cell),
        gy: Math.round((points[i].y + jy * cell) / cell),
      });
    }

    const seen = new Set<number>();
    const cells: Array<{ x: number; y: number }> = [];
    for (let s = 0; s < snapped.length - 1; s++) {
      let x0 = snapped[s].gx;
      let y0 = snapped[s].gy;
      const x1 = snapped[s + 1].gx;
      const y1 = snapped[s + 1].gy;
      const dx = Math.abs(x1 - x0);
      const dy = Math.abs(y1 - y0);
      const sx = x0 < x1 ? 1 : -1;
      const sy = y0 < y1 ? 1 : -1;
      let err = dx - dy;
      while (true) {
        const key = (x0 + 32768) * 65536 + (y0 + 32768);
        if (!seen.has(key)) {
          seen.add(key);
          cells.push({ x: x0 * cell, y: y0 * cell });
        }
        if (x0 === x1 && y0 === y1) break;
        const e2 = 2 * err;
        if (e2 > -dy) {
          err -= dy;
          x0 += sx;
        }
        if (e2 < dx) {
          err += dx;
          y0 += sy;
        }
      }
    }

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.shadowBlur = 0;
    ctx.globalAlpha = alpha;

    // 1) #0B1020 1px outline pass around each 2px square
    ctx.fillStyle = '#0B1020';
    for (let i = 0; i < cells.length; i++) {
      ctx.fillRect(cells[i].x - 1, cells[i].y - 1, cell + 2, cell + 2);
    }

    // 2) Main color pass (2px squares)
    ctx.fillStyle = color;
    for (let i = 0; i < cells.length; i++) {
      ctx.fillRect(cells[i].x, cells[i].y, cell, cell);
    }

    // 3) Thin 1px white-cyan core pass (continuous Bresenham at 1px step)
    ctx.fillStyle = coreColor;
    for (let s = 0; s < snapped.length - 1; s++) {
      let x0 = snapped[s].gx * cell;
      let y0 = snapped[s].gy * cell;
      const x1 = snapped[s + 1].gx * cell;
      const y1 = snapped[s + 1].gy * cell;
      const dx = Math.abs(x1 - x0);
      const dy = Math.abs(y1 - y0);
      const sx = x0 < x1 ? 1 : -1;
      const sy = y0 < y1 ? 1 : -1;
      let err = dx - dy;
      while (true) {
        ctx.fillRect(x0, y0, 1, 1);
        if (x0 === x1 && y0 === y1) break;
        const e2 = 2 * err;
        if (e2 > -dy) {
          err -= dy;
          x0 += sx;
        }
        if (e2 < dx) {
          err += dx;
          y0 += sy;
        }
      }
    }

    ctx.restore();
  }

  private renderLightning(ctx: CanvasRenderingContext2D): void {
    if (this.bolts.length === 0) return;
    const artPx = this.arenaRenderer.getPixelSize();
    const reducedMotion = this.arenaRenderer.getReducedMotion();
    // Hold bolt jitter at 2.5 steps/sec (strictly < 3 steps/sec and >= 4 frames per hold at 60fps)
    const holdStep = Math.floor(this.worldTime * 2.5);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.shadowBlur = 0;
    for (const bolt of this.bolts) {
      if (bolt.points.length < 2) continue;
      const ratio = Math.max(0, Math.min(1, bolt.life / Math.max(0.01, bolt.maxLife)));
      if (bolt.pixel) {
        const steppedAlpha = reducedMotion
          ? 1
          : ratio >= 0.66
            ? 1
            : ratio >= 0.33
              ? 0.78
              : 0.48;
        this.drawPixelBresenhamBolt(
          ctx,
          bolt.points,
          bolt.color,
          '#e0f2fe',
          holdStep,
          reducedMotion ? 0 : 1,
          steppedAlpha
        );
      } else {
        const stepFrame: 0 | 1 | 2 = reducedMotion
          ? 2
          : ratio >= 0.66
            ? 2
            : ratio >= 0.33
              ? 1
              : 0;
        drawPixelOutlinedBolt(ctx, bolt.points, bolt.color, bolt.coreColor, stepFrame, artPx);
      }
    }
    ctx.restore();
  }

  private renderSeekingArcBolts(ctx: CanvasRenderingContext2D): void {
    if (this.seekingArcBolts.length === 0) return;
    const reducedMotion = this.arenaRenderer.getReducedMotion();
    const cell = 2;
    // Hold bolt shape at 2.5 steps/sec (strictly < 3 steps/sec)
    const holdStep = Math.floor(this.worldTime * 2.5);
    const bayer2x2 = (gx: number, gy: number): number => {
      const idx = (gy & 1) === 0 ? ((gx & 1) === 0 ? 0 : 2) : ((gx & 1) === 0 ? 3 : 1);
      return (idx + 0.5) / 4;
    };

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.shadowBlur = 0;
    for (const bolt of this.seekingArcBolts) {
      const t = Math.min(1, bolt.elapsed / Math.max(0.01, bolt.duration));
      const rawHx = bolt.startX + (bolt.targetX - bolt.startX) * t;
      const rawHy = bolt.startY + (bolt.targetY - bolt.startY) * t;
      const hx = Math.round(rawHx / cell) * cell;
      const hy = Math.round(rawHy / cell) * cell;

      if (!reducedMotion) {
        // Progressive jagged Bresenham arc path on the 2px grid (< 3 steps/sec hold)
        const pts = bolt.points;
        if (pts.length >= 2) {
          const segTotal = pts.length - 1;
          const exactSeg = t * segTotal;
          const fullSegs = Math.min(segTotal, Math.floor(exactSeg));
          const frac = exactSeg - fullSegs;
          const visPoints: Vec2[] = pts.slice(0, fullSegs + 1);
          if (fullSegs < segTotal && frac > 0.01) {
            visPoints.push({
              x: pts[fullSegs].x + (pts[fullSegs + 1].x - pts[fullSegs].x) * frac,
              y: pts[fullSegs].y + (pts[fullSegs + 1].y - pts[fullSegs].y) * frac,
            });
          }
          this.drawPixelBresenhamBolt(ctx, visPoints, '#38bdf8', '#e0f2fe', holdStep, 1, 0.95);
        }

        // Trailing tail of 3 dithered squares fading in stepped bands (no soft glow)
        const totalDist = Math.hypot(bolt.targetX - bolt.startX, bolt.targetY - bolt.startY) || 1;
        const ux = (bolt.targetX - bolt.startX) / totalDist;
        const uy = (bolt.targetY - bolt.startY) / totalDist;
        const traveled = t * totalDist;
        for (let k = 1; k <= 3; k++) {
          const back = k * 10 + 4;
          if (back > traveled) continue;
          const tx = Math.round((hx - ux * back) / cell) * cell;
          const ty = Math.round((hy - uy * back) / cell) * cell;
          const halfCells = k === 1 ? 1 : 0; // 3x3 cells for k=1, 2x2 cells for k=2,3
          const maxOffset = k === 1 ? 1 : 1;
          const minOffset = -halfCells;
          const density = k === 1 ? 0.76 : k === 2 ? 0.52 : 0.28;
          ctx.globalAlpha = k === 1 ? 0.88 : k === 2 ? 0.6 : 0.34;
          ctx.fillStyle = k === 2 ? '#7dd3fc' : '#38bdf8';
          for (let oy = minOffset; oy <= maxOffset; oy++) {
            for (let ox = minOffset; ox <= maxOffset; ox++) {
              const px = tx + ox * cell;
              const py = ty + oy * cell;
              if (bayer2x2(Math.floor(px / cell), Math.floor(py / cell)) < density) {
                ctx.fillRect(px, py, cell, cell);
              }
            }
          }
        }
      }

      // 5x5 diamond pixel projectile head (cyan #38bdf8, ice-white core, 1px #0B1020 outline)
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#0B1020';
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          if (Math.abs(dx) + Math.abs(dy) <= 2) {
            ctx.fillRect(hx + dx * cell - 1, hy + dy * cell - 1, cell + 2, cell + 2);
          }
        }
      }
      ctx.fillStyle = '#38bdf8';
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          if (Math.abs(dx) + Math.abs(dy) <= 2) {
            ctx.fillRect(hx + dx * cell, hy + dy * cell, cell, cell);
          }
        }
      }
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(hx, hy, cell, cell);
    }
    ctx.restore();
  }

  private renderFloatingText(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const ft of this.floatingTexts) {
      const alpha = Math.max(0, ft.life / ft.maxLife);
      ctx.globalAlpha = alpha * 0.9;
      ctx.font = `700 ${Math.round(13.5 * ft.scale)}px "Silkscreen", "DotGothic16", monospace`;
      if (ft.scale >= 1.2 || ft.text === 'EXECUTE' || ft.text === 'PURGE') {
        // High-contrast 1px pixel outline around large execution numbers and tags
        ctx.fillStyle = '#0B1020';
        ctx.fillText(ft.text, ft.x - 1, ft.y);
        ctx.fillText(ft.text, ft.x + 1, ft.y);
        ctx.fillText(ft.text, ft.x, ft.y - 1);
        ctx.fillText(ft.text, ft.x, ft.y + 1);
      } else {
        ctx.fillStyle = 'rgba(4, 6, 14, 0.72)';
        ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
      }
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.restore();
  }

  private renderTetherBreachEdges(ctx: CanvasRenderingContext2D): void {
    if (!this.isExtracting || this.tetherActiveEdges.length === 0) return;
    const { x, y, w, h } = this.arena;
    const isWarning = this.tetherEdgeGlowTimer > 0;
    const warnRatio = isWarning ? this.tetherEdgeGlowTimer / TETHER_EDGE_WARNING_DURATION : 0;
    const pulse = 0.5 + 0.5 * Math.sin(this.worldTime * (isWarning ? 18 : 6));
    const depth = isWarning ? 34 + pulse * 10 : 18 + pulse * 4;
    const baseAlpha = isWarning
      ? 0.26 + 0.34 * Math.min(1, warnRatio + 0.25) * (0.65 + 0.35 * pulse)
      : 0.1 + 0.08 * pulse;
    const edgeRgb = isWarning ? '251, 146, 60' : '244, 63, 94';
    const lineColor = isWarning
      ? `rgba(253, 186, 116, ${Math.min(0.92, baseAlpha + 0.3)})`
      : `rgba(251, 113, 133, ${Math.min(0.55, baseAlpha + 0.18)})`;

    ctx.save();
    for (const edge of this.tetherActiveEdges) {
      let grad: CanvasGradient;
      if (edge === 0) {
        grad = ctx.createLinearGradient(0, y, 0, y + depth);
        grad.addColorStop(0, `rgba(${edgeRgb}, ${baseAlpha})`);
        grad.addColorStop(1, `rgba(${edgeRgb}, 0)`);
        ctx.fillStyle = grad;
        ctx.fillRect(x, y, w, depth);
        ctx.fillStyle = lineColor;
        ctx.fillRect(x, y, w, isWarning ? 3.5 : 2);
      } else if (edge === 1) {
        grad = ctx.createLinearGradient(0, y + h, 0, y + h - depth);
        grad.addColorStop(0, `rgba(${edgeRgb}, ${baseAlpha})`);
        grad.addColorStop(1, `rgba(${edgeRgb}, 0)`);
        ctx.fillStyle = grad;
        ctx.fillRect(x, y + h - depth, w, depth);
        ctx.fillStyle = lineColor;
        ctx.fillRect(x, y + h - (isWarning ? 3.5 : 2), w, isWarning ? 3.5 : 2);
      } else if (edge === 2) {
        grad = ctx.createLinearGradient(x, 0, x + depth, 0);
        grad.addColorStop(0, `rgba(${edgeRgb}, ${baseAlpha})`);
        grad.addColorStop(1, `rgba(${edgeRgb}, 0)`);
        ctx.fillStyle = grad;
        ctx.fillRect(x, y, depth, h);
        ctx.fillStyle = lineColor;
        ctx.fillRect(x, y, isWarning ? 3.5 : 2, h);
      } else {
        grad = ctx.createLinearGradient(x + w, 0, x + w - depth, 0);
        grad.addColorStop(0, `rgba(${edgeRgb}, ${baseAlpha})`);
        grad.addColorStop(1, `rgba(${edgeRgb}, 0)`);
        ctx.fillStyle = grad;
        ctx.fillRect(x + w - depth, y, depth, h);
        ctx.fillStyle = lineColor;
        ctx.fillRect(x + w - (isWarning ? 3.5 : 2), y, isWarning ? 3.5 : 2, h);
      }
    }
    ctx.restore();
  }

  private renderTetherRing(ctx: CanvasRenderingContext2D): void {
    if (!this.isExtracting) return;
    this.renderTetherBreachEdges(ctx);
    const cx = this.arena.x + this.arena.w * 0.5;
    const cy = this.arena.y + this.arena.h * 0.5;
    const ringRadius = this.getActiveTetherRingRadius();
    const insideRing =
      Math.hypot(this.player.x - cx, this.player.y - cy) <= ringRadius;
    const pulseAge =
      this.tetherAnchorPulseStart >= 0 && this.tetherProgress >= 0.25
        ? this.worldTime - this.tetherAnchorPulseStart
        : undefined;
    renderPixelTetherAnchor(ctx, {
      propId: this.isTutorialRun ? 'tut_extraction_beacon' : 'tether_surge_ring',
      pos: { x: cx, y: cy },
      radius: ringRadius,
      radiusScale: this.isTutorialRun ? undefined : Math.min(1.6, TETHER_RING_RADIUS / 40),
      progress: this.tetherProgress,
      holdDurationSec: this.getActiveTetherDuration(),
      arenaTopY: this.arena.y,
      worldTime: this.worldTime,
      artPx: this.arenaRenderer.getPixelSize(),
      purgeActive: Boolean(this.sectorMap?.purgeActive),
      reducedMotion: this.arenaRenderer.getReducedMotion(),
      showSafeZoneOutline: !this.isTutorialRun,
      playerInside: insideRing,
      showLabel: false,
      milestonePulseAgeSec: pulseAge,
    });
  }

  private renderTetherStatusOverlay(ctx: CanvasRenderingContext2D): void {
    if (!this.isExtracting) return;
    const cx = this.arena.x + this.arena.w * 0.5;
    const cy = this.arena.y + this.arena.h * 0.5;
    const ringRadius = this.getActiveTetherRingRadius();
    const duration = this.getActiveTetherDuration();
    const insideRing =
      Math.hypot(this.player.x - cx, this.player.y - cy) <= ringRadius;
    const timeRemaining = Math.max(
      0,
      (1 - this.tetherProgress) * duration
    );
    const labelY = Math.max(
      this.arena.y + 26,
      cy - ringRadius - (this.isTutorialRun ? 24 : 18)
    );

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.font = '700 15px "Silkscreen", "DotGothic16", monospace';
    const text = `EXTRACTING... ${timeRemaining.toFixed(1)}s`;
    ctx.fillStyle = 'rgba(4, 6, 14, 0.84)';
    ctx.fillText(text, cx + 1, labelY + 1);
    ctx.fillStyle = insideRing ? '#6ee7b7' : '#fcd34d';
    ctx.fillText(text, cx, labelY);

    if (!insideRing) {
      ctx.font = '700 12px "Silkscreen", "DotGothic16", monospace';
      const subText = 'HOLD CENTER RING · 0.35x OUTSIDE';
      ctx.fillStyle = 'rgba(4, 6, 14, 0.84)';
      ctx.fillText(subText, cx + 1, labelY + 21);
      ctx.fillStyle = '#fbbf24';
      ctx.fillText(subText, cx, labelY + 20);
    }

    ctx.restore();
  }

  private trackContractProgress(type: ContractType, amount: number): void {
    const c = this.activeContract;
    if (!c || c.completed || c.type !== type) return;
    c.currentValue = Math.min(c.targetValue, c.currentValue + amount);
    if (c.currentValue >= c.targetValue) {
      c.completed = true;
      sound.playBossSummon();
      this.showBanner('CONTRACT COMPLETED', `${c.title} · Bonus Rep & Shards secured`, 2.0);
    }
  }

  private renderSalvageBeacon(ctx: CanvasRenderingContext2D): void {
    const sb = this.salvageBeacon;
    if (!sb || sb.activated) return;

    const prog = Math.max(0, Math.min(1, sb.activeTimer / sb.activeDuration));

    const px = Math.max(1, this.arenaRenderer.getPixelSize());
    const cx = Math.round(sb.x / px) * px;
    const cy = Math.round(sb.y / px) * px;
    const pulseStep = Math.floor(this.worldTime * 3) % 2;
    const outerR = Math.round((sb.radius + pulseStep * px * 2) / px) * px;

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.shadowBlur = 0;

    // Outer pulsing pixel ring
    ctx.fillStyle = pulseStep === 0 ? 'rgba(56, 189, 248, 0.65)' : 'rgba(186, 230, 253, 0.9)';
    drawPixelArcDots(ctx, cx, cy, outerR, 0, Math.PI * 2, 8, px);

    // Inner stepped pixel golden/cyan node core (zero gradients, zero vector circles)
    const coreOuter = Math.max(px * 4, Math.round((sb.radius * 0.65) / px) * px);
    ctx.fillStyle = 'rgba(251, 191, 36, 0.35)';
    ctx.fillRect(cx - coreOuter + px, cy - coreOuter, (coreOuter - px) * 2, coreOuter * 2);
    ctx.fillRect(cx - coreOuter, cy - coreOuter + px, coreOuter * 2, (coreOuter - px) * 2);
    const coreMid = Math.max(px * 3, Math.round((sb.radius * 0.4) / px) * px);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(cx - coreMid + px, cy - coreMid, (coreMid - px) * 2, coreMid * 2);
    ctx.fillRect(cx - coreMid, cy - coreMid + px, coreMid * 2, (coreMid - px) * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - px, cy - px, px * 2, px * 2);

    // Activation progress pixel bar if player is interacting
    if (prog > 0.01) {
      drawPixelProgressBar(ctx, sb.x, sb.y + sb.radius + 6, 2, prog, '#34d399');
    }

    ctx.restore();
  }

  // ==================== SECTOR 1 (2x2 GRID MVP) ====================

  private updateSectorMap(dt: number): void {
    const map = this.sectorMap;
    if (!map) return;

    if (map.doorCooldown > 0) map.doorCooldown = Math.max(0, map.doorCooldown - dt);
    if (map.transitionTimer > 0) {
      map.transitionTimer = Math.max(0, map.transitionTimer - dt);
    }

    const room = map.rooms[map.currentRoomId];

    // Explore rooms (Rooms 1 & 2): trigger Wave 2 after ~5s or once Wave 1 is half cleared
    if (
      room.role === 'explore' &&
      room.patrolSpawned &&
      !room.wave2Spawned &&
      this.anomalyIntroHoldTimer <= 0
    ) {
      room.wave2Timer = Math.max(0, room.wave2Timer - dt);
      const halfCleared =
        room.wave1InitialCount > 0 &&
        this.enemies.length <= Math.floor(room.wave1InitialCount / 2);
      if (room.wave2Timer <= 0 || halfCleared) {
        this.spawnSectorExploreWave2(room);
      }
    }

    // Always ensure doors are unlocked whenever Purge Active or Extraction is underway
    if (map.purgeActive || this.isExtracting) {
      unlockAllSectorDoors(map);
    }

    if (
      this.isTutorialRun &&
      room.id === 0 &&
      this.tutorialMoveConfirmed &&
      !this.tutorialSuperUsed
    ) {
      this.tutorialRoom1SpawnTimer -= dt;
      if (this.tutorialRoom1SpawnTimer <= 0) {
        this.tutorialRoom1SpawnTimer = 2.0;
        let aliveCount = 0;
        for (const e of this.enemies) {
          if (e.hp > 0) aliveCount += 1;
        }
        if (aliveCount < 5) {
          this.spawnTutorialMites(1);
        }
      }
    }

    if (
      this.isTutorialRun &&
      room.id === 0 &&
      this.tutorialSuperUsed &&
      this.enemies.length === 0 &&
      room.locked
    ) {
      this.unlockTutorialRoom(0);
    }

    if (
      !this.isTutorialRun &&
      this.enemies.length === 0 &&
      room.patrolSpawned &&
      room.wave2Spawned &&
      !map.terminalAmbushActive &&
      !map.trapAmbushActive &&
      (!room.cleared || room.locked)
    ) {
      const wasLocked = room.locked;
      room.cleared = true;
      room.locked = false;
      this.checkRoomUntouchedAchievements();
      this.flushDevTotemHealLog(`Sector Room ${room.label}`);
      if (room.hasAnomaly && !room.anomalyCleared) {
        room.anomalyCleared = true;
        const clearBonus = 10;
        this.awardShards(clearBonus);
        this.floatingTexts.push({
          x: this.player.x,
          y: this.player.y - 52,
          vy: -30,
          text: 'ANOMALY CLEARED · +25% SHARDS',
          life: 1.4,
          maxLife: 1.4,
          color: '#fbbf24',
          scale: 0.95,
        });
      }
      if (wasLocked) {
        sound.playWaveClear();
        this.floatingTexts.push({
          x: this.player.x,
          y: this.player.y - 34,
          vy: -30,
          text: 'DOORS UNLOCKED',
          life: 1.0,
          maxLife: 1.0,
          color: '#38bdf8',
          scale: 0.95,
        });
        this.persistRunSnapshot('playing');
      }
    }

    // Check Trap Crate mini-ambush progression
    if (map.trapAmbushActive && map.trapAmbushRoomId === room.id) {
      const trapAlive = this.enemies.some((e) =>
        map.trapAmbushEnemyIds.includes(e.id)
      );
      if (!trapAlive) {
        map.trapAmbushActive = false;
        map.trapAmbushRoomId = null;
        map.trapAmbushEnemyIds = [];
        if (room.wave2Spawned || map.purgeActive || this.isExtracting) {
          room.locked = false;
          room.cleared = this.enemies.length === 0;
          if (room.cleared) {
            this.checkRoomUntouchedAchievements();
          }
        }
        sound.playWaveClear();
        const greedyTrap = this.hasLairModifier('greedy_crates');
        if (greedyTrap) {
          const burstShards = 24 + map.lairIndex * 8;
          this.awardShards(burstShards);
          for (let s = 0; s < 8; s++) {
            const ang = (s / 8) * Math.PI * 2;
            this.shardDrops.push({
              x: this.player.x + Math.cos(ang) * 28,
              y: this.player.y + Math.sin(ang) * 28,
              vx: Math.cos(ang) * 115,
              vy: Math.sin(ang) * 115,
              value: 2 + map.lairIndex,
              life: 14,
              bob: s * 0.5,
              kind: 'shard',
              ...this.makeChestOrbProps(s, 8),
            });
          }
          this.floatingTexts.push({
            x: this.player.x,
            y: this.player.y - 30,
            vy: -42,
            text: `+${burstShards} GREEDY SHARDS`,
            life: 1.25,
            maxLife: 1.25,
            color: '#fbbf24',
            scale: 1.05,
          });
        }
        this.openSectorLootDraft('trap_crate', greedyTrap ? 3 : 2, 1.0);
        return;
      }
    }

    // Check Corrupted Terminal 2-wave mini-ambush progression
    if (map.terminalAmbushActive && map.terminalAmbushRoomId === room.id) {
      const ambushAlive = this.enemies.some((e) =>
        map.terminalAmbushEnemyIds.includes(e.id)
      );
      if (!ambushAlive) {
        if (map.terminalAmbushWave === 1) {
          const anchor = map.terminalAmbushPos ?? { xNorm: 0.5, yNorm: 0.5 };
          const cx = this.arena.x + anchor.xNorm * this.arena.w;
          const cy = this.arena.y + anchor.yNorm * this.arena.h;
          map.terminalAmbushWave = 2;
          const ambushCfg = LAIR_CONFIGS[map.lairIndex];
          map.terminalAmbushEnemyIds = this.spawnSectorAmbushPackNear(
            ['brute', 'wisp', 'wisp', 'mite'],
            cx,
            cy,
            ambushCfg.ambushHpMult
          );
          sound.playBossSummon();
          this.shakeIntensity = Math.max(this.shakeIntensity, 4.5);
          this.showBanner('AMBUSH WAVE 2', 'Clear terminal hostiles for a 3-choice Mod Draft', 1.8);
        } else {
          map.terminalAmbushActive = false;
          map.terminalAmbushRoomId = null;
          map.terminalAmbushWave = 0;
          map.terminalAmbushPos = null;
          map.terminalAmbushEnemyIds = [];
          if (room.wave2Spawned || map.purgeActive || this.isExtracting) {
            room.locked = false;
            room.cleared = this.enemies.length === 0;
            if (room.cleared) {
              this.checkRoomUntouchedAchievements();
            }
          }
          if (this.isTutorialRun) {
            this.unlockTutorialRoom(2);
            this.emitHud();
            return;
          }
          sound.playWaveClear();
          this.openSectorLootDraft('terminal', 3, this.getSectorLootUpgradeBias());
          return;
        }
      }
    }

    // Update props in current room
    let updateVentIndex = 0;
    for (const prop of room.props) {
      prop.pulsePhase += dt;
      const pos = getPropWorldPos(this.arena, prop);
      const dist = Math.hypot(this.player.x - pos.x, this.player.y - pos.y);
      const inside = dist <= prop.radius + this.player.radius * 0.65;

      if (prop.kind === 'hazard_vent') {
        const idx = updateVentIndex++;
        const state = getThermalGrateState(this.worldTime, idx);
        const cx = Math.round(pos.x / 2) * 2;
        const cy = Math.round(pos.y / 2) * 2;
        const half = Math.max(20, Math.round(prop.radius / 2) * 2);
        const inVentSquare =
          Math.abs(this.player.x - cx) <= half &&
          Math.abs(this.player.y - cy) <= half;
        if (state.phase === 'burst') {
          if (inVentSquare && prop.damageCooldown <= 0) {
            prop.damageCooldown = 1.5; // at most once per 1.2s burst
            const dmg = Math.max(4, Math.round(this.stats.maxHp * 0.06));
            this.damagePlayer(dmg);
            this.spawnBurst(this.player.x, this.player.y, '#fb7185', 6, 95);
          }
        } else {
          prop.damageCooldown = 0;
        }
        continue;
      }

      if (prop.kind === 'drop_pad') continue;

      if (prop.kind === 'boss_pedestal') {
        if (
          room.role === 'boss' &&
          !map.bossEngaged &&
          !map.bossDefeated &&
          !this.bossDefeatedThisRun &&
          map.doorCooldown <= 0 &&
          inside
        ) {
          this.openBossPrompt(map.currentRoomId, null);
          return;
        }
        continue;
      }

      if (prop.completed) continue;

      if (inside) {
        prop.progress = Math.min(prop.holdDuration, prop.progress + dt);
        if (prop.progress >= prop.holdDuration) {
          this.completeSectorProp(map, prop, pos.x, pos.y);
        }
      } else if (prop.progress > 0) {
        const decayRate = prop.kind === 'extraction_beacon' ? 0.85 : 1.1;
        prop.progress = Math.max(0, prop.progress - dt * decayRate);
      }
    }

    // Sector Purge countdown timer (ticks during active Boss fights; paused on pre-boss prompt)
    this.tickSectorPurgeCountdown(dt);

    // Escalating Purge Tiers in exploration rooms (suppressed during boss fight/prompt)
    if (map.purgeActive && !this.boss && !this.bossPromptActive) {
      map.purgeElapsedSec = (map.purgeElapsedSec ?? 0) + dt;
      const esc = this.getPurgeEscalationParams(map.purgeElapsedSec);
      if (esc.tier > this.lastPurgeTierNotified) {
        this.lastPurgeTierNotified = esc.tier;
        sound.playBossSummon();
        this.shakeIntensity = Math.max(this.shakeIntensity, Math.min(8, 3.5 + esc.tier));
        if (esc.tier === 2) {
          this.showBanner('PURGE TIER 2', 'Heavy units incoming · Enemies +12% faster', 2.2);
        } else {
          this.showBanner(
            `PURGE TIER ${esc.tier} — DELETION WAVE`,
            `Cap ${esc.enemyCap} · Speed ${esc.moveSpeedMult.toFixed(2)}× · Extract immediately`,
            2.4
          );
        }
      }
      map.purgeSpawnTimer -= dt;
      if (map.purgeSpawnTimer <= 0 && this.enemies.length < esc.enemyCap) {
        map.purgeSpawnTimer = esc.spawnInterval;
        const toSpawn = Math.min(esc.batchSize, esc.enemyCap - this.enemies.length);
        for (let s = 0; s < toSpawn; s++) {
          const roll = this.rng.next();
          const kind: EnemyKind =
            roll < esc.bruteChance
              ? 'brute'
              : roll < esc.bruteChance + esc.wispChance
                ? 'wisp'
                : 'mite';
          this.spawnSectorEnemy(kind, esc.hpMult);
        }
      }
    }

    // Doorway traversal checks (blocked only while room is locked and neither Purge nor Extract is active)
    if (map.doorCooldown <= 0 && (!room.locked || map.purgeActive || this.isExtracting)) {
      const pad = this.player.radius + 14;
      const cx = this.arena.x + this.arena.w / 2;
      const cy = this.arena.y + this.arena.h / 2;
      const halfDoor = SECTOR_DOOR_WIDTH * 0.56;

      let chosenDir: Direction | null = null;
      if (
        room.doors.north !== undefined &&
        Math.abs(this.player.x - cx) <= halfDoor &&
        this.player.y <= this.arena.y + pad
      ) {
        chosenDir = 'north';
      } else if (
        room.doors.south !== undefined &&
        Math.abs(this.player.x - cx) <= halfDoor &&
        this.player.y >= this.arena.y + this.arena.h - pad
      ) {
        chosenDir = 'south';
      } else if (
        room.doors.west !== undefined &&
        Math.abs(this.player.y - cy) <= halfDoor &&
        this.player.x <= this.arena.x + pad
      ) {
        chosenDir = 'west';
      } else if (
        room.doors.east !== undefined &&
        Math.abs(this.player.y - cy) <= halfDoor &&
        this.player.x >= this.arena.x + this.arena.w - pad
      ) {
        chosenDir = 'east';
      }

      if (chosenDir !== null) {
        const nextRoomId = room.doors[chosenDir];
        if (nextRoomId !== undefined) {
          const targetRoom = map.rooms[nextRoomId];
          if (targetRoom.role === 'boss' && !map.bossEngaged && !map.bossDefeated && !this.bossDefeatedThisRun) {
            this.openBossPrompt(map.currentRoomId, chosenDir);
            return;
          }
          this.transitionToSectorRoom(map, nextRoomId, chosenDir);
        }
      }
    }
  }

  private openBossPrompt(fromRoomId: number, exitDir: Direction | null): void {
    this.bossPromptActive = true;
    this.bossPromptFromRoomId = fromRoomId;
    this.bossPromptExitDir = exitDir;
    this.isMouseDown = false;
    this.activePointerId = null;
    this.joystickX = 0;
    this.joystickY = 0;
    this.keys.clear();
    this.emitHud();
  }

  public engageSectorBoss(): void {
    const map = this.sectorMap;
    if (!map || !this.bossPromptActive) return;

    this.bossPromptActive = false;
    const bossRoom = map.rooms[map.bossRoomId];
    const fromRoomId = this.bossPromptFromRoomId ?? map.currentRoomId;
    const exitDir = this.bossPromptExitDir;
    this.bossPromptFromRoomId = null;
    this.bossPromptExitDir = null;

    if (map.currentRoomId !== bossRoom.id) {
      this.sectorRoomEnemies.set(fromRoomId, this.enemies);
      this.sectorRoomShards.set(fromRoomId, this.shardDrops);
      this.projectiles = [];
      this.bolts = [];
      this.shockwaves = [];
      this.icePatches = [];
      this.arcStrikes = [];
      this.electricTrails = [];
      this.gravityWells = [];
      this.stormSpikePatches = [];
      this.seekingArcBolts = [];
      this.conduitStormWisps = [];
      this.conduitArcPulseWaves = [];
      this.conduitOverloadColumns = [];
      this.conduitOverloadRings = [];
      this.firewallBraceTimer = 0;
      this.clearAnomalyHazards();
      map.currentRoomId = bossRoom.id;
      bossRoom.visited = true;
      // Rebuild arena bounds for the tighter Boss Room before placing player or spawning the boss
      this.updateArenaBounds();
      this.syncArenaVisuals(true);
      if (exitDir) {
        const enterEdge = oppositeDirection(exitDir);
        const sp = getDoorSpawnPos(this.arena, enterEdge, this.player.radius);
        this.player.x = sp.x;
        this.player.y = sp.y;
      } else {
        this.player.x = this.arena.x + this.arena.w * 0.5;
        this.player.y = this.arena.y + this.arena.h * 0.78;
      }
      this.player.trail = [];
    }

    map.bossEngaged = true;
    bossRoom.locked = true;
    this.enemies = [];
    this.shardDrops = [];
    this.glitchDecoyMines = [];
    this.glitchStealthTimer = 0;
    this.glitchPostStealthWindowTimer = 0;
    this.glitchPostCrashWindowTimer = 0;
    this.glitchLastDecoyPos = null;
    this.tookDamageInCurrentRoom = false;
    this.glitchDeployedDecoyInCurrentRoom = false;
    this.roomUntouchedCheckedThisRoom = false;
    const prevLairRoomLabel = map.rooms[fromRoomId]?.label;
    this.isBossRoom = true;
    this.resetTotemHealRoomState(true, prevLairRoomLabel ? `Sector Room ${prevLairRoomLabel}` : undefined);
    this.updateArenaBounds();
    this.syncArenaVisuals(true);
    this.clampPlayer();
    this.updateCamera(true);

    this.resetBossPurgeHazard();
    this.primeStabilizerForMajorEncounter();
    const boss = this.spawnBoss(map.lairIndex * ROOMS_PER_ACT);
    this.bossPurgeBannerShown = map.purgeActive;
    sound.playBossSummon();
    this.shakeIntensity = Math.max(this.shakeIntensity, 8);
    this.showBanner(
      boss.name,
      map.purgeActive
        ? `Lair ${map.lairIndex} Boss · PURGE OVERCLOCK (+18% speed & perimeter hazard)`
        : `Lair ${map.lairIndex} Boss · Doors sealed until defeated`,
      map.purgeActive ? 2.8 : 2.2
    );
    this.persistRunSnapshot('playing');
    this.emitHud();
  }

  public declineSectorBoss(): void {
    const map = this.sectorMap;
    if (!this.bossPromptActive) return;
    this.bossPromptActive = false;
    this.isMouseDown = false;
    this.activePointerId = null;
    this.keys.clear();

    if (map) {
      const fromRoomId = this.bossPromptFromRoomId;
      const exitDir = this.bossPromptExitDir;
      if (fromRoomId !== null && map.currentRoomId === map.bossRoomId && fromRoomId !== map.bossRoomId) {
        map.currentRoomId = fromRoomId;
        this.updateArenaBounds();
        this.syncArenaVisuals(true);
        this.enemies = this.sectorRoomEnemies.get(fromRoomId) ?? [];
        this.shardDrops = this.sectorRoomShards.get(fromRoomId) ?? [];
        this.player.x = this.arena.x + this.arena.w * 0.5;
        this.player.y = this.arena.y + this.arena.h * 0.5;
      } else if (exitDir !== null) {
        // Step player safely back from the Boss doorway inside their current room
        const back = 58;
        if (exitDir === 'north') this.player.y = Math.min(this.arena.y + this.arena.h - 40, this.player.y + back);
        else if (exitDir === 'south') this.player.y = Math.max(this.arena.y + 40, this.player.y - back);
        else if (exitDir === 'west') this.player.x = Math.min(this.arena.x + this.arena.w - 40, this.player.x + back);
        else if (exitDir === 'east') this.player.x = Math.max(this.arena.x + 40, this.player.x - back);
      } else {
        this.player.y = Math.min(this.arena.y + this.arena.h - 44, this.player.y + 64);
      }
      this.clampPlayer();
      this.updateCamera(true);
      map.doorCooldown = 1.1;
    }

    this.bossPromptFromRoomId = null;
    this.bossPromptExitDir = null;
    this.emitHud();
  }

  private transitionToSectorRoom(
    map: SectorMapState,
    nextRoomId: number,
    exitDir: Direction
  ): void {
    const prevRoomId = map.currentRoomId;
    // Save live enemies & shard drops for the room we're leaving
    this.sectorRoomEnemies.set(prevRoomId, this.enemies);
    this.sectorRoomShards.set(prevRoomId, this.shardDrops);

    // Clear transient combat projectiles/bolts/hazards on room switch
    this.projectiles = [];
    this.bolts = [];
    this.shockwaves = [];
    this.icePatches = [];
    this.arcStrikes = [];
    this.electricTrails = [];
    this.gravityWells = [];
    this.tookDamageInCurrentRoom = false;
    this.glitchDeployedDecoyInCurrentRoom = false;
    this.roomUntouchedCheckedThisRoom = false;
    this.stormSpikePatches = [];
    this.seekingArcBolts = [];
    this.conduitStormWisps = [];
    this.conduitArcPulseWaves = [];
    this.conduitOverloadColumns = [];
    this.conduitOverloadRings = [];
    this.glitchDecoyMines = [];
    this.glitchStealthTimer = 0;
    this.glitchPostStealthWindowTimer = 0;
    this.glitchPostCrashWindowTimer = 0;
    this.glitchLastDecoyPos = null;
    this.firewallBraceTimer = 0;
    this.clearAnomalyHazards();

    if (this.overclockBuff && nextRoomId !== prevRoomId) {
      this.overclockBuff.roomsLeft -= 1;
      if (this.overclockBuff.roomsLeft <= 0) {
        this.overclockBuff = null;
      }
    }

    if (this.corruptedAnomaly && nextRoomId !== prevRoomId) {
      const nextRoomObj = map.rooms[nextRoomId];
      if (nextRoomObj?.role === 'boss') {
        this.corruptedAnomaly = null;
      } else if (this.corruptedAnomaly.roomsLeft !== undefined) {
        this.corruptedAnomaly.roomsLeft -= 1;
        if (this.corruptedAnomaly.roomsLeft <= 0) {
          this.corruptedAnomaly = null;
          this.showBanner('ANOMALY EXPIRED', 'Glass Override instability subsided', 2.0);
        }
      }
    }

    map.currentRoomId = nextRoomId;
    const nextRoom = map.rooms[nextRoomId];
    nextRoom.visited = true;
    this.resetStabilizerForNewRoom(nextRoom.role === 'boss');
    const prevSectorRoom = map.rooms[prevRoomId];
    this.resetTotemHealRoomState(true, prevSectorRoom ? `Sector Room ${prevSectorRoom.label}` : undefined);

    // Recompute arena bounds before placing player at the entry doorway (Airlock is smaller than normal rooms)
    this.updateArenaBounds();
    this.syncArenaVisuals(true);

    // Move player to the entry doorway BEFORE spawning patrols so safe distance checks use the real entry point
    const enterEdge = oppositeDirection(exitDir);
    const spawnPos = getDoorSpawnPos(this.arena, enterEdge, this.player.radius);
    this.player.x = spawnPos.x;
    this.player.y = spawnPos.y;
    this.player.trail = [];
    this.clampPlayer();
    this.updateCamera(true);

    // Restore persisted enemies & shards, or spawn initial patrols on first entry
    this.enemies = this.sectorRoomEnemies.get(nextRoomId) ?? [];
    this.shardDrops = this.sectorRoomShards.get(nextRoomId) ?? [];
    if (this.isTutorialRun && this.tutorialStep === 'door_open') {
      this.tutorialStep = null;
      this.tutorialNeedsConfirm = false;
    }
    if (this.isTutorialRun && nextRoomId === 1 && !this.tutorialRoom2Entered) {
      this.tutorialRoom2Entered = true;
      this.setTutorialPrompt('r2_crate', false, false);
    } else if (this.isTutorialRun && nextRoomId === 2 && !this.tutorialRoom3Entered) {
      this.tutorialRoom3Entered = true;
      this.setTutorialPrompt('r3_terminal', false, false);
    } else if (this.isTutorialRun && nextRoomId === 3 && !this.tutorialRoom4Entered) {
      this.tutorialRoom4Entered = true;
      this.setTutorialPrompt('r4_entry', true, true);
    } else if (!nextRoom.patrolSpawned) {
      nextRoom.patrolSpawned = true;
      this.spawnSectorPatrol(nextRoom.id);
    }

    if (nextRoom.hasAnomaly) {
      if (!nextRoom.anomalyKind) {
        nextRoom.anomalyKind =
          SECTOR_ANOMALY_KINDS[this.rng.int(SECTOR_ANOMALY_KINDS.length)];
      }
      nextRoom.anomalyRevealed = true;
      this.activeAnomaly = nextRoom.anomalyKind;
      this.setupAnomalyForRoom(nextRoom.anomalyKind);
      this.anomalyIntroHoldTimer = 0.9;
    }

    map.doorCooldown = 0.55;
    map.transitionTimer = map.transitionDuration;
    map.transitionEnterDir = enterEdge;
    this.idleTime = 0;

    sound.playDash();
    const hasExtractBeacon = nextRoom.props.some((p) => p.kind === 'extraction_beacon');
    if (this.activeAnomaly) {
      const aMeta = SECTOR_ANOMALY_META[this.activeAnomaly];
      this.showBanner(`ANOMALY: ${aMeta.label}`, aMeta.subtitle, 1.7);
    } else {
      this.showBanner(
        nextRoom.label,
        hasExtractBeacon && !nextRoom.locked
          ? `Stand in Beacon ring ${SECTOR_BEACON_HOLD_SEC}s to extract`
          : nextRoom.locked
            ? 'Clear hostiles to unlock doors'
            : null,
        1.4
      );
    }
    this.persistRunSnapshot('playing');
    this.emitHud();
  }

  private clearAnomalyHazards(): void {
    this.activeAnomaly = null;
    this.anomalyIntroHoldTimer = 0;
    this.coolantPuddles = [];
    this.powerSurgeZones = [];
    this.arcAnomalies = [];
    this.powerSurgeSpawnTimer = 0;
    this.lowGravDriftVx = 0;
    this.lowGravDriftVy = 0;
    this.volatileGravTimer = 0;
    this.volatileGravTelegraph = 0;
    if (!import.meta.env.DEV || !isDevForceLowGravityActive()) {
      clearLowGravityVisuals();
    }
  }

  private isLowGravityVisualActive(): boolean {
    if (this.phase !== 'playing' || !this.sectorMap) return false;
    return (
      this.activeAnomaly === 'low_gravity' ||
      (import.meta.env.DEV && isDevForceLowGravityActive())
    );
  }

  private getLowGravityRoomContext(): LowGravityRoomContext | null {
    if (!this.sectorMap) return null;
    const room = this.sectorMap.rooms[this.sectorMap.currentRoomId];
    if (!room) return null;
    return {
      seed: this.sectorMap.sectorNumber ?? this.rngSeed,
      lairIndex: this.sectorMap.lairIndex,
      roomId: room.id,
      doors: room.doors,
      arena: this.arena,
      artPx: this.arenaRenderer.getPixelSize(),
    };
  }

  private observeLowGravEnemyKnockback(
    enemyId: number,
    fromX: number,
    fromY: number,
    toX: number,
    toY: number
  ): void {
    if (!this.isLowGravityVisualActive()) return;
    recordLowGravKnockbackVisual(
      enemyId,
      fromX,
      fromY,
      toX,
      toY,
      this.arenaRenderer.getReducedMotion()
    );
  }

  private getKnockbackScale(): number {
    return this.activeAnomaly === 'low_gravity' ? 2.85 : 1.0;
  }

  private isEntityOnCoolantPuddle(x: number, y: number): boolean {
    if (this.activeAnomaly !== 'coolant_leak' || this.coolantPuddles.length === 0) {
      return false;
    }
    for (const pd of this.coolantPuddles) {
      if (Math.hypot(x - pd.x, y - pd.y) <= pd.radius) {
        return true;
      }
    }
    return false;
  }

  private getActiveSectorInteractProp(): SectorProp | null {
    const map = this.sectorMap;
    if (!map) return null;
    const room = map.rooms[map.currentRoomId];
    if (!room) return null;
    for (const prop of room.props) {
      if (prop.completed) continue;
      if (
        prop.kind !== 'data_crate' &&
        prop.kind !== 'corrupted_terminal' &&
        prop.kind !== 'extraction_beacon'
      ) {
        continue;
      }
      const pos = getPropWorldPos(this.arena, prop);
      if (Math.hypot(this.player.x - pos.x, this.player.y - pos.y) <= prop.radius + this.player.radius * 0.65) {
        return prop;
      }
    }
    return null;
  }

  private pickArcAnomalyPatrolPoint(
    avoidX: number,
    avoidY: number,
    biasTarget?: { x: number; y: number }
  ): { x: number; y: number } {
    const margin = 84;
    const minX = this.arena.x + margin;
    const maxX = Math.max(minX, this.arena.x + this.arena.w - margin);
    const minY = this.arena.y + margin;
    const maxY = Math.max(minY, this.arena.y + this.arena.h - margin);
    const unopenedProps = this.sectorMap
      ? this.sectorMap.rooms[this.sectorMap.currentRoomId].props.filter(
          (p) => !p.completed && (p.kind === 'data_crate' || p.kind === 'corrupted_terminal')
        )
      : [];

    let bestX = this.arena.x + this.arena.w * 0.5;
    let bestY = this.arena.y + this.arena.h * 0.5;
    let bestScore = -Infinity;

    for (let attempt = 0; attempt < 20; attempt++) {
      const rawX = minX + this.rng.next() * (maxX - minX);
      const rawY = minY + this.rng.next() * (maxY - minY);
      const cx = biasTarget
        ? Math.max(minX, Math.min(maxX, rawX * 0.65 + biasTarget.x * 0.35 + (this.rng.next() - 0.5) * 140))
        : rawX;
      const cy = biasTarget
        ? Math.max(minY, Math.min(maxY, rawY * 0.65 + biasTarget.y * 0.35 + (this.rng.next() - 0.5) * 140))
        : rawY;
      const dAvoid = Math.hypot(cx - avoidX, cy - avoidY);
      let dPropMin = 999;
      for (const p of unopenedProps) {
        const pp = getPropWorldPos(this.arena, p);
        dPropMin = Math.min(dPropMin, Math.hypot(cx - pp.x, cy - pp.y));
      }
      const dBias = biasTarget ? Math.hypot(cx - biasTarget.x, cy - biasTarget.y) : 0;
      const quadrantPenalty = biasTarget ? Math.max(0, dBias - 270) * 0.45 : 0;
      const score = Math.min(dAvoid, dPropMin) - quadrantPenalty;
      if (dAvoid >= 150 && dPropMin >= 145 && (!biasTarget || dBias <= 320)) {
        return { x: cx, y: cy };
      }
      if (score > bestScore) {
        bestScore = score;
        bestX = cx;
        bestY = cy;
      }
    }
    return { x: bestX, y: bestY };
  }

  private applyArcAnomalyLeash(
    a: GameEngine['arcAnomalies'][number],
    dt: number,
    playerLeash: number,
    propLeash: number,
    pushSpeed: number
  ): void {
    let pushX = 0;
    let pushY = 0;

    // Maintain breathing distance from the player during safe states
    const pdx = a.x - this.player.x;
    const pdy = a.y - this.player.y;
    const pDist = Math.hypot(pdx, pdy);
    if (pDist < playerLeash) {
      const ux = pDist > 0.01 ? pdx / pDist : 1;
      const uy = pDist > 0.01 ? pdy / pDist : 0;
      const weight = (playerLeash - pDist) / playerLeash;
      pushX += ux * weight;
      pushY += uy * weight;
    }

    // Never camp directly on top of unopened Data Crates or Corrupted Terminals
    if (this.sectorMap) {
      const room = this.sectorMap.rooms[this.sectorMap.currentRoomId];
      for (const prop of room.props) {
        if (prop.completed) continue;
        if (prop.kind !== 'data_crate' && prop.kind !== 'corrupted_terminal') continue;
        const pos = getPropWorldPos(this.arena, prop);
        const dx = a.x - pos.x;
        const dy = a.y - pos.y;
        const dist = Math.hypot(dx, dy);
        if (dist < propLeash) {
          const ux = dist > 0.01 ? dx / dist : 0;
          const uy = dist > 0.01 ? dy / dist : 1;
          const weight = (propLeash - dist) / propLeash;
          pushX += ux * (0.9 + weight);
          pushY += uy * (0.9 + weight);
        }
      }
    }

    const pushLen = Math.hypot(pushX, pushY);
    if (pushLen > 0.01) {
      a.x += (pushX / pushLen) * pushSpeed * dt;
      a.y += (pushY / pushLen) * pushSpeed * dt;
    }
  }

  private clampArcAnomalyToArena(a: GameEngine['arcAnomalies'][number]): void {
    const pad = 54;
    a.x = Math.max(this.arena.x + pad, Math.min(this.arena.x + this.arena.w - pad, a.x));
    a.y = Math.max(this.arena.y + pad, Math.min(this.arena.y + this.arena.h - pad, a.y));
  }

  private setupAnomalyForRoom(kind: SectorAnomalyKind): void {
    this.coolantPuddles = [];
    this.powerSurgeZones = [];
    this.arcAnomalies = [];
    this.powerSurgeSpawnTimer = 0;
    this.lowGravDriftVx = 0;
    this.lowGravDriftVy = 0;
    this.volatileGravTimer = 0;
    this.volatileGravTelegraph = 0;
    if (kind === 'low_gravity') {
      const lgCtx = this.getLowGravityRoomContext();
      if (lgCtx) ensureLowGravityRoomVisuals(lgCtx, true);
      if (this.difficultyTier >= 2) {
        this.volatileGravTimer = 2.2;
        this.volatileGravMode = this.rng.next() < 0.5 ? 'pull' : 'repulse';
      }
    }

    if (kind === 'coolant_leak') {
      const count =
        this.difficultyTier >= 2 ? 5 + this.rng.int(2) : 4 + this.rng.int(2);
      const minDim = Math.min(this.arena.w, this.arena.h);
      const radiusMult =
        this.difficultyTier === 3 ? 1.25 : this.difficultyTier === 2 ? 1.15 : 1.0;
      const baseRadius = Math.round(
        Math.max(92, Math.min(132, Math.round(minDim * 0.145))) * radiusMult
      );
      const margin = Math.max(76, Math.round(baseRadius * 0.85));
      const minSep = Math.max(120, Math.round(baseRadius * 1.45));
      for (let i = 0; i < count; i++) {
        let px = this.arena.x + this.arena.w * 0.5;
        let py = this.arena.y + this.arena.h * 0.5;
        for (let attempt = 0; attempt < 28; attempt++) {
          const cx =
            this.arena.x + margin + this.rng.next() * Math.max(40, this.arena.w - margin * 2);
          const cy =
            this.arena.y + margin + this.rng.next() * Math.max(40, this.arena.h - margin * 2);
          if (Math.hypot(cx - this.player.x, cy - this.player.y) < 105) continue;
          if (this.coolantPuddles.some((p) => Math.hypot(cx - p.x, cy - p.y) < minSep)) continue;
          px = cx;
          py = cy;
          break;
        }
        this.coolantPuddles.push({
          x: px,
          y: py,
          radius: baseRadius + Math.round(this.rng.next() * 20),
          seed: this.rng.next() * Math.PI * 2,
        });
      }
    } else if (kind === 'power_surge') {
      const count = this.difficultyTier >= 2 ? 2 : 1;
      const playerBias = { x: this.player.x, y: this.player.y };
      for (let idx = 0; idx < count; idx++) {
        const avoidX = idx === 1 && this.arcAnomalies[0] ? this.arcAnomalies[0].x : this.player.x;
        const avoidY = idx === 1 && this.arcAnomalies[0] ? this.arcAnomalies[0].y : this.player.y;
        const spawn = this.pickArcAnomalyPatrolPoint(avoidX, avoidY, idx === 0 ? playerBias : undefined);
        const patrol = this.pickArcAnomalyPatrolPoint(spawn.x, spawn.y, playerBias);
        const idleDuration = 1.0 + this.rng.next() * 0.5 + idx * 0.95;
        this.arcAnomalies.push({
          x: spawn.x,
          y: spawn.y,
          radius: 20,
          phase: 'idle',
          timer: idleDuration,
          duration: idleDuration,
          targetX: this.player.x,
          targetY: this.player.y,
          dampened: false,
          trail: [],
          patrolX: patrol.x,
          patrolY: patrol.y,
          hitCooldown: 0,
          enemyZapCooldown: 0,
          trailAccum: 0,
          hitFlash: false,
        });
      }
    }
  }

  private updateAnomalyHazards(dt: number): void {
    if (this.activeAnomaly === 'low_gravity' && this.difficultyTier >= 2) {
      if (this.anomalyIntroHoldTimer > 0) return;
      const activeInteract = this.getActiveSectorInteractProp();
      if (activeInteract !== null) return;

      if (this.volatileGravTelegraph > 0) {
        this.volatileGravTelegraph = Math.max(0, this.volatileGravTelegraph - dt);
        if (this.volatileGravTelegraph <= 0) {
          const cx = this.volatileGravX;
          const cy = this.volatileGravY;
          const pulseR = this.difficultyTier === 3 ? 265 : 225;
          if (this.volatileGravMode === 'pull') {
            if (this.gravityWells.length >= 4) this.gravityWells.shift();
            this.gravityWells.push({
              x: cx,
              y: cy,
              life: 1.35,
              maxLife: 1.35,
              radius: pulseR,
              strength: this.difficultyTier === 3 ? 255 : 210,
              affectPlayer: true,
            });
            this.spawnBurst(cx, cy, '#c084fc', 16, 150);
          } else {
            this.shockwaves.push({
              x: cx,
              y: cy,
              radius: 16,
              maxRadius: pulseR,
              life: 0.42,
              maxLife: 0.42,
              color: '#38bdf8',
              lineWidth: 3.2,
            });
            const pushForce = this.difficultyTier === 3 ? 135 : 105;
            for (const e of this.enemies) {
              if (e.hp <= 0 || (e.spawnDelay ?? 0) > 0) continue;
              const dx = e.x - cx;
              const dy = e.y - cy;
              const d = Math.hypot(dx, dy);
              if (d < pulseR + e.radius) {
                const ux = d > 1 ? dx / d : 1;
                const uy = d > 1 ? dy / d : 0;
                const falloff = 0.45 + 0.55 * (1 - Math.min(1, d / pulseR));
                const prevEx = e.x;
                const prevEy = e.y;
                e.x += ux * pushForce * falloff;
                e.y += uy * pushForce * falloff;
                this.observeLowGravEnemyKnockback(e.id, prevEx, prevEy, e.x, e.y);
              }
            }
            if (this.dashTimer <= 0 && !this.isFirewallAnchorActive()) {
              const pdx = this.player.x - cx;
              const pdy = this.player.y - cy;
              const pd = Math.hypot(pdx, pdy);
              if (pd < pulseR + this.player.radius) {
                const ux = pd > 1 ? pdx / pd : 1;
                const uy = pd > 1 ? pdy / pd : 0;
                const falloff = 0.45 + 0.55 * (1 - Math.min(1, pd / pulseR));
                this.lowGravDriftVx += ux * 290 * falloff;
                this.lowGravDriftVy += uy * 290 * falloff;
              }
            }
            this.spawnBurst(cx, cy, '#38bdf8', 18, 175);
          }
          this.shakeIntensity = Math.max(this.shakeIntensity, 4);
          this.volatileGravMode = this.volatileGravMode === 'pull' ? 'repulse' : 'pull';
          this.volatileGravTimer = this.difficultyTier === 3 ? 3.8 : 4.6;
        }
      } else {
        this.volatileGravTimer -= dt;
        if (this.volatileGravTimer <= 0.95) {
          this.volatileGravTelegraph = 0.95;
          const pad = 110;
          this.volatileGravX = Math.max(
            this.arena.x + pad,
            Math.min(this.arena.x + this.arena.w - pad, this.player.x + this.rng.range(-75, 75))
          );
          this.volatileGravY = Math.max(
            this.arena.y + pad,
            Math.min(this.arena.y + this.arena.h - pad, this.player.y + this.rng.range(-75, 75))
          );
          sound.playBossTelegraph();
        }
      }
      return;
    }

    if (this.activeAnomaly !== 'power_surge') return;

    // Fade any discharge shock flashes from completed surges
    for (let i = this.powerSurgeZones.length - 1; i >= 0; i--) {
      const z = this.powerSurgeZones[i];
      z.flashTimer -= dt;
      if (z.flashTimer <= 0) {
        this.powerSurgeZones.splice(i, 1);
      }
    }

    if (this.arcAnomalies.length === 0) return;

    const activeInteract = this.getActiveSectorInteractProp();
    const isChanneling = activeInteract !== null;
    const isTier3 = this.difficultyTier === 3;

    // Tightened 4-state rhythmic cycle (slightly faster cadence at Tier 3)
    const IDLE_SPEED = isTier3 ? 86 : 78;
    const TELEGRAPH_SEC = isTier3 ? 0.58 : 0.7;
    const SURGE_SEC = isTier3 ? 2.0 : 1.9;
    const SURGE_SPEED = isTier3 ? 248 : 230;
    const SURGE_DAMPENED_SPEED = 100;
    const COOLDOWN_SEC = isTier3 ? 1.75 : 2.25;
    const LEASH_PUSH_SPEED = 72;
    const IDLE_PLAYER_LEASH = 150;
    const COOLDOWN_PLAYER_LEASH = 124;
    const PROP_LEASH = 145;

    for (const a of this.arcAnomalies) {
      // Fade crackling surge trail nodes
      for (let i = a.trail.length - 1; i >= 0; i--) {
        a.trail[i].life -= dt;
        if (a.trail[i].life <= 0) {
          a.trail.splice(i, 1);
        }
      }

      if (a.hitCooldown > 0) a.hitCooldown = Math.max(0, a.hitCooldown - dt);
      if (a.enemyZapCooldown > 0) a.enemyZapCooldown = Math.max(0, a.enemyZapCooldown - dt);

      if (this.anomalyIntroHoldTimer > 0) continue;

      a.dampened = isChanneling;

      if (a.phase === 'idle') {
        const dx = a.patrolX - a.x;
        const dy = a.patrolY - a.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 28) {
          const nextPt = this.pickArcAnomalyPatrolPoint(this.player.x, this.player.y, {
            x: this.player.x,
            y: this.player.y,
          });
          a.patrolX = nextPt.x;
          a.patrolY = nextPt.y;
        } else {
          a.x += (dx / dist) * IDLE_SPEED * dt;
          a.y += (dy / dist) * IDLE_SPEED * dt;
        }
        this.applyArcAnomalyLeash(a, dt, IDLE_PLAYER_LEASH, PROP_LEASH, LEASH_PUSH_SPEED);
        this.clampArcAnomalyToArena(a);

        if (!isChanneling) {
          a.timer -= dt;
          if (a.timer <= 0) {
            a.phase = 'telegraph';
            a.duration = TELEGRAPH_SEC;
            a.timer = TELEGRAPH_SEC;
            a.targetX = this.player.x;
            a.targetY = this.player.y;
            sound.playArcChargeHum();
          }
        }
        continue;
      }

      if (a.phase === 'telegraph') {
        a.timer -= isChanneling ? dt * 0.35 : dt;
        if (a.timer <= 0) {
          a.phase = 'surge';
          a.duration = SURGE_SEC;
          a.timer = SURGE_SEC;
          a.trail = [{ x: a.x, y: a.y, life: 0.45, maxLife: 0.45 }];
          a.trailAccum = 0;
          sound.playTetherSnap();
        }
        continue;
      }

      if (a.phase === 'surge') {
        const dx = this.player.x - a.x;
        const dy = this.player.y - a.y;
        const dist = Math.hypot(dx, dy) || 1;
        const moveSpeed = isChanneling ? SURGE_DAMPENED_SPEED : SURGE_SPEED;
        a.x += (dx / dist) * moveSpeed * dt;
        a.y += (dy / dist) * moveSpeed * dt;
        this.clampArcAnomalyToArena(a);

        a.trailAccum += dt;
        if (a.trailAccum >= 0.032) {
          a.trailAccum = 0;
          a.trail.push({ x: a.x, y: a.y, life: 0.42, maxLife: 0.42 });
          if (a.trail.length > 16) a.trail.shift();
        }

        if (
          a.hitCooldown <= 0 &&
          Math.hypot(this.player.x - a.x, this.player.y - a.y) <= a.radius + this.player.radius + 10
        ) {
          a.hitCooldown = 0.85;
          a.hitFlash = true;
          const dmg = Math.max(10, Math.round(this.stats.maxHp * 0.11));
          this.damagePlayer(dmg);
          this.spawnBurst(a.x, a.y, '#67e8f9', 12, 165);
          this.shakeIntensity = Math.max(this.shakeIntensity, 4.5);
        }

        if (a.enemyZapCooldown <= 0) {
          const enemyZapDmg = Math.max(24, this.stats.damage * 1.85);
          let zapped = false;
          for (const e of [...this.enemies]) {
            if (e.hp <= 0) continue;
            if (Math.hypot(e.x - a.x, e.y - a.y) <= a.radius + e.radius + 32) {
              this.damageEnemy(e, enemyZapDmg, false, true, false);
              zapped = true;
            }
          }
          if (zapped) a.enemyZapCooldown = 0.55;
        }

        a.timer -= dt;
        if (a.timer <= 0) {
          this.powerSurgeZones.push({
            x: a.x,
            y: a.y,
            radius: 78,
            elapsed: 0,
            telegraphDuration: 0,
            fired: true,
            flashTimer: 0.3,
            damage: 0,
          });
          this.spawnBurst(a.x, a.y, '#67e8f9', 14, 150);
          this.shakeIntensity = Math.max(this.shakeIntensity, 3.5);
          a.phase = 'cooldown';
          a.duration = COOLDOWN_SEC;
          a.timer = COOLDOWN_SEC;
        }
        continue;
      }

      // COOLDOWN / RECOVER
      this.applyArcAnomalyLeash(a, dt, COOLDOWN_PLAYER_LEASH, PROP_LEASH, LEASH_PUSH_SPEED);
      this.clampArcAnomalyToArena(a);
      a.timer -= dt;
      if (a.timer <= 0) {
        const nextPt = this.pickArcAnomalyPatrolPoint(this.player.x, this.player.y, {
          x: this.player.x,
          y: this.player.y,
        });
        const idleDuration = 1.0 + this.rng.next() * 0.5;
        a.phase = 'idle';
        a.duration = idleDuration;
        a.timer = idleDuration;
        a.patrolX = nextPt.x;
        a.patrolY = nextPt.y;
      }
    }
  }

  private findSafeSectorSpawnPos(
    enemyRadius: number,
    minDistFromPlayer = SECTOR_MIN_SPAWN_DIST,
    minDistFromDoor = 180
  ): { x: number; y: number } {
    const pad = enemyRadius + 24;
    const minX = this.arena.x + pad;
    const maxX = Math.max(minX, this.arena.x + this.arena.w - pad);
    const minY = this.arena.y + pad;
    const maxY = Math.max(minY, this.arena.y + this.arena.h - pad);

    const avoidDoors: Array<{ x: number; y: number }> = [];
    if (this.sectorMap) {
      const room = this.sectorMap.rooms[this.sectorMap.currentRoomId];
      for (const dir of ['north', 'south', 'east', 'west'] as Direction[]) {
        if (room.doors[dir] === undefined) continue;
        const rect = getDoorRect(this.arena, dir, SECTOR_DOOR_WIDTH, SECTOR_DOOR_DEPTH);
        avoidDoors.push({ x: rect.x + rect.w / 2, y: rect.y + rect.h / 2 });
      }
    }

    let bestX = this.arena.x + this.arena.w * 0.5;
    let bestY = this.arena.y + this.arena.h * 0.5;
    let bestScore = -1;

    const roomObstacles = this.sectorMap
      ? this.sectorMap.rooms[this.sectorMap.currentRoomId].obstacles
      : [];

    for (let attempt = 0; attempt < 36; attempt++) {
      const cx = minX + this.rng.next() * (maxX - minX);
      const cy = minY + this.rng.next() * (maxY - minY);
      if (roomObstacles.length > 0 && this.pointHitsAnyObstacle(cx, cy, enemyRadius + 16, roomObstacles)) {
        continue;
      }
      const pDist = Math.hypot(cx - this.player.x, cy - this.player.y);
      let dMin = Infinity;
      for (const door of avoidDoors) {
        const d = Math.hypot(cx - door.x, cy - door.y);
        if (d < dMin) dMin = d;
      }

      if (pDist >= minDistFromPlayer && dMin >= minDistFromDoor) {
        return { x: cx, y: cy };
      }

      const score = Math.min(pDist, dMin);
      if (score > bestScore) {
        bestScore = score;
        bestX = cx;
        bestY = cy;
      }
    }

    return { x: bestX, y: bestY };
  }

  private spawnSectorEnemy(
    kind: EnemyKind,
    hpMult = 1,
    posOverride?: { x: number; y: number }
  ): Enemy | null {
    const beforeLen = this.enemies.length;
    this.spawnAmbushEnemy(kind);
    if (this.enemies.length === beforeLen) return null;
    const spawned = this.enemies[this.enemies.length - 1];
    if (hpMult !== 1) {
      spawned.maxHp = Math.round(spawned.maxHp * hpMult);
      spawned.hp = spawned.maxHp;
    }
    const safePos = posOverride ?? this.findSafeSectorSpawnPos(spawned.radius);
    spawned.x = safePos.x;
    spawned.y = safePos.y;
    spawned.spawnDelay = SECTOR_SPAWN_TELEGRAPH_SEC;
    spawned.spawnDelayMax = SECTOR_SPAWN_TELEGRAPH_SEC;
    return spawned;
  }

  private spawnSectorPatrol(roomId: number): void {
    const map = this.sectorMap;
    if (!map || roomId === 0) return;
    const room = map.rooms[roomId];
    if (room.role === 'boss') return;

    if (room.role === 'extract') {
      // Extraction room guard pack (single wave, doors stay open so player can always bail)
      const extractCount = this.difficultyTier === 3 ? 6 : this.difficultyTier === 2 ? 5 : 4;
      for (let i = 0; i < extractCount; i++) {
        const kind: EnemyKind = i === 0 || (this.difficultyTier >= 2 && i === 4) ? 'wisp' : 'mite';
        this.spawnSectorEnemy(kind, 1.25);
      }
      room.wave1InitialCount = extractCount;
      room.wave2Spawned = true;
      room.wave2Timer = 0;
      room.locked = false;
      return;
    }

    // Exploration room Wave 1: lock doors until both waves (and any ambush) are cleared, unless Purge/Extract active
    const cfg = LAIR_CONFIGS[map.lairIndex];
    const wave1Kinds = this.scaleSectorWaveKinds(
      cfg.wave1Kinds,
      Math.max(1, Math.round(cfg.wave1Kinds.length * 0.3)),
      Math.max(2, Math.round(cfg.wave1Kinds.length * 0.55)),
      false
    );
    for (const kind of wave1Kinds) {
      this.spawnSectorEnemy(kind, cfg.exploreHpMult);
    }
    room.wave1InitialCount = wave1Kinds.length;
    room.wave2Spawned = false;
    room.wave2Timer = SECTOR_EXPLORE_WAVE2_DELAY;
    room.locked = !map.purgeActive && !this.isExtracting;
  }

  private spawnSectorExploreWave2(room: SectorRoom): void {
    const map = this.sectorMap;
    const cfg = LAIR_CONFIGS[map?.lairIndex ?? 1];
    room.wave2Spawned = true;
    room.wave2Timer = 0;
    // Include Hull-Warden ('brute') and Oculus Sentries ('wisp') alongside mites
    const wave2Kinds = this.scaleSectorWaveKinds(
      cfg.wave2Kinds,
      Math.max(1, Math.round(cfg.wave2Kinds.length * 0.3)),
      Math.max(2, Math.round(cfg.wave2Kinds.length * 0.55)),
      true
    );
    for (const kind of wave2Kinds) {
      this.spawnSectorEnemy(kind, cfg.exploreHpMult);
    }
    sound.playBossSummon();
    this.shakeIntensity = Math.max(this.shakeIntensity, 3.5);
    this.showBanner('WAVE 2', 'Hull-Warden & Sentries inbound!', 1.6);
  }

  private spawnSectorAmbushPackNear(
    kinds: EnemyKind[],
    cx: number,
    cy: number,
    hpMult = 1
  ): number[] {
    const scaledKinds = this.scaleSectorWaveKinds(kinds, 1, 2, true);
    const ids: number[] = [];
    const total = scaledKinds.length;
    for (let i = 0; i < total; i++) {
      const angle = (i / Math.max(1, total)) * Math.PI * 2 + this.rng.range(-0.35, 0.35);
      const dist = 110 + this.rng.range(0, 60);
      const pad = 42;
      let sx = Math.max(this.arena.x + pad, Math.min(this.arena.x + this.arena.w - pad, cx + Math.cos(angle) * dist));
      let sy = Math.max(this.arena.y + pad, Math.min(this.arena.y + this.arena.h - pad, cy + Math.sin(angle) * dist));
      // Enforce minimum safe distance from player and doorways
      const pDist = Math.hypot(sx - this.player.x, sy - this.player.y);
      const safePos =
        pDist < SECTOR_MIN_SPAWN_DIST
          ? this.findSafeSectorSpawnPos(24, SECTOR_MIN_SPAWN_DIST, 160)
          : { x: sx, y: sy };
      const spawned = this.spawnSectorEnemy(scaledKinds[i], hpMult, safePos);
      if (!spawned) continue;
      this.spawnBurst(spawned.x, spawned.y, '#e879f9', 8, 95);
      ids.push(spawned.id);
    }
    return ids;
  }

  private populateLairObstaclesForFullRoom(map: SectorMapState): void {
    const { baseW, baseH, sidePad } = this.computeBaseArenaDims();
    const fullW = Math.round(baseW * SECTOR_ROOM_SCALE);
    const fullH = Math.round(baseH * SECTOR_ROOM_SCALE);
    const worldViewW = Math.max(this.viewW, fullW + sidePad * 2);
    const fullArena = {
      x: Math.round((worldViewW - fullW) / 2),
      y: this.topInset,
      w: fullW,
      h: fullH,
    };
    populateSectorObstacles(map, fullArena, this.rng);
  }

  private enterNextBossLair(nextLair: LairIndex): void {
    const cfg = LAIR_CONFIGS[nextLair];
    this.sectorMap = buildBossLair(nextLair, this.rng, this.getBuildBossLairOptions());
    this.brokenPropIds.clear();
    this.breakablePropsState = null;
    this.lastPurgeTierNotified = 0;
    this.bossDefeatedThisRun = false;
    this.bossPromptActive = false;
    this.bossPromptFromRoomId = null;
    this.bossPromptExitDir = null;
    this.isBossRoom = false;
    this.isBonusRoom = false;
    this.resetStabilizerForNewRoom(false);
    this.resetTotemHealRoomState(true);
    this.sectorLootUpgradeBias = this.getSectorLootUpgradeBias();
    this.boss = null;
    this.room = (nextLair - 1) * ROOMS_PER_ACT + 1;
    this.enemies = [];
    this.dyingEnemyFx = [];
    this.projectiles = [];
    this.bolts = [];
    this.shockwaves = [];
    this.icePatches = [];
    this.arcStrikes = [];
    this.electricTrails = [];
    this.gravityWells = [];
    this.stormSpikePatches = [];
    this.seekingArcBolts = [];
    this.conduitStormWisps = [];
    this.conduitArcPulseWaves = [];
    this.conduitOverloadColumns = [];
    this.conduitOverloadRings = [];
    this.shardDrops = [];
    this.clearAnomalyHazards();
    this.sectorRoomEnemies.clear();
    this.sectorRoomShards.clear();
    this.spawnQueue = [];
    this.populateLairObstaclesForFullRoom(this.sectorMap);
    this.updateArenaBounds();
    this.syncArenaVisuals(true);
    this.player.x = this.arena.x + this.arena.w * 0.5;
    this.player.y = this.arena.y + this.arena.h * 0.58;
    this.player.trail = [];
    this.player.invulnTimer = 0.85;
    this.updateCamera(true);
    this.resetHeroVisuals();
    sound.playBossSummon();
    this.showBanner(
      cfg.name,
      `Purge Timer reset (${this.sectorMap.purgeDuration}s) · Push north`,
      2.6
    );
    this.persistRunSnapshot('playing');
    this.emitHud();
  }

  private enterEndlessFromLair(): void {
    this.sectorMap = null;
    this.bossDefeatedThisRun = false;
    this.bossPromptActive = false;
    this.bossPromptFromRoomId = null;
    this.bossPromptExitDir = null;
    this.sectorRoomEnemies.clear();
    this.sectorRoomShards.clear();
    this.enemies = [];
    this.dyingEnemyFx = [];
    this.projectiles = [];
    this.bolts = [];
    this.shockwaves = [];
    this.icePatches = [];
    this.arcStrikes = [];
    this.electricTrails = [];
    this.gravityWells = [];
    this.stormSpikePatches = [];
    this.seekingArcBolts = [];
    this.conduitStormWisps = [];
    this.conduitArcPulseWaves = [];
    this.conduitOverloadColumns = [];
    this.conduitOverloadRings = [];
    this.shardDrops = [];
    this.clearAnomalyHazards();
    this.bonusDepth = 1;
    this.pendingBonusChest = calcBonusChest(1);
    this.lastChestReward = 0;
    this.isBonusRoom = true;
    this.isBossRoom = false;
    this.resetStabilizerForNewRoom(false);
    this.resetTotemHealRoomState(true);
    this.sectorLootUpgradeBias = this.getSectorLootUpgradeBias();
    this.boss = null;
    this.wave = 1;
    this.roomClearDelay = 0;
    this.waveCooldown = 0.45;
    this.player.invulnTimer = 0.85;
    this.updateArenaBounds();
    this.player.x = this.arena.x + this.arena.w * 0.5;
    this.player.y = this.arena.y + this.arena.h * 0.56;
    this.player.trail = [];
    this.syncArenaVisuals(true);
    this.prepareBonusWave(1, 1);
    sound.playBossSummon();
    this.showBanner('Bonus Room 1', `Endless · Chest: +${this.pendingBonusChest} Shards`, 2.2);
    this.phase = 'playing';
    this.persistRunSnapshot('playing');
    this.emitHud();
  }

  private completeSectorProp(
    map: SectorMapState,
    prop: SectorProp,
    x: number,
    y: number
  ): void {
    prop.completed = true;
    const cfg = LAIR_CONFIGS[map.lairIndex];

    if (prop.kind === 'extraction_beacon') {
      this.showBanner('EXTRACTED!', `Haul secured from Lair ${map.lairIndex}`, 1.6);
      this.completeExtraction();
      return;
    }

    if (prop.kind === 'blue_beacon') {
      if (map.lairIndex < 3) {
        const unlocked = Math.max(this.meta.unlockedLair ?? 1, map.lairIndex + 1) as LairIndex;
        this.meta.unlockedLair = unlocked;
        saveMetaProgress(this.meta);
        this.showBanner('EXTRACTED!', `Checkpoint saved · Lair ${unlocked} unlocked`, 2.0);
      } else {
        this.unlockDifficultyProgression('boss3_clear');
        this.showBanner('EXTRACTED!', 'All 3 Boss Lairs cleared!', 2.0);
      }
      this.completeExtraction();
      return;
    }

    if (prop.kind === 'red_beacon') {
      this.descentDropFlashFrames = 1;
      this.descentDropFlashX = x;
      this.descentDropFlashY = y;
      this.spawnBurst(x, y, '#FF3B5C', 28, 220);
      if (map.lairIndex < 3) {
        this.enterNextBossLair((map.lairIndex + 1) as LairIndex);
      } else {
        this.enterEndlessFromLair();
      }
      return;
    }

    if (prop.kind === 'data_crate') {
      map.cratesLooted += 1;
      if (this.isTutorialRun) {
        sound.playLootPick();
        this.spawnBurst(x, y, '#fbbf24', 18, 150);
        this.shockwaves.push({
          x,
          y,
          radius: 10,
          maxRadius: 96,
          life: 0.4,
          maxLife: 0.4,
          color: '#fbbf24',
          lineWidth: 2.5,
        });
        this.awardShards(12);
        this.tutorialStep = null;
        this.tutorialNeedsConfirm = false;
        this.openSectorLootDraft('crate', 1, 0);
        return;
      }
      this.awardSeasonalCoreXp(SEASONAL_CORE_XP_AWARDS.perDataCrate);
      this.shaveStabilizerCooldown(6.0);
      const roll = this.rng.next();
      const greedyCrates = this.hasLairModifier('greedy_crates');
      const perkCutoff = greedyCrates ? 0.45 : 0.55;
      const anomalyCutoff = greedyCrates ? 0.53 : 0.65;
      const overclockCutoff = greedyCrates ? 0.61 : 0.75;
      const shardCacheCutoff = greedyCrates ? 0.70 : 0.9;

      // 55% Perk Draft (45% under Greedy Crates)
      if (roll < perkCutoff) {
        sound.playLootPick();
        this.spawnBurst(x, y, '#fbbf24', 18, 150);
        this.shockwaves.push({
          x,
          y,
          radius: 10,
          maxRadius: 96,
          life: 0.4,
          maxLife: 0.4,
          color: '#fbbf24',
          lineWidth: 2.5,
        });
        const bonusShards = 8 + this.rng.int(6);
        this.awardShards(bonusShards);
        this.openSectorLootDraft('crate', 2, this.getSectorLootUpgradeBias());
        return;
      }

      // 10% Corrupted Anomaly gamble popup (8% under Greedy Crates)
      if (roll < anomalyCutoff) {
        sound.playBossSummon();
        this.spawnBurst(x, y, '#f43f5e', 22, 175);
        this.shockwaves.push({
          x,
          y,
          radius: 10,
          maxRadius: 100,
          life: 0.4,
          maxLife: 0.4,
          color: '#f43f5e',
          lineWidth: 2.5,
        });

        const anomalyOptions = [
          {
            id: 'glass-override' as const,
            name: 'GLASS OVERRIDE',
            subtitle: 'High risk tactical weapon amplification',
            upside: '+35% Weapon Damage',
            downside: '+20% Damage Taken',
            color: '#fb7185',
            roomsLeft: 2,
          },
          {
            id: 'coolant-bleed' as const,
            name: 'COOLANT BLEED',
            subtitle: 'Overclocked neural-matrix manifold',
            upside: '+1 Ability Charge & -20% Cooldowns',
            downside: '-15% Max HP for rest of run',
            color: '#38bdf8',
          },
          {
            id: 'unstable-capacitor' as const,
            name: 'UNSTABLE CAPACITOR',
            subtitle: 'Volatile core energy discharge',
            upside: '+40% Fire Rate',
            downside: 'Drains 2% Max HP/sec while standing still',
            color: '#f59e0b',
          },
        ];
        const chosen = anomalyOptions[Math.floor(this.rng.next() * anomalyOptions.length)];
        this.pendingCorruptedAnomaly = {
          anomaly: chosen,
          shardsReward: 25,
        };
        this.isMouseDown = false;
        this.activePointerId = null;
        this.keys.clear();
        this.joystickX = 0;
        this.joystickY = 0;
        this.gamepadMoveX = 0;
        this.gamepadMoveY = 0;
        this.isGamepadFiring = false;
        this.gamepadWasInMenu = true;
        this.persistRunSnapshot('playing');
        this.emitHud();
        return;
      }

      // 10% Mutator / Overclock (8% under Greedy Crates)
      if (roll < overclockCutoff) {
        sound.playTotemDeploy();
        const oc = rollCrateOverclock(() => this.rng.next());
        this.overclockBuff = oc;
        this.spawnBurst(x, y, oc.color, 20, 175);
        const rmLabel = oc.roomsLeft === 1 ? '1 room' : `${oc.roomsLeft} rooms`;
        this.enqueueRewardCard({
          icon: 'zap',
          name: oc.name,
          color: oc.color,
          detail: `${rmLabel} · ${oc.subtitle}`,
        });
        this.persistRunSnapshot('playing');
        this.emitHud();
        return;
      }

      // 15% Shard Cache (9% under Greedy Crates; remaining 30% goes to Trap Crates)
      if (roll < shardCacheCutoff) {
        sound.playLootPick();
        this.spawnBurst(x, y, '#34d399', 22, 185);
        this.shockwaves.push({
          x,
          y,
          radius: 10,
          maxRadius: 110,
          life: 0.42,
          maxLife: 0.42,
          color: '#34d399',
          lineWidth: 2.5,
        });
        const shardOrbs = 10;
        const perShard = 3 + (map.lairIndex - 1);
        for (let i = 0; i < shardOrbs; i++) {
          const ang = (i / shardOrbs) * Math.PI * 2 + this.rng.range(-0.2, 0.2);
          const spd = 110 + this.rng.range(0, 75);
          this.shardDrops.push({
            x,
            y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            value: perShard,
            life: 16,
            bob: this.rng.range(0, Math.PI * 2),
            kind: 'shard',
            ...this.makeChestOrbProps(i, shardOrbs),
          });
        }
        const hpOrbs = 4;
        for (let i = 0; i < hpOrbs; i++) {
          const ang = (i / hpOrbs) * Math.PI * 2 + 0.4;
          const spd = 95 + this.rng.range(0, 45);
          this.shardDrops.push({
            x,
            y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            value: 9,
            life: 16,
            bob: this.rng.range(0, Math.PI * 2),
            kind: 'hp',
            ...this.makeChestOrbProps(i, hpOrbs),
          });
        }
        this.enqueueRewardCard({
          icon: 'gem',
          name: 'Shard Cache',
          color: '#34d399',
          detail: 'Shards + HP orbs released',
        });
        this.persistRunSnapshot('playing');
        this.emitHud();
        return;
      }

      // 10% Trap Crate (mini-ambush; clearing it guarantees an upgrade-biased Perk Draft)
      sound.playBossSummon();
      this.spawnBurst(x, y, '#f43f5e', 24, 190);
      this.shockwaves.push({
        x,
        y,
        radius: 12,
        maxRadius: 120,
        life: 0.45,
        maxLife: 0.45,
        color: '#f43f5e',
        lineWidth: 3,
      });
      const trapIds = this.spawnSectorAmbushPackNear(
        ['brute', 'wisp', 'mite', 'mite'],
        x,
        y,
        cfg.ambushHpMult
      );
      map.trapAmbushActive = true;
      map.trapAmbushRoomId = map.currentRoomId;
      map.trapAmbushEnemyIds = trapIds;
      map.rooms[map.currentRoomId].locked = !map.purgeActive && !this.isExtracting;
      this.enqueueRewardCard({
        icon: 'package',
        name: 'Trap Crate',
        color: '#fb7185',
        detail: 'Clear ambush for Upgrade Draft',
      });
      this.emitHud();
      return;
    }

    if (prop.kind === 'corrupted_terminal') {
      map.terminalHacked = true;
      if (this.isTutorialRun) {
        sound.playBossSummon();
        this.spawnBurst(x, y, '#e879f9', 22, 175);
        this.shockwaves.push({
          x,
          y,
          radius: 12,
          maxRadius: 120,
          life: 0.45,
          maxLife: 0.45,
          color: '#e879f9',
          lineWidth: 3,
        });
        const ambushIds = this.spawnTutorialTerminalWave(3);
        map.terminalAmbushActive = true;
        map.terminalAmbushRoomId = map.currentRoomId;
        map.terminalAmbushWave = 2; // Single small wave only (no Wave 2)
        map.terminalAmbushPos = { xNorm: prop.xNorm, yNorm: prop.yNorm };
        map.terminalAmbushEnemyIds = ambushIds;
        map.rooms[map.currentRoomId].locked = true;
        this.tutorialStep = null;
        this.tutorialNeedsConfirm = false;
        this.emitHud();
        return;
      }
      this.awardSeasonalCoreXp(SEASONAL_CORE_XP_AWARDS.perTerminal);
      const bonusRep = 15;
      this.meta.factionRep[this.factionId] =
        (this.meta.factionRep[this.factionId] ?? 0) + bonusRep;
      saveMetaProgress(this.meta);

      sound.playBossSummon();
      this.spawnBurst(x, y, '#e879f9', 22, 175);
      this.shockwaves.push({
        x,
        y,
        radius: 12,
        maxRadius: 120,
        life: 0.45,
        maxLife: 0.45,
        color: '#e879f9',
        lineWidth: 3,
      });

      // Spawn 2-wave mini-ambush around the terminal & seal doors until cleared
      const ambushIds = this.spawnSectorAmbushPackNear(
        ['brute', 'mite', 'mite', 'wisp'],
        x,
        y,
        cfg.ambushHpMult
      );

      map.terminalAmbushActive = true;
      map.terminalAmbushRoomId = map.currentRoomId;
      map.terminalAmbushWave = 1;
      map.terminalAmbushPos = { xNorm: prop.xNorm, yNorm: prop.yNorm };
      map.terminalAmbushEnemyIds = ambushIds;
      map.rooms[map.currentRoomId].locked = !map.purgeActive && !this.isExtracting;

      this.enqueueRewardCard({
        icon: 'award',
        name: 'Terminal Hacked',
        color: '#e879f9',
        detail: `+${bonusRep} Rep · Ambush Wave 1/2`,
      });
      this.emitHud();
    }
  }

  private renderPlayerOverclockAura(ctx: CanvasRenderingContext2D): void {
    if (this.phase !== 'playing') return;
    const p = this.player;
    const buff = this.overclockBuff;
    if (buff) {
      const r = Math.round((p.radius + 13) / 2) * 2;
      ctx.save();
      ctx.fillStyle = buff.color;
      ctx.globalAlpha = 0.5 + 0.25 * Math.sin(this.worldTime * 9);
      drawPixelArcDots(ctx, 0, 0, r, 0, Math.PI * 2, 10, 2);
      ctx.restore();
    }
    if (this.stabilizerOvershield > 0 || this.stabilizerOverclockTimer > 0) {
      const hasShield = this.stabilizerOvershield > 0;
      const r = Math.round((p.radius + (hasShield ? 9 : 12)) / 2) * 2;
      const color = this.stabilizerOverclockTimer > 0 && !hasShield ? '#C4B5FD' : '#3FE0E0';
      ctx.save();
      ctx.fillStyle = color;
      ctx.globalAlpha = hasShield ? 0.85 : 0.7;
      drawPixelArcDots(ctx, 0, 0, r, 0, Math.PI * 2, hasShield ? 12 : 8, 2);
      if (hasShield) {
        const b = r + 2;
        ctx.fillStyle = '#0B1020';
        ctx.fillRect(-b - 1, -3, 3, 6);
        ctx.fillRect(b - 2, -3, 3, 6);
        ctx.fillStyle = '#3FE0E0';
        ctx.fillRect(-b, -2, 2, 4);
        ctx.fillRect(b - 1, -2, 2, 4);
      }
      ctx.restore();
    }
  }

  private renderPendingAnomalyDoorBadges(ctx: CanvasRenderingContext2D): void {
    if (this.pendingAnomalyDoorBadges.length === 0) return;
    const artPx = this.arenaRenderer.getPixelSize();
    for (const badge of this.pendingAnomalyDoorBadges) {
      renderPixelAnomalyDoorBadge(ctx, badge.dir, badge.rect, this.worldTime, artPx);
    }
  }

  private getNextBossDoorDirection(): Direction | null {
    const map = this.sectorMap;
    if (!map || map.bossRoomId < 0 || map.bossDefeated || map.currentRoomId === map.bossRoomId) {
      return null;
    }

    const roomById = new Map<number, (typeof map.rooms)[number]>();
    for (const r of map.rooms) {
      roomById.set(r.id, r);
    }
    const curRoom = roomById.get(map.currentRoomId);
    if (!curRoom || !roomById.has(map.bossRoomId)) return null;

    const visited = new Set<number>([curRoom.id]);
    const queue: Array<{ id: number; firstDir: Direction }> = [];

    for (const dir of ['north', 'south', 'east', 'west'] as Direction[]) {
      const nextId = curRoom.doors[dir];
      if (nextId === undefined || visited.has(nextId) || !roomById.has(nextId)) continue;
      if (nextId === map.bossRoomId) return dir;
      visited.add(nextId);
      queue.push({ id: nextId, firstDir: dir });
    }

    while (queue.length > 0) {
      const { id, firstDir } = queue.shift()!;
      const room = roomById.get(id);
      if (!room) continue;
      for (const dir of ['north', 'south', 'east', 'west'] as Direction[]) {
        const nextId = room.doors[dir];
        if (nextId === undefined || visited.has(nextId) || !roomById.has(nextId)) continue;
        if (nextId === map.bossRoomId) return firstDir;
        visited.add(nextId);
        queue.push({ id: nextId, firstDir });
      }
    }

    return null;
  }

  private renderSectorDoorFloorPlates(ctx: CanvasRenderingContext2D): void {
    const map = this.sectorMap;
    if (!map) return;
    const room = map.rooms.find((r) => r.id === map.currentRoomId) ?? map.rooms[map.currentRoomId];
    if (!room) return;

    const artPx = this.arenaRenderer.getPixelSize();
    const reducedMotion = this.arenaRenderer.getReducedMotion();
    const bossDir =
      !room.locked && !map.bossDefeated ? this.getNextBossDoorDirection() : null;

    for (const dir of ['north', 'south', 'east', 'west'] as Direction[]) {
      if (room.doors[dir] === undefined) continue;
      const rect = getDoorRect(this.arena, dir, SECTOR_DOOR_WIDTH, SECTOR_DOOR_DEPTH);
      renderSectorDoorFloorChevronPlate(ctx, {
        dir,
        rect,
        lit: bossDir === dir,
        worldTime: this.worldTime,
        artPx,
        reducedMotion,
      });
    }
  }

  private renderSectorDoors(ctx: CanvasRenderingContext2D): void {
    const map = this.sectorMap;
    this.pendingAnomalyDoorBadges = [];
    if (!map) return;
    const room = map.rooms[map.currentRoomId];
    const artPx = this.arenaRenderer.getPixelSize();
    const lairIndex = import.meta.env.DEV
      ? getDevDoorLairOverride(map.lairIndex)
      : map.lairIndex;
    const devState = import.meta.env.DEV ? getDevDoorStateOverride() : 'auto';
    const unlockFrame: 0 | 1 | 2 | 3 | null =
      this.doorUnlockAnimTimer > 0
        ? (Math.min(3, Math.floor(((0.4 - this.doorUnlockAnimTimer) / 0.4) * 4)) as 0 | 1 | 2 | 3)
        : null;

    const debugDoors: Array<{
      dir: Direction;
      rect: { x: number; y: number; w: number; h: number };
      tag: string;
    }> = [];

    for (const dir of ['north', 'south', 'east', 'west'] as Direction[]) {
      const targetId = room.doors[dir];
      if (targetId === undefined) continue;
      const targetRoom = map.rooms[targetId];
      const rect = getDoorRect(this.arena, dir, SECTOR_DOOR_WIDTH, SECTOR_DOOR_DEPTH);
      const isBossDoor = targetRoom.role === 'boss';
      const isHiddenAnomaly = Boolean(targetRoom.hasAnomaly && !targetRoom.anomalyRevealed);
      const isExtractPath =
        targetRoom.role === 'extract' ||
        targetRoom.props.some((p) => p.kind === 'extraction_beacon');

      let state: SectorDoorVisualState;
      let destKind: SectorDoorDestKind;
      let isBossRoomLocked = false;
      let activeUnlockFrame: 0 | 1 | 2 | 3 = 0;
      let showAnomalyPlate = isHiddenAnomaly;

      if (import.meta.env.DEV && devState !== 'auto') {
        showAnomalyPlate = devState === 'open_anomaly' || isHiddenAnomaly;
        if (devState === 'locked_amber') {
          state = 'locked';
          destKind = 'normal';
          isBossRoomLocked = false;
        } else if (devState === 'locked_boss') {
          state = 'locked';
          destKind = 'boss';
          isBossRoomLocked = true;
        } else if (devState === 'unlocking') {
          state = 'unlocking';
          destKind = isBossDoor ? 'boss' : isExtractPath ? 'extract' : isHiddenAnomaly ? 'anomaly' : 'normal';
          activeUnlockFrame = getDevUnlockLoopFrame();
        } else {
          state = 'open';
          destKind =
            devState === 'open_boss'
              ? 'boss'
              : devState === 'open_purge'
                ? 'purge'
                : devState === 'open_anomaly'
                  ? 'anomaly'
                  : devState === 'open_extract'
                    ? 'extract'
                    : 'normal';
        }
      } else {
        const isLocked = room.locked;
        isBossRoomLocked = isLocked && room.role === 'boss';
        destKind = isBossDoor
          ? 'boss'
          : map.purgeActive
            ? 'purge'
            : isHiddenAnomaly
              ? 'anomaly'
              : isExtractPath
                ? 'extract'
                : 'normal';
        if (isLocked) {
          state = 'locked';
        } else if (unlockFrame !== null) {
          state = 'unlocking';
          activeUnlockFrame = unlockFrame;
        } else {
          state = 'open';
        }
      }

      renderPixelSectorDoor(ctx, {
        dir,
        rect,
        lairIndex,
        state,
        destKind,
        isBossRoomLocked,
        unlockFrame: activeUnlockFrame,
        worldTime: this.worldTime,
        artPx,
      });

      if (showAnomalyPlate) {
        this.pendingAnomalyDoorBadges.push({ dir, rect });
      }

      if (import.meta.env.DEV && isDoorRectDebugOverlayEnabled()) {
        const dirChar = dir[0].toUpperCase();
        const stateTag =
          state === 'locked'
            ? isBossRoomLocked
              ? 'LOCK-BOSS'
              : 'LOCK'
            : state === 'unlocking'
              ? `UNLK-${activeUnlockFrame}`
              : destKind.toUpperCase();
        debugDoors.push({
          dir,
          rect,
          tag: `${dirChar} ${rect.w}x${rect.h} ${stateTag} L${lairIndex}`,
        });
      }
    }

    if (import.meta.env.DEV && debugDoors.length > 0) {
      renderDoorRectDebugOverlay(ctx, debugDoors, artPx);
    }
  }

  private renderSectorProps(ctx: CanvasRenderingContext2D): void {
    const map = this.sectorMap;
    if (!map) return;
    const room = map.rooms[map.currentRoomId];

    let renderVentIndex = 0;
    for (const prop of room.props) {
      if (
        prop.completed &&
        prop.kind !== 'hazard_vent' &&
        prop.kind !== 'drop_pad' &&
        prop.kind !== 'data_crate'
      ) {
        continue;
      }
      const pos = getPropWorldPos(this.arena, prop);
      const pulse = 0.5 + 0.5 * Math.sin(this.worldTime * 5 + prop.pulsePhase);
      const prog =
        prop.holdDuration > 0 ? Math.max(0, Math.min(1, prop.progress / prop.holdDuration)) : 0;

      ctx.save();

      let barProg = prog;
      if (prop.kind === 'drop_pad') {
        ctx.restore();
        continue;
      } else if (prop.kind === 'hazard_vent') {
        const idx = renderVentIndex++;
        this.arenaRenderer.renderHazardVent(
          ctx,
          pos,
          prop.radius,
          this.worldTime,
          idx,
          Boolean(this.sectorMap?.purgeActive)
        );
      } else if (prop.kind === 'data_crate') {
        renderPixelDataCrate(
          ctx,
          prop,
          pos.x,
          pos.y,
          this.arenaRenderer.getPixelSize(),
          this.worldTime,
          this.arenaRenderer.getReducedMotion()
        );
      } else if (prop.kind === 'corrupted_terminal') {
        renderPixelCorruptedTerminal(
          ctx,
          prop,
          pos.x,
          pos.y,
          this.arenaRenderer.getPixelSize(),
          this.worldTime,
          this.arenaRenderer.getReducedMotion()
        );
      } else if (prop.kind === 'extraction_beacon') {
        const anchorVis = renderPixelTetherAnchor(ctx, {
          propId: prop.id,
          pos,
          radius: prop.radius,
          progress: prog,
          holdDurationSec: SECTOR_BEACON_HOLD_SEC,
          arenaTopY: this.arena.y,
          worldTime: this.worldTime,
          artPx: this.arenaRenderer.getPixelSize(),
          purgeActive: Boolean(map.purgeActive),
          reducedMotion: this.arenaRenderer.getReducedMotion(),
        });
        barProg = anchorVis.effectiveProgress;
      } else if (prop.kind === 'boss_pedestal' && !map.bossEngaged && !map.bossDefeated && !this.bossDefeatedThisRun) {
        const px = Math.max(1, this.arenaRenderer.getPixelSize());
        const cx = Math.round(pos.x / px) * px;
        const cy = Math.round(pos.y / px) * px;
        const pulseStep = Math.floor(this.worldTime * 3) % 2;
        const pedR = Math.round(prop.radius / px) * px;
        ctx.fillStyle = `rgba(239, 68, 68, ${pulseStep === 0 ? 0.18 : 0.28})`;
        drawPixelArc(ctx, cx, cy, Math.max(px * 4, pedR - px * 2), 0, Math.PI * 2, px, 2);

        ctx.fillStyle = '#ef4444';
        drawPixelArcDots(ctx, cx, cy, pedR + pulseStep * px * 2, 0, Math.PI * 2, 8, px);

        // Minimalist crimson boss skull pedestal emblem
        ctx.fillStyle = '#090910';
        ctx.fillRect(pos.x - 10, pos.y - 10, 20, 20);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(pos.x - 6, pos.y - 6, 12, 8);
        ctx.fillRect(pos.x - 4, pos.y + 2, 8, 4);
        ctx.fillStyle = '#090910';
        ctx.fillRect(pos.x - 4, pos.y - 3, 2, 2);
        ctx.fillRect(pos.x + 2, pos.y - 3, 2, 2);

        ctx.fillStyle = '#fca5a5';
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('BOSS PEDESTAL', pos.x, pos.y + prop.radius + 17);
      } else if (prop.kind === 'blue_beacon') {
        const anchorVis = renderPixelTetherAnchor(ctx, {
          propId: prop.id,
          pos,
          radius: prop.radius,
          progress: prog,
          holdDurationSec: prop.holdDuration,
          arenaTopY: this.arena.y,
          worldTime: this.worldTime,
          artPx: this.arenaRenderer.getPixelSize(),
          purgeActive: Boolean(map.purgeActive),
          reducedMotion: this.arenaRenderer.getReducedMotion(),
        });
        barProg = anchorVis.effectiveProgress;
      } else if (prop.kind === 'red_beacon') {
        const anchorVis = renderPixelTetherAnchor(ctx, {
          propId: prop.id,
          pos,
          radius: prop.radius,
          progress: prog,
          holdDurationSec: 3,
          arenaTopY: this.arena.y,
          worldTime: this.worldTime,
          artPx: this.arenaRenderer.getPixelSize(),
          purgeActive: Boolean(map.purgeActive),
          reducedMotion: this.arenaRenderer.getReducedMotion(),
          variant: 'descent',
          showLabel: false,
        });
        barProg = anchorVis.effectiveProgress;

        const redLabel = map.lairIndex < 3 ? `LAIR ${map.lairIndex + 1} (3s)` : 'ENDLESS (3s)';
        ctx.fillStyle = '#fecaca';
        ctx.font = 'bold 13px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(
          barProg > 0.01 ? `DESCENDING ${Math.round(barProg * 100)}%` : redLabel,
          pos.x,
          pos.y + prop.radius + 18
        );
      }

      // Crisp segmented pixel progress bar when player stands in an interactable prop's ring
      if (
        barProg > 0.01 &&
        prop.holdDuration > 0 &&
        prop.kind !== 'data_crate' &&
        prop.kind !== 'corrupted_terminal'
      ) {
        const fillColor =
          prop.kind === 'red_beacon'
            ? '#FF3B5C'
            : '#34d399';
        const barTopY =
          prop.kind === 'extraction_beacon' || prop.kind === 'blue_beacon'
            ? pos.y + prop.radius + 28
            : pos.y + prop.radius + 20;
        drawPixelProgressBar(ctx, pos.x, barTopY, this.arenaRenderer.getPixelSize(), barProg, fillColor);
      }

      ctx.restore();
    }
  }

  private tickSectorPurgeCountdown(dt: number): void {
    if (this.isTutorialRun) return;
    const map = this.sectorMap;
    if (!map || map.purgeActive || this.bossPromptActive) return;

    map.purgeTimeLeft = Math.max(0, map.purgeTimeLeft - dt);
    if (map.purgeTimeLeft <= 0) {
      map.purgeActive = true;
      map.purgeElapsedSec = 0;
      map.purgeSpawnTimer = 1.2;
      this.lastPurgeTierNotified = 1;
      this.primeStabilizerForMajorEncounter();
      const inLiveBossFight = Boolean(this.boss && this.boss.hp > 0);
      unlockAllSectorDoors(map);
      if (inLiveBossFight && map.rooms[map.bossRoomId]) {
        map.rooms[map.bossRoomId].locked = true;
      }
      // Ensure Extraction Beacon is always accessible & unlocked
      for (const r of map.rooms) {
        for (const p of r.props) {
          if (p.kind === 'extraction_beacon') {
            p.completed = false;
          }
        }
      }
      if (!inLiveBossFight) {
        sound.playBossSummon();
        this.shakeIntensity = Math.max(this.shakeIntensity, 6);
        this.showBanner('PURGE ACTIVE — EXTRACT NOW', 'Reach the Extraction Beacon!', 3.0);
      }
    }
  }

  private renderSectorPurgeAndTransition(ctx: CanvasRenderingContext2D): void {
    const map = this.sectorMap;
    if (!map) return;
    const va = this.viewArena;

    // AURA instruction plate & looping broadcast line above entities (normal runs only)
    if (!this.isTutorialRun) {
      renderPurgeStaticOverlay(ctx, {
        purgeActive: map.purgeActive,
        purgeTimeLeft: map.purgeTimeLeft,
        purgeTier: map.purgeActive
          ? this.getPurgeEscalationParams(map.purgeElapsedSec ?? 0).tier
          : 0,
        worldTime: this.worldTime,
        viewW: this.viewW,
        viewH: this.viewH,
        viewArenaY: va.y,
        dpr: this.dpr,
        roomId: map.currentRoomId,
      });
    }

    if (this.isLowGravityVisualActive()) {
      renderLowGravityAuraText(
        ctx,
        this.viewW,
        va.y,
        this.worldTime,
        this.arenaRenderer.getReducedMotion(),
        map.purgeActive
      );
    }

    // Brief directional wipe on doorway room transitions
    if (map.transitionTimer > 0 && map.transitionDuration > 0) {
      const t = map.transitionTimer / map.transitionDuration;
      ctx.save();
      ctx.fillStyle = `rgba(4, 7, 14, ${t * 0.72})`;
      ctx.fillRect(va.x, va.y, va.w, va.h);
      ctx.restore();
    }
  }

  private renderSectorMinimap(ctx: CanvasRenderingContext2D): void {
    const map = this.sectorMap;
    if (!map || map.rooms.length === 0) return;

    const roomById = new Map<number, (typeof map.rooms)[number]>();
    let minCol = Infinity;
    let maxCol = -Infinity;
    let minRow = Infinity;
    let maxRow = -Infinity;
    let visitedCount = 0;
    for (const r of map.rooms) {
      roomById.set(r.id, r);
      if (r.visited) visitedCount += 1;
      if (r.col < minCol) minCol = r.col;
      if (r.col > maxCol) maxCol = r.col;
      if (r.row < minRow) minRow = r.row;
      if (r.row > maxRow) maxRow = r.row;
    }

    const curRoom = roomById.get(map.currentRoomId) ?? map.rooms[0];

    // Track brief pulse on entering a room
    if (this.lastMinimapMapRef !== map || this.lastMinimapRoomId !== curRoom.id) {
      this.lastMinimapMapRef = map;
      this.lastMinimapRoomId = curRoom.id;
      this.minimapRoomEnteredAt = this.worldTime;
    }

    // Collect rooms directly adjacent to the current room
    const adjacentRoomIds = new Set<number>();
    for (const dir of ['north', 'south', 'east', 'west'] as const) {
      const targetId = curRoom.doors[dir];
      if (targetId !== undefined && roomById.has(targetId)) {
        adjacentRoomIds.add(targetId);
      }
    }

    // Compute shortest corridor path (BFS) to the active Extraction Beacon during Purge
    const purgePathEdges = new Set<string>();
    const purgePathRooms = new Set<number>();
    if (map.purgeActive) {
      const isActiveBeaconRoom = (r: (typeof map.rooms)[number]): boolean =>
        r.props.some((p) => (p.kind === 'extraction_beacon' || p.kind === 'blue_beacon') && !p.completed);
      const isFallbackExtractRoom = (r: (typeof map.rooms)[number]): boolean =>
        r.role === 'extract' || r.props.some((p) => p.kind === 'extraction_beacon');
      const hasAnyActiveBeacon = map.rooms.some(isActiveBeaconRoom);
      const isTarget = hasAnyActiveBeacon ? isActiveBeaconRoom : isFallbackExtractRoom;

      const queue: number[] = [curRoom.id];
      const visitedBfs = new Set<number>([curRoom.id]);
      const parent = new Map<number, number>();
      let foundTargetId: number | null = null;

      while (queue.length > 0) {
        const uId = queue.shift()!;
        const uRoom = roomById.get(uId);
        if (!uRoom) continue;
        if (isTarget(uRoom)) {
          foundTargetId = uId;
          break;
        }
        for (const dir of ['north', 'south', 'east', 'west'] as const) {
          const vId = uRoom.doors[dir];
          if (vId === undefined || visitedBfs.has(vId) || !roomById.has(vId)) continue;
          visitedBfs.add(vId);
          parent.set(vId, uId);
          queue.push(vId);
        }
      }

      if (foundTargetId !== null && foundTargetId !== curRoom.id) {
        let stepId: number | undefined = foundTargetId;
        while (stepId !== undefined && stepId !== curRoom.id) {
          purgePathRooms.add(stepId);
          const pId = parent.get(stepId);
          if (pId === undefined) break;
          purgePathEdges.add(`${Math.min(stepId, pId)}-${Math.max(stepId, pId)}`);
          stepId = pId;
        }
      }
    }

    const cols = Math.max(1, maxCol - minCol + 1);
    const rows = Math.max(1, maxRow - minRow + 1);
    const baseRw = 28;
    const baseRh = 20;
    const baseGap = 7;
    const rawGridW = baseRw * cols + baseGap * (cols - 1);
    const rawGridH = baseRh * rows + baseGap * (rows - 1);
    const maxGridW = Math.max(108, Math.min(188, Math.floor(this.viewW * 0.34)));
    const maxGridH = Math.max(88, Math.min(144, Math.floor(this.viewH * 0.28)));
    const fitScale = Math.min(1, maxGridW / Math.max(1, rawGridW), maxGridH / Math.max(1, rawGridH));

    const rw = Math.max(12, Math.round(baseRw * fitScale));
    const rh = Math.max(9, Math.round(baseRh * fitScale));
    const gap = Math.max(4, Math.round(baseGap * fitScale));
    const gridW = rw * cols + gap * (cols - 1);
    const gridH = rh * rows + gap * (rows - 1);

    // Measure footer caption BEFORE computing panelW so labels never overflow
    const footerPadX = 9;
    const footerMinGap = 10;
    const maxPanelW = Math.max(128, this.viewW - 24);
    const labelText = `L${map.lairIndex} · ${curRoom.label.toUpperCase()}`;
    const statusText = curRoom.locked ? 'LOCKED' : `${visitedCount}/${map.rooms.length}`;

    ctx.save();
    let footerFont = 'bold 10px monospace';
    ctx.font = footerFont;
    let labelW = Math.ceil(ctx.measureText(labelText).width);
    const statusFont = 'bold 9.5px monospace';
    ctx.font = statusFont;
    const statusW = Math.ceil(ctx.measureText(statusText).width);

    const footerFullW = labelW + footerMinGap + statusW + footerPadX * 2;
    const footerLabelOnlyW = labelW + footerPadX * 2;
    let panelW = Math.max(128, gridW + 16, footerFullW);
    let showFooterStatus = true;

    if (panelW > maxPanelW) {
      panelW = maxPanelW;
      if (footerFullW > panelW) {
        showFooterStatus = false;
        if (footerLabelOnlyW > panelW) {
          footerFont = 'bold 9px monospace';
          ctx.font = footerFont;
          labelW = Math.ceil(ctx.measureText(labelText).width);
        }
      }
    }

    const panelH = gridH + 28;
    // Anchor minimap cleanly in the top-right corner of the viewport
    const ox = Math.max(8, this.viewW - panelW - 12);
    const oy = this.viewArena.y + 8;
    const pulse = 0.5 + 0.5 * Math.sin(this.worldTime * 6);
    const fastPulse = 0.5 + 0.5 * Math.sin(this.worldTime * 9);

    ctx.fillStyle = 'rgba(6, 10, 18, 0.88)';
    ctx.fillRect(ox, oy, panelW, panelH);
    const minimapPurgeBorder = map.purgeActive || (import.meta.env.DEV && isPurgePreviewActive());
    if (minimapPurgeBorder) {
      renderPurgeMinimapBorder(ctx, ox, oy, panelW, panelH, this.worldTime);
    } else {
      ctx.strokeStyle = curRoom.locked ? 'rgba(245, 158, 11, 0.72)' : 'rgba(148, 163, 184, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(ox, oy, panelW, panelH);
    }

    const gridX = ox + Math.round((panelW - gridW) / 2);
    const gridY = oy + 6;

    const getRoomDrawRect = (room: (typeof map.rooms)[number]) => {
      const baseRx = gridX + (room.col - minCol) * (rw + gap);
      const baseRy = gridY + (room.row - minRow) * (rh + gap);
      const drawW = room.scale && room.scale < 1 ? Math.round(rw * Math.max(0.65, room.scale)) : rw;
      const drawH = room.scale && room.scale < 1 ? Math.round(rh * Math.max(0.65, room.scale)) : rh;
      return {
        rx: baseRx + Math.round((rw - drawW) / 2),
        ry: baseRy + Math.round((rh - drawH) / 2),
        drawW,
        drawH,
      };
    };

    const rectById = new Map<number, ReturnType<typeof getRoomDrawRect>>();
    for (const room of map.rooms) {
      rectById.set(room.id, getRoomDrawRect(room));
    }

    const roomHasRemainingObj = (room: (typeof map.rooms)[number]): boolean =>
      roomHasUnlootedCrate(room) ||
      roomHasUnlootedTerminal(room) ||
      Boolean(room.hasAnomaly && !room.anomalyCleared) ||
      room.role === 'extract' ||
      room.props.some(
        (p) =>
          p.kind === 'extraction_beacon' ||
          ((p.kind === 'blue_beacon' || p.kind === 'red_beacon') && !p.completed)
      );

    // Draw corridor connectors with locked-exit breaks and Purge BFS escape path highlighting
    for (const room of map.rooms) {
      const a = rectById.get(room.id);
      if (!a) continue;
      for (const dir of ['north', 'south', 'east', 'west'] as const) {
        const targetId = room.doors[dir];
        if (targetId === undefined || targetId <= room.id) continue;
        const b = rectById.get(targetId);
        const targetRoom = roomById.get(targetId);
        if (!b || !targetRoom) continue;

        const edgeKey = `${room.id}-${targetId}`;
        const isPurgeEdge = map.purgeActive && purgePathEdges.has(edgeKey);
        const isLockedExit =
          curRoom.locked && (room.id === curRoom.id || targetId === curRoom.id);
        const isAdjacentLink =
          !curRoom.locked && (room.id === curRoom.id || targetId === curRoom.id);
        const bothClearedEmpty =
          room.visited &&
          room.cleared &&
          !roomHasRemainingObj(room) &&
          targetRoom.visited &&
          targetRoom.cleared &&
          !roomHasRemainingObj(targetRoom);

        const drawHoriz = dir === 'east' || dir === 'west';
        if (drawHoriz) {
          const left = a.rx < b.rx ? a.rx + a.drawW : b.rx + b.drawW;
          const right = a.rx < b.rx ? b.rx : a.rx;
          const len = right - left;
          const cy = Math.round((a.ry + a.drawH / 2 + (b.ry + b.drawH / 2)) / 2) - 1;
          if (len <= 0) continue;

          if (isLockedExit) {
            // Broken amber/red corridor indicating sealed doors
            const stub = Math.max(1, Math.min(2, Math.floor((len - 1) / 2)));
            ctx.fillStyle = pulse > 0.5 ? '#ef4444' : '#f59e0b';
            ctx.fillRect(left, cy, stub, 2);
            if (right - stub > left + stub) {
              ctx.fillRect(right - stub, cy, stub, 2);
            }
          } else if (isPurgeEdge) {
            ctx.fillStyle = `rgba(245, 158, 11, ${0.28 + fastPulse * 0.24})`;
            ctx.fillRect(left, cy - 1, len, 4);
            ctx.fillStyle = fastPulse > 0.45 ? '#fde047' : '#f59e0b';
            ctx.fillRect(left, cy, len, 2);
          } else {
            ctx.fillStyle = isAdjacentLink
              ? 'rgba(186, 230, 253, 0.70)'
              : bothClearedEmpty
                ? 'rgba(71, 85, 105, 0.36)'
                : 'rgba(148, 163, 184, 0.52)';
            ctx.fillRect(left, cy, len, 2);
          }
        } else {
          const top = a.ry < b.ry ? a.ry + a.drawH : b.ry + b.drawH;
          const bottom = a.ry < b.ry ? b.ry : a.ry;
          const len = bottom - top;
          const cx = Math.round((a.rx + a.drawW / 2 + (b.rx + b.drawW / 2)) / 2) - 1;
          if (len <= 0) continue;

          if (isLockedExit) {
            const stub = Math.max(1, Math.min(2, Math.floor((len - 1) / 2)));
            ctx.fillStyle = pulse > 0.5 ? '#ef4444' : '#f59e0b';
            ctx.fillRect(cx, top, 2, stub);
            if (bottom - stub > top + stub) {
              ctx.fillRect(cx, bottom - stub, 2, stub);
            }
          } else if (isPurgeEdge) {
            ctx.fillStyle = `rgba(245, 158, 11, ${0.28 + fastPulse * 0.24})`;
            ctx.fillRect(cx - 1, top, 4, len);
            ctx.fillStyle = fastPulse > 0.45 ? '#fde047' : '#f59e0b';
            ctx.fillRect(cx, top, 2, len);
          } else {
            ctx.fillStyle = isAdjacentLink
              ? 'rgba(186, 230, 253, 0.70)'
              : bothClearedEmpty
                ? 'rgba(71, 85, 105, 0.36)'
                : 'rgba(148, 163, 184, 0.52)';
            ctx.fillRect(cx, top, 2, len);
          }
        }
      }
    }

    // Distinct micro-shape icon helpers (integer pixel aligned)
    const drawPixelDiamond = (cx: number, cy: number, color: string, compact: boolean) => {
      const ix = Math.round(cx);
      const iy = Math.round(cy);
      if (compact) {
        ctx.fillStyle = '#0b1020';
        ctx.fillRect(ix - 2, iy - 1, 5, 3);
        ctx.fillRect(ix - 1, iy - 2, 3, 5);
        ctx.fillStyle = color;
        ctx.fillRect(ix - 1, iy, 3, 1);
        ctx.fillRect(ix, iy - 1, 1, 3);
        return;
      }
      ctx.fillStyle = '#0b1020';
      ctx.fillRect(ix - 3, iy - 1, 7, 3);
      ctx.fillRect(ix - 2, iy - 2, 5, 5);
      ctx.fillRect(ix - 1, iy - 3, 3, 7);
      ctx.fillStyle = color;
      ctx.fillRect(ix, iy - 2, 1, 5);
      ctx.fillRect(ix - 1, iy - 1, 3, 3);
      ctx.fillRect(ix - 2, iy, 5, 1);
      ctx.fillStyle = map.purgeActive ? '#fef08a' : '#ecfdf5';
      ctx.fillRect(ix, iy, 1, 1);
    };

    const drawPixelChest = (x: number, y: number, compact: boolean) => {
      const ix = Math.round(x);
      const iy = Math.round(y);
      if (compact) {
        ctx.fillStyle = '#0b1020';
        ctx.fillRect(ix - 1, iy - 1, 6, 4);
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(ix, iy, 4, 2);
        ctx.fillStyle = '#78350f';
        ctx.fillRect(ix + 1, iy, 2, 1);
        return;
      }
      ctx.fillStyle = '#0b1020';
      ctx.fillRect(ix - 1, iy - 1, 8, 5);
      ctx.fillStyle = '#fde68a';
      ctx.fillRect(ix, iy, 6, 1);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(ix, iy + 1, 6, 2);
      ctx.fillStyle = '#78350f';
      ctx.fillRect(ix + 2, iy + 1, 2, 1);
    };

    const drawPixelTerminalChip = (x: number, y: number, compact: boolean) => {
      const ix = Math.round(x);
      const iy = Math.round(y);
      const coreColor = pulse > 0.5 ? '#f5d0fe' : '#e879f9';
      if (compact) {
        ctx.fillStyle = '#0b1020';
        ctx.fillRect(ix - 1, iy - 1, 5, 6);
        ctx.fillStyle = '#e879f9';
        ctx.fillRect(ix, iy, 3, 4);
        ctx.fillStyle = coreColor;
        ctx.fillRect(ix + 1, iy + 1, 1, 2);
        return;
      }
      ctx.fillStyle = '#0b1020';
      ctx.fillRect(ix - 1, iy - 1, 6, 7);
      ctx.fillStyle = '#e879f9';
      ctx.fillRect(ix, iy, 4, 5);
      ctx.fillStyle = '#1e1030';
      ctx.fillRect(ix + 1, iy + 1, 2, 3);
      ctx.fillStyle = coreColor;
      ctx.fillRect(ix + 1, iy + 2, 2, 1);
    };

    const drawPixelAnomalyTri = (cx: number, by: number, compact: boolean) => {
      const ix = Math.round(cx);
      const iy = Math.round(by);
      const color = pulse > 0.5 ? '#fda4af' : '#fb7185';
      if (compact) {
        ctx.fillStyle = '#0b1020';
        ctx.fillRect(ix - 2, iy - 1, 5, 3);
        ctx.fillRect(ix - 1, iy - 2, 3, 2);
        ctx.fillStyle = color;
        ctx.fillRect(ix, iy - 1, 1, 1);
        ctx.fillRect(ix - 1, iy, 3, 1);
        return;
      }
      ctx.fillStyle = '#0b1020';
      ctx.fillRect(ix - 3, iy - 1, 7, 3);
      ctx.fillRect(ix - 2, iy - 3, 5, 3);
      ctx.fillRect(ix - 1, iy - 4, 3, 2);
      ctx.fillStyle = color;
      ctx.fillRect(ix, iy - 3, 1, 1);
      ctx.fillRect(ix - 1, iy - 2, 3, 2);
      ctx.fillRect(ix - 2, iy, 5, 1);
    };

    for (const room of map.rooms) {
      const rect = rectById.get(room.id);
      if (!rect) continue;
      const { rx, ry, drawW, drawH } = rect;
      const compact = drawW < 19 || drawH < 14;
      const isCurrent = room.id === curRoom.id;
      const isAdjacent = !isCurrent && adjacentRoomIds.has(room.id);
      const isOnPurgePath = map.purgeActive && purgePathRooms.has(room.id);
      const hasCrate = roomHasUnlootedCrate(room);
      const hasTerminal = roomHasUnlootedTerminal(room);
      const hasAnomaly = Boolean(room.hasAnomaly && !room.anomalyCleared);
      const hasExtractBeacon =
        room.role === 'extract' || room.props.some((p) => p.kind === 'extraction_beacon');
      const hasBlueBeacon = room.props.some((p) => p.kind === 'blue_beacon' && !p.completed);
      const hasRedBeacon = room.props.some((p) => p.kind === 'red_beacon' && !p.completed);
      const hasRemaining =
        hasCrate || hasTerminal || hasAnomaly || hasExtractBeacon || hasBlueBeacon || hasRedBeacon;
      const isClearedEmpty =
        room.visited && room.cleared && !room.locked && !hasRemaining && room.role !== 'boss';

      // Room state fill hierarchy
      if (isCurrent) {
        ctx.fillStyle = room.locked ? 'rgba(245, 158, 11, 0.30)' : 'rgba(56, 189, 248, 0.30)';
      } else if (room.role === 'boss') {
        ctx.fillStyle = map.bossDefeated
          ? map.purgeActive
            ? 'rgba(120, 53, 15, 0.58)'
            : 'rgba(6, 78, 59, 0.58)'
          : 'rgba(127, 29, 29, 0.68)';
      } else if (hasExtractBeacon) {
        ctx.fillStyle = map.purgeActive
          ? 'rgba(120, 53, 15, 0.50)'
          : room.visited
            ? 'rgba(6, 78, 59, 0.44)'
            : 'rgba(6, 52, 42, 0.60)';
      } else if (isClearedEmpty) {
        ctx.fillStyle = 'rgba(17, 24, 39, 0.48)';
      } else if (room.visited && hasRemaining) {
        ctx.fillStyle = 'rgba(51, 65, 85, 0.82)';
      } else if (room.visited) {
        ctx.fillStyle = 'rgba(30, 41, 59, 0.58)';
      } else if (isAdjacent) {
        ctx.fillStyle = 'rgba(30, 41, 59, 0.90)';
      } else {
        ctx.fillStyle = 'rgba(11, 17, 30, 0.88)';
      }
      ctx.fillRect(rx, ry, drawW, drawH);

      // Room state border hierarchy
      if (isCurrent) {
        ctx.strokeStyle = room.locked ? '#f59e0b' : '#38bdf8';
      } else if (room.role === 'boss') {
        ctx.strokeStyle = map.bossDefeated ? (map.purgeActive ? '#f59e0b' : '#34d399') : '#ef4444';
      } else if (hasExtractBeacon) {
        ctx.strokeStyle = map.purgeActive ? (fastPulse > 0.45 ? '#fde047' : '#f59e0b') : '#34d399';
      } else if (isOnPurgePath) {
        ctx.strokeStyle = `rgba(251, 191, 36, ${0.68 + fastPulse * 0.30})`;
      } else if (room.visited && hasRemaining) {
        ctx.strokeStyle = 'rgba(203, 213, 225, 0.64)';
      } else if (isClearedEmpty) {
        ctx.strokeStyle = 'rgba(71, 85, 105, 0.36)';
      } else if (isAdjacent) {
        ctx.strokeStyle = curRoom.locked
          ? 'rgba(148, 163, 184, 0.50)'
          : 'rgba(186, 230, 253, 0.72)';
      } else if (room.visited) {
        ctx.strokeStyle = 'rgba(100, 116, 139, 0.42)';
      } else {
        ctx.strokeStyle = 'rgba(71, 85, 105, 0.38)';
      }
      ctx.lineWidth = isCurrent || room.role === 'boss' || (hasExtractBeacon && map.purgeActive) ? 1.5 : 1;
      ctx.strokeRect(rx + 0.5, ry + 0.5, drawW - 1, drawH - 1);

      // Subtle locked-room door seal ticks on the current locked room
      if (isCurrent && room.locked) {
        ctx.fillStyle = pulse > 0.5 ? '#ef4444' : '#f59e0b';
        if (room.doors.north !== undefined) ctx.fillRect(rx + Math.round(drawW / 2) - 2, ry, 4, 2);
        if (room.doors.south !== undefined) ctx.fillRect(rx + Math.round(drawW / 2) - 2, ry + drawH - 2, 4, 2);
        if (room.doors.west !== undefined) ctx.fillRect(rx, ry + Math.round(drawH / 2) - 2, 2, 4);
        if (room.doors.east !== undefined) ctx.fillRect(rx + drawW - 2, ry + Math.round(drawH / 2) - 2, 2, 4);
      }

      // Boss Room red pixel skull icon (or unified Extract diamond / Descent square post-boss)
      if (room.role === 'boss') {
        if (hasBlueBeacon || hasRedBeacon) {
          if (hasBlueBeacon) {
            drawPixelDiamond(
              rx + Math.round(drawW * 0.28),
              ry + Math.round(drawH / 2),
              map.purgeActive ? '#f59e0b' : '#34d399',
              compact
            );
          }
          if (hasRedBeacon) {
            const dSize = compact ? 3 : 4;
            const ddx = rx + Math.round(drawW * 0.72) - Math.floor(dSize / 2);
            const ddy = ry + Math.round(drawH / 2) - Math.floor(dSize / 2);
            ctx.fillStyle = '#0b1020';
            ctx.fillRect(ddx - 1, ddy - 1, dSize + 2, dSize + 2);
            ctx.fillStyle = '#ef4444';
            ctx.fillRect(ddx, ddy, dSize, dSize);
          }
        } else {
          const sx = Math.round(rx + drawW / 2);
          const sy = Math.round(ry + drawH / 2);
          ctx.fillStyle = '#fca5a5';
          ctx.fillRect(sx - 3, sy - 3, 6, 4);
          ctx.fillRect(sx - 2, sy + 1, 4, 2);
          ctx.fillStyle = '#7f1d1d';
          ctx.fillRect(sx - 2, sy - 2, 1, 1);
          ctx.fillRect(sx + 1, sy - 2, 1, 1);
        }
      }

      // Extraction Beacon diamond in Beacon Deck / Extraction room
      if (hasExtractBeacon) {
        const bx = rx + drawW - (compact ? 4 : 6);
        const by = ry + (compact ? 4 : 5);
        drawPixelDiamond(
          bx,
          by,
          map.purgeActive ? (fastPulse > 0.45 ? '#fde047' : '#f59e0b') : '#34d399',
          compact
        );
      }

      // Unlooted Data Crate: horizontal amber chest bar
      if (hasCrate) {
        drawPixelChest(rx + (compact ? 2 : 3), ry + drawH - (compact ? 4 : 6), compact);
      }

      // Unlooted Corrupted Terminal: vertical magenta hollow pulsing chip
      if (hasTerminal) {
        const tx = rx + (hasCrate ? (compact ? 8 : 11) : compact ? 2 : 4);
        drawPixelTerminalChip(tx, ry + drawH - (compact ? 6 : 8), compact);
      }

      // Uncleared Anomaly: bright pulsing coral-rose triangle
      if (hasAnomaly) {
        drawPixelAnomalyTri(rx + (compact ? 4 : 6), ry + (compact ? 5 : 6), compact);
      }

      // Live player dot mapped to normalized position inside the current room arena
      if (isCurrent) {
        const dotSize = compact ? 3 : 4;
        const pad = compact ? 1 : 2;
        const pnx = Math.max(0, Math.min(1, (this.player.x - this.arena.x) / Math.max(1, this.arena.w)));
        const pny = Math.max(0, Math.min(1, (this.player.y - this.arena.y) / Math.max(1, this.arena.h)));
        const pmx = Math.round(rx + pad + pnx * Math.max(0, drawW - dotSize - pad * 2));
        const pmy = Math.round(ry + pad + pny * Math.max(0, drawH - dotSize - pad * 2));

        // Brief expanding outline pulse upon entering a room
        const entryAge = this.worldTime - this.minimapRoomEnteredAt;
        if (entryAge >= 0 && entryAge < 0.65) {
          const t = entryAge / 0.65;
          const expand = 1 + Math.round(t * 3);
          const alpha = (1 - t) * 0.9;
          ctx.strokeStyle = room.locked
            ? `rgba(253, 224, 71, ${alpha})`
            : `rgba(56, 189, 248, ${alpha})`;
          ctx.lineWidth = 1;
          ctx.strokeRect(
            pmx - expand + 0.5,
            pmy - expand + 0.5,
            dotSize + expand * 2 - 1,
            dotSize + expand * 2 - 1
          );
        }

        ctx.fillStyle = '#0b1020';
        ctx.fillRect(pmx - 1, pmy - 1, dotSize + 2, dotSize + 2);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(pmx, pmy, dotSize, dotSize);
      }
    }

    // Overflow-safe footer label with balanced padding and concise status
    const footerY = oy + panelH - 11;
    ctx.textBaseline = 'middle';
    if (showFooterStatus) {
      ctx.font = footerFont;
      ctx.textAlign = 'left';
      ctx.fillStyle = curRoom.locked ? '#fcd34d' : '#cbd5e1';
      ctx.fillText(labelText, ox + footerPadX, footerY);

      ctx.font = statusFont;
      ctx.textAlign = 'right';
      ctx.fillStyle = curRoom.locked ? '#fbbf24' : '#94a3b8';
      ctx.fillText(statusText, ox + panelW - footerPadX, footerY);
    } else {
      ctx.font = footerFont;
      ctx.textAlign = 'center';
      ctx.fillStyle = curRoom.locked ? '#fcd34d' : '#cbd5e1';
      ctx.fillText(labelText, ox + Math.round(panelW / 2), footerY, Math.max(40, panelW - footerPadX * 2));
    }

    ctx.restore();
  }
}

function drawPixelProgressBar(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  topY: number,
  artPx: number,
  progress: number,
  fillColor: string
): void {
  const segCount = 8;
  const segW = 2;
  const gap = 1;
  const totalArtW = segCount * segW + (segCount - 1) * gap + 2;
  const x0 = Math.round(centerX - (totalArtW * artPx) * 0.5);
  const y0 = Math.round(topY);
  const lit = Math.min(segCount, Math.max(1, Math.ceil(progress * segCount)));

  ctx.fillStyle = '#0B1020';
  ctx.fillRect(x0, y0, totalArtW * artPx, 4 * artPx);

  for (let i = 0; i < segCount; i++) {
    const sx = x0 + (1 + i * (segW + gap)) * artPx;
    ctx.fillStyle = i < lit ? fillColor : '#1E293B';
    ctx.fillRect(sx, y0 + artPx, segW * artPx, 2 * artPx);
  }
}

