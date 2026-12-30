import {
  getTierProgressView,
  rarityToPerkTier,
} from '../game/perkLevels';
import { HudSnapshot } from '../game/types';
import { InputGlyph } from './InputGlyph';
import { PixelIcon } from './PixelIcon';
import { SynergyBuildStrip } from './SynergyBuildStrip';
import { PixelScrollList, UpgradeRow, useIsWideLayout } from './UpgradeRow';
import { WeaponIcon } from './WeaponIcon';

interface PauseOverlayProps {
  hud: HudSnapshot;
  onResume: () => void;
  onRestart: () => void;
  onQuitToMenu: () => void;
}

export function PauseOverlay({ hud, onResume, onRestart, onQuitToMenu }: PauseOverlayProps) {
  const isWide = useIsWideLayout();

  const headerChips: string[] = hud.isBonusRoom
    ? [`Bonus ${hud.bonusDepth}`, `Wave ${hud.wave}/${hud.totalWaves}`]
    : hud.isBossRoom
    ? [`Act ${hud.act} Boss`, hud.bossName ?? 'Boss']
    : [
        `Act ${hud.act}`,
        `Round ${hud.roundInAct}/${hud.roundsPerAct}`,
        `Wave ${hud.wave}/${hud.totalWaves}`,
      ];

  const contractSection = hud.activeContract && (
    <div
      className="ui-panel-inner p-3 text-left font-mono"
      style={{
        border: `1px solid ${hud.activeContract.completed ? 'var(--ui-ok)' : 'var(--ui-outline)'}`,
      }}
    >
      <div className="flex items-center justify-between gap-2 text-[11.5px] font-bold uppercase tracking-wider text-[var(--ui-warn)]">
        <span>Faction Contract</span>
        <span
          className={
            hud.activeContract.completed
              ? 'inline-flex shrink-0 items-center gap-1 font-bold text-[var(--ui-ok)]'
              : 'shrink-0 tabular-nums text-[var(--ui-text-dim)]'
          }
        >
          {hud.activeContract.completed ? (
            <>
              <PixelIcon name="check" className="h-3 w-3" />
              COMPLETED
            </>
          ) : (
            `${hud.activeContract.currentValue}/${hud.activeContract.targetValue}`
          )}
        </span>
      </div>
      <div className="mt-1 break-words text-[13.5px] font-bold leading-snug text-[var(--ui-text)]">
        {hud.activeContract.title}
      </div>
      <div className="mt-0.5 text-[12px] leading-snug text-[var(--ui-text-dim)]">
        {hud.activeContract.description}
      </div>
      {(() => {
        const target = Math.max(1, hud.activeContract.targetValue);
        const pct = hud.activeContract.completed
          ? 100
          : Math.max(0, Math.min(100, (hud.activeContract.currentValue / target) * 100));
        return (
          <div className="ui-bar-slim mt-2 w-full" aria-hidden="true">
            <div
              className="ui-bar-slim-fill"
              style={{
                width: `${pct}%`,
                backgroundColor: hud.activeContract.completed ? 'var(--ui-ok)' : 'var(--ui-warn)',
              }}
            />
          </div>
        );
      })()}
      <div
        className="mt-2 flex items-center justify-between gap-2 pt-1.5 text-[11.5px] text-[var(--ui-warn)]"
        style={{ borderTop: '1px solid var(--ui-outline)' }}
      >
        <span>Extraction Bonus:</span>
        <span className="shrink-0 whitespace-nowrap font-semibold">+35 Rep · +25% Shards</span>
      </div>
    </div>
  );

  const sessionControlSection = (
    <div
      className={
        isWide
          ? 'ui-panel-inner flex flex-col gap-2 p-3'
          : 'flex w-full flex-col gap-2'
      }
      style={isWide ? { border: '1px solid var(--ui-outline)' } : undefined}
    >
      {isWide && (
        <div className="font-mono text-[11.5px] font-bold uppercase tracking-wider text-[var(--ui-text-dim)]">
          Session Control
        </div>
      )}
      <button
        type="button"
        onClick={onResume}
        aria-label="Resume run"
        className="ms-header ui-btn relative inline-flex h-11 w-full items-center justify-center gap-2 text-[14px] font-bold uppercase tracking-wider"
      >
        <PixelIcon name="play" className="h-4 w-4" />
        Resume
        <InputGlyph
          keyboard="ESC"
          gamepad="B"
          gamepadConnected={hud.gamepadConnected}
          className={`pointer-events-none absolute right-3 ${
            hud.gamepadConnected ? '' : 'bg-[var(--ui-bg)] text-[var(--ui-text-dim)]'
          }`}
        />
      </button>
      <div className={isWide ? 'flex flex-col gap-2' : 'grid grid-cols-2 gap-2'}>
        <button
          type="button"
          onClick={onQuitToMenu}
          aria-label="Quit to menu"
          className="ms-header ui-btn-danger inline-flex h-10 w-full items-center justify-center gap-1.5 px-3 text-[12.5px] font-bold uppercase whitespace-nowrap"
        >
          <PixelIcon name="logout" className="h-3.5 w-3.5" />
          Quit to Menu
        </button>
        <button
          type="button"
          onClick={onRestart}
          aria-label="Restart run"
          className="ms-header ui-btn-danger inline-flex h-10 w-full items-center justify-center gap-1.5 px-3 text-[12.5px] font-bold uppercase whitespace-nowrap"
        >
          <PixelIcon name="rotate-ccw" className="h-3.5 w-3.5" />
          Restart Run
        </button>
      </div>
    </div>
  );

  const weaponSection = hud.weapon && (() => {
    const wProg = getTierProgressView(rarityToPerkTier(hud.weapon.rarity), hud.weapon.xp ?? 0);
    const wMeta = wProg.tierMeta;
    const wNextMeta = wProg.nextTierMeta;
    const bonusPct = Math.round((hud.weapon.powerMult - 1) * 100);
    return (
      <div
        className="ui-panel-inner p-3 text-left"
        style={{ border: '1px solid var(--ui-outline)' }}
      >
        <div className="mb-2 font-mono text-[11.5px] font-bold uppercase tracking-wider text-[var(--ui-text-dim)]">
          Equipped Weapon
        </div>
        <div className="flex items-start gap-3 font-mono">
          <div
            className="flex h-12 w-12 shrink-0 items-center justify-center bg-[var(--ui-bg)]"
            style={{ border: `1px solid ${wMeta.border}` }}
          >
            <WeaponIcon weaponId={hud.weapon.id} color={wMeta.color} className="h-6 w-6" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <span
                className="min-w-0 flex-1 break-words text-[14px] font-bold leading-[18px] text-[var(--ui-text)]"
                style={{
                  display: '-webkit-box',
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: 'vertical',
                  overflow: 'hidden',
                  textOverflow: 'clip',
                }}
              >
                {hud.weapon.name}
              </span>
              <span
                className="shrink-0 whitespace-nowrap text-[12.5px] font-bold tabular-nums"
                style={{ color: wMeta.color }}
              >
                {wMeta.label}
                {bonusPct > 0 ? ` +${bonusPct}%` : ''}
              </span>
            </div>
            <div
              className="ui-bar-slim mt-2 w-full"
              role="progressbar"
              aria-label={`${hud.weapon.name} progress to ${wNextMeta?.label ?? 'max tier'}`}
              aria-valuenow={Math.round(wProg.xpRequired !== null ? wProg.pct : 100)}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className="ui-bar-slim-fill"
                style={{
                  width: `${wProg.xpRequired !== null ? Math.max(0, Math.min(100, wProg.pct)) : 100}%`,
                  backgroundColor: wNextMeta?.color ?? wMeta.color,
                }}
              />
            </div>
            <div
              className="mt-1 whitespace-nowrap text-[11.5px] leading-[14px] tabular-nums"
              style={{ color: wProg.xpRequired !== null ? 'var(--ui-text-dim)' : wMeta.color }}
            >
              {wProg.xpRequired !== null
                ? `${Math.floor(wProg.currentXp)} / ${wProg.xpRequired} · ${Math.round(wProg.pct)}% to ${wNextMeta?.label ?? ''}`
                : `${wMeta.label} · MAX`}
            </div>
          </div>
        </div>
      </div>
    );
  })();

  const upgradesSection = (
    <div
      className={`ui-panel-inner flex flex-col p-3 text-left ${
        isWide ? 'min-h-0 flex-1' : ''
      }`}
      style={{ border: '1px solid var(--ui-outline)' }}
    >
      <div className="mb-2 flex shrink-0 items-center justify-between gap-2 font-mono text-[11.5px] font-bold uppercase tracking-wider text-[var(--ui-text-dim)]">
        <span>Active Upgrades</span>
        <span className="tabular-nums" style={{ color: 'var(--ui-accent)' }}>
          {hud.perks.length}
        </span>
      </div>

      {hud.perks.length > 0 ? (
        isWide ? (
          <PixelScrollList
            ariaLabel="Active upgrades"
            snapWholeRows
            contentClassName="flex flex-col gap-1.5"
          >
            {hud.perks.map((perk) => (
              <UpgradeRow key={perk.id} perk={perk} />
            ))}
          </PixelScrollList>
        ) : (
          <div className="flex flex-col gap-1.5">
            {hud.perks.map((perk) => (
              <UpgradeRow key={perk.id} perk={perk} />
            ))}
          </div>
        )
      ) : (
        <p className="font-mono text-[13px] text-[var(--ui-text-dim)]">
          No upgrades yet
        </p>
      )}
    </div>
  );

  const synergiesSection = hud.perks.length > 0 && (
    <SynergyBuildStrip
      ownedPerkIds={hud.perks.map((p) => p.baseId)}
      classId={hud.classId}
      compact
    />
  );

  return (
    <div className="safe-top safe-bottom ui-modal-backdrop absolute inset-0 z-30 flex items-center justify-center px-3 py-3 font-mono text-[var(--ui-text)] sm:px-6">
      <div
        className="ui-panel flex max-h-[88vh] w-full flex-col overflow-hidden"
        style={{ maxWidth: 'min(1040px, 92vw)' }}
      >
        {/* Pinned Header */}
        <div
          className="flex shrink-0 flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-5"
          style={{ borderBottom: '1px solid var(--ui-outline)' }}
        >
          <h2 className="ms-header px-text-shadow text-xl uppercase tracking-wider text-[var(--ui-text)] sm:text-2xl">
            Paused
          </h2>
          <div className="flex flex-wrap items-center justify-end gap-1.5">
            {headerChips.map((label, idx) => (
              <span
                key={`${label}-${idx}`}
                className="inline-flex items-center whitespace-nowrap bg-[var(--ui-panel-inset)] px-2 py-0.5 font-mono text-[11.5px] font-semibold uppercase tracking-wide tabular-nums text-[var(--ui-text-dim)]"
                style={{ border: '1px solid var(--ui-outline)' }}
              >
                {label}
              </span>
            ))}
          </div>
        </div>

        {/* Body */}
        {isWide ? (
          <div className="grid min-h-0 flex-1 grid-cols-[2fr_3fr] items-stretch overflow-hidden">
            {/* LEFT column (40%): Contract, Session Control, Synergies */}
            <div
              className="flex min-h-0 flex-col gap-3 overflow-y-auto p-4 ui-pixel-scroll"
              style={{ borderRight: '1px solid var(--ui-outline)' }}
            >
              {contractSection}
              {sessionControlSection}
              {synergiesSection}
            </div>

            {/* RIGHT column (60%): Equipped Weapon, Active Upgrades (fills remaining height) */}
            <div className="flex min-h-0 flex-col gap-3 overflow-hidden p-4">
              {weaponSection}
              {upgradesSection}
            </div>
          </div>
        ) : (
          <>
            {/* Below 900px: single column scrolling body (contract, weapon, upgrades, synergies) */}
            <div className="ui-pixel-scroll min-h-0 flex-1 overflow-y-auto p-4">
              <div className="flex flex-col gap-3">
                {contractSection}
                {weaponSection}
                {upgradesSection}
                {synergiesSection}
              </div>
            </div>

            {/* Below 900px: pinned footer with session control buttons */}
            <div
              className="shrink-0 bg-[var(--ui-panel)] px-4 py-3"
              style={{ borderTop: '1px solid var(--ui-outline)' }}
            >
              {sessionControlSection}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
