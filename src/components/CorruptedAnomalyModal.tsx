import { useEffect, useState } from 'react';
import { PixelIcon } from './PixelIcon';

export interface AnomalyTradeOff {
  id: 'glass-override' | 'coolant-bleed' | 'unstable-capacitor';
  name: string;
  subtitle: string;
  upside: string;
  downside: string;
  color: string;
}

interface CorruptedAnomalyModalProps {
  anomaly: AnomalyTradeOff;
  shardsReward: number;
  onAccept: () => void;
  onSalvage: () => void;
  gamepadConnected?: boolean;
}

export function CorruptedAnomalyModal({
  anomaly,
  shardsReward,
  onAccept,
  onSalvage,
  gamepadConnected = false,
}: CorruptedAnomalyModalProps) {
  const [selectedIndex, setSelectedIndex] = useState<0 | 1>(0);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'a' || e.key === 'w') {
        e.preventDefault();
        setSelectedIndex(0);
      } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'd' || e.key === 's') {
        e.preventDefault();
        setSelectedIndex(1);
      } else if (e.key === 'Enter' || e.key === ' ' || e.key.toLowerCase() === 'e') {
        e.preventDefault();
        if (selectedIndex === 0) onAccept();
        else onSalvage();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onSalvage();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedIndex, onAccept, onSalvage]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Corrupted Anomaly Trade-off"
      className="safe-top safe-bottom absolute inset-0 z-40 flex items-center justify-center overflow-y-auto bg-[#070a12]/96 px-4 py-4 font-mono text-[#ECE6D4]"
    >
      <div className="flex w-full max-w-[460px] flex-col rounded-xl border-2 border-red-500/40 bg-[#0d111d] p-6 shadow-2xl shadow-red-950/50">
        {/* Header Badge */}
        <div className="mb-4 flex items-center justify-between border-b border-red-500/20 pb-3">
          <div className="inline-flex items-center gap-2">
            <span className="flex h-3 w-3 animate-pulse rounded-full bg-red-500 shadow-lg shadow-red-500/50" />
            <span className="font-mono text-xs font-bold uppercase tracking-widest text-red-400">
              CORRUPTED ANOMALY DETECTED
            </span>
          </div>
          <span className="rounded bg-red-500/10 px-2 py-0.5 font-mono text-[11px] text-red-300 border border-red-500/30">
            RISK / REWARD
          </span>
        </div>

        {/* Title & Subtitle */}
        <div className="mb-5 text-center">
          <h2 className="ms-header text-2xl tracking-wider text-red-100 sm:text-3xl">
            {anomaly.name}
          </h2>
          <p className="mt-1 font-mono text-xs text-red-300/80">{anomaly.subtitle}</p>
        </div>

        {/* Trade-off Box */}
        <div className="mb-6 flex flex-col gap-3 rounded-lg border border-neutral-800 bg-[#070a12] p-4">
          {/* Upside */}
          <div className="flex items-start gap-3 rounded bg-emerald-950/30 p-3 border border-emerald-500/20">
            <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded bg-emerald-500/10 text-emerald-400">
              <PixelIcon name="sparkles" className="h-4 w-4" />
            </div>
            <div>
              <p className="font-mono text-xs font-bold uppercase tracking-wide text-emerald-400">Upside</p>
              <p className="mt-0.5 font-mono text-sm text-emerald-100">{anomaly.upside}</p>
            </div>
          </div>

          {/* Downside */}
          <div className="flex items-start gap-3 rounded bg-red-950/30 p-3 border border-red-500/20">
            <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded bg-red-500/10 text-red-400">
              <PixelIcon name="flame" className="h-4 w-4" />
            </div>
            <div>
              <p className="font-mono text-xs font-bold uppercase tracking-wide text-red-400">Downside Hazard</p>
              <p className="mt-0.5 font-mono text-sm text-red-200">{anomaly.downside}</p>
            </div>
          </div>
        </div>

        {/* Buttons */}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            data-gamepad-initial="true"
            onClick={onAccept}
            onMouseEnter={() => setSelectedIndex(0)}
            className={`ms-header px-btn flex flex-col items-center justify-center rounded-lg border-2 px-4 py-3.5 transition focus-visible:outline-none ${
              selectedIndex === 0
                ? 'border-red-500 bg-red-600/20 text-red-100 shadow-lg shadow-red-900/40 ring-2 ring-red-500/50'
                : 'border-red-500/40 bg-[#121824] text-red-200 hover:border-red-500/70 hover:bg-red-950/20'
            }`}
          >
            <span className="text-sm font-bold uppercase tracking-wide">Accept Anomaly</span>
            <span className="mt-0.5 font-mono text-[11px] text-red-300/80">Apply Trade-Off</span>
          </button>

          <button
            type="button"
            data-modal-cancel="true"
            onClick={onSalvage}
            onMouseEnter={() => setSelectedIndex(1)}
            className={`ms-header px-btn flex flex-col items-center justify-center rounded-lg border-2 px-4 py-3.5 transition focus-visible:outline-none ${
              selectedIndex === 1
                ? 'border-emerald-500 bg-emerald-600/20 text-emerald-100 shadow-lg shadow-emerald-900/40 ring-2 ring-emerald-500/50'
                : 'border-neutral-700 bg-[#121824] text-neutral-200 hover:border-neutral-500 hover:bg-neutral-800/40'
            }`}
          >
            <span className="text-sm font-bold uppercase tracking-wide">Salvage Crate</span>
            <span className="mt-0.5 font-mono text-[11px] text-emerald-400 font-semibold">+{shardsReward} Shards</span>
          </button>
        </div>

        {gamepadConnected && (
          <p className="mt-3 text-center font-mono text-[11px] text-neutral-500">
            Use D-Pad or Left Stick to select, A/Enter to confirm
          </p>
        )}
      </div>
    </div>
  );
}
