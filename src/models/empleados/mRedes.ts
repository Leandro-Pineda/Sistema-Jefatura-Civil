import { EmpleadoBase } from "./mEmpleadoBase.js";
import type { DatosEmpleadoBase } from "./tiposEmpleados.js";

export class Redes extends EmpleadoBase {
  private especialidadDigital: string;

  constructor(datos: DatosEmpleadoBase, especialidadDigital: string) {
    super(datos);
    this.especialidadDigital = especialidadDigital;
  }

  public getEspecialidadDigital(): string {
    return this.especialidadDigital;
  }

  public setEspecialidadDigital(especialidadDigital: string): void {
    this.especialidadDigital = especialidadDigital;
  }

  public obtenerCargo(): string {
    return "Redes";
  }
}
