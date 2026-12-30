import { getSoCloseInfo } from '../game/meta';
import { getPerkTierMeta } from '../game/perkLevels';
import { HudSnapshot, TOTAL_ACTS } from '../game/types';
import { PerkCategoryIcon } from './PerkCategoryIcon';
import { PixelIcon } from './PixelIcon';
import { SynergyBuildStrip } from './SynergyBuildStrip';

interface ExtractionOverlayProps {
  hud: HudSnapshot;
  onExtract: () => void;
  onPushDeeper: () => void;
}

export function ExtractionOverlay({
  hud,
  onExtract,
  onPushDeeper,
}: ExtractionOverlayProps) {
  const fromBonusRoom = hud.isBonusRoom || hud.lastChestReward > 0;
  const pushingToNextAct = !fromBonusRoom && hud.act < TOTAL_ACTS;
  const nextAct = Math.min(TOTAL_ACTS, hud.act + 1);
  const nextBonusDepth = hud.bonusDepth + 1;
  const unsecuredPerks = hud.perks.filter((p) => Boolean(p.unsecured));
  const greedMult = hud.greedMultiplier || 1;
  const contractCompleted = Boolean(hud.activeContract?.completed);
  const effectiveShardMult = greedMult * (contractCompleted ? 1.25 : 1);
  const projectedShards = Math.round(hud.shards * effectiveShardMult);
  const multLabel = `${Number(greedMult.toFixed(2))}x`;
  const hasBonusMult = greedMult > 1 || contractCompleted;
  const soClose = getSoCloseInfo(hud.bankedShards, projectedShards, hud.upgrades);

  return (
    <div className="safe-top safe-bottom ui-modal-backdrop absolute inset-0 z-30 flex items-center justify-center px-4 py-4 font-mono text-[var(--ui-text)] md:px-8">
      <div className="ui-panel flex max-h-[92dvh] w-full max-w-[460px] flex-col overflow-hidden md:max-w-[780px] lg:max-w-[840px]">
        {/* Pinned Header */}
        <div className="shrink-0 border-b-2 border-[var(--ui-outline)] px-5 pt-4 pb-3 text-center md:flex md:items-center md:justify-between md:px-7 md:text-left">
          <div>
            <p className="font-mono text-[13px] font-semibold uppercase tracking-wide text-[var(--ui-accent)]">
              {fromBonusRoom
                ? `Bonus Room ${hud.bonusDepth} Cleared`
                : `Act ${hud.act} Boss Silenced`}
            </p>
            <h2 className="ms-header px-text-shadow mt-0.5 text-lg tracking-wider text-[var(--ui-text)] sm:text-xl md:text-2xl">
              {pushingToNextAct ? 'Extract or Push On?' : 'Extract or Push Deeper?'}
            </h2>
          </div>
          {fromBonusRoom && (
            <p className="mt-1 font-mono text-[13px] tabular-nums text-[var(--ui-text-dim)] md:mt-0">
              Bonus chest claimed: +{hud.lastChestReward} Shards
            </p>
          )}
        </div>

        {/* Scrollable Body */}
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 md:px-7 md:py-5">
          {hud.perks.length > 0 && (
            <div className="mb-3.5">
              <SynergyBuildStrip
                ownedPerkIds={hud.perks.map((p) => p.baseId)}
                classId={hud.classId}
                compact
              />
            </div>
          )}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-12 md:items-start">
            {/* Left Column: Shards, Contract, So Close Progress */}
            <div className="space-y-3 md:col-span-5">
              {/* Shards Summary Strip */}
              <div className="ui-panel-inner flex items-center justify-between gap-3 px-3.5 py-2.5">
                <div className="flex items-center gap-2.5">
                  <PixelIcon
                    name="gem"
                    className="h-5 w-5 shrink-0 text-[var(--ui-accent)]"
                  />
                  <div>
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-mono text-2xl font-bold leading-none tabular-nums text-[var(--ui-text)]">
                        +{projectedShards}
                      </span>
                      <span className="font-mono text-[12.5px] text-[var(--ui-text-dim)]">Shards</span>
                    </div>
                    {hasBonusMult && (
                      <div className="mt-0.5 font-mono text-[11.5px] leading-tight tabular-nums text-[var(--ui-ok)]">
                        {hud.shards}
                        {greedMult > 1 ? ` × ${multLabel} Greed` : ''}
                        {contractCompleted ? ' × 1.25 Contract' : ''}
                      </div>
                    )}
                  </div>
                </div>

                <div className="text-right font-mono text-[13px] tabular-nums text-[var(--ui-text-dim)]">
                  <div>Vault</div>
                  <div className="font-bold text-[var(--ui-text)]">{hud.bankedShards}</div>
                </div>
              </div>

              {/* Faction Contract strip */}
              {hud.activeContract && (
                <div
                  title={`${hud.activeContract.title}: ${hud.activeContract.description}`}
                  className="ui-panel-inner flex items-center justify-between gap-2 whitespace-nowrap px-3 py-2 font-mono text-[12.5px]"
                  style={{
                    borderColor: contractCompleted ? 'var(--ui-ok)' : 'var(--fx-border)',
                  }}
                >
                  <span
                    className="min-w-0 truncate font-bold"
                    style={{ color: contractCompleted ? 'var(--ui-ok)' : 'var(--ui-accent)' }}
                  >
                    {hud.activeContract.title}
                  </span>
                  <span
                    className="inline-flex shrink-0 items-center gap-1 font-bold tabular-nums"
                    style={{ color: contractCompleted ? 'var(--ui-ok)' : 'var(--ui-warn)' }}
                  >
                    {contractCompleted ? (
                      <>
                        <PixelIcon name="check" className="h-3 w-3" />
                        +25% · +35 REP
                      </>
                    ) : (
                      `${hud.activeContract.currentValue}/${hud.activeContract.targetValue}`
                    )}
                  </span>
                </div>
              )}

              {/* "SO CLOSE" Upgrade Progress Bar */}
              <div className="ui-panel-inner px-3.5 py-2.5">
                {soClose.status === 'all-maxed' ? (
                  <div className="text-center font-mono text-[13px] font-semibold text-[var(--ui-accent)] md:text-left">
                    All permanent upgrades maxed out
                  </div>
                ) : soClose.status === 'all-affordable' ? (
                  <div className="text-center font-mono text-[13px] font-semibold text-[var(--ui-accent)] md:text-left">
                    Upgrade ready to buy in your Vault
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between gap-2 font-mono text-[13px]">
                      <span className="truncate font-semibold text-[var(--ui-text)]">
                        {soClose.upgrade?.name} Lv {soClose.nextLevel}
                      </span>
                      <span className="shrink-0 tabular-nums text-[var(--ui-text-dim)]">
                        {hud.bankedShards}
                        <span className="text-[var(--ui-accent)]">+{projectedShards}</span>/
                        {soClose.cost}
                      </span>
                    </div>

                    <div className="ui-bar relative mt-1.5 h-2.5 w-full">
                      <div
                        className="ui-bar-fill h-full"
                        style={{
                          width: `${soClose.projectedPct}%`,
                          backgroundColor: 'var(--ui-accent)',
                          opacity: soClose.wouldUnlock ? 1 : 0.65,
                        }}
                      />
                      <div
                        className="ui-bar-fill absolute inset-y-0 left-0 bg-[var(--ui-text)] opacity-50"
                        style={{ width: `${soClose.bankedPct}%` }}
                      />
                    </div>

                    <div
                      className="mt-1.5 font-mono text-[12px] font-semibold"
                      style={{ color: soClose.wouldUnlock ? 'var(--ui-accent)' : 'var(--ui-text-dim)' }}
                    >
                      {soClose.wouldUnlock
                        ? `Extracting unlocks ${soClose.upgrade?.name} Lv ${soClose.nextLevel}!`
                        : `${soClose.shortfallAfterExtract} more Shards needed after extract`}
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Right Column: Unsecured Loot */}
            <div className="flex min-w-0 flex-col md:col-span-7">
              <div className="mb-1.5 flex items-center justify-between gap-2 font-mono text-[13px] font-semibold">
                <span className="inline-flex items-center gap-1.5 text-[var(--ui-text)]">
                  <PixelIcon name="lock" className="h-3.5 w-3.5 text-[var(--ui-text-dim)]" />
                  Unsecured Loot
                </span>
                <span className="tabular-nums text-[var(--ui-text-dim)]">
                  {unsecuredPerks.length}
                </span>
              </div>

              {unsecuredPerks.length > 0 ? (
                <div className="max-h-[120px] space-y-1.5 overflow-y-auto pr-1 md:max-h-[220px]">
                  {unsecuredPerks.map((perk) => {
                    const meta = getPerkTierMeta(perk.rarity);
                    return (
                      <div
                        key={perk.id}
                        style={{ borderColor: meta.border, backgroundColor: meta.bg }}
                        className="ui-panel-inner flex items-center gap-2.5 border-2 px-2.5 py-1.5"
                      >
                        <div
                          className="ui-panel-inner flex h-7 w-7 shrink-0 items-center justify-center bg-[var(--ui-bg)]"
                          style={{ borderColor: meta.border }}
                        >
                          <PerkCategoryIcon
                            category={perk.category}
                            color={meta.color}
                            className="h-3.5 w-3.5"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="truncate font-mono text-[13.5px] font-bold leading-tight text-[var(--ui-text)]">
                            {perk.name}
                          </div>
                        </div>
                        <span
                          className="shrink-0 font-mono text-[11.5px] font-bold tracking-wider"
                          style={{ color: meta.color }}
                        >
                          UNLOCKS
                        </span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="ui-panel-inner px-3.5 py-3 font-mono text-[13px] text-[var(--ui-text-dim)]">
                  No unsecured perks this run.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Pinned Action Buttons */}
        <div className="grid shrink-0 grid-cols-1 gap-3 border-t-2 border-[var(--ui-outline)] bg-[var(--ui-panel)] px-5 py-4 md:grid-cols-2 md:px-7">
          <button
            type="button"
            onClick={onExtract}
            aria-label="Extract with 8 second surge"
            className="ui-btn flex min-h-[52px] w-full flex-col items-center justify-center px-5 py-2"
          >
            <span className="ms-header flex items-center gap-1.5 text-[14px] font-bold tracking-wide uppercase">
              <PixelIcon name="shield-check" className="h-4.5 w-4.5" />
              EXTRACT · 8s SURGE
            </span>
            <span className="font-mono text-[12.5px] font-medium tabular-nums">
              Bank +{projectedShards} Shards
              {unsecuredPerks.length > 0
                ? ` · Unlock ${unsecuredPerks.length} ${unsecuredPerks.length === 1 ? 'perk' : 'perks'}`
                : ' safely'}
            </span>
          </button>

          <button
            type="button"
            onClick={onPushDeeper}
            aria-label={pushingToNextAct ? `Push on to Act ${nextAct}` : 'Push deeper into bonus room'}
            className="ui-btn-secondary flex min-h-[52px] w-full flex-col items-center justify-center px-5 py-2"
          >
            <span className="ms-header flex items-center gap-1.5 text-[13.5px] font-bold tracking-wide uppercase">
              <PixelIcon name="flame" className="h-4 w-4 text-[var(--ui-text-dim)]" />
              {pushingToNextAct ? `PUSH ON · ACT ${nextAct}` : 'PUSH DEEPER'}
            </span>
            <span className="font-mono text-[12px] tabular-nums text-[var(--ui-text-dim)]">
              {pushingToNextAct
                ? `Carry HP, perks & Shards into Act ${nextAct} · All-or-nothing`
                : `Bonus Room ${nextBonusDepth} · Chest +${hud.pendingBonusChest} Shards · All-or-nothing`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
