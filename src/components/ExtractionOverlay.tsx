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
    <div className="safe-top safe-bottom absolute inset-0 z-30 flex items-center justify-center bg-[#070a12]/94 px-4 py-4 font-mono text-[#ECE6D4] md:px-8">
      <div className="px-panel flex max-h-[92dvh] w-full max-w-[460px] flex-col overflow-hidden rounded-none border-2 border-neutral-700 bg-[#0b101a] md:max-w-[780px] lg:max-w-[840px]">
        {/* Pinned Header */}
        <div className="shrink-0 border-b-2 border-neutral-800/80 px-5 pt-4 pb-3 text-center md:flex md:items-center md:justify-between md:px-7 md:text-left">
          <div>
            <p
              className="font-mono text-[13px] font-semibold uppercase tracking-wide"
              style={{ color: 'var(--fx-primary)' }}
            >
              {fromBonusRoom
                ? `Bonus Room ${hud.bonusDepth} Cleared`
                : `Act ${hud.act} Boss Silenced`}
            </p>
            <h2 className="ms-header px-text-shadow mt-0.5 text-lg tracking-wider text-[#ECE6D4] sm:text-xl md:text-2xl">
              {pushingToNextAct ? 'Extract or Push On?' : 'Extract or Push Deeper?'}
            </h2>
          </div>
          {fromBonusRoom && (
            <p className="mt-1 font-mono text-[13px] tabular-nums text-neutral-300 md:mt-0">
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
              <div className="px-panel-inner flex items-center justify-between gap-3 rounded-none border border-neutral-800 bg-[#090d16] px-3.5 py-2.5">
                <div className="flex items-center gap-2.5">
                  <PixelIcon
                    name="gem"
                    className="h-5 w-5 shrink-0"
                    style={{ color: 'var(--fx-primary)' }}
                  />
                  <div>
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-mono text-2xl font-bold leading-none tabular-nums text-[#ECE6D4]">
                        +{projectedShards}
                      </span>
                      <span className="font-mono text-[12.5px] text-neutral-400">Shards</span>
                    </div>
                    {hasBonusMult && (
                      <div className="mt-0.5 font-mono text-[11.5px] leading-tight tabular-nums text-emerald-400">
                        {hud.shards}
                        {greedMult > 1 ? ` × ${multLabel} Greed` : ''}
                        {contractCompleted ? ' × 1.25 Contract' : ''}
                      </div>
                    )}
                  </div>
                </div>

                <div className="text-right font-mono text-[13px] tabular-nums text-neutral-400">
                  <div>Vault</div>
                  <div className="font-bold text-neutral-200">{hud.bankedShards}</div>
                </div>
              </div>

              {/* Faction Contract strip */}
              {hud.activeContract && (
                <div
                  title={`${hud.activeContract.title}: ${hud.activeContract.description}`}
                  className="px-panel-inner flex items-center justify-between gap-2 whitespace-nowrap rounded-none border bg-[#090d16] px-3 py-2 font-mono text-[12.5px]"
                  style={{
                    borderColor: contractCompleted ? '#34d399' : 'var(--fx-border)',
                  }}
                >
                  <span
                    className="min-w-0 truncate font-bold"
                    style={{ color: contractCompleted ? '#34d399' : 'var(--fx-primary)' }}
                  >
                    {hud.activeContract.title}
                  </span>
                  <span
                    className="shrink-0 font-bold tabular-nums"
                    style={{ color: contractCompleted ? '#34d399' : '#eab308' }}
                  >
                    {contractCompleted
                      ? '✓ +25% · +35 REP'
                      : `${hud.activeContract.currentValue}/${hud.activeContract.targetValue}`}
                  </span>
                </div>
              )}

              {/* "SO CLOSE" Upgrade Progress Bar */}
              <div className="px-panel-inner rounded-none border border-neutral-800 bg-[#090d16] px-3.5 py-2.5">
                {soClose.status === 'all-maxed' ? (
                  <div
                    className="text-center font-mono text-[13px] font-semibold md:text-left"
                    style={{ color: 'var(--fx-primary)' }}
                  >
                    All permanent upgrades maxed out
                  </div>
                ) : soClose.status === 'all-affordable' ? (
                  <div
                    className="text-center font-mono text-[13px] font-semibold md:text-left"
                    style={{ color: 'var(--fx-primary)' }}
                  >
                    Upgrade ready to buy in your Vault
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between gap-2 font-mono text-[13px]">
                      <span className="truncate font-semibold text-[#ECE6D4]">
                        {soClose.upgrade?.name} Lv {soClose.nextLevel}
                      </span>
                      <span className="shrink-0 tabular-nums text-neutral-300">
                        {hud.bankedShards}
                        <span style={{ color: 'var(--fx-primary)' }}>+{projectedShards}</span>/
                        {soClose.cost}
                      </span>
                    </div>

                    <div className="px-bar relative mt-1.5 h-2.5 w-full overflow-hidden rounded-none border border-neutral-700 bg-[#070a12]">
                      <div
                        className="px-bar-fill h-full transition-[width] duration-300"
                        style={{
                          width: `${soClose.projectedPct}%`,
                          backgroundColor: 'var(--fx-primary)',
                          opacity: soClose.wouldUnlock ? 1 : 0.65,
                        }}
                      />
                      <div
                        className="px-bar-fill absolute inset-y-0 left-0 bg-[#ECE6D4]/45 transition-[width] duration-300"
                        style={{ width: `${soClose.bankedPct}%` }}
                      />
                    </div>

                    <div
                      className="mt-1.5 font-mono text-[12px] font-semibold"
                      style={{ color: soClose.wouldUnlock ? 'var(--fx-primary)' : '#d4d4d4' }}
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
                <span className="inline-flex items-center gap-1.5 text-[#ECE6D4]">
                  <PixelIcon name="lock" className="h-3.5 w-3.5 text-neutral-400" />
                  Unsecured Loot
                </span>
                <span className="tabular-nums text-neutral-300">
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
                        className="px-panel-inner flex items-center gap-2.5 rounded-none border px-2.5 py-1.5"
                      >
                        <div
                          className="px-slot flex h-7 w-7 shrink-0 items-center justify-center rounded-none bg-[#070a12]"
                          style={{ border: `1px solid ${meta.border}` }}
                        >
                          <PerkCategoryIcon
                            category={perk.category}
                            color={meta.color}
                            className="h-3.5 w-3.5"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="truncate font-mono text-[13.5px] font-bold leading-tight text-[#ECE6D4]">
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
                <p className="px-panel-inner rounded-none border border-neutral-800 bg-[#090d16] px-3.5 py-3 font-mono text-[13px] text-neutral-400">
                  No unsecured perks this run.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Pinned Action Buttons */}
        <div className="grid shrink-0 grid-cols-1 gap-3 border-t-2 border-neutral-800/80 bg-[#0b101a] px-5 py-4 md:grid-cols-2 md:px-7">
          <button
            type="button"
            onClick={onExtract}
            className="ms-btn-hub-primary flex min-h-[52px] w-full flex-col items-center justify-center rounded-none px-5 py-2 text-[#06090f] transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ECE6D4]"
          >
            <span className="ms-header flex items-center gap-1.5 text-[14px] font-bold tracking-wide uppercase">
              <PixelIcon name="shield-check" className="h-4.5 w-4.5" />
              EXTRACT · 8s SURGE
            </span>
            <span className="font-mono text-[12.5px] font-medium tabular-nums opacity-85">
              Bank +{projectedShards} Shards
              {unsecuredPerks.length > 0
                ? ` · Unlock ${unsecuredPerks.length} ${unsecuredPerks.length === 1 ? 'perk' : 'perks'}`
                : ' safely'}
            </span>
          </button>

          <button
            type="button"
            onClick={onPushDeeper}
            className="px-btn flex min-h-[52px] w-full flex-col items-center justify-center rounded-none border-2 border-neutral-600 bg-[#090d16] px-5 py-2 text-[#ECE6D4] transition hover:border-neutral-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--fx-primary)]"
          >
            <span className="ms-header flex items-center gap-1.5 text-[13.5px] font-bold tracking-wide uppercase">
              <PixelIcon name="flame" className="h-4 w-4 text-neutral-300" />
              {pushingToNextAct ? `PUSH ON · ACT ${nextAct}` : 'PUSH DEEPER'}
            </span>
            <span className="font-mono text-[12px] tabular-nums text-neutral-400">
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
