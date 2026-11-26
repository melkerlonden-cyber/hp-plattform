/*
 * Genomgång: NOG-strategi – avgör A–E steg för steg.
 */
(function (root) {
  'use strict';
  const HP = root.HP;

  HP.registerGenomgang({
    id: 'nog-strategi',
    titel: 'NOG-strategi: avgör A–E',
    ingress: 'Tre frågor i rätt ordning – och du behöver aldrig räkna klart.',
    grupp: 'Strategi',
    omraden: [],
    strategi: 'NOG',
    trana: { delprov: 'NOG' },
    indata: { skillnad: 4, bo: 12, exBo: [10, 20], summa: 10, bullar: 4, bullPris: 48, ekvSumma: 10, ekvSkillnad: 4, q: 6, d1: 12, d2: 18 },
    variant: { skillnad: 5, bo: 15, exBo: [8, 30], summa: 12, bullar: 3, bullPris: 45, ekvSumma: 14, ekvSkillnad: 2, q: 10, d1: 20, d2: 30 },
    fria: [1, 2], // påståendenas nummer (1) och (2), samt "2x + 2y"
    berakna(d) {
      return {
        anna: d.bo + d.skillnad,
        exAnna: d.exBo.map((b) => b + d.skillnad),
        dubbelSumma: 2 * d.summa,
        enBulle: d.bullPris / d.bullar,
        x: (d.ekvSumma + d.ekvSkillnad) / 2,
        k1: d.d1 / d.q,
        k2: d.d2 / d.q,
        svarExempel: 'C',
        svarA: 'A',
        svarBulle: 'A',
        svarEkv: 'C',
        svarDelbar: 'D',
      };
    },
    innehall(d, v, h) {
      const ruta = `<table class="gg-tabell"><thead><tr><th>(1) ensam</th><th>(2) ensam</th><th>Svar</th></tr></thead><tbody>
        <tr><td>räcker</td><td>räcker inte</td><td><strong>A</strong></td></tr>
        <tr><td>räcker inte</td><td>räcker</td><td><strong>B</strong></td></tr>
        <tr><td>räcker</td><td>räcker</td><td><strong>D</strong></td></tr>
        <tr><td colspan="2">ingen räcker – men tillsammans</td><td><strong>C</strong></td></tr>
        <tr><td colspan="2">inte ens tillsammans</td><td><strong>E</strong></td></tr></tbody></table>`;
      return {
        exempel: {
          rubrik: 'Hur gammal är Anna?',
          text: [`(1) Anna är ${d.skillnad} år äldre än Bo.<br>(2) Bo är ${d.bo} år.`, `Frågan i NOG är inte hur gammal hon är – utan om det ${h.b('går')} att ta reda på.`],
        },
        steg: [
          {
            rubrik: 'Pröva (1) ensamt',
            text: [`Om Bo är ${d.exBo[0]} är Anna ${v.exAnna[0]}. Om Bo är ${d.exBo[1]} är Anna ${v.exAnna[1]}.`, `Två möjliga svar – (1) ${h.b('räcker inte')}.`],
          },
          {
            rubrik: 'Pröva (2) ensamt',
            text: ['(2) säger bara hur gammal Bo är. Om Anna vet vi ingenting.', `(2) ${h.b('räcker inte')}.`],
          },
          {
            rubrik: 'Pröva båda tillsammans',
            text: [`Bo är ${d.bo} och Anna är ${d.skillnad} år äldre: ${d.bo} + ${d.skillnad} = ${v.anna}.`, `Tillsammans ${h.b('räcker')} de. Svaret är ${h.b(v.svarExempel)}.`],
          },
          {
            testa: {
              fraga: '(1) räcker ensamt, men (2) räcker inte. Vilket svar?',
              svar: v.svarA,
              forklaring: ['Bara (1) räcker → A.'],
            },
          },
          {
            rubrik: 'Hela beslutsrutan',
            text: ['Svara på två frågor: räcker (1)? Räcker (2)? Läs sedan av svaret.'],
            figur: ruta,
          },
        ],
        regel: ['Pröva (1) ensamt, sedan (2) ensamt, sedan båda.', 'Räkna aldrig klart – det räcker att veta OM det går.'],
        fallor: [
          { rubrik: 'Glöm inte (2) när (1) räcker', text: ['Om (1) räcker kan svaret vara A eller D. Pröva alltid (2) också.'] },
          { rubrik: 'Samma information två gånger', text: [`"x + y = ${d.summa}" och "2x + 2y = ${v.dubbelSumma}" säger samma sak.`, 'De räcker inte tillsammans heller – svaret blir E.'] },
          { rubrik: 'Lockas inte av siffror', text: ['Ett påstående med många tal kan ändå sakna det du behöver. Fråga dig: vad saknas fortfarande?'] },
        ],
        testa: [
          {
            fraga: `Vad kostar en bulle?<br>(1) ${d.bullar} bullar kostar ${d.bullPris} kr.<br>(2) En bulle är billigare än en kopp kaffe.`,
            svar: v.svarBulle,
            forklaring: [`(1): ${d.bullPris} / ${d.bullar} = ${v.enBulle} kr – räcker.<br>(2) ger bara en jämförelse – räcker inte.`],
          },
          {
            fraga: `Vilket värde har x?<br>(1) x + y = ${d.ekvSumma}.<br>(2) x − y = ${d.ekvSkillnad}.`,
            svar: v.svarEkv,
            forklaring: ['Varje ekvation har två okända och räcker inte ensam.', `Tillsammans: lägg ihop dem så försvinner y, och x = ${v.x}.`],
          },
          {
            fraga: `n är ett positivt heltal. Är n delbart med ${d.q}?<br>(1) n är delbart med ${d.d1}.<br>(2) n är delbart med ${d.d2}.`,
            svar: v.svarDelbar,
            forklaring: [`${d.d1} = ${v.k1} · ${d.q} och ${d.d2} = ${v.k2} · ${d.q}. Båda räcker var för sig.`],
          },
        ],
      };
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
