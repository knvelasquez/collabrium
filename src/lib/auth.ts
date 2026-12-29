// Sesión y llamadas al servidor (collabrium-server) para cuentas y salas.

export const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
const TOKEN_KEY = 'collabrium_token';

export interface Plan {
  code: string;
  name: string;
  maxParticipants: number;
  maxDurationMinutes: number;
  maxActiveRooms: number;
  fullFeatures?: boolean;
}

export interface AuthUser {
  id: string;
  email: string | null;
  isGuest?: boolean;
  /** Hasta cuándo tiene Premium (null si nunca lo tuvo). */
  premiumUntil?: string | null;
  trialUsed?: boolean;
  name: string;
  avatarUrl: string | null;
  plan: Plan;
}

export interface RoomSummary {
  code: string;
  name: string;
  plan: string;
  maxParticipants: number;
  createdAt: string;
  remainingMs: number;
  closed: boolean;
  expired: boolean;
  isOwner: boolean;
  connected: number;
  isDemo?: boolean;
  waiting?: boolean;
}

/** Crea un invitado (solo apodo), guarda su sesión y devuelve el usuario. */
export async function startGuest(name: string, room?: string): Promise<AuthUser> {
  const { token, user } = await api<{ token: string; user: AuthUser }>('/auth/guest', { method: 'POST', body: { name, room } });
  setToken(token);
  return user;
}

export const getToken = (): string | null =>
  typeof window === 'undefined' ? null : localStorage.getItem(TOKEN_KEY);
export const setToken = (token: string) => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

/** Llama al servidor con la sesión actual. Lanza un Error con el mensaje que devuelve el servidor. */
export async function api<T>(path: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
  const token = getToken();
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method: options.method ?? 'GET',
      headers: {
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: options.body ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new Error('No hay conexión con el servidor.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error ?? 'Ocurrió un error.'), { status: res.status, data });
  return data as T;
}

/** Cierra la sesión en el servidor y en este navegador. */
export async function logout() {
  try {
    await api('/auth/logout', { method: 'POST' });
  } catch {
    // aunque falle, se borra la sesión local
  }
  clearToken();
}

/** Solo rutas internas: evita redirigir a otro sitio con ?next=https://... */
export const safeNext = (value: string | null | undefined, fallback = '/rooms') =>
  value && value.startsWith('/') && !value.startsWith('//') ? value : fallback;

export interface PlanPrice {
  plan: string;
  currency: string;
  amount: number;
  durationDays: number;
  enabled: boolean;
}

/** Pide a Mercado Pago la página de pago de Premium y lleva al usuario allí. */
export async function startCheckout(): Promise<void> {
  const { url } = await api<{ url: string }>('/payments/checkout', { method: 'POST', body: {} });
  window.location.assign(url);
}
