/*
 * Textbank för LÄS (svensk läsförståelse). Alla texter är skrivna för
 * plattformen.
 *
 * HP.lasbank.lagg({ id, titel, amne, svarighet, stycken: [...], fragor: [...], fiktiv? })
 * fiktiv:   text som visas under texten när den bygger på en påhittad studie,
 *           t.ex. "Undersökningen i texten är påhittad."
 * Fråga: { typ, fraga, ratt, forklaring, belagg, fel: [[alternativ, varför fel] × 3] }
 *   typ:      'huvudbudskap' | 'detalj' | 'slutsats' | 'syfte' | 'ord'
 *   belagg:   ett ordagrant citat ur texten som visar var svaret finns
 *   forklaring: varför rätt svar är rätt
 * Frågornas id blir "<text-id>-<nr>".
 */
(function (root) {
  'use strict';
  const HP = (root.HP = root.HP || {});

  /**
   * Skapar en textbank. Används för LÄS (svenska texter) och ELF (engelska texter
   * med svenska förklaringar). opt.typer: frågetyperna, opt.luckor: om texten får
   * innehålla numrerade luckor [1], [2] … (lucktext i ELF).
   */
  function skapaTextbank(opt) {
    const TYPER = opt.typer;
    const texter = [];
    const fragor = [];

    const ord = (s) => s.split(/\s+/).filter((w) => /[\p{L}\d]/u.test(w)).length;

    function lagg(text) {
      const t = { ...text, ordlista: text.ordlista || [], antalOrd: text.stycken.reduce((n, s) => n + ord(s), 0) };
      t.fragor = text.fragor.map((f, i) => ({
        ...f,
        id: `${text.id}-${i + 1}`,
        textId: text.id,
        nr: i + 1,
        fel: f.fel.map(([alt, varfor]) => ({ text: alt, forklaring: varfor })),
      }));
      texter.push(t);
      fragor.push(...t.fragor);
    }

    function fnv(s) {
      let h = 2166136261;
      for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0;
      return h.toString(36);
    }

    /** Hash av en fråga inklusive hela texten – ändras texten måste frågan blindtestas igen. */
    function hash(f) {
      const t = hamtaText(f.textId);
      return fnv(JSON.stringify([t.stycken, f.fraga, f.ratt, f.fel.map((x) => x.text)]));
    }

    const hamtaText = (id) => texter.find((t) => t.id === id);
    const hamtaFraga = (id) => fragor.find((f) => f.id === id);

    const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
    /** Numrerade luckor [1] visas som en lucka med nummer. */
    const luckor = (html) => (opt.luckor ? html.replace(/\[(\d)\]/g, '<span class="mek-lucka">($1)</span>') : html);

    /** Texten som HTML. Stycken numreras så att förklaringar kan hänvisa till dem. */
    function textHtml(t) {
      // fiktiv: texten bygger på en påhittad studie eller händelse – märks med en rad under texten.
      const fiktiv = t.fiktiv ? `<p class="las-fiktiv">${esc(t.fiktiv)}</p>` : '';
      return `<h3 class="las-titel">${esc(t.titel)}</h3>${t.stycken.map((s, i) => `<p data-stycke="${i + 1}">${luckor(esc(s))}</p>`).join('')}${fiktiv}`;
    }

    /** Vilket stycke ett citat står i (1-baserat), eller 0. */
    function stycketFor(t, citat) {
      return t.stycken.findIndex((s) => s.includes(citat)) + 1;
    }

    return { delprov: opt.delprov, prefix: opt.prefix, TYPER, texter, fragor, lagg, hash, hamtaText, hamtaFraga, textHtml, stycketFor, esc, luckor, antalOrd: ord };
  }

  const TYPER = {
    huvudbudskap: 'Huvudbudskap',
    detalj: 'Detaljer',
    slutsats: 'Slutsatser',
    syfte: 'Syfte och hållning',
    ord: 'Ord i sammanhanget',
  };
  HP.skapaTextbank = skapaTextbank;
  HP.lasbank = skapaTextbank({ delprov: 'LÄS', prefix: 'las', typer: TYPER });
  HP.elfbank = skapaTextbank({ delprov: 'ELF', prefix: 'elf', luckor: true, typer: { ...TYPER, lucka: 'Lucktext' } });
})(typeof globalThis !== 'undefined' ? globalThis : this);
