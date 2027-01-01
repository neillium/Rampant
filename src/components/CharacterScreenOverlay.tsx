import { useEffect, useRef, useState } from 'react';
import conduitPixelSpriteUrl from '../assets/images/conduit_px_front_rifle.png';
import type { ClassId } from '../game/classes';
import { CLASS_MASTERY_DEFS } from '../game/classes';
import { calculateClassMasteryProgress, getAchievementsForClass } from '../game/classMastery';
import {
  getMasterySkinDef,
  getMasterySkinId,
  getSkinnedSprite,
  subscribeSkinMasksReady,
} from '../game/characterSkins';
import { getFirewallPortraitUrl } from '../game/firewallSprites';
import { getGlitchPortraitUrl } from '../game/glitchSprites';
import { InputGlyph } from './InputGlyph';
import { PixelIcon } from './PixelIcon';

interface CharacterScreenOverlayProps {
  classId: ClassId;
  achievementsProgress?: Record<string, number>;
  isMastered: boolean;
  isSkinUnlocked: boolean;
  selectedSkin: 'default' | 'mastery';
  onSelectSkin: (skin: 'default' | 'mastery') => void;
  onClose: () => void;
  gamepadConnected?: boolean;
}

function getPreviewPortraitUrl(classId: ClassId): string {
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
}: {
  classId: ClassId;
  skin: 'default' | 'mastery';
  color?: string;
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
    const canvas = canvasRef.current;
    if (!canvas) return;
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
        className="h-16 w-16"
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
      className="h-24 w-28 object-contain"
      style={{ imageRendering: 'pixelated' }}
    />
  );
}

