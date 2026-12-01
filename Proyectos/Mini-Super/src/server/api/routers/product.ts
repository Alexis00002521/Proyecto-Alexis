import { z } from "zod";

import {
  activeUserProcedure,
  adminProcedure,
  createTRPCRouter,
} from "~/server/api/trpc";
import { CATEGORIES, notFound, round, toProductDto } from "~/server/pos/rules";

const productInputSchema = z.object({
  name: z.string().trim().min(1, "El nombre del producto es obligatorio").max(120),
  category: z.enum(CATEGORIES).default("Snacks y Otros"),
  imageKey: z.string().trim().max(500).nullish(),
  price: z.number().positive("El precio unitario debe ser mayor a 0"),
  stock: z.number().nonnegative("El stock no puede ser negativo"),
  sellByUnit: z.boolean().default(true),
  unitsPerDollar: z
    .number()
    .int()
    .positive("Indica cuántas piezas se entregan por $1.00")
    .nullish(),
  pricePerLb: z
    .number()
    .positive("Indica el precio por libra ($ / lb)")
    .nullish(),
  stockPerLb: z.number().positive().default(1),
});

const toData = (input: z.infer<typeof productInputSchema>) => {
  const unitsPerDollar = input.unitsPerDollar ?? null;
  const pricePerLb = input.pricePerLb ?? null;
  return {
    name: input.name,
    category: input.category,
    imageKey: input.imageKey === "" || input.imageKey === undefined ? null : input.imageKey,
    price: round(input.price).toFixed(2),
    stock: round(input.stock, 3).toFixed(3),
    // Si no hay ninguna modalidad especial, la venta por unidad siempre queda activa
    sellByUnit: input.sellByUnit || (!unitsPerDollar && !pricePerLb),
    unitsPerDollar,
    pricePerLb: pricePerLb === null ? null : round(pricePerLb).toFixed(2),
    stockPerLb: round(input.stockPerLb, 3).toFixed(3),
  };
};

export const productRouter = createTRPCRouter({
  list: activeUserProcedure.query(async ({ ctx }) => {
    const products = await ctx.db.product.findMany({
      orderBy: { createdAt: "asc" },
    });
    return products.map(toProductDto);
  }),

  create: adminProcedure
    .input(productInputSchema)
    .mutation(async ({ ctx, input }) => {
      const product = await ctx.db.product.create({ data: toData(input) });
      return toProductDto(product);
    }),

  update: adminProcedure
    .input(productInputSchema.extend({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const { id, ...rest } = input;
      const exists = await ctx.db.product.findUnique({ where: { id } });
      if (!exists) throw notFound("Producto no encontrado");
      const product = await ctx.db.product.update({
        where: { id },
        data: toData(rest),
      });
      return toProductDto(product);
    }),

  delete: adminProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      // Las ventas y reabastecimientos conservan el nombre del producto (SetNull)
      await ctx.db.product.delete({ where: { id: input.id } }).catch(() => {
        throw notFound("Producto no encontrado");
      });
      return { message: "Producto eliminado del catálogo" };
    }),
});
