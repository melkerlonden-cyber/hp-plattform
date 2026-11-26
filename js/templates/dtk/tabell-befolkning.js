/*
 * DTK – Tabell: antal invånare i fem kommuner tre olika år.
 */
(function (root) {
  'use strict';
  const HP = root.HP;
  const { fmt } = HP;
  const { kat, avrunda } = HP.dtk;
  const n = fmt.num;

  const KOMMUNER = ['Alby', 'Bergsjö', 'Dalvik', 'Ekeby', 'Fallnäs', 'Granholm', 'Hedsta', 'Ivarby', 'Lundsala', 'Mörtvik'];
  const AR = [2015, 2020, 2025];

  function data(rng) {
    let rader, okning;
    do {
      const namn = rng.sample(KOMMUNER, 5);
      rader = namn.map((nm) => {
        const v1 = rng.int(80, 600) * 100;
        const v2 = Math.round((v1 * (1 + rng.int(0, 15) / 100)) / 100) * 100;
        const v3 = Math.round((v2 * (1 + rng.int(1, 15) / 100)) / 100) * 100;
        return { namn: nm, varden: [v1, v2, v3] };
      });
      okning = rader.map((r) => (r.varden[2] - r.varden[0]) / r.varden[0]);
      // Kräv en tydlig vinnare för "störst procentuell ökning".
    } while ([...okning].sort((a, b) => b - a)[0] - [...okning].sort((a, b) => b - a)[1] < 0.015);
    return {
      diagram: { typ: 'tabell', rubrik: 'Antal invånare i fem kommuner', hornrubrik: 'Kommun', kolumner: AR.map(String), rader, fotnot: 'Påhittade uppgifter.' },
      rader,
    };
  }

  const fragor = [
    {
      niva: 1,
      gen(ctx, rng) {
        const r = rng.int(0, 4), k = rng.int(0, 2);
        const rad = ctx.rader[r];
        return {
          fraga: `Hur många invånare hade ${rad.namn} år ${AR[k]}?`,
          ratt: rad.varden[k],
          distraktorer: [
            { varde: rad.varden[(k + 1) % 3], misstag: `Det är värdet för år ${AR[(k + 1) % 3]}.` },
            { varde: ctx.rader[(r + 1) % 5].varden[k], misstag: `Det är värdet för ${ctx.rader[(r + 1) % 5].namn}.` },
            { varde: rad.varden[(k + 2) % 3], misstag: `Det är värdet för år ${AR[(k + 2) % 3]}.` },
          ],
          losning: [`Läs av raden ${rad.namn} och kolumnen ${AR[k]}: ${n(rad.varden[k])} invånare.`],
          params: { typ: 'avlas', r, k },
        };
      },
    },
    {
      niva: 2,
      gen(ctx, rng) {
        const r = rng.int(0, 4);
        const [a, , c] = ctx.rader[r].varden;
        const ratt = avrunda(((c - a) / a) * 100);
        return {
          fraga: `Med ungefär hur många procent ökade antalet invånare i ${ctx.rader[r].namn} från 2015 till 2025?`,
          ratt,
          enhet: ' %',
          maxDecimaler: 0,
          distraktorer: [
            { varde: avrunda(((c - a) / c) * 100), misstag: 'Fel bas – förändringen ska jämföras med värdet 2015.' },
            { varde: avrunda(((ctx.rader[r].varden[1] - a) / a) * 100), misstag: 'Det är ökningen bara fram till 2020.' },
            { varde: avrunda((c / a) * 100), misstag: 'Det är 2025 års värde i procent av 2015 års – dra bort 100 %.' },
          ],
          fyllnad: [ratt + 3, ratt - 3, ratt + 6],
          losning: [`Ökning: ${n(c)} − ${n(a)} = ${n(c - a)}`, `I procent av 2015: ${n(c - a)} / ${n(a)} ≈ ${n((c - a) / a, 3)} ≈ ${ratt} %`],
          params: { typ: 'forandring', r },
        };
      },
    },
    {
      niva: 2,
      gen(ctx, rng) {
        const r = rng.int(0, 4), k = rng.int(0, 2);
        const total = ctx.rader.reduce((s, x) => s + x.varden[k], 0);
        const v = ctx.rader[r].varden[k];
        const ratt = avrunda((v / total) * 100);
        return {
          fraga: `Ungefär hur stor andel av de fem kommunernas sammanlagda befolkning bodde i ${ctx.rader[r].namn} år ${AR[k]}?`,
          ratt,
          enhet: ' %',
          maxDecimaler: 0,
          min: 0,
          distraktorer: [
            { varde: avrunda((v / (total - v)) * 100), misstag: 'Andelen ska räknas av alla fem kommunerna, inklusive den själv.' },
            { varde: avrunda((ctx.rader[(r + 1) % 5].varden[k] / total) * 100), misstag: `Det är andelen för ${ctx.rader[(r + 1) % 5].namn}.` },
            { varde: 20, misstag: 'Kommunerna är inte lika stora.' },
          ],
          fyllnad: [ratt + 4, ratt - 4, ratt + 8],
          losning: [`Summa år ${AR[k]}: ${n(total)} invånare.`, `${n(v)} / ${n(total)} ≈ ${n(v / total, 3)} ≈ ${ratt} %`],
          params: { typ: 'andel', r, k },
        };
      },
    },
    {
      niva: 3,
      gen(ctx) {
        const okning = ctx.rader.map((r) => (r.varden[2] - r.varden[0]) / r.varden[0]);
        const best = okning.indexOf(Math.max(...okning));
        const absolut = ctx.rader.map((r) => r.varden[2] - r.varden[0]);
        const storstAbs = absolut.indexOf(Math.max(...absolut));
        const storst2025 = ctx.rader.map((r) => r.varden[2]).indexOf(Math.max(...ctx.rader.map((r) => r.varden[2])));
        return {
          fraga: 'Vilken kommun hade störst procentuell ökning av antalet invånare från 2015 till 2025?',
          ratt: kat(ctx.rader[best].namn),
          distraktorer: [
            { varde: kat(ctx.rader[storstAbs].namn), misstag: 'Den kommunen ökade mest i antal, men inte i procent.' },
            { varde: kat(ctx.rader[storst2025].namn), misstag: 'Det är den största kommunen, inte den som ökade mest.' },
          ],
          fyllnad: ctx.rader.map((r) => kat(r.namn)),
          losning: [
            'Räkna ut ökningen i procent för varje kommun:',
            ctx.rader.map((r, i) => `${r.namn}: ${n(okning[i] * 100, 1)} %`).join(', '),
            `Störst: ${ctx.rader[best].namn}.`,
          ],
          params: { typ: 'storstOkning' },
        };
      },
    },
  ];

  HP.dtk.mall({ id: 'dtk-tabell-befolkning', omrade: 'tabeller', titel: 'Tabell – befolkning', data, fragor });
})(typeof globalThis !== 'undefined' ? globalThis : this);
