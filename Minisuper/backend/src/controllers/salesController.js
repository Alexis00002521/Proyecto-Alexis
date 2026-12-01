import { readData, writeData } from "../utils/db.js";
import { HttpError, newId, round, getSaleModes, getCurrentTime } from "../utils/helpers.js";

// Calcula precio y descuento de stock en el servidor (no se confía en los precios del cliente)
const buildSaleLine = (product, mode, rawQty) => {
  const modes = getSaleModes(product);
  const qty = round(rawQty, 3);
  if (!(qty > 0)) throw new HttpError(400, `Cantidad inválida para "${product.name}"`);

  const base = { productId: product.id, name: product.name, mode, qty };

  if (mode === "unit") {
    if (!modes.unit) throw new HttpError(400, `"${product.name}" no se vende por unidad`);
    if (!Number.isInteger(qty)) throw new HttpError(400, "La venta por unidad requiere cantidades enteras");
    return { ...base, modeLabel: "Unidad", price: product.price, stockDeduction: qty };
  }

  if (mode === "dollar_offer") {
    if (!modes.dollarOfferQty) throw new HttpError(400, `"${product.name}" no tiene promoción por $1`);
    if (!Number.isInteger(qty)) throw new HttpError(400, "La promoción por $1 requiere cantidades enteras");
    return {
      ...base,
      modeLabel: `${modes.dollarOfferQty} por $1`,
      price: 1,
      stockDeduction: round(qty * modes.dollarOfferQty, 3)
    };
  }

  if (mode === "weight_lb") {
    if (!modes.pricePerLb) throw new HttpError(400, `"${product.name}" no se vende por libra`);
    return {
      ...base,
      modeLabel: "Por libra",
      price: modes.pricePerLb,
      stockDeduction: round(qty * modes.stockPerLb, 3)
    };
  }

  throw new HttpError(400, `Modalidad de venta desconocida: ${mode}`);
};

// GET /api/sales  (admin ve todas; vendedor solo las suyas)
export const listSales = (req, res) => {
  const { sales } = readData();
  res.json(req.user.role === "admin" ? sales : sales.filter((s) => s.sellerId === req.user.id));
};

// POST /api/sales  body: { items: [{ productId, mode, qty }], cashReceived }
export const createSale = (req, res) => {
  const { items, cashReceived } = req.body;
  if (!Array.isArray(items) || items.length === 0) throw new HttpError(400, "El carrito está vacío");

  const data = readData();
  const deductionByProduct = {};

  const lines = items.map((item) => {
    const product = data.products.find((p) => p.id === item.productId);
    if (!product) throw new HttpError(404, "Uno de los productos ya no existe en el catálogo");
    const line = buildSaleLine(product, item.mode, Number(item.qty));
    deductionByProduct[product.id] = (deductionByProduct[product.id] || 0) + line.stockDeduction;
    return line;
  });

  for (const [productId, deduction] of Object.entries(deductionByProduct)) {
    const product = data.products.find((p) => p.id === productId);
    if (deduction > product.stock + 0.0001) {
      throw new HttpError(409, `Stock insuficiente para "${product.name}" (disponible: ${product.stock})`);
    }
  }

  const total = round(lines.reduce((sum, l) => sum + l.price * l.qty, 0));
  const cash = round(Number(cashReceived) || 0);
  if (cash < total) throw new HttpError(400, "El efectivo recibido es menor al total");

  for (const [productId, deduction] of Object.entries(deductionByProduct)) {
    const product = data.products.find((p) => p.id === productId);
    product.stock = Math.max(0, round(product.stock - deduction, 3));
  }

  const sale = {
    id: newId("s"),
    sellerId: req.user.id,
    sellerName: req.user.name,
    items: lines,
    total,
    cashReceived: cash,
    change: round(cash - total),
    date: new Date().toISOString(),
    time: getCurrentTime()
  };

  data.sales.push(sale);
  writeData(data);
  res.status(201).json(sale);
};
