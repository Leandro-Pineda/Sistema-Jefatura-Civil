export type TipoEstampilla = "tipo1" | "tipo2";

export const TIPOS_ESTAMPILLA = {
  tipo1: "Estampilla de 1 Unidad Tributaria",
  tipo2: "Estampilla de 5 Unidades Tributarias",
} as const;

export interface ExistenciasEstampillas {
  tipo1: number;
  tipo2: number;
}

export interface DatosClienteEstampilla {
  cedula: string;
  nombre: string;
  telefono: string;
  direccion: string;
}

export interface VentaEstampilla {
  id: string;
  tipoEstampilla: TipoEstampilla;
  cantidad: number;
  precioUnitario: number;
  total: number;
  tasaBcv?: number;
  totalBolivares?: number;
  fechaTasaBcv?: string;
  cliente: DatosClienteEstampilla;
  fecha: string;
}

export type NuevaVentaEstampilla = Omit<
  VentaEstampilla,
  "id" | "total" | "tasaBcv" | "totalBolivares" | "fechaTasaBcv" | "fecha"
>;

export interface TasaBcv {
  tasa: number;
  fechaActualizacion: string;
}

export interface ResumenEstampillas {
  totalVendidas: number;
  totalIngresos: number;
  totalIngresosBolivares: number;
  vendidasTipo1: number;
  vendidasTipo2: number;
}
