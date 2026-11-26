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
    return text.includes(t.heltalAvSammanhang) ? [] : [`mallen hänvisar till sammanhanget "${t.heltalAvSammanhang}", men det står inte i texten`];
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
    { id: 'stort', delar: { XYZ: 40, KVA: 25, NOG: 12, DTK: 30 }, minuter: 150 }, // fler uppgifter än mallar
    { id: 'nog-dtk', delar: { NOG: 6, DTK: 7 }, minuter: 20 },
    { id: 'en-dtk', delar: { DTK: 1 }, minuter: 2 },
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
