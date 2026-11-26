/*
 * Oberoende kontroller av facit.
 *
 * Varje funktion får mallens params (och nivå) och räknar fram rätt svar på
 * egen hand, skrivet separat från mallens generate(). Returnera:
 *   - ett tal eller HP.Frac för XYZ-mallar med talsvar
 *   - en nyckelsträng (t.ex. 'pow:2:5') för uttryckssvar
 *   - en bokstav 'A' | 'B' | 'C' | 'D' för KVA-mallar
 *
 * För KVA används där det går "brute force": kvantiteterna räknas ut för
 * många tillåtna värden och svaret avgörs av vad som faktiskt händer.
 */
'use strict';

/** Avgör KVA-svar från par av (I, II)-värden. */
function kvaFromSamples(pairs, eps = 1e-9) {
  let gt = false;
  let lt = false;
  let eq = false;
  for (const [a, b] of pairs) {
    if (!Number.isFinite(a) || !Number.isFinite(b)) continue;
    const tol = eps * Math.max(1, Math.abs(a), Math.abs(b));
    if (a - b > tol) gt = true;
    else if (b - a > tol) lt = true;
    else eq = true;
  }
  const n = gt + lt + eq;
  if (n !== 1) return 'D';
  return gt ? 'A' : lt ? 'B' : 'C';
}

/** Söker det heltal x i [-500, 500] som uppfyller ekvationen (vl(x) = hl(x)). */
function solveByScan(vl, hl) {
  const hits = [];
  for (let x = -500; x <= 500; x++) if (Math.abs(vl(x) - hl(x)) < 1e-9) hits.push(x);
  if (hits.length !== 1) throw new Error(`ekvationen har ${hits.length} heltalslösningar i sökintervallet`);
  return hits[0];
}

module.exports = {
  _kvaFromSamples: kvaFromSamples,

  'xyz-brak-addsub'(p) {
    return p.termer.reduce((acc, t) => acc + (t.s * t.n) / t.d, 0);
  },

  'xyz-brak-multdiv'(p) {
    if (p.op === 'mul') return (p.a / p.b) * (p.c / p.d);
    if (p.op === 'div') return p.a / p.b / (p.c / p.d);
    if (p.op === 'text') return p.N / (p.c / p.d);
    if (p.op === 'dubbel') return (1 / p.p + 1 / p.q) / (1 / p.r);
  },

  'xyz-ekvation-linjar'(p) {
    if (p.typ === 'axb') return solveByScan((x) => p.a * x + p.b, () => p.c);
    return solveByScan((x) => x / p.a + p.b, () => p.c);
  },

  'xyz-ekvation-parentes'(p) {
    if (p.typ === 'parentes') return solveByScan((x) => p.a * (x + p.b), (x) => p.c * x + p.d);
    return solveByScan((x) => (x + p.a) / p.b, (x) => (x - p.c) / p.d);
  },

  // ---------------- XYZ ----------------

  'xyz-procent-forandring'(p) {
    if (p.typ === 'enkel') return p.start * (1 + p.p / 100);
    if (p.typ === 'tvaSteg') return p.start * (1 + p.a / 100) * (1 + p.b / 100);
    if (p.typ === 'baklanges') return p.nytt / (1 + p.p / 100);
  },

  'xyz-procent-andel'(p) {
    if (p.typ === 'del') return p.B * (p.p / 100);
    if (p.typ === 'andel') return (p.a / p.b) * 100;
    if (p.typ === 'helhet') return p.A / (p.p / 100);
    if (p.typ === 'procentenheter') return ((p.p2 - p.p1) / p.p1) * 100;
  },
};
