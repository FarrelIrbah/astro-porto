/**
 * Shared between the static poster (rendered at build time in Cascade.astro) and the
 * simulation worker. The poster is only honest if it is literally the first frame, so
 * the layout and its PRNG live in exactly one place.
 *
 * Plain .mjs so the same file runs under Node in scripts/check.mjs without a compile step.
 */

export const SEED = 20260218;
export const N = 512;
export const COLS = 32;
export const ROWS = N / COLS;

/** @param {number} seed @returns {() => number} */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Normalised agent positions in [0,1]², deterministic for a given seed.
 * @returns {{ xs: Float32Array, ys: Float32Array }}
 */
export function layout() {
  const rand = mulberry32(SEED);
  const xs = new Float32Array(N);
  const ys = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const col = i % COLS;
    const row = Math.floor(i / COLS);
    xs[i] = (col + 0.5) / COLS + (rand() - 0.5) * 0.018;
    ys[i] = (row + 0.5) / ROWS + (rand() - 0.5) * 0.05;
  }
  return { xs, ys };
}

/**
 * Ring lattice with Watts–Strogatz rewiring, flattened to CSR (offsets + neighbours).
 * A pure lattice never cascades and a random graph always does; the small-world regime
 * in between is the only one that produces quiet stretches punctuated by fast moves.
 *
 * @param {number} k neighbours per side
 * @param {number} rewire rewiring probability
 * @returns {{ offsets: Int32Array, neighbours: Int32Array }}
 */
export function smallWorld(k = 4, rewire = 0.06) {
  const rand = mulberry32(SEED ^ 0x9e3779b9);
  /** @type {number[][]} */
  const adjacency = Array.from({ length: N }, () => []);

  for (let i = 0; i < N; i++) {
    for (let step = 1; step <= k; step++) {
      let target = (i + step) % N;
      if (rand() < rewire) {
        target = Math.floor(rand() * N);
        if (target === i) target = (i + 1) % N;
      }
      adjacency[i].push(target);
      adjacency[target].push(i);
    }
  }

  const offsets = new Int32Array(N + 1);
  for (let i = 0; i < N; i++) offsets[i + 1] = offsets[i] + adjacency[i].length;
  const neighbours = new Int32Array(offsets[N]);
  let cursor = 0;
  for (let i = 0; i < N; i++) for (const j of adjacency[i]) neighbours[cursor++] = j;

  return { offsets, neighbours };
}
