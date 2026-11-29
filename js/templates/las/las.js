/*
 * LÄS – svensk läsförståelse. En mall per frågetyp, så att statistiken visar
 * vilka slags frågor man har svårt för. En uppgift är en fråga ur textbanken;
 * texten följer med som lasText. Med opt.fraga (fråge-id) väljs en bestämd
 * fråga – det används av läsläget och av provet, där frågor till samma text
 * kommer i följd.
 */
(function (root) {
  'use strict';
  const HP = root.HP;
  const L = () => HP.lasbank;

  /** Bygger en LÄS-uppgift av en fråga i textbanken. */
  function uppgift(q) {
    const t = L().hamtaText(q.textId);
    const esc = L().esc;
    const stycke = L().stycketFor(t, q.belagg);
    return {
      fraga: esc(q.fraga),
      text: L().textHtml(t),
      alternativ: [{ html: esc(q.ratt), forklaring: null }, ...q.fel.map((f) => ({ html: esc(f.text), forklaring: esc(f.forklaring) }))],
      ratt: 0,
      losning: [
        `${esc(q.forklaring)}`,
        `<span class="belagg">Belägg i texten${stycke ? ` (stycke ${stycke})` : ''}: <q data-belagg>${esc(q.belagg)}</q></span>`,
        `Fel alternativ: ${q.fel.map((f) => `<em>${esc(f.text)}</em> – ${esc(f.forklaring)}`).join(' ')}`,
      ],
      params: { id: q.id, text: t.id },
    };
  }

  for (const typ of Object.keys(HP.lasbank.TYPER)) {
    HP.registerTemplate({
      id: `las-${typ}`,
      delprov: 'LÄS',
      omrade: `las-${typ}`,
      titel: HP.lasbank.TYPER[typ],
      nivaer: [1, 2, 3],
      verbal: true,
      generate(rng, niva, opt = {}) {
        if (opt.fraga) {
          const q = L().hamtaFraga(opt.fraga);
          if (!q || q.typ !== typ) throw new Error(`frågan ${opt.fraga} finns inte för ${typ}`);
          return uppgift(q);
        }
        const alla = L().fragor.filter((q) => q.typ === typ);
        const niv = (q) => L().hamtaText(q.textId).svarighet;
        let kandidater = alla.filter((q) => niv(q) === niva);
        for (let d = 1; !kandidater.length && d <= 2; d++) kandidater = alla.filter((q) => Math.abs(niv(q) - niva) === d);
        return uppgift(rng.pick(kandidater));
      },
    });
  }

  /** Mallen för en fråga (för läsläget och provet). */
  HP.lasMall = (q) => HP.getTemplate(`las-${q.typ}`);
  HP.lasUppgift = uppgift;
})(typeof globalThis !== 'undefined' ? globalThis : this);
