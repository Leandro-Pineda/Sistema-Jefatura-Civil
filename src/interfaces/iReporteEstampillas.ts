import type {
  ExistenciasEstampillas,
  NuevaVentaEstampilla,
  ResumenEstampillas,
  TasaBcv,
  VentaEstampilla,
} from "../models/control-estampillas/tiposEstampillas.js";

export interface IReporteEstampillasView {
  renderizarExistencias(existencias: ExistenciasEstampillas): void;
  renderizarVentas(ventas: readonly VentaEstampilla[]): void;
  renderizarResumen(resumen: ResumenEstampillas): void;
  renderizarTasaBcv(tasa: TasaBcv | null, error?: string): void;
  mostrarPestana(pestana: "ventas" | "resumen" | "detallado"): void;
  enlazarActualizacionTasa(handler: () => Promise<void>): void;
  enlazarRegistroExistencias(
    handler: (existencias: ExistenciasEstampillas) => Promise<void>,
  ): void;
  enlazarRegistroVenta(
    handler: (venta: NuevaVentaEstampilla) => Promise<void>,
  ): void;
}
