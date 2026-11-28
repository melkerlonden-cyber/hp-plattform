/*
 * Ordkort: plugga ORD-ord med repetition med mellanrum (Leitner-lådor).
 *
 * Varje ord ligger i en låda 0–5 (0 = aldrig visat). "Kunde" flyttar ordet en
 * låda upp, "kunde inte" tillbaka till låda 1. Nästa ord väljs slumpvis med
 * vikt efter lådan: ju lägre låda (sämre kunskap), desto oftare.
 * Rena funktioner över ett tillståndsobjekt – sparas av gränssnittet.
 */
(function (root) {
  'use strict';
  const HP = (root.HP = root.HP || {});

  const REGLER = {
    maxLada: 5,
    vikt: { 0: 3, 1: 16, 2: 8, 3: 4, 4: 2, 5: 1 }, // låda 0 = nytt ord
    nyaPerOmgang: 5, // högst så många nya ord bland "aktiva" åt gången
  };

  const lada = (state, id) => (state[id] ? state[id].lada : 0);

  /** Väljer nästa ord. Nya ord släpps in i den takt man lär sig. */
  function valj(state, ord, rng, senaste = null) {
    const igang = ord.filter((p) => lada(state, p.id) > 0 && lada(state, p.id) < 3).length;
    const pool = ord.filter((p) => p.id !== senaste && (lada(state, p.id) > 0 || igang < REGLER.nyaPerOmgang));
    const lista = pool.length ? pool : ord;
    const vikter = lista.map((p) => REGLER.vikt[lada(state, p.id)]);
    let r = rng.next() * vikter.reduce((a, b) => a + b, 0);
    for (let i = 0; i < lista.length; i++) {
      r -= vikter[i];
      if (r < 0) return lista[i];
    }
    return lista[lista.length - 1];
  }

  /** Nytt tillstånd efter ett svar. */
  function svara(state, id, kunde) {
    const nu = lada(state, id);
    const ny = kunde ? Math.min(REGLER.maxLada, Math.max(1, nu) + 1) : 1;
    return { ...state, [id]: { lada: ny, sett: ((state[id] && state[id].sett) || 0) + 1 } };
  }

  /** Antal ord per låda. */
  function lador(state, ord) {
    const n = [0, 0, 0, 0, 0, 0];
    for (const p of ord) n[lada(state, p.id)]++;
    return n;
  }

  HP.ordkort = { REGLER, valj, svara, lador, lada };
})(typeof globalThis !== 'undefined' ? globalThis : this);
