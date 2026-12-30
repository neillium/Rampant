import type { ClassId } from '../game/classes';
import { getSynergyBuildSummary } from '../game/synergies';
import { PixelIcon } from './PixelIcon';

interface SynergyBuildStripProps {
  ownedPerkIds: string[];
  classId?: ClassId;
  compact?: boolean;
}

export function SynergyBuildStrip({
  ownedPerkIds,
  classId,
  compact = false,
}: SynergyBuildStripProps) {
  const { unlocked, halfOwned } = getSynergyBuildSummary(ownedPerkIds, classId);

  if (unlocked.length === 0 && halfOwned.length === 0) {
    return null;
  }

  return (
    <div
      aria-label="Synergy build status"
      className={`ui-panel-inner text-left font-mono ${
        compact ? 'px-2.5 py-2' : 'px-3 py-2.5'
      }`}
    >
      <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-wider text-[var(--ui-text-dim)]">
        <span className="flex items-center gap-1">
          <PixelIcon name="sparkles" className="h-3 w-3 text-[var(--ui-warn)]" />
          Synergies
        </span>
        <span className="tabular-nums text-[var(--ui-text-dim)]">
          {unlocked.length} Active{halfOwned.length > 0 ? ` · ${halfOwned.length} Primed` : ''}
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {unlocked.map((syn) => (
          <div
            key={syn.id}
            className="flex min-w-0 flex-1 basis-[210px] items-start gap-1.5 border-2 bg-[var(--ui-bg)] px-2 py-1.5"
            style={{ borderColor: syn.color }}
          >
            <PixelIcon
              name="sparkles"
              className="mt-0.5 h-3.5 w-3.5 shrink-0"
              style={{ color: syn.color }}
            />
            <div className="min-w-0">
              <div
                className="truncate text-[11.5px] font-bold uppercase tracking-wide"
                style={{ color: syn.color }}
              >
                {syn.name}
              </div>
              <div className="text-[11px] leading-snug text-[var(--ui-text)]">
                {syn.toast}
              </div>
            </div>
          </div>
        ))}

        {halfOwned.map((item) => (
          <div
            key={item.synergy.id}
            className="flex min-w-0 flex-1 basis-[210px] items-start gap-1.5 border-2 border-[var(--ui-panel-edge)] bg-[var(--ui-panel-inset)] px-2 py-1.5"
          >
            <span className="ui-tag mt-0.5 shrink-0 bg-[var(--ui-bg)] px-1 text-[10px] font-bold leading-[14px] text-[var(--ui-text-dim)] tabular-nums">
              1/2
            </span>
            <div className="min-w-0">
              <div className="truncate text-[11px] font-bold uppercase tracking-wide text-[var(--ui-text-dim)]">
                {item.synergy.name}{' '}
                <span className="font-normal normal-case text-[var(--ui-text-faint)]">
                  ({item.ownedPerkName})
                </span>
              </div>
              <div className="text-[11px] leading-snug text-[var(--ui-text-dim)]">
                Pairs with{' '}
                <span className="font-semibold" style={{ color: item.synergy.color }}>
                  {item.partnerPerkName}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
