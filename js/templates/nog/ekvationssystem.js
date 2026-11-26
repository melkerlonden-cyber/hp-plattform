/*
 * NOG – Ekvationssystem. Vilket värde har x?
 */
(function (root) {
  'use strict';
  const HP = root.HP;
  const { fmt } = HP;
  const n = fmt.num;
  const M = fmt.MINUS;

  const KINDER = {
    summa: { racker: false, text: (v) => `x + y = ${n(v.x + v.y)}`, varfor: () => 'En ekvation med två okända.', konst: (v) => [v.x + v.y] },
    skillnad: { racker: false, text: (v) => `x ${M} y = ${n(v.x - v.y)}`, varfor: () => 'En ekvation med två okända.', konst: (v) => [v.x - v.y] },
    dubbelSumma: { racker: false, text: (v) => `2x + 2y = ${n(2 * (v.x + v.y))}`, varfor: () => 'En ekvation med två okända.', konst: (v) => [2 * (v.x + v.y)] },
    yVarde: { racker: false, text: (v) => `y = ${n(v.y)}`, varfor: () => 'Det säger bara vad y är.', konst: (v) => [v.y] },
    tredubbel: { racker: true, text: (v) => `3x = ${n(3 * v.x)}`, varfor: (v) => `x = ${n(3 * v.x)} / 3 = ${n(v.x)}.`, konst: (v) => [3 * v.x] },
    plus: { racker: true, text: (v) => `x + ${v.p} = ${n(v.x + v.p)}`, varfor: (v) => `x = ${n(v.x + v.p)} ${M} ${v.p} = ${n(v.x)}.`, konst: (v) => [v.p, v.x + v.p] },
    kvadrat: { racker: false, text: (v) => `x² = ${n(v.x * v.x)}`, varfor: (v) => `x kan vara ${Math.abs(v.x)} eller ${M}${Math.abs(v.x)}.`, konst: (v) => [v.x * v.x] },
    tecken: { racker: false, text: (v) => `x ${v.x > 0 ? '>' : '<'} 0`, varfor: () => 'Det ger bara tecknet.', konst: (v) => [Math.sign(v.x)] },
    relation: { racker: false, text: (v) => `y = ${v.m < 0 ? M : ''}${Math.abs(v.m)}x`, varfor: () => 'Ett samband mellan x och y, men inga värden.', konst: (v) => [v.m] },
  };

  const PAR = {
    A: [['tredubbel', 'summa', 2], ['plus', 'kvadrat', 3], ['tredubbel', 'yVarde', 2], ['plus', 'relation', 3]],
    C: [['summa', 'skillnad', 2], ['summa', 'yVarde', 2], ['kvadrat', 'tecken', 3], ['summa', 'relation', 3], ['skillnad', 'relation', 3]],
    D: [['tredubbel', 'plus']],
    E: [['summa', 'dubbelSumma', 3], ['kvadrat', 'yVarde', 3], ['tecken', 'yVarde', 2], ['relation', 'tecken', 2]],
  };

  const KOMB = {
    'summa+skillnad': (v) => `Addera ekvationerna: 2x = ${n(2 * v.x)}, så x = ${n(v.x)}.`,
    'summa+yVarde': (v) => `x = ${n(v.x + v.y)} ${M} ${fmt.paren(v.y)} = ${n(v.x)}.`,
    'kvadrat+tecken': (v) => `Av ±${Math.abs(v.x)} är det bara ${n(v.x)} som har rätt tecken.`,
    'summa+relation': (v) => `x + ${v.m}x = ${n(v.x + v.y)} ger x = ${n(v.x)}.`,
    'skillnad+relation': (v) => `x ${M} ${fmt.paren(v.m)}x = ${n(v.x - v.y)} ger x = ${n(v.x)}.`,
    'summa+dubbelSumma': () => 'Den andra ekvationen är bara den första gånger två.',
    'kvadrat+yVarde': () => 'y påverkar inte vilket tecken x har – x kan fortfarande vara positivt eller negativt.',
    'tecken+yVarde': () => 'Ingen av uppgifterna ger något värde på x.',
    'relation+tecken': () => 'Sambandet och tecknet ger inget värde på x.',
  };

  HP.registerTemplate({
    id: 'nog-ekvationssystem',
    delprov: 'NOG',
    omrade: 'ekvationer',
    titel: 'Ekvationssystem',
    nivaer: [2, 3],
    generate(rng, niva) {
      const { bokstav, k1, k2 } = HP.nog.valj(rng, niva, PAR);
      const v = { x: rng.intNonZero(-12, 12), p: rng.int(2, 9), m: rng.pick([2, 3, -2, -3]) };
      v.y = [k1, k2].includes('relation') ? v.m * v.x : rng.intExcept(-12, 12, [v.x, -v.x]);
      return HP.nog.uppgift({ fraga: 'Vilket värde har x?', bokstav, kinder: KINDER, k1, k2, v, komb: KOMB });
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
