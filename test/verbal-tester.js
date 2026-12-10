/*
 * Tester för verbala delprov: datanivå (ordbank), uppgiftsnivå (genererade
 * uppgifter), ordkort och blindtest. Används av run-tests.js.
 */
'use strict';
const path = require('path');
const blind = require('./blindtest/blindtest.js');

const ANTAL_ALT = { ORD: 5, MEK: 4, 'LÄS': 4, ELF: 4 };
const MIN_ORD = 500;

const avHtml = (s) => String(s).replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&amp;/g, '&');
const norm = (s) => s.toLowerCase().replace(/\s+/g, ' ').trim();

/** Kontroll av en genererad verbal uppgift mot källdatan. */
function checkVerbalTask(HP, t, task) {
  const errs = [];
  const alt = task.alternativ;
  if (alt.length !== ANTAL_ALT[t.delprov]) errs.push(`${alt.length} alternativ i stället för ${ANTAL_ALT[t.delprov]}`);
  alt.forEach((a, i) => {
    if (i === task.rattIndex) {
      if (a.misstag) errs.push('rätt alternativ har en felförklaring');
    } else if (!a.misstag || !String(a.misstag).trim()) errs.push(`fel alternativ "${avHtml(a.html)}" saknar förklaring`);
  });
  if (new Set(alt.map((a) => norm(avHtml(a.html)))).size !== alt.length) errs.push('dubbletter bland alternativen (text)');
  if (t.delprov === 'ORD') {
    const p = HP.ordbank.hamta(task.params && task.params.id);
    if (!p) errs.push('uppgiften pekar inte på något ord i ordbanken');
    else {
      if (avHtml(alt[task.rattIndex].html) !== p.ratt) errs.push(`facit "${avHtml(alt[task.rattIndex].html)}" är inte ordbankens "${p.ratt}"`);
      if (!avHtml(task.fraga).includes(p.ord)) errs.push('frågan visar inte ordet');
      if (p.typ !== t.id.replace('ord-', '')) errs.push(`ordet ${p.id} har typ ${p.typ} men kom från ${t.id}`);
      const texter = avHtml(task.losning.join(' '));
      if (!texter.includes(p.betydelse) || !texter.includes(p.exempel)) errs.push('lösningen saknar betydelse eller exempelmening');
      for (const d of p.distraktorer) if (!texter.includes(d.text)) errs.push(`lösningen förklarar inte "${d.text}"`);
    }
  }
  if (t.delprov === 'MEK') {
    const p = HP.mekbank.hamta(task.params && task.params.id);
    if (!p) errs.push('uppgiften pekar inte på någon post i MEK-banken');
    else {
      if (`mek-${p.typ}` !== t.id) errs.push(`posten ${p.id} är av typen ${p.typ} men kom från ${t.id}`);
      if (avHtml(alt[task.rattIndex].html) !== HP.mekbank.altText(p.ratt)) errs.push('facit är inte bankens rätta ord');
      const luckor = (task.fraga.match(/class="mek-lucka"/g) || []).length;
      if (luckor !== p.luckor) errs.push(`frågan visar ${luckor} luckor, posten har ${p.luckor}`);
      const losning = avHtml(task.losning.join(' '));
      for (const o of p.ratt) if (!losning.includes(o)) errs.push(`den ifyllda meningen saknar "${o}"`);
      if (!losning.includes(p.forklaring)) errs.push('lösningen saknar förklaringen');
      for (const f of p.fel) if (!losning.includes(HP.mekbank.altText(f.ord))) errs.push(`lösningen förklarar inte "${HP.mekbank.altText(f.ord)}"`);
    }
  }
  if (t.delprov === 'LÄS' || t.delprov === 'ELF') {
    const bank = t.delprov === 'LÄS' ? HP.lasbank : HP.elfbank;
    const q = bank.hamtaFraga(task.params && task.params.id);
    if (!q) errs.push('uppgiften pekar inte på någon fråga i textbanken');
    else {
      const text = bank.hamtaText(q.textId);
      if (`${bank.prefix}-${q.typ}` !== t.id) errs.push(`frågan ${q.id} är av typen ${q.typ} men kom från ${t.id}`);
      if (task.params.text !== text.id) errs.push('uppgiften pekar på fel text');
      if (task.lasText !== bank.textHtml(text)) errs.push('uppgiften visar inte rätt text');
      if (t.delprov === 'ELF') for (const [en, sv] of text.ordlista) if (!avHtml(task.losning.join(' ')).includes(`${en} – ${sv}`)) errs.push(`lösningen saknar ordlistans "${en}"`);
      if (avHtml(alt[task.rattIndex].html) !== q.ratt) errs.push(`facit "${avHtml(alt[task.rattIndex].html)}" är inte textbankens "${q.ratt}"`);
      const losning = avHtml(task.losning.join(' '));
      if (!losning.includes(q.belagg)) errs.push('lösningen citerar inte belägget i texten');
      if (!losning.includes(q.forklaring)) errs.push('lösningen saknar förklaringen');
      for (const f of q.fel) if (!losning.includes(f.text)) errs.push(`lösningen förklarar inte "${f.text}"`);
    }
  }
  return errs;
}

