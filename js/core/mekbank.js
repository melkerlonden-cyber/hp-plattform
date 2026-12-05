/*
 * Uppgiftsbank för MEK (meningskomplettering). Allt innehåll är skrivet för
 * plattformen.
 *
 * HP.mekbank.lagg([{ id, typ, svarighet, text, ratt, forklaring, fel, osaker?, not? }])
 *   typ:        'samband' | 'motsats' | 'flera' | 'nyans'
 *   text:       meningen/texten där varje lucka skrivs ___
 *   ratt:       orden som ska in i luckorna, i ordning (array)
 *   forklaring: varför rätt svar är rätt
 *   fel:        [[ord i luckorna (array), varför fel] × 3]
 *   osaker:     markerar formuleringar att kontrollera mot SO
 */
(function (root) {
  'use strict';
  const HP = (root.HP = root.HP || {});

  const TYPER = {
    samband: 'Sambandsord',
    motsats: 'Logiska motsatser',
    flera: 'Flera luckor',
    nyans: 'Ord och nyanser',
  };
  const lista = [];
  const LUCKA = /___/g;

  function lagg(poster) {
    for (const p of poster) {
      lista.push({
        ...p,
        luckor: (p.text.match(LUCKA) || []).length,
        fel: p.fel.map(([ord, forklaring]) => ({ ord, forklaring })),
        osaker: !!p.osaker,
        not: p.not || '',
      });
    }
  }

  function fnv(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0;
    return h.toString(36);
  }
  const hash = (p) => fnv(JSON.stringify([p.text, p.ratt, p.fel.map((f) => f.ord)]));
  const hamta = (id) => lista.find((p) => p.id === id);
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

  /** Alternativets text: ett ord per lucka, åtskilda med " – ". */
  const altText = (ord) => ord.join(' – ');

  /** Meningen som HTML med numrerade luckor, eller ifylld med orden (ifyllda markeras). */
  function textHtml(p, ord = null) {
    let i = 0;
    return esc(p.text).replace(LUCKA, () => {
      const nr = ++i;
      if (ord) return `<strong class="mek-ifylld">${esc(ord[nr - 1])}</strong>`;
      return `<span class="mek-lucka">${p.luckor > 1 ? `(${nr})` : ''}</span>`;
    });
  }

  /** Meningen som ren text med luckor (för blindtest). */
  function textRen(p) {
    let i = 0;
    return p.text.replace(LUCKA, () => (p.luckor > 1 ? `___(${++i})` : '___'));
  }

  HP.mekbank = { TYPER, lista, lagg, hash, hamta, esc, altText, textHtml, textRen };
})(typeof globalThis !== 'undefined' ? globalThis : this);
