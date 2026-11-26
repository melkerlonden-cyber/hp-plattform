/*
 * Genomgång: KVA-strategi – testa fällvärden.
 */
(function (root) {
  'use strict';
  const HP = root.HP;
  const F = (t, n) => new HP.Frac(t, n);

  HP.registerGenomgang({
    id: 'kva-strategi',
    titel: 'KVA-strategi: testa fällvärden',
    ingress: 'Så hittar du D – och undviker de vanligaste fällorna.',
    grupp: 'Strategi',
    omraden: [],
    strategi: 'KVA',
    trana: { delprov: 'KVA' },
    indata: { vanligt: 2, testtal: 3, halv: [1, 2], noll: 0, ett: 1, negativt: -2, stort: 10, heltalMellan: [1, 3] },
    variant: { vanligt: 3, testtal: 5, halv: [1, 3], negativt: -3, stort: 20, heltalMellan: [4, 6] },
    fria: [],
    berakna(d) {
      const h = F(d.halv[0], d.halv[1]);
      return {
        halv: h,
        testtal2: d.testtal ** 2,
        halv2: h.pow(2),
        halv3: h.pow(3),
        vanligt2: d.vanligt ** 2,
        vanligt3: d.vanligt ** 3,
        testtalGanger: d.vanligt * d.testtal,
        negativt2: d.negativt ** 2,
        negativt3: d.negativt ** 3,
        inv2: F(1, d.vanligt),
        invHalv: h.inv(),
        heltal: d.heltalMellan[0] + 1,
        ett2: d.ett ** 2,
        ett2x: d.vanligt * d.ett,
        // Svar på "Testa själv" (bokstäver) – kontrolleras med stickprov i testet
        svarNegativ: 'A',
        svarMellan: 'A',
        svarFri: 'D',
        svarInline: 'B',
      };
    },
    innehall(d, v, h) {
      const halv = h.frac(v.halv);
      return {
        exempel: {
          rubrik: 'Är x² alltid större än x?',
          text: [
            'Lisa påstår: ett tal i kvadrat är alltid större än talet självt.',
            `Testa x = ${d.testtal}: ${d.testtal}² = ${v.testtal2}. Större – Lisa verkar ha rätt.`,
            `Testa x = ${halv}: ${halv}² = ${h.frac(v.halv2)}. ${h.b('Mindre!')} Lisa har fel.`,
          ],
        },
        steg: [
          {
            rubrik: 'Fyra möjliga svar',
            text: ['A: I är alltid större. B: II är alltid större. C: alltid lika.', `D: det ${h.m('beror på')} vilket tal man väljer.`],
          },
          {
            rubrik: 'Testa ett vanligt tal först',
            text: ['Uppgift: x > 0. I: x², II: x.', `Med x = ${d.vanligt}: I = ${v.vanligt2} och II = ${d.vanligt}. Här är I större.`],
          },
          {
            rubrik: 'Testa sedan fällvärdena',
            text: [`Fällvärden: ${h.m(d.noll)}, ${h.m(d.ett)}, negativa tal, tal mellan ${d.noll} och ${d.ett}, stora tal.`, 'Använd bara de som villkoret tillåter.'],
            figur: h.tallinje(
              [
                { x: d.negativt, etikett: `−${-d.negativt}`, klass: 'falla' },
                { x: d.noll, etikett: `${d.noll}`, klass: 'falla' },
                { x: v.halv.toNumber(), etikett: `${d.halv[0]}/${d.halv[1]}`, klass: 'falla' },
                { x: d.ett, etikett: `${d.ett}`, klass: 'falla' },
                { x: d.vanligt, etikett: `${d.vanligt}` },
                { x: d.stort, etikett: `${d.stort}`, klass: 'falla' },
              ],
              d.negativt - 0.5,
              d.stort + 0.5
            ),
          },
          {
            rubrik: 'Två olika svar = D',
            text: [`Med x = ${halv}: I = ${h.frac(v.halv2)} och II = ${halv}. Nu är II större.`, `Ett tal gav A, ett annat gav B. Svaret är ${h.b('D')} – sluta testa!`],
          },
          {
            testa: {
              fraga: `x > 0. I: x³, II: x². Vilken är störst när x = ${halv}?`,
              svar: `II (${h.frac(v.halv3)} mot ${h.frac(v.halv2)})`,
              forklaring: [`${halv}³ = ${h.frac(v.halv3)} och ${halv}² = ${h.frac(v.halv2)}.`, `Med x = ${d.vanligt} blir I = ${v.vanligt3} och II = ${v.vanligt2}. Olika svar, alltså D på uppgiften.`],
            },
          },
          {
            rubrik: 'Samma svar överallt?',
            text: ['Ger alla tillåtna fällvärden samma svar är det troligen A, B eller C.', `Bekräfta gärna med en omskrivning, till exempel x² − x = x(x − ${d.ett}).`],
          },
        ],
        regel: [`Testa ett vanligt tal, sedan ${d.noll}, ${d.ett}, negativt, mellan ${d.noll} och ${d.ett}, stort.`, `Två olika svar → ${h.b('D')}.`, 'Samma svar för alla fällvärden → A, B eller C.'],
        fallor: [
          {
            rubrik: 'Glömda negativa tal',
            text: [`Ingen information. I: ${d.vanligt}x, II: x.`, `x = ${d.testtal} ger I = ${v.testtalGanger} och II = ${d.testtal}. Men x = −${d.testtal} ger I = −${v.testtalGanger} och II = −${d.testtal}. Svaret är D.`],
          },
          {
            rubrik: `Tal mellan ${d.noll} och ${d.ett} vänder på saker`,
            text: [`x > 0. I: ${HP.fmt.fracHtml(d.ett, 'x')}, II: x.`, `x = ${d.vanligt} ger I = ${h.frac(v.inv2)}, men x = ${halv} ger I = ${h.frac(v.invHalv)}. Svaret är D.`],
          },
          {
            rubrik: 'Ibland finns bara ett möjligt tal',
            text: [`"x är ett heltal och ${d.heltalMellan[0]} < x < ${d.heltalMellan[1]}" betyder att x = ${v.heltal}.`, 'Räkna då direkt i stället för att testa.'],
          },
        ],
        testa: [
          {
            fraga: 'x < 0. I: x², II: x³. Vilket svar?',
            svar: `${v.svarNegativ} – I är större`,
            forklaring: [`Testa x = ${d.negativt}: I = ${v.negativt2}, II = ${v.negativt3}.`, 'x² är alltid positivt, och x³ är negativt när x är negativt.'],
          },
          {
            fraga: `${d.noll} < x < ${d.ett}. I: x, II: x². Vilket svar?`,
            svar: `${v.svarMellan} – I är större`,
            forklaring: [`x = ${halv}: I = ${halv}, II = ${h.frac(v.halv2)}.`, `Ett tal mellan ${d.noll} och ${d.ett} blir mindre när det kvadreras.`],
          },
          {
            fraga: `Inga villkor. I: x², II: ${d.vanligt}x. Vilket svar?`,
            svar: `${v.svarFri} – det beror på x`,
            forklaring: [`x = ${d.testtal}: I = ${v.testtal2}, II = ${v.testtalGanger}. x = ${d.ett}: I = ${v.ett2}, II = ${v.ett2x}.`, 'Olika svar, alltså D.'],
          },
        ],
      };
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
