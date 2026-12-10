/*
 * KVA – Potenser.
 * Nivå 2: stora potenser med olika baser (2³⁰ mot 3²⁰) och potenslagar.
 * Nivå 3: uttryck i n där n är ett positivt heltal.
 *
 * Version 2 (kalibrerad mot riktiga HP, version 1 behålls för gamla prov):
 * Nivå 3: dessutom fällor i skrivsätt – 10⁻³ mot (−10)³, −2⁴ mot (−2)⁴ och
 *         negativ exponent på negativ bas.
 * Nivå 4: uttryck i a med ett villkor (0 < a < 1, a < 0, −1 < a < 0, a > 0):
 *         a⁻¹, a⁻², a³ och (−a)². Testet provar många a i intervallet.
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

  // ---------- Version 2 ----------
  const F = HP.Frac;
  const jmfF = (x, y) => ['B', 'C', 'A'][x.compare(y) + 1];
  const negBas = (a) => `(${M}${a})`;

  // Fällor i skrivsätt: { I, II } som HTML och som exakta värden.
  const FALLOR = {
    negExpMotNegBas: (a, e) => ({ I: P(a, `${M}${e}`), vI: new F(a).pow(-e), II: P(negBas(a), e), vII: new F(-a).pow(e),
      why: `En negativ exponent ger ett positivt bråk, men en negativ bas med ${e % 2 ? 'udda' : 'jämn'} exponent blir ${e % 2 ? 'negativ' : 'positiv'}.` }),
    minusPotens: (a, e) => ({ I: `${M}${P(a, e)}`, vI: new F(a).pow(e).neg(), II: P(negBas(a), e), vII: new F(-a).pow(e),
      why: `${M}${P(a, e)} betyder ${M}(${P(a, e)}) – potensen räknas före minustecknet. I (${M}${a})<sup>${e}</sup> ingår minustecknet i basen.` }),
    negBasNegExp: (a, e) => ({ I: P(negBas(a), `${M}${e}`), vI: new F(-a).pow(-e), II: P(a, `${M}${e}`), vII: new F(a).pow(-e),
      why: `(${M}${a})<sup>${M}${e}</sup> = ${fmt.fracHtml('1', P(negBas(a), e))}: tecknet avgörs av om ${e} är jämnt eller udda.` }),
    minusNegExp: (a, e) => ({ I: `${M}${P(a, `${M}${e}`)}`, vI: new F(a).pow(-e).neg(), II: P(negBas(a), `${M}${e}`), vII: new F(-a).pow(-e),
      why: `${M}${P(a, `${M}${e}`)} = ${M}${fmt.fracHtml('1', P(a, e))}, och (${M}${a})<sup>${M}${e}</sup> = ${fmt.fracHtml('1', P(negBas(a), e))}.` }),
  };

  function fallor(rng) {
    const typ = rng.pick(Object.keys(FALLOR));
    const a = rng.pick([2, 3, 10]);
    const e = a === 10 ? rng.int(2, 3) : rng.int(2, 4);
    const f = FALLOR[typ](a, e);
    const grund = jmfF(f.vI, f.vII);
    const swapped = rng.chance(0.5);
    const ratt = swapped ? SWAP[grund] : grund;
    return {
      info: '',
      kvantitetI: swapped ? f.II : f.I,
      kvantitetII: swapped ? f.I : f.II,
      ratt,
      losning: [f.why, `${f.I} = ${fmt.frac(f.vI)} och ${f.II} = ${fmt.frac(f.vII)}`, SLUT[ratt]],
      params: { variant: 'fallor', typ, a, e, swapped },
    };
  }

  // Uttryck i a med villkor. r = facit (kontrolleras i testet med många a i intervallet).
  const fr = (n, d = 1) => new F(n, d);
  const UTTR = {
    inv: { html: P('a', `${M}1`), f: (a) => a.inv() },
    inv2: { html: P('a', `${M}2`), f: (a) => a.pow(-2) },
    a: { html: 'a', f: (a) => a },
    kvadrat: { html: P('a', 2), f: (a) => a.pow(2) },
    kub: { html: P('a', 3), f: (a) => a.pow(3) },
    negKvadrat: { html: `${M}${P('a', 2)}`, f: (a) => a.pow(2).neg() },
    kvadratNeg: { html: `(${M}a)<sup>2</sup>`, f: (a) => a.neg().pow(2) },
  };
  const VAR_PAR = [
    { id: 'inv-a01', info: '0 < a < 1', I: 'inv', II: 'a', r: 'A', ex: [fr(1, 2)], why: `${UTTR.inv.html} = ${fmt.fracHtml('1', 'a')} är större än 1 när 0 < a < 1, medan a är mindre än 1.` },
    { id: 'inv2-inv01', info: '0 < a < 1', I: 'inv2', II: 'inv', r: 'A', ex: [fr(1, 2), fr(1, 4)], why: `${UTTR.inv2.html} = ${UTTR.inv.html} · ${UTTR.inv.html}, och ${UTTR.inv.html} > 1, så ${UTTR.inv2.html} > ${UTTR.inv.html}.` },
    { id: 'kvadrat-a01', info: '0 < a < 1', I: 'kvadrat', II: 'a', r: 'B', ex: [fr(1, 2)], why: `${UTTR.kvadrat.html} = a · a, och att multiplicera med ett tal mellan 0 och 1 gör talet mindre.` },
    { id: 'inv-inv2neg', info: 'a < 0', I: 'inv', II: 'inv2', r: 'B', ex: [fr(-2), fr(-1, 2)], why: `${UTTR.inv.html} har samma tecken som a och är negativt, men ${UTTR.inv2.html} = ${fmt.fracHtml('1', P('a', 2))} är alltid positivt.` },
    { id: 'inv-apos', info: 'a > 0', I: 'inv', II: 'a', r: 'D', ex: [fr(1, 2), fr(2)], why: `Om a < 1 är ${UTTR.inv.html} störst, men om a > 1 är a störst.` },
    { id: 'kub-a-m10', info: `${M}1 < a < 0`, I: 'kub', II: 'a', r: 'A', ex: [fr(-1, 2)], why: `Båda är negativa, men ${UTTR.kub.html} ligger närmare 0 än a när ${M}1 < a < 0.` },
    { id: 'kub-a-mm1', info: `a < ${M}1`, I: 'kub', II: 'a', r: 'B', ex: [fr(-2)], why: `När a < ${M}1 blir ${UTTR.kub.html} mer negativt än a.` },
    { id: 'kvadratneg', info: 'a ≠ 0', I: 'kvadratNeg', II: 'negKvadrat', r: 'A', ex: [fr(-3), fr(2)], why: `(${M}a)<sup>2</sup> = ${P('a', 2)} är positivt, medan ${M}${P('a', 2)} = ${M}(${P('a', 2)}) är negativt.` },
  ];

  function medVillkor(rng) {
    const par = rng.pick(VAR_PAR);
    const swapped = rng.chance(0.5);
    const ratt = swapped ? SWAP[par.r] : par.r;
    const I = UTTR[par.I], II = UTTR[par.II];
    const test = par.ex.map((a) => `a = ${fmt.frac(a)}: ${I.html} = ${fmt.frac(I.f(a))} och ${II.html} = ${fmt.frac(II.f(a))}`);
    return {
      info: `${par.info}`,
      kvantitetI: swapped ? II.html : I.html,
      kvantitetII: swapped ? I.html : II.html,
      ratt,
      losning: [`Testa med ${test.length > 1 ? 'tal' : 'ett tal'} i intervallet: ${test.join('; ')}.`, par.why, SLUT[ratt]],
      params: { variant: 'villkor', id: par.id, swapped },
    };
  }

  HP.registerTemplate({
    id: 'kva-potenser',
    delprov: 'KVA',
    omrade: 'potenser',
    titel: 'Jämför potenser',
    nivaer: [2, 3, 4],
    version: 2,
    generate(rng, niva, { version = 1 } = {}) {
      if (niva === 2) return rng.chance(0.5) ? olikaBaser(rng) : lagar(rng);
      if (version < 2) return medN(rng);
      if (niva === 3) return rng.chance(0.5) ? medN(rng) : fallor(rng);
      return medVillkor(rng);
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
