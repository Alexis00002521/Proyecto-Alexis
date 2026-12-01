// -------------------------------------------------------------------------
// FORMATEO Y HELPERS PUROS (sin tocar el DOM)
// -------------------------------------------------------------------------
import type { Product, SaleModes } from '../models.js';

export const formatMoney = (amount: number | null | undefined): string =>
  '$' + Number(amount || 0).toFixed(2);

export const formatQty = (qty: number | null | undefined): string => {
  const rounded = Math.round(Number(qty || 0) * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2).replace(/\.?0+$/, '');
};

// Escapa texto antes de insertarlo como HTML (nombres, proveedores, URLs...)
export const escapeHtml = (value: unknown): string => String(value ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;');

export const getInitials = (name: string): string =>
  name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();

export const formatDeletionDate = (isoString: string): string =>
  new Date(isoString).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' });

// Normaliza las modalidades de venta: si todo está apagado, vuelve a la venta por unidad
export function getProductSaleModes(product: Product): SaleModes {
  const raw: Partial<SaleModes> = product.saleModes ?? {};
  const unit = raw.unit !== undefined ? Boolean(raw.unit) : true;
  const dollarOfferQty = Number(raw.dollarOfferQty) > 0 ? Number(raw.dollarOfferQty) : null;
  const pricePerLb = Number(raw.pricePerLb) > 0 ? Number(raw.pricePerLb) : null;
  const stockPerLb = Number(raw.stockPerLb) > 0 ? Number(raw.stockPerLb) : 1;

  if (!unit && !dollarOfferQty && !pricePerLb) {
    return { unit: true, dollarOfferQty: null, pricePerLb: null, stockPerLb: 1 };
  }
  return { unit, dollarOfferQty, pricePerLb, stockPerLb };
}

export function getSaleModeBadgesHtml(product: Product): string {
  const modes = getProductSaleModes(product);
  const badges: string[] = [];
  if (modes.unit) {
    badges.push(`<span class="px-1.5 py-0.5 text-[10px] font-bold rounded bg-slate-100 text-slate-700">Unidad ${formatMoney(product.price)}</span>`);
  }
  if (modes.dollarOfferQty) {
    badges.push(`<span class="px-1.5 py-0.5 text-[10px] font-bold rounded bg-emerald-100 text-emerald-800">${formatQty(modes.dollarOfferQty)} por $1</span>`);
  }
  if (modes.pricePerLb) {
    badges.push(`<span class="px-1.5 py-0.5 text-[10px] font-bold rounded bg-amber-100 text-amber-800">${formatMoney(modes.pricePerLb)}/lb</span>`);
  }
  return badges.join('');
}
