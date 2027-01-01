import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import type { ClassId } from '../game/classes';
import {
  FACTION_CONTRACT_DEFS,
  FACTION_DEFS,
  FactionId,
  FactionRepMap,
  getFactionRank,
} from '../game/factions';
import {
  createEmptyLoadout,
  getLoadoutCost,
  LOADOUT_DEFS,
  LoadoutId,
  LoadoutSelection,
  resolveAffordableLoadout,
} from '../game/loadout';
import { getUnlockedStartingPerks } from '../game/loot';
import {
  getTierProgressView,
  PERK_TIER_ORDER,
  PerkProgressRecord,
  PROGRESSION_XP_CURVE,
  rarityToPerkTier,
  tierToRarity,
} from '../game/perkLevels';
import { EquippedWeapon, GameMode, LootCard } from '../game/types';
import {
  getWeaponMaxRange,
  getWeaponMutatorInfo,
  WEAPON_REROLL_COST,
} from '../game/weapons';
import { DeployModeModal } from './DeployModeModal';
import { InputGlyph } from './InputGlyph';
import { PerkCategoryIcon } from './PerkCategoryIcon';
import { PerkClassBadge } from './PerkClassBadge';
import { PixelIcon } from './PixelIcon';
import { ProgressDots } from './ProgressDots';
import { WeaponArt } from './WeaponArt';

export interface WeaponCacheDeployState {
  canDeploy: boolean;
  hasWeapon: boolean;
  weaponName: string | null;
  weaponRarityLabel: string | null;
  weaponRarityColor: string | null;
  hasUnlockedStartingPerks: boolean;
  hasStartingPerk: boolean;
  selectedPerk: LootCard | null;
  loadoutCost: number;
  activeConsumablesCount: number;
  activeConsumableNames: string[];
  deploy: () => void;
}

interface WeaponCacheScreenProps {
  bankedShards: number;
  unlockedPerkKeys: readonly string[];
  perkProgress: Record<string, PerkProgressRecord>;
  weaponProgress?: Record<string, PerkProgressRecord>;
  selectedFactionId: FactionId;
  classId?: ClassId;
  factionRep: FactionRepMap;
  choices: EquippedWeapon[];
  gameMode: GameMode;
  onSelectFaction: (id: FactionId) => void;
  onSelectGameMode: (mode: GameMode) => void;
  onPick: (
    weapon: EquippedWeapon,
    startingPerk: LootCard | null,
    loadout: LoadoutSelection
  ) => void;
  onReroll: () => void;
  onBack: () => void;
  gamepadConnected?: boolean;
  embedded?: boolean;
  hideDeployButton?: boolean;
  showTabKeycaps?: boolean;
  requestedTab?: { tab: CacheTab; seq: number } | null;
  selectedPerkId?: string | null;
  onSelectPerkId?: (id: string | null) => void;
  selectedStartingPerkByClass?: Partial<Record<ClassId, string | null>>;
  onSelectStartingPerk?: (classId: ClassId, perkId: string | null) => void;
  onDeployStateChange?: (state: WeaponCacheDeployState) => void;
  /** Optional future hook for picking a specific contract; intentionally unused while rollRunContract decides at deploy. */
  onPickContract?: (contractIndex: number) => void;
}

export type CacheTab = 'weapon' | 'gear' | 'supply';

const CACHE_SCOPE_VARS: CSSProperties = {
  '--fx-primary': '#3fe0e0',
  '--fx-secondary': '#c9a24a',
  '--fx-tertiary': '#ece6d4',
  '--fx-panel': 'rgba(8, 13, 24, 0.96)',
  '--fx-panel-soft': 'rgba(13, 20, 34, 0.92)',
  '--fx-border': '#2c384e',
  '--fx-btn-bg': '#164e54',
  '--fx-btn-border': '#c9a24a',
  '--fx-btn-text': '#ece6d4',
  '--ui-accent': '#3fe0e0',
  '--ui-panel': 'rgba(8, 13, 24, 0.96)',
  '--ui-panel-soft': 'rgba(13, 20, 34, 0.92)',
  '--ui-panel-inset': '#070b14',
  '--ui-text': '#ece6d4',
  '--ui-text-dim': '#a9b8d0',
  '--ui-text-faint': '#a9b8d0',
  '--ui-locked-text': '#94a3b8',
} as CSSProperties;

function LoadoutIcon({ id, active }: { id: LoadoutId; active: boolean }) {
  const cls = `h-4 w-4 shrink-0 ${active ? 'text-[var(--ui-accent)]' : 'text-[var(--ui-text-dim)]'}`;
  switch (id) {
    case 'insurance':
      return <PixelIcon name="shield-check" className={cls} />;
    case 'supplyCache':
      return <PixelIcon name="package" className={cls} />;
    case 'emergencyBailout':
      return <PixelIcon name="logout" className={cls} />;
    case 'reviveToken':
      return <PixelIcon name="heart-pulse" className={cls} />;
  }
}

function SmallFactionIcon({ id }: { id: FactionId }) {
  const props = {
    className: 'h-3.5 w-3.5',
    style: { color: '#c9a24a' },
  };
  switch (id) {
    case 'vanguard':
      return <PixelIcon name="swords" {...props} />;
    case 'wardens':
      return <PixelIcon name="shield" {...props} />;
    case 'brokers':
      return <PixelIcon name="coins" {...props} />;
  }
}

