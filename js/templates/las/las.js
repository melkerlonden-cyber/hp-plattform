/*
 * Mallar för textuppgifter: LÄS (svensk läsförståelse) och ELF (engelsk
 * läsförståelse). En mall per frågetyp, så att statistiken visar vilka slags
 * frågor man har svårt för. En uppgift är en fråga ur textbanken; texten följer
 * med som lasText. Med opt.fraga (fråge-id) väljs en bestämd fråga – det används
 * av läsläget och av provet, där frågor till samma text kommer i följd.
 */
(function (root) {
  'use strict';
  const HP = root.HP;

  /**
   * Registrerar mallarna för en textbank (HP.lasbank eller HP.elfbank).
   * opt.registrera = false: mallarna skapas men registreras inte (riktiga texter –
   * de ska inte ingå i träning, prov eller statistik). De finns då i uppgift.mallar.
   */
  function registreraTextMallar(bank, opt = {}) {
    const mallar = {};
    const { esc } = bank;

    /** Bygger en uppgift av en fråga i textbanken. */
    function uppgift(q) {
      const t = bank.hamtaText(q.textId);
      const stycke = bank.stycketFor(t, q.belagg);
      const losning = [
        `${esc(q.forklaring)}`,
        `<span class="belagg">Belägg i texten${stycke ? ` (stycke ${stycke})` : ''}: <q data-belagg>${esc(q.belagg)}</q></span>`,
        `Fel alternativ: ${q.fel.map((f) => `<em>${esc(f.text)}</em> – ${esc(f.forklaring)}`).join(' ')}`,
      ];
      // ELF: svåra engelska ord i texten med svensk översättning.
      if (t.ordlista.length) losning.push(`<span class="ordlista">Svåra ord: ${t.ordlista.map(([en, sv]) => `<em lang="en">${esc(en)}</em> – ${esc(sv)}`).join('; ')}</span>`);
      return {
        fraga: esc(q.fraga),
        text: bank.textHtml(t),
        alternativ: [{ html: esc(q.ratt), forklaring: null }, ...q.fel.map((f) => ({ html: esc(f.text), forklaring: esc(f.forklaring) }))],
        ratt: 0,
        losning,
        params: { id: q.id, text: t.id },
      };
    }

    for (const typ of Object.keys(bank.TYPER)) {
      const mall = {
        id: `${bank.prefix}-${typ}`,
        delprov: bank.delprov,
        omrade: `${bank.prefix}-${typ}`,
        titel: bank.TYPER[typ],
        nivaer: [1, 2, 3],
        verbal: true,
        generate(rng, niva, opt = {}) {
          if (opt.fraga) {
            const q = bank.hamtaFraga(opt.fraga);
            if (!q || q.typ !== typ) throw new Error(`frågan ${opt.fraga} finns inte för ${typ}`);
            return uppgift(q);
          }
          const alla = bank.fragor.filter((q) => q.typ === typ);
          const niv = (q) => bank.hamtaText(q.textId).svarighet;
          let kandidater = alla.filter((q) => niv(q) === niva);
          for (let d = 1; !kandidater.length && d <= 2; d++) kandidater = alla.filter((q) => Math.abs(niv(q) - niva) === d);
          if (!kandidater.length) throw new Error(`inga frågor av typen ${typ}`);
          return uppgift(rng.pick(kandidater));
        },
      };
      mallar[typ] = mall;
      if (opt.registrera !== false) HP.registerTemplate(mall);
    }
    uppgift.mallar = mallar;
    return uppgift;
  }

  HP.registreraTextMallar = registreraTextMallar;
  HP.lasUppgift = registreraTextMallar(HP.lasbank);
  /** Mallen för en fråga (för läsläget och provet). */
  HP.lasMall = (q) => HP.getTemplate(`las-${q.typ}`);
  HP.textMall = (bank, q) => HP.getTemplate(`${bank.prefix}-${q.typ}`);

  // Riktiga texter (extrasektion i läsläget): mallar som inte registreras.
  if (HP.riktiga) {
    for (const bank of Object.values(HP.riktiga)) bank.mallar = registreraTextMallar(bank, { registrera: false }).mallar;
    /** Mallen för en fråga i en riktig text. */
    HP.riktigMall = (bank, q) => bank.mallar[q.typ];
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
