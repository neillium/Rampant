import { useRef } from 'react';
import type { ClassId } from '../game/classes';
import type { FactionId } from '../game/factions';
import type { SavedRunSummary } from '../game/types';
import { InputGlyph } from './InputGlyph';
import { PixelIcon } from './PixelIcon';
import { TitleHubScene } from './TitleHubScene';

interface SimpleTitleScreenProps {
  factionId: FactionId;
  classId: ClassId;
  skinId?: string | null;
  savedRunSummary: SavedRunSummary | null;
  gamepadConnected?: boolean;
  onEnterHub: () => void;
  onOpenLaunchMenu: () => void;
  onOpenSettings: () => void;
}

export function SimpleTitleScreen({
  factionId,
  classId,
  skinId = null,
  savedRunSummary,
  gamepadConnected = false,
  onEnterHub,
  onOpenLaunchMenu,
  onOpenSettings,
}: SimpleTitleScreenProps) {
  const hubAnchorRef = useRef<HTMLDivElement | null>(null);

  return (
    <div className="safe-top safe-bottom absolute inset-0 z-30 flex flex-col items-center justify-center overflow-hidden bg-[var(--ui-bg)] px-5 font-mono text-[var(--ui-text)]">
      {/* Live backdrop */}
      <TitleHubScene
        factionId={factionId}
        classId={savedRunSummary?.classId ?? classId}
        skinId={skinId}
        anchorRef={hubAnchorRef}
        layoutKey={0}
      />
      <div
        ref={hubAnchorRef}
        aria-hidden="true"
        className="pointer-events-none fixed left-1/2 top-1/2 h-40 w-40 -translate-x-1/2 -translate-y-1/2 opacity-0"
      />

      <div className="relative z-10 flex w-full max-w-[360px] flex-col items-center text-center">
        {/* Existing RAMPANT logotype, font, glitch animation, and styling */}
        <h1 className="ms-header animate-title-glitch w-full px-1 text-[40px] leading-[1.12] tracking-widest uppercase text-[#ECE6D4] sm:text-[52px]">
          Rampant
        </h1>

        <div className="mt-8 flex w-full max-w-[272px] flex-col items-center gap-3">
          {/* Primary CTA: Enter the Hub */}
          <button
            type="button"
            onClick={onEnterHub}
            className="ms-header ui-btn relative flex h-13 w-full items-center justify-center gap-2.5 px-6 text-[16px] font-bold uppercase tracking-wider"
          >
            <PixelIcon name="play" className="h-4.5 w-4.5" />
            <span>Enter the Hub</span>
            <InputGlyph
              keyboard="↵"
              gamepad="A"
              gamepadConnected={gamepadConnected}
              className={`pointer-events-none absolute right-2.5 ${
                gamepadConnected ? '' : 'bg-[var(--ui-bg)] text-[var(--ui-text-dim)]'
              }`}
            />
          </button>

          {/* Secondary CTA: Launch Menu */}
          <button
            type="button"
            onClick={onOpenLaunchMenu}
            className="ms-header ui-btn-secondary flex h-10 w-full items-center justify-center gap-2 px-6 text-[14px] font-bold uppercase tracking-wider"
          >
            <span>Launch Menu</span>
          </button>

          {/* Settings */}
          <button
            type="button"
            onClick={onOpenSettings}
            className="ms-header ui-btn-secondary flex h-10 w-full items-center justify-center gap-2 px-6 text-[14px] font-bold uppercase tracking-wider"
          >
            <PixelIcon name="settings" className="h-4 w-4 text-[var(--ui-text-dim)]" />
            <span>Settings</span>
          </button>
        </div>
      </div>
    </div>
  );
}
