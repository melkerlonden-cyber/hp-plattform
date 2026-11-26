/*
 * DTK – Två diagram tillsammans: antal resor per år (stapel) och
 * fördelningen på färdmedel det senaste året (cirkel).
 */
(function (root) {
  'use strict';
  const HP = root.HP;
  const { fmt } = HP;
  const { avrunda } = HP.dtk;
  const n = fmt.num;

  const AR = [2021, 2022, 2023, 2024, 2025];
  const FARDMEDEL = ['Bil', 'Buss', 'Tåg', 'Cykel'];

  function data(rng) {
    let tot, andel;
    do tot = AR.map(() => rng.int(6, 15) * 20);
    while (tot[4] <= tot[0]);
    do {
      const e = [1, 1, 1, 1];
      for (let i = 0; i < 16; i++) e[rng.int(0, 3)]++;
      andel = e.map((x) => x * 5);
    } while (new Set(andel).size < 4);
    return {
      diagram: [
        { typ: 'stapel', rubrik: 'Antal resor i regionen (miljoner)', kategorier: AR.map(String), serier: [{ namn: 'Resor', varden: tot }], enhet: 'milj.' },
        { typ: 'cirkel', rubrik: 'Resor 2025 fördelade på färdmedel', delar: FARDMEDEL.map((namn, i) => ({ namn, varde: andel[i] })) },
      ],
      tot,
      andel,
    };
  }

  const fragor = [
    {
      niva: 1,
      gen(ctx, rng) {
        const k = rng.int(0, 4);
        return {
          fraga: `Hur många miljoner resor gjordes totalt år ${AR[k]}?`,
          ratt: ctx.tot[k],
          distraktorer: [
            { varde: ctx.tot[(k + 1) % 5], misstag: `Det är värdet för ${AR[(k + 1) % 5]}.` },
            { varde: ctx.tot[(k + 4) % 5], misstag: `Det är värdet för ${AR[(k + 4) % 5]}.` },
            { varde: ctx.tot[k] + 20, misstag: 'Läs av stapeln noga.' },
          ],
          losning: [`Stapeln för ${AR[k]} visar ${ctx.tot[k]} miljoner resor.`],
          params: { typ: 'avlas', k },
        };
      },
    },
    {
      niva: 2,
      gen(ctx, rng) {
        const f = rng.int(0, 3);
        const ratt = (ctx.tot[4] * ctx.andel[f]) / 100;
        return {
          fraga: `Hur många miljoner resor gjordes med ${FARDMEDEL[f].toLowerCase()} år 2025?`,
          ratt,
          maxDecimaler: 1,
          distraktorer: [
            { varde: ctx.andel[f], misstag: 'Det är andelen i procent – den ska tillämpas på det totala antalet resor.' },
            { varde: (ctx.tot[3] * ctx.andel[f]) / 100, misstag: 'Fördelningen gäller 2025 – använd totalen för 2025.' },
            { varde: ctx.tot[4], misstag: 'Det är alla resor 2025.' },
          ],
          losning: [`Totalt 2025: ${ctx.tot[4]} miljoner resor. Andel ${FARDMEDEL[f].toLowerCase()}: ${ctx.andel[f]} %.`, `${n(ctx.andel[f] / 100)} · ${ctx.tot[4]} = ${n(ratt)} miljoner resor`],
          params: { typ: 'fardmedel', f },
        };
      },
    },
    {
      niva: 2,
      gen(ctx) {
        const [a, b] = [ctx.tot[0], ctx.tot[4]];
        const ratt = avrunda(((b - a) / a) * 100);
        return {
          fraga: 'Med ungefär hur många procent ökade det totala antalet resor från 2021 till 2025?',
          ratt,
          enhet: ' %',
          maxDecimaler: 0,
          distraktorer: [
            { varde: b - a, misstag: 'Det är ökningen i miljoner resor, inte i procent.' },
            { varde: avrunda(((b - a) / b) * 100), misstag: 'Fel bas – jämför med 2021.' },
            { varde: avrunda((b / a) * 100), misstag: 'Det är kvoten i procent – dra bort 100 %.' },
          ],
          fyllnad: [ratt + 5, ratt - 5, ratt + 10],
          losning: [`Ökning: ${b} − ${a} = ${b - a} miljoner.`, `${b - a} / ${a} ≈ ${n((b - a) / a, 3)} ≈ ${ratt} %`],
          params: { typ: 'okning' },
        };
      },
    },
    {
      niva: 3,
      gen(ctx, rng) {
        let i, j;
        do {
          i = rng.int(0, 3);
          j = rng.int(0, 3);
        } while (ctx.andel[i] <= ctx.andel[j]);
        const ratt = (ctx.tot[4] * (ctx.andel[i] - ctx.andel[j])) / 100;
        return {
          fraga: `Hur många fler miljoner resor gjordes med ${FARDMEDEL[i].toLowerCase()} än med ${FARDMEDEL[j].toLowerCase()} år 2025?`,
          ratt,
          maxDecimaler: 1,
          distraktorer: [
            { varde: ctx.andel[i] - ctx.andel[j], misstag: 'Det är skillnaden i procentenheter – räkna om till antal resor.' },
            { varde: (ctx.tot[4] * ctx.andel[i]) / 100, misstag: `Det är alla resor med ${FARDMEDEL[i].toLowerCase()}.` },
            { varde: (ctx.tot[0] * (ctx.andel[i] - ctx.andel[j])) / 100, misstag: 'Använd totalen för 2025.' },
          ],
          losning: [`Skillnad i andel: ${ctx.andel[i]} − ${ctx.andel[j]} = ${ctx.andel[i] - ctx.andel[j]} procentenheter.`, `${n((ctx.andel[i] - ctx.andel[j]) / 100)} · ${ctx.tot[4]} = ${n(ratt)} miljoner resor`],
          params: { typ: 'skillnad', i, j },
        };
      },
    },
  ];

  HP.dtk.mall({ id: 'dtk-kombinerad-resor', omrade: 'kombinerade', titel: 'Två diagram – resor', data, fragor });
})(typeof globalThis !== 'undefined' ? globalThis : this);
