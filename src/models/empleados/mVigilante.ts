import { EmpleadoBase } from "./mEmpleadoBase.js";
import type { DatosEmpleadoBase } from "./tiposEmpleados.js";

export class Vigilante extends EmpleadoBase {
  private turnoGuardia: string;

  constructor(datos: DatosEmpleadoBase, turnoGuardia: string) {
    super(datos);
    this.turnoGuardia = turnoGuardia;
  }

  public getTurnoGuardia(): string {
    return this.turnoGuardia;
  }

  public setTurnoGuardia(turnoGuardia: string): void {
    this.turnoGuardia = turnoGuardia;
  }

  public obtenerCargo(): string {
    return "Vigilante";
  }
}
