import mongoose, { Schema } from "mongoose";
import { CARGOS_DISPONIBLES } from "../../models/empleados/tiposEmpleados.js";

export type RegistroFlexible = Record<string, unknown>;

export const ROLES_USUARIO = [
  "ADMIN",
  "JEFA_CIVIL",
  "OPERADOR_ATENCION",
  "OPERADOR_BIENES",
  "OPERADOR_ESTAMPILLAS",
] as const;

export type RolUsuario = (typeof ROLES_USUARIO)[number];

export interface Usuario {
  username: string;
  password: string;
  nombreCompleto: string;
  rol: RolUsuario;
  activo: boolean;
}

const usuarioSchema = new Schema<Usuario>(
  {
    username: { type: String, required: true, unique: true, trim: true, lowercase: true },
    password: { type: String, required: true, select: false },
    nombreCompleto: { type: String, required: true, trim: true },
    rol: { type: String, enum: ROLES_USUARIO, default: "ADMIN", required: true },
    activo: { type: Boolean, default: true, required: true },
  },
  { collection: "usuarios", timestamps: true },
);

export const UsuarioModel =
  mongoose.models.Usuario ??
  mongoose.model<Usuario>("Usuario", usuarioSchema);

const atencionSchema = new Schema<RegistroFlexible>(
  {
    tipoRegistro: {
      type: String,
      enum: ["ciudadano", "institucion"],
      required: true,
    },
    id: String,
    fecha: String,
    sector: String,
    descripcion: String,
    cedula: String,
    nombre: String,
    telefono: String,
    tipoTramite: String,
    institucion: String,
    tipoActividad: String,
    cantidadAsistentes: Number,
    cerrado: { type: Boolean, default: false },
  },
  { collection: "atenciones", strict: false, timestamps: true },
);

const bienSchema = new Schema<RegistroFlexible>(
  {
    tipoBien: {
      type: String,
      enum: ["mobiliario", "tecnologico"],
      required: true,
    },
    codigo: String,
    descripcion: String,
    ubicacion: String,
    estadoFisico: String,
    funcionarioAsignado: String,
    tipoMobiliario: String,
    material: String,
    tipoEquipo: String,
    marca: String,
    modelo: String,
    numeroSerie: String,
    cerrado: { type: Boolean, default: false },
  },
  { collection: "bienes", strict: false, timestamps: true },
);

const monitoreoBienSchema = new Schema<RegistroFlexible>(
  {
    bienId: { type: String, required: true, index: true },
    codigo: { type: String, required: true },
    descripcion: { type: String, required: true },
    categoria: { type: String, required: true },
    ubicacion: { type: String, required: true },
    estadoFisico: {
      type: String,
      enum: ["Bueno", "Regular", "Malo"],
      required: true,
    },
    funcionarioAsignado: { type: String, required: true },
    observacion: { type: String, default: "" },
    fecha: { type: String, required: true, index: true },
    revisadoPor: { type: String, required: true },
  },
  { collection: "monitoreos_bienes", timestamps: true },
);

const inventarioEstampillasSchema = new Schema<RegistroFlexible>(
  {
    _id: { type: String, required: true },
    tipo1: { type: Number, required: true, min: 0, default: 0 },
    tipo2: { type: Number, required: true, min: 0, default: 0 },
  },
  { collection: "inventario_estampillas", versionKey: false },
);

const ventaEstampillaSchema = new Schema<RegistroFlexible>(
  {
    tipoEstampilla: {
      type: String,
      enum: ["tipo1", "tipo2"],
      required: true,
    },
    cantidad: { type: Number, required: true, min: 1 },
    precioUnitario: { type: Number, required: true, min: 0.01 },
    total: { type: Number, required: true, min: 0.01 },
    tasaBcv: { type: Number, min: 0.01 },
    totalBolivares: { type: Number, min: 0 },
    fechaTasaBcv: String,
    cerrado: { type: Boolean, default: false },
    cliente: {
      cedula: { type: String, required: true },
      nombre: { type: String, required: true },
      telefono: { type: String, required: true },
      direccion: { type: String, required: true },
    },
  },
  { collection: "ventas_estampillas", timestamps: true },
);

