/*
 * Motorn: kör en mall och bygger en färdig uppgift med svarsalternativ.
 *
 * XYZ-mallar returnerar från generate(rng, niva):
 *   { fraga, ratt, distraktorer: [{ varde, misstag }], fyllnad?, losning: [],
 *     params, enhet?, maxDecimaler?, min?, max?, kannaIgen?, snabbvag? }
 *
 * Valfritt för alla mallar:
 *   kannaIgen: { text, ordning }  – hur man känner igen typen (visas före uträkningen);
 *                                    ordning: true/false/null = spelar ordningen roll
 *   snabbvag:  { metod, steg: [] } – den snabba HP-vägen, visas före den fullständiga
 *                                    uträkningen; varje metod verifieras i test/snabbvag-kontroller.js
 *
 * KVA-mallar returnerar:
 *   { info, kvantitetI, kvantitetII, ratt: 'A'|'B'|'C'|'D', losning: [], params }
 *
 * Ett värde (ratt/varde) kan vara:
 *   - ett tal (number), som avrundas och måste vara "snyggt"
 *   - ett bråk (HP.Frac)
 *   - ett objekt { key, html, num? } för uttryck som 2⁵ eller 25π
 *   - en funktion som returnerar något av ovanstående (körs i try/catch,
 *     så att t.ex. division med 0 i en distraktor bara hoppas över)
 */
