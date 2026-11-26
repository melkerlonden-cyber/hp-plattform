/*
 * Svensk formatering av tal och uttryck som HTML.
 * Decimalkomma, typografiskt minustecken, mellanrum som tusentalsavgränsare
 * (från 10 000) och staplade bråk.
 */
(function (root) {
  'use strict';
  const HP = (root.HP = root.HP || {});

  const MINUS = '−'; // −
  const THIN = ' '; // smalt hårt mellanslag

  /** Avrundar x till maxDec decimaler och skriver det på svenska. */
  function num(x, maxDec = 2) {
    if (typeof x !== 'number' || !Number.isFinite(x)) return String(x);
    const f = 10 ** maxDec;
    let r = Math.round(x * f) / f;
    if (Object.is(r, -0)) r = 0;
    let s = Math.abs(r).toFixed(maxDec);
    if (s.includes('.')) s = s.replace(/0+$/, '').replace(/\.$/, '');
    let [int, dec] = s.split('.');
    if (int.length > 4) int = int.replace(/\B(?=(\d{3})+(?!\d))/g, THIN);
    return (r < 0 ? MINUS : '') + int + (dec ? ',' + dec : '');
  }

  /** Staplat bråk av två HTML-delar. */
  function fracHtml(numHtml, denHtml) {
    return `<span class="frac"><span class="frac-n">${numHtml}</span><span class="frac-d">${denHtml}</span></span>`;
  }

  /** Bråk som HTML. Heltal skrivs som vanliga tal. */
  function frac(f) {
    f = HP.Frac.from(f);
    if (f.d === 1) return num(f.n);
    const sign = f.n < 0 ? MINUS : '';
    return sign + fracHtml(String(Math.abs(f.n)), String(f.d));
  }

  /** Oförkortat bråk n/d (för att visa uppgiften som den är skriven). */
  function fracRaw(n, d) {
    const sign = n * d < 0 ? MINUS : '';
    return sign + fracHtml(String(Math.abs(n)), String(Math.abs(d)));
  }

  /** Potens som HTML. Negativa baser sätts inom parentes. */
  function pow(base, exp) {
    const b = typeof base === 'number' ? (base < 0 ? `(${num(base)})` : num(base)) : base;
    const e = typeof exp === 'number' ? num(exp) : exp;
    return `${b}<sup>${e}</sup>`;
  }

  /** Talet med tecken framför, för att bygga uttryck: "+ 3", "− 3". */
  function signed(x, first = false) {
    const s = num(Math.abs(x));
    if (first) return x < 0 ? MINUS + s : s;
    return x < 0 ? ` ${MINUS} ${s}` : ` + ${s}`;
  }

  /**
   * Linjärt uttryck a·v + b, t.ex. linear(3, 'x', -5) = "3x − 5".
   * Hanterar a = 1, a = −1, a = 0 och b = 0.
   */
  function linear(a, v, b) {
    let s = '';
    if (a === 1) s = v;
    else if (a === -1) s = MINUS + v;
    else if (a !== 0) s = num(a) + v;
    if (b !== 0 || s === '') s += s === '' ? num(b) : signed(b);
    return s;
  }

  /** Talet, med parentes om det är negativt (för produkter). */
  function paren(x) {
    return x < 0 ? `(${num(x)})` : num(x);
  }

  /** Räta linjens ekvation y = kx + m, där k och m kan vara bråk. */
  function linje(k, m) {
    const F = HP.Frac;
    k = F.from(k);
    m = F.from(m);
    const absF = (f) => new F(Math.abs(f.n), f.d);
    let s = '';
    if (k.n !== 0) {
      const a = absF(k);
      s += (k.n < 0 ? MINUS : '') + (a.n === 1 && a.d === 1 ? '' : frac(a)) + 'x';
    }
    if (k.n === 0) s += frac(m);
    else if (m.n !== 0) s += (m.n < 0 ? ` ${MINUS} ` : ' + ') + frac(absF(m));
    return 'y = ' + s;
  }

  /** Polynom a·x² + b·x + c (heltal) som HTML, t.ex. "x² − 6x + 9". */
  function poly(a, b, c, v = 'x') {
    const termer = [];
    if (a) termer.push([a, v + '²']);
    if (b) termer.push([b, v]);
    if (c || !termer.length) termer.push([c, '']);
    return termer
      .map(([k, t], i) => {
        const abs = Math.abs(k);
        const coef = abs === 1 && t ? '' : num(abs);
        const tecken = k < 0 ? (i === 0 ? MINUS : ` ${MINUS} `) : i === 0 ? '' : ' + ';
        return tecken + coef + t;
      })
      .join('');
  }

  HP.fmt = { MINUS, num, frac, fracRaw, fracHtml, pow, signed, linear, paren, linje, poly };
})(typeof globalThis !== 'undefined' ? globalThis : this);
