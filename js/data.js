/* Datos de contenido. Todo sale de los trabajos en LaTeX de la carpeta. */
window.PO = {};

/* Capas del sistema de cómputo, de arriba (aplicaciones) hacia abajo (hardware).
   Fuente: esquema_sistema_computo.tex (Tanenbaum, Fig. 1-1). */
PO.LAYERS = [
  { id: "app", n: "06", name: "Programas de aplicación", short: "lo que tú usas", zone: "user",
    what: "Programas hechos para resolver problemas concretos: el navegador, un videojuego, una hoja de cálculo, la app de tu banco.",
    hides: "Todo lo demás. Una aplicación no necesita saber cómo se guarda un archivo ni cómo viaja un paquete por la red.",
    walk: "El navegador arma una petición HTTPS y llama a una función de la biblioteca de red.", log: "app: petición HTTPS lista" },
  { id: "sys", n: "05", name: "Programas del sistema", short: "las herramientas de apoyo", zone: "user",
    what: "Compiladores, editores, el intérprete de comandos (shell) y las bibliotecas. Ayudan a construir y operar programas, y también corren en modo usuario.",
    hides: "Los detalles de cada llamada al sistema: tú escribes «abrir archivo» y la biblioteca hace el resto.",
    walk: "La biblioteca traduce la petición a llamadas al sistema, como connect y write.", log: "lib: llamada al sistema connect()" },
  { id: "os", n: "04", name: "Sistema operativo", short: "la capa bisagra", zone: "kernel",
    what: "El único software que corre en modo núcleo, con acceso total al hardware. Hace de máquina extendida (te da abstracciones simples) y de administrador de recursos (reparte CPU, memoria y dispositivos).",
    hides: "El hardware real: te da procesos en lugar de tiempo de CPU, archivos en lugar de sectores de disco y sockets en lugar de tramas Ethernet.",
    walk: "La llamada pasa a modo núcleo. El núcleo valida, la pila TCP/IP arma segmentos, el planificador bloquea al proceso mientras espera y el controlador programa la tarjeta de red.", log: "kernel: modo núcleo, pila TCP/IP" },
  { id: "isa", n: "03", name: "Lenguaje máquina (ISA)", short: "el contrato", zone: "hw",
    what: "El repertorio de instrucciones que el procesador sabe ejecutar, típicamente cientos: cargar, sumar, saltar. No es hardware en sí, es una especificación: el punto donde hardware y software se ponen de acuerdo.",
    hides: "Cómo está construido el procesador por dentro. Dos chips distintos pueden entender el mismo lenguaje máquina.",
    walk: "Todo lo anterior ya son instrucciones de máquina: cargas, saltos y escrituras a registros.", log: "cpu: ejecutando instrucciones" },
  { id: "uarch", n: "02", name: "Microarquitectura", short: "el procesador por dentro", zone: "hw",
    what: "Los registros, la unidad aritmético-lógica y la lógica que implementa la ISA. Decodifica, reordena y ejecuta instrucciones, y usa cachés para no esperar a la RAM.",
    hides: "Los transistores individuales.",
    walk: "El procesador decodifica, reordena y ejecuta en paralelo, apoyado en sus cachés.", log: "cpu: decodifica, ejecuta, usa caché" },
  { id: "hw", n: "01", name: "Dispositivos físicos", short: "chips y circuitos", zone: "hw",
    what: "Chips, transistores, buses y tarjetas: la tarjeta de red, el disco, la memoria. La capa más baja, puro hardware.",
    hides: "Aquí ya no hay nada más abajo que ocultar.",
    swap: "Si cambias un disco mecánico por un SSD, el navegador sigue funcionando sin tocarlo: cambió esta capa, no la interfaz que el sistema operativo ofrece arriba.",
    walk: "La tarjeta de red convierte la petición en señal y la pone en el cable.", log: "nic: señal en el medio físico" }
];
PO.WALK_BACK = "Regresa la respuesta: una interrupción de hardware despierta al controlador, el núcleo desbloquea al proceso, el planificador lo pone a ejecutar de nuevo y el navegador dibuja tu saldo. Cada capa solo habló con su vecina.";

