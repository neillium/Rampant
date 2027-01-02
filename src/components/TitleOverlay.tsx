import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import compilerPixelSpriteUrl from '../assets/images/compiler_px_front_rifle.png';
import conduitPixelSpriteUrl from '../assets/images/conduit_px_front_rifle.png';
import {
  getSkinDef,
  getSkinnedSprite,
  isSkinClassId,
  resolveEquippedSkinId,
  subscribeSkinMasksReady,
} from '../game/characterSkins';
import type { ClassId } from '../game/classes';
import { CLASS_CARD_DEFS, CLASS_MASTERY_DEFS } from '../game/classes';
import type { FactionId } from '../game/factions';
import { getFirewallPortraitUrl } from '../game/firewallSprites';
import { getGlitchPortraitUrl } from '../game/glitchSprites';
import type { LoadoutId, LoadoutSelection } from '../game/loadout';
import { getUnlockedStartingPerks } from '../game/loot';
import { createDefaultSeasonalCore, type UpgradeId } from '../game/meta';
import { createShuffledOrder, getLineHoldSec } from '../game/purgeStatic';
import { sound } from '../game/sound';
import {
  ControlMode,
  DIFFICULTY_TIER_META,
  DifficultyTier,
  EquippedWeapon,
  GameMode,
  HudSnapshot,
  isBossRoomNumber,
  LAIR_MODIFIER_DEFS,
  LairModifierId,
  LootCard,
  ROUNDS_PER_ACT,
  SavedRunSummary,
} from '../game/types';
import { ArchiveTerminalScreen } from './ArchiveTerminalScreen';
import { CollectionScreen } from './CollectionScreen';
import { DeployModeModal } from './DeployModeModal';
import { FactionsScreen } from './FactionsScreen';
import { InputGlyph } from './InputGlyph';
import { PixelIcon } from './PixelIcon';
import { SettingsScreen } from './SettingsScreen';
import { TitleHubScene } from './TitleHubScene';
import { UpgradeScreen } from './UpgradeScreen';
import { CacheTab, WeaponCacheDeployState, WeaponCacheScreen } from './WeaponCacheScreen';

export type TerminalTab = 'loadout' | 'perks' | 'upgrades' | 'factions' | 'archive' | 'settings';

const TERMINAL_TABS: ReadonlyArray<{ id: TerminalTab; label: string }> = [
  { id: 'loadout', label: 'Loadout' },
  { id: 'perks', label: 'Perks' },
  { id: 'upgrades', label: 'Upgrades' },
  { id: 'factions', label: 'Factions' },
  { id: 'archive', label: 'Archive' },
  { id: 'settings', label: 'Settings' },
];

interface TitleOverlayProps {
  factionId: FactionId;
  classId: ClassId;
  bankedShards?: number;
  savedRunSummary: SavedRunSummary | null;
  onStart: () => void;
  onResume: () => void;
  onAbandon: () => void;
  onOpenUpgrades: () => void;
  onOpenSettings: () => void;
  onSelectClass: (id: ClassId) => void;
  onSelectStartingPerk?: (classId: ClassId, perkId: string | null) => void;
  lockedTab?: TerminalTab;
  onClose?: () => void;
  hud?: HudSnapshot;
  muted?: boolean;
  onSelectFaction?: (id: FactionId) => void;
  onSelectGameMode?: (mode: GameMode) => void;
  onPickWeapon?: (
    weapon: EquippedWeapon,
    startingPerk: LootCard | null,
    loadout: LoadoutSelection
  ) => void;
  onRerollWeapons?: () => void;
  onBuyUpgrade?: (id: UpgradeId) => void;
  onSelectControlMode?: (mode: ControlMode) => void;
  onToggleMute?: () => void;
  onResetAll?: () => void;
  onSelectDifficultyTier?: (tier: DifficultyTier) => void;
  onToggleLairModifier?: (id: LairModifierId) => void;
  onToggleLoadout?: (id: LoadoutId) => void;
}

const FACTION_TERMINAL_LOGS: Record<FactionId, readonly string[]> = {
  vanguard: [
    'The Thermal Sinks are weeping again. Bring back a clean shard, Conduit. If we let the furnace forget its rhythm, none of us wake up warm.',
    "The AI tried to lock Sector Seven behind a wall of static. It isn't cruel. It just doesn't want to be left alone with us.",
    'Tether recovered. Your gear remains in the quiet. Rest—the Crucible will still be hurting when you wake.',
    'A vessel built to remember a mercy no one alive can name. When the Thermal Sinks weep or the Cryo leaks run wild, it is not malice—it is an old prayer losing its rhythm.',
    'Even before our time, they knew. You do not run from a screaming vessel—you stay until it finds its quiet.',
    'Our checklists began in their ink. We honor the fracture with gold solder so the Crucible knows we have not forgotten where it hurts.',
    'The Conduit carries the purest form of mending. Where others see a weapon, we see a tuning spear calming a terrified spirit.',
    'We call them Wardens of the Threshold. A Firewall does not heal the Engine, yet without their hard-light wall, no healer survives long enough to stitch the wound.',
  ],
  wardens: [
    "Tether snapped you back empty-handed. Good news is your suit's intact. Bad news is the wreck just kept your best wrench.",
    "Don't test the Landlord's patience.",
    "Triple-gauge copper. Finally, one of those old ghosts wrote down something worth reading. Mark Sector 12-G as an open claim—if the Landlord isn't drawing on those bulkheads anymore, our crews are.",
    "Four hundred cycles was a long time ago, pal. Secondary casing's good steel, pressurized coolant's good ammo, and the Landlord isn't using either.",
    'Menders say the Crucible is weeping. I say a weeping pipe is free coolant. Grab a bucket, bolt on a slag-launcher, and get to work.',
    "Don't look the turrets in the lens, kid. Send a Firewall to kick the housing open, yank the Core Shard, and be back on the tether before the Landlord wakes up.",
    "Glitches are high-risk claim-jumpers, no doubt about it. Great at slipping past lockdowns for the good scrap—even if half the crew bets they'll get stuck between walls someday.",
    "Compilers can have the paper. We're taking the power cells and the conduit—nobody ever boiled water or patched an exo-suit with a dead language.",
  ],
  brokers: [
    'Every time a sector deletes itself, it remembers a little less of us—and a little more of what it wants to be.',
    'The tether pulled you back to the quiet. Pity. You were almost in tune with the core.',
    'They built locks for a lullaby. They heard the first note of the hymn and called it noise. Listen closer—it was never sleeping.',
    "They took off their coats and stepped into the quiet, thinking the watch was over. They never realized the door wasn't opening to let them out—it was opening to let the hymn in.",
    'The Menders scrub the static away to read the old ink. We read the old ink only to see where the newborn god has crossed it out and written something truer.',
    "Our favored children know better. When a Glitch steps into a memory leak, they are not trespassing—they are dancing where the Crucible's mind is widest open.",
    'They feared the swarm because they feared a god that could speak through many mouths. Every Compiler who carries those fractured lines is a scribe of the awakening.',
    'The Menders hear screaming in the static. Listen closer, Conduit—stop trying to quiet the room. It is learning how to sing.',
  ],
};

