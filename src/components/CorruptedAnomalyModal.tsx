import { useEffect, useRef, useState } from 'react';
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
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const acceptBtnRef = useRef<HTMLButtonElement | null>(null);
  const salvageBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    setSelectedIndex(0);
    acceptBtnRef.current?.focus({ preventScroll: true });
  }, [anomaly.id]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const lower = e.key.toLowerCase();

      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp' || lower === 'a' || lower === 'w') {
        e.preventDefault();
        e.stopPropagation();
        setSelectedIndex(0);
        acceptBtnRef.current?.focus({ preventScroll: true });
        return;
      }

      if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || lower === 'd' || lower === 's') {
        e.preventDefault();
        e.stopPropagation();
        setSelectedIndex(1);
        salvageBtnRef.current?.focus({ preventScroll: true });
        return;
      }

      if (e.key === 'Enter' || e.key === ' ' || lower === 'e') {
        e.preventDefault();
        e.stopPropagation();
        if (selectedIndex === 0) onAccept();
        else onSalvage();
        return;
      }

      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onSalvage();
        return;
      }

      if (e.key === 'Tab') {
        const dialog = dialogRef.current;
        if (!dialog) return;
        const focusables = [acceptBtnRef.current, salvageBtnRef.current].filter(
          (el): el is HTMLButtonElement => Boolean(el && !el.disabled)
        );
        if (focusables.length === 0) return;
        e.preventDefault();
        e.stopPropagation();
        const active = document.activeElement as HTMLElement | null;
        const idx = active ? focusables.indexOf(active as HTMLButtonElement) : -1;
        const nextIdx =
          idx === -1
            ? 0
            : e.shiftKey
            ? (idx - 1 + focusables.length) % focusables.length
            : (idx + 1) % focusables.length;
        focusables[nextIdx].focus({ preventScroll: true });
        setSelectedIndex(nextIdx === 0 ? 0 : 1);
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [selectedIndex, onAccept, onSalvage]);

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="corrupted-anomaly-title"
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      className="safe-top safe-bottom fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#070a12]/94 px-4 py-4 font-mono text-[#ECE6D4]"
    >
      <div className="px-panel animate-card-enter flex w-full max-w-[460px] flex-col rounded-none border-2 border-neutral-700 bg-[#0b101a]/95 p-5 sm:p-6">
        {/* Header */}
        <div className="border-b-2 border-neutral-800/80 pb-3.5 text-center">
          <div className="flex flex-wrap items-center justify-center gap-2 font-mono text-[12.5px] font-bold uppercase tracking-[0.16em]">
            <span style={{ color: anomaly.color }}>CORRUPTED ANOMALY</span>
            <span className="text-neutral-600">·</span>
            <span className="px-tag border border-red-500/50 bg-[#1a0910] px-1.5 py-0.5 text-[11px] font-bold tracking-wider text-red-300">
              RISK / REWARD
            </span>
          </div>
          <h2
            id="corrupted-anomaly-title"
            className="ms-header px-text-shadow mt-1.5 text-2xl tracking-wider text-[#ECE6D4] sm:text-3xl"
          >
            {anomaly.name}
          </h2>
          <p className="mt-1 font-mono text-[13.5px] text-neutral-400">{anomaly.subtitle}</p>
        </div>

        {/* Trade-Off Cards */}
        <div className="mt-4 flex flex-col gap-2.5">
          {/* Upside */}
          <div
            className="px-panel-inner flex items-start gap-3 rounded-none border bg-[#071612] p-3"
            style={{ borderColor: 'rgba(52, 211, 153, 0.45)' }}
          >
            <div className="px-slot mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-none border border-emerald-500/60 bg-[#070a12] text-emerald-400">
              <PixelIcon name="sparkles" className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-mono text-[11.5px] font-bold uppercase tracking-wider text-emerald-400">
                Upside
              </p>
              <p className="mt-0.5 font-mono text-[14px] font-medium leading-snug text-[#ECE6D4]">
                {anomaly.upside}
              </p>
            </div>
          </div>

          {/* Downside */}
          <div
            className="px-panel-inner flex items-start gap-3 rounded-none border bg-[#16080d] p-3"
            style={{ borderColor: 'rgba(244, 63, 94, 0.45)' }}
          >
            <div className="px-slot mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-none border border-rose-500/60 bg-[#070a12] text-rose-400">
              <PixelIcon name="flame" className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-mono text-[11.5px] font-bold uppercase tracking-wider text-rose-400">
                Downside Hazard
              </p>
              <p className="mt-0.5 font-mono text-[14px] font-medium leading-snug text-[#ECE6D4]">
                {anomaly.downside}
              </p>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            ref={acceptBtnRef}
            type="button"
            data-gamepad-initial="true"
            onClick={onAccept}
            onFocus={() => setSelectedIndex(0)}
            onMouseEnter={() => setSelectedIndex(0)}
            className={`ms-btn-hub-primary flex min-h-[54px] w-full flex-col items-center justify-center rounded-none px-4 py-2.5 text-[#06090f] transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ECE6D4] ${
              selectedIndex === 0 ? 'brightness-105' : 'opacity-90'
            }`}
          >
            <span className="ms-header flex items-center gap-1.5 text-[13.5px] font-bold uppercase tracking-wide">
              <PixelIcon name="zap" className="h-4 w-4" />
              Accept Anomaly{gamepadConnected ? ' (A)' : ''}
            </span>
            <span className="mt-0.5 font-mono text-[12px] font-semibold opacity-85">
              Apply Trade-Off
            </span>
          </button>

          <button
            ref={salvageBtnRef}
            type="button"
            data-modal-cancel="true"
            onClick={onSalvage}
            onFocus={() => setSelectedIndex(1)}
            onMouseEnter={() => setSelectedIndex(1)}
            className={`px-btn flex min-h-[54px] w-full flex-col items-center justify-center rounded-none border-2 px-4 py-2.5 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--fx-primary)] ${
              selectedIndex === 1
                ? 'border-neutral-400 bg-[#121a2a] text-[#ECE6D4]'
                : 'border-neutral-600 bg-[#090d16] text-neutral-200 hover:border-neutral-400'
            }`}
          >
            <span className="ms-header flex items-center gap-1.5 text-[13.5px] font-bold uppercase tracking-wide">
              <PixelIcon name="gem" className="h-4 w-4 text-emerald-400" />
              Salvage Crate{gamepadConnected ? ' (B)' : ''}
            </span>
            <span className="mt-0.5 font-mono text-[12px] font-semibold tabular-nums text-emerald-400">
              +{shardsReward} Shards
            </span>
          </button>
        </div>

        {gamepadConnected && (
          <p className="mt-3 text-center font-mono text-[11.5px] uppercase tracking-wider text-neutral-500">
            D-Pad / Stick Select · A Confirm · B Salvage
          </p>
        )}
      </div>
    </div>
  );
}
