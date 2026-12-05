/*
 * Uppdelningen i Matte/Svenska får inte röra sparad statistik eller
 * provhistorik. Testet laddar progress.js mot ett låtsas-localStorage med
 * data i det gamla formatet och kontrollerar att
 *  - allt läses som förut och att delarna summerar till helheten,
 *  - läsning och filtrering per del aldrig skriver något,
 *  - nya försök läggs till utan att de gamla ändras,
 *  - lagringsnycklarna bara används i progress.js.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const NYCKLAR = { forsok: 'hp-plattform:v1', prov: 'hp-plattform:prov:v1', pagaende: 'hp-plattform:prov-pagaende' };

function fixtur() {
  const forsok = [];
  const dp = [['XYZ', 'procent'], ['KVA', 'algebra'], ['NOG', 'alder'], ['DTK', 'dtk-tabell'], ['ORD', 'ord-framande'], ['ORD', 'ord-svenska']];
  for (let i = 0; i < 60; i++) {
    const [delprov, omrade] = dp[i % dp.length];
    forsok.push({ t: 1700000000000 + i * 60000, mall: 'm' + (i % 7), delprov, omrade, niva: 1 + (i % 3), seed: i, ratt: i % 3 !== 0, tidMs: 20000 + i, lage: i % 2 ? 'fri' : 'smart' });
  }
  const prov = [
    { id: 'prov-1', t: 1700000100000, pass: { id: 'kvant', namn: 'Kvantitativt provpass', delar: { XYZ: 1 }, minuter: 55 }, seed: 1, uppgifter: [{ mall: 'm', delprov: 'XYZ', ratt: true }] },
    { id: 'prov-2', t: 1700000200000, pass: { id: 'anpassat', namn: 'Anpassat pass', delar: { ORD: 1 }, minuter: 2 }, seed: 2, uppgifter: [{ mall: 'm', delprov: 'ORD', ratt: false }] },
  ];
  return {
    [NYCKLAR.forsok]: JSON.stringify({ version: 1, forsok }),
    [NYCKLAR.prov]: JSON.stringify({ version: 1, prov }),
    'hp-plattform:installningar': JSON.stringify({ delprov: 'KVA', omrade: '', niva: 0 }),
  };
}

function testaLagring(ROOT) {
  const fel = [];
  const data = fixtur();
  const fore = { ...data };
  const skrivningar = [];
  const localStorage = {
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => {
      skrivningar.push(k);
      data[k] = String(v);
    },
    removeItem: (k) => {
      skrivningar.push(k);
      delete data[k];
    },
  };
  const ctx = { localStorage, console, Date, JSON, Math };
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  for (const f of ['js/core/registry.js', 'js/core/delar.js', 'js/progress.js']) vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f });
  const HP = ctx.HP;

  const helt = HP.progress.stats();
  const kvant = HP.progress.stats({ del: 'kvant' });
  const verbal = HP.progress.stats({ del: 'verbal' });
  if (helt.totalt.antal !== 60) fel.push(`gammal statistik läses inte: ${helt.totalt.antal} försök i stället för 60`);
  if (kvant.totalt.antal + verbal.totalt.antal !== helt.totalt.antal) fel.push('Matte + Svenska summerar inte till helheten');
  if (kvant.totalt.ratt + verbal.totalt.ratt !== helt.totalt.ratt) fel.push('rätt svar per del summerar inte till helheten');
  if (verbal.totalt.antal !== 20 || Object.keys(verbal.perDelprov).join() !== 'ORD') fel.push('Svenska-statistiken innehåller fel delprov');
  if (Object.keys(kvant.perDelprov).some((d) => HP.delFor(d) !== 'kvant')) fel.push('Matte-statistiken innehåller verbala delprov');
  if (HP.progress.all().length !== 60) fel.push('alla försök finns inte kvar');
  if (HP.provHistorik.alla().length !== 2) fel.push('provhistoriken läses inte');
  const delar = HP.provHistorik.alla().map(HP.delForProv);
  if (delar.join() !== 'kvant,verbal') fel.push(`äldre prov får fel del: ${delar}`);
  if (skrivningar.length) fel.push(`läsning skrev till lagringen: ${skrivningar.join(', ')}`);
  for (const k of Object.keys(fore)) if (data[k] !== fore[k]) fel.push(`${k} ändrades av att bara läsa`);

  // Ett nytt försök läggs till sist; de gamla är oförändrade.
  HP.progress.record({ mall: 'ord-fack', delprov: 'ORD', omrade: 'ord-fack', niva: 2, seed: 5 }, true, 1234, 'fri');
  const efter = JSON.parse(data[NYCKLAR.forsok]);
  if (efter.version !== 1 || efter.forsok.length !== 61) fel.push('nytt försök sparades inte i samma format');
  if (JSON.stringify(efter.forsok.slice(0, 60)) !== JSON.stringify(JSON.parse(fore[NYCKLAR.forsok]).forsok)) fel.push('gamla försök ändrades när ett nytt sparades');
  if (data[NYCKLAR.prov] !== fore[NYCKLAR.prov]) fel.push('provhistoriken ändrades när ett träningsförsök sparades');

  // Nycklarna för statistik och prov används bara i progress.js.
  const js = [];
  const lista = (d) => fs.readdirSync(d, { withFileTypes: true }).forEach((e) => (e.isDirectory() ? lista(path.join(d, e.name)) : e.name.endsWith('.js') && js.push(path.join(d, e.name))));
  lista(path.join(ROOT, 'js'));
  for (const f of js) {
    const rel = path.relative(ROOT, f).split(path.sep).join('/');
    const s = fs.readFileSync(f, 'utf8');
    if (rel !== 'js/progress.js') for (const k of Object.values(NYCKLAR)) if (s.includes(`'${k}'`)) fel.push(`${rel} använder lagringsnyckeln ${k}`);
    if (/localStorage\.clear\(/.test(s)) fel.push(`${rel} tömmer hela localStorage`);
  }
  return fel;
}

/** Varje delprov hör till exakt en del, och allt som filtreras per del håller sig inom delen. */
function testaDelar(HP) {
  const fel = [];
  for (const d of Object.keys(HP.DELPROV)) if (!HP.delFor(d)) fel.push(`delprovet ${d} hör inte till någon del`);
  const alla = Object.values(HP.DELAR).flatMap((x) => x.delprov);
  if (new Set(alla).size !== alla.length) fel.push('ett delprov ligger i två delar');
  for (const t of HP.templates) if (!HP.delFor(t.delprov)) fel.push(`mallen ${t.id} hör inte till någon del`);
  for (const p of Object.values(HP.PROVPASS)) {
    if (p.del === 'helt') {
      // Helt prov: båda delarna
      for (const del of Object.keys(HP.DELAR)) if (!Object.keys(p.delar).some((d) => HP.delFor(d) === del)) fel.push(`helt prov saknar ${del}`);
    } else if (!HP.DELAR[p.del]) fel.push(`provpasset ${p.id} saknar del`);
    else for (const d of Object.keys(p.delar)) if (HP.delFor(d) !== p.del) fel.push(`provpasset ${p.id} innehåller ${d} från fel del`);
  }
  for (const g of HP.genomgangar) {
    const del = HP.genomgang.delFor(g);
    if (!HP.DELAR[del]) fel.push(`genomgången ${g.id} hör inte till en enda del (${del})`);
  }
  if (fel.length) return fel; // resten förutsätter en giltig uppdelning
  // Smart träning inom en del väljer bara den delens uppgifter
  const rng = HP.createRng(99);
  for (const del of Object.keys(HP.DELAR)) {
    for (let i = 0; i < 200; i++) {
      const v = HP.adaptiv.valj([], rng, { del });
      if (HP.delFor(v.template.delprov) !== del) {
        fel.push(`smart träning i ${del} valde ${v.template.delprov}`);
        break;
      }
    }
  }
  // Även repetition av fel svar håller sig inom delen
  const hist = [];
  const kvantMall = HP.templates.find((t) => t.delprov === 'XYZ');
  for (let i = 0; i < 30; i++) hist.push({ t: i, mall: kvantMall.id, delprov: 'XYZ', omrade: kvantMall.omrade, niva: 1, seed: i, ratt: false, tidMs: 1000, lage: 'smart' });
  for (let i = 0; i < 100; i++) {
    const v = HP.adaptiv.valj(hist, rng, { del: 'verbal' });
    if (HP.delFor(v.template.delprov) !== 'verbal') {
      fel.push('repetition i Svenska tog en matteuppgift');
      break;
    }
  }
  return fel;
}

module.exports = { testaLagring, testaDelar };
