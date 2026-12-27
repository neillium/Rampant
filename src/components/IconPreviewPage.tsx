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
              HUD Pixel Icon Sheet (DEV ONLY)
            </h1>
            <p className="mt-1 text-xs text-[#94A3B8]">
              Arena bg #04070E · Outline #0B1020 · Integer scales 1×, 3×, 6× · Bright vs Cooling (~55%)
            </p>
          </div>
          <a
            href="/"
            className="px-btn border border-[#334155] bg-[#090E1A] px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-[#ECE6D4] hover:border-[#3FE0E0]"
          >
            Back to Game
          </a>
        </header>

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
