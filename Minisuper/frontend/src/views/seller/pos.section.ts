// -------------------------------------------------------------------------
// SECCIÓN CAJA: catálogo rápido, ticket, cálculo de cambio y recibo
// El carrito es local; el backend recalcula precios y stock al cobrar.
// -------------------------------------------------------------------------
import { PLACEHOLDER_IMAGE } from '../../config.js';
import { byId } from '../../lib/dom.js';
import { escapeHtml, formatMoney, formatQty, getProductSaleModes } from '../../lib/format.js';
import { store } from '../../store.js';
import { openModal, modalCard } from '../../ui/modal.js';
import { showToast } from '../../ui/toast.js';
import type { CartLine, Product, Sale, SaleMode } from '../../models.js';

const QUICK_CASH = [1, 5, 10, 20];

export function posMarkup(): string {
  return `
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div class="lg:col-span-7 xl:col-span-8 bg-white p-5 rounded-2xl shadow-sm border border-slate-200 space-y-4">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 class="font-bold text-slate-900 text-lg">Productos Disponibles</h3>
          <div class="relative w-full sm:w-64">
            <i data-lucide="search" class="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"></i>
            <input type="text" id="posSearchInput" data-action="pos-search" data-on="input" placeholder="Buscar refresco, frijoles..."
              class="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500">
          </div>
        </div>
        <div id="posProductsGrid" class="grid grid-cols-2 sm:grid-cols-3 gap-3.5 max-h-[620px] overflow-y-auto pr-1"></div>
      </div>

      <div class="lg:col-span-5 xl:col-span-4 bg-white p-5 rounded-2xl shadow-md border border-slate-200 sticky top-20 space-y-4">
        <div class="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 class="font-bold text-slate-900 flex items-center gap-2">
            <i data-lucide="receipt" class="w-5 h-5 text-emerald-600"></i> Ticket de Venta
          </h3>
          <button data-action="clear-cart" class="text-xs font-medium text-rose-500 hover:text-rose-700">Vaciar carrito</button>
        </div>

        <div id="posCartItems" class="space-y-2.5 max-h-56 overflow-y-auto pr-1"></div>

        <div class="border-t border-slate-200 pt-4 space-y-4">
          <div class="flex items-center justify-between">
            <span class="text-sm font-semibold text-slate-600">Total a Pagar:</span>
            <span id="posCartTotal" class="text-3xl font-extrabold text-slate-900">$0.00</span>
          </div>

          <div class="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-3">
            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">Efectivo Recibido del Cliente ($)</label>
              <div class="relative">
                <span class="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-lg">$</span>
                <input type="number" id="cashReceivedInput" data-action="cash-input" data-on="input" step="0.01" min="0" placeholder="0.00"
                  class="w-full pl-8 pr-4 py-2.5 text-xl font-extrabold text-slate-900 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500">
              </div>
            </div>

            <div>
              <p class="text-[11px] font-medium text-slate-500 mb-1.5">Atajos rápidos (sumar o fijar monto):</p>
              <div class="grid grid-cols-4 gap-1.5">
                <button type="button" data-action="cash-exact" class="col-span-2 bg-emerald-100 hover:bg-emerald-200 text-emerald-800 text-xs font-bold py-1.5 px-2 rounded-lg transition">Monto Exacto</button>
                <button type="button" data-action="cash-add" data-amount="0.25" class="bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold py-1.5 rounded-lg transition">+$0.25</button>
                <button type="button" data-action="cash-add" data-amount="0.5" class="bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold py-1.5 rounded-lg transition">+$0.50</button>
                ${QUICK_CASH.map(n => `
                  <button type="button" data-action="cash-set" data-amount="${n}" class="bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold py-1.5 rounded-lg transition">${formatMoney(n)}</button>`).join('')}
              </div>
            </div>

            <div id="changeDisplayBox" class="p-3 rounded-xl bg-slate-200/70 flex items-center justify-between transition-colors">
              <span id="changeLabel" class="text-xs font-bold uppercase text-slate-600">Cambio a devolver:</span>
              <span id="changeAmountDisplay" class="text-2xl font-extrabold text-slate-700">$0.00</span>
            </div>
          </div>

          <button id="completeSaleBtn" data-action="complete-sale" disabled
            class="w-full py-3.5 px-4 rounded-xl font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:text-slate-500 disabled:cursor-not-allowed shadow-md transition flex items-center justify-center gap-2 text-base">
            <i data-lucide="check-circle-2" class="w-5 h-5"></i> Marcar como Vendido
          </button>
        </div>
      </div>
    </div>`;
}

