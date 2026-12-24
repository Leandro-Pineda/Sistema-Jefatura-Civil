import type { IReporteBienesController } from "../interfaces/iReporteBienes.js";
import type { IReporteBienesView } from "../interfaces/iReporteBienes.js";
import type { BienBase } from "../models/control-bienes/mBienBase.js";
import { EquipoTecnologico } from "../models/control-bienes/mEquipoTecnologico.js";
import { Mobiliario } from "../models/control-bienes/mMobiliario.js";
import { ReporteBienes } from "../models/control-bienes/mReporteBienes.js";
import {
  ESTADOS_FISICOS_BIENES,
  type DatosBienBase,
  type DatosMonitoreoBien,
  type MonitoreoBien,
} from "../models/control-bienes/tiposBienes.js";
import {
  guardarRegistro,
  obtenerMonitoreosBienes,
  obtenerRegistros,
  registrarMonitoreoBien,
} from "../services/api.js";

function esObjeto(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function obtenerTexto(registro: Record<string, unknown>, campo: string): string {
  const valor = registro[campo];
  if (typeof valor !== "string") {
    throw new Error(`El registro de bien no contiene un campo "${campo}" válido.`);
  }
  return valor;
}

function obtenerFechaRegistro(registro: Record<string, unknown>): string {
  const fecha = registro.createdAt;
  const valor = fecha instanceof Date ? fecha.toISOString() : fecha;
  if (typeof valor !== "string" || Number.isNaN(Date.parse(valor))) {
    throw new Error("El registro de bien no contiene una fecha de creación válida.");
  }
  return valor.slice(0, 10);
}

function obtenerIdentificador(registro: Record<string, unknown>): string {
  const identificador = registro._id;
  if (typeof identificador !== "string") {
    throw new Error("El registro no contiene un identificador válido.");
  }
  return identificador;
}

function crearMonitoreo(registro: unknown): MonitoreoBien {
  if (!esObjeto(registro)) {
    throw new Error("La API devolvió un monitoreo con formato inválido.");
  }
  const estadoSeleccionado = obtenerTexto(registro, "estadoFisico");
  const estadoFisico = ESTADOS_FISICOS_BIENES.find(
    (estado) => estado === estadoSeleccionado,
  );
  if (estadoFisico === undefined) {
    throw new Error("La API devolvió un estado físico de monitoreo inválido.");
  }
  const fecha = obtenerTexto(registro, "fecha");
  if (Number.isNaN(Date.parse(fecha))) {
    throw new Error("La API devolvió una fecha de monitoreo inválida.");
  }
  return {
    id: obtenerIdentificador(registro),
    bienId: obtenerTexto(registro, "bienId"),
    codigo: obtenerTexto(registro, "codigo"),
    descripcion: obtenerTexto(registro, "descripcion"),
    categoria: obtenerTexto(registro, "categoria"),
    ubicacion: obtenerTexto(registro, "ubicacion"),
    estadoFisico,
    funcionarioAsignado: obtenerTexto(registro, "funcionarioAsignado"),
    observacion: obtenerTexto(registro, "observacion"),
    fecha: fecha.slice(0, 10),
    revisadoPor: obtenerTexto(registro, "revisadoPor"),
  };
}

function crearBien(registro: unknown): BienBase {
  if (!esObjeto(registro)) {
    throw new Error("La API devolvió un bien con formato inválido.");
  }

  const estadoSeleccionado = obtenerTexto(registro, "estadoFisico");
  const estadoFisico = ESTADOS_FISICOS_BIENES.find(
    (estado) => estado === estadoSeleccionado,
  );
  if (estadoFisico === undefined) {
    throw new Error("La API devolvió un estado físico de bien inválido.");
  }

  const datosBase: DatosBienBase = {
    registroId: obtenerIdentificador(registro),
    codigo: obtenerTexto(registro, "codigo"),
    descripcion: obtenerTexto(registro, "descripcion"),
    ubicacion: obtenerTexto(registro, "ubicacion"),
    estadoFisico,
    funcionarioAsignado: obtenerTexto(registro, "funcionarioAsignado"),
    fechaRegistro: obtenerFechaRegistro(registro),
  };

  if (registro.tipoBien === "mobiliario") {
    return new Mobiliario({
      ...datosBase,
      tipoMobiliario: obtenerTexto(registro, "tipoMobiliario"),
      material: obtenerTexto(registro, "material"),
    });
  }

  if (registro.tipoBien === "tecnologico") {
    return new EquipoTecnologico({
      ...datosBase,
      tipoEquipo: obtenerTexto(registro, "tipoEquipo"),
      marca: obtenerTexto(registro, "marca"),
      modelo: obtenerTexto(registro, "modelo"),
      numeroSerie: obtenerTexto(registro, "numeroSerie"),
    });
  }

  throw new Error("La API devolvió un tipo de bien desconocido.");
}

function serializarBien(bien: BienBase): Record<string, unknown> {
  const datosBase = {
    codigo: bien.getCodigo(),
    descripcion: bien.getDescripcion(),
    ubicacion: bien.getUbicacion(),
    estadoFisico: bien.getEstadoFisico(),
    funcionarioAsignado: bien.getFuncionarioAsignado(),
  };

  if (bien instanceof Mobiliario) {
    return {
      ...datosBase,
      tipoBien: "mobiliario",
      tipoMobiliario: bien.getTipoMobiliario(),
      material: bien.getMaterial(),
    };
  }

  if (bien instanceof EquipoTecnologico) {
    return {
      ...datosBase,
      tipoBien: "tecnologico",
      tipoEquipo: bien.getTipoEquipo(),
      marca: bien.getMarca(),
      modelo: bien.getModelo(),
      numeroSerie: bien.getNumeroSerie(),
    };
  }

  throw new Error("No se puede guardar una clase de bien desconocida.");
}

export class CReporteBienes implements IReporteBienesController {
  private cargaInicial: Promise<void> | null = null;
  private monitoreos: MonitoreoBien[] = [];

  constructor(
    private readonly modelo: ReporteBienes,
    private readonly vista: IReporteBienesView,
  ) {}

  public async agregarBien(bien: BienBase): Promise<void> {
    await this.cargarRegistros();
    const respuesta = await guardarRegistro("bienes", serializarBien(bien));
    if (!esObjeto(respuesta) || typeof respuesta._id !== "string") {
      throw new Error("La API no devolvió el identificador del bien guardado.");
    }
    bien.establecerRegistroId(respuesta._id);
    this.modelo.agregarBien(bien);
    this.actualizarVista();
  }

  public async cargarMonitoreos(): Promise<void> {
    await this.cargarRegistros();
    const registros = await obtenerMonitoreosBienes();
    this.monitoreos = registros.map(crearMonitoreo);
    this.vista.renderizarMonitoreos(this.monitoreos);
    this.vista.cargarBienesParaMonitoreo(
      this.modelo.obtenerBienes(),
      this.monitoreos,
    );
    this.actualizarVista();
  }

  public async registrarMonitoreo(datos: DatosMonitoreoBien): Promise<void> {
    const bien = this.modelo
      .obtenerBienes()
      .find((registro) => registro.getRegistroId() === datos.bienId);
    if (bien === undefined) {
      throw new Error("Seleccione un bien válido para monitorear.");
    }
    const respuesta = await registrarMonitoreoBien(datos.bienId, {
      ubicacion: datos.ubicacion,
      estadoFisico: datos.estadoFisico,
      funcionarioAsignado: datos.funcionarioAsignado,
      observacion: datos.observacion,
    });
    const monitoreo = crearMonitoreo(respuesta);
    this.monitoreos = [
      monitoreo,
      ...this.monitoreos.filter((anterior) => anterior.id !== monitoreo.id),
    ];
    this.vista.renderizarMonitoreos(this.monitoreos);
    this.vista.cargarBienesParaMonitoreo(
      this.modelo.obtenerBienes(),
      this.monitoreos,
    );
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
    const registros = await obtenerRegistros("bienes");
    const bienes = registros.map(crearBien);
    for (const bien of bienes) {
      this.modelo.agregarBien(bien);
    }
    this.actualizarVista();
  }

  public actualizarVista(): void {
    const resumen = this.modelo.generarResumen();
    this.vista.renderizarContadores(resumen);
    this.vista.renderizarResumenPorTipo(resumen);
    this.vista.renderizarFilas(this.modelo.obtenerBienes(), this.monitoreos);
    this.vista.cargarBienesParaMonitoreo(
      this.modelo.obtenerBienes(),
      this.monitoreos,
    );
  }
}
