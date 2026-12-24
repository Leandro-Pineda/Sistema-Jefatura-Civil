import { CReporteAtencionPublica } from "./controllers/cReporteAtencionPublica.js";
import { CBienBase } from "./controllers/cBienBase.js";
import { CEmpleadoBase } from "./controllers/cEmpleadoBase.js";
import { CAdministracionEmpleados } from "./controllers/cAdministracionEmpleados.js";
import { CCierresGestion } from "./controllers/cCierresGestion.js";
import { CReporteBienes } from "./controllers/cReporteBienes.js";
import { CReporteEmpleados } from "./controllers/cReporteEmpleados.js";
import { CReporteEstampillas } from "./controllers/cReporteEstampillas.js";
import { ActividadInstitucional } from "./models/atencion-ciudadano/mActividadInstitucional.js";
import { AtencionCiudadano } from "./models/atencion-ciudadano/mAtencionPublica.js";
import { ProcesadorReporte } from "./models/atencion-ciudadano/mReporteAtencionPublica.js";
import { ReporteBienes } from "./models/control-bienes/mReporteBienes.js";
import { ReporteEstampillas } from "./models/control-estampillas/mReporteEstampillas.js";
import { ReporteEmpleados } from "./models/empleados/mReporteEmpleados.js";
import { VReporteAtencionPublica } from "./views/vReporteAtencionPublica.js";
import { VBienBase } from "./views/vBienBase.js";
import { VEmpleadoBase } from "./views/vEmpleadoBase.js";
import { VAdministracionEmpleados } from "./views/vAdministracionEmpleados.js";
import { VReporteBienes } from "./views/vReporteBienes.js";
import { VReporteEstampillas } from "./views/vReporteEstampillas.js";
import { VReporteEmpleados } from "./views/vReporteEmpleados.js";
import {
  AuthService,
  type UsuarioSesion,
} from "./services/authService.js";

function mostrarError(error: unknown): string {
  const mensaje = error instanceof Error ? error.message : String(error);
  console.error(mensaje);
  return mensaje;
}

function exigirElemento<T extends HTMLElement>(
  id: string,
  tipo: { new (): T },
): T {
  const elemento = document.getElementById(id);
  if (!(elemento instanceof tipo)) {
    throw new Error(`No se encontró el elemento "${id}".`);
  }
  return elemento;
}

function mostrarEstadoFormulario(mensaje: string, esError: boolean): void {
  const estado = exigirElemento("estado-formulario", HTMLDivElement);
  estado.textContent = mensaje;
  estado.classList.toggle("hidden", !mensaje);
  estado.classList.toggle("border-rose-200", esError);
  estado.classList.toggle("bg-rose-50", esError);
  estado.classList.toggle("text-rose-800", esError);
  estado.classList.toggle("border-emerald-200", !esError);
  estado.classList.toggle("bg-emerald-50", !esError);
  estado.classList.toggle("text-emerald-900", !esError);
}

