import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import type { LoadoutSelection } from '../game/loadout';
import { getUnlockedStartingPerks } from '../game/loot';
import { createDefaultSeasonalCore, type UpgradeId } from '../game/meta';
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
}

const FACTION_TERMINAL_LOGS: Record<FactionId, readonly [string, string]> = {
  vanguard: [
    'The Thermal Sinks are weeping again. Bring back a clean shard, Conduit.',
    "The AI tried to lock sector seven behind a wall of static. It isn't cruel. It just doesn't want to be left alone with us.",
  ],
  wardens: [
    'Menders say the Crucible is weeping. I say a weeping pipe is free coolant. Grab a bucket and get to work.',
    "Don't look the turrets in the lens, kid. Just crack the housing, yank the core, and be on the tether before the Landlord wakes up.",
  ],
  brokers: [
    "The Menders hear screaming in the static. Listen closer, Conduit. It's learning how to sing.",
    'Every time a sector deletes itself, it remembers a little less of us, and a little more of what it wants to be.',
  ],
};

const LOG_CYCLE_MS = 8000;
const TYPE_INTERVAL_MS = 28;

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
        className="h-9 w-9 object-contain"
        style={{ imageRendering: 'pixelated' }}
      />
    );
  }

  return (
    <canvas
      ref={canvasRef}
      aria-label={`${name} sprite`}
      className="h-9 w-9 object-contain"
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
    return { lineIdx: 0, charCount: reduced ? lines[0].length : 0, reduced };
  });

  // Reset and run terminal typewriter, pausing cleanly when the tab is hidden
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

    if (reduced) {
      setLogState({ lineIdx: 0, charCount: lines[0].length, reduced: true });
      return;
    }

    let lineIdx = 0;
    let charCount = 0;
    let elapsedInCycle = 0;
    let hidden = document.hidden;
    let timerId: number | null = null;

    setLogState({ lineIdx: 0, charCount: 0, reduced: false });

    const tick = () => {
      if (hidden) return;
      const targetLen = lines[lineIdx].length;
      if (charCount < targetLen) {
        charCount += 1;
        setLogState({ lineIdx, charCount, reduced: false });
      }
      elapsedInCycle += TYPE_INTERVAL_MS;
      if (elapsedInCycle >= LOG_CYCLE_MS) {
        elapsedInCycle = 0;
        lineIdx = (lineIdx + 1) % lines.length;
        charCount = 0;
        setLogState({ lineIdx, charCount: 0, reduced: false });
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

  const visibleLog = lines[logState.lineIdx].slice(0, logState.charCount);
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
      onPickWeapon(hud.weaponChoices[0], chosenPerk, {
        insurance: false,
        supplyCache: false,
        emergencyBailout: false,
        reviveToken: false,
      });
      return;
    }
    onStart();
  };

  const showLoadoutCost = deployState?.loadoutCost ?? 0;

  return (
    <div className="safe-top safe-bottom absolute inset-0 z-30 flex items-center justify-center overflow-hidden bg-[var(--ui-bg)] px-3 py-3 font-mono text-[var(--ui-text)] sm:px-6 sm:py-4">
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
        className="ui-panel relative z-10 flex h-[min(92dvh,800px)] w-full max-w-[1120px] flex-col overflow-hidden"
      >
        {/* Top Terminal Bar */}
        <header className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-b-2 border-[var(--ui-outline)] bg-[var(--ui-panel-inset)] px-4 py-2.5">
          {/* Left: Compact Brand Title */}
          <div className="flex min-w-0 items-center gap-3">
            <h1 className="ms-header animate-title-glitch shrink-0 text-[18px] tracking-widest uppercase text-[#ECE6D4] sm:text-[20px]">
              Rampant
            </h1>
            <span className="hidden truncate font-mono text-[12.5px] uppercase tracking-[0.12em] text-[var(--ui-text-dim)] md:inline">
              {lockedTab ? activeTabMeta.label : 'The Crucible'}
            </span>
          </div>

          {/* Center: Horizontal Tab Bar (hidden when lockedTab is passed) */}
          {!lockedTab ? (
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
                      className={`ms-header ui-tab flex h-8 items-center justify-center whitespace-nowrap px-1.5 text-[10.5px] font-bold uppercase tracking-wider sm:px-3.5 sm:text-[12.5px] ${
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
          ) : (
            <div className="order-2 flex items-center gap-2">
              <span className="ms-header text-sm uppercase tracking-wider text-[var(--ui-text)]">
                {activeTabMeta.label}
              </span>
            </div>
          )}

          {/* Right: Shards + optional Close when lockedTab is set */}
          <div className="order-2 flex shrink-0 items-center gap-3 sm:order-3">
            <div
              className="flex items-center gap-1.5 font-mono text-[12.5px] font-bold tabular-nums text-[var(--ui-text)]"
              aria-label={`Banked Shards: ${bankedShards}`}
            >
              <PixelIcon name="gem" className="h-3.5 w-3.5" style={{ color: 'var(--ui-accent)' }} />
              <span>{bankedShards}</span>
            </div>

            {lockedTab && onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close terminal"
                className="ms-header ui-btn-secondary flex h-8 items-center gap-1.5 px-2.5 text-[12px] font-bold uppercase"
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
          className="min-h-0 flex-1 overflow-hidden p-3.5 sm:p-4"
        >
          {currentTab === 'loadout' && (
            <div className="flex h-full min-h-0 flex-col gap-3">
              {/* Saved Run Resume Strip (Tether Portal only) */}
              {showResumeRun && savedRunSummary && (
                <div className="ui-panel-inner flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-[var(--ui-warn)] bg-[var(--ui-warn-bg)] px-3.5 py-2.5">
                  <div className="min-w-0">
                    <div className="font-mono text-[13px] font-bold uppercase tracking-wider text-[var(--ui-warn)]">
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
                      className="ms-header ui-btn flex h-9 items-center gap-1.5 px-4 text-[13px] font-bold uppercase tracking-wider"
                    >
                      <PixelIcon name="rotate-cw" className="h-3.5 w-3.5" />
                      Resume
                    </button>
                    <button
                      type="button"
                      onClick={onAbandon}
                      className="ms-header ui-btn-danger flex h-9 items-center gap-1.5 px-3 text-[12.5px] font-bold uppercase tracking-wider"
                    >
                      <PixelIcon name="trash" className="h-3.5 w-3.5" />
                      Abandon
                    </button>
                  </div>
                </div>
              )}

              {/* Desktop Split: Left Class Selector | Right Embedded Weapon Cache */}
              <div className="flex min-h-0 flex-1 flex-col gap-3 md:flex-row md:gap-4">
                {/* Class column */}
                <aside
                  aria-label="Class selector"
                  className="flex shrink-0 flex-col gap-2 md:w-[300px] md:border-r-2 md:border-[var(--ui-outline)] md:pr-4"
                >
                  <div className="flex items-center justify-between font-mono text-[13px] uppercase tracking-[0.12em] text-[var(--ui-text-dim)]">
                    <span>Operative Class</span>
                    <span style={{ color: 'var(--ui-accent)' }}>
                      {CLASS_CARD_DEFS.find((c) => c.id === classId)?.subtitle}
                    </span>
                  </div>

                  <div className="-mx-2 grid grid-cols-1 gap-2 px-2 py-2 sm:grid-cols-3 md:grid-cols-1 md:overflow-y-auto">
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
                          className={`ui-card flex items-start gap-2.5 p-2.5 text-left ${
                            isSelected ? 'ui-card-selected' : ''
                          }`}
                        >
                          <div
                            className="ui-panel-inner flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden border bg-[var(--ui-bg)]"
                            style={{
                              borderColor: isSelected ? 'var(--ui-accent)' : 'var(--ui-panel-edge)',
                            }}
                          >
                            {portraitFailed ? (
                              <PixelIcon
                                name={
                                  cls.id === 'firewall'
                                    ? 'shield'
                                    : cls.id === 'glitch'
                                    ? 'swords'
                                    : 'zap'
                                }
                                className="h-4.5 w-4.5"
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

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <span className="truncate font-mono text-[13.5px] font-bold text-[var(--ui-text)]">
                                {cls.name}
                              </span>
                              <div className="flex shrink-0 items-center gap-1">
                                {isMastered && (
                                  <span
                                    title={`Mastered: ${mastery.bonusLabel} (All Classes)`}
                                    className="ui-tag px-1 py-0.25 font-mono text-[9.5px] font-bold uppercase tracking-wider"
                                    style={{
                                      borderColor: mastery.color,
                                      color: mastery.color,
                                      backgroundColor: 'var(--ui-bg)',
                                    }}
                                  >
                                    ★
                                  </span>
                                )}
                                {isSelected && (
                                  <PixelIcon
                                    name="check"
                                    className="h-3.5 w-3.5 shrink-0"
                                    style={{ color: 'var(--ui-accent)' }}
                                  />
                                )}
                              </div>
                            </div>
                            <div
                              className="font-mono text-[12px]"
                              style={{ color: isSelected ? 'var(--ui-accent)' : 'var(--ui-text-dim)' }}
                            >
                              {cls.subtitle}
                            </div>
                            <p className="mt-1 hidden font-mono text-[12px] leading-snug text-[var(--ui-text-dim)] md:line-clamp-2">
                              {cls.description}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </aside>

                {/* Weapon Cache column */}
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
                    />
                  ) : (
                    <div className="ui-panel-inner flex h-full items-center justify-center p-6 text-center font-mono text-[14px] text-[var(--ui-text-dim)]">
                      Press Deploy to open the Weapon Cache and launch your run.
                    </div>
                  )}
                </div>
              </div>

              {/* Compact Difficulty Tier (1 / 2 / 3) + Protocol Toggle Strip right above Deploy */}
              {hud && !showResumeRun && (
                <div
                  aria-label="Run difficulty and protocols"
                  className="ui-panel-inner flex shrink-0 flex-wrap items-center justify-between gap-2 px-3 py-1.5"
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--ui-text-dim)]">
                      Tier
                    </span>
                    {([1, 2, 3] as const).map((tier) => {
                      const meta = DIFFICULTY_TIER_META[tier];
                      const highest = hud.highestDifficultyUnlocked ?? 1;
                      const unlocked = tier <= highest;
                      const selected = (hud.selectedDifficultyTier ?? 1) === tier;
                      return (
                        <button
                          key={tier}
                          type="button"
                          disabled={!unlocked || !onSelectDifficultyTier}
                          aria-pressed={selected}
                          onClick={() => unlocked && onSelectDifficultyTier?.(tier)}
                          title={
                            unlocked
                              ? `${meta.name} (${meta.bonusLabel} Shards/Rep/XP): ${meta.summary}`
                              : `Locked — ${meta.unlockCondition}`
                          }
                          className={`flex h-7 items-center gap-1.5 border px-2 font-mono text-[11px] font-bold uppercase tracking-wide transition ${
                            selected
                              ? 'border-[var(--ui-accent)] bg-[var(--ui-bg)] text-[var(--ui-accent)]'
                              : unlocked
                              ? 'border-[var(--ui-outline)] bg-[var(--ui-bg)] text-[var(--ui-text)] hover:border-[var(--ui-accent)]'
                              : 'cursor-not-allowed border-[var(--ui-outline)] bg-[var(--ui-bg)] text-[var(--ui-text-dim)] opacity-50'
                          }`}
                        >
                          <span>{meta.shortLabel}</span>
                          <span className="text-[10px] font-normal text-[var(--ui-text-dim)]">
                            {unlocked ? meta.bonusLabel : meta.unlockCondition}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--ui-text-dim)]">
                      Protocols
                    </span>
                    {LAIR_MODIFIER_DEFS.map((mod) => {
                      const active = (hud.selectedLairModifiers ?? []).includes(mod.id);
                      return (
                        <button
                          key={mod.id}
                          type="button"
                          disabled={!onToggleLairModifier}
                          aria-pressed={active}
                          onClick={() => onToggleLairModifier?.(mod.id)}
                          title={`${mod.name} (${mod.bonusLabel} Shards/Rep): ${mod.description}`}
                          className={`flex h-7 items-center gap-1 border px-2 font-mono text-[11px] font-bold uppercase tracking-wide transition ${
                            active
                              ? 'border-[var(--ui-warn)] bg-[var(--ui-warn-bg)] text-[var(--ui-warn)]'
                              : 'border-[var(--ui-outline)] bg-[var(--ui-bg)] text-[var(--ui-text-dim)] hover:border-[var(--ui-text)] hover:text-[var(--ui-text)]'
                          }`}
                        >
                          <span>{mod.shortLabel}</span>
                          <span className="text-[10px] opacity-85">{mod.bonusLabel}</span>
                        </button>
                      );
                    })}
                    {(() => {
                      const tierMult =
                        DIFFICULTY_TIER_META[hud.selectedDifficultyTier ?? 1].rewardMult;
                      const modBonus = (hud.selectedLairModifiers?.length ?? 0) * 0.1;
                      const totalMult = Math.round((tierMult + modBonus) * 100) / 100;
                      if (totalMult <= 1) return null;
                      return (
                        <span
                          className="ui-tag px-1.5 py-0.5 font-mono text-[10.5px] font-bold tabular-nums"
                          style={{
                            borderColor: 'var(--ui-accent)',
                            color: 'var(--ui-accent)',
                            backgroundColor: 'var(--ui-bg)',
                          }}
                          title="Active exfil Shards & Rep multiplier"
                        >
                          {totalMult.toFixed(2).replace(/\.00$/, '')}x
                        </span>
                      );
                    })()}
                  </div>
                </div>
              )}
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

        {/* Anchored Terminal Footer: Lore Log + Primary DEPLOY Action */}
        <footer className="flex shrink-0 items-center justify-between gap-4 border-t-2 border-[var(--ui-outline)] bg-[var(--ui-panel-inset)] px-4 py-2.5">
          <p
            aria-live="off"
            className="min-w-0 flex-1 truncate font-mono text-[13px] text-[var(--ui-text-dim)]"
          >
            <span className="mr-1.5" style={{ color: 'var(--ui-accent)' }} aria-hidden="true">
              &gt;
            </span>
            <span>{visibleLog}</span>
            {!logState.reduced && (
              <span
                className="ms-terminal-cursor ml-0.5 inline-block h-[10px] w-[5px] align-[-1px]"
                style={{ backgroundColor: 'var(--ui-accent)' }}
                aria-hidden="true"
              />
            )}
          </p>

          {(showResumeRun || showDeployButton) && (
            <div className="flex shrink-0 items-center gap-2.5">
              {showResumeRun ? (
                <button
                  type="button"
                  onClick={onResume}
                  className="ms-header ui-btn flex h-10 min-w-[164px] items-center justify-center gap-2 px-5 text-[13px] font-bold uppercase tracking-wider"
                >
                  <PixelIcon name="rotate-cw" className="h-4 w-4" />
                  <span>Resume Run</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handlePrimaryDeploy}
                  className="ms-header ui-btn flex h-10 min-w-[164px] items-center justify-center gap-2 px-5 text-[13px] font-bold uppercase tracking-wider"
                >
                  <PixelIcon name="play" className="h-4 w-4" />
                  <span>Deploy</span>
                  {showLoadoutCost > 0 && (
                    <span className="ui-tag ml-0.5 inline-flex items-center gap-1 bg-[var(--ui-bg)] px-1.5 py-0.5 font-mono text-[12.5px] font-bold tabular-nums text-[var(--ui-text)]">
                      <PixelIcon name="gem" className="h-3 w-3" />
                      {showLoadoutCost}
                    </span>
                  )}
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
