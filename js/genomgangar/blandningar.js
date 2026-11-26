/*
 * Genomgång: Blandningar och halt.
 */
(function (root) {
  'use strict';
  const HP = root.HP;

  HP.registerGenomgang({
    id: 'blandningar',
    titel: 'Blandningar och halt',
    ingress: 'Saft, saltvatten och varför man räknar i gram – inte i procent.',
    grupp: 'Matematik',
    omraden: ['blandningar'],
    trana: { omrade: 'blandningar' },
    indata: {
      saft: { koncentrat: 1, vatten: 4 },
      losning: { total: 200, salt: 30 },
      vatten: 100,
      inline: { total: 400, pct: 5 },
      blanda: [{ g: 100, pct: 10 }, { g: 300, pct: 30 }],
      t1: { socker: 50, total: 250 }, t2: { total: 600, pct: 20, mal: 15 }, t3: [{ g: 200, pct: 10 }, { g: 200, pct: 20 }],
    },
    variant: {
      saft: { koncentrat: 1, vatten: 3 },
      losning: { total: 250, salt: 50 },
      vatten: 250,
      inline: { total: 300, pct: 6 },
      blanda: [{ g: 100, pct: 5 }, { g: 300, pct: 15 }],
      t1: { socker: 30, total: 120 }, t2: { total: 400, pct: 30, mal: 20 }, t3: [{ g: 100, pct: 8 }, { g: 300, pct: 16 }],
    },
    fria: [],
    berakna(d) {
      const s = d.saft, l = d.losning, b = d.blanda, t3 = d.t3;
      const saltB = b.map((x) => (x.g * x.pct) / 100);
      const saltT3 = t3.map((x) => (x.g * x.pct) / 100);
      const t2Salt = (d.t2.total * d.t2.pct) / 100;
      return {
        saftDelar: s.koncentrat + s.vatten,
        saftPct: (s.koncentrat / (s.koncentrat + s.vatten)) * 100,
        halt: (l.salt / l.total) * 100,
        haltAndel: l.salt / l.total,
        nyTotal: l.total + d.vatten,
        nyHalt: (l.salt / (l.total + d.vatten)) * 100,
        inline: (d.inline.total * d.inline.pct) / 100,
        inlineAndel: d.inline.pct / 100,
        saltB,
        saltBSumma: saltB[0] + saltB[1],
        totalB: b[0].g + b[1].g,
        blandHalt: ((saltB[0] + saltB[1]) / (b[0].g + b[1].g)) * 100,
        felHalt: (b[0].pct + b[1].pct) / 2,
        vattenDel: l.total - l.salt,
        felVatten: Math.round((l.salt / (l.total - l.salt)) * 1000) / 10,
        t1: (d.t1.socker / d.t1.total) * 100,
        t2Salt,
        t2Ny: t2Salt / (d.t2.mal / 100),
        t2: t2Salt / (d.t2.mal / 100) - d.t2.total,
        saltT3,
        saltT3Summa: saltT3[0] + saltT3[1],
        totalT3: t3[0].g + t3[1].g,
        t3: ((saltT3[0] + saltT3[1]) / (t3[0].g + t3[1].g)) * 100,
      };
    },
    innehall(d, v, h) {
      const n = h.n;
      const s = d.saft, l = d.losning, b = d.blanda;
      return {
        exempel: {
          rubrik: 'Blanda saft',
          text: [`Saft blandas av ${s.koncentrat} del koncentrat och ${s.vatten} delar vatten.`, `Det blir ${v.saftDelar} delar totalt, alltså ${n(v.saftPct)} % koncentrat.`],
          figur: h.prickar([{ antal: s.koncentrat, klass: 'b', etikett: 'koncentrat' }, { antal: s.vatten, klass: 'a', etikett: 'vatten' }]),
        },
        steg: [
          { rubrik: 'Halt = ämne / totalt', text: [`${l.total} g saltlösning innehåller ${l.salt} g salt.`, `Halt: ${l.salt} / ${l.total} = ${n(v.haltAndel)} = ${h.b(n(v.halt) + ' %')}.`] },
          { rubrik: 'Saltet försvinner inte när man späder', text: [`Häll i ${d.vatten} g vatten: fortfarande ${l.salt} g salt, men nu ${v.nyTotal} g lösning.`, `Ny halt: ${l.salt} / ${v.nyTotal} = ${h.b(n(v.nyHalt) + ' %')}.`] },
          {
            testa: {
              fraga: `Hur många gram salt finns i ${d.inline.total} g lösning som håller ${d.inline.pct} %?`,
              svar: `${n(v.inline)} g`,
              forklaring: [`${n(v.inlineAndel)} · ${d.inline.total} = ${n(v.inline)} g.`],
            },
          },
          {
            rubrik: 'Blanda två lösningar: räkna gram',
            text: [`${b[0].g} g med ${b[0].pct} % ger ${n(v.saltB[0])} g salt. ${b[1].g} g med ${b[1].pct} % ger ${n(v.saltB[1])} g.`, `Totalt ${n(v.saltBSumma)} g salt i ${v.totalB} g: ${h.b(n(v.blandHalt) + ' %')}.`],
          },
        ],
        regel: ['Halt = mängd ämne / total mängd.', 'Räkna i gram – gram kan läggas ihop, procent kan inte.'],
        fallor: [
          { rubrik: 'Medel av halterna', text: [`Medel av ${b[0].pct} % och ${b[1].pct} % är ${n(v.felHalt)} %, men rätt svar var ${n(v.blandHalt)} %.`, 'Mängderna måste vägas in.'] },
          { rubrik: 'Hela lösningen i nämnaren', text: [`${l.salt} g salt i ${v.vattenDel} g vatten ger ${l.salt} / ${l.total}, inte ${l.salt} / ${v.vattenDel} (ca ${n(v.felVatten)} %).`] },
        ],
        testa: [
          { fraga: `${d.t1.socker} g socker finns i ${d.t1.total} g sockerlösning. Hur många procent socker?`, svar: `${n(v.t1)} %`, forklaring: [`${d.t1.socker} / ${d.t1.total} = ${n(v.t1)} %.`] },
          {
            fraga: `Du har ${d.t2.total} g lösning med ${d.t2.pct} % salt. Hur mycket vatten ska du hälla i för att få ${d.t2.mal} %?`,
            svar: `${n(v.t2)} g`,
            forklaring: [`Salt: ${n(v.t2Salt)} g. Det ska vara ${d.t2.mal} % av den nya totalen: ${n(v.t2Salt)} / ${n(d.t2.mal / 100)} = ${n(v.t2Ny)} g.`, `Vatten: ${n(v.t2Ny)} − ${d.t2.total} = ${n(v.t2)} g.`],
          },
          {
            fraga: `Du blandar ${d.t3[0].g} g med ${d.t3[0].pct} % och ${d.t3[1].g} g med ${d.t3[1].pct} %. Vilken halt får blandningen?`,
            svar: `${n(v.t3)} %`,
            forklaring: [`Salt: ${n(v.saltT3[0])} + ${n(v.saltT3[1])} = ${n(v.saltT3Summa)} g i ${v.totalT3} g: ${n(v.t3)} %.`],
          },
        ],
      };
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
