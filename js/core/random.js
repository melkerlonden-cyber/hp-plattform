/*
 * Seedad slumpgenerator (mulberry32). Samma seed ger alltid samma uppgift,
 * vilket gör att uppgifter kan återskapas och testas.
 */
(function (root) {
  'use strict';
  const HP = (root.HP = root.HP || {});

  function mulberry32(a) {
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  HP.randomSeed = function () {
    return Math.floor(Math.random() * 4294967296);
  };

  HP.createRng = function (seed) {
    if (seed == null) seed = HP.randomSeed();
    const next = mulberry32(seed);
    const rng = {
      seed,
      next,
      /** Heltal i [min, max], båda inkluderade. */
      int(min, max) {
        return min + Math.floor(next() * (max - min + 1));
      },
      /** Heltal i [min, max] som inte finns i listan except. */
      intExcept(min, max, except) {
        for (let i = 0; i < 1000; i++) {
          const v = rng.int(min, max);
          if (!except.includes(v)) return v;
        }
        throw new Error('intExcept: hittade inget tillåtet tal');
      },
      /** Heltal i [min, max] men aldrig 0. */
      intNonZero(min, max) {
        return rng.intExcept(min, max, [0]);
      },
      pick(arr) {
        return arr[Math.floor(next() * arr.length)];
      },
      shuffle(arr) {
        const a = arr.slice();
        for (let i = a.length - 1; i > 0; i--) {
          const j = Math.floor(next() * (i + 1));
          [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
      },
      sample(arr, k) {
        return rng.shuffle(arr).slice(0, k);
      },
      chance(p) {
        return next() < p;
      },
      sign() {
        return next() < 0.5 ? -1 : 1;
      },
    };
    return rng;
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
