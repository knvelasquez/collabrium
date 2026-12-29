'use client';

import { useState } from 'react';
import { useLiveCursorsContext } from '@/hooks/LiveCursorsProvider';
import { api, getToken } from '@/lib/auth';

/** Cierre de la demo: el invitado se vincula a su cuenta de Google y conserva su sala. */
function SaveRoomButton() {
  const [error, setError] = useState('');
  const save = async () => {
    setError('');
    try {
      const { url } = await api<{ url: string }>('/auth/upgrade', { method: 'POST', body: {} });
      window.location.assign(url);
    } catch (err) {
      setError((err as Error).message);
    }
  };
  return (
    <div className="mt-4">
      <button type="button" onClick={save} className="rounded-lg bg-green-600 px-5 py-2 text-sm font-semibold text-white hover:bg-green-700">
        Guardar mi sala con Google
      </button>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  );
}

const TITLES: Record<string, string> = {
  full: '🚪 La sala está llena',
  expired: '⌛ La sala expiró',
  closed: '🔒 La sala se cerró',
  unauthorized: '🔑 Tu sesión no es válida',
  not_found: '🔎 Sala no encontrada',
  guests_not_allowed: '🔑 Esta sala requiere cuenta',
  unavailable: '🛠️ Servicio no disponible',
};

/** Pantalla que cubre la sala cuando no se puede entrar o ya terminó. */
export default function RoomEndedOverlay() {
  const { roomEnd } = useLiveCursorsContext();
  if (!roomEnd) return null;

  const needsLogin = roomEnd.code === 'unauthorized' || roomEnd.code === 'guests_not_allowed';
  const showSave = roomEnd.code === 'expired' && !!getToken();
  const href = needsLogin ? `/login?next=${encodeURIComponent(window.location.pathname)}` : '/rooms';

  return (
    <dialog
      open
      aria-label="Aviso de la sala"
      className="fixed inset-0 z-[2000] m-0 flex h-full w-full max-w-none items-center justify-center bg-black/70 p-4"
    >
      <div className="w-full max-w-md rounded-2xl bg-white p-6 text-center shadow-2xl dark:bg-gray-800">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white">{TITLES[roomEnd.code] ?? 'No se puede usar la sala'}</h2>
        <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">{roomEnd.message}</p>
        {showSave && <SaveRoomButton />}
        <a
          href={href}
          className="mt-5 inline-block rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          {needsLogin ? 'Iniciar sesión' : 'Ir a mis salas'}
        </a>
      </div>
    </dialog>
  );
}
