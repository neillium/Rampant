import { useEffect, useRef, useState } from 'react';
import type { GameMode, LootCard } from '../game/types';
import { InputGlyph } from './InputGlyph';
import { PixelIcon } from './PixelIcon';

export interface DeployModeModalProps {
  open: boolean;
  gameMode?: GameMode;
  loadoutCost?: number;
  activeConsumablesCount?: number;
  weaponName?: string | null;
  selectedPerk?: LootCard | null;
  hasUnlockedPerks?: boolean;
  missingWeapon?: boolean;
  missingPerk?: boolean;
  gamepadConnected?: boolean;
  onGoToSelection?: (target: 'weapon' | 'gear' | 'supply') => void;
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
    subtitle: '7-Room Boss Lair with sector anomalies, loot rooms, and guardian encounters.',
    isDefault: true,
  },
  {
    id: 'gauntlet',
    title: 'Gauntlet',
    subtitle: 'Single-room arena wave survival with accelerating hostile surges.',
  },
];

export function DeployModeModal({
  open,
  gameMode = 'boss_lair',
  loadoutCost = 0,
  activeConsumablesCount = 0,
  weaponName = null,
  selectedPerk = null,
  hasUnlockedPerks = false,
  missingWeapon = false,
  missingPerk = false,
  gamepadConnected = false,
  onGoToSelection,
  onConfirm,
  onCancel,
}: DeployModeModalProps) {
  const [selectedMode, setSelectedMode] = useState<GameMode>(gameMode);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const primaryActionRef = useRef<HTMLButtonElement | null>(null);

  const isIncomplete = missingWeapon || missingPerk;

  useEffect(() => {
    if (!open) return;
    setSelectedMode(gameMode);
    // Auto-focus primary CTA
    const raf = requestAnimationFrame(() => {
      primaryActionRef.current?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(raf);
  }, [open, gameMode]);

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

  const ctaTarget: 'weapon' | 'gear' = missingWeapon ? 'weapon' : 'gear';
  const ctaLabel = missingWeapon ? 'Select Starting Weapon' : 'Select Starting Perk';
  const ctaIcon = missingWeapon ? 'swords' : 'sparkles';

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="deploy-modal-title"
      className="ui-modal-backdrop fixed inset-0 z-50 flex items-center justify-center px-4 font-mono text-[var(--ui-text)]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div className="ui-panel max-h-[92vh] w-full max-w-[460px] overflow-y-auto p-4 sm:p-5">
        {/* Header */}
        <div className="border-b-2 border-[var(--ui-panel-edge)] pb-3 text-center">
          <div className="font-mono text-[12px] font-bold uppercase tracking-[0.2em] text-[var(--ui-accent)]">
            Deploy Configuration
          </div>
          <h3
            id="deploy-modal-title"
            className="ms-header px-text-shadow mt-1 text-lg uppercase tracking-wider text-[var(--ui-text)] sm:text-xl"
          >
            Launch Run
          </h3>
          <p className="mt-1 font-mono text-[12.5px] leading-tight text-[var(--ui-text-dim)]">
            {isIncomplete
              ? 'Complete your operative loadout check before descending into the Crucible.'
              : 'Review your operational parameters and launch into the sector.'}
          </p>
        </div>

        {/* Section 1: Mode Select */}
        <div className="mt-3.5">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="font-mono text-[11.5px] font-bold uppercase tracking-wider text-[var(--ui-text-dim)]">
              1. Operation Mode
            </span>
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
                  aria-label={`${opt.title}: ${opt.subtitle}`}
                  onClick={() => setSelectedMode(opt.id)}
                  className={`ui-card flex w-full items-start gap-2.5 p-2.5 text-left transition-colors sm:p-3 ${
                    isSelected
                      ? 'ui-card-selected text-[var(--ui-text)]'
                      : 'text-[var(--ui-text-dim)] hover:border-[var(--ui-panel-edge)]'
                  }`}
                >
                  <div
                    className="ui-panel-inner mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center bg-[var(--ui-bg)]"
                    style={{
                      borderColor: isSelected ? 'var(--ui-accent)' : 'var(--ui-panel-edge)',
                    }}
                  >
                    <PixelIcon
                      name={opt.id === 'boss_lair' ? 'compass' : 'swords'}
                      className="h-3.5 w-3.5"
                      style={{ color: isSelected ? 'var(--ui-accent)' : 'var(--ui-text-dim)' }}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="ms-header text-[13px] font-bold uppercase tracking-wide text-[var(--ui-text)]">
                        {opt.title}
                      </span>
                      {opt.isDefault && (
                        <span
                          className="ui-tag shrink-0 px-1.5 py-0.2 font-mono text-[11px] font-bold uppercase tracking-wider"
                          style={{
                            borderColor: isSelected ? 'var(--ui-accent)' : 'var(--ui-panel-edge)',
                            color: isSelected ? 'var(--ui-accent)' : 'var(--ui-text-dim)',
                          }}
                        >
                          Default
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 font-mono text-[12px] leading-snug text-[var(--ui-text-dim)]">
                      {opt.subtitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Section 2: Loadout Readiness Checklist */}
        <div className="mt-3.5">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="font-mono text-[11.5px] font-bold uppercase tracking-wider text-[var(--ui-text-dim)]">
              2. Loadout Readiness
            </span>
            {isIncomplete && (
              <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--ui-warn)]">
                Action Required
              </span>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            {/* Weapon Checklist Item */}
            <div
              className="ui-panel-inner flex items-center justify-between gap-2 px-3 py-2"
              style={{
                borderColor: missingWeapon ? 'var(--ui-warn)' : 'var(--ui-panel-edge)',
                backgroundColor: missingWeapon ? 'var(--ui-warn-bg)' : undefined,
              }}
            >
              <div className="flex min-w-0 items-center gap-2">
                <PixelIcon
                  name={missingWeapon ? 'swords' : 'check'}
                  className="h-4 w-4 shrink-0"
                  style={{ color: missingWeapon ? 'var(--ui-warn)' : 'var(--ui-ok)' }}
                />
                <div className="min-w-0">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--ui-text-dim)]">
                    Starting Weapon
                  </div>
                  <div
                    className="truncate font-mono text-[13px] font-bold"
                    style={{ color: missingWeapon ? 'var(--ui-warn)' : 'var(--ui-text)' }}
                  >
                    {missingWeapon ? 'None Selected (Required)' : weaponName ?? 'Equipped'}
                  </div>
                </div>
              </div>

              {onGoToSelection && (
                <button
                  type="button"
                  onClick={() => onGoToSelection('weapon')}
                  className="ui-btn-secondary shrink-0 px-2.5 py-1 text-[11.5px] font-bold uppercase tracking-wider"
                  aria-label={missingWeapon ? 'Select Weapon' : 'Change Weapon'}
                >
                  {missingWeapon ? 'Select' : 'Change'}
                </button>
              )}
            </div>

            {/* Starting Perk Checklist Item */}
            {hasUnlockedPerks ? (
              <div
                className="ui-panel-inner flex items-center justify-between gap-2 px-3 py-2"
                style={{
                  borderColor: missingPerk ? 'var(--ui-warn)' : 'var(--ui-panel-edge)',
                  backgroundColor: missingPerk ? 'var(--ui-warn-bg)' : undefined,
                }}
              >
                <div className="flex min-w-0 items-center gap-2">
                  <PixelIcon
                    name={missingPerk ? 'sparkles' : 'check'}
                    className="h-4 w-4 shrink-0"
                    style={{ color: missingPerk ? 'var(--ui-warn)' : 'var(--ui-ok)' }}
                  />
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--ui-text-dim)]">
                      Starting Perk
                    </div>
                    <div
                      className="truncate font-mono text-[13px] font-bold"
                      style={{ color: missingPerk ? 'var(--ui-warn)' : 'var(--ui-text)' }}
                    >
                      {missingPerk
                        ? 'None Selected (Required)'
                        : selectedPerk
                        ? selectedPerk.name
                        : 'Equipped'}
                    </div>
                    {selectedPerk && (
                      <div className="truncate text-[11px] text-[var(--ui-text-dim)]">
                        {selectedPerk.summary}
                      </div>
                    )}
                  </div>
                </div>

                {onGoToSelection && (
                  <button
                    type="button"
                    onClick={() => onGoToSelection('gear')}
                    className="ui-btn-secondary shrink-0 px-2.5 py-1 text-[11.5px] font-bold uppercase tracking-wider"
                    aria-label={missingPerk ? 'Select Perk' : 'Change Perk'}
                  >
                    {missingPerk ? 'Select' : 'Change'}
                  </button>
                )}
              </div>
            ) : (
              <div className="ui-panel-inner flex items-center justify-between gap-2 px-3 py-2 opacity-80">
                <div className="flex min-w-0 items-center gap-2">
                  <PixelIcon name="sparkles" className="h-4 w-4 shrink-0 text-[var(--ui-text-dim)]" />
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--ui-text-dim)]">
                      Starting Perk
                    </div>
                    <div className="font-mono text-[12.5px] text-[var(--ui-text-dim)]">
                      None Unlocked (Optional)
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Consumables Item (if any equipped) */}
            {(activeConsumablesCount > 0 || loadoutCost > 0) && (
              <div className="ui-panel-inner flex items-center justify-between gap-2 px-3 py-2">
                <div className="flex min-w-0 items-center gap-2">
                  <PixelIcon name="package" className="h-4 w-4 shrink-0 text-[var(--ui-accent)]" />
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--ui-text-dim)]">
                      Mission Supply
                    </div>
                    <div className="flex items-center gap-2 font-mono text-[12.5px] font-bold text-[var(--ui-text)]">
                      <span>{activeConsumablesCount} active</span>
                      {loadoutCost > 0 && (
                        <span className="ui-tag inline-flex items-center gap-1 bg-[var(--ui-bg)] px-1.5 py-0.2 text-[11px] font-bold tabular-nums">
                          <PixelIcon name="gem" className="h-3 w-3" />
                          {loadoutCost} shards
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {onGoToSelection && (
                  <button
                    type="button"
                    onClick={() => onGoToSelection('supply')}
                    className="ui-btn-secondary shrink-0 px-2.5 py-1 text-[11.5px] font-bold uppercase tracking-wider"
                    aria-label="Edit Mission Supply"
                  >
                    Edit
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Section 3: Action Buttons */}
        <div className="mt-4 flex flex-col gap-2">
          {isIncomplete ? (
            <>
              <button
                ref={primaryActionRef}
                type="button"
                data-gamepad-initial="true"
                onClick={() => onGoToSelection?.(ctaTarget)}
                aria-label={ctaLabel}
                className="ms-header ui-btn inline-flex h-12 w-full items-center justify-center gap-2 px-5 text-[13px] font-bold uppercase tracking-wider"
              >
                <PixelIcon name={ctaIcon} className="h-4 w-4" />
                <span>{ctaLabel}</span>
                {gamepadConnected && (
                  <InputGlyph keyboard="↵" gamepad="A" gamepadConnected className="ml-0.5" />
                )}
              </button>
              <button
                type="button"
                data-modal-cancel="true"
                onClick={onCancel}
                aria-label="Cancel deploy"
                className="ms-header ui-btn-secondary inline-flex h-10 w-full items-center justify-center gap-1.5 px-4 text-[13px] font-bold uppercase tracking-wider"
              >
                <span>Cancel</span>
                {gamepadConnected && (
                  <InputGlyph keyboard="ESC" gamepad="B" gamepadConnected className="ml-0.5" />
                )}
              </button>
            </>
          ) : (
            <>
              <button
                ref={primaryActionRef}
                type="button"
                data-gamepad-initial="true"
                onClick={() => onConfirm(selectedMode)}
                aria-label={`Launch ${selectedMode === 'boss_lair' ? 'Exploration' : 'Gauntlet'}`}
                className="ms-header ui-btn inline-flex h-12 w-full items-center justify-center gap-2 px-5 text-[13px] font-bold uppercase tracking-wider"
              >
                <PixelIcon name="play" className="h-4 w-4" />
                <span>
                  Launch {selectedMode === 'boss_lair' ? 'Exploration' : 'Gauntlet'}
                </span>
                {loadoutCost > 0 && (
                  <span className="ui-tag ml-0.5 inline-flex items-center gap-1 bg-[var(--ui-bg)] px-1.5 py-0.5 font-mono text-[12.5px] font-bold tabular-nums text-[var(--ui-text)]">
                    <PixelIcon name="gem" className="h-3 w-3" />
                    {loadoutCost}
                  </span>
                )}
                {gamepadConnected && (
                  <InputGlyph keyboard="↵" gamepad="A" gamepadConnected className="ml-0.5" />
                )}
              </button>
              <button
                type="button"
                data-modal-cancel="true"
                onClick={onCancel}
                aria-label="Cancel deploy"
                className="ms-header ui-btn-secondary inline-flex h-10 w-full items-center justify-center gap-1.5 px-4 text-[13px] font-bold uppercase tracking-wider"
              >
                <span>Cancel</span>
                {gamepadConnected && (
                  <InputGlyph keyboard="ESC" gamepad="B" gamepadConnected className="ml-0.5" />
                )}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
