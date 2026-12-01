// -------------------------------------------------------------------------
// VISTA: PANEL DEL ADMINISTRADOR (pestañas + acciones de cada sección)
// -------------------------------------------------------------------------
import { api } from '../../api.js';
import { byId } from '../../lib/dom.js';
import { store } from '../../store.js';
import { closeModal } from '../../ui/modal.js';
import { renderLayout } from '../../ui/layout.js';
import { showToast, withErrorToast } from '../../ui/toast.js';
import { dashboardMarkup, renderDashboard } from './dashboard.section.js';
import { productsMarkup, renderProducts, openProductModal, readProductForm, setPresetImage, toggleSaleModeFields } from './products.section.js';
import { usersMarkup, renderUsers, renderDeletedUsers, openUserModal, readUserForm, openDeleteUserModal, openPurgeUserModal, formFromModal } from './users.section.js';
const TABS = [
    { id: 'dashboard', label: 'Dashboard', icon: 'bar-chart-3' },
    { id: 'products', label: 'Productos y Stock', icon: 'package' },
    { id: 'users', label: 'Usuarios', icon: 'users' }
];
function adminMarkup() {
    const tabButtons = TABS.map(t => `
    <button data-action="tab" data-tab="${t.id}"
      class="px-4 py-2 rounded-lg text-sm font-semibold transition flex items-center gap-2 text-slate-600 hover:text-slate-900">
      <i data-lucide="${t.icon}" class="w-4 h-4"></i> ${t.label}
    </button>`).join('');
    return `
    <section class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 rounded-2xl shadow-sm border border-slate-200">
        <div>
          <h2 class="text-xl font-bold text-slate-900">Panel de Administración</h2>
          <p class="text-sm text-slate-500">Supervisión de ventas en tiempo real, personal e inventario.</p>
        </div>
        <nav id="adminTabs" class="flex flex-wrap gap-2 bg-slate-100 p-1.5 rounded-xl">${tabButtons}</nav>
      </div>
      <div data-panel="dashboard">${dashboardMarkup()}</div>
      <div data-panel="products" class="hidden">${productsMarkup()}</div>
      <div data-panel="users" class="hidden">${usersMarkup()}</div>
    </section>`;
}
function switchTab(next) {
    document.querySelectorAll('[data-panel]').forEach(panel => {
        panel.classList.toggle('hidden', panel.dataset.panel !== next);
    });
    byId('adminTabs').querySelectorAll('[data-tab]').forEach(btn => {
        const active = btn.dataset.tab === next;
        btn.className = `px-4 py-2 rounded-lg text-sm font-semibold transition flex items-center gap-2 ${active ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'}`;
    });
}
// Vuelve a pedir los datos al backend y pinta todas las secciones
async function refresh() {
    await withErrorToast(async () => {
        const [users, products, dashboard, deletedUsers] = await Promise.all([
            api.get('/users'),
            api.get('/products'),
            api.get('/dashboard'),
            api.get('/users/deleted')
        ]);
        store.users = users;
        store.products = products;
        store.dashboard = dashboard;
        store.deletedUsers = deletedUsers;
    });
    renderDashboard(store.dashboard, store.products);
    renderProducts(store.products);
    renderUsers(store.users, store.currentUserId, store.dashboard?.sellerTotals ?? []);
    renderDeletedUsers(store.deletedUsers);
}
const findProduct = (id) => store.products.find(p => p.id === id) ?? null;
const findUser = (id) => store.users.find(u => u.id === id) ?? null;
const findDeleted = (id) => store.deletedUsers.find(u => u.id === id) ?? null;
export const adminView = {
    async mount(user) {
        if (!user)
            return;
        renderLayout(user, adminMarkup());
        switchTab('dashboard');
        await refresh();
    },
    async action(name, el) {
        const id = el.dataset.id;
        switch (name) {
            case 'tab':
                switchTab((el.dataset.tab ?? 'dashboard'));
                return;
            // ----- Productos -----
            case 'open-product':
                openProductModal(findProduct(id));
                return;
            case 'toggle-sale-modes':
                toggleSaleModeFields(el.closest('form'));
                return;
            case 'preset-image':
                setPresetImage(formFromModal(), el.dataset.url ?? '');
                return;
            case 'save-product': {
                const { id: productId, input } = readProductForm(el);
                const saved = await withErrorToast(() => productId
                    ? api.put(`/products/${productId}`, input)
                    : api.post('/products', input));
                if (!saved)
                    return;
                showToast(productId ? 'Producto y modalidades de venta actualizados' : 'Nuevo producto agregado al inventario');
                closeModal();
                await refresh();
                return;
            }
            case 'delete-product': {
                const product = findProduct(id);
                if (!product || !window.confirm(`¿Eliminar "${product.name}" del catálogo?`))
                    return;
                const result = await withErrorToast(() => api.del(`/products/${product.id}`));
                if (!result)
                    return;
                showToast('Producto eliminado del catálogo', 'warning');
                await refresh();
                return;
            }
            // ----- Usuarios -----
            case 'open-user':
                openUserModal(findUser(id));
                return;
            case 'save-user': {
                const { id: userId, input } = readUserForm(el);
                const saved = await withErrorToast(() => userId
                    ? api.put(`/users/${userId}`, input)
                    : api.post('/users', input));
                if (!saved)
                    return;
                showToast(userId ? 'Datos del usuario actualizados' : 'Nuevo usuario creado con éxito');
                closeModal();
                await refresh();
                return;
            }
            case 'toggle-status': {
                const updated = await withErrorToast(() => api.patch(`/users/${id}/status`));
                if (!updated)
                    return;
                showToast(`Usuario ${updated.status === 'active' ? 'activado' : 'suspendido'}`, updated.status === 'active' ? 'success' : 'warning');
                await refresh();
                return;
            }
            case 'ask-delete-user': {
                const user = findUser(id);
                if (user)
                    openDeleteUserModal(user);
                return;
            }
            case 'confirm-delete-user': {
                closeModal();
                const result = await withErrorToast(() => api.del(`/users/${id}`));
                if (!result)
                    return;
                showToast('Usuario movido a la papelera (90 días de retención)', 'warning');
                await refresh();
                return;
            }
            case 'restore-user': {
                const restored = await withErrorToast(() => api.post(`/users/deleted/${id}/restore`));
                if (!restored)
                    return;
                showToast(`Usuario "${restored.name}" restaurado correctamente`);
                await refresh();
                return;
            }
            case 'ask-purge-user': {
                const deleted = findDeleted(id);
                if (deleted)
                    openPurgeUserModal(deleted);
                return;
            }
            case 'confirm-purge-user': {
                closeModal();
                const result = await withErrorToast(() => api.del(`/users/deleted/${id}`));
                if (!result)
                    return;
                showToast('Usuario eliminado permanentemente del sistema', 'warning');
                await refresh();
                return;
            }
        }
    }
};
