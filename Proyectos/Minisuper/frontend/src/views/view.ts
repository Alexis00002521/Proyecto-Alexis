// Contrato que cumple cada vista (login, admin, caja)
import type { User } from '../models.js';

export interface View {
  // Dibuja la vista y carga sus datos. user es null solo en el login.
  mount(user: User | null): Promise<void>;
  // Acciones delegadas: data-action="nombre" en el HTML generado
  action?(name: string, el: HTMLElement, ev: Event): Promise<void> | void;
}
