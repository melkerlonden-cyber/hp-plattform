/*
 * KVA – Sannolikhet och kombinatorik.
 * Nivå 2: tärningssummor, med/utan återläggning, binomialkoefficienter.
 * Nivå 3: minst en sexa, och händelser med okänt beroende (ofta D).
 */
(function (root) {
  'use strict';
  const HP = root.HP;
  const { fmt, Frac } = HP;
  const F = fmt.frac;
  const n = fmt.num;
  const SWAP = { A: 'B', B: 'A', C: 'C', D: 'D' };
  const SLUT = { A: 'Svar: I är större.', B: 'Svar: II är större.', C: 'Svar: I är lika med II.', D: 'Svar: informationen är otillräcklig.' };
  const jmf = (a, b) => (Math.abs(a - b) < 1e-12 ? 'C' : a > b ? 'A' : 'B');

  function vand(rng, I, II, grund) {
    const swapped = rng.chance(0.5);
    return { swapped, kvantitetI: swapped ? II : I, kvantitetII: swapped ? I : II, ratt: swapped ? SWAP[grund] : grund };
  }

  const antalSumma = (s) => 6 - Math.abs(s - 7);
  function C(nn, k) {
    let r = 1;
    for (let i = 1; i <= k; i++) r = (r * (nn - k + i)) / i;
    return Math.round(r);
  }

  function summor(rng) {
    const s1 = rng.int(3, 11);
    const s2 = rng.chance(0.35) && s1 !== 7 ? 14 - s1 : rng.intExcept(3, 11, [s1]);
    const grund = jmf(antalSumma(s1), antalSumma(s2));
    const v = vand(rng, `Sannolikheten att summan blir ${s1}`, `Sannolikheten att summan blir ${s2}`, grund);
    return {
      info: 'Man kastar två vanliga tärningar.',
      ...v,
      losning: [
        `Det finns 6 · 6 = ${6 * 6} lika sannolika utfall.`,
        `Summan ${s1} kan fås på ${antalSumma(s1)} sätt och summan ${s2} på ${antalSumma(s2)} sätt.`,
        SLUT[v.ratt],
      ],
      params: { variant: 'summor', s1, s2, swapped: v.swapped },
    };
  }

  function aterlaggning(rng) {
    const r = rng.int(2, 6), b = rng.int(1, 6), T = r + b;
    const med = new Frac(r * r, T * T), utan = new Frac(r * (r - 1), T * (T - 1));
    const v = vand(rng, 'Sannolikheten att få två röda om den första kulan läggs tillbaka', 'Sannolikheten att få två röda om den första kulan inte läggs tillbaka', 'A');
    return {
      info: `En påse innehåller ${r} röda och ${b} blå kulor. Man drar två kulor.`,
      ...v,
      losning: [
        `Med återläggning: ${fmt.fracRaw(r, T)} · ${fmt.fracRaw(r, T)} = ${F(med)}`,
        `Utan återläggning: ${fmt.fracRaw(r, T)} · ${fmt.fracRaw(r - 1, T - 1)} = ${F(utan)}`,
        'Utan återläggning finns det relativt färre röda kvar vid andra dragningen.',
        SLUT[v.ratt],
      ],
      params: { variant: 'aterlaggning', r, b, swapped: v.swapped },
    };
  }

  function binom(rng) {
    const N = rng.int(5, 10);
    const k = rng.int(1, 3);
    const symmetrisk = rng.chance(0.4);
    const k2 = symmetrisk ? N - k : rng.intExcept(1, N - 1, [k, N - k]);
    const grund = jmf(C(N, k), C(N, k2));
    const text = (kk) => `Antalet sätt att välja ${kk} personer av ${N}`;
    const v = vand(rng, text(k), text(k2), grund);
    return {
      info: 'Ordningen spelar ingen roll.',
      ...v,
      losning: [
        `Att välja ${k} av ${N}: ${C(N, k)} sätt. Att välja ${k2} av ${N}: ${C(N, k2)} sätt.`,
        symmetrisk ? `Att välja ${k} som ska med är samma sak som att välja ${N - k} som inte ska med.` : `Jämför ${C(N, k)} och ${C(N, k2)}.`,
        SLUT[v.ratt],
      ],
      params: { variant: 'binom', N, k, k2, swapped: v.swapped },
    };
  }

  function minstEnSexa(rng) {
    const kast = rng.int(2, 5);
    const p = 1 - (5 / 6) ** kast;
    const jamfor = rng.pick(['halv', 'naiv']);
    const IIhtml = jamfor === 'halv' ? F(new Frac(1, 2)) : F(new Frac(kast, 6));
    const IIval = jamfor === 'halv' ? 0.5 : kast / 6;
    const grund = jmf(p, IIval);
    const v = vand(rng, 'Sannolikheten att få minst en sexa', IIhtml, grund);
    return {
      info: `Man kastar en vanlig tärning ${kast} gånger.`,
      ...v,
      losning: [
        `P(minst en sexa) = 1 − P(ingen sexa) = 1 − (${F(new Frac(5, 6))})<sup>${kast}</sup> = ${F(new Frac(6 ** kast - 5 ** kast, 6 ** kast))} ≈ ${n(p, 3)}`,
        jamfor === 'naiv' ? `${F(new Frac(kast, 6))} är fel sätt att räkna (då räknas fall med flera sexor flera gånger) och blir för stort.` : `Jämför ${n(p, 3)} med 0,5.`,
        SLUT[v.ratt],
      ],
      params: { variant: 'minstEnSexa', kast, jamfor, swapped: v.swapped },
    };
  }

  function beroende(rng) {
    const [pA, pB] = rng.pick([[0.3, 0.4], [0.2, 0.5], [0.4, 0.5], [0.1, 0.6], [0.25, 0.4]]);
    const sn = rng.chance(0.5) ? 'och' : 'eller';
    let varde, grund, why;
    if (sn === 'och') {
      const typ = rng.pick(['produkt', 'min', 'over']);
      varde = { produkt: pA * pB, min: Math.min(pA, pB), over: Math.min(pA, pB) + 0.05 }[typ];
      grund = typ === 'over' ? 'B' : 'D';
      why = `P(A och B) kan vara allt från ${n(Math.max(0, pA + pB - 1))} till ${n(Math.min(pA, pB))} beroende på hur A och B hänger ihop. Produkten ${n(pA * pB)} gäller bara om de är oberoende.`;
    } else {
      const typ = rng.pick(['summa', 'over', 'max']);
      varde = { summa: pA + pB, over: pA + pB + 0.05, max: Math.max(pA, pB) }[typ];
      grund = typ === 'over' ? 'B' : 'D';
      why = `P(A eller B) kan vara allt från ${n(Math.max(pA, pB))} (om den ena händelsen ingår i den andra) till ${n(pA + pB)} (om de utesluter varandra).`;
    }
    varde = Math.round(varde * 1000) / 1000;
    const v = vand(rng, `P(A ${sn} B)`, n(varde, 3), grund);
    return {
      info: `För två händelser A och B gäller P(A) = ${n(pA)} och P(B) = ${n(pB)}.`,
      ...v,
      losning: [why, grund === 'B' ? `${n(varde, 3)} ligger över det högsta möjliga värdet.` : `${n(varde, 3)} ligger inom det möjliga intervallet.`, SLUT[v.ratt]],
      params: { variant: 'beroende', pA, pB, sn, varde, swapped: v.swapped },
    };
  }

  HP.registerTemplate({
    id: 'kva-sannolikhet',
    delprov: 'KVA',
    omrade: 'sannolikhet',
    titel: 'Jämför sannolikheter',
    nivaer: [2, 3],
    generate(rng, niva) {
      if (niva === 2) return rng.pick([summor, aterlaggning, binom])(rng);
      return rng.chance(0.5) ? minstEnSexa(rng) : beroende(rng);
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
