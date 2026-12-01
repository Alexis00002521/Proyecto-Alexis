// -------------------------------------------------------------------------
// VISTA: CAJA (punto de venta + reabastecimiento) para vendedores
// -------------------------------------------------------------------------
import { api } from '../../api.js';
import { loadCore } from '../../data.js';
import { byId } from '../../lib/dom.js';
import { formatMoney, getInitials } from '../../lib/format.js';
import { getCurrentUser, store } from '../../store.js';
import { renderLayout } from '../../ui/layout.js';
import { showToast, withErrorToast } from '../../ui/toast.js';
import type { RestockResult, Sale, SaleMode, User, Restock } from '../../models.js';
import type { View } from '../view.js';
import {
  posMarkup, renderPos, promptWeightLb, addSaleItem, changeLineQty, clearCart,
  setCash, addCash, calculateChange, cartItemsPayload, cashReceived, resetCashInput, openReceipt
} from './pos.section.js';
import { restockMarkup, renderRestock, readRestockForm, resetRestockForm } from './restock.section.js';

type SellerTab = 'pos' | 'restock';

const TABS: Array<{ id: SellerTab; label: string; icon: string }> = [
  { id: 'pos', label: 'Punto de Venta (Caja)', icon: 'shopping-cart' },
  { id: 'restock', label: 'Reabastecer (Proveedores)', icon: 'truck' }
];

function suspendedMarkup(): string {
  return `
    <section class="bg-rose-50 border-2 border-rose-200 p-6 rounded-2xl text-center space-y-3 max-w-2xl mx-auto">
      <div class="w-12 h-12 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mx-auto">
        <i data-lucide="shield-alert" class="w-7 h-7"></i>
      </div>
      <h3 class="text-lg font-bold text-rose-900">Cuenta Suspendida Temporalmente</h3>
      <p class="text-sm text-rose-700 max-w-md mx-auto">
        Tu usuario ha sido suspendido por el administrador. No puedes registrar ventas ni reabastecer inventario hasta que reactiven tu acceso.
      </p>
    </section>`;
}

function sellerMarkup(user: User): string {
  const tabButtons = TABS.map(t => `
    <button data-action="seller-tab" data-tab="${t.id}"
      class="px-4 py-2 rounded-lg text-sm font-semibold transition flex items-center gap-2 text-slate-600 hover:text-slate-900">
      <i data-lucide="${t.icon}" class="w-4 h-4"></i> ${t.label}
    </button>`).join('');

  return `
    <section class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 rounded-2xl shadow-sm border border-slate-200">
        <div class="flex items-center gap-3">
          <div id="sellerAvatarInitials" class="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 font-bold flex items-center justify-center text-lg">${getInitials(user.name)}</div>
          <div>
            <h2 id="sellerWelcomeTitle" class="text-lg font-bold text-slate-900">Caja: ${user.name}</h2>
            <p class="text-xs text-slate-500">Recaudado hoy por ti: <span id="sellerPersonalTotal" class="font-bold text-emerald-600">$0.00</span></p>
          </div>
        </div>
        <nav id="sellerTabs" class="flex gap-2 bg-slate-100 p-1.5 rounded-xl">${tabButtons}</nav>
      </div>
      <div data-panel="pos">${posMarkup()}</div>
      <div data-panel="restock" class="hidden">${restockMarkup()}</div>
    </section>`;
}

function switchTab(next: SellerTab): void {
  document.querySelectorAll<HTMLElement>('[data-panel]').forEach(panel => {
    panel.classList.toggle('hidden', panel.dataset.panel !== next);
  });
  byId('sellerTabs').querySelectorAll<HTMLButtonElement>('[data-tab]').forEach(btn => {
    const active = btn.dataset.tab === next;
    btn.className = `px-4 py-2 rounded-lg text-sm font-semibold transition flex items-center gap-2 ${
      active ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'}`;
  });
}

// Recarga productos, ventas y reabastecimientos, y pinta la caja
async function refresh(user: User): Promise<void> {
  await withErrorToast(async () => {
    await loadCore();
    const [sales, restocks] = await Promise.all([
      api.get<Sale[]>('/sales'),
      api.get<Restock[]>('/restocks')
    ]);
    store.sales = sales;
    store.restocks = restocks;
  });

  // Quitar del carrito productos que ya no existen
  store.cart = store.cart.filter(item => store.products.some(p => p.id === item.productId));

  const personal = store.sales
    .filter(s => s.sellerId === user.id)
    .reduce((sum, s) => sum + s.total, 0);
  byId('sellerPersonalTotal').textContent = formatMoney(personal);

  renderPos();
  renderRestock();
}

async function completeSale(): Promise<void> {
  const user = getCurrentUser();
  if (!user || user.status === 'suspended' || store.cart.length === 0) return;

  byId<HTMLButtonElement>('completeSaleBtn').disabled = true; // evita doble envío

  const sale = await withErrorToast(() => api.post<Sale>('/sales', {
    items: cartItemsPayload(),
    cashReceived: cashReceived()
  }));

  if (!sale) {
    // Puede que el stock haya cambiado (otro vendedor): refrescar
    await refresh(user);
    return;
  }

  store.cart = [];
  resetCashInput();
  openReceipt(sale);
  await refresh(user);
}

async function submitRestock(form: HTMLFormElement): Promise<void> {
  const result = await withErrorToast(() =>
    api.post<RestockResult>('/restocks', readRestockForm(form)));
  if (!result) return;

  resetRestockForm(form);
  showToast(`+${result.restock.quantity} uds de "${result.product.name}" sumadas al inventario`);
  const user = getCurrentUser();
  if (user) await refresh(user);
}

export const sellerView: View = {
  async mount(user: User | null): Promise<void> {
    if (!user) return;

    if (user.status === 'suspended') {
      renderLayout(user, suspendedMarkup());
      return;
    }

    renderLayout(user, sellerMarkup(user));
    switchTab('pos');
    await refresh(user);
  },

  async action(name: string, el: HTMLElement): Promise<void> {
    switch (name) {
      case 'seller-tab':
        switchTab((el.dataset.tab ?? 'pos') as SellerTab);
        return;
      case 'pos-search':
        renderPos();
        return;
      case 'pos-add':
        addSaleItem(el.dataset.product ?? '', el.dataset.mode as SaleMode, 1);
        return;
      case 'pos-weight':
        promptWeightLb(el.dataset.product ?? '');
        return;
      case 'line-qty':
        changeLineQty(el.dataset.line ?? '', Number(el.dataset.delta));
        return;
      case 'clear-cart':
        clearCart();
        return;
      case 'cash-input':
        calculateChange();
        return;
      case 'cash-exact':
        setCash('exact');
        return;
      case 'cash-set':
        setCash(Number(el.dataset.amount));
        return;
      case 'cash-add':
        addCash(Number(el.dataset.amount));
        return;
      case 'complete-sale':
        await completeSale();
        return;
      case 'restock-submit':
        await submitRestock(el as HTMLFormElement);
        return;
    }
  }
};
