/*
 * Oberoende kontroller av alla räknade värden i genomgångarna.
 *
 * Varje funktion får genomgångens indata och räknar fram samma nycklar som
 * genomgångens berakna() – men på ett eget sätt (uppräkning av utfall,
 * sökning, stickprov). Testet kräver att nycklarna är exakt desamma och att
 * alla värden stämmer.
 */
'use strict';

const { _kvaFromSamples: kvaFromSamples } = require('./checkers.js');

/** Exakt sannolikhet som bråk [gynnsamma, alla] genom att räkna upp utfall. */
function rakna(utfall, gynnsamt) {
  let g = 0;
  for (const u of utfall) if (gynnsamt(u)) g++;
  return { t: g, n: utfall.length, v: g / utfall.length };
}
/** Alla följder av längd k ur mängden m. */
function foljder(m, k) {
  if (k === 0) return [[]];
  return foljder(m, k - 1).flatMap((f) => m.map((x) => [...f, x]));
}
/** Ordnade par av olika element ur en lista (dragning utan återläggning). */
function parUtan(lista) {
  const ut = [];
  lista.forEach((a, i) => lista.forEach((b, j) => i !== j && ut.push([a, b])));
  return ut;
}
const kulor = (roda, bla) => [...Array(roda).fill('r'), ...Array(bla).fill('b')];
const tarning = (s) => Array.from({ length: s }, (_, i) => i + 1);

/** Söker hur många som är med i båda grupperna (inklusion–exklusion genom prövning). */
function bada(total, a, b, ingen) {
  for (let x = 0; x <= Math.min(a, b); x++) if (a - x + (b - x) + x + ingen === total) return x;
  throw new Error('ingen lösning');
}

/** Avgör KVA-svar för två uttryck över tillåtna x (stickprov). */
function kva(f, g, villkor) {
  const xs = [];
  for (let i = -400; i <= 400; i++) xs.push(i / 20, i / 7, i * 3);
  return kvaFromSamples(xs.filter(villkor).map((x) => [f(x), g(x)]));
}

module.exports = {
  sannolikhet(d) {
    const f = d.fika;
    const b = bada(f.personer, f.kaffe, f.te, f.varken);
    const mynt = ['k', 'g'];
    const tar = tarning(d.tarning);
    const pase = kulor(d.pase.roda, d.pase.bla);
    const pase2 = kulor(d.pase2.roda, d.pase2.bla);
    const kl = d.klass;
    const sexa = (x) => x === d.tarning;
    const ingenSexa1 = rakna(tar, (x) => !sexa(x));
    const ingenSexa2 = rakna(foljder(tar, 2), (u) => !u.some(sexa));
    const ingenSexa3 = rakna(foljder(tar, d.kast), (u) => !u.some(sexa));
    const tvaRoda = rakna(parUtan(pase), ([a, c]) => a === 'r' && c === 'r');
    const tvaRodaMed = rakna(foljder(pase, 2), ([a, c]) => a === 'r' && c === 'r');
    const tvaBla = rakna(parUtan(pase2), ([a, c]) => a === 'b' && c === 'b');
    return {
      dricker: f.personer - f.varken,
      summa: f.kaffe + f.te,
      bada: b,
      baraKaffe: f.kaffe - b,
      baraTe: f.te - b,
      pBada: b / f.personer,
      pEller: (f.personer - f.varken) / f.personer,
      pKrona: rakna(mynt, (x) => x === 'k').v,
      pSexa: rakna(tar, sexa).v,
      pKronaSexa: rakna(foljder(mynt, 1).flatMap((m) => tar.map((t) => [m[0], t])), ([m, t]) => m === 'k' && sexa(t)).v,
      pTvaKrona: rakna(foljder(mynt, 2), (u) => u.every((x) => x === 'k')).v,
      pIngenKrona: rakna(foljder(mynt, 3), (u) => !u.includes('k')).v,
      pMinstEnKrona: rakna(foljder(mynt, 3), (u) => u.includes('k')).v,
      fallaSumma: (f.kaffe + f.te) / f.personer,
      paseTotalt: pase.length,
      paseRoda2: d.pase.roda - 1,
      paseTotalt2: pase.length - 1,
      pTvaRoda: tvaRoda.v,
      pTvaRodaFel: tvaRodaMed.v,
      pIngenSexa1: ingenSexa1.v,
      pIngenSexa2: ingenSexa2.v,
      pNaiv: 2 / d.tarning,
      pMinstEnSexa2: 1 - ingenSexa2.v,
      klassSpelar: kl.elever - kl.inget,
      klassSumma: kl.fotboll + kl.handboll,
      klassBada: bada(kl.elever, kl.fotboll, kl.handboll, kl.inget),
      p2Totalt: pase2.length,
      p2Bla2: d.pase2.bla - 1,
      p2Totalt2: pase2.length - 1,
      p2Taljare: tvaBla.t,
      p2Namnare: tvaBla.n,
      p2Svar: tvaBla.v,
      pIngenSexa3: ingenSexa3.v,
      pMinstEnSexa3: 1 - ingenSexa3.v,
    };
  },

  'kva-strategi'(d) {
    const halv = d.halv[0] / d.halv[1];
    return {
      halv,
      testtal2: d.testtal * d.testtal,
      halv2: halv * halv,
      halv3: halv * halv * halv,
      vanligt2: d.vanligt * d.vanligt,
      vanligt3: d.vanligt * d.vanligt * d.vanligt,
      testtalGanger: d.vanligt * d.testtal,
      negativt2: d.negativt * d.negativt,
      negativt3: d.negativt * d.negativt * d.negativt,
      inv2: 1 / d.vanligt,
      invHalv: 1 / halv,
      heltal: [d.heltalMellan[0] + 1].find((x) => Number.isInteger(x) && x > d.heltalMellan[0] && x < d.heltalMellan[1] && x + 1 >= d.heltalMellan[1]),
      ett2: d.ett * d.ett,
      ett2x: d.vanligt * d.ett,
      svarNegativ: kva((x) => x * x, (x) => x * x * x, (x) => x < 0),
      svarMellan: kva((x) => x, (x) => x * x, (x) => x > 0 && x < 1),
      svarFri: kva((x) => x * x, (x) => d.vanligt * x, () => true),
      // vid x = 1/2: I = x³, II = x² → II större
      svarInline: kvaFromSamples([[halv ** 3, halv ** 2]]),
    };
  },
};

