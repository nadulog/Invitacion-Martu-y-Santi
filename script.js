(function () {
  "use strict";
  var EVENTO = new Date("2027-02-20T21:00:00-03:00");
  var quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var main = $(".invitacion");

  /* ---------- Entrada y música de fondo ---------- */
  var audio = $("#musica-fondo"), sonido = $("#sonido"), seguir = false;
  function verSonido() {
    var suena = !audio.paused;
    sonido.classList.toggle("sonando", suena);
    sonido.setAttribute("aria-label", suena ? "Pausar música" : "Activar música");
  }
  function sonar() { audio.volume = .72; var p = audio.play(); if (p) p.catch(verSonido); }
  audio.addEventListener("play", verSonido);
  audio.addEventListener("pause", verSonido);
  main.inert = true;
  $$("[data-entrar]").forEach(function (b) {
    b.addEventListener("click", function () {
      if (b.dataset.entrar === "con") sonar();
      $("#entrada").classList.add("lista");
      document.body.classList.remove("en-entrada");
      main.inert = false; sonido.hidden = false;
    });
  });
  sonido.addEventListener("click", function () { if (audio.paused) sonar(); else audio.pause(); });
  document.addEventListener("visibilitychange", function () { // al salir (Spotify, Maps, WhatsApp) se pausa y al volver sigue
    if (document.hidden) { seguir = !audio.paused; audio.pause(); } else if (seguir) { seguir = false; sonar(); }
  });

  /* ---------- Cuenta regresiva ---------- */
  function contar() {
    var s = Math.max(0, Math.floor((EVENTO - Date.now()) / 1000));
    var v = { dias: Math.floor(s / 86400), horas: Math.floor(s / 3600) % 24, minutos: Math.floor(s / 60) % 60, segundos: s % 60 };
    for (var k in v) document.getElementById(k).textContent = String(v[k]).padStart(2, "0");
  }
  contar();
  setInterval(contar, 1000);

  /* ---------- Avisos, copiar y modales ---------- */
  function avisar(el, texto) {
    el.textContent = texto;
    el.classList.add("ver");
    clearTimeout(el.reloj);
    el.reloj = setTimeout(function () { el.classList.remove("ver"); }, 2400);
  }
  function copiarViejo(texto, dentro) { // para navegadores sin portapapeles (o vista previa sin https)
    var t = document.createElement("textarea");
    t.value = texto; t.readOnly = true; t.style.cssText = "position:absolute;opacity:0;top:0;font-size:16px";
    dentro.appendChild(t); t.select(); t.setSelectionRange(0, texto.length);
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (_e) {}
    t.remove();
    return ok;
  }
  $$("[data-copia]").forEach(function (b) {
    b.addEventListener("click", function () {
      var hoja = b.closest(".hoja"), aviso = hoja.querySelector(".aviso"), texto = b.dataset.copia;
      var bien = function () { avisar(aviso, b.dataset.aviso); };
      var plan = function () { if (copiarViejo(texto, hoja)) bien(); else avisar(aviso, texto); };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(texto).then(bien, plan); else plan();
    });
  });
  $$("[data-abre]").forEach(function (b) {
    b.addEventListener("click", function () {
      document.getElementById(b.dataset.abre).showModal();
      document.body.classList.add("modal-abierto");
    });
  });
  $$("dialog").forEach(function (d) {
    d.addEventListener("click", function (e) { if (e.target === d || e.target.closest("[data-cerrar]")) d.close(); });
    d.addEventListener("close", function () { document.body.classList.remove("modal-abierto"); });
  });
  // Enlaces todavía sin completar: avisan en lugar de recargar la página
  $$("[data-falta]").forEach(function (a) {
    a.addEventListener("click", function (e) {
      if (!a.getAttribute("href")) { e.preventDefault(); avisar($("#aviso"), a.dataset.falta); }
    });
  });

  /* ---------- Destello que recorre el hilo, sección por sección ---------- */
  var NS = "http://www.w3.org/2000/svg", LARGO = 120;
  function ponerHilo(sec) {
    var nombre = sec.dataset.hilo, tramos = (window.HILO || {})[nombre];
    if (!tramos || !sec.animate) return;
    var svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", "hilo"); svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("viewBox", nombre === "footer" ? "0 0 2172 724" : "0 0 941 1672");
    sec.appendChild(svg);
    var partes = tramos.map(function (d) {
      var ps = ["halo", "brillo"].map(function (c) {
        var p = document.createElementNS(NS, "path");
        p.setAttribute("class", c); p.setAttribute("d", d); svg.appendChild(p); return p;
      });
      return { ps: ps, largo: ps[0].getTotalLength() };
    });
    var total = partes.reduce(function (s, p) { return s + p.largo + LARGO; }, 0), dur = Math.max(3200, total * 2.1), anims = [], ido = 0;
    partes.forEach(function (p) {
      var ini = ido / total * .86, fin = (ido + p.largo + LARGO) / total * .86; // la última parte del ciclo es pausa
      ido += p.largo + LARGO;
      p.ps.forEach(function (el) {
        el.style.strokeDasharray = LARGO + " " + (p.largo + LARGO * 2);
        var a = el.animate([
          { strokeDashoffset: LARGO, visibility: "hidden", offset: 0 },
          { strokeDashoffset: LARGO, visibility: "visible", offset: ini },
          { strokeDashoffset: -p.largo, visibility: "visible", offset: fin },
          { strokeDashoffset: -p.largo, visibility: "hidden", offset: 1 }
        ], { duration: dur, iterations: Infinity });
        a.pause(); anims.push(a);
      });
    });
    new IntersectionObserver(function (es) {
      var ve = es[es.length - 1].isIntersecting;
      anims.forEach(function (a) { if (ve) a.play(); else a.pause(); });
    }).observe(sec);
  }
  if (!quieto) $$("[data-hilo]").forEach(ponerHilo);

  /* ---------- Pedacitos plateados (recortados de la pieza) ---------- */
  var TAM = [76, 36, 64, 40, 59];
  function pedacito(i, donde) {
    var im = new Image();
    im.src = "assets/plata-" + (i % 5 + 1) + ".webp"; im.alt = ""; im.className = "pedacito";
    im.style.setProperty("--t", TAM[i % 5]);
    donde.appendChild(im);
    return im;
  }
  var azar = function (a, b) { return a + Math.random() * (b - a); };
  function caida() { // al descubrir la fecha caen hacia el contador
    var u = main.clientWidth / 941, sec = $(".fecha"), base = sec.offsetTop + 600 * u;
    for (var i = 0; i < 26; i++) {
      var im = pedacito(i, main), x = azar(60, 840) * u, y = base + azar(60, 540) * u, g = azar(-180, 180);
      var t = function (dx, dy, r) { return "translate(" + (x + dx * u) + "px," + (y + dy * u) + "px) rotate(" + r + "deg)"; };
      im.animate([
        { transform: t(0, 0, g), opacity: 1, easing: "ease-out" },
        { transform: t(azar(-40, 40), -azar(20, 70), g + 70), opacity: 1, offset: .16, easing: "cubic-bezier(.45,.05,.8,.6)" },
        { transform: t(azar(-110, 110), 1150, g + azar(260, 620)), opacity: 1, offset: .9 },
        { transform: t(0, 1300, g + 640), opacity: 0 }
      ], { duration: azar(1900, 3100), delay: azar(0, 260), fill: "both" }).onfinish = function () { this.effect.target.remove(); };
    }
  }
  var nums = $$(".num"), cuenta = $(".cuenta");
  function aterrizar() { // y en el contador se transforman en los cuatro papelitos
    var u = main.clientWidth / 941;
    nums.forEach(function (n, i) {
      var im = pedacito(i, cuenta), w = TAM[i] * u, x = n.offsetLeft - w / 2, y = n.offsetTop - w / 2;
      var t = function (dx, dy, r, s) { return "translate(" + (x + dx * u) + "px," + (y + dy * u) + "px) rotate(" + r + "deg) scale(" + s + ")"; };
      im.animate([
        { transform: t(i % 2 ? 90 : -70, -620, -260, 1), opacity: 0 },
        { opacity: 1, offset: .15 },
        { transform: t(0, 0, 0, 1.1), opacity: 1, offset: .72, easing: "ease-out" },
        { transform: t(0, 0, i % 2 ? 8 : -9, 3), opacity: 0 }
      ], { duration: 1500, delay: i * 170, fill: "both", easing: "cubic-bezier(.4,.1,.7,.9)" }).onfinish = function () { im.remove(); };
      setTimeout(function () { n.classList.remove("espera"); }, 1120 + i * 170);
    });
  }

  /* ---------- Raspadita ---------- */
  var lienzo = $("#tapa"), zona = $("#raspar"), ctx = lienzo.getContext("2d", { willReadFrequently: true });
  var CLAVE = "martu-santi-fecha", lamina = new Image();
  var w = 0, empezo = false, lista = false, raspando = false, ultimo = null, pasos = 0, lleno = 0;

  function pintar() {
    var r = lienzo.getBoundingClientRect();
    if (empezo || !r.width || !lamina.naturalWidth) return;
    var dpr = Math.min(devicePixelRatio || 1, 2);
    w = r.width;
    lienzo.width = Math.round(r.width * dpr); lienzo.height = Math.round(r.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.drawImage(lamina, 0, 0, r.width, r.height);
    document.body.classList.add("tapada");
    lleno = cubierto();
  }
  function cubierto() { // se mide solo el papel plateado (x 40-900, y 640-1270 de la pieza)
    var u = lienzo.width / 941, d = ctx.getImageData(40 * u, 640 * u, 860 * u, 630 * u).data, n = 0;
    for (var i = 3; i < d.length; i += 92) if (d[i] > 40) n++;
    return n;
  }
  function raspar(e) {
    var r = lienzo.getBoundingClientRect(), p = { x: e.clientX - r.left, y: e.clientY - r.top }, a = ultimo || p;
    ctx.globalCompositeOperation = "destination-out";
    ctx.lineCap = "round";
    // trazo principal y dos finitos a los costados, para que el borde quede rasgado
    [[0, .17], [.095, .035], [-.09, .045]].forEach(function (t) {
      ctx.lineWidth = w * t[1]; ctx.beginPath();
      ctx.moveTo(a.x + w * t[0], a.y + w * t[0] * .7); ctx.lineTo(p.x + w * t[0] + .01, p.y + w * t[0] * .7); ctx.stroke();
    });
    ultimo = p;
  }
  function abrir() {
    lista = true; raspando = false;
    lienzo.classList.add("lista");
    zona.classList.add("lista");
    document.body.classList.remove("bloqueada");
    try { sessionStorage.setItem(CLAVE, "1"); } catch (_e) {}
  }
  function descubrir() {
    if (lista) return;
    abrir();
    if (quieto || !main.animate) return;
    caida();
    nums.forEach(function (n) { n.classList.add("espera"); });
    var ojo = new IntersectionObserver(function (es) {
      if (es.some(function (e) { return e.isIntersecting; })) { ojo.disconnect(); aterrizar(); }
    }, { rootMargin: "0px 0px -18% 0px" });
    ojo.observe(nums[0]);
  }
  function revisar() { if (cubierto() < lleno * .55) descubrir(); }

  var yaEsta = false;
  try { yaEsta = sessionStorage.getItem(CLAVE) === "1"; } catch (_e) {}
  if (yaEsta) abrir();
  else {
    document.body.classList.add("bloqueada");
    zona.addEventListener("pointerdown", function (e) {
      if (lista || !lleno) return;
      empezo = raspando = true; ultimo = null;
      try { zona.setPointerCapture(e.pointerId); } catch (_e) {}
      raspar(e);
    });
    zona.addEventListener("pointermove", function (e) {
      if (!raspando) return;
      raspar(e);
      if (++pasos % 12 === 0) revisar();
    });
    ["pointerup", "pointercancel"].forEach(function (t) {
      zona.addEventListener(t, function () { if (raspando) { raspando = false; revisar(); } });
    });
    zona.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); descubrir(); } });
    lamina.onload = pintar;
    lamina.onerror = abrir; // si la lámina no carga, que nadie quede trabado
    lamina.src = "assets/raspadita.webp";
    addEventListener("resize", pintar);
  }
})();
