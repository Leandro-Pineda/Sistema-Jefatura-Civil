import { EmpleadoBase } from "./mEmpleadoBase.js";
import type { ResumenEmpleados } from "./tiposEmpleados.js";

export class ReporteEmpleados {
  private empleados: EmpleadoBase[] = [];

  public agregarEmpleado(empleado: EmpleadoBase): void {
    this.empleados.push(empleado);
  }

  public obtenerEmpleados(): EmpleadoBase[] {
    return [...this.empleados];
  }

  public contarTotalEmpleados(): number {
    return this.empleados.length;
  }

  public contarPorCargo(): Record<string, number> {
    const conteo = new Map<string, number>();

    for (const empleado of this.empleados) {
      this.incrementarConteo(conteo, empleado.obtenerCargo());
    }

    return Object.fromEntries(conteo);
  }

  public contarPorCondicionLaboral(): Record<string, number> {
    const conteo = new Map<string, number>();

    for (const empleado of this.empleados) {
      this.incrementarConteo(conteo, empleado.getCondicionLaboral());
    }

    return Object.fromEntries(conteo);
  }

  public contarPorGenero(): Record<string, number> {
    const conteo = new Map<string, number>();

    for (const empleado of this.empleados) {
      this.incrementarConteo(conteo, empleado.getGenero());
    }

    return Object.fromEntries(conteo);
  }

  public contarPorGeneroHijos(): Record<string, number> {
    const conteo = new Map<string, number>();

    for (const empleado of this.empleados) {
      for (const hijo of empleado.getHijos()) {
        this.incrementarConteo(conteo, hijo.genero);
      }
    }

    return Object.fromEntries(conteo);
  }

  public contarEmpleadosConHijos(): number {
    return this.empleados.filter((empleado) => empleado.getTieneHijos()).length;
  }

  public acumularTotalHijos(): number {
    return this.empleados.reduce(
      (total, empleado) => total + empleado.getHijos().length,
      0,
    );
  }

  public resumenTallasCamisa(): Record<string, number> {
    return this.contarTallas((empleado) => empleado.getTallaCamisa());
  }

  public resumenTallasCalzado(): Record<string, number> {
    return this.contarTallas((empleado) => empleado.getTallaCalzado());
  }

  public generarReporte(): ResumenEmpleados {
    return {
      totalEmpleados: this.contarTotalEmpleados(),
      totalEmpleadosHijos: this.contarEmpleadosConHijos(),
      totalHijosPersonal: this.acumularTotalHijos(),
      porGenero: this.contarPorGenero(),
      porGeneroHijos: this.contarPorGeneroHijos(),
      porCargo: this.contarPorCargo(),
      porCondicionLaboral: this.contarPorCondicionLaboral(),
      tallasCamisa: this.resumenTallasCamisa(),
      tallasCalzado: this.resumenTallasCalzado(),
    };
  }

  private incrementarConteo(
    conteo: Map<string, number>,
    categoria: string,
  ): void {
    conteo.set(categoria, (conteo.get(categoria) ?? 0) + 1);
  }

  private contarTallas(
    obtenerTalla: (empleado: EmpleadoBase) => string,
  ): Record<string, number> {
    const conteo = new Map<string, number>();

    for (const empleado of this.empleados) {
      const talla = obtenerTalla(empleado).trim();
      if (talla.length > 0) {
        this.incrementarConteo(conteo, talla);
      }
    }

    return Object.fromEntries(conteo);
  }
}
