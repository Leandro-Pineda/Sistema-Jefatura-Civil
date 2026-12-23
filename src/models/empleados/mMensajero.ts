import { EmpleadoBase } from "./mEmpleadoBase.js";
import type { DatosEmpleadoBase } from "./tiposEmpleados.js";

export class Mensajero extends EmpleadoBase {
  private rutaAsignada: string;

  constructor(datos: DatosEmpleadoBase, rutaAsignada: string) {
    super(datos);
    this.rutaAsignada = rutaAsignada;
  }

  public getRutaAsignada(): string {
    return this.rutaAsignada;
  }

  public setRutaAsignada(rutaAsignada: string): void {
    this.rutaAsignada = rutaAsignada;
  }

  public obtenerCargo(): string {
    return "Mensajero";
  }
}
