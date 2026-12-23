import type {
  ExistenciasEstampillas,
  ResumenEstampillas,
  VentaEstampilla,
} from "../models/control-estampillas/tiposEstampillas.js";

export interface IReporteEstampillasView {
  renderizarExistencias(existencias: ExistenciasEstampillas): void;
  renderizarVentas(ventas: readonly VentaEstampilla[]): void;
  renderizarResumen(resumen: ResumenEstampillas): void;
  mostrarPestana(pestana: "ventas" | "resumen" | "detallado"): void;
  enlazarRegistroExistencias(
    handler: (existencias: ExistenciasEstampillas) => Promise<void>,
  ): void;
  enlazarRegistroVenta(
    handler: (
      venta: Omit<VentaEstampilla, "id" | "total" | "fecha">,
    ) => Promise<void>,
  ): void;
}
