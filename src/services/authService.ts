export const ROLES_APP = [
  "ADMIN",
  "JEFA_CIVIL",
  "OPERADOR_ATENCION",
  "OPERADOR_BIENES",
  "OPERADOR_ESTAMPILLAS",
] as const;

export type RolApp = (typeof ROLES_APP)[number];

export interface UsuarioSesion {
  id: string;
  username: string;
  nombreCompleto: string;
  rol: RolApp;
}

interface UsuarioAdministrado extends UsuarioSesion {
  activo: boolean;
}

const API_BASE_URL = "/api";
const CLAVE_SESION = "sesion_jefatura";
const CLAVE_TOKEN = "token_jefatura";
const PAGINA_INICIO_POR_ROL: Readonly<Record<RolApp, string>> = {
  ADMIN: "index.html",
  JEFA_CIVIL: "index.html",
  OPERADOR_ATENCION: "atencion-ciudadano.html",
  OPERADOR_BIENES: "control-bienes.html",
  OPERADOR_ESTAMPILLAS: "control-estampillas.html",
};
const ROLES_POR_PAGINA: Readonly<Record<string, readonly RolApp[]>> = {
  "index.html": ["ADMIN", "JEFA_CIVIL"],
  "atencion-ciudadano.html": ["ADMIN", "JEFA_CIVIL", "OPERADOR_ATENCION"],
  "control-bienes.html": ["ADMIN", "JEFA_CIVIL", "OPERADOR_BIENES"],
  "control-estampillas.html": [
    "ADMIN",
    "JEFA_CIVIL",
    "OPERADOR_ESTAMPILLAS",
  ],
  "empleados.html": ["ADMIN", "JEFA_CIVIL"],
  "seguridad.html": ["ADMIN", "JEFA_CIVIL"],
};

function esRolApp(valor: unknown): valor is RolApp {
  return (
    typeof valor === "string" &&
    (ROLES_APP as readonly string[]).includes(valor)
  );
}

function esUsuarioSesion(valor: unknown): valor is UsuarioSesion {
  if (typeof valor !== "object" || valor === null) return false;
  const usuario = valor as Record<string, unknown>;
  return (
    typeof usuario.id === "string" &&
    typeof usuario.username === "string" &&
    typeof usuario.nombreCompleto === "string" &&
    esRolApp(usuario.rol)
  );
}

function esUsuarioAdministrado(
  valor: unknown,
): valor is UsuarioAdministrado {
  if (!esUsuarioSesion(valor)) return false;
  return "activo" in valor && typeof valor.activo === "boolean";
}

