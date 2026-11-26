# HP-träning

Egen träningsplattform för högskoleprovet. Ren HTML/CSS/JS utan ramverk –
öppna `index.html` direkt i webbläsaren.

## Köra testerna

```
node test/run-tests.js              # alla mallar, 1000 körningar per nivå
node test/run-tests.js procent      # bara mallar vars id innehåller "procent"
node test/run-tests.js -n 200       # färre körningar
```

Testet kontrollerar för varje körning att facit stämmer (oberoende omräkning i
`test/checkers.js`), att alternativen är unika, att rätt svar finns med, att
inga NaN/Infinity/orimliga tal förekommer och att samma seed ger samma uppgift.
För KVA kontrolleras också att alla fyra svar A–D förekommer och att ett
"Svar: …" i lösningen stämmer med facit.

NOG-facit avgörs oberoende genom uppräkning: alla tillåtna värden på de okända
prövas, och för (1), (2) och (1)+(2) kontrolleras om frågan får ett entydigt
svar. Alla fem svar (A–E) måste förekomma med minst 10 % var.

Antaganden om heltal måste stå i uppgiftstexten ("n är ett positivt heltal",
"heltal mellan 0 och 30") eller följa av ett sammanhang som mallen anger
(`heltalAvSammanhang`, t.ex. "antal personer") och som står i texten. Annars
räknar testet om facit med decimaltal – och det måste bli samma svar.

DTK-diagram kontrolleras mot datan: testet räknar tillbaka från SVG-geometrin
(stapelhöjder, punkters läge, sektorvinklar) samt tabellceller, kartsträckor,
skalstreck och etiketter, och facit räknas om direkt från datan.

Figurer kontrolleras åt båda hållen: varje tal i en figuretikett måste finnas
i uppgiftstexten (figuren får inte avslöja svaret) och varje mått i texten
(cm, °) måste synas i figuren. Geometriuppgifter måste ha en figur.

## Lägga till en mall

1. Skapa en fil i `js/templates/<delprov>/` som anropar `HP.registerTemplate({...})`
   (se formatet överst i `js/core/engine.js`).
2. Lägg till en `<script>`-tagg i `index.html` (testet larmar om den saknas).
3. Skriv en oberoende kontroll i `test/checkers.js` med mallens id som nyckel.
4. Kör testet och rätta allt som fallerar.

## Struktur

- `js/core/` – slump, bråk, formatering, SVG-figurer, diagram, NOG/DTK-stöd, register, motor
- `js/exam.js` – provgenerator (DTK i diagramgrupper)
- `js/prov.js` – provläget
- `js/templates/` – uppgiftsmallar (XYZ, KVA …)
- `js/progress.js` – progression i localStorage
- `js/app.js` – gränssnittet
- `test/` – kvalitetskontroll
