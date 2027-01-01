/**
 * Character Mastery & Achievement System (Conduit, Firewall, Glitch).
 * Compiler is deprecated and excluded from mastery roster.
 */

import type { ClassId } from './classes';

export interface MasteryAchievementDef {
  id: string;
  title: string;
  description: string;
  target: number;
}

export const CLASS_MASTERY_ACHIEVEMENTS: Record<'conduit' | 'firewall' | 'glitch', readonly MasteryAchievementDef[]> = {
  conduit: [
    {
      id: 'conduit_totem_heal',
      title: 'Harmonic Mend',
      description: 'Heal 1,750 total HP via Sanctuary Totem',
      target: 1750,
    },
    {
      id: 'conduit_resonance_vents',
      title: 'Resonance Vent',
      description: 'Trigger 340 Resonance vents or Super Overload cash-ins',
      target: 340,
    },
    {
      id: 'conduit_aura_kills',
      title: 'Storm Perimeter',
      description: 'Defeat 750 enemies inside or with Sanctuary Totem',
      target: 750,
    },
  ],
  firewall: [
    {
      id: 'firewall_kinetic_stacks',
      title: 'Kinetic Capacitance',
      description: 'Build or absorb 1,000 Kinetic Stacks',
      target: 1000,
    },
    {
      id: 'firewall_cleanup_kills',
      title: 'Shatter Cleanup',
      description:
        'Score 700 cleanup kills (Fractured targets, Shatter Spall, or empowered Slag/Molten rounds)',
      target: 700,
    },
    {
      id: 'firewall_ram_hits',
      title: 'Bulldozer Slam',
      description: 'Hit/knock back 450 enemies with Breach Ram',
      target: 450,
    },
  ],
  glitch: [
    {
      id: 'glitch_ambush_crits',
      title: 'Corrupted Purge',
      description:
        'Execute 35 weighted Corrupted or Fractured targets after Stealth or System Crash (1× Lair 1, 1.5× Lair 2/T2, 2× Lair 3+/Purge/T3)',
      target: 35,
    },
    {
      id: 'glitch_stealth_rooms',
      title: 'Ghost Runner',
      description: 'Clear 55 Boss Lair rooms undamaged after deploying Decoy',
      target: 55,
    },
    {
      id: 'glitch_aggro_drops',
      title: 'Phantom Trap',
      description: 'Drop aggro on 975 active enemies using Decoy',
      target: 975,
    },
  ],
};

export function getAchievementsForClass(classId: ClassId): readonly MasteryAchievementDef[] {
  if (classId === 'conduit' || classId === 'firewall' || classId === 'glitch') {
    return CLASS_MASTERY_ACHIEVEMENTS[classId as 'conduit' | 'firewall' | 'glitch'];
  }
  return [];
}

export function isClassMastered(
  classId: ClassId,
  achievementsProgress?: Record<string, number>
): boolean {
  const defs = getAchievementsForClass(classId);
  if (defs.length === 0) return false;
  if (!achievementsProgress) return false;
  for (const def of defs) {
    const current = achievementsProgress[def.id] ?? 0;
    if (current < def.target) return false;
  }
  return true;
}

export function calculateClassMasteryProgress(
  classId: ClassId,
  achievementsProgress?: Record<string, number>
): { completed: number; total: number; percent: number; isMastered: boolean } {
  const defs = getAchievementsForClass(classId);
  if (defs.length === 0) return { completed: 0, total: 3, percent: 0, isMastered: false };
  let completed = 0;
  for (const def of defs) {
    const cur = achievementsProgress?.[def.id] ?? 0;
    if (cur >= def.target) completed++;
  }
  const total = defs.length;
  return {
    completed,
    total,
    percent: Math.round((completed / total) * 100),
    isMastered: completed >= total,
  };
}
