import { ReactNode, useEffect, useRef, useState } from 'react';
import {
  getPerkTierStacks,
  getTierProgressView,
  rarityToPerkTier,
} from '../game/perkLevels';
import type { AcquiredPerk } from '../game/types';
import { PerkCategoryIcon } from './PerkCategoryIcon';
import { PixelIcon } from './PixelIcon';

/** Fixed base row height in px used for uniform rows and whole-row snap calculations. */
export const UPGRADE_ROW_HEIGHT = 64;

interface UpgradeRowProps {
  perk: AcquiredPerk;
}

/**
 * Shared fixed-height upgrade row for the Pause menu and Extracted (results) screen.
 * Strictly visual: displays existing perk fields using the unified ui-* token kit,
 * 1px outlines, zero gradients/blur/glow, and no ellipsis truncation on names.
 */
export function UpgradeRow({ perk }: UpgradeRowProps) {
  const prog = getTierProgressView(rarityToPerkTier(perk.rarity), perk.xp ?? 0);
  const tier = prog.tier;
  const meta = prog.tierMeta;
  const stacks = perk.stacks ?? getPerkTierStacks(tier);
  const nextMeta = prog.nextTierMeta;
  const hasProgress = Boolean(perk.isStartingPerk);
  const isDiscovery = Boolean(perk.unsecured);
  const effectChips = perk.summary
    .split(' · ')
    .map((part) => part)
    .filter((part) => part.length > 0);

  return (
    <div
      data-upgrade-row="true"
      className="snap-start bg-[var(--ui-panel)] font-mono"
      style={{
        minHeight: `${UPGRADE_ROW_HEIGHT}px`,
        borderTop: '1px solid var(--ui-outline)',
        borderRight: '1px solid var(--ui-outline)',
        borderBottom: '1px solid var(--ui-outline)',
        borderLeft: isDiscovery
          ? '1px solid var(--ui-warn)'
          : '1px solid var(--ui-outline)',
      }}
    >
      <div className="flex items-start gap-2.5 px-2.5 py-2">
        {/* LEFT: 40px icon with rarity frame + optional brass discovery lock badge */}
        <div
          className="relative flex h-10 w-10 shrink-0 items-center justify-center bg-[var(--ui-bg)]"
          style={{ border: `1px solid ${meta.border}` }}
        >
          <PerkCategoryIcon
            category={perk.category}
            color={meta.color}
            className="h-5 w-5"
          />
          {isDiscovery && (
            <span
              className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center bg-[var(--ui-warn-bg)]"
              style={{ border: '1px solid var(--ui-outline)' }}
            >
              <PixelIcon
                name="lock"
                className="h-2.5 w-2.5"
                style={{ color: 'var(--ui-warn)' }}
              />
            </span>
          )}
        </div>

        {/* RIGHT: Name + stack chip, rarity + effect chips, optional bottom progress */}
        <div className="min-w-0 flex-1">
          {/* LINE 1: Name (wraps up to 2 lines, never ellipsis) + stack count chip */}
          <div className="flex items-start justify-between gap-2">
            <span
              className="min-w-0 flex-1 break-words text-[13px] font-bold leading-[16px] text-[var(--ui-text)]"
              style={{
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden',
                textOverflow: 'clip',
              }}
            >
              {perk.name}
            </span>
            <span
              className="shrink-0 whitespace-nowrap bg-[var(--ui-panel-inset)] px-1.5 py-[1px] text-[11px] font-bold leading-[14px] tabular-nums"
              style={{
                color: meta.color,
                border: '1px solid var(--ui-outline)',
              }}
            >
              x{stacks}
            </span>
          </div>

          {/* LINE 2: Rarity word + effect text split on " · " as wrapped chips */}
          <div className="mt-1 flex flex-wrap items-center gap-1">
            <span
              className="shrink-0 text-[11px] font-bold leading-[14px]"
              style={{ color: meta.color }}
            >
              {meta.label}
            </span>
            {effectChips.map((chip, idx) => (
              <span
                key={`${perk.id}-chip-${idx}`}
                className="inline-flex items-center bg-[var(--ui-panel-inset)] px-1.5 py-[1px] text-[11px] leading-[14px] tabular-nums text-[var(--ui-text-dim)]"
                style={{ border: '1px solid var(--ui-outline)' }}
              >
                {chip}
              </span>
            ))}
          </div>

          {/* PROGRESS: Slim 4px bar + one non-wrapping line (only for perks that have progress) */}
          {hasProgress && (
            <div className="mt-1.5">
              <div
                className="ui-bar-slim w-full"
                role="progressbar"
                aria-label={`${perk.name} progress to ${nextMeta?.label ?? 'max tier'}`}
                aria-valuenow={Math.round(prog.xpRequired !== null ? prog.pct : 100)}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className="ui-bar-slim-fill"
                  style={{
                    width: `${prog.xpRequired !== null ? Math.max(0, Math.min(100, prog.pct)) : 100}%`,
                    backgroundColor: nextMeta?.color ?? meta.color,
                  }}
                />
              </div>
              <div
                className="mt-0.5 whitespace-nowrap text-[11px] leading-[14px] tabular-nums"
                style={{ color: prog.xpRequired !== null ? 'var(--ui-text-dim)' : meta.color }}
              >
                {prog.xpRequired !== null
                  ? `${Math.floor(prog.currentXp)} / ${prog.xpRequired} · ${Math.round(prog.pct)}% to ${nextMeta?.label ?? ''}`
                  : `${meta.label} · MAX`}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

interface PixelScrollListProps {
  children: ReactNode;
  ariaLabel: string;
  className?: string;
  contentClassName?: string;
  /** When true, constrains the scrollable viewport height to a whole number of child rows. */
  snapWholeRows?: boolean;
  /** Reports whether the list currently overflows vertically. */
  onOverflowChange?: (overflowing: boolean) => void;
}

/**
 * Internal scrollable container with crisp pixel scrollbar, row-boundary scroll-snap,
 * keyboard/gamepad scroll attribute, optional whole-row viewport sizing, and a compact
 * down-arrow "more" indicator when additional items sit below the fold.
 */
export function PixelScrollList({
  children,
  ariaLabel,
  className = '',
  contentClassName = 'flex flex-col gap-1.5',
  snapWholeRows = false,
  onOverflowChange,
}: PixelScrollListProps) {
  const outerRef = useRef<HTMLDivElement | null>(null);
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const [hasMoreBelow, setHasMoreBelow] = useState(false);
  const [maxViewportPx, setMaxViewportPx] = useState<number | null>(null);
  const lastOverflowRef = useRef<boolean | null>(null);

  useEffect(() => {
    const scroller = scrollerRef.current;
    const outer = outerRef.current;
    const content = contentRef.current;
    if (!scroller || !outer || !content) return;

    const measure = () => {
      // Reserve space for the bottom arrow bar only when evaluating whole rows if overflowing
      const available = outer.clientHeight;
      if (snapWholeRows && available > 0 && content.children.length > 0) {
        const indicatorH = 18;
        const rawOverflow = content.scrollHeight > available + 1;
        const budget = rawOverflow ? Math.max(0, available - indicatorH) : available;
        const childrenArr = Array.from(content.children) as HTMLElement[];
        let fitHeight = 0;
        for (let i = 0; i < childrenArr.length; i++) {
          const el = childrenArr[i];
          const bottom = el.offsetTop + el.offsetHeight;
          if (bottom <= budget + 1) {
            fitHeight = bottom;
          } else {
            break;
          }
        }
        if (rawOverflow && fitHeight > 0) {
          setMaxViewportPx(fitHeight);
        } else {
          setMaxViewportPx(null);
        }
      } else {
        setMaxViewportPx(null);
      }

      const overflowing = scroller.scrollHeight > scroller.clientHeight + 2;
      const more = scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight > 2;
      setHasMoreBelow(more);
      if (lastOverflowRef.current !== overflowing) {
        lastOverflowRef.current = overflowing;
        onOverflowChange?.(overflowing);
      }
    };

    const raf = requestAnimationFrame(measure);
    const ro = new ResizeObserver(() => measure());
    ro.observe(outer);
    ro.observe(content);
    scroller.addEventListener('scroll', measure, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      scroller.removeEventListener('scroll', measure);
    };
  }, [snapWholeRows, onOverflowChange, children]);

  return (
    <div ref={outerRef} className={`flex min-h-0 flex-1 flex-col ${className}`}>
      <div
        ref={scrollerRef}
        role="region"
        aria-label={ariaLabel}
        tabIndex={0}
        data-gamepad-scroll="true"
        className="ui-pixel-scroll min-h-0 flex-1 snap-y snap-mandatory overflow-y-auto pr-1"
        style={maxViewportPx !== null ? { maxHeight: `${maxViewportPx}px` } : undefined}
      >
        <div ref={contentRef} className={`relative ${contentClassName}`}>
          {children}
        </div>
      </div>
      {hasMoreBelow && (
        <div
          aria-hidden="true"
          className="pointer-events-none flex h-[18px] shrink-0 items-center justify-center bg-[var(--ui-panel-inset)]"
          style={{ borderTop: '1px solid var(--ui-outline)' }}
        >
          <PixelIcon
            name="chevron-down"
            className="h-3 w-3"
            style={{ color: 'var(--ui-text-dim)' }}
          />
        </div>
      )}
    </div>
  );
}

/** Tracks whether viewport is >= 900px so two-column / stacked layouts mount one DOM copy of every button. */
export function useIsWideLayout(): boolean {
  const [isWide, setIsWide] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 900px)').matches : true
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(min-width: 900px)');
    const onChange = (e: MediaQueryListEvent) => setIsWide(e.matches);
    setIsWide(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return isWide;
}
