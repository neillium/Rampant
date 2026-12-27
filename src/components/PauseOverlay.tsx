import {
  getPerkTierStacks,
  getTierProgressView,
  rarityToPerkTier,
} from '../game/perkLevels';
import { HudSnapshot } from '../game/types';
import { PerkCategoryIcon } from './PerkCategoryIcon';
import { PixelIcon } from './PixelIcon';
import { ProgressDots } from './ProgressDots';
import { SynergyBuildStrip } from './SynergyBuildStrip';
import { WeaponIcon } from './WeaponIcon';

interface PauseOverlayProps {
  hud: HudSnapshot;
  onResume: () => void;
  onRestart: () => void;
  onQuitToMenu: () => void;
}

export function PauseOverlay({ hud, onResume, onRestart, onQuitToMenu }: PauseOverlayProps) {
  return (
    <div className="safe-top safe-bottom absolute inset-0 z-30 flex items-center justify-center bg-[#070a12]/92 px-5 font-mono text-[#ECE6D4]">
      <div className="px-panel max-h-[92dvh] w-full max-w-[440px] overflow-y-auto rounded-none border-2 border-neutral-700 bg-[#0b101a] p-6 text-center">
        <p
          className="font-mono text-[14px] font-semibold uppercase tracking-wide"
          style={{ color: 'var(--fx-primary)' }}
        >
          {hud.isBonusRoom
            ? `Bonus ${hud.bonusDepth} · Wave ${hud.wave}/${hud.totalWaves}`
            : hud.isBossRoom
            ? `Act ${hud.act} Boss · ${hud.bossName ?? 'Boss'}`
            : `Act ${hud.act} · Round ${hud.roundInAct}/${hud.roundsPerAct} · Wave ${hud.wave}/${hud.totalWaves}`}
        </p>
        <h2 className="ms-header px-text-shadow mt-1 text-2xl tracking-wider text-[#ECE6D4]">
          Paused
        </h2>

        {hud.activeContract && (
          <div className="px-panel-inner mt-3 rounded-none border border-neutral-700 bg-[#070b14] p-2.5 text-left font-mono">
            <div className="flex items-center justify-between text-[12px] font-bold uppercase tracking-wider text-amber-400">
              <span>Faction Contract</span>
              <span className={hud.activeContract.completed ? 'text-emerald-400 font-bold' : 'text-neutral-400 tabular-nums'}>
                {hud.activeContract.completed
                  ? '✓ COMPLETED'
                  : `${hud.activeContract.currentValue}/${hud.activeContract.targetValue}`}
              </span>
            </div>
            <div className="mt-1 text-[14px] font-bold text-[#ECE6D4]">
              {hud.activeContract.title}
            </div>
            <div className="mt-0.5 text-[13px] text-neutral-300">
              {hud.activeContract.description}
            </div>
            <div className="mt-1.5 flex items-center justify-between border-t border-neutral-800/80 pt-1 text-[12px] text-amber-300/80">
              <span>Extraction Bonus:</span>
              <span className="font-semibold">+35 Rep · +25% Shards</span>
            </div>
          </div>
        )}

        {hud.weapon && (() => {
          const wProg = getTierProgressView(rarityToPerkTier(hud.weapon.rarity), hud.weapon.xp ?? 0);
          const wMeta = wProg.tierMeta;
          const wNextMeta = wProg.nextTierMeta;
          const bonusPct = Math.round((hud.weapon.powerMult - 1) * 100);
          return (
            <div className="mt-3.5 border-t border-neutral-800 pt-3 text-left">
              <div className="mb-1.5 font-mono text-[14px] font-medium text-neutral-400">
                Equipped Weapon
              </div>
              <div className="flex items-center justify-between gap-2 font-mono text-[14px]">
                <span className="flex min-w-0 items-center gap-1.5 text-neutral-200">
                  <span
                    className="px-slot relative flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded-none bg-[#070a12]"
                    style={{ border: `1px solid ${wMeta.border}` }}
                  >
                    <WeaponIcon weaponId={hud.weapon.id} color={wMeta.color} className="h-3.5 w-3.5" />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate">{hud.weapon.name}</span>
                    {wProg.xpRequired !== null ? (
                      <span className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11.5px] leading-none text-neutral-400 tabular-nums">
                        <ProgressDots
                          pct={wProg.pct}
                          color={wNextMeta?.color ?? wMeta.color}
                          size="sm"
                          label={`${hud.weapon.name} progress to ${wNextMeta?.label ?? 'next tier'}`}
                        />
                        <span>
                          {Math.floor(wProg.currentXp)}/{wProg.xpRequired} ({Math.round(wProg.pct)}%{wNextMeta ? ` → ${wNextMeta.label}` : ''})
                        </span>
                      </span>
                    ) : (
                      <span
                        className="mt-0.5 flex items-center gap-1 text-[11.5px] leading-none tabular-nums"
                        style={{ color: wMeta.color }}
                      >
                        <span>{wMeta.label} · MAX</span>
                      </span>
                    )}
                  </span>
                </span>
                <span
                  className="shrink-0 font-mono text-[13px] tabular-nums"
                  style={{ color: wMeta.color }}
                >
                  {wMeta.label}
                  {bonusPct > 0 ? ` +${bonusPct}%` : ''}
                </span>
              </div>
            </div>
          );
        })()}

        {hud.perks.length > 0 ? (
          <div className="mt-4 border-y border-neutral-800 py-3 text-left">
            <div className="mb-2 font-mono text-[14px] font-medium text-neutral-400">
              Active Upgrades ({hud.perks.length})
            </div>
            <div className="max-h-36 space-y-1.5 overflow-y-auto pr-1">
              {hud.perks.map((perk) => {
                const prog = getTierProgressView(rarityToPerkTier(perk.rarity), perk.xp ?? 0);
                const tier = prog.tier;
                const meta = prog.tierMeta;
                const stacks = perk.stacks ?? getPerkTierStacks(tier);
                const nextMeta = prog.nextTierMeta;
                return (
                  <div key={perk.id} className="flex items-center justify-between gap-2 font-mono text-[14px]">
                    <span className="flex min-w-0 items-center gap-1.5 text-neutral-200">
                      <span
                        className="px-slot relative flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded-none bg-[#070a12]"
                        style={{ border: `1px solid ${meta.border}` }}
                      >
                        <PerkCategoryIcon category={perk.category} color={meta.color} className="h-3.5 w-3.5" />
                      </span>
                      <span className="min-w-0">
                        <span className="flex items-center gap-1">
                          {perk.unsecured && (
                            <PixelIcon name="lock" className="h-3 w-3 shrink-0 text-neutral-400" />
                          )}
                          <span className="truncate">{perk.name}</span>
                        </span>
                        {perk.isStartingPerk ? (
                          prog.xpRequired !== null ? (
                            <span className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11.5px] leading-none text-neutral-400 tabular-nums">
                              <ProgressDots
                                pct={prog.pct}
                                color={nextMeta?.color ?? meta.color}
                                size="sm"
                                label={`${perk.name} progress to ${nextMeta?.label ?? 'next tier'}`}
                              />
                              <span>
                                {Math.floor(prog.currentXp)}/{prog.xpRequired} ({Math.round(prog.pct)}%{nextMeta ? ` → ${nextMeta.label}` : ''})
                              </span>
                            </span>
                          ) : (
                            <span
                              className="mt-0.5 flex items-center gap-1 text-[11.5px] leading-none tabular-nums"
                              style={{ color: meta.color }}
                            >
                              <span>{meta.label} · MAX</span>
                            </span>
                          )
                        ) : (
                          <span
                            className="mt-0.5 flex items-center gap-1 text-[11.5px] leading-none tabular-nums"
                            style={{ color: meta.color }}
                          >
                            <span>
                              {meta.label} · x{stacks}
                            </span>
                          </span>
                        )}
                      </span>
                    </span>
                    <span
                      className="shrink-0 font-mono text-[13px] tabular-nums"
                      style={{ color: meta.color }}
                    >
                      {perk.summary}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <p className="mt-3 font-mono text-[14px] text-neutral-400">
            Clear all {hud.totalWaves} waves to choose your first loot upgrade.
          </p>
        )}

        {hud.perks.length > 0 && (
          <div className="mt-3">
            <SynergyBuildStrip
              ownedPerkIds={hud.perks.map((p) => p.baseId)}
              classId={hud.classId}
              compact
            />
          </div>
        )}

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="ms-header ms-btn-hub-primary inline-flex h-12 w-full items-center justify-center gap-2 rounded-none text-[15px] font-bold uppercase tracking-wider text-[#06090f] transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ECE6D4]"
          >
            <PixelIcon name="play" className="h-4 w-4" />
            Resume
          </button>
          <button
            type="button"
            onClick={onQuitToMenu}
            className="ms-header px-btn inline-flex h-11 w-full items-center justify-center gap-2 rounded-none border-2 border-neutral-600 bg-[#0b101a] text-[13px] font-bold uppercase text-[#ECE6D4] transition hover:border-neutral-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--fx-primary)]"
          >
            <PixelIcon name="logout" className="h-3.5 w-3.5 text-neutral-300" />
            Quit to Menu
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="ms-header px-btn inline-flex h-10 w-full items-center justify-center gap-2 rounded-none border-2 border-neutral-700 bg-[#090d16] text-[13px] font-bold uppercase text-neutral-400 transition hover:border-neutral-500 hover:text-[#ECE6D4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--fx-primary)]"
          >
            <PixelIcon name="rotate-ccw" className="h-3.5 w-3.5" />
            Restart Run
          </button>
        </div>
      </div>
    </div>
  );
}
