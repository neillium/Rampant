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
    <div className="ms-menu-bg safe-top safe-bottom absolute inset-0 z-30 flex items-center justify-center overflow-hidden px-4 py-4 font-mono text-[#ECE6D4] md:px-8">
      <div aria-hidden="true" className="ms-menu-glitch absolute inset-0 z-0" />

      <div className="px-panel relative z-10 flex max-h-[92dvh] w-full max-w-[480px] flex-col overflow-hidden rounded-none border-2 border-neutral-700 bg-[#0b101a]/95 md:max-w-[840px] lg:max-w-[900px]">
        {/* Pinned Header with Title + Run Telemetry Strip */}
        <div className="flex shrink-0 flex-col items-center justify-between gap-3 border-b-2 border-neutral-800/80 px-5 py-4 text-center md:flex-row md:px-7 md:text-left">
          <div>
            <p
              className="font-mono text-[13px] font-semibold uppercase tracking-wide md:text-[14px]"
              style={{ color: 'var(--fx-primary)' }}
            >
              {depthLabel}
            </p>
            <h2 className="ms-header px-text-shadow mt-1 text-2xl tracking-wider text-[#ECE6D4] sm:text-3xl">
              Desynced
            </h2>
            <p className="mt-0.5 font-mono text-[13.5px] text-neutral-400">
              Tether snapped you back to the hub.
            </p>
          </div>

          <div className="grid w-full max-w-[340px] grid-cols-3 divide-x divide-neutral-800 border border-neutral-800 bg-[#090d16] py-2 text-center md:w-auto md:min-w-[300px]">
            <div className="px-3">
              <div className="font-mono text-[12px] text-neutral-400">Kills</div>
              <div className="mt-0.5 font-mono text-lg font-bold tabular-nums text-[#ECE6D4]">
                {hud.kills}
              </div>
            </div>
            <div className="px-3">
              <div className="font-mono text-[12px] text-neutral-400">Lost</div>
              <div className="mt-0.5 font-mono text-lg font-bold tabular-nums text-neutral-300">
                {lostShards > 0 ? `-${lostShards}` : '0'}
              </div>
            </div>
            <div className="px-3">
              <div className="font-mono text-[12px] text-neutral-400">Banked</div>
              <div
                className="mt-0.5 font-mono text-lg font-bold tabular-nums"
                style={{ color: 'var(--fx-primary)' }}
              >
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
              <div className="px-panel-inner rounded-none border border-neutral-800 bg-[#090d16] px-4 py-3.5">
                <div className="font-mono text-[13px] uppercase tracking-wider text-neutral-400">
                  Left in the Quiet
                </div>
                <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#ECE6D4]">
                  {lostShards > 0 ? `-${lostShards} Shards` : '0 Shards Lost'}
                </div>
                <p className="mt-1 font-mono text-[13px] leading-snug text-neutral-400 tabular-nums">
                  {lostPerks.length > 0
                    ? `${lostPerks.length} unsecured ${lostPerks.length === 1 ? 'perk' : 'perks'} and unbanked Season Gear XP forfeited on desync.`
                    : 'Unbanked Season Gear XP and unsecured loot are forfeited on desync.'}
                </p>
              </div>

              {hud.lastFactionResult && (
                <FactionResultBanner result={hud.lastFactionResult} className="mt-0" />
              )}

              {hud.activeContract && (
                <div className="px-panel-inner rounded-none border border-neutral-700 bg-[#090d16] px-3.5 py-2.5 text-left font-mono text-[13px]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold uppercase tracking-wider text-amber-400">
                      Contract: {hud.activeContract.title}
                    </span>
                    <span className="tabular-nums text-neutral-400">
                      {hud.activeContract.completed
                        ? 'COMPLETED (Lost on Desync)'
                        : `${hud.activeContract.currentValue}/${hud.activeContract.targetValue}`}
                    </span>
                  </div>
                  <div className="mt-0.5 text-neutral-400">
                    {hud.activeContract.description}
                  </div>
                </div>
              )}
            </div>

            {/* Right Column: Insured Perk + Lost Perks List */}
            <div className="space-y-3.5 md:col-span-7">
              {hud.insuredPerk && (
                <div className="px-panel-inner flex items-center gap-3 rounded-none border border-neutral-700 bg-[#090d16] px-3.5 py-3 text-left font-mono text-[14px]">
                  <PixelIcon
                    name="shield-check"
                    className="h-5 w-5 shrink-0"
                    style={{ color: 'var(--fx-primary)' }}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-bold text-[#ECE6D4]">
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
                <div className="px-panel-inner rounded-none border border-neutral-800 bg-[#090d16] px-3.5 py-3">
                  <div className="mb-2 flex items-center justify-between font-mono text-[13px] font-bold uppercase tracking-wider text-neutral-300">
                    <span className="inline-flex items-center gap-1.5">
                      <PixelIcon name="lock" className="h-3.5 w-3.5 text-neutral-400" />
                      Lost Unsecured Perks
                    </span>
                    <span className="tabular-nums text-neutral-400">{lostPerks.length}</span>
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
                        className="flex items-center justify-between gap-2 font-mono text-[13.5px] opacity-85"
                      >
                        <span className="truncate text-neutral-300 line-through">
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
                  <div className="px-panel-inner rounded-none border border-neutral-800 bg-[#090d16] px-4 py-4 text-left font-mono">
                    <div className="flex items-center gap-2 text-[13.5px] font-bold text-[#ECE6D4]">
                      <PixelIcon name="shield-check" className="h-4 w-4 text-neutral-400" />
                      <span>No Perks Forfeited</span>
                    </div>
                    <p className="mt-1 text-[13px] leading-relaxed text-neutral-400">
                      Your banked Shards ({hud.bankedShards}) and existing Tether Bay unlocks remain safe. Redeploy from the hub or run it straight back.
                    </p>
                  </div>
                )
              )}
            </div>
          </div>
        </div>

        {/* Pinned Footer Actions */}
        <div className="grid shrink-0 grid-cols-1 gap-3 border-t-2 border-neutral-800/80 bg-[#0b101a] px-5 py-4 sm:grid-cols-2 md:px-7">
          <button
            type="button"
            onClick={onReturnToHub}
            className="ms-header ms-btn-hub-primary inline-flex h-12 w-full items-center justify-center gap-2 rounded-none px-6 text-[13.5px] font-bold uppercase tracking-wide whitespace-nowrap text-[#06090f] transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ECE6D4]"
          >
            <PixelIcon name="arrow-left" className="h-4 w-4 shrink-0" />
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
