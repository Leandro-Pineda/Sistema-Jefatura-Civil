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
  cliente: DatosClienteEstampilla;
  fecha: string;
}

export interface ResumenEstampillas {
  totalVendidas: number;
  totalIngresos: number;
  vendidasTipo1: number;
  vendidasTipo2: number;
}
