import cors from "cors";
import express, { type Request, type Response } from "express";
import mongoose from "mongoose";
import path from "node:path";
import { conectarDB } from "./db.js";
import {
  autenticarSolicitud,
  crearTokenSesion,
  exigirRoles,
  hashearPassword,
  verificarPassword,
} from "./auth.js";
import {
  AtencionModel,
  AsistenciaEmpleadoModel,
  BienModel,
  CierreGestionModel,
  EmpleadoModel,
  InventarioEstampillasModel,
  MonitoreoBienModel,
  ROLES_USUARIO,
  UsuarioModel,
  VentaEstampillaModel,
  type RolUsuario,
  type RegistroFlexible,
} from "./schemas.js";
import { consultarTasaBcv } from "./tasaBcv.js";

const app = express();

app.use(cors());
app.use(express.json());
app.use("/api", (_req: Request, res: Response, next) => {
  void asegurarServicios().then(
    () => next(),
    (error: unknown) => manejarError(res, error),
  );
});

class ErrorSolicitud extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
  }
}

interface PersonaAsistencia {
  id: string;
  cedula: string;
  nombreCompleto: string;
  estatus: string;
  presente: boolean;
}

function esRegistroValido(body: unknown): body is RegistroFlexible {
  return typeof body === "object" && body !== null && !Array.isArray(body);
}

function esListaDeCadenas(valor: unknown): valor is string[] {
  return Array.isArray(valor) && valor.every((elemento) => typeof elemento === "string");
}

function esRolUsuario(valor: string): valor is RolUsuario {
  return (ROLES_USUARIO as readonly string[]).includes(valor);
}

function incluirCerrados(req: Request): boolean {
  return req.query.incluirCerrados === "true";
}

function filtroActivo(req: Request): RegistroFlexible {
  return incluirCerrados(req) ? {} : { cerrado: { $ne: true } };
}

function esFechaIso(valor: unknown): valor is string {
  if (typeof valor !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) {
    return false;
  }
  const fecha = new Date(`${valor}T00:00:00.000Z`);
  return !Number.isNaN(fecha.getTime()) && fecha.toISOString().slice(0, 10) === valor;
}

function obtenerFechaActual(): string {
  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Caracas",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const anio = partes.find((parte) => parte.type === "year")?.value;
  const mes = partes.find((parte) => parte.type === "month")?.value;
  const dia = partes.find((parte) => parte.type === "day")?.value;
  if (anio === undefined || mes === undefined || dia === undefined) {
    throw new Error("No se pudo determinar la fecha local para vacaciones.");
  }
  return `${anio}-${mes}-${dia}`;
}

async function sincronizarEstatusVacaciones(
  empleado: RegistroFlexible,
  fechaHoy: string,
): Promise<string> {
  const estatusActual =
    typeof empleado.estatus === "string" ? empleado.estatus : "Activo";
  const desde = empleado.vacacionesDesde;
  const hasta = empleado.vacacionesHasta;
  if (!esFechaIso(desde) || !esFechaIso(hasta)) return estatusActual;

  const estatusPrevio =
    typeof empleado.estatusPrevioVacaciones === "string"
      ? empleado.estatusPrevioVacaciones
      : estatusActual === "Vacaciones"
        ? "Activo"
        : estatusActual;
  const estatusVigente =
    fechaHoy >= desde && fechaHoy <= hasta ? "Vacaciones" : estatusPrevio;
  if (estatusVigente !== estatusActual) {
    await EmpleadoModel.updateOne(
      { _id: String(empleado._id) },
      { $set: { estatus: estatusVigente } },
    ).exec();
  }
  return estatusVigente;
}

function leerPersonaAsistencia(valor: unknown): PersonaAsistencia {
  if (
    !esRegistroValido(valor) ||
    typeof valor.id !== "string" ||
    typeof valor.cedula !== "string" ||
    typeof valor.nombreCompleto !== "string" ||
    typeof valor.estatus !== "string" ||
    typeof valor.presente !== "boolean"
  ) {
    throw new Error("Se encontró una persona con datos de asistencia inválidos.");
  }
  return {
    id: valor.id,
    cedula: valor.cedula,
    nombreCompleto: valor.nombreCompleto,
    estatus: valor.estatus,
    presente: valor.presente,
  };
}

async function obtenerPersonalParaAsistencia(
  fechaAsistencia: string,
): Promise<{ empleados: PersonaAsistencia[]; excluidos: PersonaAsistencia[] }> {
  const registros = await EmpleadoModel.find({})
    .sort({ nombreCompleto: 1 })
    .lean();
  const empleados: PersonaAsistencia[] = [];
  const excluidos: PersonaAsistencia[] = [];
  const fechaHoy = obtenerFechaActual();
  for (const registro of registros) {
    const estatusActual = await sincronizarEstatusVacaciones(
      registro,
      fechaHoy,
    );
    const desde = registro.vacacionesDesde;
    const hasta = registro.vacacionesHasta;
    const estatusPrevio =
      typeof registro.estatusPrevioVacaciones === "string"
        ? registro.estatusPrevioVacaciones
        : estatusActual === "Vacaciones"
          ? "Activo"
          : estatusActual;
    const estatus =
      esFechaIso(desde) && esFechaIso(hasta)
        ? fechaAsistencia >= desde && fechaAsistencia <= hasta
          ? "Vacaciones"
          : estatusPrevio
        : estatusActual;
    const tienePermisoEnFecha =
      Array.isArray(registro.permisos) &&
      registro.permisos.some(
        (permiso: unknown) =>
          esRegistroValido(permiso) && permiso.fecha === fechaAsistencia,
      );
    const estatusAsistencia = tienePermisoEnFecha ? "Permiso" : estatus;
    const persona: PersonaAsistencia = {
      id: String(registro._id),
      cedula: typeof registro.cedula === "string" ? registro.cedula : "",
      nombreCompleto:
        typeof registro.nombreCompleto === "string"
          ? registro.nombreCompleto
          : "Empleado sin nombre",
      estatus: estatusAsistencia,
      presente: false,
    };
    if (estatusAsistencia === "Activo") empleados.push(persona);
    else excluidos.push(persona);
  }
  return { empleados, excluidos };
}

