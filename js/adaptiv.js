/*
 * Smart träning (adaptiv). Väljer nästa uppgift utifrån träningshistoriken.
 *
 * Allt räknas fram ur listan med försök (HP.progress.all()), så modulen har
 * inget eget tillstånd och kan testas med påhittade historiker i Node.
 *
 *  1. Repetition med mellanrum: en uppgiftstyp (mall) man svarade fel på kommer
 *     tillbaka efter REGLER.repIntervall[0] uppgifter. Svarar man rätt då kommer
 *     den en gång till efter repIntervall[1] uppgifter som kontroll.
 *  2. Annars väljs ett område med vikt efter hur svagt det är. Starka områden
 *     har en basvikt så att de ändå repeteras ibland. Nya områden prioriteras.
 *  3. Nivån per område anpassas: upp efter hojEfterRatt rätt i rad, ned efter
 *     sankEfterFel fel i rad.
 *     Efter en repetition kommer alltid en vanlig uppgift (högst varannan är repetition).
 *  4. Tid vägs in: rätt men långsammare än HP-takten räknas som ett halvt rätt.
 */
(function (root) {
  'use strict';
  const HP = (root.HP = root.HP || {});

  /**
   * Tidsbudget per uppgift och delprov (ms), utifrån en vanlig fördelning av ett
   * 55-minuterspass: kvant XYZ 12, KVA 10, NOG 10, DTK 23 min; verbal ORD 3,
   * LÄS 22, MEK 8, ELF 22 min. Rätt svar som tar längre tid räknas som "långsamt".
   */
  const REF_TID = { XYZ: 60000, KVA: 60000, NOG: 100000, DTK: 115000, ORD: 18000, 'LÄS': 130000, MEK: 48000, ELF: 130000 };

  const REGLER = {
    hojEfterRatt: 3, // så många snabba rätt i rad höjer nivån
    sankEfterFel: 2, // så många fel i rad sänker nivån
    repIntervall: [3, 10], // repetition efter fel, och kontroll efter första rätt
    maxRepIRad: 1, // högst så många repetitioner i rad
    svagGrans: 0.6, // behärskning under detta = svagt område
    nyttOmrade: 3, // färre försök än så = nytt område
    basVikt: 0.2, // även starka områden väljs ibland
    svagVikt: 2, // extra vikt för svaghet (1 − behärskning)
    nyVikt: 1.2,
    avklingning: 0.8, // nyare försök väger tyngre
    fonster: 12, // så många senaste försök per område räknas
  };

  const NIVA_NAMN = { 1: 'lätt', 2: 'medel', 3: 'svår' };
  const omradeNyckel = (delprov, omrade) => `${delprov}|${omrade}`;

  /** Poäng för ett försök: fel 0, rätt men långsamt 0,5, rätt 1. */
  function poang(f) {
    if (!f.ratt) return 0;
    return (f.tidMs || 0) > (REF_TID[f.delprov] || 90000) ? 0.5 : 1;
  }

  /** Behärskning 0–1: viktat medel av de senaste försöken, med ett neutralt förväntat värde (0,5). */
  function beharskning(forsok) {
    const senaste = forsok.slice(-REGLER.fonster);
    let sum = 0.5, vikt = 1;
    senaste.forEach((f, i) => {
      const w = REGLER.avklingning ** (senaste.length - 1 - i);
      sum += w * poang(f);
      vikt += w;
    });
    return sum / vikt;
  }

  /** Alla områden (med sina mallar) som matchar filtret. */
  function omraden(filter = {}) {
    const m = new Map();
    for (const t of HP.templates) {
      if (filter.delprov && t.delprov !== filter.delprov) continue;
      if (filter.del && HP.delFor(t.delprov) !== filter.del) continue;
      const k = omradeNyckel(t.delprov, t.omrade);
      if (!m.has(k)) m.set(k, { nyckel: k, delprov: t.delprov, omrade: t.omrade, mallar: [] });
      m.get(k).mallar.push(t);
    }
    return [...m.values()];
  }

  /**
   * Nivå för ett område genom att spela upp försöken i ordning.
   * @returns {{ niva, andring: 'hojd'|'sankt'|null, ratt, fel }}
   */
  function niva(forsok, nivaer = [1, 2, 3]) {
    const min = Math.min(...nivaer), max = Math.max(...nivaer);
    let L = min, ratt = 0, fel = 0, andring = null;
    for (const f of forsok) {
      andring = null;
      const p = poang(f);
      if (p === 1) {
        ratt++;
        fel = 0;
        if (ratt >= REGLER.hojEfterRatt) {
          if (L < max) {
            L++;
            andring = 'hojd';
          }
          ratt = 0;
        }
      } else if (p === 0) {
        fel++;
        ratt = 0;
        if (fel >= REGLER.sankEfterFel) {
          if (L > min) {
            L--;
            andring = 'sankt';
          }
          fel = 0;
        }
      } else {
        ratt = 0; // rätt men långsamt: varken höjning eller sänkning
        fel = 0;
      }
    }
    return { niva: L, andring, ratt, fel };
  }

  /** Uppgiftstyper som ska repeteras: [{ mall, due, steg, sedan }]. due = historikens längd när
   *  repetitionen är dags, dvs. efter repIntervall andra uppgifter. */
  function repetitioner(forsok) {
    const perMall = new Map();
    forsok.forEach((f, i) => {
      if (!perMall.has(f.mall)) perMall.set(f.mall, []);
      perMall.get(f.mall).push(i);
    });
    const ut = [];
    for (const [mall, index] of perMall) {
      const sista = index[index.length - 1];
      const fore = index.length > 1 ? index[index.length - 2] : null;
      if (poang(forsok[sista]) === 0) ut.push({ mall, due: sista + 1 + REGLER.repIntervall[0], steg: 1, sedan: forsok.length - sista });
      else if (fore !== null && poang(forsok[fore]) === 0) ut.push({ mall, due: sista + 1 + REGLER.repIntervall[1], steg: 2, sedan: forsok.length - sista });
    }
    return ut.sort((a, b) => a.due - b.due);
  }

  /** Var försök nr i en repetition? (Föregående försök med samma mall var fel, eller fel–rätt.) */
  function varRepetition(forsok, i) {
    const tidigare = [];
    for (let j = i - 1; j >= 0 && tidigare.length < 2; j--) if (forsok[j].mall === forsok[i].mall) tidigare.push(j);
    if (!tidigare.length) return false;
    if (poang(forsok[tidigare[0]]) === 0) return true;
    return tidigare.length === 2 && poang(forsok[tidigare[1]]) === 0;
  }

  /** Statistik och vikt för varje område. */
  function omradesVikter(forsok, filter = {}) {
    return omraden(filter).map((o) => {
      const f = forsok.filter((x) => omradeNyckel(x.delprov, x.omrade) === o.nyckel);
      const m = beharskning(f);
      const kategori = f.length < REGLER.nyttOmrade ? 'nytt' : m < REGLER.svagGrans ? 'svagt' : 'starkt';
      const vikt = kategori === 'nytt' ? REGLER.nyVikt : REGLER.basVikt + REGLER.svagVikt * (1 - m);
      return { ...o, forsok: f, beharskning: m, kategori, vikt };
    });
  }

  function viktatVal(rng, lista) {
    const total = lista.reduce((a, x) => a + x.vikt, 0);
    let r = rng.next() * total;
    for (const x of lista) {
      r -= x.vikt;
      if (r < 0) return x;
    }
    return lista[lista.length - 1];
  }

  const narmast = (nivaer, L) => nivaer.reduce((b, n) => (Math.abs(n - L) < Math.abs(b - L) ? n : b));
  const pct = (x) => `${Math.round(x * 100)} %`;

  /**
   * Väljer nästa uppgift.
   * @returns {{ template, niva, skal: { typ, text }, omrade }}
   */
  function valj(forsok, rng, filter = {}, opt = {}) {
    const n = forsok.length;
    const vikter = omradesVikter(forsok, filter);
    const senasteMall = n ? forsok[n - 1].mall : null;

    // 1. Repetition med mellanrum
    const due = repetitioner(forsok).filter((r) => {
      const t = HP.getTemplate(r.mall);
      return r.due <= n && t && (!filter.delprov || t.delprov === filter.delprov) && (!filter.del || HP.delFor(t.delprov) === filter.del);
    });
    // Högst varannan uppgift är en repetition, så att nytt material hinner komma in.
    let repIRad = 0;
    for (let i = n - 1; i >= 0 && varRepetition(forsok, i); i--) repIRad++;
    if (due.length && opt.repetition !== false && repIRad < REGLER.maxRepIRad) {
      const r = due[0];
      const t = HP.getTemplate(r.mall);
      const o = vikter.find((x) => x.nyckel === omradeNyckel(t.delprov, t.omrade));
      const L = narmast(t.nivaer, niva(o.forsok, o.mallar.flatMap((m) => m.nivaer)).niva);
      const text =
        r.steg === 1
          ? `Repetition: du svarade fel på ${t.titel.toLowerCase()} för ${r.sedan} uppgifter sedan. Här är en ny variant.`
          : `Repetition: kontroll av ${t.titel.toLowerCase()}, som du först svarade fel på men sedan klarade.`;
      return { template: t, niva: L, skal: { typ: 'repetition', text }, omrade: o };
    }

    // 2. Område efter svaghet
    const o = viktatVal(rng, vikter);
    const nivaer = [...new Set(o.mallar.flatMap((m) => m.nivaer))].sort();
    const nv = niva(o.forsok, nivaer);
    const L = narmast(nivaer, nv.niva);

    // 3. Mall i området: rätt nivå, helst inte samma som nyss
    let kandidater = o.mallar.filter((t) => t.nivaer.includes(L));
    if (!kandidater.length) kandidater = o.mallar;
    if (kandidater.length > 1) kandidater = kandidater.filter((t) => t.id !== senasteMall);
    const t = rng.pick(kandidater);

    const namn = HP.OMRADEN[o.omrade];
    let text = {
      nytt: `Nytt område: ${namn} (${o.delprov}).`,
      svagt: `Svagt område: ${namn} (${o.delprov}, ${pct(o.beharskning)} behärskning).`,
      starkt: `Repetition av ett starkt område: ${namn} (${o.delprov}, ${pct(o.beharskning)}).`,
    }[o.kategori];
    if (nv.andring === 'hojd') text += ` Nivån höjd till ${L} (${NIVA_NAMN[L]}) efter ${REGLER.hojEfterRatt} rätt i rad.`;
    if (nv.andring === 'sankt') text += ` Nivån sänkt till ${L} (${NIVA_NAMN[L]}) efter ${REGLER.sankEfterFel} fel i rad.`;
    return { template: t, niva: narmast(t.nivaer, L), skal: { typ: o.kategori, text }, omrade: o };
  }

  HP.adaptiv = { REGLER, REF_TID, poang, beharskning, niva, repetitioner, varRepetition, omradesVikter, valj, omradeNyckel };
})(typeof globalThis !== 'undefined' ? globalThis : this);
