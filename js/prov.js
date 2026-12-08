/*
 * Provläget: välj pass, gör provet på tid, lämna in, se resultat och genomgång.
 * Provresultat sparas i en egen historik (HP.provHistorik), skild från träningen.
 */
(function () {
  'use strict';
  const HP = window.HP;
  const A = HP.app;
  const ex = HP.exam;
  const hist = HP.provHistorik;
  const $ = (s) => document.querySelector(s);
  const B = A.BOKSTAV;

  const LANG_TID_FAKTOR = 2; // "mycket mer tid än snittet" = minst dubbla snittet …
  const LANG_TID_MIN_MS = 20000; // … och minst 20 sekunder

  /** Pågående prov: { pass, seed, refs, tasks, svar, markerad, tidMs, aktuell, startad, deadline } */
  let P = null;
  let segmentStart = 0;
  let segmentAktivt = false;
  let visatResultat = null;
  let timer = null;

  const mmss = (ms) => {
    const s = Math.max(0, Math.ceil(ms / 1000));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  };
  const tidText = (ms) => {
    const s = Math.round(ms / 1000);
    return s >= 60 ? `${Math.floor(s / 60)} min ${s % 60} s` : `${s} s`;
  };
  const datum = (t) => new Date(t).toLocaleDateString('sv-SE', { day: 'numeric', month: 'short', year: 'numeric' });
  const klockslag = (t) => new Date(t).toLocaleTimeString('sv-SE', { hour: '2-digit', minute: '2-digit' });
  const antalUppg = (delar) => Object.values(delar).reduce((a, b) => a + (b || 0), 0);
  const delarText = (delar) =>
    ex.ORDNING.filter((d) => delar[d])
      .map((d) => `${delar[d]} ${d}`)
      .join(', ');

  // ---------- Avsnitt (helt prov: kvantdel, paus, verbaldel) ----------
  /** Avsnitten i ett pågående prov. Äldre sparade prov saknar avsnitt och har ett enda. */
  const avsnitt = (p) => p.sektioner || [{ namn: p.pass.namn, fran: 0, till: p.refs.length, minuter: p.pass.minuter }];
  const aktAvsnitt = (p) => avsnitt(p)[p.sektion || 0];
  const sistaAvsnitt = (p) => (p.sektion || 0) === avsnitt(p).length - 1;

  /** Avslutar det aktuella avsnittet vid tidpunkten t och går in i pausen före nästa. */
  function tillPaus(p, t) {
    p.anvandMs = (p.anvandMs || 0) + (Math.min(t, p.deadline) - (p.sektionStart ?? p.startad));
    p.paus = { startad: Math.min(t, p.deadline) };
  }

  // ---------- Tid per uppgift ----------
  function startaSegment() {
    segmentStart = Date.now();
    segmentAktivt = true;
  }
  function stangSegment() {
    if (P && segmentAktivt) P.tidMs[P.aktuell] += Date.now() - segmentStart;
    segmentStart = Date.now();
  }

  function spara() {
    if (!P) return hist.sparaPagaende(null);
    stangSegment();
    const { tasks, ...rest } = P;
    hist.sparaPagaende(rest);
  }

  // ---------- Välj pass ----------
  // Anpassat pass, ett per del (Matte/Svenska)
  const anpassatPerDel = {};
  let anpassat = null;

  function renderStart() {
    const pag = hist.hamtaPagaende();
    let pagHtml = '';
    if (pag && !P && !pag.paus && pag.deadline <= Date.now() && !sistaAvsnitt(pag)) {
      // Tiden för ett tidigare avsnitt tog slut medan sidan var stängd: provet går till pausen.
      tillPaus(pag, Date.now());
      hist.sparaPagaende(pag);
    }
    if (pag && !P && !pag.paus && pag.deadline <= Date.now()) {
      // Tiden tog slut medan sidan var stängd: lämna in automatiskt.
      const res = slutfor({ ...pag, tasks: pag.refs.map(ex.bygg) }, true);
      hist.spara(res);
      hist.sparaPagaende(null);
      pagHtml = `<div class="card notis">Ett prov som pågick (${res.pass.namn}) lämnades in automatiskt eftersom tiden tog slut.
        <button type="button" class="btn btn-small" data-visa-prov="${res.id}">Visa resultatet</button></div>`;
    } else if (P || pag) {
      const p = P || pag;
      pagHtml = `<div class="card notis">
        <strong>Du har ett pågående prov:</strong> ${p.pass.namn}, ${p.paus ? `paus före ${avsnitt(p)[(p.sektion || 0) + 1].namn.toLowerCase()}` : `${mmss(p.deadline - Date.now())} kvar`}.
        <div class="knapprad"><button type="button" class="btn btn-primary btn-small" id="prov-fortsatt">Fortsätt provet</button>
        <button type="button" class="btn btn-small btn-ghost btn-danger" id="prov-avbryt">Avbryt och kasta provet</button></div></div>`;
    }
    $('#prov-pagaende').innerHTML = pagHtml;

    const fortsatt = $('#prov-fortsatt');
    if (fortsatt) {
      fortsatt.addEventListener('click', () => {
        if (!P) aterupta(hist.hamtaPagaende());
        else A.show('prov');
      });
      $('#prov-avbryt').addEventListener('click', () => {
        if (!window.confirm('Vill du avbryta provet? Det sparas inte.')) return;
        P = null;
        hist.sparaPagaende(null);
        renderStart();
      });
    }

    const del = A.del;
    const kort = Object.values(HP.PROVPASS).filter((pass) => pass.del === del || pass.del === 'helt').map((pass) => {
      const ok = ex.tillganglig(pass);
      const saknas = ex.saknade(pass.delar);
      return `<div class="card pass-kort${ok ? '' : ' inaktiv'}">
        <div><h2>${pass.namn}</h2><p class="hint">${pass.beskrivning}</p>
        <p class="pass-fakta">${antalUppg(pass.delar)} uppgifter · ${pass.sektioner ? `${pass.sektioner.map((s) => s.minuter).join(' + ')} minuter, valfri paus emellan` : `${pass.minuter} minuter`}</p>
        ${ok ? '' : `<p class="hint">Kräver ${saknas.join(' och ')}, som inte finns i plattformen ännu.</p>`}</div>
        <button type="button" class="btn btn-primary" data-starta-pass="${pass.id}" ${ok && !(P || pag) ? '' : 'disabled'}>Starta</button>
      </div>`;
    });

    // Anpassat pass: välj antal per delprov och tid.
    if (!anpassatPerDel[del]) anpassatPerDel[del] = { delar: del === 'kvant' ? { XYZ: 12, KVA: 10, NOG: 0, DTK: 0 } : { ORD: 10, 'LÄS': 0, MEK: 0, ELF: 0 }, minuter: null };
    anpassat = anpassatPerDel[del];
    const inputs = HP.DELAR[del].delprov.map((d) => {
      const finns = HP.templates.some((t) => t.delprov === d);
      return `<label class="falt${finns ? '' : ' inaktiv'}"><span>${d}</span>
        <input type="number" min="0" max="40" inputmode="numeric" data-anpassat="${d}" value="${finns ? anpassat.delar[d] : 0}" ${finns ? '' : 'disabled'}></label>`;
    }).join('');
    const tid = anpassat.minuter ?? ex.standardTid(anpassat.delar);
    kort.push(`<div class="card pass-kort anpassat">
      <div><h2>Anpassat pass</h2><p class="hint">Välj antal uppgifter per delprov och provtid. Förslaget på tid följer HP:s takt (55 min på 40 uppgifter).</p>
      <div class="falt-rad">${inputs}<label class="falt"><span>Minuter</span><input type="number" min="1" max="180" inputmode="numeric" id="anpassat-tid" value="${tid}"></label></div>
      <p class="pass-fakta" id="anpassat-fakta"></p></div>
      <button type="button" class="btn btn-primary" id="starta-anpassat" ${P || pag ? 'disabled' : ''}>Starta</button>
    </div>`);
    $('#prov-pass').innerHTML = kort.join('');
    uppdateraAnpassat();

    for (const b of document.querySelectorAll('[data-starta-pass]')) {
      b.addEventListener('click', () => starta(HP.PROVPASS[b.dataset.startaPass]));
    }
    for (const inp of document.querySelectorAll('[data-anpassat]')) {
      inp.addEventListener('input', () => {
        // LÄS och ELF begränsas av hur många frågor textbanken har.
        const bank = { 'LÄS': HP.lasbank, ELF: HP.elfbank }[inp.dataset.anpassat];
        const max = bank ? Math.min(40, bank.fragor.length) : 40;
        anpassat.delar[inp.dataset.anpassat] = Math.max(0, Math.min(max, parseInt(inp.value, 10) || 0));
        if (anpassat.minuter == null) $('#anpassat-tid').value = ex.standardTid(anpassat.delar);
        uppdateraAnpassat();
      });
    }
    $('#anpassat-tid').addEventListener('input', (e) => {
      anpassat.minuter = Math.max(1, Math.min(180, parseInt(e.target.value, 10) || 1));
      uppdateraAnpassat();
    });
    $('#starta-anpassat').addEventListener('click', () => {
      const delar = Object.fromEntries(Object.entries(anpassat.delar).filter(([, v]) => v > 0));
      starta({ id: 'anpassat', del: A.del, namn: 'Anpassat pass', delar, minuter: anpassat.minuter ?? ex.standardTid(delar) });
    });
  }

  function uppdateraAnpassat() {
    const n = antalUppg(anpassat.delar);
    const min = anpassat.minuter ?? ex.standardTid(anpassat.delar);
    $('#anpassat-fakta').textContent = n ? `${n} uppgifter · ${min} minuter` : 'Välj minst en uppgift.';
    const knapp = $('#starta-anpassat');
    if (knapp && !(P || hist.hamtaPagaende())) knapp.disabled = n === 0;
  }

  // ---------- Starta / återuppta ----------
  function starta(pass) {
    const prov = ex.skapa(pass);
    const n = prov.uppgifter.length;
    const nu = Date.now();
    P = {
      pass: { id: pass.id, del: pass.del, namn: pass.namn, delar: pass.delar, minuter: pass.minuter },
      seed: prov.seed,
      refs: prov.uppgifter,
      tasks: prov.tasks,
      svar: Array(n).fill(null),
      markerad: Array(n).fill(false),
      tidMs: Array(n).fill(0),
      aktuell: 0,
      startad: nu,
      sektioner: ex.sektioner(pass, prov.uppgifter),
      sektion: 0,
      sektionStart: nu,
      anvandMs: 0,
      pausMs: 0,
      paus: null,
    };
    P.deadline = nu + P.sektioner[0].minuter * 60000;
    segmentAktivt = false;
    spara();
    A.show('prov');
  }

  function aterupta(sparat) {
    P = { ...sparat, tasks: sparat.refs.map(ex.bygg) };
    segmentAktivt = false;
    A.show('prov');
  }

  // ---------- Provet ----------
  function visaProv() {
    if (!P) return A.show('prov-start');
    if (P.paus) return renderPaus();
    $('#prov-paus').hidden = true;
    $('#prov-arbete').hidden = false;
    $('#prov-till-oversikt').hidden = false;
    startaSegment();
    startaTimer();
    $('#prov-bekrafta').hidden = true;
    renderUppgift();
  }

  function renderUppgift() {
    const i = P.aktuell;
    const t = P.tasks[i];
    const n = P.tasks.length;
    const iDelprov = P.refs.filter((r, j) => j <= i && r.delprov === t.delprov).length;
    const antalDelprov = P.refs.filter((r) => r.delprov === t.delprov).length;
    const av = aktAvsnitt(P);
    $('#prov-nr').textContent = `Uppgift ${i + 1} av ${n}` + (avsnitt(P).length > 1 ? ` · ${av.namn}` : '');
    // DTK: visa vilka uppgifter som hör till samma diagram.
    const ref = P.refs[i];
    let gruppTag = '';
    if (ref.grupp) {
      const idx = P.refs.map((r, j) => (r.grupp === ref.grupp ? j + 1 : 0)).filter(Boolean);
      gruppTag = `<span class="tag tag-grupp">Uppgift ${idx[0]}–${idx[idx.length - 1]} hör till ${t.lasText ? 'texten' : 'diagrammet'}</span>`;
    }
    $('#prov-meta').innerHTML = `<span class="tag">${t.delprov} – ${HP.DELPROV[t.delprov]}</span><span class="tag">${iDelprov} av ${antalDelprov}</span>${gruppTag}`;
    $('#prov-text').innerHTML = A.uppgiftHtml(t);
    if (t.lasText && HP.lasUI) HP.lasUI.koppla($('#prov-uppgift'), ref.grupp || t.params.text);
    else $('#prov-uppgift').classList.remove('las-lage');
    renderAlternativ();
    const m = $('#prov-markera');
    m.setAttribute('aria-pressed', String(P.markerad[i]));
    m.textContent = P.markerad[i] ? '⚑ Markerad' : '⚑ Markera';
    $('#prov-forra').disabled = i === av.fran;
    $('#prov-nasta').textContent = i === av.till - 1 ? 'Till översikten' : 'Nästa →';
    renderOversikt();
    tick();
  }

  function renderAlternativ() {
    const i = P.aktuell;
    const ol = $('#prov-alternativ');
    ol.innerHTML = A.alternativHtml(P.tasks[i], (j) => (P.svar[i] === j ? 'vald' : ''));
    for (const b of ol.querySelectorAll('.alt')) {
      b.setAttribute('aria-pressed', String(P.svar[i] === Number(b.dataset.i)));
      b.addEventListener('click', () => valj(Number(b.dataset.i)));
    }
  }

  function valj(j) {
    const i = P.aktuell;
    P.svar[i] = P.svar[i] === j ? null : j; // klick på valt alternativ tar bort svaret
    renderAlternativ();
    renderOversikt();
    spara();
  }

  function markera() {
    P.markerad[P.aktuell] = !P.markerad[P.aktuell];
    renderUppgift();
    spara();
  }

  function gaTill(k) {
    const av = aktAvsnitt(P);
    if (P.paus || k < av.fran || k >= av.till) return;
    stangSegment();
    P.aktuell = k;
    $('#prov-bekrafta').hidden = true;
    renderUppgift();
    spara();
    window.scrollTo(0, 0);
  }

  function renderOversikt() {
    const av = aktAvsnitt(P);
    const iAv = (k) => k >= av.fran && k < av.till;
    const n = av.till - av.fran;
    const besvarade = P.svar.filter((s, k) => iAv(k) && s !== null).length;
    const markerade = P.markerad.filter((m, k) => iAv(k) && m).length;
    const grupper = ex.ORDNING.filter((d) => P.refs.some((r, k) => iAv(k) && r.delprov === d)).map((d) => {
      const rutor = P.refs
        .map((r, k) => ({ r, k }))
        .filter(({ r, k }) => iAv(k) && r.delprov === d)
        .map(({ k }) => {
          const kl = ['ov-ruta', P.svar[k] !== null ? 'besvarad' : '', P.markerad[k] ? 'markerad' : '', k === P.aktuell ? 'aktuell' : ''].join(' ');
          const etikett = `Uppgift ${k + 1}${P.svar[k] !== null ? ', besvarad' : ', obesvarad'}${P.markerad[k] ? ', markerad' : ''}`;
          return `<button type="button" class="${kl}" data-ga="${k}" aria-label="${etikett}">${k + 1}</button>`;
        })
        .join('');
      return `<div class="ov-grupp"><div class="ov-rubrik">${d}</div><div class="ov-grid">${rutor}</div></div>`;
    });
    $('#prov-oversikt').innerHTML = `
      <h2>Översikt${avsnitt(P).length > 1 ? ` – ${av.namn.toLowerCase()}` : ''}</h2>
      <p class="hint">Besvarade: ${besvarade} av ${n} · Markerade: ${markerade}</p>
      ${grupper.join('')}
      <p class="legend"><i class="lg besvarad"></i>besvarad <i class="lg"></i>obesvarad <i class="lg markerad"></i>markerad</p>
      <button type="button" class="btn btn-primary btn-block" id="prov-lamna">${sistaAvsnitt(P) ? 'Lämna in provet' : `Avsluta ${av.namn.toLowerCase()}`}</button>`;
    for (const b of document.querySelectorAll('#prov-oversikt [data-ga]')) b.addEventListener('click', () => gaTill(Number(b.dataset.ga)));
    $('#prov-lamna').addEventListener('click', bekrafta);
  }

  function bekrafta() {
    const av = aktAvsnitt(P);
    const iAv = (k) => k >= av.fran && k < av.till;
    const obesvarade = P.svar.filter((s, k) => iAv(k) && s === null).length;
    const markerade = P.markerad.filter((m, k) => iAv(k) && m).length;
    const sista = sistaAvsnitt(P);
    const el = $('#prov-bekrafta');
    const varningar = [];
    if (obesvarade) varningar.push(`${obesvarade} obesvarade`);
    if (markerade) varningar.push(`${markerade} markerade`);
    el.innerHTML = `
      <p><strong>${sista ? 'Vill du lämna in provet?' : `Vill du avsluta ${av.namn.toLowerCase()}?`}</strong></p>
      <p>${varningar.length ? `Du har ${varningar.join(' och ')} uppgifter. ` : 'Alla uppgifter är besvarade. '}Du har ${mmss(P.deadline - Date.now())} kvar. ${sista ? 'Efter inlämning går det inte att ändra svaren.' : 'Tid som blir över förs inte över, och svaren går inte att ändra efteråt. Sedan kan du ta en paus.'}</p>
      <div class="knapprad"><button type="button" class="btn btn-primary" id="prov-lamna-ja">${sista ? 'Ja, lämna in' : 'Ja, avsluta'}</button>
      <button type="button" class="btn" id="prov-lamna-nej">Fortsätt provet</button></div>`;
    el.hidden = false;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    $('#prov-lamna-ja').addEventListener('click', () => (sista ? lamnaIn(false) : avslutaAvsnitt()));
    $('#prov-lamna-nej').addEventListener('click', () => (el.hidden = true));
  }

  // ---------- Nedräkning ----------
  function startaTimer() {
    if (!timer) timer = setInterval(tick, 500);
  }

  function tick() {
    if (!P) return;
    if (P.paus) return tickPaus();
    const kvar = P.deadline - Date.now();
    const el = $('#prov-tid');
    el.textContent = mmss(kvar);
    el.classList.toggle('varning', kvar <= 5 * 60000 && kvar > 60000);
    el.classList.toggle('kritisk', kvar <= 60000);
    el.setAttribute('aria-label', `${mmss(kvar)} kvar`);
    if (kvar <= 0) {
      if (sistaAvsnitt(P)) lamnaIn(true);
      else avslutaAvsnitt();
    }
  }

  // ---------- Paus mellan avsnitten ----------
  function avslutaAvsnitt() {
    stangSegment();
    segmentAktivt = false;
    tillPaus(P, Date.now());
    spara();
    renderPaus();
    window.scrollTo(0, 0);
  }

  function renderPaus() {
    const nasta = avsnitt(P)[(P.sektion || 0) + 1];
    const forra = aktAvsnitt(P);
    $('#prov-arbete').hidden = true;
    $('#prov-till-oversikt').hidden = true;
    $('#prov-nr').textContent = 'Paus';
    const el = $('#prov-paus');
    el.hidden = false;
    el.innerHTML = `
      <h2>${forra.namn} är klar</h2>
      <p>På högskoleprovet är det paus mellan provpassen. Pausen är valfri: ta den tid du behöver – sträck på dig, drick vatten – eller fortsätt direkt. Klockan för nästa del startar först när du trycker på knappen.</p>
      <p class="paus-klocka" aria-live="off">Paus: <strong id="prov-paus-tid">0:00</strong></p>
      <p class="hint">Nästa: ${nasta.namn.toLowerCase()}, ${nasta.till - nasta.fran} uppgifter på ${nasta.minuter} minuter.</p>
      <button type="button" class="btn btn-primary btn-block" id="prov-paus-klar">Starta ${nasta.namn.toLowerCase()}</button>`;
    $('#prov-paus-klar').addEventListener('click', efterPaus);
    startaTimer();
    tickPaus();
  }

  function tickPaus() {
    const el = $('#prov-paus-tid');
    if (el) el.textContent = mmss(Date.now() - P.paus.startad);
    const t = $('#prov-tid');
    t.textContent = '';
    t.classList.remove('varning', 'kritisk');
  }

  function efterPaus() {
    const nu = Date.now();
    P.pausMs = (P.pausMs || 0) + (nu - P.paus.startad);
    P.paus = null;
    P.sektion = (P.sektion || 0) + 1;
    const av = aktAvsnitt(P);
    P.sektionStart = nu;
    P.deadline = nu + av.minuter * 60000;
    P.aktuell = av.fran;
    spara();
    visaProv();
    window.scrollTo(0, 0);
  }

  // ---------- Inlämning ----------
  function slutfor(p, tidsslut) {
    const tasks = p.tasks || p.refs.map(ex.bygg);
    const slut = Math.min(Date.now(), p.deadline);
    return {
      id: `prov-${p.startad}`,
      t: slut,
      pass: p.pass,
      seed: p.seed,
      tidsslut,
      tidAnvandMs: (p.anvandMs || 0) + (slut - (p.sektionStart ?? p.startad)),
      ...(p.pausMs ? { pausMs: Math.round(p.pausMs) } : {}),
      uppgifter: p.refs.map((r, i) => ({
        ...r,
        svar: p.svar[i],
        ratt: p.svar[i] === tasks[i].rattIndex,
        tidMs: Math.round(p.tidMs[i]),
        markerad: !!p.markerad[i],
      })),
    };
  }

  function lamnaIn(tidsslut) {
    if (!P) return;
    stangSegment();
    segmentAktivt = false;
    const res = slutfor(P, tidsslut);
    hist.spara(res);
    hist.sparaPagaende(null);
    P = null;
    clearInterval(timer);
    timer = null;
    visatResultat = res.id;
    A.show('prov-resultat');
  }

  // ---------- Resultat ----------
  function sammanfatta(res) {
    const perDelprov = {};
    const perOmrade = {};
    for (const u of res.uppgifter) {
      const d = (perDelprov[u.delprov] ||= { antal: 0, ratt: 0, tid: 0 });
      d.antal++;
      d.ratt += u.ratt ? 1 : 0;
      d.tid += u.tidMs;
      const o = (perOmrade[`${u.delprov}|${u.omrade}`] ||= { delprov: u.delprov, omrade: u.omrade, antal: 0, ratt: 0 });
      o.antal++;
      o.ratt += u.ratt ? 1 : 0;
    }
    const ratt = res.uppgifter.filter((u) => u.ratt).length;
    return { perDelprov, perOmrade, ratt, antal: res.uppgifter.length };
  }

  /** Uppgifter där tiden var mycket längre än snittet för samma delprov. */
  function langTid(res) {
    const s = sammanfatta(res);
    return res.uppgifter.map((u) => {
      const snitt = s.perDelprov[u.delprov].tid / s.perDelprov[u.delprov].antal;
      return u.tidMs >= LANG_TID_MIN_MS && u.tidMs > LANG_TID_FAKTOR * snitt;
    });
  }

  const stapel = (namn, sub, ratt, antal, svag = false) => `
    <div class="bar-row${svag ? ' svag' : ''}"><span class="namn">${namn}<small>${sub}</small></span>
    <span class="bar"><span style="width:${(ratt / antal) * 100}%"></span></span><span class="pct">${ratt}/${antal}</span></div>`;

  function renderResultat() {
    const res = hist.hamta(visatResultat);
    const el = $('#prov-resultat-innehall');
    if (!res) {
      el.innerHTML = '<div class="card empty">Resultatet hittades inte.</div>';
      return;
    }
    const tasks = res.uppgifter.map(ex.bygg);
    const s = sammanfatta(res);
    const lang = langTid(res);
    const snittTid = res.uppgifter.reduce((a, u) => a + u.tidMs, 0) / s.antal;

    const delprovHtml = ex.ORDNING.filter((d) => s.perDelprov[d])
      .map((d) => {
        const b = s.perDelprov[d];
        return stapel(d, `${HP.DELPROV[d]} · snitt ${tidText(b.tid / b.antal)}/uppgift`, b.ratt, b.antal);
      })
      .join('');
    const omradeHtml = Object.values(s.perOmrade)
      .sort((a, b) => a.ratt / a.antal - b.ratt / b.antal || b.antal - a.antal)
      .map((o) => stapel(HP.OMRADEN[o.omrade], o.delprov, o.ratt, o.antal, o.ratt / o.antal < 0.5))
      .join('');

    const rader = res.uppgifter
      .map((u, i) => {
        const t = tasks[i];
        const status = u.svar === null ? 'obesvarad' : u.ratt ? 'ratt' : 'fel';
        const ikon = { ratt: '✓', fel: '✗', obesvarad: '–' }[status];
        const vald = u.svar !== null ? t.alternativ[u.svar] : null;
        const alt = A.alternativHtml(t, (j) => (j === t.rattIndex ? 'ratt' : j === u.svar ? 'fel' : 'nedtonad')).replace(/<button /g, '<button disabled ');
        return `<details class="genomgang ${status}">
          <summary>
            <span class="g-nr">${i + 1}</span><span class="g-ikon" aria-label="${status}">${ikon}</span>
            <span class="g-text">${u.delprov} · ${HP.OMRADEN[u.omrade]} · nivå ${u.niva}</span>
            ${u.markerad ? '<span class="g-flagga" title="Markerad under provet">⚑</span>' : ''}
            ${lang[i] ? '<span class="badge lang">Lång tid</span>' : ''}
            <span class="g-tid">${tidText(u.tidMs)}</span>
          </summary>
          <div class="g-innehall">
            <div class="task-body">${A.uppgiftHtml(t, { kompakt: true })}</div>
            <ol class="alternativ">${alt}</ol>
            <p class="g-svar">Ditt svar: <strong>${u.svar === null ? 'inget' : B[u.svar]}</strong> · Rätt svar: <strong>${B[t.rattIndex]}</strong></p>
            ${status === 'fel' && vald.misstag ? `<p class="misstag"><strong>Vanligt misstag:</strong> ${vald.misstag}</p>` : ''}
            <h3>Lösning</h3>
            ${HP.omtag.losningHtml(t)}
            ${status === 'ratt' ? '' : A.genomgangLankar(t)}
          </div>
        </details>`;
      })
      .join('');

    const antalLang = lang.filter(Boolean).length;
    el.innerHTML = `
      <h1>Resultat: ${res.pass.namn}</h1>
      <p class="lead">${datum(res.t)} kl. ${klockslag(res.t)} · ${res.tidsslut ? 'Tiden tog slut.' : `Inlämnat efter ${tidText(res.tidAnvandMs)} av ${res.pass.minuter} min.`}${res.pausMs ? ` Paus: ${tidText(res.pausMs)}.` : ''}</p>
      <div class="stat-grid">
        <div class="stat"><div class="stat-value">${s.ratt}/${s.antal}</div><div class="stat-label">rätt</div></div>
        <div class="stat"><div class="stat-value">${A.pct(s.ratt / s.antal)}</div><div class="stat-label">andel rätt</div></div>
        <div class="stat"><div class="stat-value">${tidText(snittTid)}</div><div class="stat-label">snitt per uppgift</div></div>
      </div>
      <div class="card"><h2>Per delprov</h2>${delprovHtml}</div>
      <div class="card"><h2>Per område</h2>${omradeHtml}</div>
      <div class="card"><h2>Genomgång</h2>
        <p class="hint">Klicka på en uppgift för att se den med lösning. ${antalLang ? `<span class="badge lang">Lång tid</span> = minst dubbelt så lång tid som snittet för delprovet (${antalLang} st).` : 'Ingen uppgift tog mycket längre tid än snittet.'}</p>
        <div class="genomgang-lista">${rader}</div>
      </div>
      <div class="knapprad center">
        <button type="button" class="btn btn-primary" data-goto="prov-start">Gör ett nytt prov</button>
        <button type="button" class="btn" data-goto="statistik">Provhistorik</button>
      </div>`;
  }

  // ---------- Provhistorik i statistikvyn ----------
  HP.provStatistikHtml = function (del) {
    // Visar bara delens prov; historiken själv ändras inte.
    const alla = hist.alla().filter((p) => !del || HP.delForProv(p) === del || HP.delForProv(p) === 'helt').slice().sort((a, b) => a.t - b.t);
    if (!alla.length) {
      return `<h2 class="sektion">Prov</h2><div class="card empty">Inga prov i ${del ? HP.DELAR[del].namn : "någon del"} än.<br><br>
        <button type="button" class="btn btn-primary" data-goto="prov-start">Gör ett prov</button></div>`;
    }
    const andel = (p) => p.uppgifter.filter((u) => u.ratt).length / p.uppgifter.length;
    const senaste = alla.slice(-12);
    const staplar = senaste
      .map((p) => {
        const a = andel(p);
        const d = new Date(p.t);
        return `<div class="dag" title="${datum(p.t)}: ${p.pass.namn}, ${A.pct(a)} rätt"><div class="dag-stapel" style="height:${Math.max(a * 100, 2)}%"><span style="height:100%"></span></div>
          <span class="dag-etikett"><strong>${Math.round(a * 100)}</strong><br>${d.getDate()}/${d.getMonth() + 1}</span></div>`;
      })
      .join('');
    let trend = '';
    if (alla.length >= 2) {
      const diff = Math.round((andel(alla[alla.length - 1]) - andel(alla[alla.length - 2])) * 100);
      trend = ` (${diff >= 0 ? '+' : '−'}${Math.abs(diff)} procentenheter mot förra provet)`;
    }
    const rader = alla
      .slice()
      .reverse()
      .map((p) => {
        const s = sammanfatta(p);
        const del = ex.ORDNING.filter((d) => s.perDelprov[d]).map((d) => `${d} ${s.perDelprov[d].ratt}/${s.perDelprov[d].antal}`).join(' · ');
        return `<li><span><strong>${p.pass.namn}</strong> <span class="hint">${datum(p.t)}</span><br><span class="hint">${del}</span></span>
          <span class="prov-poang">${s.ratt}/${s.antal} <small>${A.pct(s.ratt / s.antal)}</small></span>
          <button type="button" class="btn btn-small" data-visa-prov="${p.id}">Visa</button></li>`;
      })
      .join('');
    return `<h2 class="sektion">Prov</h2>
      <div class="card"><h2>Utveckling</h2>
        <p class="hint">Senaste provet: ${A.pct(andel(alla[alla.length - 1]))} rätt${trend}. Staplarna visar andel rätt per prov.</p>
        <div class="historik" style="grid-template-columns:repeat(${Math.max(senaste.length, 6)}, 1fr)">${staplar}</div>
      </div>
      <div class="card"><h2>Alla prov</h2><ul class="prov-lista">${rader}</ul>
        <p class="center"><button type="button" class="btn btn-small btn-ghost btn-danger" data-radera-prov>Radera all provhistorik (båda delarna)</button></p>
      </div>`;
  };

  // ---------- Händelser ----------
  A.vyer['prov-start'] = renderStart;
  A.vyer['prov'] = visaProv;
  A.vyer['prov-resultat'] = renderResultat;

  // Lämnar man provvyn (t.ex. via menyn) slutar tiden räknas på aktuell uppgift.
  document.addEventListener(
    'click',
    (e) => {
      const g = e.target.closest('[data-goto]');
      if (g && A.view === 'prov' && g.dataset.goto !== 'prov') {
        spara();
        segmentAktivt = false;
      }
      const v = e.target.closest('[data-visa-prov]');
      if (v) {
        visatResultat = v.dataset.visaProv;
        A.show('prov-resultat');
      }
      if (e.target.closest('[data-radera-prov]') && window.confirm('Vill du radera alla sparade provresultat? Det går inte att ångra.')) {
        hist.radera();
        A.show('statistik');
      }
    },
    true
  );

  $('#prov-forra').addEventListener('click', () => gaTill(P.aktuell - 1));
  $('#prov-nasta').addEventListener('click', () => {
    if (P.aktuell === aktAvsnitt(P).till - 1) $('#prov-oversikt').scrollIntoView({ behavior: 'smooth' });
    else gaTill(P.aktuell + 1);
  });
  $('#prov-markera').addEventListener('click', markera);
  $('#prov-till-oversikt').addEventListener('click', () => $('#prov-oversikt').scrollIntoView({ behavior: 'smooth' }));

  document.addEventListener('keydown', (e) => {
    if (A.view !== 'prov' || !P || P.paus || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target.closest && e.target.closest('input, textarea')) return;
    const k = e.key.toLowerCase();
    const idx = A.tangentIndex(k, P.tasks[P.aktuell].alternativ.length);
    if (idx !== undefined) {
      e.preventDefault();
      valj(idx);
    } else if (k === 'arrowright' || (k === 'enter' && !e.target.closest('button'))) {
      e.preventDefault();
      gaTill(P.aktuell + 1);
    } else if (k === 'arrowleft') {
      e.preventDefault();
      gaTill(P.aktuell - 1);
    } else if (k === 'm') {
      e.preventDefault();
      markera();
    }
  });

  // Spara tiden om sidan stängs eller döljs mitt i provet.
  window.addEventListener('pagehide', spara);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') spara();
  });

  // Finns ett pågående prov när sidan laddas: visa provstarten med "Fortsätt provet".
  if (hist.hamtaPagaende()) A.show('prov-start');
  setInterval(() => {
    if (!P) {
      const pag = hist.hamtaPagaende();
      if (pag && !pag.paus && pag.deadline <= Date.now() && A.view === 'prov-start') renderStart();
    }
  }, 5000);
})();
