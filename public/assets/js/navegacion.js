const paginas = [
  { id: "general", nombre: "Panel General", href: "./index.html" },
  {
    id: "atencion",
    nombre: "Atención al Ciudadano",
    href: "./atencion-ciudadano.html",
  },
  {
    id: "estampillas",
    nombre: "Control de Estampillas",
    href: "./control-estampillas.html",
  },
  {
    id: "bienes",
    nombre: "Control de Bienes",
    href: "./control-bienes.html",
  },
  {
    id: "seguridad",
    nombre: "Seguridad",
    href: "./seguridad.html",
    proximo: true,
  },
  {
    id: "empleados",
    nombre: "Empleados",
    href: "./empleados.html",
  },
];

const PREFERENCIA_TEMA_OSCURO = "jefatura-civil-modo-oscuro";
let modoOscuroActivo = false;
try {
  modoOscuroActivo =
    window.localStorage.getItem(PREFERENCIA_TEMA_OSCURO) === "true";
} catch (error) {
  console.error("No se pudo leer la preferencia del tema.", error);
}
document.documentElement.classList.toggle("tema-oscuro", modoOscuroActivo);

const contenedorMenu = document.getElementById("menu-principal");
const paginaActual = contenedorMenu.dataset.pagina;
let rolUsuario = "";
try {
  const sesion = JSON.parse(sessionStorage.getItem("sesion_jefatura") || "null");
  if (sesion && typeof sesion.rol === "string") {
    rolUsuario = sesion.rol;
  }
} catch {
  rolUsuario = "";
}

const paginaInicioPorRol = {
  ADMIN: "./index.html",
  JEFA_CIVIL: "./index.html",
  OPERADOR_ATENCION: "./atencion-ciudadano.html",
  OPERADOR_BIENES: "./control-bienes.html",
  OPERADOR_ESTAMPILLAS: "./control-estampillas.html",
};
const paginaInicio = paginaInicioPorRol[rolUsuario] || "./index.html";

const rolesPorPagina = {
  general: ["ADMIN", "JEFA_CIVIL"],
  atencion: ["ADMIN", "JEFA_CIVIL", "OPERADOR_ATENCION"],
  estampillas: ["ADMIN", "JEFA_CIVIL", "OPERADOR_ESTAMPILLAS"],
  bienes: ["ADMIN", "JEFA_CIVIL", "OPERADOR_BIENES"],
  seguridad: ["ADMIN", "JEFA_CIVIL"],
  empleados: ["ADMIN", "JEFA_CIVIL"],
};

const paginasPermitidas = paginas.filter(
  (pagina) =>
    rolUsuario === "ADMIN" ||
    (rolesPorPagina[pagina.id] || []).includes(rolUsuario),
);
const enlaces = paginasPermitidas
  .map((pagina) => {
    const activo = pagina.id === paginaActual;
    const clases = activo
      ? "bg-blue-700 text-white shadow-sm"
      : "text-slate-300 transition hover:bg-slate-800 hover:text-white";
    const etiquetaProximo = pagina.proximo
      ? '<span class="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] uppercase tracking-wide text-slate-400">Próximamente</span>'
      : "";

    return `<a href="${pagina.href}" class="menu-nav-link flex items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-sm font-medium ${clases}"${activo ? ' aria-current="page"' : ""}><span>${pagina.nombre}</span>${etiquetaProximo}</a>`;
  })
  .join("");

