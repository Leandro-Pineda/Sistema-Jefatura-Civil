import type { IReporteEmpleadosView } from "../interfaces/iReporteEmpleados.js";
import { Administrativo } from "../models/empleados/mAdministrativo.js";
import { AtencionCiudadano } from "../models/empleados/mAtencionCiudadano.js";
import { EmpleadoGeneral } from "../models/empleados/mEmpleadoGeneral.js";
import type { EmpleadoBase } from "../models/empleados/mEmpleadoBase.js";
import { JefaCivil } from "../models/empleados/mJefaCivil.js";
import { Limpieza } from "../models/empleados/mLimpieza.js";
import { Mensajero } from "../models/empleados/mMensajero.js";
import { Redes } from "../models/empleados/mRedes.js";
import { ReparacionInfraestructura } from "../models/empleados/mReparacionInfraestructura.js";
import { Vigilante } from "../models/empleados/mVigilante.js";
import type {
  EstadisticaEmpleado,
  ResumenEmpleados,
  TotalesEmpleados,
} from "../models/empleados/tiposEmpleados.js";
import { ReporteModuloExcel } from "../services/reporteModuloExcel.js";

export class VReporteEmpleados implements IReporteEmpleadosView {
  private readonly reporteExcel = new ReporteModuloExcel({
    nombreModulo: "Empleados",
    prefijo: "empleados",
    contenedorId: "controles-reporte-empleados",
    tablaId: "tabla-reporte-empleados",
    columnas: [
      { clave: "fecha", titulo: "Fecha de registro" },
      { clave: "cedula", titulo: "Cédula" },
      { clave: "nombre", titulo: "Nombre completo" },
      { clave: "edad", titulo: "Edad" },
      { clave: "genero", titulo: "Género" },
      { clave: "telefono", titulo: "Teléfono" },
      { clave: "direccion", titulo: "Dirección" },
      { clave: "cargo", titulo: "Cargo" },
      { clave: "detalleCargo", titulo: "Detalle del cargo" },
      { clave: "condicion", titulo: "Condición laboral" },
      { clave: "estatus", titulo: "Estatus" },
      { clave: "asistencias", titulo: "Asistencias acumuladas" },
      { clave: "permisos", titulo: "Permisos registrados" },
      { clave: "inasistencias", titulo: "Inasistencias acumuladas" },
      { clave: "camisa", titulo: "Talla de camisa" },
      { clave: "pantalon", titulo: "Talla de pantalón" },
      { clave: "calzado", titulo: "Talla de calzado" },
      { clave: "tieneHijos", titulo: "Tiene hijos" },
      { clave: "cantidadHijos", titulo: "Cantidad de hijos" },
      { clave: "hijos", titulo: "Hijos" },
    ],
  });

  private readonly totalEmpleados = document.getElementById("total-empleados");
  private readonly empleadosConHijos = document.getElementById(
    "total-empleados-hijos",
  );
  private readonly totalHijos = document.getElementById(
    "total-hijos-personal",
  );
  private readonly tablaEmpleados = document.getElementById(
    "tabla-empleados-body",
  );
  private readonly tablaDetallado = document.getElementById(
    "tabla-reporte-detallado-empleados-body",
  );
  private readonly seccionRegistro = document.getElementById(
    "seccion-registro-empleados",
  );
  private readonly seccionResumen = document.getElementById(
    "seccion-resumen-empleados",
  );
  private readonly seccionAdministracion = document.getElementById(
    "seccion-administracion-empleados",
  );
  private readonly seccionDetallado = document.getElementById(
    "seccion-reporte-detallado-empleados",
  );
  private readonly pestanaRegistro = document.getElementById(
    "boton-pestana-registro-empleados",
  );
  private readonly pestanaResumen = document.getElementById(
    "boton-pestana-resumen-empleados",
  );
  private readonly pestanaAdministracion = document.getElementById(
    "boton-pestana-administracion-empleados",
  );
  private readonly pestanaDetallado = document.getElementById(
    "boton-pestana-detallado-empleados",
  );

