/*
 * Genomgångar för DTK: tabeller, stapeldiagram, linjediagram, cirkeldiagram,
 * kombinerade diagram samt kartor och tidtabeller.
 */
(function (root) {
  'use strict';
  const HP = root.HP;
  const D = (spec) => HP.diagram.render(spec);
  const rund = (x) => Math.round(x);
  const sum = (xs) => xs.reduce((a, b) => a + b, 0);

  // ---------- Tabeller ----------
  HP.registerGenomgang({
    id: 'dtk-tabeller',
    titel: 'Läsa tabeller',
    ingress: 'Rubrik, rad och kolumn – sedan förändring och andel.',
    grupp: 'Diagram och tabeller',
    omraden: ['tabeller'],
    trana: { omrade: 'tabeller' },
    indata: { ar: [2023, 2024], vuxna: [1200, 1500], barn: [800, 1200] },
    variant: { ar: [2022, 2023], vuxna: [2000, 2400], barn: [600, 900] },
    fria: [],
    berakna(d) {
      const tot = [d.vuxna[0] + d.barn[0], d.vuxna[1] + d.barn[1]];
      return {
        vuxenOkning: d.vuxna[1] - d.vuxna[0],
        vuxenPct: ((d.vuxna[1] - d.vuxna[0]) / d.vuxna[0]) * 100,
        vuxenFel: Math.round(((d.vuxna[1] - d.vuxna[0]) / d.vuxna[1]) * 10000) / 100,
        barnOkning: d.barn[1] - d.barn[0],
        barnPct: ((d.barn[1] - d.barn[0]) / d.barn[0]) * 100,
        tot,
        barnAndel: rund((d.barn[1] / tot[1]) * 100),
        totOkning: tot[1] - tot[0],
        totPct: rund(((tot[1] - tot[0]) / tot[0]) * 100),
      };
    },
    innehall(d, v, h) {
      const n = h.n;
      const tabell = D({ typ: 'tabell', rubrik: 'Besökare i simhallen (antal)', hornrubrik: '', kolumner: d.ar.map(String), rader: [{ namn: 'Vuxna', varden: d.vuxna }, { namn: 'Barn', varden: d.barn }] });
      return {
        exempel: { rubrik: 'Simhallens besökare', text: ['Tabellen visar hur många som besökte simhallen två år.', 'Hur mycket ökade antalet vuxna?'], figur: tabell },
        steg: [
          { rubrik: 'Läs rubrik och enhet först', text: ['Står det "antal", "tusental" eller "procent"? Det avgör vad talen betyder.'] },
          { rubrik: 'Rad och kolumn', text: [`Vuxna år ${d.ar[1]}: raden "Vuxna", kolumnen ${d.ar[1]} → ${h.b(n(d.vuxna[1]))}.`] },
          {
            rubrik: 'Förändring i procent',
            text: [`Vuxna ökade med ${n(d.vuxna[1])} − ${n(d.vuxna[0])} = ${n(v.vuxenOkning)}.`, `I procent av startvärdet: ${n(v.vuxenOkning)} / ${n(d.vuxna[0])} = ${h.b(n(v.vuxenPct) + ' %')}.`],
            figur: tabell,
          },
          {
            testa: {
              fraga: `Med hur många procent ökade antalet barn från ${d.ar[0]} till ${d.ar[1]}?`,
              svar: `${n(v.barnPct)} %`,
              forklaring: [`Ökning ${n(v.barnOkning)}. ${n(v.barnOkning)} / ${n(d.barn[0])} = ${n(v.barnPct)} %.`],
            },
          },
          { rubrik: 'Andel av totalen', text: [`År ${d.ar[1]}: ${n(d.vuxna[1])} + ${n(d.barn[1])} = ${n(v.tot[1])} besökare.`, `Barnens andel: ${n(d.barn[1])} / ${n(v.tot[1])} ≈ ${h.b(v.barnAndel + ' %')}.`] },
        ],
        regel: ['Läs rubrik, enhet och fotnot innan du räknar.', 'Förändring i procent = skillnad / startvärde.'],
        fallor: [
          { rubrik: 'Fel bas', text: [`${n(v.vuxenOkning)} / ${n(d.vuxna[1])} ger ${n(v.vuxenFel)} % – men startvärdet var ${n(d.vuxna[0])}.`] },
          { rubrik: 'Tusental', text: ['Står det "i tusental" betyder en cell med en tvåsiffrig siffra flera tiotusen. Läs fotnoten.'] },
        ],
        testa: [
          { fraga: `Hur många barn besökte simhallen år ${d.ar[0]}?`, svar: n(d.barn[0]), forklaring: ['Rad "Barn", första kolumnen.'] },
          { fraga: `Hur många besökare var det totalt år ${d.ar[0]}?`, svar: n(v.tot[0]), forklaring: [`${n(d.vuxna[0])} + ${n(d.barn[0])} = ${n(v.tot[0])}.`] },
          {
            fraga: `Med ungefär hur många procent ökade det totala antalet besökare?`,
            svar: `${v.totPct} %`,
            forklaring: [`${n(v.tot[0])} → ${n(v.tot[1])}: ökning ${n(v.totOkning)}. ${n(v.totOkning)} / ${n(v.tot[0])} ≈ ${v.totPct} %.`],
          },
        ],
      };
    },
  });

  // ---------- Stapeldiagram ----------
  HP.registerGenomgang({
    id: 'dtk-stapel',
    titel: 'Stapeldiagram',
    ingress: 'Jämför staplar: skillnad, gånger och procent.',
    grupp: 'Diagram och tabeller',
    omraden: ['stapeldiagram'],
    trana: { omrade: 'stapeldiagram' },
    indata: { man: ['Maj', 'Jun', 'Jul', 'Aug'], v: [40, 80, 100, 60] },
    variant: { man: ['Apr', 'Maj', 'Jun', 'Jul'], v: [30, 60, 90, 45] },
    fria: [],
    berakna(d) {
      const x = d.v;
      return {
        antal: x.length,
        skillnad: x[2] - x[0],
        ganger: x[2] / x[0],
        medel: sum(x) / x.length,
        summa: sum(x),
        upp: rund(((x[2] - x[1]) / x[1]) * 100),
        ner: rund(((x[2] - x[3]) / x[2]) * 100),
        andelSista: rund((x[3] / sum(x)) * 100),
        lagre: rund(((x[2] - x[0]) / x[2]) * 100),
      };
    },
    innehall(d, v, h) {
      const n = h.n;
      const [a, b, c, e] = d.v;
      const [ma, mb, mc, me] = d.man;
      const stapel = D({ typ: 'stapel', rubrik: 'Glassförsäljning (tusen kr)', kategorier: d.man, serier: [{ namn: 'Försäljning', varden: d.v }], enhet: 'tkr' });
      return {
        exempel: { rubrik: 'Glasskiosken', text: ['Diagrammet visar hur mycket glass en kiosk sålde varje månad.', `Hur mycket mer såldes i ${mc} än i ${ma}?`], figur: stapel },
        steg: [
          { rubrik: 'Läs axeln och enheten', text: ['Enheten är tusen kronor. Värdet står ovanför varje stapel.'] },
          { rubrik: 'Skillnad: subtrahera', text: [`${mc} − ${ma}: ${c} − ${a} = ${h.b(v.skillnad)} tusen kronor.`] },
          { rubrik: 'Hur många gånger: dividera', text: [`${c} / ${a} = ${h.b(n(v.ganger))}. Försäljningen i ${mc} var ${n(v.ganger)} gånger så stor.`] },
          { testa: { fraga: 'Vad var medelförsäljningen per månad?', svar: `${n(v.medel)} tusen kr`, forklaring: [`${d.v.join(' + ')} = ${v.summa}. ${v.summa} / ${v.antal} = ${n(v.medel)}.`] } },
          { rubrik: 'Förändring i procent', text: [`Från ${mb} till ${mc}: (${c} − ${b}) / ${b} ≈ ${h.b(v.upp + ' %')}.`], figur: stapel },
        ],
        regel: ['Skillnad: subtrahera. Hur många gånger: dividera.', 'Procent: skillnad / startvärde.'],
        fallor: [
          { rubrik: 'Minskning räknas på det gamla värdet', text: [`Från ${mc} till ${me}: (${c} − ${e}) / ${c} ≈ ${v.ner} % minskning.`] },
          { rubrik: 'Axeln börjar inte alltid på noll', text: ['Om axeln är avklippt ser små skillnader stora ut. Räkna med talen, lita inte på stapelhöjden.'] },
        ],
        testa: [
          { fraga: 'Hur mycket såldes totalt under de fyra månaderna?', svar: `${v.summa} tusen kr`, forklaring: [`${d.v.join(' + ')} = ${v.summa}.`] },
          { fraga: `Ungefär hur stor andel av totalen såldes i ${me}?`, svar: `${v.andelSista} %`, forklaring: [`${e} / ${v.summa} ≈ ${v.andelSista} %.`] },
          { fraga: `Ungefär hur många procent lägre var försäljningen i ${ma} än i ${mc}?`, svar: `${v.lagre} %`, forklaring: [`(${c} − ${a}) / ${c} ≈ ${v.lagre} %. Jämför med ${mc}, eftersom det är den som jämförs mot.`] },
        ],
      };
    },
  });

  // ---------- Linjediagram ----------
  HP.registerGenomgang({
    id: 'dtk-linje',
    titel: 'Linjediagram',
    ingress: 'Brantast är störst förändring – och procentenheter är inte procent.',
    grupp: 'Diagram och tabeller',
    omraden: ['linjediagram'],
    trana: { omrade: 'linjediagram' },
    indata: { ar: [2020, 2021, 2022, 2023, 2024], v: [10, 12, 16, 16, 18] },
    variant: { ar: [2019, 2020, 2021, 2022, 2023], v: [8, 9, 13, 13, 16] },
    fria: [],
    berakna(d) {
      const x = d.v;
      const okn = x.slice(1).map((y, i) => y - x[i]);
      const i = okn.indexOf(Math.max(...okn));
      return {
        okningar: okn,
        brantFran: d.ar[i],
        brantTill: d.ar[i + 1],
        brant: okn[i],
        pe: x[4] - x[0],
        pct: ((x[4] - x[0]) / x[0]) * 100,
        oforandratAr: d.ar[okn.indexOf(0) + 1],
        sista: x[4] - x[3],
        t3Pct: ((x[2] - x[0]) / x[0]) * 100,
      };
    },
    innehall(d, v, h) {
      const n = h.n;
      const x = d.v;
      const linje = D({ typ: 'linje', rubrik: 'Andel som cyklar till jobbet (%)', kategorier: d.ar.map(String), serier: [{ namn: 'Cyklar', varden: x }], steg: 1, enhet: '%' });
      return {
        exempel: { rubrik: 'Fler som cyklar', text: ['Diagrammet visar hur stor andel av de anställda som cyklar till jobbet.', 'Hur mycket har cyklandet ökat?'], figur: linje },
        steg: [
          { rubrik: 'Läs av en punkt', text: [`Gå upp från ${d.ar[2]} till linjen och sedan åt vänster: ${h.b(x[2] + ' %')}.`] },
          { rubrik: 'Brantast = störst förändring', text: [`Linjen lutar mest mellan ${v.brantFran} och ${v.brantTill}: +${v.brant}.`, 'En plan del betyder ingen förändring.'] },
          { testa: { fraga: `Hur många procentenheter ökade andelen från ${d.ar[3]} till ${d.ar[4]}?`, svar: `${v.sista} procentenheter`, forklaring: [`${x[4]} − ${x[3]} = ${v.sista}.`] } },
          {
            rubrik: 'Procentenheter eller procent?',
            text: [`Från ${x[0]} % till ${x[4]} % är en ökning med ${h.m(v.pe + ' procentenheter')}.`, `I procent: ${v.pe} / ${x[0]} = ${h.m(n(v.pct) + ' %')}.`],
            figur: linje,
          },
        ],
        regel: ['Brantast lutning = störst förändring. Plan linje = ingen förändring.', 'Skillnad mellan två procentsatser = procentenheter.'],
        fallor: [
          { rubrik: 'Procent mot procentenheter', text: [`Säg inte att ökningen är ${v.pe} % – den är ${v.pe} procentenheter, eller ${n(v.pct)} %.`] },
          { rubrik: 'Läs rätt år', text: ['Följ en linjal eller ditt finger rakt upp från året. Det är lätt att hamna en punkt fel.'] },
        ],
        testa: [
          { fraga: `Hur stor var andelen år ${d.ar[1]}?`, svar: `${x[1]} %`, forklaring: [`Punkten för ${d.ar[1]} ligger på ${x[1]}.`] },
          { fraga: 'Vilket år var andelen oförändrad jämfört med året innan?', svar: `${v.oforandratAr}`, forklaring: ['Där är linjen plan.'] },
          { fraga: `Med hur många procent ökade andelen från ${d.ar[0]} till ${d.ar[2]}?`, svar: `${n(v.t3Pct)} %`, forklaring: [`(${x[2]} − ${x[0]}) / ${x[0]} = ${n(v.t3Pct)} %.`] },
        ],
      };
    },
  });

  // ---------- Cirkeldiagram ----------
  HP.registerGenomgang({
    id: 'dtk-cirkel',
    titel: 'Cirkeldiagram',
    ingress: 'Hela cirkeln är 100 % – och procent är inte kronor.',
    grupp: 'Diagram och tabeller',
    omraden: ['cirkeldiagram'],
    trana: { omrade: 'cirkeldiagram' },
    indata: { lon: 20000, delar: [40, 20, 15, 10, 15], hojd: 25000 },
    variant: { lon: 30000, delar: [35, 25, 10, 20, 10], hojd: 36000 },
    fria: [100], // hela cirkeln är 100 %
    berakna(d) {
      const [bo, mat, noje, spar, ovr] = d.delar;
      return {
        mat: (d.lon * mat) / 100,
        spar: (d.lon * spar) / 100,
        bo: (d.lon * bo) / 100,
        boGanger: bo / mat,
        nojeOvr: noje + ovr,
        matHojd: (d.hojd * mat) / 100,
      };
    },
    innehall(d, v, h) {
      const n = h.n;
      const [bo, mat, , spar] = d.delar;
      const namn = ['Boende', 'Mat', 'Nöje', 'Sparande', 'Övrigt'];
      const cirkel = D({ typ: 'cirkel', rubrik: `Lisas lön på ${n(d.lon)} kr`, delar: namn.map((x, i) => ({ namn: x, varde: d.delar[i] })) });
      return {
        exempel: { rubrik: 'Vart tar lönen vägen?', text: [`Lisa tjänar ${n(d.lon)} kr i månaden. Diagrammet visar hur hon använder pengarna.`], figur: cirkel },
        steg: [
          { rubrik: 'Hela cirkeln = 100 %', text: ['Alla sektorer tillsammans är hela lönen.', 'Varje sektor visar en andel i procent – inte ett belopp.'] },
          { rubrik: 'Från andel till belopp', text: [`Mat: ${mat} % av ${n(d.lon)} = ${h.b(n(v.mat) + ' kr')}.`] },
          { testa: { fraga: 'Hur många kronor sparar Lisa varje månad?', svar: `${n(v.spar)} kr`, forklaring: [`${spar} % av ${n(d.lon)} = ${n(v.spar)} kr.`] } },
          { rubrik: 'Jämför sektorer', text: [`Boende ${bo} % och mat ${mat} %: boende är ${n(v.boGanger)} gånger så stort.`], figur: cirkel },
        ],
        regel: ['Sektorernas procent summeras till 100.', 'Belopp = andel · totalen.'],
        fallor: [
          { rubrik: 'Procent är inte kronor', text: ['Två cirkeldiagram med olika totaler kan ha samma procent men helt olika belopp.'] },
          { rubrik: 'Kontrollera totalen', text: ['Totalen står ofta i rubriken eller en fotnot – inte i själva cirkeln.'] },
        ],
        testa: [
          { fraga: 'Hur stor andel går till nöje och övrigt tillsammans?', svar: `${v.nojeOvr} %`, forklaring: ['Addera sektorerna.'] },
          { fraga: 'Hur många kronor går till boende?', svar: `${n(v.bo)} kr`, forklaring: [`${bo} % av ${n(d.lon)} = ${n(v.bo)} kr.`] },
          { fraga: `Lönen höjs till ${n(d.hojd)} kr och andelarna är desamma. Hur mycket går då till mat?`, svar: `${n(v.matHojd)} kr`, forklaring: [`${mat} % av ${n(d.hojd)} = ${n(v.matHojd)} kr.`] },
        ],
      };
    },
  });

  // ---------- Kombinerade diagram ----------
  HP.registerGenomgang({
    id: 'dtk-kombinerade',
    titel: 'Två diagram tillsammans',
    ingress: 'Totalen från det ena, andelen från det andra – och rätt år.',
    grupp: 'Diagram och tabeller',
    omraden: ['kombinerade'],
    trana: { omrade: 'kombinerade' },
    indata: { ar: [2022, 2023, 2024], elever: [300, 350, 400], andel: [30, 25, 15, 30] },
    variant: { ar: [2021, 2022, 2023], elever: [500, 550, 600], andel: [40, 20, 10, 30] },
    fria: [],
    berakna(d) {
      const tot = d.elever[2];
      const [cykel, buss, bil, gang] = d.andel;
      return {
        cykel: (tot * cykel) / 100,
        buss: (tot * buss) / 100,
        gang: (tot * gang) / 100,
        felCykel: (d.elever[0] * cykel) / 100,
        skillnad: (tot * (cykel - bil)) / 100,
        skillnadPe: cykel - bil,
        okning: rund(((tot - d.elever[0]) / d.elever[0]) * 100),
        okningAntal: tot - d.elever[0],
      };
    },
    innehall(d, v, h) {
      const [cykel, buss, bil, gang] = d.andel;
      const sista = d.ar[2];
      const tva = D([
        { typ: 'stapel', rubrik: 'Antal elever på skolan', kategorier: d.ar.map(String), serier: [{ namn: 'Elever', varden: d.elever }], enhet: 'antal' },
        { typ: 'cirkel', rubrik: `Så tar sig eleverna till skolan ${sista}`, delar: [{ namn: 'Cykel', varde: cykel }, { namn: 'Buss', varde: buss }, { namn: 'Bil', varde: bil }, { namn: 'Gång', varde: gang }] },
      ]);
      return {
        exempel: { rubrik: 'Elever och färdsätt', text: ['Det första diagrammet visar antal elever. Det andra visar hur de tar sig till skolan det senaste året.', `Hur många elever cyklade ${sista}?`], figur: tva },
        steg: [
          { rubrik: 'Hitta totalen', text: [`Antal elever ${sista}: ${h.b(d.elever[2])} (stapeldiagrammet).`] },
          { rubrik: 'Hitta andelen', text: [`Andel som cyklar ${sista}: ${h.b(cykel + ' %')} (cirkeldiagrammet).`] },
          { rubrik: 'Multiplicera', text: [`${cykel} % av ${d.elever[2]} = ${h.b(v.cykel + ' elever')}.`] },
          { testa: { fraga: `Hur många elever åkte buss ${sista}?`, svar: `${v.buss}`, forklaring: [`${buss} % av ${d.elever[2]} = ${v.buss}.`] } },
          { rubrik: 'Rätt år', text: [`Cirkeldiagrammet gäller bara ${sista}. Använd totalen för just det året.`] },
        ],
        regel: ['Totalen från det ena diagrammet, andelen från det andra.', 'Kontrollera att båda gäller samma år.'],
        fallor: [
          { rubrik: 'Fel års total', text: [`Med totalen från ${d.ar[0]} får du ${v.felCykel} cyklister – men andelen gäller ${sista}.`] },
          { rubrik: 'Skillnad i procentenheter', text: [`Cykel och bil skiljer ${v.skillnadPe} procentenheter. I antal: ${v.skillnadPe} % av ${d.elever[2]} = ${v.skillnad}.`] },
        ],
        testa: [
          { fraga: `Hur många elever gick till skolan ${sista}?`, svar: `${v.gang}`, forklaring: [`${gang} % av ${d.elever[2]} = ${v.gang}.`] },
          { fraga: `Hur många fler elever cyklade än åkte bil ${sista}?`, svar: `${v.skillnad}`, forklaring: [`(${cykel} − ${bil}) % av ${d.elever[2]} = ${v.skillnad}.`] },
          {
            fraga: `Med ungefär hur många procent ökade antalet elever från ${d.ar[0]} till ${sista}?`,
            svar: `${v.okning} %`,
            forklaring: [`Ökning ${v.okningAntal}. ${v.okningAntal} / ${d.elever[0]} ≈ ${v.okning} %.`],
          },
        ],
      };
    },
  });

  // ---------- Kartor och tidtabeller ----------
  HP.registerGenomgang({
    id: 'dtk-kartor',
    titel: 'Kartor och tidtabeller',
    ingress: 'Lista alla vägar – och räkna minuter rätt över hela timmar.',
    grupp: 'Diagram och tabeller',
    omraden: ['kartor'],
    trana: { omrade: 'kartor' },
    indata: { km: { ab: 20, bd: 30, ac: 25, cd: 15 }, hast: 60, langsam: 50, avg: [8, 45], fram: [9, 20], t3: { avg: [7, 50], fram: [8, 25] } },
    variant: { km: { ab: 15, bd: 25, ac: 30, cd: 20 }, hast: 60, langsam: 40, avg: [10, 35], fram: [11, 10], t3: { avg: [6, 40], fram: [7, 25] } },
    fria: [60], // en timme = 60 minuter
    berakna(d) {
      const k = d.km;
      const viaB = k.ab + k.bd, viaC = k.ac + k.cd;
      const kort = Math.min(viaB, viaC), lang = Math.max(viaB, viaC);
      const min = (t) => t[0] * 60 + t[1];
      return {
        viaB, viaC, kort, lang,
        omvag: lang - kort,
        tid: (kort / d.hast) * 60,
        tidLang: (lang / d.hast) * 60,
        restid: min(d.fram) - min(d.avg),
        restidFel: d.fram[0] * 100 + d.fram[1] - (d.avg[0] * 100 + d.avg[1]),
        t2: (kort / d.langsam) * 60,
        t3: min(d.t3.fram) - min(d.t3.avg),
      };
    },
    innehall(d, v, h) {
      const k = d.km;
      const karta = D({
        typ: 'karta',
        rubrik: 'Vägar mellan fyra orter (km)',
        noder: [{ id: 'A', namn: 'Ekby', x: 5, y: 50 }, { id: 'B', namn: 'Lund', x: 50, y: 10 }, { id: 'C', namn: 'Sjöby', x: 50, y: 90 }, { id: 'D', namn: 'Åsen', x: 95, y: 50 }],
        kanter: [{ a: 'A', b: 'B', km: k.ab }, { a: 'B', b: 'D', km: k.bd }, { a: 'A', b: 'C', km: k.ac }, { a: 'C', b: 'D', km: k.cd }],
      });
      const kl = (t) => `${t[0]}.${String(t[1]).padStart(2, '0')}`;
      const kortVia = v.kort === v.viaC ? 'Sjöby' : 'Lund';
      return {
        exempel: { rubrik: 'Från Ekby till Åsen', text: ['Du ska köra från Ekby till Åsen.', 'Vilken väg är kortast, och hur lång tid tar den?'], figur: karta },
        steg: [
          { rubrik: 'Lista alla vägar', text: [`Via Lund: ${k.ab} + ${k.bd} = ${v.viaB} km.`, `Via Sjöby: ${k.ac} + ${k.cd} = ${v.viaC} km.`], figur: karta },
          { rubrik: 'Välj den kortaste', text: [`Kortast är via ${kortVia}: ${h.b(v.kort + ' km')}.`] },
          { rubrik: 'Tid = sträcka / hastighet', text: [`I ${d.hast} km/h tar ${v.kort} km ${h.b(h.n(v.tid) + ' minuter')}.`] },
          { testa: { fraga: `Hur lång tid tar den längre vägen i ${d.hast} km/h?`, svar: `${h.n(v.tidLang)} minuter`, forklaring: [`${v.lang} km i ${d.hast} km/h = ${h.n(v.tidLang)} minuter.`] } },
          { rubrik: 'Tidtabell: räkna över hela timmen', text: [`Bussen går ${kl(d.avg)} och är framme ${kl(d.fram)}.`, `Restid: ${h.b(v.restid + ' minuter')} – räkna fram till hel timme och sedan vidare.`] },
        ],
        regel: ['Lista alla vägar innan du väljer den kortaste.', 'Restid: räkna minuterna fram till hel timme och vidare.'],
        fallor: [
          { rubrik: 'Klockslag är inte vanliga tal', text: [`${kl(d.fram)} − ${kl(d.avg)} är inte ${v.restidFel} minuter. En timme har 60 minuter.`] },
          { rubrik: 'Missa inte en väg', text: ['Gå systematiskt: alla vägar som börjar med första vägen, sedan nästa.'] },
        ],
        testa: [
          { fraga: 'Hur mycket längre är den längre vägen?', svar: `${v.omvag} km`, forklaring: [`${v.lang} − ${v.kort} = ${v.omvag} km.`] },
          { fraga: `Hur lång tid tar den kortaste vägen i ${d.langsam} km/h?`, svar: `${h.n(v.t2)} minuter`, forklaring: [`${v.kort} / ${d.langsam} timmar = ${h.n(v.t2)} minuter.`] },
          { fraga: `En buss går ${kl(d.t3.avg)} och är framme ${kl(d.t3.fram)}. Hur lång är resan?`, svar: `${v.t3} minuter`, forklaring: ['Räkna fram till hel timme, sedan vidare.'] },
        ],
      };
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
