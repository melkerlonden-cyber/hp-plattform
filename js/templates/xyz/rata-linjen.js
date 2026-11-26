/*
 * XYZ – Räta linjens ekvation.
 * Nivå 1: lutning genom två punkter. Nivå 2: ekvationen genom två punkter.
 * Nivå 3: skärningspunkt mellan två linjer eller med x-axeln.
 */
(function (root) {
  'use strict';
  const HP = root.HP;
  const { fmt, Frac } = HP;
  const n = fmt.num;
  const P = fmt.paren;
  const M = fmt.MINUS;
  const pkt = (x, y) => `(${n(x)}, ${n(y)})`;
  const linjeVal = (k, m) => {
    const kf = Frac.from(k), mf = Frac.from(m);
    return { key: `linje:${kf}:${mf}`, html: fmt.linje(kf, mf) };
  };

  function lutning(rng) {
    let x1, x2, y1, y2;
    do {
      x1 = rng.int(-5, 6);
      x2 = rng.int(-5, 6);
      y1 = rng.int(-6, 8);
      y2 = rng.int(-6, 8);
    } while (x1 === x2 || y1 === y2 || Math.abs(y2 - y1) === Math.abs(x2 - x1));
    const ratt = new Frac(y2 - y1, x2 - x1);
    return {
      fraga: `En rät linje går genom punkterna ${pkt(x1, y1)} och ${pkt(x2, y2)}. Vilken lutning (k-värde) har linjen?`,
      ratt,
      distraktorer: [
        { varde: () => new Frac(x2 - x1, y2 - y1), misstag: 'Du delade Δx med Δy – lutningen är Δy / Δx.' },
        { varde: () => ratt.neg(), misstag: 'Teckenfel – ta skillnaderna i samma ordning i täljare och nämnare.' },
        { varde: () => new Frac(y2 + y1, x2 + x1), misstag: 'Lutningen räknas med skillnader, inte summor.' },
      ],
      losning: [
        `k = ${fmt.fracHtml('Δy', 'Δx')} = ${fmt.fracHtml(`${n(y2)} ${M} ${P(y1)}`, `${n(x2)} ${M} ${P(x1)}`)} = ${fmt.fracHtml(n(y2 - y1), n(x2 - x1))}`,
        `Svar: k = ${fmt.frac(ratt)}`,
      ],
      params: { typ: 'lutning', x1, y1, x2, y2 },
    };
  }

  function ekvation(rng) {
    const k = rng.intNonZero(-4, 4);
    const m = rng.intNonZero(-8, 8);
    let x1, x2;
    do {
      x1 = rng.int(-4, 5);
      x2 = rng.int(-4, 5);
    } while (x1 === x2 || x1 === 0 || x2 === 0);
    const y1 = k * x1 + m, y2 = k * x2 + m;
    return {
      fraga: `Vilken ekvation har den räta linje som går genom punkterna ${pkt(x1, y1)} och ${pkt(x2, y2)}?`,
      ratt: linjeVal(k, m),
      distraktorer: [
        { varde: linjeVal(k, y1 + k * x1), misstag: 'Teckenfel när m löstes ut: m = y − kx.' },
        { varde: linjeVal(k, y1), misstag: `m är y-värdet där x = 0, inte y-värdet i punkten ${pkt(x1, y1)}.` },
        { varde: linjeVal(-k, y1 + k * x1), misstag: 'Fel tecken på lutningen.' },
        { varde: linjeVal(new Frac(1, k), m), misstag: 'Lutningen är Δy / Δx, inte Δx / Δy.' },
      ],
      fyllnad: [linjeVal(k, m + 1), linjeVal(k, m - 1), linjeVal(k + 1, m)],
      losning: [
        `Lutning: k = ${fmt.fracHtml(`${n(y2)} ${M} ${P(y1)}`, `${n(x2)} ${M} ${P(x1)}`)} = ${n(k)}`,
        `Sätt in ${pkt(x1, y1)} i y = ${fmt.linear(k, 'x', 0)} + m: ${n(y1)} = ${n(k)} · ${P(x1)} + m ⇒ m = ${n(m)}`,
        `Svar: ${fmt.linje(k, m)}`,
      ],
      params: { typ: 'ekvation', x1, y1, x2, y2 },
    };
  }

  function skarning(rng) {
    if (rng.chance(0.5)) {
      let k1, k2, x0, m1, m2;
      do {
        k1 = rng.intNonZero(-4, 4);
        k2 = rng.intNonZero(-4, 4);
        x0 = rng.intNonZero(-6, 6);
        m1 = rng.int(-8, 8);
        m2 = k1 * x0 + m1 - k2 * x0;
      } while (k1 === k2 || Math.abs(m2) > 15 || m1 === m2);
      return {
        fraga: `Linjerna ${fmt.linje(k1, m1)} och ${fmt.linje(k2, m2)} skär varandra. Vilken x-koordinat har skärningspunkten?`,
        ratt: new Frac(x0),
        distraktorer: [
          { varde: () => new Frac(m1 - m2, k2 - k1).neg(), misstag: 'Teckenfel när termerna flyttades över.' },
          { varde: () => new Frac(m2 + m1, k1 - k2), misstag: 'Teckenfel på ena m-värdet.' },
          { varde: k1 * x0 + m1, misstag: 'Det är y-koordinaten, inte x-koordinaten.' },
        ],
        losning: [
          `I skärningspunkten är y-värdena lika: ${fmt.linear(k1, 'x', m1)} = ${fmt.linear(k2, 'x', m2)}`,
          `${fmt.linear(k1 - k2, 'x', 0)} = ${n(m2 - m1)} ⇒ x = ${n(x0)}`,
        ],
        params: { typ: 'tvaLinjer', k1, m1, k2, m2 },
      };
    }
    let k, x0, m;
    do {
      k = rng.intNonZero(-5, 5);
      x0 = rng.intNonZero(-6, 6);
      m = -k * x0;
    } while (Math.abs(m) > 20);
    return {
      fraga: `Var skär linjen ${fmt.linje(k, m)} x-axeln? Ange x-koordinaten.`,
      ratt: new Frac(x0),
      distraktorer: [
        { varde: m, misstag: 'm-värdet är där linjen skär y-axeln, inte x-axeln.' },
        { varde: () => new Frac(m, k), misstag: 'Teckenfel – lös 0 = kx + m, vilket ger x = −m/k.' },
        { varde: () => new Frac(k, m).neg(), misstag: 'Du vände på bråket.' },
      ],
      losning: [`På x-axeln är y = 0: 0 = ${fmt.linear(k, 'x', m)}`, `${n(k)}x = ${n(-m)} ⇒ x = ${n(x0)}`],
      params: { typ: 'xAxel', k, m },
    };
  }

  HP.registerTemplate({
    id: 'xyz-rata-linjen',
    delprov: 'XYZ',
    omrade: 'funktioner',
    titel: 'Räta linjens ekvation',
    nivaer: [1, 2, 3],
    generate(rng, niva) {
      if (niva === 1) return lutning(rng);
      if (niva === 2) return ekvation(rng);
      return skarning(rng);
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
