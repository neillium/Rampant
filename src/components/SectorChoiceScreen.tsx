import {
  getActForRoom,
  getRoundInAct,
  HudSnapshot,
  ROUNDS_PER_ACT,
  SectorModifier,
} from '../game/types';
import { PixelIcon } from './PixelIcon';

interface SectorChoiceScreenProps {
  hud: HudSnapshot;
  onSelectSector: (sector: SectorModifier) => void;
}

export function SectorChoiceScreen({ hud, onSelectSector }: SectorChoiceScreenProps) {
  const nextRoom = hud.room + 1;
  const act = getActForRoom(nextRoom);
  const roundInAct = Math.min(ROUNDS_PER_ACT, getRoundInAct(nextRoom));
  const isMender = hud.sectorVolatileOption === 'mender';
  const menderHealAmt = Math.max(1, Math.round(hud.maxHp * 0.25));
  const hpPct = Math.round((hud.hp / Math.max(1, hud.maxHp)) * 100);

  return (
    <div className="safe-top safe-bottom absolute inset-0 z-30 flex items-center justify-center bg-[#070a12]/94 px-4 font-mono text-[#ECE6D4]">
      <div className="flex w-full max-w-[520px] flex-col">
        <div className="mb-5 text-center">
          <p
            className="inline-flex items-center justify-center gap-1.5 font-mono text-[14px] font-semibold uppercase tracking-wide"
            style={{ color: 'var(--fx-primary)' }}
          >
            Act {act} · Round {roundInAct}/{ROUNDS_PER_ACT} Next · {hud.shards} Shards
          </p>
          <h2 className="ms-header px-text-shadow mt-1 text-2xl tracking-wider text-[#ECE6D4] sm:text-3xl">
            2-Door Sector Choice
          </h2>
          <p className="mt-1 inline-flex items-center justify-center gap-1.5 font-mono text-[14px] text-neutral-400">
            <PixelIcon
              name="heart"
              className={`h-3 w-3 ${hpPct <= 60 ? 'text-amber-400' : 'text-emerald-400'}`}
            />
            <span>
              Hull {hud.hp}/{hud.maxHp} ({hpPct}%) · Choose a route
            </span>
          </p>
        </div>

        <div className="flex flex-col gap-3">
          {/* Option A — Standard Sector */}
          <button
            type="button"
            onClick={() => onSelectSector('standard')}
            style={{
              borderColor: 'rgba(148, 163, 184, 0.55)',
              backgroundColor: 'rgba(15, 23, 42, 0.78)',
              animationDelay: '0ms',
            }}
            className="animate-card-enter px-card group flex w-full items-center gap-4 rounded-none border-2 p-4 text-left transition hover:brightness-115 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ECE6D4]"
          >
            <div
              className="px-slot flex h-12 w-12 shrink-0 items-center justify-center rounded-none bg-[#070a12]"
              style={{ border: '2px solid rgba(148, 163, 184, 0.6)' }}
            >
              <PixelIcon name="compass" className="h-6 w-6 text-slate-300" />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-1.5 font-mono text-[13px] font-medium">
                <span className="text-slate-300">OPTION A</span>
                <span aria-hidden="true" className="text-neutral-500">
                  ·
                </span>
                <span className="text-neutral-400">CHARTED ROUTE</span>
              </div>
              <div className="mt-0.5 font-mono text-[15px] font-bold leading-snug text-[#ECE6D4]">
                Standard Sector
              </div>
              <div className="font-mono text-[13px] font-semibold text-slate-300">
                Normal waves · Standard Shard drops
              </div>
              <div className="mt-0.5 font-mono text-[14px] leading-snug text-neutral-300">
                Balanced enemy scaling with standard Shard payouts and regular post-room loot odds.
              </div>
            </div>
          </button>

          {/* Option B — Storm-Surge Sector or Mender Node */}
          {isMender ? (
            <button
              type="button"
              onClick={() => onSelectSector('mender')}
              style={{
                borderColor: 'rgba(52, 211, 153, 0.72)',
                backgroundColor: 'rgba(9, 34, 24, 0.8)',
                animationDelay: '75ms',
              }}
              className="animate-card-enter px-card group flex w-full items-center gap-4 rounded-none border-2 p-4 text-left transition hover:brightness-115 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ECE6D4]"
            >
              <div
                className="px-slot flex h-12 w-12 shrink-0 items-center justify-center rounded-none bg-[#070a12]"
                style={{ border: '2px solid rgba(52, 211, 153, 0.72)' }}
              >
                <PixelIcon name="heart-pulse" className="h-6 w-6 text-emerald-400" />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-1.5 font-mono text-[13px] font-medium">
                  <span className="text-emerald-300">OPTION B</span>
                  <span aria-hidden="true" className="text-neutral-500">
                    ·
                  </span>
                  <span className="text-emerald-200/80">RECOVERY NODE</span>
                </div>
                <div className="mt-0.5 font-mono text-[15px] font-bold leading-snug text-[#ECE6D4]">
                  Mender Node
                </div>
                <div className="font-mono text-[13px] font-semibold text-emerald-400">
                  +{menderHealAmt} HP (25% Max) · Smaller waves · -25% Shards
                </div>
                <div className="mt-0.5 font-mono text-[14px] leading-snug text-neutral-300">
                  Restores 25% Max HP on entry and trims wave size, at -25% Shard drops.
                </div>
              </div>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onSelectSector('storm_surge')}
              style={{
                borderColor: 'rgba(245, 158, 11, 0.75)',
                backgroundColor: 'rgba(42, 24, 8, 0.8)',
                animationDelay: '75ms',
              }}
              className="animate-card-enter px-card group flex w-full items-center gap-4 rounded-none border-2 p-4 text-left transition hover:brightness-115 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ECE6D4]"
            >
              <div
                className="px-slot flex h-12 w-12 shrink-0 items-center justify-center rounded-none bg-[#070a12]"
                style={{ border: '2px solid rgba(245, 158, 11, 0.75)' }}
              >
                <PixelIcon name="zap" className="h-6 w-6 text-amber-400" />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-1.5 font-mono text-[13px] font-medium">
                  <span className="text-amber-300">OPTION B</span>
                  <span aria-hidden="true" className="text-neutral-500">
                    ·
                  </span>
                  <span className="text-amber-200/80">VOLATILE SURGE</span>
                </div>
                <div className="mt-0.5 font-mono text-[15px] font-bold leading-snug text-[#ECE6D4]">
                  Storm-Surge Sector
                </div>
                <div className="font-mono text-[13px] font-semibold text-amber-400">
                  +45% Shards · Boosted Rare/Epic Loot
                </div>
                <div className="mt-0.5 font-mono text-[14px] leading-snug text-neutral-300">
                  Enemies have +25% HP and +15% speed, with +45% Shards and higher post-room Rare/Epic odds.
                </div>
              </div>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
