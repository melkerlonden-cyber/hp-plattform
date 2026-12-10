/*
 * KVA – Geometri.
 * Nivå 2: rektangel mot kvadrat med samma omkrets, cirkel mot kvadrat,
 *         triangelns tredje vinkel.
 * Nivå 3: triangelolikheten och rektangel med känd omkrets (ofta D).
 *
 * Version 2 (kalibrerad mot riktiga HP, version 1 behålls för gamla prov):
 * Nivå 3: dessutom likbent triangel med två kända sidor – vilken sida som finns två
 *         gånger avgörs av triangelolikheten (ibland går det inte, D).
 * Nivå 4: minimal information – bara ett förhållande mellan två sidor (AB = k · BC)
 *         eller en likbent triangel med sidorna x och kx.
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

  // ---------- Version 2 ----------
  const OLIKHET = 'Triangelolikheten: varje sida är kortare än summan av de två andra och längre än deras skillnad.';

  /** Likbent triangel med sidorna s och t (s < t): är den tredje sidan s eller t? */
  function likbent(rng) {
    const s = rng.int(2, 9);
    const entydig = rng.chance(0.6);
    // t ≥ 2s: s, s, t går inte (s + s ≤ t). s < t < 2s: båda går.
    const t = entydig ? 2 * s + rng.int(0, 4) : rng.int(s + 1, 2 * s - 1);
    const stor = s + 2 * t, liten = 2 * s + t;
    const varde = rng.pick([stor, liten]);
    // Möjliga omkretsar: s + 2t alltid; 2s + t bara om 2s > t.
    const mojliga = entydig ? [stor] : [stor, liten];
    const grund = mojliga.length === 1 ? jmf(stor, varde) : 'D';
    const v = vand(rng, 'Triangelns omkrets', `${varde} cm`, grund);
    return {
      info: `En likbent triangel har en sida som är ${s} cm och en sida som är ${t} cm.`,
      figur: { typ: 'triangel', vinklar: [rng.int(50, 70), rng.int(45, 65)], sidor: { vanster: `${s} cm`, hoger: `${t} cm`, bas: '?' }, bildtext: 'Figuren är inte skalenlig.' },
      ...v,
      losning: [
        `Den tredje sidan är antingen ${s} cm eller ${t} cm. ${OLIKHET}`,
        entydig
          ? `Sidorna ${s}, ${s} och ${t} går inte: ${s} + ${s} = ${2 * s}, som inte är större än ${t}. Alltså är sidorna ${s}, ${t} och ${t} cm och omkretsen ${s} + ${t} + ${t} = ${stor} cm.`
          : `Båda går: ${s} + ${s} = ${2 * s} > ${t}. Omkretsen kan vara ${s} + ${s} + ${t} = ${liten} cm eller ${s} + ${t} + ${t} = ${stor} cm.`,
        SLUT[v.ratt],
      ],
      params: { variant: 'likbent', s, t, varde, swapped: v.swapped },
    };
  }

  // Jämförelser när bara AB = k · BC är känt. f(k) ger kvantitet II som HTML; facit kontrolleras i testet.
  const FORHALLANDE = [
    { id: 'AC-BC', I: 'AC', II: () => 'BC', why: (k) => `AC > AB ${fmt.MINUS} BC = ${k}BC ${fmt.MINUS} BC = ${k === 2 ? '' : k - 1}BC${k === 2 ? '' : ', som är större än BC'}.` },
    { id: 'AC-AB', I: 'AC', II: () => 'AB', why: (k) => `AC ligger mellan ${k - 1 === 1 ? '' : k - 1}BC och ${k + 1}BC, medan AB = ${k}BC – AC kan vara både kortare och längre än AB.` },
    { id: 'ACBC-AB', I: 'AC + BC', II: () => 'AB', why: () => 'Triangelolikheten direkt: summan av två sidor är alltid större än den tredje.' },
    { id: 'AC-k1BC', I: 'AC', II: (k) => `${k + 1} · BC`, why: (k) => `AC < AB + BC = ${k}BC + BC = ${k + 1}BC.` },
    { id: 'omkrets-2AB', I: 'Triangelns omkrets', II: () => '2 · AB', why: (k) => `Omkretsen är AB + BC + AC, och AC > AB ${fmt.MINUS} BC. Alltså är omkretsen > AB + BC + AB ${fmt.MINUS} BC = 2 · AB.` },
  ];

  function forhallande(rng) {
    const k = rng.int(2, 4);
    const par = rng.pick(FORHALLANDE);
    const grund = { 'AC-BC': 'A', 'AC-AB': 'D', 'ACBC-AB': 'A', 'AC-k1BC': 'B', 'omkrets-2AB': 'A' }[par.id];
    const v = vand(rng, par.I, par.II(k), grund);
    return {
      info: `I triangeln ABC är sidan AB ${k} gånger så lång som sidan BC.`,
      figur: { typ: 'triangel', vinklar: [rng.int(25, 35), rng.int(95, 115)], horn: { vanster: 'A', hoger: 'B', topp: 'C' }, bildtext: 'Figuren är inte skalenlig.' },
      ...v,
      losning: [
        `Bara förhållandet är känt, så räkna med BC som enhet: AB = ${k}BC. ${OLIKHET}`,
        `Alltså ${k}BC ${fmt.MINUS} BC < AC < ${k}BC + BC, dvs. ${k - 1 === 1 ? '' : k - 1}BC < AC < ${k + 1}BC.`,
        par.why(k),
        SLUT[v.ratt],
      ],
      params: { variant: 'forhallande', id: par.id, k, swapped: v.swapped },
    };
  }

  /** Likbent triangel med sidorna x och kx: omkretsen är (2k + 1)x, inte (k + 2)x. */
  function likbentX(rng) {
    const k = rng.int(2, 5);
    const ar = rng.chance(0.5) ? 2 * k + 1 : k + 2;
    const grund = ar === 2 * k + 1 ? 'C' : 'A';
    const v = vand(rng, 'Triangelns omkrets', `${ar}x`, grund);
    return {
      info: `En likbent triangel har en sida som är x och en sida som är ${k}x, där x > 0.`,
      figur: { typ: 'triangel', vinklar: [rng.int(50, 70), rng.int(45, 65)], sidor: { vanster: 'x', hoger: `${k}x`, bas: '?' }, bildtext: 'Figuren är inte skalenlig.' },
      ...v,
      losning: [
        `Den tredje sidan är x eller ${k}x. ${OLIKHET}`,
        `Sidorna x, x och ${k}x går inte: x + x = 2x, som inte är större än ${k}x. Alltså är sidorna x, ${k}x och ${k}x.`,
        `Omkretsen är x + ${k}x + ${k}x = ${2 * k + 1}x.`,
        SLUT[v.ratt],
      ],
      params: { variant: 'likbentX', k, ar, swapped: v.swapped },
    };
  }

  HP.registerTemplate({
    id: 'kva-geometri',
    delprov: 'KVA',
    omrade: 'geometri',
    titel: 'Jämför i geometri',
    nivaer: [2, 3, 4],
    version: 2,
    generate(rng, niva, { version = 1 } = {}) {
      if (niva === 2) return rng.pick([rektKvadrat, cirkelKvadrat, tredjeVinkel])(rng);
      if (version < 2) return rng.chance(0.5) ? triangelolikhet(rng) : rektOmkrets(rng);
      if (niva === 3) return rng.pick([triangelolikhet, rektOmkrets, likbent])(rng);
      return rng.chance(0.6) ? forhallande(rng) : likbentX(rng);
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
