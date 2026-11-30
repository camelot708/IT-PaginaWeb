/* Simulador de CPU: traza 300–302 de ciclo_instruccion.tex, más una interrupción de teclado. */
(function () {
  "use strict";
  var P = window.PO, $ = P.$;
  if (!$("#sim")) return;

  var hex = function (n, w) { var s = n.toString(16).toUpperCase(); while (s.length < (w || 4)) s = "0" + s; return s; };
  var OPN = { 1: "cargar", 5: "sumar", 2: "guardar" };
  var SYM = {
    0x300: "AC ← M[940]", 0x301: "AC ← AC + M[941]", 0x302: "M[941] ← AC",
    0x940: "dato", 0x941: "dato", 0x800: "rutina del teclado"
  };
  var INITIAL = { 0x300: 0x1940, 0x301: 0x5941, 0x302: 0x2941, 0x940: 3, 0x941: 2, 0x800: null };
  var ORDER = [0x300, 0x301, 0x302, "sep", 0x940, 0x941, "sep", 0x800];

  var st;
  function fresh() {
    st = { pc: 0x300, ir: null, ac: 0, mar: null, mdr: null, mode: "USR", mem: {}, stack: [], pending: false, s: 0, isr: -1, halted: false, op: 0, ad: 0, saved: 0 };
    for (var k in INITIAL) st.mem[k] = INITIAL[k];
  }

  var R = { pc: $("#r-pc"), ir: $("#r-ir"), ac: $("#r-ac"), mar: $("#r-mar"), mdr: $("#r-mdr"), psw: $("#r-psw") };
  var G = { pc: $("#g-pc"), ir: $("#g-ir"), ac: $("#g-ac"), mar: $("#g-mar"), mdr: $("#g-mdr"), psw: $("#g-psw") };
  var say = $("#say"), body = $("#memBody"), bus = $("#bus"), stk = $("#stackmem"), alu = $("#aluTxt");
  var btnStep = $("#cStep"), btnRun = $("#cRun"), btnIrq = $("#cIrq"), btnReset = $("#cReset");
  var chip = $("#modechip"), phases = Array.prototype.slice.call(document.querySelectorAll("#phases .phase"));

  function build() {
    body.innerHTML = "";
    ORDER.forEach(function (a) {
      var tr = document.createElement("tr");
      if (a === "sep") { tr.className = "sep"; tr.innerHTML = "<td colspan='3'></td>"; }
      else { tr.dataset.a = a; tr.innerHTML = "<td>" + hex(a, 4) + "</td><td class='v'></td><td class='sym'>" + SYM[a] + "</td>"; }
      body.appendChild(tr);
    });
  }
  function row(a) { return body.querySelector('tr[data-a="' + a + '"]'); }

  function paint(o) {
    o = o || {};
    R.pc.textContent = hex(st.pc); R.ir.textContent = st.ir === null ? "----" : hex(st.ir);
    R.ac.textContent = hex(st.ac); R.mar.textContent = st.mar === null ? "----" : hex(st.mar);
    R.mdr.textContent = st.mdr === null ? "----" : hex(st.mdr); R.psw.textContent = st.mode;
    Object.keys(G).forEach(function (k) { G[k].classList.remove("hit", "hit-c"); });
    (o.hit || []).forEach(function (k) { G[k].classList.add("hit"); });
    (o.hitc || []).forEach(function (k) { G[k].classList.add("hit-c"); });
    chip.textContent = st.mode === "USR" ? "MODO USUARIO" : "MODO NÚCLEO"; chip.classList.toggle("k", st.mode !== "USR");
    ORDER.forEach(function (a) {
      if (a === "sep") return;
      var tr = row(a); tr.classList.remove("pc", "rd", "wr");
      var v = st.mem[a]; tr.querySelector(".v").textContent = v === null ? "····" : hex(v);
    });
    if (!st.halted) { var pr = row(st.pc); if (pr) pr.classList.add("pc"); }
    if (o.rd !== undefined && row(o.rd)) row(o.rd).classList.add("rd");
    if (o.wr !== undefined && row(o.wr)) { var w = row(o.wr); w.classList.add("wr"); var c = w.querySelector(".v"); c.classList.remove("flash"); void c.offsetWidth; c.classList.add("flash"); }
    phases.forEach(function (p) { p.classList.toggle("on", p.dataset.p === o.phase); });
    alu.textContent = o.alu || "en espera";
    stk.innerHTML = st.stack.length ? "" : "<div class='empty'>(vacía)</div>";
    st.stack.forEach(function (x) { var d = document.createElement("div"); d.textContent = x; stk.appendChild(d); });
    btnIrq.disabled = st.halted;
    btnIrq.textContent = st.pending ? "Interrupción pendiente…" : "Pulsar una tecla (interrupción)";
    if (o.go) { bus.classList.remove("go"); void bus.offsetWidth; bus.classList.add("go"); }
  }
  function talk(title, txt, rtl) {
    say.innerHTML = "<b>" + title + "</b> " + txt + (rtl ? "<span class='rtl'>" + rtl + "</span>" : "");
  }

  function step() {
    if (st.halted) { talk("Fin del programa.", "Ya no hay más instrucciones. En la dirección 0941 quedó 0005: 3 + 2. Pulsa Reiniciar para verlo otra vez."); return; }

    /* ---- Rutina de servicio de la interrupción ---- */
    if (st.isr >= 0) {
      if (st.isr === 0) {
        st.saved = st.pc; st.stack.push("PSW = USR"); st.stack.push("PC = " + hex(st.pc));
        paint({ phase: "irq", hit: ["pc", "psw"], go: true });
        talk("Interrupción · guardar.", "El hardware apila lo mínimo para poder volver: el PC (a dónde seguir, " + hex(st.pc) + ") y el PSW (en qué modo estabas). Nada más: guardar más sería lento.", "pila ← PC, PSW");
      } else if (st.isr === 1) {
        st.mode = "KRN"; st.pc = 0x800;
        paint({ phase: "irq", hit: ["pc", "psw"], rd: 0x800, go: true });
        talk("Interrupción · saltar.", "La CPU pasa a <b>modo núcleo</b> y consulta la tabla de vectores: la rutina del teclado vive en 0800. El PC se carga con esa dirección. Empieza código del sistema operativo.", "PSW ← NÚCLEO · PC ← 0800");
      } else if (st.isr === 2) {
        paint({ phase: "irq", hit: ["pc"], rd: 0x800, alu: "lee la tecla" });
        talk("Interrupción · rutina de servicio.", "El manejador lee la tecla del dispositivo, la guarda, limpia la causa y avisa al controlador que ya terminó. Es corto a propósito: mientras corre, otras interrupciones esperan.", "rutina de servicio del teclado");
      } else {
        st.stack.pop(); st.stack.pop(); st.pc = st.saved; st.mode = "USR"; st.isr = -1;
        paint({ phase: "irq", hit: ["pc", "psw"], go: true });
        talk("Interrupción · retornar (IRET).", "Se restauran el PC y el PSW desde la pila y se vuelve a modo usuario. Para el programa nada ocurrió: sigue en la instrucción que le tocaba, " + hex(st.pc) + ".", "PC ← " + hex(st.pc) + " · PSW ← USUARIO");
        st.s = st.pc > 0x302 ? 6 : 0; return;
      }
      st.isr++; return;
    }

    /* ---- Ciclo de instrucción ---- */
    var s = st.s;
    if (s === 0) {
      st.mar = st.pc; paint({ phase: "fetch", hit: ["mar"], hitc: ["pc"], go: true, rd: st.pc });
      talk("Buscar (1/3).", "El PC vale " + hex(st.pc) + ": es la dirección de la instrucción que toca. Se copia al MAR y sale por el bus de direcciones hacia la memoria.", "MAR ← PC");
    } else if (s === 1) {
      st.mdr = st.mem[st.mar]; st.ir = st.mdr;
      paint({ phase: "fetch", hit: ["mdr", "ir"], go: true, rd: st.mar });
      talk("Buscar (2/3).", "La memoria responde con lo que hay en " + hex(st.mar) + ": <b>" + hex(st.mdr) + "</b>. Viaja por el bus de datos al MDR y de ahí al IR.", "MDR ← M[MAR] · IR ← MDR");
    } else if (s === 2) {
      st.pc += 1; paint({ phase: "fetch", hit: ["pc"], alu: "PC + 1" });
      talk("Buscar (3/3).", "El sumador dedicado incrementa el PC: ahora apunta a la <em>siguiente</em> instrucción (" + hex(st.pc) + "), aunque esta todavía no se haya ejecutado.", "PC ← PC + 1");
    } else if (s === 3) {
      st.op = st.ir >> 12; st.ad = st.ir & 0xfff;
      paint({ phase: "decode", hitc: ["ir"], alu: "decodifica" });
      talk("Decodificar.", "La unidad de control separa el IR " + hex(st.ir) + " en dos partes: el <b>opcode</b> " + st.op + " (significa «" + OPN[st.op] + "») y la dirección <b>" + st.ad.toString(16).toUpperCase() + "</b>.", "opcode = " + st.op + " · dirección = " + st.ad.toString(16).toUpperCase());
    } else if (s === 4) {
      st.mar = st.ad; paint({ phase: "exec", hit: ["mar"], go: true });
      talk("Ejecutar (1/2).", "La dirección del operando, " + st.ad.toString(16).toUpperCase() + ", se copia al MAR para ir a buscar o escribir ahí.", "MAR ← dirección");
    } else if (s === 5) {
      if (st.op === 1) {
        st.mdr = st.mem[st.mar]; st.ac = st.mdr;
        paint({ phase: "exec", hit: ["mdr", "ac"], go: true, rd: st.mar });
        talk("Ejecutar (2/2): cargar.", "Se lee " + hex(st.mar) + " (vale " + hex(st.mdr) + ") y se guarda en el acumulador. AC = " + hex(st.ac) + ".", "MDR ← M[MAR] · AC ← MDR");
      } else if (st.op === 5) {
        st.mdr = st.mem[st.mar]; var before = st.ac; st.ac = (st.ac + st.mdr) & 0xffff;
        paint({ phase: "exec", hit: ["mdr", "ac"], go: true, rd: st.mar, alu: hex(before) + " + " + hex(st.mdr) });
        talk("Ejecutar (2/2): sumar.", "Se lee " + hex(st.mar) + " (vale " + hex(st.mdr) + ") y la ALU lo suma al acumulador: " + hex(before) + " + " + hex(st.mdr) + " = <b>" + hex(st.ac) + "</b>.", "AC ← AC + MDR");
      } else {
        st.mdr = st.ac; st.mem[st.mar] = st.mdr;
        paint({ phase: "exec", hit: ["mdr"], hitc: ["ac"], go: true, wr: st.mar });
        talk("Ejecutar (2/2): guardar.", "El acumulador (" + hex(st.ac) + ") pasa al MDR y se escribe en la memoria, dirección " + hex(st.mar) + ". Ahí quedó el resultado: <b>3 + 2 = 5</b>.", "MDR ← AC · M[MAR] ← MDR");
      }
    } else {
      /* s === 6: comprobar interrupción */
      if (st.pending) {
        st.pending = false; st.isr = 0; paint({ phase: "irq", alu: "¿interrupción? sí" });
        talk("¿Hay interrupción pendiente? Sí.", "Al terminar cada instrucción, la CPU mira si algún dispositivo la llamó. El teclado levantó su señal mientras corría la instrucción, así que se atiende ahora, no antes.", "si hay IRQ y están permitidas → atender");
        return;
      }
      if (st.pc > 0x302) {
        st.halted = true; paint({ phase: "irq", alu: "fin" });
        talk("¿Hay interrupción pendiente? No. Fin.", "No quedan más instrucciones. El programa terminó con 0005 guardado en la dirección 0941.");
        return;
      }
      paint({ phase: "irq", alu: "¿interrupción? no" });
      talk("¿Hay interrupción pendiente? No.", "Nada que atender. El ciclo vuelve a empezar con la siguiente instrucción, la de la dirección " + hex(st.pc) + ".");
      st.s = 0; return;
    }
    st.s++;
  }

  var timer = 0;
  function stopRun() { clearInterval(timer); timer = 0; btnRun.textContent = "Ejecutar solo"; }
  function reset() {
    stopRun(); fresh(); paint({});
    talk("Todo listo.", "El PC apunta a la dirección 0300, donde está la primera instrucción. Pulsa <b>Paso</b>.");
  }
  btnStep.addEventListener("click", function () { stopRun(); step(); });
  btnRun.addEventListener("click", function () {
    if (timer) { stopRun(); return; }
    btnRun.textContent = "Pausar";
    timer = setInterval(function () { step(); if (st.halted) stopRun(); }, 1100);
    step();
  });
  btnIrq.addEventListener("click", function () {
    if (st.halted || st.pending) return;
    st.pending = true; btnIrq.textContent = "Interrupción pendiente…";
    talk("¡Tecla pulsada!", "El teclado levantó su señal. Pero la CPU <b>no se detiene a media instrucción</b>: la atenderá cuando termine la que está ejecutando. Sigue dando pasos.");
  });
  btnReset.addEventListener("click", reset);

  build(); fresh(); paint({});
  P.cpuReset = reset;
})();
