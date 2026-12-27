import { useCallback, useEffect, useRef, useState } from 'react';
import compilerPixelSpriteUrl from '../assets/images/compiler_px_front_rifle.png';
import conduitPixelSpriteUrl from '../assets/images/conduit_px_front_rifle.png';
import type { ClassId } from '../game/classes';
import { CLASS_CARD_DEFS, CLASS_MASTERY_DEFS, CLASS_MASTERY_ORDER } from '../game/classes';
import type { FactionId } from '../game/factions';
import { getFirewallPortraitUrl } from '../game/firewallSprites';
import { getGlitchPortraitUrl } from '../game/glitchSprites';
import type { LoadoutSelection } from '../game/loadout';
import type { UpgradeId } from '../game/meta';
import {
  ControlMode,
  EquippedWeapon,
  GameMode,
  HudSnapshot,
  isBossRoomNumber,
  LootCard,
  ROUNDS_PER_ACT,
  SavedRunSummary,
} from '../game/types';
import { CollectionScreen } from './CollectionScreen';
import { DeployModeModal } from './DeployModeModal';
import { FactionsScreen } from './FactionsScreen';
import { PixelIcon } from './PixelIcon';
import { SettingsScreen } from './SettingsScreen';
import { TitleHubScene } from './TitleHubScene';
import { UpgradeScreen } from './UpgradeScreen';
import { WeaponCacheDeployState, WeaponCacheScreen } from './WeaponCacheScreen';

export type TerminalTab = 'loadout' | 'perks' | 'upgrades' | 'factions' | 'settings';

