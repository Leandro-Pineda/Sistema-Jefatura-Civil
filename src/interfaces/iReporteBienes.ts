import type { BienBase } from "../models/control-bienes/mBienBase.js";
import type { ResumenBienes } from "../models/control-bienes/tiposBienes.js";

export interface IReporteBienesView {
  renderizarContadores(resumen: ResumenBienes): void;
  renderizarResumenPorTipo(resumen: ResumenBienes): void;
  renderizarFilas(bienes: readonly BienBase[]): void;
}

export interface IReporteBienesController {
  agregarBien(bien: BienBase): Promise<void>;
  actualizarVista(): void;
  cargarRegistros(): Promise<void>;
}
