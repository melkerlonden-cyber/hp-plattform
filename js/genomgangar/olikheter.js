/*
 * Genomgång: Olikheter – lös som en ekvation, vänd vid minus.
 */
(function (root) {
  'use strict';
  const HP = root.HP;

  HP.registerGenomgang({
    id: 'olikheter',
    titel: 'Olikheter',
    ingress: 'Lös som en ekvation – men vänd tecknet när du delar med ett minustal.',
    grupp: 'Matematik',
    omraden: ['olikheter'],
    trana: { omrade: 'olikheter' },
    indata: {
      pengar: 100, glass: 15,
      enkel: { a: 2, b: 3, c: 11 },
      minus: { a: -2, c: 6 },
      inline: { a: -3, c: 12 },
      intervall: [2, 6],
      t1: { a: 4, b: 1, c: 11 }, t2: { a: -5, c: 20 }, t3: [-2, 3],
    },
    variant: {
      pengar: 80, glass: 12,
      enkel: { a: 3, b: 4, c: 19 },
      minus: { a: -4, c: 8 },
      inline: { a: -2, c: 10 },
      intervall: [1, 8],
      t1: { a: 5, b: 3, c: 22 }, t2: { a: -3, c: 15 }, t3: [-4, 2],
    },
    fria: [0], // nollpunkten på tallinjen
    berakna(d) {
      const heltal = (lo, hi) => [...Array(hi - lo).keys()].map((i) => lo + 1 + i); // lo < x ≤ hi
      return {
        glassGrans: Math.round((d.pengar / d.glass) * 100) / 100,
        glassAntal: Math.floor(d.pengar / d.glass),
        enkelSumma: d.enkel.c - d.enkel.b,
        enkelX: (d.enkel.c - d.enkel.b) / d.enkel.a,
        minusX: d.minus.c / d.minus.a,
        inlineX: d.inline.c / d.inline.a,
        heltalen: heltal(d.intervall[0], d.intervall[1]),
        antal: d.intervall[1] - d.intervall[0],
        t1Summa: d.t1.c + d.t1.b,
        t1: (d.t1.c + d.t1.b) / d.t1.a,
        t2: d.t2.c / d.t2.a,
        t3: d.t3[1] - d.t3[0],
        t3Heltal: heltal(d.t3[0], d.t3[1]),
      };
    },
    innehall(d, v, h) {
      const n = h.n;
      const e = d.enkel, m = d.minus, i = d.inline;
      return {
        exempel: {
          rubrik: 'Hur många glassar?',
          text: [`Du har ${d.pengar} kr. En glass kostar ${d.glass} kr.`, 'Hur många glassar kan du som mest köpa?'],
        },
        steg: [
          { rubrik: 'Skriv en olikhet', text: [`Antalet glassar är x. Du får inte betala mer än du har: ${d.glass}x ≤ ${d.pengar}.`] },
          { rubrik: 'Lös som en ekvation', text: [`Dela med ${d.glass}: x ≤ ${n(v.glassGrans)} (ungefär).`, `Du kan alltså köpa ${h.b(v.glassAntal + ' glassar')}.`] },
          { rubrik: 'Samma regler som för ekvationer', text: [`${e.a}x + ${e.b} < ${e.c} → ${e.a}x < ${v.enkelSumma} → x < ${n(v.enkelX)}.`] },
          {
            rubrik: 'Minustal: vänd tecknet!',
            text: [`${n(m.a)}x < ${m.c}. Dela med ${n(m.a)}: x ${h.m('>')} ${n(v.minusX)}.`, 'När du delar eller multiplicerar med ett negativt tal vänds tecknet.'],
            figur: h.tallinje([{ x: v.minusX, etikett: n(v.minusX), klass: 'falla' }, { x: 0, etikett: '0' }], v.minusX - 3, 3),
          },
          {
            testa: {
              fraga: `Lös ${n(i.a)}x ≥ ${i.c}.`,
              svar: `x ≤ ${n(v.inlineX)}`,
              forklaring: [`Dela med ${n(i.a)} och vänd tecknet: x ≤ ${n(v.inlineX)}.`],
            },
          },
          {
            rubrik: 'Räkna heltalen i ett intervall',
            text: [`${d.intervall[0]} < x ≤ ${d.intervall[1]}: heltalen är ${v.heltalen.join(', ')}.`, `Det är ${h.b(v.antal + ' stycken')}. Titta noga på < och ≤ i kanterna.`],
          },
        ],
        regel: ['Lös som en ekvation.', 'Delar eller multiplicerar du med ett negativt tal: vänd tecknet.'],
        fallor: [
          { rubrik: 'Glömt att vända', text: [`${n(m.a)}x < ${m.c} ger x > ${n(v.minusX)} – inte x < ${n(v.minusX)}.`] },
          { rubrik: 'Fel antal heltal', text: ['Är kanten med (≤) eller inte (<)? Skriv upp heltalen och räkna dem i stället för att subtrahera.'] },
        ],
        testa: [
          { fraga: `Lös ${d.t1.a}x ${HP.fmt.MINUS} ${d.t1.b} > ${d.t1.c}.`, svar: `x > ${n(v.t1)}`, forklaring: [`${d.t1.a}x > ${v.t1Summa}, så x > ${n(v.t1)}.`] },
          { fraga: `Lös ${n(d.t2.a)}x ≤ ${d.t2.c}.`, svar: `x ≥ ${n(v.t2)}`, forklaring: [`Dela med ${n(d.t2.a)} och vänd tecknet: x ≥ ${n(v.t2)}.`] },
          {
            fraga: `Hur många heltal uppfyller ${n(d.t3[0])} < x ≤ ${d.t3[1]}?`,
            svar: `${v.t3}`,
            forklaring: [`Heltalen är ${v.t3Heltal.map((x) => n(x)).join(', ')}.`],
          },
        ],
      };
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
