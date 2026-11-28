/*
 * ORD – ordförståelse. En mall per typ av ord (för statistik per område).
 * Uppgiften väljer ett ord ur ordbanken med rätt svårighet och visar dess fem
 * fasta alternativ i blandad ordning.
 */
(function (root) {
  'use strict';
  const HP = root.HP;
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

  const TYPER = [
    { typ: 'framande', omrade: 'ord-framande', titel: 'Främmande ord' },
    { typ: 'svenska', omrade: 'ord-svenska', titel: 'Ovanliga svenska ord' },
    { typ: 'fack', omrade: 'ord-fack', titel: 'Fackord' },
    { typ: 'uttryck', omrade: 'ord-uttryck', titel: 'Fasta uttryck' },
  ];

  /** Bygger en ORD-uppgift av en post i ordbanken. */
  function uppgift(p) {
    return {
      fraga: `<span class="ord-fraga">${esc(p.ord)}</span>`,
      alternativ: [{ html: esc(p.ratt), forklaring: null }, ...p.distraktorer.map((d) => ({ html: esc(d.text), forklaring: esc(d.forklaring) }))],
      ratt: 0,
      losning: [
        `<strong>${esc(p.ord)}</strong> (${p.ordklassNamn}): ${esc(p.betydelse)}.`,
        `Exempel: <em>${esc(p.exempel)}</em>`,
        `Fel alternativ: ${p.distraktorer.map((d) => `<em>${esc(d.text)}</em> – ${esc(d.forklaring)}`).join('; ')}.`,
      ],
      params: { id: p.id },
    };
  }

  for (const t of TYPER) {
    HP.registerTemplate({
      id: `ord-${t.typ}`,
      delprov: 'ORD',
      omrade: t.omrade,
      titel: t.titel,
      nivaer: [1, 2, 3],
      verbal: true,
      bank: () => HP.ordbank.lista.filter((p) => p.typ === t.typ),
      generate(rng, niva) {
        const alla = HP.ordbank.lista.filter((p) => p.typ === t.typ);
        // Närmaste svårighet om nivån saknas för typen
        let kandidater = alla.filter((p) => p.svarighet === niva);
        for (let d = 1; !kandidater.length && d <= 2; d++) kandidater = alla.filter((p) => Math.abs(p.svarighet - niva) === d);
        return uppgift(rng.pick(kandidater));
      },
    });
  }

  HP.ordUppgift = uppgift;
})(typeof globalThis !== 'undefined' ? globalThis : this);
