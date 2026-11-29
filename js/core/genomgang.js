/*
 * Genomgångar: korta kort, ett steg i taget.
 *
 * En genomgång registreras med
 *   HP.registerGenomgang({
 *     id, titel, ingress, grupp, omraden: ['sannolikhet'], strategi?: 'KVA' | 'NOG',
 *     trana: { delprov?, omrade? },
 *     indata: { … },              // alla givna tal i exempel och frågor
 *     berakna: (d) => ({ … }),     // allt som räknas fram – kontrolleras oberoende i testet
 *     fria: [ … ],                 // tal som får stå i texten utan kontroll (t.ex. exponenten 2)
 *     innehall: (d, v, h) => ({
 *       exempel: { rubrik, text: [stycken], figur? },
 *       steg: [ { rubrik, text: [...], figur? } | { testa: { fraga, svar, forklaring } } ],
 *       regel: [1–3 rader],
 *       fallor: [ { rubrik, text } ],
 *       testa: [3 × { fraga, svar, forklaring }],
 *     }),
 *   })
 *
 * HP.genomgang.bygg(g) gör om innehållet till en lista med kort (HTML).
 * Samma HTML visas i appen och skannas av testet.
 */
(function (root) {
  'use strict';
  const HP = (root.HP = root.HP || {});
  const fmt = () => HP.fmt;

  HP.genomgangar = [];

  HP.registerGenomgang = function (g) {
    if (!g.id || HP.genomgangar.some((x) => x.id === g.id)) throw new Error(`Genomgång ${g.id}: saknar id eller dubblett`);
    HP.genomgangar.push(g);
    return g;
  };

  // ---------- Hjälpare för text och figurer ----------
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const r1 = (x) => Math.round(x * 10) / 10;

  const h = {
    n: (x, dec = 2) => fmt().num(x, dec),
    frac: (f) => fmt().frac(f),
    /** Oförkortat bråk, t.ex. h.fr(6, 10). */
    fr: (t, n) => fmt().fracRaw(t, n),
    /** Procent av ett tal eller ett bråk, t.ex. h.pct(0.25) = "25 %". */
    pct: (x, dec = 1) => `${fmt().num((x && x.toNumber ? x.toNumber() : x) * 100, dec)} %`,
    b: (s) => `<strong>${s}</strong>`,
    /** Liten markering av ett nyckelord. */
    m: (s) => `<mark>${s}</mark>`,

    /** Venndiagram: två cirklar med antal i varje del. */
    venn({ vanster, mitten, hoger, utanfor, namnV, namnH, namnUtanfor = 'Ingen av dem' }) {
      return `<svg class="gg-figur" viewBox="0 0 300 170" role="img" aria-label="Venndiagram">
        <rect class="gg-ram" x="4" y="4" width="292" height="162" rx="10"/>
        <circle class="gg-mangd a" cx="115" cy="88" r="58"/>
        <circle class="gg-mangd b" cx="185" cy="88" r="58"/>
        <text class="gg-namn" x="85" y="22">${esc(namnV)}</text>
        <text class="gg-namn" x="215" y="22">${esc(namnH)}</text>
        <text class="gg-tal" x="88" y="93">${vanster}</text>
        <text class="gg-tal" x="150" y="93">${mitten}</text>
        <text class="gg-tal" x="212" y="93">${hoger}</text>
        ${utanfor != null ? `<text class="gg-tal liten" x="286" y="154" style="text-anchor:end">${esc(namnUtanfor)}: ${utanfor}</text>` : ''}
      </svg>`;
    },

    /** Rad med "personer" (prickar) i färgade grupper. grupper: [{ antal, klass, etikett }] */
    prickar(grupper) {
      const totalt = grupper.reduce((a, g) => a + g.antal, 0);
      const per = Math.min(totalt, 10);
      let i = 0, body = '';
      for (const g of grupper) {
        for (let k = 0; k < g.antal; k++, i++) {
          const x = 18 + (i % per) * 27, y = 20 + Math.floor(i / per) * 30;
          body += `<circle class="gg-person ${g.klass}" cx="${x}" cy="${y}" r="10"/>`;
        }
      }
      const rader = Math.ceil(totalt / per);
      const legend = grupper.map((g) => `<li><i class="gg-sw ${g.klass}"></i>${g.etikett}</li>`).join('');
      return `<div class="gg-prickar"><svg class="gg-figur" viewBox="0 0 ${per * 27 + 10} ${rader * 30 + 10}" role="img" aria-label="Personer">${body}</svg><ul class="gg-legend">${legend}</ul></div>`;
    },

    /** Tallinje med markerade punkter. punkter: [{ x, etikett, klass? }] */
    tallinje(punkter, min, max) {
      const X = (x) => 20 + ((x - min) / (max - min)) * 260;
      let body = `<line class="gg-linje" x1="12" x2="288" y1="40" y2="40"/>`;
      for (const p of punkter) {
        body += `<line class="gg-streck" x1="${r1(X(p.x))}" x2="${r1(X(p.x))}" y1="33" y2="47"/>`;
        body += `<circle class="gg-punkt ${p.klass || ''}" cx="${r1(X(p.x))}" cy="40" r="5"/>`;
        body += `<text class="gg-tal liten" x="${r1(X(p.x))}" y="66">${p.etikett}</text>`;
      }
      return `<svg class="gg-figur" viewBox="0 0 300 78" role="img" aria-label="Tallinje">${body}</svg>`;
    },

    /** Cirkel (pizza) delad i n lika delar där de första k är markerade. */
    pizza(n, k, k2 = 0) {
      const R = 60, c = 70;
      let body = '';
      for (let i = 0; i < n; i++) {
        const a1 = -Math.PI / 2 + (2 * Math.PI * i) / n, a2 = a1 + (2 * Math.PI) / n;
        const p1 = [c + R * Math.cos(a1), c + R * Math.sin(a1)], p2 = [c + R * Math.cos(a2), c + R * Math.sin(a2)];
        const kl = i < k ? 'a' : i < k + k2 ? 'b' : '';
        body += `<path class="gg-bit ${kl}" d="M${c},${c} L${r1(p1[0])},${r1(p1[1])} A${R},${R} 0 0 1 ${r1(p2[0])},${r1(p2[1])} Z"/>`;
      }
      return `<svg class="gg-figur liten" viewBox="0 0 140 140" role="img" aria-label="Pizza i bitar">${body}</svg>`;
    },

    /** Kvadrat med sidan a + b uppdelad i a², ab, ab och b² (etiketter som text). */
    kvadratDelad(a, b, etiketter) {
      const S = 150, x = 70, y = 10;
      const A = (a / (a + b)) * S;
      const del = (x0, y0, w, h, kl, t) =>
        `<rect class="gg-del ${kl}" x="${r1(x0)}" y="${r1(y0)}" width="${r1(w)}" height="${r1(h)}"/><text class="gg-namn" x="${r1(x0 + w / 2)}" y="${r1(y0 + h / 2 + 5)}">${esc(t)}</text>`;
      return `<svg class="gg-figur" viewBox="0 0 290 175" role="img" aria-label="Kvadrat uppdelad i fyra delar">
        ${del(x, y, A, A, 'a', etiketter[0])}${del(x + A, y, S - A, A, 'c', etiketter[1])}
        ${del(x, y + A, A, S - A, 'c', etiketter[2])}${del(x + A, y + A, S - A, S - A, 'b', etiketter[3])}
        <text class="gg-namn" x="${r1(x + A / 2)}" y="172">${esc(etiketter[4])}</text>
        <text class="gg-namn" x="${r1(x + A + (S - A) / 2)}" y="172">${esc(etiketter[5])}</text>
      </svg>`;
    },

    /** Rutnät rader × kolumner: varje ruta är en kombination (t.ex. tröja × byxa). */
    rutnat(rader, kolumner, radNamn, kolNamn) {
      const c = 30, x0 = 100, y0 = 30;
      let body = '';
      for (let i = 0; i < rader; i++) for (let j = 0; j < kolumner; j++) body += `<rect class="gg-kombo" x="${x0 + j * c}" y="${y0 + i * c}" width="${c - 4}" height="${c - 4}" rx="5"/>`;
      body += `<text class="gg-namn" x="${x0 + (kolumner * c) / 2}" y="18">${esc(kolNamn)}</text>`;
      body += `<text class="gg-namn" x="${x0 - 10}" y="${y0 + (rader * c) / 2}" text-anchor="end">${esc(radNamn)}</text>`;
      const W = Math.max(280, x0 + kolumner * c + 20), H = y0 + rader * c + 6;
      return `<svg class="gg-figur" viewBox="0 0 ${W} ${H}" style="max-width:${W}px" role="img" aria-label="Rutnät med kombinationer">${body}</svg>`;
    },

    /** Våg i jämvikt med text på varje sida (för ekvationer). */
    vag(vanster, hoger) {
      return `<svg class="gg-figur" viewBox="0 0 300 120" role="img" aria-label="Våg i jämvikt">
        <polygon class="gg-fot" points="150,70 135,110 165,110"/>
        <line class="gg-balk" x1="30" y1="70" x2="270" y2="70"/>
        <rect class="gg-skal" x="20" y="34" width="110" height="34" rx="6"/>
        <rect class="gg-skal" x="170" y="34" width="110" height="34" rx="6"/>
        <text class="gg-namn" x="75" y="57">${esc(vanster)}</text>
        <text class="gg-namn" x="225" y="57">${esc(hoger)}</text>
      </svg>`;
    },

    /** Stapelpar för att jämföra två storheter. */
    jamfor(a, b, etikettA, etikettB) {
      const max = Math.max(a, b) || 1;
      const W = (x) => 30 + (x / max) * 200;
      return `<svg class="gg-figur" viewBox="0 0 300 80" role="img" aria-label="Jämförelse">
        <rect class="gg-stapel a" x="60" y="10" width="${r1(W(a) - 30)}" height="22" rx="4"/>
        <rect class="gg-stapel b" x="60" y="44" width="${r1(W(b) - 30)}" height="22" rx="4"/>
        <text class="gg-namn" x="52" y="25" text-anchor="end">${etikettA}</text>
        <text class="gg-namn" x="52" y="59" text-anchor="end">${etikettB}</text>
      </svg>`;
    },
  };

  // ---------- Bygg kort ----------
  const stycken = (text) => [].concat(text || []).map((p) => `<p>${p}</p>`).join('');

  function testaHtml(t) {
    return `<div class="testa">
      <p class="testa-fraga">${t.fraga}</p>
      <button type="button" class="btn btn-small visa-svar">Visa svar</button>
      <div class="testa-svar" hidden><p><strong>Svar:</strong> ${t.svar}</p>${stycken(t.forklaring)}</div>
    </div>`;
  }

  /** @returns {{ g, v, kort: [{ typ, rubrik, html }] }} */
  function bygg(g) {
    const d = g.indata;
    const v = g.berakna(d);
    const inn = g.innehall(d, v, h);
    const kort = [];
    kort.push({ typ: 'exempel', rubrik: inn.exempel.rubrik, html: stycken(inn.exempel.text) + (inn.exempel.figur || '') });
    for (const s of inn.steg) {
      if (s.testa) kort.push({ typ: 'testa', rubrik: 'Testa själv', html: testaHtml(s.testa) });
      else kort.push({ typ: 'steg', rubrik: s.rubrik, html: stycken(s.text) + (s.figur || '') });
    }
    kort.push({ typ: 'regel', rubrik: 'Regeln', html: `<div class="regel-ruta">${inn.regel.map((r) => `<p>${r}</p>`).join('')}</div>` });
    kort.push({
      typ: 'fallor',
      rubrik: 'Vanliga fällor på HP',
      html: `<ul class="fall-lista">${inn.fallor.map((f) => `<li><p><strong>${f.rubrik}</strong></p>${stycken(f.text)}</li>`).join('')}</ul>`,
    });
    // Räknaren ("1 av 3") visas av gränssnittet, inte i genomgångens text.
    inn.testa.forEach((t, i) => kort.push({ typ: 'testa-slut', rubrik: 'Testa själv', nr: [i + 1, inn.testa.length], html: testaHtml(t) }));
    kort.push({ typ: 'slut', rubrik: 'Bra jobbat!', html: '' });
    return { g, v, inn, kort };
  }

  /** Genomgångar som hör till en uppgift: områdets genomgång först, sedan strategin för delprovet. */
  function forUppgift(t) {
    const omr = HP.genomgangar.filter((g) => (g.omraden || []).includes(t.omrade));
    const strat = HP.genomgangar.filter((g) => g.strategi === t.delprov);
    return [...omr, ...strat];
  }

  const forOmrade = (omrade) => HP.genomgangar.filter((g) => (g.omraden || []).includes(omrade));

  /** Delen (kvant/verbal) en genomgång hör till, utifrån strategi eller områdenas mallar. */
  function delFor(g) {
    const delprov = g.strategi ? [g.strategi] : HP.templates.filter((t) => (g.omraden || []).includes(t.omrade)).map((t) => t.delprov);
    const delar = new Set(delprov.map((d) => HP.delFor(d)));
    return delar.size === 1 ? [...delar][0] : null;
  }

  HP.genomgang = { bygg, forUppgift, forOmrade, delFor, hjalp: h, hamta: (id) => HP.genomgangar.find((g) => g.id === id) };
})(typeof globalThis !== 'undefined' ? globalThis : this);
