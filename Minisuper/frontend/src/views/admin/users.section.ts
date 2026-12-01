// -------------------------------------------------------------------------
// SECCIÓN ADMIN: USUARIOS, PAPELERA Y MODALES DE CONFIRMACIÓN
// -------------------------------------------------------------------------
import { byId, query } from '../../lib/dom.js';
import { escapeHtml, formatDeletionDate, formatMoney } from '../../lib/format.js';
import { modalCard, openModal } from '../../ui/modal.js';
import type { DeletedUser, SellerTotal, User, UserInput, UserRole, UserStatus } from '../../models.js';

const roleLabel = (role: UserRole): string => role === 'admin' ? 'Administrador' : 'Vendedor';

export function usersMarkup(): string {
  return `
    <div class="space-y-6">
      <div class="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h3 class="text-lg font-bold text-slate-900">Gestión de Personal y Accesos</h3>
            <p class="text-sm text-slate-500">Crea, edita, suspende o elimina cuentas de vendedores y administradores.</p>
          </div>
          <button data-action="open-user" class="bg-slate-900 hover:bg-slate-800 text-white font-semibold px-4 py-2.5 rounded-xl shadow-sm transition flex items-center justify-center gap-2">
            <i data-lucide="user-plus" class="w-5 h-5"></i> Crear Usuario
          </button>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="border-b border-slate-200 text-xs font-semibold text-slate-400 uppercase bg-slate-50">
                <th class="py-3 px-4">Usuario</th>
                <th class="py-3 px-4">Rol</th>
                <th class="py-3 px-4 text-right">Ventas Generadas</th>
                <th class="py-3 px-4 text-center">Estado</th>
                <th class="py-3 px-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody id="adminUsersTable" class="divide-y divide-slate-100 text-sm"></tbody>
          </table>
        </div>
      </div>

      <div class="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 space-y-4">
        <div class="flex items-center gap-3">
          <div class="p-2.5 bg-slate-100 text-slate-600 rounded-xl"><i data-lucide="trash-2" class="w-5 h-5"></i></div>
          <div>
            <h3 class="text-base font-bold text-slate-900 flex items-center gap-2">
              Usuarios Eliminados (Papelera)
              <span id="deletedUsersCountBadge" class="text-xs font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">0</span>
            </h3>
            <p class="text-xs text-slate-500">Cuentas enviadas a papelera antes de su purga definitiva.</p>
          </div>
        </div>
        <div class="bg-amber-50/80 border border-amber-200/80 rounded-xl p-3.5 flex items-start gap-3 text-xs text-amber-900">
          <i data-lucide="clock" class="w-4 h-4 text-amber-600 shrink-0 mt-0.5"></i>
          <p class="leading-relaxed">
            <strong>Política de retención de 90 días:</strong> Los usuarios eliminados permanecen en esta sección durante <strong>90 días</strong> antes de ser eliminados permanentemente del sistema. Durante este periodo no pueden iniciar sesión, pero puedes restaurar su acceso o purgarlos manualmente.
          </p>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="border-b border-slate-200 text-xs font-semibold text-slate-400 uppercase bg-slate-50">
                <th class="py-3 px-4">Usuario</th>
                <th class="py-3 px-4">Rol Anterior</th>
                <th class="py-3 px-4">Fecha Eliminación</th>
                <th class="py-3 px-4 text-center">Tiempo Restante</th>
                <th class="py-3 px-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody id="adminDeletedUsersTable" class="divide-y divide-slate-100 text-sm"></tbody>
          </table>
        </div>
      </div>
    </div>`;
}

