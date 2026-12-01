// -------------------------------------------------------------------------
// NOTIFICACIONES (toasts)
// -------------------------------------------------------------------------
import { byId } from '../lib/dom.js';
import type { ToastType } from '../models.js';

const COLORS: Record<ToastType, string> = {
  success: 'bg-slate-900 text-white border-emerald-500',
  warning: 'bg-amber-950 text-amber-100 border-amber-500',
  error: 'bg-rose-950 text-rose-100 border-rose-500'
};

export function showToast(message: string, type: ToastType = 'success'): void {
  const container = byId('toast-root');
  const toast = document.createElement('div');
  toast.className = `toast-enter pointer-events-auto border-l-4 ${COLORS[type]} px-4 py-3 rounded-xl shadow-xl text-xs font-semibold flex items-center justify-between gap-2`;
  const span = document.createElement('span');
  span.textContent = message;
  toast.appendChild(span);
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transition = 'opacity 0.25s ease';
    setTimeout(() => toast.remove(), 250);
  }, 3200);
}

// Ejecuta una acción; si falla, muestra el error en un toast y devuelve undefined
export async function withErrorToast<T>(action: () => Promise<T>): Promise<T | undefined> {
  try {
    return await action();
  } catch (err) {
    showToast(err instanceof Error ? err.message : 'Error desconocido', 'error');
    return undefined;
  }
}

export function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : 'Error desconocido';
}
