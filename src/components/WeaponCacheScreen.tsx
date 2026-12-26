import { useEffect, useMemo, useState } from 'react';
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
} from '../game/perkLevels';
import { EquippedWeapon, GameMode, LootCard } from '../game/types';
import { WEAPON_REROLL_COST } from '../game/weapons';
import { DeployModeModal } from './DeployModeModal';
import { PerkCategoryIcon } from './PerkCategoryIcon';
import { PerkClassBadge } from './PerkClassBadge';
import { PixelIcon } from './PixelIcon';
import { ProgressDots } from './ProgressDots';
import { WeaponIcon } from './WeaponIcon';

export interface WeaponCacheDeployState {
  canDeploy: boolean;
  weaponName: string | null;
  loadoutCost: number;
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
  onDeployStateChange?: (state: WeaponCacheDeployState) => void;
}

type CacheTab = 'weapon' | 'gear';

function LoadoutIcon({ id, active }: { id: LoadoutId; active: boolean }) {
  const cls = `h-4 w-4 shrink-0 ${active ? 'text-[var(--fx-primary)]' : 'text-neutral-400'}`;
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
    style: { color: active ? 'var(--fx-primary)' : '#a3a3a3' },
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
  onSelectFaction,
  onSelectGameMode,
  onPick,
  onReroll,
  onBack,
  gamepadConnected = false,
  embedded = false,
  hideDeployButton = false,
  onDeployStateChange,
}: WeaponCacheScreenProps) {
  const canReroll = bankedShards >= WEAPON_REROLL_COST;
  const startingPerkOptions = useMemo(
    () => getUnlockedStartingPerks(unlockedPerkKeys, perkProgress, classId),
    [unlockedPerkKeys, perkProgress, classId]
  );

  const [activeTab, setActiveTab] = useState<CacheTab>('weapon');
  const [selectedWeaponIndex, setSelectedWeaponIndex] = useState(0);
  const [contractsExpanded, setContractsExpanded] = useState(false);
  const [selectedPerkId, setSelectedPerkId] = useState<string | null>(null);
  const [loadout, setLoadout] = useState<LoadoutSelection>(() => createEmptyLoadout());
  const [modeModalOpen, setModeModalOpen] = useState(false);

  // Clear incompatible starting perk when switching characters
  useEffect(() => {
    setSelectedPerkId((prev) =>
      prev && !startingPerkOptions.some((c) => c.id === prev) ? null : prev
    );
  }, [startingPerkOptions]);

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
    startingPerkOptions.find((card) => card.id === selectedPerkId) ?? null;

  const loadoutCost = getLoadoutCost(loadout);
  const activeConsumableCount = Object.values(loadout).filter(Boolean).length;
  const gearBadgeCount = (selectedPerk ? 1 : 0) + activeConsumableCount;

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

  const handleDeploy = () => {
    if (!selectedWeapon) return;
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
      canDeploy: Boolean(selectedWeapon),
      weaponName: selectedWeapon?.name ?? null,
      loadoutCost,
      deploy: () => {
        if (!selectedWeapon) return;
        onPick(selectedWeapon, selectedPerk, loadout);
      },
    });
  }, [onDeployStateChange, selectedWeapon, selectedPerk, loadout, loadoutCost, onPick]);

  const content = (
    <div
      className={
        embedded
          ? 'flex h-full min-h-0 w-full flex-col font-mono text-[#ECE6D4]'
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
                className="ms-header px-btn flex h-9 items-center gap-1.5 rounded-none border-2 border-neutral-600 bg-[#090d16] px-3 text-[13px] font-bold uppercase text-[#ECE6D4] transition hover:border-neutral-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--fx-primary)]"
              >
                <PixelIcon name="arrow-left" className="h-3.5 w-3.5 text-neutral-300" />
                Back
              </button>

              <div
                className="flex items-center gap-1.5 font-mono text-[13px] font-bold tabular-nums text-[#ECE6D4]"
                aria-label={`Banked Shards: ${bankedShards}`}
              >
                <PixelIcon name="gem" className="h-3.5 w-3.5" style={{ color: 'var(--fx-primary)' }} />
                <span>{bankedShards} Shards</span>
              </div>
            </div>

            {/* Fixed heading */}
            <div className="mb-2 shrink-0 text-center">
              <p className="font-mono text-[12px] uppercase tracking-[0.12em] text-neutral-400">
                Pre-Run Loadout
              </p>
              <h2 className="ms-header px-text-shadow mt-0.5 text-lg tracking-wider text-[#ECE6D4] sm:text-xl">
                Faction &amp; Weapon
              </h2>
            </div>
          </>
        )}

        {/* Fixed 2-tab switcher */}
        <div
          className="px-panel-inner mb-1.5 grid shrink-0 grid-cols-2 gap-1 rounded-none border border-neutral-800 bg-[#070a12] p-1"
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
            style={
              activeTab === 'weapon'
                ? { borderColor: 'var(--fx-primary)', color: '#ECE6D4' }
                : undefined
            }
            className={`ms-header flex h-9 items-center justify-center gap-1.5 rounded-none border-2 text-[13px] font-bold uppercase tracking-wider transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--fx-primary)] ${
              activeTab === 'weapon'
                ? 'px-btn bg-[#101726]'
                : 'border-transparent bg-transparent text-neutral-400 hover:text-neutral-200'
            }`}
          >
            {gamepadConnected && (
              <span className="px-tag rounded-none border border-neutral-600 bg-[#070a12] px-1 py-0.5 font-mono text-[11px] font-bold leading-none text-neutral-300">
                LT
              </span>
            )}
            <PixelIcon
              name="swords"
              className="h-3.5 w-3.5"
              style={{ color: activeTab === 'weapon' ? 'var(--fx-primary)' : undefined }}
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
            style={
              activeTab === 'gear'
                ? { borderColor: 'var(--fx-primary)', color: '#ECE6D4' }
                : undefined
            }
            className={`ms-header flex h-9 items-center justify-center gap-1.5 rounded-none border-2 text-[13px] font-bold uppercase tracking-wider transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--fx-primary)] ${
              activeTab === 'gear'
                ? 'px-btn bg-[#101726]'
                : 'border-transparent bg-transparent text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <PixelIcon
              name="package"
              className="h-3.5 w-3.5"
              style={{ color: activeTab === 'gear' ? 'var(--fx-primary)' : undefined }}
            />
            <span>Perk &amp; Gear</span>
            {gearBadgeCount > 0 && (
              <span
                aria-label={`${gearBadgeCount} active`}
                className="px-tag inline-flex h-4 min-w-[16px] items-center justify-center rounded-none px-1 font-mono text-[12px] font-bold leading-none tabular-nums text-[#06090f]"
                style={{ backgroundColor: 'var(--fx-primary)' }}
              >
                {gearBadgeCount}
              </span>
            )}
            {gamepadConnected && (
              <span className="px-tag rounded-none border border-neutral-600 bg-[#070a12] px-1 py-0.5 font-mono text-[11px] font-bold leading-none text-neutral-300">
                RT
              </span>
            )}
          </button>
        </div>

        {/* Scrollable body */}
        <div className="-mx-2 min-h-0 flex-1 overflow-y-auto px-2 py-2">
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
                  <div className="flex items-center justify-between px-0.5 font-mono text-[11.5px] uppercase tracking-wider text-neutral-400">
                    <span className="px-tag rounded-none border border-neutral-700 bg-[#070a12] px-1 py-0.5 font-bold leading-none text-neutral-300">
                      LB
                    </span>
                    <span>Cycle Faction</span>
                    <span className="px-tag rounded-none border border-neutral-700 bg-[#070a12] px-1 py-0.5 font-bold leading-none text-neutral-300">
                      RB
                    </span>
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
                        onClick={() => onSelectFaction(def.id)}
                        title={def.tagline}
                        style={{
                          borderColor: isSelected ? 'var(--fx-primary)' : undefined,
                        }}
                        className={`px-card flex flex-col items-start rounded-none border-2 p-2 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--fx-primary)] ${
                          isSelected
                            ? 'bg-[#0d1320]'
                            : 'border-neutral-800 bg-[#090d16] opacity-75 hover:border-neutral-600 hover:opacity-100'
                        }`}
                      >
                        <div className="flex w-full items-center justify-between gap-1">
                          <SmallFactionIcon id={def.id} active={isSelected} />
                          <span className="font-mono text-[13px] font-bold text-neutral-300">
                            R{rank}
                          </span>
                        </div>
                        <div className="mt-1 font-mono text-[13px] font-bold leading-tight text-[#ECE6D4]">
                          {def.name}
                        </div>
                        <div
                          className="mt-0.5 line-clamp-2 font-mono text-[12px] leading-tight"
                          style={{ color: isSelected ? 'var(--fx-primary)' : '#a3a3a3' }}
                        >
                          {def.traitLabel}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Collapsible 1-line Faction Run Contract toggle */}
              <div className="px-panel-inner rounded-none border border-neutral-800 bg-[#070b14]">
                <button
                  type="button"
                  aria-expanded={contractsExpanded}
                  onClick={() => setContractsExpanded((prev) => !prev)}
                  className="flex w-full items-center justify-between gap-2 px-2.5 py-2 text-left transition hover:bg-[#0d1320] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                >
                  <span className="flex min-w-0 items-center gap-1.5 text-[12.5px] font-bold tracking-wide text-amber-300">
                    <PixelIcon name="sparkles" className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                    <span className="truncate">
                      Faction Run Contract · +35 Rep · +25% Shards
                    </span>
                  </span>
                  {contractsExpanded ? (
                    <PixelIcon name="chevron-up" className="h-3.5 w-3.5 shrink-0 text-neutral-400" />
                  ) : (
                    <PixelIcon name="chevron-down" className="h-3.5 w-3.5 shrink-0 text-neutral-400" />
                  )}
                </button>

                {contractsExpanded && (
                  <div className="space-y-1.5 border-t border-neutral-800/80 px-2.5 py-2">
                    <p className="text-[12px] leading-snug text-neutral-400">
                      Each run rolls 1 seeded contract. Complete it and extract for the bonus payout:
                    </p>
                    <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                      {(FACTION_CONTRACT_DEFS[selectedFactionId] ?? []).map((c) => (
                        <div
                          key={c.title}
                          className="px-slot flex items-start gap-1.5 rounded-none border border-neutral-800/80 bg-[#0d1320] px-2 py-1 text-[12px]"
                        >
                          <span className="font-bold text-amber-400">•</span>
                          <div className="min-w-0">
                            <span className="font-semibold text-[#ECE6D4]">{c.title}:</span>{' '}
                            <span className="text-neutral-400">{c.desc}</span>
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
                  const factionDef = weapon.factionId
                    ? FACTION_DEFS.find((f) => f.id === weapon.factionId)
                    : null;
                  const isSelected = index === safeWeaponIndex;
                  return (
                    <button
                      key={`${weapon.id}-${weapon.rarity}-${index}`}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() => setSelectedWeaponIndex(index)}
                      style={{
                        borderColor: isSelected ? meta.color : meta.border,
                        backgroundColor: meta.bg,
                        animationDelay: `${index * 60}ms`,
                      }}
                      className={`animate-card-enter px-card group flex w-full items-center gap-3 rounded-none border-2 p-2.5 text-left transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ECE6D4] ${
                        isSelected ? 'brightness-110' : 'opacity-85 hover:opacity-100'
                      }`}
                    >
                      <div
                        className="px-slot flex h-10 w-10 shrink-0 items-center justify-center rounded-none bg-[#070a12]"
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
                                <span aria-hidden="true" className="text-neutral-500">
                                  ·
                                </span>
                                <span className="tabular-nums text-neutral-300">
                                  +{bonusPct}%
                                </span>
                              </>
                            )}
                            {factionDef && (
                              <>
                                <span aria-hidden="true" className="text-neutral-500">
                                  ·
                                </span>
                                <span className="text-neutral-300">
                                  {factionDef.name}
                                </span>
                              </>
                            )}
                          </div>
                          <span
                            className="px-tag shrink-0 rounded-none border px-1.5 py-0.5 font-mono text-[11px] font-bold uppercase tracking-wider"
                            style={{
                              borderColor: !progress.isMax ? 'var(--fx-border)' : 'rgba(115, 115, 115, 0.4)',
                              color: !progress.isMax ? 'var(--fx-primary)' : '#a3a3a3',
                              backgroundColor: 'rgba(10, 15, 24, 0.9)',
                            }}
                          >
                            {!progress.isMax ? 'Leveling' : 'Max'}
                          </span>
                        </div>
                        <div className="font-mono text-[14px] font-bold leading-snug text-[#ECE6D4]">
                          {weapon.name}
                        </div>
                        <div className="font-mono text-[13.5px]" style={{ color: meta.color }}>
                          {weapon.summary}
                        </div>
                        {progress.xpRequired !== null ? (
                          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[11.5px] leading-none text-neutral-300 tabular-nums">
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

                      <div
                        aria-hidden="true"
                        className="px-slot flex h-6 w-6 shrink-0 items-center justify-center rounded-none border-2"
                        style={{
                          borderColor: isSelected ? meta.color : 'rgba(115, 115, 115, 0.55)',
                          backgroundColor: isSelected ? meta.color : 'rgba(7, 10, 18, 0.8)',
                        }}
                      >
                        {isSelected && <PixelIcon name="check" className="h-3.5 w-3.5 text-[#06090f]" />}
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
                className={`ms-header px-btn flex h-10 w-full items-center justify-center gap-2 rounded-none border-2 text-[13px] font-bold uppercase tracking-wide focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--fx-primary)] ${
                  canReroll
                    ? 'border-neutral-600 bg-[#090d16] text-[#ECE6D4] hover:border-neutral-400'
                    : 'cursor-not-allowed border-neutral-800 bg-[#070a12] text-neutral-600'
                }`}
              >
                <PixelIcon name="refresh" className="h-3.5 w-3.5" />
                <span>Reroll Weapons</span>
                <span className="inline-flex items-center gap-1 font-mono text-[13px] tabular-nums">
                  <PixelIcon name="gem" className="h-3 w-3" />
                  {WEAPON_REROLL_COST}
                </span>
              </button>
            </div>
          ) : (
            <div
              id="cache-panel-gear"
              role="tabpanel"
              aria-labelledby="cache-tab-gear"
              className="space-y-2.5"
            >
              {/* Starting Perk selector (keeps perk rarity tier colors) */}
              <div className="px-panel-inner rounded-none border border-neutral-800 bg-[#0b101a] p-2.5">
                <div className="mb-1.5 flex items-center justify-between gap-2 font-mono text-[14px] font-semibold">
                  <span className="inline-flex items-center gap-1.5 text-[#ECE6D4]">
                    <PixelIcon
                      name="sparkles"
                      className="h-3.5 w-3.5"
                      style={{ color: 'var(--fx-primary)' }}
                    />
                    Starting Perk
                  </span>
                  <span className="text-[13px] font-normal text-neutral-400">
                    {selectedPerk ? 'Active from Room 1' : 'Optional · Pick 1'}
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
                      const isSelected = selectedPerk?.id === card.id;
                      return (
                        <button
                          key={card.id}
                          type="button"
                          onClick={() =>
                            setSelectedPerkId((prev) => (prev === card.id ? null : card.id))
                          }
                          aria-pressed={isSelected}
                          style={{
                            borderColor: isSelected ? meta.color : meta.border,
                            backgroundColor: isSelected ? meta.bg : '#070b12',
                          }}
                          className="px-card flex min-h-[44px] w-full items-center gap-2.5 rounded-none border-2 px-2.5 py-2 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ECE6D4]"
                        >
                          <div
                            className="px-slot flex h-7 w-7 shrink-0 items-center justify-center rounded-none bg-[#070a12]"
                            style={{ border: `1px solid ${meta.border}` }}
                          >
                            {isSelected ? (
                              <PixelIcon name="check" className="h-3.5 w-3.5 text-[#ECE6D4]" />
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
                              <span className="line-clamp-2 break-words font-mono text-[14px] font-bold leading-snug text-[#ECE6D4]">
                                {card.name}
                              </span>
                              <div className="flex shrink-0 items-center gap-1">
                                <PerkClassBadge classId={card.classId} compact />
                                <span
                                  className="px-tag shrink-0 rounded-none border px-1.5 py-0.5 font-mono text-[11px] font-bold uppercase tracking-wider"
                                  style={{
                                    borderColor: !progress.isMax ? 'var(--fx-border)' : 'rgba(115, 115, 115, 0.4)',
                                    color: !progress.isMax ? 'var(--fx-primary)' : '#a3a3a3',
                                    backgroundColor: 'rgba(10, 15, 24, 0.9)',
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
                              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[11.5px] leading-none text-neutral-300 tabular-nums">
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
                  <p className="font-mono text-[14px] text-neutral-400">
                    Extract with any perk to unlock it as a Starting Perk.
                  </p>
                )}
              </div>

              {/* Pre-run Loadout consumables */}
              <div className="px-panel-inner rounded-none border border-neutral-800 bg-[#0b101a] p-2.5">
                <div className="mb-1.5 flex items-center justify-between gap-2 font-mono text-[14px] font-semibold">
                  <span className="text-[#ECE6D4]">Consumables</span>
                  <span className="text-[13px] font-normal tabular-nums text-neutral-400">
                    Cost: <span style={{ color: 'var(--fx-primary)' }}>{loadoutCost}</span> · Banked:{' '}
                    <span className="text-[#ECE6D4]">{bankedShards}</span>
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
                        disabled={!canAfford}
                        onClick={() => toggleLoadout(def.id, def.cost)}
                        style={
                          isActive ? { borderColor: 'var(--fx-primary)' } : undefined
                        }
                        className={`px-card flex w-full items-center gap-2.5 rounded-none border-2 px-2.5 py-2 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--fx-primary)] ${
                          isActive
                            ? 'bg-[#0d1320]'
                            : canAfford
                            ? 'border-neutral-800 bg-[#080c14] hover:border-neutral-600'
                            : 'cursor-not-allowed border-neutral-900 bg-[#06090f] opacity-50'
                        }`}
                      >
                        <div
                          className="px-slot flex h-7 w-7 shrink-0 items-center justify-center rounded-none border bg-[#070a12]"
                          style={{
                            borderColor: isActive ? 'var(--fx-primary)' : 'rgb(64, 64, 64)',
                          }}
                        >
                          {isActive ? (
                            <PixelIcon
                              name="check"
                              className="h-3.5 w-3.5"
                              style={{ color: 'var(--fx-primary)' }}
                            />
                          ) : (
                            <LoadoutIcon id={def.id} active={false} />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="truncate font-mono text-[14px] font-bold leading-tight text-[#ECE6D4]">
                            {def.name}
                          </div>
                          <div className="truncate font-mono text-[13px] leading-tight text-neutral-400">
                            {def.description}
                          </div>
                        </div>
                        <span
                          className={`inline-flex shrink-0 items-center gap-0.5 font-mono text-[14px] font-bold tabular-nums ${
                            isActive
                              ? 'text-[var(--fx-primary)]'
                              : canAfford
                              ? 'text-[#ECE6D4]'
                              : 'text-neutral-600'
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
          <div className="mt-2.5 shrink-0 border-t-2 border-neutral-800/80 pt-2.5">
            <button
              type="button"
              disabled={!selectedWeapon}
              onClick={handleDeploy}
              aria-label={
                selectedWeapon
                  ? `Deploy with ${selectedWeapon.name}${
                      loadoutCost > 0 ? `, loadout cost ${loadoutCost} Shards` : ''
                    }`
                  : 'Deploy'
              }
              className={`ms-header ms-btn-hub-primary flex h-12 w-full items-center justify-center gap-2 rounded-none px-5 text-[14px] font-bold uppercase tracking-wider text-[#06090f] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ECE6D4] ${
                selectedWeapon
                  ? 'hover:brightness-110'
                  : 'cursor-not-allowed opacity-50'
              }`}
            >
              <PixelIcon name="play" className="h-4 w-4" />
              <span>Deploy</span>
              {loadoutCost > 0 && (
                <span className="ml-1 inline-flex items-center gap-1 rounded-none bg-black/20 px-1.5 py-0.5 font-mono text-[13px] font-bold tabular-nums">
                  <PixelIcon name="gem" className="h-3 w-3" />
                  {loadoutCost}
                </span>
              )}
            </button>
          </div>
        )}
      <DeployModeModal
        open={modeModalOpen}
        loadoutCost={loadoutCost}
        onConfirm={handleConfirmMode}
        onCancel={() => setModeModalOpen(false)}
      />
    </div>
  );

  if (embedded) return content;

  return (
    <div className="ms-menu-bg safe-top safe-bottom absolute inset-0 z-30 flex items-center justify-center overflow-hidden px-4 font-mono text-[#ECE6D4]">
      <div aria-hidden="true" className="ms-menu-glitch absolute inset-0 z-0" />
      {content}
    </div>
  );
}
