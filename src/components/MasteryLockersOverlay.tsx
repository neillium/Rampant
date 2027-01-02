import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import conduitPixelSpriteUrl from '../assets/images/conduit_px_front_rifle.png';
import type { ClassId } from '../game/classes';
import { CLASS_CARD_DEFS, CLASS_MASTERY_DEFS, CLASS_MASTERY_ORDER } from '../game/classes';
import { calculateClassMasteryProgress, getAchievementsForClass } from '../game/classMastery';
import {
  getMasterySkinDef,
  getMasterySkinId,
  getSkinnedSprite,
  subscribeSkinMasksReady,
} from '../game/characterSkins';
import { getFirewallPortraitUrl } from '../game/firewallSprites';
import { getGlitchPortraitUrl } from '../game/glitchSprites';
import { getSynergyById, SYNERGY_PERK_NAMES, type SynergyId } from '../game/synergies';
import { InputGlyph } from './InputGlyph';
import { PixelIcon } from './PixelIcon';

type ActiveClassId = 'conduit' | 'firewall' | 'glitch';

interface ClassKitBreakdown {
  shortBlurb: string;
  activeName: string;
  activeDesc: string;
  superName: string;
  superDesc: string;
  comboLoop: string;
  synergyId: SynergyId;
}

const CLASS_KIT_BREAKDOWNS: Record<ActiveClassId, ClassKitBreakdown> = {
  conduit: {
    shortBlurb:
      'Area control & arc sustain. Anchor a Harmonic Totem to mend, charge resonance, and sweep foes with live lightning.',
    activeName: 'Harmonic Totem',
    activeDesc: 'Drops a healing & arc-zap ring. Dash out while charged to link a live Arc Tether.',
    superName: 'Tempest Overdrive',
    superDesc: 'Heavy storm stun across the room and instant Totem cooldown reset.',
    comboLoop: 'Drop Totem -> build charge pips -> Dash out for Arc Pulse, refund & live Arc Tether.',
    synergyId: 'thermal-shock',
  },
  firewall: {
    shortBlurb:
      'Heavy-chassis frontliner. Absorb attacks behind Aegis Barricades, slam packs with Breach Ram, and fire molten rounds.',
    activeName: 'Aegis Barricade',
    activeDesc: 'Hard-light shield wall that blocks projectiles & absorbs melee hits into Kinetic Stacks.',
    superName: 'Lockdown Protocol',
    superDesc: 'Meteor Slam clears bullets & hits packs into stacks, raising a 35% DR / +30% fire rate dome.',
    comboLoop: 'Block shots/melee or Breach Ram packs -> Brace DR -> cash in Kinetic Stacks.',
    synergyId: 'slag-and-shrapnel',
  },
  glitch: {
    shortBlurb:
      'High-risk phase striker. Drop stealth decoys, slice through foes with blink-strikes, and chain kills via corruption.',
    activeName: 'Swap Protocol',
    activeDesc: 'Drops a decoy mine that sheds aggro. Breaking stealth manually triggers Ambush Crits.',
    superName: 'System Crash',
    superDesc: 'Detonates blink-chain corruption across enemies, spreading tear damage and stagger.',
    comboLoop: 'Drop Decoy -> flank for Ambush Crit -> Echo Blink-Strike into Chain Leak kills.',
    synergyId: 'recursive-crash',
  },
};

function isActiveClassId(id: ClassId): id is ActiveClassId {
  return id === 'conduit' || id === 'firewall' || id === 'glitch';
}

function getPreviewPortraitUrl(classId: ActiveClassId): string {
  switch (classId) {
    case 'firewall':
      return getFirewallPortraitUrl();
    case 'glitch':
      return getGlitchPortraitUrl();
    default:
      return conduitPixelSpriteUrl;
  }
}

