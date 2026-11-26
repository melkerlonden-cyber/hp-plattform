/*
 * Exakt bråkräkning. Bråk förkortas alltid och nämnaren är alltid positiv.
 */
(function (root) {
  'use strict';
  const HP = (root.HP = root.HP || {});

  function gcd(a, b) {
    a = Math.abs(a);
    b = Math.abs(b);
    while (b) [a, b] = [b, a % b];
    return a;
  }

  function lcm(a, b) {
    return Math.abs(a * b) / gcd(a, b);
  }

  class Frac {
    constructor(n, d = 1) {
      if (!Number.isInteger(n) || !Number.isInteger(d)) {
        throw new Error(`Bråk måste ha heltal: ${n}/${d}`);
      }
      if (d === 0) throw new Error('Nämnaren får inte vara 0');
      if (d < 0) {
        n = -n;
        d = -d;
      }
      const g = gcd(n, d) || 1;
      this.n = n / g + 0; // + 0 tar bort -0
      this.d = d / g;
      if (this.n === 0) this.d = 1;
    }

    static from(x) {
      if (x instanceof Frac) return x;
      if (Number.isInteger(x)) return new Frac(x, 1);
      throw new Error(`Kan inte göra bråk av ${x}`);
    }

    add(o) {
      o = Frac.from(o);
      return new Frac(this.n * o.d + o.n * this.d, this.d * o.d);
    }
    sub(o) {
      o = Frac.from(o);
      return new Frac(this.n * o.d - o.n * this.d, this.d * o.d);
    }
    mul(o) {
      o = Frac.from(o);
      return new Frac(this.n * o.n, this.d * o.d);
    }
    div(o) {
      o = Frac.from(o);
      if (o.n === 0) throw new Error('Division med 0');
      return new Frac(this.n * o.d, this.d * o.n);
    }
    neg() {
      return new Frac(-this.n, this.d);
    }
    inv() {
      return new Frac(this.d, this.n);
    }
    pow(k) {
      let r = new Frac(1);
      for (let i = 0; i < Math.abs(k); i++) r = r.mul(this);
      return k < 0 ? r.inv() : r;
    }
    equals(o) {
      o = Frac.from(o);
      return this.n === o.n && this.d === o.d;
    }
    compare(o) {
      o = Frac.from(o);
      return Math.sign(this.n * o.d - o.n * this.d);
    }
    isInteger() {
      return this.d === 1;
    }
    toNumber() {
      return this.n / this.d;
    }
    toString() {
      return this.d === 1 ? String(this.n) : `${this.n}/${this.d}`;
    }
  }

  HP.Frac = Frac;
  HP.frac = (n, d) => new Frac(n, d);
  HP.gcd = gcd;
  HP.lcm = lcm;
})(typeof globalThis !== 'undefined' ? globalThis : this);
