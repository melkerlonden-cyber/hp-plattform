/*
 * Tester för externa källor:
 *  - "Riktiga prov": bara länkar till UHR (studera.nu), inget innehåll kopierat.
 */
'use strict';
const fs = require('fs');
const path = require('path');

function testaRiktigaProv(ROOT) {
  const fel = [];
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const m = /<div class="card riktiga-prov" id="riktiga-prov">([\s\S]*?)<\/ol>\s*<\/div>/.exec(html);
  if (!m) return ['sektionen "Riktiga prov" saknas i index.html'];
  const del = m[1];
  const lankar = [...del.matchAll(/<a\s([^>]*)>/g)].map((x) => x[1]);
  if (lankar.length < 2) fel.push('"Riktiga prov" har för få länkar');
  for (const a of lankar) {
    const href = (/href="([^"]+)"/.exec(a) || [])[1] || '';
    if (!/^https:\/\/www\.studera\.nu\/hogskoleprov\//.test(href)) fel.push(`länken ${href} går inte till UHR:s högskoleprovssidor på studera.nu`);
    if (!/target="_blank"/.test(a) || !/rel="[^"]*noopener/.test(a)) fel.push(`länken ${href} öppnas inte i ny flik med rel="noopener"`);
  }
  if (!lankar.some((a) => a.includes('/hogskoleprov/om/forbereda/tidigare/'))) fel.push('länk till "Öva på tidigare högskoleprov" saknas');
  if (!/Jämför svårigheten/.test(del)) fel.push('texten om att jämföra svårigheten saknas');
  // Inget provinnehåll: inga svarsalternativ eller uppgiftsnummer i sektionen.
  if (/<ol class="alternativ"|Uppgift \d|Rätt svar/.test(del)) fel.push('"Riktiga prov" ser ut att innehålla provfrågor – bara länkar är tillåtna');
  return fel;
}

function fnv(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0;
  return h.toString(36);
}

// Högst så här många hela artiklar från The Conversation (de får inte återpubliceras systematiskt).
const MAX_TC = 5;

/**
 * Riktiga texter: källa och licens, oförändrad text (kontrollsumma), en extrasektion
 * som inte blandas in i träning, prov eller statistik, och samma krav på frågorna
 * som i de egna textbankerna.
 */