contenedorMenu.innerHTML = `
  <div class="fixed inset-x-0 top-0 z-40 flex h-16 items-center justify-between border-b border-slate-700 bg-slate-900 px-3 text-slate-100 shadow-md md:hidden">
    <a href="${paginaInicio}" class="flex min-w-0 items-center gap-2">
      <span class="rounded-lg bg-blue-700 p-2 text-white" aria-hidden="true">
        <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
          <path stroke-linecap="round" stroke-linejoin="round" d="M12 3 4 7v5c0 5 3.4 8 8 9 4.6-1 8-4 8-9V7l-8-4Z" />
          <path stroke-linecap="round" stroke-linejoin="round" d="M9 12h6m-3-3v6" />
        </svg>
      </span>
      <span class="truncate text-sm font-semibold">Jefatura Civil</span>
    </a>
    <div class="flex shrink-0 items-center gap-1">
      <button id="boton-cerrar-sesion-movil" type="button" class="inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-sm font-medium text-slate-200 transition hover:bg-slate-800 hover:text-white focus:outline-none focus:ring-2 focus:ring-blue-400" aria-label="Cerrar sesión">
        <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
          <path stroke-linecap="round" stroke-linejoin="round" d="M10 17l5-5-5-5m5 5H3m9-9h5a2 2 0 0 1 2 2v2m0 10v2a2 2 0 0 1-2 2h-5" />
        </svg>
        <span>Salir</span>
      </button>
      <button id="boton-menu-movil" type="button" class="inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-slate-100 transition hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-400" aria-label="Abrir menú de módulos" aria-controls="menu-lateral" aria-expanded="false">
        <svg class="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
          <path stroke-linecap="round" stroke-linejoin="round" d="M4 6h16M4 12h16M4 18h16" />
        </svg>
        <span class="text-sm font-medium">Menú</span>
      </button>
    </div>
  </div>
  <button id="fondo-menu-movil" type="button" class="fixed inset-0 z-40 hidden bg-slate-950/60 backdrop-blur-[2px] transition-opacity md:hidden" aria-label="Cerrar menú"></button>
  <aside id="menu-lateral" class="fixed inset-y-0 left-0 z-50 flex h-screen w-72 shrink-0 -translate-x-full flex-col bg-slate-900 text-slate-100 shadow-2xl transition-transform duration-300 ease-out md:sticky md:top-0 md:z-auto md:min-h-screen md:translate-x-0 md:shadow-none" aria-label="Menú principal">
    <div class="flex items-center justify-between border-b border-slate-700 px-5 py-4 md:block md:px-5 md:py-5">
      <a href="${paginaInicio}" class="flex items-center gap-3">
        <span class="rounded-xl bg-blue-700 p-2.5 text-white" aria-hidden="true">
          <svg class="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7">
            <path stroke-linecap="round" stroke-linejoin="round" d="M12 3 4 7v5c0 5 3.4 8 8 9 4.6-1 8-4 8-9V7l-8-4Z" />
            <path stroke-linecap="round" stroke-linejoin="round" d="M9 12h6m-3-3v6" />
          </svg>
        </span>
        <span>
          <span class="block text-lg font-semibold tracking-wide">Jefatura Civil</span>
          <span class="mt-0.5 block text-sm text-slate-400">Sistema de Gestión</span>
        </span>
      </a>
      <button id="cerrar-menu-movil" type="button" class="rounded-lg p-2 text-slate-300 transition hover:bg-slate-800 hover:text-white focus:outline-none focus:ring-2 focus:ring-blue-400 md:hidden" aria-label="Cerrar menú">
        <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
          <path stroke-linecap="round" stroke-linejoin="round" d="m6 6 12 12M18 6 6 18" />
        </svg>
      </button>
    </div>
    <nav class="menu-modules-scroll min-h-0 flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Módulos">
      <p class="px-3 pb-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">Inicio y módulos</p>
      ${enlaces}
    </nav>
    <div class="border-t border-slate-700 px-5 py-3">
      <button id="boton-configuracion-menu" type="button" class="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white focus:outline-none focus:ring-2 focus:ring-blue-400" aria-controls="panel-configuracion-menu" aria-expanded="false">
        <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
          <path stroke-linecap="round" stroke-linejoin="round" d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z" />
          <path stroke-linecap="round" stroke-linejoin="round" d="m19.4 15 .1.1a1.8 1.8 0 0 1-2.5 2.5l-.1-.1a1.8 1.8 0 0 0-3 .9v.2a1.8 1.8 0 0 1-3.6 0v-.2a1.8 1.8 0 0 0-3-.9l-.1.1a1.8 1.8 0 0 1-2.5-2.5l.1-.1a1.8 1.8 0 0 0-.9-3h-.2a1.8 1.8 0 0 1 0-3.6h.2a1.8 1.8 0 0 0 .9-3l-.1-.1a1.8 1.8 0 0 1 2.5-2.5l.1.1a1.8 1.8 0 0 0 3-.9v-.2a1.8 1.8 0 0 1 3.6 0v.2a1.8 1.8 0 0 0 3 .9l.1-.1a1.8 1.8 0 0 1 2.5 2.5l-.1.1a1.8 1.8 0 0 0 .9 3h.2a1.8 1.8 0 0 1 0 3.6h-.2a1.8 1.8 0 0 0-.9 3Z" />
        </svg>
        <span>Configuración</span>
      </button>
      <div id="panel-configuracion-menu" class="mt-2 hidden rounded-lg border border-slate-700 bg-slate-800 p-3" aria-label="Configuración de apariencia" hidden>
        <label for="interruptor-modo-oscuro" class="flex cursor-pointer items-center justify-between gap-3 text-sm text-slate-200">
          <span>Modo oscuro</span>
          <input id="interruptor-modo-oscuro" type="checkbox" class="h-4 w-4 rounded border-slate-500 bg-slate-700 text-blue-500 focus:ring-blue-400" />
        </label>
      </div>
      <p class="text-xs text-slate-500">Atención cercana, gestión transparente</p>
      <button id="boton-cerrar-sesion-menu" type="button" class="mt-3 w-full rounded-lg border border-slate-700 px-3 py-2 text-left text-sm font-medium text-slate-300 transition hover:border-rose-400 hover:bg-slate-800 hover:text-white focus:outline-none focus:ring-2 focus:ring-blue-400">
        Cerrar Sesión
      </button>
    </div>
  </aside>
`;

