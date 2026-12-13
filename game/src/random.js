// random.js — deterministic seeded randomness for Emberdeep Delve.
// One job: a small mulberry32 generator plus the shuffle/pick helpers the
// rest of the game uses, so a run (and every screenshot) is reproducible
// from a single seed.

function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Fisher-Yates shuffle that consumes the given rng and returns a new array.
function shuffled(rng, items) {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

// Pick one element with the rng.
function pickOne(rng, items) {
  return items[Math.floor(rng() * items.length)];
}

// Pick n distinct elements (or fewer when the pool is smaller).
function pickSome(rng, items, n) {
  return shuffled(rng, items).slice(0, Math.min(n, items.length));
}

// Roll an integer in [min, max] inclusive.
function rollInt(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}
