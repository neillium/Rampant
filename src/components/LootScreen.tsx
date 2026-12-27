import { useState } from 'react';
import type { ClassId } from '../game/classes';
import {
  getPerkTierMeta,
  getPerkTierStacks,
  PerkTier,
  rarityToPerkTier,
} from '../game/perkLevels';
import { getSynergiesCompletedByPerk } from '../game/synergies';
import {
  getActForRoom,
  getCategoryLabel,
  getRoundInAct,
  isBossRoomNumber,
  LootCard,
  ROUNDS_PER_ACT,
} from '../game/types';
import { PerkCategoryIcon } from './PerkCategoryIcon';
import { PerkClassBadge } from './PerkClassBadge';
import { PixelIcon } from './PixelIcon';
import { SynergyBuildStrip } from './SynergyBuildStrip';

interface LootScreenProps {
  roomCleared: number;
  isBossReward?: boolean;
  isWindfallBonus?: boolean;
  sectorLootSource?: 'crate' | 'terminal' | 'trap_crate' | null;
  rerollsLeft?: number;
  choices: LootCard[];
  ownedPerkIds?: string[];
  shards: number;
  classId?: ClassId;
  bailoutAvailable?: boolean;
  onSelect: (card: LootCard) => void;
  onReroll?: () => void;
  onSalvage?: () => void;
  onEmergencyExtract?: () => void;
}

