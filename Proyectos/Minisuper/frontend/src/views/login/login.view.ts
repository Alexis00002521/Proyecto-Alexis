// -------------------------------------------------------------------------
// VISTA: INICIO DE SESIÓN (elegir usuario)
// -------------------------------------------------------------------------
import { api } from '../../api.js';
import { appRoot, render } from '../../lib/dom.js';
import { escapeHtml, getInitials } from '../../lib/format.js';
import { go } from '../../nav.js';
import { setSession, store } from '../../store.js';
import { showToast, errorMessage } from '../../ui/toast.js';
import type { User } from '../../models.js';
import type { View } from '../view.js';

function userButton(u: User): string {
  const isAdmin = u.role === 'admin';
  const suspended = u.status !== 'active';
  return `
    <button type="button" data-action="login" data-id="${escapeHtml(u.id)}"
      class="flex items-center gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm hover:border-emerald-400 hover:shadow-md transition text-left">
      <div class="w-12 h-12 rounded-xl font-bold flex items-center justify-center text-lg ${isAdmin ? 'bg-indigo-100 text-indigo-700' : 'bg-emerald-100 text-emerald-700'}">
        ${escapeHtml(getInitials(u.name))}
      </div>
      <div class="flex-1 min-w-0">
        <p class="font-bold text-slate-900 truncate">${escapeHtml(u.name)}</p>
        <p class="text-xs text-slate-500">
          ${isAdmin ? 'Administrador' : 'Vendedor'}${suspended ? ' · <span class="text-rose-600 font-semibold">Suspendido</span>' : ''}
        </p>
      </div>
      <i data-lucide="chevron-right" class="w-5 h-5 text-slate-400"></i>
    </button>`;
}

function loginMarkup(users: User[]): string {
  return `
    <main class="flex-1 max-w-3xl w-full mx-auto px-4 py-10 space-y-8">
      <div class="text-center space-y-3">
        <div class="inline-flex bg-emerald-500 text-slate-950 p-3 rounded-2xl shadow-md shadow-emerald-500/20">
          <i data-lucide="store" class="w-8 h-8 stroke-[2.5]"></i>
        </div>
        <h2 class="text-2xl font-extrabold text-slate-900">MiniSúper <span class="text-emerald-600">Pro</span></h2>
        <p class="text-sm text-slate-500">Selecciona tu usuario para entrar</p>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        ${users.map(userButton).join('') || '<p class="col-span-full text-center text-sm text-slate-400">No hay usuarios registrados.</p>'}
      </div>
      <p class="text-xs text-slate-400 text-center">Sesión simulada: no hay contraseña en este prototipo.</p>
    </main>`;
}

export const loginView: View = {
  async mount(): Promise<void> {
    render(appRoot(), '<main class="flex-1 flex items-center justify-center text-sm text-slate-400">Cargando usuarios…</main>');
    try {
      store.users = await api.get<User[]>('/users');
    } catch (err) {
      showToast(errorMessage(err), 'error');
    }
    render(appRoot(), loginMarkup(store.users));
  },

  action(name: string, el: HTMLElement): void {
    if (name !== 'login') return;
    const user = store.users.find(u => u.id === el.dataset.id);
    if (!user) return;
    setSession(user.id);
    go(user.role === 'admin' && user.status === 'active' ? '/admin' : '/caja');
  }
};