const TERMINAL_TABS: ReadonlyArray<{ id: TerminalTab; label: string }> = [
  { id: 'loadout', label: 'Loadout' },
  { id: 'perks', label: 'Perks' },
  { id: 'upgrades', label: 'Upgrades' },
  { id: 'factions', label: 'Factions' },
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
}: TitleOverlayProps) {
  const [activeTab, setActiveTab] = useState<TerminalTab>(lockedTab ?? 'loadout');
  const [failedPortraits, setFailedPortraits] = useState<Partial<Record<ClassId, boolean>>>({});
  const [deployState, setDeployState] = useState<WeaponCacheDeployState | null>(null);
  const [deployModeOpen, setDeployModeOpen] = useState(false);
  const hubAnchorRef = useRef<HTMLDivElement | null>(null);

  const currentTab: TerminalTab = lockedTab ?? activeTab;
  const gamepadConnected = hud?.gamepadConnected ?? false;

  // Keep local tab aligned whenever lockedTab changes
  useEffect(() => {
    if (lockedTab) {
      setActiveTab(lockedTab);
    }
  }, [lockedTab]);

  // Q / E keyboard tab cycling (and Esc when lockedTab is active)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (deployModeOpen) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      if (lockedTab) {
        const lower = e.key.toLowerCase();
        if ((e.key === 'Escape' || (!e.repeat && lower === 'e')) && onClose) {
          e.preventDefault();
          onClose();
        }
        return;
      }

      const key = e.key.toLowerCase();
      if (key === 'q' || key === 'e') {
        e.preventDefault();
        setActiveTab((prev) => {
          const idx = TERMINAL_TABS.findIndex((t) => t.id === prev);
          const safeIdx = idx >= 0 ? idx : 0;
          const step = key === 'e' ? 1 : -1;
          return TERMINAL_TABS[(safeIdx + step + TERMINAL_TABS.length) % TERMINAL_TABS.length].id;
        });
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lockedTab, onClose, deployModeOpen]);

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

  const handlePrimaryDeploy = () => {
    setDeployModeOpen(true);
  };

  const handleConfirmDeployMode = (mode: GameMode) => {
    setDeployModeOpen(false);
    onSelectGameMode?.(mode);
    if (deployState && deployState.canDeploy && onPickWeapon) {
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
      onPickWeapon(hud.weaponChoices[0], null, {
        insurance: false,
        supplyCache: false,
        emergencyBailout: false,
        reviveToken: false,
      });
      return;
    }
    onStart();
  };

  const canLaunch =
    Boolean(onPickWeapon) &&
    ((deployState?.canDeploy ?? false) || (hud?.weaponChoices.length ?? 0) > 0);
  const showLoadoutCost = deployState?.loadoutCost ?? 0;

  return (
    <div className="safe-top safe-bottom absolute inset-0 z-30 flex items-center justify-center overflow-hidden bg-[#070a12] px-3 py-3 font-mono text-[#ECE6D4] sm:px-6 sm:py-4">
      {/* Live Hub background scene */}
      <TitleHubScene
        factionId={factionId}
        classId={hubClassId}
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
        className="pointer-events-none absolute inset-0 z-[1] bg-[#050811]/62 backdrop-blur-[1.5px]"
      />

      {/* Uniform centered desktop terminal frame */}
      <section
        aria-label="Crucible Terminal"
        className="px-panel relative z-10 flex h-[min(92dvh,800px)] w-full max-w-[1120px] flex-col overflow-hidden rounded-none border-2 border-neutral-700 bg-[#0b101a]/92 shadow-[0_24px_80px_rgba(0,0,0,0.75)]"
      >
        {/* Top Terminal Bar */}
        <header className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-b-2 border-neutral-800 bg-[#070b14]/95 px-4 py-2.5">
          {/* Left: Compact Brand Title */}
          <div className="flex min-w-0 items-center gap-3">
            <h1 className="ms-header animate-title-glitch shrink-0 text-[18px] tracking-widest uppercase text-[#ECE6D4] sm:text-[20px]">
              Rampant
            </h1>
            <span className="hidden truncate font-mono text-[12.5px] uppercase tracking-[0.12em] text-neutral-400 md:inline">
              {lockedTab ? activeTabMeta.label : 'The Crucible'}
            </span>
          </div>

          {/* Center: Horizontal Tab Bar (hidden when lockedTab is passed) */}
          {!lockedTab ? (
            <nav
              aria-label="Terminal sections"
              className="order-3 flex w-full items-center justify-center gap-1 sm:order-2 sm:w-auto"
            >
              <span
                aria-hidden="true"
                className="px-tag mr-1 hidden rounded-none border border-neutral-700 bg-[#090d16] px-1.5 py-0.5 font-mono text-[11.5px] font-bold text-neutral-400 lg:inline-block"
              >
                {gamepadConnected ? 'LB' : 'Q'}
              </span>

              <div
                role="tablist"
                aria-label="Main terminal tabs"
                className="grid flex-1 grid-cols-5 gap-1 border border-neutral-800 bg-[#050811] p-0.5 sm:flex sm:flex-none"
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
                      style={
                        isActive
                          ? { borderColor: 'var(--fx-primary)', color: '#ECE6D4' }
                          : undefined
                      }
                      className={`ms-header px-btn flex h-8 items-center justify-center whitespace-nowrap rounded-none border px-2.5 text-[12px] font-bold uppercase tracking-wider transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--fx-primary)] sm:px-3.5 sm:text-[12.5px] ${
                        isActive
                          ? 'bg-[#11192a]'
                          : 'border-transparent bg-transparent text-neutral-400 hover:border-neutral-700 hover:text-[#ECE6D4]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <span
                aria-hidden="true"
                className="px-tag ml-1 hidden rounded-none border border-neutral-700 bg-[#090d16] px-1.5 py-0.5 font-mono text-[11.5px] font-bold text-neutral-400 lg:inline-block"
              >
                {gamepadConnected ? 'RB' : 'E'}
              </span>
            </nav>
          ) : (
            <div className="order-2 flex items-center gap-2">
              <span className="ms-header text-sm uppercase tracking-wider text-[#ECE6D4]">
                {activeTabMeta.label}
              </span>
            </div>
          )}

          {/* Right: Shards + optional Close when lockedTab is set */}
          <div className="order-2 flex shrink-0 items-center gap-3 sm:order-3">
            <div
              className="flex items-center gap-1.5 font-mono text-[12.5px] font-bold tabular-nums text-[#ECE6D4]"
              aria-label={`Banked Shards: ${bankedShards}`}
            >
              <PixelIcon name="gem" className="h-3.5 w-3.5" style={{ color: 'var(--fx-primary)' }} />
              <span>{bankedShards}</span>
            </div>

            {lockedTab && onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close terminal"
                className="ms-header px-btn flex h-8 items-center gap-1.5 rounded-none border border-neutral-600 bg-[#090d16] px-2.5 text-[12px] font-bold uppercase text-neutral-200 transition hover:border-neutral-400 hover:text-[#ECE6D4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--fx-primary)]"
              >
                <span>Close</span>
                <span className="font-mono text-[11px] text-neutral-400">
                  {gamepadConnected ? 'B' : 'ESC'}
                </span>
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
                <div className="px-panel-inner flex shrink-0 flex-wrap items-center justify-between gap-2.5 rounded-none border border-amber-500/60 bg-[#121622]/90 px-3.5 py-2.5">
                  <div className="min-w-0">
                    <div className="font-mono text-[13px] font-bold uppercase tracking-wider text-amber-300">
                      Active Run Suspended
                    </div>
                    <div className="mt-0.5 truncate font-mono text-[14px] text-neutral-200">
                      {stageLabel} · {savedRunSummary.shards} Shards · {savedRunSummary.perkCount}{' '}
                      {savedRunSummary.perkCount === 1 ? 'perk' : 'perks'}
                      {savedRunSummary.contractTitle ? ` · ${savedRunSummary.contractTitle}` : ''}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={onResume}
                      className="ms-header ms-btn-hub-primary flex h-9 items-center gap-1.5 rounded-none px-4 text-[13px] font-bold uppercase tracking-wider text-[#06090f] transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ECE6D4]"
                    >
                      <PixelIcon name="rotate-cw" className="h-3.5 w-3.5" />
                      Resume
                    </button>
                    <button
                      type="button"
                      onClick={onAbandon}
                      className="ms-header px-btn flex h-9 items-center gap-1.5 rounded-none border border-neutral-600 bg-[#090d16] px-3 text-[12.5px] font-bold uppercase tracking-wider text-neutral-300 transition hover:border-red-400 hover:text-red-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--fx-primary)]"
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
                  className="flex shrink-0 flex-col gap-2 md:w-[300px] md:border-r-2 md:border-neutral-800/90 md:pr-4"
                >
                  <div className="flex items-center justify-between font-mono text-[13px] uppercase tracking-[0.12em] text-neutral-400">
                    <span>Operative Class</span>
                    <span style={{ color: 'var(--fx-primary)' }}>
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
                          style={isSelected ? { borderColor: 'var(--fx-primary)' } : undefined}
                          className={`px-card flex items-start gap-2.5 rounded-none border-2 p-2.5 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--fx-primary)] ${
                            cls.locked
                              ? 'cursor-not-allowed border-neutral-900 bg-[#06090f] opacity-50'
                              : isSelected
                              ? 'bg-[#101829] text-[#ECE6D4]'
                              : 'border-neutral-800 bg-[#080c15] text-neutral-400 hover:border-neutral-600 hover:text-[#ECE6D4]'
                          }`}
                        >
                          <div
                            className="px-slot flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-none border bg-[#060910]"
                            style={{
                              borderColor: isSelected ? 'var(--fx-primary)' : 'rgb(64,64,64)',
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
                                style={{ color: isSelected ? 'var(--fx-primary)' : undefined }}
                              />
                            ) : (
                              <img
                                src={getClassPortraitUrl(cls.id)}
                                alt={`${cls.name} sprite`}
                                onError={() =>
                                  setFailedPortraits((prev) => ({ ...prev, [cls.id]: true }))
                                }
                                className="h-9 w-9 object-contain"
                                style={{ imageRendering: 'pixelated' }}
                              />
                            )}
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <span className="truncate font-mono text-[13.5px] font-bold text-[#ECE6D4]">
                                {cls.name}
                              </span>
                              <div className="flex shrink-0 items-center gap-1">
                                {isMastered && (
                                  <span
                                    title={`Mastered: ${mastery.bonusLabel} (All Classes)`}
                                    className="px-tag rounded-none border px-1 py-0.25 font-mono text-[9.5px] font-bold uppercase tracking-wider"
                                    style={{
                                      borderColor: mastery.color,
                                      color: mastery.color,
                                      backgroundColor: 'rgba(6, 9, 16, 0.9)',
                                    }}
                                  >
                                    ★
                                  </span>
                                )}
                                {isSelected && (
                                  <PixelIcon
                                    name="check"
                                    className="h-3.5 w-3.5 shrink-0"
                                    style={{ color: 'var(--fx-primary)' }}
                                  />
                                )}
                              </div>
                            </div>
                            <div
                              className="font-mono text-[12px]"
                              style={{ color: isSelected ? 'var(--fx-primary)' : '#a3a3a3' }}
                            >
                              {cls.subtitle}
                            </div>
                            <p className="mt-1 hidden font-mono text-[12px] leading-snug text-neutral-400 md:line-clamp-2">
                              {cls.description}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Roster Mastery Account-Wide Bonuses */}
                  <div className="px-panel-inner shrink-0 rounded-none border border-neutral-800 bg-[#070a12] px-2.5 py-2">
                    <div className="mb-1.5 flex items-center justify-between font-mono text-[11px] font-bold uppercase tracking-wider">
                      <span className="text-neutral-300">Roster Mastery</span>
                      <span className="tabular-nums text-amber-300">
                        {CLASS_MASTERY_ORDER.filter((cid) => hud?.masteredClasses?.includes(cid)).length}/
                        {CLASS_MASTERY_ORDER.length}
                      </span>
                    </div>
                    <div className="flex flex-col gap-1">
                      {CLASS_MASTERY_ORDER.map((cid) => {
                        const def = CLASS_MASTERY_DEFS[cid];
                        const active = hud?.masteredClasses?.includes(cid) ?? false;
                        return (
                          <div
                            key={cid}
                            title={
                              active
                                ? `${def.name} Mastered · Active on ALL classes: ${def.bonusLabel}`
                                : `Clear Lair 3 with ${def.name} to unlock ${def.bonusLabel} for ALL classes`
                            }
                            className="flex items-center justify-between gap-2 rounded-none border px-2 py-1 font-mono text-[11px]"
                            style={{
                              borderColor: active ? def.color : 'rgba(64,64,64,0.45)',
                              backgroundColor: active ? 'rgba(15, 23, 42, 0.85)' : '#06090f',
                              color: active ? '#ECE6D4' : '#737373',
                            }}
                          >
                            <span className="truncate font-bold">
                              {active ? '★ ' : ''}
                              {def.name.replace('The ', '')}
                            </span>
                            <span
                              className="shrink-0 font-bold tabular-nums"
                              style={{ color: active ? def.color : '#525252' }}
                            >
                              {def.shortBonus}
                            </span>
                          </div>
                        );
                      })}
                    </div>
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
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center border border-neutral-800 bg-[#070a12] p-6 text-center font-mono text-[14px] text-neutral-400">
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
              />
            ) : (
              <div className="flex h-full items-center justify-center">
                <button
                  type="button"
                  onClick={onOpenUpgrades}
                  className="ms-header px-btn border-2 border-neutral-600 px-4 py-2 text-xs uppercase"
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
                  className="ms-header px-btn border-2 border-neutral-600 px-4 py-2 text-xs uppercase"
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
                  className="ms-header px-btn border-2 border-neutral-600 px-4 py-2 text-xs uppercase"
                >
                  Open Factions
                </button>
              </div>
            ))}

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
                  className="ms-header px-btn border-2 border-neutral-600 px-4 py-2 text-xs uppercase"
                >
                  Open Settings
                </button>
              </div>
            ))}
        </div>

        {/* Anchored Terminal Footer: Lore Log + Primary DEPLOY Action */}
        <footer className="flex shrink-0 items-center justify-between gap-4 border-t-2 border-neutral-800 bg-[#070b14]/95 px-4 py-2.5">
          <p
            aria-live="off"
            className="min-w-0 flex-1 truncate font-mono text-[13px] text-neutral-400"
          >
            <span className="mr-1.5" style={{ color: 'var(--fx-primary)' }} aria-hidden="true">
              &gt;
            </span>
            <span>{visibleLog}</span>
            {!logState.reduced && (
              <span
                className="ms-terminal-cursor ml-0.5 inline-block h-[10px] w-[5px] align-[-1px]"
                style={{ backgroundColor: 'var(--fx-primary)' }}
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
                  className="ms-header ms-btn-hub-primary flex h-10 min-w-[164px] items-center justify-center gap-2 rounded-none px-5 text-[13px] font-bold uppercase tracking-wider text-[#06090f] transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ECE6D4]"
                >
                  <PixelIcon name="rotate-cw" className="h-4 w-4" />
                  <span>Resume Run</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handlePrimaryDeploy}
                  disabled={Boolean(onPickWeapon) && !canLaunch}
                  className={`ms-header ms-btn-hub-primary flex h-10 min-w-[164px] items-center justify-center gap-2 rounded-none px-5 text-[13px] font-bold uppercase tracking-wider text-[#06090f] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ECE6D4] ${
                    Boolean(onPickWeapon) && !canLaunch
                      ? 'cursor-not-allowed opacity-50'
                      : 'hover:brightness-110'
                  }`}
                >
                  <PixelIcon name="play" className="h-4 w-4" />
                  <span>Deploy</span>
                  {showLoadoutCost > 0 && (
                    <span className="ml-0.5 inline-flex items-center gap-1 rounded-none bg-black/20 px-1.5 py-0.5 font-mono text-[12.5px] font-bold tabular-nums">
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
        loadoutCost={showLoadoutCost}
        onConfirm={handleConfirmDeployMode}
        onCancel={() => setDeployModeOpen(false)}
      />
    </div>
  );
}