/** NOG-facit genom uppräkning (samma metod som för NOG-mallarna). */
const { _nogFacit: nogFacit } = require('./checkers.js');
function nog(punkter, p1, p2, mal) {
  return nogFacit(punkter, { k: ['a', 'b'], c: [[], []] }, (k, c, v) => (k === 'a' ? p1(v) : p2(v)), mal);
}
const rutnat = (xs, ys, f) => xs.flatMap((x) => ys.map((y) => f(x, y)));
const steg = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
/** Löser en ekvation eller olikhet genom att pröva x i små steg. */
const prova = (villkor) => {
  const ut = [];
  for (let i = -4000; i <= 4000; i++) if (villkor(i / 8)) ut.push(i / 8);
  return ut;
};

Object.assign(module.exports, {
  'nog-strategi'(d) {
    const ab = rutnat(steg(1, 100), steg(1, 100), (a, b) => ({ a, b })).filter((v) => v.a > v.b);
    return {
      anna: d.bo + d.skillnad,
      exAnna: d.exBo.map((b) => d.skillnad + b),
      dubbelSumma: d.summa + d.summa,
      enBulle: d.bullPris / d.bullar,
      x: prova((x) => prova((y) => x + y === d.ekvSumma && x - y === d.ekvSkillnad).length > 0)[0],
      k1: d.d1 / d.q,
      k2: d.d2 / d.q,
      svarExempel: nog(ab, (v) => v.a - v.b === d.skillnad, (v) => v.b === d.bo, (v) => v.a),
      svarA: nog(ab, (v) => v.a === 50, (v) => v.b === 3, (v) => v.a),
      svarBulle: nog(rutnat(steg(1, 200), steg(1, 200), (b, k) => ({ b, k })), (v) => d.bullar * v.b === d.bullPris, (v) => v.b < v.k, (v) => v.b),
      svarEkv: nog(rutnat(steg(-60, 60), steg(-60, 60), (x, y) => ({ x, y })), (v) => v.x + v.y === d.ekvSumma, (v) => v.x - v.y === d.ekvSkillnad, (v) => v.x),
      svarDelbar: nog(steg(1, 3000).map((n) => ({ n })), (v) => v.n % d.d1 === 0, (v) => v.n % d.d2 === 0, (v) => v.n % d.q === 0),
    };
  },

  procent(d) {
    const ggr = (tal, p) => tal + (tal * p) / 100; // öka tal med p procent
    return {
      andel: d.rabatt / 100,
      rabattKr: (d.rabatt * d.pris) / 100,
      nytt: ggr(d.pris, -d.rabatt),
      betalar: 100 - d.rabatt,
      faktor: ggr(1, -d.rabatt),
      jackaFaktor: ggr(1, d.jackaUpp),
      jackaNy: ggr(d.jacka, d.jackaUpp),
      pe: d.ranta[1] - d.ranta[0],
      rantaPct: (100 * (d.ranta[1] - d.ranta[0])) / d.ranta[0],
      hojFaktor: ggr(1, d.hojning),
      fore: prova((x) => Math.abs(ggr(x, d.hojning) - d.efter) < 1e-9)[0],
      felBas: ggr(d.efter, -d.hojning),
      upp: ggr(1, d.uppNer),
      ner: ggr(1, -d.uppNer),
      uppNerProdukt: ggr(ggr(1, d.uppNer), -d.uppNer),
      uppNerTapp: 100 - 100 * ggr(ggr(1, d.uppNer), -d.uppNer),
      t1Andel: d.t1.p / 100,
      t1: (d.t1.av * d.t1.p) / 100,
      t2Okning: d.t2.till - d.t2.fran,
      t2Andel: d.t2.till / d.t2.fran - 1,
      t2: 100 * (d.t2.till / d.t2.fran - 1),
      t3Pe: d.t3.till - d.t3.fran,
      t3: 100 * (d.t3.till / d.t3.fran - 1),
    };
  },

  brak(d) {
    const v = (x) => x[0] / x[1];
    const sgd = (a, b) => (b ? sgd(b, a % b) : a);
    const mgm = (a, b) => (a * b) / sgd(a, b);
    const lik = (par) => {
      const L = mgm(par[0][1], par[1][1]);
      return [L, (par[0][0] * L) / par[0][1], (par[1][0] * L) / par[1][1], v(par[0]) + v(par[1])];
    };
    const [likL, likT1, likT2, likSumma] = lik(d.lik);
    const [inlL, inlT1, inlT2, inlSumma] = lik(d.inline);
    const [t1L, t1T1, t1T2, t1Summa] = lik(d.t1);
    // Delat med ett bråk: hur många gånger ryms bråket i talet?
    const ryms = (tal, br) => tal / v(br);
    return {
      uppatet: d.pizza.du + d.pizza.kompis,
      likL, likT1, likT2, likSumma,
      likFel: (d.lik[0][0] + d.lik[1][0]) / (d.lik[0][1] + d.lik[1][1]),
      inlL, inlT1, inlT2, inlSumma,
      gang: v(d.gang[0]) * v(d.gang[1]),
      delaInv: 1 / v(d.dela.glas),
      dela: ryms(d.dela.liter, d.dela.glas),
      falla2: ryms(d.falla2.tal, d.falla2.del),
      falla2Inv: 1 / v(d.falla2.del),
      t1L, t1T1, t1T2, t1Summa,
      t2Raw: [d.t2[0][0] * d.t2[1][0], d.t2[0][1] * d.t2[1][1]],
      t2: v(d.t2[0]) * v(d.t2[1]),
      t3Inv: 1 / v(d.t3.del),
      t3: ryms(d.t3.tal, d.t3.del),
    };
  },

  ekvationer(d) {
    const los = (f) => prova(f)[0];
    return {
      bokSumma: d.totalt - d.penna,
      bok: los((x) => d.bocker * x + d.penna === d.totalt),
      inlineSumma: d.inline.c + d.inline.b,
      inlineX: los((x) => d.inline.a * x - d.inline.b === d.inline.c),
      parAb: d.parentes.a * d.parentes.b,
      parSumma: d.parentes.c - d.parentes.a * d.parentes.b,
      parX: los((x) => d.parentes.a * (x + d.parentes.b) === d.parentes.c),
      teckenX: los((x) => x - d.tecken.b === d.tecken.c),
      teckenFel: d.tecken.c - d.tecken.b,
      t1Summa: d.t1.c - d.t1.b,
      t1: los((x) => d.t1.a * x + d.t1.b === d.t1.c),
      t2Summa: d.t2.c + d.t2.b,
      t2: los((x) => x / d.t2.n - d.t2.b === d.t2.c),
      t3Ab: d.t3.a * d.t3.b,
      t3Koef: d.t3.a - 1,
      t3Hoger: d.t3.c + d.t3.a * d.t3.b,
      t3: los((x) => d.t3.a * (x - d.t3.b) === x + d.t3.c),
    };
  },

  olikheter(d) {
    const kant = (losning) => (losning.length ? losning : [NaN]);
    const heltal = (lo, hi) => steg(-100, 100).filter((x) => lo < x && x <= hi);
    return {
      glassGrans: Math.round((100 * d.pengar) / d.glass) / 100,
      glassAntal: Math.max(...steg(0, 1000).filter((x) => d.glass * x <= d.pengar)),
      enkelSumma: d.enkel.c - d.enkel.b,
      enkelX: Math.max(...kant(prova((x) => d.enkel.a * x + d.enkel.b < d.enkel.c))) + 1 / 8,
      minusX: Math.min(...kant(prova((x) => d.minus.a * x < d.minus.c))) - 1 / 8,
      inlineX: Math.max(...kant(prova((x) => d.inline.a * x >= d.inline.c))),
      heltalen: heltal(d.intervall[0], d.intervall[1]),
      antal: heltal(d.intervall[0], d.intervall[1]).length,
      t1Summa: d.t1.c + d.t1.b,
      t1: Math.min(...kant(prova((x) => d.t1.a * x - d.t1.b > d.t1.c))) - 1 / 8,
      t2: Math.min(...kant(prova((x) => d.t2.a * x <= d.t2.c))),
      t3: heltal(d.t3[0], d.t3[1]).length,
      t3Heltal: heltal(d.t3[0], d.t3[1]),
    };
  },
});

