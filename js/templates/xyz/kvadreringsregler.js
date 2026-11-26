/*
 * XYZ – Kvadreringsreglerna och konjugatregeln.
 * Nivå 1: utveckla (x ± a)² eller (x + a)(x − a).
 * Nivå 2: huvudräkning med reglerna (52 · 48, 41²).
 * Nivå 3: x² + y² när x + y (eller x − y) och xy är kända.
 */
(function (root) {
  'use strict';
  const HP = root.HP;
  const { fmt } = HP;
  const n = fmt.num;
  const M = fmt.MINUS;
  const pol = (a, b, c) => ({ key: `poly:${a}:${b}:${c}`, html: fmt.poly(a, b, c) });

  function utveckla(rng) {
    const a = rng.int(1, 9);
    const typ = rng.pick(['plus', 'minus', 'konjugat']);
    if (typ === 'konjugat') {
      return {
        fraga: `Utveckla (x + ${a})(x ${M} ${a}).`,
        ratt: pol(1, 0, -a * a),
        distraktorer: [
          { varde: pol(1, 0, a * a), misstag: `Konjugatregeln: (x + a)(x − a) = x² − a². Tecknet ska vara minus.` },
          { varde: pol(1, -2 * a, -a * a), misstag: 'Mittentermerna tar ut varandra: +ax − ax = 0.' },
          { varde: pol(1, 0, -2 * a), misstag: `${a} ska kvadreras, inte dubbleras.` },
        ],
        fyllnad: [pol(1, 2 * a, -a * a), pol(1, 0, -a)],
        losning: [`Konjugatregeln: (a + b)(a − b) = a² − b²`, `(x + ${a})(x ${M} ${a}) = x² ${M} ${a}² = ${fmt.poly(1, 0, -a * a)}`],
        params: { typ, a },
      };
    }
    const s = typ === 'plus' ? 1 : -1;
    return {
      fraga: `Utveckla (x ${s > 0 ? '+' : M} ${a})².`,
      ratt: pol(1, 2 * s * a, a * a),
      distraktorer: [
        { varde: pol(1, 0, a * a), misstag: 'Du glömde dubbla produkten 2 · x · a. (x + a)² är inte x² + a².' },
        { varde: pol(1, s * a, a * a), misstag: 'Mittentermen är 2 · x · a – glöm inte faktorn 2.' },
        { varde: pol(1, -2 * s * a, a * a), misstag: 'Fel tecken på mittentermen.' },
        { varde: pol(1, 2 * s * a, -a * a), misstag: 'Kvadraten a² är alltid positiv.' },
      ],
      losning: [
        `${s > 0 ? 'Första' : 'Andra'} kvadreringsregeln: (a ${s > 0 ? '+' : M} b)² = a² ${s > 0 ? '+' : M} 2ab + b²`,
        `(x ${s > 0 ? '+' : M} ${a})² = x² ${s > 0 ? '+' : M} 2 · ${a} · x + ${a}² = ${fmt.poly(1, 2 * s * a, a * a)}`,
      ],
      params: { typ, a },
    };
  }

  function huvudrakning(rng) {
    const N = rng.int(2, 9) * 10;
    const d = rng.int(1, 3);
    if (rng.chance(0.5)) {
      const ratt = N * N - d * d;
      return {
        fraga: `Vad är ${N + d} · ${N - d}?`,
        ratt,
        distraktorer: [
          { varde: N * N + d * d, misstag: 'Konjugatregeln ger minus: (a + b)(a − b) = a² − b².' },
          { varde: N * N - d, misstag: `${d} ska kvadreras: ${d}² = ${d * d}.` },
          { varde: N * N - 2 * N * d + d * d, misstag: 'Det är (a − b)², inte (a + b)(a − b).' },
        ],
        losning: [`Skriv som (${N} + ${d})(${N} ${M} ${d}) och använd konjugatregeln.`, `${N}² ${M} ${d}² = ${n(N * N)} ${M} ${d * d} = ${n(ratt)}`],
        params: { typ: 'konjugatTal', a: N + d, b: N - d },
      };
    }
    const s = rng.sign();
    const tal = N + s * d;
    const ratt = tal * tal;
    return {
      fraga: `Vad är ${tal}²?`,
      ratt,
      distraktorer: [
        { varde: N * N + d * d, misstag: 'Du glömde dubbla produkten 2ab.' },
        { varde: N * N + s * N * d + d * d, misstag: 'Dubbla produkten är 2ab – glöm inte faktorn 2.' },
        { varde: N * N - s * 2 * N * d + d * d, misstag: 'Fel tecken på dubbla produkten.' },
      ],
      losning: [
        `Skriv ${tal} = ${N} ${s > 0 ? '+' : M} ${d} och använd ${s > 0 ? 'första' : 'andra'} kvadreringsregeln.`,
        `${N}² ${s > 0 ? '+' : M} 2 · ${N} · ${d} + ${d}² = ${n(N * N)} ${s > 0 ? '+' : M} ${2 * N * d} + ${d * d} = ${n(ratt)}`,
      ],
      params: { typ: 'kvadrat', tal },
    };
  }

  function summaProdukt(rng) {
    let x, y;
    do {
      x = rng.int(-6, 9);
      y = rng.int(-6, 9);
    } while (x === y || x === 0 || y === 0);
    const p = x * y;
    if (rng.chance(0.55)) {
      const s = x + y;
      const ratt = s * s - 2 * p;
      return {
        fraga: `För talen x och y gäller att x + y = ${n(s)} och xy = ${n(p)}. Vad är x² + y²?`,
        ratt,
        distraktorer: [
          { varde: s * s, misstag: '(x + y)² är inte x² + y² – den innehåller också 2xy.' },
          { varde: s * s - p, misstag: '(x + y)² = x² + 2xy + y², så du ska dra bort 2xy, inte xy.' },
          { varde: s * s + 2 * p, misstag: 'Teckenfel: x² + y² = (x + y)² − 2xy.' },
        ],
        losning: [`(x + y)² = x² + 2xy + y², alltså x² + y² = (x + y)² ${M} 2xy`, `= ${fmt.paren(s)}² ${M} 2 · ${fmt.paren(p)} = ${n(s * s)} ${fmt.signed(-2 * p).trim()} = ${n(ratt)}`],
        params: { typ: 'summa', s, p },
      };
    }
    const d = x - y;
    const ratt = d * d + 2 * p;
    return {
      fraga: `För talen x och y gäller att x ${M} y = ${n(d)} och xy = ${n(p)}. Vad är x² + y²?`,
      ratt,
      distraktorer: [
        { varde: d * d, misstag: '(x − y)² är inte x² + y² – den innehåller också −2xy.' },
        { varde: d * d - 2 * p, misstag: 'Teckenfel: (x − y)² = x² − 2xy + y², så x² + y² = (x − y)² + 2xy.' },
        { varde: d * d + p, misstag: 'Det är 2xy som ska läggas till, inte xy.' },
      ],
      losning: [`(x − y)² = x² − 2xy + y², alltså x² + y² = (x − y)² + 2xy`, `= ${fmt.paren(d)}² + 2 · ${fmt.paren(p)} = ${n(d * d)} ${fmt.signed(2 * p).trim()} = ${n(ratt)}`],
      params: { typ: 'differens', d, p },
    };
  }

  HP.registerTemplate({
    id: 'xyz-kvadreringsregler',
    delprov: 'XYZ',
    omrade: 'algebra',
    titel: 'Kvadreringsreglerna och konjugatregeln',
    nivaer: [1, 2, 3],
    generate(rng, niva) {
      if (niva === 1) return utveckla(rng);
      if (niva === 2) return huvudrakning(rng);
      return summaProdukt(rng);
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
