'use client';

import { useEffect } from 'react';
import { safeNext, setToken } from '@/lib/auth';

/** Aquí vuelve el servidor tras entrar con Google o GitHub. El token llega en el fragmento (#). */
export default function AuthCallbackPage() {
  useEffect(() => {
    const params = new URLSearchParams(window.location.hash.slice(1));
    const token = params.get('token');
    if (!token) {
      window.location.replace('/login?error=oauth_failed');
      return;
    }
    setToken(token);
    window.location.replace(safeNext(params.get('next')));
  }, []);

  return <div className="flex flex-1 items-center justify-center text-gray-500">Iniciando sesión…</div>;
}