export function WeaponCacheScreen({
  bankedShards,
  unlockedPerkKeys,
  perkProgress,
  weaponProgress,
  selectedFactionId,
  classId = 'conduit',
  factionRep,
  choices,
  gameMode = 'boss_lair',
  onSelectFaction,
  onSelectGameMode,
  onPick,
  onReroll,
  onBack,
  gamepadConnected = false,
  embedded = false,
  hideDeployButton = false,
  showTabKeycaps = !embedded,
  requestedTab = null,
  selectedPerkId,
  onSelectPerkId,
  selectedStartingPerkByClass,
  onSelectStartingPerk,
  onDeployStateChange,
  onPickContract: _onPickContract,
}: WeaponCacheScreenProps) {
  void _onPickContract;
  const canReroll = bankedShards >= WEAPON_REROLL_COST;
  const startingPerkOptions = useMemo(
    () => getUnlockedStartingPerks(unlockedPerkKeys, perkProgress, classId),
    [unlockedPerkKeys, perkProgress, classId]
  );

  const [activeTab, setActiveTab] = useState<CacheTab>(requestedTab?.tab ?? 'weapon');
  const [selectedWeaponIndex, setSelectedWeaponIndex] = useState(0);
  const [internalPerkId, setInternalPerkId] = useState<string | null>(
    () => selectedStartingPerkByClass?.[classId] ?? null
  );
  const activePerkId = selectedPerkId !== undefined ? selectedPerkId : internalPerkId;
  const updateSelectedPerkId = (updater: string | null | ((prev: string | null) => string | null)) => {
    const next = typeof updater === 'function' ? updater(activePerkId) : updater;
    if (onSelectPerkId) {
      onSelectPerkId(next);
    } else {
      setInternalPerkId(next);
    }
    onSelectStartingPerk?.(classId, next);
  };
  const [loadout, setLoadout] = useState<LoadoutSelection>(() => createEmptyLoadout());
  const [modeModalOpen, setModeModalOpen] = useState(false);
  const [contractsOpen, setContractsOpen] = useState(false);
  const [focusPerkTrigger, setFocusPerkTrigger] = useState(0);
  const scrollBodyRef = useRef<HTMLDivElement | null>(null);
  const contractDropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!contractsOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (
        contractDropdownRef.current &&
        e.target instanceof Node &&
        !contractDropdownRef.current.contains(e.target)
      ) {
        setContractsOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setContractsOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [contractsOpen]);

  // Maintain or restore starting perk for this operative class across runs
  useEffect(() => {
    const savedPerkId = selectedStartingPerkByClass?.[classId] ?? null;
    const isCurrentValid = activePerkId && startingPerkOptions.some((c) => c.id === activePerkId);
    if (!isCurrentValid) {
      const isSavedValid = savedPerkId && startingPerkOptions.some((c) => c.id === savedPerkId);
      const nextId = isSavedValid ? savedPerkId : null;
      if (nextId !== activePerkId) {
        updateSelectedPerkId(nextId);
      }
    }
  }, [startingPerkOptions, classId, selectedStartingPerkByClass]);

  // Clamp selectedWeaponIndex safely if choices length changes on reroll or faction change
  useEffect(() => {
    setSelectedWeaponIndex((prev) =>
      choices.length === 0 ? 0 : Math.min(prev, choices.length - 1)
    );
  }, [choices]);

  const safeWeaponIndex =
    choices.length > 0 ? Math.min(selectedWeaponIndex, choices.length - 1) : 0;
  const selectedWeapon = choices[safeWeaponIndex] ?? null;

  const selectedPerk =
    startingPerkOptions.find((card) => card.id === activePerkId) ?? null;

  const loadoutCost = getLoadoutCost(loadout);
  const activeConsumableCount = Object.values(loadout).filter(Boolean).length;

  // If a paid weapon reroll reduces bankedShards below the toggled loadout cost, auto-trim selection
  useEffect(() => {
    if (loadoutCost > bankedShards) {
      setLoadout((prev) => resolveAffordableLoadout(prev, bankedShards).selection);
    }
  }, [bankedShards, loadoutCost]);

  const toggleLoadout = (id: LoadoutId, cost: number) => {
    setLoadout((prev) => {
      if (prev[id]) {
        return { ...prev, [id]: false };
      }
      if (getLoadoutCost(prev) + cost > bankedShards) {
        return prev;
      }
      return { ...prev, [id]: true };
    });
  };

  const handleReroll = () => {
    onReroll();
    setSelectedWeaponIndex((prev) =>
      choices.length === 0 ? 0 : Math.min(prev, choices.length - 1)
    );
  };

  const hasWeapon = Boolean(selectedWeapon);
  const hasUnlockedStartingPerks = startingPerkOptions.length > 0;
  const hasStartingPerk = Boolean(selectedPerk);
  const missingWeapon = !hasWeapon;
  const missingPerk = hasUnlockedStartingPerks && !hasStartingPerk;

  useEffect(() => {
    if (!requestedTab) return;
    setActiveTab(requestedTab.tab);
    if (requestedTab.tab === 'gear') {
      setFocusPerkTrigger((prev) => prev + 1);
    }
    const raf = requestAnimationFrame(() => {
      scrollBodyRef.current?.scrollTo({ top: 0 });
    });
    return () => cancelAnimationFrame(raf);
  }, [requestedTab]);

  useEffect(() => {
    if (focusPerkTrigger === 0 || activeTab !== 'gear') return;
    const raf = requestAnimationFrame(() => {
      const firstPerk = scrollBodyRef.current?.querySelector<HTMLElement>(
        '[data-starting-perk-option="true"]'
      );
      firstPerk?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(raf);
  }, [focusPerkTrigger, activeTab]);

  const handleDeploy = () => {
    setModeModalOpen(true);
  };

  const handleConfirmMode = (mode: GameMode) => {
    setModeModalOpen(false);
    if (!selectedWeapon) return;
    onSelectGameMode(mode);
    onPick(selectedWeapon, selectedPerk, loadout);
  };

  const selectedWeaponTier = selectedWeapon
    ? weaponProgress?.[selectedWeapon.id]?.tier ?? rarityToPerkTier(selectedWeapon.rarity)
    : null;
  const selectedWeaponSavedXp = selectedWeapon
    ? weaponProgress?.[selectedWeapon.id]?.xp ?? selectedWeapon.xp ?? 0
    : 0;
  const selectedWeaponProgress =
    selectedWeapon && selectedWeaponTier
      ? getTierProgressView(selectedWeaponTier, selectedWeaponSavedXp)
      : null;
  const selectedWeaponMeta = selectedWeaponProgress?.tierMeta ?? null;
  const selectedWeaponRange = selectedWeapon
    ? typeof selectedWeapon.maxRange === 'number' &&
      Number.isFinite(selectedWeapon.maxRange) &&
      selectedWeapon.maxRange > 0
      ? selectedWeapon.maxRange
      : getWeaponMaxRange(selectedWeapon)
    : null;
  const selectedWeaponFaction = selectedWeapon?.factionId
    ? FACTION_DEFS.find((f) => f.id === selectedWeapon.factionId) ?? null
    : null;
  const selectedWeaponMutators = selectedWeapon
    ? getWeaponMutatorInfo(selectedWeapon.id, 'legendary')
    : null;
  const activeConsumableNames = useMemo(
    () => LOADOUT_DEFS.filter((def) => loadout[def.id]).map((def) => def.name),
    [loadout]
  );

  useEffect(() => {
    onDeployStateChange?.({
      canDeploy: hasWeapon && !missingPerk,
      hasWeapon,
      weaponName: selectedWeapon?.name ?? null,
      weaponRarityLabel: selectedWeaponMeta?.label ?? null,
      weaponRarityColor: selectedWeaponMeta?.color ?? null,
      hasUnlockedStartingPerks,
      hasStartingPerk,
      selectedPerk,
      loadoutCost,
      activeConsumablesCount: activeConsumableCount,
      activeConsumableNames,
      deploy: () => {
        if (!selectedWeapon) return;
        onPick(selectedWeapon, selectedPerk, loadout);
      },
    });
  }, [
    onDeployStateChange,
    hasWeapon,
    missingPerk,
    selectedWeapon,
    selectedWeaponMeta,
    hasUnlockedStartingPerks,
    hasStartingPerk,
    selectedPerk,
    loadout,
    loadoutCost,
    activeConsumableCount,
    activeConsumableNames,
    onPick,
  ]);

  const factionContracts = FACTION_CONTRACT_DEFS[selectedFactionId] ?? [];

  const content = (
    <div
      style={CACHE_SCOPE_VARS}
      className={
        embedded
          ? 'lo-screen flex h-full min-h-0 w-full flex-col font-mono text-[var(--ui-text)]'
          : 'lo-screen ui-panel relative z-10 flex max-h-[94dvh] w-full max-w-[920px] flex-col p-3 font-mono text-[var(--ui-text)]'
      }
    >
      {/* Fixed top bar: Back + Banked Shards (standalone only) */}
      {!embedded && (
        <>
          <div className="mb-2 flex shrink-0 items-center justify-between gap-2">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back"
              className="ms-header ui-btn-secondary flex h-8 items-center gap-1.5 px-3 text-[16px] font-bold uppercase leading-none"
            >
              <PixelIcon name="arrow-left" className="h-3.5 w-3.5 text-[var(--ui-text-dim)]" />
              Back
            </button>

            <div
              className="flex items-center gap-1.5 font-mono text-[16px] font-bold tabular-nums text-[#f0b429]"
              aria-label={`Banked Shards: ${bankedShards}`}
            >
              <PixelIcon name="gem" className="h-4 w-4" style={{ color: '#f0b429' }} />
              <span>{bankedShards} Shards</span>
            </div>
          </div>

          <div className="mb-2 shrink-0 text-center">
            <p className="font-mono text-[12px] uppercase tracking-[0.12em] text-[var(--ui-text-dim)]">
              Pre-Run Loadout
            </p>
            <h2 className="ms-header px-text-shadow mt-0.5 text-[24px] leading-none tracking-wider text-[var(--ui-text)]">
              Faction &amp; Weapon
            </h2>
          </div>
        </>
      )}

      {/* 1. Fixed 3-tab switcher: WEAPON / PERK / SUPPLY */}
      <div
        className="mb-2 grid shrink-0 grid-cols-3 gap-1 border border-[var(--ui-outline)] bg-[var(--ui-panel-inset)] p-0.5"
        role="tablist"
        aria-label="Loadout sections"
      >
        <button
          type="button"
          role="tab"
          data-loadout-tab="true"
          id="cache-tab-weapon"
          aria-selected={activeTab === 'weapon'}
          aria-controls="cache-panel-weapon"
          onClick={() => setActiveTab('weapon')}
          className={`ms-header ui-tab flex h-8 items-center justify-center gap-1.5 text-[16px] font-bold uppercase leading-none tracking-wider ${
            activeTab === 'weapon' ? 'ui-tab-active' : ''
          }`}
        >
          {(gamepadConnected || showTabKeycaps) && (
            <InputGlyph
              keyboard="Q"
              gamepad="LT"
              gamepadConnected={gamepadConnected}
            />
          )}
          <PixelIcon
            name="swords"
            className="h-3.5 w-3.5"
            style={{ color: activeTab === 'weapon' ? 'var(--ui-accent)' : undefined }}
          />
          <span>Weapon</span>
          {hasWeapon && (
            <span
              aria-label="Weapon selected"
              className="inline-flex h-4 w-4 shrink-0 items-center justify-center border border-[#0B1020]"
              style={{ backgroundColor: '#3fe0e0', color: '#0B1020' }}
            >
              <PixelIcon name="check" className="h-3 w-3" />
            </span>
          )}
        </button>

        <button
          type="button"
          role="tab"
          data-loadout-tab="true"
          id="cache-tab-gear"
          aria-selected={activeTab === 'gear'}
          aria-controls="cache-panel-gear"
          onClick={() => setActiveTab('gear')}
          className={`ms-header ui-tab flex h-8 items-center justify-center gap-1.5 text-[16px] font-bold uppercase leading-none tracking-wider ${
            activeTab === 'gear' ? 'ui-tab-active' : ''
          }`}
        >
          <PixelIcon
            name="sparkles"
            className="h-3.5 w-3.5"
            style={{ color: activeTab === 'gear' ? 'var(--ui-accent)' : undefined }}
          />
          <span>Perk</span>
          {selectedPerk ? (
            <span
              aria-label="Starting perk selected"
              className="inline-flex h-4 w-4 shrink-0 items-center justify-center border border-[#0B1020]"
              style={{ backgroundColor: '#3fe0e0', color: '#0B1020' }}
            >
              <PixelIcon name="check" className="h-3 w-3" />
            </span>
          ) : hasUnlockedStartingPerks ? (
            <span
              aria-label="Starting perk needed"
              className="inline-flex h-4 min-w-[16px] shrink-0 items-center justify-center border border-[#0B1020] px-1 font-mono text-[12px] font-bold leading-none"
              style={{ backgroundColor: '#f0b429', color: '#0B1020' }}
            >
              !
            </span>
          ) : null}
        </button>

        <button
          type="button"
          role="tab"
          data-loadout-tab="true"
          id="cache-tab-supply"
          aria-selected={activeTab === 'supply'}
          aria-controls="cache-panel-supply"
          onClick={() => setActiveTab('supply')}
          className={`ms-header ui-tab flex h-8 items-center justify-center gap-1.5 text-[16px] font-bold uppercase leading-none tracking-wider ${
            activeTab === 'supply' ? 'ui-tab-active' : ''
          }`}
        >
          <PixelIcon
            name="package"
            className="h-3.5 w-3.5"
            style={{ color: activeTab === 'supply' ? 'var(--ui-accent)' : undefined }}
          />
          <span>Supply</span>
          {activeConsumableCount > 0 && (
            <span
              aria-label={`${activeConsumableCount} active`}
              className="inline-flex h-4 min-w-[16px] shrink-0 items-center justify-center border border-[#0B1020] px-1 font-mono text-[12px] font-bold leading-none tabular-nums"
              style={{ backgroundColor: '#3fe0e0', color: '#0B1020' }}
            >
              {activeConsumableCount}
            </span>
          )}
          {(gamepadConnected || showTabKeycaps) && (
            <InputGlyph
              keyboard="E"
              gamepad="RT"
              gamepadConnected={gamepadConnected}
            />
          )}
        </button>
      </div>

      {/* Main body */}
      <div
        ref={scrollBodyRef}
        className={
          activeTab === 'weapon'
            ? 'min-h-0 flex-1 overflow-visible'
            : 'ui-pixel-scroll min-h-0 flex-1 overflow-y-auto pr-0.5'
        }
      >
        {activeTab === 'weapon' ? (
          <div
            id="cache-panel-weapon"
            role="tabpanel"
            aria-labelledby="cache-tab-weapon"
            className="flex h-full min-h-0 flex-col gap-2"
          >
            {/* 2. FACTION CACHE row: 3-way segmented selector + LB/RB + compact REROLL 15 */}
            <div className="flex shrink-0 items-stretch gap-1.5">
              {gamepadConnected && (
                <div className="flex items-center">
                  <InputGlyph
                    keyboard="LB"
                    gamepad="LB"
                    gamepadConnected
                    className="shrink-0"
                  />
                </div>
              )}

              <div
                className="grid min-w-0 flex-1 grid-cols-3 gap-1.5"
                role="radiogroup"
                aria-label="Choose faction"
              >
                {FACTION_DEFS.map((def) => {
                  const rank = getFactionRank(factionRep[def.id] ?? 0);
                  const isSelected = selectedFactionId === def.id;
                  return (
                    <button
                      key={def.id}
                      type="button"
                      role="radio"
                      data-faction-radio="true"
                      aria-checked={isSelected}
                      aria-label={`Align with ${def.name}, Rank ${rank}`}
                      onClick={() => onSelectFaction(def.id)}
                      title={def.tagline}
                      style={{
                        borderColor: isSelected ? 'var(--ui-accent)' : 'var(--ui-panel-edge)',
                        backgroundColor: isSelected ? '#0f1b2e' : 'var(--ui-panel-inset)',
                        boxShadow: isSelected
                          ? 'inset 0 0 0 1px var(--ui-accent), 0 0 0 1px #0B1020'
                          : '0 0 0 1px #0B1020',
                      }}
                      className="flex min-w-0 flex-col items-start justify-center border px-2 py-1 text-left transition-colors"
                    >
                      <div className="flex w-full min-w-0 items-center justify-between gap-1">
                        <div className="flex min-w-0 items-center gap-1">
                          <SmallFactionIcon id={def.id} />
                          <span className="min-w-0 truncate font-mono text-[14px] font-bold leading-tight text-[#e8c670]">
                            {def.name}
                          </span>
                        </div>
                        <span className="shrink-0 font-mono text-[12px] font-bold tabular-nums text-[#c9a24a]">
                          R{rank}
                        </span>
                      </div>
                      <div
                        className="mt-0.5 w-full truncate font-mono text-[12px] leading-tight"
                        style={{ color: isSelected ? 'var(--ui-accent)' : '#a9b8d0' }}
                      >
                        {def.traitLabel}
                      </div>
                    </button>
                  );
                })}
              </div>

              {gamepadConnected && (
                <div className="flex items-center">
                  <InputGlyph
                    keyboard="RB"
                    gamepad="RB"
                    gamepadConnected
                    className="shrink-0"
                  />
                </div>
              )}

              <button
                type="button"
                onClick={handleReroll}
                disabled={!canReroll}
                aria-label={`Reroll weapons for ${WEAPON_REROLL_COST} Shards`}
                style={{
                  boxShadow: '0 0 0 1px #0B1020',
                }}
                className="ms-header ui-btn-secondary flex shrink-0 items-center justify-center gap-1.5 border border-[var(--ui-panel-edge)] px-3 text-[16px] font-bold uppercase leading-none tracking-wide"
              >
                <PixelIcon name="refresh" className="h-3.5 w-3.5" />
                <span>Reroll</span>
                <span className="inline-flex items-center gap-1 font-mono text-[14px] font-bold tabular-nums text-[#f0b429]">
                  <PixelIcon name="gem" className="h-3.5 w-3.5" style={{ color: '#f0b429' }} />
                  {WEAPON_REROLL_COST}
                </span>
              </button>
            </div>

            {/* 3. FACTION CONTRACT DROPDOWN (compact collapsed bar so weapons & stats sit higher) */}
            <div ref={contractDropdownRef} className="relative shrink-0">
              <button
                type="button"
                aria-expanded={contractsOpen}
                aria-controls="faction-contract-dropdown"
                onClick={() => setContractsOpen((open) => !open)}
                style={{
                  borderColor: contractsOpen ? 'var(--ui-accent)' : 'var(--ui-panel-edge)',
                  boxShadow: contractsOpen
                    ? 'inset 0 0 0 1px var(--ui-accent), 0 0 0 1px #0B1020'
                    : '0 0 0 1px #0B1020',
                }}
                className="flex w-full items-center justify-between gap-2 border bg-[var(--ui-panel-inset)] px-2.5 py-1.5 text-left transition-colors hover:border-[var(--ui-accent)]"
              >
                <div className="flex min-w-0 flex-1 items-baseline gap-2">
                  <span className="shrink-0 font-mono text-[14px] font-bold uppercase tracking-wider text-[#c9a24a]">
                    Contract
                  </span>
                  <span className="min-w-0 truncate font-mono text-[14px] text-[#ECE6D4]">
                    {factionContracts.slice(0, 2).map((c) => c.title).join(' / ')}
                  </span>
                  <span className="hidden shrink-0 font-mono text-[12px] text-[#a9b8d0] lg:inline">
                    · 1 assigned at deploy
                  </span>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <span className="border border-[#0B1020] bg-[#050811] px-1.5 py-0.5 font-mono text-[12px] font-bold leading-none tabular-nums text-[#f0b429]">
                    +35 Rep · +25% Shards
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono text-[12px] font-bold uppercase text-[#a9b8d0]">
                    <span>{contractsOpen ? 'Hide' : 'View'}</span>
                    <PixelIcon
                      name={contractsOpen ? 'chevron-up' : 'chevron-down'}
                      className="h-3.5 w-3.5 text-[var(--ui-accent)]"
                    />
                  </span>
                </div>
              </button>

              {contractsOpen && (
                <div
                  id="faction-contract-dropdown"
                  role="region"
                  aria-label="Faction contracts"
                  className="absolute left-0 right-0 top-full z-20 mt-1 border border-[var(--ui-accent)] bg-[#070b14] p-2 shadow-[0_6px_0_#050811]"
                >
                  <div className="mb-1.5 flex items-baseline justify-between gap-2">
                    <span className="font-mono text-[14px] font-bold uppercase tracking-wider text-[#c9a24a]">
                      Faction Run Contracts
                    </span>
                    <span className="font-mono text-[12px] text-[#a9b8d0]">
                      One is randomly assigned at deploy
                    </span>
                  </div>

                  <div className="grid grid-cols-1 items-stretch gap-2 sm:grid-cols-2">
                    {factionContracts.slice(0, 2).map((c, idx) => (
                      <div
                        key={c.title}
                        className="flex flex-col justify-between gap-1 border border-[var(--ui-panel-edge)] bg-[var(--ui-panel)] px-2.5 py-2"
                        style={{ boxShadow: '0 0 0 1px #0B1020' }}
                      >
                        <div className="flex items-center gap-1.5">
                          <span className="inline-flex h-5 min-w-[20px] shrink-0 items-center justify-center border border-[#0B1020] bg-[#050811] px-1 font-mono text-[12px] font-bold leading-none text-[#c9a24a]">
                            {idx === 0 ? 'A' : 'B'}
                          </span>
                          <span className="min-w-0 truncate font-mono text-[16px] font-bold leading-tight text-[#ECE6D4]">
                            {c.title}
                          </span>
                        </div>

                        <p className="font-mono text-[14px] leading-snug text-[#a9b8d0]">
                          {c.desc}
                        </p>

                        <div className="pt-0.5">
                          <span className="inline-block border border-[#0B1020] bg-[#050811] px-1.5 py-0.5 font-mono text-[12px] font-bold leading-none tabular-nums text-[#f0b429]">
                            +35 Rep · +25% Shards
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* 4. WEAPON CARDS (3): gun art, name, tier chip, slot number, select check (NO XP bar / NO LEVELING tag) */}
            <div
              className="grid shrink-0 grid-cols-1 items-stretch gap-2 sm:grid-cols-3"
              role="radiogroup"
              aria-label="Select starting weapon"
            >
              {choices.map((weapon, index) => {
                const tier = weaponProgress?.[weapon.id]?.tier ?? rarityToPerkTier(weapon.rarity);
                const savedXp = weaponProgress?.[weapon.id]?.xp ?? weapon.xp ?? 0;
                const progress = getTierProgressView(tier, savedXp);
                const meta = progress.tierMeta;
                const isSelected = index === safeWeaponIndex;
                return (
                  <button
                    key={`${weapon.id}-${weapon.rarity}-${index}`}
                    type="button"
                    role="radio"
                    data-shortcut-key={index < 4 ? String(index + 1) : undefined}
                    aria-checked={isSelected}
                    aria-label={`Select weapon: ${weapon.name}`}
                    onClick={() => setSelectedWeaponIndex(index)}
                    style={{
                      borderColor: isSelected ? 'var(--ui-accent)' : meta.border,
                      backgroundColor: isSelected ? '#0d192b' : 'var(--ui-panel-soft)',
                      boxShadow: isSelected
                        ? 'inset 0 0 0 1px var(--ui-accent), 0 0 0 1px #0B1020'
                        : '0 0 0 1px #0B1020',
                    }}
                    className={`group flex w-full flex-col justify-between gap-1.5 border p-2 text-left transition-colors ${
                      isSelected ? 'ui-card-selected' : ''
                    }`}
                  >
                    {/* Card Top: Tier chip on left, Slot number + Check on right */}
                    <div className="flex w-full items-center justify-between gap-1">
                      <span
                        className="border border-[#0B1020] bg-[#050811] px-1.5 py-0.5 font-mono text-[12px] font-bold uppercase leading-none tracking-wide"
                        style={{ color: meta.color }}
                      >
                        {meta.label}
                      </span>

                      <div className="flex shrink-0 items-center gap-1">
                        {index < 4 && (
                          <InputGlyph
                            keyboard={String(index + 1)}
                            gamepadConnected={gamepadConnected}
                            className="text-[#a9b8d0]"
                          />
                        )}
                        <span
                          aria-hidden="true"
                          className="flex h-4 w-4 shrink-0 items-center justify-center border"
                          style={{
                            borderColor: isSelected ? 'var(--ui-accent)' : 'var(--ui-panel-edge)',
                            backgroundColor: isSelected ? 'var(--ui-accent)' : '#050811',
                          }}
                        >
                          {isSelected && <PixelIcon name="check" className="h-3 w-3 text-[#0B1020]" />}
                        </span>
                      </div>
                    </div>

                    {/* Centered Gun Art on fixed 56x32 stage (never tier-tinted) */}
                    <div className="flex w-full items-center justify-center border border-[#0B1020] bg-[#050811] py-2">
                      <WeaponArt weaponId={weapon.id} scale={3} />
                    </div>

                    {/* Weapon Name */}
                    <div className="truncate text-center font-mono text-[16px] font-bold leading-tight text-[#ECE6D4]">
                      {weapon.name}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* 5. ENLARGED SELECTED WEAPON STATS & PERKS (Purple + Exotic weapon perks clearly readable) */}
            {selectedWeapon && selectedWeaponProgress && selectedWeaponMeta && (
              <section
                aria-label={`Selected weapon details: ${selectedWeapon.name}`}
                className="flex min-h-0 w-full min-w-0 flex-1 flex-col justify-between gap-2 border border-[var(--ui-panel-edge)] bg-[var(--ui-panel-inset)] p-3"
                style={{ boxShadow: '0 0 0 1px #0B1020' }}
              >
                {/* Upper section: Identity + Stats + Tier Ladder + XP Bar + Summary */}
                <div className="flex flex-col gap-2">
                  {/* Row 1: Name & Tier + LEVELING tag left, Stat chips (POWER, RANGE, RANK at 14px) right */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--ui-outline)] pb-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                        <span className="font-mono text-[16px] font-bold leading-tight text-[#ECE6D4]">
                          {selectedWeapon.name}
                        </span>
                        <span
                          className="font-mono text-[14px] font-bold uppercase leading-tight"
                          style={{ color: selectedWeaponMeta.color }}
                        >
                          {selectedWeaponMeta.label}
                        </span>
                        {selectedWeaponFaction && (
                          <span className="font-mono text-[14px] text-[#c9a24a]">
                            · {selectedWeaponFaction.name}
                          </span>
                        )}
                        <span
                          className="border border-[#0B1020] bg-[#050811] px-1.5 py-0.5 font-mono text-[12px] font-bold uppercase leading-none tracking-wider"
                          style={{
                            color: !selectedWeaponProgress.isMax ? '#f0b429' : '#a9b8d0',
                          }}
                        >
                          {!selectedWeaponProgress.isMax ? 'Leveling' : 'Max'}
                        </span>
                      </div>
                    </div>

                    {/* Stat chips at --lo-fs-secondary (14px): existing data only, omit missing fields */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      {typeof selectedWeapon.powerMult === 'number' &&
                        Number.isFinite(selectedWeapon.powerMult) && (
                          <div className="flex items-center gap-1.5 border border-[#0B1020] bg-[#050811] px-2.5 py-1 font-mono text-[14px] leading-none">
                            <span className="font-bold uppercase tracking-wider text-[#a9b8d0]">
                              Power
                            </span>
                            <span className="font-bold tabular-nums text-[#ECE6D4]">
                              ×{selectedWeapon.powerMult.toFixed(2)}
                            </span>
                          </div>
                        )}
                      {selectedWeaponRange !== null &&
                        Number.isFinite(selectedWeaponRange) &&
                        selectedWeaponRange > 0 && (
                          <div className="flex items-center gap-1.5 border border-[#0B1020] bg-[#050811] px-2.5 py-1 font-mono text-[14px] leading-none">
                            <span className="font-bold uppercase tracking-wider text-[#a9b8d0]">
                              Range
                            </span>
                            <span className="font-bold tabular-nums text-[#ECE6D4]">
                              {selectedWeaponRange}
                            </span>
                          </div>
                        )}
                      {typeof selectedWeaponProgress.tierMeta?.rank === 'number' && (
                        <div className="flex items-center gap-1.5 border border-[#0B1020] bg-[#050811] px-2.5 py-1 font-mono text-[14px] leading-none">
                          <span className="font-bold uppercase tracking-wider text-[#a9b8d0]">
                            Rank
                          </span>
                          <span className="font-bold tabular-nums text-[#ECE6D4]">
                            {selectedWeaponProgress.tierMeta.rank}/5
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Row 2: Tier ladder Gray > Green > Blue > Purple > Exotic + thicker 10px XP Bar + 16px readout */}
                  <div className="flex flex-col gap-1.5 lg:flex-row lg:items-center lg:justify-between lg:gap-3">
                    <div
                      className="flex flex-wrap items-center gap-1"
                      aria-label="Weapon tier ladder"
                    >
                      {PERK_TIER_ORDER.map((stepTier, stepIdx) => {
                        const stepEntry = PROGRESSION_XP_CURVE[stepTier];
                        const isCurrent = stepTier === selectedWeaponProgress.tier;
                        const isPast =
                          stepEntry.rank < selectedWeaponProgress.tierMeta.rank;
                        return (
                          <div key={stepTier} className="flex items-center gap-1">
                            {stepIdx > 0 && (
                              <span
                                aria-hidden="true"
                                className="font-mono text-[12px] leading-none text-[#a9b8d0]"
                              >
                                &gt;
                              </span>
                            )}
                            <span
                              aria-current={isCurrent ? 'step' : undefined}
                              className="border px-1.5 py-0.5 font-mono text-[12px] font-bold uppercase leading-none tracking-wide"
                              style={
                                isCurrent
                                  ? {
                                      borderColor: stepEntry.color,
                                      backgroundColor: stepEntry.color,
                                      color: '#0B1020',
                                    }
                                  : isPast
                                  ? {
                                      borderColor: stepEntry.border,
                                      backgroundColor: '#050811',
                                      color: stepEntry.color,
                                    }
                                  : {
                                      borderColor: '#0B1020',
                                      backgroundColor: '#050811',
                                      color: '#a9b8d0',
                                    }
                              }
                            >
                              {stepEntry.label}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    {selectedWeaponProgress.xpRequired !== null ? (
                      <div className="flex min-w-[220px] flex-1 items-center gap-2">
                        <div
                          role="progressbar"
                          aria-label={`${selectedWeapon.name} XP progress to ${
                            selectedWeaponProgress.nextTierMeta?.label ?? 'next tier'
                          }`}
                          aria-valuenow={Math.floor(selectedWeaponProgress.currentXp)}
                          aria-valuemin={0}
                          aria-valuemax={selectedWeaponProgress.xpRequired}
                          className="h-[10px] min-w-[80px] flex-1 border border-[#0B1020] bg-[#050811]"
                        >
                          <div
                            className="h-full"
                            style={{
                              width: `${Math.round(selectedWeaponProgress.pct)}%`,
                              backgroundColor:
                                selectedWeaponProgress.nextTierMeta?.color ??
                                selectedWeaponMeta.color,
                            }}
                          />
                        </div>
                        <span className="shrink-0 font-mono text-[16px] font-bold leading-none tabular-nums text-[#ECE6D4]">
                          {Math.floor(selectedWeaponProgress.currentXp)} /{' '}
                          {selectedWeaponProgress.xpRequired} XP
                          {selectedWeaponProgress.nextTierMeta
                            ? ` -> ${selectedWeaponProgress.nextTierMeta.label.toUpperCase()}`
                            : ''}
                        </span>
                      </div>
                    ) : (
                      <div
                        className="font-mono text-[16px] font-bold uppercase leading-none"
                        style={{ color: selectedWeaponMeta.color }}
                      >
                        {selectedWeaponMeta.label} · Max Rank
                      </div>
                    )}
                  </div>

                  {/* Row 3: Base weapon behavior summary */}
                  <div className="border-t border-[var(--ui-outline)] pt-2 font-mono text-[14px] leading-snug text-[#ECE6D4]">
                    <p className="line-clamp-2">
                      {selectedWeapon.summary}
                      {selectedWeapon.detail && (
                        <span className="text-[#a9b8d0]"> — {selectedWeapon.detail}</span>
                      )}
                    </p>
                  </div>
                </div>

                {/* Row 4: Enlarged Purple & Exotic Tier Perks */}
                {selectedWeaponMutators && (
                  <div
                    className="grid grid-cols-1 gap-2 border-t border-[var(--ui-outline)] pt-2 sm:grid-cols-2"
                    aria-label="Weapon tier perks"
                  >
                    {[
                      {
                        tierKey: 'purple' as const,
                        label: 'Purple Perk',
                        unlockRank: 4,
                        entry: selectedWeaponMutators.purple,
                        curve: PROGRESSION_XP_CURVE.purple,
                      },
                      {
                        tierKey: 'exotic' as const,
                        label: 'Exotic Perk',
                        unlockRank: 5,
                        entry: selectedWeaponMutators.exotic ?? selectedWeaponMutators.purple,
                        curve: PROGRESSION_XP_CURVE.exotic,
                      },
                    ].map(({ tierKey, label, unlockRank, entry, curve }) => {
                      const unlocked = selectedWeaponProgress.tierMeta.rank >= unlockRank;
                      return (
                        <div
                          key={tierKey}
                          style={{
                            borderColor: unlocked ? curve.border : '#253147',
                            backgroundColor: unlocked ? curve.bg : '#090e1a',
                            boxShadow: '0 0 0 1px #0B1020',
                          }}
                          className="flex flex-col justify-between gap-1.5 border px-3 py-2"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span
                                  className="font-mono text-[12px] font-bold uppercase leading-none tracking-wider"
                                  style={{ color: curve.color }}
                                >
                                  {label}
                                </span>
                                {entry.keyword && (
                                  <span
                                    className="border border-[#0B1020] bg-[#050811] px-1.5 py-0.5 font-mono text-[12px] font-bold leading-none"
                                    style={{ color: curve.color }}
                                  >
                                    {entry.keyword}
                                  </span>
                                )}
                              </div>
                              <div
                                className="mt-0.5 font-mono text-[16px] font-bold leading-tight"
                                style={{ color: unlocked ? '#ECE6D4' : curve.color }}
                              >
                                {entry.name}
                              </div>
                            </div>

                            <span
                              className="inline-flex shrink-0 items-center gap-1 border border-[#0B1020] bg-[#050811] px-1.5 py-0.5 font-mono text-[12px] font-bold uppercase leading-none"
                              style={{ color: unlocked ? curve.color : '#a9b8d0' }}
                            >
                              <PixelIcon
                                name={unlocked ? 'check' : 'lock'}
                                className="h-3 w-3 shrink-0"
                              />
                              <span>{unlocked ? 'Active' : `Rank ${unlockRank}`}</span>
                            </span>
                          </div>

                          <p
                            className="font-mono text-[14px] leading-snug"
                            style={{ color: unlocked ? '#ECE6D4' : '#a9b8d0' }}
                          >
                            {entry.desc}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            )}
          </div>
        ) : activeTab === 'gear' ? (
            <div
              id="cache-panel-gear"
              role="tabpanel"
              aria-labelledby="cache-tab-gear"
              className="space-y-2"
            >
              {/* Starting Perk selector (2-column grid, keeps perk rarity tier colors) */}
              <div className="ui-panel-inner bg-[var(--ui-panel)] p-2">
                <div className="mb-2 flex items-center justify-between gap-2 font-mono text-[14px] font-semibold">
                  <span className="inline-flex items-center gap-1.5 text-[var(--ui-text)]">
                    <PixelIcon
                      name="sparkles"
                      className="h-4 w-4"
                      style={{ color: 'var(--ui-accent)' }}
                    />
                    Starting Perk
                  </span>
                  <span
                    className="text-[14px] font-bold"
                    style={{
                      color:
                        !selectedPerk && hasUnlockedStartingPerks
                          ? 'var(--ui-warn)'
                          : 'var(--ui-text-dim)',
                    }}
                  >
                    {selectedPerk
                      ? 'Active from Room 1'
                      : hasUnlockedStartingPerks
                      ? 'Required · Pick 1'
                      : 'Optional · Pick 1'}
                  </span>
                </div>

                {startingPerkOptions.length > 0 ? (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {startingPerkOptions.map((card) => {
                      const tier = perkProgress[card.baseId]?.tier ?? rarityToPerkTier(card.rarity);
                      const savedXp = perkProgress[card.baseId]?.xp ?? 0;
                      const progress = getTierProgressView(tier, savedXp);
                      const meta = progress.tierMeta;
                      const nextMeta = progress.nextTierMeta;
                      const isSelected = activePerkId === card.id;
                      return (
                        <button
                          key={card.id}
                          type="button"
                          data-starting-perk-option="true"
                          onClick={() =>
                            updateSelectedPerkId((prev) => (prev === card.id ? null : card.id))
                          }
                          aria-pressed={isSelected}
                          aria-label={`Select starting perk: ${card.name}`}
                          style={{
                            borderColor: isSelected ? meta.color : meta.border,
                            backgroundColor: isSelected ? meta.bg : 'var(--ui-panel-inset)',
                          }}
                          className={`ui-card flex h-full w-full items-start gap-2 px-2.5 py-2 text-left ${
                            isSelected ? 'ui-card-selected' : ''
                          }`}
                        >
                          <div
                            className="ui-panel-inner mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center bg-[var(--ui-bg)]"
                            style={{ border: `1px solid ${meta.border}` }}
                          >
                            {isSelected ? (
                              <PixelIcon name="check" className="h-4 w-4 text-[var(--ui-text)]" />
                            ) : (
                              <PerkCategoryIcon
                                category={card.category}
                                color={meta.color}
                                className="h-4 w-4"
                              />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-1.5">
                              <span className="break-words font-mono text-[16px] font-bold leading-tight text-[var(--ui-text)]">
                                {card.name}
                              </span>
                              <div className="flex shrink-0 items-center gap-1">
                                <PerkClassBadge classId={card.classId} compact />
                                <span
                                  className="ui-tag shrink-0 border px-1.5 py-0.5 font-mono text-[12px] font-bold uppercase leading-none tracking-wider"
                                  style={{
                                    borderColor: !progress.isMax ? 'var(--fx-border)' : 'var(--ui-panel-edge)',
                                    color: !progress.isMax ? '#f0b429' : 'var(--ui-text-dim)',
                                    backgroundColor: 'var(--ui-bg)',
                                  }}
                                >
                                  {!progress.isMax ? 'Leveling' : 'Max'}
                                </span>
                              </div>
                            </div>
                            <div
                              className="mt-0.5 line-clamp-2 font-mono text-[14px] font-semibold leading-snug"
                              style={{ color: meta.color }}
                            >
                              {meta.label} · {card.summary}
                            </div>
                            {progress.xpRequired !== null ? (
                              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[12px] leading-none text-[var(--ui-text-dim)] tabular-nums">
                                <ProgressDots
                                  pct={progress.pct}
                                  color={nextMeta?.color ?? meta.color}
                                  size="sm"
                                  label={`${card.name} progress to ${nextMeta?.label ?? 'next tier'}`}
                                />
                                <span>
                                  {Math.floor(progress.currentXp)}/{progress.xpRequired} XP ({Math.round(progress.pct)}%{nextMeta ? ` -> ${nextMeta.label}` : ''})
                                </span>
                              </div>
                            ) : (
                              <div
                                className="mt-1 font-mono text-[12px] font-semibold leading-none"
                                style={{ color: meta.color }}
                              >
                                {meta.label} · Max Rank
                              </div>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="font-mono text-[14px] text-[var(--ui-text-dim)]">
                    Extract with any perk to unlock it as a Starting Perk.
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div
              id="cache-panel-supply"
              role="tabpanel"
              aria-labelledby="cache-tab-supply"
              className="flex min-h-full flex-col"
            >
              {/* Pre-run Loadout consumables in a 2-column grid */}
              <div className="ui-panel-inner flex flex-1 flex-col bg-[var(--ui-panel)] p-2.5">
                <div className="mb-2 flex items-center justify-between gap-2 font-mono text-[14px] font-semibold">
                  <span className="text-[var(--ui-text)]">Consumables</span>
                  <span className="text-[14px] font-normal tabular-nums text-[var(--ui-text-dim)]">
                    Cost: <span style={{ color: 'var(--ui-accent)' }}>{loadoutCost}</span> · Banked:{' '}
                    <span className="text-[var(--ui-text)]">{bankedShards}</span>
                  </span>
                </div>

                <div className="grid flex-1 grid-cols-1 gap-2 sm:grid-cols-2">
                  {LOADOUT_DEFS.map((def) => {
                    const isActive = loadout[def.id];
                    const canAfford = isActive || loadoutCost + def.cost <= bankedShards;
                    return (
                      <button
                        key={def.id}
                        type="button"
                        aria-pressed={isActive}
                        aria-label={`${def.name}, ${def.cost} Shards`}
                        disabled={!canAfford}
                        onClick={() => toggleLoadout(def.id, def.cost)}
                        className={`ui-card flex h-full w-full flex-col justify-between gap-2 p-3 text-left ${
                          isActive ? 'ui-card-selected' : ''
                        }`}
                      >
                        <div className="flex items-start gap-2.5">
                          <div
                            className="ui-panel-inner flex h-8 w-8 shrink-0 items-center justify-center border bg-[var(--ui-bg)]"
                            style={{
                              borderColor: isActive ? 'var(--ui-accent)' : 'var(--ui-panel-edge)',
                            }}
                          >
                            {isActive ? (
                              <PixelIcon
                                name="check"
                                className="h-4 w-4"
                                style={{ color: 'var(--ui-accent)' }}
                              />
                            ) : (
                              <LoadoutIcon id={def.id} active={false} />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-2">
                              <span className="font-mono text-[16px] font-bold leading-tight text-[var(--ui-text)]">
                                {def.name}
                              </span>
                              <span
                                className={`inline-flex shrink-0 items-center gap-1 font-mono text-[14px] font-bold tabular-nums ${
                                  isActive
                                    ? 'text-[var(--ui-accent)]'
                                    : canAfford
                                    ? 'text-[#f0b429]'
                                    : 'text-[var(--ui-locked-text)]'
                                }`}
                              >
                                <PixelIcon name="gem" className="h-3.5 w-3.5" />
                                {def.cost}
                              </span>
                            </div>
                            <p className="mt-1 line-clamp-2 font-mono text-[14px] leading-snug text-[var(--ui-text-dim)]">
                              {def.description}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center justify-between border-t border-[var(--ui-outline)]/60 pt-1.5 font-mono text-[12px] font-bold uppercase tracking-wider">
                          <span
                            style={{
                              color: isActive
                                ? 'var(--ui-accent)'
                                : canAfford
                                ? 'var(--ui-text-dim)'
                                : 'var(--ui-locked-text)',
                            }}
                          >
                            {isActive ? 'Equipped' : canAfford ? 'Click to Equip' : 'Insufficient Shards'}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Fixed bottom Deploy primary button (standalone only) */}
        {!hideDeployButton && (
          <div className="mt-2.5 shrink-0 border-t-2 border-[var(--ui-outline)] pt-2.5">
            <button
              type="button"
              onClick={handleDeploy}
              aria-label={
                selectedWeapon
                  ? `Deploy with ${selectedWeapon.name}${
                      loadoutCost > 0 ? `, loadout cost ${loadoutCost} Shards` : ''
                    }`
                  : 'Deploy'
              }
              className="ms-header ui-btn flex h-12 w-full items-center justify-center gap-2 px-5 text-[16px] font-bold uppercase leading-none tracking-wider"
            >
              <PixelIcon name="play" className="h-4 w-4" />
              <span>Deploy</span>
              {loadoutCost > 0 && (
                <span className="ui-tag ml-1 inline-flex items-center gap-1 bg-[var(--ui-bg)] px-1.5 py-0.5 font-mono text-[14px] font-bold tabular-nums text-[#f0b429]">
                  <PixelIcon name="gem" className="h-3.5 w-3.5" />
                  {loadoutCost}
                </span>
              )}
            </button>
          </div>
        )}
      <DeployModeModal
        open={modeModalOpen}
        gameMode={gameMode}
        loadoutCost={loadoutCost}
        activeConsumablesCount={activeConsumableCount}
        weaponName={selectedWeapon?.name ?? null}
        selectedPerk={selectedPerk}
        hasUnlockedPerks={hasUnlockedStartingPerks}
        missingWeapon={missingWeapon}
        missingPerk={missingPerk}
        gamepadConnected={gamepadConnected}
        onGoToSelection={(target) => {
          setModeModalOpen(false);
          setActiveTab(target);
          if (target === 'gear') {
            setFocusPerkTrigger((prev) => prev + 1);
          }
          requestAnimationFrame(() => {
            scrollBodyRef.current?.scrollTo({ top: 0 });
          });
        }}
        onConfirm={handleConfirmMode}
        onCancel={() => setModeModalOpen(false)}
      />
    </div>
  );

  if (embedded) return content;

  return (
    <div className="ms-menu-bg safe-top safe-bottom absolute inset-0 z-30 flex items-center justify-center overflow-hidden px-4 font-mono text-[var(--ui-text)]">
      <div aria-hidden="true" className="ms-menu-glitch absolute inset-0 z-0" />
      {content}
    </div>
  );
}
