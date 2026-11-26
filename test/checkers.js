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

module.exports = {
  _kvaFromSamples: kvaFromSamples,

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
