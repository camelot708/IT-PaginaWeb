/* Núcleo de la página: revelado, navegación, hero, capas, cambio de contexto, dominio. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.PO.$ = $; window.PO.$$ = $$; window.PO.reduce = reduce;
  var L = window.PO.LAYERS;

  /* ---------- Revelado al entrar en pantalla ---------- */
  var io = "IntersectionObserver" in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
  }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }) : null;
  $$(".rv, .wipe").forEach(function (n) { if (io) io.observe(n); else n.classList.add("in"); });
  window.PO.onSeen = function (node, fn, th) {
    if (!node) return;
    if (!("IntersectionObserver" in window)) { fn(); return; }
    var o = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { o.disconnect(); fn(); } }, { threshold: th || 0.3 });
    o.observe(node);
  };

  /* ---------- Navegación activa ---------- */
  var links = $$(".nav a");
  var secs = links.map(function (a) { return $(a.getAttribute("href")); });
  if ("IntersectionObserver" in window) {
    var spy = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        links.forEach(function (a) { a.setAttribute("aria-current", String(a.getAttribute("href") === "#" + e.target.id)); });
        var cur = $('.nav a[aria-current="true"]');
        if (cur && cur.scrollIntoView && window.innerWidth < 900) { var nv = $(".nav"); nv.scrollTo({ left: cur.offsetLeft - 20, behavior: "smooth" }); }
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    secs.forEach(function (s) { if (s) spy.observe(s); });
  }

  /* ---------- Lluvia de datos del hero ---------- */
  (function rain() {
    var cv = $("#rain"); if (!cv || reduce) return;
    var cx = cv.getContext("2d"), W, H, cols, drops, fs = 15, run = true, last = 0;
    var chars = "0123456789ABCDEF";
    function size() {
      var r = cv.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2);
      W = cv.width = r.width * d; H = cv.height = r.height * d; cx.setTransform(d, 0, 0, d, 0, 0);
      W = r.width; H = r.height; cols = Math.ceil(W / fs);
      drops = []; for (var i = 0; i < cols; i++) drops.push(Math.random() * -H / fs);
      cx.fillStyle = "#07040d"; cx.fillRect(0, 0, W, H);
    }
    function frame(t) {
      if (!run) return;
      requestAnimationFrame(frame);
      if (t - last < 55) return; last = t;
      cx.fillStyle = "rgba(7,4,13,0.14)"; cx.fillRect(0, 0, W, H);
      cx.font = fs + "px 'JetBrains Mono', monospace";
      for (var i = 0; i < cols; i++) {
        var y = drops[i] * fs;
        cx.fillStyle = i % 9 === 0 ? "#ff2e74" : "#12e8f5";
        cx.globalAlpha = i % 9 === 0 ? 0.55 : 0.32;
        cx.fillText(chars[(Math.random() * 16) | 0], i * fs, y);
        if (y > H && Math.random() > 0.975) drops[i] = 0;
        drops[i] += 1;
      }
      cx.globalAlpha = 1;
    }
    size(); window.addEventListener("resize", size);
    new IntersectionObserver(function (es) { var v = es[0].isIntersecting; if (v && !run) { run = true; requestAnimationFrame(frame); } run = v; }, { threshold: 0 }).observe(cv);
    requestAnimationFrame(frame);
  })();

  /* ---------- Hero: pila de capas con un pulso que desciende ---------- */
  (function hero() {
    var stack = $("#heroStack"), log = $("#heroLog"); if (!stack) return;
    var rows = [];
    L.forEach(function (l, i) {
      if (l.id === "os") { var b = document.createElement("div"); b.className = "hud-bar"; b.textContent = "modo núcleo"; stack.appendChild(b); }
      var r = document.createElement("div"); r.className = "hud-row" + (l.zone === "kernel" ? " kern" : "");
      r.innerHTML = "<i>" + l.n + "</i><span>" + l.name + "</span><small>" + l.short + "</small>";
      stack.appendChild(r); rows.push(r);
    });
    var lines = [];
    function say(txt, cls) {
      lines.push('<div class="' + (cls || "") + '"><b>' + new Date().toTimeString().slice(3, 8) + "</b> " + txt + "</div>");
      if (lines.length > 4) lines.shift();
      log.innerHTML = lines.join("");
    }
    var seq = [0, 1, 2, 3, 4, 5, 4, 3, 2, 1, 0];
    var k = 0;
    function tick() {
      rows.forEach(function (r) { r.classList.remove("on"); });
      var i = seq[k % seq.length]; rows[i].classList.add("on");
      var down = k % seq.length <= 5;
      if (down) say(L[i].log); else if (i === 4) say("irq: la tarjeta avisa que terminó", "hot"); else if (i === 2) say("kernel: desbloquea el proceso", "hot"); else if (i === 0) say("app: dibuja la respuesta", "ok");
      k++;
    }
    say("boot: sistema listo", "ok"); tick();
    if (!reduce) setInterval(tick, 900);
  })();

  /* ---------- 01 Capas ---------- */
  (function layers() {
    var list = $("#stackList"), det = $("#detail"); if (!list) return;
    var btns = [];
    function priv(txt, cls) { var li = document.createElement("li"); li.innerHTML = '<div class="priv ' + (cls || "") + '"><span>' + txt + "</span></div>"; list.appendChild(li); }
    L.forEach(function (l, i) {
      if (l.id === "os") priv("Usuario ▲ · núcleo ▼");
      if (l.id === "isa") priv("Software ▲ · hardware ▼", "priv--hw");
      var li = document.createElement("li"), b = document.createElement("button");
      b.type = "button"; b.className = "stack-btn"; b.setAttribute("aria-pressed", "false");
      b.innerHTML = "<i>" + l.n + "</i>" + l.name + "<small>" + l.short + "</small>";
      b.addEventListener("click", function () { walkStop(); select(i); });
      li.appendChild(b); list.appendChild(li); btns.push(b);
    });
    function select(i) {
      btns.forEach(function (b, j) { b.setAttribute("aria-pressed", String(i === j)); });
      var l = L[i], zone = l.zone === "user" ? "modo usuario" : l.zone === "kernel" ? "modo núcleo" : "hardware";
      det.innerHTML = "<h3>" + l.name + '</h3><span class="chip' + (l.zone === "kernel" ? " chip--hot" : "") + '">' + zone + "</span><p>" + l.what + "</p><dl><div><dt>Qué oculta a la capa de arriba</dt><dd>" + l.hides + "</dd></div>" +
        "<div><dt>Se puede reemplazar</dt><dd>" + (l.swap || "Mientras respete su interfaz, esta capa puede reconstruirse por completo sin romper nada de lo que tiene encima.") + "</dd></div></dl>";
    }
    select(2);

    var narr = $("#narr"), wb = $("#walkBtn"), timers = [];
    function walkStop() { timers.forEach(clearTimeout); timers = []; btns.forEach(function (b) { b.classList.remove("walk"); }); wb.disabled = false; }
    wb.addEventListener("click", function () {
      walkStop(); wb.disabled = true;
      var t = 0;
      L.forEach(function (l, i) {
        timers.push(setTimeout(function () {
          btns.forEach(function (b) { b.classList.remove("walk"); }); btns[i].classList.add("walk");
          narr.innerHTML = "<b>↓ " + l.name + ".</b> " + l.walk;
        }, t)); t += 1700;
      });
      for (var i = L.length - 2; i >= 0; i--) {
        (function (i) { timers.push(setTimeout(function () { btns.forEach(function (b) { b.classList.remove("walk"); }); btns[i].classList.add("walk"); }, t)); t += 380; })(i);
      }
      timers.push(setTimeout(function () { narr.innerHTML = "<b>↑ Regreso.</b> " + PO.WALK_BACK; }, t - 5 * 380));
      timers.push(setTimeout(function () { walkStop(); }, t + 400));
    });
    PO.walkStop = walkStop;
  })();

  /* ---------- 03 Esperar vs. timbre ---------- */
  (function poll() {
    var p = $("#poll"), b = $("#pollBtn"); if (!p) return;
    function go() { p.classList.remove("go"); void p.offsetWidth; p.classList.add("go"); }
    b.addEventListener("click", go);
    PO.onSeen($("#pollBox"), go, 0.4);
  })();

  /* ---------- 04 Cambio de contexto: carril animado ---------- */
  (function swim() {
    var cur = $("#swCur"), cap = $("#swCap"), btn = $("#swPlay"); if (!cur) return;
    var phases = [
      [0, 130, "P0 ejecuta su programa con normalidad."],
      [130, 230, "① Entra un evento al núcleo. El sistema operativo guarda el PCB de P0 (registros, estado) y carga el de P1."],
      [230, 330, "② P1 ejecuta justo donde se había quedado la última vez."],
      [330, 430, "③ Se le acaba el quantum o se bloquea. El sistema operativo guarda el PCB de P1 y carga el de P0."],
      [430, 620, "④ P0 reanuda exactamente en su instrucción pendiente. Ninguno de los dos notó nada."]
    ];
    var raf = 0, t0 = 0, dur = 9000;
    function setX(x) {
      cur.setAttribute("x1", x); cur.setAttribute("x2", x);
      for (var i = 0; i < phases.length; i++) if (x >= phases[i][0] && x < phases[i][1]) { cap.textContent = phases[i][2]; break; }
    }
    function step(t) { if (!t0) t0 = t; var f = Math.min((t - t0) / dur, 1); setX(f * 620); if (f < 1) raf = requestAnimationFrame(step); else btn.disabled = false; }
    function play() { cancelAnimationFrame(raf); t0 = 0; btn.disabled = true; if (reduce) { setX(0); dur = 1; } raf = requestAnimationFrame(step); }
    btn.addEventListener("click", play);
    setX(0);
    PO.onSeen($("#swimBox"), play, 0.5);
  })();

  /* ---------- 04 Cuestionario ---------- */
  (function quiz() {
    var box = $("#quiz"), sc = $("#score"); if (!box) return;
    var ok = 0, done = 0;
    PO.QUIZ.forEach(function (it, i) {
      var q = document.createElement("div"); q.className = "q";
      q.innerHTML = "<p>" + it.q + '</p><div class="ans"><button type="button" data-v="1" aria-label="Sí hay cambio de contexto">Sí</button><button type="button" data-v="0" aria-label="No hay cambio de contexto">No</button></div><p class="why"></p>';
      $$("button", q).forEach(function (b) {
        b.addEventListener("click", function () {
          var v = b.dataset.v === "1", right = v === it.a;
          q.classList.add("done", right ? "right" : "wrong"); b.classList.add("pick");
          $(".why", q).innerHTML = "<b>" + (right ? "Correcto. " : "No exactamente. ") + (it.a ? "Sí hay cambio." : "No hay cambio.") + "</b> " + it.w;
          done++; if (right) ok++;
          sc.textContent = "Aciertos: " + ok + " de " + PO.QUIZ.length + (done === PO.QUIZ.length ? (ok === PO.QUIZ.length ? " — perfecto" : " — revisa los rojos") : "");
        });
      });
      box.appendChild(q);
    });
    sc.textContent = "Aciertos: 0 de " + PO.QUIZ.length;
    var m = $("#measure"); if (m) PO.onSeen(m, function () { m.classList.add("go"); }, 0.3);
  })();

  /* ---------- 07 Dominio: DHCP y pasos ---------- */
  (function dominio() {
    var btn = $("#dhcpBtn"), say = $("#dhcpSay"), fly = $("#pktFly"), ip = $("#xpIp"), wire = $("#wire"); if (!btn) return;
    var msgs = [
      { n: "DISCOVER", d: "r2l", t: "<b>Cliente → todos.</b> «¿Hay algún servidor DHCP por aquí?» Grita a toda la red porque todavía no tiene IP." },
      { n: "OFFER", d: "l2r", t: "<b>Servidor → cliente.</b> «Tengo una dirección libre para ti.» Ofrece una del ámbito 192.168.100.2 a .254." },
      { n: "REQUEST", d: "r2l", t: "<b>Cliente → servidor.</b> «Esa me sirve, la quiero.»" },
      { n: "ACK", d: "l2r", t: "<b>Servidor → cliente.</b> «Es tuya. Tu DNS es 192.168.100.1.» El cliente configura su red y ya puede unirse al dominio. Todo esto viaja sobre UDP, una capa 4 del modelo OSI." }
    ];
    var timers = [];
    function vertical() { return window.matchMedia("(max-width: 640px)").matches; }
    function fire(m) {
      fly.textContent = m.n; fly.className = "pkt-fly " + m.d; say.innerHTML = m.t;
      var v = vertical(), w = wire.clientWidth - fly.offsetWidth, h = wire.clientHeight - fly.offsetHeight;
      var a = v ? (m.d === "l2r" ? [0, h] : [h, 0]) : (m.d === "l2r" ? [0, w] : [w, 0]);
      var kf = v ? [{ transform: "translate(" + (wire.clientWidth / 2 - fly.offsetWidth / 2) + "px," + a[0] + "px)", opacity: 1 }, { transform: "translate(" + (wire.clientWidth / 2 - fly.offsetWidth / 2) + "px," + a[1] + "px)", opacity: 1 }]
        : [{ transform: "translateX(" + a[0] + "px)", opacity: 1 }, { transform: "translateX(" + a[1] + "px)", opacity: 1 }];
      if (!reduce) fly.animate(kf, { duration: 1500, easing: "cubic-bezier(0.16,1,0.3,1)", fill: "forwards" });
      else fly.style.opacity = 1;
    }
    btn.addEventListener("click", function () {
      timers.forEach(clearTimeout); timers = []; ip.textContent = "sin asignar"; btn.disabled = true;
      msgs.forEach(function (m, i) { timers.push(setTimeout(function () { fire(m); }, i * 2600)); });
      timers.push(setTimeout(function () { ip.textContent = "192.168.100.x"; fly.style.opacity = 0; btn.disabled = false; btn.textContent = "Repetir"; }, msgs.length * 2600 - 400));
    });

    var ord = $("#order"), det = $("#orderDetail"), bs = [];
    PO.AD.forEach(function (s, i) {
      var b = document.createElement("button"); b.type = "button"; b.setAttribute("aria-pressed", "false");
      b.innerHTML = "<b>" + (i + 1) + "</b>" + s.t; b.addEventListener("click", function () { pick(i); });
      ord.appendChild(b); bs.push(b);
    });
    function pick(i) {
      bs.forEach(function (b, j) { b.setAttribute("aria-pressed", String(i === j)); });
      var s = PO.AD[i];
      det.innerHTML = "<h3>" + (i + 1) + ". " + s.t + "</h3><ul>" + s.items.map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ul>" + (s.cmd ? '<code class="cmd">' + s.cmd + "</code>" : "") +
        (i < PO.AD.length - 1 ? '<p class="muted" style="margin:12px 0 0">El orden importa: primero la red y el DNS, después el dominio, al final DHCP y las directivas.</p>' : "");
    }
    pick(0);
  })();
})();