async function aplicarPermisoEnAsistencia(
  fecha: string,
  empleadoId: string,
): Promise<void> {
  const registro = await AsistenciaEmpleadoModel.findOne({
    fecha,
    cerrado: { $ne: true },
  }).lean();
  if (
    registro === null ||
    !Array.isArray(registro.empleados) ||
    !Array.isArray(registro.excluidos)
  ) {
    return;
  }

  const empleados: PersonaAsistencia[] = registro.empleados.map(
    (persona: unknown) => leerPersonaAsistencia(persona),
  );
  const indiceEmpleado = empleados.findIndex(
    (empleado) => empleado.id === empleadoId,
  );
  if (indiceEmpleado === -1) return;
  const [persona] = empleados.splice(indiceEmpleado, 1);
  const excluidos: PersonaAsistencia[] = registro.excluidos.map(
    (persona: unknown) => leerPersonaAsistencia(persona),
  );
  const personaExcluida = {
    ...persona,
    estatus: "Permiso",
    presente: false,
  };
  const indiceExcluido = excluidos.findIndex(
    (empleado) => empleado.id === empleadoId,
  );
  if (indiceExcluido === -1) excluidos.push(personaExcluida);
  else excluidos[indiceExcluido] = personaExcluida;

  const totalAsistencias = empleados.filter(
    (empleado) => empleado.presente,
  ).length;
  await AsistenciaEmpleadoModel.updateOne(
    { _id: String(registro._id) },
    {
      $set: {
        empleados,
        excluidos,
        totalElegibles: empleados.length,
        totalAsistencias,
        totalInasistencias: empleados.length - totalAsistencias,
        totalExcluidos: excluidos.length,
      },
    },
  ).exec();
}

function manejarError(res: Response, error: unknown): void {
  const mensaje = error instanceof Error ? error.message : String(error);
  console.error(`Error en la solicitud: ${mensaje}`);

  if (error instanceof ErrorSolicitud) {
    res.status(error.status).json({ error: error.message });
    return;
  }

  if (error instanceof mongoose.Error.ValidationError) {
    res.status(400).json({ error: mensaje });
    return;
  }

  res.status(500).json({ error: "Error interno del servidor." });
}

const intentosLogin = new Map<string, { cantidad: number; vence: number }>();
const MAX_INTENTOS_LOGIN = 5;
const VENTANA_INTENTOS_MS = 15 * 60 * 1000;

app.post("/api/login", async (req: Request, res: Response) => {
  const username =
    esRegistroValido(req.body) && typeof req.body.username === "string"
      ? req.body.username.trim().toLowerCase()
      : "";
  const password =
    esRegistroValido(req.body) && typeof req.body.password === "string"
      ? req.body.password
      : "";
  if (!username || !password) {
    res.status(401).json({ ok: false, mensaje: "Credenciales inválidas" });
    return;
  }

  const llaveIntento = `${req.ip}:${username}`;
  const ahora = Date.now();
  const registroIntentos = intentosLogin.get(llaveIntento);
  if (
    registroIntentos !== undefined &&
    registroIntentos.vence > ahora &&
    registroIntentos.cantidad >= MAX_INTENTOS_LOGIN
  ) {
    res.status(429).json({
      ok: false,
      mensaje: "Demasiados intentos. Espere 15 minutos e inténtelo de nuevo.",
    });
    return;
  }

  try {
    const usuario = await UsuarioModel.findOne({ username, activo: true })
      .select("+password")
      .exec();
    const passwordValido =
      usuario !== null &&
      (await verificarPassword(password, usuario.password));
    if (!passwordValido || usuario === null) {
      const intentos =
        registroIntentos !== undefined && registroIntentos.vence > ahora
          ? registroIntentos.cantidad + 1
          : 1;
      intentosLogin.set(llaveIntento, {
        cantidad: intentos,
        vence: ahora + VENTANA_INTENTOS_MS,
      });
      res.status(401).json({ ok: false, mensaje: "Credenciales inválidas" });
      return;
    }

    intentosLogin.delete(llaveIntento);
    res.json({
      ok: true,
      token: crearTokenSesion(String(usuario._id)),
      usuario: {
        id: String(usuario._id),
        username: usuario.username,
        nombreCompleto: usuario.nombreCompleto,
        rol: usuario.rol,
      },
    });
  } catch (error: unknown) {
    manejarError(res, error);
  }
});

app.use("/api", autenticarSolicitud);

app.get("/api/sesion", (_req: Request, res: Response) => {
  res.json({ ok: true, usuario: res.locals.usuarioAutenticado });
});

app.get(
  "/api/usuarios",
  exigirRoles("ADMIN"),
  async (_req: Request, res: Response) => {
    try {
      const usuarios = await UsuarioModel.find()
        .select("username nombreCompleto rol activo createdAt")
        .sort({ username: 1 })
        .lean();
      res.json(
        usuarios.map((usuario) => ({
          id: String(usuario._id),
          username: usuario.username,
          nombreCompleto: usuario.nombreCompleto,
          rol: usuario.rol,
          activo: usuario.activo,
          createdAt: usuario.createdAt,
        })),
      );
    } catch (error: unknown) {
      manejarError(res, error);
    }
  },
);

app.post(
  "/api/usuarios",
  exigirRoles("ADMIN"),
  async (req: Request, res: Response) => {
    if (!esRegistroValido(req.body)) {
      res.status(400).json({ error: "Ingrese los datos del usuario." });
      return;
    }
    const username =
      typeof req.body.username === "string"
        ? req.body.username.trim().toLowerCase()
        : "";
    const password =
      typeof req.body.password === "string" ? req.body.password : "";
    const nombreCompleto =
      typeof req.body.nombreCompleto === "string"
        ? req.body.nombreCompleto.trim()
        : "";
    const rol = typeof req.body.rol === "string" ? req.body.rol : "";

    if (!/^[a-z0-9._-]{3,40}$/.test(username)) {
      res.status(400).json({
        error: "El usuario debe tener entre 3 y 40 caracteres alfanuméricos, punto, guion o guion bajo.",
      });
      return;
    }
    if (password.length < 10 || password.length > 200) {
      res.status(400).json({
        error: "La contraseña debe tener entre 10 y 200 caracteres.",
      });
      return;
    }
    if (nombreCompleto.length < 2 || nombreCompleto.length > 160) {
      res.status(400).json({ error: "Ingrese un nombre completo válido." });
      return;
    }
    if (!esRolUsuario(rol)) {
      res.status(400).json({ error: "Seleccione un rol válido." });
      return;
    }

    try {
      const usuario = await UsuarioModel.create({
        username,
        password: await hashearPassword(password),
        nombreCompleto,
        rol,
        activo: true,
      });
      res.status(201).json({
        id: String(usuario._id),
        username: usuario.username,
        nombreCompleto: usuario.nombreCompleto,
        rol: usuario.rol,
        activo: usuario.activo,
      });
    } catch (error: unknown) {
      if (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === 11000
      ) {
        res.status(409).json({ error: "Ese nombre de usuario ya está registrado." });
      } else {
        manejarError(res, error);
      }
    }
  },
);

