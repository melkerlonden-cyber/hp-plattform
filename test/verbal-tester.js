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
  return errs;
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

module.exports = { ANTAL_ALT, checkVerbalTask, testaOrdbank, testaSpridning, testaOrdkort, testaBlindtest };