/** Datanivå: MEK-banken. */
const MIN_MEK = 60;
function testaMekbank(HP) {
  const fel = [];
  const M = HP.mekbank;
  if (M.lista.length < MIN_MEK) fel.push(`MEK-banken har ${M.lista.length} uppgifter (minst ${MIN_MEK})`);
  for (const typ of Object.keys(M.TYPER)) {
    const n = M.lista.filter((p) => p.typ === typ).length;
    if (n < 10) fel.push(`bara ${n} MEK-uppgifter av typen ${typ}`);
    for (const s of [1, 2, 3]) if (!M.lista.some((p) => p.typ === typ && p.svarighet === s)) fel.push(`inga MEK-uppgifter av typen ${typ} på nivå ${s}`);
  }
  if (!M.lista.some((p) => p.luckor >= 2)) fel.push('inga MEK-uppgifter med flera luckor');
  const ids = new Set();
  const texter = new Set();
  for (const p of M.lista) {
    const f = (m) => fel.push(`${p.id}: ${m}`);
    if (ids.has(p.id)) f('dubblett-id');
    ids.add(p.id);
    if (texter.has(p.text)) f('samma text som en annan uppgift');
    texter.add(p.text);
    if (!M.TYPER[p.typ]) f(`okänd typ ${p.typ}`);
    if (![1, 2, 3].includes(p.svarighet)) f(`svårighet ${p.svarighet}`);
    if (p.luckor < 1 || p.luckor > 3) f(`${p.luckor} luckor (ska vara 1–3)`);
    if (p.typ === 'flera' && p.luckor < 2) f('typen flera luckor har bara en lucka');
    if (p.ratt.length !== p.luckor) f(`rätt svar har ${p.ratt.length} ord men texten ${p.luckor} luckor`);
    if (p.fel.length !== 3) f(`${p.fel.length} felaktiga alternativ (ska vara 3)`);
    for (const x of p.fel) {
      if (x.ord.length !== p.luckor) f(`alternativet "${M.altText(x.ord)}" har fel antal ord`);
      if (!x.forklaring || !x.forklaring.trim()) f(`alternativet "${M.altText(x.ord)}" saknar förklaring`);
    }
    const alla = [p.ratt, ...p.fel.map((x) => x.ord)].map((o) => norm(M.altText(o)));
    if (new Set(alla).size !== alla.length) f('dubbletter bland alternativen');
    if (!p.forklaring || !p.forklaring.trim()) f('saknar förklaring till rätt svar');
    if (p.osaker && !p.not) f('osäker men saknar notering');
  }
  return fel;
}

/** Datanivå: textbanken för LÄS. */
const MIN_TEXTER = 30;
// Mål: 80 frågor och 15 per typ (huvudbudskap, slutsats). 11 frågor som gick att lösa
// utan texten togs bort; gränserna står på nuvarande nivå tills banken fylls på.
const MIN_FRAGOR = 80;
const MIN_PER_TYP = { huvudbudskap: 15, slutsats: 15 };
const AMNEN = ['samhälle', 'historia', 'naturvetenskap', 'ekonomi', 'psykologi', 'kultur'];
function testaLasbank(HP) {
  return testaTextbank(HP, HP.lasbank, { minTexter: MIN_TEXTER, minFragor: MIN_FRAGOR, minPerTyp: MIN_PER_TYP });
}

