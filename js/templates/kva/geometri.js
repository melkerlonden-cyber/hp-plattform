/*
 * KVA – Geometri.
 * Nivå 2: rektangel mot kvadrat med samma omkrets, cirkel mot kvadrat,
 *         triangelns tredje vinkel.
 * Nivå 3: triangelolikheten och rektangel med känd omkrets (ofta D).
 */
(function (root) {
  'use strict';
  const HP = root.HP;
  const { fmt } = HP;
  const n = fmt.num;
  const SWAP = { A: 'B', B: 'A', C: 'C', D: 'D' };
  const jmf = (a, b) => (Math.abs(a - b) < 1e-9 ? 'C' : a > b ? 'A' : 'B');
  const SLUT = { A: 'Svar: I är större.', B: 'Svar: II är större.', C: 'Svar: I är lika med II.', D: 'Svar: informationen är otillräcklig.' };

  function vand(rng, I, II, grund) {
    const swapped = rng.chance(0.5);
    return { swapped, kvantitetI: swapped ? II : I, kvantitetII: swapped ? I : II, ratt: swapped ? SWAP[grund] : grund };
  }

  function rektKvadrat(rng) {
    let a, b;
    do {
      a = rng.int(2, 14);
      b = rng.int(2, 14);
    } while (a === b || (a + b) % 2 !== 0);
    const s = (a + b) / 2;
    const grund = jmf(a * b, s * s);
    const v = vand(rng, 'Rektangelns area', 'Kvadratens area', grund);
    return {
      info: `En rektangel har sidorna ${a} cm och ${b} cm. En kvadrat har samma omkrets som rektangeln.`,
      figur: [
        { typ: 'rektangel', b: Math.max(a, b), h: Math.min(a, b), bredd: `${Math.max(a, b)} cm`, hojd: `${Math.min(a, b)} cm`, bildtext: 'Rektangel' },
        { typ: 'rektangel', b: 1, h: 1, kvadrat: true, bredd: '?', bildtext: 'Kvadrat' },
      ],
      ...v,
      losning: [
        `Rektangelns area: ${a} · ${b} = ${a * b} cm²`,
        `Omkretsen är 2 · (${a} + ${b}) = ${2 * (a + b)} cm, så kvadratens sida är ${2 * (a + b)} / 4 = ${s} cm.`,
        `Kvadratens area: ${s}² = ${s * s} cm². (Av alla rektanglar med samma omkrets har kvadraten störst area.)`,
        SLUT[v.ratt],
      ],
      params: { variant: 'rektKvadrat', a, b, swapped: v.swapped },
    };
  }

  function cirkelKvadrat(rng) {
    let r, s;
    do {
      r = rng.int(1, 8);
      s = Math.round(r * Math.sqrt(Math.PI)) + rng.int(-1, 1);
    } while (s < 1 || Math.abs(Math.PI * r * r - s * s) < 0.5);
    const cirkel = Math.PI * r * r;
    const grund = jmf(cirkel, s * s);
    const v = vand(rng, `Arean av en cirkel med radien ${r} cm`, `Arean av en kvadrat med sidan ${s} cm`, grund);
    return {
      info: '',
      figur: [
        { typ: 'cirkel', radie: `${r} cm` },
        { typ: 'rektangel', b: 1, h: 1, kvadrat: true, bredd: `${s} cm` },
      ],
      ...v,
      losning: [
        `Cirkeln: πr² = π · ${r}² = ${r * r}π ≈ ${r * r} · 3,14 ≈ ${n(3.14 * r * r)} cm²`,
        `Kvadraten: ${s}² = ${s * s} cm²`,
        SLUT[v.ratt],
      ],
      params: { variant: 'cirkelKvadrat', r, s, swapped: v.swapped },
    };
  }

  function tredjeVinkel(rng) {
    const a = rng.int(5, 20) * 5;
    const b = rng.int(4, (170 - a) / 5) * 5;
    const c = 180 - a - b;
    const varde = c + rng.pick([0, 0, -5, 5, -10, 10]);
    const grund = jmf(c, varde);
    const v = vand(rng, 'Den tredje vinkeln', `${varde}°`, grund);
    return {
      info: `I en triangel är två av vinklarna ${a}° och ${b}°.`,
      figur: { typ: 'triangel', vinklar: [a, b], vinkelEtiketter: { vanster: `${a}°`, hoger: `${b}°`, topp: '?' } },
      ...v,
      losning: [`Vinkelsumman är 180°, så den tredje vinkeln är 180° − ${a}° − ${b}° = ${c}°.`, `Jämför ${c}° med ${varde}°.`, SLUT[v.ratt]],
      params: { variant: 'tredjeVinkel', a, b, varde, swapped: v.swapped },
    };
  }

  function triangelolikhet(rng) {
    let p, q;
    do {
      p = rng.int(2, 12);
      q = rng.int(2, 12);
    } while (Math.abs(p - q) < 2);
    const lo = Math.abs(p - q), hi = p + q;
    const typ = rng.pick(['under', 'over', 'mellan', 'mellan']);
    const varde = typ === 'under' ? lo - rng.int(0, 1) : typ === 'over' ? hi + rng.int(0, 2) : rng.int(lo + 1, hi - 1);
    const grund = typ === 'under' ? 'A' : typ === 'over' ? 'B' : 'D';
    const v = vand(rng, 'Längden av den tredje sidan', `${varde} cm`, grund);
    return {
      info: `En triangel har två sidor som är ${p} cm och ${q} cm långa.`,
      figur: { typ: 'triangel', vinklar: [rng.int(45, 75), rng.int(40, 70)], sidor: { vanster: `${p} cm`, hoger: `${q} cm`, bas: '?' } },
      ...v,
      losning: [
        'Triangelolikheten: varje sida är kortare än summan av de två andra och längre än deras skillnad.',
        `Den tredje sidan c uppfyller ${lo} < c < ${hi}.`,
        grund === 'D' ? `${varde} cm ligger inom intervallet, så sidan kan vara både kortare och längre än ${varde} cm.` : `${varde} cm ligger ${grund === 'A' ? 'under' : 'över'} intervallet.`,
        SLUT[v.ratt],
      ],
      params: { variant: 'triangelolikhet', p, q, varde, swapped: v.swapped },
    };
  }

  function rektOmkrets(rng) {
    const k = rng.int(2, 10);
    const P = 4 * k;
    const max = k * k;
    const typ = rng.pick(['max', 'under', 'over']);
    const varde = typ === 'max' ? max : typ === 'under' ? max - rng.int(1, max - 1) : max + rng.int(1, 10);
    const grund = typ === 'over' ? 'B' : 'D';
    const v = vand(rng, 'Rektangelns area', `${varde} cm²`, grund);
    return {
      info: `En rektangel har omkretsen ${P} cm.`,
      figur: { typ: 'rektangel', b: 3, h: 2, bredd: '?', hojd: '?', bildtext: `Omkrets: ${P} cm` },
      ...v,
      losning: [
        `Sidorna är x och ${P / 2} − x. Arean blir störst när rektangeln är en kvadrat: ${k} · ${k} = ${max} cm².`,
        `Arean kan alltså vara vad som helst större än 0 och högst ${max} cm².`,
        grund === 'B' ? `${varde} cm² är större än den största möjliga arean.` : `Arean kan vara ${typ === 'max' ? `exakt ${max} cm² men också mindre` : `både större och mindre än ${varde} cm²`}.`,
        SLUT[v.ratt],
      ],
      params: { variant: 'rektOmkrets', P, varde, swapped: v.swapped },
    };
  }

  HP.registerTemplate({
    id: 'kva-geometri',
    delprov: 'KVA',
    omrade: 'geometri',
    titel: 'Jämför i geometri',
    nivaer: [2, 3],
    generate(rng, niva) {
      if (niva === 2) return rng.pick([rektKvadrat, cirkelKvadrat, tredjeVinkel])(rng);
      return rng.chance(0.5) ? triangelolikhet(rng) : rektOmkrets(rng);
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
