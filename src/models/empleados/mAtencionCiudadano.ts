import { EmpleadoBase } from "./mEmpleadoBase.js";
import type { DatosEmpleadoBase } from "./tiposEmpleados.js";

export class AtencionCiudadano extends EmpleadoBase {
  private taquilla: string;

  constructor(datos: DatosEmpleadoBase, taquilla: string) {
    super(datos);
    this.taquilla = taquilla;
  }

  public getTaquilla(): string {
    return this.taquilla;
  }

  public setTaquilla(taquilla: string): void {
    this.taquilla = taquilla;
  }

  public obtenerCargo(): string {
    return "Atención al Ciudadano";
  }
}