function iniciarAtenciones(): void {
  const formulario = exigirElemento("formulario-registro", HTMLFormElement);
  const selectorTipo = exigirElemento("tipo-registro", HTMLSelectElement);
  const botonAbrir = exigirElemento(
    "boton-abrir-formulario-registro",
    HTMLButtonElement,
  );
  const botonCancelar = exigirElemento(
    "boton-cancelar-registro",
    HTMLButtonElement,
  );
  const contenedorFormulario = exigirElemento(
    "contenedor-formulario-registro",
    HTMLDivElement,
  );
  const contenedorCiudadano = exigirElemento(
    "contenedor-campos-ciudadano",
    HTMLDivElement,
  );
  const contenedorInstitucion = exigirElemento(
    "contenedor-campos-institucion",
    HTMLDivElement,
  );
  const botonPestanaDiario = exigirElemento(
    "boton-pestana-registro-diario",
    HTMLButtonElement,
  );
  const botonPestanaResumen = exigirElemento(
    "boton-pestana-resumen",
    HTMLButtonElement,
  );
  const botonPestanaDetalladoAtencion = exigirElemento(
    "boton-pestana-detallado-atencion",
    HTMLButtonElement,
  );
  const vista = new VReporteAtencionPublica();
  const reporte = new CReporteAtencionPublica(
    new ProcesadorReporte(),
    vista,
  );

  exigirElemento("fecha-actual", HTMLTimeElement).textContent =
    new Intl.DateTimeFormat("es-VE", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(new Date());

  const actualizarCamposCondicionales = (): void => {
    const esCiudadano = selectorTipo.value === "ciudadano";
    const esInstitucion = selectorTipo.value === "institucion";
    contenedorCiudadano.classList.toggle("hidden", !esCiudadano);
    contenedorInstitucion.classList.toggle("hidden", !esInstitucion);

    formulario
      .querySelectorAll<
        HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
      >(".campo-ciudadano")
      .forEach((campo) => {
        campo.required = esCiudadano;
      });
    formulario
      .querySelectorAll<
        HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
      >(".campo-institucion")
      .forEach((campo) => {
        campo.required = esInstitucion;
      });
  };

  const obtenerValor = (datos: FormData, campo: string): string => {
    const valor = datos.get(campo);
    if (typeof valor !== "string") {
      throw new Error(`No se recibió el campo "${campo}".`);
    }
    return valor.trim();
  };

  botonAbrir.addEventListener("click", () => {
    contenedorFormulario.classList.remove("hidden");
    botonAbrir.setAttribute("aria-expanded", "true");
    contenedorFormulario.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
    });
  });

  botonCancelar.addEventListener("click", () => {
    formulario.reset();
    actualizarCamposCondicionales();
    mostrarEstadoFormulario("", false);
    contenedorFormulario.classList.add("hidden");
    botonAbrir.setAttribute("aria-expanded", "false");
  });

  selectorTipo.addEventListener("change", actualizarCamposCondicionales);
  botonPestanaDiario.addEventListener("click", () =>
    vista.mostrarPestana("registro"),
  );
  botonPestanaResumen.addEventListener("click", () =>
    vista.mostrarPestana("resumen"),
  );
  botonPestanaDetalladoAtencion.addEventListener("click", () =>
    vista.mostrarPestana("detallado"),
  );

  formulario.addEventListener("submit", (event) => {
    event.preventDefault();
    void (async () => {
      const datos = new FormData(formulario);
      const tipo = selectorTipo.value;
      const id =
        typeof globalThis.crypto?.randomUUID === "function"
          ? globalThis.crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

      if (tipo === "ciudadano") {
        await reporte.agregarRegistro(
          new AtencionCiudadano(
            id,
            obtenerValor(datos, "fecha"),
            obtenerValor(datos, "sector"),
            obtenerValor(datos, "descripcion"),
            obtenerValor(datos, "cedula"),
            obtenerValor(datos, "nombre"),
            obtenerValor(datos, "telefono"),
            obtenerValor(datos, "tipoTramite"),
          ),
        );
      } else if (tipo === "institucion") {
        const cantidadAsistentes = Number(
          obtenerValor(datos, "cantidadAsistentes"),
        );
        if (!Number.isInteger(cantidadAsistentes) || cantidadAsistentes < 0) {
          throw new Error("Ingrese una cantidad válida de asistentes.");
        }

        await reporte.agregarRegistro(
          new ActividadInstitucional(
            id,
            obtenerValor(datos, "fecha"),
            obtenerValor(datos, "sector"),
            obtenerValor(datos, "descripcion"),
            obtenerValor(datos, "institucion"),
            obtenerValor(datos, "tipoActividad"),
            cantidadAsistentes,
          ),
        );
      } else {
        throw new Error("Seleccione el tipo de registro.");
      }

      formulario.reset();
      actualizarCamposCondicionales();
      mostrarEstadoFormulario("Registro guardado en MongoDB.", false);
    })().catch((error: unknown) => {
      mostrarEstadoFormulario(`No se pudo guardar: ${mostrarError(error)}`, true);
    });
  });

  void reporte.cargarRegistros().catch((error: unknown) => {
    mostrarEstadoFormulario(
      `No se pudieron cargar los registros: ${mostrarError(error)}`,
      true,
    );
  });
}

