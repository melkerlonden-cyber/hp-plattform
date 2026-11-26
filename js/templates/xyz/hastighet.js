/*
 * XYZ – Hastighet, sträcka och tid.
 * Nivå 1: s = v · t. Nivå 2: tid i minuter (enhetsfällan).
 * Nivå 3: medelhastighet fram och tillbaka (inte medelvärdet av hastigheterna!).
 */
(function (root) {
  'use strict';
  const HP = root.HP;
  const { fmt, lcm } = HP;
  const n = fmt.num;

  function grund(rng) {
    const v = rng.int(4, 12) * 10;
    const t = rng.pick([0.5, 1.5, 2, 2.5, 3, 4]);
    const s = v * t;
    const typ = rng.pick(['stracka', 'tid', 'hastighet']);
    if (typ === 'stracka') {
      return {
        fraga: `En bil kör med den konstanta hastigheten ${v} km/h i ${n(t)} timmar. Hur långt kör bilen?`,
        ratt: s,
        enhet: ' km',
        distraktorer: [
          { varde: v / t, misstag: 'Sträckan är hastighet gånger tid, inte hastighet delat med tid.' },
          { varde: v + t, misstag: 'Sträcka = hastighet · tid.' },
          { varde: v * Math.floor(t), misstag: 'Glöm inte den halva timmen.' },
        ],
        losning: ['s = v · t', `${v} · ${n(t)} = ${n(s)} km`],
        params: { typ, v, t },
      };
    }
    if (typ === 'tid') {
      return {
        fraga: `Ett tåg kör ${n(s)} km med den konstanta hastigheten ${v} km/h. Hur lång tid tar resan?`,
        ratt: t,
        enhet: ' h',
        distraktorer: [
          { varde: v / s, misstag: 'Tiden är sträckan delat med hastigheten, inte tvärtom.' },
          { varde: s * v, misstag: 'Tid = sträcka / hastighet.' },
          { varde: t * 60 / 100, misstag: 'Kontrollera enheten – svaret ska vara i timmar.' },
        ],
        fyllnad: [t + 0.5, t - 0.5, t + 1],
        min: 0.1,
        losning: ['t = s / v', `${n(s)} / ${v} = ${n(t)} h`],
        params: { typ, s, v },
      };
    }
    return {
      fraga: `En buss kör ${n(s)} km på ${n(t)} timmar. Vad är bussens medelhastighet?`,
      ratt: v,
      enhet: ' km/h',
      distraktorer: [
        { varde: s * t, misstag: 'Hastigheten är sträckan delat med tiden.' },
        { varde: t / s, misstag: 'Du delade åt fel håll.' },
        { varde: s / Math.ceil(t), misstag: 'Räkna med den exakta tiden.' },
      ],
      losning: ['v = s / t', `${n(s)} / ${n(t)} = ${v} km/h`],
      params: { typ, s, t },
    };
  }

  function minuter(rng) {
    let v, m, s;
    do {
      v = rng.pick([12, 15, 16, 18, 20, 24, 30, 36, 40, 45, 48, 60, 72, 80, 90]);
      m = rng.pick([10, 15, 20, 25, 30, 40, 45, 50]);
      s = (v * m) / 60;
    } while (!HP.engine.isNice(s, 1));
    const fordon = rng.pick(['En cyklist', 'En löpare', 'En moped']);
    return {
      fraga: `${fordon} färdas ${n(s)} km på ${m} minuter. Vad är medelhastigheten i km/h?`,
      ratt: v,
      enhet: ' km/h',
      maxDecimaler: 1,
      distraktorer: [
        { varde: (s * 100) / m, misstag: `${m} minuter är inte 0,${m} timmar – en timme har 60 minuter.` },
        { varde: s / m, misstag: 'Det är hastigheten i km per minut – omvandla till km/h.' },
        { varde: (s * m) / 60, misstag: 'Dela sträckan med tiden.' },
      ],
      losning: [`${m} minuter = ${m}/60 h = ${n(m / 60, 3)} h`, `v = ${n(s)} / ${n(m / 60, 3)} = ${n(s)} · ${fmt.fracHtml(60, m)} = ${v} km/h`],
      params: { typ: 'minuter', s, m },
    };
  }

  function framTillbaka(rng) {
    const [v1, v2] = rng.pick([[30, 60], [40, 60], [60, 90], [20, 30], [60, 120], [40, 120], [45, 90], [36, 45], [30, 45], [50, 75]]);
    const D = lcm(v1, v2) * rng.int(1, 2);
    const t1 = D / v1, t2 = D / v2;
    const ratt = (2 * D) / (t1 + t2);
    const [a, b] = rng.chance(0.5) ? [v1, v2] : [v2, v1];
    return {
      fraga: `En bil kör ${D} km till en stad med medelhastigheten ${a} km/h och samma väg tillbaka med medelhastigheten ${b} km/h. Vad är medelhastigheten för hela resan?`,
      ratt,
      enhet: ' km/h',
      maxDecimaler: 1,
      distraktorer: [
        { varde: (v1 + v2) / 2, misstag: 'Bilen kör längre tid med den lägre hastigheten – medelhastigheten är total sträcka / total tid.' },
        { varde: (2 * D) / Math.max(t1, t2), misstag: 'Tiden ska vara summan av båda delarna.' },
        { varde: D / (t1 + t2), misstag: 'Den totala sträckan är fram och tillbaka: 2 · ' + D + ' km.' },
      ],
      losning: [
        `Tid dit: ${D} / ${a} = ${n(D / a)} h. Tid tillbaka: ${D} / ${b} = ${n(D / b)} h.`,
        `Total sträcka ${2 * D} km, total tid ${n(t1 + t2)} h.`,
        `Medelhastighet: ${2 * D} / ${n(t1 + t2)} = ${n(ratt)} km/h`,
      ],
      params: { typ: 'framTillbaka', D, a, b },
    };
  }

  HP.registerTemplate({
    id: 'xyz-hastighet',
    delprov: 'XYZ',
    omrade: 'hastighet',
    titel: 'Hastighet, sträcka och tid',
    nivaer: [1, 2, 3],
    generate(rng, niva) {
      if (niva === 1) return grund(rng);
      if (niva === 2) return minuter(rng);
      return framTillbaka(rng);
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
