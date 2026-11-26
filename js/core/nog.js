/*
 * Gemensamt stöd för NOG-mallar (kvantitativa resonemang).
 *
 * En NOG-mall beskriver en katalog med påståendetyper ("kinder"). Varje typ har
 * en känd egenskap: räcker den ensam för att besvara frågan eller inte?
 * Mallen väljer först vilket svar (A–E) uppgiften ska ha och sedan ett par
 * påståenden som ger det svaret. Facit bestäms alltså av konstruktionen – testet
 * kontrollerar det oberoende genom att räkna upp alla tillåtna värden.
 *
 *   kinder: { namn: { racker: bool, text(v), varfor(v), konst(v) → tal i texten } }
 *   par:    { A: [[k1, k2, niva?], …], C: […], D: […], E: […] }   (B = A omvänd)
 *   komb:   { 'k1+k2': (v) → förklaring när båda påståendena behövs/inte räcker }
 */
(function (root) {
  'use strict';
  const HP = (root.HP = root.HP || {});
  const BOKSTAVER = ['A', 'B', 'C', 'D', 'E'];

  /** Väljer svar (jämnt fördelat) och ett påståendepar som ger det svaret. */
  function valj(rng, niva, par) {
    const bokstav = rng.pick(BOKSTAVER);
    const lista = par[bokstav === 'B' ? 'A' : bokstav];
    const passande = lista.filter((p) => p[2] === undefined || p[2] === niva);
    const [k1, k2] = rng.pick(passande.length ? passande : lista);
    return bokstav === 'B' ? { bokstav, k1: k2, k2: k1 } : { bokstav, k1, k2 };
  }

  /** Bygger NOG-uppgiften med lösning. */
  function uppgift({ fraga, info = '', bokstav, kinder, k1, k2, v, komb = {}, figur, extraParams = {} }) {
    const K1 = kinder[k1], K2 = kinder[k2];
    if (!K1 || !K2) throw new Error(`okänd påståendetyp ${k1}/${k2}`);
    const kombText = (komb[`${k1}+${k2}`] || komb[`${k2}+${k1}`] || (() => ''))(v);
    const rad = (nr, K) => `(${nr}) ${K.varfor(v)} ${K.racker ? '<strong>Räcker.</strong>' : '<strong>Räcker inte ensamt.</strong>'}`;
    const losning = [rad(1, K1), rad(2, K2)];
    if (bokstav === 'C') losning.push(`Tillsammans: ${kombText} <strong>Räcker.</strong>`);
    if (bokstav === 'E') losning.push(`Tillsammans: ${kombText} <strong>Räcker inte.</strong>`);
    losning.push(`Svar: ${bokstav} – ${HP.NOG_ALTERNATIV[BOKSTAVER.indexOf(bokstav)]}.`);
    return {
      fraga,
      info,
      pastaende1: K1.text(v),
      pastaende2: K2.text(v),
      ratt: bokstav,
      losning,
      figur,
      params: { k: [k1, k2], c: [K1.konst ? K1.konst(v) : [], K2.konst ? K2.konst(v) : []], ...extraParams },
    };
  }

  HP.nog = { valj, uppgift, BOKSTAVER };
})(typeof globalThis !== 'undefined' ? globalThis : this);
