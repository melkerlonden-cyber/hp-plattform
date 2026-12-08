/*
 * XYZ – Kombinatorik: urval med och utan ordning.
 * Nivå 1: handskakningar/matcher (alla mot alla). Nivå 2: kommitté eller
 * poster (ordning spelar roll?). Nivå 3: urval ur två grupper.
 */
(function (root) {
  'use strict';
  const HP = root.HP;
  const { fmt } = HP;
  const n = fmt.num;

  function C(nn, k) {
    let r = 1;
    for (let i = 1; i <= k; i++) r = (r * (nn - k + i)) / i;
    return Math.round(r);
  }
  const fak = (k) => (k <= 1 ? 1 : k * fak(k - 1));
  function Pn(nn, k) {
    let r = 1;
    for (let i = 0; i < k; i++) r *= nn - i;
    return r;
  }

  function allaMotAlla(rng) {
    const N = rng.int(4, 12);
    const hand = rng.pick([true, false]); // samma slumpförbrukning som tidigare rng.pick av två texter
    const ctx = hand
      ? `${N} personer träffas och alla skakar hand med alla andra exakt en gång. Hur många handskakningar blir det?`
      : `I en serie med ${N} lag möter varje lag alla andra lag exakt en gång. Hur många matcher spelas?`;
    const ratt = C(N, 2);
    return {
      fraga: ctx,
      kannaIgen: {
        ordning: false,
        text: hand
          ? `Byt plats-testet: Ali skakar hand med Bea är samma handskakning som Bea med Ali. Samma utfall betyder att ordningen inte spelar roll, så dela med antalet ordningar, ${fak(2)}.`
          : `Byt plats-testet: lag A mot lag B är samma match som lag B mot lag A. Samma utfall betyder att ordningen inte spelar roll, så dela med antalet ordningar, ${fak(2)}.`,
      },
      ratt,
      distraktorer: [
        { varde: N * (N - 1), misstag: 'Varje par räknas då två gånger (A–B och B–A) – dela med 2.' },
        { varde: N * N, misstag: 'Ingen möter sig själv, och varje par ska bara räknas en gång.' },
        { varde: N - 1, misstag: 'Det är antalet för en enda person/ett enda lag.' },
      ],
      losning: [`Var och en av de ${N} möter ${N - 1} andra: ${N} · ${N - 1} = ${N * (N - 1)}.`, `Varje par har då räknats två gånger: ${N * (N - 1)} / 2 = ${ratt}`],
      params: { typ: 'allaMotAlla', N, hand },
    };
  }

  function kommitte(rng) {
    const N = rng.int(5, 10);
    const k = rng.int(2, 3);
    const ordnad = rng.chance(0.4);
    const poster = ['ordförande', 'sekreterare', 'kassör'].slice(0, k);
    const ratt = ordnad ? Pn(N, k) : C(N, k);
    return {
      fraga: ordnad
        ? `En förening med ${N} medlemmar ska välja en ${poster.slice(0, -1).join(', en ')} och en ${poster[k - 1]}. En person kan bara ha en post. På hur många sätt kan det göras?`
        : `Av ${N} personer ska ${k === 2 ? 'två' : 'tre'} väljas till en arbetsgrupp. På hur många sätt kan gruppen väljas?`,
      ratt,
      distraktorer: [
        { varde: ordnad ? C(N, k) : Pn(N, k), misstag: ordnad ? 'Posterna är olika, så ordningen spelar roll – dela inte med antalet ordningar.' : `I en grupp spelar ordningen ingen roll – dela med ${k}! = ${fak(k)}.` },
        { varde: N * k, misstag: 'Antalet val minskar för varje person som väljs – multiplicera inte bara N med k.' },
        { varde: N ** k, misstag: 'Samma person kan inte väljas flera gånger.' },
      ],
      losning: ordnad
        ? [`Första posten: ${N} val, andra: ${N - 1}${k === 3 ? `, tredje: ${N - 2}` : ''}.`, `${Array.from({ length: k }, (_, i) => N - i).join(' · ')} = ${ratt}`]
        : [
            `Om ordningen spelade roll: ${Array.from({ length: k }, (_, i) => N - i).join(' · ')} = ${Pn(N, k)}.`,
            `Varje grupp har räknats ${k}! = ${fak(k)} gånger: ${Pn(N, k)} / ${fak(k)} = ${ratt}`,
          ],
      kannaIgen: ordnad
        ? {
            ordning: true,
            text: `Byt plats-testet: om Ali är ${poster[0]} och Bea ${poster[1]}, och de byter plats, blir det ett annat utfall. Ordningen spelar roll, så dela inte.`,
          }
        : {
            ordning: false,
            text: `Byt plats-testet: Ali och Bea i arbetsgruppen är samma grupp som Bea och Ali. Samma utfall betyder att ordningen inte spelar roll, så dela med antalet ordningar, ${k}! = ${fak(k)}.`,
          },
      params: { typ: 'kommitte', N, k, ordnad },
    };
  }

  function tvaGrupper(rng) {
    const b = rng.int(3, 7), g = rng.int(2, 6);
    const ratt = C(b, 2) * g;
    return {
      fraga: `En klass har ${b} tjejer och ${g} killar. En grupp med två tjejer och en kille ska väljas. Hur många olika grupper kan bildas?`,
      ratt,
      distraktorer: [
        { varde: C(b, 2) + g, misstag: 'Varje val av tjejer kombineras med varje val av kille – multiplicera.' },
        { varde: C(b + g, 3), misstag: 'Det är antalet grupper om tre utan krav på två tjejer och en kille.' },
        { varde: b * (b - 1) * g, misstag: 'Ordningen mellan de två tjejerna spelar ingen roll – dela med 2.' },
      ],
      kannaIgen: {
        ordning: false,
        text: `Byt plats-testet: byt plats på de två tjejerna i gruppen – det är fortfarande samma grupp. Ordningen spelar ingen roll, så dela med antalet ordningar, ${fak(2)}.`,
      },
      losning: [`Två tjejer av ${b}: ${fmt.fracHtml(`${b} · ${b - 1}`, 2)} = ${C(b, 2)} sätt.`, `En kille av ${g}: ${g} sätt.`, `Totalt: ${C(b, 2)} · ${g} = ${n(ratt)}`],
      params: { typ: 'tvaGrupper', b, g },
    };
  }

  HP.registerTemplate({
    id: 'xyz-kombinatorik-urval',
    delprov: 'XYZ',
    omrade: 'kombinatorik',
    titel: 'Urval – med och utan ordning',
    nivaer: [1, 2, 3],
    generate(rng, niva) {
      if (niva === 1) return allaMotAlla(rng);
      if (niva === 2) return kommitte(rng);
      return tvaGrupper(rng);
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
