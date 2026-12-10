/*
 * KVA – Jämför uttryck i x under ett villkor (x, x², x³, 1/x, −x …).
 * Klassiska fällor: 0 < x < 1, negativa x och villkor som inte räcker.
 *
 * Version 2, nivå 4 (svår HP-uppgift): två variabler med villkor (y > 0, 0 < x < y,
 * xy = −1, x > y > 0) och ett ekvationssystem med medelvärden.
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

  // ---------- Version 2, nivå 4: två variabler ----------
  const B = fmt.fracHtml;
  const TVA = [
    { id: 'y-pos', info: 'y > 0', I: `x ${M} y`, II: `3x ${M} 2y`, fI: (x, y) => x.sub(y), fII: (x, y) => x.mul(3).sub(y.mul(2)), r: 'D', ex: [[f(0), f(1)], [f(1), f(1)]],
      diff: `(x ${M} y) ${M} (3x ${M} 2y) = y ${M} 2x, och x kan vara vad som helst` },
    { id: '0xy', info: '0 < x < y', I: 'x + 2y', II: '2x + y', fI: (x, y) => x.add(y.mul(2)), fII: (x, y) => x.mul(2).add(y), r: 'A', ex: [[f(1), f(2)]],
      diff: `(x + 2y) ${M} (2x + y) = y ${M} x, som är positivt eftersom x < y` },
    { id: 'xy-1', info: `xy = ${M}1`, I: `x ${M} y`, II: '0', fI: (x, y) => x.sub(y), fII: () => f(0), r: 'D', ex: [[f(1), f(-1)], [f(-1), f(1)]],
      diff: 'x och y har olika tecken, men det framgår inte vilken av dem som är positiv' },
    { id: 'xy-1pos', info: `xy = ${M}1 och x > 0`, I: `x ${M} y`, II: '0', fI: (x, y) => x.sub(y), fII: () => f(0), r: 'A', ex: [[f(2), f(-1, 2)]],
      diff: 'x > 0 och xy < 0 ger y < 0, så x − y är ett positivt tal minus ett negativt' },
    { id: 'kvot', info: 'x > y > 0', I: B('x + 1', 'y + 1'), II: B('x', 'y'), fI: (x, y) => x.add(1).div(y.add(1)), fII: (x, y) => x.div(y), r: 'B', ex: [[f(2), f(1)], [f(5), f(2)]],
      diff: `${B('x + 1', 'y + 1')} ${M} ${B('x', 'y')} = ${B(`y ${M} x`, 'y(y + 1)')}, som är negativt eftersom x > y` },
    { id: 'kvotInv', info: 'x > y > 0', I: B('x', 'y'), II: B('y', 'x'), fI: (x, y) => x.div(y), fII: (x, y) => y.div(x), r: 'A', ex: [[f(2), f(1)]],
      diff: `${B('x', 'y')} > 1 och ${B('y', 'x')} < 1 när x > y > 0` },
  ];

  function tvaVariabler(rng) {
    const par = rng.pick(TVA);
    const swapped = rng.chance(0.5);
    const ratt = swapped ? SWAP[par.r] : par.r;
    const ex = ([x, y]) => `x = ${fmt.frac(x)}, y = ${fmt.frac(y)} ger ${par.I} = ${fmt.frac(par.fI(x, y))} och ${par.II} = ${fmt.frac(par.fII(x, y))}`;
    return {
      info: par.info,
      kvantitetI: swapped ? par.II : par.I,
      kvantitetII: swapped ? par.I : par.II,
      ratt,
      losning: [
        `Jämför: ${par.diff}.`,
        par.r === 'D' ? `Testa två fall: ${ex(par.ex[0])}, men ${ex(par.ex[1])}.` : `Exempel: ${par.ex.map(ex).join('; ')}.`,
        { A: 'Svar: I är större.', B: 'Svar: II är större.', C: 'Svar: I är lika med II.', D: 'Svar: informationen är otillräcklig.' }[ratt],
      ],
      params: { variant: 'tva', id: par.id, swapped },
    };
  }

  /** Medelvärdet av x och y är p, medelvärdet av x och q är y. Jämför x med ett tal. */
  function medelSystem(rng) {
    for (;;) {
      const p = rng.int(1, 8), y = rng.int(1, 9);
      const q = 3 * y - 2 * p;
      const x = 2 * p - y;
      if (q <= 0 || q === y) continue;
      const c = x + rng.pick([-1, 0, 0, 1]);
      const grund = x === c ? 'C' : x > c ? 'A' : 'B';
      const swapped = rng.chance(0.5);
      const ratt = swapped ? SWAP[grund] : grund;
      return {
        info: `Medelvärdet av x och y är ${p}. Medelvärdet av x och ${q} är y.`,
        kvantitetI: swapped ? fmt.num(c) : 'x',
        kvantitetII: swapped ? 'x' : fmt.num(c),
        ratt,
        losning: [
          `Skriv om till summor: x + y = ${2 * p} och x + ${q} = 2y.`,
          `Från den första: x = ${2 * p} ${M} y. Sätt in: ${2 * p} ${M} y + ${q} = 2y, så 3y = ${2 * p + q} och y = ${y}.`,
          `x = ${2 * p} ${M} ${y} = ${fmt.num(x)}, att jämföra med ${fmt.num(c)}.`,
          { A: 'Svar: I är större.', B: 'Svar: II är större.', C: 'Svar: I är lika med II.', D: '' }[ratt],
        ],
        params: { variant: 'medelSystem', p, q, c, swapped },
      };
    }
  }

  HP.registerTemplate({
    id: 'kva-algebra-x',
    delprov: 'KVA',
    omrade: 'algebra',
    titel: 'Jämför uttryck i x',
    nivaer: [2, 3, 4],
    version: 2,
    generate(rng, niva) {
      if (niva === 4) return rng.chance(0.7) ? tvaVariabler(rng) : medelSystem(rng);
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
