import { useEffect, useRef, useState } from 'react';
import type { GameMode } from '../game/types';
import { PixelIcon } from './PixelIcon';

interface DeployModeModalProps {
  open: boolean;
  loadoutCost?: number;
  onConfirm: (mode: GameMode) => void;
  onCancel: () => void;
}

const MODE_OPTIONS: ReadonlyArray<{
  id: GameMode;
  title: string;
  subtitle: string;
  isDefault?: boolean;
}> = [
  {
    id: 'boss_lair',
    title: 'Exploration',
    subtitle: '7-Room Boss Lair with anomalies, loot rooms, and a boss encounter.',
    isDefault: true,
  },
  {
    id: 'gauntlet',
    title: 'Gauntlet',
    subtitle: 'Single-room arena wave survival.',
  },
];

export function DeployModeModal({
  open,
  loadoutCost = 0,
  onConfirm,
  onCancel,
}: DeployModeModalProps) {
  // Always reset to Exploration (boss_lair) whenever the prompt opens
  const [selectedMode, setSelectedMode] = useState<GameMode>('boss_lair');
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const confirmBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setSelectedMode('boss_lair');
    confirmBtnRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onCancel();
        return;
      }
      if (e.key === 'Tab') {
        const dialog = dialogRef.current;
        if (!dialog) return;
        const focusables = Array.from(
          dialog.querySelectorAll<HTMLElement>(
            'button:not(:disabled), [role="radio"]:not(:disabled), [tabindex]:not([tabindex="-1"])'
          )
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement as HTMLElement | null;
        if (!active || !dialog.contains(active)) {
          e.preventDefault();
          first.focus();
        } else if (e.shiftKey && active === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && active === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="deploy-mode-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-4 font-mono text-[#ECE6D4]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div className="px-panel w-full max-w-[440px] rounded-none border-2 border-neutral-600 bg-[#0b101a]/95 p-5 shadow-[0_24px_80px_rgba(0,0,0,0.8)]">
        <div className="mb-3 text-center">
          <div
            className="font-mono text-[12.5px] font-bold uppercase tracking-[0.2em]"
            style={{ color: 'var(--fx-primary)' }}
          >
            Select Run Mode
          </div>
          <h3
            id="deploy-mode-title"
            className="ms-header px-text-shadow mt-1 text-xl uppercase tracking-wider text-[#ECE6D4]"
          >
            Deploy
          </h3>
        </div>

        <div className="flex flex-col gap-2" role="radiogroup" aria-label="Choose run mode">
          {MODE_OPTIONS.map((opt) => {
            const isSelected = selectedMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => setSelectedMode(opt.id)}
                style={isSelected ? { borderColor: 'var(--fx-primary)' } : undefined}
                className={`px-card flex w-full items-start gap-3 rounded-none border-2 p-3 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--fx-primary)] ${
                  isSelected
                    ? 'bg-[#10192b] text-[#ECE6D4]'
                    : 'border-neutral-800 bg-[#070b14] text-neutral-400 hover:border-neutral-600 hover:text-[#ECE6D4]'
                }`}
              >
                <div
                  className="px-slot mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-none border bg-[#060910]"
                  style={{
                    borderColor: isSelected ? 'var(--fx-primary)' : 'rgb(64,64,64)',
                  }}
                >
                  <PixelIcon
                    name={opt.id === 'boss_lair' ? 'compass' : 'swords'}
                    className="h-4 w-4"
                    style={{ color: isSelected ? 'var(--fx-primary)' : '#a3a3a3' }}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="ms-header text-[13px] font-bold uppercase tracking-wide text-[#ECE6D4]">
                      {opt.title}
                    </span>
                    {opt.isDefault && (
                      <span
                        className="px-tag shrink-0 rounded-none border px-1.5 py-0.5 font-mono text-[11.5px] font-bold uppercase tracking-wider"
                        style={{
                          borderColor: isSelected ? 'var(--fx-primary)' : 'rgb(82,82,82)',
                          color: isSelected ? 'var(--fx-primary)' : '#a3a3a3',
                        }}
                      >
                        Default
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 font-mono text-[13px] leading-snug text-neutral-400">
                    {opt.subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex flex-col gap-2">
          <button
            ref={confirmBtnRef}
            type="button"
            data-gamepad-initial="true"
            onClick={() => onConfirm(selectedMode)}
            className="ms-header ms-btn-hub-primary inline-flex h-12 w-full items-center justify-center gap-2 rounded-none px-5 text-[13px] font-bold uppercase tracking-wider text-[#06090f] transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ECE6D4]"
          >
            <PixelIcon name="play" className="h-4 w-4" />
            <span>
              Launch {selectedMode === 'boss_lair' ? 'Exploration' : 'Gauntlet'}
            </span>
            {loadoutCost > 0 && (
              <span className="ml-0.5 inline-flex items-center gap-1 rounded-none bg-black/20 px-1.5 py-0.5 font-mono text-[12.5px] font-bold tabular-nums">
                <PixelIcon name="gem" className="h-3 w-3" />
                {loadoutCost}
              </span>
            )}
          </button>
          <button
            type="button"
            data-modal-cancel="true"
            onClick={onCancel}
            className="ms-header px-btn inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-none border-2 border-neutral-700 bg-[#090d16] px-4 text-[13px] font-bold uppercase tracking-wider text-neutral-300 transition hover:border-neutral-500 hover:text-[#ECE6D4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--fx-primary)]"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
