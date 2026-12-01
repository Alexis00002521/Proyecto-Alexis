import { z } from "zod";

import { activeUserProcedure, createTRPCRouter } from "~/server/api/trpc";
import {
  badRequest,
  buildSaleLine,
  conflict,
  notFound,
  round,
} from "~/server/pos/rules";
import { type Prisma } from "../../../../generated/prisma";

const saleInclude = { items: true } satisfies Prisma.SaleInclude;
type SaleWithItems = Prisma.SaleGetPayload<{ include: typeof saleInclude }>;

const toSaleDto = (sale: SaleWithItems) => ({
  id: sale.id,
  sellerId: sale.sellerId,
  sellerName: sale.sellerName,
  total: Number(sale.total),
  cashReceived: Number(sale.cashReceived),
  change: Number(sale.change),
  createdAt: sale.createdAt.toISOString(),
  items: sale.items.map((i) => ({
    productId: i.productId,
    name: i.productName,
    mode: i.mode,
    modeLabel: i.modeLabel,
    qty: Number(i.qty),
    price: Number(i.price),
    stockDeduction: Number(i.stockDeduction),
  })),
});

export const saleRouter = createTRPCRouter({
  /** Admin ve todas las ventas; el cajero solo las suyas. */
  list: activeUserProcedure.query(async ({ ctx }) => {
    const sales = await ctx.db.sale.findMany({
      where: ctx.user.role === "ADMIN" ? undefined : { sellerId: ctx.user.id },
      include: saleInclude,
      orderBy: { createdAt: "desc" },
      take: 500,
    });
    return sales.map(toSaleDto);
  }),

  /** Registra la venta. El servidor recalcula precios, total, cambio y stock. */
  create: activeUserProcedure
    .input(
      z.object({
        items: z
          .array(
            z.object({
              productId: z.string(),
              mode: z.enum(["unit", "dollar_offer", "weight_lb"]),
              qty: z.number(),
            }),
          )
          .min(1, "El carrito está vacío"),
        cashReceived: z.number().nonnegative().default(0),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const sale = await ctx.db.$transaction(async (tx) => {
        const products = await tx.product.findMany({
          where: { id: { in: input.items.map((i) => i.productId) } },
        });
        const byId = new Map(products.map((p) => [p.id, p]));

        // Descuento total de stock por producto (un mismo producto puede venir en varias líneas)
        const deduction = new Map<string, number>();
        const lines = input.items.map((item) => {
          const product = byId.get(item.productId);
          if (!product) {
            throw notFound("Uno de los productos ya no existe en el catálogo");
          }
          const line = buildSaleLine(product, item.mode, item.qty);
          deduction.set(
            product.id,
            round((deduction.get(product.id) ?? 0) + line.stockDeduction, 3),
          );
          return line;
        });

        const total = round(lines.reduce((sum, l) => sum + l.price * l.qty, 0));
        const cash = round(input.cashReceived);
        if (cash < total) {
          throw badRequest("El efectivo recibido es menor al total");
        }

        // Descuento condicionado: falla si entre la lectura y la escritura se agotó el stock
        for (const [productId, amount] of deduction) {
          const product = byId.get(productId)!;
          const result = await tx.product.updateMany({
            where: { id: productId, stock: { gte: amount.toFixed(3) } },
            data: { stock: { decrement: amount.toFixed(3) } },
          });
          if (result.count === 0) {
            throw conflict(
              `Stock insuficiente para "${product.name}" (disponible: ${Number(product.stock)})`,
            );
          }
        }

        return tx.sale.create({
          data: {
            sellerId: ctx.user.id,
            sellerName: ctx.user.name,
            total: total.toFixed(2),
            cashReceived: cash.toFixed(2),
            change: round(cash - total).toFixed(2),
            items: {
              create: lines.map((l) => ({
                productId: l.productId,
                productName: l.productName,
                mode: l.mode,
                modeLabel: l.modeLabel,
                qty: l.qty.toFixed(3),
                price: l.price.toFixed(2),
                stockDeduction: l.stockDeduction.toFixed(3),
              })),
            },
          },
          include: saleInclude,
        });
      });

      return toSaleDto(sale);
    }),
});
