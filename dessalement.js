/*! Simulateur de dessalement par osmose inverse
 *  Licence MIT. Copyright (c) 2026 nassdb75
 *  Modèle pédagogique simplifié : ne pas utiliser pour dimensionner ou piloter une usine. */
(function (racine) {
  "use strict";
  var BAR_PAR_GRAMME = 0.76;   // pression osmotique approchée, bar par g/L de sel
  var RENDEMENT_POMPE = 0.88;  // pompe haute pression et moteur
  var AUTRES_USAGES = 0.9;     // prise d'eau, filtration, reprise, en kWh par m3 produit

  function borner(x, a, b) { return Math.min(b, Math.max(a, x)); }

  /** e : eau (m3 produits par jour), sel (g/L), taux (0 à 1), temperature (°C),
   *  recuperation (0 à 1, échangeur de pression), encrassement (0 à 1) */
  function calculer(e) {
    var taux = borner(e.taux, 0.3, 0.55), sel = borner(e.sel, 20, 48);
    var enc = borner(e.encrassement || 0, 0, 1), rec = borner(e.recuperation || 0, 0, 0.98);
    var selProduit = 0.25 + sel * 0.002;
    var mer = e.eau / taux, saumure = mer - e.eau;
    var selSaumure = (sel - taux * selProduit) / (1 - taux);
    var marge = 8 * Math.pow(1.03, 25 - borner(e.temperature, 10, 35)) * (1 + enc);
    var pression = BAR_PAR_GRAMME * selSaumure + marge;
    // 1 bar = 1/36 kWh par m3
    var haute = pression / 36 / RENDEMENT_POMPE * (1 + (1 - taux) / taux * (1 - rec));
    var energie = haute + AUTRES_USAGES * (1 + enc * 0.3);
    return {
      mer: mer, saumure: saumure, selSaumure: selSaumure, selProduit: selProduit,
      pression: pression, energie: energie,
      puissanceMW: energie * e.eau / 24 / 1000, energieAnGWh: energie * e.eau * 365 / 1e6
    };
  }

  function alertes(e, r) {
    var a = [];
    if (r.pression > 70) a.push("Pression élevée : baisser le taux ou nettoyer les membranes.");
    if ((e.encrassement || 0) > 0.6) a.push("Filtres encrassés : lancer un lavage avant l'arrêt.");
    if (r.selSaumure > 70) a.push("Rejet très salé : contrôler la dilution en mer.");
    if ((e.recuperation || 0) < 0.5) a.push("Énergie du rejet perdue : échangeur de pression à vérifier.");
    return a;
  }

  var api = { calculer: calculer, alertes: alertes };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else racine.Dessalement = api;
})(typeof window !== "undefined" ? window : this);
