/*
 * KVA – Olikheter: vad följer (och vad följer inte) av a < b?
 * Nivå 2: båda talen positiva eller båda negativa.
 * Nivå 3: bara a < b, olika tecken, och heltal i ett intervall.
 */
(function (root) {
  'use strict';
  const HP = root.HP;
  const { fmt } = HP;
  const M = fmt.MINUS;
  const SWAP = { A: 'B', B: 'A', C: 'C', D: 'D' };
  const SLUT = { A: 'Svar: I är större.', B: 'Svar: II är större.', C: 'Svar: I är lika med II.', D: 'Svar: informationen är otillräcklig.' };

  const VILLKOR = {
    neg: { html: `a < b < 0`, niva: 2, ex: [[-3, -1], [-2, -1]] },
    pos: { html: '0 < a < b', niva: 2, ex: [[1, 3], [1, 2]] },
    fri: { html: 'a < b', niva: 3, ex: [[-3, -1], [1, 3], [-1, 2]] },
    olika: { html: 'a < 0 < b', niva: 3, ex: [[-2, 1], [-1, 3]] },
  };

  // I, II och facit per villkor (null = paret används inte med villkoret).
  const PAR = [
    { I: 'a²', II: 'b²', f: (a, b) => [a * a, b * b], facit: { neg: 'A', pos: 'B', fri: 'D', olika: 'D' } },
    { I: fmt.fracHtml(1, 'a'), II: fmt.fracHtml(1, 'b'), f: (a, b) => [1 / a, 1 / b], facit: { neg: 'A', pos: 'A', fri: null, olika: 'B' } },
    { I: `${M}a`, II: `${M}b`, f: (a, b) => [-a, -b], facit: { neg: 'A', pos: 'A', fri: 'A', olika: 'A' } },
    { I: fmt.fracHtml('a', 'b'), II: '1', f: (a, b) => [a / b, 1], facit: { neg: 'A', pos: 'B', fri: null, olika: 'B' } },
    { I: 'ab', II: '0', f: (a, b) => [a * b, 0], facit: { neg: 'A', pos: 'A', fri: 'D', olika: 'B' } },
    { I: 'a + b', II: '2b', f: (a, b) => [a + b, 2 * b], facit: { neg: 'B', pos: 'B', fri: 'B', olika: 'B' } },
  ];

  function frac2(x) {
    // Skriv exempelvärden snyggt (1/a kan bli bråk).
    const r = Math.round(x * 1000) / 1000;
    if (Number.isInteger(r)) return fmt.num(r);
    for (const d of [2, 3, 4]) if (Number.isInteger(Math.round(r * d * 1000) / 1000)) return fmt.frac(new HP.Frac(Math.round(r * d), d));
    return fmt.num(r, 3);
  }

  function parFraga(rng, niva) {
    const vIds = Object.keys(VILLKOR).filter((k) => VILLKOR[k].niva === niva);
    let vId, parIdx;
    do {
      vId = rng.pick(vIds);
      parIdx = rng.int(0, PAR.length - 1);
    } while (PAR[parIdx].facit[vId] === null);
    const par = PAR[parIdx];
    const villkor = VILLKOR[vId];
    const grund = par.facit[vId];
    const swapped = rng.chance(0.5);
    const ratt = swapped ? SWAP[grund] : grund;
    const exempel = ([a, b]) => {
      const [x, y] = par.f(a, b);
      const [vI, vII] = swapped ? [y, x] : [x, y];
      return `a = ${fmt.num(a)}, b = ${fmt.num(b)} ger I = ${frac2(vI)} och II = ${frac2(vII)}`;
    };
    const losning = [];
    if (grund === 'D') {
      const t = (e) => Math.sign(par.f(...e)[0] - par.f(...e)[1]);
      const e1 = villkor.ex[0];
      const e2 = villkor.ex.find((e) => t(e) !== t(e1));
      losning.push('Testa olika värden som uppfyller villkoret:', `${exempel(e1)}, men ${exempel(e2)}.`);
    } else {
      losning.push(`Under villkoret ${villkor.html} gäller jämförelsen för alla tillåtna a och b.`, `Exempel: ${exempel(villkor.ex[0])}.`);
    }
    losning.push(SLUT[ratt]);
    return {
      info: villkor.html,
      kvantitetI: swapped ? par.II : par.I,
      kvantitetII: swapped ? par.I : par.II,
      ratt,
      losning,
      params: { variant: 'par', par: parIdx, villkor: vId, swapped },
    };
  }

  function heltal(rng) {
    const k = rng.int(-5, 8);
    const entydig = rng.chance(0.55);
    const hi = entydig ? k + 1 : k + 2;
    const swapped = rng.chance(0.5);
    const grund = entydig ? 'C' : 'D';
    return {
      info: `x är ett heltal och ${fmt.num(k - 1)} < x < ${fmt.num(hi)}.`,
      kvantitetI: swapped ? fmt.num(k) : 'x',
      kvantitetII: swapped ? 'x' : fmt.num(k),
      ratt: grund,
      losning: [
        entydig ? `Det enda heltalet mellan ${fmt.num(k - 1)} och ${fmt.num(hi)} är ${fmt.num(k)}.` : `Heltalen mellan ${fmt.num(k - 1)} och ${fmt.num(hi)} är ${fmt.num(k)} och ${fmt.num(k + 1)}, så x kan vara lika med eller större än ${fmt.num(k)}.`,
        SLUT[grund],
      ],
      params: { variant: 'heltal', lo: k - 1, hi, k, swapped },
    };
  }

  HP.registerTemplate({
    id: 'kva-olikheter',
    delprov: 'KVA',
    omrade: 'olikheter',
    titel: 'Vad följer av en olikhet?',
    nivaer: [2, 3],
    generate(rng, niva) {
      if (niva === 3 && rng.chance(0.25)) return heltal(rng);
      return parFraga(rng, niva);
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
