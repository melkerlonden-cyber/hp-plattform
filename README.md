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

## Smart träning

`js/adaptiv.js` väljer nästa uppgift ur träningshistoriken (reglerna i `REGLER`):

- **Repetition med mellanrum:** en uppgiftstyp man svarat fel på kommer tillbaka
  (ny variant) efter 3 andra uppgifter, och efter första rätt en gång till efter 10.
  Högst varannan uppgift är en repetition.
- **Svaga områden oftare:** vikt = 0,2 + 2 · (1 − behärskning); nya områden får förtur.
- **Nivå per område följer nivåbanan** (bara ett nivåsystem): ca 70 % av uppgifterna
  på nuvarande nivå, 20 % från nivån över (utmaning, ▲) och 10 % från nivån under
  (repetition, ↻). Förklaringsraden säger vilket det är.
- **Tid:** rätt men långsammare än tidsbudgeten för delprovet räknas som ett halvt
  rätt (XYZ/KVA 60 s, NOG 100 s, DTK 115 s, ORD 18 s, MEK 48 s, LÄS/ELF 130 s).

Testet (`node test/run-tests.js adaptiv`) kontrollerar reglerna med egna
värden och att urvalet statistiskt gynnar svaga områden.

**Val innan start** ("Välj och starta"): delprov (ett eller flera), områden
(eller "Mina 3 svagaste"), nivå och antal uppgifter (10, 20, 30 eller obegränsat).

- **Följ banan** (standard): som ovan, 70/20/10 runt nivån per område.
- **Fast nivå 1–5:** alla uppgifter på den nivån i banan, även repetitioner.
- **Intervall, t.ex. 2–4:** banans nivå med variation, men hållen inom intervallet.

Valen sparas per del (Matte/Svenska) och är förvalda nästa gång.
"Återställ till standard" ger alla delprov, följ banan och obegränsat antal.
Under passet visas valen kort överst, med en knapp för att ändra dem.
Repetitioner, "Prova en liknande" och uppdateringar av banan fungerar som vanligt
i alla lägen, men håller sig inom valen. Testet: `node test/run-tests.js smartval`.

## Genomgångar

En genomgång per område (`js/genomgangar/`) plus strategi för KVA och NOG.
Varje genomgång har vardagsexempel, korta steg, "Testa själv" mitt i, en regel
i en ruta, vanliga fällor, tre avslutande frågor och en knapp för att träna.

Testet (`node test/run-tests.js genomgang`) kontrollerar att

- alla räknade värden stämmer (oberoende kontroll i `test/genomgang-kontroller.js`)
- varje tal i texten – även dolda svar och figurer – är indata eller ett
  kontrollerat värde i exakt form (inga handskrivna tal)
- genomgången håller även med en andra datamängd (`variant`), så att
  handskrivna tal upptäcks
- stilen följs: högst 3 meningar och 300 tecken per stycke
- varje område med mallar har en genomgång och varje uppgift får en länk

## Fel → förstå → gör om

Efter ett fel svar i träningen (inte i provläget) visas "Så här löser du": två till
fyra steg ur uppgiftens egen lösning, med uppgiftens egna tal, och en rad om just
det misstag svaret motsvarar ("Du valde C – men (1) räcker redan själv"). Knappen
"Prova en liknande" (tangent L) ger en uppgift ur samma mall och nivå med nytt
innehåll – för verbala delprov aldrig samma ord eller fråga igen. Rätt på den →
uppgiftstypen kommer tillbaka som kontroll om ca 10 uppgifter. Fel igen → en
lättare variant (nivå −1, om den finns) och en tydlig länk till genomgången.
Logiken finns i `js/omtag.js`, testerna i `test/omtag-tester.js`.

**Känn igen typen.** Kombinatorikuppgifter visar först byt plats-testet, före
uträkningen och med uppgiftens egna exempel: byt plats på två av de valda – blir det
ett annat utfall (kod, ordförande/sekreterare) spelar ordningen roll och man delar
inte; blir det samma utfall (grupp, handskakning) delar man med antalet ordningar.
Testet (`node test/run-tests.js losning`) har en egen tabell över vilka typer som
är ordnade och vad man delar med, och kontrollerar att exemplet kommer ur uppgiften.