export function LootScreen({
  roomCleared,
  isBossReward = false,
  isWindfallBonus = false,
  sectorLootSource = null,
  rerollsLeft = 0,
  choices,
  ownedPerkIds = [],
  shards,
  classId = 'conduit',
  bailoutAvailable = false,
  onSelect,
  onReroll,
  onSalvage,
  onEmergencyExtract,
}: LootScreenProps) {
  const [confirmExtract, setConfirmExtract] = useState(false);
  const act = getActForRoom(roomCleared);
  const roundInAct = Math.min(ROUNDS_PER_ACT, getRoundInAct(roomCleared));
  const nextIsBoss = isBossRoomNumber(roomCleared + 1);
  const showSalvageSlot =
    (sectorLootSource === 'crate' || sectorLootSource === 'terminal') && Boolean(onSalvage);
  const showBailoutSlot = !sectorLootSource && roomCleared >= 2 && !isBossReward && !isWindfallBonus;
  const canEmergencyExtract =
    showBailoutSlot && bailoutAvailable && Boolean(onEmergencyExtract);
  const emergencyShards = Math.round(shards * 0.6);

  return (
    <div className="safe-top safe-bottom absolute inset-0 z-30 flex items-center justify-center overflow-y-auto bg-[#070a12]/94 px-4 py-4 font-mono text-[#ECE6D4]">
      <div className="flex w-full max-w-[520px] flex-col">
        <div className="mb-5 text-center">
          <p
            className="inline-flex items-center justify-center gap-1.5 font-mono text-[14px] font-semibold uppercase tracking-wide"
            style={{ color: 'var(--fx-primary)' }}
          >
            {isWindfallBonus ? (
              <>
                <PixelIcon name="sparkles" className="h-3.5 w-3.5" />
                WINDFALL · Bonus Card
              </>
            ) : sectorLootSource === 'terminal' ? (
              `CORRUPTED TERMINAL · ${shards} Shards`
            ) : sectorLootSource === 'trap_crate' ? (
              `TRAP AMBUSH CLEARED · ${shards} Shards`
            ) : sectorLootSource === 'crate' ? (
              `DATA CRATE · ${shards} Shards`
            ) : (
              `${
                isBossReward
                  ? `Act ${act} Boss Defeated`
                  : `Act ${act} · Round ${roundInAct}/${ROUNDS_PER_ACT} Cleared`
              } · ${shards} Shards`
            )}
          </p>
          <h2 className="ms-header px-text-shadow mt-1 text-2xl tracking-wider text-[#ECE6D4] sm:text-3xl">
            {isWindfallBonus
              ? 'Bonus Loot Card'
              : sectorLootSource === 'terminal'
              ? 'Terminal Mod Draft'
              : sectorLootSource === 'trap_crate'
              ? 'Upgrade Mod Draft'
              : sectorLootSource === 'crate'
              ? 'Cache Mod Draft'
              : isBossReward
              ? 'Claim Boss Loot'
              : 'Choose an Upgrade'}
          </h2>
          <p className="mt-1 font-mono text-[14px] text-neutral-400">
            {sectorLootSource === 'trap_crate'
              ? `Choose 1 of ${choices.length} mods · Guaranteed upgrade option`
              : sectorLootSource
              ? `Choose 1 of ${choices.length} mods · New starts Gray · Owned upgrades +1 tier`
              : nextIsBoss
              ? `Tap one card to face the Act ${act} Boss`
              : `Tap one card to choose Sector for Act ${act} · Round ${roundInAct + 1}/${ROUNDS_PER_ACT}`}
          </p>
          {rerollsLeft > 0 && onReroll && (
            <button
              type="button"
              onClick={onReroll}
              className="ms-header px-btn mt-3 inline-flex items-center gap-1.5 rounded-none border-2 border-neutral-600 bg-[#0b101a] px-3.5 py-1.5 text-[13px] font-bold uppercase text-[#ECE6D4] transition hover:border-neutral-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--fx-primary)]"
            >
              <PixelIcon name="refresh" className="h-3.5 w-3.5 text-neutral-300" />
              Reroll Loot ({rerollsLeft} left)
            </button>
          )}
        </div>

        <div className="mb-3">
          <SynergyBuildStrip ownedPerkIds={ownedPerkIds} classId={classId} compact />
        </div>

        {/* Perk cards preserve 5-tier rarity colors */}
        <div className="flex flex-col gap-3">
          {choices.map((card, index) => {
            const toTier: PerkTier = card.toTier ?? rarityToPerkTier(card.rarity);
            const meta = getPerkTierMeta(toTier);
            const toStacks = card.stacks ?? getPerkTierStacks(toTier);
            const fromMeta =
              card.isUpgrade && card.fromTier ? getPerkTierMeta(card.fromTier) : null;
            const fromStacks =
              card.isUpgrade && card.fromTier
                ? (card.fromStacks ?? getPerkTierStacks(card.fromTier))
                : null;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => onSelect(card)}
                style={{
                  borderColor: meta.border,
                  backgroundColor: meta.bg,
                  animationDelay: `${index * 65}ms`,
                }}
                className="animate-card-enter px-card group flex w-full items-center gap-4 rounded-none border-2 p-4 text-left transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ECE6D4]"
              >
                <div
                  className="px-slot flex h-12 w-12 shrink-0 items-center justify-center rounded-none bg-[#070a12]"
                  style={{ border: `2px solid ${meta.border}` }}
                >
                  <PerkCategoryIcon category={card.category} color={meta.color} className="h-6 w-6" />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 font-mono text-[13px] font-medium">
                    {card.isUpgrade && fromMeta && fromStacks !== null ? (
                      <span
                        className="inline-flex items-center gap-1 rounded-none border px-1.5 py-0.25 text-[12px] font-bold uppercase tracking-wide bg-[#070a12]"
                        style={{ borderColor: meta.border }}
                      >
                        <span style={{ color: fromMeta.color }}>
                          {fromMeta.label.toUpperCase()}
                        </span>
                        <span className="text-neutral-400">→</span>
                        <span style={{ color: meta.color }}>
                          {meta.label.toUpperCase()}
                        </span>
                        <span className="text-neutral-400">·</span>
                        <span className="text-[#ECE6D4] tabular-nums">
                          x{fromStacks} → x{toStacks}
                        </span>
                      </span>
                    ) : sectorLootSource && toTier === 'gray' ? (
                      <span
                        className="inline-flex items-center gap-1 rounded-none border px-1.5 py-0.25 text-[12px] font-bold uppercase tracking-wide bg-[#070a12]"
                        style={{ borderColor: meta.border, color: meta.color }}
                      >
                        <span>NEW ({meta.label.toUpperCase()})</span>
                        <span className="text-neutral-400">·</span>
                        <span className="text-[#ECE6D4] tabular-nums">x{toStacks}</span>
                      </span>
                    ) : (
                      <>
                        <span style={{ color: meta.color }}>{meta.label}</span>
                        <span aria-hidden="true" className="text-neutral-500">
                          ·
                        </span>
                        <span className="text-neutral-300 tabular-nums">x{toStacks}</span>
                      </>
                    )}
                    <span aria-hidden="true" className="text-neutral-500">
                      ·
                    </span>
                    <span className="text-neutral-300">
                      {getCategoryLabel(card.category, classId)}
                    </span>
                    {card.classId && (
                      <PerkClassBadge classId={card.classId} compact />
                    )}
                    {card.unsecured && (
                      <>
                        <span aria-hidden="true" className="text-neutral-500">
                          ·
                        </span>
                        <span className="inline-flex items-center gap-0.5 font-semibold tracking-wide text-neutral-200">
                          <PixelIcon name="lock" className="h-3 w-3" />
                          UNSECURED
                        </span>
                      </>
                    )}
                  </div>
                  <div className="mt-0.5 font-mono text-[15px] font-bold leading-snug text-[#ECE6D4]">
                    {card.name}
                  </div>
                  <div
                    className="font-mono text-[13px] font-semibold"
                    style={{ color: meta.color }}
                  >
                    {card.summary}
                  </div>
                  <div className="mt-0.5 font-mono text-[14px] leading-snug text-neutral-300">
                    {card.detail}
                  </div>
                  {(() => {
                    const completedSynergies = getSynergiesCompletedByPerk(
                      card.baseId,
                      ownedPerkIds
                    );
                    if (completedSynergies.length === 0) return null;
                    return (
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {completedSynergies.map((syn) => (
                          <span
                            key={syn.id}
                            className="inline-flex items-center gap-1 rounded-none border px-1.5 py-0.5 font-mono text-[11px] font-bold uppercase tracking-wide bg-[#060910]"
                            style={{ borderColor: syn.color, color: syn.color }}
                          >
                            <PixelIcon name="sparkles" className="h-3 w-3 shrink-0" />
                            <span>SYNERGY · {syn.name}:</span>
                            <span className="font-normal normal-case text-[#ECE6D4]">
                              {syn.toast}
                            </span>
                          </span>
                        ))}
                      </div>
                    );
                  })()}
                </div>
              </button>
            );
          })}
        </div>

        {showSalvageSlot && onSalvage && (
          <div className="mt-3.5 border-t border-neutral-800/80 pt-3">
            <button
              type="button"
              data-modal-cancel="true"
              onClick={onSalvage}
              className="px-btn flex w-full items-center justify-between gap-2 rounded-none border-2 border-emerald-500/55 bg-[#091315] px-3.5 py-2.5 text-left transition hover:border-emerald-400 hover:bg-emerald-950/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
            >
              <span className="inline-flex items-center gap-1.5 font-mono text-[13px] font-bold uppercase tracking-wide text-emerald-300">
                <PixelIcon name="refresh" className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                Salvage (+15 Shards)
              </span>
              <span className="font-mono text-[12px] text-neutral-300">
                Skip mod · Keep pool odds
              </span>
            </button>
          </div>
        )}

        {showBailoutSlot && (
          <div className="mt-4 flex flex-col items-center gap-1.5 border-t border-neutral-800/80 pt-3">
            {canEmergencyExtract ? (
              confirmExtract ? (
                <div className="px-panel-inner flex w-full items-center justify-between gap-2 rounded-none border-2 border-amber-500/70 bg-amber-950/35 px-3 py-2">
                  <div className="min-w-0 text-left">
                    <div className="font-mono text-[13px] font-bold text-amber-300">
                      Consume Emergency Bailout?
                    </div>
                    <div className="font-mono text-[12px] text-neutral-300 tabular-nums">
                      Keep +{emergencyShards} Shards (60%) &amp; secure all perks · 0.7x Rep
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setConfirmExtract(false)}
                      className="px-btn rounded-none border border-neutral-600 bg-[#0b101a] px-2.5 py-1.5 font-mono text-[12px] font-semibold text-neutral-300 transition hover:border-neutral-400 hover:text-white"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => onEmergencyExtract?.()}
                      className="px-btn rounded-none border border-amber-300 bg-amber-400 px-2.5 py-1.5 font-mono text-[12px] font-bold uppercase text-[#06090f] transition hover:brightness-110"
                    >
                      Bail Out Now
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmExtract(true)}
                  className="px-btn flex w-full flex-col gap-0.5 rounded-none border-2 border-amber-500/60 bg-[#0d121d] px-3.5 py-2 text-left transition hover:border-amber-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 sm:flex-row sm:items-center sm:justify-between sm:gap-2"
                >
                  <span className="inline-flex items-center gap-1.5 font-mono text-[13px] font-bold uppercase tracking-wide text-amber-300">
                    <PixelIcon name="logout" className="h-3.5 w-3.5 shrink-0" />
                    Trigger Emergency Bailout
                  </span>
                  <span className="font-mono text-[12px] text-neutral-300 tabular-nums">
                    Keep 60% Shards (+{emergencyShards}) &amp; secure perks
                  </span>
                </button>
              )
            ) : (
              <div
                aria-disabled="true"
                className="px-panel-inner flex w-full cursor-not-allowed items-center justify-between gap-2 rounded-none border border-neutral-800 bg-[#090d16]/85 px-3.5 py-2 text-left opacity-70"
              >
                <span className="inline-flex items-center gap-1.5 font-mono text-[12.5px] font-semibold text-neutral-400">
                  <PixelIcon name="lock" className="h-3.5 w-3.5 shrink-0 text-neutral-500" />
                  <span>
                    No Bailout Tether Equipped — Reach the Act Boss to Extract
                  </span>
                </span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
