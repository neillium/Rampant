/**
 * Centralized tuning constants for Conduit totem healing.
 * Keeps ring ticks, deploy bursts, Resonance Overload heal, hit suppression,
 * room caps, and stat soft-capping in a single source of truth.
 */
export const TOTEM_HEAL_TUNING = {
  tickInterval: 1.6,        // was 1.0 (totemPeriodicHealCd and t.healTimer)
  tickMult: 0.8,            // multiplier on the ring tick heal
  burstCooldown: 10,        // was 5.5 (totemBurstHealCd)
  burstMult: 0.8,           // multiplier on the landing burst heal
  overloadBonusMult: 0.6,   // multiplier on the super bonusHeal
  suppressAfterHitSec: 2.0, // ring/burst healing is blocked this long after the player takes damage
  roomCapPctMaxHp: 0.35,    // total totem-sourced healing per room, as a fraction of maxHp
  totemHealStatSoftCap: 9,  // above this, extra totemHeal stat counts at 50%
} as const;

export function getEffectiveTotemHealStat(rawStat: number): number {
  const cap = TOTEM_HEAL_TUNING.totemHealStatSoftCap;
  return Math.min(rawStat, cap) + Math.max(0, rawStat - cap) * 0.5;
}

export function getTotemHealRoomCap(maxHp: number, isBossRoom: boolean): number {
  const base = maxHp * TOTEM_HEAL_TUNING.roomCapPctMaxHp;
  return isBossRoom ? base * 1.5 : base;
}