app.get(
  "/api/atenciones",
  exigirRoles("JEFA_CIVIL", "OPERADOR_ATENCION"),
  async (req: Request, res: Response) => {
    try {
      res.json(await AtencionModel.find(filtroActivo(req)).lean());
    } catch (error: unknown) {
      manejarError(res, error);
    }
  },
);

app.post(
  "/api/atenciones",
  exigirRoles("JEFA_CIVIL", "OPERADOR_ATENCION"),
  async (req: Request, res: Response) => {
    if (
      !esRegistroValido(req.body) ||
      !["ciudadano", "institucion"].includes(String(req.body.tipoRegistro))
    ) {
      res.status(400).json({
        error: 'El cuerpo debe incluir tipoRegistro: "ciudadano" o "institucion".',
      });
      return;
    }

    try {
      res.status(201).json(await AtencionModel.create(req.body));
    } catch (error: unknown) {
      manejarError(res, error);
    }
  },
);

app.get(
  "/api/bienes",
  exigirRoles("JEFA_CIVIL", "OPERADOR_BIENES"),
  async (req: Request, res: Response) => {
    try {
      res.json(await BienModel.find(filtroActivo(req)).lean());
    } catch (error: unknown) {
      manejarError(res, error);
    }
  },
);

app.post(
  "/api/bienes",
  exigirRoles("JEFA_CIVIL", "OPERADOR_BIENES"),
  async (req: Request, res: Response) => {
    if (
      !esRegistroValido(req.body) ||
      !["mobiliario", "tecnologico"].includes(String(req.body.tipoBien))
    ) {
      res.status(400).json({
        error: 'El cuerpo debe incluir tipoBien: "mobiliario" o "tecnologico".',
      });
      return;
    }

    try {
      res.status(201).json(await BienModel.create(req.body));
    } catch (error: unknown) {
      manejarError(res, error);
    }
  },
);

app.get(
  "/api/bienes/monitoreos",
  exigirRoles("JEFA_CIVIL", "OPERADOR_BIENES"),
  async (_req: Request, res: Response) => {
    try {
      res.json(
        await MonitoreoBienModel.find()
          .sort({ fecha: -1, createdAt: -1 })
          .lean(),
      );
    } catch (error: unknown) {
      manejarError(res, error);
    }
  },
);

app.post(
  "/api/bienes/:bienId/monitoreos",
  exigirRoles("JEFA_CIVIL", "OPERADOR_BIENES"),
  async (req: Request, res: Response) => {
    const bienId = req.params.bienId;
    if (!mongoose.Types.ObjectId.isValid(bienId)) {
      res.status(400).json({ error: "El identificador del bien no es válido." });
      return;
    }
    if (!esRegistroValido(req.body)) {
      res.status(400).json({ error: "Los datos del monitoreo no son válidos." });
      return;
    }

    const ubicacion =
      typeof req.body.ubicacion === "string" ? req.body.ubicacion.trim() : "";
    const funcionarioAsignado =
      typeof req.body.funcionarioAsignado === "string"
        ? req.body.funcionarioAsignado.trim()
        : "";
    const observacion =
      typeof req.body.observacion === "string" ? req.body.observacion.trim() : "";
    const estadoFisico = req.body.estadoFisico;
    if (
      ubicacion.length === 0 ||
      ubicacion.length > 180 ||
      funcionarioAsignado.length === 0 ||
      funcionarioAsignado.length > 160 ||
      observacion.length > 1000 ||
      !["Bueno", "Regular", "Malo"].includes(String(estadoFisico))
    ) {
      res.status(400).json({
        error: "Complete una ubicación, funcionario y estado físico válidos.",
      });
      return;
    }

    try {
      const bien = await BienModel.findOne({
        _id: bienId,
        cerrado: { $ne: true },
      }).lean();
      if (bien === null) {
        res.status(404).json({ error: "No se encontró el bien activo." });
        return;
      }
      const usuario = res.locals.usuarioAutenticado;
      if (usuario === undefined) {
        res.status(401).json({ error: "Se requiere una sesión válida." });
        return;
      }

      const monitoreo = await MonitoreoBienModel.create({
        bienId,
        codigo: typeof bien.codigo === "string" ? bien.codigo : "",
        descripcion:
          typeof bien.descripcion === "string" ? bien.descripcion : "",
        categoria: bien.tipoBien === "mobiliario" ? "Mobiliario" : "Tecnológico",
        ubicacion,
        estadoFisico,
        funcionarioAsignado,
        observacion,
        fecha: obtenerFechaActual(),
        revisadoPor: usuario.nombreCompleto,
      });

      try {
        const actualizacion = await BienModel.updateOne(
          { _id: bienId, cerrado: { $ne: true } },
          { $set: { ubicacion, estadoFisico, funcionarioAsignado } },
        );
        if (actualizacion.matchedCount !== 1) {
          throw new Error("El bien dejó de estar disponible durante el monitoreo.");
        }
      } catch (error: unknown) {
        try {
          await MonitoreoBienModel.deleteOne({ _id: monitoreo._id });
        } catch (errorRollback: unknown) {
          const mensaje =
            errorRollback instanceof Error
              ? errorRollback.message
              : String(errorRollback);
          console.error(`No se pudo revertir el monitoreo incompleto: ${mensaje}`);
        }
        throw error;
      }

      res.status(201).json(monitoreo);
    } catch (error: unknown) {
      manejarError(res, error);
    }
  },
);