**Snabbväg (HP).** När en snabb HP-väg finns visas den först, märkt "Snabbväg (HP)",
och den fullständiga uträkningen efteråt: testa svarsalternativen bakvänt (linjära
ekvationer, parentesekvationer, pris före en procentförändring), balansmetoden för
medelvärde och saknat tal, överslag och uteslutning (sammanvägt medelvärde) och för
KVA att förenkla båda sidor lika (kvadrerings-/konjugatregeln med tal, procent av).
En snabbväg visas bara om den fungerar för just den uppgiften – t.ex. inte om ett
alternativ är ett bråk som inte går att pröva i huvudet, om ett mellanled skulle
behöva avrundas, eller om överslaget lämnar mer än ett alternativ.
`test/snabbvag-kontroller.js` räknar om varje snabbväg med samma tal (sätter själv in
alternativen, räknar avvikelserna, gör uteslutningen), kontrollerar att varje tal i
texten är ett omräknat tal och att typerna i `TACKNING` faktiskt får en snabbväg.

**Räknade värden i text.** `test/aritmetik-kontroll.js` räknar om varje talkedja
("a · b + c = d", även med bråk, potenser och procent) i lösningar, snabbvägar,
"Känn igen typen", felförklaringar och genomgångar – drygt 24 000 uträkningar per
körning. Facitkontrollen ser bara rätt svar; den här ser varje mellanled. Motexempel
i lösningar kontrolleras mot uppgiftens villkor. Inga räknade värden får skrivas in
för hand i mallarna: exempel som "n = 3: 3² = 9 > 2³ = 8" räknas fram i koden.

## Nivåbanor

Varje område har en bana med nivå 1–5 (`js/banor.js`). En nivå är klar vid minst
5 godkända av de senaste 6 försöken på nivån, varav minst 2 i rad. Godkänt = rätt,
tillräckligt svår uppgift och inom delprovets tidsbudget.

| Nivå | Uppgifternas svårighet | Tid |
|---|---|---|
| 1 | lätt | inom tidsbudgeten |
| 2 | medel | inom tidsbudgeten |
| 3 | medel | inom 75 % av budgeten |
| 4 | svår HP-uppgift (mallnivå 4) | inom tidsbudgeten |
| 5 | svår HP-uppgift (mallnivå 4) | inom 75 % av budgeten |

Banan räknas fram ur den sparade historiken, så befintlig statistik ger
startnivån och inget sparat ändras. Den visas vid områdesvalet, i statistiken och
på genomgångens sista kort; "Nivå klar!" visas kort när en nivå klaras.
Mallar utan nivå 4 kräver sin högsta nivå på banans nivå 4–5.

## Kalibrering mot riktiga HP

Mallarnas nivåer motsvarar: 1 = lätt, 2 = medel, 3 = medelsvår HP-uppgift,
4 = svår HP-uppgift. Nivå 3 och 4 i de kalibrerade mallarna kombinerar 2–3 begrepp
och har fällor i skrivsättet (10⁻³ mot (−10)³, −2⁴ mot (−2)⁴, a⁻¹ när 0 < a < 1,
bråk med variabler), KVA-geometri med minimal information (bara ett förhållande
mellan sidor → triangelolikheten) och XYZ-uppgifter där svarsalternativen är grafer.
NOG har ett område för logik (vem fick vilken post, vilka tre av fem fick medalj) –
2–3 av 6 NOG-uppgifter i riktiga prov är sådana. Facit räknas fram genom att gå
igenom alla möjliga fördelningar, och testet gör samma uppräkning med egen kod.

Mallar med nivå 4: XYZ potenser, bråk med variabler och välj rätt graf; KVA
potenser, geometri och algebra; NOG logik. Övriga områden har ännu sin nivå 3 som
högsta nivå.

**Mallversioner.** Sparade prov återskapas från (mall, nivå, seed). En mall som
ändras får `version: 2` och läser `version` i `generate(rng, niva, { version })`;
provreferenser sparar versionen (`v`), och referenser utan `v` är version 1.
`test/fixtures/mall-v1.json` har fingeravtryck av version 1 för alla kvantitativa
mallar, och `test/mallversioner.js` kräver att version 1 är oförändrad och att gamla
prov återskapas som version 1. Kör `node test/mallversioner.js spara` bara när en ny
mall läggs till – aldrig för att få en ändrad mall att passera.

## Matte och Svenska

Plattformen är uppdelad i två delar som man växlar mellan högst upp:
**Matte** (XYZ, KVA, NOG, DTK) och **Svenska** (ORD, LÄS, MEK, ELF). Träning,
smart träning, prov, genomgångar och statistik visar bara den valda delen;
statistiksidan har dessutom en översikt för hela provet. Indelningen finns i
`js/core/delar.js`.

Uppdelningen är bara ett filter vid visning: sparad statistik
(`hp-plattform:v1`) och provhistorik (`hp-plattform:prov:v1`) har samma
format som förut. `test/lagring-tester.js` kontrollerar att gammal data läses
oförändrad, att läsning per del aldrig skriver något och att delarna summerar
till helheten.

