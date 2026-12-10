#!/usr/bin/env node
/*
 * Kvalitetskontroll av alla uppgiftsmallar.
 *
 *   node test/run-tests.js            kör alla mallar 1000 gånger per nivå
 *   node test/run-tests.js procent    kör bara mallar vars id innehåller "procent"
 *   node test/run-tests.js -n 200     annat antal körningar
 *
 * Skripten läses in i samma ordning som i index.html (utom de som är märkta
 * data-ui), så testet kör exakt samma kod som webbläsaren.
 */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const args = process.argv.slice(2);
let RUNS = 1000;
const nIdx = args.indexOf('-n');
if (nIdx >= 0) {
  RUNS = parseInt(args[nIdx + 1], 10);
  args.splice(nIdx, 2);
}
const FILTER = args[0] || '';

// ---------- Ladda skripten från index.html ----------
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script\s+src="([^"]+)"([^>]*)><\/script>/g)]
  .filter((m) => !/data-ui/.test(m[2]))
  .map((m) => m[1]);
for (const src of scripts) require(path.join(ROOT, src));
const HP = globalThis.HP;
const checkers = require('./checkers.js');
const verbal = require('./verbal-tester.js');
const lagring = require('./lagring-tester.js');
const omtag = require('./omtag-tester.js');
const banor = require('./banor-tester.js');
const losning = require('./losning-tester.js');
const snabbvag = require('./snabbvag-kontroller.js');
const aritmetik = require('./aritmetik-kontroll.js');
const kallor = require('./kallor-tester.js');

const problems = [];

// Alla mallfiler måste vara inkluderade i index.html.
function listFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? listFiles(path.join(dir, e.name)) : [path.join(dir, e.name)]
  );
}
for (const f of [...listFiles(path.join(ROOT, 'js', 'templates')), ...listFiles(path.join(ROOT, 'js', 'genomgangar')), ...listFiles(path.join(ROOT, 'js', 'data'))]) {
  const rel = path.relative(ROOT, f).split(path.sep).join('/');
  if (!scripts.includes(rel)) problems.push(`${rel} finns inte med i index.html`);
}

// ---------- Kontroller ----------
const BAD_TEXT = /NaN|Infinity|undefined|null|\[object|function/;

function textsOf(task) {
  return [
    task.fraga,
    task.info,
    task.kvantitetI,
    task.kvantitetII,
    task.pastaende1,
    task.pastaende2,
    task.diagram,
    ...task.alternativ.map((a) => a.html),
    ...task.alternativ.map((a) => a.misstag || ''),
    ...task.losning,
    ...(task.snabbvag ? task.snabbvag.steg : []),
    task.kannaIgen ? task.kannaIgen.text : undefined,
  ].filter((t) => t !== undefined);
}

/**
 * Figurkontroll åt båda hållen:
 *  - varje tal i en figuretikett måste finnas i uppgiftstexten
 *    (figuren får inte visa värden som inte är givna, t.ex. svaret)
 *  - varje mått i frågan/infon (tal följt av cm eller °) måste finnas i figuren
 */
function checkFigure(t, task) {
  const errs = [];
  if (!task.figur) {
    if (t.omrade === 'geometri') errs.push('geometriuppgift saknar figur');
    return errs;
  }
  const svgs = (task.figur.match(/<svg/g) || []).length;
  if (!svgs || svgs !== (task.figur.match(/<\/svg>/g) || []).length) errs.push('trasig SVG');
  if (/="[^"]*(NaN|Infinity|undefined)/.test(task.figur)) errs.push('ogiltiga koordinater i figuren');

  const unesc = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  const strip = (s) => (s || '').replace(/<[^>]+>/g, ' ').replace(/ /g, '');
  const tokens = (s) => s.match(/\d+(?:,\d+)?/g) || [];
  const labels = [...task.figur.matchAll(/<text class="lbl"[^>]*>([^<]*)<\/text>/g)].map((m) => unesc(m[1]));
  const labelTokens = new Set(labels.flatMap(tokens));
  const allText = strip([task.fraga, task.info, task.kvantitetI, task.kvantitetII].join(' '));
  const textTokens = new Set(tokens(allText));

  for (const tok of labelTokens) {
    if (!textTokens.has(tok)) errs.push(`figuren visar ${tok}, som inte finns i uppgiftstexten`);
  }
  const given = strip([task.fraga, task.info].join(' '));
  for (const m of given.matchAll(/(\d+(?:,\d+)?)\s*π?\s*(?:cm|°)/g)) {
    if (!labelTokens.has(m[1])) errs.push(`texten anger ${m[0].trim()}, men det syns inte i figuren`);
  }
  return errs;
}

/**
 * DTK: diagrammets geometri och texter ska stämma med datan.
 *  - staplar: höjd i pixlar / (pixlar per enhet) = värdet; värdeetiketter = värdet
 *  - linjer: punktens y-läge ger värdet; värdena ska ligga på rutnätet (avläsbara)
 *  - cirkel: sektorns vinkel / 360° = andelen
 *  - tabell: cellens text = värdet;  karta: sträckans etikett = värdet
 *  - axlar: skalstrecken ligger på rätt höjd och har rätt text
 */
function checkDiagram(task) {
  const errs = [];
  if (task.delprov !== 'DTK') return errs;
  const specs = [].concat(task.params.diagram || []);
  if (!specs.length || !task.diagram) return ['DTK-uppgift saknar diagram'];
  const figs = task.diagram.split('<figure').slice(1);
  if (figs.length !== specs.length) errs.push(`${figs.length} diagram ritade men ${specs.length} i datan`);
  const fmtNum = (x) => HP.fmt.num(x, 2);
  const unesc = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  const parseTal = (s) => Number(s.replace(/[ \s]/g, '').replace('−', '-').replace(',', '.'));

  specs.forEach((spec, i) => {
    const f = figs[i] || '';
    const fel = (msg) => errs.push(`diagram ${i + 1} (${spec.typ}): ${msg}`);

    if (spec.typ === 'stapel' || spec.typ === 'linje') {
      const y0 = Number((f.match(/data-y0="([\d.]+)"/) || [])[1]);
      const ppu = Number((f.match(/data-ppu="([\d.e-]+)"/) || [])[1]);
      if (!(y0 > 0 && ppu > 0)) return fel('saknar axelinformation');
      const tol = 0.15 / ppu + 1e-9;
      const marker = spec.typ === 'stapel'
        ? [...f.matchAll(/<path class="dv bar s\d+" data-s="(\d+)" data-k="(\d+)" d="([^"]+)"/g)].map((m) => {
            const tal = m[3].match(/-?[\d.]+/g).map(Number);
            const ys = tal.filter((_, j) => j % 2 === 1);
            return { s: +m[1], k: +m[2], v: (y0 - Math.min(...ys)) / ppu };
          })
        : [...f.matchAll(/<circle class="dv punkt s\d+" data-s="(\d+)" data-k="(\d+)" cx="[\d.]+" cy="([\d.]+)"/g)].map((m) => ({ s: +m[1], k: +m[2], v: (y0 - Number(m[3])) / ppu }));
      const antal = spec.serier.reduce((a, s) => a + s.varden.length, 0);
      if (marker.length !== antal) fel(`${marker.length} markeringar men ${antal} värden`);
      for (const mk of marker) {
        const varde = spec.serier[mk.s].varden[mk.k];
        if (Math.abs(mk.v - varde) > tol) fel(`serie ${mk.s}, kategori ${mk.k}: ritat ${mk.v.toFixed(2)}, datan säger ${varde}`);
        if (spec.typ === 'linje' && spec.steg && Math.abs(varde / spec.steg - Math.round(varde / spec.steg)) > 1e-9) fel(`värdet ${varde} ligger inte på rutnätet och kan inte läsas av`);
      }
      for (const m of f.matchAll(/<text class="varde"[^>]*data-s="(\d+)" data-k="(\d+)">([^<]*)</g)) {
        const varde = spec.serier[+m[1]].varden[+m[2]];
        if (m[3] !== fmtNum(varde)) fel(`värdeetiketten "${m[3]}" stämmer inte med ${varde}`);
      }
      for (const m of f.matchAll(/<text class="tick" x="[\d.]+" y="([\d.]+)"[^>]*data-tick="([\d.]+)">([^<]*)</g)) {
        const v = Number(m[2]);
        if (Math.abs(Number(m[1]) - (y0 - v * ppu)) > 0.2) fel(`skalstrecket ${v} ligger på fel höjd`);
        if (m[3] !== fmtNum(v)) fel(`skalstrecket ${v} har texten "${m[3]}"`);
      }
      const kat = [...f.matchAll(/<text class="kat"[^>]*>([^<]*)</g)].map((m) => unesc(m[1]));
      if (JSON.stringify(kat) !== JSON.stringify(spec.kategorier.map(String))) fel('kategorietiketterna stämmer inte');
    } else if (spec.typ === 'cirkel') {
      const cx = Number(f.match(/data-cx="([\d.]+)"/)[1]), cy = Number(f.match(/data-cy="([\d.]+)"/)[1]);
      const total = spec.delar.reduce((a, d) => a + d.varde, 0);
      const sekt = [...f.matchAll(/<path class="dv sektor s\d+" data-k="(\d+)" d="M[\d.]+,[\d.]+ L([-\d.]+),([-\d.]+) A[\d.]+,[\d.]+ 0 (\d) 1 ([-\d.]+),([-\d.]+) Z"/g)];
      if (sekt.length !== spec.delar.length) fel(`${sekt.length} sektorer men ${spec.delar.length} delar`);
      let summa = 0;
      for (const m of sekt) {
        const a1 = Math.atan2(+m[3] - cy, +m[2] - cx), a2 = Math.atan2(+m[6] - cy, +m[5] - cx);
        let sv = a2 - a1;
        while (sv <= 1e-9) sv += 2 * Math.PI;
        if ((sv > Math.PI) !== (m[4] === '1')) fel('fel båge (large-arc) i en sektor');
        const andel = sv / (2 * Math.PI);
        summa += andel;
        const ratt = spec.delar[+m[1]].varde / total;
        if (Math.abs(andel - ratt) > 1e-4) fel(`sektor ${m[1]}: ritad andel ${andel.toFixed(4)}, datan säger ${ratt.toFixed(4)}`);
      }
      if (Math.abs(summa - 1) > 1e-3) fel('sektorerna fyller inte cirkeln');
      if (spec.total != null && !f.includes(fmtNum(spec.total))) fel(`totalen ${spec.total} som frågorna bygger på syns inte`);
      for (const m of f.matchAll(/<text class="sektor-text"[^>]*data-k="(\d+)">([^<]*)</g)) {
        if (m[2] !== `${fmtNum((spec.delar[+m[1]].varde / total) * 100)} %`) fel(`procenttexten "${m[2]}" stämmer inte`);
      }
    } else if (spec.typ === 'tabell') {
      const celler = [...f.matchAll(/<td data-r="(\d+)" data-k="(\d+)">([^<]*)</g)];
      const antal = spec.rader.reduce((a, r) => a + r.varden.length, 0);
      if (celler.length !== antal) fel(`${celler.length} celler men ${antal} värden`);
      for (const m of celler) {
        const v = spec.rader[+m[1]].varden[+m[2]];
        const ok = typeof v === 'number' ? parseTal(m[3]) === v : unesc(m[3]) === String(v);
        if (!ok) fel(`cellen (${m[1]}, ${m[2]}) visar "${m[3]}" men datan säger ${v}`);
      }
    } else if (spec.typ === 'karta') {
      const km = [...f.matchAll(/<text class="km"[^>]*data-e="(\d+)">([^<]*)</g)];
      if (km.length !== spec.kanter.length) fel(`${km.length} sträckor ritade men ${spec.kanter.length} i datan`);
      for (const m of km) if (parseTal(m[2]) !== spec.kanter[+m[1]].km) fel(`sträcka ${m[1]} visar ${m[2]} men datan säger ${spec.kanter[+m[1]].km}`);
      for (const nd of spec.noder) if (!f.includes(`>${nd.namn}<`)) fel(`orten ${nd.namn} saknas`);
    } else fel('okänd diagramtyp');
  });
  return errs;
}

