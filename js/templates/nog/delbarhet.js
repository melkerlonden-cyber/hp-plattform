/*
 * NOG – Delbarhet och heltal. Är det positiva heltalet n delbart med q?
 */
(function (root) {
  'use strict';
  const HP = root.HP;

  const TAL = [
    { q: 6, p1: 2, p2: 3 },
    { q: 10, p1: 2, p2: 5 },
    { q: 15, p1: 3, p2: 5 },
  ];
  const MAX = 720;

  // pred används bara för att välja ett n som gör båda påståendena sanna.
  const KINDER = {
    dp1: { racker: false, text: (v) => `n är delbart med ${v.p1}.`, varfor: (v) => `T.ex. n = ${v.p1} (nej) och n = ${v.q} (ja).`, konst: (v) => [v.p1], pred: (n, v) => n % v.p1 === 0 },
    dp2: { racker: false, text: (v) => `n är delbart med ${v.p2}.`, varfor: (v) => `T.ex. n = ${v.p2} (nej) och n = ${v.q} (ja).`, konst: (v) => [v.p2], pred: (n, v) => n % v.p2 === 0 },
    dp1sq: { racker: false, text: (v) => `n är delbart med ${v.p1 * v.p1}.`, varfor: (v) => `T.ex. n = ${v.p1 * v.p1} (nej) och n = ${v.p1 * v.p1 * v.p2} (ja).`, konst: (v) => [v.p1 * v.p1], pred: (n, v) => n % (v.p1 * v.p1) === 0 },
    d2q: { racker: true, text: (v) => `n är delbart med ${2 * v.q}.`, varfor: (v) => `${2 * v.q} = 2 · ${v.q}, så n är delbart med ${v.q}.`, konst: (v) => [2 * v.q], pred: (n, v) => n % (2 * v.q) === 0 },
    d3q: { racker: true, text: (v) => `n är delbart med ${3 * v.q}.`, varfor: (v) => `${3 * v.q} = 3 · ${v.q}, så n är delbart med ${v.q}.`, konst: (v) => [3 * v.q], pred: (n, v) => n % (3 * v.q) === 0 },
    plus1: { racker: true, text: (v) => `n + 1 är delbart med ${v.q}.`, varfor: (v) => `Då ger n resten ${v.q - 1} vid division med ${v.q}, så n är inte delbart med ${v.q}.`, konst: (v) => [1, v.q], pred: (n, v) => (n + 1) % v.q === 0 },
    mindre: { racker: true, text: (v) => `n är mindre än ${v.q}.`, varfor: (v) => `Ett positivt heltal mindre än ${v.q} kan inte vara delbart med ${v.q}.`, konst: (v) => [v.q], pred: (n, v) => n < v.q },
    stor: { racker: false, text: () => 'n är större än 100.', varfor: (v) => `T.ex. n = ${v.q * 7 + 1} (nej) och n = ${v.q * 7} (ja).`, konst: () => [100], pred: (n) => n > 100 },
  };

  const PAR = {
    A: [['d2q', 'dp1', 2], ['plus1', 'stor', 3], ['mindre', 'dp1', 3], ['d3q', 'stor', 2]],
    C: [['dp1', 'dp2', 2], ['dp1sq', 'dp2', 3]],
    D: [['d2q', 'd3q', 2], ['plus1', 'mindre', 3]],
    E: [['dp1', 'dp1sq', 3], ['dp2', 'stor', 2], ['dp1', 'stor', 2]],
  };

  const KOMB = {
    'dp1+dp2': (v) => `Delbart med både ${v.p1} och ${v.p2} (som saknar gemensamma faktorer) betyder delbart med ${v.q}.`,
    'dp1sq+dp2': (v) => `Delbart med ${v.p1 * v.p1} och ${v.p2} betyder delbart med ${v.p1 * v.p1 * v.p2}, och då också med ${v.q}.`,
    'dp1+dp1sq': (v) => `Båda påståendena handlar bara om faktorn ${v.p1}. Inget sägs om ${v.p2}.`,
    'dp2+stor': (v) => `T.ex. n = ${v.p2 * 41} och n = ${v.q * 21} uppfyller båda – men bara det senare är delbart med ${v.q}.`,
    'dp1+stor': (v) => `T.ex. n = ${v.p1 * 67} och n = ${v.q * 21} uppfyller båda – men bara det senare är delbart med ${v.q}.`,
  };

  HP.registerTemplate({
    id: 'nog-delbarhet',
    delprov: 'NOG',
    omrade: 'heltal',
    titel: 'Delbarhet',
    nivaer: [2, 3],
    generate(rng, niva) {
      const { bokstav, k1, k2 } = HP.nog.valj(rng, niva, PAR);
      const v = { ...rng.pick(TAL) };
      const kandidater = [];
      for (let n = 1; n <= MAX; n++) if (KINDER[k1].pred(n, v) && KINDER[k2].pred(n, v)) kandidater.push(n);
      if (!kandidater.length) throw new Error(`påståendena ${k1} och ${k2} kan inte vara sanna samtidigt`);
      v.n = rng.pick(kandidater);
      return HP.nog.uppgift({
        fraga: `n är ett positivt heltal. Är n delbart med ${v.q}?`,
        bokstav,
        kinder: KINDER,
        k1,
        k2,
        v,
        komb: KOMB,
        extraParams: { q: v.q },
      });
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
