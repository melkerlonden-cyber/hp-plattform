#!/usr/bin/env node
/*
 * Blindtest av verbala uppgifter.
 *
 * En separat agent (eller människa) som inte ser facit svarar på alla
 * uppgifter. Svaren sparas i test/blindtest/<delprov>.json tillsammans med en
 * hash av uppgiften. Testskriptet kräver att varje uppgift har ett blindsvar
 * som är rätt och säkert, och att uppgiften inte har ändrats efteråt.
 *
 *   node test/blindtest/blindtest.js fragor ORD ut.txt [--alla]
 *        Skriver frågorna (utan facit) som behöver testas. Alternativens
 *        ordning blandas med uppgiftens hash, så rätt svar står inte först.
 *   node test/blindtest/blindtest.js importera ORD svar.json ut.txt.nr.json
 *        svar.json: { "<nr>": { "svar": "A".."E", "saker": true|false } }
 *        Sparar svaren (som alternativtext) i test/blindtest/ORD.json.
 *   node test/blindtest/blindtest.js status ORD
 *        Visar vilka uppgifter som saknar blindsvar, är ändrade eller fel.
 */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', '..');
const BOKSTAVER = 'ABCDE';

function laddaHP() {
  if (globalThis.HP && globalThis.HP.ordbank) return globalThis.HP;
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  for (const m of html.matchAll(/<script\s+src="([^"]+)"([^>]*)><\/script>/g)) if (!/data-ui/.test(m[2])) require(path.join(ROOT, m[1]));
  return globalThis.HP;
}

/** Alla blindtestbara enheter för ett delprov: { id, hash, fraga, text, alternativ[], ratt }. */
function enheter(HP, delprov) {
  if (delprov === 'ORD') {
    return HP.ordbank.lista.map((p) => ({
      id: p.id,
      hash: HP.ordbank.hash(p),
      fraga: p.ord,
      text: '',
      alternativ: [p.ratt, ...p.distraktorer.map((d) => d.text)],
      ratt: p.ratt,
    }));
  }
  if (HP.verbalbank && HP.verbalbank[delprov]) return HP.verbalbank[delprov].enheter();
  throw new Error('okänt delprov ' + delprov);
}

/** Deterministisk blandning utifrån hashen, så att rätt svar inte alltid står först. */
function ordning(enhet) {
  let h = 0;
  for (const c of enhet.hash + enhet.id) h = (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0;
  const idx = enhet.alternativ.map((_, i) => i);
  for (let i = idx.length - 1; i > 0; i--) {
    h = (Math.imul(h, 1103515245) + 12345) >>> 0;
    const j = h % (i + 1);
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  return idx.map((i) => enhet.alternativ[i]);
}

const filFor = (delprov) => path.join(__dirname, `${delprov.replace('Ä', 'A')}.json`);
const lasSvar = (delprov) => (fs.existsSync(filFor(delprov)) ? JSON.parse(fs.readFileSync(filFor(delprov), 'utf8')) : {});

/** Problem per enhet: saknas, ändrad, fel, osäker. */
function granska(HP, delprov) {
  const sparat = lasSvar(delprov);
  const fel = [];
  for (const e of enheter(HP, delprov)) {
    const s = sparat[e.id];
    if (!s) fel.push({ id: e.id, orsak: 'saknar blindsvar' });
    else if (s.hash !== e.hash) fel.push({ id: e.id, orsak: 'har ändrats efter blindtestet' });
    else if (s.svar !== e.ratt) fel.push({ id: e.id, orsak: `blindsvaret var "${s.svar}", facit "${e.ratt}"` });
    else if (!s.saker) fel.push({ id: e.id, orsak: 'blindtestaren var osäker' });
  }
  return fel;
}

function main() {
  const [cmd, delprov, fil, flagga] = process.argv.slice(2);
  const HP = laddaHP();
  const alla = enheter(HP, delprov);
  if (cmd === 'fragor') {
    const att = flagga === '--alla' ? alla : alla.filter((e) => granska(HP, delprov).some((f) => f.id === e.id));
    const rader = [];
    const nyckel = {};
    att.forEach((e, i) => {
      const nr = String(i + 1);
      nyckel[nr] = e.id;
      if (e.text) rader.push(`=== ${nr} ===\n${e.text}`);
      rader.push(`${nr}. ${e.fraga}`);
      ordning(e).forEach((a, k) => rader.push(`   ${BOKSTAVER[k]}) ${a}`));
      rader.push('');
    });
    fs.writeFileSync(fil, rader.join('\n'));
    // Nyckeln (nummer → id) innehåller inget facit.
    fs.writeFileSync(fil + '.nr.json', JSON.stringify(nyckel));
    console.log(`${att.length} uppgifter skrivna till ${fil}`);
  } else if (cmd === 'importera') {
    const svar = JSON.parse(fs.readFileSync(fil, 'utf8'));
    const nyckel = JSON.parse(fs.readFileSync(flagga, 'utf8'));
    const sparat = lasSvar(delprov);
    let n = 0;
    for (const [nr, s] of Object.entries(svar)) {
      const e = alla.find((x) => x.id === nyckel[nr]);
      if (!e) continue;
      const valt = ordning(e)[BOKSTAVER.indexOf(String(s.svar).trim().toUpperCase())];
      sparat[e.id] = { hash: e.hash, svar: valt === undefined ? null : valt, saker: !!s.saker };
      n++;
    }
    // Ta bort svar för uppgifter som inte längre finns
    const finns = new Set(alla.map((e) => e.id));
    const sorterat = Object.fromEntries(Object.keys(sparat).filter((k) => finns.has(k)).sort().map((k) => [k, sparat[k]]));
    fs.writeFileSync(filFor(delprov), JSON.stringify(sorterat, null, 1) + '\n');
    console.log(`${n} svar importerade till ${filFor(delprov)}`);
  } else if (cmd === 'status') {
    const fel = granska(HP, delprov);
    for (const f of fel) console.log(`${f.id}: ${f.orsak}`);
    console.log(`${alla.length - fel.length}/${alla.length} godkända`);
  } else {
    console.log('Användning: fragor|importera|status <delprov> …');
  }
}

module.exports = { enheter, ordning, granska, laddaHP };
if (require.main === module) main();
