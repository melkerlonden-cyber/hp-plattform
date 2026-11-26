/*
 * XYZ – Avläs en linjes graf i ett koordinatsystem (figur).
 * Nivå 1: avläs f(a). Nivå 2: bestäm lutningen. Nivå 3: bestäm linjens ekvation.
 */
(function (root) {
  'use strict';
  const HP = root.HP;
  const { fmt, Frac } = HP;
  const n = fmt.num;
  const RUTA = { xmin: -2, xmax: 7, ymin: -3, ymax: 8 };
  const inne = (x, y) => x >= RUTA.xmin && x <= RUTA.xmax && y >= RUTA.ymin && y <= RUTA.ymax;
  const linjeVal = (k, m) => {
    const kf = Frac.from(k), mf = Frac.from(m);
    return { key: `linje:${kf}:${mf}`, html: fmt.linje(kf, mf) };
  };

  /** Slumpar en linje med k = dy/dx som går genom minst två synliga gitterpunkter. */
  function slumpaLinje(rng, heltalK) {
    for (;;) {
      const dx = heltalK ? 1 : rng.int(1, 3);
      const dy = rng.intNonZero(-3, 3);
      const k = new Frac(dy, dx);
      if (!heltalK && k.isInteger()) continue;
      const m = rng.int(-2, 6);
      const p1 = [0, m];
      const p2 = [dx * (dy < 0 ? 2 : 1), m + dy * (dy < 0 ? 2 : 1)];
      if (!inne(...p1) || !inne(...p2)) continue;
      return { k, m, p1, p2 };
    }
  }

  /** "Δy/Δx = k", utan att upprepa bråket om det redan är förkortat. */
  function kText(l) {
    const dy = l.p2[1] - l.p1[1], dx = l.p2[0] - l.p1[0];
    const raw = fmt.fracHtml(n(dy), n(dx));
    return new Frac(dy, dx).d === dx && dy > 0 ? raw : `${raw} = ${fmt.frac(l.k)}`;
  }

  function figur(l) {
    return { typ: 'koordinatsystem', ...RUTA, linjer: [{ p1: l.p1, p2: l.p2, namn: 'f' }], punkter: [l.p1, l.p2] };
  }

  function avlasa(rng) {
    let l, a, fa;
    do {
      l = slumpaLinje(rng, true);
      a = rng.int(1, 6);
      fa = l.k.n * a + l.m;
    } while (!inne(a, fa) || a === fa);
    return {
      fraga: 'Figuren visar grafen till den linjära funktionen f. Vad är f(' + n(a) + ')?',
      figur: figur(l),
      ratt: fa,
      distraktorer: [
        { varde: l.m, misstag: 'Det är där linjen skär y-axeln, alltså f(0).' },
        { varde: fa + l.k.n, misstag: `Du läste av vid x = ${a + 1} i stället.` },
        { varde: fa - l.k.n, misstag: `Du läste av vid x = ${a - 1} i stället.` },
      ],
      losning: [
        `Linjen skär y-axeln i ${n(l.m)} och lutar ${n(l.k.n)} rutor i y-led per ruta i x-led, så f(x) = ${fmt.linear(l.k.n, 'x', l.m)}.`,
        `f(${n(a)}) = ${n(l.k.n)} · ${n(a)}${fmt.signed(l.m)} = ${n(fa)}`,
      ],
      params: { typ: 'avlasa', p1: l.p1, p2: l.p2, a },
    };
  }

  function lutning(rng) {
    const l = slumpaLinje(rng, rng.chance(0.3));
    return {
      fraga: 'Figuren visar grafen till den linjära funktionen f. Vilken lutning (k-värde) har linjen?',
      figur: figur(l),
      ratt: l.k,
      distraktorer: [
        { varde: () => l.k.inv(), misstag: 'Lutningen är förändringen i y delat med förändringen i x – inte tvärtom.' },
        { varde: () => l.k.neg(), misstag: 'Fel tecken – en linje som lutar uppåt åt höger har positiv lutning.' },
        { varde: l.m, misstag: 'Det är m-värdet (där linjen skär y-axeln).' },
      ],
      losning: [
        `Gå från punkten (${l.p1.join(', ')}) till (${l.p2.join(', ')}).`,
        `Δx = ${n(l.p2[0] - l.p1[0])} och Δy = ${n(l.p2[1] - l.p1[1])}, så k = ${kText(l)}`,
      ],
      params: { typ: 'lutning', p1: l.p1, p2: l.p2 },
    };
  }

  function ekvation(rng) {
    const l = slumpaLinje(rng, rng.chance(0.5));
    return {
      fraga: 'Figuren visar en rät linje. Vilken är linjens ekvation?',
      figur: figur(l),
      ratt: linjeVal(l.k, l.m),
      distraktorer: [
        { varde: linjeVal(l.k.neg(), l.m), misstag: 'Fel tecken på lutningen.' },
        { varde: linjeVal(l.k.inv(), l.m), misstag: 'Lutningen är Δy / Δx, inte Δx / Δy.' },
        { varde: linjeVal(l.k, -l.m), misstag: 'Fel tecken på m-värdet.' },
        { varde: linjeVal(l.m, l.k), misstag: 'Du blandade ihop k och m.' },
      ],
      fyllnad: [linjeVal(l.k, l.m + 1), linjeVal(l.k, l.m - 1), linjeVal(l.k.add(1), l.m)],
      losning: [
        `m-värdet: linjen skär y-axeln i y = ${n(l.m)}.`,
        `Lutningen: från (${l.p1.join(', ')}) till (${l.p2.join(', ')}) är k = ${kText(l)}`,
        `Svar: ${fmt.linje(l.k, l.m)}`,
      ],
      params: { typ: 'ekvation', p1: l.p1, p2: l.p2 },
    };
  }

  HP.registerTemplate({
    id: 'xyz-funktion-graf',
    delprov: 'XYZ',
    omrade: 'funktioner',
    titel: 'Avläsa grafer',
    nivaer: [1, 2, 3],
    generate(rng, niva) {
      if (niva === 1) return avlasa(rng);
      if (niva === 2) return lutning(rng);
      return ekvation(rng);
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
