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

  'xyz-potenser'(p, niva) {
    if (niva === 1) return p.op === 'mul' ? Math.pow(p.a, p.m) * Math.pow(p.a, p.n) : Math.pow(p.a, p.m) / Math.pow(p.a, p.n);
    if (niva === 2) {
      // Sätt in x = 2 och läs av exponenten.
      const x = 2;
      let v;
      if (p.typ === 'mulDiv') v = (Math.pow(x, p.m) * Math.pow(x, p.n)) / Math.pow(x, p.k);
      else if (p.typ === 'potPot') v = Math.pow(Math.pow(x, p.m), p.n) * Math.pow(x, p.k);
      else v = Math.pow(x, p.m) / Math.pow(x, p.n);
      const e = Math.round(Math.log2(v));
      if (Math.pow(2, e) !== v) throw new Error('inte en potens av x');
      return `x:${e}`;
    }
    const v = (Math.pow(p.B ** 3, p.a) * Math.pow(p.B ** 2, p.b)) / Math.pow(p.B, p.c);
    const e = Math.round(Math.log(v) / Math.log(p.B));
    if (Math.abs(Math.pow(p.B, e) - v) > 1e-9 * v) throw new Error('inte en potens av basen');
    return `pow:${p.B}:${e}`;
  },

  'xyz-geometri-area'(p) {
    if (p.typ === 'triangel') return (p.b * p.h) / 2;
    if (p.typ === 'rektOmkrets') return p.a + p.b + p.a + p.b;
    if (p.typ === 'rektAreaOmkrets') return 2 * p.s + 2 * (p.A / p.s);
    if (p.typ === 'trapets') return ((p.a + p.b) / 2) * p.h;
    if (p.typ === 'omkretsTillArea') {
      const r = p.omkretsKoef / 2; // 2πr = kπ
      return `pi:${r * r}`;
    }
    if (p.typ === 'areaTillOmkrets') return `pi:${2 * Math.sqrt(p.areaKoef)}`;
  },

  'xyz-geometri-vinklar'(p) {
    if (p.typ === 'triangel') return 180 - p.a - p.b;
    if (p.typ === 'sidovinkel') return 180 - p.u;
    if (p.typ === 'topp') return (180 - p.t) / 2;
    if (p.typ === 'bas') return 180 - p.b - p.b;
    if (p.typ === 'polygon') return 180 - 360 / p.k; // innervinkel = 180° − yttervinkel
    if (p.typ === 'sidovinklarX') return solveByScan((x) => p.p * x + p.q + p.r * x + p.s, () => 180);
    if (p.typ === 'vertikalvinklar') {
      const x = solveByScan((x) => p.p * x + p.q, (x) => p.r * x + p.s);
      return p.r * x + p.s;
    }
  },

  'xyz-medelvarde'(p) {
    const total = (xs) => xs.reduce((a, b) => a + b, 0);
    if (p.typ === 'medel') return total(p.xs) / p.xs.length;
    if (p.typ === 'median') {
      const s = [...p.xs].sort((a, b) => a - b);
      const L = s.length;
      return L % 2 === 1 ? s[(L - 1) / 2] : (s[L / 2 - 1] + s[L / 2]) / 2;
    }
    if (p.typ === 'saknat') return p.M * p.antal - total(p.givna);
    if (p.typ === 'grupper') return (p.n1 * p.m1 + p.n2 * p.m2) / (p.n1 + p.n2);
  },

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
