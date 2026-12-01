// -------------------------------------------------------------------------
// ESTADO EN MEMORIA (los datos reales viven en el backend)
// -------------------------------------------------------------------------
import type { AppState, User } from './models.js';

const SESSION_KEY = 'minisuper.currentUserId';

export const store: AppState = {
  currentUserId: localStorage.getItem(SESSION_KEY),
  users: [],
  deletedUsers: [],
  products: [],
  sales: [],
  restocks: [],
  dashboard: null,
  cart: []
};

export function setSession(userId: string | null): void {
  store.currentUserId = userId;
  if (userId) localStorage.setItem(SESSION_KEY, userId);
  else localStorage.removeItem(SESSION_KEY);
}

export function getCurrentUser(): User | null {
  return store.users.find(u => u.id === store.currentUserId) ?? null;
}

export function isActiveAdmin(user: User | null): boolean {
  return user !== null && user.role === 'admin' && user.status === 'active';
}
