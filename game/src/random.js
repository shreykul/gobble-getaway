// A small seeded random number generator (mulberry32), so a run and every screenshot scene can be
// replayed exactly from its seed.

/** A function returning numbers in [0, 1), the same sequence for the same seed. */
export function createRandom(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return next;
}

/** A number in [min, max). */
export function between(random, min, max) {
  return min + (max - min) * random();
}

/** One item of `list`, chosen by `weights` (same length, any positive numbers). */
export function pickWeighted(random, list, weights) {
  let total = 0;
  for (const weight of weights) total += weight;
  let roll = random() * total;
  for (let index = 0; index < list.length; index += 1) {
    roll -= weights[index];
    if (roll < 0) return list[index];
  }
  return list[list.length - 1];
}