/**
 * NOG: antaganden om heltal måste stå i texten. Säger texten inte "heltal"
 * (och mallen inte heller anger ett självklart sammanhang som "antal personer")
 * räknas facit om med decimaltal – det måste bli samma svar.
 */
const DECIMAL_KORNINGAR = 60;
function checkNogAntaganden(t, task, korning) {
  if (task.delprov !== 'NOG') return [];
  const text = [task.fraga, task.info].join(' ').replace(/<[^>]+>/g, ' ');
  if (/heltal/i.test(text)) return [];
  if (t.heltalAvSammanhang) {
    // En fras eller en lista med fraser (t.ex. en per scenario) – någon av dem måste stå i texten.
    const fraser = [].concat(t.heltalAvSammanhang);
    return fraser.some((s) => text.includes(s)) ? [] : [`mallen hänvisar till sammanhanget "${fraser.join('" / "')}", men det står inte i texten`];
  }
  if (korning >= DECIMAL_KORNINGAR) return [];
  const dec = checkers._nogDecimal[t.id];
  if (!dec) return ['texten säger inte heltal, men det finns ingen decimalkontroll för mallen'];
  let svar;
  try {
    svar = dec(task.params);
  } catch (e) {
    return ['decimalkontrollen kraschade: ' + e.message];
  }
  return svar === task.rattKey ? [] : [`facit ${task.rattKey} förutsätter heltal (med decimaltal blir svaret ${svar}), men texten säger inte att värdena är heltal`];
}

function checkTask(t, task, korning = 0) {
  if (t.verbal) return [...verbal.checkVerbalTask(HP, t, task), ...checkVerbalGemensamt(task)];
  const errs = [...checkFigure(t, task), ...checkDiagram(task), ...checkNogAntaganden(t, task, korning)];
  const alt = task.alternativ;

  const vantatAntal = task.delprov === 'NOG' ? 5 : 4;
  if (alt.length !== vantatAntal) errs.push(`${alt.length} alternativ i stället för ${vantatAntal}`);
  if (new Set(alt.map((a) => a.key)).size !== alt.length) errs.push('dubbletter bland alternativen (värde)');
  if (new Set(alt.map((a) => a.html)).size !== alt.length) errs.push('dubbletter bland alternativen (text)');
  if (!(task.rattIndex >= 0 && task.rattIndex < alt.length)) errs.push('rätt svar saknas bland alternativen');
  else if (alt[task.rattIndex].key !== task.rattKey) errs.push('rattIndex pekar på fel alternativ');

  for (const s of textsOf(task)) {
    if (typeof s !== 'string') errs.push(`text är inte en sträng: ${s}`);
    else if (BAD_TEXT.test(s)) errs.push(`otillåten text: "${s.slice(0, 80)}"`);
  }
  if (!task.fraga && !task.kvantitetI) errs.push('frågetext saknas');
  if (!Array.isArray(task.losning) || task.losning.length === 0) errs.push('lösning saknas');

  for (const a of alt) {
    if (a.num === undefined) continue;
    if (!Number.isFinite(a.num)) errs.push(`alternativ är inte ett ändligt tal: ${a.num}`);
    else if (Math.abs(a.num) > 1e6) errs.push(`orimligt stort tal: ${a.num}`);
    else if (a.needsNice && !HP.engine.isNice(a.num, task.maxDecimaler)) {
      errs.push(`för många decimaler: ${a.num}`);
    }
  }

  // KVA: ett "Svar: …" i lösningen måste stämma med facit (fångar t.ex. glömda byten av I och II)
  if (task.delprov === 'KVA') {
    const SVAR = { A: 'I är större', B: 'II är större', C: 'I är lika med II', D: 'informationen är otillräcklig' };
    for (const rad of task.losning) {
      const m = /Svar: (.*?)\.?$/.exec(rad.replace(/<[^>]+>/g, ''));
      if (m && m[1] !== SVAR[task.rattKey]) errs.push(`lösningen säger "${m[1]}" men facit är ${task.rattKey}`);
    }
  }

  // NOG: lösningens "Svar: X" måste vara facit
  if (task.delprov === 'NOG') {
    for (const rad of task.losning) {
      const m = /Svar: ([A-E])/.exec(rad.replace(/<[^>]+>/g, ''));
      if (m && m[1] !== task.rattKey) errs.push(`lösningen säger ${m[1]} men facit är ${task.rattKey}`);
    }
  }

  // Oberoende omräkning av rätt svar
  const checker = checkers[t.id];
  if (!checker) errs.push('ingen oberoende kontroll i test/checkers.js');
  else {
    let expected;
    try {
      expected = checker(task.params, task.niva);
    } catch (e) {
      errs.push('kontrollen kraschade: ' + e.message);
    }
    if (expected !== undefined) {
      const expKey =
        task.delprov === 'KVA' || task.delprov === 'NOG' || typeof expected === 'string'
          ? String(expected)
          : HP.engine.toOption(expected, 9).key;
      if (expKey !== task.rattKey) {
        errs.push(`fel facit: mallen säger ${task.rattKey}, kontrollen säger ${expKey}`);
      }
    }
  }
  return errs;
}

