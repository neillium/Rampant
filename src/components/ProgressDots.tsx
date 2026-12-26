interface ProgressDotsProps {
  /** Progress percentage from 0 to 100. */
  pct: number;
  /** Fill color matching the perk tier or rarity. */
  color: string;
  /** Number of dots (defaults to 5 = 20% per dot). */
  count?: number;
  /** Visual scale for tight HUD slots vs menu lists. */
  size?: 'xs' | 'sm';
  /** Accessible label for screen readers. */
  label?: string;
}

/**
 * Renders 4–5 crisp square pixel pips (default 5 pips, each representing 20%).
 */
export function ProgressDots({
  pct,
  color,
  count = 5,
  size = 'sm',
  label,
}: ProgressDotsProps) {
  const clamped = Math.max(0, Math.min(100, Number.isFinite(pct) ? pct : 0));
  const step = 100 / count;
  const dotCls = size === 'xs' ? 'h-[3px] w-[3px]' : 'h-[6px] w-[6px] border border-[#0B1020]';
  const gapCls = size === 'xs' ? 'gap-[1px]' : 'gap-[3px]';

  return (
    <span
      className={`inline-flex items-center ${gapCls}`}
      role={label ? 'progressbar' : undefined}
      aria-label={label}
      aria-valuenow={label ? Math.round(clamped) : undefined}
      aria-valuemin={label ? 0 : undefined}
      aria-valuemax={label ? 100 : undefined}
      aria-hidden={label ? undefined : true}
    >
      {Array.from({ length: count }).map((_, i) => {
        const start = i * step;
        const end = (i + 1) * step;
        const isFilled = clamped >= end;
        const isPartial = !isFilled && clamped > start;
        const fillFraction = isPartial ? Math.max(0.25, (clamped - start) / step) : 0;

        return (
          <span
            key={i}
            className={`${dotCls} shrink-0 rounded-none`}
            style={
              isFilled
                ? {
                    backgroundColor: color,
                    boxShadow:
                      size === 'sm' ? 'inset 1px 1px 0 rgba(255,255,255,0.45)' : undefined,
                  }
                : isPartial
                ? {
                    backgroundColor: color,
                    opacity: 0.3 + fillFraction * 0.45,
                  }
                : {
                    backgroundColor: 'rgba(255, 255, 255, 0.14)',
                  }
            }
          />
        );
      })}
    </span>
  );
}
