/*
 * Tester för "Fel → förstå → gör om" (js/omtag.js).
 * Överenskomna regler är hårdkodade här, inte lästa från modulen.
 */
'use strict';
const KONTROLL_EFTER = 10;
const utanHtml = (s) => String(s).replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&amp;/g, '&');
const tal = (s) => (String(s).replace(/<[^>]+>/g, ' ').replace(/(\d)[\s ](?=\d{3}\b)/g, '$1').match(/\d+(?:,\d+)?/g) || []);

function testaOmtag(HP, korningar = 6) {
  const fel = [];
  const O = HP.omtag;
  const f = (m) => fel.push(m);
  const rng = HP.createRng(31);
  const sammaTal = {};
  const korn = {};

  for (const t of HP.templates) {
    for (const niva of t.nivaer) {
      for (let i = 0; i < korningar; i++) {
        const task = HP.generateTask(t, { niva, seed: 1000 + i * 97 + niva });
        const id = `${t.id} nivå ${niva}`;

        // 1. Tvillingen: samma mall och nivå, annat innehåll.
        let tv;
        try {
          tv = O.tvilling(task, { rng });
        } catch (e) {
          f(`${id}: ingen liknande uppgift (${e.message})`);
          continue;
        }
        if (tv.mall !== task.mall) f(`${id}: liknande uppgift kommer från ${tv.mall}`);
        if (O.textNyckel(tv) === O.textNyckel(task)) f(`${id}: liknande uppgift har samma innehåll`);
        if (t.verbal) {
          if (tv.params.id === task.params.id) f(`${id}: liknande verbal uppgift är samma ord/fråga`);
          const samma = HP.templates.find((x) => x.id === tv.mall);
          if (!samma.nivaer.includes(tv.niva)) f(`${id}: ogiltig nivå på liknande uppgift`);
        } else if (tv.niva !== task.niva) f(`${id}: liknande uppgift har nivå ${tv.niva}`);

        // 2. Lättare variant: samma mall, nivå −1 om den finns.
        const la = O.lattare(task, { rng });
        const vantad = t.nivaer.filter((n) => n <= niva - 1);
        const vantadNiva = vantad.length ? Math.max(...vantad) : Math.min(...t.nivaer);
        if (la.mall !== task.mall) f(`${id}: lättare uppgift från fel mall`);
        if (!t.verbal && la.niva !== vantadNiva) f(`${id}: lättare uppgift har nivå ${la.niva}, väntat ${vantadNiva}`);

        // 3. "Så här löser du": 2–4 steg ur just den här uppgiftens lösning.
        const fel1 = task.alternativ.findIndex((_, j) => j !== task.rattIndex);
        const s = O.saHarLoser(task, fel1);
        if (s.steg.length < Math.min(2, task.losning.length) || s.steg.length > 4) f(`${id}: ${s.steg.length} steg (ska vara 2–4)`);
        for (const st of s.steg) if (!task.losning.includes(st)) f(`${id}: ett steg finns inte i uppgiftens lösning`);
        if (JSON.stringify(O.saHarLoser(HP.generateTask(t, { niva, seed: task.seed }), fel1)) !== JSON.stringify(s)) f(`${id}: stegen är inte samma för samma uppgift`);
        if (!s.misstag || !s.misstag.startsWith(`Du valde ${"ABCDE"[fel1]}`)) f(`${id}: misstagsraden nämner inte det valda alternativet`);
        if (O.saHarLoser(task, task.rattIndex).misstag !== null) f(`${id}: misstagsrad trots rätt svar`);

        if (!t.verbal) {
          // Uppgiftens egna siffror: stegen innehåller tal ur uppgiften, och svaret räknas om
          // (för XYZ/DTK: rätt alternativ – kontrollerat av den oberoende kontrollen – står i stegen).
          const stegtal = tal(s.steg.join(' '));
          if (['XYZ', 'DTK'].includes(task.delprov)) {
            const svar = utanHtml(task.alternativ[task.rattIndex].html).replace(/\s/g, '');
            const iLosning = utanHtml(task.losning.join(' ')).replace(/\s/g, '').includes(svar);
            if (iLosning && !utanHtml(s.steg.join(' ')).replace(/\s/g, '').includes(svar)) f(`${id}: stegen tappar bort svaret ${svar}`);
          }
          // Tvillingens steg bygger på tvillingens tal, inte originalets.
          const tvS = O.saHarLoser(tv, tv.alternativ.findIndex((_, j) => j !== tv.rattIndex));
          // Uppgifter utan egna tal (t.ex. NOG-logik, där bara markörerna (1) och (2) är siffror)
          // jämförs på hela texten: tvillingen ska ha andra namn och villkor.
          const innehall = (steg) => {
            const t2 = tal(steg.join(' '));
            return t2.every((x) => x === '1' || x === '2') ? utanHtml(steg.join(' ')) : t2.join();
          };
          if (innehall(tvS.steg) === innehall(s.steg)) sammaTal[t.id] = (sammaTal[t.id] || 0) + 1;
          korn[t.id] = (korn[t.id] || 0) + 1;
        }
      }
    }
  }

  // Tvillingens steg ska bygga på tvillingens egna tal (det får hända enstaka gånger att talen råkar bli samma).
  for (const [id, n] of Object.entries(sammaTal)) if (n > korn[id] / 2) f(`${id}: tvillingens steg har ofta samma tal som originalets (${n} av ${korn[id]})`);

  // 4. Misstagsrader för NOG och KVA beskriver rätt svar (hårdkodat).
  const NOG = { A: '(1) räcker redan själv', B: '(2) räcker redan själv', C: 'både (1) och (2)', D: 'var för sig', E: 'inte ens' };
  const KVA = { A: 'I är större', B: 'II är större', C: 'lika stora', D: 'beror på' };
  for (const [delprov, beskr] of [['NOG', NOG], ['KVA', KVA]]) {
    const t = HP.templates.find((x) => x.delprov === delprov);
    for (let i = 0; i < 40; i++) {
      const task = HP.generateTask(t, { niva: t.nivaer[0], seed: 500 + i });
      for (let j = 0; j < task.alternativ.length; j++) {
        if (j === task.rattIndex) continue;
        const rad = O.saHarLoser(task, j).misstag;
        if (!rad.includes(beskr[task.rattKey])) f(`${delprov}: misstagsraden "${rad}" beskriver inte rätt svar ${task.rattKey}`);
      }
    }
  }

  // 5. Kontroll efter ca 10 uppgifter.
  const task = HP.generateTask(HP.templates[0], { niva: HP.templates[0].nivaer[0], seed: 1 });
  let lista = O.planeraKontroll([], task, 7);
  if (lista.length !== 1 || lista[0].efter !== 7 + KONTROLL_EFTER) f('kontrollen planeras inte 10 uppgifter fram');
  lista = O.planeraKontroll(lista, task, 9);
  if (lista.length !== 1) f('samma uppgiftstyp planeras två gånger');
  if (O.nastaKontroll(lista, 18).kontroll) f('kontrollen kommer för tidigt');
  const k = O.nastaKontroll(lista, 19);
  if (!k.kontroll || k.kontroll.mall !== task.mall || k.lista.length !== 0) f('kontrollen kommer inte i tid eller tas inte bort');

  // 6. Verbalt: med många sedda ord/frågor blir det ändå aldrig samma uppgift.
  for (const t of HP.templates.filter((x) => x.verbal)) {
    const task = HP.generateTask(t, { niva: t.nivaer[0], seed: 3 });
    const sett = new Set();
    for (let i = 0; i < 15; i++) {
      const tv = O.tvilling(task, { rng, sett });
      if (tv.params.id === task.params.id) f(`${t.id}: liknande uppgift blev samma som originalet`);
      sett.add(tv.params.id);
    }
  }
  return [...new Set(fel)];
}

module.exports = { testaOmtag };
