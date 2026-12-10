/*
 * KVA – Funktioner.
 * Nivå 2: växande/avtagande linje, lutningar, symmetrisk andragradsfunktion.
 * Nivå 3: okänd lutning, x² mot 2x under villkor, endast en punkt känd.
 */
(function (root) {
  'use strict';
  const HP = root.HP;
  const { fmt, Frac } = HP;
  const n = fmt.num;
  const M = fmt.MINUS;
  const SWAP = { A: 'B', B: 'A', C: 'C', D: 'D' };
  const SLUT = { A: 'Svar: I är större.', B: 'Svar: II är större.', C: 'Svar: I är lika med II.', D: 'Svar: informationen är otillräcklig.' };
  const jmf = (a, b) => (Math.abs(a - b) < 1e-9 ? 'C' : a > b ? 'A' : 'B');

  function vand(rng, I, II, grund) {
    const swapped = rng.chance(0.5);
    return { swapped, kvantitetI: swapped ? II : I, kvantitetII: swapped ? I : II, ratt: swapped ? SWAP[grund] : grund };
  }

  function tecken(rng) {
    const neg = rng.chance(0.5);
    let a, b;
    do {
      a = rng.int(-4, 6);
      b = rng.int(-4, 6);
    } while (a >= b);
    const grund = neg ? 'A' : 'B';
    const v = vand(rng, `f(${n(a)})`, `f(${n(b)})`, grund);
    return {
      info: `f(x) = kx + m, där k ${neg ? '<' : '>'} 0.`,
      ...v,
      losning: [
        `Eftersom k ${neg ? '<' : '>'} 0 är funktionen ${neg ? 'avtagande' : 'växande'}: ett större x ger ett ${neg ? 'mindre' : 'större'} funktionsvärde.`,
        `${n(a)} < ${n(b)}, så f(${n(a)}) ${neg ? '>' : '<'} f(${n(b)}). m spelar ingen roll.`,
        SLUT[v.ratt],
      ],
      params: { variant: 'tecken', neg, a, b, swapped: v.swapped },
    };
  }

  function lutningar(rng) {
    let x1, y1, x2, y2, k2;
    do {
      x1 = rng.int(-3, 4);
      x2 = rng.int(-3, 6);
      y1 = rng.int(-4, 6);
      y2 = rng.int(-4, 8);
    } while (x1 === x2);
    const k1 = new Frac(y2 - y1, x2 - x1);
    k2 = rng.chance(0.3) ? k1 : k1.add(new Frac(rng.pick([-1, 1]), rng.pick([1, 2, 3])));
    const m2 = rng.intNonZero(-6, 6);
    const grund = jmf(k1.toNumber(), k2.toNumber());
    const v = vand(rng, `Lutningen för linjen genom (${n(x1)}, ${n(y1)}) och (${n(x2)}, ${n(y2)})`, `Lutningen för linjen ${fmt.linje(k2, m2)}`, grund);
    return {
      info: '',
      ...v,
      losning: [
        `Första linjen: k = ${fmt.fracHtml(`${n(y2)} ${M} ${fmt.paren(y1)}`, `${n(x2)} ${M} ${fmt.paren(x1)}`)} = ${fmt.frac(k1)}`,
        `Andra linjen har k = ${fmt.frac(k2)} (koefficienten framför x).`,
        SLUT[v.ratt],
      ],
      params: { variant: 'lutningar', x1, y1, x2, y2, k2n: k2.n, k2d: k2.d, swapped: v.swapped },
    };
  }

  function symmetri(rng) {
    const c = rng.int(1, 9);
    const a = rng.int(1, 6);
    const b = rng.chance(0.5) ? -a : rng.intExcept(-6, 6, [a, -a]);
    const grund = jmf(b * b, a * a);
    const v = vand(rng, `f(${n(b)})`, `f(${n(a)})`, grund);
    return {
      info: `f(x) = x² ${M} ${c}`,
      ...v,
      losning: [
        `f(${n(b)}) = ${fmt.paren(b)}² ${M} ${c} = ${n(b * b - c)}`,
        `f(${n(a)}) = ${n(a)}² ${M} ${c} = ${n(a * a - c)}`,
        b === -a ? 'Eftersom x² är lika för x och −x är värdena lika.' : `Jämför ${n(b * b - c)} och ${n(a * a - c)}.`,
        SLUT[v.ratt],
      ],
      params: { variant: 'symmetri', c, b, a, swapped: v.swapped },
    };
  }

  function okandLutning(rng) {
    let a, b;
    do {
      a = rng.int(-3, 5);
      b = rng.int(-3, 5);
    } while (a === b);
    if (rng.chance(0.5)) {
      const v = vand(rng, `f(${n(a)})`, `f(${n(b)})`, 'D');
      return {
        info: 'f(x) = kx + m, där k ≠ 0.',
        ...v,
        losning: ['Om k > 0 är funktionen växande, om k < 0 avtagande. Tecknet på k är inte känt.', SLUT.D],
        params: { variant: 'okandK', a, b, swapped: v.swapped },
      };
    }
    // En punkt känd: f(0) = m. Jämför f(a) och f(−a): beror på k.
    const m = rng.int(-5, 5);
    const x = rng.int(1, 5);
    const v = vand(rng, `f(${n(x)})`, `f(${M}${x})`, 'D');
    return {
      info: `f är en linjär funktion och f(0) = ${n(m)}.`,
      ...v,
      losning: [`Bara en punkt är känd, så lutningen kan vara vad som helst.`, `Om k > 0 är f(${x}) störst, om k < 0 är f(${M}${x}) störst, om k = 0 är de lika.`, SLUT.D],
      params: { variant: 'enPunkt', m, x, swapped: v.swapped },
    };
  }

  /** x² − 2x för ett visst x, utskrivet med uträkning. */
  const skillnad = (x) => `x = ${x} ger ${x}² ${M} 2 · ${x} = ${fmt.num(x * x - 2 * x)}`;

  function kvadratMotLinje(rng) {
    const typ = rng.pick(['gt2', '0to2', 'pos', 'eq2']);
    const info = { gt2: 'x > 2', '0to2': '0 < x < 2', pos: 'x > 0', eq2: 'x = 2' }[typ];
    const grund = { gt2: 'A', '0to2': 'B', pos: 'D', eq2: 'C' }[typ];
    const v = vand(rng, 'x²', '2x', grund);
    return {
      info,
      ...v,
      losning: [
        `x² ${M} 2x = x(x ${M} 2). Skillnaden är 0 när x = 0 eller x = 2.`,
        { gt2: 'För x > 2 är båda faktorerna positiva, så x² > 2x.', '0to2': 'För 0 < x < 2 är x positivt och x − 2 negativt, så x² < 2x.', pos: `För x > 0 kan skillnaden vara både positiv och negativ: ${skillnad(3)}, men ${skillnad(1)}.`, eq2: `x = 2 ger x² = 2² = ${2 ** 2} och 2x = 2 · 2 = ${2 * 2}.` }[typ],
        SLUT[v.ratt],
      ],
      params: { variant: 'kvadratMotLinje', typ, swapped: v.swapped },
    };
  }

  HP.registerTemplate({
    id: 'kva-funktioner',
    delprov: 'KVA',
    omrade: 'funktioner',
    titel: 'Jämför funktionsvärden',
    nivaer: [2, 3],
    generate(rng, niva) {
      if (niva === 2) return rng.pick([tecken, lutningar, symmetri])(rng);
      return rng.chance(0.5) ? okandLutning(rng) : kvadratMotLinje(rng);
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
