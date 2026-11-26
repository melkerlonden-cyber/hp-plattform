/*
 * DTK – Linjediagram: arbetslöshet i två regioner över sex år.
 * Värdena ligger på hela procent, så att de kan läsas av exakt mot rutnätet.
 */
(function (root) {
  'use strict';
  const HP = root.HP;
  const { fmt } = HP;
  const { kat, avrunda } = HP.dtk;
  const n = fmt.num;

  const AR = [2019, 2020, 2021, 2022, 2023, 2024];
  const REGIONER = ['Norrdal', 'Söderby'];

  function serie(rng) {
    const v = [rng.int(3, 9)];
    for (let i = 1; i < AR.length; i++) v.push(Math.max(2, Math.min(12, v[i - 1] + rng.int(-2, 3))));
    return v;
  }

  function data(rng) {
    let a, b, diff;
    do {
      a = serie(rng);
      b = serie(rng);
      diff = a.map((x, i) => Math.abs(x - b[i]));
    } while (
      diff.filter((d) => d === Math.max(...diff)).length !== 1 ||
      !a.some((x, i) => a.slice(i + 1).some((y) => y > x)) ||
      new Set(b).size < 2
    );
    return {
      diagram: { typ: 'linje', rubrik: 'Arbetslöshet i två regioner (procent)', kategorier: AR.map(String), serier: [{ namn: REGIONER[0], varden: a }, { namn: REGIONER[1], varden: b }], steg: 1, enhet: '%' },
      a,
      b,
    };
  }

  const fragor = [
    {
      niva: 1,
      gen(ctx, rng) {
        const k = rng.int(0, 5), s = rng.int(0, 1);
        const v = s ? ctx.b : ctx.a, w = s ? ctx.a : ctx.b;
        return {
          fraga: `Hur stor var arbetslösheten i ${REGIONER[s]} år ${AR[k]}?`,
          ratt: v[k],
          enhet: ' %',
          distraktorer: [
            { varde: w[k], misstag: `Det är värdet för ${REGIONER[1 - s]}.` },
            { varde: v[(k + 1) % 6], misstag: `Det är värdet för år ${AR[(k + 1) % 6]}.` },
            { varde: v[k] + 1, misstag: 'Läs av punkten noga mot rutnätet.' },
          ],
          fyllnad: [v[k] - 1, v[k] + 2],
          min: 0,
          losning: [`Punkten för ${REGIONER[s]} år ${AR[k]} ligger på ${v[k]} %.`],
          params: { typ: 'avlas', s, k },
        };
      },
    },
    {
      niva: 2,
      gen(ctx, rng) {
        const par = [];
        for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) if (ctx.b[i] !== ctx.b[j]) par.push([i, j]);
        const [i, j] = rng.pick(par);
        const [x, y] = [ctx.b[i], ctx.b[j]];
        const okade = y > x;
        return {
          fraga: `Med hur många procentenheter ${okade ? 'ökade' : 'minskade'} arbetslösheten i ${REGIONER[1]} från ${AR[i]} till ${AR[j]}?`,
          ratt: Math.abs(y - x),
          enhet: ' procentenheter',
          distraktorer: [
            { varde: avrunda((Math.abs(y - x) / x) * 100), misstag: 'Det är förändringen i procent – frågan gäller procentenheter.' },
            { varde: Math.abs(ctx.a[j] - ctx.a[i]) || x, misstag: `Det är förändringen för ${REGIONER[0]}.` },
            { varde: x + y, misstag: 'Förändringen är skillnaden mellan värdena.' },
          ],
          fyllnad: [Math.abs(y - x) + 1, Math.abs(y - x) + 2],
          min: 0,
          losning: [`${AR[i]}: ${x} %. ${AR[j]}: ${y} %.`, `Skillnad: ${Math.abs(y - x)} procentenheter.`],
          params: { typ: 'procentenheter', i, j },
        };
      },
    },
    {
      niva: 2,
      gen(ctx) {
        const diff = ctx.a.map((x, i) => Math.abs(x - ctx.b[i]));
        const best = diff.indexOf(Math.max(...diff));
        const hogst = ctx.a.indexOf(Math.max(...ctx.a));
        return {
          fraga: 'Vilket år var skillnaden i arbetslöshet mellan regionerna störst?',
          ratt: kat(AR[best]),
          distraktorer: [{ varde: kat(AR[hogst]), misstag: `Det är året då ${REGIONER[0]} hade högst arbetslöshet.` }],
          fyllnad: AR.map(kat),
          losning: [`Skillnad per år: ${AR.map((a, i) => `${a}: ${diff[i]}`).join(', ')} procentenheter.`, `Störst år ${AR[best]}.`],
          params: { typ: 'storstSkillnad' },
        };
      },
    },
    {
      niva: 3,
      gen(ctx, rng) {
        const par = [];
        for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) if (ctx.a[j] > ctx.a[i]) par.push([i, j]);
        const [i, j] = rng.pick(par);
        const [x, y] = [ctx.a[i], ctx.a[j]];
        const ratt = avrunda(((y - x) / x) * 100);
        return {
          fraga: `Med ungefär hur många procent ökade arbetslösheten i ${REGIONER[0]} från ${AR[i]} till ${AR[j]}?`,
          ratt,
          enhet: ' %',
          maxDecimaler: 0,
          distraktorer: [
            { varde: y - x, misstag: 'Det är ökningen i procentenheter, inte i procent.' },
            { varde: avrunda(((y - x) / y) * 100), misstag: `Fel bas – jämför med värdet ${AR[i]}.` },
            { varde: avrunda((y / x) * 100), misstag: 'Det är kvoten i procent – dra bort 100 %.' },
          ],
          fyllnad: [ratt + 10, ratt - 10, ratt + 20],
          losning: [`Ökning: ${y} − ${x} = ${y - x} procentenheter.`, `I procent: ${y - x} / ${x} ≈ ${n((y - x) / x, 3)} ≈ ${ratt} %`],
          params: { typ: 'procent', i, j },
        };
      },
    },
  ];

  HP.dtk.mall({ id: 'dtk-linje-arbetsloshet', omrade: 'linjediagram', titel: 'Linjediagram – arbetslöshet', data, fragor });
})(typeof globalThis !== 'undefined' ? globalThis : this);
