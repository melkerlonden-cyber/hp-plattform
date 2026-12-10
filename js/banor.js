/*
 * Nivåbanor: varje område har en bana med nivå 1–5.
 *
 * En nivå är klar när man av de senaste (högst) 6 försöken på nivån har minst 5
 * godkända, varav minst 2 i rad. Ett försök är godkänt om svaret är rätt, uppgiften
 * är minst så svår som nivån kräver och tiden är inom delprovets tidsbudget
 * (snabbare på nivå 3 och 5). Nästa nivå låses upp när den förra är klar.
 *
 * Banan räknas fram ur den sparade historiken (HP.progress), försök för försök i
 * tidsordning. Befintlig statistik ger därför startnivån direkt och ingenting
 * sparat behöver ändras.
 */
(function (root) {
  'use strict';
  const HP = (root.HP = root.HP || {});

  const REGLER = {
    nivaer: 5,
    fonster: 6,
    minGodkanda: 5,
    minIRad: 2,
    // Uppgifternas svårighet (mallens nivå 1–4) som krävs på varje nivå i banan.
    // Nivå 4–5 kräver svåra HP-uppgifter (mallnivå 4); mallar utan nivå 4 ger sin högsta.
    mallNiva: { 1: 1, 2: 2, 3: 2, 4: 4, 5: 4 },
    // Andel av delprovets tidsbudget (HP.adaptiv.REF_TID) som ett svar får ta.
    tidsfaktor: { 1: 1, 2: 1, 3: 0.75, 4: 1, 5: 0.75 },
  };
  const NAMN = { 1: 'Grund', 2: 'Medel', 3: 'Medel på tid', 4: 'Svår', 5: 'Svår på tid' };

  /** Mallnivån ett försök måste ha för att räknas på banans nivå k. */
  function kravNiva(k, mallId) {
    const mal = REGLER.mallNiva[k];
    const t = HP.getTemplate && HP.getTemplate(mallId);
    if (!t) return mal;
    const lagre = t.nivaer.filter((n) => n <= mal);
    return lagre.length ? Math.max(...lagre) : Math.min(...t.nivaer);
  }

  function tidsgrans(k, delprov) {
    const ref = (HP.adaptiv && HP.adaptiv.REF_TID[delprov]) || 90000;
    return ref * REGLER.tidsfaktor[k];
  }

  /** Räknas försöket på nivå k, och är det i så fall godkänt? */
  function bedom(f, k) {
    if ((f.niva || 0) < kravNiva(k, f.mall)) return null; // för lätt uppgift för nivån
    return !!f.ratt && (f.tidMs || 0) <= tidsgrans(k, f.delprov);
  }

  function uppfyllt(fonster) {
    const sista = fonster.slice(-REGLER.fonster);
    const godkanda = sista.filter(Boolean).length;
    let iRad = 0;
    let basta = 0;
    for (const g of sista) {
      iRad = g ? iRad + 1 : 0;
      basta = Math.max(basta, iRad);
    }
    return godkanda >= REGLER.minGodkanda && basta >= REGLER.minIRad;
  }

  /**
   * Banans läge för ett område.
   * @returns {{ niva: number, klara: number[], fonster: boolean[], klar: boolean }}
   *   niva = nivån man arbetar på (6 = alla klara), klara = tidpunkter då nivåerna klarades,
   *   fonster = godkänt/inte för de senaste försöken på aktuell nivå.
   */
  function status(forsok, delprov, omrade) {
    const lista = forsok.filter((f) => f.delprov === delprov && f.omrade === omrade).sort((a, b) => (a.t || 0) - (b.t || 0));
    let niva = 1;
    let fonster = [];
    const klara = [];
    for (const f of lista) {
      if (niva > REGLER.nivaer) break;
      const g = bedom(f, niva);
      if (g === null) continue;
      fonster.push(g);
      if (fonster.length > REGLER.fonster) fonster = fonster.slice(-REGLER.fonster);
      if (uppfyllt(fonster)) {
        klara.push(f.t || 0);
        niva++;
        fonster = [];
      }
    }
    return { niva, klara, fonster, klar: niva > REGLER.nivaer };
  }

  /** Ny nivå klar mellan två lägen? Ger nivån som just klarades, annars 0. */
  function nyttKlar(fore, efter) {
    return efter.klara.length > fore.klara.length ? efter.klara.length : 0;
  }

  /** Mallnivån man ska träna på för att komma vidare i banan. */
  const traningsNiva = (st) => REGLER.mallNiva[Math.min(st.niva, REGLER.nivaer)];

  /** Kort text om vad som krävs för aktuell nivå. */
  function krav(st, delprov) {
    if (st.klar) return 'Alla nivåer klara!';
    const k = st.niva;
    const godk = st.fonster.slice(-REGLER.fonster).filter(Boolean).length;
    const sek = Math.round(tidsgrans(k, delprov) / 1000);
    return `Nivå ${k} (${NAMN[k]}): ${godk} av ${REGLER.minGodkanda} – rätt på ${['', 'lätta uppgifter', 'medelsvåra uppgifter', 'medelsvåra uppgifter', 'svåra HP-uppgifter', 'svåra HP-uppgifter'][k]} inom ${sek} s.`;
  }

  /** Banan som steg/stjärnor (HTML). */
  function html(st, opt = {}) {
    const steg = [];
    for (let k = 1; k <= REGLER.nivaer; k++) {
      const klass = k < st.niva ? 'klar' : k === st.niva ? 'aktuell' : 'last';
      steg.push(`<span class="bana-steg ${klass}" title="Nivå ${k}: ${NAMN[k]}${klass === 'klar' ? ' – klar' : klass === 'last' ? ' – låst' : ''}">${klass === 'klar' ? '★' : klass === 'aktuell' ? k : '☆'}</span>`);
    }
    const etikett = opt.kort ? '' : `<span class="bana-text">${st.klar ? 'Alla 5 nivåer klara' : `Nivå ${st.niva} av ${REGLER.nivaer}`}</span>`;
    return `<span class="bana" aria-label="Nivåbana: ${st.klar ? 'alla nivåer klara' : `nivå ${st.niva} av ${REGLER.nivaer}`}">${steg.join('')}${etikett}</span>`;
  }

  HP.banor = { REGLER, NAMN, status, nyttKlar, traningsNiva, krav, html, bedom, kravNiva };
})(typeof globalThis !== 'undefined' ? globalThis : this);
