import { TRPCError } from "@trpc/server";
import { type Product, type SaleMode } from "../../../generated/prisma";

import { env } from "~/env";

export const RETENTION_DAYS = 90;
export const LOW_STOCK_THRESHOLD = 5;
export const PLACEHOLDER_IMAGE =
  "https://placehold.co/400x300/e2e8f0/475569?text=Producto";
export const CATEGORIES = [
  "Bebidas",
  "Granos y Despensa",
  "Lácteos y Huevos",
  "Panadería",
  "Snacks y Otros",
] as const;

export const round = (value: number, decimals = 2): number => {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
};

export const badRequest = (message: string) =>
  new TRPCError({ code: "BAD_REQUEST", message });

export const notFound = (message: string) =>
  new TRPCError({ code: "NOT_FOUND", message });

export const conflict = (message: string) =>
  new TRPCError({ code: "CONFLICT", message });

/** Fecha límite de la papelera: usuarios borrados antes de esta fecha se purgan. */
export const retentionCutoff = (): Date =>
  new Date(Date.now() - RETENTION_DAYS * 24 * 60 * 60 * 1000);

export const remainingRetentionDays = (deletedAt: Date): number => {
  const elapsed = Math.floor(
    (Date.now() - deletedAt.getTime()) / (24 * 60 * 60 * 1000),
  );
  return Math.max(0, RETENTION_DAYS - elapsed);
};

/** Convierte la imagen guardada (clave S3 o URL completa) en una URL pública. */
export const productImageUrl = (imageKey: string | null): string => {
  if (!imageKey) return PLACEHOLDER_IMAGE;
  if (imageKey.startsWith("http")) return imageKey;
  return `${env.S3_PUBLIC_URL.replace(/\/$/, "")}/${imageKey}`;
};

export type ProductDto = {
  id: string;
  name: string;
  category: string;
  imageUrl: string;
  price: number;
  stock: number;
  sellByUnit: boolean;
  unitsPerDollar: number | null;
  pricePerLb: number | null;
  stockPerLb: number;
};

export const toProductDto = (p: Product): ProductDto => ({
  id: p.id,
  name: p.name,
  category: p.category,
  imageUrl: productImageUrl(p.imageKey),
  price: Number(p.price),
  stock: Number(p.stock),
  sellByUnit: p.sellByUnit,
  unitsPerDollar: p.unitsPerDollar,
  pricePerLb: p.pricePerLb === null ? null : Number(p.pricePerLb),
  stockPerLb: Number(p.stockPerLb),
});

/** Modalidades efectivas de un producto. Si todo está apagado, vuelve a "unidad". */
export const getSaleModes = (p: Pick<Product, "sellByUnit" | "unitsPerDollar" | "pricePerLb" | "stockPerLb">) => {
  const pricePerLb = p.pricePerLb === null ? null : Number(p.pricePerLb);
  const unitsPerDollar = p.unitsPerDollar ?? null;
  const stockPerLb = Number(p.stockPerLb) > 0 ? Number(p.stockPerLb) : 1;
  const unit = p.sellByUnit || (!unitsPerDollar && !pricePerLb);
  return { unit, unitsPerDollar, pricePerLb, stockPerLb };
};

export type SaleLine = {
  productId: string;
  productName: string;
  mode: SaleMode;
  modeLabel: string;
  qty: number;
  price: number;
  stockDeduction: number;
};

/** Calcula precio y descuento de stock en el servidor; nunca confía en precios del cliente. */
export const buildSaleLine = (
  product: Product,
  mode: SaleMode,
  rawQty: number,
): SaleLine => {
  const modes = getSaleModes(product);
  const qty = round(rawQty, 3);
  if (!(qty > 0)) {
    throw badRequest(`Cantidad inválida para "${product.name}"`);
  }
  const base = { productId: product.id, productName: product.name, mode, qty };

  if (mode === "unit") {
    if (!modes.unit) throw badRequest(`"${product.name}" no se vende por unidad`);
    if (!Number.isInteger(qty)) {
      throw badRequest("La venta por unidad requiere cantidades enteras");
    }
    return { ...base, modeLabel: "Unidad", price: Number(product.price), stockDeduction: qty };
  }

  if (mode === "dollar_offer") {
    if (!modes.unitsPerDollar) {
      throw badRequest(`"${product.name}" no tiene promoción por $1`);
    }
    if (!Number.isInteger(qty)) {
      throw badRequest("La promoción por $1 requiere cantidades enteras");
    }
    return {
      ...base,
      modeLabel: `${modes.unitsPerDollar} por $1`,
      price: 1,
      stockDeduction: round(qty * modes.unitsPerDollar, 3),
    };
  }

  if (mode === "weight_lb") {
    if (!modes.pricePerLb) {
      throw badRequest(`"${product.name}" no se vende por libra`);
    }
    return {
      ...base,
      modeLabel: "Por libra",
      price: modes.pricePerLb,
      stockDeduction: round(qty * modes.stockPerLb, 3),
    };
  }

  throw badRequest(`Modalidad de venta desconocida: ${String(mode)}`);
};
