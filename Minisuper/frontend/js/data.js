// Carga de datos base que necesitan todas las vistas protegidas
import { api } from './api.js';
import { store } from './store.js';
export async function loadCore() {
    const [users, products] = await Promise.all([
        api.get('/users'),
        api.get('/products')
    ]);
    store.users = users;
    store.products = products;
}
