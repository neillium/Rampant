import { useEffect, useState } from 'react';
import { CLASS_MASTERY_DEFS } from '../game/classes';
import { getPerkTierMeta, getTierProgressView } from '../game/perkLevels';
import { HudSnapshot, isBossRoomNumber, ROUNDS_PER_ACT } from '../game/types';
import { FactionResultBanner } from './FactionResultBanner';
import { InputGlyph } from './InputGlyph';
import { PerkCategoryIcon } from './PerkCategoryIcon';
import { PixelIcon } from './PixelIcon';
import { PixelScrollList, UpgradeRow, useIsWideLayout } from './UpgradeRow';

interface VictoryOverlayProps {
  hud: HudSnapshot;
  onReturnToHub: () => void;
  onRestart: () => void;
}

type ExtractedTab = 'xp' | 'build';

export function VictoryOverlay({ hud, onReturnToHub, onRestart }: VictoryOverlayProps) {
  const isWide = useIsWideLayout();
  const [activeTab, setActiveTab] = useState<ExtractedTab>('xp');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }
      if (e.code === 'KeyQ') {
        setActiveTab('xp');
      } else if (e.code === 'KeyE') {
        setActiveTab('build');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const depthLabel =
    hud.bonusDepth > 0
      ? `Act ${hud.act} Boss + ${hud.bonusDepth} Bonus ${hud.bonusDepth === 1 ? 'Room' : 'Rooms'}`
      : isBossRoomNumber(hud.room)
      ? `Act ${hud.act} Boss`
      : `Act ${hud.act} · Round ${hud.roundInAct}/${ROUNDS_PER_ACT}`;

  const hasXpRightColumn = hud.postExfilProgress.length > 0;
  const unlockedPerksCount = hud.newlyUnlockedPerks.length;
  const hasUnlocks = unlockedPerksCount > 0 || Boolean(hud.newlyMasteredClass);
  const unlockedCount = unlockedPerksCount + (hud.newlyMasteredClass ? 1 : 0);

  const bankedSection = (
    <div
      className="ui-panel-inner px-4 py-3 text-left"
      style={{ border: '1px solid var(--ui-outline)' }}
    >
      <div className="font-mono text-[12px] uppercase tracking-wider text-[var(--ui-text-dim)]">
        Banked This Run
      </div>
      <div className="mt-1 flex items-center gap-2 font-mono text-3xl font-bold leading-none tabular-nums text-[var(--ui-text)]">
        <PixelIcon name="gem" className="h-6 w-6 text-[var(--ui-accent)]" />
        <span>+{hud.extractedShards}</span>
      </div>
      <div className="mt-1.5 font-mono text-[13px] tabular-nums text-[var(--ui-text-dim)]">
        Total Banked:{' '}
        <span className="font-semibold text-[var(--ui-text)]">{hud.bankedShards} Shards</span>
      </div>
    </div>
  );

  const factionRepSection = hud.lastFactionResult && (
    <FactionResultBanner result={hud.lastFactionResult} className="mt-0" />
  );

  const contractSection = hud.activeContract && (
    <div
      className="ui-panel-inner px-3.5 py-2.5 text-left font-mono text-[12.5px]"
      style={{
        border: `1px solid ${hud.activeContract.completed ? 'var(--ui-ok)' : 'var(--fx-border)'}`,
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-bold uppercase tracking-wider text-[var(--ui-accent)]">
          Contract: {hud.activeContract.title}
        </span>
        <span
          className="font-bold tabular-nums"
          style={{ color: hud.activeContract.completed ? 'var(--ui-ok)' : 'var(--ui-warn)' }}
        >
          {hud.activeContract.completed
            ? 'COMPLETED (+25% Shards · +35 Rep)'
            : 'FAILED / INCOMPLETE'}
        </span>
      </div>
      <div className="mt-0.5 text-[var(--ui-text-dim)]">
        {hud.activeContract.description}
      </div>
    </div>
  );

  const buildCount = hud.perks.length;

  const masterySection = hud.newlyMasteredClass && (() => {
    const m = CLASS_MASTERY_DEFS[hud.newlyMasteredClass];
    return (
      <div
        className="ui-panel-inner px-3.5 py-2.5 text-left font-mono"
        style={{ border: `1px solid ${m.color}` }}
      >
        <div
          className="inline-flex items-center gap-1 text-[11.5px] font-bold uppercase tracking-wider"
          style={{ color: m.color }}
        >
          <PixelIcon name="award" className="h-3.5 w-3.5 shrink-0" />
          <span>Roster Mastery Unlocked · {m.name}</span>
        </div>
        <div className="mt-0.5 text-[13px] font-bold text-[var(--ui-text)]">
          Account-Wide Bonus Active: {m.bonusLabel} (All Classes)
        </div>
      </div>
    );
  })();

  const seasonGearXpSection = hud.postExfilProgress.length > 0 && (
    <div className="flex shrink-0 flex-col gap-2 text-left">
      <div className="flex items-center justify-between gap-2 font-mono text-[12px] font-bold uppercase tracking-wider text-[var(--ui-text)]">
        <span>Season Gear XP</span>
        <span className="text-[11.5px] font-normal text-[var(--ui-text-dim)]">
          Committed on Exfil
        </span>
      </div>
      {hud.postExfilProgress.map((item) => {
        const progress = getTierProgressView(item.newTier, item.newXp);
        const prevMeta = getPerkTierMeta(item.prevTier);
        const meta = progress.tierMeta;
        const nextMeta = progress.nextTierMeta;
        return (
          <div
            key={`${item.kind}-${item.id}`}
            style={{ border: `1px solid ${meta.border}` }}
            className="ui-panel-inner px-3 py-2.5"
          >
            <div className="flex items-start justify-between gap-2 font-mono">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className="break-words text-[13.5px] font-bold leading-[17px] text-[var(--ui-text)]"
                    style={{
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                      textOverflow: 'clip',
                    }}
                  >
                    {item.name}
                  </span>
                  {item.isFactionWeapon && (
                    <span
                      className="inline-flex items-center bg-[var(--ui-bg)] px-1.5 py-[1px] text-[11px] font-bold uppercase tracking-wide text-[var(--ui-text-dim)]"
                      style={{ border: '1px solid var(--ui-outline)' }}
                    >
                      Faction
                    </span>
                  )}
                  {(item.catchUpBonusPct ?? 0) > 0 && (
                    <span
                      className="inline-flex items-center px-1.5 py-[1px] text-[11px] font-bold uppercase tracking-wide text-[var(--ui-info)]"
                      style={{
                        border: '1px solid var(--ui-info)',
                        backgroundColor: 'var(--ui-info-bg)',
                      }}
                    >
                      CATCH-UP +{item.catchUpBonusPct}%
                    </span>
                  )}
                </div>
                <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11.5px]">
                  {item.leveledUp ? (
                    <span className="inline-flex items-center font-bold">
                      <span style={{ color: prevMeta.color }}>{prevMeta.label}</span>
                      <span className="mx-1 text-[var(--ui-text-dim)]">→</span>
                      <span
                        className="inline-flex items-center gap-0.5"
                        style={{ color: meta.color }}
                      >
                        {meta.label}
                        <PixelIcon name="arrow-up" className="h-3 w-3" />
                      </span>
                    </span>
                  ) : (
                    <span className="font-bold" style={{ color: meta.color }}>
                      {meta.label}
                    </span>
                  )}
                  <span className="text-[var(--ui-text-faint)]">·</span>
                  <span className="tabular-nums text-[var(--ui-text-dim)]">
                    {item.kind === 'weapon'
                      ? 'Loadout Weapon'
                      : item.kind === 'core'
                      ? 'Seasonal Core'
                      : 'Starting Perk'}
                  </span>
                </div>
              </div>

              <div className="shrink-0 text-right font-mono tabular-nums">
                <div className="whitespace-nowrap text-[13.5px] font-bold text-[var(--ui-accent)]">
                  +{Math.round(item.xpAwarded)} XP
                </div>
                {item.exfilBonusXp > 0 && (
                  <div className="whitespace-nowrap text-[11px] text-[var(--ui-text-dim)]">
                    {Math.round(item.combatXp)}+{Math.round(item.exfilBonusXp)} Exfil
                  </div>
                )}
              </div>
            </div>

            {progress.xpRequired !== null ? (
              <div className="mt-2">
                <div
                  className="ui-bar-slim w-full"
                  role="progressbar"
                  aria-label={`${item.name} XP to ${nextMeta?.label ?? 'next tier'}`}
                  aria-valuenow={Math.round(progress.pct)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div
                    className="ui-bar-slim-fill"
                    style={{
                      width: `${Math.max(0, Math.min(100, progress.pct))}%`,
                      backgroundColor: nextMeta?.color ?? meta.color,
                    }}
                  />
                </div>
                <div className="mt-1 flex items-center justify-between gap-2 font-mono text-[11.5px] tabular-nums text-[var(--ui-text-dim)]">
                  <span className="whitespace-nowrap">
                    {Math.floor(progress.currentXp)}/{progress.xpRequired} XP ({Math.round(progress.pct)}%)
                  </span>
                  <span className="whitespace-nowrap">
                    {Math.ceil(progress.remainingXp)} left →{' '}
                    <span style={{ color: nextMeta?.color }}>{nextMeta?.label}</span>
                  </span>
                </div>
              </div>
            ) : (
              <div className="mt-2">
                <div className="ui-bar-slim w-full" aria-hidden="true">
                  <div
                    className="ui-bar-slim-fill"
                    style={{ width: '100%', backgroundColor: meta.color }}
                  />
                </div>
                <div
                  className="mt-1 whitespace-nowrap font-mono text-[11.5px] font-bold"
                  style={{ color: meta.color }}
                >
                  {meta.label} · Max Season Rank
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );

  const unlockedGridCards = hud.newlyUnlockedPerks.map((perk, idx) => {
    const meta = getPerkTierMeta(perk.rarity);
    return (
      <div
        key={`${perk.id}-${idx}`}
        className="snap-start flex items-start gap-2.5 bg-[var(--ui-panel)] px-2.5 py-2 font-mono"
        style={{
          minHeight: '58px',
          borderTop: '1px solid var(--ui-outline)',
          borderRight: '1px solid var(--ui-outline)',
          borderBottom: '1px solid var(--ui-outline)',
          borderLeft: '1px solid var(--ui-warn)',
        }}
      >
        <div
          className="flex h-10 w-10 shrink-0 items-center justify-center bg-[var(--ui-bg)]"
          style={{ border: `1px solid ${meta.border}` }}
        >
          <PerkCategoryIcon
            category={perk.category}
            color={meta.color}
            className="h-5 w-5"
          />
        </div>
        <div className="min-w-0 flex-1">
          <div
            className="break-words text-[13px] font-bold leading-[16px] text-[var(--ui-text)]"
            style={{
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
              textOverflow: 'clip',
            }}
          >
            {perk.name}
          </div>
          <div
            className="mt-0.5 text-[11px] font-bold uppercase tracking-wider"
            style={{ color: meta.color }}
          >
            {perk.leveledFromTier
              ? `${meta.label.toUpperCase()} · UPGRADED`
              : meta.label.toUpperCase()}
          </div>
        </div>
      </div>
    );
  });

  const tabBar = (
    <div
      className="shrink-0 px-3.5 py-2 sm:px-6"
      style={{ borderBottom: '1px solid var(--ui-outline)' }}
    >
      <div
        role="tablist"
        aria-label="Extraction report sections"
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
            e.preventDefault();
            setActiveTab((prev) => (prev === 'xp' ? 'build' : 'xp'));
          }
        }}
        className="ui-panel-inner grid grid-cols-2 gap-1 p-0.5"
      >
        <button
          type="button"
          role="tab"
          id="extracted-tab-xp"
          aria-selected={activeTab === 'xp'}
          aria-controls="extracted-panel-xp"
          onClick={() => setActiveTab('xp')}
          className={`ms-header ui-tab flex h-9 items-center justify-center gap-1.5 px-2 text-[12px] font-bold uppercase tracking-wider ${
            activeTab === 'xp' ? 'ui-tab-active' : ''
          }`}
        >
          <InputGlyph
            keyboard="Q"
            gamepad="LB"
            gamepadConnected={hud.gamepadConnected}
            className="hidden sm:inline-flex"
          />
          <span>XP &amp; Rewards</span>
        </button>

        <button
          type="button"
          role="tab"
          id="extracted-tab-build"
          aria-selected={activeTab === 'build'}
          aria-controls="extracted-panel-build"
          onClick={() => setActiveTab('build')}
          className={`ms-header ui-tab flex h-9 items-center justify-center gap-1.5 px-2 text-[12px] font-bold uppercase tracking-wider ${
            activeTab === 'build' ? 'ui-tab-active' : ''
          }`}
        >
          {hasUnlocks && (
            <PixelIcon
              name="lock-open"
              className="h-3.5 w-3.5 shrink-0"
              style={{ color: 'var(--ui-warn)' }}
            />
          )}
          <span>
            {hasUnlocks
              ? `Run Build & Unlocks (${buildCount})`
              : `Run Build (${buildCount})`}
          </span>
          <InputGlyph
            keyboard="E"
            gamepad="RB"
            gamepadConnected={hud.gamepadConnected}
            className="hidden sm:inline-flex"
          />
        </button>
      </div>
    </div>
  );

  const xpTabContent = (
    <div
      role="tabpanel"
      id="extracted-panel-xp"
      aria-labelledby="extracted-tab-xp"
      className="flex min-h-0 flex-1 flex-col"
    >
      {isWide && hasXpRightColumn ? (
        <div className="grid flex-1 grid-cols-[44fr_56fr] items-start">
          {/* LEFT: Banked This Run, Faction Rep, Contract */}
          <div
            className="flex h-full flex-col gap-2.5 p-3.5 sm:p-4"
            style={{ borderRight: '1px solid var(--ui-outline)' }}
          >
            {bankedSection}
            {factionRepSection}
            {contractSection}
          </div>

          {/* RIGHT: Season Gear XP cards */}
          <div className="flex flex-col gap-2.5 p-3.5 sm:p-4">
            {seasonGearXpSection}
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-2.5 p-3.5 sm:p-4">
          {bankedSection}
          {factionRepSection}
          {contractSection}
          {seasonGearXpSection}
        </div>
      )}
    </div>
  );

  const buildTabContent = (
    <div
      role="tabpanel"
      id="extracted-panel-build"
      aria-labelledby="extracted-tab-build"
      className="flex min-h-[280px] flex-1 flex-col gap-3 p-3.5 text-left sm:p-4"
    >
      {hasUnlocks && (
        <div
          className="ui-panel-inner flex shrink-0 flex-col gap-2 p-3"
          style={{ border: '1px solid var(--ui-outline)' }}
        >
          <div className="flex items-center justify-between gap-2 font-mono text-[12px] font-bold uppercase tracking-wider text-[var(--ui-text)]">
            <span className="inline-flex items-center gap-1.5">
              <PixelIcon
                name="lock-open"
                className="h-3.5 w-3.5 shrink-0"
                style={{ color: 'var(--ui-warn)' }}
              />
              <span>Unlocked ({unlockedCount})</span>
            </span>
          </div>
          {masterySection}
          {unlockedPerksCount > 0 && (
            <PixelScrollList
              ariaLabel="Unlocked perks"
              snapWholeRows
              className="max-h-[196px]"
              contentClassName="grid grid-cols-1 gap-1.5 min-[520px]:grid-cols-2 min-[1400px]:grid-cols-3"
            >
              {unlockedGridCards}
            </PixelScrollList>
          )}
        </div>
      )}

      <div
        className="ui-panel-inner flex min-h-[200px] flex-1 flex-col overflow-hidden p-3"
        style={{ border: '1px solid var(--ui-outline)' }}
      >
        <div className="mb-2 flex shrink-0 items-center justify-between gap-2 font-mono text-[12px] font-bold uppercase tracking-wider text-[var(--ui-text)]">
          <span>Run Build ({buildCount})</span>
        </div>
        {buildCount > 0 ? (
          <PixelScrollList
            ariaLabel="Run build"
            snapWholeRows
            contentClassName="grid grid-cols-1 gap-1.5 min-[520px]:grid-cols-2 min-[1400px]:grid-cols-3"
          >
            {hud.perks.map((perk) => (
              <UpgradeRow key={perk.id} perk={perk} />
            ))}
          </PixelScrollList>
        ) : (
          <div className="flex flex-1 items-center justify-center font-mono text-[12.5px] text-[var(--ui-text-dim)]">
            No upgrades collected this run
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="ms-menu-bg safe-top safe-bottom absolute inset-0 z-30 flex items-center justify-center overflow-hidden px-3 py-3 font-mono text-[var(--ui-text)] sm:px-6">
      <div aria-hidden="true" className="ms-menu-glitch absolute inset-0 z-0" />

      <div className="ui-panel relative z-10 flex max-h-[88vh] w-full max-w-[min(1040px,92vw)] flex-col overflow-hidden min-[1400px]:max-w-[min(1260px,92vw)]">
        {/* Pinned Header with Title + Run Telemetry Box */}
        <div
          className="flex shrink-0 flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6"
          style={{ borderBottom: '1px solid var(--ui-outline)' }}
        >
          <div className="text-left">
            <p className="font-mono text-[12.5px] font-semibold uppercase tracking-wide text-[var(--ui-accent)]">
              {depthLabel}
            </p>
            <h2 className="ms-header px-text-shadow mt-0.5 text-2xl uppercase tracking-wider text-[var(--ui-text)] sm:text-3xl">
              Extracted
            </h2>
          </div>

          <div
            className="ui-panel-inner grid min-w-[240px] grid-cols-3 py-1.5 text-center sm:min-w-[290px]"
            style={{ border: '1px solid var(--ui-outline)' }}
          >
            <div className="px-3" style={{ borderRight: '1px solid var(--ui-outline)' }}>
              <div className="font-mono text-[11.5px] text-[var(--ui-text-dim)]">Kills</div>
              <div className="mt-0.5 font-mono text-lg font-bold leading-tight tabular-nums text-[var(--ui-text)]">
                {hud.kills}
              </div>
            </div>
            <div className="px-3" style={{ borderRight: '1px solid var(--ui-outline)' }}>
              <div className="font-mono text-[11.5px] text-[var(--ui-text-dim)]">Perks</div>
              <div className="mt-0.5 font-mono text-lg font-bold leading-tight tabular-nums text-[var(--ui-accent)]">
                {hud.perks.length}
              </div>
            </div>
            <div className="px-3">
              <div className="font-mono text-[11.5px] text-[var(--ui-text-dim)]">Score</div>
              <div className="mt-0.5 font-mono text-lg font-bold leading-tight tabular-nums text-[var(--ui-text)]">
                {hud.score}
              </div>
            </div>
          </div>
        </div>

        {/* Pinned 2-Tab Selector */}
        {tabBar}

        {/* Active Tab Body */}
        <div className="ui-pixel-scroll flex min-h-0 flex-1 flex-col overflow-y-auto">
          {activeTab === 'xp' ? xpTabContent : buildTabContent}
        </div>

        {/* Pinned Footer Actions */}
        <div
          className="grid shrink-0 grid-cols-1 gap-3 bg-[var(--ui-panel)] px-4 py-3 sm:grid-cols-2 sm:px-6"
          style={{ borderTop: '1px solid var(--ui-outline)' }}
        >
          <button
            type="button"
            onClick={onReturnToHub}
            aria-label="Return to hub"
            className="ms-header ui-btn inline-flex h-11 w-full items-center justify-center gap-2 whitespace-nowrap px-6 text-[13.5px] font-bold uppercase tracking-wide"
          >
            <PixelIcon name="arrow-left" className="h-4.5 w-4.5 shrink-0" />
            Return to Hub
          </button>
          <button
            type="button"
            onClick={onRestart}
            aria-label="Play again"
            className="ms-header ui-btn-secondary inline-flex h-11 w-full items-center justify-center gap-2 whitespace-nowrap px-6 text-[13.5px] font-bold uppercase tracking-wide"
          >
            <PixelIcon name="rotate-ccw" className="h-4 w-4 shrink-0 text-[var(--ui-text-dim)]" />
            Play Again
          </button>
        </div>
      </div>
    </div>
  );
}
