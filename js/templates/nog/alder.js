/*
 * NOG – Ålder. Anna är äldre än Bo. Hur gammal är Anna?
 */
(function (root) {
  'use strict';
  const HP = root.HP;

  const KINDER = {
    summa: {
      racker: false,
      text: (v) => `Anna och Bo är tillsammans ${v.a + v.b} år.`,
      varfor: (v) => `Summan ${v.a + v.b} år kan fördelas på många sätt mellan Anna och Bo.`,
      konst: (v) => [v.a + v.b],
    },
    skillnad: {
      racker: false,
      text: (v) => `Anna är ${v.a - v.b} år äldre än Bo.`,
      varfor: () => 'Skillnaden säger inget om hur gamla de faktiskt är.',
      konst: (v) => [v.a - v.b],
    },
    dubbelt: {
      racker: false,
      text: () => 'Anna är dubbelt så gammal som Bo.',
      varfor: () => 'Ett förhållande ger inga åldrar.',
      konst: () => [],
    },
    forr: {
      racker: true,
      text: (v) => `För ${v.k} år sedan var Anna ${v.a - v.k} år.`,
      varfor: (v) => `Anna är ${v.a - v.k} + ${v.k} = ${v.a} år.`,
      konst: (v) => [v.k, v.a - v.k],
    },
    framtid: {
      racker: true,
      text: (v) => `Om ${v.j} år fyller Anna ${v.a + v.j} år.`,
      varfor: (v) => `Anna är ${v.a + v.j} − ${v.j} = ${v.a} år.`,
      konst: (v) => [v.j, v.a + v.j],
    },
    bo: {
      racker: false,
      text: (v) => `Bo är ${v.b} år.`,
      varfor: () => 'Det säger bara hur gammal Bo är.',
      konst: (v) => [v.b],
    },
    framtidSumma: {
      racker: false,
      text: (v) => `Om ${v.j} år är Anna och Bo tillsammans ${v.a + v.b + 2 * v.j} år.`,
      varfor: () => 'Det ger bara deras sammanlagda ålder.',
      konst: (v) => [v.j, v.a + v.b + 2 * v.j],
    },
    aldreAn: {
      racker: false,
      text: (v) => `Anna är äldre än ${v.g} år.`,
      varfor: () => 'Det ger bara en nedre gräns.',
      konst: (v) => [v.g],
    },
  };

  const PAR = {
    A: [['forr', 'summa', 2], ['framtid', 'skillnad', 2], ['forr', 'bo', 2], ['framtid', 'dubbelt', 3]],
    C: [['summa', 'skillnad', 2], ['bo', 'skillnad', 2], ['bo', 'summa', 2], ['summa', 'dubbelt', 3], ['skillnad', 'dubbelt', 3], ['bo', 'dubbelt', 3]],
    D: [['forr', 'framtid']],
    E: [['summa', 'framtidSumma', 3], ['skillnad', 'aldreAn', 2], ['dubbelt', 'aldreAn', 3], ['summa', 'aldreAn', 2]],
  };

  const KOMB = {
    'summa+skillnad': (v) => `a + b = ${v.a + v.b} och a − b = ${v.a - v.b} ger 2a = ${2 * v.a}, alltså a = ${v.a}.`,
    'bo+skillnad': (v) => `Anna är ${v.b} + ${v.a - v.b} = ${v.a} år.`,
    'bo+summa': (v) => `Anna är ${v.a + v.b} − ${v.b} = ${v.a} år.`,
    'summa+dubbelt': (v) => `a = 2b och a + b = 3b = ${v.a + v.b} ger b = ${v.b} och a = ${v.a}.`,
    'skillnad+dubbelt': (v) => `a = 2b och a − b = b = ${v.a - v.b}, alltså a = ${v.a}.`,
    'bo+dubbelt': (v) => `Anna är 2 · ${v.b} = ${v.a} år.`,
    'summa+framtidSumma': () => 'Båda påståendena säger samma sak (summan om några år är summan nu plus två gånger antalet år). Vi vet bara summan.',
    'skillnad+aldreAn': () => 'Med en känd skillnad och bara en nedre gräns finns många möjliga åldrar.',
    'dubbelt+aldreAn': (v) => {
      // Två jämna åldrar över gränsen (Anna är dubbelt så gammal som Bo).
      const a1 = v.g + 1 + ((v.g + 1) % 2), a2 = a1 + 2;
      return `Anna kan vara t.ex. ${a1} eller ${a2} år (och Bo ${a1 / 2} eller ${a2 / 2}) – en nedre gräns räcker inte.`;
    },
    'summa+aldreAn': () => 'Summan och en nedre gräns ger flera möjliga åldrar.',
  };

  HP.registerTemplate({
    id: 'nog-alder',
    delprov: 'NOG',
    omrade: 'alder',
    titel: 'Åldrar',
    nivaer: [2, 3],
    generate(rng, niva) {
      const { bokstav, k1, k2 } = HP.nog.valj(rng, niva, PAR);
      const v = {};
      if ([k1, k2].includes('dubbelt')) {
        v.b = rng.int(6, 30);
        v.a = 2 * v.b;
      } else {
        v.b = rng.int(4, 40);
        v.a = v.b + rng.int(3, 30);
      }
      v.k = rng.int(2, Math.min(9, v.a - 1));
      v.j = rng.int(2, 9);
      v.g = v.a - rng.int(2, 6);
      return HP.nog.uppgift({ fraga: 'Anna är äldre än Bo. Hur gammal är Anna?', bokstav, kinder: KINDER, k1, k2, v, komb: KOMB });
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
