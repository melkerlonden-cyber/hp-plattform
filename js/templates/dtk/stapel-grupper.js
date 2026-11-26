/*
 * DTK – Grupperat stapeldiagram: föreningsmedlemmar efter ålder och kön.
 */
(function (root) {
  'use strict';
  const HP = root.HP;
  const { fmt } = HP;
  const { kat, avrunda } = HP.dtk;
  const n = fmt.num;

  const GRUPPER = ['18–29', '30–44', '45–64', '65+'];

  function data(rng) {
    let kv, ma, diff;
    do {
      kv = GRUPPER.map(() => rng.int(4, 30) * 10);
      ma = GRUPPER.map(() => rng.int(4, 30) * 10);
      diff = kv.map((x, i) => Math.abs(x - ma[i]));
    } while ([...diff].sort((a, b) => b - a)[0] - [...diff].sort((a, b) => b - a)[1] < 20 || diff.includes(0));
    return {
      diagram: {
        typ: 'stapel',
        rubrik: 'Antal medlemmar i en idrottsförening, efter ålder och kön',
        kategorier: GRUPPER,
        serier: [{ namn: 'Kvinnor', varden: kv }, { namn: 'Män', varden: ma }],
        enhet: 'antal',
      },
      kv,
      ma,
    };
  }

  const fragor = [
    {
      niva: 1,
      gen(ctx, rng) {
        const k = rng.int(0, 3);
        const man = rng.chance(0.5);
        const [egen, andra] = man ? [ctx.ma, ctx.kv] : [ctx.kv, ctx.ma];
        return {
          fraga: `Hur många ${man ? 'män' : 'kvinnor'} i åldersgruppen ${GRUPPER[k]} år är medlemmar?`,
          ratt: egen[k],
          distraktorer: [
            { varde: andra[k], misstag: `Det är antalet ${man ? 'kvinnor' : 'män'}.` },
            { varde: egen[(k + 1) % 4], misstag: `Det är åldersgruppen ${GRUPPER[(k + 1) % 4]}.` },
            { varde: egen[k] + andra[k], misstag: 'Det är båda könen tillsammans.' },
          ],
          losning: [`Läs av ${man ? 'männens' : 'kvinnornas'} stapel för ${GRUPPER[k]}: ${egen[k]}.`],
          params: { typ: 'avlas', k, s: man ? 1 : 0 },
        };
      },
    },
    {
      niva: 2,
      gen(ctx, rng) {
        const k = rng.int(0, 3);
        const t = ctx.kv[k] + ctx.ma[k];
        return {
          fraga: `Hur många medlemmar finns det totalt i åldersgruppen ${GRUPPER[k]} år?`,
          ratt: t,
          distraktorer: [
            { varde: Math.abs(ctx.kv[k] - ctx.ma[k]), misstag: 'Det är skillnaden mellan könen.' },
            { varde: ctx.kv[(k + 1) % 4] + ctx.ma[(k + 1) % 4], misstag: `Det är åldersgruppen ${GRUPPER[(k + 1) % 4]}.` },
            { varde: Math.max(ctx.kv[k], ctx.ma[k]), misstag: 'Båda staplarna ska räknas med.' },
          ],
          losning: [`${ctx.kv[k]} kvinnor + ${ctx.ma[k]} män = ${t}`],
          params: { typ: 'summa', k },
        };
      },
    },
    {
      niva: 2,
      gen(ctx) {
        const diff = ctx.kv.map((x, i) => Math.abs(x - ctx.ma[i]));
        const best = diff.indexOf(Math.max(...diff));
        const storst = ctx.kv.map((x, i) => x + ctx.ma[i]);
        return {
          fraga: 'I vilken åldersgrupp är skillnaden mellan antalet kvinnor och antalet män störst?',
          ratt: kat(GRUPPER[best]),
          distraktorer: [{ varde: kat(GRUPPER[storst.indexOf(Math.max(...storst))]), misstag: 'Det är den största åldersgruppen, inte den med störst skillnad.' }],
          fyllnad: GRUPPER.map(kat),
          losning: [`Skillnader: ${GRUPPER.map((g, i) => `${g}: ${diff[i]}`).join(', ')}.`, `Störst skillnad: ${GRUPPER[best]}.`],
          params: { typ: 'storstSkillnad' },
        };
      },
    },
    {
      niva: 3,
      gen(ctx) {
        const K = ctx.kv.reduce((a, b) => a + b, 0), Mn = ctx.ma.reduce((a, b) => a + b, 0);
        const ratt = avrunda((K / (K + Mn)) * 100);
        return {
          fraga: 'Ungefär hur stor andel av föreningens medlemmar är kvinnor?',
          ratt,
          enhet: ' %',
          maxDecimaler: 0,
          distraktorer: [
            { varde: avrunda((K / Mn) * 100), misstag: 'Andelen ska räknas av alla medlemmar, inte bara av männen.' },
            { varde: avrunda((Mn / (K + Mn)) * 100), misstag: 'Det är andelen män.' },
            { varde: avrunda((ctx.kv.reduce((a, x, i) => a + x / (x + ctx.ma[i]), 0) / 4) * 100), misstag: 'Medelvärdet av gruppernas andelar tar inte hänsyn till att grupperna är olika stora.' },
          ],
          fyllnad: [ratt + 5, ratt - 5, ratt + 10],
          losning: [`Kvinnor: ${ctx.kv.join(' + ')} = ${K}. Män: ${ctx.ma.join(' + ')} = ${Mn}.`, `${K} / ${K + Mn} ≈ ${n(K / (K + Mn), 3)} ≈ ${ratt} %`],
          params: { typ: 'andelKvinnor' },
        };
      },
    },
  ];

  HP.dtk.mall({ id: 'dtk-stapel-grupper', omrade: 'stapeldiagram', titel: 'Grupperat stapeldiagram', data, fragor });
})(typeof globalThis !== 'undefined' ? globalThis : this);
