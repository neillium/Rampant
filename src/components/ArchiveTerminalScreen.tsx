import {
  getNextPerkTier,
  getPerkTierMeta,
  getPerkTierRank,
  getTierProgressView,
  ORPHANED_STABILIZER_DEF,
  PERK_TIER_ORDER,
  SeasonalCoreRecord,
  SEASONAL_CORE_XP_AWARDS,
  PROGRESSION_XP_AWARDS,
} from '../game/perkLevels';
import { PixelIcon } from './PixelIcon';

interface ArchiveTerminalScreenProps {
  seasonalCore: SeasonalCoreRecord;
  onBack?: () => void;
  embedded?: boolean;
}

/** Crisp 16x16 pixel-art Seasonal Core emblem: neutral slate housing with glowing cyan core. */
function SeasonalCoreEmblem({
  tierColor,
  isExotic,
  className = 'h-9 w-9',
}: {
  tierColor: string;
  isExotic: boolean;
  className?: string;
}) {
  const coreInner = isExotic ? '#C4B5FD' : '#3FE0E0';
  const coreCenter = '#FFFFFF';
  return (
    <svg
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={className}
      aria-hidden="true"
    >
      {/* Outer dark pixel outline */}
      <rect x="5" y="1" width="6" height="1" fill="#0B1020" />
      <rect x="3" y="2" width="2" height="1" fill="#0B1020" />
      <rect x="11" y="2" width="2" height="1" fill="#0B1020" />
      <rect x="2" y="3" width="1" height="2" fill="#0B1020" />
      <rect x="13" y="3" width="1" height="2" fill="#0B1020" />
      <rect x="1" y="5" width="1" height="6" fill="#0B1020" />
      <rect x="14" y="5" width="1" height="6" fill="#0B1020" />
      <rect x="2" y="11" width="1" height="2" fill="#0B1020" />
      <rect x="13" y="11" width="1" height="2" fill="#0B1020" />
      <rect x="3" y="13" width="2" height="1" fill="#0B1020" />
      <rect x="11" y="13" width="2" height="1" fill="#0B1020" />
      <rect x="5" y="14" width="6" height="1" fill="#0B1020" />

      {/* Neutral steel chassis ring */}
      <rect x="5" y="2" width="6" height="2" fill="#475569" />
      <rect x="5" y="12" width="6" height="2" fill="#334155" />
      <rect x="2" y="5" width="2" height="6" fill="#475569" />
      <rect x="12" y="5" width="2" height="6" fill="#334155" />
      <rect x="3" y="3" width="2" height="2" fill="#64748B" />
      <rect x="11" y="3" width="2" height="2" fill="#475569" />
      <rect x="3" y="11" width="2" height="2" fill="#334155" />
      <rect x="11" y="11" width="2" height="2" fill="#1E293B" />

      {/* Tier calibration pins */}
      <rect x="7" y="1" width="2" height="2" fill={tierColor} />
      <rect x="7" y="13" width="2" height="2" fill={tierColor} />
      <rect x="1" y="7" width="2" height="2" fill={tierColor} />
      <rect x="13" y="7" width="2" height="2" fill={tierColor} />

      {/* Inner containment well */}
      <rect x="4" y="4" width="8" height="8" fill="#090E1A" />
      <rect x="5" y="5" width="6" height="6" fill="#132238" />

      {/* Cyan / Exotic core crystal */}
      <rect x="6" y="5" width="4" height="6" fill={coreInner} />
      <rect x="5" y="6" width="6" height="4" fill={coreInner} />
      <rect x="7" y="6" width="2" height="4" fill={coreCenter} />
      <rect x="6" y="7" width="4" height="2" fill={coreCenter} />
    </svg>
  );
}