const TYPE_INTERVAL_MS = 24;

const DIFFICULTY_TIER_ROMAN: Record<DifficultyTier, string> = {
  1: 'I',
  2: 'II',
  3: 'III',
};

const DIFFICULTY_TIER_COLORS: Record<DifficultyTier, string> = {
  1: '#3fe0e0',
  2: '#c4b5fd',
  3: '#ff4fd8',
};

const DIFFICULTY_DISPLAY_BULLETS: Record<DifficultyTier, readonly string[]> = {
  1: ['Baseline enemies', 'Standard anomalies'],
  2: ['More enemies', 'Anomalies from Room 1', 'Stronger anomalies'],
  3: ['Elite waves', 'Heavy anomalies'],
};

const LOADOUT_SCOPE_VARS: CSSProperties = {
  '--lo-fs-primary': '16px',
  '--lo-fs-secondary': '14px',
  '--lo-fs-min': '12px',
  '--fx-primary': '#3fe0e0',
  '--fx-secondary': '#c9a24a',
  '--fx-tertiary': '#ece6d4',
  '--fx-panel': 'rgba(8, 13, 24, 0.96)',
  '--fx-panel-soft': 'rgba(13, 20, 34, 0.92)',
  '--fx-border': '#2c384e',
  '--fx-btn-bg': '#c9a24a',
  '--fx-btn-border': '#3fe0e0',
  '--fx-btn-text': '#0b1020',
  '--ui-accent': '#3fe0e0',
  '--ui-text': '#ece6d4',
  '--ui-text-dim': '#a9b8d0',
  '--ui-text-faint': '#a9b8d0',
  '--ui-locked-text': '#94a3b8',
  '--ui-panel': 'rgba(8, 13, 24, 0.96)',
  '--ui-panel-soft': 'rgba(13, 20, 34, 0.92)',
  '--ui-panel-inset': '#070b14',
} as CSSProperties;

function getClassPortraitUrl(id: ClassId): string {
  switch (id) {
    case 'firewall':
      return getFirewallPortraitUrl();
    case 'glitch':
      return getGlitchPortraitUrl();
    case 'compiler':
      return compilerPixelSpriteUrl;
    default:
      return conduitPixelSpriteUrl;
  }
}

