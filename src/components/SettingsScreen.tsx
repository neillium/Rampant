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
          ? 'flex h-full min-h-0 w-full flex-col font-mono text-[#ECE6D4]'
          : 'px-panel relative z-10 flex max-h-[92dvh] w-full max-w-[480px] flex-col rounded-none border-2 border-neutral-700 bg-[#0b101a]/95 p-5'
      }
    >
        {/* Top bar */}
        {!embedded && (
          <div className="flex shrink-0 items-center justify-between gap-3 border-b-2 border-neutral-800 pb-3.5">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to title"
              className="px-btn flex h-10 w-10 items-center justify-center rounded-none border-2 border-neutral-600 bg-[#090d16] text-neutral-300 transition hover:border-neutral-400 hover:text-[#ECE6D4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--fx-primary)]"
            >
              <PixelIcon name="arrow-left" className="h-4.5 w-4.5" />
            </button>

            <h2 className="ms-header px-text-shadow text-lg tracking-wider text-[#ECE6D4]">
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
          <div className="px-panel-inner flex items-center justify-between gap-3 rounded-none border border-neutral-800 bg-[#090d16] p-4">
            <div className="flex items-center gap-3">
              <div className="px-slot flex h-10 w-10 shrink-0 items-center justify-center rounded-none border border-neutral-700 bg-[#070a12]">
                {muted ? (
                  <PixelIcon name="volume-off" className="h-5 w-5 text-neutral-400" />
                ) : (
                  <PixelIcon name="volume-on" className="h-5 w-5" style={{ color: 'var(--fx-primary)' }} />
                )}
              </div>
              <div className="text-left">
                <div className="font-mono text-[13px] font-bold text-[#ECE6D4]">Sound Effects</div>
                <div className="font-mono text-[14px] text-neutral-400">
                  {muted ? 'Muted' : 'Enabled'}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onToggleMute}
              style={
                !muted
                  ? { borderColor: 'var(--fx-primary)', color: 'var(--fx-primary)' }
                  : undefined
              }
              className={`ms-header px-btn h-9 min-w-[72px] rounded-none border-2 px-3 text-[13px] font-bold uppercase focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--fx-primary)] ${
                muted
                  ? 'border-neutral-600 bg-[#070a12] text-neutral-300 hover:border-neutral-400'
                  : 'bg-[#070a12] hover:brightness-125'
              }`}
            >
              {muted ? 'Off' : 'On'}
            </button>
          </div>

          {/* Background Music toggle & volume */}
          <div className="px-panel-inner flex flex-col justify-center gap-3 rounded-none border border-neutral-800 bg-[#090d16] p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="px-slot flex h-10 w-10 shrink-0 items-center justify-center rounded-none border border-neutral-700 bg-[#070a12]">
                  <PixelIcon
                    name={musicEnabled && !muted ? 'volume-on' : 'volume-off'}
                    className={`h-5 w-5 ${musicEnabled && !muted ? '' : 'text-neutral-400'}`}
                    style={musicEnabled && !muted ? { color: 'var(--fx-primary)' } : undefined}
                  />
                </div>
                <div className="text-left">
                  <div className="font-mono text-[13px] font-bold text-[#ECE6D4]">Music</div>
                  <div className="font-mono text-[14px] text-neutral-400">
                    {muted ? 'Muted (Master)' : musicEnabled ? `${musicVolume}%` : 'Off'}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleToggleMusic}
                style={
                  musicEnabled && !muted
                    ? { borderColor: 'var(--fx-primary)', color: 'var(--fx-primary)' }
                    : undefined
                }
                className={`ms-header px-btn h-9 min-w-[72px] rounded-none border-2 px-3 text-[13px] font-bold uppercase focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--fx-primary)] ${
                  !musicEnabled || muted
                    ? 'border-neutral-600 bg-[#070a12] text-neutral-300 hover:border-neutral-400'
                    : 'bg-[#070a12] hover:brightness-125'
                }`}
              >
                {musicEnabled ? 'On' : 'Off'}
              </button>
            </div>

            <div className="flex items-center gap-3">
              <span className="font-mono text-[12px] uppercase text-neutral-400">Vol</span>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={musicVolume}
                aria-label="Music volume"
                onChange={(e) => handleVolumeChange(Number(e.target.value))}
                style={{ accentColor: 'var(--fx-primary)' }}
                className="h-1.5 flex-1 cursor-pointer bg-neutral-800"
              />
            </div>
          </div>

          {/* Control Scheme toggle */}
          <div className="px-panel-inner rounded-none border border-neutral-800 bg-[#090d16] p-4 text-left">
            <div className="flex items-center gap-3">
              <div className="px-slot flex h-10 w-10 shrink-0 items-center justify-center rounded-none border border-neutral-700 bg-[#070a12]">
                <PixelIcon
                  name={controlMode === 'desktop' ? 'swords' : 'wind'}
                  className="h-5 w-5"
                  style={{ color: 'var(--fx-primary)' }}
                />
              </div>
              <div>
                <div className="font-mono text-[13px] font-bold text-[#ECE6D4]">Control Scheme</div>
                <div className="font-mono text-[14px] text-neutral-400">
                  {controlMode === 'desktop' ? 'Desktop (Keyboard & Mouse)' : 'Mobile (Touch & Drag)'}
                </div>
              </div>
            </div>

            {/* Segmented Mode Buttons */}
            <div className="mt-3.5 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onSelectControlMode('desktop')}
                style={
                  controlMode === 'desktop'
                    ? { borderColor: 'var(--fx-primary)', color: 'var(--fx-primary)' }
                    : undefined
                }
                className={`ms-header px-btn flex h-10 items-center justify-center gap-1.5 rounded-none border-2 text-[13px] font-bold uppercase transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--fx-primary)] ${
                  controlMode === 'desktop'
                    ? 'border-[var(--fx-primary)] bg-[#070a12] text-[var(--fx-primary)]'
                    : 'border-neutral-700 bg-[#070a12] text-neutral-400 hover:border-neutral-500 hover:text-[#ECE6D4]'
                }`}
              >
                Desktop
              </button>
              <button
                type="button"
                onClick={() => onSelectControlMode('mobile')}
                style={
                  controlMode === 'mobile'
                    ? { borderColor: 'var(--fx-primary)', color: 'var(--fx-primary)' }
                    : undefined
                }
                className={`ms-header px-btn flex h-10 items-center justify-center gap-1.5 rounded-none border-2 text-[13px] font-bold uppercase transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--fx-primary)] ${
                  controlMode === 'mobile'
                    ? 'border-[var(--fx-primary)] bg-[#070a12] text-[var(--fx-primary)]'
                    : 'border-neutral-700 bg-[#070a12] text-neutral-400 hover:border-neutral-500 hover:text-[#ECE6D4]'
                }`}
              >
                Mobile
              </button>
            </div>

            {/* Concise scheme breakdown */}
            <div className="mt-3 rounded-none border border-neutral-800 bg-[#070a12] p-2.5 font-mono text-[13px] leading-relaxed text-neutral-300">
              {controlMode === 'desktop' ? (
                <div className="space-y-1">
                  <div>
                    <span className="font-bold text-[#ECE6D4]">WASD / Arrows:</span> Move character
                  </div>
                  <div>
                    <span className="font-bold text-[#ECE6D4]">Mouse Aim + LMB:</span> Shoot toward cursor
                  </div>
                  <div>
                    <span className="font-bold text-[#ECE6D4]">RMB / Space / Shift:</span> Dash / Ram / Blink
                  </div>
                  <div>
                    <span className="font-bold text-[#ECE6D4]">E / 1:</span> Tactical Totem / Barricade
                  </div>
                  <div>
                    <span className="font-bold text-[#ECE6D4]">Q / F / 2:</span> Super Ability
                  </div>
                </div>
              ) : (
                <div className="space-y-1">
                  <div>
                    <span className="font-bold text-[#ECE6D4]">Touch Drag:</span> Move character
                  </div>
                  <div>
                    <span className="font-bold text-[#ECE6D4]">Auto-Aim:</span> Automatically targets nearest enemy
                  </div>
                  <div>
                    <span className="font-bold text-[#ECE6D4]">Flick / Button:</span> Swipe or tap to Dash
                  </div>
                  <div>
                    <span className="font-bold text-[#ECE6D4]">Stand Still:</span> Auto-deploys tactical totem
                  </div>
                  <div>
                    <span className="font-bold text-[#ECE6D4]">Double-Tap:</span> Activate Super
                  </div>
                </div>
              )}
            </div>

            {/* Controller / Gamepad Card */}
            <div className="mt-3 rounded-none border border-cyan-800/60 bg-[#070e1a]/80 p-2.5 font-mono text-[13px] leading-relaxed text-neutral-300">
              <div className="flex items-center justify-between border-b border-cyan-900/50 pb-1.5 mb-2">
                <div className="flex items-center gap-1.5 font-bold text-cyan-200">
                  <PixelIcon name="gamepad" className="h-3.5 w-3.5 text-cyan-400" />
                  <span>Gamepad / Controller</span>
                </div>
                <div className="flex items-center gap-1 text-[12px]">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      hud.gamepadConnected ? 'bg-emerald-400 animate-pulse shadow-[0_0_6px_#34d399]' : 'bg-neutral-600'
                    }`}
                  />
                  <span className={hud.gamepadConnected ? 'font-bold text-emerald-300' : 'text-neutral-400'}>
                    {hud.gamepadConnected ? 'Connected' : 'Ready'}
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[12.5px]">
                <div><span className="font-bold text-[#ECE6D4]">Left Stick / D-Pad:</span> Move</div>
                <div><span className="font-bold text-[#ECE6D4]">Right Stick:</span> Aim (Auto fallback)</div>
                <div><span className="font-bold text-[#ECE6D4]">RT / RB:</span> Fire (Auto-fire active)</div>
                <div><span className="font-bold text-[#ECE6D4]">A / LB / LT:</span> Dash</div>
                <div><span className="font-bold text-[#ECE6D4]">B / X:</span> Ability</div>
                <div><span className="font-bold text-[#ECE6D4]">Y / R3:</span> Super</div>
                <div><span className="font-bold text-[#ECE6D4]">Start / Select:</span> Pause</div>
              </div>
            </div>
          </div>

          {/* Reset progress */}
          <div className="px-panel-inner rounded-none border border-neutral-700 bg-[#090d16] p-4 text-left">
            <div className="flex items-center gap-2 font-mono text-[13px] font-bold text-[#ECE6D4]">
              <PixelIcon name="trash" className="h-4 w-4 text-neutral-400" />
              Reset Rewards &amp; Earnings
            </div>
            <p className="mt-1.5 font-mono text-[14px] leading-relaxed text-neutral-400">
              Permanently clears all banked Shards, upgrades, unlocked perks, faction rep &amp; ranks, and any saved run. This cannot be undone.
            </p>

            {resetDone && (
              <div className="px-slot mt-3 flex items-center gap-1.5 rounded-none border border-neutral-700 bg-[#070a12] px-3 py-2 font-mono text-[14px] text-[#ECE6D4]">
                <PixelIcon name="check" className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--fx-primary)' }} />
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
                className={`ms-header px-btn mt-3.5 flex h-11 w-full items-center justify-center gap-2 rounded-none border-2 text-[13px] font-bold uppercase tracking-wide focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--fx-primary)] ${
                  hasAnyProgress
                    ? 'border-neutral-600 bg-[#070a12] text-[#ECE6D4] hover:border-neutral-400'
                    : 'cursor-not-allowed border-neutral-800 bg-[#070a12] text-neutral-600'
                }`}
              >
                <PixelIcon name="rotate-ccw" className="h-3.5 w-3.5" />
                {hasAnyProgress ? 'Reset All Progress' : 'Nothing to Reset'}
              </button>
            ) : (
              <div className="mt-3.5 space-y-2">
                <div className="text-center font-mono text-[14px] font-semibold text-[#ECE6D4]">
                  Are you sure you want to wipe everything?
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirming(false)}
                    className="ms-header px-btn h-11 rounded-none border-2 border-neutral-600 bg-[#070a12] text-[13px] font-bold uppercase text-[#ECE6D4] transition hover:border-neutral-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--fx-primary)]"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmReset}
                    className="ms-header ms-btn-hub-primary h-11 rounded-none text-[13px] font-bold uppercase text-[#06090f] transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ECE6D4]"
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
    <div className="ms-menu-bg safe-top safe-bottom absolute inset-0 z-30 flex items-center justify-center overflow-hidden px-4 font-mono text-[#ECE6D4]">
      <div aria-hidden="true" className="ms-menu-glitch absolute inset-0 z-0" />
      {content}
    </div>
  );
}
