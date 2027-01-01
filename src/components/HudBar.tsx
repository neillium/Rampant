import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  getPerkTierMeta,
  getPerkTierStacks,
  getTierProgressView,
  rarityToPerkTier,
} from '../game/perkLevels';
import { SECTOR_ANOMALY_META } from '../game/sectorMap';
import { HudSnapshot } from '../game/types';
import { PerkCategoryIcon } from './PerkCategoryIcon';
import { PixelIcon } from './PixelIcon';
import { ProgressDots } from './ProgressDots';

interface HudBarProps {
  hud: HudSnapshot;
  muted: boolean;
  onToggleMute: () => void;
  onPause: () => void;
  onHeightChange?: (heightPx: number) => void;
}

const TRANSIENT_MS = 3000;
const MAX_VISIBLE_PERKS = 6;

function useTransientReveal(key: string, enabled: boolean): boolean {
  const [visible, setVisible] = useState(false);
  const prevKeyRef = useRef<string | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!enabled) {
      prevKeyRef.current = null;
      setVisible(false);
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      return;
    }

    if (prevKeyRef.current !== key) {
      prevKeyRef.current = key;
      setVisible(true);
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(() => {
        setVisible(false);
        timerRef.current = null;
      }, TRANSIENT_MS);
    }

    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [key, enabled]);

  return visible;
}

