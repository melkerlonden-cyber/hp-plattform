/*
 * KVA – Kvadreringsreglerna och konjugatregeln.
 * Nivå 2: med tal (51² mot 50² + 1², 49 · 51 mot 50² − 1).
 * Nivå 3: med variabler och villkor på a och b.
 */
(function (root) {
  'use strict';
  const HP = root.HP;
  const { fmt } = HP;
  const n = fmt.num;
  const M = fmt.MINUS;
  const SWAP = { A: 'B', B: 'A', C: 'C', D: 'D' };
  const SLUT = { A: 'Svar: I är större.', B: 'Svar: II är större.', C: 'Svar: I är lika med II.', D: 'Svar: informationen är otillräcklig.' };
  const jmf = (a, b) => (a === b ? 'C' : a > b ? 'A' : 'B');

  function vand(rng, I, II, grund) {
    const swapped = rng.chance(0.5);
    return { swapped, kvantitetI: swapped ? II : I, kvantitetII: swapped ? I : II, ratt: swapped ? SWAP[grund] : grund };
  }

  function medTal(rng) {
    const N = rng.int(2, 9) * 10;
    const d = rng.int(1, 3);
    const typ = rng.pick(['kvadrat', 'kvadrat', 'konjugat', 'konjugatFel', 'konjugatFel']);
    let I, II, vI, vII, why;
    if (typ === 'kvadrat') {
      I = `${N + d}²`;
      II = `${N}² + ${d}²`;
      vI = (N + d) ** 2;
      vII = N * N + d * d;
      why = `(${N} + ${d})² = ${N}² + 2 · ${N} · ${d} + ${d}², alltså ${2 * N * d} mer än II.`;
    } else if (typ === 'konjugat') {
      I = `${N + d} · ${N - d}`;
      II = `${N}² ${M} ${d}²`;
      vI = (N + d) * (N - d);
      vII = N * N - d * d;
      why = `Konjugatregeln: (${N} + ${d})(${N} ${M} ${d}) = ${N}² ${M} ${d}².`;
    } else {
      I = `${N + d} · ${N - d}`;
      II = `${N}²`;
      vI = (N + d) * (N - d);
      vII = N * N;
      why = `(${N} + ${d})(${N} ${M} ${d}) = ${N}² ${M} ${d}², alltså ${d * d} mindre än ${N}².`;
    }
    const grund = jmf(vI, vII);
    const v = vand(rng, I, II, grund);
    // Snabbväg: förenkla båda sidor lika – stryk det som är gemensamt.
    const [s0, s1] = v.swapped ? ['II', 'I'] : ['I', 'II']; // s0 är sidan med ${N + d}…
    const kvar0 = typ === 'kvadrat' ? 2 * N * d : typ === 'konjugat' ? 0 : -d * d;
    const steg =
      typ === 'kvadrat'
        ? [
            `Utveckla ${s0}: (${N} + ${d})² = ${N}² + 2 · ${N} · ${d} + ${d}².`,
            `Stryk ${N}² + ${d}² på båda sidor. Kvar: ${s0}: 2 · ${N} · ${d} = ${n(kvar0)} och ${s1}: 0.`,
          ]
        : typ === 'konjugat'
          ? [`Konjugatregeln på ${s0}: (${N} + ${d})(${N} ${M} ${d}) = ${N}² ${M} ${d}².`, `Båda sidor är ${N}² ${M} ${d}² – stryk lika på båda sidor. Kvar: 0 och 0.`]
          : [
              `Konjugatregeln på ${s0}: (${N} + ${d})(${N} ${M} ${d}) = ${N}² ${M} ${d}².`,
              `Stryk ${N}² på båda sidor. Kvar: ${s0}: ${M}${d}² = ${n(kvar0)} och ${s1}: 0.`,
            ];
    steg.push(`Alltså ${{ A: 'är I större', B: 'är II större', C: 'är I lika med II' }[v.ratt]}.`);
    const kvar = v.swapped ? { I: 0, II: kvar0 } : { I: kvar0, II: 0 };
    return {
      info: '',
      ...v,
      snabbvag: { metod: 'forenkla', kvar, steg },
      losning: [why, `(I = ${n(v.swapped ? vII : vI)}, II = ${n(v.swapped ? vI : vII)} – men det går att avgöra utan att räkna ut talen.)`, SLUT[v.ratt]],
      params: { variant: 'medTal', N, d, typ, swapped: v.swapped },
    };
  }

  // Facit i grundriktning för varje par och villkor. Kontrolleras med stickprov i testet.
  const PAR = [
    { I: '(a + b)²', II: 'a² + b²', diff: '(a + b)² − (a² + b²) = 2ab', facit: { abPos: 'A', abNeg: 'B', aNoll: 'C', inget: 'D' } },
    { I: `(a ${M} b)²`, II: `(b ${M} a)²`, diff: `(b − a)² = (−(a − b))² = (a − b)²`, facit: { abPos: 'C', abNeg: 'C', inget: 'C' } },
    { I: 'a² + b²', II: '2ab', diff: `a² + b² ${M} 2ab = (a ${M} b)² ≥ 0`, facit: { olika: 'A', inget: 'D', lika: 'C' } },
    { I: `(a + b)(a ${M} b)`, II: `a² ${M} b²`, diff: 'konjugatregeln: (a + b)(a − b) = a² − b²', facit: { inget: 'C', abPos: 'C' } },
    { I: '(a + b)²', II: `(a ${M} b)²`, diff: `(a + b)² ${M} (a ${M} b)² = 4ab`, facit: { abPos: 'A', abNeg: 'B', inget: 'D', aNoll: 'C' } },
  ];
  const VILLKOR = { abPos: 'a > 0 och b > 0', abNeg: 'a < 0 < b', aNoll: 'a = 0', inget: '', olika: 'a ≠ b', lika: 'a = b' };
  const FORKLARING = {
    A: 'Skillnaden är alltid positiv under villkoret.',
    B: 'Skillnaden är alltid negativ under villkoret.',
    C: 'Skillnaden är alltid 0.',
    D: 'Skillnaden kan vara positiv, negativ eller 0 – den beror på a och b.',
  };

  function medVariabler(rng) {
    const parIdx = rng.pick([0, 0, 2, 2, 4, 4, 1, 3]); // färre par som alltid ger C
    const par = PAR[parIdx];
    const vId = rng.pick(Object.keys(par.facit));
    const grund = par.facit[vId];
    const v = vand(rng, par.I, par.II, grund);
    return {
      info: VILLKOR[vId],
      ...v,
      losning: [`Undersök skillnaden: ${par.diff}.`, FORKLARING[grund], SLUT[v.ratt]],
      params: { variant: 'medVariabler', par: parIdx, villkor: vId, swapped: v.swapped },
    };
  }

  HP.registerTemplate({
    id: 'kva-kvadreringsregler',
    delprov: 'KVA',
    omrade: 'algebra',
    titel: 'Jämför med kvadreringsregler',
    nivaer: [2, 3],
    generate(rng, niva) {
      return niva === 2 ? medTal(rng) : medVariabler(rng);
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
