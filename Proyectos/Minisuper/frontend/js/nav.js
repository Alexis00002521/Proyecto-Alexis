// Cambia de ruta. Si ya estamos en esa ruta, fuerza la re-renderización
// (el evento hashchange no se dispara cuando el hash no cambia).
export function go(path) {
    if (location.hash === '#' + path) {
        window.dispatchEvent(new Event('hashchange'));
    }
    else {
        location.hash = path;
    }
}
