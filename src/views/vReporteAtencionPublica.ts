import type { IReporteAtencionPublicaView } from "../interfaces/iReporteAtencionPublica.js";
import { ActividadInstitucional } from "../models/atencion-ciudadano/mActividadInstitucional.js";
import type { RegistroGestion } from "../models/atencion-ciudadano/mAtencionBase.js";
import { AtencionCiudadano } from "../models/atencion-ciudadano/mAtencionPublica.js";
import { ReporteModuloExcel } from "../services/reporteModuloExcel.js";

export class VReporteAtencionPublica implements IReporteAtencionPublicaView {
  private readonly reporteExcel: ReporteModuloExcel;

  constructor() {
    this.reporteExcel = new ReporteModuloExcel({
      nombreModulo: "Atención al Ciudadano",
      prefijo: "atencion",
      contenedorId: "controles-reporte-atencion",
      tablaId: "tabla-reporte-atencion",
      columnas: [
        { clave: "id", titulo: "ID" },
        { clave: "fecha", titulo: "Fecha" },
        { clave: "tipo", titulo: "Tipo de registro" },
        { clave: "sector", titulo: "Sector" },
        { clave: "descripcion", titulo: "Descripción" },
        { clave: "cedula", titulo: "Cédula" },
        { clave: "personaInstitucion", titulo: "Persona / institución" },
        { clave: "telefono", titulo: "Teléfono" },
        { clave: "tramiteActividad", titulo: "Trámite / actividad" },
        { clave: "asistentes", titulo: "Asistentes" },
      ],
    });
    this.mostrarPestana("registro");
  }

  public renderizarFilas(registros: readonly RegistroGestion[]): void {
    const cuerpo = this.exigirElemento("tabla-registros-body");
    const cuerpoDetallado = this.exigirElemento(
      "tabla-reporte-detallado-atencion-body",
    );
    const filas = document.createDocumentFragment();

    if (registros.length === 0) {
      const fila = document.createElement("tr");
      const celda = document.createElement("td");
      celda.colSpan = 5;
      celda.className =
        "px-5 py-12 text-center text-sm text-slate-500 sm:px-6";
      celda.textContent = "Aún no hay registros cargados en esta jornada";
      fila.append(celda);
      filas.append(fila);
    }

    for (const registro of registros) {
      const fila = document.createElement("tr");
      const fecha = document.createElement("td");
      const categoria = document.createElement("td");
      const etiqueta = document.createElement("span");
      const detalle = document.createElement("td");
      const sector = document.createElement("td");
      const personas = document.createElement("td");

      fecha.textContent = registro.getFecha();
      fecha.className =
        "whitespace-nowrap px-5 py-4 text-sm text-slate-600 sm:px-6";
      categoria.className = "whitespace-nowrap px-5 py-4 text-sm";

      if (registro instanceof AtencionCiudadano) {
        etiqueta.textContent = "Ciudadano";
        etiqueta.className =
          "inline-flex rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-800";
        detalle.textContent = `${registro.getNombre()} · ${registro.getTipoTramite()}`;
        personas.textContent = "1";
      } else if (registro instanceof ActividadInstitucional) {
        etiqueta.textContent = "Institución";
        etiqueta.className =
          "inline-flex rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-800";
        detalle.textContent = `${registro.getInstitucion()} · ${registro.getTipoActividad()}`;
        personas.textContent = String(registro.getCantidadAsistentes());
      } else {
        throw new Error("No se puede mostrar una clase de atención desconocida.");
      }

      categoria.append(etiqueta);
      detalle.className = "px-5 py-4 text-sm font-medium text-slate-800";
      sector.textContent = registro.getSector();
      sector.className = "whitespace-nowrap px-5 py-4 text-sm text-slate-600";
      personas.className =
        "whitespace-nowrap px-5 py-4 text-right text-sm font-medium text-slate-700 sm:px-6";
      fila.className = "transition hover:bg-slate-50";
      fila.append(fecha, categoria, detalle, sector, personas);
      filas.append(fila);
    }

    const filasDetalladas = document.createDocumentFragment();
    if (registros.length === 0) {
      const fila = document.createElement("tr");
      const celda = document.createElement("td");
      celda.colSpan = 4;
      celda.className =
        "px-5 py-12 text-center text-sm text-slate-500 sm:px-6";
      celda.textContent = "Aún no hay registros cargados en esta jornada";
      fila.append(celda);
      filasDetalladas.append(fila);
    } else {
      const filasDetalladasClonadas =
        filas.cloneNode(true) as DocumentFragment;
      filasDetalladasClonadas.querySelectorAll("tr").forEach((fila) => {
        fila.lastElementChild?.remove();
      });
      filasDetalladas.append(filasDetalladasClonadas);
    }
    cuerpo.replaceChildren(filas);
    cuerpoDetallado.replaceChildren(filasDetalladas);
    this.reporteExcel.establecerFilas(
      registros.map((registro) => {
        const esCiudadano = registro instanceof AtencionCiudadano;
        const esActividad = registro instanceof ActividadInstitucional;
        const valores = {
          id: registro.getId(),
          fecha: registro.getFecha(),
          tipo: esCiudadano ? "Ciudadano" : "Institución",
          sector: registro.getSector(),
          descripcion: registro.getDescripcion(),
          cedula: esCiudadano ? registro.getCedula() : "",
          personaInstitucion: esCiudadano
            ? registro.getNombre()
            : esActividad
              ? registro.getInstitucion()
              : "",
          telefono: esCiudadano ? registro.getTelefono() : "",
          tramiteActividad: esCiudadano
            ? registro.getTipoTramite()
            : esActividad
              ? registro.getTipoActividad()
              : "",
          asistentes: esActividad
            ? registro.getCantidadAsistentes()
            : esCiudadano
              ? 1
              : 0,
        };
        return {
          fecha: registro.getFecha().slice(0, 10),
          valores,
          textoBusqueda: Object.values(valores).join(" "),
        };
      }),
    );
  }

