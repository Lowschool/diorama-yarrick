// Tickets de l'onglet À faire (Yarrick, Death Guard) et compteur de l'accueil.
// Les tâches de donnees.json et celles créées sur la page sont fusionnées. Ce que Skw change est
// gardé dans localStorage, une fiche par ticket : {at, n, subs, done, ...}. « at » sert à la synchro
// (la fiche la plus récente gagne) ; un ticket supprimé garde une fiche {deleted: true}.
function tkCle(cle) { return cle.replace(/-etat-v1$/, "") + "-tickets-v1"; }
function tkLire(cle) { try { return JSON.parse(localStorage.getItem(cle) || "{}") || {}; } catch (e) { return {}; } }
function tkId(p) { return p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
function tkFaits(t) { return t.subs.filter(function (s) { return s.done; }).length; }
// Sans sous-tâche, on garde l'avancement de l'ancienne jauge (25, 50, 75 %).
function tkPct(t) { return t.subs.length ? Math.floor(tkFaits(t) / t.subs.length * 100) : t.done ? 100 : t.pct || 0; }
function tkFini(t) { return tkPct(t) === 100; }

function tkCharger(cle, taches) {
  var fiches = tkLire(tkCle(cle)), anciennes = tkLire(cle), liste = [];
  (taches || []).forEach(function (t) {
    var f = fiches[t.id], a = anciennes[t.id] || t;
    if (f && f.deleted) return;
    if (!f) f = {done: a.status === "done", doneAt: a.doneAt, pct: a.status === "doing" ? Number(a.pct) || 0 : 0};
    liste.push({id: t.id, zone: t.zone, notes: t.notes || "", order: Number(t.order) || 0, title: f.title || t.title || "Sans titre", titreModifie: !!f.title,
      n: f.n || 0, subs: f.subs || [], done: !!f.done, pct: f.pct || 0, doneAt: f.doneAt || null});
  });
  Object.keys(fiches).forEach(function (id) {
    var f = fiches[id]; if (!f.perso || f.deleted) return;
    liste.push({id: id, perso: true, zone: f.zone, notes: "", order: f.cree || 0, cree: f.cree, title: f.title || "Sans titre", n: f.n || 0, subs: f.subs || [], done: !!f.done, pct: 0, doneAt: f.doneAt || null});
  });
  return liste;
}

/* ---- synchro entre appareils ---- */
// Adresse /exec du script Google de Skw (synchro/script-google.gs). Vide = pas de synchro.
var TK_SYNC = "https://script.google.com/macros/s/AKfycbwhMSY6QOPZJPDFGhI34Aruz7CpXkko0jEmDO3MFQVqUiCMfFvmGKU2Z704-EIGk-0lcA/exec";
function tkScore(f) { return f.deleted ? 1000 : (f.subs || []).filter(function (s) { return s.done; }).length + (f.done ? 100 : f.pct || 0); }
// À dates égales (coches d'avant les tickets, at = 0), la fiche la plus avancée gagne. Même règle dans le script Google.
function tkPlusRecente(a, b) { var d = (Number(a.at) || 0) - (Number(b.at) || 0); return d ? d > 0 : tkScore(a) > tkScore(b); }
function tkValide(f) {
  return !!f && typeof f === "object" && isFinite(f.at) && (!f.subs || Array.isArray(f.subs) && f.subs.every(function (s) { return s && typeof s.id === "string" && typeof s.title === "string"; }))
    && (!f.title || typeof f.title === "string");
}
// Envoie les fiches de cet appareil, reçoit la fusion. pret() peut refuser de l'appliquer tout de suite
// (saisie en cours). Rend true si quelque chose a changé ici.
function tkSynchroniser(cleCoches, pret) {
  var cle = tkCle(cleCoches);
  // Content-Type texte : Apps Script ne répond pas aux requêtes de contrôle CORS.
  return fetch(TK_SYNC, {method: "POST", headers: {"Content-Type": "text/plain;charset=utf-8"}, body: JSON.stringify({k: cle, etat: tkLire(cle)})})
    .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
    .then(function (rep) {
      if (!rep || !rep.etat) throw new Error("Réponse inattendue");
      if (pret && !pret()) return false;
      // Relu maintenant : un changement a pu être fait pendant l'échange.
      var ici = tkLire(cle), change = false;
      Object.keys(rep.etat).forEach(function (id) {
        var f = rep.etat[id]; if (!tkValide(f)) return;
        if (ici[id] ? JSON.stringify(ici[id]) !== JSON.stringify(f) && !tkPlusRecente(ici[id], f) : true) { ici[id] = f; change = true; }
      });
      if (change) localStorage.setItem(cle, JSON.stringify(ici));
      return change;
    });
}

/* ---- page projet ---- */
var tkCreation = false, tkCategorie = null, tkOuvert = null, tkRenomme = null, tkFiltre = {}, tkBrouillons = {}, tkLargeurs = {};
// ZONES_FUSION (facultatif, dans la page) : catégorie retirée -> catégorie qui affiche ses tickets.
// Ces tickets gardent leur zone et leur numéro d'origine (TER-001), donc rien à migrer entre appareils.
function tkFusion(zone) { return (window.ZONES_FUSION || {})[zone]; }
function tkOrigine(t) { return tkFusion(t.zone) || ZONES.some(function (z) { return z[0] === t.zone; }) ? t.zone : "Général"; }
function tkZone(t) { return tkFusion(t.zone) || tkOrigine(t); }
function tkParNumero(a, b) { return !!tkFusion(a.zone) - !!tkFusion(b.zone) || tkOrigine(a).localeCompare(tkOrigine(b)) || a.n - b.n; }
function tkRef(t) { return tkOrigine(t).normalize("NFD").replace(/[^A-Za-z]/g, "").slice(0, 3).toUpperCase() + "-" + ("00" + t.n).slice(-3); }
function tkEcrire(id, fiche, at) {
  var cle = tkCle(KEY), f = tkLire(cle); fiche.at = at == null ? Date.now() : at; f[id] = fiche;
  try { localStorage.setItem(cle, JSON.stringify(f)); } catch (e) { toast("Impossible d'enregistrer sur cet appareil : ce changement sera perdu à la fermeture."); }
  if (at == null) tkBientot();
}
var tkSource = [], tkEnCours = false, tkEncore = false, tkMinuteur = null, tkEtat = "";
function tkBientot() { if (!TK_SYNC) return; clearTimeout(tkMinuteur); tkMinuteur = setTimeout(tkSync, 700); }
function tkTexteEtat() { return TK_SYNC ? tkEtat || "Synchronisation…" : "Tes tickets sont enregistrés sur cet appareil."; }
function tkSync() {
  if (!TK_SYNC) return;
  if (tkEnCours) { tkEncore = true; return; }
  tkEnCours = true;
  tkSynchroniser(KEY, function () { var a = document.activeElement; return !(a && a.tagName === "INPUT" && a.value); }).then(function (change) {
    tkEtat = "Synchronisé à " + new Date().toLocaleTimeString("fr-FR", {hour: "2-digit", minute: "2-digit"}) + ".";
    if (change) { tkInstaller(); render(); }
  }).catch(function () { tkEtat = "Pas de connexion à la synchro : tes changements sont gardés ici et partiront plus tard."; }).then(function () {
    tkEnCours = false; if ($("tketat")) $("tketat").textContent = tkTexteEtat();
    if (tkEncore) { tkEncore = false; tkBientot(); }
  });
}
function tkDemarrerSync() {
  if (!TK_SYNC || tkDemarrerSync.fait) return; tkDemarrerSync.fait = true; tkSync();
  setInterval(function () { if (!document.hidden) tkSync(); }, 20000);
  document.addEventListener("visibilitychange", function () { tkSync(); });
  window.addEventListener("online", tkSync);
}
function tkSauver(t, at) {
  var f = {n: t.n, subs: t.subs, done: t.done, pct: t.pct, doneAt: t.doneAt};
  if (t.perso) { f.perso = true; f.zone = t.zone; f.cree = t.cree; }
  if (t.perso || t.titreModifie) f.title = t.title;
  tkEcrire(t.id, f, at);
}
function tkNumero(zone) {
  var max = 0, f = tkLire(tkCle(KEY));
  DATA.tasks.forEach(function (t) { if (tkOrigine(t) === zone) max = Math.max(max, t.n); });
  Object.keys(f).forEach(function (id) { if (f[id].deleted && f[id].zone === zone) max = Math.max(max, f[id].n || 0); });
  return max + 1;
}
// À appeler une fois donnees.json reçu. Chaque ticket garde ensuite son numéro (at = 0 : numéroter
// n'est pas une modification, un autre appareil ne doit pas la préférer à la sienne).
function tkInstaller(taches) {
  if (taches) tkSource = taches;
  DATA.tasks = tkCharger(KEY, tkSource);
  DATA.tasks.sort(byOrder).forEach(function (t) { if (!t.n) { t.n = tkNumero(tkOrigine(t)); tkSauver(t, 0); } });
  // Deux appareils hors ligne ont pu donner le même numéro : le ticket le plus récent en prend un autre.
  var pris = {};
  DATA.tasks.slice().sort(function (a, b) { return (a.cree || 0) - (b.cree || 0) || (a.id < b.id ? -1 : 1); }).forEach(function (t) {
    if (pris[tkRef(t)] && t.perso) { t.n = tkNumero(tkOrigine(t)); tkSauver(t, (tkLire(tkCle(KEY))[t.id].at || 0) + 1); tkBientot(); }
    pris[tkRef(t)] = true;
  });
}
function tkChanger(t, fn) {
  var avant = tkFini(t); fn();
  if (!tkFini(t)) t.doneAt = null; else if (!avant) t.doneAt = new Date().toISOString();
  tkSauver(t); render();
}
function tkAnnulable(msg, annuler) {
  toast(msg); $("toast").appendChild(h("button", {type: "button", onclick: function () { $("toast").hidden = true; annuler(); }}, "Annuler"));
  clearTimeout(toastTimer); toastTimer = setTimeout(function () { $("toast").hidden = true; }, 8000);
}
function tkCreer(zone, titre) {
  var t = {id: tkId("u"), perso: true, zone: zone, notes: "", cree: Date.now(), order: Date.now(), title: titre, n: tkNumero(zone), subs: [], done: false, pct: 0, doneAt: null};
  DATA.tasks.push(t); tkOuvert = t.id; if (tkFiltre[zone] === "fermes") tkFiltre[zone] = "ouverts";
  tkSauver(t);
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {}); } catch (e) {}
}
function tkSupprimer(t) {
  DATA.tasks = DATA.tasks.filter(function (x) { return x.id !== t.id; }); tkEcrire(t.id, {deleted: true, n: t.n, zone: tkOrigine(t)});
  tkOuvert = null; render();
  tkAnnulable("Ticket supprimé.", function () { DATA.tasks = DATA.tasks.filter(function (x) { return x.id !== t.id; }).concat(t); tkSauver(t); render(); });
}
function tkSvg(d, cls) {
  var ns = "http://www.w3.org/2000/svg", s = document.createElementNS(ns, "svg"), p = document.createElementNS(ns, "path");
  s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); if (cls) s.setAttribute("class", cls); p.setAttribute("d", d); s.appendChild(p); return s;
}
// Barre qui repart de sa largeur précédente, pour animer le remplissage.
function tkBarre(cle, p, cls) {
  var i = h("i", {class: cls}); i.style.width = (cle in tkLargeurs ? tkLargeurs[cle] : p) + "%"; tkLargeurs[cle] = p;
  requestAnimationFrame(function () { requestAnimationFrame(function () { i.style.width = p + "%"; }); }); return i;
}
function tkSaisie(id, texte, bouton, cls, valider) {
  var champ = h("input", {id: id, type: "text", placeholder: texte, "aria-label": texte, autocomplete: "off", maxlength: 200, oninput: function () { tkBrouillons[id] = champ.value; }});
  champ.value = tkBrouillons[id] || "";
  return h("form", {class: "add" + (cls || ""), onsubmit: function (e) {
    e.preventDefault(); var v = champ.value.trim(); if (!v) { champ.focus(); return; }
    delete tkBrouillons[id]; champ.focus(); valider(v);
  }}, champ, h("button", {class: "btn or", type: "submit"}, bouton));
}
function tkCorps(t) {
  function bouton(txt, fn) { return h("button", {type: "button", class: "btn", onclick: fn}, txt); }
  return h("div", {class: "tbody"},
    tkRenomme === t.id ? tkSaisie("ren-" + t.id, "Nom du ticket", "OK", " ren", function (v) { tkRenomme = null; tkChanger(t, function () { t.title = v; t.titreModifie = true; }); }) : null,
    t.notes ? h("p", {class: "tnote"}, t.notes) : null,
    t.doneAt && tkFini(t) ? h("p", {class: "tnote"}, "Terminé le " + fmtDate(t.doneAt)) : null,
    t.subs.length ? h("ul", {class: "subs"}, t.subs.map(function (s) {
      return h("li", {},
        h("button", {type: "button", class: "sub1", role: "checkbox", id: "c-" + s.id, "aria-checked": String(!!s.done), onclick: function () { tkChanger(t, function () { s.done = !s.done; }); }}, h("span", {class: "box"}, tkSvg("M4 12.5l5 5L20 6.5")), h("span", {class: "st"}, s.title)),
        h("button", {type: "button", class: "x", "aria-label": "Supprimer la sous-tâche " + s.title, onclick: function () {
          var i = t.subs.indexOf(s); tkChanger(t, function () { t.subs.splice(i, 1); });
          tkAnnulable("Sous-tâche supprimée.", function () { var u = DATA.tasks.filter(function (x) { return x.id === t.id; })[0]; if (u) tkChanger(u, function () { u.subs.splice(i, 0, s); }); });
        }}, "×"));
    })) : h("p", {class: "none"}, "Pas encore de sous-tâche."),
    tkSaisie("sub-" + t.id, "Nouvelle sous-tâche", "Ajouter", "", function (v) { tkChanger(t, function () { t.subs.push({id: tkId("s"), title: v, done: false}); }); }),
    h("div", {class: "acts"},
      t.subs.length ? null : bouton(t.done ? "Rouvrir" : "Marquer comme fait", function () { tkChanger(t, function () { t.done = !t.done; t.pct = 0; }); }),
      bouton("Renommer", function () { tkRenomme = t.id; tkBrouillons["ren-" + t.id] = t.title; render(); $("ren-" + t.id).focus(); }),
      bouton("Supprimer", function () { tkSupprimer(t); })));
}
function tkTicket(t) {
  var on = tkOuvert === t.id, p = tkPct(t);
  return h("div", {class: "t" + (on ? " open" : "")},
    h("button", {type: "button", class: "tb", id: "b-" + t.id, "aria-expanded": String(on), onclick: function () { tkOuvert = on ? null : t.id; tkRenomme = null; render(); }},
      tkBarre("t" + t.id, p, "tfill"), h("span", {class: "tn"}, tkRef(t)), h("span", {class: "tt"}, t.title),
      h("span", {class: "tc"}, t.subs.length ? tkFaits(t) + "/" + t.subs.length : t.done ? "Fait" : p ? p + " %" : ""), tkSvg("M6 9l6 6 6-6", "chevron")),
    on ? tkCorps(t) : null);
}
function tkSection(z) {
  var items = DATA.tasks.filter(function (t) { return tkZone(t) === z; }).sort(function (a, b) {
    return (tkFini(a) && a.id !== tkOuvert) - (tkFini(b) && b.id !== tkOuvert) || tkParNumero(a, b); });
  var filtre = tkFiltre[z] || "ouverts";
  var p = items.length ? Math.floor(items.reduce(function (s, t) { return s + tkPct(t); }, 0) / items.length) : 0;
  var vus = items.filter(function (t) { return filtre === "tous" || t.id === tkOuvert || (filtre === "fermes") === tkFini(t); });
  return h("section", {class: "tz"},
    h("div", {class: "tzh"}, h("h2", {}, z), h("div", {class: "tzbar", role: "progressbar", "aria-label": "Avancement " + z, "aria-valuenow": p, "aria-valuemin": 0, "aria-valuemax": 100}, tkBarre("z" + z, p)), h("b", {}, p + " %")),
    h("div", {class: "filt", role: "group", "aria-label": "Filtre"}, [["ouverts", "Ouverts"], ["fermes", "Fermés"], ["tous", "Tous"]].map(function (f) {
      return h("button", {type: "button", "aria-pressed": String(filtre === f[0]), onclick: function () { tkFiltre[z] = f[0]; tkOuvert = null; render(); }}, f[1]); })),
    h("div", {class: "tlist"}, vus.length ? vus.map(tkTicket) : h("p", {class: "none"}, "Aucun ticket ici.")));
}
// Panneau ouvert par « + Nouveau ticket » : on choisit la catégorie, puis on nomme le ticket.
function tkPanneau() {
  return h("section", {class: "tz tznew", "aria-label": "Nouveau ticket"},
    h("div", {class: "tzh"}, h("h2", {}, "Nouveau ticket")),
    h("div", {class: "filt", role: "group", "aria-label": "Catégorie"}, ZONES.map(function (z) {
      return h("button", {type: "button", "aria-pressed": String(tkCategorie === z[0]), onclick: function () { tkCategorie = z[0]; render(); $("new-ticket").focus(); }}, z[0]); })),
    tkSaisie("new-ticket", "Nom du ticket", "Créer", "", function (v) {
      var z = tkCategorie; tkCreer(z, v); if (openZones.indexOf(z) < 0) toggleZone(z); else render();
      toast("Ticket " + tkRef(DATA.tasks[DATA.tasks.length - 1]) + " créé dans " + z + ".");
    }));
}
function tkResume() {
  var txt = document.querySelector("h1").textContent + ", état au " + new Date().toLocaleDateString("fr-FR") + " :\n" + ZONES.map(function (z) {
    return DATA.tasks.filter(function (t) { return tkZone(t) === z[0]; }).sort(tkParNumero).map(function (t) {
      return "- " + tkRef(t) + " " + t.title + " : " + tkPct(t) + " %" + t.subs.map(function (s) { return "\n    [" + (s.done ? "x" : " ") + "] " + s.title; }).join(""); }).join("\n");
  }).filter(Boolean).join("\n");
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(function () { toast("Copié. Colle-le dans ta discussion avec Claude."); }, function () { prompt("Copie ce texte :", txt); });
  else prompt("Copie ce texte :", txt);
}
var openZones = (function () { try { return JSON.parse(sessionStorage.getItem("zonesOuvertes") || "[]") || []; } catch (e) { return []; } })();
function toggleZone(n) { var i = openZones.indexOf(n); if (i < 0) openZones.push(n); else openZones.splice(i, 1); try { sessionStorage.setItem("zonesOuvertes", JSON.stringify(openZones)); } catch (e) {} render(); }
function viewTasks() {
  var ouvertes = ZONES.filter(function (z) { return openZones.indexOf(z[0]) >= 0; });
  return [
    h("div", {class: "zbar", role: "group", "aria-label": "Sections"},
      h("button", {type: "button", class: "zbtn znew" + (tkCreation ? " on" : ""), "aria-expanded": String(tkCreation), onclick: function () {
        tkCreation = !tkCreation; if (tkCreation && !tkCategorie) tkCategorie = openZones.filter(function (n) { return ZONES.some(function (z) { return z[0] === n; }); }).pop() || ZONES[0][0];
        render(); if (tkCreation) $("new-ticket").focus();
      }}, "+ Nouveau ticket"),
      ZONES.map(function (z) {
      var on = openZones.indexOf(z[0]) >= 0;
      return h("button", {type: "button", class: "zbtn" + (on ? " on" : ""), "aria-pressed": String(on), onclick: function () { toggleZone(z[0]); }}, z[0]);
    })),
    tkCreation ? tkPanneau() : null,
    ouvertes.length ? ouvertes.map(function (z) { return tkSection(z[0]); }) : tkCreation ? null : h("div", {class: "zhint"}, "Touche une section pour afficher ses tickets."),
    h("div", {class: "tools"}, h("button", {type: "button", onclick: tkResume}, "Copier l'état des tickets"), h("span", {id: "tketat"}, tkTexteEtat()))
  ];
}
