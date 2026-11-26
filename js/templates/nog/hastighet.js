/*
 * NOG – Hastighet. Hur lång tid tog resan?
 */
(function (root) {
  'use strict';
  const HP = root.HP;

  const klocka = (min) => `${Math.floor(min / 60)}.${String(min % 60).padStart(2, '0')}`;
  const tidText = (min) => (min % 60 ? `${Math.floor(min / 60) ? `${Math.floor(min / 60)} h ` : ''}${min % 60} min` : `${min / 60} h`);

  const KINDER = {
    stracka: { racker: false, text: (v) => `Sträckan var ${v.s} km.`, varfor: () => 'Hastigheten är okänd.', konst: (v) => [v.s] },
    hastighet: { racker: false, text: (v) => `Bilens medelhastighet var ${v.v} km/h.`, varfor: () => 'Sträckan är okänd.', konst: (v) => [v.v] },
    klockslag: {
      racker: true,
      text: (v) => `Resan började kl. ${klocka(v.start)} och slutade kl. ${klocka(v.start + v.t)}.`,
      varfor: (v) => `Resan tog ${tidText(v.t)}.`,
      konst: (v) => [v.t],
    },
    halva: {
      racker: true,
      text: (v) => `Bilen höll samma hastighet hela vägen, och första halvan av sträckan tog ${v.t / 2} minuter.`,
      varfor: (v) => `Hela resan tog 2 · ${v.t / 2} = ${v.t} minuter.`,
      konst: (v) => [v.t / 2],
    },
    kombSuff: {
      racker: true,
      text: (v) => `Bilen körde ${v.s} km med medelhastigheten ${v.v} km/h.`,
      varfor: (v) => `t = ${v.s} / ${v.v} h = ${tidText(v.t)}.`,
      konst: (v) => [v.s, v.v],
    },
    grans: { racker: false, text: (v) => `Bilen körde aldrig fortare än ${v.vmax} km/h.`, varfor: () => 'Det ger bara en övre gräns för hastigheten.', konst: (v) => [v.vmax] },
  };

  const PAR = {
    A: [['klockslag', 'stracka', 2], ['kombSuff', 'grans', 2], ['halva', 'hastighet', 3]],
    C: [['stracka', 'hastighet', 2]],
    D: [['klockslag', 'halva', 3], ['klockslag', 'kombSuff', 2]],
    E: [['stracka', 'grans', 2], ['hastighet', 'grans', 3]],
  };

  const KOMB = {
    'stracka+hastighet': (v) => `t = ${v.s} / ${v.v} h = ${tidText(v.t)}.`,
    'stracka+grans': () => 'Medelhastigheten kan vara allt upp till gränsen, så tiden kan variera.',
    'hastighet+grans': () => 'Sträckan är fortfarande okänd.',
  };

  HP.registerTemplate({
    id: 'nog-hastighet',
    delprov: 'NOG',
    omrade: 'hastighet',
    titel: 'Hastighet och tid',
    nivaer: [2, 3],
    generate(rng, niva) {
      const { bokstav, k1, k2 } = HP.nog.valj(rng, niva, PAR);
      let v, t, s;
      do {
        v = rng.pick([40, 45, 50, 60, 70, 75, 80, 90, 100]);
        t = rng.pick([30, 36, 40, 48, 60, 72, 90, 120, 150, 180]);
        s = (v * t) / 60;
      } while (!Number.isInteger(s) || s % 5 !== 0);
      const start = rng.int(14, 64) * 15; // kl. 3.30–16.00
      return HP.nog.uppgift({
        fraga: 'En bil körde mellan två orter. Hur lång tid tog resan?',
        bokstav,
        kinder: KINDER,
        k1,
        k2,
        v: { s, v, t, start, vmax: v + rng.int(1, 4) * 10 },
        komb: KOMB,
      });
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
