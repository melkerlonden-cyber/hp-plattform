/*
 * KVA – Potenser.
 * Nivå 2: stora potenser med olika baser (2³⁰ mot 3²⁰) och potenslagar.
 * Nivå 3: uttryck i n där n är ett positivt heltal.
 */
(function (root) {
  'use strict';
  const HP = root.HP;
  const { fmt } = HP;
  const P = fmt.pow;
  const M = fmt.MINUS;
  const SWAP = { A: 'B', B: 'A', C: 'C', D: 'D' };
  const jmf = (a, b) => (a === b ? 'C' : a > b ? 'A' : 'B');
  const SLUT = { A: 'Svar: I är större.', B: 'Svar: II är större.', C: 'Svar: I är lika med II.', D: 'Svar: informationen är otillräcklig.' };

  // [a, m, b, n]: jämför aᵐ med bⁿ, upphöjt till en gemensam faktor k.
  const BASPAR = [
    [2, 3, 3, 2], // 8 mot 9
    [2, 2, 3, 1], // 4 mot 3
    [2, 5, 5, 2], // 32 mot 25
    [3, 3, 5, 2], // 27 mot 25
    [2, 4, 4, 2], // 16 mot 16
    [2, 6, 8, 2], // 64 mot 64
    [3, 2, 2, 3], // 9 mot 8
    [2, 10, 10, 3], // 1024 mot 1000
    [3, 4, 9, 2], // 81 mot 81
    [5, 2, 3, 3], // 25 mot 27
  ];

  function olikaBaser(rng) {
    const [a, m, b, nn] = rng.pick(BASPAR);
    const k = rng.int(3, 12);
    const grund = jmf(a ** m, b ** nn);
    const swapped = rng.chance(0.5);
    const ratt = swapped ? SWAP[grund] : grund;
    const I = P(a, m * k), II = P(b, nn * k);
    const om = (x, e) => (e === 1 ? P(x, k) : `${P(x, e * k)} = (${P(x, e)})<sup>${k}</sup> = ${P(x ** e, k)}`);
    return {
      info: '',
      kvantitetI: swapped ? II : I,
      kvantitetII: swapped ? I : II,
      ratt,
      losning: [
        `Skriv om båda med exponenten ${k}:`,
        `${om(a, m)} och ${om(b, nn)}`,
        grund === 'C' ? `Baserna ${a ** m} och ${b ** nn} är lika, så talen är lika.` : `Jämför baserna: ${a ** m} ${grund === 'A' ? '>' : '<'} ${b ** nn}, och med samma positiva exponent avgör basen.`,
        SLUT[ratt],
      ],
      params: { variant: 'olikaBaser', a, ea: m * k, b, eb: nn * k, swapped },
    };
  }

  function lagar(rng) {
    const a = rng.pick([2, 3, 5]);
    const s = rng.int(2, 4), t = rng.int(2, 4);
    let p, q;
    if (rng.chance(0.35)) {
      p = rng.int(1, s * t - 1);
      q = s * t - p;
    } else {
      p = rng.int(1, 8);
      q = rng.int(1, 8);
    }
    const grund = jmf(p + q, s * t);
    const swapped = rng.chance(0.5);
    const ratt = swapped ? SWAP[grund] : grund;
    const I = `${P(a, p)} · ${P(a, q)}`, II = `(${P(a, s)})<sup>${t}</sup>`;
    return {
      info: '',
      kvantitetI: swapped ? II : I,
      kvantitetII: swapped ? I : II,
      ratt,
      losning: [
        `${I} = ${P(a, `${p} + ${q}`)} = ${P(a, p + q)}`,
        `${II} = ${P(a, `${s} · ${t}`)} = ${P(a, s * t)}`,
        `Samma bas (${a} > 1), så den största exponenten ger det största talet.`,
        SLUT[ratt],
      ],
      params: { variant: 'lagar', a, p, q, s, t, swapped },
    };
  }

  // Exempel för några n – värdena räknas ut, inget skrivs in för hand.
  const tecknet = (a, b) => (a === b ? '=' : a > b ? '>' : '<');
  const exempel = (ns, bI, eI, bII, eII) =>
    ns.map((k) => `n = ${k}: ${P(bI(k), eI(k))} = ${bI(k) ** eI(k)} ${tecknet(bI(k) ** eI(k), bII(k) ** eII(k))} ${P(bII(k), eII(k))} = ${bII(k) ** eII(k)}`).join('. ') + '.';

  // Uttryck i n, där n är ett positivt heltal. Facit kontrolleras i testet.
  const N_PAR = [
    { id: 'minus1', I: `(${M}1)<sup>n</sup>`, II: '1', r: 'D', why: `Om n är jämnt är (${M}1)<sup>n</sup> = 1, men om n är udda är det ${M}1.` },
    { id: 'n2-2n', I: P('n', 2), II: P(2, 'n'), r: 'D', why: exempel([2, 3, 5], (k) => k, () => 2, () => 2, (k) => k) },
    { id: 'n3-3n', I: P('n', 3), II: P(3, 'n'), r: 'D', why: `${exempel([1, 3], (k) => k, () => 3, () => 3, (k) => k)} Ibland lika, ibland är II större.` },
    { id: '2n1-2n2n', I: P(2, 'n + 1'), II: `${P(2, 'n')} + ${P(2, 'n')}`, r: 'C', why: `${P(2, 'n')} + ${P(2, 'n')} = 2 · ${P(2, 'n')} = ${P(2, 'n + 1')}` },
    { id: '3x2n', I: `3 · ${P(2, 'n')}`, II: `${P(2, 'n + 1')} + ${P(2, 'n')}`, r: 'C', why: `${P(2, 'n + 1')} + ${P(2, 'n')} = 2 · ${P(2, 'n')} + ${P(2, 'n')} = 3 · ${P(2, 'n')}` },
    { id: '4n-22n', I: P(4, 'n'), II: P(2, '2n'), r: 'C', why: `${P(2, '2n')} = (${P(2, 2)})<sup>n</sup> = ${P(4, 'n')}` },
    { id: '2n-2n1', I: P(2, 'n'), II: P(2, 'n + 1'), r: 'B', why: `${P(2, 'n + 1')} = 2 · ${P(2, 'n')}, som alltid är större eftersom ${P(2, 'n')} > 0.` },
    { id: '3n-2n', I: P(3, 'n'), II: P(2, 'n'), r: 'A', why: `För positiva n är ${P(3, 'n')} > ${P(2, 'n')} – större bas med samma positiva exponent.` },
    { id: '2n2-3x2n', I: P(2, 'n + 2'), II: `3 · ${P(2, 'n')}`, r: 'A', why: `${P(2, 'n + 2')} = 4 · ${P(2, 'n')}, som är större än 3 · ${P(2, 'n')}.` },
    { id: 'half', I: `(${fmt.fracHtml(1, 2)})<sup>n</sup>`, II: '1', r: 'B', why: `(${fmt.fracHtml(1, 2)})<sup>n</sup> blir mindre för varje n och är alltid mindre än 1 när n ≥ 1.` },
    { id: 'minus2', I: `(${M}2)<sup>n</sup>`, II: P(2, 'n'), r: 'D', why: `Lika om n är jämnt, men om n är udda är (${M}2)<sup>n</sup> negativt.` },
  ];

  function medN(rng) {
    const par = rng.pick(N_PAR);
    const swapped = rng.chance(0.5);
    const ratt = swapped ? SWAP[par.r] : par.r;
    return {
      info: 'n är ett positivt heltal.',
      kvantitetI: swapped ? par.II : par.I,
      kvantitetII: swapped ? par.I : par.II,
      ratt,
      losning: [par.why, SLUT[ratt]],
      params: { variant: 'medN', id: par.id, swapped },
    };
  }

  HP.registerTemplate({
    id: 'kva-potenser',
    delprov: 'KVA',
    omrade: 'potenser',
    titel: 'Jämför potenser',
    nivaer: [2, 3],
    generate(rng, niva) {
      if (niva === 2) return rng.chance(0.5) ? olikaBaser(rng) : lagar(rng);
      return medN(rng);
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
