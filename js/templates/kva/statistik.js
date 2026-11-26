/*
 * KVA – Medelvärde och median.
 * Nivå 2: medelvärde mot median, saknat tal.
 * Nivå 3: största/minsta talet när bara medelvärdet är känt.
 */
(function (root) {
  'use strict';
  const HP = root.HP;
  const { fmt } = HP;
  const n = fmt.num;
  const SWAP = { A: 'B', B: 'A', C: 'C', D: 'D' };
  const jmf = (a, b) => (Math.abs(a - b) < 1e-9 ? 'C' : a > b ? 'A' : 'B');
  const SLUT = { A: 'Svar: I är större.', B: 'Svar: II är större.', C: 'Svar: I är lika med II.', D: 'Svar: informationen är otillräcklig.' };
  const sum = (xs) => xs.reduce((a, b) => a + b, 0);
  const lista = (xs) => xs.slice(0, -1).join(', ') + ' och ' + xs[xs.length - 1];

  function vand(rng, I, II, grund) {
    const swapped = rng.chance(0.5);
    return { swapped, kvantitetI: swapped ? II : I, kvantitetII: swapped ? I : II, ratt: swapped ? SWAP[grund] : grund };
  }

  function medelMedian(rng) {
    let xs;
    if (rng.chance(0.3)) {
      const m = rng.int(8, 20);
      const d1 = rng.int(1, 4), d2 = rng.int(d1 + 1, 7);
      xs = [m - d2, m - d1, m, m + d1, m + d2];
    } else {
      do xs = Array.from({ length: 5 }, () => rng.int(1, 30));
      while (new Set(xs).size < 4);
    }
    xs = rng.shuffle(xs);
    const s = xs.slice().sort((a, b) => a - b);
    const medel = sum(xs) / 5, median = s[2];
    const grund = jmf(medel, median);
    const v = vand(rng, 'Medelvärdet av talen', 'Medianen av talen', grund);
    return {
      info: `Talen är ${lista(xs)}.`,
      ...v,
      losning: [`Medelvärde: (${xs.join(' + ')}) / 5 = ${sum(xs)} / 5 = ${n(medel)}`, `Median: sortera ${s.join(', ')} – mittentalet är ${median}.`, SLUT[v.ratt]],
      params: { variant: 'medelMedian', xs, swapped: v.swapped },
    };
  }

  function saknat(rng) {
    const M = rng.int(5, 20);
    const a = M + rng.int(-5, 5), b = M + rng.int(-5, 5);
    const c = 3 * M - a - b;
    const varde = c + rng.pick([0, 0, -3, -1, 1, 3]);
    const grund = jmf(c, varde);
    const v = vand(rng, 'Det tredje talet', String(varde), grund);
    return {
      info: `Medelvärdet av tre tal är ${M}. Två av talen är ${a} och ${b}.`,
      ...v,
      losning: [`Summan av de tre talen är 3 · ${M} = ${3 * M}.`, `Det tredje talet: ${3 * M} − ${a} − ${b} = ${c}`, SLUT[v.ratt]],
      params: { variant: 'saknat', M, a, b, varde, swapped: v.swapped },
    };
  }

  function extremvarde(rng) {
    const antal = rng.pick([3, 4]);
    const M = rng.int(4, 9);
    const S = antal * M;
    const storsta = rng.chance(0.5);
    let varde, grund, why;
    if (storsta) {
      const hi = S - (antal - 1); // alla andra är 1
      const typ = rng.pick(['under', 'medel', 'max', 'over', 'mellan']);
      varde = { under: M - 1, medel: M, max: hi, over: hi + 1, mellan: rng.int(M + 1, hi - 1) }[typ];
      grund = typ === 'under' ? 'A' : typ === 'over' ? 'B' : 'D';
      why = `Det största talet är minst ${M} (om alla är lika) och högst ${S} − ${antal - 1} = ${hi} (om alla andra är 1).`;
    } else {
      const typ = rng.pick(['noll', 'ett', 'medel', 'over']);
      varde = { noll: 0, ett: 1, medel: M, over: M + 1 }[typ];
      grund = typ === 'noll' ? 'A' : typ === 'over' ? 'B' : 'D';
      why = `Det minsta talet är minst 1 (positiva heltal) och högst ${M} (om alla är lika).`;
    }
    const v = vand(rng, storsta ? 'Det största av talen' : 'Det minsta av talen', String(varde), grund);
    return {
      info: `${antal} positiva heltal har medelvärdet ${M}.`,
      ...v,
      losning: [`Summan av talen är ${antal} · ${M} = ${S}.`, why, grund === 'D' ? `${varde} ligger inom det möjliga intervallet, så vi kan inte avgöra jämförelsen.` : `${varde} ligger utanför det möjliga intervallet.`, SLUT[v.ratt]],
      params: { variant: 'extremvarde', antal, M, storsta, varde, swapped: v.swapped },
    };
  }

  HP.registerTemplate({
    id: 'kva-statistik',
    delprov: 'KVA',
    omrade: 'statistik',
    titel: 'Jämför medelvärde och median',
    nivaer: [2, 3],
    generate(rng, niva) {
      if (niva === 2) return rng.chance(0.5) ? medelMedian(rng) : saknat(rng);
      return extremvarde(rng);
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
