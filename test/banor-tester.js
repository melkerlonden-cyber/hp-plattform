/*
 * Tester för nivåbanorna (js/banor.js). Reglerna är hårdkodade här:
 *   klar = minst 5 godkända av de senaste 6, varav minst 2 i rad;
 *   godkänt = rätt, tillräckligt svår uppgift och inom tidsgränsen;
 *   nivå 1–5 kräver mallnivå 1, 2, 2, 4, 4 (svåra HP-uppgifter; mallar utan nivå 4
 *   kräver sin högsta nivå); nivå 3 och 5 kräver 75 % av tidsbudgeten.
 */
'use strict';
const MALL_NIVA = { 1: 1, 2: 2, 3: 2, 4: 4, 5: 4 };
const TID = { 1: 1, 2: 1, 3: 0.75, 4: 1, 5: 0.75 };

function testaBanor(HP) {
  const fel = [];
  const f = (m) => fel.push(m);
  const B = HP.banor;
  const mall = HP.templates.find((t) => t.delprov === 'XYZ' && t.nivaer.join() === '1,2,3');
  const budget = HP.adaptiv.REF_TID.XYZ;
  let klocka = 0;
  const forsok = (niva, ratt, tidMs = budget * 0.5) => ({ t: ++klocka, mall: mall.id, delprov: 'XYZ', omrade: mall.omrade, niva, seed: klocka, ratt, tidMs, lage: 'fri' });
  const st = (lista) => B.status(lista, 'XYZ', mall.omrade);
  const rad = (niva, monster, tid) => monster.split('').map((c) => forsok(niva, c === '1', tid));

  // 1. Klar-regeln
  if (st(rad(1, '111110')).niva !== 2) f('5 rätt av 6 ska klara nivå 1');
  if (st(rad(1, '11111')).niva !== 2) f('5 rätt i rad ska klara nivå 1');
  if (st(rad(1, '110110')).niva !== 1) f('4 rätt av 6 ska inte klara nivån');
  if (st(rad(1, '1111')).niva !== 1) f('4 rätt räcker inte');
  if (st([...rad(1, '0000'), ...rad(1, '11011')]).niva !== 1) f('bara de senaste 6 försöken ska räknas');
  if (st(rad(1, '111000011')).niva !== 1) f('rätt svar utanför de senaste 6 ska inte räknas');
  if (st([...rad(1, '0000'), ...rad(1, '111011')]).niva !== 2) f('5 av de senaste 6 efter tidigare fel ska klara nivån');

  // 2. Tid: långsamma rätt svar räknas inte
  if (st(rad(1, '111111', budget + 1000)).niva !== 1) f('rätt men för långsamt ska inte räknas');
  // Nivå 3 kräver 75 % av tiden
  const tidNiva3 = [...rad(1, '11111'), ...rad(2, '11111', budget * 0.9), ...rad(2, '11111', budget * 0.9)];
  if (st(tidNiva3).niva !== 3) f(`90 % av tiden ska klara nivå 2 men inte nivå 3 (fick nivå ${st(tidNiva3).niva})`);
  const snabbt = [...rad(1, '11111'), ...rad(2, '11111'), ...rad(2, '11111', budget * TID[3] - 1000)];
  if (st(snabbt).niva !== 4) f('snabba medelsvåra uppgifter ska klara nivå 3');

  // 3. För lätta uppgifter räknas inte på en högre nivå
  const lattaPaHog = [...rad(1, '11111'), ...rad(2, '11111'), ...rad(2, '11111'), ...rad(2, '111111')];
  if (st(lattaPaHog).niva !== 4) f('medelsvåra uppgifter ska inte klara nivå 4');
  const hela = [...rad(1, '11111'), ...rad(2, '11111'), ...rad(2, '11111'), ...rad(3, '11111'), ...rad(3, '11111')];
  if (!st(hela).klar || st(hela).klara.length !== 5) f('svåra uppgifter i tid ska klara nivå 4 och 5');
  // Svårare uppgifter räknas på lägre nivåer
  if (st(rad(3, '11111')).niva !== 2) f('svåra uppgifter ska räknas på nivå 1');

  // 4. Nivåerna låses upp i tur och ordning (inget hopp)
  if (st(rad(3, '1111111111')).niva !== 3) f('10 svåra rätt i rad ska ge nivå 1 och 2 klara (en nivå i taget)');

  // 5. Mappning mot mallnivåer (nivå 4–5 = svåra HP-uppgifter)
  for (const [k, n] of Object.entries(MALL_NIVA)) if (B.REGLER.mallNiva[k] !== n) f(`nivå ${k} ska kräva mallnivå ${n}`);
  for (let k = 1; k <= 5; k++) if (B.traningsNiva({ niva: k }) !== MALL_NIVA[k]) f(`träningsnivån för banans nivå ${k} är fel`);

  // 5b. Mallar med nivå 4: nivå 3-uppgifter räknas inte på banans nivå 4–5, nivå 4 gör det.
  const svar = HP.templates.find((t) => t.delprov === 'XYZ' && t.nivaer.join() === '1,2,3,4');
  if (!svar) f('ingen XYZ-mall har nivå 1–4');
  else {
    const fs = (niva, monster, tid) => rad(niva, monster, tid).map((x) => ({ ...x, mall: svar.id, omrade: svar.omrade }));
    const stS = (lista) => B.status(lista, 'XYZ', svar.omrade);
    const grund = [...fs(1, '11111'), ...fs(2, '11111'), ...fs(2, '11111')];
    const borjan = stS(grund).niva;
    if (stS([...grund, ...fs(3, '111111')]).niva !== borjan) f('nivå 3-uppgifter ska inte räknas på banans nivå 4 när mallen har nivå 4');
    if (stS([...grund, ...fs(4, '11111')]).niva !== borjan + 1) f('nivå 4-uppgifter ska klara banans nivå 4');
    if (B.kravNiva(4, svar.id) !== 4) f(`kravNiva(4) för ${svar.id} ska vara 4`);
  }
  if (B.kravNiva(4, mall.id) !== 3) f(`kravNiva(4) för ${mall.id} (utan nivå 4) ska vara 3`);

  // 6. "Nivå klar!" upptäcks
  const fore = st(rad(1, '1111'));
  const lista = [...rad(1, '1111')];
  klocka -= 4;
  const ef = st([...lista, forsok(1, true)]);
  if (B.nyttKlar(fore, ef) !== 1) f('att nivå 1 just klarades upptäcks inte');
  if (B.nyttKlar(ef, ef) !== 0) f('nivå klar visas utan att något ändrats');

  // 7. Befintlig data: banan räknas fram ur gammal historik utan att något ändras
  const gammal = [...rad(1, '11011111'), ...rad(2, '1111101'), ...rad(1, '000')].map((x) => ({ t: x.t, mall: x.mall, delprov: x.delprov, omrade: x.omrade, niva: x.niva, seed: x.seed, ratt: x.ratt, tidMs: x.tidMs, lage: x.lage }));
  const kopia = JSON.stringify(gammal);
  const g = st(gammal);
  if (g.niva !== 3) f(`gammal historik ska ge startnivå 3, gav ${g.niva}`);
  if (JSON.stringify(gammal) !== kopia) f('banan ändrade den sparade historiken');
  // Försök som saknar tid eller nivå (äldre format) kraschar inte
  try {
    st([{ t: 1, mall: 'okänd', delprov: 'XYZ', omrade: mall.omrade, ratt: true }]);
  } catch (e) {
    f('äldre försök utan nivå kraschar banan');
  }
  // Andra områden påverkar inte
  const annat = rad(1, '111111').map((x) => ({ ...x, omrade: 'annat-omrade' }));
  if (st(annat).niva !== 1) f('försök i andra områden räknas med');
  return fel;
}

module.exports = { testaBanor };
