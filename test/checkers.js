/*
 * Oberoende kontroller av facit.
 *
 * Varje funktion får mallens params (och nivå) och räknar fram rätt svar på
 * egen hand, skrivet separat från mallens generate(). Returnera:
 *   - ett tal eller HP.Frac för XYZ-mallar med talsvar
 *   - en nyckelsträng (t.ex. 'pow:2:5') för uttryckssvar
 *   - en bokstav 'A' | 'B' | 'C' | 'D' för KVA-mallar
 *
 * För KVA används där det går "brute force": kvantiteterna räknas ut för
 * många tillåtna värden och svaret avgörs av vad som faktiskt händer.
 */
'use strict';

/** Avgör KVA-svar från par av (I, II)-värden. */
function kvaFromSamples(pairs, eps = 1e-9) {
  let gt = false;
  let lt = false;
  let eq = false;
  for (const [a, b] of pairs) {
    if (!Number.isFinite(a) || !Number.isFinite(b)) continue;
    const tol = eps * Math.max(1, Math.abs(a), Math.abs(b));
    if (a - b > tol) gt = true;
    else if (b - a > tol) lt = true;
    else eq = true;
  }
  const n = gt + lt + eq;
  if (n !== 1) return 'D';
  return gt ? 'A' : lt ? 'B' : 'C';
}

/** Söker det heltal x i [-500, 500] som uppfyller ekvationen (vl(x) = hl(x)). */
function solveByScan(vl, hl) {
  const hits = [];
  for (let x = -500; x <= 500; x++) if (Math.abs(vl(x) - hl(x)) < 1e-9) hits.push(x);
  if (hits.length !== 1) throw new Error(`ekvationen har ${hits.length} heltalslösningar i sökintervallet`);
  return hits[0];
}

/** Deterministisk pseudoslump för stickprov i kontrollerna. */
function makeLcg(seed) {
  let s = seed >>> 0;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}

/** Stickprov av x-värden som uppfyller ett villkor (inklusive värden nära gränserna). */
function sampleX(villkor) {
  const r = makeLcg(12345);
  const out = [];
  for (let i = 0; i < 3000; i++) {
    const u = r();
    const big = Math.pow(10, -6 + 9 * r()); // 1e-6 … 1e3
    switch (villkor) {
      case 'gt1': out.push(1 + big); break;
      case '0to1': out.push(1e-6 + u * (1 - 2e-6)); break;
      case 'ltm1': out.push(-1 - big); break;
      case 'm1to0': out.push(-(1e-6 + u * (1 - 2e-6))); break;
      case 'pos': out.push(big); break;
      case 'nonzero': out.push(r() < 0.5 ? big : -big); break;
      default: throw new Error('okänt villkor ' + villkor);
    }
  }
  return out;
}

const SWAP = { A: 'B', B: 'A', C: 'C', D: 'D' };

function popcount(m) {
  let c = 0;
  for (; m; m &= m - 1) c++;
  return c;
}

function* permutations(xs) {
  if (xs.length <= 1) {
    yield xs;
    return;
  }
  for (let i = 0; i < xs.length; i++) {
    for (const rest of permutations([...xs.slice(0, i), ...xs.slice(i + 1)])) yield [xs[i], ...rest];
  }
}
const maybeSwap = (letter, swapped) => (swapped ? SWAP[letter] : letter);

/** Alla icke-avtagande följder av k positiva heltal med summan S. */
function compositions(k, S, min = 1) {
  if (k === 1) return S >= min ? [[S]] : [];
  const out = [];
  for (let first = min; first * k <= S; first++) {
    for (const rest of compositions(k - 1, S - first, first)) out.push([first, ...rest]);
  }
  return out;
}

/**
 * NOG-facit genom uppräkning. För varje tillåtet värde (punkt) avgörs om
 * påstående (1) och (2) är sanna. Sedan kontrolleras om (1) ensamt, (2) ensamt
 * och (1)+(2) tillsammans ger ett entydigt svar på frågan (mal).
 */
function nogFacit(punkter, p, pred, mal) {
  const s1 = [], s2 = [], s12 = [];
  for (const v of punkter) {
    const a = pred(p.k[0], p.c[0], v);
    const b = pred(p.k[1], p.c[1], v);
    if (a) s1.push(v);
    if (b) s2.push(v);
    if (a && b) s12.push(v);
  }
  if (!s12.length) throw new Error('påståendena kan inte vara sanna samtidigt');
  const entydig = (S) => new Set(S.map((v) => String(mal(v)))).size === 1;
  const d1 = entydig(s1), d2 = entydig(s2);
  if (d1 && d2) return 'D';
  if (d1) return 'A';
  if (d2) return 'B';
  return entydig(s12) ? 'C' : 'E';
}

const DOMAN = {};
function doman(namn, skapa) {
  return (DOMAN[namn] ||= skapa());
}
function rutnat(xs, ys, f) {
  const out = [];
  for (const x of xs) for (const y of ys) out.push(f(x, y));
  return out;
}
const intervall = (a, b, steg = 1) => Array.from({ length: Math.floor((b - a) / steg) + 1 }, (_, i) => a + i * steg);

function okandPred(k) {
  throw new Error(`kontrollen saknar påståendetypen ${k}`);
}


/** Predikat för varje påståendetyp: (konstanter, värden) → sant/falskt. Skrivna separat från mallarna. */
const NOG_PRED = {
  alder: {
    summa: (c, { a, b }) => a + b === c[0],
    skillnad: (c, { a, b }) => a - b === c[0],
    dubbelt: (c, { a, b }) => a === 2 * b,
    forr: (c, { a }) => a - c[0] === c[1],
    framtid: (c, { a }) => a + c[0] === c[1],
    bo: (c, { b }) => b === c[0],
    framtidSumma: (c, { a, b }) => a + c[0] + b + c[0] === c[1],
    aldreAn: (c, { a }) => a > c[0],
  },
  pris: {
    t1: (c, { k, b }) => 2 * k + b === c[0],
    t2: (c, { k, b }) => k + 3 * b === c[0],
    dyrare: (c, { k, b }) => b - k === c[0],
    direkt: (c, { b }) => 4 * b === c[0],
    direkt2: (c, { k, b }) => k === c[0] && k + b === c[1],
    t1dubbel: (c, { k, b }) => 4 * k + 2 * b === c[0],
    billigare: (c, { k, b }) => k < b,
  },
  ekv: {
    summa: (c, { x, y }) => x + y === c[0],
    skillnad: (c, { x, y }) => x - y === c[0],
    dubbelSumma: (c, { x, y }) => 2 * x + 2 * y === c[0],
    yVarde: (c, { y }) => y === c[0],
    tredubbel: (c, { x }) => 3 * x === c[0],
    plus: (c, { x }) => x + c[0] === c[1],
    kvadrat: (c, { x }) => x * x === c[0],
    tecken: (c, { x }) => Math.sign(x) === c[0],
    relation: (c, { x, y }) => y === c[0] * x,
  },
  delbarhet: {
    dp1: (c, { n }) => n % c[0] === 0,
    dp2: (c, { n }) => n % c[0] === 0,
    dp1sq: (c, { n }) => n % c[0] === 0,
    d2q: (c, { n }) => n % c[0] === 0,
    d3q: (c, { n }) => n % c[0] === 0,
    plus1: (c, { n }) => (n + c[0]) % c[1] === 0,
    mindre: (c, { n }) => n < c[0],
    stor: (c, { n }) => n > c[0],
  },
  procent: {
    gammalt: (c, { P }) => P === c[0],
    procent: (c, { r }) => r === c[0],
    okning: (c, { P, r }) => P * r === 100 * c[0],
    komb1: (c, { P, r }) => P * r === 100 * c[0] && r === c[1],
    komb2: (c, { P, r }) => P === c[0] && P * r === 100 * c[1],
    dyr: (c, { P }) => P > c[0],
  },
  geometri: {
    omkrets: (c, { x, y }) => 2 * (x + y) === c[0],
    sida: (c, { x, y }) => x === c[0] || y === c[0],
    dubbel: (c, { x, y }) => x === 2 * y || y === 2 * x,
    skillnad: (c, { x, y }) => Math.abs(x - y) === c[0],
    komb: (c, { x, y }) => 2 * (x + y) === c[0] && (x === c[1] || y === c[1]),
    kvadrat: (c, { x, y }) => x * y === c[0] * c[0],
    ejKvadrat: (c, { x, y }) => x !== y,
  },
  medel: {
    ab: (c, { a, b }) => a + b === c[0],
    ac: (c, { a, c: cc }) => a + cc === c[0],
    c: (c, { c: cc }) => cc === c[0],
    b: (c, { b }) => b === c[0],
    summa: (c, { a, b, c: cc }) => a + b + cc === c[0],
    plusEtt: (c, { a, b, c: cc }) => a + 1 + (b + 1) + (cc + 1) === c[0],
    storst: (c, { a, b, c: cc }) => cc > a && cc > b,
  },
  hastighet: {
    stracka: (c, { s }) => s === c[0],
    hastighet: (c, { v }) => v === c[0],
    klockslag: (c, { s, v }) => s * 60 === c[0] * v,
    halva: (c, { s, v }) => (s / 2) * 60 === c[0] * v,
    kombSuff: (c, { s, v }) => s === c[0] && v === c[1],
    grans: (c, { v }) => v <= c[0],
  },
};