app.get(
  "/api/estampillas/tasa-bcv",
  exigirRoles("JEFA_CIVIL", "OPERADOR_ESTAMPILLAS"),
  async (_req: Request, res: Response) => {
    try {
      res.json(await consultarTasaBcv());
    } catch (error: unknown) {
      manejarError(res, error);
    }
  },
);

app.get(
  "/api/estampillas",
  exigirRoles("JEFA_CIVIL", "OPERADOR_ESTAMPILLAS"),
  async (req: Request, res: Response) => {
    try {
      const existencias = await InventarioEstampillasModel.findOneAndUpdate(
        { _id: "existencias" },
        { $setOnInsert: { tipo1: 0, tipo2: 0 } },
        { upsert: true, new: true },
      ).lean();
      const ventas = await VentaEstampillaModel.find(filtroActivo(req))
        .sort({ createdAt: -1 })
        .lean();
      res.json({ existencias, ventas });
    } catch (error: unknown) {
      manejarError(res, error);
    }
  },
);

app.post(
  "/api/estampillas/existencias",
  exigirRoles("JEFA_CIVIL", "OPERADOR_ESTAMPILLAS"),
  async (req: Request, res: Response) => {
    if (!esRegistroValido(req.body)) {
      res.status(400).json({ error: "Ingrese cantidades para las existencias." });
      return;
    }

    const { tipo1, tipo2 } = req.body;
    if (
      typeof tipo1 !== "number" ||
      !Number.isSafeInteger(tipo1) ||
      tipo1 < 0 ||
      typeof tipo2 !== "number" ||
      !Number.isSafeInteger(tipo2) ||
      tipo2 < 0 ||
      tipo1 + tipo2 === 0
    ) {
      res.status(400).json({
        error:
          "Ingrese una cantidad entera no negativa para cada tipo y al menos una mayor que cero.",
      });
      return;
    }

    try {
      await InventarioEstampillasModel.updateOne(
        { _id: "existencias" },
        { $inc: { tipo1, tipo2 } },
        { upsert: true },
      );
      const existencias =
        await InventarioEstampillasModel.findById("existencias").lean();
      res.status(201).json(existencias);
    } catch (error: unknown) {
      manejarError(res, error);
    }
  },
);

app.post(
  "/api/estampillas/ventas",
  exigirRoles("JEFA_CIVIL", "OPERADOR_ESTAMPILLAS"),
  async (req: Request, res: Response) => {
    if (!esRegistroValido(req.body) || !esRegistroValido(req.body.cliente)) {
      res.status(400).json({ error: "Ingrese los datos de la venta y el cliente." });
      return;
    }

    const { tipoEstampilla, cantidad, precioUnitario, cliente } = req.body;
    const camposCliente = ["cedula", "nombre", "telefono", "direccion"] as const;
    const clienteValidado: Record<(typeof camposCliente)[number], string> = {
      cedula: "",
      nombre: "",
      telefono: "",
      direccion: "",
    };

    for (const campo of camposCliente) {
      const valor = cliente[campo];
      if (typeof valor !== "string" || valor.trim().length === 0) {
        res.status(400).json({
          error: `Complete el campo "${campo}" del cliente.`,
        });
        return;
      }
      clienteValidado[campo] = valor.trim();
    }

    if (
      (tipoEstampilla !== "tipo1" && tipoEstampilla !== "tipo2") ||
      typeof cantidad !== "number" ||
      !Number.isSafeInteger(cantidad) ||
      cantidad <= 0 ||
      typeof precioUnitario !== "number" ||
      !Number.isFinite(precioUnitario) ||
      precioUnitario <= 0 ||
      Math.abs(precioUnitario * 100 - Math.round(precioUnitario * 100)) >
        0.000001
    ) {
      res.status(400).json({
        error:
          "Seleccione un tipo válido e ingrese una cantidad entera y un precio mayor que cero con hasta dos decimales.",
      });
      return;
    }

    const total = Math.round(cantidad * precioUnitario * 100) / 100;
    if (!Number.isFinite(total) || total <= 0) {
      res.status(400).json({ error: "El total de la venta no es válido." });
      return;
    }

    try {
      const tasaBcv = await consultarTasaBcv();
      const totalBolivares =
        Math.round((total * tasaBcv.tasa + Number.EPSILON) * 100) / 100;
      if (!Number.isFinite(totalBolivares) || totalBolivares <= 0) {
        res.status(400).json({
          error: "El total convertido a bolívares no es válido.",
        });
        return;
      }

      const session = await mongoose.startSession();
      let ventaRegistrada: RegistroFlexible | undefined;
      try {
        await session.withTransaction(async () => {
          const resultado = await InventarioEstampillasModel.updateOne(
            {
              _id: "existencias",
              [tipoEstampilla]: { $gte: cantidad },
            },
            { $inc: { [tipoEstampilla]: -cantidad } },
            { session },
          );
          if (resultado.matchedCount === 0) {
            throw new ErrorSolicitud(
              "No hay existencias suficientes para completar esta venta.",
              409,
            );
          }

          const [venta] = await VentaEstampillaModel.create(
            [
              {
                tipoEstampilla,
                cantidad,
                precioUnitario,
                total,
                tasaBcv: tasaBcv.tasa,
                totalBolivares,
                fechaTasaBcv: tasaBcv.fechaActualizacion,
                cliente: clienteValidado,
              },
            ],
            { session },
          );
          ventaRegistrada = venta.toObject();
        });
      } finally {
        await session.endSession();
      }
      res.status(201).json(ventaRegistrada);
    } catch (error: unknown) {
      manejarError(res, error);
    }
  },
);

app.get(
  "/api/empleados",
  exigirRoles("JEFA_CIVIL"),
  async (req: Request, res: Response) => {
    try {
      const empleados = await EmpleadoModel.find(filtroActivo(req)).lean();
      const fechaHoy = obtenerFechaActual();
      res.json(
        await Promise.all(
          empleados.map(async (empleado) => ({
            ...empleado,
            estatus: await sincronizarEstatusVacaciones(empleado, fechaHoy),
          })),
        ),
      );
    } catch (error: unknown) {
      manejarError(res, error);
    }
  },
);

