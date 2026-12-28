// A tiny seeded random source, so screenshot scenes and ice pebbling
// render identically on every load while live play still feels fresh.

export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  return {
    next() {
      state ^= state << 13; state >>>= 0;
      state ^= state >> 17;
      state ^= state << 5; state >>>= 0;
      return state / 4294967296;
    },
    range(lo, hi) { return lo + (hi - lo) * this.next(); },
    // Roughly bell-shaped error for the AI skip's arm.
    gauss() {
      return (this.next() + this.next() + this.next() - 1.5) / 1.5;
    },
  };
}

export function seedFromQuery() {
  const params = new URLSearchParams(location.search);
  const seed = Number(params.get('seed'));
  return Number.isFinite(seed) && seed > 0 ? seed : 20261229;
}

export function shotFromQuery() {
  const params = new URLSearchParams(location.search);
  return params.get('shot');
}
