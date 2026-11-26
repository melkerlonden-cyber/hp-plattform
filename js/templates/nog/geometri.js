/*
 * NOG – Geometri. Vilken area har rektangeln?
 */
(function (root) {
  'use strict';
  const HP = root.HP;

  const KINDER = {
    omkrets: { racker: false, text: (v) => `Rektangelns omkrets är ${2 * (v.a + v.b)} cm.`, varfor: () => 'Samma omkrets kan ges av rektanglar med olika area.', konst: (v) => [2 * (v.a + v.b)] },
    sida: { racker: false, text: (v) => `En av rektangelns sidor är ${v.a} cm.`, varfor: () => 'Den andra sidan är okänd.', konst: (v) => [v.a] },
    dubbel: { racker: false, text: () => 'Den ena sidan är dubbelt så lång som den andra.', varfor: () => 'Ett förhållande ger ingen storlek.', konst: () => [] },
    skillnad: { racker: false, text: (v) => `Den ena sidan är ${v.b - v.a} cm längre än den andra.`, varfor: () => 'Skillnaden ger ingen storlek.', konst: (v) => [v.b - v.a] },
    komb: {
      racker: true,
      text: (v) => `Rektangelns omkrets är ${2 * (v.a + v.b)} cm och en av sidorna är ${v.a} cm.`,
      varfor: (v) => `Den andra sidan är ${v.a + v.b} − ${v.a} = ${v.b} cm, så arean är ${v.a} · ${v.b} = ${v.a * v.b} cm².`,
      konst: (v) => [2 * (v.a + v.b), v.a],
    },
    kvadrat: {
      racker: true,
      text: (v) => `Rektangeln har samma area som en kvadrat med sidan ${v.s} cm.`,
      varfor: (v) => `Arean är ${v.s}² = ${v.s * v.s} cm².`,
      konst: (v) => [v.s],
    },
    ejKvadrat: { racker: false, text: () => 'Rektangeln är inte en kvadrat.', varfor: () => 'Det säger inget om sidornas längd.', konst: () => [] },
  };

  const PAR = {
    A: [['komb', 'sida', 2], ['kvadrat', 'ejKvadrat', 2], ['komb', 'dubbel', 3]],
    C: [['omkrets', 'sida', 2], ['omkrets', 'dubbel', 3], ['omkrets', 'skillnad', 3]],
    D: [['komb', 'kvadrat']],
    E: [['omkrets', 'ejKvadrat', 2], ['sida', 'ejKvadrat', 2], ['skillnad', 'sida', 3], ['dubbel', 'sida', 3]],
  };

  const KOMB = {
    'omkrets+sida': (v) => `Den andra sidan är ${v.a + v.b} − ${v.a} = ${v.b} cm, arean ${v.a * v.b} cm².`,
    'omkrets+dubbel': (v) => `Sidorna x och 2x ger omkretsen 6x = ${2 * (v.a + v.b)}, så x = ${v.a}. Arean är ${v.a * v.b} cm².`,
    'omkrets+skillnad': (v) => `x + (x + ${v.b - v.a}) = ${v.a + v.b} ger x = ${v.a}. Arean är ${v.a * v.b} cm².`,
    'omkrets+ejKvadrat': () => 'Det finns många icke-kvadratiska rektanglar med samma omkrets och olika area.',
    'sida+ejKvadrat': () => 'Den andra sidan kan fortfarande vara nästan vad som helst.',
    'skillnad+sida': (v) => `Den kända sidan ${v.a} cm kan vara den kortare (då är den andra ${v.b} cm) eller den längre (då är den andra ${v.a - (v.b - v.a)} cm).`,
    'dubbel+sida': (v) => `Den andra sidan kan vara ${2 * v.a} cm eller ${v.a / 2} cm.`,
  };

  const KVADRATPAR = [[4, 9, 6], [2, 8, 4], [3, 12, 6], [4, 16, 8], [9, 16, 12], [2, 18, 6], [5, 20, 10], [8, 18, 12]];

  HP.registerTemplate({
    id: 'nog-geometri',
    delprov: 'NOG',
    omrade: 'geometri',
    titel: 'Rektangelns area',
    nivaer: [2, 3],
    generate(rng, niva) {
      const { bokstav, k1, k2 } = HP.nog.valj(rng, niva, PAR);
      const kinder = [k1, k2];
      let v;
      if (kinder.includes('kvadrat')) {
        const [a, b, s] = rng.pick(KVADRATPAR);
        v = { a, b, s };
      } else if (kinder.includes('dubbel')) {
        const a = 2 * rng.int(2, 8); // jämnt, så att båda tolkningarna av "dubbelt" ger heltal
        v = { a, b: 2 * a };
      } else if (kinder.includes('skillnad') && kinder.includes('sida')) {
        const d = rng.int(2, 6);
        const a = d + rng.int(2, 10);
        v = { a, b: a + d };
      } else {
        const a = rng.int(2, 15);
        v = { a, b: a + rng.int(1, 12) };
      }
      return HP.nog.uppgift({
        fraga: 'Vilken area har rektangeln?',
        bokstav,
        kinder: KINDER,
        k1,
        k2,
        v,
        komb: KOMB,
        figur: { typ: 'rektangel', b: 3, h: 2, bredd: '?', hojd: '?' },
      });
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
