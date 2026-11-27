// Seeded RNG (mulberry32) so runs, screenshots and self-tests are deterministic.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Rng {
  constructor(seed) {
    this.next = mulberry32(seed);
  }
  // Float in [0, 1).
  f() {
    return this.next();
  }
  // Integer in [min, max].
  int(min, max) {
    return min + Math.floor(this.next() * (max - min + 1));
  }
  // Pick one element.
  pick(arr) {
    return arr[Math.floor(this.next() * arr.length)];
  }
  // Float in [min, max).
  range(min, max) {
    return min + this.next() * (max - min);
  }
}