const empleadoSchema = new Schema<RegistroFlexible>(
  {
    cargo: { type: String, enum: CARGOS_DISPONIBLES, required: true },
    cedula: String,
    nombreCompleto: String,
    edad: Number,
    genero: String,
    telefono: String,
    direccion: String,
    condicionLaboral: String,
    estatus: String,
    tallaCamisa: String,
    tallaPantalon: String,
    tallaCalzado: String,
    tieneHijos: Boolean,
    hijos: [Schema.Types.Mixed],
    resolucionNombramiento: String,
    areaAsignada: String,
    taquilla: String,
    especialidadDigital: String,
    zonaLimpieza: String,
    rutaAsignada: String,
    oficioTecnico: String,
    turnoGuardia: String,
    tareaAsignada: String,
    permisos: { type: [Schema.Types.Mixed], default: [] },
    vacacionesDesde: String,
    vacacionesHasta: String,
    estatusPrevioVacaciones: String,
    cerrado: { type: Boolean, default: false },
  },
  { collection: "empleados", strict: false, timestamps: true },
);

const asistenciaEmpleadoSchema = new Schema<RegistroFlexible>(
  {
    fecha: { type: String, required: true, unique: true, index: true },
    empleados: { type: [Schema.Types.Mixed], default: [] },
    excluidos: { type: [Schema.Types.Mixed], default: [] },
    totalElegibles: { type: Number, required: true },
    totalAsistencias: { type: Number, required: true },
    totalInasistencias: { type: Number, required: true },
    totalExcluidos: { type: Number, required: true },
    registradoPor: { type: String, required: true },
    cerrado: { type: Boolean, default: false },
  },
  { collection: "asistencias_empleados", timestamps: true },
);

export const AtencionModel =
  mongoose.models.Atencion ??
  mongoose.model<RegistroFlexible>("Atencion", atencionSchema);

export const BienModel =
  mongoose.models.Bien ?? mongoose.model<RegistroFlexible>("Bien", bienSchema);

export const MonitoreoBienModel =
  mongoose.models.MonitoreoBien ??
  mongoose.model<RegistroFlexible>("MonitoreoBien", monitoreoBienSchema);

export const InventarioEstampillasModel =
  mongoose.models.InventarioEstampillas ??
  mongoose.model<RegistroFlexible>(
    "InventarioEstampillas",
    inventarioEstampillasSchema,
  );

export const VentaEstampillaModel =
  mongoose.models.VentaEstampilla ??
  mongoose.model<RegistroFlexible>("VentaEstampilla", ventaEstampillaSchema);

export const EmpleadoModel =
  mongoose.models.Empleado ??
  mongoose.model<RegistroFlexible>("Empleado", empleadoSchema);

export const AsistenciaEmpleadoModel =
  mongoose.models.AsistenciaEmpleado ??
  mongoose.model<RegistroFlexible>(
    "AsistenciaEmpleado",
    asistenciaEmpleadoSchema,
  );

const cierreGestionSchema = new Schema<RegistroFlexible>(
  {
    anio: { type: Number, required: true },
    trimestre: { type: Number, required: true, enum: [1, 2, 3, 4] },
    nombrePeriodo: { type: String, required: true },
    fechaCierre: { type: String, required: true },
    cerradoPor: { type: String, required: true },
    totales: { type: Schema.Types.Mixed, required: true },
  },
  { collection: "cierres_gestion", timestamps: true },
);
cierreGestionSchema.index({ anio: 1, trimestre: 1 }, { unique: true });

export const CierreGestionModel =
  mongoose.models.CierreGestion ??
  mongoose.model<RegistroFlexible>("CierreGestion", cierreGestionSchema);