const getCartTotal = (): number => store.cart.reduce((sum, item) => sum + item.price * item.qty, 0);

// Stock ya reservado en el carrito para un producto
function reservedStock(productId: string): number {
  return store.cart
    .filter(c => c.productId === productId)
    .reduce((sum, c) => sum + c.stockDeduction, 0);
}

function productCard(p: Product): string {
  const available = Math.max(0, Math.round((p.stock - reservedStock(p.id)) * 1000) / 1000);
  const outOfStock = available <= 0.001;
  const modes = getProductSaleModes(p);
  const off = 'bg-slate-100 text-slate-400 cursor-not-allowed';

  const unitBtn = modes.unit ? `
    <button type="button" data-action="pos-add" data-product="${escapeHtml(p.id)}" data-mode="unit" ${available < 1 ? 'disabled' : ''}
      class="w-full text-left px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition flex items-center justify-between ${available < 1 ? off : 'bg-slate-900 hover:bg-slate-800 text-white'}">
      <span>+ Unidad</span><span>${formatMoney(p.price)}</span>
    </button>` : '';

  const dollarBtn = modes.dollarOfferQty ? `
    <button type="button" data-action="pos-add" data-product="${escapeHtml(p.id)}" data-mode="dollar_offer" ${available < modes.dollarOfferQty ? 'disabled' : ''}
      class="w-full text-left px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition flex items-center justify-between ${available < modes.dollarOfferQty ? off : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200'}">
      <span>+ ${formatQty(modes.dollarOfferQty)} uds por $1</span><span>$1.00</span>
    </button>` : '';

  const weightBtn = modes.pricePerLb ? `
    <div class="flex gap-1">
      <button type="button" data-action="pos-add" data-product="${escapeHtml(p.id)}" data-mode="weight_lb" ${available < modes.stockPerLb ? 'disabled' : ''}
        class="flex-1 text-left px-2 py-1.5 rounded-lg text-[11px] font-bold transition flex items-center justify-between ${available < modes.stockPerLb ? off : 'bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200'}">
        <span>+ 1 lb</span><span>${formatMoney(modes.pricePerLb)}</span>
      </button>
      <button type="button" data-action="pos-weight" data-product="${escapeHtml(p.id)}" ${outOfStock ? 'disabled' : ''} title="Elegir cantidad de libras"
        class="px-2 py-1.5 rounded-lg text-[11px] font-bold transition ${outOfStock ? off : 'bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300'}">lb...</button>
    </div>` : '';

  return `
    <div class="border ${outOfStock ? 'border-slate-200 opacity-60 bg-slate-50' : 'border-slate-200 hover:border-emerald-400 bg-white'} rounded-2xl overflow-hidden transition flex flex-col">
      <div class="relative h-24 w-full bg-slate-100">
        <img src="${escapeHtml(p.image || PLACEHOLDER_IMAGE)}" alt="${escapeHtml(p.name)}" class="w-full h-full object-cover">
        <span class="absolute top-2 left-2 bg-white/95 text-slate-700 text-[10px] font-bold px-2 py-0.5 rounded-md">${outOfStock ? 'Agotado' : `Disp: ${formatQty(available)}`}</span>
        <span class="absolute bottom-2 right-2 bg-slate-900/90 text-white text-xs font-extrabold px-2 py-0.5 rounded-lg">${formatMoney(p.price)}</span>
      </div>
      <div class="p-2.5 flex-1 flex flex-col justify-between gap-2">
        <p class="font-bold text-slate-800 text-xs sm:text-sm line-clamp-1">${escapeHtml(p.name)}</p>
        <div class="flex flex-col gap-1">${unitBtn}${dollarBtn}${weightBtn}</div>
      </div>
    </div>`;
}

