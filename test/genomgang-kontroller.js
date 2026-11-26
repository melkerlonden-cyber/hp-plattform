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
