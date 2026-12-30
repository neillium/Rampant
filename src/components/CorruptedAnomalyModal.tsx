import { useEffect, useRef, useState } from 'react';
import { InputGlyph } from './InputGlyph';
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
      data-kbd-owner="true"
      aria-labelledby="corrupted-anomaly-title"
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      className="safe-top safe-bottom ui-modal-backdrop fixed inset-0 z-50 flex items-center justify-center overflow-y-auto px-4 py-4 font-mono text-[var(--ui-text)]"
    >
      <div className="ui-panel animate-card-enter flex w-full max-w-[460px] flex-col p-5 sm:p-6">
        {/* Header */}
        <div className="border-b-2 border-[var(--ui-outline)] pb-3.5 text-center">
          <div className="flex flex-wrap items-center justify-center gap-2 font-mono text-[12.5px] font-bold uppercase tracking-[0.16em]">
            <span style={{ color: anomaly.color }}>CORRUPTED ANOMALY</span>
            <span className="text-[var(--ui-text-faint)]">·</span>
            <span
              className="ui-tag px-1.5 py-0.5 text-[11px] font-bold tracking-wider text-[var(--ui-danger-text)]"
              style={{
                borderColor: 'var(--ui-danger-border)',
                backgroundColor: 'var(--ui-danger-bg)',
              }}
            >
              RISK / REWARD
            </span>
          </div>
          <h2
            id="corrupted-anomaly-title"
            className="ms-header px-text-shadow mt-1.5 text-2xl tracking-wider text-[var(--ui-text)] sm:text-3xl"
          >
            {anomaly.name}
          </h2>
          <p className="mt-1 font-mono text-[13.5px] text-[var(--ui-text-dim)]">{anomaly.subtitle}</p>
        </div>

        {/* Trade-Off Cards */}
        <div className="mt-4 flex flex-col gap-2.5">
          {/* Upside */}
          <div
            className="ui-panel-inner flex items-start gap-3 p-3"
            style={{
              borderColor: 'var(--ui-ok)',
              backgroundColor: 'var(--ui-ok-bg)',
            }}
          >
            <div
              className="ui-panel-inner mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center bg-[var(--ui-bg)] text-[var(--ui-ok)]"
              style={{ borderColor: 'var(--ui-ok)' }}
            >
              <PixelIcon name="sparkles" className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-mono text-[11.5px] font-bold uppercase tracking-wider text-[var(--ui-ok)]">
                Upside
              </p>
              <p className="mt-0.5 font-mono text-[14px] font-medium leading-snug text-[var(--ui-text)]">
                {anomaly.upside}
              </p>
            </div>
          </div>

          {/* Downside */}
          <div
            className="ui-panel-inner flex items-start gap-3 p-3"
            style={{
              borderColor: 'var(--ui-danger-border)',
              backgroundColor: 'var(--ui-danger-bg)',
            }}
          >
            <div
              className="ui-panel-inner mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center bg-[var(--ui-bg)] text-[var(--ui-danger-text)]"
              style={{ borderColor: 'var(--ui-danger-border)' }}
            >
              <PixelIcon name="flame" className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-mono text-[11.5px] font-bold uppercase tracking-wider text-[var(--ui-danger-text)]">
                Downside Hazard
              </p>
              <p className="mt-0.5 font-mono text-[14px] font-medium leading-snug text-[var(--ui-text)]">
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
            aria-label={`Accept anomaly: ${anomaly.name}`}
            className="ui-btn flex min-h-[54px] w-full flex-col items-center justify-center px-4 py-2.5"
          >
            <span className="ms-header flex items-center gap-1.5 text-[13.5px] font-bold uppercase tracking-wide">
              <PixelIcon name="zap" className="h-4 w-4" />
              Accept Anomaly
              {gamepadConnected && (
                <InputGlyph keyboard="↵" gamepad="A" gamepadConnected className="ml-0.5" />
              )}
            </span>
            <span className="mt-0.5 font-mono text-[12px] font-semibold">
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
            aria-label={`Salvage crate for ${shardsReward} shards`}
            className="ui-btn-secondary flex min-h-[54px] w-full flex-col items-center justify-center px-4 py-2.5"
            style={
              selectedIndex === 1
                ? { borderColor: 'var(--ui-text-dim)' }
                : undefined
            }
          >
            <span className="ms-header flex items-center gap-1.5 text-[13.5px] font-bold uppercase tracking-wide">
              <PixelIcon name="gem" className="h-4 w-4 text-[var(--ui-ok)]" />
              Salvage Crate
              {gamepadConnected && (
                <InputGlyph keyboard="ESC" gamepad="B" gamepadConnected className="ml-0.5" />
              )}
            </span>
            <span className="mt-0.5 font-mono text-[12px] font-semibold tabular-nums text-[var(--ui-ok)]">
              +{shardsReward} Shards
            </span>
          </button>
        </div>

        {gamepadConnected && (
          <p className="mt-3 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 font-mono text-[11.5px] uppercase tracking-wider text-[var(--ui-text-faint)]">
            <span>D-Pad / Stick Select</span>
            <span className="inline-flex items-center gap-1">
              <InputGlyph keyboard="↵" gamepad="A" gamepadConnected size="xs" />
              Confirm
            </span>
            <span className="inline-flex items-center gap-1">
              <InputGlyph keyboard="ESC" gamepad="B" gamepadConnected size="xs" />
              Salvage
            </span>
          </p>
        )}
      </div>
    </div>
  );
}
