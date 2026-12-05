/*
 * Genomgångar i gränssnittet: lista, ett kort i taget, lästa genomgångar.
 */
(function () {
  'use strict';
  const HP = window.HP;
  const A = HP.app;
  const $ = (s) => document.querySelector(s);
  const LASTA_KEY = 'hp-plattform:lasta-genomgangar';
  const GRUPPER = ['Strategi', 'Matematik', 'Kvantitativa resonemang', 'Diagram och tabeller'];

  let aktiv = null; // { g, kort, index }

  // ---------- Lästa genomgångar ----------
  function lasta() {
    try {
      return new Set(JSON.parse(localStorage.getItem(LASTA_KEY) || '[]'));
    } catch (e) {
      return new Set();
    }
  }
  function markeraLast(id) {
    const s = lasta();
    s.add(id);
    try {
      localStorage.setItem(LASTA_KEY, JSON.stringify([...s]));
    } catch (e) {
      /* ignoreras */
    }
  }
  HP.genomgang.lasta = lasta;

  // ---------- Lista ----------
  function renderLista() {
    const l = lasta();
    const grupper = [...new Set([...GRUPPER, ...HP.genomgangar.map((g) => g.grupp)])];
    $('#gg-lista').innerHTML = grupper
      .map((grupp) => {
        const lista = HP.genomgangar.filter((g) => g.grupp === grupp && HP.genomgang.delFor(g) === A.del);
        if (!lista.length) return '';
        return `<h2 class="sektion">${grupp}</h2><div class="gg-grid">${lista
          .map(
            (g) => `<button type="button" class="card gg-val${l.has(g.id) ? ' last' : ''}" data-visa-genomgang="${g.id}">
              <span class="gg-val-titel">${g.titel}</span>
              <span class="hint">${g.ingress}</span>
              ${l.has(g.id) ? '<span class="gg-last">✓ Läst</span>' : ''}
            </button>`
          )
          .join('')}</div>`;
      })
      .join('');
  }

  /** Nivåbanorna för genomgångens områden (områdets sida). */
  function banorHtml(g) {
    const rader = (g.omraden || []).map((o) => {
      const t = HP.templates.find((x) => x.omrade === o);
      if (!t) return '';
      const st = HP.banor.status(HP.progress.all(), t.delprov, o);
      return `<li><span class="bana-omrade">${HP.OMRADEN[o]}</span>${HP.banor.html(st)}<span class="hint">${HP.banor.krav(st, t.delprov)}</span></li>`;
    });
    return rader.filter(Boolean).length ? `<h2 class="gg-rubrik">Dina nivåbanor</h2><ul class="bana-lista">${rader.join('')}</ul>` : '';
  }

  // ---------- En genomgång ----------
  function oppna(id) {
    const g = HP.genomgang.hamta(id);
    if (!g) return;
    const b = HP.genomgang.bygg(g);
    aktiv = { g, kort: b.kort, index: 0 };
    const del = HP.genomgang.delFor(g);
    if (del && del !== A.del) A.valjDel(del, false);
    A.show('genomgang');
  }

  const TYPNAMN = { exempel: 'Vardagsexempel', steg: 'Steg för steg', testa: 'Testa själv', regel: 'Regeln', fallor: 'Fällor', 'testa-slut': 'Testa själv', slut: 'Klart' };

  function renderKort() {
    if (!aktiv) return A.show('genomgangar');
    const { g, kort, index } = aktiv;
    const k = kort[index];
    $('#gg-raknare').textContent = `${index + 1} av ${kort.length}`;
    $('#gg-framsteg-fyll').style.width = `${((index + 1) / kort.length) * 100}%`;
    const typText = `${TYPNAMN[k.typ]}${k.nr ? ` ${k.nr[0]} av ${k.nr[1]}` : ''}`;
    const titel = index === 0 ? g.titel : k.rubrik;
    let html = `${typText !== titel ? `<p class="gg-typ">${typText}</p>` : ''}<h1 class="gg-titel">${titel}</h1>`;
    if (index === 0) html += `<h2 class="gg-rubrik">${k.rubrik}</h2>`;
    if (k.typ === 'slut') {
      markeraLast(g.id);
      html += `<p>Du har gått igenom hela genomgången. Nu är det dags att använda den.</p>
        ${banorHtml(g)}
        <div class="knapprad"><button type="button" class="btn btn-primary" id="gg-trana">Träna på det här området</button>
        <button type="button" class="btn" data-goto="genomgangar">Fler genomgångar</button></div>`;
    } else html += k.html;
    const el = $('#gg-kort');
    el.className = `card gg-kort typ-${k.typ}`;
    el.innerHTML = html;
    for (const knapp of el.querySelectorAll('.visa-svar')) {
      knapp.addEventListener('click', () => {
        knapp.nextElementSibling.hidden = false;
        knapp.hidden = true;
      });
    }
    const trana = $('#gg-trana');
    if (trana) trana.addEventListener('click', () => A.tranaPa(g.trana));
    $('#gg-forra').disabled = index === 0;
    $('#gg-nasta').hidden = index === kort.length - 1;
    window.scrollTo(0, 0);
  }

  function bladdra(steg) {
    if (!aktiv) return;
    const ny = aktiv.index + steg;
    if (ny < 0 || ny >= aktiv.kort.length) return;
    aktiv.index = ny;
    renderKort();
  }

  // ---------- Händelser ----------
  A.vyer.genomgangar = renderLista;
  A.vyer.genomgang = renderKort;

  document.addEventListener('click', (e) => {
    const v = e.target.closest('[data-visa-genomgang]');
    if (v) {
      e.preventDefault();
      oppna(v.dataset.visaGenomgang);
    }
  });
  $('#gg-forra').addEventListener('click', () => bladdra(-1));
  $('#gg-nasta').addEventListener('click', () => bladdra(1));
  document.addEventListener('keydown', (e) => {
    if (A.view !== 'genomgang' || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'ArrowRight') bladdra(1);
    if (e.key === 'ArrowLeft') bladdra(-1);
  });
})();
