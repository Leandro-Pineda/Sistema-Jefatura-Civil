import type {
  ExistenciasEstampillas,
  ResumenEstampillas,
  VentaEstampilla,
} from "./tiposEstampillas.js";

export class ReporteEstampillas {
  private existencias: ExistenciasEstampillas = { tipo1: 0, tipo2: 0 };
  private ventas: VentaEstampilla[] = [];

  public establecerDatos(
    existencias: ExistenciasEstampillas,
    ventas: VentaEstampilla[],
  ): void {
    this.existencias = { ...existencias };
    this.ventas = [...ventas];
  }

  public agregarVenta(venta: VentaEstampilla): void {
    this.ventas.unshift(venta);
    this.existencias[venta.tipoEstampilla] -= venta.cantidad;
  }

  public agregarExistencias(existencias: ExistenciasEstampillas): void {
    this.existencias.tipo1 += existencias.tipo1;
    this.existencias.tipo2 += existencias.tipo2;
  }

  public obtenerExistencias(): ExistenciasEstampillas {
    return { ...this.existencias };
  }

  public obtenerVentas(): VentaEstampilla[] {
    return [...this.ventas];
  }

  public generarResumen(): ResumenEstampillas {
    let vendidasTipo1 = 0;
    let vendidasTipo2 = 0;
    let totalIngresos = 0;
    let totalIngresosBolivares = 0;

    for (const venta of this.ventas) {
      if (venta.tipoEstampilla === "tipo1") {
        vendidasTipo1 += venta.cantidad;
      } else {
        vendidasTipo2 += venta.cantidad;
      }
      totalIngresos += venta.total;
      totalIngresosBolivares += venta.totalBolivares ?? 0;
    }

    return {
      totalVendidas: vendidasTipo1 + vendidasTipo2,
      totalIngresos: Number(totalIngresos.toFixed(2)),
      totalIngresosBolivares: Number(totalIngresosBolivares.toFixed(2)),
      vendidasTipo1,
      vendidasTipo2,
    };
  }
}
