import {
  getActForRoom,
  getRoundInAct,
  HudSnapshot,
  ROUNDS_PER_ACT,
  SectorModifier,
} from '../game/types';
import { InputGlyph } from './InputGlyph';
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
    <div className="safe-top safe-bottom ui-modal-backdrop absolute inset-0 z-30 flex items-center justify-center px-4 font-mono text-[var(--ui-text)]">
      <div className="flex w-full max-w-[520px] flex-col">
        <div className="mb-5 text-center">
          <p className="inline-flex items-center justify-center gap-1.5 font-mono text-[14px] font-semibold uppercase tracking-wide text-[var(--ui-accent)]">
            Act {act} · Round {roundInAct}/{ROUNDS_PER_ACT} Next · {hud.shards} Shards
          </p>
          <h2 className="ms-header px-text-shadow mt-1 text-2xl tracking-wider text-[var(--ui-text)] sm:text-3xl">
            2-Door Sector Choice
          </h2>
          <p className="mt-1 inline-flex items-center justify-center gap-1.5 font-mono text-[14px] text-[var(--ui-text-dim)]">
            <PixelIcon
              name="heart"
              className="h-3 w-3"
              style={{ color: hpPct <= 60 ? 'var(--ui-warn)' : 'var(--ui-ok)' }}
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
            data-shortcut-key="1"
            onClick={() => onSelectSector('standard')}
            aria-label="Option A: Standard Sector"
            style={{
              borderColor: 'var(--ui-rarity-gray-border)',
              backgroundColor: 'var(--ui-rarity-gray-bg)',
              animationDelay: '0ms',
            }}
            className="animate-card-enter ui-card group relative flex w-full items-center gap-4 p-4 text-left"
          >
            <InputGlyph
              keyboard="1"
              gamepadConnected={hud.gamepadConnected}
              className="pointer-events-none absolute right-2 top-2 text-[var(--ui-text-dim)]"
            />
            <div
              className="ui-panel-inner flex h-12 w-12 shrink-0 items-center justify-center bg-[var(--ui-bg)]"
              style={{ borderColor: 'var(--ui-rarity-gray-border)' }}
            >
              <PixelIcon name="compass" className="h-6 w-6 text-[var(--ui-rarity-gray)]" />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-1.5 font-mono text-[13px] font-medium">
                <span className="text-[var(--ui-rarity-gray)]">OPTION A</span>
                <span aria-hidden="true" className="text-[var(--ui-text-faint)]">
                  ·
                </span>
                <span className="text-[var(--ui-text-dim)]">CHARTED ROUTE</span>
              </div>
              <div className="mt-0.5 font-mono text-[15px] font-bold leading-snug text-[var(--ui-text)]">
                Standard Sector
              </div>
              <div className="font-mono text-[13px] font-semibold text-[var(--ui-rarity-gray)]">
                Normal waves · Standard Shard drops
              </div>
              <div className="mt-0.5 font-mono text-[14px] leading-snug text-[var(--ui-text-dim)]">
                Balanced enemy scaling with standard Shard payouts and regular post-room loot odds.
              </div>
            </div>
          </button>

          {/* Option B — Storm-Surge Sector or Mender Node */}
          {isMender ? (
            <button
              type="button"
              data-shortcut-key="2"
              onClick={() => onSelectSector('mender')}
              aria-label="Option B: Mender Node"
              style={{
                borderColor: 'var(--ui-ok)',
                backgroundColor: 'var(--ui-ok-bg)',
                animationDelay: '75ms',
              }}
              className="animate-card-enter ui-card group relative flex w-full items-center gap-4 p-4 text-left"
            >
              <InputGlyph
                keyboard="2"
                gamepadConnected={hud.gamepadConnected}
                className="pointer-events-none absolute right-2 top-2 text-[var(--ui-text-dim)]"
              />
              <div
                className="ui-panel-inner flex h-12 w-12 shrink-0 items-center justify-center bg-[var(--ui-bg)]"
                style={{ borderColor: 'var(--ui-ok)' }}
              >
                <PixelIcon name="heart-pulse" className="h-6 w-6 text-[var(--ui-ok)]" />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-1.5 font-mono text-[13px] font-medium">
                  <span className="text-[var(--ui-ok)]">OPTION B</span>
                  <span aria-hidden="true" className="text-[var(--ui-text-faint)]">
                    ·
                  </span>
                  <span className="text-[var(--ui-ok)]">RECOVERY NODE</span>
                </div>
                <div className="mt-0.5 font-mono text-[15px] font-bold leading-snug text-[var(--ui-text)]">
                  Mender Node
                </div>
                <div className="font-mono text-[13px] font-semibold text-[var(--ui-ok)]">
                  +{menderHealAmt} HP (25% Max) · Smaller waves · -25% Shards
                </div>
                <div className="mt-0.5 font-mono text-[14px] leading-snug text-[var(--ui-text-dim)]">
                  Restores 25% Max HP on entry and trims wave size, at -25% Shard drops.
                </div>
              </div>
            </button>
          ) : (
            <button
              type="button"
              data-shortcut-key="2"
              onClick={() => onSelectSector('storm_surge')}
              aria-label="Option B: Storm-Surge Sector"
              style={{
                borderColor: 'var(--ui-warn)',
                backgroundColor: 'var(--ui-warn-bg)',
                animationDelay: '75ms',
              }}
              className="animate-card-enter ui-card group relative flex w-full items-center gap-4 p-4 text-left"
            >
              <InputGlyph
                keyboard="2"
                gamepadConnected={hud.gamepadConnected}
                className="pointer-events-none absolute right-2 top-2 text-[var(--ui-text-dim)]"
              />
              <div
                className="ui-panel-inner flex h-12 w-12 shrink-0 items-center justify-center bg-[var(--ui-bg)]"
                style={{ borderColor: 'var(--ui-warn)' }}
              >
                <PixelIcon name="zap" className="h-6 w-6 text-[var(--ui-warn)]" />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-1.5 font-mono text-[13px] font-medium">
                  <span className="text-[var(--ui-warn)]">OPTION B</span>
                  <span aria-hidden="true" className="text-[var(--ui-text-faint)]">
                    ·
                  </span>
                  <span className="text-[var(--ui-warn)]">VOLATILE SURGE</span>
                </div>
                <div className="mt-0.5 font-mono text-[15px] font-bold leading-snug text-[var(--ui-text)]">
                  Storm-Surge Sector
                </div>
                <div className="font-mono text-[13px] font-semibold text-[var(--ui-warn)]">
                  +45% Shards · Boosted Rare/Epic Loot
                </div>
                <div className="mt-0.5 font-mono text-[14px] leading-snug text-[var(--ui-text-dim)]">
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