(function (root) {
  'use strict';
  const HP = (root.HP = root.HP || {});
  const { Frac, fmt } = HP;

  const ANTAL_ALTERNATIV = 4;
  const BOKSTAVER = ['A', 'B', 'C', 'D'];

  HP.KVA_ALTERNATIV = [
    'I är större än II',
    'II är större än I',
    'I är lika med II',
    'informationen är otillräcklig',
  ];

  const NOG_BOKSTAVER = ['A', 'B', 'C', 'D', 'E'];
  HP.NOG_ALTERNATIV = [
    'i (1) men ej i (2)',
    'i (2) men ej i (1)',
    'i (1) tillsammans med (2)',
    'i (1) och (2) var för sig',
    'ej genom de båda påståendena',
  ];

  function numKey(x) {
    return 'n:' + Math.round(x * 1e9) / 1e9;
  }

  function isNice(x, maxDec) {
    if (!Number.isFinite(x)) return false;
    const s = x * 10 ** maxDec;
    return Math.abs(s - Math.round(s)) < 1e-6;
  }

  /** Gör om ett värde till { key, html, num, needsNice }. */
  function toOption(v, maxDec) {
    if (typeof v === 'function') v = v();
    if (v instanceof Frac) {
      return { key: numKey(v.toNumber()), html: fmt.frac(v), num: v.toNumber(), needsNice: false };
    }
    if (typeof v === 'number') {
      return { key: numKey(v), html: fmt.num(v, maxDec), num: v, needsNice: true };
    }
    if (v && typeof v === 'object' && 'key' in v && 'html' in v) {
      return { key: String(v.key), html: v.html, num: v.num, needsNice: false };
    }
    throw new Error('Okänt värdeformat: ' + String(v));
  }

  /** Avrundar till 1, 2 eller 5 gånger en tiopotens. */
  function niceStep(x) {
    if (x <= 1) return 1;
    const p = 10 ** Math.floor(Math.log10(x));
    const m = x / p;
    return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p;
  }

  /** Reservkandidater när mallens egna distraktorer inte räcker. */
  function defaultFill(ratt, maxDec) {
    if (typeof ratt === 'function') ratt = ratt();
    if (ratt instanceof Frac) {
      const c = [ratt.add(1), ratt.sub(1), ratt.mul(2), ratt.neg()];
      if (ratt.n !== 0) c.push(ratt.inv());
      c.push(ratt.add(new Frac(1, ratt.d)), ratt.sub(new Frac(1, ratt.d)), ratt.add(2));
      return c;
    }
    if (typeof ratt === 'number') {
      let step;
      if (Number.isInteger(ratt)) step = niceStep(Math.abs(ratt) / 10);
      else {
        let dec = 0;
        while (dec < maxDec && !isNice(ratt, dec)) dec++;
        step = 10 ** -dec;
      }
      return [1, -1, 2, -2, 3, -3, 4, 5].map((k) => ratt + k * step);
    }
    return [];
  }

  function buildXYZ(raw, rng) {
    const maxDec = raw.maxDecimaler ?? 2;
    const maxAbs = raw.maxAbs ?? 1e6;
    const enhet = raw.enhet || '';
    const opts = [];
    const keys = new Set();
    const htmls = new Set();

    const correct = toOption(raw.ratt, maxDec);
    correct.misstag = null;
    opts.push(correct);
    keys.add(correct.key);
    htmls.add(correct.html);

    function accept(value, misstag) {
      if (opts.length >= ANTAL_ALTERNATIV) return;
      let o;
      try {
        o = toOption(value, maxDec);
      } catch (e) {
        return; // t.ex. division med 0 i en distraktor
      }
      if (o.num !== undefined) {
        if (!Number.isFinite(o.num) || Math.abs(o.num) > maxAbs) return;
        if (o.needsNice && !isNice(o.num, maxDec)) return;
        if (raw.min !== undefined && o.num < raw.min) return;
        if (raw.max !== undefined && o.num > raw.max) return;
      }
      if (keys.has(o.key) || htmls.has(o.html)) return;
      o.misstag = misstag || null;
      opts.push(o);
      keys.add(o.key);
      htmls.add(o.html);
    }

    for (const d of raw.distraktorer || []) accept(d.varde, d.misstag);
    for (const v of raw.fyllnad || []) accept(v);
    if (opts.length < ANTAL_ALTERNATIV) for (const v of defaultFill(raw.ratt, maxDec)) accept(v);
    if (opts.length < ANTAL_ALTERNATIV) {
      throw new Error(`gav bara ${opts.length} svarsalternativ`);
    }

    const shuffled = rng.shuffle(opts).map((o) => ({ ...o, html: o.html + enhet }));
    return {
      fraga: raw.fraga,
      alternativ: shuffled,
      rattIndex: shuffled.findIndex((o) => o.key === correct.key),
      rattKey: correct.key,
      maxDecimaler: maxDec,
    };
  }

  /**
   * NOG: en fråga och två påståenden. Mallen returnerar
   *   { fraga, pastaende1, pastaende2, ratt: 'A'..'E', losning, params, figur? }
   */
  function buildNOG(raw) {
    const idx = NOG_BOKSTAVER.indexOf(raw.ratt);
    if (idx < 0) throw new Error(`ogiltigt NOG-svar ${raw.ratt}`);
    return {
      fraga: raw.fraga,
      info: raw.info || '',
      pastaende1: raw.pastaende1,
      pastaende2: raw.pastaende2,
      alternativ: HP.NOG_ALTERNATIV.map((html, i) => ({ key: NOG_BOKSTAVER[i], html, misstag: null })),
      rattIndex: idx,
      rattKey: raw.ratt,
    };
  }

  /**
   * Verbala uppgifter (ORD, MEK, LÄS, ELF): fasta alternativ skrivna för hand.
   *   raw = { fraga, text?, alternativ: [{ html, forklaring }], ratt: index, losning, params }
   * Ordningen blandas med slumpgeneratorn; varje felaktigt alternativ bär sin
   * förklaring (motivering) som "misstag".
   */
  function buildVal(raw, rng) {
    const n = raw.alternativ.length;
    const ordning = rng.shuffle([...Array(n).keys()]);
    const alternativ = ordning.map((i, pos) => ({
      key: NOG_BOKSTAVER[pos],
      html: raw.alternativ[i].html,
      misstag: i === raw.ratt ? null : raw.alternativ[i].forklaring,
    }));
    const rattIndex = ordning.indexOf(raw.ratt);
    return { fraga: raw.fraga, info: raw.info || '', lasText: raw.text || '', alternativ, rattIndex, rattKey: NOG_BOKSTAVER[rattIndex] };
  }

  function buildKVA(raw) {
    const idx = BOKSTAVER.indexOf(raw.ratt);
    if (idx < 0) throw new Error(`ogiltigt KVA-svar ${raw.ratt}`);
    return {
      fraga: raw.fraga || '',
      info: raw.info || '',
      kvantitetI: raw.kvantitetI,
      kvantitetII: raw.kvantitetII,
      alternativ: HP.KVA_ALTERNATIV.map((html, i) => ({ key: BOKSTAVER[i], html, misstag: null })),
      rattIndex: idx,
      rattKey: raw.ratt,
    };
  }

  /**
   * Skapar en uppgift. Samma (mall, nivå, seed) ger alltid samma uppgift.
   * @param {object} template
   * @param {{niva?: number, seed?: number, fraga?: number, version?: number}} opt
   *   fraga: för DTK – vilken av diagrammets frågor (samma seed ger samma diagram)
   *   version: mallens version. Nya uppgifter får den senaste (template.version), sparade
   *   prov sin egen, så att ett gammalt prov återskapas exakt även när mallen ändrats.
   */
  HP.generateTask = function (template, opt = {}) {
    const niva = opt.niva ?? template.nivaer[0];
    const seed = opt.seed ?? HP.randomSeed();
    const version = opt.version ?? template.version ?? 1;
    const rng = HP.createRng(seed);
    const raw = template.generate(rng, niva, { fraga: opt.fraga, version });
    let built;
    try {
      built =
        template.verbal ? buildVal(raw, rng) : template.delprov === 'KVA' ? buildKVA(raw) : template.delprov === 'NOG' ? buildNOG(raw) : buildXYZ(raw, rng);
    } catch (e) {
      e.message = `Mall ${template.id} (nivå ${niva}, seed ${seed}): ${e.message}`;
      throw e;
    }
    // Snabbvägen kan bero på de färdiga alternativen (t.ex. bakvänt) – då är den en funktion.
    const snabbvag = typeof raw.snabbvag === 'function' ? raw.snabbvag(built) : raw.snabbvag || null;
    return {
      mall: template.id,
      titel: template.titel,
      delprov: template.delprov,
      omrade: template.omrade,
      niva,
      seed,
      version,
      ...built,
      figur: raw.figur ? HP.figur.render(raw.figur) : '',
      diagram: raw.diagram ? HP.diagram.render(raw.diagram) : '',
      grupp: raw.grupp != null ? `${template.id}:${seed}` : null,
      fragaIndex: raw.grupp != null ? raw.grupp : null,
      losning: raw.losning || [],
      // Känn igen typen (t.ex. byt plats-testet i kombinatorik): { text, ordning }
      kannaIgen: raw.kannaIgen || null,
      // Snabbväg (HP): { metod, steg: [...] } – verifieras av testet med samma tal
      snabbvag,
      params: raw.params || {},
    };
  };

  /**
   * Snabbväg "testa svarsalternativen bakvänt": sätt in alternativen i tur och ordning
   * (A, B, …) tills ett stämmer. prova(x) → { vl, hl, text } eller null om alternativet inte
   * går att pröva snabbt. Returnerar null om metoden inte fungerar för just den här uppgiften
   * (ett alternativ går inte att pröva, eller fel alternativ råkar stämma).
   */
  HP.snabbBakvant = function (built, intro, prova, opt = {}) {
    const steg = [intro];
    const prov = [];
    for (let i = 0; i < built.alternativ.length; i++) {
      const x = built.alternativ[i].num;
      if (!Number.isFinite(x) || (opt.heltal && !Number.isInteger(x))) return null;
      const r = prova(x);
      if (!r) return null;
      const ok = Math.abs(r.vl - r.hl) < 1e-9;
      if (ok !== (i === built.rattIndex)) return null;
      steg.push(`${BOKSTAVER[i]}: ${opt.namn || 'x'} = ${fmt.num(x)} ger ${r.text} ${ok ? '✓' : '✗'}`);
      prov.push({ bokstav: BOKSTAVER[i], x, vl: r.vl, hl: r.hl, ok });
      if (ok) break;
    }
    steg.push(`Rätt svar: ${BOKSTAVER[built.rattIndex]}`);
    return { metod: 'bakvant', prov, steg };
  };

  /** Tal med tecken framför: +3, −2, 0. */
  HP.medTecken = (x) => (x > 0 ? '+' + fmt.num(x) : x < 0 ? fmt.MINUS + fmt.num(-x) : '0');

  HP.engine = { toOption, numKey, isNice, BOKSTAVER, NOG_BOKSTAVER };
})(typeof globalThis !== 'undefined' ? globalThis : this);