/* 12 pasos del procesamiento de una interrupción (procesamiento_interrupciones.tex) */
PO.IRQ_STEPS = [
  { who: "hw", t: "El dispositivo levanta su señal de petición (IRQ)", d: "Teclado, disco, tarjeta de red o temporizador. En los equipos actuales muchos no usan un cable: escriben un mensaje en memoria (MSI), pero el efecto es el mismo." },
  { who: "hw", t: "El controlador de interrupciones arbitra por prioridad", d: "Si piden varios a la vez, este chip (PIC o APIC en x86, GIC en ARM) decide quién pasa primero, aplica las máscaras y le entrega a la CPU una sola petición con su número de vector." },
  { who: "hw", t: "La CPU termina la instrucción en curso y comprueba", d: "La CPU nunca se detiene a media instrucción. Termina la actual y entonces mira si hay una petición y si las interrupciones están permitidas. Es la casilla «¿interrupción?» del ciclo de instrucción." },
  { who: "hw", t: "Reconocimiento: la CPU obtiene el número de vector", d: "La CPU confirma la petición y recibe un número que identifica de dónde vino." },
  { who: "hw", t: "Guarda el estado mínimo y pasa a modo núcleo", d: "El hardware apila solo lo indispensable: el PC (a dónde volver) y el registro de estado. Si venía en modo usuario, cambia a modo núcleo y a la pila del núcleo. Guardar más lo volvería lento." },
  { who: "hw", t: "Consulta la tabla de vectores y salta a la rutina", d: "El número de vector indexa una tabla (la IDT en x86) y el PC recibe la dirección de la rutina de entrada. Aquí empieza código del sistema operativo." },
  { who: "sw", t: "Entrada de bajo nivel: guarda los demás registros", d: "Está escrita en ensamblador porque no puede usar ningún registro sin antes guardarlo. En Linux, esos valores forman una estructura llamada pt_regs." },
  { who: "sw", t: "Identifica la fuente y llama al manejador", d: "El núcleo marca que entró en «contexto de interrupción» y busca el manejador que el controlador del dispositivo registró. Si la línea es compartida, prueba uno por uno hasta que alguno reconozca la petición como suya." },
  { who: "sw", t: "El manejador atiende al dispositivo", d: "Lee el estado del dispositivo, recoge o envía el dato y limpia la causa. Si no la limpiara, el dispositivo seguiría pidiendo atención sin parar. Debe ser breve." },
  { who: "sw", t: "Aviso de fin (EOI) y trabajo diferido", d: "Se avisa al controlador que ya se atendió, para que pueda entregar la siguiente. Lo no urgente, como procesar paquetes recibidos, se deja para después en la «mitad inferior»." },
  { who: "sw", t: "¿Hay que replanificar? Quizá un cambio de contexto", d: "Si el manejador despertó a un proceso más prioritario, o el temporizador avisó que se acabó el quantum, el núcleo marca need_resched. Aquí se conecta con el cambio de contexto." },
  { who: "sw", t: "Restaura registros y ejecuta la instrucción de retorno", d: "iret en x86, eret en ARM, mret en RISC-V: recupera el PC y el estado y vuelve al modo anterior. Para la CPU, la siguiente instrucción es la que habría seguido si nada hubiera pasado." }
];

