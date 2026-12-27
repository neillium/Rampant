import { CLASS_MASTERY_DEFS } from '../game/classes';
import { getPerkTierMeta, getTierProgressView } from '../game/perkLevels';
import { HudSnapshot, isBossRoomNumber, ROUNDS_PER_ACT } from '../game/types';
import { FactionResultBanner } from './FactionResultBanner';
import { PerkCategoryIcon } from './PerkCategoryIcon';
import { PixelIcon } from './PixelIcon';
import { ProgressDots } from './ProgressDots';

interface VictoryOverlayProps {
  hud: HudSnapshot;
  onReturnToHub: () => void;
  onRestart: () => void;
}

export function VictoryOverlay({ hud, onReturnToHub, onRestart }: VictoryOverlayProps) {
  const depthLabel =
    hud.bonusDepth > 0
      ? `Act ${hud.act} Boss + ${hud.bonusDepth} Bonus ${hud.bonusDepth === 1 ? 'Room' : 'Rooms'}`
      : isBossRoomNumber(hud.room)
      ? `Act ${hud.act} Boss`
      : `Act ${hud.act} · Round ${hud.roundInAct}/${ROUNDS_PER_ACT}`;

  const hasRightColumn =
    Boolean(hud.newlyMasteredClass) ||
    hud.postExfilProgress.length > 0 ||
    hud.newlyUnlockedPerks.length > 0 ||
    hud.perks.length > 0;

  return (
    <div className="ms-menu-bg safe-top safe-bottom absolute inset-0 z-30 flex items-center justify-center overflow-hidden px-4 py-4 font-mono text-[#ECE6D4] md:px-8">
      <div aria-hidden="true" className="ms-menu-glitch absolute inset-0 z-0" />

      <div
        className={`px-panel relative z-10 flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-none border-2 border-neutral-700 bg-[#0b101a]/95 ${
          hasRightColumn ? 'max-w-[520px] md:max-w-[880px] lg:max-w-[940px]' : 'max-w-[520px] md:max-w-[620px]'
        }`}
      >
        {/* Pinned Header with Title + Run Telemetry Strip */}
        <div className="flex shrink-0 flex-col items-center justify-between gap-3 border-b-2 border-neutral-800/80 px-5 py-4 text-center md:flex-row md:px-7 md:text-left">
          <div>
            <p
              className="font-mono text-[13px] font-semibold uppercase tracking-wide md:text-[14px]"
              style={{ color: 'var(--fx-primary)' }}
            >
              Tether Extracted · {depthLabel}
            </p>
            <h2 className="ms-header px-text-shadow mt-1 text-2xl tracking-wider text-[#ECE6D4] sm:text-3xl">
              Extracted
            </h2>
          </div>

          <div className="grid w-full max-w-[340px] grid-cols-3 divide-x divide-neutral-800 border border-neutral-800 bg-[#090d16] py-2 text-center md:w-auto md:min-w-[300px]">
            <div className="px-3">
              <div className="font-mono text-[12px] text-neutral-400">Kills</div>
              <div className="mt-0.5 font-mono text-lg font-bold tabular-nums text-[#ECE6D4]">
                {hud.kills}
              </div>
            </div>
            <div className="px-3">
              <div className="font-mono text-[12px] text-neutral-400">Perks</div>
              <div
                className="mt-0.5 font-mono text-lg font-bold tabular-nums"
                style={{ color: 'var(--fx-primary)' }}
              >
                {hud.perks.length}
              </div>
            </div>
            <div className="px-3">
              <div className="font-mono text-[12px] text-neutral-400">Score</div>
              <div className="mt-0.5 font-mono text-lg font-bold tabular-nums text-[#ECE6D4]">
                {hud.score}
              </div>
            </div>
          </div>
        </div>

        {/* Scrollable Body: 2-Column Desktop Split */}
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 md:px-7 md:py-5">
          <div
            className={
              hasRightColumn
                ? 'grid grid-cols-1 gap-5 md:grid-cols-12 md:items-start'
                : 'space-y-3.5'
            }
          >
            {/* Left Column: Payout, Faction Reputation, Contract */}
            <div className={hasRightColumn ? 'space-y-3.5 text-left md:col-span-5' : 'space-y-3.5 text-left'}>
              <div className="px-panel-inner rounded-none border border-neutral-800 bg-[#090d16] px-4 py-4 text-center md:text-left">
                <div className="font-mono text-[13px] uppercase tracking-wider text-neutral-400">
                  Banked This Run
                </div>
                <div className="mt-1 flex items-center justify-center gap-2 font-mono text-3xl font-bold tabular-nums text-[#ECE6D4] md:justify-start">
                  <PixelIcon
                    name="gem"
                    className="h-6 w-6"
                    style={{ color: 'var(--fx-primary)' }}
                  />
                  <span>+{hud.extractedShards}</span>
                </div>
                <div className="mt-1 font-mono text-[14px] tabular-nums text-neutral-400">
                  Total Banked: <span className="font-semibold text-neutral-200">{hud.bankedShards} Shards</span>
                </div>
              </div>

              {hud.lastFactionResult && (
                <FactionResultBanner result={hud.lastFactionResult} className="mt-0" />
              )}

              {hud.activeContract && (
                <div
                  className="px-panel-inner rounded-none border px-3.5 py-2.5 text-left font-mono text-[13px]"
                  style={{
                    borderColor: hud.activeContract.completed ? '#34d399' : 'var(--fx-border)',
                    backgroundColor: '#090d16',
                  }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold uppercase tracking-wider" style={{ color: 'var(--fx-primary)' }}>
                      Contract: {hud.activeContract.title}
                    </span>
                    <span
                      className="font-bold tabular-nums"
                      style={{ color: hud.activeContract.completed ? '#34d399' : '#eab308' }}
                    >
                      {hud.activeContract.completed ? 'COMPLETED (+25% Shards · +35 Rep)' : 'FAILED / INCOMPLETE'}
                    </span>
                  </div>
                  <div className="mt-0.5 text-neutral-400">
                    {hud.activeContract.description}
                  </div>
                </div>
              )}
            </div>

            {/* Right Column: Season Gear XP, Unlocked Perks, Run Build */}
            {hasRightColumn && (
              <div className="space-y-4 text-left md:col-span-7">
                {hud.newlyMasteredClass && (() => {
                  const m = CLASS_MASTERY_DEFS[hud.newlyMasteredClass];
                  return (
                    <div
                      className="px-panel-inner rounded-none border-2 px-3.5 py-2.5 font-mono"
                      style={{ borderColor: m.color, backgroundColor: '#090d16' }}
                    >
                      <div
                        className="text-[11.5px] font-bold uppercase tracking-wider"
                        style={{ color: m.color }}
                      >
                        ★ Roster Mastery Unlocked · {m.name}
                      </div>
                      <div className="mt-0.5 text-[13px] font-bold text-[#ECE6D4]">
                        Account-Wide Bonus Active: {m.bonusLabel} (All Classes)
                      </div>
                    </div>
                  );
                })()}
                {hud.postExfilProgress.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between font-mono text-[13px] font-bold uppercase tracking-wider text-[#ECE6D4]">
                      <span>Season Gear XP</span>
                      <span className="text-[12px] font-normal text-neutral-400">
                        Committed on Exfil
                      </span>
                    </div>
                    {hud.postExfilProgress.map((item) => {
                      const progress = getTierProgressView(item.newTier, item.newXp);
                      const prevMeta = getPerkTierMeta(item.prevTier);
                      const meta = progress.tierMeta;
                      const nextMeta = progress.nextTierMeta;
                      return (
                        <div
                          key={`${item.kind}-${item.id}`}
                          style={{ borderColor: meta.border, backgroundColor: '#090d16' }}
                          className="px-panel-inner rounded-none border px-3.5 py-2.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[13px]">
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="truncate font-bold text-[#ECE6D4]">{item.name}</span>
                                {item.isFactionWeapon && (
                                  <span className="px-tag rounded-none border border-neutral-700 bg-[#070a12] px-1.5 py-0.25 text-[11px] font-bold uppercase tracking-wide text-neutral-300">
                                    Faction
                                  </span>
                                )}
                                {(item.catchUpBonusPct ?? 0) > 0 && (
                                  <span className="px-tag rounded-none border border-cyan-400/70 bg-cyan-950/60 px-1.5 py-0.25 text-[10.5px] font-bold uppercase tracking-wide text-cyan-300">
                                    CATCH-UP +{item.catchUpBonusPct}%
                                  </span>
                                )}
                              </div>
                              <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[12px]">
                                {item.leveledUp ? (
                                  <span className="font-bold">
                                    <span style={{ color: prevMeta.color }}>{prevMeta.label}</span>
                                    <span className="mx-1 text-neutral-400">→</span>
                                    <span style={{ color: meta.color }}>{meta.label} ↑</span>
                                  </span>
                                ) : (
                                  <span className="font-bold" style={{ color: meta.color }}>
                                    {meta.label}
                                  </span>
                                )}
                                <span className="text-neutral-500">·</span>
                                <span className="tabular-nums text-neutral-400">
                                  {item.kind === 'weapon' ? 'Loadout Weapon' : 'Starting Perk'}
                                </span>
                              </div>
                            </div>
                            <div className="shrink-0 text-right font-mono tabular-nums">
                              <div className="text-[13px] font-bold" style={{ color: 'var(--fx-primary)' }}>
                                +{Math.round(item.xpAwarded)} XP
                              </div>
                              <div className="text-[11.5px] text-neutral-400">
                                {Math.round(item.combatXp)}+{Math.round(item.exfilBonusXp)} Exfil
                              </div>
                            </div>
                          </div>
                          {progress.xpRequired !== null ? (
                            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-neutral-800/80 pt-1.5 font-mono text-[12px] tabular-nums text-neutral-300">
                              <div className="flex items-center gap-2">
                                <ProgressDots
                                  pct={progress.pct}
                                  color={nextMeta?.color ?? meta.color}
                                  size="sm"
                                  label={`${item.name} XP to ${nextMeta?.label ?? 'next tier'}`}
                                />
                                <span>
                                  {Math.floor(progress.currentXp)}/{progress.xpRequired} XP ({Math.round(progress.pct)}%)
                                </span>
                              </div>
                              <span className="text-neutral-400">
                                {Math.ceil(progress.remainingXp)} left →{' '}
                                <span style={{ color: nextMeta?.color }}>{nextMeta?.label}</span>
                              </span>
                            </div>
                          ) : (
                            <div
                              className="mt-2 border-t border-neutral-800/80 pt-1.5 font-mono text-[12px] font-bold"
                              style={{ color: meta.color }}
                            >
                              {meta.label} · Max Season Rank
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {hud.newlyUnlockedPerks.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-1.5 font-mono text-[13px] font-bold uppercase tracking-wider text-[#ECE6D4]">
                      <PixelIcon name="lock-open" className="h-3.5 w-3.5" style={{ color: 'var(--fx-primary)' }} />
                      <span>Unlocked ({hud.newlyUnlockedPerks.length})</span>
                    </div>
                    <div
                      className={`grid grid-cols-1 gap-2 ${
                        hud.newlyUnlockedPerks.length > 1 ? 'lg:grid-cols-2' : ''
                      }`}
                    >
                      {hud.newlyUnlockedPerks.map((perk, idx) => {
                        const meta = getPerkTierMeta(perk.rarity);
                        return (
                          <div
                            key={`${perk.id}-${idx}`}
                            style={{
                              borderColor: meta.border,
                              backgroundColor: meta.bg,
                              animationDelay: `${idx * 140}ms`,
                            }}
                            className="animate-unlock-reveal px-panel-inner flex items-center gap-3 rounded-none border-2 px-3 py-2"
                          >
                            <div
                              className="px-slot flex h-9 w-9 shrink-0 items-center justify-center rounded-none bg-[#070a12]"
                              style={{ border: `1px solid ${meta.border}` }}
                            >
                              <PerkCategoryIcon
                                category={perk.category}
                                color={meta.color}
                                className="h-4.5 w-4.5"
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5 font-mono text-[11.5px] font-bold tracking-wider">
                                <span style={{ color: meta.color }}>{meta.label.toUpperCase()}</span>
                                <span className="text-[#ECE6D4]">
                                  {perk.leveledFromTier ? '· UPGRADED' : '· UNLOCKED'}
                                </span>
                              </div>
                              <div className="truncate font-mono text-[13px] font-bold text-[#ECE6D4]">
                                {perk.name}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {hud.perks.length > 0 && (
                  <div className="px-panel-inner rounded-none border border-neutral-800 bg-[#090d16] px-3.5 py-3">
                    <div className="mb-2 flex items-center justify-between font-mono text-[13px] font-bold uppercase tracking-wider text-neutral-300">
                      <span>Run Build</span>
                      <span className="tabular-nums text-neutral-400">{hud.perks.length} Perks</span>
                    </div>
                    <div
                      className={`max-h-36 overflow-y-auto pr-1 md:max-h-[220px] ${
                        hud.perks.length > 3
                          ? 'grid grid-cols-1 gap-x-4 gap-y-1.5 sm:grid-cols-2'
                          : 'space-y-1.5'
                      }`}
                    >
                      {hud.perks.map((perk) => (
                        <div
                          key={perk.id}
                          className="flex items-center justify-between gap-2 border-b border-neutral-800/60 pb-1 font-mono text-[13.5px] last:border-b-0 sm:border-b-0 sm:pb-0"
                        >
                          <span className="truncate text-neutral-200">{perk.name}</span>
                          <span
                            className="shrink-0 tabular-nums"
                            style={{ color: getPerkTierMeta(perk.rarity).color }}
                          >
                            {perk.summary}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Pinned Footer Actions */}
        <div className="grid shrink-0 grid-cols-1 gap-3 border-t-2 border-neutral-800/80 bg-[#0b101a] px-5 py-4 sm:grid-cols-2 md:px-7">
          <button
            type="button"
            onClick={onReturnToHub}
            className="ms-header ms-btn-hub-primary inline-flex h-12 w-full items-center justify-center gap-2 rounded-none px-6 text-[13.5px] font-bold uppercase tracking-wide whitespace-nowrap text-[#06090f] transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ECE6D4]"
          >
            <PixelIcon name="arrow-left" className="h-4.5 w-4.5 shrink-0" />
            Return to Hub
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="ms-header px-btn inline-flex h-12 w-full items-center justify-center gap-2 rounded-none border-2 border-neutral-600 bg-[#090d16] px-6 text-[13.5px] font-bold uppercase tracking-wide whitespace-nowrap text-[#ECE6D4] transition hover:border-neutral-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--fx-primary)]"
          >
            <PixelIcon name="rotate-ccw" className="h-4 w-4 shrink-0 text-neutral-300" />
            Play Again
          </button>
        </div>
      </div>
    </div>
  );
}
