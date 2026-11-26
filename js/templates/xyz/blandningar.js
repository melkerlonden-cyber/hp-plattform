/*
 * XYZ – Blandningar och koncentration.
 * Nivå 1: halt i procent eller mängd ämne. Nivå 2: blanda två lösningar.
 * Nivå 3: späda ut med vatten till en viss halt.
 */
(function (root) {
  'use strict';
  const HP = root.HP;
  const { fmt } = HP;
  const n = fmt.num;

  function halt(rng) {
    let total, pct, salt;
    do {
      total = rng.pick([50, 80, 100, 120, 150, 200, 250, 300, 400, 500]);
      pct = rng.pick([2, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40]);
      salt = (total * pct) / 100;
    } while (!Number.isInteger(salt));
    if (rng.chance(0.5)) {
      return {
        fraga: `${total} g saltlösning innehåller ${salt} g salt. Hur många procent salt innehåller lösningen?`,
        ratt: pct,
        enhet: ' %',
        min: 0,
        max: 100,
        distraktorer: [
          { varde: (100 * salt) / (total - salt), misstag: `Halten räknas på hela lösningen (${total} g), inte bara på vattnet.` },
          { varde: salt, misstag: 'Antalet gram är inte samma sak som procent.' },
          { varde: (salt * 10) / total, misstag: 'Andelen ska multipliceras med 100 för att bli procent.' },
        ],
        losning: [`Halt = mängd salt / total mängd = ${salt} / ${total} = ${n(salt / total, 3)}`, `${n(salt / total, 3)} = ${pct} %`],
        params: { typ: 'halt', total, salt },
      };
    }
    return {
      fraga: `Hur många gram salt finns det i ${total} g av en saltlösning som håller ${pct} % salt?`,
      ratt: salt,
      enhet: ' g',
      distraktorer: [
        { varde: total - salt, misstag: 'Det är mängden vatten.' },
        { varde: total / pct, misstag: `${pct} % betyder ${pct} hundradelar – multiplicera med ${n(pct / 100)}.` },
        { varde: (total * pct) / 10, misstag: 'Dela med 100, inte med 10.' },
      ],
      losning: [`${pct} % av ${total} g = ${n(pct / 100)} · ${total} = ${n(salt)} g`],
      params: { typ: 'mangd', total, pct },
    };
  }

  function blanda(rng) {
    let A, B, p, q, res;
    do {
      A = rng.pick([100, 200, 300, 400, 500, 600]);
      B = rng.pick([100, 200, 300, 400, 500, 600]);
      p = rng.pick([5, 10, 15, 20, 25, 30, 40]);
      q = rng.pick([5, 10, 15, 20, 25, 30, 40]);
      res = (A * p + B * q) / (A + B);
    } while (p === q || A === B || !HP.engine.isNice(res, 1));
    return {
      fraga: `Man blandar ${A} g saltlösning som håller ${p} % salt med ${B} g saltlösning som håller ${q} % salt. Hur många procent salt håller blandningen?`,
      ratt: res,
      enhet: ' %',
      maxDecimaler: 1,
      distraktorer: [
        { varde: (p + q) / 2, misstag: 'Lösningarna är olika stora – du måste väga ihop mängderna salt.' },
        { varde: p + q, misstag: 'Procentsatser kan inte adderas – räkna ut gram salt och dela med total vikt.' },
        { varde: (A * q + B * p) / (A + B), misstag: 'Du kopplade ihop fel mängd med fel halt.' },
      ],
      losning: [
        `Salt: ${n(p / 100)} · ${A} + ${n(q / 100)} · ${B} = ${n((A * p) / 100)} + ${n((B * q) / 100)} = ${n((A * p + B * q) / 100)} g`,
        `Total vikt: ${A} + ${B} = ${A + B} g`,
        `Halt: ${n((A * p + B * q) / 100)} / ${A + B} = ${n(res)} %`,
      ],
      params: { typ: 'blanda', A, p, B, q },
    };
  }

  function spada(rng) {
    let X, p, q, W;
    do {
      X = rng.pick([100, 200, 300, 400, 500, 600, 800]);
      p = rng.pick([10, 12, 15, 20, 24, 25, 30, 40]);
      q = rng.pick([4, 5, 6, 8, 10, 12, 15, 20]);
      W = (X * p) / q - X;
    } while (q >= p || !Number.isInteger(W));
    return {
      fraga: `Man har ${X} g saltlösning som håller ${p} % salt. Hur många gram vatten måste man tillsätta för att lösningen ska hålla ${q} % salt?`,
      ratt: W,
      enhet: ' g',
      min: 1,
      distraktorer: [
        { varde: (X * p) / q, misstag: 'Det är hur mycket lösning det blir totalt – dra bort det du redan har.' },
        { varde: (X * (p - q)) / p, misstag: 'Mängden salt är konstant – ställ upp: salt / (total + vatten) = ny halt.' },
        { varde: (X * (p - q)) / 100, misstag: 'Procentenheterna kan inte räknas om till gram direkt.' },
      ],
      losning: [
        `Salt: ${n(p / 100)} · ${X} = ${n((X * p) / 100)} g. Saltmängden ändras inte när man späder.`,
        `Ny total vikt: ${n((X * p) / 100)} / ${n(q / 100)} = ${n((X * p) / q)} g`,
        `Vatten att tillsätta: ${n((X * p) / q)} − ${X} = ${n(W)} g`,
      ],
      params: { typ: 'spada', X, p, q },
    };
  }

  HP.registerTemplate({
    id: 'xyz-blandningar',
    delprov: 'XYZ',
    omrade: 'blandningar',
    titel: 'Blandningar och koncentration',
    nivaer: [1, 2, 3],
    generate(rng, niva) {
      if (niva === 1) return halt(rng);
      if (niva === 2) return blanda(rng);
      return spada(rng);
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
