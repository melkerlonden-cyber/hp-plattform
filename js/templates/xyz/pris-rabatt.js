/*
 * XYZ – Pris, rabatt och moms.
 * Nivå 1: jämförpris (kr/kg). Nivå 2: "köp k betala för k − 1" och dubbla rabatter.
 * Nivå 3: moms (25 %) – hur mycket moms ingår, pris utan moms.
 */
(function (root) {
  'use strict';
  const HP = root.HP;
  const { fmt } = HP;
  const n = fmt.num;

  function jamforpris(rng) {
    let g, kg, pris;
    do {
      g = rng.pick([200, 250, 400, 500, 750, 800, 1200, 1500]);
      kg = rng.int(4, 40) * 5;
      pris = (kg * g) / 1000;
    } while (!HP.engine.isNice(pris, 2));
    const vara = rng.pick(['kaffe', 'ost', 'godis', 'nötter']);
    return {
      fraga: `Ett paket ${vara} väger ${g} g och kostar ${n(pris)} kr. Vad är kilopriset?`,
      ratt: kg,
      enhet: ' kr/kg',
      distraktorer: [
        { varde: kg / 10, misstag: 'Det är priset per hekto (100 g), inte per kilo.' },
        { varde: (pris * g) / 1000, misstag: `Du ska dela med ${n(g / 1000)} kg, inte multiplicera.` },
        { varde: pris / g, misstag: 'Det är priset per gram.' },
      ],
      fyllnad: [kg + 10, kg - 10, kg * 2],
      losning: [`${g} g = ${n(g / 1000)} kg`, `Kilopris: ${n(pris)} / ${n(g / 1000)} = ${n(kg)} kr/kg`],
      params: { typ: 'jamforpris', g, pris },
    };
  }

  function rabatt(rng) {
    if (rng.chance(0.5)) {
      const k = rng.pick([2, 4, 5]);
      const ratt = 100 / k;
      return {
        fraga: `En butik har erbjudandet "köp ${k}, betala för ${k - 1}". Hur många procents rabatt motsvarar det på varje vara?`,
        ratt,
        enhet: ' %',
        min: 0,
        max: 100,
        distraktorer: [
          { varde: 100 / (k - 1), misstag: `Rabatten är 1 vara av ${k}, inte 1 av ${k - 1}.` },
          { varde: 100 - ratt, misstag: 'Det är andelen av priset man betalar.' },
          { varde: k * 10, misstag: 'Räkna andelen: en gratis vara av alla varor man får.' },
        ],
        losning: [`Man får ${k} varor men betalar för ${k - 1}. En vara av ${k} är gratis.`, `Rabatt: 1 / ${k} = ${n(ratt)} %`],
        params: { typ: 'kopK', k },
      };
    }
    let p, q, tot;
    do {
      p = rng.pick([10, 20, 25, 30, 40, 50]);
      q = rng.pick([10, 20, 25, 50]);
      tot = 100 - ((100 - p) * (100 - q)) / 100;
    } while (!HP.engine.isNice(tot, 1));
    return {
      fraga: `En jacka säljs med ${p} % rabatt. I kassan får man dessutom ${q} % rabatt på det nedsatta priset. Hur många procent lägre än ordinarie pris blir priset totalt?`,
      ratt: tot,
      enhet: ' %',
      maxDecimaler: 1,
      min: 0,
      max: 100,
      distraktorer: [
        { varde: p + q, misstag: 'Den andra rabatten räknas på det nedsatta priset – rabatterna kan inte adderas.' },
        { varde: ((100 - p) * (100 - q)) / 100, misstag: 'Det är hur många procent av ordinarie pris man betalar.' },
        { varde: (p * q) / 100, misstag: 'Räkna med förändringsfaktorerna.' },
      ],
      losning: [
        `Förändringsfaktorer: ${n((100 - p) / 100)} och ${n((100 - q) / 100)}.`,
        `${n((100 - p) / 100)} · ${n((100 - q) / 100)} = ${n(((100 - p) * (100 - q)) / 10000, 4)}, alltså betalar man ${n(((100 - p) * (100 - q)) / 100)} %.`,
        `Total rabatt: 100 % − ${n(((100 - p) * (100 - q)) / 100)} % = ${n(tot)} %`,
      ],
      params: { typ: 'dubbel', p, q },
    };
  }

  function moms(rng) {
    const P = rng.pick([125, 250, 375, 500, 625, 750, 1000, 1250, 1500, 2000]);
    if (rng.chance(0.5)) {
      return {
        fraga: `En vara kostar ${n(P)} kr inklusive 25 % moms. Hur mycket moms ingår i priset?`,
        ratt: P / 5,
        enhet: ' kr',
        distraktorer: [
          { varde: P / 4, misstag: 'Momsen är 25 % av priset utan moms, inte av priset med moms.' },
          { varde: (P * 3) / 4, misstag: `Det är inte priset utan moms – det är 100 / 125 = ${n(100 / 125)} av priset.` },
          { varde: P / 1.25, misstag: 'Det är priset utan moms.' },
        ],
        losning: [`Priset med moms är 125 % av priset utan moms: ${n(P)} / 1,25 = ${n(P / 1.25)} kr utan moms.`, `Moms: ${n(P)} − ${n(P / 1.25)} = ${n(P / 5)} kr. Momsen är alltså 25 / 125 = ${n(25 / 125)} av priset med moms.`],
        params: { typ: 'momsBelopp', P },
      };
    }
    return {
      fraga: `En vara kostar ${n(P)} kr inklusive 25 % moms. Vad kostar varan utan moms?`,
      ratt: P / 1.25,
      enhet: ' kr',
      distraktorer: [
        { varde: P * 0.75, misstag: 'Momsen är 25 % av priset utan moms – man kan inte dra bort 25 % av priset med moms.' },
        { varde: P - 25, misstag: '25 % är inte 25 kr.' },
        { varde: P / 5, misstag: 'Det är momsbeloppet.' },
      ],
      losning: [`Priset med moms = 1,25 · priset utan moms.`, `Utan moms: ${n(P)} / 1,25 = ${n(P / 1.25)} kr`],
      params: { typ: 'utanMoms', P },
    };
  }

  HP.registerTemplate({
    id: 'xyz-pris-rabatt',
    delprov: 'XYZ',
    omrade: 'pris',
    titel: 'Pris, rabatt och moms',
    nivaer: [1, 2, 3],
    generate(rng, niva) {
      if (niva === 1) return jamforpris(rng);
      if (niva === 2) return rabatt(rng);
      return moms(rng);
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
