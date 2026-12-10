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

    /** Ett stycke som HTML. delTyper (riktiga texter): 'p', 'rubrik' eller 'citat'. */
    function styckeHtml(t, s, i) {
      const typ = (t.delTyper && t.delTyper[i]) || 'p';
      const p = `<p data-stycke="${i + 1}"${typ === 'rubrik' ? ' class="las-mellanrubrik"' : ''}>${luckor(esc(s))}</p>`;
      return typ === 'citat' ? `<blockquote>${p}</blockquote>` : p;
    }

    /** Texten som HTML. Stycken numreras så att förklaringar kan hänvisa till dem. */
    function textHtml(t) {
      // fiktiv: texten bygger på en påhittad studie eller händelse – märks med en rad under texten.
      const fiktiv = t.fiktiv ? `<p class="las-fiktiv">${esc(t.fiktiv)}</p>` : '';
      const byline = t.kalla ? HP.kallaByline(t) : '';
      const kalla = t.kalla ? HP.kallaHtml(t) : '';
      return `<h3 class="las-titel"${t.sprak ? ` lang="${t.sprak}"` : ''}>${esc(t.titel)}</h3>${byline}<div${t.sprak ? ` lang="${t.sprak}"` : ''}>${t.stycken.map((s, i) => styckeHtml(t, s, i)).join('')}</div>${fiktiv}${kalla}`;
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
  // ---------- Källa och licens för riktiga texter ----------
  const e = (x) => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const lank = (url, text) => `<a href="${e(url)}" target="_blank" rel="noopener noreferrer">${e(text)}</a>`;

  /** Byline överst: författare och institution (The Conversation kräver det, helst i bylinen). */
  HP.kallaByline = function (t) {
    const k = t.kalla;
    if (k.typ !== 'theconversation') return '';
    return `<p class="kalla-byline">${k.forfattare.map((f) => `${e(f.namn)}, ${e(f.roll)}`).join(' · ')}<br>${lank(k.url, 'The Conversation')}, ${e(k.datum)}</p>`;
  };

  /** Källa och licens under texten. */
  HP.kallaHtml = function (t) {
    const k = t.kalla;
    if (k.typ === 'theconversation') {
      return `<div class="kalla">
        <p><strong>Källa:</strong> ${k.forfattare.map((f) => `${e(f.namn)} (${e(f.roll)})`).join(', ')}: ”${e(k.titel)}”, The Conversation, ${e(k.datum)}. ${lank(k.url, 'Läs originalartikeln')}.</p>
        <p lang="en">This article is republished from ${lank('https://theconversation.com', 'The Conversation')} under a Creative Commons license. ${lank(k.url, 'Read the original article.')}</p>
        <p><strong>Licens:</strong> ${lank(k.licensUrl, k.licens)}. Texten återges oförändrad. Bilderna ingår inte i licensen och visas inte. Frågorna är skrivna för plattformen.</p>
        <img class="kalla-raknare" src="${e(k.raknare)}" alt="" width="1" height="1" style="border:0;height:1px!important;width:1px!important">
      </div>`;
    }
    return `<div class="kalla">
      <p><strong>Källa:</strong> Wikipedia, artikeln ”${e(k.titel)}” (${lank(k.versionUrl, `versionen från ${k.datum}`)}). Upphovspersoner: ${lank(k.historikUrl, 'Wikipedias bidragsgivare (versionshistorik)')}.</p>
      <p><strong>Texten är bearbetad.</strong> ${e(k.bearbetning)}</p>
      <p><strong>Licens:</strong> ${lank(k.licensUrl, k.licens)}. Den bearbetade texten får samma licens, ${e(k.licens)}. Frågorna är skrivna för plattformen.</p>
    </div>`;
  };

  HP.skapaTextbank = skapaTextbank;
  HP.lasbank = skapaTextbank({ delprov: 'LÄS', prefix: 'las', typer: TYPER });
  HP.elfbank = skapaTextbank({ delprov: 'ELF', prefix: 'elf', luckor: true, typer: { ...TYPER, lucka: 'Lucktext' } });
  // Riktiga texter: en extrasektion i läsläget. Egna banker – de ingår inte i träning, prov eller statistik.
  HP.riktiga = {
    las: skapaTextbank({ delprov: 'LÄS', prefix: 'rlas', typer: TYPER }),
    elf: skapaTextbank({ delprov: 'ELF', prefix: 'relf', typer: TYPER }),
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
