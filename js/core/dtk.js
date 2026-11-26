/*
 * Gemensamt stöd för DTK-mallar (diagram, tabeller och kartor).
 *
 * En DTK-mall har en datagenerator och en lista med frågor om samma data:
 *   HP.dtk.mall({ id, omrade, titel, data(rng) → { diagram, ... }, fragor: [{ niva, gen(ctx, rng) }] })
 *
 * Datan skapas först ur slumpgeneratorn, så samma seed ger alltid samma
 * diagram. Med opt.fraga väljs en bestämd fråga – så kan flera uppgifter i ett
 * prov dela samma diagram (samma mall + seed, olika fråga).
 */
(function (root) {
  'use strict';
  const HP = (root.HP = root.HP || {});

  /** Svarsalternativ som är en kategori (t.ex. en kommun eller ett år). */
  const kat = (namn) => ({ key: `kat:${namn}`, html: HP.fmt ? String(namn) : String(namn) });

  function mall({ id, omrade, titel, data, fragor }) {
    const nivaer = [...new Set(fragor.map((f) => f.niva))].sort();
    return HP.registerTemplate({
      id,
      delprov: 'DTK',
      omrade,
      titel,
      nivaer,
      fragor: fragor.map((f) => f.niva),
      generate(rng, niva, opt = {}) {
        const ctx = data(rng);
        let idx = opt.fraga;
        if (idx == null) {
          const passande = fragor.map((f, i) => i).filter((i) => fragor[i].niva === niva);
          idx = rng.pick(passande.length ? passande : fragor.map((f, i) => i));
        }
        const q = fragor[idx].gen(ctx, rng);
        return { ...q, diagram: ctx.diagram, grupp: idx, params: { ...q.params, diagram: ctx.diagram, fraga: idx } };
      },
    });
  }

  /** Avrundar till heltal (för "ungefär"-frågor). */
  const avrunda = (x, dec = 0) => Math.round(x * 10 ** dec) / 10 ** dec;

  HP.dtk = { mall, kat, avrunda };
})(typeof globalThis !== 'undefined' ? globalThis : this);
