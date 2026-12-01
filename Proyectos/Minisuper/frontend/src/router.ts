// -------------------------------------------------------------------------
// ROUTER POR HASH: #/login · #/admin · #/caja
// Protege las rutas según la sesión y el rol del usuario.
// -------------------------------------------------------------------------
import { loadCore } from './data.js';
import { go } from './nav.js';
import { getCurrentUser, isActiveAdmin } from './store.js';
import { showToast, errorMessage } from './ui/toast.js';
import type { View } from './views/view.js';
import { loginView } from './views/login/login.view.js';
import { adminView } from './views/admin/admin.view.js';
import { sellerView } from './views/seller/seller.view.js';
import type { User } from './models.js';

let activeView: View | null = null;

export const getActiveView = (): View | null => activeView;

async function show(view: View, user: User | null): Promise<void> {
  activeView = view;
  await view.mount(user);
}

export async function route(): Promise<void> {
  const path = location.hash.replace(/^#/, '') || '/';

  if (path === '/login') {
    await show(loginView, null);
    return;
  }

  try {
    await loadCore();
  } catch (err) {
    showToast(errorMessage(err), 'error');
    return;
  }

  const user = getCurrentUser();
  if (!user) {
    go('/login');
    return;
  }

  const admin = isActiveAdmin(user);
  if (path === '/admin') {
    if (!admin) go('/caja');
    else await show(adminView, user);
    return;
  }
  if (path === '/caja') {
    if (admin) go('/admin');
    else await show(sellerView, user);
    return;
  }
  // Ruta desconocida o "/": enviar a la página del rol
  go(admin ? '/admin' : '/caja');
}
