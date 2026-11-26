/*
 * Genomgång: Sannolikhet – och, eller och minst en.
 */
(function (root) {
  'use strict';
  const HP = root.HP;
  const F = (t, n) => new HP.Frac(t, n);

  HP.registerGenomgang({
    id: 'sannolikhet',
    titel: 'Sannolikhet – och, eller, minst en',
    ingress: 'När ska man addera och när ska man multiplicera?',
    grupp: 'Matematik',
    omraden: ['sannolikhet'],
    trana: { omrade: 'sannolikhet' },
    indata: {
      fika: { personer: 10, kaffe: 6, te: 5, varken: 1 },
      mynt: 2,
      tarning: 6,
      pase: { roda: 3, bla: 2 },
      klass: { elever: 30, fotboll: 18, handboll: 15, inget: 5 },
      pase2: { roda: 4, bla: 6 },
      kast: 3,
    },
    // Andra uppsättning tal – testet bygger genomgången även med dessa, så att
    // handskrivna tal upptäcks (de följer inte med när datan ändras).
    variant: {
      fika: { personer: 12, kaffe: 7, te: 6, varken: 2 },
      pase: { roda: 4, bla: 3 },
      klass: { elever: 28, fotboll: 15, handboll: 14, inget: 4 },
      pase2: { roda: 5, bla: 4 },
    },
    fria: [1], // "1 − P(ingen)" – ettan är regeln, inget räknat värde
    berakna(d) {
      const f = d.fika;
      const dricker = f.personer - f.varken;
      const summa = f.kaffe + f.te;
      const bada = summa - dricker;
      const pase = d.pase.roda + d.pase.bla;
      const p2 = d.pase2.roda + d.pase2.bla;
      const kl = d.klass;
      return {
        dricker,
        summa,
        bada,
        baraKaffe: f.kaffe - bada,
        baraTe: f.te - bada,
        pBada: F(bada, f.personer),
        pEller: F(dricker, f.personer),
        pKrona: F(1, d.mynt),
        pSexa: F(1, d.tarning),
        pKronaSexa: F(1, d.mynt * d.tarning),
        pTvaKrona: F(1, d.mynt ** 2),
        pIngenKrona: F(1, d.mynt ** 3),
        pMinstEnKrona: F(d.mynt ** 3 - 1, d.mynt ** 3),
        fallaSumma: F(summa, f.personer),
        paseTotalt: pase,
        paseRoda2: d.pase.roda - 1,
        paseTotalt2: pase - 1,
        pTvaRoda: F(d.pase.roda * (d.pase.roda - 1), pase * (pase - 1)),
        pTvaRodaFel: F(d.pase.roda ** 2, pase ** 2),
        pIngenSexa1: F(d.tarning - 1, d.tarning),
        pIngenSexa2: F((d.tarning - 1) ** 2, d.tarning ** 2),
        pNaiv: F(2, d.tarning),
        pMinstEnSexa2: F(d.tarning ** 2 - (d.tarning - 1) ** 2, d.tarning ** 2),
        klassSpelar: kl.elever - kl.inget,
        klassSumma: kl.fotboll + kl.handboll,
        klassBada: kl.fotboll + kl.handboll - (kl.elever - kl.inget),
        p2Totalt: p2,
        p2Bla2: d.pase2.bla - 1,
        p2Totalt2: p2 - 1,
        p2Taljare: d.pase2.bla * (d.pase2.bla - 1),
        p2Namnare: p2 * (p2 - 1),
        p2Svar: F(d.pase2.bla * (d.pase2.bla - 1), p2 * (p2 - 1)),
        pIngenSexa3: F((d.tarning - 1) ** d.kast, d.tarning ** d.kast),
        pMinstEnSexa3: F(d.tarning ** d.kast - (d.tarning - 1) ** d.kast, d.tarning ** d.kast),
      };
    },
    innehall(d, v, h) {
      const f = d.fika;
      const halv = h.frac(v.pKrona);
      return {
        exempel: {
          rubrik: 'Kaffe eller te?',
          text: [`På ett fika är det ${f.personer} personer. ${f.kaffe} dricker kaffe, ${f.te} dricker te och ${f.varken} dricker ingenting.`, `Hur många dricker ${h.b('både')} kaffe och te?`],
          figur: h.prickar([{ antal: f.personer, klass: 'neutral', etikett: `${f.personer} personer` }]),
        },
        steg: [
          {
            rubrik: 'Hur många dricker något?',
            text: [`Det är ${f.personer} personer, men ${f.varken} dricker ingenting.`, `Alltså dricker ${h.b(v.dricker)} personer kaffe, te eller båda.`],
          },
          {
            rubrik: 'Någon räknas två gånger',
            text: [`Kaffe + te = ${f.kaffe} + ${f.te} = ${v.summa}. Men bara ${v.dricker} personer dricker något.`, `De som dricker båda har räknats två gånger: ${v.summa} − ${v.dricker} = ${h.b(v.bada)}.`],
            figur: h.venn({ vanster: v.baraKaffe, mitten: v.bada, hoger: v.baraTe, utanfor: f.varken, namnV: 'Kaffe', namnH: 'Te' }),
          },
          {
            testa: {
              fraga: `Hur många dricker ${h.b('bara')} kaffe?`,
              svar: `${v.baraKaffe}`,
              forklaring: [`${f.kaffe} dricker kaffe, och ${v.bada} av dem dricker också te: ${f.kaffe} − ${v.bada} = ${v.baraKaffe}.`],
            },
          },
          {
            rubrik: 'Från antal till sannolikhet',
            text: [`Välj en person på måfå. Sannolikheten är gynnsamma delat med alla.`, `P(båda) = ${h.fr(v.bada, f.personer)} = ${h.frac(v.pBada)}. P(kaffe ${h.m('eller')} te) = ${h.frac(v.pEller)}.`],
          },
          {
            rubrik: 'OCH i rad: multiplicera',
            text: [`Du singlar en slant och kastar en tärning.`, `P(krona ${h.m('och')} sexa) = ${halv} · ${h.frac(v.pSexa)} = ${h.frac(v.pKronaSexa)}.`, `Det blir mindre än varje del för sig – båda måste ju hända.`],
          },
          {
            testa: {
              fraga: 'Du singlar slant två gånger. Hur stor är chansen att få krona båda gångerna?',
              svar: h.frac(v.pTvaKrona),
              forklaring: [`OCH i rad: ${halv} · ${halv} = ${h.frac(v.pTvaKrona)}.`],
            },
          },
          {
            rubrik: 'MINST EN: räkna baklänges',
            text: [`Tre slantsinglingar. Hur stor är chansen för krona minst en gång?`, `Räkna chansen för ${h.m('ingen')} krona: ${halv} · ${halv} · ${halv} = ${h.frac(v.pIngenKrona)}.`, `Minst en krona = 1 − ${h.frac(v.pIngenKrona)} = ${h.frac(v.pMinstEnKrona)}.`],
          },
        ],
        regel: [`${h.m('ELLER')}: addera – och dra bort det som räknats två gånger.`, `${h.m('OCH')} (i rad): multiplicera.`, `${h.m('MINST EN')}: 1 − P(ingen).`],
        fallor: [
          {
            rubrik: 'Eller är inte bara plus',
            text: [`P(kaffe) + P(te) = ${h.fr(f.kaffe, f.personer)} + ${h.fr(f.te, f.personer)} = ${h.frac(v.fallaSumma)}. Mer än 1 är omöjligt!`, 'De som dricker båda har räknats två gånger.'],
          },
          {
            rubrik: 'Utan återläggning ändras nämnaren',
            text: [
              `Påse med ${d.pase.roda} röda och ${d.pase.bla} blå. Två kulor utan återläggning.`,
              `P(två röda) = ${h.fr(d.pase.roda, v.paseTotalt)} · ${h.fr(v.paseRoda2, v.paseTotalt2)} = ${h.frac(v.pTvaRoda)} – inte ${h.frac(v.pTvaRodaFel)}.`,
            ],
          },
          {
            rubrik: 'Minst en är inte plus',
            text: [
              `Två tärningar: chansen för minst en sexa är inte ${h.frac(v.pSexa)} + ${h.frac(v.pSexa)} = ${h.frac(v.pNaiv)}.`,
              `Rätt: 1 − ${h.frac(v.pIngenSexa1)} · ${h.frac(v.pIngenSexa1)} = 1 − ${h.frac(v.pIngenSexa2)} = ${h.frac(v.pMinstEnSexa2)}.`,
            ],
          },
        ],
        testa: [
          {
            fraga: `En klass har ${d.klass.elever} elever. ${d.klass.fotboll} spelar fotboll, ${d.klass.handboll} spelar handboll och ${d.klass.inget} spelar inget. Hur många spelar båda?`,
            svar: `${v.klassBada}`,
            forklaring: [`${d.klass.elever} − ${d.klass.inget} = ${v.klassSpelar} spelar något.`, `${d.klass.fotboll} + ${d.klass.handboll} = ${v.klassSumma}, så ${v.klassSumma} − ${v.klassSpelar} = ${v.klassBada} spelar båda.`],
          },
          {
            fraga: `En påse har ${d.pase2.roda} röda och ${d.pase2.bla} blå kulor. Du drar två kulor utan återläggning. Hur stor är chansen att båda är blå?`,
            svar: h.frac(v.p2Svar),
            forklaring: [`OCH utan återläggning: ${h.fr(d.pase2.bla, v.p2Totalt)} · ${h.fr(v.p2Bla2, v.p2Totalt2)} = ${h.fr(v.p2Taljare, v.p2Namnare)} = ${h.frac(v.p2Svar)}.`],
          },
          {
            fraga: `Du kastar en tärning ${d.kast} gånger. Hur stor är chansen att få minst en sexa?`,
            svar: h.frac(v.pMinstEnSexa3),
            forklaring: [`Ingen sexa: ${h.frac(v.pIngenSexa1)} · ${h.frac(v.pIngenSexa1)} · ${h.frac(v.pIngenSexa1)} = ${h.frac(v.pIngenSexa3)}.`, `Minst en sexa: 1 − ${h.frac(v.pIngenSexa3)} = ${h.frac(v.pMinstEnSexa3)}.`],
          },
        ],
      };
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
