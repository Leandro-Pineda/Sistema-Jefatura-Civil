import type {
  ExistenciasEstampillas,
  NuevaVentaEstampilla,
  TasaBcv,
  VentaEstampilla,
} from "../models/control-estampillas/tiposEstampillas.js";
import type {
  EstadisticaEmpleado,
  PermisoEmpleado,
} from "../models/empleados/tiposEmpleados.js";
import { AuthService } from "./authService.js";

const API_BASE_URL = "/api";

export type RecursoApi = "atenciones" | "bienes" | "empleados";

function esObjeto(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function obtenerMensajeError(response: Response): Promise<string> {
  const cuerpo: unknown = await response.json().catch(() => undefined);
  if (esObjeto(cuerpo) && typeof cuerpo.error === "string") {
    return cuerpo.error;
  }
  if (esObjeto(cuerpo) && typeof cuerpo.mensaje === "string") {
    return cuerpo.mensaje;
  }
  return `La solicitud falló (${response.status} ${response.statusText}).`;
}

async function solicitarJson(
  recurso: string,
  opciones?: RequestInit,
): Promise<unknown> {
  const headers = new Headers(opciones?.headers);
  const token = AuthService.obtenerToken();
  if (token !== null) headers.set("Authorization", `Bearer ${token}`);
  const response = await fetch(`${API_BASE_URL}/${recurso}`, {
    ...opciones,
    headers,
  });
  if (response.status === 401) {
    AuthService.cerrarSesion();
    throw new Error("La sesión expiró. Inicie sesión nuevamente.");
  }
  if (!response.ok) {
    throw new Error(await obtenerMensajeError(response));
  }
  return response.json();
}

export async function obtenerRegistros(
  recurso: RecursoApi,
): Promise<unknown[]> {
  const registros = await solicitarJson(recurso);
  if (!Array.isArray(registros)) {
    throw new Error(`La respuesta de /${recurso} no es una lista de registros.`);
  }
  return registros;
}

export async function guardarRegistro(
  recurso: RecursoApi,
  registro: Record<string, unknown>,
): Promise<unknown> {
  return solicitarJson(recurso, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(registro),
  });
}

export async function obtenerMonitoreosBienes(): Promise<unknown[]> {
  const monitoreos = await solicitarJson("bienes/monitoreos");
  if (!Array.isArray(monitoreos)) {
    throw new Error("La respuesta de /bienes/monitoreos no es una lista.");
  }
  return monitoreos;
}

export async function registrarMonitoreoBien(
  bienId: string,
  datos: {
    ubicacion: string;
    estadoFisico: string;
    funcionarioAsignado: string;
    observacion: string;
  },
): Promise<unknown> {
  return solicitarJson(
    `bienes/${encodeURIComponent(bienId)}/monitoreos`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(datos),
    },
  );
}

export async function obtenerEmpleadosAdministracion(): Promise<unknown[]> {
  const empleados = await solicitarJson("empleados/administracion");
  if (!Array.isArray(empleados)) {
    throw new Error(
      "La respuesta de /empleados/administracion no es una lista de empleados.",
    );
  }
  return empleados;
}

export async function obtenerEstadisticasEmpleados(): Promise<EstadisticaEmpleado[]> {
  const respuesta = await solicitarJson("empleados/estadisticas");
  if (!Array.isArray(respuesta)) {
    throw new Error(
      "La respuesta de /empleados/estadisticas no es una lista de empleados.",
    );
  }
  return respuesta.map((valor): EstadisticaEmpleado => {
    if (
      !esObjeto(valor) ||
      typeof valor.cedula !== "string" ||
      typeof valor.asistencias !== "number" ||
      typeof valor.permisos !== "number" ||
      typeof valor.inasistencias !== "number"
    ) {
      throw new Error("La API devolvió estadísticas de empleado inválidas.");
    }
    return {
      cedula: valor.cedula,
      asistencias: valor.asistencias,
      permisos: valor.permisos,
      inasistencias: valor.inasistencias,
    };
  });
}

export async function registrarPermisoEmpleado(
  empleadoId: string,
  permiso: Pick<PermisoEmpleado, "fecha" | "observacion">,
): Promise<void> {
  await solicitarJson(`empleados/${encodeURIComponent(empleadoId)}/permisos`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(permiso),
  });
}

export async function actualizarVacacionesEmpleado(
  empleadoId: string,
  vacaciones: { desde: string; hasta: string },
): Promise<void> {
  await solicitarJson(
    `empleados/${encodeURIComponent(empleadoId)}/vacaciones`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(vacaciones),
    },
  );
}

export async function obtenerEstadoAsistencia(
  fecha: string,
): Promise<unknown> {
  return solicitarJson(`empleados/asistencia/${encodeURIComponent(fecha)}`);
}

export async function guardarAsistencia(
  fecha: string,
  presentes: readonly string[],
): Promise<unknown> {
  return solicitarJson(`empleados/asistencia/${encodeURIComponent(fecha)}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ presentes }),
  });
}

export async function obtenerReporteAsistencias(
  desde: string,
  hasta: string,
): Promise<unknown[]> {
  const query = new URLSearchParams({ desde, hasta });
  const asistencias = await solicitarJson(`empleados/asistencias?${query}`);
  if (!Array.isArray(asistencias)) {
    throw new Error("La respuesta de /empleados/asistencias no es una lista.");
  }
  return asistencias;
}

export async function obtenerEstadoEstampillas(): Promise<unknown> {
  return solicitarJson("estampillas");
}

export async function obtenerTasaBcv(): Promise<TasaBcv> {
  const respuesta = await solicitarJson("estampillas/tasa-bcv");
  if (
    typeof respuesta !== "object" ||
    respuesta === null ||
    !("tasa" in respuesta) ||
    typeof respuesta.tasa !== "number" ||
    !Number.isFinite(respuesta.tasa) ||
    respuesta.tasa <= 0 ||
    !("fechaActualizacion" in respuesta) ||
    typeof respuesta.fechaActualizacion !== "string" ||
    Number.isNaN(Date.parse(respuesta.fechaActualizacion))
  ) {
    throw new Error("La API devolvió una tasa BCV inválida.");
  }
  return {
    tasa: respuesta.tasa,
    fechaActualizacion: respuesta.fechaActualizacion,
  };
}

export async function registrarExistenciasEstampillas(
  existencias: ExistenciasEstampillas,
): Promise<unknown> {
  return solicitarJson("estampillas/existencias", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(existencias),
  });
}

export async function registrarVentaEstampilla(
  venta: NuevaVentaEstampilla,
): Promise<unknown> {
  return solicitarJson("estampillas/ventas", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(venta),
  });
}

export async function obtenerCierresGestion(): Promise<unknown[]> {
  const cierres = await solicitarJson("cierres");
  if (!Array.isArray(cierres)) {
    throw new Error("La respuesta de /cierres no es una lista de cierres.");
  }
  return cierres;
}

export async function obtenerReporteAnual(anio: number): Promise<unknown> {
  return solicitarJson(`cierres/anual/${encodeURIComponent(String(anio))}`);
}

export async function ejecutarCierreTrimestral(datos: {
  anio: number;
  trimestre: number;
  cerradoPor: string;
}): Promise<unknown> {
  return solicitarJson("cierres/trimestral", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(datos),
  });
}

export async function obtenerRegistrosCierre(
  anio: number,
  trimestre: number,
): Promise<unknown> {
  return solicitarJson(
    `cierres/${encodeURIComponent(String(anio))}/${encodeURIComponent(String(trimestre))}/registros`,
  );
}
