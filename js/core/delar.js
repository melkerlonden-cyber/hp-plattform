/*
 * Provets två huvuddelar: Matte (kvantitativ) och Svenska (verbal).
 * Allt som visas per del (träning, smart träning, prov, genomgångar,
 * statistik) filtreras via HP.delFor – inget sparat data ändras.
 */
(function (root) {
  'use strict';
  const HP = (root.HP = root.HP || {});

  HP.DELAR = {
    kvant: { id: 'kvant', namn: 'Matte', lang: 'Kvantitativ del', delprov: ['XYZ', 'KVA', 'NOG', 'DTK'] },
    verbal: { id: 'verbal', namn: 'Svenska', lang: 'Verbal del', delprov: ['ORD', 'LÄS', 'MEK', 'ELF'] },
  };

  /** Delen ('kvant' | 'verbal') som ett delprov hör till, eller null. */
  HP.delFor = (delprov) => Object.keys(HP.DELAR).find((d) => HP.DELAR[d].delprov.includes(delprov)) || null;

  /** Delen för ett sparat prov (äldre prov saknar fältet och härleds ur uppgifterna). */
  HP.delForProv = (prov) => {
    if (prov.pass && prov.pass.del) return prov.pass.del;
    const delar = new Set((prov.uppgifter || []).map((u) => HP.delFor(u.delprov)));
    return delar.size === 1 ? [...delar][0] : 'helt';
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
