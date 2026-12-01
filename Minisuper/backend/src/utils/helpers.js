export const RETENTION_DAYS = 90;
export const MS_PER_DAY = 1000 * 60 * 60 * 24;
export const PLACEHOLDER_IMAGE = "https://placehold.co/400x300/e2e8f0/475569?text=Producto";
export const CATEGORIES = ["Bebidas", "Granos y Despensa", "Lácteos y Huevos", "Panadería", "Snacks y Otros"];

// Error con código HTTP; Express 5 lo envía al errorHandler automáticamente
export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export const round = (value, decimals = 2) => {
  const factor = 10 ** decimals;
  return Math.round(Number(value) * factor) / factor;
};

export const newId = (prefix) => `${prefix}${Date.now()}${Math.random().toString(36).slice(2, 6)}`;

export const getCurrentTime = () =>
  new Date().toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });

// Normaliza las modalidades de venta configuradas por el administrador
export const getSaleModes = (product) => {
  const raw = product.saleModes || {};
  const unit = raw.unit !== undefined ? Boolean(raw.unit) : true;
  const dollarOfferQty = Number(raw.dollarOfferQty) > 0 ? Number(raw.dollarOfferQty) : null;
  const pricePerLb = Number(raw.pricePerLb) > 0 ? Number(raw.pricePerLb) : null;
  const stockPerLb = Number(raw.stockPerLb) > 0 ? Number(raw.stockPerLb) : 1;

  // Si se desactivó todo, garantizar al menos la venta por unidad
  if (!unit && !dollarOfferQty && !pricePerLb) {
    return { unit: true, dollarOfferQty: null, pricePerLb: null, stockPerLb: 1 };
  }
  return { unit, dollarOfferQty, pricePerLb, stockPerLb };
};

export const getRemainingRetentionDays = (isoString) => {
  const elapsedDays = Math.floor((Date.now() - new Date(isoString).getTime()) / MS_PER_DAY);
  return Math.max(0, RETENTION_DAYS - elapsedDays);
};

// Elimina de la papelera a los usuarios que superaron los 90 días. Devuelve true si hubo cambios.
export const purgeExpiredUsers = (data) => {
  const before = data.deletedUsers.length;
  data.deletedUsers = data.deletedUsers.filter((u) => getRemainingRetentionDays(u.deletedAt) > 0);
  return data.deletedUsers.length !== before;
};
