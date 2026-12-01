// Reglas de cuentas compartidas por cliente y servidor (sin dependencias de Node).
import { z } from "zod";

/** Mínimo 8 caracteres, al menos una letra y un número. */
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_RULE_TEXT = "Mínimo 8 caracteres, con al menos una letra y un número";

export const passwordSchema = z
  .string()
  .min(PASSWORD_MIN_LENGTH, PASSWORD_RULE_TEXT)
  .max(200)
  .refine((v) => /[A-Za-z]/.test(v) && /\d/.test(v), PASSWORD_RULE_TEXT);

/**
 * Nombre de usuario para iniciar sesión. Se guarda tal cual lo escribe el usuario: no se
 * normaliza a minúsculas, así que "Ana" y "ana" serían cuentas distintas.
 */
export const usernameSchema = z
  .string()
  .trim()
  .min(3, "Mínimo 3 caracteres")
  .max(30, "Máximo 30 caracteres")
  .regex(/^[A-Za-z0-9._-]+$/, "Solo letras, números, punto, guion y guion bajo");
