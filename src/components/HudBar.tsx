import { useLayoutEffect, useRef } from 'react';
import {
  getPerkTierMeta,
  getPerkTierStacks,
  getTierProgressView,
  rarityToPerkTier,
} from '../game/perkLevels';
import { HudSnapshot } from '../game/types';
import { PerkCategoryIcon } from './PerkCategoryIcon';
import { PixelIcon } from './PixelIcon';
import { ProgressDots } from './ProgressDots';
import { WeaponIcon } from './WeaponIcon';

interface HudBarProps {
  hud: HudSnapshot;
  muted: boolean;
  onToggleMute: () => void;
  onPause: () => void;
  onHeightChange?: (heightPx: number) => void;
}

export function HudBar({ hud, muted, onToggleMute, onPause, onHeightChange }: HudBarProps) {
  const headerRef = useRef<HTMLElement | null>(null);
  const showBossBar = hud.isBossRoom && hud.bossMaxHp > 0 && hud.bossHp > 0;
  const hasContract = Boolean(hud.activeContract);
  const contractCompleted = Boolean(hud.activeContract?.completed);
  const perkCount = hud.perks.length;

  useLayoutEffect(() => {
    if (!onHeightChange) return;
    const el = headerRef.current;
    if (!el) return;

    const measure = () => {
      // .safe-top applies env(safe-area-inset-top) as padding-top, so rect.height already includes it.
      const h = Math.ceil(el.getBoundingClientRect().height);
      if (h > 0) onHeightChange(h);
    };

    measure();

    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    observer?.observe(el);

    const vv = window.visualViewport;
    window.addEventListener('resize', measure);
    window.addEventListener('orientationchange', measure);
    vv?.addEventListener('resize', measure);

    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', measure);
      window.removeEventListener('orientationchange', measure);
      vv?.removeEventListener('resize', measure);
    };
  }, [onHeightChange, showBossBar, hasContract, contractCompleted, perkCount]);

  const bossPct = showBossBar
    ? Math.max(0, Math.min(100, (hud.bossHp / Math.max(1, hud.bossMaxHp)) * 100))
    : 0;

  // Growing stash icon scales subtly with unbanked Shards and unsecured loot (crisp pixel shadow, no soft blur)
  const stashTension = Math.min(1, hud.shards / 180 + hud.unsecuredCount * 0.25);
  const stashScale = stashTension >= 0.72 ? 1.2 : stashTension >= 0.35 ? 1.1 : 1;
  const stashColor = stashTension >= 0.72 ? '#fbbf24' : '#E0FCFF';
  const stashDropShadow =
    stashTension >= 0.72 ? 'drop-shadow(1px 1px 0 #0B1020)' : 'drop-shadow(1px 1px 0 #0B1020)';

  const weaponProg = hud.weapon
    ? getTierProgressView(rarityToPerkTier(hud.weapon.rarity), hud.weapon.xp ?? 0)
    : null;
  const weaponMeta = weaponProg?.tierMeta ?? null;
  const weaponNextMeta = weaponProg?.nextTierMeta ?? null;
  const weaponReq = weaponProg?.xpRequired ?? null;
  const weaponPct = weaponProg?.pct ?? 100;
  const weaponTitle =
    hud.weapon && weaponProg && weaponMeta
      ? weaponProg.xpRequired !== null && weaponNextMeta
        ? `${hud.weapon.name} (${weaponMeta.label}) · ${Math.floor(weaponProg.currentXp)}/${weaponProg.xpRequired} XP (${Math.round(weaponPct)}% to ${nextMetaLabel(weaponNextMeta.label)})`
        : `${hud.weapon.name} (${weaponMeta.label}) · Max tier`
      : '';

  return (
    <header
      ref={headerRef}
      className="pointer-events-none absolute top-0 left-0 right-0 z-20 flex flex-col items-stretch px-4 pt-1.5 pb-0.5"
    >
      <div className="pointer-events-auto flex w-full items-center justify-between gap-2.5 pt-0.5 pb-1">
        {/* Left/Center: single thin Boss HP bar (fixed crimson) OR compact Room/Wave label */}
        <div className="min-w-0 flex-1">
          {showBossBar ? (
            <div>
              <div className="mb-1 flex items-center justify-between gap-2 text-[13px] font-semibold">
                <span className="flex min-w-0 items-center gap-1.5 text-rose-200">
                  {hud.weapon && weaponMeta && (
                    <span
                      title={weaponTitle}
                      aria-label={weaponTitle}
                      className="px-slot relative flex h-7 w-7 shrink-0 flex-col items-center justify-center gap-[1px] overflow-hidden rounded-none border bg-[#060910] pt-[1px]"
                      style={{ borderColor: weaponMeta.border, color: weaponMeta.color }}
                    >
                      <WeaponIcon weaponId={hud.weapon.id} className="h-3.5 w-3.5" color={weaponMeta.color} />
                      {weaponReq !== null && (
                        <ProgressDots
                          pct={weaponPct}
                          color={weaponNextMeta?.color ?? weaponMeta.color}
                          size="xs"
                        />
                      )}
                    </span>
                  )}
                  <span className="ms-header px-text-shadow truncate text-[12.5px] tracking-wide">
                    Act {hud.act} · {hud.bossName ?? 'Void Sovereign'}
                    {hud.bossEnraged ? ' · Enraged' : ''}
                  </span>
                  {hud.bossPurgeOverclock && (
                    <span className="shrink-0 whitespace-nowrap rounded-none border border-rose-400/90 bg-rose-950/90 px-1.5 py-0.5 font-mono text-[10.5px] font-bold tracking-wider text-rose-200 animate-pulse">
                      PURGE OVERCLOCK
                    </span>
                  )}
                </span>
                <span className="shrink-0 font-mono tabular-nums text-rose-200/90">
                  {hud.bossHp}/{hud.bossMaxHp}
                </span>
              </div>
              <div className="px-bar relative h-2.5 w-full overflow-hidden rounded-none border border-rose-400/70 bg-[#060910]">
                <div
                  className={`px-bar-fill h-full transition-[width] duration-120 ease-out ${
                    hud.bossEnraged
                      ? 'bg-[#e11d48]'
                      : 'bg-[#f43f5e]'
                  }`}
                  style={{ width: `${bossPct}%` }}
                />
                {/* 25%, 50%, and 75% crisp pixel phase markers */}
                <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-1/4 w-[2px] -translate-x-1/2 bg-[#0B1020]/75" />
                <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-1/4 w-[1px] bg-white/60" />
                <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-1/2 w-[2px] -translate-x-1/2 bg-[#0B1020]/75" />
                <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-1/2 w-[1px] bg-white/75" />
                <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-3/4 w-[2px] -translate-x-1/2 bg-[#0B1020]/75" />
                <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-3/4 w-[1px] bg-white/60" />
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-[14px] font-medium text-slate-200">
              {hud.weapon && weaponMeta && (
                <span
                  title={weaponTitle}
                  aria-label={weaponTitle}
                  className="px-slot relative flex h-7.5 w-7.5 shrink-0 flex-col items-center justify-center gap-[1px] overflow-hidden rounded-none border bg-[#060910] pt-[1px]"
                  style={{ borderColor: weaponMeta.border, color: weaponMeta.color }}
                >
                  <WeaponIcon weaponId={hud.weapon.id} className="h-4 w-4" color={weaponMeta.color} />
                  {weaponReq !== null && (
                    <ProgressDots
                      pct={weaponPct}
                      color={weaponNextMeta?.color ?? weaponMeta.color}
                      size="xs"
                    />
                  )}
                </span>
              )}
              <span
                className="ms-header whitespace-nowrap text-[13px] tracking-wide"
                style={{ color: hud.isBonusRoom ? '#ECC978' : 'var(--fx-primary)' }}
              >
                {hud.isBonusRoom
                  ? `Bonus ${hud.bonusDepth}`
                  : `Act ${hud.act} · ${hud.roundInAct}/${hud.roundsPerAct}`}
              </span>
              <span aria-hidden="true" className="text-slate-600">
                ·
              </span>
              <span className="whitespace-nowrap font-mono tabular-nums text-slate-200">
                {hud.isExtracting
                  ? `Tether Surge · ${Math.min(100, Math.round(hud.tetherProgress * 100))}%`
                  : `Wave ${hud.wave}/${hud.totalWaves}`}
              </span>
              {hud.sectorPurgeTimeLeft !== null && hud.sectorPurgeTimeLeft !== undefined && (
                <>
                  <span aria-hidden="true" className="text-slate-600">
                    ·
                  </span>
                  <span
                    className={`whitespace-nowrap font-mono text-[13px] font-bold tabular-nums px-2 py-0.5 border rounded-none bg-[#060910] ${
                      hud.sectorPurgeActive
                        ? 'border-rose-500/80 text-rose-400 animate-pulse'
                        : hud.sectorPurgeTimeLeft <= 30
                          ? 'border-amber-400/75 text-amber-300'
                          : 'border-slate-600/70 text-cyan-200'
                    }`}
                  >
                    {hud.sectorPurgeActive
                      ? (hud.sectorPurgeTier ?? 1) >= 3
                        ? `PURGE T${hud.sectorPurgeTier}+`
                        : (hud.sectorPurgeTier ?? 1) === 2
                          ? 'PURGE T2'
                          : 'PURGE 0:00'
                      : (() => {
                          const s = Math.max(0, Math.ceil(hud.sectorPurgeTimeLeft));
                          const mins = Math.floor(s / 60);
                          const secs = s % 60;
                          return `PURGE ${mins}:${secs.toString().padStart(2, '0')}`;
                        })()}
                  </span>
                </>
              )}
              {hud.overclockLabel && (hud.overclockRoomsLeft ?? 0) > 0 && (
                <span
                  className="whitespace-nowrap font-mono text-[12.5px] font-bold tabular-nums px-2 py-0.5 border rounded-none bg-[#060910]"
                  style={{
                    borderColor: hud.overclockColor ?? 'rgba(251, 191, 36, 0.78)',
                    color: hud.overclockColor ?? '#fcd34d',
                  }}
                >
                  {`${hud.overclockLabel} · ${hud.overclockRoomsLeft} ${
                    hud.overclockRoomsLeft === 1 ? 'RM' : 'RMS'
                  }`}
                </span>
              )}
              {hud.corruptedAnomaly && (
                <span
                  className="whitespace-nowrap font-mono text-[12.5px] font-bold tabular-nums px-2 py-0.5 border rounded-none bg-[#060910] shadow-sm shadow-red-950"
                  style={{
                    borderColor: hud.corruptedAnomaly.color,
                    color: hud.corruptedAnomaly.color,
                  }}
                  title={`${hud.corruptedAnomaly.name}: ${hud.corruptedAnomaly.upside} / ${hud.corruptedAnomaly.downside}`}
                >
                  {`ANOMALY: ${hud.corruptedAnomaly.name}${
                    hud.corruptedAnomaly.roomsLeft !== undefined
                      ? ` · ${hud.corruptedAnomaly.roomsLeft} ${hud.corruptedAnomaly.roomsLeft === 1 ? 'RM' : 'RMS'}`
                      : ''
                  }`}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Top-right corner: small shard/stash counter + compact controls */}
        <div className="flex shrink-0 items-center gap-2">
          <div
            aria-label={`At-risk stash: ${hud.shards} unbanked shards${
              hud.unsecuredCount > 0 ? ` and ${hud.unsecuredCount} unsecured perks` : ''
            }`}
            className="mr-0.5 flex items-center gap-1.5 font-mono text-[13.5px] font-bold tabular-nums"
          >
            <span className="flex items-center gap-1" style={{ color: stashColor }}>
              <PixelIcon name="gem" className="h-3.5 w-3.5" />
              {hud.shards}
            </span>
            {hud.unsecuredCount > 0 && (
              <span className="flex items-center gap-0.5 text-amber-300">
                <PixelIcon name="lock" className="h-3 w-3" />
                {hud.unsecuredCount}
              </span>
            )}
            <span
              className="flex h-5 w-5 items-center justify-center"
              style={{
                transform: `scale(${stashScale})`,
                filter: stashDropShadow,
                color: stashColor,
              }}
            >
              <PixelIcon name="package" className="h-4 w-4" />
            </span>
          </div>

          {hud.gamepadConnected && (
            <div
              title="Gamepad connected (L-Stick: Move · R-Stick: Aim · A/RB: Dash · B: Ability · Y: Super · Start: Pause)"
              className="flex items-center gap-1 border border-cyan-400/60 bg-[#060910] px-2 py-1 font-mono text-[11px] font-bold text-cyan-300 shadow-[0_0_8px_rgba(34,211,238,0.25)]"
            >
              <PixelIcon name="gamepad" className="h-3.5 w-3.5 text-cyan-400" />
              <span className="hidden sm:inline">PAD</span>
            </div>
          )}

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="px-btn flex h-8 w-8 items-center justify-center rounded-none border bg-[#060910] text-slate-200 transition hover:brightness-125 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--fx-primary)]"
            style={{ borderColor: 'var(--fx-border)' }}
          >
            {muted ? <PixelIcon name="volume-off" className="h-3.5 w-3.5" /> : <PixelIcon name="volume-on" className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onClick={onPause}
            aria-label="Pause game"
            className="px-btn flex h-8 w-8 items-center justify-center rounded-none border bg-[#060910] text-slate-200 transition hover:brightness-125 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--fx-primary)]"
            style={{ borderColor: 'var(--fx-border)' }}
          >
            <PixelIcon name="pause" className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {hud.activeContract && (
        <div
          title={`${hud.activeContract.title}: ${hud.activeContract.description} (+35 Rep & +25% Shards on extraction)`}
          className="px-panel-inner pointer-events-auto mb-0.5 flex w-full max-w-[560px] items-center justify-between gap-2 whitespace-nowrap rounded-none border bg-[#060910]/90 px-2.5 py-1 font-mono text-[12px] leading-tight"
          style={{
            borderColor: hud.activeContract.completed ? '#34d399' : 'var(--fx-border)',
          }}
        >
          <div className="flex min-w-0 flex-1 items-center gap-1.5">
            <span
              className="px-tag shrink-0 rounded-none px-1.5 py-0.5 text-[10.5px] font-bold uppercase tracking-wider leading-tight"
              style={{
                backgroundColor: hud.activeContract.completed ? 'rgba(52, 211, 153, 0.2)' : 'rgba(234, 179, 8, 0.16)',
                color: hud.activeContract.completed ? '#34d399' : '#fbbf24',
              }}
            >
              Contract
            </span>
            <span className="truncate font-semibold text-[#ECE6D4]">{hud.activeContract.title}</span>
            <span className="hidden truncate text-[11.5px] text-neutral-300 sm:inline">
              ({hud.activeContract.description})
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-2 tabular-nums">
            <span className={hud.activeContract.completed ? 'font-bold text-[#34d399]' : 'text-neutral-200'}>
              {hud.activeContract.currentValue}/{hud.activeContract.targetValue}
            </span>
            {hud.activeContract.completed ? (
              <span className="px-tag rounded-none bg-emerald-500/20 px-1.5 py-0.5 text-[11px] font-bold leading-tight text-emerald-400">
                ✓ +35 REP
              </span>
            ) : (
              <span className="text-[11px] leading-tight text-amber-300">
                +25% Shards
              </span>
            )}
          </div>
        </div>
      )}

      {/* Compact active perk icons with 5-dot XP progress indicators toward the next tier */}
      {hud.perks.length > 0 && (
        <div
          className="pointer-events-none flex w-full items-center gap-1 pb-0.5"
          aria-label="Active perks progress"
        >
          {hud.perks.slice(0, 10).map((perk) => {
            const tier = rarityToPerkTier(perk.rarity);
            const prog = getTierProgressView(tier, perk.xp ?? 0);
            const meta = getPerkTierMeta(tier);
            const stacks = perk.stacks ?? getPerkTierStacks(tier);
            const nextMeta = prog.nextTierMeta;
            return (
              <div
                key={perk.id}
                title={
                  perk.isStartingPerk
                    ? prog.xpRequired !== null && nextMeta
                      ? `${perk.name} (${meta.label}) · ${Math.floor(prog.currentXp)}/${prog.xpRequired} XP (${Math.round(prog.pct)}% to ${nextMeta.label})`
                      : `${perk.name} (${meta.label}) · Max tier`
                    : `${perk.name} (${meta.label} · x${stacks})`
                }
                className="px-slot relative flex h-7.5 w-7 shrink-0 flex-col items-center justify-center gap-[1px] overflow-hidden rounded-none bg-[#060910] pt-[1px]"
                style={{ border: `1px solid ${meta.border}` }}
              >
                <PerkCategoryIcon category={perk.category} color={meta.color} className="h-3.5 w-3.5" />
                {perk.isStartingPerk ? (
                  prog.xpRequired !== null && (
                    <ProgressDots pct={prog.pct} color={nextMeta?.color ?? meta.color} size="xs" />
                  )
                ) : (
                  <span
                    className="font-mono text-[10px] font-bold leading-none tabular-nums"
                    style={{ color: meta.color }}
                  >
                    x{stacks}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </header>
  );
}

function nextMetaLabel(label: string): string {
  return label;
}
