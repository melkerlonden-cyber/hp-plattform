/*
 * Gränssnittet: välj träning, visa uppgifter, rätta, visa statistik.
 */
(function () {
  'use strict';
  const HP = window.HP;
  const $ = (s) => document.querySelector(s);
  const BOKSTAV = ['A', 'B', 'C', 'D', 'E'];
  const NIVA_NAMN = { 1: 'Lätt', 2: 'Medel', 3: 'Svår' };
  const SETTINGS_KEY = 'hp-plattform:installningar';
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
    smart: null, // { delprov } när smart träning är igång
    skal: null, // varför uppgiften valdes (smart träning)
    smartDelprov: '',
    del: 'kvant',
    kontroller: [], // uppgiftstyper som ska tillbaka som kontroll (HP.omtag)
    sett: new Set(), // verbala ord/frågor som visats i omgången
  };
  state.del = laddaDel();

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
    if (state.smartDelprov && HP.delFor(state.smartDelprov) !== del) state.smartDelprov = '';
    if (vy !== false) show(vy || (['start', 'prov-start', 'genomgangar', 'statistik'].includes(state.view) ? state.view : 'start'));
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
        (['traning', 'ordkort', 'las', 'las-lista'].includes(view) && b.dataset.goto === 'start') ||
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

    const nivaer = [1, 2, 3].map((n) => ({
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

    // Smart träning: valfritt delprov
    chipGroup(
      $('#smart-delprov'),
      [{ value: '', label: 'Alla' }, ...delprov.map((d) => ({ value: d, label: d }))],
      state.smartDelprov,
      (v) => {
        state.smartDelprov = v;
        renderSetup();
      }
    );
    const vikter = HP.adaptiv.omradesVikter(HP.progress.all(), { delprov: state.smartDelprov || undefined, del: state.del });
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

  function startaSmart() {
    state.smart = { delprov: state.smartDelprov || undefined, del: state.del };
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

  function nextTask() {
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
    state.skal = val.skal;
    state.senasteMall = val.template.id;
    state.svarat = false;
    state.start = performance.now();
    renderTask();
  }

  function renderTask() {
    const t = state.task;
    const skal = $('#uppgift-skal');
    skal.hidden = !state.skal;
    if (state.skal) skal.innerHTML = `<span class="skal-ikon" aria-hidden="true">${state.skal.bana === 'utmaning' ? '▲' : state.skal.typ === 'repetition' || state.skal.bana === 'repetition' ? '↻' : '◎'}</span> ${state.skal.text}`;
    const OMTAG_ETIKETT = { liknande: 'Liknande uppgift', lattare: 'Lättare variant', kontroll: 'Kontroll' };
    $('#uppgift-meta').innerHTML =
      (t.omtagTyp ? `<span class="tag tag-omtag">${OMTAG_ETIKETT[t.omtagTyp]}</span>` : '') +
      [t.delprov, HP.OMRADEN[t.omrade], `Nivå ${t.niva} · ${NIVA_NAMN[t.niva]}`].map((s) => `<span class="tag">${s}</span>`).join('');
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
    $('#session').textContent = s.antal ? `${s.ratt} av ${s.antal} rätt` : 'Ny omgång';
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
        <ol class="sa-har-steg">${s.steg.map((x) => `<li>${x}</li>`).join('')}</ol>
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
        <ol class="losning">${t.losning.map((s) => `<li>${s}</li>`).join('')}</ol>
        <p class="tid">Tid: ${Math.round(tid / 1000)} s</p>`
      : felHtml(t, i, tid);
    fb.hidden = false;
    for (const b of fb.querySelectorAll('[data-omtag]')) b.addEventListener('click', () => omtag(b.dataset.omtag));
    if (t.lasText && HP.lasUI) HP.lasUI.kopplaBelagg($('#uppgift'));
    const nasta = $('#nasta');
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
  $('#starta-smart').addEventListener('click', startaSmart);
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
