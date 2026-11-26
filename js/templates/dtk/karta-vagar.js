/*
 * DTK – Karta: orter och vägar med avstånd i km.
 */
(function (root) {
  'use strict';
  const HP = root.HP;
  const { fmt } = HP;
  const n = fmt.num;

  const ORTER = ['Askby', 'Björkås', 'Dalsjö', 'Eskilsby', 'Forsa', 'Granvik', 'Hamra', 'Ingeby', 'Kärrby', 'Lövsta'];
  const NODER = [['A', 8, 50], ['B', 35, 12], ['C', 35, 88], ['D', 65, 12], ['E', 65, 88], ['F', 92, 50]];
  const KANTER = [['A', 'B'], ['A', 'C'], ['B', 'C'], ['B', 'D'], ['C', 'E'], ['D', 'E'], ['D', 'F'], ['E', 'F']];

  /** Alla enkla vägar från a till b: [{ noder, km }]. */
  function vagar(kanter, a, b) {
    const ut = [];
    const steg = (nod, besokta, km) => {
      if (nod === b) return ut.push({ noder: besokta, km });
      for (const e of kanter) {
        const nasta = e.a === nod ? e.b : e.b === nod ? e.a : null;
        if (nasta && !besokta.includes(nasta)) steg(nasta, [...besokta, nasta], km + e.km);
      }
    };
    steg(a, [a], 0);
    return ut.sort((x, y) => x.km - y.km);
  }

  function data(rng) {
    const spegelY = rng.chance(0.5);
    const namn = rng.sample(ORTER, 6);
    const id2namn = Object.fromEntries(NODER.map(([id], i) => [id, namn[i]]));
    let kanter, alla;
    do {
      kanter = KANTER.map(([a, b]) => ({ a, b, km: rng.int(12, 58) }));
      alla = vagar(kanter, 'A', 'F');
    } while (alla[1].km - alla[0].km < 3);
    return {
      diagram: {
        typ: 'karta',
        rubrik: 'Vägar mellan sex orter (avstånd i km)',
        noder: NODER.map(([id, x, y]) => ({ id, namn: id2namn[id], x, y: spegelY ? 100 - y : y })),
        kanter,
      },
      kanter,
      alla,
      N: id2namn,
    };
  }

  const vagText = (ctx, noder) => noder.map((id) => ctx.N[id]).join('–');

  const fragor = [
    {
      niva: 1,
      gen(ctx, rng) {
        const [start, via, mal] = rng.pick([['A', 'B', 'D'], ['A', 'C', 'E'], ['B', 'D', 'F'], ['C', 'E', 'F']]);
        const km = (x, y) => ctx.kanter.find((e) => (e.a === x && e.b === y) || (e.a === y && e.b === x)).km;
        const ratt = km(start, via) + km(via, mal);
        return {
          fraga: `Hur lång är vägen från ${ctx.N[start]} till ${ctx.N[mal]} om man kör via ${ctx.N[via]}?`,
          ratt,
          enhet: ' km',
          distraktorer: [
            { varde: km(start, via), misstag: 'Det är bara första delen av vägen.' },
            { varde: km(via, mal), misstag: 'Det är bara andra delen av vägen.' },
            { varde: ratt + 10, misstag: 'Addera de två sträckorna.' },
          ],
          fyllnad: [ratt - 10, ratt + 5],
          losning: [`${ctx.N[start]}–${ctx.N[via]}: ${km(start, via)} km, ${ctx.N[via]}–${ctx.N[mal]}: ${km(via, mal)} km.`, `Totalt: ${ratt} km`],
          params: { typ: 'via', start, via, mal },
        };
      },
    },
    {
      niva: 2,
      gen(ctx) {
        const [b0, b1, b2] = ctx.alla;
        return {
          fraga: `Hur lång är den kortaste vägen från ${ctx.N.A} till ${ctx.N.F}?`,
          ratt: b0.km,
          enhet: ' km',
          distraktorer: [
            { varde: b1.km, misstag: `Det är vägen ${vagText(ctx, b1.noder)} – det finns en kortare.` },
            { varde: b2.km, misstag: `Det är vägen ${vagText(ctx, b2.noder)} – det finns en kortare.` },
            { varde: ctx.alla[ctx.alla.length - 1].km, misstag: 'Det är den längsta vägen.' },
          ],
          losning: [`Jämför de möjliga vägarna, t.ex. ${ctx.alla.slice(0, 3).map((v) => `${vagText(ctx, v.noder)}: ${v.km} km`).join('; ')}.`, `Kortast: ${vagText(ctx, b0.noder)}, ${b0.km} km.`],
          params: { typ: 'kortast' },
        };
      },
    },
    {
      niva: 3,
      gen(ctx, rng) {
        const d = ctx.alla[0].km;
        const hast = rng.pick([60, 75, 80, 90, 100, 120].filter((v) => Number.isInteger((d * 60) / v)));
        const ratt = (d * 60) / hast;
        const h = d / hast;
        const falla = Math.floor(h) * 60 + Math.round((h % 1) * 100);
        return {
          fraga: `En bil kör den kortaste vägen från ${ctx.N.A} till ${ctx.N.F} med medelhastigheten ${hast} km/h. Hur många minuter tar resan?`,
          ratt,
          enhet: ' min',
          distraktorer: [
            { varde: falla, misstag: `${n(h, 2)} h är inte ${Math.floor(h)} h och ${Math.round((h % 1) * 100)} min – en timme har 60 minuter.` },
            { varde: (ctx.alla[1].km * 60) / hast, misstag: 'Det är tiden för en längre väg.' },
            { varde: d, misstag: 'Det är sträckan i km.' },
          ],
          fyllnad: [ratt + 6, ratt - 6, ratt + 12],
          maxDecimaler: 1,
          losning: [`Kortaste vägen: ${d} km.`, `Tid: ${d} / ${hast} h = ${d} · 60 / ${hast} min = ${n(ratt)} min`],
          params: { typ: 'tid', hast },
        };
      },
    },
    {
      niva: 2,
      gen(ctx, rng) {
        const kandidater = ctx.alla.slice(1).filter((v) => v.noder.length === 4);
        const vag = rng.pick(kandidater.length ? kandidater : ctx.alla.slice(1));
        const ratt = vag.km - ctx.alla[0].km;
        return {
          fraga: `Hur många kilometer längre är vägen ${vagText(ctx, vag.noder)} än den kortaste vägen från ${ctx.N.A} till ${ctx.N.F}?`,
          ratt,
          enhet: ' km',
          distraktorer: [
            { varde: vag.km, misstag: 'Det är hela vägens längd, inte skillnaden.' },
            { varde: ctx.alla[0].km, misstag: 'Det är den kortaste vägens längd.' },
            { varde: ratt + 5, misstag: 'Räkna noga.' },
          ],
          fyllnad: [ratt + 10, Math.max(1, ratt - 5)],
          min: 1,
          losning: [`${vagText(ctx, vag.noder)}: ${vag.km} km. Kortaste: ${vagText(ctx, ctx.alla[0].noder)}, ${ctx.alla[0].km} km.`, `Skillnad: ${ratt} km`],
          params: { typ: 'skillnad', vag: vag.noder },
        };
      },
    },
  ];

  HP.dtk.mall({ id: 'dtk-karta-vagar', omrade: 'kartor', titel: 'Karta – vägar och avstånd', data, fragor });
})(typeof globalThis !== 'undefined' ? globalThis : this);
