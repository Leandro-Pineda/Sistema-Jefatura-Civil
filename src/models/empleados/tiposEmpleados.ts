// Para agregar un cargo, incorpóralo aquí, define su clase hija y añade su
// detalle en DETALLES_CARGO y su constructor en CEmpleadoBase.
export const CARGOS_DISPONIBLES = [
  "Jefa Civil",
  "Administrativo",
  "Atención al Ciudadano",
  "Redes",
  "Limpieza",
  "Mensajero",
  "Reparación de Infraestructura",
  "Vigilante",
  "Empleado Base",
] as const;

export type CargoEmpleado = (typeof CARGOS_DISPONIBLES)[number];

export const DETALLES_CARGO: Record<
  CargoEmpleado,
  { etiqueta: string; placeholder: string }
> = {
  "Jefa Civil": {
    etiqueta: "Resolución de nombramiento",
    placeholder: "Número de resolución",
  },
  Administrativo: {
    etiqueta: "Área asignada",
    placeholder: "Área de trabajo",
  },
  "Atención al Ciudadano": {
    etiqueta: "Taquilla",
    placeholder: "Número o nombre de taquilla",
  },
  Redes: {
    etiqueta: "Especialidad digital",
    placeholder: "Especialidad",
  },
  Limpieza: {
    etiqueta: "Zona de limpieza",
    placeholder: "Zona asignada",
  },
  Mensajero: {
    etiqueta: "Ruta asignada",
    placeholder: "Ruta de trabajo",
  },
  "Reparación de Infraestructura": {
    etiqueta: "Oficio técnico",
    placeholder: "Oficio o especialidad",
  },
  Vigilante: {
    etiqueta: "Turno de guardia",
    placeholder: "Turno asignado",
  },
  "Empleado Base": {
    etiqueta: "Tarea asignada",
    placeholder: "Tarea principal",
  },
};

export const CONDICIONES_LABORALES_BASE = [
  "Fijo",
  "Contratado",
  "Comisión de Servicio",
] as const;

export const ESTATUS_EMPLEADO_BASE = [
  "Activo",
  "Reposo",
  "Permiso",
  "Vacaciones",
] as const;

export const TALLAS_CAMISA_BASE = [
  "SS",
  "S",
  "M",
  "L",
  "XL",
  "XXL",
] as const;

export const GENEROS_BASE = [
  "Femenino",
  "Masculino",
  "Otro",
  "Prefiero no indicarlo",
] as const;

export type GeneroEmpleado = (typeof GENEROS_BASE)[number];

export interface HijoEmpleado {
  nombre: string;
  edad: number;
  genero: GeneroEmpleado;
}

export interface PermisoEmpleado {
  fecha: string;
  observacion: string;
  registradoPor: string;
}

export interface EmpleadoAdministracion {
  id: string;
  cedula: string;
  nombreCompleto: string;
  cargo: string;
  estatus: string;
  permisos: PermisoEmpleado[];
  vacacionesDesde: string;
  vacacionesHasta: string;
}

export interface AsistenciaPersona {
  id: string;
  cedula: string;
  nombreCompleto: string;
  estatus: string;
  presente: boolean;
}

export interface AsistenciaDiaria {
  fecha: string;
  empleados: AsistenciaPersona[];
  excluidos: AsistenciaPersona[];
  totalElegibles: number;
  totalAsistencias: number;
  totalInasistencias: number;
  totalExcluidos: number;
  registradoPor: string;
  cerrado: boolean;
}

export interface EstadoAsistenciaDiaria {
  fecha: string;
  empleados: AsistenciaPersona[];
  excluidos: AsistenciaPersona[];
  registro: AsistenciaDiaria | null;
  cerrado: boolean;
}

export interface EstadisticaEmpleado {
  cedula: string;
  asistencias: number;
  permisos: number;
  inasistencias: number;
}

export interface DatosEmpleadoBase {
  cedula: string;
  nombreCompleto: string;
  edad: number;
  genero: GeneroEmpleado;
  telefono: string;
  direccion: string;
  condicionLaboral: string;
  estatus: string;
  tallaCamisa: string;
  tallaPantalon: string;
  tallaCalzado: string;
  tieneHijos: boolean;
  hijos: HijoEmpleado[];
  fechaRegistro?: string;
}

export interface TotalesEmpleados {
  totalEmpleados: number;
  totalEmpleadosHijos: number;
  totalHijosPersonal: number;
}

export interface ResumenEmpleados extends TotalesEmpleados {
  porGenero: Record<string, number>;
  porGeneroHijos: Record<string, number>;
  porCargo: Record<string, number>;
  porCondicionLaboral: Record<string, number>;
  tallasCamisa: Record<string, number>;
  tallasCalzado: Record<string, number>;
}
