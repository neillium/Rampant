import { useEffect, useState } from 'react';
import { CHARACTER_SKINS, getSkinDef, isSkinClassId } from '../game/characterSkins';
import type { GameEngine, RunTelemetry } from '../game/engine';
import { getFactionRank } from '../game/factions';
import { PERK_TIER_META, rarityToPerkTier } from '../game/perkLevels';
import type { LairIndex } from '../game/sectorMap';
import type { HudSnapshot, Rarity } from '../game/types';
import { getWeaponMutatorInfo } from '../game/weapons';

interface DevSandboxPanelProps {
  engine: GameEngine;
  hud: HudSnapshot;
  onClose: () => void;
}

const RARITY_OPTIONS: ReadonlyArray<{ rarity: Rarity; label: string; color: string }> = [
  { rarity: 'common', label: 'Gray', color: PERK_TIER_META.gray.color },
  { rarity: 'uncommon', label: 'Green', color: PERK_TIER_META.green.color },
  { rarity: 'rare', label: 'Blue', color: PERK_TIER_META.blue.color },
  { rarity: 'epic', label: 'Purple', color: PERK_TIER_META.purple.color },
  { rarity: 'legendary', label: 'Exotic', color: PERK_TIER_META.exotic.color },
];

function formatTelemetryMarkdown(t: RunTelemetry): string {
  const totalDamageDealt =
    t.damageDealtBySource.weapon +
    t.damageDealtBySource.ability +
    t.damageDealtBySource.super +
    t.damageDealtBySource.statusOrHazard;
  const totalHealed =
    t.healingDone.burst + t.healingDone.periodic + t.healingDone.other;
  const periodicOrOther = t.healingDone.periodic + t.healingDone.other;
  const totalKills = Object.values(t.killsByRoomOrBoss).reduce((acc, n) => acc + n, 0);

  const lines: string[] = [
    `## Rampant Combat Telemetry (${t.classId.toUpperCase()})`,
    `- **Class:** \`${t.classId}\` | **Weapon:** \`${t.weaponId ?? 'none'}\` | **Starting Perk:** \`${t.startingPerkBaseId ?? 'none'}\``,
    `- **Started:** ${t.startedAt}`,
    '',
    '### Ability & Kit Usage',
    `- Supers Used: **${t.supersUsed}**`,
    `- Vents / Cash-Ins: **${t.ventsOrCashIns}**`,
    `- Totems Placed: **${t.totemsPlaced}** | Barricades Placed: **${t.barricadesPlaced}** | Decoys Dropped: **${t.decoysDropped}**`,
    '',
    '### Damage Dealt by Source',
    `- Total: **${Math.round(totalDamageDealt)}** (Weapon: ${Math.round(t.damageDealtBySource.weapon)}, Ability: ${Math.round(t.damageDealtBySource.ability)}, Super: ${Math.round(t.damageDealtBySource.super)}, Status/Hazard: ${Math.round(t.damageDealtBySource.statusOrHazard)})`,
    '',
    '### Defense, Sustain & Purge',
    `- Shield Absorbed: **${Math.round(t.shieldAbsorbedDamage)}** | Brace Mitigated: **${Math.round(t.braceMitigatedDamage)}**`,
    `- Healing Done: **${Math.round(totalHealed)}** (Burst: ${Math.round(t.healingDone.burst)}, Periodic/Other: ${Math.round(periodicOrOther)} [Periodic: ${Math.round(t.healingDone.periodic)}, Other: ${Math.round(t.healingDone.other)}])`,
    `- Damage Taken: **${Math.round(t.damageTaken)}**`,
    `- Purge Combat Time: **${t.purgeSecondsInCombat.toFixed(1)}s**`,
    '',
    `### Kills by Room / Boss (Total: ${totalKills})`,
  ];

  const roomEntries = Object.entries(t.killsByRoomOrBoss);
  if (roomEntries.length === 0) {
    lines.push('- _None recorded_');
  } else {
    for (const [roomKey, count] of roomEntries) {
      lines.push(`- ${roomKey}: ${count}`);
    }
  }

  const masteryKeys = Array.from(
    new Set([
      ...Object.keys(t.startingMasteryCounts),
      ...Object.keys(t.currentMasteryCounts ?? {}),
    ])
  );
  if (masteryKeys.length > 0) {
    lines.push('', '### Mastery Snapshot (Start -> Current)');
    for (const key of masteryKeys) {
      const startVal = t.startingMasteryCounts[key] ?? 0;
      const curVal = t.currentMasteryCounts?.[key] ?? startVal;
      lines.push(`- \`${key}\`: ${startVal} -> ${curVal} (+${Math.max(0, curVal - startVal)})`);
    }
  }

  return lines.join('\n');
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function DevSandboxPanel({ engine, hud, onClose }: DevSandboxPanelProps) {
  const [godMode, setGodMode] = useState<boolean>(() => engine.devGetGodMode());
  const [highTierDraft, setHighTierDraft] = useState<boolean>(true);
  const [targetLair, setTargetLair] = useState<LairIndex>(1);
  const [copiedMode, setCopiedMode] = useState<'json' | 'summary' | null>(null);
  const [, setTelemetryTick] = useState(0);

  useEffect(() => {
    if (!import.meta.env.DEV) return;
    const id = window.setInterval(() => {
      setTelemetryTick((t) => (t + 1) % 1000000);
    }, 250);
    return () => window.clearInterval(id);
  }, []);

  if (!import.meta.env.DEV) return null;

  const telemetry = engine.devGetRunTelemetry();
  const totalHealed = telemetry
    ? Math.round(
        telemetry.healingDone.burst +
          telemetry.healingDone.periodic +
          telemetry.healingDone.other
      )
    : 0;

  const triggerCopyFeedback = (mode: 'json' | 'summary') => {
    setCopiedMode(mode);
    window.setTimeout(() => {
      setCopiedMode((cur) => (cur === mode ? null : cur));
    }, 1500);
  };

  const handleCopyJson = async () => {
    const latest = engine.devGetRunTelemetry();
    if (!latest) return;
    const ok = await copyTextToClipboard(JSON.stringify(latest, null, 2));
    if (ok) triggerCopyFeedback('json');
  };

  const handleCopySummary = async () => {
    const latest = engine.devGetRunTelemetry();
    if (!latest) return;
    const ok = await copyTextToClipboard(formatTelemetryMarkdown(latest));
    if (ok) triggerCopyFeedback('summary');
  };

  const handleResetTelemetry = () => {
    engine.devResetRunTelemetry();
    setCopiedMode(null);
    setTelemetryTick((t) => t + 1);
  };

  const inRun =
    hud.phase === 'playing' ||
    hud.phase === 'paused' ||
    hud.phase === 'loot' ||
    hud.phase === 'sector_choice' ||
    hud.phase === 'extraction';

  const activeWeapon = hud.weapon;
  const weaponMutator = activeWeapon
    ? getWeaponMutatorInfo(activeWeapon.id, activeWeapon.rarity)
    : null;
  const activeFactionRank = getFactionRank(hud.factionRep[hud.factionId] ?? 0);

  const handleToggleGodMode = () => {
    const next = !godMode;
    engine.devSetGodMode(next);
    setGodMode(next);
  };

  return (
    <aside
      aria-label="Dev Sandbox Panel"
      onPointerDown={(e) => e.stopPropagation()}
      className="fixed bottom-3 left-3 z-40 w-[304px] max-h-[calc(100dvh-4.5rem)] overflow-y-auto border border-cyan-400/50 bg-[#070b14]/90 p-2.5 font-mono text-[11px] text-slate-100 shadow-[3px_3px_0_#020617]"
    >
      <div className="mb-2 flex items-center justify-between border-b border-slate-700/80 pb-1.5">
        <div className="flex items-center gap-1.5">
          <span className="inline-block h-2 w-2 bg-amber-400" />
          <span className="font-bold uppercase tracking-wider text-cyan-300">
            Dev Sandbox
          </span>
          <span className="text-[10px] text-slate-400">[` / F9]</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="border border-slate-600 bg-slate-800/80 px-1.5 py-0.5 text-[10px] font-bold text-slate-300 hover:border-cyan-400 hover:text-white"
          aria-label="Close Dev Sandbox"
        >
          ESC
        </button>
      </div>

      {/* 1. Weapons */}
      <section className="mb-2.5 space-y-1.5 border-b border-slate-800 pb-2">
        <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-slate-400">
          <span>Weapon</span>
          <span className="truncate font-semibold text-slate-200">
            {activeWeapon
              ? `${activeWeapon.name} (${PERK_TIER_META[rarityToPerkTier(activeWeapon.rarity)].label})`
              : 'No active weapon'}
          </span>
        </div>
        <div className="grid grid-cols-5 gap-1">
          {RARITY_OPTIONS.map((opt) => {
            const isActive = activeWeapon?.rarity === opt.rarity;
            return (
              <button
                key={opt.rarity}
                type="button"
                disabled={!activeWeapon}
                onClick={() => engine.devSetWeaponRarity(opt.rarity)}
                style={{
                  borderColor: isActive ? opt.color : 'rgba(71, 85, 105, 0.7)',
                  color: opt.color,
                  backgroundColor: isActive ? 'rgba(15, 23, 42, 0.95)' : 'rgba(15, 23, 42, 0.55)',
                }}
                className="border px-1 py-1 text-center text-[10px] font-bold disabled:opacity-40"
              >
                {opt.label}
              </button>
            );
          })}
        </div>
        {weaponMutator && (
          <div className="truncate text-[10px] text-purple-300">
            Mutator: {weaponMutator.name}
            {weaponMutator.keyword ? ` (${weaponMutator.keyword})` : ''}
          </div>
        )}
        <div className="grid grid-cols-2 gap-1">
          <button
            type="button"
            onClick={() => engine.devSetCurrentWeaponProgress('max')}
            className="border border-orange-500/60 bg-orange-950/40 px-1.5 py-1 text-[10px] font-semibold text-orange-300 hover:bg-orange-900/50"
          >
            Max Weapon XP
          </button>
          <button
            type="button"
            onClick={() => engine.devSetCurrentWeaponProgress('reset')}
            className="border border-slate-600 bg-slate-800/70 px-1.5 py-1 text-[10px] font-semibold text-slate-300 hover:border-slate-400"
          >
            Reset to Gray
          </button>
        </div>
      </section>

      {/* 2. Perks & Loadout */}
      <section className="mb-2.5 space-y-1.5 border-b border-slate-800 pb-2">
        <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-slate-400">
          <span>Perks &amp; Meta</span>
          <span className="text-slate-300">
            Perks: {hud.perks.length} · R{activeFactionRank} · {hud.bankedShards}s
          </span>
        </div>
        <button
          type="button"
          disabled={!inRun || hud.perks.length === 0}
          onClick={() => engine.devMaxAllOwnedPerks()}
          className="w-full border border-purple-500/60 bg-purple-950/40 px-2 py-1 text-left text-[10.5px] font-semibold text-purple-200 hover:bg-purple-900/50 disabled:opacity-40"
        >
          Max All Owned Perks (Exotic)
        </button>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={!inRun}
            onClick={() => engine.devSpawnPerkDraft(highTierDraft)}
            className="flex-1 border border-cyan-500/60 bg-cyan-950/40 px-2 py-1 text-left text-[10.5px] font-semibold text-cyan-200 hover:bg-cyan-900/50 disabled:opacity-40"
          >
            Spawn Perk Draft
          </button>
          <label className="flex cursor-pointer items-center gap-1 border border-slate-700 bg-slate-900/70 px-1.5 py-1 text-[10px] text-slate-300">
            <input
              type="checkbox"
              checked={highTierDraft}
              onChange={(e) => setHighTierDraft(e.target.checked)}
              className="h-3 w-3 accent-cyan-400"
            />
            High-Tier
          </label>
        </div>
        <button
          type="button"
          onClick={() => engine.devMaxStartingMeta()}
          className="w-full border border-emerald-500/60 bg-emerald-950/40 px-2 py-1 text-left text-[10.5px] font-semibold text-emerald-200 hover:bg-emerald-900/50"
        >
          Max Starting Meta (+5000 Shards &amp; Rank 4)
        </button>
      </section>

      {/* 3. Combat & Room Testing */}
      <section className="space-y-1.5">
        <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-slate-400">
          <span>Combat &amp; Bosses</span>
          <span className="text-slate-300">
            {hud.sectorPurgeActive
              ? 'PURGE ACTIVE'
              : hud.sectorPurgeTimeLeft != null
                ? `Purge: ${Math.ceil(hud.sectorPurgeTimeLeft)}s`
                : `Room ${hud.room}`}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-1">
          <button
            type="button"
            disabled={!inRun}
            onClick={() => engine.devRefillSuperAndHeal()}
            className="border border-sky-500/60 bg-sky-950/40 px-1.5 py-1 text-[10px] font-semibold text-sky-200 hover:bg-sky-900/50 disabled:opacity-40"
          >
            Full HP &amp; Super
          </button>
          <button
            type="button"
            onClick={handleToggleGodMode}
            className={`border px-1.5 py-1 text-[10px] font-bold ${
              godMode
                ? 'border-amber-400 bg-amber-500/25 text-amber-200'
                : 'border-slate-600 bg-slate-800/70 text-slate-300 hover:border-slate-400'
            }`}
          >
            God Mode: {godMode ? 'ON' : 'OFF'}
          </button>
        </div>
        <div className="grid grid-cols-2 gap-1">
          <button
            type="button"
            disabled={!inRun || hud.sectorPurgeTimeLeft == null}
            onClick={() => engine.devTriggerPurgeNow()}
            className="border border-rose-500/60 bg-rose-950/40 px-1.5 py-1 text-[10px] font-semibold text-rose-200 hover:bg-rose-900/50 disabled:opacity-40"
          >
            Trigger Purge Now
          </button>
          <button
            type="button"
            disabled={!inRun || hud.sectorPurgeTimeLeft == null}
            onClick={() => engine.devAddPurgeTime(60)}
            className="border border-slate-600 bg-slate-800/70 px-1.5 py-1 text-[10px] font-semibold text-slate-200 hover:border-slate-400 disabled:opacity-40"
          >
            +60s Purge Time
          </button>
        </div>
        <div className="flex items-center gap-1 pt-0.5">
          <div className="flex border border-slate-700 bg-slate-900/80">
            {([1, 2, 3] as const).map((lair) => (
              <button
                key={lair}
                type="button"
                onClick={() => setTargetLair(lair)}
                className={`px-2 py-1 text-[10px] font-bold ${
                  targetLair === lair
                    ? 'bg-cyan-500/25 text-cyan-200'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                L{lair}
              </button>
            ))}
          </div>
          <button
            type="button"
            disabled={!inRun}
            onClick={() => engine.devJumpToBossRoom(targetLair)}
            className="flex-1 border border-amber-500/70 bg-amber-950/45 px-2 py-1 text-[10.5px] font-semibold text-amber-200 hover:bg-amber-900/50 disabled:opacity-40"
          >
            Jump to Lair {targetLair} Boss
          </button>
        </div>
        <button
          type="button"
          onClick={() => {
            engine.devReplayOnboarding();
            onClose();
          }}
          className="w-full border border-cyan-500/70 bg-cyan-950/45 px-2 py-1 text-[10.5px] font-semibold text-cyan-200 hover:bg-cyan-900/50"
        >
          Replay Onboarding
        </button>
      </section>

      {/* 4. Visual Skins (dev-only) */}
      {isSkinClassId(hud.classId) && (() => {
        const skinClass = hud.classId;
        const classSkins = CHARACTER_SKINS[skinClass];
        const activeSkin = getSkinDef(skinClass, hud.characterSkinId)?.id ?? null;
        return (
          <section className="mt-2.5 space-y-1.5 border-t border-slate-800 pt-2">
            <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-slate-400">
              <span>Skin [Shift+K]</span>
              <span className="truncate font-semibold text-cyan-200">
                {getSkinDef(skinClass, hud.characterSkinId)?.name ?? 'Default'}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1">
              {[null, ...classSkins.map((s) => s.id)].map((id) => {
                const label = id
                  ? classSkins.find((s) => s.id === id)?.name ?? id
                  : 'Default';
                const isSelected = activeSkin === id;
                return (
                  <button
                    key={id ?? 'default'}
                    type="button"
                    onClick={() => engine.devSetCharacterSkin(id)}
                    className={`truncate border px-1.5 py-1 text-center text-[10px] font-bold ${
                      isSelected
                        ? 'border-cyan-400 bg-cyan-950/60 text-cyan-200'
                        : 'border-slate-600 bg-slate-800/70 text-slate-300 hover:border-slate-400'
                    }`}
                    title={label}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </section>
        );
      })()}

      {/* 5. Combat Log (dev-only) */}
      {telemetry && (
        <section className="mt-2.5 space-y-1.5 border-t border-slate-800 pt-2">
          <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-slate-400">
            <span>Combat Log</span>
            <span className="truncate font-semibold text-cyan-200">
              {telemetry.classId}
              {telemetry.weaponId ? ` · ${telemetry.weaponId}` : ''}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 border border-slate-800 bg-slate-950/70 px-2 py-1.5 text-[10px]">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Supers</span>
              <span className="font-bold tabular-nums text-slate-100">{telemetry.supersUsed}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Vents</span>
              <span className="font-bold tabular-nums text-slate-100">{telemetry.ventsOrCashIns}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Shield Abs</span>
              <span className="font-bold tabular-nums text-cyan-300">
                {Math.round(telemetry.shieldAbsorbedDamage)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Healed</span>
              <span className="font-bold tabular-nums text-emerald-300">{totalHealed}</span>
            </div>
            <div className="col-span-2 flex items-center justify-between border-t border-slate-800/70 pt-0.5">
              <span className="text-slate-400">Damage Taken</span>
              <span className="font-bold tabular-nums text-rose-300">
                {Math.round(telemetry.damageTaken)}
              </span>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-1">
            <button
              type="button"
              onClick={handleCopyJson}
              className="border border-cyan-500/60 bg-cyan-950/40 px-1.5 py-1 text-[10px] font-semibold text-cyan-200 hover:bg-cyan-900/50"
            >
              {copiedMode === 'json' ? 'Copied' : 'Copy JSON'}
            </button>
            <button
              type="button"
              onClick={handleCopySummary}
              className="border border-emerald-500/60 bg-emerald-950/40 px-1.5 py-1 text-[10px] font-semibold text-emerald-200 hover:bg-emerald-900/50"
            >
              {copiedMode === 'summary' ? 'Copied' : 'Copy Summary'}
            </button>
            <button
              type="button"
              onClick={handleResetTelemetry}
              className="border border-slate-600 bg-slate-800/70 px-1.5 py-1 text-[10px] font-semibold text-slate-300 hover:border-slate-400"
            >
              Reset Log
            </button>
          </div>
        </section>
      )}
    </aside>
  );
}