export function ArchiveTerminalScreen({
  seasonalCore,
  onBack,
  embedded = false,
}: ArchiveTerminalScreenProps) {
  const def = ORPHANED_STABILIZER_DEF;
  const progress = getTierProgressView(seasonalCore.tier, seasonalCore.xp);
  const currentMeta = progress.tierMeta;
  const currentEffect = def.tiers[seasonalCore.tier];
  const nextTier = getNextPerkTier(seasonalCore.tier);
  const nextEffect = nextTier ? def.tiers[nextTier] : null;
  const nextMeta = nextTier ? getPerkTierMeta(nextTier) : null;
  const currentRank = getPerkTierRank(seasonalCore.tier) + 1;
  const isExotic = seasonalCore.tier === 'exotic';

  const content = (
    <div
      className={
        embedded
          ? 'flex h-full min-h-0 w-full flex-col font-mono text-[var(--ui-text)]'
          : 'ui-panel relative z-10 flex max-h-[92dvh] w-full max-w-[780px] flex-col p-5'
      }
    >
      {/* Top Bar */}
      <div
        className={`flex shrink-0 flex-wrap items-center justify-between gap-3 border-b-2 border-[var(--ui-outline)] ${
          embedded ? 'pb-2.5' : 'pb-3.5'
        }`}
      >
        <div className="flex min-w-0 items-center gap-3">
          {!embedded && onBack && (
            <button
              type="button"
              onClick={onBack}
              aria-label="Back"
              className="ui-btn-secondary flex h-10 w-10 items-center justify-center"
            >
              <PixelIcon name="arrow-left" className="h-4.5 w-4.5" />
            </button>
          )}
          <div className="text-left sm:flex sm:items-baseline sm:gap-3">
            <h2 className="ms-header px-text-shadow text-lg tracking-wider text-[var(--ui-text)]">
              Archive
            </h2>
            <p className="mt-0.5 font-mono text-[13.5px] text-[var(--ui-text-dim)] sm:mt-0">
              Neutral Central Registry · Unaligned Hardware &amp; Field Records
            </p>
          </div>
        </div>

        <span
          className="ui-tag inline-flex items-center gap-1.5 px-2 py-0.5 font-mono text-[11.5px] font-bold uppercase tracking-wider"
          style={{
            borderColor: '#3FE0E0',
            backgroundColor: '#0B1826',
            color: '#3FE0E0',
          }}
        >
          <span>{def.seasonLabel}</span>
          <span className="text-[var(--ui-text-faint)]">·</span>
          <span className="text-[var(--ui-text)]">Neutral</span>
        </span>
      </div>

      {/* Main Content */}
      <div className="-mx-2 mt-2 flex-1 overflow-y-auto px-2 py-2">
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-[1.35fr_0.9fr]">
          {/* Dedicated Seasonal Core Card */}
          <section
            aria-label="Seasonal Core: Orphaned Stabilizer"
            className="ui-panel-inner flex flex-col p-4 text-left"
            style={{
              borderColor: isExotic ? '#C4B5FD' : currentMeta.border,
              backgroundColor: '#080D18',
            }}
          >
            {/* Header row */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <div
                  className="ui-panel-inner flex h-14 w-14 shrink-0 items-center justify-center border-2 bg-[var(--ui-bg)]"
                  style={{ borderColor: isExotic ? '#C4B5FD' : currentMeta.color }}
                >
                  <SeasonalCoreEmblem
                    tierColor={currentMeta.color}
                    isExotic={isExotic}
                    className="h-10 w-10"
                  />
                </div>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="ui-tag px-1.5 py-[1px] font-mono text-[11px] font-bold uppercase tracking-wider"
                      style={{
                        borderColor: '#3FE0E0',
                        backgroundColor: '#0B1A26',
                        color: '#3FE0E0',
                      }}
                    >
                      Always Active · Zero Inventory
                    </span>
                    <span
                      className="ui-tag px-1.5 py-[1px] font-mono text-[11px] font-bold uppercase tracking-wider"
                      style={{
                        borderColor: currentMeta.border,
                        backgroundColor: currentMeta.bg,
                        color: currentMeta.color,
                      }}
                    >
                      {currentMeta.label} · R{currentRank}/5
                    </span>
                  </div>

                  <h3 className="ms-header mt-1.5 text-[16px] tracking-wide text-[var(--ui-text)]">
                    {def.name}
                  </h3>
                  <p className="mt-0.5 font-mono text-[12.5px] text-[var(--ui-text-dim)]">
                    {def.subtitle}
                  </p>
                </div>
              </div>
            </div>

            {/* XP Progress Bar */}
            <div className="mt-3.5 border-t-2 border-[var(--ui-outline)] pt-3">
              <div className="mb-1.5 flex items-center justify-between gap-2 font-mono text-[12px]">
                <span className="font-bold uppercase tracking-wider text-[var(--ui-text-dim)]">
                  Core Calibration XP
                </span>
                {progress.xpRequired !== null ? (
                  <span className="tabular-nums text-[var(--ui-text)]">
                    {Math.floor(progress.currentXp)} / {progress.xpRequired} XP{' '}
                    <span className="text-[var(--ui-text-dim)]">
                      ({Math.round(progress.pct)}%)
                    </span>
                  </span>
                ) : (
                  <span className="font-bold" style={{ color: currentMeta.color }}>
                    MAX CALIBRATION
                  </span>
                )}
              </div>

              <div
                className="ui-bar h-3 w-full"
                role="progressbar"
                aria-label={`${def.name} XP to ${nextMeta?.label ?? 'Max Tier'}`}
                aria-valuenow={Math.round(progress.pct)}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className="ui-bar-fill h-full"
                  style={{
                    width: `${Math.max(0, Math.min(100, progress.pct))}%`,
                    backgroundColor: nextMeta?.color ?? currentMeta.color,
                  }}
                />
              </div>

              <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[12px] text-[var(--ui-text-dim)]">
                {progress.xpRequired !== null && nextMeta ? (
                  <span>
                    {Math.ceil(progress.remainingXp)} XP left →{' '}
                    <span className="font-bold" style={{ color: nextMeta.color }}>
                      {nextMeta.label} ({nextEffect?.title})
                    </span>
                  </span>
                ) : (
                  <span style={{ color: currentMeta.color }}>
                    All 5 Season 1 protocols active
                  </span>
                )}
                <span className="tabular-nums text-[var(--ui-text-faint)]">
                  +{PROGRESSION_XP_AWARDS.perKill}/kill · +{PROGRESSION_XP_AWARDS.perBossKill}/boss · +
                  {SEASONAL_CORE_XP_AWARDS.perDataCrate}/crate · +
                  {SEASONAL_CORE_XP_AWARDS.perTerminal}/terminal
                </span>
              </div>
            </div>

            {/* Active Effect Section (all unlocked tiers cumulative up to current tier) */}
            <div className="mt-3.5 border-t-2 border-[var(--ui-outline)] pt-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span
                  className="font-mono text-[12px] font-bold uppercase tracking-wider"
                  style={{ color: currentMeta.color }}
                >
                  Active Effects ({currentMeta.label}: {currentEffect.title})
                </span>
                <span className="font-mono text-[11.5px] text-[var(--ui-text-dim)]">
                  Committed on Exfil
                </span>
              </div>

              <div className="space-y-2">
                {PERK_TIER_ORDER.slice(0, currentRank).map((tierKey) => {
                  const tierDef = def.tiers[tierKey];
                  const tierMeta = getPerkTierMeta(tierKey);
                  return (
                    <div
                      key={tierKey}
                      className="border-l-2 bg-[#060A13] px-2.5 py-2"
                      style={{ borderColor: tierMeta.color }}
                    >
                      <div className="flex items-center gap-1.5 font-mono text-[12px] font-bold">
                        <span style={{ color: tierMeta.color }}>
                          R{tierDef.rank} · {tierMeta.label}
                        </span>
                        <span className="text-[var(--ui-text-faint)]">—</span>
                        <span className="text-[var(--ui-text)]">{tierDef.title}</span>
                      </div>
                      <ul className="mt-1 space-y-0.5 font-mono text-[12.5px] leading-snug text-[var(--ui-text-dim)]">
                        {tierDef.bullets.map((line) => (
                          <li key={line} className="flex items-start gap-1.5">
                            <span style={{ color: tierMeta.color }} aria-hidden="true">
                              ▸
                            </span>
                            <span>{line}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Next Tier Preview (dimmed, omitted when Exotic) */}
            {nextEffect && nextMeta && (
              <div
                className="mt-3 border border-dashed bg-[#060911] px-3 py-2.5"
                style={{ borderColor: 'var(--ui-panel-edge)' }}
              >
                <div className="flex items-center justify-between gap-2 font-mono text-[12px]">
                  <span className="font-bold uppercase tracking-wider text-[var(--ui-text-dim)]">
                    Next Tier Preview:{' '}
                    <span style={{ color: nextMeta.color }}>
                      R{nextEffect.rank} {nextMeta.label} · {nextEffect.title}
                    </span>
                  </span>
                  <PixelIcon name="lock" className="h-3.5 w-3.5 shrink-0 text-[var(--ui-locked)]" />
                </div>
                <ul className="mt-1 space-y-0.5 font-mono text-[12px] leading-snug text-[var(--ui-locked-text)]">
                  {nextEffect.bullets.map((line) => (
                    <li key={line} className="flex items-start gap-1.5">
                      <span aria-hidden="true">•</span>
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Flavor Quote Footer */}
            <div className="mt-3.5 border-t-2 border-[var(--ui-outline)] pt-2.5">
              {currentEffect.isExoticGlitch ? (
                <div
                  className="border px-2.5 py-2 font-mono text-[12.5px] font-bold tracking-wider"
                  style={{
                    borderColor: '#C4B5FD',
                    backgroundColor: '#0A1020',
                    color: '#3FE0E0',
                    textShadow: '1px 0 0 #C4B5FD, -1px 0 0 #0B1020',
                  }}
                >
                  {currentEffect.flavor}
                </div>
              ) : (
                <p className="font-mono text-[12.5px] italic leading-snug text-[var(--ui-text-dim)]">
                  &ldquo;{currentEffect.flavor}&rdquo;
                </p>
              )}
            </div>
          </section>

          {/* Right Column: Compact 5-Tier Calibration Track + Reserved Future Archive */}
          <aside className="flex flex-col gap-3">
            <div className="ui-panel-inner p-3.5 text-left" style={{ backgroundColor: '#080D18' }}>
              <div className="mb-2 flex items-center justify-between border-b-2 border-[var(--ui-outline)] pb-2 font-mono">
                <span className="text-[12px] font-bold uppercase tracking-wider text-[var(--ui-text)]">
                  Stabilizer Tier Matrix
                </span>
                <span className="text-[11.5px] text-[var(--ui-text-dim)]">
                  Gray → Exotic
                </span>
              </div>

              <div className="space-y-1.5">
                {PERK_TIER_ORDER.map((tierKey) => {
                  const tierDef = def.tiers[tierKey];
                  const tierMeta = getPerkTierMeta(tierKey);
                  const unlocked = getPerkTierRank(seasonalCore.tier) >= getPerkTierRank(tierKey);
                  const isCurrent = seasonalCore.tier === tierKey;
                  return (
                    <div
                      key={tierKey}
                      className="flex items-start justify-between gap-2 border px-2.5 py-2 font-mono text-[12px]"
                      style={{
                        borderColor: isCurrent
                          ? tierMeta.color
                          : unlocked
                          ? tierMeta.border
                          : 'var(--ui-locked-border)',
                        backgroundColor: isCurrent
                          ? '#0D1628'
                          : unlocked
                          ? '#070C17'
                          : 'var(--ui-locked-bg)',
                      }}
                    >
                      <div className="flex min-w-0 items-start gap-2">
                        {unlocked ? (
                          <PixelIcon
                            name="check"
                            className="mt-0.5 h-3.5 w-3.5 shrink-0"
                            style={{ color: tierMeta.color }}
                          />
                        ) : (
                          <PixelIcon
                            name="lock"
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--ui-locked)]"
                          />
                        )}
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span
                              className="font-bold"
                              style={{
                                color: unlocked ? tierMeta.color : 'var(--ui-locked-text)',
                              }}
                            >
                              R{tierDef.rank} · {tierMeta.label}
                            </span>
                            <span
                              className={
                                unlocked
                                  ? 'font-bold text-[var(--ui-text)]'
                                  : 'text-[var(--ui-locked-text)]'
                              }
                            >
                              {tierDef.title}
                            </span>
                          </div>
                          <p
                            className={`mt-0.5 text-[11.5px] leading-snug ${
                              unlocked ? 'text-[var(--ui-text-dim)]' : 'text-[var(--ui-locked-text)]'
                            }`}
                          >
                            {tierDef.bullets[0]}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Reserved Archive Section (Future Season / Crucible Records) */}
            <div className="ui-panel-inner p-3.5 text-left" style={{ backgroundColor: '#070B14' }}>
              <div className="flex items-center justify-between gap-2 font-mono text-[12px] font-bold uppercase tracking-wider text-[var(--ui-text-dim)]">
                <span className="inline-flex items-center gap-1.5">
                  <PixelIcon name="book" className="h-3.5 w-3.5 text-[#3FE0E0]" />
                  <span>Crucible Field Records</span>
                </span>
                <span className="text-[11px] text-[var(--ui-text-faint)]">STANDBY</span>
              </div>
              <p className="mt-1.5 font-mono text-[12px] leading-relaxed text-[var(--ui-text-dim)]">
                Reserved for neutral Crucible field records, anomaly recovered logs, and seasonal
                tether artifacts.
              </p>
              <p className="mt-2 border-t border-[var(--ui-outline)] pt-2 font-mono text-[11.5px] text-[var(--ui-text-faint)]">
                Exfil Risk Rule: Mid-run Stabilizer XP locks permanently only on successful extraction.
                Desync discards unbanked run XP while preserving your banked tier.
              </p>
            </div>
          </aside>
        </div>
      </div>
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
