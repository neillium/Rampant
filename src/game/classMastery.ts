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
      id: 'conduit_heal_pulses',
      title: 'Harmonic Mend',
      description: 'Trigger 50 Totem heal pulses that restore HP',
      target: 50,
    },
    {
      id: 'conduit_untouched_rooms',
      title: 'Untouched Sanctum',
      description: 'Clear 3 rooms without taking damage while Totem is active',
      target: 3,
    },
    {
      id: 'conduit_aura_kills',
      title: 'Storm Perimeter',
      description: 'Defeat 150 enemies inside the Totem aura',
      target: 150,
    },
  ],
  firewall: [
    {
      id: 'firewall_brace_mitigate',
      title: 'Unyielding Bulk',
      description: 'Mitigate 500 damage during the Brace window after Breach Ram',
      target: 500,
    },
    {
      id: 'firewall_block_projectiles',
      title: 'Aegis Wall',
      description: 'Block 40 enemy projectiles with Aegis Barricade',
      target: 40,
    },
    {
      id: 'firewall_ram_hits',
      title: 'Bulldozer Slam',
      description: 'Hit/knock back 100 enemies with Breach Ram',
      target: 100,
    },
  ],
  glitch: [
    {
      id: 'glitch_ambush_crits',
      title: 'Shadow Strike',
      description: 'Land 30 Ambush Crits by breaking Decoy stealth early with manual fire',
      target: 30,
    },
    {
      id: 'glitch_stealth_rooms',
      title: 'Ghost Runner',
      description: 'Clear 3 Boss Lair floors without taking damage after deploying Decoy',
      target: 3,
    },
    {
      id: 'glitch_aggro_drops',
      title: 'Phantom Trap',
      description: 'Drop aggro on 150 enemies using Decoy',
      target: 150,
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
