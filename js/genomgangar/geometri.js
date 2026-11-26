/*
 * Genomgång: Geometri – area, omkrets, cirkel och vinklar.
 */
(function (root) {
  'use strict';
  const HP = root.HP;

  HP.registerGenomgang({
    id: 'geometri',
    titel: 'Area, omkrets och vinklar',
    ingress: 'Golv, lister och tårtbitar – formlerna som kommer på varje prov.',
    grupp: 'Matematik',
    omraden: ['geometri'],
    trana: { omrade: 'geometri' },
    indata: {
      golv: { b: 5, h: 4 },
      triangel: { bas: 6, hojd: 4 },
      inline: { bas: 10, hojd: 3 },
      cirkel: { r: 3 },
      vinklar: [50, 60],
      diameter: 10,
      t1: { area: 36, sida: 4 }, t2: { omkretsKoef: 10 }, t3: { topp: 40 },
    },
    variant: {
      golv: { b: 6, h: 3 },
      triangel: { bas: 8, hojd: 5 },
      inline: { bas: 12, hojd: 5 },
      cirkel: { r: 4 },
      vinklar: [45, 75],
      diameter: 14,
      t1: { area: 30, sida: 5 }, t2: { omkretsKoef: 16 }, t3: { topp: 70 },
    },
    fria: [2, 180], // formeln 2πr, och vinkelsumman 180°
    berakna(d) {
      const g = d.golv;
      return {
        area: g.b * g.h,
        omkrets: 2 * (g.b + g.h),
        rektTri: d.triangel.bas * d.triangel.hojd,
        triArea: (d.triangel.bas * d.triangel.hojd) / 2,
        inlineRekt: d.inline.bas * d.inline.hojd,
        inline: (d.inline.bas * d.inline.hojd) / 2,
        r2: d.cirkel.r ** 2,
        cirkOmkrets: 2 * d.cirkel.r,
        tredje: 180 - d.vinklar[0] - d.vinklar[1],
        radie: d.diameter / 2,
        rattArea: (d.diameter / 2) ** 2,
        felArea: d.diameter ** 2,
        t1Sida: d.t1.area / d.t1.sida,
        t1: 2 * (d.t1.sida + d.t1.area / d.t1.sida),
        t2R: d.t2.omkretsKoef / 2,
        t2: (d.t2.omkretsKoef / 2) ** 2,
        t3Kvar: 180 - d.t3.topp,
        t3: (180 - d.t3.topp) / 2,
      };
    },
    innehall(d, v, h) {
      const g = d.golv;
      return {
        exempel: {
          rubrik: 'Golv och golvlist',
          text: [`Ett rum är ${g.b} m långt och ${g.h} m brett. Du ska lägga nytt golv och sätta golvlist runt om.`, 'Hur mycket golv och hur mycket list behövs?'],
          figur: HP.figur.render({ typ: 'rektangel', b: g.b, h: g.h, bredd: `${g.b} m`, hojd: `${g.h} m` }),
        },
        steg: [
          { rubrik: 'Area = hur stor yta', text: [`Golvet: ${g.b} · ${g.h} = ${h.b(v.area + ' m²')}.`, 'Area mäts i kvadratmeter – rutor på golvet.'] },
          { rubrik: 'Omkrets = runt kanten', text: [`Listen: ${g.b} + ${g.h} + ${g.b} + ${g.h} = ${h.b(v.omkrets + ' m')}.`, 'Omkrets mäts i meter – en lång linje.'] },
          {
            rubrik: 'Triangeln är en halv rektangel',
            text: [`Bas ${d.triangel.bas} och höjd ${d.triangel.hojd}: rektangeln blir ${v.rektTri}, triangeln hälften: ${h.b(v.triArea)}.`],
            figur: HP.figur.render({ typ: 'triangel', vinklar: [50, 60], sidor: { bas: `${d.triangel.bas}` }, hojd: `${d.triangel.hojd}` }),
          },
          {
            testa: {
              fraga: `En triangel har basen ${d.inline.bas} cm och höjden ${d.inline.hojd} cm. Vilken area har den?`,
              svar: `${v.inline} cm²`,
              forklaring: [`${d.inline.bas} · ${d.inline.hojd} = ${v.inlineRekt}. Hälften: ${v.inline} cm².`],
            },
          },
          { rubrik: 'Cirkeln', text: [`Radie ${d.cirkel.r}: area = πr² = ${v.r2}π. Omkrets = 2πr = ${v.cirkOmkrets}π.`, 'Låt π stå kvar – svaren på HP skrivs ofta så.'] },
          { rubrik: 'Vinklar', text: [`Vinklarna i en triangel är tillsammans 180°.`, `Två vinklar är ${d.vinklar[0]}° och ${d.vinklar[1]}°: den tredje är 180° − ${d.vinklar[0]}° − ${d.vinklar[1]}° = ${v.tredje}°.`] },
        ],
        regel: ['Rektangel: area = bas · höjd. Triangel: bas · höjd / 2.', 'Cirkel: area πr², omkrets 2πr. Triangelns vinklar: 180°.'],
        fallor: [
          { rubrik: 'Diameter eller radie?', text: [`Diametern ${d.diameter} betyder radien ${v.radie}. Arean är ${v.rattArea}π, inte ${v.felArea}π.`] },
          { rubrik: 'Area eller omkrets?', text: ['Läs frågan två gånger: "hur mycket golv" är area, "hur mycket list" är omkrets.'] },
        ],
        testa: [
          {
            fraga: `En rektangel har arean ${d.t1.area} cm² och ena sidan ${d.t1.sida} cm. Vilken omkrets har den?`,
            svar: `${v.t1} cm`,
            forklaring: [`Andra sidan: ${d.t1.area} / ${d.t1.sida} = ${v.t1Sida}. Omkrets: ${d.t1.sida} + ${v.t1Sida} + ${d.t1.sida} + ${v.t1Sida} = ${v.t1}.`],
          },
          {
            fraga: `En cirkel har omkretsen ${d.t2.omkretsKoef}π cm. Vilken area har den?`,
            svar: `${v.t2}π cm²`,
            forklaring: [`2πr = ${d.t2.omkretsKoef}π ger r = ${v.t2R}. Area: πr² = ${v.t2}π.`],
          },
          {
            fraga: `En likbent triangel har toppvinkeln ${d.t3.topp}°. Hur stor är varje basvinkel?`,
            svar: `${v.t3}°`,
            forklaring: [`Kvar till basvinklarna: 180° − ${d.t3.topp}° = ${v.t3Kvar}°. De är lika stora: ${v.t3}° var.`],
          },
        ],
      };
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
