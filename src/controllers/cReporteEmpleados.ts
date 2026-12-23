import type { IReporteEmpleadosController } from "../interfaces/iReporteEmpleados.js";
import type { IReporteEmpleadosView } from "../interfaces/iReporteEmpleados.js";
import { ReporteEmpleados } from "../models/empleados/mReporteEmpleados.js";
import type { EmpleadoBase } from "../models/empleados/mEmpleadoBase.js";
import { Administrativo } from "../models/empleados/mAdministrativo.js";
import { AtencionCiudadano } from "../models/empleados/mAtencionCiudadano.js";
import { EmpleadoGeneral } from "../models/empleados/mEmpleadoGeneral.js";
import { JefaCivil } from "../models/empleados/mJefaCivil.js";
import { Limpieza } from "../models/empleados/mLimpieza.js";
import { Mensajero } from "../models/empleados/mMensajero.js";
import { Redes } from "../models/empleados/mRedes.js";
import { ReparacionInfraestructura } from "../models/empleados/mReparacionInfraestructura.js";
import { Vigilante } from "../models/empleados/mVigilante.js";
import {
  CARGOS_DISPONIBLES,
  GENEROS_BASE,
  type CargoEmpleado,
  type DatosEmpleadoBase,
  type EstadisticaEmpleado,
  type GeneroEmpleado,
  type HijoEmpleado,
} from "../models/empleados/tiposEmpleados.js";
import {
  guardarRegistro,
  obtenerEstadisticasEmpleados,
  obtenerRegistros,
} from "../services/api.js";

