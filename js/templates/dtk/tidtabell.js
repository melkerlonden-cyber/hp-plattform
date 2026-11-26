/*
 * DTK – Schema: busstidtabell med fyra turer och fem hållplatser.
 * En av turerna är en expressbuss som inte stannar vid två hållplatser (–).
 */
(function (root) {
  'use strict';
  const HP = root.HP;
  const { kat } = HP.dtk;

  const HALLPLATSER = ['Centralen', 'Torget', 'Skolan', 'Sjukhuset', 'Ängen', 'Kyrkan', 'Hamnen', 'Parken'];
  const klocka = (m) => `${Math.floor(m / 60)}.${String(m % 60).padStart(2, '0')}`;

  function data(rng) {
    const stopp = [rng.pick(HALLPLATSER.slice(0, 1)), ...rng.sample(HALLPLATSER.slice(1), 4)];
    const forsta = 6 * 60 + rng.int(6, 10) * 5;
    const intervall = rng.pick([20, 25, 30]);
    const express = rng.int(1, 2);
    const turer = [0, 1, 2, 3].map((t) => {
      const start = forsta + t * intervall;
      const tider = [start];
      for (let s = 1; s < 5; s++) tider.push(tider[s - 1] + rng.int(4, 9) - (t === express ? 1 : 0));
      return tider;
    });
    const rader = stopp.map((namn, s) => ({
      namn,
      varden: turer.map((tider, t) => (t === express && (s === 2 || s === 3) ? '–' : klocka(tider[s]))),
    }));
    return {
      diagram: { typ: 'tabell', rubrik: `Tidtabell, buss 4 mot ${stopp[4]}`, hornrubrik: 'Hållplats', kolumner: ['Tur 1', 'Tur 2', 'Tur 3', 'Tur 4'], rader, fotnot: `– = bussen stannar inte. Tur ${express + 1} är expressbuss.` },
      stopp,
      turer,
      express,
    };
  }

  const res = (ctx, t) => ctx.turer[t][4] - ctx.turer[t][0];

  const fragor = [
    {
      niva: 1,
      gen(ctx, rng) {
        const t = rng.int(0, 3);
        return {
          fraga: `Hur många minuter tar resan från ${ctx.stopp[0]} till ${ctx.stopp[4]} med tur ${t + 1}?`,
          ratt: res(ctx, t),
          enhet: ' min',
          distraktorer: [
            { varde: ctx.turer[t][3] - ctx.turer[t][0], misstag: `Det är tiden till ${ctx.stopp[3]}.` },
            { varde: res(ctx, (t + 1) % 4) === res(ctx, t) ? res(ctx, t) + 5 : res(ctx, (t + 1) % 4), misstag: 'Läs av rätt tur.' },
            { varde: res(ctx, t) + 10, misstag: 'Räkna minuterna mellan avgång och ankomst noga.' },
          ],
          fyllnad: [res(ctx, t) + 3, res(ctx, t) - 3],
          min: 1,
          losning: [`Tur ${t + 1} går från ${ctx.stopp[0]} kl. ${klocka(ctx.turer[t][0])} och är framme kl. ${klocka(ctx.turer[t][4])}.`, `Restid: ${res(ctx, t)} minuter`],
          params: { typ: 'restid', t },
        };
      },
    },
    {
      niva: 2,
      gen(ctx, rng) {
        const t = rng.int(0, 2);
        const senast = ctx.turer[t][4] + rng.int(1, Math.max(1, ctx.turer[t + 1][4] - ctx.turer[t][4] - 1));
        return {
          fraga: `Du ska vara vid ${ctx.stopp[4]} senast kl. ${klocka(senast)}. Vilken är den senaste tur du kan ta från ${ctx.stopp[0]}?`,
          ratt: kat(`Tur ${t + 1}`),
          distraktorer: [{ varde: kat(`Tur ${t + 2}`), misstag: `Tur ${t + 2} kommer fram först kl. ${klocka(ctx.turer[t + 1][4])}.` }],
          fyllnad: [0, 1, 2, 3].map((i) => kat(`Tur ${i + 1}`)),
          losning: [`Ankomsttider till ${ctx.stopp[4]}: ${ctx.turer.map((x, i) => `tur ${i + 1} kl. ${klocka(x[4])}`).join(', ')}.`, `Senaste turen som är framme senast ${klocka(senast)}: tur ${t + 1}.`],
          params: { typ: 'senast', senast },
        };
      },
    },
    {
      niva: 2,
      gen(ctx) {
        const e = ctx.express;
        const vanliga = [0, 1, 2, 3].filter((t) => t !== e);
        const snitt = vanliga.reduce((a, t) => a + res(ctx, t), 0) / 3;
        const ratt = res(ctx, 0) - res(ctx, e);
        return {
          fraga: `Hur många minuter kortare restid från ${ctx.stopp[0]} till ${ctx.stopp[4]} har expressturen (tur ${e + 1}) jämfört med tur 1?`,
          ratt,
          enhet: ' min',
          distraktorer: [
            { varde: res(ctx, e), misstag: 'Det är expressturens restid, inte skillnaden.' },
            { varde: res(ctx, 0), misstag: 'Det är tur 1:s restid.' },
            { varde: Math.abs(ctx.turer[e][0] - ctx.turer[0][0]), misstag: 'Det är skillnaden i avgångstid.' },
          ],
          fyllnad: [ratt + 2, ratt + 4, Math.round(snitt)],
          losning: [`Tur 1: ${res(ctx, 0)} min. Tur ${e + 1}: ${res(ctx, e)} min.`, `Skillnad: ${ratt} minuter`],
          params: { typ: 'express' },
        };
      },
    },
    {
      niva: 3,
      gen(ctx, rng) {
        const t = rng.int(1, 3);
        const ankomst = ctx.turer[t - 1][1] + rng.int(1, ctx.turer[t][1] - ctx.turer[t - 1][1] - 1);
        const ratt = ctx.turer[t][1] - ankomst;
        return {
          fraga: `Anna kommer till hållplatsen ${ctx.stopp[1]} kl. ${klocka(ankomst)}. Hur många minuter måste hon vänta på nästa buss mot ${ctx.stopp[4]}?`,
          ratt,
          enhet: ' min',
          distraktorer: [
            { varde: ctx.turer[t][1] - ctx.turer[t - 1][1], misstag: 'Det är tiden mellan två turer, inte väntetiden.' },
            { varde: ctx.turer[t][0] - ankomst > 0 ? ctx.turer[t][0] - ankomst : ratt + 7, misstag: `Bussen går från ${ctx.stopp[1]}, inte från ${ctx.stopp[0]}.` },
            { varde: ratt + 5, misstag: 'Räkna minuterna noga.' },
          ],
          fyllnad: [ratt + 3, ratt + 10, Math.max(1, ratt - 2)],
          min: 1,
          losning: [`Nästa buss från ${ctx.stopp[1]} efter kl. ${klocka(ankomst)} är tur ${t + 1} kl. ${klocka(ctx.turer[t][1])}.`, `Väntetid: ${ratt} minuter`],
          params: { typ: 'vanta', ankomst },
        };
      },
    },
  ];

  HP.dtk.mall({ id: 'dtk-tidtabell', omrade: 'kartor', titel: 'Tidtabell', data, fragor });
})(typeof globalThis !== 'undefined' ? globalThis : this);