export function CharacterScreenOverlay({
  classId,
  achievementsProgress = {},
  isMastered,
  isSkinUnlocked,
  selectedSkin,
  onSelectSkin,
  onClose,
  gamepadConnected = false,
}: CharacterScreenOverlayProps) {
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const masteryDef = CLASS_MASTERY_DEFS[classId];
  const defs = getAchievementsForClass(classId);
  const progressInfo = calculateClassMasteryProgress(classId, achievementsProgress);

  useEffect(() => {
    overlayRef.current?.focus();
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Backspace') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [onClose]);

  return (
    <div
      ref={overlayRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label={`${masteryDef?.name ?? classId} Character Mastery`}
      className="absolute inset-0 z-50 flex items-center justify-center bg-[color-mix(in_srgb,var(--ui-bg)_85%,black)] p-4 font-mono text-[var(--ui-text)] backdrop-blur-sm sm:p-6"
    >
      <div className="ui-panel flex h-[min(85dvh,700px)] w-full max-w-[900px] flex-col overflow-hidden bg-[var(--ui-panel-bg)] shadow-2xl">
        {/* Header */}
        <header className="flex shrink-0 items-center justify-between gap-2 border-b-2 border-[var(--ui-outline)] bg-[var(--ui-panel-inset)] px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className="ui-tag shrink-0 px-2 py-0.5 font-mono text-xs font-bold uppercase tracking-widest"
              style={{
                borderColor: masteryDef?.color,
                color: masteryDef?.color,
                backgroundColor: 'var(--ui-bg)',
              }}
            >
              {isMastered ? '★ MASTERED' : `${progressInfo.completed}/${progressInfo.total} ACHIEVED`}
            </span>
            <h2 className="ms-header truncate text-lg font-bold uppercase tracking-wider text-[var(--ui-text)]">
              {masteryDef?.name} Character Record
            </h2>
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

        {/* Content Body */}
        <div
          data-gamepad-scroll="true"
          className="grid flex-1 grid-cols-1 gap-4 overflow-y-auto p-4 md:grid-cols-12 md:p-6"
        >
          {/* Left Column: Preview + Skin Selector */}
          <div className="flex flex-col gap-4 md:col-span-5">
            <div className="ui-panel-inner flex flex-1 flex-col items-center justify-center p-6 text-center">
              <div
                className="relative mb-4 flex h-32 w-36 items-center justify-center border-2 bg-[var(--ui-bg)] p-2"
                style={{
                  borderColor: selectedSkin === 'mastery' ? masteryDef?.color : 'var(--ui-outline)',
                }}
              >
                <div
                  className="pointer-events-none absolute inset-0 opacity-15"
                  style={{
                    backgroundColor: masteryDef?.color,
                  }}
                />
                <div className="relative z-10 flex items-center justify-center">
                  <ClassSkinPreview classId={classId} skin={selectedSkin} color={masteryDef?.color} />
                </div>
                {selectedSkin === 'mastery' && (
                  <span
                    className="absolute right-1.5 top-1 z-10 text-sm"
                    style={{ color: masteryDef?.color }}
                  >
                    ★
                  </span>
                )}
              </div>

              <div className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--ui-text-dim)]">
                {selectedSkin === 'mastery'
                  ? getMasterySkinDef(classId)?.name ?? 'Mastery Recolor'
                  : 'Default Palette'}
              </div>
              <div className="mt-3 font-mono text-sm font-bold uppercase tracking-wider text-[var(--ui-text)]">
                Mastery Bonus
              </div>
              <div className="mt-1 font-mono text-xs font-semibold" style={{ color: masteryDef?.color }}>
                {masteryDef?.bonusLabel}
              </div>
            </div>

            {/* Skin Selector */}
            <div className="ui-panel-inner p-4">
              <div className="mb-2.5 flex items-center justify-between gap-2 font-mono text-xs font-bold uppercase tracking-wider text-[var(--ui-text-dim)]">
                <span>Operative Skin</span>
                <span>{isSkinUnlocked ? 'Unlocked' : 'Locked (3/3)'}</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  data-gamepad-initial="true"
                  aria-pressed={selectedSkin === 'default'}
                  onClick={() => onSelectSkin('default')}
                  className={`ms-header ui-btn flex h-10 items-center justify-center gap-1.5 px-3 text-xs font-bold uppercase ${
                    selectedSkin === 'default' ? 'ui-btn-selected' : 'ui-btn-secondary'
                  }`}
                >
                  Default
                </button>
                <button
                  type="button"
                  disabled={!isSkinUnlocked}
                  aria-pressed={selectedSkin === 'mastery'}
                  onClick={() => onSelectSkin('mastery')}
                  className={`ms-header ui-btn flex h-10 items-center justify-center gap-1.5 px-3 text-xs font-bold uppercase ${
                    selectedSkin === 'mastery' ? 'ui-btn-selected' : 'ui-btn-secondary'
                  } ${!isSkinUnlocked ? 'cursor-not-allowed opacity-40' : ''}`}
                >
                  <span>{isSkinUnlocked ? 'Mastery ★' : 'Locked ★'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Right Column: 3 Achievement Cards */}
          <div className="flex flex-col gap-3 md:col-span-7">
            <div className="font-mono text-xs font-bold uppercase tracking-widest text-[var(--ui-text-dim)]">
              Mastery Achievements ({progressInfo.completed}/{progressInfo.total})
            </div>

            <div className="flex flex-col gap-3">
              {defs.map((ach) => {
                const current = Math.min(ach.target, achievementsProgress[ach.id] ?? 0);
                const completed = current >= ach.target;
                const pct = Math.min(100, Math.round((current / ach.target) * 100));

                return (
                  <div
                    key={ach.id}
                    className={`ui-card flex flex-col gap-2 p-3.5 ${
                      completed ? 'border-emerald-500/50 bg-emerald-950/10' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`flex h-6 w-6 items-center justify-center rounded-none border text-xs font-bold ${
                            completed
                              ? 'border-emerald-500 bg-emerald-500/20 text-emerald-400'
                              : 'border-[var(--ui-outline)] bg-[var(--ui-bg)] text-[var(--ui-text-dim)]'
                          }`}
                        >
                          {completed ? '✓' : '•'}
                        </span>
                        <span className="font-mono text-sm font-bold text-[var(--ui-text)]">
                          {ach.title}
                        </span>
                      </div>
                      <span
                        className="font-mono text-xs font-bold tabular-nums"
                        style={{ color: completed ? '#34d399' : 'var(--ui-text-dim)' }}
                      >
                        {current} / {ach.target}
                      </span>
                    </div>

                    <p className="font-mono text-xs leading-relaxed text-[var(--ui-text-dim)]">
                      {ach.description}
                    </p>

                    {/* Progress Bar */}
                    <div className="h-1.5 w-full overflow-hidden bg-[var(--ui-panel-inset)]">
                      <div
                        className="h-full transition-all duration-300"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: completed ? '#34d399' : 'var(--ui-accent)',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Mastery Reward Status Banner */}
            <div
              className={`ui-panel-inner flex items-center justify-between p-3.5 ${
                isMastered
                  ? 'border-emerald-500 bg-emerald-950/20 text-emerald-300'
                  : 'border-[var(--ui-locked-border)] bg-[var(--ui-locked-bg)] text-[var(--ui-locked-text)]'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <span className="text-lg">★</span>
                <div>
                  <div className="font-mono text-xs font-bold uppercase tracking-wider">
                    {isMastered ? 'Class Mastered & Skin Unlocked' : 'Mastery In Progress'}
                  </div>
                  <div className="font-mono text-[11px] opacity-80">
                    {isMastered
                      ? `Active Bonus: ${masteryDef?.bonusLabel}`
                      : 'Complete all 3 achievements to unlock permanent stats & skin'}
                  </div>
                </div>
              </div>
              <div className="font-mono text-sm font-bold tabular-nums">
                {progressInfo.percent}%
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
