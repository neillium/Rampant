import type { ClassId } from '../game/classes';

interface PerkClassBadgeProps {
  classId?: ClassId;
  compact?: boolean;
}

const BADGE_STYLES: Record<'shared' | ClassId, { label: string; color: string; border: string; bg: string }> = {
  shared: {
    label: 'CORE',
    color: '#94a3b8',
    border: 'rgba(148, 163, 184, 0.32)',
    bg: 'rgba(15, 23, 42, 0.72)',
  },
  conduit: {
    label: 'CONDUIT',
    color: '#22d3ee',
    border: 'rgba(34, 211, 238, 0.48)',
    bg: 'rgba(8, 30, 40, 0.85)',
  },
  firewall: {
    label: 'FIREWALL',
    color: '#C9A24A',
    border: 'rgba(201, 162, 74, 0.56)',
    bg: 'rgba(32, 24, 10, 0.85)',
  },
  glitch: {
    label: 'GLITCH',
    color: '#c084fc',
    border: 'rgba(192, 132, 252, 0.48)',
    bg: 'rgba(28, 16, 40, 0.85)',
  },
  compiler: {
    label: 'COMPILER',
    color: '#34d399',
    border: 'rgba(52, 211, 153, 0.48)',
    bg: 'rgba(10, 32, 24, 0.85)',
  },
};

export function PerkClassBadge({ classId, compact = false }: PerkClassBadgeProps) {
  const meta = BADGE_STYLES[classId ?? 'shared'];
  return (
    <span
      className={`px-tag inline-flex shrink-0 items-center rounded-none border font-mono font-bold uppercase leading-none tracking-wider ${
        compact ? 'px-1 py-0.5 text-[11px]' : 'px-1.5 py-0.5 text-[11px]'
      }`}
      style={{
        color: meta.color,
        borderColor: meta.border,
        backgroundColor: meta.bg,
      }}
    >
      {meta.label}
    </span>
  );
}
