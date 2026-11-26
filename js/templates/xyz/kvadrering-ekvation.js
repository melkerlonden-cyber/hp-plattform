/*
 * XYZ – Ekvationer som löses med kvadrerings- och konjugatregeln.
 * Nivå 1: (x + a)² − x² = c. Nivå 2: x² − y² och x + y kända.
 * Nivå 3: (x + a)² = (x − b)².
 */
(function (root) {
  'use strict';
  const HP = root.HP;
  const { fmt, Frac } = HP;
  const n = fmt.num;
  const M = fmt.MINUS;

  function skillnad(rng) {
    const a = rng.int(1, 6);
    const x0 = rng.intNonZero(-8, 10);
    const c = 2 * a * x0 + a * a;
    return {
      fraga: `Lös ekvationen (x + ${a})² ${M} x² = ${n(c)}.`,
      ratt: new Frac(x0),
      distraktorer: [
        { varde: () => new Frac(c, 2 * a), misstag: `Du glömde termen ${a}² = ${a * a} när parentesen utvecklades.` },
        { varde: () => new Frac(c - a * a, a), misstag: 'Dubbla produkten är 2ax – glöm inte faktorn 2.' },
        { varde: () => new Frac(c - a * a), misstag: `Glöm inte att dela med ${2 * a}.` },
        { varde: () => new Frac(c - a, 2 * a), misstag: `Kvadraten av ${a} är ${a * a}.` },
      ],
      losning: [
        `Utveckla: x² + ${2 * a}x + ${a * a} ${M} x² = ${n(c)}`,
        `x²-termerna tar ut varandra: ${2 * a}x + ${a * a} = ${n(c)}`,
        `${2 * a}x = ${n(c - a * a)} ⇒ x = ${n(x0)}`,
      ],
      params: { typ: 'skillnad', a, c },
    };
  }

  function konjugat(rng) {
    let x, y;
    do {
      x = rng.int(-5, 15);
      y = rng.int(-5, 15);
    } while (x === y || x + y === 0 || Math.abs(x - y) === 1 || Math.abs(x + y) === 1);
    const S = x + y, P = x * x - y * y;
    return {
      fraga: `För talen x och y gäller att x² ${M} y² = ${n(P)} och x + y = ${n(S)}. Vad är x ${M} y?`,
      ratt: new Frac(x - y),
      distraktorer: [
        { varde: () => new Frac(S, P), misstag: 'Du delade åt fel håll: x − y = (x² − y²) / (x + y).' },
        { varde: P - S, misstag: 'Konjugatregeln ger en produkt: x² − y² = (x + y)(x − y). Dela, subtrahera inte.' },
        { varde: () => new Frac(-(x - y)), misstag: 'Teckenfel.' },
        { varde: P * S, misstag: 'Du multiplicerade i stället för att dividera.' },
      ],
      losning: [`Konjugatregeln: x² ${M} y² = (x + y)(x ${M} y)`, `${n(P)} = ${n(S)} · (x ${M} y)`, `x ${M} y = ${n(P)} / ${fmt.paren(S)} = ${n(x - y)}`],
      params: { typ: 'konjugat', S, P },
    };
  }

  function likaKvadrater(rng) {
    let a, b;
    do {
      a = rng.int(1, 9);
      b = rng.int(1, 9);
    } while (a === b || (b - a) % 2 !== 0);
    const x0 = (b - a) / 2;
    return {
      fraga: `Lös ekvationen (x + ${a})² = (x ${M} ${b})².`,
      ratt: new Frac(x0),
      distraktorer: [
        { varde: () => new Frac(a - b, 2), misstag: 'Teckenfel när termerna flyttades över.' },
        { varde: () => new Frac(a + b, 2), misstag: `Teckenfel på dubbla produkten i (x − ${b})².` },
        { varde: () => new Frac(b - a), misstag: 'Glöm inte faktorn 2 i dubbla produkten.' },
      ],
      losning: [
        `Utveckla: x² + ${2 * a}x + ${a * a} = x² ${M} ${2 * b}x + ${b * b}`,
        `x² försvinner: ${2 * a}x + ${2 * b}x = ${b * b} ${M} ${a * a}`,
        `${2 * (a + b)}x = ${n(b * b - a * a)} ⇒ x = ${n(x0)}`,
      ],
      params: { typ: 'likaKvadrater', a, b },
    };
  }

  HP.registerTemplate({
    id: 'xyz-kvadrering-ekvation',
    delprov: 'XYZ',
    omrade: 'algebra',
    titel: 'Ekvationer med kvadreringsregler',
    nivaer: [1, 2, 3],
    generate(rng, niva) {
      if (niva === 1) return skillnad(rng);
      if (niva === 2) return konjugat(rng);
      return likaKvadrater(rng);
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
