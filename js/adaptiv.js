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
 *  3. Nivån följer områdets nivåbana (HP.banor) – det finns bara ett nivåsystem.
 *     Med variation: REGLER.variation.pa på nuvarande nivå, .over från nivån
 *     över (utmaning) och .under från nivån under (repetition).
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
    variation: { pa: 0.7, over: 0.2, under: 0.1 }, // andel på nuvarande nivå i banan, nivån över och nivån under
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

  /**
   * Matchar mallen filtret? Filtret kan ha:
   *  del, delprov (ett), delprovLista (flera, tom = alla), omraden (nycklar "DELPROV|område", tom = alla).
   */
  function matchar(t, filter = {}) {
    if (filter.delprov && t.delprov !== filter.delprov) return false;
    if (filter.del && HP.delFor(t.delprov) !== filter.del) return false;
    if (filter.delprovLista && filter.delprovLista.length && !filter.delprovLista.includes(t.delprov)) return false;
    if (filter.omraden && filter.omraden.length && !filter.omraden.includes(omradeNyckel(t.delprov, t.omrade))) return false;
    return true;
  }

  /** Alla områden (med sina mallar) som matchar filtret. */
  function omraden(filter = {}) {
    const m = new Map();
    for (const t of HP.templates) {
      if (!matchar(t, filter)) continue;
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
  /**
   * Banans nivå för nästa uppgift i ett område: oftast nuvarande nivå, ibland en
   * utmaning (nivån över) eller en repetition (nivån under).
   * @returns {{ niva: number, typ: 'nuvarande'|'utmaning'|'repetition', aktuell: number }}
   */
  function banaNiva(forsok, delprov, omrade, rng, variation = true) {
    const st = HP.banor.status(forsok, delprov, omrade);
    const max = HP.banor.REGLER.nivaer;
    const aktuell = Math.min(st.niva, max);
    if (!variation) return { niva: aktuell, typ: 'nuvarande', aktuell };
    const r = rng.next();
    const v = REGLER.variation;
    if (r < v.pa) return { niva: aktuell, typ: 'nuvarande', aktuell };
    if (r < v.pa + v.over) return aktuell < max ? { niva: aktuell + 1, typ: 'utmaning', aktuell } : { niva: aktuell, typ: 'nuvarande', aktuell };
    return aktuell > 1 ? { niva: aktuell - 1, typ: 'repetition', aktuell } : { niva: aktuell, typ: 'nuvarande', aktuell };
  }

  /**
   * Nivån enligt valt nivåläge (filter.nivaLage):
   *  'bana' (standard) – banans nivå med variation 70/20/10,
   *  'fast' – alltid filter.niva,
   *  'intervall' – banans nivå med variation, men hållen inom filter.nivaMin–nivaMax.
   */
  function nivaEnligtLage(forsok, delprov, omrade, rng, filter = {}, variation = true) {
    const lage = filter.nivaLage || 'bana';
    if (lage === 'fast') {
      const aktuell = Math.min(HP.banor.status(forsok, delprov, omrade).niva, HP.banor.REGLER.nivaer);
      return { niva: filter.niva, typ: 'fast', aktuell };
    }
    const b = banaNiva(forsok, delprov, omrade, rng, variation);
    if (lage !== 'intervall') return b;
    const niva = Math.max(filter.nivaMin, Math.min(filter.nivaMax, b.niva));
    return niva === b.niva ? b : { niva, typ: 'intervall', aktuell: b.aktuell, min: filter.nivaMin, max: filter.nivaMax };
  }

  const BANA_TEXT = {
    fast: (b) => ` Fast nivå ${b.niva} (du är på nivå ${b.aktuell} i banan).`,
    intervall: (b) => ` Nivå ${b.niva} – inom ditt intervall ${b.min}–${b.max} (du är på nivå ${b.aktuell} i banan).`,
    nuvarande: (b) => ` Nivå ${b.niva} i din bana.`,
    utmaning: (b) => ` Utmaning: nivå ${b.niva} i banan (du är på nivå ${b.aktuell}).`,
    repetition: (b) => ` Repetition: nivå ${b.niva} i banan (du är på nivå ${b.aktuell}).`,
  };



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
      return r.due <= n && t && matchar(t, filter);
    });
    // Högst varannan uppgift är en repetition, så att nytt material hinner komma in.
    let repIRad = 0;
    for (let i = n - 1; i >= 0 && varRepetition(forsok, i); i--) repIRad++;
    if (due.length && opt.repetition !== false && repIRad < REGLER.maxRepIRad) {
      const r = due[0];
      const t = HP.getTemplate(r.mall);
      const o = vikter.find((x) => x.nyckel === omradeNyckel(t.delprov, t.omrade));
      const b = nivaEnligtLage(forsok, t.delprov, t.omrade, rng, filter, false);
      const L = HP.banor.kravNiva(b.niva, t.id);
      const text =
        r.steg === 1
          ? `Repetition: du svarade fel på ${t.titel.toLowerCase()} för ${r.sedan} uppgifter sedan. Här är en ny variant.`
          : `Repetition: kontroll av ${t.titel.toLowerCase()}, som du först svarade fel på men sedan klarade.`;
      return { template: t, niva: L, skal: { typ: 'repetition', text }, omrade: o, bana: b };
    }

    // 2. Område efter svaghet
    if (!vikter.length) throw new Error('Smart träning: inga uppgiftstyper matchar valen');
    const o = viktatVal(rng, vikter);
    const b = nivaEnligtLage(forsok, o.delprov, o.omrade, rng, filter);

    // 3. Mall i området, helst inte samma som nyss; mallens nivå enligt banans krav
    let kandidater = o.mallar;
    if (kandidater.length > 1) kandidater = kandidater.filter((t) => t.id !== senasteMall);
    const t = rng.pick(kandidater);

    const namn = HP.OMRADEN[o.omrade];
    let text = {
      nytt: `Nytt område: ${namn} (${o.delprov}).`,
      svagt: `Svagt område: ${namn} (${o.delprov}, ${pct(o.beharskning)} behärskning).`,
      starkt: `Repetition av ett starkt område: ${namn} (${o.delprov}, ${pct(o.beharskning)}).`,
    }[o.kategori];
    text += BANA_TEXT[b.typ](b);
    return { template: t, niva: HP.banor.kravNiva(b.niva, t.id), skal: { typ: o.kategori, text, bana: b.typ }, omrade: o, bana: b };
  }

  // ---------- Val inför smart träning ----------
  const ANTAL_VAL = [10, 20, 30, 0]; // 0 = obegränsat
  const NIVA_LAGEN = ['bana', 'fast', 'intervall'];
  const standardVal = () => ({ delprov: [], omraden: [], nivaLage: 'bana', niva: 2, nivaMin: 2, nivaMax: 4, antal: 0 });

  /** De n svagaste testade områdena (lägst behärskning först) inom filtret. */
  function svagaste(forsok, filter = {}, n = 3) {
    return omradesVikter(forsok, filter)
      .filter((o) => o.kategori !== 'nytt')
      .sort((a, b) => a.beharskning - b.beharskning)
      .slice(0, n);
  }

  /** Gör sparade val giltiga för delen: okända delprov/områden tas bort, nivåer hålls inom 1–5. */
  function normaliseraVal(val, del) {
    const v = { ...standardVal(), ...(val && typeof val === 'object' ? val : {}) };
    const finnsDelprov = (d) => HP.templates.some((t) => t.delprov === d && (!del || HP.delFor(d) === del));
    v.delprov = Array.isArray(v.delprov) ? [...new Set(v.delprov.filter(finnsDelprov))] : [];
    const finnsOmrade = (k) => HP.templates.some((t) => omradeNyckel(t.delprov, t.omrade) === k && (!del || HP.delFor(t.delprov) === del) && (!v.delprov.length || v.delprov.includes(t.delprov)));
    v.omraden = Array.isArray(v.omraden) ? [...new Set(v.omraden.filter(finnsOmrade))] : [];
    if (!NIVA_LAGEN.includes(v.nivaLage)) v.nivaLage = 'bana';
    const max = HP.banor.REGLER.nivaer;
    const heltal = (x, def) => (Number.isInteger(x) && x >= 1 && x <= max ? x : def);
    v.niva = heltal(v.niva, 2);
    v.nivaMin = heltal(v.nivaMin, 1);
    v.nivaMax = heltal(v.nivaMax, max);
    if (v.nivaMin > v.nivaMax) [v.nivaMin, v.nivaMax] = [v.nivaMax, v.nivaMin];
    if (!ANTAL_VAL.includes(v.antal)) v.antal = 0;
    return v;
  }

  /** Valen som filter till valj(). */
  function filterFranVal(val, del) {
    const v = normaliseraVal(val, del);
    return { del, delprovLista: v.delprov, omraden: v.omraden, nivaLage: v.nivaLage, niva: v.niva, nivaMin: v.nivaMin, nivaMax: v.nivaMax };
  }

  /** Kort beskrivning av valen, t.ex. "KVA · Olikheter · Nivå 3 · 20 uppgifter". */
  function beskrivVal(val, del) {
    const v = normaliseraVal(val, del);
    const delar = [v.delprov.length ? v.delprov.join(' + ') : 'Alla delprov'];
    if (v.omraden.length === 1 || v.omraden.length === 2) delar.push(v.omraden.map((k) => HP.OMRADEN[k.split('|')[1]]).join(', '));
    else if (v.omraden.length > 2) delar.push(`${v.omraden.length} områden`);
    delar.push(v.nivaLage === 'fast' ? `Nivå ${v.niva}` : v.nivaLage === 'intervall' ? (v.nivaMin === v.nivaMax ? `Nivå ${v.nivaMin}` : `Nivå ${v.nivaMin}–${v.nivaMax}`) : 'Följer banan');
    if (v.antal) delar.push(`${v.antal} uppgifter`);
    return delar.join(' · ');
  }

  HP.adaptiv = {
    REGLER, REF_TID, ANTAL_VAL, poang, beharskning, banaNiva, nivaEnligtLage, repetitioner, varRepetition, omradesVikter, valj, omradeNyckel,
    matchar, svagaste, standardVal, normaliseraVal, filterFranVal, beskrivVal,
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