/** Potens genom upprepad multiplikation (oberoende av **). */
const pot = (b, e) => {
  let r = 1;
  for (let i = 0; i < Math.abs(e); i++) r *= b;
  return e < 0 ? 1 / r : r;
};
/** Exponent x så att b^x = tal, genom prövning. */
const exponent = (tal, b) => steg(-20, 40).find((x) => Math.abs(pot(b, x) - tal) < 1e-9);
/** Kvadratens fyra delar räknade var för sig. */
const delar = (a, b) => ({ aa: a * a, ab: a * b, bb: b * b, total: (a + b) * (a + b) });

Object.assign(module.exports, {
  algebra(d) {
    const dd = delar(d.a, d.b);
    const pl = delar(d.nara, d.ett);
    return {
      sida: d.a + d.b,
      a2: dd.aa,
      ab: dd.ab,
      b2: dd.bb,
      dubbelAb: dd.ab + dd.ab,
      kvadrat: dd.total,
      felKvadrat: dd.aa + dd.bb,
      plus: d.nara + d.ett,
      minus: d.nara - d.ett,
      N2: pl.aa,
      dubbelN: pl.ab * 2,
      e2: pl.bb,
      plusKvadrat: pot(d.nara + d.ett, 2),
      minusKvadrat: pot(d.nara - d.ett, 2),
      konjugat: (d.nara + d.ett) * (d.nara - d.ett),
      fallaDubbel: d.falla + d.falla,
      fallaKvadrat: pot(d.falla, 2),
      t1Tal: d.t1[0] + d.t1[1],
      t1A2: pot(d.t1[0], 2),
      t1Ab: 2 * d.t1[0] * d.t1[1],
      t1B2: pot(d.t1[1], 2),
      t1: pot(d.t1[0] + d.t1[1], 2),
      t2Lag: d.t2[0] - d.t2[1],
      t2Hog: d.t2[0] + d.t2[1],
      t2A2: pot(d.t2[0], 2),
      t2B2: pot(d.t2[1], 2),
      t2: (d.t2[0] - d.t2[1]) * (d.t2[0] + d.t2[1]),
      t3S2: pot(d.t3.s, 2),
      t3P2: d.t3.p * 2,
      // Hitta x och y med x + y = s och xy = p genom prövning (x, y heltal här)
      t3: (() => {
        for (const x of steg(-50, 50)) {
          const y = d.t3.s - x;
          if (x * y === d.t3.p) return x * x + y * y;
        }
        return NaN;
      })(),
    };
  },

  potenser(d) {
    const B = d.bas;
    const o = d.omskriv;
    const vx = (tal) => exponent(tal, B);
    return {
      efter: pot(B, d.delningar),
      gangE: vx(pot(B, d.gang[0]) * pot(B, d.gang[1])),
      gangV: pot(B, d.gang[0]) * pot(B, d.gang[1]),
      gangFel: d.gang[0] * d.gang[1],
      delaE: vx(pot(B, d.dela[0]) / pot(B, d.dela[1])),
      delaV: pot(B, d.dela[0]) / pot(B, d.dela[1]),
      potPotE: vx(pot(pot(B, d.potPot[0]), d.potPot[1])),
      potPotV: pot(pot(B, d.potPot[0]), d.potPot[1]),
      inlineE: exponent(pot(d.inline.bas, d.inline.e[0]) * pot(d.inline.bas, d.inline.e[1]), d.inline.bas),
      inlineV: pot(d.inline.bas, d.inline.e[0]) * pot(d.inline.bas, d.inline.e[1]),
      nollV: pot(d.noll.bas, d.noll.e),
      negV: pot(d.neg.bas, d.neg.e),
      eStor: vx(o.stor),
      eLiten: vx(o.liten),
      omskrivE1: vx(pot(o.stor, o.e[0])),
      omskrivE2: vx(pot(o.liten, o.e[1])),
      omskrivE: vx(pot(o.stor, o.e[0]) * pot(o.liten, o.e[1])),
      t1E: exponent(pot(d.t1.bas, d.t1.e[0]) / pot(d.t1.bas, d.t1.e[1]), d.t1.bas),
      t1: pot(d.t1.bas, d.t1.e[0]) / pot(d.t1.bas, d.t1.e[1]),
      t2E: exponent(pot(pot(d.t2.bas, d.t2.e[0]), d.t2.e[1]), d.t2.bas),
      t2: pot(pot(d.t2.bas, d.t2.e[0]), d.t2.e[1]),
      t3Ett: exponent(d.t3.tal, d.t3.bas),
      t3: exponent(pot(d.t3.tal, d.t3.e), d.t3.bas),
    };
  },

  funktioner(d) {
    // Pris genom att lägga till kilometer för kilometer
    const pris = (km) => {
      let p = d.start;
      for (let i = 0; i < km; i++) p += d.perKm;
      return p;
    };
    const lutning = (a, b) => (b[1] - a[1]) / (b[0] - a[0]);
    const k = lutning(d.p1, d.p2);
    return {
      perKmGanger: pris(d.km) - pris(0),
      pris: pris(d.km),
      inlineProd: d.inline.x * d.inline.k,
      inline: d.inline.x * d.inline.k + d.inline.m,
      dy: d.p2[1] - d.p1[1],
      dx: d.p2[0] - d.p1[0],
      k,
      kx1: d.p1[0] * k,
      m: prova((m) => k * d.p2[0] + m === d.p2[1])[0],
      f1: pris(d.falla[0]),
      f2: pris(d.falla[1]),
      felDubbel: pris(d.falla[0]) * d.falla[1],
      t1Prod: d.t1.x * d.t1.k,
      t1: d.t1.x * d.t1.k + d.t1.m,
      t2Dy: d.t2[1][1] - d.t2[0][1],
      t2Dx: d.t2[1][0] - d.t2[0][0],
      t2: lutning(d.t2[0], d.t2[1]),
      t3: prova((x) => d.t3.k * x + d.t3.m === 0)[0],
    };
  },

  geometri(d) {
    // Area genom att räkna rutor, okända sidor och vinklar genom prövning
    const rutor = (b, h) => steg(1, b).length * steg(1, h).length;
    const g = d.golv;
    const r = d.diameter / 2;
    const sida2 = prova((x) => x * d.t1.sida === d.t1.area)[0];
    const t2R = prova((x) => 2 * x === d.t2.omkretsKoef)[0];
    return {
      area: rutor(g.b, g.h),
      omkrets: g.b + g.h + g.b + g.h,
      rektTri: rutor(d.triangel.bas, d.triangel.hojd),
      triArea: rutor(d.triangel.bas, d.triangel.hojd) / 2,
      inlineRekt: rutor(d.inline.bas, d.inline.hojd),
      inline: rutor(d.inline.bas, d.inline.hojd) / 2,
      r2: d.cirkel.r * d.cirkel.r,
      cirkOmkrets: d.cirkel.r + d.cirkel.r,
      tredje: prova((x) => d.vinklar[0] + d.vinklar[1] + x === 180)[0],
      radie: r,
      rattArea: r * r,
      felArea: d.diameter * d.diameter,
      t1Sida: sida2,
      t1: d.t1.sida + sida2 + d.t1.sida + sida2,
      t2R,
      t2: t2R * t2R,
      t3Kvar: 180 - d.t3.topp,
      t3: prova((x) => d.t3.topp + x + x === 180)[0],
    };
  },

  statistik(d) {
    const summa = (xs) => xs.reduce((a, b) => a + b, 0);
    // Median: ta bort minsta och största tills ett eller två tal återstår
    const median = (xs) => {
      const s = [...xs];
      while (s.length > 2) {
        s.splice(s.indexOf(Math.min(...s)), 1);
        s.splice(s.indexOf(Math.max(...s)), 1);
      }
      return summa(s) / s.length;
    };
    const sort = (xs) => {
      const s = [...xs], ut = [];
      while (s.length) ut.push(s.splice(s.indexOf(Math.min(...s)), 1)[0]);
      return ut;
    };
    const g = d.grupper;
    const inSort = sort(d.inline);
    return {
      antalVanner: d.fickor.length,
      summa: summa(d.fickor),
      medel: summa(d.fickor) / d.fickor.length,
      median: median(d.fickor),
      inlineSort: inSort,
      inlineMitt: inSort.slice(inSort.length / 2 - 1, inSort.length / 2 + 1),
      inline: median(d.inline),
      saknasSumma: d.saknas.medel * d.saknas.antal,
      saknasGivna: summa(d.saknas.givna),
      saknas: prova((x) => (summa(d.saknas.givna) + x) / d.saknas.antal === d.saknas.medel)[0],
      g1: g.n1 * g.m1,
      g2: g.n2 * g.m2,
      gN: g.n1 + g.n2,
      gTot: g.n1 * g.m1 + g.n2 * g.m2,
      gMedel: summa([...Array(g.n1).fill(g.m1), ...Array(g.n2).fill(g.m2)]) / (g.n1 + g.n2),
      gFel: (g.m1 + g.m2) / 2,
      osorteradMedian: median(d.osorterad),
      osorteradMitt: d.osorterad[1],
      t1Summa: summa(d.t1),
      t1Antal: d.t1.length,
      t1: summa(d.t1) / d.t1.length,
      t2Sort: sort(d.t2),
      t2: median(d.t2),
      t3Summa: d.t3.medel * d.t3.antal,
      t3Givna: summa(d.t3.givna),
      t3: prova((x) => (summa(d.t3.givna) + x) / d.t3.antal === d.t3.medel)[0],
    };
  },
});