app.get(
  "/api/empleados/administracion",
  exigirRoles("JEFA_CIVIL"),
  async (_req: Request, res: Response) => {
    try {
      const empleados = await EmpleadoModel.find({})
        .sort({ nombreCompleto: 1 })
        .lean();
      const fechaHoy = obtenerFechaActual();
      res.json(
        await Promise.all(
          empleados.map(async (empleado) => ({
            id: String(empleado._id),
            cedula: empleado.cedula,
            nombreCompleto: empleado.nombreCompleto,
            cargo: empleado.cargo,
            estatus: await sincronizarEstatusVacaciones(empleado, fechaHoy),
            permisos: Array.isArray(empleado.permisos) ? empleado.permisos : [],
            vacacionesDesde: empleado.vacacionesDesde ?? "",
            vacacionesHasta: empleado.vacacionesHasta ?? "",
          })),
        ),
      );
    } catch (error: unknown) {
      manejarError(res, error);
    }
  },
);

app.get(
  "/api/empleados/estadisticas",
  exigirRoles("JEFA_CIVIL"),
  async (req: Request, res: Response) => {
    try {
      const empleados = await EmpleadoModel.find(filtroActivo(req))
        .select("_id cedula permisos")
        .lean();
      const registros = await AsistenciaEmpleadoModel.find({})
        .select("empleados")
        .lean();
      const conteos = new Map<
        string,
        { asistencias: number; inasistencias: number }
      >();

      for (const registro of registros) {
        if (!Array.isArray(registro.empleados)) {
          throw new Error("Se encontró un registro de asistencia inválido.");
        }
        for (const valor of registro.empleados) {
          const persona = leerPersonaAsistencia(valor);
          const conteo = conteos.get(persona.id) ?? {
            asistencias: 0,
            inasistencias: 0,
          };
          if (persona.presente) {
            conteo.asistencias += 1;
          } else {
            conteo.inasistencias += 1;
          }
          conteos.set(persona.id, conteo);
        }
      }

      res.json(
        empleados.map((empleado) => {
          const conteo = conteos.get(String(empleado._id));
          return {
            cedula: empleado.cedula,
            asistencias: conteo?.asistencias ?? 0,
            inasistencias: conteo?.inasistencias ?? 0,
            permisos: Array.isArray(empleado.permisos)
              ? empleado.permisos.length
              : 0,
          };
        }),
      );
    } catch (error: unknown) {
      manejarError(res, error);
    }
  },
);

app.post(
  "/api/empleados",
  exigirRoles("JEFA_CIVIL"),
  async (req: Request, res: Response) => {
    if (!esRegistroValido(req.body) || typeof req.body.cargo !== "string") {
      res.status(400).json({ error: "El cuerpo debe incluir el cargo del empleado." });
      return;
    }

    try {
      res.status(201).json(await EmpleadoModel.create(req.body));
    } catch (error: unknown) {
      manejarError(res, error);
    }
  },
);

app.post(
  "/api/empleados/:id/permisos",
  exigirRoles("JEFA_CIVIL"),
  async (req: Request, res: Response) => {
    if (
      !mongoose.isValidObjectId(req.params.id) ||
      !esRegistroValido(req.body) ||
      !esFechaIso(req.body.fecha) ||
      typeof req.body.observacion !== "string" ||
      req.body.observacion.trim().length === 0 ||
      req.body.observacion.trim().length > 1000
    ) {
      res.status(400).json({
        error: "Indique una fecha y una observación de hasta 1000 caracteres.",
      });
      return;
    }

    try {
      const usuario = res.locals.usuarioAutenticado;
      if (usuario === undefined) {
        res.status(401).json({ error: "Autenticación requerida." });
        return;
      }
      const permiso = {
        fecha: req.body.fecha,
        observacion: req.body.observacion.trim(),
        registradoPor: usuario.nombreCompleto,
      };
      const empleado = await EmpleadoModel.findByIdAndUpdate(
        req.params.id,
        { $push: { permisos: permiso } },
        { new: true, runValidators: true },
      ).lean();
      if (empleado === null) {
        res.status(404).json({ error: "No se encontró el empleado." });
        return;
      }
      await aplicarPermisoEnAsistencia(
        permiso.fecha,
        String(empleado._id),
      );
      res.status(201).json({ ok: true });
    } catch (error: unknown) {
      manejarError(res, error);
    }
  },
);

app.patch(
  "/api/empleados/:id/vacaciones",
  exigirRoles("JEFA_CIVIL"),
  async (req: Request, res: Response) => {
    if (
      !mongoose.isValidObjectId(req.params.id) ||
      !esRegistroValido(req.body) ||
      !esFechaIso(req.body.desde) ||
      !esFechaIso(req.body.hasta) ||
      req.body.hasta < req.body.desde
    ) {
      res.status(400).json({
        error: "Indique un período de vacaciones válido.",
      });
      return;
    }

    try {
      const empleado = await EmpleadoModel.findById(req.params.id).lean();
      if (empleado === null) {
        res.status(404).json({ error: "No se encontró el empleado." });
        return;
      }
      const fechaHoy = obtenerFechaActual();
      const estatusActual = await sincronizarEstatusVacaciones(
        empleado,
        fechaHoy,
      );
      const estatusPrevio =
        estatusActual === "Vacaciones" &&
        typeof empleado.estatusPrevioVacaciones === "string"
          ? empleado.estatusPrevioVacaciones
          : estatusActual === "Vacaciones"
            ? "Activo"
            : estatusActual;
      const estatusVigente =
        fechaHoy >= req.body.desde && fechaHoy <= req.body.hasta
          ? "Vacaciones"
          : estatusPrevio;
      await EmpleadoModel.findByIdAndUpdate(
        req.params.id,
        {
          $set: {
            vacacionesDesde: req.body.desde,
            vacacionesHasta: req.body.hasta,
            estatusPrevioVacaciones: estatusPrevio,
            estatus: estatusVigente,
          },
        },
        { runValidators: true },
      ).exec();
      res.json({ ok: true, estatus: estatusVigente });
    } catch (error: unknown) {
      manejarError(res, error);
    }
  },
);

