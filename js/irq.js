/* Interrupciones: los 12 pasos y la línea de tiempo con prioridades (Stallings, ejemplo de las diapositivas). */
(function () {
  "use strict";
  var P = window.PO, $ = P.$, $$ = P.$$;

  /* ---------- 12 pasos ---------- */
  var list = $("#irqSteps"), det = $("#stepDetail"), play = $("#irqPlay");
  if (list) {
    var items = [], cur = -1, timer = 0;
    P.IRQ_STEPS.forEach(function (s, i) {
      var li = document.createElement("li"); if (s.who === "sw") li.className = "sw";
      var b = document.createElement("button"); b.type = "button"; b.setAttribute("aria-pressed", "false");
      b.innerHTML = '<span class="who">' + (s.who === "hw" ? "hardware" : "software") + "</span>" + s.t;
      b.addEventListener("click", function () { stop(); show(i); });
      li.appendChild(b); list.appendChild(li); items.push(b);
    });
    function show(i) {
      cur = i;
      items.forEach(function (b, j) { b.setAttribute("aria-pressed", String(i === j)); b.classList.toggle("lit", j < i); });
      var s = P.IRQ_STEPS[i];
      det.innerHTML = "<h3>" + s.t + '</h3><p><span class="chip ' + (s.who === "hw" ? "" : "chip--sun") + '">paso ' + (i + 1) + " de 12 · " + (s.who === "hw" ? "lo hace el hardware" : "lo hace el núcleo") + "</span></p><p>" + s.d + "</p>" +
        (i === 10 ? '<p class="muted" style="margin:0">Mira el <a href="#ctx">cambio de contexto</a> en la siguiente sección.</p>' : "") +
        (i === 4 ? '<p class="muted" style="margin:0">Fíjate: esto es lo que el simulador de la CPU hizo con la pila al pulsar la tecla.</p>' : "");
    }
    function stop() { clearInterval(timer); timer = 0; play.textContent = "Recorrer los 12 pasos"; }
    play.addEventListener("click", function () {
      if (timer) { stop(); return; }
      play.textContent = "Detener"; var i = 0; show(0);
      timer = setInterval(function () { i++; if (i >= 12) { stop(); return; } show(i); }, 2200);
    });
    show(0);
  }

  /* ---------- Línea de tiempo de interrupciones múltiples ---------- */
  var tl = $("#tl"), range = $("#tlRange"); if (!tl) return;
  var END = 45;
  var TASKS = [
    { id: "prog", name: "Programa de usuario", cls: "col-prog", prio: 0, arr: 0, dur: 0 },
    { id: "imp", name: "Impresora", cls: "col-imp", prio: 2, arr: 10, dur: 10 },
    { id: "dis", name: "Disco", cls: "col-dis", prio: 4, arr: 20, dur: 10 },
    { id: "com", name: "Comunicaciones", cls: "col-com", prio: 5, arr: 15, dur: 10 }
  ];
  var mode = "prio";

  function simulate(m) {
    var rem = {}, start = {}, segs = [], run = null, q = 0.5, t, isr = TASKS.slice(1);
    isr.forEach(function (k) { rem[k.id] = k.dur; });
    for (t = 0; t < END; t += q) {
      var ready = isr.filter(function (k) { return k.arr <= t && rem[k.id] > 0; });
      var pick = null;
      if (m === "prio") {
        ready.sort(function (a, b) { return b.prio - a.prio; }); pick = ready[0] || null;
      } else {
        if (run && rem[run.id] > 0) pick = run;
        else { ready.sort(function (a, b) { return a.arr - b.arr; }); pick = ready[0] || null; }
      }
      run = pick;
      var id = pick ? pick.id : "prog";
      if (pick) { rem[id] -= q; if (start[id] === undefined) start[id] = t; }
      var last = segs[segs.length - 1];
      if (last && last.id === id && Math.abs(last.e - t) < 1e-6) last.e = t + q; else segs.push({ id: id, s: t, e: t + q });
    }
    return { segs: segs, start: start };
  }

  function render() {
    var sim = simulate(mode); tl.innerHTML = "";
    TASKS.forEach(function (k) {
      var lane = document.createElement("div"); lane.className = "tl-lane";
      lane.innerHTML = '<b class="' + k.cls + '" style="color:var(--c)">' + k.name + '</b><div class="tl-track"></div>';
      var tr = lane.querySelector(".tl-track");
      sim.segs.filter(function (s) { return s.id === k.id; }).forEach(function (s) {
        var d = document.createElement("div"); d.className = "tl-seg " + k.cls;
        d.style.cssText = "left:" + (s.s / END * 100) + "%;width:" + ((s.e - s.s) / END * 100) + "%;background:var(--c);opacity:" + (k.id === "prog" ? 0.55 : 1);
        tr.appendChild(d);
      });
      if (k.id !== "prog") { var ev = document.createElement("div"); ev.className = "tl-ev"; ev.style.left = (k.arr / END * 100) + "%"; ev.dataset.l = "t=" + k.arr; tr.appendChild(ev); }
      var cu = document.createElement("div"); cu.className = "tl-cursor"; cu.style.cssText = "top:-4px;bottom:-4px"; tr.appendChild(cu);
      tl.appendChild(lane);
    });
    var ax = document.createElement("div"); ax.className = "tl-axis"; ax.innerHTML = "<b></b>";
    var a = document.createElement("div"); for (var t = 0; t <= END; t += 5) { var sp = document.createElement("span"); sp.style.left = (t / END * 100) + "%"; sp.textContent = t; a.appendChild(sp); }
    ax.appendChild(a); tl.appendChild(ax);
    sim.segs.forEach(function (s) { s.id; });
    tl._sim = sim; update();
  }

  function update() {
    var t = parseFloat(range.value), sim = tl._sim; if (!sim) return;
    $$(".tl-cursor", tl).forEach(function (c) { c.style.left = (t / END * 100) + "%"; });
    var cur = sim.segs.filter(function (s) { return t >= s.s && t < s.e; })[0] || sim.segs[sim.segs.length - 1];
    var name = function (id) { return TASKS.filter(function (k) { return k.id === id; })[0].name; };
    $("#tlRun").textContent = name(cur.id);
    var waiting = TASKS.slice(1).filter(function (k) {
      if (k.arr > t || k.id === cur.id) return false;
      var finished = sim.segs.filter(function (s) { return s.id === k.id; }).slice(-1)[0];
      return !(finished && finished.e <= t);
    }).map(function (k) { return k.name; });
    $("#tlQ").textContent = waiting.length ? waiting.join(", ") : "—";
    var st = sim.start.com, w = st - 15;
    $("#tlWait").textContent = t < 15 ? "aún no llama" : (t < st ? "esperando… " + (t - 15).toFixed(1) + " u" : w + " u en total");
  }

  function setMode(m) {
    mode = m; $("#mPrio").setAttribute("aria-pressed", String(m === "prio")); $("#mSeq").setAttribute("aria-pressed", String(m === "seq")); render();
  }
  $("#mPrio").addEventListener("click", function () { setMode("prio"); });
  $("#mSeq").addEventListener("click", function () { setMode("seq"); });
  range.addEventListener("input", update);
  render();

  var raf = 0;
  range.addEventListener("pointerdown", function () { cancelAnimationFrame(raf); });
  P.onSeen(tl, function () {
    if (P.reduce) { range.value = 27; update(); return; }
    var t0 = 0, dur = 9000;
    (function f(t) { if (!t0) t0 = t; var p = Math.min((t - t0) / dur, 1); range.value = (p * END).toFixed(1); update(); if (p < 1) raf = requestAnimationFrame(f); })(performance.now());
  }, 0.5);
})();
