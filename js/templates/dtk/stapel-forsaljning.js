/*
 * DTK – Stapeldiagram: försäljning per månad (en serie).
 */
(function (root) {
  'use strict';
  const HP = root.HP;
  const { fmt } = HP;
  const { kat, avrunda } = HP.dtk;
  const n = fmt.num;

  const MAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Maj', 'Jun'];
  const MAN_LANG = ['januari', 'februari', 'mars', 'april', 'maj', 'juni'];

  function data(rng) {
    let v;
    do v = MAN.map(() => rng.int(4, 19) * 5);
    while (
      v.reduce((a, b) => a + b, 0) % 30 !== 0 || // heltalsmedelvärde
      v.filter((x) => x === Math.min(...v)).length !== 1 ||
      !v.some((x, i) => v.slice(i + 1).some((y) => y > x)) // minst en ökning
    );
    return {
      diagram: { typ: 'stapel', rubrik: 'Försäljning per månad (tusen kronor)', kategorier: MAN, serier: [{ namn: 'Försäljning', varden: v }], enhet: 'tkr' },
      v,
    };
  }

  const fragor = [
    {
      niva: 1,
      gen(ctx, rng) {
        const k = rng.int(0, 5);
        return {
          fraga: `Hur stor var försäljningen i ${MAN_LANG[k]}?`,
          ratt: ctx.v[k],
          enhet: ' tkr',
          distraktorer: [
            { varde: ctx.v[(k + 1) % 6], misstag: `Det är värdet för ${MAN_LANG[(k + 1) % 6]}.` },
            { varde: ctx.v[(k + 5) % 6], misstag: `Det är värdet för ${MAN_LANG[(k + 5) % 6]}.` },
            { varde: ctx.v[k] + 5, misstag: 'Läs av stapelns värde noga.' },
          ],
          losning: [`Stapeln för ${MAN_LANG[k]} visar ${ctx.v[k]} tusen kronor.`],
          params: { typ: 'avlas', k },
        };
      },
    },
    {
      niva: 1,
      gen(ctx) {
        const k = ctx.v.indexOf(Math.min(...ctx.v));
        const max = ctx.v.indexOf(Math.max(...ctx.v));
        return {
          fraga: 'Under vilken månad var försäljningen lägst?',
          ratt: kat(MAN_LANG[k]),
          distraktorer: [{ varde: kat(MAN_LANG[max]), misstag: 'Det är månaden med högst försäljning.' }],
          fyllnad: MAN_LANG.map(kat),
          losning: [`Den lägsta stapeln är ${MAN_LANG[k]} med ${ctx.v[k]} tusen kronor.`],
          params: { typ: 'lagst' },
        };
      },
    },
    {
      niva: 2,
      gen(ctx) {
        const sum = ctx.v.reduce((a, b) => a + b, 0);
        return {
          fraga: 'Vad var den genomsnittliga försäljningen per månad under perioden?',
          ratt: sum / 6,
          enhet: ' tkr',
          distraktorer: [
            { varde: (Math.max(...ctx.v) + Math.min(...ctx.v)) / 2, misstag: 'Medelvärdet av största och minsta värdet är inte medelvärdet av alla.' },
            { varde: sum / 5, misstag: 'Det är sex månader.' },
            { varde: sum, misstag: 'Det är den totala försäljningen – dela med antalet månader.' },
          ],
          maxDecimaler: 1,
          losning: [`Summa: ${ctx.v.join(' + ')} = ${sum}`, `Medelvärde: ${sum} / 6 = ${n(sum / 6)} tusen kronor`],
          params: { typ: 'medel' },
        };
      },
    },
    {
      niva: 3,
      gen(ctx, rng) {
        const par = [];
        for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) if (ctx.v[j] > ctx.v[i]) par.push([i, j]);
        const [i, j] = rng.pick(par);
        const [a, b] = [ctx.v[i], ctx.v[j]];
        const ratt = avrunda(((b - a) / a) * 100);
        return {
          fraga: `Med ungefär hur många procent ökade försäljningen från ${MAN_LANG[i]} till ${MAN_LANG[j]}?`,
          ratt,
          enhet: ' %',
          maxDecimaler: 0,
          distraktorer: [
            { varde: avrunda(((b - a) / b) * 100), misstag: `Fel bas – jämför med värdet i ${MAN_LANG[i]}.` },
            { varde: b - a, misstag: 'Det är ökningen i tusen kronor, inte i procent.' },
            { varde: avrunda((b / a) * 100), misstag: 'Det är kvoten i procent – dra bort 100 %.' },
          ],
          fyllnad: [ratt + 5, ratt - 5, ratt + 10],
          losning: [`Ökning: ${b} − ${a} = ${b - a} tusen kronor.`, `${b - a} / ${a} ≈ ${n((b - a) / a, 3)} ≈ ${ratt} %`],
          params: { typ: 'okning', i, j },
        };
      },
    },
  ];

  HP.dtk.mall({ id: 'dtk-stapel-forsaljning', omrade: 'stapeldiagram', titel: 'Stapeldiagram – försäljning', data, fragor });
})(typeof globalThis !== 'undefined' ? globalThis : this);
