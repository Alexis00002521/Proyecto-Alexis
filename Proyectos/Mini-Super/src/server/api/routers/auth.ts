import { randomInt } from "crypto";
import { TRPCError } from "@trpc/server";
import { z } from "zod";

import { passwordSchema } from "~/lib/account-rules";
import {
  adminProcedure,
  createTRPCRouter,
  publicProcedure,
} from "~/server/api/trpc";
import {
  clearSessionCookie,
  createPosSession,
  destroyPosSession,
  DUMMY_HASH,
  hashPassword,
  verifyPassword,
} from "~/server/auth/pos-auth";
import { sendAdminResetCodeEmail } from "~/server/mail";

const CODE_TTL_MS = 10 * 60 * 1000;
const CODE_MAX_ATTEMPTS = 3;
const CODE_WINDOW_MS = 15 * 60 * 1000;
const CODE_MAX_PER_WINDOW = 3;

const GENERIC_CODE_MSG = "Si los datos son correctos, recibirás un código en tu correo.";
const SELLER_REQUEST_MSG = "Tu solicitud fue enviada al administrador.";
const INVALID_CODE_MSG = "Código inválido o expirado";

const invalidCode = () => new TRPCError({ code: "BAD_REQUEST", message: INVALID_CODE_MSG });

export const authRouter = createTRPCRouter({
  /** Inicio de sesión del POS. Mensaje genérico: no revela si el usuario existe. */
  login: publicProcedure
    .input(
      z.object({
        username: z.string().min(1).max(64),
        password: z.string().min(1).max(200),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.db.user.findUnique({
        where: { username: input.username },
      });

      // Se verifica siempre (aunque el usuario no exista) para que el tiempo de respuesta sea parecido
      const passwordOk = await verifyPassword(
        input.password,
        user?.passwordHash ?? DUMMY_HASH,
      );

      if (!user?.passwordHash || !passwordOk || user.deletedAt) {
        console.warn("[auth] login rechazado");
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "Usuario o contraseña incorrectos",
        });
      }
      if (user.isSuspended) {
        console.warn(`[auth] login de cuenta suspendida userId=${user.id}`);
        throw new TRPCError({ code: "FORBIDDEN", message: "Tu cuenta está suspendida" });
      }

      const setCookie = await createPosSession(user.id);
      ctx.resHeaders.append("set-cookie", setCookie);
      console.info(`[auth] inicio de sesión userId=${user.id} rol=${user.role}`);
      return { role: user.role };
    }),

  logout: publicProcedure.mutation(async ({ ctx }) => {
    await destroyPosSession(ctx.posSessionToken);
    ctx.resHeaders.append("set-cookie", clearSessionCookie());
    return { ok: true };
  }),

  // ───────────── Vendedores: solicitud al administrador ─────────────

  /** Crea una solicitud PENDIENTE para un vendedor (sin duplicar). Siempre responde igual. */
  requestSellerReset: publicProcedure
    .input(z.object({ username: z.string().min(1).max(64) }))
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.db.user.findUnique({
        where: { username: input.username },
      });

      if (user?.role === "SELLER" && !user.deletedAt) {
        const pending = await ctx.db.passwordResetRequest.findFirst({
          where: { usuarioId: user.id, estado: "PENDIENTE" },
        });
        if (pending) {
          console.info(`[auth] solicitud ya pendiente userId=${user.id}`);
        } else {
          await ctx.db.passwordResetRequest.create({ data: { usuarioId: user.id } });
          console.info(`[auth] nueva solicitud de contraseña userId=${user.id}`);
        }
      }
      return { message: SELLER_REQUEST_MSG };
    }),

  /** Solicitudes pendientes para el panel del administrador. */
  pendingRequests: adminProcedure.query(async ({ ctx }) => {
    const requests = await ctx.db.passwordResetRequest.findMany({
      where: { estado: "PENDIENTE" },
      include: { usuario: { select: { id: true, name: true, username: true } } },
      orderBy: { fechaCreacion: "asc" },
    });
    return requests.map((r) => ({
      id: r.id,
      userName: r.usuario.name,
      username: r.usuario.username ?? "",
      createdAt: r.fechaCreacion.toISOString(),
    }));
  }),

  /** Contador para el aviso del administrador. */
  pendingRequestCount: adminProcedure.query(({ ctx }) =>
    ctx.db.passwordResetRequest.count({ where: { estado: "PENDIENTE" } }),
  ),

  /** Asigna una contraseña temporal al vendedor, marca la solicitud como atendida y cierra sus sesiones. */
  assignTempPassword: adminProcedure
    .input(z.object({ requestId: z.string(), password: passwordSchema }))
    .mutation(async ({ ctx, input }) => {
      const request = await ctx.db.passwordResetRequest.findUnique({
        where: { id: input.requestId },
      });
      if (request?.estado !== "PENDIENTE") {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Solicitud no encontrada o ya atendida",
        });
      }

      const passwordHash = await hashPassword(input.password);
      await ctx.db.$transaction([
        ctx.db.user.update({
          where: { id: request.usuarioId },
          data: { passwordHash },
        }),
        ctx.db.posSession.deleteMany({ where: { userId: request.usuarioId } }),
        ctx.db.passwordResetRequest.update({
          where: { id: request.id },
          data: { estado: "ATENDIDA", fechaAtencion: new Date() },
        }),
      ]);
      console.info(`[auth] contraseña temporal asignada requestId=${request.id}`);
      return { message: "Contraseña temporal asignada" };
    }),

  markRequestAttended: adminProcedure
    .input(z.object({ requestId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const result = await ctx.db.passwordResetRequest.updateMany({
        where: { id: input.requestId, estado: "PENDIENTE" },
        data: { estado: "ATENDIDA", fechaAtencion: new Date() },
      });
      if (result.count === 0) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Solicitud no encontrada o ya atendida",
        });
      }
      return { message: "Solicitud marcada como atendida" };
    }),

  // ───────────── Administradores: código por correo ─────────────

  /**
   * Genera un código de 6 dígitos y lo envía al correo REGISTRADO del administrador.
   * El correo escrito debe coincidir con el registrado: si no, no se envía nada (así un tercero
   * no puede recibir el código de una cuenta ajena). La respuesta es siempre la misma.
   */
  requestAdminCode: publicProcedure
    .input(
      z.object({
        username: z.string().min(1).max(64),
        email: z.string().trim().email("Correo no válido").max(200),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.db.user.findUnique({
        where: { username: input.username },
      });

      const eligible =
        !!user &&
        user.role === "ADMIN" &&
        !user.deletedAt &&
        !user.isSuspended &&
        !!user.email &&
        user.email.toLowerCase() === input.email.toLowerCase();

      if (eligible) {
        const recent = await ctx.db.adminResetCode.count({
          where: { userId: user.id, createdAt: { gt: new Date(Date.now() - CODE_WINDOW_MS) } },
        });

        if (recent >= CODE_MAX_PER_WINDOW) {
          console.warn(`[auth] límite de códigos alcanzado userId=${user.id}`);
        } else {
          const code = randomInt(0, 1_000_000).toString().padStart(6, "0");
          const codeHash = await hashPassword(code);

          await ctx.db.$transaction([
            // Solo el código más reciente sirve
            ctx.db.adminResetCode.updateMany({
              where: { userId: user.id, usedAt: null },
              data: { usedAt: new Date() },
            }),
            ctx.db.adminResetCode.create({
              data: {
                userId: user.id,
                codeHash,
                expiresAt: new Date(Date.now() + CODE_TTL_MS),
              },
            }),
          ]);

          try {
            await sendAdminResetCodeEmail(user.email!, user.name, code);
            console.info(`[auth] código de recuperación enviado userId=${user.id}`);
          } catch (err) {
            console.error(
              `[auth] fallo al enviar correo userId=${user.id}:`,
              err instanceof Error ? err.message : err,
            );
          }
        }
      }

      return { message: GENERIC_CODE_MSG };
    }),

  /** Valida código, expiración e intentos; si todo está bien cambia la contraseña. */
  confirmAdminReset: publicProcedure
    .input(
      z.object({
        username: z.string().min(1).max(64),
        code: z.string().regex(/^\d{6}$/, "El código tiene 6 dígitos"),
        newPassword: passwordSchema,
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.db.user.findUnique({
        where: { username: input.username },
      });
      if (user?.role !== "ADMIN" || user.deletedAt) throw invalidCode();

      const row = await ctx.db.adminResetCode.findFirst({
        where: { userId: user.id, usedAt: null },
        orderBy: { createdAt: "desc" },
      });
      if (!row || row.expiresAt < new Date()) throw invalidCode();
      if (row.attempts >= CODE_MAX_ATTEMPTS) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Se agotaron los intentos. Solicita un nuevo código.",
        });
      }

      const codeOk = await verifyPassword(input.code, row.codeHash);
      if (!codeOk) {
        const attempts = row.attempts + 1;
        await ctx.db.adminResetCode.update({
          where: { id: row.id },
          data: { attempts },
        });
        console.warn(`[auth] código incorrecto userId=${user.id} intento=${attempts}`);
        const left = CODE_MAX_ATTEMPTS - attempts;
        if (left <= 0) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "Se agotaron los intentos. Solicita un nuevo código.",
          });
        }
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: `${INVALID_CODE_MSG}. Te quedan ${left} intento(s).`,
        });
      }

      const passwordHash = await hashPassword(input.newPassword);
      await ctx.db.$transaction([
        ctx.db.user.update({ where: { id: user.id }, data: { passwordHash } }),
        ctx.db.adminResetCode.updateMany({
          where: { userId: user.id, usedAt: null },
          data: { usedAt: new Date() },
        }),
        // Cierra todas las sesiones activas del administrador
        ctx.db.posSession.deleteMany({ where: { userId: user.id } }),
      ]);
      console.info(`[auth] contraseña de administrador cambiada userId=${user.id}`);
      return { message: "Contraseña actualizada. Ya puedes iniciar sesión." };
    }),
});
