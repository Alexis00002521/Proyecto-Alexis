// -------------------------------------------------------------------------
// ESTRUCTURA COMÚN: barra superior + contenedor principal
// -------------------------------------------------------------------------
import { appRoot, render } from '../lib/dom.js';
import { escapeHtml } from '../lib/format.js';
import type { User } from '../models.js';

function headerHtml(user: User): string {
  const isAdmin = user.role === 'admin';
  const badgeClass = isAdmin
    ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
    : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30';

  return `
    <header class="bg-slate-900 text-white shadow-lg sticky top-0 z-40 border-b border-slate-800">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <a href="#/" class="flex items-center gap-3">
          <div class="bg-emerald-500 text-slate-950 p-2 rounded-xl shadow-md shadow-emerald-500/20">
            <i data-lucide="store" class="w-6 h-6 stroke-[2.5]"></i>
          </div>
          <div>
            <h1 class="font-extrabold text-lg tracking-tight leading-none">MiniSúper <span class="text-emerald-400">Pro</span></h1>
            <p class="text-[11px] text-slate-400 hidden sm:block">Sistema POS &amp; Control de Inventario ($ USD)</p>
          </div>
        </a>
        <div class="flex items-center gap-2 sm:gap-3 bg-slate-800/90 p-1.5 rounded-xl border border-slate-700">
          <div class="flex items-center gap-1.5 pl-2 text-xs text-slate-300 font-medium">
            <i data-lucide="user-check" class="w-4 h-4 text-emerald-400"></i>
            <span>${escapeHtml(user.name)}</span>
          </div>
          <span class="px-2.5 py-1 text-xs font-bold rounded-lg uppercase tracking-wider ${badgeClass}">${isAdmin ? 'Admin' : 'Vendedor'}</span>
          <button type="button" data-action="logout"
            class="text-xs font-semibold text-slate-300 hover:text-white px-2.5 py-1.5 rounded-lg hover:bg-slate-700 transition flex items-center gap-1.5">
            <i data-lucide="log-out" class="w-3.5 h-3.5"></i> Cambiar usuario
          </button>
        </div>
      </div>
    </header>`;
}

// Página con barra superior y contenido principal
export function renderLayout(user: User, content: string): void {
  render(appRoot(), `
    ${headerHtml(user)}
    <main class="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">${content}</main>
  `);
}

// Página sin barra superior (login)
export function renderBare(content: string): void {
  render(appRoot(), content);
}
