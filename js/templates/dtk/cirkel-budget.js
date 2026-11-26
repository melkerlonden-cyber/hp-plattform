/*
 * DTK – Cirkeldiagram: en kommuns budget fördelad på verksamheter.
 */
(function (root) {
  'use strict';
  const HP = root.HP;
  const { fmt } = HP;
  const n = fmt.num;

  const POSTER = ['Skola', 'Vård och omsorg', 'Fritid och kultur', 'Teknik och miljö', 'Administration'];

  function data(rng) {
    let delar;
    do {
      // 20 enheter à 5 % fördelade på fem poster (minst 5 % var)
      const kvar = Array(5).fill(1);
      for (let i = 0; i < 15; i++) kvar[rng.int(0, 4)]++;
      delar = kvar.map((k) => k * 5);
    } while (new Set(delar).size < 4);
    const T = rng.pick([240, 300, 360, 400, 480, 500, 600, 800]);
    const ar = rng.int(2022, 2026);
    return {
      diagram: {
        typ: 'cirkel',
        rubrik: `Kommunens budget ${ar}, fördelad på verksamheter`,
        delar: POSTER.map((namn, i) => ({ namn, varde: delar[i] })),
        total: T,
        fotnot: `Den totala budgeten är ${T} miljoner kronor.`,
      },
      delar,
      T,
    };
  }

  const fragor = [
    {
      niva: 1,
      gen(ctx, rng) {
        const k = rng.int(0, 4);
        return {
          fraga: `Hur stor andel av budgeten går till ${POSTER[k].toLowerCase()}?`,
          ratt: ctx.delar[k],
          enhet: ' %',
          distraktorer: [
            { varde: ctx.delar[(k + 1) % 5], misstag: `Det är andelen för ${POSTER[(k + 1) % 5].toLowerCase()}.` },
            { varde: 100 - ctx.delar[k], misstag: 'Det är andelen för alla andra verksamheter tillsammans.' },
            { varde: (ctx.T * ctx.delar[k]) / 100, misstag: 'Det är beloppet i miljoner kronor, inte andelen.' },
          ],
          fyllnad: [ctx.delar[k] + 5, ctx.delar[k] - 5, 20],
          min: 0,
          max: 100,
          losning: [`Sektorn för ${POSTER[k].toLowerCase()} är märkt ${ctx.delar[k]} %.`],
          params: { typ: 'andel', k },
        };
      },
    },
    {
      niva: 2,
      gen(ctx, rng) {
        const k = rng.int(0, 4);
        const ratt = (ctx.T * ctx.delar[k]) / 100;
        return {
          fraga: `Hur många miljoner kronor går till ${POSTER[k].toLowerCase()}?`,
          ratt,
          enhet: ' mkr',
          distraktorer: [
            { varde: ctx.delar[k], misstag: 'Det är procentsatsen – räkna ut så många procent av den totala budgeten.' },
            { varde: (ctx.T * ctx.delar[k]) / 10, misstag: 'Dela med 100, inte med 10.' },
            { varde: (ctx.T * ctx.delar[(k + 1) % 5]) / 100, misstag: `Det är beloppet för ${POSTER[(k + 1) % 5].toLowerCase()}.` },
          ],
          losning: [`${ctx.delar[k]} % av ${ctx.T} miljoner = ${n(ctx.delar[k] / 100)} · ${ctx.T} = ${n(ratt)} miljoner kronor`],
          params: { typ: 'belopp', k },
        };
      },
    },
    {
      niva: 2,
      gen(ctx, rng) {
        let i, j;
        do {
          i = rng.int(0, 4);
          j = rng.int(0, 4);
        } while (ctx.delar[i] <= ctx.delar[j]);
        const ratt = (ctx.T * (ctx.delar[i] - ctx.delar[j])) / 100;
        return {
          fraga: `Hur många miljoner kronor mer går till ${POSTER[i].toLowerCase()} än till ${POSTER[j].toLowerCase()}?`,
          ratt,
          enhet: ' mkr',
          distraktorer: [
            { varde: ctx.delar[i] - ctx.delar[j], misstag: 'Det är skillnaden i procentenheter, inte i kronor.' },
            { varde: (ctx.T * ctx.delar[i]) / 100, misstag: `Det är hela beloppet för ${POSTER[i].toLowerCase()}.` },
            { varde: (ctx.T * (ctx.delar[i] + ctx.delar[j])) / 100, misstag: 'Det är summan, inte skillnaden.' },
          ],
          losning: [
            `Skillnad i andel: ${ctx.delar[i]} − ${ctx.delar[j]} = ${ctx.delar[i] - ctx.delar[j]} procentenheter.`,
            `${ctx.delar[i] - ctx.delar[j]} % av ${ctx.T} miljoner = ${n(ratt)} miljoner kronor.`,
          ],
          params: { typ: 'skillnad', i, j },
        };
      },
    },
    {
      niva: 3,
      gen(ctx, rng) {
        const k = rng.int(0, 4);
        const ratt = (ctx.T * ctx.delar[k]) / 1000;
        return {
          fraga: `Nästa år ökar den totala budgeten med 10 %, och fördelningen mellan verksamheterna är densamma. Hur många miljoner kronor mer får ${POSTER[k].toLowerCase()} då?`,
          ratt,
          enhet: ' mkr',
          maxDecimaler: 1,
          distraktorer: [
            { varde: ctx.T / 10, misstag: 'Det är ökningen av hela budgeten.' },
            { varde: (ctx.T * ctx.delar[k] * 1.1) / 100, misstag: 'Det är hela det nya beloppet, inte ökningen.' },
            { varde: (ctx.T * (ctx.delar[k] + 10)) / 100 - (ctx.T * ctx.delar[k]) / 100, misstag: 'Andelen ökar inte med 10 procentenheter – det är budgeten som ökar med 10 %.' },
          ],
          losning: [`Nu: ${ctx.delar[k]} % av ${ctx.T} = ${n((ctx.T * ctx.delar[k]) / 100)} miljoner.`, `En ökning med 10 % ger ${n((ctx.T * ctx.delar[k]) / 100)} · 0,1 = ${n(ratt)} miljoner kronor mer.`],
          params: { typ: 'okning', k },
        };
      },
    },
  ];

  HP.dtk.mall({ id: 'dtk-cirkel-budget', omrade: 'cirkeldiagram', titel: 'Cirkeldiagram – budget', data, fragor });
})(typeof globalThis !== 'undefined' ? globalThis : this);