  public renderizarContadores(totales: {
    atencionesCiudadanos: number;
    actividadesInstitucionales: number;
    personasAtendidas: number;
  }): void {
    this.establecerTexto(
      "contador-atenciones-ciudadanos",
      totales.atencionesCiudadanos,
    );
    this.establecerTexto(
      "contador-actividades-institucionales",
      totales.actividadesInstitucionales,
    );
    this.establecerTexto(
      "contador-total-personas-atendidas",
      totales.personasAtendidas,
    );
    this.establecerTexto(
      "resumen-atenciones-ciudadanos",
      totales.atencionesCiudadanos,
    );
    this.establecerTexto(
      "resumen-actividades-institucionales",
      totales.actividadesInstitucionales,
    );
    this.establecerTexto(
      "resumen-total-personas-atendidas",
      totales.personasAtendidas,
    );
  }

  public renderizarResumenTipos(tipos: Record<string, number>): void {
    const cuerpo = this.exigirElemento("tabla-resumen-tipos-body");
    const filas = document.createDocumentFragment();
    const entradas = Object.entries(tipos);

    if (entradas.length === 0) {
      const fila = document.createElement("tr");
      const celda = document.createElement("td");
      celda.colSpan = 2;
      celda.className =
        "px-5 py-8 text-center text-sm text-slate-500 sm:px-6";
      celda.textContent = "Aún no hay registros para resumir.";
      fila.append(celda);
      filas.append(fila);
    } else {
      for (const [tipo, cantidad] of entradas) {
        const fila = document.createElement("tr");
        const celdaTipo = document.createElement("td");
        const celdaCantidad = document.createElement("td");
        celdaTipo.className = "px-5 py-3 text-sm text-slate-700 sm:px-6";
        celdaTipo.textContent = tipo;
        celdaCantidad.className =
          "px-5 py-3 text-right text-sm font-medium text-slate-800 sm:px-6";
        celdaCantidad.textContent = String(cantidad);
        fila.append(celdaTipo, celdaCantidad);
        filas.append(fila);
      }
    }

    cuerpo.replaceChildren(filas);
  }

  public mostrarPestana(
    pestana: "registro" | "resumen" | "detallado",
  ): void {
    const seccionRegistros = this.exigirElemento("seccion-control-registros");
    const seccionResumen = this.exigirElemento("seccion-resumen");
    const seccionDetallado = this.exigirElemento(
      "seccion-reporte-detallado-atencion",
    );
    const botonRegistros = this.exigirBoton("boton-pestana-registro-diario");
    const botonResumen = this.exigirBoton("boton-pestana-resumen");
    const botonDetallado = this.exigirBoton(
      "boton-pestana-detallado-atencion",
    );

    const secciones = [
      ["registro", seccionRegistros, botonRegistros],
      ["resumen", seccionResumen, botonResumen],
      ["detallado", seccionDetallado, botonDetallado],
    ] as const;
    for (const [nombre, seccion, boton] of secciones) {
      const visible = nombre === pestana;
      seccion.hidden = !visible;
      seccion.classList.toggle("hidden", !visible);
      boton.setAttribute("aria-selected", String(visible));
      boton.className = visible
        ? "rounded-md border border-blue-100 bg-blue-50 px-3 py-1.5 text-sm font-medium text-blue-800"
        : "rounded-md px-3 py-1.5 text-sm font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-800";
      if (visible) {
        boton.setAttribute("aria-current", "page");
      } else {
        boton.removeAttribute("aria-current");
      }
    }
  }

  private establecerTexto(id: string, value: number): void {
    this.exigirElemento(id).textContent = String(value);
  }

  private exigirElemento(id: string): HTMLElement {
    const elemento = document.getElementById(id);
    if (elemento === null) {
      throw new Error(`No se encontró el elemento "${id}".`);
    }
    return elemento;
  }

  private exigirBoton(id: string): HTMLButtonElement {
    const elemento = document.getElementById(id);
    if (!(elemento instanceof HTMLButtonElement)) {
      throw new Error(`No se encontró el botón "${id}".`);
    }
    return elemento;
  }
}