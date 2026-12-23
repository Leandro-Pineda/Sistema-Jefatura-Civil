import type { IReporteEstampillasView } from "../interfaces/iReporteEstampillas.js";
import { ReporteEstampillas } from "../models/control-estampillas/mReporteEstampillas.js";
import type {
  ExistenciasEstampillas,
  VentaEstampilla,
} from "../models/control-estampillas/tiposEstampillas.js";
import {
  obtenerEstadoEstampillas,
  registrarExistenciasEstampillas,
  registrarVentaEstampilla,
} from "../services/api.js";

function esObjeto(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function esCantidadValida(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

function obtenerTexto(
  registro: Record<string, unknown>,
  campo: string,
): string {
  const valor = registro[campo];
  if (typeof valor !== "string") {
    throw new Error(`El registro de estampilla no contiene "${campo}" válido.`);
  }
  return valor;
}

function crearVenta(registro: unknown): VentaEstampilla {
  if (!esObjeto(registro) || !esObjeto(registro.cliente)) {
    throw new Error("La API devolvió una venta de estampilla inválida.");
  }
  const tipo = registro.tipoEstampilla;
  if (tipo !== "tipo1" && tipo !== "tipo2") {
    throw new Error("La API devolvió un tipo de estampilla inválido.");
  }
  if (
    typeof registro.cantidad !== "number" ||
    !Number.isSafeInteger(registro.cantidad) ||
    registro.cantidad <= 0 ||
    typeof registro.precioUnitario !== "number" ||
    !Number.isFinite(registro.precioUnitario) ||
    typeof registro.total !== "number" ||
    !Number.isFinite(registro.total)
  ) {
    throw new Error("La API devolvió cantidades o montos inválidos.");
  }

  return {
    id:
      typeof registro.id === "string"
        ? registro.id
        : obtenerTexto(registro, "_id"),
    tipoEstampilla: tipo,
    cantidad: registro.cantidad,
    precioUnitario: registro.precioUnitario,
    total: registro.total,
    cliente: {
      cedula: obtenerTexto(registro.cliente, "cedula"),
      nombre: obtenerTexto(registro.cliente, "nombre"),
      telefono: obtenerTexto(registro.cliente, "telefono"),
      direccion: obtenerTexto(registro.cliente, "direccion"),
    },
    fecha: obtenerTexto(registro, "createdAt"),
  };
}

function crearExistencias(registro: unknown): ExistenciasEstampillas {
  if (
    !esObjeto(registro) ||
    !esCantidadValida(registro.tipo1) ||
    !esCantidadValida(registro.tipo2)
  ) {
    throw new Error("La API devolvió existencias de estampillas inválidas.");
  }
  return { tipo1: registro.tipo1, tipo2: registro.tipo2 };
}

export class CReporteEstampillas {
  private cargaInicial: Promise<void> | null = null;

  constructor(
    private readonly modelo: ReporteEstampillas,
    private readonly vista: IReporteEstampillasView,
  ) {}

  public iniciar(): void {
    this.vista.mostrarPestana("ventas");
    this.vista.enlazarRegistroExistencias((existencias) =>
      this.agregarExistencias(existencias),
    );
    this.vista.enlazarRegistroVenta((venta) => this.agregarVenta(venta));
  }

  public cargarRegistros(): Promise<void> {
    if (this.cargaInicial === null) {
      this.cargaInicial = this.cargarDesdeApi().catch((error: unknown) => {
        this.cargaInicial = null;
        throw error;
      });
    }
    return this.cargaInicial;
  }

  private async cargarDesdeApi(): Promise<void> {
    const estado = await obtenerEstadoEstampillas();
    if (!esObjeto(estado) || !Array.isArray(estado.ventas)) {
      throw new Error("La API devolvió un inventario de estampillas inválido.");
    }
    const existencias = crearExistencias(estado.existencias);
    const ventas = estado.ventas.map(crearVenta);
    this.modelo.establecerDatos(existencias, ventas);
    this.actualizarVista();
  }

  private async agregarExistencias(
    existencias: ExistenciasEstampillas,
  ): Promise<void> {
    await this.cargarRegistros();
    const nuevasExistencias = crearExistencias(
      await registrarExistenciasEstampillas(existencias),
    );
    this.modelo.establecerDatos(
      nuevasExistencias,
      this.modelo.obtenerVentas(),
    );
    this.actualizarVista();
  }

  private async agregarVenta(
    venta: Omit<VentaEstampilla, "id" | "total" | "fecha">,
  ): Promise<void> {
    await this.cargarRegistros();
    const registrada = crearVenta(await registrarVentaEstampilla(venta));
    this.modelo.agregarVenta(registrada);
    this.actualizarVista();
  }

  private actualizarVista(): void {
    this.vista.renderizarExistencias(this.modelo.obtenerExistencias());
    this.vista.renderizarVentas(this.modelo.obtenerVentas());
    this.vista.renderizarResumen(this.modelo.generarResumen());
  }
}
