/*
 * Gränssnittet: välj träning, visa uppgifter, rätta, visa statistik.
 */
(function () {
  'use strict';
  const HP = window.HP;
  const $ = (s) => document.querySelector(s);
  const BOKSTAV = ['A', 'B', 'C', 'D', 'E'];
  const NIVA_NAMN = { 1: 'Lätt', 2: 'Medel', 3: 'HP-medel', 4: 'HP-svår' };
  const SETTINGS_KEY = 'hp-plattform:installningar';
  const SMART_KEY = 'hp-plattform:smart-val'; // valen inför smart träning, per del
  const DEL_KEY = 'hp-plattform:del'; // vald del: 'kvant' (Matte) eller 'verbal' (Svenska)
  const pct = (x) => `${Math.round(x * 100)} %`;

  const state = {
    view: 'start',
    filter: loadSettings(),
    task: null,
    svarat: false,
    start: 0,
    session: { antal: 0, ratt: 0 },
    senasteMall: null,
    smart: null, // { filter, antal } när smart träning är igång
    skal: null, // varför uppgiften valdes (smart träning)
    smartVal: null, // valen inför smart träning (sparas per del)
    del: 'kvant',
    kontroller: [], // uppgiftstyper som ska tillbaka som kontroll (HP.omtag)
    sett: new Set(), // verbala ord/frågor som visats i omgången
  };
  state.del = laddaDel();
  state.smartVal = laddaSmartVal(state.del);

  function laddaDel() {
    try {
      const d = localStorage.getItem(DEL_KEY);
      if (HP.DELAR[d]) return d;
    } catch (e) {
      /* standard nedan */
    }
    // Första gången: utgå från senast valda delprov
    return HP.delFor(state.filter.delprov) || 'kvant';
  }

  /** Byter del. Påverkar bara vad som visas – ingen statistik ändras. */
  function valjDel(del, vy) {
    if (!HP.DELAR[del]) return;
    state.del = del;
    try {
      localStorage.setItem(DEL_KEY, del);
    } catch (e) {
      /* ignoreras */
    }
    if (HP.delFor(state.filter.delprov) !== del) state.filter = { delprov: '', omrade: '', niva: 0 };
    state.smartVal = laddaSmartVal(del);
    if (vy !== false) show(vy || (['start', 'prov-start', 'genomgangar', 'statistik'].includes(state.view) ? state.view : 'start'));
  }

  // ---------- Val inför smart träning (sparas per del) ----------
  function allaSmartVal() {
    try {
      const v = JSON.parse(localStorage.getItem(SMART_KEY) || '{}');
      return v && typeof v === 'object' ? v : {};
    } catch (e) {
      return {};
    }
  }
  function laddaSmartVal(del) {
    return HP.adaptiv.normaliseraVal(allaSmartVal()[del], del);
  }
  function sparaSmartVal() {
    try {
      localStorage.setItem(SMART_KEY, JSON.stringify({ ...allaSmartVal(), [state.del]: state.smartVal }));
    } catch (e) {
      /* ignoreras */
    }
  }

  // ---------- Inställningar ----------
  function loadSettings() {
    const def = { delprov: '', omrade: '', niva: 0 };
    try {
      return { ...def, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}') };
    } catch (e) {
      return def;
    }
  }

  function saveSettings() {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(state.filter));
    } catch (e) {
      /* ignoreras */
    }
  }

  const filterArgs = () => ({
    delprov: state.filter.delprov || undefined,
    omrade: state.filter.omrade || undefined,
    niva: state.filter.niva || undefined,
    del: state.del,
  });

  // ---------- Vyer ----------
  function show(view) {
    state.view = view;
    document.body.dataset.del = state.del;
    document.body.dataset.vy = view;
    for (const b of document.querySelectorAll('.del-btn')) b.setAttribute('aria-pressed', String(b.dataset.del === state.del));
    const namn = HP.DELAR[state.del].namn;
    const rubrik = { 'start-rubrik': `${namn} – träna`, 'prov-rubrik': `${namn} – prov`, 'gg-rubrik': `${namn} – genomgångar`, 'stat-rubrik': `${namn} – statistik` };
    for (const [id, text] of Object.entries(rubrik)) if ($('#' + id)) $('#' + id).textContent = text;
    for (const el of document.querySelectorAll('[data-view]')) el.hidden = el.dataset.view !== view;
    for (const b of document.querySelectorAll('.nav-btn')) {
      const aktiv =
        b.dataset.goto === view ||
        (['traning', 'ordkort', 'las', 'las-lista', 'smart-val'].includes(view) && b.dataset.goto === 'start') ||
        (view.startsWith('prov') && b.dataset.goto === 'prov-start') ||
        (view === 'genomgang' && b.dataset.goto === 'genomgangar');
      if (aktiv) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    }
    if (view === 'start') renderSetup();
    if (view === 'statistik') renderStats();
    if (vyer[view]) vyer[view]();
    window.scrollTo(0, 0);
  }

  /** Andra moduler (t.ex. provläget) registrerar egna vyer här. */
  const vyer = {};

  // ---------- Välj träning ----------
  function chipGroup(container, options, current, onPick) {
    container.innerHTML = '';
    for (const o of options) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.textContent = o.label;
      b.disabled = !!o.disabled;
      b.setAttribute('aria-pressed', String(o.value === current));
      b.addEventListener('click', () => onPick(o.value));
      container.append(b);
    }
  }

  function renderSetup() {
    const f = state.filter;
    const delprov = HP.DELAR[state.del].delprov.filter((d) => HP.templates.some((t) => t.delprov === d));
    if (f.delprov && !delprov.includes(f.delprov)) f.delprov = '';
    $('#start-lead').textContent = `${HP.DELAR[state.del].lang}: ${HP.DELAR[state.del].delprov.join(', ')}. Uppgifterna skapas på nytt varje gång, så de tar aldrig slut.`;
    $('#ordkort-start').hidden = state.del !== 'verbal';
    $('#las-start').hidden = state.del !== 'verbal';

    chipGroup(
      $('#val-delprov'),
      [{ value: '', label: 'Alla' }, ...delprov.map((d) => ({ value: d, label: d }))],
      f.delprov,
      (v) => {
        f.delprov = v;
        renderSetup();
      }
    );
    $('#val-delprov-namn').textContent = f.delprov ? HP.DELPROV[f.delprov] : `Blandat från alla delprov i ${HP.DELAR[state.del].namn}.`;

    const omraden = [...new Set(HP.findVariants({ delprov: f.delprov || undefined, del: state.del }).map((v) => v.template.omrade))];
    if (f.omrade && !omraden.includes(f.omrade)) f.omrade = '';
    chipGroup(
      $('#val-omrade'),
      [{ value: '', label: 'Alla' }, ...omraden.map((o) => ({ value: o, label: HP.OMRADEN[o] }))],
      f.omrade,
      (v) => {
        f.omrade = v;
        renderSetup();
      }
    );

    renderValdBana();

    const nivaer = [1, 2, 3, 4].map((n) => ({
      value: n,
      label: `${n} · ${NIVA_NAMN[n]}`,
      disabled: HP.findVariants({ delprov: f.delprov || undefined, omrade: f.omrade || undefined, niva: n, del: state.del }).length === 0,
    }));
    if (f.niva && nivaer[f.niva - 1].disabled) f.niva = 0;
    chipGroup($('#val-niva'), [{ value: 0, label: 'Alla' }, ...nivaer], f.niva, (v) => {
      f.niva = v;
      renderSetup();
    });

    const varianter = HP.findVariants(filterArgs());
    const mallar = new Set(varianter.map((v) => v.template.id)).size;
    $('#val-antal').textContent = `${mallar} uppgiftstyper i ${varianter.length} varianter.`;
    $('#starta').disabled = varianter.length === 0;

    const s = HP.progress.stats({ del: state.del });
    $('#idag-sammanfattning').textContent = s.idag.antal
      ? `Idag i ${HP.DELAR[state.del].namn}: ${s.idag.antal} uppgifter, ${pct(s.idag.andel)} rätt.`
      : '';

    // Smart träning: senaste valen och fokus
    $('#smart-val-text').textContent = `Dina val: ${HP.adaptiv.beskrivVal(state.smartVal, state.del)}`;
    const vikter = HP.adaptiv.omradesVikter(HP.progress.all(), HP.adaptiv.filterFranVal(state.smartVal, state.del));
    const svaga = vikter.filter((o) => o.kategori === 'svagt').sort((a, b) => a.beharskning - b.beharskning);
    $('#smart-info').textContent = svaga.length
      ? `Fokus just nu: ${svaga.slice(0, 3).map((o) => HP.OMRADEN[o.omrade] + ' (' + o.delprov + ')').join(', ')}.`
      : s.totalt.antal
        ? 'Inga tydligt svaga områden ännu – blandad träning med repetition.'
        : 'Börja med några uppgifter så lär sig träningen var du behöver öva mest.';

    saveSettings();
  }

  /** Nivåbanan för det valda området, med knapp för att träna på rätt nivå. */
  function renderValdBana() {
    const el = $('#val-bana');
    const f = state.filter;
    const t = f.omrade && HP.templates.find((x) => x.omrade === f.omrade && (!f.delprov || x.delprov === f.delprov));
    el.hidden = !t;
    if (!t) return;
    const st = HP.banor.status(HP.progress.all(), t.delprov, t.omrade);
    const niva = HP.banor.traningsNiva(st);
    el.innerHTML = `<div class="bana-rad">${HP.banor.html(st)}</div>
      <p class="hint">${HP.banor.krav(st, t.delprov)}</p>
      ${st.klar ? '' : `<button type="button" class="btn btn-small" id="trana-bana">Träna på din nivå (${NIVA_NAMN[niva].toLowerCase()})</button>`}`;
    const b = $('#trana-bana');
    if (b) b.addEventListener('click', () => {
      f.niva = niva;
      saveSettings();
      startaTraning();
    });
  }

  function startaTraning() {
    state.smart = null;
    state.session = { antal: 0, ratt: 0 };
    state.senasteMall = null;
    state.kontroller = [];
    show('traning');
    nextTask();
  }

  /** Inställningsrutan innan smart träning: delprov, områden, nivå och antal. */
  function renderSmartVal() {
    const v = (state.smartVal = HP.adaptiv.normaliseraVal(state.smartVal, state.del));
    const uppdatera = (andring) => {
      Object.assign(v, andring);
      state.smartVal = HP.adaptiv.normaliseraVal(v, state.del);
      renderSmartVal();
    };
    const toggla = (lista, x) => (lista.includes(x) ? lista.filter((y) => y !== x) : [...lista, x]);
    const delprov = HP.DELAR[state.del].delprov.filter((d) => HP.templates.some((t) => t.delprov === d));
    $('#sv-rubrik').textContent = `Smart träning – ${HP.DELAR[state.del].namn}`;

    // 1. Delprov (flerval, tomt = alla)
    $('#sv-delprov').innerHTML = '';
    const chip = (label, pressed, onClick, extra = {}) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.textContent = label;
      b.disabled = !!extra.disabled;
      if (extra.data) b.dataset.val = extra.data;
      b.setAttribute('aria-pressed', String(pressed));
      b.addEventListener('click', onClick);
      return b;
    };
    $('#sv-delprov').append(
      chip('Alla', !v.delprov.length, () => uppdatera({ delprov: [] }), { data: '' }),
      ...delprov.map((d) => chip(d, v.delprov.includes(d), () => {
        const ny = toggla(v.delprov, d);
        uppdatera({ delprov: ny.length === delprov.length ? [] : ny });
      }, { data: d }))
    );

    // Områden: "Alla", "Mina 3 svagaste" och ett chip per område, grupperat per delprov
    const filter = { del: state.del, delprovLista: v.delprov };
    const svaga = HP.adaptiv.svagaste(HP.progress.all(), filter, 3).map((o) => o.nyckel);
    const arSvaga = svaga.length > 0 && v.omraden.length === svaga.length && svaga.every((k) => v.omraden.includes(k));
    $('#sv-snabbval').innerHTML = '';
    $('#sv-snabbval').append(
      chip('Alla områden', !v.omraden.length, () => uppdatera({ omraden: [] })),
      chip(svaga.length === 3 || !svaga.length ? 'Mina 3 svagaste' : `Mina ${svaga.length} svagaste`, arSvaga, () => uppdatera({ omraden: svaga }), { disabled: !svaga.length })
    );
    const omr = HP.adaptiv.omradesVikter([], filter);
    const grupper = [...new Set(omr.map((o) => o.delprov))];
    $('#sv-omraden').innerHTML = '';
    for (const d of grupper) {
      const grupp = document.createElement('div');
      grupp.className = 'sv-grupp';
      if (grupper.length > 1) {
        const h = document.createElement('p');
        h.className = 'sv-grupp-namn';
        h.textContent = d;
        grupp.append(h);
      }
      const rad = document.createElement('div');
      rad.className = 'chips';
      for (const o of omr.filter((x) => x.delprov === d)) {
        rad.append(chip(HP.OMRADEN[o.omrade], v.omraden.includes(o.nyckel), () => {
          const ny = toggla(v.omraden, o.nyckel);
          uppdatera({ omraden: ny.length === omr.length ? [] : ny });
        }, { data: o.nyckel }));
      }
      grupp.append(rad);
      $('#sv-omraden').append(grupp);
    }
    $('#sv-omraden-info').textContent = svaga.length
      ? `Dina svagaste just nu: ${svaga.map((k) => HP.OMRADEN[k.split('|')[1]]).join(', ')}.`
      : 'Gör några uppgifter först, så kan du välja dina svagaste områden.';

    // 2. Nivå
    $('#sv-nivalage').innerHTML = '';
    $('#sv-nivalage').append(
      ...[['bana', 'Följ banan'], ['fast', 'Fast nivå'], ['intervall', 'Intervall']].map(([l, namn]) => chip(namn, v.nivaLage === l, () => uppdatera({ nivaLage: l }), { data: l }))
    );
    const nivaChips = (el, vald, onPick) => {
      el.innerHTML = '';
      for (let k = 1; k <= HP.banor.REGLER.nivaer; k++) el.append(chip(String(k), k === vald, () => onPick(k), { data: String(k) }));
    };
    $('#sv-fast').hidden = v.nivaLage !== 'fast';
    $('#sv-intervall').hidden = v.nivaLage !== 'intervall';
    nivaChips($('#sv-niva'), v.niva, (k) => uppdatera({ niva: k }));
    nivaChips($('#sv-min'), v.nivaMin, (k) => uppdatera({ nivaMin: k, nivaMax: Math.max(k, v.nivaMax) }));
    nivaChips($('#sv-max'), v.nivaMax, (k) => uppdatera({ nivaMax: k, nivaMin: Math.min(k, v.nivaMin) }));
    $('#sv-niva-info').textContent = {
      bana: 'Som vanligt: oftast din nivå i varje område, ibland en nivå över (20 %) eller under (10 %).',
      fast: `Alla uppgifter på nivå ${v.niva} (${HP.banor.NAMN[v.niva].toLowerCase()}), oavsett var du är i banan.`,
      intervall: `Följer din bana men håller sig inom nivå ${v.nivaMin}–${v.nivaMax}.`,
    }[v.nivaLage];

    // 3. Antal
    $('#sv-antal').innerHTML = '';
    $('#sv-antal').append(...HP.adaptiv.ANTAL_VAL.map((n) => chip(n ? String(n) : 'Obegränsat', v.antal === n, () => uppdatera({ antal: n }), { data: String(n) })));

    const antalMallar = HP.templates.filter((t) => HP.adaptiv.matchar(t, HP.adaptiv.filterFranVal(v, state.del))).length;
    $('#sv-sammanfattning').textContent = HP.adaptiv.beskrivVal(v, state.del);
    $('#sv-starta').disabled = antalMallar === 0;
  }

  function startaSmart() {
    state.smartVal = HP.adaptiv.normaliseraVal(state.smartVal, state.del);
    sparaSmartVal();
    state.smart = { ...HP.adaptiv.filterFranVal(state.smartVal, state.del), antal: state.smartVal.antal, text: HP.adaptiv.beskrivVal(state.smartVal, state.del) };
    state.session = { antal: 0, ratt: 0 };
    state.kontroller = [];
    state.senasteMall = null;
    show('traning');
    nextTask();
  }

  // ---------- Uppgift ----------

  /** Frågan som HTML (fråga + figur för XYZ, info + figur + kvantiteter för KVA). */
  function uppgiftHtml(t, opt = {}) {
    if (t.delprov === 'KVA') {
      return `
        ${t.info ? `<p class="kva-info">${t.info}</p>` : ''}
        ${t.figur}
        <div class="kva-grid">
          <div class="kva-cell"><div class="kva-label">Kvantitet I</div><div class="kva-value">${t.kvantitetI}</div></div>
          <div class="kva-cell"><div class="kva-label">Kvantitet II</div><div class="kva-value">${t.kvantitetII}</div></div>
        </div>`;
    }
    if (t.delprov === 'NOG') {
      return `<p class="fraga">${t.fraga}</p>${t.info ? `<p class="kva-info">${t.info}</p>` : ''}${t.figur}
        <ol class="nog-pastaenden">
          <li><span class="nog-nr">(1)</span> ${t.pastaende1}</li>
          <li><span class="nog-nr">(2)</span> ${t.pastaende2}</li>
        </ol>
        <p class="nog-rubrik">Tillräcklig information för lösningen erhålls</p>`;
    }
    if (t.lasText) {
      // LÄS (och senare ELF): texten och frågan, med växlare på mobil. I resultatvyer visas texten hopfälld.
      if (opt.kompakt) return `<details class="las-hopfalld"><summary>Visa texten</summary><div class="las-text">${t.lasText}</div></details><p class="fraga">${t.fraga}</p>`;
      return `${HP.lasUI ? HP.lasUI.vaxlareHtml() : ''}<div class="las-text">${t.lasText}</div><p class="fraga">${t.fraga}</p>`;
    }
    if (t.delprov === 'MEK') return `<p class="ord-instruktion">Vilket alternativ passar bäst i ${(t.fraga.match(/mek-lucka/g) || []).length > 1 ? 'luckorna' : 'luckan'}?</p>${t.fraga}`;
    if (t.delprov === 'ORD') return `<p class="ord-instruktion">Vilket alternativ betyder ungefär samma sak?</p><p class="ord-ord">${t.fraga}</p>`;
    if (t.diagram) return `${t.diagram}<p class="fraga">${t.fraga}</p>`;
    return `<p class="fraga">${t.fraga}</p>${t.figur}`;
  }

  /** Index för tangent 1–5 / A–E, eller undefined. */
  function tangentIndex(key, antal) {
    const i = { 1: 0, 2: 1, 3: 2, 4: 3, 5: 4, a: 0, b: 1, c: 2, d: 3, e: 4 }[key];
    return i !== undefined && i < antal ? i : undefined;
  }

  /** Svarsalternativen som <li>-knappar. klass(i) kan ge extra klasser per alternativ. */
  function alternativHtml(t, klass = () => '') {
    return t.alternativ
      .map(
        (a, i) => `<li><button type="button" class="alt ${klass(i)}" data-i="${i}">
          <span class="alt-letter">${BOKSTAV[i]}</span><span class="alt-text">${a.html}</span></button></li>`
      )
      .join('');
  }

  /** Länkar "Se genomgången" för en uppgift (områdets genomgång och delprovets strategi). */
  function genomgangLankar(t) {
    const lista = HP.genomgang ? HP.genomgang.forUppgift(t) : [];
    if (!lista.length) return '';
    return `<p class="se-genomgang">Se genomgången: ${lista
      .map((g) => `<button type="button" class="lank-knapp" data-visa-genomgang="${g.id}">${g.titel}</button>`)
      .join(' · ')}</p>`;
  }

  /** Startar träning direkt på ett område (från en genomgång). */
  function tranaPa(filter = {}) {
    const del = HP.delFor(filter.delprov) || HP.delFor((HP.templates.find((t) => t.omrade === filter.omrade) || {}).delprov);
    if (del) state.del = del;
    state.filter = { delprov: filter.delprov || '', omrade: filter.omrade || '', niva: 0 };
    saveSettings();
    startaTraning();
  }

  /** En planerad kontroll av en uppgiftstyp man övat på, om den är på tur. */
  function kontrollPaTur() {
    const { kontroll, lista } = HP.omtag.nastaKontroll(state.kontroller, state.session.antal);
    if (!kontroll) return false;
    state.kontroller = lista;
    const tmpl = HP.getTemplate(kontroll.mall);
    const forra = state.task;
    const t = forra && forra.mall === kontroll.mall ? HP.omtag.tvilling(forra, { niva: kontroll.niva, sett: state.sett }) : HP.generateTask(tmpl, { niva: HP.omtag.nivaFor(tmpl, kontroll.niva) });
    t.omtagTyp = 'kontroll';
    state.task = t;
    state.skal = { typ: 'repetition', text: 'Kontroll: en uppgiftstyp du nyss övade på efter ett fel.' };
    state.senasteMall = t.mall;
    state.svarat = false;
    state.start = performance.now();
    renderTask();
    return true;
  }

  /** "Prova en liknande" / "Prova en lättare": ny uppgift ur samma mall. */
  function omtag(typ) {
    const t0 = state.task;
    const orig = t0.omtagOrig || { mall: t0.mall, niva: t0.niva };
    const t = typ === 'lattare' ? HP.omtag.lattare(t0, { sett: state.sett }) : HP.omtag.tvilling(t0, { sett: state.sett });
    // Finns ingen lättare nivå blir det en ny liknande uppgift – och det sägs rakt ut.
    const ingenLattare = typ === 'lattare' && t.niva >= t0.niva;
    t.omtagTyp = ingenLattare ? 'liknande' : typ;
    t.omtagOrig = orig;
    state.task = t;
    state.skal = ingenLattare ? { typ: 'repetition', text: 'Det finns ingen lättare nivå för den här uppgiftstypen – här är en till liknande.' } : null;
    state.svarat = false;
    state.start = performance.now();
    renderTask();
  }

  /** Smart träning med valt antal: passet är klart. */
  function passKlart() {
    const s = state.session;
    $('#uppgift').hidden = true;
    $('#traning-knappar').hidden = true;
    const el = $('#pass-klart');
    el.hidden = false;
    el.innerHTML = `<h2>Passet är klart!</h2>
      <p class="pass-klart-tal">${s.ratt} av ${s.antal} rätt <span class="hint">(${pct(s.antal ? s.ratt / s.antal : 0)})</span></p>
      <p class="hint">${state.smart.text}</p>
      <div class="knapprad">
        <button type="button" class="btn btn-primary" id="pass-igen">Ett pass till</button>
        <button type="button" class="btn" data-goto="smart-val">Ändra val</button>
        <button type="button" class="btn btn-ghost" data-goto="start">Till start</button>
      </div>`;
    $('#pass-igen').addEventListener('click', startaSmart);
    window.scrollTo(0, 0);
  }

  const passetSlut = () => state.smart && state.smart.antal && state.session.antal >= state.smart.antal;

  function nextTask() {
    if (passetSlut()) return passKlart();
    if (kontrollPaTur()) return;
    if (state.smart) return nextSmart();
    state.skal = null;
    const varianter = HP.findVariants(filterArgs());
    if (!varianter.length) return show('start');
    let pool = varianter.filter((v) => v.template.id !== state.senasteMall);
    if (!pool.length) pool = varianter;

    for (let forsok = 0; forsok < 5; forsok++) {
      const v = pool[Math.floor(Math.random() * pool.length)];
      try {
        state.task = HP.generateTask(v.template, { niva: v.niva });
        state.senasteMall = v.template.id;
        break;
      } catch (e) {
        console.error(e);
      }
    }
    state.svarat = false;
    state.start = performance.now();
    renderTask();
  }

  /** Smart träning: HP.adaptiv väljer mall, nivå och förklaring ur historiken. */
  function nextSmart() {
    const val = HP.adaptiv.valj(HP.progress.all(), HP.createRng(), state.smart);
    state.task = HP.generateTask(val.template, { niva: val.niva });
    state.task.banaNiva = val.bana && val.bana.niva; // nivån i banan (1–5), som valen i smart träning
    state.skal = val.skal;
    state.senasteMall = val.template.id;
    state.svarat = false;
    state.start = performance.now();
    renderTask();
  }

  function renderTask() {
    const t = state.task;
    $('#uppgift').hidden = false;
    $('#traning-knappar').hidden = false;
    $('#pass-klart').hidden = true;
    $('#nasta').textContent = 'Nästa uppgift';
    $('#smart-rad').hidden = !state.smart;
    if (state.smart) $('#smart-rad-text').textContent = state.smart.text;
    const skal = $('#uppgift-skal');
    skal.hidden = !state.skal;
    if (state.skal) skal.innerHTML = `<span class="skal-ikon" aria-hidden="true">${state.skal.bana === 'utmaning' ? '▲' : state.skal.typ === 'repetition' || state.skal.bana === 'repetition' ? '↻' : '◎'}</span> ${state.skal.text}`;
    const OMTAG_ETIKETT = { liknande: 'Liknande uppgift', lattare: 'Lättare variant', kontroll: 'Kontroll' };
    $('#uppgift-meta').innerHTML =
      (t.omtagTyp ? `<span class="tag tag-omtag">${OMTAG_ETIKETT[t.omtagTyp]}</span>` : '') +
      [t.delprov, HP.OMRADEN[t.omrade], t.banaNiva ? `Nivå ${t.banaNiva} · ${HP.banor.NAMN[t.banaNiva]}` : `Nivå ${t.niva} · ${NIVA_NAMN[t.niva]}`].map((s) => `<span class="tag">${s}</span>`).join('');
    if (t.params && t.params.id && HP.getTemplate(t.mall).verbal) state.sett.add(t.params.id);

    $('#uppgift-text').innerHTML = uppgiftHtml(t);
    if (t.lasText && HP.lasUI) HP.lasUI.koppla($('#uppgift'), t.params.text);
    else $('#uppgift').classList.remove('las-lage');

    const ol = $('#uppgift-alternativ');
    ol.innerHTML = alternativHtml(t);
    for (const b of ol.querySelectorAll('.alt')) b.addEventListener('click', () => answer(Number(b.dataset.i)));

    $('#uppgift-feedback').hidden = true;
    $('#nasta').hidden = true;
    renderSession();
    document.activeElement && document.activeElement.blur();
    window.scrollTo(0, 0);
  }

  function renderSession() {
    const s = state.session;
    const max = state.smart && state.smart.antal;
    if (max) $('#session').textContent = `${Math.min(s.antal, max)} av ${max} klara · ${s.ratt} rätt`;
    else $('#session').textContent = s.antal ? `${s.ratt} av ${s.antal} rätt` : 'Ny omgång';
  }

  /** Kort markering när en nivå i banan klaras – ingen animation, försvinner av sig själv. */
  let nivaKlarTimer = null;
  function visaNivaKlar(t, niva) {
    if (!niva) return;
    const el = $('#niva-klar');
    el.innerHTML = `<strong>★ Nivå ${niva} klar!</strong> ${HP.OMRADEN[t.omrade]}${niva < HP.banor.REGLER.nivaer ? ` – nivå ${niva + 1} upplåst` : ' – hela banan klar'}`;
    el.hidden = false;
    clearTimeout(nivaKlarTimer);
    nivaKlarTimer = setTimeout(() => (el.hidden = true), 3500);
  }

  /**
   * Efter fel svar: "Så här löser du" med uppgiftens egna steg och en rad om det valda
   * misstaget, och en knapp för att göra om. Fel på en liknande uppgift ger en lättare
   * variant och en tydlig länk till genomgången.
   */
  function felHtml(t, i, tid) {
    const s = HP.omtag.saHarLoser(t, i);
    const verbal = HP.getTemplate(t.mall).verbal;
    const andraFelet = t.omtagTyp === 'liknande';
    const knapp = andraFelet
      ? `<button type="button" class="btn btn-primary" data-omtag="lattare">Prova en lättare variant</button>`
      : `<button type="button" class="btn btn-primary" data-omtag="liknande">Prova en liknande</button>`;
    const lankar = genomgangLankar(t);
    return `<p class="fb-rubrik bad">Fel – rätt svar är ${BOKSTAV[t.rattIndex]}.</p>
      <div class="sa-har">
        <h3>Så här löser du</h3>
        ${HP.omtag.losningHtml(t, s.steg, 'sa-har-steg')}
        ${s.misstag ? `<p class="sa-har-misstag">${s.misstag}</p>` : ''}
      </div>
      ${andraFelet && lankar ? `<div class="omtag-genomgang">${lankar.replace('Se genomgången:', 'Gå igenom området:')}</div>` : ''}
      <div class="knapprad omtag-knappar">${knapp}</div>
      ${t.losning.length > s.steg.length ? `<details class="hela-losningen"><summary>Hela lösningen</summary><ol class="losning">${t.losning.map((x) => `<li>${x}</li>`).join('')}</ol></details>` : ''}
      ${!andraFelet ? lankar : ''}
      <p class="tid">Tid: ${Math.round(tid / 1000)} s${verbal ? '' : ''}</p>`;
  }

  function answer(i) {
    if (state.svarat || !state.task) return;
    state.svarat = true;
    const t = state.task;
    const ok = i === t.rattIndex;
    const tid = performance.now() - state.start;
    const banaFore = HP.banor.status(HP.progress.all(), t.delprov, t.omrade);
    HP.progress.record(t, ok, tid, state.smart ? 'smart' : 'fri');
    visaNivaKlar(t, HP.banor.nyttKlar(banaFore, HP.banor.status(HP.progress.all(), t.delprov, t.omrade)));
    state.session.antal++;
    if (ok) state.session.ratt++;
    renderSession();

    document.querySelectorAll('#uppgift-alternativ .alt').forEach((b, j) => {
      b.disabled = true;
      if (j === t.rattIndex) b.classList.add('ratt');
      else if (j === i) b.classList.add('fel');
      else b.classList.add('nedtonad');
    });

    // Rätt på en liknande/lättare uppgift: uppgiftstypen kommer tillbaka som kontroll.
    let kontrollInfo = '';
    if (ok && (t.omtagTyp === 'liknande' || t.omtagTyp === 'lattare')) {
      state.kontroller = HP.omtag.planeraKontroll(state.kontroller, t.omtagOrig, state.session.antal);
      kontrollInfo = `<p class="omtag-info">Snyggt! Uppgiftstypen kommer tillbaka som kontroll om ca ${HP.omtag.REGLER.kontrollEfter} uppgifter.</p>`;
    }
    const fb = $('#uppgift-feedback');
    fb.innerHTML = ok
      ? `<p class="fb-rubrik ok">Rätt!</p>${kontrollInfo}
        <h3>Lösning</h3>
        ${HP.omtag.losningHtml(t)}
        <p class="tid">Tid: ${Math.round(tid / 1000)} s</p>`
      : felHtml(t, i, tid);
    fb.hidden = false;
    for (const b of fb.querySelectorAll('[data-omtag]')) b.addEventListener('click', () => omtag(b.dataset.omtag));
    if (t.lasText && HP.lasUI) HP.lasUI.kopplaBelagg($('#uppgift'));
    const nasta = $('#nasta');
    if (passetSlut()) nasta.textContent = 'Visa resultat';
    nasta.hidden = false;
    nasta.focus({ preventScroll: true });
  }

  // ---------- Statistik ----------
  /** Översikt över hela provet: båda delarna sida vid sida. */
  function oversiktHtml() {
    const prov = HP.provHistorik.alla();
    const kol = Object.values(HP.DELAR)
      .map((d) => {
        const s = HP.progress.stats({ del: d.id });
        const antalProv = prov.filter((p) => HP.delForProv(p) === d.id || HP.delForProv(p) === 'helt').length;
        return `<button type="button" class="oversikt-del${d.id === state.del ? ' aktiv' : ''}" data-byt-del="${d.id}">
          <span class="oversikt-namn">${d.namn}</span>
          <span class="oversikt-tal">${s.totalt.antal ? pct(s.totalt.andel) : '–'}</span>
          <span class="hint">${s.totalt.antal} uppgifter · ${antalProv} prov</span></button>`;
      })
      .join('');
    const helt = HP.progress.stats();
    return `<div class="card oversikt"><h2>Hela provet</h2>
      <p class="hint">${helt.totalt.antal ? `Totalt ${helt.totalt.antal} uppgifter, ${pct(helt.totalt.andel)} rätt.` : 'Inga uppgifter gjorda än.'} Tryck på en del för att se detaljerna.</p>
      <div class="oversikt-grid">${kol}</div></div>`;
  }

  function renderStats() {
    const s = HP.progress.stats({ del: state.del });
    const el = $('#statistik-innehall');
    // Provhistoriken ritas av provmodulen (js/prov.js) och visas skild från träningen.
    const provHtml = oversiktHtml() + (HP.provStatistikHtml ? HP.provStatistikHtml(state.del) : '');
    if (!s.totalt.antal) {
      el.innerHTML = `${provHtml}<h2 class="sektion">Träning</h2><div class="card empty">Inga träningsuppgifter i ${HP.DELAR[state.del].namn} än.<br><br>
        <button type="button" class="btn btn-primary" data-goto="start">Börja träna</button></div>`;
      return;
    }

    const svagaKeys = new Set(s.svagaste.map((o) => `${o.delprov}|${o.omrade}`));

    const svagHtml = s.svagaste.length
      ? `<ul class="svag-lista">${s.svagaste
          .map(
            (o) => `<li><span><strong>${HP.OMRADEN[o.omrade]}</strong> <span class="hint">(${o.delprov}, ${o.antal} uppgifter)</span></span>
            <span><span class="pct">${pct(o.andel)}</span>
            ${HP.genomgang && HP.genomgang.forOmrade(o.omrade).length ? `<button type="button" class="btn btn-small btn-ghost" data-visa-genomgang="${HP.genomgang.forOmrade(o.omrade)[0].id}">Genomgång</button>` : ''}
            <button type="button" class="btn btn-small" data-trana="${o.delprov}|${o.omrade}">Träna</button></span></li>`
          )
          .join('')}</ul>`
      : `<p class="hint">Gör minst ${s.minForsokSvagast} uppgifter inom ett område så visas dina svagaste områden här.</p>`;

    const delprovHtml = Object.entries(s.perDelprov)
      .map(
        ([d, b]) => `<div class="bar-row"><span class="namn">${d}<small>${b.antal} uppgifter</small></span>
          <span class="bar"><span style="width:${b.andel * 100}%"></span></span><span class="pct">${pct(b.andel)}</span></div>`
      )
      .join('');

    const omradeHtml = s.omraden
      .map((o) => {
        const svag = svagaKeys.has(`${o.delprov}|${o.omrade}`);
        return `<div class="bar-row${svag ? ' svag' : ''}">
          <span class="namn">${HP.OMRADEN[o.omrade]}${svag ? '<span class="badge">Svag</span>' : ''}<small>${o.delprov} · ${o.antal} st</small>${HP.banor.html(HP.banor.status(HP.progress.all(), o.delprov, o.omrade), { kort: true })}</span>
          <span class="bar"><span style="width:${o.andel * 100}%"></span></span><span class="pct">${pct(o.andel)}</span></div>`;
      })
      .join('');

    const maxDag = Math.max(1, ...s.historik.map((d) => d.antal));
    const histHtml = s.historik
      .map((d) => {
        const h = (d.antal / maxDag) * 100;
        const r = d.antal ? (d.ratt / d.antal) * 100 : 0;
        const [, m, dag] = d.datum.split('-');
        const titel = d.antal ? `${d.datum}: ${d.antal} uppgifter, ${d.ratt} rätt` : `${d.datum}: inga uppgifter`;
        return `<div class="dag" title="${titel}"><div class="dag-stapel" style="height:${h}%"><span style="height:${r}%"></span></div>
          <span class="dag-etikett">${Number(dag)}/${Number(m)}</span></div>`;
      })
      .join('');

    const snittTid = s.totalt.antal ? Math.round(s.totalt.tidMs / s.totalt.antal / 1000) : 0;

    el.innerHTML = `${provHtml}
      <h2 class="sektion">Träning</h2>
      <div class="stat-grid">
        <div class="stat"><div class="stat-value">${s.totalt.antal}</div><div class="stat-label">uppgifter</div></div>
        <div class="stat"><div class="stat-value">${pct(s.totalt.andel)}</div><div class="stat-label">rätt totalt</div></div>
        <div class="stat"><div class="stat-value">${snittTid} s</div><div class="stat-label">snittid</div></div>
      </div>

      <div class="card svag-card"><h2>Svagaste områden</h2>${svagHtml}</div>
      <div class="card"><h2>Per delprov</h2>${delprovHtml}</div>
      <div class="card"><h2>Per område</h2>${omradeHtml}</div>
      <div class="card"><h2>Senaste 14 dagarna</h2>
        <div class="historik">${histHtml}</div>
        <p class="legend">Stapelhöjd = antal uppgifter<i style="background:var(--accent)"></i>rätt<i style="background:var(--surface-2)"></i>fel</p>
      </div>
      <p class="center"><button type="button" class="btn btn-small btn-ghost btn-danger" id="nollstall">Nollställ all träningsstatistik (båda delarna)</button></p>`;

    for (const b of el.querySelectorAll('[data-trana]')) {
      b.addEventListener('click', () => {
        const [delprov, omrade] = b.dataset.trana.split('|');
        state.del = HP.delFor(delprov) || state.del;
        state.filter = { delprov, omrade, niva: 0 };
        saveSettings();
        startaTraning();
      });
    }
    $('#nollstall').addEventListener('click', () => {
      if (window.confirm('Vill du radera all träningsstatistik? Provhistoriken påverkas inte. Det går inte att ångra.')) {
        HP.progress.reset();
        renderStats();
      }
    });
  }

  // ---------- Händelser ----------
  document.addEventListener('click', (e) => {
    const g = e.target.closest('[data-goto]');
    if (!g) return;
    e.preventDefault();
    show(g.dataset.goto);
  });

  document.addEventListener('click', (e) => {
    const b = e.target.closest('.del-btn, [data-byt-del]');
    if (!b) return;
    valjDel(b.dataset.del || b.dataset.bytDel);
  });

  $('#starta').addEventListener('click', startaTraning);
  $('#starta-smart').addEventListener('click', () => show('smart-val'));
  $('#sv-starta').addEventListener('click', startaSmart);
  $('#sv-aterstall').addEventListener('click', () => {
    state.smartVal = HP.adaptiv.standardVal();
    sparaSmartVal();
    renderSmartVal();
  });
  vyer['smart-val'] = renderSmartVal;
  $('#nasta').addEventListener('click', nextTask);

  document.addEventListener('keydown', (e) => {
    if (state.view !== 'traning' || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (k === 't' && state.task && state.task.lasText) {
      e.preventDefault();
      const b = document.querySelector(`#uppgift [data-las-flik]:not([aria-pressed="true"])`);
      if (b) b.click();
      return;
    }
    const idx = state.task ? tangentIndex(k, state.task.alternativ.length) : undefined;
    if (idx !== undefined && !state.svarat) {
      e.preventDefault();
      answer(idx);
    } else if (k === 'l' && state.svarat) {
      const b = document.querySelector('#uppgift-feedback [data-omtag]');
      if (b) {
        e.preventDefault();
        b.click();
      }
    } else if (k === 'enter' && state.svarat) {
      e.preventDefault();
      nextTask();
    }
  });

  HP.app = {
    tranaPa,
    get filter() {
      return state.filter;
    },
    get uppgift() {
      return state.task;
    },
    valjDel,
    get del() {
      return state.del;
    },
    genomgangLankar,
    show,
    vyer,
    uppgiftHtml,
    alternativHtml,
    tangentIndex,
    BOKSTAV,
    NIVA_NAMN,
    pct,
    get view() {
      return state.view;
    },
  };

  show('start');
})();