function ClassSkinPreview({
  classId,
  skin,
  color,
  size = 'sm',
}: {
  classId: ActiveClassId;
  skin: 'default' | 'mastery';
  color?: string;
  size?: 'sm' | 'lg';
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [failed, setFailed] = useState(false);
  const [maskTick, setMaskTick] = useState(0);

  useEffect(() => {
    if (skin !== 'mastery') return;
    return subscribeSkinMasksReady(() => setMaskTick((t) => t + 1));
  }, [skin]);

  useEffect(() => {
    setFailed(false);
    let cancelled = false;
    const url = getPreviewPortraitUrl(classId);
    const skinId = skin === 'mastery' ? getMasterySkinId(classId) : null;
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      if (cancelled || !canvasRef.current) return;
      const w = Math.max(1, img.naturalWidth || 44);
      const h = Math.max(1, img.naturalHeight || 32);
      const rendered = skinId
        ? getSkinnedSprite(img, classId, skinId, 'front', url)
        : img;
      const target = canvasRef.current;
      target.width = w;
      target.height = h;
      const tctx = target.getContext('2d');
      if (!tctx) return;
      tctx.imageSmoothingEnabled = false;
      tctx.clearRect(0, 0, w, h);
      tctx.drawImage(rendered, 0, 0, w, h);
    };
    img.onerror = () => {
      if (!cancelled) setFailed(true);
    };
    img.src = url;
    return () => {
      cancelled = true;
    };
  }, [classId, skin, maskTick]);

  if (failed) {
    return (
      <PixelIcon
        name={classId === 'firewall' ? 'shield' : classId === 'glitch' ? 'swords' : 'zap'}
        className={size === 'lg' ? 'h-16 w-16' : 'h-12 w-12'}
        style={{ color: skin === 'mastery' ? color : 'var(--ui-accent)' }}
      />
    );
  }

  return (
    <canvas
      ref={canvasRef}
      width={44}
      height={32}
      aria-label={`${classId} ${skin} skin preview`}
      className={
        size === 'lg'
          ? 'h-32 w-36 object-contain'
          : 'h-24 w-28 object-contain'
      }
      style={{ imageRendering: 'pixelated' }}
    />
  );
}

interface MasteryLockersOverlayProps {
  activeClassId: ClassId;
  selectedDetailClassId: ActiveClassId | null;
  onSelectDetailClass: (classId: ActiveClassId | null) => void;
  classMasteryAchievements?: Record<string, Record<string, number>>;
  masteredClasses?: ClassId[];
  masteredSkins?: Partial<Record<ClassId, boolean>>;
  selectedSkin?: Partial<Record<ClassId, 'default' | 'mastery'>>;
  onSelectSkin: (classId: ClassId, skin: 'default' | 'mastery') => void;
  onClose: () => void;
  gamepadConnected?: boolean;
}

