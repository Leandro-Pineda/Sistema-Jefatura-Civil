import { EmpleadoBase } from "./mEmpleadoBase.js";
import type { DatosEmpleadoBase } from "./tiposEmpleados.js";

export class Administrativo extends EmpleadoBase {
  private areaAsignada: string;

  constructor(datos: DatosEmpleadoBase, areaAsignada: string) {
    super(datos);
    this.areaAsignada = areaAsignada;
  }

  public getAreaAsignada(): string {
    return this.areaAsignada;
  }

  public setAreaAsignada(areaAsignada: string): void {
    this.areaAsignada = areaAsignada;
  }

  public obtenerCargo(): string {
    return "Administrativo";
  }
}
