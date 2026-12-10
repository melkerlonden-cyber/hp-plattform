/*
 * Provgenerator. Skapar ett provpass med ett givet antal uppgifter per delprov,
 * ordnade som på HP (XYZ, KVA, NOG, DTK) och från lättare till svårare inom
 * varje delprov. Samma seed ger samma prov, så ett prov kan sparas som en lista
 * med referenser (mall, nivå, seed) och återskapas exakt.
 */
(function (root) {
  'use strict';
  const HP = (root.HP = root.HP || {});

  // HP:s ordning: kvantitativa delprov, sedan verbala.
  const ORDNING = ['XYZ', 'KVA', 'NOG', 'DTK', 'ORD', 'LÄS', 'MEK', 'ELF'];
  const HP_UPPGIFTER = 40; // ett kvantitativt provpass på HP
  const HP_MINUTER = 55;

  HP.PROVPASS = {
    kvant: {
      id: 'kvant',
      del: 'kvant',
      namn: 'Kvantitativt provpass',
      beskrivning: 'Som på högskoleprovet: 12 XYZ, 10 KVA, 6 NOG och 12 DTK på 55 minuter.',
      delar: { XYZ: 12, KVA: 10, NOG: 6, DTK: 12 },
      minuter: 55,
    },
    'xyz-kva': {
      id: 'xyz-kva',
      del: 'kvant',
      namn: 'XYZ + KVA',
      beskrivning: 'De två första delarna av ett kvantitativt pass: 12 XYZ och 10 KVA.',
      delar: { XYZ: 12, KVA: 10 },
      minuter: 30,
    },
    verbal: {
      id: 'verbal',
      del: 'verbal',
      namn: 'Verbalt provpass',
      beskrivning: 'Som på högskoleprovet: 10 ORD, 10 LÄS, 10 MEK och 10 ELF på 55 minuter.',
      delar: { ORD: 10, 'LÄS': 10, MEK: 10, ELF: 10 },
      minuter: 55,
    },
    helt: {
      id: 'helt',
      del: 'helt',
      namn: 'Helt prov',
      beskrivning: 'Ett kvantitativt och ett verbalt provpass, 55 minuter vardera, med en valfri paus emellan – som på högskoleprovet.',
      delar: { XYZ: 12, KVA: 10, NOG: 6, DTK: 12, ORD: 10, 'LÄS': 10, MEK: 10, ELF: 10 },
      minuter: 110,
      // Passen har var sin tid. Tid som blir över i ett pass förs inte över till nästa.
      sektioner: [
        { namn: 'Kvantitativ del', del: 'kvant', minuter: 55 },
        { namn: 'Verbal del', del: 'verbal', minuter: 55 },
      ],
    },
  };

  /** Delprov i passet som saknar mallar. */
  function saknade(delar) {
    return ORDNING.filter((d) => (delar[d] || 0) > 0 && !HP.templates.some((t) => t.delprov === d));
  }

  /** Tid i samma takt som HP (55 min på 40 uppgifter), avrundat. */
  function standardTid(delar) {
    const antal = Object.values(delar).reduce((a, b) => a + (b || 0), 0);
    return Math.max(1, Math.round((HP_MINUTER * antal) / HP_UPPGIFTER));
  }

  /**
   * Önskad nivå för varje uppgift i ett delprov: stigande, ungefär lika många
   * på varje nivå som delprovet har mallar för.
   */
  function nivaPlan(antal, nivaer) {
    return Array.from({ length: antal }, (_, i) => nivaer[Math.floor((nivaer.length * i) / antal)]);
  }

  const textNyckel = (t) => [t.fraga, t.info, t.kvantitetI, t.kvantitetII, t.pastaende1, t.pastaende2, t.diagram, t.lasText].join('|');

  /**
   * Skapar ett prov.
   * @returns {{ pass, seed, uppgifter: {mall, niva, seed, delprov, omrade}[], tasks: object[] }}
   */
  function skapa(pass, seed = HP.randomSeed()) {
    const saknas = saknade(pass.delar);
    if (saknas.length) throw new Error(`Det finns inga uppgifter för ${saknas.join(', ')} ännu.`);
    const rng = HP.createRng(seed);
    const uppgifter = [];
    const tasks = [];
    const texter = new Set();

    for (const delprov of ORDNING) {
      const antal = pass.delar[delprov] || 0;
      if (!antal) continue;
      if (delprov === 'DTK') {
        skapaDTK(rng, antal, uppgifter, tasks, texter);
        continue;
      }
      if (delprov === 'LÄS' || delprov === 'ELF') {
        skapaText(rng, antal, uppgifter, tasks, texter, delprov === 'LÄS' ? HP.lasbank : HP.elfbank);
        continue;
      }
      const mallar = rng.shuffle(HP.templates.filter((t) => t.delprov === delprov));
      const nivaer = [...new Set(mallar.flatMap((t) => t.nivaer))].sort();
      const plan = nivaPlan(antal, nivaer);
      let anvanda = new Set();
      const perOmrade = {};
      const valda = [];

      for (const mal of plan) {
        if (anvanda.size === mallar.length) anvanda = new Set(); // fler uppgifter än mallar
        const kandidater = mallar.filter((t) => !anvanda.has(t.id));
        // Närmast önskad nivå först, sedan område som förekommit minst.
        const avstand = (t) => Math.min(...t.nivaer.map((n) => Math.abs(n - mal)));
        kandidater.sort((a, b) => avstand(a) - avstand(b) || (perOmrade[a.omrade] || 0) - (perOmrade[b.omrade] || 0));
        const t = kandidater[0];
        const niva = t.nivaer.reduce((bast, n) => (Math.abs(n - mal) < Math.abs(bast - mal) ? n : bast));
        anvanda.add(t.id);
        perOmrade[t.omrade] = (perOmrade[t.omrade] || 0) + 1;
        valda.push({ t, niva });
      }

      // Från lättare till svårare (stabil sortering behåller blandningen av områden).
      valda.sort((a, b) => a.niva - b.niva);

      for (const { t, niva } of valda) {
        let task, s;
        for (let forsok = 0; forsok < 50; forsok++) {
          s = rng.int(0, 4294967295);
          task = HP.generateTask(t, { niva, seed: s });
          if (!texter.has(textNyckel(task))) break;
        }
        texter.add(textNyckel(task));
        uppgifter.push({ mall: t.id, niva, seed: s, v: task.version, delprov, omrade: t.omrade });
        tasks.push(task);
      }
    }
    return { pass, seed, uppgifter, tasks };
  }

  /**
   * LÄS och ELF: alla frågor till en text kommer i följd (som på HP). Texterna
   * väljs omväxlande från de olika svårighetsnivåerna och ordnas från lätt till
   * svår. Räcker inte den sista textens frågor jämnt tas de första av dem. En
   * text med flera frågor får aldrig bara en (korta ELF-texter har bara en fråga).
   */
  function skapaText(rng, antal, uppgifter, tasks, texter, bank) {
    const perNiva = [1, 2, 3].map((n) => rng.shuffle(bank.texter.filter((t) => t.svarighet === n)));
    const pool = [];
    for (let i = 0; pool.length < bank.texter.length; i++) for (const lista of perNiva) if (lista[i]) pool.push(lista[i]);
    const valda = [];
    let kvar = antal;
    for (const t of pool) {
      if (kvar <= 0) break;
      if (valda.some((x) => x.t === t)) continue;
      // En kort text med en enda fråga passar precis när en fråga återstår.
      if (kvar === 1) {
        const kort = pool.find((x) => x.fragor.length === 1 && !valda.some((y) => y.t === x));
        if (kort) {
          valda.push({ t: kort, fragor: kort.fragor.slice() });
          kvar = 0;
          break;
        }
      }
      // Ingen text med flera frågor ska få bara en: ta då en fråga från en tidigare text med fler än två.
      if (kvar === 1 && valda.length) {
        const v = valda.find((x) => x.fragor.length > 2);
        if (v) {
          v.fragor = v.fragor.slice(0, -1);
          kvar = 2;
        } else {
          // Alla valda texter har två frågor: byt den sista mot en text med fler.
          const sista = valda[valda.length - 1];
          const ers = pool.find((x) => !valda.some((y) => y.t === x) && x.fragor.length > sista.fragor.length);
          if (ers) {
            valda[valda.length - 1] = { t: ers, fragor: ers.fragor.slice(0, sista.fragor.length + 1) };
            kvar = 0;
            break;
          }
        }
      }
      valda.push({ t, fragor: t.fragor.slice(0, kvar) });
      kvar -= Math.min(kvar, t.fragor.length);
    }
    if (kvar > 0) throw new Error(`Textbanken har bara ${antal - kvar} ${bank.delprov}-frågor.`);
    valda.sort((a, b) => a.t.svarighet - b.t.svarighet);
    for (const { t, fragor } of valda) {
      for (const q of fragor) {
        const s = rng.int(0, 4294967295);
        const mall = HP.textMall(bank, q);
        const task = HP.generateTask(mall, { niva: t.svarighet, seed: s, fraga: q.id });
        texter.add(textNyckel(task));
        uppgifter.push({ mall: mall.id, niva: t.svarighet, seed: s, v: task.version, fraga: q.id, grupp: `${bank.prefix}:${t.id}`, delprov: bank.delprov, omrade: mall.omrade });
        tasks.push(task);
      }
    }
  }

  /**
   * DTK: uppgifterna kommer i grupper (som på HP) där flera frågor delar samma
   * diagram – samma mall och seed, olika fråga. Grupperna har olika mallar och
   * ordnas från lätt till svår; inom en grupp går frågorna från lätt till svår.
   */
  function skapaDTK(rng, antal, uppgifter, tasks, texter) {
    const GRUPPSTORLEK = 3;
    const antalGrupper = Math.ceil(antal / GRUPPSTORLEK);
    const storlekar = Array.from({ length: antalGrupper }, (_, i) => Math.floor(antal / antalGrupper) + (i < antal % antalGrupper ? 1 : 0));
    const mallar = rng.shuffle(HP.templates.filter((t) => t.delprov === 'DTK'));
    const perOmrade = {};
    let anvanda = new Set();
    const grupper = storlekar.map((storlek) => {
      if (anvanda.size === mallar.length) anvanda = new Set();
      const kandidater = mallar.filter((t) => !anvanda.has(t.id)).sort((a, b) => (perOmrade[a.omrade] || 0) - (perOmrade[b.omrade] || 0));
      const t = kandidater[0];
      anvanda.add(t.id);
      perOmrade[t.omrade] = (perOmrade[t.omrade] || 0) + 1;
      // Välj frågor (olika om möjligt), sorterade på nivå.
      let index = rng.shuffle(t.fragor.map((_, i) => i));
      while (index.length < storlek) index = index.concat(rng.shuffle(t.fragor.map((_, i) => i)));
      index = index.slice(0, storlek).sort((a, b) => t.fragor[a] - t.fragor[b] || a - b);
      const medel = index.reduce((s, i) => s + t.fragor[i], 0) / storlek;
      return { t, index, medel, min: Math.min(...index.map((i) => t.fragor[i])) };
    });
    grupper.sort((a, b) => a.min - b.min || a.medel - b.medel);

    for (const g of grupper) {
      let s, gruppTasks;
      for (let forsok = 0; forsok < 50; forsok++) {
        s = rng.int(0, 4294967295);
        gruppTasks = g.index.map((fraga) => HP.generateTask(g.t, { niva: g.t.fragor[fraga], seed: s, fraga }));
        const nycklar = gruppTasks.map(textNyckel);
        if (new Set(nycklar).size === nycklar.length && !nycklar.some((k) => texter.has(k))) break;
      }
      gruppTasks.forEach((task, j) => {
        texter.add(textNyckel(task));
        uppgifter.push({ mall: g.t.id, niva: g.t.fragor[g.index[j]], seed: s, v: task.version, fraga: g.index[j], grupp: `${g.t.id}:${s}`, delprov: 'DTK', omrade: g.t.omrade });
        tasks.push(task);
      });
    }
  }

  /** Återskapar en uppgift från en sparad referens. */
  function bygg(ref) {
    const t = HP.getTemplate(ref.mall);
    if (!t) throw new Error(`Mallen ${ref.mall} finns inte längre`);
    // Referenser från före mallversionerna saknar v och är version 1.
    return HP.generateTask(t, { niva: ref.niva, seed: ref.seed, fraga: ref.fraga, version: ref.v ?? 1 });
  }

  /**
   * Passets tidsavsnitt som indexintervall i uppgiftslistan: [{ namn, fran, till, minuter }].
   * Pass utan sektioner har ett enda avsnitt. Uppgifterna ligger i ORDNING, så kvantdelen
   * kommer före den verbala och varje avsnitt är sammanhängande.
   */
  function sektioner(pass, refs) {
    if (!pass.sektioner) return [{ namn: pass.namn, fran: 0, till: refs.length, minuter: pass.minuter }];
    const ut = [];
    for (const s of pass.sektioner) {
      const idx = refs.map((r, i) => (HP.delFor(r.delprov) === s.del ? i : -1)).filter((i) => i >= 0);
      if (idx.length) ut.push({ namn: s.namn, fran: idx[0], till: idx[idx.length - 1] + 1, minuter: s.minuter });
    }
    return ut;
  }

  HP.exam = { ORDNING, sektioner, saknade, standardTid, nivaPlan, skapa, bygg, textNyckel, tillganglig: (pass) => saknade(pass.delar).length === 0 };
})(typeof globalThis !== 'undefined' ? globalThis : this);