export function renderUsers(users: User[], currentId: string | null, sellerTotals: SellerTotal[]): void {
  const salesByUser = Object.fromEntries(sellerTotals.map(s => [s.id, s.amount]));

  byId('adminUsersTable').innerHTML = users.map(u => {
    const isCurrent = u.id === currentId;
    const id = escapeHtml(u.id);
    return `
      <tr class="hover:bg-slate-50">
        <td class="py-3.5 px-4 font-bold text-slate-900">
          ${escapeHtml(u.name)} ${isCurrent ? '<span class="text-[10px] bg-indigo-100 text-indigo-700 px-1.5 py-0.5 rounded ml-1">Tú</span>' : ''}
        </td>
        <td class="py-3.5 px-4">
          <span class="px-2.5 py-1 text-xs font-semibold rounded-lg ${u.role === 'admin' ? 'bg-indigo-50 text-indigo-700' : 'bg-slate-100 text-slate-700'}">${roleLabel(u.role)}</span>
        </td>
        <td class="py-3.5 px-4 text-right font-extrabold text-emerald-600">${formatMoney(salesByUser[u.id])}</td>
        <td class="py-3.5 px-4 text-center">
          <span class="px-2.5 py-1 text-xs font-bold rounded-full ${u.status === 'active' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}">
            ${u.status === 'active' ? 'Activo' : 'Suspendido'}
          </span>
        </td>
        <td class="py-3.5 px-4 text-right space-x-1">
          <button data-action="open-user" data-id="${id}" class="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition">Editar</button>
          ${isCurrent ? '' : `
            <button data-action="toggle-status" data-id="${id}" class="px-2.5 py-1.5 ${u.status === 'active' ? 'bg-amber-100 hover:bg-amber-200 text-amber-800' : 'bg-emerald-100 hover:bg-emerald-200 text-emerald-800'} rounded-lg text-xs font-semibold transition">
              ${u.status === 'active' ? 'Suspender' : 'Activar'}
            </button>
            <button data-action="ask-delete-user" data-id="${id}" class="px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg text-xs font-semibold transition">Eliminar</button>`}
        </td>
      </tr>`;
  }).join('');
}

export function renderDeletedUsers(deleted: DeletedUser[]): void {
  byId('deletedUsersCountBadge').textContent = String(deleted.length);
  const tbody = byId('adminDeletedUsersTable');

  if (deleted.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" class="py-6 text-center text-slate-400 text-xs">No hay usuarios en la papelera de eliminación.</td></tr>';
    return;
  }

  tbody.innerHTML = deleted.map(u => {
    const badge = u.remainingDays <= 10
      ? 'bg-rose-100 text-rose-700 border border-rose-200'
      : 'bg-amber-100 text-amber-800 border border-amber-200';
    const id = escapeHtml(u.id);
    return `
      <tr class="hover:bg-slate-50/80 text-slate-600">
        <td class="py-3.5 px-4 font-semibold text-slate-700">
          <div class="flex items-center gap-2"><span class="w-2 h-2 rounded-full bg-slate-300"></span><span>${escapeHtml(u.name)}</span></div>
        </td>
        <td class="py-3.5 px-4">
          <span class="px-2.5 py-1 text-xs font-medium rounded-lg bg-slate-100 text-slate-600">${roleLabel(u.role)}</span>
        </td>
        <td class="py-3.5 px-4 text-xs text-slate-500">${formatDeletionDate(u.deletedAt)}</td>
        <td class="py-3.5 px-4 text-center">
          <span class="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold rounded-full ${badge}">
            ${u.remainingDays} ${u.remainingDays === 1 ? 'día restante' : 'días restantes'}
          </span>
        </td>
        <td class="py-3.5 px-4 text-right space-x-1.5">
          <button data-action="restore-user" data-id="${id}" class="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg text-xs font-semibold transition">Restaurar</button>
          <button data-action="ask-purge-user" data-id="${id}" class="px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg text-xs font-semibold transition">Eliminar ahora</button>
        </td>
      </tr>`;
  }).join('');
}

