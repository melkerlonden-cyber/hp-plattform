/*
 * NOG – Pris och antal. Vad kostar en bulle?
 */
(function (root) {
  'use strict';
  const HP = root.HP;

  const KINDER = {
    t1: {
      racker: false,
      text: (v) => `Två koppar kaffe och en bulle kostar tillsammans ${2 * v.k + v.b} kr.`,
      varfor: () => 'En ekvation med två okända priser.',
      konst: (v) => [2 * v.k + v.b],
    },
    t2: {
      racker: false,
      text: (v) => `En kopp kaffe och tre bullar kostar tillsammans ${v.k + 3 * v.b} kr.`,
      varfor: () => 'En ekvation med två okända priser.',
      konst: (v) => [v.k + 3 * v.b],
    },
    dyrare: {
      racker: false,
      text: (v) => `En bulle kostar ${v.b - v.k} kr mer än en kopp kaffe.`,
      varfor: () => 'Det ger bara prisskillnaden.',
      konst: (v) => [v.b - v.k],
    },
    direkt: {
      racker: true,
      text: (v) => `Fyra bullar kostar ${4 * v.b} kr.`,
      varfor: (v) => `En bulle kostar ${4 * v.b} / 4 = ${v.b} kr.`,
      konst: (v) => [4 * v.b],
    },
    direkt2: {
      racker: true,
      text: (v) => `En kopp kaffe kostar ${v.k} kr, och en kopp kaffe och en bulle kostar tillsammans ${v.k + v.b} kr.`,
      varfor: (v) => `En bulle kostar ${v.k + v.b} − ${v.k} = ${v.b} kr.`,
      konst: (v) => [v.k, v.k + v.b],
    },
    t1dubbel: {
      racker: false,
      text: (v) => `Fyra koppar kaffe och två bullar kostar tillsammans ${4 * v.k + 2 * v.b} kr.`,
      varfor: () => 'En ekvation med två okända priser.',
      konst: (v) => [4 * v.k + 2 * v.b],
    },
    billigare: {
      racker: false,
      text: () => 'En kopp kaffe är billigare än en bulle.',
      varfor: () => 'Det ger bara en jämförelse.',
      konst: () => [],
    },
  };

  const PAR = {
    A: [['direkt', 't1', 2], ['direkt', 'dyrare', 2], ['direkt2', 't2', 3], ['direkt2', 'billigare', 2]],
    C: [['t1', 't2', 2], ['t1', 'dyrare', 3], ['t2', 'dyrare', 3]],
    D: [['direkt', 'direkt2']],
    E: [['t1', 't1dubbel', 3], ['dyrare', 'billigare', 2], ['t2', 'billigare', 3]],
  };

  const KOMB = {
    't1+t2': (v) => `2k + b = ${2 * v.k + v.b} och k + 3b = ${v.k + 3 * v.b} är två oberoende ekvationer: b = ${v.b} kr.`,
    't1+dyrare': (v) => `b = k + ${v.b - v.k} insatt i 2k + b = ${2 * v.k + v.b} ger k = ${v.k} och b = ${v.b} kr.`,
    't2+dyrare': (v) => `k = b − ${v.b - v.k} insatt i k + 3b = ${v.k + 3 * v.b} ger 4b = ${4 * v.b}, alltså b = ${v.b} kr.`,
    't1+t1dubbel': () => 'Det andra påståendet är bara det första gånger två – i praktiken en enda ekvation.',
    'dyrare+billigare': () => 'Båda säger bara att bullen är dyrare än kaffet.',
    't2+billigare': () => 'En ekvation och en olikhet ger fortfarande flera möjliga priser.',
  };

  HP.registerTemplate({
    id: 'nog-pris',
    delprov: 'NOG',
    omrade: 'pris',
    titel: 'Pris och antal',
    nivaer: [2, 3],
    generate(rng, niva) {
      const { bokstav, k1, k2 } = HP.nog.valj(rng, niva, PAR);
      const k = rng.int(10, 35);
      const v = { k, b: k + rng.int(5, 30) };
      return HP.nog.uppgift({
        fraga: 'Ett kafé säljer kaffe och bullar. Alla bullar kostar lika mycket, och alla koppar kaffe kostar lika mycket. Hur mycket kostar en bulle?',
        bokstav,
        kinder: KINDER,
        k1,
        k2,
        v,
        komb: KOMB,
      });
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
