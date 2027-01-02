import { useEffect, useState, type CSSProperties } from 'react';
import type { LoadoutId, LoadoutSelection } from '../game/loadout';
import { InputGlyph } from './InputGlyph';
import { PixelIcon } from './PixelIcon';
import { SupplyConsumablesGrid } from './SupplyConsumablesGrid';

const TUNER_PORTRAIT_SRC = '/assets/aistudio/tuner_idle_front_1225f297.png';

export type TunerShopTabId = 'supplies';

interface TunerShopTabDef {
  id: TunerShopTabId;
  label: string;
}

const TUNER_SHOP_TABS: readonly TunerShopTabDef[] = [
  { id: 'supplies', label: 'Supplies' },
];

const TUNER_SCOPE_VARS: CSSProperties = {
  '--ui-accent': '#3fe0e0',
  '--ui-bg': '#070b14',
  '--ui-panel': 'rgba(8, 13, 24, 0.96)',
  '--ui-panel-soft': 'rgba(13, 20, 34, 0.92)',
  '--ui-panel-inset': '#070b14',
  '--ui-panel-edge': '#2c384e',
  '--ui-outline': '#2c384e',
  '--ui-text': '#ece6d4',
  '--ui-text-dim': '#a9b8d0',
  '--ui-locked-text': '#94a3b8',
} as CSSProperties;

interface TunerShopOverlayProps {
  bankedShards: number;
  selectedLoadout: LoadoutSelection;
  onToggleLoadout: (id: LoadoutId) => void;
  onClose: () => void;
  gamepadConnected?: boolean;
}

export function TunerShopOverlay({
  bankedShards,
  selectedLoadout,
  onToggleLoadout,
  onClose,
  gamepadConnected = false,
}: TunerShopOverlayProps) {
  const [activeTab, setActiveTab] = useState<TunerShopTabId>('supplies');

  useEffect(() => {
    if (TUNER_SHOP_TABS.length <= 1) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === '[') {
        e.preventDefault();
        const idx = TUNER_SHOP_TABS.findIndex((t) => t.id === activeTab);
        const next = (idx - 1 + TUNER_SHOP_TABS.length) % TUNER_SHOP_TABS.length;
        setActiveTab(TUNER_SHOP_TABS[next].id);
      } else if (e.key === ']') {
        e.preventDefault();
        const idx = TUNER_SHOP_TABS.findIndex((t) => t.id === activeTab);
        const next = (idx + 1) % TUNER_SHOP_TABS.length;
        setActiveTab(TUNER_SHOP_TABS[next].id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTab]);

  const activeCount = Object.values(selectedLoadout).filter(Boolean).length;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#04060c]/75 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="THE TUNER"
        style={TUNER_SCOPE_VARS}
        className="ui-panel flex w-full max-w-[780px] flex-col rounded-none border-2 border-[#C89D54] bg-[#070B14] shadow-[0_0_0_2px_#04060C,6px_6px_0_#04060C]"
      >
        {/* Header: Portrait + THE TUNER title + Tab bar + Shards + Close */}
        <header className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#2c384e] bg-[#0b1120] px-4 py-2.5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center border-2 border-[#4A3B24] bg-[#0D1422]">
              <img
                src={TUNER_PORTRAIT_SRC}
                alt="The Tuner"
                className="h-9 w-9 object-contain object-bottom"
                style={{ imageRendering: 'pixelated' }}
              />
            </div>
            <div className="flex flex-col">
              <h2 className="ms-header text-lg font-extrabold uppercase leading-none tracking-[0.14em] text-[#F2C97D]">
                THE TUNER
              </h2>
            </div>
          </div>

          <nav
            role="tablist"
            aria-label="Tuner menu sections"
            className="flex items-center gap-1.5"
          >
            {TUNER_SHOP_TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  id={`tuner-tab-${tab.id}`}
                  aria-selected={isActive}
                  aria-controls={`tuner-panel-${tab.id}`}
                  onClick={() => setActiveTab(tab.id)}
                  className={`ms-header ui-tab flex h-8 items-center gap-1.5 whitespace-nowrap px-3 text-[14px] font-bold uppercase leading-none tracking-wider ${
                    isActive ? 'ui-tab-active' : ''
                  }`}
                >
                  <span>{tab.label}</span>
                  {tab.id === 'supplies' && activeCount > 0 && (
                    <span
                      aria-label={`${activeCount} selected`}
                      className="inline-flex h-4 min-w-[16px] items-center justify-center border border-[#3fe0e0]/70 bg-[#070b14] px-1 font-mono text-[10px] font-bold tabular-nums text-[#3fe0e0]"
                    >
                      {activeCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5">
            <div
              className="flex h-8 items-center gap-1.5 border border-[#0B1020] bg-[#050811] px-2.5 font-mono text-[16px] font-bold leading-none tabular-nums text-[#f0b429]"
              aria-label={`Banked Shards: ${bankedShards}`}
            >
              <PixelIcon name="gem" className="h-4 w-4" style={{ color: '#f0b429' }} />
              <span>{bankedShards}</span>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close The Tuner menu"
              className="ms-header ui-btn-secondary flex h-8 items-center gap-2 border px-3 text-[14px] font-bold uppercase leading-none"
            >
              <span>Close</span>
              <InputGlyph
                keyboard="ESC"
                gamepad="B"
                gamepadConnected={gamepadConnected}
                className={gamepadConnected ? '' : 'text-[var(--ui-text-dim)]'}
              />
            </button>
          </div>
        </header>

        {/* Active Tab Content */}
        <div className="p-3 sm:p-4">
          {activeTab === 'supplies' && (
            <div
              id="tuner-panel-supplies"
              role="tabpanel"
              aria-labelledby="tuner-tab-supplies"
              className="flex flex-col gap-2.5"
            >
              <SupplyConsumablesGrid
                bankedShards={bankedShards}
                loadout={selectedLoadout}
                onToggle={(id) => onToggleLoadout(id)}
              />
              <p className="font-mono text-[12px] text-[var(--ui-text-dim)]">
                Selections are shared with the Tether Portal Loadout and charged only when you deploy.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