  constructor() {
    const pestanaRegistro = this.exigirBoton(
      this.pestanaRegistro,
      "boton-pestana-registro-empleados",
    );
    const pestanaResumen = this.exigirBoton(
      this.pestanaResumen,
      "boton-pestana-resumen-empleados",
    );
    const pestanaAdministracion = this.exigirBoton(
      this.pestanaAdministracion,
      "boton-pestana-administracion-empleados",
    );
    const pestanaDetallado = this.exigirBoton(
      this.pestanaDetallado,
      "boton-pestana-detallado-empleados",
    );
    pestanaRegistro.addEventListener("click", () =>
      this.mostrarPestana("registro"),
    );
    pestanaResumen.addEventListener("click", () =>
      this.mostrarPestana("resumen"),
    );
    pestanaAdministracion.addEventListener("click", () =>
      this.mostrarPestana("administracion"),
    );
    pestanaDetallado.addEventListener("click", () =>
      this.mostrarPestana("detallado"),
    );
    this.mostrarPestana("registro");
  }

  public renderizarTarjetas(totales: TotalesEmpleados): void {
    this.exigirElemento(this.totalEmpleados, "total-empleados").textContent =
      String(totales.totalEmpleados);
    this.exigirElemento(
      this.empleadosConHijos,
      "total-empleados-hijos",
    ).textContent = String(totales.totalEmpleadosHijos);
    this.exigirElemento(this.totalHijos, "total-hijos-personal").textContent =
      String(totales.totalHijosPersonal);
  }

  public renderizarResumen(resumen: ResumenEmpleados): void {
    this.renderizarConteo(
      "tabla-resumen-generos-empleados",
      resumen.porGenero,
      "No hay empleados para resumir.",
    );
    this.renderizarConteo(
      "tabla-resumen-generos-hijos",
      resumen.porGeneroHijos,
      "No hay hijos registrados.",
    );
    this.renderizarConteo(
      "tabla-resumen-cargos-empleados",
      resumen.porCargo,
      "No hay cargos registrados.",
    );
    this.renderizarConteo(
      "tabla-resumen-condiciones-empleados",
      resumen.porCondicionLaboral,
      "No hay condiciones laborales para resumir.",
    );
    this.renderizarConteo(
      "tabla-resumen-camisas-empleados",
      resumen.tallasCamisa,
      "No hay tallas de camisa para resumir.",
    );
    this.renderizarConteo(
      "tabla-resumen-calzado-empleados",
      resumen.tallasCalzado,
      "No hay tallas de calzado para resumir.",
    );
  }

