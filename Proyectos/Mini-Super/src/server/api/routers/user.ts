import { z } from "zod";

import { passwordSchema, usernameSchema } from "~/lib/account-rules";
import {
  adminProcedure,
  createTRPCRouter,
  publicProcedure,
} from "~/server/api/trpc";
import { hashPassword } from "~/server/auth/pos-auth";
import {
  badRequest,
  notFound,
  remainingRetentionDays,
  retentionCutoff,
} from "~/server/pos/rules";

const userFieldsSchema = z.object({
  name: z.string().trim().min(1, "El nombre es obligatorio").max(80),
  role: z.enum(["ADMIN", "SELLER"]).default("SELLER"),
});

const toUserDto = (u: {
  id: string;
  name: string;
  username: string | null;
  role: "ADMIN" | "SELLER";
  isSuspended: boolean;
}) => ({
  id: u.id,
  name: u.name,
  username: u.username ?? "",
  role: u.role,
  status: u.isSuspended ? ("suspended" as const) : ("active" as const),
});

export const userRouter = createTRPCRouter({
  /** Usuario de la sesión actual (o null si no hay sesión). */
  me: publicProcedure.query(({ ctx }) => {
    if (!ctx.posUser) return null;
    return toUserDto(ctx.posUser);
  }),

  /** Solo administradores: lista de usuarios para la pantalla de administración. */
  list: adminProcedure.query(async ({ ctx }) => {
    const users = await ctx.db.user.findMany({
      where: { deletedAt: null },
      orderBy: { createdAt: "asc" },
    });
    return users.map(toUserDto);
  }),

  create: adminProcedure
    .input(
      userFieldsSchema.extend({
        username: usernameSchema,
        password: passwordSchema,
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const passwordHash = await hashPassword(input.password);
      const user = await ctx.db.user
        .create({
          data: {
            name: input.name,
            role: input.role,
            username: input.username,
            passwordHash,
          },
        })
        .catch((err: { code?: string }) => {
          if (err.code === "P2002") {
            throw badRequest("Ese nombre de usuario ya existe");
          }
          throw err;
        });
      return toUserDto(user);
    }),

  update: adminProcedure
    .input(
      userFieldsSchema.extend({
        id: z.string(),
        status: z.enum(["active", "suspended"]).default("active"),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      if (input.id === ctx.user.id && (input.role !== "ADMIN" || input.status !== "active")) {
        throw badRequest(
          "No puedes quitarte el rol de administrador ni suspender tu propia cuenta",
        );
      }
      const user = await ctx.db.user
        .update({
          where: { id: input.id, deletedAt: null },
          data: {
            name: input.name,
            role: input.role,
            isSuspended: input.status === "suspended",
          },
        })
        .catch(() => {
          throw notFound("Usuario no encontrado");
        });
      return toUserDto(user);
    }),

  toggleStatus: adminProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      if (input.id === ctx.user.id) {
        throw badRequest("No puedes suspender tu propia cuenta");
      }
      const current = await ctx.db.user.findFirst({
        where: { id: input.id, deletedAt: null },
      });
      if (!current) throw notFound("Usuario no encontrado");
      const user = await ctx.db.user.update({
        where: { id: input.id },
        data: { isSuspended: !current.isSuspended },
      });
      return toUserDto(user);
    }),

  /** Mueve el usuario a la papelera (90 días de retención). */
  delete: adminProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      if (input.id === ctx.user.id) {
        throw badRequest("No puedes eliminar tu propia cuenta");
      }
      await ctx.db.user
        .update({
          where: { id: input.id, deletedAt: null },
          data: { deletedAt: new Date() },
        })
        .catch(() => {
          throw notFound("Usuario no encontrado");
        });
      return { message: "Usuario movido a la papelera (90 días de retención)" };
    }),

  listDeleted: adminProcedure.query(async ({ ctx }) => {
    // Purga automática de los usuarios que superaron los 90 días
    await ctx.db.user.deleteMany({
      where: { deletedAt: { lt: retentionCutoff() } },
    });
    const users = await ctx.db.user.findMany({
      where: { deletedAt: { not: null } },
      orderBy: { deletedAt: "desc" },
    });
    return users.map((u) => ({
      id: u.id,
      name: u.name,
      role: u.role,
      deletedAt: u.deletedAt!.toISOString(),
      remainingDays: remainingRetentionDays(u.deletedAt!),
    }));
  }),

  restore: adminProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.db.user
        .update({
          where: { id: input.id, deletedAt: { not: null } },
          data: { deletedAt: null, isSuspended: false },
        })
        .catch(() => {
          throw notFound("Usuario no encontrado en la papelera");
        });
      return toUserDto(user);
    }),

  purge: adminProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      await ctx.db.user
        .delete({ where: { id: input.id, deletedAt: { not: null } } })
        .catch(() => {
          throw notFound("Usuario no encontrado en la papelera");
        });
      return { message: "Usuario eliminado permanentemente" };
    }),
});
