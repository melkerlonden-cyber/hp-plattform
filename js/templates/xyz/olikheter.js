/*
 * XYZ – Olikheter.
 * Nivå 1: ax + b < c med a > 0. Nivå 2: negativ koefficient (vänd tecknet!).
 * Nivå 3: hur många heltal uppfyller en dubbelolikhet?
 */
(function (root) {
  'use strict';
  const HP = root.HP;
  const { fmt, Frac } = HP;
  const n = fmt.num;

  const VAND = { '<': '>', '>': '<', '≤': '≥', '≥': '≤' };
  const OPS = ['<', '>', '≤', '≥'];
  const svar = (op, v) => {
    const f = Frac.from(v);
    return { key: `olik:${op}:${f}`, html: `x ${op} ${fmt.frac(f)}` };
  };

  function enkel(rng, negativ) {
    const a = negativ ? -rng.int(2, 6) : rng.int(2, 6);
    const B = rng.int(-6, 8);
    const b = rng.intNonZero(-12, 12);
    const c = a * B + b;
    const op = rng.pick(OPS);
    const losOp = negativ ? VAND[op] : op;
    const steg = [
      `${b > 0 ? 'Subtrahera' : 'Addera'} ${n(Math.abs(b))} på båda sidor: ${n(a)}x ${op} ${n(c - b)}`,
      negativ
        ? `Dela med ${n(a)}. Eftersom talet är negativt vänds olikhetstecknet: x ${losOp} ${n(B)}`
        : `Dela med ${n(a)}: x ${losOp} ${n(B)}`,
    ];
    return {
      fraga: `Vilka x uppfyller olikheten ${fmt.linear(a, 'x', b)} ${op} ${n(c)}?`,
      ratt: svar(losOp, B),
      distraktorer: negativ
        ? [
            { varde: svar(op, B), misstag: 'När man delar med ett negativt tal måste olikhetstecknet vändas.' },
            { varde: svar(losOp, -B), misstag: 'Teckenfel när du delade med det negativa talet.' },
            { varde: () => svar(op, new Frac(c + b, a)), misstag: `Teckenfel när ${n(b)} flyttades över, och tecknet vändes inte.` },
          ]
        : [
            { varde: svar(VAND[op], B), misstag: 'Tecknet ska bara vändas när man multiplicerar eller delar med ett negativt tal.' },
            { varde: () => svar(op, new Frac(c + b, a)), misstag: `Teckenfel när ${n(b)} flyttades över.` },
            { varde: svar(op, c - b), misstag: `Du glömde att dela med ${n(a)}.` },
          ],
      fyllnad: [svar(losOp, B + 1), svar(losOp, B - 1), svar(VAND[losOp], B + 1)],
      losning: steg,
      params: { typ: 'enkel', a, b, c, op },
    };
  }

  function antalHeltal(rng) {
    let a, b, p, q, op1, op2, lo, hi, antal;
    do {
      a = rng.int(2, 3);
      b = rng.int(-5, 5);
      p = rng.int(-10, 6);
      q = p + rng.int(6, 16);
      op1 = rng.pick(['<', '≤']);
      op2 = rng.pick(['<', '≤']);
      // p op1 ax + b op2 q
      lo = new Frac(p - b, a);
      hi = new Frac(q - b, a);
      const minX = op1 === '<' ? Math.floor(lo.toNumber()) + 1 : Math.ceil(lo.toNumber());
      const maxX = op2 === '<' ? Math.ceil(hi.toNumber()) - 1 : Math.floor(hi.toNumber());
      antal = maxX - minX + 1;
    } while (antal < 2);
    return {
      fraga: `Hur många heltal x uppfyller ${n(p)} ${op1} ${fmt.linear(a, 'x', b)} ${op2} ${n(q)}?`,
      ratt: antal,
      min: 0,
      distraktorer: [
        { varde: antal + 1, misstag: 'Kontrollera ändpunkterna – är olikheten strikt (<) eller inte (≤)?' },
        { varde: antal - 1, misstag: 'Kontrollera ändpunkterna – är olikheten strikt (<) eller inte (≤)?' },
        { varde: q - p, misstag: `Du räknade antalet värden för ${fmt.linear(a, 'x', b)}, inte för x.` },
      ],
      fyllnad: [antal + 2, antal - 2],
      losning: [
        `${b !== 0 ? `${b > 0 ? 'Subtrahera' : 'Addera'} ${n(Math.abs(b))} i alla led och dela` : 'Dela'} med ${a}: ${fmt.frac(lo)} ${op1} x ${op2} ${fmt.frac(hi)}`,
        `Heltalen i intervallet räknas – ta hänsyn till om ändpunkterna ingår.`,
        `Svar: ${antal} heltal`,
      ],
      params: { typ: 'antal', a, b, p, q, op1, op2 },
    };
  }

  HP.registerTemplate({
    id: 'xyz-olikheter',
    delprov: 'XYZ',
    omrade: 'olikheter',
    titel: 'Olikheter',
    nivaer: [1, 2, 3],
    generate(rng, niva) {
      if (niva === 1) return enkel(rng, false);
      if (niva === 2) return enkel(rng, true);
      return antalHeltal(rng);
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