const menuLateral = document.getElementById("menu-lateral");
const botonMenuMovil = document.getElementById("boton-menu-movil");
const botonCerrarMenu = document.getElementById("cerrar-menu-movil");
const fondoMenu = document.getElementById("fondo-menu-movil");
const vistaMovil = window.matchMedia("(max-width: 767px)");
const botonConfiguracion = document.getElementById("boton-configuracion-menu");
const panelConfiguracion = document.getElementById("panel-configuracion-menu");
const interruptorModoOscuro = document.getElementById("interruptor-modo-oscuro");

if (
  !(botonConfiguracion instanceof HTMLButtonElement) ||
  !(panelConfiguracion instanceof HTMLDivElement) ||
  !(interruptorModoOscuro instanceof HTMLInputElement)
) {
  throw new Error("No se pudo inicializar la configuración de apariencia.");
}

interruptorModoOscuro.checked = modoOscuroActivo;
botonConfiguracion.addEventListener("click", () => {
  const abrir = panelConfiguracion.hidden;
  panelConfiguracion.hidden = !abrir;
  panelConfiguracion.classList.toggle("hidden", !abrir);
  botonConfiguracion.setAttribute("aria-expanded", String(abrir));
});
interruptorModoOscuro.addEventListener("change", () => {
  modoOscuroActivo = interruptorModoOscuro.checked;
  document.documentElement.classList.toggle("tema-oscuro", modoOscuroActivo);
  try {
    window.localStorage.setItem(
      PREFERENCIA_TEMA_OSCURO,
      String(modoOscuroActivo),
    );
  } catch (error) {
    console.error("No se pudo guardar la preferencia del tema.", error);
  }
});

function cerrarMenuMovil(devolverFoco = false) {
  if (!vistaMovil.matches) {
    return;
  }

  menuLateral.classList.add("-translate-x-full");
  menuLateral.classList.remove("translate-x-0");
  menuLateral.setAttribute("inert", "");
  fondoMenu.classList.add("hidden");
  botonMenuMovil.setAttribute("aria-expanded", "false");
  document.body.classList.remove("overflow-hidden");

  if (devolverFoco && vistaMovil.matches) {
    botonMenuMovil.focus();
  }
}

if (vistaMovil.matches) {
  menuLateral.setAttribute("inert", "");
}

botonMenuMovil.addEventListener("click", () => {
  menuLateral.classList.remove("-translate-x-full");
  menuLateral.classList.add("translate-x-0");
  menuLateral.removeAttribute("inert");
  fondoMenu.classList.remove("hidden");
  botonMenuMovil.setAttribute("aria-expanded", "true");
  document.body.classList.add("overflow-hidden");
  menuLateral.querySelector('[aria-current="page"]')?.focus({
    preventScroll: true,
  });
});

botonCerrarMenu.addEventListener("click", () => cerrarMenuMovil(true));
fondoMenu.addEventListener("click", () => cerrarMenuMovil(true));
menuLateral.querySelectorAll("a").forEach((enlace) => {
  enlace.addEventListener("click", () => cerrarMenuMovil());
});
document.addEventListener("keydown", (evento) => {
  if (evento.key === "Escape" && botonMenuMovil.getAttribute("aria-expanded") === "true") {
    cerrarMenuMovil(true);
  }
});
window.addEventListener("resize", () => {
  if (vistaMovil.matches) {
    if (botonMenuMovil.getAttribute("aria-expanded") !== "true") {
      cerrarMenuMovil();
    }
  } else {
    menuLateral.classList.remove("-translate-x-full", "translate-x-0");
    menuLateral.removeAttribute("inert");
    fondoMenu.classList.add("hidden");
    botonMenuMovil.setAttribute("aria-expanded", "false");
    document.body.classList.remove("overflow-hidden");
  }
});

const fecha = document.querySelector(".fecha-actual");
if (fecha) {
  fecha.textContent = new Intl.DateTimeFormat("es-VE", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());
}
