/*
 * Fel → förstå → gör om.
 *
 *  - saHarLoser(task, vald): kort genomgång i 2–4 steg med uppgiftens egna
 *    siffror (ur lösningen) och en rad om just det misstag svaret motsvarar.
 *  - tvilling(task): "Liknande uppgift" – samma mall och nivå, nytt innehåll.
 *    För verbala delprov aldrig samma ord eller fråga igen.
 *  - lattare(task): samma mall, en nivå lättare (om det finns).
 *  - planeraKontroll / nastaKontroll: uppgiftstypen kommer tillbaka som
 *    kontroll efter ett antal uppgifter.
 * Rena funktioner – gränssnittet (js/app.js) håller tillståndet.
 */
(function (root) {
  'use strict';
  const HP = (root.HP = root.HP || {});

  const REGLER = { kontrollEfter: 10, minSteg: 2, maxSteg: 4 };
  const B = ['A', 'B', 'C', 'D', 'E'];

  // Vad rätt svar betyder – används när alternativen saknar egen felförklaring.
  const NOG_RATT = {
    A: '(1) räcker redan själv, men inte (2)',
    B: '(2) räcker redan själv, men inte (1)',
    C: 'det krävs både (1) och (2) – ingen av dem räcker ensam',
    D: 'både (1) och (2) räcker var för sig',
    E: 'inte ens (1) och (2) tillsammans räcker',
  };
  const KVA_RATT = {
    A: 'I är större för alla tillåtna värden',
    B: 'II är större för alla tillåtna värden',
    C: 'I och II är lika stora för alla tillåtna värden',
    D: 'svaret beror på vilket tillåtet värde man väljer',
  };

  const utanHtml = (s) => String(s).replace(/<[^>]+>/g, '');

  /** Texten som avgör om två uppgifter är "samma". */
  const textNyckel = (t) => [t.fraga, t.info, t.kvantitetI, t.kvantitetII, t.pastaende1, t.pastaende2, t.diagram, t.figur, t.lasText].join('|');

  /** "Så här löser du": steg ur lösningen och en rad om det valda misstaget. */
  function saHarLoser(task, vald) {
    const tmpl = HP.getTemplate(task.mall);
    const l = task.losning || [];
    let steg;
    if (tmpl && tmpl.verbal) steg = l.slice(0, 2); // betydelse/förklaring + exempel/belägg
    else if (l.length <= REGLER.maxSteg) steg = l.slice();
    else steg = [...l.slice(0, REGLER.maxSteg - 1), l[l.length - 1]];

    let misstag = null;
    if (vald != null && vald !== task.rattIndex) {
      const v = B[vald];
      const r = task.rattKey;
      const egen = task.alternativ[vald] && task.alternativ[vald].misstag;
      if (task.delprov === 'NOG') misstag = `Du valde ${v} – men ${NOG_RATT[r]}.`;
      else if (task.delprov === 'KVA') misstag = `Du valde ${v} – men ${KVA_RATT[r]}.`;
      else if (egen) misstag = `Du valde ${v}: ${utanHtml(egen).replace(/^./, (c) => c.toLowerCase())}`;
      else misstag = `Du valde ${v}, men rätt svar är ${r}.`;
    }
    return { kannaIgen: task.kannaIgen ? task.kannaIgen.text : null, snabbvag: task.snabbvag ? task.snabbvag.steg : null, steg, misstag };
  }

  /** "Känn igen typen" och "Snabbväg (HP)" – visas före den fullständiga uträkningen. */
  function fore(task) {
    let h = '';
    if (task.kannaIgen) h += `<div class="kanna-igen"><h4>Känn igen typen</h4><p>${task.kannaIgen.text}</p></div>`;
    if (task.snabbvag) h += `<div class="snabbvag"><h4>Snabbväg (HP)</h4><ol>${task.snabbvag.steg.map((x) => `<li>${x}</li>`).join('')}</ol></div>`;
    if (task.snabbvag) h += '<h4 class="full-rubrik">Fullständig uträkning</h4>';
    return h;
  }

  /** Hela lösningen som HTML: känn igen typen, snabbväg och sedan den fullständiga uträkningen. */
  function losningHtml(task, stegLista = task.losning, klass = 'losning') {
    return `${fore(task)}<ol class="${klass}">${stegLista.map((x) => `<li>${x}</li>`).join('')}</ol>`;
  }

  /** Närmaste tillåtna nivå för mallen, högst "mal". */
  function nivaFor(tmpl, mal) {
    const lagre = tmpl.nivaer.filter((n) => n <= mal);
    return lagre.length ? Math.max(...lagre) : Math.min(...tmpl.nivaer);
  }

  /**
   * En uppgift ur samma mall med annat innehåll.
   * opt.niva: önskad nivå (standard: samma). opt.sett: id:n (ord/frågor) som inte får återkomma.
   */
  function tvilling(task, opt = {}) {
    const tmpl = HP.getTemplate(task.mall);
    const niva = nivaFor(tmpl, opt.niva ?? task.niva);
    const rng = opt.rng || HP.createRng();
    const sett = opt.sett || new Set();
    const nyckel = textNyckel(task);
    let basta = null;
    for (let i = 0; i < 80; i++) {
      const t = HP.generateTask(tmpl, { niva, seed: rng.int(0, 4294967295) });
      if (textNyckel(t) === nyckel) continue;
      if (tmpl.verbal) {
        const id = t.params && t.params.id;
        if (id === (task.params && task.params.id)) continue;
        basta = basta || t;
        if (sett.has(id)) continue;
      }
      return t;
    }
    if (basta) return basta; // alla andra redan sedda – ändå aldrig samma som originalet
    // Verbalt: finns ingen annan fråga av typen på nivån tas närmaste nivå (aldrig samma uppgift).
    if (tmpl.verbal && !opt.annanNiva) {
      const ovriga = tmpl.nivaer.filter((n) => n !== niva).sort((a, b) => Math.abs(a - niva) - Math.abs(b - niva));
      for (const n of ovriga) {
        try {
          return tvilling(task, { ...opt, niva: n, annanNiva: true });
        } catch (e) {
          /* prova nästa nivå */
        }
      }
    }
    throw new Error(`Hittade ingen liknande uppgift för ${task.mall}`);
  }

  /** En nivå lättare (eller samma nivå om mallen saknar lättare). */
  function lattare(task, opt = {}) {
    return tvilling(task, { ...opt, niva: task.niva - 1 });
  }

  /** Lägger till en kontroll av uppgiftstypen efter REGLER.kontrollEfter uppgifter. */
  function planeraKontroll(lista, task, antalNu) {
    const utan = lista.filter((k) => k.mall !== task.mall);
    return [...utan, { mall: task.mall, niva: task.niva, efter: antalNu + REGLER.kontrollEfter }];
  }

  /** Kontrollen som är på tur (eller null) och listan utan den. */
  function nastaKontroll(lista, antalNu) {
    const i = lista.findIndex((k) => antalNu >= k.efter);
    if (i < 0) return { kontroll: null, lista };
    return { kontroll: lista[i], lista: lista.filter((_, j) => j !== i) };
  }

  HP.omtag = { REGLER, NOG_RATT, KVA_RATT, saHarLoser, fore, losningHtml, tvilling, lattare, planeraKontroll, nastaKontroll, textNyckel, nivaFor };
})(typeof globalThis !== 'undefined' ? globalThis : this);
