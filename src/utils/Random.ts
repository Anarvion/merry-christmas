/**
 * Random number and interpolation utilities for terminal animations.
 */
export const Random = {
  /** Returns a float in [min, max). */
  range(min: number, max: number): number {
    return min + Math.random() * (max - min);
  },

  /** Returns an integer in [min, max]. */
  int(min: number, max: number): number {
    return Math.floor(min + Math.random() * (max - min + 1));
  },

  /** Returns true with the given probability in [0, 1]. */
  chance(probability: number): boolean {
    return Math.random() < probability;
  },

  /** Picks a random element from a non-empty array. */
  pick<T>(items: readonly T[]): T {
    return items[Math.floor(Math.random() * items.length)];
  },

  /** Clamps value to [min, max]. */
  clamp(value: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, value));
  },

  /** Linear interpolation between a and b by t in [0, 1]. */
  lerp(a: number, b: number, t: number): number {
    return a + (b - a) * t;
  },

  /** Smooth Hermite interpolation for t in [0, 1]. */
  smoothstep(t: number): number {
    const c = Random.clamp(t, 0, 1);
    return c * c * (3 - 2 * c);
  },
};
