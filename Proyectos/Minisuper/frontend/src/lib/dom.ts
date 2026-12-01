// -------------------------------------------------------------------------
// AYUDAS PARA EL DOM
// -------------------------------------------------------------------------
export function byId<T extends HTMLElement = HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Falta el elemento #${id} en la página`);
  return el as T;
}

// Busca dentro de un contenedor; lanza error si no existe (evita nulls silenciosos)
export function query<T extends HTMLElement = HTMLElement>(root: ParentNode, selector: string): T {
  const el = root.querySelector<T>(selector);
  if (!el) throw new Error(`Falta el elemento "${selector}"`);
  return el;
}

// Pinta HTML en un contenedor y vuelve a crear los iconos Lucide
export function render(target: HTMLElement, html: string): void {
  target.innerHTML = html;
  lucide.createIcons();
}

export function appRoot(): HTMLElement {
  return byId('app');
}
