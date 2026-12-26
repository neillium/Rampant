import { FactionId, getFactionDef } from '../game/factions';

interface FactionTerminalLogProps {
  factionId: FactionId;
  kind: 'extract' | 'desync';
}

export function FactionTerminalLog({ factionId, kind }: FactionTerminalLogProps) {
  const def = getFactionDef(factionId);
  const code = kind === 'extract' ? def.extractLogCode : def.desyncLogCode;
  const line = kind === 'extract' ? def.extractLog : def.desyncLog;

  return (
    <div
      style={{
        backgroundColor: def.logBg,
        borderColor: def.border,
        borderLeftColor: def.color,
      }}
      className="px-panel-inner mt-3 rounded-none border border-l-[3px] px-3 py-2 text-left font-mono"
    >
      <div
        className="flex items-center justify-between gap-2 text-[11.5px] font-bold tracking-[0.14em] uppercase"
        style={{ color: def.accentSecondary }}
      >
        <span>{code}</span>
        <span style={{ color: def.accentTertiary }}>{def.name}</span>
      </div>
      <p
        className="mt-1 text-[12.5px] leading-relaxed"
        style={{ color: def.accentTertiary }}
      >
        &ldquo;{line}&rdquo;
      </p>
    </div>
  );
}
