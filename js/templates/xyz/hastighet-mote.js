/*
 * XYZ – Möten och upphinnande.
 * Nivå 1: två fordon kör mot varandra – när möts de?
 * Nivå 2: ett fordon hinner ikapp ett annat.
 * Nivå 3: var möts de?
 */
(function (root) {
  'use strict';
  const HP = root.HP;
  const { fmt } = HP;
  const n = fmt.num;
  const TIDER = [0.5, 0.75, 1, 1.25, 1.5, 2, 2.5, 3];

  function hm(t) {
    const h = Math.floor(t), m = Math.round((t - h) * 60);
    return h && m ? `${h} h ${m} min` : h ? `${h} h` : `${m} min`;
  }

  function motVarandra(rng) {
    const v1 = rng.int(4, 12) * 10, v2 = rng.int(4, 12) * 10;
    const t = rng.pick(TIDER);
    const D = t * (v1 + v2);
    return {
      fraga: `Två bilar startar samtidigt från två orter som ligger ${n(D)} km från varandra och kör mot varandra. Den ena kör i ${v1} km/h och den andra i ${v2} km/h. Efter hur många timmar möts de?`,
      ratt: t,
      enhet: ' h',
      min: 0.1,
      distraktorer: [
        { varde: v1 !== v2 ? D / Math.abs(v1 - v2) : NaN, misstag: 'När de kör mot varandra minskar avståndet med summan av hastigheterna.' },
        { varde: D / Math.min(v1, v2), misstag: 'Båda bilarna kör – avståndet minskar med båda hastigheterna.' },
        { varde: (2 * D) / (v1 + v2), misstag: 'De möts när de tillsammans har kört hela sträckan, en gång.' },
      ],
      fyllnad: [t + 0.5, t + 0.25, t * 2],
      losning: [`Avståndet minskar med ${v1} + ${v2} = ${v1 + v2} km varje timme.`, `t = ${n(D)} / ${v1 + v2} = ${n(t)} h (${hm(t)})`],
      params: { typ: 'motVarandra', D, v1, v2 },
    };
  }

  function ikapp(rng) {
    let v1, v2, t0, t;
    do {
      v1 = rng.int(3, 10) * 10;
      v2 = v1 + rng.int(1, 6) * 10;
      t0 = rng.pick([0.5, 1, 1.5, 2]);
      t = (v1 * t0) / (v2 - v1);
    } while (!TIDER.includes(t) && ![3.5, 4, 5, 6].includes(t));
    return {
      fraga: `Ett godståg lämnar en station och kör i ${v1} km/h. ${hm(t0)} senare lämnar ett persontåg samma station och kör samma väg i ${v2} km/h. Hur lång tid efter att persontåget startat hinner det ikapp godståget?`,
      ratt: t,
      enhet: ' h',
      min: 0.1,
      distraktorer: [
        { varde: (v1 * t0) / v2, misstag: `Persontåget tar in ${v2 - v1} km/h på godståget – dela försprånget med skillnaden i hastighet.` },
        { varde: (v2 * t0) / (v2 - v1), misstag: 'Försprånget är den sträcka godståget hann köra, alltså med dess hastighet.' },
        { varde: t + t0, misstag: 'Det är tiden räknat från att godståget startade.' },
      ],
      fyllnad: [t + 0.5, t * 2, t + 1],
      losning: [
        `Godstågets försprång: ${v1} · ${n(t0)} = ${n(v1 * t0)} km.`,
        `Persontåget tar in ${v2} − ${v1} = ${v2 - v1} km varje timme.`,
        `t = ${n(v1 * t0)} / ${v2 - v1} = ${n(t)} h (${hm(t)})`,
      ],
      params: { typ: 'ikapp', v1, v2, t0 },
    };
  }

  function motesplats(rng) {
    let v1, v2, t;
    do {
      v1 = rng.int(4, 12) * 10;
      v2 = rng.int(4, 12) * 10;
      t = rng.pick(TIDER);
    } while (v1 === v2);
    const D = t * (v1 + v2);
    const ratt = v1 * t;
    return {
      fraga: `Orterna A och B ligger ${n(D)} km från varandra. En bil startar från A mot B i ${v1} km/h och samtidigt startar en bil från B mot A i ${v2} km/h. Hur långt från A möts bilarna?`,
      ratt,
      enhet: ' km',
      distraktorer: [
        { varde: D / 2, misstag: 'Bilarna kör olika fort, så de möts inte på mitten.' },
        { varde: v2 * t, misstag: 'Det är avståndet från B.' },
        { varde: (D * v1) / v2, misstag: 'Andelen av sträckan är v₁ / (v₁ + v₂), inte v₁ / v₂.' },
      ],
      losning: [`Tid till mötet: ${n(D)} / (${v1} + ${v2}) = ${n(t)} h.`, `Bilen från A har då kört ${v1} · ${n(t)} = ${n(ratt)} km.`],
      params: { typ: 'motesplats', D, v1, v2 },
    };
  }

  HP.registerTemplate({
    id: 'xyz-hastighet-mote',
    delprov: 'XYZ',
    omrade: 'hastighet',
    titel: 'Möten och upphinnande',
    nivaer: [1, 2, 3],
    generate(rng, niva) {
      if (niva === 1) return motVarandra(rng);
      if (niva === 2) return ikapp(rng);
      return motesplats(rng);
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
