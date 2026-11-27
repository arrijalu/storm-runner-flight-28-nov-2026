// A small seeded random number generator (mulberry32) and value-noise helper for terrain ridges
// and cloud towers.

export function createRandom(seed) {
  let a = seed | 0;
  return function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Simple 1D value noise using smoothstep interpolation for ridgelines and clouds. */
export function createNoise(rng) {
  const perm = new Uint8Array(256);
  for (let i = 0; i < 256; i++) perm[i] = i;
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = perm[i];
    perm[i] = perm[j];
    perm[j] = tmp;
  }
  const p = new Uint8Array(512);
  for (let i = 0; i < 256; i++) {
    p[i] = perm[i];
    p[256 + i] = perm[i];
  }

  function smooth(t) {
    return t * t * (3 - 2 * t);
  }

  return function noise(x) {
    const xi = Math.floor(x) & 255;
    const xf = x - Math.floor(x);
    const u = smooth(xf);
    const g0 = (p[xi] % 11) / 11;
    const g1 = (p[xi + 1] % 11) / 11;
    return g0 * (1 - u) + g1 * u;
  };
}
