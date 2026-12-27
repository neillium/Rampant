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
      className={`px-panel-inner rounded-none border border-neutral-800 bg-[#070b14]/95 text-left font-mono ${
        compact ? 'px-2.5 py-2' : 'px-3 py-2.5'
      }`}
    >
      <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-wider text-neutral-400">
        <span className="flex items-center gap-1">
          <PixelIcon name="sparkles" className="h-3 w-3 text-amber-300" />
          Synergies
        </span>
        <span className="tabular-nums text-neutral-400">
          {unlocked.length} Active{halfOwned.length > 0 ? ` · ${halfOwned.length} Primed` : ''}
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {unlocked.map((syn) => (
          <div
            key={syn.id}
            className="flex min-w-0 flex-1 basis-[210px] items-start gap-1.5 rounded-none border bg-[#060910] px-2 py-1.5"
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
              <div className="text-[11px] leading-snug text-[#ECE6D4]">
                {syn.toast}
              </div>
            </div>
          </div>
        ))}

        {halfOwned.map((item) => (
          <div
            key={item.synergy.id}
            className="flex min-w-0 flex-1 basis-[210px] items-start gap-1.5 rounded-none border border-neutral-700/80 bg-[#090d16]/75 px-2 py-1.5 opacity-80"
          >
            <span
              className="mt-0.5 shrink-0 border border-neutral-600 bg-[#060910] px-1 text-[10px] font-bold leading-[14px] text-neutral-300 tabular-nums"
            >
              1/2
            </span>
            <div className="min-w-0">
              <div className="truncate text-[11px] font-bold uppercase tracking-wide text-neutral-300">
                {item.synergy.name}{' '}
                <span className="font-normal normal-case text-neutral-400">
                  ({item.ownedPerkName})
                </span>
              </div>
              <div className="text-[11px] leading-snug text-neutral-400">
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
