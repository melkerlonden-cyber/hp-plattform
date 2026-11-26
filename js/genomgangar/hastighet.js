/*
 * Genomgång: Hastighet, sträcka och tid.
 */
(function (root) {
  'use strict';
  const HP = root.HP;

  HP.registerGenomgang({
    id: 'hastighet',
    titel: 'Hastighet, sträcka och tid',
    ingress: 's = v · t – och fällan med minuter.',
    grupp: 'Matematik',
    omraden: ['hastighet'],
    trana: { omrade: 'hastighet' },
    indata: {
      cykel: { km: 30, h: 2 },
      minuter: { km: 12, min: 45 },
      inline: { km: 20, min: 30 },
      mote: { km: 100, v: [40, 60] },
      fram: { km: 120, v: [60, 40] },
      t1: { km: 150, h: 2.5 }, t2: { v: 90, min: 20 }, t3: { km: 210, v: [30, 40] },
    },
    variant: {
      cykel: { km: 36, h: 3 },
      minuter: { km: 15, min: 36 },
      inline: { km: 18, min: 45 },
      mote: { km: 180, v: [50, 70] },
      fram: { km: 90, v: [45, 90] },
      t1: { km: 120, h: 1.5 }, t2: { v: 72, min: 25 }, t3: { km: 270, v: [40, 50] },
    },
    fria: [60], // en timme = 60 minuter
    berakna(d) {
      const tim = (m) => m / 60;
      const f = d.fram;
      const t1 = f.km / f.v[0], t2 = f.km / f.v[1];
      return {
        cykel: d.cykel.km / d.cykel.h,
        minH: tim(d.minuter.min),
        minV: d.minuter.km / tim(d.minuter.min),
        minFel: Math.round((d.minuter.km / (d.minuter.min / 100)) * 100) / 100,
        minFelH: d.minuter.min / 100,
        inlineH: tim(d.inline.min),
        inline: d.inline.km / tim(d.inline.min),
        moteSumma: d.mote.v[0] + d.mote.v[1],
        mote: d.mote.km / (d.mote.v[0] + d.mote.v[1]),
        framT1: t1,
        framT2: t2,
        framTid: t1 + t2,
        framKm: 2 * f.km,
        fram: (2 * f.km) / (t1 + t2),
        framFel: (f.v[0] + f.v[1]) / 2,
        t1: d.t1.km / d.t1.h,
        t2H: tim(d.t2.min),
        t2: d.t2.v * tim(d.t2.min),
        t3Summa: d.t3.v[0] + d.t3.v[1],
        t3: d.t3.km / (d.t3.v[0] + d.t3.v[1]),
      };
    },
    innehall(d, v, h) {
      const n = h.n;
      const F = (t, nn) => HP.fmt.fracHtml(t, nn);
      return {
        exempel: { rubrik: 'Cykelturen', text: [`Du cyklar ${d.cykel.km} km på ${d.cykel.h} timmar.`, 'Hur fort cyklar du i genomsnitt?'] },
        steg: [
          { rubrik: 'Hastighet = sträcka / tid', text: [`v = ${d.cykel.km} / ${d.cykel.h} = ${h.b(n(v.cykel) + ' km/h')}.`, 'Samma formel åt andra hållet: s = v · t och t = s / v.'] },
          {
            rubrik: 'Minuter: gör om till timmar',
            text: [`${d.minuter.km} km på ${d.minuter.min} minuter. ${d.minuter.min} min = ${F(d.minuter.min, 60)} h = ${n(v.minH)} h.`, `v = ${d.minuter.km} / ${n(v.minH)} = ${h.b(n(v.minV) + ' km/h')}.`],
          },
          {
            testa: {
              fraga: `Du springer ${d.inline.km} km på ${d.inline.min} minuter. Hur fort är det i km/h?`,
              svar: `${n(v.inline)} km/h`,
              forklaring: [`${d.inline.min} min = ${n(v.inlineH)} h. ${d.inline.km} / ${n(v.inlineH)} = ${n(v.inline)}.`],
            },
          },
          {
            rubrik: 'Mot varandra: addera hastigheterna',
            text: [`Två bilar är ${d.mote.km} km isär och kör mot varandra i ${d.mote.v[0]} och ${d.mote.v[1]} km/h.`, `Avståndet krymper med ${v.moteSumma} km varje timme: ${d.mote.km} / ${v.moteSumma} = ${h.b(n(v.mote) + ' h')}.`],
          },
          {
            rubrik: 'Medelhastighet fram och tillbaka',
            text: [`${f(d)} Dit: ${n(v.framT1)} h, hem: ${n(v.framT2)} h.`, `Medel: ${v.framKm} km / ${n(v.framTid)} h = ${h.b(n(v.fram) + ' km/h')}.`],
          },
        ],
        regel: ['s = v · t. Minuter blir timmar genom att dela med 60.', 'Medelhastighet = total sträcka / total tid.'],
        fallor: [
          { rubrik: 'Minuter är inte decimaler', text: [`${d.minuter.min} min är inte ${n(v.minFelH)} h. Då skulle hastigheten bli ${n(v.minFel)} km/h i stället för ${n(v.minV)}.`] },
          { rubrik: 'Medel av hastigheterna', text: [`Medel av ${d.fram.v[0]} och ${d.fram.v[1]} är ${n(v.framFel)}, men rätt svar är ${n(v.fram)}.`, 'Du är längre tid på vägen med den lägre hastigheten.'] },
        ],
        testa: [
          { fraga: `En bil kör ${d.t1.km} km på ${n(d.t1.h)} timmar. Vilken är medelhastigheten?`, svar: `${n(v.t1)} km/h`, forklaring: [`${d.t1.km} / ${n(d.t1.h)} = ${n(v.t1)}.`] },
          { fraga: `Ett tåg kör i ${d.t2.v} km/h i ${d.t2.min} minuter. Hur långt kommer det?`, svar: `${n(v.t2)} km`, forklaring: [`${d.t2.min} min = ${F(d.t2.min, 60)} h. ${d.t2.v} · ${F(d.t2.min, 60)} = ${n(v.t2)}.`] },
          {
            fraga: `Två cyklister är ${d.t3.km} km isär och cyklar mot varandra i ${d.t3.v[0]} och ${d.t3.v[1]} km/h. När möts de?`,
            svar: `efter ${n(v.t3)} h`,
            forklaring: [`Avståndet krymper med ${v.t3Summa} km/h: ${d.t3.km} / ${v.t3Summa} = ${n(v.t3)} h.`],
          },
        ],
      };
      function f(dd) {
        return `Du kör ${dd.fram.km} km dit i ${dd.fram.v[0]} km/h och hem i ${dd.fram.v[1]} km/h.`;
      }
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