export function MasteryLockersOverlay({
  activeClassId,
  selectedDetailClassId,
  onSelectDetailClass,
  classMasteryAchievements = {},
  masteredClasses = [],
  masteredSkins = {},
  selectedSkin = {},
  onSelectSkin,
  onClose,
  gamepadConnected = false,
}: MasteryLockersOverlayProps) {
  // Strictly hide/suppress The Compiler from the Lockers UI
  const activeClasses = useMemo<ActiveClassId[]>(
    () => CLASS_MASTERY_ORDER.filter(isActiveClassId),
    []
  );

  const initialFocusIndex = Math.max(
    0,
    activeClasses.indexOf(isActiveClassId(activeClassId) ? activeClassId : 'conduit')
  );
  const [focusedPanelIdx, setFocusedPanelIdx] = useState<number>(initialFocusIndex);
  const [previewSkin, setPreviewSkin] = useState<'default' | 'mastery'>('default');
  const panelRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const lbPrevRef = useRef(false);
  const rbPrevRef = useRef(false);

  // Sync preview skin to equipped skin whenever opening or cycling a class in View 2
  const equippedSkinForDetail: 'default' | 'mastery' = selectedDetailClassId
    ? selectedSkin[selectedDetailClassId] ?? 'default'
    : 'default';
  useEffect(() => {
    if (selectedDetailClassId) {
      setPreviewSkin(equippedSkinForDetail);
    }
  }, [selectedDetailClassId, equippedSkinForDetail]);

  const cycleDetailClass = useCallback(
    (delta: -1 | 1) => {
      if (!selectedDetailClassId || activeClasses.length === 0) return;
      const curIdx = Math.max(0, activeClasses.indexOf(selectedDetailClassId));
      const nextIdx = (curIdx + delta + activeClasses.length) % activeClasses.length;
      setFocusedPanelIdx(nextIdx);
      onSelectDetailClass(activeClasses[nextIdx]);
    },
    [selectedDetailClassId, activeClasses, onSelectDetailClass]
  );

  const openDetail = useCallback(
    (cid: ActiveClassId, idx: number) => {
      setFocusedPanelIdx(idx);
      onSelectDetailClass(cid);
    },
    [onSelectDetailClass]
  );

  const handleBackToOverview = useCallback(() => {
    const idx = selectedDetailClassId ? activeClasses.indexOf(selectedDetailClassId) : focusedPanelIdx;
    const clampedIdx = Math.max(0, idx);
    setFocusedPanelIdx(clampedIdx);
    onSelectDetailClass(null);
    window.requestAnimationFrame(() => {
      panelRefs.current[clampedIdx]?.focus();
    });
  }, [selectedDetailClassId, activeClasses, focusedPanelIdx, onSelectDetailClass]);

  // Keyboard navigation across both views (Left/Right in View 1, Q/E/[/] cycling in View 2, Esc back/close)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')
      ) {
        return;
      }

      if (selectedDetailClassId === null) {
        if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') {
          e.preventDefault();
          e.stopPropagation();
          setFocusedPanelIdx((prev) => {
            const next = (prev - 1 + activeClasses.length) % activeClasses.length;
            panelRefs.current[next]?.focus();
            return next;
          });
          return;
        }
        if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') {
          e.preventDefault();
          e.stopPropagation();
          setFocusedPanelIdx((prev) => {
            const next = (prev + 1) % activeClasses.length;
            panelRefs.current[next]?.focus();
            return next;
          });
          return;
        }
        if (e.key === 'Escape' || e.key === 'Backspace') {
          e.preventDefault();
          e.stopPropagation();
          onClose();
          return;
        }
      } else {
        if (e.key === 'Escape' || e.key === 'Backspace') {
          e.preventDefault();
          e.stopPropagation();
          handleBackToOverview();
          return;
        }
        if (e.key.toLowerCase() === 'q' || e.key === '[') {
          e.preventDefault();
          e.stopPropagation();
          cycleDetailClass(-1);
          return;
        }
        if (e.key.toLowerCase() === 'e' || e.key === ']') {
          e.preventDefault();
          e.stopPropagation();
          cycleDetailClass(1);
          return;
        }
      }
    };

    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [selectedDetailClassId, activeClasses.length, onClose, handleBackToOverview, cycleDetailClass]);

  // Gamepad LB (4) / RB (5) direct class cycling while in View 2
  useEffect(() => {
    if (!selectedDetailClassId) {
      lbPrevRef.current = false;
      rbPrevRef.current = false;
      return;
    }
    let rafId = 0;
    const poll = () => {
      const pads = typeof navigator !== 'undefined' && navigator.getGamepads ? navigator.getGamepads() : [];
      let lbDown = false;
      let rbDown = false;
      for (let i = 0; i < pads.length; i++) {
        const gp = pads[i];
        if (!gp || !gp.connected) continue;
        if (gp.buttons[4]?.pressed) lbDown = true;
        if (gp.buttons[5]?.pressed) rbDown = true;
      }
      if (lbDown && !lbPrevRef.current) {
        cycleDetailClass(-1);
      } else if (rbDown && !rbPrevRef.current) {
        cycleDetailClass(1);
      }
      lbPrevRef.current = lbDown;
      rbPrevRef.current = rbDown;
      rafId = window.requestAnimationFrame(poll);
    };
    rafId = window.requestAnimationFrame(poll);
    return () => window.cancelAnimationFrame(rafId);
  }, [selectedDetailClassId, cycleDetailClass]);

  const masteredCount = activeClasses.filter((cid) => masteredClasses.includes(cid)).length;

  // Render View 2: Character Mastery & Preview Detail Screen
  if (selectedDetailClassId) {
    const cid = selectedDetailClassId;
    const cardDef = CLASS_CARD_DEFS.find((c) => c.id === cid);
    const masteryDef = CLASS_MASTERY_DEFS[cid];
    const kit = CLASS_KIT_BREAKDOWNS[cid];
    const synergy = getSynergyById(kit.synergyId);
    const achievements = getAchievementsForClass(cid);
    const progressMap = classMasteryAchievements[cid] ?? {};
    const progressInfo = calculateClassMasteryProgress(cid, progressMap);
    const isMastered = masteredClasses.includes(cid) || progressInfo.isMastered;
    const isSkinUnlocked = Boolean(masteredSkins[cid]) || isMastered;
    const masterySkinName = getMasterySkinDef(cid)?.name ?? 'Mastery Recolor';
    const equippedSkin = selectedSkin[cid] ?? 'default';
    const isViewingEquipped = previewSkin === equippedSkin;
    const isViewingLockedMastery = previewSkin === 'mastery' && !isSkinUnlocked;

    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${masteryDef.name} Mastery Locker`}
        className="absolute inset-0 z-40 flex items-center justify-center bg-[#060910]/85 p-3 font-mono text-[var(--ui-text)] sm:p-5"
      >
        <div className="ui-panel flex h-[min(90dvh,740px)] w-full max-w-[1040px] flex-col overflow-hidden bg-[var(--ui-panel-bg)]">
          {/* Header (NO top Hub tab bar) */}
          <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b-2 border-[#0B1020] bg-[var(--ui-panel-inset)] px-4 py-2.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <span
                className="ui-tag shrink-0 px-2 py-0.5 text-[11px] font-bold uppercase tracking-widest"
                style={{
                  borderColor: masteryDef.color,
                  color: masteryDef.color,
                  backgroundColor: 'var(--ui-bg)',
                }}
              >
                {isMastered ? '★ MASTERED' : `${progressInfo.completed}/${progressInfo.total} ACHIEVED`}
              </span>
              <h2 className="ms-header truncate text-base font-bold uppercase tracking-wider text-[var(--ui-text)] sm:text-lg">
                {cardDef?.name ?? masteryDef.name}
              </h2>
              {cardDef?.subtitle && (
                <span
                  className="hidden text-xs uppercase tracking-wider sm:inline"
                  style={{ color: masteryDef.color }}
                >
                  {cardDef.subtitle}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              {/* Direct class cycle bar */}
              <div className="hidden items-center gap-1 md:flex">
                <InputGlyph keyboard="Q" gamepad="LB" gamepadConnected={gamepadConnected} />
                {activeClasses.map((classOpt, idx) => {
                  const active = classOpt === cid;
                  const optMastery = CLASS_MASTERY_DEFS[classOpt];
                  return (
                    <button
                      key={classOpt}
                      type="button"
                      onClick={() => openDetail(classOpt, idx)}
                      aria-pressed={active}
                      className="rounded-none border px-2 py-1 text-[10.5px] font-bold uppercase tracking-wider transition"
                      style={{
                        borderColor: active ? optMastery.color : 'var(--ui-panel-edge)',
                        backgroundColor: active ? 'var(--ui-bg)' : 'var(--ui-panel-soft)',
                        color: active ? optMastery.color : 'var(--ui-text-dim)',
                      }}
                    >
                      {optMastery.name.replace('The ', '')}
                    </button>
                  );
                })}
                <InputGlyph keyboard="E" gamepad="RB" gamepadConnected={gamepadConnected} />
              </div>

              <button
                type="button"
                data-modal-cancel="true"
                onClick={handleBackToOverview}
                className="ms-header ui-btn-secondary flex h-8 shrink-0 items-center gap-1.5 px-3 text-xs font-bold uppercase"
              >
                <span>Back</span>
                <InputGlyph keyboard="ESC" gamepad="B" gamepadConnected={gamepadConnected} />
              </button>
            </div>
          </header>

          {/* Body: 2-column detail view */}
          <div
            data-gamepad-scroll="true"
            className="grid flex-1 grid-cols-1 gap-4 overflow-y-auto p-4 md:grid-cols-12 md:p-5"
          >
            {/* Left Column: Character Preview, Skin Toggle, Equip & Mastery Bonus */}
            <div className="flex flex-col gap-3 md:col-span-5">
              <div className="ui-panel-inner flex flex-1 flex-col items-center justify-center p-5 text-center">
                <div
                  className="relative mb-3 flex h-40 w-44 items-center justify-center border-2 bg-[#060a12] p-2"
                  style={{
                    borderColor:
                      previewSkin === 'mastery' ? masteryDef.color : 'var(--ui-panel-edge)',
                  }}
                >
                  <div className="relative z-10 flex items-center justify-center">
                    <ClassSkinPreview
                      classId={cid}
                      skin={previewSkin}
                      color={masteryDef.color}
                      size="lg"
                    />
                  </div>
                  {isViewingLockedMastery && (
                    <span className="absolute left-1.5 top-1.5 border border-[#0B1020] bg-[#0B1020] px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wider text-[#ECC978]">
                      Preview · Locked
                    </span>
                  )}
                  {!isViewingLockedMastery && isViewingEquipped && (
                    <span
                      className="absolute left-1.5 top-1.5 border bg-[#060a12] px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wider"
                      style={{
                        borderColor: previewSkin === 'mastery' ? masteryDef.color : '#34d399',
                        color: previewSkin === 'mastery' ? masteryDef.color : '#34d399',
                      }}
                    >
                      Equipped
                    </span>
                  )}
                  {previewSkin === 'mastery' && (
                    <span
                      className="absolute right-1.5 top-1 text-sm"
                      style={{ color: masteryDef.color }}
                    >
                      ★
                    </span>
                  )}
                </div>

                <div className="text-xs font-bold uppercase tracking-wider text-[var(--ui-text)]">
                  {previewSkin === 'mastery' ? masterySkinName : 'Default Palette'}
                </div>
                <p className="mt-1 max-w-[260px] text-[11px] leading-snug text-[var(--ui-text-dim)]">
                  {kit.shortBlurb}
                </p>
              </div>

              {/* Skin Preview Toggle + Separate Equip Gate */}
              <div className="ui-panel-inner flex flex-col gap-2.5 p-3.5">
                <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[var(--ui-text-dim)]">
                  <span>Skin Preview</span>
                  <span style={{ color: isSkinUnlocked ? '#34d399' : '#ECC978' }}>
                    {isSkinUnlocked ? `${masterySkinName} Unlocked` : `Locked (${progressInfo.completed}/3)`}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    data-gamepad-initial="true"
                    aria-pressed={previewSkin === 'default'}
                    onClick={() => setPreviewSkin('default')}
                    className={`ms-header ui-btn flex h-9 items-center justify-center px-2 text-[11px] font-bold uppercase ${
                      previewSkin === 'default' ? 'ui-btn-selected' : 'ui-btn-secondary'
                    }`}
                  >
                    Default
                  </button>
                  <button
                    type="button"
                    aria-pressed={previewSkin === 'mastery'}
                    onClick={() => setPreviewSkin('mastery')}
                    className={`ms-header ui-btn flex h-9 items-center justify-center gap-1 truncate px-2 text-[11px] font-bold uppercase ${
                      previewSkin === 'mastery' ? 'ui-btn-selected' : 'ui-btn-secondary'
                    }`}
                  >
                    <span className="truncate">{masterySkinName} ★</span>
                  </button>
                </div>

                {isViewingLockedMastery ? (
                  <div className="flex h-9 items-center justify-center border border-[var(--ui-locked-border)] bg-[var(--ui-locked-bg)] px-2 text-[10.5px] font-bold uppercase tracking-wider text-[var(--ui-locked-text)]">
                    Complete 3/3 Achievements to Equip
                  </div>
                ) : isViewingEquipped ? (
                  <div className="flex h-9 items-center justify-center border border-emerald-500/60 bg-emerald-950/20 px-2 text-[10.5px] font-bold uppercase tracking-wider text-emerald-300">
                    ✓ Currently Equipped
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => onSelectSkin(cid, previewSkin)}
                    className="ms-header ui-btn flex h-9 items-center justify-center px-3 text-[11px] font-bold uppercase tracking-wider"
                    style={{
                      borderColor: previewSkin === 'mastery' ? masteryDef.color : 'var(--ui-accent)',
                      color: '#060a12',
                      backgroundColor:
                        previewSkin === 'mastery' ? masteryDef.color : 'var(--ui-accent)',
                    }}
                  >
                    Equip {previewSkin === 'mastery' ? masterySkinName : 'Default Palette'}
                  </button>
                )}
              </div>

              {/* Active Mastery Bonus Status */}
              <div
                className="ui-panel-inner flex items-center justify-between gap-2 p-3"
                style={{
                  borderColor: isMastered ? masteryDef.color : 'var(--ui-locked-border)',
                  backgroundColor: isMastered ? 'var(--ui-panel-soft)' : 'var(--ui-locked-bg)',
                }}
              >
                <div className="min-w-0">
                  <div className="text-[10.5px] font-bold uppercase tracking-wider text-[var(--ui-text-dim)]">
                    Account-Wide Mastery Bonus
                  </div>
                  <div
                    className="mt-0.5 text-xs font-bold"
                    style={{ color: isMastered ? masteryDef.color : 'var(--ui-text)' }}
                  >
                    {masteryDef.bonusLabel}
                  </div>
                </div>
                <span
                  className="shrink-0 border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider"
                  style={{
                    borderColor: isMastered ? '#34d399' : 'var(--ui-locked-border)',
                    color: isMastered ? '#34d399' : 'var(--ui-locked-text)',
                    backgroundColor: '#060a12',
                  }}
                >
                  {isMastered ? 'ACTIVE' : 'LOCKED'}
                </span>
              </div>
            </div>

            {/* Right Column: Abilities, Combos, Signature Synergy & 3 Achievements */}
            <div className="flex flex-col gap-3 md:col-span-7">
              {/* Kit & Synergy Card */}
              <div className="ui-panel-inner flex flex-col gap-2.5 p-3.5">
                <div className="text-[11px] font-bold uppercase tracking-widest text-[var(--ui-text-dim)]">
                  Combat Kit & Signature Synergy
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div className="border border-[var(--ui-panel-edge)] bg-[#060a12] p-2.5">
                    <div
                      className="text-[10.5px] font-bold uppercase tracking-wider"
                      style={{ color: masteryDef.color }}
                    >
                      Active · {kit.activeName}
                    </div>
                    <p className="mt-1 text-[11px] leading-snug text-[var(--ui-text-dim)]">
                      {kit.activeDesc}
                    </p>
                  </div>
                  <div className="border border-[var(--ui-panel-edge)] bg-[#060a12] p-2.5">
                    <div
                      className="text-[10.5px] font-bold uppercase tracking-wider"
                      style={{ color: masteryDef.color }}
                    >
                      Super · {kit.superName}
                    </div>
                    <p className="mt-1 text-[11px] leading-snug text-[var(--ui-text-dim)]">
                      {kit.superDesc}
                    </p>
                  </div>
                </div>

                <div className="border border-[var(--ui-panel-edge)] bg-[#060a12] p-2.5">
                  <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#ECC978]">
                    Baseline Combo Loop
                  </div>
                  <p className="mt-1 text-[11px] leading-snug text-[var(--ui-text)]">
                    {kit.comboLoop}
                  </p>
                </div>

                {synergy && (
                  <div
                    className="border bg-[#060a12] p-2.5"
                    style={{ borderColor: synergy.color }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <span
                        className="text-[10.5px] font-bold uppercase tracking-wider"
                        style={{ color: synergy.color }}
                      >
                        Signature Synergy · {synergy.name}
                      </span>
                      <span className="text-[10px] text-[var(--ui-text-dim)]">
                        {SYNERGY_PERK_NAMES[synergy.perks[0]] ?? synergy.perks[0]} +{' '}
                        {SYNERGY_PERK_NAMES[synergy.perks[1]] ?? synergy.perks[1]}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] leading-snug text-[var(--ui-text)]">
                      {synergy.toast}
                    </p>
                  </div>
                )}
              </div>

              {/* 3 Mastery Achievements */}
              <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-widest text-[var(--ui-text-dim)]">
                <span>Mastery Achievements</span>
                <span className="tabular-nums" style={{ color: isMastered ? '#34d399' : masteryDef.color }}>
                  {progressInfo.completed}/{progressInfo.total} · {progressInfo.percent}%
                </span>
              </div>

              <div className="flex flex-col gap-2">
                {achievements.map((ach) => {
                  const current = Math.min(ach.target, progressMap[ach.id] ?? 0);
                  const completed = current >= ach.target;
                  const pct = Math.min(100, Math.round((current / ach.target) * 100));

                  return (
                    <div
                      key={ach.id}
                      className={`ui-card flex flex-col gap-1.5 p-3 ${
                        completed ? 'border-emerald-500/60 bg-emerald-950/15' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className={`flex h-5 w-5 items-center justify-center rounded-none border text-[11px] font-bold ${
                              completed
                                ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300'
                                : 'border-[var(--ui-panel-edge)] bg-[#060a12] text-[var(--ui-text-dim)]'
                            }`}
                          >
                            {completed ? '✓' : '·'}
                          </span>
                          <span className="text-xs font-bold text-[var(--ui-text)]">
                            {ach.title}
                          </span>
                        </div>
                        <span
                          className="text-[11px] font-bold tabular-nums"
                          style={{ color: completed ? '#34d399' : 'var(--ui-text-dim)' }}
                        >
                          {current} / {ach.target}
                        </span>
                      </div>

                      <p className="text-[11px] leading-snug text-[var(--ui-text-dim)]">
                        {ach.description}
                      </p>

                      <div className="h-1.5 w-full overflow-hidden border border-[#0B1020] bg-[var(--ui-panel-inset)]">
                        <div
                          className="h-full"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: completed ? '#34d399' : masteryDef.color,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Render View 1: 3-Panel Class Overview
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Operative Lockers"
      className="absolute inset-0 z-40 flex items-center justify-center bg-[#060910]/85 p-3 font-mono text-[var(--ui-text)] sm:p-5"
    >
      <div className="ui-panel flex h-[min(86dvh,640px)] w-full max-w-[1000px] flex-col overflow-hidden bg-[var(--ui-panel-bg)]">
        {/* Header (locked mode — NO top tab bar) */}
        <header className="flex shrink-0 items-center justify-between gap-2 border-b-2 border-[#0B1020] bg-[var(--ui-panel-inset)] px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="ui-tag shrink-0 border-[#ECC978] bg-[#060a12] px-2 py-0.5 text-[11px] font-bold uppercase tracking-widest text-[#ECC978]">
              Lockers
            </span>
            <h2 className="ms-header truncate text-base font-bold uppercase tracking-wider text-[var(--ui-text)] sm:text-lg">
              Operative Mastery & Skins
            </h2>
            <span className="hidden text-xs font-bold tabular-nums text-[var(--ui-text-dim)] sm:inline">
              {masteredCount}/{activeClasses.length} Mastered
            </span>
          </div>

          <button
            type="button"
            data-modal-cancel="true"
            onClick={onClose}
            className="ms-header ui-btn-secondary flex h-8 shrink-0 items-center gap-1.5 px-3 text-xs font-bold uppercase"
          >
            <span>Close</span>
            <InputGlyph keyboard="ESC" gamepad="B" gamepadConnected={gamepadConnected} />
          </button>
        </header>

        {/* 3 Side-by-Side Class Panels */}
        <div
          data-gamepad-scroll="true"
          className="grid flex-1 grid-cols-1 gap-4 overflow-y-auto p-4 md:grid-cols-3 md:p-5"
        >
          {activeClasses.map((cid, idx) => {
            const cardDef = CLASS_CARD_DEFS.find((c) => c.id === cid);
            const masteryDef = CLASS_MASTERY_DEFS[cid];
            const kit = CLASS_KIT_BREAKDOWNS[cid];
            const achievements = getAchievementsForClass(cid);
            const progressMap = classMasteryAchievements[cid] ?? {};
            const progressInfo = calculateClassMasteryProgress(cid, progressMap);
            const isMastered = masteredClasses.includes(cid) || progressInfo.isMastered;
            const equippedSkin = selectedSkin[cid] ?? 'default';

            return (
              <button
                key={cid}
                ref={(el) => {
                  panelRefs.current[idx] = el;
                }}
                type="button"
                data-gamepad-initial={idx === focusedPanelIdx ? 'true' : undefined}
                onFocus={() => setFocusedPanelIdx(idx)}
                onClick={() => openDetail(cid, idx)}
                className="ui-card group relative flex flex-col justify-between gap-3 p-4 text-left focus:outline-none"
                style={{
                  borderColor:
                    focusedPanelIdx === idx
                      ? masteryDef.color
                      : isMastered
                      ? masteryDef.color
                      : undefined,
                }}
              >
                {/* Top row: optional subtitle + mastered tag */}
                <div
                  className={`flex w-full items-center gap-2 ${
                    cardDef?.subtitle ? 'justify-between' : 'justify-end'
                  }`}
                >
                  {cardDef?.subtitle && (
                    <span
                      className="text-[11px] font-bold uppercase tracking-wider"
                      style={{ color: masteryDef.color }}
                    >
                      {cardDef.subtitle}
                    </span>
                  )}
                  {isMastered ? (
                    <span
                      className="ui-tag px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider"
                      style={{
                        borderColor: masteryDef.color,
                        color: masteryDef.color,
                        backgroundColor: '#060a12',
                      }}
                    >
                      ★ Mastered
                    </span>
                  ) : (
                    <span className="text-[10.5px] font-bold tabular-nums text-[var(--ui-text-dim)]">
                      {progressInfo.completed}/3
                    </span>
                  )}
                </div>

                {/* Equipped Skin Sprite Preview */}
                <div
                  className="mx-auto flex h-32 w-full items-center justify-center border-2 bg-[#060a12] p-2"
                  style={{
                    borderColor:
                      equippedSkin === 'mastery' ? masteryDef.color : 'var(--ui-panel-edge)',
                  }}
                >
                  <ClassSkinPreview
                    classId={cid}
                    skin={equippedSkin}
                    color={masteryDef.color}
                    size="sm"
                  />
                </div>

                {/* Name & Short Description */}
                <div className="flex flex-1 flex-col gap-1.5">
                  <div className="ms-header text-base font-bold uppercase tracking-wide text-[var(--ui-text)]">
                    {cardDef?.name ?? masteryDef.name}
                  </div>
                  <p className="text-[11.5px] leading-relaxed text-[var(--ui-text-dim)]">
                    {kit.shortBlurb}
                  </p>
                </div>

                {/* Bottom row: skin indicator + 3 bottom-right achievement progress icons */}
                <div className="mt-auto flex w-full items-end justify-between gap-2 border-t border-[var(--ui-panel-edge)] pt-2.5">
                  <span className="text-[10.5px] uppercase tracking-wider text-[var(--ui-text-dim)]">
                    {equippedSkin === 'mastery'
                      ? `★ ${getMasterySkinDef(cid)?.name ?? 'Mastery'}`
                      : 'Default'}
                  </span>

                  <div
                    className="flex items-center gap-1.5"
                    aria-label={`${masteryDef.name} mastery achievements: ${progressInfo.completed} of 3 complete`}
                  >
                    {achievements.map((ach) => {
                      const done = (progressMap[ach.id] ?? 0) >= ach.target;
                      return (
                        <span
                          key={ach.id}
                          title={`${ach.title}: ${done ? 'Complete' : `${Math.min(ach.target, progressMap[ach.id] ?? 0)}/${ach.target}`}`}
                          className="flex h-5 w-5 items-center justify-center rounded-none border text-[10px] font-bold"
                          style={{
                            borderColor: done ? masteryDef.color : 'var(--ui-locked-border)',
                            backgroundColor: done ? masteryDef.color : '#060a12',
                            color: done ? '#060a12' : 'var(--ui-locked-text)',
                          }}
                        >
                          {done ? '✓' : '·'}
                        </span>
                      );
                    })}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Footer hint bar */}
        <footer className="flex shrink-0 items-center justify-between border-t-2 border-[#0B1020] bg-[var(--ui-panel-inset)] px-4 py-2 text-[11px] uppercase tracking-wider text-[var(--ui-text-dim)]">
          <div className="flex items-center gap-2">
            {gamepadConnected ? (
              <span className="inline-flex h-[18px] items-center justify-center border border-[var(--ui-panel-edge)] bg-[#060a12] px-1.5 font-mono text-[10px] font-bold tracking-wider text-[var(--ui-text)]">
                D-PAD
              </span>
            ) : (
              <InputGlyph keyboard="← →" gamepadConnected={false} />
            )}
            <span>Select Operative</span>
          </div>
          <div className="flex items-center gap-2">
            <InputGlyph keyboard="ENTER" gamepad="A" gamepadConnected={gamepadConnected} />
            <span>Open Locker</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
