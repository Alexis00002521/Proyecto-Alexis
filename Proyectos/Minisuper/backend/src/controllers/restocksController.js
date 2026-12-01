import { readData, writeData } from "../utils/db.js";
import { HttpError, newId, round, getCurrentTime } from "../utils/helpers.js";

// GET /api/restocks
export const listRestocks = (req, res) => {
  res.json(readData().restocks);
};

// POST /api/restocks  body: { productId, supplier, quantity, cost }
export const createRestock = (req, res) => {
  const { productId } = req.body;
  const supplier = String(req.body.supplier || "").trim();
  const quantity = Number(req.body.quantity);
  const cost = Number(req.body.cost) || 0;

  if (!supplier) throw new HttpError(400, "El proveedor es obligatorio");
  if (!Number.isInteger(quantity) || quantity <= 0) {
    throw new HttpError(400, "Las unidades recibidas deben ser un número entero mayor a 0");
  }
  if (cost < 0) throw new HttpError(400, "El costo no puede ser negativo");

  const data = readData();
  const product = data.products.find((p) => p.id === productId);
  if (!product) throw new HttpError(404, "Producto no encontrado");

  product.stock = round(product.stock + quantity, 3);

  const restock = {
    id: newId("r"),
    productId: product.id,
    productName: product.name,
    supplier,
    quantity,
    cost: round(cost),
    userId: req.user.id,
    userName: req.user.name,
    date: new Date().toISOString(),
    time: getCurrentTime()
  };

  data.restocks.push(restock);
  writeData(data);
  res.status(201).json({ restock, product });
};
