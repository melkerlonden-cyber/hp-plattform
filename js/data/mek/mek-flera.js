/* MEK – flera luckor. Skrivet för plattformen. */
HP.mekbank.lagg([
  {
    id: 'mek-f01', typ: 'flera', svarighet: 1,
    text: 'Eftersom vädret var ___ ställdes utflykten ___.',
    ratt: ['ostadigt', 'in'],
    forklaring: 'Ostadigt väder är ett skäl att ställa in en utflykt; ställa in betyder att den inte blir av.',
    fel: [
      [['strålande', 'in'], 'Strålande väder är inget skäl att ställa in en utflykt.'],
      [['ostadigt', 'upp'], 'Ställa upp betyder att delta eller resa upp – det passar inte om en utflykt.'],
      [['ostadigt', 'fram'], 'Ställa fram betyder att placera något, inte att avbryta.'],
    ],
  },
  {
    id: 'mek-f02', typ: 'flera', svarighet: 2,
    text: 'Resultaten blev inte så ___ som forskarna hade befarat, utan tvärtom ganska ___.',
    ratt: ['dåliga', 'goda'],
    forklaring: 'Man befarar något negativt, och utan tvärtom kräver det motsatta i andra luckan.',
    fel: [
      [['goda', 'dåliga'], 'Man befarar inte goda resultat.'],
      [['goda', 'lovande'], 'Utan tvärtom kräver en motsats, men goda och lovande drar åt samma håll.'],
      [['dåliga', 'nedslående'], 'Nedslående är ingen motsats till dåliga.'],
    ],
  },
  {
    id: 'mek-f03', typ: 'flera', svarighet: 2,
    text: 'Den nya lagen ___ arbetsgivarna att ___ alla anställda om förändringen i god tid.',
    ratt: ['ålägger', 'informera'],
    forklaring: 'Att ålägga någon något är att göra det till en skyldighet; att informera i god tid är rimligt att kräva.',
    fel: [
      [['förbjuder', 'informera'], 'Det vore orimligt att förbjuda arbetsgivare att informera i god tid.'],
      [['ålägger', 'undanhålla'], 'Man kan inte "undanhålla någon om" något, och lagen kräver knappast hemlighållande.'],
      [['tillåter', 'hindra'], 'Att tillåta arbetsgivare att hindra anställda om en förändring ger ingen mening.'],
    ],
  },
  {
    id: 'mek-f04', typ: 'flera', svarighet: 1,
    text: 'Även om avståndet är ___ tar resan ___ tid, eftersom vägen är krokig och smal.',
    ratt: ['kort', 'lång'],
    forklaring: 'Även om kräver en motsats: kort avstånd men lång tid, förklarat av den dåliga vägen.',
    fel: [
      [['långt', 'lång'], 'Långt avstånd och lång tid är ingen motsats, så även om passar inte.'],
      [['kort', 'kort'], 'Kort tid stämmer inte med att vägen är krokig och smal.'],
      [['långt', 'kort'], 'Kort tid på en krokig och smal väg är ologiskt.'],
    ],
  },
  {
    id: 'mek-f05', typ: 'flera', svarighet: 2,
    text: 'Det är inte ___ att kritisera förslaget; man måste också ___ ett bättre alternativ.',
    ratt: ['tillräckligt', 'presentera'],
    forklaring: 'Kritik räcker inte – man måste också komma med något bättre.',
    fel: [
      [['nödvändigt', 'presentera'], 'Inte nödvändigt att kritisera passar inte med att man också måste göra något mer.'],
      [['tillräckligt', 'undvika'], 'Det är ologiskt att man måste undvika ett bättre alternativ.'],
      [['möjligt', 'förkasta'], 'Att förkasta ett bättre alternativ är ologiskt.'],
    ],
  },
  {
    id: 'mek-f06', typ: 'flera', svarighet: 1,
    text: 'Ju ___ man förbereder sig, desto ___ blir man under provet.',
    ratt: ['bättre', 'lugnare'],
    forklaring: 'Bättre förberedelser ger rimligen ett lugnare tillstånd under provet.',
    fel: [
      [['sämre', 'lugnare'], 'Sämre förberedelser gör en knappast lugnare.'],
      [['bättre', 'nervösare'], 'Bättre förberedelser gör en knappast nervösare.'],
      [['mindre', 'säkrare'], 'Mindre förberedelser gör en knappast säkrare.'],
    ],
  },
  {
    id: 'mek-f07', typ: 'flera', svarighet: 3,
    text: 'Forskarna ___ inte att det finns ett samband, men de ___ att det är för tidigt att tala om orsak och verkan.',
    ratt: ['förnekar', 'understryker'],
    forklaring: 'De medger sambandet (förnekar det inte) men betonar en reservation – men binder ihop medgivande och förbehåll.',
    fel: [
      [['hävdar', 'medger'], 'Om de inte hävdar ett samband blir det konstigt att de medger att det är för tidigt att tala om orsak.'],
      [['förnekar', 'tvivlar på'], 'Att tvivla på att det är för tidigt går emot den försiktiga hållningen.'],
      [['ifrågasätter', 'förnekar'], 'Att förneka att det är för tidigt säger emot hela poängen om försiktighet.'],
    ],
  },
  {
    id: 'mek-f08', typ: 'flera', svarighet: 2,
    text: 'Varje bil släpper ut ___ än tidigare, men eftersom antalet bilar har ___ är de totala utsläppen oförändrade.',
    ratt: ['mindre', 'ökat'],
    forklaring: 'Mindre per bil men fler bilar kan ge oförändrade totala utsläpp; men markerar motsatsen.',
    fel: [
      [['mer', 'ökat'], 'Mer per bil och fler bilar skulle öka de totala utsläppen.'],
      [['mindre', 'minskat'], 'Mindre per bil och färre bilar skulle minska de totala utsläppen.'],
      [['lika mycket', 'ökat'], 'Lika mycket per bil och fler bilar skulle öka de totala utsläppen.'],
    ],
  },
  {
    id: 'mek-f09', typ: 'flera', svarighet: 1,
    text: 'Boken är skriven för en ___ publik och kräver därför inga ___ förkunskaper.',
    ratt: ['bred', 'särskilda'],
    forklaring: 'En bok för en bred publik kräver inga särskilda förkunskaper.',
    fel: [
      [['smal', 'särskilda'], 'En bok för en smal publik kräver snarare särskilda förkunskaper.'],
      [['bred', 'ytliga'], 'Inga ytliga förkunskaper betyder att det krävs djupa – ologiskt för en bred publik.'],
      [['specialiserad', 'några'], 'En specialiserad publik och inga förkunskaper alls går inte ihop.'],
    ],
  },
  {
    id: 'mek-f10', typ: 'flera', svarighet: 2,
    text: 'Det ___ förslaget röstades ned, och i stället antogs en ___ version som alla partier kunde ställa sig bakom.',
    ratt: ['långtgående', 'mildare'],
    forklaring: 'Ett långtgående förslag ersattes av en mildare variant som fick brett stöd.',
    fel: [
      [['försiktiga', 'mildare'], 'Ett försiktigt förslag ersätts inte av ett ännu mildare för att få bredare stöd.'],
      [['långtgående', 'radikalare'], 'En radikalare version får knappast stöd av alla när den långtgående inte fick det.'],
      [['omstridda', 'mer omstridd'], 'En mer omstridd version kan inte alla partier ställa sig bakom.'],
    ],
  },
  {
    id: 'mek-f11', typ: 'flera', svarighet: 1,
    text: 'Hon var ___ till förslaget från början, men efter diskussionen blev hon alltmer ___.',
    ratt: ['negativ', 'positiv'],
    forklaring: 'Men kräver en förändring i motsatt riktning.',
    fel: [
      [['positiv', 'entusiastisk'], 'Positiv och entusiastisk drar åt samma håll, så men passar inte.'],
      [['negativ', 'skeptisk'], 'Negativ och skeptisk är ingen motsats.'],
      [['likgiltig', 'ointresserad'], 'Likgiltig och ointresserad är ingen förändring.'],
    ],
  },
  {
    id: 'mek-f12', typ: 'flera', svarighet: 1,
    text: 'Eftersom materialet är både ___ och ___ används det ofta i flygplan.',
    ratt: ['lätt', 'starkt'],
    forklaring: 'I flygplan behövs material som väger lite men tål mycket.',
    fel: [
      [['tungt', 'starkt'], 'Tunga material är olämpliga i flygplan.'],
      [['lätt', 'sprött'], 'Sprött material går lätt sönder och är olämpligt i flygplan.'],
      [['tungt', 'skört'], 'Både tungt och skört är skäl att inte använda materialet.'],
    ],
  },
  {
    id: 'mek-f13', typ: 'flera', svarighet: 2,
    text: 'Att ett påstående ___ ofta betyder inte att det är ___; en myt kan upprepas i århundraden.',
    ratt: ['upprepas', 'sant'],
    forklaring: 'Poängen efter semikolon är att upprepning inte bevisar sanning.',
    fel: [
      [['ifrågasätts', 'sant'], 'Efter semikolon talas det om upprepning, inte om att ifrågasätta.'],
      [['upprepas', 'falskt'], 'Att något upprepas betyder inte heller att det är falskt, men myten handlar om att upprepning inte gör något sant.'],
      [['motbevisas', 'osant'], 'Att något som motbevisas inte är osant är ologiskt.'],
    ],
  },
  {
    id: 'mek-f14', typ: 'flera', svarighet: 1,
    text: 'Planen var ___ på papperet men visade sig ___ att genomföra.',
    ratt: ['enkel', 'svår'],
    forklaring: 'Men kräver en motsats mellan planen på papperet och verkligheten.',
    fel: [
      [['genomtänkt', 'enkel'], 'Genomtänkt och enkel att genomföra är ingen motsats.'],
      [['enkel', 'lätt'], 'Enkel och lätt är ingen motsats.'],
      [['krånglig', 'omöjlig'], 'Krånglig och omöjlig drar åt samma håll.'],
    ],
  },
  {
    id: 'mek-f15', typ: 'flera', svarighet: 2,
    text: 'Under ___ minskade arbetslösheten, och när konjunkturen sedan ___ ökade den igen.',
    ratt: ['högkonjunkturen', 'vände'],
    forklaring: 'I en högkonjunktur minskar arbetslösheten; när konjunkturen vänder ökar den igen.',
    fel: [
      [['lågkonjunkturen', 'vände'], 'Arbetslösheten minskar normalt inte under en lågkonjunktur.'],
      [['högkonjunkturen', 'förstärktes'], 'En starkare konjunktur ökar inte arbetslösheten.'],
      [['krisen', 'förbättrades'], 'Arbetslösheten minskar inte under en kris och ökar inte när läget förbättras.'],
    ],
  },
  {
    id: 'mek-f16', typ: 'flera', svarighet: 3,
    text: 'Den ___ metoden tar visserligen ___ tid, men den ger mer ___ resultat än den snabba.',
    ratt: ['långsamma', 'mer', 'tillförlitliga'],
    forklaring: 'Visserligen … men ställer en nackdel (mer tid) mot en fördel (tillförlitligare resultat) hos den långsamma metoden.',
    fel: [
      [['snabba', 'mer', 'tillförlitliga'], 'Metoden jämförs med den snabba, så den kan inte själv vara den snabba.'],
      [['långsamma', 'mindre', 'osäkra'], 'En långsam metod tar inte mindre tid, och osäkra resultat är ingen fördel.'],
      [['långsamma', 'mer', 'osäkra'], 'Men kräver en fördel efter nackdelen, och osäkrare resultat är ingen fördel.'],
    ],
  },
]);
