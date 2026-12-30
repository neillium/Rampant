import { useEffect, useMemo, useRef, useState } from 'react';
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
  PerkProgressRecord,
  rarityToPerkTier,
  tierToRarity,
} from '../game/perkLevels';
import { EquippedWeapon, GameMode, LootCard } from '../game/types';
import { getWeaponMutatorInfo, WEAPON_REROLL_COST } from '../game/weapons';
import { DeployModeModal } from './DeployModeModal';
import { InputGlyph } from './InputGlyph';
import { PerkCategoryIcon } from './PerkCategoryIcon';
import { PerkClassBadge } from './PerkClassBadge';
import { PixelIcon } from './PixelIcon';
import { ProgressDots } from './ProgressDots';
import { WeaponIcon } from './WeaponIcon';

export interface WeaponCacheDeployState {
  canDeploy: boolean;
  hasWeapon: boolean;
  weaponName: string | null;
  hasUnlockedStartingPerks: boolean;
  hasStartingPerk: boolean;
  selectedPerk: LootCard | null;
  loadoutCost: number;
  activeConsumablesCount: number;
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
}

export type CacheTab = 'weapon' | 'gear' | 'supply';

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

function SmallFactionIcon({ id, active }: { id: FactionId; active: boolean }) {
  const props = {
    className: 'h-3.5 w-3.5',
    style: { color: active ? 'var(--ui-accent)' : 'var(--ui-text-dim)' },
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
}: WeaponCacheScreenProps) {
  const canReroll = bankedShards >= WEAPON_REROLL_COST;
  const startingPerkOptions = useMemo(
    () => getUnlockedStartingPerks(unlockedPerkKeys, perkProgress, classId),
    [unlockedPerkKeys, perkProgress, classId]
  );

  const [activeTab, setActiveTab] = useState<CacheTab>(requestedTab?.tab ?? 'weapon');
  const [selectedWeaponIndex, setSelectedWeaponIndex] = useState(0);
  const [contractsExpanded, setContractsExpanded] = useState(false);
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
  const [focusPerkTrigger, setFocusPerkTrigger] = useState(0);
  const scrollBodyRef = useRef<HTMLDivElement | null>(null);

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

  useEffect(() => {
    onDeployStateChange?.({
      canDeploy: hasWeapon && !missingPerk,
      hasWeapon,
      weaponName: selectedWeapon?.name ?? null,
      hasUnlockedStartingPerks,
      hasStartingPerk,
      selectedPerk,
      loadoutCost,
      activeConsumablesCount: activeConsumableCount,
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
    hasUnlockedStartingPerks,
    hasStartingPerk,
    selectedPerk,
    loadout,
    loadoutCost,
    activeConsumableCount,
    onPick,
  ]);

  const content = (
    <div
      className={
        embedded
          ? 'flex h-full min-h-0 w-full flex-col font-mono text-[var(--ui-text)]'
          : 'relative z-10 flex max-h-[94dvh] w-full max-w-[540px] flex-col'
      }
    >
        {/* Fixed top bar: Back + Banked Shards */}
        {!embedded && (
          <>
            <div className="mb-2 flex shrink-0 items-center justify-between gap-2">
              <button
                type="button"
                onClick={onBack}
                aria-label="Back"
                className="ms-header ui-btn-secondary flex h-9 items-center gap-1.5 px-3 text-[13px] font-bold uppercase"
              >
                <PixelIcon name="arrow-left" className="h-3.5 w-3.5 text-[var(--ui-text-dim)]" />
                Back
              </button>

              <div
                className="flex items-center gap-1.5 font-mono text-[13px] font-bold tabular-nums text-[var(--ui-text)]"
                aria-label={`Banked Shards: ${bankedShards}`}
              >
                <PixelIcon name="gem" className="h-3.5 w-3.5" style={{ color: 'var(--ui-accent)' }} />
                <span>{bankedShards} Shards</span>
              </div>
            </div>

            {/* Fixed heading */}
            <div className="mb-2 shrink-0 text-center">
              <p className="font-mono text-[12px] uppercase tracking-[0.12em] text-[var(--ui-text-dim)]">
                Pre-Run Loadout
              </p>
              <h2 className="ms-header px-text-shadow mt-0.5 text-lg tracking-wider text-[var(--ui-text)] sm:text-xl">
                Faction &amp; Weapon
              </h2>
            </div>
          </>
        )}

        {/* Fixed 3-tab switcher */}
        <div
          className="ui-panel-inner mb-1.5 grid shrink-0 grid-cols-3 gap-1 p-1"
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
            className={`ms-header ui-tab flex h-9 items-center justify-center gap-1.5 text-[13px] font-bold uppercase tracking-wider ${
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
          </button>

          <button
            type="button"
            role="tab"
            data-loadout-tab="true"
            id="cache-tab-gear"
            aria-selected={activeTab === 'gear'}
            aria-controls="cache-panel-gear"
            onClick={() => setActiveTab('gear')}
            className={`ms-header ui-tab flex h-9 items-center justify-center gap-1.5 text-[13px] font-bold uppercase tracking-wider ${
              activeTab === 'gear' ? 'ui-tab-active' : ''
            }`}
          >
            <PixelIcon
              name="sparkles"
              className="h-3.5 w-3.5"
              style={{ color: activeTab === 'gear' ? 'var(--ui-accent)' : undefined }}
            />
            <span>Perk</span>
            {selectedPerk && (
              <span
                aria-label="1 active"
                className="ui-tag inline-flex h-4 min-w-[16px] items-center justify-center px-1 font-mono text-[12px] font-bold leading-none tabular-nums"
                style={{ backgroundColor: 'var(--ui-accent)', color: 'var(--ui-bg)' }}
              >
                1
              </span>
            )}
          </button>

          <button
            type="button"
            role="tab"
            data-loadout-tab="true"
            id="cache-tab-supply"
            aria-selected={activeTab === 'supply'}
            aria-controls="cache-panel-supply"
            onClick={() => setActiveTab('supply')}
            className={`ms-header ui-tab flex h-9 items-center justify-center gap-1.5 text-[13px] font-bold uppercase tracking-wider ${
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
                className="ui-tag inline-flex h-4 min-w-[16px] items-center justify-center px-1 font-mono text-[12px] font-bold leading-none tabular-nums"
                style={{ backgroundColor: 'var(--ui-accent)', color: 'var(--ui-bg)' }}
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

        {/* Scrollable body */}
        <div ref={scrollBodyRef} className="-mx-2 min-h-0 flex-1 overflow-y-auto px-2 py-2">
          {activeTab === 'weapon' ? (
            <div
              id="cache-panel-weapon"
              role="tabpanel"
              aria-labelledby="cache-tab-weapon"
              className="space-y-2"
            >
              {/* Compact 3-faction alignment selector */}
              <div className="space-y-1">
                {gamepadConnected && (
                  <div className="flex items-center justify-between px-0.5 font-mono text-[11.5px] uppercase tracking-wider text-[var(--ui-text-dim)]">
                    <InputGlyph keyboard="LB" gamepad="LB" gamepadConnected />
                    <span>Cycle Faction</span>
                    <InputGlyph keyboard="RB" gamepad="RB" gamepadConnected />
                  </div>
                )}
                <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Choose faction">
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
                        className={`ui-card flex flex-col items-start p-2 text-left ${
                          isSelected ? 'ui-card-selected' : ''
                        }`}
                      >
                        <div className="flex w-full items-center justify-between gap-1">
                          <SmallFactionIcon id={def.id} active={isSelected} />
                          <span className="font-mono text-[13px] font-bold text-[var(--ui-text-dim)]">
                            R{rank}
                          </span>
                        </div>
                        <div className="mt-1 font-mono text-[13px] font-bold leading-tight text-[var(--ui-text)]">
                          {def.name}
                        </div>
                        <div
                          className="mt-0.5 line-clamp-2 font-mono text-[12px] leading-tight"
                          style={{ color: isSelected ? 'var(--ui-accent)' : 'var(--ui-text-dim)' }}
                        >
                          {def.traitLabel}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Collapsible 1-line Faction Run Contract toggle */}
              <div className="ui-panel-inner">
                <button
                  type="button"
                  aria-expanded={contractsExpanded}
                  aria-label="Toggle faction run contract details"
                  onClick={() => setContractsExpanded((prev) => !prev)}
                  className="flex w-full items-center justify-between gap-2 px-2.5 py-2 text-left hover:bg-[var(--ui-panel-soft)]"
                >
                  <span className="flex min-w-0 items-center gap-1.5 text-[12.5px] font-bold tracking-wide text-[var(--ui-warn)]">
                    <PixelIcon name="sparkles" className="h-3.5 w-3.5 shrink-0 text-[var(--ui-warn)]" />
                    <span className="truncate">
                      Faction Run Contract · +35 Rep · +25% Shards
                    </span>
                  </span>
                  {contractsExpanded ? (
                    <PixelIcon name="chevron-up" className="h-3.5 w-3.5 shrink-0 text-[var(--ui-text-dim)]" />
                  ) : (
                    <PixelIcon name="chevron-down" className="h-3.5 w-3.5 shrink-0 text-[var(--ui-text-dim)]" />
                  )}
                </button>

                {contractsExpanded && (
                  <div className="space-y-1.5 border-t-2 border-[var(--ui-outline)] px-2.5 py-2">
                    <p className="text-[12px] leading-snug text-[var(--ui-text-dim)]">
                      Each run rolls 1 seeded contract. Complete it and extract for the bonus payout:
                    </p>
                    <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                      {(FACTION_CONTRACT_DEFS[selectedFactionId] ?? []).map((c) => (
                        <div
                          key={c.title}
                          className="ui-panel-inner flex items-start gap-1.5 bg-[var(--ui-panel-soft)] px-2 py-1 text-[12px]"
                        >
                          <span className="font-bold text-[var(--ui-warn)]">•</span>
                          <div className="min-w-0">
                            <span className="font-semibold text-[var(--ui-text)]">{c.title}:</span>{' '}
                            <span className="text-[var(--ui-text-dim)]">{c.desc}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* 3 Selectable Weapon cards */}
              <div className="flex flex-col gap-2" role="radiogroup" aria-label="Select starting weapon">
                {choices.map((weapon, index) => {
                  const tier = weaponProgress?.[weapon.id]?.tier ?? rarityToPerkTier(weapon.rarity);
                  const savedXp = weaponProgress?.[weapon.id]?.xp ?? weapon.xp ?? 0;
                  const progress = getTierProgressView(tier, savedXp);
                  const meta = progress.tierMeta;
                  const nextMeta = progress.nextTierMeta;
                  const bonusPct = Math.round((weapon.powerMult - 1) * 100);
                  const mutator = getWeaponMutatorInfo(weapon.id, tierToRarity(tier));
                  const factionDef = weapon.factionId
                    ? FACTION_DEFS.find((f) => f.id === weapon.factionId)
                    : null;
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
                        borderColor: isSelected ? meta.color : meta.border,
                        backgroundColor: meta.bg,
                        animationDelay: `${index * 60}ms`,
                      }}
                      className={`animate-card-enter ui-card group flex w-full items-center gap-3 p-2.5 text-left ${
                        isSelected ? 'ui-card-selected' : ''
                      }`}
                    >
                      <div
                        className="ui-panel-inner flex h-10 w-10 shrink-0 items-center justify-center bg-[var(--ui-bg)]"
                        style={{ border: `2px solid ${isSelected ? meta.color : meta.border}` }}
                      >
                        <WeaponIcon weaponId={weapon.id} className="h-5 w-5" color={meta.color} />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <div className="flex flex-wrap items-center gap-1.5 font-mono text-[12.5px] font-medium">
                            <span style={{ color: meta.color }}>{meta.label}</span>
                            {bonusPct > 0 && (
                              <>
                                <span aria-hidden="true" className="text-[var(--ui-text-faint)]">
                                  ·
                                </span>
                                <span className="tabular-nums text-[var(--ui-text-dim)]">
                                  +{bonusPct}%
                                </span>
                              </>
                            )}
                            {factionDef && (
                              <>
                                <span aria-hidden="true" className="text-[var(--ui-text-faint)]">
                                  ·
                                </span>
                                <span className="text-[var(--ui-text-dim)]">
                                  {factionDef.name}
                                </span>
                              </>
                            )}
                          </div>
                          <span
                            className="ui-tag shrink-0 border px-1.5 py-0.5 font-mono text-[11px] font-bold uppercase tracking-wider"
                            style={{
                              borderColor: !progress.isMax ? 'var(--fx-border)' : 'var(--ui-panel-edge)',
                              color: !progress.isMax ? 'var(--ui-accent)' : 'var(--ui-text-dim)',
                              backgroundColor: 'var(--ui-bg)',
                            }}
                          >
                            {!progress.isMax ? 'Leveling' : 'Max'}
                          </span>
                        </div>
                        <div className="font-mono text-[14px] font-bold leading-snug text-[var(--ui-text)]">
                          {weapon.name}
                        </div>
                        <div className="font-mono text-[13.5px]" style={{ color: meta.color }}>
                          {weapon.summary}
                        </div>
                        {mutator && (
                          <div
                            className="mt-1 border-l-2 bg-[var(--ui-bg)] px-2 py-0.5 font-mono text-[11.5px] leading-snug"
                            style={{ borderColor: meta.color }}
                          >
                            <span className="font-bold" style={{ color: meta.color }}>
                              {mutator.name}
                            </span>
                            {mutator.keyword && (
                              <span className="text-[var(--ui-text-dim)]">
                                {' '}
                                · {mutator.keyword}
                              </span>
                            )}
                            {mutator.rarity === 'legendary' && (
                              <span className="text-[#c084fc]">
                                {' '}
                                (+{mutator.purple.name})
                              </span>
                            )}
                            <span className="text-[var(--ui-text-dim)]">
                              {' '}
                              — {mutator.desc}
                            </span>
                          </div>
                        )}
                        {progress.xpRequired !== null ? (
                          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[11.5px] leading-none text-[var(--ui-text-dim)] tabular-nums">
                            <ProgressDots
                              pct={progress.pct}
                              color={nextMeta?.color ?? meta.color}
                              size="sm"
                              label={`${weapon.name} progress to ${nextMeta?.label ?? 'next tier'}`}
                            />
                            <span>
                              {Math.floor(progress.currentXp)}/{progress.xpRequired} XP ({Math.round(progress.pct)}%{nextMeta ? ` → ${nextMeta.label}` : ''})
                            </span>
                          </div>
                        ) : (
                          <div
                            className="mt-1 font-mono text-[11.5px] font-semibold leading-none"
                            style={{ color: meta.color }}
                          >
                            {meta.label} · Max Rank
                          </div>
                        )}
                      </div>

                      <div className="flex shrink-0 flex-col items-center gap-1">
                        {index < 4 && (
                          <InputGlyph
                            keyboard={String(index + 1)}
                            gamepadConnected={gamepadConnected}
                            className="text-[var(--ui-text-dim)]"
                          />
                        )}
                        <div
                          aria-hidden="true"
                          className="ui-panel-inner flex h-6 w-6 shrink-0 items-center justify-center border-2"
                          style={{
                            borderColor: isSelected ? meta.color : 'var(--ui-panel-edge)',
                            backgroundColor: isSelected ? meta.color : 'var(--ui-bg)',
                          }}
                        >
                          {isSelected && <PixelIcon name="check" className="h-3.5 w-3.5 text-[var(--ui-bg)]" />}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Reroll Weapons button */}
              <button
                type="button"
                onClick={handleReroll}
                disabled={!canReroll}
                aria-label={`Reroll weapons for ${WEAPON_REROLL_COST} Shards`}
                className="ms-header ui-btn-secondary flex h-10 w-full items-center justify-center gap-2 text-[13px] font-bold uppercase tracking-wide"
              >
                <PixelIcon name="refresh" className="h-3.5 w-3.5" />
                <span>Reroll Weapons</span>
                <span className="inline-flex items-center gap-1 font-mono text-[13px] tabular-nums">
                  <PixelIcon name="gem" className="h-3 w-3" />
                  {WEAPON_REROLL_COST}
                </span>
              </button>
            </div>
          ) : activeTab === 'gear' ? (
            <div
              id="cache-panel-gear"
              role="tabpanel"
              aria-labelledby="cache-tab-gear"
              className="space-y-2.5"
            >
              {/* Starting Perk selector (keeps perk rarity tier colors) */}
              <div className="ui-panel-inner bg-[var(--ui-panel)] p-2.5">
                <div className="mb-1.5 flex items-center justify-between gap-2 font-mono text-[14px] font-semibold">
                  <span className="inline-flex items-center gap-1.5 text-[var(--ui-text)]">
                    <PixelIcon
                      name="sparkles"
                      className="h-3.5 w-3.5"
                      style={{ color: 'var(--ui-accent)' }}
                    />
                    Starting Perk
                  </span>
                  <span
                    className="text-[13px] font-normal"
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
                  <div className="grid grid-cols-1 gap-2">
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
                          className={`ui-card flex min-h-[44px] w-full items-center gap-2.5 px-2.5 py-2 text-left ${
                            isSelected ? 'ui-card-selected' : ''
                          }`}
                        >
                          <div
                            className="ui-panel-inner flex h-7 w-7 shrink-0 items-center justify-center bg-[var(--ui-bg)]"
                            style={{ border: `1px solid ${meta.border}` }}
                          >
                            {isSelected ? (
                              <PixelIcon name="check" className="h-3.5 w-3.5 text-[var(--ui-text)]" />
                            ) : (
                              <PerkCategoryIcon
                                category={card.category}
                                color={meta.color}
                                className="h-3.5 w-3.5"
                              />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="line-clamp-2 break-words font-mono text-[14px] font-bold leading-snug text-[var(--ui-text)]">
                                {card.name}
                              </span>
                              <div className="flex shrink-0 items-center gap-1">
                                <PerkClassBadge classId={card.classId} compact />
                                <span
                                  className="ui-tag shrink-0 border px-1.5 py-0.5 font-mono text-[11px] font-bold uppercase tracking-wider"
                                  style={{
                                    borderColor: !progress.isMax ? 'var(--fx-border)' : 'var(--ui-panel-edge)',
                                    color: !progress.isMax ? 'var(--ui-accent)' : 'var(--ui-text-dim)',
                                    backgroundColor: 'var(--ui-bg)',
                                  }}
                                >
                                  {!progress.isMax ? 'Leveling' : 'Max'}
                                </span>
                              </div>
                            </div>
                            <div
                              className="line-clamp-2 break-words font-mono text-[12px] font-semibold leading-snug"
                              style={{ color: meta.color }}
                            >
                              {meta.label} · {card.summary}
                            </div>
                            {progress.xpRequired !== null ? (
                              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[11.5px] leading-none text-[var(--ui-text-dim)] tabular-nums">
                                <ProgressDots
                                  pct={progress.pct}
                                  color={nextMeta?.color ?? meta.color}
                                  size="sm"
                                  label={`${card.name} progress to ${nextMeta?.label ?? 'next tier'}`}
                                />
                                <span>
                                  {Math.floor(progress.currentXp)}/{progress.xpRequired} XP ({Math.round(progress.pct)}%{nextMeta ? ` → ${nextMeta.label}` : ''})
                                </span>
                              </div>
                            ) : (
                              <div
                                className="mt-1 font-mono text-[11.5px] font-semibold leading-none"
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
              className="space-y-2.5"
            >
              {/* Pre-run Loadout consumables */}
              <div className="ui-panel-inner bg-[var(--ui-panel)] p-2.5">
                <div className="mb-1.5 flex items-center justify-between gap-2 font-mono text-[14px] font-semibold">
                  <span className="text-[var(--ui-text)]">Consumables</span>
                  <span className="text-[13px] font-normal tabular-nums text-[var(--ui-text-dim)]">
                    Cost: <span style={{ color: 'var(--ui-accent)' }}>{loadoutCost}</span> · Banked:{' '}
                    <span className="text-[var(--ui-text)]">{bankedShards}</span>
                  </span>
                </div>

                <div className="flex flex-col gap-1.5">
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
                        className={`ui-card flex w-full items-center gap-2.5 px-2.5 py-2 text-left ${
                          isActive ? 'ui-card-selected' : ''
                        }`}
                      >
                        <div
                          className="ui-panel-inner flex h-7 w-7 shrink-0 items-center justify-center border bg-[var(--ui-bg)]"
                          style={{
                            borderColor: isActive ? 'var(--ui-accent)' : 'var(--ui-panel-edge)',
                          }}
                        >
                          {isActive ? (
                            <PixelIcon
                              name="check"
                              className="h-3.5 w-3.5"
                              style={{ color: 'var(--ui-accent)' }}
                            />
                          ) : (
                            <LoadoutIcon id={def.id} active={false} />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="truncate font-mono text-[14px] font-bold leading-tight text-[var(--ui-text)]">
                            {def.name}
                          </div>
                          <div className="truncate font-mono text-[13px] leading-tight text-[var(--ui-text-dim)]">
                            {def.description}
                          </div>
                        </div>
                        <span
                          className={`inline-flex shrink-0 items-center gap-0.5 font-mono text-[14px] font-bold tabular-nums ${
                            isActive
                              ? 'text-[var(--ui-accent)]'
                              : canAfford
                              ? 'text-[var(--ui-text)]'
                              : 'text-[var(--ui-locked)]'
                          }`}
                        >
                          <PixelIcon name="gem" className="h-3 w-3" />
                          {def.cost}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Fixed bottom Deploy primary button */}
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
              className="ms-header ui-btn flex h-12 w-full items-center justify-center gap-2 px-5 text-[14px] font-bold uppercase tracking-wider"
            >
              <PixelIcon name="play" className="h-4 w-4" />
              <span>Deploy</span>
              {loadoutCost > 0 && (
                <span className="ui-tag ml-1 inline-flex items-center gap-1 bg-[var(--ui-bg)] px-1.5 py-0.5 font-mono text-[13px] font-bold tabular-nums text-[var(--ui-text)]">
                  <PixelIcon name="gem" className="h-3 w-3" />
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
