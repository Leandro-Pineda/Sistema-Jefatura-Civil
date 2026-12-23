import { EmpleadoBase } from "./mEmpleadoBase.js";
import type { DatosEmpleadoBase } from "./tiposEmpleados.js";

export class JefaCivil extends EmpleadoBase {
  private resolucionNombramiento: string;

  constructor(datos: DatosEmpleadoBase, resolucionNombramiento: string) {
    super(datos);
    this.resolucionNombramiento = resolucionNombramiento;
  }

  public getResolucionNombramiento(): string {
    return this.resolucionNombramiento;
  }

  public setResolucionNombramiento(resolucionNombramiento: string): void {
    this.resolucionNombramiento = resolucionNombramiento;
  }

  public obtenerCargo(): string {
    return "Jefa Civil";
  }
}