/** Allmänna textkontroller som gäller även verbala uppgifter. */
function checkVerbalGemensamt(task) {
  const errs = [];
  if (!(task.rattIndex >= 0 && task.rattIndex < task.alternativ.length)) errs.push('rätt svar saknas bland alternativen');
  else if (task.alternativ[task.rattIndex].key !== task.rattKey) errs.push('rattIndex pekar på fel alternativ');
  for (const s of [task.fraga, task.info, task.lasText, ...task.alternativ.map((a) => a.html)]) {
    if (typeof s !== 'string') errs.push(`text är inte en sträng: ${s}`);
    else if (BAD_TEXT.test(s)) errs.push(`otillåten text: "${s.slice(0, 80)}"`);
  }
  if (!task.fraga) errs.push('frågetext saknas');
  if (!Array.isArray(task.losning) || task.losning.length === 0) errs.push('lösning saknas');
  return errs;
}

// ---------- Kör ----------
const rows = [];
let total = 0;
let failed = 0;

for (const t of HP.templates) {
  if (FILTER && !t.id.includes(FILTER)) continue;
  const bokstavsMall = t.delprov === 'KVA' || t.delprov === 'NOG' || !!t.verbal;
  const femAlt = t.delprov === 'NOG' || t.delprov === 'ORD';
  const letters = femAlt ? { A: 0, B: 0, C: 0, D: 0, E: 0 } : { A: 0, B: 0, C: 0, D: 0 };
  let antalKorningar = 0;
  for (const niva of t.nivaer) {
    const fails = [];
    const positions = [0, 0, 0, 0];
    antalKorningar += RUNS;
    for (let i = 0; i < RUNS; i++) {
      const seed = (niva * 1000003 + i * 7919 + 17) >>> 0;
      total++;
      let task;
      try {
        task = HP.generateTask(t, { niva, seed });
      } catch (e) {
        fails.push({ seed, errs: ['kraschade: ' + e.message] });
        continue;
      }
      const errs = checkTask(t, task, i);
      // Samma seed ska ge samma uppgift
      if (i < 20) {
        const again = HP.generateTask(t, { niva, seed });
        if (JSON.stringify(again) !== JSON.stringify(task)) errs.push('inte deterministisk för samma seed');
      }
      if (errs.length) fails.push({ seed, errs, task });
      positions[task.rattIndex]++;
      if (bokstavsMall) letters[task.rattKey]++;
    }
    if (!bokstavsMall && positions.some((p) => p === 0)) {
      fails.push({ seed: '-', errs: [`rätt svar hamnar aldrig på någon av positionerna: ${positions}`] });
    }
    failed += fails.length;
    rows.push({ id: t.id, niva, fails });
  }
  if (bokstavsMall) {
    const missing = Object.keys(letters).filter((k) => letters[k] === 0);
    if (missing.length) {
      problems.push(`${t.id}: svaret ${missing.join(', ')} förekommer aldrig (fördelning ${JSON.stringify(letters)})`);
    }
    if (t.verbal) problems.push(...verbal.testaSpridning(t.id, letters, antalKorningar));
    // NOG: alla fem svar ska förekomma med rimlig spridning (minst 10 % var).
    if (t.delprov === 'NOG') {
      const lag = Object.keys(letters).filter((k) => letters[k] < 0.1 * antalKorningar);
      if (lag.length) problems.push(`${t.id}: för ovanliga svar ${lag.join(', ')} (fördelning ${JSON.stringify(letters)})`);
    }
    rows.push({ id: t.id, niva: 'fördelning', info: JSON.stringify(letters) });
  }
}

// ---------- Provgeneratorn ----------
function testaProv() {
  const fel = [];
  const ex = HP.exam;
  const PROV_RUNS = Math.max(20, Math.round(RUNS / 5));

  // Pass med delprov som saknar mallar ska markeras som otillgängliga och inte gå att skapa.
  for (const pass of Object.values(HP.PROVPASS)) {
    const vantat = Object.keys(pass.delar).every((d) => HP.templates.some((t) => t.delprov === d));
    if (ex.tillganglig(pass) !== vantat) fel.push(`${pass.id}: tillganglig() ger fel svar`);
    if (!vantat) {
      let kastade = false;
      try {
        ex.skapa(pass, 1);
      } catch (e) {
        kastade = true;
      }
      if (!kastade) fel.push(`${pass.id}: gick att skapa trots att delprov saknas`);
    }
  }

  // Helt prov: kvantdel och verbaldel med var sin tid, sammanhängande och i den ordningen.
  for (const pass of Object.values(HP.PROVPASS).filter((p) => ex.tillganglig(p))) {
    const prov = ex.skapa(pass, 7);
    const sek = ex.sektioner(pass, prov.uppgifter);
    const n = prov.uppgifter.length;
    if (sek[0].fran !== 0 || sek[sek.length - 1].till !== n) fel.push(`${pass.id}: avsnitten täcker inte alla uppgifter`);
    for (let i = 1; i < sek.length; i++) if (sek[i].fran !== sek[i - 1].till) fel.push(`${pass.id}: avsnitten är inte sammanhängande`);
    if (sek.reduce((s, a) => s + a.minuter, 0) !== pass.minuter) fel.push(`${pass.id}: avsnittens tid summerar inte till ${pass.minuter} min`);
    if (pass.del === 'helt') {
      if (sek.length !== 2) fel.push(`helt prov har ${sek.length} avsnitt (ska vara 2, med paus emellan)`);
      for (const [k, del] of [[0, 'kvant'], [1, 'verbal']]) {
        const s = sek[k];
        if (!s || prov.uppgifter.slice(s.fran, s.till).some((r) => HP.delFor(r.delprov) !== del)) fel.push(`helt prov: avsnitt ${k + 1} innehåller annat än ${del}`);
      }
    } else if (sek.length !== 1) fel.push(`${pass.id}: ${sek.length} avsnitt (ska vara 1)`);
  }

  const konfig = [
    ...Object.values(HP.PROVPASS).filter((p) => ex.tillganglig(p)),
    { id: 'litet', delar: { XYZ: 1 }, minuter: 2 },
    { id: 'bara-kva', delar: { XYZ: 0, KVA: 4 }, minuter: 6 },
    { id: 'stort', delar: { XYZ: 40, KVA: 25, NOG: 12, DTK: 30 }, minuter: 150 }, // fler uppgifter än mallar
    { id: 'nog-dtk', delar: { NOG: 6, DTK: 7 }, minuter: 20 },
    { id: 'en-dtk', delar: { DTK: 1 }, minuter: 2 },
    { id: 'ord', delar: { ORD: 10 }, minuter: 9 },
    { id: 'mycket-ord', delar: { ORD: 40 }, minuter: 30 },
    { id: 'blandat', delar: { KVA: 3, ORD: 5 }, minuter: 8 },
    { id: 'las', delar: { 'LÄS': 10 }, minuter: 14 },
    { id: 'las-max', delar: { 'LÄS': 40 }, minuter: 60 },
    { id: 'las-lite', delar: { 'LÄS': 3 }, minuter: 5 },
    { id: 'verbalt-utan-mek-elf', delar: { ORD: 10, 'LÄS': 10 }, minuter: 30 },
    { id: 'elf', delar: { ELF: 10 }, minuter: 14 },
    { id: 'elf-max', delar: { ELF: 35 }, minuter: 50 },
    { id: 'elf-lite', delar: { ELF: 3 }, minuter: 5 },
  ];
  let antalProv = 0;

  for (const pass of konfig) {
    for (let i = 0; i < PROV_RUNS; i++) {
      const seed = 9000 + i * 31;
      const prov = ex.skapa(pass, seed);
      antalProv++;
      const f = (msg) => fel.push(`${pass.id} seed ${seed}: ${msg}`);
      const u = prov.uppgifter;

      // Rätt antal per delprov
      for (const d of ex.ORDNING) {
        const n = u.filter((x) => x.delprov === d).length;
        if (n !== (pass.delar[d] || 0)) f(`${d}: ${n} uppgifter i stället för ${pass.delar[d] || 0}`);
      }
      if (u.length !== prov.tasks.length) f('antalet uppgifter och referenser skiljer sig');

      // Delprovsordning och stigande svårighet inom varje delprov
      for (let j = 1; j < u.length; j++) {
        const a = ex.ORDNING.indexOf(u[j - 1].delprov), b = ex.ORDNING.indexOf(u[j].delprov);
        if (b < a) f('delproven kommer i fel ordning');
        const sammaGrupp = u[j].delprov !== 'DTK' || u[j].grupp === u[j - 1].grupp;
        if (a === b && sammaGrupp && u[j].niva < u[j - 1].niva) f(`${u[j].delprov}: svårigheten sjunker vid uppgift ${j + 1}`);
      }

      // Inga dubbletter: varken samma referens eller samma uppgiftstext
      if (new Set(u.map((x) => `${x.mall}|${x.niva}|${x.seed}|${x.fraga ?? ""}`)).size !== u.length) f("samma uppgift förekommer två gånger");
      if (new Set(prov.tasks.map(ex.textNyckel)).size !== u.length) f('två uppgifter har identisk text');

      // Samma mall används inte två gånger när det finns tillräckligt många mallar
      for (const d of ex.ORDNING) {
        if (d === 'LÄS' || d === 'ELF') continue; // LÄS och ELF väljer texter, inte mallar (en mall per frågetyp)
        // DTK: en mall per diagramgrupp
        const mallar = d === 'DTK' ? [...new Map(u.filter((x) => x.delprov === d).map((x) => [x.grupp, x.mall])).values()] : u.filter((x) => x.delprov === d).map((x) => x.mall);
        const tillgangliga = HP.templates.filter((t) => t.delprov === d).length;
        if (mallar.length <= tillgangliga && new Set(mallar).size !== mallar.length) f(`${d}: samma mall används flera gånger`);
      }

      // DTK: grupper som delar diagram
      const dtk = u.map((x, j) => ({ ...x, j })).filter((x) => x.delprov === 'DTK');
      const grupper = [...new Set(dtk.map((x) => x.grupp))];
      for (const g of grupper) {
        const medlem = dtk.filter((x) => x.grupp === g);
        if (!medlem.every((x) => x.grupp)) f('DTK-uppgift saknar grupp');
        if (medlem[medlem.length - 1].j - medlem[0].j !== medlem.length - 1) f(`diagramgruppen ${g} ligger inte i följd`);
        if (dtk.length >= 2 && (medlem.length < 2 || medlem.length > 4)) f(`diagramgruppen har ${medlem.length} uppgifter`);
        const diagram = new Set(medlem.map((x) => prov.tasks[x.j].diagram));
        if (diagram.size !== 1) f(`uppgifterna i gruppen ${g} visar olika diagram`);
        if (new Set(medlem.map((x) => x.fraga)).size !== medlem.length && medlem.length <= HP.getTemplate(medlem[0].mall).fragor.length) f('samma fråga två gånger i en diagramgrupp');
      }

      // LÄS och ELF: frågorna till en text ligger i följd, visar samma text och hör till den
      for (const [dp, bank] of [['LÄS', HP.lasbank], ['ELF', HP.elfbank]]) {
      const las = u.map((x, j) => ({ ...x, j })).filter((x) => x.delprov === dp);
      for (const g of new Set(las.map((x) => x.grupp))) {
        const medlem = las.filter((x) => x.grupp === g);
        if (!g || !g.startsWith(`${bank.prefix}:`)) f(`${dp}-fråga saknar textgrupp`);
        if (medlem[medlem.length - 1].j - medlem[0].j !== medlem.length - 1) f(`texten ${g} har frågor som inte ligger i följd`);
        if (new Set(medlem.map((x) => prov.tasks[x.j].lasText)).size !== 1) f(`frågorna i ${g} visar olika texter`);
        for (const x of medlem) if (`${bank.prefix}:${prov.tasks[x.j].params.text}` !== g) f(`frågan ${x.fraga} hör inte till texten ${g}`);
        const t = bank.hamtaText(g.slice(bank.prefix.length + 1));
        if (!t) f(`texten ${g} finns inte`);
        else if (medlem.length < 2 && t.fragor.length >= 2 && las.length >= 2) f(`texten ${g} har bara en fråga`);
      }
      }

      // Blandad svårighet när delprovet är tillräckligt stort
      for (const d of ex.ORDNING) {
        const nivaer = u.filter((x) => x.delprov === d).map((x) => x.niva);
        if (nivaer.length >= 6 && new Set(nivaer).size < 2) f(`${d}: bara en svårighetsnivå`);
      }

      // Deterministiskt och återskapbart från referenserna
      if (i < 10) {
        const igen = ex.skapa(pass, seed);
        if (JSON.stringify(igen.uppgifter) !== JSON.stringify(u)) f('samma seed gav ett annat prov');
        u.forEach((ref, j) => {
          if (ex.textNyckel(ex.bygg(ref)) !== ex.textNyckel(prov.tasks[j])) f(`uppgift ${j + 1} kan inte återskapas från referensen`);
        });
      }
    }
  }
  return { fel, antalProv };
}

