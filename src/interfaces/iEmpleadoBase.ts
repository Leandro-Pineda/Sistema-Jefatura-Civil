import type { EmpleadoBase } from "../models/empleados/mEmpleadoBase.js";
import type {
  CargoEmpleado,
  DatosEmpleadoBase,
} from "../models/empleados/tiposEmpleados.js";

export interface IEmpleadoBaseView {
  obtenerCargoSeleccionado(): CargoEmpleado | "";
  obtenerDatosEmpleadoBase(): DatosEmpleadoBase;
  obtenerDetalleCargo(): string;
  renderizarCamposHijos(cantidad: number): void;
  alternarCampoCargo(cargo: CargoEmpleado | ""): void;
  alternarCamposHijos(tieneHijos: boolean): void;
  limpiarFormulario(): void;
  mostrarFormulario(): void;
  ocultarFormulario(): void;
  enlazarEventoGuardar(handler: (event: SubmitEvent) => void): void;
  enlazarEventoCancelar(handler: () => void): void;
  enlazarEventoAgregar(handler: () => void): void;
  enlazarCambioCargo(handler: (cargo: CargoEmpleado | "") => void): void;
  enlazarCambioHijos(handler: (tieneHijos: boolean) => void): void;
  enlazarCambioCantidadHijos(handler: (cantidad: number) => void): void;
}

export interface IEmpleadoBaseController {
  iniciarControlador(): void;
  guardarEmpleado(empleado: EmpleadoBase): Promise<void>;
}
