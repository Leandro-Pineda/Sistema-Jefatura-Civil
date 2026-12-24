import { BienBase } from "./mBienBase.js";
import type { DatosMobiliario } from "./tiposBienes.js";

export class Mobiliario extends BienBase {
  private readonly tipoMobiliario: string;
  private readonly material: string;

  constructor(datos: DatosMobiliario) {
    super(
      datos.registroId ?? null,
      datos.codigo,
      datos.descripcion,
      datos.ubicacion,
      datos.estadoFisico,
      datos.funcionarioAsignado,
      datos.fechaRegistro ?? new Date().toISOString().slice(0, 10),
    );
    this.tipoMobiliario = datos.tipoMobiliario;
    this.material = datos.material;
  }

  public getTipoMobiliario(): string {
    return this.tipoMobiliario;
  }

  public getMaterial(): string {
    return this.material;
  }

  public getCategoria(): "mobiliario" {
    return "mobiliario";
  }

  public getDetalleEspecifico(): string {
    return `${this.tipoMobiliario} · ${this.material}`;
  }
}
