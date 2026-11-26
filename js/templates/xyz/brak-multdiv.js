/*
 * XYZ – Multiplikation och division av bråk.
 * Nivå 2: två bråk multipliceras eller divideras.
 * Nivå 3: textuppgift med division, eller dubbelbråk.
 */
(function (root) {
  'use strict';
  const HP = root.HP;
  const { fmt, Frac, gcd } = HP;
  const F = fmt.fracRaw;

  function brak(rng) {
    let n, d;
    do {
      d = rng.int(2, 9);
      n = rng.int(1, 9);
    } while (gcd(n, d) !== 1);
    return { n, d };
  }

  function tvaBrak(rng) {
    let x, y;
    do {
      x = brak(rng);
      y = brak(rng);
    } while (x.n === y.n && x.d === y.d);
    const a = x.n, b = x.d, c = y.n, d = y.d;
    if (rng.chance(0.5)) {
      const ratt = new Frac(a * c, b * d);
      return {
        fraga: `Vad är ${F(a, b)} · ${F(c, d)}?`,
        ratt,
        distraktorer: [
          { varde: () => new Frac(a * d, b * c), misstag: 'Du dividerade i stället för att multiplicera.' },
          { varde: () => new Frac(a * c, b + d), misstag: 'Nämnarna ska multipliceras, inte adderas.' },
          { varde: () => new Frac(a * d + c * b, b * d), misstag: 'Du adderade bråken i stället för att multiplicera.' },
        ],
        losning: [
          'Multiplicera täljare med täljare och nämnare med nämnare.',
          `${F(a, b)} · ${F(c, d)} = ${fmt.fracHtml(`${a} · ${c}`, `${b} · ${d}`)} = ${F(a * c, b * d)}${ratt.d !== b * d ? ` = ${fmt.frac(ratt)}` : ''}`,
          `Svar: ${fmt.frac(ratt)}`,
        ],
        params: { op: 'mul', a, b, c, d },
      };
    }
    const ratt = new Frac(a * d, b * c);
    return {
      fraga: `Vad är ${fmt.fracHtml(F(a, b), F(c, d))}?`,
      ratt,
      distraktorer: [
        { varde: () => new Frac(a * c, b * d), misstag: 'Du multiplicerade i stället för att dividera.' },
        { varde: () => new Frac(b * c, a * d), misstag: 'Du vände på fel bråk – det är nämnaren (divisorn) som ska vändas.' },
        { varde: () => new Frac(a * d, b + c), misstag: 'Räknefel i nämnaren – den ska vara en produkt.' },
      ],
      losning: [
        'Att dividera med ett bråk är samma sak som att multiplicera med det inverterade bråket.',
        `${F(a, b)} · ${F(d, c)} = ${F(a * d, b * c)}${ratt.d !== b * c ? ` = ${fmt.frac(ratt)}` : ''}`,
        `Svar: ${fmt.frac(ratt)}`,
      ],
      params: { op: 'div', a, b, c, d },
    };
  }

  function textuppgift(rng) {
    const [c, d] = rng.pick([[1, 4], [1, 3], [2, 3], [3, 4], [2, 5], [3, 5], [3, 8], [1, 5]]);
    const m = rng.int(2, 8);
    const N = c * m; // så att N / (c/d) = m · d blir ett heltal
    const ratt = m * d;
    const sak = rng.pick([
      { f: (N, b) => `Hur många glas som rymmer ${b} liter kan man fylla helt med ${N} liter saft?` },
      { f: (N, b) => `Ett rep är ${N} meter långt. Hur många bitar som är ${b} meter långa kan man klippa av det?` },
      { f: (N, b) => `Hur många påsar med ${b} kg mjöl kan man fylla med ${N} kg mjöl?` },
    ]);
    return {
      fraga: sak.f(N, F(c, d)),
      ratt,
      min: 0,
      distraktorer: [
        { varde: () => new Frac(N * c, d), misstag: 'Du multiplicerade i stället för att dividera.' },
        { varde: N * d, misstag: `Du delade med ${F(1, d)} i stället för med ${F(c, d)}.` },
        { varde: () => new Frac(N, d), misstag: 'Du delade med nämnaren.' },
      ],
      losning: [
        `Antalet = ${N} / ${F(c, d)}`,
        `Dela med ett bråk = multiplicera med det inverterade: ${N} · ${F(d, c)} = ${F(N * d, c)} = ${ratt}`,
        `Svar: ${ratt}`,
      ],
      params: { op: 'text', N, c, d },
    };
  }

  function dubbelbrak(rng) {
    let p, q, r;
    do {
      p = rng.int(2, 6);
      q = rng.int(2, 6);
      r = rng.int(2, 6);
    } while (p === q);
    const ratt = new Frac(1, p).add(new Frac(1, q)).mul(r);
    const taljare = `${F(1, p)} + ${F(1, q)}`;
    const summaFrac = new Frac(p + q, p * q);
    return {
      fraga: `Vad är ${fmt.fracHtml(taljare, F(1, r))}?`,
      ratt,
      distraktorer: [
        { varde: () => new Frac(2 * r, p + q), misstag: `${F(1, p)} + ${F(1, q)} är inte ${F(2, p + q)} – gör liknämnigt.` },
        { varde: () => summaFrac.div(r), misstag: `Att dividera med ${F(1, r)} är att multiplicera med ${r}, inte att dela med ${r}.` },
        { varde: () => new Frac(r, p * q), misstag: 'Du glömde att förlänga täljarna när du gjorde liknämnigt.' },
      ],
      losning: [
        `Täljaren: ${F(1, p)} + ${F(1, q)} = ${F(q, p * q)} + ${F(p, p * q)} = ${F(p + q, p * q)}`,
        `Att dela med ${F(1, r)} är samma sak som att multiplicera med ${r}: ${F(p + q, p * q)} · ${r} = ${fmt.frac(ratt)}`,
        `Svar: ${fmt.frac(ratt)}`,
      ],
      params: { op: 'dubbel', p, q, r },
    };
  }

  HP.registerTemplate({
    id: 'xyz-brak-multdiv',
    delprov: 'XYZ',
    omrade: 'brak',
    titel: 'Multiplikation och division av bråk',
    nivaer: [2, 3],
    generate(rng, niva) {
      if (niva === 2) return tvaBrak(rng);
      return rng.chance(0.5) ? textuppgift(rng) : dubbelbrak(rng);
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