/** Räknar upp alla ordnade val av k olika ur n. */
const ordnadeVal = (n, k) => (k === 0 ? [[]] : ordnadeVal(n, k - 1).flatMap((v) => steg(0, n - 1).filter((x) => !v.includes(x)).map((x) => [...v, x])));
/** Räknar upp alla delmängder av storlek k ur n. */
const delmangder = (n, k) => {
  let c = 0;
  for (let m = 0; m < 1 << n; m++) {
    let bitar = 0;
    for (let x = m; x; x &= x - 1) bitar++;
    if (bitar === k) c++;
  }
  return c;
};
/** Simulerar en resa minut för minut. */
const korMinuter = (v, minuter) => (v / 60) * minuter;

Object.assign(module.exports, {
  kombinatorik(d) {
    const kombos = rutnat(steg(1, d.trojor), steg(1, d.byxor), (a, b) => [a, b]);
    return {
      outfits: kombos.length,
      fel: d.trojor + d.byxor,
      medSkor: kombos.length * steg(1, d.skor).length,
      koFaktorer: steg(1, d.ko).reverse(),
      ko: ordnadeVal(d.ko, d.ko).length,
      inlineFaktorer: steg(d.inline.siffror - d.inline.langd + 1, d.inline.siffror).reverse(),
      inline: ordnadeVal(d.inline.siffror, d.inline.langd).length,
      gruppOrdnad: ordnadeVal(d.grupp.av, d.grupp.valj).length,
      gruppOrdningar: ordnadeVal(d.grupp.valj, d.grupp.valj).length,
      grupp: delmangder(d.grupp.av, d.grupp.valj),
      handOrdnad: ordnadeVal(d.hand, 2).length,
      handAndra: d.hand - 1,
      hand: delmangder(d.hand, 2),
      handDubbel: ordnadeVal(2, 2).length,
      t1: rutnat(steg(1, d.t1[0]), steg(1, d.t1[1]), (a, b) => [a, b]).length,
      t2: ordnadeVal(d.t2, d.t2).length,
      t2Faktorer: steg(1, d.t2).reverse(),
      t3Ordnad: ordnadeVal(d.t3.av, d.t3.valj).length,
      t3Ordningar: ordnadeVal(d.t3.valj, d.t3.valj).length,
      t3: delmangder(d.t3.av, d.t3.valj),
    };
  },

  hastighet(d) {
    const f = d.fram;
    const t1 = f.km / f.v[0], t2 = f.km / f.v[1];
    // Möten: simulera minut för minut tills avståndet är borta
    const mote = (km, v1, v2) => {
      for (let m = 0; m < 100000; m++) if (korMinuter(v1, m) + korMinuter(v2, m) >= km - 1e-9) return m / 60;
      return NaN;
    };
    return {
      cykel: d.cykel.km / d.cykel.h,
      minH: d.minuter.min / 60,
      minV: (d.minuter.km * 60) / d.minuter.min,
      minFel: Math.round((d.minuter.km / (d.minuter.min / 100)) * 100) / 100,
      minFelH: d.minuter.min / 100,
      inlineH: d.inline.min / 60,
      inline: (d.inline.km * 60) / d.inline.min,
      moteSumma: d.mote.v[0] + d.mote.v[1],
      mote: mote(d.mote.km, d.mote.v[0], d.mote.v[1]),
      framT1: t1,
      framT2: t2,
      framTid: t1 + t2,
      framKm: f.km + f.km,
      fram: (f.km + f.km) / (t1 + t2),
      framFel: (f.v[0] + f.v[1]) / 2,
      t1: d.t1.km / d.t1.h,
      t2H: d.t2.min / 60,
      t2: korMinuter(d.t2.v, d.t2.min),
      t3Summa: d.t3.v[0] + d.t3.v[1],
      t3: mote(d.t3.km, d.t3.v[0], d.t3.v[1]),
    };
  },

  blandningar(d) {
    const gram = (x) => (x.g * x.pct) / 100;
    const s = d.saft, l = d.losning, b = d.blanda, t3 = d.t3;
    const t2Salt = (d.t2.total * d.t2.pct) / 100;
    return {
      saftDelar: s.koncentrat + s.vatten,
      saftPct: (100 * s.koncentrat) / (s.koncentrat + s.vatten),
      halt: (100 * l.salt) / l.total,
      haltAndel: l.salt / l.total,
      nyTotal: l.total + d.vatten,
      nyHalt: (100 * l.salt) / (l.total + d.vatten),
      inline: gram({ g: d.inline.total, pct: d.inline.pct }),
      inlineAndel: d.inline.pct / 100,
      saltB: b.map(gram),
      saltBSumma: gram(b[0]) + gram(b[1]),
      totalB: b[0].g + b[1].g,
      blandHalt: (100 * (gram(b[0]) + gram(b[1]))) / (b[0].g + b[1].g),
      felHalt: (b[0].pct + b[1].pct) / 2,
      vattenDel: l.total - l.salt,
      felVatten: Math.round((1000 * l.salt) / (l.total - l.salt)) / 10,
      t1: (100 * d.t1.socker) / d.t1.total,
      t2Salt,
      t2Ny: (100 * t2Salt) / d.t2.mal,
      // vattnet som ger rätt halt, genom prövning i hela gram
      t2: steg(0, 10000).find((w) => Math.abs((100 * t2Salt) / (d.t2.total + w) - d.t2.mal) < 1e-9),
      saltT3: t3.map(gram),
      saltT3Summa: gram(t3[0]) + gram(t3[1]),
      totalT3: t3[0].g + t3[1].g,
      t3: (100 * (gram(t3[0]) + gram(t3[1]))) / (t3[0].g + t3[1].g),
    };
  },

  pris(d) {
    const kg = (g) => g / 1000;
    const utan = (pris) => steg(0, 40000).map((x) => x / 4).find((x) => Math.abs(x + (x * d.moms.sats) / 100 - pris) < 1e-9);
    const ggr = (p) => (100 - p) / 100;
    return {
      litetKg: kg(d.litet.g),
      litetPris: d.litet.kr / kg(d.litet.g),
      storPris: d.stort.kr / kg(d.stort.g),
      betala: d.kop - 1,
      kopRabatt: (100 * 1) / d.kop,
      fu: (100 + d.moms.sats) / 100,
      utanMoms: utan(d.moms.pris),
      moms: d.moms.pris - utan(d.moms.pris),
      felMoms: (d.moms.sats * d.moms.pris) / 100,
      inlineKg: kg(d.inline.g),
      inline: d.inline.kr / kg(d.inline.g),
      r1: ggr(d.rabatter[0]),
      r2: ggr(d.rabatter[1]),
      rProdukt: ggr(d.rabatter[0]) * ggr(d.rabatter[1]),
      rTotal: 100 - 100 * ggr(d.rabatter[0]) * ggr(d.rabatter[1]),
      rFel: d.rabatter[0] + d.rabatter[1],
      t1Kg: kg(d.t1.g),
      t1: d.t1.kr / kg(d.t1.g),
      t2Utan: utan(d.t2),
      t2: d.t2 - utan(d.t2),
      t3Betala: d.t3 - 1,
      t3: 100 / d.t3,
    };
  },

  proportionalitet(d) {
    const a = d.apple, i = d.inline, w = d.arbete, t3 = d.t3;
    const takt = t3.st / t3.maskiner / t3.h;
    return {
      perKg: a.kr / a.kg,
      svar: (a.kr * a.nytt) / a.kg,
      felAdd: a.kr + a.nytt - a.kg,
      perLiter: i.kr / i.liter,
      inline: (i.kr * i.nytt) / i.liter,
      persondagar: w.personer * w.dagar,
      nyaDagar: prova((x) => x * w.nya === w.personer * w.dagar)[0],
      felDagar: Math.round((100 * w.dagar * w.nya) / w.personer) / 100,
      t1Per: d.t1.kr / d.t1.m,
      t1: (d.t1.kr * d.t1.nytt) / d.t1.m,
      t2Tot: d.t2.pumpar * d.t2.h,
      t2: prova((x) => x * d.t2.nya === d.t2.pumpar * d.t2.h)[0],
      t3MaskinTimmar: t3.maskiner * t3.h,
      t3Takt: takt,
      t3NyaMT: t3.nyaM * t3.nyaH,
      t3: takt * t3.nyaH * t3.nyaM,
    };
  },

  logik(d) {
    // Räkna upp: alla ordningar av personerna, och alla delmängder med rätt antal medaljörer.
    const perm = (xs) => (xs.length <= 1 ? [xs] : xs.flatMap((x, i) => perm([...xs.slice(0, i), ...xs.slice(i + 1)]).map((r) => [x, ...r])));
    let medaljsatt = 0;
    for (let m = 0; m < 1 << d.deltagare; m++) {
      let antal = 0;
      for (let i = 0; i < d.deltagare; i++) antal += (m >> i) & 1;
      if (antal === d.medaljer) medaljsatt++;
    }
    return { ordningar: perm([...Array(d.personer).keys()]).length, medaljsatt };
  },

  alder(d) {
    // Hitta åldrarna genom prövning
    const par = (summa, skillnad) => steg(0, 200).map((y) => [y + skillnad, y]).find(([x, y]) => x + y === summa);
    const [aldre, yngre] = par(d.summa, d.skillnad);
    const barn = (skillnad, faktor) => steg(1, 200).find((b) => b * faktor - b === skillnad);
    return {
      dubbelSumma: d.summa + d.skillnad,
      aldre,
      yngre,
      aldreSen: aldre + d.framtid,
      yngreSen: yngre + d.framtid,
      summaSen: aldre + d.framtid + yngre + d.framtid,
      okning: d.framtid + d.framtid,
      dubbelYngre: barn(d.dubbel.skillnad, d.dubbel.faktor),
      dubbelAldre: barn(d.dubbel.skillnad, d.dubbel.faktor) * d.dubbel.faktor,
      inlineSumma: d.inline.summa + d.inline.skillnad,
      inline: par(d.inline.summa, d.inline.skillnad)[0],
      t1Delar: d.t1.faktor - 1,
      t1: barn(d.t1.skillnad, d.t1.faktor),
      t2Diff: d.t2.summa - d.t2.skillnad,
      t2: par(d.t2.summa, d.t2.skillnad)[1],
      t3Okning: d.t3.ar + d.t3.ar,
      t3: d.t3.summaDa - d.t3.ar - d.t3.ar,
    };
  },

  heltal(d) {
    const delbar = (n, k) => Number.isInteger(n / k);
    const siffersumma = (n) => [...String(n)].reduce((s, c) => s + Number(c), 0);
    const [p, q] = d.faktorer;
    const [a, b] = d.falla;
    return {
      lagStorlek: d.elever / d.lag[0],
      kvot: Math.floor(d.elever / d.lag[1]),
      rest: d.elever - Math.floor(d.elever / d.lag[1]) * d.lag[1],
      produkt: p * q,
      produktFalla: a * b,
      mgm: steg(1, a * b).find((n) => delbar(n, a) && delbar(n, b)),
      inlineSvar: delbar(d.inline, p * q) ? 'ja' : 'nej',
      inlineKvot: d.inline / (p * q),
      t1Svar: delbar(d.t1.tal, d.t1.med) ? 'ja' : 'nej',
      t1Kvot: d.t1.tal / d.t1.med,
      t2: steg(1, 1000).find((n) => delbar(n, d.t2[0]) && delbar(n, d.t2[1])),
      t3Summa: siffersumma(d.t3),
      t3Svar: delbar(d.t3, 3) ? 'ja' : 'nej',
      t3Kvot: d.t3 / 3,
    };
  },
});

