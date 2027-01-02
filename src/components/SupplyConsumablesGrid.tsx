import {
  getLoadoutCost,
  LOADOUT_DEFS,
  type LoadoutId,
  type LoadoutSelection,
} from '../game/loadout';
import { PixelIcon } from './PixelIcon';

function LoadoutIcon({ id, active }: { id: LoadoutId; active: boolean }) {
  const cls = `h-4 w-4 shrink-0 ${active ? 'text-[var(--ui-accent)]' : 'text-[var(--ui-text-dim)]'}`;
  switch (id) {
    case 'insurance':
      return <PixelIcon name="shield-check" className={cls} />;
    case 'supplyCache':
      return <PixelIcon name="package" className={cls} />;
    case 'emergencyBailout':
      return <PixelIcon name="logout" className={cls} />;
    case 'reviveToken':
      return <PixelIcon name="heart-pulse" className={cls} />;
  }
}

interface SupplyConsumablesGridProps {
  bankedShards: number;
  loadout: LoadoutSelection;
  onToggle: (id: LoadoutId, cost: number) => void;
  /** Optional subtitle shown beside the Consumables header. */
  note?: string;
}

export function SupplyConsumablesGrid({
  bankedShards,
  loadout,
  onToggle,
  note,
}: SupplyConsumablesGridProps) {
  const loadoutCost = getLoadoutCost(loadout);

  return (
    <div className="ui-panel-inner flex flex-1 flex-col bg-[var(--ui-panel)] p-2.5">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 font-mono text-[14px] font-semibold">
        <div className="flex items-baseline gap-2">
          <span className="text-[var(--ui-text)]">Consumables</span>
          {note && (
            <span className="text-[11px] font-normal text-[var(--ui-text-dim)]">{note}</span>
          )}
        </div>
        <span className="text-[14px] font-normal tabular-nums text-[var(--ui-text-dim)]">
          Cost: <span style={{ color: 'var(--ui-accent)' }}>{loadoutCost}</span> · Banked:{' '}
          <span className="text-[var(--ui-text)]">{bankedShards}</span>
        </span>
      </div>

      <div className="grid flex-1 grid-cols-1 gap-2 sm:grid-cols-2">
        {LOADOUT_DEFS.map((def) => {
          const isActive = loadout[def.id];
          const canAfford = isActive || loadoutCost + def.cost <= bankedShards;
          return (
            <button
              key={def.id}
              type="button"
              aria-pressed={isActive}
              aria-label={`${def.name}, ${def.cost} Shards`}
              disabled={!canAfford}
              onClick={() => onToggle(def.id, def.cost)}
              className={`ui-card flex h-full w-full flex-col justify-between gap-2 p-3 text-left ${
                isActive ? 'ui-card-selected' : ''
              }`}
            >
              <div className="flex items-start gap-2.5">
                <div
                  className="ui-panel-inner flex h-8 w-8 shrink-0 items-center justify-center border bg-[var(--ui-bg)]"
                  style={{
                    borderColor: isActive ? 'var(--ui-accent)' : 'var(--ui-panel-edge)',
                  }}
                >
                  {isActive ? (
                    <PixelIcon
                      name="check"
                      className="h-4 w-4"
                      style={{ color: 'var(--ui-accent)' }}
                    />
                  ) : (
                    <LoadoutIcon id={def.id} active={false} />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-mono text-[16px] font-bold leading-tight text-[var(--ui-text)]">
                      {def.name}
                    </span>
                    <span
                      className={`inline-flex shrink-0 items-center gap-1 font-mono text-[14px] font-bold tabular-nums ${
                        isActive
                          ? 'text-[var(--ui-accent)]'
                          : canAfford
                          ? 'text-[#f0b429]'
                          : 'text-[var(--ui-locked-text)]'
                      }`}
                    >
                      <PixelIcon name="gem" className="h-3.5 w-3.5" />
                      {def.cost}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 font-mono text-[14px] leading-snug text-[var(--ui-text-dim)]">
                    {def.description}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-[var(--ui-outline)]/60 pt-1.5 font-mono text-[12px] font-bold uppercase tracking-wider">
                <span
                  style={{
                    color: isActive
                      ? 'var(--ui-accent)'
                      : canAfford
                      ? 'var(--ui-text-dim)'
                      : 'var(--ui-locked-text)',
                  }}
                >
                  {isActive ? 'Equipped' : canAfford ? 'Click to Equip' : 'Insufficient Shards'}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
