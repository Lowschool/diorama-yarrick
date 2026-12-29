// Onglets Photos et Matériaux, partagés par les pages projet (appelés par render()).

/* ---- Photos : une grande photo à côté des vignettes rangées par étape ---- */
var phChoix = null;
function phPeriode(l) {
  function court(v) { var d = new Date(v + "T12:00"); return isNaN(d) ? "" : d.toLocaleDateString("fr-FR", {day: "numeric", month: "short"}); }
  var j = l.map(function (p) { return p.date || ""; }).filter(Boolean).sort();
  if (!j.length) return "";
  return j[0] === j[j.length - 1] ? court(j[0]) : court(j[0]) + " au " + court(j[j.length - 1]);
}
function viewPhotos() {
  if (!DATA.photos.length) return h("div", {class: "empty"}, h("strong", {class: "etitle"}, "Aucune photo pour l'instant"), "Les photos des étapes viendront ici.");
  var names = albumNames();
  if (names.length && album === null) return viewAlbums(names);
  phase = "all";
  var l = photoList(), etapes = [];
  l.slice().sort(byOrder).forEach(function (p) { if (etapes.indexOf(p.phase || "") < 0) etapes.push(p.phase || ""); });
  var choisie = l.filter(function (p) { return p.id === phChoix; })[0] || l.filter(function (p) { return p.cover; })[0] || l[l.length - 1];
  var img = h("img", {alt: ""}), titre = h("b", {}), info = h("span", {}), vues = {};
  function montrer(p) {
    if (vues[choisie.id]) vues[choisie.id].setAttribute("aria-pressed", "false");
    choisie = p; phChoix = p.id; vues[p.id].setAttribute("aria-pressed", "true");
    img.src = p.full; img.style.objectPosition = p.cadre || ""; img.alt = p.title || p.code; titre.textContent = p.title || p.code;
    info.textContent = [p.code, p.date ? fmtDate(p.date) : ""].filter(Boolean).join(", ") + (p.desc ? ". " + p.desc : "");
  }
  var groupes = etapes.map(function (e) {
    var ps = l.filter(function (p) { return (p.phase || "") === e; }), seul = etapes.length === 1;
    return h("section", {class: "phg" + (seul ? " seul" : ps.length <= 3 ? " demi" : "")},
      e ? h("h2", {}, e, h("small", {}, phPeriode(ps))) : null,
      h("div", {class: "phv"}, ps.map(function (p) {
        return vues[p.id] = h("button", {type: "button", "aria-pressed": "false", "aria-label": p.code + (p.title ? ", " + p.title : ""), onclick: function () { montrer(p); }}, h("img", {src: p.thumb, alt: "", loading: "lazy"}));
      })));
  });
  var grande = h("button", {type: "button", class: "phbig", "aria-label": "Agrandir la photo", onclick: function () { openLb(l.indexOf(choisie)); }}, img, h("span", {class: "phcap"}, titre, info));
  montrer(choisie);
  return [
    names.length ? h("div", {class: "crumb"}, h("button", {class: "chip", type: "button", onclick: function () { album = null; render(); }}, "‹ Dossiers"), h("strong", {}, album || "Autres photos")) : null,
    h("div", {class: "phj"}, grande, h("div", {class: "phr"}, groupes))
  ];
}

