/*
 * Genomgång: Medelvärde och median.
 */
(function (root) {
  'use strict';
  const HP = root.HP;

  const sum = (xs) => xs.reduce((a, b) => a + b, 0);
  const sorterad = (xs) => [...xs].sort((a, b) => a - b);
  function median(xs) {
    const s = sorterad(xs), m = Math.floor(s.length / 2);
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  }

  HP.registerGenomgang({
    id: 'statistik',
    titel: 'Medelvärde och median',
    ingress: 'Dela lika eller ta den i mitten – och när ett extremt värde ställer till det.',
    grupp: 'Matematik',
    omraden: ['statistik'],
    trana: { omrade: 'statistik' },
    indata: {
      fickor: [2, 3, 3, 5, 12],
      inline: [4, 9, 1, 7],
      saknas: { medel: 6, antal: 4, givna: [5, 7, 8] },
      grupper: { n1: 10, m1: 8, n2: 30, m2: 12 },
      osorterad: [9, 1, 5],
      t1: [6, 8, 10, 12], t2: [3, 9, 2, 8, 5], t3: { medel: 10, antal: 5, givna: [8, 9, 12, 13] },
    },
    variant: {
      fickor: [1, 4, 4, 6, 20],
      inline: [10, 3, 8, 5],
      saknas: { medel: 7, antal: 4, givna: [6, 9, 10] },
      grupper: { n1: 20, m1: 5, n2: 5, m2: 15 },
      osorterad: [8, 2, 4],
      t1: [5, 7, 13, 15], t2: [11, 4, 7, 2, 9], t3: { medel: 8, antal: 5, givna: [5, 7, 10, 11] },
    },
    fria: [2], // "delat med 2" för medianen av två mittersta tal
    berakna(d) {
      const g = d.grupper;
      const s = d.saknas;
      const t3 = d.t3;
      const inSort = sorterad(d.inline);
      const m = inSort.length / 2;
      return {
        antalVanner: d.fickor.length,
        summa: sum(d.fickor),
        medel: sum(d.fickor) / d.fickor.length,
        median: median(d.fickor),
        inlineSort: inSort,
        inlineMitt: [inSort[m - 1], inSort[m]],
        inline: median(d.inline),
        saknasSumma: s.medel * s.antal,
        saknasGivna: sum(s.givna),
        saknas: s.medel * s.antal - sum(s.givna),
        g1: g.n1 * g.m1,
        g2: g.n2 * g.m2,
        gN: g.n1 + g.n2,
        gTot: g.n1 * g.m1 + g.n2 * g.m2,
        gMedel: (g.n1 * g.m1 + g.n2 * g.m2) / (g.n1 + g.n2),
        gFel: (g.m1 + g.m2) / 2,
        osorteradMedian: median(d.osorterad),
        osorteradMitt: d.osorterad[1],
        t1Summa: sum(d.t1),
        t1Antal: d.t1.length,
        t1: sum(d.t1) / d.t1.length,
        t2Sort: sorterad(d.t2),
        t2: median(d.t2),
        t3Summa: t3.medel * t3.antal,
        t3Givna: sum(t3.givna),
        t3: t3.medel * t3.antal - sum(t3.givna),
      };
    },
    innehall(d, v, h) {
      const n = h.n;
      const g = d.grupper;
      const lista = (xs) => xs.map((x) => n(x)).join(', ');
      return {
        exempel: {
          rubrik: 'Pengar i fickan',
          text: [`${v.antalVanner} vänner har ${lista(d.fickor)} kr i fickan.`, 'Hur mycket har de "i snitt"? Det finns två svar – och båda är användbara.'],
        },
        steg: [
          { rubrik: 'Medelvärde = dela lika', text: [`Lägg ihop allt: ${d.fickor.join(' + ')} = ${v.summa} kr.`, `Dela lika på ${v.antalVanner}: ${v.summa} / ${v.antalVanner} = ${h.b(n(v.medel) + ' kr')}.`] },
          { rubrik: 'Median = den i mitten', text: [`Sortera: ${lista(d.fickor)}. Det mittersta talet är ${h.b(n(v.median) + ' kr')}.`] },
          { rubrik: 'Ett extremt värde drar iväg medelvärdet', text: [`Personen med ${d.fickor[d.fickor.length - 1]} kr drar upp medelvärdet till ${n(v.medel)}.`, `Medianen ${n(v.median)} påverkas inte.`] },
          {
            testa: {
              fraga: `Vad är medianen av ${lista(d.inline)}?`,
              svar: n(v.inline),
              forklaring: [`Sortera: ${lista(v.inlineSort)}. Två tal i mitten: (${v.inlineMitt[0]} + ${v.inlineMitt[1]}) / 2 = ${n(v.inline)}.`],
            },
          },
          {
            rubrik: 'Baklänges: summa = medel · antal',
            text: [`Medelvärdet av ${d.saknas.antal} tal är ${d.saknas.medel}, så summan är ${v.saknasSumma}.`, `Tre av talen är ${lista(d.saknas.givna)} (summa ${v.saknasGivna}). Det sista: ${v.saknasSumma} − ${v.saknasGivna} = ${h.b(v.saknas)}.`],
          },
          {
            rubrik: 'Olika stora grupper',
            text: [`${g.n1} elever har medel ${g.m1} och ${g.n2} elever har medel ${g.m2}.`, `Allas medel: (${v.g1} + ${v.g2}) / ${v.gN} = ${h.b(n(v.gMedel))}.`],
          },
        ],
        regel: ['Medelvärde = summan / antalet. Median = mittersta värdet när talen är sorterade.', 'Summa = medelvärde · antal.'],
        fallor: [
          { rubrik: 'Sortera före medianen', text: [`Medianen av ${lista(d.osorterad)} är ${n(v.osorteradMedian)} – inte ${n(v.osorteradMitt)}, som bara råkar stå i mitten.`] },
          { rubrik: 'Väg grupperna', text: [`Medel av ${g.m1} och ${g.m2} är ${n(v.gFel)}, men det stämmer bara om grupperna är lika stora. Här blir det ${n(v.gMedel)}.`] },
        ],
        testa: [
          { fraga: `Vad är medelvärdet av ${lista(d.t1)}?`, svar: n(v.t1), forklaring: [`Summa ${v.t1Summa}, antal ${v.t1Antal}: ${v.t1Summa} / ${v.t1Antal} = ${n(v.t1)}.`] },
          { fraga: `Vad är medianen av ${lista(d.t2)}?`, svar: n(v.t2), forklaring: [`Sortera: ${lista(v.t2Sort)}. Mittersta talet: ${n(v.t2)}.`] },
          {
            fraga: `Medelvärdet av ${d.t3.antal} tal är ${d.t3.medel}. Fyra av dem är ${lista(d.t3.givna)}. Vilket är det femte?`,
            svar: n(v.t3),
            forklaring: [`Summa: ${d.t3.medel} · ${d.t3.antal} = ${v.t3Summa}. De fyra: ${v.t3Givna}. Det femte: ${v.t3Summa} − ${v.t3Givna} = ${n(v.t3)}.`],
          },
        ],
      };
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
