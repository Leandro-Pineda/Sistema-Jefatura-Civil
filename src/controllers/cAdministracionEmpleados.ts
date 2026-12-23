import type {
  AsistenciaDiaria,
  AsistenciaPersona,
  EmpleadoAdministracion,
  EstadoAsistenciaDiaria,
  PermisoEmpleado,
} from "../models/empleados/tiposEmpleados.js";
import type { IReporteEmpleadosController } from "../interfaces/iReporteEmpleados.js";
import {
  actualizarVacacionesEmpleado,
  guardarAsistencia,
  obtenerEmpleadosAdministracion,
  obtenerEstadoAsistencia,
  obtenerReporteAsistencias,
  registrarPermisoEmpleado,
} from "../services/api.js";
import { VAdministracionEmpleados } from "../views/vAdministracionEmpleados.js";

function esObjeto(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function obtenerTexto(
  registro: Record<string, unknown>,
  campo: string,
): string {
  const valor = registro[campo];
  if (typeof valor !== "string") {
    throw new Error(`El registro no contiene "${campo}" válido.`);
  }
  return valor;
}

function obtenerNumero(
  registro: Record<string, unknown>,
  campo: string,
): number {
  const valor = registro[campo];
  if (typeof valor !== "number" || !Number.isFinite(valor) || valor < 0) {
    throw new Error(`El registro no contiene "${campo}" válido.`);
  }
  return valor;
}

function crearPermiso(valor: unknown): PermisoEmpleado {
  if (!esObjeto(valor)) {
    throw new Error("La API devolvió un permiso con formato inválido.");
  }
  return {
    fecha: obtenerTexto(valor, "fecha"),
    observacion: obtenerTexto(valor, "observacion"),
    registradoPor:
      typeof valor.registradoPor === "string" ? valor.registradoPor : "",
  };
}

function crearEmpleadoAdministracion(valor: unknown): EmpleadoAdministracion {
  if (!esObjeto(valor) || !Array.isArray(valor.permisos)) {
    throw new Error("La API devolvió un empleado con formato inválido.");
  }
  return {
    id: obtenerTexto(valor, "id"),
    cedula: obtenerTexto(valor, "cedula"),
    nombreCompleto: obtenerTexto(valor, "nombreCompleto"),
    cargo: obtenerTexto(valor, "cargo"),
    estatus: obtenerTexto(valor, "estatus"),
    permisos: valor.permisos.map(crearPermiso),
    vacacionesDesde:
      typeof valor.vacacionesDesde === "string" ? valor.vacacionesDesde : "",
    vacacionesHasta:
      typeof valor.vacacionesHasta === "string" ? valor.vacacionesHasta : "",
  };
}

function crearPersonaAsistencia(valor: unknown): AsistenciaPersona {
  if (!esObjeto(valor) || typeof valor.presente !== "boolean") {
    throw new Error("La API devolvió una persona con asistencia inválida.");
  }
  return {
    id: obtenerTexto(valor, "id"),
    cedula: obtenerTexto(valor, "cedula"),
    nombreCompleto: obtenerTexto(valor, "nombreCompleto"),
    estatus: obtenerTexto(valor, "estatus"),
    presente: valor.presente,
  };
}

function crearAsistenciaDiaria(valor: unknown): AsistenciaDiaria {
  if (
    !esObjeto(valor) ||
    !Array.isArray(valor.empleados) ||
    !Array.isArray(valor.excluidos)
  ) {
    throw new Error("La API devolvió un reporte de asistencia inválido.");
  }
  return {
    fecha: obtenerTexto(valor, "fecha"),
    empleados: valor.empleados.map(crearPersonaAsistencia),
    excluidos: valor.excluidos.map(crearPersonaAsistencia),
    totalElegibles: obtenerNumero(valor, "totalElegibles"),
    totalAsistencias: obtenerNumero(valor, "totalAsistencias"),
    totalInasistencias: obtenerNumero(valor, "totalInasistencias"),
    totalExcluidos: obtenerNumero(valor, "totalExcluidos"),
    registradoPor: obtenerTexto(valor, "registradoPor"),
    cerrado: valor.cerrado === true,
  };
}

function crearEstadoAsistencia(valor: unknown): EstadoAsistenciaDiaria {
  if (
    !esObjeto(valor) ||
    !Array.isArray(valor.empleados) ||
    !Array.isArray(valor.excluidos) ||
    (valor.registro !== null && !esObjeto(valor.registro))
  ) {
    throw new Error("La API devolvió el estado diario con formato inválido.");
  }
  return {
    fecha: obtenerTexto(valor, "fecha"),
    empleados: valor.empleados.map(crearPersonaAsistencia),
    excluidos: valor.excluidos.map(crearPersonaAsistencia),
    registro:
      valor.registro === null
        ? null
        : crearAsistenciaDiaria(valor.registro),
    cerrado: valor.cerrado === true,
  };
}

export class CAdministracionEmpleados {
  constructor(
    private readonly vista: VAdministracionEmpleados,
    private readonly controladorReporte: IReporteEmpleadosController,
  ) {}

  public iniciar(): void {
    this.vista.configurarFechasIniciales();
    this.vista.enlazarEventos({
      enviarFormularioEmpleado: (formulario) => {
        void this.procesarFormularioEmpleado(formulario).catch(
          (error: unknown) => this.mostrarError(error),
        );
      },
      registrarPermiso: (formulario) => {
        void this.procesarPermiso(formulario).catch((error: unknown) =>
          this.mostrarError(error),
        );
      },
      alternarAsistencia: (mostrar) => {
        if (mostrar) {
          void this.cargarAsistenciaActual().catch((error: unknown) =>
            this.mostrarErrorAsistencia(error),
          );
        }
      },
      cambiarFechaAsistencia: (fecha) => {
        void this.cargarAsistencia(fecha).catch((error: unknown) =>
          this.mostrarErrorAsistencia(error),
        );
      },
      guardarAsistencia: (formulario) => {
        void this.procesarAsistencia(formulario).catch((error: unknown) =>
          this.mostrarErrorAsistencia(error),
        );
      },
      marcarTodosPresentes: (presente) =>
        this.vista.marcarTodosPresentes(presente),
      consultarReporte: (formulario) => {
        void this.procesarReporte(formulario).catch((error: unknown) =>
          this.mostrarErrorReporte(error),
        );
      },
    });

    void this.cargarEmpleados().catch((error: unknown) =>
      this.mostrarError(error),
    );
    const rango = this.vista.obtenerRangoReporte();
    void this.cargarReporte(rango.desde, rango.hasta).catch((error: unknown) =>
      this.mostrarErrorReporte(error),
    );
  }

  private async cargarEmpleados(): Promise<void> {
    const registros = await obtenerEmpleadosAdministracion();
    this.vista.renderizarEmpleados(registros.map(crearEmpleadoAdministracion));
  }

  private async cargarAsistenciaActual(): Promise<void> {
    await this.cargarAsistencia(this.vista.obtenerFechaAsistencia());
  }

  private async cargarAsistencia(fecha: string): Promise<void> {
    if (fecha.length === 0) throw new Error("Selecciona la fecha de asistencia.");
    const estado = crearEstadoAsistencia(await obtenerEstadoAsistencia(fecha));
    this.vista.renderizarAsistencia(estado);
  }

  private async procesarAsistencia(
    formulario: HTMLFormElement,
  ): Promise<void> {
    const fecha = this.vista.obtenerFechaAsistencia();
    if (fecha.length === 0) throw new Error("Selecciona la fecha de asistencia.");
    const presentes = new FormData(formulario)
      .getAll("presentes")
      .filter((valor): valor is string => typeof valor === "string");
    await guardarAsistencia(fecha, presentes);
    await this.cargarAsistencia(fecha);
    this.vista.mostrarEstadoAsistencia(
      "Asistencia guardada. Puedes cambiar la selección y actualizar el registro de este día.",
      false,
    );
    const rango = this.vista.obtenerRangoReporte();
    await this.cargarReporte(rango.desde, rango.hasta);
    try {
      await this.controladorReporte.refrescarEstadisticas();
    } catch (error: unknown) {
      const mensaje = error instanceof Error ? error.message : String(error);
      console.error(`La asistencia se guardó, pero falló la actualización: ${mensaje}`);
      this.vista.mostrarEstadoAsistencia(
        `Asistencia guardada, pero no se pudieron actualizar los conteos del reporte: ${mensaje}`,
        true,
      );
    }
  }

  private async procesarReporte(
    formulario: HTMLFormElement,
  ): Promise<void> {
    const datos = new FormData(formulario);
    const desde = datos.get("desde");
    const hasta = datos.get("hasta");
    if (
      typeof desde !== "string" ||
      typeof hasta !== "string" ||
      desde.length === 0 ||
      hasta.length === 0 ||
      hasta < desde
    ) {
      throw new Error("Selecciona un rango de fechas válido.");
    }
    await this.cargarReporte(desde, hasta);
  }

  private async cargarReporte(desde: string, hasta: string): Promise<void> {
    const respuesta = await obtenerReporteAsistencias(desde, hasta);
    this.vista.renderizarReporte(respuesta.map(crearAsistenciaDiaria));
  }

  private async procesarFormularioEmpleado(
    formulario: HTMLFormElement,
  ): Promise<void> {
    const empleadoId = formulario.dataset.empleadoId;
    const accion = formulario.dataset.accion;
    if (!empleadoId) throw new Error("No se identificó el empleado.");
    const datos = new FormData(formulario);

    if (accion === "vacaciones") {
      const desde = datos.get("desde");
      const hasta = datos.get("hasta");
      if (
        typeof desde !== "string" ||
        typeof hasta !== "string" ||
        desde.length === 0 ||
        hasta.length === 0 ||
        hasta < desde
      ) {
        throw new Error("Indique un período de vacaciones válido.");
      }
      await actualizarVacacionesEmpleado(empleadoId, { desde, hasta });
      await this.cargarEmpleados();
      this.vista.mostrarEstado(
        "Período de vacaciones guardado; el estatus se actualizará durante esas fechas.",
        false,
      );
      if (this.vista.estaVisibleAsistencia()) {
        await this.cargarAsistenciaActual();
      }
      return;
    }

    throw new Error("No se reconoce la acción de administración.");
  }

  private async procesarPermiso(formulario: HTMLFormElement): Promise<void> {
    const datos = new FormData(formulario);
    const empleadoId = datos.get("empleadoId");
    const fecha = datos.get("fecha");
    const observacion = datos.get("observacion");
    if (
      typeof empleadoId !== "string" ||
      empleadoId.length === 0 ||
      typeof fecha !== "string" ||
      fecha.length === 0 ||
      typeof observacion !== "string" ||
      observacion.trim().length === 0
    ) {
      throw new Error("Selecciona un empleado e indica la fecha y observación.");
    }

    await registrarPermisoEmpleado(empleadoId, {
      fecha,
      observacion: observacion.trim(),
    });
    this.vista.cerrarModalPermiso();
    try {
      await this.cargarEmpleados();
      if (
        this.vista.estaVisibleAsistencia() &&
        this.vista.obtenerFechaAsistencia() === fecha
      ) {
        await this.cargarAsistencia(fecha);
      }
      await this.controladorReporte.refrescarEstadisticas();
    } catch (error: unknown) {
      const mensaje = error instanceof Error ? error.message : String(error);
      console.error(`El permiso se guardó, pero falló la actualización: ${mensaje}`);
      this.vista.mostrarEstado(
        `Permiso registrado, pero no se pudo actualizar la vista: ${mensaje}`,
        true,
      );
      return;
    }
    this.vista.mostrarEstado("Permiso registrado correctamente.", false);
  }

  private mostrarError(error: unknown): void {
    const mensaje = error instanceof Error ? error.message : String(error);
    console.error(`No se pudo administrar el empleado: ${mensaje}`);
    this.vista.mostrarEstado(`No se pudo guardar: ${mensaje}`, true);
  }

  private mostrarErrorAsistencia(error: unknown): void {
    const mensaje = error instanceof Error ? error.message : String(error);
    console.error(`No se pudo procesar la asistencia: ${mensaje}`);
    this.vista.mostrarEstadoAsistencia(`No se pudo cargar: ${mensaje}`, true);
  }

  private mostrarErrorReporte(error: unknown): void {
    const mensaje = error instanceof Error ? error.message : String(error);
    console.error(`No se pudo cargar el reporte de asistencia: ${mensaje}`);
    this.vista.mostrarEstadoReporte(`No se pudo cargar: ${mensaje}`, true);
  }
}
