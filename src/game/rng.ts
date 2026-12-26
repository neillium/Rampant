/**
 * Deterministic 32-bit PRNG (Mulberry32) used to seed runs so perk choices,
 * loot drops, and enemy spawns stay strictly reproducible across pause/resume.
 */
export class SeededRng {
  private state: number;

  constructor(seed: number) {
    this.state = seed >>> 0;
  }

  public getState(): number {
    return this.state >>> 0;
  }

  public setState(state: number): void {
    this.state = state >>> 0;
  }

  /** Returns a float in [0, 1) and advances the internal state. */
  public next(): number {
    let t = (this.state = (this.state + 0x6d2b79f5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /** Returns an integer in [0, maxExclusive). */
  public int(maxExclusive: number): number {
    if (maxExclusive <= 1) return 0;
    return Math.floor(this.next() * maxExclusive);
  }

  /** Returns a float in [min, max). */
  public range(min: number, max: number): number {
    return min + this.next() * (max - min);
  }
}

export function createFreshSeed(): number {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
      const buf = new Uint32Array(1);
      crypto.getRandomValues(buf);
      return buf[0] >>> 0 || 1;
    }
  } catch {
    // Fallback below
  }
  const mixed = (Date.now() ^ ((Math.random() * 0xffffffff) >>> 0)) >>> 0;
  return mixed || 1;
}