app.get(
  "/api/empleados/asistencia/:fecha",
  exigirRoles("JEFA_CIVIL"),
  async (req: Request, res: Response) => {
    if (
      !esFechaIso(req.params.fecha) ||
      req.params.fecha > obtenerFechaActual()
    ) {
      res.status(400).json({ error: "Indique una fecha válida." });
      return;
    }

    try {
      const registro = await AsistenciaEmpleadoModel.findOne({
        fecha: req.params.fecha,
      }).lean();
      const fechaSeleccionada = new Date(
        `${req.params.fecha}T00:00:00.000Z`,
      );
      const periodoCerrado =
        (await CierreGestionModel.exists({
          anio: fechaSeleccionada.getUTCFullYear(),
          trimestre: Math.floor(fechaSeleccionada.getUTCMonth() / 3) + 1,
        })) !== null;
      if (registro !== null) {
        const empleados = Array.isArray(registro.empleados)
          ? registro.empleados.map(leerPersonaAsistencia)
          : [];
        const excluidos = Array.isArray(registro.excluidos)
          ? registro.excluidos.map(leerPersonaAsistencia)
          : [];
        res.json({
          fecha: req.params.fecha,
          empleados,
          excluidos,
          registro,
          cerrado: periodoCerrado,
        });
        return;
      }

      const personal = await obtenerPersonalParaAsistencia(req.params.fecha);
      res.json({
        fecha: req.params.fecha,
        empleados: personal.empleados,
        excluidos: personal.excluidos,
        registro: null,
        cerrado: periodoCerrado,
      });
    } catch (error: unknown) {
      manejarError(res, error);
    }
  },
);

app.put(
  "/api/empleados/asistencia/:fecha",
  exigirRoles("JEFA_CIVIL"),
  async (req: Request, res: Response) => {
    if (
      !esFechaIso(req.params.fecha) ||
      !esRegistroValido(req.body) ||
      !esListaDeCadenas(req.body.presentes) ||
      new Set(req.body.presentes).size !== req.body.presentes.length
    ) {
      res.status(400).json({
        error: "Seleccione una lista válida de empleados presentes.",
      });
      return;
    }

    try {
      if (req.params.fecha > obtenerFechaActual()) {
        res.status(400).json({
          error: "No se puede registrar asistencia para una fecha futura.",
        });
        return;
      }
      const fechaSeleccionada = new Date(`${req.params.fecha}T00:00:00.000Z`);
      if (
        await CierreGestionModel.exists({
          anio: fechaSeleccionada.getUTCFullYear(),
          trimestre: Math.floor(fechaSeleccionada.getUTCMonth() / 3) + 1,
        })
      ) {
        res.status(409).json({
          error: "El trimestre de esta fecha ya está cerrado; no se puede modificar la asistencia.",
        });
        return;
      }

      const usuario = res.locals.usuarioAutenticado;
      if (usuario === undefined) {
        res.status(401).json({ error: "Autenticación requerida." });
        return;
      }

      const registroPrevio = await AsistenciaEmpleadoModel.findOne({
        fecha: req.params.fecha,
      }).lean();
      let personal: { empleados: PersonaAsistencia[]; excluidos: PersonaAsistencia[] };
      if (
        registroPrevio !== null &&
        Array.isArray(registroPrevio.empleados) &&
        Array.isArray(registroPrevio.excluidos)
      ) {
        personal = {
          empleados: registroPrevio.empleados.map(leerPersonaAsistencia),
          excluidos: registroPrevio.excluidos.map(leerPersonaAsistencia),
        };
      } else {
        personal = await obtenerPersonalParaAsistencia(req.params.fecha);
      }

      const presentes = new Set(req.body.presentes);
      const idsElegibles = new Set(personal.empleados.map((empleado) => empleado.id));
      if ([...presentes].some((id) => !idsElegibles.has(id))) {
        res.status(400).json({
          error: "La lista incluye un empleado que no forma parte de la asistencia.",
        });
        return;
      }

      const empleados = personal.empleados.map((empleado) => ({
        ...empleado,
        presente: presentes.has(empleado.id),
      }));
      const totalAsistencias = empleados.filter(
        (empleado) => empleado.presente,
      ).length;
      const datosAsistencia = {
        empleados,
        excluidos: personal.excluidos,
        totalElegibles: empleados.length,
        totalAsistencias,
        totalInasistencias: empleados.length - totalAsistencias,
        totalExcluidos: personal.excluidos.length,
        registradoPor: usuario.nombreCompleto,
      };
      const registro = await AsistenciaEmpleadoModel.findOneAndUpdate(
        { fecha: req.params.fecha },
        { $set: datosAsistencia, $setOnInsert: { fecha: req.params.fecha } },
        { upsert: true, new: true, runValidators: true },
      ).lean();
      res.json(registro);
    } catch (error: unknown) {
      manejarError(res, error);
    }
  },
);

app.get(
  "/api/empleados/asistencias",
  exigirRoles("JEFA_CIVIL"),
  async (req: Request, res: Response) => {
    const desde = req.query.desde;
    const hasta = req.query.hasta;
    if (
      !esFechaIso(desde) ||
      !esFechaIso(hasta) ||
      hasta < desde
    ) {
      res.status(400).json({ error: "Indique un rango de fechas válido." });
      return;
    }

    try {
      res.json(
        await AsistenciaEmpleadoModel.find({
          fecha: { $gte: desde, $lte: hasta },
        })
          .sort({ fecha: -1 })
          .lean(),
      );
    } catch (error: unknown) {
      manejarError(res, error);
    }
  },
);

app.get(
  "/api/cierres",
  exigirRoles("JEFA_CIVIL"),
  async (_req: Request, res: Response) => {
    try {
      res.json(
        await CierreGestionModel.find()
          .sort({ anio: -1, trimestre: -1 })
          .lean(),
      );
    } catch (error: unknown) {
      manejarError(res, error);
    }
  },
);

app.get(
  "/api/cierres/anual/:anio",
  exigirRoles("JEFA_CIVIL"),
  async (req: Request, res: Response) => {
    const anio = Number(req.params.anio);
    if (!Number.isInteger(anio) || anio < 1900 || anio > 9999) {
      res.status(400).json({ error: "Indique un año válido para el reporte anual." });
      return;
    }

    try {
      const cierres = await CierreGestionModel.find({ anio })
        .sort({ trimestre: 1 })
        .lean();
      const trimestrePorNumero = new Map(
        cierres.map((cierre) => [Number(cierre.trimestre), cierre]),
      );
      res.json({
        anio,
        trimestres: [1, 2, 3, 4].map(
          (trimestre) => trimestrePorNumero.get(trimestre) ?? null,
        ),
      });
    } catch (error: unknown) {
      manejarError(res, error);
    }
  },
);

