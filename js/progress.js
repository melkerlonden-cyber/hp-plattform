/*
 * Progression i localStorage.
 * Varje besvarad uppgift sparas som ett försök. All statistik räknas fram
 * ur listan, så formatet räcker även för adaptiv träning senare.
 */
(function (root) {
  'use strict';
  const HP = (root.HP = root.HP || {});
  const KEY = 'hp-plattform:v1';
  const MIN_FORSOK_SVAGAST = 5;

  let minne = null; // reserv om localStorage inte går att använda

  function load() {
    try {
      const d = JSON.parse(root.localStorage.getItem(KEY));
      if (d && d.version === 1 && Array.isArray(d.forsok)) return d;
    } catch (e) {
      if (minne) return minne;
    }
    return minne || { version: 1, forsok: [] };
  }

  function save(d) {
    minne = d;
    try {
      root.localStorage.setItem(KEY, JSON.stringify(d));
    } catch (e) {
      console.warn('Kunde inte spara progression:', e);
    }
  }

  function dagNyckel(t) {
    const d = new Date(t);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function bucket() {
    return { antal: 0, ratt: 0, tidMs: 0, get andel() { return this.antal ? this.ratt / this.antal : 0; } };
  }

  // ---------- Provhistorik (skild från träningen) ----------
  const PROV_KEY = 'hp-plattform:prov:v1';
  const PAGAENDE_KEY = 'hp-plattform:prov-pagaende';
  let provMinne = null;

  function loadProv() {
    try {
      const d = JSON.parse(root.localStorage.getItem(PROV_KEY));
      if (d && d.version === 1 && Array.isArray(d.prov)) return d;
    } catch (e) {
      /* faller tillbaka nedan */
    }
    return provMinne || { version: 1, prov: [] };
  }

  function saveProv(d) {
    provMinne = d;
    try {
      root.localStorage.setItem(PROV_KEY, JSON.stringify(d));
    } catch (e) {
      console.warn('Kunde inte spara provresultat:', e);
    }
  }

  HP.provHistorik = {
    /** Sparar ett inlämnat prov. */
    spara(resultat) {
      const d = loadProv();
      d.prov.push(resultat);
      saveProv(d);
    },
    alla() {
      return loadProv().prov;
    },
    hamta(id) {
      return loadProv().prov.find((p) => p.id === id);
    },
    radera() {
      saveProv({ version: 1, prov: [] });
    },
    // Ett pågående prov sparas så att det överlever en omladdning av sidan.
    sparaPagaende(state) {
      try {
        if (state) root.localStorage.setItem(PAGAENDE_KEY, JSON.stringify(state));
        else root.localStorage.removeItem(PAGAENDE_KEY);
      } catch (e) {
        /* ignoreras */
      }
    },
    hamtaPagaende() {
      try {
        return JSON.parse(root.localStorage.getItem(PAGAENDE_KEY));
      } catch (e) {
        return null;
      }
    },
  };

  HP.progress = {
    record(task, ratt, tidMs, lage = 'fri') {
      const d = load();
      d.forsok.push({
        t: Date.now(),
        mall: task.mall,
        delprov: task.delprov,
        omrade: task.omrade,
        niva: task.niva,
        seed: task.seed,
        ratt: !!ratt,
        tidMs: Math.round(tidMs),
        lage,
      });
      save(d);
    },

    all() {
      return load().forsok;
    },

    reset() {
      save({ version: 1, forsok: [] });
    },

    /** Statistik. Med del ('kvant' | 'verbal') räknas bara den delens försök – inget sparat ändras. */
    stats({ dagar = 14, del = null } = {}) {
      const forsok = load().forsok.filter((f) => !del || HP.delFor(f.delprov) === del);
      const totalt = bucket();
      const perDelprov = {};
      const perOmrade = {};
      const perDag = {};
      const idag = dagNyckel(Date.now());

      for (const f of forsok) {
        const ok = f.ratt ? 1 : 0;
        const add = (b) => {
          b.antal++;
          b.ratt += ok;
          b.tidMs += f.tidMs || 0;
        };
        add(totalt);
        add((perDelprov[f.delprov] ||= bucket()));
        const ok2 = `${f.delprov}|${f.omrade}`;
        const o = (perOmrade[ok2] ||= Object.assign(bucket(), { delprov: f.delprov, omrade: f.omrade }));
        add(o);
        add((perDag[dagNyckel(f.t)] ||= bucket()));
      }

      // De senaste N dagarna, även dagar utan försök
      const historik = [];
      for (let i = dagar - 1; i >= 0; i--) {
        const d = new Date();
        d.setHours(12, 0, 0, 0);
        d.setDate(d.getDate() - i);
        const k = dagNyckel(d.getTime());
        historik.push({ datum: k, ...(perDag[k] ? { antal: perDag[k].antal, ratt: perDag[k].ratt } : { antal: 0, ratt: 0 }) });
      }

      const omraden = Object.values(perOmrade).sort((a, b) => a.delprov.localeCompare(b.delprov) || a.andel - b.andel);
      const svagaste = omraden
        .filter((o) => o.antal >= MIN_FORSOK_SVAGAST)
        .sort((a, b) => a.andel - b.andel)
        .slice(0, 3);

      return {
        totalt,
        idag: perDag[idag] || bucket(),
        perDelprov,
        omraden,
        svagaste,
        historik,
        minForsokSvagast: MIN_FORSOK_SVAGAST,
      };
    },
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
