import { RegistroGestion } from "./mAtencionBase.js";

export class ActividadInstitucional extends RegistroGestion {
  private institucion: string;
  private tipoActividad: string;
  private cantidadAsistentes: number;

  constructor(
    id: string,
    fecha: string,
    sector: string,
    descripcion: string,
    institucion: string,
    tipoActividad: string,
    cantidadAsistentes: number,
  ) {
    super(id, fecha, sector, descripcion);
    this.institucion = institucion;
    this.tipoActividad = tipoActividad;
    this.cantidadAsistentes = cantidadAsistentes;
  }

  public getInstitucion(): string {
    return this.institucion;
  }

  public setInstitucion(institucion: string): void {
    this.institucion = institucion;
  }

  public getTipoActividad(): string {
    return this.tipoActividad;
  }

  public setTipoActividad(tipoActividad: string): void {
    this.tipoActividad = tipoActividad;
  }

  public getCantidadAsistentes(): number {
    return this.cantidadAsistentes;
  }

  public setCantidadAsistentes(cantidadAsistentes: number): void {
    this.cantidadAsistentes = cantidadAsistentes;
  }
}