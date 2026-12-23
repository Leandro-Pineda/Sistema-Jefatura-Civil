import type {
  IEmpleadoBaseController,
  IEmpleadoBaseView,
} from "../interfaces/iEmpleadoBase.js";
import type { IReporteEmpleadosController } from "../interfaces/iReporteEmpleados.js";
import { Administrativo } from "../models/empleados/mAdministrativo.js";
import { AtencionCiudadano } from "../models/empleados/mAtencionCiudadano.js";
import { EmpleadoGeneral } from "../models/empleados/mEmpleadoGeneral.js";
import { EmpleadoBase } from "../models/empleados/mEmpleadoBase.js";
import { JefaCivil } from "../models/empleados/mJefaCivil.js";
import { Limpieza } from "../models/empleados/mLimpieza.js";
import { Mensajero } from "../models/empleados/mMensajero.js";
import { Redes } from "../models/empleados/mRedes.js";
import { ReparacionInfraestructura } from "../models/empleados/mReparacionInfraestructura.js";
import { Vigilante } from "../models/empleados/mVigilante.js";
import type {
  CargoEmpleado,
  DatosEmpleadoBase,
} from "../models/empleados/tiposEmpleados.js";

type ConstructorEmpleado = (
  datos: DatosEmpleadoBase,
  detalle: string,
) => EmpleadoBase;

const CONSTRUCTORES_POR_CARGO: Record<CargoEmpleado, ConstructorEmpleado> = {
  "Jefa Civil": (datos, detalle) => new JefaCivil(datos, detalle),
  Administrativo: (datos, detalle) => new Administrativo(datos, detalle),
  "Atención al Ciudadano": (datos, detalle) =>
    new AtencionCiudadano(datos, detalle),
  Redes: (datos, detalle) => new Redes(datos, detalle),
  Limpieza: (datos, detalle) => new Limpieza(datos, detalle),
  Mensajero: (datos, detalle) => new Mensajero(datos, detalle),
  "Reparación de Infraestructura": (datos, detalle) =>
    new ReparacionInfraestructura(datos, detalle),
  Vigilante: (datos, detalle) => new Vigilante(datos, detalle),
  "Empleado Base": (datos, detalle) => new EmpleadoGeneral(datos, detalle),
};

export class CEmpleadoBase implements IEmpleadoBaseController {
  constructor(
    private readonly vista: IEmpleadoBaseView,
    private readonly controladorReporte: IReporteEmpleadosController,
  ) {}

  public iniciarControlador(): void {
    this.vista.alternarCampoCargo(this.vista.obtenerCargoSeleccionado());
    this.vista.alternarCamposHijos(false);
    this.vista.enlazarCambioCargo((cargo) => {
      this.vista.alternarCampoCargo(cargo);
    });
    this.vista.enlazarCambioHijos((tieneHijos) => {
      this.vista.alternarCamposHijos(tieneHijos);
    });
    this.vista.enlazarCambioCantidadHijos((cantidad) => {
      this.vista.renderizarCamposHijos(cantidad);
    });
    this.vista.enlazarEventoAgregar(() => this.vista.mostrarFormulario());
    this.vista.enlazarEventoCancelar(() => {
      this.vista.limpiarFormulario();
      this.vista.ocultarFormulario();
    });
    this.vista.enlazarEventoGuardar((event) => {
      event.preventDefault();
      void this.procesarGuardado().catch((error: unknown) => {
        this.mostrarError(error);
      });
    });
  }

  public guardarEmpleado(empleado: EmpleadoBase): Promise<void> {
    return this.controladorReporte.agregarEmpleado(empleado);
  }

  private async procesarGuardado(): Promise<void> {
    const cargo = this.vista.obtenerCargoSeleccionado();
    if (cargo === "") {
      throw new Error("Seleccione el cargo del empleado.");
    }

    const empleado = CONSTRUCTORES_POR_CARGO[cargo](
      this.vista.obtenerDatosEmpleadoBase(),
      this.vista.obtenerDetalleCargo(),
    );
    await this.guardarEmpleado(empleado);
    this.vista.limpiarFormulario();
    this.vista.ocultarFormulario();
  }

  private mostrarError(error: unknown): void {
    const mensaje = error instanceof Error ? error.message : String(error);
    console.error(`No se pudo guardar el empleado: ${mensaje}`);
    window.alert(`No se pudo guardar el empleado: ${mensaje}`);
  }
}
