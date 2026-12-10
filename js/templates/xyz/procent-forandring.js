/*
 * XYZ – Procentuell förändring.
 * Nivå 1: en höjning/sänkning. Nivå 2: två förändringar i rad.
 * Nivå 3: räkna baklänges till ursprungspriset.
 */
(function (root) {
  'use strict';
  const HP = root.HP;
  const { fmt } = HP;
  const kr = (x) => `${fmt.num(x)} kr`;
  const faktor = (p) => fmt.num((100 + p) / 100);

  function enkel(rng) {
    const start = rng.pick([80, 120, 150, 200, 240, 300, 400, 450, 500, 600, 800, 1200, 1500, 2000]);
    const p = rng.pick([10, 20, 25, 30, 40, 50]);
    const s = rng.sign(); // +1 = höjning, −1 = sänkning
    const upp = s > 0;
    const ratt = (start * (100 + s * p)) / 100;
    return {
      fraga: `En vara kostar ${kr(start)}. Priset ${upp ? 'höjs' : 'sänks'} med ${p} %. Vad kostar varan efter ${upp ? 'höjningen' : 'sänkningen'}?`,
      ratt,
      enhet: ' kr',
      min: 0,
      distraktorer: [
        { varde: (start * p) / 100, misstag: `Det är bara själva ${upp ? 'höjningen' : 'sänkningen'}, inte det nya priset.` },
        {
          varde: (start * (100 - s * p)) / 100,
          misstag: upp ? 'Du räknade med en sänkning i stället för en höjning.' : 'Du räknade med en höjning i stället för en sänkning.',
        },
        { varde: start + s * p, misstag: `Du ${upp ? 'lade till' : 'drog bort'} ${p} kronor i stället för ${p} procent.` },
      ],
      losning: [
        `${upp ? 'En höjning' : 'En sänkning'} med ${p} % betyder att det nya priset är ${100 + s * p} % av det gamla. Förändringsfaktorn är alltså ${faktor(s * p)}.`,
        `${fmt.num(start)} · ${faktor(s * p)} = ${fmt.num(ratt)}`,
        `Svar: ${kr(ratt)}`,
      ],
      params: { typ: 'enkel', start, p: s * p },
    };
  }

  function tvaSteg(rng) {
    const start = rng.int(1, 20) * 100;
    const p1 = rng.pick([10, 20, 25, 50]);
    const p2 = rng.chance(0.4) ? p1 : rng.pick([10, 20, 25, 50]);
    const s1 = rng.sign();
    const s2 = -s1; // en höjning och en sänkning, i någon ordning
    const a = s1 * p1;
    const b = s2 * p2;
    const ratt = (start * (100 + a) * (100 + b)) / 10000;
    const verb = (x) => (x > 0 ? 'höjs' : 'sänks');
    return {
      fraga: `Ett pris på ${kr(start)} ${verb(a)} först med ${Math.abs(a)} %. Sedan ${verb(b)} det nya priset med ${Math.abs(b)} %. Vad blir slutpriset?`,
      ratt,
      enhet: ' kr',
      min: 0,
      distraktorer: [
        { varde: (start * (100 + a + b)) / 100, misstag: 'Procentsatser kan inte bara adderas – den andra förändringen räknas på det nya priset.' },
        { varde: start, misstag: 'En höjning och en sänkning med samma procent tar inte ut varandra.' },
        { varde: (start * (100 + a)) / 100, misstag: 'Du glömde den andra förändringen.' },
      ],
      losning: [
        `Varje förändring ger en förändringsfaktor: ${faktor(a)} och ${faktor(b)}.`,
        `Faktorerna multipliceras: ${fmt.num(start)} · ${faktor(a)} · ${faktor(b)} = ${fmt.num(ratt)}`,
        `Svar: ${kr(ratt)}`,
      ],
      params: { typ: 'tvaSteg', start, a, b },
    };
  }

  function baklanges(rng) {
    const orig = rng.int(5, 50) * 20;
    const p = rng.pick([10, 20, 25, 50]);
    const s = rng.sign();
    const upp = s > 0;
    const nytt = (orig * (100 + s * p)) / 100;
    return {
      fraga: `Efter en ${upp ? 'höjning' : 'sänkning'} med ${p} % kostar en vara ${kr(nytt)}. Vad kostade varan före ${upp ? 'höjningen' : 'sänkningen'}?`,
      ratt: orig,
      enhet: ' kr',
      min: 0,
      distraktorer: [
        { varde: (nytt * (100 - s * p)) / 100, misstag: `Procenten ska räknas på det gamla priset, inte på ${kr(nytt)}.` },
        { varde: nytt - s * p, misstag: `Du ${upp ? 'drog bort' : 'lade till'} ${p} kronor i stället för att räkna med procent.` },
        { varde: (nytt * (100 + s * p)) / 100, misstag: 'Du räknade framåt i stället för baklänges.' },
      ],
      losning: [
        `Kalla det gamla priset x. ${upp ? 'Höjningen' : 'Sänkningen'} ger x · ${faktor(s * p)} = ${fmt.num(nytt)}.`,
        `x = ${fmt.num(nytt)} / ${faktor(s * p)} = ${fmt.num(orig)}`,
        `Kontroll: ${fmt.num(orig)} · ${faktor(s * p)} = ${fmt.num(nytt)}. Svar: ${kr(orig)}`,
      ],
      snabbvag: (built) =>
        HP.snabbBakvant(
          built,
          `Räkna framåt från svarsalternativen: vilket pris blir ${kr(nytt)} efter ${upp ? 'höjningen' : 'sänkningen'}?`,
          (x) => {
            const vl = (x * (100 + s * p)) / 100;
            if (!HP.engine.isNice(vl, 2)) return null; // mellanledet skulle behöva avrundas
            return { vl, hl: nytt, text: `${fmt.num(x)} · ${faktor(s * p)} = ${fmt.num(vl)}${Math.abs(vl - nytt) < 1e-9 ? '' : `, inte ${fmt.num(nytt)}`}` };
          },
          { namn: 'priset' }
        ),
      params: { typ: 'baklanges', nytt, p: s * p },
    };
  }

  HP.registerTemplate({
    id: 'xyz-procent-forandring',
    delprov: 'XYZ',
    omrade: 'procent',
    titel: 'Procentuell förändring',
    nivaer: [1, 2, 3],
    generate(rng, niva) {
      if (niva === 1) return enkel(rng);
      if (niva === 2) return tvaSteg(rng);
      return baklanges(rng);
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
