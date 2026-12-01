// -------------------------------------------------------------------------
// CLIENTE HTTP PARA LA API DEL BACKEND
// -------------------------------------------------------------------------
import { API_URL } from './config.js';
import { store } from './store.js';
async function request(method, path, body) {
    let res;
    try {
        res = await fetch(API_URL + path, {
            method,
            headers: {
                'Content-Type': 'application/json',
                // Sesión simulada: el backend identifica al usuario activo con este header
                'x-user-id': store.currentUserId ?? ''
            },
            body: body !== undefined ? JSON.stringify(body) : undefined
        });
    }
    catch {
        throw new Error('No se pudo conectar con el servidor. ¿Está corriendo el backend?');
    }
    const data = await res.json().catch(() => null);
    if (!res.ok) {
        throw new Error(data?.message || `Error ${res.status}`);
    }
    return data;
}
export const api = {
    get: (path) => request('GET', path),
    post: (path, body = {}) => request('POST', path, body),
    put: (path, body) => request('PUT', path, body),
    patch: (path, body = {}) => request('PATCH', path, body),
    del: (path) => request('DELETE', path)
};