if (!FILTER || 'prov'.includes(FILTER)) {
  const { fel, antalProv } = testaProv();
  rows.push({ id: 'provgeneratorn', niva: '-', fails: fel.map((e) => ({ seed: '-', errs: [e] })) });
  total += antalProv;
  failed += fel.length;
}

// ---------- Smart träning (adaptiv) ----------
function testaAdaptiv() {
  const fel = [];
  const A = HP.adaptiv;
  // De överenskomna reglerna skrivs ut här – testet ska inte läsa dem från modulen,
  // annars följer det med om någon ändrar dem.
  const R = { repIntervall: [3, 10], svagGrans: 0.6 };
  const LANGSAM_XYZ = 200000; // 200 s – klart långsammare än HP-takten för XYZ
  const SNABB_XYZ = 20000;
  const xyz = HP.templates.filter((t) => t.delprov === 'XYZ');
  const mk = (t, ratt, tidMs = 20000 /* snabbt */, niva = t.nivaer[0]) => ({ mall: t.id, delprov: t.delprov, omrade: t.omrade, niva, ratt, tidMs });

  // A. Urvalet gynnar svaga områden statistiskt (men starka väljs ibland)
  {
    const omr = A.omradesVikter([], { delprov: 'XYZ' });
    const andelar = [0.1, 0.3, 0.5, 0.7, 0.9];
    const hist = [];
    omr.forEach((o, i) => {
      if (i === omr.length - 1) return; // sista området lämnas orört = nytt
      const r = andelar[i % andelar.length];
      for (let j = 0; j < 12; j++) hist.push(mk(o.mallar[j % o.mallar.length], (j * 7) % 10 < r * 10));
    });
    const vikter = A.omradesVikter(hist, { delprov: 'XYZ' });
    const antal = Object.fromEntries(vikter.map((o) => [o.nyckel, 0]));
    const N = 6000;
    const rng = HP.createRng(123);
    for (let i = 0; i < N; i++) antal[A.valj(hist, rng, { delprov: 'XYZ' }, { repetition: false }).omrade.nyckel]++;
    const testade = vikter.filter((o) => o.kategori !== 'nytt').sort((a, b) => a.beharskning - b.beharskning);
    const tredjedel = Math.floor(testade.length / 3);
    const snitt = (lista) => lista.reduce((a, o) => a + antal[o.nyckel], 0) / lista.length / N;
    const svaga = snitt(testade.slice(0, tredjedel)), starka = snitt(testade.slice(-tredjedel));
    if (!(svaga > 2 * starka)) fel.push(`svaga områden väljs inte tillräckligt oftare (svagaste tredjedelen ${(svaga * 100).toFixed(1)} %, starkaste ${(starka * 100).toFixed(1)} % per område)`);
    for (const o of testade.slice(-tredjedel)) if (antal[o.nyckel] / N < 0.01) fel.push(`starkt område ${o.nyckel} repeteras nästan aldrig (${antal[o.nyckel]} av ${N})`);
    // Parvis: ett klart svagare område ska väljas oftare än ett klart starkare
    for (const a of testade) for (const b of testade) {
      if (b.beharskning - a.beharskning > 0.3 && antal[a.nyckel] <= antal[b.nyckel]) fel.push(`${a.nyckel} (${a.beharskning.toFixed(2)}) väljs inte oftare än ${b.nyckel} (${b.beharskning.toFixed(2)})`);
    }
    const nytt = vikter.find((o) => o.kategori === 'nytt');
    if (!nytt || antal[nytt.nyckel] / N < 0.02) fel.push('nya områden prioriteras inte');
  }

  // B. Nivån följer områdets nivåbana: ca 70 % nuvarande nivå, 20 % nivån över
  //    (utmaning), 10 % nivån under (repetition). Andelarna är skrivna här, inte lästa ur modulen.
  {
    const VAR = { pa: 0.7, over: 0.2, under: 0.1 };
    const MALL_NIVA = { 1: 1, 2: 2, 3: 2, 4: 3, 5: 3 };
    const t = xyz.find((x) => x.nivaer.join() === '1,2,3');
    const budget = HP.adaptiv.REF_TID.XYZ;
    let klocka = 0;
    const g = (niva, k) => Array.from({ length: k }, () => ({ ...mk(t, true, budget * 0.5, niva), t: ++klocka }));
    // Historik som klarar nivå 1 och 2 i banan: aktuell nivå 3
    const pa3 = [...g(1, 5), ...g(2, 5)];
    if (HP.banor.status(pa3, 'XYZ', t.omrade).niva !== 3) fel.push('testhistoriken hamnar inte på banans nivå 3');
    const filter = { delprov: 'XYZ' };
    const rng = HP.createRng(77);
    const antal = { 2: 0, 3: 0, 4: 0 };
    const typer = { nuvarande: 0, utmaning: 0, repetition: 0 };
    let N = 0;
    for (let i = 0; i < 30000; i++) {
      const v = A.valj(pa3, rng, filter, { repetition: false });
      if (v.omrade.omrade !== t.omrade) continue;
      N++;
      if (!v.bana) {
        fel.push('valet saknar banans nivå');
        break;
      }
      antal[v.bana.niva] = (antal[v.bana.niva] || 0) + 1;
      typer[v.bana.typ]++;
      const vantadMallNiva = HP.banor.kravNiva(v.bana.niva, v.template.id);
      if (v.niva !== vantadMallNiva) fel.push(`banans nivå ${v.bana.niva} gav mallnivå ${v.niva}, väntat ${vantadMallNiva}`);
      if (!v.template.nivaer.includes(v.niva)) fel.push(`ogiltig nivå ${v.niva} för ${v.template.id}`);
      const vantadTyp = { 3: 'nuvarande', 4: 'utmaning', 2: 'repetition' }[v.bana.niva];
      if (v.bana.typ !== vantadTyp) fel.push(`nivå ${v.bana.niva} märktes ${v.bana.typ}`);
      if (v.bana.typ === 'utmaning' && !/Utmaning/.test(v.skal.text)) fel.push('utmaningen syns inte i förklaringsraden');
      if (v.bana.typ === 'repetition' && !/Repetition/.test(v.skal.text)) fel.push('repetitionen syns inte i förklaringsraden');
    }
    const andel = (k) => (antal[k] || 0) / N;
    if (N < 500) fel.push(`för få val i testområdet (${N})`);
    if (Math.abs(andel(3) - VAR.pa) > 0.05) fel.push(`nuvarande nivå valdes ${(andel(3) * 100).toFixed(0)} % (ska vara ca 70 %)`);
    if (Math.abs(andel(4) - VAR.over) > 0.05) fel.push(`nivån över valdes ${(andel(4) * 100).toFixed(0)} % (ska vara ca 20 %)`);
    if (Math.abs(andel(2) - VAR.under) > 0.04) fel.push(`nivån under valdes ${(andel(2) * 100).toFixed(0)} % (ska vara ca 10 %)`);
    // Mallnivåerna följer banan (nivå 4 = svår)
    for (const [k, n] of Object.entries(MALL_NIVA)) if (HP.banor.kravNiva(Number(k), t.id) !== n) fel.push(`banans nivå ${k} ska ge mallnivå ${n}`);

    // Ny elev: nivå 1, aldrig någon nivå 0; utmaning till nivå 2
    const ny = {};
    for (let i = 0; i < 3000; i++) {
      const v = A.valj([], rng, { delprov: 'XYZ' }, { repetition: false });
      ny[v.bana.niva] = (ny[v.bana.niva] || 0) + 1;
      if (v.bana.niva < 1) fel.push('banans nivå under 1');
    }
    if (!(ny[2] > 0) || Object.keys(ny).some((k) => !['1', '2'].includes(k))) fel.push(`ny elev får nivåer ${JSON.stringify(ny)} (väntat 1 och ibland 2)`);
    // Hela banan klar: aldrig nivå 6
    const klar = [...g(1, 5), ...g(2, 5), ...g(2, 5), ...g(3, 5), ...g(3, 5)];
    if (!HP.banor.status(klar, 'XYZ', t.omrade).klar) fel.push('testhistoriken klarar inte hela banan');
    for (let i = 0; i < 2000; i++) {
      const v = A.valj(klar, rng, filter, { repetition: false });
      if (v.omrade.omrade === t.omrade && v.bana.niva > 5) fel.push('nivå över 5 valdes');
    }
    // Repetition med mellanrum tas på nuvarande nivå (ingen variation)
    const Y = xyz.find((x) => x.omrade !== t.omrade);
    const rep = A.valj([...pa3, { ...mk(t, false, 20000, 2), t: ++klocka }, ...Array.from({ length: 3 }, () => ({ ...mk(Y, true), t: ++klocka }))], rng, filter);
    if (rep.skal.typ === 'repetition' && rep.template.id === t.id && (!rep.bana || rep.bana.typ !== 'nuvarande')) fel.push('repetition med mellanrum ska tas på nuvarande nivå i banan');
    // Det gamla nivåsystemet finns inte kvar
    if (A.niva || A.REGLER.hojEfterRatt || A.REGLER.sankEfterFel) fel.push('det gamla nivåsystemet (höj/sänk) finns kvar');
  }

  // C. Repetition med mellanrum
  {
    const X = xyz[0];
    const Y = xyz.find((t) => t.omrade !== X.omrade);
    const neutral = (k) => Array.from({ length: k }, () => mk(Y, true));
    const rng = HP.createRng(9);
    const ar = (hist) => {
      const v = A.valj(hist, rng, {});
      return v.skal.typ === 'repetition' && v.template.id === X.id;
    };
    const [i1, i2] = R.repIntervall;
    let hist = [...neutral(5), mk(X, false)];
    for (let k = 0; k < i1; k++) {
      if (ar(hist)) fel.push(`repetition kommer för tidigt (efter ${k} uppgifter)`);
      hist = [...hist, ...neutral(1)];
    }
    if (!ar(hist)) fel.push(`felbesvarad uppgiftstyp kommer inte tillbaka efter ${i1} uppgifter`);
    hist = [...hist, mk(X, true)];
    for (let k = 0; k < i2; k++) {
      if (ar(hist)) fel.push(`kontrollrepetition kommer för tidigt (efter ${k} uppgifter)`);
      hist = [...hist, ...neutral(1)];
    }
    if (!ar(hist)) fel.push(`kontrollrepetition kommer inte efter ${i2} uppgifter`);
    hist = [...hist, mk(X, true)];
    for (let k = 0; k < 15; k++) {
      if (ar(hist)) fel.push('uppgiftstypen repeteras fast den klarats två gånger');
      hist = [...hist, ...neutral(1)];
    }
    const v = A.valj([...neutral(3), mk(X, false), ...neutral(i1)], rng, {});
    if (!/Repetition/.test(v.skal.text)) fel.push('repetitionen förklaras inte');
  }

  // C2. Högst varannan uppgift är en repetition, även om man svarar fel på allt
  {
    const rng = HP.createRng(31);
    let hist = [];
    let reps = 0, iRad = 0, maxIRad = 0;
    for (let i = 0; i < 60; i++) {
      const v = A.valj(hist, rng, { delprov: 'XYZ' });
      const ar = v.skal.typ === 'repetition';
      reps += ar;
      iRad = ar ? iRad + 1 : 0;
      maxIRad = Math.max(maxIRad, iRad);
      hist = [...hist, mk(v.template, false)];
    }
    if (maxIRad > 1) fel.push(`${maxIRad} repetitioner i rad – nytt material trängs undan`);
    if (reps < 10) fel.push(`för få repetitioner när allt besvaras fel (${reps} av 60)`);
  }

  // D. Tid vägs in
  {
    const t = xyz[0];
    const snabb = Array.from({ length: 8 }, () => mk(t, true, 10000));
    const langsam = Array.from({ length: 8 }, () => mk(t, true, LANGSAM_XYZ));
    const felx = Array.from({ length: 8 }, () => mk(t, false));
    const [b1, b2, b3] = [snabb, langsam, felx].map(A.beharskning);
    if (!(b1 > b2 && b2 > b3)) fel.push(`tid vägs inte in: snabbt rätt ${b1.toFixed(2)}, långsamt rätt ${b2.toFixed(2)}, fel ${b3.toFixed(2)}`);
    if (A.poang(langsam[0]) !== 0.5) fel.push('rätt men långsamt ska ge halv poäng');
    if (A.beharskning(langsam) >= R.svagGrans) fel.push('ett område med bara långsamma rätt svar räknas inte som (delvis) svagt');

    // Tidsgränsen gäller per delprov (överenskomna budgetar, skrivna här och inte lästa från modulen)
    const BUDGET = { XYZ: 60000, KVA: 60000, NOG: 100000, DTK: 115000, ORD: 18000, 'LÄS': 130000, MEK: 48000, ELF: 130000 };
    for (const [delprov, ms] of Object.entries(BUDGET)) {
      const forsok = (tid) => ({ mall: 'x', delprov, omrade: 'x', ratt: true, tidMs: tid });
      if (A.poang(forsok(ms - 1000)) !== 1) fel.push(`${delprov}: ${(ms - 1000) / 1000} s ska räknas som i takt`);
      if (A.poang(forsok(ms + 1000)) !== 0.5) fel.push(`${delprov}: ${(ms + 1000) / 1000} s ska räknas som långsamt`);
    }
    // Samma tid kan vara långsam för ett delprov men inte för ett annat
    const tid = 80000;
    if (A.poang({ delprov: 'XYZ', ratt: true, tidMs: tid }) !== 0.5 || A.poang({ delprov: 'DTK', ratt: true, tidMs: tid }) !== 1) fel.push('80 s ska vara långsamt för XYZ men inte för DTK');
  }

  // E. Valen är alltid giltiga och förklarade
  {
    const rng = HP.createRng(77);
    for (let i = 0; i < 400; i++) {
      const filter = rng.pick([{}, { delprov: 'XYZ' }, { delprov: 'KVA' }, { delprov: 'NOG' }, { delprov: 'DTK' }]);
      const hist = Array.from({ length: rng.int(0, 60) }, () => {
        const t = rng.pick(HP.templates);
        return mk(t, rng.chance(0.6), rng.int(5, 200) * 1000, rng.pick(t.nivaer));
      });
      const v = A.valj(hist, rng, filter);
      if (filter.delprov && v.template.delprov !== filter.delprov) fel.push('valet följer inte filtret');
      if (!v.template.nivaer.includes(v.niva)) fel.push(`ogiltig nivå ${v.niva} för ${v.template.id}`);
      if (!v.skal || !v.skal.text) fel.push('valet saknar förklaring');
      else if (v.skal.typ !== 'repetition' && !v.skal.text.includes(HP.OMRADEN[v.template.omrade])) fel.push('förklaringen nämner inte området');
      HP.generateTask(v.template, { niva: v.niva, seed: i });
    }
  }
  return [...new Set(fel)];
}

