import {
  FACTION_CONTRACT_DEFS,
  FACTION_DEFS,
  FactionId,
  FactionRepMap,
  getFactionProgress,
} from '../game/factions';
import { PixelIcon } from './PixelIcon';

interface FactionsScreenProps {
  selectedFactionId: FactionId;
  factionRep: FactionRepMap;
  onSelectFaction: (id: FactionId) => void;
  onBack: () => void;
  embedded?: boolean;
}

/** Crisp 16x16 pixel-art SVG emblems unique to each Crucible faction. */
function FactionEmblem({
  id,
  className = 'h-8 w-8',
}: {
  id: FactionId;
  className?: string;
}) {
  if (id === 'vanguard') {
    return (
      <svg
        viewBox="0 0 16 16"
        shapeRendering="crispEdges"
        className={className}
        aria-hidden="true"
      >
        <rect x="5" y="2" width="6" height="2" fill="#C9A24A" />
        <rect x="3" y="4" width="2" height="2" fill="#C9A24A" />
        <rect x="11" y="4" width="2" height="2" fill="#C9A24A" />
        <rect x="2" y="6" width="2" height="4" fill="#C9A24A" />
        <rect x="12" y="6" width="2" height="4" fill="#C9A24A" />
        <rect x="3" y="10" width="2" height="2" fill="#C9A24A" />
        <rect x="11" y="10" width="2" height="2" fill="#C9A24A" />
        <rect x="5" y="12" width="6" height="2" fill="#C9A24A" />
        <rect x="7" y="1" width="1" height="3" fill="#3FE0E0" />
        <rect x="8" y="4" width="1" height="2" fill="#ECE6D4" />
        <rect x="7" y="6" width="2" height="2" fill="#3FE0E0" />
        <rect x="6" y="8" width="2" height="2" fill="#ECE6D4" />
        <rect x="8" y="10" width="1" height="2" fill="#3FE0E0" />
        <rect x="7" y="12" width="1" height="3" fill="#3FE0E0" />
        <rect x="6" y="7" width="1" height="1" fill="#C0FBFF" />
      </svg>
    );
  }

  if (id === 'wardens') {
    return (
      <svg
        viewBox="0 0 16 16"
        shapeRendering="crispEdges"
        className={className}
        aria-hidden="true"
      >
        <rect x="6" y="1" width="4" height="2" fill="#D96828" />
        <rect x="6" y="13" width="4" height="2" fill="#D96828" />
        <rect x="1" y="6" width="2" height="4" fill="#D96828" />
        <rect x="13" y="6" width="2" height="4" fill="#D96828" />
        <rect x="3" y="3" width="2" height="2" fill="#D96828" />
        <rect x="11" y="3" width="2" height="2" fill="#D96828" />
        <rect x="3" y="11" width="2" height="2" fill="#D96828" />
        <rect x="11" y="11" width="2" height="2" fill="#D96828" />
        <rect x="4" y="4" width="8" height="8" fill="#1A1D21" />
        <rect x="5" y="5" width="6" height="6" fill="#2C313A" />
        <rect x="7" y="5" width="2" height="2" fill="#E6B82E" />
        <rect x="5" y="7" width="2" height="2" fill="#E6B82E" />
        <rect x="9" y="7" width="2" height="2" fill="#E6B82E" />
        <rect x="4" y="9" width="2" height="2" fill="#FF8A34" />
        <rect x="10" y="9" width="2" height="2" fill="#FF8A34" />
        <rect x="7" y="9" width="2" height="2" fill="#E6B82E" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={className}
      aria-hidden="true"
    >
      <rect x="1" y="7" width="2" height="2" fill="#7C5CFF" />
      <rect x="13" y="7" width="2" height="2" fill="#7C5CFF" />
      <rect x="2" y="5" width="1" height="2" fill="#D43FD0" />
      <rect x="13" y="9" width="1" height="2" fill="#D43FD0" />
      <rect x="5" y="4" width="6" height="1" fill="#CFD3E2" />
      <rect x="3" y="5" width="2" height="1" fill="#9E82FF" />
      <rect x="11" y="5" width="2" height="1" fill="#9E82FF" />
      <rect x="3" y="10" width="2" height="1" fill="#9E82FF" />
      <rect x="11" y="10" width="2" height="1" fill="#9E82FF" />
      <rect x="5" y="11" width="6" height="1" fill="#CFD3E2" />
      <rect x="4" y="6" width="8" height="4" fill="#1C1030" />
      <rect x="6" y="6" width="4" height="4" fill="#D43FD0" />
      <rect x="7" y="5" width="2" height="6" fill="#7C5CFF" />
      <rect x="7" y="7" width="2" height="2" fill="#FFFFFF" />
    </svg>
  );
}

export function FactionsScreen({
  selectedFactionId,
  factionRep,
  onSelectFaction,
  onBack,
  embedded = false,
}: FactionsScreenProps) {
  const content = (
    <div
      className={
        embedded
          ? 'flex h-full min-h-0 w-full flex-col font-mono text-[var(--ui-text)]'
          : 'ui-panel relative z-10 flex max-h-[92dvh] w-full max-w-[540px] flex-col p-5'
      }
    >
        {/* Top bar */}
        <div
          className={`flex shrink-0 items-center justify-between gap-3 border-b-2 border-[var(--ui-outline)] ${
            embedded ? 'pb-2.5' : 'pb-3.5'
          }`}
        >
          {!embedded ? (
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to upgrades"
              className="ui-btn-secondary flex h-10 w-10 items-center justify-center"
            >
              <PixelIcon name="arrow-left" className="h-4.5 w-4.5" />
            </button>
          ) : (
            <div className="hidden sm:block" aria-hidden="true" />
          )}

          <div className={embedded ? 'text-left sm:flex sm:items-baseline sm:gap-3' : 'text-center'}>
            <h2 className="ms-header px-text-shadow text-lg tracking-wider text-[var(--ui-text)]">
              Factions
            </h2>
            <p className="mt-0.5 font-mono text-[14px] text-[var(--ui-text-dim)]">
              Select to align inside The Crucible
            </p>
          </div>

          <div className="w-10" aria-hidden="true" />
        </div>

        {/* Scrollable faction cards — single accent for the active faction, neutral chrome for others */}
        <div
          className={`-mx-2 mt-2 flex-1 overflow-y-auto px-2 py-2 ${
            embedded ? 'grid grid-cols-1 content-start gap-3 lg:grid-cols-3' : 'space-y-3'
          }`}
        >
          {FACTION_DEFS.map((def) => {
            const prog = getFactionProgress(def.id, factionRep[def.id] ?? 0);
            const isActive = selectedFactionId === def.id;

            return (
              <div
                key={def.id}
                role="button"
                tabIndex={0}
                aria-label={`Align with ${def.name}`}
                onClick={() => onSelectFaction(def.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectFaction(def.id);
                  }
                }}
                className={`ui-card cursor-pointer p-3.5 text-left ${
                  isActive ? 'ui-card-selected' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className="ui-panel-inner flex h-12 w-12 shrink-0 items-center justify-center border-2 bg-[var(--ui-bg)]"
                      style={{ borderColor: isActive ? 'var(--ui-accent)' : 'var(--ui-panel-edge)' }}
                    >
                      <FactionEmblem id={def.id} />
                    </div>
                    <div className="min-w-0">
                      <span className="ms-header block text-[14px] tracking-wide text-[var(--ui-text)]">
                        {def.name}
                      </span>
                      <div className="mt-0.5 font-mono text-[13px] italic leading-snug text-[var(--ui-text-dim)]">
                        &ldquo;{def.tagline}&rdquo;
                      </div>
                      <div
                        className="font-mono text-[13px]"
                        style={{ color: isActive ? 'var(--ui-accent)' : 'var(--ui-text-dim)' }}
                      >
                        {def.playstyle}
                      </div>
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    <div className="flex items-center justify-end gap-1 font-mono text-[14px] font-bold text-[var(--ui-text)]">
                      {isActive && (
                        <PixelIcon name="check" className="h-4 w-4" style={{ color: 'var(--ui-accent)' }} />
                      )}
                      <span>R{prog.rank}/5</span>
                    </div>
                    <div className="font-mono text-[13px] tabular-nums text-[var(--ui-text-dim)]">
                      {prog.isMax
                        ? `${prog.rep} MAX`
                        : `${prog.rep}/${prog.nextThreshold}`}
                    </div>
                  </div>
                </div>

                {/* Philosophy line & faction palette strip */}
                <p className="mt-2 font-mono text-[14px] leading-snug text-[var(--ui-text-dim)]">
                  {def.philosophy}
                </p>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <div
                    className="font-mono text-[14px] font-semibold"
                    style={{ color: isActive ? 'var(--ui-accent)' : 'var(--ui-text)' }}
                  >
                    Trait: {def.traitLabel}
                  </div>
                  <div className="flex items-center gap-1" aria-hidden="true">
                    {def.palette.map((swatch) => (
                      <span
                        key={swatch}
                        className="h-2.5 w-2.5 border border-[var(--ui-outline)]"
                        style={{ backgroundColor: swatch }}
                      />
                    ))}
                  </div>
                </div>

                {/* Rep progress bar */}
                <div className="ui-bar mt-2.5 h-2.5 w-full">
                  <div
                    className="ui-bar-fill h-full"
                    style={{
                      width: `${prog.pct}%`,
                      backgroundColor: isActive ? 'var(--ui-accent)' : 'var(--ui-locked)',
                    }}
                  />
                </div>

                {/* Next unlock callout */}
                <div className="mt-2 font-mono text-[13px]">
                  {prog.nextUnlock ? (
                    <span className="text-[var(--ui-text-dim)]">
                      Next (R{prog.nextUnlock.rank}):{' '}
                      <span className="font-bold text-[var(--ui-text)]">{prog.nextUnlock.title}</span>{' '}
                      <span className="text-[var(--ui-text-dim)]">— {prog.nextUnlock.description}</span>
                    </span>
                  ) : (
                    <span style={{ color: isActive ? 'var(--ui-accent)' : 'var(--ui-text)' }}>
                      All rank rewards unlocked
                    </span>
                  )}
                </div>

                {/* Compact rank track */}
                <div className="mt-2.5 space-y-1 border-t-2 border-[var(--ui-outline)] pt-2">
                  {def.unlocks.map((u) => {
                    const unlocked = prog.rank >= u.rank;
                    return (
                      <div
                        key={u.rank}
                        className={`flex items-center justify-between gap-2 font-mono text-[13px] ${
                          unlocked ? 'text-[var(--ui-text)]' : 'text-[var(--ui-locked-text)]'
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-1.5">
                          {unlocked ? (
                            <PixelIcon
                              name="check"
                              className="h-3.5 w-3.5 shrink-0"
                              style={{ color: isActive ? 'var(--ui-accent)' : 'var(--ui-text-dim)' }}
                            />
                          ) : (
                            <PixelIcon name="lock" className="h-3 w-3 shrink-0 text-[var(--ui-locked)]" />
                          )}
                          <span>R{u.rank}</span>
                          <span className={`truncate ${unlocked ? 'font-bold text-[var(--ui-text)]' : ''}`}>
                            {u.title}
                          </span>
                        </span>
                        <span className="shrink-0 text-[var(--ui-text-dim)]">
                          {u.kind}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Run Contracts pool */}
                <div className="mt-2.5 space-y-1.5 border-t-2 border-[var(--ui-outline)] pt-2 font-mono text-[13px]">
                  <div className="flex items-center justify-between text-[12px] font-bold uppercase tracking-wider text-[var(--ui-warn)]">
                    <span>Faction Run Contracts</span>
                    <span>+35 Rep · +25% Shards</span>
                  </div>
                  <div className="space-y-1">
                    {(FACTION_CONTRACT_DEFS[def.id] ?? []).map((contract) => (
                      <div
                        key={contract.title}
                        className="flex items-baseline justify-between gap-2 text-[12.5px]"
                      >
                        <span className="font-medium text-[var(--ui-text)]">
                          • {contract.title}
                        </span>
                        <span className="shrink-0 text-[var(--ui-text-dim)]">{contract.desc}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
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
