/*
 * XYZ – Välj rätt graf (kalibrerad mot riktiga HP): svarsalternativen är grafer.
 * Nivå 3: parallell linje genom en punkt, och g(x) = a · f(x) för en linjär f.
 * Nivå 4: vinkelrät linje genom en punkt på x-axeln, och en ekvation på formen
 *         ay + bx = c som först måste skrivas om.
 *
 * Alternativens nyckel är linje:<k>|<m>. Testet räknar fram rätt k och m själv.
 */
(function (root) {
  'use strict';
  const HP = root.HP;
  const { fmt, Frac } = HP;
  const M = fmt.MINUS;
  const RUTA = { xmin: -5, xmax: 5, ymin: -5, ymax: 5 };
  const LUTNINGAR = [new Frac(1, 2), new Frac(1), new Frac(2), new Frac(3), new Frac(1, 3)].flatMap((k) => [k, k.neg()]);

  const F = (x) => Frac.from(x);
  const synlig = (m) => Math.abs(m.toNumber()) <= 4;

  /** Graf för linjen y = kx + m som svarsalternativ, eller null om den inte syns i rutan. */
  function graf(k, m) {
    k = F(k);
    m = F(m);
    if (!synlig(m)) return null;
    const svg = HP.figur.svg({ typ: 'koordinatsystem', ...RUTA, mini: true, steg: 2, linjer: [{ p1: [0, m.toNumber()], p2: [1, m.add(k).toNumber()] }] });
    return { key: `linje:${k}|${m}`, html: svg };
  }

  const ekv = (k, m) => fmt.linje(k, m);
  const beskriv = (k, m) => `${ekv(k, m)}: lutningen ${fmt.frac(k)} och skärning med y-axeln i ${fmt.frac(m)}`;

  /** Plocka bort alternativ som inte syns i rutan. */
  const synliga = (lista) => lista.filter((d) => d.varde);

  function parallell(rng) {
    const k = rng.pick(LUTNINGAR);
    const m = F(rng.int(-3, 3));
    let b;
    do b = F(rng.int(-4, 4));
    while (b.equals(m));
    const ratt = graf(k, b);
    return {
      fraga: `Linjen L har ekvationen ${ekv(k, m)}. Vilken graf visar en linje som är parallell med L och går genom punkten (0, ${fmt.frac(b)})?`,
      ratt,
      distraktorer: synliga([
        { varde: graf(k.neg(), b), misstag: 'Parallella linjer har samma lutning – inte motsatt.' },
        { varde: graf(k, m), misstag: `Det är L själv. Den sökta linjen ska gå genom (0, ${fmt.frac(b)}).` },
        { varde: graf(k.inv().neg(), b), misstag: 'Den linjen är vinkelrät mot L. Parallella linjer har samma lutning.' },
      ]),
      fyllnad: [graf(k, b.add(1)), graf(k, b.sub(1)), graf(k.neg(), m)].filter(Boolean),
      losning: [
        `Parallell med L betyder samma lutning: k = ${fmt.frac(k)}.`,
        `Genom (0, ${fmt.frac(b)}) betyder att linjen skär y-axeln där: m = ${fmt.frac(b)}.`,
        `Rätt graf är ${beskriv(k, b)}.`,
      ],
      params: { typ: 'parallell', k: [k.n, k.d], m: [m.n, m.d], b: [b.n, b.d] },
    };
  }

  function skalad(rng) {
    for (;;) {
      const k = F(rng.pick([1, -1, 2, -2]));
      const m = F(rng.pick([-4, -2, 2, 4]));
      const a = rng.pick([F(2), F(-1), new Frac(1, 2), new Frac(-1, 2)]);
      const gk = k.mul(a), gm = m.mul(a);
      if (!synlig(gm)) continue;
      return {
        fraga: `f(x) = ${ekv(k, m).replace('y = ', '')}<br>g(x) = ${fmt.frac(a)} · f(x)<br>Vilken graf visar funktionen g?`,
        ratt: graf(gk, gm),
        distraktorer: synliga([
          { varde: graf(gk, m), misstag: `Hela f(x) multipliceras med ${fmt.frac(a)} – även konstanttermen.` },
          { varde: graf(k, gm), misstag: `Lutningen multipliceras också med ${fmt.frac(a)}.` },
          { varde: graf(gk.neg(), gm.neg()), misstag: 'Tecknet blev fel – kontrollera vad som händer med minustecknen.' },
        ]),
        fyllnad: [graf(gk, gm.neg()), graf(k, m), graf(gk.neg(), gm)].filter(Boolean),
        losning: [
          `g(x) = ${fmt.frac(a)} · (${ekv(k, m).replace('y = ', '')}) = ${ekv(gk, gm).replace('y = ', '')}`,
          `Rätt graf är ${beskriv(gk, gm)}.`,
        ],
        params: { typ: 'skalad', k: [k.n, k.d], m: [m.n, m.d], a: [a.n, a.d] },
      };
    }
  }

  function vinkelrat(rng) {
    for (;;) {
      const k = rng.pick(LUTNINGAR);
      const m = F(rng.int(-3, 3));
      const c = rng.pick([-3, -2, -1, 1, 2, 3]);
      const vk = k.inv().neg();
      const vm = vk.mul(-c); // y = vk·(x − c)
      if (!synlig(vm) || !vm.isInteger()) continue;
      return {
        fraga: `Linjen L har ekvationen ${ekv(k, m)}. Vilken graf visar en linje som är vinkelrät mot L och skär x-axeln i punkten (${fmt.num(c)}, 0)?`,
        ratt: graf(vk, vm),
        distraktorer: synliga([
          { varde: graf(k, k.mul(-c)), misstag: 'Den linjen är parallell med L. Vinkelräta linjer har lutningar vars produkt är −1.' },
          { varde: graf(k.inv(), k.inv().mul(-c)), misstag: `Den vinkelräta lutningen är ${M}1/k – minustecknet behövs.` },
          { varde: graf(vk, F(c)), misstag: `Linjen ska skära x-axeln i (${fmt.num(c)}, 0), inte y-axeln.` },
        ]),
        fyllnad: [graf(vk, vm.add(1)), graf(vk, vm.sub(1)), graf(vk.neg(), vm)].filter(Boolean),
        losning: [
          `Vinkelrät mot L: lutningarnas produkt är ${M}1, så k = ${M}1 / ${fmt.frac(k)} = ${fmt.frac(vk)}.`,
          `Genom (${fmt.num(c)}, 0): 0 = ${fmt.frac(vk)} · ${fmt.paren(c)} + m, så m = ${fmt.frac(vm)}.`,
          `Rätt graf är ${beskriv(vk, vm)}.`,
        ],
        params: { typ: 'vinkelrat', k: [k.n, k.d], c },
      };
    }
  }

  function omskriven(rng) {
    for (;;) {
      const a = rng.pick([2, 3]);
      const k = rng.pick(LUTNINGAR);
      const m = F(rng.int(-3, 3));
      const b = k.mul(-a); // ay + bx = c  ⇔  y = (−b/a)x + c/a
      if (!b.isInteger()) continue;
      const c = m.mul(a);
      const vl = `${a}y ${b.n < 0 ? M : '+'} ${Math.abs(b.n) === 1 ? '' : Math.abs(b.n)}x`;
      return {
        fraga: `Vilken graf visar linjen ${vl} = ${fmt.frac(c)}?`,
        ratt: graf(k, m),
        distraktorer: synliga([
          { varde: graf(k.neg(), m), misstag: `När ${fmt.frac(b.n < 0 ? b.neg() : b)}x flyttas över till högerledet byter den tecken.` },
          { varde: graf(b.neg(), m), misstag: `Hela högerledet ska delas med ${a} – även x-termen.` },
          { varde: graf(k, c), misstag: `Konstanten ska också delas med ${a}.` },
        ]),
        fyllnad: [graf(k, m.neg()), graf(k, m.add(1)), graf(k.neg(), m.neg())].filter(Boolean),
        losning: [
          `Lös ut y: ${a}y = ${fmt.linje(b.neg(), c).replace('y = ', '')}`,
          `Dela med ${a}: ${ekv(k, m)}`,
          `Rätt graf är ${beskriv(k, m)}.`,
        ],
        params: { typ: 'omskriven', a, b: b.n, c: c.n },
      };
    }
  }

  HP.registerTemplate({
    id: 'xyz-valj-graf',
    delprov: 'XYZ',
    omrade: 'funktioner',
    titel: 'Välj rätt graf',
    nivaer: [3, 4],
    version: 2,
    generate(rng, niva) {
      return niva === 3 ? rng.pick([parallell, skalad])(rng) : rng.pick([vinkelrat, omskriven])(rng);
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
