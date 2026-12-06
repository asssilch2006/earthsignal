/*
 * Deterministic seeded PRNG (mulberry32) for synthetic mock fixtures.
 * No Math.random or Date.now usage anywhere — identical seeds always produce identical outputs.
 */

/**
 * Deterministic FNV-1a 32-bit string hash to derive stable numeric seeds from fixture keys.
 */
export function hashSeed(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/**
 * Mulberry32 deterministic 32-bit PRNG returning uniform floats in [0, 1).
 */
export function createMulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface SeededRng {
  /** Uniform float in [0, 1). */
  next: () => number;
  /** Uniform float in [min, max). */
  range: (min: number, max: number) => number;
  /** Centered triangular-distributed noise in [-amplitude, +amplitude]. */
  centeredNoise: (amplitude: number) => number;
}

/**
 * Creates a deterministic SeededRng from a numeric seed or string key.
 */
export function createSeededRng(seedOrKey: number | string): SeededRng {
  const numericSeed = typeof seedOrKey === "string" ? hashSeed(seedOrKey) : seedOrKey;
  const next = createMulberry32(numericSeed);

  return {
    next,
    range(min: number, max: number): number {
      return min + next() * (max - min);
    },
    centeredNoise(amplitude: number): number {
      return (next() + next() - 1) * amplitude;
    },
  };
}
