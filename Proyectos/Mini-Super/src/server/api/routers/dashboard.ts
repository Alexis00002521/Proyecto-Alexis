import { adminProcedure, createTRPCRouter } from "~/server/api/trpc";
import { LOW_STOCK_THRESHOLD, round } from "~/server/pos/rules";

export const dashboardRouter = createTRPCRouter({
  get: adminProcedure.query(async ({ ctx }) => {
    const [sales, sellers, lowStockCount] = await Promise.all([
      ctx.db.sale.findMany({
        include: { items: true },
        orderBy: { createdAt: "desc" },
      }),
      // Cajeros activos y en papelera que hayan vendido (sus ventas siguen contando)
      ctx.db.user.findMany({
        where: { OR: [{ role: "SELLER" }, { sales: { some: {} } }] },
      }),
      ctx.db.product.count({
        where: { stock: { lte: LOW_STOCK_THRESHOLD } },
      }),
    ]);

    const totalRevenue = round(
      sales.reduce((sum, s) => sum + Number(s.total), 0),
    );

    const sellerTotals = sellers
      .map((u) => ({
        id: u.id,
        name: u.name,
        amount: round(
          sales
            .filter((s) => s.sellerId === u.id)
            .reduce((sum, s) => sum + Number(s.total), 0),
        ),
      }))
      .sort((a, b) => b.amount - a.amount);

    // Artículos más vendidos por ingreso
    const productStats = new Map<
      string,
      { productId: string | null; name: string; stockQty: number; revenue: number }
    >();
    for (const sale of sales) {
      for (const item of sale.items) {
        const key = item.productId ?? `name:${item.productName}`;
        const stat = productStats.get(key) ?? {
          productId: item.productId,
          name: item.productName,
          stockQty: 0,
          revenue: 0,
        };
        stat.stockQty = round(stat.stockQty + Number(item.stockDeduction), 3);
        stat.revenue = round(stat.revenue + Number(item.qty) * Number(item.price));
        productStats.set(key, stat);
      }
    }
    const topProducts = [...productStats.values()].sort(
      (a, b) => b.revenue - a.revenue,
    );

    return {
      totalRevenue,
      totalTransactions: sales.length,
      topSeller: sellerTotals[0] && sellerTotals[0].amount > 0 ? sellerTotals[0] : null,
      sellerTotals,
      topProduct: topProducts[0] ?? null,
      topProducts: topProducts.slice(0, 5),
      lowStockThreshold: LOW_STOCK_THRESHOLD,
      lowStockCount,
      recentSales: sales.slice(0, 6).map((s) => ({
        id: s.id,
        sellerName: s.sellerName,
        total: Number(s.total),
        createdAt: s.createdAt.toISOString(),
      })),
    };
  }),
});
