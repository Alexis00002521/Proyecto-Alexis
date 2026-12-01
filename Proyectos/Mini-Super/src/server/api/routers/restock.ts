import { z } from "zod";

import { activeUserProcedure, createTRPCRouter } from "~/server/api/trpc";
import { badRequest, notFound, round, toProductDto } from "~/server/pos/rules";

export const restockRouter = createTRPCRouter({
  list: activeUserProcedure.query(async ({ ctx }) => {
    const restocks = await ctx.db.restock.findMany({
      orderBy: { createdAt: "desc" },
      take: 200,
    });
    return restocks.map((r) => ({
      id: r.id,
      productId: r.productId,
      productName: r.productName,
      supplier: r.supplier,
      quantity: r.quantity,
      cost: Number(r.cost),
      userName: r.userName,
      createdAt: r.createdAt.toISOString(),
    }));
  }),

  /** Entrada de mercancía: suma stock al producto y deja constancia en el historial. */
  create: activeUserProcedure
    .input(
      z.object({
        productId: z.string(),
        supplier: z.string().trim().min(1, "El proveedor es obligatorio").max(120),
        quantity: z
          .number()
          .int("Las unidades recibidas deben ser un número entero mayor a 0")
          .positive("Las unidades recibidas deben ser un número entero mayor a 0"),
        cost: z.number().nonnegative("El costo no puede ser negativo").default(0),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      if (input.cost < 0) throw badRequest("El costo no puede ser negativo");

      return ctx.db.$transaction(async (tx) => {
        const product = await tx.product.findUnique({
          where: { id: input.productId },
        });
        if (!product) throw notFound("Producto no encontrado");

        const updated = await tx.product.update({
          where: { id: product.id },
          data: { stock: { increment: input.quantity.toFixed(3) } },
        });

        const restock = await tx.restock.create({
          data: {
            productId: product.id,
            productName: product.name,
            supplier: input.supplier,
            quantity: input.quantity,
            cost: round(input.cost).toFixed(2),
            userId: ctx.user.id,
            userName: ctx.user.name,
          },
        });

        return { restockId: restock.id, product: toProductDto(updated) };
      });
    }),
});
