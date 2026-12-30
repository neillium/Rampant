import { useState } from 'react';
import { music } from '../game/music';
import { ControlMode, HudSnapshot } from '../game/types';
import { PixelIcon } from './PixelIcon';

interface SettingsScreenProps {
  hud: HudSnapshot;
  controlMode: ControlMode;
  onSelectControlMode: (mode: ControlMode) => void;
  muted: boolean;
  onToggleMute: () => void;
  onResetAll: () => void;
  onBack: () => void;
  embedded?: boolean;
}

export function SettingsScreen({
  hud,
  controlMode,
  onSelectControlMode,
  muted,
  onToggleMute,
  onResetAll,
  onBack,
  embedded = false,
}: SettingsScreenProps) {
  const [confirming, setConfirming] = useState(false);
  const [resetDone, setResetDone] = useState(false);
  const [musicEnabled, setMusicEnabled] = useState(() => music.isEnabled());
  const [musicVolume, setMusicVolume] = useState(() => Math.round(music.getVolume() * 100));

  const handleToggleMusic = () => {
    const next = music.toggleEnabled();
    music.unlock();
    setMusicEnabled(next);
  };

  const handleVolumeChange = (nextPct: number) => {
    setMusicVolume(nextPct);
    music.setVolume(nextPct / 100);
    if (nextPct > 0 && !musicEnabled) {
      music.setEnabled(true);
      setMusicEnabled(true);
    }
    music.unlock();
  };

  const totalUpgradeLevels =
    hud.upgrades.maxHp +
    hud.upgrades.damage +
    hud.upgrades.superChargeRate +
    hud.upgrades.totemCooldown;
  const totalRep =
    (hud.factionRep.vanguard ?? 0) +
    (hud.factionRep.wardens ?? 0) +
    (hud.factionRep.brokers ?? 0);
  const hasAnyProgress =
    hud.bankedShards > 0 ||
    totalUpgradeLevels > 0 ||
    hud.unlockedPerkKeys.length > 0 ||
    totalRep > 0 ||
    Boolean(hud.savedRunSummary);

  const handleConfirmReset = () => {
    onResetAll();
    setConfirming(false);
    setResetDone(true);
  };

  const content = (
    <div
      className={
        embedded
          ? 'flex h-full min-h-0 w-full flex-col font-mono text-[var(--ui-text)]'
          : 'ui-panel relative z-10 flex max-h-[92dvh] w-full max-w-[480px] flex-col p-5'
      }
    >
        {/* Top bar */}
        {!embedded && (
          <div className="flex shrink-0 items-center justify-between gap-3 border-b-2 border-[var(--ui-outline)] pb-3.5">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to title"
              className="ui-btn-secondary flex h-10 w-10 items-center justify-center"
            >
              <PixelIcon name="arrow-left" className="h-4.5 w-4.5" />
            </button>

            <h2 className="ms-header px-text-shadow text-lg tracking-wider text-[var(--ui-text)]">
              Settings
            </h2>

            <div className="w-10" aria-hidden="true" />
          </div>
        )}

        <div
          className={`-mx-2 flex-1 overflow-y-auto px-2 py-2 ${
            embedded ? 'mt-0 grid grid-cols-1 content-start gap-3.5 md:grid-cols-2' : 'mt-2 space-y-3.5'
          }`}
        >
          {/* Sound toggle */}
          <div className="ui-panel-inner flex items-center justify-between gap-3 p-4">
            <div className="flex items-center gap-3">
              <div className="ui-panel-inner flex h-10 w-10 shrink-0 items-center justify-center bg-[var(--ui-bg)]">
                {muted ? (
                  <PixelIcon name="volume-off" className="h-5 w-5 text-[var(--ui-text-dim)]" />
                ) : (
                  <PixelIcon name="volume-on" className="h-5 w-5" style={{ color: 'var(--ui-accent)' }} />
                )}
              </div>
              <div className="text-left">
                <div className="font-mono text-[13px] font-bold text-[var(--ui-text)]">Sound Effects</div>
                <div className="font-mono text-[14px] text-[var(--ui-text-dim)]">
                  {muted ? 'Muted' : 'Enabled'}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onToggleMute}
              aria-pressed={!muted}
              aria-label={muted ? 'Enable sound effects' : 'Mute sound effects'}
              className={`ms-header h-9 min-w-[72px] px-3 text-[13px] font-bold uppercase ${
                muted ? 'ui-btn-secondary' : 'ui-btn'
              }`}
            >
              {muted ? 'Off' : 'On'}
            </button>
          </div>

          {/* Background Music toggle & volume */}
          <div className="ui-panel-inner flex flex-col justify-center gap-3 p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="ui-panel-inner flex h-10 w-10 shrink-0 items-center justify-center bg-[var(--ui-bg)]">
                  <PixelIcon
                    name={musicEnabled && !muted ? 'volume-on' : 'volume-off'}
                    className={`h-5 w-5 ${musicEnabled && !muted ? '' : 'text-[var(--ui-text-dim)]'}`}
                    style={musicEnabled && !muted ? { color: 'var(--ui-accent)' } : undefined}
                  />
                </div>
                <div className="text-left">
                  <div className="font-mono text-[13px] font-bold text-[var(--ui-text)]">Music</div>
                  <div className="font-mono text-[14px] text-[var(--ui-text-dim)]">
                    {muted ? 'Muted (Master)' : musicEnabled ? `${musicVolume}%` : 'Off'}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleToggleMusic}
                aria-pressed={musicEnabled && !muted}
                aria-label={musicEnabled ? 'Turn music off' : 'Turn music on'}
                className={`ms-header h-9 min-w-[72px] px-3 text-[13px] font-bold uppercase ${
                  !musicEnabled || muted ? 'ui-btn-secondary' : 'ui-btn'
                }`}
              >
                {musicEnabled ? 'On' : 'Off'}
              </button>
            </div>

            <div className="flex items-center gap-3">
              <span className="font-mono text-[12px] uppercase text-[var(--ui-text-dim)]">Vol</span>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={musicVolume}
                aria-label="Music volume"
                onChange={(e) => handleVolumeChange(Number(e.target.value))}
                className="ui-range flex-1 cursor-pointer"
              />
            </div>
          </div>

          {/* Controls reference (Desktop-only) */}
          <div className="ui-panel-inner p-4 text-left">
            <div className="flex items-center gap-3">
              <div className="ui-panel-inner flex h-10 w-10 shrink-0 items-center justify-center bg-[var(--ui-bg)]">
                <PixelIcon
                  name="swords"
                  className="h-5 w-5"
                  style={{ color: 'var(--ui-accent)' }}
                />
              </div>
              <div>
                <div className="font-mono text-[13px] font-bold text-[var(--ui-text)]">Controls</div>
                <div className="font-mono text-[14px] text-[var(--ui-text-dim)]">
                  Desktop (Keyboard &amp; Mouse)
                </div>
              </div>
            </div>

            <div className="ui-panel-inner mt-3 bg-[var(--ui-bg)] p-2.5 font-mono text-[13px] leading-relaxed text-[var(--ui-text-dim)]">
              <div className="space-y-1">
                <div>
                  <span className="font-bold text-[var(--ui-text)]">WASD / Arrows:</span> Move character
                </div>
                <div>
                  <span className="font-bold text-[var(--ui-text)]">Mouse Aim + LMB:</span> Shoot toward cursor
                </div>
                <div>
                  <span className="font-bold text-[var(--ui-text)]">RMB / Space / Shift:</span> Dash / Ram / Blink
                </div>
                <div>
                  <span className="font-bold text-[var(--ui-text)]">E / 1:</span> Tactical Totem / Barricade
                </div>
                <div>
                  <span className="font-bold text-[var(--ui-text)]">Q / F / 2:</span> Super Ability
                </div>
              </div>
            </div>

            {/* Controller / Gamepad Card */}
            <div className="ui-panel-inner mt-3 border-[var(--ui-info)] bg-[var(--ui-info-bg)] p-2.5 font-mono text-[13px] leading-relaxed text-[var(--ui-text-dim)]">
              <div className="mb-2 flex items-center justify-between border-b-2 border-[var(--ui-outline)] pb-1.5">
                <div className="flex items-center gap-1.5 font-bold text-[var(--ui-info)]">
                  <PixelIcon name="gamepad" className="h-3.5 w-3.5 text-[var(--ui-info)]" />
                  <span>Gamepad / Controller</span>
                </div>
                <div className="flex items-center gap-1 text-[12px]">
                  <span
                    className="h-2 w-2 border border-[var(--ui-outline)]"
                    style={{
                      backgroundColor: hud.gamepadConnected ? 'var(--ui-ok)' : 'var(--ui-locked)',
                    }}
                  />
                  <span className={hud.gamepadConnected ? 'font-bold text-[var(--ui-ok)]' : 'text-[var(--ui-text-dim)]'}>
                    {hud.gamepadConnected ? 'Connected' : 'Ready'}
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[12.5px]">
                <div><span className="font-bold text-[var(--ui-text)]">Left Stick / D-Pad:</span> Move</div>
                <div><span className="font-bold text-[var(--ui-text)]">Right Stick:</span> Aim (Auto fallback)</div>
                <div><span className="font-bold text-[var(--ui-text)]">RT / RB:</span> Fire (Auto-fire active)</div>
                <div><span className="font-bold text-[var(--ui-text)]">A / LB / LT:</span> Dash</div>
                <div><span className="font-bold text-[var(--ui-text)]">B / X:</span> Ability</div>
                <div><span className="font-bold text-[var(--ui-text)]">Y / R3:</span> Super</div>
                <div><span className="font-bold text-[var(--ui-text)]">Start / Select:</span> Pause</div>
              </div>
            </div>
          </div>

          {/* Reset progress */}
          <div className="ui-panel-inner p-4 text-left">
            <div className="flex items-center gap-2 font-mono text-[13px] font-bold text-[var(--ui-text)]">
              <PixelIcon name="trash" className="h-4 w-4 text-[var(--ui-text-dim)]" />
              Reset Rewards &amp; Earnings
            </div>
            <p className="mt-1.5 font-mono text-[14px] leading-relaxed text-[var(--ui-text-dim)]">
              Permanently clears all banked Shards, upgrades, unlocked perks, faction rep &amp; ranks, and any saved run. This cannot be undone.
            </p>

            {resetDone && (
              <div className="ui-panel-inner mt-3 flex items-center gap-1.5 bg-[var(--ui-bg)] px-3 py-2 font-mono text-[14px] text-[var(--ui-text)]">
                <PixelIcon name="check" className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--ui-accent)' }} />
                All rewards and earnings have been reset.
              </div>
            )}

            {!confirming ? (
              <button
                type="button"
                disabled={!hasAnyProgress}
                onClick={() => {
                  setResetDone(false);
                  setConfirming(true);
                }}
                aria-label={hasAnyProgress ? 'Reset all progress' : 'Nothing to reset'}
                className="ms-header ui-btn-danger mt-3.5 flex h-11 w-full items-center justify-center gap-2 text-[13px] font-bold uppercase tracking-wide"
              >
                <PixelIcon name="rotate-ccw" className="h-3.5 w-3.5" />
                {hasAnyProgress ? 'Reset All Progress' : 'Nothing to Reset'}
              </button>
            ) : (
              <div className="mt-3.5 space-y-2">
                <div className="text-center font-mono text-[14px] font-semibold text-[var(--ui-text)]">
                  Are you sure you want to wipe everything?
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirming(false)}
                    aria-label="Cancel reset"
                    className="ms-header ui-btn-secondary h-11 text-[13px] font-bold uppercase"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmReset}
                    aria-label="Confirm reset all progress"
                    className="ms-header ui-btn-danger h-11 text-[13px] font-bold uppercase"
                  >
                    Confirm Reset
                  </button>
                </div>
              </div>
            )}
          </div>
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
