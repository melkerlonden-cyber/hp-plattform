/*
 * XYZ – Proportionalitet.
 * Nivå 1: direkt proportionalitet. Nivå 2: omvänd proportionalitet.
 * Nivå 3: två storheter samtidigt (maskiner och timmar).
 */
(function (root) {
  'use strict';
  const HP = root.HP;
  const { fmt } = HP;
  const n = fmt.num;

  function direkt(rng) {
    const ctx = rng.pick([
      { enhet: 'kg', sak: 'äpplen', pris: [12, 15, 18, 20, 24, 25, 30, 35] },
      { enhet: 'liter', sak: 'bensin', pris: [16, 18, 19, 20, 21, 22] },
      { enhet: 'meter', sak: 'tyg', pris: [40, 45, 60, 75, 80, 90, 120] },
    ]);
    const u = rng.pick(ctx.pris);
    let x, z;
    do {
      x = rng.int(2, 9);
      z = rng.int(2, 12);
    } while (x === z);
    const y = u * x;
    const ratt = u * z;
    return {
      fraga: `${x} ${ctx.enhet} ${ctx.sak} kostar ${n(y)} kr. Vad kostar ${z} ${ctx.enhet}?`,
      ratt,
      enhet: ' kr',
      min: 0,
      distraktorer: [
        { varde: y + (z - x), misstag: 'Proportionalitet betyder att priset ändras med samma faktor som mängden – inte med samma antal.' },
        { varde: (y * x) / z, misstag: 'Fler kilo ska kosta mer – det är direkt, inte omvänd proportionalitet.' },
        { varde: u, misstag: `Det är priset för 1 ${ctx.enhet}.` },
      ],
      losning: [`Pris per ${ctx.enhet}: ${n(y)} / ${x} = ${n(u)} kr`, `${z} ${ctx.enhet}: ${z} · ${n(u)} = ${n(ratt)} kr`],
      params: { typ: 'direkt', x, y, z },
    };
  }

  function omvand(rng) {
    let p, t, q;
    do {
      p = rng.int(2, 10);
      t = rng.int(2, 15);
      q = rng.int(2, 12);
    } while (p === q || (p * t) % q !== 0);
    const ratt = (p * t) / q;
    const ctx = rng.pick([
      { f: `${p} personer målar ett hus på ${t} dagar. Hur många dagar tar det för ${q} personer som arbetar lika fort?`, e: ' dagar' },
      { f: `Med ${p} pumpar töms en bassäng på ${t} timmar. Hur lång tid tar det med ${q} likadana pumpar?`, e: ' timmar' },
    ]);
    return {
      fraga: ctx.f,
      ratt,
      enhet: ctx.e,
      min: 0.1,
      maxDecimaler: 1,
      distraktorer: [
        { varde: (t * q) / p, misstag: 'Fler arbetare ger kortare tid – det är omvänd proportionalitet.' },
        { varde: t + (p - q), misstag: 'Tiden ändras inte med samma antal som arbetarna – arbetsmängden p · t är konstant.' },
        { varde: p * t, misstag: 'Det är den totala arbetsmängden – dela med det nya antalet.' },
      ],
      losning: [`Total arbetsmängd: ${p} · ${t} = ${p * t} (t.ex. persondagar).`, `Med ${q}: ${p * t} / ${q} = ${n(ratt)}${ctx.e}`],
      params: { typ: 'omvand', p, t, q },
    };
  }

  function kombinerad(rng) {
    let m1, h1, m2, h2, N1, N2;
    do {
      m1 = rng.int(2, 6);
      h1 = rng.int(2, 8);
      m2 = rng.int(2, 8);
      h2 = rng.int(2, 10);
      const takt = rng.pick([5, 10, 12, 15, 20, 25]); // enheter per maskin och timme
      N1 = takt * m1 * h1;
      N2 = takt * m2 * h2;
    } while (m1 === m2 || h1 === h2 || N1 > 2000 || N2 > 5000);
    return {
      fraga: `${m1} maskiner tillverkar tillsammans ${n(N1)} detaljer på ${h1} timmar. Hur många detaljer tillverkar ${m2} likadana maskiner på ${h2} timmar?`,
      ratt: N2,
      enhet: ' st',
      distraktorer: [
        { varde: (N1 * m2 * h1) / (m1 * h2), misstag: 'Längre tid ger fler detaljer – båda faktorerna ska verka åt samma håll.' },
        { varde: (N1 * m2) / m1, misstag: 'Du räknade inte om för den nya tiden.' },
        { varde: (N1 * h2) / h1, misstag: 'Du räknade inte om för det nya antalet maskiner.' },
      ],
      losning: [
        `Per maskin och timme: ${n(N1)} / (${m1} · ${h1}) = ${n(N1 / (m1 * h1))} detaljer.`,
        `${m2} maskiner i ${h2} timmar: ${n(N1 / (m1 * h1))} · ${m2} · ${h2} = ${n(N2)} detaljer`,
      ],
      params: { typ: 'kombinerad', m1, h1, N1, m2, h2 },
    };
  }

  HP.registerTemplate({
    id: 'xyz-proportionalitet',
    delprov: 'XYZ',
    omrade: 'proportionalitet',
    titel: 'Proportionalitet',
    nivaer: [1, 2, 3],
    generate(rng, niva) {
      if (niva === 1) return direkt(rng);
      if (niva === 2) return omvand(rng);
      return kombinerad(rng);
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
