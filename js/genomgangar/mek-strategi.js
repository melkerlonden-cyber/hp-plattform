/*
 * Genomgång: MEK-strategi – läs hela meningen, hitta sambandet, prova alla luckor.
 */
(function (root) {
  'use strict';
  const HP = root.HP;

  HP.registerGenomgang({
    id: 'mek-strategi',
    titel: 'MEK-strategi: hela meningen först',
    ingress: 'Hitta logiken i meningen innan du tittar på orden.',
    grupp: 'Strategi',
    omraden: ['mek-samband', 'mek-motsats', 'mek-flera', 'mek-nyans'],
    strategi: 'MEK',
    trana: { delprov: 'MEK' },
    indata: {},
    variant: {},
    fria: [],
    berakna() {
      return {};
    },
    innehall(d, v, h) {
      return {
        exempel: {
          rubrik: 'Ett pussel med en bit som saknas',
          text: [
            'Du ser en pusselbit som saknas mitt i himlen på bilden.',
            `Du letar inte efter "en blå bit" – du tittar på ${h.b('kanterna runt hålet')}.`,
            'I MEK är meningen runt luckan kanterna. De avgör vilken bit som passar.',
          ],
        },
        steg: [
          {
            rubrik: 'Läs hela meningen först',
            text: ['Läs hela meningen innan du tittar på alternativen.', `Fråga dig: ${h.m('vad borde stå här')}? Gissa gärna ett eget ord först.`],
          },
          {
            rubrik: 'Leta efter signalorden',
            text: [`Ord som ${h.b('men')}, ${h.b('trots att')}, ${h.b('därför')} och ${h.b('eftersom')} styr luckan.`, 'Men och trots att kräver en motsats. Därför och eftersom kräver en följd eller orsak.'],
          },
          {
            testa: {
              fraga: 'Trots att laget tränade hårt blev säsongen ___. Vilket passar: lyckad eller misslyckad?',
              svar: 'misslyckad',
              forklaring: ['Trots att kräver ett oväntat resultat.', 'Hård träning och en lyckad säsong vore väntat.'],
            },
          },
          {
            rubrik: 'Sambandsord: vad gör meningen?',
            text: ['Lägger den till något (dessutom), drar den en slutsats (därför) eller säger den emot (ändå)?', 'Välj det sambandsord som gör just det.'],
          },
          {
            rubrik: 'Flera luckor: prova en i taget',
            text: [`Börja med den lucka du är ${h.b('säkrast')} på och stryk alternativ som inte passar där.`, 'Kontrollera sedan att hela meningen hänger ihop med de ord som är kvar.'],
          },
          {
            rubrik: 'Nyanser: läs ordet i sammanhanget',
            text: ['När alternativen liknar varandra avgör sammanhanget.', 'Testa varje ord i meningen och lyssna efter det som låter som svenska.'],
          },
        ],
        regel: ['Läs hela meningen och gissa ett eget ord.', 'Låt signalorden avgöra: motsats, följd eller tillägg.', 'Flera luckor: börja med den säkraste.'],
        fallor: [
          {
            rubrik: 'Ordet passar i luckan men inte i meningen',
            text: ['Ett alternativ kan låta rätt direkt runt luckan men krocka med slutet av meningen.', 'Läs alltid hela meningen med ditt val insatt.'],
          },
          {
            rubrik: 'Missad negation',
            text: ['Ord som inte, knappast och långt ifrån vänder på betydelsen.', 'Kontrollera att ditt val fungerar med negationen.'],
          },
          {
            rubrik: 'Två luckor, en rätt',
            text: ['Ett alternativ kan ha rätt ord i den ena luckan men fel i den andra.', 'Båda luckorna måste passa.'],
          },
        ],
        testa: [
          {
            fraga: 'Han är inte rik, ___ han klarar sig bra. Vilket passar: men eller utan?',
            svar: 'men',
            forklaring: ['Utan används för att ersätta ett nekat led: "inte rik utan fattig".', 'Här är båda leden sanna, så det ska vara men.'],
          },
          {
            fraga: 'Ju mer man läser, ___ ord lär man sig. Vilket passar: desto fler eller så fler?',
            svar: 'desto fler',
            forklaring: ['Ju hör ihop med desto.', 'Ju mer …, desto fler …'],
          },
          {
            fraga: 'Resultatet var långt ifrån ___: det var faktiskt mycket svagt. Vilket passar: lysande eller medelmåttigt?',
            svar: 'lysande',
            forklaring: ['Långt ifrån X betyder inte alls X.', 'Ett mycket svagt resultat är långt ifrån lysande.'],
          },
        ],
      };
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
