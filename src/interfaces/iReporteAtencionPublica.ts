import type { RegistroGestion } from "../models/atencion-ciudadano/mAtencionBase.js";

export interface IReporteAtencionPublicaView {
  renderizarFilas(registros: readonly RegistroGestion[]): void;
  renderizarContadores(totales: {
    atencionesCiudadanos: number;
    actividadesInstitucionales: number;
    personasAtendidas: number;
  }): void;
  renderizarResumenTipos(tipos: Record<string, number>): void;
}

export interface IReporteAtencionPublicaController {
  agregarRegistro(registro: RegistroGestion): Promise<void>;
  actualizarVista(): void;
  cargarRegistros(): Promise<void>;
}