function cartLineHtml(item: CartLine): string {
  const suffix = item.mode === 'weight_lb' ? ' lb' : item.mode === 'dollar_offer' ? 'x ($1)' : ' ud';
  return `
    <div class="flex items-center justify-between bg-slate-50 p-2.5 rounded-xl border border-slate-100">
      <div class="min-w-0 pr-2">
        <p class="text-xs font-bold text-slate-800 truncate">${escapeHtml(item.name)}</p>
        <p class="text-[11px] text-slate-500">${escapeHtml(item.modeLabel)} • ${formatMoney(item.price)} c/u • Desc: ${formatQty(item.stockDeduction)}</p>
      </div>
      <div class="flex items-center gap-2 shrink-0">
        <div class="flex items-center bg-white border border-slate-200 rounded-lg">
          <button type="button" data-action="line-qty" data-line="${escapeHtml(item.lineId)}" data-delta="-1" class="px-2 py-0.5 text-slate-600 hover:bg-slate-100 font-bold">-</button>
          <span class="px-1.5 text-xs font-extrabold text-slate-900">${formatQty(item.qty)}${suffix}</span>
          <button type="button" data-action="line-qty" data-line="${escapeHtml(item.lineId)}" data-delta="1" class="px-2 py-0.5 text-slate-600 hover:bg-slate-100 font-bold">+</button>
        </div>
        <span class="text-xs font-extrabold text-slate-900 w-14 text-right">${formatMoney(item.price * item.qty)}</span>
      </div>
    </div>`;
}

// Redibuja catálogo, ticket, total y cambio
export function renderPos(): void {
  const term = byId<HTMLInputElement>('posSearchInput').value.toLowerCase().trim();
  const filtered = store.products.filter(p =>
    p.name.toLowerCase().includes(term) || p.category.toLowerCase().includes(term));

  byId('posProductsGrid').innerHTML = filtered.map(productCard).join('')
    || '<p class="col-span-full text-center text-xs text-slate-400 py-8">No se encontraron productos.</p>';

  byId('posCartItems').innerHTML = store.cart.length === 0
    ? `<div class="py-8 text-center text-slate-400 space-y-1">
         <i data-lucide="shopping-basket" class="w-8 h-8 mx-auto opacity-50"></i>
         <p class="text-xs font-medium">Selecciona productos del catálogo para iniciar la venta.</p>
       </div>`
    : store.cart.map(cartLineHtml).join('');

  byId('posCartTotal').textContent = formatMoney(getCartTotal());
  calculateChange();
}

export function promptWeightLb(productId: string): void {
  const prod = store.products.find(p => p.id === productId);
  if (!prod) return;
  const modes = getProductSaleModes(prod);
  if (!modes.pricePerLb) return;

  const input = window.prompt(`¿Cuántas libras (lb) de "${prod.name}" deseas agregar? (${formatMoney(modes.pricePerLb)} por lb):`, '0.5');
  if (input === null) return;
  const lbs = parseFloat(input.replace(',', '.'));
  if (isNaN(lbs) || lbs <= 0) {
    showToast('Ingresa una cantidad válida de libras', 'warning');
    return;
  }
  addSaleItem(productId, 'weight_lb', lbs);
}

