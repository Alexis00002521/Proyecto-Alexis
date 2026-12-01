// -------------------------------------------------------------------------
// MODALES: se crean al abrirse y se destruyen al cerrarse
// -------------------------------------------------------------------------
import { byId, render } from '../lib/dom.js';

// Abre un modal. El elemento con data-autofocus recibe el foco
// (en las confirmaciones es "No, cancelar": así Enter no elimina por accidente).
export function openModal(cardHtml: string): void {
  render(
    byId('modal-root'),
    `<div class="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">${cardHtml}</div>`
  );
  byId('modal-root').querySelector<HTMLElement>('[data-autofocus]')?.focus();
}

export function closeModal(): void {
  byId('modal-root').innerHTML = '';
}

// Tarjeta blanca estándar de los modales
export function modalCard(inner: string, width = 'max-w-md'): string {
  return `<div class="bg-white rounded-2xl shadow-2xl ${width} w-full p-6 space-y-5 border border-slate-200">${inner}</div>`;
}
