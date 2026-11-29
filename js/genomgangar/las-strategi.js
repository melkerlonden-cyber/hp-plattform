/*
 * Genomgång: LÄS-strategi – frågorna först, belägg i texten, akta "alltid".
 */
(function (root) {
  'use strict';
  const HP = root.HP;

  HP.registerGenomgang({
    id: 'las-strategi',
    titel: 'LÄS-strategi: frågor först, belägg alltid',
    ingress: 'Läs smartare, inte långsammare – och låt texten avgöra.',
    grupp: 'Strategi',
    omraden: ['las-huvudbudskap', 'las-detalj', 'las-slutsats', 'las-syfte', 'las-ord'],
    strategi: 'LÄS',
    trana: { delprov: 'LÄS' },
    indata: {},
    variant: {},
    fria: [],
    berakna() {
      return {};
    },
    innehall(d, v, h) {
      return {
        exempel: {
          rubrik: 'Att leta i en kokbok',
          text: [
            'Du ska baka och undrar hur länge kakan ska stå i ugnen.',
            `Du läser inte hela kokboken från början. Du ${h.b('vet vad du letar efter')} och bläddrar dit.`,
            'Samma sak fungerar på LÄS: vet vad frågorna undrar innan du läser.',
          ],
        },
        steg: [
          {
            rubrik: 'Skumma frågorna först',
            text: ['Läs frågorna snabbt, men inte alternativen.', `Då vet du vad du ska ${h.m('hålla utkik efter')} när du läser texten.`],
          },
          {
            rubrik: 'Läs texten en gång ordentligt',
            text: ['Läs hela texten i lugn takt, och notera var olika saker står.', 'Första och sista stycket säger ofta mest om huvudbudskapet.'],
          },
          {
            rubrik: 'Hitta belägget',
            text: [`Svara aldrig ur minnet. Gå tillbaka och ${h.b('hitta meningen')} som stöder ditt svar.`, 'Hittar du ingen sådan mening är svaret troligen fel.'],
          },
          {
            testa: {
              fraga: 'Texten säger: "Kritiken var delvis befogad." Vilket alternativ stöds: A) Kritiken var helt fel. B) Kritiken hade en del poänger. C) Kritiken var alltid rätt.',
              svar: 'B',
              forklaring: ['"Delvis befogad" betyder att en del av kritiken stämde.', 'A och C är för extrema – texten säger varken "helt fel" eller "alltid rätt".'],
            },
          },
          {
            rubrik: 'Akta extrema ord',
            text: [`Alternativ med ${h.b('alltid')}, ${h.b('aldrig')}, ${h.b('helt')} eller ${h.b('enda')} är ofta fel.`, 'Texter på provet är oftast försiktiga, och rätt svar brukar vara det också.'],
          },
          {
            rubrik: 'Fyra frågetyper att känna igen',
            text: ['Huvudbudskap: vad hela texten vill säga. Detalj: vad som står på ett ställe.', 'Slutsats: vad som följer av texten. Syfte: varför författaren skriver något.'],
          },
        ],
        regel: ['Skumma frågorna, läs sedan texten.', 'Hitta meningen i texten som stöder svaret.', 'Akta alternativ med alltid, aldrig och helt.'],
        fallor: [
          {
            rubrik: 'Sant, men inte i texten',
            text: ['Ett alternativ kan stämma i verkligheten men inte stå i texten.', 'Svara bara utifrån det texten säger.'],
          },
          {
            rubrik: 'Rätt ord, fel påstående',
            text: ['Fel alternativ lånar ofta ord från texten men säger något annat.', 'Jämför hela påståendet med belägget, inte bara orden.'],
          },
          {
            rubrik: 'En detalj som huvudbudskap',
            text: ['Ett alternativ kan vara sant men bara gälla ett stycke.', 'Huvudbudskapet ska täcka hela texten.'],
          },
        ],
        testa: [
          {
            fraga: 'Frågan gäller textens huvudbudskap. Ett alternativ beskriver bara det tredje stycket. Är det ett bra svar?',
            svar: 'Nej',
            forklaring: ['Huvudbudskapet ska gälla hela texten.', 'Ett alternativ om ett enda stycke är en typisk fälla.'],
          },
          {
            fraga: 'Vilket alternativ är troligast fel: A) Metoden fungerar ofta. B) Metoden fungerar alltid. C) Metoden fungerar under vissa villkor.',
            svar: 'B',
            forklaring: ['"Alltid" är ett extremt ord.', 'Det kräver att texten verkligen säger att metoden aldrig misslyckas.'],
          },
          {
            fraga: 'Du är säker på svaret men hittar ingen mening i texten som stöder det. Vad gör du?',
            svar: 'Tänk om',
            forklaring: ['Rätt svar ska gå att belägga i texten.', 'Kanske bygger ditt svar på förkunskaper i stället för på texten.'],
          },
        ],
      };
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
