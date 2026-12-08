/*
 * XYZ – Kombinatorik: multiplikationsprincipen.
 * Nivå 1: kombinera kläder/rätter. Nivå 2: koder med och utan upprepning.
 * Nivå 3: personer i kö där två ska (eller inte ska) stå bredvid varandra.
 */
(function (root) {
  'use strict';
  const HP = root.HP;
  const { fmt } = HP;
  const n = fmt.num;
  const fak = (k) => (k <= 1 ? 1 : k * fak(k - 1));

  function kombinera(rng) {
    const ctx = rng.pick([
      { namn: ['tröjor', 'par byxor', 'par skor'], fraga: 'Hur många olika klädkombinationer (en av varje) kan hon välja?', person: 'Sara har' },
      { namn: ['förrätter', 'huvudrätter', 'efterrätter'], fraga: 'Hur många olika middagar med en rätt av varje slag kan man beställa?', person: 'En restaurang har' },
    ]);
    const a = rng.int(2, 6), b = rng.int(2, 5), c = rng.int(2, 4);
    const ratt = a * b * c;
    return {
      fraga: `${ctx.person} ${a} ${ctx.namn[0]}, ${b} ${ctx.namn[1]} och ${c} ${ctx.namn[2]}. ${ctx.fraga}`,
      ratt,
      distraktorer: [
        { varde: a + b + c, misstag: 'Varje val kombineras med alla andra val – antalen ska multipliceras, inte adderas.' },
        { varde: a * b, misstag: `Du glömde ${ctx.namn[2]}.` },
        { varde: (a + b) * c, misstag: 'Alla tre antalen ska multipliceras.' },
      ],
      losning: ['Multiplikationsprincipen: för varje val av det första finns alla val av det andra, och så vidare.', `${a} · ${b} · ${c} = ${ratt}`],
      kannaIgen: {
        ordning: null,
        text: `Byt plats-testet: ett val ur ${ctx.namn[0]} och ett ur ${ctx.namn[1]} kan inte byta plats – de är olika slags val. Det finns ingen ordning att dela bort, så multiplicera bara antalen.`,
      },
      params: { typ: 'kombinera', a, b, c },
    };
  }

  function koder(rng) {
    const L = rng.int(3, 4);
    const sym = rng.pick([
      { N: 10, text: 'siffrorna 0–9' },
      { N: 6, text: 'bokstäverna A, B, C, D, E och F' },
      { N: 5, text: 'siffrorna 1–5' },
    ]);
    const upprepning = rng.chance(0.5);
    const med = sym.N ** L;
    let utan = 1;
    for (let i = 0; i < L; i++) utan *= sym.N - i;
    const ratt = upprepning ? med : utan;
    const ord = L === 3 ? 'tre' : 'fyra';
    const faktorer = upprepning ? Array(L).fill(sym.N) : Array.from({ length: L }, (_, i) => sym.N - i);
    // Exempelkod ur uppgiftens egna tecken, och samma kod med de två första tecknen bytta.
    const tecken = sym.N === 6 ? 'ABCDEF' : sym.N === 10 ? '0123456789' : '12345';
    const kod = tecken.slice(0, L);
    const bytt = kod[1] + kod[0] + kod.slice(2);
    return {
      fraga: `En kod består av ${ord} tecken som väljs bland ${sym.text}. ${upprepning ? 'Samma tecken får användas flera gånger.' : 'Varje tecken får bara användas en gång.'} Hur många olika koder finns det?`,
      ratt,
      distraktorer: [
        { varde: upprepning ? utan : med, misstag: upprepning ? 'Tecken får upprepas, så det finns lika många val för varje position.' : 'Ett tecken som redan använts kan inte väljas igen – antalet val minskar för varje position.' },
        { varde: sym.N * L, misstag: 'Antalet val per position ska multipliceras med varandra.' },
        { varde: fak(L), misstag: `Det är antalet sätt att ordna ${L} givna tecken.` },
      ],
      losning: [`Antal val för varje position: ${faktorer.join(' · ')}`, `= ${n(ratt)}`],
      kannaIgen: {
        ordning: true,
        text: `Byt plats-testet: byt plats på två tecken i en kod – ${kod} blir ${bytt}, en annan kod. Ett annat utfall betyder att ordningen spelar roll, så dela inte.`,
      },
      params: { typ: 'koder', L, N: sym.N, upprepning },
    };
  }

  function ko(rng) {
    const antal = rng.int(4, 6);
    const ihop = rng.chance(0.55);
    const tillsammans = 2 * fak(antal - 1);
    const ratt = ihop ? tillsammans : fak(antal) - tillsammans;
    return {
      fraga: `${antal} personer, bland dem Anna och Bo, ska ställa sig i en kö. På hur många sätt kan det göras om Anna och Bo ${ihop ? 'ska' : 'inte får'} stå bredvid varandra?`,
      ratt,
      distraktorer: ihop
        ? [
            { varde: fak(antal - 1), misstag: 'Anna och Bo kan stå i två ordningar inom paret – multiplicera med 2.' },
            { varde: fak(antal), misstag: 'Det är antalet köer utan något villkor.' },
            { varde: 2 * fak(antal), misstag: 'Behandla Anna och Bo som en enhet – då ska bara ' + (antal - 1) + ' enheter ordnas.' },
          ]
        : [
            { varde: tillsammans, misstag: 'Det är antalet köer där de står bredvid varandra.' },
            { varde: fak(antal) - fak(antal - 1), misstag: 'Paret kan stå i två ordningar – dra bort 2 · (n − 1)!.' },
            { varde: fak(antal), misstag: 'Det är antalet köer utan något villkor.' },
          ],
      losning: [
        `Se Anna och Bo som en enhet: då ordnas ${antal - 1} enheter på ${antal - 1}! = ${fak(antal - 1)} sätt, och paret kan stå i 2 ordningar.`,
        `Bredvid varandra: 2 · ${fak(antal - 1)} = ${tillsammans}`,
        ihop ? `Svar: ${ratt}` : `Alla köer: ${antal}! = ${fak(antal)}. Inte bredvid varandra: ${fak(antal)} − ${tillsammans} = ${ratt}`,
      ],
      kannaIgen: {
        ordning: true,
        text: `Byt plats-testet: byt plats på Anna och Bo – då blir det en annan kö. Ordningen spelar roll, så dela inte, och paret Anna–Bo och Bo–Anna räknas som ${fak(2)} olika.`,
      },
      params: { typ: 'ko', antal, ihop },
    };
  }

  HP.registerTemplate({
    id: 'xyz-kombinatorik-grund',
    delprov: 'XYZ',
    omrade: 'kombinatorik',
    titel: 'Multiplikationsprincipen',
    nivaer: [1, 2, 3],
    generate(rng, niva) {
      if (niva === 1) return kombinera(rng);
      if (niva === 2) return koder(rng);
      return ko(rng);
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
