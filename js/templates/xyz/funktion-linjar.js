/*
 * XYZ – Linjära funktioner f(x) = kx + m.
 * Nivå 1: beräkna f(a). Nivå 2: lös f(x) = c. Nivå 3: bestäm f(c) ur två funktionsvärden.
 */
(function (root) {
  'use strict';
  const HP = root.HP;
  const { fmt, Frac } = HP;
  const n = fmt.num;
  const P = fmt.paren;

  function berakna(rng) {
    const k = rng.intNonZero(-6, 6);
    const m = rng.intNonZero(-10, 10);
    const a = rng.intNonZero(-5, 5);
    const ratt = k * a + m;
    return {
      fraga: `Funktionen f ges av f(x) = ${fmt.linear(k, 'x', m)}. Vad är f(${n(a)})?`,
      ratt,
      distraktorer: [
        { varde: k * (a + m), misstag: `Bara x ska multipliceras med ${n(k)}, inte ${n(m)}.` },
        { varde: k * a - m, misstag: 'Teckenfel på konstanttermen.' },
        { varde: -k * a + m, misstag: `Teckenfel när ${n(a)} sattes in.` },
        { varde: k + a + m, misstag: `${n(k)}x betyder ${n(k)} · x, inte ${n(k)} + x.` },
      ],
      losning: [`Ersätt x med ${n(a)}: f(${n(a)}) = ${n(k)} · ${P(a)}${fmt.signed(m)}`, `= ${n(k * a)}${fmt.signed(m)} = ${n(ratt)}`],
      params: { typ: 'berakna', k, m, a },
    };
  }

  function losa(rng) {
    const k = rng.intExcept(-6, 6, [0, 1]);
    const m = rng.intNonZero(-10, 10);
    const x0 = rng.intNonZero(-8, 8);
    const c = k * x0 + m;
    return {
      fraga: `Funktionen f ges av f(x) = ${fmt.linear(k, 'x', m)}. För vilket x är f(x) = ${n(c)}?`,
      ratt: new Frac(x0),
      distraktorer: [
        { varde: () => new Frac(c + m, k), misstag: `Teckenfel – ${n(m)} ska flyttas över med ombytt tecken.` },
        { varde: k * c + m, misstag: `Du räknade ut f(${n(c)}) i stället för att lösa f(x) = ${n(c)}.` },
        { varde: () => new Frac((c - m) * k), misstag: `Du multiplicerade med ${n(k)} i stället för att dividera.` },
      ],
      losning: [`Lös ekvationen ${fmt.linear(k, 'x', m)} = ${n(c)}.`, `${n(k)}x = ${n(c)}${fmt.signed(-m)} = ${n(c - m)}`, `x = ${n(c - m)} / ${P(k)} = ${n(x0)}`],
      params: { typ: 'losa', k, m, c },
    };
  }

  function tvaVarden(rng) {
    let k, m, a, b, c;
    do {
      k = rng.intNonZero(-5, 5);
      m = rng.int(-10, 10);
      a = rng.int(-3, 6);
      b = rng.int(-3, 6);
      c = rng.int(-4, 9);
    } while (a === b || c === a || c === b || m === 0);
    const fa = k * a + m, fb = k * b + m;
    const ratt = k * c + m;
    return {
      fraga: `f är en linjär funktion där f(${n(a)}) = ${n(fa)} och f(${n(b)}) = ${n(fb)}. Vad är f(${n(c)})?`,
      ratt,
      distraktorer: [
        { varde: k * c, misstag: 'Du räknade ut lutningen men glömde konstanttermen m.' },
        { varde: () => (b !== 0 ? new Frac(fb * c, b) : NaN), misstag: 'En linjär funktion är inte proportionell om linjen inte går genom origo.' },
        { varde: -k * c + m, misstag: 'Teckenfel i lutningen.' },
        { varde: fa + fb, misstag: 'Funktionsvärden kan inte adderas så.' },
      ],
      losning: [
        `Lutningen: k = ${fmt.fracHtml(`${n(fb)} ${fmt.MINUS} ${P(fa)}`, `${n(b)} ${fmt.MINUS} ${P(a)}`)} = ${fmt.fracHtml(n(fb - fa), n(b - a))} = ${n(k)}`,
        `m-värdet: f(${n(a)}) = ${n(k)} · ${P(a)} + m = ${n(fa)} ⇒ m = ${n(m)}`,
        `f(x) = ${fmt.linear(k, 'x', m)}, så f(${n(c)}) = ${n(k)} · ${P(c)}${fmt.signed(m)} = ${n(ratt)}`,
      ],
      params: { typ: 'tvaVarden', a, fa, b, fb, c },
    };
  }

  HP.registerTemplate({
    id: 'xyz-funktion-linjar',
    delprov: 'XYZ',
    omrade: 'funktioner',
    titel: 'Linjära funktioner',
    nivaer: [1, 2, 3],
    generate(rng, niva) {
      if (niva === 1) return berakna(rng);
      if (niva === 2) return losa(rng);
      return tvaVarden(rng);
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
