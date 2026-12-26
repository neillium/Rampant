import { useState } from 'react';
import { getBasePerkCatalog, getVaultPerkCatalog } from '../game/loot';
import {
  getPerkTierMeta,
  getTierProgressView,
  PerkProgressRecord,
} from '../game/perkLevels';
import { getCategoryLabel } from '../game/types';
import { PerkCategoryIcon } from './PerkCategoryIcon';
import { PerkClassBadge } from './PerkClassBadge';
import { PixelIcon } from './PixelIcon';
import { ProgressDots } from './ProgressDots';

type PerkFilter = 'all' | 'shared' | 'conduit' | 'firewall' | 'glitch' | 'compiler';

const FILTER_TABS: ReadonlyArray<{ id: PerkFilter; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'shared', label: 'Shared' },
  { id: 'conduit', label: 'Conduit' },
  { id: 'firewall', label: 'Firewall' },
  { id: 'glitch', label: 'Glitch' },
  { id: 'compiler', label: 'Compiler' },
];

interface CollectionScreenProps {
  unlockedPerkKeys: readonly string[];
  perkProgress: Record<string, PerkProgressRecord>;
  onBack: () => void;
  embedded?: boolean;
}

const BASE_PERKS = getBasePerkCatalog();
const VAULT_PERKS = getVaultPerkCatalog();

function matchesFilter(classId: string | undefined, filter: PerkFilter): boolean {
  if (filter === 'all') return true;
  if (filter === 'shared') return !classId;
  return classId === filter;
}

