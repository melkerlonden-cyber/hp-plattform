/*
 * Register över alla uppgiftsmallar, delprov och områden.
 */
(function (root) {
  'use strict';
  const HP = (root.HP = root.HP || {});

  HP.DELPROV = {
    XYZ: 'Matematisk problemlösning',
    KVA: 'Kvantitativa jämförelser',
    NOG: 'Kvantitativa resonemang',
    DTK: 'Diagram, tabeller och kartor',
    ORD: 'Ordförståelse',
    'LÄS': 'Svensk läsförståelse',
    MEK: 'Meningskomplettering',
    ELF: 'Engelsk läsförståelse',
  };

  HP.OMRADEN = {
    procent: 'Procent',
    brak: 'Bråk',
    ekvationer: 'Ekvationer',
    olikheter: 'Olikheter',
    algebra: 'Algebra och kvadreringsregler',
    potenser: 'Potenser',
    funktioner: 'Funktioner och grafer',
    geometri: 'Geometri',
    statistik: 'Medelvärde och statistik',
    sannolikhet: 'Sannolikhet',
    kombinatorik: 'Kombinatorik',
    hastighet: 'Hastighet, sträcka och tid',
    blandningar: 'Blandningar',
    pris: 'Pris och rabatt',
    proportionalitet: 'Proportionalitet',
    alder: 'Ålder',
    heltal: 'Delbarhet och heltal',
    logik: 'Logik',
    tabeller: 'Tabeller',
    stapeldiagram: 'Stapeldiagram',
    linjediagram: 'Linjediagram',
    cirkeldiagram: 'Cirkeldiagram',
    kombinerade: 'Kombinerade diagram',
    kartor: 'Kartor och scheman',
    'ord-framande': 'Främmande ord',
    'ord-svenska': 'Ovanliga svenska ord',
    'ord-fack': 'Fackord',
    'ord-uttryck': 'Fasta uttryck',
    'las-huvudbudskap': 'Huvudbudskap',
    'las-detalj': 'Detaljer i texten',
    'las-slutsats': 'Slutsatser',
    'las-syfte': 'Syfte och hållning',
    'las-ord': 'Ord i sammanhanget',
    'elf-huvudbudskap': 'Main idea (huvudbudskap)',
    'elf-detalj': 'Details (detaljer)',
    'elf-slutsats': 'Conclusions (slutsatser)',
    'elf-syfte': 'Purpose and attitude (syfte)',
    'elf-ord': 'Words in context (ord)',
    'elf-lucka': 'Gap-fill (lucktext)',
    'mek-samband': 'Sambandsord',
    'mek-motsats': 'Logiska motsatser',
    'mek-flera': 'Flera luckor',
    'mek-nyans': 'Ord och nyanser',
  };

  HP.templates = [];

  HP.registerTemplate = function (t) {
    const fel = (msg) => {
      throw new Error(`Mall ${t.id || '(utan id)'}: ${msg}`);
    };
    if (!t.id) fel('saknar id');
    if (HP.templates.some((x) => x.id === t.id)) fel('id finns redan');
    if (!HP.DELPROV[t.delprov]) fel(`okänt delprov ${t.delprov}`);
    if (!HP.OMRADEN[t.omrade]) fel(`okänt område ${t.omrade}`);
    if (!Array.isArray(t.nivaer) || !t.nivaer.length || t.nivaer.some((n) => ![1, 2, 3, 4].includes(n))) {
      fel('nivaer måste vara en lista med 1, 2, 3 och/eller 4');
    }
    // Nivå 4 (svår HP-uppgift) kom med version 2: äldre versioner har den inte.
    if (t.nivaer.includes(4) && !(t.version >= 2)) fel('nivå 4 kräver version 2 eller senare');
    if (typeof t.generate !== 'function') fel('saknar generate()');
    HP.templates.push(t);
    return t;
  };

  /**
   * Alla (mall, nivå)-par som matchar filtret. Tomt värde = alla.
   * @returns {{template, niva}[]}
   */
  HP.findVariants = function ({ delprov, omrade, niva, del } = {}) {
    const out = [];
    for (const t of HP.templates) {
      if (delprov && t.delprov !== delprov) continue;
      if (del && HP.delFor && HP.delFor(t.delprov) !== del) continue;
      if (omrade && t.omrade !== omrade) continue;
      for (const n of t.nivaer) {
        if (niva && n !== niva) continue;
        out.push({ template: t, niva: n });
      }
    }
    return out;
  };

  HP.getTemplate = (id) => HP.templates.find((t) => t.id === id);
})(typeof globalThis !== 'undefined' ? globalThis : this);
