import type {
  IReporteAtencionPublicaController,
  IReporteAtencionPublicaView,
} from "../interfaces/iReporteAtencionPublica.js";
import { ActividadInstitucional } from "../models/atencion-ciudadano/mActividadInstitucional.js";
import { RegistroGestion } from "../models/atencion-ciudadano/mAtencionBase.js";
import { AtencionCiudadano } from "../models/atencion-ciudadano/mAtencionPublica.js";
import { ProcesadorReporte } from "../models/atencion-ciudadano/mReporteAtencionPublica.js";
import { guardarRegistro, obtenerRegistros } from "../services/api.js";

function esObjeto(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function obtenerTexto(
  registro: Record<string, unknown>,
  campo: string,
): string {
  const valor = registro[campo];
  if (typeof valor !== "string") {
    throw new Error(`El registro de atención no contiene "${campo}" válido.`);
  }
  return valor;
}

function crearRegistro(registro: unknown): RegistroGestion {
  if (!esObjeto(registro)) {
    throw new Error("La API devolvió una atención con formato inválido.");
  }

  const id =
    typeof registro.id === "string"
      ? registro.id
      : obtenerTexto(registro, "_id");
  const fecha = obtenerTexto(registro, "fecha");
  const sector = obtenerTexto(registro, "sector");
  const descripcion = obtenerTexto(registro, "descripcion");

  if (registro.tipoRegistro === "ciudadano") {
    return new AtencionCiudadano(
      id,
      fecha,
      sector,
      descripcion,
      obtenerTexto(registro, "cedula"),
      obtenerTexto(registro, "nombre"),
      obtenerTexto(registro, "telefono"),
      obtenerTexto(registro, "tipoTramite"),
    );
  }

  if (registro.tipoRegistro === "institucion") {
    const cantidadAsistentes = registro.cantidadAsistentes;
    if (
      typeof cantidadAsistentes !== "number" ||
      !Number.isFinite(cantidadAsistentes)
    ) {
      throw new Error("La API devolvió una cantidad de asistentes inválida.");
    }

    return new ActividadInstitucional(
      id,
      fecha,
      sector,
      descripcion,
      obtenerTexto(registro, "institucion"),
      obtenerTexto(registro, "tipoActividad"),
      cantidadAsistentes,
    );
  }

  throw new Error("La API devolvió un tipo de atención desconocido.");
}

function serializarRegistro(
  registro: RegistroGestion,
): Record<string, unknown> {
  const datosBase = {
    id: registro.getId(),
    fecha: registro.getFecha(),
    sector: registro.getSector(),
    descripcion: registro.getDescripcion(),
  };

  if (registro instanceof AtencionCiudadano) {
    return {
      ...datosBase,
      tipoRegistro: "ciudadano",
      cedula: registro.getCedula(),
      nombre: registro.getNombre(),
      telefono: registro.getTelefono(),
      tipoTramite: registro.getTipoTramite(),
    };
  }

  if (registro instanceof ActividadInstitucional) {
    return {
      ...datosBase,
      tipoRegistro: "institucion",
      institucion: registro.getInstitucion(),
      tipoActividad: registro.getTipoActividad(),
      cantidadAsistentes: registro.getCantidadAsistentes(),
    };
  }

  throw new Error("No se puede guardar una clase de atención desconocida.");
}

export class CReporteAtencionPublica
  implements IReporteAtencionPublicaController
{
  private cargaInicial: Promise<void> | null = null;

  constructor(
    private readonly modelo: ProcesadorReporte,
    private readonly vista: IReporteAtencionPublicaView,
  ) {}

  public async agregarRegistro(registro: RegistroGestion): Promise<void> {
    await this.cargarRegistros();
    await guardarRegistro("atenciones", serializarRegistro(registro));
    this.modelo.agregarRegistro(registro);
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
    const registros = await obtenerRegistros("atenciones");
    const atenciones = registros.map(crearRegistro);
    for (const atencion of atenciones) {
      this.modelo.agregarRegistro(atencion);
    }
    this.actualizarVista();
  }

  public actualizarVista(): void {
    this.vista.renderizarFilas(this.modelo.obtenerRegistros());
    this.vista.renderizarContadores({
      atencionesCiudadanos: this.modelo.contarAtencionesCiudadanos(),
      actividadesInstitucionales:
        this.modelo.contarActividadesInstitucionales(),
      personasAtendidas: this.modelo.acumularPersonasAtendidas(),
    });
    this.vista.renderizarResumenTipos(this.modelo.contarPorTipo());
  }
}