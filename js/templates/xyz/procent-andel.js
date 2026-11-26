/*
 * XYZ – Procent och andel.
 * Nivå 1: p % av B. Nivå 2: hur många procent är a av b?
 * Nivå 3: hela talet när delen är känd, eller procent mot procentenheter.
 */
(function (root) {
  'use strict';
  const HP = root.HP;
  const { fmt } = HP;
  const n = (x) => fmt.num(x);

  function delAvHelhet(rng) {
    const B = rng.pick([40, 60, 80, 120, 150, 200, 250, 300, 400, 500, 600, 800]);
    const p = rng.pick([5, 10, 15, 20, 25, 30, 40, 60, 75]);
    const ratt = (B * p) / 100;
    return {
      fraga: `Hur mycket är ${p} % av ${n(B)}?`,
      ratt,
      min: 0,
      distraktorer: [
        { varde: (B * p) / 10, misstag: 'Du delade med 10 i stället för med 100.' },
        { varde: B - ratt, misstag: `Det är det som blir kvar, alltså ${100 - p} % av ${n(B)}.` },
        { varde: B / p, misstag: 'Du delade helheten med procentsatsen.' },
      ],
      losning: [
        `${p} % = ${fmt.num(p / 100)}`,
        `${fmt.num(p / 100)} · ${n(B)} = ${n(ratt)}`,
        `Svar: ${n(ratt)}`,
      ],
      params: { typ: 'del', B, p },
    };
  }

  function andel(rng) {
    let b;
    let pct;
    do {
      b = rng.pick([20, 25, 40, 50, 60, 80, 120, 150, 200, 250, 400, 500]);
      pct = rng.pick([5, 10, 15, 20, 25, 30, 40, 60, 75, 80, 125, 150]);
    } while (!Number.isInteger((b * pct) / 100));
    const a = (b * pct) / 100;
    const kontext = rng.pick([
      { f: `Av ${b} elever cyklar ${a} till skolan. Hur många procent av eleverna cyklar?`, ok: pct <= 100 },
      { f: `Hur många procent är ${n(a)} av ${n(b)}?`, ok: true },
    ]);
    return {
      fraga: kontext.ok ? kontext.f : `Hur många procent är ${n(a)} av ${n(b)}?`,
      ratt: pct,
      enhet: ' %',
      min: 0,
      distraktorer: [
        { varde: (100 * b) / a, misstag: `Fel bas – du räknade ${n(b)} delat med ${n(a)}.` },
        { varde: 100 - pct, misstag: 'Det är den andra delen, inte den som efterfrågas.' },
        { varde: a, misstag: 'Antalet är inte samma sak som andelen i procent.' },
      ],
      losning: [
        `Andelen = delen / det hela = ${n(a)} / ${n(b)} = ${fmt.num(pct / 100)}`,
        `${fmt.num(pct / 100)} = ${pct} %`,
        `Svar: ${pct} %`,
      ],
      params: { typ: 'andel', a, b },
    };
  }

  function helhet(rng) {
    let tal;
    let p;
    do {
      tal = rng.int(2, 40) * 10;
      p = rng.pick([20, 25, 30, 40, 60, 75, 80, 150]);
    } while (!Number.isInteger((tal * p) / 100));
    const A = (tal * p) / 100;
    return {
      fraga: `${n(A)} är ${p} % av ett tal. Vilket är talet?`,
      ratt: tal,
      min: 0,
      distraktorer: [
        { varde: (A * p) / 100, misstag: `Du räknade ut ${p} % av ${n(A)} i stället.` },
        { varde: (A * (100 + p)) / 100, misstag: `Du ökade ${n(A)} med ${p} %.` },
        { varde: (A * 100) / (100 - p), misstag: `Du räknade som om ${n(A)} var ${100 - p} % av talet.` },
      ],
      losning: [
        `Kalla talet x. Då gäller ${fmt.num(p / 100)} · x = ${n(A)}.`,
        `x = ${n(A)} / ${fmt.num(p / 100)} = ${n(tal)}`,
        `Svar: ${n(tal)}`,
      ],
      params: { typ: 'helhet', A, p },
    };
  }

  function procentenheter(rng) {
    let p1;
    let rel;
    let p2;
    do {
      p1 = rng.pick([10, 20, 25, 30, 40, 50]);
      rel = rng.pick([10, 20, 25, 40, 50, 60, 80, 100]);
      p2 = (p1 * (100 + rel)) / 100;
    } while (!Number.isInteger(p2) || p2 >= 100);
    const sak = rng.pick(['Andelen elever som äter frukost', 'Andelen röstande som väljer parti X', 'Andelen kunder som betalar med kort']);
    return {
      fraga: `${sak} ökar från ${p1} % till ${p2} %. Med hur många procent har andelen ökat?`,
      ratt: rel,
      enhet: ' %',
      min: 0,
      distraktorer: [
        { varde: p2 - p1, misstag: `Ökningen är ${p2 - p1} procentenheter – men frågan gäller procent.` },
        { varde: ((p2 - p1) / p2) * 100, misstag: `Fel bas – ökningen ska jämföras med startvärdet ${p1} %.` },
        { varde: p2, misstag: 'Det är den nya andelen, inte ökningen.' },
      ],
      losning: [
        `Ökningen är ${p2} − ${p1} = ${p2 - p1} procentenheter.`,
        `I procent av startvärdet: ${p2 - p1} / ${p1} = ${fmt.num(rel / 100)} = ${rel} %`,
        `Svar: ${rel} %. Akta dig för fällan ${p2 - p1} %!`,
      ],
      params: { typ: 'procentenheter', p1, p2 },
    };
  }

  HP.registerTemplate({
    id: 'xyz-procent-andel',
    delprov: 'XYZ',
    omrade: 'procent',
    titel: 'Procent och andel',
    nivaer: [1, 2, 3],
    generate(rng, niva) {
      if (niva === 1) return delAvHelhet(rng);
      if (niva === 2) return andel(rng);
      return rng.chance(0.5) ? helhet(rng) : procentenheter(rng);
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
