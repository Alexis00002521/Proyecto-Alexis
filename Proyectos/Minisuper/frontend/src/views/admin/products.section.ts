// -------------------------------------------------------------------------
// SECCIÓN ADMIN: CATÁLOGO DE PRODUCTOS (tarjetas, modal de alta/edición)
// -------------------------------------------------------------------------
import { CATEGORIES, PLACEHOLDER_IMAGE } from '../../config.js';
import { byId, query } from '../../lib/dom.js';
import { escapeHtml, formatMoney, formatQty, getProductSaleModes, getSaleModeBadgesHtml } from '../../lib/format.js';
import { modalCard, openModal } from '../../ui/modal.js';
import type { Product, ProductInput, SaleModes } from '../../models.js';

const DEFAULT_IMAGE = 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?auto=format&fit=crop&w=400&q=80';

const PRESET_IMAGES: Array<{ label: string; url: string }> = [
  { label: '🥤 Refresco', url: 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?auto=format&fit=crop&w=400&q=80' },
  { label: '🧃 Jugo', url: 'https://images.unsplash.com/photo-1613478223719-2ab802602423?auto=format&fit=crop&w=400&q=80' },
  { label: '🫘 Granos', url: 'https://images.unsplash.com/photo-1551462147-ff29053bfc14?auto=format&fit=crop&w=400&q=80' },
  { label: '🍞 Pan', url: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=400&q=80' }
];

export function productsMarkup(): string {
  return `
    <div class="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h3 class="text-lg font-bold text-slate-900">Catálogo de Productos</h3>
          <p class="text-sm text-slate-500">Agrega productos con imagen, define precios unitarios ($) y controla el stock.</p>
        </div>
        <button data-action="open-product" class="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-4 py-2.5 rounded-xl shadow-sm transition flex items-center justify-center gap-2">
          <i data-lucide="plus-circle" class="w-5 h-5"></i> Agregar Producto
        </button>
      </div>
      <div id="adminProductsGrid" class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5"></div>
    </div>`;
}

export function renderProducts(products: Product[]): void {
  byId('adminProductsGrid').innerHTML = products.map(p => `
    <div class="border border-slate-200 rounded-2xl overflow-hidden bg-white shadow-xs flex flex-col">
      <div class="relative h-36 bg-slate-100">
        <img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}" class="w-full h-full object-cover">
        <span class="absolute top-2.5 left-2.5 bg-white/95 text-slate-700 text-[11px] font-bold px-2.5 py-1 rounded-lg shadow-xs">${escapeHtml(p.category)}</span>
        <span class="absolute bottom-2.5 right-2.5 bg-slate-900 text-white text-sm font-extrabold px-2.5 py-1 rounded-lg">${formatMoney(p.price)}</span>
      </div>
      <div class="p-4 flex-1 flex flex-col justify-between space-y-3">
        <div>
          <h4 class="font-bold text-slate-900 text-sm line-clamp-1">${escapeHtml(p.name)}</h4>
          <p class="text-xs mt-1 font-semibold ${p.stock === 0 ? 'text-rose-600' : p.stock <= 5 ? 'text-amber-600' : 'text-emerald-600'}">
            Stock disponible: ${formatQty(p.stock)} unidades
          </p>
          <div class="flex flex-wrap gap-1 mt-2">${getSaleModeBadgesHtml(p)}</div>
        </div>
        <div class="flex gap-2 pt-2 border-t border-slate-100">
          <button data-action="open-product" data-id="${escapeHtml(p.id)}" class="flex-1 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg transition">Editar</button>
          <button data-action="delete-product" data-id="${escapeHtml(p.id)}" class="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-bold rounded-lg transition">Eliminar</button>
        </div>
      </div>
    </div>`).join('');
}

// Muestra u oculta los campos de promoción y peso según los checkboxes
export function toggleSaleModeFields(form: HTMLFormElement): void {
  const dollar = form.querySelector<HTMLInputElement>('[name="allowDollarOffer"]')?.checked ?? false;
  const weight = form.querySelector<HTMLInputElement>('[name="allowWeightLb"]')?.checked ?? false;
  query(form, '[data-config="dollar"]').classList.toggle('hidden', !dollar);
  query(form, '[data-config="weight"]').classList.toggle('hidden', !weight);
}

export function openProductModal(product: Product | null): void {
  const modes: SaleModes = product
    ? getProductSaleModes(product)
    : { unit: true, dollarOfferQty: null, pricePerLb: null, stockPerLb: 1 };
  const val = (v: unknown): string => escapeHtml(v ?? '');

  const categories = CATEGORIES.map(c =>
    `<option value="${escapeHtml(c)}" ${product?.category === c ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('');

  const presets = PRESET_IMAGES.map(p =>
    `<button type="button" data-action="preset-image" data-url="${escapeHtml(p.url)}" class="text-[11px] bg-slate-100 hover:bg-slate-200 px-2 py-1 rounded-md">${p.label}</button>`).join('');

  openModal(modalCard(`
    <div class="flex items-center justify-between border-b border-slate-100 pb-3">
      <h3 class="text-lg font-bold text-slate-900">${product ? 'Editar Producto' : 'Agregar Nuevo Producto'}</h3>
      <button data-action="close-modal" class="text-slate-400 hover:text-slate-700">✕</button>
    </div>
    <form data-action="save-product" data-on="submit" class="space-y-4">
      <input type="hidden" name="id" value="${val(product?.id)}">
      <div>
        <label class="block text-xs font-bold uppercase text-slate-600 mb-1">Nombre del Producto *</label>
        <input type="text" name="name" required value="${val(product?.name)}" placeholder="Ej. Lata de Refresco Cola"
          class="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500">
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="block text-xs font-bold uppercase text-slate-600 mb-1">Precio Unitario ($) *</label>
          <input type="number" name="price" required step="0.01" min="0.01" value="${val(product?.price)}" placeholder="0.50"
            class="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500">
        </div>
        <div>
          <label class="block text-xs font-bold uppercase text-slate-600 mb-1">Stock Disponible *</label>
          <input type="number" name="stock" required min="0" value="${val(product?.stock)}" placeholder="24"
            class="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500">
        </div>
      </div>
      <div>
        <label class="block text-xs font-bold uppercase text-slate-600 mb-1">Categoría</label>
        <select name="category" class="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500">${categories}</select>
      </div>

      <div class="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-3">
        <div class="flex items-center justify-between">
          <span class="text-xs font-bold uppercase tracking-wider text-slate-700">Modalidades de Venta (Admin)</span>
          <span class="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700">Configurable</span>
        </div>
        <label class="flex items-start gap-2.5 cursor-pointer">
          <input type="checkbox" name="allowUnit" data-action="toggle-sale-modes" data-on="change" ${modes.unit ? 'checked' : ''} class="mt-0.5 w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500">
          <div>
            <p class="text-xs font-bold text-slate-800">Venta por Unidad / Presentación base</p>
            <p class="text-[11px] text-slate-500">Usa el precio unitario ($) y descuenta 1 unidad de stock por cada venta.</p>
          </div>
        </label>
        <div class="border-t border-slate-200/80 pt-2.5 space-y-2">
          <label class="flex items-start gap-2.5 cursor-pointer">
            <input type="checkbox" name="allowDollarOffer" data-action="toggle-sale-modes" data-on="change" ${modes.dollarOfferQty ? 'checked' : ''} class="mt-0.5 w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500">
            <div>
              <p class="text-xs font-bold text-slate-800">Promoción / Venta "Por $1.00"</p>
              <p class="text-[11px] text-slate-500">Tú defines cuántas unidades o piezas se entregan por $1.00 (ej. 4 o 5 huevos).</p>
            </div>
          </label>
          <div data-config="dollar" class="${modes.dollarOfferQty ? '' : 'hidden'} pl-6 pt-1">
            <label class="block text-[11px] font-bold text-slate-600 mb-1">¿Cuántas piezas / unidades das por $1.00?</label>
            <input type="number" name="dollarOfferQty" min="0.25" step="0.25" value="${modes.dollarOfferQty ?? 4}"
              class="w-full px-3 py-1.5 text-xs font-bold bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500">
          </div>
        </div>
        <div class="border-t border-slate-200/80 pt-2.5 space-y-2">
          <label class="flex items-start gap-2.5 cursor-pointer">
            <input type="checkbox" name="allowWeightLb" data-action="toggle-sale-modes" data-on="change" ${modes.pricePerLb ? 'checked' : ''} class="mt-0.5 w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500">
            <div>
              <p class="text-xs font-bold text-slate-800">Venta por Peso (Libras / lb)</p>
              <p class="text-[11px] text-slate-500">Permite despachar por libras (ej. 0.5 lb, 1 lb, 2 lb o cantidad exacta).</p>
            </div>
          </label>
          <div data-config="weight" class="${modes.pricePerLb ? '' : 'hidden'} pl-6 pt-1 space-y-2">
            <div>
              <label class="block text-[11px] font-bold text-slate-600 mb-1">Precio por Libra ($ / lb)</label>
              <input type="number" name="pricePerLb" min="0.01" step="0.01" value="${modes.pricePerLb ?? ''}" placeholder="Ej. 1.25"
                class="w-full px-3 py-1.5 text-xs font-bold bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500">
            </div>
            <div>
              <label class="block text-[11px] font-bold text-slate-600 mb-1">Equivalencia en stock por 1 Libra (unidades/lb)</label>
              <input type="number" name="stockPerLb" min="0.1" step="0.1" value="${modes.stockPerLb}" placeholder="1 = 1 ud por lb"
                class="w-full px-3 py-1.5 text-xs font-bold bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500">
            </div>
          </div>
        </div>
      </div>

      <div>
        <label class="block text-xs font-bold uppercase text-slate-600 mb-1">URL de Imagen (o elige una rápida)</label>
        <input type="url" name="image" value="${val(product ? product.image : DEFAULT_IMAGE)}" placeholder="https://..."
          class="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 mb-2">
        <div class="flex flex-wrap gap-1.5">${presets}</div>
      </div>

      <div class="flex justify-end gap-2 pt-2">
        <button type="button" data-action="close-modal" class="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-xl">Cancelar</button>
        <button type="submit" class="px-5 py-2 text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-sm">Guardar Producto</button>
      </div>
    </form>`, 'max-w-md'));
  toggleSaleModeFields(query<HTMLFormElement>(byId('modal-root'), 'form'));
}

// Lee el formulario del modal y arma el payload para la API
export function readProductForm(form: HTMLFormElement): { id: string; input: ProductInput } {
  const fd = new FormData(form);
  const text = (k: string): string => String(fd.get(k) ?? '').trim();
  const num = (k: string): number => parseFloat(text(k)) || 0;
  const allowDollar = fd.has('allowDollarOffer');
  const allowWeight = fd.has('allowWeightLb');

  return {
    id: text('id'),
    input: {
      name: text('name'),
      price: num('price'),
      stock: num('stock'),
      category: text('category'),
      image: text('image') || PLACEHOLDER_IMAGE,
      saleModes: {
        unit: fd.has('allowUnit'),
        dollarOfferQty: allowDollar ? num('dollarOfferQty') : null,
        pricePerLb: allowWeight ? num('pricePerLb') : null,
        stockPerLb: num('stockPerLb') || 1
      }
    }
  };
}

export function setPresetImage(form: HTMLFormElement, url: string): void {
  query<HTMLInputElement>(form, '[name="image"]').value = url;
}
