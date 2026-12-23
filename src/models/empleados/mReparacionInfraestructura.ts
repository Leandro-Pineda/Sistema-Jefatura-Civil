import { EmpleadoBase } from "./mEmpleadoBase.js";
import type { DatosEmpleadoBase } from "./tiposEmpleados.js";

export class ReparacionInfraestructura extends EmpleadoBase {
  private oficioTecnico: string;

  constructor(datos: DatosEmpleadoBase, oficioTecnico: string) {
    super(datos);
    this.oficioTecnico = oficioTecnico;
  }

  public getOficioTecnico(): string {
    return this.oficioTecnico;
  }

  public setOficioTecnico(oficioTecnico: string): void {
    this.oficioTecnico = oficioTecnico;
  }

  public obtenerCargo(): string {
    return "Reparación de Infraestructura";
  }
}
