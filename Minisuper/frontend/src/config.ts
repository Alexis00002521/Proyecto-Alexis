// URL base de la API.
// - Si el backend sirve el frontend (http://localhost:3000) se usa la ruta relativa "/api".
// - Si se abre con Live Server (puerto 5500), apunta al backend en el puerto 3000.
export const API_URL: string = window.location.port === '5500'
  ? 'http://localhost:3000/api'
  : '/api';

export const PLACEHOLDER_IMAGE = 'https://placehold.co/400x300/e2e8f0/475569?text=Producto';

export const CATEGORIES = [
  'Bebidas',
  'Granos y Despensa',
  'Lácteos y Huevos',
  'Panadería',
  'Snacks y Otros'
] as const;
