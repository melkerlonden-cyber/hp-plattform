/*
 * Tester för det som visas före den fullständiga uträkningen:
 *  - "Känn igen typen" (byt plats-testet i kombinatorik)
 * Det förväntade svaret (spelar ordningen roll, vad delar man med) är
 * hårdkodat här per uppgiftstyp, inte läst från mallarna.
 */
'use strict';
const utanHtml = (s) => String(s).replace(/<[^>]+>/g, '');
const fak = (k) => (k <= 1 ? 1 : k * fak(k - 1));

// Uppgiftstyp → spelar ordningen roll (null = olika slags val, inget att byta), och vad man delar med.
const ORDNING = {
  kombinera: () => ({ ordning: null }),
  koder: () => ({ ordning: true }),
  ko: () => ({ ordning: true }),
  allaMotAlla: () => ({ ordning: false, dela: 2 }),
  kommitte: (p) => (p.ordnad ? { ordning: true } : { ordning: false, dela: fak(p.k) }),
  tvaGrupper: () => ({ ordning: false, dela: 2 }),
};

function kollaKannaIgen(task) {
  const fel = [];
  const f = (m) => fel.push(`${task.mall} nivå ${task.niva} seed ${task.seed}: ${m}`);
  const k = task.kannaIgen;
  if (!k) return [`${task.mall}: kombinatorikuppgift utan "Känn igen typen"`];
  const text = utanHtml(k.text);
  const fraga = utanHtml(task.fraga);
  if (!text.startsWith('Byt plats-testet')) f('"Känn igen typen" börjar inte med byt plats-testet');
  const typ = task.params.typ;
  if (!ORDNING[typ]) return [`${task.mall}: okänd kombinatoriktyp ${typ} – lägg till den i test/losning-tester.js`];
  const v = ORDNING[typ](task.params);
  if (k.ordning !== v.ordning) f(`ordning=${k.ordning}, väntat ${v.ordning}`);
  if (v.ordning === true) {
    if (!/annan|annat/.test(text)) f('säger inte att bytet ger ett annat utfall');
    if (!/dela inte/.test(text)) f('säger inte "dela inte"');
    if (/samma/.test(text)) f('säger "samma" fast ordningen spelar roll');
  } else if (v.ordning === false) {
    if (!/samma/.test(text)) f('säger inte att bytet ger samma utfall');
    const m = /dela med antalet ordningar, (?:\d! = )?(\d+)/.exec(text);
    if (!m) f('säger inte vad man delar med');
    else if (+m[1] !== v.dela) f(`delar med ${m[1]}, väntat ${v.dela}`);
  } else if (!/multiplicera/.test(text)) f('säger inte att man multiplicerar');

  // Testet visas med uppgiftens egna exempel.
  const p = task.params;
  if (typ === 'koder') {
    const m = /– (\S+) blir (\S+),/.exec(text);
    if (!m) f('visar ingen exempelkod');
    else {
      const [a, b] = [m[1], m[2]];
      const tecken = p.N === 6 ? 'ABCDEF' : p.N === 10 ? '0123456789' : '12345';
      if (a.length !== p.L || b.length !== p.L) f('exempelkoden har fel längd');
      if ([...a, ...b].some((c) => !tecken.includes(c))) f('exempelkoden använder tecken som inte finns i uppgiften');
      if (a === b || [...a].sort().join('') !== [...b].sort().join('')) f('exempelkoderna är inte samma tecken i annan ordning');
    }
  }
  if (typ === 'ko' && !(/Anna/.test(fraga) && /Anna och Bo/.test(text))) f('nämner inte Anna och Bo ur uppgiften');
  if (typ === 'allaMotAlla') {
    if (/skakar hand/.test(fraga) !== /handskakning/.test(text)) f('exemplet handlar inte om uppgiftens handskakningar');
    if (/matcher/.test(fraga) !== /match/.test(text)) f('exemplet handlar inte om uppgiftens matcher');
  }
  if (typ === 'kommitte') {
    if (p.ordnad && !['ordförande', 'sekreterare'].every((x) => fraga.includes(x) && text.includes(x))) f('nämner inte uppgiftens poster');
    if (!p.ordnad && !(fraga.includes('arbetsgrupp') && text.includes('arbetsgrupp'))) f('nämner inte uppgiftens arbetsgrupp');
  }
  if (typ === 'tvaGrupper' && !/tjejerna/.test(text)) f('nämner inte uppgiftens två tjejer');
  return fel;
}

function testaKannaIgen(HP, korningar = 300) {
  const fel = [];
  for (const t of HP.templates.filter((x) => x.omrade === 'kombinatorik')) {
    for (const niva of t.nivaer) {
      for (let i = 0; i < korningar; i++) {
        const task = HP.generateTask(t, { niva, seed: 7000 + i * 13 + niva });
        fel.push(...kollaKannaIgen(task));
        // "Så här löser du" visar typen före uträkningen.
        const html = HP.omtag.losningHtml(task, HP.omtag.saHarLoser(task, (task.rattIndex + 1) % 4).steg, 'sa-har-steg');
        if (!(html.indexOf('Känn igen typen') >= 0 && html.indexOf('Känn igen typen') < html.indexOf('sa-har-steg'))) fel.push(`${t.id}: "Känn igen typen" visas inte före uträkningen`);
      }
    }
  }
  // Genomgången för kombinatorik har byt plats-testet med båda utfallen.
  const g = HP.genomgangar.find((x) => x.id === 'kombinatorik');
  const kort = utanHtml(HP.genomgang.bygg(g).kort.map((x) => x.rubrik + ' ' + x.html).join(' '));
  if (!/[Bb]yt plats/.test(kort)) fel.push('genomgången kombinatorik saknar byt plats-testet');
  if (!/annan kod/.test(kort) || !/samma grupp/.test(kort)) fel.push('genomgången kombinatorik visar inte både "annat utfall" och "samma utfall"');
  return [...new Set(fel)];
}

module.exports = { testaKannaIgen, kollaKannaIgen };
