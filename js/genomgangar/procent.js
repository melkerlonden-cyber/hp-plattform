/*
 * Genomgång: Procent – förändringsfaktor, baklänges och procentenheter.
 */
(function (root) {
  'use strict';
  const HP = root.HP;

  HP.registerGenomgang({
    id: 'procent',
    titel: 'Procent och förändringsfaktor',
    ingress: 'Rabatter, höjningar och fällan procent mot procentenheter.',
    grupp: 'Matematik',
    omraden: ['procent'],
    trana: { omrade: 'procent' },
    indata: {
      pris: 400, rabatt: 25,
      jacka: 600, jackaUpp: 10,
      ranta: [2, 3],
      efter: 480, hojning: 20,
      uppNer: 10,
      t1: { p: 15, av: 80 }, t2: { fran: 250, till: 300 }, t3: { fran: 4, till: 6 },
    },
    variant: {
      pris: 500, rabatt: 20,
      jacka: 800, jackaUpp: 5,
      ranta: [4, 5],
      efter: 550, hojning: 10,
      uppNer: 20,
      t1: { p: 30, av: 70 }, t2: { fran: 400, till: 500 }, t3: { fran: 5, till: 8 },
    },
    fria: [],
    berakna(d) {
      const fu = (p) => (100 + p) / 100;
      return {
        andel: d.rabatt / 100,
        rabattKr: (d.pris * d.rabatt) / 100,
        nytt: d.pris - (d.pris * d.rabatt) / 100,
        betalar: 100 - d.rabatt,
        faktor: (100 - d.rabatt) / 100,
        jackaFaktor: fu(d.jackaUpp),
        jackaNy: (d.jacka * (100 + d.jackaUpp)) / 100,
        pe: d.ranta[1] - d.ranta[0],
        rantaPct: ((d.ranta[1] - d.ranta[0]) / d.ranta[0]) * 100,
        hojFaktor: fu(d.hojning),
        fore: d.efter / fu(d.hojning),
        felBas: d.efter - (d.efter * d.hojning) / 100,
        upp: fu(d.uppNer),
        ner: fu(-d.uppNer),
        uppNerProdukt: fu(d.uppNer) * fu(-d.uppNer),
        uppNerTapp: (1 - fu(d.uppNer) * fu(-d.uppNer)) * 100,
        t1Andel: d.t1.p / 100,
        t1: (d.t1.p * d.t1.av) / 100,
        t2Okning: d.t2.till - d.t2.fran,
        t2Andel: (d.t2.till - d.t2.fran) / d.t2.fran,
        t2: ((d.t2.till - d.t2.fran) / d.t2.fran) * 100,
        t3Pe: d.t3.till - d.t3.fran,
        t3: ((d.t3.till - d.t3.fran) / d.t3.fran) * 100,
      };
    },
    innehall(d, v, h) {
      const n = h.n;
      return {
        exempel: {
          rubrik: 'Rea på en tröja',
          text: [`En tröja kostar ${d.pris} kr. På rean får du ${d.rabatt} % rabatt.`, 'Vad kostar tröjan nu?'],
        },
        steg: [
          { rubrik: 'Procent är hundradelar', text: [`${d.rabatt} % betyder ${d.rabatt} hundradelar, alltså ${n(v.andel)}.`, `Rabatten: ${n(v.andel)} · ${d.pris} = ${h.b(n(v.rabattKr) + ' kr')}.`] },
          { rubrik: 'Dra bort rabatten', text: [`${d.pris} − ${n(v.rabattKr)} = ${h.b(n(v.nytt) + ' kr')}.`], figur: h.jamfor(d.pris, v.nytt, 'Före', 'Efter') },
          {
            rubrik: 'Snabbare: förändringsfaktor',
            text: [`Med ${d.rabatt} % rabatt betalar du ${v.betalar} %. Det är samma sak som gånger ${n(v.faktor)}.`, `${d.pris} · ${n(v.faktor)} = ${n(v.nytt)} kr – ett enda steg!`],
          },
          {
            testa: {
              fraga: `En jacka kostar ${d.jacka} kr och höjs med ${d.jackaUpp} %. Vad kostar den nu?`,
              svar: `${n(v.jackaNy)} kr`,
              forklaring: [`Höjning ${d.jackaUpp} % → gånger ${n(v.jackaFaktor)}: ${d.jacka} · ${n(v.jackaFaktor)} = ${n(v.jackaNy)}.`],
            },
          },
          {
            rubrik: 'Baklänges: dela med faktorn',
            text: [`Efter ${d.hojning} % höjning kostar en vara ${d.efter} kr. Vad kostade den innan?`, `${d.efter} / ${n(v.hojFaktor)} = ${h.b(n(v.fore) + ' kr')}.`],
          },
          {
            rubrik: 'Procent eller procentenheter?',
            text: [`Räntan går från ${d.ranta[0]} % till ${d.ranta[1]} %.`, `Det är ${h.m(v.pe + ' procentenheter')}, men en ökning med ${h.m(n(v.rantaPct) + ' procent')}.`],
          },
        ],
        regel: ['Ändring i procent = gånger förändringsfaktorn. Baklänges = dela med den.', 'Procentenheter = skillnaden. Procent = skillnaden delat med startvärdet.'],
        fallor: [
          { rubrik: 'Fel bas baklänges', text: [`Dra inte bort ${d.hojning} % av ${d.efter}: då får du ${n(v.felBas)} i stället för ${n(v.fore)}.`] },
          {
            rubrik: 'Upp och ner tar inte ut varandra',
            text: [`Först +${d.uppNer} %, sedan −${d.uppNer} %: ${n(v.upp)} · ${n(v.ner)} = ${n(v.uppNerProdukt)}.`, `Priset blir alltså ${n(v.uppNerTapp)} % lägre än från början.`],
          },
        ],
        testa: [
          { fraga: `Hur mycket är ${d.t1.p} % av ${d.t1.av}?`, svar: n(v.t1), forklaring: [`${n(v.t1Andel)} · ${d.t1.av} = ${n(v.t1)}.`] },
          {
            fraga: `Ett pris höjs från ${d.t2.fran} kr till ${d.t2.till} kr. Med hur många procent?`,
            svar: `${n(v.t2)} %`,
            forklaring: [`Ökning: ${v.t2Okning} kr. ${v.t2Okning} / ${d.t2.fran} = ${n(v.t2Andel)} = ${n(v.t2)} %.`],
          },
          {
            fraga: `Arbetslösheten går från ${d.t3.fran} % till ${d.t3.till} %. Med hur många procent ökade den?`,
            svar: `${n(v.t3)} %`,
            forklaring: [`Det är ${v.t3Pe} procentenheter. I procent: ${v.t3Pe} / ${d.t3.fran} = ${n(v.t3)} %.`],
          },
        ],
      };
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
