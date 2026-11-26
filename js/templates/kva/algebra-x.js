/*
 * KVA – Jämför uttryck i x under ett villkor (x, x², x³, 1/x, −x …).
 * Klassiska fällor: 0 < x < 1, negativa x och villkor som inte räcker.
 */
(function (root) {
  'use strict';
  const HP = root.HP;
  const { fmt, Frac } = HP;
  const M = fmt.MINUS;
  const P = fmt.pow;

  const PAR = [
    { I: 'x', II: P('x', 2), f: (x) => x, g: (x) => x.mul(x), diff: `x ${M} x² = x(1 ${M} x)` },
    { I: P('x', 2), II: P('x', 3), f: (x) => x.mul(x), g: (x) => x.pow(3), diff: `x² ${M} x³ = x²(1 ${M} x)` },
    { I: 'x', II: fmt.fracHtml('1', 'x'), f: (x) => x, g: (x) => x.inv(), diff: `x ${M} ${fmt.fracHtml('1', 'x')} = ${fmt.fracHtml(`x² ${M} 1`, 'x')}` },
    { I: 'x', II: `${M}x`, f: (x) => x, g: (x) => x.neg(), diff: `x ${M} (${M}x) = 2x` },
    { I: '(x + 1)²', II: 'x² + 1', f: (x) => x.add(1).pow(2), g: (x) => x.mul(x).add(1), diff: `(x + 1)² ${M} (x² + 1) = x² + 2x + 1 ${M} x² ${M} 1 = 2x` },
    { I: `x² ${M} 1`, II: `(x ${M} 1)(x + 1)`, f: (x) => x.mul(x).sub(1), g: (x) => x.sub(1).mul(x.add(1)), diff: `(x ${M} 1)(x + 1) = x² ${M} 1 (konjugatregeln), så skillnaden är 0` },
  ];

  const f = (n, d = 1) => new Frac(n, d);
  const VILLKOR = {
    gt1: { html: 'x > 1', niva: 2, ex: [f(2), f(3)] },
    '0to1': { html: '0 < x < 1', niva: 2, ex: [f(1, 2), f(1, 3)] },
    ltm1: { html: `x < ${M}1`, niva: 2, ex: [f(-2), f(-3)] },
    m1to0: { html: `${M}1 < x < 0`, niva: 3, ex: [f(-1, 2), f(-1, 3)] },
    pos: { html: 'x > 0', niva: 3, ex: [f(1, 2), f(2), f(1, 3), f(3)] },
    nonzero: { html: 'x ≠ 0', niva: 3, ex: [f(-2), f(-1, 2), f(1, 2), f(2)] },
  };

  // Facit i grundriktningen (I = PAR.I). Kontrolleras oberoende i testet.
  const FACIT = [
    { gt1: 'B', '0to1': 'A', ltm1: 'B', m1to0: 'B', pos: 'D', nonzero: 'D' },
    { gt1: 'B', '0to1': 'A', ltm1: 'A', m1to0: 'A', pos: 'D', nonzero: 'D' },
    { gt1: 'A', '0to1': 'B', ltm1: 'B', m1to0: 'A', pos: 'D', nonzero: 'D' },
    { gt1: 'A', '0to1': 'A', ltm1: 'B', m1to0: 'B', pos: 'A', nonzero: 'D' },
    { gt1: 'A', '0to1': 'A', ltm1: 'B', m1to0: 'B', pos: 'A', nonzero: 'D' },
    { gt1: 'C', '0to1': 'C', ltm1: 'C', m1to0: 'C', pos: 'C', nonzero: 'C' },
  ];

  const SWAP = { A: 'B', B: 'A', C: 'C', D: 'D' };

  HP.registerTemplate({
    id: 'kva-algebra-x',
    delprov: 'KVA',
    omrade: 'algebra',
    titel: 'Jämför uttryck i x',
    nivaer: [2, 3],
    generate(rng, niva) {
      const villkorIds = Object.keys(VILLKOR).filter((k) => VILLKOR[k].niva === niva);
      const vId = rng.pick(villkorIds);
      const v = VILLKOR[vId];
      const parIdx = rng.chance(0.12) ? 5 : rng.int(0, 4);
      const par = PAR[parIdx];
      const swapped = rng.chance(0.5);
      const grund = FACIT[parIdx][vId];
      const ratt = swapped ? SWAP[grund] : grund;

      const namnA = swapped ? 'II' : 'I';
      const namnB = swapped ? 'I' : 'II';
      const exempel = (x) => {
        const a = par.f(x), b = par.g(x);
        const vI = swapped ? b : a, vII = swapped ? a : b;
        return `x = ${fmt.frac(x)} ger I = ${fmt.frac(vI)} och II = ${fmt.frac(vII)}`;
      };

      const losning = [`Bilda skillnaden ${namnA} ${M} ${namnB}: ${par.diff}.`];
      if (grund === 'A') losning.push(`När ${v.html} är skillnaden alltid positiv, så ${namnA} är större.`);
      if (grund === 'B') losning.push(`När ${v.html} är skillnaden alltid negativ, så ${namnB} är större.`);
      if (grund === 'C') losning.push('Kvantiteterna är alltid lika stora.');
      if (grund === 'D') {
        const tecken = (x) => par.f(x).compare(par.g(x));
        let x1 = v.ex[0], x2 = v.ex.find((x) => tecken(x) !== tecken(x1));
        losning.push(`Skillnadens tecken beror på x. Testa två värden:`);
        losning.push(`${exempel(x1)}, men ${exempel(x2)}.`);
        losning.push('Informationen är alltså otillräcklig.');
      } else {
        losning.push(`Exempel: ${exempel(v.ex[0])}.`);
      }

      return {
        info: v.html,
        kvantitetI: swapped ? par.II : par.I,
        kvantitetII: swapped ? par.I : par.II,
        ratt,
        losning,
        params: { par: parIdx, villkor: vId, swapped },
      };
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