function iniciarBienes(): void {
  const vista = new VReporteBienes();
  const reporte = new CReporteBienes(new ReporteBienes(), vista);
  reporte.actualizarVista();
  new CBienBase(new VBienBase(), reporte).iniciarControlador();
  vista.enlazarEventoGuardarMonitoreo((event) => {
    event.preventDefault();
    vista.mostrarEstadoMonitoreo("", false);
    const formulario = event.currentTarget;
    const boton = formulario instanceof HTMLFormElement
      ? formulario.querySelector<HTMLButtonElement>('button[type="submit"]')
      : null;
    if (boton?.disabled) return;
    if (boton !== null) boton.disabled = true;
    void (async () => {
      try {
        await reporte.registrarMonitoreo(vista.obtenerDatosMonitoreo());
        vista.mostrarEstadoMonitoreo("Monitoreo guardado correctamente.", false);
      } catch (error: unknown) {
        vista.mostrarEstadoMonitoreo(
          `No se pudo guardar el monitoreo: ${mostrarError(error)}`,
          true,
        );
      } finally {
        if (boton !== null) boton.disabled = false;
      }
    })();
  });
  void reporte.cargarRegistros().catch((error: unknown) => {
    window.alert(`No se pudieron cargar los bienes: ${mostrarError(error)}`);
  });
  void reporte.cargarMonitoreos().catch((error: unknown) => {
    vista.mostrarEstadoMonitoreo(
      `No se pudo cargar el historial: ${mostrarError(error)}`,
      true,
    );
  });
}

function iniciarEmpleados(): void {
  const reporte = new CReporteEmpleados(
    new ReporteEmpleados(),
    new VReporteEmpleados(),
  );
  reporte.actualizarVista();
  new CEmpleadoBase(new VEmpleadoBase(), reporte).iniciarControlador();
  new CAdministracionEmpleados(
    new VAdministracionEmpleados(),
    reporte,
  ).iniciar();
  void reporte.cargarRegistros().catch((error: unknown) => {
    window.alert(`No se pudieron cargar los empleados: ${mostrarError(error)}`);
  });
}

function iniciarEstampillas(): void {
  const reporte = new CReporteEstampillas(
    new ReporteEstampillas(),
    new VReporteEstampillas(),
  );
  reporte.iniciar();
  void reporte.cargarRegistros().catch((error: unknown) => {
    window.alert(`No se pudieron cargar las estampillas: ${mostrarError(error)}`);
  });
}

function iniciarCierresGestion(): void {
  if (document.getElementById("form-cierre-trimestral") instanceof HTMLFormElement) {
    new CCierresGestion().iniciar();
  }
}

function iniciarModuloDePagina(usuario: UsuarioSesion): void {
  if (document.getElementById("form-venta-estampilla") instanceof HTMLFormElement) {
    iniciarEstampillas();
  } else if (
    document.getElementById("formulario-registro") instanceof HTMLFormElement
  ) {
    iniciarAtenciones();
  } else if (document.getElementById("form-bien") instanceof HTMLFormElement) {
    iniciarBienes();
  } else if (
    document.getElementById("form-empleado") instanceof HTMLFormElement
  ) {
    iniciarEmpleados();
  }
  if (usuario.rol === "ADMIN" || usuario.rol === "JEFA_CIVIL") {
    iniciarCierresGestion();
  }
}

async function iniciarAplicacion(): Promise<void> {
  const pagina = window.location.pathname.split("/").pop()?.toLowerCase();
  if (pagina === "login.html") {
    AuthService.enlazarFormularioLogin();
    return;
  }

  const usuario = await AuthService.protegerPagina();
  if (usuario === null) return;
  AuthService.renderizarInfoUsuarioNavbar(usuario);
  AuthService.configurarInterfazPorRol(usuario);
  if (usuario.rol === "ADMIN") {
    void AuthService.iniciarPanelAdministracion().catch((error: unknown) => {
      const mensaje = error instanceof Error ? error.message : String(error);
      console.error(`No se pudo cargar el panel de usuarios: ${mensaje}`);
    });
  }
  iniciarModuloDePagina(usuario);
}

document.addEventListener(
  "DOMContentLoaded",
  () => {
    void iniciarAplicacion().catch((error: unknown) => {
      const mensaje = error instanceof Error ? error.message : String(error);
      console.error(`No se pudo validar la sesión: ${mensaje}`);
      window.location.replace("./login.html");
    });
  },
  { once: true },
);
