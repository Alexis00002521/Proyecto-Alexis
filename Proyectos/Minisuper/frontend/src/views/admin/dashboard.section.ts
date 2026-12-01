// -------------------------------------------------------------------------
// SECCIÓN ADMIN: DASHBOARD (KPIs, ranking, inventario y últimas ventas)
// -------------------------------------------------------------------------
import { byId } from '../../lib/dom.js';
import { escapeHtml, formatMoney, formatQty } from '../../lib/format.js';
import type { Dashboard, Product } from '../../models.js';

export function dashboardMarkup(): string {
  return `
    <div class="space-y-6">
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div class="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 flex items-start justify-between">
          <div>
            <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">Ingresos Totales</p>
            <h3 id="kpiTotalRevenue" class="text-2xl sm:text-3xl font-extrabold text-emerald-600 mt-1">$0.00</h3>
            <p id="kpiTotalTransactions" class="text-xs text-slate-500 mt-1">0 ventas registradas</p>
          </div>
          <div class="p-3 bg-emerald-50 text-emerald-600 rounded-xl"><i data-lucide="dollar-sign" class="w-6 h-6"></i></div>
        </div>
        <div class="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 flex items-start justify-between">
          <div>
            <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">Mejor Vendedor</p>
            <h3 id="kpiTopSellerName" class="text-xl font-bold text-slate-900 mt-1 truncate max-w-[160px]">-</h3>
            <p id="kpiTopSellerAmount" class="text-xs font-semibold text-emerald-600 mt-1">$0.00 recaudados</p>
          </div>
          <div class="p-3 bg-indigo-50 text-indigo-600 rounded-xl"><i data-lucide="award" class="w-6 h-6"></i></div>
        </div>
        <div class="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 flex items-start justify-between">
          <div>
            <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">Artículo Estrella</p>
            <h3 id="kpiTopProductName" class="text-xl font-bold text-slate-900 mt-1 truncate max-w-[160px]">-</h3>
            <p id="kpiTopProductUnits" class="text-xs text-slate-500 mt-1">0 uds despachadas</p>
          </div>
          <div class="p-3 bg-sky-50 text-sky-600 rounded-xl"><i data-lucide="trending-up" class="w-6 h-6"></i></div>
        </div>
        <div class="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 flex items-start justify-between">
          <div>
            <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">Alertas de Stock</p>
            <h3 id="kpiLowStockCount" class="text-2xl sm:text-3xl font-extrabold text-amber-600 mt-1">0</h3>
            <p class="text-xs text-slate-500 mt-1">Productos bajos o agotados</p>
          </div>
          <div class="p-3 bg-amber-50 text-amber-600 rounded-xl"><i data-lucide="alert-triangle" class="w-6 h-6"></i></div>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div class="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col">
          <div class="mb-4">
            <h3 class="font-bold text-slate-900 text-lg">Recaudación por Usuario</h3>
            <p class="text-xs text-slate-500">Cuánto está generando cada vendedor en caja</p>
          </div>
          <div id="sellerRevenueList" class="space-y-4 flex-1"></div>
        </div>
        <div class="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col">
          <div class="mb-4">
            <h3 class="font-bold text-slate-900 text-lg">Artículos Más Vendidos</h3>
            <p class="text-xs text-slate-500">Top productos por volumen e ingresos</p>
          </div>
          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse">
              <thead>
                <tr class="border-b border-slate-200 text-xs font-semibold text-slate-400 uppercase">
                  <th class="py-2.5">Producto</th>
                  <th class="py-2.5 text-center">Vendidos</th>
                  <th class="py-2.5 text-right">Ingresos</th>
                </tr>
              </thead>
              <tbody id="topProductsTable" class="divide-y divide-slate-100 text-sm"></tbody>
            </table>
          </div>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div class="lg:col-span-2 bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <div>
              <h3 class="font-bold text-slate-900 text-lg">Estado de Inventario Actual</h3>
              <p class="text-xs text-slate-500">Existencias disponibles en tienda</p>
            </div>
            <button data-action="tab" data-tab="products" class="text-xs font-semibold text-emerald-600 hover:text-emerald-700 flex items-center gap-1">
              Gestionar catálogo <i data-lucide="arrow-right" class="w-3.5 h-3.5"></i>
            </button>
          </div>
          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse">
              <thead>
                <tr class="border-b border-slate-200 text-xs font-semibold text-slate-400 uppercase">
                  <th class="py-2.5">Artículo</th>
                  <th class="py-2.5 text-right">Precio Unit.</th>
                  <th class="py-2.5 text-center">Stock</th>
                  <th class="py-2.5 text-right">Estado</th>
                </tr>
              </thead>
              <tbody id="dashboardStockTable" class="divide-y divide-slate-100 text-sm"></tbody>
            </table>
          </div>
        </div>
        <div class="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
          <h3 class="font-bold text-slate-900 text-lg mb-1">Últimas Ventas</h3>
          <p class="text-xs text-slate-500 mb-4">Transacciones recientes en caja</p>
          <div id="recentSalesFeed" class="space-y-3 max-h-[340px] overflow-y-auto pr-1"></div>
        </div>
      </div>
    </div>`;
}

