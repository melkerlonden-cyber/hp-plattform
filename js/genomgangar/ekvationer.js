/*
 * Genomgång: Ekvationer – gör samma sak på båda sidor.
 */
(function (root) {
  'use strict';
  const HP = root.HP;

  HP.registerGenomgang({
    id: 'ekvationer',
    titel: 'Ekvationer',
    ingress: 'Som en våg: gör samma sak på båda sidor.',
    grupp: 'Matematik',
    omraden: ['ekvationer'],
    trana: { omrade: 'ekvationer' },
    indata: {
      bocker: 3, penna: 10, totalt: 130,
      inline: { a: 5, b: 7, c: 18 },
      parentes: { a: 4, b: 2, c: 28 },
      tecken: { b: 7, c: 3 },
      t1: { a: 2, b: 9, c: 25 }, t2: { n: 3, b: 2, c: 4 }, t3: { a: 3, b: 4, c: 6 },
    },
    variant: {
      bocker: 4, penna: 15, totalt: 175,
      inline: { a: 6, b: 5, c: 37 },
      parentes: { a: 3, b: 5, c: 27 },
      tecken: { b: 9, c: 4 },
      t1: { a: 4, b: 3, c: 31 }, t2: { n: 4, b: 3, c: 5 }, t3: { a: 5, b: 2, c: 14 },
    },
    fria: [],
    berakna(d) {
      const { a, b, c } = d.parentes;
      return {
        bokSumma: d.totalt - d.penna,
        bok: (d.totalt - d.penna) / d.bocker,
        inlineSumma: d.inline.c + d.inline.b,
        inlineX: (d.inline.c + d.inline.b) / d.inline.a,
        parAb: a * b,
        parSumma: c - a * b,
        parX: (c - a * b) / a,
        teckenX: d.tecken.c + d.tecken.b,
        teckenFel: d.tecken.c - d.tecken.b,
        t1Summa: d.t1.c - d.t1.b,
        t1: (d.t1.c - d.t1.b) / d.t1.a,
        t2Summa: d.t2.c + d.t2.b,
        t2: (d.t2.c + d.t2.b) * d.t2.n,
        // a(x − b) = x + c  →  (a − 1)x = c + ab
        t3Ab: d.t3.a * d.t3.b,
        t3Koef: d.t3.a - 1,
        t3Hoger: d.t3.c + d.t3.a * d.t3.b,
        t3: (d.t3.c + d.t3.a * d.t3.b) / (d.t3.a - 1),
      };
    },
    innehall(d, v, h) {
      const M = HP.fmt.MINUS;
      const i = d.inline, p = d.parentes, t3 = d.t3;
      return {
        exempel: {
          rubrik: 'Böcker och en penna',
          text: [`Du köper ${d.bocker} likadana böcker och en penna för ${d.penna} kr. Totalt betalar du ${d.totalt} kr.`, 'Vad kostar en bok?'],
          figur: h.vag(`${d.bocker} böcker + ${d.penna} kr`, `${d.totalt} kr`),
        },
        steg: [
          { rubrik: 'Skriv ekvationen', text: [`Kalla bokens pris för x. Då gäller ${d.bocker}x + ${d.penna} = ${d.totalt}.`] },
          { rubrik: 'Ta bort pennan på båda sidor', text: [`${d.bocker}x = ${d.totalt} ${M} ${d.penna} = ${v.bokSumma}.`, 'Vågen är fortfarande i jämvikt.'], figur: h.vag(`${d.bocker} böcker`, `${v.bokSumma} kr`) },
          { rubrik: 'Dela på antalet böcker', text: [`x = ${v.bokSumma} / ${d.bocker} = ${h.b(v.bok + ' kr')}.`] },
          { rubrik: 'Kontrollera alltid', text: [`Sätt in svaret: ${d.bocker} · ${v.bok} + ${d.penna} = ${d.totalt}. Det stämmer!`] },
          {
            testa: {
              fraga: `Lös ${i.a}x ${M} ${i.b} = ${i.c}.`,
              svar: `x = ${v.inlineX}`,
              forklaring: [`Lägg till ${i.b} på båda sidor: ${i.a}x = ${v.inlineSumma}. Dela med ${i.a}: x = ${v.inlineX}.`],
            },
          },
          {
            rubrik: 'Parentes: multiplicera in först',
            text: [`${p.a}(x + ${p.b}) = ${p.c} blir ${p.a}x + ${v.parAb} = ${p.c}.`, `${p.a}x = ${v.parSumma}, så x = ${v.parX}.`],
          },
        ],
        regel: ['Gör samma sak på båda sidor tills x står ensamt.', 'Kontrollera genom att sätta in svaret.'],
        fallor: [
          { rubrik: 'Multiplicera in i hela parentesen', text: [`${p.a}(x + ${p.b}) är ${p.a}x + ${v.parAb}, inte ${p.a}x + ${p.b}.`] },
          { rubrik: 'Byt tecken när du flyttar', text: [`x ${M} ${d.tecken.b} = ${d.tecken.c} ger x = ${d.tecken.c} + ${d.tecken.b} = ${v.teckenX}, inte ${HP.fmt.num(v.teckenFel)}.`] },
        ],
        testa: [
          { fraga: `Lös ${d.t1.a}x + ${d.t1.b} = ${d.t1.c}.`, svar: `x = ${v.t1}`, forklaring: [`${d.t1.a}x = ${v.t1Summa}, så x = ${v.t1}.`] },
          {
            fraga: `Lös ${HP.fmt.fracHtml('x', d.t2.n)} ${M} ${d.t2.b} = ${d.t2.c}.`,
            svar: `x = ${v.t2}`,
            forklaring: [`${HP.fmt.fracHtml('x', d.t2.n)} = ${v.t2Summa}. Multiplicera med ${d.t2.n}: x = ${v.t2}.`],
          },
          {
            fraga: `Lös ${t3.a}(x ${M} ${t3.b}) = x + ${t3.c}.`,
            svar: `x = ${v.t3}`,
            forklaring: [`${t3.a}x ${M} ${v.t3Ab} = x + ${t3.c}.`, `${v.t3Koef}x = ${v.t3Hoger}, så x = ${v.t3}.`],
          },
        ],
      };
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
