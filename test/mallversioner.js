/*
 * Mallversioner: sparade prov återskapas från (mall, nivå, seed). När en mall ändras
 * får den en ny version, och referenser utan version (eller med en äldre) måste ge
 * exakt samma uppgift som innan. test/fixtures/mall-v1.json har fingeravtryck av
 * version 1 för alla kvantitativa mallar, tagna innan mallarna ändrades.
 *
 *   node test/mallversioner.js spara   – skriv om fingeravtrycken (bara när en mall är ny)
 */
'use strict';
const fs = require('fs');
const path = require('path');

const FIL = path.join(__dirname, 'fixtures', 'mall-v1.json');
const SEEDS = 40;

function fnv(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0;
  return h.toString(36);
}

const fingeravtryck = (t) =>
  JSON.stringify([t.fraga, t.info, t.kvantitetI, t.kvantitetII, t.alternativ.map((a) => a.html), t.rattIndex, t.figur, t.diagram]);

const kvantMallar = (HP) => HP.templates.filter((t) => !t.verbal && t.delprov !== 'DTK');

/** { mallId: { niva: hash } } för version 1. */
function berakna(HP, version = 1) {
  const ut = {};
  for (const t of kvantMallar(HP)) {
    ut[t.id] = {};
    for (const niva of t.nivaer) {
      if (version === 1 && niva > 3) continue; // nivå 4 finns inte i version 1
      const delar = [];
      for (let seed = 1; seed <= SEEDS; seed++) delar.push(fingeravtryck(HP.generateTask(t, { niva, seed, version })));
      ut[t.id][niva] = fnv(delar.join('\n'));
    }
  }
  return ut;
}

/** Fel för mallar vars version 1 inte längre ger samma uppgifter. */
function testa(HP) {
  const fel = [];
  const sparat = JSON.parse(fs.readFileSync(FIL, 'utf8'));
  const nu = berakna(HP, 1);
  for (const [id, nivaer] of Object.entries(sparat)) {
    if (!nu[id]) {
      fel.push(`${id}: mallen finns inte längre (gamla prov kan inte återskapas)`);
      continue;
    }
    for (const [niva, h] of Object.entries(nivaer)) {
      if (nu[id][niva] !== h) fel.push(`${id} nivå ${niva}: version 1 ger inte längre samma uppgifter – lägg ändringen i en ny version`);
    }
  }
  // Sparade prov: referenser utan v (från före versionerna) återskapas som version 1,
  // och nya prov sparar uppgiftens version.
  for (const t of kvantMallar(HP).filter((x) => (x.version || 1) >= 2)) {
    const niva = Math.max(...t.nivaer.filter((n) => n <= 3));
    for (let seed = 1; seed <= 5; seed++) {
      const gammal = fingeravtryck(HP.exam.bygg({ mall: t.id, niva, seed }));
      if (gammal !== fingeravtryck(HP.generateTask(t, { niva, seed, version: 1 }))) {
        fel.push(`${t.id}: ett gammalt prov (utan version) återskapas inte som version 1`);
        break;
      }
    }
  }
  const prov = HP.exam.skapa({ namn: 'test', delar: { XYZ: 12, KVA: 10 } }, 4711);
  prov.uppgifter.forEach((ref, i) => {
    if (ref.v !== prov.tasks[i].version) fel.push(`provreferens ${i + 1} (${ref.mall}) saknar uppgiftens version`);
  });
  return fel;
}

module.exports = { testa, berakna };

if (require.main === module && process.argv[2] === 'spara') {
  const HP = require('./blindtest/blindtest.js').laddaHP();
  const ut = berakna(HP, 1);
  fs.writeFileSync(FIL, JSON.stringify(ut, null, 1) + '\n');
  console.log(`${Object.keys(ut).length} mallar sparade i ${FIL}`);
}
