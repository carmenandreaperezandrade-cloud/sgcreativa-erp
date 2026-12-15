// ===== Navegación con historial del navegador (botón Atrás/Adelante) + flechas ← → =====
// Cada pantalla del módulo Proyectos (lista, obra y sus pestañas, adicionales, Registro anual) queda en la URL (#/...).
// Las flechas de la barra usan history.back()/forward(), así que siempre coinciden con el botón del navegador.
// Se carga al final: envuelve las funciones que dibujan cada pantalla sin cambiar su lógica.
(function () {
  const NAV = { kind: "sec", sec: "Inicio", idx: 0, max: 0, restoring: false };
  const enc = encodeURIComponent, dec = decodeURIComponent;

  function hashActual() {
    switch (NAV.kind) {
      case "proy": return "#/proyectos";
      case "obra": return `#/proyectos/obra/${enc(OB.cod)}/${enc(obTab)}`;
      case "adic": return `#/proyectos/adicional/${enc(AD.obra)}/${AD.num}`;
      case "reg": return `#/proyectos/registro/${enc(RG.anio || "")}/${enc(RG.cod || "")}/${enc(RG.carpeta || "")}`;
      default: return `#/s/${enc(NAV.sec)}`;
    }
  }
  const enProyectos = () => NAV.kind != "sec";

  function sync(reemplazar) {
    if (NAV.restoring) { barra(); return; }
    const h = hashActual();
    if (h != location.hash) {
      if (reemplazar) history.replaceState({ i: NAV.idx }, "", h);
      else { NAV.idx++; NAV.max = NAV.idx; history.pushState({ i: NAV.idx }, "", h); }
    }
    barra();
  }

  // ---- barra con flechas (fuera de #view, para que no se borre al redibujar) ----
  function barra() {
    let b = document.getElementById("navbar");
    if (!b) {
      b = document.createElement("div"); b.id = "navbar";
      b.style.cssText = "display:none;gap:8px;align-items:center;padding:10px 28px 0";
      b.innerHTML = `<button class="btn2" id="navAtras" title="Atrás" onclick="history.back()">←</button><button class="btn2" id="navAdel" title="Adelante" onclick="history.forward()">→</button><span id="navTxt" style="font-size:12px;color:#7F7F7F"></span>`;
      document.getElementById("view").before(b);
    }
    b.style.display = enProyectos() ? "flex" : "none";
    const a = document.getElementById("navAtras"), f = document.getElementById("navAdel");
    a.disabled = NAV.idx <= 0; f.disabled = NAV.idx >= NAV.max;
    a.style.opacity = a.disabled ? ".35" : "1"; f.style.opacity = f.disabled ? ".35" : "1";
  }

  // ---- envolver las pantallas ----
  const _go = go; go = function (el, n, d) { NAV.kind = "sec"; NAV.sec = n; _go(el, n, d); sync(); };
  const _proy = proyectos; proyectos = function () { NAV.kind = "proy"; _proy(); sync(); };
  const _obra = obra; obra = function (cod) { _obra(cod); if (!RG_CTX) { NAV.kind = "obra"; sync(); } };
  const _reg = registro; registro = function () { NAV.kind = "reg"; _reg(); sync(); };
  const _edit = editAdic; editAdic = function (c, n) { _edit(c, n); NAV.kind = "adic"; sync(); };

  // ---- restaurar la pantalla según la URL (Atrás / Adelante / recarga / enlace compartido) ----
  function restaurar() {
    const p = location.hash.replace(/^#\/?/, "").split("/").map(dec);
    NAV.restoring = true;
    try {
      RG_CTX = false;
      if (p[0] == "proyectos") {
        setMenu("Proyectos");
        if (p[1] == "obra" && DB.obras.find(o => o.cod == p[2])) { obTab = p[3] || "Resumen financiero"; NAV.kind = "obra"; obra(p[2]); }
        else if (p[1] == "adicional" && DB.adics.find(a => a.obra == p[2] && a.num == +p[3])) { NAV.kind = "adic"; editAdic(p[2], +p[3]); }
        else if (p[1] == "registro") { RG = { anio: p[2] ? +p[2] : null, cod: p[3] || null, carpeta: p[4] || null, q: "" }; NAV.kind = "reg"; registro(); }
        else { NAV.kind = "proy"; proyectos(); }
      } else {
        const n = p[0] == "s" && p[1] ? p[1] : "Inicio";
        const a = [...document.querySelectorAll("aside a")].find(x => x.textContent.replace(/^\d+/, "").trim() == n) || document.querySelector("aside a");
        NAV.kind = "sec"; NAV.sec = n; _go(a, n, "");
      }
    } finally { NAV.restoring = false; }
    scrollTo(0, 0); barra();
  }

  window.addEventListener("popstate", e => { NAV.idx = (e.state && e.state.i) || 0; restaurar(); });

  // ---- arranque: si la URL ya trae una pantalla (recarga o enlace), mostrarla ----
  NAV.idx = (history.state && history.state.i) || 0; NAV.max = NAV.idx;
  if (location.hash) restaurar(); else { NAV.kind = "sec"; NAV.sec = "Inicio"; sync(true); }
})();