// Agrega una línea al carrito validando el stock disponible
export function addSaleItem(productId: string, mode: SaleMode, amount: number): void {
  const prod = store.products.find(p => p.id === productId);
  if (!prod) return;
  const modes = getProductSaleModes(prod);

  let qty = amount;
  let unitPrice: number;
  let stockDeduction: number;
  let modeLabel: string;

  if (mode === 'dollar_offer') {
    if (!modes.dollarOfferQty) return;
    unitPrice = 1;
    stockDeduction = amount * modes.dollarOfferQty;
    modeLabel = `${formatQty(modes.dollarOfferQty)} por $1`;
  } else if (mode === 'weight_lb') {
    if (!modes.pricePerLb) return;
    qty = Math.round(amount * 1000) / 1000;
    unitPrice = modes.pricePerLb;
    stockDeduction = Math.round(qty * modes.stockPerLb * 1000) / 1000;
    modeLabel = 'Por libra';
  } else {
    if (!modes.unit) return;
    unitPrice = prod.price;
    stockDeduction = amount;
    modeLabel = 'Unidad';
  }

  const existing = store.cart.find(c => c.productId === productId && c.mode === mode);
  const reservedOther = store.cart
    .filter(c => c.productId === productId && c.mode !== mode)
    .reduce((sum, c) => sum + c.stockDeduction, 0);
  const currentDeduction = existing ? existing.stockDeduction : 0;

  if (reservedOther + currentDeduction + stockDeduction > prod.stock + 0.0001) {
    showToast('No hay suficiente stock disponible para esa cantidad', 'warning');
    return;
  }

  if (existing) {
    existing.qty = Math.round((existing.qty + qty) * 1000) / 1000;
    existing.stockDeduction = Math.round((existing.stockDeduction + stockDeduction) * 1000) / 1000;
  } else {
    store.cart.push({
      lineId: `${productId}_${mode}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      productId: prod.id,
      name: prod.name,
      mode,
      modeLabel,
      qty,
      stockDeduction,
      stockPerUnit: qty > 0 ? stockDeduction / qty : 1,
      price: unitPrice
    });
  }
  renderPos();
}

export function changeLineQty(lineId: string, delta: number): void {
  const idx = store.cart.findIndex(c => c.lineId === lineId);
  const item = store.cart[idx];
  const prod = store.products.find(p => p.id === item?.productId);
  if (!item || !prod) return;

  const step = item.mode === 'weight_lb' ? 0.5 : 1;
  const newQty = Math.round((item.qty + delta * step) * 1000) / 1000;

  if (newQty <= 0.0001) {
    store.cart.splice(idx, 1);
  } else {
    const newDeduction = Math.round(newQty * item.stockPerUnit * 1000) / 1000;
    const reservedOther = store.cart
      .filter(c => c.productId === item.productId && c.lineId !== lineId)
      .reduce((sum, c) => sum + c.stockDeduction, 0);

    if (reservedOther + newDeduction <= prod.stock + 0.0001) {
      item.qty = newQty;
      item.stockDeduction = newDeduction;
    } else {
      showToast('Stock máximo alcanzado para este producto', 'warning');
    }
  }
  renderPos();
}

export function clearCart(): void {
  store.cart = [];
  byId<HTMLInputElement>('cashReceivedInput').value = '';
  renderPos();
}

// --- CALCULADORA DE EFECTIVO Y CAMBIO ---
export function setCash(amount: number | 'exact'): void {
  const value = amount === 'exact' ? getCartTotal() : amount;
  if (amount === 'exact' && value <= 0) return;
  byId<HTMLInputElement>('cashReceivedInput').value = value.toFixed(2);
  calculateChange();
}

export function addCash(amount: number): void {
  const input = byId<HTMLInputElement>('cashReceivedInput');
  input.value = ((parseFloat(input.value) || 0) + amount).toFixed(2);
  calculateChange();
}

export function calculateChange(): void {
  const total = getCartTotal();
  const cash = parseFloat(byId<HTMLInputElement>('cashReceivedInput').value) || 0;
  const box = byId('changeDisplayBox');
  const label = byId('changeLabel');
  const display = byId('changeAmountDisplay');
  const btn = byId<HTMLButtonElement>('completeSaleBtn');
  const diff = Math.round((cash - total) * 100) / 100;

  const paint = (boxClass: string, text: string, labelClass: string, amount: number, valueClass: string, disabled: boolean): void => {
    box.className = `p-3 rounded-xl flex items-center justify-between transition-colors ${boxClass}`;
    label.textContent = text;
    label.className = `text-xs font-bold uppercase ${labelClass}`;
    display.textContent = formatMoney(amount);
    display.className = `text-2xl font-extrabold ${valueClass}`;
    btn.disabled = disabled;
  };

  if (store.cart.length === 0) {
    paint('bg-slate-200/70', 'Cambio a devolver:', 'text-slate-600', 0, 'text-slate-500', true);
  } else if (cash === 0) {
    paint('bg-slate-200/70', 'Ingresa efectivo:', 'text-slate-600', 0, 'text-slate-600', true);
  } else if (diff < 0) {
    paint('bg-rose-100 border border-rose-200', 'Falta por pagar:', 'text-rose-700', Math.abs(diff), 'text-rose-700', true);
  } else {
    paint('bg-emerald-100 border border-emerald-300', 'Cambio a devolver:', 'text-emerald-800', diff, 'text-emerald-700', false);
  }
}

export function cartItemsPayload(): Array<{ productId: string; mode: SaleMode; qty: number }> {
  return store.cart.map(c => ({ productId: c.productId, mode: c.mode, qty: c.qty }));
}

export function cashReceived(): number {
  return parseFloat(byId<HTMLInputElement>('cashReceivedInput').value) || 0;
}

export function resetCashInput(): void {
  byId<HTMLInputElement>('cashReceivedInput').value = '';
}

// --- RECIBO ---
export function openReceipt(sale: Sale): void {
  const lines = sale.items.map(i => {
    const unitLabel = i.mode === 'weight_lb' ? 'lb' : i.mode === 'dollar_offer' ? 'promo $1' : 'ud';
    return `
      <div class="flex justify-between">
        <span class="text-slate-700">${formatQty(i.qty)} ${unitLabel} • ${escapeHtml(i.name)}</span>
        <span class="font-semibold text-slate-900">${formatMoney(i.qty * i.price)}</span>
      </div>`;
  }).join('');

  openModal(modalCard(`
    <div class="text-center space-y-1 border-b border-dashed border-slate-300 pb-4">
      <div class="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-2 text-2xl">✓</div>
      <h3 class="text-lg font-extrabold text-slate-900">¡Venta Registrada!</h3>
      <p class="text-xs text-slate-500">Cajero: ${escapeHtml(sale.sellerName)} • Hora: ${escapeHtml(sale.time)}</p>
    </div>
    <div class="space-y-1.5 text-sm border-b border-dashed border-slate-300 pb-3">${lines}</div>
    <div class="space-y-1.5 text-sm">
      <div class="flex justify-between text-slate-600"><span>Total Venta:</span><span class="font-bold text-slate-900">${formatMoney(sale.total)}</span></div>
      <div class="flex justify-between text-slate-600"><span>Efectivo Recibido:</span><span class="font-semibold text-slate-800">${formatMoney(sale.cashReceived)}</span></div>
      <div class="flex justify-between items-center bg-emerald-50 p-2.5 rounded-xl border border-emerald-200 mt-2">
        <span class="font-bold text-emerald-900">Cambio Entregado:</span>
        <span class="text-xl font-extrabold text-emerald-600">${formatMoney(sale.change)}</span>
      </div>
    </div>
    <button data-action="close-modal" data-autofocus class="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl transition">Listo / Nueva Venta</button>`,
  'max-w-sm'));
}
