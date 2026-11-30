/* Modelo OSI: tabla y animación de encapsulamiento / desencapsulamiento. */
(function () {
  "use strict";
  var P = window.PO, $ = P.$, $$ = P.$$;
  var stackEl = $("#osiStack"); if (!stackEl) return;

  /* Tabla y pila */
  var rows = [];
  P.OSI.forEach(function (l) {
    var li = document.createElement("li"); li.innerHTML = "<b>" + l.n + "</b>" + l.name + "<span>" + l.pdu + "</span>"; stackEl.appendChild(li); rows.push(li);
    var tr = document.createElement("tr"); tr.innerHTML = "<td>" + l.n + "</td><td>" + l.name + "</td><td>" + l.what + "</td><td>" + l.pdu + "</td><td>" + l.ex + "</td>"; $("#osiTbl").appendChild(tr);
  });
  function mark(n) { rows.forEach(function (li, i) { li.classList.toggle("on", P.OSI[i].n === n); }); }

  /* Etapas: bajan las capas 7→1 en el emisor y suben 1→7 en el receptor */
  var SEND = [7, 6, 5, 4, 3, 2, 1], RECV = [1, 2, 3, 4, 5, 6, 7];
  var stage = -1, timer = 0;
  var msgIn = $("#osiMsg"), pkt = $("#pkt"), nameEl = $("#pktName"), noteEl = $("#pktNote"), dirEl = $("#pktDir");

  function bytes(s) { return Array.prototype.slice.call(new TextEncoder().encode(s)); }
  function hexs(s) { return bytes(s).map(function (b) { return ("0" + b.toString(16)).slice(-2).toUpperCase(); }).join(" "); }
  function bits(s) { var b = bytes(s).map(function (v) { return ("0000000" + v.toString(2)).slice(-8); }).join(" "); return b.length > 56 ? b.slice(0, 56) + " …" : b; }

  var NOTES = {
    7: ["La aplicación (un navegador, un chat) genera tu mensaje. Todavía es texto que tú entiendes.", "Llega el mensaje ya limpio y la aplicación se lo muestra a la persona. Misión cumplida."],
    6: ["Se codifica y, si hace falta, se cifra o se comprime. Aquí «" + "{m}" + "» se vuelve bytes.", "Se descifra y se decodifica: los bytes vuelven a ser texto."],
    5: ["Se abre o se mantiene el diálogo (la sesión) con el otro equipo.", "Se confirma que la sesión sigue activa y se entrega hacia arriba."],
    4: ["Se corta el mensaje en segmentos y cada uno recibe un encabezado con los puertos de origen y destino.", "Lee el puerto de destino (443) para saber a qué programa entregarlo, y retira su encabezado."],
    3: ["Cada segmento se mete en un paquete con las direcciones IP de origen y destino.", "Mira la IP: el mensaje era para este equipo. Un enrutador solo sube hasta aquí, decide por dónde reenviar y vuelve a bajar."],
    2: ["El paquete se mete en una trama con las direcciones MAC del siguiente salto y un CRC al final para detectar errores.", "Revisa que el CRC cuadre y que la MAC sea la suya. Un conmutador (switch) solo sube hasta esta capa."],
    1: ["La trama se convierte en señal: voltajes en un cable, luz en una fibra u ondas de radio.", "Llega la señal y se convierte otra vez en bits."]
  };
  var NAMES = { 7: "datos", 6: "datos", 5: "datos", 4: "segmento", 3: "paquete", 2: "trama", 1: "bits" };

  function span(cls, txt) { var s = document.createElement("span"); s.className = cls; s.textContent = txt; return s; }
  function view(n, m) {
    var out = [], d = n <= 5 && n >= 1 ? null : null;
    var body = n === 7 ? m : n >= 5 ? hexs(m) : null;
    if (n === 1) return [span("bits", bits(m))];
    var dataTxt = (n === 7) ? m : hexs(m);
    if (n >= 5) return [span("d", dataTxt)];
    if (n === 4) return [span("h4", "TCP 51514→443"), span("d", hexs(m))];
    if (n === 3) return [span("h3", "IP 192.0.2.10→198.51.100.7"), span("h4", "TCP 51514→443"), span("d", hexs(m))];
    return [span("h2", "MAC 0A:1B:2C→3D:4E:5F"), span("h3", "IP 192.0.2.10→198.51.100.7"), span("h4", "TCP 51514→443"), span("d", hexs(m)), span("t2", "CRC")];
  }

  function show() {
    var m = (msgIn.value || "hola").trim() || "hola";
    if (stage < 0) { pkt.innerHTML = ""; pkt.appendChild(span("hh", "tu mensaje: " + m)); mark(0); nameEl.textContent = "listo"; dirEl.textContent = "listo para enviar"; noteEl.textContent = "Pulsa «Enviar» y mira cómo cada capa envuelve tu mensaje."; return; }
    var sending = stage < 7, n = sending ? SEND[stage] : RECV[stage - 7];
    pkt.innerHTML = ""; view(n, m).forEach(function (s) { pkt.appendChild(s); });
    mark(n);
    nameEl.textContent = NAMES[n];
    dirEl.textContent = sending ? "▼ emisor · encapsulando · capa " + n : "▲ receptor · desencapsulando · capa " + n;
    noteEl.textContent = NOTES[n][sending ? 0 : 1].replace("{m}", m);
  }
  function stop() { clearInterval(timer); timer = 0; }
  function advance() { if (stage < 13) { stage++; show(); } else stop(); }
  $("#osiSend").addEventListener("click", function () { stop(); stage = -1; advance(); timer = setInterval(advance, 2300); });
  $("#osiNext").addEventListener("click", function () { stop(); if (stage >= 13) stage = -1; advance(); });
  $("#osiReset").addEventListener("click", function () { stop(); stage = -1; show(); });
  msgIn.addEventListener("input", function () { if (stage >= 0) show(); });
  show();
})();
