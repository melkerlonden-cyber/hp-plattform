/*
 * Genomgång: Proportionalitet – direkt och omvänd.
 */
(function (root) {
  'use strict';
  const HP = root.HP;

  HP.registerGenomgang({
    id: 'proportionalitet',
    titel: 'Proportionalitet',
    ingress: 'Räkna fram vad ETT kostar – och se upp när fler gör det snabbare.',
    grupp: 'Matematik',
    omraden: ['proportionalitet'],
    trana: { omrade: 'proportionalitet' },
    indata: {
      apple: { kg: 3, kr: 60, nytt: 5 },
      inline: { liter: 4, kr: 72, nytt: 7 },
      arbete: { personer: 6, dagar: 4, nya: 8 },
      t1: { m: 8, kr: 240, nytt: 3 }, t2: { pumpar: 3, h: 12, nya: 4 }, t3: { maskiner: 2, st: 100, h: 5, nyaM: 4, nyaH: 3 },
    },
    variant: {
      apple: { kg: 4, kr: 100, nytt: 6 },
      inline: { liter: 5, kr: 85, nytt: 3 },
      arbete: { personer: 4, dagar: 9, nya: 6 },
      t1: { m: 5, kr: 175, nytt: 2 }, t2: { pumpar: 2, h: 15, nya: 5 }, t3: { maskiner: 3, st: 180, h: 4, nyaM: 2, nyaH: 5 },
    },
    fria: [],
    berakna(d) {
      const a = d.apple, i = d.inline, w = d.arbete, t3 = d.t3;
      const takt = t3.st / (t3.maskiner * t3.h);
      return {
        perKg: a.kr / a.kg,
        svar: (a.kr / a.kg) * a.nytt,
        felAdd: a.kr + (a.nytt - a.kg),
        perLiter: i.kr / i.liter,
        inline: (i.kr / i.liter) * i.nytt,
        persondagar: w.personer * w.dagar,
        nyaDagar: (w.personer * w.dagar) / w.nya,
        felDagar: Math.round(((w.dagar * w.nya) / w.personer) * 100) / 100,
        t1Per: d.t1.kr / d.t1.m,
        t1: (d.t1.kr / d.t1.m) * d.t1.nytt,
        t2Tot: d.t2.pumpar * d.t2.h,
        t2: (d.t2.pumpar * d.t2.h) / d.t2.nya,
        t3MaskinTimmar: t3.maskiner * t3.h,
        t3Takt: takt,
        t3NyaMT: t3.nyaM * t3.nyaH,
        t3: takt * t3.nyaM * t3.nyaH,
      };
    },
    innehall(d, v, h) {
      const n = h.n;
      const a = d.apple, w = d.arbete, t3 = d.t3;
      return {
        exempel: { rubrik: 'Äpplen i affären', text: [`${a.kg} kg äpplen kostar ${a.kr} kr.`, `Vad kostar ${a.nytt} kg?`] },
        steg: [
          { rubrik: 'Räkna fram vad ett kilo kostar', text: [`${a.kr} / ${a.kg} = ${h.b(n(v.perKg) + ' kr')} per kilo.`] },
          { rubrik: 'Gånger det nya antalet', text: [`${a.nytt} kg: ${a.nytt} · ${n(v.perKg)} = ${h.b(n(v.svar) + ' kr')}.`, 'Dubbelt så mycket kostar dubbelt så mycket – det är direkt proportionalitet.'] },
          {
            testa: {
              fraga: `${d.inline.liter} liter bensin kostar ${d.inline.kr} kr. Vad kostar ${d.inline.nytt} liter?`,
              svar: `${n(v.inline)} kr`,
              forklaring: [`En liter: ${d.inline.kr} / ${d.inline.liter} = ${n(v.perLiter)} kr. ${d.inline.nytt} · ${n(v.perLiter)} = ${n(v.inline)}.`],
            },
          },
          {
            rubrik: 'Omvänd: fler gör det snabbare',
            text: [`${w.personer} personer målar ett hus på ${w.dagar} dagar. Arbetet är ${w.personer} · ${w.dagar} = ${v.persondagar} persondagar.`, `Med ${w.nya} personer: ${v.persondagar} / ${w.nya} = ${h.b(n(v.nyaDagar) + ' dagar')}.`],
          },
        ],
        regel: ['Direkt: räkna fram vad ETT kostar, gånger det nya antalet.', 'Omvänd: totalen (till exempel persondagar) är konstant – dela med det nya antalet.'],
        fallor: [
          { rubrik: 'Plus i stället för gånger', text: [`${a.nytt} kg kostar inte ${a.kr} + ${a.nytt - a.kg} = ${v.felAdd} kr. Priset ändras med samma faktor som mängden.`] },
          { rubrik: 'Direkt eller omvänd?', text: [`Fler personer ska ge ${h.m('kortare')} tid. Svarar du ${n(v.felDagar)} dagar har du räknat åt fel håll.`] },
        ],
        testa: [
          { fraga: `${d.t1.m} m tyg kostar ${d.t1.kr} kr. Vad kostar ${d.t1.nytt} m?`, svar: `${n(v.t1)} kr`, forklaring: [`En meter: ${n(v.t1Per)} kr. ${d.t1.nytt} · ${n(v.t1Per)} = ${n(v.t1)}.`] },
          {
            fraga: `${d.t2.pumpar} pumpar tömmer en bassäng på ${d.t2.h} timmar. Hur lång tid tar det med ${d.t2.nya} pumpar?`,
            svar: `${n(v.t2)} timmar`,
            forklaring: [`Arbetet: ${d.t2.pumpar} · ${d.t2.h} = ${v.t2Tot} pumptimmar. ${v.t2Tot} / ${d.t2.nya} = ${n(v.t2)}.`],
          },
          {
            fraga: `${t3.maskiner} maskiner gör ${t3.st} detaljer på ${t3.h} timmar. Hur många gör ${t3.nyaM} maskiner på ${t3.nyaH} timmar?`,
            svar: `${n(v.t3)} st`,
            forklaring: [`Per maskin och timme: ${t3.st} / ${v.t3MaskinTimmar} = ${n(v.t3Takt)}.`, `${t3.nyaM} · ${t3.nyaH} = ${v.t3NyaMT} maskintimmar · ${n(v.t3Takt)} = ${n(v.t3)}.`],
          },
        ],
      };
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