/** ELF: korta texter (en fråga), lucktexter och längre texter; svenska förklaringar och ordlista. */
function testaElfbank(HP) {
  const fel = testaTextbank(HP, HP.elfbank, { minTexter: 15, minFragor: 30, minPerTyp: { huvudbudskap: 8, slutsats: 8, lucka: 6 }, elf: true });
  const L = HP.elfbank;
  const korta = L.texter.filter((t) => t.fragor.length === 1).length;
  const luck = L.texter.filter((t) => t.fragor.some((q) => q.typ === 'lucka')).length;
  const langa = L.texter.filter((t) => t.fragor.length >= 2 && !t.fragor.some((q) => q.typ === 'lucka')).length;
  if (korta < 3) fel.push(`bara ${korta} korta ELF-texter med en fråga (minst 3)`);
  if (luck < 2) fel.push(`bara ${luck} lucktexter (minst 2)`);
  if (langa < 5) fel.push(`bara ${langa} längre ELF-texter (minst 5)`);
  // "Prova en liknande" kräver minst två frågor av varje typ.
  for (const typ of Object.keys(L.TYPER)) if (L.fragor.filter((q) => q.typ === typ).length < 2) fel.push(`färre än två ELF-frågor av typen ${typ}`);
  return fel;
}

const SVENSKA = /[åäö]|\b(och|att|det|inte|som|är|med|för|på|ingen|texten|säger|nämns|ger|en|ett)\b/i;
const ENGELSKA = /\b(the|which|what|why|of|text|to|is)\b/i;

function testaTextbank(HP, L, regler) {
  const fel = [];
  const MIN_TEXTER = regler.minTexter, MIN_FRAGOR = regler.minFragor, MIN_PER_TYP = regler.minPerTyp;
  if (L.texter.length < MIN_TEXTER) fel.push(`textbanken har ${L.texter.length} texter (minst ${MIN_TEXTER})`);
  if (L.fragor.length < MIN_FRAGOR) fel.push(`textbanken har ${L.fragor.length} frågor (minst ${MIN_FRAGOR})`);
  for (const [typ, min] of Object.entries(MIN_PER_TYP)) { const n = L.fragor.filter((q) => q.typ === typ).length; if (n < min) fel.push(`${n} frågor av typen ${typ} (minst ${min})`); }
  // Extrasektionen (riktiga texter) är liten – där krävs ingen täckning av alla ämnen, typer och nivåer.
  if (!regler.extra) {
    for (const a of AMNEN) if (!L.texter.some((t) => t.amne === a)) fel.push(`inga texter om ${a}`);
    for (const typ of Object.keys(L.TYPER)) if (!L.fragor.some((q) => q.typ === typ)) fel.push(`inga frågor av typen ${typ}`);
    for (const n of [1, 2, 3]) if (!L.texter.some((t) => t.svarighet === n)) fel.push(`inga texter på nivå ${n}`);
  }
  const ids = new Set();
  for (const t of L.texter) {
    const f = (m) => fel.push(`${t.id}: ${m}`);
    if (ids.has(t.id)) f('dubblett');
    ids.add(t.id);
    if (!AMNEN.includes(t.amne)) f(`okänt ämne ${t.amne}`);
    if (![1, 2, 3].includes(t.svarighet)) f(`svårighet ${t.svarighet}`);
    if (regler.elf) {
      // ELF: korta texter med en fråga (80–300 ord), lucktexter (150–600 ord), längre texter (220–900 ord).
      const lucktext = t.fragor.some((q) => q.typ === 'lucka');
      const [min, max] = t.fragor.length === 1 ? [80, 300] : lucktext ? [150, 600] : [220, 900];
      if (t.antalOrd < min || t.antalOrd > max) f(`${t.antalOrd} ord (ska vara ${min}–${max})`);
      if (t.fragor.length > 4) f(`${t.fragor.length} frågor (högst 4)`);
      if (t.ordlista.length < 3) f(`ordlistan har ${t.ordlista.length} ord (minst 3)`);
      for (const [en, sv] of t.ordlista) if (!(t.titel + ' ' + t.stycken.join(' ')).toLowerCase().includes(en.toLowerCase().split(' ')[0])) f(`ordlistans "${en}" finns inte i texten`);
      for (const [en, sv] of t.ordlista) if (!sv || !sv.trim()) f(`"${en}" saknar översättning`);
    } else {
      if (t.antalOrd < 300 || t.antalOrd > 900) f(`${t.antalOrd} ord (ska vara 300–900)`);
      if (t.fragor.length < 2 || t.fragor.length > 4) f(`${t.fragor.length} frågor (ska vara 2–4)`);
    }
    if (new Set(t.fragor.map((q) => norm(q.fraga))).size !== t.fragor.length) f('två frågor har samma lydelse');
    for (const q of t.fragor) {
      const g = (m) => fel.push(`${q.id}: ${m}`);
      if (!L.TYPER[q.typ]) g(`okänd frågetyp ${q.typ}`);
      const alla = [q.ratt, ...q.fel.map((x) => x.text)];
      if (q.fel.length !== 3) g(`${q.fel.length} felaktiga alternativ (ska vara 3)`);
      if (new Set(alla.map(norm)).size !== alla.length) g('dubbletter bland alternativen');
      for (const x of q.fel) if (!x.forklaring || !x.forklaring.trim()) g(`alternativet "${x.text}" saknar förklaring`);
      if (!q.forklaring || !q.forklaring.trim()) g('saknar förklaring till rätt svar');
      if (!q.belagg || !t.stycken.some((s) => s.includes(q.belagg))) g('belägget finns inte ordagrant i texten');
      // Svaret får inte stå i frågan: belägget citeras inte i frågan och rätt svar är inte ett ordagrant citat ur frågan.
      if (q.belagg && norm(q.fraga).includes(norm(q.belagg))) g('frågan innehåller belägget');
      // Rätt svar ska inte sticka ut genom längden (vanlig ledtråd utan att läsa texten).
      const langd = q.fel.map((x) => x.text.length);
      if (q.ratt.length > 1.6 * Math.max(...langd)) g('rätt svar är mycket längre än alla felaktiga alternativ');
      if (regler.elf) {
        if (!ENGELSKA.test(q.fraga) || /[åäö]/i.test(q.fraga)) g('frågan är inte på engelska');
        if (/[åäö]/i.test([q.ratt, ...q.fel.map((x) => x.text)].join(' '))) g('alternativen är inte på engelska');
        if (!SVENSKA.test(q.forklaring)) g('förklaringen är inte på svenska');
        for (const x of q.fel) if (!SVENSKA.test(x.forklaring)) g(`förklaringen till "${x.text}" är inte på svenska`);
        if (q.typ === 'lucka') {
          const nr = (/\((\d)\)/.exec(q.fraga) || [])[1];
          if (!nr || !t.stycken.join(' ').includes(`[${nr}]`)) g('luckan i frågan finns inte i texten');
          else if (!q.belagg.includes(`[${nr}]`)) g('belägget visar inte luckan');
        }
      }
    }
  }
  return fel;
}

