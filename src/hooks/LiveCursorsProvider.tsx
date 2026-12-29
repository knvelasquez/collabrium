'use client';

import { createContext, useContext, type ReactNode } from 'react';
import { useLiveCursors, type UseLiveCursorsResult } from './useLiveCursors';

export const LiveCursorsContext = createContext<UseLiveCursorsResult | null>(null);

interface LiveCursorsProviderProps {
  readonly name?: string;
  readonly shouldConnect?: boolean;
  /** Sala con código (con login). Sin esto se usa la sala pública. */
  readonly room?: { code: string; token: string };
  readonly children: ReactNode;
}

/**
 * Crea UNA sola conexión de socket para toda la app.
 *
 * Antes, tanto <LiveCursors /> como <Participants /> llamaban a
 * useLiveCursors() por separado, lo que abría DOS sockets con el mismo
 * nombre. Cada socket recibía los cursor_move del otro, y por eso el
 * usuario veía su propio cursor y un avatar duplicado.
 */
export function LiveCursorsProvider({
  name = 'Invitado',
  shouldConnect = true,
  room,
  children,
}: LiveCursorsProviderProps) { 
  const value = useLiveCursors(name, shouldConnect, room);

  return (
    <LiveCursorsContext.Provider value={value}>
      {children}
    </LiveCursorsContext.Provider>
  );
}

/** Accede al socket compartido. Debe usarse dentro de <LiveCursorsProvider>. */
export function useLiveCursorsContext(): UseLiveCursorsResult {
  const ctx = useContext(LiveCursorsContext);
  if (!ctx) {
    throw new Error(
      'useLiveCursorsContext debe usarse dentro de <LiveCursorsProvider>'
    );
  }
  return ctx;
}