Object.assign(module.exports, {
  'dtk-tabeller'(d) {
    const tot = d.ar.map((_, i) => d.vuxna[i] + d.barn[i]);
    const pct = (a, b) => (100 * (b - a)) / a;
    return {
      vuxenOkning: d.vuxna[1] - d.vuxna[0],
      vuxenPct: pct(d.vuxna[0], d.vuxna[1]),
      vuxenFel: Math.round((10000 * (d.vuxna[1] - d.vuxna[0])) / d.vuxna[1]) / 100,
      barnOkning: d.barn[1] - d.barn[0],
      barnPct: pct(d.barn[0], d.barn[1]),
      tot,
      barnAndel: Math.round((100 * d.barn[1]) / tot[1]),
      totOkning: tot[1] - tot[0],
      totPct: Math.round(pct(tot[0], tot[1])),
    };
  },

  'dtk-stapel'(d) {
    const x = d.v;
    const total = x.reduce((a, b) => a + b, 0);
    return {
      antal: steg(1, x.length).length,
      skillnad: x[2] - x[0],
      ganger: x[2] / x[0],
      medel: total / x.length,
      summa: total,
      upp: Math.round((100 * (x[2] - x[1])) / x[1]),
      ner: Math.round((100 * (x[2] - x[3])) / x[2]),
      andelSista: Math.round((100 * x[3]) / total),
      lagre: Math.round((100 * (x[2] - x[0])) / x[2]),
    };
  },

  'dtk-linje'(d) {
    const x = d.v;
    const okn = steg(1, x.length - 1).map((i) => x[i] - x[i - 1]);
    let bast = 0;
    okn.forEach((o, i) => {
      if (o > okn[bast]) bast = i;
    });
    if (okn.filter((o) => o === okn[bast]).length !== 1) throw new Error('flera lika branta ökningar – "brantast" är tvetydigt');
    return {
      okningar: okn,
      brantFran: d.ar[bast],
      brantTill: d.ar[bast + 1],
      brant: okn[bast],
      pe: x[x.length - 1] - x[0],
      pct: (100 * (x[x.length - 1] - x[0])) / x[0],
      oforandratAr: d.ar[okn.findIndex((o) => o === 0) + 1],
      sista: x[4] - x[3],
      t3Pct: (100 * (x[2] - x[0])) / x[0],
    };
  },

  'dtk-cirkel'(d) {
    if (d.delar.reduce((a, b) => a + b, 0) !== 100) throw new Error('andelarna summerar inte till 100');
    const belopp = (p, tot) => (tot / 100) * p;
    return {
      mat: belopp(d.delar[1], d.lon),
      spar: belopp(d.delar[3], d.lon),
      bo: belopp(d.delar[0], d.lon),
      boGanger: d.delar[0] / d.delar[1],
      nojeOvr: d.delar[2] + d.delar[4],
      matHojd: belopp(d.delar[1], d.hojd),
    };
  },

  'dtk-kombinerade'(d) {
    if (d.andel.reduce((a, b) => a + b, 0) !== 100) throw new Error('andelarna summerar inte till 100');
    const tot = d.elever[d.elever.length - 1];
    const antal = (p, t = tot) => (t / 100) * p;
    return {
      cykel: antal(d.andel[0]),
      buss: antal(d.andel[1]),
      gang: antal(d.andel[3]),
      felCykel: antal(d.andel[0], d.elever[0]),
      skillnad: antal(d.andel[0]) - antal(d.andel[2]),
      skillnadPe: d.andel[0] - d.andel[2],
      okning: Math.round((100 * (tot - d.elever[0])) / d.elever[0]),
      okningAntal: tot - d.elever[0],
    };
  },

  'dtk-kartor'(d) {
    // Alla vägar från A till D genom att söka i kartan
    const kanter = [['A', 'B', d.km.ab], ['B', 'D', d.km.bd], ['A', 'C', d.km.ac], ['C', 'D', d.km.cd]];
    const vagar = [];
    const sok = (nod, besokta, km) => {
      if (nod === 'D') return vagar.push({ via: besokta[1], km });
      for (const [a, b, l] of kanter) {
        const n = a === nod ? b : b === nod ? a : null;
        if (n && !besokta.includes(n)) sok(n, [...besokta, n], km + l);
      }
    };
    sok('A', ['A'], 0);
    const viaB = vagar.find((v) => v.via === 'B').km, viaC = vagar.find((v) => v.via === 'C').km;
    const kort = Math.min(...vagar.map((v) => v.km)), lang = Math.max(...vagar.map((v) => v.km));
    // Restid genom att stega minut för minut från avgång till ankomst
    const minuter = (fran, till) => {
      let [h, m] = fran, n = 0;
      while (h !== till[0] || m !== till[1]) {
        m++;
        n++;
        if (m === 60) [h, m] = [h + 1, 0];
        if (n > 1440) return NaN;
      }
      return n;
    };
    return {
      viaB, viaC, kort, lang,
      omvag: lang - kort,
      tid: (kort * 60) / d.hast,
      tidLang: (lang * 60) / d.hast,
      restid: minuter(d.avg, d.fram),
      restidFel: d.fram[0] * 100 + d.fram[1] - (d.avg[0] * 100 + d.avg[1]),
      t2: (kort * 60) / d.langsam,
      t3: minuter(d.t3.avg, d.t3.fram),
    };
  },
  // Verbal strategi: inga räknade värden. Orden kontrolleras mot ordbanken i run-tests.js.
  'ord-strategi': () => ({}),
  'las-strategi': () => ({}),
  'mek-strategi': () => ({}),
  'elf-strategi': () => ({}),
});
