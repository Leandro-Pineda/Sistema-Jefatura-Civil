import type {
  DatosEmpleadoBase,
  GeneroEmpleado,
  HijoEmpleado,
} from "./tiposEmpleados.js";

export abstract class EmpleadoBase {
  private cedula: string;
  private nombreCompleto: string;
  private edad: number;
  private genero: GeneroEmpleado;
  private telefono: string;
  private direccion: string;
  private condicionLaboral: string;
  private estatus: string;
  private tallaCamisa: string;
  private tallaPantalon: string;
  private tallaCalzado: string;
  private tieneHijos: boolean;
  private hijos: HijoEmpleado[];
  private readonly fechaRegistro: string;

  protected constructor(datos: DatosEmpleadoBase) {
    this.cedula = datos.cedula;
    this.nombreCompleto = datos.nombreCompleto;
    this.edad = datos.edad;
    this.genero = datos.genero;
    this.telefono = datos.telefono;
    this.direccion = datos.direccion;
    this.condicionLaboral = datos.condicionLaboral;
    this.estatus = datos.estatus;
    this.tallaCamisa = datos.tallaCamisa;
    this.tallaPantalon = datos.tallaPantalon;
    this.tallaCalzado = datos.tallaCalzado;
    this.tieneHijos = datos.tieneHijos;
    this.hijos = datos.hijos.map((hijo) => ({ ...hijo }));
    this.fechaRegistro =
      datos.fechaRegistro ?? new Date().toISOString().slice(0, 10);
  }

  public getCedula(): string {
    return this.cedula;
  }

  public setCedula(cedula: string): void {
    this.cedula = cedula;
  }

  public getNombreCompleto(): string {
    return this.nombreCompleto;
  }

  public setNombreCompleto(nombreCompleto: string): void {
    this.nombreCompleto = nombreCompleto;
  }

  public getEdad(): number {
    return this.edad;
  }

  public setEdad(edad: number): void {
    this.edad = edad;
  }

  public getGenero(): GeneroEmpleado {
    return this.genero;
  }

  public setGenero(genero: GeneroEmpleado): void {
    this.genero = genero;
  }

  public getTelefono(): string {
    return this.telefono;
  }

  public setTelefono(telefono: string): void {
    this.telefono = telefono;
  }

  public getDireccion(): string {
    return this.direccion;
  }

  public setDireccion(direccion: string): void {
    this.direccion = direccion;
  }

  public getCondicionLaboral(): string {
    return this.condicionLaboral;
  }

  public setCondicionLaboral(condicionLaboral: string): void {
    this.condicionLaboral = condicionLaboral;
  }

  public getEstatus(): string {
    return this.estatus;
  }

  public setEstatus(estatus: string): void {
    this.estatus = estatus;
  }

  public getTallaCamisa(): string {
    return this.tallaCamisa;
  }

  public setTallaCamisa(tallaCamisa: string): void {
    this.tallaCamisa = tallaCamisa;
  }

  public getTallaPantalon(): string {
    return this.tallaPantalon;
  }

  public setTallaPantalon(tallaPantalon: string): void {
    this.tallaPantalon = tallaPantalon;
  }

  public getTallaCalzado(): string {
    return this.tallaCalzado;
  }

  public setTallaCalzado(tallaCalzado: string): void {
    this.tallaCalzado = tallaCalzado;
  }

  public getTieneHijos(): boolean {
    return this.tieneHijos;
  }

  public setTieneHijos(tieneHijos: boolean): void {
    this.tieneHijos = tieneHijos;
    if (!tieneHijos) {
      this.hijos = [];
    }
  }

  public getCantidadHijos(): number {
    return this.hijos.length;
  }

  public getHijos(): HijoEmpleado[] {
    return this.hijos.map((hijo) => ({ ...hijo }));
  }

  public setHijos(hijos: HijoEmpleado[]): void {
    this.hijos = hijos.map((hijo) => ({ ...hijo }));
    this.tieneHijos = hijos.length > 0;
  }

  public getNombresHijos(): string {
    return this.hijos.map((hijo) => hijo.nombre).join(", ");
  }

  public getFechaRegistro(): string {
    return this.fechaRegistro;
  }

  public getEdadesHijos(): string {
    return this.hijos.map((hijo) => String(hijo.edad)).join(", ");
  }

  public getGenerosHijos(): string {
    return this.hijos.map((hijo) => hijo.genero).join(", ");
  }

  public abstract obtenerCargo(): string;
}
