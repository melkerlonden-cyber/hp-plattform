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

const problems = [];

// Alla mallfiler måste vara inkluderade i index.html.
function listFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? listFiles(path.join(dir, e.name)) : [path.join(dir, e.name)]
  );
}
for (const f of listFiles(path.join(ROOT, 'js', 'templates'))) {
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

function checkTask(t, task) {
  const errs = checkFigure(t, task);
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

// ---------- Kör ----------
const rows = [];
let total = 0;
let failed = 0;

for (const t of HP.templates) {
  if (FILTER && !t.id.includes(FILTER)) continue;
  const bokstavsMall = t.delprov === 'KVA' || t.delprov === 'NOG';
  const letters = t.delprov === 'NOG' ? { A: 0, B: 0, C: 0, D: 0, E: 0 } : { A: 0, B: 0, C: 0, D: 0 };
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
      const errs = checkTask(t, task);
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

  const konfig = [
    ...Object.values(HP.PROVPASS).filter((p) => ex.tillganglig(p)),
    { id: 'litet', delar: { XYZ: 1 }, minuter: 2 },
    { id: 'bara-kva', delar: { XYZ: 0, KVA: 4 }, minuter: 6 },
    { id: 'stort', delar: { XYZ: 40, KVA: 25 }, minuter: 90 }, // fler uppgifter än mallar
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
        if (a === b && u[j].niva < u[j - 1].niva) f(`${u[j].delprov}: svårigheten sjunker vid uppgift ${j + 1}`);
      }

      // Inga dubbletter: varken samma referens eller samma uppgiftstext
      if (new Set(u.map((x) => `${x.mall}|${x.niva}|${x.seed}`)).size !== u.length) f('samma uppgift förekommer två gånger');
      if (new Set(prov.tasks.map(ex.textNyckel)).size !== u.length) f('två uppgifter har identisk text');

      // Samma mall används inte två gånger när det finns tillräckligt många mallar
      for (const d of ex.ORDNING) {
        const mallar = u.filter((x) => x.delprov === d).map((x) => x.mall);
        const tillgangliga = HP.templates.filter((t) => t.delprov === d).length;
        if (mallar.length <= tillgangliga && new Set(mallar).size !== mallar.length) f(`${d}: samma mall används flera gånger`);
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
