/* MEK – sambandsord. Skrivet för plattformen. */
HP.mekbank.lagg([
  {
    id: 'mek-s01', typ: 'samband', svarighet: 1,
    text: 'Undersökningen var liten och genomfördes under kort tid. ___ bör resultaten tolkas med försiktighet.',
    ratt: ['Därför'],
    forklaring: 'Andra meningen är en följd av den första: en liten och kort undersökning ger skäl till försiktighet.',
    fel: [
      [['Däremot'], 'Däremot markerar en motsats, men det finns ingen motsats mellan meningarna.'],
      [['Trots detta'], 'Trots detta antyder att försiktighet vore oväntat, men den är tvärtom en följd.'],
      [['Dessutom'], 'Dessutom lägger till en ny uppgift, men meningen drar en slutsats av den förra.'],
    ],
  },
  {
    id: 'mek-s02', typ: 'samband', svarighet: 1,
    text: 'Kommunen satsade stora pengar på nya cykelbanor. ___ minskade inte antalet bilresor nämnvärt.',
    ratt: ['Trots det'],
    forklaring: 'Satsningen borde ha minskat bilresorna, men det skedde inte – ett oväntat resultat som kräver ett motsägande sambandsord.',
    fel: [
      [['Följaktligen'], 'Följaktligen anger en följd, men att bilresorna inte minskade är ingen följd av satsningen.'],
      [['Därmed'], 'Därmed anger också en följd och passar inte när resultatet går emot förväntan.'],
      [['Eftersom'], 'Eftersom inleder en orsak och kan inte stå så här i början av en huvudsats.'],
    ],
  },
  {
    id: 'mek-s03', typ: 'samband', svarighet: 1,
    text: 'Romanen fick strålande recensioner, ___ den sålde förvånansvärt dåligt.',
    ratt: ['men'],
    forklaring: 'Goda recensioner och dålig försäljning står i motsats till varandra, och men binder ihop två huvudsatser med motsatt innehåll.',
    fel: [
      [['och därför'], 'Dålig försäljning är ingen följd av strålande recensioner.'],
      [['eftersom'], 'Recensionerna är inte orsaken till den dåliga försäljningen.'],
      [['varför'], 'Varför anger en följd, vilket inte passar mellan två motsatta påståenden.'],
    ],
  },
  {
    id: 'mek-s04', typ: 'samband', svarighet: 2,
    text: 'Forskaren hävdar inte att teorin är fel, ___ att den behöver kompletteras.',
    ratt: ['utan'],
    forklaring: 'Efter ett nekat led ("inte att teorin är fel") används utan för att ange vad som gäller i stället.',
    fel: [
      [['men'], 'Men används inte för att ersätta ett nekat led; efter "inte …" krävs utan.'],
      [['eller'], 'Eller anger ett alternativ, men forskaren hävdar det andra ledet, inte något av två.'],
      [['och'], 'Och skulle betyda att forskaren inte hävdar något av leden, vilket inte är meningen.'],
    ],
  },
  {
    id: 'mek-s05', typ: 'samband', svarighet: 2,
    text: 'Många tror att vargen är farlig för människor. ___ är risken för angrepp mycket liten.',
    ratt: ['I själva verket'],
    forklaring: 'Andra meningen rättar en vanlig föreställning, och i själva verket markerar hur det verkligen förhåller sig.',
    fel: [
      [['Följaktligen'], 'Att risken är liten följer inte av att många tror att vargen är farlig.'],
      [['Av den anledningen'], 'Folks tro är inte anledningen till att risken är liten.'],
      [['På samma sätt'], 'Meningarna säger motsatta saker, inte samma sak.'],
    ],
  },
  {
    id: 'mek-s06', typ: 'samband', svarighet: 1,
    text: 'Elpriserna steg kraftigt under vintern, ___ många hushåll sänkte inomhustemperaturen.',
    ratt: ['vilket ledde till att'],
    forklaring: 'De höga priserna är orsaken till att hushållen sänkte temperaturen.',
    fel: [
      [['trots att'], 'Trots att anger en motsats, men det är logiskt att spara när priset stiger.'],
      [['eftersom'], 'Eftersom vänder på orsakssambandet: priserna steg inte för att hushållen sänkte värmen.'],
      [['innan'], 'Innan anger en tidsordning som inte stämmer – hushållen reagerade på prisökningen.'],
    ],
  },
  {
    id: 'mek-s07', typ: 'samband', svarighet: 2,
    text: 'Teorin har kritiserats hårt i flera decennier. ___ används den fortfarande flitigt i undervisningen.',
    ratt: ['Likväl'],
    forklaring: 'Att den används trots hård kritik är oväntat; likväl betyder ändå.',
    fel: [
      [['Således'], 'Således anger en slutsats, men flitig användning följer inte av hård kritik.'],
      [['Därigenom'], 'Därigenom anger ett medel eller en följd, vilket inte passar här.'],
      [['Med andra ord'], 'Med andra ord inleder en omformulering, men meningarna säger olika saker.'],
    ],
  },
  {
    id: 'mek-s08', typ: 'samband', svarighet: 2,
    text: 'Det är inte säkert att åtgärden fungerar. Den är ___ värd att pröva, eftersom kostnaden är låg.',
    ratt: ['ändå'],
    forklaring: 'Osäkerheten talar emot åtgärden, men den låga kostnaden gör den ändå värd att pröva.',
    fel: [
      [['knappast'], 'Knappast säger emot motiveringen att kostnaden är låg.'],
      [['alltså'], 'Alltså skulle göra osäkerheten till ett skäl att pröva, vilket är ologiskt.'],
      [['sällan'], 'Sällan passar inte med en enskild åtgärd och säger emot motiveringen.'],
    ],
  },
  {
    id: 'mek-s09', typ: 'samband', svarighet: 1,
    text: 'Utredningen föreslår högre skatt på flygresor. ___ föreslås att tågtrafiken byggs ut.',
    ratt: ['Dessutom'],
    forklaring: 'Andra meningen lägger till ännu ett förslag; dessutom anger ett tillägg.',
    fel: [
      [['Däremot'], 'Däremot anger en motsats, men förslagen drar åt samma håll.'],
      [['Trots detta'], 'Det finns inget motsägande i att föreslå båda åtgärderna.'],
      [['I stället'], 'I stället skulle betyda att tågsatsningen ersätter skatten, men båda föreslås.'],
    ],
  },
  {
    id: 'mek-s10', typ: 'samband', svarighet: 1,
    text: 'Ju mer tid eleverna fick för läxorna, ___ blev resultaten.',
    ratt: ['desto bättre'],
    forklaring: 'Konstruktionen ju … desto anger att två saker ökar tillsammans.',
    fel: [
      [['så bättre'], 'Efter ju ska det stå desto, inte så.'],
      [['ändå bättre'], 'Ändå anger en motsats och passar inte i ju … desto-konstruktionen.'],
      [['allt bättre'], 'Allt bättre används utan ju, till exempel "resultaten blev allt bättre".'],
    ],
  },
  {
    id: 'mek-s11', typ: 'samband', svarighet: 3,
    text: 'Bolaget redovisade en vinst, ___ betydligt mindre än analytikerna hade väntat sig.',
    ratt: ['om än'],
    forklaring: 'Om än betyder även om och lägger till en inskränkning: det var en vinst, fast en liten.',
    fel: [
      [['därför'], 'Därför anger en följd, men att vinsten var liten är ingen följd av att den redovisades.'],
      [['såsom'], 'Såsom inleder en jämförelse eller ett exempel, vilket inte passar här.'],
      [['följaktligen'], 'Följaktligen anger en slutsats, men det finns ingen slutsats att dra.'],
    ],
  },
  {
    id: 'mek-s12', typ: 'samband', svarighet: 3,
    text: 'Han är inte särskilt pratsam. Han är ___ inte otrevlig.',
    ratt: ['för den sakens skull'],
    forklaring: 'För den sakens skull betyder "på grund av det": att han är tystlåten gör honom inte otrevlig.',
    fel: [
      [['därför'], 'Därför skulle göra tystlåtenheten till en orsak till att han inte är otrevlig.'],
      [['alltså'], 'Alltså drar en slutsats som inte följer av den första meningen.'],
      [['följaktligen'], 'Följaktligen anger en följd, men det finns ingen sådan.'],
    ],
  },
  {
    id: 'mek-s13', typ: 'samband', svarighet: 3,
    text: 'Avtalet gäller i två år, ___ någon av parterna säger upp det dessförinnan.',
    ratt: ['såvida inte'],
    forklaring: 'Såvida inte anger ett undantag: avtalet gäller två år om det inte sägs upp tidigare.',
    fel: [
      [['eftersom'], 'En uppsägning kan inte vara orsaken till att avtalet gäller i två år.'],
      [['därför att'], 'Därför att anger också en orsak och ger ingen mening här.'],
      [['även om'], 'Även om skulle betyda att avtalet gäller trots en uppsägning, vilket är ologiskt.'],
    ],
  },
  {
    id: 'mek-s14', typ: 'samband', svarighet: 2,
    text: 'Många arter har gynnats av de mildare vintrarna. ___ har andra arter fått det svårare.',
    ratt: ['Samtidigt'],
    forklaring: 'Samtidigt ställer två skilda följder av samma förändring bredvid varandra.',
    fel: [
      [['Därför'], 'Att vissa arter gynnas är inte orsaken till att andra får det svårare.'],
      [['Med andra ord'], 'Meningarna säger olika saker, så det är ingen omformulering.'],
      [['Till exempel'], 'Andra meningen är inget exempel på den första.'],
    ],
  },
  {
    id: 'mek-s15', typ: 'samband', svarighet: 1,
    text: 'Hon hade tränat inför loppet i flera månader. ___ var hon nervös när startskottet gick.',
    ratt: ['Ändå'],
    forklaring: 'Lång träning borde göra henne trygg, så nervositeten är oväntad; ändå markerar motsatsen.',
    fel: [
      [['Därför'], 'Nervositeten är ingen följd av den långa träningen.'],
      [['Med tanke på det'], 'Uttrycket gör träningen till ett skäl att vara nervös, vilket är ologiskt.'],
      [['Till exempel'], 'Nervositeten är inget exempel på träningen.'],
    ],
  },
  {
    id: 'mek-s16', typ: 'samband', svarighet: 2,
    text: 'Läkemedlet rekommenderas för de flesta patienter, ___ det i sällsynta fall kan ge biverkningar.',
    ratt: ['även om'],
    forklaring: 'Även om anger en inskränkning: rekommendationen gäller trots risken för biverkningar.',
    fel: [
      [['eftersom'], 'Biverkningar är inget skäl att rekommendera läkemedlet.'],
      [['så att'], 'Så att anger ett syfte eller en följd, vilket inte passar.'],
      [['för att'], 'Biverkningarna är inte syftet med rekommendationen.'],
    ],
  },
]);