function predikat(tabell) {
  return (k, c, v) => {
    const f = tabell[k];
    if (!f) okandPred(k);
    return f(c, v);
  };
}

/**
 * NOG med decimaltal: samma påståenden, men de okända får vara decimaltal
 * (steg 0,25–2,5 i stället för heltal). Används när uppgiftstexten inte
 * uttryckligen säger att värdena är heltal – då måste facit stämma även här.
 */
const NOG_DECIMAL = {
  'nog-alder': () => nogFacitMed('alder-dec', () => rutnat(intervall(0.25, 120, 0.25), intervall(0.5, 120, 0.5), (a, b) => ({ a, b })).filter((v) => v.a > v.b), NOG_PRED.alder, (v) => v.a),
  'nog-pris': () => nogFacitMed('pris-dec', () => rutnat(intervall(0.5, 150, 0.5), intervall(0.5, 150, 0.5), (k, b) => ({ k, b })), NOG_PRED.pris, (v) => v.b),
  'nog-ekvationssystem': () => nogFacitMed('ekv-dec', () => rutnat(intervall(-60, 60, 0.5), intervall(-60, 60, 0.5), (x, y) => ({ x, y })), NOG_PRED.ekv, (v) => v.x),
  'nog-procent': () => nogFacitMed('procent-dec', () => rutnat(intervall(5, 1500, 5), intervall(0.5, 100, 0.5), (P, r) => ({ P, r })), NOG_PRED.procent, (v) => v.P * (100 + v.r)),
  'nog-geometri': () => nogFacitMed('geometri-dec', () => rutnat(intervall(0.5, 60, 0.5), intervall(0.5, 60, 0.5), (x, y) => ({ x, y })), NOG_PRED.geometri, (v) => v.x * v.y),
  'nog-hastighet': () => nogFacitMed('hastighet-dec', () => rutnat(intervall(2.5, 600, 2.5), intervall(0.5, 150, 0.5), (s, v) => ({ s, v })), NOG_PRED.hastighet, (v) => (v.s * 60) / v.v),
};

function nogFacitMed(domanNamn, skapa, tabell, mal) {
  return (p) => nogFacit(doman(domanNamn, skapa), p, predikat(tabell), mal);
}

