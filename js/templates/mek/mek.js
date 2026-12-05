/*
 * MEK – meningskomplettering. En mall per uppgiftstyp (sambandsord, motsatser,
 * flera luckor, nyanser). En uppgift är en post ur HP.mekbank med fyra
 * alternativ i blandad ordning.
 */
(function (root) {
  'use strict';
  const HP = root.HP;
  const M = () => HP.mekbank;

  /** Bygger en MEK-uppgift av en post i banken. */
  function uppgift(p) {
    const esc = M().esc;
    return {
      fraga: `<p class="mek-text">${M().textHtml(p)}</p>`,
      alternativ: [{ html: esc(M().altText(p.ratt)), forklaring: null }, ...p.fel.map((f) => ({ html: esc(M().altText(f.ord)), forklaring: esc(f.forklaring) }))],
      ratt: 0,
      losning: [
        `<span class="mek-ifylld-text">${M().textHtml(p, p.ratt)}</span>`,
        esc(p.forklaring),
        `Fel alternativ: ${p.fel.map((f) => `<em>${esc(M().altText(f.ord))}</em> – ${esc(f.forklaring)}`).join(' ')}`,
      ],
      params: { id: p.id },
    };
  }

  for (const typ of Object.keys(HP.mekbank.TYPER)) {
    HP.registerTemplate({
      id: `mek-${typ}`,
      delprov: 'MEK',
      omrade: `mek-${typ}`,
      titel: HP.mekbank.TYPER[typ],
      nivaer: [1, 2, 3],
      verbal: true,
      generate(rng, niva) {
        const alla = M().lista.filter((p) => p.typ === typ);
        let kandidater = alla.filter((p) => p.svarighet === niva);
        for (let d = 1; !kandidater.length && d <= 2; d++) kandidater = alla.filter((p) => Math.abs(p.svarighet - niva) === d);
        return uppgift(rng.pick(kandidater));
      },
    });
  }

  HP.mekUppgift = uppgift;
})(typeof globalThis !== 'undefined' ? globalThis : this);
