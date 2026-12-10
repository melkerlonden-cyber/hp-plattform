/*
 * XYZ – Bråk med variabler (kalibrerad mot riktiga HP).
 * Nivå 3: dela upp ett bråk (b + k)/(ab), addera x/p ± x/q och förenkla bråk med
 *         konjugat- eller kvadreringsregeln.
 * Nivå 4: dubbelbråk med variabler och att lösa ut en variabel ur ett bråkuttryck.
 *
 * Varje svarsalternativ har ett id (e:<id>). Testet har en egen formeltabell för
 * id:na, sätter in slumpade tal och kräver att exakt ett alternativ stämmer.
 */
(function (root) {
  'use strict';
  const HP = root.HP;
  const { fmt, Frac } = HP;
  const B = fmt.fracHtml;
  const M = fmt.MINUS;
  const P = fmt.pow;

  const alt = (id, html) => ({ key: `e:${id}`, html });

  /** (b + k)/(ab) som en summa av två bråk. */
  function delaUpp(rng) {
    const k = rng.int(2, 5);
    const ratt = alt(`inv_a+${k}_ab`, `${B('1', 'a')} + ${B(k, 'ab')}`);
    return {
      fraga: `a ≠ 0 och b ≠ 0. Vilket svarsalternativ motsvarar uttrycket ${B(`b + ${k}`, 'ab')}?`,
      ratt,
      distraktorer: [
        { varde: alt(`${k + 1}_a`, B(k + 1, 'a')), misstag: 'b kan inte förkortas bort ur bara den ena termen i täljaren – man får bara förkorta faktorer, inte termer.' },
        { varde: alt(`inv_a+${k}_b`, `${B('1', 'a')} + ${B(k, 'b')}`), misstag: `Båda termerna i täljaren ska delas med hela nämnaren ab: ${B(k, 'ab')}, inte ${B(k, 'b')}.` },
        { varde: alt(`${k}_a+inv_ab`, `${B(k, 'a')} + ${B('1', 'ab')}`), misstag: `Det är b som förkortas i ${B('b', 'ab')} = ${B('1', 'a')}; ${B(k, 'ab')} står kvar.` },
      ],
      losning: [
        `Dela upp täljaren: ${B(`b + ${k}`, 'ab')} = ${B('b', 'ab')} + ${B(k, 'ab')}`,
        `I det första bråket kan b förkortas: ${B('b', 'ab')} = ${B('1', 'a')}`,
        `Svar: ${ratt.html}`,
      ],
      params: { typ: 'delaUpp', k, ids: [] },
    };
  }

  /** Koefficient c som "cx" (t.ex. 5x/6, x/2, −x/6). */
  function kx(c) {
    if (c.n === 0) return alt('kx:0', '0');
    const tecken = c.n < 0 ? M : '';
    const n = Math.abs(c.n);
    const tal = n === 1 ? 'x' : `${n}x`;
    return alt(`kx:${c.n}/${c.d}`, c.d === 1 ? tecken + tal : tecken + B(tal, c.d));
  }

  /** x/p ± x/q. */
  function xAdd(rng) {
    let p, q;
    do {
      p = rng.int(2, 9);
      q = rng.int(2, 9);
    } while (p === q);
    const plus = rng.chance(0.5);
    const s = plus ? 1 : -1;
    const c = new Frac(1, p).add(new Frac(s, q));
    const gnamn = (p * q) / HP.gcd(p, q);
    return {
      fraga: `Vilket svarsalternativ är lika med ${B('x', p)} ${plus ? '+' : M} ${B('x', q)}?`,
      ratt: kx(c),
      distraktorer: [
        { varde: kx(new Frac(plus ? 2 : 0, p + s * q)), misstag: 'Bråk adderas inte genom att addera täljare och nämnare var för sig – gör liknämnigt först.' },
        { varde: kx(new Frac(1, p * q)), misstag: `Med gemensam nämnare ${p * q} blir täljarna ${q}x och ${p}x – de försvinner inte.` },
        { varde: kx(plus ? new Frac(1, p + q) : c.neg()), misstag: plus ? 'Nämnarna adderas inte.' : `Ordningen spelar roll: ${B('x', p)} ${M} ${B('x', q)} är inte detsamma som ${B('x', q)} ${M} ${B('x', p)}.` },
      ],
      fyllnad: [kx(c.mul(2)), kx(c.add(new Frac(1, c.d))), kx(c.neg())],
      losning: [
        `Gemensam nämnare ${gnamn}: ${B('x', p)} = ${B(`${gnamn / p}x`, gnamn)} och ${B('x', q)} = ${B(`${gnamn / q}x`, gnamn)}`,
        `${B(`${gnamn / p}x ${plus ? '+' : M} ${gnamn / q}x`, gnamn)} = ${B(`${fmt.num(gnamn / p + (s * gnamn) / q)}x`, gnamn)} = ${kx(c).html}`,
      ],
      params: { typ: 'xAdd', p, q, s, ids: [] },
    };
  }

  const lin = (m) => alt(`lin:${m}`, m === 0 ? 'x' : `x ${m < 0 ? M : '+'} ${Math.abs(m)}`);

  /** (x² − c²)/(x ± c) eller (x ± c)²/(x ± c) utskrivet. */
  function regelBrak(rng) {
    const c = rng.int(2, 9);
    const typ = rng.pick(['konjPlus', 'konjMinus', 'kvadrat']);
    if (typ === 'kvadrat') {
      const s = rng.pick([1, -1]);
      return {
        fraga: `x ≠ ${s > 0 ? M : ''}${c}. Vilket svarsalternativ är lika med ${B(`${fmt.poly(1, 2 * s * c, c * c)}`, `x ${s > 0 ? '+' : M} ${c}`)}?`,
        ratt: lin(s * c),
        distraktorer: [
          { varde: lin(-s * c), misstag: `Täljaren är (x ${s > 0 ? '+' : M} ${c})² – tecknet följer med från ${2 * c}x.` },
          { varde: lin(s * c * c), misstag: `${c * c} = ${c}², så faktorn är (x ${s > 0 ? '+' : M} ${c}), inte (x ${s > 0 ? '+' : M} ${c * c}).` },
          { varde: alt(`x+${2 * s * c}`, `x ${s > 0 ? '+' : M} ${2 * c}`), misstag: 'Man kan inte dela term för term med en summa i nämnaren – faktorisera täljaren först.' },
        ],
        fyllnad: [lin(s * (c + 1)), lin(-s * (c + 1)), lin(s * (c - 1))],
        losning: [
          `Kvadreringsregeln baklänges: ${fmt.poly(1, 2 * s * c, c * c)} = (x ${s > 0 ? '+' : M} ${c})²`,
          `${B(`(x ${s > 0 ? '+' : M} ${c})²`, `x ${s > 0 ? '+' : M} ${c}`)} = x ${s > 0 ? '+' : M} ${c}`,
        ],
        params: { typ: 'kvadrat', c, s, ids: [] },
      };
    }
    const s = typ === 'konjPlus' ? 1 : -1; // nämnaren x + s·c, svaret x − s·c
    return {
      fraga: `x ≠ ${s > 0 ? M : ''}${c}. Vilket svarsalternativ är lika med ${B(`${P('x', 2)} ${M} ${c * c}`, `x ${s > 0 ? '+' : M} ${c}`)}?`,
      ratt: lin(-s * c),
      distraktorer: [
        { varde: lin(s * c), misstag: `Konjugatregeln: ${P('x', 2)} ${M} ${c * c} = (x + ${c})(x ${M} ${c}). Det är den andra faktorn som blir kvar.` },
        { varde: lin(-s * c * c), misstag: `${c * c} = ${c}², så faktorerna är (x + ${c}) och (x ${M} ${c}).` },
        { varde: alt(`xm${c}`, `${P('x', 2)} ${M} ${c}`), misstag: 'Man kan inte förkorta term för term – faktorisera täljaren först.' },
      ],
      fyllnad: [lin(-s * (c + 1)), lin(s * (c + 1)), lin(-2 * s * c)],
      losning: [
        `Konjugatregeln baklänges: ${P('x', 2)} ${M} ${c * c} = ${P('x', 2)} ${M} ${P(c, 2)} = (x + ${c})(x ${M} ${c})`,
        `Förkorta med x ${s > 0 ? '+' : M} ${c}: kvar blir x ${s > 0 ? M : '+'} ${c}`,
      ],
      params: { typ, c, ids: [] },
    };
  }

  // ---------- Nivå 4 ----------
  /** Dubbelbråk med x och y. */
  function dubbelbrak(rng) {
    const typ = rng.pick(['diff', 'summa', 'summaDelat']);
    if (typ === 'summaDelat') {
      const ratt = alt('inv_xy', B('1', 'xy'));
      return {
        fraga: `x > 0 och y > 0. Vilket svarsalternativ är lika med ${B(`${B('1', 'x')} + ${B('1', 'y')}`, 'x + y')}?`,
        ratt,
        distraktorer: [
          { varde: alt('xy', 'xy'), misstag: `${B('1', 'x')} + ${B('1', 'y')} = ${B('x + y', 'xy')}; att dela med x + y ger ${B('1', 'xy')}, inte xy.` },
          { varde: alt('1', '1'), misstag: `${B('1', 'x')} + ${B('1', 'y')} är inte lika med x + y.` },
          { varde: alt('inv_xpy2', B('1', '(x + y)²')), misstag: `${B('1', 'x')} + ${B('1', 'y')} är inte ${B('1', 'x + y')} – gör liknämnigt.` },
        ],
        losning: [
          `Liknämnigt i täljaren: ${B('1', 'x')} + ${B('1', 'y')} = ${B('y + x', 'xy')}`,
          `${B('x + y', 'xy')} delat med (x + y) = ${B('x + y', 'xy(x + y)')} = ${B('1', 'xy')}`,
        ],
        params: { typ, ids: [] },
      };
    }
    const plus = typ === 'summa';
    const ratt = plus ? alt('x+y', 'x + y') : alt('y-x', `y ${M} x`);
    return {
      fraga: `x ≠ 0 och y ≠ 0. Vilket svarsalternativ är lika med ${B(`${B('1', 'x')} ${plus ? '+' : M} ${B('1', 'y')}`, B('1', 'xy'))}?`,
      ratt,
      distraktorer: plus
        ? [
            { varde: alt('inv_x+y', B('1', 'x + y')), misstag: `Att dela med ${B('1', 'xy')} är att multiplicera med xy – svaret blir inte ett bråk.` },
            { varde: alt('2', '2'), misstag: `${B('1', 'x')} + ${B('1', 'y')} är inte ${B('2', 'xy')}; liknämnigt ger ${B('y + x', 'xy')}.` },
            { varde: alt('x+y_xy2', B('x + y', P('(xy)', 2))), misstag: `Att dela med ${B('1', 'xy')} är detsamma som att multiplicera med xy, inte att dela med xy.` },
          ]
        : [
            { varde: alt('x-y', `x ${M} y`), misstag: `${B('1', 'x')} ${M} ${B('1', 'y')} = ${B(`y ${M} x`, 'xy')} – ordningen i täljaren blir omvänd.` },
            { varde: alt('inv_y-x', B('1', `y ${M} x`)), misstag: `Att dela med ${B('1', 'xy')} är att multiplicera med xy – svaret blir inte ett bråk.` },
            { varde: alt('0', '0'), misstag: `${B('1', 'x')} ${M} ${B('1', 'y')} är bara 0 om x = y.` },
          ],
      losning: [
        `Liknämnigt i täljaren: ${B('1', 'x')} ${plus ? '+' : M} ${B('1', 'y')} = ${B(plus ? 'y + x' : `y ${M} x`, 'xy')}`,
        `Att dela med ${B('1', 'xy')} är att multiplicera med xy: ${B(plus ? 'y + x' : `y ${M} x`, 'xy')} · xy = ${ratt.html}`,
      ],
      params: { typ, ids: [] },
    };
  }

  /** Lös ut en variabel ur ett bråkuttryck. */
  function losUt(rng) {
    if (rng.chance(0.5)) {
      const ratt = alt('ab_apb', B('ab', 'a + b'));
      return {
        fraga: `a, b och c är positiva tal och ${B('1', 'a')} + ${B('1', 'b')} = ${B('1', 'c')}. Vilket svarsalternativ är lika med c?`,
        ratt,
        distraktorer: [
          { varde: alt('a+b', 'a + b'), misstag: `${B('1', 'a')} + ${B('1', 'b')} är inte ${B('1', 'a + b')} – gör liknämnigt först.` },
          { varde: alt('apb_ab', B('a + b', 'ab')), misstag: `Det är ${B('1', 'c')} som är lika med ${B('a + b', 'ab')}. c är det inverterade bråket.` },
          { varde: alt('inv_apb', B('1', 'a + b')), misstag: `${B('1', 'a')} + ${B('1', 'b')} är inte ${B('1', 'a + b')}.` },
        ],
        losning: [
          `Liknämnigt: ${B('1', 'a')} + ${B('1', 'b')} = ${B('b + a', 'ab')}, så ${B('1', 'c')} = ${B('a + b', 'ab')}`,
          `Invertera båda sidor: c = ${ratt.html}`,
        ],
        params: { typ: 'losUtC', ids: [] },
      };
    }
    const k = rng.int(2, 6);
    const ratt = alt(`${k}_xm1`, B(k, `x ${M} 1`));
    return {
      fraga: `y ≠ 0, x ≠ 1 och x = ${B(`y + ${k}`, 'y')}. Vilket svarsalternativ är lika med y?`,
      ratt,
      distraktorer: [
        { varde: alt(`${k}_xp1`, B(k, 'x + 1')), misstag: `x = 1 + ${B(k, 'y')}, så ${B(k, 'y')} = x ${M} 1 – ettan ska dras bort, inte läggas till.` },
        { varde: alt(`xm1_${k}`, B(`x ${M} 1`, k)), misstag: `${B(k, 'y')} = x ${M} 1 ger y = ${B(k, `x ${M} 1`)} – invertera, och glöm inte ${k}:an.` },
        { varde: alt(`${k}x`, `${k}x`), misstag: 'y kan inte förkortas bort – y står i nämnaren men inte som faktor i hela täljaren.' },
      ],
      losning: [
        `Dela upp: x = ${B('y', 'y')} + ${B(k, 'y')} = 1 + ${B(k, 'y')}`,
        `${B(k, 'y')} = x ${M} 1, så y = ${ratt.html}`,
      ],
      params: { typ: 'losUtY', k, ids: [] },
    };
  }

  HP.registerTemplate({
    id: 'xyz-brak-variabler',
    delprov: 'XYZ',
    omrade: 'brak',
    titel: 'Bråk med variabler',
    nivaer: [3, 4],
    version: 2,
    generate(rng, niva) {
      const r = niva === 3 ? rng.pick([delaUpp, xAdd, regelBrak])(rng) : rng.pick([dubbelbrak, losUt])(rng);
      // Alla alternativens id följer med till testet, som räknar på dem med egna formler.
      r.params.ids = [r.ratt, ...r.distraktorer.map((d) => d.varde), ...(r.fyllnad || [])].map((o) => o.key);
      return r;
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
