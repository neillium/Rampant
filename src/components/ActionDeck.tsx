import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  getDefaultWeaponTier,
  getPerkTierMeta,
  getTierProgressView,
  type PerkTier,
  rarityToPerkTier,
} from '../game/perkLevels';
import { getActiveSynergies, type SynergyDef } from '../game/synergies';
import { HudSnapshot } from '../game/types';
import { InputGlyph, type GamepadButtonId } from './InputGlyph';
import { PixelIcon } from './PixelIcon';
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

interface ActionDeckProps {
  hud: HudSnapshot;
  onDash: () => void;
  onSuper?: () => void;
  onAbility?: () => void;
  onHeightChange?: (heightPx: number) => void;
}

const SLOT_SIZE = 64;
const SLOT_INNER_HEIGHT = 60; // 64px slot minus 2px top + 2px bottom border
const SUPER_INNER_CHARGING = 62; // 64px minus 1px top + 1px bottom border
const FILL_STEP_PX = 4; // 2 art pixels at 2x integer scale

function quantizeFillPx(pct: number, ready: boolean, innerH = SLOT_INNER_HEIGHT): number {
  if (ready) return innerH;
  if (pct <= 0) return 0;
  const steps = Math.floor(innerH / FILL_STEP_PX);
  return Math.min(innerH, Math.floor((pct / 100) * steps) * FILL_STEP_PX);
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReduced(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return reduced;
}

function SynergyTooltip({ synergies }: { synergies: SynergyDef[] }) {
  if (synergies.length === 0) return null;
  return (
    <div
      role="tooltip"
      className="pointer-events-none invisible absolute bottom-full left-1/2 z-40 mb-3 w-56 -translate-x-1/2 rounded-none border-2 bg-[#060910] px-2.5 py-2 text-left font-mono shadow-[2px_2px_0_#0B1020] group-hover:visible group-hover:animate-hud-step-reveal group-focus-within:visible group-focus-within:animate-hud-step-reveal"
      style={{ borderColor: synergies[0].color }}
    >
      <div className="space-y-1.5">
        {synergies.map((syn) => (
          <div key={syn.id}>
            <div
              className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider"
              style={{ color: syn.color }}
            >
              <PixelIcon name="sparkles" className="h-3 w-3 shrink-0" />
              <span>{syn.name}</span>
            </div>
            <div className="mt-0.5 text-[11px] leading-snug text-[#ECE6D4]">
              {syn.toast}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Keycap({
  keyboard,
  gamepad,
  gamepadConnected,
  inverted = false,
}: {
  keyboard: string;
  gamepad: GamepadButtonId;
  gamepadConnected?: boolean;
  inverted?: boolean;
}) {
  return (
    <InputGlyph
      keyboard={keyboard}
      gamepad={gamepad}
      gamepadConnected={gamepadConnected}
      size="xs"
      inverted={inverted}
      className="pointer-events-none absolute top-[3px] left-[3px] z-20"
    />
  );
}

/**
 * Bounded 640x276 pixel-style Super-Ready glow (320x138 grid rendered at 2x integer scale).
 * Pure stepped concentric bands with Bayer/checkerboard ordered-dither SVG patterns.
 * No gradients, no blur, no box-shadow glow. Brightest band capped at 35% opacity.
 */
function SuperReadyPixelGlow({
  color,
  strong,
  reducedMotion,
}: {
  color: string;
  strong: boolean;
  reducedMotion: boolean;
}) {
  const showStrong = strong && !reducedMotion;
  const glowAnimClass = showStrong
    ? 'animate-super-glow-strong'
    : !reducedMotion
    ? 'animate-super-glow-soft'
    : '';
  const patternIdPrefix = `sr-dither-${color.replace('#', '')}`;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute bottom-0 left-1/2 z-10 h-[276px] w-[640px] max-w-[96vw] -translate-x-1/2 overflow-hidden select-none ${glowAnimClass}`}
    >
      <svg
        width="640"
        height="276"
        viewBox="0 0 320 138"
        shapeRendering="crispEdges"
        className="px-pixelated absolute bottom-0 left-1/2 block h-[276px] w-[640px] max-w-none -translate-x-1/2"
        style={{ imageRendering: 'pixelated' }}
      >
        <defs>
          {/* 75% Bayer-style dither (innermost band) */}
          <pattern id={`${patternIdPrefix}-75`} width="2" height="2" patternUnits="userSpaceOnUse">
            <rect x="0" y="0" width="2" height="1" fill={color} />
            <rect x="0" y="1" width="1" height="1" fill={color} />
          </pattern>
          {/* 50% checkerboard dither */}
          <pattern id={`${patternIdPrefix}-50`} width="2" height="2" patternUnits="userSpaceOnUse">
            <rect x="0" y="0" width="1" height="1" fill={color} />
            <rect x="1" y="1" width="1" height="1" fill={color} />
          </pattern>
          {/* 25% Bayer dither */}
          <pattern id={`${patternIdPrefix}-25`} width="2" height="2" patternUnits="userSpaceOnUse">
            <rect x="0" y="0" width="1" height="1" fill={color} />
          </pattern>
          {/* 12.5% sparse ordered dither */}
          <pattern id={`${patternIdPrefix}-12`} width="4" height="2" patternUnits="userSpaceOnUse">
            <rect x="0" y="0" width="1" height="1" fill={color} />
            <rect x="2" y="1" width="1" height="1" fill={color} />
          </pattern>
          {/* 6.25% outermost scattered pixel dither */}
          <pattern id={`${patternIdPrefix}-06`} width="4" height="4" patternUnits="userSpaceOnUse">
            <rect x="1" y="0" width="1" height="1" fill={color} />
          </pattern>
        </defs>

        {/* Outer bands 5 & 4: lit only during the 2-second strong reveal phase */}
        {showStrong && (
          <>
            <ellipse cx="160" cy="138" rx="156" ry="132" fill={`url(#${patternIdPrefix}-06)`} opacity="0.24" />
            <ellipse cx="160" cy="138" rx="136" ry="114" fill={`url(#${patternIdPrefix}-12)`} opacity="0.28" />
          </>
        )}

        {/* Inner steady bands 3, 2, 1 (sit cleanly above the ~114px cluster; capped <= 0.35) */}
        <ellipse
          cx="160"
          cy="138"
          rx="116"
          ry="98"
          fill={`url(#${patternIdPrefix}-25)`}
          opacity={showStrong ? 0.30 : 0.24}
        />
        <ellipse
          cx="160"
          cy="138"
          rx="92"
          ry="78"
          fill={`url(#${patternIdPrefix}-50)`}
          opacity={showStrong ? 0.33 : 0.28}
        />
        <ellipse
          cx="160"
          cy="138"
          rx="68"
          ry="60"
          fill={`url(#${patternIdPrefix}-75)`}
          opacity={showStrong ? 0.35 : 0.32}
        />
      </svg>
    </div>
  );
}

/**
 * One-shot 4-step pixel charged burst (0.4s total, expanding ring + 6 upward sparkle pixels).
 * Hard pixels only — no blur, no soft glow, never loops.
 */
function SuperChargedBurst({ step, color }: { step: number; color: string }) {
  // Coordinates centered inside a 108x108 viewBox (3x? No: 1px = 1 CSS px crisp rects around 64x64 slot)
  // Using 54x54 integer grid rendered at 108x108px (exact 2x integer scale = 2px game pixels!)
  const ringInsets = [10, 6, 3, 0];
  const inset = ringInsets[Math.min(3, step)];
  const span = 54 - inset * 2;
  const max = 54 - inset - 1;

  // 6 sparkle pixels stepping cleanly upward across frames 0..3
  const sparkles: Array<[x: number, y: number, hi: boolean]> = [
    [12, 10 - step * 2, true],
    [40, 12 - step * 3, false],
    [22, 6 - step * 2, step % 2 === 0],
    [32, 8 - step * 2, true],
    [8, 22 - step * 3, false],
    [44, 20 - step * 2, step % 2 === 1],
  ];

  return (
    <svg
      aria-hidden="true"
      width="108"
      height="108"
      viewBox="0 0 54 54"
      shapeRendering="crispEdges"
      className="px-pixelated pointer-events-none absolute top-1/2 left-1/2 z-30 h-[108px] w-[108px] -translate-x-1/2 -translate-y-1/2"
      style={{ imageRendering: 'pixelated' }}
    >
      {/* Stepped expanding ring */}
      {step < 2 ? (
        <>
          <rect x={inset} y={inset} width={span} height="1" fill={step === 0 ? '#ECE6D4' : color} />
          <rect x={inset} y={max} width={span} height="1" fill={step === 0 ? '#ECE6D4' : color} />
          <rect x={inset} y={inset} width="1" height={span} fill={color} />
          <rect x={max} y={inset} width="1" height={span} fill={color} />
          {/* Bright corner pixels */}
          <rect x={inset} y={inset} width="2" height="2" fill="#ECE6D4" />
          <rect x={max - 1} y={inset} width="2" height="2" fill="#ECE6D4" />
          <rect x={inset} y={max - 1} width="2" height="2" fill="#ECE6D4" />
          <rect x={max - 1} y={max - 1} width="2" height="2" fill="#ECE6D4" />
        </>
      ) : (
        <>
          {/* Dashed outer ring frames 2 & 3 */}
          <rect x={inset} y={inset} width="4" height="1" fill={color} />
          <rect x={25} y={inset} width="4" height="1" fill="#ECE6D4" />
          <rect x={max - 3} y={inset} width="4" height="1" fill={color} />
          <rect x={inset} y={max} width="4" height="1" fill={color} />
          <rect x={25} y={max} width="4" height="1" fill="#ECE6D4" />
          <rect x={max - 3} y={max} width="4" height="1" fill={color} />
          <rect x={inset} y={inset} width="1" height="4" fill={color} />
          <rect x={inset} y={25} width="1" height="4" fill="#ECE6D4" />
          <rect x={inset} y={max - 3} width="1" height="4" fill={color} />
          <rect x={max} y={inset} width="1" height="4" fill={color} />
          <rect x={max} y={25} width="1" height="4" fill="#ECE6D4" />
          <rect x={max} y={max - 3} width="1" height="4" fill={color} />
        </>
      )}

      {/* 6 upward-drifting pixel sparkles */}
      {sparkles.map(([sx, sy, hi], idx) =>
        sy >= 0 ? (
          <g key={idx}>
            <rect
              x={sx}
              y={sy}
              width={step < 2 ? 2 : 1}
              height={step < 2 ? 2 : 1}
              fill={hi ? '#ECE6D4' : color}
            />
          </g>
        ) : null
      )}
    </svg>
  );
}

/**
 * Crisp 6x7 pixel amber droplet badge for Firewall molten ammo on the weapon chip corner.
 * Baked 1px #0B1020 outline, amber #F59E0B fill, #FDE68A highlight pixel.
 */
function MoltenDropletBadge() {
  return (
    <svg
      width="8"
      height="9"
      viewBox="0 0 8 9"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className="px-pixelated pointer-events-none block h-[9px] w-[8px]"
      style={{ imageRendering: 'pixelated' }}
    >
      {/* Baked 1px #0B1020 outline */}
      <rect x="3" y="0" width="2" height="1" fill="#0B1020" />
      <rect x="2" y="1" width="4" height="1" fill="#0B1020" />
      <rect x="1" y="2" width="6" height="2" fill="#0B1020" />
      <rect x="0" y="4" width="8" height="3" fill="#0B1020" />
      <rect x="1" y="7" width="6" height="1" fill="#0B1020" />
      <rect x="2" y="8" width="4" height="1" fill="#0B1020" />
      {/* Amber droplet body */}
      <rect x="3" y="1" width="2" height="1" fill="#F59E0B" />
      <rect x="2" y="2" width="4" height="2" fill="#F59E0B" />
      <rect x="1" y="4" width="6" height="3" fill="#F59E0B" />
      <rect x="2" y="7" width="4" height="1" fill="#F59E0B" />
      {/* Highlight */}
      <rect x="2" y="4" width="1" height="2" fill="#FDE68A" />
      <rect x="3" y="5" width="1" height="1" fill="#FDE68A" />
      <rect x="3" y="3" width="1" height="1" fill="#FDE68A" />
    </svg>
  );
}

/**
 * 1px dithered (alternating-pixel) amber inner frame for the weapon chip interior (26x24 above the 2px XP bar).
 * Uses currentColor so CSS steps(1) animation pulses between #F59E0B and #FDE68A at <=2 steps/sec.
 * Static #F59E0B under prefers-reduced-motion: reduce.
 */
function MoltenInnerDitherFrame({
  showBottomBar,
  reducedMotion,
}: {
  showBottomBar: boolean;
  reducedMotion: boolean;
}) {
  const h = showBottomBar ? 24 : 26;
  const pixels: Array<[number, number]> = [];
  for (let x = 0; x < 26; x += 2) {
    pixels.push([x, 0]);
    if (x + 1 < 26) pixels.push([x + 1, h - 1]);
  }
  for (let y = 2; y < h - 1; y += 2) {
    pixels.push([0, y]);
    if (y + 1 < h) pixels.push([25, y + 1]);
  }

  return (
    <svg
      width="26"
      height={h}
      viewBox={`0 0 26 ${h}`}
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={`px-pixelated pointer-events-none absolute top-0 left-0 z-10 block w-[26px] ${
        reducedMotion ? '' : 'animate-molten-chip-pulse'
      }`}
      style={{ height: `${h}px`, color: '#F59E0B', imageRendering: 'pixelated' }}
    >
      {pixels.map(([x, y], i) => (
        <rect key={i} x={x} y={y} width="1" height="1" fill="currentColor" />
      ))}
    </svg>
  );
}

/**
 * Compact 26x2 pixel-grid XP bar for the bottom of the weapon chip:
 * - solid: banked progress toward next tier
 * - hatched 2x2 ordered dither: this run's unbanked weapon XP
 * - small pixel chevron at right end when banked + unbanked would pass next tier
 */
function WeaponChipXpBar({
  bankedPct,
  runXp,
  xpRequired,
  bankedCurrentXp,
  solidColor,
  hatchColor,
}: {
  bankedPct: number;
  runXp: number;
  xpRequired: number;
  bankedCurrentXp: number;
  solidColor: string;
  hatchColor: string;
}) {
  const barW = 26;
  const wouldPass = bankedCurrentXp + runXp >= xpRequired;
  const bankedPx = Math.max(0, Math.min(barW, Math.round((bankedPct / 100) * barW)));
  const rawRunPx = runXp > 0 ? Math.max(1, Math.round((runXp / xpRequired) * barW)) : 0;
  const hatchedPx = Math.max(0, Math.min(barW - bankedPx, rawRunPx));

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute right-0 bottom-0 left-0 z-20 h-[2px] w-[26px] bg-[#0B1020]"
    >
      <svg
        width="26"
        height="2"
        viewBox="0 0 26 2"
        shapeRendering="crispEdges"
        className="px-pixelated block h-[2px] w-[26px]"
        style={{ imageRendering: 'pixelated' }}
      >
        <defs>
          <pattern
            id="weapon-chip-xp-hatch"
            width="2"
            height="2"
            patternUnits="userSpaceOnUse"
          >
            <rect x="0" y="0" width="1" height="1" fill={hatchColor} />
            <rect x="1" y="1" width="1" height="1" fill={hatchColor} />
          </pattern>
        </defs>
        <rect x="0" y="0" width="26" height="2" fill="#0B1020" />
        {bankedPx > 0 && (
          <rect x="0" y="0" width={bankedPx} height="2" fill={solidColor} />
        )}
        {hatchedPx > 0 && (
          <rect
            x={bankedPx}
            y="0"
            width={hatchedPx}
            height="2"
            fill="url(#weapon-chip-xp-hatch)"
          />
        )}
      </svg>
      {wouldPass && (
        <svg
          width="4"
          height="5"
          viewBox="0 0 4 5"
          shapeRendering="crispEdges"
          className="px-pixelated absolute -top-[2px] right-0 z-30 block h-[5px] w-[4px]"
          style={{ imageRendering: 'pixelated' }}
        >
          {/* Crisp 1px #0B1020 backing */}
          <rect x="0" y="0" width="3" height="1" fill="#0B1020" />
          <rect x="1" y="1" width="3" height="3" fill="#0B1020" />
          <rect x="0" y="4" width="3" height="1" fill="#0B1020" />
          {/* Right-pointing pixel chevron '>' */}
          <rect x="1" y="1" width="1" height="1" fill={hatchColor} />
          <rect x="2" y="2" width="1" height="1" fill="#ECE6D4" />
          <rect x="1" y="3" width="1" height="1" fill={hatchColor} />
        </svg>
      )}
    </div>
  );
}

const NAME_FLASH_OPACITY: Record<'hold' | 'fade1' | 'fade2' | 'fade3', number> = {
  hold: 1,
  fade1: 0.66,
  fade2: 0.33,
  fade3: 0.12,
};

export function ActionDeck({ hud, onDash, onSuper, onAbility, onHeightChange }: ActionDeckProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const reducedMotion = usePrefersReducedMotion();

  const hpPct = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100));
  const isAmberHp = hpPct < 50;
  const isCriticalHp = hpPct < 35;

  const superPct = Math.max(0, Math.min(100, hud.superCharge * 100));
  const superReady = hud.superReady;

  // One-shot charged burst (4 stepped frames over 0.4s) + 2s strong glow phase on false -> true flip
  const prevSuperReadyRef = useRef<boolean>(superReady);
  const [burstStep, setBurstStep] = useState<number | null>(null);
  const [glowStrong, setGlowStrong] = useState<boolean>(false);

  useEffect(() => {
    const wasReady = prevSuperReadyRef.current;
    prevSuperReadyRef.current = superReady;

    if (!superReady) {
      setBurstStep(null);
      setGlowStrong(false);
      return;
    }

    if (!wasReady && superReady) {
      if (reducedMotion) {
        setBurstStep(null);
        setGlowStrong(false);
        return;
      }

      setGlowStrong(true);
      setBurstStep(0);

      const timers = [
        window.setTimeout(() => setBurstStep(1), 100),
        window.setTimeout(() => setBurstStep(2), 200),
        window.setTimeout(() => setBurstStep(3), 300),
        window.setTimeout(() => setBurstStep(null), 400),
        window.setTimeout(() => setGlowStrong(false), 2000),
      ];

      return () => {
        timers.forEach((id) => window.clearTimeout(id));
      };
    }
  }, [superReady, reducedMotion]);

  const dashTotal = Math.max(0.1, hud.dashCooldownTotal || 3.5);
  const dashLeft = Math.max(0, hud.dashCooldownLeft || 0);
  const dashReady = dashLeft <= 0.02;
  const dashProgressPct = dashReady
    ? 100
    : Math.max(0, Math.min(100, (1 - dashLeft / dashTotal) * 100));

  const abilityTotal = Math.max(0.1, hud.totemCooldownTotal || 6);
  const abilityLeft = Math.max(0, hud.totemCooldownLeft || 0);
  const abilityMaxCharges = Math.max(1, hud.totemMaxCharges || 1);
  const abilityCharges = Math.max(0, hud.totemAvailableCharges || 0);
  const abilityReady = abilityCharges > 0;
  const abilityProgressPct = abilityReady
    ? 100
    : Math.max(0, Math.min(100, (1 - abilityLeft / abilityTotal) * 100));

  // Compiler is suppressed: map its slots to Conduit versions so nothing breaks
  const iconClassKey: 'conduit' | 'firewall' | 'glitch' =
    hud.classId === 'firewall'
      ? 'firewall'
      : hud.classId === 'glitch'
      ? 'glitch'
      : 'conduit';

  const abilityIconKind: SlotIconKind = `ability-${iconClassKey}`;
  const superIconKind: SlotIconKind = `super-${iconClassKey}`;
  const dashIconKind: SlotIconKind = `dash-${iconClassKey}`;

  const classColors = SLOT_ICON_COLORS[iconClassKey];

  const abilityLabel =
    hud.classId === 'firewall' ? 'Barricade' : hud.classId === 'glitch' ? 'Decoy' : 'Totem';
  const dashLabel =
    hud.classId === 'firewall'
      ? 'Breach Ram'
      : hud.classId === 'glitch'
      ? 'Blink-Strike'
      : 'Dash';

  const activeSynergies = getActiveSynergies(hud.perks.map((p) => p.baseId));
  const synById = new Map(activeSynergies.map((s) => [s.id, s]));

  const thermalShockSyn = hud.classId === 'conduit' ? synById.get('thermal-shock') : undefined;
  const slagSyn = hud.classId === 'firewall' ? synById.get('slag-and-shrapnel') : undefined;
  const recursiveSyn = hud.classId === 'glitch' ? synById.get('recursive-crash') : undefined;
  const hiveSyn = hud.classId === 'compiler' ? synById.get('hive-barrage') : undefined;
  const stormfrontSyn = synById.get('stormfront');

  const moltenShotsLeft = hud.classId === 'firewall' ? (hud.slagMoltenShotsLeft ?? 0) : 0;
  const moltenPrimed = Boolean(slagSyn) && moltenShotsLeft > 0;

  const kineticMax = hud.classId === 'firewall' ? Math.max(1, hud.kineticMaxStacks || 5) : 0;
  const kineticStacks =
    hud.classId === 'firewall' ? Math.max(0, Math.min(kineticMax, hud.kineticStacks || 0)) : 0;

  const showWeaponChip = Boolean(hud.weapon);
  const showAbilitySlot = Boolean(onAbility && hud.classId !== 'compiler');
  const showSuperSlot = Boolean(onSuper);

  // Brief stepped weapon name flash on run start & weapon change (1.5s hold + 3 fade steps; static in reduced motion)
  const currentWeaponId = hud.weapon?.id ?? null;
  const currentWeaponName = hud.weapon?.name ?? '';
  const prevWeaponIdRef = useRef<string | null>(null);
  const [nameFlash, setNameFlash] = useState<{
    name: string;
    phase: 'hold' | 'fade1' | 'fade2' | 'fade3';
  } | null>(null);

  useEffect(() => {
    if (!currentWeaponId) {
      prevWeaponIdRef.current = null;
      setNameFlash(null);
      return;
    }

    if (prevWeaponIdRef.current === currentWeaponId) return;
    prevWeaponIdRef.current = currentWeaponId;
    setNameFlash({ name: currentWeaponName, phase: 'hold' });

    if (reducedMotion) {
      const hideId = window.setTimeout(() => setNameFlash(null), 1500);
      return () => window.clearTimeout(hideId);
    }

    const timers = [
      window.setTimeout(
        () => setNameFlash({ name: currentWeaponName, phase: 'fade1' }),
        1500
      ),
      window.setTimeout(
        () => setNameFlash({ name: currentWeaponName, phase: 'fade2' }),
        1650
      ),
      window.setTimeout(
        () => setNameFlash({ name: currentWeaponName, phase: 'fade3' }),
        1800
      ),
      window.setTimeout(() => setNameFlash(null), 1950),
    ];

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [currentWeaponId, currentWeaponName, reducedMotion]);

  const showMoltenRail = showWeaponChip && moltenPrimed;
  const showAbilityRail = showAbilitySlot && abilityMaxCharges >= 1;
  const showDashRail = hud.classId === 'firewall' && kineticMax > 0;
  const hasAnyRail = showAbilityRail || showDashRail;

  useLayoutEffect(() => {
    if (!onHeightChange) return;
    const el = rootRef.current;
    if (!el) return;

    const measure = () => {
      // .safe-bottom applies env(safe-area-inset-bottom) as padding-bottom, so rect.height includes it.
      const h = Math.ceil(el.getBoundingClientRect().height);
      if (h > 0) onHeightChange(h);
    };

    measure();

    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    observer?.observe(el);

    const vv = window.visualViewport;
    window.addEventListener('resize', measure);
    window.addEventListener('orientationchange', measure);
    vv?.addEventListener('resize', measure);

    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', measure);
      window.removeEventListener('orientationchange', measure);
      vv?.removeEventListener('resize', measure);
    };
  }, [onHeightChange, showWeaponChip, hasAnyRail, showMoltenRail, showAbilityRail, showDashRail, showAbilitySlot]);

  const weaponSynergies: SynergyDef[] = [
    ...(stormfrontSyn ? [stormfrontSyn] : []),
    ...(slagSyn ? [slagSyn] : []),
  ];
  const abilitySynergies: SynergyDef[] = thermalShockSyn ? [thermalShockSyn] : [];
  const superSynergies: SynergyDef[] = [
    ...(recursiveSyn ? [recursiveSyn] : []),
    ...(hiveSyn ? [hiveSyn] : []),
  ];
  const dashSynergies: SynergyDef[] = slagSyn ? [slagSyn] : [];

  const weaponProg = hud.weapon
    ? getTierProgressView(rarityToPerkTier(hud.weapon.rarity), hud.weapon.xp ?? 0)
    : null;
  const weaponMeta = hud.weapon ? getPerkTierMeta(rarityToPerkTier(hud.weapon.rarity)) : null;
  const weaponNextMeta = weaponProg?.nextTierMeta ?? null;
  const weaponDetailTitle =
    hud.weapon && weaponMeta && weaponProg
      ? weaponProg.xpRequired !== null && weaponNextMeta
        ? `${hud.weapon.name} (${weaponMeta.label}) · ${Math.floor(weaponProg.currentXp)}/${weaponProg.xpRequired} XP (${Math.round(weaponProg.pct)}% to ${weaponNextMeta.label})`
        : `${hud.weapon.name} (${weaponMeta.label}) · Max tier`
      : hud.weapon?.name ?? '';

  // Read-only banked vs unbanked run XP breakdown for the weapon chip's 2px progress bar
  const savedWeaponRecord = hud.weapon ? hud.weaponProgress[hud.weapon.id] : undefined;
  const bankedWeaponTier: PerkTier = savedWeaponRecord?.tier ?? getDefaultWeaponTier();
  const bankedWeaponXp = savedWeaponRecord?.xp ?? 0;
  const bankedWeaponProg = hud.weapon
    ? getTierProgressView(bankedWeaponTier, bankedWeaponXp)
    : null;
  const runWeaponXp = Math.max(0, hud.runWeaponXp ?? 0);
  const showWeaponXpBar = Boolean(
    bankedWeaponProg && !bankedWeaponProg.isMax && bankedWeaponProg.xpRequired !== null
  );

  const abilityRimClass = thermalShockSyn ? 'syn-rim-thermal-shock' : '';

  const superRimClass = recursiveSyn
    ? 'syn-rim-recursive-crash'
    : hiveSyn
    ? 'syn-rim-hive-barrage'
    : '';

  const dashRimClass = moltenPrimed
    ? 'syn-rim-slag-primed'
    : slagSyn
    ? 'syn-rim-slag-idle'
    : '';

  const abilityFillPx = quantizeFillPx(abilityProgressPct, abilityReady);
  const superFillPx = quantizeFillPx(superPct, superReady, SUPER_INNER_CHARGING);
  const dashFillPx = quantizeFillPx(dashProgressPct, dashReady);

  const overshieldHp = Math.max(0, Math.ceil(hud.overshieldHp ?? 0));
  const overshieldPct =
    hud.maxHp > 0 ? Math.min(100, Math.round((overshieldHp / hud.maxHp) * 100)) : 0;
  const hpTitle =
    overshieldHp > 0
      ? `HP ${Math.ceil(hud.hp)}/${hud.maxHp} (+${overshieldHp} Overshield)`
      : `HP ${Math.ceil(hud.hp)}/${hud.maxHp}`;
  const slotCount = (showAbilitySlot ? 1 : 0) + (showSuperSlot ? 1 : 0) + 1;

  // Color swap (no opacity dimming for cooling states)
  const abilityGlyphColor = abilityReady
    ? thermalShockSyn
      ? '#7DD3FC'
      : classColors.ready
    : classColors.cooling;

  // Super ready uses full solid class fill, so icon switches to #ECE6D4 with baked #0B1020 outline for crisp contrast
  const superGlyphColor = superReady ? '#ECE6D4' : classColors.cooling;

  const superRimPulseClass =
    superReady && !superRimClass && !reducedMotion
      ? iconClassKey === 'firewall'
        ? 'animate-super-rim-firewall'
        : iconClassKey === 'glitch'
        ? 'animate-super-rim-glitch'
        : 'animate-super-rim-conduit'
      : '';

  const dashGlyphColor = dashReady
    ? moltenPrimed
      ? '#FDE68A'
      : classColors.ready
    : classColors.cooling;

  const superKeyLabel = hud.gamepadConnected ? 'Y' : 'Q';

  return (
    <>
      {/* Bounded Super-Ready pixel glow radiating UP behind the bottom cluster (sibling so it never inflates onHeightChange) */}
      {showSuperSlot && superReady && (
        <SuperReadyPixelGlow
          color={classColors.ready}
          strong={glowStrong}
          reducedMotion={reducedMotion}
        />
      )}

      <div
        ref={rootRef}
        className="safe-bottom pointer-events-none absolute bottom-0 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center pt-1"
      >
        <div className={`flex flex-col items-stretch ${showWeaponChip ? 'pt-[8px]' : ''}`}>
          {/* ROW 1: Compact 28x28 Weapon Chip at left end of HP bar + HP bar matching the 3-slot row width */}
          <div className="relative mb-[8px] flex h-[12px] w-full items-center">
            {showWeaponChip && hud.weapon && weaponMeta && (
              <div
                className="group pointer-events-auto absolute top-1/2 right-full mr-[6px] h-[28px] w-[28px] -translate-y-1/2"
                tabIndex={weaponSynergies.length > 0 ? 0 : -1}
                title={
                  weaponSynergies.length > 0
                    ? `${weaponDetailTitle} — ${weaponSynergies.map((s) => `${s.name}: ${s.toast}`).join('; ')}`
                    : weaponDetailTitle
                }
                aria-label={
                  weaponSynergies.length > 0
                    ? `${weaponDetailTitle} — ${weaponSynergies.map((s) => `${s.name}: ${s.toast}`).join('; ')}`
                    : weaponDetailTitle
                }
              >
                <SynergyTooltip synergies={weaponSynergies} />

                {/* Stepped weapon name flash plate above chip (out of flow so room bounds never jump) */}
                {nameFlash && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-full left-0 z-30 mb-[4px] whitespace-nowrap rounded-none border bg-[#090E1A] px-1.5 py-[2px] font-mono text-[10px] font-bold uppercase tracking-wider text-[#ECE6D4]"
                    style={{
                      borderColor: weaponMeta.color,
                      boxShadow: '0 0 0 1px #0B1020, 1px 1px 0 #0B1020',
                      opacity: NAME_FLASH_OPACITY[nameFlash.phase],
                    }}
                  >
                    {nameFlash.name}
                  </div>
                )}

                {/* Firewall special ammo: amber droplet badge at top-right corner */}
                {moltenPrimed && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-[4px] -right-[4px] z-30"
                  >
                    <MoltenDropletBadge />
                  </span>
                )}

                {/* 28x28 Weapon Chip frame: 1px tier border + 1px #0B1020 outer outline */}
                <div
                  className="relative flex h-[28px] w-[28px] select-none items-center justify-center overflow-hidden rounded-none border bg-[#090E1A]"
                  style={{
                    borderColor: weaponMeta.color,
                    boxShadow: '0 0 0 1px #0B1020',
                  }}
                >
                  {/* Firewall special ammo: 1px dithered amber inner frame */}
                  {moltenPrimed && (
                    <MoltenInnerDitherFrame
                      showBottomBar={showWeaponXpBar}
                      reducedMotion={reducedMotion}
                    />
                  )}

                  {/* 1 to 5 tier pips (2x2px each) in the top-left corner */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute top-[1px] left-[1px] z-20 flex items-center gap-[1px] bg-[#0B1020] p-[1px]"
                  >
                    {Array.from({ length: weaponMeta.rank }).map((_, idx) => (
                      <span
                        key={idx}
                        className="block h-[2px] w-[2px]"
                        style={{ backgroundColor: weaponMeta.color }}
                      />
                    ))}
                  </div>

                  {/* ~20px WeaponIcon in tier color */}
                  <WeaponIcon
                    weaponId={hud.weapon.id}
                    className={`px-pixelated relative z-10 h-[20px] w-[20px] ${
                      showWeaponXpBar ? '-translate-y-[1px]' : ''
                    }`}
                    color={stormfrontSyn ? '#E0F2FE' : weaponMeta.color}
                  />

                  {/* 2px bottom XP progress bar (solid banked + 2x2 hatched unbanked; hidden at max tier) */}
                  {showWeaponXpBar &&
                    bankedWeaponProg &&
                    bankedWeaponProg.xpRequired !== null && (
                      <WeaponChipXpBar
                        bankedPct={bankedWeaponProg.pct}
                        runXp={runWeaponXp}
                        xpRequired={bankedWeaponProg.xpRequired}
                        bankedCurrentXp={bankedWeaponProg.currentXp}
                        solidColor={bankedWeaponProg.tierMeta.color}
                        hatchColor={bankedWeaponProg.nextTierMeta?.color ?? '#ECE6D4'}
                      />
                    )}
                </div>

                {/* Firewall special ammo: one molten pip per remaining shot beneath the chip */}
                {showMoltenRail && (
                  <div
                    className="absolute top-full left-1/2 mt-[4px] flex -translate-x-1/2 items-center justify-center gap-[2px]"
                    title={`Molten shots: ${moltenShotsLeft}`}
                    aria-label={`Molten shots ${moltenShotsLeft}`}
                  >
                    {Array.from({ length: Math.min(moltenShotsLeft, 5) }).map((_, idx) => (
                      <MoltenPipGlyph key={idx} filled />
                    ))}
                  </div>
                )}
              </div>
            )}

            <div
              className="hud-bar-flat pointer-events-auto relative h-[12px] w-full overflow-hidden"
              role="progressbar"
              title={hpTitle}
              aria-label={
                overshieldHp > 0
                  ? `Player health: ${Math.ceil(hud.hp)} of ${hud.maxHp}, plus ${overshieldHp} overshield`
                  : `Player health: ${Math.ceil(hud.hp)} of ${hud.maxHp}`
              }
              aria-valuemin={0}
              aria-valuemax={hud.maxHp}
              aria-valuenow={Math.ceil(hud.hp)}
              style={{
                borderColor: overshieldHp > 0 ? '#3FE0E0' : isCriticalHp ? '#F59E0B' : '#0B1020',
              }}
            >
              <div
                className={`h-full ${isCriticalHp ? 'animate-hp-low-pulse' : ''}`}
                style={{
                  width: `${hud.hp > 0 ? Math.max(2, Math.round(hpPct / 2) * 2) : 0}%`,
                  backgroundColor: isAmberHp ? '#F59E0B' : '#34D399',
                }}
              />
              {overshieldHp > 0 && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-0"
                  style={{
                    width: `${Math.max(4, Math.round(overshieldPct / 2) * 2)}%`,
                    backgroundColor: '#3FE0E0',
                    borderRight: '2px solid #FFFFFF',
                    opacity: 0.85,
                  }}
                />
              )}
              {/* Crisp 2px pixel segment notches at 25%, 50%, 75% */}
              <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-1/4 w-[2px] -translate-x-1/2 bg-[#0B1020]" />
              <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-1/2 w-[2px] -translate-x-1/2 bg-[#0B1020]" />
              <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-3/4 w-[2px] -translate-x-1/2 bg-[#0B1020]" />
            </div>
          </div>

          {/* ROW 2: Equal 64x64 SQUARE slots — [ Ability ] [ Super ] [ Dash ] */}
          <div
            className="grid gap-[8px]"
            style={{ gridTemplateColumns: `repeat(${slotCount}, ${SLOT_SIZE}px)` }}
          >

            {/* Ability Slot (Barricade / Decoy / Totem) */}
            {showAbilitySlot && onAbility && (
              <div
                className="group pointer-events-auto relative h-[64px] w-[64px]"
                tabIndex={abilitySynergies.length > 0 ? 0 : undefined}
              >
                <SynergyTooltip synergies={abilitySynergies} />
                {hud.classId === 'firewall' && hud.firewallAnchorActive && (
                  <span
                    title="Firewall Anchor active"
                    aria-label="Firewall Anchor active"
                    className="pointer-events-none absolute -top-[7px] right-[2px] z-30 flex items-center justify-center rounded-none border border-[#0B1020] bg-[#0B1020] p-[1px] shadow-[1px_1px_0_#050811]"
                  >
                    <AnchorBadgeGlyph className="h-[10px] w-[10px]" />
                  </span>
                )}
                <button
                  type="button"
                  tabIndex={-1}
                  disabled={!abilityReady || hud.phase !== 'playing'}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    onAbility();
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    e.currentTarget.blur();
                  }}
                  title={
                    abilityReady
                      ? `${abilityLabel} ready (${hud.gamepadConnected ? 'B' : 'E'}) · ${abilityCharges}/${abilityMaxCharges} charges`
                      : `${abilityLabel} recharging (${abilityLeft.toFixed(1)}s) · ${abilityCharges}/${abilityMaxCharges} charges`
                  }
                  aria-label={
                    abilityReady
                      ? `${abilityLabel} ready (${hud.gamepadConnected ? 'B' : 'E'}), ${abilityCharges} of ${abilityMaxCharges} charges`
                      : `${abilityLabel} recharging, ${abilityLeft.toFixed(1)} seconds remaining, ${abilityCharges} of ${abilityMaxCharges} charges`
                  }
                  className={`px-btn hud-slot-frame relative flex h-[64px] w-[64px] touch-manipulation select-none items-center justify-center overflow-hidden rounded-none border-2 ${
                    abilityReady ? 'cursor-pointer bg-[#090E1A]' : 'cursor-default bg-[#060911]'
                  } ${abilityRimClass}`}
                  style={{
                    borderColor: abilityRimClass
                      ? undefined
                      : abilityReady
                      ? classColors.ready
                      : '#1E293B',
                  }}
                >
                  {/* Stepped vertical fill-up */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute right-0 bottom-0 left-0"
                    style={{
                      height: `${abilityFillPx}px`,
                      backgroundColor: thermalShockSyn
                        ? abilityReady
                          ? 'rgba(125, 211, 252, 0.28)'
                          : 'rgba(125, 211, 252, 0.14)'
                        : abilityReady
                        ? hud.classId === 'firewall'
                          ? 'rgba(245, 158, 11, 0.22)'
                          : hud.classId === 'glitch'
                          ? 'rgba(255, 79, 216, 0.20)'
                          : 'rgba(63, 224, 224, 0.20)'
                        : 'rgba(100, 116, 139, 0.18)',
                    }}
                  />
                  <Keycap
                    keyboard="E"
                    gamepad="B"
                    gamepadConnected={hud.gamepadConnected}
                  />
                  <SlotIcon
                    kind={abilityIconKind}
                    color={abilityGlyphColor}
                    className="relative z-10 h-12 w-12"
                  />
                </button>
              </div>
            )}

            {/* Super Slot (the slot IS the Super meter; solid class fill + 3px pulsing rim + inverted keycap when ready) */}
            {showSuperSlot && onSuper && (
              <div
                className="group pointer-events-auto relative h-[64px] w-[64px]"
                tabIndex={superSynergies.length > 0 ? 0 : undefined}
              >
                <SynergyTooltip synergies={superSynergies} />
                {/* One-shot 4-step pixel burst on false -> true */}
                {burstStep !== null && !reducedMotion && (
                  <SuperChargedBurst step={burstStep} color={classColors.ready} />
                )}
                {hud.classId === 'firewall' && hud.lockdownDomeActive && (
                  <span
                    title="Lockdown Dome active"
                    aria-label="Lockdown Dome active"
                    className="pointer-events-none absolute -top-[7px] right-[2px] z-30 flex items-center justify-center rounded-none border border-[#0B1020] bg-[#0B1020] p-[1px] shadow-[1px_1px_0_#050811]"
                  >
                    <LockdownBadgeGlyph className="h-[10px] w-[10px]" />
                  </span>
                )}
                <button
                  type="button"
                  tabIndex={-1}
                  disabled={!superReady || hud.phase !== 'playing'}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    onSuper();
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    e.currentTarget.blur();
                  }}
                  title={
                    superReady
                      ? `Activate Super (${superKeyLabel}) · 100%`
                      : `Super charging ${Math.floor(superPct)}%`
                  }
                  aria-label={
                    superReady
                      ? `Activate Super (${superKeyLabel})`
                      : `Super charging ${Math.floor(superPct)}%`
                  }
                  className={`px-btn hud-slot-frame relative flex h-[64px] w-[64px] touch-manipulation select-none items-center justify-center overflow-hidden rounded-none border-solid ${
                    superReady ? 'cursor-pointer' : 'cursor-default bg-[#060911]'
                  } ${superRimClass} ${superRimPulseClass}`}
                  style={{
                    borderWidth: superReady ? 3 : 1,
                    borderColor: superRimClass
                      ? undefined
                      : superReady
                      ? classColors.ready
                      : '#1E293B',
                    backgroundColor: superReady
                      ? recursiveSyn
                        ? '#A78BFA'
                        : hiveSyn
                        ? '#22D3EE'
                        : classColors.ready
                      : '#060911',
                  }}
                >
                  {/* Partial stepped vertical fill while charging (solid full fill when ready via button background) */}
                  {!superReady && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute right-0 bottom-0 left-0"
                      style={{
                        height: `${superFillPx}px`,
                        backgroundColor: classColors.cooling,
                        opacity: 0.35,
                      }}
                    />
                  )}
                  <Keycap
                    keyboard="Q"
                    gamepad="Y"
                    gamepadConnected={hud.gamepadConnected}
                    inverted={superReady}
                  />
                  <SlotIcon
                    kind={superIconKind}
                    color={superGlyphColor}
                    className="relative z-10 h-12 w-12"
                  />
                </button>
              </div>
            )}

            {/* Dash Slot (Dash / Breach Ram / Blink-Strike) */}
            <div
              className="group pointer-events-auto relative h-[64px] w-[64px]"
              tabIndex={dashSynergies.length > 0 ? 0 : undefined}
            >
              <SynergyTooltip synergies={dashSynergies} />
              <button
                type="button"
                tabIndex={-1}
                disabled={!dashReady || hud.phase !== 'playing'}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  onDash();
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  e.currentTarget.blur();
                }}
                title={
                  dashReady
                    ? `${dashLabel} ready (${hud.gamepadConnected ? 'A' : 'Space/Shift'})`
                    : `${dashLabel} recharging · ${dashLeft.toFixed(1)}s`
                }
                aria-label={
                  dashReady
                    ? `${dashLabel} ready (${hud.gamepadConnected ? 'A' : 'Space or Shift'})`
                    : `${dashLabel} recharging, ${dashLeft.toFixed(1)} seconds remaining`
                }
                className={`px-btn hud-slot-frame relative flex h-[64px] w-[64px] touch-manipulation select-none items-center justify-center overflow-hidden rounded-none border-2 ${
                  dashReady ? 'cursor-pointer bg-[#090E1A]' : 'cursor-default bg-[#060911]'
                } ${dashRimClass}`}
                style={{
                  borderColor: dashRimClass
                    ? undefined
                    : dashReady
                    ? classColors.ready
                    : '#1E293B',
                }}
              >
                {/* Stepped vertical fill-up */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute right-0 bottom-0 left-0"
                  style={{
                    height: `${dashFillPx}px`,
                    backgroundColor: moltenPrimed
                      ? 'rgba(251, 191, 36, 0.28)'
                      : slagSyn
                      ? 'rgba(245, 158, 11, 0.18)'
                      : dashReady
                      ? hud.classId === 'firewall'
                        ? 'rgba(245, 158, 11, 0.22)'
                        : hud.classId === 'glitch'
                        ? 'rgba(255, 79, 216, 0.20)'
                        : 'rgba(63, 224, 224, 0.20)'
                      : 'rgba(100, 116, 139, 0.18)',
                  }}
                />
                <Keycap
                  keyboard="SPC"
                  gamepad="A"
                  gamepadConnected={hud.gamepadConnected}
                />
                <SlotIcon
                  kind={dashIconKind}
                  color={dashGlyphColor}
                  className="relative z-10 h-12 w-12"
                />
              </button>
            </div>
          </div>

          {/* ROW 3: Pip Rails (outside & 6px below slots; always reserves 10px row height so room bounds never jump when rails toggle) */}
          <div
            className="mt-[6px] grid min-h-[10px] items-center gap-[8px]"
            aria-hidden={!hasAnyRail || undefined}
            style={{ gridTemplateColumns: `repeat(${slotCount}, ${SLOT_SIZE}px)` }}
          >
            {/* Ability Rail: Charges (all classes) as 8x8 square pips */}
            {showAbilitySlot && (
              <div className="flex min-h-[10px] w-[64px] items-center justify-center">
                {showAbilityRail && (
                  <div
                    className="flex items-center justify-center gap-[2px]"
                    title={`${abilityLabel} charges: ${abilityCharges}/${abilityMaxCharges}`}
                    aria-label={`${abilityLabel} charges ${abilityCharges} of ${abilityMaxCharges}`}
                  >
                    {Array.from({ length: abilityMaxCharges }).map((_, idx) => (
                      <ChargePipGlyph
                        key={idx}
                        filled={idx < abilityCharges}
                        color={classColors.ready}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Super Rail: empty spacer */}
            {showSuperSlot && <div className="min-h-[10px] w-[64px]" aria-hidden="true" />}

            {/* Dash Rail: Firewall Kinetic stacks (5 tall narrow 6x10 bar pips) */}
            <div className="flex min-h-[10px] w-[64px] items-center justify-center">
              {showDashRail && (
                <div
                  className="flex items-center justify-center gap-[2px]"
                  title={`Kinetic stacks: ${kineticStacks}/${kineticMax}`}
                  aria-label={`Kinetic stacks ${kineticStacks} of ${kineticMax}`}
                >
                  {Array.from({ length: kineticMax }).map((_, idx) => (
                    <KineticPipGlyph
                      key={idx}
                      filled={idx < kineticStacks}
                      full={kineticStacks >= kineticMax}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
