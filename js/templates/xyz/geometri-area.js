/*
 * XYZ – Area och omkrets.
 * Nivå 1: triangelns area, rektangelns omkrets.
 * Nivå 2: rektangel (omkrets ur area) och parallelltrapets.
 * Nivå 3: cirkel med svar i π.
 */
(function (root) {
  'use strict';
  const HP = root.HP;
  const { fmt } = HP;
  const n = fmt.num;
  const pi = (k) => ({ key: `pi:${k}`, html: k === 1 ? 'π' : `${n(k)}π`, num: k * Math.PI });

  function niva1(rng) {
    if (rng.chance(0.5)) {
      let b, h;
      do {
        b = rng.int(2, 20);
        h = rng.int(2, 20);
      } while ((b * h) % 2 !== 0 || b === h);
      return {
        fraga: `En triangel har basen ${b} cm och höjden ${h} cm. Vilken area har triangeln?`,
        figur: { typ: 'triangel', vinklar: [rng.int(38, 55), rng.int(42, 60)], sidor: { bas: `${b} cm` }, hojd: `${h} cm` },
        ratt: (b * h) / 2,
        enhet: ' cm²',
        distraktorer: [
          { varde: b * h, misstag: 'Du glömde att dela med 2 – triangeln är halva rektangeln.' },
          { varde: b + h, misstag: 'Arean fås genom multiplikation, inte addition.' },
          { varde: (b + h) / 2, misstag: 'Arean är bas · höjd / 2, inte (bas + höjd) / 2.' },
        ],
        losning: [`Triangelns area = ${fmt.fracHtml('bas · höjd', 2)}`, `${fmt.fracHtml(`${b} · ${h}`, 2)} = ${fmt.fracHtml(b * h, 2)} = ${n((b * h) / 2)} cm²`],
        params: { typ: 'triangel', b, h },
      };
    }
    const a = rng.int(2, 15);
    const b = rng.intExcept(2, 15, [a]);
    return {
      fraga: `En rektangel har sidorna ${a} cm och ${b} cm. Vilken omkrets har rektangeln?`,
      figur: { typ: 'rektangel', b: Math.max(a, b), h: Math.min(a, b), bredd: `${Math.max(a, b)} cm`, hojd: `${Math.min(a, b)} cm` },
      ratt: 2 * (a + b),
      enhet: ' cm',
      distraktorer: [
        { varde: a + b, misstag: 'Det är bara halva omkretsen – rektangeln har fyra sidor.' },
        { varde: a * b, misstag: 'Det är arean, inte omkretsen.' },
        { varde: 2 * a + b, misstag: 'Du räknade bara med tre sidor.' },
      ],
      losning: ['Omkretsen är summan av alla fyra sidor.', `${a} + ${b} + ${a} + ${b} = 2 · (${a} + ${b}) = ${2 * (a + b)} cm`],
      params: { typ: 'rektOmkrets', a, b },
    };
  }

  function niva2(rng) {
    if (rng.chance(0.5)) {
      const s = rng.int(2, 12);
      const t = rng.intExcept(2, 15, [s]);
      const A = s * t;
      return {
        fraga: `En rektangel har arean ${A} cm². Den ena sidan är ${s} cm. Vilken omkrets har rektangeln?`,
        figur: { typ: 'rektangel', b: t, h: s, bredd: '?', hojd: `${s} cm`, bildtext: `Area: ${A} cm²` },
        ratt: 2 * (s + t),
        enhet: ' cm',
        distraktorer: [
          { varde: s + t, misstag: 'Det är halva omkretsen – glöm inte att det finns två av varje sida.' },
          { varde: 4 * s, misstag: 'Rektangeln är inte en kvadrat – räkna först ut den andra sidan.' },
          { varde: 2 * s + t, misstag: 'Du räknade bara med tre sidor.' },
        ],
        losning: [`Den andra sidan: ${A} / ${s} = ${t} cm`, `Omkrets: 2 · (${s} + ${t}) = ${2 * (s + t)} cm`],
        params: { typ: 'rektAreaOmkrets', A, s },
      };
    }
    let a, b, h;
    do {
      a = rng.int(2, 14);
      b = rng.intExcept(2, 14, [a]);
      h = rng.int(2, 12);
    } while (((a + b) * h) % 2 !== 0);
    return {
      fraga: `En parallelltrapets har de parallella sidorna ${a} cm och ${b} cm. Höjden är ${h} cm. Vilken area har parallelltrapetsen?`,
      figur: { typ: 'trapets', a: Math.max(a, b), b: Math.min(a, b), h, etiketter: { a: `${Math.max(a, b)} cm`, b: `${Math.min(a, b)} cm`, h: `${h} cm` } },
      ratt: ((a + b) * h) / 2,
      enhet: ' cm²',
      distraktorer: [
        { varde: (a + b) * h, misstag: 'Du glömde att dela med 2.' },
        { varde: Math.max(a, b) * h, misstag: 'Du räknade som om figuren var en rektangel med den längsta sidan.' },
        { varde: (a * b * h) / 2, misstag: 'De parallella sidorna ska adderas, inte multipliceras.' },
      ],
      losning: [`Parallelltrapetsens area = ${fmt.fracHtml('(a + b) · h', 2)}`, `${fmt.fracHtml(`(${a} + ${b}) · ${h}`, 2)} = ${fmt.fracHtml((a + b) * h, 2)} = ${n(((a + b) * h) / 2)} cm²`],
      params: { typ: 'trapets', a, b, h },
    };
  }

  function niva3(rng) {
    const r = rng.int(2, 10);
    if (rng.chance(0.5)) {
      return {
        fraga: `En cirkel har omkretsen ${n(2 * r)}π cm. Vilken area har cirkeln?`,
        figur: { typ: 'cirkel', radie: 'r', bildtext: `Omkrets: ${n(2 * r)}π cm` },
        ratt: pi(r * r),
        enhet: ' cm²',
        distraktorer: [
          { varde: pi(4 * r * r), misstag: `Du använde diametern ${2 * r} som radie.` },
          { varde: pi(2 * r), misstag: 'Det är omkretsen, inte arean.' },
          { varde: pi(2 * r * r), misstag: 'Arean är πr², inte 2πr².' },
        ],
        fyllnad: [pi(r), pi(r * r + 1), pi(r * r - 1)],
        losning: [`Omkretsen = 2πr = ${n(2 * r)}π ⇒ r = ${r} cm`, `Arean = πr² = π · ${r}² = ${n(r * r)}π cm²`],
        params: { typ: 'omkretsTillArea', omkretsKoef: 2 * r },
      };
    }
    return {
      fraga: `En cirkel har arean ${n(r * r)}π cm². Vilken omkrets har cirkeln?`,
      figur: { typ: 'cirkel', radie: 'r', bildtext: `Area: ${n(r * r)}π cm²` },
      ratt: pi(2 * r),
      enhet: ' cm',
      distraktorer: [
        { varde: pi(r), misstag: 'Omkretsen är 2πr – du glömde faktorn 2.' },
        { varde: pi(4 * r), misstag: 'Du räknade med diametern i stället för radien i 2πr.' },
        { varde: pi(r * r * 2), misstag: 'Du dubblade arean – räkna först ut radien.' },
      ],
      fyllnad: [pi(2 * r + 1), pi(2 * r - 1), pi(3 * r)],
      losning: [`Arean = πr² = ${n(r * r)}π ⇒ r² = ${n(r * r)} ⇒ r = ${r} cm`, `Omkretsen = 2πr = 2 · ${r} · π = ${n(2 * r)}π cm`],
      params: { typ: 'areaTillOmkrets', areaKoef: r * r },
    };
  }

  HP.registerTemplate({
    id: 'xyz-geometri-area',
    delprov: 'XYZ',
    omrade: 'geometri',
    titel: 'Area och omkrets',
    nivaer: [1, 2, 3],
    generate(rng, niva) {
      if (niva === 1) return niva1(rng);
      if (niva === 2) return niva2(rng);
      return niva3(rng);
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
