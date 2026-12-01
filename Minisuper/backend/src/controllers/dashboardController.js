import { readData } from "../utils/db.js";
import { round } from "../utils/helpers.js";

const LOW_STOCK_THRESHOLD = 5;

// GET /api/dashboard
export const getDashboard = (req, res) => {
  const { users, deletedUsers, products, sales } = readData();

  const totalRevenue = round(sales.reduce((sum, s) => sum + s.total, 0));

  // Recaudación por usuario (incluye usuarios en papelera que hayan vendido)
  const sellerTotals = [...users, ...deletedUsers]
    .filter((u) => u.role === "seller" || sales.some((s) => s.sellerId === u.id))
    .map((u) => ({
      id: u.id,
      name: u.name,
      amount: round(sales.filter((s) => s.sellerId === u.id).reduce((sum, s) => sum + s.total, 0))
    }))
    .sort((a, b) => b.amount - a.amount);

  // Artículos más vendidos
  const productStats = {};
  sales.forEach((sale) => {
    sale.items.forEach((item) => {
      if (!productStats[item.productId]) {
        productStats[item.productId] = { productId: item.productId, name: item.name, stockQty: 0, revenue: 0 };
      }
      const stat = productStats[item.productId];
      stat.stockQty = round(stat.stockQty + Number(item.stockDeduction ?? item.qty), 3);
      stat.revenue = round(stat.revenue + Number(item.qty) * Number(item.price));
    });
  });
  const topProducts = Object.values(productStats).sort((a, b) => b.revenue - a.revenue);

  res.json({
    totalRevenue,
    totalTransactions: sales.length,
    topSeller: sellerTotals[0]?.amount > 0 ? sellerTotals[0] : null,
    sellerTotals,
    topProduct: topProducts[0] || null,
    topProducts: topProducts.slice(0, 5),
    lowStockThreshold: LOW_STOCK_THRESHOLD,
    lowStockCount: products.filter((p) => p.stock <= LOW_STOCK_THRESHOLD).length,
    recentSales: [...sales].reverse().slice(0, 6)
  });
};
