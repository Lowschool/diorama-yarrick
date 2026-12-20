/* Synchro des coches entre appareils via un script Google (feuille Drive de Skw). */
(function () {
  var URL_SYNC = "";
  function lireLocal(k) { try { return JSON.parse(localStorage.getItem(k) || "{}") || {}; } catch (e) { return {}; } }
  function ecrireLocal(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function fusion(a, b) {
    var r = {}, k;
    for (k in a) r[k] = a[k];
    for (k in b) if (b[k] && (!r[k] || (Number(b[k].at) || 0) > (Number(r[k].at) || 0))) r[k] = b[k];
    return r;
  }
  function recuperer(k) {
    if (!URL_SYNC) return Promise.resolve(lireLocal(k));
    return fetch(URL_SYNC + "?k=" + encodeURIComponent(k) + "&t=" + Date.now(), {cache: "no-store"})
      .then(function (r) { return r.json(); })
      .then(function (d) { var m = fusion(lireLocal(k), d || {}); ecrireLocal(k, m); return m; })
      .catch(function () { return lireLocal(k); });
  }
  function envoyer(k) {
    if (!URL_SYNC) return Promise.resolve(null);
    return fetch(URL_SYNC, {method: "POST", headers: {"Content-Type": "text/plain;charset=utf-8"}, body: JSON.stringify({k: k, etat: lireLocal(k)})})
      .then(function (r) { return r.json(); })
      .then(function (d) { var m = fusion(lireLocal(k), d || {}); ecrireLocal(k, m); return m; })
      .catch(function () { return null; });
  }
  window.Synchro = {actif: !!URL_SYNC, recuperer: recuperer, envoyer: envoyer, lireLocal: lireLocal, ecrireLocal: ecrireLocal};
})();