module.exports = {
  _kvaFromSamples: kvaFromSamples,
  _nogFacit: nogFacit,
  _nogDecimal: Object.fromEntries(Object.entries(NOG_DECIMAL).map(([id, f]) => [id, f()])),

  // ---------------- DTK (räknas om från diagrammets data) ----------------

  'dtk-tabell-befolkning'(p) {
    const rader = p.diagram.rader;
    if (p.typ === 'avlas') return rader[p.r].varden[p.k];
    if (p.typ === 'forandring') {
      const [a, , c] = rader[p.r].varden;
      return Math.round((100 * (c - a)) / a);
    }
    if (p.typ === 'andel') {
      const total = rader.reduce((s, r) => s + r.varden[p.k], 0);
      return Math.round((100 * rader[p.r].varden[p.k]) / total);
    }
    let bast = null;
    for (const r of rader) {
      const okning = r.varden[2] / r.varden[0];
      if (!bast || okning > bast.okning) bast = { namn: r.namn, okning };
    }
    return `kat:${bast.namn}`;
  },

  'dtk-stapel-forsaljning'(p) {
    const v = p.diagram.serier[0].varden;
    const LANG = { Jan: 'januari', Feb: 'februari', Mar: 'mars', Apr: 'april', Maj: 'maj', Jun: 'juni' };
    if (p.typ === 'avlas') return v[p.k];
    if (p.typ === 'lagst') return `kat:${LANG[p.diagram.kategorier[v.indexOf(Math.min(...v))]]}`;
    if (p.typ === 'medel') return v.reduce((a, b) => a + b, 0) / v.length;
    return Math.round((100 * (v[p.j] - v[p.i])) / v[p.i]);
  },

  'dtk-stapel-grupper'(p) {
    const [kv, ma] = p.diagram.serier.map((s) => s.varden);
    if (p.typ === 'avlas') return p.diagram.serier[p.s].varden[p.k];
    if (p.typ === 'summa') return kv[p.k] + ma[p.k];
    if (p.typ === 'storstSkillnad') {
      let bast = 0;
      kv.forEach((x, i) => {
        if (Math.abs(x - ma[i]) > Math.abs(kv[bast] - ma[bast])) bast = i;
      });
      return `kat:${p.diagram.kategorier[bast]}`;
    }
    const K = kv.reduce((a, b) => a + b, 0), Mn = ma.reduce((a, b) => a + b, 0);
    return Math.round((100 * K) / (K + Mn));
  },

  'dtk-linje-arbetsloshet'(p) {
    const [a, b] = p.diagram.serier.map((s) => s.varden);
    if (p.typ === 'avlas') return p.diagram.serier[p.s].varden[p.k];
    if (p.typ === 'procentenheter') return Math.abs(b[p.j] - b[p.i]);
    if (p.typ === 'storstSkillnad') {
      let bast = 0;
      a.forEach((x, i) => {
        if (Math.abs(x - b[i]) > Math.abs(a[bast] - b[bast])) bast = i;
      });
      return `kat:${p.diagram.kategorier[bast]}`;
    }
    return Math.round((100 * (a[p.j] - a[p.i])) / a[p.i]);
  },

  'dtk-cirkel-budget'(p) {
    const T = p.diagram.total;
    const sum = p.diagram.delar.reduce((a, d) => a + d.varde, 0);
    const andel = (k) => (100 * p.diagram.delar[k].varde) / sum;
    if (p.typ === 'andel') return andel(p.k);
    if (p.typ === 'belopp') return (T * andel(p.k)) / 100;
    if (p.typ === 'skillnad') return (T * (andel(p.i) - andel(p.j))) / 100;
    const nu = (T * andel(p.k)) / 100;
    return nu * 1.1 - nu;
  },

  'dtk-kombinerad-resor'(p) {
    const [stapel, cirkel] = p.diagram;
    const tot = stapel.serier[0].varden;
    const sista = tot[tot.length - 1];
    const sum = cirkel.delar.reduce((a, d) => a + d.varde, 0);
    const andel = (f) => cirkel.delar[f].varde / sum;
    if (p.typ === 'avlas') return tot[p.k];
    if (p.typ === 'fardmedel') return sista * andel(p.f);
    if (p.typ === 'okning') return Math.round((100 * (sista - tot[0])) / tot[0]);
    return sista * (andel(p.i) - andel(p.j));
  },

  'dtk-karta-vagar'(p) {
    const { kanter } = p.diagram;
    const km = (x, y) => {
      const e = kanter.find((k) => (k.a === x && k.b === y) || (k.a === y && k.b === x));
      if (!e) throw new Error(`ingen väg ${x}–${y}`);
      return e.km;
    };
    if (p.typ === 'via') return km(p.start, p.via) + km(p.via, p.mal);
    if (p.typ === 'skillnad' && p.vag) {
      let langd = 0;
      for (let i = 1; i < p.vag.length; i++) langd += km(p.vag[i - 1], p.vag[i]);
      p = { ...p, _vagLangd: langd };
    }
    // Kortaste väg A → F genom att pröva alla enkla vägar (djupet först).
    let kortast = Infinity;
    const sok = (nod, besokta, langd) => {
      if (nod === 'F') return (kortast = Math.min(kortast, langd));
      for (const e of kanter) {
        const nasta = e.a === nod ? e.b : e.b === nod ? e.a : null;
        if (nasta && !besokta.has(nasta)) sok(nasta, new Set([...besokta, nasta]), langd + e.km);
      }
    };
    sok('A', new Set(['A']), 0);
    if (p.typ === 'kortast') return kortast;
    if (p.typ === 'tid') return (kortast / p.hast) * 60;
    return p._vagLangd - kortast;
  },

  'dtk-tidtabell'(p) {
    // Läs tiderna ur tabellens text ("7.05" → minuter efter midnatt).
    const min = (s) => (s === '–' ? null : Number(s.split('.')[0]) * 60 + Number(s.split('.')[1]));
    const turer = p.diagram.kolumner.map((_, t) => p.diagram.rader.map((r) => min(r.varden[t])));
    const restid = (t) => turer[t][4] - turer[t][0];
    if (p.typ === 'restid') return restid(p.t);
    if (p.typ === 'senast') {
      let bast = null;
      turer.forEach((tt, t) => {
        if (tt[4] <= p.senast) bast = t;
      });
      return `kat:Tur ${bast + 1}`;
    }
    if (p.typ === 'express') {
      const e = turer.findIndex((tt) => tt.includes(null));
      return restid(0) - restid(e);
    }
    const nasta = turer.map((tt) => tt[1]).filter((x) => x !== null && x >= p.ankomst).sort((a, b) => a - b)[0];
    return nasta - p.ankomst;
  },

  // ---------------- NOG ----------------

  'nog-alder'(p) {
    const punkter = doman('alder', () => rutnat(intervall(1, 120), intervall(1, 120), (a, b) => ({ a, b })).filter((v) => v.a > v.b));
    return nogFacit(punkter, p, predikat(NOG_PRED.alder), (v) => v.a);
  },

  'nog-pris'(p) {
    const punkter = doman('pris', () => rutnat(intervall(1, 150), intervall(1, 150), (k, b) => ({ k, b })));
    return nogFacit(punkter, p, predikat(NOG_PRED.pris), (v) => v.b);
  },

  'nog-ekvationssystem'(p) {
    const punkter = doman('ekv', () => rutnat(intervall(-60, 60), intervall(-60, 60), (x, y) => ({ x, y })));
    return nogFacit(punkter, p, predikat(NOG_PRED.ekv), (v) => v.x);
  },

  'nog-procent'(p) {
    const punkter = doman('procent', () => rutnat(intervall(10, 3000, 10), intervall(1, 100), (P, r) => ({ P, r })));
    return nogFacit(punkter, p, predikat(NOG_PRED.procent), (v) => v.P * (100 + v.r));
  },

  'nog-geometri'(p) {
    const punkter = doman('geometri', () => rutnat(intervall(1, 80), intervall(1, 80), (x, y) => ({ x, y })));
    return nogFacit(punkter, p, predikat(NOG_PRED.geometri), (v) => v.x * v.y);
  },

  'nog-medelvarde'(p) {
    const punkter = doman('medel', () => {
      const out = [];
      for (let a = 0; a <= 30; a++) for (let b = 0; b <= 30; b++) for (let c = 0; c <= 30; c++) out.push({ a, b, c });
      return out;
    });
    return nogFacit(punkter, p, predikat(NOG_PRED.medel), (v) => (v.a + v.b + v.c) / 3);
  },

  'nog-hastighet'(p) {
    const punkter = doman('hastighet', () => rutnat(intervall(5, 900, 5), intervall(1, 150), (s, v) => ({ s, v })));
    return nogFacit(punkter, p, predikat(NOG_PRED.hastighet), (v) => (v.s * 60) / v.v);
  },

  'nog-delbarhet'(p) {
    const punkter = doman('delbarhet', () => intervall(1, 3000).map((n) => ({ n })));
    return nogFacit(punkter, p, predikat(NOG_PRED.delbarhet), (v) => v.n % p.q === 0);
  },


  // ---------------- KVA ----------------

  'nog-logik'(p) {
    // Räkna upp alla världar med egen kod: permutationer av tre roller, eller vilka tre av fem
    // som fick medalj. Ett påstående räcker om alla världar som uppfyller det ger samma svar.
    const perm = (xs) => (xs.length <= 1 ? [xs] : xs.flatMap((x, i) => perm([...xs.slice(0, i), ...xs.slice(i + 1)]).map((r) => [x, ...r])));
    let varldar, sant, svar;
    if (p.variant === 'tilldelning') {
      varldar = perm([0, 1, 2]); // varld[person] = roll (0 = först/ordförande)
      sant = (c, v) => ({
        eq: v[c.p] === c.r,
        neq: v[c.p] !== c.r,
        varken: v[c.p] !== c.r && v[c.q] !== c.r,
        antingen: v[c.p] === c.r || v[c.q] === c.r,
        fore: v[c.p] < v[c.q],
      })[c.typ];
      svar = (v) => (p.omRoll ? v.findIndex((r) => r === p.mal) : v[p.mal]);
    } else {
      varldar = [];
      for (let a = 0; a < 5; a++) for (let b = a + 1; b < 5; b++) for (let c = b + 1; c < 5; c++) varldar.push([0, 1, 2, 3, 4].map((i) => (i === a || i === b || i === c ? 1 : 0)));
      sant = (c, v) => ({
        fick: v[c.p] === 1,
        ingen: v[c.p] === 0,
        minstEn: v[c.p] === 1 || v[c.q] === 1,
        hogstEn: !(v[c.p] === 1 && v[c.q] === 1),
        bada: v[c.p] === 1 && v[c.q] === 1,
      })[c.typ];
      svar = (v) => v[p.vem];
    }
    const racker = (pst) => {
      const kvar = varldar.filter((v) => pst.every((c) => sant(c, v)));
      if (!kvar.length) throw new Error('påståendena motsäger varandra');
      return new Set(kvar.map(svar)).size === 1;
    };
    const r1 = racker(p.p1), r2 = racker(p.p2);
    return r1 && r2 ? 'D' : r1 ? 'A' : r2 ? 'B' : racker([...p.p1, ...p.p2]) ? 'C' : 'E';
  },

  'kva-algebra-x'(p) {
    if (p.variant === 'medelSystem') {
      // (x + y)/2 = p och (x + q)/2 = y  ⇔  x + y = 2p, x − 2y = −q. Cramers regel.
      const det = 1 * -2 - 1 * 1;
      const x = (2 * p.p * -2 - 1 * -p.q) / det;
      return maybeSwap(kvaFromSamples([[x, p.c]], 1e-9), p.swapped);
    }
    if (p.variant === 'tva') {
      // Slumpade (x, y) som uppfyller villkoret, med egna formler.
      const r = makeLcg(4242);
      const tal = (lo, hi) => lo + (hi - lo) * r();
      const DEF = {
        'y-pos': [() => [tal(-10, 10), tal(0.01, 10)], (x, y) => x - y, (x, y) => 3 * x - 2 * y],
        '0xy': [() => { const x = tal(0.01, 10); return [x, x + tal(0.01, 10)]; }, (x, y) => x + 2 * y, (x, y) => 2 * x + y],
        'xy-1': [() => { const x = (r() < 0.5 ? -1 : 1) * tal(0.05, 10); return [x, -1 / x]; }, (x, y) => x - y, () => 0],
        'xy-1pos': [() => { const x = tal(0.05, 10); return [x, -1 / x]; }, (x, y) => x - y, () => 0],
        kvot: [() => { const y = tal(0.01, 10); return [y + tal(0.01, 10), y]; }, (x, y) => (x + 1) / (y + 1), (x, y) => x / y],
        kvotInv: [() => { const y = tal(0.01, 10); return [y + tal(0.01, 10), y]; }, (x, y) => x / y, (x, y) => y / x],
      }[p.id];
      const pairs = [];
      for (let i = 0; i < 2000; i++) {
        const [x, y] = DEF[0]();
        pairs.push([DEF[1](x, y), DEF[2](x, y)]);
      }
      return maybeSwap(kvaFromSamples(pairs, 1e-12), p.swapped);
    }
    // Egen tabell över uttrycken, utvärderade med vanliga flyttal.
    const exprs = [
      [(x) => x, (x) => x * x],
      [(x) => x * x, (x) => x * x * x],
      [(x) => x, (x) => 1 / x],
      [(x) => x, (x) => -x],
      [(x) => (x + 1) * (x + 1), (x) => x * x + 1],
      [(x) => x * x - 1, (x) => (x - 1) * (x + 1)],
    ];
    const [f, g] = exprs[p.par];
    const pairs = sampleX(p.villkor).map((x) => [f(x), g(x)]);
    return maybeSwap(kvaFromSamples(pairs, 1e-9), p.swapped);
  },

  'kva-funktioner'(p) {
    const r = makeLcg(777);
    const tal = (lo, hi) => lo + (hi - lo) * r();
    const pairs = [];
    if (p.variant === 'tecken' || p.variant === 'okandK') {
      for (let i = 0; i < 2000; i++) {
        let k = tal(0.001, 10);
        if (p.variant === 'tecken' ? p.neg : r() < 0.5) k = -k;
        const m = tal(-20, 20);
        pairs.push([k * p.a + m, k * p.b + m]);
      }
    } else if (p.variant === 'enPunkt') {
      for (const k of [-3, -0.5, 0, 0.5, 3]) pairs.push([k * p.x + p.m, -k * p.x + p.m]);
    } else if (p.variant === 'lutningar') {
      pairs.push([(p.y2 - p.y1) / (p.x2 - p.x1), p.k2n / p.k2d]);
    } else if (p.variant === 'symmetri') {
      pairs.push([p.b * p.b - p.c, p.a * p.a - p.c]);
    } else {
      const xs = { gt2: sampleX('gt1').map((x) => x + 1), '0to2': sampleX('0to1').map((x) => 2 * x), pos: sampleX('pos'), eq2: [2] }[p.typ];
      for (const x of xs) pairs.push([x * x, 2 * x]);
    }
    return maybeSwap(kvaFromSamples(pairs), p.swapped);
  },

  'kva-olikheter'(p) {
    if (p.variant === 'heltal') {
      const pairs = [];
      for (let x = p.lo + 1; x < p.hi; x++) pairs.push([x, p.k]);
      return maybeSwap(kvaFromSamples(pairs), p.swapped);
    }
    const f = [
      (a, b) => [a * a, b * b],
      (a, b) => [1 / a, 1 / b],
      (a, b) => [-a, -b],
      (a, b) => [a / b, 1],
      (a, b) => [a * b, 0],
      (a, b) => [a + b, 2 * b],
    ][p.par];
    const r = makeLcg(4242);
    const pairs = [];
    for (let i = 0; i < 4000; i++) {
      let a = (r() - 0.5) * 40, b = (r() - 0.5) * 40;
      if (a > b) [a, b] = [b, a];
      const ok = { neg: b < 0, pos: a > 0, fri: true, olika: a < 0 && b > 0 }[p.villkor];
      if (ok && a < b) pairs.push(f(a, b));
    }
    return maybeSwap(kvaFromSamples(pairs), p.swapped);
  },

  'kva-sannolikhet'(p) {
    let I, II;
    if (p.variant === 'summor') {
      let a = 0, b = 0;
      for (let x = 1; x <= 6; x++) for (let y = 1; y <= 6; y++) {
        if (x + y === p.s1) a++;
        if (x + y === p.s2) b++;
      }
      [I, II] = [a / 36, b / 36];
    } else if (p.variant === 'aterlaggning') {
      const T = p.r + p.b;
      let med = 0, utan = 0, alla = 0, allaUtan = 0;
      for (let i = 0; i < T; i++) for (let j = 0; j < T; j++) {
        alla++;
        if (i < p.r && j < p.r) med++;
        if (i !== j) {
          allaUtan++;
          if (i < p.r && j < p.r) utan++;
        }
      }
      [I, II] = [med / alla, utan / allaUtan];
    } else if (p.variant === 'binom') {
      const cnt = (k) => {
        let c = 0;
        for (let m = 0; m < 1 << p.N; m++) if (popcount(m) === k) c++;
        return c;
      };
      [I, II] = [cnt(p.k), cnt(p.k2)];
    } else if (p.variant === 'minstEnSexa') {
      let g = 0;
      const N = 6 ** p.kast;
      for (let m = 0; m < N; m++) {
        let sexa = false;
        for (let i = 0, rr = m; i < p.kast; i++, rr = Math.floor(rr / 6)) if (rr % 6 === 5) sexa = true;
        if (sexa) g++;
      }
      [I, II] = [g / N, p.jamfor === 'halv' ? 0.5 : p.kast / 6];
    } else {
      // Låt P(A och B) = x variera över alla möjliga värden.
      const lo = Math.max(0, p.pA + p.pB - 1), hi = Math.min(p.pA, p.pB);
      const pairs = [];
      for (let i = 0; i <= 1000; i++) {
        const x = lo + ((hi - lo) * i) / 1000;
        pairs.push([p.sn === 'och' ? x : p.pA + p.pB - x, p.varde]);
      }
      return maybeSwap(kvaFromSamples(pairs, 1e-9), p.swapped);
    }
    return maybeSwap(kvaFromSamples([[I, II]], 1e-12), p.swapped);
  },

  'kva-kvadreringsregler'(p) {
    if (p.variant === 'medTal') {
      const { N, d } = p;
      const par = { kvadrat: [(N + d) * (N + d), N * N + d * d], konjugat: [(N + d) * (N - d), N * N - d * d], konjugatFel: [(N + d) * (N - d), N * N] }[p.typ];
      return maybeSwap(kvaFromSamples([par]), p.swapped);
    }
    const f = [
      (a, b) => [(a + b) ** 2, a * a + b * b],
      (a, b) => [(a - b) ** 2, (b - a) ** 2],
      (a, b) => [a * a + b * b, 2 * a * b],
      (a, b) => [(a + b) * (a - b), a * a - b * b],
      (a, b) => [(a + b) ** 2, (a - b) ** 2],
    ][p.par];
    const r = makeLcg(99);
    const pairs = [];
    for (let i = 0; i < 4000; i++) {
      let a = (r() - 0.5) * 20, b = (r() - 0.5) * 20;
      if (p.villkor === 'abPos') [a, b] = [Math.abs(a) + 1e-3, Math.abs(b) + 1e-3];
      if (p.villkor === 'abNeg') [a, b] = [-Math.abs(a) - 1e-3, Math.abs(b) + 1e-3];
      if (p.villkor === 'aNoll') a = 0;
      if (p.villkor === 'lika') b = a;
      if (p.villkor === 'olika' && a === b) continue;
      pairs.push(f(a, b));
    }
    if (p.villkor === 'inget') pairs.push(f(0, 0), f(1, 1), f(0, 2)); // gränsfall
    return maybeSwap(kvaFromSamples(pairs, 1e-9), p.swapped);
  },

  'kva-hastighet'(p) {
    if (p.variant === 'stracka') return maybeSwap(kvaFromSamples([[(p.v1 * p.m1) / 60, (p.v2 * p.m2) / 60]]), p.swapped);
    if (p.variant === 'tid') return maybeSwap(kvaFromSamples([[p.D1 / p.V1, p.D2 / p.V2]]), p.swapped);
    if (p.variant === 'medel') {
      const s = 100;
      return maybeSwap(kvaFromSamples([[(2 * s) / (s / p.v1 + s / p.v2), (p.v1 + p.v2) / 2]]), p.swapped);
    }
    const r = makeLcg(5);
    const pairs = [];
    for (let i = 0; i < 2000; i++) {
      const vBo = 10 + 100 * r(), vAnna = vBo + 1 + 50 * r();
      const sAnna = 10 + 200 * r(), sBo = p.samma ? sAnna : 10 + 200 * r();
      pairs.push([sAnna / vAnna, sBo / vBo]);
    }
    return maybeSwap(kvaFromSamples(pairs), p.swapped);
  },

  'kva-procent'(p) {
    if (p.variant === 'procentAv') return kvaFromSamples([[(p.p / 100) * p.a, (p.q / 100) * p.b]]);
    if (p.variant === 'brakProcent') {
      return maybeSwap(kvaFromSamples([[p.t / p.d, p.pct / 100]]), p.swapped);
    }
    if (p.variant === 'stegvis') {
      const f = (x) => 1 + x / 100;
      let pair;
      if (p.typ === 'uppNer') pair = [p.S * f(p.p) * f(-p.p), p.S];
      if (p.typ === 'ordning') pair = [p.S * f(p.p) * f(-p.q), p.S * f(-p.q) * f(p.p)];
      if (p.typ === 'dubbel') pair = [p.S * f(p.p) * f(p.p), p.S * f(2 * p.p)];
      return maybeSwap(kvaFromSamples([pair]), p.swapped);
    }
    if (p.variant === 'medX') {
      const xs = { pos: sampleX('pos'), neg: sampleX('pos').map((x) => -x), okand: [...sampleX('nonzero'), 0] }[p.tecken];
      return kvaFromSamples(xs.map((x) => [(p.p / 100) * x, x / p.k]));
    }
  },

  'kva-potenser'(p) {
    if (p.variant === 'fallor') {
      // Räkna med vanliga tal: −aᵉ är −(aᵉ), (−a)ᵉ har basen −a.
      const { a, e } = p;
      const v = {
        negExpMotNegBas: [Math.pow(a, -e), Math.pow(-a, e)],
        minusPotens: [-Math.pow(a, e), Math.pow(-a, e)],
        negBasNegExp: [Math.pow(-a, -e), Math.pow(a, -e)],
        minusNegExp: [-Math.pow(a, -e), Math.pow(-a, -e)],
      }[p.typ];
      const d = v[0] - v[1];
      return maybeSwap(Math.abs(d) < 1e-12 ? 'C' : d > 0 ? 'A' : 'B', p.swapped);
    }
    if (p.variant === 'villkor') {
      // Prova många a i intervallet: samma utfall överallt, annars D.
      const DEF = {
        'inv-a01': [(a) => 1 / a, (a) => a, [0, 1]],
        'inv2-inv01': [(a) => 1 / (a * a), (a) => 1 / a, [0, 1]],
        'kvadrat-a01': [(a) => a * a, (a) => a, [0, 1]],
        'inv-inv2neg': [(a) => 1 / a, (a) => 1 / (a * a), [-50, 0]],
        'inv-apos': [(a) => 1 / a, (a) => a, [0, 50]],
        'kub-a-m10': [(a) => a * a * a, (a) => a, [-1, 0]],
        'kub-a-mm1': [(a) => a * a * a, (a) => a, [-50, -1]],
        kvadratneg: [(a) => (-a) * (-a), (a) => -(a * a), [-50, 50]],
      }[p.id];
      const [fI, fII, [lo, hi]] = DEF;
      const utfall = new Set();
      for (let i = 1; i < 400; i++) {
        const a = lo + ((hi - lo) * i) / 400;
        if (a === 0) continue;
        const d = fI(a) - fII(a);
        utfall.add(Math.abs(d) < 1e-12 ? 'C' : d > 0 ? 'A' : 'B');
      }
      return maybeSwap(utfall.size === 1 ? [...utfall][0] : 'D', p.swapped);
    }
    if (p.variant === 'olikaBaser') {
      const I = BigInt(p.a) ** BigInt(p.ea);
      const II = BigInt(p.b) ** BigInt(p.eb);
      return maybeSwap(I > II ? 'A' : I < II ? 'B' : 'C', p.swapped);
    }
    if (p.variant === 'lagar') {
      const a = BigInt(p.a);
      const I = a ** BigInt(p.p) * a ** BigInt(p.q);
      const II = (a ** BigInt(p.s)) ** BigInt(p.t);
      return maybeSwap(I > II ? 'A' : I < II ? 'B' : 'C', p.swapped);
    }
    const F = {
      minus1: [(n) => (-1) ** n, () => 1],
      'n2-2n': [(n) => n * n, (n) => 2 ** n],
      'n3-3n': [(n) => n ** 3, (n) => 3 ** n],
      '2n1-2n2n': [(n) => 2 ** (n + 1), (n) => 2 ** n + 2 ** n],
      '3x2n': [(n) => 3 * 2 ** n, (n) => 2 ** (n + 1) + 2 ** n],
      '4n-22n': [(n) => 4 ** n, (n) => 2 ** (2 * n)],
      '2n-2n1': [(n) => 2 ** n, (n) => 2 ** (n + 1)],
      '3n-2n': [(n) => 3 ** n, (n) => 2 ** n],
      '2n2-3x2n': [(n) => 2 ** (n + 2), (n) => 3 * 2 ** n],
      half: [(n) => 0.5 ** n, () => 1],
      minus2: [(n) => (-2) ** n, (n) => 2 ** n],
    }[p.id];
    const pairs = [];
    for (let n = 1; n <= 25; n++) pairs.push([F[0](n), F[1](n)]);
    return maybeSwap(kvaFromSamples(pairs), p.swapped);
  },

  'kva-geometri'(p) {
    let pairs;
    if (p.variant === 'rektKvadrat') {
      const sida = (2 * p.a + 2 * p.b) / 4;
      pairs = [[p.a * p.b, sida * sida]];
    } else if (p.variant === 'cirkelKvadrat') {
      pairs = [[Math.PI * p.r ** 2, p.s ** 2]];
    } else if (p.variant === 'tredjeVinkel') {
      pairs = [[180 - p.a - p.b, p.varde]];
    } else if (p.variant === 'triangelolikhet') {
      // Prova tredje sidor strikt mellan |p − q| och p + q.
      const lo = Math.abs(p.p - p.q), hi = p.p + p.q;
      pairs = [];
      for (let i = 1; i < 2000; i++) pairs.push([lo + ((hi - lo) * i) / 2000, p.varde]);
      pairs.push([lo + 1e-7, p.varde], [hi - 1e-7, p.varde]);
    } else if (p.variant === 'likbent') {
      // Tredje sidan är s eller t; behåll de trianglar som uppfyller triangelolikheten.
      pairs = [];
      for (const tredje of [p.s, p.t]) {
        const sid = [p.s, p.t, tredje].sort((x, y) => x - y);
        if (sid[0] + sid[1] > sid[2]) pairs.push([sid[0] + sid[1] + sid[2], p.varde]);
      }
    } else if (p.variant === 'forhallande') {
      // BC = 1, AB = k, AC genom alla tillåtna längder (skillnad < AC < summa).
      pairs = [];
      for (let i = 1; i < 2000; i++) {
        const BC = 1, AB = p.k, AC = AB - BC + (2 * BC * i) / 2000;
        if (!(AC < AB + BC && AC > AB - BC && AB < AC + BC)) continue;
        const v = { 'AC-BC': [AC, BC], 'AC-AB': [AC, AB], 'ACBC-AB': [AC + BC, AB], 'AC-k1BC': [AC, (p.k + 1) * BC], 'omkrets-2AB': [AB + BC + AC, 2 * AB] }[p.id];
        pairs.push(v);
      }
    } else if (p.variant === 'likbentX') {
      // x = 1: sidorna 1 och k, tredje sidan 1 eller k.
      pairs = [];
      for (const tredje of [1, p.k]) {
        const sid = [1, p.k, tredje].sort((x, y) => x - y);
        if (sid[0] + sid[1] > sid[2]) pairs.push([sid[0] + sid[1] + sid[2], p.ar]);
      }
    } else if (p.variant === 'rektOmkrets') {
      // Prova sidor x i (0, P/2), inklusive kvadraten.
      const half = p.P / 2;
      pairs = [];
      for (let i = 1; i < 2000; i++) {
        const x = (half * i) / 2000;
        pairs.push([x * (half - x), p.varde]);
      }
    }
    return maybeSwap(kvaFromSamples(pairs), p.swapped);
  },

  'kva-statistik'(p) {
    if (p.variant === 'medelMedian') {
      const s = [...p.xs].sort((a, b) => a - b);
      return maybeSwap(kvaFromSamples([[p.xs.reduce((a, b) => a + b, 0) / p.xs.length, s[2]]]), p.swapped);
    }
    if (p.variant === 'saknat') return maybeSwap(kvaFromSamples([[3 * p.M - p.a - p.b, p.varde]]), p.swapped);
    if (p.variant === 'extremvarde') {
      // Räkna upp alla möjliga uppsättningar av positiva heltal.
      const sets = compositions(p.antal, p.antal * p.M);
      const vals = sets.map((xs) => (p.storsta ? Math.max(...xs) : Math.min(...xs)));
      return maybeSwap(kvaFromSamples(vals.map((v) => [v, p.varde])), p.swapped);
    }
  },

  'xyz-funktion-linjar'(p) {
    if (p.typ === 'berakna') return p.k * p.a + p.m;
    if (p.typ === 'losa') return solveByScan((x) => p.k * x + p.m, () => p.c);
    // Bestäm linjen ur de två punkterna och räkna ut f(c).
    const k = (p.fb - p.fa) / (p.b - p.a);
    return p.fa + k * (p.c - p.a);
  },

  'xyz-rata-linjen'(p) {
    const F = globalThis.HP.Frac;
    if (p.typ === 'lutning') return (p.y2 - p.y1) / (p.x2 - p.x1);
    if (p.typ === 'ekvation') {
      const k = new F(p.y2 - p.y1, p.x2 - p.x1);
      const m = new F(p.y1).sub(k.mul(p.x1));
      // Kontrollera att även den andra punkten ligger på linjen.
      if (!k.mul(p.x2).add(m).equals(p.y2)) throw new Error('punkten ligger inte på linjen');
      return `linje:${k}:${m}`;
    }
    if (p.typ === 'tvaLinjer') return solveByScan((x) => p.k1 * x + p.m1, (x) => p.k2 * x + p.m2);
    if (p.typ === 'xAxel') return solveByScan((x) => p.k * x + p.m, () => 0);
  },

  'xyz-funktion-graf'(p) {
    const F = globalThis.HP.Frac;
    const [x1, y1] = p.p1, [x2, y2] = p.p2;
    const k = new F(y2 - y1, x2 - x1);
    if (p.typ === 'avlasa') return y1 + ((p.a - x1) * (y2 - y1)) / (x2 - x1);
    if (p.typ === 'lutning') return k;
    return `linje:${k}:${new F(y1).sub(k.mul(x1))}`;
  },

  'xyz-olikheter'(p) {
    const cmp = { '<': (a, b) => a < b, '>': (a, b) => a > b, '≤': (a, b) => a <= b, '≥': (a, b) => a >= b };
    if (p.typ === 'antal') {
      let antal = 0;
      for (let x = -200; x <= 200; x++) if (cmp[p.op1](p.p, p.a * x + p.b) && cmp[p.op2](p.a * x + p.b, p.q)) antal++;
      return antal;
    }
    // Pröva x i steg om 0,25 och läs av lösningsmängden.
    const ok = (x) => cmp[p.op](p.a * x + p.b, p.c);
    const xs = [];
    for (let i = -400; i <= 400; i++) xs.push(i / 4);
    const vansterOk = ok(xs[0]);
    if (vansterOk === ok(xs[xs.length - 1])) throw new Error('lösningsmängden är inte en halvlinje');
    const idx = xs.findIndex((x) => ok(x) !== vansterOk); // första x med annat utfall
    // Gränsen ligger mellan xs[idx - 1] och xs[idx]; den av dem som är ett heltal är gränsvärdet.
    const grans = Number.isInteger(xs[idx - 1]) ? xs[idx - 1] : xs[idx];
    if (!Number.isInteger(grans)) throw new Error('gränsen är inte ett heltal');
    const inkl = ok(grans);
    const op = vansterOk ? (inkl ? '≤' : '<') : inkl ? '≥' : '>';
    return `olik:${op}:${grans}`;
  },

  'xyz-sannolikhet-kulor'(p) {
    // Lista kulorna och räkna upp alla dragningar.
    const kulor = [...Array(p.r).fill('r'), ...Array(p.b).fill('b'), ...Array(p.g).fill('g')];
    const T = kulor.length;
    if (p.typ === 'en') return kulor.filter((k) => k === 'r').length / T;
    let gynn = 0, alla = 0;
    for (let i = 0; i < T; i++) {
      for (let j = 0; j < T; j++) {
        if (p.typ !== 'tvaMed' && i === j) continue;
        alla++;
        const roda = (kulor[i] === 'r') + (kulor[j] === 'r');
        if (p.typ === 'minstEn' ? roda >= 1 : roda === 2) gynn++;
      }
    }
    return gynn / alla;
  },

  'xyz-sannolikhet-tarning'(p) {
    if (['minst', 'hogst', 'jamnt', 'primtal'].includes(p.typ)) {
      const arPrimtal = (x) => x > 1 && [...Array(x).keys()].slice(2).every((d) => x % d !== 0);
      const villkor = { minst: (x) => x >= p.k, hogst: (x) => x <= p.k, jamnt: (x) => x % 2 === 0, primtal: arPrimtal }[p.typ];
      return [1, 2, 3, 4, 5, 6].filter(villkor).length / 6;
    }
    if (p.typ === 'summa' || p.typ === 'summaMinst') {
      let g = 0;
      for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (p.typ === 'summa' ? a + b === p.s : a + b >= p.s) g++;
      return g / 36;
    }
    let g = 0;
    const N = 2 ** p.n;
    for (let m = 0; m < N; m++) {
      let kronor = 0;
      for (let i = 0; i < p.n; i++) kronor += (m >> i) & 1;
      if (p.typ === 'minstEnKrona' ? kronor >= 1 : kronor === p.k) g++;
    }
    return g / N;
  },

  'xyz-kombinatorik-grund'(p) {
    if (p.typ === 'kombinera') {
      let antal = 0;
      for (let i = 0; i < p.a; i++) for (let j = 0; j < p.b; j++) for (let k = 0; k < p.c; k++) antal++;
      return antal;
    }
    if (p.typ === 'koder') {
      // Räkna upp alla teckenföljder och behåll de tillåtna.
      let antal = 0;
      const total = p.N ** p.L;
      for (let m = 0; m < total; m++) {
        const tecken = [];
        for (let i = 0, r = m; i < p.L; i++, r = Math.floor(r / p.N)) tecken.push(r % p.N);
        if (p.upprepning || new Set(tecken).size === p.L) antal++;
      }
      return antal;
    }
    // Kö: räkna upp alla permutationer; person 0 = Anna, 1 = Bo.
    let antal = 0;
    for (const perm of permutations([...Array(p.antal).keys()])) {
      const bredvid = Math.abs(perm.indexOf(0) - perm.indexOf(1)) === 1;
      if (bredvid === p.ihop) antal++;
    }
    return antal;
  },

  'xyz-kombinatorik-urval'(p) {
    const delmangder = (N, k) => {
      let antal = 0;
      for (let m = 0; m < 1 << N; m++) if (popcount(m) === k) antal++;
      return antal;
    };
    if (p.typ === 'allaMotAlla') return delmangder(p.N, 2);
    if (p.typ === 'kommitte') {
      if (!p.ordnad) return delmangder(p.N, p.k);
      let antal = 0;
      const valj = (kvar, anvanda) => {
        if (kvar === 0) return antal++;
        for (let i = 0; i < p.N; i++) if (!anvanda.has(i)) valj(kvar - 1, new Set([...anvanda, i]));
      };
      valj(p.k, new Set());
      return antal;
    }
    // Personer 0..b-1 är tjejer, resten killar.
    let antal = 0;
    for (let m = 0; m < 1 << (p.b + p.g); m++) {
      if (popcount(m) !== 3) continue;
      const tjejer = popcount(m & ((1 << p.b) - 1));
      if (tjejer === 2) antal++;
    }
    return antal;
  },

  'xyz-kvadreringsregler'(p) {
    if (['plus', 'minus', 'konjugat'].includes(p.typ)) {
      // Utvärdera uttrycket i tre punkter och läs av koefficienterna.
      const f = { plus: (x) => (x + p.a) ** 2, minus: (x) => (x - p.a) ** 2, konjugat: (x) => (x + p.a) * (x - p.a) }[p.typ];
      const c = f(0);
      const a = (f(1) + f(-1)) / 2 - c;
      const b = (f(1) - f(-1)) / 2;
      return `poly:${a}:${b}:${c}`;
    }
    if (p.typ === 'konjugatTal') return p.a * p.b;
    if (p.typ === 'kvadrat') return p.tal * p.tal;
    for (let x = -30; x <= 30; x++) {
      for (let y = -30; y <= 30; y++) {
        const passar = p.typ === 'summa' ? x + y === p.s && x * y === p.p : x - y === p.d && x * y === p.p;
        if (passar) return x * x + y * y;
      }
    }
    throw new Error('hittade inga x och y');
  },

  'xyz-kvadrering-ekvation'(p) {
    if (p.typ === 'skillnad') return solveByScan((x) => (x + p.a) ** 2 - x * x, () => p.c);
    if (p.typ === 'likaKvadrater') return solveByScan((x) => (x + p.a) ** 2, (x) => (x - p.b) ** 2);
    const svar = new Set();
    for (let x = -60; x <= 60; x++) {
      const y = p.S - x;
      if (x * x - y * y === p.P) svar.add(x - y);
    }
    if (svar.size !== 1) throw new Error('x − y är inte entydigt');
    return [...svar][0];
  },

  'xyz-hastighet'(p) {
    if (p.typ === 'stracka') return p.v * p.t;
    if (p.typ === 'tid') return p.s / p.v;
    if (p.typ === 'hastighet') return p.s / p.t;
    if (p.typ === 'minuter') return p.s / (p.m / 60);
    const tid = p.D / p.a + p.D / p.b;
    return (2 * p.D) / tid;
  },

  'xyz-hastighet-mote'(p) {
    // Simulera i steg om 15 sekunder (1/240 h).
    for (let i = 0; i <= 240 * 20; i++) {
      const t = i / 240;
      if (p.typ === 'ikapp') {
        if (p.v2 * t >= p.v1 * (t + p.t0) - 1e-9) return t;
      } else if (p.v1 * t >= p.D - p.v2 * t - 1e-9) {
        return p.typ === 'motVarandra' ? t : p.v1 * t;
      }
    }
    throw new Error('möts aldrig');
  },

  'xyz-blandningar'(p) {
    if (p.typ === 'halt') return (p.salt / p.total) * 100;
    if (p.typ === 'mangd') return (p.total * p.pct) / 100;
    if (p.typ === 'blanda') {
      const salt = (p.A * p.p) / 100 + (p.B * p.q) / 100;
      return (salt / (p.A + p.B)) * 100;
    }
    const salt = (p.X * p.p) / 100;
    for (let W = 0; W <= 20000; W++) if (Math.abs((salt / (p.X + W)) * 100 - p.q) < 1e-9) return W;
    throw new Error('ingen vattenmängd passar');
  },

  'xyz-pris-rabatt'(p) {
    if (p.typ === 'jamforpris') return p.pris / (p.g / 1000);
    if (p.typ === 'kopK') return (1 - (p.k - 1) / p.k) * 100;
    if (p.typ === 'dubbel') {
      const slut = 100 * (1 - p.p / 100) * (1 - p.q / 100);
      return 100 - slut;
    }
    // Pris utan moms x uppfyller x + 0,25x = P.
    const utan = p.P / (1 + 0.25);
    return p.typ === 'utanMoms' ? utan : p.P - utan;
  },

  'xyz-proportionalitet'(p) {
    if (p.typ === 'direkt') return (p.y / p.x) * p.z;
    if (p.typ === 'omvand') return (p.p * p.t) / p.q;
    return (p.N1 / (p.m1 * p.h1)) * p.m2 * p.h2;
  },

  'xyz-potenser'(p, niva) {
    // Version 2: räknas numeriskt (x och a sätts in som tal, exponenter läses av).
    if (p.typ === 'negSumma') return p.c1 / p.b + p.c2 / (p.b * p.b);
    if (p.typ === 'teckenFalla') return Math.pow(-p.a, p.m) * Math.pow(p.a, -p.n);
    if (p.typ === 'minusMinus') {
      const x = 2;
      const v = (Math.pow(x, -p.m) * Math.pow(x, p.n)) / Math.pow(x, -p.k);
      return `x:${Math.round(Math.log2(v))}`;
    }
    if (p.typ === 'sammaBasNeg') {
      const v = (Math.pow(p.B * p.B, -p.a) * Math.pow(p.B ** 3, p.b)) / Math.pow(p.B, -p.c);
      return `pow:${p.B}:${Math.round(Math.log(v) / Math.log(p.B))}`;
    }
    if (p.typ === 'ordning01') {
      // Jämför uttrycken för flera a mellan 0 och 1; svaret måste vara samma för alla.
      const F = { negInv: (a) => -1 / a, kub: (a) => a ** 3, kvadrat: (a) => a * a, a: (a) => a, rot: (a) => Math.sqrt(a), inv: (a) => 1 / a, inv2: (a) => 1 / (a * a) };
      const svar = new Set([0.01, 0.2, 0.5, 0.9, 0.999].map((a) => {
        const v = p.val.map((id) => [id, F[id](a)]).sort((x, y) => x[1] - y[1]);
        return (p.storst ? v[v.length - 1] : v[0])[0];
      }));
      if (svar.size !== 1) throw new Error('svaret beror på a');
      return `u:${[...svar][0]}`;
    }
    if (p.typ === 'exponentEkv') {
      // Aˣ · B⁻ᑫ = Cˢ  ⇔  x = (s · ln C + q · ln B) / ln A, med talen som de står i frågan.
      const A = Math.pow(p.B, p.alfa), C = Math.pow(p.B, p.gamma);
      return Math.round(((p.s * Math.log(C) + p.q * Math.log(p.B)) / Math.log(A)) * 1e9) / 1e9;
    }
    if (niva === 1) return p.op === 'mul' ? Math.pow(p.a, p.m) * Math.pow(p.a, p.n) : Math.pow(p.a, p.m) / Math.pow(p.a, p.n);
    if (niva === 2) {
      // Sätt in x = 2 och läs av exponenten.
      const x = 2;
      let v;
      if (p.typ === 'mulDiv') v = (Math.pow(x, p.m) * Math.pow(x, p.n)) / Math.pow(x, p.k);
      else if (p.typ === 'potPot') v = Math.pow(Math.pow(x, p.m), p.n) * Math.pow(x, p.k);
      else v = Math.pow(x, p.m) / Math.pow(x, p.n);
      const e = Math.round(Math.log2(v));
      if (Math.pow(2, e) !== v) throw new Error('inte en potens av x');
      return `x:${e}`;
    }
    const v = (Math.pow(p.B ** 3, p.a) * Math.pow(p.B ** 2, p.b)) / Math.pow(p.B, p.c);
    const e = Math.round(Math.log(v) / Math.log(p.B));
    if (Math.abs(Math.pow(p.B, e) - v) > 1e-9 * v) throw new Error('inte en potens av basen');
    return `pow:${p.B}:${e}`;
  },

  'xyz-geometri-area'(p) {
    if (p.typ === 'triangel') return (p.b * p.h) / 2;
    if (p.typ === 'rektOmkrets') return p.a + p.b + p.a + p.b;
    if (p.typ === 'rektAreaOmkrets') return 2 * p.s + 2 * (p.A / p.s);
    if (p.typ === 'trapets') return ((p.a + p.b) / 2) * p.h;
    if (p.typ === 'omkretsTillArea') {
      const r = p.omkretsKoef / 2; // 2πr = kπ
      return `pi:${r * r}`;
    }
    if (p.typ === 'areaTillOmkrets') return `pi:${2 * Math.sqrt(p.areaKoef)}`;
  },

  'xyz-geometri-vinklar'(p) {
    if (p.typ === 'triangel') return 180 - p.a - p.b;
    if (p.typ === 'sidovinkel') return 180 - p.u;
    if (p.typ === 'topp') return (180 - p.t) / 2;
    if (p.typ === 'bas') return 180 - p.b - p.b;
    if (p.typ === 'polygon') return 180 - 360 / p.k; // innervinkel = 180° − yttervinkel
    if (p.typ === 'sidovinklarX') return solveByScan((x) => p.p * x + p.q + p.r * x + p.s, () => 180);
    if (p.typ === 'vertikalvinklar') {
      const x = solveByScan((x) => p.p * x + p.q, (x) => p.r * x + p.s);
      return p.r * x + p.s;
    }
  },

  'xyz-medelvarde'(p) {
    const total = (xs) => xs.reduce((a, b) => a + b, 0);
    if (p.typ === 'medel') return total(p.xs) / p.xs.length;
    if (p.typ === 'median') {
      const s = [...p.xs].sort((a, b) => a - b);
      const L = s.length;
      return L % 2 === 1 ? s[(L - 1) / 2] : (s[L / 2 - 1] + s[L / 2]) / 2;
    }
    if (p.typ === 'saknat') return p.M * p.antal - total(p.givna);
    if (p.typ === 'grupper') return (p.n1 * p.m1 + p.n2 * p.m2) / (p.n1 + p.n2);
  },

  'xyz-brak-addsub'(p) {
    return p.termer.reduce((acc, t) => acc + (t.s * t.n) / t.d, 0);
  },

  'xyz-valj-graf'(p) {
    // Räkna fram lutning och skärning med y-axeln som förkortade bråk "n/d" (eller "n").
    const g = (x, y) => (y ? g(y, x % y) : Math.abs(x));
    const br = (n, d) => {
      if (d < 0) [n, d] = [-n, -d];
      const t = g(n, d) || 1;
      return d / t === 1 ? String(n / t + 0) : `${n / t}/${d / t}`;
    };
    const [kn, kd] = p.k || [0, 1];
    let k, m;
    if (p.typ === 'parallell') [k, m] = [[kn, kd], p.b]; // samma lutning, genom (0, b)
    else if (p.typ === 'skalad') [k, m] = [[kn * p.a[0], kd * p.a[1]], [p.m[0] * p.a[0], p.m[1] * p.a[1]]];
    else if (p.typ === 'vinkelrat') [k, m] = [[-kd, kn], [p.c * kd, kn]]; // k' = −1/k, 0 = k'·c + m ⇒ m = c/k
    else if (p.typ === 'omskriven') [k, m] = [[-p.b, p.a], [p.c, p.a]]; // ay + bx = c ⇒ y = −(b/a)x + c/a
    return `linje:${br(k[0], k[1])}|${br(m[0], m[1])}`;
  },

  'xyz-brak-variabler'(p) {
    // Egen tolkning av alternativens id. Varje id blir en funktion av variablerna (v),
    // som jämförs med ursprungsuttrycket i flera slumpade punkter.
    const tolka = (id) => {
      const t = id.replace(/^e:/, '');
      let m;
      if ((m = t.match(/^kx:(-?\d+)\/(\d+)$/))) return (v) => (v.x * Number(m[1])) / Number(m[2]);
      if (t === 'kx:0' || t === '0') return () => 0;
      if ((m = t.match(/^(?:lin:|x\+)(-?\d+)$/))) return (v) => v.x + Number(m[1]);
      if ((m = t.match(/^xm(\d+)$/))) return (v) => v.x * v.x - Number(m[1]);
      if ((m = t.match(/^inv_a\+(\d+)_ab$/))) return (v) => 1 / v.a + Number(m[1]) / (v.a * v.b);
      if ((m = t.match(/^inv_a\+(\d+)_b$/))) return (v) => 1 / v.a + Number(m[1]) / v.b;
      if ((m = t.match(/^(\d+)_a\+inv_ab$/))) return (v) => Number(m[1]) / v.a + 1 / (v.a * v.b);
      if ((m = t.match(/^(\d+)_a$/))) return (v) => Number(m[1]) / v.a;
      if ((m = t.match(/^(\d+)_xm1$/))) return (v) => Number(m[1]) / (v.x - 1);
      if ((m = t.match(/^(\d+)_xp1$/))) return (v) => Number(m[1]) / (v.x + 1);
      if ((m = t.match(/^xm1_(\d+)$/))) return (v) => (v.x - 1) / Number(m[1]);
      if ((m = t.match(/^(\d+)x$/))) return (v) => Number(m[1]) * v.x;
      const fast = {
        inv_xy: (v) => 1 / (v.x * v.y), xy: (v) => v.x * v.y, 1: () => 1, 2: () => 2,
        inv_xpy2: (v) => 1 / (v.x + v.y) ** 2, 'x+y': (v) => v.x + v.y, 'y-x': (v) => v.y - v.x, 'x-y': (v) => v.x - v.y,
        'inv_y-x': (v) => 1 / (v.y - v.x), 'inv_x+y': (v) => 1 / (v.x + v.y), 'x+y_xy2': (v) => (v.x + v.y) / (v.x * v.y) ** 2,
        ab_apb: (v) => (v.a * v.b) / (v.a + v.b), 'a+b': (v) => v.a + v.b, apb_ab: (v) => (v.a + v.b) / (v.a * v.b), inv_apb: (v) => 1 / (v.a + v.b),
      };
      if (fast[t]) return fast[t];
      throw new Error(`okänt id ${id}`);
    };
    // Ursprungsuttrycket (eller det sökta värdet) för slumpade v.
    const mal = {
      delaUpp: (v) => (v.b + p.k) / (v.a * v.b),
      xAdd: (v) => v.x / p.p + (p.s * v.x) / p.q,
      konjPlus: (v) => (v.x * v.x - p.c * p.c) / (v.x + p.c),
      konjMinus: (v) => (v.x * v.x - p.c * p.c) / (v.x - p.c),
      kvadrat: (v) => (v.x * v.x + 2 * p.s * p.c * v.x + p.c * p.c) / (v.x + p.s * p.c),
      diff: (v) => (1 / v.x - 1 / v.y) / (1 / (v.x * v.y)),
      summa: (v) => (1 / v.x + 1 / v.y) / (1 / (v.x * v.y)),
      summaDelat: (v) => (1 / v.x + 1 / v.y) / (v.x + v.y),
      losUtC: (v) => 1 / (1 / v.a + 1 / v.b), // c ur 1/a + 1/b = 1/c
    }[p.typ];
    const punkter = [1.7, 2.3, 3.1, 4.9, 7.3].map((t, i) => ({ x: t + 10, y: 2 * t + 1 + i, a: t, b: 3 * t + 2 }));
    const stammer = (id) => {
      const f = tolka(id);
      if (p.typ === 'losUtY') {
        // y = f(x) där x = (y + k)/y: välj y, räkna ut x, kontrollera att f(x) ger y tillbaka.
        return punkter.every((v) => Math.abs(f({ x: (v.a + p.k) / v.a }) - v.a) < 1e-9);
      }
      return punkter.every((v) => Math.abs(f(v) - mal(v)) < 1e-9);
    };
    const ratta = [...new Set(p.ids)].filter(stammer);
    if (ratta.length !== 1) throw new Error(`${ratta.length} alternativ stämmer`);
    return ratta[0];
  },

  'xyz-brak-multdiv'(p) {
    if (p.op === 'mul') return (p.a / p.b) * (p.c / p.d);
    if (p.op === 'div') return p.a / p.b / (p.c / p.d);
    if (p.op === 'text') return p.N / (p.c / p.d);
    if (p.op === 'dubbel') return (1 / p.p + 1 / p.q) / (1 / p.r);
  },

  'xyz-ekvation-linjar'(p) {
    if (p.typ === 'axb') return solveByScan((x) => p.a * x + p.b, () => p.c);
    return solveByScan((x) => x / p.a + p.b, () => p.c);
  },

  'xyz-ekvation-parentes'(p) {
    if (p.typ === 'parentes') return solveByScan((x) => p.a * (x + p.b), (x) => p.c * x + p.d);
    return solveByScan((x) => (x + p.a) / p.b, (x) => (x - p.c) / p.d);
  },

  // ---------------- XYZ ----------------

  'xyz-procent-forandring'(p) {
    if (p.typ === 'enkel') return p.start * (1 + p.p / 100);
    if (p.typ === 'tvaSteg') return p.start * (1 + p.a / 100) * (1 + p.b / 100);
    if (p.typ === 'baklanges') return p.nytt / (1 + p.p / 100);
  },

  'xyz-procent-andel'(p) {
    if (p.typ === 'del') return p.B * (p.p / 100);
    if (p.typ === 'andel') return (p.a / p.b) * 100;
    if (p.typ === 'helhet') return p.A / (p.p / 100);
    if (p.typ === 'procentenheter') return ((p.p2 - p.p1) / p.p1) * 100;
  },
};
