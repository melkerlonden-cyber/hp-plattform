/* MEK – logiska motsatser och sammanhang. Skrivet för plattformen. */
HP.mekbank.lagg([
  {
    id: 'mek-m01', typ: 'motsats', svarighet: 1,
    text: 'Trots att förhandlingarna pågick i flera veckor blev resultatet ___.',
    ratt: ['magert'],
    forklaring: 'Trots att förutsätter ett oväntat utfall: långa förhandlingar men ett litet resultat.',
    fel: [
      [['omfattande'], 'Ett omfattande resultat efter långa förhandlingar är väntat och passar inte med trots att.'],
      [['lyckat'], 'Ett lyckat resultat är ingen motsats till långa förhandlingar.'],
      [['genomtänkt'], 'Ett genomtänkt resultat är rimligt efter långa förhandlingar och ger ingen motsats.'],
    ],
  },
  {
    id: 'mek-m02', typ: 'motsats', svarighet: 1,
    text: 'Medan stadens centrum har vuxit kraftigt har landsbygden runt omkring ___.',
    ratt: ['avfolkats'],
    forklaring: 'Medan ställer två motsatta utvecklingar mot varandra: centrum växer, landsbygden töms.',
    fel: [
      [['blomstrat'], 'Blomstrat är samma riktning som centrum och ger ingen motsats.'],
      [['expanderat'], 'Expanderat betyder att även landsbygden vuxit – ingen motsats.'],
      [['moderniserats'], 'Modernisering står inte i motsats till att centrum växer.'],
    ],
  },
  {
    id: 'mek-m03', typ: 'motsats', svarighet: 1,
    text: 'Kritikerna var ovanligt ___ i sina omdömen: ingen av dem hade något gott att säga om föreställningen.',
    ratt: ['stränga'],
    forklaring: 'Fortsättningen efter kolon förklarar ordet: ingen hade något gott att säga, alltså var omdömena stränga.',
    fel: [
      [['försiktiga'], 'Försiktiga kritiker uttalar sig försiktigt, inte enbart negativt.'],
      [['generösa'], 'Generösa omdömen är motsatsen till att ingen har något gott att säga.'],
      [['oeniga'], 'Kritikerna var tvärtom eniga – ingen hade något gott att säga.'],
    ],
  },
  {
    id: 'mek-m04', typ: 'motsats', svarighet: 1,
    text: 'Förslaget var tänkt att förenkla reglerna, men i praktiken blev de ännu mer ___.',
    ratt: ['invecklade'],
    forklaring: 'Men markerar att resultatet blev det motsatta mot avsikten att förenkla.',
    fel: [
      [['överskådliga'], 'Överskådliga regler vore i linje med avsikten, inte en motsats.'],
      [['begripliga'], 'Begripliga regler stämmer med avsikten att förenkla.'],
      [['enhetliga'], 'Enhetliga regler är ingen motsats till förenkling.'],
    ],
  },
  {
    id: 'mek-m05', typ: 'motsats', svarighet: 2,
    text: 'Tidigare ansågs metoden revolutionerande, men i dag betraktas den som ___.',
    ratt: ['förlegad'],
    forklaring: 'Men kräver en motsats till revolutionerande; förlegad betyder omodern.',
    fel: [
      [['banbrytande'], 'Banbrytande betyder ungefär detsamma som revolutionerande.'],
      [['nyskapande'], 'Nyskapande är också i samma riktning som revolutionerande.'],
      [['obeprövad'], 'En metod som länge använts kan inte vara obeprövad.'],
    ],
  },
  {
    id: 'mek-m06', typ: 'motsats', svarighet: 2,
    text: 'Hans tal var kort och ___, helt utan de långa utvikningar som brukade prägla hans framträdanden.',
    ratt: ['koncist'],
    forklaring: 'Helt utan långa utvikningar betyder att talet var koncist, alltså kort och koncentrerat.',
    fel: [
      [['ordrikt'], 'Ordrikt står i motsats till kort och utan utvikningar.'],
      [['svävande'], 'Svävande betyder otydligt, vilket inte följer av att det saknade utvikningar.'],
      [['högtidligt'], 'Högtidligt säger inget om att talet saknade utvikningar.'],
    ],
  },
  {
    id: 'mek-m07', typ: 'motsats', svarighet: 2,
    text: 'Studien visade inget ___ samband: ibland ökade sjukdomen och ibland minskade den, utan synbart mönster.',
    ratt: ['tydligt'],
    forklaring: 'Utan synbart mönster förklarar varför studien inte visade något tydligt samband.',
    fel: [
      [['oregelbundet'], 'Inget oregelbundet samband säger emot att utvecklingen saknade mönster.'],
      [['slumpmässigt'], 'Inget slumpmässigt samband säger emot att ökningar och minskningar kom utan mönster.'],
      [['oförutsägbart'], 'Inget oförutsägbart samband säger emot att det saknades mönster.'],
    ],
  },
  {
    id: 'mek-m08', typ: 'motsats', svarighet: 2,
    text: 'Den tidigare så ___ debattören har på senare tid blivit alltmer försiktig i sina uttalanden.',
    ratt: ['frispråkiga'],
    forklaring: 'Den tidigare så … kräver en motsats till försiktig; frispråkig betyder att man säger vad man tycker.',
    fel: [
      [['tystlåtna'], 'Tystlåten är ingen motsats till försiktig.'],
      [['återhållsamma'], 'Återhållsam är nästan samma sak som försiktig.'],
      [['diplomatiska'], 'Diplomatisk ligger nära försiktig och ger ingen förändring.'],
    ],
  },
  {
    id: 'mek-m09', typ: 'motsats', svarighet: 2,
    text: 'Projektet beskrevs som en succé, men en närmare granskning visade att resultaten var högst ___.',
    ratt: ['tvivelaktiga'],
    forklaring: 'Men och närmare granskning signalerar att verkligheten var sämre än beskrivningen.',
    fel: [
      [['imponerande'], 'Imponerande resultat stämmer med beskrivningen och ger ingen motsats.'],
      [['övertygande'], 'Övertygande resultat bekräftar succén i stället för att motsäga den.'],
      [['tillförlitliga'], 'Tillförlitliga resultat skulle stödja beskrivningen.'],
    ],
  },
  {
    id: 'mek-m10', typ: 'motsats', svarighet: 1,
    text: 'Problemet var långt ifrån ___; det visade sig vara mycket komplicerat.',
    ratt: ['enkelt'],
    forklaring: 'Långt ifrån X betyder "inte alls X"; X ska därför vara motsatsen till komplicerat.',
    fel: [
      [['olösligt'], 'Olösligt är ingen motsats till komplicerat.'],
      [['svårt'], 'Svårt betyder ungefär detsamma som komplicerat.'],
      [['invecklat'], 'Invecklat är en synonym till komplicerat.'],
    ],
  },
  {
    id: 'mek-m11', typ: 'motsats', svarighet: 2,
    text: 'Det som först verkade vara en ___ förändring fick med tiden genomgripande följder.',
    ratt: ['obetydlig'],
    forklaring: 'Först verkade … men fick genomgripande följder kräver en motsats till genomgripande.',
    fel: [
      [['omvälvande'], 'Omvälvande är samma riktning som genomgripande och ger ingen kontrast.'],
      [['snabb'], 'Snabbhet står inte i motsats till genomgripande följder.'],
      [['radikal'], 'Radikal är nästan detsamma som genomgripande.'],
    ],
  },
  {
    id: 'mek-m12', typ: 'motsats', svarighet: 1,
    text: 'Hennes ___ inställning till förändringar gjorde henne till en självklar ledare för reformarbetet.',
    ratt: ['öppna'],
    forklaring: 'En öppen inställning till förändringar förklarar varför hon passade att leda reformer.',
    fel: [
      [['avvaktande'], 'En avvaktande inställning gör henne inte till ett självklart val för reformer.'],
      [['skeptiska'], 'Skepsis mot förändringar talar emot att hon skulle leda reformarbetet.'],
      [['likgiltiga'], 'Likgiltighet är ingen anledning att bli ledare för reformer.'],
    ],
  },
  {
    id: 'mek-m13', typ: 'motsats', svarighet: 1,
    text: 'Även om skribenten säger sig vara neutral är texten påfallande ___.',
    ratt: ['partisk'],
    forklaring: 'Även om kräver en motsats till neutral.',
    fel: [
      [['objektiv'], 'Objektiv stämmer med att vara neutral och ger ingen motsats.'],
      [['saklig'], 'Saklig ligger nära neutral.'],
      [['balanserad'], 'Balanserad är i linje med neutral.'],
    ],
  },
  {
    id: 'mek-m14', typ: 'motsats', svarighet: 1,
    text: 'Fynden ___ den gamla teorin, som därför fick överges.',
    ratt: ['motsade'],
    forklaring: 'Teorin övergavs därför – fynden måste alltså ha talat emot den.',
    fel: [
      [['bekräftade'], 'Om fynden bekräftade teorin finns inget skäl att överge den.'],
      [['stödde'], 'Stöd för teorin är inget skäl att överge den.'],
      [['illustrerade'], 'Att illustrera en teori är inget skäl att överge den.'],
    ],
  },
  {
    id: 'mek-m15', typ: 'motsats', svarighet: 1,
    text: 'Den ___ tonen i brevet stod i skarp kontrast till det hjärtliga mötet veckan innan.',
    ratt: ['kyliga'],
    forklaring: 'Skarp kontrast till hjärtlig kräver en motsats; kylig betyder ovänlig och distanserad.',
    fel: [
      [['varma'], 'Varm ton liknar ett hjärtligt möte och ger ingen kontrast.'],
      [['personliga'], 'En personlig ton står inte i skarp kontrast till ett hjärtligt möte.'],
      [['vänliga'], 'Vänlig ton är i linje med ett hjärtligt möte.'],
    ],
  },
  {
    id: 'mek-m16', typ: 'motsats', svarighet: 3,
    text: 'Reformen syftade till att ___ den offentliga sektorn, men ledde i stället till fler myndigheter och nya regler.',
    ratt: ['banta'],
    forklaring: 'Men i stället … fler myndigheter visar att syftet var det motsatta: att göra sektorn mindre.',
    fel: [
      [['bygga ut'], 'Att bygga ut sektorn stämmer med fler myndigheter och ger ingen motsats.'],
      [['stärka'], 'Att stärka sektorn står inte i motsats till fler myndigheter.'],
      [['reglera'], 'Fler regler vore i linje med att reglera, inte en motsats.'],
    ],
  },
]);
