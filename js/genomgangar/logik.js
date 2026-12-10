/*
 * Genomgång: Logik i NOG – vem fick vilken post, vilka fick medalj.
 */
(function (root) {
  'use strict';
  const HP = root.HP;

  HP.registerGenomgang({
    id: 'logik',
    titel: 'Logikuppgifter',
    ingress: 'Räkna upp fallen och stryk dem som inte går – svaret syns då av sig självt.',
    grupp: 'Kvantitativa resonemang',
    omraden: ['logik'],
    trana: { omrade: 'logik' },
    indata: { personer: 3, deltagare: 5, medaljer: 3 },
    variant: { personer: 3, deltagare: 6, medaljer: 3 },
    fria: [1, 2], // påståendenas nummer (1) och (2)
    berakna(d) {
      let ordningar = 1;
      for (let k = 2; k <= d.personer; k++) ordningar *= k;
      let medaljsatt = 1;
      for (let k = 0; k < d.medaljer; k++) medaljsatt = (medaljsatt * (d.deltagare - k)) / (k + 1);
      return { ordningar, medaljsatt };
    },
    innehall(d, v) {
      const ORD = { 3: 'tre', 4: 'fyra', 5: 'fem', 6: 'sex', 7: 'sju' };
      return {
        exempel: {
          rubrik: 'Tre poster',
          text: [
            'Ali, Bea och Cem ska bli ordförande, sekreterare och kassör – en post var. Vem blir kassör?',
            '(1) Ali blir inte kassör. (2) Bea blir ordförande.',
          ],
        },
        steg: [
          {
            rubrik: 'Se hur många fall det finns',
            text: [`Tre poster kan fördelas på tre personer på ${v.ordningar} sätt.`, 'Varje påstående stryker några av fallen. Frågan är om de fall som blir kvar ger samma svar.'],
          },
          {
            rubrik: 'Ett påstående i taget',
            text: ['Bara (1): Ali är inte kassör, så kassören är Bea eller Cem. Räcker inte.', 'Bara (2): Bea är ordförande, så kassören är Ali eller Cem. Räcker inte.'],
          },
          {
            testa: {
              fraga: 'Exakt tre av Ali, Bea, Cem, Disa och Elin fick medalj. (1) Minst en av Ali och Bea fick medalj. Vet du om Cem fick medalj?',
              svar: 'Nej',
              forklaring: ['Ali, Cem och Disa uppfyller (1), men det gör också Ali, Bea och Disa. Cem kan alltså ha fått medalj eller inte.'],
            },
          },
          {
            rubrik: 'Sedan båda tillsammans',
            text: ['Bea är ordförande och Ali är inte kassör. Då måste Cem vara kassör.', 'Båda påståendena behövs, så svaret är C.'],
          },
        ],
        regel: ['Räkna upp de möjliga fallen och stryk dem som påståendet utesluter.', 'Ett påstående räcker om alla fall som är kvar ger samma svar.'],
        fallor: [
          { rubrik: '"Minst en" och "högst en"', text: ['"Minst en av Ali och Bea" utesluter bara att ingen av dem fick något.', '"Högst en av Ali och Bea" utesluter bara att båda fick något.'] },
          { rubrik: 'Glöm inte "exakt"', text: [`Exakt ${ORD[d.medaljer]} av ${ORD[d.deltagare]} kan väljas på ${v.medaljsatt} sätt. Att två inte fick medalj säger då att alla de andra fick det.`] },
        ],
        testa: [
          {
            fraga: 'Vem vann loppet mellan Ali, Bea och Cem? (1) Ali kom före Bea. (2) Cem kom sist.',
            svar: 'Ali – men bara med båda påståendena (C).',
            forklaring: ['Bara (1): Ali eller Cem kan ha vunnit. Bara (2): Ali eller Bea.', 'Tillsammans: Cem är sist och Ali före Bea, så Ali vann.'],
          },
          {
            fraga: 'Exakt tre av Ali, Bea, Cem, Disa och Elin fick medalj. (1) Ali och Bea fick ingen medalj. Fick Cem medalj?',
            svar: 'Ja – (1) räcker.',
            forklaring: ['Tre medaljer och bara tre personer kvar: Cem, Disa och Elin fick alla medalj.'],
          },
          {
            fraga: 'Ali, Bea och Cem får var sin post: ordförande, sekreterare och kassör. (1) Varken Ali eller Bea blir kassör. Vem blir kassör?',
            svar: 'Cem – (1) räcker.',
            forklaring: ['Någon måste vara kassör, och bara Cem är kvar.'],
          },
        ],
      };
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
