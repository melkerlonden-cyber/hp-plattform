/*
 * XYZ – Sannolikhet med tärningar och mynt.
 * Nivå 1: en tärning. Nivå 2: summan av två tärningar. Nivå 3: flera myntkast.
 */
(function (root) {
  'use strict';
  const HP = root.HP;
  const { fmt, Frac } = HP;
  const F = fmt.frac;

  function binom(n, k) {
    let r = 1;
    for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
    return r;
  }

  function enTarning(rng) {
    const typ = rng.pick(['minst', 'hogst', 'jamnt', 'primtal']);
    let fraga, gynnsamma, lista, k = null;
    if (typ === 'minst') {
      k = rng.int(2, 5);
      lista = [1, 2, 3, 4, 5, 6].filter((x) => x >= k);
      fraga = `Man kastar en vanlig tärning. Vad är sannolikheten att få minst ${k}?`;
    } else if (typ === 'hogst') {
      k = rng.int(2, 5);
      lista = [1, 2, 3, 4, 5, 6].filter((x) => x <= k);
      fraga = `Man kastar en vanlig tärning. Vad är sannolikheten att få högst ${k}?`;
    } else if (typ === 'jamnt') {
      lista = [2, 4, 6];
      fraga = 'Man kastar en vanlig tärning. Vad är sannolikheten att få ett jämnt tal?';
    } else {
      lista = [2, 3, 5];
      fraga = 'Man kastar en vanlig tärning. Vad är sannolikheten att få ett primtal?';
    }
    gynnsamma = lista.length;
    const ratt = new Frac(gynnsamma, 6);
    return {
      fraga,
      ratt,
      distraktorer: [
        { varde: () => new Frac(gynnsamma - 1, 6), misstag: 'Räkna noga vilka utfall som ingår – "minst" och "högst" inkluderar gränsvärdet.' },
        { varde: () => new Frac(gynnsamma + 1, 6), misstag: 'Räkna noga vilka utfall som ingår.' },
        { varde: () => new Frac(1, 6), misstag: 'Det är sannolikheten för ett enda bestämt utfall.' },
        { varde: () => new Frac(6 - gynnsamma, 6), misstag: 'Det är sannolikheten för motsatt händelse.' },
      ],
      losning: [`Gynnsamma utfall: ${lista.join(', ')} (${gynnsamma} st) av 6 möjliga.`, `P = ${fmt.fracRaw(gynnsamma, 6)}${ratt.d !== 6 ? ` = ${F(ratt)}` : ''}`],
      params: { typ, k },
    };
  }

  function tvaTarningar(rng) {
    const s = rng.int(3, 11);
    const minst = rng.chance(0.4);
    let antal = 0;
    const par = [];
    for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (minst ? a + b >= s : a + b === s) {
      antal++;
      if (!minst) par.push(`(${a}, ${b})`);
    }
    const ratt = new Frac(antal, 36);
    return {
      fraga: `Man kastar två vanliga tärningar. Vad är sannolikheten att summan blir ${minst ? `minst ${s}` : s}?`,
      ratt,
      distraktorer: [
        { varde: () => new Frac(minst ? 13 - s : 1, 11), misstag: `De ${12 - 2 + 1} möjliga summorna (2–12) är inte lika sannolika.` },
        { varde: () => new Frac(minst ? antal - 1 : Math.ceil(antal / 2), 36), misstag: minst ? 'Glöm inte att räkna med gränsvärdet.' : 'Ordningen spelar roll: (1, 2) och (2, 1) är olika utfall.' },
        { varde: () => new Frac(antal, 12), misstag: 'Det finns 6 · 6 = 36 möjliga utfall, inte 6 + 6 = 12.' },
      ],
      fyllnad: [new Frac(antal + 1, 36), new Frac(antal + 2, 36)],
      losning: [
        'Två tärningar ger 6 · 6 = 36 lika sannolika utfall.',
        minst ? `Räkna utfallen med summa ${s} eller mer: ${antal} st.` : `Utfall med summan ${s}: ${par.join(', ')} – ${antal} st.`,
        `P = ${fmt.fracRaw(antal, 36)}${ratt.d !== 36 ? ` = ${F(ratt)}` : ''}`,
      ],
      params: { typ: minst ? 'summaMinst' : 'summa', s },
    };
  }

  function mynt(rng) {
    const n = rng.int(3, 4);
    if (rng.chance(0.4)) {
      const ratt = new Frac(2 ** n - 1, 2 ** n);
      return {
        fraga: `Man kastar ett mynt ${n} gånger. Vad är sannolikheten att få krona minst en gång?`,
        ratt,
        distraktorer: [
          { varde: () => new Frac(1, 2 ** n), misstag: 'Det är sannolikheten att få krona ingen gång (eller varje gång).' },
          { varde: () => new Frac(n, 2 * n), misstag: 'Sannolikheter för olika kast kan inte adderas eller medelvärdesbildas så.' },
          { varde: () => new Frac(n - 1, n), misstag: 'Räkna med komplementhändelsen: 1 − P(ingen krona).' },
        ],
        losning: [`P(ingen krona) = (${F(new Frac(1, 2))})<sup>${n}</sup> = ${fmt.fracRaw(1, 2 ** n)}`, `P(minst en krona) = 1 − ${fmt.fracRaw(1, 2 ** n)} = ${F(ratt)}`],
        params: { typ: 'minstEnKrona', n },
      };
    }
    const k = rng.int(1, n - 1);
    const ratt = new Frac(binom(n, k), 2 ** n);
    return {
      fraga: `Man kastar ett mynt ${n} gånger. Vad är sannolikheten att få krona exakt ${k} gång${k > 1 ? 'er' : ''}?`,
      ratt,
      distraktorer: [
        { varde: () => new Frac(1, 2 ** n), misstag: `Det är sannolikheten för en bestämd ordning – men krona kan komma i ${binom(n, k)} olika ordningar.` },
        { varde: () => new Frac(k, n), misstag: 'Det är andelen kast, inte sannolikheten.' },
        { varde: () => new Frac(1, n + 1), misstag: 'Antalet kronor (0, 1, …) är inte lika sannolika.' },
      ],
      losning: [
        `Det finns 2<sup>${n}</sup> = ${2 ** n} lika sannolika följder.`,
        `Följder med exakt ${k} krona: ${binom(n, k)} st (välj vilka ${k} av ${n} kast som blir krona).`,
        `P = ${fmt.fracRaw(binom(n, k), 2 ** n)}${ratt.d !== 2 ** n ? ` = ${F(ratt)}` : ''}`,
      ],
      params: { typ: 'exaktKrona', n, k },
    };
  }

  HP.registerTemplate({
    id: 'xyz-sannolikhet-tarning',
    delprov: 'XYZ',
    omrade: 'sannolikhet',
    titel: 'Sannolikhet – tärningar och mynt',
    nivaer: [1, 2, 3],
    generate(rng, niva) {
      return { ...valj(rng, niva), min: 0, max: 1 };
    },
  });

  function valj(rng, niva) {
    if (niva === 1) return enTarning(rng);
    if (niva === 2) return tvaTarningar(rng);
    return mynt(rng);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