export function renderDashboard(d: Dashboard | null, products: Product[]): void {
  if (!d) return;

  byId('kpiTotalRevenue').textContent = formatMoney(d.totalRevenue);
  byId('kpiTotalTransactions').textContent = `${d.totalTransactions} ventas registradas`;
  byId('kpiTopSellerName').textContent = d.topSeller ? d.topSeller.name : '-';
  byId('kpiTopSellerAmount').textContent = `${formatMoney(d.topSeller?.amount)} recaudados`;
  byId('kpiTopProductName').textContent = d.topProduct ? d.topProduct.name : '-';
  byId('kpiTopProductUnits').textContent = `${formatQty(d.topProduct?.stockQty)} uds despachadas`;
  byId('kpiLowStockCount').textContent = String(d.lowStockCount);

  // Barras de recaudación por usuario
  const maxSellerAmount = Math.max(...d.sellerTotals.map(s => s.amount), 1);
  byId('sellerRevenueList').innerHTML = d.sellerTotals.map(s => {
    const pct = Math.round((s.amount / maxSellerAmount) * 100);
    return `
      <div class="space-y-1.5">
        <div class="flex justify-between text-xs font-bold">
          <span class="text-slate-800">${escapeHtml(s.name)}</span>
          <span class="text-emerald-600">${formatMoney(s.amount)}</span>
        </div>
        <div class="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
          <div class="h-full bg-emerald-500 rounded-full transition-all duration-500" style="width: ${pct}%"></div>
        </div>
      </div>`;
  }).join('');

  byId('topProductsTable').innerHTML = d.topProducts.map(p => `
    <tr class="hover:bg-slate-50">
      <td class="py-2.5 font-semibold text-slate-800">${escapeHtml(p.name)}</td>
      <td class="py-2.5 text-center font-bold text-slate-600">${formatQty(p.stockQty)} uds</td>
      <td class="py-2.5 text-right font-extrabold text-emerald-600">${formatMoney(p.revenue)}</td>
    </tr>`).join('')
    || '<tr><td colspan="3" class="py-4 text-center text-xs text-slate-400">Sin ventas registradas aún</td></tr>';

  byId('dashboardStockTable').innerHTML = products.map(p => {
    let badge = '<span class="px-2 py-0.5 text-[11px] font-bold rounded-full bg-emerald-100 text-emerald-700">Óptimo</span>';
    if (p.stock === 0) badge = '<span class="px-2 py-0.5 text-[11px] font-bold rounded-full bg-rose-100 text-rose-700">Agotado</span>';
    else if (p.stock <= d.lowStockThreshold) badge = '<span class="px-2 py-0.5 text-[11px] font-bold rounded-full bg-amber-100 text-amber-800">Bajo stock</span>';
    return `
      <tr class="hover:bg-slate-50">
        <td class="py-2.5 font-semibold text-slate-800">${escapeHtml(p.name)}</td>
        <td class="py-2.5 text-right text-slate-600">${formatMoney(p.price)}</td>
        <td class="py-2.5 text-center font-bold text-slate-900">${formatQty(p.stock)}</td>
        <td class="py-2.5 text-right">${badge}</td>
      </tr>`;
  }).join('');

  byId('recentSalesFeed').innerHTML = d.recentSales.map(s => `
    <div class="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
      <div>
        <p class="text-xs font-bold text-slate-900">${escapeHtml(s.sellerName)}</p>
        <p class="text-[11px] text-slate-500">${s.items.length} línea(s) • ${escapeHtml(s.time)}</p>
      </div>
      <div class="text-right">
        <p class="text-sm font-extrabold text-emerald-600">${formatMoney(s.total)}</p>
        <p class="text-[10px] text-slate-400">Cambio: ${formatMoney(s.change)}</p>
      </div>
    </div>`).join('')
    || '<p class="text-xs text-slate-400 text-center py-4">Sin ventas todavía</p>';
}
