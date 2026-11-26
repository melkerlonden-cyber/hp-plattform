/*
 * Genomgång: Kvadreringsreglerna och konjugatregeln.
 */
(function (root) {
  'use strict';
  const HP = root.HP;

  HP.registerGenomgang({
    id: 'algebra',
    titel: 'Kvadreringsreglerna och konjugatregeln',
    ingress: 'Varför (a + b)² inte är a² + b² – med en bild.',
    grupp: 'Matematik',
    omraden: ['algebra'],
    trana: { omrade: 'algebra' },
    indata: { a: 10, b: 3, nara: 20, ett: 1, falla: 3, t1: [30, 1], t2: [50, 1], t3: { s: 7, p: 10 } },
    variant: { a: 20, b: 4, nara: 30, falla: 5, t1: [40, 2], t2: [60, 2], t3: { s: 9, p: 14 } },
    fria: [2], // tvåan i formeln a² + 2ab + b²
    berakna(d) {
      const { a, b, nara: N, ett: e } = d;
      return {
        sida: a + b,
        a2: a * a,
        ab: a * b,
        b2: b * b,
        dubbelAb: 2 * a * b,
        kvadrat: (a + b) ** 2,
        felKvadrat: a * a + b * b,
        plus: N + e,
        minus: N - e,
        N2: N * N,
        dubbelN: 2 * N * e,
        e2: e * e,
        plusKvadrat: (N + e) ** 2,
        minusKvadrat: (N - e) ** 2,
        konjugat: (N + e) * (N - e),
        fallaDubbel: 2 * d.falla,
        fallaKvadrat: d.falla ** 2,
        t1Tal: d.t1[0] + d.t1[1],
        t1A2: d.t1[0] ** 2,
        t1Ab: 2 * d.t1[0] * d.t1[1],
        t1B2: d.t1[1] ** 2,
        t1: (d.t1[0] + d.t1[1]) ** 2,
        t2Lag: d.t2[0] - d.t2[1],
        t2Hog: d.t2[0] + d.t2[1],
        t2A2: d.t2[0] ** 2,
        t2B2: d.t2[1] ** 2,
        t2: d.t2[0] ** 2 - d.t2[1] ** 2,
        t3S2: d.t3.s ** 2,
        t3P2: 2 * d.t3.p,
        t3: d.t3.s ** 2 - 2 * d.t3.p,
      };
    },
    innehall(d, v, h) {
      const M = HP.fmt.MINUS;
      return {
        exempel: {
          rubrik: 'Ett kvadratiskt rum',
          text: [`Ett rum är kvadratiskt med sidan ${v.sida} m. Det är ${d.a} m + ${d.b} m.`, 'Hur stor är golvytan – utan att räkna med stora tal?'],
        },
        steg: [
          {
            rubrik: 'Dela upp kvadraten',
            text: [`Dela golvet i fyra delar: ${v.a2}, ${v.ab}, ${v.ab} och ${v.b2} m².`, `Totalt ${v.a2} + ${v.ab} + ${v.ab} + ${v.b2} = ${h.b(v.kvadrat + ' m²')}.`],
            figur: h.kvadratDelad(d.a, d.b, [`${v.a2}`, `${v.ab}`, `${v.ab}`, `${v.b2}`, `${d.a}`, `${d.b}`]),
          },
          {
            rubrik: 'Första kvadreringsregeln',
            text: [`(a + b)² = a² + ${h.m('2ab')} + b². De två mittdelarna är "2ab".`, `${v.sida}² = ${v.a2} + ${v.dubbelAb} + ${v.b2} = ${v.kvadrat}.`],
          },
          {
            testa: {
              fraga: `Räkna ut ${v.plus}² i huvudet.`,
              svar: `${v.plusKvadrat}`,
              forklaring: [`${v.plus} = ${d.nara} + ${d.ett}: ${v.N2} + ${v.dubbelN} + ${v.e2} = ${v.plusKvadrat}.`],
            },
          },
          { rubrik: 'Andra kvadreringsregeln (minus)', text: [`(a ${M} b)² = a² ${M} 2ab + b².`, `${v.minus}² = ${v.N2} ${M} ${v.dubbelN} + ${v.e2} = ${v.minusKvadrat}.`] },
          { rubrik: 'Konjugatregeln', text: [`(a + b)(a ${M} b) = a² ${M} b². Mittdelarna tar ut varandra.`, `${v.plus} · ${v.minus} = ${v.N2} ${M} ${v.e2} = ${h.b(v.konjugat)}.`] },
        ],
        regel: ['(a + b)² = a² + 2ab + b²', `(a ${M} b)² = a² ${M} 2ab + b²`, `(a + b)(a ${M} b) = a² ${M} b²`],
        fallor: [
          { rubrik: '(a + b)² är inte a² + b²', text: [`${v.sida}² är inte ${v.a2} + ${v.b2} = ${v.felKvadrat}. Mittdelarna saknas!`] },
          { rubrik: 'b² är alltid plus', text: [`(x ${M} ${d.falla})² = x² ${M} ${v.fallaDubbel}x + ${v.fallaKvadrat}. Sista termen är positiv även med minus.`] },
        ],
        testa: [
          {
            fraga: `Räkna ut ${v.t1Tal}².`,
            svar: `${v.t1}`,
            forklaring: [`(${d.t1[0]} + ${d.t1[1]})² = ${v.t1A2} + ${v.t1Ab} + ${v.t1B2} = ${v.t1}.`],
          },
          {
            fraga: `Räkna ut ${v.t2Lag} · ${v.t2Hog}.`,
            svar: `${v.t2}`,
            forklaring: [`Konjugatregeln: (${d.t2[0]} ${M} ${d.t2[1]})(${d.t2[0]} + ${d.t2[1]}) = ${v.t2A2} ${M} ${v.t2B2} = ${v.t2}.`],
          },
          {
            fraga: `x + y = ${d.t3.s} och xy = ${d.t3.p}. Vad är x² + y²?`,
            svar: `${v.t3}`,
            forklaring: [`(x + y)² = x² + 2xy + y², så x² + y² = ${v.t3S2} ${M} ${v.t3P2} = ${v.t3}.`],
          },
        ],
      };
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