function esObjeto(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function obtenerTexto(
  registro: Record<string, unknown>,
  campo: string,
): string {
  const valor = registro[campo];
  if (typeof valor !== "string") {
    throw new Error(`El registro de empleado no contiene "${campo}" válido.`);
  }
  return valor;
}

function obtenerFechaRegistro(registro: Record<string, unknown>): string {
  const fecha = registro.createdAt;
  const valor = fecha instanceof Date ? fecha.toISOString() : fecha;
  if (typeof valor !== "string" || Number.isNaN(Date.parse(valor))) {
    throw new Error("El registro de empleado no contiene una fecha de creación válida.");
  }
  return valor.slice(0, 10);
}

function obtenerNumero(
  registro: Record<string, unknown>,
  campo: string,
): number {
  const valor = registro[campo];
  if (typeof valor !== "number" || !Number.isFinite(valor)) {
    throw new Error(`El registro de empleado no contiene "${campo}" válido.`);
  }
  return valor;
}

function obtenerGenero(valor: unknown): GeneroEmpleado {
  const genero = GENEROS_BASE.find((opcion) => opcion === valor);
  if (genero === undefined) {
    throw new Error("La API devolvió un género de empleado inválido.");
  }
  return genero;
}

function obtenerHijos(valor: unknown): HijoEmpleado[] {
  if (!Array.isArray(valor)) {
    throw new Error("La API devolvió una lista de hijos inválida.");
  }

  return valor.map((hijo) => {
    if (!esObjeto(hijo) || typeof hijo.nombre !== "string") {
      throw new Error("La API devolvió datos de un hijo con formato inválido.");
    }
    if (typeof hijo.edad !== "number" || !Number.isFinite(hijo.edad)) {
      throw new Error("La API devolvió una edad de hijo inválida.");
    }
    return {
      nombre: hijo.nombre,
      edad: hijo.edad,
      genero: obtenerGenero(hijo.genero),
    };
  });
}

function crearEmpleado(registro: unknown): EmpleadoBase {
  if (!esObjeto(registro)) {
    throw new Error("La API devolvió un empleado con formato inválido.");
  }

  const cargo = CARGOS_DISPONIBLES.find(
    (opcion) => opcion === registro.cargo,
  );
  if (cargo === undefined) {
    throw new Error("La API devolvió un cargo de empleado desconocido.");
  }

  const datos: DatosEmpleadoBase = {
    cedula: obtenerTexto(registro, "cedula"),
    nombreCompleto: obtenerTexto(registro, "nombreCompleto"),
    edad: obtenerNumero(registro, "edad"),
    genero: obtenerGenero(registro.genero),
    telefono: obtenerTexto(registro, "telefono"),
    direccion: obtenerTexto(registro, "direccion"),
    condicionLaboral: obtenerTexto(registro, "condicionLaboral"),
    estatus: obtenerTexto(registro, "estatus"),
    tallaCamisa: obtenerTexto(registro, "tallaCamisa"),
    tallaPantalon: obtenerTexto(registro, "tallaPantalon"),
    tallaCalzado: obtenerTexto(registro, "tallaCalzado"),
    tieneHijos: typeof registro.tieneHijos === "boolean"
      ? registro.tieneHijos
      : false,
    hijos: obtenerHijos(registro.hijos ?? []),
    fechaRegistro: obtenerFechaRegistro(registro),
  };
  const detalle = obtenerDetalleCargo(registro, cargo);

  switch (cargo) {
    case "Jefa Civil":
      return new JefaCivil(datos, detalle);
    case "Administrativo":
      return new Administrativo(datos, detalle);
    case "Atención al Ciudadano":
      return new AtencionCiudadano(datos, detalle);
    case "Redes":
      return new Redes(datos, detalle);
    case "Limpieza":
      return new Limpieza(datos, detalle);
    case "Mensajero":
      return new Mensajero(datos, detalle);
    case "Reparación de Infraestructura":
      return new ReparacionInfraestructura(datos, detalle);
    case "Vigilante":
      return new Vigilante(datos, detalle);
    case "Empleado Base":
      return new EmpleadoGeneral(datos, detalle);
  }
}

function obtenerDetalleCargo(
  registro: Record<string, unknown>,
  cargo: CargoEmpleado,
): string {
  const campoPorCargo: Record<CargoEmpleado, string> = {
    "Jefa Civil": "resolucionNombramiento",
    Administrativo: "areaAsignada",
    "Atención al Ciudadano": "taquilla",
    Redes: "especialidadDigital",
    Limpieza: "zonaLimpieza",
    Mensajero: "rutaAsignada",
    "Reparación de Infraestructura": "oficioTecnico",
    Vigilante: "turnoGuardia",
    "Empleado Base": "tareaAsignada",
  };
  return obtenerTexto(registro, campoPorCargo[cargo]);
}

function serializarEmpleado(empleado: EmpleadoBase): Record<string, unknown> {
  const datos: Record<string, unknown> = {
    cargo: empleado.obtenerCargo(),
    cedula: empleado.getCedula(),
    nombreCompleto: empleado.getNombreCompleto(),
    edad: empleado.getEdad(),
    genero: empleado.getGenero(),
    telefono: empleado.getTelefono(),
    direccion: empleado.getDireccion(),
    condicionLaboral: empleado.getCondicionLaboral(),
    estatus: empleado.getEstatus(),
    tallaCamisa: empleado.getTallaCamisa(),
    tallaPantalon: empleado.getTallaPantalon(),
    tallaCalzado: empleado.getTallaCalzado(),
    tieneHijos: empleado.getTieneHijos(),
    hijos: empleado.getHijos(),
  };

  if (empleado instanceof JefaCivil) {
    datos.resolucionNombramiento = empleado.getResolucionNombramiento();
  } else if (empleado instanceof Administrativo) {
    datos.areaAsignada = empleado.getAreaAsignada();
  } else if (empleado instanceof AtencionCiudadano) {
    datos.taquilla = empleado.getTaquilla();
  } else if (empleado instanceof Redes) {
    datos.especialidadDigital = empleado.getEspecialidadDigital();
  } else if (empleado instanceof Limpieza) {
    datos.zonaLimpieza = empleado.getZonaLimpieza();
  } else if (empleado instanceof Mensajero) {
    datos.rutaAsignada = empleado.getRutaAsignada();
  } else if (empleado instanceof ReparacionInfraestructura) {
    datos.oficioTecnico = empleado.getOficioTecnico();
  } else if (empleado instanceof Vigilante) {
    datos.turnoGuardia = empleado.getTurnoGuardia();
  } else if (empleado instanceof EmpleadoGeneral) {
    datos.tareaAsignada = empleado.getTareaAsignada();
  } else {
    throw new Error("No se puede guardar una clase de empleado desconocida.");
  }

  return datos;
}

export class CReporteEmpleados implements IReporteEmpleadosController {
  private cargaInicial: Promise<void> | null = null;
  private estadisticasPorCedula = new Map<string, EstadisticaEmpleado>();

  constructor(
    private readonly modelo: ReporteEmpleados,
    private readonly vista: IReporteEmpleadosView,
  ) {}

  public async agregarEmpleado(empleado: EmpleadoBase): Promise<void> {
    await this.cargarRegistros();
    await guardarRegistro("empleados", serializarEmpleado(empleado));
    this.modelo.agregarEmpleado(empleado);
    this.actualizarVista();
  }

  public cargarRegistros(): Promise<void> {
    if (this.cargaInicial === null) {
      this.cargaInicial = this.cargarRegistrosDesdeApi().catch(
        (error: unknown) => {
          this.cargaInicial = null;
          throw error;
        },
      );
    }
    return this.cargaInicial;
  }

  private async cargarRegistrosDesdeApi(): Promise<void> {
    const [registros, estadisticas] = await Promise.all([
      obtenerRegistros("empleados"),
      obtenerEstadisticasEmpleados(),
    ]);
    const empleados = registros.map(crearEmpleado);
    for (const empleado of empleados) {
      this.modelo.agregarEmpleado(empleado);
    }
    this.estadisticasPorCedula = new Map(
      estadisticas.map((estadistica) => [estadistica.cedula, estadistica]),
    );
    this.actualizarVista();
  }

  public async refrescarEstadisticas(): Promise<void> {
    const estadisticas = await obtenerEstadisticasEmpleados();
    this.estadisticasPorCedula = new Map(
      estadisticas.map((estadistica) => [estadistica.cedula, estadistica]),
    );
    this.actualizarVista();
  }

  public actualizarVista(): void {
    const resumen = this.modelo.generarReporte();
    this.vista.renderizarTarjetas(resumen);
    this.vista.renderizarResumen(resumen);
    this.vista.renderizarFilas(
      this.modelo.obtenerEmpleados(),
      this.estadisticasPorCedula,
    );
  }
}
