export type TipoBien = "mobiliario" | "tecnologico";

export const ESTADOS_FISICOS_BIENES = ["Bueno", "Regular", "Malo"] as const;

export const TIPOS_MOBILIARIO = [
  "Silla",
  "Escritorio",
  "Mesa",
  "Archivador",
  "Estante",
  "Otro",
] as const;

export const MATERIALES_MOBILIARIO = [
  "Madera",
  "Metal",
  "Plástico",
  "Otro",
] as const;

export const TIPOS_EQUIPO_TECNOLOGICO = [
  "Computadora",
  "Laptop",
  "Monitor",
  "Impresora",
  "Proyector",
  "Otro",
] as const;

export type EstadoFisico = (typeof ESTADOS_FISICOS_BIENES)[number];

export interface DatosBienBase {
  registroId?: string;
  codigo: string;
  descripcion: string;
  ubicacion: string;
  estadoFisico: EstadoFisico;
  funcionarioAsignado: string;
  fechaRegistro?: string;
}

export interface MonitoreoBien {
  id: string;
  bienId: string;
  codigo: string;
  descripcion: string;
  categoria: string;
  ubicacion: string;
  estadoFisico: EstadoFisico;
  funcionarioAsignado: string;
  observacion: string;
  fecha: string;
  revisadoPor: string;
}

export interface DatosMonitoreoBien {
  bienId: string;
  ubicacion: string;
  estadoFisico: EstadoFisico;
  funcionarioAsignado: string;
  observacion: string;
}

export interface DatosMobiliario extends DatosBienBase {
  tipoMobiliario: string;
  material: string;
}

export interface DatosEquipoTecnologico extends DatosBienBase {
  tipoEquipo: string;
  marca: string;
  modelo: string;
  numeroSerie: string;
}

export interface ResumenBienes {
  totalBienes: number;
  totalMobiliario: number;
  totalTecnologico: number;
}
