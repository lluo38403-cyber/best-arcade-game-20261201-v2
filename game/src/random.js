// NEON VOID — deterministic random numbers. A mulberry32 generator plus
// small helpers, so a seeded run (screenshots, tests) replays exactly.
export function makeRng(seed) {
  let a = seed >>> 0;
  if (a === 0) a = 0x9e3779b9;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeSeeded(seed) {
  const rand = makeRng(seed);
  return {
    rand,
    range(min, max) {
      return min + rand() * (max - min);
    },
    int(min, max) {
      return Math.floor(min + rand() * (max - min + 1));
    },
    pick(list) {
      return list[Math.floor(rand() * list.length)];
    },
    // Weighted pick from [{ value, weight }].
    weighted(entries) {
      let total = 0;
      for (const e of entries) total += e.weight;
      let roll = rand() * total;
      for (const e of entries) {
        roll -= e.weight;
        if (roll <= 0) return e.value;
      }
      return entries[entries.length - 1].value;
    },
  };
}

// A fresh unseeded source for live play (seeded from clock + entropy).
export function makeLiveSeed() {
  return (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;
}
