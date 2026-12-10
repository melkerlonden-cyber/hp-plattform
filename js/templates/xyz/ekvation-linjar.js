/*
 * XYZ – Enkla linjära ekvationer (nivå 1).
 * Varianter: ax + b = c  och  x/a + b = c.
 */
(function (root) {
  'use strict';
  const HP = root.HP;
  const { fmt, Frac } = HP;
  const n = fmt.num;

  function axb(rng) {
    const a = rng.chance(0.8) ? rng.int(2, 9) : -rng.int(2, 9);
    const x = rng.intNonZero(-9, 9);
    const b = rng.intNonZero(-20, 20);
    const c = a * x + b;
    return {
      fraga: `Lös ekvationen ${fmt.linear(a, 'x', b)} = ${n(c)}. Vad är x?`,
      ratt: new Frac(x),
      distraktorer: [
        { varde: () => new Frac(c + b, a), misstag: `Teckenfel – när ${n(b)} flyttas över byter den tecken.` },
        { varde: () => new Frac(c, a).sub(b), misstag: `Du delade bara högerledet med ${n(a)} och flyttade ${n(b)} efteråt.` },
        { varde: () => new Frac((c - b) * a), misstag: `Du multiplicerade med ${n(a)} i stället för att dividera.` },
        { varde: () => new Frac(-x), misstag: 'Teckenfel i sista steget.' },
      ],
      losning: [
        `${b > 0 ? 'Subtrahera' : 'Addera'} ${n(Math.abs(b))} på båda sidor: ${n(a)}x = ${n(c)}${fmt.signed(-b)} = ${n(c - b)}`,
        `Dela med ${n(a)}: x = ${n(c - b)} / ${fmt.paren(a)} = ${n(x)}`,
        `Kontroll: ${fmt.paren(a)} · ${fmt.paren(x)}${fmt.signed(b)} = ${n(c)} ✓`,
      ],
      snabbvag: (built) =>
        HP.snabbBakvant(
          built,
          'Sätt in svarsalternativen i ekvationen i stället för att lösa den – det alternativ som stämmer är rätt.',
          (x) => ({ vl: a * x + b, hl: c, text: `${fmt.paren(a)} · ${fmt.paren(x)}${fmt.signed(b)} = ${n(a * x + b)}${a * x + b === c ? '' : `, inte ${n(c)}`}` }),
          { heltal: true }
        ),
      params: { typ: 'axb', a, b, c },
    };
  }

  function xDivA(rng) {
    const a = rng.int(2, 6);
    const x = a * rng.intNonZero(-8, 8);
    const b = rng.intNonZero(-12, 12);
    const c = x / a + b;
    return {
      fraga: `Lös ekvationen ${fmt.fracHtml('x', a)}${fmt.signed(b)} = ${n(c)}. Vad är x?`,
      ratt: new Frac(x),
      distraktorer: [
        { varde: () => new Frac(c - b, a), misstag: `Du delade med ${a} i stället för att multiplicera.` },
        { varde: () => new Frac(a * (c + b)), misstag: `Teckenfel – när ${n(b)} flyttas över byter den tecken.` },
        { varde: () => new Frac(a * c - b), misstag: 'Du multiplicerade bara ena ledet med nämnaren.' },
      ],
      losning: [
        `${b > 0 ? 'Subtrahera' : 'Addera'} ${n(Math.abs(b))} på båda sidor: ${fmt.fracHtml('x', a)} = ${n(c - b)}`,
        `Multiplicera med ${a}: x = ${n(c - b)} · ${a} = ${n(x)}`,
        `Kontroll: ${fmt.fracHtml(n(x), a)}${fmt.signed(b)} = ${n(x / a)}${fmt.signed(b)} = ${n(c)} ✓`,
      ],
      snabbvag: (built) =>
        HP.snabbBakvant(
          built,
          'Sätt in svarsalternativen i ekvationen i stället för att lösa den – det alternativ som stämmer är rätt.',
          // Bara alternativ som går jämnt ut med nämnaren går att pröva snabbt i huvudet.
          (x) => (x % a !== 0 ? null : { vl: x / a + b, hl: c, text: `${n(x)} / ${a}${fmt.signed(b)} = ${n(x / a)}${fmt.signed(b)} = ${n(x / a + b)}${x / a + b === c ? '' : `, inte ${n(c)}`}` }),
          { heltal: true }
        ),
      params: { typ: 'xDivA', a, b, c },
    };
  }

  HP.registerTemplate({
    id: 'xyz-ekvation-linjar',
    delprov: 'XYZ',
    omrade: 'ekvationer',
    titel: 'Linjära ekvationer',
    nivaer: [1],
    generate(rng) {
      return rng.chance(0.65) ? axb(rng) : xDivA(rng);
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
