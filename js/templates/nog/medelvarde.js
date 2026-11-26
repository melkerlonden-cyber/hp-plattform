/*
 * NOG – Medelvärde. Vad är medelvärdet av a, b och c?
 */
(function (root) {
  'use strict';
  const HP = root.HP;
  const { fmt } = HP;
  const n = fmt.num;

  const KINDER = {
    ab: { racker: false, text: (v) => `Medelvärdet av a och b är ${n((v.a + v.b) / 2)}.`, varfor: () => 'c är okänt.', konst: (v) => [v.a + v.b] },
    ac: { racker: false, text: (v) => `a + c = ${v.a + v.c}`, varfor: () => 'b är okänt.', konst: (v) => [v.a + v.c] },
    c: { racker: false, text: (v) => `c = ${v.c}`, varfor: () => 'a och b är okända.', konst: (v) => [v.c] },
    b: { racker: false, text: (v) => `b = ${v.b}`, varfor: () => 'a och c är okända.', konst: (v) => [v.b] },
    summa: { racker: true, text: (v) => `a + b + c = ${v.a + v.b + v.c}`, varfor: (v) => `Medelvärdet är ${v.a + v.b + v.c} / 3 = ${n((v.a + v.b + v.c) / 3)}.`, konst: (v) => [v.a + v.b + v.c] },
    plusEtt: {
      racker: true,
      text: (v) => `Medelvärdet av a + 1, b + 1 och c + 1 är ${n((v.a + v.b + v.c + 3) / 3)}.`,
      varfor: (v) => `Om alla tal ökar med 1 ökar medelvärdet med 1, så medelvärdet är ${n((v.a + v.b + v.c) / 3)}.`,
      konst: (v) => [v.a + v.b + v.c + 3],
    },
    storst: { racker: false, text: () => 'c är det största av de tre talen.', varfor: () => 'Det ger inga värden.', konst: () => [] },
  };

  const PAR = {
    A: [['summa', 'ab', 2], ['plusEtt', 'c', 3], ['summa', 'storst', 2]],
    C: [['ab', 'c', 2], ['ac', 'b', 3]],
    D: [['summa', 'plusEtt', 3], ['summa', 'plusEtt', 2]],
    E: [['ab', 'ac', 3], ['c', 'b', 2], ['ab', 'storst', 3]],
  };

  const KOMB = {
    'ab+c': (v) => `a + b = ${v.a + v.b} och c = ${v.c} ger summan ${v.a + v.b + v.c}, medelvärdet ${n((v.a + v.b + v.c) / 3)}.`,
    'ac+b': (v) => `Summan är ${v.a + v.c} + ${v.b} = ${v.a + v.b + v.c}, medelvärdet ${n((v.a + v.b + v.c) / 3)}.`,
    'ab+ac': () => 'a + b och a + c är kända, men inte a, b och c var för sig – summan a + b + c beror på a.',
    'c+b': () => 'a är fortfarande okänt.',
    'ab+storst': () => 'c kan vara vilket tal som helst som är större än a och b.',
  };

  HP.registerTemplate({
    id: 'nog-medelvarde',
    delprov: 'NOG',
    omrade: 'statistik',
    titel: 'Medelvärde',
    nivaer: [2, 3],
    generate(rng, niva) {
      const { bokstav, k1, k2 } = HP.nog.valj(rng, niva, PAR);
      let a, b, c;
      do {
        a = rng.int(1, 20);
        b = rng.int(1, 20);
        c = rng.int(Math.max(a, b) + 1, 28); // c störst, så att "c är störst" alltid stämmer
      } while ((a + b + c) % 3 !== 0 || a === b);
      return HP.nog.uppgift({ fraga: 'a, b och c är heltal mellan 0 och 30. Vad är medelvärdet av a, b och c?', bokstav, kinder: KINDER, k1, k2, v: { a, b, c }, komb: KOMB });
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
