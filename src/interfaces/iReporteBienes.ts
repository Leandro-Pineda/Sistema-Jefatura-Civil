import type { BienBase } from "../models/control-bienes/mBienBase.js";
import type {
  DatosMonitoreoBien,
  MonitoreoBien,
  ResumenBienes,
} from "../models/control-bienes/tiposBienes.js";

export interface IReporteBienesView {
  renderizarContadores(resumen: ResumenBienes): void;
  renderizarResumenPorTipo(resumen: ResumenBienes): void;
  renderizarFilas(
    bienes: readonly BienBase[],
    monitoreos: readonly MonitoreoBien[],
  ): void;
  renderizarMonitoreos(monitoreos: readonly MonitoreoBien[]): void;
  cargarBienesParaMonitoreo(
    bienes: readonly BienBase[],
    monitoreos: readonly MonitoreoBien[],
  ): void;
  obtenerDatosMonitoreo(): DatosMonitoreoBien;
  enlazarEventoGuardarMonitoreo(handler: (event: SubmitEvent) => void): void;
  mostrarEstadoMonitoreo(mensaje: string, esError: boolean): void;
}

export interface IReporteBienesController {
  agregarBien(bien: BienBase): Promise<void>;
  actualizarVista(): void;
  cargarRegistros(): Promise<void>;
  cargarMonitoreos(): Promise<void>;
  registrarMonitoreo(datos: DatosMonitoreoBien): Promise<void>;
}
