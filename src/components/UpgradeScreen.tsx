import { getUpgradeCost, UPGRADE_DEFS, UpgradeId } from '../game/meta';
import { HudSnapshot } from '../game/types';
import { PixelIcon } from './PixelIcon';

interface UpgradeScreenProps {
  hud: HudSnapshot;
  onBuy: (id: UpgradeId) => void;
  onStartRun: () => void;
  onOpenCollection: () => void;
  onOpenFactions: () => void;
  onBack: () => void;
  embedded?: boolean;
}

function UpgradeIcon({ id }: { id: UpgradeId }) {
  const props = { className: 'h-5 w-5', style: { color: 'var(--ui-accent)' } };
  switch (id) {
    case 'maxHp':
      return <PixelIcon name="heart" {...props} />;
    case 'damage':
      return <PixelIcon name="swords" {...props} />;
    case 'superChargeRate':
      return <PixelIcon name="zap" {...props} />;
    case 'totemCooldown':
      return <PixelIcon name="sparkles" {...props} />;
  }
}

export function UpgradeScreen({
  hud,
  onBuy,
  onStartRun,
  onOpenCollection,
  onOpenFactions,
  onBack,
  embedded = false,
}: UpgradeScreenProps) {
  const content = (
    <div
      className={
        embedded
          ? 'flex h-full min-h-0 w-full flex-col font-mono text-[var(--ui-text)]'
          : 'ui-panel relative z-10 flex max-h-[92dvh] w-full max-w-[440px] flex-col p-5'
      }
    >
        {/* Top bar: back + heading + banked Shards */}
        <div
          className={`flex shrink-0 items-center justify-between gap-3 border-b-2 border-[var(--ui-outline)] ${
            embedded ? 'pb-2.5' : 'pb-3.5'
          }`}
        >
          {!embedded ? (
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to title"
              className="ui-btn-secondary flex h-10 w-10 items-center justify-center"
            >
              <PixelIcon name="arrow-left" className="h-4.5 w-4.5" />
            </button>
          ) : (
            <div className="hidden sm:block" aria-hidden="true" />
          )}

          <div className="text-center">
            <h2 className="ms-header px-text-shadow text-lg tracking-wider text-[var(--ui-text)]">
              Upgrades
            </h2>
            {hud.unlockedPerkKeys.length > 0 && (
              <p className="mt-0.5 inline-flex items-center gap-1 font-mono text-[13px] text-[var(--ui-text-dim)]">
                <PixelIcon name="lock" className="h-3 w-3" />
                {hud.unlockedPerkKeys.length} secured in pool
              </p>
            )}
          </div>

          <div
            aria-label={`${hud.bankedShards} banked shards`}
            className="flex items-center gap-1.5 font-mono text-[14px] font-bold tabular-nums text-[var(--ui-text)]"
          >
            <PixelIcon name="gem" className="h-4 w-4" style={{ color: 'var(--ui-accent)' }} />
            <span>{hud.bankedShards}</span>
          </div>
        </div>

        {/* Scrollable upgrade list */}
        <div
          className={`-mx-2 mt-2 flex-1 overflow-y-auto px-2 py-2 ${
            embedded ? 'grid grid-cols-1 content-start gap-3 md:grid-cols-2' : 'space-y-2.5'
          }`}
        >
          {UPGRADE_DEFS.map((def) => {
            const level = hud.upgrades[def.id];
            const isMax = level >= def.maxLevel;
            const cost = getUpgradeCost(def, level);
            const canAfford = cost !== null && hud.bankedShards >= cost;

            return (
              <div
                key={def.id}
                className="ui-panel-inner flex items-center gap-3 p-3.5"
              >
                <div className="ui-panel-inner flex h-11 w-11 shrink-0 items-center justify-center bg-[var(--ui-bg)]">
                  <UpgradeIcon id={def.id} />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <div className="truncate font-mono text-[13px] font-bold text-[var(--ui-text)]">
                      {def.name}
                    </div>
                    <span className="shrink-0 font-mono text-[13px] font-semibold tabular-nums text-[var(--ui-text-dim)]">
                      Lv {level}/{def.maxLevel}
                    </span>
                  </div>
                  <div className="mt-0.5 font-mono text-[14px] leading-snug text-[var(--ui-text-dim)]">
                    <span>{def.perLevelLabel}</span>
                    {level > 0 && (
                      <span className="ml-1 tabular-nums" style={{ color: 'var(--ui-accent)' }}>
                        ({def.formatBonus(level)})
                      </span>
                    )}
                  </div>
                  {/* 10 crisp square level pips */}
                  <div className="mt-1.5 flex gap-0.5" aria-hidden="true">
                    {Array.from({ length: def.maxLevel }).map((_, i) => (
                      <span
                        key={i}
                        className={`h-2 flex-1 rounded-none border border-[var(--ui-outline)] ${i === 4 ? 'mr-0.5' : ''}`}
                        style={{
                          backgroundColor: i < level ? 'var(--ui-accent)' : 'var(--ui-panel-inset)',
                          boxShadow:
                            i < level ? 'inset 1px 1px 0 rgba(255,255,255,0.4)' : undefined,
                        }}
                      />
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isMax || !canAfford}
                  onClick={() => onBuy(def.id)}
                  aria-label={
                    isMax
                      ? `${def.name} maxed`
                      : `Buy ${def.name} for ${cost} Shards`
                  }
                  className="ms-header ui-btn flex h-12 min-w-[76px] shrink-0 flex-col items-center justify-center px-2.5 text-[13px] font-bold"
                >
                  {isMax ? (
                    <span>MAX</span>
                  ) : (
                    <>
                      <span>BUY</span>
                      <span className="mt-0.5 flex items-center gap-0.5 font-mono text-[13px] tabular-nums">
                        <PixelIcon name="gem" className="h-3 w-3" />
                        {cost}
                      </span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>

        {/* Collection + Factions (quiet secondary) + Start Run (single primary CTA) */}
        {!embedded && (
          <div className="mt-4 flex shrink-0 flex-col gap-2.5">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onOpenCollection}
                aria-label="Open collection"
                className="ms-header ui-btn-secondary inline-flex h-11 w-full items-center justify-center gap-1.5 px-3 text-[13px] font-bold uppercase tracking-wide"
              >
                <PixelIcon name="book" className="h-4 w-4 text-[var(--ui-text-dim)]" />
                Collection
              </button>

              <button
                type="button"
                onClick={onOpenFactions}
                aria-label="Open factions"
                className="ms-header ui-btn-secondary inline-flex h-11 w-full items-center justify-center gap-1.5 px-3 text-[13px] font-bold uppercase tracking-wide"
              >
                <PixelIcon name="swords" className="h-4 w-4 text-[var(--ui-text-dim)]" />
                Factions
              </button>
            </div>

            <button
              type="button"
              onClick={onStartRun}
              aria-label="Start run"
              className="ms-header ui-btn inline-flex h-13 w-full items-center justify-center gap-2.5 px-6 text-[16px] font-bold uppercase tracking-wider"
            >
              <PixelIcon name="play" className="h-4.5 w-4.5" />
              START RUN
            </button>
          </div>
        )}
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
