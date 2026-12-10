/*
 * XYZ – Ekvationer med parenteser och bråk, x i båda leden.
 * Nivå 2: a(x + b) = cx + d.   Nivå 3: (x + a)/b = (x − c)/d.
 */
(function (root) {
  'use strict';
  const HP = root.HP;
  const { fmt, Frac } = HP;
  const n = fmt.num;
  const M = fmt.MINUS;

  function parentes(rng) {
    let a, b, c, x, d;
    do {
      a = rng.int(2, 6);
      b = rng.intNonZero(-9, 9);
      c = rng.intExcept(1, 9, [a]);
      x = rng.intNonZero(-9, 9);
      d = a * (x + b) - c * x;
    } while (d === 0 || Math.abs(d) > 60);
    const ab = a * b;
    return {
      fraga: `Lös ekvationen ${a}(${fmt.linear(1, 'x', b)}) = ${fmt.linear(c, 'x', d)}. Vad är x?`,
      ratt: new Frac(x),
      distraktorer: [
        { varde: () => new Frac(d - b, a - c), misstag: `Du glömde att multiplicera in ${a} i ${n(b)} när parentesen löstes upp.` },
        { varde: () => new Frac(d + ab, a - c), misstag: `Teckenfel – när ${n(ab)} flyttas över byter den tecken.` },
        { varde: () => new Frac(d - ab, a + c), misstag: `Teckenfel – när ${c}x flyttas över blir det ${M}${c}x.` },
      ],
      losning: [
        `Multiplicera in i parentesen: ${fmt.linear(a, 'x', ab)} = ${fmt.linear(c, 'x', d)}`,
        `Samla x i vänsterledet och talen i högerledet: ${a}x ${M} ${c}x = ${n(d)}${fmt.signed(-ab)}`,
        `${fmt.linear(a - c, 'x', 0)} = ${n(d - ab)}  ⇒  x = ${n(x)}`,
      ],
      snabbvag: (built) =>
        HP.snabbBakvant(
          built,
          'Sätt in svarsalternativen i ekvationen i stället för att lösa den – det alternativ som stämmer är rätt.',
          (x) => {
            const vl = a * (x + b), hl = c * x + d;
            return { vl, hl, text: `VL = ${a} · (${n(x)}${fmt.signed(b)}) = ${n(vl)} och HL = ${c} · ${fmt.paren(x)}${fmt.signed(d)} = ${n(hl)}` };
          },
          { heltal: true }
        ),
      params: { typ: 'parentes', a, b, c, d },
    };
  }

  function brakEkvation(rng) {
    let b, d, k, x, a, c;
    do {
      b = rng.int(2, 6);
      d = rng.intExcept(2, 6, [b]);
      k = rng.intNonZero(-5, 5);
      x = rng.int(-10, 10);
      a = k * b - x;
      c = x - k * d;
    } while (a === 0 || c === 0 || Math.abs(a) > 20 || Math.abs(c) > 20);
    // d(x + a) = b(x − c)  ⇒  (d − b)x = −bc − da
    return {
      fraga: `Lös ekvationen ${fmt.fracHtml(fmt.linear(1, 'x', a), b)} = ${fmt.fracHtml(fmt.linear(1, 'x', -c), d)}. Vad är x?`,
      ratt: new Frac(x),
      distraktorer: [
        { varde: () => new Frac(-d * c - b * a, b - d), misstag: 'Fel vid korsmultiplikationen – varje täljare ska multipliceras med den andra sidans nämnare.' },
        { varde: () => new Frac(b * c - d * a, d - b), misstag: `Teckenfel när ${fmt.linear(1, 'x', -c)} multiplicerades med ${b}.` },
        { varde: () => new Frac(-b * c - a, d - b), misstag: `Du glömde att multiplicera ${n(a)} med ${d}.` },
      ],
      losning: [
        `Multiplicera båda leden med ${b} · ${d} = ${b * d} (korsmultiplicera): ${d}(${fmt.linear(1, 'x', a)}) = ${b}(${fmt.linear(1, 'x', -c)})`,
        `${fmt.linear(d, 'x', d * a)} = ${fmt.linear(b, 'x', -b * c)}`,
        `${fmt.linear(d - b, 'x', 0)} = ${n(-b * c - d * a)}  ⇒  x = ${n(x)}`,
      ],
      params: { typ: 'brak', a, b, c, d },
    };
  }

  HP.registerTemplate({
    id: 'xyz-ekvation-parentes',
    delprov: 'XYZ',
    omrade: 'ekvationer',
    titel: 'Ekvationer med parenteser och bråk',
    nivaer: [2, 3],
    generate(rng, niva) {
      return niva === 2 ? parentes(rng) : brakEkvation(rng);
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
