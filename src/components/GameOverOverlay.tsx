import { getPerkTierMeta } from '../game/perkLevels';
import { HudSnapshot, isBossRoomNumber, ROUNDS_PER_ACT } from '../game/types';
import { FactionResultBanner } from './FactionResultBanner';
import { PixelIcon } from './PixelIcon';

interface GameOverOverlayProps {
  hud: HudSnapshot;
  onReturnToHub: () => void;
  onRestart: () => void;
}

export function GameOverOverlay({ hud, onReturnToHub, onRestart }: GameOverOverlayProps) {
  const lostShards = hud.lostShards;
  const lostPerks = hud.lostPerks;

  const depthLabel = hud.isBonusRoom
    ? `Desync · Bonus Room ${hud.bonusDepth}`
    : hud.isBossRoom || isBossRoomNumber(hud.room)
    ? `Desync · Act ${hud.act} Boss`
    : `Desync · Act ${hud.act} · Round ${hud.roundInAct}/${ROUNDS_PER_ACT}`;

  return (
    <div className="ms-menu-bg safe-top safe-bottom absolute inset-0 z-30 flex items-center justify-center overflow-hidden px-4 py-4 font-mono text-[var(--ui-text)] md:px-8">
      <div aria-hidden="true" className="ms-menu-glitch absolute inset-0 z-0" />

      <div className="ui-panel relative z-10 flex max-h-[92dvh] w-full max-w-[480px] flex-col overflow-hidden md:max-w-[840px] lg:max-w-[900px]">
        {/* Pinned Header with Title + Run Telemetry Strip */}
        <div className="flex shrink-0 flex-col items-center justify-between gap-3 border-b-2 border-[var(--ui-outline)] px-5 py-4 text-center md:flex-row md:px-7 md:text-left">
          <div>
            <p className="font-mono text-[13px] font-semibold uppercase tracking-wide text-[var(--ui-accent)] md:text-[14px]">
              {depthLabel}
            </p>
            <h2 className="ms-header px-text-shadow mt-1 text-2xl tracking-wider text-[var(--ui-text)] sm:text-3xl">
              Desynced
            </h2>
            <p className="mt-0.5 font-mono text-[13.5px] text-[var(--ui-text-dim)]">
              Tether snapped you back to the hub.
            </p>
          </div>

          <div className="ui-panel-inner grid w-full max-w-[340px] grid-cols-3 divide-x-2 divide-[var(--ui-outline)] py-2 text-center md:w-auto md:min-w-[300px]">
            <div className="px-3">
              <div className="font-mono text-[12px] text-[var(--ui-text-dim)]">Kills</div>
              <div className="mt-0.5 font-mono text-lg font-bold tabular-nums text-[var(--ui-text)]">
                {hud.kills}
              </div>
            </div>
            <div className="px-3">
              <div className="font-mono text-[12px] text-[var(--ui-text-dim)]">Lost</div>
              <div className="mt-0.5 font-mono text-lg font-bold tabular-nums text-[var(--ui-text-dim)]">
                {lostShards > 0 ? `-${lostShards}` : '0'}
              </div>
            </div>
            <div className="px-3">
              <div className="font-mono text-[12px] text-[var(--ui-text-dim)]">Banked</div>
              <div className="mt-0.5 font-mono text-lg font-bold tabular-nums text-[var(--ui-accent)]">
                {hud.bankedShards}
              </div>
            </div>
          </div>
        </div>

        {/* Scrollable Body: 2-Column Desktop Split */}
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 md:px-7 md:py-5">
          <div className="grid grid-cols-1 gap-5 text-left md:grid-cols-12 md:items-start">
            {/* Left Column: Desync Loss Summary, Faction Result, Active Contract */}
            <div className="space-y-3.5 md:col-span-5">
              <div className="ui-panel-inner px-4 py-3.5">
                <div className="font-mono text-[13px] uppercase tracking-wider text-[var(--ui-text-dim)]">
                  Left in the Quiet
                </div>
                <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[var(--ui-text)]">
                  {lostShards > 0 ? `-${lostShards} Shards` : '0 Shards Lost'}
                </div>
                <p className="mt-1 font-mono text-[13px] leading-snug text-[var(--ui-text-dim)] tabular-nums">
                  {lostPerks.length > 0
                    ? `${lostPerks.length} unsecured ${lostPerks.length === 1 ? 'perk' : 'perks'} and unbanked Season Gear XP forfeited on desync.`
                    : 'Unbanked Season Gear XP and unsecured loot are forfeited on desync.'}
                </p>
              </div>

              {hud.lastFactionResult && (
                <FactionResultBanner result={hud.lastFactionResult} className="mt-0" />
              )}

              {hud.activeContract && (
                <div className="ui-panel-inner px-3.5 py-2.5 text-left font-mono text-[13px]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold uppercase tracking-wider text-[var(--ui-warn)]">
                      Contract: {hud.activeContract.title}
                    </span>
                    <span className="tabular-nums text-[var(--ui-text-dim)]">
                      {hud.activeContract.completed
                        ? 'COMPLETED (Lost on Desync)'
                        : `${hud.activeContract.currentValue}/${hud.activeContract.targetValue}`}
                    </span>
                  </div>
                  <div className="mt-0.5 text-[var(--ui-text-dim)]">
                    {hud.activeContract.description}
                  </div>
                </div>
              )}
            </div>

            {/* Right Column: Insured Perk + Lost Perks List */}
            <div className="space-y-3.5 md:col-span-7">
              {hud.insuredPerk && (
                <div className="ui-panel-inner flex items-center gap-3 px-3.5 py-3 text-left font-mono text-[14px]">
                  <PixelIcon
                    name="shield-check"
                    className="h-5 w-5 shrink-0 text-[var(--ui-accent)]"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-bold text-[var(--ui-text)]">
                      Insured: {hud.insuredPerk.name}
                    </div>
                    <div
                      className="font-mono text-[12.5px] font-semibold"
                      style={{ color: getPerkTierMeta(hud.insuredPerk.rarity).color }}
                    >
                      {getPerkTierMeta(hud.insuredPerk.rarity).label} · Secured permanently
                    </div>
                  </div>
                </div>
              )}

              {lostPerks.length > 0 ? (
                <div className="ui-panel-inner px-3.5 py-3">
                  <div className="mb-2 flex items-center justify-between font-mono text-[13px] font-bold uppercase tracking-wider text-[var(--ui-text-dim)]">
                    <span className="inline-flex items-center gap-1.5">
                      <PixelIcon name="lock" className="h-3.5 w-3.5 text-[var(--ui-text-faint)]" />
                      Lost Unsecured Perks
                    </span>
                    <span className="tabular-nums text-[var(--ui-text-dim)]">{lostPerks.length}</span>
                  </div>
                  <div
                    className={`max-h-36 overflow-y-auto pr-1 md:max-h-[250px] ${
                      lostPerks.length > 3
                        ? 'grid grid-cols-1 gap-x-4 gap-y-1.5 sm:grid-cols-2'
                        : 'space-y-1.5'
                    }`}
                  >
                    {lostPerks.map((perk) => (
                      <div
                        key={perk.id}
                        className="flex items-center justify-between gap-2 font-mono text-[13.5px]"
                      >
                        <span className="truncate text-[var(--ui-text-dim)] line-through">
                          {perk.name}
                        </span>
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
              ) : (
                !hud.insuredPerk && (
                  <div className="ui-panel-inner px-4 py-4 text-left font-mono">
                    <div className="flex items-center gap-2 text-[13.5px] font-bold text-[var(--ui-text)]">
                      <PixelIcon name="shield-check" className="h-4 w-4 text-[var(--ui-text-dim)]" />
                      <span>No Perks Forfeited</span>
                    </div>
                    <p className="mt-1 text-[13px] leading-relaxed text-[var(--ui-text-dim)]">
                      Your banked Shards ({hud.bankedShards}) and existing Tether Bay unlocks remain safe. Redeploy from the hub or run it straight back.
                    </p>
                  </div>
                )
              )}
            </div>
          </div>
        </div>

        {/* Pinned Footer Actions */}
        <div className="grid shrink-0 grid-cols-1 gap-3 border-t-2 border-[var(--ui-outline)] bg-[var(--ui-panel)] px-5 py-4 sm:grid-cols-2 md:px-7">
          <button
            type="button"
            onClick={onReturnToHub}
            aria-label="Return to hub"
            className="ms-header ui-btn inline-flex h-12 w-full items-center justify-center gap-2 px-6 text-[13.5px] font-bold uppercase tracking-wide whitespace-nowrap"
          >
            <PixelIcon name="arrow-left" className="h-4 w-4 shrink-0" />
            Return to Hub
          </button>
          <button
            type="button"
            onClick={onRestart}
            aria-label="Play again"
            className="ms-header ui-btn-secondary inline-flex h-12 w-full items-center justify-center gap-2 px-6 text-[13.5px] font-bold uppercase tracking-wide whitespace-nowrap"
          >
            <PixelIcon name="rotate-ccw" className="h-4 w-4 shrink-0 text-[var(--ui-text-dim)]" />
            Play Again
          </button>
        </div>
      </div>
    </div>
  );
}
