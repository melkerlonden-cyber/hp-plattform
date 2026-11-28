/*
 * Genomgång: ORD-strategi – ordstammar, uteslutning och testmening.
 * Alla exempelord finns i ordbanken (kontrolleras i testet).
 */
(function (root) {
  'use strict';
  const HP = root.HP;

  HP.registerGenomgang({
    id: 'ord-strategi',
    titel: 'ORD-strategi: stammar, uteslutning och testmening',
    ingress: 'Gissa smart på ord du aldrig sett – med tre snabba knep.',
    grupp: 'Strategi',
    omraden: ['ord-framande', 'ord-svenska', 'ord-fack', 'ord-uttryck'],
    strategi: 'ORD',
    trana: { delprov: 'ORD' },
    indata: {},
    variant: {},
    fria: [],
    // Ord ur ordbanken som genomgången använder – testet kontrollerar att de finns och att svaren stämmer.
    ordbank: { antipati: 'motvilja', autonom: 'självstyrande', monoton: 'enformig', symbios: 'samliv till ömsesidig nytta', prognos: 'förutsägelse', 'vara ute och cykla': 'ha helt fel', preventiv: 'förebyggande' },
    berakna() {
      return {};
    },
    innehall(d, v, h) {
      return {
        exempel: {
          rubrik: 'Ett ord du aldrig sett',
          text: [
            `Du ser ordet ${h.b('antipati')}. Inget ringer en klocka.`,
            `Men ${h.m('anti')} känner du från antibakteriell: emot. Och ${h.m('pati')} finns i sympati: känsla.`,
            'En känsla emot något – alltså motvilja. Du löste det utan att kunna ordet!',
          ],
        },
        steg: [
          {
            rubrik: 'Första knepet: leta efter stammar',
            text: ['Många HP-ord är byggda av latinska och grekiska delar.', `Delarna ${h.m('mono')} (en), ${h.m('auto')} (själv), ${h.m('sym')} (tillsammans) och ${h.m('pre')} (före) dyker upp hela tiden.`],
          },
          {
            rubrik: 'Fler vanliga stammar',
            text: [`${h.m('sub')} = under, ${h.m('retro')} = bakåt, ${h.m('de')} = bort eller ned, ${h.m('poly')} = många.`, `${h.m('bene')} = gott, ${h.m('mal')} = ont, ${h.m('pro')} = framåt eller för.`],
          },
          {
            testa: {
              fraga: 'Vad betyder autonom? Ledtråd: auto = själv, nom = lag.',
              svar: 'självstyrande',
              forklaring: ['Den som stiftar sina egna lagar styr sig själv.', 'Ett autonomt område bestämmer själv över sina frågor.'],
            },
          },
          {
            rubrik: 'Andra knepet: stryk look-alikes',
            text: ['Distraktorer liknar ofta ordet i stavning eller ljud.', `Till ${h.b('prognos')} (förutsägelse) finns gärna diagnos med. Det är ett annat ord – stryk det!`],
          },
          {
            rubrik: 'Tredje knepet: testa i en mening',
            text: ['Bygg en vardaglig mening med ordet.', `Byt sedan ut ordet mot varje alternativ som är kvar. Det som låter ${h.b('likadant')} i meningen vinner.`],
          },
          {
            rubrik: 'Fasta uttryck: tänk bildligt',
            text: ['Ett uttryck betyder nästan aldrig det orden säger.', `Att ${h.b('vara ute och cykla')} är att ha helt fel – inte att motionera. Stryk de bokstavliga alternativen först.`],
          },
        ],
        regel: ['Leta stammar: vilka delar känner du igen?', 'Stryk alternativ som bara liknar ordet i stavning.', 'Testa de sista i en egen mening.'],
        fallor: [
          {
            rubrik: 'Lika stavning, annan betydelse',
            text: ['Distraktorn ser ut som ordet men är ett helt annat ord.', 'Diagnos och prognos, eller amnesti och amnesi, är klassiker.'],
          },
          {
            rubrik: 'Bokstavlig tolkning av uttryck',
            text: ['Alternativet beskriver precis det orden säger.', 'Det är nästan alltid fel – leta efter den bildliga betydelsen.'],
          },
          {
            rubrik: 'Delvis rätt',
            text: ['Ett alternativ passar ibland, men inte i grundbetydelsen.', 'Välj det alternativ som stämmer i flest meningar.'],
          },
        ],
        testa: [
          {
            fraga: 'monoton – stammen mono betyder en. Vad betyder ordet?',
            svar: 'enformig',
            forklaring: ['En enda ton hela tiden blir enformigt.', 'Ett monotont arbete innehåller ingen omväxling.'],
          },
          {
            fraga: 'symbios – sym betyder tillsammans och bios liv. Vad betyder ordet?',
            svar: 'samliv till ömsesidig nytta',
            forklaring: ['Två arter lever tillsammans och båda vinner på det.', 'Lavar är svamp och alg i symbios.'],
          },
          {
            fraga: 'preventiv – pre betyder före. Vad betyder ordet?',
            svar: 'förebyggande',
            forklaring: ['Något som kommer före problemet och hindrar det.', 'Preventiv vård förebygger sjukdom.'],
          },
        ],
      };
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