if (!FILTER || 'adaptiv'.includes(FILTER)) {
  const fel = testaAdaptiv();
  rows.push({ id: 'smart träning', niva: '-', fails: fel.map((e) => ({ seed: '-', errs: [e] })) });
  failed += fel.length;
}

// ---------- Smart träning: val innan start ----------
function testaSmartVal() {
  const fel = [];
  const A = HP.adaptiv;
  const NIVAER = 5; // banans nivåer, skrivet här
  const mk = (t, ratt, niva = t.nivaer[0]) => ({ mall: t.id, delprov: t.delprov, omrade: t.omrade, niva, ratt, tidMs: 20000 });
  const rng = HP.createRng(2024);
  const nyckel = (t) => `${t.delprov}|${t.omrade}`;
  const slumpHist = (n, del) => Array.from({ length: n }, () => {
    const t = rng.pick(HP.templates.filter((x) => !del || HP.delFor(x.delprov) === del));
    return mk(t, rng.chance(0.5), rng.pick(t.nivaer));
  });

  // A. Delprov och områden: bara valda uppgiftstyper – även repetitioner
  {
    const kva = HP.templates.filter((t) => t.delprov === 'KVA');
    const omr = [...new Set(kva.map(nyckel))].slice(0, 2);
    const filter = A.filterFranVal({ delprov: ['KVA'], omraden: omr }, 'kvant');
    const utanfor = HP.templates.find((t) => t.delprov === 'XYZ');
    for (let i = 0; i < 300; i++) {
      // Felsvar utanför valen ska inte repeteras in i passet
      const hist = [...slumpHist(rng.int(0, 30), 'kvant'), mk(utanfor, false), ...slumpHist(4, 'kvant')];
      const v = A.valj(hist, rng, filter);
      if (!omr.includes(nyckel(v.template))) { fel.push(`valt område ${nyckel(v.template)} utanför valen ${omr.join(', ')}`); break; }
    }
    const tva = A.filterFranVal({ delprov: ['XYZ', 'KVA'] }, 'kvant');
    const sedda = new Set();
    for (let i = 0; i < 400; i++) {
      const v = A.valj(slumpHist(rng.int(0, 20), 'kvant'), rng, tva);
      sedda.add(v.template.delprov);
      if (!['XYZ', 'KVA'].includes(v.template.delprov)) { fel.push(`XYZ + KVA gav ${v.template.delprov}`); break; }
    }
    if (sedda.size !== 2) fel.push(`XYZ + KVA gav bara ${[...sedda].join(', ')}`);
    // Repetition inom valen fungerar som vanligt
    const X = kva.find((t) => nyckel(t) === omr[0]);
    const Y = kva.find((t) => nyckel(t) === omr[1]) || X;
    const v = A.valj([mk(Y, true), mk(X, false), mk(Y, true), mk(Y, true), mk(Y, true)], rng, filter);
    if (v.skal.typ !== 'repetition' || v.template.id !== X.id) fel.push('repetition kommer inte inom valda områden');
  }

  // B. Fast nivå: alla uppgifter på vald nivå, även repetitioner
  for (let k = 1; k <= NIVAER; k++) {
    const filter = A.filterFranVal({ nivaLage: 'fast', niva: k }, 'kvant');
    let reps = 0;
    for (let i = 0; i < 300; i++) {
      const hist = slumpHist(rng.int(0, 40), 'kvant');
      const v = A.valj(hist, rng, filter);
      if (v.skal.typ === 'repetition') reps++;
      if (v.bana.niva !== k) { fel.push(`fast nivå ${k} gav banans nivå ${v.bana.niva}`); break; }
      if (v.niva !== HP.banor.kravNiva(k, v.template.id)) { fel.push(`fast nivå ${k} gav mallnivå ${v.niva}`); break; }
      if (v.skal.typ !== 'repetition' && !v.skal.text.includes(`Fast nivå ${k}`)) { fel.push('fast nivå syns inte i förklaringen'); break; }
      HP.generateTask(v.template, { niva: v.niva, seed: i });
    }
    if (!reps) fel.push(`inga repetitioner med fast nivå ${k}`);
  }

  // C. Intervall: alltid inom intervallet; ny elev (nivå 1) med 2–4 får nivå 2
  {
    const filter = A.filterFranVal({ nivaLage: 'intervall', nivaMin: 2, nivaMax: 4 }, 'kvant');
    const sett = new Set();
    for (let i = 0; i < 600; i++) {
      const v = A.valj(slumpHist(rng.int(0, 60), 'kvant'), rng, filter);
      sett.add(v.bana.niva);
      if (v.bana.niva < 2 || v.bana.niva > 4) { fel.push(`intervall 2–4 gav nivå ${v.bana.niva}`); break; }
      if (v.niva !== HP.banor.kravNiva(v.bana.niva, v.template.id)) { fel.push('intervallets nivå ger fel mallnivå'); break; }
    }
    const ny = new Set();
    for (let i = 0; i < 400; i++) ny.add(A.valj([], rng, filter, { repetition: false }).bana.niva);
    // Banan säger nivå 1 (ibland utmaning 2) – hålls inom intervallet: alltid 2
    if ([...ny].join() !== '2') fel.push(`ny elev med intervall 2–4 fick nivåer ${[...ny].join(', ')} (väntat bara 2)`);
    // Intervall 1–5 = banan oförändrad (70/20/10 runt nivå 1: 1 och 2)
    const hela = A.filterFranVal({ nivaLage: 'intervall', nivaMin: 1, nivaMax: 5 }, 'kvant');
    let tvaa = 0;
    for (let i = 0; i < 2000; i++) tvaa += A.valj([], rng, hela, { repetition: false }).bana.niva === 2;
    if (Math.abs(tvaa / 2000 - 0.2) > 0.04) fel.push(`intervall 1–5 följer inte banan (${(tvaa / 20).toFixed(0)} % utmaning)`);
  }

  // D. Följ banan är standard och oförändrat
  {
    const std = A.standardVal();
    if (std.nivaLage !== 'bana' || std.delprov.length || std.omraden.length || std.antal !== 0) fel.push('standardvalen ska vara alla delprov, alla områden, följ banan, obegränsat');
    if (A.filterFranVal(std, 'kvant').nivaLage !== 'bana') fel.push('standardfiltret följer inte banan');
  }

  // E. Sparade val görs giltiga
  {
    const n = A.normaliseraVal({ delprov: ['KVA', 'ORD', 'XXX'], omraden: ['ORD|x', 'KVA|finnsinte'], nivaLage: 'konstig', niva: 9, nivaMin: 4, nivaMax: 2, antal: 7 }, 'kvant');
    if (n.delprov.join() !== 'KVA') fel.push(`delprov från fel del/okända behålls: ${n.delprov}`);
    if (n.omraden.length) fel.push('okända områden behålls');
    if (n.nivaLage !== 'bana' || n.niva < 1 || n.niva > NIVAER) fel.push('ogiltig nivå behålls');
    if (n.nivaMin > n.nivaMax) fel.push('intervallet vänds inte rätt');
    if (n.antal !== 0) fel.push('ogiltigt antal behålls');
    const kvaOmr = HP.templates.find((t) => t.delprov === 'KVA');
    if (A.normaliseraVal({ delprov: ['XYZ'], omraden: [nyckel(kvaOmr)] }, 'kvant').omraden.length) fel.push('område utanför valda delprov behålls');
    if (A.normaliseraVal(null, 'verbal').nivaLage !== 'bana' || A.normaliseraVal('skräp', 'verbal').delprov.length) fel.push('trasiga sparade val ger inte standard');
    for (const a of [10, 20, 30, 0]) if (A.normaliseraVal({ antal: a }).antal !== a) fel.push(`antal ${a} accepteras inte`);
  }

  // F. Mina 3 svagaste: de tre testade områdena med lägst behärskning
  {
    const xyz = HP.templates.filter((t) => t.delprov === 'XYZ');
    const omr = [...new Map(xyz.map((t) => [nyckel(t), t])).values()];
    // Medvetet blandad ordning: svagast är område 3, sedan 4 och 1
    const andel = [0.9, 0.3, 0.95, 0.1, 0.2];
    const hist = [];
    omr.slice(0, 5).forEach((t, i) => { for (let j = 0; j < 10; j++) hist.push(mk(t, j < andel[i] * 10)); });
    const sv = A.svagaste(hist, { del: 'kvant' }, 3).map((o) => o.nyckel);
    if (sv.join() !== [3, 4, 1].map((i) => nyckel(omr[i])).join()) fel.push(`svagaste gav ${sv.join(', ')}`);
    if (A.svagaste([], { del: 'kvant' }).length) fel.push('svagaste utan historik ska vara tom');
    if (A.svagaste(hist, { del: 'kvant', delprovLista: ['KVA'] }).length) fel.push('svagaste följer inte valda delprov');
  }

  // G. Kort beskrivning
  {
    const kva = HP.templates.find((t) => t.delprov === 'KVA');
    const b = A.beskrivVal({ delprov: ['KVA'], omraden: [nyckel(kva)], nivaLage: 'fast', niva: 3 }, 'kvant');
    if (b !== `KVA · ${HP.OMRADEN[kva.omrade]} · Nivå 3`) fel.push(`beskrivningen blev "${b}"`);
    const b2 = A.beskrivVal({ delprov: ['XYZ', 'KVA'], nivaLage: 'intervall', nivaMin: 2, nivaMax: 4, antal: 20 }, 'kvant');
    if (b2 !== 'XYZ + KVA · Nivå 2–4 · 20 uppgifter') fel.push(`beskrivningen blev "${b2}"`);
    if (A.beskrivVal(A.standardVal(), 'verbal') !== 'Alla delprov · Följer banan') fel.push('standardbeskrivningen är fel');
  }
  return [...new Set(fel)];
}

