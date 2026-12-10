/*
 * Kontroll av räknade värden i löptext: varje aritmetisk kedja "a · b + c = d" i
 * lösningar, snabbvägar och "Känn igen typen" räknas om. Fångar handskrivna eller
 * felräknade mellanled som facitkontrollen inte ser (den kollar bara rätt svar).
 *
 * Bara rena talkedjor räknas om (tal, + − · × /, parenteser, bråk, potenser).
 * Avrundade värden (≈) och kedjor med bokstäver eller enheter mitt i hoppas över.
 */
'use strict';
const STAT = { kontrollerade: 0 };

/** HTML → text där bråk blir (a)/(b) och potenser ^. */
function tillText(html) {
  return String(html)
    .replace(/<span class="frac"><span class="frac-n">([\s\S]*?)<\/span><span class="frac-d">([\s\S]*?)<\/span><\/span>/g, '(($1)/($2))')
    .replace(/<sup>([^<]*)<\/sup>/g, '^($1)')
    .replace(/²/g, '^(2)')
    .replace(/³/g, '^(3)')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/(\d)[    ](?=\d{3}(?!\d))/g, '$1') // tusentalsavgränsare
    .replace(/−/g, '-');
}

const TAL = /^\s*(-?\d+(?:,\d+)?)(\s*%)?(?![\d,]*\s*(?:[·×/^(]|[+-]\s*[\d(]|(?:med )?rest))/; // ett ensamt tal (inte början på ett nytt uttryck, inte division med rest)
const UTTRYCK = /[\d\s+\-·×/(),^%]+$/;

function rakna(uttr) {
  const js = uttr
    .replace(/,/g, '.')
    .replace(/(\d+(?:\.\d+)?)\s*%/g, '($1/100)')
    .replace(/[·×]/g, '*')
    .replace(/\^/g, '**');
  if (js.includes('%')) return null;
  if (!/[*+\-/]/.test(js.replace(/^\s*-/, ''))) return null; // bara ett tal
  if (/^[\s*/+)]|[*/+\-(]\s*$/.test(js)) return null;
  try {
    // eslint-disable-next-line no-new-func
    const v = Function(`"use strict"; return (${js});`)();
    return Number.isFinite(v) ? v : null;
  } catch (e) {
    return null;
  }
}

/** Alla "uttryck = tal" i en text som inte stämmer. */
function felaktigaKedjor(html) {
  const fel = [];
  const text = tillText(html);
  const delar = text.split(/=(?![=])/);
  for (let i = 0; i + 1 < delar.length; i++) {
    if (/[≈<>≠]\s*$/.test(delar[i])) continue;
    const m = UTTRYCK.exec(delar[i]);
    const h = TAL.exec(delar[i + 1]);
    if (!m || !h) continue;
    let uttr = m[0].trim();
    // Ta inte med en ensam inledande parentes som hör till text före (t.ex. "(I = …").
    while (uttr && (uttr.split('(').length !== uttr.split(')').length)) {
      if (uttr.split('(').length > uttr.split(')').length) uttr = uttr.replace(/^[^(]*\(/, '');
      else break;
    }
    const v = rakna(uttr);
    if (v === null) continue;
    STAT.kontrollerade++;
    const procent = !!h[2];
    const vantat = +h[1].replace(',', '.') / (procent ? 100 : 1);
    const dec = (h[1].split(',')[1] || '').length + (procent ? 2 : 0);
    const tol = dec ? 0.5 * 10 ** -dec + 1e-9 : 1e-9;
    if (Math.abs(v - vantat) > tol) fel.push(`"${uttr} = ${h[1]}${h[2] || ''}" men det blir ${Math.round(v * 1e6) / 1e6}`);
  }
  return fel;
}

/** Alla texter i en uppgift som visar uträkningar. */
function uttrakningsTexter(task) {
  return [...(task.losning || []), ...(task.snabbvag ? task.snabbvag.steg : []), task.kannaIgen ? task.kannaIgen.text : '', ...task.alternativ.map((a) => a.misstag || '')];
}

/**
 * Motexempel i lösningar måste uppfylla uppgiftens villkor (de var tidigare handskrivna
 * och kunde bryta mot en slumpad gräns).
 */
function exempelUppfyllerVillkor(task) {
  const fel = [];
  if (task.mall !== 'nog-alder') return fel;
  const text = task.losning.join(' ');
  const m = /Anna kan vara t\.ex\. (\d+) eller (\d+) år \(och Bo (\d+) eller (\d+)\)/.exec(text);
  if (!m) return fel;
  const [a1, a2, b1, b2] = m.slice(1).map(Number);
  const g = +(/Anna är äldre än (\d+) år/.exec(task.pastaende1 + ' ' + task.pastaende2) || [])[1];
  const f = (x) => fel.push(`nog-alder seed ${task.seed}: ${x}`);
  if (!(a1 > g && a2 > g)) f(`exemplen ${a1}/${a2} år uppfyller inte "äldre än ${g} år"`);
  if (a1 !== 2 * b1 || a2 !== 2 * b2) f('exemplen uppfyller inte "dubbelt så gammal"');
  if (a1 === a2) f('exemplen är samma ålder');
  return fel;
}

function testaAritmetik(HP, korningar = 200) {
  const fel = [];
  for (const t of HP.templates.filter((x) => !x.verbal)) {
    for (const niva of t.nivaer) {
      for (let i = 0; i < korningar; i++) {
        const task = HP.generateTask(t, { niva, seed: 4000 + i * 11 + niva });
        for (const s of uttrakningsTexter(task)) for (const e of felaktigaKedjor(s)) fel.push(`${t.id} nivå ${niva} seed ${task.seed}: ${e}`);
        fel.push(...exempelUppfyllerVillkor(task));
      }
    }
  }
  for (const g of HP.genomgangar) {
    for (const d of [g.indata, g.variant ? { ...g.indata, ...g.variant } : null].filter(Boolean)) {
      const b = HP.genomgang.bygg({ ...g, indata: d });
      for (const k of b.kort) for (const e of felaktigaKedjor(k.html.replace(/<svg[\s\S]*?<\/svg>/g, ' '))) fel.push(`genomgång ${g.id}: ${e}`);
    }
  }
  return [...new Set(fel)];
}

module.exports = { testaAritmetik, exempelUppfyllerVillkor, felaktigaKedjor, tillText, STAT };
