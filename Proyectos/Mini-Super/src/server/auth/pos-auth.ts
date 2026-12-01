// Sesiones y contraseñas del POS (usuario + contraseña, sin NextAuth).
import { createHash, randomBytes } from "crypto";
import bcrypt from "bcryptjs";

import { env } from "~/env";
import { db } from "~/server/db";

export const SESSION_COOKIE = "minisuper_session";
const SESSION_HOURS = 12;
const BCRYPT_ROUNDS = 10;

export const sha256 = (value: string) =>
  createHash("sha256").update(value).digest("hex");

export const hashPassword = (plain: string) => bcrypt.hash(plain, BCRYPT_ROUNDS);
export const verifyPassword = (plain: string, hash: string) => bcrypt.compare(plain, hash);

/** Hash de relleno: se compara en los logins fallidos para tardar lo mismo y no revelar si el usuario existe. */
export const DUMMY_HASH = bcrypt.hashSync("dummy-password-not-used", BCRYPT_ROUNDS);

const readCookie = (cookieHeader: string | null, name: string): string | null => {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return decodeURIComponent(rest.join("=")) || null;
  }
  return null;
};

/** Resuelve el usuario de la sesión a partir de la cabecera Cookie (null si no hay sesión válida). */
export async function resolvePosSession(cookieHeader: string | null) {
  const token = readCookie(cookieHeader, SESSION_COOKIE);
  if (!token) return { user: null, token: null };

  const session = await db.posSession.findUnique({
    where: { tokenHash: sha256(token) },
    include: { user: true },
  });
  if (!session || session.expiresAt < new Date() || session.user.deletedAt) {
    return { user: null, token: null };
  }
  return { user: session.user, token };
}

const cookieFlags = () =>
  `Path=/; HttpOnly; SameSite=Lax${env.NODE_ENV === "production" ? "; Secure" : ""}`;

/**
 * Crea una sesión en BD y devuelve el valor de la cookie (Set-Cookie). Solo se guarda el hash del token.
 * La cookie se envía con `resHeaders` de tRPC: `cookies()` de Next no llega en respuestas en streaming.
 */
export async function createPosSession(userId: string): Promise<string> {
  // Limpieza de sesiones vencidas para no acumular filas
  await db.posSession.deleteMany({ where: { expiresAt: { lt: new Date() } } });

  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_HOURS * 60 * 60 * 1000);
  await db.posSession.create({
    data: { tokenHash: sha256(token), userId, expiresAt },
  });

  return `${SESSION_COOKIE}=${token}; ${cookieFlags()}; Expires=${expiresAt.toUTCString()}`;
}

/** Cookie que borra la sesión del navegador. */
export const clearSessionCookie = () =>
  `${SESSION_COOKIE}=; ${cookieFlags()}; Expires=Thu, 01 Jan 1970 00:00:00 GMT`;

export async function destroyPosSession(token: string | null) {
  if (token) {
    await db.posSession.deleteMany({ where: { tokenHash: sha256(token) } });
  }
}
