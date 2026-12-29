'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import RetroRoom from '@/components/RetroRoom';
import { API_URL, api, getToken, startGuest, type AuthUser } from '@/lib/auth';

interface Preview { name: string; isDemo: boolean; allowGuests: boolean; closed: boolean; expired: boolean; full: boolean }
type State = { user: AuthUser; token: string } | { join: Preview } | 'loading';

/** Sala con código. Con sesión entra; sin sesión, una demo pide apodo y las demás van a /login. */
export default function RoomByCodePage() {
  const params = useParams<{ code: string }>();
  const code = String(params.code ?? '').toUpperCase();
  const [state, setState] = useState<State>('loading');
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const login = () => window.location.replace(`/login?next=${encodeURIComponent(`/room/${code}`)}`);
    const enter = () =>
      api<{ user: AuthUser }>('/auth/me').then(({ user }) => setState({ user, token: getToken() ?? '' }));
    const asVisitor = async () => {
      const res = await fetch(`${API_URL}/rooms/${code}/preview`).catch(() => null);
      const p: Preview | null = res?.ok ? await res.json() : null;
      if (p?.isDemo && p.allowGuests) setState({ join: p });
      else login();
    };
    if (getToken()) enter().catch(asVisitor);
    else asVisitor();
  }, [code]);

  const join = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const user = await startGuest(name.trim(), code);
      setState({ user, token: getToken() ?? '' });
    } catch (err) {
      setError((err as Error).message);
    }
  };

  if (state === 'loading') {
    return <div className="flex flex-1 items-center justify-center text-gray-500">Entrando a la sala…</div>;
  }
  if ('join' in state) {
    const p = state.join;
    const blocked = p.closed || p.expired || p.full;
    return (
      <div className="flex flex-1 items-center justify-center p-6">
        <form onSubmit={join} className="flex w-full max-w-sm flex-col gap-3 rounded-lg bg-white p-6 shadow">
          <h1 className="text-xl font-semibold">Únete a la demo de {p.name.replace(/^Demo de /, '')}</h1>
          {blocked ? (
            <p className="text-sm text-red-600">{p.full ? 'La sala está llena.' : 'Esta demo ya terminó.'}</p>
          ) : (
            <>
              <input value={name} onChange={(e) => setName(e.target.value)} maxLength={30} placeholder="Tu apodo" className="rounded border px-3 py-2" />
              <button disabled={!name.trim()} className="rounded bg-blue-600 px-4 py-2 text-white disabled:opacity-50">Entrar</button>
            </>
          )}
          {error && <p className="text-sm text-red-600">{error}</p>}
        </form>
      </div>
    );
  }
  return <RetroRoom access={{ code, token: state.token, userName: state.user.name }} />;
}
