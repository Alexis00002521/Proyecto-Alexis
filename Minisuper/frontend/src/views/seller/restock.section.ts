// -------------------------------------------------------------------------
// SECCIÓN CAJA: reabastecimiento (compras a proveedores)
// -------------------------------------------------------------------------
import { byId } from '../../lib/dom.js';
import { escapeHtml, formatQty } from '../../lib/format.js';
import { store } from '../../store.js';

const SUPPLIERS = [
  'Distribuidora de Jugos del Valle',
  'Embotelladora Central',
  'Granos Básicos S.A.',
  'Panificadora La Espiga',
  'Lácteos Frescos del Norte'
];

export function restockMarkup(): string {
  return `
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div class="lg:col-span-5 bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
        <div class="flex items-center gap-2.5 mb-4">
          <div class="p-2.5 bg-amber-100 text-amber-700 rounded-xl"><i data-lucide="package-plus" class="w-6 h-6"></i></div>
          <div>
            <h3 class="font-bold text-slate-900 text-lg">Registrar Compra a Proveedor</h3>
            <p class="text-xs text-slate-500">Suma unidades a productos existentes en inventario.</p>
          </div>
        </div>

        <form data-action="restock-submit" data-on="submit" class="space-y-4">
          <div>
            <label class="block text-xs font-bold uppercase text-slate-600 mb-1">Producto en Inventario *</label>
            <select id="restockProductSelect" name="productId" required
              class="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"></select>
          </div>
          <div>
            <label class="block text-xs font-bold uppercase text-slate-600 mb-1">Proveedor *</label>
            <input type="text" name="supplier" required list="suppliersList" placeholder="Ej. Distribuidora de Jugos del Valle"
              class="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500">
            <datalist id="suppliersList">
              ${SUPPLIERS.map(s => `<option value="${escapeHtml(s)}"></option>`).join('')}
            </datalist>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-bold uppercase text-slate-600 mb-1">Unidades Recibidas *</label>
              <input type="number" name="quantity" required min="1" value="12"
                class="w-full px-3.5 py-2.5 text-sm font-bold bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500">
            </div>
            <div>
              <label class="block text-xs font-bold uppercase text-slate-600 mb-1">Costo Total Compra ($)</label>
              <input type="number" name="cost" step="0.01" min="0" placeholder="Opcional"
                class="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500">
            </div>
          </div>
          <button type="submit" class="w-full py-3 px-4 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl shadow-sm transition flex items-center justify-center gap-2">
            <i data-lucide="truck" class="w-5 h-5 text-emerald-400"></i> Registrar Entrada de Mercancía
          </button>
        </form>
      </div>

      <div class="lg:col-span-7 bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
        <h3 class="font-bold text-slate-900 text-lg mb-1">Historial de Reabastecimiento</h3>
        <p class="text-xs text-slate-500 mb-4">Entradas recientes de mercancía registradas por el personal.</p>
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="border-b border-slate-200 text-xs font-semibold text-slate-400 uppercase">
                <th class="py-2.5">Producto</th>
                <th class="py-2.5">Proveedor</th>
                <th class="py-2.5 text-center">+ Cant.</th>
                <th class="py-2.5">Registró</th>
                <th class="py-2.5 text-right">Hora</th>
              </tr>
            </thead>
            <tbody id="restockHistoryTable" class="divide-y divide-slate-100 text-sm"></tbody>
          </table>
        </div>
      </div>
    </div>`;
}

export function renderRestock(): void {
  const select = byId<HTMLSelectElement>('restockProductSelect');
  const previous = select.value;
  select.innerHTML = store.products.map(p => `
    <option value="${escapeHtml(p.id)}" ${p.id === previous ? 'selected' : ''}>${escapeHtml(p.name)} (Stock actual: ${formatQty(p.stock)} uds)</option>`).join('');

  byId('restockHistoryTable').innerHTML = [...store.restocks].reverse().map(r => `
    <tr class="hover:bg-slate-50">
      <td class="py-3 font-bold text-slate-800">${escapeHtml(r.productName)}</td>
      <td class="py-3 text-slate-600">${escapeHtml(r.supplier)}</td>
      <td class="py-3 text-center"><span class="px-2 py-0.5 bg-emerald-100 text-emerald-700 font-extrabold text-xs rounded-full">+${r.quantity}</span></td>
      <td class="py-3 text-xs text-slate-500">${escapeHtml(r.userName)}</td>
      <td class="py-3 text-right text-xs text-slate-400">${escapeHtml(r.time)}</td>
    </tr>`).join('')
    || '<tr><td colspan="5" class="py-4 text-center text-xs text-slate-400">Sin entradas registradas</td></tr>';
}

export function readRestockForm(form: HTMLFormElement): { productId: string; supplier: string; quantity: number; cost: number } {
  const fd = new FormData(form);
  return {
    productId: String(fd.get('productId') ?? ''),
    supplier: String(fd.get('supplier') ?? '').trim(),
    quantity: parseInt(String(fd.get('quantity') ?? ''), 10),
    cost: parseFloat(String(fd.get('cost') ?? '')) || 0
  };
}

export function resetRestockForm(form: HTMLFormElement): void {
  form.reset();
  (form.elements.namedItem('quantity') as HTMLInputElement).value = '12';
}
