// Mode établi des fiches SCS : une section à la fois, en grand. Lit les données de la fiche
// (R = sections, P = peintures, MIXDEF = mélanges de base), donc rien à saisir en double.
(function () {
  var css = document.createElement("style");
  css.textContent = `
#etabli-ouvrir{position:fixed;top:9px;right:12px;z-index:5;font:700 15px Barlow,sans-serif;color:#142130;background:linear-gradient(90deg,#f2a81d,#e0901a);border:0;border-radius:8px;padding:11px 16px;cursor:pointer;box-shadow:0 4px 12px rgba(0,0,0,.5)}
#etabli{position:fixed;inset:0;z-index:8;display:none;flex-direction:column;color:#e2e9f0;font:16px/1.35 "JetBrains Mono",monospace;background:repeating-linear-gradient(transparent 0 2px,rgba(255,255,255,.035) 2px 3px),radial-gradient(ellipse 90% 60% at 15% 0%,rgba(80,140,195,.45),transparent 65%),linear-gradient(160deg,#1b2a39 0%,#0f161e 55%,#07090c 100%)}
#etabli.on{display:flex}
#etabli .eh{display:flex;align-items:center;gap:14px;padding:calc(14px + env(safe-area-inset-top)) 20px 12px;flex:none}
#etabli .eh img{height:46px}
#etabli h1{font:700 26px/1.1 Cinzel,serif;letter-spacing:.06em;text-transform:uppercase}
#etabli .eh p{font-size:14px;line-height:1;color:#a5b3c1;margin-top:6px}
#etabli button{font:700 17px Barlow,sans-serif;border:0;border-radius:9px;padding:15px 18px;cursor:pointer;background:#2a3b4c;color:#e2e9f0}
#etabli s{text-decoration:none}
#etabli .eh>*{min-width:0}
#etabli .eh button{margin-left:auto;font-size:16px;flex:none}
#etabli button.go{background:linear-gradient(90deg,#f2a81d,#e0901a);color:#142130}
#etabli button:focus-visible,#etabli-ouvrir:focus-visible{outline:3px solid #ffd98a;outline-offset:2px}
#etabli .ec{flex:1;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;display:grid;grid-template-columns:minmax(230px,330px) minmax(0,1fr);gap:24px;padding:0 20px 12px;align-items:start;align-content:start}
#etabli .ep{width:100%;aspect-ratio:33/44;border-radius:12px;background-size:cover;background-position:center}
#etabli .po{list-style:none;display:grid;gap:7px;margin-top:14px}
#etabli .po li{display:flex;align-items:center;gap:12px;line-height:1.15}
#etabli .po i{flex:none;width:46px;height:34px;border-radius:5px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.25)}
#etabli .po small{margin-left:auto;color:#a5b3c1;font-size:15px}
#etabli h2{font:700 31px/1.1 "JetBrains Mono",monospace;margin:0 0 18px}
#etabli .et{margin-bottom:17px}
#etabli h3{font:700 21px/1.1 "JetBrains Mono",monospace;color:#fff;display:flex;justify-content:space-between;align-items:baseline;gap:12px;margin-bottom:9px}
#etabli h3 span{font-weight:400;font-size:15px;color:#a5b3c1;text-align:right}
#etabli .mb{display:flex;height:50px;border-radius:7px;overflow:hidden;box-shadow:0 0 0 1px rgba(226,233,240,.45)}
#etabli .mb span{display:flex;align-items:center;justify-content:center;font-weight:700;font-size:25px;border-right:2px solid #0d141c;min-width:0}
#etabli .mb span:last-child{border:0}
#etabli .et p{font-size:17px;margin-top:8px}
#etabli .et em{font-style:normal;font-weight:700;color:#ffb938}
#etabli .et p u{text-decoration:none;color:#8594a3;margin:0 1px}
#etabli .et p span{white-space:nowrap}
#etabli .dense .et{margin-bottom:13px}#etabli .dense h3{font-size:18px;margin-bottom:6px}#etabli .dense .mb{height:36px}#etabli .dense .mb span{font-size:21px}#etabli .dense .et p{font-size:16px;margin-top:5px}#etabli .dense h2{margin-bottom:13px}
#etabli .en{flex:none;display:flex;gap:12px;padding:10px 20px calc(16px + env(safe-area-inset-bottom))}
#etabli .en .go{flex:1.6}#etabli .en .av{flex:1}
@media (min-width:1240px){#etabli .eh,#etabli .ec,#etabli .en{width:1200px;margin:0 auto}}
@media (max-width:600px){
#etabli-ouvrir{top:8px;right:8px;padding:11px 13px;font-size:14px}
#etabli .eh{gap:10px;padding-left:14px;padding-right:14px}#etabli .eh img{height:40px}#etabli h1{font-size:17px;letter-spacing:.03em}#etabli .eh p{font-size:12px}#etabli .eh button{font-size:14px;padding:12px}
#etabli s{display:none}
#etabli .ec{display:block;padding:0 14px 12px}
#etabli .cg{display:grid;grid-template-columns:104px 1fr;gap:14px;margin-bottom:20px;align-items:start}
#etabli .po{margin:0;gap:6px;font-size:14px}#etabli .po i{width:30px;height:24px}#etabli .po small{font-size:13px}
#etabli h2{font-size:25px}#etabli .et p{font-size:15px}
#etabli .en{padding-left:14px;padding-right:14px}#etabli .en button{padding:15px 10px;font-size:16px}
}`;
  document.head.appendChild(css);
  var n = 0, ouvert = false, corps, boite = document.createElement("div"), bouton = document.createElement("button");
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }
  function encreDe(x) { var c = [1, 3, 5].map(function (i) { return parseInt(x.substr(i, 2), 16); }); return .3 * c[0] + .59 * c[1] + .11 * c[2] > 120 ? "#0d141c" : "#fff"; }
  function joli(t) { return t.toLowerCase().replace(/(^|\s)\S/g, function (c) { return c.toUpperCase(); }); }
  var invite = [].filter.call(document.querySelectorAll(".dim"), function (e) { return /^C:\\/.test(e.textContent); })[0];
  var photo = getComputedStyle(document.getElementById("photo")).backgroundImage.replace(/"/g, "'");
  bouton.id = "etabli-ouvrir"; bouton.type = "button"; bouton.textContent = "Mode établi";
  boite.id = "etabli"; boite.setAttribute("role", "dialog"); boite.setAttribute("aria-modal", "true"); boite.setAttribute("aria-label", "Mode établi");
  function etape(t) {
    var parts = t[1];
    return '<div class="et"><h3>' + esc(t[0]) + (t[2] ? "<span>" + esc(t[2]) + "</span>" : "") + '</h3><div class="mb">' + parts.map(function (p) {
      var x = hexOf(p[0]); return '<span style="flex:' + p[1] + ";background:" + x + ";color:" + encreDe(x) + '">' + (parts.length > 1 ? p[1] : "") + "</span>"; }).join("") + "</div><p>" +
      parts.map(function (p) { return "<span>" + (parts.length > 1 ? "<em>" + p[1] + "</em> " : "") + esc(nameOf(p[0])) + "</span>"; }).join(" <u>+</u> ") + "</p></div>";
  }
  function dessiner() {
    var s = R[n];
    boite.innerHTML = '<div class="eh"><img src="../../blason.svg" alt=""><div><h1>' + esc(document.title.split(" — ")[0]) + "</h1><p>" + (invite ? "<s>" + esc(invite.textContent) + " </s>" : "") + "section " + (n + 1) + " sur " + R.length + '</p></div><button type="button" data-a="fin">Toute la fiche</button></div>' +
      '<div class="ec' + (s.s.length > 4 ? " dense" : "") + '"><div class="cg"><div class="ep" style="background-image:' + photo + '"></div><ul class="po">' + secP(s).map(function (x) {
        var ref = /\d/.test(P[x][0]) ? P[x][0] : ""; return '<li><i style="background:' + hexOf(x) + '"></i>' + esc(x) + (ref ? "<small>" + ref + "</small>" : "") + "</li>"; }).join("") + "</ul></div><div><h2>" + esc(s.n) + "</h2>" + s.s.map(etape).join("") + "</div></div>" +
      '<div class="en">' + (n ? '<button class="av" type="button" data-a="-1">Précédente</button>' : "") + (n < R.length - 1 ? '<button class="go" type="button" data-a="1">Suivante : ' + esc(joli(R[n + 1].n)) + "</button>" : '<button class="go" type="button" data-a="fin">Fini, retour à la fiche</button>') + "</div>";
  }
  function fermer() { ouvert = false; boite.classList.remove("on"); document.documentElement.style.overflow = ""; bouton.focus({preventScroll: true}); }
  bouton.addEventListener("click", function () {
    ouvert = true; dessiner(); boite.classList.add("on"); document.documentElement.style.overflow = "hidden"; history.pushState({n: "etabli"}, "");
    boite.querySelector(".en .go").focus({preventScroll: true});
  });
  boite.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    if (b.dataset.a === "fin") { history.back(); return; }
    n += Number(b.dataset.a); dessiner(); boite.querySelector(".en .go").focus({preventScroll: true});
  });
  // Le bouton retour du navigateur ferme le mode établi sans quitter la fiche.
  addEventListener("popstate", function () { if (ouvert) fermer(); });
  addEventListener("keydown", function (e) { if (ouvert && e.key === "Escape") history.back(); });
  document.body.appendChild(bouton); document.body.appendChild(boite);
})();
