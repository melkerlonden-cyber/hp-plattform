/*
 * XYZ – Addition och subtraktion av bråk.
 * Nivå 1: två bråk. Nivå 2: tre bråk.
 */
(function (root) {
  'use strict';
  const HP = root.HP;
  const { fmt, Frac, gcd, lcm } = HP;
  const MINUS = fmt.MINUS;

  /** Slumpar ett äkta, förkortat bråk med nämnare från listan. */
  function brak(rng, namnare) {
    const d = rng.pick(namnare);
    let n;
    do n = rng.int(1, d - 1);
    while (gcd(n, d) !== 1);
    return { n, d };
  }

  /** Förklaring med gemensam nämnare för termer [{n, d, s}] där s = ±1. */
  function forklaring(termer, svar) {
    const L = termer.reduce((acc, t) => lcm(acc, t.d), 1);
    const forl = termer.map((t, i) => {
      const op = i === 0 ? (t.s < 0 ? MINUS : '') : t.s < 0 ? ` ${MINUS} ` : ' + ';
      return op + fmt.fracRaw(t.n * (L / t.d), L);
    });
    const summa = termer.reduce((acc, t) => acc + t.s * t.n * (L / t.d), 0);
    const steg = [
      `Gör liknämnigt. Minsta gemensamma nämnare är ${L}.`,
      `${forl.join('')} = ${fmt.fracRaw(summa, L)}`,
    ];
    const kort = new Frac(summa, L);
    if (kort.d !== L) steg.push(`Förkorta: ${fmt.fracRaw(summa, L)} = ${fmt.frac(kort)}`);
    steg.push(`Svar: ${fmt.frac(svar)}`);
    return steg;
  }

  function uttryck(termer) {
    return termer
      .map((t, i) => (i === 0 ? '' : t.s < 0 ? ` ${MINUS} ` : ' + ') + fmt.fracRaw(t.n, t.d))
      .join('');
  }

  const summa = (termer) => termer.reduce((acc, t) => acc.add(new Frac(t.s * t.n, t.d)), new Frac(0));

  function tvaBrak(rng) {
    let x, y;
    do {
      x = brak(rng, [2, 3, 4, 5, 6, 8, 9, 10]);
      y = brak(rng, [2, 3, 4, 5, 6, 8, 9, 10]);
    } while (x.d === y.d);
    const s = rng.sign();
    const termer = [{ ...x, s: 1 }, { ...y, s }];
    const ratt = summa(termer);
    const L = lcm(x.d, y.d);
    return {
      fraga: `Vad är ${uttryck(termer)}?`,
      ratt,
      distraktorer: [
        { varde: () => new Frac(x.n + s * y.n, x.d + y.d), misstag: 'Täljare och nämnare kan inte adderas var för sig – gör liknämnigt först.' },
        { varde: () => new Frac(x.n + s * y.n, L), misstag: 'Du gjorde liknämnigt men glömde att förlänga täljarna.' },
        { varde: () => summa([termer[0], { ...y, s: -s }]), misstag: 'Du räknade med fel räknesätt (+ och − förväxlade).' },
      ],
      losning: forklaring(termer, ratt),
      params: { termer },
    };
  }

  function treBrak(rng) {
    const N = [2, 3, 4, 5, 6, 8, 10, 12];
    let termer, ratt;
    do {
      const x = brak(rng, N);
      const y = brak(rng, N);
      const z = brak(rng, N);
      termer = [{ ...x, s: 1 }, { ...y, s: rng.sign() }, { ...z, s: -1 }];
      ratt = summa(termer);
    } while (
      ratt.n === 0 ||
      ratt.d > 60 ||
      new Set(termer.map((t) => t.d)).size < 2 ||
      new Set(termer.map((t) => `${t.n}/${t.d}`)).size < 3
    );
    const L = termer.reduce((acc, t) => lcm(acc, t.d), 1);
    const tSum = termer.reduce((acc, t) => acc + t.s * t.n, 0);
    const nSum = termer.reduce((acc, t) => acc + t.d, 0);
    return {
      fraga: `Vad är ${uttryck(termer)}?`,
      ratt,
      distraktorer: [
        { varde: () => new Frac(tSum, nSum), misstag: 'Täljare och nämnare kan inte adderas var för sig.' },
        { varde: () => summa([termer[0], termer[1], { ...termer[2], s: 1 }]), misstag: 'Teckenfel – den sista termen ska subtraheras.' },
        { varde: () => new Frac(tSum, L), misstag: 'Du gjorde liknämnigt men glömde att förlänga täljarna.' },
      ],
      losning: forklaring(termer, ratt),
      params: { termer },
    };
  }

  HP.registerTemplate({
    id: 'xyz-brak-addsub',
    delprov: 'XYZ',
    omrade: 'brak',
    titel: 'Addition och subtraktion av bråk',
    nivaer: [1, 2],
    generate(rng, niva) {
      return niva === 1 ? tvaBrak(rng) : treBrak(rng);
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