app.get(
  "/api/cierres/:anio/:trimestre/registros",
  exigirRoles("JEFA_CIVIL"),
  async (req: Request, res: Response) => {
    const anio = Number(req.params.anio);
    const trimestre = Number(req.params.trimestre);
    if (
      !Number.isInteger(anio) ||
      anio < 1900 ||
      anio > 9999 ||
      ![1, 2, 3, 4].includes(trimestre)
    ) {
      res.status(400).json({ error: "Indique un año y trimestre válidos." });
      return;
    }

    try {
      const cierre = await CierreGestionModel.findOne({ anio, trimestre }).lean();
      if (cierre === null) {
        res.status(404).json({ error: "No existe un cierre para ese trimestre." });
        return;
      }

      const mesInicio = (trimestre - 1) * 3;
      const desde = new Date(Date.UTC(anio, mesInicio, 1));
      const hasta = new Date(Date.UTC(anio, mesInicio + 3, 1));
      const desdeTexto = desde.toISOString().slice(0, 10);
      const hastaTexto = hasta.toISOString().slice(0, 10);
      const filtroAtenciones: RegistroFlexible = {
        cerrado: true,
        $or: [
          { fecha: { $gte: desdeTexto, $lt: hastaTexto } },
          {
            fecha: { $exists: false },
            createdAt: { $gte: desde, $lt: hasta },
          },
        ],
      };
      const filtroCreacion: RegistroFlexible = {
        cerrado: true,
        createdAt: { $gte: desde, $lt: hasta },
      };
      const filtroAsistencia: RegistroFlexible = {
        cerrado: true,
        fecha: { $gte: desdeTexto, $lt: hastaTexto },
      };
      const atenciones = await AtencionModel.find(filtroAtenciones).lean();
      const bienes = await BienModel.find(filtroCreacion).lean();
      const empleados = await EmpleadoModel.find(filtroCreacion).lean();
      const asistencias = await AsistenciaEmpleadoModel.find(filtroAsistencia)
        .sort({ fecha: 1 })
        .lean();
      const estampillas = await VentaEstampillaModel.find(filtroCreacion)
        .sort({ createdAt: 1 })
        .lean();
      res.json({
        anio,
        trimestre,
        nombrePeriodo: cierre.nombrePeriodo,
        atenciones,
        bienes,
        empleados,
        asistencias,
        estampillas,
      });
    } catch (error: unknown) {
      manejarError(res, error);
    }
  },
);

app.post(
  "/api/cierres/trimestral",
  exigirRoles("JEFA_CIVIL"),
  async (req: Request, res: Response) => {
  if (
    !esRegistroValido(req.body) ||
    typeof req.body.anio !== "number" ||
    !Number.isInteger(req.body.anio) ||
    req.body.anio < 1900 ||
    req.body.anio > 9999 ||
    typeof req.body.trimestre !== "number" ||
    ![1, 2, 3, 4].includes(req.body.trimestre) ||
    typeof req.body.cerradoPor !== "string" ||
    req.body.cerradoPor.trim().length === 0 ||
    req.body.cerradoPor.trim().length > 160
  ) {
    res.status(400).json({
      error: "Indique un año, trimestre (1 a 4) y responsable de cierre válidos.",
      },
    );
    return;
  }

  const { anio, trimestre } = req.body;
  const cerradoPor = req.body.cerradoPor.trim();
  const mesInicio = (trimestre - 1) * 3;
  const desde = new Date(Date.UTC(anio, mesInicio, 1));
  const hasta = new Date(Date.UTC(anio, mesInicio + 3, 1));
  const desdeTexto = desde.toISOString().slice(0, 10);
  const hastaTexto = hasta.toISOString().slice(0, 10);
  const filtroPeriodoConFecha: RegistroFlexible = {
    cerrado: { $ne: true },
    $or: [
      { fecha: { $gte: desdeTexto, $lt: hastaTexto } },
      {
        fecha: { $exists: false },
        createdAt: { $gte: desde, $lt: hasta },
      },
    ],
  };
  const filtroPeriodoCreacion: RegistroFlexible = {
    cerrado: { $ne: true },
    createdAt: { $gte: desde, $lt: hasta },
  };
  const filtroPeriodoAsistencia: RegistroFlexible = {
    cerrado: { $ne: true },
    fecha: { $gte: desdeTexto, $lt: hastaTexto },
  };
  const roman = ["I", "II", "III", "IV"][trimestre - 1];
  const nombrePeriodo = `${roman} Trimestre ${anio}`;
  const fechaCierre = new Date().toISOString();
  let session: Awaited<ReturnType<typeof mongoose.startSession>> | null = null;

  try {
    session = await mongoose.startSession();
    let acta: RegistroFlexible | undefined;
    await session.withTransaction(async () => {
      const atenciones = await AtencionModel.find(filtroPeriodoConFecha)
        .session(session)
        .lean();
      const bienes = await BienModel.find(filtroPeriodoCreacion)
        .session(session)
        .lean();
      const empleados = await EmpleadoModel.find(filtroPeriodoCreacion)
        .session(session)
        .lean();
      const asistencias = await AsistenciaEmpleadoModel.find(
        filtroPeriodoAsistencia,
      )
        .session(session)
        .lean();
      const ventas = await VentaEstampillaModel.find(filtroPeriodoCreacion)
        .session(session)
        .lean();

      const personasAtendidas = atenciones.reduce((total, registro) => {
        if (registro.tipoRegistro === "ciudadano") return total + 1;
        return total +
          (typeof registro.cantidadAsistentes === "number"
            ? registro.cantidadAsistentes
            : 0);
      }, 0);
      const totalHijos = empleados.reduce(
        (total, registro) =>
          total + (Array.isArray(registro.hijos) ? registro.hijos.length : 0),
        0,
      );
      const totalIngresos = ventas.reduce(
        (total, venta) =>
          total + (typeof venta.total === "number" ? venta.total : 0),
        0,
      );
      const totales = {
        atenciones: {
          registros: atenciones.length,
          ciudadanos: atenciones.filter(
            (registro) => registro.tipoRegistro === "ciudadano",
          ).length,
          actividadesInstitucionales: atenciones.filter(
            (registro) => registro.tipoRegistro === "institucion",
          ).length,
          personasAtendidas,
        },
        bienes: {
          total: bienes.length,
          mobiliario: bienes.filter(
            (registro) => registro.tipoBien === "mobiliario",
          ).length,
          tecnologico: bienes.filter(
            (registro) => registro.tipoBien === "tecnologico",
          ).length,
        },
        empleados: {
          total: empleados.length,
          conHijos: empleados.filter((registro) => registro.tieneHijos === true)
            .length,
          totalHijos,
          diasConAsistencia: asistencias.length,
          asistencias: asistencias.reduce(
            (total, registro) =>
              total +
              (typeof registro.totalAsistencias === "number"
                ? registro.totalAsistencias
                : 0),
            0,
          ),
          inasistencias: asistencias.reduce(
            (total, registro) =>
              total +
              (typeof registro.totalInasistencias === "number"
                ? registro.totalInasistencias
                : 0),
            0,
          ),
          excluidos: asistencias.reduce(
            (total, registro) =>
              total +
              (typeof registro.totalExcluidos === "number"
                ? registro.totalExcluidos
                : 0),
            0,
          ),
        },
        estampillas: {
          ventas: ventas.length,
          unidadesVendidas: ventas.reduce(
            (total, venta) =>
              total +
              (typeof venta.cantidad === "number" ? venta.cantidad : 0),
            0,
          ),
          ingresos: Number(totalIngresos.toFixed(2)),
          tipo1: ventas
            .filter((venta) => venta.tipoEstampilla === "tipo1")
            .reduce(
              (total, venta) =>
                total +
                (typeof venta.cantidad === "number" ? venta.cantidad : 0),
              0,
            ),
          tipo2: ventas
            .filter((venta) => venta.tipoEstampilla === "tipo2")
            .reduce(
              (total, venta) =>
                total +
                (typeof venta.cantidad === "number" ? venta.cantidad : 0),
              0,
            ),
        },
      };

      const [cierre] = await CierreGestionModel.create(
        [
          {
            anio,
            trimestre,
            nombrePeriodo,
            fechaCierre,
            cerradoPor,
            totales,
          },
        ],
        { session },
      );
      acta = cierre.toObject();

      await AtencionModel.updateMany(
        filtroPeriodoConFecha,
        { $set: { cerrado: true } },
      ).session(session);
      await BienModel.updateMany(filtroPeriodoCreacion, {
        $set: { cerrado: true },
      }).session(session);
      await EmpleadoModel.updateMany(filtroPeriodoCreacion, {
        $set: { cerrado: true },
      }).session(session);
      await AsistenciaEmpleadoModel.updateMany(filtroPeriodoAsistencia, {
        $set: { cerrado: true },
      }).session(session);
      await VentaEstampillaModel.updateMany(filtroPeriodoCreacion, {
        $set: { cerrado: true },
      }).session(session);
    });

    if (acta === undefined) {
      throw new Error("No se pudo completar el acta del cierre trimestral.");
    }
    res.status(201).json(acta);
  } catch (error: unknown) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === 11000
    ) {
      manejarError(
        res,
        new ErrorSolicitud("Ese trimestre ya tiene un cierre guardado.", 409),
      );
    } else {
      manejarError(res, error);
    }
  } finally {
    if (session !== null) await session.endSession();
  }
});