## Verbalt: ORD

Ordbanken (`js/data/ord-*.js`, minst 500 ord) är skriven för plattformen. Varje ord
har betydelse, ordklass, exempelmening, svårighet 1–3 och fyra handskrivna
distraktorer med förklaring. Ord att dubbelkolla mot SO (svenska.se) är märkta
`osaker: true` med en notering:

    node -e "global.HP={};require('./js/core/ordbank.js');for(const f of require('fs').readdirSync('js/data'))require('./js/data/'+f);HP.ordbank.lista.filter(p=>p.osaker).forEach(p=>console.log(p.ord+': '+p.not))"

**Blindtest.** En separat agent som inte ser facit svarar på alla uppgifter.
Svaren sparas i `test/blindtest/ORD.json` med en hash av uppgiften. Testerna
kräver att varje uppgift har ett blindsvar som är rätt och säkert – ändras en
uppgift måste den blindtestas igen:

    node test/blindtest/blindtest.js status ORD
    node test/blindtest/blindtest.js fragor ORD fragor.txt      # bara nya/ändrade
    node test/blindtest/blindtest.js importera ORD svar.json fragor.txt.nr.json

**Ordkort** (`js/ordkort.js`): Leitner-lådor 1–5. Kunde → en låda upp, kunde
inte → låda 1. Nästa ord väljs med vikt efter lådan (låda 1 oftast) och högst 5
nya ord är på gång samtidigt.

## Verbalt: LÄS

Textbanken (`js/data/las/`) har 38 sakprosatexter (94 frågor, varav 20 huvudbudskap och 17 slutsats) på 300–900 ord inom samhälle,
historia, naturvetenskap, ekonomi, psykologi och kultur, med 2–4 frågor per
text. Frågetyperna är huvudbudskap, detaljer, slutsatser, syfte och hållning
samt ord i sammanhanget. Varje fråga har en förklaring, ett ordagrant citat ur
texten som belägg och en förklaring till varför varje felaktigt alternativ är fel.

**Dubbelt blindtest.** En agent som läser texten måste svara rätt och säkert.
En annan agent ser bara frågorna, utan text, och får inte vara säker på rätt
svar – annars går frågan att besvara utan att läsa. Frågor som läckte togs
bort i stället för att fakta ändrades; texter som bygger på en påhittad studie är
märkta som fiktiva. Huvudbudskap- och slutsatsfrågor har minst två lika nyanserade
alternativ, där bara ett stämmer med textens argument.

    node test/blindtest/blindtest.js status LÄS
    node test/blindtest/blindtest.js fragor LÄS fragor.txt                   # med text
    node test/blindtest/blindtest.js fragor LÄS utan.txt --alla --utan-text  # utan text
    node test/blindtest/blindtest.js importera LÄS svar.json fragor.txt.nr.json [--utan-text]

I provet kommer frågorna till en text i följd, och en text med flera frågor delas
aldrig upp så att bara en av dem kommer med.
Läsläget (Svenska → Läsförståelse) visar en hel text med alla dess frågor. På
mobil växlar man mellan text och frågor utan att tappa läsplatsen, och "Visa i
texten" markerar belägget.

## Verbalt: MEK

Uppgiftsbanken (`js/data/mek/`) har 64 egna uppgifter med 1–3 luckor och fyra
alternativ, 16 av varje typ: sambandsord, logiska motsatser, flera luckor och
ord och nyanser. Varje uppgift har en förklaring till rätt svar och en till varje
felaktigt alternativ. Blindtestad: alla 64 rätt och säkra (två omformulerades efter
första rundan).

    node test/blindtest/blindtest.js status MEK

## Verbalt: ELF

Textbanken (`js/data/elf/`) har 22 egna engelska texter med 47 frågor (9 huvudbudskap, 9 slutsats): korta
texter med en fråga (80–300 ord), lucktexter med flera luckor och längre texter
(220–900 ord) med 2–4 frågor. Frågetyperna är desamma som i LÄS plus lucktext.
Frågor och alternativ är på engelska; förklaringar på svenska, och varje text har
en ordlista med svåra engelska ord (visas i lösningen). Samma bank och mallar som
LÄS (`HP.skapaTextbank`), så läsläge, "Så här löser du" och "Prova en liknande"
fungerar likadant.