/* Eventos del cuestionario de cambio de contexto (tabla eventos del trabajo) */
PO.QUIZ = [
  { q: "Salta el temporizador y el proceso todavía tiene tiempo (quantum) disponible.", a: false, w: "Solo se actualiza la hora y las estadísticas. El proceso sigue." },
  { q: "Salta el temporizador y al proceso se le acabó el quantum.", a: true, w: "El núcleo marca need_resched y el planificador elige otro. Es una expropiación: cambio involuntario." },
  { q: "Termina una lectura de disco y el proceso que esperaba es más prioritario que el actual.", a: true, w: "Pasa de «bloqueado» a «listo» y le quita la CPU al actual." },
  { q: "Termina una lectura de disco y el proceso que esperaba es menos prioritario.", a: false, w: "Pasa a «listo», pero el actual continúa. El cambio se pospone." },
  { q: "Un programa pide leer y todavía no hay datos disponibles.", a: true, w: "La llamada al sistema lo bloquea y llama a schedule(). Es un cambio voluntario." },
  { q: "Fallo de página que obliga a leer del disco.", a: true, w: "El proceso se bloquea hasta que el disco responda, y otro toma la CPU." },
  { q: "Fallo de página que se resuelve sin salir de la memoria.", a: false, w: "Se corrige la tabla de páginas y la instrucción se vuelve a ejecutar. El mismo proceso sigue." },
  { q: "Llega un paquete de red y nadie lo estaba esperando.", a: false, w: "La mitad inferior procesa el paquete y no despierta a ningún proceso." }
];

/* Jerarquía de memorias (tab:niveles + inventario del equipo del autor) */
PO.LEVELS = [
  { n: "Registros", tag: "<1 ns", tech: "Biestables (flip-flops) dentro de la CPU", cap: "Decenas de registros", lat: "menos de 1 ns (un ciclo)", who: "El compilador o el programador",
    like: "Lo que tienes en la mano: lo usas ya.", mine: "" },
  { n: "Caché L1·L2·L3", tag: "1–20 ns", tech: "SRAM dentro del chip", cap: "De KiB a decenas de MiB", lat: "1 a 20 ns", who: "El hardware, sin que nadie lo note",
    like: "Tu escritorio: lo que usas seguido está a un brazo de distancia.", mine: "En el equipo del autor: L1 de 32 KiB, L2 de 256 KiB y L3 de 4 MiB." },
  { n: "Memoria RAM", tag: "50–100 ns", tech: "DRAM", cap: "GiB", lat: "50 a 100 ns", who: "El sistema operativo y la MMU",
    like: "El librero de tu cuarto: cabe mucho, pero hay que levantarse.", mine: "En el equipo del autor: 7.6 GiB, de los cuales unos 2.4 GiB eran caché de disco que el núcleo cede cuando hace falta." },
  { n: "SSD", tag: "25–100 µs", tech: "Celdas flash NAND", cap: "Cientos de GiB a TiB", lat: "unos 25 a 100 µs", who: "El sistema operativo",
    like: "La bodega de tu casa: hay que ir por las cosas.", mine: "En el equipo del autor: un NVMe de 238.5 GiB." },
  { n: "Disco duro", tag: "5–10 ms", tech: "Platos magnéticos que giran", cap: "TiB", lat: "unos 5 a 10 ms", who: "El sistema operativo",
    like: "Un archivo en otra ciudad: barato y enorme, pero lento.", mine: "" },
  { n: "Respaldo", tag: "segundos+", tech: "Cinta, nube", cap: "TiB a PiB", lat: "segundos o más", who: "Programas del sistema y el administrador",
    like: "El archivo muerto de la empresa, por si todo falla.", mine: "" }
];

/* Mediciones propias: medicion_latencia.c, promedio de 2 ejecuciones */
PO.LAT = [
  { kib: 4, ns: 1.99, lvl: "L1" }, { kib: 16, ns: 1.82, lvl: "L1" }, { kib: 32, ns: 2.20, lvl: "L1 (límite)" },
  { kib: 128, ns: 8.52, lvl: "L2" }, { kib: 256, ns: 18.4, lvl: "L2 / L3" }, { kib: 1024, ns: 62.5, lvl: "L3" },
  { kib: 4096, ns: 137.9, lvl: "L3 / RAM" }, { kib: 16384, ns: 153.4, lvl: "RAM" }, { kib: 65536, ns: 155.8, lvl: "RAM" }, { kib: 262144, ns: 160.2, lvl: "RAM" }
];

