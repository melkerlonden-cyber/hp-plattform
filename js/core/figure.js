/*
 * SVG-figurer för geometriuppgifter. Figurerna är inte skalenliga (precis som
 * på HP) men formen följer värdena ungefär så att de ser naturliga ut.
 *
 * En mall returnerar `figur: { typ, ... }` (eller en lista av sådana) och
 * motorn gör om den till SVG med HP.figur.render().
 *
 * Etiketter som visar uppgiftens värden har klassen "lbl" – testet kontrollerar
 * att alla tal i dem finns i uppgiftstexten och tvärtom. Skalstreck i
 * koordinatsystem har klassen "tick" och kontrolleras inte.
 */
(function (root) {
  'use strict';
  const HP = (root.HP = root.HP || {});

  const W = 320;
  const H = 210;
  const PAD = 38;
  const DEG = Math.PI / 180;

  const r1 = (x) => Math.round(x * 10) / 10;
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));

  // ---------- Vektorhjälp ----------
  const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const mul = (a, k) => [a[0] * k, a[1] * k];
  const len = (a) => Math.hypot(a[0], a[1]);
  const unit = (a) => mul(a, 1 / (len(a) || 1));
  const mid = (a, b) => mul(add(a, b), 0.5);
  const centroid = (ps) => mul(ps.reduce(add, [0, 0]), 1 / ps.length);

  // ---------- SVG-primitiver ----------
  function text(p, s, { cls = 'lbl', anchor = 'middle', size } = {}) {
    const fs = size ? ` font-size="${size}"` : '';
    return `<text class="${cls}" x="${r1(p[0])}" y="${r1(p[1])}" text-anchor="${anchor}" dominant-baseline="central"${fs}>${esc(s)}</text>`;
  }
  const line = (a, b, cls = 'edge') => `<line class="${cls}" x1="${r1(a[0])}" y1="${r1(a[1])}" x2="${r1(b[0])}" y2="${r1(b[1])}"/>`;
  const polygon = (ps, cls = 'shape') => `<polygon class="${cls}" points="${ps.map((p) => `${r1(p[0])},${r1(p[1])}`).join(' ')}"/>`;
  const dot = (p, r = 2.6) => `<circle class="dot" cx="${r1(p[0])}" cy="${r1(p[1])}" r="${r}"/>`;

  function svg(body, h = H, w = W) {
    return `<svg class="figur" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="Figur (ej skalenlig)" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
  }

  /** Skalar och centrerar punkter (matematiska koordinater, y uppåt) till SVG-rutan. */
  function fit(ps, { w = W, h = H, pad = PAD, padX = pad, padBottom = pad } = {}) {
    const xs = ps.map((p) => p[0]);
    const ys = ps.map((p) => p[1]);
    const minX = Math.min(...xs), maxX = Math.max(...xs);
    const minY = Math.min(...ys), maxY = Math.max(...ys);
    const s = Math.min((w - 2 * padX) / (maxX - minX || 1), (h - pad - padBottom) / (maxY - minY || 1));
    const ox = (w - s * (maxX - minX)) / 2;
    const oy = pad + (h - pad - padBottom - s * (maxY - minY)) / 2;
    return (p) => [ox + (p[0] - minX) * s, oy + (maxY - p[1]) * s];
  }

  /** Vinkelbåge vid V mellan riktningarna mot P och Q, plus etikett i bisektrisen. */
  function angleMark(V, P, Q, label, { r = 20, rat = false } = {}) {
    const u1 = unit(sub(P, V));
    const u2 = unit(sub(Q, V));
    let out = '';
    if (rat) {
      const a = add(V, mul(u1, 11)), b = add(V, mul(u2, 11)), c = add(a, mul(u2, 11));
      out += `<polyline class="mark" points="${r1(a[0])},${r1(a[1])} ${r1(c[0])},${r1(c[1])} ${r1(b[0])},${r1(b[1])}"/>`;
    } else {
      const s = add(V, mul(u1, r)), e = add(V, mul(u2, r));
      const cross = u1[0] * u2[1] - u1[1] * u2[0];
      out += `<path class="mark" d="M${r1(s[0])},${r1(s[1])} A${r},${r} 0 0 ${cross > 0 ? 1 : 0} ${r1(e[0])},${r1(e[1])}"/>`;
    }
    if (label != null && label !== '') {
      const bis = unit(add(u1, u2));
      const d = r + 10 + String(label).length * 2.6;
      out += text(add(V, mul(bis, d)), label);
    }
    return out;
  }

  /** Etikett vid sträckan AB, utanför figuren (bort från punkten C). */
  function sideLabel(A, B, C, label, off = 13) {
    if (label == null || label === '') return '';
    const d = sub(B, A);
    let n = unit([-d[1], d[0]]);
    const M = mid(A, B);
    if ((C[0] - M[0]) * n[0] + (C[1] - M[1]) * n[1] > 0) n = mul(n, -1);
    const anchor = n[0] > 0.45 ? 'start' : n[0] < -0.45 ? 'end' : 'middle';
    return text(add(M, mul(n, off + (anchor === 'middle' ? 2 : 0))), label, { anchor });
  }

  /** Två små streck på en sträcka (lika långa sidor). */
  function tick(A, B, antal = 1) {
    const M = mid(A, B);
    const d = unit(sub(B, A));
    const n = [-d[1], d[0]];
    let out = '';
    for (let i = 0; i < antal; i++) {
      const c = add(M, mul(d, (i - (antal - 1) / 2) * 5));
      out += line(add(c, mul(n, 5)), sub(c, mul(n, 5)), 'mark');
    }
    return out;
  }

  const caption = (s, h = H) => (s ? text([W / 2, h - 12], s) : '');

  // ---------- Figurtyper ----------

  /**
   * Triangel. vinklar = [vänster basvinkel, höger basvinkel] styr formen.
   * sidor: { bas, vanster, hoger }, vinkelEtiketter: { vanster, hoger, topp },
   * hojd: etikett för streckad höjd, lika: markera lika ben, ratvinkel: 'vanster' | 'hoger',
   * horn: { vanster, hoger, topp } – hörnens namn (t.ex. A, B, C), utanför triangeln.
   */
  function triangel(o) {
    let [a, b] = o.vinklar || [55, 68];
    if (!o.ratvinkel && a === 90) o = { ...o, ratvinkel: 'vanster' };
    if (!o.ratvinkel && b === 90) o = { ...o, ratvinkel: 'hoger' };
    a = clamp(a, 30, 120);
    b = clamp(b, 30, 120);
    if (a + b > 158) {
      const k = 158 / (a + b);
      a *= k;
      b *= k;
    }
    if (o.ratvinkel === 'vanster') a = 90;
    if (o.ratvinkel === 'hoger') b = 90;
    const t = Math.sin(b * DEG) / Math.sin((a + b) * DEG);
    const m = [[0, 0], [1, 0], [t * Math.cos(a * DEG), t * Math.sin(a * DEG)]];
    const fotM = [m[2][0], 0];
    const T = fit(o.hojd ? [...m, fotM] : m, { padBottom: o.bildtext ? 52 : PAD, padX: 56 });
    const [A, B, C] = m.map(T);
    const fot = T(fotM);
    const e = o.vinkelEtiketter || {};
    const s = o.sidor || {};
    let body = polygon([A, B, C]);
    if (o.hojd) {
      if (fot[0] < A[0] || fot[0] > B[0]) body += line(fot[0] < A[0] ? A : B, fot, 'dash');
      body += line(C, fot, 'dash');
      body += angleMark(fot, C, fot[0] < A[0] ? B : A, '', { rat: true });
      body += text(add(mid(C, fot), [7, 0]), o.hojd, { anchor: 'start' });
    }
    body += angleMark(A, B, C, e.vanster, { rat: o.ratvinkel === 'vanster' });
    body += angleMark(B, C, A, e.hoger, { rat: o.ratvinkel === 'hoger' });
    if (e.topp != null) body += angleMark(C, A, B, e.topp);
    body += sideLabel(A, B, C, s.bas, 14);
    body += sideLabel(A, C, B, s.vanster);
    body += sideLabel(B, C, A, s.hoger);
    if (o.lika) body += tick(A, C) + tick(B, C);
    if (o.horn) {
      const G = centroid([A, B, C]);
      [[A, o.horn.vanster], [B, o.horn.hoger], [C, o.horn.topp]].forEach(([P, namn]) => {
        if (namn) body += text(add(P, mul(unit(sub(P, G)), 14)), namn);
      });
    }
    return svg(body + caption(o.bildtext));
  }

  /** Rektangel (eller kvadrat). b, h styr proportionerna; bredd, hojd är etiketter. */
  function rektangel(o) {
    const ratio = clamp((o.b || 3) / (o.h || 2), 0.5, 2.6);
    const ps = [[0, 0], [ratio, 0], [ratio, 1], [0, 1]];
    const T = fit(ps, { padBottom: o.bildtext ? 52 : PAD, pad: 30, padX: 62 });
    const [A, B, C, D] = ps.map(T);
    let body = polygon([A, B, C, D]);
    for (const [P, Q, R] of [[A, B, C], [B, C, D], [C, D, A], [D, A, B]]) body += angleMark(Q, P, R, '', { rat: true });
    if (o.diagonal) body += line(D, B, 'dash');
    body += sideLabel(A, B, C, o.bredd, 14);
    body += sideLabel(B, C, A, o.hojd);
    if (o.kvadrat) body += tick(A, B) + tick(B, C) + tick(C, D) + tick(D, A);
    return svg(body + caption(o.bildtext));
  }

  /** Parallelltrapets med a (nedre), b (övre) och streckad höjd h. */
  function trapets(o) {
    const a = o.a || 5, b = clamp((o.b || 3) / a, 0.3, 1.6) * a;
    const hh = clamp((o.h || 3) / a, 0.3, 0.8) * a;
    const x0 = (a - b) * 0.3;
    const ps = [[0, 0], [a, 0], [x0 + b, hh], [x0, hh]];
    const fotM = [x0, 0];
    const T = fit([...ps, fotM, [Math.min(0, x0), 0]]);
    const [A, B, C, D] = ps.map(T);
    const fot = T(fotM);
    let body = polygon([A, B, C, D]);
    body += line(D, fot, 'dash');
    body += angleMark(fot, D, B, '', { rat: true });
    body += text(add(mid(D, fot), [7, 0]), o.etiketter.h, { anchor: 'start' });
    body += sideLabel(A, B, C, o.etiketter.a, 14);
    body += sideLabel(D, C, A, o.etiketter.b, 13);
    return svg(body);
  }

  /** Cirkel med radie (eller diameter) och ev. bildtext. */
  function cirkel(o) {
    const h = o.bildtext ? H : H - 20;
    const c = [W / 2, (h - (o.bildtext ? 30 : 0)) / 2 + 4];
    const R = Math.min(70, c[1] - 18);
    let body = `<circle class="shape" cx="${c[0]}" cy="${r1(c[1])}" r="${r1(R)}"/>` + dot(c);
    if (o.diameter) {
      body += line([c[0] - R, c[1]], [c[0] + R, c[1]], 'edge');
      body += text([c[0], c[1] - 11], o.diameter);
    } else if (o.radie) {
      const p = add(c, [R * Math.cos(-25 * DEG), R * Math.sin(-25 * DEG)]);
      body += line(c, p, 'edge');
      body += text(add(mid(c, p), [-4, -12]), o.radie);
    }
    return svg(body + caption(o.bildtext, h), h);
  }

  /** Sidovinklar: rak linje med en stråle. hoger = vinkeln till höger om strålen. */
  function sidovinklar(o) {
    const theta = clamp(o.hogerVarde || 60, 32, 148) * DEG;
    const O = [W / 2, H - 55];
    const L = 130;
    const ray = add(O, [L * 0.85 * Math.cos(theta), -L * 0.85 * Math.sin(theta)]);
    const left = [O[0] - L, O[1]], right = [O[0] + L, O[1]];
    let body = line(left, right, 'edge') + line(O, ray, 'edge') + dot(O);
    body += angleMark(O, right, ray, o.hoger, { r: 24 });
    body += angleMark(O, ray, left, o.vanster, { r: 30 });
    return svg(body, H - 20);
  }

  /** Två linjer som skär varandra; etiketter på två motstående (vertikala) vinklar. */
  function vertikalvinklar(o) {
    const v = clamp(o.varde || 70, 40, 140) * DEG;
    const O = [W / 2, (H - 20) / 2];
    const L = 120;
    const d1 = [Math.cos(v / 2), -Math.sin(v / 2)], d2 = [Math.cos(-v / 2), -Math.sin(-v / 2)];
    const p1 = add(O, mul(d1, L)), q1 = sub(O, mul(d1, L));
    const p2 = add(O, mul(d2, L)), q2 = sub(O, mul(d2, L));
    let body = line(q1, p1, 'edge') + line(q2, p2, 'edge') + dot(O);
    body += angleMark(O, p2, p1, o.hoger, { r: 26 });
    body += angleMark(O, q2, q1, o.vanster, { r: 26 });
    return svg(body, H - 20);
  }

  /** Regelbunden n-hörning med en markerad innervinkel. */
  function polygonFig(o) {
    const n = o.n;
    const ps = [];
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 - Math.PI / n + (2 * Math.PI * i) / n;
      ps.push([Math.cos(a), -Math.sin(a)]);
    }
    const T = fit(ps, { pad: 22 });
    const P = ps.map(T);
    let body = polygon(P);
    for (let i = 0; i < n; i++) body += tick(P[i], P[(i + 1) % n]);
    body += angleMark(P[0], P[1], P[n - 1], o.etikett, { r: 18 });
    return svg(body);
  }

  /**
   * Koordinatsystem med rutnät och linjer genom givna punkter.
   * mini: liten variant för svarsalternativ (kvadratisk, färre siffror på axlarna).
   */
  function koordinatsystem(o) {
    const { xmin, xmax, ymin, ymax } = o;
    const w = o.mini ? 200 : W, h = o.mini ? 200 : 300;
    const fs = o.mini ? 20 : 10;
    const pad = 16;
    const s = Math.min((w - 2 * pad) / (xmax - xmin), (h - 2 * pad) / (ymax - ymin));
    const ox = (w - s * (xmax - xmin)) / 2, oy = (h - s * (ymax - ymin)) / 2;
    const T = (p) => [ox + (p[0] - xmin) * s, oy + (ymax - p[1]) * s];
    let body = '';
    for (let x = xmin; x <= xmax; x++) body += line(T([x, ymin]), T([x, ymax]), 'grid');
    for (let y = ymin; y <= ymax; y++) body += line(T([xmin, y]), T([xmax, y]), 'grid');
    body += line(T([xmin, 0]), T([xmax, 0]), 'axis') + line(T([0, ymin]), T([0, ymax]), 'axis');
    body += text(add(T([xmax, 0]), [-6, -9]), 'x', { cls: 'tick' });
    body += text(add(T([0, ymax]), [9, 6]), 'y', { cls: 'tick' });
    for (let x = xmin; x <= xmax; x++) if (x !== 0 && x % (o.steg || 1) === 0) body += text(add(T([x, 0]), [0, fs]), String(x).replace('-', '−'), { cls: 'tick', size: fs });
    for (let y = ymin; y <= ymax; y++) if (y !== 0 && y % (o.steg || 1) === 0) body += text(add(T([0, y]), [-8, 0]), String(y).replace('-', '−'), { cls: 'tick', anchor: 'end', size: fs });
    for (const l of o.linjer || []) {
      // Förläng linjen genom punkterna till rutans kanter.
      const [x1, y1] = l.p1, [x2, y2] = l.p2;
      const pts = [];
      const k = (y2 - y1) / (x2 - x1);
      for (const x of [xmin, xmax]) pts.push([x, y1 + k * (x - x1)]);
      for (const y of [ymin, ymax]) if (k !== 0) pts.push([x1 + (y - y1) / k, y]);
      const inne = pts.filter((p) => p[0] >= xmin - 1e-9 && p[0] <= xmax + 1e-9 && p[1] >= ymin - 1e-9 && p[1] <= ymax + 1e-9);
      inne.sort((p, q) => p[0] - q[0]);
      body += line(T(inne[0]), T(inne[inne.length - 1]), 'plot');
      if (l.namn) body += text(add(T(inne[inne.length - 1]), [-10, inne[inne.length - 1][1] >= ymax - 1e-9 ? 10 : -10]), l.namn, { cls: 'tick' });
    }
    for (const p of o.punkter || []) body += dot(T(p), 3.4);
    return svg(body, h, w);
  }

  const TYPER = { triangel, rektangel, trapets, cirkel, sidovinklar, vertikalvinklar, polygon: polygonFig, koordinatsystem };

  HP.figur = {
    render(spec) {
      if (!spec) return '';
      const list = Array.isArray(spec) ? spec : [spec];
      const svgs = list.map((s) => {
        const f = TYPER[s.typ];
        if (!f) throw new Error(`okänd figurtyp ${s.typ}`);
        return f(s);
      });
      return `<div class="figurer">${svgs.join('')}</div>`;
    },
    /** Bara SVG:n för en figur, t.ex. en graf som svarsalternativ. */
    svg(spec) {
      const f = TYPER[spec.typ];
      if (!f) throw new Error(`okänd figurtyp ${spec.typ}`);
      return f(spec);
    },
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
