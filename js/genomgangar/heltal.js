/*
 * Genomgång: Delbarhet och heltal.
 */
(function (root) {
  'use strict';
  const HP = root.HP;
  const sgd = (a, b) => (b ? sgd(b, a % b) : a);

  HP.registerGenomgang({
    id: 'heltal',
    titel: 'Delbarhet och heltal',
    ingress: 'Går det jämnt ut? Snabba test och fällan med gemensamma faktorer.',
    grupp: 'Kvantitativa resonemang',
    omraden: ['heltal'],
    trana: { omrade: 'heltal' },
    indata: {
      elever: 36, lag: [6, 5],
      faktorer: [2, 3],
      falla: [4, 6],
      inline: 42,
      t1: { tal: 75, med: 15 }, t2: [6, 4], t3: 123,
    },
    variant: {
      elever: 48, lag: [8, 5],
      faktorer: [2, 5],
      falla: [6, 9],
      inline: 70,
      t1: { tal: 84, med: 12 }, t2: [10, 4], t3: 252,
    },
    fria: [0, 2, 3, 5], // snabbtesten: jämnt (2), siffersumma (3), slutar på 0 eller 5 (5)
    berakna(d) {
      const [p, q] = d.faktorer;
      const [a, b] = d.falla;
      const delar = (n, k) => n % k === 0;
      const siffersumma = (n) => String(n).split('').reduce((s, c) => s + Number(c), 0);
      return {
        lagStorlek: d.elever / d.lag[0],
        kvot: Math.floor(d.elever / d.lag[1]),
        rest: d.elever % d.lag[1],
        produkt: p * q,
        produktFalla: a * b,
        mgm: (a * b) / sgd(a, b),
        inlineSvar: delar(d.inline, p * q) ? 'ja' : 'nej',
        inlineKvot: d.inline / (p * q),
        t1Svar: delar(d.t1.tal, d.t1.med) ? 'ja' : 'nej',
        t1Kvot: d.t1.tal / d.t1.med,
        t2: (d.t2[0] * d.t2[1]) / sgd(d.t2[0], d.t2[1]),
        t3Summa: siffersumma(d.t3),
        t3Svar: delar(siffersumma(d.t3), 3) ? 'ja' : 'nej',
        t3Kvot: d.t3 / 3,
      };
    },
    innehall(d, v, h) {
      const [p, q] = d.faktorer;
      const [a, b] = d.falla;
      return {
        exempel: {
          rubrik: 'Lag på idrotten',
          text: [`${d.elever} elever ska delas in i lika stora lag.`, `Går det med lag om ${d.lag[0]}? Lag om ${d.lag[1]}?`],
        },
        steg: [
          {
            rubrik: 'Delbart = ingen rest',
            text: [`${d.elever} / ${d.lag[0]} = ${v.lagStorlek}. Det går jämnt ut.`, `${d.elever} / ${d.lag[1]} = ${v.kvot} med resten ${v.rest}. Det går ${h.b('inte')}.`],
          },
          {
            rubrik: 'Snabbtest',
            text: ['Delbart med 2: talet är jämnt. Delbart med 3: siffersumman är delbar med 3.', 'Delbart med 5: talet slutar på 0 eller 5.'],
          },
          {
            rubrik: 'Två faktorer utan gemensamt',
            text: [`${p} och ${q} har inga gemensamma faktorer. Delbart med båda betyder delbart med ${p} · ${q} = ${v.produkt}.`],
          },
          {
            testa: {
              fraga: `Är ${d.inline} delbart med ${v.produkt}?`,
              svar: v.inlineSvar,
              forklaring: [`${d.inline} är delbart med både ${p} och ${q}: ${d.inline} / ${v.produkt} = ${v.inlineKvot}.`],
            },
          },
        ],
        regel: [`Delbart med a och b → delbart med a · b, om a och b saknar gemensamma faktorer.`, 'Osäker? Testa med några små tal.'],
        fallor: [
          { rubrik: 'Gemensamma faktorer', text: [`Delbart med ${a} och ${b} betyder inte delbart med ${v.produktFalla}.`, `Talet ${v.mgm} är delbart med båda men inte med ${v.produktFalla}.`] },
          { rubrik: 'Läs "heltal" noga', text: ['I NOG avgör ofta ordet "positivt heltal" svaret. Utan det kan talet vara ett bråk eller negativt.'] },
        ],
        testa: [
          {
            fraga: `Är ${d.t1.tal} delbart med ${d.t1.med}?`,
            svar: v.t1Svar,
            forklaring: [`${d.t1.tal} / ${d.t1.med} = ${h.n(v.t1Kvot)}${Number.isInteger(v.t1Kvot) ? '' : ' – inte ett heltal'}.`],
          },
          {
            fraga: `n är delbart med både ${d.t2[0]} och ${d.t2[1]}. Vilket är det minsta positiva n?`,
            svar: `${v.t2}`,
            forklaring: [`Det minsta tal som båda går upp i är ${v.t2} – inte ${d.t2[0]} · ${d.t2[1]}, eftersom de har en gemensam faktor.`],
          },
          {
            fraga: `Är ${d.t3} delbart med 3?`,
            svar: v.t3Svar,
            forklaring: [`Siffersumman är ${v.t3Summa}, som är delbar med 3. ${d.t3} / 3 = ${v.t3Kvot}.`],
          },
        ],
      };
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
