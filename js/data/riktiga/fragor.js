/*
 * Frågor till de riktiga texterna (js/data/riktiga/texter.js). Texterna är
 * andras (se källa och licens under varje text); frågorna är skrivna för plattformen.
 * Texterna får inte ändras här – bara frågor, nivå, ämne och ordlista läggs till.
 */
(function (root) {
  'use strict';
  const HP = root.HP;
  const T = HP.riktigaTexter;
  const lagg = (bank, id, extra) => bank.lagg({ ...T[id], ...extra });

  // ---------- ELF: The Conversation (hela artiklar, oförändrade) ----------
  lagg(HP.riktiga.elf, 'tc-santa', {
    amne: 'psykologi',
    svarighet: 2,
    ordlista: [['captivated', 'fängslad, förtrollad'], ['dismissive', 'avfärdande'], ['perspective-taking', 'förmåga att se ur andras synvinkel'], ['milestone', 'milstolpe'], ['nuance', 'nyans'], ['modelling', 'att visa genom att själv göra (vara förebild)']],
    fragor: [
      {
        typ: 'huvudbudskap',
        fraga: 'What is the main message of the text?',
        ratt: 'Disagreements about Santa can be used to build empathy and respect for other beliefs',
        forklaring: 'Författarna föreslår att situationerna ses som ett tillfälle att stödja barnens sociala och emotionella utveckling – empati, att se andras perspektiv och respekt för andras tro.',
        belagg: 'it might help to think about these situations as an opportunity to support children’s social and emotional development',
        fel: [
          ['Disagreements about Santa should be settled by telling every child the truth', 'Texten säger inte att alla barn ska få veta sanningen; den betonar att olika familjer har olika traditioner.'],
          ['Disagreements about Santa are best avoided by keeping older children apart from younger ones', 'Texten föreslår samtal om hur småsyskon kan känna sig, inte att barnen ska hållas isär.'],
          ['Disagreements about Santa show that young children cannot yet understand other beliefs', 'Texten säger tvärtom att barn runt fyra års ålder börjar förstå att andra kan tro annorlunda.'],
        ],
      },
      {
        typ: 'syfte',
        fraga: 'Why do the authors quote a parent saying “Ollie has no idea what he’s talking about! I’ve seen Santa myself!”?',
        ratt: 'As an example of an instinctive reaction they advise against',
        forklaring: 'Citatet visar hur föräldrar instinktivt vill återställa magin. Direkt efteråt skriver författarna att vuxna bör vara stödjande snarare än avfärdande.',
        belagg: 'highlights the importance of adults being supportive, rather than dismissive',
        fel: [
          ['As an example of how parents can keep the magic alive kindly', 'Författarna presenterar inte reaktionen som bra – de skriver att man bör vara stödjande i stället för avfärdande.'],
          ['As evidence from their research that children believe their parents', 'Citatet är ett påhittat exempel på en förälders reaktion, inte ett forskningsresultat.'],
          ['As an example of an honest answer that respects the child', 'Reaktionen avfärdar det andra barnet och barnets känslor; författarna föreslår i stället att lyssna.'],
        ],
      },
      {
        typ: 'slutsats',
        fraga: 'What do the authors conclude about the conversations they describe?',
        ratt: 'Their value goes beyond the question of Santa and Christmas',
        forklaring: 'Sista avsnittet säger att samtalen kan sträcka sig bortom julen, eftersom familjer firar på olika sätt eller inte alls.',
        belagg: 'These conversations can extend beyond Christmas.',
        fel: [
          ['Their value depends on whether the family believes in Santa', 'Texten säger tvärtom att samtalen är värdefulla oavsett hur familjen gör med tomten.'],
          ['They work better as planned lessons than in everyday life', 'Texten säger att lärandet ofta sker naturligt i vardagen snarare än i planerad undervisning.'],
          ['They should wait until children stop believing in Santa', 'Det står inte; samtalen föreslås både när barn tror och när de börjar tvivla.'],
        ],
      },
    ],
  });

  lagg(HP.riktiga.elf, 'tc-immun', {
    amne: 'naturvetenskap',
    svarighet: 2,
    ordlista: [['innate', 'medfödd'], ['adaptive', 'anpassningsbar, förvärvad'], ['diminish', 'minska, avta'], ['severity', 'svårighetsgrad'], ['immunosenescence', 'immunförsvarets åldrande'], ['adjuvant', 'tillsats som förstärker immunsvaret']],
    fragor: [
      {
        typ: 'syfte',
        fraga: 'Why does the author mention their own work in the third paragraph?',
        ratt: 'To explain why they are interested in how the body fights infection',
        forklaring: 'Författaren presenterar sig som lärare i biomedicin som forskar om infektionssjukdomar och är intresserad av vad som händer i kroppen vid en infektion.',
        belagg: 'I’m interested in what happens inside our bodies when we encounter an infection',
        fel: [
          ['To present new results from their own laboratory', 'Inga egna resultat redovisas i texten.'],
          ['To question the advice given by health authorities', 'Texten hänvisar tvärtom till en vägledning från en hälsomyndighet utan att ifrågasätta den.'],
          ['To explain why they caught flu two winters in a row', 'Exemplet med influensa två vintrar i rad riktar sig till läsaren ("If you’ve ever …"), inte till författaren själv.'],
        ],
      },
      {
        typ: 'slutsats',
        fraga: 'What can be concluded from the text about immune memory?',
        ratt: 'It may not stop a new infection but can still make the illness milder',
        forklaring: 'Texten säger att immunminnet inte alltid förhindrar en ny infektion, men att det ändå kan hjälpa kroppen att bekämpa viruset och minska hur sjuk man blir.',
        belagg: 'it can still help our bodies fight the virus and reduce the severity of illness',
        fel: [
          ['It protects us fully as long as we have been infected before', 'Texten förklarar tvärtom varför vi kan bli sjuka igen trots tidigare infektioner.'],
          ['It is of little use against viruses that change over time', 'Texten säger att minnet ändå kan lindra sjukdomen, även om viruset har förändrats.'],
          ['It becomes stronger the older we get', 'Texten säger att immunförsvaret ofta blir svagare med åldern.'],
        ],
      },
    ],
  });

  lagg(HP.riktiga.elf, 'tc-medicin', {
    amne: 'naturvetenskap',
    svarighet: 3,
    ordlista: [['palatable', 'smaklig, lätt att få i sig'], ['formulation', 'beredning, sammansättning'], ['microencapsulation', 'mikroinkapsling'], ['aftertaste', 'eftersmak'], ['persistent', 'ihållande, bestående'], ['therapeutic effect', 'behandlande verkan']],
    fragor: [
      {
        typ: 'huvudbudskap',
        fraga: 'What is the main point of the text?',
        ratt: 'Bitterness is hard to remove because it usually comes from the active ingredient',
        forklaring: 'Huvudtanken är att den beska smaken oftast kommer från själva läkemedlet, som inte kan tas bort utan att effekten försvinner. Därför måste smaken döljas på olika sätt.',
        belagg: 'the medicine itself is often the source of the bitter taste',
        fel: [
          ['Bitterness is usually added on purpose to stop medicines being mistaken for sweets', 'Texten säger att den beska smaken inte är en avsiktlig säkerhetsfunktion, även om den kan minska förväxling.'],
          ['Bitterness is mostly caused by the sweeteners used to improve the taste', 'Sötningsmedel kan ge egen eftersmak, men texten säger att det oftast är det aktiva ämnet som är beskt.'],
          ['Bitterness could easily be removed, but manufacturers avoid the cost', 'Texten säger tvärtom att företagen lägger mycket tid och pengar på att förbättra smaken.'],
        ],
      },
      {
        typ: 'detalj',
        fraga: 'Why are medicines for young children especially hard to make taste better?',
        ratt: 'They are often liquids, so the medicine touches the tongue directly',
        forklaring: 'Barn under sex år har ofta svårt att svälja tabletter, så deras läkemedel är ofta flytande. Då kommer läkemedlet i direkt kontakt med tungan och smaken blir svårare att dölja.',
        belagg: 'this makes it much harder to disguise the active ingredient’s flavour because the medicine comes into direct contact with the tongue',
        fel: [
          ['Children have more bitter taste receptors than adults', 'Det står inget om att barn har fler smakreceptorer.'],
          ['Flavourings may not be used in medicines for children', 'Texten säger tvärtom att smakämnen som jordgubb och apelsin ofta används.'],
          ['Children need stronger doses than adults do', 'Texten säger inget om att barn behöver starkare doser.'],
        ],
      },
      {
        typ: 'slutsats',
        fraga: 'Why, according to the text, can’t medicines simply be made to taste like sweets?',
        ratt: 'Medicines must also stay stable and release the right dose at the right speed',
        forklaring: 'Läkemedel måste uppfylla många krav utöver smak: vara stabila vid förvaring, ge en exakt dos och frisätta det aktiva ämnet i rätt takt.',
        belagg: 'They need to remain stable during storage, deliver an accurate dose and release the active ingredient at the right speed once taken.',
        fel: [
          ['Medicines that taste like sweets are banned by regulators', 'Texten nämner inget förbud.'],
          ['Patients tend to trust medicines more when they taste bitter', 'Texten säger tvärtom att dålig smak kan få patienter att låta bli att ta läkemedlet.'],
          ['Sweet flavours make the active ingredient taste more bitter', 'Texten säger att jordgubb och apelsin används just för att motverka besk smak.'],
        ],
      },
    ],
  });

  // ---------- LÄS: Wikipedia (förkortade, CC BY-SA) ----------
  lagg(HP.riktiga.las, 'wp-kolmila', {
    amne: 'historia',
    svarighet: 2,
    fragor: [
      {
        typ: 'detalj',
        fraga: 'Varför fick resmilan sitt stora genombrott i slutet av 1800-talet?',
        ratt: 'Den passade för klent virke och var enklare att bygga',
        forklaring: 'Texten anger två skäl: resmilan var lämplig för klena virkesdimensioner, som blev kvar när det bästa virket gick till sågverk, och den var enklare att bygga.',
        belagg: 'detta skedde främst för att den var lämplig för klena virkesdimensioner',
        fel: [
          ['Den infördes då av vallonerna', 'Vallonerna införde resmilan redan under 1600-talet; genombrottet kom långt senare.'],
          ['Den gav mer tjära än liggmilan', 'Texten jämför inte milorna i fråga om tjära.'],
          ['Den behövde inte övervakas dag och natt', 'Texten säger att milan måste övervakas dag och natt av kolare.'],
        ],
      },
      {
        typ: 'detalj',
        fraga: 'Hur är det enligt texten lättast att hitta en gammal kolbotten i skogen?',
        ratt: 'Genom att leta efter en smal ränna eller gropar runt den',
        forklaring: 'Vegetationen kan ibland avvika, men texten säger att det är lättare att se kolbottnen om man letar efter rännan eller groparna runt den.',
        belagg: 'Lättare är det att se kolbottnen om man är uppmärksam på att det runt kolbottnen brukar gå en smal ränna',
        fel: [
          ['Genom att leta efter växtlighet som skiljer sig från omgivningen', 'Det kan underlätta ibland, men texten säger att rännan eller groparna gör det lättare.'],
          ['Genom att leta efter rester av rektangulära stenmurar', 'Rektangulära kolbottnar kommer från liggmilor, men texten nämner inga stenmurar.'],
          ['Genom att leta efter högar av aska och sand', 'Det nämns inte som kännetecken för en kolbotten.'],
        ],
      },
    ],
  });

  lagg(HP.riktiga.las, 'wp-flottning', {
    amne: 'historia',
    svarighet: 3,
    fragor: [
      {
        typ: 'huvudbudskap',
        fraga: 'Vilket påstående sammanfattar bäst texten?',
        ratt: 'Flottningen var länge ett viktigt transportsätt men lämnade skadade vattendrag efter sig',
        forklaring: 'Texten beskriver flottningens framväxt och betydelse för transporterna, hur den upphörde och vilka miljöskador den orsakade.',
        belagg: 'Idag läggs mångmiljonbelopp på återställning av samma vattendrag för att få tillbaka levande vattendrag.',
        fel: [
          ['Flottningen var länge ett viktigt transportsätt men upphörde på grund av miljöskadorna', 'Texten säger att flottningen upphörde för att virket blev klenare och lastbil billigare, inte på grund av miljöskadorna.'],
          ['Flottningen kom igång i stor skala först när sågverken behövde virke på 1700-talet', 'Texten säger att flottningen kom igång i större skala redan under 1300- och 1400-talet, kopplad till gruvdriften.'],
          ['Flottningen var lönsam ända tills Klarälven avlystes som flottled 1997', 'Flottningen avslutades på de flesta håll under 1960–1980-talen eftersom tåg och lastbil ansågs mer lönsamt.'],
        ],
      },
      {
        typ: 'detalj',
        fraga: 'Varför avslutades flottningsepoken enligt texten?',
        ratt: 'Klenare virke gjorde att mer timmer sjönk, och lastbil blev billigare',
        forklaring: 'Virkesdimensionerna minskade, så mer timmer sjönk under transporten. Barkning i skogen var kostsam, och det blev därför billigare att köra timret med lastbil.',
        belagg: 'Flottningsepoken avslutades på grund av att virkesdimensionerna minskade, vilket gjorde att mer timmer sjönk under transporten',
        fel: [
          ['Vattenkraftverken stoppade timret i älvarna', 'Texten säger att flottleder drogs förbi vattenkraftverk i timmerrännor.'],
          ['En förordning förbjöd flottning i de stora älvarna', 'Förordningen som nämns (1739) gav tvärtom rätt att bedriva flottning.'],
          ['Det blev för få flottare som ville ta över yrket', 'Brist på arbetskraft nämns inte som orsak.'],
        ],
      },
      {
        typ: 'slutsats',
        fraga: 'Vad kan man sluta sig till av textens sista stycke?',
        ratt: 'Flottningens påverkan på vattendragen kostar fortfarande pengar i dag',
        forklaring: 'Det har investerats miljarder i flottlederna, och i dag läggs mångmiljonbelopp på att återställa samma vattendrag – skadorna kostar alltså fortfarande.',
        belagg: 'Idag läggs mångmiljonbelopp på återställning av samma vattendrag',
        fel: [
          ['Flottlederna var en dålig investering redan när de byggdes', 'Texten värderar inte investeringen; den säger bara hur stor den var.'],
          ['Vattendragen har redan återställts till sitt ursprungliga skick', 'Återställningen pågår; texten säger att det läggs pengar på den i dag.'],
          ['Flottlederna används fortfarande för att transportera massaved', 'Den sista flottleden avlystes 1997, och texten säger inget om flottning i dag.'],
        ],
      },
    ],
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