/* Modelo OSI (modelo_osi.tex, cuadro resumen) */
PO.OSI = [
  { n: 7, name: "Aplicación", what: "Los protocolos que usan los programas para hablar con la red.", pdu: "Datos", ex: "HTTP, DNS, SMTP, SSH" },
  { n: 6, name: "Presentación", what: "Representación final de los datos: codificación, cifrado, compresión.", pdu: "Datos", ex: "TLS, JPEG, ASCII" },
  { n: 5, name: "Sesión", what: "Abre, mantiene y cierra el diálogo entre dos programas.", pdu: "Datos", ex: "RPC, NetBIOS" },
  { n: 4, name: "Transporte", what: "Entrega extremo a extremo y a la aplicación correcta, con puertos.", pdu: "Segmento", ex: "TCP, UDP, QUIC" },
  { n: 3, name: "Red", what: "Elige la ruta entre redes distintas usando direcciones IP.", pdu: "Paquete", ex: "IP, ICMP, OSPF, BGP" },
  { n: 2, name: "Enlace de datos", what: "Mueve tramas entre equipos vecinos con direcciones MAC y detecta errores (CRC).", pdu: "Trama", ex: "Ethernet, Wi‑Fi, ARP" },
  { n: 1, name: "Física", what: "Convierte bits en señal eléctrica, luz u ondas, y la pone en el medio.", pdu: "Bits", ex: "1000BASE‑T, fibra, 802.11" }
];

/* Pasos de la práctica de Active Directory (bitacora_active_directory.tex) */
PO.AD = [
  { t: "IP fija del servidor", items: ["Antes de instalar nada, el servidor necesita una dirección que no cambie, porque AD y DNS dependen de ella.", "IPv4 192.168.100.1, máscara 255.255.255.0.", "Como servidor DNS se pone a sí mismo: 192.168.100.1."] },
  { t: "Instalar AD DS y promover", items: ["En el Administrador del servidor se agregan las funciones Servicios de dominio de Active Directory y Servidor DNS.", "Se ejecuta dcpromo y se elige «crear un dominio nuevo en un bosque nuevo»: gtavi.com.", "Se deja marcada la opción Servidor DNS y se fija la contraseña de restauración. El servidor se reinicia."], cmd: "dcpromo" },
  { t: "Comprobar el DNS", items: ["El DNS se instaló junto con el dominio. dcpromo crea solo la zona de búsqueda directa y los registros de servicio que usan los equipos para localizar al controlador.", "Su funcionamiento se comprobó cuando el XP logró encontrar el dominio y unirse."] },
  { t: "Agregar DHCP y autorizarlo", items: ["DHCP no viene con dcpromo: se agrega como función adicional.", "Ámbito para la red 192.168.100.0, de la .2 a la .254.", "Para repartir direcciones dentro de un dominio, el servidor debe estar autorizado en Active Directory. Aquí apareció el primer problema."] },
  { t: "UO, grupo y usuario", items: ["En «Usuarios y equipos de Active Directory» (dsa.msc) se creó la unidad organizativa Exclavos.", "Dentro: el grupo de seguridad Desarrolladores y un usuario del dominio, agregado al grupo desde la pestaña «Miembro de».", "Después, la cuenta del equipo PRUEBA se movió a la misma UO."], cmd: "dsa.msc" },
  { t: "Unir el XP al dominio", items: ["El XP queda en «Obtener IP automáticamente» y recibe su configuración del DHCP, con el DNS apuntando al controlador.", "ping 192.168.100.1: 4 enviados, 4 recibidos, 0 % perdidos.", "Mi PC → Propiedades → Nombre de equipo → Cambiar → Dominio gtavi.com. Se reinicia y se entra con el usuario del dominio."], cmd: "ipconfig /release\nipconfig /renew" },
  { t: "Directivas de grupo (GPO)", items: ["Tres GPO vinculadas a la UO: impedir el símbolo del sistema, prohibir el Panel de control y quitar el Administrador de tareas.", "Para que solo apliquen al grupo, en Filtrado de seguridad se quita «Usuarios autenticados» y se agrega Desarrolladores.", "Se comprobó en el XP: las tres surtieron efecto tras cerrar e iniciar sesión."], cmd: "gpupdate /force\ngpresult" }
];