if (!FILTER || 'smartval'.includes(FILTER)) {
  const fel = testaSmartVal();
  rows.push({ id: 'smart träning: val', niva: '-', fails: fel.map((e) => ({ seed: '-', errs: [e] })) });
  failed += fel.length;
}

// ---------- Genomgångar ----------
/**
 * För varje genomgång:
 *  - alla räknade värden kontrolleras oberoende (test/genomgang-kontroller.js)
 *  - varje tal i texten (även dolda svar och figurer) måste vara indata, ett
 *    kontrollerat värde eller uttryckligen fritt – inga handskrivna tal
 *  - stilen: högst 3 meningar och 300 tecken per stycke, struktur enligt mallen
 */
function testaGenomgangar() {
  const fel = [];
  const kontroller = require('./genomgang-kontroller.js');
  const F = HP.Frac;
  const lika = (a, b) => {
    if (Array.isArray(a) || Array.isArray(b)) return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((x, i) => lika(x, b[i]));
    const tal = (x) => (x instanceof F ? x.toNumber() : x);
    if (typeof tal(a) === 'number' && typeof tal(b) === 'number') return Math.abs(tal(a) - tal(b)) < 1e-9;
    return a === b;
  };

  const varianter = [];
  for (const g0 of HP.genomgangar) {
    if (!g0.variant) fel.push(`${g0.id}: saknar variant (andra uppsättning indata)`);
    varianter.push([g0, '']);
    if (g0.variant) varianter.push([{ ...g0, indata: { ...g0.indata, ...g0.variant } }, ' (variant)']);
  }
  for (const [g, namn] of varianter) {
    const f = (msg) => fel.push(`${g.id}${namn}: ${msg}`);
    let b;
    try {
      b = HP.genomgang.bygg(g);
    } catch (e) {
      f('kraschade: ' + e.message);
      continue;
    }

    // 1. Räknade värden
    const k = kontroller[g.id];
    if (!k) f('saknar oberoende kontroll i test/genomgang-kontroller.js');
    else {
      const vantat = k(g.indata);
      const a = Object.keys(b.v).sort(), c = Object.keys(vantat).sort();
      for (const n of a) if (!c.includes(n)) f(`värdet ${n} kontrolleras inte`);
      for (const n of c) if (!a.includes(n)) f(`kontrollen har ${n} men genomgången inte`);
      for (const n of a) if (c.includes(n) && !lika(b.v[n], vantat[n])) f(`${n}: genomgången säger ${b.v[n]}, kontrollen ${vantat[n] instanceof F ? vantat[n].toNumber() : vantat[n]}`);
    }

    // 2. Inga okontrollerade tal i texten
    const tillatna = new Set();
    const lagg = (x) => {
      if (x instanceof F) {
        lagg(Math.abs(x.n));
        lagg(x.d);
        lagg(x.toNumber());
        return;
      }
      if (Array.isArray(x)) return x.forEach(lagg);
      if (x && typeof x === 'object') return Object.values(x).forEach(lagg);
      if (typeof x !== 'number') return;
      // Bara exakta skrivsätt (talet och talet i procent). Avrundade tal måste finnas som egna kontrollerade värden.
      for (const y of [Math.abs(x), Math.abs(x) * 100]) for (let dec = 0; dec <= 4; dec++) if (HP.engine.isNice(y, dec)) tillatna.add(HP.fmt.num(y, dec).replace(/ /g, ''));
    };
    lagg(g.indata);
    lagg(b.v);
    lagg(g.fria || []);
    const allHtml = b.kort.map((x) => x.rubrik + ' ' + x.html).join(' ') + ' ' + g.titel + ' ' + g.ingress;
    // Skalstreck på diagramaxlar ritas av diagrammodulen och kontrolleras av diagramtestet.
    const text = allHtml.replace(/<text class="tick"[^>]*>[^<]*<\/text>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/(\d) (\d)/g, '$1$2');
    for (const tok of new Set(text.match(/\d+(?:,\d+)?/g) || [])) if (!tillatna.has(tok)) f(`talet ${tok} i texten är inte kontrollerat`);

    // 3. Stil och struktur
    for (const kort of b.kort) {
      // <p> (inte <path>); radbrytningar (<br>) delar ett stycke i separata rader, t.ex. NOG-påståenden.
      const rader = [...kort.html.matchAll(/<p(?=[\s>])[^>]*>([\s\S]*?)<\/p>/g)].flatMap((m) => m[1].split(/<br\s*\/?>/));
      for (const rad of rader) {
        const s = rad.replace(/<[^>]+>/g, '').trim();
        const meningar = s.split(/[.!?](?=\s|$)/).filter((x) => x.trim()).length;
        if (meningar > 3) f(`stycket har ${meningar} meningar (max 3): "${s.slice(0, 60)}…"`);
        if (s.length > 300) f(`stycket är ${s.length} tecken (max 300): "${s.slice(0, 60)}…"`);
      }
      const delar = kort.typ === 'fallor' ? [...kort.html.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => m[1]) : ['exempel', 'steg'].includes(kort.typ) ? [kort.html] : [];
      for (const del of delar) if ((del.match(/<p(?=[\s>])[^>]*>/g) || []).length > 4) f(`kortet "${kort.rubrik}" har för många stycken`);
    }
    const typer = b.kort.map((x) => x.typ);
    if (typer[0] !== 'exempel') f('börjar inte med ett vardagsexempel');
    if (typer.filter((t) => t === 'steg').length < 2) f('färre än 2 stegkort');
    if (!typer.includes('testa')) f('saknar "Testa själv" mitt i genomgången');
    if (typer.filter((t) => t === 'testa-slut').length !== 3) f('ska ha exakt 3 "Testa själv" i slutet');
    const regel = b.inn.regel.length;
    if (regel < 1 || regel > 3) f(`regeln har ${regel} rader (1–3)`);
    if (!b.inn.fallor.length) f('saknar vanliga fällor');
    for (const t of [...b.inn.testa, ...b.inn.steg.filter((s) => s.testa).map((s) => s.testa)]) if (!t.svar) f('en fråga saknar svar');
    if (!HP.findVariants(g.trana || {}).length) f('"Träna på det här området" hittar inga uppgifter');
    for (const o of g.omraden || []) if (!HP.OMRADEN[o]) f(`okänt område ${o}`);
    if (!g.ingress) f('saknar ingress');
  }

  // Täckning: varje område med mallar har en genomgång, varje uppgiftstyp får
  // en länk, och KVA och NOG har var sin strategigenomgång.
  for (const t of HP.templates) {
    if (!HP.genomgang.forOmrade(t.omrade).length) fel.push(`området ${t.omrade} (${t.delprov}) saknar genomgång`);
    if (!HP.genomgang.forUppgift(t).length) fel.push(`mallen ${t.id} får ingen länk till en genomgång`);
  }
  for (const g of HP.genomgangar)
    for (const [ord, ratt] of Object.entries(g.ordbank || {})) {
      const p = HP.ordbank.hamta(ord);
      if (!p) fel.push(`${g.id}: ordet ${ord} finns inte i ordbanken`);
      else if (p.ratt !== ratt) fel.push(`${g.id}: ${ord} betyder "${p.ratt}" i ordbanken, inte "${ratt}"`);
      else if (!JSON.stringify(HP.genomgang.bygg(g).kort).includes(ratt)) fel.push(`${g.id}: betydelsen av ${ord} nämns inte`);
    }
  for (const d of ['KVA', 'NOG', 'ORD', 'LÄS', 'MEK', 'ELF']) if (!HP.genomgangar.some((g) => g.strategi === d)) fel.push(`${d} saknar strategigenomgång`);
  return [...new Set(fel)];
}


