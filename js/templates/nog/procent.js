/*
 * NOG – Procent. Ett pris höjs. Vad kostar varan efter höjningen?
 */
(function (root) {
  'use strict';
  const HP = root.HP;
  const { fmt } = HP;
  const n = fmt.num;

  const KINDER = {
    gammalt: { racker: false, text: (v) => `Före höjningen kostade varan ${n(v.P)} kr.`, varfor: () => 'Vi vet inte hur stor höjningen var.', konst: (v) => [v.P] },
    procent: { racker: false, text: (v) => `Priset höjdes med ${v.r} %.`, varfor: () => 'Vi vet inte vad varan kostade från början.', konst: (v) => [v.r] },
    okning: { racker: false, text: (v) => `Priset höjdes med ${n(v.inc)} kr.`, varfor: () => 'Vi vet inte vad varan kostade från början.', konst: (v) => [v.inc] },
    komb1: {
      racker: true,
      text: (v) => `Höjningen var ${n(v.inc)} kr, vilket motsvarar ${v.r} % av det gamla priset.`,
      varfor: (v) => `Gamla priset: ${n(v.inc)} / ${n(v.r / 100)} = ${n(v.P)} kr. Nya priset: ${n(v.P)} + ${n(v.inc)} = ${n(v.P + v.inc)} kr.`,
      konst: (v) => [v.inc, v.r],
    },
    komb2: {
      racker: true,
      text: (v) => `Före höjningen kostade varan ${n(v.P)} kr, och efter höjningen kostar den ${n(v.inc)} kr mer.`,
      varfor: (v) => `Nya priset: ${n(v.P)} + ${n(v.inc)} = ${n(v.P + v.inc)} kr.`,
      konst: (v) => [v.P, v.inc],
    },
    dyr: { racker: false, text: () => 'Före höjningen kostade varan mer än 100 kr.', varfor: () => 'Det ger bara en nedre gräns.', konst: () => [100] },
  };

  const PAR = {
    A: [['komb1', 'procent', 2], ['komb2', 'dyr', 2], ['komb1', 'gammalt', 3]],
    C: [['gammalt', 'procent', 2], ['gammalt', 'okning', 2], ['procent', 'okning', 3]],
    D: [['komb1', 'komb2']],
    E: [['procent', 'dyr', 2], ['okning', 'dyr', 3]],
  };

  const KOMB = {
    'gammalt+procent': (v) => `${n(v.P)} · ${n(1 + v.r / 100)} = ${n(v.P + v.inc)} kr.`,
    'gammalt+okning': (v) => `${n(v.P)} + ${n(v.inc)} = ${n(v.P + v.inc)} kr.`,
    'procent+okning': (v) => `${n(v.inc)} kr är ${v.r} % av gamla priset, som alltså är ${n(v.P)} kr. Nya priset: ${n(v.P + v.inc)} kr.`,
    'procent+dyr': () => 'Utan det gamla priset kan det nya vara vad som helst över 100 kr plus höjningen.',
    'okning+dyr': () => 'Höjningen i kronor är känd, men inte det gamla priset.',
  };

  HP.registerTemplate({
    id: 'nog-procent',
    delprov: 'NOG',
    omrade: 'procent',
    titel: 'Procent',
    nivaer: [2, 3],
    generate(rng, niva) {
      const { bokstav, k1, k2 } = HP.nog.valj(rng, niva, PAR);
      const P = rng.int(6, 50) * 20; // 120–1000 kr
      const r = rng.pick([5, 10, 15, 20, 25, 30, 40, 50]);
      const v = { P, r, inc: (P * r) / 100 };
      return HP.nog.uppgift({ fraga: 'Priset på en vara höjdes. Vad kostar varan efter höjningen?', bokstav, kinder: KINDER, k1, k2, v, komb: KOMB });
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
