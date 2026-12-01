// -------------------------------------------------------------------------
// CLIENTE HTTP PARA LA API DEL BACKEND
// -------------------------------------------------------------------------
import { API_URL } from './config.js';
import { store } from './store.js';

interface ApiErrorBody {
  message?: string;
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  let res: Response;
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
  } catch {
    throw new Error('No se pudo conectar con el servidor. ¿Está corriendo el backend?');
  }

  const data: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error((data as ApiErrorBody | null)?.message || `Error ${res.status}`);
  }
  return data as T;
}

export const api = {
  get: <T>(path: string): Promise<T> => request<T>('GET', path),
  post: <T>(path: string, body: unknown = {}): Promise<T> => request<T>('POST', path, body),
  put: <T>(path: string, body: unknown): Promise<T> => request<T>('PUT', path, body),
  patch: <T>(path: string, body: unknown = {}): Promise<T> => request<T>('PATCH', path, body),
  del: <T = { message: string }>(path: string): Promise<T> => request<T>('DELETE', path)
};
