/*
 * LÄS i gränssnittet.
 *  - Växling mellan text och fråga(or) som minns läsplatsen i båda lägena
 *    (används i träning, prov och läsläge).
 *  - "Visa i texten": byter till texten och markerar belägget för svaret.
 *  - Läsläget: välj en text och svara på alla dess frågor i lugn och ro.
 */
(function () {
  'use strict';
  const HP = window.HP;
  const A = HP.app;
  const L = HP.lasbank;
  const $ = (s) => document.querySelector(s);
  const LASTA_KEY = 'hp-plattform:las-texter'; // { textId: { ratt, antal, t } } – egen nyckel, rör inte statistiken
  const B = ['A', 'B', 'C', 'D', 'E'];

  // ---------- Växla mellan text och frågor ----------
  const lasplats = {}; // "nyckel:flik" -> scrollY
  const aktivFlik = {}; // behållare-id -> { nyckel, flik }

  /** Växlarens knappar som HTML. etikett = "Fråga" eller "Frågor (3)". */
  function vaxlareHtml(etikett = 'Fråga') {
    return `<div class="las-vaxla" role="group" aria-label="Visa text eller fråga">
      <button type="button" class="las-flik" data-las-flik="text">📄 Text</button>
      <button type="button" class="las-flik" data-las-flik="fraga">❓ ${etikett}</button>
    </div>`;
  }

  /**
   * Kopplar växlaren i en behållare (article eller section med data-flik).
   * nyckel = vilken text som visas; byts texten börjar man på texten igen,
   * annars behålls läget (t.ex. nästa fråga till samma text i provet).
   */
  function koppla(beh, nyckel) {
    if (!beh) return;
    const id = beh.id;
    const fore = aktivFlik[id];
    const flik = fore && fore.nyckel === nyckel ? fore.flik : 'text';
    aktivFlik[id] = { nyckel, flik };
    beh.classList.add('las-lage');
    satt(beh, flik, false);
    for (const b of beh.querySelectorAll('[data-las-flik]')) b.addEventListener('click', () => byt(beh, b.dataset.lasFlik));
  }

  function satt(beh, flik, scrolla) {
    beh.dataset.flik = flik;
    for (const b of beh.querySelectorAll('[data-las-flik]')) b.setAttribute('aria-pressed', String(b.dataset.lasFlik === flik));
    if (scrolla) {
      const key = `${aktivFlik[beh.id].nyckel}:${flik}`;
      const topp = beh.getBoundingClientRect().top + window.scrollY - 70;
      window.scrollTo(0, lasplats[key] != null ? lasplats[key] : Math.max(0, topp));
    }
  }

  function byt(beh, flik) {
    const a = aktivFlik[beh.id];
    if (!a || a.flik === flik) return;
    lasplats[`${a.nyckel}:${a.flik}`] = window.scrollY; // kom ihåg var man var
    a.flik = flik;
    satt(beh, flik, true);
  }

  /** Byter till texten och markerar citatet (belägget). */
  function visaBelagg(beh, citat) {
    const a = aktivFlik[beh.id];
    if (!a) return;
    lasplats[`${a.nyckel}:${a.flik}`] = window.scrollY;
    a.flik = 'text';
    satt(beh, 'text', false);
    for (const m of beh.querySelectorAll('.las-text mark')) m.replaceWith(document.createTextNode(m.textContent));
    for (const p of beh.querySelectorAll('.las-text p')) {
      p.normalize();
      const i = p.textContent.indexOf(citat);
      if (i < 0) continue;
      const txt = p.firstChild;
      if (!txt || txt.nodeType !== 3) continue;
      const r = document.createRange();
      r.setStart(txt, i);
      r.setEnd(txt, i + citat.length);
      const mark = document.createElement('mark');
      r.surroundContents(mark);
      mark.scrollIntoView({ block: 'center' });
      return;
    }
  }

  /** Knapp "Visa i texten" i en lösning – kopplas efter att feedbacken ritats. */
  function kopplaBelagg(beh) {
    for (const q of beh.querySelectorAll('q[data-belagg]')) {
      if (q.nextElementSibling && q.nextElementSibling.classList.contains('visa-belagg')) continue;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'lank-knapp visa-belagg';
      b.textContent = 'Visa i texten';
      b.addEventListener('click', () => visaBelagg(beh, q.textContent));
      q.after(' ', b);
    }
  }

  // ---------- Läsläget ----------
  let las = null; // { text, bank, tasks, svar: [], start, riktig }

  // Riktiga texter (extra): egna banker vid sidan av appens egna texter.
  const riktigaBanker = () => (HP.riktiga ? [HP.riktiga.las, HP.riktiga.elf] : []);
  const SPRAK = { sv: 'Svenska', en: 'Engelska' };

  function lasta() {
    try {
      return JSON.parse(localStorage.getItem(LASTA_KEY)) || {};
    } catch (e) {
      return {};
    }
  }
  function sparaLast(id, ratt, antal) {
    const s = lasta();
    s[id] = { ratt, antal, t: Date.now() };
    try {
      localStorage.setItem(LASTA_KEY, JSON.stringify(s));
    } catch (e) {
      /* ignoreras */
    }
  }

  const NIVA = { 1: 'Lätt', 2: 'Medel', 3: 'Svår' };

  function valHtml(t, l, extra = '', bankNr = '') {
    const r = l[t.id];
    return `<button type="button" class="card las-val${r ? ' last' : ''}" data-las-text="${t.id}"${bankNr !== '' ? ` data-las-bank="${bankNr}"` : ''}>
          <span class="las-val-titel">${L.esc(t.titel)}</span>
          <span class="hint">${extra}${t.amne[0].toUpperCase() + t.amne.slice(1)} · ${NIVA[t.svarighet]} · ${t.antalOrd} ord · ${t.fragor.length} frågor</span>
          ${r ? `<span class="gg-last">✓ Senast ${r.ratt} av ${r.antal} rätt</span>` : ''}
        </button>`;
  }

  function renderLista() {
    const l = lasta();
    const sortera = (a, b) => a.svarighet - b.svarighet || a.titel.localeCompare(b.titel, 'sv');
    $('#las-lista').innerHTML = L.texter.slice().sort(sortera).map((t) => valHtml(t, l)).join('');
    const riktiga = $('#las-riktiga');
    if (riktiga) {
      riktiga.innerHTML = riktigaBanker()
        .flatMap((bank, nr) =>
          bank.texter
            .slice()
            .sort(sortera)
            .map((t) => valHtml(t, l, `${bank.delprov} · ${SPRAK[t.sprak] || ''} · ${t.kalla.typ === 'wikipedia' ? 'Wikipedia (bearbetad)' : 'The Conversation'} · `, nr))
        )
        .join('');
    }
    for (const b of document.querySelectorAll('[data-las-text]'))
      b.addEventListener('click', () => oppna(b.dataset.lasText, b.dataset.lasBank !== undefined ? riktigaBanker()[Number(b.dataset.lasBank)] : null));
  }

  /** Öppnar en text. bank = null för appens egna LÄS-texter, annars en bank med riktiga texter. */
  function oppna(id, bank = null) {
    const text = (bank || L).hamtaText(id);
    const mall = (q) => (bank ? HP.riktigMall(bank, q) : HP.lasMall(q));
    las = {
      text,
      bank,
      riktig: !!bank,
      tasks: text.fragor.map((q) => HP.generateTask(mall(q), { niva: text.svarighet, fraga: q.id })),
      svar: text.fragor.map(() => null),
      start: Date.now(),
    };
    delete aktivFlik['las-lasare'];
    A.show('las');
  }

  function renderLasare() {
    if (!las) return A.show('las-lista');
    const { text, tasks } = las;
    const besvarade = las.svar.filter((x) => x !== null).length;
    $('#las-raknare').textContent = `${besvarade} av ${tasks.length} besvarade`;
    const fragor = tasks
      .map((t, i) => {
        const s = las.svar[i];
        const klar = s !== null;
        const alt = A.alternativHtml(t, (j) => (!klar ? '' : j === t.rattIndex ? 'ratt' : j === s ? 'fel' : 'nedtonad'));
        const fb = klar
          ? `<div class="feedback"><p class="fb-rubrik ${s === t.rattIndex ? 'ok' : 'bad'}">${s === t.rattIndex ? 'Rätt!' : `Fel – rätt svar är ${B[t.rattIndex]}.`}</p>
            ${s !== t.rattIndex && t.alternativ[s].misstag ? `<p class="misstag"><strong>Du valde ”${t.alternativ[s].html}”:</strong> ${t.alternativ[s].misstag}</p>` : ''}
            <ol class="losning">${t.losning.map((x) => `<li>${x}</li>`).join('')}</ol></div>`
          : '';
        return `<div class="card las-fraga" data-fraga-nr="${i}"><p class="fraga"><span class="las-nr">${i + 1}.</span> ${t.fraga}</p>
          <ol class="alternativ">${klar ? alt.replace(/<button /g, '<button disabled ') : alt}</ol>${fb}</div>`;
      })
      .join('');
    const klart = besvarade === tasks.length;
    const ratt = las.svar.filter((s, i) => s === tasks[i].rattIndex).length;
    $('#las-lasare').innerHTML = `${vaxlareHtml(`Frågor (${tasks.length})`)}
      <article class="card las-text">${tasks[0].lasText}</article>
      <div class="las-fragor">${fragor}
        ${klart ? `<div class="card las-klar"><h2>${ratt} av ${tasks.length} rätt</h2>
          <div class="knapprad"><button type="button" class="btn btn-primary" id="las-nasta-text">Nästa text</button>
          <button type="button" class="btn" data-goto="las-lista">Alla texter</button></div></div>` : ''}
      </div>`;
    const beh = $('#las-lasare');
    koppla(beh, text.id);
    for (const kort of beh.querySelectorAll('.las-fraga')) {
      const i = Number(kort.dataset.fragaNr);
      for (const b of kort.querySelectorAll('.alt:not(:disabled)')) b.addEventListener('click', () => svara(i, Number(b.dataset.i)));
    }
    kopplaBelagg(beh);
    const nasta = $('#las-nasta-text');
    if (nasta) nasta.addEventListener('click', nastaText);
  }

  function svara(i, j) {
    if (las.svar[i] !== null) return;
    las.svar[i] = j;
    const t = las.tasks[i];
    // Tiden räknas från förra svaret (eller från att texten öppnades).
    const nu = Date.now();
    // Riktiga texter är ett extra: de räknas inte in i statistiken (bara "senast läst").
    if (!las.riktig) HP.progress.record(t, j === t.rattIndex, nu - las.start, 'las');
    las.start = nu;
    const y = window.scrollY;
    renderLasare();
    window.scrollTo(0, y);
    if (las.svar.every((x) => x !== null)) sparaLast(las.text.id, las.svar.filter((s, k) => s === las.tasks[k].rattIndex).length, las.tasks.length);
  }

  /** Nästa text i samma grupp: först olästa, sedan den som lästes för längst sedan. */
  function nastaText() {
    const l = lasta();
    const bank = las.bank;
    const alla = bank ? riktigaBanker().flatMap((b) => b.texter.map((t) => ({ t, b }))) : L.texter.map((t) => ({ t, b: null }));
    const kandidater = alla.filter((x) => x.t.id !== las.text.id);
    if (!kandidater.length) return A.show('las-lista');
    kandidater.sort((a, b) => ((l[a.t.id] && l[a.t.id].t) || 0) - ((l[b.t.id] && l[b.t.id].t) || 0));
    oppna(kandidater[0].t.id, kandidater[0].b);
  }

  // ---------- Koppling till resten av appen ----------
  A.vyer['las-lista'] = renderLista;
  A.vyer.las = renderLasare;
  $('#starta-las').addEventListener('click', () => A.show('las-lista'));

  HP.lasUI = { vaxlareHtml, koppla, kopplaBelagg, visaBelagg, lasta };
})();
