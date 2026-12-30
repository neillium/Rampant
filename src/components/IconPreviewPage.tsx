import type { FactionId } from '../game/factions';
import { getFactionCssVars } from '../game/theme';
import { WeaponId } from '../game/types';
import {
  AnchorBadgeGlyph,
  ChargePipGlyph,
  KineticPipGlyph,
  LockdownBadgeGlyph,
  MoltenPipGlyph,
  SLOT_ICON_COLORS,
  SlotIcon,
  type SlotIconKind,
} from './SlotIcon';
import { WeaponIcon } from './WeaponIcon';

const PREVIEW_FACTIONS: Array<{ id: FactionId; label: string; note: string }> = [
  { id: 'vanguard', label: 'The Menders (vanguard)', note: 'Cyan · Brass · Ivory' },
  { id: 'wardens', label: 'The Harvest (wardens)', note: 'Hazard Gold · Burnt Orange · Steel' },
  { id: 'brokers', label: 'The Chorus-Bound (brokers)', note: 'Magenta · Void Violet · Silver' },
];

const RARITY_SWATCHES = [
  { label: 'Gray', varColor: 'var(--ui-rarity-gray)', varBg: 'var(--ui-rarity-gray-bg)', varBorder: 'var(--ui-rarity-gray-border)' },
  { label: 'Green', varColor: 'var(--ui-rarity-green)', varBg: 'var(--ui-rarity-green-bg)', varBorder: 'var(--ui-rarity-green-border)' },
  { label: 'Blue', varColor: 'var(--ui-rarity-blue)', varBg: 'var(--ui-rarity-blue-bg)', varBorder: 'var(--ui-rarity-blue-border)' },
  { label: 'Purple', varColor: 'var(--ui-rarity-purple)', varBg: 'var(--ui-rarity-purple-bg)', varBorder: 'var(--ui-rarity-purple-border)' },
  { label: 'Exotic', varColor: 'var(--ui-rarity-exotic)', varBg: 'var(--ui-rarity-exotic-bg)', varBorder: 'var(--ui-rarity-exotic-border)' },
] as const;

const STATE_SWATCHES = [
  { label: 'accent', bg: 'var(--ui-accent)' },
  { label: 'ok', bg: 'var(--ui-ok)' },
  { label: 'warn', bg: 'var(--ui-warn)' },
  { label: 'info', bg: 'var(--ui-info)' },
  { label: 'locked', bg: 'var(--ui-locked)' },
  { label: 'danger (rose)', bg: 'var(--ui-danger)' },
] as const;

const SLOT_ICON_ROWS: Array<{
  kind: SlotIconKind;
  label: string;
  classKey: keyof typeof SLOT_ICON_COLORS;
}> = [
  { kind: 'ability-conduit', label: 'Ability · Conduit', classKey: 'conduit' },
  { kind: 'super-conduit', label: 'Super · Conduit', classKey: 'conduit' },
  { kind: 'dash-conduit', label: 'Dash · Conduit', classKey: 'conduit' },
  { kind: 'ability-firewall', label: 'Ability · Firewall', classKey: 'firewall' },
  { kind: 'super-firewall', label: 'Super · Firewall', classKey: 'firewall' },
  { kind: 'dash-firewall', label: 'Dash · Firewall', classKey: 'firewall' },
  { kind: 'ability-glitch', label: 'Ability · Glitch', classKey: 'glitch' },
  { kind: 'super-glitch', label: 'Super · Glitch', classKey: 'glitch' },
  { kind: 'dash-glitch', label: 'Dash · Glitch', classKey: 'glitch' },
];

const WEAPON_IDS: WeaponId[] = [
  'stormcaller',
  'ricochet',
  'stillpoint',
  'gravity',
  'lastlight',
  'overcharge',
  'vanguard_shotgun',
  'wardens_carbine',
  'brokers_revolver',
];

const SCALES = [1, 3, 6] as const;