async function inicializarAdmin(): Promise<void> {
  const adminExistente = await UsuarioModel.exists({ rol: "ADMIN" });
  if (adminExistente !== null) return;

  const password = process.env.ADMIN_INITIAL_PASSWORD ?? "admin";
  await UsuarioModel.create({
    username: "admin",
    password: await hashearPassword(password),
    nombreCompleto: "Administrador del Sistema",
    rol: "ADMIN",
    activo: true,
  });
  console.warn(
    "Se creó el usuario administrador inicial con la contraseña predeterminada. Cámbiela antes de usar el sistema en producción.",
  );
}

let serviciosListos: Promise<void> | undefined;

function asegurarServicios(): Promise<void> {
  if (mongoose.connection.readyState === 1) return Promise.resolve();
  if (serviciosListos === undefined) {
    const inicializacion = (async () => {
      await conectarDB();
      await inicializarAdmin();
    })();
    serviciosListos = inicializacion.then(
      () => {
        serviciosListos = undefined;
      },
      (error: unknown) => {
        serviciosListos = undefined;
        throw error;
      },
    );
  }
  return serviciosListos;
}

const raizProyecto = process.cwd();
const paginasPublicas = new Set([
  "index.html",
  "login.html",
  "atencion-ciudadano.html",
  "control-bienes.html",
  "control-estampillas.html",
  "empleados.html",
  "seguridad.html",
]);

app.use("/assets", express.static(path.join(raizProyecto, "assets")));
app.use("/dist", express.static(path.join(raizProyecto, "dist")));

app.get("/", (_req: Request, res: Response) => {
  res.sendFile(path.join(raizProyecto, "index.html"));
});

app.get("/:pagina", (req: Request, res: Response) => {
  if (paginasPublicas.has(req.params.pagina)) {
    res.sendFile(path.join(raizProyecto, req.params.pagina));
    return;
  }
  res.sendStatus(404);
});

export async function iniciarServidor(): Promise<void> {
  await asegurarServicios();
  const port = Number(process.env.PORT) || 3000;
  const servidor = app.listen(port, () => {
    console.info(`Servidor API escuchando en el puerto ${port}.`);
  });
  servidor.on("error", (error: NodeJS.ErrnoException) => {
    if (error.code === "EADDRINUSE") {
      console.error(
        `El puerto ${port} ya está ocupado. Usa la instancia existente o libera ese puerto antes de iniciar otra.`,
      );
    } else {
      console.error(`No se pudo abrir el puerto ${port}: ${error.message}`);
    }

    void mongoose.disconnect().then(
      () => {
        process.exitCode = 1;
      },
      (disconnectError: unknown) => {
        const mensaje =
          disconnectError instanceof Error
            ? disconnectError.message
            : String(disconnectError);
        console.error(`No se pudo cerrar MongoDB: ${mensaje}`);
        process.exitCode = 1;
      },
    );
  });
}

export default app;
