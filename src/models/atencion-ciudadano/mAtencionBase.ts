export abstract class RegistroGestion {
  protected id: string;
  protected fecha: string;
  protected sector: string;
  protected descripcion: string;

  constructor(
    id: string,
    fecha: string,
    sector: string,
    descripcion: string,
  ) {
    this.id = id;
    this.fecha = fecha;
    this.sector = sector;
    this.descripcion = descripcion;
  }

  public getId(): string {
    return this.id;
  }

  public setId(id: string): void {
    this.id = id;
  }

  public getFecha(): string {
    return this.fecha;
  }

  public setFecha(fecha: string): void {
    this.fecha = fecha;
  }

  public getSector(): string {
    return this.sector;
  }

  public setSector(sector: string): void {
    this.sector = sector;
  }

  public getDescripcion(): string {
    return this.descripcion;
  }

  public setDescripcion(descripcion: string): void {
    this.descripcion = descripcion;
  }
}