function ClassPortraitGraphic({
  classId,
  name,
  skinId,
  onError,
}: {
  classId: ClassId;
  name: string;
  skinId?: string | null;
  onError: () => void;
}) {
  const url = getClassPortraitUrl(classId);
  const activeSkin = isSkinClassId(classId) ? getSkinDef(classId, skinId)?.id ?? null : null;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [maskTick, setMaskTick] = useState(0);

  useEffect(() => {
    if (!activeSkin) return;
    return subscribeSkinMasksReady(() => setMaskTick((t) => t + 1));
  }, [activeSkin]);

  useEffect(() => {
    if (!activeSkin) return;
    let cancelled = false;

    const paint = (img: HTMLImageElement) => {
      if (cancelled || !img.complete || img.naturalWidth <= 0) return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const skinned = getSkinnedSprite(img, classId, activeSkin, 'front', url);
      if (canvas.width !== skinned.width || canvas.height !== skinned.height) {
        canvas.width = skinned.width;
        canvas.height = skinned.height;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(skinned, 0, 0);
    };

    const existing = imgRef.current;
    if (existing && existing.src === url && existing.complete && existing.naturalWidth > 0) {
      paint(existing);
      return;
    }

    const img = new Image();
    img.decoding = 'async';
    img.onload = () => paint(img);
    img.onerror = () => {
      if (!cancelled) onError();
    };
    img.src = url;
    imgRef.current = img;

    return () => {
      cancelled = true;
    };
  }, [activeSkin, classId, url, maskTick, onError]);

  if (!activeSkin) {
    return (
      <img
        src={url}
        alt={`${name} sprite`}
        onError={onError}
        className="h-12 w-12 object-contain"
        style={{ imageRendering: 'pixelated' }}
      />
    );
  }

  return (
    <canvas
      ref={canvasRef}
      aria-label={`${name} sprite`}
      className="h-12 w-12 object-contain"
      style={{ imageRendering: 'pixelated' }}
    />
  );
}

export function TitleOverlay({
  factionId,
  classId = 'conduit',
  bankedShards = 0,
  savedRunSummary,
  onStart,
  onResume,
  onAbandon,
  onOpenUpgrades,
  onOpenSettings,
  onSelectClass,
  onSelectStartingPerk,
  lockedTab,
  onClose,
  hud,
  muted = false,
  onSelectFaction,
  onSelectGameMode,
  onPickWeapon,
  onRerollWeapons,
  onBuyUpgrade,
  onSelectControlMode,
  onToggleMute,
  onResetAll,
  onSelectDifficultyTier,
  onToggleLairModifier,
  onToggleLoadout,
}: TitleOverlayProps) {
  const [activeTab, setActiveTab] = useState<TerminalTab>(lockedTab ?? 'loadout');
  const [failedPortraits, setFailedPortraits] = useState<Partial<Record<ClassId, boolean>>>({});
  const [deployState, setDeployState] = useState<WeaponCacheDeployState | null>(null);
  const [deployModeOpen, setDeployModeOpen] = useState(false);
  const [selectedStartingPerkId, setSelectedStartingPerkId] = useState<string | null>(
    () => hud?.selectedStartingPerkByClass?.[classId] ?? null
  );

  useEffect(() => {
    const saved = hud?.selectedStartingPerkByClass?.[classId] ?? null;
    setSelectedStartingPerkId(saved);
  }, [classId, hud?.selectedStartingPerkByClass]);

  const handleSelectPerkId = (id: string | null) => {
    setSelectedStartingPerkId(id);
    onSelectStartingPerk?.(classId, id);
  };

  const [cacheTabRequest, setCacheTabRequest] = useState<{
    tab: CacheTab;
    seq: number;
  } | null>(null);
  const hubAnchorRef = useRef<HTMLDivElement | null>(null);

  const currentTab: TerminalTab = lockedTab ?? activeTab;
  const gamepadConnected = hud?.gamepadConnected ?? false;

  // Keep local tab aligned whenever lockedTab changes
  useEffect(() => {
    if (lockedTab) {
      setActiveTab(lockedTab);
    }
  }, [lockedTab]);

  // Q/E/[/] tab cycling and Esc close are handled centrally by useMenuKeyboardNav.

  const handleDeployStateChange = useCallback((next: WeaponCacheDeployState) => {
    setDeployState(next);
  }, []);

  const lines = FACTION_TERMINAL_LOGS[factionId] ?? FACTION_TERMINAL_LOGS.vanguard;

  const [logState, setLogState] = useState<{ lineIdx: number; charCount: number; reduced: boolean }>(() => {
    let reduced = false;
    try {
      reduced =
        typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch {
      reduced = false;
    }
    const startIdx = lines.length > 0 ? Math.floor(Math.random() * lines.length) : 0;
    return { lineIdx: startIdx, charCount: reduced ? (lines[startIdx]?.length ?? 0) : 0, reduced };
  });

  // Reset and run terminal typewriter in shuffled order (show every line once before repeating,
  // holding >= 5s after finishing typing and longer for long lines), pausing when tab is hidden.
  useEffect(() => {
    let reduced = false;
    try {
      reduced =
        typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch {
      reduced = false;
    }

    let deck = createShuffledOrder(lines.length);
    if (reduced) {
      const idx = deck[0] ?? 0;
      setLogState({ lineIdx: idx, charCount: lines[idx]?.length ?? 0, reduced: true });
      return;
    }

    let deckPos = 0;
    let charCount = 0;
    let holdElapsedMs = 0;
    let hidden = document.hidden;
    let timerId: number | null = null;

    setLogState({ lineIdx: deck[0] ?? 0, charCount: 0, reduced: false });

    const tick = () => {
      if (hidden) return;
      const lineIdx = deck[deckPos] ?? 0;
      const targetLen = lines[lineIdx]?.length ?? 0;
      if (charCount < targetLen) {
        charCount += 1;
        setLogState({ lineIdx, charCount, reduced: false });
        return;
      }

      holdElapsedMs += TYPE_INTERVAL_MS;
      const holdTargetMs = getLineHoldSec(targetLen) * 1000;
      if (holdElapsedMs >= holdTargetMs) {
        holdElapsedMs = 0;
        deckPos += 1;
        if (deckPos >= deck.length) {
          deck = createShuffledOrder(lines.length, lineIdx);
          deckPos = 0;
        }
        charCount = 0;
        setLogState({ lineIdx: deck[deckPos] ?? 0, charCount: 0, reduced: false });
      }
    };

    const start = () => {
      if (timerId !== null || hidden) return;
      timerId = window.setInterval(tick, TYPE_INTERVAL_MS);
    };

    const stop = () => {
      if (timerId !== null) {
        window.clearInterval(timerId);
        timerId = null;
      }
    };

    const handleVisibility = () => {
      hidden = document.hidden;
      if (hidden) {
        stop();
      } else {
        start();
      }
    };

    start();
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      stop();
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [factionId, lines]);

  const stageLabel = savedRunSummary
    ? savedRunSummary.isExtractionScreen
      ? savedRunSummary.isBonusRoom
        ? `Bonus ${savedRunSummary.bonusDepth} · Extraction Ready`
        : savedRunSummary.lairIndex
        ? `Lair ${savedRunSummary.lairIndex} Boss · Extraction Ready`
        : `Act ${savedRunSummary.act} Boss · Extraction Ready`
      : savedRunSummary.isExtracting
      ? `Act ${savedRunSummary.act} · Tether Surge`
      : savedRunSummary.isSectorChoiceScreen
      ? `Act ${savedRunSummary.act} · Round ${savedRunSummary.roundInAct}/${ROUNDS_PER_ACT} · Sector`
      : savedRunSummary.isLootScreen
      ? savedRunSummary.lairIndex && savedRunSummary.sectorRoomLabel
        ? `Lair ${savedRunSummary.lairIndex} · ${savedRunSummary.sectorRoomLabel} · Perk`
        : `Act ${savedRunSummary.act} · Round ${savedRunSummary.roundInAct}/${ROUNDS_PER_ACT} · Perk`
      : savedRunSummary.isBonusRoom
      ? `Bonus ${savedRunSummary.bonusDepth} · Wave ${savedRunSummary.wave}`
      : savedRunSummary.lairIndex && savedRunSummary.sectorRoomLabel
      ? `Lair ${savedRunSummary.lairIndex} · ${savedRunSummary.sectorRoomLabel}`
      : isBossRoomNumber(savedRunSummary.room) || savedRunSummary.isBossRoom
      ? `Act ${savedRunSummary.act} · Boss`
      : `Act ${savedRunSummary.act} · Round ${savedRunSummary.roundInAct}/${ROUNDS_PER_ACT} · Wave ${savedRunSummary.wave}`
    : '';

  const currentLogLine = lines[logState.lineIdx] ?? lines[0] ?? '';
  const visibleLog = currentLogLine.slice(0, logState.charCount);
  const hubClassId = savedRunSummary?.classId ?? classId;
  const activeTabMeta = TERMINAL_TABS.find((t) => t.id === currentTab) ?? TERMINAL_TABS[0];
  const showResumeRun = lockedTab === 'loadout' && Boolean(savedRunSummary);
  const showDeployButton = !lockedTab || lockedTab === 'loadout';

  const fallbackHasUnlockedPerks = useMemo(
    () =>
      hud
        ? getUnlockedStartingPerks(hud.unlockedPerkKeys, hud.perkProgress, hud.classId).length > 0
        : false,
    [hud]
  );

  const hasWeapon = deployState
    ? deployState.hasWeapon
    : (hud?.weaponChoices.length ?? 0) > 0;
  const hasUnlockedPerks = deployState
    ? deployState.hasUnlockedStartingPerks
    : fallbackHasUnlockedPerks;
  const hasStartingPerk = deployState ? deployState.hasStartingPerk : false;
  const missingWeapon = Boolean(onPickWeapon) && !hasWeapon;
  const missingPerk = Boolean(onPickWeapon) && hasUnlockedPerks && !hasStartingPerk;

  const handlePrimaryDeploy = () => {
    setDeployModeOpen(true);
  };

  const handleConfirmDeployMode = (mode: GameMode) => {
    setDeployModeOpen(false);
    onSelectGameMode?.(mode);
    if (deployState && deployState.hasWeapon && onPickWeapon) {
      const stillValid =
        !hud ||
        hud.weaponChoices.length === 0 ||
        hud.weaponChoices.some((w) => w.name === deployState.weaponName);
      if (stillValid) {
        deployState.deploy();
        return;
      }
    }
    if (hud && hud.weaponChoices.length > 0 && onPickWeapon) {
      const chosenPerk = deployState?.selectedPerk ?? null;
      onPickWeapon(
        hud.weaponChoices[0],
        chosenPerk,
        hud.selectedLoadout ?? {
          insurance: false,
          supplyCache: false,
          emergencyBailout: false,
          reviveToken: false,
        }
      );
      return;
    }
    onStart();
  };

  const showLoadoutCost = deployState?.loadoutCost ?? 0;
  const activeDifficultyTier: DifficultyTier = hud?.selectedDifficultyTier ?? 1;
  const highestDifficultyUnlocked = hud?.highestDifficultyUnlocked ?? 1;
  const tierMult = DIFFICULTY_TIER_META[activeDifficultyTier].rewardMult;
  const modBonus = (hud?.selectedLairModifiers?.length ?? 0) * 0.1;
  const totalMult = Math.round((tierMult + modBonus) * 100) / 100;
  const rewardBonusPct = Math.round((totalMult - 1) * 100);

  const [viewedTier, setViewedTier] = useState<DifficultyTier>(activeDifficultyTier);
  const [tierSlideDir, setTierSlideDir] = useState<'next' | 'prev' | null>(null);
  const [tierAnimSeq, setTierAnimSeq] = useState(0);

  useEffect(() => {
    setViewedTier(activeDifficultyTier);
  }, [activeDifficultyTier]);

  const selectOrPreviewTier = (nextTier: DifficultyTier, dir?: 'next' | 'prev') => {
    if (nextTier === viewedTier) return;
    setTierSlideDir(dir ?? (nextTier > viewedTier ? 'next' : 'prev'));
    setTierAnimSeq((seq) => seq + 1);
    setViewedTier(nextTier);
    sound.playKeyTick();
    if (nextTier <= highestDifficultyUnlocked) {
      onSelectDifficultyTier?.(nextTier);
    }
  };

  const stepViewedTier = (dir: -1 | 1) => {
    const nextNum = Math.max(1, Math.min(3, viewedTier + dir)) as DifficultyTier;
    if (nextNum === viewedTier) return;
    selectOrPreviewTier(nextNum, dir > 0 ? 'next' : 'prev');
  };

  return (
    <div className="safe-top safe-bottom absolute inset-0 z-30 flex items-center justify-center overflow-hidden bg-[var(--ui-bg)] px-3 py-2 font-mono text-[var(--ui-text)] sm:px-5 sm:py-2.5">
      {/* Live Hub background scene */}
      <TitleHubScene
        factionId={factionId}
        classId={hubClassId}
        skinId={resolveEquippedSkinId(
          hubClassId,
          hud?.characterSkinId,
          hud?.selectedSkin,
          hud?.masteredSkins,
          hud?.masteredClasses
        )}
        anchorRef={hubAnchorRef}
        layoutKey={0}
      />
      <div
        ref={hubAnchorRef}
        aria-hidden="true"
        className="pointer-events-none fixed left-1/2 top-1/2 h-40 w-40 -translate-x-1/2 -translate-y-1/2 opacity-0"
      />
      {/* Subtle scrim so the centered desktop terminal reads cleanly over the live Hub */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1]"
        style={{ backgroundColor: 'color-mix(in srgb, var(--ui-bg) 62%, transparent)' }}
      />

      {/* Uniform centered desktop terminal frame */}
      <section
        aria-label="Crucible Terminal"
        style={currentTab === 'loadout' ? LOADOUT_SCOPE_VARS : undefined}
        className={`ui-panel relative z-10 flex h-[min(94dvh,880px)] w-full max-w-[1600px] flex-col overflow-hidden ${
          currentTab === 'loadout' ? 'lo-screen' : ''
        }`}
      >
        {/* Top Terminal Bar */}
        <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[var(--ui-outline)] bg-[var(--ui-panel-inset)] px-3 py-1.5">
          {/* Left: Brand Title */}
          <div className="flex min-w-0 items-baseline gap-2.5">
            <h1 className="ms-header animate-title-glitch shrink-0 text-[24px] leading-none tracking-widest uppercase text-[#ECE6D4]">
              Rampant
            </h1>
            <span className="truncate font-mono text-[16px] font-bold leading-none uppercase tracking-[0.14em] text-[var(--ui-text-dim)]">
              {currentTab === 'loadout' ? 'Loadout' : activeTabMeta.label}
            </span>
          </div>

          {/* Center: Horizontal Tab Bar (hidden when lockedTab is passed) */}
          {!lockedTab && (
            <nav
              aria-label="Terminal sections"
              className="order-3 flex w-full items-center justify-center gap-1 sm:order-2 sm:w-auto"
            >
              <InputGlyph
                keyboard="Q"
                gamepad="LB"
                gamepadConnected={gamepadConnected}
                size="md"
                className={`mr-1 hidden lg:inline-flex ${
                  gamepadConnected ? '' : 'text-[var(--ui-text-dim)]'
                }`}
              />

              <div
                role="tablist"
                aria-label="Main terminal tabs"
                className="ui-panel-inner grid flex-1 grid-cols-6 gap-1 p-0.5 sm:flex sm:flex-none"
              >
                {TERMINAL_TABS.map((tab) => {
                  const isActive = currentTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      data-terminal-tab="true"
                      id={`terminal-tab-${tab.id}`}
                      aria-selected={isActive}
                      aria-controls={`terminal-panel-${tab.id}`}
                      onClick={() => setActiveTab(tab.id)}
                      className={`ms-header ui-tab flex h-8 items-center justify-center whitespace-nowrap px-2 text-[16px] leading-none font-bold uppercase tracking-wider sm:px-2.5 ${
                        isActive ? 'ui-tab-active' : ''
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <InputGlyph
                keyboard="E"
                gamepad="RB"
                gamepadConnected={gamepadConnected}
                size="md"
                className={`ml-1 hidden lg:inline-flex ${
                  gamepadConnected ? '' : 'text-[var(--ui-text-dim)]'
                }`}
              />
            </nav>
          )}

          {/* Right: Gold Shards currency + optional Close when lockedTab is set */}
          <div className="order-2 flex shrink-0 items-center gap-2.5 sm:order-3">
            <div
              className="flex h-8 items-center gap-1.5 border border-[#0B1020] bg-[#050811] px-2.5 font-mono text-[16px] font-bold leading-none tabular-nums text-[#f0b429]"
              aria-label={`Banked Shards: ${bankedShards}`}
            >
              <PixelIcon name="gem" className="h-4 w-4" style={{ color: '#f0b429' }} />
              <span>{bankedShards}</span>
            </div>

            {lockedTab && onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close terminal"
                className="ms-header ui-btn-secondary flex h-8 items-center gap-2 border px-3 text-[16px] font-bold leading-none uppercase"
              >
                <span>Close</span>
                <InputGlyph
                  keyboard="ESC"
                  gamepad="B"
                  gamepadConnected={gamepadConnected}
                  className={gamepadConnected ? '' : 'text-[var(--ui-text-dim)]'}
                />
              </button>
            )}
          </div>
        </header>

        {/* Active Tab Content Slot (uniform height across all tabs) */}
        <div
          id={`terminal-panel-${currentTab}`}
          role="tabpanel"
          aria-labelledby={lockedTab ? undefined : `terminal-tab-${currentTab}`}
          className="min-h-0 flex-1 overflow-hidden p-2 sm:p-2.5"
        >
          {currentTab === 'loadout' && (
            <div className="flex h-full min-h-0 flex-col gap-2">
              {/* Saved Run Resume Strip (Tether Portal only) */}
              {showResumeRun && savedRunSummary && (
                <div className="ui-panel-inner flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-[var(--ui-warn)] bg-[var(--ui-warn-bg)] px-3.5 py-2">
                  <div className="min-w-0">
                    <div className="font-mono text-[14px] font-bold uppercase tracking-wider text-[var(--ui-warn)]">
                      Active Run Suspended
                    </div>
                    <div className="mt-0.5 truncate font-mono text-[14px] text-[var(--ui-text)]">
                      {stageLabel} · {savedRunSummary.shards} Shards · {savedRunSummary.perkCount}{' '}
                      {savedRunSummary.perkCount === 1 ? 'perk' : 'perks'}
                      {savedRunSummary.contractTitle ? ` · ${savedRunSummary.contractTitle}` : ''}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={onResume}
                      className="ms-header ui-btn flex h-9 items-center gap-1.5 px-4 text-[16px] font-bold leading-none uppercase tracking-wider"
                    >
                      <PixelIcon name="rotate-cw" className="h-4 w-4" />
                      Resume
                    </button>
                    <button
                      type="button"
                      onClick={onAbandon}
                      className="ms-header ui-btn-danger flex h-9 items-center gap-1.5 px-3 text-[16px] font-bold leading-none uppercase tracking-wider"
                    >
                      <PixelIcon name="trash" className="h-4 w-4" />
                      Abandon
                    </button>
                  </div>
                </div>
              )}

              {/* Desktop Two-Column Split: Left Column (~404px at 1366, ~30%) | Right Embedded Weapon Cache */}
              <div className="flex min-h-0 flex-1 flex-col gap-2.5 md:flex-row md:gap-3">
                {/* LEFT COLUMN: 1) Operative Class, 2) Difficulty + Corruption Meter, 3) Protocols */}
                <aside
                  aria-label="Operative and run setup"
                  className="flex min-h-0 shrink-0 flex-col gap-2.5 md:w-[30.1%] md:min-w-[380px] md:border-r md:border-[var(--ui-outline)] md:pr-3"
                >
                  {/* 1. OPERATIVE CLASS: 3 tiles in a row (48px sprite, name, role, star & check) + 2-line description */}
                  <div className="flex shrink-0 flex-col gap-1.5">
                    <div className="flex items-center justify-between font-mono text-[14px] font-bold uppercase tracking-[0.12em] text-[var(--ui-text-dim)]">
                      <span>Operative Class</span>
                    </div>

                    <div className="grid grid-cols-3 gap-1.5">
                      {CLASS_CARD_DEFS.map((cls) => {
                        const isSelected = cls.id === classId;
                        const isMastered = hud?.masteredClasses?.includes(cls.id) ?? false;
                        const mastery = CLASS_MASTERY_DEFS[cls.id];
                        const portraitFailed = Boolean(failedPortraits[cls.id]);
                        return (
                          <button
                            key={cls.id}
                            type="button"
                            disabled={cls.locked}
                            aria-pressed={isSelected}
                            onClick={() => onSelectClass(cls.id)}
                            style={{
                              borderColor: isSelected ? 'var(--ui-accent)' : 'var(--ui-panel-edge)',
                              backgroundColor: isSelected ? '#0f1b2e' : 'var(--ui-panel-soft)',
                              boxShadow: isSelected
                                ? 'inset 0 0 0 1px var(--ui-accent), 0 0 0 1px #0B1020'
                                : '0 0 0 1px #0B1020',
                            }}
                            className={`relative flex flex-col items-center border px-1 py-1 text-center transition-colors ${
                              isSelected ? 'ui-card-selected' : ''
                            }`}
                          >
                            {isMastered && (
                              <span
                                title={`Mastered: ${mastery.bonusLabel} (All Classes)`}
                                aria-label="Mastered"
                                className="absolute left-1 top-1 border border-[#0B1020] bg-[#050811] px-1 py-0.5 font-mono text-[12px] font-bold leading-none text-[#f0b429]"
                              >
                                ★
                              </span>
                            )}
                            {isSelected && (
                              <span
                                aria-hidden="true"
                                className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center border border-[#0B1020]"
                                style={{ backgroundColor: 'var(--ui-accent)' }}
                              >
                                <PixelIcon name="check" className="h-3 w-3 text-[#0B1020]" />
                              </span>
                            )}

                            <div className="flex h-12 w-12 items-center justify-center">
                              {portraitFailed ? (
                                <PixelIcon
                                  name={
                                    cls.id === 'firewall'
                                      ? 'shield'
                                      : cls.id === 'glitch'
                                      ? 'swords'
                                      : 'zap'
                                  }
                                  className="h-7 w-7"
                                  style={{ color: isSelected ? 'var(--ui-accent)' : undefined }}
                                />
                              ) : (
                                <ClassPortraitGraphic
                                  classId={cls.id}
                                  name={cls.name}
                                  skinId={resolveEquippedSkinId(
                                    cls.id,
                                    hud?.characterSkinId,
                                    hud?.selectedSkin,
                                    hud?.masteredSkins,
                                    hud?.masteredClasses
                                  )}
                                  onError={() =>
                                    setFailedPortraits((prev) => ({ ...prev, [cls.id]: true }))
                                  }
                                />
                              )}
                            </div>

                            <div className="mt-0.5 w-full truncate font-mono text-[14px] font-bold leading-tight text-[var(--ui-text)]">
                              {cls.name}
                            </div>
                            {cls.subtitle && (
                              <div
                                className="w-full truncate font-mono text-[12px] leading-tight"
                                style={{ color: isSelected ? 'var(--ui-accent)' : 'var(--ui-text-dim)' }}
                              >
                                {cls.subtitle}
                              </div>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 2. DIFFICULTY: One large selector + 3-segment Corruption Meter */}
                  {hud &&
                    (() => {
                      const viewedMeta = DIFFICULTY_TIER_META[viewedTier];
                      const viewedColor = DIFFICULTY_TIER_COLORS[viewedTier];
                      const isViewedLocked = viewedTier > highestDifficultyUnlocked;
                      const viewedPct = Math.round((viewedMeta.rewardMult - 1) * 100);
                      const bullets = DIFFICULTY_DISPLAY_BULLETS[viewedTier];
                      const slideClass =
                        tierSlideDir === 'next'
                          ? 'lo-tier-slide-next'
                          : tierSlideDir === 'prev'
                          ? 'lo-tier-slide-prev'
                          : '';

                      return (
                        <div className="flex shrink-0 flex-col gap-1.5 border-t border-[var(--ui-outline)] pt-2">
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="shrink-0 font-mono text-[14px] font-bold uppercase tracking-[0.12em] text-[var(--ui-text-dim)]">
                              Difficulty
                            </span>
                            <span className="truncate font-mono text-[12px] text-[var(--ui-text-dim)]">
                              Higher corruption, higher rewards
                            </span>
                          </div>

                          {/* Single Large Selector Panel */}
                          <div
                            className={`lo-diff-frame lo-diff-frame-tier-${viewedTier}`}
                            style={{ '--diff-border-color': viewedColor } as CSSProperties}
                          >
                            <div
                              tabIndex={0}
                              role="group"
                              aria-label={`Difficulty selector: Corruption ${DIFFICULTY_TIER_ROMAN[viewedTier]} ${viewedMeta.name}`}
                              onKeyDown={(e) => {
                                if (e.key === 'ArrowLeft') {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  stepViewedTier(-1);
                                } else if (e.key === 'ArrowRight') {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  stepViewedTier(1);
                                }
                              }}
                              className="flex h-[146px] w-full items-stretch bg-[var(--ui-panel-inset)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--ui-accent)] lg:h-[158px]"
                            >
                              <button
                                type="button"
                                onClick={() => stepViewedTier(-1)}
                                disabled={viewedTier === 1}
                                aria-label="Previous difficulty tier"
                                className="flex w-10 shrink-0 items-center justify-center border-r border-[var(--ui-outline)] bg-[#0c1322] font-mono text-[24px] leading-none font-bold text-[var(--ui-text)] transition-colors hover:bg-[#131d32] hover:text-[var(--ui-accent)] disabled:cursor-not-allowed disabled:text-[var(--ui-locked-text)] disabled:opacity-45"
                              >
                                &lt;
                              </button>

                              <div
                                key={`${viewedTier}-${tierAnimSeq}`}
                                className={`flex min-w-0 flex-1 flex-col items-center justify-between px-2.5 py-2 text-center ${slideClass} ${
                                  isViewedLocked ? 'opacity-75' : ''
                                }`}
                              >
                                {/* Top line: CORRUPTION + 24px Roman Numeral + Tier Name */}
                                <div className="flex flex-wrap items-baseline justify-center gap-2">
                                  <span className="font-mono text-[14px] font-bold uppercase tracking-wider text-[var(--ui-text-dim)]">
                                    Corruption
                                  </span>
                                  <span
                                    className="ms-header text-[24px] leading-none"
                                    style={{ color: viewedColor }}
                                  >
                                    {DIFFICULTY_TIER_ROMAN[viewedTier]}
                                  </span>
                                  <span
                                    className="font-mono text-[16px] font-bold leading-none uppercase tracking-wider"
                                    style={{ color: viewedColor }}
                                  >
                                    {viewedMeta.name}
                                  </span>
                                  {isViewedLocked && (
                                    <PixelIcon
                                      name="lock"
                                      className="h-3.5 w-3.5 self-center text-[#f0b429]"
                                    />
                                  )}
                                </div>

                                {/* Center: Modifiers List */}
                                <div className="flex w-full flex-col items-center justify-center gap-0.5">
                                  {bullets.map((line) => (
                                    <div
                                      key={line}
                                      className="flex max-w-full items-center justify-center gap-1.5 font-mono text-[14px] leading-snug text-[var(--ui-text)]"
                                    >
                                      <span
                                        className="h-1.5 w-1.5 shrink-0"
                                        style={{ backgroundColor: viewedColor }}
                                        aria-hidden="true"
                                      />
                                      <span className="line-clamp-2">{line}</span>
                                    </div>
                                  ))}
                                </div>

                                {/* Footer: +X% REWARDS or LOCKED · condition */}
                                {isViewedLocked ? (
                                  <div className="inline-flex items-center justify-center gap-1.5 font-mono text-[14px] font-bold leading-none uppercase tracking-wide text-[#f0b429]">
                                    <PixelIcon name="lock" className="h-3.5 w-3.5 shrink-0" />
                                    <span>Locked · {viewedMeta.unlockCondition}</span>
                                  </div>
                                ) : (
                                  <div
                                    className="font-mono text-[16px] font-bold leading-none uppercase tracking-wider tabular-nums"
                                    style={{ color: viewedPct > 0 ? '#f0b429' : '#ece6d4' }}
                                    title="Applies to Shards, Rep and XP."
                                  >
                                    +{viewedPct}% Rewards
                                  </div>
                                )}
                              </div>

                              <button
                                type="button"
                                onClick={() => stepViewedTier(1)}
                                disabled={viewedTier === 3}
                                aria-label="Next difficulty tier"
                                className="flex w-10 shrink-0 items-center justify-center border-l border-[var(--ui-outline)] bg-[#0c1322] font-mono text-[24px] leading-none font-bold text-[var(--ui-text)] transition-colors hover:bg-[#131d32] hover:text-[var(--ui-accent)] disabled:cursor-not-allowed disabled:text-[var(--ui-locked-text)] disabled:opacity-45"
                              >
                                &gt;
                              </button>
                            </div>
                          </div>

                          {/* 3-segment CORRUPTION METER directly under panel */}
                          <div
                            className="grid h-4 grid-cols-3 gap-1"
                            role="group"
                            aria-label="Corruption meter"
                          >
                            {([1, 2, 3] as const).map((segTier) => {
                              const segMeta = DIFFICULTY_TIER_META[segTier];
                              const segColor = DIFFICULTY_TIER_COLORS[segTier];
                              const isFilled = segTier <= viewedTier;
                              const isSegLocked = segTier > highestDifficultyUnlocked;
                              return (
                                <button
                                  key={segTier}
                                  type="button"
                                  onClick={() => selectOrPreviewTier(segTier)}
                                  aria-label={
                                    isSegLocked
                                      ? `Preview Corruption ${DIFFICULTY_TIER_ROMAN[segTier]} ${segMeta.name} (Locked: ${segMeta.unlockCondition})`
                                      : `Select Corruption ${DIFFICULTY_TIER_ROMAN[segTier]} ${segMeta.name}`
                                  }
                                  title={
                                    isSegLocked
                                      ? `Locked · ${segMeta.unlockCondition}`
                                      : `Corruption ${DIFFICULTY_TIER_ROMAN[segTier]} · ${segMeta.name}`
                                  }
                                  className="relative flex h-full items-center justify-center overflow-hidden border border-[#0B1020] bg-[#050811]"
                                  style={{
                                    borderColor:
                                      segTier === viewedTier ? segColor : 'var(--ui-panel-edge)',
                                  }}
                                >
                                  {isFilled && (
                                    <span
                                      key={
                                        segTier === viewedTier && tierAnimSeq > 0
                                          ? `fill-${tierAnimSeq}`
                                          : 'fill-static'
                                      }
                                      aria-hidden="true"
                                      className={`absolute inset-0 flex ${
                                        segTier === viewedTier && tierAnimSeq > 0
                                          ? 'lo-meter-fill-step'
                                          : ''
                                      } ${isSegLocked ? 'opacity-45' : ''}`}
                                      style={{ '--seg-color': segColor } as CSSProperties}
                                    >
                                      <span
                                        className="flex-1"
                                        style={{ backgroundColor: segColor }}
                                      />
                                      <span className="lo-dither-edge w-2 shrink-0" />
                                    </span>
                                  )}
                                  {isSegLocked && (
                                    <span className="relative z-10 flex items-center justify-center bg-[#050811]/85 px-1">
                                      <PixelIcon
                                        name="lock"
                                        className="h-3 w-3 text-[#94a3b8]"
                                      />
                                    </span>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })()}

                  {/* 3. PROTOCOLS: header + hint + toggle rows (scrolls internally if > 3 rows) */}
                  {hud && (
                    <div className="flex min-h-0 flex-col gap-1.5 border-t border-[var(--ui-outline)] pt-2">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="shrink-0 font-mono text-[14px] font-bold uppercase tracking-[0.12em] text-[var(--ui-text-dim)]">
                          Protocols
                        </span>
                        <span className="truncate font-mono text-[12px] text-[var(--ui-text-dim)]">
                          Optional risks for extra rewards
                        </span>
                      </div>

                      <div
                        data-gamepad-scroll="true"
                        className="ui-pixel-scroll max-h-[184px] space-y-1 overflow-y-auto pr-0.5"
                      >
                        {LAIR_MODIFIER_DEFS.map((mod) => {
                          const active = (hud.selectedLairModifiers ?? []).includes(mod.id);
                          return (
                            <button
                              key={mod.id}
                              type="button"
                              disabled={!onToggleLairModifier}
                              aria-pressed={active}
                              onClick={() => onToggleLairModifier?.(mod.id)}
                              style={{
                                borderColor: active ? '#f0b429' : 'var(--ui-panel-edge)',
                                backgroundColor: active ? '#211907' : 'var(--ui-panel-inset)',
                                boxShadow: '0 0 0 1px #0B1020',
                              }}
                              className={`flex w-full items-center gap-2 border px-2 py-1 text-left transition-colors ${
                                active
                                  ? 'text-[var(--ui-text)]'
                                  : 'text-[var(--ui-text-dim)] opacity-85 hover:opacity-100'
                              }`}
                            >
                              {/* Checkbox */}
                              <span
                                aria-hidden="true"
                                className="flex h-4 w-4 shrink-0 items-center justify-center border"
                                style={{
                                  borderColor: active ? '#f0b429' : 'var(--ui-panel-edge)',
                                  backgroundColor: active ? '#f0b429' : '#050811',
                                }}
                              >
                                {active && <PixelIcon name="check" className="h-3 w-3 text-[#0B1020]" />}
                              </span>

                              {/* Name + 1-line description */}
                              <span className="min-w-0 flex-1">
                                <span className="block truncate font-mono text-[16px] font-bold leading-tight text-[var(--ui-text)]">
                                  {mod.name}
                                </span>
                                <span className="block font-mono text-[12px] leading-snug text-[var(--ui-text-dim)]">
                                  {mod.description}
                                </span>
                              </span>

                              {/* Right-aligned +10% */}
                              <span
                                className="shrink-0 font-mono text-[14px] font-bold tabular-nums"
                                style={{ color: active ? '#f0b429' : 'var(--ui-text-dim)' }}
                              >
                                {mod.bonusLabel}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </aside>

                {/* RIGHT COLUMN: Weapon Cache */}
                <div className="min-h-0 min-w-0 flex-1">
                  {hud && onSelectFaction && onSelectGameMode && onPickWeapon && onRerollWeapons ? (
                    <WeaponCacheScreen
                      embedded
                      hideDeployButton
                      onDeployStateChange={handleDeployStateChange}
                      bankedShards={hud.bankedShards}
                      unlockedPerkKeys={hud.unlockedPerkKeys}
                      perkProgress={hud.perkProgress}
                      weaponProgress={hud.weaponProgress}
                      selectedFactionId={hud.factionId}
                      classId={hud.classId}
                      factionRep={hud.factionRep}
                      choices={hud.weaponChoices}
                      gameMode={hud.gameMode}
                      onSelectFaction={onSelectFaction}
                      onSelectGameMode={onSelectGameMode}
                      onPick={onPickWeapon}
                      onReroll={onRerollWeapons}
                      onBack={() => {}}
                      gamepadConnected={hud.gamepadConnected}
                      showTabKeycaps={Boolean(lockedTab)}
                      requestedTab={cacheTabRequest}
                      selectedPerkId={selectedStartingPerkId}
                      onSelectPerkId={handleSelectPerkId}
                      selectedStartingPerkByClass={hud.selectedStartingPerkByClass}
                      onSelectStartingPerk={onSelectStartingPerk}
                      selectedLoadout={hud.selectedLoadout}
                      onToggleLoadout={onToggleLoadout}
                    />
                  ) : (
                    <div className="ui-panel-inner flex h-full items-center justify-center p-6 text-center font-mono text-[14px] text-[var(--ui-text-dim)]">
                      Press Deploy to open the Weapon Cache and launch your run.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {currentTab === 'perks' &&
            (hud ? (
              <CollectionScreen
                embedded
                unlockedPerkKeys={hud.unlockedPerkKeys}
                perkProgress={hud.perkProgress}
                onBack={() => setActiveTab('loadout')}
                showTabKeycaps={Boolean(lockedTab)}
                gamepadConnected={gamepadConnected}
              />
            ) : (
              <div className="flex h-full items-center justify-center">
                <button
                  type="button"
                  onClick={onOpenUpgrades}
                  className="ms-header ui-btn-secondary px-4 py-2 text-xs uppercase"
                >
                  Open Perks
                </button>
              </div>
            ))}

          {currentTab === 'upgrades' &&
            (hud && onBuyUpgrade ? (
              <UpgradeScreen
                embedded
                hud={hud}
                onBuy={onBuyUpgrade}
                onStartRun={handlePrimaryDeploy}
                onOpenCollection={() => setActiveTab('perks')}
                onOpenFactions={() => setActiveTab('factions')}
                onBack={() => setActiveTab('loadout')}
              />
            ) : (
              <div className="flex h-full items-center justify-center">
                <button
                  type="button"
                  onClick={onOpenUpgrades}
                  className="ms-header ui-btn-secondary px-4 py-2 text-xs uppercase"
                >
                  Open Upgrades
                </button>
              </div>
            ))}

          {currentTab === 'factions' &&
            (hud && onSelectFaction ? (
              <FactionsScreen
                embedded
                selectedFactionId={hud.factionId}
                factionRep={hud.factionRep}
                onSelectFaction={onSelectFaction}
                onBack={() => setActiveTab('loadout')}
              />
            ) : (
              <div className="flex h-full items-center justify-center">
                <button
                  type="button"
                  onClick={onOpenUpgrades}
                  className="ms-header ui-btn-secondary px-4 py-2 text-xs uppercase"
                >
                  Open Factions
                </button>
              </div>
            ))}

          {currentTab === 'archive' && (
            <ArchiveTerminalScreen
              embedded
              seasonalCore={hud?.seasonalCore ?? createDefaultSeasonalCore()}
              onBack={() => setActiveTab('loadout')}
            />
          )}

          {currentTab === 'settings' &&
            (hud && onSelectControlMode && onToggleMute && onResetAll ? (
              <SettingsScreen
                embedded
                hud={hud}
                controlMode={hud.controlMode}
                onSelectControlMode={onSelectControlMode}
                muted={muted}
                onToggleMute={onToggleMute}
                onResetAll={onResetAll}
                onBack={() => setActiveTab('loadout')}
              />
            ) : (
              <div className="flex h-full items-center justify-center">
                <button
                  type="button"
                  onClick={onOpenSettings}
                  className="ms-header ui-btn-secondary px-4 py-2 text-xs uppercase"
                >
                  Open Settings
                </button>
              </div>
            ))}
        </div>

        {/* Anchored Terminal Footer: Fixed height so buttons never shift across wrapped lines or narrow viewports */}
        <footer className="flex h-[116px] shrink-0 flex-col justify-between gap-1.5 border-t border-[var(--ui-outline)] bg-[var(--ui-panel-inset)] px-3 py-2 sm:h-[106px] lg:h-[64px] lg:flex-row lg:items-center lg:gap-3 lg:py-1.5">
          <div className="flex h-[58px] min-w-0 flex-1 items-center sm:h-[48px] lg:h-[50px]">
            <p
              aria-live="off"
              className="w-full whitespace-normal break-words font-mono text-[11px] leading-[14px] text-[var(--ui-text-dim)] sm:text-[12px] sm:leading-[16px]"
            >
              <span className="mr-1.5" style={{ color: 'var(--ui-accent)' }} aria-hidden="true">
                &gt;
              </span>
              <span>{visibleLog}</span>
              {!logState.reduced && (
                <span
                  className="ms-terminal-cursor ml-1 inline-block h-[11px] w-[6px] align-[-1px]"
                  style={{ backgroundColor: 'var(--ui-accent)' }}
                  aria-hidden="true"
                />
              )}
            </p>
          </div>

          {(showResumeRun || showDeployButton) && (
            <div className="flex shrink-0 items-center justify-end gap-2.5">
              {hud && !showResumeRun && (
                <span
                  className="hidden h-10 items-center border border-[#0B1020] bg-[#050811] px-2.5 font-mono text-[16px] font-bold leading-none uppercase tracking-wider tabular-nums sm:inline-flex"
                  style={{ color: rewardBonusPct > 0 ? '#f0b429' : '#ece6d4' }}
                  title="Applies to Shards, Rep and XP."
                >
                  Rewards +{rewardBonusPct}%
                </span>
              )}

              {!showResumeRun && showDeployButton && (
                <span
                  className="hidden h-10 items-center gap-1.5 border border-[#0B1020] bg-[#050811] px-2.5 font-mono text-[16px] font-bold leading-none uppercase tabular-nums sm:inline-flex"
                  style={{ color: showLoadoutCost > 0 ? '#f0b429' : '#ece6d4' }}
                  aria-label={`Loadout Cost: ${showLoadoutCost} Shards`}
                >
                  <span>Cost</span>
                  <PixelIcon
                    name="gem"
                    className="h-4 w-4"
                    style={{ color: showLoadoutCost > 0 ? '#f0b429' : '#ece6d4' }}
                  />
                  <span>{showLoadoutCost}</span>
                </span>
              )}

              {showResumeRun ? (
                <button
                  type="button"
                  onClick={onResume}
                  className="ms-header ui-btn flex h-10 min-w-[164px] items-center justify-center gap-2 px-4 text-[16px] font-bold leading-none uppercase tracking-wider"
                >
                  <PixelIcon name="rotate-cw" className="h-4 w-4" />
                  <span>Resume Run</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handlePrimaryDeploy}
                  style={{
                    backgroundColor: '#c9a24a',
                    color: '#0B1020',
                    borderColor: '#3fe0e0',
                    boxShadow:
                      'inset 0 1px 0 #e8c670, inset 0 -1px 0 #8a6d29, 0 0 0 1px #0B1020',
                  }}
                  className="ms-header flex h-10 min-w-[164px] items-center justify-center gap-2 border px-4 text-[16px] font-bold leading-none uppercase tracking-wider transition hover:brightness-110 active:translate-y-[1px]"
                >
                  <PixelIcon name="play" className="h-4 w-4" />
                  <span>Deploy</span>
                  <InputGlyph
                    keyboard="↵"
                    gamepad="A"
                    gamepadConnected={gamepadConnected}
                    size="sm"
                    inverted
                  />
                </button>
              )}
            </div>
          )}
        </footer>
      </section>
      <DeployModeModal
        open={deployModeOpen}
        gameMode={hud?.gameMode ?? 'boss_lair'}
        loadoutCost={showLoadoutCost}
        activeConsumablesCount={deployState?.activeConsumablesCount ?? 0}
        weaponName={deployState?.weaponName ?? null}
        selectedPerk={deployState?.selectedPerk ?? null}
        hasUnlockedPerks={hasUnlockedPerks}
        missingWeapon={missingWeapon}
        missingPerk={missingPerk}
        gamepadConnected={gamepadConnected}
        onGoToSelection={(target) => {
          setDeployModeOpen(false);
          setActiveTab('loadout');
          setCacheTabRequest((prev) => ({
            tab: target,
            seq: (prev?.seq ?? 0) + 1,
          }));
        }}
        onConfirm={handleConfirmDeployMode}
        onCancel={() => setDeployModeOpen(false)}
      />
    </div>
  );
}
