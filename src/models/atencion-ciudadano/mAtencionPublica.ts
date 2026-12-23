import { RegistroGestion } from "./mAtencionBase.js";

export class AtencionCiudadano extends RegistroGestion {
  private cedula: string;
  private nombre: string;
  private telefono: string;
  private tipoTramite: string;

  constructor(
    id: string,
    fecha: string,
    sector: string,
    descripcion: string,
    cedula: string,
    nombre: string,
    telefono: string,
    tipoTramite: string,
  ) {
    super(id, fecha, sector, descripcion);
    this.cedula = cedula;
    this.nombre = nombre;
    this.telefono = telefono;
    this.tipoTramite = tipoTramite;
  }

  public getCedula(): string {
    return this.cedula;
  }

  public setCedula(cedula: string): void {
    this.cedula = cedula;
  }

  public getNombre(): string {
    return this.nombre;
  }

  public setNombre(nombre: string): void {
    this.nombre = nombre;
  }

  public getTelefono(): string {
    return this.telefono;
  }

  public setTelefono(telefono: string): void {
    this.telefono = telefono;
  }

  public getTipoTramite(): string {
    return this.tipoTramite;
  }

  public setTipoTramite(tipoTramite: string): void {
    this.tipoTramite = tipoTramite;
  }
}