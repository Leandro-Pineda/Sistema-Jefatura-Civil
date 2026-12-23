import type { EmpleadoBase } from "../models/empleados/mEmpleadoBase.js";
import type {
  EstadisticaEmpleado,
  ResumenEmpleados,
  TotalesEmpleados,
} from "../models/empleados/tiposEmpleados.js";

export interface IReporteEmpleadosView {
  renderizarTarjetas(totales: TotalesEmpleados): void;
  renderizarResumen(resumen: ResumenEmpleados): void;
  renderizarFilas(
    empleados: readonly EmpleadoBase[],
    estadisticas: ReadonlyMap<string, EstadisticaEmpleado>,
  ): void;
}

export interface IReporteEmpleadosController {
  agregarEmpleado(empleado: EmpleadoBase): Promise<void>;
  actualizarVista(): void;
  cargarRegistros(): Promise<void>;
  refrescarEstadisticas(): Promise<void>;
}
