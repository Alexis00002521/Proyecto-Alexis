// -------------------------------------------------------------------------
// AYUDAS PARA EL DOM
// -------------------------------------------------------------------------
export function byId(id) {
    const el = document.getElementById(id);
    if (!el)
        throw new Error(`Falta el elemento #${id} en la página`);
    return el;
}
// Busca dentro de un contenedor; lanza error si no existe (evita nulls silenciosos)
export function query(root, selector) {
    const el = root.querySelector(selector);
    if (!el)
        throw new Error(`Falta el elemento "${selector}"`);
    return el;
}
// Pinta HTML en un contenedor y vuelve a crear los iconos Lucide
export function render(target, html) {
    target.innerHTML = html;
    lucide.createIcons();
}
export function appRoot() {
    return byId('app');
}
