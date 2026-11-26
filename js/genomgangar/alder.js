/*
 * Genomgång: Ålder – summa och skillnad.
 */
(function (root) {
  'use strict';
  const HP = root.HP;

  HP.registerGenomgang({
    id: 'alder',
    titel: 'Åldersproblem',
    ingress: 'Skillnaden i ålder ändras aldrig – det är nyckeln.',
    grupp: 'Kvantitativa resonemang',
    omraden: ['alder'],
    trana: { omrade: 'alder' },
    indata: {
      summa: 30, skillnad: 6,
      framtid: 3,
      dubbel: { skillnad: 10, faktor: 2 },
      inline: { summa: 40, skillnad: 8 },
      t1: { skillnad: 30, faktor: 3 }, t2: { summa: 50, skillnad: 10 }, t3: { ar: 5, summaDa: 45 },
    },
    variant: {
      summa: 40, skillnad: 10,
      framtid: 4,
      dubbel: { skillnad: 12, faktor: 2 },
      inline: { summa: 50, skillnad: 6 },
      t1: { skillnad: 24, faktor: 3 }, t2: { summa: 60, skillnad: 14 }, t3: { ar: 3, summaDa: 40 },
    },
    fria: [2], // två personer: summan ökar med 2 per år
    berakna(d) {
      const aldre = (d.summa + d.skillnad) / 2;
      return {
        dubbelSumma: d.summa + d.skillnad,
        aldre,
        yngre: aldre - d.skillnad,
        aldreSen: aldre + d.framtid,
        yngreSen: aldre - d.skillnad + d.framtid,
        summaSen: d.summa + 2 * d.framtid,
        okning: 2 * d.framtid,
        dubbelYngre: d.dubbel.skillnad / (d.dubbel.faktor - 1),
        dubbelAldre: (d.dubbel.skillnad / (d.dubbel.faktor - 1)) * d.dubbel.faktor,
        inlineSumma: d.inline.summa + d.inline.skillnad,
        inline: (d.inline.summa + d.inline.skillnad) / 2,
        t1Delar: d.t1.faktor - 1,
        t1: d.t1.skillnad / (d.t1.faktor - 1),
        t2Diff: d.t2.summa - d.t2.skillnad,
        t2: (d.t2.summa - d.t2.skillnad) / 2,
        t3Okning: 2 * d.t3.ar,
        t3: d.t3.summaDa - 2 * d.t3.ar,
      };
    },
    innehall(d, v, h) {
      const db = d.dubbel;
      return {
        exempel: { rubrik: 'Syskon', text: [`Anna och Bo är tillsammans ${d.summa} år. Anna är ${d.skillnad} år äldre.`, 'Hur gamla är de?'] },
        steg: [
          {
            rubrik: 'Ge Bo lika många år som Anna',
            text: [`Om Bo var lika gammal som Anna skulle summan vara ${d.summa} + ${d.skillnad} = ${v.dubbelSumma}.`, `Då är Anna ${v.dubbelSumma} / 2 = ${h.b(v.aldre)} och Bo ${v.aldre} − ${d.skillnad} = ${h.b(v.yngre)}.`],
            figur: h.jamfor(v.aldre, v.yngre, 'Anna', 'Bo'),
          },
          {
            rubrik: 'Skillnaden ändras aldrig',
            text: [`Om ${d.framtid} år är Anna ${v.aldreSen} och Bo ${v.yngreSen}.`, `Skillnaden är fortfarande ${d.skillnad} år – båda blir äldre lika fort.`],
          },
          {
            testa: {
              fraga: `Två bröder är tillsammans ${d.inline.summa} år. Den ena är ${d.inline.skillnad} år äldre. Hur gammal är den äldre?`,
              svar: `${v.inline} år`,
              forklaring: [`(${d.inline.summa} + ${d.inline.skillnad}) / 2 = ${v.inlineSumma} / 2 = ${v.inline}.`],
            },
          },
          {
            rubrik: '"Dubbelt så gammal"',
            text: [`Mamma är ${db.skillnad} år äldre än sitt barn och ${db.faktor} gånger så gammal.`, `Skillnaden är en "barnålder": barnet är ${v.dubbelYngre} år och mamma ${v.dubbelAldre}.`],
          },
        ],
        regel: ['Skillnaden i ålder är alltid densamma.', 'Summan för två personer ökar med 2 för varje år som går.'],
        fallor: [
          { rubrik: 'Summan om några år', text: [`Om ${d.framtid} år är summan ${d.summa} + ${v.okning} = ${v.summaSen}, inte ${d.summa} + ${d.framtid}. Båda blir äldre!`] },
          { rubrik: 'Samma information i NOG', text: ['"Summan nu" och "summan om några år" säger samma sak. Tillsammans räcker de inte för att få fram båda åldrarna.'] },
        ],
        testa: [
          {
            fraga: `En mamma är ${d.t1.skillnad} år äldre än sitt barn och ${d.t1.faktor} gånger så gammal. Hur gammalt är barnet?`,
            svar: `${v.t1} år`,
            forklaring: [`Skillnaden motsvarar ${v.t1Delar} barnåldrar: ${d.t1.skillnad} / ${v.t1Delar} = ${v.t1}.`],
          },
          {
            fraga: `Två kusiner är tillsammans ${d.t2.summa} år och skiljer sig ${d.t2.skillnad} år. Hur gammal är den yngre?`,
            svar: `${v.t2} år`,
            forklaring: [`Ta bort skillnaden: ${d.t2.summa} − ${d.t2.skillnad} = ${v.t2Diff}. Dela på två: ${v.t2}.`],
          },
          {
            fraga: `Om ${d.t3.ar} år är två vänner tillsammans ${d.t3.summaDa} år. Hur gamla är de tillsammans nu?`,
            svar: `${v.t3} år`,
            forklaring: [`Båda blir ${d.t3.ar} år äldre: summan ökar med ${v.t3Okning}. Nu: ${d.t3.summaDa} − ${v.t3Okning} = ${v.t3}.`],
          },
        ],
      };
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
