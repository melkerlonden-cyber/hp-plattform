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

module.exports = { testaRiktigaProv };
