import { FactionRunResult, getFactionDef } from '../game/factions';
import { PixelIcon } from './PixelIcon';

interface FactionResultBannerProps {
  result: FactionRunResult;
  className?: string;
}

function SmallFactionGlyph({ id }: { id: FactionRunResult['factionId'] }) {
  const props = {
    className: 'h-4 w-4',
    style: { color: 'var(--fx-primary)' },
  };
  switch (id) {
    case 'vanguard':
      return <PixelIcon name="swords" {...props} />;
    case 'wardens':
      return <PixelIcon name="shield" {...props} />;
    case 'brokers':
      return <PixelIcon name="coins" {...props} />;
  }
}

export function FactionResultBanner({ result, className = 'mt-3.5' }: FactionResultBannerProps) {
  const def = getFactionDef(result.factionId);

  return (
    <div
      className={`px-panel-inner rounded-none border border-neutral-700 bg-[#090d16] px-3.5 py-2.5 text-left font-mono ${className} ${
        result.rankedUp ? 'animate-unlock-reveal' : ''
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 font-mono text-[14px] font-bold text-[#ECE6D4]">
          <SmallFactionGlyph id={def.id} />
          <span>{def.name}</span>
          <span className="text-[13px] font-normal text-neutral-400">
            R{result.newRank}
          </span>
        </span>
        <span
          className="font-mono text-[14px] font-bold tabular-nums"
          style={{ color: 'var(--fx-primary)' }}
        >
          +{result.repEarned} Rep
        </span>
      </div>

      {result.rankedUp && (
        <div className="mt-1.5 border-t border-neutral-800 pt-1.5">
          <div
            className="flex items-center gap-1 font-mono text-[13px] font-bold tracking-wider"
            style={{ color: 'var(--fx-primary)' }}
          >
            <PixelIcon name="award" className="h-3.5 w-3.5" />
            <span>
              RANK UP · {result.prevRank} → {result.newRank}
            </span>
          </div>
          {result.unlockedItems.map((item) => (
            <div key={item.rank} className="mt-0.5 font-mono text-[13px] text-neutral-300">
              Unlocked <span className="font-bold text-[#ECE6D4]">{item.title}</span>{' '}
              <span className="text-neutral-400">({item.kind})</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
