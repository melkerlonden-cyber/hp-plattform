/*
 * NOG – Logik (kalibrerad mot riktiga HP, där 2–3 av 6 NOG-uppgifter är sådana).
 * Nivå 3: tre personer får tre olika poster, eller tre löpare får placeringarna 1–3.
 * Nivå 4: fem personer där exakt tre får medalj, och villkor som "minst en av" och
 *         "högst en av".
 *
 * Varje påstående är en lista med villkor (data). Facit räknas fram genom att gå
 * igenom alla möjliga fördelningar; testet gör samma uppräkning med egen kod.
 */
(function (root) {
  'use strict';
  const HP = root.HP;
  const BOKSTAVER = ['A', 'B', 'C', 'D', 'E'];
  const NAMN = ['Ali', 'Bea', 'Cem', 'Disa', 'Elin', 'Farid', 'Greta', 'Hugo', 'Ines', 'Jonas', 'Kim', 'Leo', 'Maja', 'Nils', 'Olga'];

  // ---------- Världar ----------
  /** Alla sätt att ge tre personer var sin av tre roller: värld[i] = rollindex för person i. */
  function permutationer() {
    const ut = [];
    for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) for (let c = 0; c < 3; c++) if (a !== b && b !== c && a !== c) ut.push([a, b, c]);
    return ut;
  }
  /** Alla sätt att välja exakt tre av fem: värld[i] = 1 om person i fick medalj. */
  function delmangder() {
    const ut = [];
    for (let m = 0; m < 32; m++) {
      const v = [0, 1, 2, 3, 4].map((i) => (m >> i) & 1);
      if (v.reduce((s, x) => s + x, 0) === 3) ut.push(v);
    }
    return ut;
  }

  // ---------- Scenarier ----------
  const SCEN = {
    poster: {
      roller: ['ordförande', 'sekreterare', 'kassör'],
      inledning: (n) => `I en förening ska ${n[0]}, ${n[1]} och ${n[2]} väljas till ordförande, sekreterare och kassör – en post var.`,
      fragaRoll: (r) => `Vem väljs till ${r}?`,
      fragaPerson: (p) => `Vilken post får ${p}?`,
      text: {
        eq: (c, n, R) => `${n[c.p]} väljs till ${R[c.r]}.`,
        neq: (c, n, R) => `${n[c.p]} väljs inte till ${R[c.r]}.`,
        varken: (c, n, R) => `Varken ${n[c.p]} eller ${n[c.q]} väljs till ${R[c.r]}.`,
        antingen: (c, n, R) => `${R[c.r][0].toUpperCase() + R[c.r].slice(1)} blir antingen ${n[c.p]} eller ${n[c.q]}.`,
      },
    },
    lopp: {
      roller: ['etta', 'tvåa', 'trea'],
      inledning: (n) => `${n[0]}, ${n[1]} och ${n[2]} sprang ett lopp. Ingen kom på delad placering.`,
      fragaRoll: (r) => `Vem kom ${r}?`,
      fragaPerson: (p) => `Vilken placering fick ${p}?`,
      text: {
        eq: (c, n, R) => `${n[c.p]} kom ${R[c.r]}.`,
        neq: (c, n, R) => `${n[c.p]} kom inte ${R[c.r]}.`,
        varken: (c, n, R) => `Varken ${n[c.p]} eller ${n[c.q]} kom ${R[c.r]}.`,
        antingen: (c, n, R) => `Antingen ${n[c.p]} eller ${n[c.q]} kom ${R[c.r]}.`,
        fore: (c, n) => `${n[c.p]} kom före ${n[c.q]}.`,
      },
    },
  };

  // Villkor på en tilldelning v (v[person] = roll). Samma betydelse prövas oberoende i testet.
  const GALLER3 = {
    eq: (c, v) => v[c.p] === c.r,
    neq: (c, v) => v[c.p] !== c.r,
    varken: (c, v) => v[c.p] !== c.r && v[c.q] !== c.r,
    antingen: (c, v) => v[c.p] === c.r || v[c.q] === c.r,
    fore: (c, v) => v[c.p] < v[c.q],
  };
  // Villkor på en medaljfördelning v (v[person] = 1 om medalj).
  const GALLER5 = {
    fick: (c, v) => v[c.p] === 1,
    ingen: (c, v) => v[c.p] === 0,
    minstEn: (c, v) => v[c.p] + v[c.q] >= 1,
    hogstEn: (c, v) => v[c.p] + v[c.q] <= 1,
    bada: (c, v) => v[c.p] + v[c.q] === 2,
  };
  const TEXT5 = {
    fick: (c, n) => `${n[c.p]} fick medalj.`,
    ingen: (c, n) => `${n[c.p]} fick ingen medalj.`,
    minstEn: (c, n) => `Minst en av ${n[c.p]} och ${n[c.q]} fick medalj.`,
    hogstEn: (c, n) => `Högst en av ${n[c.p]} och ${n[c.q]} fick medalj.`,
    bada: (c, n) => `Både ${n[c.p]} och ${n[c.q]} fick medalj.`,
  };

  // ---------- Facit genom uppräkning ----------
  function bokstavFor(varldar, galler, p1, p2, fraga) {
    const uppfyller = (pst) => varldar.filter((v) => pst.every((c) => galler[c.typ](c, v)));
    const entydig = (S) => S.length > 0 && new Set(S.map(fraga)).size === 1;
    const S1 = uppfyller(p1), S2 = uppfyller(p2), S12 = uppfyller([...p1, ...p2]);
    const e1 = entydig(S1), e2 = entydig(S2);
    const bokstav = e1 && e2 ? 'D' : e1 ? 'A' : e2 ? 'B' : entydig(S12) ? 'C' : 'E';
    return { bokstav, S1, S2, S12 };
  }

  const blanda = (rng, lista) => rng.shuffle(lista.slice());

  /** Ett påstående: 1–2 olika villkor. */
  function pastaende(rng, nytt) {
    const ut = [nytt()];
    // Ett "X väljs till Y" står ensamt – det gör andra villkor om X överflödiga.
    if (rng.chance(0.5) && ut[0].typ !== 'eq') {
      const c = nytt();
      if (c.typ === 'eq') return ut;
      const samma = (a, b) => a.typ === b.typ && a.r === b.r && new Set([a.p, a.q]).size === new Set([a.p, a.q, b.p, b.q]).size && (b.q === undefined || a.q !== undefined);
      if (!samma(ut[0], c) && !samma(c, ut[0])) ut.push(c);
    }
    return ut;
  }

  /** Ett slumpat villkor som är sant i den hemliga världen. */
  function villkor3(rng, hemlig, typer) {
    for (;;) {
      const typ = rng.pick(typer);
      const [p, q] = blanda(rng, [0, 1, 2]);
      const r = rng.int(0, 2);
      const c = { typ, p, q, r };
      if (GALLER3[typ](c, hemlig)) return c;
    }
  }
  function villkor5(rng, hemlig) {
    for (;;) {
      const typ = rng.pick(Object.keys(GALLER5));
      const [p, q] = blanda(rng, [0, 1, 2, 3, 4]);
      const c = { typ, p, q };
      if (GALLER5[typ](c, hemlig)) return c;
    }
  }

  /** Vilka svar på frågan som återstår i en mängd världar, som text. */
  const lista = (ord) => (ord.length === 1 ? ord[0] : `${ord.slice(0, -1).join(', ')} eller ${ord[ord.length - 1]}`);

  function losning(res, beskriv, p1Text, p2Text, bokstav, ordning) {
    const sortera = (svar) => svar.sort((a, b) => ordning.indexOf(a) - ordning.indexOf(b));
    const rad = (nr, S, txt) => {
      const svar = sortera([...new Set(S.map(beskriv))]);
      return `(${nr}) ${txt} Då kan svaret vara ${lista(svar)}. ${svar.length === 1 ? '<strong>Räcker.</strong>' : '<strong>Räcker inte ensamt.</strong>'}`;
    };
    const ut = [rad(1, res.S1, p1Text), rad(2, res.S2, p2Text)];
    if (bokstav === 'C' || bokstav === 'E') {
      const svar = sortera([...new Set(res.S12.map(beskriv))]);
      ut.push(`Tillsammans: svaret kan vara ${lista(svar)}. ${svar.length === 1 ? '<strong>Räcker.</strong>' : '<strong>Räcker inte.</strong>'}`);
    }
    ut.push(`Svar: ${bokstav} – ${HP.NOG_ALTERNATIV[BOKSTAVER.indexOf(bokstav)]}.`);
    return ut;
  }

  /** Nivå 3: poster eller lopp. */
  function tilldelning(rng) {
    const scenId = rng.pick(Object.keys(SCEN));
    const S = SCEN[scenId];
    const n = blanda(rng, NAMN).slice(0, 3);
    const varldar = permutationer();
    const typer = Object.keys(S.text);
    let mal = rng.pick(BOKSTAVER);
    for (let forsok = 0; ; forsok++) {
      if (forsok % 2000 === 1999) mal = rng.pick(BOKSTAVER);
      const hemlig = rng.pick(varldar);
      const omRoll = rng.chance(0.6);
      const mal2 = rng.int(0, 2); // rollen eller personen som frågan gäller
      // Inget villkor får ge svaret direkt ("X väljs till den sökta posten").
      const direkt = (c) => c.typ === 'eq' && (omRoll ? c.r === mal2 : c.p === mal2);
      const p1 = pastaende(rng, () => villkor3(rng, hemlig, typer));
      const p2 = pastaende(rng, () => villkor3(rng, hemlig, typer));
      if ([...p1, ...p2].some(direkt)) continue;
      const fraga = omRoll ? (v) => v.indexOf(mal2) : (v) => v[mal2];
      const res = bokstavFor(varldar, GALLER3, p1, p2, fraga);
      if (res.bokstav !== mal) continue;
      const txt = (pst) => pst.map((c) => S.text[c.typ](c, n, S.roller)).join(' ');
      const beskriv = omRoll ? (v) => n[v.indexOf(mal2)] : (v) => S.roller[v[mal2]];
      return {
        fraga: `${S.inledning(n)} ${omRoll ? S.fragaRoll(S.roller[mal2]) : S.fragaPerson(n[mal2])}`,
        pastaende1: txt(p1),
        pastaende2: txt(p2),
        ratt: res.bokstav,
        losning: losning(res, beskriv, txt(p1), txt(p2), res.bokstav, omRoll ? n : S.roller),
        params: { variant: 'tilldelning', scen: scenId, omRoll, mal: mal2, p1, p2 },
      };
    }
  }

  /** Nivå 4: tre av fem får medalj. */
  function medalj(rng) {
    let mal = rng.pick(BOKSTAVER);
    const n = blanda(rng, NAMN).slice(0, 5);
    const varldar = delmangder();
    for (let forsok = 0; ; forsok++) {
      if (forsok % 2000 === 1999) mal = rng.pick(BOKSTAVER);
      const hemlig = rng.pick(varldar);
      const vem = rng.int(0, 4);
      const p1 = pastaende(rng, () => villkor5(rng, hemlig));
      const p2 = pastaende(rng, () => villkor5(rng, hemlig));
      // Frågan får inte besvaras direkt av ett villkor om just den personen.
      if ([...p1, ...p2].some((c) => ((c.typ === 'fick' || c.typ === 'ingen' || c.typ === 'bada') && c.p === vem) || (c.typ === 'bada' && c.q === vem))) continue;
      const res = bokstavFor(varldar, GALLER5, p1, p2, (v) => v[vem]);
      if (res.bokstav !== mal) continue;
      const txt = (pst) => pst.map((c) => TEXT5[c.typ](c, n)).join(' ');
      return {
        fraga: `${n.join(', ').replace(/, ([^,]*)$/, ' och $1')} deltog i en tävling. Exakt tre av dem fick medalj. Fick ${n[vem]} medalj?`,
        pastaende1: txt(p1),
        pastaende2: txt(p2),
        ratt: res.bokstav,
        losning: losning(res, (v) => (v[vem] ? 'ja' : 'nej'), txt(p1), txt(p2), res.bokstav, ['ja', 'nej']),
        params: { variant: 'medalj', vem, p1, p2 },
      };
    }
  }

  HP.registerTemplate({
    id: 'nog-logik',
    delprov: 'NOG',
    omrade: 'logik',
    titel: 'Logik: vem, vilken, vilka',
    nivaer: [3, 4],
    version: 2,
    // Personer, poster och placeringar är odelbara – det står i texten för varje scenario.
    heltalAvSammanhang: ['en post var', 'Ingen kom på delad placering', 'Exakt tre av dem'],
    generate(rng, niva) {
      return niva === 3 ? tilldelning(rng) : medalj(rng);
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