if (!FILTER || 'genomgang'.includes(FILTER)) {
  const fel = testaGenomgangar();
  rows.push({ id: `genomgångar (${HP.genomgangar.length} st)`, niva: '-', fails: fel.map((e) => ({ seed: '-', errs: [e] })) });
  failed += fel.length;
}

// ---------- Verbalt: ordbank, ordkort, blindtest ----------
if (!FILTER || 'ord'.includes(FILTER) || FILTER.startsWith('ord')) {
  for (const [namn, fel] of [
    [`ordbank (${HP.ordbank.lista.length} ord)`, verbal.testaOrdbank(HP)],
    ['ordkort', verbal.testaOrdkort(HP)],
    ['blindtest ORD', verbal.testaBlindtest(HP, 'ORD')],
  ]) {
    rows.push({ id: namn, niva: '-', fails: fel.map((e) => ({ seed: '-', errs: [e] })) });
    failed += fel.length;
  }
}
if (!FILTER || 'elf'.includes(FILTER) || FILTER.startsWith('elf')) {
  for (const [namn, fel] of [
    [`textbank ELF (${HP.elfbank.texter.length} texter, ${HP.elfbank.fragor.length} frågor)`, verbal.testaElfbank(HP)],
    ['blindtest ELF (med och utan text)', verbal.testaBlindtest(HP, 'ELF')],
  ]) {
    rows.push({ id: namn, niva: '-', fails: fel.map((e) => ({ seed: '-', errs: [e] })) });
    failed += fel.length;
  }
}
if (!FILTER || 'mek'.includes(FILTER) || FILTER.startsWith('mek')) {
  for (const [namn, fel] of [
    [`MEK-bank (${HP.mekbank.lista.length} uppgifter)`, verbal.testaMekbank(HP)],
    ['blindtest MEK', verbal.testaBlindtest(HP, 'MEK')],
  ]) {
    rows.push({ id: namn, niva: '-', fails: fel.map((e) => ({ seed: '-', errs: [e] })) });
    failed += fel.length;
  }
}
if (!FILTER || 'las'.includes(FILTER) || FILTER.startsWith('las')) {
  for (const [namn, fel] of [
    [`textbank LÄS (${HP.lasbank.texter.length} texter, ${HP.lasbank.fragor.length} frågor)`, verbal.testaLasbank(HP)],
    ['blindtest LÄS (med och utan text)', verbal.testaBlindtest(HP, 'LÄS')],
  ]) {
    rows.push({ id: namn, niva: '-', fails: fel.map((e) => ({ seed: '-', errs: [e] })) });
    failed += fel.length;
  }
}

