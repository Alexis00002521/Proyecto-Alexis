// -------------------------------------------------------------------------
// PUNTO DE ENTRADA: enruta y delega los eventos de la interfaz
// -------------------------------------------------------------------------
import { route, getActiveView } from './router.js';
import { closeModal } from './ui/modal.js';
import { showToast, errorMessage } from './ui/toast.js';
import { setSession } from './store.js';
import { go } from './nav.js';
import { PLACEHOLDER_IMAGE } from './config.js';

// Acciones comunes a todas las vistas
function handleGlobalAction(name: string): boolean {
  if (name === 'close-modal') {
    closeModal();
    return true;
  }
  if (name === 'logout') {
    setSession(null);
    go('/login');
    return true;
  }
  return false;
}

// Un solo listener para toda la app: busca el data-action más cercano.
// data-on indica el tipo de evento (por defecto "click").
function dispatch(ev: Event): void {
  const target = ev.target instanceof Element ? ev.target : null;
  const el = target?.closest<HTMLElement>('[data-action]');
  if (!el || (el.dataset.on ?? 'click') !== ev.type) return;

  const name = el.dataset.action ?? '';
  if (ev.type === 'submit') ev.preventDefault();
  if (handleGlobalAction(name)) return;

  const view = getActiveView();
  if (!view?.action) return;
  Promise.resolve(view.action(name, el, ev)).catch(err => showToast(errorMessage(err), 'error'));
}

for (const type of ['click', 'submit', 'change', 'input'] as const) {
  document.addEventListener(type, dispatch);
}

// Imágenes que no cargan muestran el placeholder (sin onerror en el HTML)
document.addEventListener('error', (ev) => {
  if (ev.target instanceof HTMLImageElement && ev.target.src !== PLACEHOLDER_IMAGE) {
    ev.target.src = PLACEHOLDER_IMAGE;
  }
}, true);

window.addEventListener('hashchange', () => { void route(); });
void route();