export class AuthService {
  public static async iniciarSesion(
    username: string,
    password: string,
  ): Promise<void> {
    sessionStorage.removeItem(CLAVE_SESION);
    sessionStorage.removeItem(CLAVE_TOKEN);
    const response = await fetch(`${API_BASE_URL}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    const body: unknown = await response.json().catch(() => undefined);
    if (
      !response.ok ||
      typeof body !== "object" ||
      body === null ||
      !("ok" in body) ||
      body.ok !== true ||
      !("usuario" in body) ||
      !("token" in body) ||
      typeof body.token !== "string" ||
      !esUsuarioSesion(body.usuario)
    ) {
      const mensaje =
        typeof body === "object" &&
        body !== null &&
        "mensaje" in body &&
        typeof body.mensaje === "string"
          ? body.mensaje
          : "No se pudo iniciar sesión. Inténtelo de nuevo.";
      throw new Error(mensaje);
    }

    sessionStorage.setItem(CLAVE_SESION, JSON.stringify(body.usuario));
    sessionStorage.setItem(CLAVE_TOKEN, body.token);
    window.location.replace(`./${PAGINA_INICIO_POR_ROL[body.usuario.rol]}`);
  }

  public static obtenerUsuarioActual(): UsuarioSesion | null {
    const sesion = sessionStorage.getItem(CLAVE_SESION);
    if (sesion === null) return null;
    try {
      const usuario: unknown = JSON.parse(sesion);
      return esUsuarioSesion(usuario) ? usuario : null;
    } catch {
      return null;
    }
  }

  public static obtenerToken(): string | null {
    return sessionStorage.getItem(CLAVE_TOKEN);
  }

  public static cerrarSesion(): void {
    sessionStorage.removeItem(CLAVE_SESION);
    sessionStorage.removeItem(CLAVE_TOKEN);
    window.location.replace("./login.html");
  }

  public static async protegerPagina(): Promise<UsuarioSesion | null> {
    const usuario = this.obtenerUsuarioActual();
    const token = this.obtenerToken();
    if (usuario === null || token === null) {
      sessionStorage.removeItem(CLAVE_SESION);
      sessionStorage.removeItem(CLAVE_TOKEN);
      window.location.replace("./login.html");
      return null;
    }

    let response: Response;
    try {
      response = await fetch(`${API_BASE_URL}/sesion`, {
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch (error: unknown) {
      sessionStorage.removeItem(CLAVE_SESION);
      sessionStorage.removeItem(CLAVE_TOKEN);
      window.location.replace("./login.html");
      throw error;
    }
    if (!response.ok) {
      sessionStorage.removeItem(CLAVE_SESION);
      sessionStorage.removeItem(CLAVE_TOKEN);
      window.location.replace("./login.html");
      return null;
    }
    const body: unknown = await response.json();
    if (
      typeof body !== "object" ||
      body === null ||
      !("usuario" in body) ||
      !esUsuarioSesion(body.usuario)
    ) {
      sessionStorage.removeItem(CLAVE_SESION);
      sessionStorage.removeItem(CLAVE_TOKEN);
      window.location.replace("./login.html");
      return null;
    }
    const usuarioActualizado = body.usuario;
    sessionStorage.setItem(CLAVE_SESION, JSON.stringify(usuarioActualizado));

    const paginaActual = window.location.pathname.split("/").pop()?.toLowerCase();
    const pagina = paginaActual || "index.html";
    const permitidos =
      ROLES_POR_PAGINA[pagina] ?? [];
    if (
      usuarioActualizado.rol !== "ADMIN" &&
      !permitidos.includes(usuarioActualizado.rol)
    ) {
      window.location.replace(
        `./${PAGINA_INICIO_POR_ROL[usuarioActualizado.rol]}`,
      );
      return null;
    }
    return usuarioActualizado;
  }

  public static renderizarInfoUsuarioNavbar(
    usuario = this.obtenerUsuarioActual(),
  ): void {
    if (usuario === null) {
      throw new Error("No hay una sesión válida para mostrar en la barra.");
    }
    const barra = document.querySelector("header > div");
    if (!(barra instanceof HTMLElement)) {
      throw new Error("No se encontró la barra superior de la página.");
    }

    const contenedor = document.createElement("div");
    contenedor.className = "flex flex-wrap items-center gap-2 text-sm";
    const nombre = document.createElement("span");
    nombre.className = "font-medium text-slate-700";
    nombre.textContent = usuario.nombreCompleto;
    const rol = document.createElement("span");
    rol.className =
      "rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-800";
    rol.textContent = usuario.rol;
    const salir = document.getElementById("boton-cerrar-sesion-menu");
    if (!(salir instanceof HTMLButtonElement)) {
      throw new Error("No se encontró el botón de cierre de sesión del menú.");
    }
    salir.addEventListener("click", () => this.cerrarSesion());
    const salirMovil = document.getElementById("boton-cerrar-sesion-movil");
    if (!(salirMovil instanceof HTMLButtonElement)) {
      throw new Error("No se encontró el botón móvil de cierre de sesión.");
    }
    salirMovil.addEventListener("click", () => this.cerrarSesion());
    contenedor.append(nombre, rol);
    barra.append(contenedor);
  }

  public static configurarInterfazPorRol(usuario: UsuarioSesion): void {
    if (usuario.rol !== "ADMIN") {
      for (const enlace of document.querySelectorAll<HTMLAnchorElement>(
        "main a[href]",
      )) {
        const pagina = enlace.getAttribute("href")?.split("/").pop();
        if (pagina === undefined) continue;
        const rolesPermitidos = ROLES_POR_PAGINA[pagina];
        if (
          rolesPermitidos !== undefined &&
          !rolesPermitidos.includes(usuario.rol)
        ) {
          enlace.hidden = true;
          enlace.classList.add("hidden");
        }
      }
    }
    const pestañaCierres = document.getElementById("boton-pestana-cierres");
    if (pestañaCierres instanceof HTMLButtonElement) {
      pestañaCierres.hidden =
        usuario.rol !== "ADMIN" && usuario.rol !== "JEFA_CIVIL";
    }
    const pestañaUsuarios = document.getElementById(
      "boton-pestana-usuarios",
    );
    if (pestañaUsuarios instanceof HTMLButtonElement) {
      const ocultar = usuario.rol !== "ADMIN";
      pestañaUsuarios.hidden = ocultar;
      pestañaUsuarios.classList.toggle("hidden", ocultar);
    }
  }

  public static enlazarFormularioLogin(): void {
    const formulario = document.getElementById("formulario-login");
    if (!(formulario instanceof HTMLFormElement)) {
      throw new Error("No se encontró el formulario de inicio de sesión.");
    }
    formulario.addEventListener("submit", (event) => {
      event.preventDefault();
      const datos = new FormData(formulario);
      const username = datos.get("username");
      const password = datos.get("password");
      const mensaje = document.getElementById("mensaje-error-login");
      if (!(mensaje instanceof HTMLElement)) {
        throw new Error("No se encontró el contenedor de errores del login.");
      }
      mensaje.textContent = "";
      mensaje.classList.add("hidden");
      if (typeof username !== "string" || typeof password !== "string") {
        mensaje.textContent = "Complete el usuario y la contraseña.";
        mensaje.classList.remove("hidden");
        return;
      }
      const boton = formulario.querySelector('button[type="submit"]');
      if (boton instanceof HTMLButtonElement) boton.disabled = true;
      void this.iniciarSesion(username, password)
        .catch((error: unknown) => {
          mensaje.textContent =
            error instanceof Error
              ? error.message
              : "No se pudo iniciar sesión.";
          mensaje.classList.remove("hidden");
        })
        .finally(() => {
          if (boton instanceof HTMLButtonElement) boton.disabled = false;
        });
    });
  }

  public static async iniciarPanelAdministracion(): Promise<void> {
    const usuario = this.obtenerUsuarioActual();
    if (usuario?.rol !== "ADMIN") return;
    const formulario = document.getElementById("formulario-crear-usuario");
    if (!(formulario instanceof HTMLFormElement)) return;

    formulario.addEventListener("submit", (event) => {
      event.preventDefault();
      void this.crearUsuarioDesdeFormulario(formulario).catch((error: unknown) =>
        this.mostrarEstadoUsuarios(
          error instanceof Error ? error.message : "No se pudo crear el usuario.",
          true,
        ),
      );
    });
    try {
      await this.cargarUsuarios();
    } catch (error: unknown) {
      this.mostrarEstadoUsuarios(
        error instanceof Error
          ? `No se pudieron cargar los usuarios: ${error.message}`
          : "No se pudieron cargar los usuarios.",
        true,
      );
      throw error;
    }
  }

  private static async crearUsuarioDesdeFormulario(
    formulario: HTMLFormElement,
  ): Promise<void> {
    const datos = new FormData(formulario);
    const respuesta = await this.solicitarApi("/usuarios", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: datos.get("username"),
        password: datos.get("password"),
        nombreCompleto: datos.get("nombreCompleto"),
        rol: datos.get("rol"),
      }),
    });
    if (!respuesta.ok) {
      throw new Error(await this.leerError(respuesta));
    }
    formulario.reset();
    this.mostrarEstadoUsuarios("Usuario creado correctamente.", false);
    try {
      await this.cargarUsuarios();
    } catch (error: unknown) {
      const detalle =
        error instanceof Error ? ` ${error.message}` : "";
      this.mostrarEstadoUsuarios(
        `Usuario creado, pero no se pudo actualizar la lista.${detalle}`,
        true,
      );
    }
  }

  private static async cargarUsuarios(): Promise<void> {
    const respuesta = await this.solicitarApi("/usuarios");
    if (!respuesta.ok) throw new Error(await this.leerError(respuesta));
    const datos: unknown = await respuesta.json();
    if (!Array.isArray(datos)) {
      throw new Error("La API devolvió una lista de usuarios inválida.");
    }
    this.renderizarTablaUsuarios(datos);
  }

  private static renderizarTablaUsuarios(datos: unknown[]): void {
    const cuerpo = document.getElementById("tabla-usuarios-body");
    if (!(cuerpo instanceof HTMLElement)) {
      throw new Error("No se encontró la tabla de usuarios.");
    }
    const filas = document.createDocumentFragment();
    const usuarios = datos.filter(esUsuarioAdministrado);
    if (usuarios.length === 0) {
      const fila = document.createElement("tr");
      const celda = document.createElement("td");
      celda.colSpan = 4;
      celda.className = "px-4 py-6 text-center text-sm text-slate-500";
      celda.textContent = "No hay usuarios registrados.";
      fila.append(celda);
      filas.append(fila);
    }
    for (const usuario of usuarios) {
      const fila = document.createElement("tr");
      fila.className = "border-b border-slate-100 last:border-0";
      for (const valor of [
        usuario.username,
        usuario.nombreCompleto,
        usuario.rol,
        usuario.activo ? "Activo" : "Inactivo",
      ]) {
        const celda = document.createElement("td");
        celda.className = "px-4 py-3 text-sm text-slate-700";
        celda.textContent = valor;
        fila.append(celda);
      }
      filas.append(fila);
    }
    cuerpo.replaceChildren(filas);
  }

  private static async solicitarApi(
    ruta: string,
    opciones: RequestInit = {},
  ): Promise<Response> {
    const token = this.obtenerToken();
    if (token === null) {
      this.cerrarSesion();
      throw new Error("La sesión expiró. Inicie sesión nuevamente.");
    }
    const headers = new Headers(opciones.headers);
    headers.set("Authorization", `Bearer ${token}`);
    const respuesta = await fetch(`${API_BASE_URL}${ruta}`, {
      ...opciones,
      headers,
    });
    if (respuesta.status === 401) {
      this.cerrarSesion();
      throw new Error("La sesión expiró. Inicie sesión nuevamente.");
    }
    return respuesta;
  }

  private static async leerError(respuesta: Response): Promise<string> {
    const cuerpo: unknown = await respuesta.json().catch(() => undefined);
    if (
      typeof cuerpo === "object" &&
      cuerpo !== null &&
      "error" in cuerpo &&
      typeof cuerpo.error === "string"
    ) {
      return cuerpo.error;
    }
    if (
      typeof cuerpo === "object" &&
      cuerpo !== null &&
      "mensaje" in cuerpo &&
      typeof cuerpo.mensaje === "string"
    ) {
      return cuerpo.mensaje;
    }
    return `La solicitud falló (${respuesta.status}).`;
  }

  private static mostrarEstadoUsuarios(
    texto: string,
    esError: boolean,
  ): void {
    const estado = document.getElementById("estado-usuarios");
    if (!(estado instanceof HTMLElement)) return;
    estado.textContent = texto;
    estado.classList.toggle("hidden", !texto);
    estado.classList.toggle("text-rose-700", esError);
    estado.classList.toggle("text-emerald-700", !esError);
  }
}
