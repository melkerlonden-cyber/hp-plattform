/*
 * Genomgång: Potenser och potenslagar.
 */
(function (root) {
  'use strict';
  const HP = root.HP;

  HP.registerGenomgang({
    id: 'potenser',
    titel: 'Potenser',
    ingress: 'Bakterier som delar sig – och de tre potenslagarna.',
    grupp: 'Matematik',
    omraden: ['potenser'],
    trana: { omrade: 'potenser' },
    indata: {
      bas: 2, delningar: 5,
      gang: [3, 4], dela: [6, 2], potPot: [3, 2],
      inline: { bas: 3, e: [2, 3] },
      noll: { bas: 5, e: 0 }, neg: { bas: 2, e: -1 },
      omskriv: { stor: 8, liten: 4, e: [2, 1] },
      t1: { bas: 10, e: [4, 2] }, t2: { bas: 3, e: [2, 3] }, t3: { tal: 4, e: 3, bas: 2 },
    },
    variant: {
      bas: 3, delningar: 4,
      gang: [2, 5], dela: [7, 3], potPot: [2, 4],
      inline: { bas: 2, e: [3, 4] },
      noll: { bas: 7, e: 0 }, neg: { bas: 4, e: -1 },
      omskriv: { stor: 27, liten: 9, e: [2, 1] },
      t1: { bas: 10, e: [5, 3] }, t2: { bas: 2, e: [3, 2] }, t3: { tal: 9, e: 2, bas: 3 },
    },
    fria: [],
    berakna(d) {
      const B = d.bas;
      const logB = (x, b) => Math.round(Math.log(x) / Math.log(b));
      const o = d.omskriv;
      const eStor = logB(o.stor, B), eLiten = logB(o.liten, B);
      return {
        efter: B ** d.delningar,
        gangE: d.gang[0] + d.gang[1],
        gangV: B ** (d.gang[0] + d.gang[1]),
        gangFel: d.gang[0] * d.gang[1],
        delaE: d.dela[0] - d.dela[1],
        delaV: B ** (d.dela[0] - d.dela[1]),
        potPotE: d.potPot[0] * d.potPot[1],
        potPotV: B ** (d.potPot[0] * d.potPot[1]),
        inlineE: d.inline.e[0] + d.inline.e[1],
        inlineV: d.inline.bas ** (d.inline.e[0] + d.inline.e[1]),
        nollV: 1,
        negV: new HP.Frac(1, d.neg.bas),
        eStor, eLiten,
        omskrivE1: eStor * o.e[0],
        omskrivE2: eLiten * o.e[1],
        omskrivE: eStor * o.e[0] + eLiten * o.e[1],
        t1E: d.t1.e[0] - d.t1.e[1],
        t1: d.t1.bas ** (d.t1.e[0] - d.t1.e[1]),
        t2E: d.t2.e[0] * d.t2.e[1],
        t2: d.t2.bas ** (d.t2.e[0] * d.t2.e[1]),
        t3Ett: logB(d.t3.tal, d.t3.bas),
        t3: logB(d.t3.tal, d.t3.bas) * d.t3.e,
      };
    },
    innehall(d, v, h) {
      const P = HP.fmt.pow;
      const B = d.bas;
      const faktorer = Array(d.delningar).fill(B).join(' · ');
      return {
        exempel: {
          rubrik: 'Bakterier som delar sig',
          text: [`En bakterie blir ${B}. Efter nästa delning är varje en ${B} igen, och så vidare.`, `Hur många bakterier finns efter ${d.delningar} delningar?`],
        },
        steg: [
          { rubrik: 'Potens = upprepad multiplikation', text: [`${P(B, d.delningar)} = ${faktorer} = ${h.b(v.efter)}.`, `Basen (${B}) multipliceras med sig själv så många gånger som exponenten (${d.delningar}) säger.`] },
          { rubrik: 'Gånger: addera exponenterna', text: [`${P(B, d.gang[0])} · ${P(B, d.gang[1])} = ${P(B, v.gangE)} = ${v.gangV}.`, 'Räkna faktorerna: först några, sedan några till.'] },
          { rubrik: 'Delat: subtrahera exponenterna', text: [`${P(B, d.dela[0])} / ${P(B, d.dela[1])} = ${P(B, v.delaE)} = ${v.delaV}.`, 'Lika många faktorer tar ut varandra.'] },
          {
            testa: {
              fraga: `Skriv ${P(d.inline.bas, d.inline.e[0])} · ${P(d.inline.bas, d.inline.e[1])} som en potens.`,
              svar: `${P(d.inline.bas, v.inlineE)} = ${v.inlineV}`,
              forklaring: [`Samma bas, gånger: ${d.inline.e[0]} + ${d.inline.e[1]} = ${v.inlineE}.`],
            },
          },
          { rubrik: 'Potens av potens: multiplicera', text: [`(${P(B, d.potPot[0])})<sup>${d.potPot[1]}</sup> = ${P(B, v.potPotE)} = ${v.potPotV}.`] },
          { rubrik: 'Exponenten noll och minus', text: [`${P(d.noll.bas, d.noll.e)} = ${v.nollV}. ${P(d.neg.bas, HP.fmt.num(d.neg.e))} = ${h.frac(v.negV)}.`, 'Minus i exponenten betyder "ett delat med".'] },
        ],
        regel: ['Samma bas: gånger → addera exponenterna, delat → subtrahera.', 'Potens av potens → multiplicera exponenterna.'],
        fallor: [
          { rubrik: 'Multiplicera inte exponenterna vid gånger', text: [`${P(B, d.gang[0])} · ${P(B, d.gang[1])} är ${P(B, v.gangE)}, inte ${P(B, v.gangFel)}.`] },
          {
            rubrik: 'Olika baser: skriv om först',
            text: [`${d.omskriv.stor} = ${P(B, v.eStor)} och ${d.omskriv.liten} = ${P(B, v.eLiten)}.`, `${P(d.omskriv.stor, d.omskriv.e[0])} · ${P(d.omskriv.liten, d.omskriv.e[1])} = ${P(B, v.omskrivE1)} · ${P(B, v.omskrivE2)} = ${P(B, v.omskrivE)}.`],
          },
        ],
        testa: [
          { fraga: `Vad är ${P(d.t1.bas, d.t1.e[0])} / ${P(d.t1.bas, d.t1.e[1])}?`, svar: `${P(d.t1.bas, v.t1E)} = ${HP.fmt.num(v.t1)}`, forklaring: [`Delat: ${d.t1.e[0]} ${HP.fmt.MINUS} ${d.t1.e[1]} = ${v.t1E}.`] },
          { fraga: `Vad är (${P(d.t2.bas, d.t2.e[0])})<sup>${d.t2.e[1]}</sup>?`, svar: `${P(d.t2.bas, v.t2E)} = ${v.t2}`, forklaring: [`Potens av potens: ${d.t2.e[0]} · ${d.t2.e[1]} = ${v.t2E}.`] },
          {
            fraga: `Skriv ${P(d.t3.tal, d.t3.e)} som en potens av ${d.t3.bas}.`,
            svar: P(d.t3.bas, v.t3),
            forklaring: [`${d.t3.tal} = ${P(d.t3.bas, v.t3Ett)}, så ${P(d.t3.tal, d.t3.e)} = ${P(d.t3.bas, `${v.t3Ett} · ${d.t3.e}`)} = ${P(d.t3.bas, v.t3)}.`],
          },
        ],
      };
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