export function openUserModal(user: User | null): void {
  const val = (v: unknown): string => escapeHtml(v ?? '');
  const roleOption = (value: UserRole, label: string, current: UserRole | undefined): string =>
    `<option value="${value}" ${current === value ? 'selected' : ''}>${label}</option>`;
  const statusOption = (value: UserStatus, label: string, current: UserStatus | undefined): string =>
    `<option value="${value}" ${current === value ? 'selected' : ''}>${label}</option>`;

  openModal(modalCard(`
    <div class="flex items-center justify-between border-b border-slate-100 pb-3">
      <h3 class="text-lg font-bold text-slate-900">${user ? 'Editar Usuario' : 'Crear Nuevo Usuario'}</h3>
      <button data-action="close-modal" class="text-slate-400 hover:text-slate-700">✕</button>
    </div>
    <form data-action="save-user" data-on="submit" class="space-y-4">
      <input type="hidden" name="id" value="${val(user?.id)}">
      <div>
        <label class="block text-xs font-bold uppercase text-slate-600 mb-1">Nombre Completo *</label>
        <input type="text" name="name" required value="${val(user?.name)}" placeholder="Ej. Sofía Ramírez"
          class="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500">
      </div>
      <div>
        <label class="block text-xs font-bold uppercase text-slate-600 mb-1">Rol del Sistema *</label>
        <select name="role" class="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500">
          ${roleOption('seller', 'Vendedor (Acceso a Caja y Reabastecimiento)', user?.role)}
          ${roleOption('admin', 'Administrador (Acceso Total y Dashboard)', user?.role)}
        </select>
      </div>
      <div>
        <label class="block text-xs font-bold uppercase text-slate-600 mb-1">Estado de la Cuenta</label>
        <select name="status" class="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500">
          ${statusOption('active', 'Activo', user?.status)}
          ${statusOption('suspended', 'Suspendido', user?.status)}
        </select>
      </div>
      <div class="flex justify-end gap-2 pt-2">
        <button type="button" data-action="close-modal" class="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-xl">Cancelar</button>
        <button type="submit" class="px-5 py-2 text-sm font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-xl shadow-sm">Guardar Usuario</button>
      </div>
    </form>`));
}

export function readUserForm(form: HTMLFormElement): { id: string; input: UserInput } {
  const fd = new FormData(form);
  return {
    id: String(fd.get('id') ?? ''),
    input: {
      name: String(fd.get('name') ?? '').trim(),
      role: String(fd.get('role')) as UserRole,
      status: String(fd.get('status')) as UserStatus
    }
  };
}

// Confirmación segura: el botón primario "No, cancelar" tiene el foco al abrir
function confirmCard(icon: string, title: string, message: string, confirmAction: string, confirmLabel: string, cancelLabel: string, id: string): string {
  return modalCard(`
    <div class="flex items-start gap-4">
      <div class="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0 text-xl">${icon}</div>
      <div class="space-y-1.5">
        <h3 class="text-lg font-extrabold text-slate-900">${title}</h3>
        <p class="text-sm text-slate-600 leading-relaxed">${message}</p>
      </div>
    </div>
    <div class="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-500">
      Por seguridad, presionar <strong>Enter</strong> cancelará esta operación automáticamente.
    </div>
    <div class="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-1">
      <button type="button" data-action="${confirmAction}" data-id="${escapeHtml(id)}"
        class="px-4 py-2.5 text-sm font-semibold text-rose-600 bg-white hover:bg-rose-50 border border-rose-200 rounded-xl transition">${confirmLabel}</button>
      <button type="button" data-action="close-modal" data-autofocus
        class="px-5 py-2.5 text-sm font-bold text-white bg-slate-900 hover:bg-slate-800 focus:outline-none focus:ring-4 focus:ring-emerald-500/40 rounded-xl shadow-md transition">${cancelLabel}</button>
    </div>`);
}

export function openDeleteUserModal(user: User): void {
  openModal(confirmCard(
    '⚠',
    'Mover usuario a la papelera',
    `¿Estás seguro de eliminar al usuario <strong class="text-slate-900">${escapeHtml(user.name)}</strong> (<span class="font-semibold text-slate-700">${roleLabel(user.role)}</span>)? Pasará a la papelera durante <strong>90 días</strong> antes de eliminarse permanentemente.`,
    'confirm-delete-user', 'Sí, eliminar', 'No, cancelar', user.id
  ));
}

export function openPurgeUserModal(user: DeletedUser): void {
  openModal(confirmCard(
    '🔥',
    'Eliminar permanentemente ahora',
    `¿Deseas eliminar definitivamente a <strong class="text-slate-900">${escapeHtml(user.name)}</strong> ahora mismo? Aún le quedan <strong>${user.remainingDays} días</strong> en papelera y esta acción es irreversible.`,
    'confirm-purge-user', 'Sí, eliminar ahora', 'No, cancelar', user.id
  ));
}

export function formFromModal(): HTMLFormElement {
  return query<HTMLFormElement>(byId('modal-root'), 'form');
}
