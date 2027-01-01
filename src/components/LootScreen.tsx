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
import { InputGlyph } from './InputGlyph';
import { PerkCategoryIcon } from './PerkCategoryIcon';
import { PerkClassBadge } from './PerkClassBadge';
import { PixelIcon } from './PixelIcon';
import { SynergyBuildStrip } from './SynergyBuildStrip';
import { TUNER_PERK_LINE, TunerDialogBox } from './TutorialPrompt';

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
  gamepadConnected?: boolean;
  tutorialUnsecuredNote?: boolean;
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
  gamepadConnected = false,
  tutorialUnsecuredNote = false,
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
    !tutorialUnsecuredNote &&
    (sectorLootSource === 'crate' || sectorLootSource === 'terminal') &&
    Boolean(onSalvage);
  const showBailoutSlot = !sectorLootSource && roomCleared >= 2 && !isBossReward && !isWindfallBonus;
  const canEmergencyExtract =
    showBailoutSlot && bailoutAvailable && Boolean(onEmergencyExtract);
  const emergencyShards = Math.round(shards * 0.6);

  return (
    <div className="safe-top safe-bottom ui-modal-backdrop absolute inset-0 z-30 flex items-center justify-center overflow-y-auto px-4 py-4 font-mono text-[var(--ui-text)]">
      <div className="flex w-full max-w-[520px] flex-col">
        <div className="mb-5 text-center">
          <p className="inline-flex items-center justify-center gap-1.5 font-mono text-[14px] font-semibold uppercase tracking-wide text-[var(--ui-accent)]">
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
          <h2 className="ms-header px-text-shadow mt-1 text-2xl tracking-wider text-[var(--ui-text)] sm:text-3xl">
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
          <p className="mt-1 font-mono text-[14px] text-[var(--ui-text-dim)]">
            {sectorLootSource === 'trap_crate'
              ? `Choose 1 of ${choices.length} mods · Guaranteed upgrade option`
              : sectorLootSource
              ? `Choose 1 of ${choices.length} mods · New starts Gray · Owned upgrades +1 tier`
              : nextIsBoss
              ? `Tap one card to face the Act ${act} Boss`
              : `Tap one card to choose Sector for Act ${act} · Round ${roundInAct + 1}/${ROUNDS_PER_ACT}`}
          </p>
          {tutorialUnsecuredNote && (
            <div className="mt-3 flex justify-center text-left">
              <TunerDialogBox
                text={TUNER_PERK_LINE}
                gamepadConnected={gamepadConnected}
              />
            </div>
          )}
          {rerollsLeft > 0 && onReroll && (
            <button
              type="button"
              data-shortcut-key="r"
              onClick={onReroll}
              aria-label={`Reroll loot (${rerollsLeft} left)`}
              className="ms-header ui-btn-secondary mt-3 inline-flex items-center gap-1.5 px-3.5 py-1.5 text-[13px] font-bold uppercase"
            >
              <PixelIcon name="refresh" className="h-3.5 w-3.5 text-[var(--ui-text-dim)]" />
              Reroll Loot ({rerollsLeft} left)
              <InputGlyph
                keyboard="R"
                gamepadConnected={gamepadConnected}
                className="ml-0.5 text-[var(--ui-text-dim)]"
              />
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
                data-shortcut-key={index < 4 ? String(index + 1) : undefined}
                onClick={() => onSelect(card)}
                aria-label={`${card.name} — ${meta.label} — ${card.summary}`}
                style={{
                  borderColor: meta.border,
                  backgroundColor: meta.bg,
                  animationDelay: `${index * 65}ms`,
                }}
                className="animate-card-enter ui-card group relative flex w-full items-center gap-4 p-4 text-left"
              >
                {index < 4 && (
                  <InputGlyph
                    keyboard={String(index + 1)}
                    gamepadConnected={gamepadConnected}
                    className="pointer-events-none absolute right-2 top-2 text-[var(--ui-text-dim)]"
                  />
                )}
                <div
                  className="ui-panel-inner flex h-12 w-12 shrink-0 items-center justify-center bg-[var(--ui-bg)]"
                  style={{ borderColor: meta.border }}
                >
                  <PerkCategoryIcon category={card.category} color={meta.color} className="h-6 w-6" />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 font-mono text-[13px] font-medium">
                    {card.isUpgrade && fromMeta && fromStacks !== null ? (
                      <span
                        className="ui-tag inline-flex items-center gap-1 bg-[var(--ui-bg)] px-1.5 py-0.25 text-[12px] font-bold uppercase tracking-wide"
                        style={{ borderColor: meta.border }}
                      >
                        <span style={{ color: fromMeta.color }}>
                          {fromMeta.label.toUpperCase()}
                        </span>
                        <span className="text-[var(--ui-text-dim)]">→</span>
                        <span style={{ color: meta.color }}>
                          {meta.label.toUpperCase()}
                        </span>
                        <span className="text-[var(--ui-text-dim)]">·</span>
                        <span className="text-[var(--ui-text)] tabular-nums">
                          x{fromStacks} → x{toStacks}
                        </span>
                      </span>
                    ) : sectorLootSource && toTier === 'gray' ? (
                      <span
                        className="ui-tag inline-flex items-center gap-1 bg-[var(--ui-bg)] px-1.5 py-0.25 text-[12px] font-bold uppercase tracking-wide"
                        style={{ borderColor: meta.border, color: meta.color }}
                      >
                        <span>NEW ({meta.label.toUpperCase()})</span>
                        <span className="text-[var(--ui-text-dim)]">·</span>
                        <span className="text-[var(--ui-text)] tabular-nums">x{toStacks}</span>
                      </span>
                    ) : (
                      <>
                        <span style={{ color: meta.color }}>{meta.label}</span>
                        <span aria-hidden="true" className="text-[var(--ui-text-faint)]">
                          ·
                        </span>
                        <span className="text-[var(--ui-text-dim)] tabular-nums">x{toStacks}</span>
                      </>
                    )}
                    <span aria-hidden="true" className="text-[var(--ui-text-faint)]">
                      ·
                    </span>
                    <span className="text-[var(--ui-text-dim)]">
                      {getCategoryLabel(card.category, classId)}
                    </span>
                    {card.classId && (
                      <PerkClassBadge classId={card.classId} compact />
                    )}
                    {card.unsecured && (
                      <>
                        <span aria-hidden="true" className="text-[var(--ui-text-faint)]">
                          ·
                        </span>
                        <span className="inline-flex items-center gap-0.5 font-semibold tracking-wide text-[var(--ui-text)]">
                          <PixelIcon name="lock" className="h-3 w-3" />
                          UNSECURED
                        </span>
                      </>
                    )}
                  </div>
                  <div className="mt-0.5 font-mono text-[15px] font-bold leading-snug text-[var(--ui-text)]">
                    {card.name}
                  </div>
                  <div
                    className="font-mono text-[13px] font-semibold"
                    style={{ color: meta.color }}
                  >
                    {card.summary}
                  </div>
                  <div className="mt-0.5 font-mono text-[14px] leading-snug text-[var(--ui-text-dim)]">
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
                            className="ui-tag inline-flex items-center gap-1 bg-[var(--ui-bg)] px-1.5 py-0.5 font-mono text-[11px] font-bold uppercase tracking-wide"
                            style={{ borderColor: syn.color, color: syn.color }}
                          >
                            <PixelIcon name="sparkles" className="h-3 w-3 shrink-0" />
                            <span>SYNERGY · {syn.name}:</span>
                            <span className="font-normal normal-case text-[var(--ui-text)]">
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
          <div className="mt-3.5 pt-3">
            <hr className="ui-divider mb-3" />
            <button
              type="button"
              data-modal-cancel="true"
              data-shortcut-key="s"
              onClick={onSalvage}
              aria-label="Salvage for 15 shards"
              className="ui-btn-secondary flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left"
              style={{ borderColor: 'var(--ui-ok)', backgroundColor: 'var(--ui-ok-bg)' }}
            >
              <span className="inline-flex items-center gap-1.5 font-mono text-[13px] font-bold uppercase tracking-wide text-[var(--ui-ok)]">
                <PixelIcon name="refresh" className="h-3.5 w-3.5 shrink-0 text-[var(--ui-ok)]" />
                Salvage (+15 Shards)
                <InputGlyph
                  keyboard="S"
                  gamepad="B"
                  gamepadConnected={gamepadConnected}
                  className={`ml-0.5 ${
                    gamepadConnected ? '' : 'text-[var(--ui-text-dim)]'
                  }`}
                />
              </span>
              <span className="font-mono text-[12px] text-[var(--ui-text-dim)]">
                Skip mod · Keep pool odds
              </span>
            </button>
          </div>
        )}

        {showBailoutSlot && (
          <div className="mt-4 flex flex-col items-center gap-1.5 pt-3">
            <hr className="ui-divider mb-1.5 w-full" />
            {canEmergencyExtract ? (
              confirmExtract ? (
                <div
                  className="ui-panel-inner flex w-full items-center justify-between gap-2 px-3 py-2"
                  style={{
                    borderColor: 'var(--ui-danger-border)',
                    backgroundColor: 'var(--ui-danger-bg)',
                  }}
                >
                  <div className="min-w-0 text-left">
                    <div className="font-mono text-[13px] font-bold text-[var(--ui-danger-text)]">
                      Consume Emergency Bailout?
                    </div>
                    <div className="font-mono text-[12px] text-[var(--ui-text-dim)] tabular-nums">
                      Keep +{emergencyShards} Shards (60%) &amp; secure all perks · 0.7x Rep
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setConfirmExtract(false)}
                      aria-label="Cancel emergency bailout"
                      className="ui-btn-secondary px-2.5 py-1.5 font-mono text-[12px] font-semibold"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => onEmergencyExtract?.()}
                      aria-label="Confirm emergency bailout now"
                      className="ui-btn-danger px-2.5 py-1.5 font-mono text-[12px] font-bold uppercase"
                    >
                      Bail Out Now
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmExtract(true)}
                  aria-label="Trigger emergency bailout"
                  className="ui-btn-danger flex w-full flex-col gap-0.5 px-3.5 py-2 text-left sm:flex-row sm:items-center sm:justify-between sm:gap-2"
                >
                  <span className="inline-flex items-center gap-1.5 font-mono text-[13px] font-bold uppercase tracking-wide text-[var(--ui-danger-text)]">
                    <PixelIcon name="logout" className="h-3.5 w-3.5 shrink-0" />
                    Trigger Emergency Bailout
                  </span>
                  <span className="font-mono text-[12px] text-[var(--ui-text-dim)] tabular-nums">
                    Keep 60% Shards (+{emergencyShards}) &amp; secure perks
                  </span>
                </button>
              )
            ) : (
              <div
                aria-disabled="true"
                className="ui-panel-inner flex w-full cursor-not-allowed items-center justify-between gap-2 px-3.5 py-2 text-left"
                style={{
                  borderColor: 'var(--ui-locked-border)',
                  backgroundColor: 'var(--ui-locked-bg)',
                  color: 'var(--ui-locked-text)',
                }}
              >
                <span className="inline-flex items-center gap-1.5 font-mono text-[12.5px] font-semibold text-[var(--ui-locked-text)]">
                  <PixelIcon name="lock" className="h-3.5 w-3.5 shrink-0 text-[var(--ui-locked)]" />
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
