/*
 * KVA – Hastighet, sträcka och tid.
 * Nivå 2: jämför sträckor eller tider med olika enheter.
 * Nivå 3: medelhastighet fram och tillbaka, och resonemang utan siffror.
 */
(function (root) {
  'use strict';
  const HP = root.HP;
  const { fmt } = HP;
  const n = fmt.num;
  const SWAP = { A: 'B', B: 'A', C: 'C', D: 'D' };
  const SLUT = { A: 'Svar: I är större.', B: 'Svar: II är större.', C: 'Svar: I är lika med II.', D: 'Svar: informationen är otillräcklig.' };
  const jmf = (a, b) => (Math.abs(a - b) < 1e-9 ? 'C' : a > b ? 'A' : 'B');

  function vand(rng, I, II, grund) {
    const swapped = rng.chance(0.5);
    return { swapped, kvantitetI: swapped ? II : I, kvantitetII: swapped ? I : II, ratt: swapped ? SWAP[grund] : grund };
  }

  function stracka(rng) {
    const v1 = rng.pick([4, 5, 6]), m1 = rng.pick([20, 30, 40, 45, 60]);
    const s1 = (v1 * m1) / 60;
    const v2 = rng.pick([12, 15, 18, 20, 24, 30]);
    const m2 = rng.chance(0.4) && Number.isInteger((s1 * 60) / v2) ? (s1 * 60) / v2 : rng.pick([5, 10, 15, 20]);
    const s2 = (v2 * m2) / 60;
    const grund = jmf(s1, s2);
    const v = vand(rng, 'Sträckan Anna går', 'Sträckan Bo cyklar', grund);
    return {
      info: `Anna går i ${v1} km/h i ${m1} minuter. Bo cyklar i ${v2} km/h i ${m2} minuter.`,
      ...v,
      losning: [`Anna: ${v1} · ${fmt.fracHtml(m1, 60)} = ${n(s1)} km`, `Bo: ${v2} · ${fmt.fracHtml(m2, 60)} = ${n(s2)} km`, SLUT[v.ratt]],
      params: { variant: 'stracka', v1, m1, v2, m2, swapped: v.swapped },
    };
  }

  function tid(rng) {
    const D1 = rng.pick([30, 40, 60, 90, 120]), V1 = rng.pick([40, 60, 80, 90]);
    const D2 = rng.pick([20, 30, 45, 50, 75]), V2 = rng.pick([30, 45, 50, 60]);
    const grund = jmf(D1 / V1, D2 / V2);
    const v = vand(rng, `Tiden det tar att köra ${D1} km i ${V1} km/h`, `Tiden det tar att köra ${D2} km i ${V2} km/h`, grund);
    return {
      info: '',
      ...v,
      losning: [`${D1} / ${V1} = ${n(D1 / V1, 3)} h = ${n((D1 / V1) * 60, 1)} min`, `${D2} / ${V2} = ${n(D2 / V2, 3)} h = ${n((D2 / V2) * 60, 1)} min`, SLUT[v.ratt]],
      params: { variant: 'tid', D1, V1, D2, V2, swapped: v.swapped },
    };
  }

  function medelhastighet(rng) {
    const [v1, v2] = rng.pick([[30, 60], [40, 60], [60, 90], [20, 30], [50, 75], [40, 120]]);
    const v = vand(rng, 'Medelhastigheten för hela resan', `${n((v1 + v2) / 2)} km/h`, 'B');
    return {
      info: `Ett tåg kör en sträcka i ${v1} km/h och kör sedan samma sträcka tillbaka i ${v2} km/h.`,
      ...v,
      losning: [
        `Medelhastighet = total sträcka / total tid. Tåget kör längre tid med den lägre hastigheten.`,
        `Med sträckan s: 2s / (s/${v1} + s/${v2}) = ${n((2 * v1 * v2) / (v1 + v2), 1)} km/h, vilket är mindre än ${n((v1 + v2) / 2)} km/h.`,
        SLUT[v.ratt],
      ],
      params: { variant: 'medel', v1, v2, swapped: v.swapped },
    };
  }

  function resonemang(rng) {
    const samma = rng.chance(0.55);
    const v = vand(rng, 'Tiden Annas resa tar', 'Tiden Bos resa tar', samma ? 'B' : 'D');
    return {
      info: samma ? 'Anna och Bo kör samma sträcka. Anna kör med högre hastighet än Bo.' : 'Anna kör med högre hastighet än Bo. Deras resor är olika långa.',
      ...v,
      losning: samma
        ? ['Samma sträcka och högre hastighet ger kortare tid: t = s / v.', SLUT[v.ratt]]
        : ['Tiden beror både på sträckan och hastigheten, och sträckorna är okända.', SLUT[v.ratt]],
      params: { variant: 'resonemang', samma, swapped: v.swapped },
    };
  }

  HP.registerTemplate({
    id: 'kva-hastighet',
    delprov: 'KVA',
    omrade: 'hastighet',
    titel: 'Jämför hastighet, sträcka och tid',
    nivaer: [2, 3],
    generate(rng, niva) {
      if (niva === 2) return rng.chance(0.5) ? stracka(rng) : tid(rng);
      return rng.chance(0.5) ? medelhastighet(rng) : resonemang(rng);
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
