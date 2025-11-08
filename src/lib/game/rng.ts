// A simple, stateless pseudo-random number generator (PRNG) based on MurmurHash3.
// This ensures that for the same seed, tick, and player, we get the same "random" number.

function xmur3(str: string): () => number {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return function () {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return (h ^= h >>> 16) >>> 0;
  };
}

function sfc32(a: number, b: number, c: number, d: number): () => number {
  return function () {
    a >>>= 0;
    b >>>= 0;
    c >>>= 0;
    d >>>= 0;
    let t = (a + b) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = (c << 21) | (c >>> 11);
    d = (d + 1) | 0;
    t = (t + d) | 0;
    c = (c + t) | 0;
    return (t >>> 0) / 4294967296;
  };
}

/**
 * Generates a deterministic random number between 0 and 1.
 * @param seed - The base seed for the simulation.
 * @param tick - The current tick index.
 * @param playerId - The ID of the player.
 * @returns A number between 0 and 1.
 */
export function rand(seed: string, tick: number, playerId: string): number {
  const seedFn = xmur3(`${seed}-${tick}-${playerId}`);
  const sfc32Fn = sfc32(seedFn(), seedFn(), seedFn(), seedFn());
  return sfc32Fn();
}

/**
 * Generates a deterministic, normally distributed random number (Box-Muller transform).
 * @param seed - The base seed for the simulation.
 * @param tick - The current tick index.
 * @param playerId - The ID of the player.
 * @returns A pseudo-random number from a standard normal distribution.
 */
export function randn(seed: string, tick: number, playerId: string): number {
  // Use two different salts for u1 and u2 to get different random numbers from the same seed input
  const u1 = rand(seed, tick, `${playerId}-A`);
  const u2 = rand(seed, tick, `${playerId}-B`);
  const z = Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
  return z;
}
