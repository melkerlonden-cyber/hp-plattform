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
  };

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
  });

  // ---------- Vyer ----------
  function show(view) {
    state.view = view;
    for (const el of document.querySelectorAll('[data-view]')) el.hidden = el.dataset.view !== view;
    for (const b of document.querySelectorAll('.nav-btn')) {
      const aktiv =
        b.dataset.goto === view ||
        ((view === 'traning' || view === 'ordkort') && b.dataset.goto === 'start') ||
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
    const delprov = [...new Set(HP.templates.map((t) => t.delprov))];
    if (f.delprov && !delprov.includes(f.delprov)) f.delprov = '';

    chipGroup(
      $('#val-delprov'),
      [{ value: '', label: 'Alla' }, ...delprov.map((d) => ({ value: d, label: d }))],
      f.delprov,
      (v) => {
        f.delprov = v;
        renderSetup();
      }
    );
    $('#val-delprov-namn').textContent = f.delprov ? HP.DELPROV[f.delprov] : 'Blandat från alla delprov.';

    const omraden = [...new Set(HP.findVariants({ delprov: f.delprov || undefined }).map((v) => v.template.omrade))];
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

    const nivaer = [1, 2, 3].map((n) => ({
      value: n,
      label: `${n} · ${NIVA_NAMN[n]}`,
      disabled: HP.findVariants({ delprov: f.delprov || undefined, omrade: f.omrade || undefined, niva: n }).length === 0,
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

    const s = HP.progress.stats();
    $('#idag-sammanfattning').textContent = s.idag.antal
      ? `Idag: ${s.idag.antal} uppgifter, ${pct(s.idag.andel)} rätt.`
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
    const vikter = HP.adaptiv.omradesVikter(HP.progress.all(), { delprov: state.smartDelprov || undefined });
    const svaga = vikter.filter((o) => o.kategori === 'svagt').sort((a, b) => a.beharskning - b.beharskning);
    $('#smart-info').textContent = svaga.length
      ? `Fokus just nu: ${svaga.slice(0, 3).map((o) => HP.OMRADEN[o.omrade] + ' (' + o.delprov + ')').join(', ')}.`
      : HP.progress.all().length
        ? 'Inga tydligt svaga områden ännu – blandad träning med repetition.'
        : 'Börja med några uppgifter så lär sig träningen var du behöver öva mest.';

    saveSettings();
  }

  function startaTraning() {
    state.smart = null;
    state.session = { antal: 0, ratt: 0 };
    state.senasteMall = null;
    show('traning');
    nextTask();
  }

  function startaSmart() {
    state.smart = { delprov: state.smartDelprov || undefined };
    state.session = { antal: 0, ratt: 0 };
    state.senasteMall = null;
    show('traning');
    nextTask();
  }

  // ---------- Uppgift ----------

  /** Frågan som HTML (fråga + figur för XYZ, info + figur + kvantiteter för KVA). */
  function uppgiftHtml(t) {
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
    state.filter = { delprov: filter.delprov || '', omrade: filter.omrade || '', niva: 0 };
    saveSettings();
    startaTraning();
  }

  function nextTask() {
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
    if (state.skal) skal.innerHTML = `<span class="skal-ikon" aria-hidden="true">${state.skal.typ === 'repetition' ? '↻' : '◎'}</span> ${state.skal.text}`;
    $('#uppgift-meta').innerHTML = [t.delprov, HP.OMRADEN[t.omrade], `Nivå ${t.niva} · ${NIVA_NAMN[t.niva]}`]
      .map((s) => `<span class="tag">${s}</span>`)
      .join('');

    $('#uppgift-text').innerHTML = uppgiftHtml(t);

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

  function answer(i) {
    if (state.svarat || !state.task) return;
    state.svarat = true;
    const t = state.task;
    const ok = i === t.rattIndex;
    const tid = performance.now() - state.start;
    HP.progress.record(t, ok, tid, state.smart ? 'smart' : 'fri');
    state.session.antal++;
    if (ok) state.session.ratt++;
    renderSession();

    document.querySelectorAll('#uppgift-alternativ .alt').forEach((b, j) => {
      b.disabled = true;
      if (j === t.rattIndex) b.classList.add('ratt');
      else if (j === i) b.classList.add('fel');
      else b.classList.add('nedtonad');
    });

    const vald = t.alternativ[i];
    const fb = $('#uppgift-feedback');
    fb.innerHTML = `
      <p class="fb-rubrik ${ok ? 'ok' : 'bad'}">${ok ? 'Rätt!' : `Fel – rätt svar är ${BOKSTAV[t.rattIndex]}.`}</p>
      ${!ok && vald.misstag ? (HP.getTemplate(t.mall).verbal ? `<p class="misstag"><strong>Du valde ”${vald.html}”:</strong> ${vald.misstag}</p>` : `<p class="misstag"><strong>Vanligt misstag:</strong> ${vald.misstag}</p>`) : ''}
      <h3>Lösning</h3>
      <ol class="losning">${t.losning.map((s) => `<li>${s}</li>`).join('')}</ol>
      ${ok ? '' : genomgangLankar(t)}
      <p class="tid">Tid: ${Math.round(tid / 1000)} s</p>`;
    fb.hidden = false;
    const nasta = $('#nasta');
    nasta.hidden = false;
    nasta.focus({ preventScroll: true });
  }

  // ---------- Statistik ----------
  function renderStats() {
    const s = HP.progress.stats();
    const el = $('#statistik-innehall');
    // Provhistoriken ritas av provmodulen (js/prov.js) och visas skild från träningen.
    const provHtml = HP.provStatistikHtml ? HP.provStatistikHtml() : '';
    if (!s.totalt.antal) {
      el.innerHTML = `${provHtml}<h2 class="sektion">Träning</h2><div class="card empty">Inga träningsuppgifter gjorda än.<br><br>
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
          <span class="namn">${HP.OMRADEN[o.omrade]}${svag ? '<span class="badge">Svag</span>' : ''}<small>${o.delprov} · ${o.antal} st</small></span>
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
      <p class="center"><button type="button" class="btn btn-small btn-ghost btn-danger" id="nollstall">Nollställ träningsstatistik</button></p>`;

    for (const b of el.querySelectorAll('[data-trana]')) {
      b.addEventListener('click', () => {
        const [delprov, omrade] = b.dataset.trana.split('|');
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

  $('#starta').addEventListener('click', startaTraning);
  $('#starta-smart').addEventListener('click', startaSmart);
  $('#nasta').addEventListener('click', nextTask);

  document.addEventListener('keydown', (e) => {
    if (state.view !== 'traning' || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase();
    const idx = state.task ? tangentIndex(k, state.task.alternativ.length) : undefined;
    if (idx !== undefined && !state.svarat) {
      e.preventDefault();
      answer(idx);
    } else if (k === 'enter' && state.svarat) {
      e.preventDefault();
      nextTask();
    }
  });

  HP.app = {
    tranaPa,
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
