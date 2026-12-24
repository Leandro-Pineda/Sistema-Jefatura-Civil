import { BienBase } from "./mBienBase.js";
import type { DatosEquipoTecnologico } from "./tiposBienes.js";

export class EquipoTecnologico extends BienBase {
  private readonly tipoEquipo: string;
  private readonly marca: string;
  private readonly modelo: string;
  private readonly numeroSerie: string;

  constructor(datos: DatosEquipoTecnologico) {
    super(
      datos.registroId ?? null,
      datos.codigo,
      datos.descripcion,
      datos.ubicacion,
      datos.estadoFisico,
      datos.funcionarioAsignado,
      datos.fechaRegistro ?? new Date().toISOString().slice(0, 10),
    );
    this.tipoEquipo = datos.tipoEquipo;
    this.marca = datos.marca;
    this.modelo = datos.modelo;
    this.numeroSerie = datos.numeroSerie;
  }

  public getTipoEquipo(): string {
    return this.tipoEquipo;
  }

  public getMarca(): string {
    return this.marca;
  }

  public getModelo(): string {
    return this.modelo;
  }

  public getNumeroSerie(): string {
    return this.numeroSerie;
  }

  public getCategoria(): "tecnologico" {
    return "tecnologico";
  }

  public getDetalleEspecifico(): string {
    return `${this.tipoEquipo} · ${this.marca} ${this.modelo} · Serie: ${this.numeroSerie}`;
  }
}
