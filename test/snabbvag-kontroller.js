/*
 * Oberoende kontroll av "Snabbväg (HP)".
 *
 * För varje snabbväg räknas metoden om här, med uppgiftens egna tal (params och
 * de visade alternativen), utan att läsa mallens uträkning:
 *  - bakvant:  varje prövat alternativ sätts in i ekvationen; ✓ bara på rätt svar,
 *              prövningen går A, B, C … och slutar på rätt svar
 *  - balans:   avvikelserna från gissningen, deras summa och svaret
 *  - overslag: vilka alternativ som utesluts – exakt ett får bli kvar, och det är rätt
 *  - forenkla: (KVA) det som blir kvar på båda sidor ger samma svar som facit
 * Dessutom ska varje tal i texten vara något av de omräknade talen.
 */
'use strict';
const B = ['A', 'B', 'C', 'D', 'E'];
const utanHtml = (s) => String(s).replace(/<[^>]+>/g, ' ');
const sum = (xs) => xs.reduce((a, b) => a + b, 0);
const nara = (a, b) => Math.abs(a - b) < 1e-9;
const talIText = (s) =>
  (utanHtml(s).replace(/(\d)[\s  ](?=\d{3}\b)/g, '$1').match(/−?\d+(?:,\d+)?/g) || []).map((x) => +x.replace('−', '-').replace(',', '.'));

// Ekvationen per mall: (params, x) → [vänsterled, högerled]
const EKVATION = {
  'xyz-ekvation-linjar': (p, x) => (p.typ === 'axb' ? [p.a * x + p.b, p.c] : [x / p.a + p.b, p.c]),
  'xyz-ekvation-parentes': (p, x) => [p.a * (x + p.b), p.c * x + p.d],
  'xyz-procent-forandring': (p, x) => [x * (1 + p.p / 100), p.nytt],
};

// Vilka uppgiftstyper som ska ha en snabbväg, och hur ofta minst (andel av uppgifterna).
const TACKNING = [
  ['xyz-ekvation-linjar', 'axb', 0.3],
  ['xyz-ekvation-linjar', 'xDivA', 0.2],
  ['xyz-ekvation-parentes', 'parentes', 0.3],
  ['xyz-procent-forandring', 'baklanges', 0.8], // inte när ett mellanled måste avrundas
  ['xyz-medelvarde', 'medel', 1],
  ['xyz-medelvarde', 'saknat', 1],
  ['xyz-medelvarde', 'grupper', 0.15],
  ['kva-procent', 'procentAv', 1],
  ['kva-kvadreringsregler', 'kvadrat', 1],
  ['kva-kvadreringsregler', 'konjugat', 1],
  ['kva-kvadreringsregler', 'konjugatFel', 1],
];

