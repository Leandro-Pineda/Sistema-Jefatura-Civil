import { EmpleadoBase } from "./mEmpleadoBase.js";
import type { DatosEmpleadoBase } from "./tiposEmpleados.js";

export class Limpieza extends EmpleadoBase {
  private zonaLimpieza: string;

  constructor(datos: DatosEmpleadoBase, zonaLimpieza: string) {
    super(datos);
    this.zonaLimpieza = zonaLimpieza;
  }

  public getZonaLimpieza(): string {
    return this.zonaLimpieza;
  }

  public setZonaLimpieza(zonaLimpieza: string): void {
    this.zonaLimpieza = zonaLimpieza;
  }

  public obtenerCargo(): string {
    return "Limpieza";
  }
}