function formatPurgeTime(secondsLeft: number): string {
  const s = Math.max(0, Math.ceil(secondsLeft));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function HudBar({ hud, muted, onToggleMute, onPause, onHeightChange }: HudBarProps) {
  const headerRef = useRef<HTMLElement | null>(null);
  const showBossBar = hud.isBossRoom && hud.bossMaxHp > 0 && hud.bossHp > 0;

  // Stash reveal: transient 3s on shards/unsecured change + hover tab in top-right corner
  const [stashHovered, setStashHovered] = useState(false);
  const stashKey = `${hud.shards}:${hud.unsecuredCount}`;
  const stashPrevRef = useRef<string | null>(null);
  const [stashTransient, setStashTransient] = useState(false);
  const stashTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (stashPrevRef.current === null) {
      stashPrevRef.current = stashKey;
      return;
    }
    if (stashPrevRef.current !== stashKey) {
      stashPrevRef.current = stashKey;
      setStashTransient(true);
      if (stashTimerRef.current !== null) {
        window.clearTimeout(stashTimerRef.current);
      }
      stashTimerRef.current = window.setTimeout(() => {
        setStashTransient(false);
        stashTimerRef.current = null;
      }, TRANSIENT_MS);
    }
    return () => {
      if (stashTimerRef.current !== null) {
        window.clearTimeout(stashTimerRef.current);
        stashTimerRef.current = null;
      }
    };
  }, [stashKey]);

  const showStashPill = stashHovered || stashTransient;

  // Secondary pills transient reveal keys (expand full label for 3s on appear/change)
  const hasPurge = hud.sectorPurgeTimeLeft !== null && hud.sectorPurgeTimeLeft !== undefined;
  const purgeTier = hud.sectorPurgeTier ?? 1;
  const purgeKey = hasPurge
    ? `${hud.sectorPurgeActive ? 'A' : 'W'}:${purgeTier}`
    : '';
  const purgeExpanded = useTransientReveal(purgeKey, hasPurge);

  const hasOverclock = Boolean(hud.overclockLabel && (hud.overclockRoomsLeft ?? 0) > 0);
  const overclockKey = hasOverclock ? `${hud.overclockLabel}:${hud.overclockRoomsLeft}` : '';
  const overclockExpanded = useTransientReveal(overclockKey, hasOverclock);

  const hasAnomaly = Boolean(hud.corruptedAnomaly);
  const anomalyKey = hasAnomaly
    ? `${hud.corruptedAnomaly?.id}:${hud.corruptedAnomaly?.roomsLeft ?? 'run'}`
    : '';
  const anomalyExpanded = useTransientReveal(anomalyKey, hasAnomaly);

  const hasBossOverclock = Boolean(showBossBar && hud.bossPurgeOverclock);
  const bossOverclockExpanded = useTransientReveal('boss_overclock', hasBossOverclock);

  const hasContract = Boolean(hud.activeContract);
  const contractKey = hasContract
    ? `${hud.activeContract?.title}:${hud.activeContract?.currentValue}:${hud.activeContract?.completed ? 1 : 0}`
    : '';
  const contractExpanded = useTransientReveal(contractKey, hasContract);

  const hasLowGrav = Boolean(hud.lowGravityVisualActive);
  const lowGravKey = hasLowGrav ? hud.lowGravityRoomKey ?? 'lowg' : '';
  const lowGravExpanded = useTransientReveal(lowGravKey, hasLowGrav);

  const hasBossPurgeIcon = showBossBar && (hasPurge || hasBossOverclock);
  const hasPillRow = showBossBar
    ? false
    : hasPurge || hasOverclock || hasAnomaly || hasLowGrav || hasContract;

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
  }, [onHeightChange, showBossBar, hasBossPurgeIcon, hasPillRow, hasContract, purgeExpanded, overclockExpanded, anomalyExpanded, contractExpanded, hasLowGrav, lowGravExpanded]);

  const bossPct = showBossBar
    ? Math.max(0, Math.min(100, (hud.bossHp / Math.max(1, hud.bossMaxHp)) * 100))
    : 0;

  // Growing stash icon scales on integer step thresholds (crisp pixel shadow, no blur)
  const stashTension = Math.min(1, hud.shards / 180 + hud.unsecuredCount * 0.25);
  const stashColor = stashTension >= 0.72 ? '#F59E0B' : '#ECE6D4';

  const visiblePerks = hud.perks.slice(0, MAX_VISIBLE_PERKS);
  const extraPerkCount = Math.max(0, hud.perks.length - MAX_VISIBLE_PERKS);

  return (
    <>
      <header
        ref={headerRef}
        className="safe-top pointer-events-none absolute top-0 right-0 left-0 z-20 flex flex-col items-stretch px-4 pb-1"
      >
        {/* TOP STRIP: One thin line */}
        <div className="pointer-events-auto flex w-full items-center justify-between gap-2.5 py-0.5">
          {/* Left: Boss HP bar (in boss rooms) OR minimal Act · Round · Wave label */}
          <div className="min-w-0 flex-1">
            {showBossBar ? (
              <div>
                <div className="mb-1 flex items-center justify-between gap-2 font-mono text-[13px] font-semibold">
                  <div className="flex min-w-0 items-center gap-1.5">
                    <span className="ms-header px-text-shadow truncate text-[12.5px] tracking-wide text-[#FF3B5C]">
                      Act {hud.act} · {hud.bossName ?? 'Void Sovereign'}
                      {hud.bossEnraged ? ' · Enraged' : ''}
                    </span>
                    {hasBossPurgeIcon && (
                      <div
                        title={
                          hud.bossPurgeOverclock
                            ? 'BOSS PURGE OVERCLOCK'
                            : hud.sectorPurgeActive
                            ? purgeTier >= 3
                              ? `PURGE TIER ${purgeTier}+ ACTIVE`
                              : purgeTier === 2
                              ? 'PURGE TIER 2 ACTIVE'
                              : 'SECTOR PURGE ACTIVE'
                            : hud.sectorPurgeTimeLeft !== null && hud.sectorPurgeTimeLeft !== undefined
                            ? `Sector Purge in ${formatPurgeTime(hud.sectorPurgeTimeLeft)}`
                            : 'PURGE'
                        }
                        className={`inline-flex h-[18px] shrink-0 items-center gap-1 rounded-none border bg-[#090E1A] px-1 font-mono text-[10px] font-bold tabular-nums shadow-[1px_1px_0_#0B1020] ${
                          hud.bossPurgeOverclock || hud.sectorPurgeActive
                            ? 'animate-hud-alert-step border-[#FF3B5C] text-[#FF3B5C]'
                            : hud.sectorPurgeTimeLeft !== null &&
                              hud.sectorPurgeTimeLeft !== undefined &&
                              hud.sectorPurgeTimeLeft <= 30
                            ? 'border-[#F59E0B] text-[#FDE68A]'
                            : 'border-[#334155] text-[#ECE6D4]'
                        }`}
                      >
                        <PixelIcon name="flame" className="px-pixelated h-2.5 w-2.5" />
                        <span>
                          {hud.bossPurgeOverclock
                            ? '!'
                            : hud.sectorPurgeActive
                            ? purgeTier >= 3
                              ? `T${purgeTier}+`
                              : purgeTier === 2
                              ? 'T2'
                              : '0:00'
                            : hud.sectorPurgeTimeLeft !== null && hud.sectorPurgeTimeLeft !== undefined
                            ? formatPurgeTime(hud.sectorPurgeTimeLeft)
                            : ''}
                        </span>
                      </div>
                    )}
                  </div>
                  <span className="shrink-0 font-mono tabular-nums text-[#ECE6D4]">
                    {hud.bossHp}/{hud.bossMaxHp}
                  </span>
                </div>
                <div className="hud-bar-flat relative h-[12px] w-full overflow-hidden">
                  <div
                    className="h-full"
                    style={{
                      width: `${bossPct}%`,
                      backgroundColor: hud.bossEnraged ? '#D92646' : '#FF3B5C',
                    }}
                  />
                  {/* 25%, 50%, and 75% crisp pixel phase markers */}
                  <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-1/4 w-[2px] -translate-x-1/2 bg-[#0B1020]" />
                  <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-1/2 w-[2px] -translate-x-1/2 bg-[#0B1020]" />
                  <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-3/4 w-[2px] -translate-x-1/2 bg-[#0B1020]" />
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 font-mono text-[13px] font-bold">
                <span
                  className="ms-header px-text-shadow whitespace-nowrap tracking-wide"
                  style={{ color: hud.isBonusRoom ? '#ECC978' : 'var(--fx-primary)' }}
                >
                  {hud.isBonusRoom
                    ? `BONUS ${hud.bonusDepth}`
                    : `ACT ${hud.act} · ${hud.roundInAct}/${hud.roundsPerAct}`}
                </span>
                <span aria-hidden="true" className="text-[#475569]">
                  ·
                </span>
                <span className="ms-header px-text-shadow whitespace-nowrap tabular-nums text-[#ECE6D4]">
                  {hud.isExtracting
                    ? `SURGE ${Math.min(100, Math.round(hud.tetherProgress * 100))}%`
                    : `WAVE ${hud.wave}/${hud.totalWaves}`}
                </span>
              </div>
            )}
          </div>

          {/* Right: Stash hover tab/pill + gamepad icon + Mute + Pause */}
          <div className="flex shrink-0 items-center gap-1.5">
            {/* Shards / unsecured stash — small hover tab + transient 3s reveal on change (hidden while boss alive) */}
            {!showBossBar && (
              <div
                className="relative flex items-center"
                onMouseEnter={() => setStashHovered(true)}
                onMouseLeave={() => setStashHovered(false)}
                onFocus={() => setStashHovered(true)}
                onBlur={() => setStashHovered(false)}
              >
                {showStashPill && (
                  <div
                    role="status"
                    aria-label={`At-risk stash: ${hud.shards} unbanked shards${
                      hud.unsecuredCount > 0 ? ` and ${hud.unsecuredCount} unsecured perks` : ''
                    }`}
                    className="animate-hud-step-reveal mr-1 flex h-[32px] items-center gap-1.5 rounded-none border border-[#0B1020] bg-[#090E1A] px-2 font-mono text-[12px] font-bold tabular-nums shadow-[1px_1px_0_#0B1020]"
                  >
                    <span className="flex items-center gap-1" style={{ color: stashColor }}>
                      <PixelIcon name="gem" className="px-pixelated h-3 w-3" />
                      {hud.shards}
                    </span>
                    {hud.unsecuredCount > 0 && (
                      <span className="flex items-center gap-0.5 text-[#F59E0B]">
                        <PixelIcon name="lock" className="px-pixelated h-3 w-3" />
                        {hud.unsecuredCount}
                      </span>
                    )}
                  </div>
                )}
                <button
                  type="button"
                  aria-label={`Stash: ${hud.shards} shards${hud.unsecuredCount > 0 ? `, ${hud.unsecuredCount} unsecured` : ''}`}
                  title={`At-risk stash: ${hud.shards} unbanked Shards${hud.unsecuredCount > 0 ? ` · ${hud.unsecuredCount} unsecured perks` : ''}`}
                  className="px-btn hud-slot-frame flex h-8 w-8 items-center justify-center rounded-none border bg-[#090E1A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--fx-primary)]"
                  style={{
                    borderColor: showStashPill ? stashColor : '#1E293B',
                    color: stashColor,
                  }}
                >
                  <PixelIcon name="package" className="px-pixelated h-6 w-6" />
                </button>
              </div>
            )}

            {hud.gamepadConnected && (
              <div
                title="Gamepad connected (L-Stick: Move · R-Stick: Aim · A/RB: Dash · B: Ability · Y: Super · Start: Pause)"
                aria-label="Gamepad connected"
                className="hud-slot-frame flex h-8 w-8 items-center justify-center rounded-none border border-[#0B1020] bg-[#090E1A]"
                style={{
                  borderColor: 'var(--fx-primary)',
                  color: 'var(--fx-primary)',
                }}
              >
                <PixelIcon name="gamepad" className="px-pixelated h-6 w-6" />
              </div>
            )}

            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              title={muted ? 'Unmute audio' : 'Mute audio'}
              className="px-btn hud-slot-frame flex h-8 w-8 items-center justify-center rounded-none border bg-[#090E1A] text-[#ECE6D4] hover:brightness-125 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--fx-primary)]"
              style={{ borderColor: '#334155' }}
            >
              <PixelIcon
                name={muted ? 'volume-off' : 'volume-on'}
                className="px-pixelated h-6 w-6"
              />
            </button>
            <button
              type="button"
              onClick={onPause}
              aria-label="Pause game"
              title="Pause game"
              className="px-btn hud-slot-frame flex h-8 w-8 items-center justify-center rounded-none border bg-[#090E1A] text-[#ECE6D4] hover:brightness-125 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--fx-primary)]"
              style={{ borderColor: '#334155' }}
            >
              <PixelIcon name="pause" className="px-pixelated h-6 w-6" />
            </button>
          </div>
        </div>

        {/* ROW UNDER TOP STRIP: Secondary icon pills + compact Contract pill (expand 3s on change & on hover) */}
        {hasPillRow && (
          <div className="mt-1 flex flex-wrap items-center gap-1.5 pb-0.5">
            {hasPurge && hud.sectorPurgeTimeLeft !== null && hud.sectorPurgeTimeLeft !== undefined && (
              <div
                tabIndex={0}
                title={
                  hud.sectorPurgeActive
                    ? purgeTier >= 3
                      ? `PURGE TIER ${purgeTier}+ ACTIVE`
                      : purgeTier === 2
                      ? 'PURGE TIER 2 ACTIVE'
                      : 'SECTOR PURGE ACTIVE'
                    : `Sector Purge in ${formatPurgeTime(hud.sectorPurgeTimeLeft)}`
                }
                className={`group pointer-events-auto inline-flex h-[22px] items-center gap-1 rounded-none border bg-[#090E1A] px-1.5 font-mono text-[11px] font-bold tabular-nums shadow-[1px_1px_0_#0B1020] ${
                  hud.sectorPurgeActive
                    ? 'animate-hud-alert-step border-[#FF3B5C] text-[#FF3B5C]'
                    : hud.sectorPurgeTimeLeft <= 30
                    ? 'border-[#F59E0B] text-[#FDE68A]'
                    : 'border-[#334155] text-[#ECE6D4]'
                }`}
              >
                <PixelIcon name="flame" className="px-pixelated h-3 w-3" />
                <span className={purgeExpanded ? 'inline' : 'hidden group-hover:inline group-focus:inline'}>
                  PURGE
                </span>
                <span>
                  {hud.sectorPurgeActive
                    ? purgeTier >= 3
                      ? `T${purgeTier}+`
                      : purgeTier === 2
                      ? 'T2'
                      : '0:00'
                    : formatPurgeTime(hud.sectorPurgeTimeLeft)}
                </span>
              </div>
            )}

            {hasBossOverclock && (
              <div
                tabIndex={0}
                title="BOSS PURGE OVERCLOCK"
                className="group animate-hud-alert-step pointer-events-auto inline-flex h-[22px] items-center gap-1 rounded-none border border-[#FF3B5C] bg-[#090E1A] px-1.5 font-mono text-[11px] font-bold text-[#FF3B5C] shadow-[1px_1px_0_#0B1020]"
              >
                <PixelIcon name="flame" className="px-pixelated h-3 w-3" />
                <span className={bossOverclockExpanded ? 'inline' : 'hidden group-hover:inline group-focus:inline'}>
                  PURGE OVERCLOCK
                </span>
                {!bossOverclockExpanded && <span className="group-hover:hidden group-focus:hidden">!</span>}
              </div>
            )}

            {hasOverclock && hud.overclockLabel && (
              <div
                tabIndex={0}
                title={`${hud.overclockLabel} · ${hud.overclockRoomsLeft} ${hud.overclockRoomsLeft === 1 ? 'RM' : 'RMS'}`}
                className="group pointer-events-auto inline-flex h-[22px] items-center gap-1 rounded-none border bg-[#090E1A] px-1.5 font-mono text-[11px] font-bold tabular-nums shadow-[1px_1px_0_#0B1020]"
                style={{
                  borderColor: hud.overclockColor ?? '#F59E0B',
                  color: hud.overclockColor ?? '#FDE68A',
                }}
              >
                <PixelIcon name="zap" className="px-pixelated h-3 w-3" />
                <span className={overclockExpanded ? 'inline' : 'hidden group-hover:inline group-focus:inline'}>
                  {hud.overclockLabel}
                </span>
                <span>{hud.overclockRoomsLeft}</span>
              </div>
            )}

            {hasAnomaly && hud.corruptedAnomaly && (
              <div
                tabIndex={0}
                title={`ANOMALY: ${hud.corruptedAnomaly.name} — ${hud.corruptedAnomaly.upside} / ${hud.corruptedAnomaly.downside}${
                  hud.corruptedAnomaly.roomsLeft !== undefined
                    ? ` (${hud.corruptedAnomaly.roomsLeft} ${hud.corruptedAnomaly.roomsLeft === 1 ? 'RM' : 'RMS'})`
                    : ''
                }`}
                className="group pointer-events-auto inline-flex h-[22px] items-center gap-1 rounded-none border bg-[#090E1A] px-1.5 font-mono text-[11px] font-bold tabular-nums shadow-[1px_1px_0_#0B1020]"
                style={{
                  borderColor: hud.corruptedAnomaly.color,
                  color: hud.corruptedAnomaly.color,
                }}
              >
                <PixelIcon name="sparkles" className="px-pixelated h-3 w-3" />
                <span className={anomalyExpanded ? 'inline' : 'hidden group-hover:inline group-focus:inline'}>
                  {hud.corruptedAnomaly.name}
                </span>
                {hud.corruptedAnomaly.roomsLeft !== undefined && (
                  <span>{hud.corruptedAnomaly.roomsLeft}</span>
                )}
              </div>
            )}

            {hasLowGrav && (
              <div
                tabIndex={0}
                title={SECTOR_ANOMALY_META.low_gravity.label}
                aria-label={`LOW-G: ${SECTOR_ANOMALY_META.low_gravity.label}`}
                className="group pointer-events-auto inline-flex h-[22px] items-center gap-1 rounded-none border bg-[#090E1A] px-1.5 font-mono text-[11px] font-bold shadow-[1px_1px_0_#0B1020]"
                style={{
                  borderColor: SECTOR_ANOMALY_META.low_gravity.color,
                  color: SECTOR_ANOMALY_META.low_gravity.color,
                }}
              >
                <PixelIcon name="wind" className="px-pixelated h-3 w-3" />
                <span>LOW-G</span>
                <span
                  className={`text-[#E9D5FF] ${
                    lowGravExpanded ? 'inline' : 'hidden group-hover:inline group-focus:inline'
                  }`}
                >
                  · {SECTOR_ANOMALY_META.low_gravity.label}
                </span>
              </div>
            )}

            {hasContract && hud.activeContract && (
              <div
                tabIndex={0}
                title={`${hud.activeContract.title}: ${hud.activeContract.description} (${
                  hud.activeContract.completed ? 'Completed · +35 REP' : '+25% Shards on extraction'
                })`}
                className="group pointer-events-auto inline-flex h-[22px] max-w-full items-center gap-1.5 rounded-none border bg-[#090E1A] px-1.5 font-mono text-[11px] font-bold tabular-nums shadow-[1px_1px_0_#0B1020]"
                style={{
                  borderColor: hud.activeContract.completed ? '#34D399' : '#F59E0B',
                  color: hud.activeContract.completed ? '#34D399' : '#FDE68A',
                }}
              >
                <PixelIcon
                  name={hud.activeContract.completed ? 'check' : 'award'}
                  className="px-pixelated h-3 w-3 shrink-0"
                />
                <span
                  className={`truncate text-[#ECE6D4] ${
                    contractExpanded ? 'inline' : 'hidden group-hover:inline group-focus:inline'
                  }`}
                >
                  {hud.activeContract.title}
                </span>
                <span>
                  {hud.activeContract.currentValue}/{hud.activeContract.targetValue}
                </span>
                <span
                  className={
                    contractExpanded ? 'inline' : 'hidden group-hover:inline group-focus:inline'
                  }
                >
                  {hud.activeContract.completed ? '+35 REP' : '+25%'}
                </span>
              </div>
            )}
          </div>
        )}
      </header>

      {/* BOTTOM-LEFT CORNER: Collapsed Perk Cluster (max 6 icons + "+N", full list on hover) */}
      {hud.perks.length > 0 && (
        <div
          className="safe-bottom group pointer-events-auto absolute bottom-0 left-4 z-20 flex flex-col items-start pt-1"
          tabIndex={0}
          aria-label={`Active perks: ${hud.perks.length}`}
        >
          {/* Full perk list tooltip on hover/focus */}
          <div
            role="tooltip"
            className="pointer-events-none invisible absolute bottom-full left-0 z-40 mb-2 w-64 rounded-none border-2 border-[#334155] bg-[#060910] p-2 text-left font-mono shadow-[2px_2px_0_#0B1020] group-hover:visible group-hover:animate-hud-step-reveal group-focus-within:visible group-focus-within:animate-hud-step-reveal"
          >
            <div className="mb-1.5 border-b border-[#1E293B] pb-1 text-[10.5px] font-bold uppercase tracking-wider text-[#94A3B8]">
              Active Perks ({hud.perks.length})
            </div>
            <div className="max-h-56 space-y-1.5 overflow-y-auto">
              {hud.perks.map((perk) => {
                const tier = rarityToPerkTier(perk.rarity);
                const prog = getTierProgressView(tier, perk.xp ?? 0);
                const meta = getPerkTierMeta(tier);
                const stacks = perk.stacks ?? getPerkTierStacks(tier);
                const nextMeta = prog.nextTierMeta;
                return (
                  <div key={perk.id} className="flex items-center gap-2">
                    <div
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-none border bg-[#090E1A]"
                      style={{ borderColor: meta.border }}
                    >
                      <PerkCategoryIcon category={perk.category} color={meta.color} className="h-3 w-3" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1 text-[11px] font-bold">
                        <span className="truncate text-[#ECE6D4]">{perk.name}</span>
                        <span className="shrink-0 tabular-nums" style={{ color: meta.color }}>
                          {perk.isStartingPerk ? meta.label : `x${stacks}`}
                        </span>
                      </div>
                      {perk.isStartingPerk && prog.xpRequired !== null && nextMeta && (
                        <div className="text-[10px] tabular-nums text-[#94A3B8]">
                          {Math.floor(prog.currentXp)}/{prog.xpRequired} XP ({Math.round(prog.pct)}% → {nextMeta.label})
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-[4px]">
            {visiblePerks.map((perk) => {
              const tier = rarityToPerkTier(perk.rarity);
              const prog = getTierProgressView(tier, perk.xp ?? 0);
              const meta = getPerkTierMeta(tier);
              const nextMeta = prog.nextTierMeta;
              return (
                <div
                  key={perk.id}
                  className="px-slot hud-slot-frame relative flex h-[24px] w-[24px] shrink-0 flex-col items-center justify-center overflow-hidden rounded-none border bg-[#090E1A]"
                  style={{ borderColor: meta.border }}
                >
                  <PerkCategoryIcon category={perk.category} color={meta.color} className="h-3 w-3" />
                  {perk.isStartingPerk && prog.xpRequired !== null && (
                    <div className="mt-[1px] flex items-center justify-center">
                      <ProgressDots
                        pct={prog.pct}
                        color={nextMeta?.color ?? meta.color}
                        size="xs"
                      />
                    </div>
                  )}
                </div>
              );
            })}
            {extraPerkCount > 0 && (
              <div
                aria-label={`${extraPerkCount} more perks`}
                className="px-slot hud-slot-frame flex h-[24px] min-w-[24px] shrink-0 items-center justify-center rounded-none border border-[#334155] bg-[#090E1A] px-1 font-mono text-[10px] font-bold tabular-nums text-[#ECE6D4]"
              >
                +{extraPerkCount}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
