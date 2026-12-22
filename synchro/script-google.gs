// L'Ouvroir de l'Estoffeur : synchro des tickets entre appareils.
// À coller dans un projet Apps Script vide, puis Déployer > Nouveau déploiement > Application Web.
// Les tickets sont rangés dans la mémoire du script : aucun accès au Drive ni aux mails.
var PROJETS = ["the-beginning-tickets-v1", "death-guard-tickets-v1", "diorama-yarrick-tickets-v1"];

function score(f) {
  if (f.deleted) return 1000;
  return (f.subs || []).filter(function (s) { return s.done; }).length + (f.done ? 100 : f.pct || 0);
}
// La fiche la plus récente gagne ; à dates égales, la plus avancée.
function plusRecente(a, b) {
  var d = (Number(a.at) || 0) - (Number(b.at) || 0);
  return d ? d > 0 : score(a) > score(b);
}
function sortie(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
function doGet() {
  return sortie({ok: true, message: "La synchro de l'Estoffeur fonctionne."});
}
function doPost(e) {
  var corps = JSON.parse(e.postData.contents), cle = String(corps.k || ""), recu = corps.etat || {};
  if (PROJETS.indexOf(cle) < 0) return sortie({erreur: "projet inconnu"});
  var verrou = LockService.getScriptLock();
  verrou.waitLock(15000);
  try {
    var memoire = PropertiesService.getScriptProperties(), tout = memoire.getProperties();
    var etat = {}, nouveau = {}, debut = cle + "|";
    Object.keys(tout).forEach(function (c) {
      if (c.indexOf(debut) === 0) etat[c.slice(debut.length)] = JSON.parse(tout[c]);
    });
    Object.keys(recu).forEach(function (id) {
      var f = recu[id];
      if (!/^[A-Za-z0-9-]{1,40}$/.test(id) || !f || typeof f !== "object") return;
      var texte = JSON.stringify(f);
      // Une case de la mémoire Google est limitée à 9 Ko.
      if (Utilities.newBlob(texte).getBytes().length > 8900) return;
      if (!etat[id] || plusRecente(f, etat[id])) { etat[id] = f; nouveau[debut + id] = texte; }
    });
    if (Object.keys(nouveau).length) memoire.setProperties(nouveau);
    return sortie({etat: etat});
  } finally {
    verrou.releaseLock();
  }
}
