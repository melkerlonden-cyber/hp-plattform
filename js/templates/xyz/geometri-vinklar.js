/*
 * XYZ – Vinklar.
 * Nivå 1: triangelns vinkelsumma, sidovinklar.
 * Nivå 2: likbent triangel, regelbunden månghörning.
 * Nivå 3: vinklar uttryckta med x (sidovinklar och vertikalvinklar).
 */
(function (root) {
  'use strict';
  const HP = root.HP;
  const { fmt } = HP;
  const n = fmt.num;
  const lin = (p, q) => fmt.linear(p, 'x', q);

  function niva1(rng) {
    if (rng.chance(0.6)) {
      const a = rng.int(4, 20) * 5;
      const b = rng.int(4, (170 - a) / 5) * 5;
      const c = 180 - a - b;
      return {
        fraga: `I en triangel är två av vinklarna ${a}° och ${b}°. Hur stor är den tredje vinkeln?`,
        figur: { typ: 'triangel', vinklar: [a, b], vinkelEtiketter: { vanster: `${a}°`, hoger: `${b}°`, topp: '?' } },
        ratt: c,
        enhet: '°',
        min: 1,
        maxDecimaler: 0,
        distraktorer: [
          { varde: 360 - a - b, misstag: 'Vinkelsumman i en triangel är 180°, inte 360°.' },
          { varde: a + b, misstag: 'Det är summan av de två givna vinklarna.' },
          { varde: 90 - Math.abs(a - b), misstag: 'Den tredje vinkeln fås av 180° minus de två andra.' },
        ],
        losning: ['Vinkelsumman i en triangel är 180°.', `180° − ${a}° − ${b}° = ${c}°`],
        params: { typ: 'triangel', a, b },
      };
    }
    const u = rng.int(3, 33) * 5;
    return {
      fraga: `Två vinklar är sidovinklar (de ligger bredvid varandra längs en rät linje). Den ena vinkeln är ${u}°. Hur stor är den andra?`,
      figur: { typ: 'sidovinklar', hogerVarde: u, hoger: `${u}°`, vanster: '?' },
      ratt: 180 - u,
      enhet: '°',
      min: 1,
      maxDecimaler: 0,
      distraktorer: [
        { varde: 90 - u, misstag: 'Sidovinklar är tillsammans 180°, inte 90°.' },
        { varde: 360 - u, misstag: 'Sidovinklar är tillsammans 180°, inte 360°.' },
        { varde: u, misstag: 'Det är vertikalvinklar som är lika stora, inte sidovinklar.' },
      ],
      losning: ['Sidovinklar är tillsammans 180° (en rak vinkel).', `180° − ${u}° = ${180 - u}°`],
      params: { typ: 'sidovinkel', u },
    };
  }

  function niva2(rng) {
    const typ = rng.pick(['topp', 'bas', 'polygon']);
    if (typ === 'topp') {
      const t = rng.int(5, 40) * 4; // jämnt, så att basvinkeln blir ett heltal
      const b = (180 - t) / 2;
      return {
        fraga: `En likbent triangel har toppvinkeln ${t}°. Hur stor är var och en av basvinklarna?`,
        figur: { typ: 'triangel', vinklar: [b, b], lika: true, vinkelEtiketter: { vanster: '?', hoger: '?', topp: `${t}°` } },
        ratt: b,
        enhet: '°',
        min: 1,
        maxDecimaler: 0,
        distraktorer: [
          { varde: 180 - t, misstag: 'Det är de två basvinklarna tillsammans – dela med 2.' },
          { varde: t, misstag: 'I en likbent triangel är det basvinklarna som är lika stora, inte toppvinkeln och basvinklarna.' },
          { varde: 90 - t, misstag: 'Basvinklarna fås av (180° − toppvinkeln) / 2.' },
          { varde: t / 2, misstag: 'Basvinklarna fås av (180° − toppvinkeln) / 2.' },
        ],
        losning: ['I en likbent triangel är basvinklarna lika stora.', `Båda basvinklarna tillsammans: 180° − ${t}° = ${180 - t}°`, `En basvinkel: ${180 - t}° / 2 = ${b}°`],
        params: { typ, t },
      };
    }
    if (typ === 'bas') {
      const b = rng.int(10, 85);
      return {
        fraga: `En likbent triangel har basvinklarna ${b}°. Hur stor är toppvinkeln?`,
        figur: { typ: 'triangel', vinklar: [b, b], lika: true, vinkelEtiketter: { vanster: `${b}°`, hoger: `${b}°`, topp: '?' } },
        ratt: 180 - 2 * b,
        enhet: '°',
        min: 1,
        maxDecimaler: 0,
        distraktorer: [
          { varde: 180 - b, misstag: 'Det finns två basvinklar – båda ska dras bort från 180°.' },
          { varde: b, misstag: 'Toppvinkeln är inte lika stor som basvinklarna (om triangeln inte är liksidig).' },
          { varde: 90 - b, misstag: 'Vinkelsumman i en triangel är 180°.' },
        ],
        losning: ['Basvinklarna är lika stora, så båda är ' + b + '°.', `Toppvinkeln: 180° − 2 · ${b}° = ${180 - 2 * b}°`],
        params: { typ, b },
      };
    }
    const k = rng.pick([5, 6, 8, 9, 10, 12]);
    const namn = { 5: 'femhörning', 6: 'sexhörning', 8: 'åttahörning', 9: 'niohörning', 10: 'tiohörning', 12: 'tolvhörning' }[k];
    const v = ((k - 2) * 180) / k;
    return {
      fraga: `Hur stor är varje vinkel i en regelbunden ${namn}?`,
      figur: { typ: 'polygon', n: k, etikett: '?' },
      ratt: v,
      enhet: '°',
      maxDecimaler: 0,
      distraktorer: [
        { varde: 360 / k, misstag: 'Det är yttervinkeln (360° delat på antalet hörn), inte innervinkeln.' },
        { varde: (k - 2) * 180, misstag: 'Det är vinkelsumman – den ska delas på antalet vinklar.' },
        { varde: ((k - 1) * 180) / k, misstag: 'Vinkelsumman i en n-hörning är (n − 2) · 180°, inte (n − 1) · 180°.' },
      ],
      losning: [`Vinkelsumman i en ${k}-hörning är (${k} − 2) · 180° = ${(k - 2) * 180}°.`, `Alla ${k} vinklar är lika stora: ${(k - 2) * 180}° / ${k} = ${n(v)}°`],
      params: { typ, k },
    };
  }

  function niva3(rng) {
    if (rng.chance(0.5)) {
      let x, p, r, q, s, v1;
      do {
        x = rng.int(5, 30);
        p = rng.int(1, 5);
        r = rng.intExcept(1, 5, [p]);
        q = rng.int(-20, 40);
        v1 = p * x + q;
        s = 180 - v1 - r * x;
      } while (v1 < 15 || v1 > 165 || Math.abs(s) > 60);
      return {
        fraga: `Två sidovinklar är (${lin(p, q)})° och (${lin(r, s)})°. Vad är x?`,
        figur: { typ: 'sidovinklar', hogerVarde: v1, hoger: `(${lin(p, q)})°`, vanster: `(${lin(r, s)})°` },
        ratt: x,
        maxDecimaler: 0,
        min: 1,
        distraktorer: [
          { varde: (90 - q - s) / (p + r), misstag: 'Sidovinklar är tillsammans 180°, inte 90°.' },
          { varde: (360 - q - s) / (p + r), misstag: 'Sidovinklar är tillsammans 180°, inte 360°.' },
          { varde: (180 - q + s) / (p + r), misstag: 'Teckenfel när konstanterna flyttades.' },
          { varde: v1, misstag: 'Det är storleken på den ena vinkeln, inte x.' },
        ],
        losning: [
          `Sidovinklar är tillsammans 180°: (${lin(p, q)}) + (${lin(r, s)}) = 180`,
          `${lin(p + r, q + s)} = 180  ⇒  ${n(p + r)}x = ${n(180 - q - s)}  ⇒  x = ${x}`,
        ],
        params: { typ: 'sidovinklarX', p, q, r, s },
      };
    }
    let x, p, r, q, s, v;
    do {
      x = rng.int(5, 30);
      p = rng.int(1, 6);
      r = rng.intExcept(1, 6, [p]);
      q = rng.int(-20, 40);
      v = p * x + q;
      s = v - r * x;
    } while (v < 15 || v > 165 || Math.abs(s) > 80 || v === x || v === 180 - v);
    return {
      fraga: `Två vertikalvinklar är (${lin(p, q)})° och (${lin(r, s)})°. Hur stor är var och en av vinklarna?`,
      figur: { typ: 'vertikalvinklar', varde: v, hoger: `(${lin(p, q)})°`, vanster: `(${lin(r, s)})°` },
      ratt: v,
      enhet: '°',
      maxDecimaler: 0,
      min: 1,
      distraktorer: [
        { varde: x, misstag: `x = ${x}, men frågan gäller vinkelns storlek – sätt in x i uttrycket.` },
        { varde: 180 - v, misstag: 'Det är sidovinkeln. Vertikalvinklar är lika stora.' },
        { varde: p * ((180 - q - s) / (p + r)) + q, misstag: 'Vertikalvinklar är lika stora – de är inte tillsammans 180°.' },
      ],
      losning: [
        `Vertikalvinklar är lika stora: ${lin(p, q)} = ${lin(r, s)}`,
        `${lin(p - r, 0)} = ${n(s - q)}  ⇒  x = ${x}`,
        `Vinkeln: ${p} · ${x}${fmt.signed(q)} = ${v}°`,
      ],
      params: { typ: 'vertikalvinklar', p, q, r, s },
    };
  }

  HP.registerTemplate({
    id: 'xyz-geometri-vinklar',
    delprov: 'XYZ',
    omrade: 'geometri',
    titel: 'Vinklar',
    nivaer: [1, 2, 3],
    generate(rng, niva) {
      if (niva === 1) return niva1(rng);
      if (niva === 2) return niva2(rng);
      return niva3(rng);
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
