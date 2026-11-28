/*
 * Ordkort – gränssnitt. Logiken (lådor, val av nästa ord) finns i js/ordkort.js.
 * Tillståndet sparas i localStorage, skilt från träningsstatistiken.
 */
(function () {
  'use strict';
  const HP = window.HP;
  const A = HP.app;
  const K = HP.ordkort;
  const $ = (s) => document.querySelector(s);
  const NYCKEL = 'hp-plattform:ordkort:v1';
  const TYPER = [
    { value: '', label: 'Alla' },
    { value: 'framande', label: 'Främmande ord' },
    { value: 'svenska', label: 'Svenska ord' },
    { value: 'fack', label: 'Fackord' },
    { value: 'uttryck', label: 'Uttryck' },
  ];
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

  const ui = { typ: '', ord: null, vand: false, senaste: null, omgang: { kunde: 0, antal: 0 } };
  const rng = HP.createRng();

  function las() {
    try {
      return JSON.parse(localStorage.getItem(NYCKEL)) || {};
    } catch (e) {
      return {};
    }
  }
  function spara(s) {
    try {
      localStorage.setItem(NYCKEL, JSON.stringify(s));
    } catch (e) {
      /* privat läge – kör utan att spara */
    }
  }

  const urval = () => HP.ordbank.lista.filter((p) => !ui.typ || p.typ === ui.typ);

  function renderTyper() {
    const c = $('#ordkort-typ');
    c.innerHTML = TYPER.map((t) => `<button type="button" class="chip" aria-pressed="${t.value === ui.typ}" data-typ="${t.value}">${t.label}</button>`).join('');
    for (const b of c.querySelectorAll('.chip'))
      b.addEventListener('click', () => {
        ui.typ = b.dataset.typ;
        renderTyper();
        nasta();
      });
  }

  function renderLador() {
    const n = K.lador(las(), urval());
    const namn = ['Nya', 'Låda 1', 'Låda 2', 'Låda 3', 'Låda 4', 'Låda 5'];
    const max = Math.max(1, ...n);
    $('#ordkort-lador').innerHTML = n
      .map((x, i) => `<div class="lada lada-${i}"><span class="lada-namn">${namn[i]}</span><span class="lada-stapel"><span style="width:${(100 * x) / max}%"></span></span><span class="lada-antal">${x}</span></div>`)
      .join('');
  }

  function nasta() {
    ui.ord = K.valj(las(), urval(), rng, ui.senaste);
    ui.vand = false;
    render();
  }

  function render() {
    const p = ui.ord;
    const lada = K.lada(las(), p.id);
    $('#ordkort-meta').textContent = `${TYPER.find((t) => t.value === p.typ).label} · ${p.ordklassNamn} · ${lada ? 'låda ' + lada : 'nytt ord'}`;
    $('#ordkort-ord').textContent = p.ord;
    const bak = $('#ordkort-baksida');
    bak.hidden = !ui.vand;
    bak.innerHTML = ui.vand
      ? `<p class="ordkort-betydelse"><strong>${esc(p.ratt)}</strong></p>
         <p>${esc(p.betydelse)}.</p>
         <p class="ordkort-exempel"><em>${esc(p.exempel)}</em></p>
         <details><summary>Lätt att blanda ihop med</summary><ul>${p.distraktorer.map((d) => `<li><em>${esc(d.text)}</em> – ${esc(d.forklaring)}</li>`).join('')}</ul></details>`
      : '';
    $('#ordkort-vand').hidden = ui.vand;
    $('#ordkort-svar').hidden = !ui.vand;
    $('#ordkort-session').textContent = ui.omgang.antal ? `${ui.omgang.kunde} av ${ui.omgang.antal} kunde` : 'Ny omgång';
    renderLador();
  }

  function vand() {
    ui.vand = true;
    render();
    $('#ordkort-kunde').focus({ preventScroll: true });
  }

  function svara(kunde) {
    spara(K.svara(las(), ui.ord.id, kunde));
    ui.omgang.antal++;
    if (kunde) ui.omgang.kunde++;
    ui.senaste = ui.ord.id;
    nasta();
  }

  function startInfo() {
    const n = K.lador(las(), HP.ordbank.lista);
    const igang = n.slice(1).reduce((a, b) => a + b, 0);
    $('#ordkort-info').textContent = igang ? `${igang} av ${HP.ordbank.lista.length} ord påbörjade, ${n[5]} sitter (låda 5).` : `${HP.ordbank.lista.length} ord att plugga.`;
  }

  $('#starta-ordkort').addEventListener('click', () => {
    ui.omgang = { kunde: 0, antal: 0 };
    A.show('ordkort');
  });
  $('#ordkort-vand').addEventListener('click', vand);
  $('#ordkort-kunde').addEventListener('click', () => svara(true));
  $('#ordkort-kunde-inte').addEventListener('click', () => svara(false));
  document.addEventListener('keydown', (e) => {
    if (A.view !== 'ordkort' || e.ctrlKey || e.metaKey || e.altKey) return;
    if (!ui.vand && (e.key === ' ' || e.key === 'Enter')) {
      e.preventDefault();
      vand();
    } else if (ui.vand && (e.key === '1' || e.key === '2')) {
      e.preventDefault();
      svara(e.key === '2');
    }
  });

  A.vyer.ordkort = () => {
    renderTyper();
    nasta();
  };
  const foreStart = A.vyer.start;
  A.vyer.start = () => {
    if (foreStart) foreStart();
    startInfo();
  };
  startInfo();
})();
