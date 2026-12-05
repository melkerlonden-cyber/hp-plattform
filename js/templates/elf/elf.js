/*
 * ELF – engelsk läsförståelse. Samma mallar som LÄS (js/templates/las/las.js)
 * men för den engelska textbanken: frågor och alternativ på engelska,
 * förklaringar på svenska och en ordlista med svåra ord efter svaret.
 */
(function (root) {
  'use strict';
  root.HP.elfUppgift = root.HP.registreraTextMallar(root.HP.elfbank);
})(typeof globalThis !== 'undefined' ? globalThis : this);
