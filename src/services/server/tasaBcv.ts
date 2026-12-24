import type { TasaBcv } from "../../models/control-estampillas/tiposEstampillas.js";

const URL_TASA_OFICIAL = "https://ve.dolarapi.com/v1/dolares/oficial";
const TIEMPO_LIMITE_MS = 8000;

interface RespuestaTasaOficial {
  moneda: string;
  fuente: string;
  promedio: number;
  fechaActualizacion: string;
}

function esRespuestaTasaOficial(
  valor: unknown,
): valor is RespuestaTasaOficial {
  if (typeof valor !== "object" || valor === null || Array.isArray(valor)) {
    return false;
  }
  const respuesta = valor as Record<string, unknown>;
  return (
    respuesta.moneda === "USD" &&
    respuesta.fuente === "oficial" &&
    typeof respuesta.promedio === "number" &&
    Number.isFinite(respuesta.promedio) &&
    respuesta.promedio > 0 &&
    typeof respuesta.fechaActualizacion === "string" &&
    !Number.isNaN(Date.parse(respuesta.fechaActualizacion))
  );
}

export async function consultarTasaBcv(): Promise<TasaBcv> {
  const controlador = new AbortController();
  const temporizador = setTimeout(
    () => controlador.abort(),
    TIEMPO_LIMITE_MS,
  );
  let respuesta: Response;
  try {
    respuesta = await fetch(URL_TASA_OFICIAL, {
      headers: { Accept: "application/json" },
      signal: controlador.signal,
    });
  } catch (error: unknown) {
    clearTimeout(temporizador);
    if (controlador.signal.aborted) {
      throw new Error("La consulta de la tasa BCV excedió el tiempo de espera.");
    }
    const mensaje = error instanceof Error ? error.message : String(error);
    throw new Error(`No se pudo consultar la tasa BCV: ${mensaje}`);
  }

  if (!respuesta.ok) {
    clearTimeout(temporizador);
    throw new Error(
      `El proveedor de tasa BCV respondió con HTTP ${respuesta.status}.`,
    );
  }

  let datos: unknown;
  try {
    datos = await respuesta.json();
  } catch (error: unknown) {
    if (controlador.signal.aborted) {
      throw new Error("La consulta de la tasa BCV excedió el tiempo de espera.");
    }
    const mensaje = error instanceof Error ? error.message : String(error);
    throw new Error(`La respuesta de tasa BCV no es JSON válido: ${mensaje}`);
  } finally {
    clearTimeout(temporizador);
  }
  if (!esRespuestaTasaOficial(datos)) {
    throw new Error("El proveedor devolvió datos de tasa oficial inválidos.");
  }

  return {
    tasa: datos.promedio,
    fechaActualizacion: datos.fechaActualizacion,
  };
}
