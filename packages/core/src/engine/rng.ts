export interface Rng {
  /** Uniform integer in [0, maxExclusive). */
  int(maxExclusive: number): number;
}

const UINT32_RANGE = 2 ** 32;

/** Unbiased crypto RNG. Uses Web Crypto so it runs in Node and browsers. */
export function createRng(): Rng {
  const buf = new Uint32Array(1);
  return {
    int(maxExclusive) {
      const limit = UINT32_RANGE - (UINT32_RANGE % maxExclusive);
      let value: number;
      do {
        globalThis.crypto.getRandomValues(buf);
        value = buf[0]!;
      } while (value >= limit);
      return value % maxExclusive;
    },
  };
}

/** Deterministic mulberry32. Tests and replays only, never for real games. */
export function createSeededRng(seed: number): Rng {
  let a = seed >>> 0;
  return {
    int(maxExclusive) {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      const float = ((t ^ (t >>> 14)) >>> 0) / UINT32_RANGE;
      return Math.floor(float * maxExclusive);
    },
  };
}

/** Fisher-Yates. Returns a new array. */
export function shuffle<T>(items: readonly T[], rng: Rng): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = rng.int(i + 1);
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}
