/*
 * Ordbank för ORD. Allt innehåll är skrivet för den här plattformen.
 *
 * HP.ordbank.lagg([...]) tar poster på formen
 *   [ord, ordklass, typ, svårighet, rätt alternativ, betydelse, exempelmening,
 *    [[distraktor, förklaring] × 4], tillval?]
 * typ: 'framande' | 'svenska' | 'fack' | 'uttryck'
 * tillval: { osaker: true, not: '…' } – markerar ord att kontrollera mot SO.
 *
 * Distraktorerna är skrivna för hand: liknande stavning eller ljud, samma
 * ämnesområde men annan betydelse, eller delvis rätt betydelse – aldrig en
 * synonym till rätt svar. Varje förklaring säger vad alternativet betyder
 * eller varför det inte passar.
 */
(function (root) {
  'use strict';
  const HP = (root.HP = root.HP || {});

  const ORDKLASS = { subst: 'substantiv', verb: 'verb', adj: 'adjektiv', adv: 'adverb', uttr: 'uttryck' };
  const lista = [];

  function lagg(poster) {
    for (const p of poster) {
      const [ord, ordklass, typ, svarighet, ratt, betydelse, exempel, distraktorer, tillval = {}] = p;
      lista.push({
        id: ord,
        ord,
        ordklass,
        ordklassNamn: ORDKLASS[ordklass] || ordklass,
        typ,
        svarighet,
        ratt,
        betydelse,
        exempel,
        distraktorer: distraktorer.map(([text, forklaring]) => ({ text, forklaring })),
        osaker: !!tillval.osaker,
        not: tillval.not || '',
      });
    }
  }

  /** Enkel, stabil hash av en post (för att se om den ändrats efter blindtestet). */
  function hash(post) {
    const s = JSON.stringify([post.ord, post.ratt, post.distraktorer.map((d) => d.text)]);
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0;
    return h.toString(36);
  }

  HP.ordbank = { lista, lagg, hash, ORDKLASS, hamta: (id) => lista.find((p) => p.id === id) };
})(typeof globalThis !== 'undefined' ? globalThis : this);
