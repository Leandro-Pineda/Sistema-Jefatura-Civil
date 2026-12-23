import { EmpleadoBase } from "./mEmpleadoBase.js";
import type { DatosEmpleadoBase } from "./tiposEmpleados.js";

export class EmpleadoGeneral extends EmpleadoBase {
  private tareaAsignada: string;

  constructor(datos: DatosEmpleadoBase, tareaAsignada: string) {
    super(datos);
    this.tareaAsignada = tareaAsignada;
  }

  public getTareaAsignada(): string {
    return this.tareaAsignada;
  }

  public setTareaAsignada(tareaAsignada: string): void {
    this.tareaAsignada = tareaAsignada;
  }

  public obtenerCargo(): string {
    return "Empleado Base";
  }
}