export function CollectionScreen({
  unlockedPerkKeys,
  perkProgress,
  onBack,
  embedded = false,
}: CollectionScreenProps) {
  const [filter, setFilter] = useState<PerkFilter>('all');
  const unlockedSet = new Set(unlockedPerkKeys);
  const isBaseUnlocked = (baseId: string) =>
    Boolean(perkProgress[baseId]) ||
    unlockedSet.has(`${baseId}:common`) ||
    unlockedSet.has(`${baseId}:rare`) ||
    unlockedSet.has(`${baseId}:epic`) ||
    unlockedSet.has(`${baseId}:legendary`);

  const filteredVault = VAULT_PERKS.filter((p) => matchesFilter(p.classId, filter));
  const filteredBase = BASE_PERKS.filter((p) => matchesFilter(p.classId, filter));
  const unlockedVaultCount = filteredVault.filter((p) => isBaseUnlocked(p.baseId)).length;

  const content = (
    <div
      className={
        embedded
          ? 'flex h-full min-h-0 w-full flex-col font-mono text-[#ECE6D4]'
          : 'px-panel relative z-10 flex max-h-[92dvh] w-full max-w-[520px] flex-col rounded-none border-2 border-neutral-700 bg-[#0b101a]/95 p-5'
      }
    >
        {/* Top bar */}
        <div
          className={`flex shrink-0 items-center justify-between gap-3 border-b-2 border-neutral-800 ${
            embedded ? 'pb-2.5' : 'pb-3.5'
          }`}
        >
          {!embedded ? (
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to upgrades"
              className="px-btn flex h-10 w-10 items-center justify-center rounded-none border-2 border-neutral-600 bg-[#090d16] text-neutral-300 transition hover:border-neutral-400 hover:text-[#ECE6D4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--fx-primary)]"
            >
              <PixelIcon name="arrow-left" className="h-4.5 w-4.5" />
            </button>
          ) : (
            <div className="hidden sm:block" aria-hidden="true" />
          )}

          <div className={embedded ? 'text-left sm:flex sm:items-baseline sm:gap-3' : 'text-center'}>
            <h2 className="ms-header px-text-shadow text-lg tracking-wider text-[#ECE6D4]">
              Perk Collection
            </h2>
            <p className="mt-0.5 font-mono text-[14px] tabular-nums" style={{ color: 'var(--fx-primary)' }}>
              {unlockedVaultCount}/{filteredVault.length} Vault Perks Unlocked
            </p>
          </div>

          <div className="w-10" aria-hidden="true" />
        </div>

        {/* Class filter tabs */}
        <div
          role="tablist"
          aria-label="Filter perks by class"
          className={`px-panel-inner mt-3 grid shrink-0 gap-1 rounded-none border border-neutral-800 bg-[#070a12] p-1 ${
            embedded ? 'grid-cols-3 sm:grid-cols-6' : 'grid-cols-3'
          }`}
        >
          {FILTER_TABS.map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(tab.id)}
                style={active ? { borderColor: 'var(--fx-primary)', color: '#ECE6D4' } : undefined}
                className={`ms-header h-8 rounded-none border px-1 text-[12px] font-bold uppercase tracking-wide transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--fx-primary)] ${
                  active
                    ? 'bg-[#101726]'
                    : 'border-transparent bg-transparent text-neutral-400 hover:text-neutral-200'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="-mx-2 mt-2 flex-1 space-y-5 overflow-y-auto px-2 py-2">
          {/* Perk Unlock Pool (preserves 4-tier rarity colors) */}
          <section aria-label="Vault perks">
            <div className="mb-2 flex items-center justify-between font-mono text-[14px] font-semibold">
              <span className="inline-flex items-center gap-1.5 text-[#ECE6D4]">
                <PixelIcon name="lock-open" className="h-3.5 w-3.5" style={{ color: 'var(--fx-primary)' }} />
                Perk Unlock Pool
              </span>
              <span className="text-[13px] font-normal text-neutral-400">
                Extract to unlock
              </span>
            </div>

            {filteredVault.length > 0 ? (
            <div className={`grid gap-2 ${embedded ? 'grid-cols-2 lg:grid-cols-3' : 'grid-cols-2'}`}>
              {filteredVault.map((entry) => {
                const isUnlocked = isBaseUnlocked(entry.baseId);
                const activeTier = perkProgress[entry.baseId]?.tier ?? entry.tier;
                const meta = getPerkTierMeta(isUnlocked ? activeTier : entry.tier);

                if (!isUnlocked) {
                  return (
                    <div
                      key={entry.key}
                      aria-label={`Locked ${meta.label} perk`}
                      className="px-panel-inner flex items-center gap-2.5 rounded-none border border-neutral-800 bg-[#070a12] p-2.5"
                    >
                      <div className="px-slot flex h-9 w-9 shrink-0 items-center justify-center rounded-none border border-neutral-800 bg-[#04060b]">
                        <PerkCategoryIcon
                          category={entry.category}
                          color="#262626"
                          className="h-4.5 w-4.5 brightness-75"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1 font-mono text-[12px] font-semibold text-neutral-500">
                          <PixelIcon name="lock" className="h-2.5 w-2.5" />
                          <span>{meta.label}</span>
                        </div>
                        <div className="mt-1 h-2 w-18 bg-neutral-900" aria-hidden="true" />
                        <div className="mt-1 flex items-center justify-between gap-1 font-mono text-[12px] text-neutral-600">
                          <span>Locked</span>
                          <PerkClassBadge classId={entry.classId} compact />
                        </div>
                      </div>
                    </div>
                  );
                }

                const saved = perkProgress[entry.baseId];
                const progress = getTierProgressView(activeTier, saved?.xp ?? 0);
                const nextMeta = progress.nextTierMeta;

                return (
                  <div
                    key={entry.key}
                    style={{ borderColor: meta.border, backgroundColor: meta.bg }}
                    className="px-panel-inner flex items-center gap-2.5 rounded-none border p-2.5"
                  >
                    <div
                      className="px-slot flex h-9 w-9 shrink-0 items-center justify-center rounded-none bg-[#070a12]"
                      style={{ border: `1px solid ${meta.border}` }}
                    >
                      <PerkCategoryIcon
                        category={entry.category}
                        color={meta.color}
                        className="h-4.5 w-4.5"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-mono text-[12px] font-bold" style={{ color: meta.color }}>
                          {meta.label}
                        </span>
                        <PerkClassBadge classId={entry.classId} compact />
                      </div>
                      <div className="truncate font-mono text-[14px] font-bold leading-tight text-[#ECE6D4]">
                        {entry.name}
                      </div>
                      <div className="truncate font-mono text-[12px] text-neutral-300">
                        {entry.summary}
                      </div>
                      {progress.xpRequired !== null ? (
                        <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11.5px] leading-none text-neutral-300 tabular-nums">
                          <ProgressDots
                            pct={progress.pct}
                            color={nextMeta?.color ?? meta.color}
                            size="sm"
                            label={`${entry.name} progress to ${nextMeta?.label ?? 'next tier'}`}
                          />
                          <span>
                            {Math.floor(progress.currentXp)}/{progress.xpRequired} ({Math.round(progress.pct)}%)
                          </span>
                        </div>
                      ) : (
                        <div
                          className="mt-1 text-[11.5px] font-semibold leading-none"
                          style={{ color: meta.color }}
                        >
                          {meta.label} · Max Rank
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
            ) : (
              <p className="px-panel-inner border border-neutral-800 bg-[#070a12] px-3 py-3 font-mono text-[13px] text-neutral-400">
                No perks in this filter yet.
              </p>
            )}
          </section>

          {/* All Core Perks */}
          <section aria-label="Core perk catalog">
            <div className="mb-2 flex items-center justify-between font-mono text-[14px] font-semibold">
              <span className="text-[#ECE6D4]">All Perks</span>
              <span className="text-[13px] font-normal text-neutral-400">
                {filteredBase.length} total
              </span>
            </div>

            <div className={embedded ? 'grid grid-cols-1 gap-2 lg:grid-cols-2' : 'space-y-1.5'}>
              {filteredBase.map((bp) => {
                const isVaultOnly = bp.defaultTier === 'purple' || bp.defaultTier === 'exotic';
                const hasAnyUnlock = isBaseUnlocked(bp.baseId);
                const lockedSilhouette = isVaultOnly && !hasAnyUnlock;
                const meta = getPerkTierMeta(perkProgress[bp.baseId]?.tier ?? bp.defaultTier);

                if (lockedSilhouette) {
                  return (
                    <div
                      key={bp.baseId}
                      aria-label="Locked perk"
                      className="px-panel-inner flex items-center gap-3 rounded-none border border-neutral-800 bg-[#070a12] px-3 py-2"
                    >
                      <div className="px-slot flex h-8 w-8 shrink-0 items-center justify-center rounded-none border border-neutral-800 bg-[#04060b]">
                        <PerkCategoryIcon
                          category={bp.category}
                          color="#262626"
                          className="h-4 w-4 brightness-75"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="h-2 w-24 bg-neutral-900" aria-hidden="true" />
                        <div className="mt-1 flex items-center gap-1 font-mono text-[12px] text-neutral-600">
                          <PixelIcon name="lock" className="h-2.5 w-2.5" />
                          <span>Extract to unlock</span>
                        </div>
                      </div>
                    </div>
                  );
                }

                const activeTier = perkProgress[bp.baseId]?.tier ?? bp.defaultTier;
                const xpVal = perkProgress[bp.baseId]?.xp ?? 0;
                const progress = getTierProgressView(activeTier, xpVal);
                const nextMeta = progress.nextTierMeta;

                return (
                  <div
                    key={bp.baseId}
                    className="px-panel-inner flex items-center gap-3 rounded-none border border-neutral-800 bg-[#090d16] px-3 py-2"
                  >
                    <div
                      className="px-slot flex h-8 w-8 shrink-0 items-center justify-center rounded-none border bg-[#070a12]"
                      style={{ borderColor: meta.border }}
                    >
                      <PerkCategoryIcon
                        category={bp.category}
                        color={meta.color}
                        className="h-4 w-4"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate font-mono text-[14px] font-bold text-[#ECE6D4]">
                          {bp.name}
                        </span>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <span
                            className="font-mono text-[11.5px] font-bold"
                            style={{ color: meta.color }}
                          >
                            {meta.label}
                          </span>
                          <PerkClassBadge classId={bp.classId} compact />
                          <span className="font-mono text-[12px] text-neutral-400">
                            {getCategoryLabel(bp.category, bp.classId)}
                          </span>
                        </div>
                      </div>
                      <div className="truncate font-mono text-[13px] text-neutral-300">
                        {bp.summary}
                      </div>
                      {progress.xpRequired !== null ? (
                        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11.5px] leading-none text-neutral-300 tabular-nums">
                          <ProgressDots
                            pct={progress.pct}
                            color={nextMeta?.color ?? meta.color}
                            size="sm"
                            label={`${bp.name} progress to ${nextMeta?.label ?? 'next tier'}`}
                          />
                          <span>
                            {Math.floor(progress.currentXp)}/{progress.xpRequired} XP ({Math.round(progress.pct)}%{nextMeta ? ` → ${nextMeta.label}` : ''})
                          </span>
                        </div>
                      ) : (
                        <div
                          className="mt-1 text-[11.5px] font-semibold leading-none"
                          style={{ color: meta.color }}
                        >
                          {meta.label} · Max Rank
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
    </div>
  );

  if (embedded) return content;

  return (
    <div className="ms-menu-bg safe-top safe-bottom absolute inset-0 z-30 flex items-center justify-center overflow-hidden px-4 font-mono text-[#ECE6D4]">
      <div aria-hidden="true" className="ms-menu-glitch absolute inset-0 z-0" />
      {content}
    </div>
  );
}