  public renderizarFilas(
    empleados: readonly EmpleadoBase[],
    estadisticas: ReadonlyMap<string, EstadisticaEmpleado>,
  ): void {
    const cuerpo = this.exigirElemento(
      this.tablaEmpleados,
      "tabla-empleados-body",
    );
    const cuerpoDetallado = this.exigirElemento(
      this.tablaDetallado,
      "tabla-reporte-detallado-empleados-body",
    );
    const filas = document.createDocumentFragment();
    const filasDetalladas = document.createDocumentFragment();

    if (empleados.length === 0) {
      for (const [fragmento, columnas] of [
        [filas, 9],
        [filasDetalladas, 12],
      ] as const) {
        const filaVacia = document.createElement("tr");
        const celdaVacia = document.createElement("td");
        celdaVacia.colSpan = columnas;
        celdaVacia.className =
          "px-5 py-10 text-center text-sm text-slate-500 sm:px-6";
        celdaVacia.textContent = "Aún no hay empleados registrados.";
        filaVacia.append(celdaVacia);
        fragmento.append(filaVacia);
      }
    }

    for (const empleado of empleados) {
      const estadistica = estadisticas.get(empleado.getCedula()) ?? {
        cedula: empleado.getCedula(),
        asistencias: 0,
        permisos: 0,
        inasistencias: 0,
      };
      const hijos = empleado.getHijos();
      const detalleHijos =
        hijos.length === 0
          ? "No tiene hijos"
          : hijos
              .map(
                (hijo) =>
                  `${hijo.nombre} · ${hijo.edad} años · ${hijo.genero}`,
              )
              .join("; ");
      const valores = [
        empleado.getCedula(),
        empleado.getNombreCompleto(),
        String(empleado.getEdad()),
        empleado.getGenero(),
        empleado.obtenerCargo(),
        empleado.getCondicionLaboral(),
        `${empleado.getTallaCamisa()} / ${empleado.getTallaPantalon()} / ${empleado.getTallaCalzado()}`,
        detalleHijos,
        empleado.getEstatus(),
      ];
      const fila = document.createElement("tr");
      fila.className =
        "border-b border-slate-100 last:border-0 transition hover:bg-slate-50";

      for (const valor of valores) {
        const celda = document.createElement("td");
        celda.className =
          "whitespace-nowrap px-5 py-4 text-sm text-slate-700";
        celda.textContent = valor;
        fila.append(celda);
      }

      filas.append(fila);

      const filaDetallada = document.createElement("tr");
      filaDetallada.className = fila.className;
      filaDetallada.append(
        ...Array.from(fila.cells, (celda) => celda.cloneNode(true)),
      );
      for (const valor of [
        String(estadistica.asistencias),
        String(estadistica.permisos),
        String(estadistica.inasistencias),
      ]) {
        const celda = document.createElement("td");
        celda.className =
          "whitespace-nowrap px-5 py-4 text-center text-sm font-medium text-slate-700";
        celda.textContent = valor;
        filaDetallada.append(celda);
      }
      filasDetalladas.append(filaDetallada);
    }

    cuerpo.replaceChildren(filas);
    cuerpoDetallado.replaceChildren(filasDetalladas);
    this.reporteExcel.establecerFilas(
      empleados.map((empleado) => {
        const estadistica = estadisticas.get(empleado.getCedula()) ?? {
          cedula: empleado.getCedula(),
          asistencias: 0,
          permisos: 0,
          inasistencias: 0,
        };
        const hijos = empleado
          .getHijos()
          .map((hijo) => `${hijo.nombre} · ${hijo.edad} · ${hijo.genero}`)
          .join("; ");
        const valores = {
          fecha: empleado.getFechaRegistro(),
          cedula: empleado.getCedula(),
          nombre: empleado.getNombreCompleto(),
          edad: empleado.getEdad(),
          genero: empleado.getGenero(),
          telefono: empleado.getTelefono(),
          direccion: empleado.getDireccion(),
          cargo: empleado.obtenerCargo(),
          detalleCargo: this.obtenerDetalleCargo(empleado),
          condicion: empleado.getCondicionLaboral(),
          estatus: empleado.getEstatus(),
          asistencias: estadistica.asistencias,
          permisos: estadistica.permisos,
          inasistencias: estadistica.inasistencias,
          camisa: empleado.getTallaCamisa(),
          pantalon: empleado.getTallaPantalon(),
          calzado: empleado.getTallaCalzado(),
          tieneHijos: empleado.getTieneHijos() ? "Sí" : "No",
          cantidadHijos: empleado.getCantidadHijos(),
          hijos,
        };
        return {
          fecha: empleado.getFechaRegistro(),
          valores,
          textoBusqueda: Object.values(valores).join(" "),
        };
      }),
    );
  }

  private obtenerDetalleCargo(empleado: EmpleadoBase): string {
    if (empleado instanceof JefaCivil) return empleado.getResolucionNombramiento();
    if (empleado instanceof Administrativo) return empleado.getAreaAsignada();
    if (empleado instanceof AtencionCiudadano) return empleado.getTaquilla();
    if (empleado instanceof Redes) return empleado.getEspecialidadDigital();
    if (empleado instanceof Limpieza) return empleado.getZonaLimpieza();
    if (empleado instanceof Mensajero) return empleado.getRutaAsignada();
    if (empleado instanceof ReparacionInfraestructura) return empleado.getOficioTecnico();
    if (empleado instanceof Vigilante) return empleado.getTurnoGuardia();
    if (empleado instanceof EmpleadoGeneral) return empleado.getTareaAsignada();
    throw new Error("No se puede generar el reporte de un cargo de empleado desconocido.");
  }