export function IconPreviewPage() {
  return (
    <main className="h-dvh w-screen overflow-y-auto bg-[#04070E] p-6 font-mono text-[#ECE6D4]">
      <div className="mx-auto max-w-5xl space-y-8">
        <header className="flex items-center justify-between border-b-2 border-[#1E293B] pb-3">
          <div>
            <h1 className="ms-header text-xl tracking-wider text-[#ECE6D4]">
              Pixel UI Kit &amp; HUD Icon Sheet (DEV ONLY)
            </h1>
            <p className="mt-1 text-xs text-[#94A3B8]">
              Arena bg #04070E · Outline #0B1020 · Tab across buttons to test real :focus-visible frame
            </p>
          </div>
          <a
            href="/"
            className="ui-btn-secondary px-3 py-1.5 text-xs font-bold uppercase tracking-wider"
          >
            Back to Game
          </a>
        </header>

        {/* Unified Pixel UI Kit — Tokens & Rarity */}
        <section className="space-y-4">
          <h2 className="ms-header text-sm uppercase tracking-wider text-[#3FE0E0]">
            Unified Pixel UI Kit — Semantic Tokens &amp; Rarity
          </h2>
          <div className="ui-panel space-y-4 p-4">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-6">
              {STATE_SWATCHES.map((swatch) => (
                <div key={swatch.label} className="ui-panel-inner p-2">
                  <div
                    className="mb-2 h-6 w-full border-2 border-[#0B1020]"
                    style={{ backgroundColor: swatch.bg }}
                  />
                  <div className="text-xs font-bold uppercase tracking-wide">{swatch.label}</div>
                </div>
              ))}
            </div>
            <hr className="ui-divider" />
            <div className="flex flex-wrap items-center gap-2">
              {RARITY_SWATCHES.map((r) => (
                <span
                  key={r.label}
                  className="ui-tag px-2.5 py-1 text-xs font-bold uppercase tracking-wider"
                  style={{
                    color: r.varColor,
                    backgroundColor: r.varBg,
                    borderColor: r.varBorder,
                  }}
                >
                  {r.label}
                </span>
              ))}
              <span className="ml-auto flex items-center gap-2 text-xs text-[var(--ui-text-dim)]">
                Keycaps:
                <span className="ui-keycap px-2 py-0.5 text-xs font-bold">E</span>
                <span className="ui-keycap px-2 py-0.5 text-xs font-bold">SPACE</span>
                <span className="ui-keycap px-2 py-0.5 text-xs font-bold">A</span>
              </span>
            </div>
          </div>
        </section>

        {/* Unified Pixel UI Kit — All 3 Faction Themes */}
        <section className="space-y-5">
          <h2 className="ms-header text-sm uppercase tracking-wider text-[#3FE0E0]">
            All ui-* Classes &amp; States × 3 Faction Themes
          </h2>
          {PREVIEW_FACTIONS.map((faction) => (
            <div
              key={faction.id}
              style={getFactionCssVars(faction.id)}
              className="ui-panel space-y-4 p-4"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="ms-header text-sm uppercase tracking-wider text-[var(--ui-accent)]">
                  {faction.label}
                </h3>
                <span className="text-xs text-[var(--ui-text-dim)]">{faction.note}</span>
              </div>

              <hr className="ui-divider" />

              {/* Buttons: Primary, Secondary, Danger */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="w-28 text-xs uppercase text-[var(--ui-text-dim)]">.ui-btn</span>
                  <button type="button" className="ui-btn px-3 py-1.5 text-xs font-bold uppercase">
                    Default
                  </button>
                  <button
                    type="button"
                    data-preview-state="hover"
                    className="ui-btn px-3 py-1.5 text-xs font-bold uppercase"
                  >
                    Hover
                  </button>
                  <button
                    type="button"
                    data-preview-state="pressed"
                    className="ui-btn px-3 py-1.5 text-xs font-bold uppercase"
                  >
                    Pressed
                  </button>
                  <button
                    type="button"
                    data-preview-state="focus"
                    className="ui-btn px-3 py-1.5 text-xs font-bold uppercase"
                  >
                    Focus
                  </button>
                  <button
                    type="button"
                    disabled
                    className="ui-btn px-3 py-1.5 text-xs font-bold uppercase"
                  >
                    Disabled
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <span className="w-28 text-xs uppercase text-[var(--ui-text-dim)]">.ui-btn-sec</span>
                  <button
                    type="button"
                    className="ui-btn-secondary px-3 py-1.5 text-xs font-bold uppercase"
                  >
                    Default
                  </button>
                  <button
                    type="button"
                    data-preview-state="hover"
                    className="ui-btn-secondary px-3 py-1.5 text-xs font-bold uppercase"
                  >
                    Hover
                  </button>
                  <button
                    type="button"
                    data-preview-state="pressed"
                    className="ui-btn-secondary px-3 py-1.5 text-xs font-bold uppercase"
                  >
                    Pressed
                  </button>
                  <button
                    type="button"
                    data-preview-state="focus"
                    className="ui-btn-secondary px-3 py-1.5 text-xs font-bold uppercase"
                  >
                    Focus
                  </button>
                  <button
                    type="button"
                    disabled
                    className="ui-btn-secondary px-3 py-1.5 text-xs font-bold uppercase"
                  >
                    Disabled
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <span className="w-28 text-xs uppercase text-[var(--ui-text-dim)]">.ui-btn-danger</span>
                  <button
                    type="button"
                    className="ui-btn-danger px-3 py-1.5 text-xs font-bold uppercase"
                  >
                    Default
                  </button>
                  <button
                    type="button"
                    data-preview-state="hover"
                    className="ui-btn-danger px-3 py-1.5 text-xs font-bold uppercase"
                  >
                    Hover
                  </button>
                  <button
                    type="button"
                    data-preview-state="pressed"
                    className="ui-btn-danger px-3 py-1.5 text-xs font-bold uppercase"
                  >
                    Pressed
                  </button>
                  <button
                    type="button"
                    data-preview-state="focus"
                    className="ui-btn-danger px-3 py-1.5 text-xs font-bold uppercase"
                  >
                    Focus
                  </button>
                  <button
                    type="button"
                    disabled
                    className="ui-btn-danger px-3 py-1.5 text-xs font-bold uppercase"
                  >
                    Disabled
                  </button>
                </div>
              </div>

              {/* Tabs */}
              <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label={`${faction.label} tabs`}>
                <span className="w-28 text-xs uppercase text-[var(--ui-text-dim)]">.ui-tab</span>
                <button type="button" role="tab" aria-selected="true" className="ui-tab ui-tab-active px-3 py-1.5 text-xs font-bold uppercase">
                  Active
                </button>
                <button type="button" role="tab" aria-selected="false" className="ui-tab px-3 py-1.5 text-xs font-bold uppercase">
                  Idle
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected="false"
                  data-preview-state="hover"
                  className="ui-tab px-3 py-1.5 text-xs font-bold uppercase"
                >
                  Hover
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected="false"
                  data-preview-state="focus"
                  className="ui-tab px-3 py-1.5 text-xs font-bold uppercase"
                >
                  Focus
                </button>
                <button type="button" role="tab" aria-selected="false" disabled className="ui-tab px-3 py-1.5 text-xs font-bold uppercase">
                  Locked
                </button>
              </div>

              {/* Selectable Cards */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                <button type="button" className="ui-card p-3 text-left">
                  <div className="text-xs font-bold uppercase">Card Default</div>
                  <div className="mt-1 text-xs text-[var(--ui-text-dim)]">.ui-card</div>
                </button>
                <button type="button" data-preview-state="hover" className="ui-card p-3 text-left">
                  <div className="text-xs font-bold uppercase">Card Hover</div>
                  <div className="mt-1 text-xs text-[var(--ui-text-dim)]">Brighter outline</div>
                </button>
                <button
                  type="button"
                  aria-selected="true"
                  className="ui-card ui-card-selected p-3 text-left"
                >
                  <div className="text-xs font-bold uppercase text-[var(--ui-accent)]">Selected</div>
                  <div className="mt-1 text-xs text-[var(--ui-text-dim)]">.ui-card-selected</div>
                </button>
                <button type="button" data-preview-state="focus" className="ui-card p-3 text-left">
                  <div className="text-xs font-bold uppercase">Focus Frame</div>
                  <div className="mt-1 text-xs text-[var(--ui-text-dim)]">:focus-visible</div>
                </button>
                <button type="button" disabled className="ui-card p-3 text-left">
                  <div className="text-xs font-bold uppercase">Locked</div>
                  <div className="mt-1 text-xs">disabled</div>
                </button>
              </div>

              {/* Panel Inner, Tags, Bars, Modal Backdrop */}
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div className="ui-panel-inner space-y-3 p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="ui-tag px-2 py-0.5 text-xs font-bold uppercase">Default Tag</span>
                    <span
                      className="ui-tag px-2 py-0.5 text-xs font-bold uppercase"
                      style={{ color: 'var(--ui-ok)', backgroundColor: 'var(--ui-ok-bg)', borderColor: 'var(--ui-ok)' }}
                    >
                      OK
                    </span>
                    <span
                      className="ui-tag px-2 py-0.5 text-xs font-bold uppercase"
                      style={{ color: 'var(--ui-warn)', backgroundColor: 'var(--ui-warn-bg)', borderColor: 'var(--ui-warn)' }}
                    >
                      Warn
                    </span>
                    <span
                      className="ui-tag px-2 py-0.5 text-xs font-bold uppercase"
                      style={{ color: 'var(--ui-info)', backgroundColor: 'var(--ui-info-bg)', borderColor: 'var(--ui-info)' }}
                    >
                      Info
                    </span>
                  </div>
                  <div className="space-y-2">
                    <div className="text-xs text-[var(--ui-text-dim)]">
                      .ui-bar &gt; .ui-bar-fill (hard 2px bevel + notches)
                    </div>
                    <div className="ui-bar h-4 w-full">
                      <div className="ui-bar-fill h-full w-3/4 bg-[var(--ui-accent)]" />
                    </div>
                    <div className="px-bar h-3 w-full bg-[var(--ui-panel-inset)]">
                      <div className="px-bar-fill h-full w-1/2 bg-[var(--ui-ok)]" />
                    </div>
                  </div>
                </div>

                {/* Inline Modal Backdrop preview */}
                <div className="ui-modal-backdrop flex items-center justify-center border-2 border-[#0B1020] p-4">
                  <div className="ui-panel w-full max-w-xs space-y-2 p-3">
                    <div className="ms-header text-xs uppercase text-[var(--ui-accent)]">
                      Modal Backdrop Preview
                    </div>
                    <p className="text-xs text-[var(--ui-text-dim)]">
                      .ui-modal-backdrop uses hard scanline scrim with zero blur.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </section>

        <hr className="ui-divider" />

        {/* 9 Slot Icons */}
        <section>
          <h2 className="ms-header mb-3 text-sm uppercase tracking-wider text-[#3FE0E0]">
            Slot Icons (16×16) — Ready vs Cooling
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {SLOT_ICON_ROWS.map((row) => {
              const palette = SLOT_ICON_COLORS[row.classKey];
              return (
                <div
                  key={row.kind}
                  className="border border-[#1E293B] bg-[#04070E] p-3"
                >
                  <div className="mb-2 text-xs font-bold text-[#ECE6D4]">{row.label}</div>
                  <div className="space-y-2">
                    {(['ready', 'cooling'] as const).map((state) => (
                      <div key={state} className="flex items-center gap-3">
                        <span className="w-12 text-[10px] uppercase text-[#94A3B8]">{state}</span>
                        {SCALES.map((scale) => (
                          <div
                            key={scale}
                            className="flex flex-col items-center gap-1"
                            title={`${row.kind} ${state} ${scale}x`}
                          >
                            <div className="border border-[#1E293B]/60 bg-[#04070E] p-1">
                              <SlotIcon
                                kind={row.kind}
                                color={palette[state]}
                                className=""
                                style={{ width: 16 * scale, height: 16 * scale }}
                              />
                            </div>
                            <span className="text-[9px] text-[#64748B]">{scale}×</span>
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 9 Weapon Icons */}
        <section>
          <h2 className="ms-header mb-3 text-sm uppercase tracking-wider text-[#F59E0B]">
            Weapon Icons (16×16, Baked 1px #0B1020 Outline)
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {WEAPON_IDS.map((weaponId) => (
              <div
                key={weaponId}
                className="border border-[#1E293B] bg-[#04070E] p-3"
              >
                <div className="mb-2 text-xs font-bold text-[#ECE6D4]">{weaponId}</div>
                <div className="space-y-2">
                  {[
                    { state: 'ready', color: '#ECE6D4' },
                    { state: 'cooling', color: '#7D7A70' },
                  ].map((item) => (
                    <div key={item.state} className="flex items-center gap-3">
                      <span className="w-12 text-[10px] uppercase text-[#94A3B8]">{item.state}</span>
                      {SCALES.map((scale) => (
                        <div key={scale} className="flex flex-col items-center gap-1">
                          <div className="border border-[#1E293B]/60 bg-[#04070E] p-1">
                            <span
                              className="inline-flex"
                              style={{ width: 16 * scale, height: 16 * scale }}
                            >
                              <WeaponIcon
                                weaponId={weaponId}
                                color={item.color}
                                className="h-full w-full"
                              />
                            </span>
                          </div>
                          <span className="text-[9px] text-[#64748B]">{scale}×</span>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Pips & 5x5 Badges */}
        <section>
          <h2 className="ms-header mb-3 text-sm uppercase tracking-wider text-[#FF4FD8]">
            Pips &amp; 5×5 Rim Badges — Filled &amp; Empty
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {/* Charge Pip */}
            <div className="border border-[#1E293B] bg-[#04070E] p-3">
              <div className="mb-2 text-xs font-bold">charge-pip (8×8)</div>
              <div className="space-y-2">
                {(['conduit', 'firewall', 'glitch'] as const).map((cid) => (
                  <div key={cid} className="flex items-center gap-3">
                    <span className="w-16 text-[10px] uppercase text-[#94A3B8]">{cid}</span>
                    {SCALES.map((scale) => (
                      <div key={scale} className="flex items-center gap-1">
                        <span style={{ width: 8 * scale, height: 8 * scale }} className="inline-flex">
                          <ChargePipGlyph
                            filled
                            color={SLOT_ICON_COLORS[cid].ready}
                            className="h-full w-full"
                          />
                        </span>
                        <span style={{ width: 8 * scale, height: 8 * scale }} className="inline-flex">
                          <ChargePipGlyph
                            filled={false}
                            color={SLOT_ICON_COLORS[cid].ready}
                            className="h-full w-full"
                          />
                        </span>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>

            {/* Kinetic Pip */}
            <div className="border border-[#1E293B] bg-[#04070E] p-3">
              <div className="mb-2 text-xs font-bold">kinetic-pip (6×10)</div>
              <div className="space-y-2">
                {[
                  { label: 'filled', filled: true, full: false },
                  { label: 'full', filled: true, full: true },
                  { label: 'empty', filled: false, full: false },
                ].map((row) => (
                  <div key={row.label} className="flex items-center gap-3">
                    <span className="w-14 text-[10px] uppercase text-[#94A3B8]">{row.label}</span>
                    {SCALES.map((scale) => (
                      <span
                        key={scale}
                        style={{ width: 6 * scale, height: 10 * scale }}
                        className="inline-flex"
                      >
                        <KineticPipGlyph
                          filled={row.filled}
                          full={row.full}
                          className="h-full w-full"
                        />
                      </span>
                    ))}
                  </div>
                ))}
              </div>
            </div>

            {/* Molten Pip + 5x5 Rim Badges */}
            <div className="border border-[#1E293B] bg-[#04070E] p-3">
              <div className="mb-2 text-xs font-bold">molten-pip (8×10) &amp; Badges (5×5)</div>
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <span className="w-16 text-[10px] uppercase text-[#94A3B8]">molten</span>
                  {SCALES.map((scale) => (
                    <div key={scale} className="flex items-center gap-1">
                      <span style={{ width: 8 * scale, height: 10 * scale }} className="inline-flex">
                        <MoltenPipGlyph filled className="h-full w-full" />
                      </span>
                      <span style={{ width: 8 * scale, height: 10 * scale }} className="inline-flex">
                        <MoltenPipGlyph filled={false} className="h-full w-full" />
                      </span>
                    </div>
                  ))}
                </div>
                <div className="flex items-center gap-3">
                  <span className="w-16 text-[10px] uppercase text-[#94A3B8]">anchor</span>
                  {SCALES.map((scale) => (
                    <span
                      key={scale}
                      style={{ width: 5 * scale, height: 5 * scale }}
                      className="inline-flex"
                    >
                      <AnchorBadgeGlyph className="h-full w-full" />
                    </span>
                  ))}
                </div>
                <div className="flex items-center gap-3">
                  <span className="w-16 text-[10px] uppercase text-[#94A3B8]">lockdown</span>
                  {SCALES.map((scale) => (
                    <span
                      key={scale}
                      style={{ width: 5 * scale, height: 5 * scale }}
                      className="inline-flex"
                    >
                      <LockdownBadgeGlyph className="h-full w-full" />
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
