import { useLayoutEffect, useRef } from 'react';
import {
  getPerkTierMeta,
  rarityToPerkTier,
} from '../game/perkLevels';
import { getActiveSynergies, type SynergyDef } from '../game/synergies';
import { HudSnapshot } from '../game/types';
import { PixelIcon } from './PixelIcon';
import { WeaponIcon } from './WeaponIcon';

interface ActionDeckProps {
  hud: HudSnapshot;
  onDash: () => void;
  onSuper?: () => void;
  onAbility?: () => void;
  onHeightChange?: (heightPx: number) => void;
}

function SynergyTooltip({ synergies }: { synergies: SynergyDef[] }) {
  if (synergies.length === 0) return null;
  return (
    <div
      role="tooltip"
      className="pointer-events-none absolute right-0 bottom-full z-40 mb-2 w-56 rounded-none border-2 bg-[#060910]/96 px-2.5 py-2 text-left font-mono opacity-0 shadow-[0_3px_0_#050811] transition-opacity duration-100 group-hover:opacity-100 group-focus-within:opacity-100"
      style={{ borderColor: synergies[0].color }}
    >
      <div className="space-y-1.5">
        {synergies.map((syn) => (
          <div key={syn.id}>
            <div
              className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider"
              style={{ color: syn.color }}
            >
              <PixelIcon name="sparkles" className="h-3 w-3 shrink-0" />
              <span>{syn.name}</span>
            </div>
            <div className="mt-0.5 text-[11px] leading-snug text-[#ECE6D4]">
              {syn.toast}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ActionDeck({ hud, onDash, onSuper, onAbility, onHeightChange }: ActionDeckProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);

  useLayoutEffect(() => {
    if (!onHeightChange) return;
    const el = rootRef.current;
    if (!el) return;

    const measure = () => {
      // .safe-bottom applies env(safe-area-inset-bottom) as padding-bottom, so rect.height already includes it.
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
  }, [onHeightChange]);

  const hpPct = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100));
  const isLowHp = hpPct <= 35;

  const superPct = Math.max(0, Math.min(100, hud.superCharge * 100));
  const superReady = hud.superReady;

  const dashTotal = Math.max(0.1, hud.dashCooldownTotal || 3.5);
  const dashLeft = Math.max(0, hud.dashCooldownLeft || 0);
  const dashReady = dashLeft <= 0.02;
  const dashProgressPct = dashReady
    ? 100
    : Math.max(0, Math.min(100, (1 - dashLeft / dashTotal) * 100));

  const abilityTotal = Math.max(0.1, hud.totemCooldownTotal || 6);
  const abilityLeft = Math.max(0, hud.totemCooldownLeft || 0);
  const abilityReady = hud.totemAvailableCharges > 0;
  const abilityProgressPct = abilityReady
    ? 100
    : Math.max(0, Math.min(100, (1 - abilityLeft / abilityTotal) * 100));

  const abilityName =
    hud.classId === 'firewall' ? 'BARRIER' : hud.classId === 'glitch' ? 'DECOY' : 'TOTEM';

  const activeSynergies = getActiveSynergies(hud.perks.map((p) => p.baseId));
  const synById = new Map(activeSynergies.map((s) => [s.id, s]));

  const thermalShockSyn = hud.classId === 'conduit' ? synById.get('thermal-shock') : undefined;
  const slagSyn = hud.classId === 'firewall' ? synById.get('slag-and-shrapnel') : undefined;
  const recursiveSyn = hud.classId === 'glitch' ? synById.get('recursive-crash') : undefined;
  const hiveSyn = hud.classId === 'compiler' ? synById.get('hive-barrage') : undefined;
  const stormfrontSyn = synById.get('stormfront');

  const moltenShotsLeft = hud.classId === 'firewall' ? (hud.slagMoltenShotsLeft ?? 0) : 0;
  const moltenPrimed = Boolean(slagSyn) && moltenShotsLeft > 0;

  const weaponSynergies: SynergyDef[] = [
    ...(stormfrontSyn ? [stormfrontSyn] : []),
    ...(slagSyn ? [slagSyn] : []),
  ];
  const abilitySynergies: SynergyDef[] = thermalShockSyn ? [thermalShockSyn] : [];
  const superSynergies: SynergyDef[] = [
    ...(recursiveSyn ? [recursiveSyn] : []),
    ...(hiveSyn ? [hiveSyn] : []),
  ];
  const dashSynergies: SynergyDef[] = slagSyn ? [slagSyn] : [];

  const weaponMeta = hud.weapon ? getPerkTierMeta(rarityToPerkTier(hud.weapon.rarity)) : null;

  const weaponRimClass = moltenPrimed
    ? 'syn-rim-slag-primed'
    : slagSyn
    ? 'syn-rim-slag-idle'
    : stormfrontSyn
    ? 'syn-rim-stormfront'
    : '';

  const abilityRimClass = thermalShockSyn ? 'syn-rim-thermal-shock' : '';

  const superRimClass = recursiveSyn
    ? 'syn-rim-recursive-crash'
    : hiveSyn
    ? 'syn-rim-hive-barrage'
    : '';

  const dashRimClass = moltenPrimed
    ? 'syn-rim-slag-primed'
    : slagSyn
    ? 'syn-rim-slag-idle'
    : '';

  return (
    <div
      ref={rootRef}
      className="pointer-events-none absolute right-4 bottom-3 z-20 flex justify-end"
    >
      <div className="flex w-[495px] max-w-[78vw] min-w-[300px] items-end gap-3 pb-0.5">
        <div className="min-w-0 flex-1 space-y-1.5">
          {/* Slim Player Health bar at bottom of arena (distinct green/red vs hot boss bar) */}
          <div>
            <div className="mb-0.5 flex items-center justify-between text-[13.5px] font-semibold">
              <span
                className={`flex items-center gap-1 font-mono ${
                  isLowHp ? 'text-red-300' : 'text-emerald-300'
                }`}
              >
                <PixelIcon name="heart" className="h-3 w-3" />
                HP
              </span>
              <span
                className={`font-mono tabular-nums ${
                  isLowHp ? 'text-red-300' : 'text-emerald-200'
                }`}
              >
                {hud.hp}/{hud.maxHp}
              </span>
            </div>
            <div
              className="px-bar relative h-2.5 w-full overflow-hidden rounded-none border border-white/25 bg-[#060910]"
              role="progressbar"
              aria-label="Player health"
              aria-valuemin={0}
              aria-valuemax={hud.maxHp}
              aria-valuenow={hud.hp}
            >
              <div
                className={`px-bar-fill h-full transition-[width] duration-150 ease-out ${
                  isLowHp ? 'bg-[#FF334B]' : 'bg-[#34d399]'
                }`}
                style={{ width: `${hpPct}%` }}
              />
            </div>
          </div>

          {/* Thinner Super bar tinted to active faction accent */}
          <div>
            {hud.classId === 'firewall' && (
              <div className="mb-1 flex items-center justify-between gap-2 text-[11px] font-bold tracking-wider font-mono">
                <div className="flex items-center gap-1">
                  <span className="text-amber-300">KINETIC</span>
                  <div className="flex items-center gap-0.5" aria-label={`Kinetic stacks ${hud.kineticStacks} of ${hud.kineticMaxStacks}`}>
                    {Array.from({ length: Math.max(1, hud.kineticMaxStacks || 5) }).map((_, idx) => (
                      <span
                        key={idx}
                        className={`inline-block h-2 w-2 border border-[#0B1020] ${
                          idx < hud.kineticStacks
                            ? hud.kineticStacks >= (hud.kineticMaxStacks || 5)
                              ? 'bg-[#FEF08A]'
                              : 'bg-amber-400'
                            : 'bg-white/15'
                        }`}
                      />
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  {hud.firewallAnchorActive && (
                    <span className="text-amber-300">ANCHOR</span>
                  )}
                  {hud.lockdownDomeActive && (
                    <span className="text-cyan-300">LOCKDOWN</span>
                  )}
                </div>
              </div>
            )}
            <div className="mb-0.5 flex items-center justify-between text-[12.5px] font-semibold">
              <div className="flex items-center gap-1">
                <PixelIcon
                  name="zap"
                  className="h-3.5 w-3.5"
                  style={{ color: superReady ? 'var(--fx-tertiary)' : 'var(--fx-primary)' }}
                />
                <span className="font-mono" style={{ color: superReady ? 'var(--fx-tertiary)' : '#cbd5e1' }}>
                  SUPER
                </span>
              </div>

              {superReady ? (
                <span
                  className="font-mono text-[12px] font-bold tracking-wider"
                  style={{ color: 'var(--fx-primary)' }}
                >
                  READY · {hud.gamepadConnected ? '[Y]' : '[Q]'}
                </span>
              ) : (
                <span className="font-mono tabular-nums" style={{ color: 'var(--fx-primary)' }}>
                  {Math.floor(superPct)}%
                </span>
              )}
            </div>

            <div
              className={`px-bar relative h-2.5 w-full overflow-hidden rounded-none border bg-[#060910] ${
                superReady ? 'animate-ready-pulse' : ''
              }`}
              style={{
                borderColor: superReady ? 'var(--fx-primary)' : 'rgba(255,255,255,0.22)',
              }}
              role="progressbar"
              aria-label="Super charge"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.floor(superPct)}
            >
              <div
                className="px-bar-fill h-full transition-[width] duration-100 ease-linear"
                style={{
                  width: `${superPct}%`,
                  backgroundColor: superReady ? 'var(--fx-tertiary)' : 'var(--fx-primary)',
                }}
              />
            </div>
          </div>
        </div>

        {/* Desktop action buttons + Primary weapon indicator with synergy rim feedback */}
        <div className="flex shrink-0 items-end gap-2">
          {/* Primary Weapon / Attack Indicator */}
          {hud.weapon && (
            <div
              className="group pointer-events-auto relative"
              tabIndex={weaponSynergies.length > 0 ? 0 : -1}
              aria-label={
                weaponSynergies.length > 0
                  ? `${hud.weapon.name} — ${weaponSynergies.map((s) => `${s.name}: ${s.toast}`).join('; ')}`
                  : hud.weapon.name
              }
            >
              <SynergyTooltip synergies={weaponSynergies} />
              <div
                className={`px-slot relative flex h-[64px] w-[62px] shrink-0 select-none flex-col items-center justify-between overflow-hidden rounded-none border-2 bg-[#060910]/92 px-1.5 py-1.5 ${weaponRimClass}`}
                style={{
                  borderColor:
                    weaponRimClass
                      ? undefined
                      : weaponMeta?.border ?? 'rgba(255,255,255,0.2)',
                }}
              >
                {moltenPrimed && (
                  <div
                    className="pointer-events-none absolute inset-0 bg-amber-400/18"
                    aria-hidden="true"
                  />
                )}
                {stormfrontSyn && slagSyn && (
                  <div
                    className="pointer-events-none absolute inset-[2px] border border-[#38bdf8]"
                    aria-hidden="true"
                  />
                )}
                <div className="relative z-10 flex w-full items-center justify-between font-mono text-[9.5px] font-bold">
                  <span className="border border-white/20 bg-black/70 px-1 leading-[12px] text-slate-300">
                    ATK
                  </span>
                  {moltenPrimed ? (
                    <span className="font-bold text-amber-200 tabular-nums">
                      x{moltenShotsLeft}
                    </span>
                  ) : stormfrontSyn ? (
                    <PixelIcon name="sparkles" className="h-2.5 w-2.5 text-sky-300" />
                  ) : null}
                </div>
                <WeaponIcon
                  weaponId={hud.weapon.id}
                  className="relative z-10 h-5 w-5"
                  color={moltenPrimed ? '#fde68a' : stormfrontSyn ? '#e0f2fe' : weaponMeta?.color ?? '#e2e8f0'}
                />
                <div
                  className="relative z-10 w-full truncate text-center font-mono text-[9px] font-bold tracking-wider uppercase"
                  style={{
                    color: moltenPrimed
                      ? '#fde68a'
                      : stormfrontSyn
                      ? '#bae6fd'
                      : weaponMeta?.color ?? '#cbd5e1',
                  }}
                >
                  {moltenPrimed ? 'MOLTEN' : stormfrontSyn ? 'STORM' : 'ARMED'}
                </div>
              </div>
            </div>
          )}

          {onAbility && hud.classId !== 'compiler' && (
            <div
              className="group pointer-events-auto relative"
              tabIndex={abilitySynergies.length > 0 ? 0 : undefined}
            >
              <SynergyTooltip synergies={abilitySynergies} />
              <button
                type="button"
                tabIndex={-1}
                disabled={!abilityReady || hud.phase !== 'playing'}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  onAbility();
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  e.currentTarget.blur();
                }}
                aria-label={
                  abilityReady
                    ? `${abilityName} ready (E)`
                    : `${abilityName} recharging, ${abilityLeft.toFixed(1)} seconds remaining`
                }
                className={`px-btn relative flex h-[64px] w-[78px] shrink-0 touch-manipulation select-none flex-col items-center justify-between overflow-hidden rounded-none border-2 bg-[#060910]/90 px-1.5 py-1.5 ${
                  abilityReady ? 'cursor-pointer' : 'cursor-default opacity-80'
                } ${abilityRimClass}`}
                style={{
                  borderColor: abilityRimClass
                    ? undefined
                    : abilityReady
                    ? 'var(--fx-primary)'
                    : 'rgba(255,255,255,0.2)',
                }}
              >
                <div
                  className="pointer-events-none absolute bottom-0 left-0 right-0 transition-[height] duration-75 ease-linear"
                  style={{
                    height: `${abilityProgressPct}%`,
                    backgroundColor: thermalShockSyn
                      ? 'rgba(125, 211, 252, 0.2)'
                      : abilityReady
                      ? 'rgba(34, 211, 238, 0.14)'
                      : 'rgba(148, 163, 184, 0.1)',
                  }}
                />
                <div className="relative z-10 flex w-full items-center justify-between font-mono text-[10.5px] font-bold">
                  <span className="border border-white/25 bg-black/70 px-1 leading-[13px] text-slate-200">
                    {hud.gamepadConnected ? 'B' : 'E'}
                  </span>
                  <span className="tabular-nums text-slate-200">
                    {hud.totemAvailableCharges}/{Math.max(1, hud.totemMaxCharges || 1)}
                  </span>
                </div>
                <div className="relative z-10 font-mono text-[11px] font-bold tracking-wider" style={{ color: abilityReady ? '#e0f2fe' : '#cbd5e1' }}>
                  {abilityName}
                </div>
                <div className="relative z-10 h-1 w-full overflow-hidden rounded-none border border-[#0B1020] bg-white/10">
                  <div
                    className="h-full transition-[width] duration-75 ease-linear"
                    style={{
                      width: `${abilityProgressPct}%`,
                      backgroundColor: thermalShockSyn
                        ? '#7dd3fc'
                        : abilityReady
                        ? 'var(--fx-primary)'
                        : '#64748b',
                    }}
                  />
                </div>
              </button>
            </div>
          )}

          {onSuper && (
            <div
              className="group pointer-events-auto relative"
              tabIndex={superSynergies.length > 0 ? 0 : undefined}
            >
              <SynergyTooltip synergies={superSynergies} />
              <button
                type="button"
                tabIndex={-1}
                disabled={!superReady || hud.phase !== 'playing'}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  onSuper();
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  e.currentTarget.blur();
                }}
                aria-label={superReady ? 'Activate Super (Q)' : `Super charging ${Math.floor(superPct)}%`}
                className={`px-btn relative flex h-[64px] w-[78px] shrink-0 touch-manipulation select-none flex-col items-center justify-between overflow-hidden rounded-none border-2 bg-[#060910]/90 px-1.5 py-1.5 ${
                  superReady ? 'animate-ready-pulse cursor-pointer' : 'cursor-default opacity-75'
                } ${superRimClass}`}
                style={{
                  borderColor: superRimClass
                    ? undefined
                    : superReady
                    ? 'var(--fx-tertiary)'
                    : 'rgba(255,255,255,0.18)',
                  color: superReady ? 'var(--fx-tertiary)' : '#cbd5e1',
                }}
              >
                <div className="relative z-10 flex w-full items-center justify-between font-mono text-[10.5px] font-bold">
                  <span className="border border-white/25 bg-black/70 px-1 leading-[13px] text-slate-200">
                    {hud.gamepadConnected ? 'Y' : 'Q'}
                  </span>
                  <PixelIcon name="zap" className="h-3 w-3 shrink-0" />
                </div>
                <div className="relative z-10 font-mono text-[11px] font-bold tracking-wider">
                  {superReady ? 'SUPER' : `${Math.floor(superPct)}%`}
                </div>
                <div className="relative z-10 h-1 w-full overflow-hidden rounded-none border border-[#0B1020] bg-white/10">
                  <div
                    className="h-full transition-[width] duration-100 ease-linear"
                    style={{
                      width: `${superPct}%`,
                      backgroundColor: recursiveSyn
                        ? '#a78bfa'
                        : hiveSyn
                        ? '#22d3ee'
                        : superReady
                        ? 'var(--fx-tertiary)'
                        : 'var(--fx-primary)',
                    }}
                  />
                </div>
              </button>
            </div>
          )}

          {/* Compact Dash cooldown indicator & clickable button */}
          <div
            className="group pointer-events-auto relative"
            tabIndex={dashSynergies.length > 0 ? 0 : undefined}
          >
            <SynergyTooltip synergies={dashSynergies} />
            <button
              type="button"
              tabIndex={-1}
              disabled={!dashReady || hud.phase !== 'playing'}
              onPointerDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
                onDash();
              }}
              onClick={(e) => {
                e.stopPropagation();
                e.currentTarget.blur();
              }}
              aria-label={
                dashReady
                  ? 'Dash ready (Space or Shift)'
                  : `Dash recharging, ${dashLeft.toFixed(1)} seconds remaining`
              }
              className={`px-btn relative flex h-[64px] w-[82px] shrink-0 touch-manipulation select-none flex-col items-center justify-between overflow-hidden rounded-none border-2 bg-[#060910]/90 px-1.5 py-1.5 ${
                dashReady ? 'cursor-pointer' : 'cursor-default opacity-80'
              } ${dashRimClass}`}
              style={{
                borderColor: dashRimClass
                  ? undefined
                  : dashReady
                  ? 'var(--fx-primary)'
                  : 'rgba(255,255,255,0.2)',
              }}
            >
              {/* Cooldown fill sweep */}
              <div
                className="pointer-events-none absolute bottom-0 left-0 right-0 transition-[height] duration-75 ease-linear"
                style={{
                  height: `${dashProgressPct}%`,
                  backgroundColor: moltenPrimed
                    ? 'rgba(251, 191, 36, 0.24)'
                    : slagSyn
                    ? 'rgba(245, 158, 11, 0.16)'
                    : dashReady
                    ? 'rgba(34, 211, 238, 0.16)'
                    : 'rgba(148, 163, 184, 0.12)',
                }}
              />

              <div className="relative z-10 flex w-full items-center justify-between font-mono text-[10.5px] font-bold">
                <span className="border border-white/25 bg-black/70 px-1 leading-[13px] text-slate-200">
                  {hud.gamepadConnected ? 'A' : 'SPC'}
                </span>
                {moltenPrimed ? (
                  <span className="font-mono text-[10px] font-bold text-amber-200 tabular-nums">
                    🔥x{moltenShotsLeft}
                  </span>
                ) : (
                  <PixelIcon
                    name={hud.classId === 'firewall' ? 'shield' : hud.classId === 'glitch' ? 'swords' : 'wind'}
                    className="h-3 w-3"
                    style={{
                      color: dashReady
                        ? hud.classId === 'firewall'
                          ? '#F59E0B'
                          : hud.classId === 'glitch'
                          ? '#FF4FD8'
                          : '#67e8f9'
                        : '#64748b',
                    }}
                  />
                )}
              </div>

              <div
                className="relative z-10 font-mono text-[11px] font-bold tracking-wider"
                style={{
                  color: moltenPrimed ? '#fde68a' : dashReady ? '#e0f2fe' : '#cbd5e1',
                }}
              >
                {dashReady
                  ? hud.classId === 'firewall'
                    ? 'RAM'
                    : hud.classId === 'glitch'
                    ? 'BLINK'
                    : 'DASH'
                  : `${dashLeft.toFixed(1)}s`}
              </div>

              <div className="relative z-10 h-1 w-full overflow-hidden rounded-none border border-[#0B1020] bg-white/10">
                <div
                  className="h-full transition-[width] duration-75 ease-linear"
                  style={{
                    width: `${dashProgressPct}%`,
                    backgroundColor: moltenPrimed
                      ? '#fde68a'
                      : slagSyn
                      ? '#f59e0b'
                      : dashReady
                      ? '#22d3ee'
                      : '#64748b',
                  }}
                />
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
