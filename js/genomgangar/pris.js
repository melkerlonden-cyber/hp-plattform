/*
 * Genomgång: Pris, jämförpris, rabatt och moms.
 */
(function (root) {
  'use strict';
  const HP = root.HP;

  HP.registerGenomgang({
    id: 'pris',
    titel: 'Pris, rabatt och moms',
    ingress: 'Vilket paket är billigast? Och hur mycket moms ingår egentligen?',
    grupp: 'Matematik',
    omraden: ['pris'],
    trana: { omrade: 'pris' },
    indata: {
      litet: { g: 500, kr: 45 }, stort: { g: 1000, kr: 80 },
      kop: 4,
      moms: { pris: 250, sats: 25 },
      inline: { g: 400, kr: 36 },
      rabatter: [20, 10],
      t1: { g: 750, kr: 60 }, t2: 500, t3: 5,
    },
    variant: {
      litet: { g: 400, kr: 30 }, stort: { g: 1000, kr: 70 },
      kop: 5,
      moms: { pris: 400, sats: 25 },
      inline: { g: 250, kr: 30 },
      rabatter: [30, 20],
      t1: { g: 600, kr: 54 }, t2: 750, t3: 4,
    },
    fria: [1000], // 1 kg = 1000 g
    berakna(d) {
      const kgpris = (x) => x.kr / (x.g / 1000);
      const m = d.moms;
      const fu = 1 + m.sats / 100;
      return {
        litetKg: d.litet.g / 1000,
        litetPris: kgpris(d.litet),
        storPris: kgpris(d.stort),
        betala: d.kop - 1,
        kopRabatt: 100 / d.kop,
        fu,
        utanMoms: m.pris / fu,
        moms: m.pris - m.pris / fu,
        felMoms: (m.pris * m.sats) / 100,
        inlineKg: d.inline.g / 1000,
        inline: kgpris(d.inline),
        r1: 1 - d.rabatter[0] / 100,
        r2: 1 - d.rabatter[1] / 100,
        rProdukt: (1 - d.rabatter[0] / 100) * (1 - d.rabatter[1] / 100),
        rTotal: (1 - (1 - d.rabatter[0] / 100) * (1 - d.rabatter[1] / 100)) * 100,
        rFel: d.rabatter[0] + d.rabatter[1],
        t1Kg: d.t1.g / 1000,
        t1: kgpris(d.t1),
        t2Utan: d.t2 / fu,
        t2: d.t2 - d.t2 / fu,
        t3Betala: d.t3 - 1,
        t3: 100 / d.t3,
      };
    },
    innehall(d, v, h) {
      const n = h.n;
      return {
        exempel: {
          rubrik: 'Vilket kaffe är billigast?',
          text: [`Ett litet paket kaffe: ${d.litet.g} g för ${d.litet.kr} kr. Ett stort: ${d.stort.g} g för ${d.stort.kr} kr.`, 'Vilket är billigast per kilo?'],
        },
        steg: [
          {
            rubrik: 'Jämförpris = pris per kilo',
            text: [`Litet: ${d.litet.g} g = ${n(v.litetKg)} kg. ${d.litet.kr} / ${n(v.litetKg)} = ${h.b(n(v.litetPris) + ' kr/kg')}.`, `Stort: ${h.b(n(v.storPris) + ' kr/kg')}.`],
            figur: h.jamfor(v.litetPris, v.storPris, 'Litet', 'Stort'),
          },
          {
            testa: {
              fraga: `${d.inline.g} g ost kostar ${d.inline.kr} kr. Vad är kilopriset?`,
              svar: `${n(v.inline)} kr/kg`,
              forklaring: [`${d.inline.g} g = ${n(v.inlineKg)} kg. ${d.inline.kr} / ${n(v.inlineKg)} = ${n(v.inline)}.`],
            },
          },
          { rubrik: 'Köp några, betala för färre', text: [`"Köp ${d.kop}, betala för ${v.betala}": en vara av ${d.kop} är gratis.`, `Rabatten är ${h.b(n(v.kopRabatt) + ' %')} per vara.`] },
          {
            rubrik: 'Moms: dela med förändringsfaktorn',
            text: [`En vara kostar ${d.moms.pris} kr med ${d.moms.sats} % moms. Utan moms: ${d.moms.pris} / ${n(v.fu)} = ${n(v.utanMoms)} kr.`, `Momsen är alltså ${h.b(n(v.moms) + ' kr')}.`],
          },
        ],
        regel: ['Jämförpris = pris / mängd (i kilo eller liter).', `Pris utan moms = pris med moms / ${n(v.fu)}.`],
        fallor: [
          { rubrik: `Momsen är inte ${d.moms.sats} % av priset med moms`, text: [`${d.moms.sats} % av ${d.moms.pris} = ${n(v.felMoms)} kr – fel! Rätt moms är ${n(v.moms)} kr.`] },
          { rubrik: 'Två rabatter adderas inte', text: [`${d.rabatter[0]} % och sedan ${d.rabatter[1]} %: ${n(v.r1)} · ${n(v.r2)} = ${n(v.rProdukt)}.`, `Totalt ${n(v.rTotal)} % rabatt, inte ${v.rFel} %.`] },
        ],
        testa: [
          { fraga: `${d.t1.g} g godis kostar ${d.t1.kr} kr. Vad är kilopriset?`, svar: `${n(v.t1)} kr/kg`, forklaring: [`${d.t1.kr} / ${n(v.t1Kg)} = ${n(v.t1)}.`] },
          { fraga: `En vara kostar ${d.t2} kr inklusive ${d.moms.sats} % moms. Hur mycket moms ingår?`, svar: `${n(v.t2)} kr`, forklaring: [`Utan moms: ${d.t2} / ${n(v.fu)} = ${n(v.t2Utan)}. Moms: ${d.t2} − ${n(v.t2Utan)} = ${n(v.t2)} kr.`] },
          { fraga: `"Köp ${d.t3}, betala för ${v.t3Betala}". Hur många procents rabatt per vara?`, svar: `${n(v.t3)} %`, forklaring: [`En av ${d.t3} är gratis: ${n(v.t3)} %.`] },
        ],
      };
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
