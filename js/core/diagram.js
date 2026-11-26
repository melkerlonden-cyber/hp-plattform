/*
 * Diagram för DTK: tabell, stapeldiagram, linjediagram, cirkeldiagram och karta.
 *
 * Varje diagram ritas från en spec med data. Geometrin skrivs så att testet kan
 * räkna tillbaka från pixlar till värden och jämföra med datan:
 *   - stapel/linje: <svg data-y0 data-ppu>, markeringar med class="dv" data-s data-k
 *   - cirkel: <svg data-cx data-cy>, sektorer class="dv" data-k (path M c L p1 A … p2 Z)
 *   - tabell: <td data-r data-k> med talet som text
 *   - karta: <text class="km" data-e> med sträckan
 * Färger följer en validerad kategorisk palett (s0–s5) i fast ordning.
 */
(function (root) {
  'use strict';
  const HP = (root.HP = root.HP || {});
  const fmt = () => HP.fmt;

  const W = 340;
  const r1 = (x) => Math.round(x * 10) / 10;
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const n = (x) => fmt().num(x, 2);

  function text(x, y, s, { cls = 'lbl', anchor = 'middle', attrs = '' } = {}) {
    return `<text class="${cls}" x="${r1(x)}" y="${r1(y)}" text-anchor="${anchor}" dominant-baseline="central"${attrs}>${esc(s)}</text>`;
  }

  /** Steg för axeln: 1, 2 eller 5 gånger en tiopotens, ungefär max/5. */
  function axelSteg(max) {
    const grov = max / 5;
    const p = 10 ** Math.floor(Math.log10(grov));
    const m = grov / p;
    return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p;
  }

  function legend(serier) {
    if (serier.length < 2) return '';
    return `<ul class="dtk-legend">${serier.map((s, i) => `<li><i class="sw s${i}"></i>${esc(s.namn)}</li>`).join('')}</ul>`;
  }

  function figure(spec, inner, extra = '') {
    return `<figure class="dtk" data-typ="${spec.typ}">
      ${spec.rubrik ? `<figcaption>${esc(spec.rubrik)}</figcaption>` : ''}
      ${extra}${inner}
      ${spec.fotnot ? `<p class="dtk-fotnot">${esc(spec.fotnot)}</p>` : ''}
    </figure>`;
  }

  /** Gemensam y-axel för stapel och linje. */
  function axlar(spec, maxVarde, H, padL, padT, padB) {
    const steg = spec.steg || axelSteg(maxVarde);
    const topp = Math.ceil(maxVarde / steg) * steg || steg;
    const plotH = H - padT - padB;
    const ppu = plotH / topp;
    const y0 = padT + plotH;
    let body = '';
    for (let v = 0; v <= topp + 1e-9; v += steg) {
      const y = y0 - v * ppu;
      body += `<line class="grid" x1="${padL}" x2="${W - 8}" y1="${r1(y)}" y2="${r1(y)}"/>`;
      body += text(padL - 6, y, n(v), { cls: 'tick', anchor: 'end', attrs: ` data-tick="${v}"` });
    }
    body += `<line class="axis" x1="${padL}" x2="${W - 8}" y1="${r1(y0)}" y2="${r1(y0)}"/>`;
    return { body, ppu, y0, topp, steg };
  }

  // ---------- Stapeldiagram ----------
  function stapel(spec) {
    const H = 238, padL = 44, padT = 26, padB = 30;
    const max = Math.max(...spec.serier.flatMap((s) => s.varden));
    const ax = axlar(spec, max, H, padL, padT, padB);
    const nKat = spec.kategorier.length, nSer = spec.serier.length;
    const band = (W - 8 - padL) / nKat;
    const gap = 2;
    const barW = Math.min(30, (band * 0.72 - gap * (nSer - 1)) / nSer);
    let body = ax.body;
    spec.kategorier.forEach((kat, k) => {
      const grupp = nSer * barW + (nSer - 1) * gap;
      const x0 = padL + k * band + (band - grupp) / 2;
      spec.serier.forEach((s, i) => {
        const v = s.varden[k];
        const h = v * ax.ppu;
        const x = x0 + i * (barW + gap);
        const y = ax.y0 - h;
        const rr = Math.min(4, h / 2, barW / 2);
        // Rundade övre hörn, rak bas (bara M/L/Q-par, så att testet kan läsa koordinaterna).
        const d = `M${r1(x)},${r1(ax.y0)} L${r1(x)},${r1(y + rr)} Q${r1(x)},${r1(y)} ${r1(x + rr)},${r1(y)} L${r1(x + barW - rr)},${r1(y)} Q${r1(x + barW)},${r1(y)} ${r1(x + barW)},${r1(y + rr)} L${r1(x + barW)},${r1(ax.y0)} Z`;
        body += `<path class="dv bar s${i}" data-s="${i}" data-k="${k}" d="${d}"><title>${esc(`${s.namn}, ${kat}: ${n(v)}`)}</title></path>`;
        if (spec.visaVarden !== false) body += text(x + barW / 2, y - 8, n(v), { cls: 'varde', attrs: ` data-s="${i}" data-k="${k}"` });
      });
      body += text(padL + k * band + band / 2, ax.y0 + 14, kat, { cls: 'kat' });
    });
    if (spec.enhet) body += text(6, 7, spec.enhet, { cls: 'tick', anchor: 'start' });
    const svg = `<svg class="diagram" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(spec.rubrik || 'Stapeldiagram')}" data-y0="${r1(ax.y0)}" data-ppu="${ax.ppu}">${body}</svg>`;
    return figure(spec, svg, legend(spec.serier));
  }

  // ---------- Linjediagram ----------
  function linje(spec) {
    const H = 248, padL = 44, padT = 26, padB = 30;
    const max = Math.max(...spec.serier.flatMap((s) => s.varden));
    const ax = axlar(spec, max, H, padL, padT, padB);
    const nKat = spec.kategorier.length;
    const band = (W - 8 - padL - 34) / (nKat - 1);
    const X = (k) => padL + 14 + k * band;
    let body = ax.body;
    spec.kategorier.forEach((kat, k) => (body += text(X(k), ax.y0 + 14, kat, { cls: 'kat' })));
    spec.serier.forEach((s, i) => {
      const pts = s.varden.map((v, k) => [X(k), ax.y0 - v * ax.ppu]);
      body += `<polyline class="linje s${i}" points="${pts.map((p) => `${r1(p[0])},${r1(p[1])}`).join(' ')}"/>`;
      pts.forEach((p, k) => {
        body += `<circle class="dv punkt s${i}" data-s="${i}" data-k="${k}" cx="${r1(p[0])}" cy="${r1(p[1])}" r="4"><title>${esc(`${s.namn}, ${spec.kategorier[k]}: ${n(s.varden[k])}`)}</title></circle>`;
      });
    });
    if (spec.enhet) body += text(6, 7, spec.enhet, { cls: 'tick', anchor: 'start' });
    const svg = `<svg class="diagram" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(spec.rubrik || 'Linjediagram')}" data-y0="${r1(ax.y0)}" data-ppu="${ax.ppu}">${body}</svg>`;
    return figure(spec, svg, legend(spec.serier));
  }

  // ---------- Cirkeldiagram ----------
  function cirkel(spec) {
    const H = 210, cx = 105, cy = 105, R = 88;
    const total = spec.delar.reduce((a, d) => a + d.varde, 0);
    let vinkel = -Math.PI / 2;
    let body = '';
    const lista = [];
    spec.delar.forEach((del, k) => {
      const andel = del.varde / total;
      const v2 = vinkel + andel * 2 * Math.PI;
      const p1 = [cx + R * Math.cos(vinkel), cy + R * Math.sin(vinkel)];
      const p2 = [cx + R * Math.cos(v2), cy + R * Math.sin(v2)];
      const stor = andel > 0.5 ? 1 : 0;
      const d = `M${cx},${cy} L${p1[0].toFixed(3)},${p1[1].toFixed(3)} A${R},${R} 0 ${stor} 1 ${p2[0].toFixed(3)},${p2[1].toFixed(3)} Z`;
      body += `<path class="dv sektor s${k}" data-k="${k}" d="${d}"><title>${esc(`${del.namn}: ${n(andel * 100)} %`)}</title></path>`;
      if (andel >= 0.07) {
        const mitt = (vinkel + v2) / 2;
        body += text(cx + R * 0.62 * Math.cos(mitt), cy + R * 0.62 * Math.sin(mitt), `${n(andel * 100)} %`, { cls: 'sektor-text', attrs: ` data-k="${k}"` });
      }
      lista.push(`<li><i class="sw s${k}"></i>${esc(del.namn)} <strong>${n(andel * 100)} %</strong></li>`);
      vinkel = v2;
    });
    const svg = `<svg class="diagram cirkel" viewBox="0 0 ${H} ${H}" width="${H}" height="${H}" role="img" aria-label="${esc(spec.rubrik || 'Cirkeldiagram')}" data-cx="${cx}" data-cy="${cy}">${body}</svg>`;
    return figure(spec, `<div class="cirkel-rad">${svg}<ul class="dtk-legend lodrat">${lista.join('')}</ul></div>`);
  }

  // ---------- Tabell ----------
  function tabell(spec) {
    const cell = (v) => (typeof v === 'number' ? fmt().num(v, 2) : esc(v));
    const head = `<tr><th scope="col">${esc(spec.hornrubrik || '')}</th>${spec.kolumner.map((k) => `<th scope="col">${esc(k)}</th>`).join('')}</tr>`;
    const rows = spec.rader
      .map((r, ri) => `<tr><th scope="row">${esc(r.namn)}</th>${r.varden.map((v, k) => `<td data-r="${ri}" data-k="${k}">${cell(v)}</td>`).join('')}</tr>`)
      .join('');
    return figure(spec, `<div class="tabell-wrap"><table class="dtk-tabell"><thead>${head}</thead><tbody>${rows}</tbody></table></div>`);
  }

  // ---------- Karta / schema ----------
  function karta(spec) {
    const H = 240, pad = 26, padX = 64;
    const X = (x) => padX + (x / 100) * (W - 2 * padX);
    const Y = (y) => pad + (y / 100) * (H - 2 * pad);
    const pos = Object.fromEntries(spec.noder.map((nd) => [nd.id, [X(nd.x), Y(nd.y)]]));
    let body = '';
    spec.kanter.forEach((e, i) => {
      const [a, b] = [pos[e.a], pos[e.b]];
      body += `<line class="vag" x1="${r1(a[0])}" y1="${r1(a[1])}" x2="${r1(b[0])}" y2="${r1(b[1])}"/>`;
    });
    spec.kanter.forEach((e, i) => {
      const [a, b] = [pos[e.a], pos[e.b]];
      const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      body += `<rect class="km-bg" x="${r1(m[0] - 13)}" y="${r1(m[1] - 8)}" width="26" height="16" rx="4"/>`;
      body += text(m[0], m[1], n(e.km), { cls: 'km', attrs: ` data-e="${i}"` });
    });
    spec.noder.forEach((nd) => {
      const [x, y] = pos[nd.id];
      body += `<circle class="ort" cx="${r1(x)}" cy="${r1(y)}" r="6"/>`;
      // Orter längst ut får namnet vid sidan, övriga ovanför/under punkten.
      if (nd.x < 20) body += text(x - 11, y, nd.namn, { cls: 'ort-namn', anchor: 'end' });
      else if (nd.x > 80) body += text(x + 11, y, nd.namn, { cls: 'ort-namn', anchor: 'start' });
      else body += text(x, y + (nd.y < 50 ? -15 : 16), nd.namn, { cls: 'ort-namn' });
    });
    const svg = `<svg class="diagram karta" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(spec.rubrik || 'Karta')}">${body}</svg>`;
    return figure(spec, svg);
  }

  const TYPER = { stapel, linje, cirkel, tabell, karta };

  HP.diagram = {
    render(spec) {
      const list = Array.isArray(spec) ? spec : [spec];
      return `<div class="dtk-diagram">${list
        .map((s) => {
          if (!TYPER[s.typ]) throw new Error(`okänd diagramtyp ${s.typ}`);
          return TYPER[s.typ](s);
        })
        .join('')}</div>`;
    },
    axelSteg,
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
