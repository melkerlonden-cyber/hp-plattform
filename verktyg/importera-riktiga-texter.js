#!/usr/bin/env node
/*
 * Genererar js/data/riktiga/texter.js från hämtade originaltexter.
 * Texten kopieras ordagrant – den här filen och den genererade filen ska aldrig
 * redigeras för hand (The Conversation-texter får inte ändras, CC BY-ND).
 *
 *   node verktyg/importera-riktiga-texter.js <katalog>
 *
 * <katalog> innehåller:
 *   tc/<id>.json  – tolkad The Conversation-artikel { url, titel, datum, forfattare, counter, delar }
 *   wp/<Titel>.json – svar från sv.wikipedia.org/w/api.php (prop=extracts|revisions|info, explaintext)
 *
 * Kontrollsumman (FNV-1a över [typ, text] för varje del) räknas om i testet,
 * så att en ändrad text upptäcks.
 */
'use strict';
const fs = require('fs');
const path = require('path');

const KALL = process.argv[2];
if (!KALL) throw new Error('ange katalog med hämtade texter');

function fnv(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0;
  return h.toString(36);
}
// Rubriken ingår: den är en del av artikeln och får inte heller ändras.
const kontrollsumma = (titel, stycken, typer) => fnv(JSON.stringify([titel, stycken.map((s, i) => [typer[i], s])]));

// The Conversation: hela artiklar, oförändrade. Bilder ingår inte i licensen och tas inte med.
const TC = [
  { id: 'tc-santa', fil: '297651' },
  { id: 'tc-immun', fil: '297067' },
  { id: 'tc-medicin', fil: '296611' },
];

// Wikipedia: förkortade genom ett urval av hela stycken (numrerade som i API:ets text, rubriker räknas).
const WP = [
  { id: 'wp-kolmila', fil: 'Kolmila', urval: [1, 3, 4, 5, 6, 7] },
  { id: 'wp-flottning', fil: 'Flottning', urval: [1, 3, 5, 6, 7, 8, 9, 11, 13, 24, 25, 26, 28] },
];

const TYP = { P: 'p', H2: 'rubrik', H3: 'rubrik', BLOCKQUOTE: 'citat' };
const ut = {};

for (const { id, fil } of TC) {
  const a = JSON.parse(fs.readFileSync(path.join(KALL, 'tc', `${fil}.json`), 'utf8'));
  const delar = a.delar.map(([t, x]) => {
    if (!TYP[t]) throw new Error(`${id}: oväntad del ${t} – hantera listor innan import`);
    return [TYP[t], x];
  });
  const stycken = delar.map((d) => d[1]);
  const typer = delar.map((d) => d[0]);
  ut[id] = {
    id,
    titel: a.titel,
    sprak: 'en',
    stycken,
    delTyper: typer,
    kalla: {
      typ: 'theconversation',
      url: a.url,
      titel: a.titel,
      forfattare: a.forfattare.map(([namn, roll]) => ({ namn, roll })),
      datum: a.datum.slice(0, 10),
      licens: 'CC BY-ND 4.0',
      licensUrl: 'https://creativecommons.org/licenses/by-nd/4.0/',
      bearbetad: false,
      raknare: a.counter,
      kontrollsumma: kontrollsumma(a.titel, stycken, typer),
    },
  };
}

for (const { id, fil, urval } of WP) {
  const j = JSON.parse(fs.readFileSync(path.join(KALL, 'wp', `${fil}.json`), 'utf8'));
  const p = Object.values(j.query.pages)[0];
  const alla = p.extract.split(/\n+/);
  const stycken = urval.map((n) => {
    const s = alla[n - 1];
    if (!s || /^==/.test(s)) throw new Error(`${id}: stycke ${n} saknas eller är en rubrik`);
    return s.trim();
  });
  const typer = stycken.map(() => 'p');
  const rev = p.revisions[0];
  ut[id] = {
    id,
    titel: p.title,
    sprak: 'sv',
    stycken,
    delTyper: typer,
    kalla: {
      typ: 'wikipedia',
      url: p.fullurl,
      versionUrl: `https://sv.wikipedia.org/w/index.php?title=${encodeURIComponent(p.title)}&oldid=${rev.revid}`,
      historikUrl: `https://sv.wikipedia.org/w/index.php?title=${encodeURIComponent(p.title)}&action=history`,
      titel: p.title,
      revid: rev.revid,
      datum: rev.timestamp.slice(0, 10),
      licens: 'CC BY-SA 4.0',
      licensUrl: 'https://creativecommons.org/licenses/by-sa/4.0/deed.sv',
      bearbetad: true,
      bearbetning: `Förkortad: ${urval.length} av artikelns stycken återges ordagrant, i samma ordning. Rubriker, bilder, listor och källförteckning är borttagna.`,
      urval,
      kontrollsumma: kontrollsumma(p.title, stycken, typer),
    },
  };
}

const fil = path.join(__dirname, '..', 'js', 'data', 'riktiga', 'texter.js');
fs.mkdirSync(path.dirname(fil), { recursive: true });
fs.writeFileSync(
  fil,
  `/*
 * GENERERAD FIL – redigera inte för hand. Skapad av verktyg/importera-riktiga-texter.js.
 *
 * Riktiga texter (extrasektion i läsläget):
 *  - The Conversation: hela artiklar, oförändrade, CC BY-ND 4.0. Får inte redigeras eller kortas.
 *  - Wikipedia: förkortade genom urval av hela stycken, CC BY-SA 4.0 (bearbetningen har samma licens).
 * Kontrollsumman räknas om i testet; en ändrad text upptäcks.
 */
HP.riktigaTexter = ${JSON.stringify(ut, null, 1)};
`
);
for (const t of Object.values(ut)) console.log(`${t.id}: ${t.stycken.join(' ').split(/\s+/).length} ord, ${t.stycken.length} delar, ${t.kalla.kontrollsumma}`);