function kollaSnabbvag(task) {
  const sv = task.snabbvag;
  const fel = [];
  const f = (m) => fel.push(`${task.mall} nivå ${task.niva} seed ${task.seed}: ${m}`);
  const p = task.params;
  const text = sv.steg.join(' ');
  const tillatna = [];

  if (!Array.isArray(sv.steg) || sv.steg.length < 2) f('snabbvägen har för få steg');

  if (sv.metod === 'bakvant') {
    const ekv = EKVATION[task.mall];
    if (!ekv) return [`${task.mall}: bakvänt utan ekvation i test/snabbvag-kontroller.js`];
    if (sv.prov.length === 0) f('inga alternativ prövade');
    sv.prov.forEach((pr, i) => {
      if (pr.bokstav !== B[i]) f(`prövar ${pr.bokstav} som nummer ${i + 1}`);
      const alt = task.alternativ[i];
      if (!nara(alt.num, pr.x)) f(`${pr.bokstav}: prövar ${pr.x}, men alternativet är ${alt.num}`);
      const [vl, hl] = ekv(p, alt.num);
      if (!nara(vl, pr.vl) || !nara(hl, pr.hl)) f(`${pr.bokstav}: VL/HL ${pr.vl}/${pr.hl}, omräknat ${vl}/${hl}`);
      const ok = nara(vl, hl);
      if (ok !== (i === task.rattIndex)) f(`${pr.bokstav}: ${ok ? 'stämmer' : 'stämmer inte'} i ekvationen men är ${i === task.rattIndex ? 'rätt' : 'fel'} svar`);
      const rad = sv.steg[i + 1] || '';
      if (!rad.startsWith(pr.bokstav + ':')) f(`raden för ${pr.bokstav} saknas`);
      if (/✓/.test(rad) !== ok) f(`${pr.bokstav}: fel markering ✓/✗`);
      tillatna.push(alt.num, vl, hl, alt.num / (p.a || 1), 1 + p.p / 100);
    });
    if (sv.prov.length && sv.prov[sv.prov.length - 1].bokstav !== B[task.rattIndex]) f('prövningen slutar inte på rätt svar');
    if (!sv.steg[sv.steg.length - 1].includes(`Rätt svar: ${B[task.rattIndex]}`)) f('sista raden anger inte rätt svar');
    for (const k of ['a', 'b', 'c', 'd', 'nytt']) if (typeof p[k] === 'number') tillatna.push(p[k]);
  } else if (sv.metod === 'balans') {
    const givna = p.typ === 'medel' ? p.xs : p.givna;
    const g = p.typ === 'medel' ? sv.gissning : p.M;
    if (p.typ === 'medel' && !p.xs.includes(g)) f(`gissningen ${g} är inte ett av talen`);
    if (p.typ === 'saknat' && sv.gissning !== p.M) f('gissningen är inte medelvärdet');
    const avv = givna.map((x) => x - g);
    if (JSON.stringify(avv) !== JSON.stringify(sv.avvikelser)) f(`avvikelserna ${sv.avvikelser}, omräknat ${avv}`);
    const s = sum(avv);
    if (s !== sv.summa) f(`summan ${sv.summa}, omräknat ${s}`);
    const svar = p.typ === 'medel' ? g + s / givna.length : p.M - s;
    if (!nara(svar, sv.svar)) f(`svaret ${sv.svar}, omräknat ${svar}`);
    if (!nara(svar, task.alternativ[task.rattIndex].num)) f(`balansmetoden ger ${svar}, facit är ${task.alternativ[task.rattIndex].num}`);
    tillatna.push(g, ...avv, s, -s, svar, s / givna.length, givna.length);
  } else if (sv.metod === 'overslag') {
    const { n1, n2, m1, m2 } = p;
    const lo = Math.min(m1, m2), hi = Math.max(m1, m2), mitt = (m1 + m2) / 2;
    const mStor = n1 > n2 ? m1 : m2;
    const kvar = task.alternativ.map((a, i) => i).filter((i) => {
      const x = task.alternativ[i].num;
      return x > lo && x < hi && (mStor > mitt ? x > mitt : x < mitt);
    });
    if (kvar.length !== 1) f(`överslaget lämnar ${kvar.length} alternativ – ska inte visas`);
    else if (kvar[0] !== task.rattIndex) f('överslaget lämnar fel alternativ');
    if (sv.kvar !== B[task.rattIndex]) f(`säger att ${sv.kvar} är kvar, rätt är ${B[task.rattIndex]}`);
    const ut = task.alternativ.map((_, i) => B[i]).filter((_, i) => i !== task.rattIndex);
    if (JSON.stringify(sv.uteslutna) !== JSON.stringify(ut)) f(`utesluter ${sv.uteslutna}, väntat ${ut}`);
    tillatna.push(lo, hi, mitt, n1, n2, ...task.alternativ.map((a) => a.num));
  } else if (sv.metod === 'forenkla') {
    let kvar;
    if (task.mall === 'kva-procent') {
      kvar = { I: p.p * p.a, II: p.q * p.b };
      tillatna.push(100); // procent = hundradelar, inget räknat värde
    }
    else if (task.mall === 'kva-kvadreringsregler') {
      const k0 = p.typ === 'kvadrat' ? 2 * p.N * p.d : p.typ === 'konjugat' ? 0 : -p.d * p.d;
      kvar = p.swapped ? { I: 0, II: k0 } : { I: k0, II: 0 };
      tillatna.push(p.N, p.d, 2, -p.d, p.N + p.d);
    } else return [`${task.mall}: förenkla utan kontroll i test/snabbvag-kontroller.js`];
    if (!nara(kvar.I, sv.kvar.I) || !nara(kvar.II, sv.kvar.II)) f(`kvar ${JSON.stringify(sv.kvar)}, omräknat ${JSON.stringify(kvar)}`);
    const svar = nara(kvar.I, kvar.II) ? 'C' : kvar.I > kvar.II ? 'A' : 'B';
    if (svar !== task.rattKey) f(`förenklingen ger ${svar}, facit är ${task.rattKey}`);
    const slut = { A: 'är I större', B: 'är II större', C: 'är I lika med II' }[svar];
    if (!sv.steg[sv.steg.length - 1].includes(slut)) f(`sista raden säger inte "${slut}"`);
    tillatna.push(kvar.I, kvar.II, p.p, p.a, p.q, p.b);
  } else f(`okänd metod ${sv.metod}`);

  // Varje tal i snabbvägen ska vara ett omräknat tal eller ett givet tal (exponenten 2 i ²).
  for (const x of talIText(text)) if (!tillatna.some((y) => nara(Math.abs(x), Math.abs(y)))) f(`talet ${x} i snabbvägen är inte kontrollerat`);
  return fel;
}

function testaSnabbvagar(HP, korningar = 400) {
  const fel = [];
  const rakna = {};
  for (const t of HP.templates.filter((x) => !x.verbal)) {
    for (const niva of t.nivaer) {
      for (let i = 0; i < korningar; i++) {
        const task = HP.generateTask(t, { niva, seed: 9000 + i * 7 + niva });
        const typ = task.params.typ || task.params.variant;
        const nyckel = `${t.id}|${typ}`;
        rakna[nyckel] = rakna[nyckel] || [0, 0];
        rakna[nyckel][0]++;
        if (!task.snabbvag) continue;
        rakna[nyckel][1]++;
        fel.push(...kollaSnabbvag(task));
        const html = HP.omtag.losningHtml(task);
        if (!(html.indexOf('Snabbväg (HP)') >= 0 && html.indexOf('Snabbväg (HP)') < html.indexOf('Fullständig uträkning'))) fel.push(`${t.id}: snabbvägen visas inte före den fullständiga uträkningen`);
      }
    }
  }
  for (const [mall, typ, min] of TACKNING) {
    const [antal, med] = rakna[`${mall}|${typ}`] || [0, 0];
    if (!antal) fel.push(`${mall} (${typ}): inga uppgifter av typen`);
    else if (med / antal < min) fel.push(`${mall} (${typ}): snabbväg i ${med} av ${antal} uppgifter, väntat minst ${Math.round(min * 100)} %`);
  }
  for (const k of Object.keys(rakna)) if (rakna[k][1] && !TACKNING.some(([m, t]) => `${m}|${t}` === k)) fel.push(`${k}: har snabbväg men finns inte i TACKNING`);
  return [...new Set(fel)];
}

module.exports = { testaSnabbvagar, kollaSnabbvag };
