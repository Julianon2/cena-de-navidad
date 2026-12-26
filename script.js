// ---------- Sonido (sintetizado, sin archivos externos) ----------
const sonido = {
  activo: false,
  ctx: null,

  obtenerCtx() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") this.ctx.resume();
    return this.ctx;
  },

  tono(freq, inicio, duracion, volumen = 0.22) {
    const ctx = this.obtenerCtx();
    const t = ctx.currentTime + inicio;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(volumen, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duracion);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + duracion + 0.05);
  },

  ding(indice = 0) {
    if (!this.activo) return;
    const escala = [523.25, 587.33, 659.25, 698.46, 783.99, 880.0, 987.77];
    this.tono(escala[indice % escala.length], 0, 0.5, 0.18);
  },

  arpegio() {
    if (!this.activo) return;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => this.tono(freq, i * 0.09, 0.6, 0.16));
  },
};

function configurarBotonSonido() {
  const boton = document.getElementById("boton-sonido");
  if (!boton) return;

  sonido.activo = localStorage.getItem("sonidoCena") === "on";
  actualizarBoton();

  boton.addEventListener("click", () => {
    sonido.activo = !sonido.activo;
    localStorage.setItem("sonidoCena", sonido.activo ? "on" : "off");
    actualizarBoton();
    if (sonido.activo) {
      sonido.obtenerCtx();
      sonido.arpegio();
      lanzarConfeti(boton);
    }
  });

  function actualizarBoton() {
    boton.setAttribute("aria-pressed", String(sonido.activo));
    boton.querySelector(".icono").textContent = sonido.activo ? "🔔" : "🔕";
  }
}

function lanzarConfeti(origen) {
  const r = origen.getBoundingClientRect();
  const emojis = ["🎄", "✨", "🔔", "⭐"];
  for (let i = 0; i < 8; i++) {
    const pieza = document.createElement("span");
    pieza.className = "confeti";
    pieza.textContent = emojis[i % emojis.length];
    pieza.style.left = r.left + r.width / 2 + (Math.random() * 60 - 30) + "px";
    pieza.style.top = r.top + "px";
    document.body.appendChild(pieza);
    setTimeout(() => pieza.remove(), 1200);
  }
}

// ---------- Formato moneda ----------
const formatoCOP = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  maximumFractionDigits: 0,
});

// ---------- Guirnalda de luces ----------
function crearGuirnalda() {
  const grupo = document.getElementById("bombillas");
  if (!grupo) return;
  const colores = ["#b3312c", "#c69a3a", "#f5efe2"];
  const n = 13;
  for (let i = 0; i < n; i++) {
    const x = (1200 / (n - 1)) * i;
    const y = 10 + Math.sin((i / (n - 1)) * Math.PI * 4) * 14 + 6;
    const c = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    c.setAttribute("cx", x);
    c.setAttribute("cy", y);
    c.setAttribute("r", 4);
    c.setAttribute("fill", colores[i % colores.length]);
    c.style.animation = `parpadeo ${2 + (i % 3)}s ease-in-out ${i * 0.15}s infinite`;
    grupo.appendChild(c);
  }
  const estilo = document.createElement("style");
  estilo.textContent = `@keyframes parpadeo { 0%,100% { opacity: 1; } 50% { opacity: 0.35; } }`;
  document.head.appendChild(estilo);
}

// ---------- Render lista de aportes ----------
function renderAportes() {
  const lista = document.getElementById("lista-aportes");
  const ordenados = [...APORTES].sort((a, b) => new Date(b.fecha) - new Date(a.fecha));

  lista.innerHTML = ordenados
    .map(
      (a, i) => `
      <div class="fila-recibo" style="--i:${i}">
        <span class="idx mono">${String(i + 1).padStart(2, "0")}</span>
        <span class="nombre">${a.nombre}</span>
        <span class="leader"></span>
        <span class="monto">${formatoCOP.format(a.valor)}</span>
        ${a.mensaje ? `<p class="mensaje">“${a.mensaje}”</p>` : ""}
      </div>`
    )
    .join("");

  document.getElementById("conteo-personas").textContent = `${APORTES.length} ${
    APORTES.length === 1 ? "persona ha aportado" : "personas han aportado"
  }`;

  document.querySelectorAll(".fila-recibo").forEach((fila, i) => {
    fila.addEventListener("click", () => sonido.ding(i));
  });
}

// ---------- Contador animado del total ----------
function animarTotal() {
  const total = APORTES.reduce((acc, a) => acc + a.valor, 0);
  const el = document.getElementById("total-valor");
  const mini = document.getElementById("total-mini");
  const ticket = document.getElementById("ticket");
  const duracion = 1400;
  const inicio = performance.now();

  function paso(ahora) {
    const progreso = Math.min((ahora - inicio) / duracion, 1);
    const facilitado = 1 - Math.pow(1 - progreso, 3);
    const valorActual = formatoCOP.format(Math.floor(total * facilitado));
    el.textContent = valorActual;
    if (mini) mini.textContent = valorActual;
    if (progreso < 1) {
      requestAnimationFrame(paso);
    } else if (ticket) {
      ticket.classList.add("destello");
      sonido.arpegio();
    }
  }
  requestAnimationFrame(paso);
}

// ---------- Render datos de pago ----------
function renderPago() {
  const cont = document.getElementById("pago-datos");
  cont.innerHTML = `
    <div class="caja">
      <div class="metodo">Nequi</div>
      <div class="numero">${DATOS_PAGO.nequi}</div>
    </div>
    <div class="caja">
      <div class="metodo">A nombre de</div>
      <div class="numero">${DATOS_PAGO.nombreTitular}</div>
    </div>`;
}

// ---------- Inclinación sutil del ticket ----------
function inclinarTicket() {
  const ticket = document.getElementById("ticket");
  if (!ticket || !window.matchMedia("(pointer: fine)").matches) return;

  ticket.addEventListener("mousemove", (e) => {
    const r = ticket.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    ticket.style.transform = `perspective(600px) rotateX(${y * -4}deg) rotateY(${x * 4}deg)`;
  });
  ticket.addEventListener("mouseleave", () => {
    ticket.style.transform = "none";
  });
}

document.addEventListener("DOMContentLoaded", () => {
  crearGuirnalda();
  renderAportes();
  renderPago();
  animarTotal();
  inclinarTicket();
  configurarBotonSonido();
});
