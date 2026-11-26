/*
 * Genomgång: Funktioner och räta linjen.
 */
(function (root) {
  'use strict';
  const HP = root.HP;

  HP.registerGenomgang({
    id: 'funktioner',
    titel: 'Funktioner och räta linjen',
    ingress: 'En taxiresa är en rät linje: startavgift och pris per kilometer.',
    grupp: 'Matematik',
    omraden: ['funktioner'],
    trana: { omrade: 'funktioner' },
    indata: {
      start: 50, perKm: 15, km: 4,
      inline: { k: 3, m: -2, x: 5 },
      p1: [1, 3], p2: [3, 7],
      falla: [1, 2],
      t1: { k: 4, m: 1, x: 3 }, t2: [[2, 5], [6, 13]], t3: { k: 2, m: 6 },
    },
    variant: {
      start: 40, perKm: 12, km: 5,
      inline: { k: 2, m: -5, x: 7 },
      p1: [2, 1], p2: [5, 10],
      falla: [1, 3],
      t1: { k: 5, m: 2, x: 4 }, t2: [[1, 4], [4, 13]], t3: { k: 3, m: 12 },
    },
    fria: [0], // "när x = 0" och "y = 0" på x-axeln
    berakna(d) {
      const f = (x) => d.perKm * x + d.start;
      const k = (d.p2[1] - d.p1[1]) / (d.p2[0] - d.p1[0]);
      return {
        perKmGanger: d.perKm * d.km,
        pris: f(d.km),
        inlineProd: d.inline.k * d.inline.x,
        inline: d.inline.k * d.inline.x + d.inline.m,
        dy: d.p2[1] - d.p1[1],
        dx: d.p2[0] - d.p1[0],
        k,
        kx1: k * d.p1[0],
        m: d.p1[1] - k * d.p1[0],
        f1: f(d.falla[0]),
        f2: f(d.falla[1]),
        felDubbel: d.falla[1] * f(d.falla[0]),
        t1Prod: d.t1.k * d.t1.x,
        t1: d.t1.k * d.t1.x + d.t1.m,
        t2Dy: d.t2[1][1] - d.t2[0][1],
        t2Dx: d.t2[1][0] - d.t2[0][0],
        t2: (d.t2[1][1] - d.t2[0][1]) / (d.t2[1][0] - d.t2[0][0]),
        t3: -d.t3.m / d.t3.k,
      };
    },
    innehall(d, v, h) {
      const n = h.n;
      const M = HP.fmt.MINUS;
      const F = (t, nn) => HP.fmt.fracHtml(t, nn);
      return {
        exempel: {
          rubrik: 'Taxiresan',
          text: [`En taxi kostar ${d.start} kr i startavgift och ${d.perKm} kr per kilometer.`, `Vad kostar en resa på ${d.km} km?`],
        },
        steg: [
          { rubrik: 'Skriv regeln som en funktion', text: [`Pris för x km: f(x) = ${d.perKm}x + ${d.start}.`, 'x är antal kilometer, f(x) är priset.'] },
          { rubrik: 'Sätt in x', text: [`f(${d.km}) = ${d.perKm} · ${d.km} + ${d.start} = ${v.perKmGanger} + ${d.start} = ${h.b(v.pris + ' kr')}.`] },
          {
            rubrik: 'k är lutningen, m är startvärdet',
            text: [`I y = kx + m är k = ${d.perKm}: priset ökar med ${d.perKm} kr för varje km.`, `m = ${d.start}: priset när x = 0, alltså startavgiften.`],
          },
          {
            testa: {
              fraga: `f(x) = ${HP.fmt.linear(d.inline.k, 'x', d.inline.m)}. Vad är f(${d.inline.x})?`,
              svar: n(v.inline),
              forklaring: [`${d.inline.k} · ${d.inline.x} ${M} ${n(-d.inline.m)} = ${v.inlineProd} ${M} ${n(-d.inline.m)} = ${n(v.inline)}.`],
            },
          },
          {
            rubrik: 'Lutning ur två punkter',
            text: [`Linjen går genom (${d.p1.join(', ')}) och (${d.p2.join(', ')}).`, `k = ${F('ökning i y', 'ökning i x')} = ${F(v.dy, v.dx)} = ${h.b(n(v.k))}.`],
          },
          { rubrik: 'Hitta m', text: [`Sätt in en punkt i y = ${n(v.k)}x + m: ${d.p1[1]} = ${n(v.kx1)} + m, så m = ${n(v.m)}.`] },
        ],
        regel: ['y = kx + m: k = ökning per steg i x, m = värdet när x = 0.', `k = ${F('ökning i y', 'ökning i x')}`],
        fallor: [
          { rubrik: 'y-ökningen ska stå överst', text: [`k = ${F(v.dy, v.dx)}, inte ${F(v.dx, v.dy)}.`] },
          { rubrik: 'Dubbelt så långt är inte dubbelt så dyrt', text: [`f(${d.falla[0]}) = ${v.f1} men f(${d.falla[1]}) = ${v.f2}, inte ${v.felDubbel}. Startavgiften betalas bara en gång.`] },
        ],
        testa: [
          { fraga: `g(x) = ${HP.fmt.linear(d.t1.k, 'x', d.t1.m)}. Vad är g(${d.t1.x})?`, svar: `${v.t1}`, forklaring: [`${d.t1.k} · ${d.t1.x} + ${d.t1.m} = ${v.t1Prod} + ${d.t1.m} = ${v.t1}.`] },
          {
            fraga: `En linje går genom (${d.t2[0].join(', ')}) och (${d.t2[1].join(', ')}). Vilken lutning har den?`,
            svar: n(v.t2),
            forklaring: [`k = ${F(v.t2Dy, v.t2Dx)} = ${n(v.t2)}.`],
          },
          {
            fraga: `Var skär linjen y = ${HP.fmt.linear(d.t3.k, 'x', d.t3.m)} x-axeln?`,
            svar: `x = ${n(v.t3)}`,
            forklaring: [`På x-axeln är y = 0: ${d.t3.k}x + ${d.t3.m} = 0, så x = ${n(v.t3)}.`],
          },
        ],
      };
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