  private renderizarConteo(
    id: string,
    conteo: Record<string, number>,
    mensajeVacio: string,
  ): void {
    const cuerpo = this.exigirElemento(document.getElementById(id), id);
    const filas = document.createDocumentFragment();
    const entradas = Object.entries(conteo);

    if (entradas.length === 0) {
      const fila = document.createElement("tr");
      const celda = document.createElement("td");
      celda.colSpan = 2;
      celda.className = "px-4 py-6 text-center text-sm text-slate-500";
      celda.textContent = mensajeVacio;
      fila.append(celda);
      filas.append(fila);
    } else {
      for (const [categoria, cantidad] of entradas) {
        const fila = document.createElement("tr");
        const celdaCategoria = document.createElement("td");
        const celdaCantidad = document.createElement("td");
        celdaCategoria.className = "px-4 py-3 text-sm text-slate-700";
        celdaCantidad.className =
          "px-4 py-3 text-right text-sm font-medium text-slate-700";
        celdaCategoria.textContent = categoria;
        celdaCantidad.textContent = String(cantidad);
        fila.append(celdaCategoria, celdaCantidad);
        filas.append(fila);
      }
    }

    cuerpo.replaceChildren(filas);
  }

  private mostrarPestana(
    pestana: "registro" | "resumen" | "administracion" | "detallado",
  ): void {
    const seccionRegistro = this.exigirElemento(
      this.seccionRegistro,
      "seccion-registro-empleados",
    );
    const seccionResumen = this.exigirElemento(
      this.seccionResumen,
      "seccion-resumen-empleados",
    );
    const seccionAdministracion = this.exigirElemento(
      this.seccionAdministracion,
      "seccion-administracion-empleados",
    );
    const seccionDetallado = this.exigirElemento(
      this.seccionDetallado,
      "seccion-reporte-detallado-empleados",
    );
    const botonRegistro = this.exigirBoton(
      this.pestanaRegistro,
      "boton-pestana-registro-empleados",
    );
    const botonResumen = this.exigirBoton(
      this.pestanaResumen,
      "boton-pestana-resumen-empleados",
    );
    const botonAdministracion = this.exigirBoton(
      this.pestanaAdministracion,
      "boton-pestana-administracion-empleados",
    );
    const botonDetallado = this.exigirBoton(
      this.pestanaDetallado,
      "boton-pestana-detallado-empleados",
    );

    this.actualizarVisibilidad(seccionRegistro, pestana === "registro");
    this.actualizarVisibilidad(seccionResumen, pestana === "resumen");
    this.actualizarVisibilidad(
      seccionAdministracion,
      pestana === "administracion",
    );
    this.actualizarVisibilidad(seccionDetallado, pestana === "detallado");
    this.actualizarEstadoPestana(botonRegistro, pestana === "registro");
    this.actualizarEstadoPestana(botonResumen, pestana === "resumen");
    this.actualizarEstadoPestana(
      botonAdministracion,
      pestana === "administracion",
    );
    this.actualizarEstadoPestana(botonDetallado, pestana === "detallado");
  }

  private actualizarVisibilidad(elemento: HTMLElement, visible: boolean): void {
    elemento.hidden = !visible;
    elemento.classList.toggle("hidden", !visible);
  }

  private actualizarEstadoPestana(
    boton: HTMLButtonElement,
    seleccionado: boolean,
  ): void {
    boton.setAttribute("aria-selected", String(seleccionado));
    boton.className = seleccionado
      ? "rounded-md border border-blue-100 bg-blue-50 px-3 py-1.5 text-sm font-medium text-blue-800"
      : "rounded-md px-3 py-1.5 text-sm font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-800";
  }

  private exigirBoton(
    elemento: HTMLElement | null,
    id: string,
  ): HTMLButtonElement {
    if (!(elemento instanceof HTMLButtonElement)) {
      throw new Error(`No se encontró el botón "${id}".`);
    }
    return elemento;
  }

  private exigirElemento(
    elemento: HTMLElement | null,
    id: string,
  ): HTMLElement {
    if (elemento === null) {
      throw new Error(`No se encontró el elemento "${id}".`);
    }
    return elemento;
  }
}
