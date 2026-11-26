/*
 * Oberoende kontroller av alla räknade värden i genomgångarna.
 *
 * Varje funktion får genomgångens indata och räknar fram samma nycklar som
 * genomgångens berakna() – men på ett eget sätt (uppräkning av utfall,
 * sökning, stickprov). Testet kräver att nycklarna är exakt desamma och att
 * alla värden stämmer.
 */
'use strict';

const { _kvaFromSamples: kvaFromSamples } = require('./checkers.js');

/** Exakt sannolikhet som bråk [gynnsamma, alla] genom att räkna upp utfall. */
function rakna(utfall, gynnsamt) {
  let g = 0;
  for (const u of utfall) if (gynnsamt(u)) g++;
  return { t: g, n: utfall.length, v: g / utfall.length };
}
/** Alla följder av längd k ur mängden m. */
function foljder(m, k) {
  if (k === 0) return [[]];
  return foljder(m, k - 1).flatMap((f) => m.map((x) => [...f, x]));
}
/** Ordnade par av olika element ur en lista (dragning utan återläggning). */
function parUtan(lista) {
  const ut = [];
  lista.forEach((a, i) => lista.forEach((b, j) => i !== j && ut.push([a, b])));
  return ut;
}
const kulor = (roda, bla) => [...Array(roda).fill('r'), ...Array(bla).fill('b')];
const tarning = (s) => Array.from({ length: s }, (_, i) => i + 1);

/** Söker hur många som är med i båda grupperna (inklusion–exklusion genom prövning). */
function bada(total, a, b, ingen) {
  for (let x = 0; x <= Math.min(a, b); x++) if (a - x + (b - x) + x + ingen === total) return x;
  throw new Error('ingen lösning');
}

/** Avgör KVA-svar för två uttryck över tillåtna x (stickprov). */
function kva(f, g, villkor) {
  const xs = [];
  for (let i = -400; i <= 400; i++) xs.push(i / 20, i / 7, i * 3);
  return kvaFromSamples(xs.filter(villkor).map((x) => [f(x), g(x)]));
}

module.exports = {
  sannolikhet(d) {
    const f = d.fika;
    const b = bada(f.personer, f.kaffe, f.te, f.varken);
    const mynt = ['k', 'g'];
    const tar = tarning(d.tarning);
    const pase = kulor(d.pase.roda, d.pase.bla);
    const pase2 = kulor(d.pase2.roda, d.pase2.bla);
    const kl = d.klass;
    const sexa = (x) => x === d.tarning;
    const ingenSexa1 = rakna(tar, (x) => !sexa(x));
    const ingenSexa2 = rakna(foljder(tar, 2), (u) => !u.some(sexa));
    const ingenSexa3 = rakna(foljder(tar, d.kast), (u) => !u.some(sexa));
    const tvaRoda = rakna(parUtan(pase), ([a, c]) => a === 'r' && c === 'r');
    const tvaRodaMed = rakna(foljder(pase, 2), ([a, c]) => a === 'r' && c === 'r');
    const tvaBla = rakna(parUtan(pase2), ([a, c]) => a === 'b' && c === 'b');
    return {
      dricker: f.personer - f.varken,
      summa: f.kaffe + f.te,
      bada: b,
      baraKaffe: f.kaffe - b,
      baraTe: f.te - b,
      pBada: b / f.personer,
      pEller: (f.personer - f.varken) / f.personer,
      pKrona: rakna(mynt, (x) => x === 'k').v,
      pSexa: rakna(tar, sexa).v,
      pKronaSexa: rakna(foljder(mynt, 1).flatMap((m) => tar.map((t) => [m[0], t])), ([m, t]) => m === 'k' && sexa(t)).v,
      pTvaKrona: rakna(foljder(mynt, 2), (u) => u.every((x) => x === 'k')).v,
      pIngenKrona: rakna(foljder(mynt, 3), (u) => !u.includes('k')).v,
      pMinstEnKrona: rakna(foljder(mynt, 3), (u) => u.includes('k')).v,
      fallaSumma: (f.kaffe + f.te) / f.personer,
      paseTotalt: pase.length,
      paseRoda2: d.pase.roda - 1,
      paseTotalt2: pase.length - 1,
      pTvaRoda: tvaRoda.v,
      pTvaRodaFel: tvaRodaMed.v,
      pIngenSexa1: ingenSexa1.v,
      pIngenSexa2: ingenSexa2.v,
      pNaiv: 2 / d.tarning,
      pMinstEnSexa2: 1 - ingenSexa2.v,
      klassSpelar: kl.elever - kl.inget,
      klassSumma: kl.fotboll + kl.handboll,
      klassBada: bada(kl.elever, kl.fotboll, kl.handboll, kl.inget),
      p2Totalt: pase2.length,
      p2Bla2: d.pase2.bla - 1,
      p2Totalt2: pase2.length - 1,
      p2Taljare: tvaBla.t,
      p2Namnare: tvaBla.n,
      p2Svar: tvaBla.v,
      pIngenSexa3: ingenSexa3.v,
      pMinstEnSexa3: 1 - ingenSexa3.v,
    };
  },

  'kva-strategi'(d) {
    const halv = d.halv[0] / d.halv[1];
    return {
      halv,
      testtal2: d.testtal * d.testtal,
      halv2: halv * halv,
      halv3: halv * halv * halv,
      vanligt2: d.vanligt * d.vanligt,
      vanligt3: d.vanligt * d.vanligt * d.vanligt,
      testtalGanger: d.vanligt * d.testtal,
      negativt2: d.negativt * d.negativt,
      negativt3: d.negativt * d.negativt * d.negativt,
      inv2: 1 / d.vanligt,
      invHalv: 1 / halv,
      heltal: [d.heltalMellan[0] + 1].find((x) => Number.isInteger(x) && x > d.heltalMellan[0] && x < d.heltalMellan[1] && x + 1 >= d.heltalMellan[1]),
      ett2: d.ett * d.ett,
      ett2x: d.vanligt * d.ett,
      svarNegativ: kva((x) => x * x, (x) => x * x * x, (x) => x < 0),
      svarMellan: kva((x) => x, (x) => x * x, (x) => x > 0 && x < 1),
      svarFri: kva((x) => x * x, (x) => d.vanligt * x, () => true),
      // vid x = 1/2: I = x³, II = x² → II större
      svarInline: kvaFromSamples([[halv ** 3, halv ** 2]]),
    };
  },
};