/** Datanivå: varje post i ordbanken. */
function testaOrdbank(HP) {
  const fel = [];
  const lista = HP.ordbank.lista;
  if (lista.length < MIN_ORD) fel.push(`ordbanken har ${lista.length} ord (minst ${MIN_ORD})`);
  const sett = new Set();
  const TYPER = ['framande', 'svenska', 'fack', 'uttryck'];
  for (const p of lista) {
    const f = (m) => fel.push(`${p.id}: ${m}`);
    if (sett.has(norm(p.ord))) f('dubblett i ordbanken');
    sett.add(norm(p.ord));
    if (!TYPER.includes(p.typ)) f(`okänd typ ${p.typ}`);
    if (![1, 2, 3].includes(p.svarighet)) f(`svårighet ${p.svarighet} (ska vara 1–3)`);
    if (!HP.ordbank.ORDKLASS[p.ordklass]) f(`okänd ordklass ${p.ordklass}`);
    for (const [namn, v] of [['rätt svar', p.ratt], ['betydelse', p.betydelse], ['exempel', p.exempel]]) if (!v || !String(v).trim()) f(`${namn} saknas`);
    if (p.distraktorer.length !== 4) f(`${p.distraktorer.length} distraktorer (ska vara 4)`);
    const texter = [p.ratt, ...p.distraktorer.map((d) => d.text)].map(norm);
    if (new Set(texter).size !== texter.length) f('dubbletter bland alternativen');
    if (texter.slice(1).includes(norm(p.ord))) f('ordet självt är ett alternativ');
    if (norm(p.ratt) === norm(p.ord)) f('rätt svar är ordet självt');
    // Ett alternativ får inte bygga på själva ordet (t.ex. "preliminärt avgjord" till preliminär).
    // Böjningsform av ordet = högst två extra bokstäver i första ordet (rapphöna är ett annat ord och tillåts).
    if (!p.ord.includes(' ')) for (const t of texter.slice(1)) { const forsta = t.split(' ')[0]; if (forsta.startsWith(norm(p.ord)) && forsta.length - p.ord.length <= 2) f(`alternativet "${t}" är en böjning av själva ordet`); }
    for (const d of p.distraktorer) if (!d.forklaring || !d.forklaring.trim()) f(`distraktorn "${d.text}" saknar förklaring`);
    // Exempelmeningen ska innehålla ordet (någon böjningsform: de tre första bokstäverna i något ord).
    const delar = p.ord.toLowerCase().split(/\s+/).filter((w) => w.length >= 3);
    const ex = p.exempel.toLowerCase();
    if (!delar.some((w) => ex.includes(w.slice(0, 3)))) f('exempelmeningen innehåller inte ordet');
    if (!/[.!?]$/.test(p.exempel.trim())) f('exempelmeningen slutar inte med punkt');
    if (p.osaker && !p.not) f('osäker men saknar notering');
  }
  // Varje typ och nivå ska finnas, så att alla mallar kan ge uppgifter på alla nivåer.
  for (const typ of TYPER) for (const s of [1, 2, 3]) if (!lista.some((p) => p.typ === typ && p.svarighet === s)) fel.push(`inga ord av typ ${typ} på nivå ${s}`);
  return fel;
}

