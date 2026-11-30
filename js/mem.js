/* Memoria: pirámide, gráfica de latencia medida, localidad y tiempo medio de acceso. */
(function () {
  "use strict";
  var P = window.PO, $ = P.$;
  if (!$("#pyr")) return;

  /* ---------- Pirámide ---------- */
  var pyr = $("#pyr"), lv = $("#lv"), bs = [];
  P.LEVELS.forEach(function (l, i) {
    var b = document.createElement("button"); b.type = "button"; b.setAttribute("aria-pressed", "false");
    b.innerHTML = l.n + "<small>" + l.tag + "</small>"; b.addEventListener("click", function () { pick(i); });
    pyr.appendChild(b); bs.push(b);
  });
  function pick(i) {
    bs.forEach(function (b, j) { b.setAttribute("aria-pressed", String(i === j)); });
    var l = P.LEVELS[i];
    lv.innerHTML = "<h3>" + l.n + "</h3><p style='margin:0 0 4px'>" + l.like + "</p><table><tbody>" +
      "<tr><td>Tecnología</td><td>" + l.tech + "</td></tr><tr><td>Capacidad típica</td><td>" + l.cap + "</td></tr>" +
      "<tr><td>Latencia típica</td><td>" + l.lat + "</td></tr><tr><td>Quién la administra</td><td>" + l.who + "</td></tr></tbody></table>" +
      (l.mine ? "<p class='muted' style='margin:0'>" + l.mine + "</p>" : "") +
      (i === 2 ? "<p class='muted' style='margin:8px 0 0'>Desde aquí hacia abajo entra el sistema operativo: él decide qué vive en RAM y qué en disco.</p>" : "") +
      (i <= 1 ? "<p class='muted' style='margin:8px 0 0'>Este nivel se gestiona sin que el sistema operativo intervenga.</p>" : "");
  }
  pick(2);

  /* ---------- Gráfica ---------- */
  var svg = $("#chart"), rng = $("#sizeRange"), D = P.LAT;
  var W = 800, H = 340, ml = 56, mr = 44, mt = 26, mb = 64, iw = W - ml - mr, ih = H - mt - mb;
  var x = function (kib) { return ml + (Math.log(kib) / Math.LN2 - 2) / 16 * iw; };
  var y = function (ns) { return mt + ih - ns / 180 * ih; };
  var NS = "http://www.w3.org/2000/svg";
  function mk(tag, attrs, txt) { var e = document.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); if (txt != null) e.textContent = txt; svg.appendChild(e); return e; }
  function fmt(kib) { return kib < 1024 ? kib + " KiB" : kib < 1048576 ? (kib / 1024) + " MiB" : (kib / 1048576) + " GiB"; }
  [0, 40, 80, 120, 160].forEach(function (v) { mk("line", { x1: ml, x2: W - mr, y1: y(v), y2: y(v), "class": "gr" }); mk("text", { x: ml - 8, y: y(v) + 4, "text-anchor": "end", "class": "tk" }, v + " ns"); });
  [4, 16, 64, 256, 1024, 4096, 16384, 65536, 262144].forEach(function (k) { mk("text", { x: x(k), y: H - mb + 20, "text-anchor": "middle", "class": "tk" }, fmt(k)); });
  mk("line", { x1: ml, x2: W - mr, y1: y(0), y2: y(0), "class": "ax" });
  [[32, "fin L1d"], [256, "fin L2"], [4096, "fin L3"]].forEach(function (b) {
    mk("line", { x1: x(b[0]), x2: x(b[0]), y1: mt, y2: y(0), "class": "bd" });
    mk("text", { x: x(b[0]) + 6, y: mt + 14, "class": "bl" }, b[1]);
  });
  mk("text", { x: ml + iw / 2, y: H - 8, "text-anchor": "middle", "class": "tk" }, "tamaño del bloque que se recorre (escala logarítmica)");
  var d = D.map(function (p, i) { return (i ? "L" : "M") + x(p.kib).toFixed(1) + " " + y(p.ns).toFixed(1); }).join("");
  mk("path", { d: d, "class": "ln" });
  D.forEach(function (p) { mk("circle", { cx: x(p.kib), cy: y(p.ns), r: 4, "class": "pt" }); });
  var cl = mk("line", { "class": "curl", y1: mt, y2: y(0) }), cc = mk("circle", { r: 8, "class": "cur" });
  function upd() {
    var p = D[+rng.value];
    cl.setAttribute("x1", x(p.kib)); cl.setAttribute("x2", x(p.kib)); cc.setAttribute("cx", x(p.kib)); cc.setAttribute("cy", y(p.ns));
    $("#oSize").textContent = fmt(p.kib); $("#oLat").textContent = p.ns.toFixed(1) + " ns"; $("#oLvl").textContent = p.lvl;
  }
  rng.addEventListener("input", upd); upd();
  P.onSeen(svg, function () {
    if (P.reduce) { rng.value = 9; upd(); return; }
    var i = 0, t = setInterval(function () { rng.value = i; upd(); if (++i > 9) clearInterval(t); }, 380);
  }, 0.5);

  /* ---------- Localidad ---------- */
  var loc = $("#loc"), cells = [], COLS = 16, ROWS = 8, running = 0;
  for (var i = 0; i < COLS * ROWS; i++) { var c = document.createElement("i"); c.className = Math.floor(i / COLS) % 2 ? "r1" : ""; loc.appendChild(c); cells.push(c); }
  function runLoc(byCol) {
    clearInterval(running);
    cells.forEach(function (c, i) { c.className = Math.floor(i / COLS) % 2 ? "r1" : ""; });
    var order = [], r, k, cache = [], acc = 0, miss = 0, hit = 0, btns = [$("#locRow"), $("#locCol")];
    if (byCol) for (k = 0; k < COLS; k++) for (r = 0; r < ROWS; r++) order.push(r * COLS + k);
    else for (r = 0; r < ROWS; r++) for (k = 0; k < COLS; k++) order.push(r * COLS + k);
    var n = 0, prev = -1;
    btns.forEach(function (b) { b.disabled = true; });
    running = setInterval(function () {
      var batch = P.reduce ? order.length : 2;
      while (batch-- && n < order.length) {
        var idx = order[n++], line = Math.floor(idx / COLS), pos = cache.indexOf(line);
        if (prev >= 0) cells[prev].classList.remove("cur");
        if (pos >= 0) { hit++; cache.splice(pos, 1); cache.push(line); cells[idx].className = "h cur"; }
        else { miss++; cache.push(line); if (cache.length > 4) cache.shift(); cells[idx].className = "m cur"; }
        prev = idx; acc++;
      }
      $("#lAcc").textContent = acc; $("#lMiss").textContent = miss; $("#lHit").textContent = hit;
      if (n >= order.length) { clearInterval(running); if (prev >= 0) cells[prev].classList.remove("cur"); btns.forEach(function (b) { b.disabled = false; }); }
    }, 45);
  }
  $("#locRow").addEventListener("click", function () { runLoc(false); });
  $("#locCol").addEventListener("click", function () { runLoc(true); });

  /* ---------- Tiempo medio de acceso: T = H·T1 + (1−H)·(T1+T2), con T1 = 0.1 µs y T2 = 1 µs ---------- */
  var hit = $("#hit");
  function amat() {
    var h = hit.value / 100, t = h * 0.1 + (1 - h) * 1.1, ratio = t / 0.1;
    $("#amat").textContent = t.toFixed(3) + " µs";
    $("#amatBar").style.width = (t / 1.1 * 100) + "%";
    $("#amatTxt").textContent = hit.value >= 100
      ? "Con 100 % de aciertos nunca bajas de nivel: el promedio es el del nivel 1."
      : "Con " + hit.value + " % de aciertos, el promedio es " + ratio.toFixed(1).replace(".", ",") + " veces el del nivel 1. Cada punto de aciertos que pierdes se nota mucho.";
  }
  hit.addEventListener("input", amat); amat();
})();
