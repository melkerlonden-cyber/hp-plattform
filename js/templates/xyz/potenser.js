/*
 * XYZ – Potenslagar.
 * Nivå 1: räkna ut aᵐ · aⁿ eller aᵐ / aⁿ.
 * Nivå 2: förenkla uttryck med x.
 * Nivå 3: skriv om till samma bas (t.ex. 8ᵃ · 4ᵇ / 2ᶜ som en potens av 2).
 */
(function (root) {
  'use strict';
  const HP = root.HP;
  const { fmt } = HP;
  const P = fmt.pow;
  const M = fmt.MINUS;

  const xPot = (e) => ({ key: `x:${e}`, html: e === 0 ? '1' : e === 1 ? 'x' : P('x', e) });
  const basPot = (b, e) => ({ key: `pow:${b}:${e}`, html: P(b, e) });

  function numeriskt(rng) {
    const a = rng.pick([2, 2, 3, 5, 10]);
    const maxExp = { 2: 10, 3: 8, 5: 6, 10: 5 }[a];
    if (rng.chance(0.5)) {
      const m = rng.int(1, maxExp - 1);
      const n = rng.int(1, maxExp - m);
      const e = m + n;
      return {
        fraga: `Vad är ${P(a, m)} · ${P(a, n)}?`,
        ratt: a ** e,
        distraktorer: [
          { varde: a ** (m * n), misstag: 'Vid multiplikation med samma bas adderas exponenterna – de multipliceras inte.' },
          { varde: (a * a) ** e, misstag: 'Baserna ska inte multipliceras – basen är fortfarande ' + a + '.' },
          { varde: a * e, misstag: `${P(a, e)} betyder ${a} multiplicerat med sig självt ${e} gånger, inte ${a} · ${e}.` },
        ],
        fyllnad: [a ** (e - 1), a ** (e + 1), a ** (e + 2)],
        losning: [
          'Samma bas: exponenterna adderas, aᵐ · aⁿ = aᵐ⁺ⁿ.',
          `${P(a, m)} · ${P(a, n)} = ${P(a, e)} = ${fmt.num(a ** e)}`,
        ],
        params: { op: 'mul', a, m, n },
      };
    }
    const n = rng.int(1, maxExp - 1);
    const m = rng.int(n, maxExp);
    const e = m - n;
    return {
      fraga: `Vad är ${fmt.fracHtml(P(a, m), P(a, n))}?`,
      ratt: a ** e,
      distraktorer: [
        { varde: a ** (m / n), misstag: 'Vid division med samma bas subtraheras exponenterna – de divideras inte.' },
        { varde: a ** (m + n), misstag: 'Vid division ska exponenterna subtraheras, inte adderas.' },
        { varde: e === 0 ? 0 : a * e, misstag: e === 0 ? 'Allt (utom 0) upphöjt till 0 är 1, inte 0.' : `${P(a, e)} är inte ${a} · ${e}.` },
      ],
      fyllnad: [a ** (e + 1), a ** (e + 2), a ** Math.max(0, e - 1)],
      losning: [
        'Samma bas: exponenterna subtraheras, aᵐ / aⁿ = aᵐ⁻ⁿ.',
        `${P(a, m)} / ${P(a, n)} = ${P(a, e)} = ${fmt.num(a ** e)}`,
      ],
      params: { op: 'div', a, m, n },
    };
  }

  function symboliskt(rng) {
    const typ = rng.pick(['mulDiv', 'potPot', 'negativ']);
    let fraga, e, distr, steg, params;
    if (typ === 'mulDiv') {
      const m = rng.int(2, 7), n = rng.int(2, 7), k = rng.int(1, 6);
      e = m + n - k;
      fraga = `Förenkla ${fmt.fracHtml(`${P('x', m)} · ${P('x', n)}`, P('x', k))}`;
      distr = [
        { varde: xPot(m * n - k), misstag: 'Vid multiplikation adderas exponenterna – de multipliceras inte.' },
        { varde: xPot(m + n + k), misstag: 'Vid division subtraheras exponenterna.' },
        { varde: xPot(Number.isInteger((m + n) / k) ? (m + n) / k : m + n), misstag: (m + n) % k === 0 ? 'Vid division subtraheras exponenterna – de divideras inte.' : 'Du glömde nämnaren.' },
      ];
      steg = [`Täljaren: ${P('x', m)} · ${P('x', n)} = ${P('x', m + n)}`, `Division: ${P('x', `${m + n} ${M} ${k}`)} = ${xPot(e).html}`];
      params = { typ, m, n, k };
    } else if (typ === 'potPot') {
      const m = rng.int(2, 5), n = rng.int(2, 4), k = rng.int(1, 6);
      e = m * n + k;
      fraga = `Förenkla (${P('x', m)})<sup>${n}</sup> · ${P('x', k)}`;
      distr = [
        { varde: xPot(m + n + k), misstag: 'Potens av potens: exponenterna multipliceras, (xᵐ)ⁿ = xᵐⁿ.' },
        { varde: xPot(m * n * k), misstag: 'Vid multiplikation med samma bas adderas exponenterna.' },
        { varde: xPot((m + n) * k), misstag: 'Du blandade ihop reglerna – (xᵐ)ⁿ = xᵐⁿ och xᵃ · xᵇ = xᵃ⁺ᵇ.' },
      ];
      steg = [`Potens av potens: (${P('x', m)})<sup>${n}</sup> = ${P('x', m * n)}`, `${P('x', m * n)} · ${P('x', k)} = ${P('x', e)}`];
      params = { typ, m, n, k };
    } else {
      const m = rng.int(1, 5), n = rng.int(m + 1, 9);
      e = m - n;
      fraga = `Förenkla ${fmt.fracHtml(P('x', m), P('x', n))}`;
      distr = [
        { varde: xPot(n - m), misstag: 'Exponenten i nämnaren ska dras bort från täljarens: m − n, inte n − m.' },
        { varde: xPot(m + n), misstag: 'Vid division subtraheras exponenterna.' },
        { varde: xPot(-(m + n)), misstag: 'Vid division subtraheras exponenterna – de adderas inte.' },
      ];
      steg = [`${P('x', m)} / ${P('x', n)} = ${P('x', `${m} ${M} ${n}`)} = ${P('x', e)}`, `(Det kan också skrivas ${fmt.fracHtml('1', xPot(n - m).html)}.)`];
      params = { typ, m, n };
    }
    return {
      fraga,
      ratt: xPot(e),
      distraktorer: distr,
      fyllnad: [xPot(e + 1), xPot(e - 1), xPot(e + 2), xPot(e - 2)],
      losning: [...steg, `Svar: ${xPot(e).html}`],
      params,
    };
  }

  function sammaBas(rng) {
    const B = rng.pick([2, 2, 3]);
    const a = rng.int(1, 4), b = rng.int(1, 4), c = rng.int(1, 6);
    const e = 3 * a + 2 * b - c;
    const B3 = B ** 3, B2 = B ** 2;
    return {
      fraga: `Skriv ${fmt.fracHtml(`${P(B3, a)} · ${P(B2, b)}`, P(B, c))} som en potens av ${B}.`,
      ratt: basPot(B, e),
      distraktorer: [
        { varde: basPot(B, a + b - c), misstag: `Du glömde att skriva om ${B3} och ${B2} som potenser av ${B} först.` },
        { varde: basPot(B, 3 * a + 2 * b + c), misstag: 'Vid division subtraheras exponenterna.' },
        { varde: basPot(B, a + 3 + b + 2 - c), misstag: `(${P(B, 3)})<sup>${a}</sup> = ${P(B, `3·${a}`)} – exponenterna multipliceras, inte adderas.` },
      ],
      fyllnad: [basPot(B, e + 1), basPot(B, e - 1), basPot(B, e + 2)],
      losning: [
        `Skriv om: ${B3} = ${P(B, 3)} och ${B2} = ${P(B, 2)}.`,
        `${P(B3, a)} = ${P(B, 3 * a)} och ${P(B2, b)} = ${P(B, 2 * b)}`,
        `${P(B, 3 * a)} · ${P(B, 2 * b)} / ${P(B, c)} = ${P(B, `${3 * a} + ${2 * b} ${M} ${c}`)} = ${P(B, e)}`,
      ],
      params: { B, a, b, c },
    };
  }

  HP.registerTemplate({
    id: 'xyz-potenser',
    delprov: 'XYZ',
    omrade: 'potenser',
    titel: 'Potenslagar',
    nivaer: [1, 2, 3],
    generate(rng, niva) {
      if (niva === 1) return numeriskt(rng);
      if (niva === 2) return symboliskt(rng);
      return sammaBas(rng);
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
