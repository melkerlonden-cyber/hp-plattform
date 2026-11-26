/*
 * XYZ – Sannolikhet med kulor i en påse.
 * Nivå 1: en dragning. Nivå 2: två dragningar (med/utan återläggning).
 * Nivå 3: minst en av en viss färg (komplementhändelse).
 */
(function (root) {
  'use strict';
  const HP = root.HP;
  const { fmt, Frac } = HP;
  const F = fmt.frac;

  function pase(rng) {
    const r = rng.int(2, 7), b = rng.int(1, 6), g = rng.int(0, 4);
    const delar = [`${r} röda`, `${b} blå`];
    if (g) delar.push(`${g} ${g === 1 ? 'grön' : 'gröna'}`);
    const text = delar.length === 2 ? delar.join(' och ') : `${delar[0]}, ${delar[1]} och ${delar[2]}`;
    return { r, b, g, T: r + b + g, text };
  }

  function en(rng) {
    const p = pase(rng);
    const ratt = new Frac(p.r, p.T);
    return {
      fraga: `En påse innehåller ${p.text} kulor. Man drar en kula slumpmässigt. Vad är sannolikheten att den är röd?`,
      ratt,
      distraktorer: [
        { varde: () => new Frac(p.r, p.T - p.r), misstag: 'Du delade med antalet icke-röda kulor – dela med det totala antalet.' },
        { varde: () => new Frac(p.T - p.r, p.T), misstag: 'Det är sannolikheten att kulan inte är röd.' },
        { varde: () => new Frac(1, p.g ? 3 : 2), misstag: 'Färgerna är inte lika sannolika – det beror på hur många kulor av varje färg det finns.' },
      ],
      fyllnad: [new Frac(p.r, p.T + 1), new Frac(p.r + 1, p.T), new Frac(p.r - 1, p.T), new Frac(p.r, p.T - 1)],
      losning: [`Gynnsamma utfall: ${p.r} röda. Möjliga utfall: ${p.T} kulor.`, `P(röd) = ${fmt.fracRaw(p.r, p.T)}${ratt.d !== p.T ? ` = ${F(ratt)}` : ''}`],
      params: { typ: 'en', ...p },
    };
  }

  function tva(rng) {
    const p = pase(rng);
    const med = rng.chance(0.4);
    const utan = new Frac(p.r, p.T).mul(new Frac(p.r - 1, p.T - 1));
    const medAter = new Frac(p.r * p.r, p.T * p.T);
    const ratt = med ? medAter : utan;
    return {
      fraga: `En påse innehåller ${p.text} kulor. Man drar två kulor slumpmässigt, ${med ? 'och lägger tillbaka den första kulan innan den andra dras' : 'utan att lägga tillbaka den första'}. Vad är sannolikheten att båda är röda?`,
      ratt,
      distraktorer: [
        { varde: med ? utan : medAter, misstag: med ? 'Kulan läggs tillbaka, så det är lika många kulor vid andra dragningen.' : 'Kulan läggs inte tillbaka – vid andra dragningen finns en röd kula och en kula totalt mindre.' },
        { varde: () => new Frac(2 * p.r, p.T), misstag: 'Sannolikheter för "både och" ska multipliceras, inte adderas.' },
        { varde: () => new Frac(p.r, p.T), misstag: 'Det är sannolikheten för en enda röd kula.' },
        { varde: () => new Frac(p.r * (p.r - 1), p.T * p.T), misstag: 'Om kulan inte läggs tillbaka minskar även totalen.' },
      ],
      losning: med
        ? [`Första: ${fmt.fracRaw(p.r, p.T)}. Kulan läggs tillbaka, så andra: ${fmt.fracRaw(p.r, p.T)}.`, `P = ${fmt.fracRaw(p.r, p.T)} · ${fmt.fracRaw(p.r, p.T)} = ${F(ratt)}`]
        : [`Första: ${fmt.fracRaw(p.r, p.T)}. Sedan finns ${p.r - 1} röda av ${p.T - 1} kulor: ${fmt.fracRaw(p.r - 1, p.T - 1)}.`, `P = ${fmt.fracRaw(p.r, p.T)} · ${fmt.fracRaw(p.r - 1, p.T - 1)} = ${F(ratt)}`],
      params: { typ: med ? 'tvaMed' : 'tvaUtan', ...p },
    };
  }

  function minstEn(rng) {
    let p;
    do p = pase(rng);
    while (p.T - p.r < 2);
    const ejR = p.T - p.r;
    const ingen = new Frac(ejR, p.T).mul(new Frac(ejR - 1, p.T - 1));
    const ratt = new Frac(1).sub(ingen);
    return {
      fraga: `En påse innehåller ${p.text} kulor. Man drar två kulor utan återläggning. Vad är sannolikheten att minst en av dem är röd?`,
      ratt,
      distraktorer: [
        { varde: () => new Frac(2 * p.r, p.T), misstag: 'Man kan inte addera sannolikheterna – då räknas fallet "båda röda" två gånger.' },
        { varde: () => new Frac(1).sub(new Frac(ejR * ejR, p.T * p.T)), misstag: 'Dragningen sker utan återläggning.' },
        { varde: () => new Frac(p.r * (p.r - 1), p.T * (p.T - 1)), misstag: 'Det är sannolikheten att båda är röda.' },
        { varde: ingen, misstag: 'Det är sannolikheten att ingen är röd – svaret är 1 minus detta.' },
      ],
      losning: [
        'Räkna med komplementhändelsen: "minst en röd" = 1 − "ingen röd".',
        `P(ingen röd) = ${fmt.fracRaw(ejR, p.T)} · ${fmt.fracRaw(ejR - 1, p.T - 1)} = ${F(ingen)}`,
        `P(minst en röd) = 1 − ${F(ingen)} = ${F(ratt)}`,
      ],
      params: { typ: 'minstEn', ...p },
    };
  }

  HP.registerTemplate({
    id: 'xyz-sannolikhet-kulor',
    delprov: 'XYZ',
    omrade: 'sannolikhet',
    titel: 'Sannolikhet – dragning av kulor',
    nivaer: [1, 2, 3],
    generate(rng, niva) {
      return { ...valj(rng, niva), min: 0, max: 1 };
    },
  });

  function valj(rng, niva) {
    if (niva === 1) return en(rng);
    if (niva === 2) return tva(rng);
    return minstEn(rng);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
