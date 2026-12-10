/*
 * KVA – Procent.
 * Nivå 1: p % av a mot q % av b (inkl. fällan p % av a = a % av p).
 * Nivå 2: bråk mot procent, och förändringsfaktorer i flera steg.
 * Nivå 3: p % av x mot x/k, där tecknet på x kan vara okänt.
 */
(function (root) {
  'use strict';
  const HP = root.HP;
  const { fmt } = HP;
  const n = fmt.num;
  const M = fmt.MINUS;
  const SWAP = { A: 'B', B: 'A', C: 'C', D: 'D' };
  const jmf = (a, b) => (Math.abs(a - b) < 1e-9 ? 'C' : a > b ? 'A' : 'B');

  function slutsats(r) {
    return { A: 'Svar: I är större.', B: 'Svar: II är större.', C: 'Svar: I är lika med II.', D: 'Svar: informationen är otillräcklig.' }[r];
  }

  function procentAv(rng) {
    let p, a, q, b;
    if (rng.chance(0.22)) {
      // Fällan: p % av a är lika med a % av p
      p = rng.pick([4, 5, 8, 15, 25, 35, 45, 75]);
      a = rng.pick([10, 20, 30, 40, 50, 60, 80, 90]);
      q = a;
      b = p;
    } else {
      p = rng.pick([10, 15, 20, 25, 30, 40, 50, 60, 75, 80]);
      q = rng.pick([10, 15, 20, 25, 30, 40, 50, 60, 75, 80]);
      a = rng.pick([40, 60, 80, 120, 150, 200, 240, 300, 400]);
      b = rng.pick([40, 60, 80, 120, 150, 200, 240, 300, 400]);
    }
    const I = (p * a) / 100, II = (q * b) / 100;
    const ratt = jmf(I, II);
    return {
      info: '',
      kvantitetI: `${p} % av ${a}`,
      kvantitetII: `${q} % av ${b}`,
      ratt,
      losning: [
        `I: ${fmt.num(p / 100)} · ${a} = ${n(I)}`,
        `II: ${fmt.num(q / 100)} · ${b} = ${n(II)}`,
        ratt === 'C' && p === b ? `Bra att känna till: p % av a är alltid lika med a % av p, eftersom p · a / 100 = a · p / 100. ${slutsats(ratt)}` : slutsats(ratt),
      ],
      snabbvag: {
        metod: 'forenkla',
        kvar: { I: p * a, II: q * b },
        steg: [
          `Förenkla båda sidor lika: dela båda med 100 och jämför ${p} · ${a} med ${q} · ${b}.`,
          `I: ${p} · ${a} = ${n(p * a)}, II: ${q} · ${b} = ${n(q * b)}.`,
          `Alltså ${{ A: 'är I större', B: 'är II större', C: 'är I lika med II' }[ratt]}.`,
        ],
      },
      params: { variant: 'procentAv', p, a, q, b },
    };
  }

  function brakProcent(rng) {
    let t, d;
    do {
      d = rng.pick([4, 5, 8, 20, 25, 40]);
      t = rng.int(1, d - 1);
    } while (HP.gcd(t, d) !== 1);
    const exakt = (100 * t) / d;
    const pct = rng.chance(0.22) ? exakt : exakt + rng.pick([-2.5, -1, -0.5, 0.5, 1, 2.5]);
    const swapped = rng.chance(0.5);
    const grund = jmf(exakt, pct);
    const bHtml = fmt.fracRaw(t, d);
    const pHtml = `${n(pct, 2)} %`;
    return {
      info: '',
      kvantitetI: swapped ? pHtml : bHtml,
      kvantitetII: swapped ? bHtml : pHtml,
      ratt: swapped ? SWAP[grund] : grund,
      losning: [
        `Skriv bråket i procent: ${bHtml} = ${t} / ${d} = ${n(t / d, 4)} = ${n(exakt, 2)} %`,
        `Jämför ${n(exakt, 2)} % med ${pHtml}.`,
        slutsats(swapped ? SWAP[grund] : grund),
      ],
      params: { variant: 'brakProcent', t, d, pct, swapped },
    };
  }

  function stegvis(rng) {
    const S = rng.pick([100, 200, 400, 500, 800, 1000, 1200]);
    const p = rng.pick([10, 20, 25, 50]);
    const typ = rng.pick(['uppNer', 'ordning', 'dubbel']);
    const q = rng.pick([10, 20, 25, 50]);
    const fk = (x) => n((100 + x) / 100);
    let info, I, II, grund, losning;
    if (typ === 'uppNer') {
      info = `Ett pris på ${S} kr höjs först med ${p} % och sänks sedan med ${p} %.`;
      I = 'Priset efter förändringarna';
      II = `${S} kr`;
      const slut = (S * (100 + p) * (100 - p)) / 10000;
      grund = jmf(slut, S);
      losning = [`Förändringsfaktor: ${fk(p)} · ${fk(-p)} = ${n(((100 + p) * (100 - p)) / 10000, 4)}`, `Priset blir ${S} · ${n(((100 + p) * (100 - p)) / 10000, 4)} = ${n(slut)} kr, alltså lägre än från början.`];
    } else if (typ === 'ordning') {
      info = `Vara A och vara B kostar båda ${S} kr. Priset på A höjs först med ${p} % och sänks sedan med ${q} %. Priset på B sänks först med ${q} % och höjs sedan med ${p} %.`;
      I = 'Vara A:s nya pris';
      II = 'Vara B:s nya pris';
      grund = 'C';
      losning = [`A: ${S} · ${fk(p)} · ${fk(-q)}`, `B: ${S} · ${fk(-q)} · ${fk(p)}`, 'Samma faktorer, bara i olika ordning – och multiplikation kan göras i vilken ordning som helst. Priserna blir lika.'];
    } else {
      info = `En vara kostar ${S} kr.`;
      I = `Priset efter två höjningar med ${p} % vardera`;
      II = `Priset efter en höjning med ${2 * p} %`;
      const a = (S * (100 + p) * (100 + p)) / 10000, b = (S * (100 + 2 * p)) / 100;
      grund = jmf(a, b);
      losning = [`I: ${S} · ${fk(p)} · ${fk(p)} = ${n(a)} kr`, `II: ${S} · ${fk(2 * p)} = ${n(b)} kr`, 'Den andra höjningen i I räknas på ett högre belopp, så I blir större.'];
    }
    const swapped = rng.chance(0.5);
    const ratt = swapped ? SWAP[grund] : grund;
    return {
      info,
      kvantitetI: swapped ? II : I,
      kvantitetII: swapped ? I : II,
      ratt,
      losning: [...losning, slutsats(ratt)],
      params: { variant: 'stegvis', typ, S, p, q, swapped },
    };
  }

  function medX(rng) {
    const k = rng.pick([2, 4, 5, 8, 10, 20, 25]);
    const exakt = 100 / k;
    const p = rng.chance(0.22) ? exakt : Math.max(1, exakt + rng.pick([-10, -5, -2, 2, 5, 10]));
    const tecken = rng.pick(['pos', 'neg', 'okand']);
    const info = { pos: 'x > 0', neg: `x < 0`, okand: '' }[tecken];
    let ratt;
    if (p === exakt) ratt = 'C';
    else if (tecken === 'okand') ratt = 'D';
    else ratt = (p > exakt) === (tecken === 'pos') ? 'A' : 'B';
    const losning = [
      `I: ${n(p)} % av x = ${n(p / 100, 3)}x`,
      `II: ${fmt.fracHtml('x', k)} = ${n(1 / k, 3)}x`,
    ];
    if (ratt === 'C') losning.push('Uttrycken är exakt lika för alla x.');
    else if (ratt === 'D') losning.push(`Om x > 0 är ${p > exakt ? 'I' : 'II'} större, om x < 0 är det tvärtom (och om x = 0 är de lika). Tecknet på x är inte känt.`);
    else if (tecken === 'pos') losning.push(`Eftersom x är positivt är det uttrycket med störst koefficient som är störst: ${n(p / 100, 3)}x ${p > exakt ? '>' : '<'} ${n(1 / k, 3)}x.`);
    else losning.push(`Eftersom x är negativt vänds jämförelsen: ${n(p / 100, 3)}x ${p > exakt ? '<' : '>'} ${n(1 / k, 3)}x (testa t.ex. x = ${M}100).`);
    losning.push(slutsats(ratt));
    return {
      info,
      kvantitetI: `${n(p)} % av x`,
      kvantitetII: fmt.fracHtml('x', k),
      ratt,
      losning,
      params: { variant: 'medX', p, k, tecken },
    };
  }

  HP.registerTemplate({
    id: 'kva-procent',
    delprov: 'KVA',
    omrade: 'procent',
    titel: 'Jämför procent',
    nivaer: [1, 2, 3],
    generate(rng, niva) {
      if (niva === 1) return procentAv(rng);
      if (niva === 2) return rng.chance(0.5) ? brakProcent(rng) : stegvis(rng);
      return medX(rng);
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
