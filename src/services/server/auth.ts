import {
  createHmac,
  randomBytes,
  scrypt as scryptCallback,
  timingSafeEqual,
} from "node:crypto";
import type { RequestHandler } from "express";
import { UsuarioModel, type RolUsuario } from "./schemas.js";

const LONGITUD_HASH = 64;
const DURACION_SESION_MS = 8 * 60 * 60 * 1000;

interface ClaimsSesion {
  sub: string;
  exp: number;
}

export interface UsuarioAutenticado {
  id: string;
  username: string;
  nombreCompleto: string;
  rol: RolUsuario;
}

declare global {
  namespace Express {
    interface Locals {
      usuarioAutenticado?: UsuarioAutenticado;
    }
  }
}

let secretoSesion: Buffer | undefined;

function obtenerSecretoSesion(): Buffer {
  if (secretoSesion !== undefined) return secretoSesion;

  const configurado = process.env.AUTH_SECRET;
  if (configurado) {
    if (Buffer.byteLength(configurado) < 32) {
      throw new Error("AUTH_SECRET debe tener al menos 32 bytes.");
    }
    secretoSesion = Buffer.from(configurado);
  } else {
    if (process.env.VERCEL === "1") {
      throw new Error(
        "AUTH_SECRET debe configurarse en las variables de entorno de Vercel para mantener las sesiones.",
      );
    }
    secretoSesion = randomBytes(32);
    console.warn(
      "AUTH_SECRET no está configurado; las sesiones finalizarán al reiniciar el servidor.",
    );
  }
  return secretoSesion;
}

function derivarHash(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scryptCallback(password, salt, LONGITUD_HASH, (error, resultado) => {
      if (error) {
        reject(error);
      } else {
        resolve(resultado as Buffer);
      }
    });
  });
}

export async function hashearPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const hash = await derivarHash(password, salt);
  return `scrypt$${salt.toString("hex")}$${hash.toString("hex")}`;
}

export async function verificarPassword(
  password: string,
  valorGuardado: string,
): Promise<boolean> {
  const [algoritmo, saltHex, hashHex] = valorGuardado.split("$");
  if (
    algoritmo !== "scrypt" ||
    saltHex === undefined ||
    hashHex === undefined ||
    !/^[0-9a-f]{32}$/i.test(saltHex) ||
    !/^[0-9a-f]{128}$/i.test(hashHex)
  ) {
    return false;
  }

  const esperado = Buffer.from(hashHex, "hex");
  const obtenido = await derivarHash(password, Buffer.from(saltHex, "hex"));
  return timingSafeEqual(esperado, obtenido);
}

export function crearTokenSesion(idUsuario: string): string {
  const claims: ClaimsSesion = {
    sub: idUsuario,
    exp: Date.now() + DURACION_SESION_MS,
  };
  const payload = Buffer.from(JSON.stringify(claims)).toString("base64url");
  const firma = createHmac("sha256", obtenerSecretoSesion())
    .update(payload)
    .digest("base64url");
  return `${payload}.${firma}`;
}

function leerClaims(token: string): ClaimsSesion | null {
  const [payload, firma, extra] = token.split(".");
  if (!payload || !firma || extra !== undefined) return null;

  const firmaEsperada = createHmac("sha256", obtenerSecretoSesion())
    .update(payload)
    .digest();
  let firmaRecibida: Buffer;
  try {
    firmaRecibida = Buffer.from(firma, "base64url");
  } catch {
    return null;
  }
  if (
    firmaRecibida.length !== firmaEsperada.length ||
    !timingSafeEqual(firmaRecibida, firmaEsperada)
  ) {
    return null;
  }

  try {
    const claims: unknown = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8"),
    );
    if (
      typeof claims === "object" &&
      claims !== null &&
      "sub" in claims &&
      typeof claims.sub === "string" &&
      "exp" in claims &&
      typeof claims.exp === "number" &&
      claims.exp > Date.now()
    ) {
      return { sub: claims.sub, exp: claims.exp };
    }
  } catch {
    return null;
  }
  return null;
}

export const autenticarSolicitud: RequestHandler = (req, res, next) => {
  const autorizacion = req.get("authorization");
  const token =
    autorizacion?.startsWith("Bearer ") === true
      ? autorizacion.slice("Bearer ".length)
      : "";
  const claims = leerClaims(token);
  if (claims === null) {
    res.status(401).json({ ok: false, mensaje: "Sesión inválida o vencida." });
    return;
  }

  void UsuarioModel.findOne({ _id: claims.sub, activo: true })
    .select("username nombreCompleto rol")
    .lean()
    .then((usuario) => {
      if (usuario === null) {
        res.status(401).json({ ok: false, mensaje: "Sesión inválida o vencida." });
        return;
      }
      res.locals.usuarioAutenticado = {
        id: String(usuario._id),
        username: usuario.username,
        nombreCompleto: usuario.nombreCompleto,
        rol: usuario.rol,
      };
      next();
    })
    .catch((error: unknown) => {
      const mensaje = error instanceof Error ? error.message : String(error);
      console.error(`No se pudo validar la sesión: ${mensaje}`);
      res.status(500).json({ ok: false, mensaje: "No se pudo validar la sesión." });
    });
};

export function exigirRoles(...roles: readonly RolUsuario[]): RequestHandler {
  return (_req, res, next) => {
    const usuario = res.locals.usuarioAutenticado;
    if (usuario === undefined) {
      res.status(401).json({ ok: false, mensaje: "Autenticación requerida." });
      return;
    }
    if (usuario.rol !== "ADMIN" && !roles.includes(usuario.rol)) {
      res.status(403).json({ ok: false, mensaje: "No tiene permiso para esta acción." });
      return;
    }
    next();
  };
}
