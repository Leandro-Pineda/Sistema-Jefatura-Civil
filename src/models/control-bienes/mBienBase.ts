import type { EstadoFisico, TipoBien } from "./tiposBienes.js";

export abstract class BienBase {
  protected constructor(
    private readonly codigo: string,
    private readonly descripcion: string,
    private readonly ubicacion: string,
    private readonly estadoFisico: EstadoFisico,
    private readonly funcionarioAsignado: string,
    private readonly fechaRegistro: string,
  ) {}

  public getCodigo(): string {
    return this.codigo;
  }

  public getDescripcion(): string {
    return this.descripcion;
  }

  public getUbicacion(): string {
    return this.ubicacion;
  }

  public getEstadoFisico(): EstadoFisico {
    return this.estadoFisico;
  }

  public getFuncionarioAsignado(): string {
    return this.funcionarioAsignado;
  }

  public getFechaRegistro(): string {
    return this.fechaRegistro;
  }

  public abstract getCategoria(): TipoBien;

  public abstract getDetalleEspecifico(): string;
}
