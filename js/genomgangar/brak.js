/*
 * Genomgång: Bråk – addera, multiplicera och dividera.
 */
(function (root) {
  'use strict';
  const HP = root.HP;
  const F = (t, n) => new HP.Frac(t, n);

  HP.registerGenomgang({
    id: 'brak',
    titel: 'Bråk',
    ingress: 'Pizzabitar, liknämnigt och att dela med ett bråk.',
    grupp: 'Matematik',
    omraden: ['brak'],
    trana: { omrade: 'brak' },
    indata: {
      pizza: { bitar: 8, du: 3, kompis: 2 },
      lik: [[1, 2], [1, 3]],
      inline: [[1, 4], [1, 6]],
      gang: [[1, 2], [3, 4]],
      dela: { liter: 3, glas: [1, 4] },
      falla2: { tal: 6, del: [1, 2] },
      t1: [[2, 3], [1, 4]],
      t2: [[2, 5], [3, 4]],
      t3: { tal: 4, del: [2, 3] },
    },
    variant: {
      pizza: { bitar: 10, du: 4, kompis: 3 },
      lik: [[1, 2], [1, 5]],
      inline: [[1, 3], [1, 6]],
      gang: [[1, 3], [3, 5]],
      dela: { liter: 2, glas: [1, 3] },
      falla2: { tal: 5, del: [1, 4] },
      t1: [[3, 4], [1, 6]],
      t2: [[3, 7], [2, 3]],
      t3: { tal: 6, del: [3, 4] },
    },
    fria: [],
    berakna(d) {
      const fr = ([t, n]) => F(t, n);
      const lika = ([a, b]) => {
        const L = HP.lcm(a[1], b[1]);
        return { L, t1: a[0] * (L / a[1]), t2: b[0] * (L / b[1]), summa: fr(a).add(fr(b)) };
      };
      const lik = lika(d.lik), inl = lika(d.inline), t1 = lika(d.t1);
      return {
        uppatet: d.pizza.du + d.pizza.kompis,
        likL: lik.L, likT1: lik.t1, likT2: lik.t2, likSumma: lik.summa,
        likFel: F(d.lik[0][0] + d.lik[1][0], d.lik[0][1] + d.lik[1][1]),
        inlL: inl.L, inlT1: inl.t1, inlT2: inl.t2, inlSumma: inl.summa,
        gang: fr(d.gang[0]).mul(fr(d.gang[1])),
        delaInv: fr(d.dela.glas).inv(),
        dela: fr(d.dela.glas).inv().mul(d.dela.liter),
        falla2: fr(d.falla2.del).inv().mul(d.falla2.tal),
        falla2Inv: fr(d.falla2.del).inv(),
        t1L: t1.L, t1T1: t1.t1, t1T2: t1.t2, t1Summa: t1.summa,
        t2Raw: [d.t2[0][0] * d.t2[1][0], d.t2[0][1] * d.t2[1][1]],
        t2: fr(d.t2[0]).mul(fr(d.t2[1])),
        t3Inv: fr(d.t3.del).inv(),
        t3: fr(d.t3.del).inv().mul(d.t3.tal),
      };
    },
    innehall(d, v, h) {
      const p = d.pizza;
      const fr = (x) => h.fr(x[0], x[1]);
      return {
        exempel: {
          rubrik: 'Pizzabitar',
          text: [`En pizza är delad i ${p.bitar} lika stora bitar. Du äter ${p.du} och en kompis äter ${p.kompis}.`, 'Hur stor del av pizzan är uppäten?'],
          figur: h.pizza(p.bitar, p.du, p.kompis),
        },
        steg: [
          { rubrik: 'Bråk är delar av en helhet', text: [`${h.fr(p.du, p.bitar)} betyder ${p.du} av ${p.bitar} lika stora bitar.`, 'Nämnaren (under strecket) säger hur stora bitarna är.'] },
          { rubrik: 'Samma nämnare: addera täljarna', text: [`${h.fr(p.du, p.bitar)} + ${h.fr(p.kompis, p.bitar)} = ${h.fr(v.uppatet, p.bitar)}.`, 'Bitarna är lika stora, så det är bara att räkna dem.'] },
          {
            rubrik: 'Olika nämnare: gör liknämnigt',
            text: [`${fr(d.lik[0])} + ${fr(d.lik[1])}: dela båda i bitar med nämnaren ${v.likL}.`, `${h.fr(v.likT1, v.likL)} + ${h.fr(v.likT2, v.likL)} = ${h.frac(v.likSumma)}.`],
          },
          {
            testa: {
              fraga: `Vad är ${fr(d.inline[0])} + ${fr(d.inline[1])}?`,
              svar: h.frac(v.inlSumma),
              forklaring: [`Gemensam nämnare ${v.inlL}: ${h.fr(v.inlT1, v.inlL)} + ${h.fr(v.inlT2, v.inlL)} = ${h.frac(v.inlSumma)}.`],
            },
          },
          { rubrik: 'Gånger: rakt över', text: [`${fr(d.gang[0])} av ${fr(d.gang[1])}: ${fr(d.gang[0])} · ${fr(d.gang[1])} = ${h.frac(v.gang)}.`, 'Täljare gånger täljare, nämnare gånger nämnare.'] },
          {
            rubrik: 'Dela med ett bråk: vänd och multiplicera',
            text: [`Hur många glas på ${fr(d.dela.glas)} liter fyller ${d.dela.liter} liter?`, `${d.dela.liter} / ${fr(d.dela.glas)} = ${d.dela.liter} · ${h.frac(v.delaInv)} = ${h.b(h.frac(v.dela))}.`],
          },
        ],
        regel: ['Plus och minus: gör liknämnigt först.', 'Gånger: rakt över. Delat med ett bråk: vänd det och multiplicera.'],
        fallor: [
          { rubrik: 'Addera inte nämnarna', text: [`${fr(d.lik[0])} + ${fr(d.lik[1])} är inte ${h.frac(v.likFel)}. Rätt är ${h.frac(v.likSumma)}.`] },
          { rubrik: 'Dela med ett bråk ger större tal', text: [`${d.falla2.tal} / ${fr(d.falla2.del)} = ${d.falla2.tal} · ${h.frac(v.falla2Inv)} = ${h.frac(v.falla2)}. Det blir mer, inte mindre!`] },
        ],
        testa: [
          {
            fraga: `Vad är ${fr(d.t1[0])} + ${fr(d.t1[1])}?`,
            svar: h.frac(v.t1Summa),
            forklaring: [`Gemensam nämnare ${v.t1L}: ${h.fr(v.t1T1, v.t1L)} + ${h.fr(v.t1T2, v.t1L)} = ${h.frac(v.t1Summa)}.`],
          },
          { fraga: `Vad är ${fr(d.t2[0])} · ${fr(d.t2[1])}?`, svar: h.frac(v.t2), forklaring: [`Rakt över: ${h.fr(v.t2Raw[0], v.t2Raw[1])} = ${h.frac(v.t2)}.`] },
          { fraga: `Vad är ${d.t3.tal} / ${fr(d.t3.del)}?`, svar: h.frac(v.t3), forklaring: [`Vänd och multiplicera: ${d.t3.tal} · ${h.frac(v.t3Inv)} = ${h.frac(v.t3)}.`] },
        ],
      };
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
