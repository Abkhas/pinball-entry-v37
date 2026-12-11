// Small seeded PRNG so a case can be replayed exactly (the URL may carry ?seed=).
export function makeRng(seed) {
  let s = (seed >>> 0) || 0x9e3779b9;
  const rng = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  rng.int = (n) => Math.floor(rng() * n);
  rng.pick = (list) => list[rng.int(list.length)];
  rng.chance = (p) => rng() < p;
  return rng;
}

export function seedFromLocation() {
  const q = new URLSearchParams(location.search).get('seed');
  const n = q !== null ? Number.parseInt(q, 10) : NaN;
  return Number.isFinite(n) ? n : (Date.now() & 0x7fffffff);
}
