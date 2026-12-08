/*
 * Genomgång: Kombinatorik – multiplicera valen, ordning eller inte.
 */
(function (root) {
  'use strict';
  const HP = root.HP;
  const fak = (n) => (n <= 1 ? 1 : n * fak(n - 1));
  const fallande = (n, k) => (k === 0 ? 1 : n * fallande(n - 1, k - 1));

  HP.registerGenomgang({
    id: 'kombinatorik',
    titel: 'Kombinatorik',
    ingress: 'Hur många sätt? Multiplicera – och tänk på om ordningen spelar roll.',
    grupp: 'Matematik',
    omraden: ['kombinatorik'],
    trana: { omrade: 'kombinatorik' },
    indata: {
      trojor: 3, byxor: 2, skor: 4,
      ko: 4,
      inline: { siffror: 5, langd: 3 },
      grupp: { av: 4, valj: 2 },
      hand: 5,
      t1: [4, 3], t2: 5, t3: { av: 5, valj: 3 },
    },
    variant: {
      trojor: 4, byxor: 3, skor: 2,
      ko: 5,
      inline: { siffror: 6, langd: 2 },
      grupp: { av: 5, valj: 2 },
      hand: 6,
      t1: [5, 2], t2: 4, t3: { av: 6, valj: 2 },
    },
    fria: [],
    berakna(d) {
      return {
        outfits: d.trojor * d.byxor,
        fel: d.trojor + d.byxor,
        medSkor: d.trojor * d.byxor * d.skor,
        koFaktorer: Array.from({ length: d.ko }, (_, i) => d.ko - i),
        ko: fak(d.ko),
        inlineFaktorer: Array.from({ length: d.inline.langd }, (_, i) => d.inline.siffror - i),
        inline: fallande(d.inline.siffror, d.inline.langd),
        gruppOrdnad: fallande(d.grupp.av, d.grupp.valj),
        gruppOrdningar: fak(d.grupp.valj),
        grupp: fallande(d.grupp.av, d.grupp.valj) / fak(d.grupp.valj),
        handOrdnad: d.hand * (d.hand - 1),
        handAndra: d.hand - 1,
        hand: (d.hand * (d.hand - 1)) / 2,
        handDubbel: 2,
        t1: d.t1[0] * d.t1[1],
        t2: fak(d.t2),
        t2Faktorer: Array.from({ length: d.t2 }, (_, i) => d.t2 - i),
        t3Ordnad: fallande(d.t3.av, d.t3.valj),
        t3Ordningar: fak(d.t3.valj),
        t3: fallande(d.t3.av, d.t3.valj) / fak(d.t3.valj),
      };
    },
    innehall(d, v, h) {
      const gg = (xs) => xs.join(' · ');
      return {
        exempel: {
          rubrik: 'Hur många outfits?',
          text: [`Du har ${d.trojor} tröjor och ${d.byxor} par byxor.`, 'På hur många sätt kan du klä dig?'],
          figur: h.rutnat(d.trojor, d.byxor, 'Tröjor', 'Byxor'),
        },
        steg: [
          { rubrik: 'Varje val kombineras med varje', text: [`Varje tröja kan bäras med varje par byxor: ${d.trojor} · ${d.byxor} = ${h.b(v.outfits)}.`, 'Varje ruta i rutnätet är en outfit.'] },
          { rubrik: 'Fler val: multiplicera alla', text: [`Med ${d.skor} par skor också: ${d.trojor} · ${d.byxor} · ${d.skor} = ${h.b(v.medSkor)}.`] },
          { rubrik: 'Ordningen spelar roll: en kö', text: [`${d.ko} personer ställer sig i kö. Först ${d.ko} val, sedan ett färre, och så vidare.`, `${gg(v.koFaktorer)} = ${h.b(v.ko)}.`] },
          {
            testa: {
              fraga: `En kod har ${d.inline.langd} olika siffror valda bland ${d.inline.siffror} siffror. Hur många koder finns?`,
              svar: `${v.inline}`,
              forklaring: [`Ett val färre för varje plats: ${gg(v.inlineFaktorer)} = ${v.inline}.`],
            },
          },
          {
            rubrik: 'Ordningen spelar ingen roll: en grupp',
            text: [`Välj ${d.grupp.valj} av ${d.grupp.av} personer till en grupp. Med ordning: ${v.gruppOrdnad} sätt.`, `Men varje grupp har räknats ${v.gruppOrdningar} gånger: ${v.gruppOrdnad} / ${v.gruppOrdningar} = ${h.b(v.grupp)}.`],
          },
          {
            rubrik: 'Känn igen typen: byt plats-testet',
            text: [
              `Byt plats på två av de valda. Blir det ett ${h.m('annat utfall')} spelar ordningen roll – dela inte. Blir det ${h.m('samma utfall')} spelar ordningen ingen roll – dela med antalet ordningar.`,
              'Kod: ABC blir BAC, en annan kod – dela inte. Ali som ordförande och Bea som sekreterare som byter poster ger också ett annat utfall.',
              `Grupp: Ali och Bea blir Bea och Ali, samma grupp – dela med ${v.gruppOrdningar}.`,
            ],
          },
        ],
        regel: ['Oberoende val: multiplicera antalen.', 'Byt plats på två valda: samma utfall? Då spelar ordningen ingen roll – dela med antalet ordningar.'],
        fallor: [
          { rubrik: 'Addera inte', text: [`${d.trojor} tröjor och ${d.byxor} byxor ger inte ${v.fel} utan ${v.outfits} outfits.`] },
          { rubrik: 'Handskakningar räknas dubbelt', text: [`${d.hand} personer skakar hand: ${d.hand} · ${v.handAndra} = ${v.handOrdnad} räknar varje handslag ${v.handDubbel} gånger.`, `Rätt: ${v.handOrdnad} / ${v.handDubbel} = ${v.hand}.`] },
        ],
        testa: [
          { fraga: `En restaurang har ${d.t1[0]} förrätter och ${d.t1[1]} huvudrätter. Hur många middagar med en av varje?`, svar: `${v.t1}`, forklaring: [`${d.t1[0]} · ${d.t1[1]} = ${v.t1}.`] },
          { fraga: `På hur många sätt kan ${d.t2} personer ställa sig i kö?`, svar: `${v.t2}`, forklaring: [`${gg(v.t2Faktorer)} = ${v.t2}.`] },
          {
            fraga: `På hur många sätt kan man välja ${d.t3.valj} av ${d.t3.av} personer till en grupp?`,
            svar: `${v.t3}`,
            forklaring: [`Med ordning: ${v.t3Ordnad}. Varje grupp räknas ${v.t3Ordningar} gånger: ${v.t3Ordnad} / ${v.t3Ordningar} = ${v.t3}.`],
          },
        ],
      };
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