/* ---- Matériaux : nuancier ---- */
function nuLum(hex) { return .3 * parseInt(hex.substr(1, 2), 16) + .59 * parseInt(hex.substr(3, 2), 16) + .11 * parseInt(hex.substr(5, 2), 16); }
function nuHex(p) { return /^#[0-9a-fA-F]{6}$/.test(p.hex || "") ? p.hex : "#3a4653"; }
var NU_ORDRE = ["Rouges", "Oranges", "Chairs & oranges", "Chairs & os", "Jaunes", "Bruns", "Verts", "Bleu", "Bleus", "Violets", "Roses", "Neutres", "Métaux", "Lavis", "Médiums", "Effets"];
function nuRang(f) { var i = NU_ORDRE.indexOf(f); return i < 0 ? 99 : i; }
function nuancier(paints) {
  var recs = (DATA.recipes || []).slice().sort(byOrder), sel = recs.filter(function (r) { return r.id === hlRecipe; })[0], dans = {};
  if (sel) (sel.steps || []).forEach(function (s) { dans[s.ref] = true; });
  // Les fiches aux peintures strictement identiques partagent un seul bouton (DG-001 · 002…).
  var grps = [], sig = {};
  recs.forEach(function (r) { var k = JSON.stringify((r.steps || []).map(function (s) { return s.ref; })); if (!(k in sig)) { sig[k] = grps.length; grps.push([]); } grps[sig[k]].push(r); });
  function nom(g) { if (g.length === 1) return g[0].title; var p = (g[0].title.match(/^(.*?)(\d+)$/) || [])[1]; return g.map(function (r, i) { return i && p && r.title.indexOf(p) === 0 ? r.title.slice(p.length) : r.title; }).join(" · "); }
  var fams = [];
  paints.forEach(function (p) { var f = p.family || "Autres"; if (fams.indexOf(f) < 0) fams.push(f); });
  fams.sort(function (a, b) { return nuRang(a) - nuRang(b); });
  // Grille de 11 colonnes : une pour le nom de la famille, puis ses peintures. Au-delà de 9 familles,
  // les petites partagent une ligne pour que tout reste visible sans défiler.
  var lignes = [], plusieurs = fams.length > 9;
  fams.forEach(function (f) {
    var ps = paints.filter(function (p) { return (p.family || "Autres") === f; }).sort(function (a, b) { return nuLum(nuHex(b)) - nuLum(nuHex(a)); });
    var l = plusieurs && lignes.filter(function (x) { return x.n + ps.length + 1 <= 11; })[0];
    if (!l) { l = {n: 0, fams: []}; lignes.push(l); }
    l.n += ps.length + 1; l.fams.push([f, ps]);
  });
  return [
    recs.length ? h("div", {class: "rpick"}, h("span", {class: "rpl"}, "Peintures de la fiche"), grps.map(function (g) {
      var on = g.some(function (x) { return x.id === hlRecipe; });
      return h("button", {type: "button", class: "chip small", "aria-pressed": String(on), onclick: function () { hlRecipe = on ? null : g[0].id; render(); }}, nom(g)); })) : null,
    h("div", {class: "nu" + (sel ? " choix" : "")}, lignes.map(function (l) {
      return h("div", {class: "nul"}, l.fams.map(function (f) {
        return h("section", {class: "nuf"}, h("h2", {}, f[0] === "Bleu" ? "Bleus" : f[0]), h("ul", {}, f[1].map(function (p) {
          var x = nuHex(p);
          return h("li", {class: dans[p.id] || dans[p.ref] ? "dans" : null, style: "background:" + x + ";color:" + (nuLum(x) > 115 ? "#0d141c" : "#fff")}, h("b", {}, p.name || ""), h("small", {}, (p.ref || "").replace("AK Interactive", "AK")));
        })));
      }));
    }))
  ];
}
function viewMaterials() {
  if (!DATA.materials.length) return h("div", {class: "empty"}, h("strong", {class: "etitle"}, "Aucun matériau pour l'instant"), "Les peintures et matériaux utilisés viendront ici.");
  var l = DATA.materials.slice().sort(byOrder), sections = [];
  function peinture(m) { return m.ref || m.hex; }
  var paints = l.filter(peinture), autres = l.filter(function (m) { return !peinture(m); });
  autres.forEach(function (m) { var s = m.section || "Autres"; if (sections.indexOf(s) < 0) sections.push(s); });
  return [paints.length ? nuancier(paints) : null].concat(sections.map(function (s) {
    var items = autres.filter(function (m) { return (m.section || "Autres") === s; });
    var sec = h("section", {class: "msec" + (openSecs[s] ? " open" : "")});
    var head = h("button", {type: "button", class: "mhead", "aria-expanded": String(!!openSecs[s]), onclick: function () {
      openSecs[s] = !openSecs[s]; sec.className = "msec" + (openSecs[s] ? " open" : ""); head.setAttribute("aria-expanded", String(openSecs[s]));
      try { localStorage.setItem(OPEN_KEY, JSON.stringify(openSecs)); } catch (e) {}
    }}, h("span", {}, s), h("small", {}, items.length), h("i", {}), chevron());
    sec.appendChild(head);
    sec.appendChild(h("div", {class: "mbody"}, h("div", {}, h("div", {class: "minner"}, h("ul", {class: "mlist"}, items.map(function (m) {
      return h("li", {class: "mrow" + (m.image ? " mwithimg" : "")}, m.image ? h("img", {class: "mimg", src: m.image, alt: m.name || "", loading: "lazy"}) : null, h("div", {}, h("div", {class: "mname"}, m.name || ""), m.usage ? h("p", {class: "musage"}, m.usage) : null)); }))))));
    return sec;
  }));
}
