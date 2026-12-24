import type { EstadoFisico, TipoBien } from "./tiposBienes.js";

export abstract class BienBase {
  protected constructor(
    private registroId: string | null,
    private readonly codigo: string,
    private readonly descripcion: string,
    private readonly ubicacion: string,
    private readonly estadoFisico: EstadoFisico,
    private readonly funcionarioAsignado: string,
    private readonly fechaRegistro: string,
  ) {}

  public getRegistroId(): string | null {
    return this.registroId;
  }

  public establecerRegistroId(registroId: string): void {
    this.registroId = registroId;
  }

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