// ---------- Delarna Matte/Svenska och sparad data ----------
if (!FILTER || 'delar'.includes(FILTER)) {
  for (const [namn, fel] of [
    ['delar (Matte/Svenska)', lagring.testaDelar(HP)],
    ['sparad statistik och prov', lagring.testaLagring(ROOT)],
  ]) {
    rows.push({ id: namn, niva: '-', fails: fel.map((e) => ({ seed: '-', errs: [e] })) });
    failed += fel.length;
  }
}

// ---------- Fel → förstå → gör om ----------
if (!FILTER || 'omtag'.includes(FILTER)) {
  const fel = omtag.testaOmtag(HP);
  rows.push({ id: 'fel → förstå → gör om', niva: '-', fails: fel.map((e) => ({ seed: '-', errs: [e] })) });
  failed += fel.length;
}

// ---------- Lösningar: känn igen typen ----------
if (!FILTER || 'losning'.includes(FILTER) || 'kombinatorik'.includes(FILTER)) {
  const fel = losning.testaKannaIgen(HP);
  rows.push({ id: 'känn igen typen (kombinatorik)', niva: '-', fails: fel.map((e) => ({ seed: '-', errs: [e] })) });
  failed += fel.length;
}

if (!FILTER || 'losning'.includes(FILTER) || 'snabbvag'.includes(FILTER)) {
  const fel = snabbvag.testaSnabbvagar(HP);
  rows.push({ id: 'snabbväg (HP)', niva: '-', fails: fel.map((e) => ({ seed: '-', errs: [e] })) });
  failed += fel.length;
}

if (!FILTER || 'losning'.includes(FILTER) || 'aritmetik'.includes(FILTER)) {
  const fel = aritmetik.testaAritmetik(HP);
  rows.push({ id: 'räknade värden i text', niva: '-', fails: fel.map((e) => ({ seed: '-', errs: [e] })) });
  if (!fel.length) rows.push({ info: `${aritmetik.STAT.kontrollerade} uträkningar omräknade`, niva: '' });
  failed += fel.length;
}

// ---------- Mallversioner: gamla prov återskapas exakt ----------
if (!FILTER || 'version'.includes(FILTER)) {
  const fel = require('./mallversioner.js').testa(HP);
  rows.push({ id: 'mallversion 1 oförändrad', niva: '-', fails: fel.map((e) => ({ seed: '-', errs: [e] })) });
  failed += fel.length;
}

// ---------- Externa källor ----------
if (!FILTER || 'kallor'.includes(FILTER) || 'riktiga'.includes(FILTER)) {
  const fel = kallor.testaRiktigaProv(ROOT);
  rows.push({ id: 'riktiga prov (länkar)', niva: '-', fails: fel.map((e) => ({ seed: '-', errs: [e] })) });
  failed += fel.length;
}
if (!FILTER || 'kallor'.includes(FILTER) || 'riktiga'.includes(FILTER)) {
  for (const [namn, f] of [
    [`riktiga texter (${HP.riktiga.las.texter.length + HP.riktiga.elf.texter.length} texter, ${HP.riktiga.las.fragor.length + HP.riktiga.elf.fragor.length} frågor)`, kallor.testaRiktigaTexter(HP, verbal)],
    ['blindtest LÄS-R (med och utan text)', verbal.testaBlindtest(HP, 'LÄS-R')],
    ['blindtest ELF-R (med och utan text)', verbal.testaBlindtest(HP, 'ELF-R')],
  ]) {
    rows.push({ id: namn, niva: '-', fails: f.map((e) => ({ seed: '-', errs: [e] })) });
    failed += f.length;
  }
}

// ---------- Nivåbanor ----------
if (!FILTER || 'banor'.includes(FILTER)) {
  const fel = banor.testaBanor(HP);
  rows.push({ id: 'nivåbanor', niva: '-', fails: fel.map((e) => ({ seed: '-', errs: [e] })) });
  failed += fel.length;
}

// ---------- Rapport ----------
const pad = (s, n) => String(s).padEnd(n);
console.log(`\nKör varje mall ${RUNS} gånger per nivå (${HP.templates.length} mallar laddade)\n`);
console.log(pad('Mall', 32) + pad('Nivå', 12) + 'Resultat');
console.log('-'.repeat(70));
for (const r of rows) {
  if (r.info) {
    console.log(pad('', 32) + pad(r.niva, 12) + r.info);
    continue;
  }
  console.log(pad(r.id, 32) + pad(r.niva, 12) + (r.fails.length ? `FEL i ${r.fails.length} körningar` : 'OK'));
  for (const f of r.fails.slice(0, 3)) {
    console.log(`    seed ${f.seed}: ${[...new Set(f.errs)].join('; ')}`);
    if (f.task) {
      console.log(`      fråga: ${(f.task.fraga || f.task.kvantitetI || '').replace(/<[^>]+>/g, ' ').slice(0, 120)}`);
      console.log(`      params: ${JSON.stringify(f.task.params)}`);
    }
  }
}
for (const p of problems) console.log('PROBLEM: ' + p);
console.log('-'.repeat(70));
const ok = failed === 0 && problems.length === 0;
console.log(ok ? `ALLT OK – ${total} uppgifter kontrollerade.` : `MISSLYCKADES – ${failed} felaktiga körningar, ${problems.length} övriga problem.`);
process.exit(ok ? 0 : 1);
