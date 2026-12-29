'use client';

import { useEffect, useState } from 'react';
import { api, getToken, logout, startCheckout, type AuthUser, type PlanPrice, type RoomSummary } from '@/lib/auth';

const storageKey = (userId: string) => `collabrium_current_room:${userId}`;

const input =
  'w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 dark:border-gray-600 dark:bg-gray-700 dark:text-white';

export default function RoomsPage() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [name, setName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // Sala vigente de esta cuenta: se recuerda en el navegador para mostrarla al volver atrás
  const [current, setCurrent] = useState<{ code: string; name: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [price, setPrice] = useState<PlanPrice | null>(null);

  useEffect(() => {
    api<PlanPrice>('/payments/price').then(setPrice).catch(() => null);
  }, []);

  useEffect(() => {
    if (!getToken()) {
      window.location.replace('/login?next=/rooms');
      return;
    }
    api<{ user: AuthUser }>('/auth/me')
      .then(({ user: u }) => {
        setUser(u);
        const saved = localStorage.getItem(storageKey(u.id));
        if (!saved) return;
        // Una sola consulta liviana para saber si sigue viva (cerrada o vencida se olvida)
        try {
          const room = JSON.parse(saved) as { code: string; name: string };
          api<{ closed: boolean; expired: boolean }>(`/rooms/${room.code}/preview`)
            .then((p) => (p.closed || p.expired ? localStorage.removeItem(storageKey(u.id)) : setCurrent(room)))
            .catch(() => localStorage.removeItem(storageKey(u.id)));
        } catch {
          localStorage.removeItem(storageKey(u.id));
        }
      })
      .catch(() => window.location.replace('/login?next=/rooms'));
  }, []);

  const remember = (room: { code: string; name: string } | null) => {
    setCurrent(room);
    if (!user) return;
    if (room) localStorage.setItem(storageKey(user.id), JSON.stringify(room));
    else localStorage.removeItem(storageKey(user.id));
  };

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const room = await api<RoomSummary>('/rooms', { method: 'POST', body: { name } });
      remember({ code: room.code, name: room.name });
      setBusy(false);
    } catch (err) {
      const e = err as Error & { status?: number; data?: { active?: { code: string; name: string } | null } };
      setError(e.message);
      if (e.status === 409 && e.data?.active) {
        remember(e.data.active);
        setError(null);
      }
      setBusy(false);
    }
  };

  const link = current ? `${typeof window === 'undefined' ? '' : window.location.origin}/room/${current.code}` : '';
  const copy = async () => {
    await navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  const share = async () => {
    if (!current) return;
    if (typeof navigator.share === 'function') {
      await navigator.share({ title: current.name, text: 'Únete a mi sala de Collabrium', url: link }).catch(() => null);
    } else {
      await copy();
    }
  };

  const removeRoom = async () => {
    if (!current || !window.confirm('¿Eliminar la sala? Todos los participantes serán desconectados.')) return;
    try {
      await api(`/rooms/${current.code}/close`, { method: 'POST' });
      remember(null);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const join = (e: React.FormEvent) => {
    e.preventDefault();
    const code = joinCode.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (code.length === 8) window.location.assign(`/room/${code}`);
    else setError('El código tiene 8 caracteres.');
  };

  const premium = !!user && user.plan.code !== 'free' && user.plan.code !== 'demo';

  if (!user) {
    return <div className="flex flex-1 items-center justify-center text-gray-500">Cargando…</div>;
  }

  return (
    <main className="flex-1 bg-gradient-to-br from-slate-50 to-blue-50 px-4 py-10 dark:from-gray-900 dark:to-slate-800">
      <div className="mx-auto max-w-3xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Crear una sala</h1>
            <p className="text-sm text-gray-600 dark:text-gray-300">
              {user.name} · plan <b>{user.plan.name}</b>: hasta {user.plan.maxParticipants} personas por sala
            </p>
          </div>
          <button
            type="button"
            onClick={async () => {
              await logout();
              window.location.assign('/login');
            }}
            className="rounded-lg px-3 py-1.5 text-sm font-semibold text-gray-600 hover:bg-white dark:text-gray-200 dark:hover:bg-gray-700"
          >
            Cerrar sesión
          </button>
        </header>

        {premium ? (
          <p className="rounded-lg bg-indigo-50 px-3 py-2 text-sm text-indigo-900">
            ✨ Premium activo{user.premiumUntil ? ` hasta ${new Date(user.premiumUntil).toLocaleDateString()}` : ''}: salas de hasta 25 personas y 180 min, con todas las funciones.
          </p>
        ) : (
          <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-5 shadow dark:bg-gray-800">
            <div className="text-sm text-gray-700 dark:text-gray-200">
              <b>Básico</b>: 2 personas, 60 min y funciones limitadas. Tu primera sala incluye 10 min de prueba con todo.
              <br />
              <b>Premium</b>: 25 personas, 180 min y todas las funciones.
            </div>
            {price?.enabled && (
              <button
                type="button"
                onClick={() => startCheckout().catch((err) => setError((err as Error).message))}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Pasar a Premium · {price.currency} {price.amount} / {price.durationDays} días
              </button>
            )}
          </section>
        )}

        {error && (
          <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}

        {current && (
          <section className="space-y-3 rounded-2xl bg-green-50 p-5 shadow dark:bg-gray-800">
            <h2 className="font-bold text-green-900 dark:text-white">✅ Tu sala: {current.name}</h2>
            <p className="text-xs text-gray-600 dark:text-gray-300">
              Código: <span className="font-mono font-bold">{current.code}</span>. Comparte el enlace para invitar.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <input readOnly value={link} aria-label="Enlace de la sala" onFocus={(e) => e.currentTarget.select()} className={`${input} min-w-0 flex-1 font-mono text-xs`} />
              <button type="button" onClick={copy} className="rounded-lg border border-indigo-600 px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-50">
                {copied ? '✅ Copiado' : '📋 Copiar'}
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              <a href={`/room/${current.code}`} className="flex-1 rounded-lg bg-indigo-600 px-4 py-2 text-center text-sm font-semibold text-white hover:bg-indigo-700">
                Entrar
              </a>
              <button type="button" onClick={share} className="flex-1 rounded-lg border border-indigo-600 px-4 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-50">
                📤 Compartir
              </button>
              <button type="button" onClick={removeRoom} className="flex-1 rounded-lg border border-red-500 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50">
                🗑️ Eliminar
              </button>
            </div>
          </section>
        )}

        <div className="grid gap-4 md:grid-cols-2">
          <form onSubmit={create} className="space-y-3 rounded-2xl bg-white p-5 shadow dark:bg-gray-800">
            <h2 className="font-bold text-gray-900 dark:text-white">➕ Crear sala</h2>
            <input className={input} placeholder="Nombre de la sala" aria-label="Nombre de la sala" value={name} onChange={(e) => setName(e.target.value)} required maxLength={60} />
            <p className="text-xs text-gray-600 dark:text-gray-300">⏱️ Duración: {Math.min(60, user.plan.maxDurationMinutes)} min. El enlace para invitar se genera solo al crear la sala.</p>
            <button type="submit" disabled={busy || !!current} className="w-full rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">
              {busy ? 'Creando…' : 'Crear sala'}
            </button>
          </form>

          <form onSubmit={join} className="space-y-3 rounded-2xl bg-white p-5 shadow dark:bg-gray-800">
            <h2 className="font-bold text-gray-900 dark:text-white">🔑 Entrar con un código</h2>
            <input className={`${input} font-mono uppercase tracking-widest`} placeholder="ABCD2345" aria-label="Código de la sala" value={joinCode} onChange={(e) => setJoinCode(e.target.value)} maxLength={9} />
            <button type="submit" className="w-full rounded-lg border border-indigo-600 px-4 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-50 dark:text-indigo-200 dark:hover:bg-gray-700">
              Entrar
            </button>
          </form>
        </div>

      </div>
    </main>
  );
}
