const SESSION_KEY = 'minisuper.currentUserId';
export const store = {
    currentUserId: localStorage.getItem(SESSION_KEY),
    users: [],
    deletedUsers: [],
    products: [],
    sales: [],
    restocks: [],
    dashboard: null,
    cart: []
};
export function setSession(userId) {
    store.currentUserId = userId;
    if (userId)
        localStorage.setItem(SESSION_KEY, userId);
    else
        localStorage.removeItem(SESSION_KEY);
}
export function getCurrentUser() {
    return store.users.find(u => u.id === store.currentUserId) ?? null;
}
export function isActiveAdmin(user) {
    return user !== null && user.role === 'admin' && user.status === 'active';
}
