import { PixelIcon } from './PixelIcon';

interface HubOverlayProps {
  bankedShards: number;
  onOpenSettings: () => void;
}

/**
 * Minimal Hub overlay: ONLY the top-right currency (shards) display matching HudBar
 * and a small settings button. Minimap is rendered on the canvas in the top-right corner.
 */
export function HubOverlay({ bankedShards, onOpenSettings }: HubOverlayProps) {
  return (
    <header className="pointer-events-none absolute top-0 left-0 right-0 z-20 flex items-center justify-end px-4 pt-1.5 pb-0.5">
      <div className="pointer-events-auto flex shrink-0 items-center gap-2 pt-0.5 pb-1">
        <div
          aria-label={`${bankedShards} banked shards`}
          className="flex items-center gap-1.5 font-mono text-[13.5px] font-bold tabular-nums text-[#E0FCFF]"
        >
          <PixelIcon name="gem" className="h-3.5 w-3.5" />
          <span>{bankedShards}</span>
        </div>

        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Open settings"
          className="px-btn flex h-8 w-8 items-center justify-center rounded-none border bg-[#060910] text-slate-200 transition hover:brightness-125 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--fx-primary)]"
          style={{ borderColor: 'var(--fx-border)' }}
        >
          <PixelIcon name="settings" className="h-3.5 w-3.5" />
        </button>
      </div>
    </header>
  );
}