/** Bokstavsspridning: varje bokstav minst 10 % av körningarna. */
function testaSpridning(id, letters, n) {
  const lag = Object.keys(letters).filter((k) => letters[k] < 0.1 * n);
  return lag.length ? [`${id}: för ovanliga svar ${lag.join(', ')} (fördelning ${JSON.stringify(letters)})`] : [];
}

/** Ordkort: lådregler och att svaga ord kommer oftare. Överenskomna värden är hårdkodade. */
function testaOrdkort(HP) {
  const fel = [];
  const k = HP.ordkort;
  const ord = HP.ordbank.lista.slice(0, 40);
  // Lådregler
  let s = {};
  s = k.svara(s, ord[0].id, true);
  if (k.lada(s, ord[0].id) !== 2) fel.push(`nytt ord + kunde ska hamna i låda 2, blev ${k.lada(s, ord[0].id)}`);
  s = k.svara(s, ord[0].id, false);
  if (k.lada(s, ord[0].id) !== 1) fel.push('kunde inte ska flytta till låda 1');
  for (let i = 0; i < 10; i++) s = k.svara(s, ord[0].id, true);
  if (k.lada(s, ord[0].id) !== 5) fel.push(`högsta lådan ska vara 5, blev ${k.lada(s, ord[0].id)}`);
  if (s[ord[0].id].sett !== 12) fel.push('antal visningar räknas fel');
  // Svaga ord oftare: 20 ord i låda 1, 20 i låda 5
  let st = {};
  ord.forEach((p, i) => {
    st[p.id] = { lada: i < 20 ? 1 : 5, sett: 3 };
  });
  const rng = HP.createRng(4711);
  let svaga = 0;
  let senaste = null;
  const N = 4000;
  for (let i = 0; i < N; i++) {
    const p = k.valj(st, ord, rng, senaste);
    if (p.id === senaste) fel.push('samma ord två gånger i rad');
    senaste = p.id;
    if (k.lada(st, p.id) === 1) svaga++;
  }
  if (svaga / N < 0.8) fel.push(`ord i låda 1 valdes bara ${Math.round((100 * svaga) / N)} % av gångerna (väntat över 80 %)`);
  // Nya ord släpps in i begränsad takt: med 5 ord på gång ska inga nya väljas
  st = {};
  ord.slice(0, 5).forEach((p) => (st[p.id] = { lada: 1, sett: 1 }));
  for (let i = 0; i < 300; i++) {
    const p = k.valj(st, ord, rng, null);
    if (k.lada(st, p.id) === 0) {
      fel.push('ett nytt ord valdes fast 5 ord redan var på gång');
      break;
    }
  }
  // Utan något på gång ska nya ord väljas
  const forsta = k.valj({}, ord, rng, null);
  if (!forsta) fel.push('inget ord valdes från tomt tillstånd');
  return fel;
}

/** Blindtest: varje enhet ska ha ett säkert och rätt blindsvar för nuvarande version. */
function testaBlindtest(HP, delprov) {
  return blind.granska(HP, delprov).map((f) => `blindtest ${delprov} – ${f.id}: ${f.orsak}`);
}

module.exports = { ANTAL_ALT, checkVerbalTask, testaTextbank, testaLasbank, testaElfbank, testaMekbank, testaOrdbank, testaSpridning, testaOrdkort, testaBlindtest };
