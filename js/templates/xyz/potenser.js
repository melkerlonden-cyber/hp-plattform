/*
 * XYZ – Potenslagar.
 * Nivå 1: räkna ut aᵐ · aⁿ eller aᵐ / aⁿ.
 * Nivå 2: förenkla uttryck med x.
 * Nivå 3: skriv om till samma bas (t.ex. 8ᵃ · 4ᵇ / 2ᶜ som en potens av 2).
 *
 * Version 2 (kalibrerad mot riktiga HP, version 1 behålls för gamla prov):
 * Nivå 3: två–tre begrepp i samma uppgift – negativa exponenter i en summa,
 *         division med negativ exponent (minus minus) och teckenfällan (−a)ᵐ mot a⁻ⁿ.
 * Nivå 4: samma bas med negativa exponenter, störst/minst av potenser när 0 < a < 1
 *         och exponentekvationer som kräver omskrivning till samma bas.
 */
(function (root) {
  'use strict';
  const HP = root.HP;
  const { fmt } = HP;
  const P = fmt.pow;
  const M = fmt.MINUS;

  const xPot = (e) => ({ key: `x:${e}`, html: e === 0 ? '1' : e === 1 ? 'x' : P('x', e) });
  const basPot = (b, e) => ({ key: `pow:${b}:${e}`, html: P(b, e) });

  function numeriskt(rng) {
    const a = rng.pick([2, 2, 3, 5, 10]);
    const maxExp = { 2: 10, 3: 8, 5: 6, 10: 5 }[a];
    if (rng.chance(0.5)) {
      const m = rng.int(1, maxExp - 1);
      const n = rng.int(1, maxExp - m);
      const e = m + n;
      return {
        fraga: `Vad är ${P(a, m)} · ${P(a, n)}?`,
        ratt: a ** e,
        distraktorer: [
          { varde: a ** (m * n), misstag: 'Vid multiplikation med samma bas adderas exponenterna – de multipliceras inte.' },
          { varde: (a * a) ** e, misstag: 'Baserna ska inte multipliceras – basen är fortfarande ' + a + '.' },
          { varde: a * e, misstag: `${P(a, e)} betyder ${a} multiplicerat med sig självt ${e} gånger, inte ${a} · ${e}.` },
        ],
        fyllnad: [a ** (e - 1), a ** (e + 1), a ** (e + 2)],
        losning: [
          'Samma bas: exponenterna adderas, aᵐ · aⁿ = aᵐ⁺ⁿ.',
          `${P(a, m)} · ${P(a, n)} = ${P(a, e)} = ${fmt.num(a ** e)}`,
        ],
        params: { op: 'mul', a, m, n },
      };
    }
    const n = rng.int(1, maxExp - 1);
    const m = rng.int(n, maxExp);
    const e = m - n;
    return {
      fraga: `Vad är ${fmt.fracHtml(P(a, m), P(a, n))}?`,
      ratt: a ** e,
      distraktorer: [
        { varde: a ** (m / n), misstag: 'Vid division med samma bas subtraheras exponenterna – de divideras inte.' },
        { varde: a ** (m + n), misstag: 'Vid division ska exponenterna subtraheras, inte adderas.' },
        { varde: e === 0 ? 0 : a * e, misstag: e === 0 ? 'Allt (utom 0) upphöjt till 0 är 1, inte 0.' : `${P(a, e)} är inte ${a} · ${e}.` },
      ],
      fyllnad: [a ** (e + 1), a ** (e + 2), a ** Math.max(0, e - 1)],
      losning: [
        'Samma bas: exponenterna subtraheras, aᵐ / aⁿ = aᵐ⁻ⁿ.',
        `${P(a, m)} / ${P(a, n)} = ${P(a, e)} = ${fmt.num(a ** e)}`,
      ],
      params: { op: 'div', a, m, n },
    };
  }

  function symboliskt(rng) {
    const typ = rng.pick(['mulDiv', 'potPot', 'negativ']);
    let fraga, e, distr, steg, params;
    if (typ === 'mulDiv') {
      const m = rng.int(2, 7), n = rng.int(2, 7), k = rng.int(1, 6);
      e = m + n - k;
      fraga = `Förenkla ${fmt.fracHtml(`${P('x', m)} · ${P('x', n)}`, P('x', k))}`;
      distr = [
        { varde: xPot(m * n - k), misstag: 'Vid multiplikation adderas exponenterna – de multipliceras inte.' },
        { varde: xPot(m + n + k), misstag: 'Vid division subtraheras exponenterna.' },
        { varde: xPot(Number.isInteger((m + n) / k) ? (m + n) / k : m + n), misstag: (m + n) % k === 0 ? 'Vid division subtraheras exponenterna – de divideras inte.' : 'Du glömde nämnaren.' },
      ];
      steg = [`Täljaren: ${P('x', m)} · ${P('x', n)} = ${P('x', m + n)}`, `Division: ${P('x', `${m + n} ${M} ${k}`)} = ${xPot(e).html}`];
      params = { typ, m, n, k };
    } else if (typ === 'potPot') {
      const m = rng.int(2, 5), n = rng.int(2, 4), k = rng.int(1, 6);
      e = m * n + k;
      fraga = `Förenkla (${P('x', m)})<sup>${n}</sup> · ${P('x', k)}`;
      distr = [
        { varde: xPot(m + n + k), misstag: 'Potens av potens: exponenterna multipliceras, (xᵐ)ⁿ = xᵐⁿ.' },
        { varde: xPot(m * n * k), misstag: 'Vid multiplikation med samma bas adderas exponenterna.' },
        { varde: xPot((m + n) * k), misstag: 'Du blandade ihop reglerna – (xᵐ)ⁿ = xᵐⁿ och xᵃ · xᵇ = xᵃ⁺ᵇ.' },
      ];
      steg = [`Potens av potens: (${P('x', m)})<sup>${n}</sup> = ${P('x', m * n)}`, `${P('x', m * n)} · ${P('x', k)} = ${P('x', e)}`];
      params = { typ, m, n, k };
    } else {
      const m = rng.int(1, 5), n = rng.int(m + 1, 9);
      e = m - n;
      fraga = `Förenkla ${fmt.fracHtml(P('x', m), P('x', n))}`;
      distr = [
        { varde: xPot(n - m), misstag: 'Exponenten i nämnaren ska dras bort från täljarens: m − n, inte n − m.' },
        { varde: xPot(m + n), misstag: 'Vid division subtraheras exponenterna.' },
        { varde: xPot(-(m + n)), misstag: 'Vid division subtraheras exponenterna – de adderas inte.' },
      ];
      steg = [`${P('x', m)} / ${P('x', n)} = ${P('x', `${m} ${M} ${n}`)} = ${P('x', e)}`, `(Det kan också skrivas ${fmt.fracHtml('1', xPot(n - m).html)}.)`];
      params = { typ, m, n };
    }
    return {
      fraga,
      ratt: xPot(e),
      distraktorer: distr,
      fyllnad: [xPot(e + 1), xPot(e - 1), xPot(e + 2), xPot(e - 2)],
      losning: [...steg, `Svar: ${xPot(e).html}`],
      params,
    };
  }

  function sammaBas(rng) {
    const B = rng.pick([2, 2, 3]);
    const a = rng.int(1, 4), b = rng.int(1, 4), c = rng.int(1, 6);
    const e = 3 * a + 2 * b - c;
    const B3 = B ** 3, B2 = B ** 2;
    return {
      fraga: `Skriv ${fmt.fracHtml(`${P(B3, a)} · ${P(B2, b)}`, P(B, c))} som en potens av ${B}.`,
      ratt: basPot(B, e),
      distraktorer: [
        { varde: basPot(B, a + b - c), misstag: `Du glömde att skriva om ${B3} och ${B2} som potenser av ${B} först.` },
        { varde: basPot(B, 3 * a + 2 * b + c), misstag: 'Vid division subtraheras exponenterna.' },
        { varde: basPot(B, a + 3 + b + 2 - c), misstag: `(${P(B, 3)})<sup>${a}</sup> = ${P(B, `3·${a}`)} – exponenterna multipliceras, inte adderas.` },
      ],
      fyllnad: [basPot(B, e + 1), basPot(B, e - 1), basPot(B, e + 2)],
      losning: [
        `Skriv om: ${B3} = ${P(B, 3)} och ${B2} = ${P(B, 2)}.`,
        `${P(B3, a)} = ${P(B, 3 * a)} och ${P(B2, b)} = ${P(B, 2 * b)}`,
        `${P(B, 3 * a)} · ${P(B, 2 * b)} / ${P(B, c)} = ${P(B, `${3 * a} + ${2 * b} ${M} ${c}`)} = ${P(B, e)}`,
      ],
      params: { B, a, b, c },
    };
  }

  // ---------- Version 2, nivå 3: kombinerade begrepp ----------
  const F = HP.Frac;
  const fr = (n, d = 1) => new F(n, d);
  /** bᵉ som exakt bråk (e får vara negativt). */
  const potF = (b, e) => (e >= 0 ? fr(b ** e) : fr(1, b ** -e));

  /** c1 · b⁻¹ + c2 · b⁻² – negativa exponenter och bråkaddition. */
  function negSumma(rng) {
    const b = rng.pick([2, 3, 5]);
    const c1 = rng.int(1, 4);
    const c2 = rng.int(1, b + 2);
    const ratt = fr(c1 * b + c2, b * b);
    return {
      fraga: `Vad är ${c1} · ${P(b, `${M}1`)} + ${c2} · ${P(b, `${M}2`)}?`,
      ratt,
      distraktorer: [
        { varde: fr(-c1 * b - c2 * b * b), misstag: `En negativ exponent gör inte talet negativt: ${P(b, `${M}1`)} = ${fmt.fracHtml('1', b)} och ${P(b, `${M}2`)} = ${fmt.fracHtml('1', P(b, 2))}.` },
        { varde: fr(c1 + c2, b ** 3), misstag: 'Termerna kan inte slås ihop genom att addera exponenterna – det gäller bara vid multiplikation.' },
        { varde: fr(c1 + c2, b), misstag: `${P(b, `${M}2`)} = ${fmt.fracHtml('1', b * b)}, inte ${fmt.fracHtml('1', b)}.` },
      ],
      fyllnad: [fr(c1 * b + c2, b ** 3), fr(c1 + c2, b * b), fr(c1 * b - c2, b * b)],
      losning: [
        `Negativ exponent betyder ett genom: ${P(b, `${M}1`)} = ${fmt.fracHtml('1', b)} och ${P(b, `${M}2`)} = ${fmt.fracHtml('1', b * b)}.`,
        `${c1} · ${fmt.fracHtml('1', b)} + ${c2} · ${fmt.fracHtml('1', b * b)} = ${fmt.fracHtml(c1 * b, b * b)} + ${fmt.fracHtml(c2, b * b)} = ${fmt.fracHtml(c1 * b + c2, b * b)}`,
        `Svar: ${fmt.frac(ratt)}`,
      ],
      params: { typ: 'negSumma', b, c1, c2 },
    };
  }

  /** x⁻ᵐ · xⁿ / x⁻ᵏ – att dividera med en negativ exponent (minus minus). */
  function minusMinus(rng) {
    const m = rng.int(2, 6), n = rng.int(1, 6), k = rng.int(2, 6);
    const e = n - m + k;
    return {
      fraga: `Förenkla ${fmt.fracHtml(`${P('x', `${M}${m}`)} · ${P('x', n)}`, P('x', `${M}${k}`))}`,
      ratt: xPot(e),
      distraktorer: [
        { varde: xPot(n - m - k), misstag: `Att dividera med ${P('x', `${M}${k}`)} är detsamma som att multiplicera med ${P('x', k)}: minus minus blir plus.` },
        { varde: xPot(m + n + k), misstag: 'Minustecknen i exponenterna följer med – de kan inte strykas.' },
        { varde: xPot(-m * n + k), misstag: 'Vid multiplikation med samma bas adderas exponenterna – de multipliceras inte.' },
      ],
      fyllnad: [xPot(e + 1), xPot(e - 1), xPot(-e), xPot(e + 2)],
      losning: [
        `Täljaren: ${P('x', `${M}${m}`)} · ${P('x', n)} = ${P('x', `${M}${m} + ${n}`)} = ${xPot(n - m).html}`,
        `Division: exponenten i nämnaren dras bort, ${n - m < 0 ? `(${M}${m - n})` : n - m} ${M} (${M}${k}) = ${fmt.num(n - m)} + ${k} = ${fmt.num(e)}`,
        `Svar: ${xPot(e).html}`,
      ],
      params: { typ: 'minusMinus', m, n, k },
    };
  }

  /** (−a)ᵐ · a⁻ⁿ – tecknet i (−a)ᵐ mot den negativa exponenten. */
  function teckenFalla(rng) {
    const a = rng.pick([2, 3, 10]);
    const m = a === 10 ? rng.int(2, 3) : rng.int(2, 4);
    const n = a === 10 ? rng.int(1, 4) : rng.int(1, 5);
    const tecken = m % 2 === 0 ? 1 : -1;
    const ratt = potF(a, m - n).mul(tecken);
    return {
      fraga: `Vad är ${P(`(${M}${a})`, m)} · ${P(a, `${M}${n}`)}?`,
      ratt,
      distraktorer: [
        { varde: ratt.neg(), misstag: m % 2 === 0 ? `(${M}${a})<sup>${m}</sup> är positivt eftersom exponenten ${m} är jämn.` : `(${M}${a})<sup>${m}</sup> är negativt eftersom exponenten ${m} är udda.` },
        { varde: potF(a, m + n).mul(tecken), misstag: `${P(a, `${M}${n}`)} = ${fmt.fracHtml('1', P(a, n))}, så exponenten ska minska med ${n}, inte öka.` },
        { varde: potF(a, -m * n).mul(tecken), misstag: 'Vid multiplikation med samma bas adderas exponenterna – de multipliceras inte.' },
      ],
      fyllnad: [potF(a, m - n + 1).mul(tecken), potF(a, m - n - 1).mul(tecken), potF(a, n - m).mul(tecken)],
      losning: [
        `(${M}${a})<sup>${m}</sup> = ${tecken > 0 ? '' : M}${P(a, m)}: ${m % 2 === 0 ? 'jämn exponent ger positivt tecken' : 'udda exponent ger negativt tecken'}.`,
        `${P(a, `${M}${n}`)} = ${fmt.fracHtml('1', P(a, n))}, så produkten är ${tecken > 0 ? '' : M}${P(a, `${m} ${M} ${n}`)} = ${tecken > 0 ? '' : M}${P(a, m - n)}.`,
        `Svar: ${fmt.frac(ratt)}`,
      ],
      params: { typ: 'teckenFalla', a, m, n },
    };
  }

  // ---------- Version 2, nivå 4: svåra HP-uppgifter ----------
  /** (B²)⁻ᵃ · (B³)ᵇ / B⁻ᶜ som en potens av B. */
  function sammaBasNeg(rng) {
    const B = rng.pick([2, 3]);
    const a = rng.int(1, 4), b = rng.int(1, 3), c = rng.int(1, 5);
    const e = -2 * a + 3 * b + c;
    return {
      fraga: `Skriv ${fmt.fracHtml(`${P(B * B, `${M}${a}`)} · ${P(B ** 3, b)}`, P(B, `${M}${c}`))} som en potens av ${B}.`,
      ratt: basPot(B, e),
      distraktorer: [
        { varde: basPot(B, -2 * a + 3 * b - c), misstag: `Att dividera med ${P(B, `${M}${c}`)} ger + ${c} i exponenten (minus minus blir plus).` },
        { varde: basPot(B, -a + b + c), misstag: `Skriv först om ${B * B} = ${P(B, 2)} och ${B ** 3} = ${P(B, 3)} – exponenterna multipliceras sedan.` },
        { varde: basPot(B, 2 * a + 3 * b + c), misstag: `Minustecknet i ${P(B * B, `${M}${a}`)} följer med: (${P(B, 2)})<sup>${M}${a}</sup> = ${P(B, `${M}${2 * a}`)}.` },
      ],
      fyllnad: [basPot(B, e + 1), basPot(B, e - 1), basPot(B, -e)],
      losning: [
        `Skriv om till basen ${B}: ${P(B * B, `${M}${a}`)} = ${P(B, `${M}${2 * a}`)} och ${P(B ** 3, b)} = ${P(B, 3 * b)}.`,
        `Exponenten: ${M}${2 * a} + ${3 * b} ${M} (${M}${c}) = ${M}${2 * a} + ${3 * b} + ${c} = ${fmt.num(e)}`,
        `Svar: ${P(B, e)}`,
      ],
      params: { typ: 'sammaBasNeg', B, a, b, c },
    };
  }

  // Uttryck i a, ordnade efter storlek för alla 0 < a < 1 (minst först).
  const UTTRYCK01 = [
    { id: 'negInv', html: `${M}${P('a', `${M}1`)}`, f: (a) => -1 / a, om: `${M}${P('a', `${M}1`)} = ${M}${fmt.fracHtml('1', 'a')} är negativt.` },
    { id: 'kub', html: P('a', 3), f: (a) => a ** 3, om: `För 0 < a < 1 blir en högre potens mindre: ${P('a', 3)} < ${P('a', 2)} < a.` },
    { id: 'kvadrat', html: P('a', 2), f: (a) => a ** 2, om: `För 0 < a < 1 är ${P('a', 2)} mindre än a – att kvadrera ett tal mellan 0 och 1 gör det mindre.` },
    { id: 'a', html: 'a', f: (a) => a, om: 'a ligger mellan 0 och 1.' },
    { id: 'rot', html: '√a', f: (a) => Math.sqrt(a), om: '√a är större än a när 0 < a < 1, men mindre än 1.' },
    { id: 'inv', html: P('a', `${M}1`), f: (a) => 1 / a, om: `${P('a', `${M}1`)} = ${fmt.fracHtml('1', 'a')} är större än 1 när 0 < a < 1.` },
    { id: 'inv2', html: P('a', `${M}2`), f: (a) => 1 / (a * a), om: `${P('a', `${M}2`)} = (${P('a', `${M}1`)})<sup>2</sup>, och ${P('a', `${M}1`)} > 1, så ${P('a', `${M}2`)} är större än ${P('a', `${M}1`)}.` },
  ];
  // Värdena för a = 1/4 (exakta) i lösningen.
  const VID_KVART = { negInv: '−4', kub: fmt.fracHtml('1', '64'), kvadrat: fmt.fracHtml('1', '16'), a: fmt.fracHtml('1', '4'), rot: fmt.fracHtml('1', '2'), inv: '4', inv2: '16' };

  /** 0 < a < 1: vilket uttryck är störst (eller minst)? */
  function ordning01(rng) {
    const storst = rng.chance(0.5);
    let val;
    for (;;) {
      val = rng.shuffle(UTTRYCK01.slice()).slice(0, 4);
      const ids = val.map((u) => u.id);
      // En fälla måste finnas: både en negativ exponent och en kvadrat/kub/rot.
      if (ids.some((i) => i === 'inv' || i === 'inv2' || i === 'negInv') && ids.some((i) => i === 'kvadrat' || i === 'kub' || i === 'rot')) break;
    }
    const ordnade = UTTRYCK01.filter((u) => val.includes(u));
    const ratt = storst ? ordnade[ordnade.length - 1] : ordnade[0];
    const opt = (u) => ({ key: `u:${u.id}`, html: u.html });
    return {
      fraga: `0 < a < 1. Vilket av följande uttryck har ${storst ? 'störst' : 'minst'} värde?`,
      ratt: opt(ratt),
      distraktorer: val.filter((u) => u !== ratt).map((u) => ({ varde: opt(u), misstag: u.om })),
      losning: [
        'Testa med ett enkelt tal mellan 0 och 1, t.ex. a = ¼:',
        ordnade.map((u) => `${u.html} = ${VID_KVART[u.id]}`).join(', '),
        `${storst ? 'Störst' : 'Minst'} är ${ratt.html}. Det gäller för alla a mellan 0 och 1, eftersom ordningen ${UTTRYCK01.map((u) => u.html).join(' < ')} inte beror på vilket a man väljer.`,
      ],
      params: { typ: 'ordning01', storst, val: val.map((u) => u.id) },
    };
  }

  /** Aˣ · B⁻ᑫ = Cˢ där A = B^α och C = B^γ: skriv om till samma bas och lös ut x. */
  function exponentEkv(rng) {
    const B = rng.pick([2, 3]);
    for (;;) {
      const alfa = rng.pick([2, 3]);
      const gamma = rng.pick([2, 3]);
      const x = rng.int(1, 5);
      const q = rng.int(1, 4);
      const hl = alfa * x - q;
      if (hl < 2 * gamma || hl % gamma !== 0) continue;
      const s = hl / gamma;
      const A = B ** alfa, C = B ** gamma;
      return {
        fraga: `${P(A, 'x')} · ${P(B, `${M}${q}`)} = ${P(C, s)}. Vilket värde har x?`,
        ratt: x,
        distraktorer: [
          { varde: new F(gamma * s - q, alfa), misstag: `${P(B, `${M}${q}`)} ger ${M}${q} i exponenten, så ${q} ska läggas till på andra sidan, inte dras bort.` },
          { varde: s + q, misstag: `Skriv först om ${A} och ${C} som potenser av ${B} – exponenterna kan inte jämföras när baserna är olika.` },
          { varde: new F(gamma * s, alfa), misstag: `Glöm inte faktorn ${P(B, `${M}${q}`)}: den ändrar exponenten med ${M}${q}.` },
        ],
        fyllnad: [x + 1, x - 1, x + 2, 2 * x],
        losning: [
          `Skriv om till basen ${B}: ${P(A, 'x')} = ${P(B, `${alfa}x`)} och ${P(C, s)} = ${P(B, gamma * s)}.`,
          `Samma bas, så exponenterna är lika: ${alfa}x ${M} ${q} = ${gamma * s}`,
          `${alfa}x = ${gamma * s + q}, x = ${x}`,
        ],
        params: { typ: 'exponentEkv', B, alfa, gamma, q, s },
      };
    }
  }

  HP.registerTemplate({
    id: 'xyz-potenser',
    delprov: 'XYZ',
    omrade: 'potenser',
    titel: 'Potenslagar',
    nivaer: [1, 2, 3, 4],
    version: 2,
    generate(rng, niva, { version = 1 } = {}) {
      if (niva === 1) return numeriskt(rng);
      if (niva === 2) return symboliskt(rng);
      if (version < 2) return sammaBas(rng);
      if (niva === 3) return rng.pick([negSumma, minusMinus, teckenFalla, sammaBas])(rng);
      return rng.pick([sammaBasNeg, ordning01, exponentEkv])(rng);
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
