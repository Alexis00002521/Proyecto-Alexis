import { readData, writeData } from "../utils/db.js";
import { HttpError, newId, round, CATEGORIES, PLACEHOLDER_IMAGE } from "../utils/helpers.js";

const parseProductBody = (body) => {
  const name = String(body.name || "").trim();
  const price = Number(body.price);
  const stock = Number(body.stock);
  const category = CATEGORIES.includes(body.category) ? body.category : "Snacks y Otros";
  const image = String(body.image || "").trim() || PLACEHOLDER_IMAGE;

  if (!name) throw new HttpError(400, "El nombre del producto es obligatorio");
  if (!(price > 0)) throw new HttpError(400, "El precio unitario debe ser mayor a 0");
  if (!(stock >= 0)) throw new HttpError(400, "El stock no puede ser negativo");

  const sm = body.saleModes || {};
  const dollarOfferQty = sm.dollarOfferQty != null ? Number(sm.dollarOfferQty) : null;
  const pricePerLb = sm.pricePerLb != null ? Number(sm.pricePerLb) : null;
  const stockPerLb = Number(sm.stockPerLb) > 0 ? Number(sm.stockPerLb) : 1;

  if (dollarOfferQty !== null && !(dollarOfferQty > 0)) {
    throw new HttpError(400, "Indica cuántas piezas se entregan por $1.00");
  }
  if (pricePerLb !== null && !(pricePerLb > 0)) {
    throw new HttpError(400, "Indica el precio por libra ($ / lb)");
  }

  return {
    name,
    price: round(price),
    stock: round(stock, 3),
    category,
    image,
    saleModes: {
      unit: Boolean(sm.unit) || (!dollarOfferQty && !pricePerLb),
      dollarOfferQty,
      pricePerLb: pricePerLb !== null ? round(pricePerLb) : null,
      stockPerLb
    }
  };
};

// GET /api/products
export const listProducts = (req, res) => {
  res.json(readData().products);
};

// POST /api/products
export const createProduct = (req, res) => {
  const data = readData();
  const product = { id: newId("p"), ...parseProductBody(req.body) };
  data.products.push(product);
  writeData(data);
  res.status(201).json(product);
};

// PUT /api/products/:id
export const updateProduct = (req, res) => {
  const data = readData();
  const idx = data.products.findIndex((p) => p.id === req.params.id);
  if (idx === -1) throw new HttpError(404, "Producto no encontrado");
  data.products[idx] = { ...data.products[idx], ...parseProductBody(req.body) };
  writeData(data);
  res.json(data.products[idx]);
};

// DELETE /api/products/:id
export const deleteProduct = (req, res) => {
  const data = readData();
  const before = data.products.length;
  data.products = data.products.filter((p) => p.id !== req.params.id);
  if (data.products.length === before) throw new HttpError(404, "Producto no encontrado");
  writeData(data);
  res.json({ message: "Producto eliminado del catálogo" });
};
