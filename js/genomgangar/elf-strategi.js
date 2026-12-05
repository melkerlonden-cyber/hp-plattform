/*
 * Genomgång: ELF-strategi – engelsk läsförståelse.
 */
(function (root) {
  'use strict';
  const HP = root.HP;

  HP.registerGenomgang({
    id: 'elf-strategi',
    titel: 'ELF-strategi: förstå helheten, inte varje ord',
    ingress: 'Du behöver inte kunna alla ord – bara hitta rätt mening.',
    grupp: 'Strategi',
    omraden: ['elf-huvudbudskap', 'elf-detalj', 'elf-slutsats', 'elf-syfte', 'elf-ord', 'elf-lucka'],
    strategi: 'ELF',
    trana: { delprov: 'ELF' },
    indata: {},
    variant: {},
    fria: [],
    berakna() {
      return {};
    },
    innehall(d, v, h) {
      return {
        exempel: {
          rubrik: 'En meny på semestern',
          text: [
            'Du sitter på en restaurang utomlands och förstår hälften av orden på menyn.',
            `Ändå hittar du en rätt du vill ha – du ${h.b('gissar utifrån orden du känner igen')}.`,
            'Samma sak fungerar på ELF: förstå helheten, och låt okända ord vara.',
          ],
        },
        steg: [
          {
            rubrik: 'Läs frågorna först',
            text: ['Skumma frågorna innan du läser texten.', `Då vet du vad du ska ${h.m('leta efter')}, och du kan läsa resten snabbare.`],
          },
          {
            rubrik: 'Hoppa över okända ord',
            text: ['Fastna inte på ett ord du inte kan.', `Läs meningen klart – ofta förklarar ${h.b('sammanhanget')} ordet.`],
          },
          {
            testa: {
              fraga: 'The plan was abandoned, and nobody tried to revive it. Vad betyder abandoned här: övergiven eller genomförd?',
              svar: 'övergiven',
              forklaring: ['"Nobody tried to revive it" (ingen försökte väcka liv i den) visar att planen lades ner.', 'Sammanhanget avslöjar ordet utan ordbok.'],
            },
          },
          {
            rubrik: 'Hitta beviset i texten',
            text: ['Gå tillbaka och hitta meningen som stöder ditt svar.', `Alternativ som ${h.b('låter rätt men inte står i texten')} är fel.`],
          },
          {
            rubrik: 'Lucktext: läs före och efter',
            text: ['Läs hela meningen runt luckan – och gärna meningen efter.', `Signalord som ${h.m('however')}, ${h.m('therefore')} och ${h.m('in fact')} styr vilket ord som passar.`],
          },
          {
            rubrik: 'Akta extrema ord',
            text: [`Alternativ med ${h.b('always')}, ${h.b('never')} och ${h.b('only')} är ofta fel.`, 'Engelska texter på provet är oftast försiktiga, precis som de svenska.'],
          },
        ],
        regel: ['Skumma frågorna, läs sedan texten.', 'Hoppa över okända ord – låt sammanhanget hjälpa.', 'Hitta meningen i texten som stöder svaret.'],
        fallor: [
          {
            rubrik: 'Rätt ord, fel betydelse',
            text: ['Ett alternativ kan återanvända ord ur texten men säga något annat.', 'Jämför hela påståendet med texten.'],
          },
          {
            rubrik: 'Falska vänner',
            text: ['Vissa engelska ord liknar svenska men betyder något annat.', 'Eventually betyder till slut, inte eventuellt.'],
          },
          {
            rubrik: 'Bokstavlig läsning',
            text: ['Engelska texter använder ofta bilder och uttryck.', 'Fråga dig vad författaren menar, inte bara vad orden säger.'],
          },
        ],
        testa: [
          {
            fraga: 'Vad betyder eventually?',
            svar: 'till slut',
            forklaring: ['Eventually är en falsk vän.', 'Eventuellt heter possibly på engelska.'],
          },
          {
            fraga: 'It rained all day. [ ], the match was played. Vilket passar: Nevertheless eller Therefore?',
            svar: 'Nevertheless',
            forklaring: ['Regn talar emot att matchen spelas.', 'Nevertheless betyder ändå och markerar motsatsen.'],
          },
          {
            fraga: 'Ett alternativ säger "always", men texten säger "often". Kan alternativet vara rätt?',
            svar: 'Nej',
            forklaring: ['Often är inte always.', 'Texten måste stödja hela påståendet.'],
          },
        ],
      };
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