Dubbelt blindtest som LÄS: alla 47 rätt och säkra med text, ingen säker och rätt utan
text. Frågor som gick att lösa utan text (ofta för att de byggde på kända studier)
togs bort eller skrevs om.

    node test/blindtest/blindtest.js status ELF
    node test/blindtest/blindtest.js fragor ELF utan.txt --alla --utan-text --isolerad

## Provpass

- **Kvantitativt provpass**: 12 XYZ, 10 KVA, 6 NOG, 12 DTK på 55 minuter.
- **Verbalt provpass**: 10 ORD, 10 LÄS, 10 MEK, 10 ELF på 55 minuter.
- **Helt prov**: kvantdelen och den verbala delen, 55 minuter vardera, med en valfri
  paus emellan som på HP. Tid som blir över förs inte över, och efter pausen går det
  inte att gå tillbaka till kvantdelen. Pausklockan startar när kvantdelen avslutas
  (eller tiden tar slut) och nästa del startar först på knapptryck; pausen sparas om
  sidan laddas om. Syns under både Matte och Svenska; resultatet visas per delprov.

## Riktiga prov

Provvyn har en sektion "Riktiga prov" med länkar till UHR:s gamla högskoleprov,
facit och normering på studera.nu (översiktssidan, senaste provet och hur resultatet
räknas fram), och en kort text om hur man jämför svårigheten: andel rätt per delprov
på ett riktigt provpass mot samma provpass här. Bara länkar – inget provinnehåll
kopieras in i appen. `test/kallor-tester.js` kräver att länkarna går till
studera.nu/hogskoleprov, öppnas i ny flik och att sektionen inte innehåller provfrågor.

## Riktiga texter (extra)

Läsläget har en extrasektion "Riktiga texter" under appens egna texter. Den ersätter
ingenting: texterna ligger i egna banker (`HP.riktiga.las`, `HP.riktiga.elf`), ingår inte
i träning, prov eller statistik och registrerar inga mallar. Frågorna är våra egna.

- **The Conversation (ELF), CC BY-ND 4.0.** Tre hela artiklar, oförändrade och
  oförkortade, med författare och institution, datum, länk till originalet, licenslänk,
  raden "This article is republished from The Conversation …" och deras sidräknare
  (en 1×1-bild som hämtas från The Conversation när texten visas, krav enligt
  theconversation.com/republishing-guidelines). Bilderna ingår inte. Få artiklar, ingen
  systematisk återpublicering och ingenting säljs separat.
- **Wikipedia (LÄS), CC BY-SA 4.0.** Förkortade: utvalda stycken återges ordagrant i
  ursprunglig ordning. Under texten står källan, en länk till exakt version (oldid) och
  till historiken (författarna), att texten är bearbetad och hur, och att den bearbetade
  texten har samma licens.

Texterna importeras med `node verktyg/importera-riktiga-texter.js <katalog>`, som skriver
`js/data/riktiga/texter.js` med en kontrollsumma över rubrik och text. Redigera aldrig
texterna för hand: `test/kallor-tester.js` larmar om texten ändrats, om källa, licens,
räknare eller bearbetningsnotis saknas, om mer än fem Conversation-artiklar används eller
om texterna läckt in i appens egna banker. Frågorna blindtestas med och utan text
(`LÄS-R`, `ELF-R` i `test/blindtest/`). Vid första blindtestet gick 6 av 19 frågor att
besvara utan texten (2 Wikipedia, 4 The Conversation); de togs bort.

> **Om appen någon gång blir betald måste licensvillkoren granskas igen.**
> The Conversations villkor tillåter inte att artiklarna säljs separat, och både
> CC BY-ND och CC BY-SA ska prövas mot den nya användningen innan något tas betalt.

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
- `js/adaptiv.js` – smart träning
- `js/genomgangar/`, `js/genomgang-ui.js` – genomgångar
- `js/templates/` – uppgiftsmallar (XYZ, KVA, NOG, DTK, ORD, LÄS, MEK, ELF)
- `js/core/delar.js` – delarna Matte och Svenska
- `js/core/ordbank.js`, `js/data/` – ordbanken för ORD
- `js/ordkort.js`, `js/ordkort-ui.js` – ordkort
- `js/core/lasbank.js`, `js/data/las/`, `js/templates/las/`, `js/las-ui.js` – LÄS
- `js/core/mekbank.js`, `js/data/mek/`, `js/templates/mek/` – MEK
- `js/data/elf/`, `js/templates/elf/` – ELF (textbanken i `js/core/lasbank.js`)
- `test/blindtest/` – blindtest av verbala uppgifter
- `js/progress.js` – progression i localStorage
- `js/app.js` – gränssnittet
- `test/` – kvalitetskontroll
