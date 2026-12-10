/*
 * XYZ – Medelvärde och median.
 * Nivå 1: medelvärde eller median av en lista.
 * Nivå 2: saknat värde när medelvärdet är känt.
 * Nivå 3: sammanvägt medelvärde för två grupper.
 */
(function (root) {
  'use strict';
  const HP = root.HP;
  const { fmt } = HP;
  const n = fmt.num;
  const lista = (xs) => xs.slice(0, -1).join(', ') + ' och ' + xs[xs.length - 1];
  const sum = (xs) => xs.reduce((a, b) => a + b, 0);

  function median(xs) {
    const s = xs.slice().sort((a, b) => a - b);
    const m = Math.floor(s.length / 2);
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  }

  /** Balansmetoden: gissa ett av talen och räkna med avvikelserna från det. */
  function balans(xs, g) {
    const avv = xs.map((x) => x - g);
    const summa = sum(avv);
    const tillagg = summa / xs.length;
    return {
      metod: 'balans',
      gissning: g,
      avvikelser: avv,
      summa,
      svar: g + tillagg,
      steg: [
        `Gissa ${g} och räkna bara avvikelserna: ${avv.map(HP.medTecken).join(', ')}.`,
        `Summan av avvikelserna är ${HP.medTecken(summa)}, delat på ${xs.length} tal: ${HP.medTecken(tillagg)}.`,
        `Medelvärdet: ${g}${fmt.signed(tillagg)} = ${n(g + tillagg)}`,
      ],
    };
  }

  /**
   * Överslag: det sammanvägda medelvärdet ligger mellan gruppernas medelvärden och
   * närmare den större gruppens. Visas bara om det utesluter alla fel alternativ.
   */
  function overslag(built, n1, m1, n2, m2) {
    const B = HP.engine.BOKSTAVER;
    const lo = Math.min(m1, m2), hi = Math.max(m1, m2), mitt = (m1 + m2) / 2;
    const [nStor, mStor, nLiten] = n1 > n2 ? [n1, m1, n2] : [n2, m2, n1];
    const ovanfor = mStor > mitt;
    const skal = [];
    let kvar = null;
    built.alternativ.forEach((a, i) => {
      if (!(a.num > lo && a.num < hi)) skal.push(`${B[i]} (${n(a.num)}) ligger inte mellan ${lo} och ${hi}`);
      else if (ovanfor ? !(a.num > mitt) : !(a.num < mitt)) skal.push(`${B[i]} (${n(a.num)}) ligger inte närmare ${mStor} än mittpunkten ${n(mitt)}`);
      else if (kvar === null) kvar = i;
      else kvar = -1;
    });
    if (kvar !== built.rattIndex) return null; // uteslutningen räcker inte – visa ingen snabbväg
    return {
      metod: 'overslag',
      kvar: B[kvar],
      uteslutna: skal.map((x) => x[0]),
      steg: [
        `Överslag: svaret ligger mellan ${lo} och ${hi}, närmare ${mStor} eftersom den gruppen är större (${nStor} mot ${nLiten}).`,
        `Uteslut: ${skal.join('; ')}.`,
        `Bara ${B[kvar]} är kvar.`,
      ],
    };
  }

  function niva1(rng) {
    const antal = rng.pick([4, 5, 6]);
    let xs;
    do {
      xs = Array.from({ length: antal }, () => rng.int(1, 30));
    } while (sum(xs) % antal !== 0 || new Set(xs).size < antal - 1);
    const S = sum(xs);
    const sorterad = xs.slice().sort((a, b) => a - b);
    if (rng.chance(0.6)) {
      const m = S / antal;
      return {
        fraga: `Vad är medelvärdet av talen ${lista(xs)}?`,
        ratt: m,
        distraktorer: [
          { varde: median(xs), misstag: 'Det är medianen (mittvärdet), inte medelvärdet.' },
          { varde: S / (antal - 1), misstag: `Du delade med fel antal – det är ${antal} tal.` },
          { varde: (sorterad[0] + sorterad[antal - 1]) / 2, misstag: 'Medelvärdet av största och minsta talet är inte medelvärdet av alla tal.' },
        ],
        losning: [`Summan: ${xs.join(' + ')} = ${S}`, `Medelvärdet: ${S} / ${antal} = ${n(m)}`],
        snabbvag: balans(xs, sorterad[Math.floor(antal / 2)]),
        params: { typ: 'medel', xs },
      };
    }
    const med = median(xs);
    const osorteradMitt = antal % 2 ? xs[(antal - 1) / 2] : (xs[antal / 2 - 1] + xs[antal / 2]) / 2;
    return {
      fraga: `Vad är medianen av talen ${lista(xs)}?`,
      ratt: med,
      maxDecimaler: 1,
      distraktorer: [
        { varde: osorteradMitt, misstag: 'Talen måste sorteras i storleksordning innan du tar mittvärdet.' },
        { varde: S / antal, misstag: 'Det är medelvärdet, inte medianen.' },
        { varde: antal % 2 ? sorterad[(antal - 1) / 2 + 1] : sorterad[antal / 2], misstag: antal % 2 ? 'Du tog fel tal – medianen är det mittersta.' : 'Med ett jämnt antal tal är medianen medelvärdet av de två mittersta.' },
      ],
      losning: [
        `Sortera: ${sorterad.join(', ')}`,
        antal % 2
          ? `Det mittersta talet är ${med}.`
          : `Två mittersta tal: ${sorterad[antal / 2 - 1]} och ${sorterad[antal / 2]}. Medianen = (${sorterad[antal / 2 - 1]} + ${sorterad[antal / 2]}) / 2 = ${n(med)}`,
      ],
      params: { typ: 'median', xs },
    };
  }

  function niva2(rng) {
    const antal = rng.pick([4, 5, 6]);
    const M = rng.int(6, 25);
    let givna, sista;
    do {
      givna = Array.from({ length: antal - 1 }, () => M + rng.int(-6, 6));
      sista = antal * M - sum(givna);
    } while (sista < 1 || givna.includes(sista));
    return {
      fraga: `Medelvärdet av ${antal} tal är ${M}. ${antal - 1} av talen är ${lista(givna)}. Vilket är det ${antal === 4 ? 'fjärde' : antal === 5 ? 'femte' : 'sjätte'} talet?`,
      ratt: sista,
      min: 0,
      distraktorer: [
        { varde: M, misstag: 'Det saknade talet behöver inte vara lika med medelvärdet.' },
        { varde: (antal - 1) * M - sum(givna), misstag: `Summan av alla tal är ${antal} · ${M}, inte ${antal - 1} · ${M}.` },
        { varde: sum(givna) / (antal - 1), misstag: 'Det är medelvärdet av de givna talen.' },
      ],
      snabbvag: (() => {
        const avv = givna.map((x) => x - M);
        const summa = sum(avv);
        return {
          metod: 'balans',
          gissning: M,
          avvikelser: avv,
          summa,
          svar: M - summa,
          steg: [
            `Jämför de givna talen med medelvärdet ${M}: ${avv.map(HP.medTecken).join(', ')}.`,
            `Alla avvikelser ska ta ut varandra. Nu är summan ${HP.medTecken(summa)}, så det saknade talet ska avvika ${HP.medTecken(-summa)}.`,
            `Det saknade talet: ${M}${fmt.signed(-summa)} = ${n(M - summa)}`,
          ],
        };
      })(),
      losning: [
        `Summan av alla ${antal} tal = ${antal} · ${M} = ${antal * M}`,
        `Summan av de givna: ${givna.join(' + ')} = ${sum(givna)}`,
        `Det saknade talet: ${antal * M} − ${sum(givna)} = ${sista}`,
      ],
      params: { typ: 'saknat', M, antal, givna },
    };
  }

  function niva3(rng) {
    let n1, n2, m1, m2, tot;
    do {
      n1 = rng.int(4, 30);
      n2 = rng.intExcept(4, 30, [n1]);
      m1 = rng.int(8, 30);
      m2 = rng.intExcept(8, 30, [m1]);
      tot = (n1 * m1 + n2 * m2) / (n1 + n2);
    } while (!Number.isInteger(tot * 10) || tot === (m1 + m2) / 2);
    const sak = rng.pick([
      ['klass A', 'klass B', 'elever', 'poäng', 'medelpoängen'],
      ['lag 1', 'lag 2', 'spelare', 'år', 'medelåldern'],
      ['grupp A', 'grupp B', 'deltagare', 'minuter', 'medeltiden'],
    ]);
    const enhet = sak[3] === 'år' ? ' år' : sak[3] === 'minuter' ? ' minuter' : ' poäng';
    return {
      fraga: `I ${sak[0]} finns ${n1} ${sak[2]} och ${sak[4]} är ${m1}${enhet}. I ${sak[1]} finns ${n2} ${sak[2]} och ${sak[4]} är ${m2}${enhet}. Vad är ${sak[4]} för alla ${n1 + n2} ${sak[2]} tillsammans?`,
      ratt: tot,
      enhet,
      maxDecimaler: 1,
      distraktorer: [
        { varde: (m1 + m2) / 2, misstag: 'Grupperna är olika stora – medelvärdena måste vägas efter antalet.' },
        { varde: (n1 * m2 + n2 * m1) / (n1 + n2), misstag: 'Du kopplade ihop antalet i den ena gruppen med medelvärdet i den andra.' },
      ],
      fyllnad: [Math.round(tot) !== tot ? Math.round(tot) : tot + 2, tot + 1, tot - 1],
      snabbvag: (built) => overslag(built, n1, m1, n2, m2),
      losning: [
        `Totalsumma: ${n1} · ${m1} + ${n2} · ${m2} = ${n1 * m1} + ${n2 * m2} = ${n1 * m1 + n2 * m2}`,
        `Medelvärde: ${n1 * m1 + n2 * m2} / ${n1 + n2} = ${n(tot)}`,
      ],
      params: { typ: 'grupper', n1, n2, m1, m2 },
    };
  }

  HP.registerTemplate({
    id: 'xyz-medelvarde',
    delprov: 'XYZ',
    omrade: 'statistik',
    titel: 'Medelvärde och median',
    nivaer: [1, 2, 3],
    generate(rng, niva) {
      if (niva === 1) return niva1(rng);
      if (niva === 2) return niva2(rng);
      return niva3(rng);
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