function testaRiktigaTexter(HP, verbal) {
  const fel = [];
  const R = HP.riktiga;
  if (!R || !HP.riktigaTexter) return ['riktiga texter saknas'];
  const alla = [...R.las.texter.map((t) => [t, R.las]), ...R.elf.texter.map((t) => [t, R.elf])];
  const ids = Object.keys(HP.riktigaTexter);
  for (const id of ids) if (!alla.some(([t]) => t.id === id)) fel.push(`${id}: texten har inga frågor`);
  const tc = alla.filter(([t]) => t.kalla && t.kalla.typ === 'theconversation');
  if (tc.length > MAX_TC) fel.push(`${tc.length} artiklar från The Conversation (högst ${MAX_TC} – ingen systematisk återpublicering)`);

  for (const [t, bank] of alla) {
    const f = (m) => fel.push(`${t.id}: ${m}`);
    const k = t.kalla;
    if (!k) {
      f('saknar källa');
      continue;
    }
    // Texten är oförändrad sedan importen.
    const summa = fnv(JSON.stringify([t.titel, t.stycken.map((s, i) => [t.delTyper[i], s])]));
    if (summa !== k.kontrollsumma) f('texten har ändrats efter importen (kontrollsumman stämmer inte) – importera om i stället för att redigera');
    const orig = HP.riktigaTexter[t.id];
    if (!orig || JSON.stringify(orig.stycken) !== JSON.stringify(t.stycken) || orig.titel !== t.titel) f('texten skiljer sig från den importerade');

    const html = bank.textHtml(t);
    const text = html.replace(/<[^>]+>/g, ' ');
    if (!/Källa:/.test(text)) f('källan visas inte under texten');
    if (!html.includes(`href="${k.licensUrl}"`) || !text.includes(k.licens)) f('licensen visas inte med länk');
    if (html.indexOf('class="kalla"') < html.lastIndexOf('data-stycke=')) f('källan står inte under texten');

    if (k.typ === 'theconversation') {
      if (bank !== R.elf) f('The Conversation-texter hör till ELF');
      if (k.licens !== 'CC BY-ND 4.0' || k.licensUrl !== 'https://creativecommons.org/licenses/by-nd/4.0/') f('fel licens för The Conversation');
      if (k.bearbetad !== false) f('The Conversation-texter får inte bearbetas (CC BY-ND)');
      if (!/^https:\/\/theconversation\.com\/[a-z0-9-]+-\d+$/.test(k.url)) f('länken till originalartikeln saknas eller är fel');
      const artikelId = (/-(\d+)$/.exec(k.url) || [])[1];
      if (k.raknare !== `https://counter.theconversation.com/content/${artikelId}/count`) f('sidräknaren hör inte till artikeln');
      if (!html.includes(`src="${k.raknare}"`)) f('sidräknaren (krav i deras riktlinjer) saknas');
      if (!k.forfattare.length || k.forfattare.some((x) => !x.namn || !x.roll)) f('författare och institution saknas');
      for (const x of k.forfattare) if (!html.includes(x.namn) || !html.includes(x.roll)) f(`författaren ${x.namn} med institution krediteras inte`);
      if (!/republished from/.test(text) || !html.includes('href="https://theconversation.com"')) f('krediteringen av The Conversation saknas');
      if (/Texten är bearbetad/.test(text)) f('säger att texten är bearbetad');
    } else if (k.typ === 'wikipedia') {
      if (bank !== R.las) f('Wikipedia-texter hör till LÄS');
      if (k.licens !== 'CC BY-SA 4.0' || !/creativecommons\.org\/licenses\/by-sa\/4\.0/.test(k.licensUrl)) f('fel licens för Wikipedia');
      if (k.bearbetad !== true || !k.bearbetning) f('saknar uppgift om bearbetningen');
      if (!/Texten är bearbetad/.test(text) || !text.includes(k.bearbetning)) f('visar inte att texten är bearbetad');
      if (!/samma licens/.test(text)) f('anger inte att den bearbetade texten har samma licens');
      if (!k.versionUrl.includes(`oldid=${k.revid}`)) f('länken till versionen saknar revisions-id');
      if (!/action=history/.test(k.historikUrl) || !html.includes(k.historikUrl.replace(/&/g, '&amp;'))) f('länk till upphovspersonerna (versionshistoriken) saknas');
      if (!Array.isArray(k.urval) || k.urval.length !== t.stycken.length) f('urvalet av stycken stämmer inte med texten');
    } else f(`okänd källtyp ${k.typ}`);
  }

  // En extrasektion: inte i de egna bankerna, inga registrerade mallar, inte i prov eller statistik.
  for (const id of ids) {
    if (HP.lasbank.hamtaText(id) || HP.elfbank.hamtaText(id)) fel.push(`${id}: finns i en av de egna textbankerna`);
  }
  if (HP.templates.some((t) => /^r(las|elf)-/.test(t.id))) fel.push('riktiga texter har registrerade mallar – de skulle hamna i träning och prov');
  if (HP.templates.some((t) => t.verbal && /riktig/.test(t.id))) fel.push('registrerad mall för riktiga texter');

  // Samma krav på frågorna som i de egna textbankerna.
  fel.push(...verbal.testaTextbank(HP, R.las, { minTexter: 1, minFragor: 1, minPerTyp: {}, extra: true }).map((x) => `LÄS-R: ${x}`));
  fel.push(...verbal.testaTextbank(HP, R.elf, { minTexter: 1, minFragor: 1, minPerTyp: {}, extra: true, elf: true }).map((x) => `ELF-R: ${x}`));

  // Uppgifterna går att bygga ur de oregistrerade mallarna.
  for (const [t, bank] of alla)
    for (const q of t.fragor) {
      try {
        const task = HP.generateTask(HP.riktigMall(bank, q), { niva: t.svarighet, fraga: q.id });
        if (!task.lasText.includes('class="kalla"')) fel.push(`${q.id}: uppgiften visar inte källan`);
      } catch (e) {
        fel.push(`${q.id}: ${e.message}`);
      }
    }
  return fel;
}

module.exports = { testaRiktigaProv, testaRiktigaTexter };
