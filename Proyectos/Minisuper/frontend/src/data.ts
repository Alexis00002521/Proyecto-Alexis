// Carga de datos base que necesitan todas las vistas protegidas
import { api } from './api.js';
import { store } from './store.js';
import type { Product, User } from './models.js';

export async function loadCore(): Promise<void> {
  const [users, products] = await Promise.all([
    api.get<User[]>('/users'),
    api.get<Product[]>('/products')
  ]);
  store.users = users;
  store.products = products;
}
